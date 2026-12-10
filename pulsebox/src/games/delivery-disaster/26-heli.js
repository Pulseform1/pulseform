// Helicopters. Buy the SkyHopper in the Garage and fly it: W/S tilt forward and back, A/D turn, Space climbs, Shift drops.
// At four stars police helicopters join the chase (two at five): they circle overhead with a spotlight and fire bursts at you.
// Shoot them down or hit them with explosives: they spin out trailing smoke and fire, then blow up when they hit the ground.
const HELI = { cops: [], pool: [] };
const COPHELI = { id: 'heli', name: 'Police Helicopter', w: 2.4, l: 6.4, h: 2.8, seat: [-.38, .95, .95], police: 1 };

// the model: called from vehicleModel's switch with its helpers, so paint jobs work like every other ride
function heliBuild(k) {
  const { add, body, paint, trim, dark, chrome, lightM, tailM, slots, police } = k, glass = GLASS();
  add(sphereGeo(18), paint, 0, 1.55, .3, 1.12, 1.02, 1.8);
  add(sphereGeo(18), trim, 0, 1.18, .3, 1.15, .42, 1.72);
  add(sphereGeo(16), glass, 0, 1.78, 1.12, .96, .78, 1.02);
  add(sphereGeo(12), glass, 0, 1.5, 1.78, .55, .4, .3);
  for (const s of [-1, 1]) add(roundedBox(.06, .62, .9, .05, 1), glass, s * 1.08, 1.75, .1);
  add(cylGeo(12, .55), paint, 0, 1.78, -2.55, .32, 3.4, .32, -Math.PI / 2);
  add(roundedBox(.14, 1.2, .8, .06, 1), trim, 0, 2.3, -4.15, 1, 1, 1, -.35);
  add(roundedBox(1.5, .08, .42, .04, 1), trim, 0, 1.82, -3.75);
  add(roundedBox(1.1, .4, 1.2, .18, 1), paint, 0, 2.5, -.2);
  add(cylGeo(10), dark, 0, 2.8, .3, .1, .5, .1);
  add(sphereGeo(10), chrome, 0, 3.08, .3, .2, .14, .2);
  for (const s of [-1, 1]) {
    add(cylGeo(8), dark, s * .92, .1, .25, .07, 3.4, .07, Math.PI / 2);
    add(sphereGeo(6), dark, s * .92, .14, 1.95, .08, .08, .14);
    for (const z of [-.55, 1.05]) add(BX, dark, s * .8, .6, z, .07, 1.05, .09, 0, 0, s * .22);
    add(sphereGeo(6), s < 0 ? tailM : vm(0x2ee86a, { emissive: 0x0c7a2a }), s * 1.12, 1.4, .1, .06, .06, .06);
  }
  add(sphereGeo(8), lightM, 0, 1.0, 1.75, .14, .1, .14);
  const rotor = new T.Group(); rotor.position.set(0, 3.12, .3); body.add(rotor);
  for (let i = 0; i < 4; i++) add(roundedBox(3.7, .05, .26, .03, 1), dark, Math.cos(i * Math.PI / 2) * 1.9, 0, -Math.sin(i * Math.PI / 2) * 1.9, 1, 1, 1, 0, i * Math.PI / 2, 0, rotor);
  const disc = new T.Mesh(new T.CircleGeometry(3.8, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x222233, transparent: true, opacity: 0, depthWrite: false }));
  disc.position.set(0, 3.12, .3); body.add(disc);
  const tail = new T.Group(); tail.position.set(.2, 2.35, -4.2); body.add(tail);
  for (let i = 0; i < 2; i++) add(roundedBox(.04, 1.1, .14, .02, 1), dark, 0, 0, 0, 1, 1, 1, i * Math.PI / 2, 0, 0, tail);
  if (police) {
    add(roundedBox(.06, .32, 2.2, .03, 1), vm(0x1d2347), 1.11, 1.55, .1); add(roundedBox(.06, .32, 2.2, .03, 1), vm(0x1d2347), -1.11, 1.55, .1);
    body.userData.lbR = add(sphereGeo(8), vm(0xff2a3a, { emissive: 0xff1020 }), -.3, .78, .2, .14, .1, .14);
    body.userData.lbB = add(sphereGeo(8), vm(0x2a6bff, { emissive: 0x1040ff }), .3, .78, .2, .14, .1, .14);
    add(cylGeo(10), chrome, 0, .78, 1.2, .2, .3, .2);
  }
  body.userData.rotor = rotor; body.userData.tail = tail; body.userData.disc = disc;
  slots.push(V3(.42, 1.25, -.35), V3(-.42, 1.25, -.35), V3(0, 1.25, -.9));
}
function heliSpin(mdl, rpm, dt) {
  const u = mdl.body.userData; if (!u.rotor) return;
  u.rotor.rotation.y += rpm * 32 * dt; u.tail.rotation.x += rpm * 45 * dt;
  u.disc.material.opacity = rpm > .55 ? .16 * rpm : 0;
  u.rotor.children.forEach(b => { b.visible = rpm < .85 || Math.random() < .5; });
}

