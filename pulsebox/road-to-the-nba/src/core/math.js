// Small math helpers shared by the simulation (no three.js here, so the sim can later run on a server).
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
export const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export const len = (x, z) => Math.hypot(x, z);
export const wrapAngle = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
export const angleTo = (fx, fz, tx, tz) => Math.atan2(tx - fx, tz - fz);
export const turnToward = (cur, target, maxStep) => { const d = wrapAngle(target - cur); return cur + clamp(d, -maxStep, maxStep); };
export const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
export const copy3 = (o, a) => { o.x = a.x; o.y = a.y; o.z = a.z; return o; };
// distance from point P to segment AB in the xz plane, and the parameter t along it
export function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1);
  return { d: Math.hypot(px - (ax + dx * t), pz - (az + dz * t)), t };
}
