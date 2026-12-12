// LAST SWIPE: every run in the film, built from game.js (the game's own physics and scoring). Times are game seconds;
// timeL0 is the Frenzy clock at t = 0 (60 s mode). Swipes are aimed by naming the item to pass through at a time.
import { makeRun, peak } from "./game.js";

// a swipe through items: seq [[t, item, dx, dy]], in from `pre` (offset from the first item) and out to `post`
const thru = (seq, pre = [-150, 90], post = [150, -70], lead = 0.09, tail = 0.09) => ({ keys: [[seq[0][0] - lead, { at: seq[0][1], dx: pre[0], dy: pre[1] }], ...seq.map(([t, i, dx = 0, dy = 0]) => [t, { at: i, dx, dy }]), [seq[seq.length - 1][0] + tail, { at: seq[seq.length - 1][1], dx: post[0], dy: post[1] }]] });

export function makeRuns() {
  // ---- the climax (Zara, Oak, Steel): three seconds left, 205 to Hugo's 216. A blue banana, a golden melon right next
  // to a bomb, a lemon and a kiwi. One swipe: the banana (FREEZE), under and round the bomb, up through the gold, over
  // the lemon, down through the kiwi: 4 slices + gold 4 + combo 4 = 12 -> 217.
  const RC = makeRun({ T: 3.8, t0: -2.4, score0: 205, timeL0: 2.95,
    items: [
      peak("bomb", 0.8, 560, 300, 14),                         // 0
      peak("melon", 0.9, 680, 228, -12, { gold: true }),       // 1  the golden melon, right next to the bomb
      peak("freeze", 0.8, 440, 372, 16, { raw: true }),        // 2  the blue banana
      peak("lemon", 1.0, 800, 290, -22),                       // 3
      peak("kiwi", 0.85, 880, 350, -16),                       // 4
      peak("orange", -0.5, 300, 250, -40), peak("plum", -0.2, 990, 230, 30), peak("apple", -1.4, 640, 300, 10),   // the rest of the wave, already falling away
    ],
    swipes: [{ keys: [[0.6, 320, 480], [0.71, { at: 2 }], [0.79, { at: 0, dx: -6, dy: 116 }], [0.86, { at: 0, dx: 100, dy: 62 }], [0.92, { at: 1, dx: 4, dy: 18 }], [1.0, { at: 3, dx: -6, dy: -22 }], [1.06, { at: 3, dx: 26, dy: 24 }], [1.14, { at: 4 }], [1.23, { at: 4, dx: 50, dy: 110 }]] }] });

  // ---- Hugo (Midnight, Rainbow), eight seconds in: three in one swipe (a combo), then a golden orange
  const RH = makeRun({ T: 6.5, t0: -1.5, score0: 28, timeL0: 52.4,
    items: [
      peak("apple", 1.15, 470, 300, 30), peak("orange", 1.2, 620, 262, 10), peak("plum", 1.22, 770, 310, -20),   // 0-2: three in a row
      peak("kiwi", 0.1, 560, 330, -30), peak("lemon", 0.2, 820, 360, -20),                                         // 3-4 (sliced singly first)
      peak("orange", 3.55, 640, 260, -10, { gold: true }),                                                          // 5: the golden orange
      peak("straw", 3.4, 460, 380, 40), peak("peach", 3.7, 860, 370, -40), peak("melon", 2.2, 380, 280, 50), peak("coco", 2.4, 900, 300, -40) ],
    swipes: [thru([[0.12, 3]], [-130, 100], [140, -80]), thru([[0.42, 4]], [120, 110], [-140, -90]), thru([[1.12, 0], [1.2, 1], [1.28, 2]], [-150, 110], [160, -60]),
      thru([[2.32, 8]], [-120, -90], [140, 100]), thru([[2.6, 9]], [130, -100], [-130, 90]), thru([[3.52, 6]], [-120, 110], [100, -100]),
      thru([[3.86, 5]], [-170, 120], [170, -110], 0.1, 0.1), thru([[4.15, 7]], [140, 110], [-140, -90])] });

  // ---- Zara (Oak, Steel), ten seconds in: a lemon, a kiwi, and the bomb that came up right behind them (-10)
  const RZ = makeRun({ T: 4.5, t0: -1.2, score0: 14, timeL0: 51.0,
    items: [ peak("lemon", 1.05, 470, 330, 20), peak("kiwi", 1.1, 600, 300, 10), peak("bomb", 1.45, 735, 280, -10), peak("orange", 0.2, 820, 300, -30), peak("apple", 2.4, 560, 300, 20) ],
    swipes: [thru([[0.22, 3]], [130, 110], [-130, -90]), { keys: [[1.0, 380, 470], [1.09, { at: 0 }], [1.17, { at: 1 }], [1.25, { at: 2, dx: -10, dy: 8 }], [1.33, { at: 2, dx: 120, dy: -40 }]] }] });

  // ---- the three bananas (Zara): blue FREEZE at 0:41, red FRENZY at 0:28, gold DOUBLE POINTS at 0:13
  const RF = makeRun({ T: 4, t0: -1, score0: 52, timeL0: 41.6,
    items: [ peak("freeze", 0.9, 560, 300, 10, { raw: true }), peak("apple", 1.3, 720, 250, -20), peak("straw", 1.4, 440, 280, 20), peak("melon", 1.6, 820, 330, -30) ],
    swipes: [thru([[0.62, 0]], [-120, 120], [130, -90]), thru([[1.7, 2], [1.9, 1]], [-110, 110], [150, -60], 0.1, 0.1)] });
  const RR = makeRun({ T: 6.5, t0: -1, score0: 101, timeL0: 28.6, streamSeed: 7,
    items: [ peak("frenzy", 0.75, 640, 300, -10, { raw: true }), peak("kiwi", 0.7, 480, 360, 10) ],
    swipes: [thru([[0.5, 1], [0.6, 0]], [-110, 110], [150, -80]),
      // then back and forth through the stream (the stream fruit are made inside the run: these swipes just sweep)
      ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => { const t = 1.0 + k * 0.36, y0 = 300 + (k % 3) * 90, dir = k % 2 ? -1 : 1; return { keys: [[t, 640 - dir * 420, y0 + 60], [t + 0.1, 640 - dir * 120, y0 - 20], [t + 0.2, 640 + dir * 160, y0 + 10], [t + 0.3, 640 + dir * 440, y0 - 60]] }; })] });
  const RD = makeRun({ T: 4, t0: -1, score0: 171, timeL0: 13.6,
    items: [ peak("double", 0.8, 520, 290, 10, { raw: true }), peak("orange", 1.5, 470, 300, 30), peak("peach", 1.55, 620, 270, 10), peak("lemon", 1.6, 770, 310, -20) ],
    swipes: [thru([[0.55, 0]], [-120, 120], [140, -90]), thru([[1.45, 1], [1.53, 2], [1.61, 3]], [-150, 110], [160, -60])] });

  // ---- the intro (no HUD, the attract-mode feel): a wave of fruit and a bomb going up untouched
  const RI = makeRun({ T: 5, t0: -1,
    items: [ peak("melon", 1.2, 520, 260, 30), peak("orange", 1.4, 700, 230, -20), peak("straw", 1.6, 420, 320, 40), peak("kiwi", 1.8, 820, 300, -30), peak("bomb", 2.4, 640, 250, 0), peak("peach", 2.7, 500, 290, 30), peak("lemon", 2.9, 780, 280, -30) ],
    swipes: [thru([[1.25, 0], [1.33, 1]], [-150, 110], [150, -60]), thru([[1.78, 2], [1.88, 3]], [-150, -60], [150, 60]), thru([[2.9, 5]], [-120, 100], [120, -90]), thru([[3.1, 6]], [120, 100], [-120, -90])] });

  // ---- Zen mode (Hugo, afterwards): 90 s, no bombs, slow music. One lonely fruit at a time.
  const RZEN = makeRun({ T: 5, t0: -1, score0: 3, timeL0: 84.6,
    items: [ peak("peach", 1.4, 600, 300, 10), peak("plum", 2.6, 700, 320, -10) ],
    swipes: [thru([[1.6, 0]], [-110, 60], [110, -40], 0.12, 0.12), thru([[2.9, 1]], [110, 60], [-110, -40], 0.12, 0.12)] });
  return { RC, RH, RZ, RF, RR, RD, RI, RZEN };
}
