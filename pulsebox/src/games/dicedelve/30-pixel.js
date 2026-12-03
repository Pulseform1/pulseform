  /* ---------- the pixel stage ---------- */
  // The scene (backdrop, hero, monsters, effects) is drawn four times smaller, one stage pixel for each 4x4 world pixels,
  // then blown up with hard edges. The UI is drawn on top at full size, on the same 4-pixel grid.
  const U = 4, sn = v => Math.round(v / U) * U;
  let pc = null, p = null, pox = 0, poy = 0, pw = 0, ph = 0;
  function stage() {
    const v = K.view, x0 = Math.floor(v.x0 / U), y0 = Math.floor(v.y0 / U), w = Math.ceil(v.x1 / U) - x0, h = Math.ceil(v.y1 / U) - y0;
    if (!pc) pc = document.createElement('canvas');
    if (pc.width !== w || pc.height !== h || !p) { pc.width = w; pc.height = h; p = pc.getContext('2d'); }
    pox = x0; poy = y0; pw = w; ph = h; p.setTransform(1, 0, 0, 1, -x0, -y0); p.imageSmoothingEnabled = false; p.globalAlpha = 1; p.globalCompositeOperation = 'source-over';
  }
  function stageOut(g) { g.save(); g.imageSmoothingEnabled = false; g.drawImage(pc, pox * U, poy * U, pw * U, ph * U); g.restore(); }
  // stage drawing, in stage pixels
  const PR = (x, y, w, h, c) => { p.fillStyle = c; p.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  function PL(x0, y0, x1, y1, c, w = 1) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, o = w >> 1; let err = dx + dy; p.fillStyle = c;
    for (let i = 0; i < 600; i++) { p.fillRect(x0 - o, y0 - o, w, w); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } } }
  function PE(cx, cy, rx, ry, c) { p.fillStyle = c; cx = Math.round(cx); cy = Math.round(cy); for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + .01)))); p.fillRect(cx - w, cy + y, w * 2 + 1, 1); } }
  const PD = (cx, cy, r, c) => PE(cx, cy, r, r, c);
  function PRing(cx, cy, r, c, th = 1) { p.fillStyle = c; const n = Math.max(8, Math.round(r * 6)); for (let i = 0; i < n; i++) { const a = i / n * TAU; p.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), th, th); } }
  // a filled polygon with hard pixel edges (scanlines); on the main canvas pass the grid size, so edges step by 4
  function poly(x, pts, c, u = 1) { let y0 = 1e9, y1 = -1e9; for (const q of pts) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } x.fillStyle = c;
    for (let y = Math.floor(y0 / u) * u; y <= y1; y += u) { const yc = y + u / 2, xs = []; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > yc) !== (yj > yc)) xs.push(xi + (yc - yi) / (yj - yi) * (xj - xi)); }
      xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) { const a = Math.round(xs[k] / u) * u, b = Math.round(xs[k + 1] / u) * u; if (b > a) x.fillRect(a, y, b - a, u); } } }
  const PO = (pts, c) => poly(p, pts, c, 1);
  // ordered-dither fills: lv of 16 pixels in each 4x4 block are painted
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], PAT = {}, patX = document.createElement('canvas').getContext('2d');
  function dp(c, lv) { lv = cl(Math.round(lv), 0, 16); const k = c + lv; if (PAT[k]) return PAT[k]; const cv = document.createElement('canvas'); cv.width = cv.height = 4; const x = cv.getContext('2d'); x.fillStyle = c; for (let i = 0; i < 16; i++) if (BAYER[i] < lv) x.fillRect(i % 4, i >> 2, 1, 1); return PAT[k] = patX.createPattern(cv, 'repeat'); }
  const PDR = (x, y, w, h, c, lv) => { p.fillStyle = dp(c, lv); p.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  // a soft light, in rings of dither that thicken towards the middle
  const GLC = new Map();
  function glow(cx, cy, r, c, k = 1, ry) { ry = Math.round(ry || r); r = Math.round(r); k = Math.round(k * 20) / 20; const key = r + '|' + ry + '|' + c + '|' + k; let cv = GLC.get(key);
    if (!cv) { if (GLC.size > 300) GLC.delete(GLC.keys().next().value); cv = document.createElement('canvas'); cv.width = r * 2 + 1; cv.height = ry * 2 + 1; const keep = p; p = cv.getContext('2d'); glowRaw(r, ry, r, c, k, ry); p = keep; GLC.set(key, cv); }
    p.drawImage(cv, Math.round(cx) - r, Math.round(cy) - ry); }
  function glowRaw(cx, cy, r, c, k = 1, ry) { ry = ry || r; for (let i = 4; i >= 1; i--) { const f = i / 4; p.fillStyle = dp(c, (5 - i) * 2.2 * k); const rx2 = Math.round(r * f), ry2 = Math.round(ry * f); for (let y = -ry2; y <= ry2; y++) { const w = Math.round(rx2 * Math.sqrt(Math.max(0, 1 - y * y / (ry2 * ry2 + .01)))); p.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1); } } }
  /* ---------- the UI: pixel boxes, slabs, text and buttons ---------- */
  const INK = '#0c0812', P0 = '#140f1f', P1 = '#1e1630', P2 = '#2b2044', EDGE = '#4e3c72', HI = '#ffd23f', AMB = '#ffb43a', CY = '#7ad8ff', TXT = '#f4ecff', DIM = '#a99dc2', MUT = '#6c5f88';
  const notch = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x + U, y, w - U * 2, h); g.fillRect(x, y + U, w, h - U * 2); };
  function box(g, x, y, w, h, o = {}) {
    x = sn(x); y = sn(y); w = sn(w); h = sn(h); const f = o.fill || P1, e = o.edge || EDGE;
    if (o.sh !== false) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + U * 2, y + U * 2, w, h); }
    notch(g, x, y, w, h, INK); notch(g, x + U, y + U, w - U * 2, h - U * 2, e); notch(g, x + U * 2, y + U * 2, w - U * 4, h - U * 4, f);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + U * 3, y + U * 2, w - U * 6, U);
  }
  // a slanted bar with stair-stepped ends (k: how far the top leans right of the bottom, per pixel of height)
  function slab(g, x, y, w, h, c, k = .3) { g.fillStyle = c; x = sn(x); y = sn(y); w = sn(w); for (let i = 0; i < h; i += U) { g.fillRect(x + sn((h - i) * k), y + i, w, U); } }
  function slabO(g, x, y, w, h, c, k = .3, edge) { slab(g, x - U, y - U, w + U * 2, h + U * 2, INK, k); if (edge) { slab(g, x, y, w, h, edge, k); slab(g, x + U, y + U, w - U * 2, h - U * 2, c, k); } else slab(g, x, y, w, h, c, k); }
  // text: an outline of o pixels and a hard drop shadow, or just the shadow when o < 0
  const TXC = new Map(); let fontsOK = false;
  try { document.fonts.ready.then(() => { fontsOK = document.fonts.check('16px "Press Start 2P"'); TXC.clear(); }); document.fonts.addEventListener('loadingdone', () => { fontsOK = document.fonts.check('16px "Press Start 2P"'); TXC.clear(); }); } catch (e) {}
  function tx(g, s, x, y, font, c, al = 'center', o = 0) {
    s = String(s); if (!s) return;
    if (fontsOK) { const k = Math.max(1, Math.min(3, g.getTransform().a)), key = s + '|' + font + '|' + c + '|' + o + '|' + k.toFixed(2); let e = TXC.get(key);
      if (e) { TXC.delete(key); TXC.set(key, e); }
      else { if (TXC.size > 600) TXC.delete(TXC.keys().next().value); g.font = font; const w = g.measureText(s).width, px = parseInt(font, 10) || 16, pad = Math.abs(o) * 2 + 4, h = px * 1.5 + pad * 2, cv = document.createElement('canvas'); cv.width = Math.ceil((w + pad * 2) * k); cv.height = Math.ceil(h * k);
        const x2 = cv.getContext('2d'); x2.scale(k, k); txRaw(x2, s, pad, h / 2, font, c, 'left', o); e = { cv, w, pad, h, k }; TXC.set(key, e); }
      const left = al === 'center' ? x - e.w / 2 : al === 'right' ? x - e.w : x; g.drawImage(e.cv, left - e.pad, y - e.h / 2, e.cv.width / e.k, e.cv.height / e.k); return; }
    txRaw(g, s, x, y, font, c, al, o);
  }
  function txRaw(g, s, x, y, font, c, al = 'center', o = 0) {
    g.font = font; g.textAlign = al; g.textBaseline = 'middle';
    if (o > 0) { g.fillStyle = INK; g.fillText(s, x, y + o * 2); g.fillText(s, x + o, y + o * 2); for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o], [o, o], [-o, -o], [o, -o], [-o, o]]) g.fillText(s, x + dx, y + dy); }
    else if (o < 0) { g.fillStyle = INK; g.fillText(s, x - o, y - o); }
    g.fillStyle = c; g.fillText(s, x, y);
  }
  // the biggest size (from px down) at which s fits in w
  const FITC = new Map();
  function fit(g, s, mk, px, w, min = 8) { const key = s + '|' + mk(px) + '|' + Math.round(w); const hit = FITC.get(key); if (hit) return hit; if (FITC.size > 800) FITC.clear(); const r = fit0(g, s, mk, px, w, min); FITC.set(key, r); return r; }
  function fit0(g, s, mk, px, w, min = 8) { g.font = mk(px); while (px > min && g.measureText(s).width > w) { px -= 2; g.font = mk(px); } return mk(px); }
  function bar(g, x, y, w, h, f, c, back = '#2a1830', ghost, inc) { x = sn(x); y = sn(y); w = sn(w); h = sn(h); notch(g, x, y, w, h, INK); g.fillStyle = back; g.fillRect(x + U, y + U, w - U * 2, h - U * 2); if (ghost > f) { g.fillStyle = '#ffffff'; g.fillRect(x + U, y + U, sn((w - U * 2) * cl(ghost, 0, 1)), h - U * 2); } const fw = sn((w - U * 2) * cl(f, 0, 1)); if (fw > 0) { g.fillStyle = c; g.fillRect(x + U, y + U, fw, h - U * 2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + U, y + U, fw, U); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + U, y + h - U * 2, fw, U); } if (inc > 0 && fw > 0) { const iw = Math.min(fw, sn((w - U * 2) * inc)), ix = x + U + fw - iw; for (let i = 0; i < iw; i += U * 2) { g.fillStyle = Math.floor((i / U + t * 6) / 2) % 2 ? '#ff2a3a' : '#7a0a1a'; g.fillRect(ix + i, y + U, Math.min(U * 2, iw - i), h - U * 2); } } }
  function btn(g, x, y, w, h, label, fn, o = {}) {
    const dis = o.dis; if (fn || o.why) btns.push({ x, y, w, h, fn: dis ? () => { if (o.why) say(o.why, '#ff8a8a'); K.sfx(150, .08, 'square', .04); } : fn });
    x = sn(x); y = sn(y); w = sn(w); h = sn(h); const c = dis ? '#3a3248' : o.col || AMB, tc = dis ? '#8a8098' : o.tc || INK, hot = o.hot && !dis && Math.floor(t * 3) % 2;
    if (o.slant) { const k = o.slant; g.fillStyle = 'rgba(0,0,0,.5)'; slab(g, x + U * 2, y + U * 2, w, h, 'rgba(0,0,0,.5)', k); slabO(g, x, y, w, h, c, k, hot ? '#ffffff' : shade(c, .3)); slab(g, x + U * 2, y + h - U * 3, w - U * 4, U * 2, shade(c, -.25), k); }
    else { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + U, y + U * 2, w, h); notch(g, x, y, w, h, hot ? '#ffffff' : INK); notch(g, x + U, y + U, w - U * 2, h - U * 2, c); g.fillStyle = shade(c, .35); g.fillRect(x + U * 2, y + U, w - U * 4, U); g.fillStyle = shade(c, -.3); g.fillRect(x + U * 2, y + h - U * 2, w - U * 4, U); }
    const mid = x + w / 2 + (o.slant ? h * o.slant / 2 : 0) + (o.ic ? 18 : 0), ly = y + h / 2 + (o.sub ? -10 : 2), f = fit(g, label, HF, o.px || 20, w - (o.ic ? 72 : 28));
    if (o.ic) { g.font = f; icon(g, o.ic, mid - g.measureText(label).width / 2 - 24, ly, o.ips || 3, o.icc); }
    tx(g, label, mid, ly, f, tc); if (o.sub) tx(g, o.sub, x + w / 2 + (o.slant ? h * o.slant / 2 : 0), y + h / 2 + 18, fit(g, o.sub, BF, 18, w - 20), tc);
  }
  /* ---------- pixel icons ---------- */
  // 8x8 pictures; each letter is a colour (a: the icon's own colour, b: lighter, c: darker); a dark outline is added round them
  const ICON = {
    atk: ['.......w', '......ws', '.....ws.', '..y.ws..', '...y....', '..m.y...', '.m......', 'y.......'],
    fire: ['....r...', '...rr...', '..rar..r', '.rraar.r', 'rraaaarr', 'raayyaar', 'raywwyar', '.raaaar.'],
    frost: ['...w....', '.w.a.w..', '..aaa...', 'waawaaw.', '..aaa...', '.w.a.w..', '...w....', '........'],
    prc: ['...aaaa.', '..aaab..', '.aaab...', 'aaaaaaa.', '...aaa..', '..aaa...', '.aa.....', 'a.......'],
    psn: ['...aa...', '...aa...', '..aaaa..', '.abaaaa.', 'abaaaaaa', 'abaaaaaa', '.aaaaac.', '..cccc..'],
    blk: ['yyyyyyyy', 'ybbaaaay', 'ybaaaaay', 'yaaaaaay', 'yaaaaacy', '.yaaacy.', '..yacy..', '...yy...'],
    hp: ['.aa..aa.', 'abbaaaaa', 'abaaaaaa', 'aaaaaaaa', '.aaaaac.', '..aaac..', '...ac...', '........'],
    coin: ['..aaaa..', '.abbaaa.', 'abaacaaa', 'abaacaaa', 'aaaacaaa', 'aaaacaac', '.aaaaac.', '..cccc..'],
    crit: ['...aa...', '...aa...', 'aaawwaaa', '.aawwaa.', '..aaaa..', '.aaaaaa.', '.aa..aa.', 'a......a'],
    x: ['........', '........', '........', '.aaaaaa.', '.aaaaaa.', '........', '........', '........'],
    skull: ['.wwwwww.', 'wwwwwwww', 'wkkwwkkw', 'wkkwwkkw', 'wwwkkwww', '.wwwwww.', '.w.ww.w.', '........'],
    buff: ['...aa...', '..abaa..', '.abaaaa.', 'aaaaaaaa', '..aaaa..', '..aaaa..', '..aaaa..', '..cccc..'],
    charge: ['..aaaa..', '..abaa..', '..aaaa..', '...aa...', '...aa...', '........', '...aa...', '...aa...'],
    drain: ['aaaaaaaa', 'abbbbbba', 'awwaawwa', '.ww..ww.', '.w....w.', '........', '.aaaaaa.', '..cccc..'],
    summon: ['...aa...', '...ab...', '...aa...', 'aaaaaaaa', 'abaaaaaa', '...aa...', '...aa...', '...aa...'],
    explode: ['a..a...a', '.a.aa.a.', '..awwa..', 'aawwwwaa', '.awwwwa.', '..awwa..', '.a.aa.a.', 'a...a..a'],
    chest: ['.mmmmmm.', 'mnnnnnnm', 'mnnnnnnm', 'myyyyyym', 'mnnyynnm', 'mnnnnnnm', 'mnnnnnnm', 'mmmmmmmm'],
    q: ['..aaaa..', '.aa..aa.', '.....aa.', '....aa..', '...aa...', '...aa...', '........', '...aa...'],
    crown: ['........', 'y..y...y', 'yy.yy.yy', 'yyyyyyyy', 'yrywyryy', 'yyyyyyyy', '.oooooo.', '........'],
    lock: ['..cccc..', '.c....c.', '.c....c.', 'aaaaaaaa', 'abaaaaaa', 'aaakaaaa', 'aaakaaaa', 'cccccccc'],
    head: ['..aaaa..', '.abbaaa.', 'abaaaaaa', 'akkkkkka', 'aaaaaaaa', 'aa....aa', 'a......a', '........'],
    body: ['aa....aa', 'aaa..aaa', 'abaaaaaa', 'abaaaaaa', 'aaaccaaa', '.aaaaaa.', '.aaaaaa.', '..cccc..'],
    feet: ['.aaa....', '.aba....', '.aba....', '.aaa....', '.aaaaa..', '.aaaaaa.', '.cccccc.', '........'],
    charm: ['a......a', '.a....a.', '..a..a..', '...aa...', '..bbbb..', '.bbwwbb.', '.bbbbbb.', '..bbbb..'],
    moon: ['...aaa..', '..aa....', '.aa.....', '.aa.....', '.aa.....', '.aaa....', '..aaaaa.', '...aaa..'],
    up: ['...aa...', '..aaaa..', '.aaaaaa.', 'aaaaaaaa', '...aa...', '...aa...', '...aa...', '...aa...'],
  };
  const IALIAS = { multi: 'atk', burn: 'fire', freeze: 'frost', heal: 'hp', curse: 'skull', elite: 'skull', rush: 'crit', boss: 'crown', camp: 'fire', shrine: 'crit', treasure: 'chest', mystery: 'q', fight: 'atk' };
  const IPAL = { w: '#ffffff', k: '#120a18', y: '#ffd23f', o: '#ff8a2a', r: '#e8402a', n: '#9a6a3a', m: '#4a2a1a', s: '#c8d0e0', g: '#6a7488' };
  const INTC = { atk: '#ff6a5a', multi: '#ff6a5a', blk: '#5a9aff', psn: '#c07aff', burn: '#ff8a3a', buff: '#ff9a3a', curse: '#c07aff', freeze: '#9ad8ff', charge: '#ff5a6a', heal: '#5cf28a', drain: '#ff4a7a', summon: '#ffd23f', explode: '#ffd23f' };
  const IDEF = { atk: '#c8d0e0', fire: '#ff9a2a', frost: '#8ff0ff', prc: '#ffe23a', psn: '#c07aff', blk: '#5a9aff', hp: '#5cf28a', coin: '#ffc23a', crit: '#ff6ad0', x: '#8a8098', skull: '#ffffff', buff: '#ff9a3a', charge: '#ff5a6a', drain: '#ff4a7a', summon: '#ffd23f', explode: '#ffb43a', q: '#7ad8ff', lock: '#ffd23f', head: '#c8c8d0', body: '#c8c8d0', feet: '#c8c8d0', charm: '#c8c8d0', moon: '#ffe8a8', up: '#5cf28a' };
  const ICACHE = {};
  function ico(k, col) {
    k = IALIAS[k] || k; const key = k + (col || ''); if (ICACHE[key]) return ICACHE[key];
    const M = ICON[k] || ICON.x, a = col || IDEF[k] || '#ffffff', P = Object.assign({ a, b: shade(a, .55), c: shade(a, -.4) }, IPAL), cv = document.createElement('canvas'); cv.width = cv.height = 10; const x = cv.getContext('2d'), on = new Set();
    M.forEach((row, j) => { for (let i = 0; i < 8; i++) { const ch = row[i]; if (ch && ch !== '.') { x.fillStyle = P[ch] || a; x.fillRect(i + 1, j + 1, 1, 1); on.add((j + 1) * 10 + i + 1); } } });
    x.fillStyle = IPAL.k; for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) { if (on.has(j * 10 + i)) continue; let near = false; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) { const ii = i + dx, jj = j + dy; if (ii >= 0 && ii < 10 && jj >= 0 && jj < 10 && on.has(jj * 10 + ii)) { near = true; break; } } if (near) x.fillRect(i, j, 1, 1); }
    return ICACHE[key] = cv;
  }
  function icon(g, k, x, y, ps, col) { const c = ico(k, col); g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(x - 5 * ps), Math.round(y - 5 * ps), 10 * ps, 10 * ps); }
  const sIcon = (k, x, y, ps = 1, col) => { const c = ico(k, col); p.drawImage(c, Math.round(x - 5 * ps), Math.round(y - 5 * ps), 10 * ps, 10 * ps); };
  /* ---------- sprites: a soft drawing crunched into pixel art ---------- */
  // Hard edges, a few shades per colour, a lit top edge, a shaded bottom edge and a dark outline. Each pose is made once.
  const SPR = new Map();
  function sprite(key, w, h, draw, o = {}) {
    let c = SPR.get(key); if (c) return c; if (SPR.size > 1500) for (let i = 0; i < 50; i++) SPR.delete(SPR.keys().next().value);
    c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.lineCap = 'round'; x.lineJoin = 'round';
    draw(x); crunch(x, w, h, o); SPR.set(key, c); return c;
  }
  function crunch(x, w, h, o) {
    const im = x.getImageData(0, 0, w, h), d = im.data, n = w * h, A = new Uint8Array(n), sol = o.solid && rgb(o.solid);
    for (let i = 0; i < n; i++) { const j = i * 4; if (d[j + 3] < 100) { d[j + 3] = 0; continue; } A[i] = 1; d[j + 3] = 255;
      if (o.white) { d[j] = d[j + 1] = d[j + 2] = 255; continue; } if (sol) { d[j] = sol[0]; d[j + 1] = sol[1]; d[j + 2] = sol[2]; continue; }
      for (let k = 0; k < 3; k++) d[j + k] = Math.min(255, Math.round(d[j + k] / 26) * 26); }
    if (!o.white && !sol) for (let i = 0; i < n; i++) { if (!A[i]) continue; const j = i * 4, top = i < w || !A[i - w], bot = i >= n - w || !A[i + w]; if (top) for (let k = 0; k < 3; k++) d[j + k] = Math.min(255, d[j + k] + 44); else if (bot) for (let k = 0; k < 3; k++) d[j + k] = Math.round(d[j + k] * .72); }
    if (o.ol !== false) { const oc = rgb(o.ol || '#100a16'); for (let i = 0; i < n; i++) { if (A[i]) continue; const xx = i % w; if ((xx > 0 && A[i - 1]) || (xx < w - 1 && A[i + 1]) || (i >= w && A[i - w]) || (i < n - w && A[i + w])) { const j = i * 4; d[j] = oc[0]; d[j + 1] = oc[1]; d[j + 2] = oc[2]; d[j + 3] = 255; } } }
    x.putImageData(im, 0, 0);
  }
  /* ---------- effects: particles, projectiles, timers ---------- */
  // particles live in world units; PX are drawn in the stage (pixel size s), PU on top of the UI (squares of s*4)
  let PX = [], PU = [], ORBS = [], TIM = [], POPS = [], CUT = null, BAN = null, WIPE = 0;
  function resetFx() { PX = []; PU = []; ORBS = []; TIM = []; POPS = []; CUT = null; BAN = null; }
  const later = (d, fn) => TIM.push({ t: d, fn });
  function part(o) { if (PX.length > 700) PX.shift(); PX.push(Object.assign({ life: 0, max: .6, vx: 0, vy: 0, g: 0, s: 1, k: 'sq', drag: 0 }, o)); }
  function burst(x, y, cols, n, sp, o = {}) { for (let i = 0; i < n; i++) { const a = o.a != null ? o.a + (R() - .5) * (o.spread || 1) : R() * TAU, v = sp * (.35 + R() * .65); part(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), c: pick(cols), max: (o.max || .55) * (.6 + R() * .6), s: o.s || (R() < .3 ? 2 : 1), g: o.g == null ? 500 : o.g, drag: o.drag || 2, k: o.k || 'sq' }, o.extra || {})); } }
  function uiBurst(x, y, cols, n) { for (let i = 0; i < n; i++) { const a = R() * TAU, v = 160 + R() * 420; PU.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, c: pick(cols), life: 0, max: .7 + R() * .5, s: R() < .4 ? 2 : 1, g: 900, drag: 1.5 }); } }
  function orb(o) { ORBS.push(Object.assign({ t: 0, arc: 0 }, o)); }
  const FLAME = ['#ffffff', '#fff6a8', '#ffd23f', '#ff9a2a', '#e8502a', '#8a2a1a', '#3a1410'];
  function tickFx(dt) {
    for (const L of [PX, PU]) for (const q of L) { q.life += dt; q.vx *= 1 - Math.min(1, q.drag * dt); q.vy = q.vy * (1 - Math.min(1, q.drag * dt)) + q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
    PX = PX.filter(q => q.life < q.max); PU = PU.filter(q => q.life < q.max);
    for (const o of ORBS) { o.t += dt; const f = Math.min(1, o.t / o.d), x = lp(o.x0, o.x1, f), y = lp(o.y0, o.y1, f) - Math.sin(f * Math.PI) * o.arc; o.x = x; o.y = y; if (o.trail) o.trail(x, y, f); if (f >= 1 && !o.done) { o.done = true; if (o.hit) o.hit(); } }
    ORBS = ORBS.filter(o => !o.done);
    for (const q of TIM) { q.t -= dt; if (q.t <= 0 && !q.done) { q.done = true; q.fn(); } } TIM = TIM.filter(q => !q.done);
    for (const q of POPS) q.t += dt; POPS = POPS.filter(q => q.t < q.life);
    if (CUT) { CUT.t += dt; if (CUT.t >= CUT.d) CUT = null; } if (BAN) { BAN.t += dt; if (BAN.t > .8) BAN = null; } if (WIPE > 0) WIPE = Math.max(0, WIPE - dt);
  }
  function drawPX() {
    for (const q of PX) { const f = q.life / q.max, x = Math.round(q.x / U), y = Math.round(q.y / U);
      if (q.k === 'sq') PR(x, y, q.s, q.s, q.c);
      else if (q.k === 'flame') PR(x, y, q.s, q.s, FLAME[Math.min(FLAME.length - 1, Math.floor(f * FLAME.length))]);
      else if (q.k === 'ln') PL(x, y, x - Math.round(q.vx / U * .04), y - Math.round(q.vy / U * .04), q.c);
      else if (q.k === 'ring') { if (f < .9 || Math.floor(q.life * 30) % 2) PRing(x, y, q.r0 + (q.r1 - q.r0) * Math.sqrt(f), q.c, q.th || 1); }
      else if (q.k === 'plus') { PR(x - 1, y, 3, 1, q.c); PR(x, y - 1, 1, 3, q.c); }
      else if (q.k === 'star') { if (Math.floor(q.life * 16) % 2) { PR(x - 2, y, 5, 1, q.c); PR(x, y - 2, 1, 5, q.c); } else PR(x - 1, y - 1, 3, 3, q.c); PR(x, y, 1, 1, '#ffffff'); }
      else if (q.k === 'shard') { PR(x, y - 1, 1, 3, q.c); PR(x - 1, y, 3, 1, q.c); PR(x, y, 1, 1, '#ffffff'); }
      else if (q.k === 'bub') { PRing(x, y, q.s, q.c); }
      else if (q.k === 'coin') { const w = [3, 2, 1, 2][Math.floor(q.life * 14) % 4]; PR(x - (w >> 1), y - 1, w, 3, w === 1 ? '#c88a1a' : '#ffc23a'); if (w === 3) PR(x - 1, y - 1, 1, 1, '#fff6c8'); }
      else if (q.k === 'arc') { const n = 14, a0 = q.a0, sw = q.sw * Math.min(1, f * 2.5); for (let i = 0; i <= n; i++) { const a = a0 + sw * i / n, r = q.r, th = Math.max(1, Math.round((1 - Math.abs(i / n - .5) * 2) * (q.th || 3))); for (let k = 0; k < th; k++) PR(x + Math.cos(a) * (r - k), y + Math.sin(a) * (r - k), 1, 1, k === 0 ? '#ffffff' : q.c); } }
      else if (q.k === 'bolt') { if (f < .85 || Math.floor(q.life * 30) % 2) { let px2 = x, py2 = Math.round(q.y0 / U); const steps = 9, seed = Math.floor(q.life * 20) + q.seed; for (let i = 1; i <= steps; i++) { const ty = lp(Math.round(q.y0 / U), y, i / steps), tx2 = x + (i < steps ? Math.round(Math.sin(seed * 7.1 + i * 3.3) * 7) : 0); PL(px2, py2, tx2, ty, q.c, 3); PL(px2, py2, tx2, ty, '#ffffff', 1); px2 = tx2; py2 = ty; } } }
      else if (q.k === 'die') { PR(x - 3, y - 3, 7, 7, '#120a18'); PR(x - 2, y - 2, 5, 5, '#f4ecdc'); PR(x - 1, y - 1, 3, 3, q.c); PR(x - 2, y - 2, 5, 1, '#ffffff'); }
      else if (q.k === 'ray') { const n = q.n || 10, L = (q.r1 || 40) * Math.min(1, f * 4) * (1 - f * .3); if (f < .8 || Math.floor(q.life * 30) % 2) for (let i = 0; i < n; i++) { const a = (q.a0 || 0) + i * TAU / n + q.life * (q.spin || .6), w = .09 + (i % 2) * .05; PO([[x, y], [x + Math.cos(a - w) * L, y + Math.sin(a - w) * L], [x + Math.cos(a + w) * L * .9, y + Math.sin(a + w) * L * .9]], i % 2 ? q.c : (q.c2 || '#ffffff')); } }
      else if (q.k === 'gring') { const rx = q.r0 + (q.r1 - q.r0) * Math.sqrt(f), ry = rx * .22, nn = Math.max(10, Math.round(rx * 4)); if (f < .85 || Math.floor(q.life * 30) % 2) for (let i = 0; i < nn; i++) { const a = i / nn * TAU; PR(x + Math.cos(a) * rx, y + Math.sin(a) * ry, 2, 1, i % 3 ? q.c : '#ffffff'); } }
      else if (q.k === 'beam') { const x0 = Math.round(q.x0 / U), y0 = Math.round(q.y0 / U), th = Math.max(1, Math.round((q.th || 5) * (1 - f))); if (f < .9 || Math.floor(q.life * 30) % 2) { for (let i = 0; i < 6; i++) { const a = i / 6, b2 = (i + 1) / 6, j1 = i ? Math.sin(q.life * 60 + i * 7) * 3 : 0, j2 = i < 5 ? Math.sin(q.life * 60 + i * 7 + 7) * 3 : 0; PL(lp(x0, x, a), lp(y0, y, a) + j1, lp(x0, x, b2), lp(y0, y, b2) + j2, q.c, th + 2); PL(lp(x0, x, a), lp(y0, y, a) + j1, lp(x0, x, b2), lp(y0, y, b2) + j2, '#ffffff', Math.max(1, th - 2)); } } }
      else if (q.k === 'claw') { const n = 3; for (let i = 0; i < n; i++) PL(x - 8 + i * 5, y - 10, x - 2 + i * 5, y + 8 * Math.min(1, f * 3), i === 1 ? '#ffffff' : q.c, 1); }
    }
    for (const o of ORBS) { const x = Math.round(o.x / U), y = Math.round(o.y / U), r = o.r || 3;
      if (o.k === 'die') { PR(x - 3, y - 3, 7, 7, '#120a18'); PR(x - 2, y - 2, 5, 5, '#f4ecdc'); PR(x - 1, y - 1, 3, 3, o.c); }
      else if (o.k === 'lance') { const a = Math.atan2(o.y1 - o.y0, o.x1 - o.x0); for (let i = 0; i < 7; i++) PR(x - Math.cos(a) * i, y - Math.sin(a) * i, i < 2 ? 2 : 1, i < 2 ? 2 : 1, i < 3 ? '#ffffff' : FT.frost.c); }
      else { PD(x, y, r + 1, '#120a18'); PD(x, y, r, o.c); PD(x - 1, y - 1, Math.max(1, r - 2), o.c2 || '#ffffff'); } }
  }
  function drawPU(g) { for (const q of PU) { g.fillStyle = q.c; const s = q.s * U; g.fillRect(sn(q.x), sn(q.y), s, s); } }
