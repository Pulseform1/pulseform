/* Critter Breeder draft: fight effects. Effects are drawn on a quarter-size layer (one layer pixel = 4 screen pixels),
   their alpha is snapped hard so they stay crisp pixel art, then the layer is laid over the scene with a two-step
   additive bloom so fire, lightning and light really glow. Coordinates passed to the effects are layer pixels. */
'use strict';
function fxLayer() { const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; return cv.getContext('2d', { willReadFrequently: true }); }
const DK = fxLayer();
function fxComposite(g, L, bloom = .85) {
  { const im = DK.getImageData(0, 0, 320, 180), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] < 90 ? 0 : 255; DK.putImageData(im, 0, 0); g.save(); g.imageSmoothingEnabled = false; g.drawImage(DK.canvas, 0, 0, 1280, 720); g.restore(); DK.clearRect(0, 0, 320, 180); }
  const im = L.getImageData(0, 0, 320, 180), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] < 90 ? 0 : 255; L.putImageData(im, 0, 0);
  g.save(); g.imageSmoothingEnabled = false; g.drawImage(L.canvas, 0, 0, 1280, 720);
  g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.filter = 'blur(10px)'; g.globalAlpha = bloom * .7; g.drawImage(L.canvas, 0, 0, 1280, 720);
  g.filter = 'blur(36px)'; g.globalAlpha = bloom * .55; g.drawImage(L.canvas, 0, 0, 1280, 720); g.restore();
}
const C = (L, x, y, r, c) => { L.fillStyle = c; L.beginPath(); L.arc(x, y, Math.max(.6, r), 0, TAU); L.fill(); };
const Ln = (L, pts, c, w) => sk(L, pts, c, w);
function starShape(L, x, y, r1, r2, n, c, rot = 0, R) { L.fillStyle = c; L.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? r2 : r1 * (R ? .75 + R() * .5 : 1); i ? L.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : L.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } L.closePath(); L.fill(); }
function ring(L, x, y, r, w, c, sq = 1) { L.strokeStyle = c; L.lineWidth = w; L.beginPath(); L.ellipse(x, y, r, r * sq, 0, 0, TAU); L.stroke(); }
function debris(L, R, x, y, n, cols, sp, up = 0) { for (let i = 0; i < n; i++) { const a = R() * TAU, d = sp * (.3 + R() * .7), s = R() < .3 ? 2 : 1; L.fillStyle = cols[i % cols.length]; L.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d * .7 - up * R()), s, s); } }
function smoke(L, R, x, y, n, r, c) { for (let i = 0; i < n; i++) { const a = R() * TAU, d = r * (.4 + R() * .8); C(L, x + Math.cos(a) * d, y + Math.sin(a) * d * .6 - r * .3, r * (.3 + R() * .35), c); } }
// an explosion: a ragged star in layers, hot core, a ring, sparks and debris
function explode(L, R, x, y, r, cols, o = {}) {
  if (o.smoke) smoke(DK, R, x, y - r * .3, 9, r * .9, o.smoke);
  starShape(L, x, y, r * 1.35, r * .55, 9, cols[0], R() * 2, R); starShape(L, x, y, r * 1.05, r * .48, 9, cols[1], R() * 2, R); C(L, x, y, r * .62, cols[2]); C(L, x, y, r * .34, cols[3]);
  ring(L, x, y, r * 1.7, 1, cols[1], .55); ring(L, x, y, r * 2.2, 1, cols[0], .4);
  for (let i = 0; i < 10; i++) { const a = R() * TAU, d1 = r * 1.2, d2 = r * (1.8 + R()); Ln(L, [[x + Math.cos(a) * d1, y + Math.sin(a) * d1], [x + Math.cos(a) * d2, y + Math.sin(a) * d2]], cols[i % 2 ? 1 : 3], 1); }
  debris(L, R, x, y, 22, [cols[1], cols[3], '#ffffff'], r * 2.6, r);
}
function fireball(L, R, x0, y0, x1, y1) {
  for (let i = 0; i < 34; i++) { const f = i / 34, x = x1 + (x0 - x1) * f + (R() - .5) * 8 * f, y = y1 + (y0 - y1) * f + (R() - .5) * 8 * f, r = (1 - f) * 7 + .8; C(L, x, y, r, f < .2 ? '#fff2a8' : f < .45 ? '#ffb43a' : f < .75 ? '#ff5a1a' : '#8a1a10'); }
  C(L, x1, y1, 9, '#ff5a1a'); C(L, x1, y1, 6.6, '#ffb43a'); C(L, x1, y1, 4, '#fff2a8'); C(L, x1 + 1, y1 - 1, 2, '#ffffff');
}
// lightning: a jagged line with a white core and branches
function bolt(L, R, x0, y0, x1, y1, c, br = 3, w = 3) {
  const pts = [[x0, y0]], n = 9; for (let i = 1; i < n; i++) pts.push([x0 + (x1 - x0) * i / n + (R() - .5) * 14, y0 + (y1 - y0) * i / n + (R() - .5) * 6]); pts.push([x1, y1]);
  Ln(L, pts, c, w); Ln(L, pts, '#ffffff', 1);
  for (let b = 0; b < br; b++) { const k = 2 + Math.floor(R() * (n - 3)), [bx, by] = pts[k], q = [[bx, by]]; let cx = bx, cy = by; for (let j = 0; j < 3; j++) { cx += (R() - .3) * 12; cy += 5 + R() * 6; q.push([cx, cy]); } Ln(L, q, c, 1.6); Ln(L, q, '#ffffff', .8); }
}
function iceSpikes(L, R, x, y, n, h) { for (let i = 0; i < n; i++) { const dx = (i - (n - 1) / 2) * 6 + (R() - .5) * 3, hh = h * (.5 + R() * .6) * (1 - Math.abs(i - (n - 1) / 2) / n), lean = (i - (n - 1) / 2) * .9; const b = x + dx; Pl(L, [[b - 3.4, y], [b + lean, y - hh], [b + 3.4, y]], '#5ab8e8'); Pl(L, [[b, y], [b + lean, y - hh], [b + 3.4, y]], '#e8ffff'); Ln(L, [[b - 1, y - 2], [b + lean * .7, y - hh * .7]], '#ffffff', .7); } debris(L, R, x, y - h * .5, 16, ['#e8ffff', '#a8f0ff'], h, 6); }
const Pl = (L, pts, c) => fp(L, pts, c);
// three claw rends, dark with a hot edge
function rend(L, x, y, s, c1, c2) { for (let i = 0; i < 3; i++) { const ox = x + (i - 1) * 7 * s, oy = y + (i - 1) * 2; L.fillStyle = c1; L.beginPath(); L.moveTo(ox - 12 * s, oy - 20 * s); L.quadraticCurveTo(ox + 6 * s, oy - 2 * s, ox + 2 * s, oy + 22 * s); L.quadraticCurveTo(ox + 2 * s, oy - 2 * s, ox - 12 * s, oy - 20 * s); L.fill(); L.strokeStyle = c2; L.lineWidth = 1; L.beginPath(); L.moveTo(ox - 11 * s, oy - 19 * s); L.quadraticCurveTo(ox + 5 * s, oy - 2 * s, ox + 2 * s, oy + 21 * s); L.stroke(); } }
function pillar(L, R, x, y, w, top = 0) { L.fillStyle = '#ffe066'; L.fillRect(x - w, top, w * 2, y - top); L.fillStyle = '#fff6c8'; L.fillRect(x - w * .6, top, w * 1.2, y - top); L.fillStyle = '#ffffff'; L.fillRect(x - w * .25, top, w * .5, y - top); for (let i = 0; i < 4; i++) ring(L, x, y - 4 - i * 14, w * (1.4 + i * .3), 1, i % 2 ? '#ffffff' : '#ffe066', .3); ring(L, x, y, w * 3, 1.5, '#ffe066', .3); for (let i = 0; i < 14; i++) { const px = x + (R() - .5) * w * 6, py = y - R() * 70; L.fillStyle = '#ffffff'; L.fillRect(px | 0, py | 0, 1, 3); L.fillRect((px | 0) - 1, (py | 0) + 1, 3, 1); } }
function geyser(L, R, x, y, h) { Pl(L, [[x - 10, y], [x - 6, y - h], [x + 6, y - h], [x + 10, y]], '#1a7ad0'); Pl(L, [[x - 6, y], [x - 3, y - h], [x + 3, y - h], [x + 6, y]], '#5ad0ff'); Pl(L, [[x - 2, y], [x - 1, y - h], [x + 1, y - h], [x + 2, y]], '#e8ffff'); for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .45; C(L, x + Math.cos(a) * 12, y - h + Math.sin(a) * 8, 3 - Math.abs(i - 3) * .3, i % 2 ? '#5ad0ff' : '#e8ffff'); } ring(L, x, y, 16, 1.5, '#5ad0ff', .3); ring(L, x, y, 24, 1, '#e8ffff', .3); debris(L, R, x, y - h, 26, ['#e8ffff', '#5ad0ff', '#2ab8ff'], 30, 10); }
function vines(L, R, x, y, s) { for (const [dx, h, cur] of [[-10, 30, 1], [-2, 40, -1], [8, 34, 1]]) { const pts = []; for (let i = 0; i <= 8; i++) pts.push([x + dx + Math.sin(i * .9) * 5 * cur, y - h * i / 8]); Ln(L, pts, '#1a5a1a', 3.4); Ln(L, pts, '#5ae03a', 1.6); for (let i = 2; i < 8; i += 2) { const [px, py] = pts[i]; Pl(L, [[px, py], [px + 4 * cur, py - 2], [px + 1, py + 1]], '#f0e4c8'); } } for (let i = 0; i < 8; i++) { const a = R() * TAU, d = 14 + R() * 18; L.save(); L.translate(x + Math.cos(a) * d, y - 20 + Math.sin(a) * d * .7); L.rotate(a); Pl(L, [[-4, 0], [0, -1.6], [4, 0], [0, 1.6]], i % 2 ? '#c8ff3a' : '#5ae03a'); L.restore(); } }
function boulder(L, R, x, y) { for (let i = 0; i < 6; i++) Pl(L, [[x - 28 + i * 9, y], [x - 24 + i * 9 + (R() - .5) * 4, y - 8 - R() * 10], [x - 19 + i * 9, y]], i % 2 ? '#7a5a3e' : '#a07a52'); Pl(L, [[x - 12, y - 20], [x - 14, y - 34], [x - 4, y - 44], [x + 10, y - 42], [x + 15, y - 30], [x + 10, y - 18]], '#6a5040'); Pl(L, [[x - 12, y - 32], [x - 4, y - 42], [x + 6, y - 40], [x, y - 32]], '#a08060'); Ln(L, [[x - 2, y - 36], [x + 4, y - 26], [x + 1, y - 20]], '#2a1a10', 1); Ln(L, [[x - 40, y + 1], [x - 20, y - 1], [x - 10, y + 2], [x + 12, y], [x + 26, y + 2], [x + 42, y]], '#2a1a10', 1); smoke(DK, R, x, y - 4, 10, 14, '#4a382c'); smoke(DK, R, x, y - 8, 6, 9, '#6a5444'); debris(L, R, x, y - 16, 30, ['#c8a070', '#6a5040', '#e8d8b8'], 34, 16); ring(L, x, y, 30, 1.5, '#e0903a', .25); }
function speed(L, R, x0, y0, x1, y1, n, c, len) { for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0); L.fillStyle = c; L.fillRect(x | 0, y | 0, len * (.4 + R() * .6) | 0, 1); } }
// a critter breaking apart into its own pixels (a K.O.)
function shatter(g, c, X, Y, s, R, flip) {
  const sp = critterSprite(c), d = sp.getContext('2d').getImageData(0, 0, 48, 48).data;
  for (let by = 0; by < 48; by += 3) for (let bx = 0; bx < 48; bx += 3) { const j = ((by + 1) * 48 + bx + 1) * 4; if (d[j + 3] < 100) continue; const fx = (bx - 24) / 24, fy = (by - 30) / 24, push = 1 + R() * 2.4;
    const px = X + (flip ? -1 : 1) * (bx - 24) * s + fx * 60 * push * (flip ? -1 : 1) + (R() - .5) * 30, py = Y + (by - 46) * s + fy * 50 * push - R() * 40; g.fillStyle = `rgb(${d[j]},${d[j + 1]},${d[j + 2]})`; g.fillRect(Math.round(px / 4) * 4, Math.round(py / 4) * 4, 3 * s * (.6 + R() * .5), 3 * s * (.6 + R() * .5)); }
}
function stamp(g, s, x, y, rot, font, c, edge, fill) { g.save(); g.translate(x, y); g.rotate(rot); g.font = font; const w = g.measureText(s).width + 40; box(g, -w / 2, -30, w, 60, { edge, fill, sh: false }); tx(g, s, 0, 3, font, c, 'center', 3); g.restore(); }
function dmg(g, s, x, y, sz, c, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); tx(g, s, 0, 0, HF(sz), c, 'center', Math.round(sz / 7)); g.restore(); }

