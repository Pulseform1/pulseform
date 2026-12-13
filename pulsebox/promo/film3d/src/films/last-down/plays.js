// LAST DOWN: the three plays, choreographed in the game's own field units (pocket-bowl.js: x = yards from your goal line,
// y = yards across, FW = 53.3) from its own formation (presnap: QB at L - 1.5, WRs at L - 0.5 nineteen yards either side,
// the RB at L - 6 and 1.5 to the side, three OL 2.4 apart at L - 0.4; corners at L + 6, the safety at L + 15, the
// linebacker at L + 5 and 3 to the side, two DL at L + 0.6), its run (the back's route to the hole: 2.4 yards up and over
// to the lane, then straight on; the lane is the middle +- 4.6), its speeds (a one-star back: 5.6 + 0.45 = 6.05 yd/s; a
// juke is 1.35x for 0.38 s, 3.2 yards to the side; the planted defender winds up for ~0.22 s and then dives at 10.5 yd/s
// for 0.3 s; a dive at the goal line covers 2.8 yards in 0.34 s) and its clock (it runs at 2.5x during a play).
// Times are seconds from the snap. Each actor: keys [[t, x, y], ...] and events (stance, wind, lunge, down, dive, juke).
export const FW = 53.3, MID = FW / 2;

function form(L, lane) {
  const laneY = MID + lane * 4.6;
  return { L, laneY,
    qb: [L - 1.5, MID], wr1: [L - 0.5, MID - 19], wr2: [L - 0.5, MID + 19], rb: [L - 6, MID + 1.5], ol1: [L - 0.4, MID - 2.4], ol2: [L - 0.4, MID], ol3: [L - 0.4, MID + 2.4],
    cb1: [L + 6, MID - 19], cb2: [L + 6, MID + 19], s: [L + 15, MID], lb: [L + 5, MID + 3], dl1: [L + 0.6, MID - 1.6], dl2: [L + 0.6, MID + 1.6], ref: [L - 7, FW - 2.6] };
}
const hold = (p, t0 = -20) => [[t0, p[0], p[1]], [0, p[0], p[1]]];

// ---- the final play: their 8, fourth and goal, 0:04. RUN, the lane to the right (+1). Tank (the LB) chases, plants at
// 1.62 (the clock hit zero at 1.6), Milo jukes at 1.75 while Tank is committed: Tank dives at nothing. The safety comes up;
// at 2.13 Milo is inside the 3 with a man on him: DIVE, 2.8 yards, over the line at 2.47. TOUCHDOWN.
export function finalPlay() {
  const F = form(92, 1), L = F.L, ly = F.laneY;
  return { ...F, clock0: 4,
    A: {
      qb: { keys: [...hold(F.qb), [0.45, 90.7, 27.6], [1.0, 90.4, 27.8], [4, 90.2, 27.8]], hand: 0.45 },
      milo: { keys: [...hold(F.rb), [0.65, L - 3.6, ly], [1.2, 91.7, ly], [1.62, 94.3, ly], [1.75, 95.1, ly + 0.05], [1.95, 96.6, ly + 0.95], [2.13, 97.9, ly + 1.35], [2.47, 100.7, ly + 1.45], [2.7, 101.3, ly + 1.5], [3.4, 101.5, ly + 1.5]],
        juke: [1.75, 2.13], dive: [2.13, 2.47], land: 2.47, cel: 2.62 },
      ol1: { keys: [...hold(F.ol1), [1.0, 91.9, 24.0], [2.5, 92.4, 23.6], [4, 92.6, 23.4]], stance: true, block: [0, 2.6] },
      ol2: { keys: [...hold(F.ol2), [1.0, 92.0, 26.2], [2.5, 92.5, 25.6], [4, 92.7, 25.4]], stance: true, block: [0, 2.6] },
      ol3: { keys: [...hold(F.ol3), [1.0, 92.1, 28.4], [2.5, 92.8, 27.4], [4, 93.2, 27.4]], stance: true, block: [0, 2.6] },
      dl1: { keys: [...hold(F.dl1), [1.0, 92.4, 24.0], [2.5, 92.7, 23.5], [4, 93.0, 23.3]], stance: true, block: [0, 2.6] },
      dl2: { keys: [...hold(F.dl2), [1.0, 92.6, 27.2], [2.5, 93.1, 26.4], [4, 93.4, 26.4]], stance: true, block: [0, 2.6] },
      tank: { keys: [...hold(F.lb), [0.5, 97, 29.65], [1.2, 96.6, 30.6], [1.62, 96.1, 31.1], [1.75, 95.85, 31.2], [2.0, 94.9, 31.25], [4, 94.8, 31.25]], wind: [1.62, 1.75], lunge: [1.75, 2.0], down: 2.0 },
      s: { keys: [...hold(F.s), [0.6, 106.2, 26.9], [1.3, 103.0, 28.6], [1.9, 100.4, 30.9], [2.13, 99.6, 31.9], [2.45, 98.9, 32.7], [3.2, 98.6, 33.0]], lunge: [2.2, 2.5], down: 2.5 },
      wr1: { keys: [...hold(F.wr1), [0.3, 93.0, 7.65], [2.4, 107.0, 7.65], [4, 108.5, 8.5]] },
      wr2: { keys: [...hold(F.wr2), [0.6, 95.5, 45.65], [2.4, 103.5, 37.0], [4, 106.0, 34.5]] },
      cb1: { keys: [...hold(F.cb1), [0.5, 98.5, 7.65], [2.4, 106.0, 8.3], [4, 107.5, 8.8]] },
      cb2: { keys: [...hold(F.cb2), [0.5, 98.4, 45.0], [2.4, 103.0, 38.0], [4, 105.0, 35.5]] },
      ref: { keys: [...hold(F.ref), [1.0, 86.0, 50.5], [2.4, 92.0, 49.5], [3.4, 96.5, 48.5], [5, 97.5, 48.2]], td: 2.6 },
    } };
}

