#!/usr/bin/env python3
"""Multiplayer rooms that sleep when nobody is talking (Cloudflare's WebSocket hibernation).

The Rooms Durable Object used to hold every player's connection itself, which keeps the room awake, and billed, for as
long as anyone is connected: a lobby nobody is using, a paused game or a forgotten tab all cost the same as a match.
Here the runtime holds the connections instead. The room wakes for each message, passes it on and goes back to sleep;
everything it needs to remember (each player's id and name, the game, the next id to hand out) lives on the
connection itself or in the room's storage, so nothing is lost while it sleeps. What players see is unchanged: the same
hello, join, leave, host and full messages, the host is still the longest-connected player, the same flood limits.

Usage: python3 rooms-sleep.py api.js   (rewrites the Rooms class in place)
"""
import re, sys

NEW = r'''export class Rooms {
  constructor(state) { this.state = state; this.rl = new Map(); }
  // who is in: [id, socket, { id, name, g }] by id; the host is the lowest id still connected (the longest in)
  live(skip) { const out = []; for (const ws of this.state.getWebSockets()) { if (ws === skip) continue; let a = null; try { a = ws.deserializeAttachment(); } catch (e) {} if (a && a.id && !a.gone) out.push([a.id, ws, a]); } return out.sort((p, q) => p[0] - q[0]); }
  async fetch(request) {
    const L = this.live(), game = L.length ? L[0][2].g : '';
    if (request.headers.get('upgrade') !== 'websocket') return new Response(JSON.stringify({ game, players: L.length }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });
    const url = new URL(request.url), g = game || (url.searchParams.get('g') || '').replace(/[^a-z0-9-]/g, '').slice(0, 40);
    const pair = new WebSocketPair(), [client, sock] = Object.values(pair);
    if (L.length >= (BIG_ROOMS[g] || MAX_PLAYERS)) { sock.accept(); sock.send(JSON.stringify({ t: 'full' })); sock.close(1000, 'room full'); return new Response(null, { status: 101, webSocket: client }); }
    const id = (await this.state.storage.get('next')) || 1; await this.state.storage.put('next', id + 1);
    const name = (url.searchParams.get('n') || 'Player').replace(/[^A-Za-z0-9!@#$%^&*()_+=.,?~:;'[\]{}| -]/g, '').slice(0, 20) || 'Player';
    this.state.acceptWebSocket(sock); sock.serializeAttachment({ id, name, g });
    const all = this.live();
    sock.send(JSON.stringify({ t: 'hello', id, host: all[0][0], players: all.map(([i, , a]) => ({ id: i, name: a.name })) }));
    this.cast({ t: 'join', id, name }, id, all);
    return new Response(null, { status: 101, webSocket: client });
  }
  // far more than any game sends (they send 10 to 60 a second); a flood is dropped, and a sender that keeps flooding is cut off
  webSocketMessage(ws, data) {
    let a = null; try { a = ws.deserializeAttachment(); } catch (e) {} if (!a || a.gone) return;
    if (typeof data !== 'string' || data.length > MAX_MSG) return;
    let r = this.rl.get(a.id); if (!r) this.rl.set(a.id, r = { msgs: bucket(150, 300), bytes: bucket(600000, 1200000), dropped: 0 });
    if (!r.msgs() || !r.bytes(data.length)) { if (++r.dropped > 3000) try { ws.close(1008, 'too many messages'); } catch (err) {} return; }
    let m; try { m = JSON.parse(data); } catch (err) { return; }
    if (!m || typeof m !== 'object' || SERVER_ONLY.has(m.t)) return;
    m.from = a.id;
    if (m.to) { for (const [i, w] of this.live()) if (i === m.to) { try { w.send(JSON.stringify(m)); } catch (err) {} break; } }
    else this.cast(m, a.id);
  }
  webSocketClose(ws, code) { this.bye(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch (e) {} }
  webSocketError(ws) { this.bye(ws); }
  bye(ws) {
    let a = null; try { a = ws.deserializeAttachment(); } catch (e) {} if (!a || a.gone) return;
    try { ws.serializeAttachment(Object.assign({}, a, { gone: 1 })); } catch (e) {} this.rl.delete(a.id);
    const was = this.live().concat([[a.id, ws, a]]).sort((p, q) => p[0] - q[0])[0][0], rest = this.live(ws);
    this.cast({ t: 'leave', id: a.id }, a.id, rest);
    if (was === a.id && rest.length) this.cast({ t: 'host', id: rest[0][0] }, 0, rest);
  }
  cast(m, except, list) { const d = JSON.stringify(m); for (const [i, w] of list || this.live()) if (i !== except) try { w.send(d); } catch (err) {} }
}
'''

p = sys.argv[1]
s = open(p).read()
a = s.index('export class Rooms {')
m = re.compile(r'\n  send\(m, except\) \{[^\n]*\n\}\n').search(s, a)
if not m: sys.exit('rooms-sleep: the Rooms class is not where it was expected')
s = s[:a] + NEW + s[m.end():]
open(p, 'w').write(s)
print('rooms-sleep: Rooms now sleeps between messages')
