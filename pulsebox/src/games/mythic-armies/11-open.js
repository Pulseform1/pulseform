/* ---------- opening: 3D foil packs and boxes, tearing, themed particles, then card reveals with escalating effects ---------- */

const PW = 2.2, PH = 3.5, CRIMP = 0.085, TEAR = 0.862;
const OPEN = { scene: null, leave: null };
const TWEENS = [];
function tween(dur, fn, ease) {
  return new Promise(res => TWEENS.push({ t: 0, dur, fn, ease: ease || (k => k), res }));
}
function runTweens(dt) {
  for (let i = TWEENS.length - 1; i >= 0; i--) {
    const w = TWEENS[i];
    w.t += dt;
    const k = Math.min(1, w.t / w.dur);
    w.fn(w.ease(k));
    if (k >= 1) { TWEENS.splice(i, 1); w.res(); }
  }
}
function flash(op, ms, col) {
  const f = $('#flash');
  f.style.background = col || '#fff';
  f.style.transition = 'none'; f.style.opacity = op;
  void f.offsetWidth;
  f.style.transition = `opacity ${ms}ms ease-out`; f.style.opacity = 0;
}

/* ---------- printed pack artwork (the 3D pack, store and inventory images and box labels all use it) ----------
   The tier sets the finish: matte paper, then foil, holo, ornate double trim with gems, gold with a crown, and a black
   and crimson titan pack with glowing trim. The clan sets the world and the dragon in the window; better tiers show a
   bigger, rarer dragon from that clan. */
const TIER_STYLE = [
  { base: ['#eef1f6', '#c4cad4', '#8c96a6'], trim: '#a8b0bc', ink: '#26303e', foil: 0, win: 'rect', gems: 0, glow: null, metal: 0.08, rough: 0.9 },
  { base: ['#e0faec', '#6ad8a0', '#1e6a46'], trim: '#d8fff0', ink: '#06301e', foil: 1, win: 'round', gems: 0, glow: null, metal: 0.45, rough: 0.5 },
  { base: ['#dcefff', '#4a9af0', '#0e2a72'], trim: '#eaf6ff', ink: '#06183a', foil: 2, win: 'arch', gems: 0, glow: '#9ad4ff', metal: 0.62, rough: 0.38 },
  { base: ['#f2deff', '#9a5ae8', '#2a0a5e'], trim: '#f6e0ff', ink: '#1a0636', foil: 3, win: 'arch', gems: 2, glow: '#d8a8ff', metal: 0.78, rough: 0.3 },
  { base: ['#fff3c4', '#e0aa34', '#6a3a06'], trim: '#fff4cc', ink: '#2a1600', foil: 4, win: 'crown', gems: 4, glow: '#ffe08a', metal: 0.96, rough: 0.18 },
  { base: ['#3a0a12', '#8a1418', '#0c0204'], trim: '#ffcf7a', ink: '#ffe8c0', foil: 5, win: 'titan', gems: 6, glow: '#ff8a3a', metal: 0.9, rough: 0.22 },
  { base: ['#2a2430', '#0c0a10', '#000000'], trim: '#f2c046', ink: '#fff0c0', foil: 5, win: 'crown', gems: 6, glow: '#f2c046', metal: 0.97, rough: 0.12 },
  { base: ['#f4fcff', '#8ad0ff', '#2a3a9a'], trim: '#ffffff', ink: '#0a1a3a', foil: 5, win: 'crown', gems: 8, glow: '#c8f4ff', metal: 0.92, rough: 0.1 },
  { base: ['#3a1068', '#14042a', '#02010a'], trim: '#e8c8ff', ink: '#f4e8ff', foil: 5, win: 'titan', gems: 8, glow: '#c87aff', metal: 0.88, rough: 0.16 }
];
const MIXED_CLANS = ['sky', 'tide', 'ember', 'prism', 'dawn', 'storm', 'moon', 'frost', 'storm'].map(id => CAT[id] ? id : 'ember');
function themeStyle(theme) { if (!theme || theme === 'mixed' || !CAT[theme]) return ['#ffd36b', '#3a1a6a', '#0c0620']; const c = CAT[theme]; return [c.col, mix(c.col, c.dark, 0.55), c.dark]; }
function showcaseCard(tier, theme) {
  const clan = theme && theme !== 'mixed' ? theme : MIXED_CLANS[tier] || 'ember', hr = tier >= 6 ? HI_TIERS[Math.min(2, tier - 6)] : -1;
  /* the three top packs show off a high-tier dragon: the clan's own when it has one, otherwise the tier's first */
  if (hr >= 0) { const own = BY_R[hr].filter(c => c.cat === clan); if (own.length) return own[0]; if (!theme || theme === 'mixed') return BY_R[hr][0]; }
  const r = Math.min(5, tier);
  const list = CARDS.filter(c => c.cat === clan && c.r === r), ok = list.filter(c => c.plan !== 'whelp' || r === 0);
  /* all-clan packs borrow a different dragon from the clan than that clan's own pack shows */
  return (theme && theme !== 'mixed' ? ok[0] : ok[1] || ok[0]) || list[0];
}
const SHOW_ART = {};
function showArt(c) { return SHOW_ART[c.id] || (SHOW_ART[c.id] = paintArt(c, 300)); }
function gem(x, cx, cy, r, col) {
  x.save(); glow2(x, cx, cy, r * 2.6, col, 0.45);
  x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath();
  const g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, lt(col, 0.3)); g.addColorStop(1, dk(col, 0.45));
  x.fillStyle = g; x.fill(); x.lineWidth = r * 0.18; x.strokeStyle = '#3a2408'; x.stroke(); x.restore();
}
/* metal: a gradient with bands of light, as if catching a studio light */
function metalGrad(x, x0, y0, x1, y1, col, hot) {
  const g = x.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, lt(col, 0.55)); g.addColorStop(0.18, col); g.addColorStop(0.32, lt(col, hot ? 0.85 : 0.6)); g.addColorStop(0.46, dk(col, 0.35)); g.addColorStop(0.62, col); g.addColorStop(0.78, lt(col, 0.5)); g.addColorStop(1, dk(col, 0.45));
  return g;
}
/* small dragons flying far off in the sky */
function skyDragon(x, cx, cy, s, flip, col) {
  x.save(); x.translate(cx, cy); x.scale(s * flip, s); x.fillStyle = col;
  x.beginPath(); x.moveTo(-10, 0); x.quadraticCurveTo(-4, -2, 0, -1); x.lineTo(6, -2); x.lineTo(9, -3.4); x.lineTo(8, -1); x.lineTo(3, 1); x.quadraticCurveTo(-4, 2.4, -10, 0); x.fill();
  x.beginPath(); x.moveTo(-1, -1); x.quadraticCurveTo(-3, -9, -8, -13); x.quadraticCurveTo(-4, -8, -9, -7); x.quadraticCurveTo(-5, -5, -8, -3); x.lineTo(2, -1); x.fill();
  x.beginPath(); x.moveTo(-10, 0); x.quadraticCurveTo(-16, 1, -19, 4); x.lineTo(-17.5, 1.5); x.quadraticCurveTo(-14, -1, -10, -1); x.fill();
  x.restore();
}
/* the clan's element drifting across the whole cover */
function elementFX(x, W, H, clan, R, n) {
  const id = clan ? clan.id : 'mixed', col = clan ? clan.glow : '#fff2b0';
  x.save(); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const px = R() * W, py = H * (0.1 + R() * 0.82), s = W * (0.006 + R() * 0.014), a = 0.4 + R() * 0.6;
    if (id === 'ember' || id === 'dawn' || id === 'hoard' || id === 'dune') { glow2(x, px, py, s * 2.6, id === 'dune' ? '#ffd89a' : id === 'hoard' ? '#ffe070' : '#ffa03a', a); if (id === 'hoard' && i % 3 === 0) { x.globalCompositeOperation = 'source-over'; ell(x, px, py, s * 1.3, s * 0.7); x.fillStyle = '#f2c040'; x.fill(); x.globalCompositeOperation = 'lighter'; } }
    else if (id === 'frost' || id === 'moon') { x.strokeStyle = hexA('#ffffff', a); x.lineWidth = s * 0.25; for (let k = 0; k < 3; k++) { const an = k * Math.PI / 3 + R(); x.beginPath(); x.moveTo(px - Math.cos(an) * s, py - Math.sin(an) * s); x.lineTo(px + Math.cos(an) * s, py + Math.sin(an) * s); x.stroke(); } glow2(x, px, py, s * 1.6, '#cfefff', a * 0.5); }
    else if (id === 'storm') { if (i % 9 === 0) { let bx = px, by = H * (0.12 + R() * 0.3); x.strokeStyle = hexA('#dfefff', 0.9); x.lineWidth = W * 0.005; x.beginPath(); x.moveTo(bx, by); for (let k = 0; k < 6; k++) { bx += (R() - 0.5) * W * 0.06; by += H * 0.03; x.lineTo(bx, by); } x.stroke(); glow2(x, bx, by - H * 0.08, W * 0.12, '#9ad4ff', 0.35); } else glow2(x, px, py, s * 1.4, '#bfe0ff', a * 0.7); }
    else if (id === 'thorn' || id === 'vine') { x.globalCompositeOperation = 'source-over'; x.save(); x.translate(px, py); x.rotate(R() * 6); ell(x, 0, 0, s * 1.6, s * 0.7); x.fillStyle = hexA(['#7ad84a', '#4aa83a', '#d8ff6a', '#2a8a5a'][i % 4], 0.85); x.fill(); x.restore(); x.globalCompositeOperation = 'lighter'; }
    else if (id === 'tide' || id === 'bog') { x.strokeStyle = hexA(id === 'bog' ? '#c8ff6a' : '#bff6ff', a); x.lineWidth = s * 0.22; x.beginPath(); x.arc(px, py, s * 1.2, 0, Math.PI * 2); x.stroke(); glow2(x, px - s * 0.4, py - s * 0.4, s * 0.6, '#ffffff', 0.6); }
    else if (id === 'dusk' || id === 'grave') glow2(x, px, py, s * 3.6, id === 'grave' ? '#7affc8' : '#b06aff', a * 0.55);
    else if (id === 'prism') { const c2 = ['#ff7ae8', '#7ae8ff', '#ffffff', '#c8a8ff'][i % 4]; x.fillStyle = hexA(c2, a); x.beginPath(); x.moveTo(px, py - s * 1.6); x.lineTo(px + s * 0.6, py); x.lineTo(px, py + s * 1.6); x.lineTo(px - s * 0.6, py); x.fill(); }
    else if (id === 'sky') { x.strokeStyle = hexA('#ffffff', a * 0.7); x.lineWidth = s * 0.25; x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + s * 4, py - s, px + s * 7, py + s, px + s * 10, py - s * 0.5); x.stroke(); }
    else glow2(x, px, py, s * 2.2, ['#ff7ae8', '#ffe06a', '#7ae8ff', '#a8ff8a'][i % 4], a);
  }
  x.restore();
}
/* the tier's border: from a plain silver line to gold filigree and an obsidian titan frame with glowing cracks */
function tierFrame(x, W, H, tier, T, R) {
  const cr = H * CRIMP, m = W * 0.035, y0 = cr + H * 0.008, y1 = H - cr - H * 0.008, fw = W * (0.016 + tier * 0.004);
  const metal = tier === 8 ? '#c8a0ff' : tier === 7 ? '#d8f4ff' : tier === 6 ? '#f2c046' : tier === 5 ? '#2a1a20' : tier === 4 ? '#e8b440' : tier === 3 ? '#c8a8f0' : tier === 2 ? '#a8d0f8' : tier === 1 ? '#a8e8c8' : '#c4ccd8';
  x.save();
  x.lineJoin = 'round';
  rrp(x, m, y0, W - m * 2, y1 - y0, W * 0.04); x.lineWidth = fw; x.strokeStyle = metalGrad(x, 0, y0, W, y1, metal, tier >= 4); x.stroke();
  if (tier >= 1) { rrp(x, m + fw * 1.1, y0 + fw * 1.1, W - (m + fw * 1.1) * 2, y1 - y0 - fw * 2.2, W * 0.03); x.lineWidth = fw * 0.3; x.strokeStyle = hexA(lt(metal, 0.5), 0.85); x.stroke(); }
  if (tier === 5) { x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(255,120,40,0.85)'; x.lineWidth = W * 0.004; for (let i = 0; i < 16; i++) { const side = i % 4, t = R(); let px = side === 0 ? m + t * (W - 2 * m) : side === 1 ? W - m : side === 2 ? m + t * (W - 2 * m) : m, py = side === 0 ? y0 : side === 2 ? y1 : y0 + t * (y1 - y0); x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 3; k++) { px += (R() - 0.5) * W * 0.03; py += (R() - 0.5) * W * 0.03; x.lineTo(px, py); } x.stroke(); } x.globalCompositeOperation = 'source-over'; }
  /* corner ornaments */
  const corners = [[m, y0, 1, 1], [W - m, y0, -1, 1], [m, y1, 1, -1], [W - m, y1, -1, -1]], cs = W * (0.05 + tier * 0.012);
  for (const [cx, cy, sx, sy] of corners) {
    x.save(); x.translate(cx, cy); x.scale(sx, sy);
    x.fillStyle = metalGrad(x, 0, 0, cs, cs, metal, tier >= 4); x.strokeStyle = tier === 5 ? '#ff8a3a' : dk(metal, 0.6); x.lineWidth = W * 0.003;
    if (tier === 0) { x.beginPath(); x.arc(cs * 0.3, cs * 0.3, cs * 0.16, 0, 7); x.fill(); x.stroke(); }
    else if (tier === 1) { for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(cs * (0.25 + k * 0.22), cs * 0.25, cs * 0.14, 0, Math.PI); x.fill(); x.stroke(); } }
    else if (tier === 2) { x.beginPath(); x.moveTo(0, 0); x.lineTo(cs, 0); x.lineTo(cs * 0.35, cs * 0.22); x.lineTo(cs * 0.22, cs * 0.35); x.lineTo(0, cs); x.closePath(); x.fill(); x.stroke(); }
    else if (tier === 3) { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(cs * 1.1, cs * 0.1, cs * 0.9, cs * 0.5); x.quadraticCurveTo(cs * 0.6, cs * 0.25, cs * 0.3, cs * 0.3); x.quadraticCurveTo(cs * 0.25, cs * 0.6, cs * 0.5, cs * 0.9); x.quadraticCurveTo(cs * 0.1, cs * 1.1, 0, 0); x.fill(); x.stroke(); }
    else { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(cs * 1.3, 0, cs * 0.9, cs * 0.6, cs * 0.55, cs * 0.35); x.bezierCurveTo(cs * 0.4, cs * 0.25, cs * 0.3, cs * 0.45, cs * 0.45, cs * 0.55); x.bezierCurveTo(cs * 0.6, cs * 0.9, 0, cs * 1.3, 0, 0); x.fill(); x.stroke(); if (tier === 5) { x.beginPath(); x.moveTo(cs * 0.1, cs * 0.1); x.lineTo(cs * 0.8, cs * -0.25); x.lineTo(cs * 0.35, cs * 0.3); x.fill(); x.stroke(); } }
    x.restore();
    if (T.gems && tier >= 3) gem(x, cx + sx * cs * 0.32, cy + sy * cs * 0.32, W * (0.016 + tier * 0.002), tier === 5 ? '#ff4a2a' : T.glow || '#ff6ad8');
  }
  /* side studs catching the light */
  if (tier >= 2) for (let i = 1; i < 6; i++) for (const sx of [m, W - m]) { const py = y0 + (y1 - y0) * i / 6; glow2(x, sx, py, W * 0.02, tier === 5 ? '#ff8a3a' : '#ffffff', 0.5); x.beginPath(); x.arc(sx, py, W * 0.008, 0, 7); x.fillStyle = lt(metal, 0.6); x.fill(); }
  x.restore();
}
/* a metal-lettered logo with a band of light running through it */
function metalText(x, text, cx, y, size, maxW, col, fam) {
  fitFont(x, text, maxW, size, 900, fam || FONT_D);
  const m = x.measureText(text), w = m.width, sz = parseFloat(x.font.split('px')[0].split(' ').pop());
  x.save(); x.textAlign = 'center';
  x.lineWidth = Math.max(2, sz * 0.18); x.lineJoin = 'round'; x.strokeStyle = 'rgba(8,4,14,0.96)';
  /* a drop shadow under the outline lifts the letters off whatever is behind them */
  x.shadowColor = 'rgba(0,0,0,0.75)'; x.shadowBlur = sz * 0.12; x.shadowOffsetY = sz * 0.06;
  const g = x.createLinearGradient(0, y - sz * 0.85, 0, y + sz * 0.1); g.addColorStop(0, lt(col, 0.75)); g.addColorStop(0.45, lt(col, 0.2)); g.addColorStop(0.5, dk(col, 0.35)); g.addColorStop(0.75, col); g.addColorStop(1, lt(col, 0.45));
  const b = x.createLinearGradient(cx - w / 2, y - sz, cx + w / 2, y); b.addColorStop(0.3, 'rgba(255,255,255,0)'); b.addColorStop(0.42, 'rgba(255,255,255,0.85)'); b.addColorStop(0.5, 'rgba(255,255,255,0)');
  /* the logo's R is the dragon; any other text is drawn plain */
  if (!logoLine(x, text, cx, y, Math.max(2, sz * 0.18), (t, px) => x.strokeText(t, px, y), (t, px) => { x.shadowColor = 'transparent'; x.fillStyle = g; x.fillText(t, px, y); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = b; x.fillText(t, px, y); x.restore(); }, true)) {
    x.strokeText(text, cx, y);
    x.shadowColor = 'transparent'; x.fillStyle = g; x.fillText(text, cx, y);
    x.globalCompositeOperation = 'lighter'; x.fillStyle = b; x.fillText(text, cx, y);
  }
  x.restore();
  return sz;
}
/* the tier name on a folded ribbon */
function ribbon(x, cx, cy, w, h, col, text, ink) {
  x.save();
  const fold = h * 0.55;
  for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(cx + sd * (w / 2 - fold * 0.2), cy - h * 0.25); x.lineTo(cx + sd * (w / 2 + fold), cy - h * 0.25); x.lineTo(cx + sd * (w / 2 + fold * 0.6), cy + h * 0.2); x.lineTo(cx + sd * (w / 2 + fold), cy + h * 0.65); x.lineTo(cx + sd * (w / 2 - fold * 0.2), cy + h * 0.65); x.closePath(); x.fillStyle = dk(col, 0.45); x.fill(); }
  x.beginPath(); x.moveTo(cx - w / 2, cy - h / 2); x.quadraticCurveTo(cx, cy - h * 0.72, cx + w / 2, cy - h / 2); x.lineTo(cx + w / 2, cy + h / 2); x.quadraticCurveTo(cx, cy + h * 0.28, cx - w / 2, cy + h / 2); x.closePath();
  x.fillStyle = metalGrad(x, cx - w / 2, cy - h, cx + w / 2, cy + h, col, true); x.fill(); x.lineWidth = h * 0.07; x.strokeStyle = dk(col, 0.6); x.stroke();
  /* the lettering: bold, white, with a crisp dark outline and a drop shadow, so it reads on any ribbon colour */
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const fs = fitFont(x, text, w * 0.88, h * 0.72, 400, FONT_L), ty = cy + fs * 0.36;
  x.lineJoin = 'round'; x.lineWidth = Math.max(2, fs * 0.2); x.strokeStyle = 'rgba(8,4,14,0.95)'; x.shadowColor = 'rgba(0,0,0,0.7)'; x.shadowBlur = fs * 0.15; x.shadowOffsetY = fs * 0.06; x.strokeText(text, cx, ty);
  x.shadowColor = 'transparent'; x.fillStyle = ink; x.fillText(text, cx, ty);
  x.restore();
}
/* an embossed medallion with the clan's emblem */
function medallion(x, cx, cy, r, clan, metal, tier) {
  x.save();
  glow2(x, cx, cy, r * 1.9, clan ? clan.glow : '#ffe08a', 0.35 + tier * 0.05);
  x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = metalGrad(x, cx - r, cy - r, cx + r, cy + r, metal, true); x.fill(); x.lineWidth = r * 0.08; x.strokeStyle = dk(metal, 0.6); x.stroke();
  x.beginPath(); x.arc(cx, cy, r * 0.8, 0, 7); const g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r * 0.8); const cc = clan ? clan.col : '#a87aff'; g.addColorStop(0, lt(cc, 0.3)); g.addColorStop(1, dk(cc, 0.55)); x.fillStyle = g; x.fill();
  x.translate(cx - r * 0.62, cy - r * 0.62); x.scale(r * 1.24 / 100, r * 1.24 / 100);
  const glyph = (fill, dx, dy) => { x.save(); x.translate(dx, dy); x.fillStyle = fill; x.strokeStyle = fill; clanGlyph(x, clan ? clan.id : 'mixed'); x.restore(); };
  glyph('rgba(0,0,0,0.55)', 3, 4); glyph('rgba(255,255,255,0.75)', -2, -2);
  const gg = x.createLinearGradient(0, 0, 100, 100); gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.5, lt(metal, 0.5)); gg.addColorStop(1, metal); glyph(gg, 0, 0);
  x.restore();
}
function showBox(art) { if (art.box === undefined) art.box = art.pop ? popBox(art.pop) : null; return art.box; }
/* the cover window: a plain frame on cheap packs, then rounded, arched, crowned and a pointed titan arch */
function winPath(x, x0, y0, x1, y1, tier) {
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2;
  x.beginPath();
  if (tier === 0) { x.rect(x0, y0, w, h); return; }
  if (tier === 1) { rrp(x, x0, y0, w, h, w * 0.08); return; }
  const top = y0 + w * (tier === 5 ? 0.42 : 0.34);
  x.moveTo(x0, y1); x.lineTo(x0, top);
  if (tier === 5) { x.quadraticCurveTo(x0 + w * 0.06, y0 + w * 0.1, cx, y0 - w * 0.02); x.quadraticCurveTo(x1 - w * 0.06, y0 + w * 0.1, x1, top); }
  else if (tier === 4) { x.quadraticCurveTo(x0, y0 + w * 0.06, cx - w * 0.16, y0 + w * 0.03); x.lineTo(cx - w * 0.08, y0 + w * 0.1); x.lineTo(cx, y0 - w * 0.02); x.lineTo(cx + w * 0.08, y0 + w * 0.1); x.lineTo(cx + w * 0.16, y0 + w * 0.03); x.quadraticCurveTo(x1, y0 + w * 0.06, x1, top); }
  else x.bezierCurveTo(x0, y0 - w * 0.08, x1, y0 - w * 0.08, x1, top);
  x.lineTo(x1, y1); x.closePath();
}
/* scales printed faintly over the cover outside the window */
function coverScales(x, W, H, col, a) {
  x.save(); x.strokeStyle = hexA(col, a); x.lineWidth = W * 0.004; const r = W * 0.045;
  for (let row = 0, y = 0; y < H + r; row++, y += r * 0.7) for (let px = (row % 2) * r; px < W + r; px += r * 2) { x.beginPath(); x.arc(px, y, r, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); }
  x.restore();
}
/* the pack's layout, as fractions of its height: the bottom of the art window, and the band the foil may cover (between the
   logo and the label plate). The 3D pack's shader keeps its rainbow and glints inside the same band */
