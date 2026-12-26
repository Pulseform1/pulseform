// Draws the world to a picture for checking: node tools/map.mjs out.png [centreX centreZ size]
import { makeWorld } from '../shared/world.js'; import sharp from 'sharp';
const [, , out, cx = 0, cz = 0, size = 2600] = process.argv, W = makeWorld(), n = 1000, px = Buffer.alloc(n * n * 3), s = +size / n, H = new Float32Array((n + 1) * (n + 1)); const t0 = Date.now();
for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) H[j * (n + 1) + i] = W.height(+cx + (i - n / 2) * s, +cz + (j - n / 2) * s); const ms = Date.now() - t0;
const G = {}; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
  const h = H[j * (n + 1) + i], a = (H[j * (n + 1) + i + 1] - h) / s, b = (H[(j + 1) * (n + 1) + i] - h) / s, sh = Math.max(.35, Math.min(1.5, 1 - a * .8 - b * .8)), x = +cx + (i - n / 2) * s, z = +cz + (j - n / 2) * s; let c;
  W.ground(x, z, h, Math.hypot(a, b), G);
  if (h > 0) { c = [226, 208, 164]; const m = (q, k) => c = c.map((v, l) => v + (q[l] - v) * k); m([62, 96, 44], G.jungle); m([120, 112, 104], G.rock); } else { const d = Math.min(1, -h / 60); c = [120 - 105 * Math.pow(d, .45), 205 - 150 * d, 200 - 95 * d]; const m = (q, k) => c = c.map((v, l) => v + (q[l] - v) * k); m([170, 110, 90], G.reef * .45 * (1 - d)); m([40, 110, 80], G.grass * .45 * (1 - d)); }
  for (let k = 0; k < 3; k++) px[(j * n + i) * 3 + k] = Math.max(0, Math.min(255, c[k] * sh));
}
await sharp(px, { raw: { width: n, height: n, channels: 3 } }).png().toFile(out); console.log('height', (ms * 1000 / (n + 1) ** 2).toFixed(2), 'us per point');
