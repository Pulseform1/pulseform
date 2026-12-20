// WORLD PRIZES: the rarest things in Pulsebox, rolled on the server so nobody can fake one, and limited for good.
//
//   Pulse Token     2 in the whole world, ever   (one in TOKEN_ODDS per roll)
//   Update Ticket   5 ever: one update to the winner's favourite game                    (one in TICKET_ODDS)
//   Wish Ticket     5 ever: any one thing the winner wants added to any Pulsebox game   (one in TICKET_ODDS)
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
  if (request.method !== 'POST') return json({ error: 'not found' }, 404);
  const who = await caller(request, env, verifyClaims);
  if (!who || !who.uid) return json({ error: 'sign in' }, 401);
  if (url.pathname === '/api/token/roll') {
    const odds = who.dev ? +(url.searchParams.get('odds') || 0) : 0, n = Math.max(1, Math.min(BANK, Math.floor(+url.searchParams.get('n') || 1)));
    const r = await stub.fetch('https://t/roll', { method: 'POST', body: JSON.stringify({ uid: who.uid, odds, n }) });
    const out = await r.json();
    if (out.won && cache) try { await cache.delete(key); } catch (e) {}
    return json(out, r.status);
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
    if (!this.sql.exec("SELECT 1 FROM meta WHERE k = 'chests'").toArray().length) this.sql.exec("INSERT INTO meta (k, v) VALUES ('chests', ?)", this.sql.exec('SELECT COALESCE(SUM(total), 0) AS n FROM rolls').toArray()[0].n);
  }
  claims() { return this.sql.exec('SELECT kind, n, uid, at FROM claims ORDER BY kind, n').toArray(); }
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
    if (p === '/roll') {
      const cl = this.claims(), left = this.lefts(cl), mine = new Set(cl.filter(c => c.uid === b.uid).map(c => c.kind));
      // nothing left this account could still win: no need to roll at all
      if (!Object.keys(KINDS).some(k => left[k] > 0 && !mine.has(k))) return json({ won: null, left, wait: 0, done: true });
      const day = new Date(now).toISOString().slice(0, 10);
      const row = this.sql.exec('SELECT last, day, count, bank FROM rolls WHERE uid = ?', b.uid).toArray()[0];
      if (row && now - row.last < GAP) return json({ won: null, left, rolled: 0, wait: GAP - (now - row.last) }, 429);
      const count = row && row.day === day ? row.count : 0;
      if (count >= DAY_MAX) return json({ won: null, left, rolled: 0, wait: Date.parse(day + 'T00:00:00Z') + 864e5 - now }, 429);
      // the bucket refills one chest every RATE ms, up to BANK
      const bank = Math.min(BANK, row ? row.bank + (now - row.last) / RATE : BANK / 2), use = Math.max(0, Math.min(b.n || 1, Math.floor(bank), DAY_MAX - count));
      this.sql.exec('INSERT INTO rolls (uid, last, day, count, total, bank) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET last = excluded.last, day = excluded.day, count = excluded.count, total = total + ?, bank = excluded.bank',
        b.uid, now, day, count + use, use, bank - use, use);
      if (use) this.sql.exec("UPDATE meta SET v = v + ? WHERE k = 'chests'", use);
      const us = new Uint32Array(Math.max(1, use)); crypto.getRandomValues(us);
      for (let i = 0; i < use; i++) {
        let r = us[i] / 4294967296;
        for (const k of Object.keys(KINDS)) {
          // (a local test run, signed in with a dev token on localhost only, may ask for easier odds to see a win)
          // the first Pulse Token is 1 in TOKEN_ODDS; once it is found, the last one is 1 in LAST_TOKEN_ODDS
          const od = b.odds > 0 ? b.odds : k === 'token' && left.token < KINDS.token.total ? LAST_TOKEN_ODDS : ODDS[k];
          const pk = left[k] > 0 ? 1 / od : 0;
          if (r < pk) {
            if (mine.has(k)) break;
            const n = KINDS[k].total - left[k] + 1;
            this.sql.exec('INSERT INTO claims (kind, n, uid, at) VALUES (?, ?, ?, ?)', k, n, b.uid, now);
            left[k]--;
            return json({ won: k, n, left, rolled: use, wait: GAP });
          }
          r -= pk;
        }
      }
      return json({ won: null, left, rolled: use, wait: GAP });
    }
    return json({ error: 'not found' }, 404);
  }
}