const PACK_WY1 = 0.68, PACK_FOIL = [0.215, 0.675];
/* a clan colour made light enough to read as lettering on the dark label plate */
function labelCol(c) { const v = lin(c), l = 0.2126 * v.r + 0.7152 * v.g + 0.0722 * v.b; return l < 0.35 ? mix(c, '#ffffff', Math.min(0.75, 0.35 + (0.35 - l))) : lt(c, 0.2); }
/* a ribbon colour dark enough for white lettering */
function deepen(c) { const v = lin(c), l = 0.2126 * v.r + 0.7152 * v.g + 0.0722 * v.b; return l > 0.25 ? dk(c, Math.min(0.55, 0.2 + l * 0.5)) : c; }
function tierWord(P) { return P.id === 'festival' ? 'FESTIVAL' : P.name.replace(/ Pack$/, '').toUpperCase(); }
function packPromise(P) { return P.last ? RAR[P.last.findIndex(v => v > 0)].name.toUpperCase() + ' OR BETTER INSIDE' : 'ANY DRAGON CAN HATCH'; }
function drawPackFront(x, W, H, prodId, theme, flatEdges) {
  const P = prodOf(prodId) || PRODUCTS[0], tier = P.tier || 0, T = TIER_STYLE[tier], R = rng(hashStr(prodId + theme + 'cover'));
  const clan = theme && theme !== 'mixed' ? CAT[theme] : null, cr = H * CRIMP;
  const metal = tier === 8 ? '#e8c8ff' : tier === 7 ? '#e0f8ff' : tier === 6 ? '#f2c046' : tier === 5 ? '#e8a040' : tier === 4 ? '#f2c046' : tier === 3 ? '#d8c0ff' : tier === 2 ? '#c8e4ff' : tier === 1 ? '#c8f4dc' : '#d4dae4';
  const wx0 = W * 0.08, wx1 = W * 0.92, wy0 = H * 0.225, wy1 = H * PACK_WY1;
  x.clearRect(0, 0, W, H);
  const sc = showcaseCard(tier, theme), art = showArt(sc), AW = art.bg.width, AH = art.bg.height;
  /* full-bleed world behind everything, softened and darkened so the window and the dragon pop */
  const k0 = Math.max(W / AW, H / AH) * 1.04;
  x.save(); x.filter = `blur(${Math.max(1, W * 0.006)}px) saturate(1.15)`; x.drawImage(art.bg, (W - AW * k0) / 2, (H - AH * k0) / 2, AW * k0, AH * k0); x.restore();
  x.save(); x.fillStyle = clan ? hexA(clan.dark, 0.42) : 'rgba(16,8,40,0.42)'; x.fillRect(0, 0, W, H); x.restore();
  coverScales(x, W, H, clan ? lt(clan.col, 0.3) : '#ffe08a', 0.08 + tier * 0.02);
  /* tier grade: from the plain daylight of a hatchling pack to the black and crimson titan */
  x.save(); x.globalCompositeOperation = 'soft-light'; let g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, T.base[0]); g.addColorStop(0.5, T.base[1]); g.addColorStop(1, T.base[2]); x.globalAlpha = tier === 5 ? 0.85 : 0.55; x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (!clan) { x.globalCompositeOperation = 'screen'; g = x.createLinearGradient(0, 0, W, H); ['#ff6ad8', '#ffd23a', '#5ae8ff', '#a87aff'].forEach((c, i) => g.addColorStop(i / 3, c)); x.globalAlpha = 0.14; x.fillStyle = g; x.fillRect(0, 0, W, H); }
  x.restore();
  elementFX(x, W, H, clan, R, 6 + tier * 2);
  /* the window into the clan's world */
  const kw = (wx1 - wx0) * 1.18 / AW, ww = AW * kw, wh = AH * kw;
  x.save(); winPath(x, wx0, wy0, wx1, wy1, tier); x.clip();
  x.drawImage(art.bg, W / 2 - ww / 2, wy1 + H * 0.02 - wh * 0.84, ww, wh);
  const sil = tier === 5 ? 'rgba(30,4,8,0.7)' : 'rgba(14,10,30,0.42)';
  for (let i = 0; i < 2 + Math.min(4, tier); i++) skyDragon(x, W * (0.14 + R() * 0.72), wy0 + (wy1 - wy0) * (0.12 + R() * 0.3), W * (0.006 + R() * 0.008), R() < 0.5 ? 1 : -1, sil);
  g = x.createLinearGradient(0, wy0, 0, wy1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)'); x.fillStyle = g; x.fillRect(0, wy0 - W * 0.1, W, wy1 - wy0 + W * 0.1);
  x.restore();
  /* window frame in the tier's metal */
  const fw = W * (0.014 + tier * 0.003);
  x.save(); winPath(x, wx0, wy0, wx1, wy1, tier); x.lineJoin = 'round';
  x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = W * 0.02; x.lineWidth = fw; x.strokeStyle = metalGrad(x, wx0, wy0, wx1, wy1, metal, tier >= 4); x.stroke();
  x.shadowBlur = 0; x.lineWidth = fw * 0.28; x.strokeStyle = hexA(lt(metal, 0.6), 0.9); x.stroke();
  if (tier >= 2) { x.globalCompositeOperation = 'lighter'; x.lineWidth = fw * 1.8; x.strokeStyle = hexA(T.glow || metal, 0.12 + tier * 0.03); x.stroke(); }
  x.restore();
  tierFrame(x, W, H, tier, T, R);
  tierDecor(x, W, H, tier, R);
  /* holographic foil printed on the card stock, kept to the art: it is clipped to the band between the logo and the label
     plate, so it never runs over any printing, and it only lightens (screen), never darkens */
  x.save(); x.beginPath(); x.rect(0, H * PACK_FOIL[0], W, H * (PACK_FOIL[1] - PACK_FOIL[0])); x.clip(); x.globalCompositeOperation = 'screen';
  for (let i = -4; i < 10; i++) { const bx2 = i * W * 0.22; g = x.createLinearGradient(bx2, 0, bx2 + W * 0.5, H); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, hexA(['#ff6ad8', '#ffe36a', '#6affc8', '#6ad8ff', '#b88aff'][(i + 10) % 5], 0.05 + tier * 0.022)); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  g = x.createLinearGradient(0, 0, W, H * 0.6); g.addColorStop(0.25, 'rgba(255,255,255,0)'); g.addColorStop(0.36, `rgba(255,255,255,${0.06 + tier * 0.02})`); g.addColorStop(0.46, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.restore();
  /* the dragon breaks out of the window over the frame */
  const bx = showBox(art);
  if (art.pop && bx) {
    const bw = bx.x1 - bx.x0, bh = bx.y1 - bx.y0;
    let s = (wy1 - wy0) * (1.16 + tier * 0.03) / bh; if (bw * s > W * 1.12) s = W * 1.12 / bw;
    const dx = W / 2 - (bx.x0 + bw / 2) * s, dy = wy1 + H * 0.012 - bx.y1 * s;
    x.save(); glow2(x, W / 2, wy1 - bh * s * 0.45, W * 0.5, clan ? clan.glow : '#ffe08a', 0.16 + tier * 0.05);
    x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = W * 0.035; x.shadowOffsetY = W * 0.01;
    x.drawImage(art.pop, dx, dy, AW * s, AH * s); x.restore();
  }
  packForeground(x, W, wx0, wx1, wy1, clan, R, tier);
  elementFX(x, W, H, clan, R, 3 + tier * 2);
  /* the printing sits on plates above the art and the foil: a dark band behind the logo, and a solid label plate for the
     clan, the tier and the contents. Every line has a dark outline and a drop shadow */
  x.save(); const ly1 = H * PACK_FOIL[0] + H * 0.035, lg = x.createLinearGradient(0, cr, 0, ly1); lg.addColorStop(0, 'rgba(6,4,14,0.82)'); lg.addColorStop(0.62, 'rgba(6,4,14,0.62)'); lg.addColorStop(1, 'rgba(6,4,14,0)'); x.fillStyle = lg; x.fillRect(0, cr, W, ly1 - cr);
  const py0 = wy1 - H * 0.004, bg2 = x.createLinearGradient(0, py0, 0, H - cr); bg2.addColorStop(0, 'rgba(8,5,18,0.88)'); bg2.addColorStop(1, 'rgba(4,2,10,0.95)'); x.fillStyle = bg2; x.fillRect(0, py0, W, H - cr - py0);
  x.fillStyle = metalGrad(x, 0, py0, W, py0 + H * 0.006, metal, tier >= 4); x.fillRect(0, py0, W, Math.max(1, H * 0.004)); x.restore();
  drawSigil(x, W / 2, cr + H * 0.036, W / (900 - tier * 40));
  metalText(x, 'DRAGON PACKS', W / 2, cr + H * 0.118, W * 0.15, W * 0.86, metal, FONT_L);
  if (tier === 4) { x.save(); x.fillStyle = metalGrad(x, W * 0.4, cr, W * 0.6, cr + H * 0.04, '#f2c046', true); x.beginPath(); const cx0 = W / 2, cy0 = cr + H * 0.014; x.moveTo(cx0 - W * 0.09, cy0 + H * 0.016); for (let i = 0; i < 5; i++) { x.lineTo(cx0 - W * 0.09 + i * W * 0.045, cy0 - H * (i % 2 ? 0.004 : 0.016)); } x.lineTo(cx0 + W * 0.09, cy0 + H * 0.016); x.closePath(); x.fill(); x.restore(); }
  medallion(x, W / 2, wy1 - H * 0.006, W * (0.05 + tier * 0.002), clan, metal, tier);
  const nm = clan ? clan.name.toUpperCase() : 'ALL CLANS';
  metalText(x, nm, W / 2, H * 0.768, W * 0.125, W * 0.84, clan ? labelCol(clan.col) : '#fff2b0', FONT_L);
  ribbon(x, W / 2, H * 0.818, W * 0.7, H * 0.072, tier === 6 ? '#3a3038' : tier === 5 ? '#a8201e' : tier === 4 ? '#c8902a' : tier === 8 ? '#6a3ab0' : deepen(P.col), tierWord(P), '#ffffff');
  /* glints where the light catches the foil, kept to the art */
  for (let i = 0; i < 2 + tier * 2; i++) { const px = W * (0.08 + R() * 0.84), py = H * (PACK_FOIL[0] + 0.02 + R() * (PACK_FOIL[1] - PACK_FOIL[0] - 0.04)), s = W * (0.01 + R() * 0.014) * (1 + tier * 0.1); glow2(x, px, py, s * 2.2, tier === 5 ? '#ffb070' : '#ffffff', 0.5); spark(x, px, py, s, '#ffffff', 0.95); }
  packPrint(x, W, H, P, tier, clan, metal, cr);
  /* crimped ends with pattern art */
  for (const [y0, y1, up] of [[0, cr, 1], [H - cr, H, -1]]) {
    x.fillStyle = metalGrad(x, 0, y0, W, y1, metal, tier >= 4); x.fillRect(0, y0, W, y1 - y0);
    x.fillStyle = 'rgba(0,0,0,0.22)'; for (let i = 0; i < W; i += W / 48) x.fillRect(i, y0, W / 140, y1 - y0);
    x.save(); x.beginPath(); x.rect(0, y0, W, y1 - y0); x.clip(); x.strokeStyle = hexA(dk(metal, 0.55), 0.6); x.lineWidth = W * 0.004;
    for (let i = -2; i < 26; i++) { x.beginPath(); x.moveTo(i * W / 24, y0 + (y1 - y0) * 0.5); x.lineTo(i * W / 24 + W / 48, y0 + (y1 - y0) * (0.5 - 0.3 * up)); x.lineTo(i * W / 24 + W / 24, y0 + (y1 - y0) * 0.5); x.stroke(); }
    x.fillStyle = clan ? hexA(clan.col, 0.85) : 'rgba(255,230,150,0.85)'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(W * (0.12 + i * 0.152), y0 + (y1 - y0) * 0.5, W * 0.01, 0, 7); x.fill(); }
    x.restore();
  }
  if (flatEdges) { x.globalCompositeOperation = 'destination-in'; x.fillStyle = '#000'; rrp(x, 0, 0, W, H, W * 0.03); x.fill(); x.globalCompositeOperation = 'source-over'; }
}
/* boxes: a chest wearing the pack's label; the box of 10 is a bigger, double-banded crate */
function drawBoxImage(x, W, H, prodId, theme, n) {
  const P = prodOf(prodId), tier = P.tier || 0, T = TIER_STYLE[tier], big = n >= 10;
  x.clearRect(0, 0, W, H);
  const bw = W * (big ? 0.92 : 0.78), bh = H * (big ? 0.62 : 0.5), bx = (W - bw) / 2, by = H * 0.94 - bh, lid = bh * 0.24;
  glow2(x, W / 2, by + bh * 0.5, W * 0.6, T.glow || P.col, 0.35);
  const side = (X, Y, Wd, Hd, col) => { const g = x.createLinearGradient(X, Y, X + Wd, Y + Hd); g.addColorStop(0, lt(col, 0.25)); g.addColorStop(0.5, col); g.addColorStop(1, dk(col, 0.45)); x.fillStyle = g; rrp(x, X, Y, Wd, Hd, Wd * 0.03); x.fill(); x.lineWidth = W * 0.008; x.strokeStyle = hexA(dk(col, 0.7), 0.9); x.stroke(); };
  const body = tier === 5 ? '#3a0a10' : mix(T.base[1], P.col2, 0.4);
  side(bx, by + lid * 0.6, bw, bh - lid * 0.6, body);
  side(bx - bw * 0.03, by, bw * 1.06, lid, lt(body, 0.1));
  const metal = tier >= 4 ? '#f2c046' : tier >= 2 ? '#d8e4f0' : '#a8b0bc';
  for (const fx of [0.04, 0.5 - 0.03, 0.93]) { x.fillStyle = metal; x.fillRect(bx + bw * fx, by, bw * 0.03, bh); }
  if (big) { x.fillStyle = metal; x.fillRect(bx, by + bh * 0.6, bw, bh * 0.05); }
  const lw = bw * (big ? 0.3 : 0.36), lh = lw * 1.59, lx = W / 2 - lw / 2, ly = by + lid * 0.9;
  const pk = packCached(prodId, theme);
  if (big) { x.save(); x.translate(lx - lw * 0.62, ly + lh * 0.12); x.rotate(-0.1); x.drawImage(pk, 0, 0, lw * 0.9, lh * 0.9); x.restore(); x.save(); x.translate(lx + lw * 0.78, ly + lh * 0.04); x.rotate(0.1); x.drawImage(pk, 0, 0, lw * 0.9, lh * 0.9); x.restore(); }
  x.save(); x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = W * 0.04; x.drawImage(pk, lx, ly, lw, lh); x.restore();
  if (T.gems) for (let i = 0; i < Math.min(4, T.gems); i++) gem(x, bx + bw * [0.06, 0.94, 0.06, 0.94][i], by + [lid * 0.5, lid * 0.5, bh * 0.92, bh * 0.92][i], W * 0.028, i % 2 ? (T.glow || P.col) : P.col);
  x.save(); x.font = `900 ${W * 0.11}px ${FONT_U}`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = W * 0.02; x.strokeStyle = '#1a0e20'; x.shadowColor = 'rgba(0,0,0,0.7)'; x.shadowBlur = W * 0.015; x.strokeText('x' + n, W * 0.84, H * 0.12); x.shadowColor = 'transparent'; x.fillStyle = tier >= 4 ? '#ffe08a' : '#ffffff'; x.fillText('x' + n, W * 0.84, H * 0.12); x.restore();
  /* the box's own label: the tier on a ribbon above the lid, big enough to read at store size */
  ribbon(x, W * 0.46, H * (big ? 0.215 : 0.3), W * 0.64, H * 0.115, tier === 6 ? '#3a3038' : tier === 5 ? '#a8201e' : tier === 4 ? '#c8902a' : tier === 8 ? '#6a3ab0' : deepen(P.col), tierWord(P), '#ffffff');
}
function fitFont(x, text, maxW, size, weight, fam) { let s = size; do { x.font = `${weight} ${s}px ${fam}`; s -= 1; } while (x.measureText(text).width > maxW && s > 8); return s + 1; }
/* fine creases pressed into the foil: short kinked strokes of slightly raised metal, denser near the crimps */
function crinkle(b, w, h, seed) {
  const R = rng(seed);
  b.save(); b.globalCompositeOperation = 'lighter'; b.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const y0 = R() < 0.35 ? (R() < 0.5 ? R() * h * 0.16 : h - R() * h * 0.16) : R() * h, x0 = R() * w, a = R() * Math.PI, l = 5 + R() * 34;
    b.strokeStyle = `rgba(255,255,255,${0.05 + R() * 0.09})`; b.lineWidth = 0.5 + R() * 1.3;
    b.beginPath(); b.moveTo(x0, y0); let x = x0, y = y0;
    for (let k = 0; k < 3; k++) { const aa = a + (R() - 0.5) * 1.1; x += Math.cos(aa) * l / 3; y += Math.sin(aa) * l / 3; b.lineTo(x, y); }
    b.stroke();
  }
  b.restore();
}
/* a height canvas turned into a tangent-space normal map with a Sobel pass */
function heightToNormal(cv, strength) {
  const w = cv.width, h = cv.height, src = cv.getContext('2d').getImageData(0, 0, w, h).data, out = document.createElement('canvas'); out.width = w; out.height = h;
  const ox = out.getContext('2d'), img = ox.createImageData(w, h), d = img.data;
  const H = (x, y) => src[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x - 1, y) - H(x - 1, y + 1);
    const dy = H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x, y - 1) - H(x + 1, y - 1);
    let nx = -dx * strength, ny = dy * strength; const l = Math.hypot(nx, ny, 1); nx /= l; ny /= l;
    const i = (y * w + x) * 4; d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (0.5 / l + 0.5) * 255; d[i + 3] = 255;
  }
  ox.putImageData(img, 0, 0);
  return out;
}
function packMaps(prodId, theme, art) {
  const W = 512, H = 816;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  drawPackFront(cv.getContext('2d'), W, H, prodId, theme, false, art);
  const bump = document.createElement('canvas'); bump.width = W / 2; bump.height = H / 2;
  const b = bump.getContext('2d');
  b.fillStyle = '#000'; b.fillRect(0, 0, W / 2, H / 2);
  b.fillStyle = '#fff'; b.textAlign = 'center';
  const tier0 = (prodOf(prodId) || PRODUCTS[0]).tier || 0;
  b.save(); b.scale(0.5, 0.5);
  drawSigil(b, W / 2, H * CRIMP + H * 0.036, W / 900);
  fitFont(b, 'DRAGON PACKS', W * 0.86, W * 0.15, 400, FONT_L); b.fillText('DRAGON PACKS', W / 2, H * CRIMP + H * 0.118);
  b.strokeStyle = '#bbb'; b.lineWidth = 8 + tier0 * 2;
  winPath(b, W * 0.08, H * 0.225, W * 0.92, H * PACK_WY1, tier0); b.stroke();
  b.beginPath(); b.arc(W / 2, H * (PACK_WY1 - 0.006), W * (0.05 + tier0 * 0.002), 0, 7); b.fillStyle = '#ddd'; b.fill(); b.fillStyle = '#fff';
  for (let i = 0; i < W; i += W / 48) { b.fillStyle = '#fff'; b.fillRect(i, 0, W / 100, H * CRIMP); b.fillRect(i, H * (1 - CRIMP), W / 100, H * CRIMP); }
  b.restore();
  crinkle(b, W / 2, H / 2, hashStr(prodId + theme));
  const nrm = heightToNormal(bump, 1.6);
  const rm = document.createElement('canvas'); rm.width = 64; rm.height = 102;
  const r = rm.getContext('2d'), tier = (prodOf(prodId) || PRODUCTS[0]).tier || 0, T = TIER_STYLE[tier];
  r.fillStyle = `rgb(0,${Math.round(T.rough * 255)},${Math.round(T.metal * 255)})`; r.fillRect(0, 0, 64, 102);
  r.fillStyle = `rgb(0,${tier ? 70 : 200},${tier ? 235 : 40})`; r.fillRect(0, 0, 64, 102 * CRIMP); r.fillRect(0, 102 * (1 - CRIMP), 64, 102 * CRIMP);
  r.fillStyle = 'rgb(0,200,8)'; r.fillRect(64 * 0.09, 102 * 0.235, 64 * 0.82, 102 * (PACK_WY1 - 0.245));
  /* the red channel marks the printing: the shader keeps its rainbow, sweep and glints off it, and it is only lightly
     metallic so the lettering reads at any angle */
  r.fillStyle = 'rgb(255,150,60)'; r.fillRect(0, 102 * CRIMP, 64, 102 * (PACK_FOIL[0] - CRIMP)); r.fillRect(0, 102 * PACK_FOIL[1], 64, 102 * (1 - CRIMP - PACK_FOIL[1]));
  const tex = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  const map = tex(cv); map.encoding = THREE.sRGBEncoding;
  return { map, normal: tex(nrm), rough: tex(rm) };
}
function packBackCanvas(prodId, theme) {
  const W = 256, H = 408, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'), st = themeStyle(theme), P = prodOf(prodId) || PRODUCTS[0], tier = P.tier || 0, T = TIER_STYLE[tier];
  const clan = theme && theme !== 'mixed' ? CAT[theme] : null, cr = H * CRIMP, R = rng(hashStr(prodId + theme + 'back'));
  const metal = tier === 8 ? '#e8c8ff' : tier === 7 ? '#e0f8ff' : tier === 6 ? '#f2c046' : tier === 5 ? '#e8a040' : tier === 4 ? '#f2c046' : tier === 3 ? '#d8c0ff' : tier === 2 ? '#c8e4ff' : tier === 1 ? '#c8f4dc' : '#d4dae4';
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, mix(T.base[1], st[1], 0.5)); g.addColorStop(1, T.base[2]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  coverScales(x, W, H, clan ? lt(clan.col, 0.3) : '#ffe08a', 0.12 + tier * 0.02);
  x.save(); x.globalAlpha = 0.18; skyDragon(x, W * 0.5, H * 0.5, W * 0.024, 1, clan ? clan.glow : '#ffe08a'); x.restore();
  x.save(); x.globalCompositeOperation = 'screen';
  for (let i = -4; i < 8; i++) { const bx = i * W * 0.24; const hg = x.createLinearGradient(bx, 0, bx + W * 0.5, H); hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(0.5, hexA(['#ff6ad8', '#ffe36a', '#6affc8', '#6ad8ff', '#b88aff'][(i + 10) % 5], 0.05 + tier * 0.02)); hg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = hg; x.fillRect(0, 0, W, H); }
  x.restore();
  tierFrame(x, W, H, tier, T, R);
  metalText(x, 'DRAGON PACKS', W / 2, H * 0.19, W * 0.11, W * 0.8, metal, FONT_L);
  medallion(x, W / 2, H * 0.3, W * 0.08, clan, metal, tier);
  x.save(); x.textAlign = 'center'; x.font = `700 12px ${FONT_U}`; x.fillStyle = 'rgba(255,255,255,0.8)';
  ['5 different dragon cards.', P.name + ' odds.', `${CLAN_CARDS.length} dragons in ${CATS.length} clans.`, 'And one Cataclysm card.'].forEach((l, i) => x.fillText(l, W / 2, H * 0.42 + i * 18));
  x.restore();
  packBackPrint(x, W, H, P, tier, clan, metal, R);
  for (const [y0, y1, up] of [[0, cr, 1], [H - cr, H, -1]]) {
    x.fillStyle = metalGrad(x, 0, y0, W, y1, metal, tier >= 4); x.fillRect(0, y0, W, y1 - y0);
    x.fillStyle = 'rgba(0,0,0,0.22)'; for (let i = 0; i < W; i += W / 48) x.fillRect(i, y0, 2, y1 - y0);
    x.strokeStyle = hexA(dk(metal, 0.55), 0.6); x.lineWidth = 1;
    for (let i = -2; i < 26; i++) { x.beginPath(); x.moveTo(i * W / 24, y0 + (y1 - y0) * 0.5); x.lineTo(i * W / 24 + W / 48, y0 + (y1 - y0) * (0.5 - 0.3 * up)); x.lineTo(i * W / 24 + W / 24, y0 + (y1 - y0) * 0.5); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
  return t;
}
let ENV = null;
function envMap() {
  if (ENV) return ENV;
  const pm = new THREE.PMREMGenerator(GFX.r);
  const sc = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 10), new THREE.MeshBasicMaterial({ map: gradientTexture(['#ffffff', '#8a7ac8', '#2a1a4a', '#100818']), side: THREE.BackSide }));
  sc.add(sky);
  const pl = (c, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
  pl(0xffffff, -5, 5, 5, 4, 2); pl(0xffd090, 6, 2, 3, 2, 6); pl(0x80e0ff, -6, -1, -3, 3, 5); pl(0xff90e0, 3, -4, 5, 5, 1.5);
  ENV = pm.fromScene(sc, 0.04).texture;
  pm.dispose();
  sky.geometry.dispose();
  return ENV;
}
function zig(u) { return (Math.sin(u * 90) * 0.012 + Math.sin(u * 37 + 1) * 0.008); }
/* the heat-sealed crimp: sharp pleats across the band, deepest at the very edge */
function pleat(u, t) { const e = t < 0.5 ? 1 - t / CRIMP : 1 - (1 - t) / CRIMP; return 0.007 * (0.45 + 0.55 * Math.max(0, e)) * (1 - Math.abs(((u * 46) % 1) * 2 - 1)); }
/* the crimp's cut edge is a fine zigzag */
function tooth(u) { return 0.006 * (1 - Math.abs(((u * 46 + 0.5) % 1) * 2 - 1)); }
function bulge(u, t) {
  if (t < CRIMP || t > 1 - CRIMP) return 0.012 + pleat(u, t);
  const k = (t - CRIMP) / (1 - 2 * CRIMP);
  return 0.012 + 0.17 * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.5) * Math.pow(Math.max(0, Math.sin(Math.PI * k)), 0.4);
}
/* a patch of the pack surface between u0..u1 (width) and t0..t1 (height); side +1 front, -1 back */
function packSheet(u0, u1, t0, t1, su, sv, side, ox, oy) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= sv; j++) for (let i = 0; i <= su; i++) {
    const u = u0 + (u1 - u0) * i / su;
    let t = t0 + (t1 - t0) * j / sv;
    if ((j === 0 && t0 === TEAR) || (j === sv && t1 === TEAR)) t += zig(u);
    if (j === 0 && t0 === 0) t -= tooth(u);
    if (j === sv && t1 === 1) t += tooth(u);
    pos.push((u - 0.5) * PW - (ox || 0), (t - 0.5) * PH - (oy || 0), side * bulge(u, t));
    uv.push(side > 0 ? u : 1 - u, t);
  }
  for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) {
    const a = j * (su + 1) + i, b = a + 1, c = a + su + 1, d = c + 1;
    if (side > 0) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const SHEEN = { uTime: { value: 0 } };
function packMaterials(prodId, theme) {
  const mp = packMaps(prodId, theme);
  const tier = (prodOf(prodId) || PRODUCTS[0]).tier || 0;
  const front = new THREE.MeshStandardMaterial({ map: mp.map, normalMap: mp.normal, normalScale: new THREE.Vector2(0.7, 0.7), roughnessMap: mp.rough, metalnessMap: mp.rough, roughness: 1, metalness: 1, envMap: envMap(), envMapIntensity: 0.6 + tier * 0.15 });
  /* foil: a sweeping light band, a rainbow that shifts with the viewing angle and glints that wink as the pack turns,
     all stronger on better tiers */
  const holo = { value: 0.25 + tier * 0.15 };
  front.onBeforeCompile = sh => {
    sh.uniforms.uTime = SHEEN.uTime; sh.uniforms.uHolo = holo;
    sh.fragmentShader = 'uniform float uTime;\nuniform float uHolo;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', [
      '#include <dithering_fragment>',
      '  float holoK = 1.0 - smoothstep(0.35, 0.65, texture2D(roughnessMap, vUv).r);',
      '  float bandP = fract((vUv.x * 0.7 + vUv.y) * 0.6 - uTime * 0.12);',
      '  float band = pow(max(0.0, 1.0 - abs(bandP - 0.5) * 7.0), 2.0);',
      '  vec3 rb = 0.5 + 0.5 * cos(6.2831 * (vUv.y * 1.5 + uTime * 0.05 + vec3(0.0, 0.33, 0.67)));',
      '  gl_FragColor.rgb += band * metalnessFactor * 0.55 * holoK * mix(vec3(1.0), rb, 0.6);',
      '  vec3 vdir = normalize(vViewPosition);',
      '  float va = normal.x * 1.7 + normal.y * 1.2 + dot(vdir, normal) * 0.6;',
      '  vec3 rb2 = 0.5 + 0.5 * cos(6.2831 * (vUv.y * 2.2 - vUv.x * 0.8 + va + uTime * 0.04 + vec3(0.0, 0.33, 0.67)));',
      '  float stripe = 0.55 + 0.45 * sin((vUv.x + vUv.y) * 60.0 + va * 8.0);',
      '  gl_FragColor.rgb += rb2 * stripe * metalnessFactor * uHolo * 0.32 * holoK;',
      '  vec2 gq = vUv * vec2(26.0, 42.0), gc = floor(gq), gf = fract(gq) - 0.5;',
      '  float gh = fract(sin(dot(gc, vec2(12.9898, 78.233))) * 43758.5453);',
      '  float tw = pow(max(0.0, sin(uTime * 2.3 + gh * 60.0 + va * 9.0)), 30.0) * step(1.0 - 0.07 * uHolo, gh);',
      '  float star = max(0.0, 1.0 - length(gf) * 3.4) + max(0.0, 1.0 - abs(gf.x) * 14.0) * max(0.0, 1.0 - abs(gf.y) * 2.2) + max(0.0, 1.0 - abs(gf.y) * 14.0) * max(0.0, 1.0 - abs(gf.x) * 2.2);',
      '  gl_FragColor.rgb += vec3(1.0, 0.97, 0.9) * star * tw * (0.5 + uHolo) * holoK;'].join('\n'));
  };
  const back = new THREE.MeshStandardMaterial({ map: packBackCanvas(prodId, theme), roughness: 0.45, metalness: 0.55, envMap: envMap(), envMapIntensity: 1.0 });
  return { front, back, dispose() { for (const m of [front, back]) { if (m.map) m.map.dispose(); if (m.normalMap) m.normalMap.dispose(); if (m.bumpMap) m.bumpMap.dispose(); if (m.roughnessMap) m.roughnessMap.dispose(); m.dispose(); } } };
}
function buildPack(mats) {
  const g = new THREE.Group(), geos = [];
  const add = (geo, mat, parent) => { geos.push(geo); const m = new THREE.Mesh(geo, mat); (parent || g).add(m); return m; };
  const body = new THREE.Group(); g.add(body);
  /* the crimped bands get one vertex per pleat edge, the body between them stays light */
  add(packSheet(0, 1, 0, CRIMP, 92, 2, 1), mats.front, body);
  add(packSheet(0, 1, CRIMP, TEAR, 18, 24, 1), mats.front, body);
  add(packSheet(0, 1, 0, CRIMP, 92, 2, -1), mats.back, body);
  add(packSheet(0, 1, CRIMP, TEAR, 10, 12, -1), mats.back, body);
  const strip = new THREE.Group(); g.add(strip);
  const pieces = [], N = 8;
  for (let i = 0; i < N; i++) {
    const u0 = i / N, u1 = (i + 1) / N, ox = ((u0 + u1) / 2 - 0.5) * PW, oy = (TEAR - 0.5) * PH;
    const pc = new THREE.Group(); pc.position.set(ox, oy, 0); pc.userData.oy = oy;
    add(packSheet(u0, u1, TEAR, 1 - CRIMP, 3, 2, 1, ox, oy), mats.front, pc);
    add(packSheet(u0, u1, 1 - CRIMP, 1, 12, 2, 1, ox, oy), mats.front, pc);
    add(packSheet(u0, u1, TEAR, 1 - CRIMP, 2, 1, -1, ox, oy), mats.back, pc);
    add(packSheet(u0, u1, 1 - CRIMP, 1, 12, 2, -1, ox, oy), mats.back, pc);
    strip.add(pc); pieces.push(pc);
  }
  return { g, body, strip, pieces, dispose() { geos.forEach(x => x.dispose()); } };
}

