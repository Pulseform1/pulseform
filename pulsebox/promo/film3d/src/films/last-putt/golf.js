// LAST PUTT: Tiny Tee's own course and ball physics (pulsebox/src/games/tiny-tee.js), so every putt in the film rolls the
// way it would in the game. HOLES is the game's table copied as is; step() is the game's step() (slopes push, the
// surface slows, the cup pulls a slow ball in and a fast one lips out, walls and blocks bounce at 0.72, sliding gates,
// the spinner, bumpers that kick back at 2.15x plus 80, portals, water). putt() runs one stroke from a spot at a game
// clock time and records the ball every 1/300 s, with its events (bumper, spinner, portal, lip, splash, sunk, stop).
// Game units throughout (the course is 1280 x 720); the set maps them to metres.
export const BR = 11, CUP = 15;
export const HOLES = [
  { name: 'Straight Start', par: 2, tee: [290, 370], cup: [990, 370], polys: [[[200, 270], [1080, 270], [1080, 470], [200, 470]]], path: [] },
  { name: 'The Dogleg', par: 3, tee: [250, 585], cup: [985, 235], polys: [[[160, 510], [860, 510], [860, 150], [1110, 150], [1110, 660], [160, 660]]], path: [[985, 585]] },
  { name: 'Bumper Alley', par: 3, tee: [260, 370], cup: [1020, 370], polys: [[[180, 200], [1100, 200], [1100, 540], [180, 540]]],
    bumpers: [[520, 300, 26], [520, 440, 26], [700, 370, 30], [880, 290, 26], [880, 450, 26]], path: [[610, 370], [790, 370]] },
  { name: 'Sand Trap', par: 3, tee: [250, 265], cup: [1030, 265], polys: [[[160, 180], [1120, 180], [1120, 600], [160, 600]]],
    blocks: [[600, 180, 44, 270]], sand: [[700, 440, 220, 160], [920, 180, 90, 120]], path: [[560, 520], [760, 380]] },
  { name: 'The Spinner', par: 2, tee: [240, 370], cup: [1040, 370], polys: [[[160, 295], [1120, 295], [1120, 445], [160, 445]]], spinners: [[640, 370, 64, 1.6]], path: [] },
  { name: 'The Hill', par: 3, tee: [260, 245], cup: [1010, 245], polys: [[[180, 160], [1100, 160], [1100, 580], [180, 580]]],
    slopes: [[450, 160, 380, 420, 0, 300]], path: [[420, 230]] },
  { name: 'Bridge Over Water', par: 3, tee: [250, 370], cup: [1020, 370], polys: [[[160, 160], [1120, 160], [1120, 580], [160, 580]]],
    water: [[380, 160, 520, 150], [380, 430, 520, 150]], bumpers: [[640, 370, 22]], path: [[560, 335]] },
  { name: 'Zigzag', par: 4, tee: [260, 250], cup: [1010, 500], polys: [[[160, 160], [1120, 160], [1120, 600], [160, 600]]],
    blocks: [[470, 160, 26, 310], [790, 290, 26, 310]], path: [[400, 540], [640, 530], [660, 220], [900, 230]] },
  { name: 'Ice Rink', par: 3, tee: [250, 370], cup: [1010, 370], polys: [[[180, 180], [1100, 180], [1100, 560], [180, 560]]],
    ice: [[360, 180, 540, 380]], bumpers: [[935, 290, 22], [935, 450, 22]], path: [] },
  { name: 'Portal Jump', par: 2, tee: [250, 370], cup: [1030, 370], polys: [[[160, 200], [560, 200], [560, 540], [160, 540]], [[720, 200], [1120, 200], [1120, 540], [720, 540]]],
    portals: [[470, 370, 800, 370]], path: [] },
  { name: 'Sliding Gates', par: 3, tee: [240, 370], cup: [1040, 370], polys: [[[160, 245], [1120, 245], [1120, 495], [160, 495]]],
    movers: [[460, 245, 36, 130, 0, 120, 1.3, 0], [640, 245, 36, 130, 0, 120, 1.3, 2.1], [820, 245, 36, 130, 0, 120, 1.3, 4.2]], path: [] },
  { name: 'Grand Finale', par: 4, tee: [230, 520], cup: [1045, 380], polys: [[[160, 150], [1120, 150], [1120, 620], [160, 620]]],
    water: [[480, 150, 260, 190]], sand: [[480, 470, 260, 150]], slopes: [[160, 150, 300, 200, 220, 0]], bumpers: [[610, 405, 30]], spinners: [[900, 380, 70, -2]],
    blocks: [[1000, 150, 26, 150], [1000, 470, 26, 150]], path: [[410, 405], [790, 405]] },
];
const SURF = { grass: [140, 1.0], sand: [520, 4.2], ice: [26, .16] };
export const rectSegs = (x, y, w, h) => [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]];
export const inR = (r, x, y) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];
export function moverRect(m, t) { const k = (Math.sin(t * m[6] + m[7]) + 1) / 2; return [m[0] + m[4] * k, m[1] + m[5] * k, m[2], m[3]]; }
function moverVel(m, t) { const c = Math.cos(t * m[6] + m[7]) * m[6] / 2; return [m[4] * c, m[5] * c]; }
export function spinSeg(s, t) { const a = t * s[3], c = Math.cos(a) * s[2], d = Math.sin(a) * s[2]; return [s[0] - c, s[1] - d, s[0] + c, s[1] + d]; }
export const v0 = (power) => 120 + power * 1180;   // shoot(): the speed a putt leaves at

