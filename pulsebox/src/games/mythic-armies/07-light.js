/* ---------- 2.5D light ----------
   The dragon is painted in four layers (far wing, body, near wing, front legs and heads). Each layer then gets a height map:
   a rounded volume grown from its silhouette, plus relief from its own painted detail (scale rows, plates, ink lines,
   membrane veins). Normals come from that height, and the layer is lit again by its world: a key light, sky fill from
   above, coloured bounce from the ground, a rim light from behind, glints on raised scales and horn ridges, and soft
   occlusion in the creases. Wings are lit as thin skin that the light shines through. All of it runs once per card, on
   plain typed arrays, and the result is cached with the art. */
const ENV_T = {
  volcano: ['#ffd8b0', '#5a2a30', '#ff6a1a', '#ffa040', 0.6], forge: ['#ffd0a0', '#4a2a20', '#ff7a2a', '#ffb060', 0.55],
  ashland: ['#ffd8c0', '#6a4a50', '#c0502a', '#ff9a60', 0.45], obsidian: ['#ffe0d0', '#3a2a40', '#ff5a2a', '#ff8a5a', 0.5],
  redmoon: ['#ffc8c0', '#5a1a2a', '#8a2a2a', '#ff6a6a', 0.4], apocalypse: ['#ffc8a0', '#4a1a10', '#ff5a10', '#ff8a3a', 0.6],
  glacier: ['#eaf6ff', '#7aa8d8', '#dff0ff', '#bfe8ff', 0.5], alpine: ['#f4f8ff', '#8ab0e0', '#e8f0ff', '#d0e8ff', 0.5],
  aurora: ['#e0fff4', '#3a6a8a', '#c8f0ff', '#7affd8', 0.35], storm: ['#dfe8ff', '#4a5a8a', '#5a6a8a', '#9ab8ff', 0.3],
  ocean: ['#e8f8ff', '#3a7aa8', '#2a8ab0', '#8ae8ff', 0.4], reef: ['#fff0e0', '#4aa8c0', '#2ab8d0', '#ffd0b0', 0.4],
  abyss: ['#a8e8ff', '#0a2a3a', '#0a3a4a', '#5ae8ff', 0.3], forest: ['#fff4d8', '#3a6a3a', '#3a5a2a', '#c8ff9a', 0.3],
  jungle: ['#fff8d0', '#2a6a3a', '#2a5a1a', '#b0ff80', 0.3], meadow: ['#fffae0', '#7ab0e0', '#6a9a3a', '#fff0a0', 0.35],
  bamboo: ['#f8ffe0', '#5a8a5a', '#4a7a3a', '#d8ffb0', 0.3], swamp: ['#e8f0c8', '#3a4a3a', '#3a4a2a', '#a8d878', 0.3],
  fogmarsh: ['#e0e8e0', '#5a6a6a', '#3a4a40', '#c0e0d0', 0.3], fungal: ['#f0e0ff', '#3a2a4a', '#5a3a6a', '#e09aff', 0.35],
  desert: ['#fff0d0', '#c89a6a', '#e0b070', '#ffd890', 0.5], canyon: ['#ffe8c8', '#b07050', '#c0703a', '#ffc080', 0.45],
  savanna: ['#fff0c8', '#d0a060', '#c09040', '#ffd080', 0.45], saltflat: ['#ffffff', '#a0b8d0', '#f0f0f0', '#ffffff', 0.55],
  sunrise: ['#fff0c0', '#e08a6a', '#d07a5a', '#ffd080', 0.4], skyland: ['#fffaf0', '#8ac0f0', '#d0e8ff', '#ffffff', 0.4],
  moonlit: ['#d8e0ff', '#2a3a6a', '#3a4a7a', '#c8d8ff', 0.3], cosmos: ['#e8e0ff', '#2a1a4a', '#3a2a6a', '#c8a8ff', 0.3],
  rift: ['#f0d8ff', '#2a0a3a', '#4a1a6a', '#e07aff', 0.35], arcane: ['#f0e0ff', '#3a2a6a', '#5a3a8a', '#c8a0ff', 0.35],
  crystal: ['#f8e8ff', '#4a3a7a', '#8a6ab0', '#ffc8ff', 0.4], hoard: ['#fff0c0', '#6a4a20', '#d0a030', '#ffe080', 0.55],
  clockwork: ['#ffe8c0', '#5a4020', '#a07030', '#ffc870', 0.45], ruins: ['#fff0d8', '#6a6a7a', '#8a7a6a', '#f0e0c0', 0.35],
  bones: ['#f0e8e0', '#4a4040', '#8a7a70', '#e8e0d0', 0.35], lantern: ['#ffe0b0', '#3a2a3a', '#a05a30', '#ffc070', 0.45],
  hive: ['#fff0b0', '#6a4a10', '#c09020', '#ffe070', 0.45], echo: ['#e8f0ff', '#4a5a7a', '#6a7a9a', '#c8d8ff', 0.3],
  inkwash: ['#f8f4ec', '#8a8a90', '#6a6a70', '#ffffff', 0.3], primeval: ['#fff6e0', '#2a5a6a', '#3a6a6a', '#c8fff8', 0.35]
};
function rgb01(h) { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
function envFor(cat, bg) {
  const e = ENV_T[bg] || ['#fff0dc', mix(cat.col || '#8090b0', '#8098c0', 0.5), cat.dark || '#303040', cat.glow || '#ffffff', 0.35];
  return { key: rgb01(e[0]), sky: rgb01(e[1]), gnd: rgb01(e[2]), rim: rgb01(e[3]), bounce: e[4] == null ? 0.35 : e[4] };
}
/* separable box blur on a float field; two passes approximate a gaussian */
function boxBlurF(src, w, h, r, passes) {
  r = Math.max(1, Math.round(r));
  let a = Float32Array.from(src), b = new Float32Array(src.length);
  const inv = 1 / (2 * r + 1);
  for (let p = 0; p < (passes || 2); p++) {
    for (let y = 0; y < h; y++) {
      const o = y * w; let s = 0;
      for (let k = -r; k <= r; k++) s += a[o + Math.min(w - 1, Math.max(0, k))];
      for (let x2 = 0; x2 < w; x2++) { b[o + x2] = s * inv; s += a[o + Math.min(w - 1, x2 + r + 1)] - a[o + Math.max(0, x2 - r)]; }
    }
    for (let x2 = 0; x2 < w; x2++) {
      let s = 0;
      for (let k = -r; k <= r; k++) s += b[Math.min(h - 1, Math.max(0, k)) * w + x2];
      for (let y = 0; y < h; y++) { a[y * w + x2] = s * inv; s += b[Math.min(h - 1, y + r + 1) * w + x2] - b[Math.max(0, y - r) * w + x2]; }
    }
  }
  return a;
}
/* distance from each inside pixel to the nearest outside one (chamfer 1 / 1.414, two sweeps) */
function insideDist(inside, w, h) {
  const D = new Float32Array(w * h), BIG = 1e6, S2 = 1.4142;
  for (let i = 0; i < D.length; i++) D[i] = inside[i] ? BIG : 0;
  for (let y = 0; y < h; y++) for (let x2 = 0; x2 < w; x2++) {
    const i = y * w + x2; if (!D[i]) continue;
    let v = D[i];
    if (x2 > 0) v = Math.min(v, D[i - 1] + 1); else v = Math.min(v, 1);
    if (y > 0) { v = Math.min(v, D[i - w] + 1); if (x2 > 0) v = Math.min(v, D[i - w - 1] + S2); if (x2 < w - 1) v = Math.min(v, D[i - w + 1] + S2); } else v = Math.min(v, 1);
    D[i] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x2 = w - 1; x2 >= 0; x2--) {
    const i = y * w + x2; if (!D[i]) continue;
    let v = D[i];
    if (x2 < w - 1) v = Math.min(v, D[i + 1] + 1); else v = Math.min(v, 1);
    if (y < h - 1) { v = Math.min(v, D[i + w] + 1); if (x2 < w - 1) v = Math.min(v, D[i + w + 1] + S2); if (x2 > 0) v = Math.min(v, D[i + w - 1] + S2); } else v = Math.min(v, 1);
    D[i] = v;
  }
  return D;
}
function alphaBox(d, W, H) {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y += 2) { const o = y * W * 4; for (let x2 = 0; x2 < W; x2 += 2) if (d[o + x2 * 4 + 3] > 6) { if (x2 < x0) x0 = x2; if (x2 > x1) x1 = x2; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  return x1 < 0 ? null : { x0, y0, x1, y1 };
}
/* re-light one painted layer. kind 'body' or 'wing'; o.union is the RGBA data of a layer underneath whose solid pixels count
   as part of this one, so a neck or leg melts into the torso it grows from instead of showing a seam. The broad volume is
   worked out at half resolution; the fine relief, the normals and the light at full resolution. */
function litLayer(ctx, kind, env, o) {
  o = o || {};
  const cv = ctx.canvas, W = cv.width, H = cv.height;
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  const bb = alphaBox(d, W, H);
  if (!bb) return img;
  const pad = Math.round(W * 0.03);
  const x0 = Math.max(0, bb.x0 - pad), y0 = Math.max(0, bb.y0 - pad);
  let w = Math.min(W, bb.x1 + pad + 2) - x0, h = Math.min(H, bb.y1 + pad + 2) - y0;
  w -= w % 2; h -= h % 2;
  if (w < 8 || h < 8) return img;
  const N = w * h, wing = kind === 'wing', U = o.union, w2 = w >> 1, h2 = h >> 1, N2 = w2 * h2;
  const A = new Float32Array(N), Lum = new Float32Array(N);
  let lsum = 0, lcnt = 0;
  for (let y = 0; y < h; y++) { let j = ((y + y0) * W + x0) * 4; for (let x2 = 0; x2 < w; x2++, j += 4) {
    const i = y * w + x2, a = d[j + 3] / 255; A[i] = a;
    if (a > 0.02) { const l = (d[j] * 0.299 + d[j + 1] * 0.587 + d[j + 2] * 0.114) / 255; Lum[i] = l; if (a > 0.5) { lsum += l; lcnt++; } }
  } }
  const Lmean = lcnt ? lsum / lcnt : 0.5;
  /* half resolution: coverage, the union coverage and luminance */
  const ins2 = new Uint8Array(N2), insU2 = U ? new Uint8Array(N2) : null, A2 = new Float32Array(N2), L2 = new Float32Array(N2);
  for (let y = 0; y < h2; y++) for (let x2 = 0; x2 < w2; x2++) {
    const i = y * 2 * w + x2 * 2, a = (A[i] + A[i + 1] + A[i + w] + A[i + w + 1]) * 0.25, k = y * w2 + x2;
    A2[k] = a; ins2[k] = a > 0.5 ? 1 : 0; L2[k] = (Lum[i] + Lum[i + 1] + Lum[i + w] + Lum[i + w + 1]) * 0.25;
    if (insU2) { const j = ((y * 2 + y0) * W + x2 * 2 + x0) * 4; insU2[k] = ins2[k] || U[j + 3] > 127 ? 1 : 0; }
  }
  /* the big form: a rounded profile from the distance to the silhouette edge (in full-resolution pixels) */
  const R = W * (wing ? 0.014 : 0.075) / 2, D = insideDist(ins2, w2, h2), DU = insU2 ? insideDist(insU2, w2, h2) : null;
  const hb2 = new Float32Array(N2);
  for (let k = 0; k < N2; k++) {
    let dd = Math.min(D[k], R), v = Math.sqrt(dd * (2 * R - dd));
    if (DU) { dd = Math.min(DU[k], R); v = v * 0.5 + Math.sqrt(dd * (2 * R - dd)) * 0.5; }
    hb2[k] = (wing ? v * 0.55 : v) * 2;
  }
  const Hb2 = boxBlurF(hb2, w2, h2, W * 0.003, 2), Lbig2 = boxBlurF(L2, w2, h2, W * 0.017, 2), Ab2 = boxBlurF(A2, w2, h2, W * 0.017, 2);
  const det2 = new Float32Array(N2); { const Lb2 = boxBlurF(L2, w2, h2, W * 0.0035, 1); for (let k = 0; k < N2; k++) det2[k] = A2[k] > 0.02 ? L2[k] - Lb2[k] : 0; }
  const kd = W * (wing ? 0.035 : 0.04);
  const hc2 = new Float32Array(N2); for (let k = 0; k < N2; k++) hc2[k] = Hb2[k] + det2[k] * kd;
  const Hbig2 = boxBlurF(hc2, w2, h2, W * 0.011, 2);
  /* full resolution: fine relief from the painting on top of the smooth volume */
  const Lb = boxBlurF(Lum, w, h, W * 0.005, 1), Ht = new Float32Array(N), det = new Float32Array(N);
  for (let y = 0; y < h; y++) {
    const fy = Math.min(h2 - 1.001, Math.max(0, (y - 0.5) / 2)), yi = fy | 0, ty = fy - yi;
    for (let x2 = 0; x2 < w; x2++) {
      const fx = Math.min(w2 - 1.001, Math.max(0, (x2 - 0.5) / 2)), xi = fx | 0, tx = fx - xi, k = yi * w2 + xi;
      const hv = (Hb2[k] * (1 - tx) + Hb2[k + 1] * tx) * (1 - ty) + (Hb2[k + w2] * (1 - tx) + Hb2[k + w2 + 1] * tx) * ty;
      const i = y * w + x2, dt = A[i] > 0.02 ? Lum[i] - Lb[i] : 0;
      det[i] = dt; Ht[i] = hv + dt * kd;
    }
  }
  const LX0 = LIGHT3[0], LY0 = LIGHT3[1], LZ0 = LIGHT3[2], lxy = Math.hypot(LX0, LY0) || 1;
  let hx = LX0, hy = LY0, hz = LZ0 + 1; { const m = Math.hypot(hx, hy, hz); hx /= m; hy /= m; hz /= m; }
  const K = env.key, SK = env.sky, G = env.gnd, RM = env.rim, kB = env.bounce;
  const mixAmt = o.amount == null ? 0.95 : o.amount, flatAmt = wing ? 0.3 : 0.8, aoK = 1 / (W * 0.026);
  const specK = (o.spec == null ? 1 : o.spec) * (wing ? 0.12 : 0.27);
  for (let y = 1; y < h - 1; y++) {
    const k0 = Math.min(h2 - 1, y >> 1) * w2;
    let j = ((y + y0) * W + x0 + 1) * 4;
    for (let x2 = 1; x2 < w - 1; x2++, j += 4) {
      const i = y * w + x2, a = A[i];
      if (a < 0.01) continue;
      const k = k0 + Math.min(w2 - 1, x2 >> 1);
      let nx = -(Ht[i + 1] - Ht[i - 1]) * 0.5, ny = -(Ht[i + w] - Ht[i - w]) * 0.5;
      const nm = 1 / Math.sqrt(nx * nx + ny * ny + 1); nx *= nm; ny *= nm; const nz = nm;
      const ndl = nx * LX0 + ny * LY0 + nz * LZ0;
      const diff = wing ? Math.max(0, (Math.abs(ndl) * 0.8 + ndl * 0.2 + 0.25) / 1.25) : Math.max(0, (ndl + 0.18) / 1.18);
      const sky = 0.55 + 0.45 * Math.max(-1, Math.min(1, -ny * 1.4));
      const bnc = Math.max(0, ny * 0.95 + 0.05) * kB;
      const e1 = 1 - nz, rimF = e1 * e1 * Math.max(0, 0.3 - (nx * LX0 + ny * LY0) / lxy) * (wing ? 0.5 : 1.3);
      const ao = Math.max(0.45, Math.min(1, 1 - (Hbig2[k] - Ht[i]) * aoK)), edgeAo = Math.min(1, 0.7 + Ab2[k] * 0.42);
      let nh = Math.max(0, nx * hx + ny * hy + nz * hz); nh *= nh; nh *= nh; nh *= nh; nh *= nh; nh *= nh;
      const sm = Math.max(0, Math.min(1.4, 0.3 + det[i] * 8)), spec = nh * specK * sm;
      const lb2 = Lbig2[k], fl = lb2 > 0.03 ? Math.max(0.6, Math.min(1.8, Lmean / lb2)) : 1, flat = 1 + (fl - 1) * flatAmt;
      const sh = ao * edgeAo;
      const r0 = d[j] / 255, g0 = d[j + 1] / 255, b0 = d[j + 2] / 255;
      const ar = Math.min(1, r0 * flat), ag = Math.min(1, g0 * flat), ab = Math.min(1, b0 * flat);
      const lr = K[0] * diff * 1.05 + SK[0] * sky * 0.26 + G[0] * bnc, lg = K[1] * diff * 1.05 + SK[1] * sky * 0.26 + G[1] * bnc, lbb = K[2] * diff * 1.05 + SK[2] * sky * 0.26 + G[2] * bnc;
      let or = ar * lr * sh + K[0] * spec + RM[0] * rimF * 0.8, og = ag * lg * sh + K[1] * spec + RM[1] * rimF * 0.8, ob = ab * lbb * sh + K[2] * spec + RM[2] * rimF * 0.8;
      if (wing) { const t = Math.max(0, Math.min(1, 0.55 - det[i] * 4)) * 0.22; or += ar * K[0] * t * 1.3; og += ag * K[1] * t * 1.3; ob += ab * K[2] * t * 1.3; }
      /* glowing things (eyes, runes, embers) keep their own light */
      const em = Math.max(0, Math.min(1, (0.92 - Lum[i]) / 0.16)), mA = mixAmt * em;
      d[j] = Math.min(255, (r0 + (or - r0) * mA) * 255);
      d[j + 1] = Math.min(255, (g0 + (og - g0) * mA) * 255);
      d[j + 2] = Math.min(255, (b0 + (ob - b0) * mA) * 255);
    }
  }
  ctx.putImageData(img, 0, 0, x0, y0, w, h);
  return img;
}
/* a soft shadow that one layer throws onto another, away from the key light */
function castShadow(onto, from, W, dist, blur, alpha) {
  const t = document.createElement('canvas'); t.width = onto.canvas.width; t.height = onto.canvas.height;
  const q = t.getContext('2d');
  for (const f of from) q.drawImage(f, 0, 0);
  q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgb(8,4,18)'; q.fillRect(0, 0, t.width, t.height);
  onto.save(); onto.setTransform(1, 0, 0, 1, 0, 0);
  onto.globalCompositeOperation = 'source-atop'; onto.globalAlpha = alpha; onto.filter = `blur(${Math.max(1, Math.round(blur))}px)`;
  onto.drawImage(t, -LIGHT3[0] * dist, -LIGHT3[1] * dist);
  onto.restore();
}
/* the four layers the dragon is painted into, each with the card's transform */
function dragonLayers(x) {
  const W = x.canvas.width, H = x.canvas.height, m = x.getTransform(), o = {};
  for (const k of ['fw', 'back', 'nw', 'front']) { const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d'); q.setTransform(m); o[k] = q; }
  return o;
}
/* light every layer, let the far wing recede into the air, throw the near wing's and the head's shadows onto the body,
   then stack them back into one painting */
function composeLit(x, LAY, c, world) { const g = composeLitGen(x, LAY, c, world); while (!g.next().done); }
function* composeLitGen(x, LAY, c, world) {
  const cat = CAT[c.cat] || CATS[0], env = envFor(cat, cat.bg), W = x.canvas.width, H = x.canvas.height;
  const bi = litLayer(LAY.back, 'body', env);
  yield;
  litLayer(LAY.front, 'body', env, { union: bi.data });
  yield;
  litLayer(LAY.nw, 'wing', env);
  litLayer(LAY.fw, 'wing', env, { amount: 0.8 });
  yield;
  const fw = LAY.fw; fw.save(); fw.setTransform(1, 0, 0, 1, 0, 0); fw.globalCompositeOperation = 'source-atop';
  fw.fillStyle = 'rgba(6,4,14,0.26)'; fw.fillRect(0, 0, W, H);
  fw.fillStyle = `rgba(${env.sky.map(v => Math.round(v * 255)).join(',')},0.16)`; fw.fillRect(0, 0, W, H); fw.restore();
  castShadow(LAY.back, [LAY.nw.canvas, LAY.front.canvas], W, W * 0.02, W * 0.012, 0.36);
  yield;
  castShadow(LAY.nw, [LAY.front.canvas], W, W * 0.016, W * 0.01, 0.28);
  yield;
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
  /* the far wing is further away: a little smaller about its shoulder, so the pair reads in perspective */
  if (LAY.farRoot) { const m = LAY.fw.getTransform(), rx = m.a * LAY.farRoot[0] + m.e, ry = m.d * LAY.farRoot[1] + m.f; x.save(); x.translate(rx, ry); x.scale(0.9, 0.95); x.translate(-rx, -ry); x.drawImage(LAY.fw.canvas, 0, 0); x.restore(); }
  else x.drawImage(LAY.fw.canvas, 0, 0);
  for (const k of ['back', 'nw', 'front']) x.drawImage(LAY[k].canvas, 0, 0);
  x.restore();
}
