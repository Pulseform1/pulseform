// What the player and the boat bump into: ground, boxes that come with buildings, and round things such as trunks and boulders.
import * as THREE from 'three';
const v = new THREE.Vector3(), CELL = 12;
export class Collider {
  constructor(world) { this.W = world; this.grid = new Map(); this.flora = null; this.n = 0; }
  cells(x0, z0, x1, z1, f) { for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) f(i + ',' + j); }
  addBox(matrix, surface = 'wood') {   // matrix of a unit cube
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); matrix.decompose(p, q, s); const h = s.clone().multiplyScalar(.5), inv = new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)).invert(), fwd = new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)); h.x = Math.abs(h.x); h.y = Math.abs(h.y); h.z = Math.abs(h.z);
    const b = new THREE.Box3(); for (let i = 0; i < 8; i++) b.expandByPoint(v.set(i & 1 ? h.x : -h.x, i & 2 ? h.y : -h.y, i & 4 ? h.z : -h.z).applyMatrix4(fwd)); const o = { inv, fwd, h, b, surface, id: this.n++, on: true }; this.cells(b.min.x, b.min.z, b.max.x, b.max.z, k => { if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(o); }); return o;
  }
  near(x, z, r) { const s = new Set(); this.cells(x - r, z - r, x + r, z + r, k => { for (const o of this.grid.get(k) || []) if (o.on) s.add(o); }); return s; }
  // push a ball out of a box. returns the depth and leaves the direction in out
  ball(o, x, y, z, r, out) {
    if (x + r < o.b.min.x || x - r > o.b.max.x || y + r < o.b.min.y || y - r > o.b.max.y || z + r < o.b.min.z || z - r > o.b.max.z) return 0; v.set(x, y, z).applyMatrix4(o.inv); const h = o.h, cx = Math.max(-h.x, Math.min(h.x, v.x)), cy = Math.max(-h.y, Math.min(h.y, v.y)), cz = Math.max(-h.z, Math.min(h.z, v.z)); let dx = v.x - cx, dy = v.y - cy, dz = v.z - cz, d = Math.hypot(dx, dy, dz);
    if (d >= r) return 0; if (d < 1e-6) { const a = h.x - Math.abs(v.x), b = h.y - Math.abs(v.y), c = h.z - Math.abs(v.z); if (b <= a && b <= c) { dx = 0; dy = Math.sign(v.y) || 1; dz = 0; d = -b; } else if (a <= c) { dx = Math.sign(v.x) || 1; dy = dz = 0; d = -a; } else { dx = dy = 0; dz = Math.sign(v.z) || 1; d = -c; } out.set(dx, dy, dz); } else out.set(dx / d, dy / d, dz / d); out.transformDirection(o.fwd); return r - d;
  }
  // move a standing person out of everything. p = feet. returns { ground, surface }
  person(p, r = .3, h = 1.72, vy = 0) {
    const n = new THREE.Vector3(); let ground = false, surface = null; const g = this.W.height(p.x, p.z); if (p.y <= g + .02 && vy <= 1) { p.y = g; ground = true; surface = 'ground'; }
    for (let k = 0; k < 2; k++) for (const o of this.near(p.x, p.z, r + .1)) for (const [y, foot] of [[r, true], [h * .5, false], [h - r, false]]) { const d = this.ball(o, p.x, p.y + y, p.z, r, n); if (d <= 0) continue; if (foot && n.y > .5) { p.y += d / n.y; if (vy <= 1) { ground = true; surface = o.surface; } } else if (foot && n.y > -.2 && o.b.max.y - p.y < .36 && vy <= 1) { p.y = Math.min(o.b.max.y, p.y + .09); ground = true; surface = o.surface; } else { const l = Math.hypot(n.x, n.z); if (l > .3) { p.x += n.x / l * d; p.z += n.z / l * d; } else if (n.y < 0) p.y -= d; } }
    if (this.flora) for (const [x, y, z, R, H] of this.flora.solids(p.x, p.z, r + .2)) { if (p.y > y + H || p.y + h < y - 1) continue; const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = R + r; if (d < m && d > 1e-4) { if (y + H - p.y < .42 && H < 1.3) { if (vy <= 1) { p.y = Math.min(y + H, p.y + .1); ground = true; surface = 'rock'; } } else { p.x = x + dx / d * m; p.z = z + dz / d * m; } } }
    return { ground, surface };
  }
  // highest floor under a point, looking down from y
  floor(x, z, y) { let best = this.W.height(x, z), s = 'ground'; const n = new THREE.Vector3(); for (const o of this.near(x, z, .2)) { if (o.b.min.y > y) continue; for (let t = Math.min(y, o.b.max.y + .05); t > o.b.min.y - .1; t -= .06) { if (this.ball(o, x, t, z, .05, n) > 0) { if (t > best) { best = t; s = o.surface; } break; } } } return { y: best, surface: s }; }
  // push a hull made of balls; returns total push
  hull(points, r, out) { out.set(0, 0, 0); const n = new THREE.Vector3(); for (const p of points) { for (const o of this.near(p.x, p.z, r)) { const d = this.ball(o, p.x, p.y, p.z, r, n); if (d > 0) { const l = Math.hypot(n.x, n.z) || 1; out.x += n.x / l * d; out.z += n.z / l * d; } } if (this.flora) for (const [x, y, z, R, H] of this.flora.solids(p.x, p.z, r)) { if (y + H < -.2) continue; const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = R + r * .7; if (d < m && d > 1e-4) { out.x += dx / d * (m - d); out.z += dz / d * (m - d); } } } return out.lengthSq() > 0; }
  // first hit along a ray against ground and boxes, for the camera
  ray(a, dir, max, r = .16) { const n = new THREE.Vector3(), st = .14; for (let t = .25; t < max; t += st) { const x = a.x + dir.x * t, y = a.y + dir.y * t, z = a.z + dir.z * t; if (y < this.W.height(x, z) + r) return t - st; for (const o of this.near(x, z, r)) if (this.ball(o, x, y, z, r, n) > 0) return t - st; } return max; }
}
