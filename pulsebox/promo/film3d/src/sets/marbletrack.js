// MARBLE RACE: the course, as pure geometry. The physics sim (tools/marblesim.mjs, in node) and the renderer
// (src/sets/marbles.js, in the browser) both build from this file, so what you see is exactly what the marbles hit.
// Units: one marble radius = 1 (a 16 mm marble, so 1 unit = 8 mm). Gravity is scaled to match (9.81 m/s^2 * 125).
//
// The run is a wall-sized DIY build in a workshop, top to bottom:
//   START tray (8 marbles behind a gate) -> it narrows and turns into ZIGZAG legs 1-4 (each ends at a wall: drop to
//   the next) -> the VORTEX funnel (clear acrylic) -> a chute into PLINKO (pegs behind a clear front, 7 slots at the
//   bottom: the red ones throw you OUT) -> the GUTTER -> the HELIX (2.5 banked turns) -> the JUMP (a kicker, a gap,
//   miss it and you're OUT) -> the landing, a turn, and the FINAL STRAIGHT to the finish line, toward the camera.
import * as THREE from "three";

export const R = 1, G = 9.81 * 125;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const rad = (d) => (d * Math.PI) / 180;
// a bank (tilt) that eases in over `ramp` units and back out, between arc lengths a and b: a step in the floor traps marbles
const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export const bankRamp = (s, a, b, amt, ramp = 4) => amt * sm((s - a) / ramp) * sm((b - s) / ramp);   // (all inside the curve [a, b])

// ---------------------------------------------------------------- paths: dense centrelines from simple pieces
function line(a, b) { return { len: a.distanceTo(b), at: (k) => a.clone().lerp(b, k) }; }
function arc(cx, cz, r, a0, a1, y0, y1) {   // a circle (or a helix, if y changes) in the xz plane; angles in degrees
  const A0 = rad(a0), A1 = rad(a1), len = Math.hypot(Math.abs(A1 - A0) * r, y1 - y0);
  return { len, at: (k) => { const a = A0 + (A1 - A0) * k; return V(cx + r * Math.cos(a), y0 + (y1 - y0) * k, cz + r * Math.sin(a)); } };
}
function kicker(p0, dirX, r, aFrom, aTo) {   // a vertical arc in the x-y plane: the ramp bends from aFrom to aTo (deg, + = up)
  const len = r * Math.abs(rad(aTo - aFrom));
  return { len, at: (k) => { const a0 = rad(aFrom), a = a0 + (rad(aTo) - a0) * k;
    // integrate the arc: position = p0 + r * (sin a - sin a0, -(cos a - cos a0)) along (dirX, y)
    const dx = r * (Math.sin(a) - Math.sin(a0)), dy = -r * (Math.cos(a) - Math.cos(a0)); return V(p0.x + dirX * dx, p0.y + dy, p0.z); } };
}
function sample(segs, step = 0.35) {
  const pts = [];
  segs.forEach((s, si) => { const n = Math.max(2, Math.ceil(s.len / step)); for (let i = si ? 1 : 0; i <= n; i++) pts.push(s.at(i / n)); });
  const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + pts[i].distanceTo(pts[i - 1]));
  return { pts, s, L: s[s.length - 1] };
}

