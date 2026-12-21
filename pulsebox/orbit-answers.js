// ORBITRARY'S ANSWER TALLY: how many players gave each answer to each of the day's prompts, so the game can say how rare
// an answer is (1 in N). One Durable Object keeps the counts. Answers are sent as a short key (the game matches what
// was typed against its own list first), so nothing a player types freely is stored or shown to anyone.
//
//   POST /api/orbit/answer   <- { d: 'YYYY-MM-DD', p: promptId, k: answerKey | '' }  -> { c: { key: n }, t }
//        counts the answer once per player (by a hashed IP, per prompt per day; a second answer just reads the counts)
//        and returns every count for that prompt. k '' (a wrong answer or out of time) counts nothing.
//   GET  /api/orbit/day?d=YYYY-MM-DD&p=a,b,c                                         -> { a: { c, t }, ... }   cached 30 s
// Only today (UTC) and the days either side are accepted. A prompt keeps at most MAXK different answers. Old days'
// player marks are cleared as new answers come in; the counts themselves are tiny and kept.
const KEYRE = /^[a-z0-9]{1,40}$/, PRE = /^[a-z0-9-]{1,40}$/, MAXK = 700;
const dayStr = t => new Date(t).toISOString().slice(0, 10);
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, h) });

export class OrbitTally {
  constructor(state) { this.s = state.storage; }
  async fetch(req) {
    const u = new URL(req.url), b = await req.json().catch(() => ({}));
    if (u.pathname === '/answer') {
      const { d, p, k, ip } = b, ck = 'c:' + d + ':' + p, ik = 'i:' + d + ':' + p + ':' + ip;
      const cur = (await this.s.get(ck)) || { c: {}, t: 0 };
      if (k && !(await this.s.get(ik))) {
        if (cur.c[k] || Object.keys(cur.c).length < MAXK) { cur.c[k] = (cur.c[k] || 0) + 1; cur.t++; await this.s.put(ck, cur); }
        await this.s.put(ik, 1);
      }
      // now and then, clear the player marks of a day that is over
      if (Math.random() < .02) { const old = 'i:' + dayStr(Date.now() - 3 * 864e5); const m = await this.s.list({ prefix: old, limit: 256 }); if (m.size) await this.s.delete([...m.keys()]); }
      return json(cur);
    }
    if (u.pathname === '/day') { const out = {}; for (const p of b.ps || []) out[p] = (await this.s.get('c:' + b.d + ':' + p)) || { c: {}, t: 0 }; return json(out); }
    return json({ error: 'not found' }, 404);
  }
}

async function ipHash(request) { const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'local'; const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('orbitrary:' + ip)); return [...new Uint8Array(h)].slice(0, 10).map(x => x.toString(16).padStart(2, '0')).join(''); }

export async function orbitApi(request, env) {
  const url = new URL(request.url), stub = env.ORBIT.get(env.ORBIT.idFromName('tally')), now = Date.now();
  const days = [dayStr(now - 864e5), dayStr(now), dayStr(now + 864e5)];
  if (url.pathname === '/api/orbit/answer' && request.method === 'POST') {
    let b; try { b = await request.json(); } catch (e) { return json({ error: 'bad body' }, 400); }
    const d = String(b.d || ''), p = String(b.p || ''), k = String(b.k || '');
    if (!days.includes(d) || !PRE.test(p) || (k && !KEYRE.test(k))) return json({ error: 'bad answer' }, 400);
    return stub.fetch('https://o/answer', { method: 'POST', body: JSON.stringify({ d, p, k, ip: await ipHash(request) }) });
  }
  if (url.pathname === '/api/orbit/day' && request.method === 'GET') {
    const d = url.searchParams.get('d') || '', ps = (url.searchParams.get('p') || '').split(',').filter(p => PRE.test(p)).slice(0, 10);
    if (!/^\d{4}-\d\d-\d\d$/.test(d) || !ps.length) return json({ error: 'bad request' }, 400);
    const r = await stub.fetch('https://o/day', { method: 'POST', body: JSON.stringify({ d, ps }) });
    return json(await r.json(), 200, { 'Cache-Control': 'public, max-age=30' });
  }
  return json({ error: 'not found' }, 404);
}
