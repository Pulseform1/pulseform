// FINAL LAP: the race on Sunset Loop, choreographed on the game's own track (turbo-laps.js: the same control points,
// Catmull-Rom spline, 640 even samples, curvature and boost-pad rule). Every kart follows the reference pace a bot
// drives (target speed max(210, 560 - bend * 430), turbo-laps.js botInput) and is some seconds behind it: its lag. The
// lag grows while it is bogged down (a too-early start stalls it 0.8 s) or off the asphalt (half speed), shrinks while it
// boosts (most on a straight, where the boosted top speed 820 against 560 counts; little in a slow corner) (rocket start 1.1 s, boost pad 1.1 s, drift turbos 0.7 / 1.1 / 1.6 s after 0.8 / 1.6 / 2.6 s of drift, slipstream
// 0.9 s), plus a small hand-set pace per kart. Pads are hit automatically when a kart crosses one within 60 of the middle.
// Game units throughout (1 unit = SC metres in the 3D world); times are race seconds from GO.
export const N = 640, HW = 120, LAPS = 3;
export const PTS = [[400, 900], [500, 420], [1000, 260], [1600, 300], [2100, 500], [2250, 1000], [2000, 1450], [1400, 1520], [1000, 1250], [700, 1520], [380, 1350]];

export function buildTrack(P = PTS) {
  const cx = [], cy = [];
  const cr = (p0, p1, p2, p3, t) => 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  const raw = [];
  for (let i = 0; i < P.length; i++) { const a = P[(i - 1 + P.length) % P.length], b = P[i], c = P[(i + 1) % P.length], d = P[(i + 2) % P.length]; for (let s = 0; s < 40; s++) { const t = s / 40; raw.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t)]); } }
  const len = [0]; for (let i = 1; i <= raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i % raw.length][0] - raw[i - 1][0], raw[i % raw.length][1] - raw[i - 1][1]));
  const total = len[len.length - 1]; let j = 0;
  for (let i = 0; i < N; i++) { const d = i / N * total; while (len[j + 1] < d) j++; const f = (d - len[j]) / (len[j + 1] - len[j] || 1), a = raw[j], b = raw[(j + 1) % raw.length]; cx.push(a[0] + (b[0] - a[0]) * f); cy.push(a[1] + (b[1] - a[1]) * f); }
  const tx = [], ty = []; for (let i = 0; i < N; i++) { const dx = cx[(i + 1) % N] - cx[(i - 1 + N) % N], dy = cy[(i + 1) % N] - cy[(i - 1 + N) % N], l = Math.hypot(dx, dy); tx.push(dx / l); ty.push(dy / l); }
  const curv = cx.map((_, i) => { const a = Math.atan2(ty[i], tx[i]), b = Math.atan2(ty[(i + 18) % N], tx[(i + 18) % N]); return Math.abs(((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI); });
  const pads = []; for (let i = 40; i < N; i += 30) if (curv[i] < 0.12 && curv[(i - 20 + N) % N] < 0.12 && !pads.some((p) => Math.abs(p - i) < 120)) pads.push(i);
  // unwrapped heading per sample (for smooth interpolation) and the signed turn rate (+ = turning right, as the driver sees it)
  const ang = []; for (let i = 0; i < N; i++) { let a = Math.atan2(ty[i], tx[i]); if (i) { while (a - ang[i - 1] > Math.PI) a -= Math.PI * 2; while (a - ang[i - 1] < -Math.PI) a += Math.PI * 2; } ang.push(a); }
  const step = total / N, wrapA = ang[N - 1] + (((Math.atan2(ty[0], tx[0]) - ang[N - 1] + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  const turn = cx.map((_, i) => { const a = Math.atan2(ty[i], tx[i]), b = Math.atan2(ty[(i + 10) % N], tx[(i + 10) % N]); return (((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / (10 * step); });
  const minX = Math.min(...cx) - 400, minY = Math.min(...cy) - 400, maxX = Math.max(...cx) + 400, maxY = Math.max(...cy) + 400;
  // a point on the track at distance s (any lap) and lateral offset lat (+ = the driver's right)
  const at = (s, lat = 0) => { const f = (((s / step) % N) + N) % N, i = Math.floor(f), u = f - i, k = (i + 1) % N;
    let a0 = ang[i], a1 = k ? ang[k] : wrapA + 0; if (!k) a1 = wrapA; const a = a0 + (a1 - a0) * u;
    const x = cx[i] + (cx[k] - cx[i]) * u, y = cy[i] + (cy[k] - cy[i]) * u, nx = -Math.sin(a), ny = Math.cos(a);
    return { x: x + nx * lat, y: y + ny * lat, a, i: f, curv: curv[i] + (curv[k] - curv[i]) * u, turn: turn[i] + (turn[k] - turn[i]) * u }; };
  return { cx, cy, tx, ty, curv, turn, pads, total, step, ang, at, minX, minY, maxX, maxY };
}

// the game's scenery: the same seeded scatter of trees and rocks (makeDecor, track 0)
export function makeDecor(tr) {
  const decor = []; const R = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(0 * 99 + 7);
  for (let n = 0; n < 420 && decor.length < 170; n++) {
    const x = tr.minX + R() * (tr.maxX - tr.minX), y = tr.minY + R() * (tr.maxY - tr.minY);
    let md = 1e9; for (let i = 0; i < N; i += 4) md = Math.min(md, Math.hypot(tr.cx[i] - x, tr.cy[i] - y));
    if (md < HW + 90) continue;
    decor.push({ x, y, k: R() < 0.85 ? "tree" : "rock", s: 0.7 + R() * 0.6, md });
  }
  return decor;
}

// ------------------------------------------------------------------ the reference pace (a bot's target speed, from a standing start)
export function makePace(tr) {
  const tgt = (s) => { const i = Math.floor((((s / tr.step) % N) + N) % N); const bend = Math.max(tr.curv[(i + 8) % N], tr.curv[(i + 16) % N], tr.curv[(i + 26) % N]); return Math.max(210, 560 - bend * 430); };
  const dt = 1 / 240, T = [0], S = [0], Vv = [0]; let v = 0, s = 0;
  for (let k = 1; k < 240 * 70; k++) { const g = tgt(s); v = v < g ? Math.min(g, v + 560 * dt) : Math.max(g, v - 900 * dt); s += v * dt; T.push(k * dt); S.push(s); Vv.push(v); }
  const sRef = (t) => { if (t <= 0) return 0; const f = t / dt, i = Math.min(S.length - 2, Math.floor(f)), u = f - i; return S[i] + (S[i + 1] - S[i]) * u; };
  const vRef = (t) => { if (t <= 0) return 0; const f = t / dt, i = Math.min(Vv.length - 2, Math.floor(f)); return Vv[i]; };
  const tAt = (s) => { let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] < s) lo = m; else hi = m; } return T[lo] + (s - S[lo]) / Math.max(1e-6, S[hi] - S[lo]) * dt; };
  return { sRef, vRef, tAt };
}

// ------------------------------------------------------------------ the cast and the race
// slot: grid position (the game: pairs of two, 9 samples apart, 42 either side of the middle)
export const KARTS = [
  { id: "duke", name: "DUKE", col: "#e8b923", skin: "gold" },
  { id: "rocco", name: "ROCCO", col: "#3e7cff", skin: "flames" },
  { id: "zip", name: "ZIP", col: "#2fd06a", skin: "stripes" },
  { id: "bo", name: "BO", col: "#a05aff", skin: "spoiler" },
  { id: "lux", name: "LUX", col: "#2ac8c8", skin: "glow" },
  { id: "kiki", name: "KIKI", col: "#ff4d6d", skin: "none" },
];
export const K = Object.fromEntries(KARTS.map((k, i) => [k.id, i]));
const SM = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;
// piecewise curve through [t, v] keys, eased between keys
const keys = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, SM(t0, t1, t)); } return ks[ks.length - 1][1]; };
const lin = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } return ks[ks.length - 1][1]; };

