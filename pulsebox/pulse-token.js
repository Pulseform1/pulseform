// PULSE TOKENS: the rarest thing in Pulsebox. Only two will ever exist, in the whole world, for good.
//
// The chest game (Pulse Chests) rolls every normal prize on the player's own device. Only the Pulse Token is rolled here,
// on the server, so nobody can fake one. Each signed-in account may roll at most once every GAP ms (and DAY_MAX times a
// day), whatever upgrades it has, so buying faster chests never buys better token odds. The first two winners keep a
// token forever; after that the roll answers { left: 0 } and the game stops asking.
//
//   GET  /api/token        -> { left, total, owners: [{ n, name, at }] }       (cached at the edge for 60 s, so the hub's
//                                                                               pedestals cost almost nothing)
//   POST /api/token/roll   (Authorization: Bearer <Firebase ID token>)
//                          -> { won, n?, left, wait }   wait = ms until this account may roll again
//
// One Durable Object (TokenVault, name 'world') holds the two slots and each account's last roll.

import { verifyClaims } from './api.js';
import { caller } from './elite.js';

export const TOTAL = 2;
// one in ODDS per roll. With a roll at most every 45 s, one player rolling all day long (DAY_MAX) needs about a year
// on average; a few hundred players together find the first token in weeks. Rare, but it does happen.
export const ODDS = 250000, GAP = 45000, DAY_MAX = 800;

const json = (body, status = 200, cache = 'no-store') => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': cache, 'x-content-type-options': 'nosniff' } });

async function nameOf(env, uid) {
  if (!env.PLAYERS) return null;
  try {
    const r = await env.PLAYERS.get(env.PLAYERS.idFromName('global')).fetch('https://p/me', { method: 'POST', body: JSON.stringify({ uid }) });
    const j = await r.json(); return j && j.name ? j.name : null;
  } catch (e) { return null; }
}

export async function tokenApi(request, env, ctx) {
  const url = new URL(request.url);
  const stub = env.TOKENS.get(env.TOKENS.idFromName('world'));
  if (url.pathname === '/api/token' && request.method === 'GET') {
    const cache = typeof caches !== 'undefined' ? caches.default : null, key = new Request(url.origin + '/api/token');
    if (cache) { const hit = await cache.match(key); if (hit) return hit; }
    const st = await (await stub.fetch('https://t/status', { method: 'POST', body: '{}' })).json();
    // names are looked up when shown, so a winner who picks a username later still gets it on the pedestal
    for (const o of st.owners) { o.name = (await nameOf(env, o.uid)) || 'A Pulsebox player'; delete o.uid; }
    const res = json(st, 200, 'public, max-age=60');
    if (cache) { const put = cache.put(key, res.clone()); if (ctx && ctx.waitUntil) ctx.waitUntil(put); else await put; }
    return res;
  }
  if (url.pathname === '/api/token/roll' && request.method === 'POST') {
    const who = await caller(request, env, verifyClaims);
    if (!who || !who.uid) return json({ error: 'sign in' }, 401);
    const r = await stub.fetch('https://t/roll', { method: 'POST', body: JSON.stringify({ uid: who.uid, odds: who.dev ? +(url.searchParams.get('odds') || 0) : 0 }) });
    const out = await r.json();
    if (out.won && cacheable()) try { await caches.default.delete(new Request(url.origin + '/api/token')); } catch (e) {}
    return json(out, r.status);
  }
  return json({ error: 'not found' }, 404);
}
const cacheable = () => typeof caches !== 'undefined' && caches.default;

export class TokenVault {
  constructor(state) {
    this.sql = state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS slots (n INTEGER PRIMARY KEY, uid TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS rolls (uid TEXT PRIMARY KEY, last INTEGER NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, total INTEGER NOT NULL);`);
  }
  owners() { return this.sql.exec('SELECT n, uid, at FROM slots ORDER BY n').toArray(); }
  async fetch(request) {
    const p = new URL(request.url).pathname, b = await request.json(), now = Date.now();
    if (p === '/status') { const o = this.owners(); return json({ left: TOTAL - o.length, total: TOTAL, owners: o }); }
    if (p === '/roll') {
      const owners = this.owners(), left = TOTAL - owners.length;
      if (left <= 0) return json({ won: false, left: 0, wait: 0 });
      if (owners.some(o => o.uid === b.uid)) return json({ won: false, left, wait: 0, own: true });   // one per account
      const day = new Date(now).toISOString().slice(0, 10);
      const row = this.sql.exec('SELECT last, day, count, total FROM rolls WHERE uid = ?', b.uid).toArray()[0];
      if (row && now - row.last < GAP) return json({ won: false, left, wait: GAP - (now - row.last) }, 429);
      const count = row && row.day === day ? row.count : 0;
      if (count >= DAY_MAX) return json({ won: false, left, wait: Date.parse(day + 'T00:00:00Z') + 864e5 - now }, 429);
      this.sql.exec('INSERT INTO rolls (uid, last, day, count, total) VALUES (?, ?, ?, ?, 1) ON CONFLICT(uid) DO UPDATE SET last = excluded.last, day = excluded.day, count = ?, total = total + 1',
        b.uid, now, day, count + 1, count + 1);
      const u = new Uint32Array(1); crypto.getRandomValues(u);
      // (a local test run, signed in with a dev token on localhost only, may ask for easier odds to see a win)
      if (u[0] % (b.odds > 0 ? b.odds : ODDS) !== 0) return json({ won: false, left, wait: GAP });
      const n = TOTAL - left + 1;
      this.sql.exec('INSERT INTO slots (n, uid, at) VALUES (?, ?, ?)', n, b.uid, now);
      return json({ won: true, n, left: left - 1, wait: 0 });
    }
    return json({ error: 'not found' }, 404);
  }
}
