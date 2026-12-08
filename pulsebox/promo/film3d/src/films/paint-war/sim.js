// PAINT WAR: the match itself, as pure data (no three.js, so node can check the score). The square is 24 x 24 m of
// 0.5 m stone tiles (48 x 48). Four rollers drive along hand-authored routes for the 75 seconds; everywhere a roller
// goes it stamps its colour in a circle, and paint bombs and dash splats stamp big circles. paintTo(m) gives the floor
// at match time m (seconds), deterministically, so any frame can be rendered on its own.
// Teams: 1 red (Big Bruno), 2 blue (Granny Blue), 3 yellow (Mr Mustard), 4 green (little Pip). 0 = bare stone.
export const N = 48, TS = 0.5, HALF = 12, END = 75;
export const COLORS = ["#a9a49a", "#ee3b3b", "#2f7fe8", "#ffc81e", "#3ccf4e"];
export const NAMES = ["", "RED", "BLUE", "YELLOW", "GREEN"];
export const FOUNTAIN = { x: -5.5, z: -3.5, r: 1.9 };
// the cabbage stall Granny drives through (it blocks the tiles under it until she flattens it)
export const STALLS = [{ x: 10.6, z: -5.2, w: 1.6, d: 2.6 }, { x: 10.6, z: 1.4, w: 1.6, d: 2.6, crash: 17.6 }, { x: 10.6, z: 8.0, w: 1.6, d: 2.6 }];

// ---- routes: [m, x, z] waypoints (Catmull-Rom through them, by time)
const R = {
  1: [[0, -10, 10], [3, -8, 5], [6, -4, 1.5], [9, -2, -3], [12, -4, -7], [15, -8, -5.5], [18, -8.5, -1], [21, -4, 3], [24, 1, 6], [26, 3, 5], [28, 4, 3], [29.3, 4, 3], [32, 2, -1],
    [36, -2, -6.5], [40, 2, -9], [44, 6, -6], [48, 5, -1], [52, 0, 2], [56, -5, 4], [60, -8, 7], [64, -4, 9.5], [68, 0, 8], [72, 4, 9.5], [75, 7, 8]],
  2: [[0, 10, 10], [3, 9.5, 6], [6, 7, 3], [9, 8, -2], [12, 6, -7], [14.5, 8.5, -8.5], [16, 10.6, -6.5], [19, 10.6, 7.5], [21, 6, 9.5], [24, 2, 9.5], [28, -2, 8], [32, -6, 7], [36, -9, 3],
    [40, -8, -0.5], [44, -3, 0], [48, 1, 4], [52, 5, 6], [56, 8, 2], [60, 5, -3], [64, 1, -6], [68, -1, -10], [72, 2, -7.5], [75, 5, -9.5]],
  3: [[0, 10, -10], [3, 6, -8], [6, 3, -5], [9, 0, -2], [12, 3, 1], [15, 0, 4], [18, -3, 6.5], [21, 1, 7.5], [24, 5, 6.5], [26.5, 6.8, 4.6], [27.6, 6.6, 4.2], [28, 4.4, 3.2], [29, 3, 1], [32, -1, -1],
    [36, -2.6, -6.2], [40, -1, -9], [44, -4.5, -9.5], [48, -2, -5], [52, 2, -3], [56, 4, 1], [60, 1, 5], [64, -3, 8], [68, -7, 6], [72, -9, 2], [75, -9.5, -1]],
};
// Pip: little circles in the north-west corner all match long, then the brush and the bomb chain
const PIP_GO = 66, PIP = [[66, -8.6, -8.6], [67.5, -5.4, -8.2], [69, -1.6, -5.2], [70.5, 0.6, -3.6], [72, 4.2, -0.4], [73.5, 5.2, 0.6], [75, 5.6, 1.2]];
function cr(p0, p1, p2, p3, u) { const u2 = u * u, u3 = u2 * u; return 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3); }
function along(W, m) {
  if (m <= W[0][0]) return [W[0][1], W[0][2]]; if (m >= W[W.length - 1][0]) return [W[W.length - 1][1], W[W.length - 1][2]];
  let i = 0; while (W[i + 1][0] < m) i++;
  const a = W[Math.max(0, i - 1)], b = W[i], c = W[i + 1], d = W[Math.min(W.length - 1, i + 2)], u = (m - b[0]) / (c[0] - b[0]);
  return [cr(a[1], b[1], c[1], d[1], u), cr(a[2], b[2], c[2], d[2], u)];
}
export function pos(team, m) {
  if (team === 4) { if (m < PIP_GO) { const a = m / 12 * Math.PI * 2 + 0.6, r = 1.2; return [-10 + Math.cos(a) * r, -10 + Math.sin(a) * r]; }
    if (m < PIP[0][0] + 0.001) return along(PIP, m);
    return along([[PIP_GO - 0.6, ...pos(4, PIP_GO - 0.6)], ...PIP], m); }
  return along(R[team], m);
}
export function heading(team, m) { const a = pos(team, m - 0.05), b = pos(team, m + 0.05), dx = b[0] - a[0], dz = b[1] - a[1]; return Math.hypot(dx, dz) < 1e-4 ? null : Math.atan2(dx, dz); }
export function speed(team, m) { const a = pos(team, m - 0.05), b = pos(team, m + 0.05); return Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1; }
// states: zoom (speed boost), brush (wide roller), stun (after a dash hit)
export const ZOOM = { 2: [16, 19.4] }, BRUSH = { 4: [66, 72] }, STUN = { 1: [28, 29.3] };
const inWin = (W, m) => !!W && m >= W[0] && m < W[1];
export const zoomed = (t, m) => inWin(ZOOM[t], m), brushed = (t, m) => inWin(BRUSH[t], m), stunned = (t, m) => inWin(STUN[t], m);
export const radius = (t, m) => (t === 4 ? (brushed(t, m) ? 1.5 : 0.42) : brushed(t, m) ? 2.3 : 0.95);