/* ---------- particles (one pooled Points object per system) ---------- */
const FX_TEX = {};
function fxTexture(kind) {
  if (FX_TEX[kind]) return FX_TEX[kind];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const x = cv.getContext('2d');
  x.translate(32, 32);
  if (kind === 'leaves') { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -28); x.bezierCurveTo(22, -14, 18, 16, 0, 28); x.bezierCurveTo(-18, 16, -22, -14, 0, -28); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -24); x.lineTo(0, 26); x.stroke(); }
  else if (kind === 'confetti') { x.fillStyle = '#fff'; x.fillRect(-14, -8, 28, 16); }
  else if (kind === 'bubbles') { x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 24, 0, 7); x.stroke(); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-9, -9, 5, 0, 7); x.fill(); }
  else if (kind === 'stars') { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = i % 2 ? 6 : 30; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); const g = x.createRadialGradient(0, 0, 0, 0, 0, 14); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); }
  else if (kind === 'sparks') { const g = x.createLinearGradient(0, -30, 0, 30); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-4, -30, 8, 60); const g2 = x.createRadialGradient(0, 0, 0, 0, 0, 12); g2.addColorStop(0, '#fff'); g2.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g2; x.fillRect(-32, -32, 64, 64); }
  else { const g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(kind === 'wisps' ? 0.5 : 0.3, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); }
  const t = new THREE.CanvasTexture(cv);
  return (FX_TEX[kind] = t);
}
const FX_VS = `attribute float aSize; attribute float aAlpha; attribute vec3 aColor; attribute float aRot; varying float vA; varying vec3 vC; varying float vR; uniform float uScale;
void main(){ vA = aAlpha; vC = aColor; vR = aRot; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`;
const FX_FS = `uniform sampler2D map; varying float vA; varying vec3 vC; varying float vR;
void main(){ vec2 p = gl_PointCoord - 0.5; float c = cos(vR), s = sin(vR); p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + 0.5; vec4 t = texture2D(map, p); gl_FragColor = vec4(vC * t.rgb, t.a * vA); }`;
class Particles {
  constructor(n, kind, additive) {
    this.n = n; this.kind = kind;
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.c = new Float32Array(n * 3);
    this.s = new Float32Array(n); this.a = new Float32Array(n); this.life = new Float32Array(n); this.max = new Float32Array(n); this.rot = new Float32Array(n); this.spin = new Float32Array(n); this.size0 = new Float32Array(n);
    this.grav = new Float32Array(n); this.drag = 0.98;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.c, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.s, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.a, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aRot', new THREE.BufferAttribute(this.rot, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({ uniforms: { map: { value: fxTexture(kind) }, uScale: { value: 6 } }, vertexShader: FX_VS, fragmentShader: FX_FS, transparent: true, depthWrite: false, blending: additive === false ? THREE.NormalBlending : THREE.AdditiveBlending });
    this.pts = new THREE.Points(g, this.mat);
    this.pts.frustumCulled = false;
    this.next = 0;
  }
  emit(x, y, z, vx, vy, vz, col, size, life, grav, spin) {
    const i = this.next; this.next = (this.next + 1) % this.n;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    const c = lin(col); this.c[i * 3] = c.r; this.c[i * 3 + 1] = c.g; this.c[i * 3 + 2] = c.b;
    this.size0[i] = size; this.s[i] = size; this.life[i] = life; this.max[i] = life; this.grav[i] = grav || 0; this.rot[i] = Math.random() * 6; this.spin[i] = spin || 0;
  }
  update(dt) {
    this.mat.uniforms.uScale.value = 5.5 * (this.k || 1) * GFX.h / 720 * GFX.dpr;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.a[i] = 0; continue; }
      this.life[i] -= dt;
      const k = this.life[i] / this.max[i];
      this.v[i * 3 + 1] += this.grav[i] * dt;
      for (let j = 0; j < 3; j++) { this.v[i * 3 + j] *= this.drag; this.p[i * 3 + j] += this.v[i * 3 + j] * dt; }
      this.rot[i] += this.spin[i] * dt;
      this.a[i] = Math.min(1, k * 3) * Math.min(1, (1 - k) * 8);
      this.s[i] = this.size0[i] * (0.6 + 0.4 * k);
    }
    const at = this.geo.attributes;
    at.position.needsUpdate = at.aAlpha.needsUpdate = at.aSize.needsUpdate = at.aRot.needsUpdate = at.aColor.needsUpdate = true;
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}
const FX_COLORS = { motes: ['#ffffff', '#fff2c0', '#c8e0ff', '#ffd0f0'], embers: ['#ff7a1a', '#ffb43a', '#ffd86a', '#ff4a10'], leaves: ['#8ae05a', '#5fbf4a', '#d8ff6a', '#ffe36a'], sparks: ['#ffd27a', '#ffffff', '#7fe0ff', '#ffb04a'],
  bubbles: ['#bff6ff', '#7affff', '#ffffff', '#5ff2ff'], stars: ['#fff2a8', '#ffffff', '#a8f0ff', '#ffd0ff'], confetti: ['#ff5a8a', '#ffe04a', '#5ad8ff', '#7aff8a', '#c87aff'], snow: ['#ffffff', '#e8f4ff', '#c8e8ff'], wisps: ['#7dffb8', '#c08aff', '#b8ffde', '#8a6aff'],
  sand: ['#ffd9a0', '#e8b878', '#fff0d0', '#c89a60'] };