/* ---------- the tower arena ---------- */
function arena(g) {
  const bg = g.createLinearGradient(0, 0, 0, 720); bg.addColorStop(0, '#15102a'); bg.addColorStop(1, '#07050e'); g.fillStyle = bg; g.fillRect(-40, -40, 1360, 800);
  g.fillStyle = '#231d3c'; for (let y = 0; y < 440; y += 32) for (let x = (y / 32 % 2) * 48 - 96; x < 1340; x += 96) g.fillRect(x + 2, y + 2, 92, 28); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-40, -40, 1360, 480);
  for (const a of [120, 640, 1160]) { g.fillStyle = '#5a1430'; g.fillRect(a - 40, 60, 80, 170); fp(g, [[a - 40, 230], [a + 40, 230], [a, 260]], '#5a1430'); g.fillStyle = '#c8a030'; g.fillRect(a - 40, 60, 80, 8); ico(g, 'tower', a, 140, 3); }
  for (const a of [380, 900]) { g.fillStyle = '#3a2a1a'; g.fillRect(a - 6, 220, 12, 40); fp(g, [[a - 14, 220], [a, 180], [a + 14, 220]], '#ff9a2a'); fp(g, [[a - 7, 220], [a, 196], [a + 7, 220]], '#fff2a8'); const rg = g.createRadialGradient(a, 205, 5, a, 205, 140); rg.addColorStop(0, 'rgba(255,160,60,.3)'); rg.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = rg; g.fillRect(a - 140, 65, 280, 280); }
  const fl = g.createLinearGradient(0, 440, 0, 720); fl.addColorStop(0, '#302848'); fl.addColorStop(1, '#100c1e'); g.fillStyle = fl; g.fillRect(-40, 440, 1360, 320); g.fillStyle = 'rgba(255,255,255,.05)'; for (let x = -400; x < 1700; x += 120) { g.beginPath(); g.moveTo(640 + (x - 640) * .35, 440); g.lineTo(x, 760); g.lineTo(x + 4, 760); g.lineTo(640 + (x - 640) * .35 + 2, 440); g.fill(); } g.fillRect(-40, 440, 1360, 4);
}
const P3 = [[420, 560], [210, 470], [230, 665]], F3 = [[860, 560], [1070, 470], [1050, 665]];
function hud(g, team, hp, fhp, ready) {
  box(g, 500, 16, 280, 62, { edge: '#7affea', fill: '#1a1228' }); tx(g, 'FLOOR 24', 640, 48, HF(22), '#ffffff', 'center', 3);
  box(g, 20, 16, 300, 62, { edge: '#5ae07a', fill: '#1a1228' }); tx(g, 'YOUR TEAM', 170, 48, HF(14), '#5ae07a', 'center', 3);
  box(g, 960, 16, 300, 62, { edge: '#ff5a7a', fill: '#1a1228' }); tx(g, 'DREAD PACK', 1110, 48, HF(14), '#ff9aaa', 'center', 3);
  team.forEach((c, i) => { const x = 450 + i * 130, y = 604, r = ready[i]; notch(g, x - 4, y - 4, 120, 108, 8, INK); notch(g, x, y, 112, 100, 4, r ? ELEM[c.el].c : '#4a4060'); g.fillStyle = '#140e22'; g.fillRect(x + 6, y + 6, 100, 66); const sp = critterSprite(c); g.imageSmoothingEnabled = false; g.drawImage(sp, x + 16, y + 2, 80, 80);
    g.fillStyle = INK; g.fillRect(x + 6, y + 76, 100, 16); g.fillStyle = r ? '#ffffff' : '#8a80a0'; g.fillRect(x + 8, y + 78, r ? 96 : 50, 12); if (r) tx(g, 'TAP!', x + 56, y - 18, HF(12), '#ffffff', 'center', 3); });
  btn(g, 1130, 640, 120, 56, 'x2', '#3a8aff'); btn(g, 30, 640, 140, 56, 'AUTO', '#4ac05a');
}
function hpbar(g, c, x, y, f, col) { notch(g, x - 64, y - 4, 128, 24, 3, INK); g.fillStyle = '#2a2040'; g.fillRect(x - 60, y, 120, 16); g.fillStyle = col; g.fillRect(x - 60, y, Math.round(120 * f / 4) * 4, 16); g.fillStyle = shade(col, .4); g.fillRect(x - 60, y, Math.round(120 * f / 4) * 4, 4); ico(g, ELEM[c.el].k, x - 80, y + 8, 1.5); }