// ---------------------------------------------------------------- channels: a U-shaped wooden track along a path
// hw(s), wall(s): half-width of the floor and wall height at arc length s; bank(s): tilt toward the inside of a curve (rad)
function channel(name, segs, { hw: hw0 = () => 2.6, wall = () => 2.4, bank = () => 0, th = 0.7, mat = "wood", rc = 1.1, endNarrow = 0 } = {}) {
  const path = sample(segs), { pts } = path, n = pts.length;
  // endNarrow: the last 9 units narrow to a groove of this half-width, so a marble leaves dead centre and lands mid-channel below
  const hw = (s, L) => { const h = hw0(s, L); return endNarrow ? h + (endNarrow - h) * sm((s - (L - 9)) / 6) : h; };
  const T = pts.map((p, i) => pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
  const frames = pts.map((p, i) => {
    const t = T[i], s0 = new THREE.Vector3().crossVectors(t, UP).normalize(), n0 = new THREE.Vector3().crossVectors(s0, t).normalize();
    let b = bank(path.s[i], path.L), nn = n0;
    if (b) {   // tilt the floor toward the centre of the curve
      const k = T[Math.min(n - 1, i + 3)].clone().sub(T[Math.max(0, i - 3)]); k.y = 0; k.addScaledVector(t, -k.dot(t));
      if (k.lengthSq() > 1e-8) { k.normalize(); nn = n0.clone().multiplyScalar(Math.cos(b)).addScaledVector(k, Math.sin(b)).normalize(); }
    }
    const ss = new THREE.Vector3().crossVectors(t, nn).normalize();
    return { p, t, s: ss, n: nn, hw: hw(path.s[i], path.L), wall: wall(path.s[i], path.L) };
  });
  return { kind: "channel", name, mat, th, rc, path, frames };
}
// the channel's cross-section, in (side, up) coordinates: the inner U, then the outer shell
function innerProfile(hw, wall, rc) {
  rc = Math.min(rc, hw); const out = [[-hw, wall]];
  const arcPts = (cx, a0, a1) => { for (let i = 0; i <= 6; i++) { const a = a0 + (a1 - a0) * (i / 6); out.push([cx + rc * Math.cos(a), rc + rc * Math.sin(a)]); } };
  if (wall > rc) out.push([-hw, rc]);
  arcPts(-hw + rc, Math.PI, Math.PI * 1.5);
  arcPts(hw - rc, Math.PI * 1.5, Math.PI * 2);
  if (wall > rc) out.push([hw, wall]);
  // drop exact duplicates (when the floor has no flat part)
  return out.filter((q, i) => !i || Math.hypot(q[0] - out[i - 1][0], q[1] - out[i - 1][1]) > 1e-4);
}
// strips of quads along the channel: [{prof: (frame) => [[side, up], ...], vScale}] -> one BufferGeometry-ready mesh
export function channelMesh(ch, { shell = true } = {}) {
  const pos = [], uv = [], idx = [];
  const strips = [(f) => innerProfile(f.hw, f.wall, ch.rc)];
  if (shell) strips.push(
    (f) => [[-f.hw - ch.th, f.wall], [-f.hw, f.wall]],                       // left lip
    (f) => [[f.hw, f.wall], [f.hw + ch.th, f.wall]],                         // right lip
    (f) => [[f.hw + ch.th, f.wall], [f.hw + ch.th, -ch.th]],                 // right outside
    (f) => [[f.hw + ch.th, -ch.th], [-f.hw - ch.th, -ch.th]],                // underside
    (f) => [[-f.hw - ch.th, -ch.th], [-f.hw - ch.th, f.wall]]);              // left outside
  strips.forEach((prof) => {
    const base = pos.length / 3; let m = 0;
    ch.frames.forEach((f, i) => {
      const pr = prof(f); m = pr.length; let v = 0;
      pr.forEach((q, j) => { if (j) v += Math.hypot(q[0] - pr[j - 1][0], q[1] - pr[j - 1][1]);
        const p = f.p.clone().addScaledVector(f.s, q[0]).addScaledVector(f.n, q[1]); pos.push(p.x, p.y, p.z); uv.push(ch.path.s[i] / 24, v / 24); });
    });
    for (let i = 0; i < ch.frames.length - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = base + i * m + j, b = a + 1, c = a + m, d = c + 1; idx.push(a, c, b, b, c, d);
    }
  });
  // end caps (flat, so the cut ends of the wood look solid)
  if (shell) [0, ch.frames.length - 1].forEach((i, e) => {
    const f = ch.frames[i], inner = innerProfile(f.hw, f.wall, ch.rc), outer = [[f.hw + ch.th, f.wall], [f.hw + ch.th, -ch.th], [-f.hw - ch.th, -ch.th], [-f.hw - ch.th, f.wall]];
    const ring = [...inner, ...outer], shape = ring.map(([x, y]) => new THREE.Vector2(x, y));
    const tris = THREE.ShapeUtils.triangulateShape(shape, []), base = pos.length / 3;
    ring.forEach((q) => { const p = f.p.clone().addScaledVector(f.s, q[0]).addScaledVector(f.n, q[1]); pos.push(p.x, p.y, p.z); uv.push(q[0] / 24, q[1] / 24); });
    tris.forEach(([a, b, c]) => (e ? idx.push(base + a, base + b, base + c) : idx.push(base + a, base + c, base + b)));
  });
  return { pos: new Float32Array(pos), uv: new Float32Array(uv), idx: new Uint32Array(idx) };
}

// ---------------------------------------------------------------- the vortex funnel: a 1/r gravity well, open at the centre
export const FUN = { c: V(-26, 178, -11.5), R: 16, rh: 1.8, depth: 12, rimH: 3.4, notch: [22, 82] };   // notch: where leg 4 rolls in, level with the surface (deg)
export const rimAt = (deg) => { const [a, b] = FUN.notch, e = 5; const k = deg < a - e || deg > b + e ? 1 : deg > a && deg < b ? 0 : deg <= a ? (a - deg) / e : (deg - b) / e; return 0.2 + (FUN.rimH - 0.2) * k; };
export const funnelY = (r) => FUN.c.y - FUN.depth * ((1 / r - 1 / FUN.R) / (1 / FUN.rh - 1 / FUN.R));
export function funnelMesh({ th = 0.25, seg = 128 } = {}) {
  const pos = [], uv = [], idx = [], c = FUN.c;
  const rings = [];   // radii, packed toward the hole where it's steep
  for (let i = 0; i <= 60; i++) { const k = i / 60; rings.push(FUN.rh + (FUN.R - FUN.rh) * Math.pow(k, 1.8)); }
  const prof = rings.map((r) => [r, funnelY(r)]);
  prof.push([FUN.R, c.y + FUN.rimH], [FUN.R + th * 2, c.y + FUN.rimH], [FUN.R + th * 2, c.y - 0.6]);   // rim wall, its top, its outside
  for (let i = rings.length - 1; i >= 0; i--) prof.push([rings[i] + th * 0.7, funnelY(rings[i]) - th]);   // the underside
  prof.push([FUN.rh, funnelY(FUN.rh) - th], [FUN.rh, funnelY(FUN.rh) - 1.2], [FUN.rh + th, funnelY(FUN.rh) - 1.2], [FUN.rh + th, funnelY(FUN.rh) - th]);   // a short spout (a long one stacks marbles onto the one below and pins it)
  const m = prof.length;
  const nr = rings.length;   // profile points nr, nr+1 are the rim wall's top: lowered in the notch
  for (let a = 0; a <= seg; a++) { const t = (a / seg) * Math.PI * 2, co = Math.cos(t), si = Math.sin(t), rim = rimAt((a / seg) * 360);
    prof.forEach(([r, y], j) => { const yy = j === nr || j === nr + 1 ? c.y + rim : y; pos.push(c.x + r * co, yy, c.z + r * si); uv.push(a / seg, j / m); }); }
  for (let a = 0; a < seg; a++) for (let j = 0; j < m - 1; j++) { const p = a * m + j, q = p + 1, r2 = p + m, s = r2 + 1; idx.push(p, q, r2, q, s, r2); }
  return { pos: new Float32Array(pos), uv: new Float32Array(uv), idx: new Uint32Array(idx), innerCount: rings.length + 2 };
}

// ---------------------------------------------------------------- plinko: pegs between a back board and a clear front
export const PL = { x0: -15.3, x1: 15.3, yTop: 155.5, yBot: 119.5, gap: 1.3, rows: 8, slots: 7, out: [1, 5] };
export function plinkoPegs() {
  const pegs = [];
  // 5 apart, 0.5 radius: a 4-unit gap is two marbles wide, so two can never bridge between pegs and jam
  for (let k = 0; k < PL.rows; k++) { const y = 151 - 3.6 * k, odd = k % 2 === 1;
    for (let x = odd ? -12.5 : -10; x <= (odd ? 12.5 : 10) + 1e-6; x += 5) pegs.push(V(x, y, 0)); }
  return pegs;
}
export const slotX = (j) => PL.x0 + 0.3 + ((PL.x1 - PL.x0 - 0.6) * (j + 0.5)) / PL.slots;

// ---------------------------------------------------------------- the course
export function buildCourse() {
  const parts = [], box = (name, c, h, o = {}) => parts.push({ kind: "box", name, c, h, rot: o.rot || [0, 0, 0], mat: o.mat || "wood", ...o });

  // START tray -> narrowing -> turn -> leg 1
  // (two rows of four behind the gate: eight abreast jams where the tray narrows)
  const yTray = (z) => 233.5 - ((z + 34) * 4) / 26;
  const start = channel("start", [line(V(0, 233.5, -34), V(0, 229.5, -8)), arc(8, -8, 8, 180, 90, 229.5, 227.9), line(V(8, 227.9, 0), V(34, 225.2, 0))],
    { hw: (s) => (s < 10 ? 6 : s < 22 ? 6 - (2.6 * (s - 10)) / 12 : 3.4), wall: (s) => (s < 22 ? 3.2 : s < 40 ? 3.6 : 2.6), bank: () => 0 });
  parts.push(start);
  const gate = { kind: "box", name: "gate", c: V(0, yTray(-26.6) + 1.6, -26.6), h: V(6.6, 1.6, 0.3), rot: [0, 0, 0], mat: "red", kinematic: true };
  parts.push(gate);
  const slots = Array.from({ length: 8 }, (_, i) => { const z = i < 4 ? -28.2 : -30.7, x = -3.9 + (i % 4) * 2.6 + (i < 4 ? 0 : 0.0); return V(x, yTray(z) + R + 0.05, z); });

  // ZIGZAG legs 2-4: high walls where a marble lands, and at the far end before the wall
  const legWall = (L) => (s) => (s < 10 ? 3.0 : s > L - 8 ? 3.2 : 2.6);
  // a wide landing zone (marbles drop in well inside the walls, never onto a wall's top), easing to the leg's width
  const legHw = (s) => (s < 7 ? 4.4 : s < 15 ? 4.4 - (s - 7) / 8 : 3.4);   // (each leg starts under the drop of the one above, ends at a wall)
  box("wall1", V(36.6, 227.6, 0), V(0.3, 3.8, 4));
  parts.push(channel("leg2", [line(V(40.05, 218.75, 0), V(-34, 211.6, 0))], { hw: legHw, wall: legWall(74) }));
  box("back2", V(40.4, 220.6, 0), V(0.3, 3.2, 5.3));
  box("wall2", V(-36.6, 213.6, 0), V(0.3, 3.8, 4));
  parts.push(channel("leg3", [line(V(-40.05, 204.75, 0), V(34, 197.6, 0))], { hw: legHw, wall: legWall(74) }));
  box("back3", V(-40.4, 206.6, 0), V(0.3, 3.2, 5.3));
  box("wall3", V(36.6, 199.6, 0), V(0.3, 3.8, 4));
  parts.push(channel("leg4", [line(V(40.05, 190.75, 0), V(-10, 178.75, 0)), line(V(-10, 178.75, 0), V(-22, 178.1, 0))], { hw: legHw, wall: legWall(62.4) }));   
  box("back4", V(40.4, 192.6, 0), V(0.3, 3.2, 5.3));

  // clear guards around each drop, front and back, so a marble that bounces on landing stays in
  [[35.2, 222.5], [-35.2, 208.5], [35.2, 194.5]].forEach(([x, y], i) => [-1, 1].forEach((sd) => box(`guard${i}${sd}`, V(x, y, sd * 5.45), V(5.4, 7.5, 0.12), { mat: "acrylic" })));

  // the VORTEX funnel (its own mesh) and the chute from its spout into the plinko
  parts.push({ kind: "funnel", name: "funnel", mat: "acrylic" });
  const chute = channel("chute", [line(V(-26, 160.6, -16), V(-26, 159.6, -6)), arc(-20, -6, 6, 180, 90, 159.6, 158.6), line(V(-20, 158.6, 0), V(-1.2, 157.3, 0))],
    { hw: () => 2.0, wall: () => 2.4, bank: () => 0 });
  parts.push(chute);
  box("chuteBack", V(-26, 162, -16.9), V(2.8, 2.4, 0.3));
  box("catchL", V(-28.95, 162.5, -11.5), V(0.12, 3.6, 5.6), { mat: "acrylic" }); box("catchR", V(-23.05, 162.5, -11.5), V(0.12, 3.6, 5.6), { mat: "acrylic" });
  box("chuteStop", V(3.3, 158.6, 0), V(0.3, 2.4, 2.8));   // (3 units past the chute end: a marble always drops clean, never wedges)
  // a hopper over the slot (two sloped plates) so a marble always drops in clean
  box("hopF", V(0, 156.3, 2.15), V(15.6, 0.15, 1.05), { rot: [rad(-48), 0, 0] });
  box("hopB", V(0, 156.3, -2.15), V(15.6, 0.15, 1.05), { rot: [rad(48), 0, 0] });

  // PLINKO
  const ph = (PL.yTop - PL.yBot) / 2, pc = (PL.yTop + PL.yBot) / 2;
  box("plBack", V(0, pc, -PL.gap - 0.3), V(15.6, ph, 0.3), { mat: "plywood" });
  box("plFront", V(0, pc, PL.gap + 0.3), V(15.6, ph, 0.3), { mat: "acrylic" });
  box("plL", V(PL.x0 - 0.3, pc, 0), V(0.3, ph, PL.gap + 0.6));
  box("plR", V(PL.x1 + 0.3, pc, 0), V(0.3, ph, PL.gap + 0.6));
  plinkoPegs().forEach((p, i) => parts.push({ kind: "peg", name: `peg${i}`, c: p, r: 0.5, hl: PL.gap, mat: "brass" }));
  for (let j = 1; j < PL.slots; j++) { const x = (slotX(j - 1) + slotX(j)) / 2; box(`div${j}`, V(x, PL.yBot + 1.1, 0), V(0.2, 1.1, PL.gap), { mat: "brass" }); }   // (low dividers: well below the last pegs, so nothing wedges between)
  PL.out.forEach((j) => box(`out${j}`, V(slotX(j), 116.6, 1.2), V((PL.x1 - PL.x0) / PL.slots / 2 - 0.25, 0.18, 4.4), { rot: [rad(35), 0, 0], mat: "red" }));
  box("plBackLow", V(0, 117.25, -PL.gap - 0.3), V(15.6, 2.25, 0.3), { mat: "plywood" });
  for (let j = 0; j < PL.slots; j++) if (!PL.out.includes(j)) box(`plFrontLow${j}`, V(slotX(j), 117.25, PL.gap + 0.3), V((PL.x1 - PL.x0) / PL.slots / 2, 2.25, 0.3), { mat: "acrylic" });
  // the OUT tray in front
  box("outTray", V(0, 99.5, 9.5), V(17, 0.3, 5.5), { mat: "wood" });
  box("outTrayF", V(0, 101, 15.2), V(17, 1.8, 0.3)); box("outTrayB", V(0, 101, 3.8), V(17, 1.8, 0.3));
  box("outTrayL", V(-17.2, 101, 9.5), V(0.3, 1.8, 5.7)); box("outTrayR", V(17.2, 101, 9.5), V(0.3, 1.8, 5.7));

  // GUTTER -> HELIX (one channel)
  const helix = channel("helix", [line(V(-16.5, 112.5, 0), V(22, 109, 0)), arc(22, -12, 12, 90, -810, 109, 74)],
    { hw: (s) => (s < 38 ? 2.2 : 2.6), wall: (s) => (s < 38 ? 3.0 : 3.6), bank: (s, L) => (s < 38.6 ? 0 : 0.36 * Math.min(1, (s - 38.6) / 4) * Math.min(1, (L - s) / 6)) });
  parts.push(helix);
  box("gutBack", V(-17.4, 114, 0), V(0.3, 3, 2.8));
  parts.push({ kind: "post", name: "helixPost", c: V(22, 92, -12), r: 2.2, hl: 22, mat: "wood" });

  // the JUMP: a ramp, a kicker, the gap; the landing narrows and turns into the FINAL STRAIGHT
  // (one smooth curve: a steep ramp that bends up into a 14-degree kicker; a kink there would bleed the speed)
  const kp = V(-2, 64, -24), ramp = Math.atan2(10, 24) * 180 / Math.PI;
  const jump = channel("jump", [line(V(22, 74, -24), kp), kicker(kp, -1, 16, -ramp, 14)], { hw: () => 2.6, wall: () => 2.4 });
  parts.push(jump);
  const land = channel("final", [line(V(-22, 58.5, -24), V(-40, 57, -24)), arc(-40, -12, 12, 270, 180, 57, 55.2), line(V(-52, 55.2, -12), V(-52, 48.6, 64)), line(V(-52, 48.6, 64), V(-52, 48.3, 76))],
    { hw: (s) => (s < 8 ? 7.5 : s < 18 ? 7.5 - (3.5 * (s - 8)) / 10 : s < 37 ? 4 : s < 45 ? 4 + (s - 37) / 8 : 5), wall: (s) => (s < 8 ? 4.5 : s < 18 ? 3.6 : s < 40 ? 5.2 : 2.6), bank: () => 0 });
  parts.push(land);
  box("landLip", V(-22.2, 58.2, -24), V(0.3, 1.0, 7.8));   // the landing's near edge: land short and you clip it and drop into the gap
  box("backboard", V(-61, 62, -18), V(0.4, 9, 13), { mat: "acrylic" });   // overshoot and you slam into this
  box("finishStop", V(-52, 50.4, 77.2), V(5.6, 2.6, 0.3));
  // the "missed the jump" bin under the gap
  box("binF", V(-17, 43, -24), V(10, 0.3, 9));
  box("binWF", V(-17, 45, -15), V(10, 2, 0.3)); box("binWB", V(-17, 45, -33), V(10, 2, 0.3)); box("binWL", V(-27, 45, -24), V(0.3, 2, 9)); box("binWR", V(-7, 45, -24), V(0.3, 2, 9));

  // the floor, far below
  box("floor", V(0, -10, 0), V(400, 10, 400), { mat: "concrete" });

  // where things are, for the HUD, the cameras and the race rules
  const finishZ = 60;
  const sections = [
    { id: "start", ch: start }, { id: "leg2", ch: parts.find((p) => p.name === "leg2") }, { id: "leg3", ch: parts.find((p) => p.name === "leg3") },
    { id: "leg4", ch: parts.find((p) => p.name === "leg4") }, { id: "funnel" }, { id: "chute", ch: chute }, { id: "plinko" }, { id: "helix", ch: helix },
    { id: "jump", ch: jump }, { id: "final", ch: land },
  ];
  return { parts, gate, slots, finishZ, sections, start, helix, jump, land, chute };
}

// nearest-point progress along a channel's centreline (0..L), searched near a hint index
export function progressOn(ch, p, hint = -1) {
  const pts = ch.path.pts; let best = 1e9, bi = 0;
  const a = hint < 0 ? 0 : Math.max(0, hint - 40), b = hint < 0 ? pts.length : Math.min(pts.length, hint + 40);
  for (let i = a; i < b; i++) { const d = pts[i].distanceToSquared(p); if (d < best) { best = d; bi = i; } }
  return { i: bi, s: ch.path.s[bi], d: Math.sqrt(best) };
}
