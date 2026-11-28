/* ---------- clan worlds: the dramatic backdrop behind each dragon ----------
   Each world paints the full 100 x 140 card: sky, far scenery fading into haze, a lit middle ground and the ground the
   dragon stands on. The seed varies time of day and layout so no two cards share a backdrop. */

function haze(x, y0, y1, col, a) { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, hexA(col, 0)); g.addColorStop(0.5, hexA(col, a)); g.addColorStop(1, hexA(col, 0)); x.fillStyle = g; x.fillRect(0, y0, 100, y1 - y0); }
function peaks(x, R, y0, amp, col, lit, n) {
  const pts = [[-5, 140], [-5, y0]];
  const k = n || 5;
  for (let i = 0; i <= k; i++) { const px = -5 + i * 110 / k + (R() - 0.5) * 10; pts.push([px - 6, y0 - amp * (0.3 + R() * 0.3)], [px, y0 - amp * (0.6 + R() * 0.4)], [px + 7, y0 - amp * (0.2 + R() * 0.3)]); }
  pts.push([105, y0], [105, 140]);
  poly(x, pts.flat()); const g = x.createLinearGradient(0, y0 - amp, 0, y0 + 20); g.addColorStop(0, lit ? lt(col, 0.2) : col); g.addColorStop(1, dk(col, 0.3)); x.fillStyle = g; x.fill();
  if (lit) { x.save(); poly(x, pts.flat()); x.clip(); x.fillStyle = hexA(lit, 0.35); for (let i = 3; i < pts.length - 3; i += 3) { const p = pts[i + 1]; if (!p) continue; poly(x, [p[0], p[1], p[0] + 10, p[1] + amp * 0.8, p[0] + 2, p[1] + amp * 0.9]); x.fill(); } x.restore(); }
}
function groundTop(x, R, y0, col, rough) {
  x.beginPath(); x.moveTo(-5, 140); x.lineTo(-5, y0);
  for (let px = 0; px <= 105; px += 5) x.lineTo(px, y0 + Math.sin(px * 0.11 + R() * 2) * (rough || 1.5) + (R() - 0.5) * (rough || 1.5));
  x.lineTo(105, 140); x.closePath();
  const g = x.createLinearGradient(0, y0 - 4, 0, 140); g.addColorStop(0, lt(col, 0.18)); g.addColorStop(0.3, col); g.addColorStop(1, dk(col, 0.55)); x.fillStyle = g; x.fill();
}
function rockPerch(x, R, col, lit) {
  const pts = [10, 140, 14, 120, 22, 110, 34, 106, 50, 104, 66, 106, 78, 110, 86, 118, 90, 140];
  poly(x, pts); const g = x.createLinearGradient(30, 100, 70, 140); g.addColorStop(0, lt(col, 0.25)); g.addColorStop(0.4, col); g.addColorStop(1, dk(col, 0.6)); x.fillStyle = g; x.fill();
  x.lineWidth = 0.6; x.strokeStyle = hexA(dk(col, 0.7), 0.9); x.stroke();
  x.save(); poly(x, pts); x.clip();
  x.strokeStyle = hexA(dk(col, 0.6), 0.6); x.lineWidth = 0.5; for (let i = 0; i < 7; i++) { const px = 18 + R() * 64; x.beginPath(); x.moveTo(px, 106 + R() * 6); x.lineTo(px + (R() - 0.5) * 8, 120 + R() * 10); x.lineTo(px + (R() - 0.5) * 12, 140); x.stroke(); }
  if (lit) { x.fillStyle = hexA(lit, 0.3); poly(x, [22, 110, 34, 106, 50, 104, 46, 110, 30, 114]); x.fill(); }
  x.restore();
}
function boltBg(x, R, x0, y0, len, col) { let px = x0, py = y0; const pts = [[px, py]]; while (py < y0 + len) { px += (R() - 0.5) * 9; py += 4 + R() * 5; pts.push([px, py]); } x.save(); x.globalCompositeOperation = 'lighter'; for (const [lw, a] of [[2.4, 0.25], [0.9, 0.9]]) { x.strokeStyle = hexA(a > 0.5 ? '#ffffff' : col, a); x.lineWidth = lw; pathPts(x, pts, false); x.stroke(); } x.restore(); glow2(x, x0, y0 + len * 0.5, len * 0.6, col, 0.25); }
function moonDisc(x, cx, cy, r, col, crater) { glow2(x, cx, cy, r * 3.2, col, 0.35); blob(x, cx, cy, r, r, col, 0, { line: false, hl: 0.4, dk: 0.25 }); if (crater) for (const [dx, dy, rr] of [[-0.3, -0.2, 0.22], [0.25, 0.25, 0.16], [0.1, -0.4, 0.1], [-0.2, 0.35, 0.12]]) { ell(x, cx + dx * r, cy + dy * r, rr * r, rr * r); x.fillStyle = 'rgba(80,90,120,0.18)'; x.fill(); } }
function smoke(x, cx, cy, s, col, a) { for (const [ox, oy, r] of [[0, 0, 1], [-0.8, 0.3, 0.75], [0.85, 0.25, 0.8], [-0.35, -0.45, 0.7], [0.4, -0.4, 0.72]]) { const px = cx + ox * s, py = cy + oy * s, rr = r * s * 1.25; const g = x.createRadialGradient(px - rr * 0.2, py - rr * 0.25, 0, px, py, rr); g.addColorStop(0, hexA(lt(col, 0.12), a)); g.addColorStop(0.55, hexA(col, a * 0.85)); g.addColorStop(1, hexA(col, 0)); x.fillStyle = g; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); } }
function emberDots(x, R, n, col, y0) { for (let i = 0; i < n; i++) glow2(x, R() * 100, (y0 || 0) + R() * (140 - (y0 || 0)), 0.8 + R() * 1.6, col, 0.7); }

