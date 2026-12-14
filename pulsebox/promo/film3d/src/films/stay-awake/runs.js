// STAY AWAKE: the Flop Hoops points shown on the laptop (each one the game's own physics from a seed, a rules mod, a
// starting score and scripted button presses: see hoops.js), and, for each shot, which point is on the screen and how film
// time maps to game time. shots.js draws from it; score.js plays the game's own sounds at the right moments from it.
import { run } from "./hoops.js";

const lerp = (a, b, k) => a + (b - a) * k;
export const RUN = {
  // Classic, 0-0: W (1.55), Up (2.27), ... Hazel's player grabs (4.12), W again (4.18): the throw (4.27), BUCKET (5.20)
  ab: run({ seed: 364333, mod: "normal", score: [0, 0], fresh: true, T: 7.5, presses: [[1.5397, 0, 0.25], [2.2509, 1, 0.25], [2.7956, 0, 0.2], [4.1771, 0, 0.2], [3.6717, 1, 0.2], [4.6466, 0, 0.2]] }),
  // Tiny Players, 1-0, Finn not pressing (he's looking at the window): Hazel grabs (1.95), shoots (2.52), BUCKET (3.28)
  c: run({ seed: 51155, mod: "tiny", score: [1, 0], fresh: true, T: 6, presses: [[1.7180, 0, 0.2], [2.4264, 0, 0.2], [3.3141, 0, 0.2], [3.6270, 0, 0.2]] }),
  beach: run({ seed: 2, mod: "beach", score: [2, 0], fresh: true, T: 4.2, presses: [[1.5, 0, 0.2], [1.75, 1, 0.2], [2.3, 0, 0.2], [2.6, 1, 0.25], [3.1, 0, 0.2], [3.4, 1, 0.2]] }),
  ice: run({ seed: 5, mod: "ice", score: [3, 1], fresh: true, T: 4.2, presses: [[1.45, 0, 0.2], [1.6, 1, 0.2], [2.1, 0, 0.2], [2.4, 1, 0.25], [2.9, 0, 0.2], [3.2, 1, 0.2]] }),
  // Giant Players, 4-1: only Hazel pressing (Finn is nodding off)
  giant: run({ seed: 1, mod: "giant", score: [4, 1], fresh: true, T: 7, presses: [[1.5, 0, 0.2], [2.2, 0, 0.2], [2.9, 0, 0.2], [3.6, 0, 0.2], [4.3, 0, 0.2], [5.0, 0, 0.2], [5.7, 0, 0.2]] }),
  // Super Bouncy, 4-3: Finn grabs (1.87), shoots (2.70), BUCKET: 4-4 (3.43)
  f: run({ seed: 78639, mod: "bouncy", score: [4, 3], fresh: true, T: 6, presses: [[1.6945, 1, 0.2], [1.5340, 0, 0.2], [2.6050, 1, 0.2], [3.1371, 1, 0.2], [3.7429, 1, 0.2], [3.1728, 0, 0.2]] }),
  // Moon Gravity, 4-4: Hazel's player grabs (2.55) and holds it; Finn presses (3.53): his two float over; presses again
  // (4.57): STEAL (4.60), his player grabs (4.85), presses (5.85): the throw (5.93), a long floaty shot, PLAYER 2 WINS (7.70)
  g: run({ seed: 308921, mod: "moon", score: [4, 4], fresh: true, T: 10, presses: [[1.4856, 0, 0.2153], [2.1893, 0, 0.1870], [3.5198, 1, 0.1886], [4.5634, 1, 0.3757], [5.8482, 1, 0.2]] }),
};
export const FREEZE = 4.2;   // the hook: moon gravity, Hazel holding the ball, Finn's two floating over

