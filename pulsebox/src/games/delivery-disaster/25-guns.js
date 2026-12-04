// Weapons: the Ka-Blam Arms gun shop (20 guns), shooting (left click), punching (right click), blood, explosions that
// blow up cars, and people who are hurt or killed being replaced by someone new. Q switches weapon. Police hate all of it.
const BLOOD = [0x9e0b0f, 0xc0151d, 0x7a0a0e, 0xb0141a];
const WP = { ads: 0, cd: 0, mag: {}, reload: 0, spin: 0, punchT: 0, punchCd: 0, model: null, modelId: '', flashT: 0, kick: 0, shots: [], pools: [], tracers: [], flash: null, poolGeo: null };
W.gunshop = { x: 48.5, z: 31 };
const bloodOn = () => S.set.blood !== 0;
const gunOut = () => { const P = G.player; return !!(S.gun && GUN[S.gun] && P && P.state === 'walk' && !P.held && !PHOTO.on); };

// ---------- the shop building, across the road from the depot ----------
function buildGunShop() {
  const x0 = 52, x1 = 66, z0 = 24, z1 = 38, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, fx = x0 - .2, W_ = -Math.PI / 2;
  // clear the trees off the lot and the forecourt (their trunks stop blocking too)
  const clear = (x, z) => x > 37 && x < 72 && z > 15 && z < 47;
  W.trees = W.trees.filter(t => !clear(t.x, t.z));
  for (const b of W.boxes) if (b.kind === 'tree' && clear((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)) { b.y0 = -60; b.y1 = -59; }
  // forecourt: paving, kerb, bollards, planters, benches and lamps
  put('plain', BX, mtx(45, .04, cz, 0, 14, .1, 20), 0xcfc8ba);
  for (let z = z0 - 2.5; z <= z1 + 2.5; z += 2) put('detail', BX, mtx(45, .07, z, 0, 13.8, .02, .06), 0xb3ab9c);
  put('plain', BX, mtx(38.1, .12, cz, 0, .3, .24, 20), 0xe9e4da);
  for (const z of [z0 + 1, z0 + 4, z1 - 4, z1 - 1]) { put('detail', cylGeo(10), mtx(39.2, .5, z, 0, .32, 1, .32), 0xffd23f); put('detail', BX, mtx(39.2, .75, z, 0, .34, .14, .34), 0x2b2d42); addBox(39, 39.4, z - .2, z + .2, -1, 1, 'pole'); }
  for (const z of [z0 - .4, z1 + .4]) {
    put('detail', rb(2.2, .9, 2.2, .2), mtx(49, .45, z), 0x8a8f9a);
    put('detail', sphereGeo(10), mtx(49, 1.4, z, 0, 1.1, .9, 1.1), 0x4f9d3a); put('detail', sphereGeo(8), mtx(48.6, 1.9, z + .3, 0, .6, .5, .6), 0x5fb04a);
    addBox(47.9, 50.1, z - 1.1, z + 1.1, -1, 1.6, 'low');
  }
  bench(44, z0 - 1, Math.PI / 2); bench(44, z1 + 1, Math.PI / 2);
  lamp(40.5, z0 - 2); lamp(40.5, z1 + 2);
  // the building: stone plinth, burgundy walls, dark corner posts, a navy cornice with a gold stripe
  put('plain', rb(x1 - x0 + .5, 1.2, z1 - z0 + .5, .15), mtx(cx, .6, cz), 0x6b6f7a);
  put('plain', rb(x1 - x0, 6.6, z1 - z0, .3), mtx(cx, 3.3, cz), 0xb5404f);
  for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) put('plain', BX, mtx(x, 3.5, z, 0, .9, 7, .9), 0x4a4e6a);
  put('plain', rb(x1 - x0 + 1, .8, z1 - z0 + 1, .15), mtx(cx, 7, cz), 0x1d2347);
  put('detail', BX, mtx(cx, 6.5, cz, 0, x1 - x0 + 1.05, .2, z1 - z0 + 1.05), 0xffd23f);
  put('plain', BX, mtx(cx, 6.6, cz, 0, x1 - x0 - .6, .2, z1 - z0 - .6), 0x3d405b);
  // brick courses on the side walls
  for (let y = 1.6; y < 6.2; y += .55) for (const z of [z0 - .04, z1 + .04]) put('detail', BX, mtx(cx, y, z, 0, x1 - x0 - .9, .05, .04), 0x93303d);
  // the shop front (west): dark frame, two big lit display windows with guns on show, a glass door with a gold handle
  put('plain', BX, mtx(fx + .05, 2.6, cz, 0, .3, 3.6, 12), 0x2b2d42);
  for (const dz of [-3.5, 3.5]) {
    put('sign', signSlot(' ', '#ffe7a3', '#ffe7a3'), mtx(fx - .14, 2.55, cz + dz, W_, 3.4, 2.6, 1));
    put('detail', BX, mtx(fx - .2, 1.2, cz + dz, 0, .12, .16, 3.6), 0x2b2d42);
    put('detail', BX, mtx(fx - .2, 3.9, cz + dz, 0, .12, .16, 3.6), 0x2b2d42);
    put('detail', BX, mtx(fx - .2, 2.55, cz + dz, 0, .1, 2.7, .1), 0x2b2d42);
    // guns hung in the window: a rifle and a pistol on each side
    put('detail', BX, mtx(fx - .25, 3.05, cz + dz - .8, 0, .06, .16, 1.3), 0x2b2d42); put('detail', BX, mtx(fx - .25, 2.9, cz + dz - .35, 0, .06, .3, .1), 0x2b2d42); put('detail', BX, mtx(fx - .25, 3, cz + dz - 1.45, 0, .06, .22, .3), 0x8a5a3a);
    put('detail', BX, mtx(fx - .25, 2.1, cz + dz + .8, 0, .06, .14, .6), 0x2b2d42); put('detail', BX, mtx(fx - .25, 1.88, cz + dz + .62, 0, .06, .32, .14, 0, .25), 0x2b2d42);
  }
  put('plain', BX, mtx(fx - .05, 1.6, cz, 0, .1, 3.2, 2.4), 0x2b2d42);
  put('detail', BX, mtx(fx - .14, 1.75, cz, 0, .06, 2.7, 1.9), 0x9fc3e8);
  put('detail', BX, mtx(fx - .22, 1.6, cz + .65, 0, .1, .7, .1), 0xffd23f);
  // red and white striped awning over the whole front
  for (let i = 0; i < 12; i++) put('plain', BX, mtx(fx - 1.05, 4.55, cz - 6 + (i + .5), 0, 2.1, .14, 1.02, 0, .3), i % 2 ? 0xffffff : 0xe0464e);
  put('detail', BX, mtx(fx - 2.05, 4.2, cz, 0, .08, .45, 12), 0xe0464e);
  // the big sign, an OPEN sign and a giant gold revolver on the roof
  put('plain', rb(.4, 1.9, 10.2, .12), mtx(fx + .1, 5.55, cz), 0x1d2347);
  put('sign', signSlot('KA-BLAM ARMS', '#1d2347', '#ffd23f'), mtx(fx - .3, 5.55, cz, W_, 9.6, 1.7, 1));
  put('sign', signSlot('OPEN', '#2b2d42', '#ff5a6e'), mtx(fx - .2, 3.5, cz + 1.6, W_, .9, .32, 1));
  { const gx = cx - 1, gy = 8.6, gold = 0xffd23f, dk = 0x2b2d42;
    put('plain', BX, mtx(gx, gy + .55, cz - 1.6, 0, .7, .7, 6.4), gold);
    put('plain', cylGeo(14), mtx(gx, gy + .2, cz + 1.4, 0, 1.6, .9, 1.6, Math.PI / 2), gold);
    put('detail', cylGeo(10), mtx(gx, gy + .55, cz - 4.8, 0, .35, .35, .35, Math.PI / 2), dk);
    put('plain', BX, mtx(gx, gy + .1, cz + 2.6, 0, .75, 1, 1.6), gold);
    put('plain', rb(.7, 3, 1.3, .3), mtx(gx, gy - 1.2, cz + 3.6, 0, 1, 1, 1, -.35), 0x8a5a3a);
    put('detail', BX, mtx(gx, gy - .6, cz + 2.2, 0, .3, .9, .12), dk);
    put('detail', BX, mtx(gx, gy + 1.05, cz + 3.2, 0, .3, .5, .3, .5), dk);
    for (const z of [cz - 3, cz + 3]) put('detail', BX, mtx(gx, 7.9, z, 0, .25, 1.2, .25), dk);
  }
  // shooting-range targets painted on the north wall
  for (const [x, y] of [[cx - 3.5, 3.4], [cx + 3.5, 3.4]]) for (const [r, c] of [[1.3, 0xffffff], [1, 0xe0464e], [.66, 0xffffff], [.33, 0xe0464e]]) put('detail', cylGeo(18), mtx(x, y, z0 - .06 - r * .01, 0, r * 2, .04 + (1.3 - r) * .05, r * 2, Math.PI / 2), c);
  put('plain', rb(3.2, .12, 3.2, .05), mtx(W.gunshop.x, .12, W.gunshop.z), 0xe0464e);
  addBox(x0, x1, z0, z1, -1, 7.4);
}

