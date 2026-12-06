  /* ===== the UI kit, effect shapes and the town art ===== */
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
      egg: x => { fp(x, [[8, 1], [13, 6], [14, 11], [11, 15], [5, 15], [2, 11], [3, 6]], '#fff2dc'); ell(x, 6, 6, 1.2, 2, '#ffffff'); ell(x, 10, 11, 1.6, 1.2, '#ff9ac8'); },
      clover: x => { for (const [a, b] of [[5, 5], [11, 5], [5, 10], [11, 10]]) ell(x, a, b, 3.4, 3.4, '#4ac05a'); ell(x, 8, 7.5, 2, 2, '#7ae07a'); sk(x, [[8, 9], [10, 15]], '#2a7a2a', 1.4); },
      crown: x => { fp(x, [[2, 13], [1, 4], [5, 8], [8, 2], [11, 8], [15, 4], [14, 13]], '#ffc23a'); rr(x, 2, 11, 12, 3, '#e8901a', .5); ell(x, 8, 9, 1.4, 1.4, '#ff3a6a'); ell(x, 4.5, 10, 1, 1, '#3ab8ff'); ell(x, 11.5, 10, 1, 1, '#5ae07a'); },
      wild: x => { const C2 = ['#ff3a3a', '#ffb43a', '#ffe23a', '#5ae07a', '#3ab8ff', '#b05aff']; for (let i = 0; i < 6; i++) { x.fillStyle = C2[i]; x.beginPath(); x.moveTo(8, 8); x.arc(8, 8, 7, i * TAU / 6, (i + 1) * TAU / 6); x.fill(); } ell(x, 8, 8, 3.4, 3.4, '#ffffff'); fp(x, [[6, 6.6], [7, 9.6], [8, 7.6], [9, 9.6], [10, 6.6]], '#3a1a5a'); },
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

  const CIR = (L, x, y, r, c) => { L.fillStyle = c; L.beginPath(); L.arc(x, y, Math.max(.6, r), 0, TAU); L.fill(); };

  const Ln = (L, pts, c, w) => sk(L, pts, c, w);

  function starShape(L, x, y, r1, r2, n, c, rot = 0, R) { L.fillStyle = c; L.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? r2 : r1 * (R ? .75 + R() * .5 : 1); i ? L.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : L.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } L.closePath(); L.fill(); }

  function ring(L, x, y, r, w, c, sq = 1) { L.strokeStyle = c; L.lineWidth = w; L.beginPath(); L.ellipse(x, y, r, r * sq, 0, 0, TAU); L.stroke(); }

  function debris(L, R, x, y, n, cols, sp, up = 0) { for (let i = 0; i < n; i++) { const a = R() * TAU, d = sp * (.3 + R() * .7), s = R() < .3 ? 2 : 1; L.fillStyle = cols[i % cols.length]; L.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d * .7 - up * R()), s, s); } }

  function smoke(L, R, x, y, n, r, c) { for (let i = 0; i < n; i++) { const a = R() * TAU, d = r * (.4 + R() * .8); CIR(L, x + Math.cos(a) * d, y + Math.sin(a) * d * .6 - r * .3, r * (.3 + R() * .35), c); } }

  function explode(L, R, x, y, r, cols, o = {}) {
    if (o.smoke) smoke(DK, R, x, y - r * .3, 9, r * .9, o.smoke);
    starShape(L, x, y, r * 1.35, r * .55, 9, cols[0], R() * 2, R); starShape(L, x, y, r * 1.05, r * .48, 9, cols[1], R() * 2, R); CIR(L, x, y, r * .62, cols[2]); CIR(L, x, y, r * .34, cols[3]);
    ring(L, x, y, r * 1.7, 1, cols[1], .55); ring(L, x, y, r * 2.2, 1, cols[0], .4);
    for (let i = 0; i < 10; i++) { const a = R() * TAU, d1 = r * 1.2, d2 = r * (1.8 + R()); Ln(L, [[x + Math.cos(a) * d1, y + Math.sin(a) * d1], [x + Math.cos(a) * d2, y + Math.sin(a) * d2]], cols[i % 2 ? 1 : 3], 1); }
    debris(L, R, x, y, 22, [cols[1], cols[3], '#ffffff'], r * 2.6, r);
  }

  function fireball(L, R, x0, y0, x1, y1) {
    for (let i = 0; i < 34; i++) { const f = i / 34, x = x1 + (x0 - x1) * f + (R() - .5) * 8 * f, y = y1 + (y0 - y1) * f + (R() - .5) * 8 * f, r = (1 - f) * 7 + .8; CIR(L, x, y, r, f < .2 ? '#fff2a8' : f < .45 ? '#ffb43a' : f < .75 ? '#ff5a1a' : '#8a1a10'); }
    CIR(L, x1, y1, 9, '#ff5a1a'); CIR(L, x1, y1, 6.6, '#ffb43a'); CIR(L, x1, y1, 4, '#fff2a8'); CIR(L, x1 + 1, y1 - 1, 2, '#ffffff');
  }

  function bolt(L, R, x0, y0, x1, y1, c, br = 3, w = 3) {
    const pts = [[x0, y0]], n = 9; for (let i = 1; i < n; i++) pts.push([x0 + (x1 - x0) * i / n + (R() - .5) * 14, y0 + (y1 - y0) * i / n + (R() - .5) * 6]); pts.push([x1, y1]);
    Ln(L, pts, c, w); Ln(L, pts, '#ffffff', 1);
    for (let b = 0; b < br; b++) { const k = 2 + Math.floor(R() * (n - 3)), [bx, by] = pts[k], q = [[bx, by]]; let cx = bx, cy = by; for (let j = 0; j < 3; j++) { cx += (R() - .3) * 12; cy += 5 + R() * 6; q.push([cx, cy]); } Ln(L, q, c, 1.6); Ln(L, q, '#ffffff', .8); }
  }

  function iceSpikes(L, R, x, y, n, h) { for (let i = 0; i < n; i++) { const dx = (i - (n - 1) / 2) * 6 + (R() - .5) * 3, hh = h * (.5 + R() * .6) * (1 - Math.abs(i - (n - 1) / 2) / n), lean = (i - (n - 1) / 2) * .9; const b = x + dx; Pl(L, [[b - 3.4, y], [b + lean, y - hh], [b + 3.4, y]], '#5ab8e8'); Pl(L, [[b, y], [b + lean, y - hh], [b + 3.4, y]], '#e8ffff'); Ln(L, [[b - 1, y - 2], [b + lean * .7, y - hh * .7]], '#ffffff', .7); } debris(L, R, x, y - h * .5, 16, ['#e8ffff', '#a8f0ff'], h, 6); }

  const Pl = (L, pts, c) => fp(L, pts, c);

  function rend(L, x, y, s, c1, c2) { for (let i = 0; i < 3; i++) { const ox = x + (i - 1) * 7 * s, oy = y + (i - 1) * 2; L.fillStyle = c1; L.beginPath(); L.moveTo(ox - 12 * s, oy - 20 * s); L.quadraticCurveTo(ox + 6 * s, oy - 2 * s, ox + 2 * s, oy + 22 * s); L.quadraticCurveTo(ox + 2 * s, oy - 2 * s, ox - 12 * s, oy - 20 * s); L.fill(); L.strokeStyle = c2; L.lineWidth = 1; L.beginPath(); L.moveTo(ox - 11 * s, oy - 19 * s); L.quadraticCurveTo(ox + 5 * s, oy - 2 * s, ox + 2 * s, oy + 21 * s); L.stroke(); } }

  function pillar(L, R, x, y, w, top = 0) { L.fillStyle = '#ffe066'; L.fillRect(x - w, top, w * 2, y - top); L.fillStyle = '#fff6c8'; L.fillRect(x - w * .6, top, w * 1.2, y - top); L.fillStyle = '#ffffff'; L.fillRect(x - w * .25, top, w * .5, y - top); for (let i = 0; i < 4; i++) ring(L, x, y - 4 - i * 14, w * (1.4 + i * .3), 1, i % 2 ? '#ffffff' : '#ffe066', .3); ring(L, x, y, w * 3, 1.5, '#ffe066', .3); for (let i = 0; i < 14; i++) { const px = x + (R() - .5) * w * 6, py = y - R() * 70; L.fillStyle = '#ffffff'; L.fillRect(px | 0, py | 0, 1, 3); L.fillRect((px | 0) - 1, (py | 0) + 1, 3, 1); } }

  function geyser(L, R, x, y, h) { Pl(L, [[x - 10, y], [x - 6, y - h], [x + 6, y - h], [x + 10, y]], '#1a7ad0'); Pl(L, [[x - 6, y], [x - 3, y - h], [x + 3, y - h], [x + 6, y]], '#5ad0ff'); Pl(L, [[x - 2, y], [x - 1, y - h], [x + 1, y - h], [x + 2, y]], '#e8ffff'); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .45; CIR(L, x + Math.cos(a) * 12, y - h + Math.sin(a) * 8, 3 - Math.abs(i - 3) * .3, i % 2 ? '#5ad0ff' : '#e8ffff'); } ring(L, x, y, 16, 1.5, '#5ad0ff', .3); ring(L, x, y, 24, 1, '#e8ffff', .3); debris(L, R, x, y - h, 26, ['#e8ffff', '#5ad0ff', '#2ab8ff'], 30, 10); }

  function vines(L, R, x, y, s) { for (const [dx, h, cur] of [[-10, 30, 1], [-2, 40, -1], [8, 34, 1]]) { const pts = []; for (let i = 0; i <= 8; i++) pts.push([x + dx + Math.sin(i * .9) * 5 * cur, y - h * i / 8]); Ln(L, pts, '#1a5a1a', 3.4); Ln(L, pts, '#5ae03a', 1.6); for (let i = 2; i < 8; i += 2) { const [px, py] = pts[i]; Pl(L, [[px, py], [px + 4 * cur, py - 2], [px + 1, py + 1]], '#f0e4c8'); } } for (let i = 0; i < 8; i++) { const a = R() * TAU, d = 14 + R() * 18; L.save(); L.translate(x + Math.cos(a) * d, y - 20 + Math.sin(a) * d * .7); L.rotate(a); Pl(L, [[-4, 0], [0, -1.6], [4, 0], [0, 1.6]], i % 2 ? '#c8ff3a' : '#5ae03a'); L.restore(); } }

  function boulder(L, R, x, y) { for (let i = 0; i < 6; i++) Pl(L, [[x - 28 + i * 9, y], [x - 24 + i * 9 + (R() - .5) * 4, y - 8 - R() * 10], [x - 19 + i * 9, y]], i % 2 ? '#7a5a3e' : '#a07a52'); Pl(L, [[x - 12, y - 20], [x - 14, y - 34], [x - 4, y - 44], [x + 10, y - 42], [x + 15, y - 30], [x + 10, y - 18]], '#6a5040'); Pl(L, [[x - 12, y - 32], [x - 4, y - 42], [x + 6, y - 40], [x, y - 32]], '#a08060'); Ln(L, [[x - 2, y - 36], [x + 4, y - 26], [x + 1, y - 20]], '#2a1a10', 1); Ln(L, [[x - 40, y + 1], [x - 20, y - 1], [x - 10, y + 2], [x + 12, y], [x + 26, y + 2], [x + 42, y]], '#2a1a10', 1); smoke(DK, R, x, y - 4, 10, 14, '#4a382c'); smoke(DK, R, x, y - 8, 6, 9, '#6a5444'); debris(L, R, x, y - 16, 30, ['#c8a070', '#6a5040', '#e8d8b8'], 34, 16); ring(L, x, y, 30, 1.5, '#e0903a', .25); }

  function speed(L, R, x0, y0, x1, y1, n, c, len) { for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0); L.fillStyle = c; L.fillRect(x | 0, y | 0, len * (.4 + R() * .6) | 0, 1); } }

  function stamp(g, s, x, y, rot, font, c, edge, fill) { g.save(); g.translate(x, y); g.rotate(rot); g.font = font; const w = g.measureText(s).width + 40; box(g, -w / 2, -30, w, 60, { edge, fill, sh: false }); tx(g, s, 0, 3, font, c, 'center', 3); g.restore(); }

  function dmg(g, s, x, y, sz, c, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); tx(g, s, 0, 0, HF(sz), c, 'center', Math.round(sz / 7)); g.restore(); }

  function arena(g) {
    const bg = g.createLinearGradient(0, 0, 0, 720); bg.addColorStop(0, '#15102a'); bg.addColorStop(1, '#07050e'); g.fillStyle = bg; g.fillRect(-40, -40, 1360, 800);
    g.fillStyle = '#231d3c'; for (let y = 0; y < 440; y += 32) for (let x = (y / 32 % 2) * 48 - 96; x < 1340; x += 96) g.fillRect(x + 2, y + 2, 92, 28); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-40, -40, 1360, 480);
    for (const a of [120, 640, 1160]) { g.fillStyle = '#5a1430'; g.fillRect(a - 40, 60, 80, 170); fp(g, [[a - 40, 230], [a + 40, 230], [a, 260]], '#5a1430'); g.fillStyle = '#c8a030'; g.fillRect(a - 40, 60, 80, 8); ico(g, 'tower', a, 140, 3); }
    for (const a of [380, 900]) { g.fillStyle = '#3a2a1a'; g.fillRect(a - 6, 220, 12, 40); fp(g, [[a - 14, 220], [a, 180], [a + 14, 220]], '#ff9a2a'); fp(g, [[a - 7, 220], [a, 196], [a + 7, 220]], '#fff2a8'); const rg = g.createRadialGradient(a, 205, 5, a, 205, 140); rg.addColorStop(0, 'rgba(255,160,60,.3)'); rg.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = rg; g.fillRect(a - 140, 65, 280, 280); }
    const fl = g.createLinearGradient(0, 440, 0, 720); fl.addColorStop(0, '#302848'); fl.addColorStop(1, '#100c1e'); g.fillStyle = fl; g.fillRect(-40, 440, 1360, 320); g.fillStyle = 'rgba(255,255,255,.05)'; for (let x = -400; x < 1700; x += 120) { g.beginPath(); g.moveTo(640 + (x - 640) * .35, 440); g.lineTo(x, 760); g.lineTo(x + 4, 760); g.lineTo(640 + (x - 640) * .35 + 2, 440); g.fill(); } g.fillRect(-40, 440, 1360, 4);
  }

  function hpbar(g, c, x, y, f, col) { notch(g, x - 64, y - 4, 128, 24, 3, INK); g.fillStyle = '#2a2040'; g.fillRect(x - 60, y, 120, 16); g.fillStyle = col; g.fillRect(x - 60, y, Math.round(120 * f / 4) * 4, 16); g.fillStyle = shade(col, .4); g.fillRect(x - 60, y, Math.round(120 * f / 4) * 4, 4); ico(g, ELEM[c.el].k, x - 80, y + 8, 1.5); }

  const lowres = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d', { willReadFrequently: true })]; };

  const blit = (g, cv, x, y, s) => { g.imageSmoothingEnabled = false; g.drawImage(cv, x, y, cv.width * s, cv.height * s); };

  function bld(w, h, draw) { return crunchSmall(w, h, draw); }

  const BLD = {
    tower: () => bld(52, 120, x => {
      const sg = x.createLinearGradient(8, 0, 44, 0); sg.addColorStop(0, '#9a90c0'); sg.addColorStop(.5, '#6a6090'); sg.addColorStop(1, '#3a3058'); x.fillStyle = sg; x.fillRect(9, 30, 34, 90);
      x.fillStyle = '#2a2244'; for (let y = 34; y < 120; y += 6) for (let xx = (y / 6 % 2) * 4 + 9; xx < 43; xx += 8) x.fillRect(xx, y, 1, 5); for (let y = 34; y < 120; y += 6) x.fillRect(9, y, 34, 1);
      for (const q of [7, 15, 23, 31, 39]) rr(x, q, 24, 6, 8, '#7a70a0', 0); rr(x, 6, 29, 40, 4, '#4a4070', 0);
      fp(x, [[8, 25], [26, 0], [44, 25]], '#7a3ab0'); fp(x, [[26, 0], [44, 25], [30, 25]], '#4a1a7a'); ell(x, 26, 2, 3, 3, '#7affea');
      for (const [wx, wy] of [[22, 44], [14, 62], [30, 62], [22, 82]]) { rr(x, wx, wy, 7, 10, '#1a0a20', 3); rr(x, wx + 1, wy + 2, 5, 8, '#ffd26a', 2); }
      rr(x, 19, 102, 14, 18, '#1a0a20', 6); rr(x, 21, 105, 10, 15, '#ff9a3a', 5);
      fp(x, [[34, 36], [42, 36], [42, 56], [38, 52], [34, 56]], '#c8303a'); ell(x, 38, 44, 2.2, 2.2, GOLD);
    }),
    hatch: () => bld(60, 66, x => {
      ell(x, 30, 12, 11, 11, 'rgba(168,240,255,.85)'); fp(x, [[30, 4], [35, 12], [34, 18], [30, 20], [26, 18], [25, 12]], '#fff2dc'); ell(x, 28, 10, 1.6, 2.4, '#ffffff'); ell(x, 32, 15, 1.4, 1.2, '#ff7ae0');
      rr(x, 18, 20, 24, 4, GOLD, 1);
      const bg = x.createLinearGradient(0, 22, 0, 66); bg.addColorStop(0, '#e8505a'); bg.addColorStop(1, '#7a1a2a'); x.fillStyle = bg; x.beginPath(); x.roundRect(6, 22, 44, 44, [10, 10, 2, 2]); x.fill();
      rr(x, 9, 25, 38, 8, '#2a0a14', 2); for (let i = 0; i < 6; i++) ell(x, 12 + i * 6.4, 29, 1.6, 1.6, i % 2 ? '#7affea' : GOLD);
      rr(x, 10, 36, 36, 14, GOLD, 2); for (let i = 0; i < 3; i++) { rr(x, 12 + i * 11.4, 38, 10, 10, '#fff8ec', 1); } ell(x, 17, 43, 3, 3, '#ff7a2a'); rr(x, 26, 40, 7, 6, '#b05aff', 1); fp(x, [[42, 39], [44, 43], [42, 47], [40, 43]], '#3ab8ff');
      rr(x, 12, 54, 32, 5, '#2a0a14', 2); rr(x, 50, 34, 3, 20, '#c0c8d8', 1); ell(x, 51.5, 33, 4, 4, '#ff5aa8');
    }),
    den: () => bld(56, 50, x => {
      rr(x, 12, 24, 32, 26, '#f4e4cc', 3); rr(x, 12, 40, 32, 10, '#d8c0a0', 2); rr(x, 22, 32, 12, 18, '#4a2a2a', 6); rr(x, 24, 34, 8, 16, '#ff9ac8', 4);
      x.fillStyle = '#ff6aa8'; x.beginPath(); x.ellipse(28, 24, 27, 17, 0, Math.PI, TAU); x.fill(); x.fillStyle = '#c83a7a'; x.fillRect(1, 22, 54, 4);
      for (const [a, b, r] of [[16, 15, 3], [30, 10, 3.4], [42, 17, 2.6], [24, 19, 1.8]]) ell(x, a, b, r, r, '#ffffff');
      ell(x, 41, 32, 4, 4, '#ffffff'); ell(x, 39.6, 31, 1.6, 1.6, '#ff5aa8'); ell(x, 42.4, 31, 1.6, 1.6, '#ff5aa8'); fp(x, [[38, 31.6], [44, 31.6], [41, 35]], '#ff5aa8');
    }),
    tent: () => bld(56, 50, x => {
      for (let i = 0; i < 8; i++) fp(x, [[28, 2], [4 + i * 6, 48], [10 + i * 6, 48]], i % 2 ? '#ffd23f' : '#7a3ab0');
      fp(x, [[28, 18], [20, 48], [36, 48]], '#1a0a20'); ell(x, 28, 36, 4, 4, '#3a1a4a'); sk(x, [[28, 2], [28, -4]], '#c0c8d8', 1); fp(x, [[28, -4], [36, -2], [28, 0]], '#7affea');
      ell(x, 28, 30, 5, 5, '#ffd23f'); ell(x, 28, 30, 3, 3, '#ffffff'); ell(x, 28.6, 30, 1.5, 1.5, '#1a0a20');
    }),
    market: () => bld(58, 44, x => {
      rr(x, 6, 18, 46, 26, '#8a5a3a', 1); rr(x, 6, 30, 46, 4, '#5a3a22', 0); for (let i = 0; i < 7; i++) { rr(x, 4 + i * 7.2, 8, 7.2, 10, i % 2 ? '#ffffff' : '#2ac0b0', 0); ell(x, 7.6 + i * 7.2, 18, 3.6, 2.4, i % 2 ? '#ffffff' : '#2ac0b0'); }
      rr(x, 6, 18, 2, 26, '#4a2a18'); rr(x, 50, 18, 2, 26, '#4a2a18'); for (const [a, c] of [[14, '#ffe8c8'], [21, '#a8f0ff'], [28, '#ffb4e0'], [36, '#e8ff7a']]) { ell(x, a, 26, 3, 3.8, c); }
      rr(x, 40, 22, 9, 8, '#c8a060', 1); ell(x, 44.5, 24, 2.4, 1.6, '#ffd23f');
    }),
    nest: () => bld(56, 72, x => {
      rr(x, 23, 30, 10, 42, '#6a4028', 2); rr(x, 23, 30, 4, 42, '#8a5a3a', 2); sk(x, [[28, 44], [40, 36]], '#6a4028', 3);
      for (const [a, b, r, c] of [[16, 20, 12, '#2a7a3a'], [38, 18, 13, '#2a7a3a'], [28, 10, 13, '#3a9a4a'], [22, 24, 9, '#3a9a4a'], [34, 26, 9, '#4aaa5a']]) ell(x, a, b, r, r * .82, c);
      ell(x, 28, 16, 11, 4, '#a07a4a'); ell(x, 28, 14, 9, 2.6, '#5a3a22'); for (const [a, c] of [[24, '#fff2dc'], [29, '#a8f0ff'], [33, '#ffd23f']]) ell(x, a, 12, 2.4, 3, c);
    }),
    dex: () => bld(46, 52, x => {
      rr(x, 5, 20, 36, 32, '#c8c0d8', 1); x.fillStyle = '#9a90b0'; for (let y = 24; y < 52; y += 5) x.fillRect(5, y, 36, 1);
      fp(x, [[1, 22], [23, 4], [45, 22]], '#3a5ab0'); fp(x, [[23, 4], [45, 22], [30, 22]], '#1a2a6a'); rr(x, 17, 34, 12, 18, '#2a1a3a', 5); rr(x, 19, 36, 8, 16, '#ffd26a', 4);
      rr(x, 14, 10, 18, 11, '#ffe8c8', 1); rr(x, 22.4, 10, 1.2, 11, '#8a5a3a'); sk(x, [[16, 13], [21, 13]], '#8a7a6a', .8); sk(x, [[25, 13], [30, 13]], '#8a7a6a', .8);
    }),
  };

  function room(g, c1, c2) {
    const bg = g.createLinearGradient(0, 0, 0, 720); bg.addColorStop(0, c1); bg.addColorStop(1, c2); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720);
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < 520; y += 48) for (let x = (y / 48 % 2) * 48; x < 1280; x += 96) g.fillRect(x, y, 48, 48);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 520, 1280, 200); g.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 0; x < 1280; x += 64) g.fillRect(x, 520, 4, 200); g.fillRect(0, 520, 1280, 4);
  }

  function owlSprite() {
    return crunchSmall(80, 96, x => {
      // body and robe
      const rb = x.createLinearGradient(0, 40, 0, 96); rb.addColorStop(0, '#6a3ab0'); rb.addColorStop(1, '#2a1250'); fp(x, [[18, 48], [62, 48], [74, 96], [6, 96]], rb); fp(x, [[34, 52], [46, 52], [44, 96], [36, 96]], '#ffd23f');
      for (const [a, b] of [[20, 70], [58, 64], [30, 86], [52, 84]]) { ell(x, a, b, 1.6, 1.6, '#ffe066'); }
      ell(x, 40, 40, 25, 24, '#a07a5a'); ell(x, 40, 46, 17, 14, '#e8d0b0'); for (let i = 0; i < 5; i++) sk(x, [[31 + i * 4.5, 48], [33 + i * 4.5, 51], [35 + i * 4.5, 48]], '#b09070', 1);
      fp(x, [[18, 26], [14, 8], [28, 20]], '#7a5a3a'); fp(x, [[62, 26], [66, 8], [52, 20]], '#7a5a3a');
      ell(x, 30, 32, 10, 10, '#f4e4cc'); ell(x, 51, 32, 10, 10, '#f4e4cc');
      ell(x, 30, 33, 5, 6, '#ffb43a'); ell(x, 30, 34, 3, 4, '#14081e'); ell(x, 31.5, 31.6, 1.4, 1.4, '#ffffff');
      ell(x, 51, 33, 7.5, 8, '#ffb43a'); ell(x, 51, 34, 4.6, 5.6, '#14081e'); ell(x, 53, 31, 2, 2, '#ffffff');
      x.strokeStyle = '#ffd23f'; x.lineWidth = 2.2; x.beginPath(); x.arc(51, 33, 11, 0, TAU); x.stroke(); sk(x, [[61, 38], [66, 58]], '#ffd23f', 1);
      sk(x, [[20, 22], [36, 27]], '#4a3020', 2.4); sk(x, [[60, 22], [45, 26]], '#4a3020', 2.4);
      fp(x, [[37, 40], [44, 40], [40.5, 48]], '#ffb43a');
      // wing holding a magnifying glass
      ell(x, 66, 64, 8, 12, '#8a6040', -.4); sk(x, [[70, 64], [76, 52]], '#8a5a3a', 2.6); x.strokeStyle = '#ffd23f'; x.lineWidth = 2; x.beginPath(); x.arc(76, 45, 6.5, 0, TAU); x.stroke(); ell(x, 76, 45, 5, 5, 'rgba(190,240,255,.85)');
      // hat
      fp(x, [[20, 18], [60, 18], [52, 14], [44, -2], [36, 2], [28, 14]], '#3a1a6a'); rr(x, 16, 16, 48, 5, '#2a1050', 2); rr(x, 28, 12, 26, 4, '#ffd23f', 1);
    });
  }

  function findTier(t, force = {}, s0 = 1) { const luck = [0, .6, 1, 1.3, 1.6, 1.9, 2.1, 2.4, 2.7][t]; for (let sd = s0; sd < s0 + 40000; sd++) { const c = gen(sd, force, luck); if (c.tier === t) return c; } return gen(s0, force); }