const WORLDS = {
  volcano(x, R, o) {
    const left = R() < 0.5;
    skyGrad(x, '#14040a', '#4a0e10', '#a8301a');
    glow2(x, left ? 28 : 72, 70, 70, '#ff4a10', 0.45);
    for (let i = 0; i < 8; i++) smoke(x, R() * 100, 12 + R() * 40, 9 + R() * 8, '#3a1a20', 0.8);
    const vx = left ? 28 : 72;
    poly(x, [vx - 46, 104, vx - 12, 52, vx - 5, 50, vx + 5, 50, vx + 12, 52, vx + 46, 104]); vfill(x, '#2a1212', 50, 54, { line: false, hl: 0.15 });
    glow2(x, vx, 48, 26, '#ff7a1a', 0.9);
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) { x.strokeStyle = hexA(['#ffd23a', '#ff7a1a', '#ff3a10'][k], 0.8 - k * 0.2); x.lineWidth = 1.4 - k * 0.3; x.beginPath(); let px = vx + (R() - 0.5) * 4, py = 51; x.moveTo(px, py); for (let s = 0; s < 6; s++) { px += (R() - 0.5) * 6 + (left ? 1.5 : -1.5); py += 8; x.lineTo(px, py); } x.stroke(); }
    for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 1.4, d = 6 + R() * 20; glow2(x, vx + Math.cos(a) * d, 46 + Math.sin(a) * d, 1.4 + R() * 1.6, '#ffb03a', 0.9); }
    x.restore();
    for (let i = 0; i < 6; i++) smoke(x, vx + (R() - 0.5) * 14, 40 - i * 7, 4 + i * 1.8, '#4a2a2e', 0.75);
    haze(x, 80, 112, '#ff5a1a', 0.35);
    peaks(x, R, 104, 12, '#1a0a0c', null, 6);
    groundTop(x, R, 114, '#2a1210', 2);
    x.save(); x.globalCompositeOperation = 'lighter'; for (let k = 0; k < 2; k++) { x.strokeStyle = hexA('#ff6a1a', 0.75); x.lineWidth = 1.4; x.beginPath(); let px = R() * 30 + k * 60, py = 118 + R() * 6; x.moveTo(px, py); for (let s = 0; s < 6; s++) { px += 6; py += (R() - 0.4) * 4; x.lineTo(px, py); } x.stroke(); } x.restore();
    emberDots(x, R, 30, '#ff9a3a');
    if (o.perch) rockPerch(x, R, '#3a1a16', '#ff7a2a');
  },
  glacier(x, R, o) {
    const night = R() < 0.4;
    skyGrad(x, night ? '#06122e' : '#5a9ad8', night ? '#1a3a6a' : '#a8d4f2', night ? '#3a6a8a' : '#e8f6ff');
    if (night) { stars(x, R, 80, 70); x.save(); x.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { const g = x.createLinearGradient(0, 15, 0, 70); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, hexA(['#5affc0', '#7ad8ff', '#c87aff'][k], 0.3)); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-5, 55); for (let px = 0; px <= 105; px += 8) x.lineTo(px, 22 + k * 7 + Math.sin(px * 0.07 + k * 2) * 9); x.lineTo(105, 75); x.lineTo(-5, 75); x.fill(); } x.restore(); }
    else glow2(x, 74, 22, 30, '#ffffff', 0.6);
    peaks(x, R, 92, 40, night ? '#4a6a9a' : '#b8d4ee', '#ffffff', 4);
    haze(x, 70, 104, night ? '#6a9ac8' : '#e8f6ff', 0.5);
    peaks(x, R, 104, 18, night ? '#2a4a7a' : '#8ab4dc', '#e8f8ff', 6);
    groundTop(x, R, 114, night ? '#8ab0d8' : '#eef6ff', 1.2);
    for (let i = 0; i < 6; i++) { const px = R() * 100, h = 8 + R() * 16; poly(x, [px - 3, 118 + R() * 6, px, 118 - h, px + 3, 118 + R() * 6]); vfill(x, '#c8eaff', 118 - h, h, { line: false, hl: 0.7 }); }
    for (let i = 0; i < 70; i++) { ell(x, R() * 100, R() * 140, 0.3 + R() * 0.7, 0.3 + R() * 0.7); x.fillStyle = 'rgba(255,255,255,0.85)'; x.fill(); }
    if (o.perch) rockPerch(x, R, '#8ab0d0', '#ffffff');
  },
  storm(x, R, o) {
    skyGrad(x, '#05070f', '#1a2038', '#3a4462');
    for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) smoke(x, R() * 110 - 5, 10 + k * 18 + R() * 10, 9 + R() * 8, ['#1a1e2e', '#2a3048', '#3a4260'][k], 0.92);
    const bx = 15 + R() * 70; boltBg(x, R, bx, 20, 70, '#9ad4ff');
    if (R() < 0.6) boltBg(x, R, (bx + 40) % 100, 26, 50, '#c8b8ff');
    peaks(x, R, 104, 26, '#14182a', null, 4);
    haze(x, 90, 116, '#5a6a9a', 0.3);
    groundTop(x, R, 116, '#202436', 2.2);
    for (let i = 0; i < 110; i++) { const px = R() * 110, py = R() * 140; x.strokeStyle = 'rgba(190,210,255,0.35)'; x.lineWidth = 0.35; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 3, py + 7); x.stroke(); }
    if (o.perch) rockPerch(x, R, '#2a3048', '#9ad4ff');
  },
  forest(x, R, o) {
    const dusk = R() < 0.35;
    skyGrad(x, dusk ? '#1a2a1a' : '#2a5a3a', dusk ? '#4a6a2a' : '#6aa86a', dusk ? '#c8a050' : '#c8e8a0');
    rays(x, 70 + (R() - 0.5) * 30, -15, 9, dusk ? '#ffd890' : '#fff6c0', 0.14, 4);
    for (let k = 0; k < 3; k++) { const c = ['#4a7a52', '#2e5a3a', '#173a22'][k]; for (let i = 0; i < 9; i++) pine(x, R() * 110 - 5, 100 + k * 8 + R() * 4, 40 + R() * 22 - k * 6, c); haze(x, 70 + k * 8, 110 + k * 6, dusk ? '#e8c890' : '#c8f0b0', 0.22); }
    groundTop(x, R, 116, '#2a4a22', 1.5);
    for (let i = 0; i < 24; i++) { ell(x, R() * 100, 118 + R() * 20, 1.2 + R() * 2, 0.6 + R()); x.fillStyle = hexA(['#4a8a3a', '#6aa84a', '#3a6a2a'][i % 3], 0.9); x.fill(); }
    for (let i = 0; i < 18; i++) glow2(x, R() * 100, 40 + R() * 90, 1 + R() * 1.4, '#e8ff8a', 0.8);
    if (o.perch) rockPerch(x, R, '#4a5a42', '#d8ffa8');
  },
  ocean(x, R, o) {
    const night = R() < 0.6;
    skyGrad(x, night ? '#040a20' : '#3a5aa8', night ? '#16306a' : '#ff9a7a', night ? '#2a5a8a' : '#ffd8a0', 92);
    if (night) { stars(x, R, 90, 70); moonDisc(x, 26 + R() * 50, 26 + R() * 10, 9, '#f2f4ff', true); }
    else glow2(x, 50, 84, 40, '#ffd08a', 0.7);
    for (let i = 0; i < 4; i++) cloud(x, R() * 100, 30 + R() * 30, 6 + R() * 6, night ? '#2a3a6a' : '#ffb8a0', 0.6);
    const g = x.createLinearGradient(0, 84, 0, 140); g.addColorStop(0, night ? '#1a4a7a' : '#ff9a7a'); g.addColorStop(0.15, night ? '#0e2a4e' : '#3a6aa8'); g.addColorStop(1, '#04101e'); x.fillStyle = g; x.fillRect(0, 84, 100, 56);
    x.fillStyle = night ? 'rgba(220,235,255,0.45)' : 'rgba(255,220,160,0.5)'; for (let i = 0; i < 12; i++) x.fillRect(42 + (R() - 0.5) * 14, 86 + i * 3.6, 14 - i, 0.9);
    for (let i = 0; i < 30; i++) { const px = R() * 100, py = 88 + R() * 50; x.strokeStyle = 'rgba(200,230,255,0.4)'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 3, py - 1.4, px + 6 + R() * 4, py); x.stroke(); }
    for (let i = 0; i < 3; i++) { const px = R() < 0.5 ? R() * 25 : 75 + R() * 25; poly(x, [px - 9, 140, px - 6, 112, px, 104, px + 6, 110, px + 9, 140]); vfill(x, '#1a2a3a', 104, 36, { line: false, hl: 0.2 }); }
  },
  ruins(x, R, o) {
    skyGrad(x, '#05030c', '#1a0e2e', '#3a1e4a');
    moonDisc(x, 30 + R() * 40, 30, 12, '#e8d8ff', false); x.save(); ell(x, 34 + R() * 34, 28, 12, 12); x.fillStyle = 'rgba(10,6,24,0.9)'; x.fill(); x.restore();
    for (let i = 0; i < 6; i++) { const px = R() * 100, w = 6 + R() * 6, h = 24 + R() * 40; x.fillStyle = '#120a1e'; x.fillRect(px, 110 - h, w, h); poly(x, [px - 1, 110 - h, px + w * 0.4, 110 - h - 4, px + w + 1, 110 - h + 2]); x.fill(); for (let k = 0; k < 3; k++) { x.fillStyle = 'rgba(200,120,255,0.08)'; x.fillRect(px + 1, 110 - h + 4 + k * 9, w - 2, 1); } }
    for (let k = 0; k < 4; k++) haze(x, 70 + k * 12, 100 + k * 12, '#6a3a9a', 0.32);
    groundTop(x, R, 116, '#1a1026', 1.8);
    for (let i = 0; i < 26; i++) glow2(x, R() * 100, 50 + R() * 90, 1 + R() * 2.2, R() < 0.5 ? '#c87aff' : '#7a5aff', 0.7);
    if (o.perch) rockPerch(x, R, '#2a1e3a', '#c87aff');
  },
  crystal(x, R, o) {
    skyGrad(x, '#0a0418', '#1e0a36', '#100820');
    for (let i = 0; i < 22; i++) {
      const px = R() * 100, up = R() < 0.45, h = 12 + R() * 34, py = up ? -2 : 142, col = ['#ff7ae8', '#7ae8ff', '#c87aff', '#ffffff'][i % 4], w = 3 + R() * 5;
      glow2(x, px, py + (up ? h : -h) * 0.6, 18, col, 0.28);
      poly(x, [px - w, py, px - w * 0.6, py + (up ? h * 0.8 : -h * 0.8), px, py + (up ? h : -h), px + w * 0.6, py + (up ? h * 0.75 : -h * 0.75), px + w, py]);
      const g = x.createLinearGradient(px - w, 0, px + w, 0); g.addColorStop(0, hexA(dk(col, 0.4), 0.85)); g.addColorStop(0.5, hexA(lt(col, 0.4), 0.9)); g.addColorStop(1, hexA(col, 0.7)); x.fillStyle = g; x.fill();
      x.strokeStyle = hexA('#ffffff', 0.4); x.lineWidth = 0.35; x.stroke();
    }
    haze(x, 90, 120, '#8a3aff', 0.25);
    groundTop(x, R, 118, '#2a1440', 1.4);
    bokeh(x, R, 16, ['#ff9af0', '#9af0ff', '#ffffff'], 0.22);
    if (o.perch) rockPerch(x, R, '#4a2a6a', '#ff9af0');
  },
  skyland(x, R, o) {
    const sunset = R() < 0.5;
    skyGrad(x, sunset ? '#3a3a8a' : '#2a7ad8', sunset ? '#ff9a8a' : '#8ac8ff', sunset ? '#ffd8a0' : '#f0f8ff');
    glow2(x, sunset ? 50 : 76, sunset ? 70 : 20, 40, '#fff6d8', 0.6);
    for (const [cx, cy, s2] of [[22, 52, 0.8], [76, 72, 0.6], [12, 92, 0.5]]) if (R() < 0.8) { poly(x, [cx - 14 * s2, cy, cx + 14 * s2, cy, cx + 6 * s2, cy + 14 * s2, cx, cy + 22 * s2, cx - 7 * s2, cy + 12 * s2]); vfill(x, '#8a7a7a', cy, 22 * s2, { line: false }); ell(x, cx, cy, 14 * s2, 3.4 * s2); x.fillStyle = '#7ac87a'; x.fill(); }
    for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) cloud(x, R() * 120 - 10, 96 + k * 12 + R() * 6, 10 + R() * 8, sunset ? ['#ffd0c0', '#f0c0d8', '#e0b8e8'][k] : ['#ffffff', '#e8f2ff', '#d0e4fa'][k], 0.97);
    for (let i = 0; i < 14; i++) { const py = 20 + R() * 70, px = R() * 80; x.strokeStyle = 'rgba(255,255,255,0.45)'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + 8, py - 2, px + 14, py + 2, px + 22, py - 1); x.stroke(); }
    if (o.perch) rockPerch(x, R, '#a8a0b0', '#ffffff');
  },
  desert(x, R, o) {
    const dusk = R() < 0.4;
    skyGrad(x, dusk ? '#3a1a4a' : '#ff9a4a', dusk ? '#ff6a4a' : '#ffc87a', dusk ? '#ffb070' : '#fff0c0');
    glow2(x, 30 + R() * 40, dusk ? 80 : 30, 30, '#fff4c0', 0.8);
    for (let i = 0; i < 3; i++) { const px = R() * 100, w = 14 + R() * 12, h = 16 + R() * 18; poly(x, [px - w / 2, 98, px - w / 2 + 3, 98 - h, px + w / 2 - 3, 98 - h, px + w / 2, 98]); vfill(x, dusk ? '#7a3a3a' : '#c87a4a', 98 - h, h, { line: false, hl: 0.2 }); }
    haze(x, 84, 104, '#ffd8a0', 0.45);
    for (let k = 0; k < 3; k++) { const y0 = 100 + k * 9; x.beginPath(); x.moveTo(-5, 140); x.lineTo(-5, y0); x.quadraticCurveTo(30, y0 - 10 + R() * 4, 60, y0 + 2); x.quadraticCurveTo(80, y0 + 8, 105, y0 - 4); x.lineTo(105, 140); x.fillStyle = (dusk ? ['#c8704a', '#a85a3a', '#8a4a2a'] : ['#f0b868', '#e0a050', '#c8883e'])[k]; x.fill(); }
    for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,240,200,0.4)'; x.fillRect(R() * 100, 104 + R() * 36, 1.2, 0.3); }
    if (o.perch) rockPerch(x, R, '#a8603a', '#ffd890');
  },
  swamp(x, R, o) {
    skyGrad(x, '#0a140a', '#2a3a1a', '#5a6a3a');
    glow2(x, 70, 40, 30, '#d8f0a0', 0.25);
    for (let i = 0; i < 6; i++) { const px = R() * 100, h = 40 + R() * 40; x.strokeStyle = '#141a0e'; x.lineWidth = 2 + R() * 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, 112); x.quadraticCurveTo(px + (R() - 0.5) * 10, 112 - h * 0.5, px + (R() - 0.5) * 6, 112 - h); x.stroke(); for (let k = 0; k < 3; k++) { x.lineWidth = 0.8; x.beginPath(); const by = 112 - h * (0.5 + k * 0.15); x.moveTo(px, by); x.lineTo(px + (R() - 0.5) * 22, by - 6 - R() * 8); x.stroke(); } }
    for (let k = 0; k < 4; k++) haze(x, 80 + k * 8, 110 + k * 8, '#a8c87a', 0.3);
    const g = x.createLinearGradient(0, 110, 0, 140); g.addColorStop(0, '#2a3a1e'); g.addColorStop(1, '#0a120a'); x.fillStyle = g; x.fillRect(0, 112, 100, 28);
    for (let i = 0; i < 10; i++) { ell(x, R() * 100, 116 + R() * 22, 3 + R() * 5, 1 + R()); x.fillStyle = 'rgba(110,140,60,0.6)'; x.fill(); }
    for (let i = 0; i < 12; i++) glow2(x, R() * 100, 60 + R() * 60, 1.4 + R() * 2, '#c8ff5a', 0.75);
    if (o.perch) rockPerch(x, R, '#3a4a2a', '#c8ff5a');
  },
  moonlit(x, R, o) {
    skyGrad(x, '#02030e', '#0c1438', '#2a3a6a');
    stars(x, R, 160, 110);
    const mx = 25 + R() * 50; moonDisc(x, mx, 36, 20, '#f2f4ff', true);
    peaks(x, R, 100, 30, '#141a38', '#c8d4ff', 4);
    haze(x, 88, 112, '#8a9ad8', 0.3);
    groundTop(x, R, 116, '#1a2040', 1.6);
    x.fillStyle = 'rgba(220,230,255,0.08)'; for (let i = 0; i < 10; i++) x.fillRect(R() * 100, 118 + R() * 20, 6 + R() * 10, 0.6);
    if (o.perch) rockPerch(x, R, '#3a4268', '#e8f0ff');
  },
  sunrise(x, R, o) {
    skyGrad(x, '#ff8a3a', '#ffd06a', '#fff6d8');
    const sx = 30 + R() * 40; rays(x, sx, 70, 18, '#fff6c0', 0.18, 5); glow2(x, sx, 70, 46, '#fff4c0', 0.85); blob(x, sx, 70, 14, 14, '#fffbe8', 0, { line: false, hl: 0.9, dk: 0.05 });
    for (let i = 0; i < 5; i++) cloud(x, R() * 100, 20 + R() * 40, 6 + R() * 6, '#ffc890', 0.8);
    peaks(x, R, 102, 22, '#c86a3a', '#fff0c0', 5);
    haze(x, 90, 114, '#fff0c0', 0.5);
    groundTop(x, R, 116, '#a85a2a', 1.4);
    for (let i = 0; i < 20; i++) glow2(x, R() * 100, R() * 140, 1 + R() * 1.6, '#fff6c0', 0.8);
    if (o.perch) rockPerch(x, R, '#b8703a', '#fff0b0');
  },
  hoard(x, R, o) {
    skyGrad(x, '#0e0804', '#2a1a08', '#4a2e0a');
    rays(x, 50, -10, 10, '#ffd870', 0.1, 5);
    for (let i = 0; i < 5; i++) { const px = R() * 100; x.fillStyle = '#1a1006'; poly(x, [px - 6, 0, px, 18 + R() * 20, px + 6, 0]); x.fill(); }
    for (let k = 0; k < 3; k++) { const y0 = 96 + k * 9; x.beginPath(); x.moveTo(-5, 140); x.lineTo(-5, y0 + 6); x.quadraticCurveTo(20, y0 - 8, 50, y0 - 4 - R() * 6); x.quadraticCurveTo(80, y0 - 8, 105, y0 + 6); x.lineTo(105, 140); const g = x.createLinearGradient(0, y0 - 8, 0, 140); g.addColorStop(0, ['#a87a1a', '#c89a2a', '#e8b83a'][k]); g.addColorStop(1, '#5a3a08'); x.fillStyle = g; x.fill(); }
    for (let i = 0; i < 90; i++) { const px = R() * 100, py = 96 + R() * 44, r = 1 + R() * 1.6; ell(x, px, py, r, r * 0.55); x.fillStyle = R() < 0.5 ? '#ffd84a' : '#e8a82a'; x.fill(); x.strokeStyle = 'rgba(90,50,0,0.6)'; x.lineWidth = 0.25; x.stroke(); if (R() < 0.3) { x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillRect(px - r * 0.3, py - r * 0.25, r * 0.5, 0.3); } }
    for (let i = 0; i < 6; i++) { const px = R() * 100, py = 100 + R() * 30, col = ['#ff4a8a', '#3ae0ff', '#5aff8a', '#c85aff'][i % 4]; poly(x, [px, py - 2, px + 1.6, py, px, py + 2, px - 1.6, py]); x.fillStyle = col; x.fill(); glow2(x, px, py, 4, col, 0.5); }
    for (let i = 0; i < 20; i++) spark(x, R() * 100, 90 + R() * 50, 0.8 + R() * 1.6, '#fff6c0', 0.8);
    haze(x, 70, 100, '#ffb03a', 0.18);
  },
  bones(x, R, o) {
    skyGrad(x, '#020806', '#0e2a22', '#2a4a3a');
    moonDisc(x, 20 + R() * 60, 30, 10, '#d8ffe8', false);
    for (let i = 0; i < 2; i++) { const cx = R() * 100, base = 104; x.strokeStyle = '#0a1612'; x.lineWidth = 2.4; x.lineCap = 'round'; for (let k = 0; k < 6; k++) { const px = cx - 15 + k * 6; x.beginPath(); x.moveTo(px, base); x.quadraticCurveTo(px - 6, base - 22 - k, px + 4, base - 34 - (k % 3) * 4); x.stroke(); } x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 18, base - 30); x.quadraticCurveTo(cx, base - 42, cx + 20, base - 32); x.stroke(); }
    for (let k = 0; k < 4; k++) haze(x, 74 + k * 10, 104 + k * 10, '#5affb0', 0.16);
    groundTop(x, R, 116, '#1a2420', 2);
    for (let i = 0; i < 8; i++) { const px = R() * 100, py = 118 + R() * 18; x.strokeStyle = '#d8d4c0'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(px - 3, py); x.lineTo(px + 3, py + (R() - 0.5) * 2); x.stroke(); }
    for (let i = 0; i < 16; i++) glow2(x, R() * 100, 40 + R() * 90, 1.5 + R() * 2.5, '#7affc8', 0.6);
    if (o.perch) rockPerch(x, R, '#3a4a44', '#7affc8');
  },
  jungle(x, R, o) {
    skyGrad(x, '#0a2a1a', '#2a6a3a', '#a8d88a');
    const fx = 30 + R() * 40; const g = x.createLinearGradient(fx - 5, 0, fx + 5, 0); g.addColorStop(0, '#9ad8e8'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#7ac0d8'); x.fillStyle = g; x.fillRect(fx - 5, 30, 10, 84); haze(x, 100, 118, '#ffffff', 0.4);
    poly(x, [fx - 22, 30, fx - 5, 26, fx + 5, 26, fx + 24, 30, fx + 20, 40, fx - 20, 40]); x.fillStyle = '#2a4a2a'; x.fill();
    for (let k = 0; k < 3; k++) { haze(x, 60 + k * 14, 100 + k * 12, '#c8f0b0', 0.25); for (let i = 0; i < 6; i++) { const px = R() * 100, py = 60 + k * 18 + R() * 20; x.save(); x.translate(px, py); for (let l = 0; l < 7; l++) { x.rotate(0.9); ell(x, 0, -6 - k, 1.8 + k * 0.5, 7 + k * 1.5); x.fillStyle = ['#3a8a4a', '#2a6a3a', '#1a4a2a'][k]; x.fill(); } x.restore(); } }
    groundTop(x, R, 118, '#1e4a26', 1.5);
    for (let i = 0; i < 8; i++) { const px = R() * 100; x.strokeStyle = '#2a5a2a'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(px, 0); x.quadraticCurveTo(px + (R() - 0.5) * 10, 30, px + (R() - 0.5) * 6, 40 + R() * 40); x.stroke(); }
    for (let i = 0; i < 6; i++) { ell(x, R() * 100, 70 + R() * 60, 1.2, 1.2); x.fillStyle = ['#ff5a8a', '#ffd23a', '#ff8a3a'][i % 3]; x.fill(); }
    if (o.perch) rockPerch(x, R, '#4a5a3a', '#d8ffb0');
  },
  forge(x, R, o) {
    skyGrad(x, '#0c0a0c', '#2a1a14', '#4a2a18');
    for (let i = 0; i < 5; i++) { const px = R() * 100, w = 8 + R() * 10, h = 40 + R() * 50; x.fillStyle = '#16121a'; x.fillRect(px, 110 - h, w, h); x.fillStyle = 'rgba(255,140,40,0.5)'; for (let k = 0; k < 4; k++) x.fillRect(px + 2, 110 - h + 6 + k * 9, w - 4, 1.2); smoke(x, px + w / 2, 110 - h - 6, 6 + R() * 4, '#3a3036', 0.7); }
    for (let i = 0; i < 3; i++) { const px = 10 + R() * 80; glow2(x, px, 98, 22, '#ff7a1a', 0.5); }
    x.strokeStyle = '#2a2228'; x.lineWidth = 1.4; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, 20 + i * 14); x.lineTo(100, 30 + i * 12); x.stroke(); }
    haze(x, 84, 112, '#ff8a3a', 0.25); groundTop(x, R, 114, '#2a2226', 1.2);
    x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(255,150,50,0.8)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 124); x.quadraticCurveTo(50, 118, 100, 128); x.stroke(); x.restore();
    emberDots(x, R, 26, '#ffc060');
    if (o.perch) rockPerch(x, R, '#3a3238', '#ffb060');
  },
  canyon(x, R, o) {
    skyGrad(x, '#5a8ad0', '#f0c890', '#ffe8c0');
    for (let k = 0; k < 3; k++) { const y0 = 70 + k * 14, c = ['#c88a5a', '#a86a42', '#8a5034'][k]; x.beginPath(); x.moveTo(-5, 140); x.lineTo(-5, y0 - 10); for (let px = 0; px <= 105; px += 8) x.lineTo(px, y0 - (R() < 0.3 ? 16 : 4) * R() - (px % 32 < 16 ? 8 : 0)); x.lineTo(105, 140); x.fillStyle = c; x.fill(); x.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 6; i++) x.fillRect(0, y0 + i * 4, 100, 0.6); haze(x, y0 - 14, y0 + 6, '#ffe0b0', 0.3); }
    groundTop(x, R, 116, '#7a4a30', 2.4);
    for (let i = 0; i < 10; i++) { const px = R() * 100, py = 118 + R() * 18, r = 1.5 + R() * 3; blob(x, px, py, r * 1.3, r, '#6a4a34', 0, { line: false }); }
    if (o.perch) rockPerch(x, R, '#8a5a3a', '#ffe0b0');
  },
  fogmarsh(x, R, o) {
    skyGrad(x, '#8a9a9a', '#b8c8c4', '#dce6e2');
    for (let i = 0; i < 6; i++) { const px = R() * 100, h = 30 + R() * 40; x.strokeStyle = hexA('#4a5a58', 0.5 + i * 0.05); x.lineWidth = 1.6 + R() * 1.6; x.beginPath(); x.moveTo(px, 112); x.quadraticCurveTo(px + (R() - 0.5) * 10, 112 - h * 0.6, px + (R() - 0.5) * 8, 112 - h); x.stroke(); }
    for (let k = 0; k < 6; k++) haze(x, 50 + k * 12, 90 + k * 10, '#f4fbf8', 0.5);
    const g = x.createLinearGradient(0, 112, 0, 140); g.addColorStop(0, '#7a8a86'); g.addColorStop(1, '#3a4a48'); x.fillStyle = g; x.fillRect(0, 112, 100, 28);
    for (let i = 0; i < 8; i++) { x.strokeStyle = 'rgba(255,255,255,0.4)'; x.lineWidth = 0.5; x.beginPath(); const py = 116 + R() * 20, px = R() * 80; x.moveTo(px, py); x.lineTo(px + 10 + R() * 10, py); x.stroke(); }
    if (o.perch) rockPerch(x, R, '#6a7876', '#ffffff');
  },
  cosmos(x, R, o) {
    skyGrad(x, '#02010a', '#0c0828', '#1a0a30');
    nebula(x, R, ['#7a3aff', '#ff3ab0', '#3ab0ff', '#ffd23a'], 9); stars(x, R, 220, 140, '#f0f0ff');
    const px = 20 + R() * 60; moonDisc(x, px, 34, 9, '#d8c8ff', true); x.save(); x.strokeStyle = 'rgba(220,200,255,0.6)'; x.lineWidth = 1.2; ell(x, px, 34, 16, 4, -0.3); x.stroke(); x.restore();
    for (let i = 0; i < 3; i++) { const sx = R() * 100, sy = R() * 60; x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createLinearGradient(sx, sy, sx - 20, sy - 10); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(160,140,255,0)'); x.strokeStyle = g; x.lineWidth = 1; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx - 20, sy - 10); x.stroke(); x.restore(); }
    groundTop(x, R, 118, '#1a1430', 2); for (let i = 0; i < 12; i++) glow2(x, R() * 100, 118 + R() * 20, 1.4, '#c8b0ff', 0.7);
    if (o.perch) rockPerch(x, R, '#2a2448', '#c8b0ff');
  },
  abyss(x, R, o) {
    skyGrad(x, '#01080e', '#021620', '#03101a');
    rays(x, 50, -40, 7, '#3af0d0', 0.05, 3);
    for (let i = 0; i < 40; i++) glow2(x, R() * 100, R() * 140, 0.8 + R() * 2.2, ['#3affd8', '#5ab0ff', '#c87aff'][i % 3], 0.7);
    for (let i = 0; i < 5; i++) { const px = R() * 100; x.strokeStyle = 'rgba(40,200,180,0.35)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(px, 140); x.quadraticCurveTo(px + (R() - 0.5) * 16, 112, px + (R() - 0.5) * 10, 92 + R() * 14); x.stroke(); glow2(x, px, 96, 6, '#3affd8', 0.5); }
    groundTop(x, R, 120, '#06141a', 1.6);
    if (o.perch) rockPerch(x, R, '#10262c', '#3affd8');
  },
  ashland(x, R, o) {
    skyGrad(x, '#2a2424', '#5a4c48', '#8a7a70');
    glow2(x, 30 + R() * 40, 40, 30, '#ffb070', 0.35);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) smoke(x, R() * 110 - 5, 20 + k * 20 + R() * 10, 10 + R() * 8, ['#4a4040', '#5a5050', '#6a6060'][k], 0.7);
    peaks(x, R, 104, 24, '#2a2424', null, 5); haze(x, 86, 112, '#9a8a80', 0.4);
    groundTop(x, R, 116, '#3a3434', 1.6);
    for (let i = 0; i < 50; i++) { x.fillStyle = 'rgba(220,210,200,0.45)'; x.fillRect(R() * 100, R() * 140, 0.6, 0.6); }
    emberDots(x, R, 10, '#ff8a3a', 90);
    if (o.perch) rockPerch(x, R, '#4a4242', '#ffb070');
  },
  reef(x, R, o) {
    skyGrad(x, '#3ad0e8', '#1a90c0', '#0a4a7a');
    rays(x, 40, -20, 9, '#e8ffff', 0.1, 3);
    for (let i = 0; i < 9; i++) { const px = R() * 100, base = 118 + R() * 10, col = ['#ff8a6a', '#ff6a9a', '#ffd06a', '#c86aff', '#6affc8'][i % 5]; for (let k = 0; k < 5; k++) { x.strokeStyle = col; x.lineWidth = 1.6 - k * 0.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, base); x.quadraticCurveTo(px + (k - 2) * 3, base - 8, px + (k - 2) * 4 + (R() - 0.5) * 3, base - 12 - R() * 8); x.stroke(); } }
    groundTop(x, R, 124, '#e8d0a0', 1);
    for (let i = 0; i < 20; i++) { ell(x, R() * 100, R() * 120, 0.6 + R() * 1.2, 0.6 + R() * 1.2); x.strokeStyle = 'rgba(230,255,255,0.6)'; x.lineWidth = 0.4; x.stroke(); }
    if (o.perch) rockPerch(x, R, '#c8a88a', '#ffffff');
  },
  aurora(x, R, o) {
    skyGrad(x, '#020818', '#0a1a38', '#14304a');
    stars(x, R, 120, 90);
    x.save(); x.globalCompositeOperation = 'lighter'; for (let k = 0; k < 5; k++) { const g = x.createLinearGradient(0, 10, 0, 80); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, hexA(['#5affb0', '#7ad8ff', '#c87aff', '#ff7ae0', '#ffe07a'][k], 0.3)); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-5, 60); for (let px = 0; px <= 105; px += 6) x.lineTo(px, 18 + k * 7 + Math.sin(px * 0.06 + k * 1.7) * 10); x.lineTo(105, 85); x.lineTo(-5, 85); x.fill(); } x.restore();
    peaks(x, R, 102, 26, '#0e1a2a', '#c8fff0', 4); haze(x, 90, 112, '#7affd0', 0.2);
    groundTop(x, R, 116, '#d8e8f0', 1.2);
    if (o.perch) rockPerch(x, R, '#5a6a7a', '#c8fff0');
  },
  clockwork(x, R, o) {
    skyGrad(x, '#1a1208', '#3a2a14', '#5a3e1a');
    const gear = (cx, cy, r, n, col) => { x.save(); x.translate(cx, cy); x.rotate(R()); x.fillStyle = col; x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? r : r * 1.15; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(0, 0, r * 0.35, 0, 7); x.fill(); x.restore(); };
    for (let i = 0; i < 8; i++) gear(R() * 100, R() * 100, 6 + R() * 14, 8 + Math.floor(R() * 6), hexA(['#6a4a20', '#8a6a30', '#5a3a18'][i % 3], 0.7));
    haze(x, 80, 110, '#ffd08a', 0.25); glow2(x, 50, 60, 40, '#ffd08a', 0.2);
    groundTop(x, R, 116, '#4a3418', 1);
    x.fillStyle = 'rgba(255,220,150,0.25)'; for (let i = 0; i < 10; i++) x.fillRect(i * 10, 116, 0.6, 24);
    if (o.perch) rockPerch(x, R, '#6a5030', '#ffd88a');
  },
  redmoon(x, R, o) {
    skyGrad(x, '#0a0206', '#2a0610', '#4a0e1a');
    const mx = 25 + R() * 50; glow2(x, mx, 36, 50, '#ff4a5a', 0.4); blob(x, mx, 36, 17, 17, '#d83a4a', 0, { line: false, hl: 0.3, dk: 0.4 });
    for (const [dx, dy, rr] of [[-5, -4, 3], [6, 5, 2.4], [2, -8, 1.6]]) { ell(x, mx + dx, 36 + dy, rr, rr); x.fillStyle = 'rgba(80,0,10,0.3)'; x.fill(); }
    stars(x, R, 60, 70);
    peaks(x, R, 102, 28, '#14040a', '#ff6a7a', 5); haze(x, 88, 112, '#8a1a2a', 0.35);
    groundTop(x, R, 116, '#1e0810', 1.8);
    for (let i = 0; i < 14; i++) glow2(x, R() * 100, 60 + R() * 70, 1.2 + R(), '#ff7a8a', 0.6);
    if (o.perch) rockPerch(x, R, '#2a0e18', '#ff7a8a');
  },
  meadow(x, R, o) {
    skyGrad(x, '#8ac8f0', '#f0d8e8', '#fff0f0');
    glow2(x, 70, 30, 30, '#fff6d0', 0.5);
    peaks(x, R, 98, 14, '#a8c890', null, 4); haze(x, 88, 104, '#fff0f4', 0.35);
    const g = x.createLinearGradient(0, 104, 0, 140); g.addColorStop(0, '#8ab86a'); g.addColorStop(1, '#4a7a3a'); x.fillStyle = g; x.fillRect(0, 104, 100, 36);
    for (let i = 0; i < 70; i++) { const px = R() * 100, py = 104 + R() * 36, r = 0.5 + (py - 104) / 36 * 1.2; x.fillStyle = ['#ff8ac0', '#fff0f4', '#ffd84a', '#c88aff', '#ff6a8a'][i % 5]; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; ell(x, px + Math.cos(a) * r * 0.6, py + Math.sin(a) * r * 0.6, r * 0.5, r * 0.35, a); x.fill(); } }
    for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(255,200,230,0.8)'; ell(x, R() * 100, R() * 100, 0.8, 0.5, R() * 3); x.fill(); }
    if (o.perch) rockPerch(x, R, '#8a9a7a', '#fff0f4');
  },
  obsidian(x, R, o) {
    skyGrad(x, '#0a0614', '#1e1030', '#2a1440');
    glow2(x, 50, 120, 60, '#8a3aff', 0.25);
    for (let i = 0; i < 9; i++) { const px = R() * 110 - 5, w = 6 + R() * 10, h = 30 + R() * 60; x.beginPath(); x.moveTo(px, 118); x.lineTo(px + w * 0.4, 118 - h); x.lineTo(px + w, 118 - h * 0.7); x.lineTo(px + w * 1.1, 118); x.closePath(); const g = x.createLinearGradient(px, 118 - h, px + w, 118); g.addColorStop(0, '#5a4a7a'); g.addColorStop(0.3, '#120c1a'); g.addColorStop(1, '#2a1a3a'); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(200,160,255,0.35)'; x.lineWidth = 0.4; x.beginPath(); x.moveTo(px + w * 0.4, 118 - h); x.lineTo(px + w * 0.55, 118); x.stroke(); }
    haze(x, 96, 116, '#6a3a9a', 0.3); groundTop(x, R, 118, '#120c1a', 1.4);
    for (let i = 0; i < 12; i++) glow2(x, R() * 100, 118 + R() * 20, 1, '#c08aff', 0.7);
    if (o.perch) rockPerch(x, R, '#1e1428', '#c08aff');
  },
  hive(x, R, o) {
    skyGrad(x, '#3a2008', '#8a5a14', '#d8961e');
    x.strokeStyle = 'rgba(255,220,120,0.35)'; x.lineWidth = 1.2;
    for (let row = 0; row < 12; row++) for (let col = 0; col < 8; col++) { const cx = col * 14 + (row % 2) * 7, cy = row * 12; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; x.lineTo(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7); } x.closePath(); x.fillStyle = `rgba(${200 + R() * 55},${130 + R() * 60},20,${0.15 + R() * 0.3})`; x.fill(); x.stroke(); }
    glow2(x, 50, 50, 40, '#ffd86a', 0.3); haze(x, 90, 118, '#ffb83a', 0.3);
    groundTop(x, R, 118, '#6a3a0a', 1.2);
    for (let i = 0; i < 10; i++) { const px = R() * 100, py = R() * 110; ell(x, px, py, 1.2, 0.8); x.fillStyle = '#2a1a08'; x.fill(); ell(x, px - 0.4, py - 0.9, 0.9, 0.5); x.fillStyle = 'rgba(255,255,255,0.6)'; x.fill(); }
    if (o.perch) rockPerch(x, R, '#8a5a1a', '#ffd86a');
  },
  fungal(x, R, o) {
    skyGrad(x, '#0a0618', '#1a0e2a', '#2a1a3a');
    for (let i = 0; i < 7; i++) { const px = R() * 100, h = 20 + R() * 50, cw = 8 + R() * 14, col = ['#a86ae8', '#5ad8c8', '#e86a9a', '#8ae86a'][i % 4]; x.fillStyle = '#d8c8b8'; x.fillRect(px - 1.2, 118 - h, 2.4, h); x.beginPath(); x.ellipse(px, 118 - h, cw / 2, cw / 4, 0, Math.PI, 0); x.fillStyle = col; x.fill(); glow2(x, px, 118 - h, cw * 0.9, col, 0.4); for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(255,255,255,0.6)'; ell(x, px - cw * 0.3 + k * cw * 0.2, 118 - h - cw * 0.12, 0.6, 0.4); x.fill(); } }
    for (let i = 0; i < 40; i++) glow2(x, R() * 100, R() * 120, 0.6 + R(), '#c8a0ff', 0.6);
    haze(x, 96, 118, '#5a3a8a', 0.35); groundTop(x, R, 118, '#1a1024', 1.2);
    if (o.perch) rockPerch(x, R, '#2a1e3a', '#c8a0ff');
  },
  arcane(x, R, o) {
    skyGrad(x, '#040a1e', '#0e1a3a', '#1a2a5a');
    stars(x, R, 60, 80);
    x.save(); x.translate(50, 62); x.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) { x.strokeStyle = `rgba(106,224,255,${0.5 - k * 0.12})`; x.lineWidth = 0.8; x.beginPath(); x.arc(0, 0, 20 + k * 10, 0, 7); x.stroke(); for (let i = 0; i < 12 + k * 4; i++) { const a = i / (12 + k * 4) * Math.PI * 2; x.save(); x.rotate(a); x.translate(20 + k * 10, 0); x.font = '4px serif'; x.fillStyle = 'rgba(240,216,144,0.7)'; x.fillText('ᚱᚢᚾᛖᛟ'[i % 5], -1.5, 1.5); x.restore(); } }
    x.restore();
    for (let i = 0; i < 6; i++) { const px = 8 + i * 17, h = 40 + R() * 30; x.fillStyle = '#0a1028'; x.fillRect(px - 3, 118 - h, 6, h); x.fillStyle = 'rgba(106,224,255,0.5)'; x.fillRect(px - 2, 118 - h + 4, 4, 1); }
    groundTop(x, R, 118, '#0a1028', 1);
    if (o.perch) rockPerch(x, R, '#1a2448', '#6ae0ff');
  },
  echo(x, R, o) {
    skyGrad(x, '#2a4a5a', '#7aa8b0', '#c8e0e0');
    for (let k = 0; k < 6; k++) { x.strokeStyle = `rgba(255,255,255,${0.35 - k * 0.05})`; x.lineWidth = 0.8; x.beginPath(); x.arc(50, 50, 10 + k * 9, 0, 7); x.stroke(); }
    for (let i = 0; i < 2; i++) { const side = i ? 1 : -1; x.beginPath(); x.moveTo(50 + side * 60, 140); x.lineTo(50 + side * 60, 20); for (let k = 0; k < 8; k++) x.lineTo(50 + side * (38 - R() * 8 - k), 20 + k * 14); x.lineTo(50 + side * 30, 140); x.fillStyle = '#3a5a6a'; x.fill(); }
    for (let i = 0; i < 8; i++) { const px = 20 + R() * 60, py = 10 + R() * 50; x.strokeStyle = 'rgba(232,255,248,0.7)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(px, py); x.lineTo(px, py + 6 + R() * 6); x.stroke(); ell(x, px, py + 10, 1, 1.4); x.fillStyle = 'rgba(232,255,248,0.6)'; x.fill(); }
    haze(x, 92, 116, '#e0f4f0', 0.35); groundTop(x, R, 118, '#4a6a70', 1.4);
    if (o.perch) rockPerch(x, R, '#5a7a80', '#e8fff8');
  },
  rift(x, R, o) {
    skyGrad(x, '#020104', '#0a0414', '#140a24');
    stars(x, R, 40, 120);
    x.save(); x.translate(55, 50); x.rotate(-0.5);
    for (let k = 0; k < 5; k++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 30 - k * 4); g.addColorStop(0, `rgba(255,255,255,${0.2 + k * 0.1})`); g.addColorStop(0.3, 'rgba(224,122,255,0.5)'); g.addColorStop(1, 'rgba(60,0,90,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -40 + k * 4); x.lineTo(4 - k, -10); x.lineTo(-3 + k * 0.5, 8); x.lineTo(2, 40 - k * 4); x.lineTo(-5 + k, 6); x.lineTo(3 - k * 0.5, -12); x.closePath(); x.fill(); }
    x.restore();
    for (let i = 0; i < 18; i++) { x.fillStyle = `rgba(${150 + R() * 100},${80 + R() * 80},255,0.6)`; const px = 30 + R() * 50, py = 10 + R() * 80; x.fillRect(px, py, 1 + R() * 3, 0.6 + R()); }
    groundTop(x, R, 118, '#0a0614', 1.6);
    for (let i = 0; i < 6; i++) { const px = R() * 100; ell(x, px, 112 - R() * 30, 2 + R() * 3, 1.5 + R() * 2); x.fillStyle = '#140a20'; x.fill(); }
    if (o.perch) rockPerch(x, R, '#1a0e2a', '#e07aff');
  },
  saltflat(x, R, o) {
    skyGrad(x, '#6ab0e0', '#c8e4f4', '#f4f8fc');
    glow2(x, 30, 26, 22, '#ffffff', 0.6);
    peaks(x, R, 100, 10, '#b8c8d8', null, 4); haze(x, 92, 104, '#ffffff', 0.5);
    const g = x.createLinearGradient(0, 104, 0, 140); g.addColorStop(0, '#e8f0f4'); g.addColorStop(1, '#c8d0d8'); x.fillStyle = g; x.fillRect(0, 104, 100, 36);
    x.strokeStyle = 'rgba(160,170,180,0.6)'; x.lineWidth = 0.4;
    for (let i = 0; i < 40; i++) { const cx = R() * 100, cy = 106 + R() * 34, r = 3 + (cy - 104) / 8; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.35); } x.closePath(); x.stroke(); }
    if (o.perch) rockPerch(x, R, '#d0d4d8', '#ffffff');
  },
  inkwash(x, R, o) {
    skyGrad(x, '#f0e8d8', '#e4dcc8', '#d8d0bc');
    for (let k = 0; k < 4; k++) { const y0 = 60 + k * 14; x.beginPath(); x.moveTo(-5, 140); x.lineTo(-5, y0); for (let px = 0; px <= 105; px += 5) x.lineTo(px, y0 - Math.abs(Math.sin(px * 0.05 + k * 2)) * (26 - k * 4) - R() * 3); x.lineTo(105, 140); x.fillStyle = `rgba(30,30,40,${0.18 + k * 0.14})`; x.fill(); haze(x, y0 - 8, y0 + 8, '#f0e8d8', 0.6); }
    x.save(); x.globalAlpha = 0.85; ell(x, 74, 30, 9, 9); x.fillStyle = '#c83a3a'; x.fill(); x.restore();
    for (let i = 0; i < 5; i++) { x.strokeStyle = 'rgba(20,20,30,0.6)'; x.lineWidth = 0.6; const px = R() * 100, py = 20 + R() * 30; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 2, py - 1.5, px + 4, py); x.moveTo(px + 4, py); x.quadraticCurveTo(px + 6, py - 1.5, px + 8, py); x.stroke(); }
    groundTop(x, R, 120, '#2a2a30', 1);
    if (o.perch) rockPerch(x, R, '#3a3a40', '#f0e8d8');
  },
  alpine(x, R, o) {
    skyGrad(x, '#3a7ac8', '#a8d0f0', '#e8f4fc');
    peaks(x, R, 70, 46, '#6a7a8a', '#ffffff', 3); peaks(x, R, 90, 30, '#4a5a6a', '#f0f8ff', 4); haze(x, 80, 100, '#ffffff', 0.35);
    for (let i = 0; i < 16; i++) { const px = R() * 100, py = 100 + R() * 16, h = 8 + R() * 10; x.beginPath(); x.moveTo(px, py - h); x.lineTo(px + h * 0.35, py); x.lineTo(px - h * 0.35, py); x.closePath(); x.fillStyle = ['#1a3a2a', '#24483a', '#16302a'][i % 3]; x.fill(); x.fillStyle = 'rgba(255,255,255,0.7)'; x.beginPath(); x.moveTo(px, py - h); x.lineTo(px + h * 0.12, py - h * 0.65); x.lineTo(px - h * 0.12, py - h * 0.65); x.fill(); }
    groundTop(x, R, 118, '#e8f0f4', 1.4);
    if (o.perch) rockPerch(x, R, '#7a8a9a', '#ffffff');
  },
  savanna(x, R, o) {
    skyGrad(x, '#e86a2a', '#ffb05a', '#ffe0a0');
    glow2(x, 40, 70, 34, '#fff0c0', 0.7); ell(x, 40, 70, 14, 14); x.fillStyle = '#fff4d0'; x.fill();
    const g = x.createLinearGradient(0, 100, 0, 140); g.addColorStop(0, '#c8903a'); g.addColorStop(1, '#8a5a2a'); x.fillStyle = g; x.fillRect(0, 100, 100, 40);
    for (let i = 0; i < 3; i++) { const px = 15 + i * 33 + R() * 10, py = 100 - R() * 4; x.fillStyle = '#2a1a10'; x.fillRect(px - 0.8, py - 14, 1.6, 14); ell(x, px, py - 15, 10, 2.6); x.fill(); ell(x, px + 4, py - 17, 6, 1.8); x.fill(); }
    for (let i = 0; i < 60; i++) { const px = R() * 100, py = 104 + R() * 36; x.strokeStyle = `rgba(${200 + R() * 55},${150 + R() * 50},60,0.7)`; x.lineWidth = 0.4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 2, py - 2 - R() * 3); x.stroke(); }
    if (o.perch) rockPerch(x, R, '#8a6a3a', '#fff0c0');
  },
  lantern(x, R, o) {
    skyGrad(x, '#0a0614', '#1e0e2a', '#3a1a2a');
    stars(x, R, 40, 60);
    for (let i = 0; i < 26; i++) { const px = R() * 100, py = 10 + R() * 90, s2 = 1.6 + R() * 2.6 * (py / 100); glow2(x, px, py, s2 * 3, '#ffb050', 0.45); ell(x, px, py, s2 * 0.7, s2); const g = x.createLinearGradient(px, py - s2, px, py + s2); g.addColorStop(0, '#ffe090'); g.addColorStop(1, '#ff7a2a'); x.fillStyle = g; x.fill(); }
    peaks(x, R, 106, 16, '#140a14', null, 5); haze(x, 100, 116, '#ff8a3a', 0.2);
    groundTop(x, R, 118, '#1a0e16', 1.2);
    if (o.perch) rockPerch(x, R, '#2a1a24', '#ffb050');
  },
  bamboo(x, R, o) {
    skyGrad(x, '#c8e8c0', '#e0f0d0', '#f0f8e8');
    for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) { const px = R() * 104 - 2, w = 2 + k * 1.2, col = ['#a8c890', '#6a9a5a', '#3a6a3a'][k]; x.fillStyle = col; x.fillRect(px, 0, w, 140); x.fillStyle = 'rgba(0,0,0,0.15)'; for (let y = 10 + R() * 10; y < 140; y += 16 + R() * 6) x.fillRect(px - 0.3, y, w + 0.6, 0.8); x.fillStyle = col; for (let l = 0; l < 3; l++) { const ly = R() * 120; x.save(); x.translate(px + w / 2, ly); x.rotate(R() < 0.5 ? -0.6 : 0.6); ell(x, 4, 0, 5, 1.1); x.fill(); x.restore(); } if (k === 0) haze(x, 0, 140, '#f0f8e8', 0.15); }
    haze(x, 96, 118, '#f0f8e8', 0.45); groundTop(x, R, 118, '#4a6a3a', 1);
    if (o.perch) rockPerch(x, R, '#7a8a6a', '#f0f8e8');
  },
  sanctum(x, R, o) {
    skyGrad(x, '#f8f0e0', '#f0e0c0', '#e0c8a0');
    rays(x, 50, -10, 9, '#ffffff', 0.18, 4);
    for (let i = 0; i < 5; i++) { const px = 6 + i * 22; const g = x.createLinearGradient(px - 3, 0, px + 3, 0); g.addColorStop(0, '#c8b898'); g.addColorStop(0.5, '#f8f0e0'); g.addColorStop(1, '#b8a888'); x.fillStyle = g; x.fillRect(px - 3, 20, 6, 98); x.fillRect(px - 4.5, 18, 9, 3); x.fillRect(px - 4.5, 114, 9, 4); }
    x.strokeStyle = 'rgba(242,192,70,0.6)'; x.lineWidth = 1; x.beginPath(); x.arc(50, 20, 14, Math.PI, 0); x.stroke();
    glow2(x, 50, 40, 40, '#fff4c8', 0.4);
    groundTop(x, R, 118, '#d8c8a8', 0.6);
    for (let i = 0; i < 20; i++) glow2(x, R() * 100, R() * 110, 0.8, '#ffffff', 0.7);
    if (o.perch) rockPerch(x, R, '#e0d0b0', '#ffffff');
  },
  magnetic(x, R, o) {
    skyGrad(x, '#14101a', '#2a1e2a', '#4a2e2a');
    x.strokeStyle = 'rgba(255,138,122,0.28)'; x.lineWidth = 0.6;
    for (let k = 0; k < 9; k++) { x.beginPath(); x.ellipse(50, 70, 10 + k * 7, 40 + k * 4, 0, 0, 7); x.stroke(); }
    x.strokeStyle = 'rgba(106,208,255,0.25)'; for (let k = 0; k < 7; k++) { x.beginPath(); x.ellipse(50, 70, 40 + k * 4, 10 + k * 6, 0, 0, 7); x.stroke(); }
    for (let i = 0; i < 7; i++) { const px = R() * 100, py = 20 + R() * 70; x.save(); x.translate(px, py); x.rotate(R() * 3); x.fillStyle = '#5a4a4a'; x.fillRect(-3, -1.5, 6, 3); x.fillStyle = '#ff7a6a'; x.fillRect(-3, -1.5, 3, 3); x.restore(); }
    peaks(x, R, 104, 20, '#2a1e20', '#ff8a7a', 4); groundTop(x, R, 118, '#2a2024', 1.4);
    if (o.perch) rockPerch(x, R, '#4a3a3a', '#ff8a7a');
  },
  apocalypse(x, R) {
    skyGrad(x, '#040208', '#1e0612', '#5a1408');
    for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) smoke(x, R() * 120 - 10, 8 + k * 14 + R() * 8, 9 + R() * 9, ['#120610', '#24081a', '#3a0e18'][k], 0.92);
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { const g = x.createRadialGradient(R() * 100, 20 + R() * 30, 0, 50, 30, 40); g.addColorStop(0, hexA(['#5a8aff', '#ff3a6a', '#ff8a2a'][i % 3], 0.18)); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 100, 80); }
    x.restore();
    for (let i = 0; i < 3; i++) boltBg(x, R, 8 + R() * 30 + i * 30, 6, 30 + R() * 20, '#8ab8ff');
    peaks(x, R, 100, 34, '#120608', '#ff5a1a', 5);
    haze(x, 84, 112, '#ff4a1a', 0.4);
    groundTop(x, R, 114, '#1a0a0a', 2.4);
    x.save(); x.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { x.strokeStyle = hexA(['#ffd23a', '#ff7a1a', '#ff3a10', '#ff9a2a'][k], 0.7); x.lineWidth = 1.1; x.beginPath(); let px = R() * 100, py = 118 + R() * 18; x.moveTo(px, py); for (let s = 0; s < 6; s++) { px += (R() - 0.5) * 12; py += (R() - 0.3) * 4; x.lineTo(px, py); } x.stroke(); } x.restore();
    emberDots(x, R, 40, '#ffb03a', 30);
  }
};
