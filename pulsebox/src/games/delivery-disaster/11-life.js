// Town life: traffic on the road grid and highway, pedestrians on the pavements, dogs, birds and ducks,
// and the animated landmarks (ferris wheel, carousel, crane, playground, fountains, boats, chimneys).
const LIFE = { cars: [], peds: [], dogs: [], birds: [], amb: [] };
const dummy = new T.Object3D(), mA = new T.Matrix4(), mB = new T.Matrix4();

// ---------- traffic ----------
function carGeos() {
  const paint = mergeParts([[roundedBox(1.9, .75, 4, .32, 1), mtx(0, .75, 0), 0xffffff], [roundedBox(1.6, .7, 2, .32, 1), mtx(0, 1.35, -.2), 0xffffff]]);
  const det = mergeParts([
    [roundedBox(1.5, .5, .08, .05, 1), mtx(0, 1.4, .82, 0, 1, 1, 1, -.5), 0x3c5a8a], [roundedBox(1.5, .45, .08, .05, 1), mtx(0, 1.4, -1.22, 0, 1, 1, 1, .5), 0x3c5a8a],
    [roundedBox(.06, .45, 1.6, .05, 1), mtx(.81, 1.4, -.2), 0x3c5a8a], [roundedBox(.06, .45, 1.6, .05, 1), mtx(-.81, 1.4, -.2), 0x3c5a8a],
    ...[[.85, 1.25], [-.85, 1.25], [.85, -1.25], [-.85, -1.25]].map(([x, z]) => [cylGeo(14), mtx(x, .38, z, 0, .38, .3, .38, 0, Math.PI / 2), 0x2b2d42]),
    [sphereGeo(6), mtx(.6, .8, 2, 0, .16, .12, .05), 0xfff4c2], [sphereGeo(6), mtx(-.6, .8, 2, 0, .16, .12, .05), 0xfff4c2],
    [sphereGeo(6), mtx(.65, .85, -2, 0, .14, .1, .05), 0xff5a4a], [sphereGeo(6), mtx(-.65, .85, -2, 0, .14, .1, .05), 0xff5a4a],
    [roundedBox(2, .25, .25, .1, 1), mtx(0, .45, 2.02), 0x5a6078], [roundedBox(2, .25, .25, .1, 1), mtx(0, .45, -2.02), 0x5a6078]
  ]);
  return { paint, det };
}
const CAR_COLS = [0xff6fae, 0x3aa0ff, 0xffd23f, 0x22c3b4, 0xff8a1f, 0x7b5cff, 0x9be22d, 0xffffff, 0xe63946, 0x6fd6f0];
function nodeNeighbours(ix, iz) {
  const out = [];
  if (ix > 0) out.push([ix - 1, iz]); if (ix < W.RX.length - 1) out.push([ix + 1, iz]);
  if (iz > 0) out.push([ix, iz - 1]); if (iz < W.RZ.length - 1) out.push([ix, iz + 1]);
  return out;
}
function laneWaypoints(a, b) {
  const ax = W.RX[a[0]], az = W.RZ[a[1]], bx = W.RX[b[0]], bz = W.RZ[b[1]];
  const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, rx = -dz * 3, rz = dx * 3;
  return [[ax + dx * 9 + rx, az + dz * 9 + rz], [bx - dx * 9 + rx, bz - dz * 9 + rz, b[0], b[1], Math.abs(dx) > .5 ? 1 : 0]];
}
function initTraffic() {
  const g = carGeos(), cap = 32;
  LIFE.carMesh = new T.InstancedMesh(g.paint, M({ vc: true, rough: .35 }), cap);
  LIFE.carDet = new T.InstancedMesh(g.det, M({ vc: true, rough: .4 }), cap);
  for (const m of [LIFE.carMesh, LIFE.carDet]) { m.castShadow = true; m.frustumCulled = false; G.scene.add(m); }
  const r = rng(5);
  for (let i = 0; i < cap; i++) {
    const c = { i, x: 0, y: 0, z: 0, yaw: 0, sp: 0, max: 9 + r() * 4, wp: [], node: null, prev: null, col: CAR_COLS[i % CAR_COLS.length], stopT: 0, knock: null, hwy: i % 8 === 7, kin: null };
    if (c.hwy) { c.hwyDir = i % 16 === 7 ? 1 : -1; c.max = 16 + r() * 4; c.x = rand(-170, 140); c.z = 250 + c.hwyDir * 3; c.y = 8; c.yaw = c.hwyDir > 0 ? Math.PI / 2 : -Math.PI / 2; }
    else {
      const ix = Math.floor(r() * W.RX.length), iz = Math.floor(r() * W.RZ.length);
      c.node = [ix, iz]; c.prev = null; carNext(c); const p = c.wp[0]; c.x = p[0]; c.z = p[1]; c.y = groundAt(c.x, c.z, 20);
    }
    LIFE.carMesh.setColorAt(i, tmpC.set(c.col));
    LIFE.cars.push(c);
  }
}
function carNext(c) {
  const opts = nodeNeighbours(c.node[0], c.node[1]).filter(n => !c.prev || n[0] !== c.prev[0] || n[1] !== c.prev[1]);
  const nx = pick(opts.length ? opts : nodeNeighbours(c.node[0], c.node[1]));
  c.wp.push(...laneWaypoints(c.node, nx));
  c.prev = c.node; c.node = nx;
}
function hwyPath(c) {
  // the highway: drive the deck, then loop round at either end
  const z = 250 + c.hwyDir * 3;
  if (c.hwyDir > 0) c.wp.push([-170, z], [140, z], [196, z], [196, 250 - 3]);
  else c.wp.push([140, z], [-170, z], [-226, z], [-226, 250 + 3]);
  c.hwyDir *= -1;
}
function updateTraffic(dt) {
  const n = Math.min(LIFE.cars.length, G.quality.cars), pl = G.player, jam = G.eventId === 'jam';
  const pv = pl && pl.vehicle, ppos = pv ? pv.pos : pl ? pl.pos : null;
  for (let i = 0; i < n; i++) {
    const c = LIFE.cars[i];
    if (c.knock) {
      const k = c.knock; k.t += dt; k.vy -= PH.G * dt; c.x += k.vx * dt; c.z += k.vz * dt; c.y += k.vy * dt; c.yaw += k.spin * dt; k.roll += k.rs * dt;
      const g = groundAt(c.x, c.z, c.y + 1); if (c.y < g) { c.y = g; k.vy = Math.abs(k.vy) > 3 ? -k.vy * .35 : 0; k.vx *= .7; k.vz *= .7; k.spin *= .7; k.rs *= .6; k.roll = damp(k.roll, Math.round(k.roll / Math.PI) * Math.PI, 3, dt); }
      if (k.boom && Math.random() < dt * 14) puff(V3(c.x, c.y + 1.2, c.z), 1, pick([0xff8a1f, 0x444444, 0x666666]), { up: 2.5, life: 1.2 });
      if (k.smoke && Math.random() < dt * 9) puff(V3(c.x + Math.sin(c.yaw) * 1.4, c.y + 1, c.z + Math.cos(c.yaw) * 1.4), 1, pick([0x555555, 0x777777, 0x999999]), { up: 1.8, life: 1.4 });
      if (k.t > (k.boom ? 8 : k.smoke ? 8 : 3.5)) { c.knock = null; c.sp = 0; c.hits = 0; if (k.boom) LIFE.carMesh.setColorAt(c.i, tmpC.set(c.col)); if (c.wp.length) { const p = c.wp[0]; c.x = p[0]; c.z = p[1]; } puff(V3(c.x, c.y, c.z), 8, 0xffffff); }
    } else if (c.swerve) {
      // shot up: the driver loses control, swerves off the lane and crashes into whatever is there
      const w = c.swerve; w.t += dt; c.yaw += w.side * dt * (1.2 + w.t * 1.6); c.sp = Math.max(c.sp, 8 - w.t);
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); c.x += fx * c.sp * dt; c.z += fz * c.sp * dt; c.y = damp(c.y, groundAt(c.x, c.z, c.y + 1.2), 12, dt);
      if (Math.random() < dt * 10) puff(V3(c.x - fx * 1.6, c.y + .3, c.z - fz * 1.6), 1, 0xdddddd, { up: .5, life: .6 });
      if (!w.honk) { w.honk = 1; sfx('honk', { pos: V3(c.x, c.y, c.z), p: 1.3 }); }
      let hitWall = rayFrac(c.x, c.y + .8, c.z, c.x + fx * 2.4, c.y + .8, c.z + fz * 2.4) < 1;
      for (let j = 0; j < n && !hitWall; j++) if (j !== i) { const o = LIFE.cars[j]; if (Math.hypot(o.x - c.x, o.z - c.z) < 3) hitWall = true; }
      if (hitWall || w.t > 1.3) {
        const flip = Math.random() < .35;
        c.knock = { t: 0, vx: fx * c.sp * (hitWall ? .1 : .7), vz: fz * c.sp * (hitWall ? .1 : .7), vy: flip ? 6 : 2.5, spin: w.side * rand(2.5, 5), roll: 0, rs: flip ? w.side * rand(5, 8) : 0, smoke: true };
        c.swerve = null; sfx('crash', { pos: V3(c.x, c.y, c.z) }); puff(V3(c.x + fx * 1.8, c.y + .8, c.z + fz * 1.8), 8, 0xbbbbbb); shake(.1);
        if (typeof addHeat === 'function') addHeat(1.5, 'You made a car crash');
      }
    } else {
      if (!c.wp.length) { if (c.hwy) hwyPath(c); else carNext(c); }
      const t = c.wp[0], dx = t[0] - c.x, dz = t[1] - c.z, d = Math.hypot(dx, dz);
      const red = t.length > 2 && !jam && W.RZ[t[3]] !== 250 && Math.abs(W.RZ[t[3]] + 50) >= 20 && tlState(t[2], t[3], t[4]) !== 'g' && !(tlState(t[2], t[3], t[4]) === 'y' && d < 7);
      if (d < 3 && !red) { c.wp.shift(); if (!c.wp.length) { if (c.hwy) hwyPath(c); else carNext(c); } }
      const want = Math.atan2(dx, dz);
      c.yaw = dampAng(c.yaw, want, 5, dt);
      // stop for anything ahead: other cars, the player, pedestrians in the road
      let block = 99;
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      const ahead = (x, z, w) => { const ox = x - c.x, oz = z - c.z, a = ox * fx + oz * fz, l = Math.abs(ox * fz - oz * fx); if (a > 0 && a < block && l < w) block = a; };
      for (let j = 0; j < n; j++) if (j !== i) { const o = LIFE.cars[j]; if (Math.abs(o.y - c.y) < 3) ahead(o.x, o.z, 2.2); }
      if (ppos && Math.abs(ppos.y - c.y) < 3) ahead(ppos.x, ppos.z, pv ? 2.6 : 1.8);
      for (const rp of NET.remoteList()) if (Math.abs(rp.pos.y - c.y) < 3) ahead(rp.pos.x, rp.pos.z, 2.2);
      const turning = Math.abs(angDiff(c.yaw, want)) > .4;
      let tgt = jam ? 0 : (turning ? c.max * .55 : c.max) * (G.eventId === 'boost' ? 1.3 : 1);
      if (red && d < 18) block = Math.min(block, d + 5.2);
      if (block < 13) tgt = Math.min(tgt, Math.max(0, (block - 5.5) * 1.6));
      c.sp = damp(c.sp, tgt, tgt < c.sp ? 4 : 1.5, dt);
      if (c.sp < .3 && block < 8) { c.stopT += dt; if (c.stopT > 1.6 && ppos && Math.hypot(ppos.x - c.x, ppos.z - c.z) < 14) { c.stopT = -rand(1, 3); sfx('honk', { pos: V3(c.x, c.y, c.z), p: rand(.8, 1.2) }); } }
      else if (jam && Math.random() < dt * .04) sfx('honk', { pos: V3(c.x, c.y, c.z), p: rand(.7, 1.3), v: .6 });
      else c.stopT = Math.max(0, c.stopT - dt);
      c.x += fx * c.sp * dt; c.z += fz * c.sp * dt;
      c.y = damp(c.y, groundAt(c.x, c.z, c.y + 1.2), 12, dt);
      // bump into the player's vehicle
      if (pv) {
        const ox = pv.pos.x - c.x, oz = pv.pos.z - c.z, dd = Math.hypot(ox, oz), rr = 1.8 + pv.def.w / 2;
        if (dd < rr && Math.abs(pv.pos.y - c.y) < 2) {
          const nx = ox / (dd || 1), nz = oz / (dd || 1), rel = -(pv.vel.x * nx + pv.vel.z * nz) + c.sp * (fx * nx + fz * nz);
          pv.pos.x += nx * (rr - dd) * .7; pv.pos.z += nz * (rr - dd) * .7;
          if (rel > 0) { pv.vel.x += nx * rel * .8; pv.vel.z += nz * rel * .8; }
          if (rel > 7 || (pv.def.id === 'monster' && rel > 3)) { c.knock = { t: 0, vx: -nx * rel * .9 + pv.vel.x * .4, vz: -nz * rel * .9 + pv.vel.z * .4, vy: 4 + rel * (pv.def.id === 'monster' ? .9 : .4), spin: rand(-6, 6), roll: 0, rs: pv.def.id === 'monster' ? rand(-8, 8) : 0 }; pv.crash(rel * .6); bus.emit('carHit'); }
          else if (rel > 2) { pv.crash(rel * .5); c.sp = 0; c.stopT = 1; }
        }
      }
    }
    dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(0, c.yaw, c.knock ? c.knock.roll : 0, 'YXZ'); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    LIFE.carMesh.setMatrixAt(i, dummy.matrix); LIFE.carDet.setMatrixAt(i, dummy.matrix);
    if (PH.world) { if (!c.kin) c.kin = kinBody('box', [.95, .8, 2]); kinMove(c.kin, c.x, c.y + .8, c.z, c.yaw, 0, c.knock ? c.knock.roll : 0); }
  }
  for (let i = n; i < LIFE.cars.length; i++) { const c = LIFE.cars[i]; if (c.kin) { removeBody(c.kin); c.kin = null; } }
  LIFE.carMesh.count = LIFE.carDet.count = n;
  LIFE.carMesh.instanceMatrix.needsUpdate = LIFE.carDet.instanceMatrix.needsUpdate = true;
  if (LIFE.carMesh.instanceColor) LIFE.carMesh.instanceColor.needsUpdate = true;
}

