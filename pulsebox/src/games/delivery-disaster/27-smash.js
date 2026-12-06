// Destruction: hit a street lamp or a hydrant fast enough and it snaps off and flies as a Rapier body (a hydrant leaves
// a fountain behind); crates on the pavements burst into planks, barrels and cones scatter. Each lamp and hydrant was
// merged into its chunk's mesh, so the town records which vertices belong to it (propStart/propEnd) and smashing one
// folds those vertices away; its collision box drops underground. Broken things fade after a while and the street
// mends itself once you are far away. Crate piles only get physics bodies near the player.
const SMASH = { houses: [], props: [], grid: null, debris: [], piles: null, fountains: [], dirty: new Map(), geo: {}, mat: {} };
const SMASH_MIN = 6;
function propStart(x, z) { const b = chunkOf(x, z, 'detail'); return { b, s: b.vc }; }
function propEnd(pm, kind, x, y, z, box) { SMASH.props.push({ kind, x, y, z, box, b: pm.b, s: pm.s, e: pm.b.vc, broken: 0, t: 0, lamp: kind === 'lamp' ? W.lamps[W.lamps.length - 1] : null }); }
function smashGeo(k) {
  const G2 = SMASH.geo; if (G2[k]) return G2[k];
  if (k === 'box') G2[k] = new T.BoxGeometry(1, 1, 1);
  else if (k === 'cyl') G2[k] = new T.CylinderGeometry(1, 1, 1, 10);
  else if (k === 'cone') G2[k] = new T.ConeGeometry(1, 1, 10);
  else if (k === 'ball') G2[k] = new T.SphereGeometry(1, 8, 6);
  return G2[k];
}
function smashMat(col) { return SMASH.mat[col] || (SMASH.mat[col] = M({ color: col })); }
function part(geo, col, x, y, z, sx, sy, sz) { const m = new T.Mesh(smashGeo(geo), smashMat(col)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; }

/* ---------- lamps and hydrants: fold the merged vertices away, or back ---------- */
function propShow(p, show) {
  const m = p.b.mesh; if (!m) return; const a = m.geometry.attributes.position;
  if (!p.orig) p.orig = a.array.slice(p.s * 3, p.e * 3);
  if (show) a.array.set(p.orig, p.s * 3); else for (let i = p.s; i < p.e; i++) a.setXYZ(i, p.x, p.y - 4, p.z);
  const d = SMASH.dirty.get(a) || [Infinity, -Infinity]; d[0] = Math.min(d[0], p.s * 3); d[1] = Math.max(d[1], p.e * 3); SMASH.dirty.set(a, d);
}
// one upload per changed mesh per frame, covering every prop changed in it
function smashFlush() { for (const [a, d] of SMASH.dirty) { a.updateRange.offset = d[0]; a.updateRange.count = d[1] - d[0]; a.needsUpdate = true; } SMASH.dirty.clear(); }
function propGrid() {
  const g = SMASH.grid = new Map();
  for (const p of SMASH.props) { const k = Math.floor(p.x / 16) + ',' + Math.floor(p.z / 16); let l = g.get(k); if (!l) g.set(k, l = []); l.push(p); }
}
function nearList(x, z, r, out) {
  out.length = 0;
  for (let ix = Math.floor((x - r) / 16); ix <= Math.floor((x + r) / 16); ix++) for (let iz = Math.floor((z - r) / 16); iz <= Math.floor((z + r) / 16); iz++) { const l = SMASH.grid.get(ix + ',' + iz); if (l) for (const p of l) out.push(p); }
  return out;
}

/* ---------- flying debris ---------- */
function debrisBody(mesh, x, y, z, shape, vel, spin, mass, life) {
  const R = RAP; if (!PH.world) return null;
  if (SMASH.debris.length >= (G.quality.id === 'low' ? 24 : 36)) debrisDrop(SMASH.debris[0]);
  const body = PH.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinvel(vel.x, vel.y, vel.z).setAngvel(spin).setLinearDamping(.15).setAngularDamping(.4).setCcdEnabled(true));
  shape.setMass(mass).setRestitution(.25).setFriction(.8).setCollisionGroups(groups(GRP.HAZ, GRP.STATIC | GRP.KIN | GRP.PKG | GRP.HAZ | GRP.RAG));
  PH.world.createCollider(shape, body);
  G.scene.add(mesh); const d = { body, mesh, t: 0, life: life || 12 }; SMASH.debris.push(d); return d;
}
function debrisDrop(d) { removeBody(d.body); G.scene.remove(d.mesh); SMASH.debris.splice(SMASH.debris.indexOf(d), 1); }
function sparks(p, n, cols, sp = 7) { n = Math.max(3, Math.round(n * G.quality.parts)); for (let i = 0; i < n; i++) spawnFX(FX.conf, { x: p.x, y: p.y, z: p.z, vx: rand(-sp, sp), vy: rand(3, sp + 4), vz: rand(-sp, sp), life: rand(.5, 1.1), s: .8, g: -22, drag: .8, col: pick(cols) }); }