// ---- the setback, early in the game (their 30 is ahead, the ball on your 30): RUN up the middle. Tank plants at 1.25 and
// Milo jukes at 1.27, far too soon (the game resets the defender: READ IT), Tank winds up again and dives at 1.61: WHAM.
export function earlyPlay() {
  const F = form(30, 0), L = F.L, ly = F.laneY;
  return { ...F, clock0: 152,
    A: {
      qb: { keys: [...hold(F.qb), [0.45, 28.7, 27.4], [1.0, 28.4, 27.6], [4, 28.3, 27.6]], hand: 0.45 },
      milo: { keys: [...hold(F.rb), [0.65, L - 3.6, ly], [1.0, 28.5, ly], [1.27, 30.1, ly], [1.5, 31.9, ly - 0.95], [1.65, 32.9, ly - 1.4], [1.72, 33.2, ly - 1.5], [2.1, 33.6, ly - 1.6], [4, 33.6, ly - 1.6]],
        juke: [1.27, 1.65], down: 1.68 },
      ol1: { keys: [...hold(F.ol1), [1.0, 29.9, 23.6], [2.5, 30.3, 23.2], [4, 30.5, 23.0]], stance: true, block: [0, 2.6] },
      ol2: { keys: [...hold(F.ol2), [1.0, 29.9, 26.0], [2.5, 30.2, 25.2], [4, 30.4, 25.0]], stance: true, block: [0, 2.6] },
      ol3: { keys: [...hold(F.ol3), [1.0, 30.0, 29.4], [2.5, 30.4, 30.2], [4, 30.6, 30.4]], stance: true, block: [0, 2.6] },
      dl1: { keys: [...hold(F.dl1), [1.0, 30.4, 23.6], [2.5, 30.7, 23.0], [4, 30.9, 22.8]], stance: true, block: [0, 2.6] },
      dl2: { keys: [...hold(F.dl2), [1.0, 30.5, 29.6], [2.5, 30.8, 30.4], [4, 31.0, 30.6]], stance: true, block: [0, 2.6] },
      tank: { keys: [...hold(F.lb), [0.5, 35, 29.65], [1.0, 34.3, 28.2], [1.25, 33.7, 27.2], [1.39, 33.6, 26.6], [1.61, 33.9, 25.9], [1.72, 33.7, 25.2], [2.1, 33.9, 25.0], [4, 33.9, 25.0]],
        wind: [1.25, 1.61], read: 1.27, lunge: [1.61, 1.72], down: 1.72 },
      s: { keys: [...hold(F.s), [0.6, 44.5, 26.9], [1.6, 40.0, 26.0], [2.4, 37.5, 25.5], [4, 37, 25.4]] },
      wr1: { keys: [...hold(F.wr1), [0.3, 31.0, 7.65], [2.4, 44.0, 7.65], [4, 50, 8.5]] },
      wr2: { keys: [...hold(F.wr2), [0.6, 33.5, 45.65], [2.4, 41.5, 37.0], [4, 46.0, 34.5]] },
      cb1: { keys: [...hold(F.cb1), [0.5, 36.5, 7.65], [2.4, 43.0, 8.3], [4, 48.5, 8.8]] },
      cb2: { keys: [...hold(F.cb2), [0.5, 36.4, 45.0], [2.4, 41.0, 38.0], [4, 45.0, 35.5]] },
      ref: { keys: [...hold(F.ref), [1.0, 24.0, 50.5], [2.4, 26.0, 49.5], [4, 27.0, 49.0]] },
    } };
}

