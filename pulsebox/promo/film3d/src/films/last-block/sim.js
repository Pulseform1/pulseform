// LAST BLOCK: both towers floor by floor, built with Sky Stack's own drop rules (sky-stack.js drop()): the sliding block
// lands at prev.x + d; |d| <= 7 is PERFECT (the block keeps its width, sits exactly on the one below, and from the third
// perfect in a row grows 22 px, up to 320); otherwise the overhang is chopped off and the streak resets; no overlap at all
// is a miss. A GROW block adds 90 px, SLOW-MO slows the next six blocks, R - L < 16 is a CLOSE ONE.
export const START_W = 320;
export function build(offsets, sps = {}) {
  const blocks = [{ x: 640, w: START_W, tw: START_W }], ev = [];
  let combo = 0, slow = 0;
  for (let n = 1; n < offsets.length; n++) {
    const d = offsets[n], prev = blocks[n - 1], w = prev.tw, x = prev.x + d, sp = sps[n] || null, slowed = slow > 0; if (slow > 0) slow--;
    const cL = x - w / 2, cR = x + w / 2, pL = prev.x - prev.w / 2, pR = prev.x + prev.w / 2;
    if (Math.abs(d) <= 7) { combo++; const tw = Math.min(START_W, w + (combo >= 3 ? 22 : 0)); blocks.push({ x: prev.x, w: tw, tw, sp, pf: combo, wBefore: w, slowed, d }); ev.push({ n, k: "perfect", combo, wider: tw > w + 1 }); }
    else { const L = Math.max(cL, pL), R = Math.min(cR, pR); if (R - L <= 0) { ev.push({ n, k: "miss", x, w }); break; }
      combo = 0; blocks.push({ x: (L + R) / 2, w: R - L, tw: R - L, sp, slowed, d, cut: cL < L ? { side: -1, L: cL, R: L } : { side: 1, L: R, R: cR }, drop: { x, w } }); ev.push({ n, k: "chop", close: R - L < 16 }); }
    if (sp === "slow") slow = 6;
  }
  return { blocks, ev };
}
// Lance: the Gold skin, nearly every drop perfect; at 50 his block flies straight past (a miss)
const LO = [0]; { const chops = { 7: 14, 16: -12, 23: 18, 34: -15, 41: 11, 47: -9 }; for (let n = 1; n <= 49; n++) LO.push(chops[n] ?? [3, -2, 5, 1, -4, 2, -1, 4, -3][n % 9]); }
export const LANCE = build(LO);
export const LANCE_MISS_D = 300;   // the 50th: overlap none
// Juno: the Candy skin. 1: perfect, 2: way off (chopped), 3-5: perfect x3 (wider), the climb, the wind at 37-39,
// a SLOW-MO block at 44, six slow drops (45-50), 49 a CLOSE ONE, 50 perfect
const JO = [0, 5, -70, 2, -3, 1]; { const mid = { 9: 12, 14: -16, 19: 10, 26: -14, 31: 9 }; for (let n = 6; n <= 36; n++) JO.push(mid[n] ?? [2, -3, 4, -1, 3, -5, 1][n % 7]); }
JO.push(96, -100, 69, -8, 2, -8, 3, 8, -2, 3, -8, 1, 8, -3);   // 37 .. 50
export const JUNO = build(JO, { 44: "slow" });
