# Duelpoint's admin panel on the server (applied to api.js by build.sh, after family-flag.py).
#
# Players: every copy of Duelpoint makes itself a gift ID (DP + 8 letters, shown in Settings) and a secret key. The first
# time it calls in, the server ties that ID to a fingerprint of the key (SHA-256; the key itself is never stored), so only
# that player can collect what is sent to that ID.
#   POST /api/dp/inbox  <- { pid, key }          -> { gifts: [{ id, items, note }] }   (gifts not yet collected)
#   POST /api/dp/ack    <- { pid, key, ids }     -> { ok }                             (the game has them; stop sending)
#   POST /api/dp/redeem <- { pid, key, code }    -> { items, note } | { error }        (8 wrong codes: 15 minute lockout)
#   GET  /api/dp/event                           -> the live event: { id, msg, coinX, sale, gift, until } or {}
# The owner (header x-admin-key, the same key as the bugs and picks pages, with the same lockout):
#   GET  /api/dp/admin/state                     -> { players, active, codes, gifts, event }
#   POST /api/dp/admin/gift    <- { to: [pid], items, note }
#   POST /api/dp/admin/code    <- { code?, items, uses, days, note } -> { code }
#   POST /api/dp/admin/codedel <- { code }
#   POST /api/dp/admin/event   <- { msg, coinX, sale, gift, hours } | { off: true }
#   POST /api/dp/admin/lookup  <- { pid }        -> { player, gifts }
# items: up to 20 of { t: 'coins', n } | { t: 'skin', id: 'line:gun' or 'line:*' } | { t: 'banner', k } | { t: 'title', k }.
# The server checks their shape; the game checks them against its own catalogue and ignores anything it does not know.
import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
if '/api/dp/' in s: sys.exit(0)
def rep(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:70]); s = s.replace(a, b)

# the worker: the player calls (before the admin check), then the admin calls (after it)
rep("  const ok = await admin();\n", """  // DUELPOINT GIFTS, CODES AND EVENTS (dp-admin.py)
  if (url.pathname === '/api/dp/event' && request.method === 'GET') {
    const r = await stub.fetch('https://bugs/dp/event'); return new Response(r.body, { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=20', 'x-content-type-options': 'nosniff' } });
  }
  if (url.pathname === '/api/dp/inbox' || url.pathname === '/api/dp/ack' || url.pathname === '/api/dp/redeem') {
    if (request.method !== 'POST') return json({ error: 'method' }, 405);
    let b; try { b = JSON.parse((await request.text()).slice(0, 4000)); } catch (e) { return json({ error: 'bad request' }, 400); }
    const pid = String(b.pid || ''), key = String(b.key || '');
    if (!/^DP[A-Z2-9]{8}$/.test(pid) || !/^[A-Za-z0-9]{24}$/.test(key)) return json({ error: 'bad id' }, 400);
    const kh = await sha('dp-key|' + key);
    if (url.pathname === '/api/dp/redeem') {
      const who = (await sha('pulsebox-dpcode|' + (request.headers.get('cf-connecting-ip') || ''))).slice(0, 24);
      if ((await stub.fetch('https://bugs/gate', { method: 'POST', body: JSON.stringify({ who }) })).status === 429) return json({ error: 'Too many wrong codes. Try again in 15 minutes.' }, 429);
      const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24);
      const r = await stub.fetch('https://bugs/dp/redeem', { method: 'POST', body: JSON.stringify({ pid, kh, code }) });
      if (r.status === 404) await stub.fetch('https://bugs/fail', { method: 'POST', body: JSON.stringify({ who }) });
      return r;
    }
    const ids = Array.isArray(b.ids) ? b.ids.slice(0, 60).map(Number).filter(n => Number.isInteger(n) && n > 0) : [];
    return stub.fetch('https://bugs/dp/' + url.pathname.slice(8), { method: 'POST', body: JSON.stringify({ pid, kh, ids }) });
  }
  const ok = await admin();
""")
rep("  if (url.pathname === '/api/banner/admin') {\n", """  if (url.pathname.startsWith('/api/dp/admin/')) {
    const what = url.pathname.slice(14);
    if (what === 'state') return stub.fetch('https://bugs/dp/admin/state');
    if (request.method !== 'POST' || !['gift', 'code', 'codedel', 'event', 'lookup'].includes(what)) return json({ error: 'unknown' }, 404);
    return stub.fetch('https://bugs/dp/admin/' + what, { method: 'POST', body: (await request.text()).slice(0, 20000) });
  }
  if (url.pathname === '/api/banner/admin') {
""")
rep("url.pathname === '/api/family/code') return bugs(", "url.pathname === '/api/family/code' || url.pathname.startsWith('/api/dp/')) return bugs(")

