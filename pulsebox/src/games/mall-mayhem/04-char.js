// Characters: round, bouncy shoppers drawn from vector shapes. Every outfit, hat, accessory and face is code.
const OUTFIT = {
  o_tee: { main: null, trim: '#ffffff' },
  o_hoodie: { main: null, trim: null, hood: 1, pocket: 1 },
  o_overalls: { main: '#3d6fd8', shirt: null, straps: 1 },
  o_track: { main: null, stripe: '#ffffff', zip: 1 },
  o_chef: { main: '#ffffff', buttons: PAL.ink, apron: 0 },
  o_suit: { main: '#2d2a4a', shirt: '#ffffff', tie: 1 },
  o_dino: { main: '#5ccf4f', belly: '#d8f7a0', spikes: 1, tail: 1 },
  o_hero: { main: null, cape: 1, emblem: 1 },
  o_astro: { main: '#f3f3fb', trim: '#ff9a2e', pack: 1 },
  o_gold: { main: '#ffcf3a', shine: 1 }
};
// face: which way the character looks on screen. front = towards the camera.
function facing(p) { const fx = Math.cos(p.face), fy = Math.sin(p.face); return { sx: fx - fy, front: fx + fy > -0.25 }; }

function drawChar(c, p, opt = {}) {
  const a = p.anim, look = p.look || {}, col = p.col || '#ff5fa2';
  const gx = isoX(p.x, p.y), gy = isoY(p.x, p.y, p.z);
  const f = facing(p), flip = f.sx < 0 ? -1 : 1;
  const sq = a.squash || 0, sxs = 1 - sq * .5, sys = 1 + sq;
  const walk = a.walk || 0, ph = a.phase || 0, bob = Math.abs(Math.sin(ph)) * 3 * walk;
  const air = !p.onGround && !p.carried, mood = a.mood || 'happy';
  const skin = SKINS[look.skin | 0] || SKINS[0], of = OUTFIT[look.outfit] || OUTFIT.o_tee;
  const main = of.main || col;
  c.save(); c.translate(gx, gy); c.scale(sxs * (opt.scale || 1), sys * (opt.scale || 1));
  if (a.spin) c.rotate(a.spin);
  const lean = a.lean || 0; if (lean) c.rotate(lean * flip);
  // feet
  const st = Math.sin(ph) * 5 * walk;
  c.fillStyle = shade(main, -.45);
  c.beginPath(); c.ellipse(-6 + st * .6, -2 - (air ? 4 : Math.max(0, -st) * .4), 6, 3.6, 0, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(6 - st * .6, -2 - (air ? 2 : Math.max(0, st) * .4), 6, 3.6, 0, 0, TAU); c.fill();
  c.translate(0, -bob);
  // cape and tail behind the body
  if (look.acc === 'a_cape' || of.cape) { c.fillStyle = of.cape ? PAL.red : '#8a5cff'; c.beginPath(); c.moveTo(-11, -40); c.quadraticCurveTo(-18 - walk * 6, -14, -14 * flip - walk * 8 * flip, -4); c.lineTo(14 * flip - walk * 8 * flip, -4); c.quadraticCurveTo(16, -20, 11, -40); c.closePath(); if (!f.front) c.fill(); }
  if (of.tail && f.front) { c.fillStyle = main; c.beginPath(); c.moveTo(-6 * flip, -12); c.quadraticCurveTo(-22 * flip, -10, -26 * flip, -2); c.quadraticCurveTo(-14 * flip, -6, -4 * flip, -6); c.fill(); }
  if (of.pack) { c.fillStyle = '#c9c9da'; rrect(c, -13, -40, 26, 22, 6); if (!f.front) c.fill(); }
  // body
  const bw = 15, bh = 25, by = -32;
  c.fillStyle = main; c.beginPath(); c.ellipse(0, by + 6, bw, bh * .62, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(30,23,64,.55)'; c.lineWidth = 1.6; c.stroke();
  // outfit details
  if (f.front) {
    if (of.belly) { c.fillStyle = of.belly; c.beginPath(); c.ellipse(1 * flip, by + 9, 8, 10, 0, 0, TAU); c.fill(); }
    if (of.straps) { c.fillStyle = shade(of.main, -.1); rrect(c, -9, by + 2, 18, 18, 4); c.fill(); c.fillStyle = col; c.fillRect(-9, by - 6, 4, 10); c.fillRect(5, by - 6, 4, 10); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(-7, by + 4, 1.6, 0, TAU); c.arc(7, by + 4, 1.6, 0, TAU); c.fill(); }
    if (of.stripe) { c.fillStyle = of.stripe; c.fillRect(-14, by + 4, 3, 12); c.fillRect(11, by + 4, 3, 12); }
    if (of.zip) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(1 * flip, by - 4); c.lineTo(1 * flip, by + 20); c.stroke(); }
    if (of.buttons) { c.fillStyle = of.buttons; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(3 * flip, by + i * 6, 1.5, 0, TAU); c.fill(); } }
    if (of.shirt) { c.fillStyle = of.shirt; c.beginPath(); c.moveTo(-5, by - 6); c.lineTo(5, by - 6); c.lineTo(0, by + 12); c.closePath(); c.fill(); }
    if (of.tie) { c.fillStyle = PAL.red; c.beginPath(); c.moveTo(-2, by - 4); c.lineTo(2, by - 4); c.lineTo(3, by + 8); c.lineTo(0, by + 11); c.lineTo(-3, by + 8); c.closePath(); c.fill(); }
    if (of.pocket) { c.fillStyle = shade(main, -.15); rrect(c, -8, by + 10, 16, 7, 3); c.fill(); }
    if (of.emblem) { c.fillStyle = PAL.yellow; c.beginPath(); c.moveTo(0, by - 2); c.lineTo(7, by + 5); c.lineTo(0, by + 12); c.lineTo(-7, by + 5); c.closePath(); c.fill(); c.fillStyle = PAL.red; c.font = "900 9px 'Baloo 2', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('S', 0, by + 5.5); }
    if (of.trim && !of.main) { c.fillStyle = of.trim; const ga = c.globalAlpha; c.globalAlpha = ga * .9; c.fillRect(-12, by - 5, 24, 2.5); c.globalAlpha = ga; }
    if (of.trim && of.main === '#f3f3fb') { c.fillStyle = of.trim; c.fillRect(-14, by + 8, 28, 3); }
    if (of.shine) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-6, by + 2, 3, 8, -.4, 0, TAU); c.fill(); }
  }
  if (of.spikes) { c.fillStyle = shade(main, -.25); for (let i = 0; i < 4; i++) { const yy = by - 8 + i * 7, xx = (f.front ? -13 : 0) * flip; c.beginPath(); c.moveTo(xx - 3, yy); c.lineTo(xx - 8 * flip, yy + 3); c.lineTo(xx - 2, yy + 6); c.fill(); } }
  if (look.acc === 'a_scarf') { c.fillStyle = PAL.red; rrect(c, -12, by - 8, 24, 6, 3); c.fill(); c.fillRect(-8 * flip, by - 4, 5, 14 + Math.sin(G.t * 8) * 2); }
  if (look.acc === 'a_bow' && f.front) { c.fillStyle = PAL.red; c.beginPath(); c.moveTo(0, by - 6); c.lineTo(-6, by - 10); c.lineTo(-6, by - 2); c.closePath(); c.moveTo(0, by - 6); c.lineTo(6, by - 10); c.lineTo(6, by - 2); c.closePath(); c.fill(); }
  // arms
  const pose = a.pose || (air ? 'air' : walk > .1 ? 'walk' : 'idle');
  const arm = (side) => {
    let hx = side * 17, hy = by + 12;
    if (pose === 'walk') { hy += Math.sin(ph + (side > 0 ? 0 : Math.PI)) * 5; hx += Math.cos(ph + (side > 0 ? 0 : Math.PI)) * 2; }
    else if (pose === 'air') { hx = side * 20; hy = by - 8; }
    else if (pose === 'up' || pose === 'carry') { hx = side * 11; hy = by - 26; }
    else if (pose === 'cheer') { hx = side * 16; hy = by - 24 + Math.sin(G.t * 14 + side) * 4; }
    else if (pose === 'push') { hx = flip * 20 + side * 3; hy = by + 4; }
    else if (pose === 'flail') { hx = side * 20 + Math.sin(G.t * 30 + side) * 4; hy = by - 4 + Math.cos(G.t * 26 + side) * 8; }
    else if (pose === 'flex') { hx = side * 22; hy = by - 12; }
    else hy += Math.sin(G.t * 2 + side) * 1;
    c.strokeStyle = main; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(side * 10, by + 2); c.quadraticCurveTo(side * 16, (by + hy) / 2, hx, hy); c.stroke();
    c.fillStyle = skin; c.beginPath(); c.arc(hx, hy, 4.2, 0, TAU); c.fill(); c.strokeStyle = 'rgba(30,23,64,.4)'; c.lineWidth = 1; c.stroke();
  };
  arm(-1); arm(1);
  if (look.acc === 'a_bag') { const hx = 17 * flip, hy = by + 18; c.fillStyle = PAL.pink; rrect(c, hx - 5, hy, 11, 12, 2); c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = 1; c.beginPath(); c.arc(hx, hy, 3, Math.PI, 0); c.stroke(); }
  if ((look.acc === 'a_cape' || of.cape) && f.front) { c.fillStyle = of.cape ? PAL.red : '#8a5cff'; c.fillRect(-12, by - 7, 24, 4); }
  // head
  const hy = by - 22, hr = 15;
  if (of.hood && !f.front) { c.fillStyle = shade(main, -.1); c.beginPath(); c.arc(0, hy + 4, hr + 3, 0, TAU); c.fill(); }
  c.fillStyle = skin; c.beginPath(); c.arc(0, hy, hr, 0, TAU); c.fill(); c.strokeStyle = 'rgba(30,23,64,.55)'; c.lineWidth = 1.6; c.stroke();
  if (of.hood && f.front) { c.strokeStyle = shade(main, -.05); c.lineWidth = 5; c.beginPath(); c.arc(0, hy + 1, hr + 1, Math.PI * .1, Math.PI * .9); c.stroke(); }
  if (f.front) drawFace(c, hy, flip, mood, p, look);
  else { c.fillStyle = shade(skin, -.12); c.beginPath(); c.arc(0, hy + 3, hr - 3, 0, Math.PI); c.fill(); }
  if (of.main === '#f3f3fb') { c.strokeStyle = 'rgba(180,220,255,.8)'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, hy, hr + 3, 0, TAU); c.stroke(); c.fillStyle = 'rgba(180,220,255,.18)'; c.fill(); }
  drawHat(c, look.hat, hy, hr, flip, col, f.front);
  if (look.acc === 'a_balloon') { const bx = 22 * flip, byy = hy - 48 + Math.sin(G.t * 2) * 3; c.strokeStyle = 'rgba(30,23,64,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(16 * flip, by + 12); c.quadraticCurveTo(bx + 6, byy + 30, bx, byy + 12); c.stroke(); c.fillStyle = PAL.pink; c.beginPath(); c.ellipse(bx, byy, 10, 12, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(bx - 3, byy - 4, 2.5, 4, -.4, 0, TAU); c.fill(); }
  c.restore();
}
function drawFace(c, hy, flip, mood, p, look) {
  const ex = 4.6, eo = 3 * flip, blink = (Math.sin(G.t * 1.3 + (p.id || 0) * 7) > .985);
  const shades = look.acc === 'a_shades';
  if (mood === 'dizzy' || mood === 'ko') {
    c.strokeStyle = PAL.ink; c.lineWidth = 2;
    for (const s of [-1, 1]) { const x = s * ex + eo; c.beginPath(); c.moveTo(x - 3, hy - 4); c.lineTo(x + 3, hy + 2); c.moveTo(x + 3, hy - 4); c.lineTo(x - 3, hy + 2); c.stroke(); }
  } else if (shades) {
    c.fillStyle = '#141024'; rrect(c, -11 + eo, hy - 5, 9.5, 6.5, 2.5); c.fill(); rrect(c, 1.5 + eo, hy - 5, 9.5, 6.5, 2.5); c.fill(); c.fillRect(-2 + eo, hy - 4, 4, 1.6);
    c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-9 + eo, hy - 4, 3, 1.5); c.fillRect(3.5 + eo, hy - 4, 3, 1.5);
  } else if (blink || mood === 'cheer' || mood === 'grin') {
    c.strokeStyle = PAL.ink; c.lineWidth = 2; c.lineCap = 'round';
    for (const s of [-1, 1]) { c.beginPath(); c.arc(s * ex + eo, hy - 1, 3, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  } else {
    const big = mood === 'shock' ? 1.35 : 1, look2 = flip * 1.2;
    for (const s of [-1, 1]) {
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(s * ex + eo, hy - 2, 3.6 * big, 4.6 * big, 0, 0, TAU); c.fill();
      c.fillStyle = PAL.ink; c.beginPath(); c.arc(s * ex + eo + look2, hy - 1.5, 2.2 * (mood === 'shock' ? .8 : 1), 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(s * ex + eo + look2 + .8, hy - 2.6, .8, 0, TAU); c.fill();
    }
    if (mood === 'angry' || mood === 'determined') { c.strokeStyle = PAL.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(-8 + eo, hy - 9); c.lineTo(-2 + eo, hy - 7); c.moveTo(8 + eo, hy - 9); c.lineTo(2 + eo, hy - 7); c.stroke(); }
    if (mood === 'sad') { c.strokeStyle = PAL.ink; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-8 + eo, hy - 7); c.lineTo(-2 + eo, hy - 9); c.moveTo(8 + eo, hy - 7); c.lineTo(2 + eo, hy - 9); c.stroke(); }
  }
  // cheeks
  c.fillStyle = 'rgba(255,120,150,.35)'; c.beginPath(); c.ellipse(-9 + eo, hy + 4, 3, 2, 0, 0, TAU); c.ellipse(9 + eo, hy + 4, 3, 2, 0, 0, TAU); c.fill();
  // mouth
  c.fillStyle = PAL.ink; c.strokeStyle = PAL.ink; c.lineWidth = 1.8;
  const mx = eo * .8, my = hy + 6;
  if (mood === 'shock' || mood === 'ko') { c.beginPath(); c.ellipse(mx, my + 1, 3, 4, 0, 0, TAU); c.fill(); c.fillStyle = '#ff7a8a'; c.beginPath(); c.ellipse(mx, my + 3, 2, 1.5, 0, 0, TAU); c.fill(); }
  else if (mood === 'sad') { c.beginPath(); c.arc(mx, my + 4, 3.5, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  else if (mood === 'cheer' || mood === 'grin') { c.beginPath(); c.arc(mx, my - 1, 5, .1, Math.PI - .1); c.closePath(); c.fill(); c.fillStyle = '#ff7a8a'; c.beginPath(); c.arc(mx, my + 2.5, 2.4, 0, Math.PI); c.fill(); }
  else if (mood === 'determined' || mood === 'angry') { c.beginPath(); c.moveTo(mx - 3.5, my + 1); c.lineTo(mx + 3.5, my + 1); c.stroke(); }
  else { c.beginPath(); c.arc(mx, my - 1, 3.8, .3, Math.PI - .3); c.stroke(); }
  if (look.acc === 'a_stache') { c.fillStyle = '#4a2c1a'; c.beginPath(); c.ellipse(mx - 3.5, my - .5, 4, 2, .3, 0, TAU); c.ellipse(mx + 3.5, my - .5, 4, 2, -.3, 0, TAU); c.fill(); }
}
function drawHat(c, hat, hy, hr, flip, col, front) {
  const top = hy - hr;
  c.lineWidth = 1.4; c.strokeStyle = 'rgba(30,23,64,.5)';
  switch (hat) {
    case 'h_cap': c.fillStyle = col; c.beginPath(); c.arc(0, hy - 4, hr - .5, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = shade(col, -.25); c.beginPath(); c.ellipse(-12 * flip, hy - 5, 8, 3, 0, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, top + 1, 2, 0, TAU); c.fill(); break;
    case 'h_beanie': c.fillStyle = PAL.teal; c.beginPath(); c.arc(0, hy - 3, hr, Math.PI, 0); c.closePath(); c.fill(); c.fillStyle = shade(PAL.teal, -.2); c.fillRect(-hr, hy - 5, hr * 2, 4); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, top - 2, 4.5, 0, TAU); c.fill(); break;
    case 'h_party': c.fillStyle = PAL.pink; c.beginPath(); c.moveTo(-9, top + 5); c.lineTo(9, top + 5); c.lineTo(2 * flip, top - 20); c.closePath(); c.fill(); c.stroke(); c.fillStyle = PAL.yellow; c.beginPath(); c.arc(2 * flip, top - 20, 3.5, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.fillRect(-5, top - 2, 3, 3); c.fillRect(2, top - 9, 3, 3); break;
    case 'h_chef': c.fillStyle = '#fff'; c.fillRect(-10, top - 2, 20, 8); c.beginPath(); c.arc(-6, top - 6, 7, 0, TAU); c.arc(6, top - 6, 7, 0, TAU); c.arc(0, top - 11, 8, 0, TAU); c.fill(); c.strokeStyle = 'rgba(30,23,64,.25)'; c.stroke(); break;
    case 'h_cowboy': c.fillStyle = '#a8662c'; c.beginPath(); c.ellipse(0, top + 4, 22, 5, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-10, top + 3); c.quadraticCurveTo(-11, top - 12, 0, top - 9); c.quadraticCurveTo(11, top - 12, 10, top + 3); c.fill(); c.fillStyle = PAL.ink; c.fillRect(-10, top - 1, 20, 3); break;
    case 'h_prop': c.fillStyle = PAL.blue; c.beginPath(); c.arc(0, hy - 4, hr - .5, Math.PI, 0); c.closePath(); c.fill(); c.fillStyle = PAL.yellow; c.fillRect(-1, top - 8, 2, 8); { const s = Math.sin(G.t * 30) * 14; c.fillStyle = PAL.red; c.beginPath(); c.ellipse(0, top - 8, Math.abs(s) + 2, 2.5, 0, 0, TAU); c.fill(); } break;
    case 'h_cone': c.fillStyle = PAL.orange; c.beginPath(); c.moveTo(-11, top + 4); c.lineTo(11, top + 4); c.lineTo(2, top - 22); c.lineTo(-2, top - 22); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-7, top - 8, 14, 4); c.fillStyle = '#ffd23f'; c.fillRect(-12, top + 2, 24, 4); break;
    case 'h_bunny': c.fillStyle = '#fff'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 6, top - 12, 4.5, 13, s * .15, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#ffb3cf'; c.beginPath(); c.ellipse(s * 6, top - 12, 2, 9, s * .15, 0, TAU); c.fill(); c.fillStyle = '#fff'; } break;
    case 'h_viking': c.fillStyle = '#a7adc0'; c.beginPath(); c.arc(0, hy - 3, hr + 1, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff3d0'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 12, hy - 8); c.quadraticCurveTo(s * 24, hy - 14, s * 20, hy - 28); c.quadraticCurveTo(s * 18, hy - 16, s * 9, hy - 13); c.fill(); c.stroke(); } break;
    case 'h_tophat': c.fillStyle = '#1e1a33'; c.beginPath(); c.ellipse(0, top + 3, 16, 4, 0, 0, TAU); c.fill(); c.fillRect(-10, top - 20, 20, 23); c.fillStyle = PAL.pink; c.fillRect(-10, top - 3, 20, 4); break;
    case 'h_crown': c.fillStyle = '#ffcf3a'; c.beginPath(); c.moveTo(-12, top + 4); c.lineTo(-12, top - 8); c.lineTo(-6, top - 2); c.lineTo(0, top - 12); c.lineTo(6, top - 2); c.lineTo(12, top - 8); c.lineTo(12, top + 4); c.closePath(); c.fill(); c.stroke(); c.fillStyle = PAL.pink; c.beginPath(); c.arc(0, top - 1, 2.5, 0, TAU); c.fill(); c.fillStyle = PAL.teal; c.beginPath(); c.arc(-7, top + 1, 2, 0, TAU); c.arc(7, top + 1, 2, 0, TAU); c.fill(); break;
    case 'h_halo': c.strokeStyle = '#ffe680'; c.lineWidth = 3.5; c.beginPath(); c.ellipse(0, top - 9 + Math.sin(G.t * 3) * 2, 12, 4, 0, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,230,128,.35)'; c.lineWidth = 8; c.stroke(); break;
  }
}
// thought bubbles above characters for quick-chat and reactions
function drawBubble(c, p, txt) {
  const x = isoX(p.x, p.y), y = isoY(p.x, p.y, p.z) - 88;
  c.font = "800 13px 'Baloo 2', sans-serif"; const w = Math.max(30, c.measureText(txt).width + 16);
  c.fillStyle = '#fff'; rrect(c, x - w / 2, y - 12, w, 24, 12); c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.moveTo(x - 5, y + 11); c.lineTo(x, y + 18); c.lineTo(x + 5, y + 11); c.fillStyle = '#fff'; c.fill();
  c.fillStyle = PAL.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y + 1);
}