function fxEmit(P, kind, mode, x, y, z, n) {
  /* an effect kind without its own colours falls back to plain motes rather than breaking the screen */
  const cols = FX_COLORS[kind] || FX_COLORS.motes;
  for (let i = 0; i < n; i++) {
    const c = cols[i % cols.length], r = Math.random;
    if (mode === 'burst') {
      const a = r() * Math.PI * 2, sp = 1.5 + r() * 3.5;
      const vy = kind === 'leaves' || kind === 'confetti' || kind === 'snow' ? 1 + r() * 2 : kind === 'bubbles' ? 2 + r() * 2 : Math.sin(a) * sp + 1.5;
      P.emit(x + (r() - 0.5) * PW, y, z, Math.cos(a) * sp, vy, (r() - 0.2) * 2.5, c, kind === 'sparks' ? 14 + r() * 10 : 18 + r() * 22, 1.2 + r() * 1.4, kind === 'embers' ? 0.6 : kind === 'leaves' || kind === 'confetti' || kind === 'snow' ? -1.4 : kind === 'bubbles' ? 1.2 : kind === 'sparks' ? -5 : 0.2, kind === 'leaves' || kind === 'confetti' ? (r() - 0.5) * 8 : 0);
    } else {
      const px = (r() - 0.5) * 9, py = -3 + r() * 1, pz = -2 + r() * 3;
      if (kind === 'leaves' || kind === 'confetti' || kind === 'snow') P.emit(px, 4 + r(), pz, (r() - 0.5) * 0.6, -0.6 - r() * 0.4, 0, c, 16 + r() * 14, 7, 0, (r() - 0.5) * 3);
      else if (kind === 'stars') P.emit(px, (r() - 0.5) * 6, pz, 0, 0.05, 0, c, 10 + r() * 16, 3 + r() * 3, 0, 0.3);
      else if (kind === 'wisps') P.emit(px, py, pz, (r() - 0.5) * 0.3, 0.4 + r() * 0.4, 0, c, 40 + r() * 40, 5 + r() * 3, 0, 0);
      else if (kind === 'bubbles') P.emit(px, py, pz, (r() - 0.5) * 0.2, 0.7 + r() * 0.6, 0, c, 10 + r() * 16, 6, 0.05, 0);
      else if (kind === 'sparks') P.emit(px, py, pz, (r() - 0.5) * 0.3, 0.3 + r() * 0.4, 0, r() < 0.5 ? '#a89a8a' : c, 12 + r() * 20, 5, 0, 0);
      else P.emit(px, py, pz, (r() - 0.5) * 0.4, 0.8 + r() * 0.8, 0, c, 8 + r() * 12, 4 + r() * 2, 0.1, 0);
    }
  }
}
function glowTexture() {
  if (FX_TEX.glow) return FX_TEX.glow;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (FX_TEX.glow = new THREE.CanvasTexture(cv));
}
function raysTexture() {
  if (FX_TEX.rays) return FX_TEX.rays;
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const x = cv.getContext('2d'); x.translate(128, 128);
  for (let i = 0; i < 18; i++) { x.rotate(Math.PI * 2 / 18); const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.3, 'rgba(255,255,255,0.45)'); g.addColorStop(0.7, 'rgba(255,255,255,0.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(128, -6 - (i % 3) * 3); x.lineTo(128, 6 + (i % 3) * 3); x.fill(); }
  return (FX_TEX.rays = new THREE.CanvasTexture(cv));
}

/* ---------- the opening scene ---------- */
function makeOpenScene() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 7.5);
  const amb = new THREE.HemisphereLight(0xffffff, 0x302040, 0.7);
  const key = new THREE.DirectionalLight(0xfff0e0, 1.3); key.position.set(-3, 4, 6);
  const rim = new THREE.DirectionalLight(0x8af0ff, 1.4); rim.position.set(4, 2, -4);
  const spot = new THREE.PointLight(0xffffff, 1.0, 14); spot.position.set(2, 2, 4);
  scene.add(amb, key, rim, spot);
  const bgMat = new THREE.MeshBasicMaterial({ map: gradientTexture(['#05040e', '#1a1240', '#05040e']), depthWrite: false, toneMapped: false });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(60, 34), bgMat); bg.position.z = -12; scene.add(bg);
  const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.22, toneMapped: false }));
  floorGlow.position.set(0, -0.5, -6); scene.add(floorGlow);
  const rays = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ map: raysTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false }));
  rays.position.z = -2; scene.add(rays);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false }));
  glow.position.z = -1.5; scene.add(glow);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, side: THREE.DoubleSide, toneMapped: false }));
  ring.position.z = -1; scene.add(ring);
  /* light leaking out of the seam: it pulses before a big pull and spills out as the foil tears */
  const seam = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false }));
  seam.position.set(0, (TEAR - 0.5) * PH, 0.17);
  const O = { scene, camera, live: true, amb, key, rim, spot, bgMat, floorGlow, rays, glow, ring, seam, P: null, burst: null, conf: null, dust: null, pack: null, mats: null, backs: [], state: 'none', rot: { x: 0, y: 0 }, dist: 7.5, viewH: 4, viewW: 4, slow: 1 };
  O.resize = (w, h) => {
    camera.aspect = w / h;
    const vfov = camera.fov * Math.PI / 180;
    O.dist = Math.max(5.2 / 2 / Math.tan(vfov / 2), 3.6 / 2 / Math.tan(vfov / 2) / camera.aspect);
    camera.position.z = O.dist + (O.push || 0);
    camera.updateProjectionMatrix();
    O.viewH = 2 * Math.tan(vfov / 2) * O.dist; O.viewW = O.viewH * camera.aspect;
  };
  O.update = (dt, t) => {
    SHEEN.uTime.value = t;
    if (O.hitstop > 0) O.hitstop -= dt;
    runTweens(O.hitstop > 0 ? 0 : dt);
    openWatchdog(O);
    if (O.boxAnim) O.boxAnim(dt);
    if (O.boxHoldT && O.state === 'box' && O.boxCharge) O.boxCharge(Math.max(0, Math.min(1, (performance.now() - O.boxHoldT - 220) / 1100)));
    O.slow = Math.min(1, (O.slow || 1) + dt * 0.9);
    const pdt = dt * O.slow;
    camera.position.z = O.dist + (O.push || 0);
    camera.position.x = O.shake ? (Math.random() - 0.5) * O.shake : 0;
    camera.position.y = O.shake ? (Math.random() - 0.5) * O.shake : 0;
    if (O.P) {
      if (Math.random() < dt * (O.fxRate || 10)) fxEmit(O.P, O.fx, 'ambient', 0, 0, 0, 1);
      O.P.update(pdt); O.burst.update(pdt); O.conf.update(pdt); O.dust.update(pdt);
    }
    rays.rotation.z += dt * (0.25 + (O.raySpin || 0));
    if (O.rainbow) { const c = new THREE.Color().setHSL((t * 0.25) % 1, 0.9, 0.65); rays.material.color.copy(c); glow.material.color.copy(c); }
    if (O.pack && (O.state === 'idle' || O.state === 'tearing')) {
      const R = O.rot, pg = O.pack.g;
      if (!O.dragging) { R.y += (Math.sin(t * 0.6) * 0.18 - R.y) * Math.min(1, dt * 2); R.x += (Math.sin(t * 0.45) * 0.06 - R.x) * Math.min(1, dt * 2); }
      pg.rotation.set(R.x, R.y, 0);
      pg.position.set(0, Math.sin(t * 1.2) * 0.05, 0);
      if (O.state === 'tearing' && O.tear > 0) { const j = (0.004 + O.tear * 0.022) * (REDUCED ? 0.2 : 1); pg.position.x += (Math.random() - 0.5) * j; pg.position.y += (Math.random() - 0.5) * j; }
      if (O.hold || O.auto) { O.tearDir = O.tearDir || 1; setTear(O, O.tear + dt * (O.auto ? 1.45 : 1.6)); }
      else if (O.state === 'tearing' && O.tearT != null && O.tearT > O.tear + 0.002) setTear(O, O.tearT >= 1 ? O.tear + Math.max(0.06, (1 - O.tear) * dt * 16) : O.tear + (O.tearT - O.tear) * Math.min(1, dt * 12));
      spot.position.x = Math.sin(t * 0.7) * 3;
    }
    if (O.pack) seamGlow(O, t);
    if (O.bits) {
      for (const b of O.bits) { b.vy -= 9 * dt; b.g.position.x += b.vx * dt; b.g.position.y += b.vy * dt; b.g.position.z += b.vz * dt; b.g.rotation.x += b.sx * dt; b.g.rotation.y += b.sy * dt; b.g.rotation.z += b.sz * dt; }
      O.bits = O.bits.filter(b => { if (b.g.position.y > -9) return true; O.scene.remove(b.g); return false; });
      if (!O.bits.length) O.bits = null;
    }
    if (O.glowOn) { glow.material.opacity = O.glowOn * (0.75 + 0.25 * Math.sin(t * 6)); }
    if (O.boxIdle) O.boxIdle(t);
  };
  return O;
}
function setTear(O, v) {
  /* card art waits while the foil is being torn, so the tear itself never stutters */
  ART.hold = performance.now() + 300;
  const p = clamp(v, 0, 1);
  if (p > O.tear + 0.025) {
    SFX.tearBit(p); SFX.crinkle(p);
    if (p - (O.lastBuzz || 0) > 0.12) { vibrate(Math.round(5 + p * 14)); O.lastBuzz = p; }
    const fx = O.tearDir < 0 ? PW / 2 - p * PW : -PW / 2 + p * PW, fy = (TEAR - 0.5) * PH + O.pack.g.position.y;
    for (let i = 0; i < 3; i++) O.burst.emit(fx + (Math.random() - 0.5) * 0.2, fy, 0.3, (Math.random() - 0.5) * 1.5, 1 + Math.random() * 2, 0.5 + Math.random(), O.hint || '#fff4e0', 8 + Math.random() * 10, 0.5 + Math.random() * 0.4, -2);
  }
  O.tear = Math.max(O.tear, p);
  /* the foil gives way in five stages: each one snaps with a crinkle burst, a nudge of the camera, a haptic tick and a
     few strips of foil */
  const stg = Math.min(4, Math.floor(O.tear * 5));
  if (stg > (O.tearStage || 0) && O.tear < 1) {
    O.tearStage = stg; SFX.crinkle(1); SFX.crinkle(0.6); vibrate(12);
    if (!REDUCED) { O.shake = 0.05; tween(0.18, k => { O.shake = 0.05 * (1 - k); O.push = -0.12 * Math.sin(k * Math.PI); }); }
    const fx = O.tearDir < 0 ? PW / 2 - O.tear * PW : -PW / 2 + O.tear * PW, fy = (TEAR - 0.5) * PH + O.pack.g.position.y;
    for (let i = 0; i < 4; i++) O.conf.emit(fx, fy, 0.35, (Math.random() - 0.5) * 2, 1.2 + Math.random() * 1.5, 0.6 + Math.random(), ['#e8eaf2', '#c8ccd8', '#fff4c8', '#d8e8ff'][i], 10 + Math.random() * 8, 1.4 + Math.random() * 0.6, -3);
  }
  const N = O.pack.pieces.length;
  O.pack.pieces.forEach((pc, i) => {
    const idx = O.tearDir < 0 ? N - 1 - i : i;
    const k = clamp(O.tear * (N + 1.5) - idx, 0, 1);
    pc.rotation.x = -k * 0.95 - k * k * 0.4; pc.rotation.y = (O.tearDir < 0 ? 1 : -1) * k * 0.14; pc.rotation.z = (O.tearDir < 0 ? -1 : 1) * k * 0.2;
    pc.position.z = k * 0.22; pc.position.y = pc.userData.oy + k * 0.06;
  });
  const m = $('#tearMeter i'); if (m) m.style.width = (O.tear * 100) + '%';
  if (O.tear >= 1 && O.state === 'tearing') tornOpen(O);
}
/* every pack leaks the same warm light while it tears, whatever is inside */
const TEAR_LIGHT = '#fff2dc';
function seamGlow(O, t) {
  const m = O.seam, leak = O.tear > 0 ? clamp(O.tear * 1.5, 0, 1) : 0;
  m.material.color.set(TEAR_LIGHT);
  m.material.opacity = leak * (0.6 + 0.25 * Math.sin(t * 22));
  if (leak > 0) { const w = Math.max(0.2, O.tear) * PW; m.scale.set(w * 1.3, 0.5 + leak * 0.6, 1); m.position.x = (O.tearDir < 0 ? 1 : -1) * (PW / 2 - w / 2); }
  else { m.scale.set(PW * 1.25, 0.5, 1); m.position.x = 0; }
}
function startAutoTear(O) { if (O.state !== 'idle' || !O.pack) return; O.state = 'tearing'; O.auto = true; O.tearDir = O.tearDir || 1; }
function dustPuff(O, x, y, n, w) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI, sp = 0.8 + Math.random() * 1.8; O.dust.emit(x + (Math.random() - 0.5) * 2.6 * w, y, 0.6 + Math.random() * 0.5, Math.cos(a) * sp * 1.4, Math.abs(Math.sin(a)) * sp * 0.5, Math.random() * 0.6, ['#c8bcb0', '#a89c94', '#e0d6cc'][i % 3], 50 + Math.random() * 50, 0.7 + Math.random() * 0.5, -0.4); } }
function themeFx(theme) { return (theme && theme !== 'mixed' && CAT[theme] && CAT[theme].fx) || 'stars'; }
function setOpenTheme(O, theme) {
  const st = themeStyle(theme);
  O.bgMat.map.dispose();
  O.bgMat.map = gradientTexture(['#020108', st[2], mix(st[1], '#000000', 0.35), st[2], '#020108']); O.bgMat.needsUpdate = true;
  O.floorGlow.material.color.set(st[0]);
  O.rim.color.set(st[0]);
  O.fx = themeFx(theme); O.fxRate = 10;
  O.P = new Particles(260, O.fx, !(O.fx === 'leaves' || O.fx === 'confetti'));
  O.burst = new Particles(320, 'motes');
  O.conf = new Particles(90, 'confetti', false);
  O.dust = new Particles(90, 'wisps', false);
  O.scene.add(O.P.pts, O.burst.pts, O.conf.pts, O.dust.pts);
  for (let i = 0; i < 40; i++) { fxEmit(O.P, O.fx, 'ambient', 0, 0, 0, 1); O.P.life[i] *= Math.random(); }
}

/* entry point: open a pack item */
/* opening is guarded: if anything throws while the pack is being set up or revealed, the screen offers a retry with the
   same cards (already safe in the collection) instead of hanging on "Preparing your pack…" */
async function openPack(item, preset) {
  let res = preset || null;
  try {
    if (!item) return;
    if (item.type === 'box') return await openBox(item);
    if (!res) { const pre = { lv: S.level, xp: S.xp }; LVQ = []; try { res = openPackItem(item); } finally { var q = LVQ; LVQ = null; } if (!res) return; res._pre = pre; res._lvq = q; }
    return await openPackRun(item, res);
  } catch (e) {
    console.warn('pack opening failed', e);
    if (item && !res && item.type !== 'box' && !S.items.includes(item)) { S.items.unshift(item); save(); }
    openFailed(item, res);
  }
}
function openFailed(item, res) {
  const O = SC.all.open; if (O) { O.state = 'error'; O.item = null; }
  const s = $('#s-open'); if (!s) return;
  if (UI.screen !== 'open') go('open');
  let box = s.querySelector('.open-err'); if (box) box.remove();
  box = el('div', 'open-err panel', `<b>Something went wrong</b><p class="sub">${res ? 'Your cards are already safe in your collection.' : 'Your pack is back in your packs.'} Tap to try again.</p>`);
  const again = el('button', 'btn gold', 'Tap to retry'), back = el('button', 'btn', 'Back');
  again.onclick = () => { box.remove(); openPack(item, res); };
  back.onclick = () => { box.remove(); go(S.items.length ? 'packs' : 'hub'); };
  box.append(again, back); s.appendChild(box);
  const h = $('#openHint'); if (h) h.textContent = '';
}
async function openPackRun(item, res) {
  if (!item) return;
  refreshCurrency();
  go('open');
  const O = SC.all.open;
  cleanupOpen(O);
  O.res = res; O.item = item;
  const P = prodOf(item.prod);
  const s = $('#s-open');
  s.innerHTML = `<div class="open-top"><button class="back" id="openBack" aria-label="Leave">‹</button><span class="tag" style="padding:6px 12px;font-size:12px;background:rgba(10,8,24,.75)">${item.bonus ? 'BONUS ' + esc(P.name.toUpperCase()) : esc(P.name)} · ${item.theme === 'mixed' ? 'Mixed' : CAT[item.theme] ? CAT[item.theme].name : 'Mixed'}</span><button class="btn small fastbtn${isFast() ? ' on' : ''}" id="fastBtn" aria-pressed="${isFast()}">Fast open</button><button class="btn small fastbtn auto${S.settings.autoSell ? ' on' : ''}" id="autoSellBtn" aria-pressed="${!!S.settings.autoSell}" title="Sell duplicate Commons to Epics automatically at the end of each pack">Auto-sell</button></div>
    <div class="stage" id="stage"></div><div class="tray" id="tray"></div>
    <div class="reveal-info" id="revInfo"></div><div class="big-banner" id="banner"></div>
    <div class="tear-meter" id="tearMeter"><i></i></div><div class="open-hint" id="openHint">Preparing your pack…</div>`;
  $('#openBack').onclick = () => { SFX.back(); go(S.items.length ? 'packs' : 'hub'); };
  $('#autoSellBtn').onclick = e => { e.stopPropagation(); S.settings.autoSell = !S.settings.autoSell; save(); e.currentTarget.classList.toggle('on', !!S.settings.autoSell); e.currentTarget.setAttribute('aria-pressed', !!S.settings.autoSell); SFX.click(); };
  $('#fastBtn').onclick = e => { e.stopPropagation(); S.settings.fast = !isFast(); save(); e.currentTarget.classList.toggle('on', isFast()); e.currentTarget.setAttribute('aria-pressed', isFast()); SFX.click(); };
  O.lvq = res._lvq || []; res._lvq = [];
  rewardStart(O, item, res, res._pre); res._pre = null;
  setOpenTheme(O, item.theme);
  O.mats = packMaterials(item.prod, item.theme);
  O.pack = buildPack(O.mats);
  if (item.bonus) bonusSticker(O.pack.g);
  O.scene.add(O.pack.g);
  O.pack.g.add(O.seam);
  O.tear = 0; O.tearDir = 0; O.rot = { x: 0, y: 0 }; O.tearT = null; O.tearStage = 0;
  O.hint = TEAR_LIGHT; O.god = !!res.god;
  for (const rv of res.reveal) artURL(rv.c.id);
  prioritiseArt(res.reveal.map(rv => rv.c.id));
  O.state = 'intro';
  SFX.whoosh();
  await tween(0.7, k => { O.pack.g.position.y = (1 - k) * 6; O.pack.g.rotation.z = (1 - k) * 0.6; }, easeBack);
  if (O.item !== item || !O.pack) return;
  O.state = 'idle';
  $('#openHint').innerHTML = IS_TOUCH ? 'Swipe across the top seam · press and hold · or just tap' : 'Drag across the top seam · hold the mouse button · or just click';
  $('#openHint').style.opacity = 1;
  if (O.queuedTap) { O.queuedTap = false; startAutoTear(O); }
  guideCheck();
}
function cleanupOpen(O) {
  TWEENS.length = 0;
  for (const m of O.backs) O.scene.remove(m);
  O.backs = [];
  if (O.pack) { O.scene.remove(O.pack.g); O.pack.dispose(); O.pack = null; }
  if (O.mats) { O.mats.dispose(); O.mats = null; }
  if (O.P) { O.scene.remove(O.P.pts, O.burst.pts, O.conf.pts, O.dust.pts); O.P.dispose(); O.burst.dispose(); O.conf.dispose(); O.dust.dispose(); O.P = null; }
  if (O.bits) { for (const b of O.bits) O.scene.remove(b.g); O.bits = null; }
  if (O.boxCleanup) { O.boxCleanup(); O.boxCleanup = null; }
  O.strip = null; O.hold = false; O.auto = false; O.queuedTap = false; O.dragging = false; O.glowOn = 0; O.push = 0; O.shake = 0; O.rainbow = false; O.raySpin = 0;
  O.god = false; O.slow = 1; O.boxIdle = null; O.boxPick = null; O.boxAnim = null; O.hitstop = 0; O.boxTap = null; O.lastBuzz = 0; O.seam.material.opacity = 0;
  O.glow.position.set(0, 0, -1.5); O.ring.position.set(0, 0, -1);
  O.rays.material.opacity = 0; O.glow.material.opacity = 0; O.ring.material.opacity = 0;
  O.amb.intensity = 0.7; O.key.intensity = 1.3;
  O.state = 'none';
}
OPEN.leave = () => { const O = SC.all.open; if (O) cleanupOpen(O); };

