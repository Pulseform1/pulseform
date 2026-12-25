#!/usr/bin/env python3
"""Daily safety caps for the four room servers that stay awake while a match runs
(they tick on a timer, so Cloudflare bills every second they are open).

  python3 room-caps.py <folder with delivery-rooms.js, arrowwood-rooms.js, hollow-rooms.js, arcade-rooms.js>

Each game gets a small budget of server time per UTC day (CAP_MIN minutes).
  * Past the budget, nobody can open a NEW room; the player sees when rooms reopen.
  * Rooms already running carry on, up to GRACE_MIN more minutes, then they are closed too.
  * Delivery Disaster and Arrowwood run one server per match, so a match also ends after
    MATCH_MIN minutes, and the matches add their minutes to one shared counter
    (a server of the same kind named '__cap__', so no new server type is needed).
The Hollow and the arcade games run every room on one server, which counts its own minutes.
"""
import sys, os

CAP_MIN, GRACE_MIN, MATCH_MIN = 120, 30, 30

HELPERS = r'''
// ---- daily safety cap (tools/room-caps): minutes of server time per UTC day ----
const CAP_MIN = %d, CAP_GRACE = %d, CAP_MATCH = %d;
const capDay = () => new Date().toISOString().slice(0, 10);
const capMsg = () => { const h = Math.max(1, Math.ceil((Date.parse(capDay() + 'T00:00:00Z') + 86400000 - Date.now()) / 3600000)); return 'Online rooms for this game hit today\'s server limit. They reopen in about ' + h + ' hour' + (h > 1 ? 's' : '') + '. Solo play still works!'; };
async function capCounter(state, url) {   // the shared counter: GET ?add=minutes -> { used }
  const k = 'cap:' + capDay(), add = Math.min(5, Math.max(0, +url.searchParams.get('add') || 0));
  let used = (await state.storage.get(k)) || 0;
  if (add) { used += add; await state.storage.put(k, used); }
  return new Response(JSON.stringify({ used }), { headers: { 'content-type': 'application/json' } });
}
const capAsk = (ns, add) => ns.get(ns.idFromName('__cap__')).fetch('https://cap/?add=' + (add || 0)).then(r => r.json()).then(j => +j.used || 0).catch(() => 0);
''' % (CAP_MIN, GRACE_MIN, MATCH_MIN)

# The Hollow and the arcade: one server for every room, it keeps its own count.
LOCAL = r'''
  async capUsed() { const k = 'cap:' + capDay(); if (this.capK !== k) { this.capK = k; this.capN = (await this.state.storage.get(k)) || 0; } return this.capN; }
  capTick() {   // called every timer tick; adds a minute each minute the timer runs
    const now = Date.now(); if (!this.capT) { this.capT = now; return; }
    if (now - this.capT < 60000) return; this.capT = now;
    this.capUsed().then(n => { this.capN = n + 1; this.state.storage.put(this.capK, this.capN); if (this.capN >= CAP_MIN + CAP_GRACE) this.capCloseAll(); }).catch(() => {});
  }
  capCloseAll() {
    const s = JSON.stringify({ type: 'error', message: capMsg() });
    for (const r of this.rooms.values()) for (const ws of r.sockets.values()) { try { ws.send(s); ws.close(1000, 'daily limit'); } catch (e) {} }
    this.rooms.clear(); this.stop();
  }
'''


def patch(path, pairs):
    src = open(path).read()
    if 'tools/room-caps' in src:
        print('already capped:', os.path.basename(path)); return
    for old, new in pairs:
        if src.count(old) != 1:
            sys.exit('room-caps: anchor not found once in %s:\n%s' % (path, old[:120]))
        src = src.replace(old, new)
    open(path, 'w').write(src)
    print('capped:', os.path.basename(path))


