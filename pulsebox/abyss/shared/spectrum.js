// The sea. A JONSWAP wind sea plus a swell, split into three wave bands ("cascades"). The graphics card evaluates all three with an
// FFT every frame; SeaCPU evaluates the two bands that can move a boat or a swimmer with the same random phases, so what you see is what lifts you.
import { hash32 } from './rng.js';
export const G = 9.81;
// patch size in metres and the band of wave numbers each cascade owns. Cascades 0 and 1 fit in +-31 modes, so the CPU can copy them exactly.
export const CASCADES = [{ L: 389, k0: 1e-4, k1: .49 }, { L: 67, k0: .49, k1: 2.85 }, { L: 12.7, k0: 2.85, k1: 1e4 }];
export const LOOP = 1024;                         // seconds after which the sea repeats exactly (keeps shader time small and precise)
export const CHOP = [1.05, 1.0, .82];

export function gaussPair(ix, iz, c, out) {      // two normal random numbers for wave (ix, iz) of cascade c, the same on every device
  let h = hash32(Math.imul(ix, 73856093) ^ Math.imul(iz, 19349663) ^ Math.imul(c + 1, 83492791));
  const u1 = (h + 1) / 4294967297; h = hash32(h ^ 0x9e3779b9); const u2 = h / 4294967296; const r = Math.sqrt(-2 * Math.log(u1));
  out[0] = r * Math.cos(6.283185307179586 * u2); out[1] = r * Math.sin(6.283185307179586 * u2); return out;
}
// spectrum parameters from the weather (also uploaded to the shader)
export function seaParams(w) {
  const mk = (U, F, angle, scale, gamma, swell, spreadBlend) => ({ alpha: .076 * Math.pow(U * U / (F * G), .22), peak: 22 * Math.pow(G * G / (U * F), 1 / 3), angle, scale, gamma, swell, spreadBlend });
  return {
    wind: mk(Math.max(2, w.wind), 38000 + 90000 * (w.storm || 0), w.windAngle, .82, 3.3, .12, .78),
    swell: mk(9.5 + 4 * (w.storm || 0), 420000, w.swellAngle, .022 * w.swell * w.swell * (1 + 3 * (w.storm || 0)), 3.9, .85, 1),
  };
}
const spreadNorm = s => { const s2 = s * s, s3 = s2 * s, s4 = s3 * s; return s < 5 ? -.000564 * s4 + .00776 * s3 - .044 * s2 + .192 * s + .163 : -4.8e-8 * s4 + 1.07e-5 * s3 - 9.53e-4 * s2 + 5.9e-2 * s + .393; };
export function spectrum(p, w, theta) {          // energy density S(w) * D(theta)
  const sg = w <= p.peak ? .07 : .09, r = Math.exp(-(w - p.peak) * (w - p.peak) / (2 * sg * sg * p.peak * p.peak)), iw = 1 / w, q = p.peak * iw;
  const S = p.scale * p.alpha * G * G * iw * iw * iw * iw * iw * Math.exp(-1.25 * q * q * q * q) * Math.pow(p.gamma, r);
  const x = w / p.peak, sp = (w > p.peak ? 9.77 * Math.pow(x, -2.5) : 6.97 * Math.pow(x, 5)) + 16 * Math.tanh(Math.min(p.peak / w, 20)) * p.swell * p.swell;
  let d = theta - p.angle; d = Math.atan2(Math.sin(d), Math.cos(d));
  const dir = spreadNorm(sp) * Math.pow(Math.abs(Math.cos(d * .5)), 2 * sp), flat = Math.abs(d) < Math.PI / 2 ? 2 / Math.PI * Math.cos(d) * Math.cos(d) : 0;
  return S * (flat + (dir - flat) * p.spreadBlend);
}
export const omegaOf = k => { const w0 = 6.283185307179586 / LOOP; return Math.max(1, Math.round(Math.sqrt(G * k) / w0)) * w0; };   // quantised so the sea loops

