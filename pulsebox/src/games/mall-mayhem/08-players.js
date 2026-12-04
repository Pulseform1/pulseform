// Players: the same body for you, your friends and the bots. Movement is snappy, with coyote time and jump buffering.
const BOT_NAMES = ['Bargain Bob', 'Coupon Kate', 'Discount Dan', 'Penny', 'Sale Sally', 'Checkout Chad', 'Aisle Ava', 'Trolley Tom', 'Receipt Rita', 'Clearance Cleo', 'Price Pete', 'Fitting Fran', 'Escalator Eli', 'Mannequin Mo', 'Food Court Flo', 'Kiosk Kev'];
const BOT_LOOKS = () => {
  const out = COSMETICS.filter(c => c.t === 'outfit'), hat = COSMETICS.filter(c => c.t === 'hat' && !c.secret), acc = COSMETICS.filter(c => c.t === 'acc'), tr = COSMETICS.filter(c => c.t === 'trail');
  return { skin: R.int(SKINS.length), outfit: R.pick(out).id, hat: R.pick(hat).id, acc: R.chance(.5) ? R.pick(acc).id : 'a_none', trail: R.pick(tr).id, victory: R.pick(COSMETICS.filter(c => c.t === 'victory')).id };
};
function makePlayer(o) {
  return Object.assign({
    id: 0, name: 'Shopper', bot: false, local: false, remote: false, look: {}, col: PLAYER_COLS[0], team: -1, slot: 0,
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: .34, hh: 1.4, face: Math.PI / 4, onGround: true, ground: null,
    input: { mx: 0, my: 0, jump: false, act: false, sprint: false, jumpP: false, actP: false },
    stamina: 1, stun: 0, coyote: 0, jbuf: 0, shoveT: 0, shoveCd: 0, out: false, frozen: false, hold: null, carried: false,
    speedMul: 1, ctrlMul: 1, hit_: {}, score: 0, rs: 0, say: null, spawnT: 0, bounces: 0, lastFloor: 0,
    anim: { walk: 0, phase: 0, squash: 0, sqv: 0, mood: 'happy', moodT: 0, pose: null, poseT: 0, spin: 0, lean: 0 },
    stats: { shoves: 0, shoved: 0, falls: 0, golds: 0, secrets: 0, cart: 0, mgwins: 0, jumps: 0, coins: 0, lastSecond: 0, best: 0 },
    net: { buf: [], last: 0 }, bot_: { t: 0, tx: 0, ty: 0, think: 0, skill: .7, path: null }
  }, o);
}
function setMood(p, m, t = 1.2) { p.anim.mood = m; p.anim.moodT = t; }
function setPose(p, pose, t = 1) { p.anim.pose = pose; p.anim.poseT = t; }
function knock(p, vx, vy, stun = .7, vz = 5) {
  if (p.out || p.frozen) return;
  p.vx = vx; p.vy = vy; p.vz = Math.max(p.vz, vz); p.onGround = false; p.stun = Math.max(p.stun, stun);
  setMood(p, 'dizzy', stun + .4); p.stats.shoved++;
  if (p.local) { shake(.35); sfx('bonk'); if (G.roam === 'endless') endlessHurt(p); }
  else sfxAt('bonk', p.x, p.y);
}
// one simulation step for a player we control (our own, or a bot on the host)
function stepPlayer(p, dt) {
  const L = G.level, inp = p.input, mg = G.mg, a = p.anim;
  if (p.out) { p.vx = p.vy = 0; return; }
  if (p.frozen) { p.vx *= .9; p.vy *= .9; moveBody(L, p, dt); animPlayer(p, dt); return; }
  const canMove = p.stun <= 0 && !(G.s && G.s.freeze) && !p.carried;
  p.stun = Math.max(0, p.stun - dt); p.shoveCd = Math.max(0, p.shoveCd - dt); p.shoveT = Math.max(0, p.shoveT - dt);
  // floor effects: slippery tiles and ice slide, sticky tiles slow you
  const fl = p.onGround && !p.ground ? FLOOR_IDS[L.at(p.x, p.y)] : '';
  const slip = (G.slip && p.onGround) || fl === 'ice' || (p.ground && p.ground.slip) || (fl === 'water' && G.flood);
  let sprint = inp.sprint && p.stamina > .05 && (inp.mx || inp.my);
  p.stamina = clamp(p.stamina + (sprint ? -.32 : .22) * dt, 0, 1);
  const top = (sprint ? 7.4 : 5.2) * p.speedMul * (G.flood && fl === 'water' ? .65 : 1);
  const tvx = canMove ? inp.mx * top : 0, tvy = canMove ? inp.my * top : 0;
  const accel = (p.onGround ? (slip ? 2.2 : 16) : 5.5) * p.ctrlMul;
  if (p.shoveT <= 0) { p.vx = damp(p.vx, tvx, accel, dt); p.vy = damp(p.vy, tvy, accel, dt); }
  if (canMove && (inp.mx || inp.my)) p.face = Math.atan2(inp.my, inp.mx);
  // jumping
  p.coyote = p.onGround ? .1 : Math.max(0, p.coyote - dt);
  if (inp.jumpP) p.jbuf = .14; else p.jbuf = Math.max(0, p.jbuf - dt);
  if (canMove && p.jbuf > 0 && p.coyote > 0 && !p.noJump && !(mg && mg.noJump)) {
    p.vz = 8.6 * (G.grav < 1 ? 1.05 : 1); p.onGround = false; p.coyote = 0; p.jbuf = 0; a.sqv = 6; p.stats.jumps++;
    if (p.local) { sfx('jump'); stat('jumps'); } else sfxAt('jump', p.x, p.y, { v: .5 });
  }
  // the context button: the minigame decides what it does; otherwise it's a shove
  if (inp.actP && canMove) doAct(p);
  // shove dash
  if (p.shoveT > 0) {
    for (const q of G.players) if (q !== p && !q.out && !q.hit_[p.id] && Math.abs(q.z - p.z) < 1 && dist(p.x, p.y, q.x, q.y) < .95) {
      q.hit_[p.id] = 1; const ax = Math.cos(p.face), ay = Math.sin(p.face);
      if (G.host) hitPlayer(p, q, ax * 9, ay * 9);
      else if (p.local) { netSend({ t: 'hit', q: q.id, vx: r2(ax * 9), vy: r2(ay * 9) }); sparks(q.x, q.y, 1, 8, '#fff'); sfx('bonk'); }
    }
  }
  const was = p.onGround, vzWas = p.vz;
  const hit = moveBody(L, p, dt);
  if (p.landed > 6) { a.sqv = -6 - p.landed * .3; if (p.local) sfx('land'); smoke(p.x, p.y, p.z, 5); }
  if (p.bounced) { p.bounced = null; a.sqv = 8; p.bounces++; if (p.local) { sfx('boing', { p: .9 + Math.random() * .3 }); stat('bounces'); } else sfxAt('boing', p.x, p.y, { v: .5 }); bus.emit('bounce', p); }
  if (p.onGround) p.bounces = p.ground && p.ground.bounce ? p.bounces : 0;
  if (hit && hit.v > 7 && p.shoveT > 0) { knock(p, -p.vx * .4, -p.vy * .4, .5, 3); sparks(p.x, p.y, 1, 8); }
  // fell off the world
  if (p.z < L.killZ) { p.stats.falls++; bus.emit('fall', p); if (mg && mg.onFall && G.host) mg.onFall(G, p); else { if (mg && mg.onFall && p.local) netSend({ t: 'fall' }); respawn(p); } }
  // push other players apart
  for (const q of G.players) if (q !== p && !q.out && !q.frozen_ghost) {
    const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy), m = p.r + q.r;
    if (d < m && d > 1e-4 && Math.abs(p.z - q.z) < 1.2) { const k = (m - d) / d * .5; p.x += dx * k; p.y += dy * k; if (!q.remote && !q.local) { q.x -= dx * k; q.y -= dy * k; } }
  }
  animPlayer(p, dt);
}
function hitPlayer(p, q, vx, vy) {
  if (G.mg && G.mg.onHit && G.host) { if (G.mg.onHit(G, p, q) === false) return; }
  knock(q, vx, vy, .8, 4.5); p.stats.shoves++;
  sparks(q.x, q.y, 1, 10, '#fff'); pop(q.x, q.y, 1.8, 'BONK!', '#ffd23f', 16);
  if (q.local || p.local) shake(.3);
  if (G.online && !q.local && !q.bot) netSend({ t: 'kb', to: q.id, vx, vy });
}
function doAct(p) {
  const mg = G.mg;
  if (mg && mg.action) {
    if (G.host) { if (mg.action(G, p) !== false) return; }
    else if (p.local) { netSend({ t: 'act' }); if (!mg.shove || (mg.willAct && mg.willAct(G, p))) return; }
  }
  if (mg && mg.shove === false) return;
  if (!mg && G.roam && roamAct(p)) return;
  if (p.shoveCd > 0) return;
  p.shoveT = .22; p.shoveCd = p.bot ? 2.4 - p.bot_.skill * 1.3 : .9; p.hit_ = {};
  p.vx = Math.cos(p.face) * 11; p.vy = Math.sin(p.face) * 11; if (p.onGround) p.vz = 2.5;
  setPose(p, 'push', .35);
  if (p.local) sfx('swish'); else sfxAt('swish', p.x, p.y, { v: .5 });
}
function respawn(p, x, y) {
  const L = G.level, sp = L.spawns[(p.slot || 0) % Math.max(1, L.spawns.length)] || [L.w / 2, L.h / 2];
  p.x = x == null ? sp[0] : x; p.y = y == null ? sp[1] : y; p.z = 4; p.vx = p.vy = 0; p.vz = 0; p.stun = 0; p.spawnT = 1;
  smoke(p.x, p.y, 0, 10); setMood(p, 'shock', 1);
}
// animation state shared by every kind of player
function animPlayer(p, dt) {
  const a = p.anim, sp = Math.hypot(p.vx, p.vy);
  a.walk = damp(a.walk, p.onGround ? clamp(sp / 5, 0, 1) : 0, 10, dt);
  const ph0 = a.phase; a.phase += sp * dt * 2.4;
  if (p.onGround && Math.floor(ph0 / Math.PI) !== Math.floor(a.phase / Math.PI) && sp > 1) { if (p.local) sfx('step', { v: .8 }); }
  a.sqv += (-a.squash * 260 - a.sqv * 14) * dt; a.squash = clamp(a.squash + a.sqv * dt, -.35, .35);
  if (!p.onGround && a.squash < .05) a.squash = damp(a.squash, clamp(p.vz * .02, -.1, .15), 8, dt);
  a.moodT -= dt; if (a.moodT <= 0) a.mood = p.stun > 0 ? 'dizzy' : (!p.onGround && p.vz < -9 ? 'shock' : sp > 6.5 ? 'determined' : 'happy');
  a.poseT -= dt; if (a.poseT <= 0) a.pose = p.stun > 0 ? 'flail' : p.hold ? 'carry' : null;
  a.lean = damp(a.lean, p.shoveT > 0 ? .35 : clamp(sp / 30, 0, .12), 12, dt);
  if (a.spinT > 0) { a.spinT -= dt; a.spin = (a.spinT * 12) % TAU; } else a.spin = 0;
  if (p.stun > 0 && Math.random() < .2) burst(p.x, p.y, 2.1, 1, { type: 'star', col: '#ffd23f', speed: 1.2, up: .3, life: .4, size: 4, g: 0 });
  const tr = TRAILS[p.look && p.look.trail]; if (tr && sp > 2 && G.quality !== 'low') tr(p);
  if (p.say && (p.say.t -= dt) <= 0) p.say = null;
  p.spawnT = Math.max(0, p.spawnT - dt);
}
// remote players glide toward their latest received state
function stepRemote(p, dt) {
  const b = p.net.buf; if (!b.length) { animPlayer(p, dt); return; }
  const s = b[b.length - 1];
  const k = 1 - Math.exp(-14 * dt);
  const ex = s.x + s.vx * .05, ey = s.y + s.vy * .05;
  if (dist(p.x, p.y, ex, ey) > 4) { p.x = ex; p.y = ey; p.z = s.z; }
  p.x += (ex - p.x) * k; p.y += (ey - p.y) * k; p.z += (s.z - p.z) * k;
  p.vx = s.vx; p.vy = s.vy; p.vz = s.vz; p.face = s.f; p.onGround = s.g; p.stun = s.st || 0;
  if (s.p) { p.anim.pose = s.p; p.anim.poseT = .2; }
  animPlayer(p, dt);
}
// the default bot when a minigame doesn't say what to do: wander, hop, and shove people nearby
function botWander(G, p, dt) {
  const B = p.bot_; B.t -= dt;
  if (B.t <= 0 || dist(p.x, p.y, B.tx, B.ty) < 1) { B.t = 2 + R() * 3; const L = G.level; for (let i = 0; i < 12; i++) { const x = R() * L.w, y = R() * L.h; if (L.at(x, y)) { B.tx = x; B.ty = y; break; } } }
  return botSeek(G, p, B.tx, B.ty, { jumpy: .01, shove: .02 });
}
// steer toward a point, hopping over low things in the way
function botSeek(G, p, tx, ty, o = {}) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1, B = p.bot_;
  let mx = dx / d, my = dy / d;
  // feel ahead for walls and slide around them
  const ax = p.x + mx * .9, ay = p.y + my * .9, [g] = groundAt(G.level, ax, ay, p.z + 2, .2, 3);
  let jump = false;
  if (g > p.z + .45 && g < p.z + 1.5) jump = true;
  else if (g > p.z + 1.5) { const s = (p.id % 2 ? 1 : -1); const t = mx; mx = -my * s + mx * .3; my = t * s + my * .3; }
  if (!G.level.at(ax, ay) && g < -1 && !o.noHop) jump = true;
  if (o.arrive && d < o.arrive) { mx *= d / o.arrive; my *= d / o.arrive; }
  const skill = B.skill || .7;
  // a little wobble so bots don't look robotic
  const w = Math.sin(G.t * 1.7 + p.id * 3) * (1 - skill) * .6; const c = Math.cos(w), s = Math.sin(w);
  return { mx: mx * c - my * s, my: mx * s + my * c, jump: jump || R() < (o.jumpy || 0), sprint: o.sprint != null ? o.sprint : d > 4 && p.stamina > .4, act: R() < (o.shove || 0) };
}
function applyBotInput(p, inp) {
  const o = p.input, j = !!inp.jump, a = !!inp.act;
  o.jumpP = j && !o.jump; o.actP = a && !o.act; o.jump = j; o.act = a;
  // bots are a touch slower than people and only sprint some of the time, more often the better they are
  const sk = p.bot_.skill, pace = .74 + .26 * sk;
  o.mx = clamp(inp.mx || 0, -1, 1) * pace; o.my = clamp(inp.my || 0, -1, 1) * pace;
  o.sprint = !!inp.sprint && (G.t * .23 + p.id * .37) % 1 < .25 + sk * .6;
}