/* ---------- smashing ---------- */
const AXIS = V3(), NL = [];
function smashProp(p, v, sp, dir) {
  p.broken = 1; p.t = 0; propShow(p, false); p.box.y0 -= 100; p.box.y1 -= 100; if (p.lamp) p.lamp.broken = 1;
  const R = RAP, up = 3 + sp * .2, vel = V3(dir.x * sp * .9, up, dir.z * sp * .9);
  AXIS.set(dir.z, 0, -dir.x).multiplyScalar(sp * .55 * (Math.random() < .5 ? -1 : 1) + (Math.random() - .5) * 2);
  const at = V3(p.x, p.y, p.z);
  if (p.kind === 'lamp') {
    debrisBody(kitMesh('lamp'), p.x, p.y + 2.6, p.z, R.ColliderDesc.cuboid(.18, 2.6, .18), vel, { x: AXIS.x, y: 0, z: AXIS.z }, 40, 14);
    sparks(at.clone().add(V3(0, 1, 0)), 14, [0xffd23f, 0xfff4c2, 0xff8a1f]); sparks(at.clone().add(V3(0, 5.3, 0)), 10, [0xffffff, 0xbfe6ff], 4);
    sfx('crash', { pos: at, v: .8 }); comboAdd('LAMP SMASH', 90, at.clone().add(V3(0, 3, 0)));
  } else {
    debrisBody(kitMesh('hydrant'), p.x, p.y + .6, p.z, R.ColliderDesc.cylinder(.45, .3), V3(vel.x * .8, up + 4, vel.z * .8), { x: AXIS.x * 1.4, y: 3, z: AXIS.z * 1.4 }, 25, 12);
    SMASH.fountains.push({ x: p.x, y: p.y, z: p.z, t: 0 }); sfx('splash', { pos: at }); sfx('impact', { pos: at, v: .7 });
    comboAdd('HYDRANT POP', 120, at.clone().add(V3(0, 3, 0)));
  }
  puff(at.clone().add(V3(0, .3, 0)), 8, 0xcfc6b4, { sp: 3 });
  v.vel.multiplyScalar(.84); shake(.35);
  S.st.smash = (S.st.smash || 0) + 1;
}
// the player's vehicle sweeps a short path ahead each step; anything solid and breakable in it gives way
function smashCheck(dt) {
  const P = G.player, v = G.myVehicle; if (!P || !v || P.state !== 'drive' || P.vehicle !== v || !PH.world) return;
  if (!SMASH.grid) propGrid(); if (!SMASH.piles) pilesInit();
  const sp = Math.abs(v.speed); if (sp < SMASH_MIN * .7) return;
  const f = v.fwd(tmpV3), sg = Math.sign(v.speed) || 1, dx = f.x * sg, dz = f.z * sg, half = v.def.l / 2, reach = half + .8 + sp * dt * 3, wid = v.def.w / 2 + .45;
  const ox = v.pos.x, oz = v.pos.z, dir = V3(dx, 0, dz);
  const inPath = (x, z, extra) => { const rx = x - ox, rz = z - oz, along = rx * dx + rz * dz, side = Math.abs(rx * dz - rz * dx); return along > half * .2 && along < reach && side < wid + extra; };
  if (sp >= HOUSE_MIN) for (const h of SMASH.houses) if (!h.broken && Math.abs(h.cx - ox) < 14 && Math.abs(h.cz - oz) < 14) { const b = h.box, px = clamp(ox + dx * reach, b.x0, b.x1), pz = clamp(oz + dz * reach, b.z0, b.z1); if (Math.hypot(ox + dx * reach - px, oz + dz * reach - pz) < wid && v.pos.y < b.y1 - 1) smashHouse(h, v, sp, dir); }
  if (sp >= SMASH_MIN) for (const p of nearList(ox, oz, reach + 2, NL)) if (!p.broken && inPath(p.x, p.z, p.kind === 'lamp' ? .2 : .3) && Math.abs(p.y - v.pos.y) < 3) smashProp(p, v, sp, dir);
  for (const pl of SMASH.piles) if (pl.live && Math.abs(pl.x - ox) < reach + 4 && Math.abs(pl.z - oz) < reach + 4) for (const o of pl.objs) {
    if (o.gone || !o.body) continue; const t2 = o.body.translation();
    if (!inPath(t2.x, t2.z, .5) || Math.abs(t2.y - v.pos.y) > 3) continue;
    if (o.kind === 'crate' && sp >= SMASH_MIN + 2) crateBurst(o, pl, sp, dir);
    else if (!o.kicked || o.kicked < G.clock - .4) { o.kicked = G.clock; const m = o.body.mass(), k = Math.max(4, sp * .85); o.body.applyImpulse({ x: dir.x * k * m, y: (2.5 + sp * .2) * m, z: dir.z * k * m }, true); o.body.applyTorqueImpulse({ x: rand(-2, 2) * m, y: rand(-1, 1) * m, z: rand(-2, 2) * m }, true);
      if (sp > 5) { pl.hits = (pl.hits || 0) + 1; if (o.kind === 'cone' && pl.hits === 4) comboAdd('STRIKE!', 80, V3(t2.x, t2.y + 3, t2.z)); else if (o.kind === 'barrel') { sfx('impact', { pos: t2, v: .5 }); if (pl.hits === 1) comboAdd('BARREL ROLL', 40, V3(t2.x, t2.y + 3, t2.z)); } } }
  }
}

