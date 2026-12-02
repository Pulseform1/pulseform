// The race clock: which moment of the recorded race (sim time, seconds) is on screen at each moment of the film.
// Shots play stretches of the race at their own speed (slow motion, a freeze at the photo finish, a replay), so the
// pictures (shots.js) and the sound (score.js) both read the race time from here and always agree.
import { clamp, lerp } from "../../sets/kit.js";

export const FREEZE = 16.6745;   // the photo finish: The Hollow's nose is on the line, Orbit Hop is 2.4 mm behind
const easeOut = (k) => 1 - (1 - k) * (1 - k);

export function makeClock(tl) {
  const wordT = (id, re) => { const l = tl.lines.find((x) => x.id === id); return (l.words.find((w) => re.test(w.w)) || l.words[0]).t; };
  const span = (a, b, f = (k) => k) => (lt, s) => lerp(a, b, f(clamp(lt / s.dur)));
  const M = {
    lineup: () => 0.85,
    tower: () => 0.9,
    go: (lt, s) => { const tO = wordT("r1", /off/i) - s.t0 + 0.08; return lt < tO ? lerp(0.9, 1.0, clamp(lt / tO)) : lerp(1.0, 2.0, clamp((lt - tO) / (s.dur - tO))); },
    zig: span(2.0, 5.0),
    last: span(5.0, 7.45),
    vortex: span(7.45, 8.7),
    spin: span(8.7, 10.15),
    plinko: span(10.15, 10.95),
    out1: span(10.95, 11.3),
    out2: span(11.3, 11.85),
    wall: span(11.22, 11.8),                    // a replay: The Hollow's own trip through plinko
    helix: span(11.85, 14.42),
    jump: span(14.42, 14.92),
    final: span(14.92, 16.42),
    photo: (lt, s) => lerp(16.42, FREEZE, easeOut(clamp(lt / (s.dur * 0.72)))),   // slows into the freeze
    replay: () => FREEZE,
    win: span(16.69, 19.2, easeOut),
    pick: () => 21,
    cta: () => 21,
  };
  const shotAt = (t) => tl.shots.find((s) => t >= s.t0 && t < s.t1) || tl.shots[tl.shots.length - 1];
  const st = (t) => { const s = shotAt(t); return (M[s.id] || (() => 0))(t - s.t0, s); };
  // the scoreboard never runs backwards: it follows the furthest race moment shown so far (a replay doesn't undo an OUT)
  const STEP = 1 / 60, n = Math.ceil(tl.duration / STEP) + 2, hud = new Float32Array(n); let mx = 0;
  for (let k = 0; k < n; k++) { mx = Math.max(mx, st(k * STEP)); hud[k] = mx; }
  const hudSt = (t) => hud[clamp(Math.floor(t / STEP), 0, n - 1)];
  const rate = (t) => (st(t + 0.02) - st(t - 0.02)) / 0.04;
  // the film moment at which a shot reaches race time `x` (first crossing), or null
  const tWhen = (id, x) => { const s = tl.shots.find((q) => q.id === id); if (!s) return null; for (let lt = 0; lt <= s.dur; lt += 0.005) if (M[id](lt, s) >= x) return s.t0 + lt; return null; };
  return { st, hudSt, rate, tWhen, shotAt, M };
}