/* ---------- battle: the impact frame of a fire special ---------- */
function battle(g) {
  const team = PICK.team(), foes = PICK.foes(), R = mulberry(77), L = fxLayer();
  g.save(); g.translate(-10, 6); g.rotate(-.006); arena(g);
  // scorch on the floor under the hit
  g.fillStyle = 'rgba(10,4,4,.55)'; g.beginPath(); g.ellipse(F3[0][0], F3[0][1] + 4, 150, 26, 0, 0, TAU); g.fill();
  // the attacker lunged: fire afterimages trail back to where it stood
  const lx = P3[0][0] + 230; for (let i = 4; i >= 1; i--) { g.globalAlpha = .16 + (4 - i) * .07; drawCritter(g, team[0], lx - i * 58, P3[0][1], 3, { solid: i % 2 ? '#ff7a2a' : '#ffd23f', aura: false, eyeGlow: false }); } g.globalAlpha = 1;
  drawCritter(g, team[1], P3[1][0], P3[1][1], 3); drawCritter(g, team[2], P3[2][0], P3[2][1], 3);
  drawCritter(g, foes[1], F3[1][0], F3[1][1], 3, { flip: true });
  drawCritter(g, team[0], lx, P3[0][1], 3);
  // the target, knocked back and flashing white
  drawCritter(g, foes[0], F3[0][0] + 26, F3[0][1] - 6, 3, { flip: true, solid: '#ffffff' });
  // a K.O.: the third foe bursts into its own pixels
  shatter(g, foes[2], F3[2][0], F3[2][1], 3, mulberry(5), true);
  // effects layer
  fireball(L, R, (lx + 70) / 4, (P3[0][1] - 60) / 4, (F3[0][0] - 10) / 4, (F3[0][1] - 66) / 4);
  explode(L, R, F3[0][0] / 4 + 4, (F3[0][1] - 70) / 4, 15, ['#ff3a10', '#ff9a1a', '#ffe066', '#ffffff'], { smoke: '#3a1a14' });
  speed(L, R, 60, 115, 230, 150, 26, '#ffb43a', 22);
  for (let i = 0; i < 26; i++) { L.fillStyle = i % 3 ? '#ff9a1a' : '#ffe066'; L.fillRect(180 + R() * 120 | 0, 70 + R() * 80 | 0, 1, 2); }
  starShape(L, (F3[2][0]) / 4, (F3[2][1] - 70) / 4, 12, 4, 6, '#ff3ab0', .3); starShape(L, F3[2][0] / 4, (F3[2][1] - 70) / 4, 7, 3, 6, '#ffffff', .3);
  fxComposite(g, L);
  // an orange flash at the edges
  const vg = g.createRadialGradient(640, 360, 300, 640, 360, 820); vg.addColorStop(0, 'rgba(255,120,40,0)'); vg.addColorStop(1, 'rgba(255,120,40,.32)'); g.fillStyle = vg; g.fillRect(-40, -40, 1360, 800);
  hpbar(g, team[0], lx, P3[0][1] - 160, .8, '#5ae07a'); hpbar(g, team[1], P3[1][0], P3[1][1] - 160, .55, '#5ae07a'); hpbar(g, team[2], P3[2][0], P3[2][1] - 160, .95, '#5ae07a'); hpbar(g, foes[1], F3[1][0], F3[1][1] - 160, .7, '#ff5a7a');
  g.restore();
  dmg(g, '-312', 930, 300, 48, '#ffe066', .06); stamp(g, 'CRITICAL!', 900, 228, -.08, HF(20), '#ffffff', '#ffffff', '#e8302a');
  stamp(g, 'K.O.!', 1060, 520, .1, HF(24), '#ffffff', '#ffffff', '#7a1aa0');
  dmg(g, 'x3 COMBO', 1110, 118, 20, '#ffb43a', -.04);
  hud(g, team, [.8, .55, .95], 0, [false, true, false]);
  stamp(g, 'INFERNO RUSH', 640, 122, 0, HF(16), '#ffe066', '#ff7a2a', '#5a1408');
}

