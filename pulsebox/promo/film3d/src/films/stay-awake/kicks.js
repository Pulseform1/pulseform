// STAY AWAKE: the Penalty Shootout kicks shown on the laptop (each run is the game's own logic from a seed, the match so far
// and scripted key presses: see penalty.js), and, for each shot, which run is on the screen and how film time maps to game
// time. shots.js draws from it; score.js plays the game's own sounds at the right moments from it.
// The match (Hazel = Player 1, Finn = Player 2; Player 1 kicks first, then they alternate):
//   H1 GOAL (A), F1 GOAL, H2 GOAL (B: the sleigh bells, Finn never dives), F2 GOAL, H3 GOAL, F3 missed, H4 GOAL (C: Finn
//   nodding off), F4 GOAL, H5 SAVED (D: Finn, wide awake, dives), F5 GOAL: 4-4 after five each, so sudden death:
//   H6 OVER (G: the THUMP; she holds Space to a full charge, full power sprays it over), F6 a soft tap: a chip, GOAL: 4-5,
//   PLAYER 2 WINS. (F1, F2, H3, F3, F4 happen off screen; they only show as the scoreboard's ticks and crosses.)
import { shootout } from "./penalty.js";

const lerp = (a, b, k) => a + (b - a) * k;
const T = true, F = false;
export const RUN = {
  // H1. Hazel: Up, Right, Right (aim 1.6, 1.75), holds Space 0.7 s (power 0.70): kick 2.45; Finn: Left x3, Space: dives the
  // wrong way (2.70); GOAL (2.85); then PLAYER 2 SHOOTS (4.45)
  A: shootout({ seed: 1, us: [], them: [], kick: "us", T: 6.5, Kt: 3, keys: [[1.0, "ArrowUp", 1], [1.25, "ArrowRight", 1], [1.45, "ArrowRight", 1], [1.75, "Space", 1], [2.45, "Space", 0], [2.55, "ArrowLeft", 1], [2.6, "ArrowLeft", 1], [2.65, "ArrowLeft", 1], [2.7, "Space", 1]] }),
  // H2. Hazel: Left, Left, Down, Space 0.7 s: kick 2.40; Finn (looking at the window) presses nothing; GOAL (2.82)
  B: shootout({ seed: 1, us: [T], them: [T], kick: "us", T: 5, Kt: 40, keys: [[1.0, "ArrowLeft", 1], [1.2, "ArrowLeft", 1], [1.4, "ArrowDown", 1], [1.7, "Space", 1], [2.4, "Space", 0]] }),
  // H4. Finn asleep in goal; GOAL (2.82)
  C: shootout({ seed: 1, us: [T, T, T], them: [T, T, F], kick: "us", T: 8, Kt: 90, keys: [[1.0, "ArrowRight", 1], [1.2, "ArrowRight", 1], [1.4, "ArrowUp", 1], [1.8, "Space", 1], [2.4, "Space", 0]] }),
  // H5 + F5. Hazel: Left, Left, Up, Space 0.6 s: kick 2.20; Finn: Space (2.27): dives at the aim spot (2.28), slow motion,
  // SAVED (2.77). PLAYER 2 SHOOTS (4.63); Finn: Right, Down, Space 0.5 s: kick 6.00; Hazel: Left x3, Space: dives (6.25); GOAL
  // (6.43): 4-4. Then PLAYER 1 SHOOTS (8.03): sudden death
  D: shootout({ seed: 5, us: [T, T, T, T], them: [T, T, F, T], kick: "us", T: 9, Kt: 150, keys: [[0.9, "ArrowLeft", 1], [1.1, "ArrowLeft", 1], [1.3, "ArrowUp", 1], [1.6, "Space", 1], [2.2, "Space", 0], [2.27, "Space", 1],
    [5.0, "ArrowRight", 1], [5.2, "ArrowDown", 1], [5.5, "Space", 1], [6.0, "Space", 0], [6.1, "ArrowLeft", 1], [6.15, "ArrowLeft", 1], [6.2, "ArrowLeft", 1], [6.25, "Space", 1]] }),
  // H6 + F6, sudden death. Hazel: Up, Up, Right, Right (aim 1.6, 2.2), Space down (2.0)... THUMP (FREEZE)... still holding:
  // a full charge (3.11), lets go (3.6): power 1, OVER (3.95). PLAYER 2 SHOOTS (5.55); Finn taps Space (6.30-6.36): power
  // 0.25, a chip; Hazel: Left, Left, Space: dives (6.55); the chip floats in: GOAL (7.23); PLAYER 2 WINS, 4 - 5 (8.85)
  G: shootout({ seed: 1, us: [T, T, T, T, F], them: [T, T, F, T, T], kick: "us", T: 11.5, Kt: 220, keys: [[1.3, "ArrowUp", 1], [1.5, "ArrowUp", 1], [1.7, "ArrowRight", 1], [1.9, "ArrowRight", 1], [2.0, "Space", 1], [3.6, "Space", 0],
    [6.3, "Space", 1], [6.36, "Space", 0], [6.45, "ArrowLeft", 1], [6.5, "ArrowLeft", 1], [6.55, "Space", 1]] }),
};
export const FREEZE = 2.6;   // the hook: sudden death, Hazel holding Space, the charge bar half full

