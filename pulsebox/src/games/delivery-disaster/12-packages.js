// Packages and jobs: physical parcels (Rapier bodies while loose), the warehouse job board, delivery zones and pay.
let PKG_ID = 1, JOB_ID = 1;
const PK = { list: [], pool: {}, beacons: [], customers: new Map() };
const PKM = {};
const pkm = (c, o) => PKM[c] || (PKM[c] = M(Object.assign({ color: c }, o || {})));
function pkgModel(type) {
  const t = PKG[type], g = new T.Group(), [sx, sy, sz] = t.size;
  const add = (geo, c, x, y, z, a = 1, b = a, d = a, rx = 0, ry = 0, rz = 0, o) => { const m = new T.Mesh(geo, pkm(c, o)); m.position.set(x, y, z); m.scale.set(a, b, d); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
  switch (type) {
    case 'box': add(roundedBox(sx, sy, sz, .06, 1), 0xc9915a, 0, 0, 0); add(BX, 0xe8c48a, 0, sy / 2, 0, .16, .02, sz + .01); add(BX, 0xe8c48a, 0, 0, sz / 2, .16, sy + .01, .02); add(BX, 0xffffff, sx * .22, 0, sz / 2 + .01, .2, .14, .01); break;
    case 'pizza': add(roundedBox(sx, sy, sz, .04, 1), 0xffffff, 0, 0, 0); add(cylGeo(16), 0xf0533a, 0, sy / 2, 0, .28, .01, .28); add(cylGeo(16), 0xffc94a, 0, sy / 2 + .005, 0, .2, .01, .2); add(BX, 0xf0533a, 0, 0, sz / 2, sx * .9, .04, .01); break;
    case 'fragile': add(roundedBox(sx, sy, sz, .08, 1), 0xbfe9ff, 0, 0, 0, 1, 1, 1, 0, 0, 0, { rough: .2 }); add(BX, 0xf0533a, 0, .05, 0, sx + .01, .12, sz + .01); add(coneGeo(10), 0xffffff, 0, sy / 2 + .18, 0, .14, .22, .14, Math.PI); add(cylGeo(6), 0xffffff, 0, sy / 2 + .03, 0, .02, .1, .02); break;
    case 'heavy': add(roundedBox(sx, sy, sz, .08, 1), 0x6a7088, 0, 0, 0, 1, 1, 1, 0, 0, 0, { rough: .4, metal: .4 }); for (let i = 0; i < 5; i++) add(BX, i % 2 ? 0x1d2347 : 0xffd23f, -sx / 2 + (i + .5) * sx / 5, sy * .35, sz / 2 + .005, sx / 5, .12, .02); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(sphereGeo(6), 0xb9bfcc, x * sx * .38, y * sy * .38, sz / 2, .05); break;
    case 'bouncy': add(sphereGeo(16), 0xff6fae, 0, 0, 0, t.ball, t.ball, t.ball); for (let i = 0; i < 6; i++) { const a = i * 1.1, b = i * .7; add(sphereGeo(8), 0xffffff, Math.cos(a) * Math.cos(b) * t.ball, Math.sin(b) * t.ball * .9, Math.sin(a) * Math.cos(b) * t.ball, .1, .1, .1); } break;
    case 'fridge': add(roundedBox(sx, sy * .8, sz, .1, 1), 0xf4f8ff, 0, -sy * .1, 0); add(roundedBox(sx + .04, sy * .25, sz + .04, .08, 1), 0x3aa0ff, 0, sy * .35, 0); add(BX, 0x9fd8ff, 0, 0, sz / 2 + .01, .26, .26, .01); add(sphereGeo(6), 0x4cc95a, sx * .3, sy * .35, sz / 2 + .02, .05, .05, .05, 0, 0, 0, { emissive: 0x2a8a30 }); break;
    case 'furniture': add(roundedBox(sx, sy * .5, sz, .15, 2), 0x8a6cff, 0, -sy * .2, 0); add(roundedBox(sx, sy * .55, sz * .3, .14, 2), 0x8a6cff, 0, sy * .2, -sz * .35); for (const s of [-1, 1]) add(roundedBox(sx * .14, sy * .7, sz, .12, 2), 0x7558e8, s * sx * .43, -sy * .02, 0); for (const s of [-1, 1]) add(roundedBox(sx * .36, sy * .14, sz * .62, .07, 1), 0xb7a6ff, s * sx * .19, sy * .1, sz * .1); add(roundedBox(sx + .05, sy + .05, sz + .05, .2, 1), 0xffffff, 0, 0, 0, 1, 1, 1, 0, 0, 0, { transparent: true, opacity: .18, depthWrite: false }); break;
    case 'cake': add(cylGeo(18), 0xfff1e6, 0, -sy * .3, 0, .4, sy * .4, .4); add(cylGeo(18), 0xffc6de, 0, sy * .05, 0, .3, sy * .3, .3); add(cylGeo(18), 0xfff1e6, 0, sy * .3, 0, .2, sy * .22, .2); add(torusGeo(.4, .04), 0xff6fae, 0, -sy * .12, 0, 1, 1, 1, Math.PI / 2); add(sphereGeo(8), 0xe63946, 0, sy * .48, 0, .07); add(cylGeo(16), 0xdfe6f0, 0, -sy * .5, 0, .46, .03, .46); break;
    case 'trophy': add(cylGeo(14), 0x6b4a2e, 0, -sy * .42, 0, .34, sy * .16, .34); add(cylGeo(10), 0xffcc33, 0, -sy * .2, 0, .08, sy * .3, .08, 0, 0, 0, { metal: .7, rough: .25 }); add(cylGeo(18, 1.5), 0xffcc33, 0, sy * .18, 0, .26, sy * .45, .26, 0, 0, 0, { metal: .7, rough: .25 }); for (const s of [-1, 1]) add(torusGeo(.14, .035), 0xffcc33, s * .38, sy * .2, 0, 1, 1, 1, 0, 0, 0, { metal: .7, rough: .25 }); add(sphereGeo(8), 0xfff2a0, 0, sy * .45, 0, .08); break;
    case 'fishtank': add(roundedBox(sx, sy, sz, .06, 1), 0xbfeeff, 0, 0, 0, 1, 1, 1, 0, 0, 0, { transparent: true, opacity: .45, depthWrite: false }); add(BX, 0x3aa0ff, 0, -sy * .08, 0, sx * .92, sy * .72, sz * .88, 0, 0, 0, { transparent: true, opacity: .55, depthWrite: false }); add(sphereGeo(8), 0xff8a1f, sx * .15, 0, 0, .12, .08, .05); add(coneGeo(4), 0xff8a1f, sx * .02, 0, 0, .07, .1, .03, 0, 0, Math.PI / 2); add(BX, 0x2b2d42, 0, sy * .52, 0, sx + .04, .06, sz + .04); add(sphereGeo(6), 0x4cc95a, -sx * .3, -sy * .35, 0, .08, .2, .06); break;
    case 'mystery': add(roundedBox(sx, sy, sz, .08, 1), 0xb04cff, 0, 0, 0); add(BX, 0xffd23f, 0, 0, 0, sx + .01, sy + .01, .12); add(BX, 0xffd23f, 0, 0, 0, .12, sy + .01, sz + .01); add(torusGeo(.12, .04, Math.PI * 1.4), 0xffffff, 0, sy / 2 + .2, 0, 1, 1, 1, 0, 0, -Math.PI * .2); add(sphereGeo(6), 0xffffff, 0, sy / 2 + .02, 0, .04); break;
  }
  const arrow = add(coneGeo(8), 0xffd23f, 0, sy / 2 + .9, 0, .18, .35, .18, Math.PI, 0, 0, { emissive: 0x806000 }); arrow.castShadow = false; arrow.name = 'arrow';
  return g;
}
function newPkg(type, job) {
  const pool = PK.pool[type] || (PK.pool[type] = []);
  const mesh = pool.pop() || pkgModel(type);
  G.scene.add(mesh); mesh.visible = true;
  const p = { id: PKG_ID++, type, job, state: 'loose', mesh, body: null, cond: 100, heat: 1, cold: job ? job.cold : 0, veh: null, slot: 0, pv: V3(), owner: myId(), myst: null, spilled: false, tilted: false, handOnly: true, pickT: 0, hitT: 0, net: null, sleepT: 0 };
  PK.list.push(p);
  return p;
}
function freePkg(p) {
  if (p.body) { removeBody(p.body); p.body = null; }
  if (p.veh) p.veh.unload(p);
  G.scene.remove(p.mesh); (PK.pool[p.type] = PK.pool[p.type] || []).push(p.mesh);
  const i = PK.list.indexOf(p); if (i >= 0) PK.list.splice(i, 1);
  if (G.player && G.player.held === p) G.player.held = null;
  p.state = 'gone';
}
// make a package a loose physics body
function pkgLoose(p, pos, vel, quat) {
  const R = RAP, t = PKG[p.type];
  if (p.body) removeBody(p.body);
  if (p.veh) { const v = p.veh; const i = v.cargo.indexOf(p); if (i >= 0) v.cargo.splice(i, 1); p.veh = null; v.relayout(); }
  p.state = 'loose'; p.mesh.visible = true;
  const q = quat || p.mesh.quaternion;
  const bd = R.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setLinvel(vel.x, vel.y, vel.z).setAngvel({ x: rand(-2, 2), y: rand(-2, 2), z: rand(-2, 2) }).setLinearDamping(.08).setAngularDamping(.4).setCcdEnabled(true);
  if (p.myst === 'floaty') bd.setGravityScale(-.08);
  const b = p.body = PH.world.createRigidBody(bd);
  const [sx, sy, sz] = t.size;
  const cd = t.ball ? R.ColliderDesc.ball(t.ball) : R.ColliderDesc.roundCuboid(sx / 2 - .04, sy / 2 - .04, sz / 2 - .04, .04);
  cd.setMass(t.mass).setRestitution(G.eventId === 'bouncy' ? .95 : t.rest).setFriction(t.ball ? .5 : .75).setCollisionGroups(groups(GRP.PKG, GRP.STATIC | GRP.PKG | GRP.HAZ | GRP.RAG | GRP.KIN));
  PH.world.createCollider(cd, b);
  p.pv.set(vel.x, vel.y, vel.z); p.hitT = .15; p.sleepT = 0;
}
function pkgFreeze(p) { if (p.body) { const t = p.body.translation(), r = p.body.rotation(); p.mesh.position.set(t.x, t.y, t.z); p.mesh.quaternion.set(r.x, r.y, r.z, r.w); removeBody(p.body); p.body = null; } }
function damagePkg(p, amt, why) {
  if (p.state === 'gone' || p.state === 'delivered' || amt <= 0) return;
  const t = PKG[p.type];
  let d = amt * t.frag * (1 - up('wrap') * .18) * (why === 'tilt' ? 1 / t.frag : 1);
  if (why === 'wet' && t.ball) d *= .2;
  if (G.eventId === 'bouncy' && why === 'hit') d *= .4;
  p.cond = Math.max(0, p.cond - d);
  if (why === 'tilt') p.tilted = true;
  if (d > 4 && why === 'hit') { if (p.type === 'fragile') sfx('glass', { pos: p.mesh.position, v: .5 }); bus.emit('pkgHit', p, d); }
  if (p.myst === 'confetti' && d > 2) confetti(p.mesh.position, 12);
  if (p.cond <= 0) pkgDestroyed(p);
}
function pkgDestroyed(p) {
  const pos = p.mesh.position.clone();
  sfx(p.type === 'fragile' ? 'glass' : 'crash', { pos, v: 1 });
  puff(pos, 14, p.type === 'pizza' ? [0xf0533a, 0xffc94a] : p.type === 'fridge' ? [0xffc6de, 0xffffff] : [0xc9915a, 0xe8c48a], { sp: 3 });
  const job = p.job;
  if (job && job.state === 'active') { jobFail(job, p.type === 'fragile' ? 'Smashed to bits!' : p.type === 'fridge' ? 'It melted into a puddle.' : 'Totally wrecked!'); }
  freePkg(p);
}
// called every physics step
function updatePackages(dt) {
  const pl = G.player;
  for (let i = PK.list.length - 1; i >= 0; i--) {
    const p = PK.list[i], t = PKG[p.type];
    if (p.net && p.net.remote) { netPkgApply(p, dt); continue; }
    if (p.job && p.job.state === 'active' && G.mode !== 'free') {
      if (t.hot) p.heat = Math.max(0, p.heat - dt / (p.job.tl * 1.25 || 120));
      if (t.cold) { p.cold -= dt; if (p.cold < 0) damagePkg(p, dt * 4, 'melt'); }
    }
    if (p.state === 'loose' && p.body) {
      const b = p.body, tr = b.translation(), ro = b.rotation(), v = b.linvel();
      p.mesh.position.set(tr.x, tr.y, tr.z); p.mesh.quaternion.set(ro.x, ro.y, ro.z, ro.w);
      const gs = p.myst === 'floaty' ? -.08 : 1;
      const dvx = v.x - p.pv.x, dvy = v.y - (p.pv.y - PH.G * G.gravity * gs * dt), dvz = v.z - p.pv.z, dv = Math.hypot(dvx, dvy, dvz);
      p.pv.set(v.x, v.y, v.z);
      if (p.hitT > 0) p.hitT -= dt; else if (dv > 4.2) { damagePkg(p, (dv - 4.2) * 5.5, 'hit'); if (dv > 6) sfx(t.ball ? 'boing' : 'impact', { pos: p.mesh.position, v: clamp(dv / 14, .2, .8), p: t.ball ? 1.4 : 1.6 }); p.hitT = .08; }
      if (t.upright) { tmpV.set(0, 1, 0).applyQuaternion(p.mesh.quaternion); if (tmpV.y < .75) damagePkg(p, dt * 30, 'tilt'); }
      if (G.eventId === 'wind') b.applyImpulse({ x: U.windDir.value.x * t.mass * dt * 9 / (1 + t.mass * .05), y: 0, z: U.windDir.value.y * t.mass * dt * 9 / (1 + t.mass * .05) }, true);
      if (p.myst === 'chicken' && Math.random() < dt * .5) { b.applyImpulse({ x: rand(-1, 1) * t.mass * 2, y: t.mass * 4, z: rand(-1, 1) * t.mass * 2 }, true); sfx('cluck', { pos: p.mesh.position }); }
      // water: float and drift
      if (tr.y < W.water + .1 && terrainH(tr.x, tr.z) < W.water) {
        const sub = clamp(W.water + .1 - tr.y, 0, 1);
        b.applyImpulse({ x: (tr.x > 236 ? .3 : .6) * t.mass * dt, y: PH.G * t.mass * dt * (1 + sub * 1.6) * (t.mass > 30 ? .7 : 1), z: 0 }, true);
        b.setLinvel({ x: v.x * .98, y: v.y * .9, z: v.z * .98 }, true);
        if (!p.splash) { p.splash = true; sfx('splash', { pos: p.mesh.position, v: .6 }); puff(p.mesh.position, 6, 0xffffff, { sp: 2 }); }
        damagePkg(p, dt * 1.5, 'wet');
      } else p.splash = false;
      if (tr.y < -12 || Math.abs(tr.x) > 420 || Math.abs(tr.z) > 330) { pkgLost(p); continue; }
    } else if (p.state === 'held') {
      const h = pl.held === p ? pl : null;
      if (h) holdPose(p, h);
    } else if (p.state === 'cargo' && p.veh) {
      const v = p.veh, idx = v.cargo.indexOf(p);
      p.mesh.visible = v.mdl.cargoVisible;
      v.slotWorld(idx, p.mesh.position);
      p.mesh.quaternion.copy(v.mdl.group.quaternion);
      if (v.mdl.cargoVisible) p.mesh.position.y += Math.abs(v.sv) * .02;
    }
    const ar = p.mesh.getObjectByName('arrow');
    if (ar) { ar.visible = p.state === 'loose' && !!p.job && p.job.state === 'active'; if (ar.visible) { ar.position.y = t.size[1] / 2 + .9 + Math.sin(G.clock * 4 + p.id) * .15; ar.quaternion.copy(p.mesh.quaternion).invert(); ar.rotateX(Math.PI); } }
    if (p.myst === 'disco' && Math.random() < dt * 4) confetti(p.mesh.position, 2);
  }
}
function holdPose(p, pl) {
  const t = PKG[p.type], big = t.size[0] > 1.2 || t.mass > 30;
  const f = Math.sin(pl.yaw), c = Math.cos(pl.yaw), fwd = big ? .95 : .7;
  const bob = Math.sin(pl.rig.phase * 2) * .04 * clamp(pl.hspeed / 5, 0, 1);
  p.mesh.position.set(pl.pos.x + f * fwd, pl.pos.y + (big ? 1.05 : 1.25) + t.size[1] / 2 + bob, pl.pos.z + c * fwd);
  tmpE.set(Math.sin(G.clock * 7) * .03 * clamp(pl.hspeed / 5, 0, 1), pl.yaw, Math.sin(G.clock * 5) * .04 * clamp(pl.hspeed / 5, 0, 1));
  p.mesh.quaternion.setFromEuler(tmpE);
}
function pkgLost(p) {
  const job = p.job;
  if (p.owner !== myId() && NET.active) { freePkg(p); return; }
  if (job && job.state === 'active') {
    p.cond = Math.max(5, p.cond - 30);
    toast(`${PKG[p.type].name} lost! A spare was sent back to the depot (-30%).`, 'bad', '📦');
    pkgLoose(p, V3(W.dock.x + rand(-3, 3), 2, W.dock.z + rand(-2, 2)), V3());
  } else freePkg(p);
}

// ---------- jobs ----------
const CHALLENGES = {
  gentle: { text: 'Gentle hands: arrive in 90%+ condition', bonus: .3, ok: (j, p) => p.cond >= 90 },
  speedy: { text: 'Express: deliver in the first 60% of the time', bonus: .35, ok: (j, p, el) => !j.tl || el <= j.tl * .6 },
  foot: { text: 'Hand delivery: never load it in a vehicle', bonus: .45, ok: (j, p) => p.handOnly },
  flat: { text: 'Keep it flat: no tilting the pizza', bonus: .4, ok: (j, p) => !p.tilted },
  nospill: { text: 'No spills: never let it fly out of a vehicle', bonus: .3, ok: (j, p) => !p.spilled },
  special: { text: '', bonus: .5, ok: () => true },
  chaos: { text: 'Chaos courier: deliver during a chaos event', bonus: .4, ok: () => !!G.eventId }
};
// harder jobs pay a lot more: pay multiplier by difficulty stars
const STAR_PAY = [1, 1, 1.4, 1.9, 2.6, 3.6];
// raise a job's difficulty by n stars and scale its pay to match
function bumpStars(j, n) { const s0 = j.stars, s1 = clamp(s0 + n, 1, 5); j.base = Math.round(j.base * STAR_PAY[s1] / STAR_PAY[s0]); j.stars = s1; return j; }
function unlockedTypes() { const L = lvl(); return PKG_IDS.filter(k => PKG[k].lvl <= L); }
function unlockedDests() { const L = lvl(); return W.dests.filter(d => DISTRICTS[d.dist] && DISTRICTS[d.dist].lvl <= L && d.dist !== 'warehouse'); }
function makeJob(r) {
  r = r || Math.random;
  const types = unlockedTypes(), dests = unlockedDests();
  const w = types.map(k => k === 'box' ? 3 : k === 'pizza' ? 2 : 1.3), tot = w.reduce((a, b) => a + b, 0);
  let x = r() * tot, type = types[0];
  for (let i = 0; i < types.length; i++) { x -= w[i]; if (x <= 0) { type = types[i]; break; } }
  let dest = dests[Math.floor(r() * dests.length)];
  if (type === 'furniture' && dest.special) dest = dests.find(d => !d.special) || dest;
  const dist = Math.hypot(dest.x - W.dock.x, dest.z - W.dock.z), D = DISTRICTS[dest.dist], t = PKG[type];
  const tl = Math.round((28 + dist / 6.5) * (type === 'pizza' ? .85 : 1) * (1 + up('express') * .2) * (dest.special ? 1.25 : 1));
  let ch = dest.special ? 'special' : pick(type === 'pizza' ? ['flat', 'speedy', 'gentle'] : ['gentle', 'speedy', 'foot', 'nospill', 'chaos', 'gentle']);
  if (ch === 'foot' && dist > 160) ch = 'speedy';
  const base = Math.round((30 + dist * .34) * t.pay * D.pay * (dest.special ? 1.3 : 1));
  const stars = clamp(Math.round(1 + dist / 140 + (t.frag > 2 || t.mass > 30 ? 1 : 0) + (D.pay > 1.3 ? 1 : 0) + (dest.special ? 1 : 0)), 1, 5);
  return { id: JOB_ID++, type, dest, dist, base: Math.round(base * STAR_PAY[stars]), tl, cold: tl * 1.15, ch, chText: dest.special || CHALLENGES[ch].text, stars, state: 'board', t0: 0, pkg: null, owner: null, net: false };
}
function refillBoard() {
  if (NET.active) return;
  G.board = G.board.filter(j => j.state === 'board');
  while (G.board.length < 8) G.board.push(makeBoardJob());
  G.board.sort((a, b) => a.stars - b.stars);
}
const maxJobs = () => 2 + up('board');
const activeJobs = () => G.jobs.filter(j => j.state === 'active');
function acceptJob(job) {
  if (NET.active) { NET.send({ t: 'take', id: job.id }); return true; }
  if (activeJobs().length >= maxJobs()) { toast(`Your board holds ${maxJobs()} jobs. Upgrade it in the Shop.`, 'bad', '📋'); sfx('error'); return false; }
  job.state = 'active'; job.t0 = G.clock; G.jobs.push(job);
  G.board.splice(G.board.indexOf(job), 1);
  spawnJobPkg(job);
  autoLoad(job);
  jobAccepted(job);
  refillBoard(); sfx('ui');
  G.track = job;
  return true;
}
// easy loading: a new job's package goes straight into your vehicle when it fits (not for hand-delivery or runaway jobs)
function autoLoad(job) {
  const p = job.pkg, v = G.myVehicle;
  if (!p || !v || job.runaway || job.ch === 'foot') return false;
  pkgFreeze(p);
  if (v.load(p) !== 'ok') { pkgLoose(p, p.mesh.position.clone(), V3(0, -1, 0)); return false; }
  p.handOnly = false; job.autoLoaded = true; return true;
}
function spawnJobPkg(job) {
  const p = newPkg(job.type, job); job.pkg = p;
  const n = PK.list.filter(q => q.state === 'loose' && Math.hypot(q.mesh.position.x - W.dock.x, q.mesh.position.z - W.dock.z) < 6).length;
  let pos = V3(W.dock.x - 3.5 + (n % 4) * 2.3, .9 + Math.floor(n / 4) * 1.1, W.dock.z - 1 + (n % 2) * .8);
  if (job.runaway) { pos = V3(job.from[0], groundAt(job.from[0], job.from[1], 60) + 1, job.from[1]); p.runaway = true; toast('A parcel escaped up Mansion Hill! Catch it!', '', '🏃'); }
  p.mesh.position.copy(pos); p.mesh.quaternion.identity();
  pkgLoose(p, pos, V3(0, -1, 0)); p.hitT = .6;
  puff(pos, 6, 0xffffff);
  return p;
}
function jobFail(job, why) {
  job.state = 'failed'; jobFailed(job);
  toast(`Job failed: ${why}`, 'bad', '💥'); sfx('lost');
  removeCustomer(job);
  if (NET.active && job.net) NET.send({ t: 'fail', id: job.id });
  G.jobs = G.jobs.filter(j => j !== job);
  if (G.track === job) G.track = activeJobs()[0] || null;
}
function checkDeliveries() {
  for (const job of activeJobs()) {
    const p = job.pkg; if (!p || p.state === 'gone') continue;
    if (p.net && p.net.remote) continue;
    const d = job.dest;
    const P = G.player, onFoot = P && P.state === 'walk', pd = P ? Math.hypot(P.pos.x - d.x, P.pos.z - d.z) : 99, pNear = onFoot && pd < 5.5 && Math.abs(P.pos.y - d.y) < 4;
    if (p.state === 'cargo') {
      // pull up near the customer and slow down, or walk up to them while the parcel is still in your vehicle:
      // either way it is handed over (the van has to be parked somewhere close by)
      const v = p.veh; if (!v) continue;
      const vd = Math.hypot(v.pos.x - d.x, v.pos.z - d.z);
      const byVan = P && P.state === 'drive' && P.vehicle === v && vd < 15 && Math.abs(v.pos.y - d.y) < 6 && v.speed < 6;
      const walked = pNear && vd < 90;
      if (byVan || walked) { v.unload(p); p.mesh.position.set(d.x, d.y + 1, d.z); deliver(job, p); }
      continue;
    }
    if (p.state === 'held' && pNear) { deliver(job, p); continue; }
    const pos = p.mesh.position, dist = Math.hypot(pos.x - d.x, pos.z - d.z);
    if (dist < 4.5 && Math.abs(pos.y - d.y) < 3.5) deliver(job, p);
  }
}
function payFor(job, p, elapsed) {
  const t = PKG[job.type];
  const condF = .35 + .65 * p.cond / 100;
  const timed = MODES[G.mode] && MODES[G.mode].jobTimers;
  const speedF = !timed || !job.tl ? 1 : elapsed > job.tl ? .5 : clamp(1.3 - .6 * elapsed / job.tl, .55, 1.3);
  const heatF = t.hot ? .6 + .4 * p.heat : 1;
  const ch = CHALLENGES[job.ch], chOk = ch.ok(job, p, elapsed);
  const myst = job.type === 'mystery' ? (job.mystMul || (job.mystMul = pick([.6, 1, 1.4, 2, 2.6]))) : 1;
  const modeM = (MODES[G.mode] && MODES[G.mode].payMult) || 1;
  const nightF = 1 + .2 * smooth(.3, .7, U.night.value), tossF = p.thrown && p.state === 'loose' ? 1.25 : 1;
  const total = Math.round(job.base * condF * speedF * heatF * myst * nightF * tossF * extraPay(job) * karmaPay() * (1 + up('logo') * .1) * modeM * (1 + (chOk ? ch.bonus : 0)));
  const stars = 1 + (p.cond >= 85 ? 1 : 0) + (speedF >= 1 ? 1 : 0);
  return { total, condF, speedF, heatF, chOk, ch, myst, stars, modeM, nightF, tossF };
}
function deliver(job, p) {
  const elapsed = G.clock - job.t0, pay = payFor(job, p, elapsed);
  if (pay.tossF > 1) { comboAdd('DOORSTEP TOSS', 220, p.mesh.position.clone().add(V3(0, 2, 0))); achieve('toss'); }
  if (NET.active && job.net) {
    NET.pending.set(job.id, { job, p: { cond: p.cond, heat: p.heat, pickT: p.pickT, type: p.type, tilted: p.tilted, handOnly: p.handOnly, spilled: p.spilled }, pay });
    NET.send({ t: 'deliver', id: job.id, cond: Math.round(p.cond), heat: +p.heat.toFixed(2), ch: pay.chOk ? 1 : 0 });
    job.state = 'pending'; deliveredFx(job, p); freePkg(p); G.jobs = G.jobs.filter(j => j !== job); if (G.track === job) G.track = activeJobs()[0] || null; return;
  }
  job.state = 'done';
  deliveredFx(job, p);
  awardDelivery(job, p, pay, elapsed);
  freePkg(p);
  G.jobs = G.jobs.filter(j => j !== job);
  if (G.track === job) G.track = activeJobs()[0] || null;
}
function deliveredFx(job, p) {
  const pos = p.mesh.position.clone();
  sfx('deliver'); confetti(pos.clone().add(V3(0, 1, 0)), 40); coinBurst(pos, 8); setTimeout(() => sfx('coin'), 250); setTimeout(() => sfx('cheer'), 120);
  const c = PK.customers.get(job.id); if (c) { c.rig.cheer = 2.5; c.leave = 3.5; }
}
function awardDelivery(job, p, pay, elapsed) {
  const xp = Math.round(12 + pay.total * .18);
  addMoney(pay.total); addXP(xp);
  const r = G.run; if (r) { r.earned += pay.total; r.del++; }
  S.st.del++; S.st.earned += pay.total; S.st.best = Math.max(S.st.best, pay.total);
  if (job.type === 'mystery') S.st.mys++;
  saveSoon();
  showPayCard(job, p, pay, xp);
  jobDelivered(job, p, pay);
  worldPop(job.dest ? V3(job.dest.x, job.dest.y + 2.5, job.dest.z) : G.player.pos, '+' + money(pay.total), 'money', 1.6, 2.2);
  const ach = [[S.st.del >= 1, 'first'], [S.st.del >= 10, 'd10'], [S.st.del >= 50, 'd50'], [S.st.del >= 150, 'd150'], [job.type === 'fragile' && p.cond >= 98, 'perfect'], [job.type === 'pizza' && p.heat >= .8, 'pizza'], [p.pickT && G.clock - p.pickT < 30, 'speedy'], [S.st.mys >= 5, 'mystery'], [job.dest.dist === 'mansion', 'mansion'], [S.st.earned >= 25000, 'rich']];
  for (const [c, id] of ach) if (c) achieve(id);
}
// customers wait at the door of each active job
function updateCustomers(dt) {
  const want = new Set(activeJobs().map(j => j.id));
  for (const j of activeJobs()) {
    if (PK.customers.has(j.id)) continue;
    if (PK.customers.size >= 5) break;
    const rig = getRig(randomLook());
    const d = j.dest; rig.root.position.set(d.x + Math.sin(d.yaw) * -1.6, d.y, d.z + Math.cos(d.yaw) * -1.6); rig.root.rotation.y = d.yaw;
    PK.customers.set(j.id, { rig, job: j, leave: 0 });
  }
  for (const [id, c] of PK.customers) {
    const pl = G.player;
    if (c.leave > 0) { c.leave -= dt; if (c.leave <= 0) { removeCustomer(c.job); continue; } }
    else if (!want.has(id)) { removeCustomer(c.job); continue; }
    const near = pl && Math.hypot(pl.pos.x - c.rig.root.position.x, pl.pos.z - c.rig.root.position.z) < 14;
    if (near && c.rig.wave <= 0 && Math.random() < dt * .5) c.rig.wave = 1.5;
    if (c.sad > 0) c.sad -= dt;
    animRig(c.rig, { speed: 0, grounded: true, sad: c.sad > 0, look: near ? clamp(angDiff(c.rig.root.rotation.y, Math.atan2(pl.pos.x - c.rig.root.position.x, pl.pos.z - c.rig.root.position.z)), -1, 1) : 0 }, dt);
    c.rig.root.position.y = c.job.dest.y + (c.rig.cheer > 0 ? Math.abs(Math.sin(G.clock * 9)) * .4 : 0);
  }
}
function removeCustomer(job) { const c = PK.customers.get(job.id); if (c) { freeRig(c.rig); PK.customers.delete(job.id); } }
// destination beacons
function updateBeacons() {
  const jobs = activeJobs();
  while (PK.beacons.length < jobs.length) {
    const g = new T.Group();
    const beam = new T.Mesh(new T.CylinderGeometry(1.4, 1.4, 60, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .22, depthWrite: false, side: T.DoubleSide }));
    beam.position.y = 30; g.add(beam);
    const ring = new T.Mesh(new T.TorusGeometry(2.8, .14, 6, 32), new T.MeshBasicMaterial({ color: 0xffd23f })); ring.rotation.x = Math.PI / 2; ring.position.y = .2; g.add(ring);
    const mat = new T.Mesh(new T.CircleGeometry(2.8, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .25, depthWrite: false })); mat.position.y = .12; g.add(mat);
    G.scene.add(g); PK.beacons.push({ g, beam, ring, mat });
  }
  PK.beacons.forEach((b, i) => {
    const j = jobs[i]; b.g.visible = !!j; if (!j) return;
    const col = new T.Color(PKG[j.type].col === '#e9f6ff' ? '#3aa0ff' : PKG[j.type].col);
    b.beam.material.color.copy(col); b.ring.material.color.copy(col); b.mat.material.color.copy(col);
    b.g.position.set(j.dest.x, j.dest.y, j.dest.z);
    const tr = G.track === j;
    b.beam.material.opacity = tr ? .3 + Math.sin(G.clock * 4) * .08 : .12;
    b.ring.scale.setScalar(1 + Math.sin(G.clock * 3) * .06); b.ring.rotation.z += .02;
  });
}
// mystery box surprises when first picked up
const MYSTERY = [
  { id: 'floaty', text: 'Helium inside! It floats and you jump higher.' },
  { id: 'bighead', text: 'Your head just got very big.' },
  { id: 'disco', text: 'Disco box! Groovy.' },
  { id: 'chicken', text: 'Something inside is clucking…' },
  { id: 'speedy', text: 'Espresso box! You run much faster.' },
  { id: 'confetti', text: 'Party box: confetti on every bump.' },
  { id: 'lowgrav', text: 'Anti-gravity box: low gravity around you.' }
];
function mysteryOpen(p) {
  if (p.myst) return;
  const m = pick(MYSTERY); p.myst = m.id;
  toast(`Mystery Box: ${m.text}`, '', '❓'); sfx('pop'); confetti(p.mesh.position, 20);
  if (m.id === 'bighead') { G.player.rig.p.head.scale.setScalar(1.8); setTimeout(() => G.player && G.player.rig.p.head.scale.setScalar(1), 25000); }
  if (m.id === 'lowgrav' && !G.eventId) { G.gravity = .4; setTimeout(() => { if (!G.eventId) G.gravity = 1; }, 15000); }
}
