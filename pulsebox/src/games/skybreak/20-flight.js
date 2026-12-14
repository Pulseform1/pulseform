/* ---------- flight: the jet model, steering, cameras, shake ----------
   Arcade flight: the jet always flies where its nose points (plus a little slip), pitch/roll/yaw rates come from the jet's
   stats, speed follows the throttle, climbing bleeds speed and diving adds it, pulling hard bleeds a little. Below stall speed
   the nose drops. Bots and mouse aim use the same steering: aimSteer() turns a wanted direction into stick inputs. */
const AX = { x: null, y: null, z: null };
function newCraft(o) {
  const jet = JETBY[o.jet] || JETS[0], spec = jetSpec(jet);
  const c = Object.assign({ id: 0, name: 'Pilot', team: -1, bot: false, remote: false, me: false, owner: 0, persona: null, diff: 'normal', title: '', banner: 'b0', lvl: 1,
    alive: true, respawnT: 0, score: 0, kills: 0, deaths: 0, assists: 0, streak: 0, heat: 0, overheat: 0, gunT: 0, gunSide: 0, dartT: 0, lock: { tgt: null, k: 0, locked: false }, lockedBy: 0, incoming: 0,
    dmgT: 9, hitBy: [], invT: 0, lap: 0, gate: 0, finished: false, finishT: 0, raceDist: 0, ping: 0, loopAcc: 0, rollAcc: 0, pr: 0, rr: 0, yr: 0, slip: 0, ctl: { pitch: 0, roll: 0, yaw: 0, thr: .7, fire: false, msl: false, boost: false, aim: null },
    trail: [], wreckT: 0, flightT: 0, warn: '', stallT: 0 }, o);
  c.jet = jet; c.spec = spec; c.look = o.look || { paint: 'p0', engine: 'e0', trail: 't0', cockpit: 'c0', fx: 'f0' };
  c.pos = new THREE.Vector3(); c.q = new THREE.Quaternion(); c.vel = new THREE.Vector3(); c.fwd = new THREE.Vector3(0, 0, -1); c.up = new THREE.Vector3(0, 1, 0); c.right = new THREE.Vector3(1, 0, 0);
  c.aim = new THREE.Vector3(0, 0, -1);
  c.spd = spec.vmax * .7; c.thr = .7; c.hp = spec.hp; c.sh = spec.sh; c.boost = spec.boostCap; c.darts = spec.darts; c.boosting = false;
  c.rad = Math.max(jet.look.len, jet.look.span) * .42 + 1.5;
  return c;
}
function craftModel(c, lod) {
  if (c.obj) { G.scene.remove(c.obj); if (typeof disposeJet === 'function') disposeJet(c.obj); }
  c.obj = typeof makeJet === 'function' ? makeJet(c.jet.id, c.look, lod) : new THREE.Mesh(new THREE.ConeGeometry(2, 12, 6).rotateX(-PI / 2), mat(c.jet.look.col[0]));
  c.obj.traverse(o => { if (o.isMesh) { o.castShadow = lod < 2 && !!G.q.shadow; } });
  G.scene.add(c.obj);
  if (typeof trailMake === 'function') {
    const tr = COSBY.trail[c.look.trail] || TRAILS[0], tips = (c.obj.userData.tips && c.obj.userData.tips.length) ? c.obj.userData.tips : [new THREE.Vector3(-c.jet.look.span / 2, 0, 0), new THREE.Vector3(c.jet.look.span / 2, 0, 0)];
    c.trails = tips.slice(0, 2).map(t => ({ h: trailMake(tr.kind, tr.c, tr.kind === 'vapour' ? .5 : .8), local: t.clone() }));
  } else c.trails = [];
}
function craftSync(c) {
  c.fwd.set(0, 0, -1).applyQuaternion(c.q); c.up.set(0, 1, 0).applyQuaternion(c.q); c.right.set(1, 0, 0).applyQuaternion(c.q);
  if (c.obj) { c.obj.position.copy(c.pos); c.obj.quaternion.copy(c.q); }
}
function placeCraft(c, sp) {
  c.pos.copy(sp.p); c.q.setFromEuler(EU.set(0, sp.yaw || 0, 0, 'YXZ')); craftSync(c); c.aim.copy(c.fwd);
  c.spd = c.spec.vmax * .72; c.thr = .72; c.vel.copy(c.fwd).multiplyScalar(c.spd);
  for (const t of c.trails || []) if (typeof trailPush === 'function') trailPush(t.h, c.pos, false);
}
// turns a wanted world direction into pitch/roll/yaw stick values (shared by mouse aim and the bots)
function aimSteer(c, dir, out, agg = 1) {
  QQ2.copy(c.q).invert(); V4.copy(dir).applyQuaternion(QQ2);
  const lx = V4.x, ly = V4.y, f = -V4.z, ang = Math.acos(cl(f, -1, 1));
  V3.set(0, 1, 0).applyQuaternion(QQ2); const bank = Math.atan2(-V3.x, V3.y), upright = V3.y;
  let pitch, roll, yaw = cl(Math.atan2(lx, Math.max(.05, f)) * 3, -1, 1) * .6;
  if (ang > .32) {
    // far off the nose: roll the target over the canopy and pull
    const phi = Math.atan2(lx, ly);
    roll = cl(phi * 2.4, -1, 1);
    pitch = cl(ang * 3, 0, 1) * (Math.abs(phi) < 1 ? 1 : Math.abs(phi) < 1.8 ? .55 : .2) * agg;
    if (ang > 2.4 && Math.abs(phi) > 2.6) { pitch = 1 * agg; roll = 0; }   /* straight behind and below: just pull through */
  } else {
    // nearly ahead: bank a little toward it and point the nose
    const want = cl(Math.atan2(lx, Math.max(.05, f)) * 2.6, -1.15, 1.15) * (upright > 0 ? 1 : -1);
    roll = cl((want - bank) * 2.2, -1, 1);
    pitch = cl(Math.atan2(ly, Math.max(.05, f)) * 4.5, -1, 1) * agg;
  }
  out.pitch = pitch; out.roll = roll; out.yaw = yaw; return ang;
}
// one physics step for any craft (player, bot or the local copy of a remote player is NOT stepped here — see net)
function flyCraft(c, dt) {
  const sp = c.spec, k = c.ctl;
  // speed shapes how hard the jet can turn: sluggish when slow, a little wider while boosting
  const turnK = cl((c.spd - 30) / 70, .3, 1) * (c.boosting ? .82 : 1) * (c.bot ? DIFFS[c.diff].turn : 1);
  c.pr = damp(c.pr, k.pitch * sp.pitch * turnK, 7, dt); c.rr = damp(c.rr, k.roll * sp.roll, 9, dt); c.yr = damp(c.yr, k.yaw * sp.yaw, 5, dt);
  // stall: below stall speed the nose falls toward the ground
  if (c.spd < sp.vmin + 4) { c.stallT += dt; V4.crossVectors(c.fwd, V1.set(0, -1, 0)); const l = V4.length(); if (l > .01) { QQ.setFromAxisAngle(V4.multiplyScalar(1 / l), Math.min(Math.asin(Math.min(1, l)), .8 * dt)); c.q.premultiply(QQ); } } else c.stallT = 0;
  QQ.setFromAxisAngle(V1.set(1, 0, 0), c.pr * dt); c.q.multiply(QQ);
  QQ.setFromAxisAngle(V1.set(0, 0, 1), -c.rr * dt); c.q.multiply(QQ);
  QQ.setFromAxisAngle(V1.set(0, 1, 0), -c.yr * dt); c.q.multiply(QQ);
  c.q.normalize();
  // loops and rolls (for stats and achievements)
  c.loopAcc += c.pr * dt; c.rollAcc += c.rr * dt;
  if (Math.abs(c.loopAcc) > TAU) { c.loopAcc = 0; if (c.me) stat('loops', 1); }
  if (Math.abs(c.rollAcc) > TAU) { c.rollAcc = 0; if (c.me) stat('rolls', 1); }
  craftSync(c);
  // throttle and boost
  c.thr = damp(c.thr, k.thr, 3, dt);
  c.boosting = k.boost && c.boost > .05 && !(PLAY && PLAY.noBoost);
  if (c.boosting) { c.boost = Math.max(0, c.boost - dt); if (c.me) stat('boostSec', dt); } else c.boost = Math.min(sp.boostCap, c.boost + sp.boostCap * sp.boostRegen * .35 * dt);
  const target = c.boosting ? sp.vmax * sp.boostMul : lp(sp.vmin + 25, sp.vmax, c.thr);
  const a = c.spd < target ? sp.acc * (c.boosting ? 2.2 : 1) : sp.acc * .7;
  c.spd += cl(target - c.spd, -a * dt, a * dt);
  c.spd -= c.fwd.y * 9 * dt;                                   /* climbing slows you down, diving speeds you up */
  c.spd -= Math.abs(c.pr) * c.spd * .06 * dt;                  /* pulling hard bleeds energy */
  c.spd = cl(c.spd, 32, sp.vmax * sp.boostMul * 1.12);
  c.vel.copy(c.fwd).multiplyScalar(c.spd);
  if (typeof windAt === 'function' && WORLD) { const w = windAt(c.pos); if (w) c.vel.addScaledVector(w, .35); }
  c.pos.addScaledVector(c.vel, dt);
  // the soft walls: past the map edge or the ceiling, the jet is turned back
  const W = WORLD, lim = W ? W.size : 5000, ceil = W ? W.ceil : 3000, r = Math.hypot(c.pos.x, c.pos.z);
  c.out = r > lim || c.pos.y > ceil;
  if (c.pos.y > ceil + 400) c.pos.y = ceil + 400;
  c.flightT += dt;
  if (c.obj) { c.obj.position.copy(c.pos); c.obj.quaternion.copy(c.q); }
}
// collisions with the world: a crash destroys the jet
function craftCollide(c) {
  if (!WORLD || c.invT > 0 && c.flightT < 1) return false;
  const gy = typeof groundY === 'function' ? groundY(c.pos.x, c.pos.z) : 0;
  c.agl = c.pos.y - gy;
  if (c.pos.y < gy + 1.5) return true;
  if (typeof worldCollide === 'function' && c.agl < 900) { const h = worldCollide(c.pos, c.rad * .55); if (h) return true; }
  return false;
}
/* ---------- cameras ----------
   Chase: a heavy, cinematic follow (the offset and the view lag behind turns), a soft speed-dependent FOV with a kick when the
   afterburner lights, and smooth noise for shake: turbulence/airframe buffet that grows with speed, G and weather, and sharp
   decaying impact shake from shake(k). Cockpit: locked to the jet for aiming, with a small G-sag and the same buffet.
   G effects: sustained hard pulls drain colour into a tunnel (greyout), hard pushes tint red; drawn by gfxOverlay (10-gfx). */
