// Procedural textures drawn on canvases: hardwood, asphalt, jerseys, banners, LED boards and logos.
// Nothing is downloaded, which keeps the game tiny and fast to start.
import * as THREE from 'three';

const cache = new Map();
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, opts = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = opts.aniso || 4;
  if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(opts.repeat[0], opts.repeat[1]); }
  return t;
}
function rand(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// Maple hardwood: long boards with grain, staggered joints and slight color variation.
export function hardwood(tone = 'maple', size = 1024) {
  const key = 'wood' + tone + size; if (cache.has(key)) return cache.get(key);
  const c = canvas(size, size), g = c.getContext('2d'), r = rand(7);
  const base = tone === 'dark' ? [150, 96, 52] : tone === 'old' ? [196, 140, 84] : [214, 166, 108];
  const boards = 16, bw = size / boards;
  for (let i = 0; i < boards; i++) {
    let y = 0;
    const off = r() * size;
    while (y < size) {
      const L = size * (0.35 + r() * 0.5);
      const v = (r() - 0.5) * 26;
      g.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.8},${base[2] + v * 0.6})`;
      g.fillRect(i * bw, (y + off) % size, bw, L);
      if ((y + off) % size + L > size) g.fillRect(i * bw, 0, bw, (y + off + L) % size);
      // grain
      g.globalAlpha = 0.09;
      for (let k = 0; k < 9; k++) {
        g.strokeStyle = r() < 0.5 ? '#5a3a1a' : '#fff4dd';
        g.lineWidth = 0.5 + r() * 1.2;
        g.beginPath(); const gx = i * bw + r() * bw; const y0 = (y + off) % size;
        g.moveTo(gx, y0); g.bezierCurveTo(gx + (r() - 0.5) * 6, y0 + L * 0.3, gx + (r() - 0.5) * 6, y0 + L * 0.6, gx + (r() - 0.5) * 4, y0 + L); g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(60,35,15,0.35)'; g.fillRect(i * bw, (y + off) % size, bw, 1.5);
      y += L;
    }
    g.fillStyle = 'rgba(70,40,18,0.45)'; g.fillRect(i * bw, 0, 1.2, size);
  }
  const t = tex(c, { aniso: 8 }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData.cached = true;
  cache.set(key, t); return t;
}

export function asphalt(size = 512) {
  const key = 'asphalt' + size; if (cache.has(key)) return cache.get(key);
  const c = canvas(size, size), g = c.getContext('2d'), r = rand(3);
  g.fillStyle = '#2e3236'; g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * 34; d[i] += v; d[i + 1] += v; d[i + 2] += v + 2; }
  g.putImageData(img, 0, 0);
  g.strokeStyle = 'rgba(15,15,15,0.5)'; g.lineWidth = 1.2;
  for (let k = 0; k < 6; k++) { g.beginPath(); let x = r() * size, y = r() * size; g.moveTo(x, y); for (let j = 0; j < 8; j++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
  const t = tex(c, { aniso: 8 }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData.cached = true;
  cache.set(key, t); return t;
}

// A jersey: team color with trim, number on the front and back (UV wraps around the torso).
export function jersey(primary, secondary, number, name, stripes) {
  const W = 512, H = 256, c = canvas(W, H), g = c.getContext('2d');
  if (stripes) {
    // referee: black and white vertical stripes
    for (let x = 0; x < W; x += 32) { g.fillStyle = (x / 32) % 2 ? '#111' : '#f2f2f2'; g.fillRect(x, 0, 32, H); }
    g.fillStyle = '#111'; g.fillRect(0, H - 14, W, 14);
    return tex(c);
  }
  const grad = g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, primary); grad.addColorStop(1, shade(primary, -0.12));
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  // side panels in the trim colour, and trim along the neck and armholes (top edge) and the hem
  g.fillStyle = secondary; g.globalAlpha = 0.9;
  for (const x of [118, 374]) g.fillRect(x, 0, 20, H);
  g.globalAlpha = 1; g.fillRect(0, 0, W, 10); g.fillRect(0, H - 8, W, 8);
  g.fillStyle = shade(primary, -0.25); g.fillRect(0, 10, W, 3);
  // athletic mesh: tiny holes in a grid
  g.fillStyle = 'rgba(0,0,0,0.13)';
  for (let y = 16; y < H - 10; y += 5) for (let x = (y / 5) % 2 ? 0 : 2.5; x < W; x += 5) g.fillRect(x, y, 1.6, 1.6);
  // fabric folds
  const fold = g.createLinearGradient(0, 0, W, 0);
  for (let k = 0; k <= 8; k++) fold.addColorStop(k / 8, k % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)');
  g.fillStyle = fold; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const light = /^#(f|e)/i.test(secondary);
  const num = (x, y, size) => {
    g.font = `900 ${size}px Impact, "Arial Black", sans-serif`;
    g.lineJoin = 'round'; g.lineWidth = size * 0.16; g.strokeStyle = light ? shade(primary, -0.45) : '#ffffff';
    g.strokeText(String(number), x, y); g.fillStyle = secondary; g.fillText(String(number), x, y);
  };
  num(W / 2, 150, 96);        // front
  num(0, 150, 108); num(W, 150, 108); // back (wraps at the seam)
  if (name) {
    g.font = 'bold 22px "Arial Black", Arial, sans-serif'; g.fillStyle = secondary;
    const n = name.toUpperCase().slice(0, 12); g.fillText(n, 0, 70); g.fillText(n, W, 70);
  }
  return tex(c);
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(r)},${f(gg)},${f(b)})`;
}

export function banner(lines, bg, fg, w = 256, h = 512) {
  const c = canvas(w, h), g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.fillRect(10, 10, w - 20, 4); g.fillRect(10, h - 14, w - 20, 4);
  g.textAlign = 'center'; g.fillStyle = fg;
  lines.forEach((l, i) => { g.font = `bold ${i === 0 ? 40 : 26}px Impact, "Arial Black", sans-serif`; g.fillText(l, w / 2, 80 + i * 56); });
  // pennant point
  return tex(c);
}

export function ledBoard(texts, colors, w = 2048, h = 64) {
  const c = canvas(w, h), g = c.getContext('2d');
  const seg = w / texts.length;
  texts.forEach((t, i) => {
    g.fillStyle = colors[i % colors.length]; g.fillRect(i * seg, 0, seg, h);
    g.fillStyle = '#fff'; g.font = 'bold 38px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(t, i * seg + seg / 2, h / 2 + 2);
  });
  // LED dot mask
  g.fillStyle = 'rgba(0,0,0,0.18)';
  for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
  for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h);
  const t = tex(c); t.wrapS = THREE.RepeatWrapping; return t;
}