// one stroke on hole hi from (x, y) at game clock t0, aim a (radians), power p (0..1)
export function putt(hi, x, y, a, p, t0 = 0, o = {}) {
  const H0 = HOLES[hi], segs = [], ev = [], S = [];
  for (const q of H0.polys) for (let k = 0; k < q.length; k++) { const A = q[k], B = q[(k + 1) % q.length]; segs.push([A[0], A[1], B[0], B[1]]); }
  for (const b of H0.blocks || []) segs.push(...rectSegs(...b));
  const v = v0(p), ball = { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, warp: 0, rest: 0 }, last = { x, y };
  let t = t0, done = null;
  const hitSeg = (sg, e, vx = 0, vy = 0) => { const [ax, ay, bx, by] = sg, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((ball.x - ax) * dx + (ball.y - ay) * dy) / l2));
    const cx = ax + dx * k, cy = ay + dy * k, ex = ball.x - cx, ey = ball.y - cy, d = Math.hypot(ex, ey); if (d >= BR || d === 0) return false;
    const nx = ex / d, ny = ey / d; ball.x = cx + nx * BR; ball.y = cy + ny * BR; const rvx = ball.vx - vx, rvy = ball.vy - vy, vn = rvx * nx + rvy * ny;
    if (vn < 0) { ball.vx -= (1 + e) * vn * nx; ball.vy -= (1 + e) * vn * ny; } return true; };
  const surface = (x, y) => { for (const r of H0.sand || []) if (inR(r, x, y)) return 'sand'; for (const r of H0.ice || []) if (inR(r, x, y)) return 'ice'; return 'grass'; };
  const dt = 1 / 300;
  for (let n = 0; n < 300 * 20 && !done; n++) {
    t += dt;
    if (ball.warp > 0) ball.warp -= dt;
    for (const s of H0.slopes || []) if (inR(s, ball.x, ball.y)) { ball.vx += s[4] * dt; ball.vy += s[5] * dt; }
    const sp = Math.hypot(ball.vx, ball.vy), [dec, kf] = SURF[surface(ball.x, ball.y)];
    if (sp > 0) { const ns = Math.max(0, sp - (dec + sp * kf) * dt); ball.vx *= ns / sp; ball.vy *= ns / sp; }
    const cx = H0.cup[0] - ball.x, cy = H0.cup[1] - ball.y, cd = Math.hypot(cx, cy);
    if (cd < CUP + 10) { const pull = 900 * (1 - cd / (CUP + 10)); ball.vx += cx / (cd || 1) * pull * dt; ball.vy += cy / (cd || 1) * pull * dt; }
    if (cd < CUP - 3) { if (Math.hypot(ball.vx, ball.vy) < 620) { done = 'sunk'; ball.x = H0.cup[0]; ball.y = H0.cup[1]; ball.vx = ball.vy = 0; }
      else { ball.vx *= .7; ball.vy *= .7; ball.vx += -cy / cd * 60; ball.vy += cx / cd * 60; ev.push({ t, k: 'lip' }); } }
    if (!done) {
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      for (const sg of segs) if (hitSeg(sg, .72)) ev.push({ t, k: 'wall' });
      for (const m of H0.movers || []) { const r = moverRect(m, t), mv = moverVel(m, t); for (const sg of rectSegs(...r)) if (hitSeg(sg, .7, mv[0], mv[1])) ev.push({ t, k: 'gate' }); }
      for (const s of H0.spinners || []) { const sg = spinSeg(s, t), [ax, ay, bx, by] = sg, dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((ball.x - ax) * dx + (ball.y - ay) * dy) / (dx * dx + dy * dy)));
        const px = ax + dx * k - s[0], py = ay + dy * k - s[1]; if (hitSeg(sg, .6, -py * s[3], px * s[3])) ev.push({ t, k: 'spin' }); }
      for (const [bx, by, br] of H0.bumpers || []) { const dx = ball.x - bx, dy = ball.y - by, d = Math.hypot(dx, dy);
        if (d < br + BR) { const nx = dx / d, ny = dy / d, vn = ball.vx * nx + ball.vy * ny; ball.x = bx + nx * (br + BR); ball.y = by + ny * (br + BR); if (vn < 0) { ball.vx -= 2.15 * vn * nx; ball.vy -= 2.15 * vn * ny; ball.vx += nx * 80; ball.vy += ny * 80; } ev.push({ t, k: 'bump', b: [bx, by, br] }); } }
      for (const q of H0.portals || []) if (ball.warp <= 0 && Math.hypot(ball.x - q[0], ball.y - q[1]) < 20) { ev.push({ t, k: 'portal', from: [ball.x, ball.y] }); ball.x = q[2]; ball.y = q[3]; ball.warp = .6; }
      for (const w of H0.water || []) if (inR(w, ball.x, ball.y)) { done = 'splash'; }
      if (!done && Math.hypot(ball.vx, ball.vy) < 9) { ball.rest += dt; if (ball.rest > .25 || !(H0.slopes || []).some((s) => inR(s, ball.x, ball.y))) done = 'stop'; } else ball.rest = 0;
    }
    S.push([t, ball.x, ball.y, Math.hypot(ball.vx, ball.vy)]);
    if (done) ev.push({ t, k: done, at: [ball.x, ball.y] });
  }
  const end = S[S.length - 1];
  return { hi, x0: x, y0: y, a, p, t0, t1: end[0], S, ev, done, end: done === 'splash' ? [last.x, last.y] : [end[1], end[2]], splashAt: done === 'splash' ? [end[1], end[2]] : null };
}
// where the ball is at game clock t during a stroke (before: at the start; after: where it ended)
export function ballAt(r, t) { const S = r.S; if (t <= r.t0) return { x: r.x0, y: r.y0, v: 0, k: -1 }; const f = (t - r.t0) * 300 - 1, i = Math.floor(f);
  if (i >= S.length - 1) { const e = S[S.length - 1]; return { x: e[1], y: e[2], v: 0, k: S.length - 1, end: true }; } if (i < 0) return { x: r.x0, y: r.y0, v: S[0][3], k: 0 };
  const u = f - i, A = S[i], B = S[i + 1]; return { x: A[1] + (B[1] - A[1]) * u, y: A[2] + (B[2] - A[2]) * u, v: A[3], k: i }; }
export const WORDS = { '-3': 'ALBATROSS!', '-2': 'EAGLE!', '-1': 'BIRDIE!', '0': 'PAR', '1': 'BOGEY', '2': 'DOUBLE BOGEY' };