/* ---------- crate piles, barrel groups and cone rows on the pavements ---------- */
const PILE_IN = 90, PILE_OUT = 130;
function pilesInit() {
  SMASH.piles = [];
  for (const l of W.lamps || []) {
    const d = districtAt(l.x, l.z), h = hash2(l.x * 1.7 + 3, l.z * 2.3 + 1);
    if (!['market', 'downtown', 'industry', 'warehouse', 'build', 'beach'].includes(d) || h > .3) continue;
    const alongZ = W.RX.some(rx => Math.abs(l.x - (rx + 8.2)) < .6), x = l.x + (alongZ ? .4 : 4.5), z = l.z + (alongZ ? 4.5 : .4);
    const kind = h < .12 ? 'crates' : h < .21 ? 'barrels' : 'cones';
    SMASH.piles.push({ x, z, y: terrainH(x, z), kind, alongZ, live: false, objs: [], quietT: 0 });
  }
}
const KIT = {};
function kit(key) {
  if (KIT[key]) return KIT[key]; const P2 = (g, c, x, y, z, sx, sy, sz) => [smashGeo(g), new T.Matrix4().compose(V3(x, y, z), new T.Quaternion(), V3(sx, sy, sz)), c]; let parts;
  if (key === 'crate') parts = [P2('box', 0xc8924a, 0, 0, 0, 1, 1, 1), P2('box', 0x8a5a2a, 0, .42, 0, 1.03, .14, 1.03), P2('box', 0x8a5a2a, 0, -.42, 0, 1.03, .14, 1.03), P2('box', 0x8a5a2a, 0, 0, 0, .14, .9, 1.04)];
  else if (key === 'cone') parts = [P2('cone', 0xff8a1f, 0, .1, 0, .3, .8, .3), P2('cyl', 0xffffff, 0, .12, 0, .2, .12, .2), P2('box', 0xff8a1f, 0, -.32, 0, .6, .08, .6)];
  else if (key === 'lamp') parts = [P2('cyl', 0x3d405b, 0, 0, 0, .12, 5.2, .12), P2('ball', 0xfff4c2, 0, 2.7, 0, .45, .45, .45)];
  else if (key === 'hydrant') parts = [P2('cyl', 0xf0533a, 0, 0, 0, .26, .9, .26), P2('ball', 0xf0533a, 0, .45, 0, .26, .26, .26), P2('box', 0xf0533a, 0, .1, 0, .6, .14, .14)];
  else { const c = +key.slice(6); parts = [P2('cyl', c, 0, 0, 0, .45, 1.2, .45), P2('cyl', 0x2a2a3a, 0, .32, 0, .47, .08, .47), P2('cyl', 0x2a2a3a, 0, -.32, 0, .47, .08, .47)]; }
  return KIT[key] = mergeParts(parts);
}
const kitMat = () => SMASH.mat.vc || (SMASH.mat.vc = M({ vc: true }));
const kitMesh = key => new T.Mesh(kit(key), kitMat());
function pileObj(pl, kind, x, y, z) {
  const R = RAP; let mesh, cd, mass;
  if (kind === 'crate') { mesh = kitMesh('crate'); cd = R.ColliderDesc.cuboid(.5, .5, .5); mass = 12; }
  else if (kind === 'barrel') { mesh = kitMesh('barrel' + pick([0x3a8aff, 0xe8503a, 0x4cc95a])); cd = R.ColliderDesc.cylinder(.6, .45); mass = 18; }
  else { mesh = kitMesh('cone'); cd = R.ColliderDesc.cone(.4, .32); mass = 3; }
  const body = PH.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setLinearDamping(.2).setAngularDamping(.5).setCanSleep(true));
  cd.setMass(mass).setFriction(.8).setRestitution(kind === 'barrel' ? .2 : .1).setCollisionGroups(groups(GRP.HAZ, GRP.STATIC | GRP.KIN | GRP.PKG | GRP.HAZ | GRP.RAG));
  PH.world.createCollider(cd, body); body.sleep();
  mesh.position.set(x, y, z); G.scene.add(mesh); pl.objs.push({ kind, body, mesh, home: [x, y, z] });
}
function pileUp(pl) {
  pl.live = true; pl.hits = 0; pl.objs = []; const ax = pl.alongZ ? 0 : 1, az = pl.alongZ ? 1 : 0, at = (k, up) => [pl.x + ax * k, pl.y + up, pl.z + az * k];
  if (pl.kind === 'crates') { for (const k of [-.55, .55]) pileObj(pl, 'crate', ...at(k, .52)); pileObj(pl, 'crate', ...at(0, 1.54)); pileObj(pl, 'crate', ...at(1.7, .52)); }
  else if (pl.kind === 'barrels') for (const k of [-1, 0, 1]) pileObj(pl, 'barrel', ...at(k, .62));
  else for (const k of [-3, -1.5, 0, 1.5, 3]) pileObj(pl, 'cone', ...at(k, .42));
}
function pileDown(pl) { for (const o of pl.objs) { if (o.body) removeBody(o.body); G.scene.remove(o.mesh); } pl.objs = []; pl.live = false; }
function crateBurst(o, pl, sp, dir) {
  const t2 = o.body.translation(), R = RAP; removeBody(o.body); o.body = null; o.gone = 1; G.scene.remove(o.mesh);
  for (let i = 0; i < 5; i++) { const m = part('box', i % 2 ? 0xc8924a : 0x8a5a2a, 0, 0, 0, 1, .12, .26), vel = V3(dir.x * sp * rand(.5, 1) + rand(-3, 3), rand(3, 7), dir.z * sp * rand(.5, 1) + rand(-3, 3));
    debrisBody(m, t2.x + rand(-.3, .3), t2.y + rand(-.3, .3), t2.z + rand(-.3, .3), R.ColliderDesc.cuboid(.5, .06, .13), vel, { x: rand(-9, 9), y: rand(-9, 9), z: rand(-9, 9) }, 2, 8); }
  puff(V3(t2.x, t2.y, t2.z), 10, 0xd8b088, { sp: 4 }); sparks(V3(t2.x, t2.y, t2.z), 8, [0xc8924a, 0xe8c08a], 6);
  sfx('crash', { pos: t2, v: .6 }); comboAdd('CRATE SMASH', 50, V3(t2.x, t2.y + 3, t2.z)); shake(.2);
}

