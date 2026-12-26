// Chooses which lamps matter this frame. The shaders have room for a few; the strongest ones near the camera win.
import { put, putW } from './sea.js'; import { Q } from './seamat.js';
export class Lamps {
  constructor() { this.l = []; this.n = 0; this.level = 0; }
  begin() { this.n = 0; }
  // cone: 1 - cos(half angle), 0 for a bulb that shines all round. zone: 0 out in the water, 1 inside the boat. pri: lifts a lamp above others
  add(p, range, d, cone, r, g, b, zone = 0, pri = 1) { const o = this.l[this.n] ||= {}; this.n++; o.x = p.x; o.y = p.y; o.z = p.z; o.R = range; o.dx = d ? d.x : 0; o.dy = d ? d.y : -1; o.dz = d ? d.z : 0; o.c = cone; o.r = r; o.g = g; o.b = b; o.zone = zone; o.pri = pri; return o; }
  commit(cam) {
    const L = this.l.slice(0, this.n); for (const o of L) { const d = Math.hypot(o.x - cam.x, o.y - cam.y, o.z - cam.z); o.s = o.pri * o.g * o.R / (4 + Math.max(0, d - o.R * .5)); } L.sort((a, b) => b.s - a.s); this.level = 0;
    for (let i = 0; i < 4; i++) { const o = i < Q.lamps ? L[i] : null, k = 12 + i * 3; if (!o || o.r + o.g + o.b < .01) { putW(k, 0); continue; } put(k, o.x, o.y, o.z, 1 / o.R); put(k + 1, o.dx, o.dy, o.dz, o.c); put(k + 2, o.r, o.g, o.b, o.zone); const d = Math.hypot(o.x - cam.x, o.y - cam.y, o.z - cam.z); if (d < o.R) this.level += o.g / (1 + d * d * .02); }
  }
}
