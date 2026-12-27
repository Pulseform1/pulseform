// Turns the hour, the depth and the kind of water into the numbers the shaders use.
import * as THREE from 'three';
import { put, putW, F } from './sea.js';
import { sunDir, moonDir, moonLit } from '../../shared/clock.js'; import { smooth, lerp, clamp } from '../../shared/rng.js';
// h: colour of the water ahead at the surface by day; k: loss per metre along the view; d: loss per metre of depth (red, green, blue)
export const WATERS = {
  garden: { h: [.022, .230, .350], k: [.076, .0400, .0345], d: [.034, .0195, .0170] },
  meadow: { h: [.045, .330, .370], k: [.084, .0440, .0420], d: [.038, .0215, .0210] },
  kelp: { h: [.034, .225, .215], k: [.084, .0410, .0450], d: [.036, .0205, .0235] },
  marigold: { h: [.018, .190, .270], k: [.100, .0480, .0420], d: [.048, .0220, .0190] },
  arches: { h: [.015, .240, .400], k: [.070, .0350, .0290], d: [.036, .0200, .0155] },
  well: { h: [.012, .220, .380], k: [.075, .0330, .0270], d: [.050, .0230, .0175] },
  drop: { h: [.007, .160, .350], k: [.066, .0300, .0235], d: [.046, .0235, .0170] },
  station: { h: [.007, .115, .235], k: [.090, .0440, .0350], d: [.048, .0275, .0205] },
  chimneys: { h: [.008, .060, .115], k: [.100, .0560, .0480], d: [.048, .0270, .0215] },
  quiet: { h: [.004, .040, .095], k: [.090, .0480, .0400], d: [.048, .0270, .0225] },
};
const mix = (a, b, t) => a + (b - a) * t;
export class Light {
  constructor() { this.w = JSON.parse(JSON.stringify(WATERS.garden)); this.sun = new THREE.Vector3(0, 1, 0); this.exp = 1; this.level = 1; this.day = 1; this.night = 0; this.off = 0; this.last = new THREE.Vector3(); this.key = [1, 1, 1]; }
  // weights: { garden: .7, kelp: .3 }; k: how fast to move there
  water(weights, k = 1) { const w = this.w; let s = 0; for (const n in weights) s += weights[n]; if (!s) return; for (const p of ['h', 'k', 'd']) for (let i = 0; i < 3; i++) { let v = 0; for (const n in weights) v += WATERS[n][p][i] * weights[n]; w[p][i] = mix(w[p][i], v / s, k); } }
  // o: { dry, lamp: how much light the diver carries, lit: how bright the thing in front of the lamp is, snap }
  update(t, cam, dt, o = {}) {
    const s = sunDir(t), m = moonDir(t), W = this.w, y = Math.min(0, cam.y), day = smooth(-.10, .30, s[1]), low = 1 - smooth(.05, .5, s[1]), moon = moonLit(t) * smooth(-.05, .3, m[1]) * (1 - day), nt = 1 - day; this.day = day; this.night = nt;
    const d = day > .02 ? s : m, hx = d[0] * .74, hz = d[2] * .74, l = Math.min(.66, Math.hypot(hx, hz)) / (Math.hypot(hx, hz) || 1), sun = this.sun; sun.set(hx * l, 0, hz * l); sun.y = Math.sqrt(1 - sun.x * sun.x - sun.z * sun.z);
    const warm = low * day, K = 2.85 * day * mix(1, .55, low), key = this.key; key[0] = K * mix(1, 1.05, warm) + moon * .020 + nt * .003; key[1] = K * mix(.97, .74, warm) + moon * .029 + nt * .005; key[2] = K * mix(.90, .52, warm) + moon * .046 + nt * .010;
    { const b = this.bloom || 0; if (b) { key[0] += b * .06; key[1] += b * .30; key[2] += b * .42; } }   /* plankton lighting up around something very large */
    const lum = (key[0] * .2 + key[1] * .65 + key[2] * .15) / 2.8, glow = i => (lum * mix(1, key[i] / (key[1] + 1e-5), .55)), g = i => W.h[i] * W.k[i] * Math.exp(W.d[i] * y) * glow(i);
    put(0, cam.x, cam.y, cam.z, t % 3600); put(1, ...W.k, o.dry ? 1 : 0); put(2, ...W.d, (.35 + .65 * day) * smooth(75, 26, -y)); put(3, g(0), g(1), g(2), nt); put(4, sun.x, sun.y, sun.z); put(5, ...key); putW(27, cam.y);
    const a = lum * 1.0; put(6, a * .80, a * .98, a * 1.0, nt * smooth(-60, -8, y)); put(7, a * .46, a * .50, a * .44, .55 * (day * .8 + .2));
    // how far the eyes have opened: brighter surroundings close them quickly, dark ones open them slowly
    const up = i => Math.exp(W.d[i] * y), L = (key[1] * up(1) * .75 + key[2] * up(2) * .25) / 2.8 + .0008; this.level = L; const inside = .20, want = clamp(.76 / Math.pow(o.dry ? mix(L, inside, .72) : L + (o.lamp || 0) * .0075 + (o.lit || 0) * .03, .52), .5, 22); this.exp += (want - this.exp) * (o.snap ? 1 : 1 - Math.exp(-dt * (want > this.exp ? .7 : 2.4))); putW(4, this.exp); put(27, up(0), up(1), up(2));
    // shafts of light: a pattern across the direction of the light that slides past as you move
    const A = new THREE.Vector3(1, 0, 0).addScaledVector(sun, -sun.x).normalize(), B = new THREE.Vector3().crossVectors(sun, A); this.off = (cam.x * A.x + cam.y * A.y + cam.z * A.z) * .011 + (cam.x * B.x + cam.y * B.y + cam.z * B.z) * .017; put(25, A.x, A.y, A.z, this.off); put(26, B.x, B.y, B.z, .95 * (day + moon * .5) * smooth(70, 30, -y) * (this.plain ? 0 : 1));
  }
  current(x, z, k) { const l = Math.hypot(x, z) || 1; put(24, x / l, z / l, k, this.plain ? .38 : 1); }
}
