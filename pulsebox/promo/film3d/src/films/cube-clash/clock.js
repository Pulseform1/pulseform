// The match clock: which moment of the recorded match (sim time, seconds) is on screen at each moment of the film.
// Shots play stretches of the match at their own speed (slow motion for the big hits, skipping the quiet bits), so the
// pictures (shots.js) and the sound (score.js) both read the match time from here and always agree.
import { clamp, lerp } from "../../sets/kit.js";

const easeOut = (k) => 1 - (1 - k) * (1 - k);
// a slow-motion moment: playback speed dips to (1 - depth) around fraction `m` of the span (width w), faster either side
function slowAt(m, depth = 0.8, w = 0.16) {
  const N = 400, cum = new Float32Array(N + 1); let a = 0;
  for (let i = 0; i < N; i++) { const k = (i + 0.5) / N; a += 1 - depth * Math.exp(-(((k - m) / w) ** 2)); cum[i + 1] = a; }
  return (k) => { const f = clamp(k) * N, i = Math.min(N - 1, Math.floor(f)); return lerp(cum[i], cum[i + 1], f - i) / a; };
}

export function makeClock(tl) {
  const span = (a, b, f = (k) => k) => (lt, s) => lerp(a, b, f(clamp(lt / s.dur)));
  const M = {
    lineup: span(0.2, 1.3),
    arena: span(1.3, 2.4),
    go: span(2.4, 4.6),
    jumps: span(4.6, 7.0),
    orbit: span(6.9, 8.4, slowAt(0.33, 0.82, 0.18)),
    pocket: span(8.9, 10.05),
    smash: span(10.05, 10.75, slowAt(0.4, 0.6, 0.3)),
    twofer: span(10.75, 12.35),
    neon: span(12.1, 14.6),
    double: span(15.9, 18.2),
    three: span(18.2, 22.25),
    edge: span(22.3, 24.45, slowAt(0.72, 0.72, 0.14)),
    hollow: span(29.9, 31.7),
    duel: span(31.7, 39.05),
    final: span(39.05, 40.95, slowAt(0.22, 0.8, 0.14)),
    win: span(40.95, 44.2, easeOut),
    pick: () => 44.2,
    cta: () => 44.2,
  };
  const shotAt = (t) => tl.shots.find((s) => t >= s.t0 && t < s.t1) || tl.shots[tl.shots.length - 1];
  const st = (t) => { const s = shotAt(t); return (M[s.id] || (() => 0))(t - s.t0, s); };
  const STEP = 1 / 60, n = Math.ceil(tl.duration / STEP) + 2, hud = new Float32Array(n); let mx = 0;
  for (let k = 0; k < n; k++) { mx = Math.max(mx, st(k * STEP)); hud[k] = mx; }
  const hudSt = (t) => hud[clamp(Math.floor(t / STEP), 0, n - 1)];
  const rate = (t) => (st(t + 0.02) - st(t - 0.02)) / 0.04;
  const tWhen = (id, x) => { const s = tl.shots.find((q) => q.id === id); if (!s) return null; for (let lt = 0; lt <= s.dur; lt += 0.005) if (M[id](lt, s) >= x) return s.t0 + lt; return null; };
  return { st, hudSt, rate, tWhen, shotAt, M };
}
