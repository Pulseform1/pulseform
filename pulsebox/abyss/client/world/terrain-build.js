// Pure geometry builders for the ground, used inside the workers (and in tests).
export const SKIRT = 1;
export function buildTile(W, x, z, size, n) {            // square tile with its corner at (x, z)
  const s = size / n, m = n + 3, H = new Float32Array(m * m); let lo = 1e9, hi = -1e9;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const h = W.height(x + (i - 1) * s, z + (j - 1) * s); H[j * m + i] = h; if (h < lo) lo = h; if (h > hi) hi = h; }
  const k = n + 1, V = k * k + 4 * k, P = new Float32Array(V * 3), N = new Int8Array(V * 4), G = new Uint8Array(V * 4), g = {}, cx = x + size / 2, cz = z + size / 2, drop = Math.max(.6, s * 1.6);
  const put = (v, i, j, d) => {
    const q = (j + 1) * m + i + 1, h = H[q], a = (H[q - 1] - H[q + 1]) / (2 * s), b = (H[q - m] - H[q + m]) / (2 * s), l = 1 / Math.hypot(a, 1, b), wx = x + i * s, wz = z + j * s; P[v * 3] = wx - cx; P[v * 3 + 1] = h - d; P[v * 3 + 2] = wz - cz; N[v * 4] = a * l * 127; N[v * 4 + 1] = l * 127; N[v * 4 + 2] = b * l * 127;
    W.ground(wx, wz, h, Math.hypot(a, b), g); G[v * 4] = g.reef * 255; G[v * 4 + 1] = g.rock * 255; G[v * 4 + 2] = g.grass * 255; G[v * 4 + 3] = g.silt * 255; };
  let v = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) put(v++, i, j, 0);
  for (let i = 0; i < k; i++) put(v++, i, 0, drop); for (let i = 0; i < k; i++) put(v++, i, n, drop); for (let j = 0; j < k; j++) put(v++, 0, j, drop); for (let j = 0; j < k; j++) put(v++, n, j, drop);
  return { P, N, G, lo, hi, cx, cz };
}
export function tileIndex(n) {
  const k = n + 1, I = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * k + i, b = a + 1, c = a + k, d = c + 1; if ((i + j) & 1) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b); }
  const e = k * k; for (let i = 0; i < n; i++) { let a = i, b = i + 1, c = e + i, d = c + 1; I.push(a, b, c, b, d, c); a = n * k + i; b = a + 1; c = e + k + i; d = c + 1; I.push(a, c, b, b, c, d); a = i * k; b = a + k; c = e + 2 * k + i; d = c + 1; I.push(a, c, b, b, c, d); a = i * k + n; b = a + k; c = e + 3 * k + i; d = c + 1; I.push(a, b, c, b, d, c); }
  return new Uint16Array(I);
}
