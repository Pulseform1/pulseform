// Physics: Rapier runs the loose packages, hazards (beach balls, carts, ducks) and ragdolls. The player, vehicles and traffic
// are kinematic bodies moved by our own controllers, so they shove dynamic things around but feel tight to drive.
const PH = { world: null, step: 1 / 60, acc: 0, G: 22, rag: [], kin: [] };
const GRP = { STATIC: 1, PKG: 2, HAZ: 4, RAG: 8, KIN: 16 };
const groups = (member, filter) => ((member << 16) | filter) >>> 0;
const HF = { n: 150, size: 600, flip: false };
function initPhysics() {
  const R = RAP, w = PH.world = new R.World({ x: 0, y: -PH.G, z: 0 });
  w.timestep = PH.step = G.quality && G.quality.id === 'low' ? 1 / 30 : 1 / 60;
  const fixed = PH.fixed = w.createRigidBody(R.RigidBodyDesc.fixed());
  const n = HF.n, hs = new Float32Array((n + 1) * (n + 1));
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const z = -HF.size / 2 + i * HF.size / n, x = -HF.size / 2 + j * HF.size / n;
    hs[i + j * (n + 1)] = terrainH(x, z);
  }
  const sg = groups(GRP.STATIC, GRP.PKG | GRP.HAZ | GRP.RAG);
  w.createCollider(R.ColliderDesc.heightfield(n, n, hs, { x: HF.size, y: 1, z: HF.size }).setCollisionGroups(sg).setFriction(.8), fixed);
  // poles, hydrants, bins and tree trunks only block the player and vehicles (our own grid), not Rapier bodies
  for (const b of W.boxes) {
    if (b.kind === 'pole' || b.kind === 'tree') continue;
    if (b.kind === 'wall') { w.createCollider(R.ColliderDesc.cuboid((b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, (b.z1 - b.z0) / 2).setTranslation((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2).setCollisionGroups(sg), fixed); continue; }
    b.col = w.createCollider(R.ColliderDesc.cuboid((b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, (b.z1 - b.z0) / 2).setTranslation((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2).setCollisionGroups(sg).setFriction(.7), fixed);
  }
  for (const d of W.decks) {
    const len = d.a1 - d.a0, ang = Math.atan2(d.yB - d.yA, len), hl = Math.hypot(len, d.yB - d.yA) / 2, mid = (d.a0 + d.a1) / 2, my = (d.yA + d.yB) / 2;
    const q = d.axis === 'x' ? tmpQ.setFromAxisAngle(tmpV.set(0, 0, 1), ang) : tmpQ.setFromAxisAngle(tmpV.set(1, 0, 0), -ang);
    const off = tmpV2.set(0, -d.th / 2, 0).applyQuaternion(q);
    const cd = d.axis === 'x' ? R.ColliderDesc.cuboid(hl, d.th / 2, d.hw) : R.ColliderDesc.cuboid(d.hw, d.th / 2, hl);
    cd.setTranslation((d.axis === 'x' ? mid : d.c) + off.x, my + off.y, (d.axis === 'x' ? d.c : mid) + off.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }).setCollisionGroups(sg).setFriction(.7);
    w.createCollider(cd, fixed);
  }
  w.step();
}
// most of the time nothing loose is moving (no parcels in the air, no ragdolls, no beach balls), and stepping the whole
// world for a dozen kinematic cars is wasted work. Then the kinematic bodies are just placed where they are going.
// While everything loose is asleep the world still steps now and then so a car driving into a parcel wakes it up.
function physStep() {
  const w = PH.world; let dyn = 0, awake = 0;
  w.bodies.forEach(b => { if (b.isDynamic()) { dyn++; if (!b.isSleeping()) awake++; } });
  PH.idle = awake ? 0 : (PH.idle || 0) + 1;
  if (awake || (dyn && PH.idle % 3 === 0)) { w.step(); return; }
  w.bodies.forEach(b => { if (b.isKinematic()) { b.setTranslation(b.nextTranslation(), false); b.setRotation(b.nextRotation(), false); } });
}
// a moving solid (player, vehicle, traffic car) that pushes dynamic bodies
function kinBody(shape, dims) {
  const R = RAP, b = PH.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
  const cd = shape === 'capsule' ? R.ColliderDesc.capsule(dims[0], dims[1]) : R.ColliderDesc.cuboid(dims[0], dims[1], dims[2]);
  cd.setCollisionGroups(groups(GRP.KIN, GRP.PKG | GRP.HAZ | GRP.RAG)).setFriction(.6);
  PH.world.createCollider(cd, b);
  return b;
}
function kinMove(b, x, y, z, yaw, pitch = 0, roll = 0) {
  if (!b) return;
  b.setNextKinematicTranslation({ x, y, z });
  tmpE.set(pitch, yaw, roll, 'YXZ'); tmpQ.setFromEuler(tmpE);
  b.setNextKinematicRotation({ x: tmpQ.x, y: tmpQ.y, z: tmpQ.z, w: tmpQ.w });
}
function removeBody(b) { if (b && PH.world) { try { PH.world.removeRigidBody(b); } catch (e) {} } }
function physCheck() {
  // checks that the heightfield lines up with terrainH (used by the tests)
  const R = RAP, out = [];
  for (const [x, z] of [[-225, -190], [-200, -150], [0, 0], [-14, 110], [240, 40]]) {
    const ray = new R.Ray({ x, y: 60, z }, { x: 0, y: -1, z: 0 });
    const hit = PH.world.castRay(ray, 200, true);
    out.push([x, z, +terrainH(x, z).toFixed(2), hit ? +(60 - (hit.timeOfImpact !== undefined ? hit.timeOfImpact : hit.toi)).toFixed(2) : null]);
  }
  return out;
}

// ragdolls: a rig's limbs become rigid bodies linked by ball joints until the character gets back up
function ragdoll(rig, vel, spin) {
  const R = RAP, w = PH.world, parts = [];
  rig.root.updateMatrixWorld(true);
  const mk = (obj, shape, dims, off) => {
    obj.updateMatrixWorld(true);
    const p = V3(), q = new T.Quaternion(), s = V3(); obj.matrixWorld.decompose(p, q, s);
    const c = V3(...off).applyQuaternion(q).add(p);
    const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(c.x, c.y, c.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
      .setLinvel(vel.x + rand(-1, 1), vel.y + rand(0, 1), vel.z + rand(-1, 1)).setAngvel({ x: rand(-spin, spin), y: rand(-spin, spin), z: rand(-spin, spin) }).setLinearDamping(.15).setAngularDamping(.6).setCcdEnabled(true));
    const cd = shape === 'ball' ? R.ColliderDesc.ball(dims[0]) : R.ColliderDesc.capsule(dims[0], dims[1]);
    cd.setCollisionGroups(groups(GRP.RAG, GRP.STATIC | GRP.PKG | GRP.HAZ | GRP.KIN)).setFriction(.9).setRestitution(.25).setDensity(1.2);
    w.createCollider(cd, b);
    const rec = { obj, b, off: V3(...off) };
    parts.push(rec);
    return rec;
  };
  const P = rig.p;
  const torso = mk(P.body, 'capsule', [.22, .36], [0, 0, 0]);
  const head = mk(P.head, 'ball', [.36], [0, .3, 0]);
  const limbs = [mk(P.armL, 'capsule', [.16, .11], [0, -.26, 0]), mk(P.armR, 'capsule', [.16, .11], [0, -.26, 0]), mk(P.legL, 'capsule', [.14, .13], [0, -.24, 0]), mk(P.legR, 'capsule', [.14, .13], [0, -.24, 0])];
  const joints = [];
  const link = (a, child) => {
    // joint at the child's pivot: in the child frame it is -off, in the torso frame we compute it from world positions
    const pw = V3(); child.obj.getWorldPosition(pw);
    const ta = a.b.translation(), tq = a.b.rotation(), inv = new T.Quaternion(tq.x, tq.y, tq.z, tq.w).invert();
    const la = pw.clone().sub(V3(ta.x, ta.y, ta.z)).applyQuaternion(inv);
    const lb = child.off.clone().multiplyScalar(-1);
    joints.push(w.createImpulseJoint(R.JointData.spherical({ x: la.x, y: la.y, z: la.z }, { x: lb.x, y: lb.y, z: lb.z }), a.b, child.b, true));
  };
  link(torso, head); for (const l of limbs) link(torso, l);
  const rd = { rig, parts, joints, torso, t: 0 };
  PH.rag.push(rd);
  return rd;
}
const _rm = new T.Matrix4(), _rp = V3(), _rq = new T.Quaternion(), _rinv = new T.Matrix4();
function ragdollSync(rd) {
  const rig = rd.rig, root = rig.root;
  // place the root so the body mesh sits where the torso body is
  const tb = rd.torso.b, t = tb.translation(), r = tb.rotation();
  _rq.set(r.x, r.y, r.z, r.w);
  const bodyLocal = rig.p.body;
  _rm.compose(_rp.set(t.x, t.y, t.z), _rq, tmpV2.set(1, 1, 1));
  bodyLocal.updateMatrix();
  _rinv.copy(bodyLocal.matrix).invert();
  _rm.multiply(_rinv);
  if (root.parent && root.parent !== G.scene) { root.parent.updateMatrixWorld(true); _rm.premultiply(tmpM.copy(root.parent.matrixWorld).invert()); }
  _rm.decompose(root.position, root.quaternion, tmpV3);
  root.updateMatrixWorld(true);
  for (const p of rd.parts) {
    if (p === rd.torso) continue;
    const bt = p.b.translation(), br = p.b.rotation();
    _rq.set(br.x, br.y, br.z, br.w);
    _rp.set(bt.x, bt.y, bt.z).sub(tmpV.copy(p.off).applyQuaternion(_rq));
    _rm.compose(_rp, _rq, tmpV2.set(1, 1, 1));
    p.obj.parent.updateMatrixWorld(true);
    _rm.premultiply(_rinv.copy(p.obj.parent.matrixWorld).invert());
    _rm.decompose(p.obj.position, p.obj.quaternion, tmpV3);
  }
}
function ragdollEnd(rd) {
  for (const j of rd.joints) { try { PH.world.removeImpulseJoint(j, true); } catch (e) {} }
  for (const p of rd.parts) removeBody(p.b);
  rd.parts.length = 0; rd.joints.length = 0;
  const i = PH.rag.indexOf(rd); if (i >= 0) PH.rag.splice(i, 1);
}
const ragdollPos = rd => { const t = rd.torso.b.translation(); return V3(t.x, t.y, t.z); };
const ragdollSpeed = rd => { const v = rd.torso.b.linvel(); return Math.hypot(v.x, v.y, v.z); };
