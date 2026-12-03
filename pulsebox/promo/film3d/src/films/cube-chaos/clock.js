// The match clock: which moment of the recorded match (sim time, seconds) is on screen at each moment of the film.
// Shots play stretches of the match at their own speed (slow motion for the big moments, fast-forward through the quiet
// bits, and one rewind after the cold open), so the pictures (shots.js) and the sound (score.js) both read the match
// time from here and always agree.
import { clamp, lerp } from "../../sets/kit.js";

const easeOut = (k) => 1 - (1 - k) * (1 - k), easeIO = (k) => k * k * (3 - 2 * k);
// a slow-motion moment: playback speed dips to (1 - depth) around fraction `m` of the span (width w), faster either side
function slowAt(m, depth = 0.8, w = 0.16) {
  const N = 400, cum = new Float32Array(N + 1); let a = 0;
  for (let i = 0; i < N; i++) { const k = (i + 0.5) / N; a += 1 - depth * Math.exp(-(((k - m) / w) ** 2)); cum[i + 1] = a; }
  return (k) => { const f = clamp(k) * N, i = Math.min(N - 1, Math.floor(f)); return lerp(cum[i], cum[i + 1], f - i) / a; };
}

export const SPANS = {
  coldopen: [28.72, 30.4, slowAt(0.26, 0.72, 0.16)],
  rewind: [30.4, 0.3, easeIO],
  lineup: [0.3, 1.6],
  champ: [1.6, 2.45],
  bar: [2.45, 7.2],
  rain: [9.7, 12.4],
  neon: [15.75, 17.3, slowAt(0.34, 0.7, 0.14)],
  shove: [16.1, 18.15, slowAt(0.1, 0.6, 0.12)],
  floor: [18.2, 20.0],
  edge: [20.9, 22.35, slowAt(0.57, 0.75, 0.13)],
  hole: [22.45, 23.55],
  gap: [23.65, 24.85, slowAt(0.54, 0.7, 0.14)],
  megawarn: [25.2, 28.4],
  mutual: [27.95, 29.1, slowAt(0.2, 0.6, 0.14)],
  mega: [29.0, 30.45, slowAt(0.1, 0.75, 0.1)],
  champout: [30.45, 32.95],
  duel: [32.95, 34.95],
  sudden: [34.95, 35.85],
  final: [35.85, 37.35, slowAt(0.12, 0.8, 0.12)],
  win: [37.35, 40.6, easeOut],
};
export const HOLD = 40.6;

export function makeClock(tl) {
  const span = (a, b, f = (k) => k) => (lt, s) => lerp(a, b, f(clamp(lt / s.dur)));
  const M = Object.fromEntries(Object.entries(SPANS).map(([id, [a, b, f]]) => [id, span(a, b, f)]));
  M.pick = () => HOLD; M.cta = () => HOLD;
  const shotAt = (t) => tl.shots.find((s) => t >= s.t0 && t < s.t1) || tl.shots[tl.shots.length - 1];
  const st = (t) => { const s = shotAt(t); return (M[s.id] || (() => 0))(t - s.t0, s); };
  // the HUD's match time: the real thing during the cold open and the rewind, then never going backwards
  const rw = tl.shots.find((s) => s.id === "rewind"), after = rw ? rw.t1 : 0;
  const STEP = 1 / 60, n = Math.ceil(tl.duration / STEP) + 2, hud = new Float32Array(n); let mx = 0;
  for (let k = 0; k < n; k++) { const t = k * STEP, x = st(t); if (t < after) hud[k] = x; else { mx = Math.max(mx, x); hud[k] = mx; } }
  const hudSt = (t) => hud[clamp(Math.floor(t / STEP), 0, n - 1)];
  const rate = (t) => (st(t + 0.02) - st(t - 0.02)) / 0.04;
  const tWhen = (id, x) => { const s = tl.shots.find((q) => q.id === id); if (!s) return null; const f = M[id], up = f(s.dur, s) >= f(0, s);
    for (let lt = 0; lt <= s.dur; lt += 0.005) { const v = f(lt, s); if (up ? v >= x : v <= x) return s.t0 + lt; } return null; };
  // the film moment at which match time x is first shown (the cold open on its own; otherwise only after the rewind)
  const showAt = (x, cold = false) => { for (const s of tl.shots) { if ((s.id === "coldopen") !== cold || s.id === "rewind" || !SPANS[s.id]) continue; const [a, b] = SPANS[s.id]; if (a <= x && b >= x) return { t: tWhen(s.id, x), s }; } return null; };
  return { st, hudSt, rate, tWhen, shotAt, showAt, M, after };
}
