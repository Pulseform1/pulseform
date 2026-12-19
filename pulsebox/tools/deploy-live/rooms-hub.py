#!/usr/bin/env python3
"""One shared room for every Blastfield match, with a daily safety cap (run after rooms-sleep.py).

Cloudflare bills a room (a Durable Object) for every second it is awake, and a busy game keeps its room awake the whole
match. Five Blastfield matches in five rooms cost five times as much as one. Here every Blastfield match on the server
goes into one shared room instead, each match kept apart by its 4-letter code, so however many matches run at once the
cost is one room's time. Other games are unchanged: each code still gets its own room, where filtering by code changes
nothing. The hub's Join box (a plain GET of a code) checks the shared room when the code's own room is empty.

Usage: python3 rooms-hub.py api.js
"""
import sys
p = sys.argv[1]; s = open(p).read()
def rep(a, b, n=1):
    global s
    if s.count(a) != n: sys.exit('rooms-hub: expected %d of: %s (found %d)' % (n, a[:70], s.count(a)))
    s = s.replace(a, b)

# routing: Blastfield sockets go to the shared room; a Join-box lookup falls back to it
rep("    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);",
    "    if (SHARED_ROOM[url.searchParams.get('g')]) return env.ROOMS.get(env.ROOMS.idFromName(SHARED_ROOM[url.searchParams.get('g')])).fetch(request);   // one room for every match of this game\n"
    "    const own = await env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request); if (request.headers.get('upgrade') === 'websocket') return own;\n"
    "    try { const j = await own.clone().json(); if (!j.players) for (const h of new Set(Object.values(SHARED_ROOM))) { const r = await env.ROOMS.get(env.ROOMS.idFromName(h)).fetch(request); const k = await r.clone().json(); if (k.players) return r; } } catch (e) {}\n"
    "    return own;")
rep("const MAX_PLAYERS = 8,", "const SHARED_ROOM = { blastfield: 'shared:blastfield' };   // games whose every match shares one room (see rooms-hub.py)\nconst MAX_PLAYERS = 8,")

# the room keeps matches apart by code: each connection remembers its code (r); older connections without one match any
rep("  live(skip) { const out = []; for (const ws of this.state.getWebSockets()) { if (ws === skip) continue; let a = null; try { a = ws.deserializeAttachment(); } catch (e) {} if (a && a.id && !a.gone) out.push([a.id, ws, a]); }",
    "  live(skip, r) { const out = []; for (const ws of this.state.getWebSockets()) { if (ws === skip) continue; let a = null; try { a = ws.deserializeAttachment(); } catch (e) {} if (a && a.id && !a.gone && (!r || !a.r || a.r === r)) out.push([a.id, ws, a]); }")
rep("    const L = this.live(), game = L.length ? L[0][2].g : '';",
    "    const rc = new URL(request.url).pathname.slice(10).toUpperCase(), L = this.live(null, rc), game = L.length ? L[0][2].g : '';")
rep("    const id = (await this.state.storage.get('next')) || 1; await this.state.storage.put('next', id + 1);",
    "    const nk = rc && SHARED_ROOM[g] ? 'next:' + rc : 'next', id = (await this.state.storage.get(nk)) || 1; await this.state.storage.put(nk, id + 1);")
rep("this.state.acceptWebSocket(sock); sock.serializeAttachment({ id, name, g });\n    const all = this.live();",
    "this.state.acceptWebSocket(sock); sock.serializeAttachment({ id, name, g, r: rc });\n    const all = this.live(null, rc);")
rep("    let r = this.rl.get(a.id); if (!r) this.rl.set(a.id, r = {", "    const rk = (a.r || '') + ':' + a.id; let r = this.rl.get(rk); if (!r) this.rl.set(rk, r = {")
rep("    if (m.to) { for (const [i, w] of this.live()) if (i === m.to)", "    if (m.to) { for (const [i, w] of this.live(null, a.r)) if (i === m.to)")
rep("    else this.cast(m, a.id);\n  }", "    else this.cast(m, a.id, this.live(null, a.r));\n  }")
rep("this.rl.delete(a.id);\n    const was = this.live().concat([[a.id, ws, a]]).sort((p, q) => p[0] - q[0])[0][0], rest = this.live(ws);",
    "this.rl.delete((a.r || '') + ':' + a.id);\n    const was = this.live(null, a.r).concat([[a.id, ws, a]]).sort((p, q) => p[0] - q[0])[0][0], rest = this.live(ws, a.r);")

# the daily safety cap: the shared room counts what Blastfield players send each UTC day (Cloudflare's limits reset at
# midnight UTC). Past the cap, new Blastfield matches are turned away until tomorrow (matches already going carry on),
# so Blastfield can never use up the free plan's daily requests that every other game shares. 20 messages count as one
# request, so 800,000 messages is 40,000 of the 100,000 a day; joining counts as 20. The count is saved every 200
# messages so it survives the room sleeping (a few lost on a sleep do not matter)
rep("const SHARED_ROOM = {", "const SHARED_CAP = 800000;   // messages a day Blastfield may send on the server (see rooms-hub.py)\nconst SHARED_ROOM = {")
rep("  constructor(state) { this.state = state; this.rl = new Map(); }",
    "  constructor(state) { this.state = state; this.rl = new Map(); }\n"
    "  async capAdd(n) { const d = new Date().toISOString().slice(0, 10); if (this.capD !== d) { const old = this.capD; this.capD = d; this.capN = (await this.state.storage.get('cap:' + d)) || 0; this.capS = this.capN; if (old) this.state.storage.delete('cap:' + old); }\n"
    "    this.capN += n; if (this.capN - this.capS >= 200) { this.capS = this.capN; this.state.storage.put('cap:' + d, this.capN); } return this.capN; }")
rep("    if (L.length >= (BIG_ROOMS[g] || MAX_PLAYERS)) { sock.accept(); sock.send(JSON.stringify({ t: 'full' })); sock.close(1000, 'room full'); return new Response(null, { status: 101, webSocket: client }); }",
    "    if (L.length >= (BIG_ROOMS[g] || MAX_PLAYERS)) { sock.accept(); sock.send(JSON.stringify({ t: 'full' })); sock.close(1000, 'room full'); return new Response(null, { status: 101, webSocket: client }); }\n"
    "    if (SHARED_ROOM[g] && (await this.capAdd(20)) > SHARED_CAP) { sock.accept(); sock.send(JSON.stringify({ t: 'cap' })); sock.close(1000, 'daily limit'); return new Response(null, { status: 101, webSocket: client }); }")
rep("    let m; try { m = JSON.parse(data); } catch (err) { return; }",
    "    if (SHARED_ROOM[a.g]) this.capAdd(1);\n    let m; try { m = JSON.parse(data); } catch (err) { return; }")
open(p, 'w').write(s); print('rooms-hub: Blastfield matches share one room')
