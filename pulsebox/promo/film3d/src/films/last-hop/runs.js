// LAST HOP: every stretch of play in the film, run with the game's rules (sim.js). Starting angles and tap times are
// the film's choices; whether a hop gets through, where a star is picked up and where a ball breaks is the game's.
// Bruno plays the Neon skin (its palette), Mila the free Classic one. Times are game seconds from each run's start.
import { play, obstacle, yOf, PAL } from "./sim.js";

const R = 116;   // every ring's radius (the game picks 112-128 less a little as you climb: 116 fits every height used)
const ring = (n, r0, dir = 1) => obstacle(n, "ring", r0, { R, dir });

// Bruno launches off the pad (green, the Neon skin's first colour) and hops up through the first ring
export const INTRO = play({ obs: [ring(1, 4.39)], ball: { y: 560, vy: 0, c: 0 }, cam: 0, taps: [0.55, 0.85, 1.15, 1.45, 1.75, 2.05, 2.62, 3.3], T: 4 });
// ring 2: Bruno is red; he hovers under it while the other colours go by, then hops in on the red
export const SPIN = play({ obs: [ring(2, 1.57)], ball: { y: yOf(2) + 215, vy: -300, c: 1 }, cam: yOf(2) + 215 - 456, taps: [0.4833, 1.1833, 1.9, 2.4667, 2.5167, 3.0167, 3.6333], T: 4, passed: 1, stars: 1 });
// the orb above ring 4 turns him from red to yellow
export const ORB = play({ obs: [ring(4, 0.3), ring(5, 5.625)], orbs: [{ y: yOf(4) - 225, to: 3 }], ball: { y: yOf(4) - 160, vy: -200, c: 1 }, cam: yOf(4) - 160 - 396, taps: [0.3, 0.98, 1.7], T: 2.35, passed: 3, stars: 4 });
// inside ring 10 (cyan): the star in the middle, then out through the top: ten obstacles, a new zone
export const ZONE = play({ obs: [ring(10, 2.6)], ball: { y: yOf(10) + 60, vy: -480, c: 2 }, cam: yOf(10) + 60 - 396, taps: [0.6167, 1.3167, 2.0167, 2.45, 2.62, 2.95, 3.3], T: 3.6, passed: 9, stars: 9 });
// ring 31: Bruno (green, thirty stars) doesn't wait: straight into the red
export const BCRASH = play({ obs: [ring(31, 6.14)], ball: { y: yOf(31) + 260, vy: -300, c: 0 }, cam: yOf(31) + 260 - 396, taps: [0.35, 1.05, 1.7667, 2.1333, 2.15], T: 4, passed: 30, stars: 30 });

// Mila's run: off the pad; out the top of ring 10 (Aurora), ring 20 (Deep Sea); over the bar at 30 (Synth Sunset)
export const M0 = play({ obs: [ring(1, 0.6)], ball: { y: 560, vy: 0, c: 0 }, cam: 0, taps: [0.18, 0.5], T: 1.2 });
export const M10 = play({ obs: [ring(10, 0.15)], ball: { y: yOf(10) + 20, vy: -540, c: 2 }, cam: yOf(10) + 20 - 396, taps: [0.25, 0.62, 1.0], T: 1.4, passed: 9, stars: 9 });
export const M20 = play({ obs: [ring(20, 4.72)], ball: { y: yOf(20) + 20, vy: -540, c: 3 }, cam: yOf(20) + 20 - 396, taps: [0.25, 0.62, 1.0], T: 1.4, passed: 19, stars: 19 });
export const M30 = play({ obs: [obstacle(30, "bar", 1056)], ball: { y: yOf(30) + 75, vy: -540, c: 2 }, cam: yOf(30) + 75 - 396, taps: [0.1333, 0.6167, 1.3333], T: 1.4, passed: 29, stars: 29 });

// the climax, ring 31 (Synth Sunset): just over the bar, the orb turns her pink; she hovers; she waits too long and
// drops almost out of the bottom; climbs back; the last sliver of pink; in; the star (31); then she forgets to tap
const y30 = yOf(30);
const climaxObs = () => [obstacle(30, "bar", 1056), ring(31, 0.415)];
export const CLIMAX = play({ obs: climaxObs(), orbs: [{ y: y30 - 225, to: 1 }], ball: { y: y30 - 40, vy: -420, c: 2 }, cam: y30 - 436, passed: 29, stars: 29,
  taps: [0.25, 0.55, 1.2333, 1.9333, 2.8167, 3.2, 3.8, 4.5, 4.67, 5.0], T: 7 });
export const CL = { hop: 4.683, inBand: [4.767, 4.9], pinkGone: 4.934 };   // the decisive hop, its frames in the bottom band, when the pink leaves
export const PALS = PAL;
