import { makeWorld } from '../../shared/world.js';
import { buildTile, buildWindow } from './terrain-build.js';
import { scatterCell } from './scatter.js';
const W = makeWorld();
self.onmessage = e => { const m = e.data;
  if (m.k === 'tile') { const t = buildTile(W, m.x, m.z, m.size, m.n); self.postMessage({ id: m.id, ...t }, [t.P.buffer, t.N.buffer, t.G.buffer]); }
  else if (m.k === 'window') { const d = buildWindow(W, m.x, m.z, m.size, m.n); self.postMessage({ id: m.id, d }, [d.buffer]); }
  else if (m.k === 'map') {   // a chart: land by height, sea by depth bands
    const n = m.n, st = m.size / n, a = new Uint8ClampedArray(n * n * 4), H = new Float32Array((n + 1) * (n + 1)), g = {}; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) H[j * (n + 1) + i] = W.height(m.x + (i - n / 2) * st, m.z + (j - n / 2) * st);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = j * (n + 1) + i, h = H[q], sh = Math.max(.6, Math.min(1.3, 1 - ((H[q + 1] - h) + (H[q + n + 1] - h)) / st * .55)); let c; if (h > 0) { W.ground(m.x + (i - n / 2) * st, m.z + (j - n / 2) * st, h, 0, g); c = [226, 211, 172].map((v, k) => v + ([92, 126, 78][k] - v) * g.jungle * .9); const e = h % 10 < st * .12 && h > 5 ? .86 : 1; c = c.map(v => v * sh * e); if (h < .9) c = [240, 228, 196]; } else { const d = -h, b = d < 2 ? 0 : d < 5 ? 1 : d < 11 ? 2 : d < 22 ? 3 : d < 60 ? 4 : d < 200 ? 5 : 6; c = [[120, 200, 196], [82, 170, 176], [52, 136, 152], [35, 105, 126], [24, 80, 102], [16, 58, 79], [10, 40, 58]][b]; W.ground(m.x + (i - n / 2) * st, m.z + (j - n / 2) * st, h, 0, g); if (g.reef > .4) c = c.map((v, k) => v + ([176, 132, 104][k] - v) * .28); } a.set([c[0], c[1], c[2], 255], (j * n + i) * 4); }
    self.postMessage({ id: m.id, d: a }, [a.buffer]); }
  else if (m.k === 'scatter') { const d = scatterCell(W, m.cx, m.cz, m.size, m.layer); self.postMessage({ id: m.id, d }); }
};
