/* Critter Breeder draft: the UI kit. Chunky notched pixel panels, outlined pixel text, slab buttons, icons. */
'use strict';
const HF = px => `${px}px "Press Start 2P", monospace`, BF = px => `bold ${px}px "Pixelify Sans", monospace`;
const INK = '#0c0816', GOLD = '#ffd23f';
// a rectangle with its corners notched by n pixels
function notch(g, x, y, w, h, n, c) { g.fillStyle = c; g.fillRect(x + n, y, w - n * 2, h); g.fillRect(x, y + n, w, h - n * 2); if (n >= 8) { g.fillRect(x + n / 2, y + n / 2, w - n, h - n); } }
// a panel: ink outline, a coloured edge with a light top, a fill
function box(g, x, y, w, h, o = {}) {
  const e = o.edge || '#6a4ab0', f = o.fill || '#221838';
  if (o.sh !== false) { g.fillStyle = 'rgba(0,0,0,.45)'; notch(g, x + 6, y + 8, w, h, 8, 'rgba(0,0,0,.45)'); }
  notch(g, x - 4, y - 4, w + 8, h + 8, 8, INK); notch(g, x, y, w, h, 4, e);
  g.fillStyle = shade(e, .35); g.fillRect(x + 4, y, w - 8, 4); g.fillStyle = shade(e, -.35); g.fillRect(x + 4, y + h - 4, w - 8, 4);
  notch(g, x + 6, y + 6, w - 12, h - 12, 4, f);
  if (o.grad !== false) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,.07)'); gr.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = gr; g.fillRect(x + 6, y + 6, w - 12, h - 12); }
}
// text with a pixel outline and a drop shadow
function tx(g, s, x, y, font, c, al = 'center', ol = 4, sh = true) {
  g.font = font; g.textAlign = al; g.textBaseline = 'middle';
  if (sh && ol) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(s, x, y + ol + 2); }
  if (ol) { g.fillStyle = INK; for (let dx = -ol; dx <= ol; dx += ol) for (let dy = -ol; dy <= ol; dy += ol) if (dx || dy) g.fillText(s, x + dx, y + dy); }
  g.fillStyle = c; g.fillText(s, x, y);
}
// a slab button: a raised block with a lip below
function btn(g, x, y, w, h, label, c, o = {}) {
  notch(g, x - 4, y - 4, w + 8, h + 12, 8, INK); notch(g, x, y + 4, w, h + 4, 4, shade(c, -.45)); notch(g, x, y, w, h, 4, c);
  g.fillStyle = shade(c, .4); g.fillRect(x + 4, y + 4, w - 8, 4); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x + 4, y + 8, w - 8, h / 2 - 8);
  tx(g, label, x + w / 2 + (o.dx || 0), y + h / 2 + 2, o.font || HF(18), o.tc || '#ffffff', 'center', 3, false);
}
function crunchSmall(w, h, draw, ol) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true }); draw(x); crunch(x, w, h, { ol }); return cv; }
const ICON = {};
function icon(k) {
  if (ICON[k]) return ICON[k];
  const D = {
    fire: x => { fp(x, [[8, 1], [13, 8], [13, 12], [10, 15], [5, 15], [2, 12], [3, 7], [6, 9]], '#ff7a2a'); fp(x, [[8, 7], [11, 11], [9, 14], [6, 14], [5, 11]], '#ffe066'); },
    tide: x => { fp(x, [[8, 1], [13, 9], [12, 13], [8, 15], [4, 13], [3, 9]], '#3ab8ff'); ell(x, 6, 10, 1.4, 2, '#e8ffff'); },
    leaf: x => { ell(x, 8, 8, 7, 3.6, '#5ae05a', -.8); sk(x, [[3, 13], [12, 4]], '#1a5a1a', 1); },
    storm: x => fp(x, [[10, 1], [3, 9], [8, 9], [5, 15], [13, 6], [8, 6]], '#ffe23a'),
    stone: x => { fp(x, [[3, 13], [2, 8], [6, 3], [11, 3], [14, 8], [13, 13]], '#c09070'); fp(x, [[6, 3], [11, 3], [9, 7], [5, 7]], '#e8c8a0'); },
    frost: x => { for (const a of [0, 1.047, 2.094]) sk(x, [[8 - Math.cos(a) * 6.5, 8 - Math.sin(a) * 6.5], [8 + Math.cos(a) * 6.5, 8 + Math.sin(a) * 6.5]], '#bff4ff', 2); ell(x, 8, 8, 2, 2, '#ffffff'); },
    shadow: x => { ell(x, 8, 8, 6.5, 6.5, '#a05aff'); ell(x, 11, 6, 5.5, 5.5, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; ell(x, 11, 6, 5, 5, '#000'); x.globalCompositeOperation = 'source-over'; },
    light: x => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; sk(x, [[8 + Math.cos(a) * 4, 8 + Math.sin(a) * 4], [8 + Math.cos(a) * 7, 8 + Math.sin(a) * 7]], '#fff2a8', 1.6); } ell(x, 8, 8, 3.6, 3.6, '#ffe066'); },
    coin: x => { ell(x, 8, 8, 6.6, 6.6, '#ffc23a'); ell(x, 8, 8, 4.6, 4.6, '#ffe066'); rr(x, 7, 5, 2, 6, '#c8801a', .5); },
    shard: x => { fp(x, [[8, 1], [13, 6], [8, 15], [3, 6]], '#ff7ae0'); fp(x, [[8, 1], [13, 6], [8, 15]], '#a05aff'); fp(x, [[8, 1], [5, 6], [8, 7]], '#ffe0f8'); },
    star: x => fp(x, Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3 : 7; return [8 + Math.cos(a) * r, 8.6 + Math.sin(a) * r]; }), '#ffd23f'),
    stare: x => fp(x, Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3 : 7; return [8 + Math.cos(a) * r, 8.6 + Math.sin(a) * r]; }), '#3a2a52'),
    tower: x => { rr(x, 4, 4, 8, 11, '#8a8aa8'); for (const q of [4, 7, 10]) rr(x, q, 2, 2, 3, '#8a8aa8'); rr(x, 7, 10, 2, 5, '#2a1a3a'); },
    up: x => { fp(x, [[8, 2], [14, 9], [10, 9], [10, 14], [6, 14], [6, 9], [2, 9]], '#5ae07a'); },
    plus: x => { rr(x, 6, 2, 4, 12, '#3ab8ff'); rr(x, 2, 6, 12, 4, '#3ab8ff'); },
    dna: x => { sk(x, [[4, 2], [12, 6], [4, 10], [12, 14]], '#ff7ae0', 1.6); sk(x, [[12, 2], [4, 6], [12, 10], [4, 14]], '#7affea', 1.6); },
    heart: x => { ell(x, 5.4, 6, 3.4, 3.4, '#ff5aa8'); ell(x, 10.6, 6, 3.4, 3.4, '#ff5aa8'); fp(x, [[2.2, 7.4], [13.8, 7.4], [8, 14]], '#ff5aa8'); },
    lock: x => { x.strokeStyle = '#c0c8d8'; x.lineWidth = 2; x.beginPath(); x.arc(8, 7, 3.4, Math.PI, 0); x.stroke(); rr(x, 3, 7, 10, 8, '#ffd23f', 1); rr(x, 7, 9, 2, 3, '#7a4a08'); },
  };
  return ICON[k] = crunchSmall(16, 16, D[k]);
}
const ico = (g, k, x, y, s) => { g.imageSmoothingEnabled = false; g.drawImage(icon(k), x - 8 * s, y - 8 * s, 16 * s, 16 * s); };
// light rays turning around a point
function rays(g, cx, cy, c, n, r, t, a = .2) { g.save(); g.translate(cx, cy); g.rotate(t); g.fillStyle = c; g.globalAlpha = a; for (let i = 0; i < n; i++) { g.rotate(TAU / n); g.beginPath(); g.moveTo(0, 0); g.lineTo(r, -r * .09); g.lineTo(r, r * .09); g.closePath(); g.fill(); } g.restore(); }
// pixel sparkles: plus shapes
function spark(g, x, y, s, c) { g.fillStyle = c; g.fillRect(x - s / 2, y - s * 2, s, s * 4); g.fillRect(x - s * 2, y - s / 2, s * 4, s); g.fillStyle = '#ffffff'; g.fillRect(x - s / 2, y - s / 2, s, s); }
function stars(g, n, seed, y1, cols = ['#ffffff', '#bfe8ff', '#ffe8a8']) { const R = mulberry(seed); for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = .3 + R() * .7; const s = R() < .15 ? 4 : 2; g.fillRect(Math.floor(R() * 320) * 4, Math.floor(R() * y1 / 4) * 4, s, s); } g.globalAlpha = 1; }
// a tier tag: a small coloured plate
// a tier's colour as a fill: the top tiers shine with a gradient across (x, w)
function tierFill(g, T, x, w) { if (!T.grad) return T.c; const gr = g.createLinearGradient(x, 0, x + w, 0); T.grad.forEach((c, i) => gr.addColorStop(i / (T.grad.length - 1), c)); return gr; }
function tierTag(g, t, x, y, al = 'center', sz = 12) { const T = TIERS[t]; g.font = HF(sz); const w = g.measureText(T.n).width + 24, X = al === 'center' ? x - w / 2 : x; notch(g, X - 3, y - 3, w + 6, sz + 18, 4, INK); notch(g, X, y, w, sz + 12, 3, tierFill(g, T, X, w)); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(X + 3, y, w - 6, 3); tx(g, T.n, X + w / 2, y + sz / 2 + 7, HF(sz), INK, 'center', 0, false); return w; }
// a stat bar in chunky segments
function statBar(g, x, y, w, v, max, c, lab) { tx(g, lab, x, y + 9, HF(12), '#c8b8e8', 'left', 0, false); const bx = x + 70, bw = w - 140; notch(g, bx - 3, y - 3, bw + 6, 24, 3, INK); g.fillStyle = '#2a2040'; g.fillRect(bx, y, bw, 18); const f = Math.round(bw * Math.min(1, v / max) / 8) * 8; g.fillStyle = c; g.fillRect(bx, y, f, 18); g.fillStyle = shade(c, .4); g.fillRect(bx, y, f, 4); g.fillStyle = INK; for (let i = 8; i < f; i += 8) g.fillRect(bx + i - 1, y + 4, 1, 14); tx(g, String(v), x + w, y + 10, HF(14), '#ffffff', 'right', 3, false); }
