// Pure geometry builders for the ground, used inside the workers (and in tests).
export const SKIRT = 1;
export function buildTile(W, x, z, size, n) {            // square tile with its corner at (x, z)
  const s = size / n, m = n + 3, H = new Float32Array(m * m); let lo = 1e9, hi = -1e9;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const h = W.height(x + (i - 1) * s, z + (j - 1) * s); H[j * m + i] = h; if (h < lo) lo = h; if (h > hi) hi = h; }
  const k = n + 1, V = k * k + 4 * k, P = new Float32Array(V * 3), N = new Int8Array(V * 4), G = new Uint8Array(V * 4), g = {}, cx = x + size / 2, cz = z + size / 2, drop = Math.max(.6, s * 1.6);
  const put = (v, i, j, d) => {
    const q = (j + 1) * m + i + 1, h = H[q], a = (H[q - 1] - H[q + 1]) / (2 * s), b = (H[q - m] - H[q + m]) / (2 * s), l = 1 / Math.hypot(a, 1, b), wx = x + i * s, wz = z + j * s; P[v * 3] = wx - cx; P[v * 3 + 1] = h - d; P[v * 3 + 2] = wz - cz; N[v * 4] = a * l * 127; N[v * 4 + 1] = l * 127; N[v * 4 + 2] = b * l * 127;
    W.ground(wx, wz, h, Math.hypot(a, b), g); G[v * 4] = g.jungle * 255; G[v * 4 + 1] = g.reef * 255; G[v * 4 + 2] = g.grass * 255; G[v * 4 + 3] = g.rock * 255; };
  let v = 0; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) put(v++, i, j, 0);
  for (let i = 0; i < k; i++) put(v++, i, 0, drop); for (let i = 0; i < k; i++) put(v++, i, n, drop); for (let j = 0; j < k; j++) put(v++, 0, j, drop); for (let j = 0; j < k; j++) put(v++, n, j, drop);
  return { P, N, G, lo, hi, cx, cz };
}
export function tileIndex(n) {
  const k = n + 1, I = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * k + i, b = a + 1, c = a + k, d = c + 1; if ((i + j) & 1) I.push(a, c, b, b, c, d); else I.push(a, c, d, a, d, b); }
  const e = k * k; for (let i = 0; i < n; i++) { let a = i, b = i + 1, c = e + i, d = c + 1; I.push(a, b, c, b, d, c); a = n * k + i; b = a + 1; c = e + k + i; d = c + 1; I.push(a, c, b, b, c, d); a = i * k; b = a + k; c = e + 2 * k + i; d = c + 1; I.push(a, c, b, b, c, d); a = i * k + n; b = a + k; c = e + 3 * k + i; d = c + 1; I.push(a, b, c, b, d, c); }
  return new Uint16Array(I);
}
const f32 = new Float32Array(1), i32 = new Int32Array(f32.buffer);
export function half(v) { f32[0] = v; const x = i32[0]; let b = (x >> 16) & 0x8000, m = (x >> 12) & 0x07ff; const e = (x >> 23) & 0xff; if (e < 103) return b; if (e > 142) return b | 0x7bff; if (e < 113) { m |= 0x0800; return b | ((m >> (114 - e)) + ((m >> (113 - e)) & 1)); } return (b | ((e - 112) << 10) | (m >> 1)) + (m & 1); }
export function buildWindow(W, cx, cz, size, n) {          // R height, G metres offshore (negative on land), B reef, A unused; half floats
  const s = size / n, H = new Float32Array(n * n), D = new Float32Array(n * n).fill(1e4), out = new Uint16Array(n * n * 4), x0 = cx - size / 2 + s / 2, z0 = cz - size / 2 + s / 2, info = {}, R = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { H[j * n + i] = W.height(x0 + i * s, z0 + j * s, info); R[j * n + i] = info.reef || 0; }
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const q = j * n + i, h = H[q], a = h > 0; if ((H[q - 1] > 0) !== a || (H[q + 1] > 0) !== a || (H[q - n] > 0) !== a || (H[q + n] > 0) !== a) D[q] = Math.min(s, Math.abs(h) / Math.max(.02, Math.hypot(H[q + 1] - H[q - 1], H[q + n] - H[q - n]) / (2 * s))); }
  const relax = (i, j) => { const q = j * n + i, a = Math.min(i ? D[q - 1] : 1e4, i < n - 1 ? D[q + 1] : 1e4), b = Math.min(j ? D[q - n] : 1e4, j < n - 1 ? D[q + n] : 1e4); if (a > 9e3 && b > 9e3) return; const d = Math.abs(a - b) >= s ? Math.min(a, b) + s : (a + b + Math.sqrt(2 * s * s - (a - b) * (a - b))) / 2; if (d < D[q]) D[q] = d; };
  for (let k = 0; k < 2; k++) { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) relax(i, j); for (let j = 0; j < n; j++) for (let i = n - 1; i >= 0; i--) relax(i, j); for (let j = n - 1; j >= 0; j--) for (let i = n - 1; i >= 0; i--) relax(i, j); for (let j = n - 1; j >= 0; j--) for (let i = 0; i < n; i++) relax(i, j); }
  for (let q = 0; q < n * n; q++) { out[q * 4] = half(Math.max(-6e4, H[q])); out[q * 4 + 1] = half(Math.min(5e3, D[q]) * (H[q] > 0 ? -1 : 1)); out[q * 4 + 2] = half(R[q]); out[q * 4 + 3] = half(1); }
  return out;
}