/* ---------- special: the cut-in when a special move fires ---------- */
function special(g) {
  const team = PICK.team(), foes = PICK.foes(), R = mulberry(31), L = fxLayer(), hero = team[1];
  arena(g); team.forEach((c, i) => drawCritter(g, c, P3[i][0], P3[i][1], 3)); foes.forEach((c, i) => drawCritter(g, c, F3[i][0], F3[i][1], 3, { flip: true, solid: '#ffffff' }));
  g.fillStyle = 'rgba(6,4,20,.62)'; g.fillRect(0, 0, 1280, 720);
  // lightning crashing down on the whole enemy row
  for (const [fx, fy] of F3) { bolt(L, R, fx / 4 + (R() - .5) * 10, 0, fx / 4, (fy - 60) / 4, '#ffe23a', 3, 3.4); explode(L, R, fx / 4, (fy - 60) / 4, 9, ['#8a8aff', '#ffe23a', '#fff8c8', '#ffffff']); }
  bolt(L, R, 330, 10, 262, 60, '#ffe23a', 2, 2); bolt(L, R, 175, 0, 228, 90, '#ffe23a', 2, 2);
  fxComposite(g, L, 1);
  // the band
  const band = [[0, 290], [1280, 170], [1280, 430], [0, 550]];
  g.save(); g.beginPath(); band.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.clip();
  const bg = g.createLinearGradient(0, 200, 0, 520); bg.addColorStop(0, '#2a2a8a'); bg.addColorStop(.5, '#14144a'); bg.addColorStop(1, '#2a2a8a'); g.fillStyle = bg; g.fillRect(0, 150, 1280, 420);
  // speed lines along the band
  for (let i = 0; i < 70; i++) { const x = R() * 1400 - 60, y = 170 + R() * 380, len = 80 + R() * 260; g.fillStyle = i % 4 ? 'rgba(255,255,255,.16)' : 'rgba(255,226,58,.5)'; g.save(); g.translate(x, y); g.rotate(-.093); g.fillRect(0, 0, len, i % 5 ? 3 : 6); g.restore(); }
  // halftone dots
  g.fillStyle = 'rgba(255,226,58,.12)'; for (let y = 160; y < 560; y += 16) for (let x = 0; x < 1280; x += 16) { const r = Math.max(0, (x - 700) / 160); if (r > 0) g.fillRect(x, y, Math.min(8, r), Math.min(8, r)); }
  // the portrait: the critter huge, cropped by the band
  g.globalAlpha = .45; drawCritter(g, hero, 300, 730, 12.5, { solid: '#ffe23a', aura: false, eyeGlow: false }); g.globalAlpha = 1;
  drawCritter(g, hero, 276, 726, 12, { aura: false });
  g.restore();
  // band edges
  g.fillStyle = '#ffe23a'; fp(g, [[0, 282], [1280, 162], [1280, 172], [0, 292]], '#ffe23a'); fp(g, [[0, 548], [1280, 428], [1280, 438], [0, 558]], '#ffe23a'); fp(g, [[0, 292], [1280, 172], [1280, 178], [0, 298]], INK); fp(g, [[0, 542], [1280, 422], [1280, 428], [0, 548]], INK);
  // the move name
  g.save(); g.translate(890, 340); g.rotate(-.093);
  tx(g, 'SPECIAL MOVE', -150, -70, HF(14), '#ffe23a', 'left', 3); ico(g, 'storm', -186, -70, 2.4);
  tx(g, 'THUNDER', 40, -8, HF(54), '#ffffff', 'center', 7); tx(g, 'TALON', 60, 64, HF(54), '#ffe23a', 'center', 7);
  g.restore();
  // letterbox
  g.fillStyle = '#000'; g.fillRect(0, 0, 1280, 56); g.fillRect(0, 664, 1280, 56);
  tx(g, hero.name.toUpperCase(), 1240, 30, HF(14), '#ffffff', 'right', 0, false);
}

