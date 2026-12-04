// Chaos events: the host rolls them, everyone plays them. Flags (gravity, darkness, slippery floors) are set on every
// client so each player's own movement feels them; things that move (balls, carts, the golden prize) are synced entities.
function randomFloorSpot(r = R, tries = 40, filt) {
  const L = G.level;
  for (let i = 0; i < tries; i++) { const x = 1 + r() * (L.w - 2), y = 1 + r() * (L.h - 2); if (!L.at(x, y)) continue; const [g] = groundAt(L, x, y, 3, .3, 4); if (g !== 0) continue; if (filt && !filt(x, y)) continue; return [x, y]; }
  return [L.spawns[0][0], L.spawns[0][1]];
}
// a hit from a thing (not a player): knock our own player, or tell the remote player's game
function kbPlayer(q, vx, vy, stun = .8, vz = 5) {
  if (q.out || q.frozen) return;
  if (q.remote) { if (G.host) netSend({ t: 'kb', to: q.id, vx, vy, stun, vz }); q.stun = stun; return; }
  knock(q, vx, vy, stun, vz);
}
function mallArea() { const L = G.level; return L.isMall ? (x, y) => x < 74 : null; }
const EVENTS = {
  blackout: { name: 'BLACKOUT!', desc: 'The power is out. Stay close to the light!', dur: 14, col: '#3a2f7a',
    start(e) { sfx('power'); e.k = 0; }, tick(e, dt) { G.dark = clamp(e.t < 1.5 ? e.t / 1.5 : e.left < 1 ? e.left : 1, 0, 1); }, stop() { G.dark = 0; sfx('ding'); } },
  balls: { name: 'GIANT BALLS!', desc: 'Huge beach balls are bouncing through. Dodge!', dur: 16, col: '#ff5fa2',
    start(e) { if (!G.host) return; const f = mallArea(); for (let i = 0; i < 3 + (G.endless ? Math.min(4, G.endless.lvl) : 0); i++) { const [x, y] = randomFloorSpot(R, 40, f); const a = R() * TAU; addEnt({ k: 'gball', x, y, z: 6 + i * 2, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, vz: 0, r: 1.1, col: CONFETTI[i % 6], ev: 1, sh: 1.1 }); } sfx('boing'); },
    stop() { if (G.host) G.ents = G.ents.filter(e => e.k !== 'gball'); } },
  reverse: { name: 'ESCALATORS REVERSED!', desc: 'Every walkway runs the wrong way. Fight the flow!', dur: 14, col: '#22b8c8',
    start(e) { e.dir = R.int(4); G.conveyor = [[1, 0], [0, 1], [-1, 0], [0, -1]][e.dir]; sfx('rumble'); }, tick(e) { if (G.s) G.s.cv = G.conveyor; }, stop() { G.conveyor = null; },
    drawFloor(e, c) { if (!G.conveyor) return; const [dx, dy] = G.conveyor, vt = visibleTiles(1), L = G.level; c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2.5; c.beginPath(); const o = (G.t * 1.2) % 1; for (let y = Math.max(0, vt.y0); y < Math.min(L.h, vt.y1); y += 2) for (let x = Math.max(0, vt.x0); x < Math.min(L.w, vt.x1); x += 2) { if (!L.at(x, y)) continue; const cx_ = x + .5 + dx * (o - .5), cy_ = y + .5 + dy * (o - .5); c.moveTo(isoX(cx_ - dx * .3 - dy * .2, cy_ - dy * .3 - dx * .2), isoY(cx_ - dx * .3 - dy * .2, cy_ - dy * .3 - dx * .2)); c.lineTo(isoX(cx_ + dx * .2, cy_ + dy * .2), isoY(cx_ + dx * .2, cy_ + dy * .2)); c.lineTo(isoX(cx_ - dx * .3 + dy * .2, cy_ - dy * .3 + dx * .2), isoY(cx_ - dx * .3 + dy * .2, cy_ - dy * .3 + dx * .2)); } c.stroke(); } },
  lowgrav: { name: 'LOW GRAVITY!', desc: 'Moon jumps for everyone!', dur: 15, col: '#8a5cff', start() { G.grav = .42; sfx('wobble'); }, stop() { G.grav = 1; } },
  carts: { name: 'RUNAWAY CARTS!', desc: 'Shopping carts are loose and they are not stopping.', dur: 15, col: '#ff9a2e',
    start(e) { e.next = 0; sfx('horn'); }, tick(e, dt) {
      if (!G.host) return; e.next -= dt; if (e.next > 0) return; e.next = G.endless ? Math.max(.5, 1.6 - G.endless.lvl * .15) : 1.4;
      const L = G.level, f = mallArea(), p = R.pick(alive()) || G.players[0]; if (!p) return;
      const a = R() * TAU, x = clamp(p.x - Math.cos(a) * 12, 1, (f ? 73 : L.w) - 1), y = clamp(p.y - Math.sin(a) * 12, 1, L.h - 1);
      addEnt({ k: 'rcart', x, y, z: 0, vx: Math.cos(a) * 11, vy: Math.sin(a) * 11, vz: 0, a, life: 4, ev: 1, sh: .5 }); sfxAt('whoosh', x, y);
    }, stop() { if (G.host) G.ents = G.ents.filter(e => e.k !== 'rcart'); } },
  flood: { name: 'FLOOD!', desc: 'A pipe burst. Wading slows you down.', dur: 16, col: '#3d8bff',
    start(e) { G.flood = true; sfx('splash'); const L = G.level; e.rect = L.isMall ? [28, 36, 17, 20] : [0, 0, L.w, L.h]; G.floodRect = e.rect; e.lvl = 0; if (L.isMall) setTimeout(() => toast('Water is pouring into the Food Court!'), 900); },
    tick(e, dt) { e.lvl = clamp(e.t < 2 ? e.t / 2 : e.left < 2 ? e.left / 2 : 1, 0, 1); const r = e.rect; for (const p of G.players) if (p.local && p.onGround && p.x > r[0] && p.x < r[0] + r[2] && p.y > r[1] && p.y < r[1] + r[3]) { p.vx *= 1 - dt * 3 * e.lvl; p.vy *= 1 - dt * 3 * e.lvl; if (Math.hypot(p.vx, p.vy) > 2 && Math.random() < .2) burst(p.x, p.y, .1, 2, { type: 'drop', col: '#9fe0ff', speed: 1.5, up: 3, life: .5, size: 2.5 }); } },
    stop() { G.flood = false; G.floodRect = null; },
    drawFloor(e, c) { const r = e.rect; c.globalAlpha = .45 * e.lvl; c.fillStyle = '#4fb6f0'; c.beginPath(); pQuad(c, r[0], r[1], .05, r[2], r[3]); c.fill(); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 18; i++) { const x = r[0] + tileHash(i, 3) * r[2], y = r[1] + tileHash(i, 7) * r[3], o = Math.sin(G.t * 2 + i) * .3; c.moveTo(isoX(x - .4 + o, y), isoY(x - .4 + o, y, .05)); c.lineTo(isoX(x + .4 + o, y), isoY(x + .4 + o, y, .05)); } c.stroke(); c.globalAlpha = 1; } },
  flashmob: { name: 'FLASH MOB!', desc: 'Dance inside the ring for points!', dur: 15, col: '#ff5fa2',
    start(e) {
      MUSIC.tempo = 1.15; sfx('fanfare');
      if (!G.host) return; const f = mallArea(); const [x, y] = randomFloorSpot(R, 60, f && ((x, y) => x > 4 && x < 70 && y > 23 && y < 34 || !G.level.isMall));
      const ring = addEnt({ k: 'mobring', x, y, z: 0, r: 3, ev: 1, key: -1000 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; addEnt({ k: 'dancer', x: x + Math.cos(a) * 3.4, y: y + Math.sin(a) * 3.4, z: 0, a, ring: ring.id, col: CONFETTI[i], skin: i % 5, ev: 1, sh: .4 }); }
    },
    tick(e, dt) { if (!G.host) return; const ring = G.ents.find(x => x.k === 'mobring'); if (!ring) return; e.acc = (e.acc || 0) + dt; if (e.acc > .5) { e.acc = 0; for (const p of alive()) if (dist(p.x, p.y, ring.x, ring.y) < ring.r) { addScore(p, G.mg ? 4 : 15, false); if (G.roam) p.score += 15; if (R() < .3) pop(p.x, p.y, 2.2, '♪ +15', '#ff9ec6', 13); } } },
    stop() { MUSIC.tempo = 1; if (G.host) G.ents = G.ents.filter(e => !['dancer', 'mobring'].includes(e.k)); } },
  golden: { name: 'GOLDEN DEAL!', desc: 'A golden shopping bag appeared. First to grab it wins big!', dur: 20, col: '#ffcf3a',
    start(e) { sfx('rare'); if (!G.host) return; const [x, y] = randomFloorSpot(R, 60, mallArea()); addEnt({ k: 'gold', x, y, z: .6, ev: 1, sh: .5, glow: 2.5 }); },
    stop() { if (G.host) G.ents = G.ents.filter(e => e.k !== 'gold'); } },
  inflate: { name: 'INFLATABLES!', desc: 'Giant bouncy blockers popped up everywhere.', dur: 16, col: '#3fe0b0',
    start(e) {
      sfx('boing'); if (!G.host) return; const f = mallArea();
      for (let i = 0; i < 6; i++) { const [x, y] = randomFloorSpot(R, 40, f); addEnt({ k: 'inflate', x, y, z: 0, s: 0, col: CONFETTI[i % 6], ev: 1, sh: 1, h: 2.6 + R() * 1.2 }); }
    },
    stop() { if (G.host) G.ents = G.ents.filter(e => e.k !== 'inflate'); } },
  double: { name: 'DOUBLE POINTS!', desc: 'Every point counts twice. Go go go!', dur: 15, col: '#ffd23f', start() { sfx('fanfare'); }, tick(e) { G.doubleT = e.left; }, stop() { G.doubleT = 0; } },
  slippery: { name: 'WET FLOOR!', desc: 'Someone mopped everything. Careful!', dur: 14, col: '#7de3ff', start() { G.slip = true; sfx('splash'); }, stop() { G.slip = false; },
    drawFloor(e, c) { const vt = visibleTiles(1), L = G.level; c.fillStyle = 'rgba(200,240,255,.28)'; c.beginPath(); for (let y = Math.max(0, vt.y0); y < Math.min(L.h, vt.y1); y++) for (let x = Math.max(0, vt.x0); x < Math.min(L.w, vt.x1); x++) if (L.at(x, y) && tileHash(x, y) > .55) pQuad(c, x + .1, y + .2, .02, .7, .5); c.fill(); } },
  secretstore: { name: 'SECRET SALE!', desc: 'A mystery kiosk opened somewhere. Find it!', dur: 18, col: '#a46cff',
    start() { sfx('ding'); if (!G.host) return; const [x, y] = randomFloorSpot(R, 60, mallArea()); addEnt({ k: 'kiosk', x, y, z: 0, uses: 3, ev: 1, sh: 1.2, glow: 3 }); },
    stop() { if (G.host) G.ents = G.ents.filter(e => e.k !== 'kiosk'); } }
};
const EVENT_IDS = Object.keys(EVENTS);
// start one (host), with a banner for everyone
function startEvent(id) {
  const def = EVENTS[id]; if (!def || G.events.some(e => e.id === id)) return;
  const e = { id, def, t: 0, left: def.dur * (G.endless ? 1 + G.endless.lvl * .05 : 1) };
  G.events.push(e); def.start && def.start(e);
  eventBanner(def);
  if (G.me) { stat('events'); }
  G.netDirty = true;
}
function eventsTick(dt, allowed) {
  for (let i = G.events.length - 1; i >= 0; i--) {
    const e = G.events[i]; e.t += dt; e.left -= dt;
    if (e.def.tick) e.def.tick(e, dt);
    if (e.left <= 0) { G.events.splice(i, 1); e.def.stop && e.def.stop(e); G.netDirty = true; }
  }
  if (!G.host || !allowed || !allowed.length) return;
  G.evT = (G.evT == null ? 12 : G.evT) - dt;
  const maxAt = G.endless ? 1 + Math.min(3, G.endless.lvl >> 1) : 1;
  if (G.evT <= 0 && G.events.length < maxAt) {
    const pick = R.shuffle(allowed).find(id => !G.events.some(e => e.id === id));
    if (pick) startEvent(pick);
    G.evT = G.endless ? Math.max(4, 14 - G.endless.lvl * 1.2) : G.mg ? 18 + R() * 8 : 16 + R() * 10;
  }
}
// clients mirror the host's event list from snapshots
function syncEvents(list) {
  for (const id of list) if (!G.events.some(e => e.id === id[0])) { const def = EVENTS[id[0]]; if (!def) continue; const e = { id: id[0], def, t: id[1] || 0, left: id[2] || def.dur }; G.events.push(e); if (def.start) def.start(e); eventBanner(def); stat('events'); }
  for (let i = G.events.length - 1; i >= 0; i--) { const e = G.events[i]; const m = list.find(x => x[0] === e.id); if (!m) { G.events.splice(i, 1); e.def.stop && e.def.stop(e); } else { e.t = m[1]; e.left = m[2]; } }
}
// event entities: simulated on the host, drawn everywhere
function eventEntsUpdate(dt) {
  const L = G.level;
  for (const e of G.ents) {
    if (e.k === 'gball') {
      moveBody(L, e, dt, { bounce: .95, ballBounce: .92 }); if (e.onGround) e.vz = 11;
      e.spin = (e.spin || 0) + dt * 3;
      for (const p of alive()) if (Math.abs(p.z - e.z) < 2 && dist(p.x, p.y, e.x, e.y) < e.r + .35 && !p.stun) { const a = Math.atan2(p.y - e.y, p.x - e.x); kbPlayer(p, Math.cos(a) * 11, Math.sin(a) * 11, .9, 7); sfxAt('boing', e.x, e.y); }
    } else if (e.k === 'rcart') {
      e.life -= dt; e.x += e.vx * dt; e.y += e.vy * dt; e.wob = (e.wob || 0) + dt * 30;
      if (!L.at(e.x, e.y) || e.life <= 0) { e.dead = 1; smoke(e.x, e.y, 0, 6); continue; }
      const [g] = groundAt(L, e.x, e.y, .1, .3, .2); if (g > .3) { e.dead = 1; sfxAt('crash', e.x, e.y); sparks(e.x, e.y, .5, 10); continue; }
      for (const p of alive()) if (p.z < 1 && dist(p.x, p.y, e.x, e.y) < .8 && !p.stun) { kbPlayer(p, e.vx * .9, e.vy * .9, 1, 6); sfxAt('crash', e.x, e.y); }
    } else if (e.k === 'gold') {
      e.z = .6 + Math.sin(G.t * 3) * .2;
      for (const p of alive()) if (dist(p.x, p.y, e.x, e.y) < .9 && p.z < 1.6) { e.dead = 1; addScore(p, G.mg ? 30 : 0, false); p.score += G.mg ? 0 : 400; p.stats.golds++; pop(e.x, e.y, 2, '+400 GOLDEN!', '#ffcf3a', 22); confetti(e.x, e.y, 1, 50); sfxAt('rare', e.x, e.y); if (p.local) stat('golds'); else if (p.remote) netSend({ t: 'stat', to: p.id, k: 'golds' }); G.events = G.events.filter(v => v.id !== 'golden'); G.netDirty = true; break; }
    } else if (e.k === 'inflate') {
      e.s = Math.min(1, e.s + dt * 1.5);
      for (const p of alive()) { const d = dist(p.x, p.y, e.x, e.y); if (d < 1.1 && p.z < e.h) { const a = Math.atan2(p.y - e.y, p.x - e.x); if (!p.remote) { p.x = e.x + Math.cos(a) * 1.1; p.y = e.y + Math.sin(a) * 1.1; p.vx += Math.cos(a) * 3; p.vy += Math.sin(a) * 3; } } }
    } else if (e.k === 'dancer') {
      const ring = entById(e.ring); if (ring) { e.a += dt * .6; e.x = ring.x + Math.cos(e.a) * 3.4; e.y = ring.y + Math.sin(e.a) * 3.4; }
    } else if (e.k === 'kiosk') {
      for (const p of alive()) if (dist(p.x, p.y, e.x, e.y) < 1.4 && !p._kiosk) { p._kiosk = 1; setTimeout(() => { p._kiosk = 0; }, 4000); e.uses--; mysteryPrize(p, e); if (e.uses <= 0) { e.dead = 1; smoke(e.x, e.y, 0, 15, '#e8d8ff'); } }
    }
  }
  if (G.ents.some(e => e.dead)) { G.ents = G.ents.filter(e => !e.dead); G.netDirty = true; }
  // the moving walkways push everyone on the ground (each client pushes its own player)
}
function mysteryPrize(p, e) {
  const k = R.int(4);
  confetti(e.x, e.y, 1.5, 30); sfxAt('gem', e.x, e.y);
  if (k === 0) { const n = G.mg ? 20 : 300; if (G.mg) addScore(p, n, 'MYSTERY'); else { p.score += n; pop(p.x, p.y, 2, '+300 MYSTERY', '#c9a6ff', 18); } }
  else if (k === 1) { p.speedMul = 1.5; pop(p.x, p.y, 2, 'SPEED BOOST!', '#3fe0b0', 18); setTimeout(() => { p.speedMul = 1; }, 6000); }
  else if (k === 2) { if (!G.mg) { p.score += 150; pop(p.x, p.y, 2, '+150 COUPON', '#ffd23f', 18); } else addScore(p, 10, 'COUPON'); }
  else { for (const q of alive()) if (q !== p && dist(q.x, q.y, p.x, p.y) < 5) kbPlayer(q, (q.x - p.x) * 3, (q.y - p.y) * 3, .8, 6); pop(p.x, p.y, 2, 'SHOCKWAVE!', '#ff9ec6', 18); shake(.4); }
  G.netDirty = true;
}
// per-client: walkway push and drawing of event things
function applyConveyor(p, dt) { if (!G.conveyor || !p.onGround || p.ground) return; p.x += G.conveyor[0] * 3.2 * dt; p.y += G.conveyor[1] * 3.2 * dt; }
ENTDRAW.gball = (c, e) => { const [sx, sy, pr] = isoBall(c, e.x, e.y, e.z, e.r, e.col); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 4; c.beginPath(); c.arc(sx, sy, pr * .7, (e.spin || 0), (e.spin || 0) + 1.3); c.stroke(); c.strokeStyle = PAL.yellow; c.beginPath(); c.arc(sx, sy, pr * .7, (e.spin || 0) + 2.1, (e.spin || 0) + 3.4); c.stroke(); };
function drawCart(c, x, y, z, a, col = '#c9d1ea', load) {
  const ca = Math.cos(a), sa = Math.sin(a), P = (u, v, h) => [isoX(x + ca * u - sa * v, y + sa * u + ca * v), isoY(x + ca * u - sa * v, y + sa * u + ca * v, z + h)];
  c.strokeStyle = '#4a4f6e'; c.lineWidth = 1.5;
  for (const [u, v] of [[-.4, -.28], [.4, -.28], [-.4, .28], [.4, .28]]) { const q = P(u, v, .08); c.fillStyle = '#2b2640'; c.beginPath(); c.arc(q[0], q[1], 2.5, 0, TAU); c.fill(); }
  const base = [P(-.45, -.3, .25), P(.45, -.3, .25), P(.45, .3, .25), P(-.45, .3, .25)], top = [P(-.55, -.36, .8), P(.55, -.36, .8), P(.55, .36, .8), P(-.55, .36, .8)];
  c.fillStyle = 'rgba(200,210,235,.35)'; c.beginPath(); top.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill();
  c.strokeStyle = col; c.lineWidth = 2; c.beginPath();
  for (let i = 0; i < 4; i++) { c.moveTo(base[i][0], base[i][1]); c.lineTo(top[i][0], top[i][1]); }
  base.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath();
  top.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.stroke();
  c.lineWidth = 1; c.beginPath(); for (let k = 1; k < 4; k++) { const u = -.55 + k * .275, a1 = P(u, -.36, .8), a2 = P(u * .82, -.3, .25), b1 = P(u, .36, .8), b2 = P(u * .82, .3, .25); c.moveTo(a1[0], a1[1]); c.lineTo(a2[0], a2[1]); c.moveTo(b1[0], b1[1]); c.lineTo(b2[0], b2[1]); } c.stroke();
  const h1 = P(-.7, -.36, 1.05), h2 = P(-.7, .36, 1.05); c.strokeStyle = PAL.red; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(h1[0], h1[1]); c.lineTo(h2[0], h2[1]); c.stroke();
  if (load) for (let i = 0; i < Math.min(load, 6); i++) { const q = P(-.3 + (i % 3) * .3, -.12 + (i >> 1 & 1) * .24, .85 + (i >> 2) * .15); c.fillStyle = PRODUCT_COLS[i % 8]; c.fillRect(q[0] - 3, q[1] - 6, 6, 7); }
}
ENTDRAW.rcart = (c, e) => drawCart(c, e.x, e.y, Math.abs(Math.sin(e.wob || 0)) * .08, Math.atan2(e.vy, e.vx), '#e2e6f5');
ENTDRAW.gold = (c, e) => {
  const x = isoX(e.x, e.y), y = isoY(e.x, e.y, e.z);
  c.fillStyle = 'rgba(255,220,90,.3)'; c.beginPath(); c.arc(x, y - 10, 26 + Math.sin(G.t * 6) * 4, 0, TAU); c.fill();
  c.fillStyle = '#ffcf3a'; rrect(c, x - 12, y - 22, 24, 22, 4); c.fill(); c.strokeStyle = '#b07a00'; c.lineWidth = 2; c.stroke();
  c.beginPath(); c.arc(x, y - 22, 7, Math.PI, 0); c.stroke(); c.fillStyle = '#fff6c0'; c.fillRect(x - 8, y - 18, 4, 12);
  if (Math.random() < .3) burst(e.x, e.y, e.z + .6, 1, { type: 'star', col: '#fff6a0', speed: 1.5, up: 1, life: .5, size: 4, g: 0 });
};
ENTDRAW.inflate = (c, e) => {
  const s = e.s || 0, h = e.h * s, x = isoX(e.x, e.y), y = isoY(e.x, e.y, 0), w = Math.sin(G.t * 4 + e.id) * 6 * s;
  c.fillStyle = e.col; c.beginPath(); c.moveTo(x - 20, y); c.quadraticCurveTo(x - 24 + w, y - h * ZPX * .5, x - 12 + w * 1.5, y - h * ZPX); c.lineTo(x + 12 + w * 1.5, y - h * ZPX); c.quadraticCurveTo(x + 24 + w, y - h * ZPX * .5, x + 20, y); c.closePath(); c.fill();
  c.strokeStyle = shade(e.col, -.3); c.lineWidth = 2; c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 5 + w * 1.4, y - h * ZPX * .8, 4, 0, TAU); c.arc(x + 6 + w * 1.4, y - h * ZPX * .8, 4, 0, TAU); c.fill();
  c.fillStyle = PAL.ink; c.beginPath(); c.arc(x - 5 + w * 1.4, y - h * ZPX * .8, 2, 0, TAU); c.arc(x + 6 + w * 1.4, y - h * ZPX * .8, 2, 0, TAU); c.fill();
  c.strokeStyle = PAL.ink; c.lineWidth = 2; c.beginPath(); c.arc(x + w * 1.3, y - h * ZPX * .68, 6, .2, Math.PI - .2); c.stroke();
};
ENTDRAW.mobring = (c, e) => { c.strokeStyle = `hsl(${(G.t * 120) % 360},90%,65%)`; c.lineWidth = 4; c.setLineDash([10, 8]); c.lineDashOffset = -G.t * 30; ellipse(c, e.x, e.y, .02, e.r, e.r); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(255,120,200,.12)'; c.fill(); };
const _dancer = makePlayer({ name: '', look: {} });
ENTDRAW.dancer = (c, e) => {
  const d = _dancer; d.x = e.x; d.y = e.y; d.z = Math.abs(Math.sin(G.t * 8 + e.id)) * .3; d.col = e.col; d.look = { skin: e.skin, outfit: 'o_track', hat: 'h_party', acc: 'a_shades' }; d.face = G.t * 2 + e.id;
  d.anim.pose = 'cheer'; d.anim.walk = .5; d.anim.phase = G.t * 10; d.anim.mood = 'cheer'; d.onGround = true; d.anim.spin = 0; d.anim.squash = Math.sin(G.t * 16) * .08;
  drawChar(c, d);
};
ENTDRAW.kiosk = (c, e) => {
  isoBox(c, e.x - .8, e.y - .8, 0, 1.6, 1.6, 1.1, '#a46cff', 7, '#fff6e6');
  const x = isoX(e.x, e.y), y = isoY(e.x, e.y, 1.1);
  c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(x - 30, y - 30); c.lineTo(x + 30, y - 30); c.lineTo(x + 24, y - 12); c.lineTo(x - 24, y - 12); c.closePath(); c.fill();
  c.strokeStyle = PAL.ink; c.lineWidth = 1.5; c.stroke();
  c.font = "900 11px 'Baloo 2', sans-serif"; c.textAlign = 'center'; c.fillStyle = PAL.ink; c.fillText('MYSTERY', x, y - 18);
  c.fillStyle = '#fff'; c.font = "900 20px 'Lilita One', sans-serif"; c.fillText('?', x, y - 40 + Math.sin(G.t * 4) * 3);
};