/* ---------- every frame: debris, fountains, piles waking and resting, the street mending ---------- */
function smashFrame(dt) {
  if (!PH.world) return;
  for (let i = SMASH.debris.length - 1; i >= 0; i--) { const d = SMASH.debris[i]; d.t += dt; const t2 = d.body.translation(), r2 = d.body.rotation();
    d.mesh.position.set(t2.x, t2.y, t2.z); d.mesh.quaternion.set(r2.x, r2.y, r2.z, r2.w); if (d.t > d.life - 1) d.mesh.scale.setScalar(Math.max(.01, d.life - d.t));
    if (d.t > d.life || t2.y < -30) debrisDrop(d); }
  for (let i = SMASH.fountains.length - 1; i >= 0; i--) { const f = SMASH.fountains[i]; f.t += dt; if (f.t > 14) { SMASH.fountains.splice(i, 1); continue; }
    const k = f.t < 10 ? 1 : (14 - f.t) / 4, n = Math.random() < dt * 26 * k * G.quality.parts * 2 ? 1 : 0;
    for (let j = 0; j < n + (Math.random() < .5 ? 1 : 0) * n; j++) spawnFX(FX.puff, { x: f.x + rand(-.15, .15), y: f.y + .7, z: f.z + rand(-.15, .15), vx: rand(-1.2, 1.2), vy: rand(12, 16) * (.6 + .4 * k), vz: rand(-1.2, 1.2), life: 1.4, s: rand(.5, .8), g: -20, drag: .3, col: pick([0x7fd0ff, 0xbfe6ff, 0xffffff]) }); }
  const P = G.player, pp = P ? (P.vehicle ? P.vehicle.pos : P.pos) : null;
  if (pp && SMASH.piles) for (const pl of SMASH.piles) {
    const d = Math.hypot(pl.x - pp.x, pl.z - pp.z);
    if (!pl.live && d < (G.quality.id === 'low' ? 60 : PILE_IN) && G.playing) pileUp(pl); else if (pl.live && d > PILE_OUT) pileDown(pl);
    if (!pl.live) continue;
    for (const o of pl.objs) { if (!o.body) continue; const t2 = o.body.translation(), r2 = o.body.rotation(); o.mesh.position.set(t2.x, t2.y, t2.z); o.mesh.quaternion.set(r2.x, r2.y, r2.z, r2.w); if (t2.y < -30) { removeBody(o.body); o.body = null; o.mesh.visible = false; } }
  }
  if (pp) for (const h of SMASH.houses) if (h.broken) { h.t += dt; if (h.t > 90 && Math.hypot(h.cx - pp.x, h.cz - pp.z) > 150) houseMend(h); }
  if (pp) for (const p of SMASH.props) if (p.broken) { p.t += dt; if (p.t > 60 && Math.hypot(p.x - pp.x, p.z - pp.z) > 120) { p.broken = 0; propShow(p, true); p.box.y0 += 100; p.box.y1 += 100; if (p.lamp) p.lamp.broken = 0; } }
  smashFlush();
}
function smashReset() { for (const h of SMASH.houses) if (h.broken) houseMend(h); for (const d of SMASH.debris.slice()) debrisDrop(d); SMASH.fountains = []; if (SMASH.piles) for (const pl of SMASH.piles) if (pl.live) pileDown(pl); for (const p of SMASH.props) if (p.broken) { p.broken = 0; propShow(p, true); p.box.y0 += 100; p.box.y1 += 100; if (p.lamp) p.lamp.broken = 0; } smashFlush(); }
Object.assign(DD, { smash: () => ({ props: SMASH.props.length, broken: SMASH.props.filter(p => p.broken).length, debris: SMASH.debris.length, piles: SMASH.piles ? SMASH.piles.length : 0, live: SMASH.piles ? SMASH.piles.filter(p => p.live).length : 0, fountains: SMASH.fountains.length, ready: SMASH.props.filter(p => p.b.mesh).length }), smashProps: () => SMASH.props.slice(0, 400).map(p => [p.kind, +p.x.toFixed(1), +p.z.toFixed(1)]), smashPiles: () => SMASH.piles && SMASH.piles.map(p => [p.kind, +p.x.toFixed(1), +p.z.toFixed(1), p.alongZ]) });
// test hook: line the player's vehicle up 18 m before the first lamp, hydrant or pile of a kind near (x, z), aimed at it
DD.smashAim = (kind, x = 0, z = 0) => {
  if (!SMASH.piles) pilesInit(); const v = G.myVehicle; if (!v) return null;
  const list = kind === 'lamp' || kind === 'hydrant' ? SMASH.props.filter(p => p.kind === kind && !p.broken) : SMASH.piles.filter(p => p.kind === kind);
  const t2 = list.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (!t2) return null;
  const alongZ = t2.alongZ !== undefined ? t2.alongZ : W.RX.some(rx => Math.abs(t2.x - (rx + 8.2)) < .6 || Math.abs(t2.x - (rx - 8)) < .6);
  const cross = kind === 'hydrant', sx = cross ? t2.x + 16 : alongZ ? t2.x : t2.x - 18, sz = cross ? t2.z : alongZ ? t2.z - 18 : t2.z;
  if (G.player.state !== 'drive') enterVehicle(v);
  v.pos.set(sx, groundAt(sx, sz, 60) + .05, sz); v.yaw = cross ? -Math.PI / 2 : alongZ ? 0 : Math.PI / 2; v.pitch = v.roll = 0; v.vel.set(cross ? -16 : alongZ ? 0 : 16, 0, cross ? 0 : alongZ ? 16 : 0);
  if (!t2.live && t2.objs) pileUp(t2);
  return { x: t2.x, z: t2.z, alongZ };
};