function openPointer(O) {
  const cv = $('#gl'), ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  let down = null, holdTimer = 0;
  const hit = e => {
    if (!O.pack) return null;
    v2.set(e.clientX / GFX.w * 2 - 1, -(e.clientY / GFX.h) * 2 + 1);
    ray.setFromCamera(v2, O.camera);
    const hs = ray.intersectObject(O.pack.g, true);
    return hs.length ? hs[0] : null;
  };
  cv.addEventListener('pointerdown', e => {
    if (UI.screen !== 'open') return;
    if (O.state === 'intro' && O.pack) { O.queuedTap = true; return; }
    if (O.state === 'idle') {
      const h = hit(e);
      down = { x: e.clientX, y: e.clientY, t: performance.now(), tear: !!(h && h.uv && h.uv.y > TEAR - 0.12), lastX: e.clientX };
      if (down.tear) { O.state = 'tearing'; O.tearStartX = e.clientX; }
      O.dragging = !down.tear;
      clearTimeout(holdTimer);
      if (h) holdTimer = setTimeout(() => { if (down && Math.hypot(down.lastX - down.x, (down.lastY || down.y) - down.y) < 12) { O.hold = true; if (O.state === 'idle') O.state = 'tearing'; } }, 260);
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    } else if (O.state === 'boxdone' && O.boxPick) O.boxPick(e, ray, v2);
    else if (O.state === 'box' && O.boxCharge) { O.boxHoldT = performance.now(); try { cv.setPointerCapture(e.pointerId); } catch (er) {} }
    else revealTap(O);
  });
  cv.addEventListener('pointermove', e => {
    if (UI.screen !== 'open' || !down) return;
    const dx = e.clientX - down.lastX, dy = e.clientY - (down.lastY == null ? down.y : down.lastY);
    down.lastX = e.clientX; down.lastY = e.clientY;
    if (O.state === 'tearing' && !O.hold) {
      const total = e.clientX - O.tearStartX;
      if (!O.tearDir && Math.abs(total) > 6) O.tearDir = Math.sign(total);
      const packPx = GFX.w * (PW / O.viewW) * 0.9;
      if (O.tearDir) { const raw = clamp(Math.abs(total) / packPx * (Math.sign(total) === O.tearDir ? 1 : 0), 0, 1), sN = raw * 5, si = Math.floor(sN), fr = sN - si; O.tearT = Math.min(1, (si + Math.pow(fr, 1.8)) / 5 + (raw > 0.97 ? 1 : 0)); }
    } else if (O.dragging && O.state === 'idle') {
      O.rot.y = clamp(O.rot.y + dx * 0.012, -1.3, 1.3);
      O.rot.x = clamp(O.rot.x + dy * 0.006, -0.5, 0.5);
    }
  });
  const up = e => {
    clearTimeout(holdTimer);
    if (O.boxHoldT) { const held = performance.now() - O.boxHoldT; O.boxHoldT = 0; if (held < 260) revealTap(O); else if ((O.charge || 0) >= 1 && O.boxRelease) O.boxRelease(); else if (O.boxCharge) { O.boxCharge(0); const hh = $('#openHint'); if (hh) { hh.textContent = 'Hold to charge it, or tap three times'; hh.style.opacity = 1; } } return; }
    const quick = down && e && e.type === 'pointerup' && performance.now() - down.t < 260 && Math.hypot((down.lastX || down.x) - down.x, (down.lastY || down.y) - down.y) < 12 && O.tear < 0.05;
    down = null; O.dragging = false; O.hold = false;
    if (O.auto) return;
    if (O.state === 'tearing' && O.tear < 1 && !(O.tearT >= 0.97)) O.state = 'idle';
    if (quick) startAutoTear(O);
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  window.addEventListener('keydown', e => {
    if (UI.screen !== 'open' || e.repeat) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (O.state === 'intro' && O.pack) O.queuedTap = true; else if (O.state === 'idle') { O.state = 'tearing'; O.hold = true; } else revealTap(O); }
  });
  window.addEventListener('keyup', e => { if ((e.key === ' ' || e.key === 'Enter') && O.hold) { O.hold = false; if (O.state === 'tearing' && O.tear < 1) O.state = 'idle'; } });
}
function revealTap(O) { if (O.state === 'reveal') flipCurrent(O); else if (O.state === 'shown') nextCard(O); else if (O.state === 'box' && O.boxTap) O.boxTap(); }

