// The player: walking, sprinting, jumping, carrying, driving, getting knocked into a ragdoll, and the third-person camera.
function makePlayer() {
  const rig = makeRig(S.look);
  G.scene.add(rig.root);
  const P = G.player = {
    rig, pos: V3(W.spawn.x, 0, W.spawn.z), vel: V3(), yaw: Math.PI, hspeed: 0, grounded: true, coyote: 0, jumpBuf: 0, state: 'walk',
    held: null, vehicle: null, ride: null, rd: null, ragT: 0, kin: kinBody('capsule', [.55, .42]), stepT: 0, airY: 0, visited: 0, callT: 0, prompts: []
  };
  P.pos.y = groundAt(P.pos.x, P.pos.z, 5);
  return P;
}
const CAM = { yaw: Math.PI, pitch: .32, dist: 7, zoom: 1, pos: V3(0, 20, 30), look: V3(), shake: 0, idle: 0, fov: 62 };
function shake(a) { if (S.set.shake) CAM.shake = Math.min(1.2, CAM.shake + a); }

function playerUpdate(dt) {
  const P = G.player; if (!P) return;
  const rig = P.rig;
  P.prompts.length = 0;
  if (P.state === 'ragdoll') {
    P.ragT += dt; ragdollSync(P.rd);
    const q = ragdollPos(P.rd); P.pos.copy(q);
    if ((P.ragT > 1.5 && ragdollSpeed(P.rd) < 1.3) || P.ragT > 5 || (IN.pressed('KeyR') && P.ragT > .5)) standUp();
    else if (P.ragT > 2.5) P.prompts.push(['R', 'Get up']);
    if (q.y < W.water - .8 && isWater(q.x, q.z, q.y)) { standUp(); splashPlayer(); }
    kinMove(P.kin, 0, -200, 0, 0);
    return;
  }
  if (P.state === 'drive') { driveUpdate(dt); return; }
  if (P.state === 'ride') { rideUpdate(dt); return; }
  // walking
  const held = P.held, ht = held ? PKG[held.type] : null;
  const carryF = ht && ht.carry ? ht.carry : 1, myst = held && held.myst;
  const sprint = IN.down('ShiftLeft') || IN.down('ShiftRight') || IN.touchSprint;
  const boost = (G.eventId === 'boost' ? 1.5 : 1) * (myst === 'speedy' ? 1.45 : 1);
  const top = (sprint ? 9.2 : 5.6) * carryF * boost;
  const mx = IN.move.x, my = IN.move.y, ml = Math.min(1, Math.hypot(mx, my));
  const cf = Math.sin(CAM.yaw), cc = Math.cos(CAM.yaw);
  let wx = (cf * my - cc * mx), wz = (cc * my + cf * mx);
  const wl = Math.hypot(wx, wz); if (wl > 0) { wx /= wl; wz /= wl; }
  const slip = G.eventId === 'slip' ? .18 : 1, acc = (P.grounded ? 38 : 9) * slip;
  const tx = wx * top * ml, tz = wz * top * ml;
  if (!P.launched) { P.vel.x = damp(P.vel.x, tx, acc / Math.max(top, 1), dt); P.vel.z = damp(P.vel.z, tz, acc / Math.max(top, 1), dt); }
  if (G.eventId === 'wind') { P.vel.x += U.windDir.value.x * dt * 3; P.vel.z += U.windDir.value.y * dt * 3; }
  if (ml > .1) P.yaw = dampAng(P.yaw, Math.atan2(wx, wz), 12, dt);
  // jump
  if (IN.pressed('Space')) P.jumpBuf = .15;
  P.jumpBuf -= dt; P.coyote -= dt;
  if (P.jumpBuf > 0 && P.coyote > 0) {
    P.vel.y = 8.6 * (ht && ht.carry ? .7 : 1) * (myst === 'floaty' ? 1.5 : 1) * (G.gravity < 1 ? 1.1 : 1);
    P.jumpBuf = 0; P.coyote = 0; P.grounded = false; sfx('jump'); rig.squash = -.3;
  }
  P.vel.y -= PH.G * G.gravity * dt * (P.vel.y < 0 && !P.launched ? 1.25 : 1);
  P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt; P.pos.y += P.vel.y * dt;
  // walls
  const c = collideCircle(P.pos.x, P.pos.z, .45, P.pos.y, 2);
  if (c.hit) {
    const imp = -(P.vel.x * c.nx + P.vel.z * c.nz);
    P.pos.x = c.x; P.pos.z = c.z;
    if (imp > 0) { P.vel.x += c.nx * imp; P.vel.z += c.nz * imp; }
    if (imp > 8.4 && sprint) { knockPlayer(V3(c.nx * 5, 4, c.nz * 5), 'wall'); toast('BONK! Watch where you run.', '', '💫'); return; }
  }
  // ground
  const g = groundAt(P.pos.x, P.pos.z, P.pos.y + .3, .65);
  if (P.pos.y <= g + .02 || (P.grounded && P.pos.y - g < .35 && P.vel.y <= 0)) {
    if (!P.grounded) {
      const fall = -P.vel.y;
      if (P.launched) { P.launched = false; P.rig.squash = .7; shake(.6); puff(P.pos, 12, 0xe8dcc0, { sp: 4 }); comboAdd('SUPERHERO LANDING', 160); }
      else if (padAt('tramp', P.pos.x, P.pos.z, g)) { P.vel.y = Math.max(15, fall * .85); P.pos.y = g + .1; sfx('boing'); comboAdd('BOING', 40); return; }
      else if (fall > 18 && G.gravity >= 1) { P.pos.y = g; knockPlayer(V3(P.vel.x * .5, 3, P.vel.z * .5), 'fall'); toast('SPLAT! Nice landing.', '', '🤕'); return; }
      if (fall > 4) { sfx('land', { v: clamp(fall / 14, .3, 1) }); rig.squash = clamp(fall / 16, .1, .6); puff(P.pos, 3, 0xe8dcc0, { s: .3 }); }
    }
    P.pos.y = g; P.vel.y = Math.max(0, P.vel.y); P.grounded = true; P.coyote = .12;
  } else P.grounded = false;
  if (P.pos.y < g - 3) P.pos.y = g;
  P.hspeed = Math.hypot(P.vel.x, P.vel.z);
  // footsteps
  if (P.grounded && P.hspeed > 1) { P.stepT -= dt * P.hspeed; if (P.stepT < 0) { P.stepT = 2.4; sfx('step', { surf: SURF_NAME[surfAt(P.pos.x, P.pos.z)] }); if (sprint && P.hspeed > 7) puff(P.pos, 1, 0xeeeeee, { s: .25, up: .5 }); } }
  // water
  if (P.pos.y < W.water - .9 && isWater(P.pos.x, P.pos.z, P.pos.y)) { splashPlayer(); return; }
  if (P.pos.y < -25) respawn();
  hazardsHitPlayer();
  if (P.state !== 'walk') return;
  kinMove(P.kin, P.pos.x, P.pos.y + 1, P.pos.z, P.yaw);
  rig.root.position.copy(P.pos); rig.root.rotation.set(0, P.yaw, 0);
  animRig(rig, { speed: P.hspeed, grounded: P.grounded, carry: !!held, sprint, fly: P.launched, sad: P.sadT > 0 }, dt);
  if (P.sadT > 0) P.sadT -= dt;
  interactions();
  aimUpdate(dt);
  emoteUpdate(dt);
  visitDistrict();
}
function hazardsHitPlayer() {
  const P = G.player;
  for (const c of LIFE.cars) {
    if (!c.sp && !c.knock) continue;
    const dx = P.pos.x - c.x, dz = P.pos.z - c.z, d = Math.hypot(dx, dz);
    if (d < 2.1 && Math.abs(P.pos.y - c.y) < 1.6) {
      const v = c.knock ? Math.hypot(c.knock.vx, c.knock.vz) : c.sp;
      if (v > 4) { knockPlayer(V3(dx / d * v * .8 + Math.sin(c.yaw) * v * .6, 5 + v * .25, dz / d * v * .8 + Math.cos(c.yaw) * v * .6), 'car'); toast('Honk! Look both ways.', '', '🚗'); return; }
      P.pos.x = c.x + dx / d * 2.1; P.pos.z = c.z + dz / d * 2.1;
    }
  }
  for (const h of CHAOS.haz) {
    if (!h.body) continue;
    const t = h.body.translation(), v = h.body.linvel(), dx = P.pos.x - t.x, dz = P.pos.z - t.z, dy = P.pos.y + 1 - t.y, d = Math.hypot(dx, dy, dz), sp = Math.hypot(v.x, v.y, v.z);
    if (d < h.r + .6 && sp > 3.5) {
      if (h.kind === 'duck') { if (!h.bonked) { h.bonked = 1; S.st.ducks++; if (S.st.ducks >= 20) achieve('ducks'); sfx('squeak', { pos: P.pos }); } }
      knockPlayer(V3(v.x * .7 + dx / d * 4, 5, v.z * .7 + dz / d * 4), h.kind); return;
    }
  }
  for (const rp of NET.remoteList()) {
    if (!rp.veh) continue;
    const dx = P.pos.x - rp.veh.pos.x, dz = P.pos.z - rp.veh.pos.z, d = Math.hypot(dx, dz), sp = rp.vspeed || 0;
    if (d < rp.veh.def.w / 2 + .7 && sp > 5 && Math.abs(P.pos.y - rp.veh.pos.y) < 2) { knockPlayer(V3(dx / d * sp * .7, 5, dz / d * sp * .7), 'car'); mayhemRunOver(rp); return; }
  }
}
function knockPlayer(vel, why) {
  const P = G.player; if (P.state === 'ragdoll' || P.state === 'drive') return;
  if (P.held) dropHeld(vel.clone().multiplyScalar(.6));
  P.rig.root.position.copy(P.pos); P.rig.root.rotation.set(0, P.yaw, 0);
  P.kin.setTranslation({ x: 0, y: -200, z: 0 }, true); P.kin.setNextKinematicTranslation({ x: 0, y: -200, z: 0 });
  P.state = 'ragdoll'; P.ragT = 0; P.rd = ragdoll(P.rig, vel, 7);
  sfx('bonk', { p: rand(.9, 1.2) }); shake(.5); puff(P.pos.clone().add(V3(0, 1, 0)), 6, 0xffffff);
  S.st.rag++; if (S.st.rag >= 25) achieve('ragdoll');
  P.launched = false; P.aiming = false; P.ragFrom = P.pos.clone();
  bus.emit('ragdoll', why);
}
function standUp() {
  const P = G.player, q = ragdollPos(P.rd);
  ragdollEnd(P.rd); P.rd = null; resetPose(P.rig);
  P.pos.set(q.x, 0, q.z);
  const c = collideCircle(P.pos.x, P.pos.z, .5, q.y - .5, 2); P.pos.x = c.x; P.pos.z = c.z;
  P.pos.y = groundAt(P.pos.x, P.pos.z, q.y + .5, 1.2);
  P.vel.set(0, 0, 0); P.state = 'walk'; P.rig.squash = .5; P.grounded = true; P.dizzy = 2.6;
  if (P.ragFrom) { const dd = Math.hypot(P.pos.x - P.ragFrom.x, P.pos.z - P.ragFrom.z); if (dd > 5) comboAdd(`RAGDOLL ${Math.round(dd)}m`, Math.round(dd * 14)); P.ragFrom = null; }
  P.rig.root.position.copy(P.pos); P.rig.root.rotation.set(0, P.yaw, 0);
  sfx('pop');
}
function splashPlayer() {
  const P = G.player;
  sfx('splash'); puff(V3(P.pos.x, W.water, P.pos.z), 14, 0xffffff, { sp: 4, up: 4 }); achieve('splash');
  if (P.held) { const h = P.held; P.held = null; pkgLoose(h, V3(P.pos.x, W.water + .5, P.pos.z), V3()); }
  toast('Splash! Back to dry land…', 'bad', '🌊');
  const rp = nearestRoadPoint(P.pos.x, P.pos.z);
  P.pos.set(rp.x + 4, 0, rp.z); P.pos.y = groundAt(P.pos.x, P.pos.z, 30); P.vel.set(0, 0, 0);
}
function respawn() { const P = G.player; P.pos.set(W.spawn.x, 0, W.spawn.z); P.pos.y = groundAt(P.pos.x, P.pos.z, 5); P.vel.set(0, 0, 0); }
function visitDistrict() {
  const P = G.player, d = districtAt(P.pos.x, P.pos.z), i = Object.keys(DISTRICTS).indexOf(d);
  if (i < 0) return;
  if (!(S.st.dist & (1 << i))) { S.st.dist |= 1 << i; saveSoon(); if (S.st.dist === (1 << Object.keys(DISTRICTS).length) - 1) achieve('tourist'); }
  if (P.district !== d) { P.district = d; if (G.clock > 3) bus.emit('district', d); }
}