// For each shot, the segments [a, b) of shot-local time with a run on the screen, each with its keys
// [[film-local t, game t], ...] (linear in between). quiet: the game's sounds play softer before this film time.
export function gameMaps(tl) {
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wa = (sh, id, re, frac = 0.5) => { const l = line(id), w = l && l.words && l.words.find((x) => re.test(x.w)); return w ? w.t - sh.t0 : l ? l.t - sh.t0 + l.edur * frac : sh.dur * frac; };
  const M = {}, seg = (id, f) => { const sh = shot(id); if (sh) M[id] = f(sh, sh.dur, (lid, re, fr) => wa(sh, lid, re, fr)); };
  seg("hook", (sh, D, w) => { const th = w("h2", /^landed/i, 0.6) - 0.05; return [{ run: "G", a: 0, b: D, keys: [[0, 0.75], [th, FREEZE], [D, FREEZE]], hold: th }]; });
  seg("rewind", (sh, D) => [{ run: "G", a: 0, b: D, keys: [[0, FREEZE], [D, 0.2]], quiet: D, mute: true }]);
  seg("mission", (sh, D) => [{ run: "A", a: 0, b: D, keys: [[0, 0.1], [D, 0.1]], mute: true }]);
  seg("hazel", (sh, D) => [{ run: "A", a: 0, b: D, keys: [[0, 0.2], [D, 0.2]], mute: true }]);
  seg("finn", (sh, D) => [{ run: "A", a: 0, b: D, keys: [[0, 0.3], [D, 0.3]], mute: true }]);
  seg("button", (sh, D, w) => { const am = w("s5", /^aim/i, 0.2), ho = w("s5", /^hold/i, 0.4), go = w("s5", /^go/i, 0.7);
    return [{ run: "A", a: 0, b: D, keys: [[0, 0.75], [am, 1.0], [ho, 1.75], [go + 0.05, 2.45], [D, 2.45 + (D - go - 0.05) * 0.6]] }]; });
  seg("shoot", (sh, D, w) => { const gl = w("s6", /^goal/i, 0.05), sw = w("s6", /^swap/i, 0.4) - 0.1;
    return [{ run: "A", a: 0, b: sw, keys: [[0, 2.62], [gl + 0.05, 2.86], [sw, 2.86 + (sw - gl - 0.05)]] }, { run: "A", a: sw, b: D, keys: [[sw, 4.42], [D, 4.42 + (D - sw)]] }]; });
  seg("bells", (sh, D, w) => { const hs = w("s7", /^hazel/i, 0.7), sc = w("s7", /^scored/i, 0.85); return [{ run: "B", a: 0, b: D, keys: [[0, 0.9], [hs, 2.3], [sc, 2.82], [D, 2.82 + (D - sc) * 0.9]], quiet: hs }]; });
  seg("nod", (sh, D) => [{ run: "C", a: 0, b: D, keys: [[0, 0.6], [D, 0.6 + D * 0.95]], quiet: D }]);
  seg("cat", (sh, D) => { const c0 = 0.6 + shot("nod").dur * 0.95; return [{ run: "C", a: 0, b: D, keys: [[0, c0], [D, c0 + D * 0.6]], quiet: D }]; });
  seg("tie", (sh, D, w) => { const sv = w("s11", /^saved/i, 0.35), th = w("s11", /^then/i, 0.55) - 0.1, ff = w("s11", /^four/i, 0.8);
    return [{ run: "D", a: 0, b: th, keys: [[0, Math.max(0.5, 2.72 - sv)], [sv, 2.72], [th, 2.72 + (th - sv) * 0.8]] }, { run: "D", a: th, b: D, keys: [[th, 5.62], [ff, 6.44], [D, 6.44 + (D - ff) * 0.9]] }]; });
  seg("match", (sh, D, w) => { const sd = w("s12", /^sudden/i, 0.35) - 0.15; return [{ run: "G", a: 0, b: D, keys: [[0, 0], [sd, 0], [D, FREEZE - 0.25]] }]; });
  seg("thump", (sh, D) => [{ run: "G", a: 0, b: D, keys: [[0, FREEZE - 0.25], [D, FREEZE + 0.35]], quiet: D }]);
  seg("over", (sh, D, w) => { const wy = w("s14", /^way/i, 0.65) - 0.05, ov = w("s14", /^over/i, 0.85);
    return [{ run: "G", a: 0, b: D, keys: [[0, FREEZE + 0.35], [wy, 3.6], [ov + 0.05, 3.96], [D, 3.96 + (D - ov - 0.05) * 0.8]] }]; });
  seg("steal", (sh, D, w) => { const tp = w("s15", /^tapped/i, 0.75); return [{ run: "G", a: 0, b: D, keys: [[0, 5.35], [tp, 6.3], [D, 6.3 + (D - tp) * 0.4]] }]; });
  seg("win", (sh, D, w) => { const go = w("s16", /^goal/i, 0.6), fw = w("s16", /^finn/i, 0.75) - 0.05, st = M.steal && M.steal[0].keys, g0 = st ? st[st.length - 1][1] : 6.36;
    return [{ run: "G", a: 0, b: fw, keys: [[0, g0], [go, 7.24], [fw, 7.24 + (fw - go)]] }, { run: "G", a: fw, b: D, keys: [[fw, 8.86], [D, 8.86 + (D - fw)]] }]; });
  return M;
}
export const keyAt = (keys, t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]; return t1 > t0 ? lerp(v0, v1, (t - t0) / (t1 - t0)) : v1; } return keys[keys.length - 1][1]; };
// game time -> film-local time inside a segment (the keys rise, so each game moment maps to one film moment; null if held)
export const keyInv = (keys, v) => { for (let i = 1; i < keys.length; i++) { const [t0, v0] = keys[i - 1], [t1, v1] = keys[i]; if (v1 > v0 && v >= v0 && v < v1) return lerp(t0, t1, (v - v0) / (v1 - v0)); } return null; };