// For each shot, the segments [a, b) of shot-local time with a game point on the screen, each with its keys
// [[film-local t, game t], ...] (linear in between).
export function gameMaps(tl) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wa = (sh, id, re, frac = 0.5) => { const l = line(id), w = l && l.words.find((x) => re.test(x.w)); return w ? w.t - sh.t0 : sh.dur * frac; };
  const M = {}, seg = (id, f) => { const sh = shot(id); if (sh) M[id] = f(sh, sh.dur, (lid, re, fr) => wa(sh, lid, re, fr)); };
  seg("hook", (sh, D, w) => { const th = w("h2", /^landed/i, 0.6) - 0.05; return [{ run: "g", a: 0, b: D, keys: [[0, FREEZE - th * 0.55], [th, FREEZE], [th + 0.001, FREEZE], [D, FREEZE]], hold: th }]; });
  seg("button", (sh, D, w) => { const wp = w("s5", /^press/i, 0.45), wj = w("s5", /^jump/i, 0.65), ws = w("s5", /^swing/i, 0.85); return [{ run: "ab", a: 0, b: D, keys: [[0, 1.2], [wp, 1.52], [wj, 1.75], [ws, 2.3], [D, 2.3 + (D - ws) * 0.9]] }]; });
  seg("shoot", (sh, D, w) => { const wg = w("s6", /^grab/i, 0.1), wp = w("s6", /^press/i, 0.4), ws = w("s6", /^shoot/i, 0.8);
    return [{ run: "ab", a: 0, b: D, keys: [[0, 3.85], [wg + 0.05, 4.13], [wp + 0.1, 4.2], [ws, 5.05], [ws + 0.3, 5.22], [D, 5.22 + (D - ws - 0.3) * 0.8]] }]; });
  seg("bells", (sh, D, w) => { const hs = w("s7", /^hazel/i, 0.7), sc = w("s7", /^scored/i, 0.85); return [{ run: "c", a: 0, b: D, keys: [[0, 1.0], [hs, 2.45], [sc, 3.28], [D, 3.28 + (D - sc) * 0.9]], quiet: hs }]; });
  seg("rules", (sh, D, w) => { const wb = w("s8", /^beach/i, 0.55) - 0.25, wi = w("s8", /^ice/i, 0.8) - 0.25;
    return [{ run: "c", a: 0, b: wb, keys: [[0, 3.28], [wb, 3.28 + wb * 0.8]] }, { run: "beach", a: wb, b: wi, keys: [[wb, 0.15], [wi, 0.15 + (wi - wb) * 1.05]] }, { run: "ice", a: wi, b: D, keys: [[wi, 0.15], [D, 0.15 + (D - wi)]] }]; });
  seg("nod", (sh, D) => [{ run: "giant", a: 0, b: D, keys: [[0, 1.0], [D, 1.0 + D * 0.9]], quiet: D }]);
  seg("cat", (sh, D) => [{ run: "giant", a: 0, b: D, keys: [[0, 5.0], [D, 5.0 + D * 0.5]], quiet: D }]);
  seg("tie", (sh, D, w) => { const ti = w("s11", /^tied/i, 0.45), ff = w("s11", /^four/i, 0.75); return [{ run: "f", a: 0, b: D, keys: [[0, 1.5], [ti, 2.62], [ff, 3.43], [D, 3.43 + (D - ff) * 0.9]] }]; });
  seg("match", (sh, D, w) => { const mg = w("s12", /^moon/i, 0.35) - 0.15, hb = w("s12", /^ball/i, 0.9); return [{ run: "g", a: 0, b: D, keys: [[0, 0.1], [mg, 0.35], [hb, 2.6], [D, FREEZE - 0.55]] }]; });
  seg("thump", (sh, D) => [{ run: "g", a: 0, b: D, keys: [[0, FREEZE - 0.55], [0.5, FREEZE - 0.1], [D, FREEZE - 0.05]] }]);
  seg("steal", (sh, D, w) => { const pu = w("s14", /^pressed/i, 0.75); return [{ run: "g", a: 0, b: D, keys: [[0, FREEZE - 0.05], [pu + 0.05, 4.555], [D, 4.575]] }]; });
  seg("moon", (sh, D, w) => { const ws = w("s15", /^steal/i, 0.1), wl = w("s15", /^long/i, 0.4); return [{ run: "g", a: 0, b: D, keys: [[0, 4.576], [ws + 0.12, 4.63], [wl, 5.9], [D, 5.9 + (D - wl) * 0.55]] }]; });
  seg("win", (sh, D, w) => { const bu = w("s16", /^bucket/i, 0.1); return [{ run: "g", a: 0, b: D, keys: [[0, 7.15], [bu + 0.15, 7.7], [D, 7.7 + (D - bu - 0.15) * 0.8]] }]; });
  return M;
}
export const keyAt = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]; return t1 > t0 ? lerp(v0, v1, (t - t0) / (t1 - t0)) : v1; } return keys[keys.length - 1][1]; };
// game time -> film-local time inside a segment (the keys rise, so each game moment maps to one film moment; null if held)
export const keyInv = (keys, v) => { for (let i = 1; i < keys.length; i++) { const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]; if (v1 > v0 && v >= v0 && v < v1) return lerp(t0, t1, (v - v0) / (v1 - v0)); } return null; };
