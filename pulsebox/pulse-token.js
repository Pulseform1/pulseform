// WORLD PRIZES: the rarest things in Pulsebox, rolled on the server so nobody can fake one, and limited for good.
//
//   Pulse Token     2 in the whole world, ever   (one in TOKEN_ODDS per roll)
//   Update Ticket   5 ever: one update to the winner's favourite game                    (one in ticketOdds(claimed))
//   Wish Ticket     5 ever: any one thing the winner wants added to any Pulsebox game   (one in ticketOdds(claimed))
// Tickets start at 1 in TICKET_FIRST and get rarer with every one claimed, up to 1 in TICKET_ODDS for the last.
//
// The chest game (Pulse Chests) rolls every normal prize on the player's own device. Every chest also gets a world-prize
// roll, done here so nobody can fake a win. To keep server use tiny the game sends its chests in batches (one request
// every GAP ms at most, with how many chests were opened since the last one). No account can claim chests faster than
// one every RATE ms (a bucket that holds BANK): a cheat that claims more just gets rolled at that rate, the same as a very
// fast honest player, so the shop and speed never buy better odds per chest. One of each kind per account. When a kind
// runs out it is gone forever; the others carry on.
// A ticket winner writes what they want (POST /api/token/note): it is filed as a report in the Bugs list, so the owner
// sees it on the admin page (bugs.html) with the winner's name, next to every other report.
//
//   GET  /api/token        -> { left, total, owners: [{ n, name, at }],                   (the tokens; the hub's pedestals)
//                               tickets: { update: { left, total, owners }, wish: { ... } }, chests }   cached at the edge 60 s
//                          chests = how many chests have been opened in the whole world
//   POST /api/token/roll?n=CHESTS   (Authorization: Bearer <Firebase ID token>)
//                          -> { won: null | 'token' | 'update' | 'wish', n?, rolled, left: { token, update, wish }, wait }
//   POST /api/token/note   (Authorization) <- { kind: 'update' | 'wish', text } -> { ok }   (the winner's request)
//   POST /api/token/inbox  (Authorization, the owner's account only) -> { items: [{ kind, n, name, at, note, done }] }
//   POST /api/token/done   (Authorization, the owner's account only) <- { kind, n, done } -> { ok }
// GET /api/token also lists the most recent finds (recent), which every Pulsebox page checks now and then to show a
// worldwide announcement. The owner is the Pulsebox account with the username OWNER: ticket requests are pinned on
// its home page (and still filed with the bug reports).
//
// WEEKLY BOARD, SAVED CHESTS AND GIFTS (all in the same vault):
//   Every chest an account finds by playing (opened, or saved for later) counts on this week's board. The week runs
//   Monday 00:00 UTC to the next. When it ends, the #1 account gets PRIZE (2,000 chests) put in its saved chests.
//   Saving: the game sends the chests it saved with its next batch (body { save: { wood: 2, gold: 1 } }); they come
//   out of the same bucket as opened chests, and rarer kinds have a daily cap (SAVECAP), so a cheat can't mint them.
//   Saved chests live here, so they can be given away. Taking some out turns them into credit: chests that are rolled
//   for world prizes without waiting on the bucket (and that don't count on the board again).
//   GET  /api/token/board            -> { wk, ends, top: [{ rank, name, n }], last: { name, n } | null, prize }   cached 30 s
//   POST /api/token/stash            -> { stash: { wood, iron, gold, crystal, prism }, gifts: [{ from, kind, n, at }],
//                                         week: { n, rank }, ends, named }    (unseen gifts are marked seen)
//   POST /api/token/stash/open       <- { kind, n } -> { ok, stash }   (n <= 50: the game drops them on the beach)
//   POST /api/token/gift             <- { to, kind, n } -> { ok, stash, to }   (to: a username of a Pulse Chests player)
//   POST /api/token/names            <- { q } -> { names: [...] }   (Pulse Chests players whose names start with q)
//
// One Durable Object (TokenVault, name 'world') holds every claim and each account's last roll.
import { verifyClaims } from './api.js';
import { caller } from './elite.js';

