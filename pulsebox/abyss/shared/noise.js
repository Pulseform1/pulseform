// 2D simplex noise (seeded) with the usual sums on top. Written for speed: the terrain workers call it millions of times.
import { hash32 } from './rng.js';
const F2 = .5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
export function makeNoise(seed) {
  const p = new Uint8Array(512), gx = new Float64Array(512), gy = new Float64Array(512), t = []; for (let i = 0; i < 256; i++) t[i] = i;
  let s = hash32(seed + 1); for (let i = 255; i > 0; i--) { s = hash32(s + i * 7919); const j = s % (i + 1); const q = t[i]; t[i] = t[j]; t[j] = q; }
  for (let i = 0; i < 512; i++) { p[i] = t[i & 255]; const a = (p[i] * 2.399963229728653) % 6.283185307179586; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  const n2 = (x, y) => {
    const k = (x + y) * F2, i = Math.floor(x + k), j = Math.floor(y + k), t0 = (i + j) * G2, x0 = x - i + t0, y0 = y - j + t0;
    const a = x0 > y0 ? 1 : 0, b = 1 - a, x1 = x0 - a + G2, y1 = y0 - b + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2, ii = i & 255, jj = j & 255;
    let n = 0, q = .5 - x0 * x0 - y0 * y0; if (q > 0) { const g = ii + p[jj]; q *= q; n += q * q * (gx[g] * x0 + gy[g] * y0); }
    q = .5 - x1 * x1 - y1 * y1; if (q > 0) { const g = ii + a + p[jj + b]; q *= q; n += q * q * (gx[g] * x1 + gy[g] * y1); }
    q = .5 - x2 * x2 - y2 * y2; if (q > 0) { const g = ii + 1 + p[jj + 1]; q *= q; n += q * q * (gx[g] * x2 + gy[g] * y2); }
    return 99.2 * n;
  };
  const fbm = (x, y, o = 4, gain = .5, lac = 2.03) => { let a = 1, v = 0, w = 0; for (let i = 0; i < o; i++) { v += a * n2(x, y); w += a; a *= gain; x = x * lac + 17.3; y = y * lac - 9.7; } return v / w; };
  const ridge = (x, y, o = 4, gain = .5) => { let a = 1, v = 0, w = 0, pr = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(n2(x, y)); r *= r; v += a * r * pr; w += a; pr = Math.min(1, r * 1.6); a *= gain; x = x * 2.07 + 5.1; y = y * 2.07 + 31.7; } return v / w; };
  return { n2, fbm, ridge };
}