export function centerLogo(text, sub, primary, secondary) {
  const c = canvas(512, 512), g = c.getContext('2d');
  g.clearRect(0, 0, 512, 512);
  g.beginPath(); g.arc(256, 256, 236, 0, Math.PI * 2); g.fillStyle = primary; g.globalAlpha = 0.88; g.fill(); g.globalAlpha = 1;
  g.lineWidth = 14; g.strokeStyle = secondary; g.stroke();
  g.fillStyle = secondary; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 120px Impact, "Arial Black", sans-serif'; g.fillText(text, 256, 236);
  g.font = 'bold 40px Arial, sans-serif'; g.fillText(sub, 256, 330);
  return tex(c);
}

export function scoreboardFace() {
  const c = canvas(512, 256); return { canvas: c, ctx: c.getContext('2d'), texture: tex(c) };
}

export function wallTexture(color, accent) {
  const c = canvas(512, 256), g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 512, 256);
  g.globalAlpha = 0.08; g.fillStyle = '#000';
  for (let y = 0; y < 256; y += 16) for (let x = (y / 16) % 2 ? 0 : 16; x < 512; x += 32) g.fillRect(x, y, 30, 14);
  g.globalAlpha = 1; g.fillStyle = accent; g.fillRect(0, 200, 512, 18);
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function chainLink() {
  const c = canvas(64, 64), g = c.getContext('2d');
  g.strokeStyle = 'rgba(190,195,200,0.9)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 32); g.lineTo(32, 0); g.lineTo(64, 32); g.lineTo(32, 64); g.closePath(); g.stroke();
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function windows(seed = 1) {
  const c = canvas(128, 256), g = c.getContext('2d'), r = rand(seed);
  g.fillStyle = '#0c1018'; g.fillRect(0, 0, 128, 256);
  for (let y = 8; y < 256; y += 14) for (let x = 6; x < 128; x += 14) { if (r() < 0.45) { g.fillStyle = r() < 0.7 ? '#ffd98a' : '#9fd1ff'; g.globalAlpha = 0.5 + r() * 0.5; g.fillRect(x, y, 8, 8); } }
  g.globalAlpha = 1; const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function basketballTexture() {
  if (cache.has('ball')) return cache.get('ball');
  const c = canvas(256, 128), g = c.getContext('2d');
  g.fillStyle = '#d4621f'; g.fillRect(0, 0, 256, 128);
  const img = g.getImageData(0, 0, 256, 128), d = img.data; const r = rand(11);
  for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * 30; d[i] += v; d[i + 1] += v * 0.5; }
  g.putImageData(img, 0, 0);
  g.strokeStyle = '#1b0f08'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.stroke();
  for (const x of [64, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
  g.beginPath(); for (let x = 0; x <= 256; x += 4) { const y = 64 + Math.sin(x / 256 * Math.PI * 2) * 40; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  const t = tex(c); t.userData.cached = true; cache.set('ball', t); return t;
}
export function disposeCached() { for (const t of cache.values()) t.dispose(); cache.clear(); }
