/* ---------- printed detail for packs and boxes: foreground props in the window, set symbol, crest, fine print and a
   code strip on the front, a flavour line and tiny odds on the back, and full artwork on every box face. All text is
   invented for Dragon Packs. ---------- */
function clanKind(clan) {
  const bg = clan ? clan.bg : '';
  return /prism|crystal|glacier|obsidian|saltflat|aurora|alpine/.test(bg) ? 'crystal' : /forest|jungle|meadow|bamboo|fungal|swamp|fogmarsh|hive/.test(bg) ? 'flora' : /reef|ocean|abyss/.test(bg) ? 'coral' : /ruins|bones|sanctum|arcane|echo|clockwork|lantern/.test(bg) ? 'ruins' : 'rock';
}
/* props along the bottom of the window, in front of the dragon's feet */
function packForeground(x, W, wx0, wx1, wy1, clan, R, tier) {
  const kind = clanKind(clan), base = clan ? clan.dark : '#1a1030', hi = clan ? lt(clan.col, 0.25) : '#ffe08a';
  x.save();
  for (let i = 0; i < 7 + tier; i++) {
    const side = i % 2 ? 1 : -1, px = W / 2 + side * (W * 0.16 + R() * (wx1 - wx0) * 0.34), py = wy1 + W * 0.01, s = W * (0.03 + R() * 0.035);
    const g = x.createLinearGradient(px, py - s * 2, px, py); g.addColorStop(0, mix(base, hi, 0.5)); g.addColorStop(1, dk(base, 0.4));
    x.fillStyle = g; x.strokeStyle = hexA(hi, 0.5); x.lineWidth = W * 0.002;
    if (kind === 'crystal') { x.beginPath(); x.moveTo(px - s * 0.3, py); x.lineTo(px - s * 0.18, py - s * 1.6); x.lineTo(px, py - s * 2.1); x.lineTo(px + s * 0.2, py - s * 1.5); x.lineTo(px + s * 0.32, py); x.closePath(); x.fill(); x.stroke(); x.fillStyle = hexA('#ffffff', 0.35); x.beginPath(); x.moveTo(px - s * 0.12, py - s * 0.2); x.lineTo(px, py - s * 1.9); x.lineTo(px + s * 0.02, py - s * 0.2); x.fill(); }
    else if (kind === 'flora') { x.strokeStyle = mix(base, '#3a8a3a', 0.6); x.lineWidth = s * 0.12; x.lineCap = 'round'; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.32; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * s * 0.8, py + Math.sin(a) * s * 0.9, px + Math.cos(a) * s * 1.5, py + Math.sin(a) * s * 1.7); x.stroke(); } }
    else if (kind === 'coral') { x.strokeStyle = ['#ff7a8a', '#ffb05a', '#c87aff'][i % 3]; x.lineWidth = s * 0.16; x.lineCap = 'round'; const br = (bx, by, a, l, d) => { if (d <= 0) return; const ex = bx + Math.cos(a) * l, ey = by + Math.sin(a) * l; x.beginPath(); x.moveTo(bx, by); x.lineTo(ex, ey); x.stroke(); br(ex, ey, a - 0.5, l * 0.7, d - 1); br(ex, ey, a + 0.5, l * 0.7, d - 1); }; br(px, py, -Math.PI / 2, s * 0.8, 3); }
    else if (kind === 'ruins') { x.fillRect(px - s * 0.28, py - s * 1.8, s * 0.56, s * 1.8); x.fillRect(px - s * 0.42, py - s * 1.95, s * 0.84, s * 0.22); x.strokeRect(px - s * 0.28, py - s * 1.8, s * 0.56, s * 1.8); x.fillStyle = 'rgba(0,0,0,0.3)'; for (let k = 0; k < 3; k++) x.fillRect(px - s * 0.2 + k * s * 0.15, py - s * 1.6, s * 0.05, s * 1.5); }
    else { x.beginPath(); x.moveTo(px - s, py); x.quadraticCurveTo(px - s * 0.9, py - s * 0.9, px - s * 0.1, py - s * 1.1); x.quadraticCurveTo(px + s * 0.8, py - s * 0.8, px + s, py); x.closePath(); x.fill(); x.stroke(); }
  }
  x.restore();
}
/* the label strip above the lower crimp: the set symbol, what is inside in bold outlined lettering, and the clan crest,
   on a near-black plate so it reads even on a thumbnail */
