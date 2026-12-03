# Duelpoint's family friendly mode for everyone (applied to api.js by build.sh): GET /api/family says whether it is on;
# POST /api/family/code with the owner's code turns it on or off. Only the codes' SHA-256 fingerprints are here, the
# compare is constant-time, and an address that sends 8 wrong codes is locked out for 15 minutes (the admin gate).
import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
if '/api/family' in s: sys.exit(0)
ON = 'ca184b53586b04c1dfff08d59ce955299f505e8644777e150c33554b3aa6b027'
OFF = '38550e0fa2e88bce74d9a1e2d57e19403b3f57fb484672cdde8d02930625036a'
def rep(a, b):
    global s
    assert s.count(a) == 1, a[:60]; s = s.replace(a, b)
rep("  const ok = await admin();\n", """  if (url.pathname === '/api/family' && request.method === 'GET') {
    const r = await stub.fetch('https://bugs/family'); return new Response(r.body, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=15', 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' } });
  }
  if (url.pathname === '/api/family/code') {
    if (request.method !== 'POST') return json({ error: 'method' }, 405);
    const who = (await sha('pulsebox-family|' + (request.headers.get('cf-connecting-ip') || ''))).slice(0, 24);
    if ((await stub.fetch('https://bugs/gate', { method: 'POST', body: JSON.stringify({ who }) })).status === 429) return json({ error: 'Too many wrong codes. Try again in 15 minutes.' }, 429);
    const body = (await request.text()).slice(0, 400); let b; try { b = JSON.parse(body); } catch (e) { return json({ error: 'bad code' }, 400); }
    const h = await sha('dp-family|' + String(b.code || '').trim().toUpperCase()), same = w => { let d = 0; for (let i = 0; i < w.length; i++) d |= w.charCodeAt(i) ^ h.charCodeAt(i); return !d; };
    const on = same('""" + ON + """') ? true : same('""" + OFF + """') ? false : null;
    if (on === null) { await stub.fetch('https://bugs/fail', { method: 'POST', body: JSON.stringify({ who }) }); return json({ error: 'That code does nothing.' }, 401); }
    return stub.fetch('https://bugs/family/set', { method: 'POST', body: JSON.stringify({ on, at: Date.now() }) });
  }
  const ok = await admin();
""")
rep("""    if (url.pathname === '/banner/set') {""", """    if (url.pathname === '/family') { const r = this.sql.exec("SELECT v FROM kv WHERE k = 'family'").toArray()[0]; return json(r ? JSON.parse(r.v) : { on: false, at: 0 }); }
    if (url.pathname === '/family/set') { const v = await request.text(); this.sql.exec("INSERT INTO kv (k, v) VALUES ('family', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", v); return json({ ok: true, saved: JSON.parse(v) }); }
    if (url.pathname === '/banner/set') {""")
rep("url.pathname === '/api/banner' || url.pathname === '/api/banner/admin') return bugs(", "url.pathname === '/api/banner' || url.pathname === '/api/banner/admin' || url.pathname === '/api/family' || url.pathname === '/api/family/code') return bugs(")
open(p, 'w', encoding='utf8').write(s)