/* ---------- vfx sheet: every element's signature hit ---------- */
function vfx(g) {
  const bg = g.createLinearGradient(0, 0, 0, 720); bg.addColorStop(0, '#120c22'); bg.addColorStop(1, '#07050e'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720);
  const L = fxLayer(), R = mulberry(3), foe = PICK.foes()[1];
  const M = [['fire', 'INFERNO'], ['tide', 'RIPTIDE GEYSER'], ['leaf', 'THORN LASH'], ['storm', 'CHAIN BOLT'], ['stone', 'QUAKE SLAM'], ['frost', 'GLACIER SPIKE'], ['shadow', 'DREAD REND'], ['light', 'JUDGEMENT']];
  M.forEach(([k, n], i) => { const px = (i % 4) * 320, py = Math.floor(i / 4) * 360; g.fillStyle = i % 2 === Math.floor(i / 4) % 2 ? '#1a1430' : '#150f28'; g.fillRect(px, py, 320, 360); g.fillStyle = '#241c3c'; g.fillRect(px, py + 250, 320, 110); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(px, py + 250, 320, 3);
    drawCritter(g, foe, px + 190, py + 262, 2.4, { flip: true, aura: false }); });
  const at = i => { for (const Q of [L, DK]) { Q.restore(); Q.save(); Q.beginPath(); Q.rect((i % 4) * 80, Math.floor(i / 4) * 90, 80, 90); Q.clip(); } return [((i % 4) * 320 + 190) / 4, (Math.floor(i / 4) * 360 + 262) / 4]; };
  L.save(); DK.save();
  { const [x, y] = at(0); fireball(L, R, x - 40, y - 24, x - 4, y - 16); explode(L, R, x, y - 16, 12, ['#ff3a10', '#ff9a1a', '#ffe066', '#ffffff'], { smoke: '#3a1a14' }); }
  { const [x, y] = at(1); geyser(L, R, x, y, 48); }
  { const [x, y] = at(2); vines(L, R, x, y, 1); }
  { const [x, y] = at(3); bolt(L, R, x - 6, y - 64, x, y - 14, '#ffe23a', 3, 3.4); bolt(L, R, x - 30, y - 30, x - 2, y - 16, '#ffe23a', 1, 2); explode(L, R, x, y - 14, 9, ['#8a8aff', '#ffe23a', '#fff8c8', '#ffffff']); }
  { const [x, y] = at(4); boulder(L, R, x, y); }
  { const [x, y] = at(5); iceSpikes(L, R, x, y, 7, 40); }
  { const [x, y] = at(6); smoke(DK, R, x, y - 20, 12, 16, '#22082e'); rend(L, x, y - 18, 1, '#b05aff', '#ff3ab0'); starShape(L, x, y - 18, 8, 3, 5, '#ff3ab0', .2); }
  { const [x, y] = at(7); pillar(L, R, Math.round(x), y, 9, 92); }
  L.restore(); DK.restore();
  for (let i = 0; i < 8; i++) { const ox = (i % 4) * 80, oy = Math.floor(i / 4) * 90; L.save(); L.beginPath(); L.rect(ox, oy, 80, 90); L.restore(); }
  fxComposite(g, L);
  M.forEach(([k, n], i) => { const px = (i % 4) * 320, py = Math.floor(i / 4) * 360; ico(g, k, px + 34, py + 318, 2); tx(g, n, px + 60, py + 320, HF(13), ELEM.find(e => e.k === k).c, 'left', 3); g.fillStyle = INK; g.fillRect(px + 318, py, 4, 360); g.fillRect(px, py + 358, 320, 4); });
}
Object.assign(SCENES, { battle, special, vfx });
