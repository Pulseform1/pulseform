// Mayhem: things that set each other off. Explosive barrels that chain, three chaos events (meteor shower, twister,
// chicken stampede), coworkers who can ram and run each other over, and crashes that show on the van (sparks, smoke,
// bits falling off). All of it is cheap: pooled meshes, particle counts scaled by G.quality.parts.
// (DESIGN_NOTES: "escalation and chain reactions", "friends are the best obstacle", "failure is the best content".)
const MAY = { brl: [], fuse: [], chain: 0, chainT: 0, met: [], metT: 0, tw: null, herd: [], herdT: 0, deb: [], ramT: 0, overT: {}, dmg: 0, smokeT: 0, lift: 0, mats: {} };
const mmat = (c, o) => MAY.mats[c] || (MAY.mats[c] = new T.MeshBasicMaterial(Object.assign({ color: c }, o || {})));
// ---------- explosive barrels ----------
// one mesh per barrel (a red drum, its bands baked into vertex colours) so forty of them cost forty draws at most
function barrelMesh() {
  if (!MAY.bGeo) {
    const g = new T.CylinderGeometry(.42, .42, 1.1, 12, 6), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), band = Math.abs(y - .25) < .06 || Math.abs(y + .25) < .06; c.set(band ? 0x2b2d42 : Math.abs(p.getX(i)) < .16 && p.getZ(i) > .3 && Math.abs(y) < .14 ? 0xffd23f : 0xe0464e); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.translate(0, .55, 0); MAY.bGeo = g; MAY.bMat = M({ color: 0xffffff, rough: .5 }); MAY.bMat.vertexColors = true;
  }
  const m = new T.Mesh(MAY.bGeo, MAY.bMat); m.castShadow = true; return m;
}
function barrelsInit() {
  if (MAY.brl.length) return;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 14; k++) {
    const onX = rnd() < .5, side = rnd() < .5 ? -1 : 1, off = side * (W.RW / 2 + 1.3);
    let x, z;
    if (onX) { x = W.RX[1 + Math.floor(rnd() * (W.RX.length - 2))] + off; z = W.RZ[Math.floor(rnd() * (W.RZ.length - 1))] + 26 + rnd() * 28; }
    else { z = W.RZ[1 + Math.floor(rnd() * (W.RZ.length - 2))] + off; x = W.RX[Math.floor(rnd() * (W.RX.length - 1))] + 26 + rnd() * 30; }
    if (inRiver(z) || inRiver(z + 6) || inRiver(z - 6) || Math.hypot(x - W.board.x, z - W.board.z) < 40) continue;
    const n = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) { const bx = x + (onX ? (i % 2) * .5 : i * 1.5), bz = z + (onX ? i * 1.5 : (i % 2) * .5), m = barrelMesh(); m.position.set(bx, groundAt(bx, bz, 30), bz); m.rotation.y = rnd() * 6; G.scene.add(m); MAY.brl.push({ m, x: bx, y: m.position.y, z: bz, t: 0 }); }
  }
}
function barrelPop(b, delay) { if (b.t > 0 || b.fuse) return; b.fuse = true; MAY.fuse.push({ b, t: delay || 0 }); }
function barrelBoom(b) {
  b.fuse = false; b.t = 50; b.m.visible = false;
  MAY.chain = MAY.chainT > 0 ? MAY.chain + 1 : 1; MAY.chainT = 1.2;
  const at = V3(b.x, b.y + .6, b.z); explodeAt(at, 6.5, 'barrel');
  const near = Math.hypot(G.player.pos.x - b.x, G.player.pos.z - b.z) < 40;
  if (near) { if (MAY.chain === 1) comboAdd('KABOOM', 150, at); else comboAdd('CHAIN REACTION x' + MAY.chain, 120 * MAY.chain, at); if (MAY.chain >= 4) achieve('chain'); }
}
// (from explodeAt) anything that blows up near a barrel lights it
function barrelsBlast(at, r) { for (const b of MAY.brl) if (b.t <= 0 && !b.fuse && Math.hypot(b.x - at.x, b.z - at.z) < r + 1.5 && Math.abs(b.y - at.y) < r + 2) barrelPop(b, rand(.16, .34)); }
function barrelsStep(dt) {
  const P = G.player, v = P.state === 'drive' ? P.vehicle : null;
  if (MAY.chainT > 0) MAY.chainT -= dt;
  for (let i = MAY.fuse.length - 1; i >= 0; i--) { const f = MAY.fuse[i]; if ((f.t -= dt) <= 0) { MAY.fuse.splice(i, 1); barrelBoom(f.b); } }
  for (const b of MAY.brl) {
    const far = Math.abs(P.pos.x - b.x) > 110 || Math.abs(P.pos.z - b.z) > 110;
    if (far) { if (b.m.visible && b.t <= 0) b.m.visible = false; continue; } else if (!b.m.visible && b.t <= 0 && !b.fuse) b.m.visible = true;
    if (b.t > 0) { b.t -= dt; if (b.t <= 0 && Math.hypot(P.pos.x - b.x, P.pos.z - b.z) > 30) b.m.visible = true; else if (b.t <= 0) b.t = 3; continue; }
    if (b.fuse) { b.m.scale.setScalar(1 + Math.sin(G.clock * 40) * .08); continue; }
    if (v && Math.abs(v.pos.x - b.x) < 3 && Math.abs(v.pos.z - b.z) < 3 && Math.hypot(v.pos.x - b.x, v.pos.z - b.z) < v.def.w / 2 + .75 && Math.abs(v.pos.y - b.y) < 2.5) { if (v.speed > 5) barrelPop(b, 0); else { const dx = v.pos.x - b.x, dz = v.pos.z - b.z, d = Math.hypot(dx, dz) || 1, r = v.def.w / 2 + .75; v.pos.x = b.x + dx / d * r; v.pos.z = b.z + dz / d * r; } }
  }
}
// ---------- chaos events ----------
function meteorNew() {
  const ring = new T.Mesh(new T.RingGeometry(.82, 1, 24), mmat(0xff5a1f, { transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2;
  const rock = new T.Group(); dmesh(rock, sphereGeo(8), 0x4a3b2a, 0, 0, 0, 1.1, .9, 1); dmesh(rock, sphereGeo(8), mmat(0xffb347), 0, .5, 0, .8, 1.5, .8);
  G.scene.add(ring, rock); return { ring, rock, x: 0, y: 0, z: 0, t: 0, on: false };
}
function meteorDrop(c, vel) {
  let m = MAY.met.find(q => !q.on); if (!m) { if (MAY.met.length >= 7) return; m = meteorNew(); MAY.met.push(m); }
  const a = rand(0, TAU), d = rand(4, 24); m.x = c.x + vel.x * 1.4 + Math.cos(a) * d; m.z = c.z + vel.z * 1.4 + Math.sin(a) * d; m.y = groundAt(m.x, m.z, c.y + 8); m.t = 0; m.on = true; m.ring.visible = m.rock.visible = true;
  m.ring.position.set(m.x, m.y + .12, m.z);
}
function meteorsStep(dt, c, vel) {
  if (G.eventId === 'meteors' && (MAY.metT -= dt) < 0) { MAY.metT = G.quality.id === 'low' ? 1.3 : .8; meteorDrop(c, vel); }
  for (const m of MAY.met) {
    if (!m.on) continue; m.t += dt; const k = m.t / 1.7;
    m.ring.scale.setScalar(5.5 * (1.25 - k * .25)); m.ring.material.opacity = .5 + Math.sin(m.t * 22) * .3;
    m.rock.position.set(m.x + (1 - k) * 16, m.y + (1 - k) * 46, m.z + (1 - k) * 9); m.rock.rotation.x += dt * 5; m.rock.rotation.z += dt * 3;
    if (Math.random() < dt * 24 * G.quality.parts) spawnFX(FX.puff, { x: m.rock.position.x, y: m.rock.position.y + 1, z: m.rock.position.z, vy: 1, life: .6, s: .5, col: pick([0xff8a1f, 0xffd23f, 0x555555]), grow: 1 });
    if (k >= 1) { m.on = false; m.ring.visible = m.rock.visible = false; explodeAt(V3(m.x, m.y + .5, m.z), 5.5, 'meteor'); }
  }
}
function twisterNew() {
  const g = new T.Group(), mat = new T.MeshBasicMaterial({ color: 0xb9c0cc, transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide }), rings = [];
  for (let i = 0; i < 8; i++) { const r = 1.2 + i * 1.15, m = new T.Mesh(new T.CylinderGeometry(r + .9, r, 3.4, 14, 1, true), mat); m.position.y = 1.7 + i * 3.2; g.add(m); rings.push(m); }
  g.visible = false; G.scene.add(g); return { g, rings, x: 0, z: 0, y: 0, on: false, wob: 0 };
}
function twisterStep(dt, c) {
  const on = G.eventId === 'tornado'; let w = MAY.tw;
  if (!on) { if (w && w.on) { w.on = false; w.g.visible = false; } return; }
  if (!w) w = MAY.tw = twisterNew();
  if (!w.on) { const a = rand(0, TAU); w.on = true; w.g.visible = true; w.x = c.x + Math.cos(a) * 45; w.z = c.z + Math.sin(a) * 45; }
  const P = G.player, dx = c.x - w.x, dz = c.z - w.z, d = Math.hypot(dx, dz) || 1, sp = d > 60 ? 16 : 7.5, t = G.clock;
  w.x += (dx / d * sp + Math.sin(t * .9) * 5) * dt; w.z += (dz / d * sp + Math.cos(t * .7) * 5) * dt; w.y = groundAt(w.x, w.z, c.y + 6);
  w.g.position.set(w.x, w.y, w.z); w.rings.forEach((m, i) => { m.rotation.y = t * (5 - i * .3); m.position.x = Math.sin(t * 2 + i * .6) * i * .35; m.position.z = Math.cos(t * 1.7 + i * .6) * i * .35; });
  if (Math.random() < dt * 30 * G.quality.parts) { const a = rand(0, TAU), r = rand(1, 5); spawnFX(FX.puff, { x: w.x + Math.cos(a) * r, y: w.y + rand(0, 3), z: w.z + Math.sin(a) * r, vx: -Math.sin(a) * 9, vy: rand(4, 9), vz: Math.cos(a) * 9, life: 1.2, s: rand(.2, .4), col: pick([0xc8c2b4, 0x9aa0aa, 0x7ccf6a]), grow: .6 }); }
  const R = 8;
  for (const p of LIFE.peds) { if (p.rag) continue; const qx = p.x - w.x, qz = p.z - w.z, q = Math.hypot(qx, qz) || 1; if (q < R) knockPed(p, V3(-qz / q * 8, rand(11, 16), qx / q * 8)); }
  for (let i = 0; i < Math.min(LIFE.cars.length, G.quality.cars); i++) { const k = LIFE.cars[i]; if (k.knock) continue; const qx = k.x - w.x, qz = k.z - w.z, q = Math.hypot(qx, qz) || 1; if (q < R - 2) k.knock = { t: 0, vx: -qz / q * 9, vz: qx / q * 9, vy: rand(11, 15), spin: rand(-6, 6), roll: 0, rs: rand(-6, 6), smoke: true }; }
  for (const p of PK.list) { if (!p.body || p.state !== 'loose' || (p.net && p.net.remote)) continue; const q = p.mesh.position, qx = q.x - w.x, qz = q.z - w.z, qd = Math.hypot(qx, qz) || 1; if (qd < R) { const ms = PKG[p.type].mass * dt; p.body.applyImpulse({ x: (-qz / qd * 14 - qx / qd * 6) * ms, y: 34 * ms, z: (qx / qd * 14 - qz / qd * 6) * ms }, true); } }
  if (P.state === 'walk' && d < 4.5) knockPlayer(V3(-dz / d * 9, 15, dx / d * 9), 'twister');
  const v = G.myVehicle;
  if (v && !v.remote) { const qx = v.pos.x - w.x, qz = v.pos.z - w.z, q = Math.hypot(qx, qz) || 1;
    if (q < R && v.pos.y - w.y < 16) { v.grounded = false; v.vy = Math.min(13, Math.max(v.vy, 0) + 46 * dt); v.vel.x += (-qz / q * 30 - qx / q * 12) * dt; v.vel.z += (qx / q * 30 - qz / q * 12) * dt; v.yawVel = (v.yawVel || 0) + 9 * dt; MAY.lift += dt; if (MAY.lift > 1.2) { MAY.lift = -6; comboAdd('TWISTER RIDE', 400); } }
    else if (MAY.lift > 0) MAY.lift = 0; else if (MAY.lift < 0) MAY.lift = Math.min(0, MAY.lift + dt); }
}
function chickMesh() {
  const g = new T.Group();
  dmesh(g, sphereGeo(10), 0xffffff, 0, .75, 0, .6, .62, .75); dmesh(g, sphereGeo(8), 0xffffff, 0, 1.35, .45, .36); dmesh(g, coneGeo(6), 0xff8a1f, 0, 1.32, .86, .12, .26, .12, Math.PI / 2); dmesh(g, sphereGeo(6), 0xe0464e, 0, 1.68, .42, .12, .2, .24); dmesh(g, coneGeo(6), 0xffffff, 0, .95, -.7, .3, .6, .14, -1);
  for (const s of [-1, 1]) dmesh(g, cylGeo(6), 0xff8a1f, s * .22, .14, 0, .05, .3, .05);
  g.visible = false; G.scene.add(g); return g;
}
function herdStep(dt, c, vel) {
  if (G.eventId === 'stampede' && (MAY.herdT -= dt) < 0) {
    MAY.herdT = 5.5; const n = G.quality.id === 'low' ? 7 : 12, sp = Math.hypot(vel.x, vel.z), a = sp > 3 ? Math.atan2(vel.x, vel.z) + rand(-.5, .5) : rand(0, TAU), fx = Math.sin(a), fz = Math.cos(a);
    for (let i = 0; i < n; i++) { let h = MAY.herd.find(q => !q.on); if (!h) { if (MAY.herd.length >= 24) break; h = { m: chickMesh(), on: false }; MAY.herd.push(h); }
      const side = (i - n / 2) * 1.7 + rand(-.5, .5), back = 48 + rand(0, 12) + sp * 2;
      Object.assign(h, { on: true, x: c.x + fx * back + fz * side, z: c.z + fz * back - fx * side, y: c.y, vx: -fx * rand(13, 17), vz: -fz * rand(13, 17), vy: 0, fly: false, t: 0, ph: rand(0, 6) }); h.m.visible = true; h.m.rotation.set(0, Math.atan2(h.vx, h.vz), 0); }
    sfx('cluck', { v: 1 });
  }
  const P = G.player, v = P.state === 'drive' ? P.vehicle : null;
  for (const h of MAY.herd) {
    if (!h.on) continue; h.t += dt; h.x += h.vx * dt; h.z += h.vz * dt;
    if (h.fly) { h.vy -= PH.G * dt; h.y += h.vy * dt; h.m.rotation.x += dt * 9; if (h.y < groundAt(h.x, h.z, h.y + 2) - 1 || h.t > 9) { h.on = false; h.m.visible = false; } }
    else {
      h.y = groundAt(h.x, h.z, h.y + 1.5) + Math.abs(Math.sin(h.t * 13 + h.ph)) * .45;
      if (h.t > 8) { h.on = false; h.m.visible = false; puff(V3(h.x, h.y + 1, h.z), 4, 0xffffff); continue; }
      if (v && Math.abs(v.pos.y - h.y) < 2.5 && Math.hypot(v.pos.x - h.x, v.pos.z - h.z) < v.def.w / 2 + .9) { v.vel.x += h.vx * .28; v.vel.z += h.vz * .28; v.crash(6); h.fly = true; h.vy = rand(7, 11); h.vx = h.vx * -.3 + rand(-5, 5); h.vz = h.vz * -.3 + rand(-5, 5); sfx('cluck', { pos: v.pos, p: rand(1.1, 1.5) }); puff(V3(h.x, h.y + 1, h.z), 8, 0xffffff, { sp: 3 }); comboAdd('POULTRY IN MOTION', 90); }
      else if (P.state === 'walk' && Math.abs(P.pos.y - h.y) < 2 && Math.hypot(P.pos.x - h.x, P.pos.z - h.z) < 1.2) { knockPlayer(V3(h.vx * .6, 6, h.vz * .6), 'chicken'); sfx('cluck', { pos: P.pos, p: 1.3 }); }
      if (Math.random() < dt * 2) for (const p of LIFE.peds) if (!p.rag && Math.abs(p.x - h.x) < 1 && Math.abs(p.z - h.z) < 1) { knockPed(p, V3(h.vx * .5, 6, h.vz * .5)); break; }
    }
    h.m.position.set(h.x, h.y, h.z);
  }
}
// ---------- coworkers: ramming and running over ----------
function mayhemCoworkers(dt) {
  if (!NET.active) return;
  const P = G.player, v = P.state === 'drive' ? P.vehicle : null; if (MAY.ramT > 0) MAY.ramT -= dt;
  if (!v) return;
  for (const rp of NET.remoteList()) {
    if (rp.veh) {
      const dx = v.pos.x - rp.veh.pos.x, dz = v.pos.z - rp.veh.pos.z, d = Math.hypot(dx, dz) || 1, r = (v.def.w + rp.veh.def.w) / 2 + .5;
      if (d > r || Math.abs(v.pos.y - rp.veh.pos.y) > 2.2) continue;
      const rs = rp.vspeed || 0, rvx = Math.sin(rp.veh.yaw) * rs, rvz = Math.cos(rp.veh.yaw) * rs, nx = dx / d, nz = dz / d, close = (rvx - v.vel.x) * nx + (rvz - v.vel.z) * nz;
      v.pos.x = rp.veh.pos.x + nx * r; v.pos.z = rp.veh.pos.z + nz * r;
      if (close > 5 && MAY.ramT <= 0) {
        MAY.ramT = 1.2; const mine = v.speed > rs + 1;
        v.vel.x += nx * close * (mine ? .55 : .95); v.vel.z += nz * close * (mine ? .55 : .95); if (close > 11) { v.vy = 3 + close * .15; v.grounded = false; } v.yawVel = (v.yawVel || 0) + rand(-3, 3); v.crash(Math.min(22, close));
        if (mine) { comboAdd('RAMMED ' + rp.name.toUpperCase(), 150 + Math.round(close * 8)); S.st.rams = (S.st.rams || 0) + 1; if (S.st.rams >= 10) achieve('hr'); NET.send({ t: 'emote', e: 5, s: ('rammed ' + rp.name).slice(0, 24) }); }
        else toast(`${rp.name} rammed you. File a complaint.`, 'bad', '💥');
      }
    } else {
      const dx = rp.pos.x - v.pos.x, dz = rp.pos.z - v.pos.z, d = Math.hypot(dx, dz);
      if (d < v.def.w / 2 + .7 && v.speed > 5 && Math.abs(rp.pos.y - v.pos.y) < 2 && !(MAY.overT[rp.id] > G.clock)) {
        MAY.overT[rp.id] = G.clock + 3.5; comboAdd('RAN OVER ' + rp.name.toUpperCase(), 250); sfx('bonk', { pos: rp.pos }); shake(.3);
        S.st.rams = (S.st.rams || 0) + 1; if (S.st.rams >= 10) achieve('hr'); NET.send({ t: 'emote', e: 5, s: ('ran over ' + rp.name).slice(0, 24) });
      }
    }
  }
}
// (from the player's knock by a coworker's vehicle) it is a workplace accident, so it pays
function mayhemRunOver(rp) { addMoney(15); if (G.run) G.run.earned += 15; worldPop(G.player.pos.clone().add(V3(0, 2.4, 0)), '+$15 INJURY PAY', 'money', 1.6, 1.4); toast(`${rp.name} ran you over. HR has been informed.`, '', '🚑'); }
// ---------- crashes that show ----------
function debrisNew() { const m = new T.Mesh(BX, dmat(0xd9dbe4)); m.castShadow = true; m.visible = false; G.scene.add(m); return { m, on: false }; }
function debrisFling(pos, vel, col, s) {
  let d = MAY.deb.find(q => !q.on); if (!d) { if (MAY.deb.length >= 10) d = MAY.deb[0]; else { d = debrisNew(); MAY.deb.push(d); } }
  Object.assign(d, { on: true, x: pos.x, y: pos.y, z: pos.z, vx: vel.x, vy: vel.y, vz: vel.z, t: 0 }); d.m.material = dmat(col); d.m.scale.set(s[0], s[1], s[2]); d.m.visible = true;
}
function mayhemCrash(imp) {
  const v = G.myVehicle; if (!v) return;
  const f = v.fwd(tmpV), n = Math.round(clamp(imp, 4, 22) * G.quality.parts) + 3;
  for (let i = 0; i < n; i++) spawnFX(FX.puff, { x: v.pos.x + f.x * v.def.l * .45 + rand(-.6, .6), y: v.pos.y + rand(.3, 1.1), z: v.pos.z + f.z * v.def.l * .45 + rand(-.6, .6), vx: rand(-7, 7) - v.vel.x * .2, vy: rand(2, 8), vz: rand(-7, 7) - v.vel.z * .2, life: rand(.25, .6), s: rand(.04, .08), g: -22, drag: .6, col: pick([0xffd23f, 0xfff1a8, 0xff8a1f]), grow: 0 });
  MAY.dmg = Math.min(130, MAY.dmg + imp * 1.6);
  if (imp > 11) { const bits = [[0x2b2d42, [v.def.w * .9, .16, .2]], [0xd9dbe4, [.5, .06, .7]], [0x2b2d42, [.5, .5, .2]], [0xfff1a8, [.2, .2, .1]]], b = pick(bits); debrisFling(V3(v.pos.x + f.x * v.def.l * .5, v.pos.y + .7, v.pos.z + f.z * v.def.l * .5), V3(v.vel.x * .5 + rand(-4, 4), rand(4, 8), v.vel.z * .5 + rand(-4, 4)), b[0], b[1]); }
  if (imp > 17) worldPop(v.pos.clone().add(V3(0, v.def.h + 1.2, 0)), pick(['THAT WILL BUFF OUT', 'INSURANCE!', 'OW', 'STILL DRIVES', 'NOT MY VAN']), 'stunt', 1.3, 1.2);
}
function mayhemDamageStep(dt) {
  const v = G.myVehicle;
  for (const d of MAY.deb) { if (!d.on) continue; d.t += dt; d.vy -= PH.G * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; const g = groundAt(d.x, d.z, d.y + 1) + .1; if (d.y < g) { d.y = g; d.vy *= -.35; d.vx *= .6; d.vz *= .6; } else { d.m.rotation.x += dt * 8; d.m.rotation.z += dt * 6; } d.m.position.set(d.x, d.y, d.z); if (d.t > 7) { d.on = false; d.m.visible = false; } }
  if (!v) return;
  if (MAY.dmg > 0) MAY.dmg = Math.max(0, MAY.dmg - dt * (Math.hypot(v.pos.x - W.board.x, v.pos.z - W.board.z) < 30 ? 40 : .8));
  if (MAY.dmg > 28 && (MAY.smokeT -= dt) < 0) {
    const hot = MAY.dmg > 85; MAY.smokeT = (hot ? .05 : .11) / Math.max(.3, G.quality.parts); const f = v.fwd(tmpV);
    spawnFX(FX.puff, { x: v.pos.x + f.x * v.def.l * .38 + rand(-.25, .25), y: v.pos.y + v.def.h * .62, z: v.pos.z + f.z * v.def.l * .38 + rand(-.25, .25), vx: rand(-.4, .4), vy: rand(1.4, 2.6), vz: rand(-.4, .4), life: rand(.8, 1.5), s: rand(.14, .26), col: hot ? pick([0x2a2a2a, 0x444444, 0xff8a1f]) : pick([0xdddddd, 0xaaaaaa]), grow: 1 });
  }
}
// ---------- one step for all of it ----------
function mayhemStep(dt) {
  if (!G.playing || !G.player) return;
  barrelsInit();
  const P = G.player, v = P.state === 'drive' ? P.vehicle : null, c = v ? v.pos : P.pos, vel = v ? v.vel : P.vel;
  barrelsStep(dt); meteorsStep(dt, c, vel); twisterStep(dt, c); herdStep(dt, c, vel); mayhemCoworkers(dt); mayhemDamageStep(dt);
}
function mayhemReset() {
  for (const m of MAY.met) { m.on = false; m.ring.visible = m.rock.visible = false; } for (const h of MAY.herd) { h.on = false; h.m.visible = false; } for (const d of MAY.deb) { d.on = false; d.m.visible = false; }
  if (MAY.tw) { MAY.tw.on = false; MAY.tw.g.visible = false; } for (const b of MAY.brl) { b.t = 0; b.fuse = false; b.m.visible = true; b.m.scale.setScalar(1); }
  MAY.fuse.length = 0; MAY.dmg = 0; MAY.chain = 0; MAY.lift = 0; MAY.herdT = MAY.metT = 0;
}
bus.on('crash', mayhemCrash);
Object.assign(DD, { barrels: () => MAY.brl.map(b => [+b.x.toFixed(1), +b.z.toFixed(1), b.t > 0 ? 1 : 0]), popBarrel: i => { barrelPop(MAY.brl[i || 0], 0); return true; }, mayhem: () => ({ met: MAY.met.filter(m => m.on).length, herd: MAY.herd.filter(h => h.on).length, tw: !!(MAY.tw && MAY.tw.on), tws: MAY.tw ? [+MAY.tw.x.toFixed(1), +MAY.tw.z.toFixed(1)] : null, dmg: Math.round(MAY.dmg), deb: MAY.deb.filter(d => d.on).length, chain: MAY.chain, brl: MAY.brl.length, down: MAY.brl.filter(b => b.t > 0).length }), dmg: n => { MAY.dmg = n; return n; } });
