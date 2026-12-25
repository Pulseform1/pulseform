// PULSE WEDNESDAY: the weekly one-attempt competition, run entirely by the server.
//
// One Durable Object (PulseWed, named 'global') owns everything: the schedule (a different game every Wednesday,
// chosen ahead from a rotation that never repeats a game within 51 weeks), each player's single attempt, the replay that
// works out every official score from the recorded inputs, the live board, closing the event, and paying the top three
// exactly once into the Pulsebox leaderboard (the Players object, as 'leaderboard credits' added to the Pulse Score).
// An alarm wakes it at every start and end, and every request also catches up, so nothing needs a person.
//
// Times are Central Time: an event runs Wednesday 00:00 to Thursday 00:00 in America/Chicago (daylight saving included).
//
//   GET  /api/wed/state              -> now, live event or next event (game, rules, times), rewards, my attempt
//   POST /api/wed/start               -> uses your one attempt: { token, seed, key }      (signed in, with a username)
//   POST /api/wed/submit  <- { token, log, ticks, score, finished } -> { score, rank, of }  (the server's replay decides)
//   GET  /api/wed/board?ev=           -> the board (top 100, you, count, rewards, times, avatars of the top 20)
//   GET  /api/wed/history             -> finished events: game, winners, records
//   GET  /api/wed/admin, POST /api/wed/admin <- { act, ... }        (Pulsebox admins only)
//   POST /api/wed/dev <- { act, ... }                                (only on the test site: env.WED_TEST === '1')
import PW from './pw-engine.mjs';

const TZ = 'America/Chicago';
const GRACE = 150000;                        // an attempt started before the close may still be sent this long after it
const COUNTDOWN = 3000;                      // the page's 3-2-1 before the game starts
const DEFAULT_REWARDS = [500, 250, 100];      // 1st, 2nd, 3rd: leaderboard credits (admins can change them)
const ADMIN_UIDS = ['h9boirRnJFhTA8L5j6r1jmgYFsY2'];
const ADMIN_NAMES = ['philiothegoat', 'huddacreator'];   // Pulsebox usernames (letters and digits, lower case)
const TEST_ADMIN = 'test-admin';                           // the test site's pretend admin account

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const rand = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(b => b.toString(16).padStart(2, '0')).join(''); };
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');

