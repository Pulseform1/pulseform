// Smooth motion between physics steps. The player, the vehicles and the camera move in fixed steps (30 a second on Low,
// 60 otherwise), so on a screen drawing faster than that they used to jump every other frame. Before each step we note
// where they were; each frame draws them blended between the last two steps (smoothView). The game itself, physics
// included, always keeps the true positions: they are put back straight after drawing.
const SM = { a: 1, cur: [] };
const angLerp = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };
function smoothList() { const l = []; if (G.myVehicle) l.push(G.myVehicle); for (const v of G.vehicles) if (v !== G.myVehicle) l.push(v); return l; }
// before a sim step: remember the state it starts from
function smoothSnap() {
  for (const v of smoothList()) { if (!v._pp) v._pp = V3(); v._pp.copy(v.pos); v._py = v.yaw; v._pt = v.pitch; v._pr = v.roll; v._snap = 1; }
  const P = G.player; if (P) { if (!P._pp) P._pp = V3(); P._pp.copy(P.pos); P._py = P.yaw; P._snap = 1; }
}
// after the steps of this frame: how far we are towards the next step
function smoothAlpha(steps) { SM.a = steps >= 3 ? 1 : clamp(PH.acc / PH.step, 0, 1); }
// run fn (drawing-side work: the camera, the vehicle models) with everything at its blended position, then put it back
function smoothView(fn) {
  const a = SM.a, keep = SM.cur; keep.length = 0;
  for (const v of smoothList()) {
    if (!v._snap || v._pp.distanceToSquared(v.pos) > 36) continue;
    keep.push([v, v.pos.x, v.pos.y, v.pos.z, v.yaw, v.pitch, v.roll]);
    v.pos.lerpVectors(v._pp, tmpV.set(v.pos.x, v.pos.y, v.pos.z), a); v.yaw = angLerp(v._py, v.yaw, a); v.pitch = angLerp(v._pt, v.pitch, a); v.roll = angLerp(v._pr, v.roll, a);
  }
  const P = G.player, walk = P && P._snap && P.state === 'walk' && P._pp.distanceToSquared(P.pos) < 36;
  let px, py, pz, pyaw; if (walk) { px = P.pos.x; py = P.pos.y; pz = P.pos.z; pyaw = P.yaw; P.pos.lerpVectors(P._pp, tmpV.set(px, py, pz), a); P.yaw = angLerp(P._py, pyaw, a); }
  try { fn(); } finally {
    if (walk) { if (P.rig && P.rig.root.parent && !P.rd) { P.rig.root.position.copy(P.pos); P.rig.root.rotation.set(0, P.yaw, 0); } P.pos.set(px, py, pz); P.yaw = pyaw; }
    for (const [v, x, y, z, yaw, pi, ro] of keep) { v.pos.set(x, y, z); v.yaw = yaw; v.pitch = pi; v.roll = ro; if (v.kin) kinMove(v.kin, x, y + Math.min(v.def.h, 2.2) / 2, z, yaw, pi, ro); }
  }
}
// Low quality also scales its resolution. It starts at 80% of the screen's pixels; if frames run slower than about 45
// a second it draws fewer (down to 60%), and when there is room it climbs to full sharpness. After a drop it waits a
// while before trying to climb again, so the picture doesn't keep flipping between sharp and soft.
const DR = { t: 0, sum: 0, n: 0, hold: 0 };
function dynRes(dt) {
  if (G.quality.id !== 'low') return;
  if (!G.playing || G.paused) return;
  DR.hold -= dt; DR.t += dt; DR.sum += dt; DR.n++; if (DR.t < 2.5) return;
  const avg = DR.sum / DR.n, s = G.prScale || 1; DR.t = DR.sum = DR.n = 0;
  if (avg > 1 / 45 && s > .6) { G.prScale = Math.max(.6, +(s - .1).toFixed(2)); DR.hold = 12; onResize(); }
  else if (avg < 1 / 57 && s < 1 && DR.hold <= 0) { G.prScale = Math.min(1, +(s + .1).toFixed(2)); onResize(); }
}