// ---------- pedestrians ----------
function initPeds() {
  const cap = 56;
  const bodyG = mergeParts([[BEAN, mtx(0, .98, 0, 0, 1, 1.02, .92), 0xffffff], [capsuleGeo(.11, .32, 6), mtx(.44, 1.06, 0, 0, 1, 1, 1, 0, .15), 0xffffff], [capsuleGeo(.11, .32, 6), mtx(-.44, 1.06, 0, 0, 1, 1, 1, 0, -.15), 0xffffff]]);
  const headG = mergeParts([[sphereGeo(12), mtx(0, 1.79, 0, 0, .4, .38, .38), 0xffffff], [sphereGeo(6), mtx(0, 1.75, .38, 0, .06, .055, .05), 0xeeeeee]]);
  const faceG = mergeParts([[sphereGeo(8), mtx(.13, 1.83, .32, 0, .1, .13, .06), 0xffffff], [sphereGeo(8), mtx(-.13, 1.83, .32, 0, .1, .13, .06), 0xffffff], [sphereGeo(6), mtx(.13, 1.82, .37, 0, .05, .07, .03), 0x1a1a24], [sphereGeo(6), mtx(-.13, 1.82, .37, 0, .05, .07, .03), 0x1a1a24], [torusGeo(.08, .02, Math.PI), mtx(0, 1.67, .35, 0, 1, 1, 1, 0, Math.PI), 0x1a1a24]]);
  const legG = mergeParts([[capsuleGeo(.13, .22, 6), mtx(0, -.2, 0), 0xffffff], [sphereGeo(8), mtx(0, -.44, .06, 0, .16, .11, .22), 0x2b2d42]]);
  const hatG = mergeParts([[sphereGeo(10), mtx(0, 1.93, 0, 0, .4, .26, .4), 0xffffff], [cylGeo(12), mtx(0, 1.93, .3, 0, .26, .03, .2), 0xffffff]]);
  const mk = (g, c, vc) => { const m = new T.InstancedMesh(g, M({ vc: !!vc, color: 0xffffff }), c); m.castShadow = true; m.frustumCulled = false; for (let i = 0; i < c; i++) m.setColorAt(i, tmpC.set(0xffffff)); G.scene.add(m); return m; };
  LIFE.pb = mk(bodyG, cap, true); LIFE.ph = mk(headG, cap, true); LIFE.pf = mk(faceG, cap, true); LIFE.pl = mk(legG, cap * 2, true); LIFE.phat = mk(hatG, cap, true);
  const r = rng(11);
  for (let i = 0; i < cap; i++) {
    const look = { o: pick(COSMETICS.filter(c => c.t === 'outfit')).id, h: r() < .4 ? 'h_cap' : 'h_none', a: 'a_none', sk: Math.floor(r() * 6) };
    const o = COS[look.o], p = { i, look, x: 0, y: 0, z: 0, yaw: 0, sp: 0, phase: r() * 10, wait: 0, tx: 0, tz: 0, zone: null, rag: null, wave: 0, dodge: 0, flee: 0 };
    const kind = i % 7;
    if (kind === 5) p.zone = [222, 250, -240, 270];
    else if (kind === 6) p.zone = [-52, 112, 78, 212];
    if (p.zone) { p.x = rand(p.zone[0], p.zone[1]); p.z = rand(p.zone[2], p.zone[3]); }
    else { const c = randomCorner(); p.x = c[0]; p.z = c[1]; p.corner = c; }
    pedTarget(p);
    LIFE.pb.setColorAt(i, tmpC.set(o.c1)); LIFE.ph.setColorAt(i, tmpC.set(SKINS[look.sk])); LIFE.phat.setColorAt(i, tmpC.set(pick(['#ff8a1f', '#3aa0ff', '#ff6fae', '#22c3b4'])));
    LIFE.pl.setColorAt(i * 2, tmpC.set(o.c2)); LIFE.pl.setColorAt(i * 2 + 1, tmpC.set(o.c2));
    LIFE.peds.push(p);
  }
}
function randomCorner() { const ix = randi(0, W.RX.length - 1), iz = randi(0, W.RZ.length - 1); return [W.RX[ix] + (Math.random() < .5 ? -8.2 : 8.2), W.RZ[iz] + (Math.random() < .5 ? -8.2 : 8.2), ix, iz]; }
// a street corner 40-100 m from the camera, preferably behind or beside it so nobody pops in on screen
function nearCorner(p, cam) {
  const fx = Math.sin(CAM.yaw), fz = Math.cos(CAM.yaw);
  let best = null, bs = -1e9;
  W.RX.forEach((rx, ix) => { if (Math.abs(rx - cam.x) > 110) return; W.RZ.forEach((rz, iz) => {
    if (Math.abs(rz - cam.z) > 110) return;
    for (const sx of [-8.2, 8.2]) for (const sz of [-8.2, 8.2]) {
      const c = [rx + sx, rz + sz, ix, iz], dx = c[0] - cam.x, dz = c[1] - cam.z, d = Math.hypot(dx, dz);
      if (d < 40 || d > 100) continue;
      const sc = -(dx * fx + dz * fz) / d + Math.random() * 1.2;
      if (sc > bs) { bs = sc; best = c; }
    }
  }); });
  if (!best) return;
  p.x = best[0]; p.z = best[1]; p.corner = best; p.y = groundAt(p.x, p.z, 30); p.wait = 0; p.flee = 0; p.sp = 0; pedTarget(p);
}
function pedTarget(p) {
  if (p.zone) { p.tx = rand(p.zone[0], p.zone[1]); p.tz = rand(p.zone[2], p.zone[3]); return; }
  const c = p.corner, sx = Math.sign(c[0] - W.RX[c[2]]), sz = Math.sign(c[1] - W.RZ[c[3]]);
  const opts = [];
  if (c[2] + sx >= 0 && c[2] + sx < W.RX.length) opts.push([W.RX[c[2] + sx] - sx * 8.2, c[1], c[2] + sx, c[3]]);
  if (c[3] + sz >= 0 && c[3] + sz < W.RZ.length) opts.push([c[0], W.RZ[c[3] + sz] - sz * 8.2, c[2], c[3] + sz]);
  if (Math.random() < .25) opts.push([c[0] - sx * 16.4, c[1], c[2], c[3]]);
  const n = pick(opts.length ? opts : [[c[0], c[1], c[2], c[3]]]);
  p.corner = n; p.tx = n[0]; p.tz = n[1];
}
// o: { dead, quiet (no police heat from here), force (make room by clearing the oldest ragdoll) }
function knockPed(p, vel, o = {}) {
  if (p.rag) return;
  const rags = LIFE.peds.filter(q => q.rag);
  if (rags.length >= 6) {
    if (!o.force) { p.dodge = 1; return; }
    rags.sort((a, b) => b.rag.t - a.rag.t); endPedRag(rags[0]);
  }
  const rig = getRig(p.look);
  rig.root.position.set(p.x, p.y, p.z); rig.root.rotation.set(0, p.yaw, 0); rig.root.updateMatrixWorld(true);
  p.rag = { rig, rd: ragdoll(rig, vel, 6), t: 0, dead: !!o.dead, lie: 0 };
  if (o.dead) { rig.p.eyes.scale.y = .15; rig.p.mouthO.visible = true; rig.p.mouth.visible = false; }
  if (!o.quiet) { sfx('bonk', { pos: V3(p.x, p.y + 1, p.z), p: rand(.9, 1.3) }); puff(V3(p.x, p.y + 1, p.z), 5, 0xffffff); bus.emit('pedHit'); }
}
// someone who was hurt or killed is cleared away and a different person walks in somewhere out of sight
function endPedRag(p) {
  const q = ragdollPos(p.rag.rd); puff(V3(q.x, q.y + .3, q.z), 4, 0xffffff);
  ragdollEnd(p.rag.rd); goreClean(p.rag.rig); p.rag.rig.p.mouthO.visible = false; p.rag.rig.p.mouth.visible = true; freeRig(p.rag.rig); p.rag = null;
  respawnPed(p);
}
function respawnPed(p) {
  const look = { o: pick(COSMETICS.filter(c => c.t === 'outfit')).id, h: Math.random() < .4 ? 'h_cap' : 'h_none', a: 'a_none', sk: randi(0, SKINS.length - 1) };
  p.look = look; const o = COS[look.o], cam = G.camera.position;
  for (let k = 0; k < 10; k++) {
    if (p.zone) { p.x = rand(p.zone[0], p.zone[1]); p.z = rand(p.zone[2], p.zone[3]); }
    else { const c = randomCorner(); p.x = c[0]; p.z = c[1]; p.corner = c; }
    if (Math.hypot(p.x - cam.x, p.z - cam.z) > 45) break;
  }
  p.y = groundAt(p.x, p.z, 30); p.wait = 0; p.flee = 0; p.dodge = 0; p.sp = 0; pedTarget(p);
  LIFE.pb.setColorAt(p.i, tmpC.set(o.c1)); LIFE.ph.setColorAt(p.i, tmpC.set(SKINS[look.sk])); LIFE.phat.setColorAt(p.i, tmpC.set(pick(['#ff8a1f', '#3aa0ff', '#ff6fae', '#22c3b4'])));
  LIFE.pl.setColorAt(p.i * 2, tmpC.set(o.c2)); LIFE.pl.setColorAt(p.i * 2 + 1, tmpC.set(o.c2));
}
const _pm = new T.Matrix4();
function updatePeds(dt) {
  const n = Math.min(LIFE.peds.length, G.quality.peds), pl = G.player, wind = G.eventId === 'wind';
  const cam = G.camera.position;
  let moved = false;
  for (let i = 0; i < n; i++) {
    const p = LIFE.peds[i];
    if (p.rag) {
      const r = p.rag; r.t += dt; ragdollSync(r.rd);
      if (r.g) goreStep(p, dt);
      if (!r.lie && (r.t > 2.5 && ragdollSpeed(r.rd) < 1.2 || r.t > 5)) { r.lie = r.t; if ((r.dead || r.g) && typeof bloodPool === 'function') { const q = ragdollPos(r.rd); bloodPool(q.x, q.z, rand(1, 1.5)); } }
      if (r.lie && r.t - r.lie > (r.g ? 14 : r.dead ? 7 : 1.5)) endPedRag(p);
      hidePed(i); continue;
    }
    const cd = Math.hypot(p.x - cam.x, p.z - cam.z);
    // people far from you walk on to a street corner near you instead (one per frame), so the streets around you,
    // and below you on a rooftop, always have people on them
    if (cd > 115 && !p.zone && !moved) { moved = true; nearCorner(p, cam); hidePed(i); continue; }
    if (cd > 150) { hidePed(i); continue; }
    const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz);
    let near = 99;
    if (pl) near = Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z);
    if (p.wait > 0) { p.wait -= dt; p.sp = damp(p.sp, 0, 6, dt); if (near < 6) p.yaw = dampAng(p.yaw, Math.atan2(pl.pos.x - p.x, pl.pos.z - p.z), 4, dt); }
    else if (d < .8) { p.wait = rand(.5, 4); pedTarget(p); if (near < 9 && Math.random() < .5) p.wave = 1.6; }
    else { p.yaw = dampAng(p.yaw, Math.atan2(dx, dz), 6, dt); p.sp = damp(p.sp, wind ? 3 : 1.6, 3, dt); }
    // panicking after gunfire: run away from the player
    if (p.flee > 0 && pl) { p.flee -= dt; p.wait = 0; p.yaw = dampAng(p.yaw, Math.atan2(p.x - pl.pos.x, p.z - pl.pos.z), 8, dt); p.sp = damp(p.sp, 4.6, 4, dt); if (p.flee <= 0) pedTarget(p); }
    if (wind) { p.x += U.windDir.value.x * dt * 1.2; p.z += U.windDir.value.y * dt * 1.2; }
    p.x += Math.sin(p.yaw) * p.sp * dt; p.z += Math.cos(p.yaw) * p.sp * dt;
    // vehicles: get out of the way or get bonked
    const v = pl && pl.vehicle;
    if (v && Math.abs(v.pos.y - p.y) < 2.5) {
      const ox = p.x - v.pos.x, oz = p.z - v.pos.z, dd = Math.hypot(ox, oz), rr = v.def.w / 2 + .7, spd = v.speed;
      if (dd < rr + .4 && spd > 4) knockPed(p, V3(v.vel.x * .8 + ox / dd * 3, 4 + spd * .25, v.vel.z * .8 + oz / dd * 3));
      else if (dd < rr) { p.x = v.pos.x + ox / (dd || 1) * rr; p.z = v.pos.z + oz / (dd || 1) * rr; }
      else if (dd < 9 && spd > 6 && !p.dodge) { p.dodge = .6; }
    }
    if (p.dodge > 0) { p.dodge -= dt; }
    p.y = groundAt(p.x, p.z, p.y + 1);
    p.phase += dt * (3 + p.sp * 2.4);
    if (p.wave > 0) p.wave -= dt;
    const sw = Math.sin(p.phase) * .7 * clamp(p.sp / 1.6, 0, 1), bob = Math.abs(Math.cos(p.phase)) * .06 * clamp(p.sp, 0, 1) + (p.dodge > 0 ? Math.sin((.6 - p.dodge) / .6 * Math.PI) * .9 : 0);
    dummy.position.set(p.x, p.y + bob, p.z); dummy.rotation.set(0, p.yaw, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    LIFE.pb.setMatrixAt(i, dummy.matrix); LIFE.pf.setMatrixAt(i, dummy.matrix); LIFE.ph.setMatrixAt(i, dummy.matrix);
    if (p.look.h === 'h_cap') LIFE.phat.setMatrixAt(i, dummy.matrix); else LIFE.phat.setMatrixAt(i, _pm.makeScale(0, 0, 0));
    for (const s of [0, 1]) {
      mA.copy(dummy.matrix); mB.makeRotationX(s ? -sw : sw); mB.setPosition((s ? -.18 : .18), .52, 0);
      LIFE.pl.setMatrixAt(i * 2 + s, mA.multiply(mB));
    }
  }
  for (let i = n; i < LIFE.peds.length; i++) hidePed(i);
  // only draw as many people as this quality level walks around (the rest of the pool is never sent to the GPU)
  LIFE.pb.count = LIFE.ph.count = LIFE.pf.count = LIFE.phat.count = n; LIFE.pl.count = n * 2;
  for (const m of [LIFE.pb, LIFE.ph, LIFE.pf, LIFE.phat, LIFE.pl]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
function hidePed(i) { _pm.makeScale(0, 0, 0); LIFE.pb.setMatrixAt(i, _pm); LIFE.ph.setMatrixAt(i, _pm); LIFE.pf.setMatrixAt(i, _pm); LIFE.phat.setMatrixAt(i, _pm); LIFE.pl.setMatrixAt(i * 2, _pm); LIFE.pl.setMatrixAt(i * 2 + 1, _pm); }

// ---------- animals ----------
function initAnimals() {
  const dogG = mergeParts([[capsuleGeo(.28, .5, 8), mtx(0, .55, 0, 0, 1, 1, 1, Math.PI / 2), 0xffffff], [sphereGeo(10), mtx(0, .85, .55, 0, .26, .24, .26), 0xffffff], [sphereGeo(8), mtx(0, .8, .8, 0, .1, .08, .1), 0x2b2d42],
    [sphereGeo(6), mtx(.17, 1.02, .5, 0, .08, .16, .05, 0, .3), 0x8a5a3a], [sphereGeo(6), mtx(-.17, 1.02, .5, 0, .08, .16, .05, 0, -.3), 0x8a5a3a], [cylGeo(6), mtx(0, .8, -.55, 0, .05, .45, .05, -.8), 0xffffff],
    ...[[.15, .3], [-.15, .3], [.15, -.3], [-.15, -.3]].map(([x, z]) => [cylGeo(6), mtx(x, .2, z, 0, .07, .4, .07), 0xffffff]), [sphereGeo(6), mtx(.09, .93, .78, 0, .045, .05, .03), 0x111111], [sphereGeo(6), mtx(-.09, .93, .78, 0, .045, .05, .03), 0x111111]]);
  LIFE.dogMesh = new T.InstancedMesh(dogG, M({ vc: true }), 12); LIFE.dogMesh.castShadow = true; LIFE.dogMesh.frustumCulled = false; G.scene.add(LIFE.dogMesh);
  const dc = [0xc98b56, 0xf3e2c0, 0x5a3b2e, 0xffffff, 0x2b2d42, 0xe0a050];
  for (let i = 0; i < 12; i++) {
    const zone = i % 3 === 0 ? [-52, 112, 78, 212] : i % 3 === 1 ? [-235, -70, -30, 140] : [130, 200, 80, 210];
    const d = { x: rand(zone[0], zone[1]), z: rand(zone[2], zone[3]), y: 0, yaw: 0, sp: 0, zone, tx: 0, tz: 0, t: 0, hop: rand(0, 6), barkT: 0 };
    d.tx = d.x; d.tz = d.z; d.mi = i; LIFE.dogs.push(d); LIFE.dogMesh.setColorAt(i, tmpC.set(dc[i % dc.length]));
  }
  // cats: smaller, pointy ears, tail up, and they run away from you
  const catG = mergeParts([[capsuleGeo(.16, .38, 8), mtx(0, .34, 0, 0, 1, 1, 1, Math.PI / 2), 0xffffff], [sphereGeo(10), mtx(0, .55, .34, 0, .17, .16, .16), 0xffffff],
    [coneGeo(4), mtx(.09, .71, .34, 0, .06, .12, .05), 0xffffff], [coneGeo(4), mtx(-.09, .71, .34, 0, .06, .12, .05), 0xffffff], [sphereGeo(6), mtx(0, .52, .5, 0, .03, .025, .02), 0xff8fa3],
    [cylGeo(6), mtx(0, .55, -.38, 0, .035, .5, .035, -.35), 0xffffff], ...[[.09, .2], [-.09, .2], [.09, -.2], [-.09, -.2]].map(([x, z]) => [cylGeo(6), mtx(x, .12, z, 0, .045, .25, .045), 0xffffff]),
    [sphereGeo(6), mtx(.06, .59, .49, 0, .035, .04, .02), 0x2f6b2f], [sphereGeo(6), mtx(-.06, .59, .49, 0, .035, .04, .02), 0x2f6b2f]]);
  LIFE.catMesh = new T.InstancedMesh(catG, M({ vc: true }), 8); LIFE.catMesh.castShadow = true; LIFE.catMesh.frustumCulled = false; G.scene.add(LIFE.catMesh);
  const cc = [0xe08a3c, 0x8d8d96, 0x2b2b30, 0xf4efe6, 0xc9a27a, 0x5c4a3d];
  for (let i = 0; i < 8; i++) {
    const zone = i % 2 ? [-52, 112, 78, 212] : [-235, -70, -30, 140];
    const d = { cat: true, mi: i, x: rand(zone[0], zone[1]), z: rand(zone[2], zone[3]), y: 0, yaw: 0, sp: 0, zone, tx: 0, tz: 0, t: 0, hop: rand(0, 6), barkT: 0 };
    d.tx = d.x; d.tz = d.z; LIFE.dogs.push(d); LIFE.catMesh.setColorAt(i, tmpC.set(cc[i % cc.length]));
  }
  const birdG = mergeParts([[sphereGeo(8), mtx(0, 0, 0, 0, .18, .16, .28), 0xffffff], [sphereGeo(8), mtx(0, .12, .2, 0, .12, .12, .12), 0xffffff], [coneGeo(6), mtx(0, .1, .36, 0, .04, .1, .04, Math.PI / 2), 0xffb030], [BX, mtx(0, .02, 0, 0, .8, .03, .18), 0xdddddd]]);
  LIFE.birdMesh = new T.InstancedMesh(birdG, M({ vc: true }), 24); LIFE.birdMesh.frustumCulled = false; G.scene.add(LIFE.birdMesh);
  for (let i = 0; i < 24; i++) {
    const gull = i < 12, b = gull ? { gull, cx: rand(230, 300), cz: rand(-200, 220), r: rand(10, 30), h: rand(12, 26), a: rand(0, TAU), sp: rand(.3, .6) } : { gull, hx: rand(-140, 110), hz: rand(-250, -110), fly: 0, a: rand(0, TAU) };
    if (!gull) { b.x = b.hx + rand(-3, 3); b.z = b.hz + rand(-3, 3); b.y = terrainH(b.x, b.z); }
    LIFE.birds.push(b); LIFE.birdMesh.setColorAt(i, tmpC.set(gull ? 0xffffff : 0x9aa4b8));
  }
}
function updateAnimals(dt) {
  const n = Math.min(12, Math.ceil(G.quality.animals / 2)), nc = Math.min(8, Math.ceil(G.quality.animals / 3)), pl = G.player;
  for (const d of LIFE.dogs) {
    const mesh = d.cat ? LIFE.catMesh : LIFE.dogMesh, i = d.mi;
    if (i >= (d.cat ? nc : n)) { mesh.setMatrixAt(i, _pm.makeScale(0, 0, 0)); continue; }
    d.t -= dt;
    if (d.fly) {
      const f = d.fly; f.t += dt; f.vy -= 22 * dt; d.x += f.vx * dt; d.z += f.vz * dt; d.y += f.vy * dt; f.rot += f.spin * dt;
      const gy = groundAt(d.x, d.z, d.y + 1); if (d.y <= gy && f.vy < 0) { d.y = gy; f.vy *= -.3; f.vx *= .5; f.vz *= .5; if (f.t > .8) { d.fly = null; if (d.dead && typeof bloodPool === 'function') bloodPool(d.x, d.z, d.cat ? .45 : .6); } }
      dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(f.rot, d.yaw, f.rot * .5); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); continue;
    }
    if (d.dead) {
      // lies on its side, then a new one wanders in somewhere else
      d.dead += dt;
      if (d.dead > 12) { animalRespawn(d); continue; }
      dummy.position.set(d.x, d.y + (d.cat ? .16 : .28), d.z); dummy.rotation.set(0, d.yaw, Math.PI / 2, 'YXZ'); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); continue;
    }
    { const v = pl && pl.vehicle; if (v && v.speed > 6 && Math.abs(v.pos.y - d.y) < 2.5) { const ox = d.x - v.pos.x, oz = d.z - v.pos.z, dd = Math.hypot(ox, oz); if (dd < v.def.w / 2 + .9) { d.fly = { t: 0, vx: v.vel.x * .7 + ox / (dd || 1) * 3, vz: v.vel.z * .7 + oz / (dd || 1) * 3, vy: 5 + v.speed * .2, rot: 0, spin: rand(-9, 9) }; sfx('squeak', { pos: V3(d.x, 1, d.z) }); puff(V3(d.x, d.y + .6, d.z), 5, 0xffffff); bus.emit('animalHit'); } } }
    const pd = pl ? Math.hypot(pl.pos.x - d.x, pl.pos.z - d.z) : 99;
    if (d.cat) {
      if (pd < 6 && !pl.vehicle) { const k = 6 / (pd || 1); d.tx = d.x + (d.x - pl.pos.x) * k; d.tz = d.z + (d.z - pl.pos.z) * k; d.t = rand(1, 2); if ((d.barkT -= dt) < 0) { d.barkT = rand(2, 5); sfx('squeak', { pos: V3(d.x, 1, d.z), p: 1.6, v: .35 }); } }
      else if (d.t < 0) { d.t = rand(3, 8); d.tx = rand(d.zone[0], d.zone[1]); d.tz = rand(d.zone[2], d.zone[3]); }
    } else if (pd < 14 && pd > 2.2 && !pl.vehicle) { d.tx = pl.pos.x; d.tz = pl.pos.z; if ((d.barkT -= dt) < 0) { d.barkT = rand(1.5, 4); sfx('pop', { pos: V3(d.x, 1, d.z), v: .4 }); } }
    else if (d.t < 0) { d.t = rand(2, 6); d.tx = rand(d.zone[0], d.zone[1]); d.tz = rand(d.zone[2], d.zone[3]); }
    const dx = d.tx - d.x, dz = d.tz - d.z, dd = Math.hypot(dx, dz);
    d.sp = damp(d.sp, dd > 1.5 ? (d.cat ? (pd < 6 ? 5 : 1.6) : pd < 14 ? 6 : 2.5) : 0, 3, dt);
    if (dd > .5) d.yaw = dampAng(d.yaw, Math.atan2(dx, dz), 6, dt);
    d.x += Math.sin(d.yaw) * d.sp * dt; d.z += Math.cos(d.yaw) * d.sp * dt;
    d.y = groundAt(d.x, d.z, d.y + 1); d.hop += dt * (4 + d.sp * 2);
    dummy.position.set(d.x, d.y + Math.abs(Math.sin(d.hop)) * .12 * clamp(d.sp, 0, 1), d.z); dummy.rotation.set(0, d.yaw, Math.sin(d.hop * 2) * .05); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  LIFE.catMesh.instanceMatrix.needsUpdate = true;
  LIFE.dogMesh.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < LIFE.birds.length; i++) {
    const b = LIFE.birds[i];
    let x, y, z, yaw, flap;
    if (b.gull) { b.a += b.sp * dt; x = b.cx + Math.cos(b.a) * b.r; z = b.cz + Math.sin(b.a) * b.r; y = b.h + Math.sin(b.a * 3) * 1.5; yaw = -b.a; flap = Math.sin(G.clock * 6 + i) * .5; }
    else {
      const pd = pl ? Math.hypot(pl.pos.x - b.x, pl.pos.z - b.z) : 99;
      if (pd < 6 && b.fly <= 0) { b.fly = 5; b.vx = (b.x - pl.pos.x) / pd * 6; b.vz = (b.z - pl.pos.z) / pd * 6; sfx('whoosh', { pos: V3(b.x, 1, b.z), v: .3 }); }
      if (b.fly > 0) { b.fly -= dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += (b.fly > 2.5 ? 4 : -4) * dt; if (b.fly <= 0) { b.x = b.hx + rand(-3, 3); b.z = b.hz + rand(-3, 3); } }
      const g = terrainH(b.x, b.z); if (b.y < g || b.fly <= 0) b.y = Math.max(g, b.fly > 0 ? b.y : g);
      x = b.x; z = b.z; y = b.y + .18; b.a += dt * (b.fly > 0 ? 0 : 1); yaw = b.fly > 0 ? Math.atan2(b.vx, b.vz) : Math.sin(b.a + i) * 2; flap = b.fly > 0 ? Math.sin(G.clock * 20 + i) * .8 : 0;
      if (b.fly <= 0) y += Math.abs(Math.sin(G.clock * 3 + i)) * .05;
    }
    dummy.position.set(x, y, z); dummy.rotation.set(0, yaw, flap); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); LIFE.birdMesh.setMatrixAt(i, dummy.matrix);
  }
  LIFE.birdMesh.instanceMatrix.needsUpdate = true;
}

