// Basketball physics: gravity, air drag, floor bounces, backboard, rim (a torus), stanchion pad and the net.
// The ball is always a physical object when it is not in someone's hands; shots go in or out because of
// where they actually travel, never because the ball is teleported into the hoop.
import { COURT } from '../data/rulesets.js';

const G = -9.81, R = COURT.ballRadius;
export const HOOPS = [-1, 1].map(side => ({ side, x: side * COURT.rimX, y: COURT.rimHeight, z: 0, boardX: side * COURT.boardX }));

export function makeBall() {
  return {
    pos: { x: 0, y: 1, z: 0 }, vel: { x: 0, y: 0, z: 0 }, spin: 0,
    holder: null,          // player id while held / dribbled
    inFlight: false,       // a shot or pass in the air
    shot: null,            // { shooterId, team, hoop, points, released, scored, touchedRim, ... }
    pass: null,            // { from, to, team }
    lastTouchTeam: -1, lastTouchId: null,
    events: [],            // collision events this step: {type:'floor'|'rim'|'board'|'score'|'net', speed}
    netKick: [0, 0],       // per hoop: how hard the net is swinging
  };
}

function bounceOff(ball, nx, ny, nz, restitution, friction) {
  const v = ball.vel, vn = v.x * nx + v.y * ny + v.z * nz;
  if (vn >= 0) return 0;
  // split into normal and tangential parts
  const tx = v.x - vn * nx, ty = v.y - vn * ny, tz = v.z - vn * nz;
  v.x = tx * friction - vn * restitution * nx;
  v.y = ty * friction - vn * restitution * ny;
  v.z = tz * friction - vn * restitution * nz;
  return -vn;
}