// ---------- flying your own helicopter ----------
function heliFly(v, dt) {
  const d = v.def, inp = v.input, pilot = !!v.driver;
  v.rpm = damp(v.rpm || 0, pilot ? 1 : 0, pilot ? 1.6 : .5, dt);
  const ground = groundAt(v.pos.x, v.pos.z, v.pos.y + 1.5, 1.5), alt = v.pos.y - ground, power = clamp((v.rpm - .45) / .45, 0, 1);
  const lift = pilot ? inp.lift || 0 : 0;
  // climb and drop: the rotor needs to spin up before it can lift off; with nobody at the controls it sinks gently
  const vyT = power > 0 ? (lift > 0 ? 10 * lift : lift < 0 ? 9 * lift : alt > .3 ? Math.sin(G.clock * 1.7) * .25 : 0) * power : -4;
  v.vy = damp(v.vy, vyT, 2.2, dt);
  const air = alt > .4 || v.vy > .5;
  // turn with A/D (works in a hover), tilt forward and back with W/S
  v.steer = damp(v.steer, inp.steer, 5, dt);
  if (air) v.yaw -= v.steer * 1.7 * dt;
  const f = v.fwd(tmpV), top = d.speed * (G.eventId === 'boost' ? 1.3 : 1);
  const want = air ? inp.thr * (inp.thr > 0 ? top : top * .35) * power : 0;
  const tx = f.x * want, tz = f.z * want;
  v.vel.x = damp(v.vel.x, tx, air ? 1.1 : 6, dt); v.vel.z = damp(v.vel.z, tz, air ? 1.1 : 6, dt);
  v.pos.x += v.vel.x * dt; v.pos.z += v.vel.z * dt; v.pos.y += v.vy * dt;
  if (v.pos.y > 150) { v.pos.y = 150; v.vy = Math.min(0, v.vy); }
  // buildings: bounce off walls, land on roofs
  const c = collideCircle(v.pos.x, v.pos.z, 1.7, v.pos.y + .2, d.h - .4);
  if (c.hit) {
    v.pos.x = c.x; v.pos.z = c.z;
    const imp = -(v.vel.x * c.nx + v.vel.z * c.nz);
    if (imp > 0) { v.vel.x += c.nx * imp * 1.4; v.vel.z += c.nz * imp * 1.4; }
    if (imp > 6) v.crash(imp);
  }
  const g2 = groundAt(v.pos.x, v.pos.z, v.pos.y + 1.5, 1.5);
  if (v.pos.y <= g2) {
    if (v.vy < -11) v.crash(-v.vy);
    v.pos.y = g2; v.vy = Math.max(0, v.vy); v.grounded = true;
  } else v.grounded = v.pos.y - g2 < .05;
  // nose dips when you speed up, banks into turns
  const fv = v.vel.x * f.x + v.vel.z * f.z;
  v.pitch = damp(v.pitch, air ? clamp((want - fv) * .02 + fv * .006, -.35, .4) : 0, 3, dt);
  v.roll = damp(v.roll, air ? v.steer * (.12 + Math.abs(fv) * .008) : 0, 3, dt);
  v.yawVel = 0; v.sy = v.sp = v.sr = 0; v.airT = 0;
  if (v.pos.y < W.water - .3 && isWater(v.pos.x, v.pos.z, v.pos.y)) { sfx('splash', { pos: v.pos }); v.resetToRoad(); }
  if (v.pos.y < -30) v.resetToRoad();
  heliSpin(v.mdl, v.rpm, dt);
  if (pilot && v.rpm > .2 && (v.chopT = (v.chopT || 0) - dt) < 0) { v.chopT = .11 / v.rpm; sfx('chop', { v: .35 * v.rpm, p: .8 + power * .3 }); }
  if (power > .5 && alt < 6 && Math.random() < dt * 14 * power) puff(V3(v.pos.x + rand(-3, 3), ground + .2, v.pos.z + rand(-3, 3)), 1, 0xe8dcc0, { sp: 5, up: .5, life: .6 });
  if (v.cargo.length) v.cargoTick(dt);
}