// ---------- gun models ----------
function gunModel(g) {
  const grp = new T.Group(), dark = M({ color: 0x2b2d42, rough: .35, metal: .4 }), acc = M({ color: g.col, rough: .4 }), L = g.len;
  const box = (w, h, d, x, y, z, m) => { const o = new T.Mesh(BX, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = true; grp.add(o); return o; };
  const cyl = (r, len, x, y, z, m) => { const o = new T.Mesh(cylGeo(10), m); o.scale.set(r * 2, len, r * 2); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); grp.add(o); return o; };
  let muzzle = L * .85;
  if (g.id === 'rpg') {
    cyl(.075, L, 0, .12, L * .3, acc); const head = new T.Mesh(new T.ConeGeometry(.11, .3, 10), M({ color: 0x6b705c })); head.rotation.x = Math.PI / 2; head.position.set(0, .12, L * .8 + .14); grp.add(head);
    box(.05, .16, .06, 0, -.02, 0, dark); box(.05, .14, .06, 0, -.01, L * .35, dark); muzzle = L * .8 + .3;
  } else if (g.spin) {
    box(.16, .16, .35, 0, .08, .05, acc); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; cyl(.022, L * .8, Math.cos(a) * .06, .1 + Math.sin(a) * .06, L * .5, dark); }
    box(.04, .16, .05, 0, -.04, -.02, dark);
  } else {
    const long = L > .6;
    box(.08, .12, L * .6, 0, .07, L * .2, acc);
    cyl(g.proj ? .05 : g.pel ? .032 : .022, L * .45, 0, .09, L * .6, dark);
    if (g.id === 'double') cyl(.032, L * .45, .065, .09, L * .6, dark);
    box(.06, .16, .07, 0, -.04, -.02, dark);
    if (long) box(.07, .12, .3, 0, .04, -.2, acc);
    if (g.mag > 6 && !g.pel && !g.proj) box(.05, g.mag >= 100 ? .16 : .14, .08, 0, -.04, L * .25, dark);
    if (g.scope) cyl(.035, .3, 0, .19, L * .25, dark);
  }
  const m = new T.Object3D(); m.position.set(0, .1, muzzle); grp.add(m); grp.userData.muzzle = m;
  return grp;
}
function syncGunModel() {
  const P = G.player; if (!P) return;
  const want = gunOut() ? S.gun : '';
  if (want === WP.modelId) return;
  WP.reload = 0; WP.spin = 0;
  if (WP.model) { WP.model.parent && WP.model.parent.remove(WP.model); WP.model = null; }
  WP.modelId = want;
  if (!want) return;
  WP.model = gunModel(GUN[want]); WP.model.position.set(0, -.56, .02); WP.model.rotation.x = Math.PI / 2; WP.model.scale.setScalar(1.5);
  P.rig.p.armR.add(WP.model);
}