// interactions: E uses things (vehicles, the job board, the garage), F picks up, drops, loads and unloads packages
function interactions() {
  const P = G.player, v = G.myVehicle;
  const dv = v ? Math.hypot(P.pos.x - v.pos.x, P.pos.z - v.pos.z) : 99;
  const nearV = v && dv < Math.max(4.5, v.def.l / 2 + 3) && Math.abs(P.pos.y - v.pos.y) < 3;
  const nearBoard = Math.hypot(P.pos.x - W.board.x, P.pos.z - W.board.z) < 4 && P.pos.y < 3;
  const nearGarage = Math.hypot(P.pos.x - W.garage.x, P.pos.z - W.garage.z) < 5 && P.pos.y < 3;
  const nearGuns = Math.hypot(P.pos.x - W.gunshop.x, P.pos.z - W.gunshop.z) < 3.6 && P.pos.y < 3;
  let rideTarget = null;
  for (const rp of NET.remoteList()) if (rp.veh && rp.driving && Math.hypot(P.pos.x - rp.veh.pos.x, P.pos.z - rp.veh.pos.z) < rp.veh.def.l / 2 + 1.5) rideTarget = rp;
  // E
  const cannon = nearCannon();
  if (cannon) P.prompts.push(['E', `Launch from the ${cannon.name}!`]);
  else if (nearBoard) P.prompts.push(['E', 'Job board']);
  else if (nearGarage) P.prompts.push(['E', 'Garage: switch vehicle']);
  else if (nearGuns) P.prompts.push(['E', 'Ka-Blam Arms: buy guns']);
  else if (nearV) P.prompts.push(['E', `Drive ${v.def.name}`]);
  else if (rideTarget) P.prompts.push(['E', `Ride with ${rideTarget.name}`]);
  if (IN.pressed('KeyE')) {
    if (cannon) fireCannon(cannon);
    else if (nearBoard) openScreen('board', { inGame: true });
    else if (nearGarage) openScreen('garage', { inGame: true });
    else if (nearGuns) openScreen('guns', { inGame: true });
    else if (nearV) enterVehicle(v);
    else if (rideTarget) startRide(rideTarget);
  }
  // F (on a paper route, F tosses a newspaper when a marked house is close)
  const gf = gigF();
  if (gf) { P.prompts.push(['F', gf]); if (IN.pressed('KeyF')) gigToss(); }
  else {
    const near = nearestPkg(3.4);
    if (P.held) {
      const nearRear = v && (Math.hypot(P.pos.x - v.rearPoint(tmpV).x, P.pos.z - tmpV.z) < 2.8 || dv < v.def.l / 2 + .8);
      if (P.aiming && P.aimT > .25) P.prompts.push(['F', 'Release to throw']);
      else if (nearRear) P.prompts.push(['F', `Load into ${v.def.name} (${v.used}/${v.cap}) · hold to throw`]); else P.prompts.push(['F', 'Drop · hold F to throw']);
      if (IN.pressed('KeyF')) { P.aiming = true; P.aimT = 0; P.tap = nearRear ? 'load' : 'drop'; }
    } else {
      const rear = v && v.cargo.length && Math.hypot(P.pos.x - v.rearPoint(tmpV).x, P.pos.z - tmpV.z) < 2.8;
      if (near) P.prompts.push(['F', 'Pick up ' + PKG[near.type].name]);
      else if (rear) P.prompts.push(['F', `Unload from ${v.def.name}`]);
      if (IN.pressed('KeyF')) {
        if (near) pickUp(near);
        else if (rear) { const p = (G.track && v.cargo.includes(G.track.pkg)) ? G.track.pkg : v.cargo[v.cargo.length - 1]; v.unload(p); p.state = 'held'; P.held = p; p.mesh.visible = true; sfx('pickup'); NET.active && NET.hold(p); }
      }
    }
  }
  // R: bring your vehicle to you
  if (v && dv > 40) P.prompts.push(['R', 'Call your vehicle']);
  if (IN.pressed('KeyR') && v && dv > 12) callVehicle();
}
function loadHeld() {
  const P = G.player, v = G.myVehicle; if (!P.held || !v) return;
  const r = v.load(P.held);
  if (r === 'ok') { P.held.handOnly = false; P.held = null; sfx('load'); }
  else { toast(r === 'big' ? `A ${PKG[P.held.type].name} won't fit in the ${v.def.name}. Use a van, pickup, truck or monster truck.` : `The ${v.def.name} is full.`, 'bad', '📦'); sfx('error'); }
}
function nearestPkg(r) {
  const P = G.player; let best = null, bd = r;
  for (const p of PK.list) {
    if (p.state !== 'loose' || (p.net && p.net.held)) continue;
    const d = Math.hypot(p.mesh.position.x - P.pos.x, p.mesh.position.z - P.pos.z) - PKG[p.type].size[0] * .35;
    if (d < bd && Math.abs(p.mesh.position.y - P.pos.y - .5) < 2.2) { bd = d; best = p; }
  }
  return best;
}
function pickUp(p) {
  const P = G.player;
  if (NET.active && !NET.canGrab(p)) { toast('Someone else has that one!', 'bad', '✋'); return; }
  pkgFreeze(p); p.state = 'held'; P.held = p; if (!p.pickT) p.pickT = G.clock;
  if (p.job && p.job.state === 'active') G.track = p.job;
  sfx('pickup'); P.rig.squash = .2;
  if (p.type === 'mystery') mysteryOpen(p);
  if (p.runaway && !p.caught) { p.caught = true; comboAdd('GOTCHA!', 200); }
  if (NET.active) NET.hold(p);
}
function dropHeld(vel) {
  const P = G.player, p = P.held; if (!p) return;
  P.held = null;
  const f = V3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
  const sprint = IN.down('ShiftLeft') || IN.touchSprint;
  const pos = V3(P.pos.x + f.x * .9, P.pos.y + 1.1 + PKG[p.type].size[1] / 2, P.pos.z + f.z * .9);
  const c = collideCircle(pos.x, pos.z, .3, pos.y - .3, .6); pos.x = c.x; pos.z = c.z;
  const v = vel || V3(P.vel.x * .8 + f.x * (sprint ? 4 : 1.2), sprint ? 3 : .5, P.vel.z * .8 + f.z * (sprint ? 4 : 1.2));
  pkgLoose(p, pos, v);
  sfx('drop');
  if (NET.active) NET.release(p);
}
function enterVehicle(v) {
  const P = G.player;
  if (P.held) { const r = v.load(P.held); if (r === 'ok') { P.held.handOnly = false; P.held = null; } else dropHeld(); }
  P.state = 'drive'; P.vehicle = v; v.driver = P;
  v.mdl.body.add(P.rig.root); P.rig.root.position.copy(v.mdl.seat); P.rig.root.rotation.set(0, 0, 0); P.rig.root.scale.setScalar(.85);
  sfx('door'); CAM.idle = 1;
  kinMove(P.kin, 0, -200, 0, 0);
}
function exitVehicle() {
  const P = G.player, v = P.vehicle; if (!v) return;
  v.mdl.body.remove(P.rig.root); G.scene.add(P.rig.root); P.rig.root.scale.setScalar(1);
  v.driver = null; v.input.thr = v.input.steer = 0; v.input.hb = true;
  const f = v.fwd(V3()), sx = -f.z, sz = f.x;
  let ok = false;
  for (const side of [1, -1, 0]) {
    const off = side ? v.def.w / 2 + .9 : 0, x = v.pos.x + sx * off * side + (side ? 0 : -f.x * (v.def.l / 2 + 1)), z = v.pos.z + sz * off * side + (side ? 0 : -f.z * (v.def.l / 2 + 1));
    const c = collideCircle(x, z, .45, v.pos.y, 2);
    if (!c.hit) { P.pos.set(x, groundAt(x, z, v.pos.y + 1.5), z); ok = true; break; }
  }
  if (!ok) P.pos.set(v.pos.x, v.pos.y + v.def.h + .2, v.pos.z);
  P.vel.set(v.vel.x * .5, 2, v.vel.z * .5); P.yaw = v.yaw; P.state = 'walk'; P.vehicle = null; P.grounded = false;
  resetPose(P.rig); sfx('door'); engineStop();
}
function driveUpdate(dt) {
  const P = G.player, v = P.vehicle;
  v.input.thr = clamp(IN.move.y, -1, 1); v.input.steer = clamp(IN.move.x, -1, 1); v.input.hb = IN.down('Space');
  if (v.def.fly) {
    // down: Shift, C or Ctrl (Shift alone is awkward on some keyboards), or the RUN button on touch
    const dn = IN.down('ShiftLeft') || IN.down('ShiftRight') || IN.down('KeyC') || IN.down('ControlLeft') || IN.down('ControlRight') || IN.touchSprint;
    v.input.lift = (IN.down('Space') ? 1 : 0) - (dn ? 1 : 0); v.input.hb = false;
    if (v.grounded && v.pos.y - groundAt(v.pos.x, v.pos.z, v.pos.y + 1) < .3) P.prompts.push(['Space', 'Hold to take off']);
    else P.prompts.push([IS_TOUCH ? 'JUMP / RUN' : 'Space / C', 'Fly up / down']);
  }
  if (IN.pressed('KeyH') && !G.paused) honk(v);
  P.pos.copy(v.pos);
  animRig(P.rig, { speed: v.def.pedal ? Math.abs(v.speed) * .6 : 0, grounded: true, drive: !v.def.pedal, carry: false }, dt);
  if (v.def.pedal) { const ph = v.wheelRot * 1.4; P.rig.p.legL.rotation.x = -1 + Math.sin(ph) * .6; P.rig.p.legR.rotation.x = -1 - Math.sin(ph) * .6; P.rig.p.armL.rotation.x = P.rig.p.armR.rotation.x = -1.1; }
  for (const j of activeJobs()) if (j.pkg && j.pkg.veh === v && j.dest && Math.hypot(v.pos.x - j.dest.x, v.pos.z - j.dest.z) < 30) { P.prompts.push(['⏹', 'Stop by the customer or walk up to them to deliver']); break; }
  { const gf = gigF(); if (gf) { P.prompts.push(['F', gf]); if (IN.pressed('KeyF')) gigToss(); } }
  P.prompts.push(['E', 'Get out']); if (v.stuckT > 1.5 || Math.abs(v.roll) > .9) P.prompts.push(['R', 'Reset vehicle']);
  if (IN.pressed('KeyE')) { exitVehicle(); return; }
  if (IN.pressed('KeyR')) { v.resetToRoad(); toast('Vehicle reset onto the road.', '', '🔧'); }
  const rpm = clamp(Math.abs(v.speed) / v.def.speed, 0, 1);
  engineSet(v.def, rpm, Math.abs(v.input.thr));
  // tyres squeal when you stomp the brakes at speed or slide sideways
  if (!v.def.fly && !v.def.pedal) {
    const f = v.fwd(tmpV), vF = v.vel.x * f.x + v.vel.z * f.z, vR = Math.abs(v.vel.x * -f.z + v.vel.z * f.x);
    const sk = v.grounded ? Math.max(v.input.thr < 0 && vF > 6 ? clamp((vF - 6) / 14, 0, 1) : 0, v.input.hb && Math.abs(vF) > 4 ? .6 : 0, clamp((vR - 4) / 8, 0, 1)) : 0;
    skidSet(sk);
  } else skidSet(0);
  visitDistrict();
}
function callVehicle() {
  const P = G.player, v = G.myVehicle;
  if (G.clock - P.callT < 4) return;
  P.callT = G.clock;
  for (const p of v.cargo.slice()) { if (Math.random() < 0) v.eject(p, 0); }
  const rp = nearestRoadPoint(P.pos.x, P.pos.z);
  v.pos.set(rp.x, groundAt(rp.x, rp.z, P.pos.y + 3) + .05, rp.z); v.yaw = rp.yaw; v.vel.set(0, 0, 0); v.vy = 0; v.grounded = true;
  puff(v.pos, 12, 0xffffff, { sp: 3 }); sfx('whoosh'); toast(`${v.def.name} delivered to the nearest road.`, '', '🚚');
}
// passengers in an online friend's vehicle
function startRide(rp) { const P = G.player; P.state = 'ride'; P.ride = rp; if (P.held) dropHeld(); sfx('door'); }
function rideUpdate(dt) {
  const P = G.player, rp = P.ride;
  if (!rp || !rp.veh || !NET.remotes.has(rp.id)) { P.state = 'walk'; P.ride = null; resetPose(P.rig); return; }
  const v = rp.veh;
  P.pos.copy(v.pos); P.pos.y += v.def.seat[1] + .2;
  const f = Math.sin(v.yaw), c = Math.cos(v.yaw), off = -v.def.seat[0] || .45;
  P.rig.root.position.set(v.pos.x - c * off, v.pos.y + v.def.seat[1] * .8, v.pos.z + f * off); P.rig.root.rotation.set(0, v.yaw, 0);
  animRig(P.rig, { speed: 0, grounded: true, drive: true }, dt);
  kinMove(P.kin, 0, -200, 0, 0);
  P.prompts.push(['E', 'Hop out']);
  if (IN.pressed('KeyE')) { P.state = 'walk'; P.ride = null; P.pos.set(v.pos.x - c * (v.def.w / 2 + 1), 0, v.pos.z + f * (v.def.w / 2 + 1)); P.pos.y = groundAt(P.pos.x, P.pos.z, v.pos.y + 2); P.vel.set(0, 0, 0); resetPose(P.rig); sfx('door'); }
}