function packPrint(x, W, H, P, tier, clan, metal, cr) {
  const y0 = H * 0.862, y1 = H - cr, sy = (y0 + y1) / 2;
  x.save();
  x.fillStyle = 'rgba(4,2,10,0.92)'; x.fillRect(0, y0, W, y1 - y0);
  const sx = W * 0.075, sr = W * 0.024;
  x.beginPath(); x.moveTo(sx, sy - sr); x.lineTo(sx + sr, sy); x.lineTo(sx, sy + sr); x.lineTo(sx - sr, sy); x.closePath(); x.fillStyle = metalGrad(x, sx - sr, sy - sr, sx + sr, sy + sr, metal, tier >= 4); x.fill();
  x.fillStyle = '#140c20'; x.font = `900 ${W * 0.018}px ${FONT_U}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('S1', sx, sy + W * 0.001);
  medallion(x, W * 0.925, sy, W * 0.024, clan, metal, tier);
  /* two lines between the set symbol and the crest, so neither has to shrink past reading size on a store thumbnail */
  const ph = y1 - y0, lines = [['5 DRAGON CARDS', ph * 0.44, '#fff6de', sy - ph * 0.2], [packPromise(P), ph * 0.3, '#ffd98a', sy + ph * 0.24]];
  x.textBaseline = 'middle'; x.lineJoin = 'round';
  for (const [t, sz, col, ty] of lines) {
    const fs = fitFont(x, t, W * 0.7, sz, 900, FONT_U);
    x.lineWidth = Math.max(1.6, fs * 0.22); x.strokeStyle = 'rgba(6,3,12,0.95)'; x.shadowColor = 'rgba(0,0,0,0.8)'; x.shadowBlur = fs * 0.2; x.shadowOffsetY = fs * 0.08;
    x.strokeText(t, W / 2, ty); x.shadowColor = 'transparent'; x.fillStyle = col; x.fillText(t, W / 2, ty);
  }
  /* a holographic stripe down each edge */
  for (const ex of [0, W - W * 0.014]) { const g = x.createLinearGradient(0, 0, 0, H); ['#ff6ad8', '#ffe36a', '#6affc8', '#6ad8ff', '#b88aff', '#ff6ad8'].forEach((c, i) => g.addColorStop(i / 5, hexA(c, 0.55))); x.globalCompositeOperation = 'screen'; x.fillStyle = g; x.fillRect(ex, cr, W * 0.014, H - cr * 2); }
  x.restore();
}
const FLAVOUR = ['Where the {el} runs deepest, the {name} keep watch.', 'Every {name} egg hums with {el}.', 'Old maps mark {name} land with a single word: beware.', 'The {name} remember every name ever spoken to them.', 'Follow the {el} and the {name} will find you first.', 'No two {name} scales catch the light the same way.'];
function packBackPrint(x, W, H, P, tier, clan, metal, R) {
  x.save(); x.textAlign = 'center';
  const name = clan ? clan.name : 'dragon', elw = clan ? clan.el.toLowerCase() : 'wonder';
  const line = clan ? FLAVOUR[hashStr(name) % FLAVOUR.length].replace('{el}', elw).replace(/\{name\}/g, name) : 'Every dragon egg hums with wonder.';
  x.font = `italic 700 11px ${FONT_U}`; x.fillStyle = clan ? lt(clan.col, 0.35) : '#fff0b0';
  const words = line.split(' '); let l1 = '', l2 = ''; for (const w of words) { if ((l1 + ' ' + w).length < 30 && !l2) l1 = (l1 ? l1 + ' ' : '') + w; else l2 = (l2 ? l2 + ' ' : '') + w; }
  x.fillText('“' + l1, W / 2, H * 0.66); x.fillText(l2 + '”', W / 2, H * 0.66 + 14);
  const o = P.odds || [], tot = o.reduce((a, b) => a + b, 0) || 1;
  x.font = `600 7.5px ${FONT_U}`; x.fillStyle = 'rgba(255,255,255,0.7)';
  x.fillText('Per card: ' + o.map((v, i) => `${RAR[i].id} ${(v / tot * 100).toFixed(v / tot < 0.01 ? 2 : 1)}%`).join(' · '), W / 2, H * 0.76, W * 0.9);
  x.fillText(`Primeval 1 in ${fmt(primeOdds(P))} · Cataclysm 1 in ${fmt(P.ult || 0)} · God Pack 1 in ${fmt(godOdds(P))}`, W / 2, H * 0.76 + 10, W * 0.9);
  const code = `SV1-${(hashStr(P.id + name) % 90000 + 10000)}`;
  x.fillStyle = 'rgba(255,255,255,0.9)'; x.fillRect(W / 2 - 50, H * 0.8, 100, 26);
  for (let i = 0; i < 30; i++) { x.fillStyle = '#16101e'; x.fillRect(W / 2 - 46 + i * 3.1, H * 0.805, hashStr(code + i) % 2 ? 1.2 : 2.2, 17); }
  x.font = `700 7px ${FONT_U}`; x.fillStyle = '#16101e'; x.fillText(code, W / 2, H * 0.8 + 24);
  x.restore();
}
/* box faces: a dragon on each side, the contents on the back, a tear strip and seal on the front, bands and rivets on a
   titan chest */
function boxFaceDetail(x, W, P, tier, clan, metal, base, n, face, R) {
  x.save();
  if (tier === 5) {
    x.fillStyle = metalGrad(x, 0, 0, W, W, '#c88a30', true);
    for (const by of [W * 0.3, W * 0.7]) { x.fillRect(0, by - W * 0.02, W, W * 0.04); for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(W * (0.06 + i * 0.11), by, W * 0.008, 0, 7); x.fillStyle = '#fff0c0'; x.fill(); x.fillStyle = metalGrad(x, 0, 0, W, W, '#c88a30', true); } }
  }
  if (face === 'side') {
    x.globalAlpha = 0.55; skyDragon(x, W * 0.5, W * 0.46, W * 0.03, R() < 0.5 ? 1 : -1, clan ? lt(clan.col, 0.2) : lt(metal, 0.1)); x.globalAlpha = 1;
    metalText(x, clan ? clan.name.toUpperCase() : 'ALL CLANS', W / 2, W * 0.82, W * 0.09, W * 0.78, metal);
    metalText(x, P.name.toUpperCase(), W / 2, W * 0.18, W * 0.07, W * 0.78, metal);
  } else if (face === 'back') {
    metalText(x, 'CONTENTS', W / 2, W * 0.16, W * 0.09, W * 0.7, metal);
    const pk = packCached(P.id, clan ? clan.id : 'mixed'), cols = n >= 10 ? 5 : 5, rows = n >= 10 ? 2 : 1, pw = W * 0.13, ph = pw * pk.height / pk.width;
    for (let i = 0; i < n; i++) { const c = i % cols, r = Math.floor(i / cols); x.drawImage(pk, W / 2 + (c - (cols - 1) / 2) * pw * 1.12 - pw / 2, W * 0.24 + r * ph * 1.06, pw, ph); }
    x.fillStyle = 'rgba(255,255,255,0.85)'; x.textAlign = 'center'; x.font = `800 ${W * 0.034}px ${FONT_U}`;
    const yb = W * 0.3 + rows * ph * 1.06;
    x.fillText(`${n} × ${P.name} · 5 dragon cards each`, W / 2, yb);
    x.fillText(n >= 10 ? '+ Bonus Pack with a sure Epic + coin bag' : '+ Bonus Pack with a sure Rare or Epic', W / 2, yb + W * 0.05);
    x.font = `600 ${W * 0.022}px ${FONT_U}`; x.fillStyle = 'rgba(255,255,255,0.6)'; x.fillText('DRAGON PACKS COLLECTOR SERIES ONE · OPEN WITH CARE · DRAGONS MAY BE WARM', W / 2, W * 0.9, W * 0.85);
  } else if (face === 'front') {
    const ty = W * 0.035; x.fillStyle = hexA(lt(metal, 0.4), 0.85); x.fillRect(0, ty, W, W * 0.03);
    x.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < W; i += W / 40) x.fillRect(i, ty + W * 0.012, W / 120, W * 0.006);
    x.fillStyle = 'rgba(30,20,10,0.75)'; x.font = `900 ${W * 0.02}px ${FONT_U}`; x.textAlign = 'left'; x.fillText('PULL TO OPEN ▸', W * 0.04, ty + W * 0.024);
    const sx = W * 0.86, sy = W * 0.1; x.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr = i % 2 ? W * 0.05 : W * 0.058; x.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } x.closePath(); x.fillStyle = tier === 5 ? '#a8201e' : '#c83a4a'; x.fill();
    x.fillStyle = '#fff4e0'; x.font = `900 ${W * 0.018}px ${FONT_U}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SEALED', sx, sy);
  }
  x.restore();
}
function boxBadge(x, W, n, metal, tier) {
  const cx = W * 0.15, cy = W * 0.86, r = W * (n >= 10 ? 0.1 : 0.085);
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = n >= 10 ? '#c8202a' : '#2a6ac8'; x.fill(); x.lineWidth = W * 0.01; x.strokeStyle = metalGrad(x, cx - r, cy - r, cx + r, cy + r, metal, true); x.stroke();
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${r * 0.8}px ${FONT_U}`; x.fillText(String(n), cx, cy - r * 0.18); x.font = `900 ${r * 0.3}px ${FONT_U}`; x.fillText('PACKS', cx, cy + r * 0.45);
  x.restore();
}
/* the three top tiers get a finish of their own: black glass with gold veins, faceted crystal, and a field of stars */
function tierDecor(x, W, H, tier, R) {
  if (tier < 6) return;
  x.save();
  if (tier === 6) {
    x.globalCompositeOperation = 'source-over'; x.strokeStyle = 'rgba(242,192,70,0.75)'; x.lineCap = 'round';
    for (let i = 0; i < 14; i++) { let px = R() * W, py = R() * H; x.lineWidth = W * (0.002 + R() * 0.004); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (R() - 0.5) * W * 0.12; py += R() * H * 0.06; x.lineTo(px, py); } x.stroke(); }
    x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) glow2(x, R() * W, R() * H, W * 0.02, '#ffd36a', 0.35);
  } else if (tier === 7) {
    x.globalCompositeOperation = 'screen';
    for (let i = 0; i < 22; i++) { const cx = R() * W, cy = R() * H, s = W * (0.04 + R() * 0.08), a = R() * 6; x.beginPath(); for (let k = 0; k < 3; k++) x.lineTo(cx + Math.cos(a + k * 2.1) * s, cy + Math.sin(a + k * 2.1) * s); x.closePath(); const g = x.createLinearGradient(cx - s, cy - s, cx + s, cy + s); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(0.5, 'rgba(160,220,255,0.06)'); g.addColorStop(1, 'rgba(255,200,255,0.18)'); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(255,255,255,0.3)'; x.lineWidth = W * 0.002; x.stroke(); }
  } else {
    x.globalCompositeOperation = 'lighter';
    const g = x.createRadialGradient(W * 0.3, H * 0.35, 0, W * 0.3, H * 0.35, W * 0.8); g.addColorStop(0, 'rgba(200,120,255,0.25)'); g.addColorStop(0.5, 'rgba(80,120,255,0.1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 120; i++) { const s = R() < 0.9 ? W * 0.002 : W * 0.005; x.fillStyle = `rgba(255,255,255,${0.4 + R() * 0.6})`; x.beginPath(); x.arc(R() * W, R() * H, s, 0, 7); x.fill(); }
    for (let i = 0; i < 6; i++) glow2(x, R() * W, R() * H, W * 0.03, ['#c87aff', '#7ab8ff', '#ff9ae8'][i % 3], 0.5);
  }
  x.restore();
}
/* a gold "BONUS PACK" ribbon across the front of a box's Bonus Pack, so it reads as a gift */
let BONUS_TEX = null;
function bonusSticker(g) {
  if (!BONUS_TEX) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#fff4c0'); gr.addColorStop(0.5, '#f2c046'); gr.addColorStop(1, '#a8701a');
    x.fillStyle = gr; x.beginPath(); x.moveTo(20, 10); x.lineTo(492, 10); x.lineTo(470, 64); x.lineTo(492, 118); x.lineTo(20, 118); x.lineTo(42, 64); x.closePath(); x.fill();
    x.strokeStyle = '#5a3a08'; x.lineWidth = 6; x.stroke();
    x.fillStyle = '#3a2004'; x.font = `900 62px ${FONT_D}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BONUS PACK', 256, 68);
    BONUS_TEX = new THREE.CanvasTexture(cv); BONUS_TEX.encoding = THREE.sRGBEncoding;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.9, PW * 0.225), new THREE.MeshBasicMaterial({ map: BONUS_TEX, transparent: true, toneMapped: false }));
  m.position.set(0, PH * 0.2, 0.09); m.rotation.z = 0.12; g.add(m);
  return m;
}