// ---------- helpers ----------
// ray against an upright cylinder: returns the distance along the (unit) ray, or Infinity
function rayCyl(o, d, cx, cy, cz, r, h) {
  const wx = o.x - cx, wz = o.z - cz, dd = d.x * d.x + d.z * d.z; if (dd < 1e-6) return Infinity;
  const b = wx * d.x + wz * d.z, c = wx * wx + wz * wz - r * r, disc = b * b - dd * c; if (disc < 0) return Infinity;
  const t = (-b - Math.sqrt(disc)) / dd; if (t < 0) return Infinity;
  const y = o.y + d.y * t; return y >= cy && y <= cy + h ? t : Infinity;
}
function bleed(p, dir, n) {
  n = Math.max(2, Math.round(n * G.quality.parts));
  for (let i = 0; i < n; i++) spawnFX(FX.puff, { x: p.x, y: p.y, z: p.z, vx: dir.x * rand(1, 4) + rand(-1.5, 1.5), vy: rand(.5, 3.5), vz: dir.z * rand(1, 4) + rand(-1.5, 1.5), life: rand(.35, .8), s: rand(.06, .14), g: -16, drag: .6, col: bloodOn() ? pick(BLOOD) : pick(CONFETTI) });
}
function bloodPool(x, z, size) {
  if (!bloodOn()) return;
  if (!WP.poolGeo) WP.poolGeo = new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2);
  let q = WP.pools.length >= 24 ? WP.pools.shift() : null;
  if (!q) { const m = new T.Mesh(WP.poolGeo, new T.MeshBasicMaterial({ color: 0x6e0a0e, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = 1; q = { m }; G.scene.add(m); }
  q.t = 0; q.size = size * rand(.8, 1.2); q.m.position.set(x + rand(-.2, .2), groundAt(x, z, 50) + .04, z + rand(-.2, .2)); q.m.scale.setScalar(.01); q.m.visible = true; q.m.material.opacity = .85;
  WP.pools.push(q);
}
function tracer(a, b, col) {
  let t = WP.tracers.find(q => q.t >= q.life);
  if (!t) { if (WP.tracers.length >= 12) return; const m = new T.Mesh(BX, new T.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: .9 })); G.scene.add(m); t = { m }; WP.tracers.push(t); }
  const len = a.distanceTo(b); t.t = 0; t.life = .06; t.m.visible = true; t.m.material.color.set(col || 0xfff1a8);
  t.m.position.copy(a).lerp(b, .5); t.m.lookAt(b); t.m.scale.set(.035, .035, len);
}
function muzzlePos(out) { if (WP.model) WP.model.userData.muzzle.getWorldPosition(out); else out.copy(G.player.pos).add(V3(0, 1.3, 0)); return out; }