// third-person camera
function cameraUpdate(dt) {
  const P = G.player, cam = G.camera;
  if (!P) return;
  let tx, ty, tz, dist, follow = null;
  if (P.state === 'drive') { const v = P.vehicle; tx = v.pos.x; ty = v.pos.y + v.def.h * .75 + 1; tz = v.pos.z; dist = 6 + v.def.l * .9; follow = v; }
  else if (P.state === 'ride' && P.ride && P.ride.veh) { const v = P.ride.veh; tx = v.pos.x; ty = v.pos.y + v.def.h * .75 + 1; tz = v.pos.z; dist = 6 + v.def.l * .9; }
  else {
    tx = P.pos.x; ty = P.pos.y + 1.7; tz = P.pos.z; dist = 6.2;
    // gun out: over the right shoulder, a little closer, so the crosshair is clear of your head
    if (gunOut()) { tx -= Math.cos(CAM.yaw) * .8; tz += Math.sin(CAM.yaw) * .8; ty += .2; dist = 4.3; }
  }
  dist *= CAM.zoom * (innerWidth < innerHeight ? 1.45 : 1);
  // right click aim: pull in tight over the shoulder, zoom the lens (much more with a scope) and slow the look down
  const ads = P.state === 'walk' ? WP.ads : 0, scoped = ads > 0 && S.gun && GUN[S.gun] && GUN[S.gun].scope;
  if (ads > .01) { dist = lerp(dist, 3.1, ads); const o = .55 * ads; tx -= Math.cos(CAM.yaw) * o; tz += Math.sin(CAM.yaw) * o; ty += .15 * ads; }
  const lk = IN.consumeLook();
  const sens = S.set.sens * lerp(1, scoped ? .35 : .6, ads);
  if (lk.x || lk.y) { CAM.yaw -= lk.x * .0032 * sens; CAM.pitch = clamp(CAM.pitch + lk.y * .0028 * sens * (S.set.inv ? -1 : 1), -.35, 1.25); CAM.idle = 0; }
  else CAM.idle += dt;
  if (follow && CAM.idle > .9 && follow.speed > 2.5) {
    const back = follow.fwd(tmpV).x * follow.vel.x + tmpV.z * follow.vel.z < -1;
    CAM.yaw = dampAng(CAM.yaw, follow.yaw + (back ? Math.PI : 0), 2.4, dt);
    CAM.pitch = damp(CAM.pitch, .26, 1.5, dt);
  }
  CAM.look.set(damp(CAM.look.x, tx, 18, dt), damp(CAM.look.y, ty, 12, dt), damp(CAM.look.z, tz, 18, dt));
  if (CAM.look.distanceTo(tmpV.set(tx, ty, tz)) > 15) CAM.look.set(tx, ty, tz);
  const cp = Math.cos(CAM.pitch), dx = Math.sin(CAM.yaw) * cp, dy = -Math.sin(CAM.pitch), dz = Math.cos(CAM.yaw) * cp;
  let px = CAM.look.x - dx * dist, py = CAM.look.y - dy * dist, pz = CAM.look.z - dz * dist;
  const fr = rayFrac(CAM.look.x, CAM.look.y, CAM.look.z, px, py, pz);
  if (fr < 1) { px = lerp(CAM.look.x, px, fr * .92); py = lerp(CAM.look.y, py, fr * .92); pz = lerp(CAM.look.z, pz, fr * .92); }
  py = Math.max(py, terrainH(px, pz) + .6);
  cam.position.set(px, py, pz);
  if (CAM.shake > 0) { CAM.shake = Math.max(0, CAM.shake - dt * 2.5); const s = CAM.shake * .35; cam.position.x += rand(-s, s); cam.position.y += rand(-s, s); cam.position.z += rand(-s, s); }
  cam.lookAt(CAM.look);
  const spd = P.state === 'drive' ? P.vehicle.speed : 0, fov = ((innerWidth < innerHeight ? 72 : 62) + clamp(spd - 10, 0, 30) * .35 + (G.eventId === 'boost' ? 6 : 0)) * lerp(1, scoped ? .3 : .68, ads);
  if (Math.abs(cam.fov - fov) > .1) { cam.fov = damp(cam.fov, fov, ads > .01 || CAM.adsFov ? 14 : 3, dt); CAM.adsFov = ads > .01 || (CAM.adsFov && Math.abs(cam.fov - fov) > 1); cam.updateProjectionMatrix(); }
}
