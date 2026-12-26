// Pure geometry builders for the ground, used inside the workers (and in tests).
export const SKIRT = 1;
export function buildTile(W, x, z, size, n) {            // square tile with its corner at (x, z)
  const s = size / n, m = n + 5, H = new Float32Array(m * m); let lo = 1e9, hi = -1e9;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const h = W.height(x + (i - 2) * s, z + (j - 2) * s); H[j * m + i] = h; if (h < lo) lo = h; if (h > hi) hi = h; }
  // what the ground is made of, one cell further than the tile: reef and rock are softened over their neighbours, or their edges would show the grid
  const w = n + 3, A = new Float32Array(w * w * 4), g = {}; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const q = (j + 1) * m + i + 1, o = (j * w + i) * 4; W.ground(x + (i - 1) * s, z + (j - 1) * s, H[q], Math.hypot(H[q - 1] - H[q + 1], H[q - m] - H[q + m]) / (2 * s), g); A[o] = g.mx; A[o + 1] = g.my; A[o + 2] = g.grass; A[o + 3] = g.silt; }
  const soft = o => { const u = 4, v = w * 4; return (4 * A[o] + 2 * (A[o - u] + A[o + u] + A[o - v] + A[o + v]) + A[o - u - v] + A[o + u - v] + A[o - u + v] + A[o + u + v]) / 16; };
  const k = n + 1, V = k * k + 4 * k, P = new Float32Array(V * 3), N = new Int8Array(V * 4), G = new Uint8Array(V * 4), cx = x + size / 2, cz = z + size / 2, drop = Math.max(.6, s * 1.6);
  const put = (v, i, j, d) => {
    const q = (j + 2) * m + i + 2, a = (H[q - 1] - H[q + 1]) / (2 * s), b = (H[q - m] - H[q + m]) / (2 * s), l = 1 / Math.hypot(a, 1, b); P[v * 3] = x + i * s - cx; P[v * 3 + 1] = H[q] - d; P[v * 3 + 2] = z + j * s - cz; N[v * 4] = a * l * 127; N[v * 4 + 1] = l * 127; N[v * 4 + 2] = b * l * 127;
    const o = ((j + 1) * w + i + 1) * 4; G[v * 4] = soft(o) * 255; G[v * 4 + 1] = soft(o + 1) * 255; G[v * 4 + 2] = A[o + 2] * 255; G[v * 4 + 3] = A[o + 3] * 255; };
  let v = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) put(v++, i, j, 0);
  for (let i = 0; i < k; i++) put(v++, i, 0, drop); for (let i = 0; i < k; i++) put(v++, i, n, drop); for (let j = 0; j < k; j++) put(v++, 0, j, drop); for (let j = 0; j < k; j++) put(v++, n, j, drop);
  return { P, N, G, lo, hi, cx, cz };
}
export function tileIndex(n) {
  const k = n + 1, I = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * k + i, b = a + 1, c = a + k, d = c + 1; if ((i + j) & 1) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b); }
  const e = k * k; for (let i = 0; i < n; i++) { let a = i, b = i + 1, c = e + i, d = c + 1; I.push(a, b, c, b, d, c); a = n * k + i; b = a + 1; c = e + k + i; d = c + 1; I.push(a, c, b, b, c, d); a = i * k; b = a + k; c = e + 2 * k + i; d = c + 1; I.push(a, c, b, b, c, d); a = i * k + n; b = a + k; c = e + 3 * k + i; d = c + 1; I.push(a, b, c, b, d, c); }
  return new Uint16Array(I);
}