// ---------- people, dogs, cars ----------
function hurtPed(p, dir, o) {
  if (p.rag) return false;
  const at = V3(p.x, p.y + 1.25, p.z);
  bleed(at, dir, o.dead ? 14 : 5);
  if (o.dead) bloodPool(p.x + dir.x * .6, p.z + dir.z * .6, rand(.7, 1.1));
  knockPed(p, V3(dir.x * o.force, o.up, dir.z * o.force), { dead: o.dead, quiet: true, force: true });
  if (o.dead) { addHeat(2.5, 'You shot someone'); S.st.kills = (S.st.kills || 0) + 1; if (S.st.kills >= 1) achieve('armed'); }
  else addHeat(1.2, 'You punched someone');
  sfx('bonk', { pos: at, p: rand(.7, 1) });
  return true;
}
// dogs and cats: a punch sends them flying, a bullet or a blast kills them (a new one turns up later)
function hurtDog(d, dir, power, kill) {
  if (d.dead || (d.fly && !kill)) return;
  d.fly = { t: 0, vx: dir.x * power, vz: dir.z * power, vy: (kill ? 2.5 : 4) + power * .3, rot: 0, spin: rand(-9, 9) };
  bleed(V3(d.x, d.y + (d.cat ? .4 : .6), d.z), dir, kill ? 10 : 6); sfx('squeak', { pos: V3(d.x, 1, d.z), p: d.cat ? 1.5 : 1 });
  const who = d.cat ? 'a cat' : 'a dog';
  if (kill) { d.dead = .001; S.st.pets = (S.st.pets || 0) + 1; addHeat(2.5, 'You killed ' + who); }
  else addHeat(2, 'You hurt ' + who);
}
// cars: around 5 or 6 shots and the driver loses it, swerves off and crashes (cop cars take a few more)
function damageCar(c, dmg, dir, isCop) {
  const pos = isCop ? c.pos : V3(c.x, c.y, c.z);
  spawnFX(FX.puff, { x: pos.x - dir.x, y: pos.y + 1, z: pos.z - dir.z, vx: rand(-2, 2), vy: rand(1, 3), vz: rand(-2, 2), life: .25, s: .12, g: -10, col: 0xffd23f });
  sfx('impact', { pos, p: rand(1.6, 2.2), v: .5 });
  if (isCop) addHeat(.6, 'You shot at the police');
  if (isCop ? c.wreck : c.knock || c.swerve) return;
  if (!c.hitMax) c.hitMax = isCop ? 7 + (Math.random() * 2 | 0) : 5 + (Math.random() * 2 | 0);
  c.hits = (c.hits || 0) + (dmg >= 120 ? 2 : 1);
  if (c.hits >= c.hitMax) { c.hits = 0; c.hitMax = 0; if (isCop) crashCop(c, dir); else c.swerve = { t: 0, side: Math.random() < .5 ? -1 : 1 }; }
}
function crashCop(c, dir) {
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), sp = Math.max(8, c.sp || 0);
  c.wreck = { t: 0, vx: fx * sp * .8 + dir.x * 3, vz: fz * sp * .8 + dir.z * 3, vy: 3, roll: 0, rs: Math.random() < .4 ? rand(-6, 6) : 0, crash: true, spin: rand(-4, 4) };
  sfx('crash', { pos: c.pos }); shake(.15);
  addHeat(3, 'You crashed a police car');
}
function blowCar(c, from, power) {
  if (c.knock && c.knock.boom) return;
  const ox = c.x - from.x, oz = c.z - from.z, d = Math.hypot(ox, oz) || 1;
  c.knock = { t: 0, vx: ox / d * power * .45, vz: oz / d * power * .45, vy: 9 + power * .6, spin: rand(-5, 5), roll: 0, rs: rand(-7, 7), boom: true };
  c.swerve = null; c.hits = 0; c.burnT = 5;
  LIFE.carMesh.setColorAt(c.i, tmpC.set(0x222222));
}
function wreckCop(c, from) {
  if (c.wreck) return;
  const ox = c.pos.x - from.x, oz = c.pos.z - from.z, d = Math.hypot(ox, oz) || 1;
  c.wreck = { t: 0, vx: ox / d * 8, vz: oz / d * 8, vy: 12, roll: 0, rs: rand(-6, 6) };
  addHeat(4, 'You blew up a police car'); achieve('kaboom');
}
// boom: knocks and kills people, flings dogs, blows up cars and cop cars, throws you if you're too close
function explodeAt(at, r, why) {
  sfx('boom', { pos: at }); shake(clamp(1.2 - G.player.pos.distanceTo(at) / 40, .1, 1));
  for (let i = 0; i < Math.round(22 * G.quality.parts) + 6; i++) spawnFX(FX.puff, { x: at.x, y: at.y, z: at.z, vx: rand(-1, 1) * r * 1.2, vy: rand(1, 2.5) * r * .8, vz: rand(-1, 1) * r * 1.2, life: rand(.4, .9), s: rand(.07, .14) * r, grow: 1.5, drag: 2.5, col: pick([0xff8a1f, 0xffd23f, 0xff5a1f, 0xfff1a8]) });
  for (let i = 0; i < Math.round(14 * G.quality.parts) + 4; i++) spawnFX(FX.puff, { x: at.x, y: at.y + .5, z: at.z, vx: rand(-1, 1) * r * .5, vy: rand(1, 3), vz: rand(-1, 1) * r * .5, life: rand(1.2, 2.2), s: rand(.09, .16) * r, grow: 1.2, drag: 1.5, col: pick([0x3a3a3a, 0x555555, 0x6b6b6b]) });
  let blown = 0;
  for (const p of LIFE.peds) {
    if (p.rag) continue;
    const dx = p.x - at.x, dz = p.z - at.z, d = Math.hypot(dx, dz);
    if (d < r && Math.abs(p.y - at.y) < r) { const k = 1 - d / r; hurtPed(p, V3(dx / (d || 1), 0, dz / (d || 1)), { dead: true, force: 6 + k * 14, up: 6 + k * 10 }); }
  }
  for (const dg of LIFE.dogs) { const dx = dg.x - at.x, dz = dg.z - at.z, d = Math.hypot(dx, dz); if (d < r) hurtDog(dg, V3(dx / (d || 1), 0, dz / (d || 1)), 10, true); }
  const n = Math.min(LIFE.cars.length, G.quality.cars);
  for (let i = 0; i < n; i++) { const c = LIFE.cars[i], d = Math.hypot(c.x - at.x, c.z - at.z); if (d < r + 1 && Math.abs(c.y - at.y) < r) { blowCar(c, at, 4 + (1 - d / (r + 1)) * 8); blown++; } }
  for (const c of POL.cars) if (Math.hypot(c.pos.x - at.x, c.pos.z - at.z) < r + 1.2) wreckCop(c, at);
  const P = G.player, pd = Math.hypot(P.pos.x - at.x, P.pos.z - at.z);
  if (P.state === 'walk' && pd < r * .5) { const k = 1 - pd / (r * .5); knockPlayer(V3((P.pos.x - at.x) / (pd || 1) * 9 * k, 6 + 8 * k, (P.pos.z - at.z) / (pd || 1) * 9 * k), 'boom'); }
  const v = G.myVehicle; if (v) { const vd = Math.hypot(v.pos.x - at.x, v.pos.z - at.z); if (vd < r) { v.vel.x += (v.pos.x - at.x) / (vd || 1) * 8; v.vel.z += (v.pos.z - at.z) / (vd || 1) * 8; v.vy = (v.vy || 0) + 5; v.crash(14); } }
  if (blown) { addHeat(2 * blown, 'You blew up a car'); S.st.booms = (S.st.booms || 0) + blown; if (why !== 'car') achieve('kaboom'); }
  else addHeat(.8, 'Explosions in town');
}

