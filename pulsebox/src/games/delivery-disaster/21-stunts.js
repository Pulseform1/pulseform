// Round 2 fun: stunts and combos (air time, flips, rolls, spins, near misses, drifts, ragdoll flights), the ragdoll
// playground (trampolines, boost pads, jump ramps, a beach cannon and a construction catapult), nitro, and throwing parcels.
const STUNT = { pts: 0, mult: 1, n: 0, t: 0, last: '', drift: 0, nm: new Set(), rag: null };
const PADS = [];
function comboAdd(name, pts, pos) {
  if (!G.playing) return;
  STUNT.n++; STUNT.pts += pts; STUNT.mult = Math.min(10, 1 + Math.floor(STUNT.n / 2)); STUNT.t = 3.2; STUNT.last = name;
  worldPop(pos || (G.player.vehicle ? G.player.vehicle.pos : G.player.pos).clone().add(V3(0, 3, 0)), esc(name), 'stunt', 1.3, 1.8);
  sfx('pop', { p: 1 + STUNT.n * .05 });
  S.st.stunts = (S.st.stunts || 0) + 1;
  if (STUNT.mult >= 10) achieve('combo');
  dailyProgress('stunt', 1);
  if (NET.active) NET.send({ t: 'emote', e: 5, s: name });
  comboHud();
}
function comboEnd(bank) {
  if (!STUNT.n) return;
  const cash = Math.round(STUNT.pts * STUNT.mult / 12 * karmaCombo());
  if (bank && cash > 0) { addMoney(cash); addXP(Math.round(cash / 3)); if (G.run) G.run.earned += cash; worldPop(G.player.pos.clone().add(V3(0, 3.5, 0)), `STUNT BONUS +${money(cash)}`, 'money', 1.8, 2); sfx('coin'); dailyProgress('stuntcash', cash); }
  else if (!bank) { worldPop(G.player.pos.clone().add(V3(0, 3, 0)), 'COMBO LOST', 'stunt', 1.2, 1); sfx('lost'); }
  STUNT.pts = 0; STUNT.n = 0; STUNT.mult = 1; STUNT.t = 0; comboHud();
}
function comboHud() {
  const el = $('#combo'); if (!el) return;
  if (!STUNT.n) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<b>${esc(STUNT.last)}</b><span>${fmt(STUNT.pts)} <em>x${STUNT.mult}</em></span><i style="width:${clamp(STUNT.t / 3.2, 0, 1) * 100}%"></i>`;
  el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
}
// vehicles: take-off and landing
Vehicle.prototype.takeoff = function () { this.air = { yaw: 0, pitch: 0, roll: 0, flipping: false }; this.pv = 0; this.rv = 0; };
Vehicle.prototype.land = function (imp) {
  const a = this.air, wrap = x => { x = (x + Math.PI) % TAU; if (x < 0) x += TAU; return x - Math.PI; };
  const np = wrap(this.pitch), nr = wrap(this.roll), bad = Math.abs(np) > 1.05 || Math.abs(nr) > 1.05;
  this.pitch = np; this.roll = nr; this.pv = this.rv = 0; a.flipping = false;
  if (this.driver !== G.player) return false;
  if (bad) {
    this.pitch = 0; this.roll = 0; this.vel.multiplyScalar(.3); this.wipeT = 1.2;
    sfx('crash', { pos: this.pos }); puff(this.pos, 16, 0xffffff, { sp: 5, up: 3 }); shake(.8); this.cargoHit(16, true);
    worldPop(this.pos.clone().add(V3(0, 3, 0)), 'WIPEOUT!', 'stunt', 1.3, 1); comboEnd(false);
    return false;
  }
  const flips = Math.floor((a.pitch + .7) / TAU), rolls = Math.floor((a.roll + .7) / TAU), spins = Math.floor((a.yaw + .6) / TAU);
  const word = n => n >= 3 ? 'TRIPLE ' : n === 2 ? 'DOUBLE ' : '';
  if (flips) { comboAdd(`${word(flips)}${a.pitch > 0 ? 'FRONT' : 'BACK'} FLIP`, 320 * flips); achieve('flip'); dailyProgress('flip', flips); }
  if (rolls) { comboAdd(`${word(rolls)}BARREL ROLL`, 300 * rolls); dailyProgress('flip', rolls); }
  if (spins) comboAdd(`${spins * 360}° SPIN`, 180 * spins);
  if (this.airT > .75) comboAdd(`AIR ${this.airT.toFixed(1)}s`, Math.round(this.airT * 90));
  if ((flips || rolls) && Math.abs(np) < .25 && Math.abs(nr) < .25) comboAdd('CLEAN LANDING', 120);
  a.pitch = a.roll = a.yaw = 0; this.airT = 0;
  return false;
};
// the playground: built before the town meshes are merged
function addPad(type, x, z, o = {}) {
  const y = o.y !== undefined ? o.y : groundAt(x, z, 30), p = Object.assign({ type, x, z, y, r: type === 'tramp' ? 2.4 : 2.6 }, o);
  PADS.push(p);
  if (type === 'tramp') {
    put('plain', torusGeo(2.3, .25), mtx(x, y + .55, z, 0, 1, 1, 1, Math.PI / 2), 0x3aa0ff);
    put('plain', cylGeo(18), mtx(x, y + .5, z, 0, 2.2, .06, 2.2), 0xff6fae);
    for (let i = 0; i < 4; i++) put('detail', BX, mtx(x + Math.cos(i * 1.57 + .78) * 2.1, y + .25, z + Math.sin(i * 1.57 + .78) * 2.1, 0, .15, .5, .15), 0x3d405b);
  } else if (type === 'boost') {
    put('road', FLAT, mtx(x, y + .09, z, p.yaw, 3.6, 1, 5), 0xff8a1f);
    for (let k = 0; k < 3; k++) put('road', coneGeo(3), mtx(x + Math.sin(p.yaw) * (k - 1) * 1.4, y + .1, z + Math.cos(p.yaw) * (k - 1) * 1.4, p.yaw, 1.2, .02, .8), 0xffd23f);
  }
}
function addRamp(x, z, axis, dir, len, hgt, col) {
  const y = terrainH(x, z), a0 = dir > 0 ? (axis === 'x' ? x : z) - len : (axis === 'x' ? x : z), a1 = a0 + len;
  addDeck(axis, axis === 'x' ? z : x, 2.6, a0, a1, dir > 0 ? y + .05 : y + hgt, dir > 0 ? y + hgt : y + .05, .8, 'wood');
  const ang = Math.atan2(hgt, len) * dir, m = (a0 + a1) / 2;
  if (axis === 'x') put('plain', rb(len + .4, .5, 5.2, .15), mtx(m, y + hgt / 2 - .1, z, 0, 1, 1, 1, 0, ang), col || 0xffd23f);
  else put('plain', rb(5.2, .5, len + .4, .15), mtx(x, y + hgt / 2 - .1, m, 0, 1, 1, 1, -ang), col || 0xffd23f);
  for (let k = 0; k < 3; k++) put('detail', BX, mtx(axis === 'x' ? m : x + (k - 1) * 1.6, y + hgt / 2 + .17, axis === 'x' ? z + (k - 1) * 1.6 : m, 0, axis === 'x' ? len * .8 : .3, .05, axis === 'x' ? .3 : len * .8, axis === 'z' ? -ang : 0, axis === 'x' ? ang : 0), 0xff6fae);
}
function buildPlayground() {
  // trampolines: by the depot, the playground, the beach, the construction site, Mansion Hill and downtown
  for (const [x, z] of [[-42, 6], [92, 118], [238, 22], [-168, 178], [-196, -146], [-104, -122], [160, 100]]) addPad('tramp', x, z);
  // boost pads on long straights and on the highway
  addPad('boost', 30 - 3, 110, { yaw: 0 }); addPad('boost', 205 - 3, -180, { yaw: 0 }); addPad('boost', -100, 150 + 3, { yaw: Math.PI / 2 });
  addPad('boost', -60, 253, { yaw: Math.PI / 2, y: 8 }); addPad('boost', 60, 247, { yaw: -Math.PI / 2, y: 8 }); addPad('boost', -150 + 3, -200, { yaw: Math.PI });
  // jump ramps: all off the roads (two in Sunny Park's south-east field, one on the beach, one by the Gearworks)
  addRamp(55, 170, 'x', 1, 9, 2.4); addRamp(240, -40, 'z', 1, 10, 2.8, 0x22c3b4); addRamp(-40, 236, 'x', -1, 10, 2.6); addRamp(55, 200, 'x', 1, 9, 2.4, 0xff6fae);
  // the beach cannon and the construction catapult
  const c = { type: 'cannon', x: 236, z: 96, y: terrainH(236, 96), r: 3, target: V3(110, groundAt(110, 53, 200, 300) + .6, 53), name: 'Beach Cannon' };
  PADS.push(c);
  put('plain', cylGeo(16), mtx(c.x, c.y + .6, c.z, 0, 2, 1.2, 2), 0x7b5cff); put('plain', cylGeo(16, .8), mtx(c.x - 1.2, c.y + 2.4, c.z - .4, 0, 1, 4.6, 1, 0, Math.PI / 3.2), 0x2b2d42);
  put('plain', torusGeo(1, .18), mtx(c.x - 2.5, c.y + 3.6, c.z - .9, 0, 1, 1, 1, Math.PI / 2, Math.PI / 3.2), 0xffd23f);
  for (const s of [-1, 1]) put('plain', cylGeo(14), mtx(c.x, c.y + .8, c.z + s * 1.5, 0, 1, .4, 1, Math.PI / 2), 0xffd23f);
  addBox(c.x - 1.8, c.x + 1.8, c.z - 1.8, c.z + 1.8, c.y - 1, c.y + 1.2, 'low');
  const k = { type: 'cannon', x: -205, z: 160, y: terrainH(-205, 160), r: 3, target: V3(-118, 14.2, 178), name: 'Catapult' };
  PADS.push(k);
  put('plain', rb(4, 1, 3, .2), mtx(k.x, k.y + .5, k.z), 0xb07a46); put('plain', rb(.6, 5, .6, .1), mtx(k.x, k.y + 2.6, k.z, 0, 1, 1, 1, .5), 0x8a5a3a); put('plain', cylGeo(10), mtx(k.x + 1.1, k.y + 4.6, k.z, 0, .9, .5, .9), 0x6b4a2e);
  addBox(k.x - 2, k.x + 2, k.z - 1.5, k.z + 1.5, k.y - 1, k.y + 1, 'low');
}
const padAt = (type, x, z, y, extra = 0) => PADS.find(p => p.type === type && Math.hypot(p.x - x, p.z - z) < p.r + extra && Math.abs(y - p.y) < 1.6);
// called every simulation step after the player and vehicles have moved
function stuntStep(dt) {
  const P = G.player; if (!P || !G.playing) return;
  if (STUNT.t > 0) { STUNT.t -= dt; if (STUNT.t <= 0) comboEnd(true); }
  if (P.state === 'walk') {
    const tp = padAt('tramp', P.pos.x, P.pos.z, P.pos.y);
    if (tp && P.grounded) { P.vel.y = 16; P.grounded = false; P.pos.y += .1; sfx('boing'); P.rig.squash = .5; comboAdd('BOING', 40); }
    const bp = padAt('boost', P.pos.x, P.pos.z, P.pos.y);
    if (bp && P.grounded && !P.boostT) { P.vel.x += Math.sin(bp.yaw) * 14; P.vel.z += Math.cos(bp.yaw) * 14; P.boostT = .8; sfx('whoosh'); }
    if (P.boostT) { P.boostT = Math.max(0, P.boostT - dt); }
  }
  const v = P.state === 'drive' ? P.vehicle : null;
  if (v && !v.def.fly) {
    // nitro: hold Shift (RUN on touch)
    const want = (IN.down('ShiftLeft') || IN.down('ShiftRight') || IN.touchSprint) && v.nitro > .02 && v.input.thr >= 0;
    v.nitroOn = want;
    if (want) { v.nitro = Math.max(0, v.nitro - dt * .32); const f = v.fwd(tmpV3); if (v.grounded) { const vF = v.vel.x * f.x + v.vel.z * f.z; if (vF < v.def.speed * 1.45) { v.vel.x += f.x * 16 * dt; v.vel.z += f.z * 16 * dt; } } if (Math.random() < .7) puff(tmpV.copy(v.pos).addScaledVector(f, -v.def.l / 2).add(tmpV2.set(0, .6, 0)), 1, pick([0xff8a1f, 0xffd23f, 0x7fd3ff]), { s: .35, up: .3, sp: .6, life: .5 }); }
    else v.nitro = Math.min(1, v.nitro + dt * .05);
    if (v.grounded) {
      const tp = padAt('tramp', v.pos.x, v.pos.z, v.pos.y, v.def.w / 2);
      if (tp) { v.vy = 15; v.grounded = false; v.airT = 0; v.takeoff(); sfx('boing'); comboAdd('MEGA BOUNCE', 120); }
      const bp = padAt('boost', v.pos.x, v.pos.z, v.pos.y, 1);
      if (bp && !v.padT) { v.vel.x += Math.sin(bp.yaw) * 16; v.vel.z += Math.cos(bp.yaw) * 16; v.nitro = 1; v.padT = 1; sfx('whoosh'); comboAdd('BOOST PAD', 60); }
    }
    if (v.padT) v.padT = Math.max(0, v.padT - dt);
    if (v.wipeT > 0) { v.wipeT -= dt; v.input.thr = 0; }
    // drifts and near misses
    const f = v.fwd(tmpV3), vR = Math.abs(v.vel.x * -f.z + v.vel.z * f.x);
    if (v.grounded && v.speed > 8 && vR > 3.5) STUNT.drift += dt;
    else if (STUNT.drift > 0) { if (STUNT.drift > 1) comboAdd(`DRIFT ${STUNT.drift.toFixed(1)}s`, Math.round(STUNT.drift * 70)); STUNT.drift = 0; }
    if (v.speed > 13) {
      const n = Math.min(LIFE.cars.length, G.quality.cars);
      for (let i = 0; i < n; i++) {
        const c = LIFE.cars[i], d = Math.hypot(c.x - v.pos.x, c.z - v.pos.z);
        if (d < v.def.w / 2 + 3.4 && d > v.def.w / 2 + 1.9 && Math.abs(c.y - v.pos.y) < 2 && !STUNT.nm.has(c.i)) { STUNT.nm.add(c.i); setTimeout(() => STUNT.nm.delete(c.i), 3000); comboAdd('NEAR MISS', 110); }
      }
    }
  }
  // human cannon flights
  if (P.launched && P.state === 'walk') { if (Math.random() < .6) puff(P.pos.clone().add(V3(0, 1, 0)), 1, pick(CONFETTI), { s: .3, up: .1, sp: .3, life: .6 }); }
}
function nearCannon() { const P = G.player; return PADS.find(p => p.type === 'cannon' && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 4 && Math.abs(P.pos.y - p.y) < 3); }
function fireCannon(c) {
  const P = G.player, g = PH.G * G.gravity, from = V3(c.x, c.y + 3.2, c.z), to = c.target;
  const dist = Math.hypot(to.x - from.x, to.z - from.z), t = clamp(dist / 34, 1.6, 4.5);
  P.pos.copy(from); P.vel.set((to.x - from.x) / t, (to.y - from.y + .5 * g * t * t) / t, (to.z - from.z) / t);
  P.grounded = false; P.launched = true; P.yaw = Math.atan2(P.vel.x, P.vel.z);
  sfx('crash'); sfx('whoosh'); shake(.7); puff(from, 18, [0xffffff, 0xdddddd, 0xffd23f], { sp: 5, up: 3 }); confetti(from, 24);
  comboAdd(c.type === 'cannon' && c.name === 'Catapult' ? 'CATAPULTED' : 'HUMAN CANNONBALL', 250); achieve('cannon');
}
// throwing: hold F to aim (arc preview), release to throw; a quick tap still drops or loads
const AIM = { mesh: null };
function aimUpdate(dt) {
  const P = G.player; if (!P.aiming) { if (AIM.mesh) AIM.mesh.visible = false; return; }
  if (!P.held) { P.aiming = false; return; }
  if (IN.down('KeyF')) {
    P.aimT += dt;
    if (P.aimT > .25) {
      if (!AIM.mesh) { AIM.mesh = new T.InstancedMesh(new T.IcosahedronGeometry(.09, 0), new T.MeshBasicMaterial({ color: 0xffd23f }), 26); AIM.mesh.frustumCulled = false; G.scene.add(AIM.mesh); }
      const v = throwVel(P), p0 = throwStart(P); P.yaw = dampAng(P.yaw, CAM.yaw, 12, dt);
      AIM.mesh.visible = true; let n = 0;
      for (let i = 1; i <= 26; i++) {
        const t = i * .07, x = p0.x + v.x * t, y = p0.y + v.y * t - .5 * PH.G * G.gravity * t * t, z = p0.z + v.z * t;
        if (y < groundAt(x, z, y + 1) - .2) break;
        tmpM.compose(tmpV.set(x, y, z), tmpQ.identity(), tmpV2.setScalar(1 - i / 40)); AIM.mesh.setMatrixAt(n++, tmpM);
      }
      AIM.mesh.count = n; AIM.mesh.instanceMatrix.needsUpdate = true;
    }
    return;
  }
  P.aiming = false; if (AIM.mesh) AIM.mesh.visible = false;
  if (P.aimT < .25) { if (P.tap === 'load') loadHeld(); else dropHeld(); return; }
  const p = P.held, v = throwVel(P), p0 = throwStart(P);
  P.held = null; pkgLoose(p, p0, v); p.thrown = true; p.hitT = .1;
  sfx('whoosh'); P.rig.squash = -.2; P.rig.wave = .3;
  if (NET.active) NET.release(p);
}
const throwStart = P => V3(P.pos.x + Math.sin(P.yaw) * .6, P.pos.y + 1.8, P.pos.z + Math.cos(P.yaw) * .6);
function throwVel(P) {
  const pow = 7 + clamp(P.aimT - .25, 0, 1.1) * 9 / 1.1, f = Math.sin(CAM.yaw), c = Math.cos(CAM.yaw), up2 = 4.5 + clamp(-CAM.pitch + .5, -.3, 1) * 4;
  const heavy = PKG[P.held.type].mass > 20 ? .55 : 1;
  return V3(f * pow * heavy, up2 * heavy, c * pow * heavy);
}
// emotes (1 wave, 2 dance, 3 flop) and per-vehicle horns; both are shared with an online room
function emote(e) {
  const P = G.player; if (P.state !== 'walk') return;
  if (e === 1) { P.rig.wave = 1.8; sfx('pop'); }
  if (e === 2) { P.rig.dance = 3; sfx('cheer', { v: .4 }); }
  if (e === 3) { knockPlayer(V3(Math.sin(P.yaw) * 2.5, 3.5, Math.cos(P.yaw) * 2.5), 'flop'); return; }
  if (NET.active) NET.send({ t: 'emote', e });
}
function emoteUpdate() { if (gunOut()) return; for (const [k, e] of [['Digit1', 1], ['Digit2', 2], ['Digit3', 3]]) if (IN.pressed(k)) emote(e); }
const HORNS = { van: 1, bike: 2.4, scooter: 1.7, cart: 1.4, pickup: .85, truck: .6, sports: 1.25, monster: .5 };
function honk(v) {
  if (v.def.id === 'bike') { sfx('pop', { p: 2 }); sfx('pop', { p: 2.4 }); } else if (v.def.id === 'cart') { sfx('squeak'); sfx('honk', { p: 1.4, v: .6 }); } else sfx('honk', { p: HORNS[v.def.id] || 1 });
  if (NET.active) NET.send({ t: 'emote', e: 4 });
  detHonk();
  for (const p of LIFE.peds) if (!p.rag && Math.hypot(p.x - v.pos.x, p.z - v.pos.z) < 9) p.dodge = .6;
}
const dailyProgress = (k, n) => { if (typeof DAILY !== 'undefined') DAILY.prog(k, n); };