export function makeRace(PLAN) {
  const tr = buildTrack(), pace = makePace(tr), L = tr.total;
  const padS = tr.pads.map((p) => p * tr.step);
  const out = KARTS.map((kk, i) => {
    const P = PLAN[kk.id], g = -(8 + Math.floor(i / 2) * 9) * tr.step, side = i % 2 ? 1 : -1;
    const base = lin(P.pace || [[0, 0], [60, 0]]), latF = keys(P.lat || [[0, side * 42]]);
    const drifts = (P.drifts || []).map(([t0, t1, dir]) => ({ t0, t1, dir: dir ?? 0, lv: t1 - t0 > 2.6 ? 3 : t1 - t0 > 1.6 ? 2 : t1 - t0 > 0.8 ? 1 : 0 }));
    const boosts = []; if (P.rocket) boosts.push({ t0: 0, t1: 1.1, kind: "rocket" });
    drifts.forEach((d) => d.lv && boosts.push({ t0: d.t1, t1: d.t1 + [0, 0.7, 1.1, 1.6][d.lv], kind: "turbo", lv: d.lv }));
    (P.slip || []).forEach((t) => boosts.push({ t0: t, t1: t + 0.9, kind: "slip" }));
    const stall = P.stall || null, grass = P.grass || [];
    // forward sim of the lag
    const dt = 1 / 120, n = Math.round(62 / dt), Ls = new Float32Array(n + 1), Ss = new Float32Array(n + 1), Bs = new Float32Array(n + 1);
    let lag = 0, prevS = g, bT = 0, fin = 0; const pads = [];
    const boostAt = (t) => boosts.some((b) => t >= b.t0 && t < b.t1) || pads.some((p) => t >= p && t < p + 1.1);
    for (let k = 0; k <= n; k++) {
      const t = k * dt;
      if (k) { let r = (base(t) - base(t - dt)) / dt;
        if (stall && t > stall[0] && t <= stall[1]) r = 1;
        else { if (boostAt(t) && !fin) { const vq = Math.min(1, pace.vRef(t - lag) / 560); r -= Math.max(0.15, 0.62 * vq * vq); } if (grass.some(([a, b]) => t > a && t < b)) r += 0.5; }
        if (fin) r = Math.max(r, 0.35);   // over the line: easing off (the game brakes a finished car a little)
        lag += r * dt; lag = Math.min(lag, t); }
      const s = t <= 0 ? g : g + pace.sRef(t - lag);
      // pads: crossing one within 60 of the middle
      for (const ps of padS) for (let lp = 0; lp < 4; lp++) { const q = ps + lp * L; if (prevS < q && s >= q && Math.abs(latF(t)) < 60 && !fin && !pads.some((p) => t - p < 1.2)) pads.push(t); }
      if (!fin && s >= LAPS * L) fin = t - (s - LAPS * L) / Math.max(1, (s - prevS) / dt);
      prevS = s; Ls[k] = lag; Ss[k] = s; Bs[k] = boostAt(t) ? 1 : 0;
    }
    const sample = (A, t) => { const f = Math.max(0, Math.min(n - 1e-3, t / dt)), i = Math.floor(f), u = f - i; return A[i] + (A[i + 1] - A[i]) * u; };
    return { ...kk, i, g, side, P, drifts, boosts, pads, stall, grass, latF, fin, sAt: (t) => (t <= 0 ? g : sample(Ss, t)), lagAt: (t) => sample(Ls, Math.max(0, t)) };
  });
  // a kart's full state at race time t
  const state = (k, t) => {
    const c = out[k], s = c.sAt(t), lat = c.latF(t), p = tr.at(s, lat);
    const ds = (c.sAt(t + 0.05) - c.sAt(t - 0.05)) / 0.1, dl = (c.latF(t + 0.05) - c.latF(t - 0.05)) / 0.1;
    let a = p.a + (ds > 5 ? Math.atan2(dl, ds) : 0);
    // drifting: the nose swings into the corner (the back steps out), rising in, falling out
    let drift = 0, dk = 0, dd = null; for (const d of c.drifts) if (t > d.t0 - 0.25 && t < d.t1 + 0.35) { dd = d; dk = SM(d.t0 - 0.25, d.t0 + 0.2, t) * (1 - SM(d.t1 - 0.05, d.t1 + 0.35, t)); }
    if (dd) { const dir = dd.dir || Math.sign(tr.at(c.sAt((dd.t0 + dd.t1) / 2)).turn) || 1; a += dir * 0.5 * dk; drift = t >= dd.t0 && t <= dd.t1 ? t - dd.t0 : 0; }
    const boost = c.boosts.find((b) => t >= b.t0 && t < b.t1) || (c.pads.some((q) => t >= q && t < q + 1.1) ? { kind: "pad" } : null);
    const onGrass = Math.abs(lat) > HW, stalled = c.stall && t > c.stall[0] && t <= c.stall[1];
    const lap = Math.max(0, Math.floor(s / L)), fin = c.fin && t >= c.fin;
    return { s, lat, x: p.x, y: p.y, a, sp: ds, drift, dk, tier: drift > 2.6 ? 3 : drift > 1.6 ? 2 : drift > 0.8 ? 1 : 0, boost, onGrass, stalled, lap, fin, dd };
  };
  const order = (t) => out.map((c, k) => [k, c.fin && t >= c.fin ? 1e9 - c.fin : c.sAt(t)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  return { tr, pace, karts: out, state, order, L };
}
export const tierCol = (d) => (d > 2.6 ? ["#d18cff", "#ffffff", "#a64dff"] : d > 1.6 ? ["#ff9f43", "#ffd23f", "#ffffff"] : ["#3ec5ff", "#bff0ff", "#ffffff"]);