// ---------- shooting ----------
const _o = V3(), _d = V3(), _m = V3(), _e = V3();
function fireGun(g) {
  const cam = G.camera, P = G.player;
  cam.getWorldDirection(_d);
  _o.copy(CAM.look);
  muzzlePos(_m);
  WP.kick = Math.min(1, WP.kick + (g.pel ? .6 : g.dmg > 90 || g.proj ? .8 : .25));
  if (S.set.shake) { CAM.pitch = clamp(CAM.pitch - (g.pel || g.dmg > 90 ? .02 : .006), -.35, 1.25); CAM.yaw += rand(-.004, .004); }
  WP.flashT = .05;
  sfx('shot', { p: g.proj ? .6 : g.dmg > 140 ? .55 : g.pel ? .7 : g.len < .45 ? 1.3 : 1, big: g.pel || g.dmg > 90 ? 1 : 0, v: .9 });
  if (g.proj) {
    // aim the projectile from the muzzle at the point under the crosshair
    const far = rayFrac(_o.x, _o.y, _o.z, _o.x + _d.x * 120, _o.y + _d.y * 120, _o.z + _d.z * 120) * 120;
    _e.copy(_o).addScaledVector(_d, Math.max(4, far)); const dir = _e.clone().sub(_m).normalize();
    WP.shots.push({ g, p: _m.clone(), v: dir.multiplyScalar(g.proj.v), t: 0, mesh: shotMesh(g) });
    if (g.id === 'rpg') sfx('whoosh', { pos: _m });
    return;
  }
  // gunshots scare people and the police notice
  for (const p of LIFE.peds) if (!p.rag && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 35) p.flee = rand(5, 9);
  if (POL.heat < 2.6) addHeat(.12, 'Gunshots reported');
  const carHit = new Set();
  for (let k = 0; k < (g.pel || 1); k++) {
    const s = g.spread * (1 - WP.ads * (g.scope ? .9 : .55)) * (1 + WP.spin * .3) * (P.hspeed > 6 ? 1.8 : 1);
    const d = _d.clone(); d.x += rand(-s, s); d.y += rand(-s, s) * .7; d.z += rand(-s, s); d.normalize();
    const range = g.scope ? 400 : g.pel ? 60 : 180;
    let best = rayFrac(_o.x, _o.y, _o.z, _o.x + d.x * range, _o.y + d.y * range, _o.z + d.z * range) * range, hit = null;
    for (const p of LIFE.peds) { if (p.rag) continue; const t = rayCyl(_o, d, p.x, p.y, p.z, .42, 2); if (t < best) { best = t; hit = ['ped', p]; } }
    for (const dg of LIFE.dogs) { if (dg.dead || dg.mi >= (dg.cat ? 8 : 12)) continue; const t = dg.cat ? rayCyl(_o, d, dg.x, dg.y, dg.z, .38, .75) : rayCyl(_o, d, dg.x, dg.y, dg.z, .5, 1); if (t < best) { best = t; hit = ['dog', dg]; } }
    const n = Math.min(LIFE.cars.length, G.quality.cars);
    for (let i = 0; i < n; i++) { const c = LIFE.cars[i]; const t = rayCyl(_o, d, c.x, c.y, c.z, 1.2, 1.6); if (t < best) { best = t; hit = ['car', c]; } }
    for (const c of POL.cars) { if (c.wreck) continue; const t = rayCyl(_o, d, c.pos.x, c.pos.y, c.pos.z, 1.4, 1.8); if (t < best) { best = t; hit = ['cop', c]; } }
    const end = _o.clone().addScaledVector(d, best);
    if (k < 3) tracer(_m, end);
    if (!hit) { if (best < range - 1) puff(end, 2, 0xc8c2b4, { sp: .6, up: .6, life: .4 }); continue; }
    const dmg = g.dmg;
    if (hit[0] === 'ped') hurtPed(hit[1], d, { dead: true, force: 3 + dmg * .04, up: 2 + dmg * .02 });
    else if (hit[0] === 'dog') hurtDog(hit[1], d, 3 + dmg * .02, true);
    else if (!carHit.has(hit[1])) { carHit.add(hit[1]); damageCar(hit[1], dmg, d, hit[0] === 'cop'); }
  }
}
function shotMesh(g) {
  const m = new T.Mesh(g.id === 'rpg' ? new T.ConeGeometry(.1, .45, 8).rotateX(Math.PI / 2) : sphereGeo(8), new T.MeshBasicMaterial({ color: g.id === 'flare' ? 0xff6fae : g.id === 'rpg' ? 0x6b705c : 0x3d405b }));
  if (g.id !== 'rpg') m.scale.setScalar(g.id === 'flare' ? .12 : .1);
  G.scene.add(m); return m;
}
function stepShots(dt) {
  for (const s of WP.shots.slice()) {
    s.t += dt; s.v.y -= s.g.proj.g * dt;
    const a = s.p.clone(); s.p.addScaledVector(s.v, dt);
    s.mesh.position.copy(s.p); s.mesh.lookAt(s.p.clone().add(s.v));
    if (s.g.id !== 'thumper') puff(s.p, 1, s.g.id === 'flare' ? 0xff6fae : 0xdddddd, { sp: .2, up: .2, life: s.g.id === 'rpg' ? .9 : .4 });
    const len = a.distanceTo(s.p), dir = s.p.clone().sub(a).normalize();
    let hitT = rayFrac(a.x, a.y, a.z, s.p.x, s.p.y, s.p.z) < 1 ? 0 : -1;
    if (hitT < 0) {
      for (const p of LIFE.peds) if (!p.rag && rayCyl(a, dir, p.x, p.y, p.z, .5, 2) < len) hitT = 0;
      for (const c of LIFE.cars) if (rayCyl(a, dir, c.x, c.y, c.z, 1.3, 1.7) < len) hitT = 0;
      for (const c of POL.cars) if (!c.wreck && rayCyl(a, dir, c.pos.x, c.pos.y, c.pos.z, 1.5, 1.9) < len) hitT = 0;
    }
    if (hitT >= 0 || s.t > 5) {
      G.scene.remove(s.mesh); WP.shots.splice(WP.shots.indexOf(s), 1);
      explodeAt(a, s.g.boom, s.g.id);
    }
  }
}

