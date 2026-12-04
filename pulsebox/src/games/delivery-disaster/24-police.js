// Police only come after you when they see it: a patrol cruiser (or a helicopter) has to be close with a clear view.
// Police: hitting people, dogs and traffic raises your wanted level (up to 5 stars). Cop cars chase you along the roads;
// if they box you in while you're slow or on foot you're BUSTED and fined. Get far enough away for long enough and they give up.
const COP_DEF = { id: 'cop', name: 'Police Cruiser', w: 2.1, l: 4.5, h: 2, wheel: .42, seat: [-.45, .5, .3] };
const POL = { heat: 0, stars: 0, cars: [], pool: [], seenT: 0, sirenT: 0, bustT: 0, cool: 0, bustedT: 0, msgT: 0 };
// heat needed for each star: five stars takes a real rampage
const STAR_AT = [0, .01, 3, 6.5, 10, 14];
const starsFor = h => { let s = 0; for (let i = 1; i < STAR_AT.length; i++) if (h >= STAR_AT[i]) s = i; return s; };
const polOn = () => G.playing && !NET.active && G.mode !== 'coop' && G.mode !== 'comp' && S.set.police !== 0;
const heatAt = () => { const P = G.player; return !P ? null : P.state === 'drive' && G.myVehicle ? G.myVehicle.pos : P.pos; };
// does any cop see a crime at this spot? Once you're wanted they're watching you closely, so it's easier.
function copSees(at) {
  for (const c of POL.cars) {
    if (c.wreck) continue;
    const d = Math.hypot(c.pos.x - at.x, c.pos.z - at.z);
    if (POL.stars > 0 ? d < 90 : d < 55 && rayFrac(c.pos.x, c.pos.y + 1.7, c.pos.z, at.x, at.y + 1.2, at.z) > .97) return true;
  }
  for (const h of HELI.cops) if (!h.down && Math.hypot(h.pos.x - at.x, h.pos.z - at.z) < 140) return true;
  return false;
}
// at: where it happened (defaults to you); pass null to skip the witness check
function addHeat(n, why, at = heatAt()) {
  if (!polOn() || POL.bustedT > 0) return;
  if (at && !copSees(at)) {
    if (n >= 1 && POL.msgT <= 0) { POL.msgT = 25; toast('No police saw that.', '', '🤫'); }
    return;
  }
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
  c.patrol = false; c.sp = 0; c.wp = []; c.repath = 0; c.spin = 0; c.stuck = 0; c.flash = Math.random() * 2;
  if (c.wreck) { unCharMesh(c.mdl.group); c.wreck = null; }
  c.hits = 0; c.hitMax = 0;
  G.scene.add(c.mdl.group); POL.cars.push(c); return c;
}
function freeCop(c) { G.scene.remove(c.mdl.group); POL.cars.splice(POL.cars.indexOf(c), 1); POL.pool.push(c); }
function polReset() { while (POL.cars.length) freeCop(POL.cars[0]); heliReset(); POL.heat = 0; POL.stars = 0; POL.seenT = 0; POL.bustT = 0; POL.bustedT = 0; }
// spawn on a road 60-90 m from the player, out of sight behind them if possible
function spawnCop(px, pz, r0 = 60, r1 = 90) {
  for (let k = 0; k < 12; k++) {
    const a = Math.random() * TAU, r = rand(r0, r1);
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
  POL.msgT -= dt;
  // a few patrol cruisers roam the roads while you're not wanted; they're the eyes that can spot you
  if (POL.stars === 0 && POL.bustedT <= 0 && POL.cars.filter(c => c.patrol).length < 3 && Math.random() < dt * .6) { const c = spawnCop(tgt.x, tgt.z, 80, 170); if (c) c.patrol = true; }
  // how many cruisers this wanted level brings
  const want = POL.bustedT > 0 ? 0 : [0, 1, 2, 3, 4, 6][POL.stars];
  if (POL.cars.filter(c => !c.wreck).length < want && Math.random() < dt * (.8 + POL.stars * .25)) spawnCop(tgt.x, tgt.z);
  // escaping: no cruiser close for a while cools you down
  let nearest = 999; for (const c of POL.cars) if (!c.wreck) nearest = Math.min(nearest, Math.hypot(c.pos.x - tgt.x, c.pos.z - tgt.z));
  // a police helicopter overhead keeps eyes on you too
  let eyes = nearest; for (const h of HELI.cops) if (!h.down && !h.leaving) eyes = Math.min(eyes, Math.hypot(h.pos.x - tgt.x, h.pos.z - tgt.z) * .6);
  if (POL.heat > 0) {
    POL.seenT += dt;
    // harder to shake them: you need real distance, for longer, and high wanted levels cool down slowly
    const lose = eyes > 80 ? 1 : eyes > 50 ? .3 : 0;
    if (POL.seenT > 7) POL.heat = Math.max(0, POL.heat - dt * lose * .34 / (1 + POL.stars * .15));
    const st = starsFor(POL.heat);
    if (st < POL.stars) { POL.stars = st; if (st === 0) { toast('You lost the police. Phew!', 'good', '😎'); achieve('escape'); } }
  }
  if (POL.stars > 0 && (POL.sirenT -= dt) < 0 && nearest < 80) { POL.sirenT = .95; sfx('siren', { pos: POL.cars.length ? POL.cars[0].pos : tgt, v: .8 }); }
  // busted: a cruiser right on you while you're slow or on foot
  const close = POL.stars > 0 && nearest < 4.2 && tspeed < 6 && !(pv && pv.def.fly && pv.pos.y - groundAt(pv.pos.x, pv.pos.z, pv.pos.y + 1) > 2);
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
    if (!w.dark && !w.crash) { w.dark = true; charMesh(g); }
    if (w.t > 9) { unCharMesh(g); c.wreck = null; freeCop(c); }
    return;
  }
  if (c.patrol && POL.stars > 0 && POL.bustedT <= 0) { c.patrol = false; c.wp = []; c.repath = 0; }
  const patrol = c.patrol, leaving = !patrol && (POL.stars === 0 || POL.bustedT > 0);
  const d = Math.hypot(tgt.x - c.pos.x, tgt.z - c.pos.z);
  if (leaving && (d > 70 || (c.leaveT = (c.leaveT || 0) + dt) > 12)) { c.leaveT = 0; freeCop(c); return; }
  if (d > (patrol ? 240 : 200)) { freeCop(c); return; }
  let tx = tgt.x, tz = tgt.z;
  if (patrol) {
    // cruise to random spots around town along the roads
    if (!c.wp.length) { const alongX = Math.random() < .5; c.wp = roadPath(c.pos.x, c.pos.z, alongX ? pick(W.RX) + 3 : rand(-280, 280), alongX ? rand(-280, 280) : pick(W.RZ) + 3); }
    while (c.wp.length && Math.hypot(c.wp[0][0] - c.pos.x, c.wp[0][1] - c.pos.z) < 5) c.wp.shift();
    if (c.wp.length) { tx = c.wp[0][0]; tz = c.wp[0][1]; } else { tx = c.pos.x + Math.sin(c.yaw); tz = c.pos.z + Math.cos(c.yaw); }
  }
  else if (leaving) { tx = c.pos.x + (c.pos.x - tgt.x); tz = c.pos.z + (c.pos.z - tgt.z); }
  else if (d > 28) {
    if ((c.repath -= dt) < 0 || !c.wp.length) { c.repath = 1.5; c.wp = roadPath(c.pos.x, c.pos.z, tgt.x, tgt.z); }
    while (c.wp.length && Math.hypot(c.wp[0][0] - c.pos.x, c.wp[0][1] - c.pos.z) < 5) c.wp.shift();
    if (c.wp.length) { tx = c.wp[0][0]; tz = c.wp[0][1]; }
  }
  if (c.spin > 0) { c.spin -= dt; c.yaw += dt * 8; c.sp = damp(c.sp, 0, 3, dt); }
  else {
    c.yaw = dampAng(c.yaw, Math.atan2(tx - c.pos.x, tz - c.pos.z), !patrol && d < 12 ? 7 : 4, dt);
    const top = patrol ? 12 : 22 + POL.stars * 4 + (d > 60 ? 8 : 0);
    const brake = !leaving && !patrol && d < 6 ? .35 : 1;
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
  if (pv && Math.abs(c.pos.y - pv.pos.y) < 3) {
    const ox = c.pos.x - pv.pos.x, oz = c.pos.z - pv.pos.z, dd = Math.hypot(ox, oz), rr = 2.6;
    if (dd < rr) {
      const n = 1 / (dd || 1), rel = Math.abs(pv.speed - c.sp * Math.cos(c.yaw - pv.yaw));
      c.pos.x = pv.pos.x + ox * n * rr; c.pos.z = pv.pos.z + oz * n * rr;
      if (rel > 9 && c.spin <= 0) { c.spin = 1.2; pv.crash(rel * .4); addHeat(1, 'You rammed a police car'); sfx('impact', { pos: c.pos }); }
    }
  }
  if (c.hits >= 3 && Math.random() < dt * c.hits * 2) puff(V3(c.pos.x + Math.sin(c.yaw) * 1.8, c.pos.y + 1.2, c.pos.z + Math.cos(c.yaw) * 1.8), 1, pick([0x666666, 0x888888]), { up: 2, life: 1 });
  const g = c.mdl.group; g.position.copy(c.pos); g.rotation.set(0, c.yaw, 0);
  for (const wl of c.mdl.wheels) wl.spin.rotation.x += c.sp * dt / wl.r;
  c.flash += dt * 6; const on = Math.sin(c.flash) > 0, ud = c.mdl.body.userData;
  if (ud.lbR) { ud.lbR.visible = !patrol && (on || leaving); ud.lbB.visible = !patrol && (!on || leaving); }
}
function busted() {
  POL.bustT = 0; POL.bustedT = 8;
  const fine = Math.min(S.m, Math.max(50, Math.round(S.m * (.04 + POL.stars * .02))));
  S.m -= fine; S.st.busted = (S.st.busted || 0) + 1; saveSoon();
  toast(`BUSTED! Fined ${money(fine)}. Drive nicer!`, 'bad', '🚔'); sfx('lost'); shake(.4);
  POL.heat = 0; POL.stars = 0;
  if (S.st.busted >= 1) achieve('busted');
}
