// DELIVERY DISASTER rooms on Cloudflare: one Durable Object per room code (like STILLWATER), up to 4 couriers.
// The room is server-relayed and server-scored: each client is authoritative for its own courier, vehicle and the
// packages it is currently simulating; the room keeps the job list, who holds which package, the clock, chaos events
// and every score, and works out each delivery's pay itself from its own timer (clients only report condition).
//   GET /api/delivery/ws?create=1  (WebSocket)  a new room: the Worker picks a free 6-character code
//   GET /api/delivery/ws?code=AB12CD (WebSocket)  that room
//   GET /api/delivery/ws (no upgrade)            { ok: true } so the game can tell the server exists
// Messages are small JSON objects with a `t` field (see handle() below). States are rebroadcast ~12 times a second.
const MAX_PAYLOAD = 4096, MAX_PLAYERS = 4, MAX_PER_IP = 4, RATE = 60, SNAP_MS = 83, EMPTY_MS = 30000, MAX_OPEN = 12;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TYPES = ['box', 'pizza', 'fragile', 'heavy', 'bouncy', 'fridge', 'furniture', 'mystery', 'cake', 'trophy', 'fishtank'];
const EVENTS = ['lowgrav', 'balls', 'wind', 'carts', 'slip', 'jam', 'bouncy', 'ducks', 'malf', 'boost', 'meteors', 'tornado', 'stampede'];
const MALF = ['reverse', 'hop', 'horn', 'sneeze'];
const MODES = { coop: { dur: 480 }, comp: { dur: 300 } };
const COLORS = ['#ff8a1f', '#22c3b4', '#7b5cff', '#ff6fae'];
const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
export const newCode = () => Array.from({ length: 6 }, () => CODE_CHARS[rnd(CODE_CHARS.length)]).join('');
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const fin = (v, lo, hi, d = 0) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;
const cleanName = s => typeof s === 'string' ? s.replace(/[\p{C}<>]/gu, '').trim().slice(0, 16) || 'Courier' : 'Courier';
const cleanId = s => typeof s === 'string' && /^[a-z_]{2,12}$/.test(s) ? s : '';
const send = (ws, m) => { try { ws.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch (e) {} };

// The Worker side: route a socket to its room's instance
export async function deliveryApi(request, env, url) {
  if (request.headers.get('upgrade') !== 'websocket') return new Response(JSON.stringify({ ok: true, game: 'delivery-disaster' }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });
  let code = (url.searchParams.get('code') || '').trim().toUpperCase();
  const create = url.searchParams.has('create');
  if (!create && !/^[A-Z2-9]{6}$/.test(code)) return new Response('bad room code', { status: 400 });
  if (create) code = newCode();
  const headers = new Headers(request.headers); headers.set('x-dd-code', code); headers.set('x-dd-create', create ? '1' : '0');
  return env.DELIVERY.get(env.DELIVERY.idFromName(code)).fetch(new Request(request, { headers }));
}

export class DeliveryRoom {
  constructor(state, env) { this.state = state; this.env = env; this.room = null; this.peers = new Set(); this.timer = null; this.emptySince = 0; this.ips = new Map(); }
  async fetch(request) {
    if (request.headers.get('upgrade') !== 'websocket') return new Response('expected a websocket', { status: 426 });
    const pair = new WebSocketPair(), [client, ws] = Object.values(pair); ws.accept();
    this.connect(ws, { code: request.headers.get('x-dd-code') || '', create: request.headers.get('x-dd-create') === '1', ip: request.headers.get('cf-connecting-ip') || '?' });
    return new Response(null, { status: 101, webSocket: client });
  }
  // one socket (a Cloudflare WebSocket, or a fake socket in the Node tests: both have send/close/addEventListener)
  connect(ws, { code, create, ip = '?' }) {
    if ((this.ips.get(ip) || 0) >= MAX_PER_IP) { send(ws, { t: 'error', message: 'Too many games open from here.' }); try { ws.close(1008, 'too many'); } catch (e) {} return; }
    this.ips.set(ip, (this.ips.get(ip) || 0) + 1);
    const peer = { ws, code, create, ip, member: null, win: Date.now(), n: 0 };
    this.peers.add(peer);
    ws.addEventListener('message', e => this.message(peer, e.data));
    const bye = () => { if (!this.peers.has(peer)) return; this.peers.delete(peer); const n = (this.ips.get(ip) || 1) - 1; if (n > 0) this.ips.set(ip, n); else this.ips.delete(ip); this.leave(peer); };
    ws.addEventListener('close', bye); ws.addEventListener('error', bye);
    this.start();
  }
  newRoom(code, mode, dur) {
    this.room = { code, mode: MODES[mode] ? mode : 'coop', dur: dur ? fin(dur, 30, 900, 300) | 0 : MODES[mode] ? MODES[mode].dur : 480, phase: 'lobby', host: null, members: new Map(), jobs: new Map(), nextJob: 1, team: 0, startedAt: 0, endsAt: 0, nextEvent: 0, event: null, round: 0 };
  }
  view() {
    const r = this.room;
    return { code: r.code, mode: r.mode, dur: r.dur, phase: r.phase, host: r.host, team: r.team, endsAt: r.endsAt, now: Date.now(), round: r.round,
      players: [...r.members.values()].map(m => ({ id: m.id, name: m.name, look: m.look, col: m.col, score: m.score, del: m.del })) };
  }
  jobView(j) { return { id: j.id, dest: j.dest, type: j.type, base: j.base, tl: j.tl, stars: j.stars, ch: j.ch, state: j.state, owner: j.owner, held: j.held, sim: j.sim, t0: j.t0 }; }
  broadcast(m) { const s = JSON.stringify(m); for (const mem of this.room.members.values()) send(mem.ws, s); }
  lobby() { this.broadcast({ t: 'lobby', room: this.view() }); }
  jobs() { this.broadcast({ t: 'jobs', list: [...this.room.jobs.values()].filter(j => j.state === 'open' || j.state === 'taken').map(j => this.jobView(j)) }); }
  error(peer, message) { send(peer.ws, { t: 'error', message }); }
  message(peer, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_PAYLOAD) return;
    const now = Date.now();
    if (now - peer.win >= 1000) { peer.win = now; peer.n = 0; }
    if (++peer.n > RATE) { if (peer.n === RATE + 1) this.error(peer, 'Too many messages.'); if (peer.n > RATE * 3) try { peer.ws.close(1008, 'rate'); } catch (e) {} return; }
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    if (m.t === 'hello') return this.hello(peer, m);
    const me = peer.member; if (!me) return;
    this.handle(me, m, now);
  }
  hello(peer, m) {
    if (peer.member) return;
    if (peer.create) {
      if (this.room && this.room.members.size) return this.error(peer, 'Room code clash. Please try again.');
      this.newRoom(peer.code, m.mode, m.dur);
    } else if (!this.room || !this.room.members.size) return this.error(peer, 'Room not found. Check the six-character code.');
    const r = this.room;
    if (r.members.size >= MAX_PLAYERS) return this.error(peer, 'This room already has four couriers.');
    if (r.phase === 'ended') return this.error(peer, 'This match has finished. Ask the host for a new room.');
    const used = new Set([...r.members.values()].map(x => x.col));
    const look = m.look && typeof m.look === 'object' ? { o: cleanId(m.look.o), h: cleanId(m.look.h), a: cleanId(m.look.a), sk: fin(m.look.sk, 0, 7, 0) | 0 } : {};
    const id = hex(4), mem = { id, name: cleanName(m.name), look, col: COLORS.find(c => !used.has(c)) || COLORS[0], ws: peer.ws, score: 0, del: 0, st: null, joined: Date.now() };
    r.members.set(id, mem); peer.member = mem; r.host = r.host || id; this.emptySince = 0;
    send(peer.ws, { t: 'welcome', id, code: r.code, host: r.host, now: Date.now() });
    this.lobby();
    if (r.phase === 'playing') { send(peer.ws, { t: 'start', mode: r.mode, endsAt: r.endsAt, now: Date.now(), round: r.round }); this.jobs(); }
  }
  handle(me, m, now) {
    const r = this.room, host = r.host === me.id;
    switch (m.t) {
      case 'mode': if (host && r.phase === 'lobby' && MODES[m.mode]) { r.mode = m.mode; r.dur = m.dur ? fin(m.dur, 30, 900, 300) | 0 : MODES[m.mode].dur; this.lobby(); } break;
      case 'start':
        if (!host || r.phase !== 'lobby') break;
        r.phase = 'playing'; r.round++; r.team = 0; r.jobs.clear(); r.startedAt = now; r.endsAt = now + r.dur * 1000; r.nextEvent = now + 30000 + rnd(15000); r.event = null;
        for (const x of r.members.values()) { x.score = 0; x.del = 0; }
        this.broadcast({ t: 'start', mode: r.mode, endsAt: r.endsAt, now, round: r.round }); this.lobby(); this.jobs();
        break;
      case 'again': if (host && r.phase === 'ended') { r.phase = 'lobby'; r.jobs.clear(); this.lobby(); } break;
      case 'jobs': {
        // the host's game proposes new jobs (it knows the town); the room checks and numbers them
        if (!host || r.phase !== 'playing' || !Array.isArray(m.list)) break;
        let open = [...r.jobs.values()].filter(j => j.state === 'open').length;
        for (const q of m.list.slice(0, 8)) {
          if (open >= MAX_OPEN || !q || typeof q !== 'object') break;
          const type = TYPES.includes(q.type) ? q.type : null, dest = fin(q.dest, 0, 999, -1) | 0;
          if (!type || dest < 0) continue;
          const j = { id: r.nextJob++, dest, type, base: fin(q.base, 10, 1500, 50) | 0, tl: fin(q.tl, 20, 400, 90) | 0, stars: fin(q.stars, 1, 5, 1) | 0, ch: typeof q.ch === 'string' ? q.ch.slice(0, 12) : 'gentle', state: 'open', owner: null, held: null, sim: null, t0: 0, pk: null };
          r.jobs.set(j.id, j); open++;
        }
        this.jobs(); break;
      }
      case 'take': {
        const j = r.jobs.get(m.id | 0);
        if (!j || j.state !== 'open' || r.phase !== 'playing') { send(me.ws, { t: 'deny', id: m.id | 0, why: 'gone' }); break; }
        const mine = [...r.jobs.values()].filter(x => x.state === 'taken' && x.owner === me.id).length;
        if (mine >= 5) { send(me.ws, { t: 'deny', id: j.id, why: 'full' }); break; }
        j.state = 'taken'; j.owner = me.id; j.sim = me.id; j.t0 = now; this.jobs(); break;
      }
      case 'grab': {
        const j = r.jobs.get(m.id | 0);
        if (!j || j.state !== 'taken' || (j.held && j.held !== me.id) || (r.mode === 'comp' && j.owner !== me.id)) { send(me.ws, { t: 'deny', id: m.id | 0, why: 'held' }); break; }
        j.held = me.id; j.sim = me.id; this.broadcast({ t: 'pk', id: j.id, held: j.held, sim: j.sim }); break;
      }
      case 'release': { const j = r.jobs.get(m.id | 0); if (j && j.held === me.id) { j.held = null; this.broadcast({ t: 'pk', id: j.id, held: null, sim: j.sim }); } break; }
      case 'fail': { const j = r.jobs.get(m.id | 0); if (j && j.state === 'taken' && j.sim === me.id) { j.state = 'failed'; this.jobs(); } break; }
      case 'deliver': {
        const j = r.jobs.get(m.id | 0);
        if (!j || j.state !== 'taken' || j.sim !== me.id || (r.mode === 'comp' && j.owner !== me.id) || r.phase !== 'playing') { send(me.ws, { t: 'deny', id: m.id | 0, why: 'deliver' }); break; }
        // pay is worked out here from the room's own clock: condition, speed, pizza heat and the bonus challenge
        const cond = fin(m.cond, 0, 100, 0), heat = fin(m.heat, 0, 1, 1), el = (now - j.t0) / 1000;
        const speed = el > j.tl ? .5 : Math.max(.55, Math.min(1.3, 1.3 - .6 * el / j.tl));
        const amt = Math.round(j.base * (.35 + .65 * cond / 100) * speed * (j.type === 'pizza' ? .6 + .4 * heat : 1) * (m.ch ? 1.35 : 1));
        j.state = 'done';
        me.del++;
        if (r.mode === 'coop') r.team += amt; else me.score += amt;
        this.broadcast({ t: 'paid', id: j.id, by: me.id, amt, team: r.team, scores: [...r.members.values()].map(x => [x.id, x.score, x.del]) });
        this.jobs(); break;
      }
      case 's': {
        // a courier's state: position, vehicle and the packages it simulates; checked and clamped
        const p = Array.isArray(m.p) ? m.p.slice(0, 6).map((v, i) => fin(v, i === 1 ? -60 : -1200, i === 1 ? 400 : 1200)) : null;
        if (!p || p.length < 5) break;
        const v = Array.isArray(m.v) && m.v.length >= 9 ? m.v.slice(0, 9).map((x, i) => fin(x, i === 2 ? -60 : -1200, i === 2 ? 400 : 1200)) : 0;
        me.st = { p, v, ride: typeof m.r === 'string' ? m.r.slice(0, 8) : 0 };
        if (Array.isArray(m.pk)) for (const q of m.pk.slice(0, 12)) {
          if (!Array.isArray(q) || q.length < 9) continue;
          const j = r.jobs.get(q[0] | 0);
          if (j && j.sim === me.id && j.state === 'taken') j.pk = q.slice(1, 10).map(x => fin(x, -1200, 1200));
        }
        break;
      }
      case 'emote': this.broadcast({ t: 'emote', id: me.id, e: fin(m.e, 0, 5) | 0, s: typeof m.s === 'string' ? m.s.replace(/[\p{C}<>&]/gu, '').slice(0, 24) : '' }); break;
    }
  }
  leave(peer) {
    const r = this.room, me = peer.member; peer.member = null;
    if (!r || !me || !r.members.has(me.id) || r.members.get(me.id).ws !== peer.ws) return;
    r.members.delete(me.id);
    // packages they were simulating go to someone else; their unfinished jobs reopen in competitive mode
    const next = r.members.keys().next().value || null;
    for (const j of r.jobs.values()) {
      if (j.held === me.id) j.held = null;
      if (j.sim === me.id) j.sim = next;
      if (r.mode === 'comp' && j.owner === me.id && j.state === 'taken') { j.state = 'open'; j.owner = null; j.sim = null; j.pk = null; }
    }
    if (r.host === me.id) r.host = next;
    if (!r.members.size) { this.emptySince = Date.now(); return; }
    this.broadcast({ t: 'left', id: me.id }); this.lobby(); this.jobs();
  }
  tick() {
    const r = this.room, now = Date.now();
    if (!r) { if (!this.peers.size) this.stop(); return; }
    if (!r.members.size) { if (!this.peers.size && now - this.emptySince > EMPTY_MS) { this.room = null; this.stop(); } return; }
    if (r.phase === 'playing') {
      const pl = {}, pk = {};
      for (const m of r.members.values()) if (m.st) pl[m.id] = m.st;
      for (const j of r.jobs.values()) if (j.state === 'taken' && j.pk) pk[j.id] = j.pk;
      this.broadcast({ t: 'snap', ts: now, pl, pk });
      if (!r.event && now > r.nextEvent) { const id = EVENTS[rnd(EVENTS.length)], dur = 20; r.event = { id, until: now + dur * 1000 }; this.broadcast({ t: 'ev', id, dur, malf: MALF[rnd(MALF.length)], ang: rnd(628) / 100 }); }
      if (r.event && now > r.event.until) { r.event = null; r.nextEvent = now + 45000 + rnd(25000); this.broadcast({ t: 'evEnd' }); }
      if (now >= r.endsAt) {
        r.phase = 'ended'; r.event = null;
        const scores = [...r.members.values()].map(x => ({ id: x.id, name: x.name, score: x.score, del: x.del, col: x.col })).sort((a, b) => b.score - a.score || b.del - a.del);
        this.broadcast({ t: 'end', mode: r.mode, team: r.team, scores, winner: r.mode === 'comp' && scores[0] && scores[0].score > 0 ? scores[0].id : null });
        this.lobby();
      }
    }
  }
  start() { if (!this.timer) this.timer = setInterval(() => this.tick(), SNAP_MS); }
  stop() { clearInterval(this.timer); this.timer = null; }
}