// ---------- police helicopters ----------
function heliCop() {
  const h = HELI.pool.pop() || { mdl: vehicleModel(COPHELI, null), pos: V3(), vel: V3(), spot: null };
  if (!h.spot) {
    h.spot = new T.Mesh(new T.ConeGeometry(3.2, 1, 18, 1, true).translate(0, -.5, 0).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: .13, depthWrite: false, side: T.DoubleSide }));
    h.pool = new T.Mesh(new T.CircleGeometry(3.4, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xfff6c8, transparent: true, opacity: .3, depthWrite: false }));
  }
  unCharMesh(h.mdl.group);
  Object.assign(h, { hp: 520, down: null, burn: 0, yaw: 0, pitch: 0, roll: 0, ang: Math.random() * TAU, gunT: rand(2, 4), burst: 0, shotT: 0, leaveT: 0, flash: 0, dark: false });
  G.scene.add(h.mdl.group, h.spot, h.pool); HELI.cops.push(h); return h;
}
function heliFree(h) { G.scene.remove(h.mdl.group, h.spot, h.pool); HELI.cops.splice(HELI.cops.indexOf(h), 1); HELI.pool.push(h); }
function heliReset() { while (HELI.cops.length) heliFree(HELI.cops[0]); HELI.inT = null; }
function heliStep(dt) {
  if (!polOn()) { if (HELI.cops.length) heliReset(); return; }
  const P = G.player; if (!P) return;
  const pv = P.state === 'drive' ? G.myVehicle : null, tgt = pv ? pv.pos : P.pos;
  const want = POL.bustedT > 0 ? 0 : POL.stars >= 5 ? 2 : POL.stars >= 4 ? 1 : 0;
  // one comes a couple of seconds after you reach the wanted level (a countdown, not a dice roll each frame: on a slow
  // phone the old random chance could leave you waiting much longer than it should)
  const short = HELI.cops.filter(h => !h.down && !h.leaving).length < want;
  if (!short) HELI.inT = null; else if (HELI.inT == null) HELI.inT = rand(1.5, 2.5);
  if (short && (HELI.inT -= dt) <= 0) {
    HELI.inT = null;
    const h = heliCop(), a = Math.random() * TAU;
    h.pos.set(tgt.x + Math.sin(a) * 140, Math.max(tgt.y, 0) + 45, tgt.z + Math.cos(a) * 140); h.vel.set(0, 0, 0); h.yaw = a + Math.PI;
    toast('Police helicopter incoming!', 'bad', '🚁');
  }
  let flying = 0;
  for (const h of HELI.cops.slice()) { heliCopStep(h, dt, tgt, pv); if (!h.down) flying++; }
  if (flying && (HELI.chopT = (HELI.chopT || 0) - dt) < 0) { HELI.chopT = .5; sfx('chop', { pos: HELI.cops[0].pos, v: .6 }); }
}
function heliCopStep(h, dt, tgt, pv) {
  const g = h.mdl.group;
  if (h.down) { heliFall(h, dt); return; }
  h.leaving = POL.stars < 4 || POL.bustedT > 0;
  const gy = groundAt(tgt.x, tgt.z, tgt.y + 2);
  let tx, ty, tz;
  if (h.leaving) { const a = Math.atan2(h.pos.x - tgt.x, h.pos.z - tgt.z); tx = h.pos.x + Math.sin(a) * 50; tz = h.pos.z + Math.cos(a) * 50; ty = h.pos.y + 10; }
  else { h.ang += dt * .3; tx = tgt.x + Math.sin(h.ang) * 24; tz = tgt.z + Math.cos(h.ang) * 24; ty = Math.max(gy, tgt.y) + 22; }
  const dx = tx - h.pos.x, dz = tz - h.pos.z, dd = Math.hypot(dx, dz), sp = Math.min(30, dd * .9);
  h.vel.x = damp(h.vel.x, dx / (dd || 1) * sp, 1.2, dt); h.vel.z = damp(h.vel.z, dz / (dd || 1) * sp, 1.2, dt); h.vel.y = damp(h.vel.y, clamp(ty - h.pos.y, -8, 8), 1.5, dt);
  h.pos.addScaledVector(h.vel, dt);
  const floor = groundAt(h.pos.x, h.pos.z, h.pos.y + 2) + 12; if (h.pos.y < floor) h.pos.y = damp(h.pos.y, floor, 4, dt);
  const far = Math.hypot(h.pos.x - tgt.x, h.pos.z - tgt.z);
  if (h.leaving && far > 190) { heliFree(h); return; }
  // face you, lean into the flight direction
  h.yaw = dampAng(h.yaw, Math.atan2(tgt.x - h.pos.x, tgt.z - h.pos.z), 2, dt);
  const fx = Math.sin(h.yaw), fz = Math.cos(h.yaw);
  h.pitch = damp(h.pitch, clamp((h.vel.x * fx + h.vel.z * fz) * .015, -.3, .3), 3, dt);
  h.roll = damp(h.roll, clamp((h.vel.x * -fz + h.vel.z * fx) * -.015, -.3, .3), 3, dt);
  g.position.copy(h.pos); tmpE.set(h.pitch, h.yaw, h.roll, 'YXZ'); g.quaternion.setFromEuler(tmpE);
  heliSpin(h.mdl, 1, dt);
  h.flash += dt * 6; const ud = h.mdl.body.userData; ud.lbR.visible = Math.sin(h.flash) > 0; ud.lbB.visible = !ud.lbR.visible;
  // the spotlight follows you
  const sx = h.pos.x, sy = h.pos.y + .8, sz = h.pos.z + 0;
  const see = !h.leaving && far < 90;
  h.spot.visible = h.pool.visible = see;
  if (see) {
    h.spot.position.set(sx, sy, sz); h.spot.lookAt(tgt.x, tgt.y + .5, tgt.z); h.spot.scale.set(1, 1, Math.hypot(tgt.x - sx, tgt.y + .5 - sy, tgt.z - sz));
    h.pool.position.set(tgt.x, groundAt(tgt.x, tgt.z, tgt.y + 2) + .06, tgt.z);
  }
  // shooting: short bursts when it has a clear shot
  if (see && !h.leaving) {
    if (h.burst > 0) {
      if ((h.shotT -= dt) < 0) { h.shotT = .13; h.burst--; heliShoot(h, tgt, pv); }
    } else if ((h.gunT -= dt) < 0) {
      h.gunT = rand(2.6, 4.2);
      if (far < 70 && rayFrac(sx, h.pos.y - .2, sz, tgt.x, tgt.y + 1, tgt.z) > .97) h.burst = 6;
    }
  }
}
const _hA = V3(), _hB = V3();
function heliShoot(h, tgt, pv) {
  _hA.set(h.pos.x + Math.sin(h.yaw) * 1.6, h.pos.y + .6, h.pos.z + Math.cos(h.yaw) * 1.6);
  const hit = Math.random() < (pv ? .3 : .22);
  _hB.set(tgt.x + (hit ? rand(-.3, .3) : rand(-3, 3)), tgt.y + (hit ? 1 : rand(-.5, .5)), tgt.z + (hit ? rand(-.3, .3) : rand(-3, 3)));
  tracer(_hA, _hB, 0xffb347); sfx('shot', { pos: _hA, p: 1.2, v: .5 });
  puff(_hB, 1, 0xc8c2b4, { sp: .6, up: .6, life: .35 });
  if (!hit) return;
  const P = G.player;
  if (pv) { pv.crash(5); }
  else if (P.state === 'walk') { const dx = tgt.x - h.pos.x, dz = tgt.z - h.pos.z, dd = Math.hypot(dx, dz) || 1; knockPlayer(V3(dx / dd * 4, 3, dz / dd * 4), 'shot'); if (bloodOn()) bleed(V3(tgt.x, tgt.y + 1, tgt.z), V3(dx / dd, 0, dz / dd), 4); }
}
// your bullets and blasts
function heliDamage(h, n, dir) {
  if (h.down) return;
  h.hp -= n; spawnFX(FX.puff, { x: h.pos.x, y: h.pos.y + 1.5, z: h.pos.z, vx: rand(-2, 2), vy: rand(1, 3), vz: rand(-2, 2), life: .25, s: .14, g: -10, col: 0xffd23f });
  sfx('impact', { pos: h.pos, p: rand(1.6, 2.1), v: .5 });
  addHeat(.4, 'You shot at the police', null);
  if (h.hp <= 0) heliDown(h, dir);
}
function heliDown(h, dir) {
  // a replacement helicopter takes a while to scramble
  h.down = { t: 0, spin: rand(2.5, 4) * (Math.random() < .5 ? -1 : 1), vy: 2, fire: 0 };
  HELI.inT = rand(20, 30);
  if (dir) { h.vel.x += dir.x * 6; h.vel.z += dir.z * 6; }
  h.spot.visible = h.pool.visible = false;
  sfx('crash', { pos: h.pos }); shake(.2);
  toast('You shot down a police helicopter!', 'bad', '🚁'); addHeat(5, 'You downed a police helicopter', null);
  S.st.helis = (S.st.helis || 0) + 1; achieve('kaboom');
}
function heliBlast(at, r) {
  for (const h of HELI.cops) { if (h.down) continue; const d = Math.hypot(h.pos.x - at.x, h.pos.y + 1.5 - at.y, h.pos.z - at.z); if (d < r + 3.5) heliDamage(h, 260 + 340 * (1 - d / (r + 3.5)), V3(h.pos.x - at.x, 0, h.pos.z - at.z).normalize()); }
}
// spinning down in smoke and flames, then a big explosion and a burning wreck
function heliFall(h, dt) {
  const w = h.down, g = h.mdl.group; w.t += dt;
  if (!w.landed) {
    w.vy -= PH.G * .7 * dt; h.pos.x += h.vel.x * dt; h.pos.z += h.vel.z * dt; h.pos.y += w.vy * dt;
    h.vel.multiplyScalar(Math.exp(-.4 * dt)); w.spin *= 1 + dt * .6; h.yaw += w.spin * dt; h.roll = damp(h.roll, .5 * Math.sign(w.spin), 1, dt); h.pitch = damp(h.pitch, .3, 1, dt);
    heliSpin(h.mdl, Math.max(.3, 1 - w.t * .3), dt);
    if (Math.random() < dt * 30) puff(V3(h.pos.x, h.pos.y + 1.6, h.pos.z), 1, pick([0x333333, 0x555555, 0x444444]), { up: 2, life: 1.6, s: 1.4 });
    if (Math.random() < dt * 24) puff(V3(h.pos.x + rand(-.6, .6), h.pos.y + 1.4, h.pos.z + rand(-.6, .6)), 1, pick([0xff8a1f, 0xffd23f, 0xff5a1f]), { up: 1.5, life: .5 });
    const gy = groundAt(h.pos.x, h.pos.z, h.pos.y + 3), c = collideCircle(h.pos.x, h.pos.z, 1.6, h.pos.y + .3, 2);
    if (h.pos.y <= gy || c.hit || w.t > 12) {
      if (c.hit) h.pos.y = Math.max(gy, h.pos.y); else h.pos.y = gy;
      w.landed = true; w.t = 0; h.vel.set(0, 0, 0); h.roll = 1.25 * Math.sign(w.spin || 1); h.pitch = .15;
      if (!h.dark) { h.dark = true; charMesh(g); }
      explodeAt(V3(h.pos.x, h.pos.y + 1, h.pos.z), 7, 'heli');
      for (let i = 0; i < 14; i++) puff(V3(h.pos.x + rand(-2, 2), h.pos.y + 1, h.pos.z + rand(-2, 2)), 1, pick([0xff8a1f, 0xffd23f, 0xff3a1f]), { up: 4, life: 1, s: 2 });
    }
  } else {
    // burning wreck
    if (Math.random() < dt * 26) puff(V3(h.pos.x + rand(-1.6, 1.6), h.pos.y + rand(.6, 1.6), h.pos.z + rand(-1.6, 1.6)), 1, pick([0xff8a1f, 0xffd23f, 0xff5a1f]), { up: 2.4, life: .7, s: 1.4 });
    if (Math.random() < dt * 10) puff(V3(h.pos.x, h.pos.y + 2.4, h.pos.z), 1, pick([0x2b2b2b, 0x444444]), { up: 3, life: 2.2, s: 2 });
    if (w.t > 14) { heliFree(h); return; }
  }
  g.position.copy(h.pos); tmpE.set(h.pitch, h.yaw, h.roll, 'YXZ'); g.quaternion.setFromEuler(tmpE);
}
// burnt-out look: swap every part to a sooty material (cloning the shaded materials isn't safe), and back again
let SOOT = null;
function charMesh(g) { SOOT = SOOT || M({ color: 0x2a2826, rough: 1 }); g.traverse(o => { if (o.isMesh && o.material && !o.material.transparent && o.userData.m0 === undefined) { o.userData.m0 = o.material; o.material = SOOT; } }); }
function unCharMesh(g) { g.traverse(o => { if (o.isMesh && o.userData.m0 !== undefined) { o.material = o.userData.m0; delete o.userData.m0; } }); }
// ray vs sphere around the cabin (for bullets)
function rayHeli(o, d, h) {
  const cx = h.pos.x - o.x, cy = h.pos.y + 1.6 - o.y, cz = h.pos.z - o.z, b = cx * d.x + cy * d.y + cz * d.z, c = cx * cx + cy * cy + cz * cz - 2.3 * 2.3, disc = b * b - c;
  if (disc < 0) return Infinity; const t = b - Math.sqrt(disc); return t > 0 ? t : Infinity;
}