/* ---------- CPU copy of cascades 0 and 1 ---------- */
const N = 128, HALF = 32, LOG = 7;               // 64 x 64 modes evaluated on a 128 x 128 grid (zero padded, so linear sampling is accurate)
const COS = new Float32Array(N / 2), SIN = new Float32Array(N / 2), REV = new Uint8Array(N);
for (let i = 0; i < N / 2; i++) { COS[i] = Math.cos(6.283185307179586 * i / N); SIN[i] = Math.sin(6.283185307179586 * i / N); }
for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < LOG; b++) if (i & (1 << b)) r |= 1 << (LOG - 1 - b); REV[i] = r; }
function fftLine(re, im, o, st) {                 // in-place inverse DFT (positive exponent), length N, offset o, stride st
  for (let i = 0; i < N; i++) { const j = REV[i]; if (j > i) { const a = o + i * st, b = o + j * st; let t = re[a]; re[a] = re[b]; re[b] = t; t = im[a]; im[a] = im[b]; im[b] = t; } }
  for (let len = 2; len <= N; len <<= 1) {
    const h = len >> 1, step = N / len;
    for (let i = 0; i < N; i += len) for (let j = 0, k = 0; j < h; j++, k += step) {
      const a = o + (i + j) * st, b = a + h * st, c = COS[k], s = SIN[k], xr = re[b] * c - im[b] * s, xi = re[b] * s + im[b] * c;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
}
const M = 64;                                     // modes per side, index = n + 32
export class SeaCPU {
  constructor() {
    this.g = [new Float32Array(M * M * 2), new Float32Array(M * M * 2)]; this.w = [new Float32Array(M * M), new Float32Array(M * M)]; this.h0 = [new Float32Array(M * M * 2), new Float32Array(M * M * 2)];
    const o = [0, 0];
    for (let c = 0; c < 2; c++) for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { gaussPair(i - HALF, j - HALF, c, o); const k = (j * M + i); this.g[c][k * 2] = o[0]; this.g[c][k * 2 + 1] = o[1]; const dk = 6.283185307179586 / CASCADES[c].L; this.w[c][k] = omegaOf(Math.hypot((i - HALF) * dk, (j - HALF) * dk) || 1e-6); }
    this.re = new Float32Array(N * N); this.im = new Float32Array(N * N);
    // each snapshot holds h, dx, dz for two cascades
    this.snap = [this.blank(), this.blank()]; this.pending = null; this.stage = 0; this.key = ''; this.HZ = 15;
  }
  blank() { return { t: -1e9, f: Array.from({ length: 6 }, () => new Float32Array(N * N)) }; }   // f: h0 dx0 dz0 h1 dx1 dz1
  setParams(sp) {                                 // recompute amplitudes when the weather has changed enough to matter
    const key = [sp.wind.alpha, sp.wind.peak, sp.wind.angle, sp.swell.scale, sp.swell.peak, sp.swell.angle].map(v => v.toFixed(3)).join(); if (key === this.key) return; this.key = key;
    for (let c = 0; c < 2; c++) {
      const { L, k0, k1 } = CASCADES[c], dk = 6.283185307179586 / L, h0 = this.h0[c], g = this.g[c];
      for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
        const n = j * M + i, kx = (i - HALF) * dk, kz = (j - HALF) * dk, k = Math.hypot(kx, kz);
        if (k < k0 || k >= k1 || i === 0 || j === 0) { h0[n * 2] = h0[n * 2 + 1] = 0; continue; }
        const w = Math.sqrt(G * k), th = Math.atan2(kz, kx), dw = G / (2 * w), E = spectrum(sp.wind, w, th) + spectrum(sp.swell, w, th), a = .5 * Math.sqrt(E * dw / k * dk * dk) * Math.exp(-k * k * 1e-4);   // so that the variance of the surface equals the integral of the spectrum
        h0[n * 2] = g[n * 2] * a; h0[n * 2 + 1] = g[n * 2 + 1] * a;
      }
    }
  }
  // one of three transforms: 0 -> h0 + i dx0, 1 -> dz0 + i h1, 2 -> dx1 + i dz1
  transform(t, which, S) {
    const re = this.re, im = this.im; re.fill(0); im.fill(0); t = t % LOOP;
    const add = (c, field, isIm) => {
      const h0 = this.h0[c], W = this.w[c], dk = 6.283185307179586 / CASCADES[c].L, chop = CHOP[c];
      for (let j = 1; j < M; j++) { const row = ((j - HALF) + N) % N * N, mj = M - j; for (let i = 1; i < M; i++) {
        const n = (j * M + i) * 2, m = (mj * M + (M - i)) * 2, ar = h0[n], ai = h0[n + 1], br = h0[m], bi = h0[m + 1]; if (ar === 0 && br === 0 && ai === 0 && bi === 0) continue;
        const ph = W[n >> 1] * t, c1 = Math.cos(ph), s1 = Math.sin(ph);
        let hr = ar * c1 - ai * s1 + br * c1 - bi * s1, hi = ar * s1 + ai * c1 - (br * s1 + bi * c1);   // h0 e^{iwt} + conj(h0(-k)) e^{-iwt}
        if (field) { const kx = (i - HALF) * dk, kz = (j - HALF) * dk, k = Math.hypot(kx, kz) || 1, q = (field === 1 ? kx : kz) / k * chop, r = hr; hr = -hi * q; hi = r * q; }   // i k/|k| h
        const o = row + ((i - HALF) + N) % N; if (isIm) { re[o] -= hi; im[o] += hr; } else { re[o] += hr; im[o] += hi; }
      } }
    };
    if (which === 0) { add(0, 0, false); add(0, 1, true); } else if (which === 1) { add(0, 2, false); add(1, 0, true); } else { add(1, 1, false); add(1, 2, true); }
    for (let r = 0; r < HALF; r++) { fftLine(re, im, r * N, 1); if (r) fftLine(re, im, (N - r) * N, 1); }   // only these rows hold waves
    for (let c = 0; c < N; c++) fftLine(re, im, c, N);
    S.f[which * 2].set(re); S.f[which * 2 + 1].set(im);
  }
  full(t, S) { for (let i = 0; i < 3; i++) this.transform(t, i, S); S.t = t; return S; }
  // call once a frame: keeps two snapshots around t and builds the next one a third at a time
  update(t) {
    const step = 1 / this.HZ, [a, b] = this.snap;
    if (t < a.t - 1e-6 || t > b.t + step * 1.5) { this.full(t, a); this.full(t + step, b); this.pending = null; }
    if (!this.pending) { this.pending = this.spare || this.blank(); this.spare = null; this.stage = 0; this.pending.t = this.snap[1].t + step; }
    if (this.stage < 3) this.transform(this.pending.t, this.stage++, this.pending);
    if (t > this.snap[1].t) { while (this.stage < 3) this.transform(this.pending.t, this.stage++, this.pending); this.spare = this.snap[0]; this.snap[0] = this.snap[1]; this.snap[1] = this.pending; this.pending = null; }
    this.t = t; const d = this.snap[1].t - this.snap[0].t; this.k = Math.min(1, Math.max(0, (t - this.snap[0].t) / d));
  }
  // displacement (x, y, z) of the water that rests at (x, z). a0, a1: how much of each band survives here (shallows)
  disp(x, z, out, a0 = 1, a1 = 1) {
    out[0] = out[1] = out[2] = 0; const A = this.snap[0].f, B = this.snap[1].f, k = this.k;
    for (let c = 0; c < 2; c++) {
      const at = c ? a1 : a0; if (at <= .001) continue; const L = CASCADES[c].L; let u = x / L * N, v = z / L * N; const iu = Math.floor(u), iv = Math.floor(v); u -= iu; v -= iv;
      const i0 = iu & 127, i1 = (iu + 1) & 127, j0 = (iv & 127) * N, j1 = ((iv + 1) & 127) * N, w00 = (1 - u) * (1 - v), w10 = u * (1 - v), w01 = (1 - u) * v, w11 = u * v, o = c * 3;
      for (let q = 0; q < 3; q++) { const a = A[o + q], b = B[o + q], va = a[j0 + i0] * w00 + a[j0 + i1] * w10 + a[j1 + i0] * w01 + a[j1 + i1] * w11, vb = b[j0 + i0] * w00 + b[j0 + i1] * w10 + b[j1 + i0] * w01 + b[j1 + i1] * w11; out[q === 0 ? 1 : q === 1 ? 0 : 2] += (va + (vb - va) * k) * at; }
    }
    return out;
  }
  // water height above a fixed point: undo the sideways motion by iteration
  height(x, z, a0 = 1, a1 = 1) { const d = this._d ||= [0, 0, 0]; let px = x, pz = z; for (let i = 0; i < 3; i++) { this.disp(px, pz, d, a0, a1); px = x - d[0]; pz = z - d[2]; } this.disp(px, pz, d, a0, a1); return d[1]; }
}
