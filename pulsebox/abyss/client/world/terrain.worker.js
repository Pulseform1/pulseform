import { makeWorld } from '../../shared/world.js';
import { buildTile } from './terrain-build.js'; import { scatterCell } from './scatter.js';
const W = makeWorld();
self.onmessage = e => { const m = e.data;
  if (m.k === 'tile') { const t = buildTile(W, m.x, m.z, m.size, m.n); self.postMessage({ id: m.id, ...t }, [t.P.buffer, t.N.buffer, t.G.buffer]); }
  else if (m.k === 'scatter') self.postMessage({ id: m.id, d: scatterCell(W, m.cx, m.cz, m.size, m.layer) });
  else if (m.k === 'map') {   // a chart of the sea bed: lighter is shallower, with contour lines
    const n = m.n, st = m.size / n, a = new Uint8ClampedArray(n * n * 4), H = new Float32Array((n + 1) * (n + 1)), g = {}, X = i => m.x + (i - n / 2) * st, Z = j => m.z + (j - n / 2) * st; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) H[j * (n + 1) + i] = W.height(X(i), Z(j)); const step = h => h > -60 ? 10 : 50, C = [[10, 176, 206, 198], [25, 120, 178, 180], [45, 72, 140, 154], [90, 42, 100, 124], [170, 25, 68, 94], [300, 13, 42, 64]];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * (n + 1) + i, h = H[q], d = -h, hx = H[q + 1], hz = H[q + n + 1], sl = Math.hypot(hx - h, hz - h) / st; let k = 0; while (k < C.length - 2 && d > C[k + 1][0]) k++; const A = C[k], B = C[k + 1], t = Math.max(0, Math.min(1, (d - A[0]) / (B[0] - A[0]))); let c = [1, 2, 3].map(e => A[e] + (B[e] - A[e]) * t); const sh = Math.max(.72, Math.min(1.25, 1 + ((h - hx) + (h - hz)) / st * .35)); W.ground(X(i), Z(j), h, sl, g); c = c.map((v, e) => (v + ([206, 128, 112][e] - v) * g.reef * .30 + ([70, 150, 90][e] - v) * g.grass * .35) * sh); const s = step(h); if (Math.floor(h / s) !== Math.floor(hx / s) || Math.floor(h / s) !== Math.floor(hz / s)) c = c.map(v => v * .80); a.set([c[0], c[1], c[2], 255], (j * n + i) * 4); }
    self.postMessage({ id: m.id, d: a }, [a.buffer]); }
};
