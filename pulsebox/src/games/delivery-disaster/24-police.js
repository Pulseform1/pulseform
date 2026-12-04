// Police: hitting people, dogs and traffic raises your wanted level (up to 5 stars). Cop cars chase you along the roads;
// if they box you in while you're slow or on foot you're BUSTED and fined. Get far enough away for long enough and they give up.
const COP_DEF = { id: 'cop', name: 'Police Cruiser', w: 2.1, l: 4.5, h: 2, wheel: .42, seat: [-.45, .5, .3] };
const POL = { heat: 0, stars: 0, cars: [], pool: [], seenT: 0, sirenT: 0, bustT: 0, cool: 0, bustedT: 0, msgT: 0 };
// heat needed for each star: five stars takes a real rampage
const STAR_AT = [0, .01, 3, 6.5, 10, 14];
const starsFor = h => { let s = 0; for (let i = 1; i < STAR_AT.length; i++) if (h >= STAR_AT[i]) s = i; return s; };
const polOn = () => G.playing && !NET.active && G.mode !== 'coop' && G.mode !== 'comp' && S.set.police !== 0;
function addHeat(n, why) {
  if (!polOn() || POL.bustedT > 0) return;
  const before = POL.stars;
  POL.heat = Math.min(17, POL.heat + n); POL.seenT = 0;
  POL.stars = starsFor(POL.heat);
  if (POL.stars > before) {
    if (before === 0) { toast(`🚨 ${why}! The police are after you. Lose them or pay up.`, 'bad', '🚓'); sfx('siren'); }
    else toast(`Wanted level ${'★'.repeat(POL.stars)}`, 'bad', '🚓');
  }
}
bus.on('pedHit', () => addHeat(2, 'You bonked a pedestrian'));
bus.on('animalHit', () => addHeat(2, 'You bonked a dog'));
bus.on('carHit', () => addHeat(1, 'You smashed into traffic'));
function copCar() {
  const c = POL.pool.pop() || { mdl: vehicleModel(COP_DEF, null), pos: V3(), yaw: 0, sp: 0, wp: [], repath: 0, spin: 0, stuck: 0 };
  c.sp = 0; c.wp = []; c.repath = 0; c.spin = 0; c.stuck = 0; c.flash = Math.random() * 2;
  if (c.wreck) { c.mdl.group.traverse(o => { if (o.isMesh && o.userData.c0 !== undefined) o.material.color.setHex(o.userData.c0); }); c.wreck = null; }
  c.hits = 0; c.hitMax = 0;
  G.scene.add(c.mdl.group); POL.cars.push(c); return c;
}
function freeCop(c) { G.scene.remove(c.mdl.group); POL.cars.splice(POL.cars.indexOf(c), 1); POL.pool.push(c); }
function polReset() { while (POL.cars.length) freeCop(POL.cars[0]); POL.heat = 0; POL.stars = 0; POL.seenT = 0; POL.bustT = 0; POL.bustedT = 0; }
// spawn on a road 60-90 m from the player, out of sight behind them if possible
function spawnCop(px, pz) {
  for (let k = 0; k < 12; k++) {
    const a = Math.random() * TAU, r = rand(60, 90);
    let x = px + Math.sin(a) * r, z = pz + Math.cos(a) * r;
    if (Math.random() < .5) x = W.RX.reduce((b, rx) => Math.abs(rx - x) < Math.abs(b - x) ? rx : b, W.RX[0]) + 3;
    else z = W.RZ.reduce((b, rz) => Math.abs(rz - z) < Math.abs(b - z) ? rz : b, W.RZ[0]) + 3;
    if (Math.abs(x) > 330 || Math.abs(z) > 330) continue;
    collideCircle(x, z, 1.6, groundAt(x, z, 40), 2); if (CC.hit) continue;
    const c = copCar(); c.pos.set(x, groundAt(x, z, 40), z); c.yaw = Math.atan2(px - x, pz - z); return c;
  }
  return null;
}
function policeStep(dt) {
  if (!polOn()) { if (POL.cars.length || POL.heat) polReset(); return; }
  const P = G.player; if (!P) return;
  const pv = P.state === 'drive' ? G.myVehicle : null, tgt = pv ? pv.pos : P.pos, tspeed = pv ? Math.abs(pv.speed) : P.hspeed || 0;
  if (POL.bustedT > 0) { POL.bustedT -= dt; }
  // how many cruisers this wanted level brings
  const want = POL.bustedT > 0 ? 0 : [0, 1, 2, 3, 4, 6][POL.stars];
  if (POL.cars.filter(c => !c.wreck).length < want && Math.random() < dt * (.8 + POL.stars * .25)) spawnCop(tgt.x, tgt.z);
  // escaping: no cruiser close for a while cools you down
  let nearest = 999; for (const c of POL.cars) if (!c.wreck) nearest = Math.min(nearest, Math.hypot(c.pos.x - tgt.x, c.pos.z - tgt.z));
  if (POL.heat > 0) {
    POL.seenT += dt;
    // harder to shake them: you need real distance, for longer, and high wanted levels cool down slowly
    const lose = nearest > 80 ? 1 : nearest > 50 ? .3 : 0;
    if (POL.seenT > 7) POL.heat = Math.max(0, POL.heat - dt * lose * .34 / (1 + POL.stars * .15));
    const st = starsFor(POL.heat);
    if (st < POL.stars) { POL.stars = st; if (st === 0) { toast('You lost the police. Phew!', 'good', '😎'); achieve('escape'); } }
  }
  if (POL.stars > 0 && (POL.sirenT -= dt) < 0 && nearest < 80) { POL.sirenT = .95; sfx('siren', { pos: POL.cars.length ? POL.cars[0].pos : tgt, v: .8 }); }
  // busted: a cruiser right on you while you're slow or on foot
  const close = nearest < 4.2 && tspeed < 6;
  POL.bustT = close && POL.bustedT <= 0 ? POL.bustT + dt : Math.max(0, POL.bustT - dt * 2);
  if (POL.bustT > 1.4) busted();
  for (const c of POL.cars.slice()) copStep(c, dt, tgt, pv);
}
function copStep(c, dt, tgt, pv) {
  if (c.wreck) {
    // blown up: flung into the air, then burns out and is towed away
    const w = c.wreck; w.t += dt; w.vy -= PH.G * dt; if (w.spin) { c.yaw += w.spin * dt; w.spin = damp(w.spin, 0, 1.2, dt); } c.pos.x += w.vx * dt; c.pos.z += w.vz * dt; c.pos.y += w.vy * dt; w.roll += w.rs * dt;
    const gy = groundAt(c.pos.x, c.pos.z, c.pos.y + 1); if (c.pos.y < gy) { c.pos.y = gy; w.vy = Math.abs(w.vy) > 3 ? -w.vy * .3 : 0; w.vx *= .6; w.vz *= .6; w.rs *= .5; w.roll = damp(w.roll, Math.round(w.roll / Math.PI) * Math.PI, 3, dt); }
    if (Math.random() < dt * (w.crash ? 8 : 12)) puff(V3(c.pos.x, c.pos.y + 1.3, c.pos.z), 1, w.crash ? pick([0x555555, 0x777777, 0x999999]) : pick([0xff8a1f, 0x444444, 0x666666]), { up: 2.5, life: 1.3 });
    const g = c.mdl.group; g.position.copy(c.pos); g.rotation.set(0, c.yaw, w.roll, 'YXZ');
    if (!w.dark && !w.crash) { w.dark = true; g.traverse(o => { if (o.isMesh && o.material && o.material.color) { o.userData.c0 = o.material.color.getHex(); o.material = o.material.clone(); o.material.color.multiplyScalar(.25); } }); }
    if (w.t > 9) { g.traverse(o => { if (o.isMesh && o.userData.c0 !== undefined) o.material.color.setHex(o.userData.c0); }); c.wreck = null; freeCop(c); }
    return;
  }
  const leaving = POL.stars === 0 || POL.bustedT > 0;
  const d = Math.hypot(tgt.x - c.pos.x, tgt.z - c.pos.z);
  if (leaving && (d > 70 || (c.leaveT = (c.leaveT || 0) + dt) > 12)) { c.leaveT = 0; freeCop(c); return; }
  if (d > 200) { freeCop(c); return; }
  let tx = tgt.x, tz = tgt.z;
  if (leaving) { tx = c.pos.x + (c.pos.x - tgt.x); tz = c.pos.z + (c.pos.z - tgt.z); }
  else if (d > 28) {
    if ((c.repath -= dt) < 0 || !c.wp.length) { c.repath = 1.5; c.wp = roadPath(c.pos.x, c.pos.z, tgt.x, tgt.z); }
    while (c.wp.length && Math.hypot(c.wp[0][0] - c.pos.x, c.wp[0][1] - c.pos.z) < 5) c.wp.shift();
    if (c.wp.length) { tx = c.wp[0][0]; tz = c.wp[0][1]; }
  }
  if (c.spin > 0) { c.spin -= dt; c.yaw += dt * 8; c.sp = damp(c.sp, 0, 3, dt); }
  else {
    c.yaw = dampAng(c.yaw, Math.atan2(tx - c.pos.x, tz - c.pos.z), d < 12 ? 7 : 4, dt);
    const top = 22 + POL.stars * 4 + (d > 60 ? 8 : 0);
    const brake = !leaving && d < 6 ? .35 : 1;
    c.sp = damp(c.sp, top * brake * (G.eventId === 'slip' ? .7 : 1), 1.6, dt);
  }
  c.pos.x += Math.sin(c.yaw) * c.sp * dt; c.pos.z += Math.cos(c.yaw) * c.sp * dt;
  collideCircle(c.pos.x, c.pos.z, 1.5, c.pos.y, 2);
  if (CC.hit) {
    c.pos.x += CC.nx * .25; c.pos.z += CC.nz * .25; c.sp *= .9; c.stuck += dt;
    if (c.stuck > 2.5) { c.stuck = 0; c.wp = []; c.repath = 0; c.yaw += Math.PI * .6; }
  } else c.stuck = Math.max(0, c.stuck - dt);
  c.pos.y = damp(c.pos.y, groundAt(c.pos.x, c.pos.z, c.pos.y + 1.2), 10, dt);
  // ramming: your vehicle bashes the cruiser away (and makes things worse)
  if (pv) {
    const ox = c.pos.x - pv.pos.x, oz = c.pos.z - pv.pos.z, dd = Math.hypot(ox, oz), rr = 2.6;
    if (dd < rr) {
      const n = 1 / (dd || 1), rel = Math.abs(pv.speed - c.sp * Math.cos(c.yaw - pv.yaw));
      c.pos.x = pv.pos.x + ox * n * rr; c.pos.z = pv.pos.z + oz * n * rr;
      if (rel > 9 && c.spin <= 0) { c.spin = 1.2; pv.crash(rel * .4); addHeat(1, 'You rammed a police car'); sfx('impact', { pos: c.pos }); }
    }
  }
  const g = c.mdl.group; g.position.copy(c.pos); g.rotation.set(0, c.yaw, 0);
  for (const wl of c.mdl.wheels) wl.spin.rotation.x += c.sp * dt / wl.r;
  c.flash += dt * 6; const on = Math.sin(c.flash) > 0, ud = c.mdl.body.userData;
  if (ud.lbR) { ud.lbR.visible = on || leaving; ud.lbB.visible = !on || leaving; }
}
function busted() {
  POL.bustT = 0; POL.bustedT = 8;
  const fine = Math.min(S.m, Math.max(50, Math.round(S.m * (.04 + POL.stars * .02))));
  S.m -= fine; S.st.busted = (S.st.busted || 0) + 1; saveSoon();
  toast(`BUSTED! Fined ${money(fine)}. Drive nicer!`, 'bad', '🚔'); sfx('lost'); shake(.4);
  POL.heat = 0; POL.stars = 0;
  if (S.st.busted >= 1) achieve('busted');
}