// a dead dog or cat is replaced by a new one somewhere you can't see
function animalRespawn(d) {
  const cp = G.camera.position;
  for (let k = 0; k < 12; k++) { d.x = rand(d.zone[0], d.zone[1]); d.z = rand(d.zone[2], d.zone[3]); if (Math.hypot(d.x - cp.x, d.z - cp.z) > 45) break; }
  d.y = groundAt(d.x, d.z, 60); d.tx = d.x; d.tz = d.z; d.dead = 0; d.fly = null; d.sp = 0; d.t = 0;
  const cols = d.cat ? [0xe08a3c, 0x8d8d96, 0x2b2b30, 0xf4efe6, 0xc9a27a, 0x5c4a3d] : [0xc98b56, 0xf3e2c0, 0x5a3b2e, 0xffffff, 0x2b2d42, 0xe0a050], mesh = d.cat ? LIFE.catMesh : LIFE.dogMesh;
  mesh.setColorAt(d.mi, tmpC.set(pick(cols))); mesh.instanceColor.needsUpdate = true;
}

// ---------- animated landmarks ----------
function initAmbient() {
  const add = (g, m, parent, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.castShadow = true; parent.add(o); return o; };
  for (const a of W.anim) {
    const root = new T.Group(); root.position.set(a.x, a.y, a.z); let upd = null;
    if (a.t === 'ferris') {
      for (const s of [-1, 1]) { add(cylGeo(8), vm(0xffffff), root, s * 6, 10, -2, .4, 21, .4, -.25, 0, s * .28); add(cylGeo(8), vm(0xffffff), root, s * 6, 10, 2, .4, 21, .4, .25, 0, s * .28); }
      const wheel = new T.Group(); wheel.position.y = 19; root.add(wheel);
      for (const z of [-1.4, 1.4]) add(torusGeo(15, .35), vm(0xff6fae), wheel, 0, 0, z);
      for (let i = 0; i < 12; i++) add(BX, vm(0xffffff), wheel, 0, 0, 0, .25, 30, .25, 0, 0, i / 12 * Math.PI);
      add(cylGeo(12), vm(0xffd23f), wheel, 0, 0, 0, 1.2, 3.4, 1.2, Math.PI / 2);
      const gond = [];
      for (let i = 0; i < 12; i++) { const g = new T.Group(); const a2 = i / 12 * TAU; g.position.set(Math.cos(a2) * 15, Math.sin(a2) * 15, 0); wheel.add(g); add(roundedBox(2, 1.8, 1.8, .5, 1), vm([0xff6fae, 0x22c3b4, 0xffd23f, 0x3aa0ff, 0x7b5cff, 0xff8a1f][i % 6]), g, 0, -1.4, 0); add(BX, vm(0x777777), g, 0, -.3, 0, .1, .8, .1); gond.push(g); }
      root.rotation.y = Math.PI / 2;
      upd = (t, dt) => { wheel.rotation.z += dt * .12; for (const g of gond) g.rotation.z = -wheel.rotation.z; };
    } else if (a.t === 'carousel') {
      add(cylGeo(20), vm(0xffd23f), root, 0, .4, 0, 6, .8, 6); add(cylGeo(16), vm(0xffffff), root, 0, 2.5, 0, .5, 4.6, .5);
      const top = new T.Group(); root.add(top); add(coneGeo(16), vm(0xff6fae), top, 0, 5.6, 0, 6.6, 2, 6.6); add(sphereGeo(10), vm(0xffd23f), top, 0, 6.9, 0, .5);
      const horses = [];
      for (let i = 0; i < 8; i++) { const a2 = i / 8 * TAU, h = new T.Group(); h.position.set(Math.cos(a2) * 4.3, 1.8, Math.sin(a2) * 4.3); h.rotation.y = -a2; top.add(h); add(cylGeo(6), vm(0xdfe6f0), h, 0, 1.4, 0, .07, 4, .07); add(capsuleGeo(.3, .7, 8), vm([0xffffff, 0x22c3b4, 0xff8a1f, 0x7b5cff][i % 4]), h, 0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2); add(sphereGeo(8), vm(0xffffff), h, .6, .35, 0, .25); horses.push(h); }
      upd = (t, dt) => { top.rotation.y += dt * .6; horses.forEach((h, i) => { h.position.y = 1.8 + Math.sin(t * 2 + i) * .35; }); };
    } else if (a.t === 'crane') {
      const jib = new T.Group(); root.add(jib);
      add(BX, vm(0xffd23f), jib, 0, .6, 10, 1.2, 1.2, 30); add(BX, vm(0xffd23f), jib, 0, .6, -6, 1.2, 1.2, 10); add(roundedBox(2.5, 2.5, 3, .3, 1), vm(0x5a6078), jib, 0, .6, -10); add(roundedBox(2, 2, 2, .3, 1), vm(0x3aa0ff), jib, 0, -1.4, 1.5);
      const cable = add(BX, vm(0x333333), jib, 0, -6, 18, .08, 12, .08); const load = add(roundedBox(2, 1.4, 2, .2, 1), vm(0xc9915a), jib, 0, -12.6, 18);
      upd = (t, dt) => { jib.rotation.y = Math.sin(t * .12) * 1.4; const sw = Math.sin(t * .9) * .08; load.position.z = 18 + sw * 10; cable.rotation.x = -sw; };
    } else if (a.t === 'swings') {
      const seats = [];
      for (const s of [-1.6, 1.6]) { const g = new T.Group(); g.position.x = s; root.add(g); add(BX, vm(0x777777), g, 0, -1.1, 0, .04, 2.2, .04); add(roundedBox(.7, .1, .4, .04, 1), vm(0x22c3b4), g, 0, -2.2, 0); seats.push(g); }
      upd = t => { seats[0].rotation.x = Math.sin(t * 2.1) * .6; seats[1].rotation.x = Math.sin(t * 2.1 + 1.7) * .5; };
    } else if (a.t === 'seesaw') {
      add(BX, vm(0xff6fae), root, 0, 0, 0, .4, .6, .4); const pl2 = add(roundedBox(5, .2, .5, .08, 1), vm(0xffd23f), root, 0, .35, 0);
      upd = t => { pl2.rotation.z = Math.sin(t * 1.4) * .25; };
    } else if (a.t === 'merry') {
      const disc = new T.Group(); root.add(disc); add(cylGeo(16), vm(0xff8a1f), disc, 0, 0, 0, 2.2, .2, 2.2);
      for (let i = 0; i < 4; i++) add(BX, vm(0xffd23f), disc, Math.cos(i * Math.PI / 2) * 1.6, .6, Math.sin(i * Math.PI / 2) * 1.6, .1, 1.2, .1);
      upd = (t, dt) => { disc.rotation.y += dt * 1.2; };
    } else if (a.t === 'mixer') {
      const drum = add(capsuleGeo(.9, 1.2, 10), vm(0xff8a1f), root, 0, 0, 0, 1, 1, 1, 1.2);
      for (let i = 0; i < 3; i++) add(torusGeo(.92, .06), vm(0xffffff), drum, 0, -.4 + i * .4, 0, 1, 1, 1, Math.PI / 2);
      upd = (t, dt) => { drum.rotation.y += dt * 2; };
    } else if (a.t === 'ducks') {
      root.position.y = W.water + .1; const ducks = [];
      for (let i = 0; i < 6; i++) { const d = new T.Group(); root.add(d); add(sphereGeo(8), vm(0xffd23f), d, 0, 0, 0, .35, .28, .45); add(sphereGeo(8), vm(0xffd23f), d, 0, .3, .28, .2); add(coneGeo(6), vm(0xff8a1f), d, 0, .28, .5, .07, .16, .07, Math.PI / 2); ducks.push(d); }
      upd = t => ducks.forEach((d, i) => { const a2 = t * .2 + i * 1.05, r = 7 + (i % 3) * 3.5; d.position.set(Math.cos(a2) * r * 1.2, Math.sin(t * 2 + i) * .05, Math.sin(a2) * r); d.rotation.y = -a2; });
    } else if (a.t === 'boat') {
      root.position.y = W.water;
      add(roundedBox(2.6, 1.2, 6, .5, 2), vm(a.c), root, 0, .2, 0); add(roundedBox(1.8, 1.3, 2, .3, 1), vm(0xffffff), root, 0, 1.2, -.6); add(cylGeo(6), vm(0xdddddd), root, 0, 3.5, .8, .08, 5, .08);
      add(coneGeo(3), vm(0xffffff), root, 0, 3.6, 1.6, 1.4, 4, .1);
      upd = (t) => { root.position.y = W.water + Math.sin(t * 1.3 + a.ph) * .25; root.rotation.z = Math.sin(t * 1.1 + a.ph) * .08; root.rotation.x = Math.sin(t * .9 + a.ph) * .05; root.position.x = a.x + Math.sin(t * .05 + a.ph) * 20; root.rotation.y = Math.cos(t * .05 + a.ph) > 0 ? 0 : Math.PI; };
    } else if (a.t === 'smoke') { let k = 0; upd = (t, dt) => { if ((k -= dt) < 0) { k = .5; spawnFX(FX.puff, { x: a.x + rand(-.3, .3), y: a.y, z: a.z, vx: U.windDir.value.x * 2, vy: 2.5, vz: U.windDir.value.y * 2, life: 3.5, s: 1.1, drag: .3, col: 0xe6e6ee, grow: 1.6 }); } }; }
    else if (a.t === 'fountain') { let k = 0; upd = (t, dt) => { if ((k -= dt) < 0) { k = .1; spawnFX(FX.puff, { x: a.x, y: a.y, z: a.z, vx: rand(-1.4, 1.4), vy: rand(4, 6), vz: rand(-1.4, 1.4), life: .9, s: .22, g: -12, drag: .2, col: 0x9fdcff, grow: 0 }); } }; }
    if (root.children.length) G.scene.add(root);
    LIFE.amb.push({ a, root, upd });
  }
}
function updateAmbient(dt) {
  const c = G.camera.position;
  for (const m of LIFE.amb) {
    const far = Math.hypot(m.a.x - c.x, m.a.z - c.z) > (m.a.t === 'smoke' || m.a.t === 'fountain' ? 120 : 260);
    if (m.root.children.length) m.root.visible = !far || m.a.t === 'ferris' || m.a.t === 'crane';
    if (!far && m.upd) m.upd(G.clock, dt);
  }
}