# the storage object: four tables, and the handler for /dp/*
rep("""    try { this.sql.exec("ALTER TABLE bugs ADD COLUMN tok TEXT NOT NULL DEFAULT ''"); } catch (e) {}
  }
""", """    try { this.sql.exec("ALTER TABLE bugs ADD COLUMN tok TEXT NOT NULL DEFAULT ''"); } catch (e) {}
    this.sql.exec('CREATE TABLE IF NOT EXISTS dp_players (pid TEXT PRIMARY KEY, kh TEXT NOT NULL, first INTEGER NOT NULL, last INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS dp_gifts (id INTEGER PRIMARY KEY AUTOINCREMENT, pid TEXT NOT NULL, items TEXT NOT NULL, note TEXT NOT NULL, t INTEGER NOT NULL, got INTEGER NOT NULL DEFAULT 0)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS dp_codes (code TEXT PRIMARY KEY, items TEXT NOT NULL, note TEXT NOT NULL, uses INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, until INTEGER NOT NULL, t INTEGER NOT NULL)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS dp_redeemed (code TEXT NOT NULL, pid TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (code, pid))');
  }
  // Duelpoint gifts, codes and events (dp-admin.py)
  async dp(what, request, now) {
    const body = async () => { try { return JSON.parse(await request.text()); } catch (e) { return {}; } };
    const items = a => { if (!Array.isArray(a) || !a.length || a.length > 20) return null; const out = [];
      for (const i of a) { if (!i || typeof i !== 'object') return null;
        if (i.t === 'coins' && Number.isInteger(i.n) && i.n > 0 && i.n <= 1000000) out.push({ t: 'coins', n: i.n });
        else if (i.t === 'skin' && /^[a-z0-9]{1,24}:([a-z0-9]{1,16}|\\*)$/.test(String(i.id))) out.push({ t: 'skin', id: i.id });
        else if ((i.t === 'banner' || i.t === 'title') && typeof i.k === 'string' && i.k.length && i.k.length <= 40) out.push({ t: i.t, k: i.k });
        else return null; }
      return out; };
    const note = v => typeof v === 'string' ? v.slice(0, 140) : '';
    const event = () => { const r = this.sql.exec("SELECT v FROM kv WHERE k = 'dpevent'").toArray()[0], e = r ? JSON.parse(r.v) : null; return e && e.until > now ? e : {}; };
    if (what === 'event') return json(event());
    if (what === 'inbox' || what === 'ack' || what === 'redeem') {
      const b = await body(), row = this.sql.exec('SELECT kh FROM dp_players WHERE pid = ?', b.pid).toArray()[0];
      if (!row) this.sql.exec('INSERT INTO dp_players (pid, kh, first, last) VALUES (?, ?, ?, ?)', b.pid, b.kh, now, now);
      else if (row.kh !== b.kh) return json({ error: 'That gift ID belongs to someone else.' }, 403);
      else this.sql.exec('UPDATE dp_players SET last = ? WHERE pid = ?', now, b.pid);
      if (what === 'inbox') return json({ gifts: this.sql.exec('SELECT id, items, note FROM dp_gifts WHERE pid = ? AND got = 0 ORDER BY id LIMIT 30', b.pid).toArray().map(g => ({ id: g.id, items: JSON.parse(g.items), note: g.note })) });
      if (what === 'ack') { for (const id of b.ids) this.sql.exec('UPDATE dp_gifts SET got = ? WHERE id = ? AND pid = ?', now, id, b.pid); return json({ ok: true }); }
      const c = this.sql.exec('SELECT * FROM dp_codes WHERE code = ?', b.code).toArray()[0];
      if (!c) return json({ error: 'That code does nothing.' }, 404);
      if (c.until && now > c.until) return json({ error: 'That code has expired.' }, 410);
      if (this.sql.exec('SELECT COUNT(*) AS n FROM dp_redeemed WHERE code = ? AND pid = ?', b.code, b.pid).one().n) return json({ error: 'You already used that code.' }, 409);
      if (c.used >= c.uses) return json({ error: 'That code has been used up.' }, 410);
      this.sql.exec('INSERT INTO dp_redeemed (code, pid, t) VALUES (?, ?, ?)', b.code, b.pid, now); this.sql.exec('UPDATE dp_codes SET used = used + 1 WHERE code = ?', b.code);
      return json({ items: JSON.parse(c.items), note: c.note, code: b.code });
    }
    // the owner
    if (what === 'admin/state') return json({
      players: this.sql.exec('SELECT COUNT(*) AS n FROM dp_players').one().n, active: this.sql.exec('SELECT COUNT(*) AS n FROM dp_players WHERE last > ?', now - 7 * 864e5).one().n,
      codes: this.sql.exec('SELECT code, items, note, uses, used, until, t FROM dp_codes ORDER BY t DESC LIMIT 60').toArray().map(c => Object.assign(c, { items: JSON.parse(c.items) })),
      gifts: this.sql.exec('SELECT id, pid, items, note, t, got FROM dp_gifts ORDER BY id DESC LIMIT 60').toArray().map(g => Object.assign(g, { items: JSON.parse(g.items) })), event: event() });
    const b = await body();
    if (what === 'admin/gift') {
      const it = items(b.items); if (!it) return json({ error: 'Pick at least one thing to send.' }, 400);
      const to = [...new Set((Array.isArray(b.to) ? b.to : [b.to]).map(x => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '')).filter(Boolean))].slice(0, 100), sent = [], unknown = [];
      for (const pid of to) { if (this.sql.exec('SELECT COUNT(*) AS n FROM dp_players WHERE pid = ?', pid).one().n) { this.sql.exec('INSERT INTO dp_gifts (pid, items, note, t) VALUES (?, ?, ?, ?)', pid, JSON.stringify(it), note(b.note), now); sent.push(pid); } else unknown.push(pid); }
      return json({ sent, unknown });
    }
    if (what === 'admin/code') {
      const it = items(b.items); if (!it) return json({ error: 'Pick at least one thing the code gives.' }, 400);
      const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), x => A[x % A.length]).join('');
      let code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24); if (code && code.length < 4) return json({ error: 'A code needs at least 4 letters.' }, 400); if (!code) code = rnd();
      if (this.sql.exec('SELECT COUNT(*) AS n FROM dp_codes WHERE code = ?', code).one().n) return json({ error: 'That code already exists.' }, 409);
      const uses = Math.max(1, Math.min(100000, Number(b.uses) | 0 || 1)), days = Math.max(0, Math.min(3650, Number(b.days) || 0));
      this.sql.exec('INSERT INTO dp_codes (code, items, note, uses, until, t) VALUES (?, ?, ?, ?, ?, ?)', code, JSON.stringify(it), note(b.note), uses, days ? now + days * 864e5 : 0, now);
      return json({ code });
    }
    if (what === 'admin/codedel') { this.sql.exec('DELETE FROM dp_codes WHERE code = ?', String(b.code || '')); return json({ ok: true }); }
    if (what === 'admin/event') {
      if (b.off) { this.sql.exec("DELETE FROM kv WHERE k = 'dpevent'"); return json({ ok: true, event: {} }); }
      const hours = Math.max(.25, Math.min(24 * 60, Number(b.hours) || 24)), gift = b.gift ? items(b.gift) : null;
      const e = { id: now, msg: note(b.msg), coinX: Math.max(1, Math.min(5, Number(b.coinX) || 1)), sale: Math.max(0, Math.min(90, Math.round(Number(b.sale) || 0))), gift, until: now + hours * 36e5 };
      if (!e.msg && e.coinX === 1 && !e.sale && !gift) return json({ error: 'An event needs a message, a boost, a sale or a gift.' }, 400);
      this.sql.exec("INSERT INTO kv (k, v) VALUES ('dpevent', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", JSON.stringify(e)); return json({ ok: true, event: e });
    }
    if (what === 'admin/lookup') {
      const pid = String(b.pid || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), pl = this.sql.exec('SELECT pid, first, last FROM dp_players WHERE pid = ?', pid).toArray()[0];
      return json({ player: pl || null, gifts: pl ? this.sql.exec('SELECT id, items, note, t, got FROM dp_gifts WHERE pid = ? ORDER BY id DESC LIMIT 30', pid).toArray().map(g => Object.assign(g, { items: JSON.parse(g.items) })) : [] });
    }
    return json({ error: 'unknown' }, 404);
  }
""")
rep("    if (url.pathname === '/banner/set') {", "    if (url.pathname.startsWith('/dp/')) return this.dp(url.pathname.slice(4), request, now);\n    if (url.pathname === '/banner/set') {")
open(p, 'w', encoding='utf8').write(s)