export const OWNER = 'philiothegoat';
export const KINDS = {
  token: { total: 2, name: 'Pulse Token' },
  update: { total: 5, name: 'Update Ticket' },
  wish: { total: 5, name: 'Wish Ticket' },
};
// Odds per chest. A busy player opens about 1,000 chests an hour: about a 1 in 2,000 chance of the first token and 1 in 2,000 of
// each ticket per hour. Rare, but with many players they do get found.
export const TOKEN_ODDS = 2000000, LAST_TOKEN_ODDS = 8000000, TICKET_ODDS = 1000000, GAP = 12000, RATE = 1200, BANK = 60, DAY_MAX = 25000;
const ODDS = { token: TOKEN_ODDS, update: TICKET_ODDS, wish: TICKET_ODDS };
export const TICKET_FIRST = 400000;
// 5 left: 1 in 400,000, then 550,000, 700,000, 850,000, and 1 in 1,000,000 for the last one
export const ticketOdds = claimed => Math.round(TICKET_FIRST + (TICKET_ODDS - TICKET_FIRST) * Math.min(1, claimed / 4));
export const CKINDS = ['wood', 'iron', 'gold', 'crystal', 'prism'];
// the weekly #1's prize: 2,000 chests
export const PRIZE = { wood: 1500, iron: 350, gold: 120, crystal: 25, prism: 5 };
// how many of each kind one account may save in a day (the game itself turns up far fewer of the rare ones)
export const SAVECAP = { wood: 25000, iron: 3000, gold: 600, crystal: 120, prism: 30 };
const WEEK = 7 * 864e5, EPOCH = Date.UTC(1970, 0, 5);
export const weekOf = t => Math.floor((t - EPOCH) / WEEK);
const keyOf = n => String(n || '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/[^a-z0-9]/g, '');

const json = (body, status = 200, cache = 'no-store') => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': cache, 'x-content-type-options': 'nosniff' } });

async function nameOf(env, uid) {
  if (!env.PLAYERS) return null;
  try {
    const r = await env.PLAYERS.get(env.PLAYERS.idFromName('global')).fetch('https://p/me', { method: 'POST', body: JSON.stringify({ uid }) });
    const j = await r.json(); return j && j.name ? j.name : null;
  } catch (e) { return null; }
}

export async function tokenApi(request, env, ctx) {
  const url = new URL(request.url), stub = env.TOKENS.get(env.TOKENS.idFromName('world'));
  const cache = typeof caches !== 'undefined' ? caches.default : null, key = new Request(url.origin + '/api/token');
  if (url.pathname === '/api/token' && request.method === 'GET') {
    if (cache) { const hit = await cache.match(key); if (hit) return hit; }
    const st = await (await stub.fetch('https://t/status', { method: 'POST', body: '{}' })).json();
    // names are looked up when shown, so a winner who picks a username later still gets it on the pedestal
    const names = {};
    for (const c of st.claims) if (!(c.uid in names)) names[c.uid] = (await nameOf(env, c.uid)) || 'A Pulsebox player';
    const list = kind => st.claims.filter(c => c.kind === kind).map(c => ({ n: c.n, name: names[c.uid], at: c.at }));
    const left = kind => KINDS[kind].total - st.claims.filter(c => c.kind === kind).length;
    const out = { left: left('token'), total: KINDS.token.total, owners: list('token'), tickets: {}, chests: st.chests || 0 };
    for (const k of ['update', 'wish']) out.tickets[k] = { left: left(k), total: KINDS[k].total, owners: list(k) };
    out.recent = st.claims.slice().sort((a, b) => b.at - a.at).slice(0, 6).map(c => ({ kind: c.kind, n: c.n, name: names[c.uid], at: c.at }));
    const res = json(out, 200, 'public, max-age=60');
    if (cache) { const put = cache.put(key, res.clone()); if (ctx && ctx.waitUntil) ctx.waitUntil(put); else await put; }
    return res;
  }
  if (url.pathname === '/api/token/board' && request.method === 'GET') {
    const bk = new Request(url.origin + '/api/token/board');
    if (cache) { const hit = await cache.match(bk); if (hit) return hit; }
    const res = json(await (await stub.fetch('https://t/board', { method: 'POST', body: '{}' })).json(), 200, 'public, max-age=30');
    if (cache) { const put = cache.put(bk, res.clone()); if (ctx && ctx.waitUntil) ctx.waitUntil(put); else await put; }
    return res;
  }
  if (request.method !== 'POST') return json({ error: 'not found' }, 404);
  const who = await caller(request, env, verifyClaims);
  if (!who || !who.uid) return json({ error: 'sign in' }, 401);
  if (url.pathname === '/api/token/roll') {
    const odds = who.dev ? +(url.searchParams.get('odds') || 0) : 0, n = Math.max(0, Math.min(200, Math.floor(+url.searchParams.get('n') || 0)));
    // chests saved since the last batch ride along in the body
    let save = {}; try { const t = await request.text(); if (t) { const b = JSON.parse(t.slice(0, 2000)); if (b && typeof b.save === 'object') for (const k of CKINDS) { const v = Math.floor(+b.save[k] || 0); if (v > 0) save[k] = Math.min(400, v); } } } catch (e) {}
    const r = await stub.fetch('https://t/roll', { method: 'POST', body: JSON.stringify({ uid: who.uid, odds, n, save }) });
    const out = await r.json();
    // the board shows names: learn this account's once (and again if it had none yet)
    if (out.needName) { const nm = await nameOf(env, who.uid); if (nm) await stub.fetch('https://t/setname', { method: 'POST', body: JSON.stringify({ uid: who.uid, name: nm, k: keyOf(nm) }) }); }
    delete out.needName;
    if (out.won && cache) try { await cache.delete(key); } catch (e) {}
    return json(out, r.status);
  }
  if (['/api/token/stash', '/api/token/stash/open', '/api/token/gift', '/api/token/names'].includes(url.pathname)) {
    let b = {}; try { const t = await request.text(); if (t) b = JSON.parse(t.slice(0, 2000)) || {}; } catch (e) { return json({ error: 'bad json' }, 400); }
    if (url.pathname === '/api/token/stash') {
      const nm = await nameOf(env, who.uid);
      if (nm) await stub.fetch('https://t/setname', { method: 'POST', body: JSON.stringify({ uid: who.uid, name: nm, k: keyOf(nm) }) });
      return stub.fetch('https://t/stash', { method: 'POST', body: JSON.stringify({ uid: who.uid }) });
    }
    if (url.pathname === '/api/token/stash/open') {
      if (!CKINDS.includes(b.kind)) return json({ error: 'bad kind' }, 400);
      return stub.fetch('https://t/take', { method: 'POST', body: JSON.stringify({ uid: who.uid, kind: b.kind, n: Math.max(1, Math.min(50, Math.floor(+b.n || 1))) }) });
    }
    if (url.pathname === '/api/token/names') return stub.fetch('https://t/names', { method: 'POST', body: JSON.stringify({ uid: who.uid, q: keyOf(b.q).slice(0, 20) }) });
    const nm = await nameOf(env, who.uid);
    if (!nm) return json({ error: 'Pick a Pulsebox username first (on the home page), so they know who it is from.' }, 409);
    if (!CKINDS.includes(b.kind)) return json({ error: 'bad kind' }, 400);
    const n = Math.floor(+b.n || 0); if (n < 1 || n > 5000) return json({ error: 'Give between 1 and 5,000 chests.' }, 400);
    return stub.fetch('https://t/gift', { method: 'POST', body: JSON.stringify({ uid: who.uid, from: nm, to: keyOf(b.to), kind: b.kind, n }) });
  }
  if (url.pathname === '/api/token/inbox' || url.pathname === '/api/token/done') {
    const me = await nameOf(env, who.uid);
    if (!me || me.toLowerCase() !== OWNER) return json({ error: 'not yours' }, 403);
    if (url.pathname === '/api/token/done') {
      let b; try { b = JSON.parse((await request.text()).slice(0, 500)); } catch (e) { return json({ error: 'bad json' }, 400); }
      return stub.fetch('https://t/done', { method: 'POST', body: JSON.stringify({ kind: String(b.kind), n: +b.n, done: b.done ? 1 : 0 }) });
    }
    const st = await (await stub.fetch('https://t/inbox', { method: 'POST', body: '{}' })).json(), names = {};
    for (const c of st.items) if (!(c.uid in names)) names[c.uid] = (await nameOf(env, c.uid)) || 'A Pulsebox player';
    return json({ items: st.items.map(c => ({ kind: c.kind, n: c.n, name: names[c.uid], at: c.at, note: c.note || '', done: !!c.done })) });
  }
  if (url.pathname === '/api/token/note') {
    let b; try { b = JSON.parse((await request.text()).slice(0, 4000)); } catch (e) { return json({ error: 'bad json' }, 400); }
    const text = typeof b.text === 'string' ? b.text.trim().slice(0, 600) : '';
    if (!['token', 'update', 'wish'].includes(b.kind) || text.length < 3) return json({ error: 'Say what you want (at least a few words).' }, 400);
    const r = await stub.fetch('https://t/note', { method: 'POST', body: JSON.stringify({ uid: who.uid, kind: b.kind, text }) });
    const j = await r.json();
    if (!r.ok) return json(j, r.status);
    // filed with the bug reports, so it shows up on the owner's admin page
    if (env.BUGS) {
      const name = (await nameOf(env, who.uid)) || 'A Pulsebox player';
      const what = b.kind === 'token' ? 'PULSE TOKEN' : b.kind === 'update' ? 'UPDATE TICKET' : 'WISH TICKET';
      await env.BUGS.get(env.BUGS.idFromName('global')).fetch('https://bugs/add', { method: 'POST', body: JSON.stringify({
        game: 'pulse-chests', text: `[${what} #${j.n}] ${name} won ${b.kind === 'update' ? 'an' : 'a'} ${KINDS[b.kind].name} in Pulse Chests and asks for:\n\n${text}`,
        steps: b.kind === 'token' ? 'Prize: any game they can think of, made and put on Pulsebox (plus their name on the home page forever).' : b.kind === 'update' ? 'Prize: one update to their favourite game.' : 'Prize: any one thing added to any Pulsebox game.',
        contact: name, info: JSON.stringify({ prize: b.kind, n: j.n, account: who.uid, email: who.email || '' }), who: 'ticket-' + who.uid.slice(0, 16),
      }) });
    }
    return json({ ok: true, n: j.n });
  }
  return json({ error: 'not found' }, 404);
}

export class TokenVault {
  constructor(state) {
    this.sql = state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS claims (kind TEXT NOT NULL, n INTEGER NOT NULL, uid TEXT NOT NULL, at INTEGER NOT NULL, note TEXT, PRIMARY KEY (kind, n));
      CREATE TABLE IF NOT EXISTS rolls (uid TEXT PRIMARY KEY, last INTEGER NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, total INTEGER NOT NULL);`);
    // (added with batched rolls: how many chests this account may still claim right now)
    try { this.sql.exec('ALTER TABLE rolls ADD COLUMN bank REAL NOT NULL DEFAULT 30'); } catch (e) {}
    try { this.sql.exec('ALTER TABLE claims ADD COLUMN done INTEGER NOT NULL DEFAULT 0'); } catch (e) {}
    // how many chests have been opened in the whole world (every chest that got a world-prize roll), started from
    // what the rolls table already counted
    this.sql.exec('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v INTEGER NOT NULL)');
    // the weekly board, the names it shows, saved chests, gifts, the weekly prizes paid, and the daily save caps
    this.sql.exec(`CREATE TABLE IF NOT EXISTS week (wk INTEGER NOT NULL, uid TEXT NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (wk, uid));
      CREATE INDEX IF NOT EXISTS week_n ON week (wk, n DESC, at ASC);
      CREATE TABLE IF NOT EXISTS pnames (uid TEXT PRIMARY KEY, name TEXT NOT NULL, k TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS pnames_k ON pnames (k);
      CREATE TABLE IF NOT EXISTS stash (uid TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (uid, kind));
      CREATE TABLE IF NOT EXISTS gifts (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, src TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS gifts_uid ON gifts (uid, seen);
      CREATE TABLE IF NOT EXISTS prizes (wk INTEGER PRIMARY KEY, uid TEXT, n INTEGER NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS savecap (uid TEXT NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (uid, kind));`);
    try { this.sql.exec('ALTER TABLE rolls ADD COLUMN credit INTEGER NOT NULL DEFAULT 0'); } catch (e) {}
    if (!this.sql.exec("SELECT 1 FROM meta WHERE k = 'chests'").toArray().length) this.sql.exec("INSERT INTO meta (k, v) VALUES ('chests', ?)", this.sql.exec('SELECT COALESCE(SUM(total), 0) AS n FROM rolls').toArray()[0].n);
  }
  claims() { return this.sql.exec('SELECT kind, n, uid, at FROM claims ORDER BY kind, n').toArray(); }
  stashOf(uid) { const o = {}; for (const k of CKINDS) o[k] = 0; for (const r of this.sql.exec('SELECT kind, n FROM stash WHERE uid = ?', uid).toArray()) o[r.kind] = r.n; return o; }
  addStash(uid, kind, n) { this.sql.exec('INSERT INTO stash (uid, kind, n) VALUES (?, ?, ?) ON CONFLICT(uid, kind) DO UPDATE SET n = n + ?', uid, kind, n, n); }
  nameFor(uid) { const r = this.sql.exec('SELECT name FROM pnames WHERE uid = ?', uid).toArray()[0]; return r ? r.name : 'A Pulsebox player'; }
  // when a week has ended, its #1 gets the prize (once)
  payout(now) {
    const prev = weekOf(now) - 1;
    if (this.sql.exec('SELECT 1 FROM prizes WHERE wk = ?', prev).toArray().length) return;
    const top = this.sql.exec('SELECT uid, n FROM week WHERE wk = ? ORDER BY n DESC, at ASC LIMIT 1', prev).toArray()[0];
    this.sql.exec('INSERT INTO prizes (wk, uid, n, at) VALUES (?, ?, ?, ?)', prev, top ? top.uid : null, top ? top.n : 0, now);
    if (top) for (const k of CKINDS) { this.addStash(top.uid, k, PRIZE[k]); this.sql.exec('INSERT INTO gifts (uid, src, kind, n, at) VALUES (?, ?, ?, ?, ?)', top.uid, '🏆 Weekly #1 prize', k, PRIZE[k], now); }
  }
  rankIn(wk, uid) { const m = this.sql.exec('SELECT n, at FROM week WHERE wk = ? AND uid = ?', wk, uid).toArray()[0]; if (!m) return { n: 0, rank: 0 }; return { n: m.n, rank: this.sql.exec('SELECT COUNT(*) AS c FROM week WHERE wk = ? AND (n > ? OR (n = ? AND at < ?))', wk, m.n, m.n, m.at).toArray()[0].c + 1 }; }
  lefts(cl) { const o = {}; for (const k in KINDS) o[k] = KINDS[k].total - cl.filter(c => c.kind === k).length; return o; }
  async fetch(request) {
    const p = new URL(request.url).pathname, b = await request.json(), now = Date.now();
    if (p === '/status') return json({ claims: this.claims(), chests: this.sql.exec("SELECT v FROM meta WHERE k = 'chests'").toArray()[0].v });
    if (p === '/inbox') return json({ items: this.sql.exec('SELECT kind, n, uid, at, note, done FROM claims ORDER BY at DESC').toArray() });
    if (p === '/done') { this.sql.exec('UPDATE claims SET done = ? WHERE kind = ? AND n = ?', b.done, b.kind, b.n); return json({ ok: true }); }
    if (p === '/note') {
      const c = this.sql.exec('SELECT n, note FROM claims WHERE kind = ? AND uid = ?', b.kind, b.uid).toArray()[0];
      if (!c) return json({ error: 'You have not won one of those.' }, 403);
      if (c.note) return json({ error: 'You already sent your request.' }, 409);
      this.sql.exec('UPDATE claims SET note = ? WHERE kind = ? AND uid = ?', b.text, b.kind, b.uid);
      return json({ ok: true, n: c.n });
    }
    if (p === '/setname') { this.sql.exec('INSERT INTO pnames (uid, name, k, at) VALUES (?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET name = excluded.name, k = excluded.k', b.uid, String(b.name).slice(0, 24), String(b.k).slice(0, 24), now); return json({ ok: true }); }
    if (p === '/board') {
      this.payout(now);
      const wk = weekOf(now), top = this.sql.exec('SELECT uid, n FROM week WHERE wk = ? ORDER BY n DESC, at ASC LIMIT 20', wk).toArray();
      const lp = this.sql.exec('SELECT uid, n FROM prizes WHERE wk = ?', wk - 1).toArray()[0];
      return json({ wk, ends: EPOCH + (wk + 1) * WEEK, top: top.map((r, i) => ({ rank: i + 1, name: this.nameFor(r.uid), n: r.n })), last: lp && lp.uid ? { name: this.nameFor(lp.uid), n: lp.n } : null, prize: PRIZE });
    }
    if (p === '/stash') {
      this.payout(now);
      const wk = weekOf(now), gifts = this.sql.exec('SELECT id, src, kind, n, at FROM gifts WHERE uid = ? AND seen = 0 ORDER BY id LIMIT 50', b.uid).toArray();
      if (gifts.length) this.sql.exec('UPDATE gifts SET seen = 1 WHERE uid = ? AND id <= ?', b.uid, gifts[gifts.length - 1].id);
      return json({ stash: this.stashOf(b.uid), gifts: gifts.map(g => ({ from: g.src, kind: g.kind, n: g.n, at: g.at })), week: this.rankIn(wk, b.uid), ends: EPOCH + (wk + 1) * WEEK, named: this.sql.exec('SELECT 1 FROM pnames WHERE uid = ?', b.uid).toArray().length > 0 });
    }
    if (p === '/take') {
      const st = this.stashOf(b.uid), n = Math.min(b.n, st[b.kind]);
      if (n < 1) return json({ error: 'None of those saved.', stash: st }, 409);
      this.sql.exec('UPDATE stash SET n = n - ? WHERE uid = ? AND kind = ?', n, b.uid, b.kind);
      this.sql.exec('INSERT INTO rolls (uid, last, day, count, total, bank, credit) VALUES (?, 0, ?, 0, 0, ?, ?) ON CONFLICT(uid) DO UPDATE SET credit = credit + ?', b.uid, new Date(now).toISOString().slice(0, 10), BANK / 2, n, n);
      st[b.kind] -= n; return json({ ok: true, n, stash: st });
    }
    if (p === '/gift') {
      const to = b.to ? this.sql.exec('SELECT uid, name FROM pnames WHERE k = ?', b.to).toArray()[0] : null;
      if (!to) return json({ error: 'No Pulse Chests player has that username.' }, 404);
      if (to.uid === b.uid) return json({ error: 'You cannot gift chests to yourself.' }, 400);
      const st = this.stashOf(b.uid); if (st[b.kind] < b.n) return json({ error: 'You only have ' + st[b.kind] + ' of those saved.' }, 409);
      this.sql.exec('UPDATE stash SET n = n - ? WHERE uid = ? AND kind = ?', b.n, b.uid, b.kind);
      this.addStash(to.uid, b.kind, b.n);
      this.sql.exec('INSERT INTO gifts (uid, src, kind, n, at) VALUES (?, ?, ?, ?, ?)', to.uid, String(b.from).slice(0, 24), b.kind, b.n, now);
      st[b.kind] -= b.n; return json({ ok: true, stash: st, to: to.name });
    }
    if (p === '/names') {
      const rows = this.sql.exec("SELECT name FROM pnames WHERE uid != ? AND k LIKE ? ORDER BY at DESC LIMIT 8", b.uid, (b.q || '') + '%').toArray();
      return json({ names: rows.map(r => r.name) });
    }
    if (p === '/roll') {
      const cl = this.claims(), left = this.lefts(cl), mine = new Set(cl.filter(c => c.uid === b.uid).map(c => c.kind));
      const day = new Date(now).toISOString().slice(0, 10), wk = weekOf(now);
      const row = this.sql.exec('SELECT last, day, count, bank, credit FROM rolls WHERE uid = ?', b.uid).toArray()[0];
      if (row && now - row.last < GAP) return json({ won: null, left, rolled: 0, saved: {}, wait: GAP - (now - row.last) }, 429);
      const count = row && row.day === day ? row.count : 0;
      // chests taken out of the saved pile were already paid for: they roll first, without the bucket
      const credit = row ? row.credit || 0 : 0, fromCredit = Math.min(b.n || 0, credit);
      // the bucket refills one chest every RATE ms, up to BANK; it pays for new chests, opened or saved
      let bank = Math.min(BANK, row ? row.bank + (now - row.last) / RATE : BANK / 2), room = Math.max(0, Math.min(Math.floor(bank), DAY_MAX - count));
      const use = Math.min((b.n || 0) - fromCredit, room); room -= use;
      // saved chests: within the bucket and each kind's daily cap
      const saved = {}; let nSaved = 0;
      for (const k of CKINDS) {
        const want = Math.min(room, b.save && b.save[k] || 0); if (want <= 0) continue;
        const cap = this.sql.exec('SELECT day, n FROM savecap WHERE uid = ? AND kind = ?', b.uid, k).toArray()[0], had = cap && cap.day === day ? cap.n : 0, ok = Math.max(0, Math.min(want, SAVECAP[k] - had));
        if (!ok) continue;
        this.sql.exec('INSERT INTO savecap (uid, day, kind, n) VALUES (?, ?, ?, ?) ON CONFLICT(uid, kind) DO UPDATE SET day = excluded.day, n = excluded.n', b.uid, k, day, had + ok);
        this.addStash(b.uid, k, ok); saved[k] = ok; nSaved += ok; room -= ok;
      }
      const took = use + nSaved;
      bank -= took;
      this.sql.exec('INSERT INTO rolls (uid, last, day, count, total, bank, credit) VALUES (?, ?, ?, ?, ?, ?, 0) ON CONFLICT(uid) DO UPDATE SET last = excluded.last, day = excluded.day, count = excluded.count, total = total + ?, bank = excluded.bank, credit = credit - ?',
        b.uid, now, day, count + took, use + fromCredit, bank, use + fromCredit, fromCredit);
      if (use + fromCredit) this.sql.exec("UPDATE meta SET v = v + ? WHERE k = 'chests'", use + fromCredit);
      // this week's board: chests found by playing (not ones taken back out of the saved pile)
      if (took) { this.payout(now); this.sql.exec('INSERT INTO week (wk, uid, n, at) VALUES (?, ?, ?, ?) ON CONFLICT(wk, uid) DO UPDATE SET n = n + ?, at = excluded.at', wk, b.uid, took, now, took); }
      const needName = !this.sql.exec('SELECT 1 FROM pnames WHERE uid = ?', b.uid).toArray().length;
      const rolled = use + fromCredit, base = { left, rolled, saved, wait: GAP, needName, week: this.rankIn(wk, b.uid) };
      // nothing left this account could still win: no need to roll at all
      if (!Object.keys(KINDS).some(k => left[k] > 0 && !mine.has(k))) return json({ won: null, ...base, done: true });
      const us = new Uint32Array(Math.max(1, rolled)); crypto.getRandomValues(us);
      for (let i = 0; i < rolled; i++) {
        let r = us[i] / 4294967296;
        for (const k of Object.keys(KINDS)) {
          // (a local test run, signed in with a dev token on localhost only, may ask for easier odds to see a win)
          // the first Pulse Token is 1 in TOKEN_ODDS; once it is found, the last one is 1 in LAST_TOKEN_ODDS
          const od = b.odds > 0 ? b.odds : k === 'token' ? (left.token < KINDS.token.total ? LAST_TOKEN_ODDS : ODDS.token) : ticketOdds(KINDS[k].total - left[k]);
          const pk = left[k] > 0 ? 1 / od : 0;
          if (r < pk) {
            if (mine.has(k)) break;
            const n = KINDS[k].total - left[k] + 1;
            this.sql.exec('INSERT INTO claims (kind, n, uid, at) VALUES (?, ?, ?, ?)', k, n, b.uid, now);
            left[k]--;
            return json({ ...base, won: k, n, left });
          }
          r -= pk;
        }
      }
      return json({ won: null, ...base });
    }
    return json({ error: 'not found' }, 404);
  }
}
