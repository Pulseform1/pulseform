// Round 2 graphics: day and night (12-minute days), lit windows, street light and headlight glows, stars, traffic lights
// that change (and traffic that stops for them), parked cars, rooftop and street clutter, baked ground occlusion,
// skid marks, dust and exhaust, speed lines, money pop-ups and dizzy stars. Everything costly is gated by preset.
const LOOK = { day: 720, halos: null, stars: null, tl: [], tlMesh: null, parked: [], skid: null, skidI: 0, pops: [], dizzy: null, puffT: 0, tlT: 0 };
U.night = { value: 0 }; U.light = { value: 1 };
G.tod = .36;
const SKYP = {
  day: [0x3d9cff, 0x9fd8ff, 0xfff2d0], dusk: [0x4a5ab8, 0xffa070, 0xffd0a0], night: [0x070b24, 0x1d2550, 0x2a2850],
  sunDay: new T.Color(0xfff1d6), sunDusk: new T.Color(0xffa860), moon: new T.Color(0x9fb4ff)
};
const nightF = () => U.night.value;
// traffic light state for an intersection and travel axis (0 = north-south, 1 = east-west): 'g', 'y' or 'r'
function tlState(ix, iz, axis) {
  const t = (G.clock + ((ix * 5 + iz * 3) % 18)) % 18;
  if (axis === 0) return t < 7.5 ? 'g' : t < 9 ? 'y' : 'r';
  return t < 9 ? 'r' : t < 16.5 ? 'g' : 'y';
}
// static extras added before the chunks are merged: parked cars, traffic light poles, rooftop units, bins and planters
function decorateTown() {
  const r = rng(77);
  W.lamps = W.lamps || [];
  // parked cars along the kerb in the neighbourhoods and on Market Street
  const okPark = (x, z) => { const d = districtAt(x, z); return (d === 'homes' || d === 'market' || d === 'downtown') && !inRiver(z) && Math.abs(z - 250) > 12; };
  for (const rz of W.RZ) for (let x = -232; x < 200; x += 13) {
    if (W.RX.some(rx => Math.abs(x - rx) < 15) || r() < .55) continue;
    for (const s of [-1, 1]) { const z = rz + s * 4.9; if (!okPark(x, z) || r() < .4) continue; const pc = { x, z, y: terrainH(x, z), yaw: s > 0 ? Math.PI / 2 : -Math.PI / 2 }; LOOK.parked.push(pc); (pc.box = addBox(x - 2.1, x + 2.1, z - 1, z + 1, terrainH(x, z) - 1, terrainH(x, z) + 1.6, 'car')).park = pc; }
  }
  for (const rx of W.RX) for (let z = -250; z < 280; z += 13) {
    if (W.RZ.some(rz => Math.abs(z - rz) < 15) || Math.abs(z + 50) < 22 || r() < .6) continue;
    for (const s of [-1, 1]) { const x = rx + s * 4.9; if (!okPark(x, z) || r() < .4) continue; const pc = { x, z, y: terrainH(x, z), yaw: s > 0 ? Math.PI : 0 }; LOOK.parked.push(pc); (pc.box = addBox(x - 1, x + 1, z - 2.1, z + 2.1, terrainH(x, z) - 1, terrainH(x, z) + 1.6, 'car')).park = pc; }
  }
  // traffic lights: two poles per crossing, one for each direction of travel
  W.RX.forEach((x, ix) => W.RZ.forEach((z, iz) => {
    if (z === 250 || Math.abs(z + 50) < 20) return;
    for (const [dx, dz, axis] of [[-7.4, -7.4, 0], [7.4, 7.4, 1]]) {
      const px = x + dx, pz = z + dz, y = terrainH(px, pz);
      put('detail', cylGeo(6), mtx(px, y + 2.3, pz, 0, .12, 4.6, .12), 0x3d405b);
      const ry = axis === 0 ? 0 : Math.PI / 2;
      put('detail', rb(.5, 1.4, .4, .12), mtx(px, y + 4.7, pz, ry), 0x2b2d42);
      addBox(px - .2, px + .2, pz - .2, pz + .2, y - 1, y + 4.6, 'pole');
      LOOK.tl.push({ x: px, y: y + 4.7, z: pz, ix, iz, axis, ry });
    }
  }));
  // flat roofs get air-con units and water tanks
  for (const b of W.boxes.slice()) {
    if (b.kind !== 'b') continue;
    const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, dist = districtAt(cx, cz);
    if (w * d < 80 || b.y1 - terrainH(cx, cz) < 5 || !['downtown', 'market', 'industry'].includes(dist)) continue;
    const n = 1 + Math.floor(hash2(cx, cz) * 3);
    for (let i = 0; i < n; i++) {
      const x = lerp(b.x0 + 2, b.x1 - 2, hash2(cx + i, cz)), z = lerp(b.z0 + 2, b.z1 - 2, hash2(cx, cz + i));
      put('detail', rb(1.6, 1, 1.2, .15), mtx(x, b.y1 + .55, z), 0xd0d6e2); put('detail', cylGeo(10), mtx(x, b.y1 + 1.07, z, 0, .45, .05, .45), 0x5a6078);
    }
    if (hash2(cz, cx) < .35 && dist !== 'market') { const x = cx + w * .2, z = cz - d * .2; put('detail', cylGeo(12, .9), mtx(x, b.y1 + 2.6, z, 0, 1.4, 2.4, 1.4), 0xb08a60); put('detail', coneGeo(12), mtx(x, b.y1 + 4.2, z, 0, 1.5, .8, 1.5), 0x8a6a48); for (const [lx, lz] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) put('detail', BX, mtx(x + lx * .9, b.y1 + .7, z + lz * .9, 0, .15, 1.4, .15), 0x6b5a4a); }
  }
  // bins and planters by the lamps in town
  for (const l of W.lamps) {
    const d = districtAt(l.x, l.z), h = hash2(l.x * 3, l.z * 7);
    if (d === 'market' || d === 'downtown') {
      if (h < .5) { put('detail', cylGeo(10), mtx(l.x + 1.1, l.y + .5, l.z, 0, .32, 1, .32), 0x2f8a4a); put('detail', cylGeo(10), mtx(l.x + 1.1, l.y + 1.03, l.z, 0, .36, .08, .36), 0x1d5c32); addBox(l.x + .8, l.x + 1.4, l.z - .3, l.z + .3, l.y - 1, l.y + 1, 'pole'); }
      else { put('detail', rb(1.6, .6, 1, .1), mtx(l.x - 1.4, l.y + .3, l.z), 0xc98b56); put('detail', sphereGeo(7), mtx(l.x - 1.4, l.y + .75, l.z, 0, .75, .4, .45), pick([0xff6fae, 0xffd23f, 0x6fd35a])); }
    }
  }
}
function initLook() {
  // stars
  const sp = []; const rr = rng(5);
  for (let i = 0; i < 500; i++) { const a = rr() * TAU, y = .1 + rr() * .9, rad = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * rad * 700, y * 700, Math.sin(a) * rad * 700); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
  LOOK.stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  LOOK.stars.frustumCulled = false; LOOK.stars.renderOrder = -9; G.scene.add(LOOK.stars);
  // glow sprites for street lights and headlights at night
  const glow = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  LOOK.halos = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }), 320);
  for (let i = 0; i < 320; i++) LOOK.halos.setColorAt(i, tmpC.set(0xffffff));
  LOOK.halos.count = 0; LOOK.halos.frustumCulled = false; G.scene.add(LOOK.halos);
  // traffic light lamps: red, amber, green per head
  LOOK.tlMesh = new T.InstancedMesh(new T.OctahedronGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xffffff }), LOOK.tl.length * 3);
  for (let i = 0; i < LOOK.tl.length * 3; i++) LOOK.tlMesh.setColorAt(i, tmpC.set(0x333333));
  LOOK.tl.forEach((t, i) => { const fx = Math.sin(t.ry + Math.PI) * .22, fz = Math.cos(t.ry + Math.PI) * .22; for (let k = 0; k < 3; k++) { tmpM.compose(tmpV.set(t.x + fx, t.y + .42 - k * .42, t.z + fz), tmpQ.identity(), tmpV2.set(.16, .16, .16)); LOOK.tlMesh.setMatrixAt(i * 3 + k, tmpM); } });
  G.scene.add(LOOK.tlMesh);
  // parked cars share the traffic car shapes
  // a light parked-car shape: painted body and roof, dark glass band and wheels in one mesh (white parts take the paint)
  const pg = mergeParts([[BX, mtx(0, .75, 0, 0, 1.9, .75, 4), 0xffffff], [BX, mtx(0, 1.35, -.2, 0, 1.6, .65, 2), 0xffffff], [BX, mtx(0, 1.38, -.2, 0, 1.64, .42, 1.7), 0x3c5a8a],
    ...[[.82, 1.25], [-.82, 1.25], [.82, -1.25], [-.82, -1.25]].map(([x, z]) => [cylGeo(8), mtx(x, .38, z, 0, .38, .3, .38, 0, Math.PI / 2), 0x2b2d42])]);
  const n = LOOK.parked.length, pm = new T.InstancedMesh(pg, M({ vc: true, rough: .4 }), n);
  LOOK.parked.forEach((c, i) => { tmpM.compose(tmpV.set(c.x, c.y, c.z), tmpQ.setFromAxisAngle(UP, c.yaw), tmpV2.set(1, 1, 1)); pm.setMatrixAt(i, tmpM); pm.setColorAt(i, tmpC.set(CAR_COLS[Math.floor(hash2(c.x, c.z) * CAR_COLS.length)])); });
  LOOK.parked.forEach((c, i) => { c.i = i; c.col = pm.instanceColor ? new T.Color().fromArray(pm.instanceColor.array, i * 3) : null; });
  pm.castShadow = true; G.scene.add(pm); LOOK.parkedMesh = pm;
  // skid marks
  LOOK.skid = new T.InstancedMesh(new T.PlaneGeometry(.34, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x1d1f2a, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 260);
  for (let i = 0; i < 260; i++) LOOK.skid.setMatrixAt(i, tmpM.makeScale(0, 0, 0));
  LOOK.skid.frustumCulled = false; G.scene.add(LOOK.skid);
  // dizzy stars
  const ds = new T.Group(); for (let i = 0; i < 3; i++) { const s = new T.Mesh(new T.OctahedronGeometry(.11), new T.MeshBasicMaterial({ color: 0xffd23f })); ds.add(s); } LOOK.dizzy = ds;
}
function setEmissive(m, hex) { const r = m && m.userData && m.userData.pair; for (const k of ['lam', 'std', 'toon']) if (r && r[k]) r[k].emissive.setHex(hex); if (r) r.o.emissive = hex; }
// parked cars: bump one and it rocks on its springs, slides over a little where you hit it, and its alarm goes off
const PARK_ACT = new Set(), _pq = new T.Quaternion(), _pq2 = new T.Quaternion(), _pax = new T.Vector3();
function parkedHit(c, imp, nx, nz) {
  if (imp < 1.2 || (c.hitT || 0) > 0) return;
  c.hitT = .35;
  // the normal points from the parked car towards you, so it gets shoved the other way
  const push = clamp(imp * .09, .12, 1.6);
  const dx = -nx * push, dz = -nz * push;
  c.x += dx; c.z += dz; c.yaw += rand(-1, 1) * Math.min(.3, imp * .02);
  const b = c.box; b.x0 += dx; b.x1 += dx; b.z0 += dz; b.z1 += dz; gridAdd(b, b.x0, b.x1, b.z0, b.z1);
  c.y = terrainH(c.x, c.z);
  // tip away from the hit, then spring back
  c.tax = nz; c.taz = -nx; c.tv = (c.tv || 0) + clamp(imp * .05, .25, 1.4); c.ta = c.ta || 0;
  if (!c.alarm || c.alarm < 3) { c.alarm = 9; c.beepT = 0; c.beep = 0; addHeat(.5, 'A car alarm went off', V3(c.x, c.y, c.z)); }
  sfx(imp > 6 ? 'crash' : 'impact', { pos: V3(c.x, c.y + .8, c.z), v: clamp(imp / 10, .3, 1) });
  puff(V3(c.x - dx * 1.5, c.y + .8, c.z - dz * 1.5), Math.min(6, 1 + imp * .4), 0xffffff, { sp: 2 });
  PARK_ACT.add(c);
}
function parkedStep(dt) {
  const pm = LOOK.parkedMesh; if (!pm || !PARK_ACT.size) return;
  let colors = false;
  for (const c of PARK_ACT) {
    c.hitT = Math.max(0, (c.hitT || 0) - dt);
    // spring rock
    c.tv += (-90 * c.ta - 5 * c.tv) * dt; c.ta += c.tv * dt;
    // alarm: two-tone whoop and flashing lights
    if (c.alarm > 0) {
      c.alarm -= dt;
      if ((c.beepT -= dt) < 0) { c.beepT = .32; c.beep ^= 1; sfx('alarm', { pos: V3(c.x, c.y + 1, c.z), p: c.beep ? 1.25 : 1 }); }
      if (c.col) { pm.setColorAt(c.i, c.beep ? tmpC.copy(c.col).lerp(WHITE_C, .55) : c.col); colors = true; }
      if (c.alarm <= 0 && c.col) { pm.setColorAt(c.i, c.col); colors = true; }
    }
    _pax.set(c.tax || 1, 0, c.taz || 0).normalize();
    _pq.setFromAxisAngle(_pax, c.ta); _pq2.setFromAxisAngle(UP, c.yaw); _pq.multiply(_pq2);
    tmpM.compose(tmpV.set(c.x, c.y, c.z), _pq, tmpV2.set(1, 1, 1)); pm.setMatrixAt(c.i, tmpM);
    if (c.alarm <= 0 && Math.abs(c.ta) < .002 && Math.abs(c.tv) < .01 && c.hitT <= 0) PARK_ACT.delete(c);
  }
  pm.instanceMatrix.needsUpdate = true; if (colors && pm.instanceColor) pm.instanceColor.needsUpdate = true;
}
const WHITE_C = new T.Color(0xfff6c8);
function updateLook(dt) {
  parkedStep(dt);
  // time of day
  if (S.set.dn !== 0) G.tod = (G.tod + dt / LOOK.day) % 1; else G.tod = .45;
  const ang = (G.tod - .25) * TAU, el = Math.sin(ang);
  const night = smooth(.06, -.16, el), dusk = clamp(1 - Math.abs(el) / .3, 0, 1) * (1 - night * .6);
  U.night.value = night;
  const up2 = el > -.05 ? 1 : 0;
  if (up2) G.sunDir.set(Math.cos(ang) * .8, Math.max(.12, el), .45).normalize(); else G.sunDir.set(-Math.cos(ang) * .6, .7, .35).normalize();
  const sky = G.sky.material.uniforms, mix3 = (k, i) => tmpC.set(SKYP.day[i]).lerp(new T.Color(SKYP.dusk[i]), dusk).lerp(new T.Color(SKYP.night[i]), night);
  sky.top.value.copy(mix3(0, 0)); sky.mid.value.copy(mix3(0, 1)); sky.bot.value.copy(mix3(0, 2));
  G.scene.fog.color.copy(sky.mid.value);
  G.sun.color.copy(SKYP.sunDay).lerp(SKYP.sunDusk, dusk).lerp(SKYP.moon, night);
  G.sun.intensity = lerp(.78, .22, night) * (1 - dusk * .15);
  G.hemi.intensity = lerp(.58, .26, night); G.hemi.color.setHex(night > .5 ? 0x5a6aa8 : 0xe6f4ff);
  G.amb.intensity = lerp(.1, .14, night);
  U.light.value = lerp(1, .45, night);
  LOOK.stars.material.opacity = night * .9; LOOK.stars.position.copy(G.camera.position);
  if (G.signMat) setEmissive(G.signMat, night > .3 ? 0x8a8a8a : 0x000000);
  if (G.clouds) G.clouds.mesh.material.color && G.clouds.mesh.material.color.setScalar(lerp(1, .35, night));
  // traffic lights
  LOOK.tlT -= dt;
  if (LOOK.tlT < 0) {
    LOOK.tlT = .25;
    const cam = G.camera.position;
    LOOK.tl.forEach((t, i) => {
      if (Math.abs(t.x - cam.x) > 200 || Math.abs(t.z - cam.z) > 200) return;
      const s = tlState(t.ix, t.iz, t.axis);
      LOOK.tlMesh.setColorAt(i * 3, tmpC.set(s === 'r' ? 0xff3b2f : 0x3a1a1a)); LOOK.tlMesh.setColorAt(i * 3 + 1, tmpC.set(s === 'y' ? 0xffc21a : 0x3a321a)); LOOK.tlMesh.setColorAt(i * 3 + 2, tmpC.set(s === 'g' ? 0x3cff7a : 0x1a3a22));
    });
    LOOK.tlMesh.instanceColor.needsUpdate = true;
  }
  // glows
  const H = LOOK.halos; let n = 0;
  if (night > .05) {
    const cam = G.camera.position, q = G.camera.quaternion, lim = G.quality.id === 'low' ? 90 : 170, cap = G.quality.id === 'low' ? 90 : 320;
    const add = (x, y, z, s, col) => { if (n >= cap) return; tmpM.compose(tmpV.set(x, y, z), q, tmpV2.set(s, s, s)); H.setMatrixAt(n, tmpM); H.setColorAt(n, tmpC.set(col)); n++; };
    for (const l of W.lamps) if (!l.broken && Math.abs(l.x - cam.x) < lim && Math.abs(l.z - cam.z) < lim) add(l.x, l.y + 5.3, l.z, 3.2, 0xffd27a);
    const nc = Math.min(LIFE.cars.length, G.quality.cars);
    for (let i = 0; i < nc; i++) { const c = LIFE.cars[i]; if (Math.abs(c.x - cam.x) > lim || Math.abs(c.z - cam.z) > lim) continue; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); for (const s of [-.6, .6]) { add(c.x + fx * 2.1 - fz * s, c.y + .8, c.z + fz * 2.1 + fx * s, 1.6, 0xfff2c0); add(c.x - fx * 2.1 - fz * s, c.y + .85, c.z - fz * 2.1 + fx * s, .9, 0xff3020); } }
    const v = G.myVehicle;
    if (v && G.playing) { const f = v.fwd(tmpV3), fx = f.x, fz = f.z, hw = v.def.w * .32; for (const s of [-hw, hw]) add(v.pos.x + fx * v.def.l / 2 - fz * s, v.pos.y + v.def.h * .4, v.pos.z + fz * v.def.l / 2 + fx * s, 2, 0xfff2c0); }
    for (const rp of NET.remoteList()) if (rp.veh) add(rp.veh.pos.x, rp.veh.pos.y + 1, rp.veh.pos.z, 2.4, 0xfff2c0);
    H.material.opacity = Math.min(1, night * 1.3);
  }
  H.count = n; H.instanceMatrix.needsUpdate = true; if (H.instanceColor) H.instanceColor.needsUpdate = true;
  if (G.playing) vehicleFx(dt);
  updatePops(dt);
  // dizzy stars over the courier after a tumble
  const P = G.player;
  if (P && P.dizzy > 0) {
    P.dizzy -= dt; const ds = LOOK.dizzy;
    if (ds.parent !== P.rig.p.head) P.rig.p.head.add(ds);
    ds.position.set(0, .82, 0); ds.children.forEach((s, i) => { const a = G.clock * 5 + i * TAU / 3; s.position.set(Math.cos(a) * .42, Math.sin(G.clock * 7 + i) * .05, Math.sin(a) * .42); s.rotation.y = G.clock * 6; });
    if (P.dizzy <= 0) P.rig.p.head.remove(ds);
  }
  if (P && P.rig.p.mouthO && P.state === 'ragdoll') { P.rig.p.mouth.visible = false; P.rig.p.mouthO.visible = true; }
  // speed lines
  const sl = $('#speedLines');
  if (sl) { const v2 = P && P.state === 'drive' ? P.vehicle : null, k = v2 ? clamp((v2.speed - 20) / 18, 0, 1) + (v2.nitroOn ? .6 : 0) : P && P.launched ? .8 : 0; const o = G.quality.id === 'low' ? 0 : Math.min(.9, k); if (Math.abs((+sl.style.opacity || 0) - o) > .02) sl.style.opacity = o.toFixed(2); }
}
// skid marks, exhaust and dust from the player's vehicle
function vehicleFx(dt) {
  const P = G.player, v = P && P.state === 'drive' ? P.vehicle : null; if (!v || !v.grounded) return;
  const f = v.fwd(tmpV3), vR = v.vel.x * -f.z + v.vel.z * f.x, sp = v.speed, q = G.quality.id;
  if (q !== 'low' && sp > 4 && (Math.abs(vR) > 3.2 || (v.input.hb && sp > 6))) {
    const len = Math.max(.6, sp * dt * 1.1), yaw = Math.atan2(v.vel.x, v.vel.z);
    for (const s of [-1, 1]) {
      const wx = v.pos.x - f.x * v.def.l * .35 - f.z * s * v.def.w * .4, wz = v.pos.z - f.z * v.def.l * .35 + f.x * s * v.def.w * .4;
      tmpM.compose(tmpV.set(wx, groundAt(wx, wz, v.pos.y + .5) + .04, wz), tmpQ.setFromAxisAngle(UP, yaw), tmpV2.set(1, 1, len));
      LOOK.skid.setMatrixAt(LOOK.skidI, tmpM); LOOK.skidI = (LOOK.skidI + 1) % 260;
    }
    LOOK.skid.instanceMatrix.needsUpdate = true;
    if (Math.random() < .3) sfx('step', { surf: 'road', v: .3 });
  }
  LOOK.puffT -= dt;
  if (LOOK.puffT < 0) {
    LOOK.puffT = q === 'low' ? .25 : .08;
    const surf = SURF_NAME[surfAt(v.pos.x, v.pos.z)];
    if (sp > 6 && (surf === 'dirt' || surf === 'sand' || surf === 'grass')) puff(tmpV.set(v.pos.x - f.x * v.def.l / 2, v.pos.y + .2, v.pos.z - f.z * v.def.l / 2), 2, surf === 'grass' ? 0xb8d890 : surf === 'sand' ? 0xf3dca0 : 0xd0a070, { s: .45, up: .8 });
    else if (v.input.thr > 0 && sp < 12 && v.def.eng[0]) puff(tmpV.set(v.pos.x - f.x * (v.def.l / 2 + .2), v.pos.y + .5, v.pos.z - f.z * (v.def.l / 2 + .2)), 1, 0xb8bcc8, { s: .25, up: .6, sp: .4 });
  }
}
// floating pop-up text in the world: money, stunts, customer bubbles
function worldPop(pos, html, cls, life = 1.4, rise = 1.6) {
  let el = LOOK.pops.find(p => p.t <= 0);
  if (!el) { if (LOOK.pops.length > 12) el = LOOK.pops[0]; else { el = { el: document.createElement('div') }; el.el.className = 'wpop'; $('#hud').appendChild(el.el); LOOK.pops.push(el); } }
  el.el.className = 'wpop ' + (cls || ''); el.el.innerHTML = html; el.pos = pos.clone(); el.t = life; el.life = life; el.rise = rise; el.el.style.display = 'block';
}
function updatePops(dt) {
  for (const p of LOOK.pops) {
    if (p.t <= 0) continue;
    p.t -= dt; const k = 1 - p.t / p.life;
    projV.set(p.pos.x, p.pos.y + k * p.rise, p.pos.z).project(G.camera);
    if (p.t <= 0 || projV.z > 1) { p.el.style.display = 'none'; continue; }
    p.el.style.transform = `translate(${(projV.x * .5 + .5) * innerWidth}px,${(-projV.y * .5 + .5) * innerHeight}px) translate(-50%,-50%) scale(${k < .15 ? .6 + k * 2.6 : 1})`;
    p.el.style.opacity = k > .7 ? ((1 - k) / .3).toFixed(2) : '1';
  }
}
