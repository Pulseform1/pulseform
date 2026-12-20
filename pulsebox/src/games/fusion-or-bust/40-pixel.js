  /* ---------- the pixel stage ---------- */
  // The scene (the room and the visitors) is drawn four times smaller, one stage pixel for every 4x4 world pixels, then
  // blown up with hard edges. Text and buttons are drawn on top at full size, snapped to the same 4-pixel grid.
  const U = 4, sn = v => Math.round(v / U) * U;
  let pc = null, p = null, pox = 0, poy = 0, pw = 0, ph = 0;
  function stage() {
    const v = K.view, x0 = Math.floor(v.x0 / U), y0 = Math.floor(v.y0 / U), w = Math.ceil(v.x1 / U) - x0, h = Math.ceil(v.y1 / U) - y0;
    if (!pc) pc = document.createElement('canvas');
    if (pc.width !== w || pc.height !== h || !p) { pc.width = w; pc.height = h; p = pc.getContext('2d'); }
    pox = x0; poy = y0; pw = w; ph = h; p.setTransform(1, 0, 0, 1, -x0, -y0); p.imageSmoothingEnabled = false; p.globalAlpha = 1; p.globalCompositeOperation = 'source-over';
    p.fillStyle = '#0d0a16'; p.fillRect(x0, y0, w, h);
  }
  function stageOut(g) { g.save(); g.imageSmoothingEnabled = false; g.drawImage(pc, pox * U, poy * U, pw * U, ph * U); g.restore(); }
  // drawing in stage pixels (x on a 320-wide, y on a 180-tall grid)
  const PR = (x, y, w, h, c) => { p.fillStyle = c; p.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  function PE(cx, cy, rx, ry, c) { p.fillStyle = c; cx = Math.round(cx); cy = Math.round(cy); for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + .01)))); p.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }
  function PO(pts, c) { let y0 = 1e9, y1 = -1e9; for (const q of pts) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } p.fillStyle = c;
    for (let y = Math.floor(y0); y <= y1; y++) { const yc = y + .5, xs = []; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > yc) !== (yj > yc)) xs.push(xi + (yc - yi) / (yj - yi) * (xj - xi)); }
      xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) { const a = Math.round(xs[k]), b = Math.round(xs[k + 1]); if (b > a) p.fillRect(a, y, b - a, 1); } } }
  // ordered dither: lv of each 16 pixels in a 4x4 block painted (soft light and shade without blur)
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], PAT = {};
  function dp(c, lv) { lv = cl(Math.round(lv), 0, 16); const k = c + lv; if (PAT[k]) return PAT[k]; const cv = document.createElement('canvas'); cv.width = cv.height = 4; const x = cv.getContext('2d'); x.fillStyle = c; for (let i = 0; i < 16; i++) if (BAYER[i] < lv) x.fillRect(i % 4, i >> 2, 1, 1); return (PAT[k] = p.createPattern(cv, 'repeat')); }
  const PD = (x, y, w, h, c, lv) => { p.fillStyle = dp(c, lv); p.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  // a soft dithered light: rings that thicken towards the middle
  function glow(cx, cy, r, c, k = 1, ry) { ry = ry || r; for (let i = 4; i >= 1; i--) { const f = i / 4; p.fillStyle = dp(c, Math.min(16, (5 - i) * (5 - i) * .55 * k)); const rx2 = Math.round(r * f), ry2 = Math.round(ry * f); for (let y = -ry2; y <= ry2; y++) { const w = Math.round(rx2 * Math.sqrt(Math.max(0, 1 - y * y / (ry2 * ry2 + .01)))); p.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1); } } }
  function shade(c, k) { const n = parseInt(c.slice(1), 16), f = v => cl(Math.round(v + (k < 0 ? v * k : (255 - v) * k)), 0, 255); return '#' + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); }

  /* ---------- the UI on top: pixel boxes, text, buttons ---------- */
  const INK = '#0d0a16', P0 = '#15111f', P1 = '#1f1930', P2 = '#2c2445', EDGE = '#4f4174', LIME = '#c6ff3d', AMB = '#ffb43a', TXT = '#f6f1ff', DIM = '#b3a8cc', MUT = '#71658f', RED = '#ff5a4a';
  function box(g, x, y, w, h, o = {}) {
    x = sn(x); y = sn(y); w = sn(w); h = sn(h); const f = o.fill || P1, e = o.edge || EDGE;
    if (o.sh !== false) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x + U * 2, y + U * 2, w, h); }
    g.fillStyle = e; g.fillRect(x + U, y, w - U * 2, h); g.fillRect(x, y + U, w, h - U * 2);
    g.fillStyle = f; g.fillRect(x + U * 2, y + U, w - U * 4, h - U * 2); g.fillRect(x + U, y + U * 2, w - U * 2, h - U * 4);
    if (o.hi !== false) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + U * 2, y + U, w - U * 4, U); }
  }
  // text with a hard shadow; long text wraps to width w (returns the height used)
  // (the pixel font joins f+i and f+l into one broken letter: a zero-width break between them stops that)
  const unlig = s => String(s).replace(/f(?=[ilf])/g, 'f\u200C');
  function tx(g, s, x, y, font, col, al = 'left', shd = 1) { s = unlig(s); g.font = font; g.textAlign = al; g.textBaseline = 'middle'; if (shd) { g.fillStyle = INK; g.fillText(s, Math.round(x) + U * shd / 2, Math.round(y) + U * shd / 2); } g.fillStyle = col; g.fillText(s, Math.round(x), Math.round(y)); }
  function wrap(g, s, font, w) { g.font = font; const out = []; for (const para of String(s).split('\n')) { let line = ''; for (const wd of para.split(' ')) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > w && line) { out.push(line); line = wd; } else line = t; } out.push(line); } return out; }
  function txw(g, s, x, y, w, font, col, lh, al = 'left', shd = 1, max = 99) { const L = wrap(g, s, font, w).slice(0, max); L.forEach((l, i) => tx(g, l, al === 'center' ? x + w / 2 : x, y + i * lh, font, col, al, shd)); return L.length * lh; }
  // buttons: drawn each frame and collected so clicks can find them
  let btns = [], hoverB = null, mx = -1, my = -1;
  function btn(g, label, x, y, w, h, fn, o = {}) {
    const hov = mx >= x && mx <= x + w && my >= y && my <= y + h && !o.off, col = o.off ? P2 : o.col || LIME, ink = o.off ? MUT : o.ink || INK, dy = hov ? -U : 0;
    box(g, x, y + dy, w, h, { fill: col, edge: o.off ? EDGE : shade(col, -.45), sh: true });
    if (label) tx(g, label, x + w / 2, y + dy + (o.sub ? h / 2 - 10 : h / 2) + 2, o.font || HF(o.size || 14), ink, 'center', 0);
    if (o.sub) tx(g, o.sub, x + w / 2, y + dy + h / 2 + 16, BF(o.subSize || 18), ink, 'center', 0);
    if (!o.off) btns.push({ x, y, w, h, fn, key: o.key });
    if (hov) hoverB = o.id || label;
    return hov;
  }
  function clickAt(x, y) { for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return true; } } return false; }
  // number pops and little flying text
  const pops = [];
  function pop(x, y, s, col, size = 22) { pops.push({ x, y, s, col, size, t: 0 }); }
  function drawPops(g, dt) { for (let i = pops.length - 1; i >= 0; i--) { const q = pops[i]; q.t += dt; if (q.t > 1.3) { pops.splice(i, 1); continue; } g.globalAlpha = q.t > .9 ? (1.3 - q.t) / .4 : 1; tx(g, q.s, q.x, q.y - ease(q.t) * 40, HF(q.size), q.col, 'center', 1); g.globalAlpha = 1; } }
  const fmtN = n => Math.round(n).toLocaleString('en-US'), money = n => n >= 1e9 ? '$' + (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? '$' + (n / 1e3).toFixed(1) + 'K' : '$' + Math.round(n);