const CAM = { mode: 'chase', pos: null, look: null, q: null, shake: 0, fov: 70, ck: null, off: null, deadT: 0, orbit: 0, fpsBlend: 0, kick: 0, wasBoost: false, gx: 0, rx: 0, gk: 0, nt: 0, bf: 0 };
function camInit() { CAM.pos = new THREE.Vector3(); CAM.look = new THREE.Vector3(); CAM.q = new THREE.Quaternion(); CAM.off = new THREE.Vector3(0, 6, 30); CAM.mode = S.set.cam === 'cockpit' ? 'cockpit' : 'chase'; CAM.shake = 0; CAM.kick = 0; CAM.gx = 0; CAM.rx = 0; CAM.gk = 0; }
function shake(k) { CAM.shake = Math.min(1.6, CAM.shake + k * (S.set.shake ?? 1)); }
function camToggle() {
  CAM.mode = CAM.mode === 'chase' ? 'cockpit' : 'chase'; S.set.cam = CAM.mode; saveSoon();
  if (typeof SFX === 'function') SFX('select');
  camApplyMode();
}
function camApplyMode() {
  const me = PLAY && PLAY.me; if (!me) return;
  const fp = CAM.mode === 'cockpit' && me.alive;
  if (me.obj) me.obj.visible = !fp;
  if (fp && !CAM.ck && typeof makeCockpit === 'function') { CAM.ck = makeCockpit(me.look.cockpit || 'c0'); G.cam.add(CAM.ck); }
  if (CAM.ck) CAM.ck.visible = fp;
}
function camDispose() { if (CAM.ck) { G.cam.remove(CAM.ck); CAM.ck.traverse(o => { if (o.geometry) o.geometry.dispose(); }); CAM.ck = null; } if (typeof gfxOverlayHide === 'function') gfxOverlayHide(); }
// smooth value noise in -1..1 (a few incommensurate sines: cheap, no allocations)
const camN = (t, s) => Math.sin(t * 1.0 + s) * .5 + Math.sin(t * 2.31 + s * 1.7) * .3 + Math.sin(t * 4.67 + s * 2.9) * .2;
function camStep(dt) {
  const P = PLAY, me = P.me, c = P.spec && P.spec.alive ? P.spec : me;
  const ratio = cl((c.spd - 60) / 180, 0, 1);
  // afterburner: a quick FOV kick on light-up that settles into a slightly wider view
  if (c.boosting && !CAM.wasBoost) CAM.kick = 1; CAM.wasBoost = c.boosting; CAM.kick = Math.max(0, CAM.kick - dt * 1.6);
  CAM.fov = damp(CAM.fov, S.set.fov + ratio * 7 + (c.boosting ? 5 : 0), 2.5, dt);
  const fov = CAM.fov + Math.sin(Math.min(1, 1 - CAM.kick) * PI) * 4 * (CAM.kick > 0 ? 1 : 0);
  if (Math.abs(G.cam.fov - fov) > .05) { G.cam.fov = fov; G.cam.updateProjectionMatrix(); }
  // G load on the pilot (-1..1 of the jet's pitch authority, scaled by speed) → greyout / red-out
  const pull = c.alive && c.spec ? cl((c.pr || 0) / c.spec.pitch, -1, 1) * cl((c.spd - 50) / 120, 0, 1) : 0;
  CAM.gk = damp(CAM.gk, pull, 6, dt);
  if (CAM.gk > .62) CAM.gx = Math.min(1.6, CAM.gx + (CAM.gk - .62) * dt * 1.25); else CAM.gx = Math.max(0, CAM.gx - dt * (CAM.gk < .3 ? .7 : .35));
  if (CAM.gk < -.55) CAM.rx = Math.min(1.2, CAM.rx + (-CAM.gk - .55) * dt * 2.2); else CAM.rx = Math.max(0, CAM.rx - dt * .8);
  CAM.nt += dt;
  let sk = CAM.shake; CAM.shake = Math.max(0, CAM.shake - dt * 1.6);
  // buffet: airframe rumble that grows with speed past cruise, hard pulls, the afterburner and the weather
  const turb = typeof weatherShake === 'function' && WORLD ? weatherShake() : 0;
  CAM.bf = damp(CAM.bf, (c.boosting ? .12 : 0) + turb * .2 + (c.spd > c.spec.vmax ? .06 + (c.spd - c.spec.vmax) / 900 : 0) + Math.max(0, Math.abs(CAM.gk) - .5) * .25 + ((c.agl ?? 999) < 60 ? .05 : 0), 3, dt);
  const sset = S.set.shake ?? 1;
  if (!me.alive && !(P.spec && P.spec.alive)) {
    // waiting to respawn: a slow cinematic orbit around the wreck
    CAM.orbit += dt * .3; const w = me.wreckPos || me.pos;
    V1.set(Math.sin(CAM.orbit) * 75, 28 + Math.sin(CAM.orbit * .7) * 8, Math.cos(CAM.orbit) * 75).add(w); G.cam.position.lerp(V1, 1 - Math.exp(-2 * dt));
    M4.lookAt(G.cam.position, w, V2.set(0, 1, 0)); QQ.setFromRotationMatrix(M4); G.cam.quaternion.slerp(QQ, 1 - Math.exp(-4 * dt));
    if (CAM.ck) CAM.ck.visible = false;
    CAM.gx = 0; CAM.rx = 0;
    if (typeof gfxOverlay === 'function') gfxOverlay({ tunnel: 0, red: 0, ck: false, spd: 0, dt });
    return;
  }
  const fp = CAM.mode === 'cockpit' && c === me;
  if (fp) {
    const ey = (me.obj && me.obj.userData.eyeY) || 1.2;
    // the head sinks a little under positive G and lifts under negative G
    G.cam.position.copy(c.pos).addScaledVector(c.up, ey - CAM.gk * .07).addScaledVector(c.fwd, c.jet.look.len * .18);
    G.cam.quaternion.copy(c.q);
    if (IN.back) { QQ.setFromAxisAngle(V1.set(0, 1, 0), PI); G.cam.quaternion.multiply(QQ); }
    if (CAM.ck && typeof updateCockpit === 'function') updateCockpit(CAM.ck, cockpitState(c));
  } else {
    const back = 15 + c.jet.look.len * 1.05 + ratio * 7, upo = 4.5 + c.jet.look.len * .2;
    const aimCam = IN.aimMode && c === me && !IN.back;
    const dir = aimCam ? c.aim : c.fwd;
    // the offset in the jet's frame is smoothed, so the camera swings wide behind turns and drops back when it accelerates
    V1.copy(dir).multiplyScalar(IN.back && c === me ? back * 1.2 : -back);
    V2.copy(aimCam ? V3.set(0, 1, 0).lerp(c.up, .35).normalize() : c.up).multiplyScalar(upo);
    V1.add(V2);
    CAM.off.lerp(V1, 1 - Math.exp(-(aimCam ? 12 : 4.5) * dt));
    G.cam.position.copy(c.pos).add(CAM.off);
    const la = V3.copy(c.pos).addScaledVector(dir, IN.back && c === me ? -80 : 140);
    if (!aimCam) la.addScaledVector(c.up, 4);
    const camUp = aimCam ? V4.set(0, 1, 0) : V4.set(0, 1, 0).lerp(c.up, .7).normalize();
    M4.lookAt(G.cam.position, la, camUp); QQ.setFromRotationMatrix(M4);
    G.cam.quaternion.slerp(QQ, 1 - Math.exp(-(aimCam ? 16 : 7) * dt));
  }
  // shake: slow buffet + fast impact jolts, both smooth noise (no per-frame jitter)
  const t = CAM.nt, bA = CAM.bf * .006 * sset * (fp ? .7 : 1), iA = Math.min(1.6, sk) * .016 * sset;
  if (bA + iA > 1e-5) {
    G.cam.rotateX(camN(t * 9, 1.3) * bA + camN(t * 31, 4.1) * iA);
    G.cam.rotateY(camN(t * 8, 7.7) * bA + camN(t * 29, 2.2) * iA);
    G.cam.rotateZ((camN(t * 6, 3.9) * bA + camN(t * 23, 9.1) * iA) * .6);
  }
  // keep the camera above the ground and out of the cloud sea
  if (typeof groundY === 'function' && WORLD) { const gy = groundY(G.cam.position.x, G.cam.position.z) + 3; if (G.cam.position.y < gy) G.cam.position.y = gy; }
  sunFollow(c.pos);
  if (typeof gfxOverlay === 'function') gfxOverlay({ tunnel: c === me ? cl((CAM.gx - .25) / .9, 0, 1) : 0, red: c === me ? cl((CAM.rx - .15) / .7, 0, 1) : 0, ck: fp, spd: c.spd, dt });
}
function cockpitState(c) {
  const e = EU.setFromQuaternion(c.q, 'YXZ');
  return { spd: c.spd, alt: c.agl ?? c.pos.y, thr: c.thr, boost: c.boost / c.spec.boostCap, hp: c.hp / c.spec.hp, sh: c.sh / c.spec.sh, heading: e.y, pitch: e.x, roll: e.z,
    warn: c.warn, heat: c.heat, darts: c.darts, dartsMax: c.spec.darts, lock: c.lock.k, t: G.t };
}