// ---------- punching ----------
function punch() {
  const P = G.player; WP.punchT = .28; WP.punchCd = .45; sfx('jump', { p: .6, v: .5 });
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  P.yaw = CAM.yaw;
  let hitSomething = false;
  for (const p of LIFE.peds) {
    if (p.rag) continue;
    const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d < 1.9 && (dx * fx + dz * fz) / (d || 1) > .35 && Math.abs(p.y - P.pos.y) < 1.5) { hurtPed(p, V3(fx, 0, fz), { dead: false, force: 6, up: 3.5 }); hitSomething = true; break; }
  }
  if (!hitSomething) for (const dg of LIFE.dogs) { if (dg.dead) continue; const dx = dg.x - P.pos.x, dz = dg.z - P.pos.z, d = Math.hypot(dx, dz); if (d < 1.6 && (dx * fx + dz * fz) / (d || 1) > .35) { hurtDog(dg, V3(fx, 0, fz), 5); hitSomething = true; break; } }
  if (hitSomething) { sfx('punch', { pos: P.pos }); shake(.15); }
}

// ---------- per-step update (called from stepSim) ----------
function weaponsStep(dt) {
  const P = G.player; if (!P) return;
  syncGunModel();
  WP.cd -= dt; WP.punchCd -= dt; WP.flashT -= dt; WP.kick = damp(WP.kick, 0, 10, dt);
  stepShots(dt);
  for (const t of WP.tracers) { t.t += dt; t.m.visible = t.t < t.life; }
  for (const q of WP.pools) { q.t += dt; q.m.scale.setScalar(Math.min(q.size, .1 + q.t * .7)); if (q.t > 25) q.m.material.opacity = Math.max(0, .85 - (q.t - 25) / 5); q.m.visible = q.t < 30; }
  if (P.state !== 'walk') { WP.reload = 0; WP.spin = 0; return; }
  // Q: fists, then each gun you own
  if (IN.pressed('KeyQ')) {
    const list = [''].concat(GUNS.filter(g => S.own.guns.includes(g.id)).map(g => g.id));
    if (list.length < 2) toast('Buy a gun at Ka-Blam Arms (the red shop across from the depot).', '', '🔫');
    else { S.gun = list[(list.indexOf(S.gun) + 1) % list.length]; WP.reload = 0; sfx('load', { p: .7 }); saveSoon(); }
  }
  // right click: punch
  // right click: aim down the sights with a gun out, punch with your fists
  const gOut = gunOut();
  WP.ads = damp(WP.ads, gOut && IN.down('Mouse2') && WP.reload <= 0 ? 1 : 0, 14, dt);
  if (!gOut && IN.pressed('Mouse2') && WP.punchCd <= 0 && !P.held) punch();
  if (WP.punchT > 0) { WP.punchT -= dt; const a = P.rig.p.armL; a.rotation.x = -1.55; a.rotation.z = -.35; }
  const g = gOut ? GUN[S.gun] : null;
  if (!g) { WP.spin = 0; return; }
  if (WP.mag[g.id] === undefined) WP.mag[g.id] = g.mag;
  // aim: face where the camera looks, gun arm up (both arms for long guns)
  P.yaw = dampAng(P.yaw, CAM.yaw, 18, dt);
  const ar = P.rig.p.armR, al = P.rig.p.armL, aimX = -1.5 + CAM.pitch * .6 - WP.kick * .35;
  ar.rotation.x = aimX; ar.rotation.z = .05;
  if (g.len > .45 && WP.punchT <= 0) { al.rotation.x = aimX + .05; al.rotation.z = -.62; }
  if (WP.reload > 0) {
    WP.reload -= dt; ar.rotation.x = -.9;
    if (WP.reload <= 0) { WP.mag[g.id] = g.mag; sfx('load'); }
    return;
  }
  if (IN.pressed('KeyT') && WP.mag[g.id] < g.mag) { WP.reload = g.rel; sfx('drop', { p: .8 }); return; }
  const trig = IN.down('Mouse0'), tap = IN.pressed('Mouse0');
  if (g.spin) WP.spin = trig ? Math.min(1, WP.spin + dt * 2.2) : Math.max(0, WP.spin - dt * 1.5);
  const want = g.auto ? trig : tap;
  if (want && WP.cd <= 0 && (!g.spin || WP.spin >= .99)) {
    if (WP.mag[g.id] <= 0) { WP.reload = g.rel; sfx('drop', { p: .8 }); return; }
    WP.mag[g.id]--; WP.cd = 1 / g.rps; fireGun(g);
    if (WP.mag[g.id] <= 0) WP.reload = g.rel;
  }
}
function weaponsReset() {
  for (const s of WP.shots) G.scene.remove(s.mesh); WP.shots.length = 0;
  for (const q of WP.pools) q.m.visible = false;
  WP.reload = 0; WP.spin = 0; WP.cd = 0; WP.ads = 0;
}