let BACK_MAT = null;
/* a God Pack only shows itself at the tear: prismatic gold light, a white-gold screen, a choir chord and the banner */
function godBurst(O, ty) {
  flash(0.97, 1500, '#fff1c4');
  SFX.choir(); vibrate([60, 40, 60, 40, 160]);
  O.rainbow = true; O.raySpin = 1.6;
  O.rays.material.opacity = 0.85; O.rays.scale.setScalar(1.6);
  O.glow.material.color.set('#ffe08a'); O.glowOn = 0.9;
  for (let n = 0; n < 90; n++) { const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 8; O.burst.emit(0, ty, 0.8, Math.cos(a) * sp, Math.sin(a) * sp, Math.random() * 2, n % 3 ? '#ffe08a' : hsl(Math.random() * 360, 95, 75), 12 + Math.random() * 20, 1.4 + Math.random(), -0.6); }
  fxEmit(O.conf, 'confetti', 'burst', 0, ty, 0.6, 50);
  const b = $('#banner'); if (b) { b.textContent = 'GOD PACK'; b.style.color = '#fff4d0'; b.style.textShadow = ''; b.className = 'big-banner god'; void b.offsetWidth; b.classList.add('go'); }
  tween(2.4, k => { O.rays.material.opacity = lerp(0.85, 0.35, k); O.glowOn = lerp(0.9, 0.4, k); });
}
async function tornOpen(O) {
  O.state = 'torn'; O.hold = false; O.auto = false;
  SFX.rip(); SFX.pop(); vibrate([20, 30, 60]);
  $('#openHint').style.opacity = 0; $('#tearMeter').style.opacity = 0;
  const dir = O.tearDir || 1, pk = O.pack.g, N = O.pack.pieces.length;
  O.bits = O.pack.pieces.map((pc, i) => { O.scene.attach(pc); const f = (i + 0.5) / N - 0.5; return { g: pc, vx: dir * (1.4 + Math.random() * 1.8) + f * 2.6, vy: 2.4 + Math.random() * 2.8, vz: 1 + Math.random() * 1.8, sx: (Math.random() - 0.5) * 9, sy: (Math.random() - 0.5) * 7, sz: -dir * (2 + Math.random() * 5) }; });
  const ty = (TEAR - 0.5) * PH + pk.position.y;
  if (O.god) godBurst(O, ty);
  else flash(0.5, 380, O.hint);
  O.glow.material.color.set(O.hint); O.glow.position.set(0, ty, -0.6); O.glowOn = 0;
  tween(0.55, k => { O.glow.material.opacity = (1 - k) * 0.95; O.glow.scale.setScalar(0.7 + k * 0.6); }, easeOut).then(() => { O.glow.scale.setScalar(1); O.glow.position.set(0, 0, -1.5); });
  O.ring.material.color.set(O.hint); O.ring.position.set(0, ty, 0.4);
  tween(0.6, k => { O.ring.scale.setScalar(0.3 + k * 3.2); O.ring.material.opacity = (1 - k) * 0.85; }, easeOut).then(() => O.ring.position.set(0, 0, -1));
  fxEmit(O.conf, 'confetti', 'burst', 0, ty, 0.4, 40);
  fxEmit(O.burst, 'motes', 'burst', 0, ty, 0.3, 50);
  fxEmit(O.P, O.fx, 'burst', 0, ty, 0.3, 30);
  O.fxRate = 25;
  if (!BACK_MAT) BACK_MAT = new THREE.MeshBasicMaterial({ map: cardBackTexture(), alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
  const geo = cardGeo();
  O.backs = O.res.reveal.map((rv, i) => { const m = new THREE.Mesh(geo, BACK_MAT); m.scale.setScalar(1.35); m.position.set(0, -0.4, -(4 - i) * 0.008); pk.add(m); return m; });
  await tween(O.god ? 1.4 : 0.22, k => { pk.rotation.x *= 0.8; pk.rotation.y *= 0.8; }, easeOut);
  SFX.slide();
  O.backs.forEach((m, i) => wait(90 + (O.backs.length - 1 - i) * 95).then(() => SFX.thwip(i)));
  await tween(0.7, k => { O.backs.forEach((m, i) => { const kk = clamp(k * 1.35 - (4 - i) * 0.07, 0, 1); m.position.y = -0.4 + easeOut(kk) * 2.0; m.rotation.z = (i - 2) * 0.035 * Math.sin(kk * Math.PI); }); O.pack.body.position.y = -easeIn(k) * 0.4; });
  for (const m of O.backs) { const w = new THREE.Vector3(); m.getWorldPosition(w); pk.remove(m); O.scene.add(m); m.position.copy(w); m.rotation.set(0, 0, 0); }
  SFX.whoosh();
  await tween(0.45, k => { pk.position.y = -easeIn(k) * 8; pk.rotation.z = k * 0.4; O.backs.forEach((m, i) => { m.position.y = lerp(m.position.y, 0.1, k * 0.35); m.position.z = lerp(m.position.z, 1.5 + i * 0.01, k * 0.3); }); });
  O.scene.remove(pk); pk.remove(O.seam);
  { const old = O.pack; O.pack = null; wait(1600).then(() => old.dispose()); }
  await tween(0.2, k => { O.backs.forEach(m => m.scale.setScalar(1.35 * (1 - k * 0.2))); });
  O.backs.forEach(m => O.scene.remove(m)); O.backs = [];
  O.fxRate = 8;
  O.ci = 0;
  /* only the first card's art has to be ready; the rest paint while it is on screen (and a card without its art still
     shows its frame), so a busy art queue can never hold the reveal back */
  prioritiseArt(O.res.reveal.map(rv => rv.c.id));
  await Promise.race([artURL(O.res.reveal[0].c.id), wait(2500)]);
  presentCard(O);
}
function cardGeo() { return cardGeo.g || (cardGeo.g = new THREE.PlaneGeometry(1.4, 1.96)); }
function revealW() { return Math.round(Math.min(GFX.w * 0.6, (GFX.h - (GFX.h < 520 ? 110 : 300)) / 1.4, 380)); }

/* ---------- the reveal: one card at a time, effects escalating with rarity ---------- */
function presentCard(O) {
  const rv = O.res.reveal[O.ci];
  if (!rv) return summary(O);
  O.state = 'moving';
  const w = revealW(), r = rv.r;
  const stage = $('#stage');
  stage.innerHTML = '';
  const slot = el('div', 'slot'), fl = el('div', 'flipper');
  fl.style.width = w + 'px'; fl.style.height = (w * 1.4) + 'px';
  const back = cardBackEl(w, null);
  fl.appendChild(back);
  const front = cardEl(rv.inst, { w });
  fl.appendChild(front);
  slot.appendChild(fl);
  slot.style.transform = 'translateY(40px) scale(.7)'; slot.style.opacity = '0';
  if (GFX.h >= 520) stage.style.paddingBottom = '90px';
  stage.appendChild(slot);
  slot.onclick = () => { if (front._dragged) { front._dragged = false; return; } if (slot._peeled) { slot._peeled = false; return; } revealTap(O); };
  O.cur = { slot, fl, front, rv };
  enablePeel(O, O.cur);
  requestAnimationFrame(() => { slot.style.transition = 'transform .45s cubic-bezier(.2,.9,.2,1.2), opacity .3s'; slot.style.transform = ''; slot.style.opacity = '1'; });
  SFX.whoosh();
  O.rainbow = false; O.glowOn = 0; O.glow.material.opacity = 0;
  if (O.god) { O.glow.material.color.set('#ffe7a0'); O.glowOn = 0.45; }
  wait(isFast() ? 160 : 420).then(() => { if (O.cur && O.cur.rv === rv) { O.state = 'reveal'; const h = $('#openHint'); h.style.opacity = 1; h.textContent = rv.lucky ? 'One more card… tap to flip' : `Card ${O.ci + 1} of ${O.res.reveal.length} · ${isFast() ? 'tap to flip' : 'tap to flip, or drag a corner to peel'}`; } });
}
async function flipCurrent(O) {
  const cur = O.cur;
  if (!cur || O.state !== 'reveal') return;
  O.state = 'flipping';
  $('#openHint').style.opacity = 0;
  const r = cur.rv.r, col = rarityColor(r), big = r >= 4;
  /* good cards shake first and then turn slowly: the better the card, the harder the shake and the slower the turn */
  const fl = flipFeel(r);
  if (fl.lv) { shakeCard(cur.fl, fl.amp, true); SFX.rumble(fl.shake, 0.12 + fl.lv * 0.03); vibrate(Math.round(10 + fl.lv * 6)); }
  if (r === TOP) await ultBuildUp(O, cur);
  else if (r === PRIME) await primeBuildUp(O, cur);
  else if (fl.lv) await wait(Math.round(fl.shake * 1000));
  shakeCard(cur.fl, 0, false);
  flipMoment(O, cur);
  const fd = fl.fd;
  ART.hold = performance.now() + fd * 1000 + 150;
  cur.fl.style.transitionDuration = fd + 's';
  if (fl.lv) O.slow = Math.max(0.2, 0.6 - fl.lv * 0.05);
  cur.slot.style.setProperty('--pi', (1.05 + Math.min(5, r) * 0.025).toFixed(3)); cur.slot.style.setProperty('--pd', (fd * 0.48).toFixed(2) + 's');
  cur.slot.classList.remove('punch'); void cur.slot.offsetWidth; cur.slot.classList.add('punch');
  cur.fl.classList.add('flip');
  setTimeout(() => cur.front.classList.add('popnow'), Math.round(fd * 360));
  await wait(Math.round(fd * 1000 + 10));
  if (O.cur !== cur) return;
  afterFlip(O, cur);
}
/* a peeled card skips the flip: the moment lands as the last of the back slides away */
function peelDone(O, cur) {
  if (O.cur !== cur) return;
  O.state = 'flipping';
  flipMoment(O, cur);
  cur.front.classList.add('popnow');
  cur.slot.classList.remove('punch'); void cur.slot.offsetWidth; cur.slot.classList.add('punch');
  afterFlip(O, cur);
}
function flipMoment(O, cur) {
  const r = cur.rv.r, col = rarityColor(r), big = r >= 4;
  if (r >= 3 && r !== TOP && r !== PRIME) {
    /* no tease before the face shows: the light, the dark room and the camera all hit with the flip itself */
    O.rays.material.color.set(col); O.glow.material.color.set(col);
    O.rainbow = r === 5; if (r === 5) O.raySpin = 1.2;
    if (big) { O.amb.intensity = 0.15; O.key.intensity = 0.3; O.push = -1.6; } else O.push = -0.8;
    tween(0.35, k => { O.rays.material.opacity = k * (big ? 0.75 : 0.36); O.rays.scale.setScalar(0.6 + k * (big ? 1.2 : 0.7)); }, easeOut);
  }
  SFX.whoosh(); SFX.flip(Math.min(5, r));
  if (r >= 2) SFX.chime(Math.min(5, r));
  if (r === 2) flash(0.3, 320, '#e6f2ff');
  if (r >= 3) { flash(r >= 4 ? 0.95 : 0.6, r >= 4 ? 900 : 500, r >= 5 ? '#ffe6fa' : '#fff6e0'); SFX.reveal(Math.min(5, r)); if (big) SFX.boom(); vibrate(big ? [40, 30, 80] : 30); }
}
function afterFlip(O, cur) {
  const r = cur.rv.r, col = rarityColor(r), big = r >= 4;
  O.state = 'shown';
  rewardCard(O, cur);
  if (r < 3) SFX.reveal(r);
  if (r >= 3) cur.fx = attachFx(cur.front, r);
  if (cur.fx) cur.fx.boost = 3;
  if (r >= 2) {
    fxEmit(O.burst, 'motes', 'burst', 0, 0, 1, 30 + r * 25);
    for (let i = 0; i < 20 + r * 22; i++) O.burst.emit(0, 0.15, 0.9, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10, Math.random() * 2, r >= 5 ? hsl(Math.random() * 360, 95, 75) : col, 9 + Math.random() * 16, 1 + Math.random(), -1);
    O.ring.material.color.set(col);
    tween(0.9, k => { O.ring.scale.setScalar(0.5 + k * (2 + r)); O.ring.material.opacity = (1 - k) * 0.9; }, easeOut);
  }
  O.glowOn = r >= 3 ? 0.5 : 0;
  if (big) {
    const b = $('#banner'); b.textContent = RAR[r].name.toUpperCase() + '!';
    b.style.color = r === TOP ? '#fff4e2' : col; b.style.textShadow = r === TOP ? '0 0 20px #9ad4ff, 0 0 46px #ff5ae0, 0 0 80px #ff8a2a, 0 4px 0 rgba(0,0,0,.6)' : `0 0 30px ${col}, 0 0 60px ${col}, 0 4px 0 rgba(0,0,0,.5)`;
    b.classList.remove('god'); b.classList.toggle('ult', r === TOP); b.classList.toggle('prime', r === PRIME);
    b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
    tween(1.5, k => { O.amb.intensity = lerp(0.15, 0.7, k); O.key.intensity = lerp(0.3, 1.3, k); O.push = lerp(-1.6, -0.6, k); O.rays.material.opacity = lerp(0.75, 0.42, k); });
  } else if (r === 3) tween(0.6, k => { O.push = lerp(-0.8, -0.3, k); });
  if (r === TOP) ultAfterShock(O);
  if (r === PRIME) primeAfterGlow(O, cur);
  wait(r === TOP ? 4000 : 1500).then(() => { if (cur.fx) cur.fx.boost = 1; });
  cur.slot.style.transform = '';
  const ri = $('#revInfo');
  ri.innerHTML = `<span style="color:${col}">${RAR[r].name.toUpperCase()}${r === 4 ? ' · TWO HEADS' : r === 5 ? ' · THREE HEADS' : r === PRIME ? ' · ONE OF TWELVE' : r === TOP ? ' · THE RAREST CARD IN DRAGON PACKS' : ''}${cur.rv.foil ? ' · FOIL' : ''}</span><b>${esc(cur.rv.c.name)}</b><span class="sub" style="letter-spacing:0">${CAT[cur.rv.c.cat].name}${cur.rv.c.r < TOP ? ' clan' : ''}</span><br>${cur.rv.isNew ? '<span class="newb">NEW!</span>' : '<span class="valb">Duplicate · sell it!</span>'}<span class="valb">Worth ${fmt(cur.rv.v)}</span>`;
  ri.className = 'reveal-info on';
  if (cur.rv.lucky) { const b = $('#banner'); b.textContent = 'LUCKY BONUS!'; b.style.color = '#7dffa8'; b.style.textShadow = '0 0 30px #7dffa8, 0 4px 0 rgba(0,0,0,.5)'; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); SFX.win(); }
  const h = $('#openHint'); h.style.opacity = 1; h.textContent = O.ci < O.res.reveal.length - 1 ? 'Tap for the next card' : 'Tap to see your pull';
}
/* the Cataclysm reveal: the room goes dark, then lightning, laser and fire build up in turn before the flip */
/* the Primeval reveal: less than the Cataclysm's three-phase storm, more than a Mythic. The room darkens, aqua and gold
   light gathers into a turning ring of runes in the card's own colour, then two pulses and the flip. */
async function primeBuildUp(O, cur) {
  const pc = primeColor(cur.rv.c), cols = [PRIME_COL, pc];
  tween(0.6, k => { O.amb.intensity = lerp(0.7, 0.12, k); O.key.intensity = lerp(1.3, 0.2, k); });
  SFX.riser(2.2); SFX.choir();
  cur.fl.classList.add('shake');
  for (let i = 0; i < 2; i++) {
    const c = cols[i];
    O.rays.material.color.set(c); O.glow.material.color.set(c); O.glowOn = 0.5 + i * 0.3;
    flash(0.45, 360, c); vibrate(30);
    O.ring.material.color.set(i ? '#f2e6b0' : c);
    tween(1.0, k => { O.ring.scale.setScalar(2.6 - k * 1.6); O.ring.material.opacity = 0.2 + k * 0.6; O.ring.rotation.z += 0.05; });
    await tween(1.05, k => {
      O.shake = 0.02 + i * 0.03 + k * 0.02; O.push = -(i * 0.5 + k * 0.5);
      O.rays.material.opacity = 0.3 + i * 0.15 + k * 0.15; O.rays.scale.setScalar(1 + i * 0.3 + k * 0.3); O.raySpin = 0.8 + i * 0.8;
      cur.slot.style.transform = `scale(${(1 + i * 0.04 + k * 0.04).toFixed(3)})`;
      if (Math.random() < 0.8) { const a = Math.random() * Math.PI * 2, rr = 3 + Math.random() * 2; O.burst.emit(Math.cos(a) * rr, Math.sin(a) * rr, 0.5, -Math.cos(a) * 3, -Math.sin(a) * 3, 0, Math.random() < 0.5 ? c : '#fff4c8', 14 + Math.random() * 16, 0.9, 0); }
    }, easeIn);
    SFX.boom();
  }
  cur.fl.classList.remove('shake');
  O.shake = 0; O.ring.material.opacity = 0;
}
function primeAfterGlow(O, cur) {
  const pc = primeColor(cur.rv.c);
  [PRIME_COL, '#f2e6b0', pc].forEach((c, i) => wait(200 + i * 300).then(() => {
    flash(0.35, 420, c); vibrate([20, 20, 40]);
    for (let n = 0; n < 36; n++) { const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 7; O.burst.emit(0, 0.2, 1, Math.cos(a) * sp, Math.sin(a) * sp, Math.random() * 2, c, 12 + Math.random() * 18, 1.2 + Math.random(), -0.5); }
    O.ring.material.color.set(c); tween(0.9, k => { O.ring.scale.setScalar(0.6 + k * 7); O.ring.material.opacity = (1 - k) * 0.85; }, easeOut);
  }));
  O.raySpin = 0.6;
}
async function ultBuildUp(O, cur) {
  const fl = cur.fl, phases = ['#9ad4ff', '#ff5ae0', '#ff8a2a'];
  tween(0.8, k => { O.amb.intensity = lerp(0.2, 0.04, k); O.key.intensity = lerp(1.3, 0.08, k); });
  SFX.riser(4.4);
  fl.classList.add('shake'); document.body.classList.add('quake');
  for (let i = 0; i < 3; i++) {
    const c = phases[i];
    O.rays.material.color.set(c); O.glow.material.color.set(c);
    flash(0.6, 420, c); vibrate(40);
    for (let n = 0; n < 50; n++) O.burst.emit((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 5, 0.5, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, Math.random() * 2, c, 12 + Math.random() * 18, 1.2, 0);
    await tween(1.35, k => {
      O.shake = 0.05 + i * 0.04 + k * 0.03; O.push = -(i * 0.55 + k * 0.55);
      O.rays.material.opacity = 0.35 + i * 0.15 + k * 0.15; O.rays.scale.setScalar(1 + i * 0.35 + k * 0.35); O.raySpin = 1 + i * 1.2;
      cur.slot.style.transform = `scale(${(1 + i * 0.05 + k * 0.05).toFixed(3)})`;
      if (Math.random() < 0.9) O.burst.emit((Math.random() - 0.5) * 7, -3, 0.5, (Math.random() - 0.5) * 2, 4 + Math.random() * 5, 0, c, 20 + Math.random() * 24, 1.3, -1);
    }, easeIn);
    SFX.boom();
  }
  fl.classList.remove('shake'); document.body.classList.remove('quake');
  O.shake = 0;
}
function ultAfterShock(O) {
  const cols = ['#9ad4ff', '#ff5ae0', '#ff8a2a'];
  cols.forEach((c, i) => wait(250 + i * 380).then(() => {
    flash(0.5, 500, c); SFX.boom(); vibrate([30, 20, 60]);
    for (let n = 0; n < 50; n++) { const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 9; O.burst.emit(0, 0.2, 1, Math.cos(a) * sp, Math.sin(a) * sp, Math.random() * 2, c, 12 + Math.random() * 22, 1.4 + Math.random(), -0.5); }
    O.ring.material.color.set(c); tween(1, k => { O.ring.scale.setScalar(0.6 + k * 9); O.ring.material.opacity = (1 - k) * 0.95; }, easeOut);
  }));
  O.rainbow = true; O.raySpin = 0.8;
}
async function nextCard(O) {
  const cur = O.cur;
  if (!cur || O.state !== 'shown') return;
  O.state = 'moving';
  cur.slot.classList.remove('punch');
  $('#revInfo').className = 'reveal-info';
  $('#banner').classList.remove('go');
  SFX.whoosh();
  tween(0.4, k => { O.rays.material.opacity *= (1 - k); O.push = lerp(O.push || 0, 0, k); O.raySpin = 0; });
  O.glowOn = 0; O.glow.material.opacity = 0;
  cur.slot.style.transition = 'transform .4s ease-in, opacity .4s';
  cur.slot.style.transform = 'translateY(60vh) scale(.25)'; cur.slot.style.opacity = '0';
  const mini = cardEl(cur.rv.inst, { w: Math.min(60, GFX.w / 7), lite: true });
  $('#tray').appendChild(mini);
  await wait(380);
  O.cur = null;
  O.ci++;
  if (O.ci >= O.res.reveal.length && O.res.lucky && !O.res.luckyShown) {
    O.res.luckyShown = true;
    const L = O.res.lucky;
    if (L.kind === 'card') { L.rv.lucky = true; O.res.reveal.push(L.rv); SFX.pop(); }
    else { const b = $('#banner'); b.textContent = `LUCKY BONUS! +${fmt(L.coins)}`; b.style.color = '#ffd36a'; b.style.textShadow = '0 0 30px #ffd36a, 0 4px 0 rgba(0,0,0,.5)'; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); SFX.win(); coinShower(24); popText(`+${fmt(L.coins)} coins`, 'val'); await wait(isFast() ? 500 : 1500); }
  }
  presentCard(O);
}
function summary(O) {
  O.state = 'summary';
  $('#openHint').style.opacity = 0;
  $('#stage').innerHTML = ''; $('#tray').innerHTML = '';
  const s = $('#s-open');
  const box = el('div', 'summary');
  const fin = rewardFinish(O), profit = fin.value - fin.paid, fast = isFast();
  autoSellDups(O.res.reveal);
  const hud = $('#rwHud'); if (hud) hud.classList.add('done');
  document.querySelectorAll('#s-open .fastbtn').forEach(b => { b.style.display = 'none'; });
  document.querySelectorAll('#s-open .rw-pop, #s-open .rw-dust').forEach(n => n.remove());
  const w = Math.min(150, Math.floor((GFX.w - 80) / 5.5), Math.floor((GFX.h - 330) / 1.4));
  box.innerHTML = `<div class="sum-head"><h2 class="title">Your pull</h2><div class="pgrade g${fin.grade}${fast ? '' : ' land'}"><span>Pack grade</span><b>${fin.grade}</b></div></div>
    <div class="profit ${fin.paid && profit > 0 ? 'up' : ''}${fast ? '' : ' land'}">${fin.paid ? (profit > 0 ? `PROFIT +${fmt(profit)}!` : `Value ${fmt(fin.value)}`) : `Value ${fmt(fin.value)}`}<small>${fin.paid && profit > 0 ? `pack value ${fmt(fin.value)} · price ${fmt(fin.paid)}` : fin.paid ? 'pack value' : 'a free pack'}</small></div>
    <div class="sum-cards" id="sumCards"></div><div class="sub" id="sumInfo"></div><div class="bar" id="sumBtns" style="justify-content:center"></div>`;
  if (fin.paid && profit > 0) { setTimeout(() => { coinShower(fast ? 12 : 30); SFX.win(); }, fast ? 50 : 450); }
  else if (fin.grade === 'S' || fin.grade === 'A') SFX.chime(3);
  s.appendChild(box);
  const sc = box.querySelector('#sumCards');
  let total = 0;
  const bestI = O.res.reveal.reduce((bi, rv, i, a) => (rRank(rv.r) > rRank(a[bi].r) || (rv.r === a[bi].r && rv.v > a[bi].v) ? i : bi), 0);
  O.res.reveal.forEach((rv, i) => {
    const live = instByUid(rv.inst.uid);
    total += live ? cardValue(live) : 0;
    const d = el('div', 'sum-card' + (i === bestI && !fast && O.res.reveal.length > 1 ? ' best' : ''));
    d.dataset.uid = rv.inst.uid;
    d.style.animationDelay = (i * 0.07) + 's';
    const card = cardEl(rv.inst, { w: Math.max(70, w), lite: true });
    card.onclick = () => openInspect(rv.inst.uid);
    d.appendChild(card);
    if (rv.isNew) d.appendChild(el('span', 'newc', 'NEW'));
    d.appendChild(el('div', 'slabel', `${esc(rv.c.name)}<br><span style="color:var(--gold)">${coinTxt(live ? cardValue(live) : rv.v)}</span>`));
    sc.appendChild(d);
  });
  const nNew = O.res.reveal.filter(r => r.isNew).length, disc = O.res.reveal.reduce((a, r) => a + (r.bonus || 0), 0);
  if (disc) box.querySelector('#sumInfo').insertAdjacentElement('beforebegin', el('div', 'discline', `Discovery bonus <b>+${fmt(disc)}</b> coins for ${nNew} new card${nNew > 1 ? 's' : ''}`));
  box.querySelector('#sumInfo').innerHTML = `Pack value <b style="color:var(--gold)">${fmt(total)}</b> · ${nNew} new · ${Object.keys(S.seen).length} / ${CARDS.length} discovered · Legendary+ guaranteed within ${PITY - S.pity} packs`;
  const btns = box.querySelector('#sumBtns');
  const dups = O.res.reveal.filter(rv => !rv.isNew && instByUid(rv.inst.uid));
  if (dups.length) {
    const v = dups.reduce((a, rv) => a + cardValue(rv.inst), 0);
    const b = el('button', 'btn teal', `Sell ${dups.length} duplicate${dups.length > 1 ? 's' : ''} (${fmt(v)})`);
    b.onclick = () => { let t = 0; for (const rv of dups) t += sellCard(rv.inst.uid); SFX.coin(); coinShower(16); toast(`+${fmt(t)} coins`, 'coin'); b.remove(); };
    btns.appendChild(b);
  }
  const same = S.items.find(i => i.prod === O.item.prod && i.theme === O.item.theme) || S.items[0];
  if (same) { const b = el('button', 'btn gold keepbtn', `Open next (${S.items.length})`); b.onclick = () => { SFX.click(); openPack(same); }; btns.appendChild(b); }
  else { const b = el('button', 'btn gold keepbtn', 'Store'); b.onclick = () => { SFX.click(); go('store'); }; btns.appendChild(b); }
  const b2 = el('button', 'btn', 'Collection'); b2.onclick = () => { SFX.click(); go('coll'); };
  const b3 = el('button', 'btn keepbtn', 'Done'); b3.onclick = () => { SFX.click(); go('hub'); };
  btns.append(b2, b3);
  sellAllButton(btns, box, O.res.reveal, () => { const sb = btns.querySelector('.keepbtn'); if (sb && same) sb.textContent = `Open next (${S.items.length})`; });
  checkAchToasts();
}

/* ---------- boxes: big products arrive as a 3D box that opens to show its packs ---------- */
/* premium box faces: brushed foil in the tier's metal with embossed scales and filigree; the front carries the pack
   art and the count, the lid top the logo and the clan emblem */
function boxFoilCanvas(prodId, theme, n, face) {
  const P = prodOf(prodId), tier = P.tier || 0, T = TIER_STYLE[tier], clan = theme && theme !== 'mixed' ? CAT[theme] : null;
  const W = 512, cv = document.createElement('canvas'); cv.width = cv.height = W;
  const x = cv.getContext('2d'), R = rng(hashStr(prodId + theme + face));
  const base = tier === 8 ? '#1a0838' : tier === 7 ? '#5a8ad8' : tier === 6 ? '#0e0a12' : tier === 5 ? '#2a0a10' : tier === 4 ? '#c8962e' : tier === 3 ? '#6a3aa8' : tier === 2 ? '#2a5aa8' : tier === 1 ? '#2a8a5a' : '#8a929e';
  const metal = tier === 8 ? '#e8c8ff' : tier === 7 ? '#e0f8ff' : tier === 6 ? '#f2c046' : tier === 5 ? '#e8a040' : tier === 4 ? '#fff0b0' : tier === 3 ? '#e8d0ff' : tier === 2 ? '#d8ecff' : tier === 1 ? '#d8fff0' : '#eef2f6';
  x.fillStyle = metalGrad(x, 0, 0, W, W, base, tier >= 4); x.fillRect(0, 0, W, W);
  x.globalAlpha = 0.5; x.fillStyle = mix(base, '#000000', 0.25); x.fillRect(0, 0, W, W); x.globalAlpha = 1;
  for (let i = 0; i < 220; i++) { x.strokeStyle = `rgba(255,255,255,${0.02 + R() * 0.06})`; x.lineWidth = 1 + R() * 1.5; const o = R() * W * 2 - W; x.beginPath(); x.moveTo(o, 0); x.lineTo(o + W, W); x.stroke(); }
  coverScales(x, W, W, metal, 0.1 + tier * 0.03);
  x.save(); x.globalCompositeOperation = 'screen';
  for (let i = -3; i < 6; i++) { const bx = i * W * 0.3, g = x.createLinearGradient(bx, 0, bx + W * 0.6, W); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, hexA(['#ff6ad8', '#ffe36a', '#6affc8', '#6ad8ff', '#b88aff'][(i + 9) % 5], 0.05 + tier * 0.025)); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, W); }
  x.restore();
  x.strokeStyle = metalGrad(x, 0, 0, W, W, metal, true); x.lineWidth = 14 + tier * 3; x.strokeRect(14, 14, W - 28, W - 28);
  x.lineWidth = 3; x.strokeStyle = hexA(metal, 0.8); x.strokeRect(40 + tier * 2, 40 + tier * 2, W - 80 - tier * 4, W - 80 - tier * 4);
  if (T.gems) for (const [gx, gy] of [[36, 36], [W - 36, 36], [36, W - 36], [W - 36, W - 36]]) gem(x, gx, gy, 14 + tier, T.glow || P.col);
  if (tier === 5) { x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(255,110,40,0.7)'; x.lineWidth = 3; for (let i = 0; i < 9; i++) { let px = R() * W, py = R() * W; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (R() - 0.5) * 70; py += (R() - 0.5) * 70; x.lineTo(px, py); } x.stroke(); } x.restore(); }
  tierDecor(x, W, W, tier, R);
  boxFaceDetail(x, W, P, tier, clan, metal, base, n, face, R);
  if (face === 'front') {
    const pk = packCached(prodId, theme), ph = W * 0.7, pw = ph * pk.width / pk.height;
    x.save(); x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 24; x.drawImage(pk, W / 2 - pw / 2, W * 0.07, pw, ph); x.restore();
    metalText(x, `${n} PACKS`, W / 2, W * 0.92, W * 0.11, W * 0.8, metal);
    boxBadge(x, W, n, metal, tier);
  } else if (face === 'top') {
    medallion(x, W / 2, W * 0.42, W * 0.16, clan, metal, tier);
    metalText(x, 'DRAGON PACKS', W / 2, W * 0.78, W * 0.12, W * 0.8, metal, FONT_L);
  }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  return t;
}
function beamTexture() {
  if (FX_TEX.beam) return FX_TEX.beam;
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256;
  const x = cv.getContext('2d');
  for (let px = 0; px < 128; px += 2) { const d = Math.abs(px - 64) / 64, a = Math.pow(1 - d, 2.2); const g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.5, `rgba(255,255,255,${a * 0.35})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px, 0, 2, 256); }
  return (FX_TEX.beam = new THREE.CanvasTexture(cv));
}
/* the box: a foil-wrapped box with a ribbon strap and glowing seams. It lands with a thud, then three taps open it:
   the strap snaps, the lid bulges and lifts with light pouring out, and the lid blasts off as the packs burst up and land
   in a grid you can tap. Every box behaves the same whatever is inside; the box of 10 is bigger and heavier. */
async function openBox(item) {
  go('open');
  const O = SC.all.open;
  cleanupOpen(O);
  const packs = openBoxItem(item);
  const P = prodOf(item.prod), NB = item.n || 5;
  const s = $('#s-open');
  s.innerHTML = `<div class="open-top"><button class="back" id="openBack" aria-label="Leave">‹</button><span class="tag" style="padding:6px 12px;background:rgba(10,8,24,.75)">${esc(boxName(P, NB))}</span><span class="grow" style="flex:1"></span><button class="btn small" id="boxSkip">Skip</button></div><div class="big-banner" id="banner"></div><div class="open-hint" id="openHint">Hold the box to charge it, or tap to snap the strap</div>`;
  $('#openBack').onclick = () => { SFX.back(); go('packs'); };
  setOpenTheme(O, item.theme);
  O.item = item;
  const tier = P.tier || 0, TS = TIER_STYLE[tier], big = NB >= 10, bs = big ? 1.3 : 1;
  const lc = '#fff0d0', strapCol = tier === 8 ? '#8a4aff' : tier === 7 ? '#8ad8ff' : tier === 6 ? '#f2c046' : tier === 5 ? '#c8202a' : tier === 4 ? '#7a1a8a' : tier === 3 ? '#f2c046' : tier === 2 ? '#e8e8f4' : tier === 1 ? '#f2c046' : '#c83a4a';
  const env = envMap(), texs = [], mats = [], geos = [];
  const tex = f => { const t = boxFoilCanvas(item.prod, item.theme, NB, f); texs.push(t); return t; };
  const mat = o => { const m = new THREE.MeshStandardMaterial(Object.assign({ envMap: env }, o)); mats.push(m); return m; };
  const geo = g => { geos.push(g); return g; };
  const foilO = { metalness: 0.7, roughness: tier >= 4 ? 0.24 : 0.34, envMapIntensity: 0.5 + tier * 0.08 };
  const sideM = mat(Object.assign({ map: tex('side') }, foilO)), frontM = mat(Object.assign({ map: tex('front') }, foilO, { metalness: 0.55 })), topM = mat(Object.assign({ map: tex('top') }, foilO, { metalness: 0.6 })), darkM = mat({ color: new THREE.Color('#140c1a').convertSRGBToLinear(), roughness: 0.9, envMapIntensity: 0.1 });
  const glowIn = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe6b0'), toneMapped: false }); mats.push(glowIn);
  const strapM = mat({ color: new THREE.Color(strapCol).convertSRGBToLinear(), roughness: 0.5, metalness: 0.3, envMapIntensity: 0.4, emissive: new THREE.Color(strapCol).convertSRGBToLinear(), emissiveIntensity: 0.08 });
  const goldM = mat({ color: new THREE.Color(tier >= 3 ? '#f2c046' : '#d8dce4').convertSRGBToLinear(), roughness: 0.2, metalness: 1, envMapIntensity: 0.8, emissive: new THREE.Color(tier === 5 ? '#ff5a1a' : '#000000'), emissiveIntensity: 0.4 });
  const BW = 2.6 * bs, BH = 1.6 * bs, BD = 2.0 * bs, LH = 0.5 * bs, LW = BW * 1.05, LD = BD * 1.07;
  const g = new THREE.Group(), lid = new THREE.Group(), straps = new THREE.Group();
  const backM = mat(Object.assign({ map: tex('back') }, foilO));
  /* the box is open-topped: a lined interior with card dividers and the packs standing in their slots, under the lid */
  const hideM = new THREE.MeshBasicMaterial({ visible: false }); mats.push(hideM);
  const body = new THREE.Mesh(geo(new THREE.BoxGeometry(BW, BH, BD)), [sideM, sideM, hideM, darkM, frontM, backM]);
  const wall = 0.07 * bs, IW = BW - 2 * wall, ID = BD - 2 * wall, IH = BH * 0.82, floorY = BH / 2 - IH;
  const lineM = mat({ color: new THREE.Color(dk(TS.base[2], 0.45)).convertSRGBToLinear(), roughness: 1, metalness: 0, envMapIntensity: 0.12, side: THREE.BackSide, emissive: new THREE.Color(lc), emissiveIntensity: 0.05 });
  const inner = new THREE.Mesh(geo(new THREE.BoxGeometry(IW, IH, ID)), lineM); inner.position.y = BH / 2 - IH / 2 + 0.002; g.add(inner);
  for (const [w, d, x, z] of [[BW, wall, 0, BD / 2 - wall / 2], [BW, wall, 0, -BD / 2 + wall / 2], [wall, ID, BW / 2 - wall / 2, 0], [wall, ID, -BW / 2 + wall / 2, 0]]) { const r = new THREE.Mesh(geo(new THREE.BoxGeometry(w, 0.03 * bs, d)), goldM); r.position.set(x, BH / 2, z); g.add(r); }
  const rowsN = NB >= 10 ? 2 : 1, perRowN = Math.ceil(NB / rowsN), slotW = IW / perRowN, divM = mat({ color: new THREE.Color(lt(TS.base[1], 0.25)).convertSRGBToLinear(), roughness: 0.7, metalness: 0.1, envMapIntensity: 0.3 });
  for (let k = 1; k < perRowN; k++) { const d = new THREE.Mesh(geo(new THREE.BoxGeometry(0.018 * bs, IH * 0.62, ID)), divM); d.position.set(-IW / 2 + k * slotW, floorY + IH * 0.31, 0); g.add(d); }
  if (rowsN > 1) { const d = new THREE.Mesh(geo(new THREE.BoxGeometry(IW, IH * 0.62, 0.018 * bs)), divM); d.position.set(0, floorY + IH * 0.31, 0); g.add(d); }
  const floorGlow = new THREE.Mesh(geo(new THREE.PlaneGeometry(IW, ID)), new THREE.MeshBasicMaterial({ map: glowTexture(), color: new THREE.Color(lc), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); mats.push(floorGlow.material);
  floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.y = floorY + 0.01; g.add(floorGlow);
  const slotTex = new THREE.CanvasTexture(packCached(item.prod, item.theme)); slotTex.encoding = THREE.sRGBEncoding; texs.push(slotTex);
  const slotM = mat({ map: slotTex, roughness: 0.45, metalness: 0.25, envMapIntensity: 0.6, side: THREE.DoubleSide });
  const ph = Math.min(IH * 0.92, slotW * 0.8 * 1.59), slotG = geo(new THREE.PlaneGeometry(ph / 1.59, ph)), slots = [];
  for (let i = 0; i < packs.length; i++) { const row = Math.floor(i / perRowN) % rowsN, col = i % perRowN, m = new THREE.Mesh(slotG, slotM); m.position.set(-IW / 2 + (col + 0.5) * slotW, BH / 2 - 0.06 * bs - ph / 2, rowsN > 1 ? (row ? -ID / 4 : ID / 4) : 0); m.rotation.x = -0.12; g.add(m); slots.push(m); }
  /* Titan boxes are treasure chests: a domed lid over a short band */
  const domed = P.id === 'titan', band = domed ? LH * 0.45 : LH, domeH = LH * 1.15;
  const lidM = new THREE.Mesh(geo(new THREE.BoxGeometry(LW, band, LD)), [sideM, sideM, topM, darkM, sideM, sideM]);
  lid.add(lidM); lid.position.y = BH / 2 + LH / 2 - 0.05 * bs;
  if (domed) {
    lidM.position.y = -LH / 2 + band / 2;
    const dome = new THREE.Mesh(geo(new THREE.CylinderGeometry(LD / 2, LD / 2, LW, 40, 1, false, 0, Math.PI)), [topM, sideM, sideM]);
    dome.rotation.z = Math.PI / 2; dome.scale.x = domeH / (LD / 2); dome.position.y = -LH / 2 + band; lid.add(dome);
  }
  const domeBase = lid.position.y - LH / 2 + band, lidTop = domed ? domeBase + domeH : lid.position.y + LH / 2, sw = 0.34 * bs, st = 0.035 * bs;
  const strap = (w, h, d, x, y, z) => { const m = new THREE.Mesh(geo(new THREE.BoxGeometry(w, h, d)), strapM); m.position.set(x, y, z); straps.add(m); return m; };
  if (domed) {
    const arc = new THREE.Mesh(geo(new THREE.CylinderGeometry(LD / 2 + st, LD / 2 + st, sw, 40, 1, true, 0, Math.PI)), strapM);
    arc.rotation.z = Math.PI / 2; arc.scale.x = (domeH + st) / (LD / 2 + st); arc.position.y = domeBase; straps.add(arc);
    strap(LW + 2 * st, st, sw, 0, lidTop + st / 2, 0);
    for (const sz of [1, -1]) strap(sw, domeBase + BH / 2, st, 0, (domeBase - BH / 2) / 2, sz * (LD / 2 + st / 2));
  } else {
    strap(sw, st, LD + 2 * st, 0, lidTop + st / 2, 0); strap(LW + 2 * st, st, sw, 0, lidTop + st / 2, 0);
    for (const sz of [1, -1]) strap(sw, lidTop + BH / 2, st, 0, (lidTop - BH / 2) / 2, sz * (LD / 2 + st / 2));
  }
  for (const sx of [1, -1]) strap(st, lidTop + BH / 2, sw, sx * (LW / 2 + st / 2), (lidTop - BH / 2) / 2, 0);
  const clasp = new THREE.Mesh(geo(new THREE.TorusGeometry(0.16 * bs, 0.06 * bs, 10, 24)), goldM); clasp.rotation.x = Math.PI / 2; clasp.position.y = lidTop + st + 0.05 * bs; straps.add(clasp);
  const bow = new THREE.Mesh(geo(new THREE.SphereGeometry(0.11 * bs, 14, 10)), goldM); bow.position.y = lidTop + st + 0.09 * bs; straps.add(bow);
  if (tier >= 2) for (const cx of [1, -1]) for (const cz of [1, -1]) for (const cy of [-BH / 2, BH / 2 - 0.05 * bs]) { const c = new THREE.Mesh(geo(new THREE.BoxGeometry(0.16 * bs, 0.16 * bs, 0.16 * bs)), goldM); c.position.set(cx * BW / 2, cy, cz * BD / 2); g.add(c); }
  /* glowing seams where lid meets box */
  const seamM = new THREE.MeshBasicMaterial({ color: new THREE.Color(TS.glow || '#ffe6b0'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.25, toneMapped: false }); mats.push(seamM);
  const sy = BH / 2 - 0.04 * bs, seams = [];
  for (const [w, d, x, z] of [[LW + 0.04, 0.05, 0, LD / 2], [LW + 0.04, 0.05, 0, -LD / 2], [0.05, LD + 0.04, LW / 2, 0], [0.05, LD + 0.04, -LW / 2, 0]]) { const m = new THREE.Mesh(geo(new THREE.BoxGeometry(w, 0.05 * bs, d)), seamM); m.position.set(x, sy, z); g.add(m); seams.push(m); }
  const add = (m) => { const mm = new THREE.MeshBasicMaterial(Object.assign({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, toneMapped: false }, m)); mats.push(mm); return mm; };
  const leak = new THREE.Mesh(geo(new THREE.PlaneGeometry(1, 1)), add({ map: glowTexture(), color: new THREE.Color(lc) }));
  leak.position.set(0, sy, LD / 2 + 0.06); leak.scale.set(LW * 1.3, 0.5 * bs, 1); g.add(leak);
  const beam = new THREE.Mesh(geo(new THREE.PlaneGeometry(1, 1)), add({ map: beamTexture(), color: new THREE.Color(lc), side: THREE.DoubleSide }));
  g.add(body, lid, straps); g.position.y = -0.7; g.rotation.set(0.38, -0.52, 0);
  O.scene.add(g, beam);
  if (big) O.push = 0.7;
  const push0 = O.push || 0;
  const smallTex = new THREE.CanvasTexture(packCached(item.prod, item.theme)); smallTex.encoding = THREE.sRGBEncoding; texs.push(smallTex);
  const pm8 = mat({ map: smallTex, roughness: 0.45, metalness: 0.25, envMapIntensity: 0.7, side: THREE.DoubleSide });
  const pg = geo(new THREE.PlaneGeometry(0.9, 1.43));
  const packMeshes = packs.map(it => { const pm = new THREE.Mesh(pg, pm8); pm.visible = false; if (it.bonus) { const st = bonusSticker(pm); st.scale.setScalar(PH / 1.4 > 0 ? 1 : 1); } O.scene.add(pm); return pm; });
  const flying = [];
  O.boxCleanup = () => { O.scene.remove(g, beam); packMeshes.forEach(p => O.scene.remove(p)); flying.forEach(f => O.scene.remove(f.m)); geos.forEach(x => x.dispose()); mats.forEach(x => x.dispose()); texs.forEach(x => x.dispose()); };
  const live = () => O.item === item && O.boxCleanup;
  const hint = t => { const h = $('#openHint'); if (h) { h.innerHTML = t; h.style.opacity = t ? 1 : 0; } };
  const punch = (amt, dur) => tween(dur, k => { O.push = push0 - amt * Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k * 0.4); }, easeOut).then(() => { O.push = push0; });
  const impact = (op, ms, stop) => { flash(op, ms, '#fff6e0'); O.hitstop = stop || 0.06; };
  SFX.whoosh();
  await tween(0.5, k => { g.position.y = -0.7 + (1 - k) * 6; }, easeIn);
  SFX.thud(big); vibrate(big ? 50 : 30);
  dustPuff(O, 0, -0.7 - BH / 2, big ? 26 : 16, bs);
  O.shake = REDUCED ? 0 : big ? 0.12 : 0.07;
  await tween(0.3, k => { const q = Math.sin(k * Math.PI) * (1 - k) * (big ? 0.16 : 0.1); g.scale.set(1 + q * 0.6, 1 - q, 1 + q * 0.6); O.shake *= 0.82; }, easeOut);
  g.scale.set(1, 1, 1); O.shake = 0;
  if (!live()) return;
  O.state = 'box';
  let bump = 0;
  /* hold to charge: cracks of light spread over the box and it trembles; let go when it is full and the lid blows off */
  const crackM = new THREE.MeshBasicMaterial({ color: new THREE.Color(lc), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); mats.push(crackM);
  const cracks = [];
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(geo(new THREE.PlaneGeometry(1, 0.035 * bs)), crackM); m.position.set((Math.random() - 0.5) * BW * 0.8, (Math.random() - 0.5) * BH * 0.7, BD / 2 + 0.012); m.rotation.z = (Math.random() - 0.5) * 2.6; m.userData.len = (0.35 + Math.random() * 0.6) * BW * 0.5; m.scale.x = 0.001; g.add(m); cracks.push(m); }
  O.boxCharge = k => {
    ART.hold = performance.now() + 300;
    O.charge = k; crackM.opacity = Math.min(1, k * 1.3);
    cracks.forEach((m, i) => { m.scale.x = Math.max(0.001, m.userData.len * Math.min(1, k * 1.4 - i * 0.06)); });
    seamM.opacity = Math.min(1, 0.25 + k * 0.75); leak.material.opacity = k * 0.6;
    g.position.x = REDUCED ? 0 : (Math.random() - 0.5) * 0.05 * k;
    if (k > 0 && !O.chargeSnd) { O.chargeSnd = true; SFX.riser(1.2); SFX.rumble(1.2, 0.25); }
    if (k >= 1 && !O.chargeFull) { O.chargeFull = true; vibrate(30); SFX.crinkle(1); hint('Let go!'); }
    if (k === 0) { O.chargeSnd = false; O.chargeFull = false; g.position.x = 0; }
  };
  O.boxIdle = t => { g.rotation.y = -0.52 + Math.sin(t * 1.3) * 0.05; g.position.y = -0.7 + Math.abs(Math.sin(t * 2.4)) * 0.02 * (1 - bump); seamM.opacity = Math.min(1, seamM.opacity * 0.9 + (0.22 + 0.08 * Math.sin(t * 3) + bump) * 0.1); };
  /* tap 1: the strap snaps with a twang and light cracks out of the seams */
  const snap = async () => {
    hint(''); SFX.twang(); vibrate(25); impact(0.25, 220, 0.05); punch(0.25, 0.35);
    for (const m of [...straps.children]) { O.scene.attach(m); const d = new THREE.Vector3().copy(m.position).sub(g.position); d.y = 0; d.normalize(); flying.push({ m, vx: d.x * (2.6 + Math.random() * 2), vy: 1.6 + Math.random() * 2.2, vz: d.z * 1.6 - 1.6, sx: (Math.random() - 0.5) * 10, sz: (Math.random() - 0.5) * 10 }); }
    O.boxAnim = dt => { for (const f of flying) { f.vy -= 9 * dt; f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; f.m.position.z += f.vz * dt; f.m.rotation.x += f.sx * dt; f.m.rotation.z += f.sz * dt; f.m.scale.multiplyScalar(Math.max(0, 1 - dt * 0.9)); } };
    bump = 0.5;
    for (let n = 0; n < 24; n++) O.burst.emit((Math.random() - 0.5) * LW, g.position.y + sy, 1, (Math.random() - 0.5) * 3, Math.random() * 2, 1 + Math.random(), lc, 10 + Math.random() * 10, 0.6 + Math.random() * 0.4, -1);
    await tween(0.35, k => { leak.material.opacity = 0.9 * Math.sin(Math.PI * Math.min(1, k * 1.4)) + 0.25 * k; lid.position.y = BH / 2 + LH / 2 - 0.05 * bs + Math.sin(k * Math.PI) * 0.06 * bs; }, easeOut);
    hint('Tap again to lift the lid');
  };
  /* tap 2: the lid bulges and lifts, light pours out and the box rumbles */
  const lift = async () => {
    hint(''); SFX.rumble(0.5, big ? 0.4 : 0.3); SFX.lid(); vibrate([20, 20, 40]); impact(0.18, 260, 0.04); punch(0.35, 0.45);
    bump = 1;
    beam.position.set(g.position.x, g.position.y + sy + 1.4 * bs, -0.3); beam.scale.set(LW * 1.1, 2.6 * bs, 1);
    const y0 = lid.position.y;
    await tween(0.45, k => { lid.position.y = y0 + easeBack(k) * 0.32 * bs; lid.scale.set(1 + Math.sin(k * Math.PI) * 0.06, 1 + Math.sin(k * Math.PI) * 0.12, 1 + Math.sin(k * Math.PI) * 0.06); lid.rotation.z = Math.sin(k * Math.PI * 3) * 0.04 * (1 - k); g.position.x = REDUCED ? 0 : (Math.random() - 0.5) * 0.04 * (1 - k); leak.material.opacity = 0.6 + k * 0.4; beam.material.opacity = k * 0.6; O.rays.material.opacity = k * 0.2; if (Math.random() < 0.5) O.burst.emit((Math.random() - 0.5) * LW, g.position.y + sy + 0.2, 0.8, (Math.random() - 0.5), 2 + Math.random() * 2, 0.5, lc, 10 + Math.random() * 12, 0.8, -0.5); }, easeOut);
    g.position.x = 0; lid.scale.set(1, 1, 1);
    hint('Tap to blast it open!');
  };
  /* tap 3: the lid blasts off and spins away, the packs burst up in an arc, spin, and land in a grid with a tick each */
  const blast = async () => {
    hint(''); O.state = 'boxopen';
    SFX.thud(big); SFX.boom(); SFX.whoosh(); SFX.puff(); vibrate([40, 30, 80]);
    impact(0.7, 420, 0.08); punch(0.6, 0.7);
    O.rays.material.color.set(lc); O.rays.material.opacity = 0.45;
    fxEmit(O.burst, 'motes', 'burst', 0, g.position.y + sy, 0.6, big ? 90 : 70);
    fxEmit(O.conf, 'confetti', 'burst', 0, g.position.y + sy, 0.6, big ? 50 : 36);
    fxEmit(O.P, O.fx, 'burst', 0, g.position.y + sy, 0.6, 40);
    dustPuff(O, 0, g.position.y + sy, big ? 24 : 16, bs);
    for (let i = 0; i < (big ? 18 : 12); i++) O.conf.emit((Math.random() - 0.5) * LW, g.position.y + sy, 0.5, (Math.random() - 0.5) * 4, 3 + Math.random() * 3, 0.5 + Math.random() * 1.5, ['#fff6f0', '#ffe8f4', '#f0f6ff', tier >= 4 ? '#ffe9b0' : '#e8fff4'][i % 4], 26 + Math.random() * 18, 2.2 + Math.random(), -2.2);
    const ly = lid.position.y, spin = Math.random() < 0.5 ? 1 : -1;
    tween(0.7, k => { lid.position.y = ly + k * 7; lid.position.z = -k * 3; lid.position.x = spin * k * 1.5; lid.rotation.x = -k * 5; lid.rotation.z = spin * k * 3; beam.material.opacity = 0.6 + Math.sin(k * Math.PI) * 0.4; leak.material.opacity = 1 - k; }, easeOut);
    const n = packs.length, narrow = O.viewW < O.viewH;
    const perRow = narrow ? (n === 5 ? 3 : Math.min(n, 4)) : (n <= 6 ? n : 5), rows = Math.ceil(n / perRow), sp = Math.min(1.0, O.viewW * 0.9 / perRow, O.viewH * 0.62 / (rows * 1.55));
    const gridP = packMeshes.map((pm, i) => { const row = Math.floor(i / perRow), col = i % perRow, cnt = Math.min(perRow, n - row * perRow); return { x: (col - (cnt - 1) / 2) * sp, y: 0.45 + ((rows - 1) / 2 - row) * 1.55 * sp, z: 1.2 }; });
    const top = g.position.y + sy, flyT = big ? 0.62 : 0.55, gap = big ? 0.055 : 0.075;
    O.gridP = gridP;
    packMeshes.forEach((pm, i) => wait(i * gap * 1000).then(() => {
      if (!live()) return;
      pm.visible = true; if (slots[i]) slots[i].visible = false;
      const q = gridP[i], peak = Math.max(q.y, 0.4) + 1.4 + Math.random() * 0.6, sx = (Math.random() - 0.5) * 0.6, turns = (1 + Math.floor(Math.random() * 2)) * (Math.random() < 0.5 ? 1 : -1);
      tween(flyT, k => { const a = Math.min(1, k); pm.position.set(lerp(sx, q.x, a), lerp(top, q.y, a) + Math.sin(a * Math.PI) * (peak - (top + q.y) / 2) * 0.9, lerp(0.3, q.z, a)); pm.rotation.set(Math.sin(a * Math.PI) * 0.4, (1 - a) * turns * Math.PI * 2, (1 - a) * turns * 0.5); pm.scale.setScalar(lerp(0.35, Math.min(1, sp), a)); }, easeOut).then(() => {
        if (!live()) return;
        SFX.tick(i); O.burst.emit(q.x, q.y - 0.7 * sp, q.z, 0, 0.6, 0.2, lc, 12, 0.4, 0);
        tween(0.18, k => { const b = Math.sin(k * Math.PI) * 0.07; pm.scale.set(Math.min(1, sp) * (1 + b), Math.min(1, sp) * (1 - b), 1); }).then(() => pm.scale.setScalar(Math.min(1, sp)));
      });
    }));
    await wait(Math.round(((n - 1) * gap + flyT + 0.2) * 1000));
    if (!live()) return;
    tween(0.45, k => { g.position.y = -0.7 - k * 5; beam.material.opacity *= 0.85; O.rays.material.opacity = 0.45 - k * 0.33; }, easeIn);
  };
  const steps = [snap, lift, blast];
  let taps = 0, busy = false, si = 0;
  await new Promise(res => {
    const run = async () => { if (busy) return; busy = true; while (taps > 0 && si < 3 && live()) { taps--; await steps[si++](); } busy = false; if (si >= 3) res(); };
    O.boxTap = () => { if (si + taps < 3) { taps++; run(); } };
    O.boxRelease = () => { crackM.opacity = 0; cracks.forEach(m => { m.visible = false; }); g.position.x = 0; taps = 3 - si; run(); };
    $('#boxSkip').onclick = () => { SFX.click(); taps = 3 - si; run(); };
  });
  O.boxTap = null; O.boxAnim = null; O.boxCharge = null; O.boxRelease = null; O.boxHoldT = 0;
  const sk = $('#boxSkip'); if (sk) sk.remove();
  if (packs.bag) { popText(`Bonus coin bag +${fmt(packs.bag)}`, 'val'); coinShower(20); }
  if (packs.some(p => p.bonus)) toast(`This box came with a Bonus Pack: five cards with ${packs.find(p => p.bonus).bonus === 'E' ? 'an Epic' : 'a Rare or Epic'} guaranteed.`, 'quest');
  if (!live()) return;
  for (const f of flying) O.scene.remove(f.m);
  const gridP = O.gridP;
  O.boxIdle = t => packMeshes.forEach((pm, i) => { if (pm.visible) pm.position.y = gridP[i].y + Math.sin(t * 2 + i * 0.7) * 0.025; });
  O.boxPick = (e, ray, v2) => {
    v2.set(e.clientX / GFX.w * 2 - 1, -(e.clientY / GFX.h) * 2 + 1);
    ray.setFromCamera(v2, O.camera);
    const hs = ray.intersectObjects(packMeshes.filter(m => m.visible), false);
    if (!hs.length) return;
    const it = packs[packMeshes.indexOf(hs[0].object)];
    if (it && S.items.includes(it)) { SFX.click(); openPack(it); }
  };
  hint(`${packs.length} packs ready · tap one to rip it open`);
  const row = el('div', 'bar'); row.id = 'boxBtns'; row.style.cssText = 'position:absolute;left:0;right:0;bottom:calc(64px + var(--safe-b));justify-content:center';
  const b0 = el('button', 'btn gold', 'Open the first pack'); b0.onclick = () => { SFX.click(); const it = packs.find(x => S.items.includes(x)); if (it) openPack(it); };
  const b1 = el('button', 'btn teal', `Open all ${packs.length}`); b1.onclick = () => { SFX.click(); openAllQuick(O, packs); };
  const b2 = el('button', 'btn', 'Back to packs'); b2.onclick = () => { SFX.click(); go('packs'); };
  row.append(b0, b1, b2);
  s.appendChild(row);
  O.state = 'boxdone';
  guideCheck();
}
/* open every pack from a box at once: the cards deal in, in random order, with a pause and a flash for each Legendary or
   Mythic. One pack from every box is always kept back to rip by hand. If a pack holds the Cataclysm card or turned into a
   God Pack, that is the one kept back, so the button never gives anything away. */
async function openAllQuick(O, packs) {
  const left = packs.filter(it => S.items.includes(it));
  if (!left.length) return;
  if (left.length === 1) return openPack(left[0]);
  const seen0 = Object.keys(S.seen).length;
  const rolled = left.map(it => ({ it, res: openPackItem(it) }));
  const special = rolled.find(x => x.res.god || x.res.reveal.some(rv => rv.r === TOP));
  const stop = special || rolled[Math.floor(Math.random() * rolled.length)];
  const all = [];
  for (const x of rolled) if (x !== stop) { all.push(...x.res.reveal); if (x.res.lucky && x.res.lucky.kind === 'card') all.push(x.res.lucky.rv); }
  const paid = rolled.filter(x => x !== stop).reduce((a, x) => a + packPaid(x.it), 0), fastAll = isFast();
  refreshCurrency();
  if (O.boxCleanup) { O.boxCleanup(); O.boxCleanup = null; }
  O.boxIdle = null; O.boxPick = null; O.state = 'summary';
  const s = $('#s-open');
  const btnRow = $('#boxBtns'); if (btnRow) btnRow.remove();
  $('#openHint').style.opacity = 0;
  const opened = rolled.length - 1;
  const box = el('div', 'summary allsum');
  box.innerHTML = `<h2 class="title">${opened} packs opened</h2><div class="sum-cards scroll" id="sumCards"></div><div class="sub" id="sumInfo"></div><div class="bar" id="sumBtns" style="justify-content:center"></div>`;
  s.appendChild(box);
  const sc = box.querySelector('#sumCards');
  const list = shuffle(Math.random, all.slice());
  const arts = list.map(rv => artURL(rv.c.id));
  const w = Math.max(54, Math.min(84, Math.floor((GFX.w - 60) / 10) - 8));
  let total = 0;
  for (let i = 0; i < list.length; i++) {
    if (O.state !== 'summary' || !box.isConnected) return;
    const rv = list[i], d = el('div', 'sum-card');
    d.dataset.uid = rv.inst.uid;
    const card = cardEl(rv.inst, { w, lite: true }); card.onclick = () => openInspect(rv.inst.uid);
    d.appendChild(card);
    if (rv.isNew) d.appendChild(el('span', 'newb', 'NEW'));
    sc.appendChild(d);
    total += rv.v;
    if (rv.r >= 4) {
      await Promise.race([arts[i], wait(1500)]);
      sc.scrollTop = sc.scrollHeight;
      flash(0.6, 500, rarityColor(rv.r)); SFX.reveal(rv.r); SFX.chime(rv.r); vibrate(40);
      const b = $('#banner'); if (b) { b.textContent = RAR[rv.r].name.toUpperCase() + '!'; b.style.color = rarityColor(rv.r); b.style.textShadow = `0 0 30px ${rarityColor(rv.r)}, 0 4px 0 rgba(0,0,0,.5)`; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
      for (let k = 0; k < 40; k++) O.burst.emit(0, 0.4, 1, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, Math.random() * 2, rv.r >= 5 ? hsl(Math.random() * 360, 95, 75) : rarityColor(rv.r), 9 + Math.random() * 14, 1 + Math.random(), -1);
      await wait(fastAll ? 220 : 700);
    } else if (rv.r === 3) { SFX.chime(3); await wait(fastAll ? 40 : 150); }
    else { SFX.tick(i * 22 / Math.max(1, list.length)); await wait(fastAll ? 12 : i < 10 ? 70 : 38); }
  }
  const nNew = list.filter(rv => rv.isNew).length;
  await boxFinale(O, box, list, paid, seen0);
  if (!box.isConnected) return;
  box.querySelector('#sumInfo').innerHTML = `Value <b style="color:var(--gold)">${fmt(total)}</b> · ${nNew} new · one pack kept back for you to rip`;
  const btns = box.querySelector('#sumBtns');
  { const b = el('button', 'btn gold keepbtn', 'Last pack: this one is yours to rip'); b.onclick = () => { SFX.click(); openPack(stop.it, stop.res); }; btns.appendChild(b); }
  const dups = list.filter(rv => !rv.isNew && instByUid(rv.inst.uid));
  if (dups.length) { const v = dups.reduce((a, rv) => a + cardValue(rv.inst), 0); const b = el('button', 'btn teal', `Sell ${dups.length} duplicates (${fmt(v)})`); b.onclick = () => { let t = 0; for (const rv of dups) t += sellCard(rv.inst.uid); SFX.coin(); toast(`+${fmt(t)} coins`, 'coin'); b.remove(); }; btns.appendChild(b); }
  const b2 = el('button', 'btn', 'Collection'); b2.onclick = () => { SFX.click(); go('coll'); };
  const b3 = el('button', 'btn keepbtn', 'Done'); b3.onclick = () => { SFX.click(); go(S.items.length ? 'packs' : 'hub'); };
  btns.append(b2, b3);
  sellAllButton(btns, box, list, null);
  checkAchToasts();
}
function packFrontSmall(prodId, theme) { return packCached(prodId, theme); }
/* how many packs Open all will open: boxes count as their packs plus their Bonus Pack */
function openAllCount() { return S.items.reduce((a, i) => a + (i.type === 'box' ? (i.n || 5) + ((i.n || 5) >= 5 ? 1 : 0) : 1), 0); }
/* a full spotlight inside the deal for the rarest pulls: the lights drop, the card shakes face down, turns, and its name
   lands under a banner. Tap or wait to carry on. */
function dealSpotlight(rv, god) {
  return new Promise(res => {
    const r = rv ? rv.r : 5, col = rv ? rarityColor(r) : '#ffd36a', fast = isFast() || REDUCED;
    const ov = el('div', 'dspot'); ov.style.setProperty('--sc', col);
    const name = god && !rv ? 'GOD PACK!' : r === TOP ? 'THE CATACLYSM CARD!' : r === PRIME ? 'PRIMEVAL DRAGON!' : RAR[r].name.toUpperCase() + '!';
    ov.innerHTML = `<div class="dsrays"></div><div class="dsflip"><div class="dsin"></div></div><div class="dsban">${name}</div><div class="dsname"></div><div class="sub dshint">Tap to carry on</div>`;
    document.body.appendChild(ov);
    const w = Math.round(Math.min(260, GFX.w * 0.55, (GFX.h - 200) / 1.4)), inn = ov.querySelector('.dsin');
    const back = cardBackEl(w, rv ? Math.min(6, r) : 5); back.classList.add('dsback');
    inn.appendChild(back);
    if (rv) { const front = cardEl(rv.inst, { w }); front.classList.add('dsfront'); inn.appendChild(front); attachFx(front, r); }
    SFX.riser(fast ? 0.3 : 1.1); vibrate([20, 40, 20]);
    let done = false;
    const end = () => { if (done) return; done = true; ov.classList.add('out'); setTimeout(() => ov.remove(), 300); res(); };
    setTimeout(() => {
      ov.classList.add('turn'); SFX.reveal(Math.min(5, rRank(r) >= 6 ? 5 : r)); SFX.boom(); flash(0.9, 600, col); vibrate(60);
      if (rv) ov.querySelector('.dsname').innerHTML = `<b style="color:${col}">${esc(rv.c.name)}</b><span>${CAT[rv.c.cat] && r !== TOP && r !== PRIME ? CAT[rv.c.cat].name + ' · ' : ''}worth ${fmt(rv.v)}${rv.isNew ? ' · NEW' : ''}</span>`;
      setTimeout(end, fast ? 1100 : 3200);
    }, fast ? 300 : 1300);
    ov.onclick = () => { if (ov.classList.contains('turn')) end(); };
  });
}
/* Open all from the packs screen: every box unpacks (Bonus Packs included) and every pack opens, none kept back. Every pack
   is opened for real before the show starts, so pity, God Pack rolls, bonuses, XP, quests and stats count exactly as by
   hand, the save is written once, and Skip only skips the show. The cards deal in at random; Legendary and Mythic pause
   with a flash and a banner, and God Packs, Primeval dragons, the Insane, Colossal and Ascendant tiers and the Cataclysm
   card each get a full spotlight. */
async function openEverything() {
  if (!S.items.length) return;
  const seen0 = Object.keys(S.seen).length, keep = NO_SAVE;
  let rolled = [];
  NO_SAVE = true;
  try {
    for (const b of S.items.filter(i => i.type === 'box')) openBoxItem(b);
    for (const it of S.items.filter(i => i.type !== 'box')) rolled.push({ it, res: openPackItem(it, it._force) });
  } finally { NO_SAVE = keep; }
  saveNow(); refreshCurrency();
  go('open');
  const O = SC.all.open;
  cleanupOpen(O);
  setOpenTheme(O, 'mixed');
  O.state = 'summary'; O.item = null;
  const s = $('#s-open');
  s.innerHTML = `<div class="open-top"><button class="back" id="openBack" aria-label="Leave">‹</button><span class="tag" style="padding:6px 12px;background:rgba(10,8,24,.75)">Opening ${rolled.length} packs</span><span class="grow" style="flex:1"></span><button class="btn small" id="dealSkip">Skip to results</button></div><div class="big-banner" id="banner"></div><div class="open-hint" id="openHint" style="opacity:0"></div>`;
  $('#openBack').onclick = () => { SFX.back(); go('packs'); };
  const all = [], gods = new Set();
  for (const x of rolled) { all.push(...x.res.reveal); if (x.res.lucky && x.res.lucky.kind === 'card') all.push(x.res.lucky.rv); if (x.res.god) gods.add(x.res.reveal[0]); }
  const paid = rolled.reduce((a, x) => a + packPaid(x.it), 0);
  const box = el('div', 'summary allsum everything');
  box.innerHTML = `<h2 class="title">${rolled.length} packs opened</h2><div class="sum-cards scroll" id="sumCards"></div><div class="sub" id="sumInfo"></div><div class="bar" id="sumBtns" style="justify-content:center"></div>`;
  s.appendChild(box);
  const sc = box.querySelector('#sumCards');
  const list = shuffle(Math.random, all.slice()), big = rv => rv.r === TOP || rv.r === PRIME || isHi(rv.r);
  const w = Math.max(50, Math.min(80, Math.floor((GFX.w - 60) / 10) - 8));
  sc.style.setProperty('--cw', w + 'px');
  let skip = false, i = 0, total = 0;
  const addCell = rv => { const d = el('div', 'sum-card'); d.dataset.uid = rv.inst.uid; const card = cardEl(rv.inst, { w, lite: true }); card.onclick = () => openInspect(rv.inst.uid); d.appendChild(card); if (rv.isNew) d.appendChild(el('span', 'newb', 'NEW')); sc.appendChild(d); total += rv.v; };
  $('#dealSkip').onclick = () => { SFX.click(); skip = true; };
  const fastAll = isFast(), many = list.length > 150;
  for (; i < list.length && !skip; i++) {
    if (!box.isConnected) return;
    const rv = list[i];
    if (gods.has(rv) && !skip) await dealSpotlight(null, true);
    if (big(rv) && !skip) { await Promise.race([artURL(rv.c.id), wait(2500)]); await dealSpotlight(rv, false); }
    addCell(rv);
    if (rv.r >= 4 && !big(rv)) {
      sc.scrollTop = sc.scrollHeight;
      flash(0.6, 500, rarityColor(rv.r)); SFX.reveal(rv.r); SFX.chime(rv.r); vibrate(40);
      const b = $('#banner'); if (b) { b.textContent = RAR[rv.r].name.toUpperCase() + '!'; b.style.color = rarityColor(rv.r); b.style.textShadow = `0 0 30px ${rarityColor(rv.r)}, 0 4px 0 rgba(0,0,0,.5)`; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
      for (let k = 0; k < 30; k++) O.burst.emit(0, 0.4, 1, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, Math.random() * 2, rv.r >= 5 ? hsl(Math.random() * 360, 95, 75) : rarityColor(rv.r), 9 + Math.random() * 14, 1 + Math.random(), -1);
      await wait(fastAll ? 200 : 650);
    } else if (rv.r === 3) { SFX.chime(3); await wait(fastAll || many ? 30 : 130); }
    else { if (i % 3 === 0) SFX.tick(i * 22 / Math.max(1, list.length)); await wait(fastAll || many ? 8 : i < 10 ? 60 : 30); }
  }
  /* skipped: the rest go in at once, in batches so a big haul never stalls the page */
  for (; i < list.length; i += 60) { if (!box.isConnected) return; for (const rv of list.slice(i, i + 60)) addCell(rv); await wait(0); }
  $('#dealSkip') && $('#dealSkip').remove();
  const nNew = list.filter(rv => rv.isNew).length;
  await boxFinale(O, box, list, paid, seen0);
  if (!box.isConnected) return;
  box.querySelector('#sumInfo').innerHTML = `Value <b style="color:var(--gold)">${fmt(total)}</b> · ${nNew} new · ${list.length} cards from ${rolled.length} packs`;
  const btns = box.querySelector('#sumBtns');
  sellAllButton(btns, box, list, null);
  const dups = () => list.filter(rv => !rv.isNew && instByUid(rv.inst.uid) && !locked(rv.inst.uid));
  if (dups().length) { const d0 = dups(), v = d0.reduce((a, rv) => a + salePrice(rv.inst), 0); const b = el('button', 'btn teal', `Sell duplicates (${fmt(v)})`); b.onclick = () => { let t = 0; for (const rv of dups()) t += sellCard(rv.inst.uid); SFX.coin(); toast(`+${fmt(t)} coins`, 'coin'); b.remove(); }; btns.appendChild(b); }
  const b2 = el('button', 'btn', 'Collection'); b2.onclick = () => { SFX.click(); go('coll'); };
  const b3 = el('button', 'btn keepbtn', 'Done'); b3.onclick = () => { SFX.click(); go(S.items.length ? 'packs' : 'hub'); };
  btns.append(b2, b3);
  checkAchToasts();
}
/* a watchdog for the opening screen: a transitional state that has not moved on for 6 seconds is logged and pushed
   forward, so a missed tap, a dropped animation or anything unexpected can never leave the screen hanging */
const WD = { s: null, t: 0, log: [] };
function openWatchdog(O) {
  const now = performance.now();
  if (O.state !== WD.s) { WD.s = O.state; WD.t = now; return; }
  if (UI.screen !== 'open' || now - WD.t < 6000 || !['flipping', 'moving', 'peeling', 'intro', 'torn'].includes(O.state)) return;
  const info = { state: O.state, ci: O.ci, cur: !!O.cur, tweens: TWEENS.length, hitstop: +(O.hitstop || 0).toFixed(2), t: Math.round(now) };
  WD.log.push(info); console.warn('opening watchdog', JSON.stringify(info));
  WD.t = now;
  if (O.state === 'flipping' && O.cur) afterFlip(O, O.cur);
  else if (O.state === 'peeling' && O.cur) { const b = O.cur.fl.querySelector('.mc-back'); if (b) b.style.visibility = 'hidden'; peelDone(O, O.cur); }
  else if (O.state === 'moving' && O.res) { if (O.cur && O.cur.slot) O.cur.slot.remove(); O.cur = null; presentCard(O); }
  else if (O.state === 'intro' && O.pack) O.state = 'idle';
}
/* how a card turns over, by how good it is: Commons to Rares flip at once; from Epic up each step shakes harder and
   longer and turns more slowly; the Cataclysm card shakes hardest of all through its own build-up */
function flipFeel(r) {
  const lv = Math.max(0, Math.min(8, rRank(r) - 2)), fast = isFast();
  const shake = [0, 0.35, 0.55, 0.8, 1.0, 1.15, 1.3, 1.5, 1.8][lv], amp = [0, 2, 3, 4.5, 6, 7.5, 9, 11, 14][lv], fd = [0.55, 0.8, 1.05, 1.3, 1.5, 1.7, 1.9, 2.1, 2.4][lv];
  return { lv, shake: fast ? shake * 0.3 : shake, amp, fd: fast ? Math.min(fd, 0.7) : fd };
}
function shakeCard(fl, amp, on) {
  if (!fl) return;
  if (REDUCED) { fl.classList.toggle('pulseglow', !!on); return; }
  fl.classList.toggle('shk', !!on);
  if (on) { fl.style.setProperty('--sh', amp + 'px'); fl.style.setProperty('--shs', Math.max(0.06, 0.12 - amp * 0.004).toFixed(3) + 's'); }
}