def main(d):
    # ---------------- The Hollow ----------------
    patch(os.path.join(d, 'hollow-rooms.js'), [
        ('export class HollowRooms {', HELPERS + '\nexport class HollowRooms {'),
        ("    ws.addEventListener('message', e => {\n      if (typeof e.data !== 'string' || e.data.length > MAX_PAYLOAD) return;",
         "    const capFull = (await this.capUsed()) >= CAP_MIN;\n    ws.addEventListener('message', e => {\n      if (typeof e.data !== 'string' || e.data.length > MAX_PAYLOAD) return;"),
        ("        if (!code && this.rooms.size >= MAX_ROOMS) return send(ws, { type: 'error', message: 'Servers are busy right now. Please try again in a minute.' });\n        if (!code) { do code",
         "        if (!code && this.rooms.size >= MAX_ROOMS) return send(ws, { type: 'error', message: 'Servers are busy right now. Please try again in a minute.' });\n        if (!code && capFull) return send(ws, { type: 'error', message: capMsg() });\n        if (!code) { do code"),
        ("  start() { if (!this.timer) this.timer = setInterval(() => { for (const r of this.rooms.values()) {",
         LOCAL + "  start() { if (!this.timer) this.timer = setInterval(() => { this.capTick(); for (const r of this.rooms.values()) {"),
        ("  stop() { clearInterval(this.timer); this.timer = null; }", "  stop() { clearInterval(this.timer); this.timer = null; this.capT = 0; }"),
    ])
    # ---------------- arcade games (Afterhours and friends) ----------------
    patch(os.path.join(d, 'arcade-rooms.js'), [
        ('export class ArcadeRooms {', HELPERS + '\nexport class ArcadeRooms {'),
        ("    ws.addEventListener('message', e => {\n      if (typeof e.data !== 'string' || e.data.length > MAX_PAYLOAD) return;",
         "    const capFull = (await this.capUsed()) >= CAP_MIN;\n    ws.addEventListener('message', e => {\n      if (typeof e.data !== 'string' || e.data.length > MAX_PAYLOAD) return;"),
        ("        if (!code && this.rooms.size >= MAX_ROOMS) return send(ws, { type: 'error', message: 'Servers are busy right now. Please try again in a minute.' });\n        if (!code) {\n",
         "        if (!code && this.rooms.size >= MAX_ROOMS) return send(ws, { type: 'error', message: 'Servers are busy right now. Please try again in a minute.' });\n        if (!code && capFull) return send(ws, { type: 'error', message: capMsg() });\n        if (!code) {\n"),
        ("  start() {\n    if (!this.timer) this.timer = setInterval(() => {\n      this.frame++;",
         LOCAL + "  start() {\n    if (!this.timer) this.timer = setInterval(() => {\n      this.frame++; this.capTick();"),
        ("  stop() { clearInterval(this.timer); this.timer = null; }", "  stop() { clearInterval(this.timer); this.timer = null; this.capT = 0; }"),
    ])
    # ---------------- Delivery Disaster: one server per match ----------------
    patch(os.path.join(d, 'delivery-rooms.js'), [
        ('export class DeliveryRoom {', HELPERS + '\nexport class DeliveryRoom {'),
        ("    if (request.headers.get('upgrade') !== 'websocket') return new Response('expected a websocket', { status: 426 });\n    const pair = new WebSocketPair(), [client, ws] = Object.values(pair); ws.accept();\n",
         "    const cu = new URL(request.url); if (cu.hostname === 'cap') return capCounter(this.state, cu);\n"
         "    if (request.headers.get('upgrade') !== 'websocket') return new Response('expected a websocket', { status: 426 });\n"
         "    const pair = new WebSocketPair(), [client, ws] = Object.values(pair); ws.accept();\n"
         "    if (request.headers.get('x-dd-create') === '1' && !this.room && (await capAsk(this.env.DELIVERY)) >= CAP_MIN) { send(ws, { t: 'error', message: capMsg() }); try { ws.close(1000, 'daily limit'); } catch (e) {} return new Response(null, { status: 101, webSocket: client }); }\n"),
        ("  start() { if (!this.timer) this.timer = setInterval(() => this.tick(), SNAP_MS); }\n  stop() { clearInterval(this.timer); this.timer = null; }",
         "  start() { if (!this.timer) { this.capT = Date.now(); this.timer = setInterval(() => { this.capTick(); this.tick(); }, SNAP_MS); } }\n"
         "  stop() { clearInterval(this.timer); this.timer = null; this.capT = 0; this.capLife = 0; }\n"
         "  capTick() {   // every minute: add it to the shared counter; end the match past its own limit or the day's\n"
         "    if (!this.env || !this.env.DELIVERY) return;\n"
         "    const now = Date.now(); if (now - this.capT < 60000) return; this.capT = now; this.capLife = (this.capLife || 0) + 1;\n"
         "    capAsk(this.env.DELIVERY, 1).then(used => { if (this.capLife >= CAP_MATCH || used >= CAP_MIN + CAP_GRACE) this.capEnd(this.capLife >= CAP_MATCH ? 'This match reached its time limit. Start a new one to keep playing!' : capMsg()); });\n"
         "  }\n"
         "  capEnd(message) { for (const p of [...this.peers]) { send(p.ws, { t: 'error', message }); try { p.ws.close(1000, 'limit'); } catch (e) {} } this.peers.clear(); this.ips.clear(); this.room = null; this.stop(); }"),
    ])
    # ---------------- Arrowwood: one server per match ----------------
    patch(os.path.join(d, 'arrowwood-rooms.js'), [
        ('export class ArrowwoodRoom {', HELPERS + '\nexport class ArrowwoodRoom {'),
        ("  async fetch(request) {\n    this.code = new URL(request.url).pathname.slice(1);\n",
         "  async fetch(request) {\n    const cu = new URL(request.url); if (cu.hostname === 'cap') return capCounter(this.state, cu);\n    this.code = new URL(request.url).pathname.slice(1);\n"),
        ("        if (m.create && active) { joining = false; return out({ t: 'err', code: 'taken', msg: 'That code is taken. Making another...' }); }\n",
         "        if (m.create && active) { joining = false; return out({ t: 'err', code: 'taken', msg: 'That code is taken. Making another...' }); }\n"
         "        if (m.create && (await capAsk(this.env.ARROWWOOD_ROOM)) >= CAP_MIN) { joining = false; return out({ t: 'err', code: 'cap', msg: capMsg() }); }\n"),
        ("    if (this.timer) return; let idle = 0;\n    this.timer = setInterval(() => {\n      if (!this.room) return;\n",
         "    if (this.timer) return; let idle = 0, capT = Date.now(), life = 0;\n    this.timer = setInterval(() => {\n"
         "      if (Date.now() - capT >= 60000) { capT = Date.now(); life++; capAsk(this.env.ARROWWOOD_ROOM, 1).then(used => { if (life >= CAP_MATCH || used >= CAP_MIN + CAP_GRACE) this.capEnd(life >= CAP_MATCH ? 'This match reached its time limit. Start a new one to keep playing!' : capMsg()); }); }\n"
         "      if (!this.room) return;\n"),
        ("  grant(profile, match, coins, won) {",
         "  capEnd(msg) { const s = JSON.stringify({ t: 'err', code: 'cap', msg }); for (const ws of this.socks.values()) { try { ws.send(s); ws.close(1000, 'limit'); } catch (e) {} } this.socks.clear(); clearInterval(this.timer); this.timer = null; this.room = null; }\n"
         "  grant(profile, match, coins, won) {"),
    ])


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '.')