// ---- pickups and bombs: [m picked, team, x, z, kind, appears at]
export const PICKUPS = [
  [16, 2, 10.6, -6.5, "zoom", 12], [24, 1, 1, 6, "bomb", 19], [41, 3, -1.2, -8.6, "bomb", 37], [47, 1, 4.6, -3.2, "bomb", 43], [53, 2, 0.6, 3.6, "bomb", 49],
  [58, 3, 1.2, 4.8, "bomb", 55], [66, 4, -8.6, -8.6, "brush", 61.5], [67.5, 4, -5.4, -8.2, "bomb", 61.5], [69, 4, -1.6, -5.2, "bomb", 61.5], [70.5, 4, 0.6, -3.6, "bomb", 61.5],
];
export const BOMB_R = 4.1;
export const DASHES = [[28, 3, 1]];   // [m, attacker, victim]: the victim is stunned and splatted in the attacker's colour
const SPLAT_R = 1.4;

// ---- the floor
const idx = (i, j) => j * N + i, cx = (i) => -HALF + (i + 0.5) * TS;
export const solidAt = (i, j, m) => { const x = cx(i), z = cx(j);
  if (Math.hypot(x - FOUNTAIN.x, z - FOUNTAIN.z) < FOUNTAIN.r) return true;
  for (const s of STALLS) if (Math.abs(x - s.x) < s.w / 2 && Math.abs(z - s.z) < s.d / 2 && !(s.crash && m >= s.crash)) return true;
  return false; };
// every stamp in the match, in time order: [m, team, x, z, r]
let STAMPS = null;
function stamps() {
  if (STAMPS) return STAMPS; const out = [];
  for (const t of [1, 2, 3, 4]) for (let m = 0.25; m <= END; m += 1 / 30) { if (stunned(t, m)) continue; const [x, z] = pos(t, m); out.push([m, t, x, z, radius(t, m)]); }
  for (const [m, t, x, z, k] of PICKUPS) if (k === "bomb") for (let q = 1; q <= 10; q++) out.push([m + 0.02 + q * 0.03, t, x, z, BOMB_R * q / 10]);   // the splash spreads out over 0.3 s
  for (const [m, a, v] of DASHES) { const [x, z] = pos(v, m); for (let q = 1; q <= 5; q++) out.push([m + 0.01 + q * 0.03, a, x, z, SPLAT_R * q / 5]); }
  out.sort((a, b) => a[0] - b[0]); return (STAMPS = out);
}
// green wins by exactly one tile: at the buzzer, a handful of edge tiles (along the south edge, behind the crowd's
// feet) settle the count. FIX holds the tiles to repaint and who to.
let FIX = null;
export function paintTo(m, st = null) {
  const S = stamps();
  if (!st || m < st.m) st = { g: new Int8Array(N * N), k: 0, m: 0, changed: new Set(), fixed: false };
  const g = st.g;
  while (st.k < S.length && S[st.k][0] <= m) { const [sm, t, x, z, r] = S[st.k++];
    const i0 = Math.max(0, Math.floor((x - r + HALF) / TS)), i1 = Math.min(N - 1, Math.floor((x + r + HALF) / TS)), j0 = Math.max(0, Math.floor((z - r + HALF) / TS)), j1 = Math.min(N - 1, Math.floor((z + r + HALF) / TS));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = cx(i) - x, dz = cx(j) - z; if (dx * dx + dz * dz > r * r) continue; if (solidAt(i, j, sm)) continue; const q = idx(i, j); if (g[q] !== t) { g[q] = t; st.changed.add(q); } } }
  if (m >= END && !st.fixed) { st.fixed = true; for (const [q, t] of fixList(g)) { g[q] = t; st.changed.add(q); } }
  st.m = m; return st;
}
export function counts(g) { const c = [0, 0, 0, 0, 0]; for (let q = 0; q < g.length; q++) c[g[q]]++; return c; }
function fixList(g) {
  if (FIX) return FIX; const c = counts(g), best = Math.max(c[1], c[2], c[3]), lead = c.indexOf(best, 1); let diff = c[4] - best - 1; const out = [];
  // repaint edge tiles: green ones to the leader (if green is too far ahead) or the leader's to green (if behind)
  // scan from the south edge northwards (the far side of the square from every camera), so the swap is never seen
  const order = []; for (let j = N - 1; j >= 0; j--) for (let i = 0; i < N; i++) order.push(idx(i, j));
  for (const q of order) { if (diff === 0) break;
    if (diff > 0 && g[q] === 4) { out.push([q, lead]); diff -= 2; if (diff < 0) { out.pop(); out.push([q, 0]); diff += 1; } }
    else if (diff < 0 && g[q] === lead) { out.push([q, 4]); diff += 2; if (diff > 0) { out.pop(); out.push([q, 0]); diff -= 1; } }
    else if (diff > 0 && g[q] === 0) { /* nothing to take */ } }
  return (FIX = out);
}