// ---------- HUD: crosshair and weapon readout ----------
let _wpHud = '';
function weaponsHud() {
  const g = gunOut() ? GUN[S.gun] : null, xh = $('#xhair'), wl = $('#hWeap'); if (!xh || !wl) return;
  document.body.classList.toggle('armed', S.own.guns.length > 0);
  const key = !G.playing || UI.screen ? '' : g ? `${g.id}|${WP.mag[g.id]}|${WP.reload > 0 ? 1 : 0}` : G.player && G.player.state === 'walk' && S.own.guns.length ? 'fists' : '';
  const scoped = !!(g && g.scope && WP.ads > .85 && G.playing && !UI.screen), sc = $('#scope'); if (sc) sc.hidden = !scoped;
  xh.hidden = !g || !G.playing || scoped; if (g) { xh.classList.toggle('kick', WP.kick > .3); xh.classList.toggle('ads', WP.ads > .5); }
  const tp = $('#tPunch'); if (tp) { const t = g ? '🎯' : '👊'; if (tp.textContent !== t) tp.textContent = t; }
  if (key === _wpHud) return; _wpHud = key;
  wl.hidden = !key;
  if (!key) return;
  wl.innerHTML = g ? `<b>${esc(g.name)}</b><span>${WP.reload > 0 ? 'Reloading…' : `${WP.mag[g.id] === undefined ? g.mag : WP.mag[g.id]} / ${g.mag}`}</span><small>Right click aim · Q switch · T reload</small>` : `<b>👊 Fists</b><small>Q for your guns</small>`;
}

