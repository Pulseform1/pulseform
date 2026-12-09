/* ---------- drawing ---------- */
const F = (n, disp) => disp ? `${n}px "Bowlby One", "Arial Black", sans-serif` : `800 ${n}px Nunito, system-ui, sans-serif`;
function tx(g, s, x, y, n, c = '#fff', al = 'center', disp = false) { g.font = F(n, disp); g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function box(g, x, y, w, h, r, c, edge) { rr(g, x, y, w, h, r); g.fillStyle = c; g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = 3; g.stroke(); } }
function btn(g, x, y, w, h, label, fn, o = {}) {
  box(g, x, y + 4, w, h, 14, 'rgba(0,0,0,.35)'); box(g, x, y, w, h, 14, o.c || GAME.accent, o.on ? '#fff' : 'rgba(0,0,0,.25)');
  tx(g, label, x + w / 2, y + h / 2 + 1, o.n || 22, o.tc || '#1a1430', 'center', true); if (o.sub) tx(g, o.sub, x + w / 2, y + h - 13, 13, o.tc || '#1a1430');
  if (!o.off) btns.push({ x, y, w, h, fn });
}
function wrap(g, s, x, y, w, n, c, lh) { g.font = F(n); const ws = s.split(' '); let l = '', yy = y; for (const wd of ws) { if (g.measureText(l + wd).width > w && l) { tx(g, l.trim(), x, yy, n, c); l = ''; yy += lh || n + 4; } l += wd + ' '; } tx(g, l.trim(), x, yy, n, c); }
const circ = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const line = (g, a, b, c, d, col, w = 3) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
/* a floor trap is drawn with (0,0) at the left of its column on the ground; a hanging one with (0,0) on the rail above the middle of its column, and len down to the ground */
function drawTrap(g, t, len, T) {
  const an = Math.max(0, t.an || 0), off = t.off > 0;
  g.globalAlpha = off ? .45 : 1;
  switch (t.k) {
    case 'spring': { const u = an > 0 ? 14 : 0; line(g, 8, 0, 32, -6 - u, '#9aa', 3); line(g, 32, -6 - u, 8, -10 - u, '#9aa', 3); rect(g, 3, -15 - u, 34, 6, '#ff9f43'); rect(g, 3, -2, 34, 4, '#556'); break; }
    case 'spikes': rect(g, 2, -4, 36, 5, '#667'); g.fillStyle = t.uses > 0 ? '#dfe6ee' : '#778'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(4 + i * 9, -4); g.lineTo(8.5 + i * 9, t.uses > 0 ? -18 : -8); g.lineTo(13 + i * 9, -4); g.fill(); } break;
    case 'glue': g.fillStyle = '#b6e34a'; g.beginPath(); g.ellipse(20, -2, 20, 6, 0, 0, 7); g.fill(); circ(g, 12, -5, 4, '#d3f27a'); circ(g, 27, -4, 3, '#d3f27a'); break;
    case 'trapdoor': rect(g, 1, -1, 38, 12, '#1a1020'); if (t.board) { rect(g, 0, -4, 40, 5, '#c89a5a'); line(g, 6, -4, 6, 1, '#7a5a30', 2); line(g, 32, -4, 32, 1, '#7a5a30', 2); } else if (t.uses > 0) { g.save(); g.translate(1, -1); g.rotate(an > 0 ? 1.2 : 0); rect(g, 0, -3, 19, 4, '#8a6a48'); g.restore(); g.save(); g.translate(39, -1); g.rotate(an > 0 ? -1.2 : 0); rect(g, -19, -3, 19, 4, '#8a6a48'); g.restore(); } else tx(g, 'FULL', 20, 5, 10, '#ffd23f'); break;
    case 'banana': if (t.uses > 0) { g.strokeStyle = '#ffd23f'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(20, -16, 12, .5, 2.6); g.stroke(); g.lineCap = 'butt'; circ(g, 9, -10, 2.5, '#7a5a20'); } break;
    case 'glove': { const u = an > 0 ? 22 : 0; rect(g, 22, -18, 16, 18, '#556'); line(g, 22, -10, 14 - u, -10, '#9aa', 4); circ(g, 9 - u, -10, 9, '#e8483a'); circ(g, 4 - u, -14, 4, '#e8483a'); break; }
    case 'flame': rect(g, 8, -5, 24, 5, '#445'); if (T % 3 < 1.5 && !off) { const f = 26 + Math.sin(T * 30) * 5; g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(8, -5); g.quadraticCurveTo(20, -5 - f * 2, 32, -5); g.fill(); g.fillStyle = '#ffe07a'; g.beginPath(); g.moveTo(14, -5); g.quadraticCurveTo(20, -5 - f, 26, -5); g.fill(); } else circ(g, 20, -6, 3, '#ff8a2a'); break;
    case 'barrel': g.fillStyle = '#6a4a30'; g.beginPath(); g.moveTo(0, 0); g.lineTo(40, 0); g.lineTo(40, -22); g.fill(); circ(g, 30, -24, 9, '#a8743a'); line(g, 30, -33, 30, -15, '#5a3a1a', 2); break;
    case 'freeze': rect(g, 2, -4, 36, 4, '#9ad8f0'); g.strokeStyle = '#e8fbff'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(20, -14); g.lineTo(20 + Math.cos(i * 1.05) * 9, -14 + Math.sin(i * 1.05) * 9); g.moveTo(20, -14); g.lineTo(20 - Math.cos(i * 1.05) * 9, -14 - Math.sin(i * 1.05) * 9); g.stroke(); } if (an > 0) { g.globalAlpha = an; circ(g, 20, -10, 90 * (1 - an), 'rgba(160,220,255,.5)'); } break;
    case 'portal': g.fillStyle = '#5a2a9a'; g.beginPath(); g.ellipse(20, -22, 13, 22, 0, 0, 7); g.fill(); g.fillStyle = '#c77dff'; g.beginPath(); g.ellipse(20, -22, 8 + Math.sin(T * 6) * 2, 16, 0, 0, 7); g.fill(); break;
    case 'conveyor': rect(g, 0, -7, 120, 7, '#445'); g.fillStyle = '#ffd23f'; for (let i = 0; i < 6; i++) { const x = ((i * 20 - T * 40) % 120 + 120) % 120; g.beginPath(); g.moveTo(x + 8, -6); g.lineTo(x, -3.5); g.lineTo(x + 8, -1); g.fill(); } circ(g, 5, -3.5, 5, '#889'); circ(g, 115, -3.5, 5, '#889'); break;
    case 'cannon': circ(g, 24, -8, 8, '#445'); g.save(); g.translate(22, -14); g.rotate(-.15); rect(g, -22 + (an > 0 ? 5 : 0), -7, 26, 14, '#2a2a3a'); g.restore(); if (an > 0) circ(g, -4, -17, 8, '#ffd23f'); break;
    case 'wall': if (t.hp > 0) { const hh = 52; rect(g, 6, -hh, 28, hh, '#b8644a'); g.strokeStyle = '#7a3a2a'; g.lineWidth = 2; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(6, -i * 10.4); g.lineTo(34, -i * 10.4); g.stroke(); } rect(g, 6, -hh - 6, 28 * t.hp / 12, 4, '#5cf28a'); } else { rect(g, 4, -6, 32, 6, '#8a4a3a'); } break;
    case 'flower': line(g, 20, 0, 20, -18, '#3f8a4a', 4); for (let i = 0; i < 5; i++) circ(g, 20 + Math.cos(i * 1.26 + T) * 8, -22 + Math.sin(i * 1.26 + T) * 8, 5, '#ff9ac8'); circ(g, 20, -22, 5, '#ffd23f'); if (an > 0) { g.globalAlpha = an; circ(g, 20, -22, 70 * (1 - an), 'rgba(255,220,120,.45)'); } break;
    case 'zapper': line(g, 20, 0, 20, -34, '#889', 4); circ(g, 20, -38, 7, an > 0 ? '#fff' : '#7ad0ff'); rect(g, 10, -4, 20, 4, '#445'); break;
    case 'scarecrow': line(g, 20, 0, 20, -30, '#7a5a30', 3); line(g, 8, -22, 32, -22, '#7a5a30', 3); circ(g, 20, -34, 8, '#e8c88a'); g.fillStyle = '#8a5cff'; g.beginPath(); g.moveTo(10, -38); g.lineTo(20, -58); g.lineTo(30, -38); g.fill(); break;
    case 'statue': rect(g, 8, -6, 24, 6, '#a8843a'); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(13, -6); g.lineTo(15, -26); g.lineTo(25, -26); g.lineTo(27, -6); g.fill(); circ(g, 20, -32, 7, '#ffd23f'); circ(g, 27, -37, 2, '#fff'); break;
    case 'tornado': rect(g, 11, -4, 18, 4, '#556'); g.strokeStyle = an > 0 ? '#fff' : '#cfe8ff'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(20 + Math.sin(T * 8 + i) * 2, -8 - i * 7, 5 + i * 3.4, 3, 0, 0, 7); g.stroke(); } break;
    /* hanging */
    case 'swing': { const a = Math.sin(T * Math.PI / 1.2) * .3, L = len - 30; g.save(); g.rotate(a); line(g, 0, 0, 0, L, '#c8b080', 3); circ(g, 0, L, 15, '#445'); circ(g, -5, L - 5, 4, '#778'); g.restore(); break; }
    case 'piano': { const d = t.drop > 0 ? (1 - t.drop / .35) : an > 0 && t.cd > 4 ? 1 : t.cd > 0 ? Math.max(0, (t.cd - 1) / 4) * 0 : 0, y = 30 + (t.cd > 0 && !(t.drop > 0) ? Math.min(1, t.cd / 5 * 1.3) : d) * (len - 62); line(g, 0, 0, 0, y, '#c8b080', 2); box(g, -24, y, 48, 28, 5, '#2a2030', '#111'); rect(g, -20, y + 18, 40, 7, '#fff'); for (let i = 0; i < 7; i++) rect(g, -17 + i * 5.5, y + 18, 2.5, 4, '#111'); break; }
    case 'crusher': { const d = an > 0 ? 1 : Math.pow((t.t % 2) / 2, 6), y = 14 + d * (len - 46); rect(g, -6, 0, 12, y, '#778'); box(g, -19, y, 38, 30, 4, '#556', '#334'); g.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-17 + i * 12, y + 30); g.lineTo(-11 + i * 12, y + 22); g.lineTo(-5 + i * 12, y + 30); g.fill(); } break; }
    case 'fan': { const y = len - 62; line(g, 0, 0, 0, y - 20, '#778', 4); circ(g, 0, y, 22, 'rgba(255,255,255,.18)'); g.save(); g.translate(0, y); g.rotate(T * 14); for (let i = 0; i < 3; i++) { g.rotate(2.094); g.fillStyle = '#9ad8f0'; g.beginPath(); g.ellipse(0, -11, 6, 11, 0, 0, 7); g.fill(); } g.restore(); circ(g, 0, y, 5, '#445'); if (!off) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { const x = -30 - ((T * 90 + i * 40) % 110); g.beginPath(); g.moveTo(x, y - 12 + i * 12); g.lineTo(x - 16, y - 12 + i * 12); g.stroke(); } } break; }
    case 'bees': { const y = len - 110; line(g, 0, 0, 0, y, '#7a5a30', 2); g.fillStyle = '#e8a82a'; g.beginPath(); g.ellipse(0, y + 16, 15, 18, 0, 0, 7); g.fill(); line(g, -13, y + 10, 13, y + 10, '#a8741a', 2); line(g, -14, y + 20, 14, y + 20, '#a8741a', 2); circ(g, 0, y + 24, 4, '#3a2a10'); if (!off) for (let i = 0; i < 5; i++) circ(g, Math.sin(T * 5 + i * 2) * 60, y + 50 + Math.cos(T * 7 + i * 3) * 22, 2.5, '#ffd23f'); break; }
    case 'bubbles': { const y = len - 120; line(g, 0, 0, 0, y, '#778', 3); box(g, -12, y, 24, 18, 5, '#ff9ac8'); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { const p = (T * .6 + i / 3) % 1; g.beginPath(); g.arc(Math.sin(i * 4 + T) * 14, y + 24 + p * 60, 4 + p * 6, 0, 7); g.stroke(); } break; }
    case 'magnet': { const y = len - 120; line(g, 0, 0, 0, y, '#778', 3); g.strokeStyle = '#e8483a'; g.lineWidth = 9; g.beginPath(); g.arc(0, y + 12, 12, Math.PI, 0); g.stroke(); rect(g, -16.5, y + 12, 9, 12, '#e8483a'); rect(g, 7.5, y + 12, 9, 12, '#e8483a'); rect(g, -16.5, y + 22, 9, 6, '#dde'); rect(g, 7.5, y + 22, 9, 6, '#dde'); break; }
    case 'cage': { const dn = t.cd > 4, y = dn ? len - 50 : 24; line(g, 0, 0, 0, y, '#778', 2); g.strokeStyle = '#99a'; g.lineWidth = 3; g.strokeRect(-26, y, 52, 46); for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(-26 + i * 10.4, y); g.lineTo(-26 + i * 10.4, y + 46); g.stroke(); } break; }
  }
  g.globalAlpha = 1;
}
function drawHero(g, h, T) {
  const H = HEROES[h.k], s = h.boss ? 1.7 : h.k === 'tank' ? 1.3 : 1, walk = h.air || h.st > 0 || h.fz > 0 || h.nap > 0 || h.cage > 0 ? 0 : Math.sin(h.x * 9 + h.wob) * 6;
  g.scale(s, s);
  if (h.bal) { g.translate(0, -26); line(g, 0, -30, 2, -58, '#fff', 1.5); circ(g, 3, -72, 15, '#ff7ab8'); circ(g, -2, -77, 4, 'rgba(255,255,255,.6)'); }
  if (h.fall > 0) { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -52, 22, Math.PI, 0); g.fill(); line(g, -22, -52, 0, -24, '#fff', 1); line(g, 22, -52, 0, -24, '#fff', 1); }
  if (h.air && h.air.bub) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(0, -17, 26, 0, 7); g.stroke(); }
  if (h.nap > 0) g.rotate(-1.3);
  line(g, -4, -8, -4 - walk, 0, '#3a2a40', 4); line(g, 4, -8, 4 + walk, 0, '#3a2a40', 4);
  box(g, -9, -26, 18, 20, 5, h.fl > 0 ? '#fff' : h.k === 'thief' ? '#3a3a4a' : h.k === 'tank' ? '#8a8f9a' : '#f4ecd8');
  rect(g, -9, -15, 18, 4, H.c);
  circ(g, 0, -33, 9, h.fl > 0 ? '#fff' : '#f2c9a0');
  if (h.k === 'tank' || h.boss) { g.fillStyle = h.boss ? '#ffd23f' : '#667'; g.beginPath(); g.arc(0, -35, 10, Math.PI, 0); g.fill(); if (h.boss) { g.beginPath(); g.moveTo(-10, -37); g.lineTo(-10, -50); g.lineTo(-4, -43); g.lineTo(0, -52); g.lineTo(4, -43); g.lineTo(10, -50); g.lineTo(10, -37); g.fill(); } }
  else { g.fillStyle = H.c; g.beginPath(); g.moveTo(-10, -38); g.lineTo(2, -56); g.lineTo(10, -38); g.fill(); rect(g, -12, -40, 24, 4, H.c); }
  circ(g, 3, -34, 1.6, '#222'); circ(g, 7, -34, 1.6, '#222');
  if (h.k === 'thief') rect(g, -9, -37, 18, 4, '#222');
  if (h.k === 'healer') { rect(g, -2, -24, 4, 10, '#e8483a'); rect(g, -5, -21, 10, 4, '#e8483a'); }
  if (h.k === 'twins') { circ(g, -9, -30, 6, '#f2c9a0'); g.fillStyle = H.c; g.beginPath(); g.moveTo(-15, -33); g.lineTo(-9, -44); g.lineTo(-3, -33); g.fill(); }
  if (h.brd || h.bash) { g.save(); g.translate(10, -18); g.rotate(h.bash ? Math.sin(T * 16) * .8 : -.4); line(g, 0, 0, 0, -14, '#7a5a30', 3); rect(g, -5, -19, 10, 6, '#778'); g.restore(); }
  if (h.dis) { line(g, 10, -12, 16, -24, '#c77dff', 3); circ(g, 16, -25, 3, '#c77dff'); }
  if (h.k === 'climber') { g.strokeStyle = '#c88a4a'; g.lineWidth = 2; g.beginPath(); g.arc(-9, -16, 5, 0, 7); g.stroke(); }
  if (h.k === 'jumper') { line(g, -7, 0, -1, 0, '#5ad07a', 3); line(g, 1, 0, 7, 0, '#5ad07a', 3); }
  if (h.sh > 0) { g.fillStyle = '#7ab8ff'; g.beginPath(); g.ellipse(12, -17, 6, 11, 0, 0, 7); g.fill(); g.strokeStyle = '#e8f4ff'; g.lineWidth = 2; g.stroke(); if (h.sh > 1) tx(g, h.sh, 12, -16, 10, '#123'); }
  if (h.nap > 0) { g.rotate(1.3); tx(g, 'z', 8, -44 - (T * 20 % 14), 14, '#fff'); tx(g, 'Z', 16, -56 - (T * 20 % 14), 18, '#fff'); }
  if (h.fz > 0) { g.globalAlpha = .6; box(g, -15, -60, 30, 62, 6, '#9ad8f0', '#e8fbff'); g.globalAlpha = 1; }
  if (h.cage > 0) { g.strokeStyle = '#99a'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 7, -58); g.lineTo(i * 7, 0); g.stroke(); } }
  if (h.hp < h.max) { rect(g, -13, -64, 26, 4, 'rgba(0,0,0,.5)'); rect(g, -13, -64, 26 * Math.max(0, h.hp / h.max), 4, h.boss ? '#ffd23f' : '#5cf28a'); }
}
/* the still parts of a tower are painted once onto a spare canvas, and again only when a trap is placed */
let bgC = null;
function paintBg() {
  if (!bgC) { bgC = document.createElement('canvas'); bgC.width = 1280; bgC.height = 720; }
  const g = bgC.getContext('2d'), T = S.T, gr = g.createLinearGradient(0, 0, 0, GY);
  gr.addColorStop(0, T.sky[0]); gr.addColorStop(1, T.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, 1280, 720);
  const r = rng32(S.seed + S.ti * 13);
  g.globalAlpha = .25; for (let i = 0; i < 7; i++) { const x = r() * 1280, w = 160 + r() * 240, hh = 60 + r() * 120; g.fillStyle = T.top; g.beginPath(); g.moveTo(x - w, GY); g.quadraticCurveTo(x, GY - hh * 2, x + w, GY); g.fill(); }
  g.globalAlpha = .8; for (let i = 0; i < 6; i++) { const x = r() * 1280, y = 80 + r() * 130; circ(g, x, y, 22, '#fff'); circ(g, x + 26, y + 6, 17, '#fff'); circ(g, x - 24, y + 7, 15, '#fff'); }
  g.globalAlpha = 1;
  // the ground, column by column
  for (let c = 0; c < COLS; c++) { const y = GY - S.h[c] * STEP; rect(g, c * CELL, y, CELL + 1, 720 - y, T.g); rect(g, c * CELL, y, CELL + 1, 9, T.top); if (c && S.h[c] !== S.h[c - 1]) rect(g, c * CELL - 2, Math.min(y, GY - S.h[c - 1] * STEP), 4, Math.abs(S.h[c] - S.h[c - 1]) * STEP + 9, T.top); }
  g.globalAlpha = .12; for (let i = 0; i < 60; i++) circ(g, r() * 1280, GY + 20 + r() * 60, 3 + r() * 5, '#000'); g.globalAlpha = 1;
  rect(g, 0, 560, 1280, 160, 'rgba(10,6,24,.82)');
  // the rail the hanging traps hang from
  rect(g, 60, TOP - 8, 1100, 8, '#6a4a30'); for (let c = 2; c < DOOR; c += 3) rect(g, c * CELL + 18, TOP - 8, 4, 8, '#4a3020');
  rect(g, 60, TOP - 8, 8, GY - TOP + 8 - S.h[1] * STEP, '#6a4a30');
  // the gate the heroes come through
  const y0 = GY - S.h[0] * STEP; box(g, -10, y0 - 84, 62, 90, 10, '#8a7a6a', '#5a4a3a'); g.fillStyle = '#1a1020'; g.beginPath(); g.moveTo(2, y0); g.lineTo(2, y0 - 44); g.arc(22, y0 - 44, 20, Math.PI, 0); g.lineTo(42, y0); g.fill(); tx(g, 'HEROES', 21, y0 - 72, 10, '#fff');
  // the tower
  const dx = DOOR * CELL, dy = GY - S.h[DOOR] * STEP;
  rect(g, dx, dy - 330, 130, 336, '#5a4a6a'); g.fillStyle = '#4a3a5a'; for (let i = 0; i < 5; i++) rect(g, dx + i * 28, dy - 350, 16, 22, '#5a4a6a');
  g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(dx, dy - 40 * i); g.lineTo(dx + 130, dy - 40 * i); g.stroke(); }
  g.fillStyle = '#7a4a2a'; g.beginPath(); g.moveTo(dx + 8, dy); g.lineTo(dx + 8, dy - 46); g.arc(dx + 32, dy - 46, 24, Math.PI, 0); g.lineTo(dx + 56, dy); g.fill(); circ(g, dx + 46, dy - 30, 3.5, '#ffd23f');
  box(g, dx + 64, dy - 60, 56, 30, 4, '#f4ecd8', '#7a5a30'); tx(g, 'KEEP', dx + 92, dy - 51, 11, '#7a2a2a'); tx(g, 'OUT!', dx + 92, dy - 39, 11, '#7a2a2a');
  rect(g, dx + 20, dy - 232, 90, 8, '#3a2a4a'); rect(g, dx + 36, dy - 300, 58, 68, '#1a1020');
  // floor traps that do not move
  bgKey = S.ti + ':' + S.traps.length + ':' + S.wave;
}
function drawWizard(g, x, y, sk, T, mad) {
  g.save(); g.translate(x, y + Math.sin(T * 3) * 2);
  g.fillStyle = sk.c[0]; g.beginPath(); g.moveTo(-18, 0); g.lineTo(-10, -34); g.lineTo(10, -34); g.lineTo(18, 0); g.fill();
  circ(g, 0, -42, 11, '#e8d0b8'); g.fillStyle = '#f4f4f4'; g.beginPath(); g.moveTo(-10, -40); g.lineTo(0, -14); g.lineTo(10, -40); g.fill();
  g.fillStyle = sk.c[0]; g.beginPath(); g.moveTo(-15, -48); g.lineTo(3, -82); g.lineTo(15, -48); g.fill(); rect(g, -18, -51, 36, 5, sk.c[1]); circ(g, 3, -82, 4, sk.c[1]);
  line(g, -8, -47, -2, -45 + (mad ? 2 : 0), '#333', 2); line(g, 8, -47, 2, -45 + (mad ? 2 : 0), '#333', 2);
  g.save(); g.translate(-16, -22); g.rotate(Math.sin(T * (mad ? 14 : 2)) * .25 - .5); line(g, 0, 0, 0, -34, '#7a5a30', 3); circ(g, 0, -37, 5, sk.c[1]); g.restore();
  g.restore();
}
function drawCard(g, c, x, y, w, h, on, i) {
  const d = TRAP[c.k], dead = c.b <= 0;
  box(g, x, y + 5, w, h, 12, 'rgba(0,0,0,.4)'); box(g, x, y - (on ? 10 : 0), w, h, 12, dead ? '#4a4460' : c.q ? '#fff2c8' : '#f4ecff', on ? GAME.accent2 : '#2a1f48');
  const yy = y - (on ? 10 : 0);
  box(g, x + 8, yy + 8, 56, 60, 8, d.s === 'f' ? '#cfe8c0' : '#c8dcf8');
  g.save(); g.beginPath(); g.rect(x + 8, yy + 8, 56, 60); g.clip();
  if (d.s === 'f') { g.translate(x + (c.k === 'conveyor' ? 12 : 16), yy + 62); if (c.k === 'conveyor') g.scale(.4, 1); drawTrap(g, { k: c.k, uses: 9, hp: 12, an: 0, t: K.t, cd: 0 }, 0, K.t); }
  else { g.translate(x + 36, yy + 4); g.scale(.62, .62); drawTrap(g, { k: c.k, uses: 9, an: 0, t: K.t, cd: 0, drop: 0 }, c.k === 'piano' || c.k === 'crusher' || c.k === 'cage' ? 120 : 150, K.t); }
  g.restore();
  tx(g, d.n, x + 70, yy + 20, 13.5, '#1a1430', 'left', true); tx(g, d.s === 'f' ? 'FLOOR' : 'HANGS', x + 70, yy + 40, 11, d.s === 'f' ? '#3f7a2a' : '#2a5a9a', 'left');
  box(g, x + w - 40, yy + 46, 32, 24, 8, dead ? '#667' : '#1a1430'); tx(g, 'x' + c.b, x + w - 24, yy + 59, 15, '#fff', 'center', true);
  g.font = F(11.5); const ws = d.d.split(' '); let l = '', ly = yy + 82; for (const wd of ws) { if (g.measureText(l + wd).width > w - 18 && l) { tx(g, l.trim(), x + 9, ly, 11.5, '#3a3050', 'left'); l = ''; ly += 13; } l += wd + ' '; } tx(g, l.trim(), x + 9, ly, 11.5, '#3a3050', 'left');
  if (c.q) tx(g, 'QUICK', x + 112, yy + 40, 10, '#b8741a', 'left');
  if (!dead) btns.push({ x, y: y - 10, w, h: h + 10, fn: () => { sel = i; shovel = false; K.sfx(700, .04, 'square', .05); } });
}
function drawWorld(g) {
  const T = K.t;
  if (bgKey !== S.ti + ':' + S.traps.length + ':' + S.wave || !bgC) paintBg();
  g.drawImage(bgC, 0, 0);
  // where a card can go
  const c = (scr === 'build' || scr === 'run') && sel >= 0 && hand[sel] && hand[sel].b > 0 && !shovel ? hand[sel] : null;
  if (c && !K.bot) { const fl = TRAP[c.k].s === 'f'; g.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 2; i < DOOR - 1; i++) if (canPlace(c.k, i)) { if (fl) g.fillRect(i * CELL + 3, GY - S.h[i] * STEP - 36, CELL - 6, 34); else g.fillRect(i * CELL + 3, TOP + 2, CELL - 6, 40); }
    if (tip && tip.y > 70 && tip.y < 560) { const w = WIDE[c.k] || 1, col = Math.max(2, Math.min(DOOR - 1 - w, Math.floor(tip.x / CELL) - (w > 1 ? 1 : 0))), ok = canPlace(c.k, col); g.globalAlpha = .6; g.save(); if (fl) g.translate(col * CELL, GY - S.h[col] * STEP); else g.translate((col + .5) * CELL, TOP); drawTrap(g, { k: c.k, uses: 9, hp: 12, an: 0, t: 0, cd: 0, drop: 0 }, GY - S.h[col] * STEP - TOP, 0); g.restore(); g.globalAlpha = 1; if (!ok) tx(g, 'X', (col + .5) * CELL, fl ? GY - S.h[col] * STEP - 50 : TOP + 60, 26, '#ffb0a0', 'center', true); } }
  for (const t of S.traps) { g.save(); if (t.s === 'f') { g.translate(t.col * CELL, GY - S.h[t.col] * STEP); drawTrap(g, t, 0, t.t); } else { g.translate((t.col + .5) * CELL, TOP); drawTrap(g, t, GY - S.h[t.col] * STEP - TOP, t.t); } g.restore();
    if (t.off > 0) tx(g, 'OFF', (t.col + .5) * CELL, GY - S.h[t.col] * STEP - 46, 12, '#c77dff'); }
  for (const b of S.barrels) { g.save(); g.translate(b.x * CELL, gy(b.x) - 12); g.rotate(b.a); circ(g, 0, 0, 12, '#a8743a'); line(g, -12, 0, 12, 0, '#5a3a1a', 2); line(g, 0, -12, 0, 12, '#5a3a1a', 2); g.restore(); }
  const dark = S.T.tw === 'dark' && scr === 'run';
  for (const h of S.heroes) {
    if (dark && h.x < DOOR - 6 && !S.traps.some(t => Math.abs(t.col + .5 - h.x) < 2.5)) { circ(g, h.x * CELL, gy(h.x) - 20, 3, 'rgba(255,255,255,.25)'); continue; }
    g.save(); g.translate(h.x * CELL, gy(h.x) - h.y * CELL); drawHero(g, h, T); g.restore();
  }
  for (const h of hats) { g.globalAlpha = Math.max(0, 1 - h.t / 1.6); g.save(); g.translate(h.x, h.y); g.rotate(Math.sin(h.t * 5) * .4); g.scale(h.s, h.s); g.fillStyle = h.c; g.beginPath(); g.moveTo(-10, 0); g.lineTo(2, -18); g.lineTo(10, 0); g.fill(); rect(g, -12, -2, 24, 4, h.c); g.restore(); } g.globalAlpha = 1;
  for (const f of fxl) { if (f.k === 'shot') { line(g, f.x0, f.y - 16, f.x1, f.y, '#ffd23f', 4); circ(g, f.x1, f.y, 9, '#fff'); } else { g.strokeStyle = '#bfe8ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(f.x0, f.y - 30); const n = 5; for (let i = 1; i <= n; i++) g.lineTo(f.x0 + (f.x1 - f.x0) * i / n, f.y - 30 + 30 * i / n + (i < n ? Math.sin(i * 9 + T * 60) * 12 : 0)); g.stroke(); } }
  if (S.gust > 0) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const x = (T * 900 + i * 173) % 1400 - 60, y = 200 + i * 37; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 60, y); g.stroke(); } }
  if (dark) { const gr = g.createLinearGradient(0, 0, 1280, 0); gr.addColorStop(0, 'rgba(8,4,16,.6)'); gr.addColorStop(.7, 'rgba(8,4,16,.35)'); gr.addColorStop(1, 'rgba(8,4,16,0)'); g.fillStyle = gr; g.fillRect(0, 60, 1280, 500); }
  drawWizard(g, DOOR * CELL + 65, GY - S.h[DOOR] * STEP - 232, K.skin, T, scr === 'run' && S.heroes.some(h => h.x > DOOR - 6));
}
function drawHud(g) {
  rect(g, 0, 0, 1280, 58, 'rgba(10,6,24,.8)');
  tx(g, S.T.n, 76, 22, 22, '#fff', 'left', true); tx(g, S.endless ? `Endless · wave ${Math.max(1, S.wave)}` : `Wave ${Math.max(1, S.wave + (scr === 'build' ? 1 : 0))} of ${WAVES}`, 76, 44, 14, GAME.accent2, 'left');
  if (S.T.tw) tx(g, S.T.d, 640, 44, 13, '#d8ccff');
  if (scr === 'run') { const left = S.queue.length + S.heroes.length; tx(g, `${left} heroes left`, 640, 22, 18, '#fff', 'center', true); } else if (scr === 'build') tx(g, mode === 'vs' && online() ? `Build! ${Math.ceil(Math.max(0, buildT))}s` : 'Build your traps', 640, 22, 18, '#fff', 'center', true);
  // the door's health
  const n = S.maxHp, w = Math.min(18, 240 / n); for (let i = 0; i < n; i++) box(g, 1180 - (n - i) * (w + 3), 14, w, 18, 4, i < S.hp ? '#5cf28a' : '#3a2a4a');
  tx(g, 'DOOR', 1180 - n * (w + 3) - 8, 23, 13, '#fff', 'right'); tx(g, `Stopped ${S.stopped}`, 1176, 45, 13, '#ffd23f', 'right');
  if (mode === 'vs' && online()) roster.forEach((p, i) => { const out = vs.out[p.id]; box(g, 300 + i * 0, 64 + i * 24, 150, 20, 6, 'rgba(10,6,24,.7)'); circ(g, 312, 74 + i * 24, 5, p.col); tx(g, `${p.name.slice(0, 9)} ${out ? 'OUT' : 'door ' + (p.id === MP.id ? S.hp : vs.hp[p.id] != null ? vs.hp[p.id] : 10)}`, 322, 75 + i * 24, 12, out ? '#888' : '#fff', 'left'); });
  if (mode === 'coop' && online()) tx(g, `CO-OP · room ${MP.code} · ${roster.length} villains`, 640, 74, 13, '#fff');
}
function drawCards(g) {
  const n = hand.length, w = 196, gap = 8, x0 = 14;
  hand.forEach((c, i) => drawCard(g, c, x0 + i * (w + gap), 578, w, 128, i === sel && !shovel, i));
  if (!n && scr === 'run') tx(g, 'A quick card turns up every few seconds: drop it anywhere, any time.', 420, 640, 16, '#d8ccff');
  if (scr === 'build') {
    const wait = mode === 'vs' && readyUp;
    btn(g, 1070, 584, 196, 70, wait ? 'READY!' : 'LET THEM IN', askGo, { c: wait ? '#667' : '#5cf28a', n: 21, off: wait });
    btn(g, 1070, 664, 150, 42, shovel ? 'Tap a trap' : 'Remove a trap', () => { shovel = !shovel; }, { c: shovel ? '#ffd23f' : '#8a7ab8', n: 12 });
  } else if (scr === 'run') btn(g, 1070, 584, 196, 70, spd === 1 ? 'SPEED x1' : spd === 2 ? 'SPEED x2' : 'SPEED x3', () => { spd = spd === 1 ? 2 : spd === 2 ? 3 : 1; }, { c: '#ffd23f', n: 21 });
}
function drawPerks(g) {
  rect(g, 0, 0, 1280, 720, 'rgba(10,6,24,.72)');
  tx(g, S.wgot ? `Wave ${S.wave} held` : `Wave ${S.wave}: not one got through!`, 640, 150, 40, '#fff', 'center', true);
  tx(g, mode === 'coop' && online() && !MP.isHost() ? 'The host is choosing a perk...' : 'Pick a perk', 640, 200, 20, GAME.accent2);
  perkPick.forEach((p, i) => { const x = 250 + i * 270; box(g, x, 250, 240, 200, 18, '#f4ecff', '#2a1f48'); tx(g, p.n, x + 120, 300, 21, '#1a1430', 'center', true); wrap(g, p.d, x + 120, 350, 200, 17, '#3a3050', 22); if (S.perks[p.k]) tx(g, `You have ${S.perks[p.k]}`, x + 120, 420, 13, '#7a5ab8'); btns.push({ x, y: 250, w: 240, h: 200, fn: () => askPerk(p.k) }); });
}
function drawMenu(g) {
  const gr = g.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, '#2a1f58'); gr.addColorStop(1, '#1a1430'); g.fillStyle = gr; g.fillRect(K.view.x0, K.view.y0, K.view.x1 - K.view.x0, K.view.y1 - K.view.y0);
  const s = sv(), cl = cleared();
  tx(g, 'KEEP OUT!', 640, 56, 50, GAME.accent2, 'center', true); tx(g, `Pick a tower to defend · ${s.stars.reduce((a, b) => a + b, 0)} of 30 stars · ${TRAPS.filter(t => t.u <= cl).length} of ${TRAPS.length} traps unlocked`, 640, 100, 16, '#d8ccff');
  TOWERS.forEach((T, i) => {
    const x = 64 + (i % 5) * 234, y = 130 + Math.floor(i / 5) * 190, open = i <= cl;
    box(g, x, y + 5, 216, 172, 16, 'rgba(0,0,0,.4)'); const q = g.createLinearGradient(0, y, 0, y + 172); q.addColorStop(0, T.sky[0]); q.addColorStop(1, T.sky[1]); rr(g, x, y, 216, 172, 16); g.fillStyle = q; g.fill(); g.save(); g.clip(); rect(g, x, y + 130, 216, 42, T.g); rect(g, x, y + 130, 216, 7, T.top); rect(g, x + 150, y + 50, 40, 80, '#5a4a6a'); for (let k = 0; k < 3; k++) rect(g, x + 150 + k * 15, y + 42, 9, 10, '#5a4a6a'); g.restore();
    rr(g, x, y, 216, 172, 16); g.strokeStyle = '#1a1430'; g.lineWidth = 3; g.stroke();
    box(g, x + 8, y + 8, 30, 26, 8, '#1a1430'); tx(g, i + 1, x + 23, y + 22, 15, '#fff', 'center', true);
    tx(g, T.n, x + 12, y + 150, 16, '#fff', 'left', true);
    if (open) { tx(g, '★'.repeat(s.stars[i]) + '☆'.repeat(3 - s.stars[i]), x + 204, y + 22, 20, '#ffd23f', 'right'); if (T.tw) { box(g, x + 8, y + 96, 96, 22, 8, 'rgba(26,20,48,.8)'); tx(g, T.d.split(':')[0], x + 56, y + 108, 11, '#fff'); } btns.push({ x, y, w: 216, h: 172, fn: () => begin(i, 1000 + i * 77 + (s.stars[i] ? Math.floor(Math.random() * 9999) : 0)) }); }
    else { rr(g, x, y, 216, 172, 16); g.fillStyle = 'rgba(16,10,32,.72)'; g.fill(); tx(g, 'LOCKED', x + 108, y + 76, 20, '#fff', 'center', true); tx(g, `Clear tower ${i}`, x + 108, y + 102, 13, '#d8ccff'); }
  });
  const y = 530, td = s.day === String(today());
  btn(g, 64, y, 270, 78, 'ENDLESS', () => begin(Math.floor(Math.random() * 10), 1 + Math.floor(Math.random() * 1e9), { endless: true, kind: 'endless', u: cl }), { c: cl >= 2 ? '#ff9f43' : '#667', off: cl < 2, sub: cl >= 2 ? `Best: ${s.endless} waves` : 'Clear 2 towers', n: 24 });
  btn(g, 350, y, 270, 78, 'DAILY TOWER', () => { const d = today(); begin(d % 10, d, { kind: 'daily', u: Math.max(cl, 3) }); }, { c: '#5cf28a', sub: td ? `Best today: ${s.dayBest}` : 'Same tower for everyone today', n: 24 });
  btn(g, 636, y, 280, 78, 'CO-OP', () => mpSetup('coop'), { c: '#3ec5ff', sub: '2 to 4 friends, one tower', n: 24 });
  btn(g, 932, y, 284, 78, 'VERSUS', () => mpSetup('vs'), { c: '#ff7ad9', sub: '2 to 4 friends, a tower each', n: 24 });
  tx(g, '26 traps · 12 kinds of hero · champions every 4th wave · traps stay between waves', 640, 650, 15, '#a89ad0');
}
GAME.draw = function (g) {
  btns = [];
  if (scr === 'menu' || !S) { drawMenu(g); return; }
  rect(g, K.view.x0, K.view.y0, K.view.x1 - K.view.x0, K.view.y1 - K.view.y0, '#0a0618');
  drawWorld(g); if (K.bot) return;
  drawHud(g); drawCards(g);
  if (scr === 'perk') drawPerks(g);
  if (scr === 'wait') { rect(g, 0, 300, 1280, 90, 'rgba(10,6,24,.8)'); tx(g, waitMsg, 640, 345, 26, '#fff', 'center', true); }
  if (noteT > 0 && note) { g.globalAlpha = Math.min(1, noteT * 2); g.font = F(22, true); const w = g.measureText(note).width + 40; box(g, 640 - w / 2, 100, w, 44, 14, 'rgba(26,20,48,.9)', GAME.accent2); tx(g, note, 640, 123, 22, '#fff', 'center', true); g.globalAlpha = 1; }
};
GAME.drawSkin = (g, s, size) => { drawWizard(g, 0, size * .9, s, 0, false); };