// ---- the lesson, later: RUN; the safety comes up and plants at 1.95; this time Milo waits, and jukes at 2.12, when the
// man is committed: ANKLE BREAKER (the game slows down for it).
export function anklePlay() {
  const F = form(45, -1), L = F.L, ly = F.laneY;
  return { ...F, clock0: 95,
    A: {
      qb: { keys: [...hold(F.qb), [0.45, 43.7, 26.0], [1.0, 43.4, 25.8], [4, 43.3, 25.8]], hand: 0.45 },
      milo: { keys: [...hold(F.rb), [0.65, L - 3.6, ly], [1.2, 44.7, ly], [1.95, 49.2, ly], [2.12, 50.2, ly - 0.05], [2.32, 51.8, ly - 0.95], [2.5, 53.2, ly - 1.35], [3.2, 57.5, ly - 1.6], [4.5, 65.5, ly - 1.8]], juke: [2.12, 2.5] },
      ol1: { keys: [...hold(F.ol1), [1.0, 44.9, 23.9], [2.5, 45.3, 23.2], [4, 45.5, 23.0]], stance: true, block: [0, 2.6] },
      ol2: { keys: [...hold(F.ol2), [1.0, 44.9, 27.0], [2.5, 45.2, 27.6], [4, 45.4, 27.8]], stance: true, block: [0, 2.6] },
      ol3: { keys: [...hold(F.ol3), [1.0, 45.0, 29.4], [2.5, 45.4, 30.2], [4, 45.6, 30.4]], stance: true, block: [0, 2.6] },
      dl1: { keys: [...hold(F.dl1), [1.0, 45.4, 24.0], [2.5, 45.7, 23.4], [4, 45.9, 23.2]], stance: true, block: [0, 2.6] },
      dl2: { keys: [...hold(F.dl2), [1.0, 45.5, 28.6], [2.5, 45.8, 29.6], [4, 46.0, 29.8]], stance: true, block: [0, 2.6] },
      s: { keys: [...hold(F.s), [0.5, 59.6, 26.0], [1.4, 55.0, 23.4], [1.95, 52.0, 22.3], [2.12, 51.6, 22.1], [2.3, 50.6, 22.0], [3, 50.5, 22.0]], wind: [1.95, 2.12], lunge: [2.12, 2.3], down: 2.3 },
      tank: { keys: [...hold(F.lb), [0.5, 50, 29.65], [1.5, 49.5, 29.0], [2.4, 51.0, 26.5], [3.2, 54.5, 24.5], [4.5, 61.0, 23.6]] },
      wr1: { keys: [...hold(F.wr1), [0.3, 46.0, 7.65], [2.4, 59.0, 7.65], [4.5, 68, 8.5]] },
      wr2: { keys: [...hold(F.wr2), [0.6, 48.5, 45.65], [2.4, 56.5, 37.0], [4.5, 62.0, 34.5]] },
      cb1: { keys: [...hold(F.cb1), [0.5, 51.5, 7.65], [2.4, 58.0, 8.3], [4.5, 66.5, 8.8]] },
      cb2: { keys: [...hold(F.cb2), [0.5, 51.4, 45.0], [2.4, 56.0, 38.0], [4.5, 61.0, 35.5]] },
      ref: { keys: [...hold(F.ref), [1.0, 39.0, 50.5], [2.4, 42.0, 49.5], [4.5, 50.0, 48.5]] },
    } };
}

// a smooth track through the keys (Catmull-Rom tangents, Hermite between keys): position and velocity at time t
export function track(K) {
  return (t) => {
    const n = K.length - 1;
    if (t <= K[0][0]) return { x: K[0][1], y: K[0][2], vx: 0, vy: 0 };
    if (t >= K[n][0]) return { x: K[n][1], y: K[n][2], vx: 0, vy: 0 };
    let i = 0; while (t > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], p = K[i - 1] || a, q = K[i + 2] || b, h = b[0] - a[0], u = (t - a[0]) / h;
    const still = (A, B) => A[1] === B[1] && A[2] === B[2];
    const tan = (P0, P1, j) => (P1[0] === P0[0] ? 0 : (P1[j] - P0[j]) / (P1[0] - P0[0]));
    const out = {};
    for (const [j, k, vk] of [[1, "x", "vx"], [2, "y", "vy"]]) {
      const ma = still(a, b) ? 0 : (p === a ? tan(a, b, j) : tan(p, b, j)), mb = still(a, b) ? 0 : (q === b ? tan(a, b, j) : tan(a, q, j));
      const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
      out[k] = h00 * a[j] + h10 * h * ma + h01 * b[j] + h11 * h * mb;
      const d00 = 6 * u ** 2 - 6 * u, d10 = 3 * u ** 2 - 4 * u + 1, d01 = -6 * u ** 2 + 6 * u, d11 = 3 * u ** 2 - 2 * u;
      out[vk] = (d00 * a[j] + d10 * h * ma + d01 * b[j] + d11 * h * mb) / h;
    }
    return out;
  };
}
