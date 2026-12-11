/* ---------- drawing the screens ---------- */
const PF = n => `${n}px "Press Start 2P", monospace`, NF = n => `800 ${n}px Nunito, system-ui, sans-serif`;
// pixel-font text with a hard shadow
function tx(g, s, x, y, n, c = '#fff', al = 'center', sh = true) { g.font = PF(n); g.textAlign = al; g.textBaseline = 'middle'; if (sh) { g.fillStyle = INK; g.fillText(s, x + Math.max(2, n / 6 | 0), y + Math.max(2, n / 6 | 0)); } g.fillStyle = c; g.fillText(s, x, y); }
function nx(g, s, x, y, n, c = '#fff', al = 'center') { g.font = NF(n); g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); }
function wrap(g, s, x, y, w, n, c, lh) { g.font = NF(n); const ws = s.split(' '); let l = '', yy = y; for (const wd of ws) { if (g.measureText(l + wd).width > w && l) { nx(g, l.trim(), x, yy, n, c); l = ''; yy += lh || n + 4; } l += wd + ' '; } nx(g, l.trim(), x, yy, n, c); }
// a chunky pixel panel: dark edge, flat face, a light line on top
function panel(g, x, y, w, h, c, o = {}) { g.fillStyle = INK; g.fillRect(x - 4, y, w + 8, h); g.fillRect(x, y - 4, w, h + 8); g.fillStyle = o.lo || shade(c, .7); g.fillRect(x, y, w, h); g.fillStyle = c; g.fillRect(x, y, w, h - 6); g.fillStyle = o.hi || shade(c, 1.25); g.fillRect(x, y, w, 4); }
function btn(g, x, y, w, h, label, fn, o = {}) { if (!o.off && hov(x, y, w, h)) { y -= 3; o = Object.assign({}, o, { hi: '#fff' }); } panel(g, x, y, w, h, o.c || '#8a5cff', o); if (o.on) { g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.strokeRect(x - 2, y - 2, w + 4, h + 4); } tx(g, label, x + w / 2, y + h / 2 - (o.sub ? 9 : 2), o.n || 14, o.tc || '#fff'); if (o.sub) nx(g, o.sub, x + w / 2, y + h - 17, 12, o.tc || '#fff'); if (!o.off) btns.push({ x, y, w, h, fn }); }
const hov = (x, y, w, h) => !K.bot && tip && tip.x >= x && tip.x < x + w && tip.y >= y && tip.y < y + h;
let L = null, lg = null, bgC = null, bgKey = '', tiles = null;
function icon(k) {
  const A = ART;
  if (!A.ic) { A.ic = { pit: mk(16, 16, p => { p.r(0, 4, 5, 12, '#7a5236').r(11, 4, 5, 12, '#7a5236').r(0, 4, 5, 3, '#5ac24a').r(11, 4, 5, 3, '#5ac24a').r(5, 11, 6, 5, '#3a8ae0').r(5, 11, 6, 1, '#bfe8ff').r(5, 4, 6, 7, '#1c1426'); }),
    flame: mk(12, 22, p => { p.t(1, 17, 10, 16, '#ff7a1a').t(3, 17, 6, 10, '#ffc23a').t(5, 17, 2, 5, '#fff6c0').r(0, 19, 12, 3, '#4a4e5c').r(0, 19, 12, 1, '#7a808e'); }),
    geyser: mk(16, 22, p => { p.r(5, 2, 6, 16, '#bfe8ff').r(7, 0, 2, 18, '#fff').r(3, 4, 2, 4, '#bfe8ff').r(11, 6, 2, 4, '#bfe8ff').r(1, 19, 14, 3, '#4a6a8a').r(1, 19, 14, 1, '#7aa0c8'); }),
    firebar: mk(22, 22, p => { p.r(0, 12, 10, 10, '#4a4458').r(0, 12, 10, 2, '#6a6480').d(5, 17, 2, '#ffb347'); [[9, 11], [13, 7], [17, 3]].forEach(([x, y]) => p.d(x, y, 2, '#ff7a1a').d(x, y, 1, '#ffc23a')); }) }; }
  const M = { brick: A.brick, stone: A.stone, spikes: A.spikes, ball: A.ball, spring: A.spring[1], saw: A.saw, glue: A.glue, bomb: A.bomb[0], crusher: A.crusher[0], cannon: A.cannon, bumper: A.bumper, chomper: A.chomper[0], tesla: A.tesla[0], belt: A.belt[0], gold: A.gold, boulder: A.rock, magnet: A.magnet, cloud: A.cloud[0], freeze: A.freeze, portal: A.portal[0], boot: A.boot, mace: A.mace, arrows: A.arrows[1], ballista: A.ballista[0], snapper: A.snap[1] };
  return M[k] || A.ic[k];
}
// draw a sprite to fit inside a box on the full-size screen, with hard pixels
function fit(g, img, x, y, w, h, max = 6) { const s = Math.max(1, Math.min(max, Math.floor(Math.min(w / img.width, h / img.height)))); g.imageSmoothingEnabled = false; g.drawImage(img, Math.round(x + (w - img.width * s) / 2), Math.round(y + (h - img.height * s) / 2), img.width * s, img.height * s); }
function paintBg() {
  const T = S.T, W = S.cols * TS, ox = (S.cols - COLS) * TS; bgKey = T.n + S.cols; if (!bgC) bgC = document.createElement('canvas'); bgC.width = W; bgC.height = LH2; const g = bgC.getContext('2d'), p = PX(g), r = rng32(S.seed + 5), gy = GR * TS;
  const mix = (a, b, k) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), f = s => Math.round((x >> s & 255) + ((y >> s & 255) - (x >> s & 255)) * k); return `rgb(${f(16)},${f(8)},${f(0)})`; };
  for (let i = 0; i < 11; i++) p.r(0, i * 16, W, 16, mix(T.sky[0], T.sky[1], i / 10));
  const night = T.tw === 'moon' || T.tw === 'dark'; if (night) for (let i = 0; i < W / 9; i++) p.p(r() * W, r() * 120, r() < .3 ? '#fff' : '#9a9ad0');
  p.d(night ? ox + 330 : ox + 70, 46, 12, night ? '#f0f0d8' : '#fff6c0'); if (night) p.d(ox + 326, 42, 3, '#c8c8b0').d(ox + 335, 50, 2, '#c8c8b0'); else p.d(ox + 70, 46, 9, '#fffbe0');
  for (let i = 0; i < 2 + W / 90; i++) g.drawImage(ART.cloudS[i % 2], Math.round(r() * (W - 48)), Math.round(26 + r() * 50));
  const far = mix(T.hill, T.sky[1], .55), ph = r() * 9;
  for (let x = 0; x < W; x++) { const h = 44 + Math.sin(x * .021 + ph) * 22 + Math.sin(x * .053 + ph * 2) * 9; p.r(x, gy - h, 1, h, far); }
  for (let x = 0; x < W; x++) { const h = 22 + Math.sin(x * .034 + ph * 3) * 12 + Math.sin(x * .09 + ph) * 4; p.r(x, gy - h, 1, h, T.hill); }
  for (let i = 0; i < W / 48; i++) { const x = 40 + r() * (W - 100), h = 8 + r() * 10; if (T.tw === 'ice' || T.tw === null || T.tw === 'rush') { p.t(x, gy - 1, 9, h, shade(T.hill, .7)).r(x + 4, gy - 3, 1, 3, '#5a3a22'); } }
  // the tower and the gate
  for (let rr = 3; rr < GR; rr++) for (let c = 24; c < 27; c++) g.drawImage(ART.tower, ox + c * TS + 6, rr * TS);
  for (let i = 0; i < 3; i++) p.r(ox + 390 + i * 14, 40, 9, 8, '#5a4a78').r(ox + 390 + i * 14, 40, 9, 1, '#7a6a9a').r(ox + 390 + i * 14, 40, 1, 8, INK).r(ox + 398 + i * 14, 40, 1, 8, INK).r(ox + 390 + i * 14, 39, 9, 1, INK);
  p.r(ox + 389, 48, 1, gy - 48, INK); 
  g.drawImage(ART.door, ox + 392, gy - 27); g.drawImage(ART.sign, ox + 394, gy - 52); g.drawImage(ART.gate, -3, gy - 35);
  tiles = tileSet(T);
}
function drawHero(h, t) {
  const A = ART, sc = h.sc, bs = S.T.tw === 'dark' && scr === 'run' && h.x < S.cols - 10 && !S.traps.some(q => Math.abs(q.c + .5 - h.x) < 2.6);
  const px = Math.round(h.x * TS), py = Math.round(h.y * TS);
  if (bs) { lg.fillStyle = '#fff'; lg.fillRect(px + 1, py - 10, 1, 2); lg.fillRect(px + 4, py - 10, 1, 2); return; }
  let pose = h.tum > 0 || !h.gr ? 3 : h.bash ? (Math.floor(t * 9) % 2 ? 4 : 1) : h.st > 0 || h.fz > 0 ? 1 : [0, 1, 2, 1][Math.floor(h.an * h.spd * 3.2) % 4];
  const img = A.hero[h.k][pose], w = Math.round(14 * sc), hh = Math.round(18 * sc);
  if (h.bal) lg.drawImage(A.balloon, px - 5, py - hh - 20); if (h.chute) lg.drawImage(A.chute, px - 12, py - hh - 13);
  if (h.tum > 0 && !h.gr) { lg.save(); lg.translate(px, py - hh / 2); lg.rotate(Math.floor(h.an * 16) * .785); lg.drawImage(img, -w / 2, -hh / 2, w, hh); lg.restore(); }
  else { if (h.ctl && h.face < 0) { lg.save(); lg.translate(px, 0); lg.scale(-1, 1); lg.drawImage(img, -Math.round(w / 2), py - hh + 1, w, hh); lg.restore(); } else lg.drawImage(img, px - Math.round(w / 2), py - hh + 1, w, hh); if (h.fl > 0) { lg.globalCompositeOperation = 'lighter'; lg.drawImage(img, px - Math.round(w / 2), py - hh + 1, w, hh); lg.globalCompositeOperation = 'source-over'; }
    if (h.boss) lg.drawImage(A.crown, px - 11, py - hh - 5, 24, 12); else if (h.sh > 0 && h.k !== 'shield' && h.k !== 'tank') lg.drawImage(A.helm, px - 6, py - hh + 1);
    if (h.sh > 0 && (h.k === 'shield' || h.boss)) lg.drawImage(A.shield, px + Math.round(3 * sc), py - Math.round(11 * sc), Math.round(8 * sc), Math.round(11 * sc));
    if (h.k === 'builder' && (h.planks > 0 || h.bash)) lg.drawImage(A.hammer, px + 4, py - 14 - (h.bash && Math.floor(t * 9) % 2 ? 3 : 0));
    if (h.fuse > 0 && Math.floor(t * 14) % 2) { lg.fillStyle = '#fff'; lg.fillRect(px + 1, py - hh - 2, 2, 2); }
    if (h.fz > 0) lg.drawImage(A.ice, px - Math.round(8 * sc), py - hh, Math.round(16 * sc), hh + 1); }
  if ((h.boss || h.k === 'tank') && h.hp < h.max) { const bw = Math.round(14 * sc); lg.fillStyle = INK; lg.fillRect(px - bw / 2 - 1, py - hh - (h.boss ? 9 : 4), bw + 2, 4); lg.fillStyle = h.boss ? '#ffd23f' : '#5cf28a'; lg.fillRect(px - bw / 2, py - hh - (h.boss ? 8 : 3), Math.max(0, Math.round(bw * h.hp / h.max)), 2); }
}
// an upgraded trap powers up: a crisp outline in its level's colour (icy, then gold, then magenta and white), a light sheen,
// a bigger body for traps that stand still, rising embers from level 3 and crackling sparks at level 4 (cached per sprite)
const PWR = [null, { o: '#8ad8ff', s: [120, 200, 255, .14] }, { o: '#ffd23f', o2: '#a86a00', s: [255, 210, 80, .2] }, { o: '#ff6ad5', o2: '#ffffff', s: [255, 120, 220, .2] }], pwrC = new Map();
function powered(img, lv) {
  let m = pwrC.get(img); if (!m) pwrC.set(img, m = []); if (m[lv]) return m[lv];
  const P = PWR[lv], pad = P.o2 ? 2 : 1, w = img.width, h = img.height, c = document.createElement('canvas'); c.width = w + pad * 2; c.height = h + pad * 2; const g = c.getContext('2d');
  const sil = col => { const q = document.createElement('canvas'); q.width = w; q.height = h; const qg = q.getContext('2d'); qg.drawImage(img, 0, 0); qg.globalCompositeOperation = 'source-in'; qg.fillStyle = col; qg.fillRect(0, 0, w, h); return q; };
  if (P.o2) { const o2 = sil(P.o2); for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) g.drawImage(o2, pad + dx, pad + dy); }
  const o = sil(P.o); for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(o, pad + dx, pad + dy);
  const t = document.createElement('canvas'); t.width = w; t.height = h; const tg = t.getContext('2d'); tg.drawImage(img, 0, 0); tg.globalCompositeOperation = 'source-atop'; const [r, gg, b, a] = P.s; tg.fillStyle = `rgba(${r},${gg},${b},${a})`; tg.fillRect(0, 0, w, h); tg.fillStyle = 'rgba(255,255,255,.28)'; tg.fillRect(0, 0, w, Math.max(1, h >> 3));
  g.drawImage(t, pad, pad); return m[lv] = { c, pad };
}
const MOVERS = { saw: 1, mace: 1, firebar: 1, crusher: 1 };
function drawTrap(t, T) {
  const tl = tlv(t); if (!tl) return drawTrap0(t, T);
  const cx = t.c * TS + 8, fl = t.r * TS + TS, sc = MOVERS[t.k] ? 1 : 1 + .1 * tl, di = lg.drawImage;
  lg.drawImage = function (img, x, y, w, h) { if (img === ART.link || img === ART.star || arguments.length > 5) return di.apply(lg, arguments); const P = powered(img, tl), k = (w || img.width) / img.width, kh = (h || img.height) / img.height; return di.call(lg, P.c, x - P.pad * k, y - P.pad * kh, P.c.width * k, P.c.height * kh); };
  lg.save(); if (sc !== 1) { lg.translate(cx, fl); lg.scale(sc, sc); lg.translate(-cx, -fl); }
  try { drawTrap0(t, T); } finally { lg.restore(); delete lg.drawImage; }
  if (tl >= 2 && !lite && !(t.off > 0)) { const col = tl >= 3 ? ['#ff6ad5', '#fff'] : ['#ffd23f', '#ff9f43']; for (let i = 0; i < 3 + tl; i++) { const ph = (T * .9 + i * .37 + t.c * .13) % 1, x = cx - 6 + ((i * 37 + t.c * 11) % 13), y = fl - 4 - ph * 22; lg.globalAlpha = 1 - ph; lg.fillStyle = col[i % 2]; lg.fillRect(Math.round(x + Math.sin(T * 3 + i) * 2), Math.round(y), 1 + (i % 2), 1 + (i % 2)); } lg.globalAlpha = 1; }
  if (tl >= 3 && !lite && !(t.off > 0) && Math.random() < .35) { lg.strokeStyle = Math.random() < .5 ? '#fff' : '#ff9ae8'; lg.lineWidth = 1; lg.beginPath(); let x = cx + (Math.random() - .5) * 14, y = fl - 2 - Math.random() * 14; lg.moveTo(x, y); for (let i = 0; i < 3; i++) { x += (Math.random() - .5) * 8; y += (Math.random() - .5) * 8; lg.lineTo(x, y); } lg.stroke(); }
}
function drawTrap0(t, T) {
  const A = ART, px = t.c * TS, py = t.r * TS, fl = py + TS, cx = px + 8, an = t.an > 0, bot = (img, dy = 0) => lg.drawImage(img, cx - (img.width >> 1), fl - img.height + 1 + dy), mid = (img, dy = 0) => lg.drawImage(img, cx - (img.width >> 1), py + 8 - (img.height >> 1) + dy);
  { const lv = tlv(t); if (lv && !(t.off > 0)) { const C = ['', '138,216,255', '255,210,63', '255,106,213'][lv], p = .55 + Math.sin(T * 4 + t.c) * .2, rx = t.k === 'mace' && t.mx != null ? Math.round(t.mx * TS) : cx, ry = t.k === 'mace' && t.my != null ? Math.round(t.my * TS) : py + 8;
      lg.fillStyle = `rgba(${C},${.28 * p})`; lg.beginPath(); lg.arc(rx, ry, 10 + lv * 2, 0, 6.283); lg.fill(); lg.fillStyle = `rgba(${C},${.4 * p})`; lg.beginPath(); lg.arc(rx, ry, 6 + lv, 0, 6.283); lg.fill(); } }
  lg.globalAlpha = t.off > 0 ? .4 : 1;
  switch (t.k) {
    case 'spikes': { const img = t.uses > 0 ? A.spikes : A.blunt; if (t.ceil) { lg.save(); lg.translate(px - 1, py - 1); lg.scale(1, -1); lg.drawImage(img, 0, -img.height); lg.restore(); } else bot(img); break; }
    case 'ball': lg.globalAlpha *= t.uses > 0 ? 1 : .45; mid(A.ball, an ? -1 : 0); break;
    case 'bumper': lg.globalAlpha *= t.uses > 0 ? 1 : .45; if (an) lg.drawImage(A.bumper, cx - 10, py - 2, 20, 20); else mid(A.bumper); break;
    case 'saw': { lg.fillStyle = 'rgba(28,20,38,.55)'; for (let i = -24; i <= 40; i += 4) lg.fillRect(px + i, py + 8, 2, 1); const x = Math.round((t.x == null ? t.c + .5 : t.x) * TS); lg.save(); lg.translate(x, py + 8); lg.rotate(Math.floor(T * 20) * .5236); lg.drawImage(A.saw, -10, -10); lg.restore(); break; }
    case 'firebar': { const a = t.t * 2.1; for (let i = 1; i <= 4; i++) lg.drawImage(A.fire[Math.floor(T * 10 + i) % 2], Math.round(cx + Math.cos(a) * i * .8 * TS) - 5, Math.round(py + 8 + Math.sin(a) * i * .8 * TS) - 5); break; }
    case 'spring': bot(A.spring[an ? 1 : 0]); break;
    case 'geyser': bot(A.vent); if (t.on && !(t.off > 0)) for (let i = 0; i < 9; i++) { const y = fl - 6 - i * 6 - (T * 60 % 6), w = 8 - (i >> 1); lg.fillStyle = i % 2 ? '#fff' : '#bfe8ff'; lg.fillRect(cx - (w >> 1) + (Math.sin(T * 30 + i) > 0 ? 1 : 0), y, w, 5); } break;
    case 'crusher': lg.fillStyle = '#3a3e4a'; lg.fillRect(cx - 1, py, 2, Math.max(0, Math.round((t.y - t.r) * TS))); lg.drawImage(A.crusher[t.st === 1 || t.st === 2 ? 1 : 0], px - 1, Math.round(t.y * TS) - 1); break;
    case 'tesla': bot(A.tesla[an ? 1 : 0]); break;
    case 'chomper': bot(A.chomper[an ? 1 : 0], Math.sin(T * 4 + t.c) > .6 ? 1 : 0); break;
    case 'cannon': lg.drawImage(A.cannon, cx - 10 + (an ? 2 : 0), fl - 14); break;
    case 'bomb': if (!t.used) bot(A.bomb[t.fz > 0 && Math.floor(T * 16) % 2 ? 1 : 0]); else { lg.fillStyle = 'rgba(28,20,38,.5)'; lg.fillRect(px + 3, fl - 2, 10, 2); } break;
    case 'boulder': if (!t.used) { mid(A.rock); lg.fillStyle = '#8a5e28'; lg.fillRect(px + 12, py + 9, 2, 7); } break;
    case 'glue': bot(A.glue); break;
    case 'flame': bot(A.nozzle); if (t.on && !(t.off > 0)) for (let i = 0; i < 10; i++) { const y = fl - 6 - i * 4, w = 9 - i * .7 + Math.sin(T * 40 + i * 2) * 1.5; lg.fillStyle = i < 4 ? '#ffc23a' : '#ff7a1a'; lg.fillRect(Math.round(cx - w / 2 + Math.sin(T * 25 + i) * 1.2), y, Math.round(w), 4); if (i < 3) { lg.fillStyle = '#fff6c0'; lg.fillRect(cx - 1, y, 3, 4); } } break;
    case 'belt': lg.drawImage(A.belt[Math.floor(T * 12) % 4], px, fl - 5); break;
    case 'gold': bot(A.gold); if (Math.floor(T * 3 + t.c) % 3 === 0) { lg.fillStyle = '#fff'; lg.fillRect(px + 3 + (t.c * 7 % 9), fl - 9, 1, 3); lg.fillRect(px + 2 + (t.c * 7 % 9), fl - 8, 3, 1); } break;
    case 'magnet': mid(A.magnet, Math.round(Math.sin(T * 3) * 1.5)); break;
    case 'cloud': mid(A.cloud[an ? 1 : 0], Math.round(Math.sin(T * 2 + t.c) * 1.5) - 2); break;
    case 'freeze': bot(A.freeze); break;
    case 'portal': mid(A.portal[Math.floor(T * 6) % 2]); break;
    case 'mace': { lg.drawImage(A.mount, px + 2, py); const mx = (t.mx == null ? t.c + .5 : t.mx) * TS, my = (t.my == null ? t.r + 3.1 : t.my) * TS; for (let i = 1; i < 9; i++) lg.drawImage(A.link, Math.round(cx + (mx - cx) * i / 9) - 1, Math.round(py + 4 + (my - py - 4) * i / 9) - 1); lg.drawImage(A.mace, Math.round(mx) - 8, Math.round(my) - 8); break; }
    case 'arrows': bot(A.arrows[an ? 1 : 0]); break;
    case 'ballista': bot(A.ballista[t.cd > 2.6 ? 1 : 0]); break;
  }
  lg.globalAlpha = 1;
  const lv = tlv(t); if (lv) { for (let i = 0; i < lv; i++) lg.drawImage(A.star, px + 1 + i * 5, py - 5);
    if (lv >= 2) { const k = Math.floor(T * 8 + t.c) % 6; lg.fillStyle = '#fff6c0'; lg.fillRect(px + 2 + k * 2, py + 2 + (k * 5) % 12, 1, 3); lg.fillRect(px + 1 + k * 2, py + 3 + (k * 5) % 12, 3, 1); }
    if (lv >= 3) for (let i = 0; i < 2; i++) { const a = T * 4 + i * 3.14; lg.fillStyle = '#ff9ae8'; lg.fillRect(Math.round(cx + Math.cos(a) * 9) - 1, Math.round(py + 8 + Math.sin(a) * 9) - 1, 2, 2); } }
}
function drawScene() {
  const T = K.t, A = ART, gy = GR * TS;
  if (!L) { L = document.createElement('canvas'); L.height = LH2; } if (L.width !== S.cols * TS) { L.width = S.cols * TS; lg = L.getContext('2d'); lg.imageSmoothingEnabled = false; }
  if (bgKey !== S.T.n + S.cols) paintBg();
  // only what is on screen (and a little either side) is drawn each frame: the road can be six screens long
  const vx0 = camPx(), vL = vx0 - 48, vR = vx0 + LW + 48, onV = x => x > vL && x < vR;
  lg.drawImage(bgC, vx0, 0, LW, LH2, vx0, 0, LW, LH2);
  // the road, the pits in it, and what has been built
  const lava = S.T.tw === 'all';
  const c0 = Math.max(0, Math.floor(camPx() / TS) - 1), c9 = Math.min(S.cols, c0 + 30);
  for (let c = c0; c < c9; c++) {
    const p = S.pit[c];
    if (!p) { lg.drawImage(tiles.grass, c * TS, gy); for (let r = GR + 1; r < ROWS; r++) lg.drawImage(tiles.dirt, c * TS, r * TS); }
    else { for (let r = GR; r < ROWS; r++) lg.drawImage(tiles.wall, c * TS, r * TS); const wy = gy + 10 + Math.round(Math.sin(T * 3 + c) * 1); lg.fillStyle = lava ? '#e8541a' : '#2a7ad0'; lg.fillRect(c * TS, wy, TS, LH2 - wy); lg.fillStyle = lava ? '#ffc23a' : '#bfe8ff'; lg.fillRect(c * TS + (Math.floor(T * 4 + c) % 2) * 3, wy, 6, 1); lg.fillRect(c * TS + 9, wy + 3, 4, 1);
      if (p.fill >= capOf(p)) { lg.drawImage(A.pile, c * TS - 1, gy - 2); lg.fillStyle = '#5a4630'; lg.fillRect(c * TS, gy + 6, TS, 16); } else for (let i = 0; i < p.fill; i++) lg.drawImage(A.pile, c * TS - 1, gy + 6 - i * 2);
      if (p.snap && p.fill < capOf(p)) { const up = p.bite > 0; lg.drawImage(A.snap[up ? 1 : 0], c * TS, gy + (up ? -2 : 8) + Math.round(Math.sin(T * 2.5 + c) * 1.5)); }
      if (p.plank) lg.drawImage(A.plank, c * TS, gy); lg.fillStyle = INK; if (!S.pit[c - 1]) lg.fillRect(c * TS, gy, 1, 64); if (!S.pit[c + 1]) lg.fillRect(c * TS + 15, gy, 1, 64); }
    for (let r = 1; r < GR; r++) { const b = S.g[c * ROWS + r]; if (!b) continue; if (b.t === 'dirt') lg.drawImage(S.g[c * ROWS + r - 1] ? tiles.dirt : tiles.grass, c * TS, r * TS); else { lg.drawImage(A[b.t], c * TS, r * TS); const k = b.hp / BLOCKHP[b.t]; if (k < .7) lg.drawImage(A.crack[k < .35 ? 1 : 0], c * TS, r * TS); } }
  }
  for (const t of S.traps) if (onV(t.c * TS) || t.k === 'saw' || t.k === 'mace' || t.k === 'firebar') drawTrap(t, T);
  for (const s of S.shots) { if (s.k === 'rock') { lg.save(); lg.translate(Math.round(s.x * TS), Math.round(s.y * TS)); lg.rotate(Math.floor(T * 12) * -.785); lg.drawImage(A.rock, -8, -8); lg.restore(); } else if (s.k === 'arrow' || s.k === 'bolt') { const im = A[s.k]; lg.save(); lg.translate(Math.round(s.x * TS), Math.round(s.y * TS)); lg.rotate(Math.round(Math.atan2(s.vy, s.vx) / .393) * .393 + (s.k === 'bolt' ? Math.PI : 0)); lg.drawImage(im, -im.width / 2, -im.height / 2); lg.restore(); } else lg.drawImage(A.shot, Math.round(s.x * TS) - 5, Math.round(s.y * TS) - 5); }
  if (!lite) for (const h of S.heroes) if (!h.gr && !h.dead && h.vx * h.vx + h.vy * h.vy > 80) { lg.globalAlpha = .25; lg.fillStyle = '#fff'; for (let i = 1; i < 4; i++) lg.fillRect(Math.round((h.x - h.vx * .025 * i) * TS) - 3, Math.round((h.y - h.h / 2 - h.vy * .025 * i) * TS) - 3, 6 - i, 6 - i); lg.globalAlpha = 1; }
  for (const h of S.heroes) if (onV(h.x * TS)) drawHero(h, T);
  if (party) for (const id in pup) { const q = pup[id], seat = Math.max(0, roster.findIndex(p => String(p.id) === id)); if (q.x < 0 || vs.out[id]) continue; const img = A.hero[PKIND[seat % 5]][q.a === 0 ? [0, 1, 2, 1][Math.floor(T * 10) % 4] : q.a], px = Math.round(q.x * TS), py = Math.round(q.y * TS); lg.save(); lg.translate(px, 0); lg.scale(q.f < 0 ? -1 : 1, 1); lg.drawImage(img, -7, py - 17); lg.restore(); }
  // knocked-out heroes spinning away, and the burst rings
  for (const o of kos) { const img = A.hero[o.k][3], w = Math.round(14 * o.sc), hh = Math.round(18 * o.sc), px = Math.round(o.x * TS), py = Math.round(o.y * TS); lg.globalAlpha = o.t > .75 ? Math.max(0, (1 - o.t) / .25) : 1; lg.save(); lg.translate(px, py - hh / 2); lg.rotate(Math.round(o.r / .393) * .393); lg.drawImage(img, -w / 2, -hh / 2, w, hh); lg.restore();
    for (let i = 0; i < 3; i++) { const a = T * 9 + i * 2.09; lg.drawImage(A.star, Math.round(px + Math.cos(a) * 6 * o.sc) - 2, Math.round(py - hh - 3 + Math.sin(a) * 2) - 2); } lg.globalAlpha = 1; }
  for (const r of rings) { const k = r.t / .3, rad = (r.big ? 26 : 13) * (.3 + k * .9); lg.globalAlpha = 1 - k; lg.strokeStyle = r.c; lg.lineWidth = r.big ? 3 : 2; lg.beginPath(); lg.arc(Math.round(r.x * TS), Math.round(r.y * TS), rad, 0, 6.283); lg.stroke(); lg.globalAlpha = 1; }
  for (const p of bits) { const x = Math.round(p.x * TS), y = Math.round(p.y * TS); if (p.spr) lg.drawImage(A[p.spr], x - 2, y - 2); else { lg.fillStyle = p.c; lg.fillRect(x, y, p.s, p.s); } }
  for (const b of bolts) { lg.fillStyle = b.c || (Math.floor(T * 40) % 2 ? '#fff' : '#9ad8ff'); let x = b.x0 * TS, y = b.y0 * TS; for (let i = 1; i <= 6; i++) { const nx2 = (b.x0 + (b.x1 - b.x0) * i / 6) * TS + (i < 6 ? (Math.random() - .5) * 8 : 0), ny = (b.y0 + (b.y1 - b.y0) * i / 6) * TS + (i < 6 ? (Math.random() - .5) * 8 : 0), n = Math.max(Math.abs(nx2 - x), Math.abs(ny - y)) || 1; for (let j = 0; j <= n; j += 1) lg.fillRect(Math.round(x + (nx2 - x) * j / n), Math.round(y + (ny - y) * j / n), 2, 2); x = nx2; y = ny; } }
  if (bootFx) { const k = bootFx.t, y = k < .07 ? gy - 32 - (1 - k / .07) * 200 : k < .3 ? gy - 32 : gy - 32 - (k - .3) * 900, x = Math.round(bootFx.x * TS) - 14; for (let yy = Math.round(y) - 8; yy > -8; yy -= 8) lg.drawImage(A.leg, x + 6, yy); lg.drawImage(A.boot, x, Math.round(y)); }
  if (S.gust > 0) { lg.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 8; i++) lg.fillRect(camPx() + Math.round((T * 300 + i * 61) % 460) - 20, 60 + i * 13, 14, 1); }
  if (S.T.tw === 'dark' && scr === 'run') { lg.fillStyle = 'rgba(10,4,20,.45)'; lg.fillRect(0, 18, (S.cols - 10) * TS, gy - 18); }
}
// while building: a faint grid over the road, and the newest stretch of road glowing so you notice it
function drawGrid(g) {
  if (scr !== 'build' || K.bot || !isVil()) return; const sx = camPx() * 3, c0 = Math.max(1, Math.floor(sx / TP)), c9 = Math.min(S.c1, c0 + 28);
  g.fillStyle = 'rgba(255,255,255,.08)'; for (let c = c0; c <= c9; c++) g.fillRect(c * TP - sx - 1, TP, 2, (GR - 1) * TP); for (let r = 1; r <= GR; r++) g.fillRect(c0 * TP - sx, r * TP - 1, (c9 - c0) * TP, 2);
  if (S.grew) { const x = 3 * TP - sx, w = S.grew * TP, k = .5 + Math.sin(K.t * 5) * .3; g.strokeStyle = `rgba(138,255,176,${k})`; g.lineWidth = 4; g.setLineDash([12, 8]); g.strokeRect(x + 2, TP + 2, w - 4, (GR - 1) * TP); g.setLineDash([]); if (x + w > 0 && x < 1280) tx(g, 'NEW ROAD!', x + w / 2, TP + 26, 12, '#8affb0'); }
}
// the wizard watches from a balcony on his tower, with a mood to match the fight and a speech bubble now and then
function drawWizard(g) {
  if (scr === 'lost' || scr === 'won') return;
  const sx = camPx() * 3, ox = (S.cols - COLS) * TS, cx = (ox + 414) * 3 - sx, by = 246, T = K.t, m = wizNow();
  const f = m === 'dance' || m === 'laugh' ? Math.floor(T * 6) % 2 : Math.floor(T * 2) % 2, img = wizardSprite(K.skin, m, f), sc = 4;
  const on = cx > -120 && cx < 1400;
  if (on) {
    g.fillStyle = INK; g.fillRect(cx - 84, by - 4, 168, 22); g.fillStyle = '#7a6a9a'; g.fillRect(cx - 80, by, 160, 6); g.fillStyle = '#5a4a78'; g.fillRect(cx - 80, by + 6, 160, 8);
    for (let i = 0; i < 6; i++) { g.fillStyle = INK; g.fillRect(cx - 78 + i * 31, by - 30, 8, 30); g.fillStyle = '#7a6a9a'; g.fillRect(cx - 76 + i * 31, by - 28, 4, 28); } g.fillStyle = INK; g.fillRect(cx - 82, by - 36, 164, 8);
    g.imageSmoothingEnabled = false; const hop = m === 'dance' || m === 'laugh' ? -Math.abs(Math.round(Math.sin(T * 12) * 6)) : 0; g.drawImage(img, Math.round(cx - img.width * sc / 2), by - img.height * sc + 14 + hop, img.width * sc, img.height * sc);
    g.fillStyle = '#5a4a78'; g.fillRect(cx - 80, by - 26, 160, 6); g.fillStyle = INK; g.fillRect(cx - 82, by - 28, 164, 2);
  }
  if (wiz.st <= 0 || !wiz.s || scr === 'draft') return; const k = Math.min(1, (2.6 - wiz.st) * 8, wiz.st * 4);
  g.font = NF(16); const tw = Math.min(360, g.measureText(wiz.s).width + 28); let bx = on ? Math.min(1260 - tw, cx - tw - 30) : 1250 - tw, byy = on ? by - 150 : 90;
  if (!on) { panel(g, 1186, 168, 70, 80, '#5a4a78'); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, 22, 16, 1188, 172, 66, 48); byy = 100; bx = 1180 - tw; }
  g.globalAlpha = Math.max(0, k); panel(g, bx, byy, tw, 40, '#fff'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(bx + tw - 30, byy + 38); g.lineTo(bx + tw + 6, byy + 62); g.lineTo(bx + tw - 6, byy + 38); g.fill();
  nx(g, wiz.s, bx + tw / 2, byy + 18, 16, INK); g.globalAlpha = 1;
}
// the wave sign drops in with the horn
function drawBanner(g) {
  if (!banner) return; const t = banner.t, k = t < .3 ? 1 - Math.pow(1 - t / .3, 3) : t > 2 ? Math.max(0, 1 - (t - 2) / .4) : 1, y = -120 + k * 300;
  g.globalAlpha = t > 2 ? k : 1; panel(g, 380, y, 520, 104, banner.boss ? '#c84a2a' : '#8a5cff'); tx(g, banner.s, 640, y + 38, 24, '#fff'); nx(g, banner.sub, 640, y + 78, 16, banner.boss ? '#ffe0a0' : '#e8dcff'); g.globalAlpha = 1;
}
function drawGhost(g) {
  if (K.bot || !tip || tip.y < 54 || tip.y > 588 || (scr !== 'build' && scr !== 'run')) return; const sx = camPx() * 3, c = Math.floor(wx(tip.x)), r = Math.floor(tip.y / TP), T = K.t;
  if (tool === 'boot' || scr === 'run') { if (scr !== 'run') return; const w = (1.25 + .35 * (S.perks.boot || 0)) * TP, ok = S.boot <= 0; g.fillStyle = ok ? 'rgba(255,210,63,.22)' : 'rgba(255,90,60,.15)'; g.fillRect(tip.x - w, 60, w * 2, GR * TP - 60); g.fillStyle = ok ? '#ffd23f' : '#ff7a5a'; g.fillRect(tip.x - w, GR * TP - 4, w * 2, 4); return; }
  if (tool === 'remove') { g.strokeStyle = '#ff7a5a'; g.lineWidth = 4; g.strokeRect(c * TP - sx + 2, r * TP + 2, TP - 4, TP - 4); return; }
  const it = inv[sel]; if (!it || it.n <= 0) return;
  { const mt = mergeAt(it.k, c, r); if (mt) { const gx = c * TP - sx, gy = r * TP, p = .6 + Math.sin(T * 8) * .25; g.fillStyle = `rgba(255,210,63,${.25 * p})`; g.fillRect(gx, gy, TP, TP); g.setLineDash([8, 6]); g.lineDashOffset = -T * 30; g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.strokeRect(gx + 1.5, gy + 1.5, TP - 3, TP - 3); g.setLineDash([]); tx(g, `MERGE: LV${tlv(mt) + 2 > 4 ? 4 : Math.min(4, tlv(mt) + 2)}`, gx + TP / 2, gy - 16, 9, '#ffd23f'); return; } }
  const s = spot(it.k, c, r), yy = (TRAP[it.k].p === 'pit' ? GR : s.r) * TP;
  const gx = s.c * TP - sx; g.fillStyle = s.ok ? 'rgba(120,255,160,.22)' : 'rgba(255,90,60,.22)'; g.fillRect(gx, yy, TP, TP);
  if (!s.ok) { g.save(); g.beginPath(); g.rect(gx, yy, TP, TP); g.clip(); g.fillStyle = 'rgba(255,90,60,.55)'; for (let i = -TP; i < TP; i += 10) { g.beginPath(); g.moveTo(gx + i, yy + TP); g.lineTo(gx + i + 4, yy + TP); g.lineTo(gx + i + TP + 4, yy); g.lineTo(gx + i + TP, yy); g.fill(); } g.restore(); }
  g.setLineDash([8, 6]); g.lineDashOffset = -T * 30; g.strokeStyle = s.ok ? '#8affb0' : '#ff7a5a'; g.lineWidth = 3; g.strokeRect(gx + 1.5, yy + 1.5, TP - 3, TP - 3); g.setLineDash([]);
  if (s.full) tx(g, s.full === 1 ? `TRAP LIMIT ${trapCount()}/${trapCap()}` : s.full === 3 ? 'TOO CROWDED: SPREAD THEM OUT' : s.full === 4 ? `WALL LIMIT ${blockCount()}/${blockCap()}` : `MAX ${kindCap(it.k)} ${TRAP[it.k].n.toUpperCase()}`, gx + TP / 2, yy - 18, 9, '#ff7a5a');
  if (s.ok) { g.globalAlpha = .6 + Math.sin(T * 8) * .15; fit(g, icon(it.k), s.c * TP - sx, yy, TP, TP, 3); g.globalAlpha = 1; }
}
function drawHud(g) {
  g.fillStyle = 'rgba(22,16,42,.88)'; g.fillRect(0, 0, 1280, 54); g.fillStyle = INK; g.fillRect(0, 54, 1280, 4);
  tx(g, S.T.n.toUpperCase(), 74, 19, 14, '#fff', 'left'); if (S.lessons.length && scr === 'run') { const iq = smarts(S.wave), sk = S.lessons.filter(k => SKILLS[k]).length; let t = `Smarts ${iq}/${SMAX}${iq >= SMAX ? ' INSANE' : ''} · ${S.lessons.length - sk} traps learned`; g.font = NF(11); while (g.measureText(t).width > 280 && t.length > 10) t = t.slice(0, -2); nx(g, t, 300, 44, 11, iq >= SMAX ? '#ff7a9a' : '#ffb0a0', 'left'); } tx(g, S.endless ? `ENDLESS WAVE ${Math.max(1, S.wave)}` : `WAVE ${Math.min(WAVES, S.wave + (scr === 'run' ? 0 : 1))}/${WAVES}`, 74, 40, 10, '#ffd23f', 'left');
  if (scr === 'run') { const left = S.queue.length + S.heroes.length, k = S.wn ? 1 - left / S.wn : 0; g.fillStyle = INK; g.fillRect(470, 12, 340, 18); g.fillStyle = '#3a2a5a'; g.fillRect(474, 16, 332, 10); g.fillStyle = '#5cf28a'; g.fillRect(474, 16, Math.max(0, 332 * k), 10); tx(g, `${left} LEFT`, 640, 42, 9, '#d8ccff'); }
  else if (scr === 'build') tx(g, mode === 'vs' && online() ? `BUILD! ${Math.ceil(Math.max(0, buildT))}` : 'BUILD YOUR TRAPS', 640, 20, 13, '#fff'); if (scr === 'build') { const n = trapCount(), m = trapCap(); tx(g, `TRAPS ${n}/${m}`, 1144, 597, 9, n >= m ? '#ff7a5a' : '#8affb0'); tx(g, `WALLS ${blockCount()}/${blockCap()}`, 1144, 613, 9, blockCount() >= blockCap() ? '#ff7a5a' : '#8affb0'); } if (scr !== 'run' && S.T.tw) nx(g, S.T.d, 640, 42, 13, '#d8ccff');
  const n = S.maxHp, w = Math.min(16, 230 / n); for (let i = 0; i < n; i++) { g.fillStyle = INK; g.fillRect(1196 - (n - i) * (w + 4) - 2, 10, w + 4, 22); g.fillStyle = i < S.hp ? '#ff5a7a' : '#3a2a5a'; g.fillRect(1196 - (n - i) * (w + 4), 12, w, 18); if (i < S.hp) { g.fillStyle = '#ffb0c0'; g.fillRect(1196 - (n - i) * (w + 4), 12, w, 4); } }
  tx(g, 'DOOR', 1196 - n * (w + 4) - 10, 22, 10, '#fff', 'right'); if (!party || isVil()) { const gb = goldBump > 0 ? 1 + goldBump * 2.2 : 1; fit(g, ART.coin, 948 - 10 * gb, 43 - 10 * gb, 20 * gb, 20 * gb, 8); tx(g, String(gold()), 962, 43, goldBump > 0 ? 11 : 9, goldBump > 0 ? '#fff6c0' : '#ffd23f', 'left'); } tx(g, `STOPPED ${S.stopped}`, 1194, 43, 9, '#ffd23f', 'right');
  if (mode === 'vs' && online()) roster.forEach((p, i) => { const out = vs.out[p.id]; g.fillStyle = 'rgba(22,16,42,.8)'; g.fillRect(8, 66 + i * 24, 190, 20); g.fillStyle = p.col; g.fillRect(12, 70 + i * 24, 12, 12); nx(g, `${p.name.slice(0, 9)} ${out ? 'OUT' : 'door ' + (p.id === MP.id ? S.hp : vs.hp[p.id] != null ? vs.hp[p.id] : 10)}`, 30, 77 + i * 24, 13, out ? '#888' : '#fff', 'left'); });
  if (coop()) nx(g, `CO-OP · room ${MP.code} · ${roster.length} villains`, 640, 72, 13, '#fff');
}
function drawBar(g) {
  g.fillStyle = 'rgba(22,16,42,.94)'; g.fillRect(0, 624, 1280, 96); g.fillStyle = INK; g.fillRect(0, 620, 1280, 4);
  const build = scr === 'build', run = scr === 'run';
  const SW = Math.min(84, Math.floor(860 / Math.max(1, inv.length))), BW = SW - 12;
  inv.forEach((it, i) => { const x = 14 + i * SW, on = i === sel && tool === 'place' && build, dead = it.n <= 0 || run; panel(g, x, 634, BW, 72, dead ? '#3a3350' : on ? '#f1e4c0' : '#cfc3a0'); if (on) { g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.strokeRect(x - 3, 631, BW + 6, 78); } g.globalAlpha = dead ? .35 : 1; fit(g, icon(it.k), x + 4, 638, BW - 8, 46, 3); g.globalAlpha = 1; tx(g, 'x' + it.n, x + BW - 4, 696, 10, dead ? '#8a80a8' : '#fff', 'right'); if (i < 10) nx(g, String((i + 1) % 10), x + 8, 644, 11, '#5a4a30', 'left'); if (!dead && build) btns.push({ x, y: 630, w: BW + 4, h: 80, fn: () => { sel = i; tool = 'place'; K.sfx(700, .04, 'square', .05); } }); });
  if (!inv.length) nx(g, 'No traps yet', 110, 670, 16, '#8a80a8');
  if (run && inv.length) { g.fillStyle = 'rgba(22,16,42,.6)'; g.fillRect(8, 628, inv.length * SW + 2, 84); tx(g, 'BUILDING LOCKED UNTIL THE WAVE IS OVER', 14 + inv.length * SW / 2, 668, Math.min(11, inv.length * 3), '#ffb0a0'); }
  const it = inv[sel]; if (it && tool === 'place' && build && inv.length < 9) { tx(g, TRAP[it.k].n.toUpperCase(), 14 + inv.length * 84 + 6, 652, 11, '#ffd23f', 'left'); g.font = NF(13); const ws = TRAP[it.k].d.split(' '); let l = '', yy = 674; const W = 870 - (14 + inv.length * 84 + 10); if (W > 120) { for (const wd of ws) { if (g.measureText(l + wd).width > W && l) { nx(g, l.trim(), 14 + inv.length * 84 + 6, yy, 13, '#d8ccff', 'left'); l = ''; yy += 16; } l += wd + ' '; } nx(g, l.trim(), 14 + inv.length * 84 + 6, yy, 13, '#d8ccff', 'left'); } }
  // the boot
  const cdn = run ? Math.max(0, S.boot) : 0, bx = 880; panel(g, bx, 634, 92, 72, tool === 'boot' && run ? '#ffd23f' : '#8a5cff'); if (tool === 'boot' && run) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(bx - 3, 631, 98, 78); }
  g.globalAlpha = run && cdn <= 0 ? 1 : .4; fit(g, ART.boot, bx + 6, 636, 80, 50, 2); g.globalAlpha = 1; if (cdn > 0) { g.fillStyle = 'rgba(22,16,42,.7)'; g.fillRect(bx, 634, 92, 72 * Math.min(1, cdn / 7)); tx(g, Math.ceil(cdn) + '', bx + 46, 664, 18, '#fff'); } tx(g, 'BOOT', bx + 46, 697, 9, run && cdn <= 0 ? '#fff' : '#b8a8e8'); btns.push({ x: bx, y: 630, w: 92, h: 80, fn: () => { tool = 'boot'; if (!run) say('The boot stomps when they are running'); } });
  if (build) { const wait = mode === 'vs' && readyUp; btn(g, 984, 634, 78, 72, 'DIG', () => { tool = tool === 'remove' ? 'place' : 'remove'; }, { c: tool === 'remove' ? '#ff7a5a' : '#6a5a8a', n: 10, sub: 'remove', on: tool === 'remove' }); btn(g, 1074, 634, 140, 72, wait ? 'READY' : 'GO!', askGo, { c: wait ? '#6a5a8a' : '#3fbf5a', n: 20, off: wait, sub: wait ? '' : 'let them in' }); }
  else if (run) btn(g, 1074, 634, 140, 72, spd === 1 ? 'x1' : 'x2', () => { spd = spd === 1 ? 2 : 1; }, { c: '#ffb347', n: 20, sub: 'speed', tc: '#2a1a0a' });
}
// a map of the whole road along the bottom of the play area: land, pits, traps, heroes, and the part you can see
function drawRoadMap(g) {
  if (S.cols <= VIEW + .5 || (scr !== 'build' && scr !== 'run')) return; const y = 590, h = 28, k = MAPW / S.cols, X = c => MAPX + c * k;
  g.fillStyle = INK; g.fillRect(MAPX - 4, y - 4, MAPW + 8, h + 8); g.fillStyle = '#2e2450'; g.fillRect(MAPX, y, MAPW, h);
  for (let c = 0; c < S.cols; c++) { let top = GR; while (top > 1 && S.g[c * ROWS + top - 1] && S.g[c * ROWS + top - 1].t === 'dirt') top--; const hh = S.pit[c] ? 0 : (GR - top + 1) * 3; g.fillStyle = S.pit[c] ? '#2a7ad0' : S.T.top; g.fillRect(X(c), y + h - Math.max(3, hh), Math.ceil(k), Math.max(3, hh)); }
  g.fillStyle = '#ffd23f'; for (const t of S.traps) g.fillRect(X(t.c + .3), y + 3, Math.max(2, k * .5), 4);
  g.fillStyle = '#ff5a7a'; for (const hh of S.heroes) g.fillRect(X(hh.x) - 1, y + 9, 3, 5);
  g.fillStyle = '#5a4a78'; g.fillRect(X(S.cols - 3), y, k * 3, h);
  // the handle: the part of the road on screen. Drag it (or anywhere on the bar) to look along the whole road
  const vx = X(camPx() / TS), vw = VIEW * k; g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(vx, y, vw, h); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(vx, y - 3, vw, h + 6);
  g.fillStyle = '#fff'; for (let i = -1; i <= 1; i++) g.fillRect(vx + vw / 2 + i * 6 - 1, y + h + 5, 2, 6);
  tx(g, '<', MAPX - 26, y + h / 2, 14, cam > .1 ? '#fff' : '#5a4a78'); tx(g, '>', MAPX + MAPW + 24, y + h / 2, 14, cam < camMax() - .1 ? '#fff' : '#5a4a78');
  btns.push({ x: MAPX - 46, y: y - 8, w: 40, h: h + 16, fn: () => scroll(-8) }, { x: MAPX + MAPW + 6, y: y - 8, w: 40, h: h + 16, fn: () => scroll(8) });
  if (scr === 'run' && !camFollow) { panel(g, MAPX + MAPW + 52, y - 2, 92, h + 4, '#3fbf5a'); tx(g, 'FOLLOW', MAPX + MAPW + 98, y + h / 2, 9, '#fff'); btns.push({ x: MAPX + MAPW + 50, y: y - 6, w: 96, h: h + 12, fn: () => { camFollow = true; } }); }
  if (scr === 'build') nx(g, S.grew ? `+${S.grew} new tiles at the gate · drag the bar to see the whole road` : 'Drag the bar to see the whole road', MAPX + 4, y - 13, 12, S.grew ? '#8affb0' : '#d8ccff', 'left');
}
// a proper five-pointed star for the victory screen, painted once
function bigStar() { if (ART.big) return ART.big; return ART.big = mk(15, 15, p => { const g = p.g; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3.1 : 7.3; g.lineTo(7.5 + Math.cos(a) * r, 8 + Math.sin(a) * r); } g.closePath(); g.fillStyle = '#ffd23f'; g.fill();
  const d = g.getImageData(0, 0, 15, 15); for (let i = 0; i < d.data.length; i += 4) { const on = d.data[i + 3] > 110; d.data[i + 3] = on ? 255 : 0; } g.putImageData(d, 0, 0); p.r(6, 3, 2, 3, '#fff6c0').r(4, 6, 2, 1, '#fff6c0'); }); }