/* ---------- houses: hit one fast enough and it comes down ----------
   A house's walls, roof, door and chimney go into several merged meshes (and sometimes two chunks), so houseStart notes
   every builder's size and houseEnd keeps the ranges that grew. Smashing folds those ranges away, sinks the house's
   collision box, switches off its Rapier collider, and throws its pieces: wall panels, roof slabs, the door, the chimney
   and bricks, in the house's own colours. Rubble stays until the street mends. */
const HOUSE_MIN = 12.5;
function houseStart() { const m = new Map(); for (const c of W.chunks.values()) for (const k in c.b) m.set(c.b[k], c.b[k].vc); return m; }
function houseEnd(m, o) { const ranges = []; for (const c of W.chunks.values()) for (const k in c.b) { const b = c.b[k], s0 = m.has(b) ? m.get(b) : 0; if (b.vc > s0) ranges.push({ b, s: s0, e: b.vc }); } SMASH.houses.push(Object.assign(o, { ranges, broken: 0, t: 0 })); }
function smashHouse(h, v, sp, dir) {
  h.broken = 1; h.t = 0;
  for (const r of h.ranges) { const p = { b: r.b, s: r.s, e: r.e, x: h.cx, y: h.base - 6, z: h.cz, orig: r.orig }; propShow(p, false); r.orig = p.orig; }
  h.box.y0 -= 100; h.box.y1 -= 100; if (h.box.col) h.box.col.setEnabled(false);
  const R = RAP, c = Math.cos(h.ry), s2 = Math.sin(h.ry), X = (lx, lz) => h.cx + lx * c + lz * s2, Z = (lx, lz) => h.cz - lx * s2 + lz * c;
  const low = G.quality.id === 'low', piece = (col, lx, ly, lz, sx, sy, sz, extra = 1) => {
    const x = X(lx, lz), z = Z(lx, lz), y = h.base + ly, ox = x - v.pos.x, oz = z - v.pos.z, d = Math.hypot(ox, oz) || 1;
    const vel = V3(dir.x * sp * rand(.35, .8) + ox / d * rand(2, 6) * extra, rand(3, 9) * extra, dir.z * sp * rand(.35, .8) + oz / d * rand(2, 6) * extra);
    const m = new T.Mesh(smashGeo('box'), smashMat(col)); m.scale.set(sx, sy, sz); m.rotation.y = h.ry;
    tmpQ.setFromEuler(tmpE.set(0, h.ry, 0));
    const d2 = debrisBody(m, x, y, z, R.ColliderDesc.cuboid(sx / 2, sy / 2, sz / 2).setRotation({ x: tmpQ.x, y: tmpQ.y, z: tmpQ.z, w: tmpQ.w }), vel, { x: rand(-4, 4), y: rand(-2, 2), z: rand(-4, 4) }, Math.max(4, sx * sy * sz * 6), 14);
    if (d2) d2.house = 1;
  };
  const w = h.w, d = h.d, hh = h.h, n = hh > 5 ? 2 : 1;
  for (let f = 0; f < n; f++) { const y = 1.7 + f * 3.4; piece(h.col, 0, y, d / 2 - .15, w * .5, 3.2, .3); piece(h.col, w * .5 * (f % 2 ? 1 : -1), y, d / 2 - .15, w * .45, 3.2, .3); if (!low) { piece(h.col, 0, y, -d / 2 + .15, w * .9, 3.2, .3, .6); piece(h.col, -w / 2 + .15, y, 0, .3, 3.2, d * .9, .7); piece(h.col, w / 2 - .15, y, 0, .3, 3.2, d * .9, .7); } }
  piece(h.roof, -w / 4, hh + h.rh * .4, 0, w * .55, .35, d + 1.2, 1.3); piece(h.roof, w / 4, hh + h.rh * .4, 0, w * .55, .35, d + 1.2, 1.3);
  piece(h.door, 0, 1.4, d / 2, 1.5, 2.4, .35, 1.6); piece(0xb5654a, w * .28, hh + h.rh * .45, -d * .15, .9, 2.4, .9, 1.4);
  for (let i = 0; i < (low ? 3 : 8); i++) piece(pick([h.col, 0xd9d2c4, h.roof]), rand(-w / 2, w / 2), rand(.5, hh), rand(-d / 2, d / 2), rand(.4, .8), rand(.3, .5), rand(.4, .8), 1.8);
  // the rubble left behind (no physics: just a low pile)
  const rub = h.rubble = new T.Group(); for (let i = 0; i < 9; i++) { const m = new T.Mesh(smashGeo('box'), smashMat(pick([h.col, 0xd9d2c4, h.roof, 0x8a8478]))); m.scale.set(rand(1.5, 3.5), rand(.3, .9), rand(1.5, 3)); m.position.set(X(rand(-w / 2.4, w / 2.4), rand(-d / 2.4, d / 2.4)), h.base + rand(0, .3), Z(rand(-w / 2.4, w / 2.4), rand(-d / 2.4, d / 2.4))); m.rotation.set(rand(-.2, .2), rand(0, TAU), rand(-.2, .2)); rub.add(m); } G.scene.add(rub);
  const at = V3(h.cx, h.base + 2, h.cz);
  for (let i = 0; i < 4; i++) puff(V3(X(rand(-w / 2, w / 2), rand(-d / 2, d / 2)), h.base + rand(.5, hh), Z(rand(-w / 2, w / 2), rand(-d / 2, d / 2))), 10, pick([0xd8d0c0, 0xc0b8a8, 0xe8e0d0]), { sp: 6, up: 3 });
  sparks(at, 16, [h.col, h.roof, 0xffffff], 9);
  sfx('crash', { pos: at, v: 1 }); sfx('boom', { pos: at, v: .8 }); shake(1); v.vel.multiplyScalar(.55);
  comboAdd('HOUSE DEMOLISHED!', 500, at.clone().add(V3(0, 5, 0)));
  if (typeof addHeat === 'function') addHeat(2.5, 'Property damage', at);
  S.st.houses = (S.st.houses || 0) + 1;
}
function houseMend(h) {
  h.broken = 0; for (const r of h.ranges) propShow({ b: r.b, s: r.s, e: r.e, x: h.cx, y: h.base, z: h.cz, orig: r.orig }, true);
  h.box.y0 += 100; h.box.y1 += 100; if (h.box.col) h.box.col.setEnabled(true); if (h.rubble) { G.scene.remove(h.rubble); h.rubble = null; }
}
DD.houseAim = (x = 0, z = 0) => {
  const v = G.myVehicle, h = SMASH.houses.filter(q => !q.broken).sort((a, b) => Math.hypot(a.cx - x, a.cz - z) - Math.hypot(b.cx - x, b.cz - z))[0]; if (!h || !v) return null;
  const fx = Math.sin(h.ry), fz = Math.cos(h.ry), sx = h.cx + fx * (h.d / 2 + 14), sz = h.cz + fz * (h.d / 2 + 14);
  if (G.player.state !== 'drive') enterVehicle(v);
  v.pos.set(sx, groundAt(sx, sz, 60) + .05, sz); v.yaw = h.ry + Math.PI; v.pitch = v.roll = 0; v.vel.set(-fx * 18, 0, -fz * 18);
  return { x: h.cx, z: h.cz, houses: SMASH.houses.length };
};