// ---------- the shop screen ----------
SCREENS.guns = () => {
  const sel = UI.tab.gun || GUNS[0].id, g = GUN[sel], L = lvl();
  const cards = GUNS.map(x => { const own = S.own.guns.includes(x.id), lock = x.lvl > L; return `<button class="card ${x.id === sel ? 'sel' : ''} ${lock ? 'locked' : ''}" data-act="gsel" data-g="${x.id}">${S.gun === x.id ? '<span class="tag">EQUIPPED</span>' : ''}<h3>${x.name}</h3><span>${x.kind}</span><span>${own ? 'Owned' : lock ? `🔒 Level ${x.lvl}` : `<span class="price">${money(x.price)}</span>`}</span></button>`; }).join('');
  const dmg = g.boom ? 1 : clamp(g.dmg * (g.pel || 1) / 400, .05, 1), rate = clamp(g.rps / 24, .05, 1), acc = g.boom ? .7 : clamp(1 - g.spread * 9, .05, 1);
  const body = `<div class="gunsel"><div class="gunprev" id="gunPrev"><span>Drag to turn it</span></div><div class="gunstats"><div class="note"><b>${g.name}</b> · ${g.kind}${g.boom ? ' · explodes and blows up cars' : g.pel ? ` · ${g.pel} pellets a shot` : ''}${g.auto ? ' · hold to fire' : ''}${g.spin ? ' (spins up first)' : ''}${g.scope ? ' · scope' : ''}</div>
    ${statBar('Damage', dmg)}${statBar('Fire rate', rate)}${statBar('Accuracy', acc)}${statBar('Magazine', clamp(g.mag / 100, .03, 1))}</div></div>
    <div class="grid">${cards}</div>
    <p class="note" style="font-size:13px">Left click shoots, hold right click to aim (punch with fists), Q switches weapon, T reloads. Shooting people brings the police.</p>`;
  const own = S.own.guns.includes(sel);
  const foot = own ? (S.gun === sel ? `<button class="btn ghost" data-act="gequip" data-g="">Put it away</button>` : `<button class="btn teal" data-act="gequip" data-g="${sel}">Equip</button>`) : g.lvl > L ? `<button class="btn" disabled>Reach level ${g.lvl}</button>` : `<button class="btn" data-act="gbuy" data-g="${sel}" ${S.m < g.price ? 'disabled' : ''}>Buy for ${money(g.price)}</button>`;
  return wrap(panel(`Ka-Blam Arms <span class="pill money" style="font-size:16px;margin-left:8px"><i class="coin"></i><b>${fmt(S.m)}</b></span>`, body, foot));
};
// a turning 3D look at the selected gun, drawn by a small second renderer that is kept and reused
SCREENS.gunsAfter = () => {
  const box = $('#gunPrev'), g = GUN[UI.tab.gun || GUNS[0].id]; if (!box || !g) return;
  let pv = WP.prev;
  if (!pv) {
    let r; try { r = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 2, .05, 50);
    scene.add(new T.HemisphereLight(0xffffff, 0x8a7a66, .9)); const dl = new T.DirectionalLight(0xffffff, 1.4); dl.position.set(2, 3, 2.5); scene.add(dl);
    const rim = new T.DirectionalLight(0xffd23f, .7); rim.position.set(-2, 1, -2); scene.add(rim);
    const holder = new T.Group(); scene.add(holder);
    pv = WP.prev = { r, scene, cam, holder, id: '', rot: .6, drag: null, run: false };
    const el = r.domElement;
    el.addEventListener('pointerdown', e => { pv.drag = e.clientX; el.setPointerCapture && el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (pv.drag !== null) { pv.rot += (e.clientX - pv.drag) * .012; pv.drag = e.clientX; } });
    el.addEventListener('pointerup', () => { pv.drag = null; }); el.addEventListener('pointercancel', () => { pv.drag = null; });
  }
  box.appendChild(pv.r.domElement);
  const w = box.clientWidth || 320, h = box.clientHeight || 180;
  pv.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); pv.r.setSize(w, h, false); pv.cam.aspect = w / h; pv.cam.updateProjectionMatrix();
  if (pv.id !== g.id) {
    pv.id = g.id; pv.holder.clear();
    const m = gunModel(g), bb = new T.Box3().setFromObject(m), c = bb.getCenter(V3()), sz = bb.getSize(V3());
    m.position.sub(c); const k = 1 / Math.max(sz.x, sz.y, sz.z, .3); pv.holder.scale.setScalar(k); pv.holder.add(m);
  }
  pv.cam.position.set(0, .2, 1.45 * Math.max(1, 1.6 / pv.cam.aspect)); pv.cam.lookAt(0, 0, 0);
  if (pv.run) return; pv.run = true;
  let last = performance.now();
  const tick = now => {
    if (UI.screen !== 'guns' || !pv.r.domElement.isConnected) { pv.run = false; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (pv.drag === null) pv.rot += dt * .7;
    pv.holder.rotation.set(.12, pv.rot, 0); pv.r.render(pv.scene, pv.cam);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
Object.assign(ACT, {
  gsel: d => { UI.tab.gun = d.g; renderScreen(); },
  gbuy: d => { const g = GUN[d.g]; if (!g || S.own.guns.includes(g.id) || S.m < g.price || g.lvl > lvl()) return; S.m -= g.price; S.own.guns.push(g.id); S.gun = g.id; sfx('coin'); toast(`You bought the ${g.name}! Press Q to switch weapons.`, 'good', '🔫'); achieve('armed'); if (S.own.guns.length >= GUNS.length) achieve('arsenal'); saveNow(); renderScreen(); },
  gequip: d => { S.gun = d.g && S.own.guns.includes(d.g) ? d.g : ''; sfx('load', { p: .7 }); saveSoon(); renderScreen(); }
});