/* ---------- Central Time calendar ---------- */
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' });
function ct(ms) { const p = {}; for (const x of fmt.formatToParts(new Date(ms))) p[x.type] = x.value; return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second, wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday) }; }
const offset = ms => { const c = ct(ms); return Date.UTC(c.y, c.m - 1, c.d, c.h, c.mi, c.s) - Math.floor(ms / 1000) * 1000; };   // local minus UTC, ms
function midnight(y, m, d) { const u = Date.UTC(y, m - 1, d); let t = u - offset(u); t = u - offset(t); return t; }   // 00:00 Central on that date, as UTC ms
const ymd = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.toISOString().slice(0, 10); };
const addDays = (id, n) => new Date(Date.parse(id + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const startOf = id => { const [y, m, d] = id.split('-').map(Number); return midnight(y, m, d); };
const endOf = id => { const n = addDays(id, 1).split('-').map(Number); return midnight(n[0], n[1], n[2]); };
/* the Wednesday whose event is live now, or else the next one */
function wedFor(ms) { const c = ct(ms), today = ymd(c.y, c.m, c.d); if (c.wd === 3) return today; return addDays(today, (3 - c.wd + 7) % 7); }

export async function wedApi(request, env, ctx) {
  const stub = env.WED.get(env.WED.idFromName('global')), url = new URL(request.url);
  const who = await caller(request, env);
  const ip = request.headers.get('cf-connecting-ip') || '';
  const body = request.method === 'POST' ? await request.text() : '';
  if (body.length > 400000) return json({ error: 'too big' }, 413);
  return stub.fetch('https://wed' + url.pathname.replace('/api/wed', '') + url.search, { method: 'POST', body: JSON.stringify({ who, ip, test: env.WED_TEST === '1', body, method: request.method }) });
}
/* who is asking: a verified Pulsebox (Firebase) sign-in; on the test site only, the test accounts' "dev." tokens */
let verifyClaimsFn = null;
export function useVerifier(fn) { verifyClaimsFn = fn; }
async function caller(request, env) {
  const tok = (request.headers.get('authorization') || '').replace(/^Bearer /, ''), host = new URL(request.url).hostname;
  if (env.WED_TEST === '1' && tok.startsWith('dev.') && (host.endsWith('.workers.dev') || host === 'localhost' || host === '127.0.0.1')) {
    const [, uid] = tok.split('.'); if (/^[\w-]{2,40}$/.test(uid || '')) return { uid, dev: true }; return null;
  }
  if (!tok || !verifyClaimsFn) return null;
  try { const c = await verifyClaimsFn(tok); return c ? { uid: c.sub } : null; } catch (e) { return null; }
}

export class PulseWed {
  constructor(state, env) {
    this.state = state; this.env = env; this.sql = state.storage.sql; this.boardCache = new Map();
    this.sql.exec(`CREATE TABLE IF NOT EXISTS config (k TEXT PRIMARY KEY, v TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, game TEXT NOT NULL, seed TEXT NOT NULL, start INTEGER NOT NULL, end INTEGER NOT NULL, status TEXT NOT NULL,
        picked TEXT NOT NULL, rewards TEXT, results TEXT, final_at INTEGER);
      CREATE TABLE IF NOT EXISTS attempts (ev TEXT NOT NULL, uid TEXT NOT NULL, name TEXT NOT NULL, token TEXT NOT NULL, started INTEGER NOT NULL, submitted INTEGER, status TEXT NOT NULL,
        score INTEGER, finished INTEGER, ticks INTEGER, claimed INTEGER, stats TEXT, flags TEXT NOT NULL DEFAULT '', iph TEXT, log TEXT, sim INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (ev, uid));
      CREATE INDEX IF NOT EXISTS attempts_ev ON attempts (ev, status);
      CREATE TABLE IF NOT EXISTS grants (ev TEXT NOT NULL, uid TEXT NOT NULL, name TEXT NOT NULL, place INTEGER NOT NULL, amt INTEGER NOT NULL, paid INTEGER NOT NULL DEFAULT 0, revoked INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (ev, uid));`);
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0] || null; }
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  cfg(k, d) { const r = this.one('SELECT v FROM config WHERE k = ?', k); return r ? JSON.parse(r.v) : d; }
  setCfg(k, v) { this.sql.exec('INSERT INTO config (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, JSON.stringify(v)); }
  now() { return Date.now() + (this.test ? this.cfg('offset', 0) : 0); }
  rewards() { const r = this.cfg('rewards', DEFAULT_REWARDS); return Array.isArray(r) && r.length === 3 ? r.map(n => Math.max(0, Math.min(100000, Math.floor(+n || 0)))) : DEFAULT_REWARDS; }

  /* ---------- the schedule ---------- */
  pickGame(id) {
    const cat = PW.catalog().map(c => c.key); if (!cat.length) throw new Error('no games');
    const past = this.all('SELECT id, game FROM events WHERE id < ? ORDER BY id DESC', id);
    const ago = new Map(); past.forEach((p, i) => { if (!ago.has(p.game)) ago.set(p.game, i); });   // weeks since each game was last played
    const lastEngine = past[0] && past[0].game.split('.')[0];
    let pool = cat.filter(k => k.split('.')[0] !== lastEngine); if (!pool.length) pool = cat;   // never the same type of game two weeks running
    const fresh = pool.filter(k => !ago.has(k) || ago.get(k) >= 51);                             // not played in the last 51 weeks
    if (fresh.length) pool = fresh;
    else { const oldest = Math.max(...pool.map(k => ago.get(k))); pool = pool.filter(k => ago.get(k) === oldest); }   // fewer games than weeks: the longest unplayed
    const r = new Uint32Array(1); crypto.getRandomValues(r); return pool[r[0] % pool.length];
  }
  /* a new secret seed; for games with worlds (the race), a world not used in the last few weeks, kept in the seed ('~t3') */
  seedFor(id, key) {
    const V = PW.variant(key), th = V && V.g.themes; if (!th) return rand(16);
    const recent = this.all('SELECT seed FROM events WHERE id < ? ORDER BY id DESC LIMIT ?', id, Math.min(th.length - 1, 5)).map(r => (/~t(\d+)$/.exec(r.seed) || [])[1]).filter(Boolean).map(Number);
    let pool = th.map((t, i) => i).filter(i => !recent.includes(i)); if (!pool.length) pool = th.map((t, i) => i);
    const r = new Uint32Array(1); crypto.getRandomValues(r); return rand(16) + '~t' + pool[r[0] % pool.length];
  }
  /* the next event and the five after it always exist, so the coming games can be shown and checked ahead */
  ensure() {
    const now = this.now(); let id = wedFor(now);
    for (let i = 0; i < 6; i++, id = addDays(id, 7)) {
      if (this.one('SELECT 1 FROM events WHERE id = ?', id)) continue;
      const game = this.pickGame(id); this.sql.exec('INSERT INTO events (id, game, seed, start, end, status, picked) VALUES (?, ?, ?, ?, ?, ?, ?)', id, game, this.seedFor(id, game), startOf(id), endOf(id), 'scheduled', 'auto');
    }
  }
  statusOf(e, now = this.now()) { return e.status === 'final' ? 'final' : now < e.start ? 'scheduled' : now < e.end ? 'live' : 'closing'; }
  current() { const now = this.now(); return this.one('SELECT * FROM events WHERE start <= ? AND end > ? LIMIT 1', now, now); }
  nextEv() { return this.one('SELECT * FROM events WHERE start > ? ORDER BY start LIMIT 1', this.now()); }
  lastFinal() { return this.one("SELECT * FROM events WHERE status = 'final' ORDER BY id DESC LIMIT 1"); }

  /* ---------- the alarm: wakes at every start and close ---------- */
  async tick() {
    this.ensure();
    const now = this.now();
    for (const e of this.all("SELECT * FROM events WHERE status != 'final' AND end + ? <= ? ORDER BY id", GRACE, now)) await this.finalize(e.id);
    await this.payOut();
    const nx = this.one("SELECT MIN(t) AS t FROM (SELECT start AS t FROM events WHERE start > ?1 UNION SELECT end + ?2 AS t FROM events WHERE status != 'final' AND end + ?2 > ?1)", now, GRACE);
    const next = nx && nx.t ? nx.t - (this.test ? this.cfg('offset', 0) : 0) : Date.now() + 3600000;
    await this.state.storage.setAlarm(Math.max(Date.now() + 1000, Math.min(next, Date.now() + 6 * 3600000)));   // at least every 6 hours as a safety net
  }
  async alarm() { this.test = this.cfg('test', false); await this.tick(); }

  /* ---------- ranking ---------- */
  ranked(ev) {
    const e = this.one('SELECT game FROM events WHERE id = ?', ev), kind = e && PW.variant(e.game) ? PW.variant(e.game).v.kind : 'score';
    const order = kind === 'time' ? 'ASC' : 'DESC';
    const ok = this.all(`SELECT uid, name, score, submitted, flags, sim FROM attempts WHERE ev = ? AND status = 'done' AND finished = 1 ORDER BY score ${order}, submitted ASC`, ev);
    return { kind, ok, dnf: this.one("SELECT COUNT(*) AS n FROM attempts WHERE ev = ? AND (status IN ('dnf', 'void') OR (status = 'done' AND finished = 0))", ev).n,
      playing: this.one("SELECT COUNT(*) AS n FROM attempts WHERE ev = ? AND status = 'started'", ev).n, total: this.one("SELECT COUNT(*) AS n FROM attempts WHERE ev = ? AND status != 'dq'", ev).n };
  }
  /* ---------- closing an event: lock, finalise, and record the top three's rewards (paid by payOut, once each) ---------- */
  async finalize(ev) {
    const e = this.one('SELECT * FROM events WHERE id = ?', ev); if (!e || e.status === 'final') return;
    const now = this.now(); if (now < e.end + GRACE) return;
    this.sql.exec("UPDATE attempts SET status = 'dnf' WHERE ev = ? AND status = 'started'", ev);   // started but never sent: the attempt is used up
    const R = this.ranked(ev), pay = this.rewards(), top = R.ok.slice(0, 3);
    top.forEach((a, i) => this.sql.exec('INSERT OR IGNORE INTO grants (ev, uid, name, place, amt) VALUES (?, ?, ?, ?, ?)', ev, a.uid, a.name, i + 1, pay[i]));
    const record = this.recordFor(e.game, R.kind, ev);
    const results = { kind: R.kind, total: R.total, finishers: R.ok.length, top: top.map((a, i) => ({ place: i + 1, name: a.name, score: a.score, credits: pay[i] })), record };
    this.sql.exec("UPDATE events SET status = 'final', rewards = ?, results = ?, final_at = ? WHERE id = ? AND status != 'final'", JSON.stringify(pay), JSON.stringify(results), now, ev);
    this.boardCache.clear();
  }
  recordFor(game, kind, uptoEv) {   /* the best official score ever on this game (all weeks it was played) */
    const r = this.one(`SELECT a.name, a.score, a.ev FROM attempts a JOIN events e ON e.id = a.ev WHERE e.game = ? AND a.ev <= ? AND a.status = 'done' AND a.finished = 1 ORDER BY a.score ${kind === 'time' ? 'ASC' : 'DESC'}, a.submitted ASC LIMIT 1`, game, uptoEv);
    return r ? { name: r.name, score: r.score, ev: r.ev } : null;
  }
  /* pays every recorded, unpaid reward into the leaderboard. The Players object keeps its own (event, player) key, so a
     repeat (an alarm that runs twice, a restart halfway) can never pay anyone twice. */
  async payOut() {
    if (!this.env.PLAYERS) return;
    const P = this.env.PLAYERS.get(this.env.PLAYERS.idFromName('global'));
    for (const g of this.all('SELECT * FROM grants WHERE paid = 0 AND revoked = 0 ORDER BY ev, place LIMIT 30')) {
      try { const r = await P.fetch('https://p/wedgrant', { method: 'POST', body: JSON.stringify({ ev: g.ev, uid: g.uid, amt: g.amt }) });
        if (r.ok) this.sql.exec('UPDATE grants SET paid = 1 WHERE ev = ? AND uid = ?', g.ev, g.uid); } catch (e) { /* tried again at the next alarm */ }
    }
  }

  /* ---------- the leaderboard object: names, the anti-bot check and avatars ---------- */
  async players(path, b) {
    if (!this.env.PLAYERS) return null;
    try { const r = await this.env.PLAYERS.get(this.env.PLAYERS.idFromName('global')).fetch('https://p/' + path, { method: 'POST', body: JSON.stringify(b) }); return r.ok ? await r.json() : null; } catch (e) { return null; }
  }
  async isAdmin(who) {
    if (!who) return false; if (ADMIN_UIDS.includes(who.uid) || (this.test && who.uid === TEST_ADMIN)) return true;
    const me = await this.players('me', { uid: who.uid }); const k = me && me.name ? me.name.toLowerCase().replace(/[^a-z0-9]/g, '') : '';
    return ADMIN_NAMES.includes(k);
  }

  /* ---------- requests ---------- */
  async fetch(request) {
    const { who, ip, test, body, method } = await request.json(), path = new URL(request.url).pathname;
    this.test = !!test; if (test && !this.cfg('test', false)) this.setCfg('test', true);
    let b = {}; if (body) { try { b = JSON.parse(body); } catch (e) { return json({ error: 'bad json' }, 400); } }
    await this.tick();
    try {
      if (path === '/state') return json(await this.state_(who));
      if (path === '/board') return json(await this.board(new URL(request.url).searchParams.get('ev'), who));
      if (path === '/history') return json(this.history());
      if (path === '/start' && method === 'POST') return await this.start(who, ip);
      if (path === '/submit' && method === 'POST') return await this.submit(who, b);
      if (path === '/admin') return await this.admin(who, method === 'POST' ? b : null);
      if (path === '/dev' && method === 'POST') return test ? await this.dev(who, b) : json({ error: 'not found' }, 404);
    } catch (e) { console.log('wed error', e && e.stack); return json({ error: 'server' }, 500); }
    return json({ error: 'not found' }, 404);
  }
  pub(e) {   /* an event as players may see it: never the seed */
    if (!e) return null; const V = PW.variant(e.game), now = this.now(), th = V && V.g.themeOf ? V.g.themeOf(e.seed) : null;
    return { id: e.id, key: e.game, engine: V ? V.engine : null, game: V ? V.g.name : e.game, name: V ? V.v.name : e.game, icon: V ? V.g.icon : '🎮', tagline: V ? V.g.tagline : '',
      kind: V ? V.v.kind : 'score', limit: V ? V.v.limit : 60, how: V ? V.v.how : null, start: e.start, end: e.end, status: this.statusOf(e, now),
      theme: th ? { i: V.g.themes.indexOf(th), name: th.name, icon: th.icon, note: th.note } : null,
      tie: (V && V.v.kind === 'time' ? 'Equal times' : 'Equal scores') + ' are split by who sent their score first: the earlier attempt ranks higher.' };
  }
  mine(ev, who) {
    if (!who || !ev) return null; const a = this.one('SELECT * FROM attempts WHERE ev = ? AND uid = ?', ev, who.uid); if (!a) return null;
    const R = a.status === 'done' && a.finished ? this.rankOf(ev, a) : null;
    return { status: a.status, score: a.score, finished: !!a.finished, rank: R, started: a.started, submitted: a.submitted, dq: a.status === 'dq' };
  }
  rankOf(ev, a) { const R = this.ranked(ev); const i = R.ok.findIndex(x => x.uid === a.uid); return i < 0 ? null : i + 1; }
  async state_(who) {
    const live = this.current(), next = this.nextEv(), last = this.lastFinal(), now = this.now();
    const me = who ? await this.players('wedcheck', { uid: who.uid }) : null;
    return { now, test: this.test, live: this.pub(live), next: this.pub(next), last: last ? Object.assign(this.pub(last), { results: JSON.parse(last.results || 'null') }) : null,
      rewards: this.rewards(), mine: live ? this.mine(live.id, who) : null, lastMine: last ? this.mine(last.id, who) : null,
      signedIn: !!who, name: me && me.name || null, eligible: !!(me && me.name && me.onBoard), admin: await this.isAdmin(who) };
  }
  async board(ev, who) {
    const e = ev ? this.one('SELECT * FROM events WHERE id = ?', ev) : this.current() || this.lastFinal(); if (!e) return { event: null };
    const key = e.id + '|' + (who ? who.uid : ''), hit = this.boardCache.get(e.id);
    let base = hit && Date.now() - hit.at < 4000 ? hit.v : null;
    if (!base) {
      const R = this.ranked(e.id), top = R.ok.slice(0, 100);
      const avs = await this.players('avs', { uids: top.slice(0, 20).map(a => a.uid) }) || {};
      base = { event: this.pub(e), kind: R.kind, total: R.total, finishers: R.ok.length, dnf: R.dnf, playing: R.playing, rewards: e.rewards ? JSON.parse(e.rewards) : this.rewards(),
        results: e.results ? JSON.parse(e.results) : null, record: this.recordFor(e.game, R.kind, e.id),
        top: top.map((a, i) => ({ rank: i + 1, name: a.name, score: a.score, av: i < 20 ? avs[a.uid] || null : null, flag: a.flags ? 1 : 0 })) };
      this.boardCache.set(e.id, { at: Date.now(), v: base });
    }
    return Object.assign({}, base, { now: this.now(), me: this.mine(e.id, who) });
  }
  history() {
    return { now: this.now(), events: this.all("SELECT * FROM events WHERE status = 'final' ORDER BY id DESC LIMIT 60").map(e => Object.assign(this.pub(e), { results: JSON.parse(e.results || 'null') })) };
  }

  /* ---------- the one attempt ---------- */
  async start(who, ip) {
    if (!who) return json({ error: 'signin' }, 401);
    const e = this.current(); if (!e) return json({ error: 'closed' }, 409);
    // checked before anything is written; nothing awaits between the attempt check and the insert below, so two devices
    // pressing Start at the same moment can't both get an attempt (the object handles one request at a time)
    const me = await this.players('wedcheck', { uid: who.uid });
    if (!me || !me.name) return json({ error: 'name' }, 403);           // a Pulsebox username first
    if (!me.onBoard) return json({ error: 'newplayer' }, 403);          // and some real play on Pulsebox (keeps throwaway bot accounts out)
    const now = this.now(), V = PW.variant(e.game);
    if (now > e.end - 1000) return json({ error: 'closed' }, 409);
    const had = this.one('SELECT status FROM attempts WHERE ev = ? AND uid = ?', e.id, who.uid);
    if (had) return json({ error: 'used', status: had.status }, 409);
    const token = rand(16), iph = ip ? (await sha(e.id + '|' + ip)).slice(0, 16) : '';
    if (this.one('SELECT 1 FROM attempts WHERE ev = ? AND uid = ?', e.id, who.uid)) return json({ error: 'used' }, 409);
    this.sql.exec("INSERT INTO attempts (ev, uid, name, token, started, status, iph) VALUES (?, ?, ?, ?, ?, 'started', ?)", e.id, who.uid, me.name, token, now, iph);
    this.boardCache.clear();
    return json({ token, seed: e.seed, key: e.game, limit: V.v.limit, kind: V.v.kind, now });
  }
  async submit(who, b) {
    if (!who) return json({ error: 'signin' }, 401);
    const a = b && typeof b.token === 'string' ? this.one('SELECT * FROM attempts WHERE token = ?', b.token) : null;
    if (!a || a.uid !== who.uid) return json({ error: 'attempt' }, 403);                     // the attempt must be this account's
    if (a.status !== 'started') return json({ error: 'sent', status: a.status }, 409);      // one score per attempt
    const e = this.one('SELECT * FROM events WHERE id = ?', a.ev), now = this.now(), V = PW.variant(e.game);
    if (e.status === 'final' || now > Math.max(e.end, a.started + COUNTDOWN + V.v.limit * 1000) + GRACE) return json({ error: 'late' }, 409);
    const log = Array.isArray(b.log) ? b.log : null, flags = [];
    const rp = log ? PW.replay(e.game, e.seed, log) : { error: 'log' };
    const elapsed = now - a.started, simMs = rp.ticks * 1000 / 60;
    let status = 'done', why = '';
    if (rp.error) { status = 'void'; why = 'bad recording (' + rp.error + ')'; }
    else if (elapsed + 1500 < simMs + COUNTDOWN * .5) { status = 'void'; why = 'played faster than real time'; flags.push('speed'); }   // a sped-up clock
    else if (V.v.kind === 'score' && V.v.max != null && rp.score > V.v.max) { status = 'void'; why = 'impossible score'; flags.push('impossible'); }
    else if (V.v.kind === 'time' && rp.finished && rp.score < Math.max(V.v.min || 0, rp.min || 0)) { status = 'void'; why = 'impossible time'; flags.push('impossible'); }
    if (status === 'done') {
      if (b.score !== rp.score) flags.push('mismatch');                                      // the page said something else: the replay counts
      if (elapsed > simMs + COUNTDOWN + 30000) flags.push('slow');                           // far slower than real time: a slowed clock or a long stall
      if (Number.isInteger(b.ticks) && b.ticks !== rp.ticks) flags.push('ticks');
      const st = rp.stats || {}; if (st.fastest != null && st.fastest < 100) flags.push('superhuman');
      const taps = log.filter((x, i) => x[1] === 1 && (i === 0 || log[i - 1][1] === 0)).length; if (rp.ticks > 300 && taps / (rp.ticks / 60) > 14) flags.push('autoclick');
      if (a.iph && this.one("SELECT COUNT(*) AS n FROM attempts WHERE ev = ? AND iph = ? AND uid != ?", a.ev, a.iph, a.uid).n >= 3) flags.push('shared-ip');
      if (V.v.kind === 'score' && V.v.max && rp.score > V.v.max * .85) flags.push('near-max');
    }
    const finished = status === 'done' && (V.v.kind === 'score' || rp.finished) ? 1 : 0;
    this.sql.exec('UPDATE attempts SET submitted = ?, status = ?, score = ?, finished = ?, ticks = ?, claimed = ?, stats = ?, flags = ?, log = ? WHERE ev = ? AND uid = ? AND status = \'started\'',
      now, status, rp.error ? null : rp.score, finished, rp.ticks || 0, Number.isFinite(b.score) ? Math.round(b.score) : null, JSON.stringify(rp.stats || {}), flags.join(','), JSON.stringify(log || []).slice(0, 300000), a.ev, a.uid);
    this.boardCache.clear();
    if (status !== 'done') return json({ error: 'rejected', why }, 422);
    const R = this.ranked(a.ev), rank = finished ? R.ok.findIndex(x => x.uid === a.uid) + 1 : null;
    return json({ score: rp.score, finished: !!finished, rank, of: R.ok.length, total: R.total, kind: V.v.kind });
  }

  /* ---------- admins ---------- */
  async admin(who, b) {
    if (!(await this.isAdmin(who))) return json({ error: 'admin only' }, 403);
    if (b) {
      const act = b.act;
      if (act === 'dq' || act === 'undq') {
        const a = this.one('SELECT * FROM attempts WHERE ev = ? AND uid = ?', b.ev, b.uid); if (!a) return json({ error: 'no attempt' }, 404);
        const e = this.one('SELECT status FROM events WHERE id = ?', b.ev);
        if (act === 'dq') { this.sql.exec("UPDATE attempts SET status = 'dq', flags = flags || ? WHERE ev = ? AND uid = ?", (a.flags ? ',' : '') + 'dq:' + (who.uid), b.ev, b.uid);
          if (e.status === 'final') { const g = this.one('SELECT * FROM grants WHERE ev = ? AND uid = ?', b.ev, b.uid);   // after the close: take the reward back
            if (g && !g.revoked) { await this.players('wedrevoke', { ev: b.ev, uid: b.uid }); this.sql.exec('UPDATE grants SET revoked = 1 WHERE ev = ? AND uid = ?', b.ev, b.uid); } } }
        else if (a.status === 'dq') this.sql.exec("UPDATE attempts SET status = CASE WHEN score IS NULL THEN 'void' ELSE 'done' END WHERE ev = ? AND uid = ?", b.ev, b.uid);
        this.boardCache.clear(); return json({ ok: true });
      }
      if (act === 'rewards') { const r = [b.r1, b.r2, b.r3].map(n => Math.floor(+n)); if (r.some(n => !(n >= 0 && n <= 100000))) return json({ error: 'amounts' }, 400); this.setCfg('rewards', r); return json({ ok: true, rewards: r }); }
      if (act === 'setgame') { const e = this.one('SELECT * FROM events WHERE id = ?', b.ev); if (!e || this.now() >= e.start) return json({ error: 'only events that have not started' }, 409);
        if (!PW.variant(b.key)) return json({ error: 'game' }, 400); this.sql.exec("UPDATE events SET game = ?, seed = ?, picked = 'admin' WHERE id = ?", b.key, this.seedFor(b.ev, b.key), b.ev); return json({ ok: true }); }
      if (act === 'reroll') { const e = this.one('SELECT * FROM events WHERE id = ?', b.ev); if (!e || this.now() >= e.start) return json({ error: 'only events that have not started' }, 409);
        { const k = this.pickGame(b.ev); this.sql.exec("UPDATE events SET game = ?, seed = ?, picked = 'auto' WHERE id = ?", k, this.seedFor(b.ev, k), b.ev); } return json({ ok: true }); }
      if (act === 'replay') { const a = this.one('SELECT a.*, e.game, e.seed FROM attempts a JOIN events e ON e.id = a.ev WHERE a.ev = ? AND a.uid = ?', b.ev, b.uid); if (!a) return json({ error: 'no attempt' }, 404);
        const rp = PW.replay(a.game, a.seed, JSON.parse(a.log || '[]')); return json({ replay: rp, stored: a.score, claimed: a.claimed, inputs: JSON.parse(a.log || '[]').length, elapsed: (a.submitted || 0) - a.started }); }
      if (act === 'finalize') { await this.finalize(b.ev); await this.payOut(); return json({ ok: true }); }
      return json({ error: 'act' }, 400);
    }
    const live = this.current(), recent = this.all('SELECT id FROM events WHERE start <= ? ORDER BY id DESC LIMIT 4', this.now()).map(r => r.id);
    const flagged = this.all(`SELECT ev, uid, name, status, score, finished, flags, submitted, started, claimed, ticks FROM attempts WHERE ev IN (${recent.map(() => '?').join(',') || "''"}) AND (flags != '' OR status IN ('void', 'dq')) ORDER BY submitted DESC LIMIT 200`, ...recent);
    return json({ now: this.now(), live: this.pub(live), rewards: this.rewards(), flagged, catalog: PW.catalog().map(c => ({ key: c.key, game: c.game, name: c.name, icon: c.icon, kind: c.kind })),
      upcoming: this.all('SELECT * FROM events WHERE end > ? ORDER BY start LIMIT 6', this.now()).map(e => Object.assign(this.pub(e), { picked: e.picked })),
      grants: this.all('SELECT * FROM grants ORDER BY ev DESC, place LIMIT 30'), history: this.history().events.slice(0, 12).map(e => ({ id: e.id, name: e.name, results: e.results })) });
  }

  /* ---------- the test site's controls (never on the real site: wedApi only routes here when WED_TEST is '1') ---------- */
  async dev(who, b) {
    const act = b.act, real = Date.now(); let off = this.cfg('offset', 0); const now = real + off;
    const id = wedFor(now), st = startOf(id), en = endOf(id);
    if (act === 'time') {
      if (b.to === 'wed') off = (now >= st && now < en ? now : st + 60000) - real;          // the event just started (or now, if it is already on)
      else if (b.to === 'preend') { const e = this.current(); off = ((e ? e.end : en) - 90000) - real; }   // 90 seconds before the close
      else if (b.to === 'closed') { const e = this.current() || this.one('SELECT * FROM events WHERE end <= ? ORDER BY end DESC LIMIT 1', now); off = ((e ? e.end : en) + GRACE + 2000) - real; }   // past the close and the grace time
      else if (b.to === 'thursday') off = (en + 3600000) - real;
      else if (b.to === 'real') off = 0;
      else if (b.to === 'plus') off += Math.max(-86400000 * 14, Math.min(86400000 * 14, (+b.mins || 0) * 60000));
      this.setCfg('offset', off); await this.tick(); return json({ ok: true, now: this.now() });
    }
    if (act === 'bots') {
      const e = this.current(); if (!e) return json({ error: 'no live event: simulate Wednesday first' }, 409);
      const V = PW.variant(e.game), n = Math.max(1, Math.min(60, +b.n || 10)), names = ['Nova', 'Pixel', 'Comet', 'Turbo', 'Maple', 'Bolt', 'Luma', 'River', 'Echo', 'Blaze', 'Frost', 'Zippy', 'Rocket', 'Sunny', 'Dash'];
      const r = PW.rng(rand(8)); let made = 0;
      for (let i = 0; i < n; i++) {
        const uid = 'bot-' + rand(5), name = r.pick(names) + r.int(10, 999), t = this.now() - r.int(60000, 3600000);
        const score = V.v.kind === 'time' ? Math.round((V.v.min || 5000) * r.range(2.3, 4.2)) : Math.round((V.v.max || 5000) * r.range(.05, .5));
        this.sql.exec("INSERT OR IGNORE INTO attempts (ev, uid, name, token, started, submitted, status, score, finished, ticks, sim) VALUES (?, ?, ?, ?, ?, ?, 'done', ?, 1, 0, 1)", e.id, uid, name + ' (test)', rand(8), t, t + 40000, score);
        made++;
      }
      this.boardCache.clear(); return json({ ok: true, made });
    }
    if (act === 'resetme') { if (!who) return json({ error: 'signin' }, 401); const e = this.current(); if (e) this.sql.exec('DELETE FROM attempts WHERE ev = ? AND uid = ?', e.id, who.uid); this.boardCache.clear(); return json({ ok: true }); }
    if (act === 'wipe') { this.sql.exec("DELETE FROM attempts; DELETE FROM grants; DELETE FROM events; DELETE FROM config WHERE k IN ('offset', 'rewards')"); this.setCfg('test', true); this.boardCache.clear(); await this.tick(); return json({ ok: true }); }
    if (act === 'grants') return json({ grants: this.all('SELECT * FROM grants ORDER BY ev DESC, place'), credits: await this.players('wedcredits', { uids: this.all('SELECT DISTINCT uid FROM grants').map(g => g.uid) }) });
    return json({ error: 'act' }, 400);
  }
}