// a tower is safe: stars, what it unlocked, and a big button on to the next tower
function drawWon(g) {
  const k = Math.min(1, won.t * 2.5), last = won.ti >= 9, T = K.t; g.fillStyle = `rgba(22,16,42,${.82 * k})`; g.fillRect(0, 0, 1280, 720);
  if (k < 1) return;
  tx(g, TOWERS[won.ti].n.toUpperCase(), 640, 92, 20, '#d8ccff'); tx(g, last ? 'YOU KEPT THEM ALL OUT!' : 'IS SAFE!', 640, 140, last ? 26 : 34, '#ffd23f');
  for (let i = 0; i < 3; i++) { const on = i < won.st, pop = Math.max(0, Math.min(1, (won.t - .5 - i * .25) * 4)), s = on ? 1 + (1 - pop) * .6 : 1; g.save(); g.translate(560 + i * 80, 214); g.scale(s, s); g.globalAlpha = on ? pop : .35; fit(g, bigStar(), -30, -30, 60, 60, 12); g.restore(); if (on && pop > 0 && pop < .3) K.sfx(880 + i * 220, .1, 'square', .06); }
  g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.drawImage(wizardSprite(K.skin, 'dance', Math.floor(T * 6) % 2), 1010, 330 - Math.abs(Math.round(Math.sin(T * 10) * 10)), 132, 168); g.imageSmoothingEnabled = true; panel(g, 980, 270, 200, 46, '#fff'); nx(g, 'Peace and quiet!', 1080, 293, 16, INK);
  nx(g, `Door health left: ${S.hp} of ${S.maxHp} · stopped ${S.stopped} · best combo x${comboBest}`, 640, 266, 16, '#fff');
  if (won.nt.length) { panel(g, 340, 296, 600, 150, '#2e2450'); tx(g, 'NEW TRAPS UNLOCKED', 640, 318, 11, '#8affb0'); const n = won.nt.length; won.nt.forEach((d, i) => { const x = 640 - n * 85 + i * 170 + 10; fit(g, icon(d.k), x, 334, 150, 70, 4); nx(g, d.n, x + 75, 422, 14, '#fff'); }); }
  else if (last) { panel(g, 340, 296, 600, 150, '#2e2450'); wrap(g, 'Every tower is safe. Try ENDLESS to see how long you last against a horde that never stops learning, or go back for three stars on every tower.', 640, 340, 540, 16, '#fff', 24); }
  else { panel(g, 340, 296, 600, 150, '#2e2450'); wrap(g, `Next: ${TOWERS[won.ti + 1].n}. ${TOWERS[won.ti + 1].d}`, 640, 350, 540, 16, '#fff', 24); }
  const bob = Math.round(Math.sin(T * 5) * 3);
  if (!last) btn(g, 440, 478 + bob, 400, 92, `NEXT: ${TOWERS[won.ti + 1].n.toUpperCase()}`, nextTower, { c: '#3fbf5a', n: TOWERS[won.ti + 1].n.length > 13 ? 14 : 17, sub: `Tower ${won.ti + 2} of 10 · press Space` });
  else btn(g, 440, 478 + bob, 400, 92, 'ENDLESS', () => { won = null; begin(Math.floor(Math.random() * 10), 1 + Math.floor(Math.random() * 1e9), { endless: true, kind: 'endless', u: 9 }); }, { c: '#ff9f43', n: 20, sub: 'The horde never stops coming' });
  btn(g, 440, 596, 190, 64, 'PLAY AGAIN', againTower, { c: '#8a5cff', n: 12 }); btn(g, 650, 596, 190, 64, 'TOWER MAP', toMap, { c: '#4a4266', n: 12 });
}
function drawPad(g) {
  g.fillStyle = 'rgba(22,16,42,.94)'; g.fillRect(0, 624, 1280, 96); g.fillStyle = INK; g.fillRect(0, 620, 1280, 4);
  const b = (x, w, s, on) => { panel(g, x, 634, w, 72, on ? '#ffd23f' : '#8a5cff'); tx(g, s, x + w / 2, 668, 14, '#fff'); };
  b(20, 160, '<', pad.x < 0); b(200, 160, '>', pad.x > 0); b(880, 170, 'DASH', pad.dash); b(1070, 150, 'JUMP', pad.jump);
  const out = party.lives <= 0 && !party.my; tx(g, out ? 'OUT OF LIVES: WATCH!' : scr === 'run' ? 'LIVES ' + '♥'.repeat(Math.max(0, party.lives)) : 'THE VILLAIN IS BUILDING...', 640, 656, 12, out ? '#ff7a5a' : '#fff'); nx(g, 'A/D or arrows run · W or Space jump · Shift dash · reach the door for 3 points', 640, 690, 13, '#d8ccff');
}
// the shop between waves: gold from the last wave buys cards. One is free, a perk sometimes shows up, rerolls get dearer
function drawDraft(g) {
  g.fillStyle = 'rgba(22,16,42,.84)'; g.fillRect(0, 54, 1280, 666); const vil = isVil(), G = gold(), lb = S.lastBonus;
  tx(g, S.wave ? (S.wgot ? `WAVE ${S.wave} HELD` : `WAVE ${S.wave}: NOT ONE GOT IN!`) : S.T.n.toUpperCase(), 520, 92, 20, '#fff');
  nx(g, !vil ? 'The villain is shopping for traps...' : S.wave && lb ? `+${lb.b} gold for the wave${lb.clean ? ' (+10 for a clean one)' : ''} · coins from every hero you stop` : 'Buy traps with gold. Every hero you stop pays more.', 520, 124, 15, '#d8ccff');
  panel(g, 1040, 70, 200, 66, '#5a4422'); fit(g, ART.coin, 1052, 82, 40, 40, 4); tx(g, String(G), 1226, 104, 22, '#ffd23f', 'right');
  if (wiz.st > 0 && wiz.s) { const f = Math.floor(K.t * 4) % 2; g.imageSmoothingEnabled = false; panel(g, 24, 70, 64, 64, '#5a4a78'); g.drawImage(wizardSprite(K.skin, wizNow(), f), 0, 0, 22, 16, 26, 74, 60, 44); g.font = NF(14); const tw = Math.min(250, g.measureText(wiz.s).width + 24); panel(g, 100, 80, tw, 34, '#fff'); nx(g, wiz.s, 100 + tw / 2, 96, 14, INK); }
  const n = offers.length, w = 204, gap = 16, x0 = 640 - (n * w + (n - 1) * gap) / 2; shopT += 1 / 60;
  const late = [];
  offers.forEach((o, i) => {
    const pop = Math.min(1, Math.max(0, (shopT - i * .07) * 6)), x = x0 + i * (w + gap), y = 154 + Math.round((1 - pop) * 60) + (o.sold ? 10 : Math.round(Math.sin(K.t * 3 + i) * 2)), d = o.perk ? PERKS.find(p => p.k === o.perk) : TRAP[o.k], can = G >= o.price;
    if (pop <= 0) return; g.globalAlpha = pop;
    panel(g, x, y, w, 300, o.perk ? '#c8a8ff' : '#f1e4c0'); g.fillStyle = INK; g.fillRect(x + 10, y + 42, w - 20, 4); tx(g, d.n.toUpperCase(), x + w / 2, y + 23, d.n.length > 11 ? 10 : 12, INK, 'center', false);
    g.fillStyle = o.perk ? '#8a5cff' : '#e2d2a4'; g.fillRect(x + 14, y + 54, w - 28, 112); g.fillStyle = 'rgba(28,20,38,.12)'; for (let k = 1; k < 4; k++) { g.fillRect(x + 14 + k * (w - 28) / 4, y + 54, 2, 112); g.fillRect(x + 14, y + 54 + k * 28, w - 28, 2); }
    if (o.perk) fit(g, ART.star, x + 14, y + 54, w - 28, 112, 12); else fit(g, icon(o.k), x + 24, y + 60, w - 48, 100, 5);
    if (!o.perk && TRAP[o.k].u > 0 && TRAP[o.k].u === S.ti && kind === 'camp') tx(g, 'NEW!', x + w - 18, y + 66, 9, '#ff5a7a', 'right');
    wrap(g, d.d, x + w / 2, y + 186, w - 24, 13, '#3a2e4a', 17);
    g.fillStyle = INK; g.fillRect(x + 10, y + 240, w - 20, 4);
    if (o.perk) tx(g, 'PERK', x + 18, y + 270, 11, '#5a2aa8', 'left', false); else { tx(g, 'BUILD', x + 18, y + 270, 11, INK, 'left', false); tx(g, 'x' + o.b, x + 84, y + 270, 15, '#8a1a2a', 'left', false); }
    if (o.free) tx(g, 'FREE', x + w - 16, y + 270, 14, '#2f9a4a', 'right', false); else { fit(g, ART.coin, x + w - 82, y + 258, 24, 24, 3); tx(g, String(o.price), x + w - 16, y + 270, 14, can ? '#8a5a00' : '#c8242a', 'right', false); }
    if (!o.perk && !o.sold && canUp(o.k) && owns(o.k)) { const up = upPrice(o.k), ok = G >= up, bx = x + 14, by = y + 56, bw = w - 28; const hv = hov(bx, by, bw, 30); panel(g, bx, by - (hv ? 2 : 0), bw, 30, ok ? '#ff9f43' : '#6a5a4a'); tx(g, `UPGRADE LV${lvOf(o.k) + 2}`, bx + 8, by + 15 - (hv ? 2 : 0), 9, '#fff', 'left'); tx(g, String(up), bx + bw - 8, by + 15 - (hv ? 2 : 0), 10, ok ? '#fff6c0' : '#c8a0a0', 'right'); if (vil) late.push({ x: bx, y: by - 4, w: bw, h: 36, fn: () => shopAsk({ a: 'up', i }) }); }
    if (!o.perk && lvOf(o.k)) for (let s2 = 0; s2 <= lvOf(o.k); s2++) fit(g, ART.star, x + 18 + s2 * 18, y + 146, 16, 16, 3);
    if (o.sold) { g.fillStyle = 'rgba(22,16,42,.72)'; g.fillRect(x - 4, y - 4, w + 8, 308); g.save(); g.translate(x + w / 2, y + 140); g.rotate(-.2); tx(g, o.upd ? 'LEVEL UP!' : 'SOLD', 0, 0, o.upd ? 16 : 22, o.upd ? '#ffd23f' : '#8affb0'); g.restore(); }
    else { if (!can) { g.fillStyle = 'rgba(22,16,42,.35)'; g.fillRect(x, y, w, 300); } if (vil) btns.push({ x, y: 150, w, h: 310, fn: () => shopAsk({ a: 'buy', i }) }); tx(g, String(i + 1), x + 4, y + 4, 9, '#fff', 'left'); }
    g.globalAlpha = 1;
  });
  btns.push(...late);   // upgrade buttons sit on top of their cards
  if (vil) {
    btn(g, 352, 476, 270, 62, `REROLL  ${S.rr}`, () => shopAsk({ a: 'reroll' }), { c: G >= S.rr ? '#3e9cf0' : '#4a4266', off: G < S.rr, n: 13, sub: 'New cards, dearer each time' });
    btn(g, 658, 476, 270, 62, 'TO THE BUILDING!', () => shopAsk({ a: 'shopdone' }), { c: '#3fbf5a', n: 12, sub: 'Gold you keep carries over · Enter' });
  }
  // what the next wave is, and what the horde has learned, so you can shop for it
  const nw = nextWaveInfo(), nl = lessonsFor(S.wave + 1), iq = smarts(S.wave + 1);
  panel(g, 36, 566, 380, 128, '#2e2450'); tx(g, `NEXT: WAVE ${S.wave + 1}`, 52, 586, 10, '#ffd23f', 'left'); nx(g, `About ${nw.n} heroes${nw.boss ? ' and a CHAMPION' : ''}`, 52, 612, 14, nw.boss ? '#ffb0a0' : '#fff', 'left');
  nw.kinds.forEach((k, i) => { if (i < 7) fit(g, ART.hero[k][0], 52 + i * 48, 628, 40, 50, 3); }); if (nw.boss) fit(g, ART.crown, 52 + Math.min(7, nw.kinds.length) * 48, 638, 40, 30, 3);
  panel(g, 448, 566, 420, 128, '#2e2450'); tx(g, 'HORDE SMARTS', 464, 586, 9, '#ffd23f', 'left'); for (let i = 0; i < SMAX; i++) { g.fillStyle = INK; g.fillRect(620 + i * 23, 579, 20, 14); g.fillStyle = i < iq ? (i >= 8 ? '#ff3a6a' : '#ff7a5a') : '#4a3a6a'; g.fillRect(622 + i * 23, 581, 16, 10); } if (iq >= 10) tx(g, 'INSANE', 850, 600, 8, '#ff3a6a', 'right');
  if (!nl.length) nx(g, iq ? 'Nothing has hurt them enough to learn from yet.' : 'Still clueless. Enjoy it while it lasts!', 464, 618, 13, '#d8ccff', 'left');
  else { nx(g, 'Next wave they will:', 464, 610, 13, '#d8ccff', 'left'); const parts = nl.map(k => LESSON[k]); let l = '', y = 632; g.font = NF(13); for (const t of parts) { if (g.measureText(l + t + ', ').width > 390 && l) { if (y < 680) nx(g, l, 464, y, 13, '#fff', 'left'); l = ''; y += 18; } l += t + (t === parts[parts.length - 1] ? '' : ', '); } if (y < 690) nx(g, l, 464, y, 13, '#fff', 'left'); }
  panel(g, 900, 566, 344, 128, '#2e2450'); tx(g, 'YOUR TRAPS', 916, 586, 9, '#ffd23f', 'left'); const have = inv.filter(q => q.n > 0);
  if (!have.length) nx(g, 'Nothing yet: buy something!', 1072, 630, 13, '#d8ccff'); else have.forEach((it, i) => { if (i > 9) return; const x = 916 + (i % 5) * 64, y = 600 + Math.floor(i / 5) * 46; fit(g, icon(it.k), x, y, 36, 34, 2); tx(g, 'x' + it.n, x + 38, y + 24, 8, '#fff', 'left'); });
}
function miniTower(i) {
  const A = ART; if (!A.mini) A.mini = []; if (A.mini[i]) return A.mini[i]; const T = TOWERS[i], ts = tileSet(T);
  return A.mini[i] = mk(72, 48, p => { const g = p.g; for (let k = 0; k < 6; k++) { const a = parseInt(T.sky[0].slice(1), 16), b = parseInt(T.sky[1].slice(1), 16), f = s => Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * k / 5); p.r(0, k * 6, 72, 6, `rgb(${f(16)},${f(8)},${f(0)})`); }
    for (let x = 0; x < 72; x++) { const h = 9 + Math.sin(x * .12 + i) * 5; p.r(x, 36 - h, 1, h, T.hill); } for (let c = 0; c < 5; c++) g.drawImage(ts.grass, c * 16, 36); for (let r = 0; r < 2; r++) g.drawImage(A.tower, 50, 4 + r * 16); p.r(50, 0, 5, 4, '#5a4a78').r(61, 0, 5, 4, '#5a4a78'); g.drawImage(A.hero.walker[0], 10, 19); g.drawImage(A.hero[T.who[T.who.length - 1]][2], 26, 19); }, false);
}
// the title screen: a little scene of the horde marching on the wizard's tower, the ten towers, and the ways to play
function menuScene(g) {
  const T = K.t, A = ART; g.fillStyle = '#16102a'; g.fillRect(K.view.x0, K.view.y0, K.view.x1 - K.view.x0, K.view.y1 - K.view.y0);
  const sky = g.createLinearGradient(0, 0, 0, 200); sky.addColorStop(0, '#1e1446'); sky.addColorStop(1, '#5a3a8a'); g.fillStyle = sky; g.fillRect(0, 0, 1280, 200);
  g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { const tw = (Math.sin(T * 2 + i * 7.3) + 1) / 2; g.globalAlpha = .3 + tw * .7; g.fillRect((i * 211) % 1280, (i * 67) % 150, i % 5 ? 2 : 4, i % 5 ? 2 : 4); } g.globalAlpha = 1;
  g.fillStyle = '#f0f0d8'; g.beginPath(); g.arc(1010, 62, 30, 0, 7); g.fill(); g.fillStyle = '#c8c8b0'; g.fillRect(996, 52, 8, 8); g.fillRect(1018, 70, 6, 6);
  g.fillStyle = '#3a2a66'; for (let x = 0; x < 1280; x += 8) { const h = 40 + Math.sin(x * .007 + 1) * 18 + Math.sin(x * .021) * 8; g.fillRect(x, 200 - h, 8, h); }
  g.fillStyle = '#2a1e4e'; for (let x = 0; x < 1280; x += 8) { const h = 22 + Math.sin(x * .013 + 3) * 10; g.fillRect(x, 200 - h, 8, h); }
  g.fillStyle = '#3fae58'; g.fillRect(0, 194, 1280, 8); g.fillStyle = '#2f8a44'; g.fillRect(0, 202, 1280, 6); g.fillStyle = INK; g.fillRect(0, 208, 1280, 4);
  // the tower with the wizard laughing on his balcony
  g.imageSmoothingEnabled = false; for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) g.drawImage(A.tower, 1100 + c * 32, 34 + r * 32, 32, 32);
  for (let i = 0; i < 3; i++) { g.fillStyle = '#5a4a78'; g.fillRect(1100 + i * 34, 22, 22, 14); g.fillStyle = INK; g.fillRect(1100 + i * 34, 20, 22, 2); }
  g.drawImage(A.door, 1132, 140, 32, 54); const wm = Math.floor(T / 3) % 3 === 0 ? 'laugh' : 'grin', wf = Math.floor(T * 6) % 2;
  g.drawImage(wizardSprite(K.skin, wm, wf), 1116, 18 + (wm === 'laugh' ? -Math.abs(Math.round(Math.sin(T * 12) * 3)) : 0), 66, 84); g.fillStyle = INK; g.fillRect(1090, 96, 118, 8); g.fillStyle = '#7a6a9a'; g.fillRect(1092, 98, 114, 4);
  // the horde, marching in and bouncing off the door
  const kinds = Object.keys(HEROES); for (let i = 0; i < 9; i++) { const k = kinds[i % kinds.length], x = ((T * 46 + i * 120) % 1150) - 40, f = [0, 1, 2, 1][Math.floor(T * 8 + i) % 4], hop = x > 1040 ? Math.round(Math.sin((x - 1040) / 30) * 18) : 0; if (x > 1090) continue; g.drawImage(A.hero[k][f], Math.round(x), 158 - Math.abs(hop), 28, 36); }
  g.imageSmoothingEnabled = true;
}
function lockIcon(g, x, y) { g.fillStyle = INK; g.fillRect(x - 14, y - 4, 28, 22); g.fillRect(x - 10, y - 16, 4, 14); g.fillRect(x + 6, y - 16, 4, 14); g.fillRect(x - 10, y - 18, 20, 4); g.fillStyle = '#ffd23f'; g.fillRect(x - 12, y - 2, 24, 18); g.fillStyle = INK; g.fillRect(x - 2, y + 3, 4, 8); }
function drawMenu(g) {
  makeArt(); menuScene(g); const s = sv(), cl = cleared(), T = K.t, stars = s.stars.reduce((a, b) => a + b, 0);
  // the logo, each letter bobbing on its own
  const title = 'KEEP OUT!'; g.font = PF(50); let lx = 70; for (let i = 0; i < title.length; i++) { const ch = title[i], w = g.measureText(ch).width, y = 82 + Math.round(Math.sin(T * 3 + i * .7) * 5); tx(g, ch, lx + w / 2, y, 50, i > 4 ? '#ff7a5a' : '#ffd23f'); lx += w + 2; }
  nx(g, 'You are the villain. Build traps. Stomp the horde.', 72, 134, 18, '#e8dcff', 'left');
  panel(g, 640, 30, 300, 92, '#2e2450'); g.imageSmoothingEnabled = false; fit(g, bigStar(), 652, 40, 36, 36, 3); tx(g, `${stars}/30`, 700, 58, 14, '#ffd23f', 'left');
  fit(g, ART.coin, 652, 82, 30, 30, 5); tx(g, String(K.save.coins), 700, 97, 12, '#ffd23f', 'left'); tx(g, `${TRAPS.filter(t => t.u <= cl).length}/${TRAPS.length}`, 920, 58, 11, '#8affb0', 'right'); nx(g, 'traps', 920, 78, 13, '#a89ad0', 'right'); tx(g, String(s.endless), 920, 100, 11, '#ff9f43', 'right'); nx(g, 'best endless', 868, 101, 12, '#a89ad0', 'right');
  // the ten towers
  tx(g, 'CHOOSE A TOWER', 70, 236, 11, '#d8ccff', 'left');
  TOWERS.forEach((Tw, i) => {
    const open = i <= cl, nextOne = open && !s.stars[i], x = 70 + (i % 5) * 232, h0 = hov(x, 252 + Math.floor(i / 5) * 164, 212, 150) && open, y = 252 + Math.floor(i / 5) * 164 - (h0 ? 4 : 0);
    panel(g, x, y, 212, 150, open ? (h0 ? '#4a3a7a' : '#2e2450') : '#241c3a'); g.imageSmoothingEnabled = false; g.drawImage(miniTower(i), x + 4, y + 4, 204, 112); g.fillStyle = INK; g.fillRect(x, y + 116, 212, 4);
    tx(g, (i + 1) + '. ' + Tw.n.toUpperCase(), x + 10, y + 134, Tw.n.length > 13 ? 8 : 9, '#fff', 'left');
    if (open) { for (let k = 0; k < 3; k++) { g.globalAlpha = k < s.stars[i] ? 1 : .25; fit(g, bigStar(), x + 140 + k * 22, y + 8, 20, 20, 2); } g.globalAlpha = 1;
      if (Tw.tw) { g.fillStyle = 'rgba(22,16,42,.85)'; g.fillRect(x + 6, y + 92, 150, 20); tx(g, Tw.d.split(':')[0], x + 12, y + 102, 7, '#ffd23f', 'left', false); }
      if (nextOne) { const p = 1 + Math.sin(T * 6) * .06; g.save(); g.translate(x + 36, y + 18); g.scale(p, p); panel(g, -30, -12, 60, 24, '#3fbf5a'); tx(g, 'NEXT', 0, 0, 9, '#fff'); g.restore(); }
      btns.push({ x, y, w: 212, h: 150, fn: () => begin(i, 1000 + i * 77 + (s.stars[i] ? Math.floor(Math.random() * 9999) : 0)) }); }
    else { g.fillStyle = 'rgba(22,16,42,.72)'; g.fillRect(x, y, 212, 116); lockIcon(g, x + 106, y + 52); nx(g, `Clear tower ${i}`, x + 106, y + 98, 13, '#d8ccff'); }
  });
  // the ways to play
  const y = 588, td = s.day === String(today()), modes = [
    ['ENDLESS', () => begin(Math.floor(Math.random() * 10), 1 + Math.floor(Math.random() * 1e9), { endless: true, kind: 'endless', u: cl }), cl >= 2 ? '#ff9f43' : '#4a4266', cl >= 2 ? `Best: ${s.endless} waves` : 'Clear 2 towers', cl < 2, 'tank'],
    ['DAILY', () => { const d = today(); begin(d % 10, d, { kind: 'daily', u: Math.max(cl, 3) }); }, '#3fbf5a', td ? `Best today: ${s.dayBest}` : 'Same for everyone', false, 'runner'],
    ['CO-OP', () => mpSetup('coop'), '#3e9cf0', 'Friends, one tower', false, 'shield'],
    ['VERSUS', () => mpSetup('vs'), '#e85aa8', 'A tower each', false, 'ninja'],
    ['PARTY', () => mpSetup('party'), '#8a5cff', 'Friends PLAY the heroes', false, 'walker']];
  modes.forEach(([n, fn, c, sub, off, hk], i) => { const x = 70 + i * 232; btn(g, x, y, 212, 78, n, fn, { c, sub, off, n: 15 }); const hy = hov(x, y, 212, 78) && !off ? -3 : 0; g.imageSmoothingEnabled = false; const im = ART.hero[HEROES[hk] ? hk : 'walker'][Math.floor(T * 6 + i) % 2 ? 1 : 0]; g.drawImage(im, x + 8, y + 10 + hy, 21, 27); g.imageSmoothingEnabled = true; });
  nx(g, `${TRAPS.length} traps · ${Object.keys(HEROES).length} kinds of hero · a horde that learns · champions every 4th wave`, 640, 696, 14, '#a89ad0');
}
// they got in: the wizard sweats, you see what beat you, and one big button puts you straight back in
function drawLost(g) {
  const k = Math.min(1, lost.t * 2.5), T = K.t; g.fillStyle = `rgba(30,10,24,${.84 * k})`; g.fillRect(0, 0, 1280, 720); if (k < 1) return;
  const sh = lost.t < 1 ? Math.round(Math.sin(lost.t * 60) * (1 - lost.t) * 8) : 0;
  tx(g, lost.endless ? 'THE HORDE WINS' : lost.name.toUpperCase(), 640 + sh, 84, 18, '#ffb0a0'); tx(g, 'THEY GOT IN!', 640 + sh, 136, 40, '#ff7a5a');
  g.imageSmoothingEnabled = false; const f = Math.floor(T * 4) % 2; g.drawImage(wizardSprite(K.skin, 'gasp', f), 150, 220, 132, 168); g.imageSmoothingEnabled = true;
  panel(g, 108, 400, 220, 52, '#fff'); nx(g, ['My door!', 'Not again...', 'Unbelievable!'][Math.floor(lost.t / 3) % 3], 218, 426, 17, INK);
  panel(g, 380, 186, 520, 250, '#2e2450');
  const rows = lost.endless ? [['Waves held', String(Math.max(0, lost.w - 1))], ['Best ever', `${lost.best} waves`], ['Heroes stopped', String(lost.stopped)], ['Best combo', 'x' + lost.combo]] : [['Fell on', `wave ${lost.w} of ${WAVES}`], ['Heroes stopped', String(lost.stopped)], ['Best combo', 'x' + lost.combo], ['Horde smarts', `${lost.iq}/${SMAX}${lost.iq >= SMAX ? ' INSANE' : ''}`]];
  rows.forEach(([a, b], i) => { nx(g, a, 410, 222 + i * 40, 17, '#d8ccff', 'left'); tx(g, b, 870, 222 + i * 40, 12, '#fff', 'right'); });
  g.fillStyle = INK; g.fillRect(400, 378, 480, 3); wrap(g, lost.knew.length ? `They had learned to ${lost.knew.map(q => LESSON[q]).join(', ')}. Mix in traps they don't know yet, and save the boot for champions.` : 'Spread your traps out, mix kinds the horde has not seen, and stomp the champions with the boot.', 640, 400, 480, 14, '#ffd8b0', 18);
  const bob = Math.round(Math.sin(T * 5) * 3);
  btn(g, 440, 468 + bob, 400, 92, 'TRY AGAIN', retry, { c: '#3fbf5a', n: 20, sub: 'press Space' });
  btn(g, 440, 584, 190, 64, 'TOWER MAP', toMap, { c: '#4a4266', n: 12 }); btn(g, 650, 584, 190, 64, 'ENDLESS', () => { lost = null; begin(Math.floor(Math.random() * 10), 1 + Math.floor(Math.random() * 1e9), { endless: true, kind: 'endless', u: cleared() }); }, { c: cleared() >= 2 ? '#ff9f43' : '#4a4266', off: cleared() < 2, n: 12 });
}
GAME.draw = function (g) {
  btns = [];
  if (scr === 'menu' || !S) { drawMenu(g); return; }
  makeArt(); g.fillStyle = '#16102a'; g.fillRect(K.view.x0, K.view.y0, K.view.x1 - K.view.x0, K.view.y1 - K.view.y0);
  drawScene(); g.imageSmoothingEnabled = false; g.drawImage(L, camPx(), 0, LW, LH2, 0, 0, LW * 3, LH2 * 3); g.imageSmoothingEnabled = true; const SX = camPx() * 3;
  for (const p of shouts) { const k = Math.min(1, p.t * 8); g.globalAlpha = p.t > .8 ? Math.max(0, (1.1 - p.t) / .3) : 1; tx(g, p.s, p.x * TP - SX, p.y * TP - p.t * 40, Math.round(p.n * (.6 + .4 * k))); g.fillStyle = p.c; g.fillText(p.s, p.x * TP - SX, p.y * TP - p.t * 40); g.globalAlpha = 1; }
  if (combo >= 3 && scr === 'run') { const k = 1 + Math.max(0, comboT - 1.1) * 2.5; tx(g, 'x' + combo, 640, 176, Math.round(Math.min(64, 26 + combo) * k), combo >= 20 ? '#ff7a5a' : '#ffd23f'); tx(g, 'COMBO', 640, 176 + Math.min(64, 26 + combo) * .75 + 8, 10, '#fff'); }
  if (K.bot) return;
  if (party) { for (const id in pup) { const q = pup[id], p = roster.find(r => String(r.id) === id); if (p && q.x >= 0) tx(g, p.name.slice(0, 8), q.x * TP - SX, q.y * TP - 66, 8, p.col); } if (party.my) tx(g, 'YOU', party.my.x * TP - SX, party.my.y * TP - 66, 9, '#fff'); }
  drawWizard(g); drawGrid(g);
  if (flyC.length) { g.imageSmoothingEnabled = false; for (const c of flyC) { if (c.t < 0) continue; const k = c.t / .55, e = k * k * (3 - 2 * k), x = c.x0 + (948 - c.x0) * e, y = c.y0 + (43 - c.y0) * e - Math.sin(k * 3.14) * 120, s = 22 - k * 6; g.drawImage(ART.coin, Math.round(x - s / 2), Math.round(y - s / 2), s, s); } }
  if (party && !isVil()) { drawHud(g); drawPad(g); } else { drawGhost(g); drawHud(g); drawBar(g); }
  drawBanner(g);
  drawRoadMap(g);
  if (party) roster.forEach((p, i) => { g.fillStyle = 'rgba(22,16,42,.82)'; g.fillRect(8, 66 + i * 26, 210, 22); g.fillStyle = p.col; g.fillRect(12, 70 + i * 26, 14, 14); nx(g, `${p.id === party.vil ? 'VILLAIN ' : ''}${p.name.slice(0, 9)}`, 32, 78 + i * 26, 13, vs.out[p.id] ? '#888' : '#fff', 'left'); tx(g, String(party.pts[p.id] || 0), 210, 78 + i * 26, 10, '#ffd23f', 'right', false); });
  if (scr === 'draft') drawDraft(g);
  if (scr === 'won' && won) drawWon(g);
  if (scr === 'wait') { panel(g, 300, 280, 680, 120, '#2e2450'); tx(g, waitMsg.toUpperCase(), 640, 326, waitMsg.length > 40 ? 10 : 13, '#fff'); for (let i = 0; i < 5; i++) { const a = (Math.floor(K.t * 8) + i) % 5; g.fillStyle = a === 0 ? '#ffd23f' : '#5a4a8a'; g.fillRect(600 + i * 18, 362, 12, 12); } }
  if (scr === 'lost' && lost) drawLost(g);
  if (noteT > 0 && note) { g.globalAlpha = Math.min(1, noteT * 2); g.font = PF(14); const w = g.measureText(note).width + 44; panel(g, 640 - w / 2, 78, w, 40, '#2e2450'); tx(g, note, 640, 97, 14, '#ffd23f'); g.globalAlpha = 1; }
};
GAME.drawSkin = (g, s, size) => { makeArt(); g.imageSmoothingEnabled = false; const w = wizardSprite(s, false); g.drawImage(w, -size * .75, -size * .95, size * 1.5, size * 1.9); };
