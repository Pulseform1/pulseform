// LAST KICK: the kicks, shared by the pictures (shots.js) and the sound (score.js).
import * as THREE from "three";
import { SC, BR } from "../../sets/cupstadium.js";
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// ------------------------------------------------------------------ the kicks (game metres; penalty-shootout.js)
// tx, ty: where it crosses the line; curve: the bow; pw: the swipe's power (speed / 2600); res: what the game calls it;
// dive: where the keeper's tap sends the hands, and when (seconds after the strike)
export const KICKS = {
  k1: { tx: -2.9, ty: 2.0, curve: 0, pw: 0.65, res: "GOAL", dive: { x: -2.4, y: 1.5, at: 0.34 } },                          // Blaze: top corner
  k2: { tx: 2.0, ty: 3.4, curve: 0.2, pw: 1, res: "OVER", dive: { x: -2.6, y: 1.2, at: 0.0 } },                              // Lulu: full speed, way over
  k3: { tx: 2.75, ty: 1.25, curve: -1.4, pw: 0.55, res: "GOAL", dive: { x: -2.8, y: 1.3, at: 0.0 } },                        // Lulu: the curl
  k4: { tx: -2.5, ty: 0.6, curve: 0.3, pw: 0.6, res: "GOAL", dive: { x: 2.7, y: 1.0, at: 0.0 } },                            // Lulu: Blaze early again
  k5: { tx: 2.2, ty: 0.5, curve: 0, pw: 0.6, res: "SAVED", dive: { x: 2.15, y: 0.55, at: 0.12 }, after: { vx: 4.5, vy: 3.2, vz: 7 } },   // Blaze: saved
  k6: { tx: -1.2, ty: 2.36, curve: 0, pw: 1, res: "BAR", dive: { x: -2.0, y: 1.0, at: 0.1 }, after: { vx: 2, vy: 3, vz: 8 } },           // Blaze: the bar
  k7: { tx: 0.12, ty: 1.45, curve: 0, pw: 0.2, res: "GOAL", dive: { x: -3.1, y: 0.8, at: 0.0 } },                            // Lulu: the chip
};
export const mkKick = (k) => {
  const chip = k.pw < 0.3 && k.ty < 2.2, speed = chip ? 11 + k.pw * 6 : 17 + k.pw * 14, T = Math.hypot(11, k.tx) / speed, loft = chip ? 1.6 : Math.max(0, 0.25 - k.pw * 0.2);
  const gAt = (s) => [k.tx * s + k.curve * 4 * s * (1 - s), 0.11 + (k.ty - 0.11) * s + loft * 4 * s * (1 - s), 11 * (1 - s)];
  // the after-flight, stepped like GAME.update / stepBall at 240 Hz
  const [x1, y1] = gAt(1), x98 = gAt(0.98)[0], A = k.after ? { ...k.after } : k.res === "GOAL" ? { vx: (x1 - x98) * 30, vy: -1, vz: -6 } : { vx: (x1 - x98) * 30, vy: 0, vz: -8 };
  const dt = 1 / 240, after = []; let b = { x: x1, y: y1, z: 0 };
  for (let i = 0; i < 240 * 4; i++) { b.x += A.vx * dt; b.y = Math.max(0.11, b.y + A.vy * dt); A.vy -= 9.8 * dt; b.z += A.vz * dt;
    if (k.res === "GOAL" && b.z < -1.6) { b.z = -1.6; A.vz = 0; A.vx *= 0.5; } if (b.y <= 0.11) { A.vy = Math.abs(A.vy) * 0.4; A.vx *= 0.8; A.vz *= 0.8; }
    if (b.z < -9) { b.z = -9; A.vx = A.vz = 0; } after.push([b.x, b.y, b.z]); }
  const g2w = ([x, y, z]) => V(x * SC, (y - 0.11) * SC + BR, z * SC);
  const at = (u) => { if (u <= 0) return { p: g2w([0, 0.11, 11]), s: 0, fly: false }; const s = u / T; if (s <= 1) return { p: g2w(gAt(s)), s, fly: true };
    const i = Math.min(after.length - 1, Math.floor((u - T) / dt)); return { p: g2w(after[i]), s, fly: true, after: true }; };
  return { ...k, chip, speed, T, loft, gAt, at, g2w, fast: speed > 28 };
};
export const K = Object.fromEntries(Object.entries(KICKS).map(([id, k]) => [id, mkKick(k)]));
// the scoreboard as it stands (true = scored): Blaze is Player 1 (kicks first), Lulu Player 2
export const SB = { start: [[], []], k1: [[1], []], k2: [[1], [0]], k3: [[1, 1], [0, 1]], k4: [[1, 1, 1], [0, 1, 1]], k5a: [[1, 1, 1], [0, 1, 1]], k5: [[1, 1, 1, 0], [0, 1, 1]],
  four: [[1, 1, 1, 0, 1], [0, 1, 1, 1, 1]], k6: [[1, 1, 1, 0, 1, 0], [0, 1, 1, 1, 1]], k7a: [[1, 1, 1, 0, 1, 0], [0, 1, 1, 1, 1]], k7: [[1, 1, 1, 0, 1, 0], [0, 1, 1, 1, 1, 1]] };