// One physics step for a free ball. Call with small dt (the sim uses 1/240 substeps).
export function stepBall(ball, dt, bounds) {
  const p = ball.pos, v = ball.vel;
  v.y += G * dt;
  // (no air drag: over a 7 m shot it is negligible, and leaving it out keeps aiming exact)
  const prevY = p.y;
  p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;

  // floor
  if (p.y < R) {
    p.y = R;
    const s = bounceOff(ball, 0, 1, 0, 0.76, 0.94);
    if (s > 0.6) ball.events.push({ type: 'floor', speed: s });
    if (Math.abs(v.y) < 0.35) { v.y = 0; v.x *= 1 - 1.5 * dt; v.z *= 1 - 1.5 * dt; }
  }

  for (let h = 0; h < 2; h++) {
    const hoop = HOOPS[h], side = hoop.side;
    // backboard: a thin box facing the court
    const bx = hoop.boardX;
    const inBoardY = p.y > COURT.boardBottom - R && p.y < COURT.boardBottom + COURT.boardHeight + R;
    const inBoardZ = Math.abs(p.z) < COURT.boardWidth / 2 + R * 0.5;
    if (inBoardY && inBoardZ) {
      const front = bx - side * R; // ball center limit on the court side
      if (side > 0 ? (p.x > front && p.x < bx + COURT.boardThick + R) : (p.x < front && p.x > bx - COURT.boardThick - R)) {
        // which side did it come from? court side (most common) or above/below edge
        p.x = front;
        const s = bounceOff(ball, -side, 0, 0, 0.62, 0.88);
        if (s > 0.3) ball.events.push({ type: 'board', speed: s, hoop: h });
        if (ball.shot) ball.shot.touchedBoard = true;
      }
    }
    // stanchion / support behind the board: stop balls that go over the board
    if (side > 0 ? p.x > bx + 0.1 : p.x < bx - 0.1) {
      if (p.y < COURT.boardBottom + COURT.boardHeight + 0.4 && p.y > COURT.boardBottom && Math.abs(p.z) < 0.25) {
        p.x = bx + side * 0.1; bounceOff(ball, -side, 0, 0, 0.4, 0.8);
      }
    }
    // rim: torus centered on (hoop.x, rimHeight, 0)
    const dx = p.x - hoop.x, dz = p.z - hoop.z, dy = p.y - hoop.y;
    const horiz = Math.hypot(dx, dz);
    if (Math.abs(dy) < R + 0.05 && horiz < COURT.rimRadius + R + 0.05) {
      const k = horiz > 1e-6 ? COURT.rimRadius / horiz : 0;
      const qx = hoop.x + dx * k, qz = hoop.z + dz * k, qy = hoop.y;
      const ex = p.x - qx, ey = p.y - qy, ez = p.z - qz, d = Math.hypot(ex, ey, ez);
      const minD = R + COURT.rimTube;
      if (d < minD && d > 1e-6) {
        const nx = ex / d, ny = ey / d, nz = ez / d;
        p.x = qx + nx * minD; p.y = qy + ny * minD; p.z = qz + nz * minD;
        const s = bounceOff(ball, nx, ny, nz, 0.5, 0.86);
        if (s > 0.25) ball.events.push({ type: 'rim', speed: s, hoop: h });
        if (ball.shot) ball.shot.touchedRim = true;
      }
    }
    // the bracket between rim and board
    if (Math.abs(p.z) < 0.08 && Math.abs(dy) < R + 0.03) {
      const back = hoop.x + side * COURT.rimRadius, front = bx;
      if (side > 0 ? (p.x > back && p.x < front) : (p.x < back && p.x > front)) {
        if (dy > 0) { p.y = hoop.y + R + 0.03; bounceOff(ball, 0, 1, 0, 0.45, 0.9); }
      }
    }
    // the net: inside the cylinder below the rim the ball is slowed and kept inside
    if (dy < 0 && dy > -0.45 && horiz < COURT.rimRadius + 0.02) {
      const narrow = COURT.rimRadius - 0.04 * (-dy / 0.45) - R * 0.55;
      if (horiz > narrow && horiz > 1e-6) {
        const nx = -dx / horiz, nz = -dz / horiz;
        p.x = hoop.x - nx * narrow; p.z = hoop.z - nz * narrow;
        bounceOff(ball, -nx, 0, -nz, 0.15, 0.7);
      }
      v.x *= 1 - 3.5 * dt; v.z *= 1 - 3.5 * dt; v.y *= 1 - 1.2 * dt;
      ball.netKick[h] = Math.max(ball.netKick[h], Math.min(1, Math.hypot(v.x, v.y, v.z) / 6));
    }
    // scoring: the center passes down through the rim plane inside the ring
    if (prevY >= hoop.y && p.y < hoop.y && horiz < COURT.rimRadius - R * 0.35 && v.y < 0) {
      ball.events.push({ type: 'score', hoop: h });
    }
  }

  // arena walls (keeps the ball in the building)
  if (bounds) {
    if (Math.abs(p.x) > bounds.x) { p.x = Math.sign(p.x) * bounds.x; bounceOff(ball, -Math.sign(p.x), 0, 0, 0.5, 0.8); }
    if (Math.abs(p.z) > bounds.z) { p.z = Math.sign(p.z) * bounds.z; bounceOff(ball, 0, 0, -Math.sign(p.z), 0.5, 0.8); }
  }
  ball.spin *= Math.exp(-0.3 * dt);
}

// Velocity that sends a ball from P to T with launch angle theta (radians above horizontal). Returns null if impossible.
export function solveLaunch(from, to, theta) {
  const dx = to.x - from.x, dz = to.z - from.z, d = Math.hypot(dx, dz), dy = to.y - from.y;
  const c = Math.cos(theta), t = Math.tan(theta);
  const denom = 2 * c * c * (d * t - dy);
  if (denom <= 0) return null;
  const v = Math.sqrt((-G) * d * d / denom);
  const hx = d > 1e-6 ? dx / d : 0, hz = d > 1e-6 ? dz / d : 0;
  return { x: hx * v * c, y: v * Math.sin(theta), z: hz * v * c, speed: v, time: d / (v * c) };
}
// Velocity reaching T after exactly `time` seconds (for passes).
export function solveTimed(from, to, time) {
  return { x: (to.x - from.x) / time, y: (to.y - from.y - 0.5 * G * time * time) / time, z: (to.z - from.z) / time };
}
export const GRAVITY = G;

// Fly a shot on its own (no players) and report whether it drops through hoop `hi`.
export function previewShot(from, vel, hi) {
  const b = makeBall(); b.pos = { ...from }; b.vel = { ...vel };
  for (let i = 0; i < 240 * 3; i++) {
    b.events.length = 0; stepBall(b, 1 / 240);
    for (const e of b.events) if (e.type === 'score' && e.hoop === hi) return true;
    if (b.pos.y < 1.2 && b.vel.y < 0) return false;
  }
  return false;
}
