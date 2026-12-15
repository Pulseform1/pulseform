// Physics checks: accurate shots go in, badly aimed ones don't, and the ball never leaves the building.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBall, stepBall, solveLaunch, HOOPS } from '../src/physics/ball.js';
import { COURT } from '../src/data/rulesets.js';

function shoot(dist, angleDeg, depthErr = 0, latErr = 0, arc = 52, releaseH = 2.4) {
  const hoop = HOOPS[1];
  const a = angleDeg * Math.PI / 180;
  const from = { x: hoop.x - Math.cos(a) * dist, y: releaseH, z: Math.sin(a) * dist };
  const ux = Math.cos(a), uz = -Math.sin(a);
  const target = { x: hoop.x + ux * depthErr - uz * latErr, y: COURT.rimHeight, z: uz * depthErr + ux * latErr };
  const v = solveLaunch(from, target, arc * Math.PI / 180);
  const b = makeBall(); b.pos = { ...from }; b.vel = { x: v.x, y: v.y, z: v.z };
  let scored = false;
  for (let i = 0; i < 240 * 4; i++) { b.events.length = 0; stepBall(b, 1 / 240, { x: 17, z: 10 }); if (b.events.some(e => e.type === 'score')) scored = true; }
  return { scored, b };
}
test('accurate shots score from everywhere', () => {
  for (const d of [1.5, 3, 4.5, 6, 7.3, 8.5]) for (const ang of [-80, -45, 0, 30, 70]) for (const e of [0.02, 0.05, 0.08]) {
    const r = shoot(d, ang, e, (e - 0.05) * 0.5, d < 1.6 ? 69 : 52);
    assert.ok(r.scored, `missed d=${d} ang=${ang} err=${e}`);
  }
});
test('badly aimed shots miss', () => {
  let made = 0, n = 0;
  for (const d of [3, 5, 7.3]) for (const ang of [-45, 0, 45]) for (const [e, l] of [[-0.25, 0], [-0.35, 0], [0, 0.3], [0, -0.35], [0.45, 0.1]]) { n++; if (shoot(d, ang, e, l).scored) made++; }
  assert.ok(made / n < 0.25, `too many bad shots went in: ${made}/${n}`);
});
test('ball stays inside the arena and comes to rest', () => {
  const b = makeBall(); b.pos = { x: 0, y: 2, z: 0 }; b.vel = { x: 30, y: 5, z: 20 };
  for (let i = 0; i < 240 * 20; i++) { b.events.length = 0; stepBall(b, 1 / 240, { x: 17, z: 10 }); }
  assert.ok(Math.abs(b.pos.x) <= 17.001 && Math.abs(b.pos.z) <= 10.001 && b.pos.y >= COURT.ballRadius - 1e-6);
  assert.ok(Math.hypot(b.vel.x, b.vel.y, b.vel.z) < 0.5, 'ball still moving');
});
