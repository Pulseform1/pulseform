  /* ---------- people ---------- */
  // Everyone is built from parts (skin, hair, outfit, accessory), outlined and shaded, straight onto the stage, feet at
  // (x, y). An adult is about 84 stage pixels tall. Parts are queued, then drawn outline first so the edges stay clean.
  const SKIN = ['#f7d7c4', '#eec19e', '#d9a079', '#b97a4f', '#8d5534', '#5c3720'], OUT = '#140e1c';
  let PQ = [], DQ = [];
  const Pt = (x, y, w, h, c) => PQ.push([Math.round(x), Math.round(y), Math.round(w), Math.round(h), c]);
  const Dt = (x, y, w, h, c) => DQ.push([Math.round(x), Math.round(y), Math.round(w), Math.round(h), c]);
  function flushPerson() { for (const q of PQ) PR(q[0] - 1, q[1] - 1, q[2] + 2, q[3] + 2, OUT); for (const q of PQ) PR(q[0], q[1], q[2], q[3], q[4]); for (const q of DQ) PR(q[0], q[1], q[2], q[3], q[4]); PQ = []; DQ = []; }
  function person(x, y, L, t, o = {}) {
    x = Math.round(x); y = Math.round(y);
    const kid = L.age === 'kid', old = L.age === 'old', s = kid ? .78 : 1, sk = SKIN[L.skin || 0], skD = shade(sk, -.18), skL = shade(sk, .15);
    const sh = L.shirt || '#888', shD = shade(sh, -.28), shL = shade(sh, .22), co = L.coat, pants = L.pants || shade(sh === '#ffffff' || sh === '#f2efe6' ? '#2a2c3a' : sh, -.65);
    const legH = Math.round(26 * s), torH = Math.round(27 * s), walk = !!o.walk, ph = t * 8;
    const bob = walk ? Math.abs(Math.sin(ph)) * 2 : Math.sin(t * 1.8) * .8, hip = y - legH - Math.round(bob), sho = hip - torH + (old ? 2 : 0), top = sho - 21;
    PD(x - 17, y - 2, 34, 4, '#000000', 9);
    const st = walk ? Math.sin(ph) * 3 : 0;
    Pt(x - 9, hip, 7, legH - 3 - Math.max(0, st), pants); Pt(x + 2, hip, 7, legH - 3 - Math.max(0, -st), pants);
    Pt(x - 11, y - 4 - Math.max(0, st), 10, 4, '#1c1626'); Pt(x + 1, y - 4 - Math.max(0, -st), 10, 4, '#1c1626');
    Dt(x - 10, y - 4 - Math.max(0, st), 4, 1, '#4a4258'); Dt(x + 2, y - 4 - Math.max(0, -st), 4, 1, '#4a4258'); Dt(x - 3, hip, 1, legH - 6, shade(pants, -.3));
    const sw = walk ? Math.sin(ph) * 3 : 0, ac = co || sh;
    Pt(x - 17, sho + 2 + sw, 6, torH - 6, shade(ac, -.12)); Pt(x - 17, sho + torH - 4 + sw, 6, 5, skD);
    if (co) Pt(x - 14, sho, 28, torH + 9, co);
    Pt(x - 12, sho, 24, torH + 1, sh);
    Dt(x - 12, sho + 1, 3, torH, shL); Dt(x + 9, sho + 1, 3, torH, shD); Dt(x - 12, hip - 1, 24, 2, shade(sh, -.45));
    Dt(x - 4, sho, 3, 3, shL); Dt(x + 1, sho, 3, 3, shL); for (let i = 0; i < 3; i++) Dt(x, sho + 6 + i * 6, 1, 1, shD);
    if (co) { Dt(x - 14, sho, 3, torH + 9, shade(co, .2)); Dt(x + 11, sho, 3, torH + 9, shade(co, -.25)); Dt(x - 8, sho, 4, 10, shade(co, -.15)); Dt(x + 4, sho, 4, 10, shade(co, -.15)); }
    if (L.acc === 'apron') { Dt(x - 8, sho + 8, 16, torH - 6, '#f4efe2'); Dt(x - 8, sho + 8, 16, 1, '#ffffff'); Dt(x - 6, sho, 1, 8, '#e8e2d2'); Dt(x + 5, sho, 1, 8, '#e8e2d2'); Dt(x - 3, sho + 14, 6, 4, '#e2dbc8'); }
    if (L.acc === 'tie') { Dt(x - 2, sho + 2, 4, 3, '#a01e30'); Dt(x - 1, sho + 5, 3, torH - 10, '#c8283a'); Dt(x, sho + 5, 1, torH - 10, '#e8505a'); }
    if (L.acc === 'badge') { Dt(x + 4, sho + 6, 5, 5, '#ffd23f'); Dt(x + 5, sho + 7, 2, 2, '#fff3a8'); }
    if (L.acc === 'scarf') { Pt(x - 10, sho - 2, 20, 5, '#e8b23a'); Pt(x + 4, sho + 2, 5, 9, '#e8b23a'); Dt(x - 10, sho - 2, 20, 1, '#ffd870'); Dt(x + 5, sho + 5, 3, 1, '#b8822a'); }
    // the front arm: raised in a gesture while talking, swinging while walking
    const talk = !!o.talk, gst = talk && Math.sin(t * 2.2) > -.2;
    if (gst) { const lift = Math.round(4 + Math.sin(t * 5) * 2); Pt(x + 11, sho - lift, 6, 14, ac); Pt(x + 15, sho - lift - 6, 6, 7, sk); Dt(x + 16, sho - lift - 6, 2, 2, skL); }
    else { Pt(x + 11, sho + 2 - sw, 6, torH - 6, ac); Pt(x + 11, sho + torH - 4 - sw, 6, 5, sk); }
    Pt(x - 3, sho - 3, 6, 4, skD);
    Pt(x - 8, top, 16, 20, sk); Pt(x - 9, top + 2, 18, 15, sk);
    Dt(x + 6, top + 3, 3, 14, skD); Dt(x - 7, top + 2, 2, 6, skL); Pt(x - 10, top + 8, 2, 5, skD); Pt(x + 8, top + 8, 2, 5, skD);
    const blink = (t * 1.1 + (L.skin || 0) * .37 + (L.hairC || '').length * .2) % 4.2 < .13, ey = top + 9;
    if (!blink) { Dt(x - 6, ey, 3, 4, OUT); Dt(x + 3, ey, 3, 4, OUT); Dt(x - 6, ey, 1, 1, '#ffffff'); Dt(x + 3, ey, 1, 1, '#ffffff'); }
    else { Dt(x - 6, ey + 2, 3, 1, OUT); Dt(x + 3, ey + 2, 3, 1, OUT); }
    const hc = L.hairC || '#3a2414', hD = shade(hc, -.35), hL = shade(hc, .3);
    if (L.hair !== 'bald') { Dt(x - 7, ey - 3, 4, 1, hD); Dt(x + 3, ey - 3, 4, 1, hD); } else { Dt(x - 7, ey - 3, 4, 1, '#a8a090'); Dt(x + 3, ey - 3, 4, 1, '#a8a090'); }
    Dt(x - 1, ey + 4, 2, 3, skD);
    const mo = talk && Math.sin(t * 13) > 0;
    if (mo) { Dt(x - 3, ey + 9, 6, 3, '#6a1e2a'); Dt(x - 2, ey + 9, 4, 1, '#ffffff'); } else { Dt(x - 3, ey + 9, 6, 1, shade(sk, -.5)); Dt(x - 3, ey + 8, 1, 1, shade(sk, -.4)); Dt(x + 2, ey + 8, 1, 1, shade(sk, -.4)); }
    if (kid) { Dt(x - 8, ey + 6, 3, 2, '#f0a0a0'); Dt(x + 5, ey + 6, 3, 2, '#f0a0a0'); }
    if (old) { Dt(x - 8, ey + 4, 2, 1, skD); Dt(x + 6, ey + 4, 2, 1, skD); Dt(x - 4, top + 4, 8, 1, skD); }
    const H = (xx, yy, w, h) => Pt(x + xx, top + yy, w, h, hc), HL = (xx, yy, w, h) => Dt(x + xx, top + yy, w, h, hL), HD = (xx, yy, w, h) => Dt(x + xx, top + yy, w, h, hD);
    switch (L.hair) {
      case 'short': H(-9, -2, 18, 6); H(-10, 1, 3, 8); H(7, 1, 3, 7); HL(-6, -2, 8, 1); HD(-9, 3, 18, 1); break;
      case 'long': H(-9, -2, 18, 6); H(-11, 1, 4, 24); H(7, 1, 4, 24); HL(-6, -2, 9, 1); HD(-11, 20, 4, 5); HD(7, 20, 4, 5); break;
      case 'bun': H(-9, -1, 18, 5); H(-4, -9, 8, 8); H(-10, 2, 3, 6); H(7, 2, 3, 6); HL(-2, -9, 4, 1); HL(-6, -1, 6, 1); HD(-4, -2, 8, 1); break;
      case 'bald': H(-10, 6, 3, 6); H(7, 6, 3, 6); Dt(x - 4, top + 1, 5, 2, skL); break;
      case 'spiky': for (let i = 0; i < 6; i++) { H(-10 + i * 3.4, -5 - (i % 2) * 3, 4, 9 + (i % 2) * 3); HL(-9 + i * 3.4, -5 - (i % 2) * 3, 1, 3); } H(-10, 2, 3, 6); H(7, 2, 3, 6); break;
      case 'curly': for (let i = 0; i < 7; i++) PE(x - 9 + i * 3, top - 1 + (i % 2) * 2, 3, 3, OUT); for (let i = 0; i < 7; i++) PE(x - 9 + i * 3, top - 1 + (i % 2) * 2, 2, 2, hc); H(-11, 2, 4, 9); H(7, 2, 4, 9); HL(-5, -2, 2, 1); HL(2, -1, 2, 1); break;
      case 'cap': { const cc = L.capC || (sh === '#39d0ff' ? '#ff5f5f' : shade(sh, -.25)); Pt(x - 10, top - 3, 20, 7, cc); Pt(x - 14, top + 3, 12, 3, shade(cc, -.25)); Dt(x - 8, top - 3, 10, 1, shade(cc, .3)); Dt(x - 2, top - 1, 4, 3, '#ffffff'); H(7, 4, 3, 6); break; }
      case 'hat': Pt(x - 13, top + 1, 26, 3, '#24202c'); Pt(x - 9, top - 8, 18, 10, '#24202c'); Dt(x - 9, top - 2, 18, 2, '#6a4a6a'); Dt(x - 7, top - 8, 6, 1, '#4a4458'); break;
      case 'slick': H(-9, -2, 18, 5); H(-10, 1, 4, 6); H(6, 0, 4, 4); HL(-7, -2, 12, 1); HL(-5, 0, 8, 1); break;
      case 'pony': H(-9, -2, 18, 6); H(-10, 1, 3, 7); H(8, 0, 5, 5); H(11, 3, 4, 15); HL(-6, -2, 8, 1); HL(12, 4, 1, 8); break;
    }
    if (L.acc === 'glasses') { Dt(x - 8, ey - 1, 6, 6, '#2a2436'); Dt(x + 2, ey - 1, 6, 6, '#2a2436'); Dt(x - 7, ey, 4, 4, '#bfe6ff'); Dt(x + 3, ey, 4, 4, '#bfe6ff'); Dt(x - 2, ey + 1, 4, 1, '#2a2436'); Dt(x - 7, ey, 1, 1, '#ffffff'); Dt(x + 3, ey, 1, 1, '#ffffff'); }
    if (L.acc === 'shades') { Dt(x - 9, ey - 1, 18, 5, OUT); Dt(x - 8, ey, 2, 1, '#7a7a8a'); Dt(x + 2, ey, 2, 1, '#7a7a8a'); }
    if (L.acc === 'goggles') { Dt(x - 10, top + 2, 20, 3, '#5a3a20'); Pt(x - 8, top - 1, 7, 6, '#ffd23f'); Pt(x + 1, top - 1, 7, 6, '#ffd23f'); Dt(x - 7, top, 2, 2, '#fff8c0'); Dt(x + 2, top, 2, 2, '#fff8c0'); }
    if (L.acc === 'headset') { Pt(x - 11, ey - 2, 3, 7, '#2a2436'); Pt(x + 8, ey - 2, 3, 7, '#2a2436'); Dt(x - 9, top - 4, 18, 2, '#2a2436'); Dt(x - 11, ey + 6, 7, 1, '#2a2436'); Dt(x - 5, ey + 6, 2, 2, '#c6ff3d'); }
    flushPerson();
  }
  const lookOf = who => (CHARS[who] && CHARS[who].look) || CHARS.stranger.look;

  /* ---------- stage effects: dust, sparks, steam, confetti, rain (stage pixels) ---------- */
  const FXP = [];
  function fxAdd(o) { if (FXP.length < 400) FXP.push(Object.assign({ t: 0, life: 1, vx: 0, vy: 0, g: 0, c: '#ffffff', s: 1 }, o)); }
  function fxStep(dt) { for (let i = FXP.length - 1; i >= 0; i--) { const q = FXP[i]; q.t += dt; if (q.t > q.life) { FXP.splice(i, 1); continue; } q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.wob) q.x += Math.sin(q.t * q.wob + q.ph) * .15; } }
  function fxDraw() { for (const q of FXP) { const a = 1 - q.t / q.life; if (q.k === 'soft') LIT(q.x, q.y, q.s * (1.4 - a * .6), q.c, a * .5, null, 'source-over'); else if (q.k === 'rain') PR(q.x, q.y, 1, 4, q.c); else if (a > .15 || Math.sin(q.t * 40) > 0) PR(q.x, q.y, q.s, q.s, q.c); } }
  function confetti(n = 90) { const cs = ['#c6ff3d', '#ffd23f', '#39d0ff', '#ff5fd2', '#ff8a5c', '#ffffff']; for (let i = 0; i < n; i++) fxAdd({ x: pox + R() * pw, y: poy - 4 - R() * 50, vx: (R() - .5) * 20, vy: 20 + R() * 30, g: 10, life: 3.5 + R() * 2, c: pick(cs), s: R() < .5 ? 2 : 1, wob: 6, ph: R() * 6 }); }
  function burstAt(x, y, cols, n = 24, sp = 60) { for (let i = 0; i < n; i++) { const a = R() * TAU, v = sp * (.4 + R() * .8); fxAdd({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, g: 80, life: .8 + R() * .6, c: pick(cols), s: R() < .4 ? 2 : 1 }); } }

  /* ---------- the rooms, one for each era ---------- */
  // The stage is 320 x 180 for the 1280 x 720 world. The scene sits on the left (stage x 0 to 175); the right side is
  // under the card panel, so it only needs colour. Up to the Factory, a Dimming blackout flickers the lights now and then.
  const FLOOR = 166;
  let dimT = 14, dimOn = 0;
  function dimming(dt, era) { if (era > 2) { dimOn = 0; return; } dimT -= dt; if (dimT <= 0) { dimT = 18 + R() * 22; dimOn = 1.4; } if (dimOn > 0) dimOn -= dt; }
  const flick = () => dimOn > 0 && (Math.sin(dimOn * 47) > -.2 || dimOn > 1.1);
  // smooth light on the stage: gradients, light pools, rays and soft shadows (cheap at 320x180)
  const RGBA = (c, a) => { const n = parseInt(c.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; };
  function LG(x, y, w, h, st, hor) { const gr = hor ? p.createLinearGradient(x, 0, x + w, 0) : p.createLinearGradient(0, y, 0, y + h); for (const q of st) gr.addColorStop(q[0], q[1]); p.fillStyle = gr; p.fillRect(x, y, w, h); }
  function LIT(cx, cy, r, c, a, ry, op) { p.save(); p.globalCompositeOperation = op || 'lighter'; p.translate(cx, cy); p.scale(1, (ry || r) / r); const gr = p.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, RGBA(c, a)); gr.addColorStop(.5, RGBA(c, a * .35)); gr.addColorStop(1, RGBA(c, 0)); p.fillStyle = gr; p.fillRect(-r, -r, r * 2, r * 2); p.restore(); }
  function SHD(cx, cy, rx, ry, a) { LIT(cx, cy, rx, '#000000', a, ry, 'source-over'); }
  function RAY(xt, wt, xb, wb, yt, yb, c, a) { p.save(); p.globalCompositeOperation = 'lighter'; const gr = p.createLinearGradient(0, yt, 0, yb); gr.addColorStop(0, RGBA(c, a)); gr.addColorStop(1, RGBA(c, 0)); p.fillStyle = gr; p.beginPath(); p.moveTo(xt, yt); p.lineTo(xt + wt, yt); p.lineTo(xb + wb, yb); p.lineTo(xb, yb); p.closePath(); p.fill(); p.restore(); }
  function BEAM(x, y, ang, len, wid, c, a) { p.save(); p.globalCompositeOperation = 'lighter'; p.translate(x, y); p.rotate(ang); const gr = p.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, RGBA(c, a)); gr.addColorStop(1, RGBA(c, 0)); p.fillStyle = gr; p.beginPath(); p.moveTo(0, -1); p.lineTo(len, -wid); p.lineTo(len, wid); p.lineTo(0, 1); p.closePath(); p.fill(); p.restore(); }
  function room(era, t, f) {
    const x0 = pox, x1 = pox + pw, W = pw;
    if (era === 0) {
      PR(x0, 0, W, FLOOR, '#2e211c');
      for (let x = Math.floor(x0 / 12) * 12; x < x1; x += 12) { PR(x, 0, 11, FLOOR, (x / 12) % 2 ? '#3d2c25' : '#3a2a23'); PR(x, 0, 1, FLOOR, '#4c382f'); for (let k = 0; k < 4; k++) PR(x + 3 + (k * 5) % 7, Math.abs(x * 13 + k * 41) % FLOOR, 1, 3, '#2a1e1a'); }
      PR(x0, 20, W, 3, '#2a1d18'); PR(x0, 22, W, 1, '#4c382f');
      // the window and Grandma's lamp
      PR(18, 34, 46, 36, '#0e1630'); PD(18, 34, 46, 36, '#2a3a6a', 4);
      for (let i = 0; i < 7; i++) PR(20 + i * 6, 52 - (i % 3) * 5, 4, 18 + (i % 3) * 5, '#0a0f22');
      for (let i = 0; i < 5; i++) if ((Math.floor(t * .7 + i * 3) % 5) !== 0) PR(22 + i * 8, 56 - (i % 2) * 6, 1, 1, '#ffe680');
      PR(16, 32, 50, 3, '#5a4030'); PR(16, 69, 50, 4, '#6a4c38'); PR(16, 32, 3, 40, '#5a4030'); PR(63, 32, 3, 40, '#5a4030'); PR(39, 32, 2, 38, '#5a4030');
      const lit = f.lampLit;
      PR(46, 58, 8, 11, '#6a5a4a'); PR(44, 66, 12, 3, '#4a3e32'); PO([[42, 58], [58, 58], [54, 49], [46, 49]], lit ? '#ffe680' : '#b8ae98'); PR(46, 49, 8, 1, lit ? '#fff8d0' : '#d8d0b8');
      if (lit) glow(50, 56, 30, '#ffe680', 1.3);
      // the bulb, its cone of light and the dust in it
      const on = !flick();
      PR(108, 0, 1, 24, '#1a1a1a'); PR(106, 24, 5, 3, '#3a3a3a'); PE(108, 30, 4, 4, on ? '#fff4c0' : '#6a6450');
      if (on) glow(108, 30, 30, '#ffe2a0', .8);
      // the workbench, the notebook, the oscilloscope
      PR(70, 112, 98, 6, '#8a5a32'); PR(70, 112, 98, 1, '#b07a48'); PR(74, 118, 6, 48, '#5a3a20'); PR(158, 118, 6, 48, '#5a3a20'); PR(80, 140, 78, 3, '#5a3a20');
      PR(98, 106, 20, 6, '#2f4a6a'); PR(99, 106, 18, 1, '#5a7aa0'); PR(107, 106, 1, 6, '#1a2a40');
      PR(128, 98, 22, 14, '#5a6268'); PR(130, 100, 14, 9, '#0a1a10'); for (let i = 0; i < 14; i++) PR(130 + i, 104 + Math.round(Math.sin(t * 6 + i * .8) * 2), 1, 1, '#4aff8a'); PR(146, 101, 2, 2, '#ff5a4a');
      PR(84, 100, 6, 12, '#c0c4c8'); PR(85, 98, 4, 2, '#888'); PR(150, 108, 10, 4, '#8a3a2a');
      // pegboard and tools, shelves and jars
      PR(84, 36, 70, 44, '#a68a63'); PD(84, 36, 70, 44, '#8a6e4a', 4); for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) PR(87 + i * 7, 39 + j * 7, 1, 1, '#6a5236');
      PR(90, 44, 2, 20, '#9aa4b0'); PR(87, 42, 8, 3, '#9aa4b0'); PR(100, 46, 13, 3, '#d04a3a'); PR(106, 49, 3, 12, '#5a3a20'); PE(124, 54, 7, 7, '#c8a040'); PE(124, 54, 4, 4, '#a68a63'); PR(138, 44, 3, 22, '#5a6874'); PR(144, 42, 6, 10, '#3a6ab0');
      PR(0, 86, 60, 3, '#6a4428'); for (let i = 0; i < 6; i++) { PR(4 + i * 9, 76, 6, 10, ['#5a8a6a', '#a05a3a', '#6a7aa0', '#c8a040'][i % 4]); PR(5 + i * 9, 75, 4, 2, '#3a3a40'); }
      PR(x0, FLOOR, W, 30, '#55524f'); PD(x0, FLOOR, W, 30, '#3c3a38', 5); PR(x0, FLOOR, W, 2, '#2a2422'); PE(40, FLOOR + 8, 14, 3, '#2e2c2c');
      for (let x = 0; x < 175; x += 4) PR(x, FLOOR + 3 + Math.round(Math.sin(x * .2) * 1.5), 2, 1, '#1a1a1a');
      // a stack of boxes and a coiled cable on the floor
      PR(4, 132, 26, 34, '#a07a4a'); PR(4, 132, 26, 2, '#c09a64'); PR(16, 132, 2, 34, '#7a5a34'); PR(8, 112, 20, 20, '#b08858'); PR(8, 112, 20, 2, '#d0a870'); PR(17, 112, 2, 20, '#8a6840'); PR(10, 120, 6, 4, '#e8e0c8');
      PE(152, FLOOR + 11, 9, 3, '#1a1a22'); PE(152, FLOOR + 11, 6, 2, '#55524f'); PE(152, FLOOR + 11, 4, 1, '#26262e');
      // light: dark ceiling, the bulb's warm pool, moonlight through the window, soft shadows
      LG(x0, 0, W, 70, [[0, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]);
      if (on) { LIT(108, 34, 95, '#ffd890', .3); LIT(108, FLOOR + 6, 64, '#ffd890', .25, 9); RAY(102, 12, 64, 92, 34, FLOOR + 10, '#ffe2a0', .1); }
      RAY(20, 44, 40, 52, 70, FLOOR + 16, '#7a9aff', .08);
      if (lit) LIT(50, 56, 42, '#ffe680', .28);
      SHD(119, FLOOR + 2, 54, 6, .6); SHD(17, FLOOR + 2, 18, 3, .55);
      LG(x0, 0, 14, 196, [[0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']], 1);
      if (!on) PD(x0, 0, W, 196, '#000000', 9);
      if (R() < .25 && on) fxAdd({ x: 76 + R() * 66, y: 60 + R() * 90, vx: (R() - .5) * 2, vy: -1 - R() * 2, life: 4, c: '#ffe2a0', s: 1, wob: 2, ph: R() * 6 });
    } else if (era === 1) {
      PR(x0, 0, W, FLOOR, '#24323f'); for (let x = Math.floor(x0 / 16) * 16; x < x1; x += 16) PR(x, 0, 1, FLOOR, '#2c3c4a');
      PR(x0, 0, W, 16, '#1c2833'); PR(x0, 16, W, 2, '#c6ff3d');
      // wallpaper stripes, and wood panelling under the rail
      for (let x = Math.floor(x0 / 8) * 8; x < x1; x += 8) PR(x + 3, 18, 2, FLOOR - 18, '#283848');
      PR(x0, 124, W, FLOOR - 124, '#3a2c22'); for (let x = Math.floor(x0 / 22) * 22; x < x1; x += 22) { PR(x + 3, 129, 16, 32, '#46362a'); PR(x + 3, 129, 16, 1, '#5a4636'); } PR(x0, 122, W, 3, '#6a5040');
      // the window onto Canal Street, people walking past
      LG(6, 30, 76, 92, [[0, '#241a44'], [.5, '#5a3468'], [.8, '#b85e4a'], [1, '#e8965a']]);
      PE(24, 96, 8, 8, '#ffb070'); LIT(24, 96, 26, '#ff9a5a', .35);
      const lit = cl((f.hype || 50) / 100, .1, 1);
      for (let i = 0; i < 6; i++) { const bx = 8 + i * 13, bh = 40 + (i * 17) % 30; PR(bx, 110 - bh, 11, bh, '#1e2c44'); for (let yy = 114 - bh; yy < 108; yy += 6) for (let xx = bx + 2; xx < bx + 9; xx += 4) if (((xx * 3 + yy * 7) % 10) / 10 < lit) PR(xx, yy, 2, 2, '#ffe680'); }
      for (let i = 0; i < 3; i++) { const px = ((t * (8 + i * 4) + i * 40) % 100) - 10; if (px > 4 && px < 74) { PR(6 + px, 100, 5, 14, '#0c121e'); PE(8 + px, 97, 3, 3, '#0c121e'); } }
      PR(70, 60, 2, 54, '#0c121e'); PR(66, 58, 8, 3, '#0c121e'); PR(68, 61, 4, 2, '#fff0b0'); LIT(70, 63, 18, '#ffe0a0', .5);
      PR(6, 114, 76, 8, '#2a3a50'); PR(4, 28, 80, 3, '#e8e0d0'); PR(4, 120, 80, 3, '#e8e0d0'); PR(42, 28, 3, 94, '#e8e0d0'); PR(4, 28, 3, 94, '#e8e0d0'); PR(81, 28, 3, 94, '#e8e0d0');
      for (let i = 0; i < 10; i++) { PR(4 + i * 8, 20, 8, 7, i % 2 ? '#e8e0d0' : '#2a8a7a'); PE(8 + i * 8, 27, 4, 2, i % 2 ? '#e8e0d0' : '#2a8a7a'); }
      tx2('MARROW LIGHTS', 44, 36, '#c6ff3d'); LIT(44, 38, 30, '#c6ff3d', .2, 6);
      for (let s2 = 0; s2 < 3; s2++) { PR(92, 44 + s2 * 26, 84, 3, '#8a6a4a'); PR(92, 47 + s2 * 26, 84, 1, '#5a442e'); for (let i = 0; i < 6; i++) { const lx = 97 + i * 14, ly = 34 + s2 * 26, on = !flick() || (i + s2) % 2; PR(lx, ly + 3, 6, 7, '#6a5a4a'); PO([[lx - 1, ly + 3], [lx + 7, ly + 3], [lx + 5, ly - 2], [lx + 1, ly - 2]], on ? '#ffe680' : '#7a7260'); if (on) glow(lx + 3, ly + 1, 6, '#ffe680', .6 + .3 * Math.sin(t * 2 + i + s2)); } }
      PR(x0, FLOOR, W, 30, '#8a6a4a'); for (let x = Math.floor(x0 / 18) * 18; x < x1; x += 18) PR(x, FLOOR, 1, 30, '#6a4e36'); PR(x0, FLOOR, W, 2, '#4a3624');
      PR(120, 128, 56, 38, '#5a3e2a'); PR(120, 128, 56, 3, '#9a6a44'); PR(150, 118, 18, 10, '#2a2a34'); PR(152, 120, 14, 5, '#4ac28a'); PR(124, 122, 8, 6, '#ffe680');
      PR(88, 140, 12, 26, '#c06a3a'); for (let k = 0; k < 5; k++) PE(94 + Math.sin(k * 1.4) * 6, 134 - k * 6, 5, 3, k % 2 ? '#3a9a4a' : '#5ac06a');
      for (let x = Math.floor(x0 / 10) * 10; x < x1; x += 10) for (let y = FLOOR + 2; y < 196; y += 6) if (((x / 10) + (y - FLOOR - 2) / 6) % 2) PR(x, y, 10, 6, '#7a5c40');
      // light: two pendant lamps, warm pools on the floor, the sunset through the glass
      for (const lx of [104, 152]) { PR(lx, 18, 1, 4, '#101010'); PO([[lx - 6, 28], [lx + 7, 28], [lx + 3, 22], [lx - 2, 22]], '#2a8a7a'); PR(lx - 2, 28, 5, 1, '#fff4c0'); LIT(lx, 30, 42, '#ffd890', .22); RAY(lx - 5, 11, lx - 20, 42, 29, FLOOR + 8, '#ffe2a0', .07); LIT(lx, FLOOR + 6, 30, '#ffd890', .2, 6); }
      RAY(6, 76, 30, 90, 122, FLOOR + 30, '#ff9a5a', .08);
      LG(x0, 0, W, 50, [[0, 'rgba(0,0,0,.4)'], [1, 'rgba(0,0,0,0)']]);
      SHD(148, FLOOR + 1, 34, 5, .55); SHD(94, FLOOR + 1, 10, 3, .5);
      if (flick()) PD(x0, 0, W, 196, '#000000', 8);
    } else if (era === 2) {
      PR(x0, 0, W, FLOOR, '#2a2e36');
      for (let x = Math.floor(x0 / 44) * 44; x < x1; x += 44) { PR(x, 0, 7, FLOOR, '#3e434c'); PR(x + 1, 0, 1, FLOOR, '#565c66'); for (let y = 10; y < FLOOR; y += 12) PR(x + 2, y, 3, 1, '#2a2e36'); }
      for (let i = 0; i < 4; i++) { const wx = 10 + i * 44; PE(wx + 14, 14, 14, 8, '#9ac4e8'); LG(wx, 14, 28, 44, [[0, '#9ac4e8'], [1, '#e0f0ff']]); for (let k = 1; k < 4; k++) PR(wx + k * 7, 6, 1, 52, '#3e434c'); for (let k = 1; k < 6; k++) PR(wx, 14 + k * 8, 28, 1, '#3e434c'); PR(wx + 13, 6, 2, 52, '#2a2e36'); PR(wx, 34, 28, 2, '#2a2e36'); PR(wx - 2, 57, 32, 2, '#565c66'); }
      // pipes along the wall and a stack of crates
      PR(x0, 80, W, 4, '#7a4e3a'); PR(x0, 80, W, 1, '#a06a50'); PR(x0, 88, W, 3, '#3a6a6a'); for (let x = Math.floor(x0 / 36) * 36; x < x1; x += 36) { PR(x + 10, 79, 3, 6, '#5a3a2a'); PR(x + 24, 87, 3, 5, '#2a4a4a'); }
      PR(2, 134, 26, 32, '#8a6a3a'); PR(2, 134, 26, 2, '#b08a50'); PR(2, 149, 26, 1, '#6a4e2a'); PR(14, 134, 1, 32, '#6a4e2a'); PR(6, 112, 20, 22, '#9a7a44'); PR(6, 112, 20, 2, '#c09a5a'); PR(9, 118, 14, 3, '#e8c040'); PR(9, 121, 14, 1, '#2a2e36');
      PR(x0, 4, W, 4, '#565c66'); PR(x0, 66, W, 5, '#4a4f58'); for (let x = Math.floor(x0 / 10) * 10; x < x1; x += 10) PR(x, 66, 1, 5, '#2a2e36');
      PR(x0, 128, W, 8, '#1c1e24'); PR(x0, 128, W, 2, '#6a707a'); for (let x = Math.floor(x0 / 6) * 6; x < x1; x += 6) PR(x + ((t * 18) % 6), 132, 2, 2, '#3a3e46');
      for (let i = 0; i < 12; i++) { const cx2 = x0 + ((i * 30 + t * 18) % (W + 30)) - 15; PR(cx2, 120, 8, 8, '#8a7a6a'); PO([[cx2 - 1, 120], [cx2 + 9, 120], [cx2 + 7, 115], [cx2 + 1, 115]], '#ffe680'); }
      for (let x = Math.floor(x0 / 30) * 30; x < x1; x += 30) PR(x + 4, 136, 4, 30, '#30343c');
      // the robot arm, welding
      const ang = Math.sin(t * 1.3) * .5, ax = 150, ay = 70, bx = ax + Math.cos(1.2 + ang) * 26, by = ay + Math.sin(1.2 + ang) * 26, cx3 = bx + Math.cos(.4 - ang) * 22, cy3 = by + Math.sin(.4 - ang) * 22;
      PR(ax - 8, 60, 16, 10, '#e8a020'); for (let k = 0; k <= 10; k++) { PR(lp(ax, bx, k / 10) - 2, lp(ay, by, k / 10) - 2, 5, 5, '#e8a020'); PR(lp(bx, cx3, k / 10) - 2, lp(by, cy3, k / 10) - 2, 4, 4, '#d89018'); }
      PE(bx, by, 3, 3, '#5a5a5a'); PR(cx3 - 1, cy3, 3, 5, '#c0c0c0');
      if (Math.sin(t * 7) > .2) { glow(cx3, cy3 + 6, 10, '#ffffff', 1); for (let k = 0; k < 2; k++) fxAdd({ x: cx3, y: cy3 + 6, vx: (R() - .5) * 60, vy: -20 - R() * 30, g: 120, life: .5, c: R() < .5 ? '#ffe680' : '#ffffff', s: 1 }); }
      if (R() < .3) fxAdd({ k: 'soft', x: 22 + R() * 6, y: 110, vx: (R() - .5) * 4, vy: -12, life: 2.4, c: '#e8eef4', s: 8 });
      PR(14, 112, 16, 16, '#3e434c'); PR(14, 112, 16, 2, '#6a707a');
      PR(x0, FLOOR, W, 30, '#43464c'); PD(x0, FLOOR, W, 30, '#2a2c30', 6); for (let x = Math.floor(x0 / 30) * 30; x < x1; x += 30) PR(x, FLOOR + 10, 16, 2, '#e8c040');
      for (let x = Math.floor(x0 / 8) * 8; x < x1; x += 8) PO([[x, FLOOR], [x + 4, FLOOR], [x + 2, FLOOR + 4], [x - 2, FLOOR + 4]], '#e8c040');
      // light: sun shafts through the tall windows, a hanging lamp, the welder's flash, shadows
      LG(x0, 0, W, 60, [[0, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']]);
      if (!flick()) for (let i = 0; i < 4; i++) { const wx = 10 + i * 44; RAY(wx, 28, wx + 26, 36, 40, FLOOR + 24, '#dff0ff', .09 + .02 * Math.sin(t * .7 + i)); }
      PR(96, 8, 1, 30, '#101010'); PO([[89, 44], [104, 44], [100, 38], [93, 38]], '#4a5058'); PR(94, 44, 5, 1, '#fff4c0'); LIT(96, 46, 40, '#ffe8b0', .2); LIT(96, FLOOR + 4, 34, '#ffe8b0', .18, 6);
      if (Math.sin(t * 7) > .2) LIT(cx3, cy3 + 6, 46, '#bfe0ff', .32);
      SHD(15, FLOOR + 2, 17, 3, .55); LIT(x0 + W / 2, 140, 120, '#000000', .25, 8, 'source-over');
      if (flick()) PD(x0, 0, W, 196, '#000000', 8);
    } else if (era === 3) {
      PR(x0, 0, W, FLOOR, '#e8eef2');
      PR(x0, 0, W, 14, '#cfd8de'); for (let x = Math.floor(x0 / 40) * 40; x < x1; x += 40) { PR(x + 8, 10, 24, 3, '#ffffff'); LIT(x + 20, 14, 26, '#ffffff', .25, 8); }
      LG(6, 18, 164, 66, [[0, '#5aaee6'], [1, '#d8f0ff']]);
      for (let i = 0; i < 3; i++) { const cx = 6 + ((t * 2 + i * 60) % 190) - 10; PE(cx, 28 + i * 9, 12, 3, '#ffffff'); PE(cx + 6, 26 + i * 9, 7, 3, '#ffffff'); }
      for (let i = 0; i < 15; i++) { const bx = 6 + i * 11, bh = 8 + (i * 37) % 20; PR(bx, 84 - bh, 9, bh, '#a4c8de'); PR(bx + 2, 86 - bh, 2, 1, '#d4ecf8'); }
      LG(6, 84, 164, 30, [[0, '#3a8ac0'], [1, '#2a6a9a']]); for (let i = 0; i < 12; i++) PR(8 + ((i * 17 + t * 6) % 158), 90 + (i % 3) * 7, 6, 1, '#cfeaff');
      for (let i = 0; i < 8; i++) { const tx3 = 12 + i * 21; PR(tx3 + 4, 70, 3, 14, '#6a4a2a'); PE(tx3 + 5, 64, 8, 8, i % 2 ? '#3a9a4a' : '#4ab05a'); PE(tx3 + 3, 62, 3, 3, '#6ad07a'); }
      for (let k = 0; k < 3; k++) PO([[22 + k * 56, 18], [34 + k * 56, 18], [12 + k * 56, 114], [0 + k * 56, 114]], 'rgba(255,255,255,.16)');
      for (let i = 0; i < 5; i++) PR(6 + i * 41, 18, 2, 96, '#c8d4dc'); PR(6, 18, 164, 2, '#c8d4dc'); PR(6, 112, 164, 2, '#c8d4dc');
      PE(150, 48, 10, 10, '#0d0a16'); PE(150, 48, 8, 8, '#c6ff3d'); PR(146, 44, 8, 3, '#0d0a16'); PR(148, 47, 4, 2, '#0d0a16'); PR(146, 49, 8, 3, '#0d0a16');
      const dx = 60 + Math.sin(t * .6) * 40, dy = 40 + Math.sin(t * 1.3) * 6; PR(dx - 6, dy, 12, 3, '#2a2e36'); PR(dx - 9, dy - 2, 6, 1, Math.sin(t * 40) > 0 ? '#9aa4ae' : '#5a646e'); PR(dx + 3, dy - 2, 6, 1, Math.sin(t * 40) > 0 ? '#5a646e' : '#9aa4ae'); PR(dx - 1, dy + 3, 2, 1, '#ff4a4a');
      PR(x0, FLOOR, W, 30, '#bca88c'); for (let y = FLOOR; y < 196; y += 5) { PR(x0, y, W, 1, '#a8927a'); for (let x = Math.floor(x0 / 30) * 30 + (y % 2) * 15; x < x1; x += 30) PR(x, y, 1, 5, '#a8927a'); }
      for (let k = 0; k < 4; k++) PO([[8 + k * 41, FLOOR], [40 + k * 41, FLOOR], [56 + k * 41, 196], [20 + k * 41, 196]], 'rgba(255,248,220,.22)');
      LG(x0, 114, W, FLOOR - 114, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(60,70,90,.12)']]);
      for (let i = 0; i < 2; i++) { const kx = 104 + i * 40; PR(kx, 134, 36, 4, '#f4f4f4'); PR(kx + 3, 138, 3, 28, '#9aa4ae'); PR(kx + 30, 138, 3, 28, '#9aa4ae'); PR(kx + 8, 116, 20, 16, '#1a1f2a'); PR(kx + 9, 117, 18, 14, '#0e2236'); for (let l = 0; l < 5; l++) PR(kx + 10, 118 + l * 2.6, 4 + ((l * 5 + Math.floor(t * 3)) % 12), 1, l % 2 ? '#4ac28a' : '#7ad8ff'); PR(kx + 16, 132, 4, 2, '#555'); }
      PR(10, 148, 18, 18, '#d07a4a'); PE(19, 148, 9, 3, '#b0603a'); for (let k = 0; k < 6; k++) PE(19 + Math.sin(k * 1.3) * 8, 140 - k * 6, 6, 3, k % 2 ? '#3a9a4a' : '#5ac06a');
      SHD(122, FLOOR + 1, 20, 3, .35); SHD(162, FLOOR + 1, 20, 3, .35); SHD(19, FLOOR + 1, 12, 3, .4);
      PE(60, 160, 14, 7, '#ff5fa2'); PE(60, 157, 10, 4, '#ff8ac0');
      LIT(88, 66, 110, '#fff8e0', .12, 60);
    } else if (era === 4) {
      PR(x0, 0, W, FLOOR, '#14162a');
      LG(4, 10, 172, 118, [[0, '#06081a'], [.55, '#18184a'], [1, '#4a2a5e']]);
      for (let i = 0; i < 40; i++) { const sx = 6 + (i * 37) % 168, sy = 12 + (i * 19) % 50; if (Math.sin(t * 1.7 + i) > 0) PR(sx, sy, 1, 1, '#cfd8ff'); }
      LIT(150, 30, 26, '#e8e8ff', .3); PE(150, 30, 7, 7, '#f0f0e0'); PE(152, 28, 6, 6, '#0a0c22');
      BEAM(40, 128, -1.25 + Math.sin(t * .4) * .35, 150, 9, '#bfd0ff', .14); BEAM(132, 128, -1.9 + Math.sin(t * .3 + 1) * .3, 150, 9, '#ffd0f0', .1);
      const lit = cl(((f.hype || 50) - 15) / 85, .05, 1);
      for (let i = 0; i < 22; i++) { const bx = 6 + (i * 29) % 164, bw = 9 + (i * 13) % 14, bh = 30 + (i * 31) % 66; PR(bx, 128 - bh, bw, bh, i % 3 ? '#1c2244' : '#232a52'); PR(bx, 128 - bh, bw, 1, '#3a4478');
        for (let y = 128 - bh + 3; y < 125; y += 5) for (let x = bx + 2; x < bx + bw - 1; x += 4) if (((x * 7 + y * 13 + i) % 10) / 10 < lit * .85 + .04) PR(x, y, 2, 2, ((x + y) % 3) ? '#ffe680' : '#bfe6ff'); }
      for (let i = 0; i < 5; i++) PR(4 + i * 43, 10, 2, 118, '#3a3e5a'); PR(4, 10, 172, 2, '#3a3e5a'); PR(4, 126, 172, 3, '#3a3e5a');
      { const tb = 6 + (13 * 29) % 164; if (Math.sin(t * 3) > .3) { PR(tb + 5, 128 - (30 + (13 * 31) % 66) - 3, 2, 2, '#ff6a5a'); LIT(tb + 6, 128 - (30 + (13 * 31) % 66) - 2, 6, '#ff6a5a', .6); } }
      LG(4, 92, 172, 36, [[0, 'rgba(90,60,150,0)'], [1, 'rgba(90,60,150,.4)']]);
      for (let i = 0; i < 9; i++) { const dx = 8 + (i * 47) % 164, dy = 12 + ((t * (6 + i % 3 * 3) + i * 23) % 110); PR(dx, dy, 1, 3, 'rgba(200,215,255,.45)'); }
      PR(x0, FLOOR, W, 30, '#1a1628'); PR(x0, FLOOR, W, 2, '#4a4068');
      // the polished floor mirrors the lit city
      LG(x0, FLOOR, W, 30, [[0, 'rgba(110,120,220,.22)'], [1, 'rgba(0,0,0,0)']]);
      for (let i = 0; i < 14; i++) { const rx = 8 + (i * 29) % 164; PR(rx, FLOOR + 3, 2, 10 + (i * 7) % 12, i % 3 ? 'rgba(255,230,128,.16)' : 'rgba(190,230,255,.14)'); }
      PR(118, 140, 58, 5, '#2a1e18'); PR(118, 140, 58, 1, '#6a4a34'); PR(124, 145, 5, 21, '#1a1410'); PR(168, 145, 5, 21, '#1a1410'); PE(146, 134, 6, 5, '#c6ff3d'); LIT(146, 138, 34, '#c6ff3d', .3); LIT(146, 141, 28, '#c6ff3d', .2, 4);
      SHD(146, FLOOR + 1, 32, 4, .6); SHD(30, FLOOR + 1, 10, 3, .5);
      PE(30, 150, 9, 9, '#3a6ab0'); PR(24, 146, 6, 4, '#4ac28a'); PR(32, 152, 5, 3, '#4ac28a'); PR(29, 159, 3, 7, '#6a6a7a');
      if (R() < .5) fxAdd({ k: 'rain', x: 4 + R() * 172, y: 10, vx: -4, vy: 70, life: 1.6, c: 'rgba(160,180,255,.35)' });
    } else {
      PR(x0, 0, W, FLOOR, '#070914');
      for (let i = 0; i < 70; i++) { const sx = x0 + (i * 53) % W, sy = (i * 29) % 80; if (Math.sin(t * 2 + i) > -.4) PR(sx, sy, 1, 1, i % 6 ? '#cfd8ff' : '#ffe680'); }
      LG(x0, 0, W, FLOOR, [[0, '#04050e'], [.6, '#0c1226'], [1, '#141c36']]);
      PE(88, 170, 120, 110, '#0e1226');
      const pw2 = f.power || .4, cx3 = 88, cy3 = 82;
      LIT(cx3, cy3, 90 + pw2 * 40, '#c6ff3d', .18 + pw2 * .22 + .04 * Math.sin(t * 3));
      p.save(); p.globalCompositeOperation = 'lighter'; for (let k = 0; k < 3; k++) { const rr = ((t * 22 + k * 24) % 72); p.strokeStyle = RGBA('#c6ff3d', .35 * (1 - rr / 72)); p.lineWidth = 1; p.beginPath(); p.ellipse(cx3, cy3, rr + 12, (rr + 12) * .34, 0, 0, TAU); p.stroke(); } p.restore();
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + t * .5, xx = cx3 + Math.cos(a) * 46, yy = cy3 + Math.sin(a) * 15; if (Math.sin(a) > 0) continue; PR(xx - 3, yy - 5, 6, 10, '#4a5468'); }
      PE(cx3, cy3, 16, 16, '#1a2a18'); PE(cx3, cy3, 12, 12, '#7ad030'); PE(cx3, cy3, 8, 8, '#c6ff3d'); PE(cx3, cy3, 4, 4, '#ffffff'); LIT(cx3, cy3, 26, '#ffffff', .35 + .2 * Math.sin(t * 5));
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + t * .5, xx = cx3 + Math.cos(a) * 46, yy = cy3 + Math.sin(a) * 15; if (Math.sin(a) <= 0) continue; PR(xx - 3, yy - 5, 6, 10, '#9aa4b8'); PR(xx - 3, yy - 5, 6, 1, '#dfe6f4'); }
      if (Math.sin(t * 9) > .3) { const ta = t * 3, ex = cx3 + Math.cos(ta) * 40, ey = cy3 + Math.sin(ta) * 13; for (let k = 0; k < 8; k++) PR(lp(cx3, ex, (k + 1) / 8) + (R() - .5) * 6, lp(cy3, ey, (k + 1) / 8) + (R() - .5) * 6, 1, 1, '#eaffb0'); }
      PR(cx3 - 32, cy3 + 24, 64, 6, '#3a4058'); PR(cx3 - 6, cy3 + 30, 12, 46, '#262c44'); PR(cx3 - 6, cy3 + 30, 2, 46, '#3a4260');
      for (let i = 0; i < 2; i++) { const kx = 130 + i * 22; PR(kx, 140, 18, 26, '#2a3048'); PR(kx + 2, 142, 14, 8, '#0a1424'); for (let l = 0; l < 3; l++) PR(kx + 3 + l * 4, 154, 2, 2, (Math.floor(t * 4 + l + i) % 3) ? '#c6ff3d' : '#ff5a4a'); PR(kx + 3, 144, 2 + ((Math.floor(t * 5) + i * 3) % 10), 1, '#4aff8a'); }
      PR(x0, FLOOR, W, 30, '#161a2a'); for (let x = Math.floor(x0 / 16) * 16; x < x1; x += 16) PR(x, FLOOR, 1, 30, '#262c44'); PR(x0, FLOOR, W, 2, '#c6ff3d');
      PR(x0, 120, W, 2, '#3a4058'); for (let x = Math.floor(x0 / 10) * 10; x < x1; x += 10) PR(x, 120, 1, 46, '#1e2438');
      LIT(cx3, FLOOR + 6, 80, '#c6ff3d', .22, 8); RAY(cx3 - 6, 12, cx3 - 40, 80, cy3 + 30, FLOOR + 30, '#c6ff3d', .06);
      for (let i = 0; i < 2; i++) { const kx = 130 + i * 22; LIT(kx + 9, 146, 14, '#4aff8a', .25); }
      LG(x0, 0, 14, 196, [[0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']], 1);
      if (R() < .4) { const a = R() * TAU; fxAdd({ x: cx3 + Math.cos(a) * 20, y: cy3 + Math.sin(a) * 8, vx: Math.cos(a) * 14, vy: Math.sin(a) * 6 - 4, life: 1.6, c: R() < .6 ? '#c6ff3d' : '#ffffff', s: 1 }); }
    }
    PD(x0, 0, W, 8, '#000000', 6); PD(x0, 0, 6, 196, '#000000', 5);
  }
  // tiny sign lettering on the stage, 3x5 pixel font
  const F35 = {'A': '####.#####.##.#', 'C': '####..#..#..###', 'G': '####..#.##.####', 'H': '#.##.#####.##.#', 'I': '###.#..#..#.###', 'L': '#..#..#..#..###', 'M': '#.########.##.#', 'O': '####.##.##.####', 'R': '##.#.###.#.##.#', 'S': '####..###..####', 'T': '###.#..#..#..#.', 'W': '#.##.########.#', ' ': '...............' };
  function tx2(s, cx, y, col) { const w = s.length * 4 - 1; let x = Math.round(cx - w / 2); for (const ch of s) { const m = F35[ch] || ''; for (let i = 0; i < m.length; i++) if (m[i] === '#') PR(x + i % 3, y + Math.floor(i / 3), 1, 1, col); x += 4; } }

  /* ---------- meter icons (main canvas, 8x8 at any size) ---------- */
  const ICON = {
    cash: ['..####..', '.#$$$$#.', '#$$##$$#', '#$#$$$$#', '#$$##$$#', '#$$$$#$#', '.#$##$#.', '..####..'],
    team: ['.##..##.', '#$$##$$#', '#$$##$$#', '.##..##.', '########', '#$$##$$#', '#$$##$$#', '########'],
    tech: ['...##...', '.#.##.#.', '..####..', '###..###', '###..###', '..####..', '.#.##.#.', '...##...'],
    hype: ['......#.', '....##$#', '..##$$$#', '##$$$$$#', '##$$$$$#', '..##$$$#', '....##$#', '......#.'],
    backers: ['...##...', '..#$$#..', '.######.', '.#.#.#..', '.#.#.#..', '.#.#.#..', '########', '########'],
    planet: ['..####..', '.#$$##$#', '#$##$$$#', '#$$$#$$#', '#$#$$$##', '#$$$##$#', '.#$#$$#.', '..####..'],
  };
  function icon(g, k, x, y, s, col) { const rows = ICON[k]; for (let r = 0; r < 8; r++) for (let c2 = 0; c2 < 8; c2++) { const ch = rows[r][c2]; if (ch === '.') continue; g.fillStyle = ch === '#' ? col : shade(col, .45); g.fillRect(x + c2 * s, y + r * s, s, s); } }
