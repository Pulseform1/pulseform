  /* ---------- drawing the screens ---------- */
  // One look throughout: warm charcoal like a chess club app, a green-and-cream board, raised buttons, purple for Chaos.
  const INK = '#f5f4f1', MUT = '#a9a7a2', PAN = '#262421', PAN2 = '#3a3733', PAN3 = '#45423e', EDGE = '#403d39', GRN = '#81b64c', GRNH = '#95c760', PUR = '#c77dff';
  function button(g, label, x, y, w, h, fn, o = {}) {
    const hv = mx >= x && mx <= x + w && my >= y && my <= y + h && !o.off, col = o.off ? '#2e2c29' : o.col || GRN, dy = hv && !o.flat ? -2 : 0;
    // a raised button: a darker lip under the face
    if (!o.flat) { rr(g, x, y + 4, w, h, 10); g.fillStyle = o.off ? '#22201e' : shadeC(col, -.35); g.fill(); }
    rr(g, x, y + dy, w, h, 10); g.fillStyle = hv && o.flat ? shadeC(col, .12) : col; g.fill();
    if (o.ring) { rr(g, x - 1.5, y + dy - 1.5, w + 3, h + 3, 11); g.strokeStyle = o.ring; g.lineWidth = 3; g.stroke(); }
    if (label) txt(g, label, x + w / 2, y + dy + h / 2 + 1, o.font || HF(o.size || 18), o.off ? '#5e5b56' : o.ink || '#ffffff', 'center');
    if (!o.off) btns.push({ x, y, w, h, fn });
    if (hv) hover = label;
    return hv;
  }
  const shadeC = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => cl(Math.round(v + (k < 0 ? v * k : (255 - v) * k)), 0, 255); return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; };
  function card(g, x, y, w, h, o = {}) { rr(g, x, y, w, h, 12); g.fillStyle = o.fill || PAN; g.fill(); if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = 2; g.stroke(); } }
  function bg(g) {
    const v = K.view, gr = g.createRadialGradient(400, 300, 100, 640, 360, 1000); gr.addColorStop(0, '#3a3632'); gr.addColorStop(1, '#262421'); g.fillStyle = gr; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  }
  // little drawn icons (so they look the same on every computer)
  function icon(g, k, x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s / 24, s / 24); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round';
    if (k === 'bomb') { g.beginPath(); g.arc(11, 14, 8, 0, TAU); g.fill(); g.fillRect(9, 4, 5, 4); g.beginPath(); g.moveTo(12, 4); g.quadraticCurveTo(15, 0, 19, 2); g.stroke(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(20, 2, 2.4, 0, TAU); g.fill(); }
    if (k === 'glue') { g.beginPath(); g.moveTo(12, 2); g.quadraticCurveTo(20, 12, 19, 16); g.arc(12, 16, 7, 0, Math.PI); g.quadraticCurveTo(4, 12, 12, 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(9, 15, 2, 0, TAU); g.fill(); }
    if (k === 'snare') { g.beginPath(); g.arc(12, 12, 9, 0, TAU); g.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(12 + Math.cos(a) * 9, 12 + Math.sin(a) * 9); g.lineTo(12 + Math.cos(a + .2) * 4, 12 + Math.sin(a + .2) * 4); g.stroke(); } }
    if (k === 'shove') { g.beginPath(); g.moveTo(3, 12); g.lineTo(17, 12); g.stroke(); g.beginPath(); g.moveTo(13, 6); g.lineTo(20, 12); g.lineTo(13, 18); g.stroke(); g.beginPath(); g.moveTo(3, 7); g.lineTo(9, 7); g.moveTo(3, 17); g.lineTo(9, 17); g.stroke(); }
    if (k === 'flip') { g.beginPath(); g.moveTo(5, 9); g.lineTo(19, 9); g.moveTo(15, 5); g.lineTo(19, 9); g.lineTo(15, 13); g.moveTo(19, 16); g.lineTo(5, 16); g.moveTo(9, 12); g.lineTo(5, 16); g.lineTo(9, 20); g.stroke(); }
    if (k === 'flag') { g.beginPath(); g.moveTo(6, 22); g.lineTo(6, 3); g.stroke(); g.beginPath(); g.moveTo(6, 4); g.lineTo(19, 7); g.lineTo(6, 12); g.fill(); }
    if (k === 'coach') { g.beginPath(); g.moveTo(3, 18); g.lineTo(9, 11); g.lineTo(13, 15); g.lineTo(21, 5); g.stroke(); g.beginPath(); g.moveTo(16, 5); g.lineTo(21, 5); g.lineTo(21, 10); g.stroke(); }
    if (k === 'lock') { g.beginPath(); g.arc(12, 9, 5, Math.PI, 0); g.stroke(); g.fillRect(5, 10, 14, 11); }
    if (k === 'clock') { g.beginPath(); g.arc(12, 13, 9, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(12, 13); g.lineTo(12, 8); g.moveTo(12, 13); g.lineTo(16, 15); g.stroke(); g.fillRect(10, 1, 4, 3); }
    if (k === 'home') { g.beginPath(); g.moveTo(3, 12); g.lineTo(12, 4); g.lineTo(21, 12); g.stroke(); g.fillRect(6, 12, 12, 9); }
    g.restore();
  }

  /* ---------- the hype menu: stage, glass panel, title, glowing buttons ---------- */
  // a soft round glow in a colour, made once
  const GLOWS = {};
  function glowSprite(col) { if (GLOWS[col]) return GLOWS[col]; const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), gr = q.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); return (GLOWS[col] = c); }
  let menuAt = 0, menuLast = -9, EMB = [], SKY = null; const PCACHE = {}; let TCACHE = null;
  // CHAOS with its glow, drawn once: the picture, a white mask of the letters, and a scratch canvas for the light sweep
  function titleCache() {
    if (TCACHE && TCACHE.ok) return TCACHE; const w = 420, h = 130, m = 2, mk = () => { const c = document.createElement('canvas'); c.width = w * m; c.height = h * m; return c; };
    const c = mk(), q = c.getContext('2d'); q.scale(m, m); q.font = HF(74, 900); q.textAlign = 'center'; q.textBaseline = 'middle';
    q.save(); q.shadowColor = 'rgba(199,125,255,.8)'; q.shadowBlur = 26; q.fillStyle = 'rgba(80,30,120,.9)'; q.fillText('CHAOS', w / 2 + 3, h / 2 + 5); q.restore();
    const tg = q.createLinearGradient(w / 2 - 160, 0, w / 2 + 160, 0); tg.addColorStop(0, '#f0b8ff'); tg.addColorStop(.5, '#c77dff'); tg.addColorStop(1, '#8a4dff'); q.fillStyle = tg; q.fillText('CHAOS', w / 2, h / 2);
    const mask = mk(), mq = mask.getContext('2d'); mq.scale(m, m); mq.font = q.font; mq.textAlign = 'center'; mq.textBaseline = 'middle'; mq.fillStyle = '#fff'; mq.fillText('CHAOS', w / 2, h / 2);
    const s = mk(); let ok = true; try { ok = !document.fonts || document.fonts.check(q.font); } catch (e) {} TCACHE = { c, mask, s, sq: s.getContext('2d'), w, h, ok }; return TCACHE;
  }
  for (let i = 0; i < 40; i++) EMB.push({ x: R() * 1280, y: R() * 720, v: 20 + R() * 50, s: 1 + R() * 2.5, w: R() * TAU, c: R() < .6 ? '199,125,255' : '255,210,63' });
  function menuStage(g, mt, chaos) {
    const v = K.view, W = v.x1 - v.x0, H = v.y1 - v.y0;
    // night sky with a coloured glow behind the title
    if (!SKY) { SKY = document.createElement('canvas'); SKY.width = 64; SKY.height = 256; const q = SKY.getContext('2d'), sk = q.createLinearGradient(0, 0, 0, 256); sk.addColorStop(0, '#120c1c'); sk.addColorStop(.55, '#1d1428'); sk.addColorStop(1, '#0d0a12'); q.fillStyle = sk; q.fillRect(0, 0, 64, 256); }
    g.drawImage(SKY, v.x0, v.y0, W, H);
    const pulse = .5 + .5 * Math.sin(T * 1.6); g.save(); g.globalAlpha = chaos ? .42 + .16 * pulse : .34 + .14 * pulse; g.drawImage(glowSprite(chaos ? '#c77dff' : '#81b64c'), 640 - 560, 120 - 560, 1120, 1120); g.restore();
    // the board floor in perspective, rolling towards you
    const hz = 410, rows = 10, cols = 14, sc = (T * .6) % 1;
    for (let r = rows - 1; r >= 0; r--) { const z0 = r + 1 - sc, z1 = r - sc; if (z1 < -.02) continue; const y0 = hz + 300 / (z0 + 1), y1 = hz + 300 / (Math.max(0, z1) + 1), k0 = 1 / (z0 + 1), k1 = 1 / (Math.max(0, z1) + 1);
      for (let c = 0; c < cols; c++) { const cx0 = c - cols / 2, xa = 640 + cx0 * 150 * k0, xb = 640 + (cx0 + 1) * 150 * k0, xc = 640 + (cx0 + 1) * 150 * k1, xd = 640 + cx0 * 150 * k1;
        const dark = (c + r + Math.floor(T * .6)) % 2 === 0, fade = Math.min(1, (1 - z1 / rows) * 1.4) * .55; g.fillStyle = dark ? 'rgba(60,40,90,' + fade + ')' : 'rgba(110,80,150,' + fade * .8 + ')';
        g.beginPath(); g.moveTo(xa, y0); g.lineTo(xb, y0); g.lineTo(xc, y1); g.lineTo(xd, y1); g.fill(); } }
    // glowing grid lines across the floor
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = chaos ? 'rgba(199,125,255,.22)' : 'rgba(150,210,110,.2)'; g.lineWidth = 1.2;
    for (let c = 0; c <= cols; c++) { const cx0 = c - cols / 2; g.beginPath(); g.moveTo(640 + cx0 * 150 / (rows + 1), hz + 300 / (rows + 1)); g.lineTo(640 + cx0 * 150, hz + 300); g.stroke(); }
    const hg = g.createLinearGradient(0, hz - 30, 0, hz + 40); hg.addColorStop(0, 'rgba(255,170,240,0)'); hg.addColorStop(.5, chaos ? 'rgba(220,140,255,.35)' : 'rgba(170,230,120,.3)'); hg.addColorStop(1, 'rgba(255,170,240,0)'); g.fillStyle = hg; g.fillRect(v.x0, hz - 30, W, 70); g.restore();
    // pieces drifting at different depths
    drawDrift(g, 1 / 60);
    // embers rising
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const e of EMB) { e.y -= e.v / 60; e.w += .03; if (e.y < -10) { e.y = 730; e.x = R() * 1280; } const x = e.x + Math.sin(e.w) * 12, a = .35 + .35 * Math.sin(e.w * 2); g.fillStyle = 'rgba(' + e.c + ',' + a + ')'; g.beginPath(); g.arc(x, e.y, e.s, 0, TAU); g.fill(); }
    g.restore();
  }
  // a dark glass panel with a light that runs round its edge
  function glassPanel(g, x, y, w, h, mt, chaos) {
    // the shadowed panel is drawn once and reused (blurred shadows are slow to redraw every frame)
    const key = w + 'x' + h; if (!PCACHE[key]) { const c = document.createElement('canvas'), m = 2, pad = 70; c.width = (w + pad * 2) * m; c.height = (h + pad * 2) * m; const q = c.getContext('2d'); q.scale(m, m);
      q.save(); q.shadowColor = 'rgba(0,0,0,.6)'; q.shadowBlur = 40; q.shadowOffsetY = 14; rr(q, pad, pad, w, h, 18); q.fillStyle = 'rgba(24,20,30,.86)'; q.fill(); q.restore();
      const gr = q.createLinearGradient(0, pad, 0, pad + 200); gr.addColorStop(0, 'rgba(255,255,255,.06)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); rr(q, pad, pad, w, h, 18); q.fillStyle = gr; q.fill(); PCACHE[key] = { c, pad }; }
    const pc = PCACHE[key]; g.drawImage(pc.c, x - pc.pad, y - pc.pad, w + pc.pad * 2, h + pc.pad * 2);
    glowEdge(g, x, y, w, h, chaos ? PUR : GRN, mt, 18, .55);
  }
  // an edge with a bright spot travelling round it
  function glowEdge(g, x, y, w, h, col, mt, rad = 10, al = 1) {
    const p = (T * .35) % 1, per = 2 * (w + h), d = p * per, px = d < w ? x + d : d < w + h ? x + w : d < 2 * w + h ? x + w - (d - w - h) : x, py = d < w ? y : d < w + h ? y + (d - w) : d < 2 * w + h ? y + h : y + h - (d - 2 * w - h);
    g.save(); g.globalAlpha = al * .45; rr(g, x, y, w, h, rad); g.strokeStyle = col; g.lineWidth = 2; g.stroke();
    // the travelling light: a ready-made glow, added on top
    g.globalAlpha = al; g.globalCompositeOperation = 'lighter'; g.drawImage(glowSprite(col), px - 60, py - 60, 120, 120); g.restore();
  }
  // the title: CHAOS in a glowing gradient that slams in, a light sweeping across it, and a lit bomb on top
  function hypeTitle(g, mt, chaos) {
    const k = Math.min(1, mt / .35), sl = k < 1 ? 1 + (1 - ease(k)) * 1.6 : 1 + Math.max(0, .06 - (mt - .35) * .3) * Math.sin((mt - .35) * 40), x = 640, y = 82;
    if (mt > .34 && mt < .36 + 1 / 60) { K.shake(6); menuBoom(x, y); }
    g.save(); g.translate(x, y); g.scale(sl, sl);
    const TC = titleCache(); g.drawImage(TC.c, -TC.w / 2, -TC.h / 2, TC.w, TC.h);
    // the light sweep, every few seconds: a gradient cut to the letters on a small scratch canvas, added on top
    const sw = ((T * .45) % 1.6) - .3; if (sw > 0 && sw < 1) { const q = TC.sq, m = 2; q.globalCompositeOperation = 'copy'; q.drawImage(TC.mask, 0, 0); q.globalCompositeOperation = 'source-in'; const sx2 = (TC.w * sw) * m, lg = q.createLinearGradient(sx2 - 60, 0, sx2 + 60, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, 'rgba(255,255,255,.85)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = lg; q.fillRect(0, 0, TC.s.width, TC.s.height);
      g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(TC.s, -TC.w / 2, -TC.h / 2, TC.w, TC.h); g.restore(); }
    g.restore();
    // GAMBIT, spaced out, with gold rules either side
    g.save(); g.font = HF(34, 800); g.textAlign = 'center'; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = '10px'; g.fillStyle = '#fff5dc'; g.fillText('GAMBIT', x + 5, 134); g.restore();
    const rg = g.createLinearGradient(0, 0, 1280, 0); rg.addColorStop(0, 'rgba(255,210,63,0)'); rg.addColorStop(.5, '#ffd23f'); rg.addColorStop(1, 'rgba(255,210,63,0)'); g.fillStyle = rg; g.fillRect(430, 133, 90, 2); g.fillRect(760, 133, 90, 2);
    // a lit bomb sat on the end of the word, sparking
    const bx = x + 140, by = y - 34; icon(g, 'bomb', bx - 14, by - 14, 30, '#1b1a24'); g.save(); g.globalCompositeOperation = 'lighter'; const fl = .6 + .4 * Math.sin(T * 30); g.fillStyle = 'rgba(255,210,63,' + fl + ')'; g.beginPath(); g.arc(bx + 11, by - 13, 4 + fl * 2, 0, TAU); g.fill(); g.restore();
    if (R() < .7) fx({ k: 'spark', x: bx + 11, y: by - 13, vx: (R() - .5) * 160, vy: -40 - R() * 140, g: 400, life: .4, s: 2, c: R() < .5 ? '#ffd23f' : '#ff8a3a' });
    // the two big pieces either side bob and glow
    for (const [p, px, ph] of [['wN', 262, 0], ['bQ', 938, 1.6]]) { const b = Math.sin(T * 1.8 + ph) * 6, hg = g.createRadialGradient(px + 40, 80, 4, px + 40, 80, 70); hg.addColorStop(0, chaos ? 'rgba(199,125,255,.35)' : 'rgba(129,182,76,.3)'); hg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = hg; g.fillRect(px - 40, 0, 160, 160); g.save(); g.translate(px + 40, 120 + b); g.rotate(Math.sin(T * 1.2 + ph) * .06); drawPiece(g, p, -40, -84, 1.15); g.restore(); }
  }
  // a little burst of sparks and a ring
  function menuBoom(x, y) { for (let i = 0; i < 26; i++) { const a = R() * TAU, v = 120 + R() * 260; fx({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 200, life: .55, s: 3, c: ['#ffd23f', '#c77dff', '#ffffff'][i % 3] }); } fx({ k: 'ring', x, y, life: .5, s: 6, c: '#c77dff' }); K.sfx(90, .25, 'sine', .1, -40); K.noise(.15, .08, 900); }
  // big buttons breathe: a glow under them and a shine that sweeps across
  function hypeButton(g, x, y, w, h, col, mt, ph) {
    const p = .5 + .5 * Math.sin(T * 3 + ph * 6);
    g.save(); g.globalAlpha = .25 + p * .2; g.drawImage(glowSprite(col), x - 60, y - 50, w + 120, h + 100); g.restore();
    hypeShine.push({ x, y, w, h, ph });
  }
  const hypeShine = [];
  function drawShines(g) { for (const b of hypeShine.splice(0)) { const s = ((T * .5 + b.ph) % 1.4) - .2; if (s < 0 || s > 1) continue; g.save(); rr(g, b.x, b.y, b.w, b.h, 10); g.clip(); const x = b.x + s * (b.w + 80) - 40, lg = g.createLinearGradient(x - 30, 0, x + 30, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, 'rgba(255,255,255,.35)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.fillRect(b.x, b.y, b.w, b.h); g.restore(); } }

  /* the menu: pick a mode, who sits where, ratings on or off */
  function drawMenu(g) {
    if (T - menuLast > .5) menuAt = T; menuLast = T; const mt = T - menuAt;
    const s = SV(), chaos = s.mode === 'chaos';
    // the stage: a glowing board rolling towards you, embers, pieces drifting at different depths
    menuStage(g, mt, chaos);
    // the panel slides up as the menu opens
    const up = (1 - ease(Math.min(1, mt / .45))) * 60; g.save(); g.translate(0, up); g.globalAlpha = Math.min(1, mt / .3);
    glassPanel(g, 220, 24, 840, chaos ? 672 : 610, mt, chaos);
    hypeTitle(g, mt, chaos);
    txt(g, 'Chess with a live coach, and a third player who brings bombs.', 640, 168, BF(18), '#cfcbd6', 'center');
    // the mode
    [['classic', 'Classic', 'Normal chess, two players', 'flag'], ['chaos', 'Chaos', 'Bombs, glue, snares and shoves', 'bomb']].forEach(([k, n, d, ic], i) => {
      const x = 260 + i * 390, on = s.mode === k, col = k === 'chaos' ? PUR : GRN;
      button(g, '', x, 190, 370, 84, () => { s.mode = k; K.persist(); K.sfx(520, .05, 'triangle', .06); if (k === 'chaos') menuBoom(640 + (i - .5) * 390, 232); }, { col: on ? (k === 'chaos' ? '#3e2a52' : '#2f3d24') : PAN2, ring: on ? col : null, flat: true });
      if (on) glowEdge(g, x, 190, 370, 84, col, mt);
      const bob = on ? Math.sin(T * 4) * 3 : 0; icon(g, ic, x + 20, 212 + bob, 40, on ? col : MUT); if (on && k === 'chaos' && R() < .5) fx({ k: 'spark', x: x + 20 + 40 * 20 / 24, y: 212 + bob + 40 * 2 / 24, vx: (R() - .5) * 120, vy: -60 - R() * 120, g: 300, life: .35, s: 2, c: R() < .5 ? '#ffd23f' : '#ff8a3a' }); txt(g, n, x + 80, 220, HF(24), on ? '#ffffff' : MUT); txt(g, d, x + 80, 250, BF(17), on ? '#dcd8e8' : '#7a7772');
    });
    // the seats
    const rows = chaos ? 3 : 2;
    for (let i = 0; i < rows; i++) {
      const y = 292 + i * 62, st = s.seats[i];
      card(g, 260, y, 760, 54, { fill: PAN2 });
      if (i < 2) drawPiece(g, i ? 'bK' : 'wK', 262, y - 6, .58); else { g.fillStyle = PUR; g.beginPath(); g.arc(285, y + 27, 17, 0, TAU); g.fill(); icon(g, 'bomb', 273, y + 15, 24, '#1b1a24'); }
      const elo = i < 2 && st.kind === 'bot' ? LEVELS[st.lv].elo : 0;
      txt(g, SEATN[i], 336, y + (elo ? 20 : 27), HF(21), i === 2 ? PUR : INK); if (elo) txt(g, 'Bot ~' + elo + ' Elo', 336, y + 41, HF(13), '#a8a397');
      // one segmented control: You, or a bot at one of five levels
      rr(g, 520, y + 8, 486, 38, 10); g.fillStyle = '#2a2825'; g.fill();
      [['You', -1], ['Novice', 0], ['Easy', 1], ['Medium', 2], ['Hard', 3], ['Master', 4]].forEach(([n, lv], k) => { const on = lv < 0 ? st.kind === 'me' : st.kind === 'bot' && st.lv === lv, bx = 523 + k * 80.5;
        button(g, n, bx, y + 11, 77, 32, () => { if (lv < 0) st.kind = 'me'; else { st.kind = 'bot'; st.lv = lv; } K.persist(); K.sfx(560, .03, 'triangle', .05); }, { col: on ? (lv < 0 ? GRN : '#4a7fa8') : '#2a2825', size: 14, flat: true, ink: on ? '#ffffff' : '#8a867e' }); });
    }
    const y2 = 292 + rows * 62 + 8;
    // ratings: a switch
    card(g, 260, y2, 760, 64, { fill: PAN2 });
    icon(g, 'coach', 280, y2 + 18, 28, s.rate ? '#26c2a3' : MUT); txt(g, 'Move ratings', 324, y2 + 22, HF(19), INK); txt(g, 'Live grades and an eval bar', 324, y2 + 46, BF(15), MUT);
    toggle(g, 556, y2 + 18, s.rate, () => { s.rate = !s.rate; K.persist(); });
    // the clock: off, or a time control
    icon(g, 'clock', 628, y2 + 20, 26, s.clock ? '#ffd23f' : MUT); txt(g, 'Clock', 662, y2 + 33, HF(19), INK);
    rr(g, 728, y2 + 13, 278, 38, 10); g.fillStyle = '#2a2825'; g.fill();
    CLOCKS.forEach(([n], k) => { const on = (s.clock | 0) === k; button(g, n, 731 + k * 54.6, y2 + 16, 51, 32, () => { s.clock = k; K.persist(); K.sfx(560, .03, 'triangle', .05); }, { col: on ? (k ? '#b8862a' : GRN) : '#2a2825', size: 14, flat: true, ink: on ? '#ffffff' : '#8a867e' }); });
    hypeButton(g, 260, y2 + 84, 370, 66, GRN, mt, 0); hypeButton(g, 650, y2 + 84, 370, 66, '#4a7fa8', mt, .5);
    button(g, 'PLAY', 260, y2 + 84, 370, 66, () => { const seats = s.seats.slice(0, chaos ? 3 : 2).map(o => Object.assign({}, o, { name: o.kind === 'me' ? 'You' : 'Bot · ' + LEVELS[o.lv].n })); if (!chaos) seats.push({ kind: 'bot', lv: 1 }); newGame(s.mode, seats); }, { size: 26 });
    button(g, chaos ? 'ONLINE · CHAOS' : 'ONLINE · CLASSIC', 650, y2 + 84, 370, 66, () => netOpen(), { size: 22, col: '#4a7fa8' });
    drawShines(g);
    { const L = lvlOf(SV().xp || 0); EQ(); const x = 1068, y = 30, hv = mx >= x && mx <= x + 196 && my >= y && my <= y + 64;
      rr(g, x, y, 196, 64, 14); g.fillStyle = hv ? '#3e2a52' : 'rgba(30,22,40,.9)'; g.fill(); g.strokeStyle = 'rgba(199,125,255,.6)'; g.lineWidth = 2; g.stroke();
      txt(g, 'Lv ' + L.n, x + 16, y + 22, HF(20), '#ffd23f'); txt(g, 'LOCKER', x + 182, y + 22, HF(15), '#f0b8ff', 'right');
      rr(g, x + 16, y + 40, 164, 10, 5); g.fillStyle = '#2a2530'; g.fill(); rr(g, x + 16, y + 40, Math.max(10, 164 * L.into / L.need), 10, 5); g.fillStyle = '#c77dff'; g.fill();
      btns.push({ x, y, w: 196, h: 64, fn: () => { screen = 'locker'; lockTab = 'skin'; K.sfx(520, .05, 'triangle', .06); } }); }
    toggle(g, 260, y2 + 164, !!s.confirm, () => { s.confirm = !s.confirm; K.persist(); }); txt(g, 'Confirm moves', 328, y2 + 179, HF(16), s.confirm ? INK : MUT);
    if (s.played) txt(g, 'Games played ' + s.played + '  ·  wins ' + s.wins, 1020, y2 + 178, BF(15), '#8f8a99', 'right');
    g.restore();
  }
  // an on/off switch
  function toggle(g, x, y, on, fn) { rr(g, x, y, 56, 30, 15); g.fillStyle = on ? '#26a08a' : '#55524c'; g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(on ? x + 41 : x + 15, y + 15, 11, 0, TAU); g.fill(); btns.push({ x: x - 10, y: y - 6, w: 76, h: 42, fn }); }

  function drawBoard(g) {
    applyTheme();
    const P = G.P;
    // the frame
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30; g.shadowOffsetY = 10; rr(g, BX, BY, SQ * 8, SQ * 8, 6); g.fillStyle = DARK; g.fill(); g.restore();
    g.save(); rr(g, BX, BY, SQ * 8, SQ * 8, 6); g.clip();
    for (let s = 0; s < 64; s++) {
      const x = sx(s), y = sy(s), light = (rowOf(s) + colOf(s)) % 2 === 0;
      g.fillStyle = light ? LIGHT : DARK; g.fillRect(x, y, SQ, SQ);
      if (G.last && (s === G.last.f || s === G.last.t)) { g.fillStyle = 'rgba(245,246,130,.5)'; g.fillRect(x, y, SQ, SQ); }
      const fg = forkGlow(s); if (fg > .02) { g.fillStyle = 'rgba(255,122,217,' + Math.min(.4, fg * .26) + ')'; g.fillRect(x, y, SQ, SQ); }
      const wv = waveOf(s); if (wv > .02) { g.fillStyle = 'rgba(255,255,240,' + Math.min(.22, wv * .16) + ')'; g.fillRect(x, y, SQ, SQ); }
      if (s === G.sel) { g.fillStyle = 'rgba(186,202,68,.75)'; g.fillRect(x, y, SQ, SQ); }
    }
    // scorch marks where bombs went off (they fade over a few rounds)
    for (const sc of G.scorch) { const x = sx(sc.sq) + SQ / 2, y = sy(sc.sq) + SQ / 2; g.save(); g.globalAlpha = sc.a * .75; g.translate(x, y); g.rotate(sc.r); const gr = g.createRadialGradient(0, 0, 4, 0, 0, SQ * .55); gr.addColorStop(0, 'rgba(20,14,10,.95)'); gr.addColorStop(.6, 'rgba(40,28,20,.6)'); gr.addColorStop(1, 'rgba(40,28,20,0)'); g.fillStyle = gr; g.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, r = SQ * (.38 + .14 * Math.sin(a * 3 + sc.r)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); }
    for (const c of G.cracks) { const x = sx(c.sq) + SQ / 2, y = sy(c.sq) + SQ / 2; g.save(); g.globalAlpha = c.a * .8; g.strokeStyle = 'rgba(40,20,16,.8)'; g.lineWidth = 2; g.translate(x, y); g.rotate(c.r); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 14, Math.sin(a) * 14); g.lineTo(Math.cos(a + .3) * 26, Math.sin(a + .3) * 26); g.lineTo(Math.cos(a + .1) * 34, Math.sin(a + .1) * 34); g.stroke(); } g.restore(); }
    // the square under the mouse, when it's your move
    const hq = sqAt(mx, my); if (hq >= 0 && !G.over && mine(seatOf()) && G.turn !== 'c') { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(sx(hq), sy(hq), SQ, SQ); }
    g.restore();
    // coordinates
    for (let i = 0; i < 8; i++) { const f = flip ? 7 - i : i, r = flip ? i : 7 - i; txt(g, FILES[f], BX + i * SQ + SQ - 8, BY + SQ * 8 - 9, HF(12), i % 2 ? DARK : LIGHT, 'center'); txt(g, String(r + 1), BX + 6, BY + (7 - i) * SQ + 12, HF(12), i % 2 ? LIGHT : DARK, 'left'); }
    // the king in check glows red
    const ck = G.turn !== 'c' && !G.over && inCheck(P, P.side) ? kingSq(P, P.side) : -1;
    if (ck >= 0) { const x = sx(ck) + SQ / 2, y = sy(ck) + SQ / 2, gr = g.createRadialGradient(x, y, 4, x, y, SQ * .7); gr.addColorStop(0, 'rgba(255,40,40,.95)'); gr.addColorStop(1, 'rgba(255,40,40,0)'); g.fillStyle = gr; g.fillRect(x - SQ / 2, y - SQ / 2, SQ, SQ); }
    if (ck >= 0) checkers(P).forEach((q, i) => bolt(g, sx(q) + SQ / 2, sy(q) + SQ / 2, sx(ck) + SQ / 2, sy(ck) + SQ / 2, i + 1));
    // traps under the pieces
    for (const t of P.traps) { const x = sx(t.sq), y = sy(t.sq); if (t.k === 'glue') drawGlue(g, x, y, T);
      if (t.k === 'snare') { const k = G.snap && G.snap.sq === t.sq ? back(G.snap.t / .35) : 1; g.save(); g.translate(x + SQ / 2, y + SQ / 2); g.scale(k, k); g.translate(-x - SQ / 2, -y - SQ / 2); drawSnare(g, x, y, t.t, T); g.restore(); } }
    // a bomb on its last tick: its blast squares flash red
    for (const t of P.traps) if (t.k === 'bomb' && t.t <= 1) { const k = .45 + .35 * Math.sin(T * 9); for (const q of blastOf(t.sq)) { g.strokeStyle = 'rgba(255,70,40,' + k + ')'; g.lineWidth = 4; g.strokeRect(sx(q) + 3, sy(q) + 3, SQ - 6, SQ - 6); g.fillStyle = 'rgba(255,70,40,' + k * .18 + ')'; g.fillRect(sx(q), sy(q), SQ, SQ); } }
    // chaos: where the chosen tool can go
    if (G.turn === 'c' && G.tool && mine(2)) {
      const L = chaosTargets(P, G.tool);
      if (G.tool === 'shove') { for (const a of L) { if (G.shoveFrom < 0) { g.strokeStyle = 'rgba(95,208,255,.8)'; g.lineWidth = 4; g.strokeRect(sx(a.sq) + 4, sy(a.sq) + 4, SQ - 8, SQ - 8); } else if (a.sq === G.shoveFrom) { g.fillStyle = 'rgba(95,208,255,.45)'; g.beginPath(); g.arc(sx(a.to) + SQ / 2, sy(a.to) + SQ / 2, 16, 0, TAU); g.fill(); } } }
      else for (const s of L.map(x => x.sq != null ? x.sq : x)) { const hv = sqAt(mx, my) === s; g.fillStyle = hv ? 'rgba(199,125,255,.55)' : 'rgba(199,125,255,.18)'; g.fillRect(sx(s) + 2, sy(s) + 2, SQ - 4, SQ - 4); if (hv && G.tool === 'bomb') for (const q of blastOf(s)) { g.strokeStyle = 'rgba(255,120,40,.9)'; g.lineWidth = 3; g.strokeRect(sx(q) + 3, sy(q) + 3, SQ - 6, SQ - 6); } }
    }
    // the pieces (one may be sliding)
    const A = G.anim, ak = A ? ease(A.k) : 1;
    for (let s = 0; s < 64; s++) { const p = P.b[s]; if (!p) continue; if (A && s === A.t) continue; if (A && A.cs) { const e = rowOf(A.f) * 8; if (s === (A.cs === 'k' ? e + 5 : e + 3)) { const from = A.cs === 'k' ? e + 7 : e; castleRook(g, p, from, s, A); continue; } }
      // the losing king topples over at checkmate
      if (G.mate && s === G.mate.sq) { drawMateKing(g, G.mate); continue; }
      if (G.over && G.over.why === 'Checkmate' && p === other(G.over.win) + 'K') continue;
      if (false) { const k = 1; g.save(); g.translate(sx(s) + SQ * .75, sy(s) + SQ * .88); g.rotate(k * 1.45); drawPiece(g, p, -SQ * .75, -SQ * .88); g.restore(); continue; }
      const lift = (s === G.sel ? 1.1 : 1) * breathe(s) * (slumped(p) ? .95 : 1), wob = (P.stuck[s] ? Math.sin(T * 8 + s) * 1.5 : 0) + chkRecoil(s)[0] + trembleOf(s), [jx, j1] = joltOf(s), j0 = j1 + chkRecoil(s)[1], jy = j0 - mateHop(s, p) - cheerHop(s, p) - sacLift(s) + (slumped(p) ? 3 : 0) - waveOf(s) * 3.5 - (G.fork && G.fork.ts.includes(s) ? forkGlow(s) * 3 : 0) - (s === G.sel ? 4 + Math.sin(T * 6) * 3 : 0);
      if (s === G.sel) { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(sx(s) + SQ / 2, sy(s) + SQ * .88, SQ * .3, SQ * .07, 0, 0, TAU); g.fill(); }
      if (G.prom && G.prom.sq === s) { drawProm(g, G.prom); continue; }
      { const QP = qslayPose(s); if (QP) { g.save(); g.translate(sx(s) + SQ / 2, sy(s) + SQ / 2 - QP.lift); g.rotate(QP.rot); g.scale(QP.sc, QP.sc); drawPiece(g, p, -SQ / 2, -SQ / 2); g.restore(); continue; } }
      if (G.fork && G.fork.music && s === G.fork.sq && p === G.fork.p && !A) { drawDanceKnight(g, p, s); continue; }
      if (G.land && G.land.sq === s) { const k = G.land.t / .36, sq = Math.sin(k * Math.PI * 2) * (1 - k) * (.14 + (G.land.w || .6) * .14); g.save(); g.translate(sx(s) + SQ / 2, sy(s) + SQ * .9); g.scale(1 + sq, 1 - sq); drawPiece(g, p, -SQ / 2, -SQ * .9); g.restore(); }
      else drawPiece(g, p, sx(s) + wob + jx, sy(s) + jy, lift);
      if (P.stuck[s]) drawStuck(g, sx(s), sy(s), P.stuck[s], T); }
    if (A && A.fin) { drawFinUnder(g, A); drawLaser(g, A); }
    if (G.trail.length > 1) trailDraw(g, G.trail, EQ().trail, A && A.p[0] === 'b' ? 'b' : 'w', T);
    drawSpeed(g); drawGhosts(g);
    if (A && A.fin) drawFinOver(g, A);
    else if (A) {
      const [x, y, hk, k] = animPos(A), gx = x, gy = lp(sy(A.f), sy(A.t), inOut(k)), tilt = Math.sign(sx(A.t) - sx(A.f)) * Math.sin(k * Math.PI) * .2;
      g.fillStyle = 'rgba(0,0,0,' + (.28 - hk * .14) + ')'; g.beginPath(); g.ellipse(gx + SQ / 2, gy + SQ * .88, SQ * (.32 - hk * .1), SQ * .075, 0, 0, TAU); g.fill();
      const [qx, qy] = moveSquash(A); g.save(); g.translate(x + SQ / 2, y + SQ * .9); g.rotate(A.p[1] === 'R' ? Math.sign(sx(A.t) - sx(A.f)) * .1 * Math.sin(k * Math.PI) : tilt); g.scale(qx, qy); drawPiece(g, A.p, -SQ / 2, -SQ * .9, 1 + hk * .16); g.restore(); }
    // bombs sit on top
    for (const t of P.traps) if (t.k === 'bomb') { const d = G.drop && G.drop.sq === t.sq ? 1 - ease(Math.min(1, G.drop.t / .35)) : 0; if (d > 0) { g.fillStyle = 'rgba(0,0,0,' + (.35 * (1 - d)) + ')'; g.beginPath(); g.ellipse(sx(t.sq) + SQ / 2, sy(t.sq) + SQ - 12, 22 * (1 - d * .6), 6, 0, 0, TAU); g.fill(); } drawBomb(g, sx(t.sq), sy(t.sq) - d * 320, t.t, T); }
    // the coach's better move, after a slip
    const LGa = G.lastGrade; if (LGa && RATE() && LGa.rec.best && ['inaccuracy', 'mistake', 'blunder'].includes(LGa.rec.grade.k) && G.log[G.log.length - 1] === LGa.rec) arrow(g, sqOf(LGa.rec.best.slice(0, 2)), sqOf(LGa.rec.best.slice(2, 4)), '#81b64c', .7 * Math.min(1, LGa.t * 2));
    // where the chosen piece can go
    if (G.sel >= 0 && !G.over) for (const m of legal(P).filter(o => o.f === G.sel)) { const x = sx(m.t) + SQ / 2, y = sy(m.t) + SQ / 2; g.fillStyle = 'rgba(20,20,20,.22)'; g.beginPath(); if (P.b[m.t] || m.ep) { g.lineWidth = 7; g.strokeStyle = 'rgba(20,20,20,.25)'; g.arc(x, y, SQ / 2 - 5, 0, TAU); g.stroke(); const r = SQ / 2 - 3 + Math.sin(T * 10) * 2, c = 14; g.strokeStyle = 'rgba(230,50,40,.85)'; g.lineWidth = 4; for (const [a1, b1] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(x + a1 * r, y + b1 * (r - c)); g.lineTo(x + a1 * r, y + b1 * r); g.lineTo(x + a1 * (r - c), y + b1 * r); g.stroke(); } } else { g.arc(x, y, 13, 0, TAU); g.fill(); } }
    // the grade of the last move, on its square
    const LG = G.lastGrade; if (LG && RATE() && LG.rec.m) { const C = CLS[LG.rec.grade.k], q = LG.rec.m.t, s2 = back(Math.min(1, LG.t * 3)), x = sx(q) + SQ - 14, y = sy(q) + 12;
      g.save(); g.translate(x, y); g.scale(s2, s2); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(1, 3, 17, 0, TAU); g.fill(); g.fillStyle = C.c; g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.stroke(); txt(g, C.g, 0, 1, HF(C.g.length > 1 ? 13 : 16), '#ffffff', 'center'); g.restore(); }
    // promotion: pick a piece
    if (G.promo) { const t = G.promo.t, side = G.P.side; g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(BX, BY, SQ * 8, SQ * 8);
      btns.push({ x: BX, y: BY, w: SQ * 8, h: SQ * 8, fn: () => { G.promo = null; } });
      ['Q', 'R', 'B', 'N'].forEach((k, i) => { const x = sx(t), y = sy(t) + (rowOf(t) === 0 !== flip ? i : -i) * SQ; rr(g, x + 2, y + 2, SQ - 4, SQ - 4, 12); g.fillStyle = '#f4f1e8'; g.fill(); drawPiece(g, side + k, x, y); btns.push({ x, y, w: SQ, h: SQ, fn: () => { const m = legal(G.P).find(o => o.f === G.promo.f && o.t === t && o.pr === k); G.promo = null; if (m) tryMove(m); } }); });
      }
    // Chaos's turn: the board's edge glows purple
    if (G.turn === 'c') { const k = .35 + .2 * Math.sin(T * 4); g.save(); g.shadowColor = PUR; g.shadowBlur = 30; g.strokeStyle = 'rgba(199,125,255,' + k + ')'; g.lineWidth = 5; rr(g, BX - 3, BY - 3, SQ * 8 + 6, SQ * 8 + 6, 8); g.stroke(); g.restore(); }
    drawBanner(g);
  }
  // the eval bar, left of the board
  function drawEvalBar(g) {
    const e = G.evNow, pct = e ? (e.mate != null ? (e.cp > 0 ? 100 : 0) : winPct(e.cp)) : 50, h = SQ * 8, x = BX - 30, y = BY;
    G.evShow = lp(G.evShow == null ? 50 : G.evShow, pct, .08);
    rr(g, x, y, 18, h, 4); g.fillStyle = '#403d39'; g.fill();
    const wh = h * G.evShow / 100; g.save(); rr(g, x, y, 18, h, 4); g.clip(); g.fillStyle = '#f4f1e8'; if (flip) g.fillRect(x, y, 18, wh); else g.fillRect(x, y + h - wh, 18, wh); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, y + h / 2 - 1, 18, 2); g.restore();
    const up = (e && e.cp >= 0) !== flip, lab = !e ? '' : e.mate != null ? 'M' + Math.abs(e.mate) : Math.abs(e.cp / 100).toFixed(1);
    txt(g, lab, x + 9, up ? y + h - 10 : y + 10, HF(9), up ? '#403d39' : '#f4f1e8', 'center');
  }
  // a player's bar, above or below the board (like a chess club app)
  function playerBar(g, s, y) {
    const st = G.seats[s], on = !G.over && seatOf() === s, side = s ? 'b' : 'w', caps = G.caps[side], ac = RATE() ? accuracy(side) : null;
    if (on) { rr(g, BX - 4, y - 3, SQ * 8 + 8, 48, 10); g.fillStyle = 'rgba(129,182,76,.18)'; g.fill(); }
    rr(g, BX, y, 40, 40, 8); g.fillStyle = s ? '#3a3733' : '#e8e4da'; g.fill(); drawPiece(g, side + 'K', BX - 18, y - 18, .55);
    txt(g, st.name || SEATN[s], BX + 52, y + 13, HF(16), INK); txt(g, (st.kind === 'bot' ? 'Bot · ' + LEVELS[st.lv].n + (s < 2 ? ' (' + LEVELS[st.lv].elo + ')' : '') : st.kind === 'net' ? 'Online' : 'You') + ' · ' + SEATN[s], BX + 52, y + 32, BF(13), MUT);
    // pieces taken, and the material lead
    let cx = BX + 250; for (const p of caps.slice().sort((a, b) => VAL[a[1]] - VAL[b[1]])) { drawPiece(g, p, cx - 22, y - 16, .46); cx += 16; }
    const lead = caps.reduce((t, p) => t + VAL[p[1]], 0) - G.caps[other(side)].reduce((t, p) => t + VAL[p[1]], 0); if (lead > 0) txt(g, '+' + lead, cx + 22, y + 21, BF(14, 800), MUT);
    if (ac != null) { rr(g, BX + SQ * 8 - 170, y + 8, 66, 26, 6); g.fillStyle = '#3a3733'; g.fill(); txt(g, ac + '%', BX + SQ * 8 - 137, y + 21, HF(13), '#9fd36a', 'center'); }
    // whose turn: a clock-like box on the right
    rr(g, BX + SQ * 8 - 94, y + 2, 94, 36, 6); g.fillStyle = on ? (s ? '#2c2a26' : '#f4f1e8') : '#33302c'; g.fill();
    if (G.clock) { const t = G.clock[side], low = t < 10, run = on && G.log.length > 0; if (low && run) { rr(g, BX + SQ * 8 - 94, y + 2, 94, 36, 6); g.fillStyle = 'rgba(220,40,30,' + (.55 + .35 * Math.sin(T * 10)) + ')'; g.fill(); }
      txt(g, fmtClock(t), BX + SQ * 8 - 47, y + 21, HF(low ? 20 : 19), low && run ? '#ffffff' : on ? (s ? INK : '#262421') : '#8a867e', 'center'); }
    else if (on && (st.kind !== 'me' || G.busy)) for (let k = 0; k < 3; k++) { g.fillStyle = s ? INK : '#262421'; g.globalAlpha = .3 + .7 * Math.max(0, Math.sin(T * 6 - k)); g.beginPath(); g.arc(BX + SQ * 8 - 64 + k * 16, y + 20, 5, 0, TAU); g.fill(); g.globalAlpha = 1; }
    else txt(g, on ? 'MOVE' : '–', BX + SQ * 8 - 47, y + 21, HF(14), on ? (s ? INK : '#262421') : '#6a665f', 'center');
  }
  // the right side: chaos, the coach, the moves, and the buttons
  function drawPanel(g) {
    const x0 = 712, w = 544, P = G.P; let y = 10;
    // the header
    card(g, x0, y, w, 46, { fill: PAN }); txt(g, 'CHAOS GAMBIT', x0 + 18, y + 24, HF(16), INK);
    rr(g, x0 + 170, y + 11, G.mode === 'chaos' ? 74 : 82, 24, 12); g.fillStyle = G.mode === 'chaos' ? '#3e2a52' : '#2f3d24'; g.fill(); txt(g, G.mode === 'chaos' ? 'Chaos' : 'Classic', x0 + 170 + (G.mode === 'chaos' ? 37 : 41), y + 24, BF(14, 800), G.mode === 'chaos' ? PUR : GRNH, 'center');
    txt(g, G.online ? 'Room ' + MP.code : 'Move ' + P.fm + (G.mode === 'chaos' ? ' · round ' + P.round : ''), x0 + w - 18, y + 24, BF(15), MUT, 'right');
    y += 56;
    // Chaos: who, the points, and the tools
    if (G.mode === 'chaos') {
      const st = G.seats[2], on = !G.over && G.turn === 'c', myC = mine(2) && on;
      card(g, x0, y, w, 168, { fill: on ? '#2e2438' : PAN, edge: on ? PUR : null });
      g.fillStyle = PUR; g.beginPath(); g.arc(x0 + 34, y + 32, 20, 0, TAU); g.fill(); icon(g, 'bomb', x0 + 21, y + 18, 26, '#1b1a24');
      txt(g, st.name || 'Chaos', x0 + 66, y + 24, HF(16), INK); txt(g, (st.kind === 'bot' ? 'Bot · ' + LEVELS[st.lv].n : st.kind === 'net' ? 'Online' : 'You') + ' · Chaos', x0 + 66, y + 44, BF(13), MUT);
      // the points ring
      const f = Math.min(1, P.cx.score / CHAOS_WIN), rx = x0 + w - 44, ry = y + 34; g.lineWidth = 7; g.strokeStyle = '#3a3340'; g.beginPath(); g.arc(rx, ry, 22, 0, TAU); g.stroke(); g.strokeStyle = PUR; g.beginPath(); g.arc(rx, ry, 22, -Math.PI / 2, -Math.PI / 2 + TAU * f); g.stroke(); txt(g, String(P.cx.score), rx, ry + 1, HF(15), INK, 'center'); txt(g, 'of ' + CHAOS_WIN + ' to win', rx - 34, ry, BF(13), MUT, 'right');
      if (on) txt(g, myC ? (G.tool ? (G.tool === 'shove' ? (G.shoveFrom < 0 ? 'Pick a piece to shove' : 'Now pick where it goes') : 'Pick a square for the ' + TOOLS[G.tool].n.toLowerCase()) : 'Your turn: pick a tool') : 'Chaos is plotting…', x0 + 260, y + 34, HF(14), PUR, 'center');
      Object.keys(TOOLS).forEach((k, i) => { const T2 = TOOLS[k], cd = P.cx.cd[k], n = chaosTargets(P, k).length, ok = myC && n > 0, bx = x0 + 14 + i * 104, by = y + 64, sel = G.tool === k;
        const hv = button(g, '', bx, by, 96, 90, () => { G.tool = sel ? null : k; G.shoveFrom = -1; K.sfx(500, .04, 'triangle', .05); }, { col: sel ? '#4a2f62' : PAN2, off: !ok, ring: sel ? T2.col : null, flat: true });
        icon(g, k, bx + 34, by + 10, 28, ok ? T2.col : '#5e5b56'); txt(g, T2.n, bx + 48, by + 54, HF(14), ok ? INK : '#6a665f', 'center'); txt(g, cd > 0 ? 'in ' + cd : n ? 'ready' : k === 'bomb' ? '1 at a time' : 'none', bx + 48, by + 74, BF(12), ok ? '#cfc8dc' : '#5e5b56', 'center');
        if (hv) { card(g, x0, y + 172, w, 32, { fill: '#1b1a18' }); txt(g, T2.d, x0 + 14, y + 188, BF(14), INK); } });
      if (myC) button(g, 'Pass', x0 + w - 110, y + 64, 96, 90, () => doChaosAct({ k: 'pass' }), { col: PAN3, size: 15, flat: true });
      y += 178;
    }
    // the coach
    const LG = G.lastGrade;
    if (RATE()) {
      card(g, x0, y, w, 74, { fill: PAN });
      if (LG && LG.rec.grade) { const C = CLS[LG.rec.grade.k], s2 = back(Math.min(1, LG.t * 3)); g.save(); g.translate(x0 + 38, y + 37); g.scale(s2, s2); g.fillStyle = C.c; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill(); txt(g, C.g, 0, 1, HF(C.g.length > 1 ? 15 : 19), '#fff', 'center'); g.restore();
        sparkline(g, x0 + w - 150, y + 12, 134, 50);
        txt(g, LG.rec.san + ' is ' + C.say, x0 + 74, y + 26, HF(18), C.c); txt(g, (LG.rec.side === 'w' ? 'White' : 'Black') + (LG.rec.bestSan ? '  ·  best was ' + LG.rec.bestSan : '  ·  the engine\'s top choice'), x0 + 74, y + 50, BF(15), MUT); }
      else { icon(g, 'coach', x0 + 22, y + 23, 30, '#26c2a3'); txt(g, SF.state === 'failed' ? 'Coach offline: using a quick estimate' : SF.state === 'loading' ? 'The coach is warming up…' : 'The coach grades each move here', x0 + 66, y + 37, BF(16), MUT); }
      y += 84;
    }
    // the moves so far
    const bottom = 612; card(g, x0, y, w, bottom - y, { fill: PAN });
    const rows = []; for (const r of G.log) { if (r.side === 'w' || !rows.length) rows.push({}); rows[rows.length - 1][r.side] = r; }
    const fit = Math.max(1, Math.floor((bottom - y - 12) / 30)), vis = rows.slice(-fit), cols = G.mode === 'chaos' ? [['w', 56], ['b', 216], ['c', 376]] : [['w', 70], ['b', 290]];
    vis.forEach((row, i) => { const yy = y + 22 + i * 30, n = rows.length - vis.length + i + 1; if (i % 2) { g.fillStyle = 'rgba(255,255,255,.03)'; g.fillRect(x0 + 6, yy - 15, w - 12, 30); } txt(g, n + '.', x0 + 16, yy, BF(15, 700), '#77736c');
      cols.forEach(([k, xx]) => { const r = row[k]; if (!r) return; let tx = x0 + xx; if (r.grade && RATE()) { const C = CLS[r.grade.k]; g.fillStyle = C.c; g.beginPath(); g.arc(tx + 9, yy, 10, 0, TAU); g.fill(); txt(g, C.g, tx + 9, yy + 1, HF(C.g.length > 1 ? 9 : 11), '#fff', 'center'); tx += 26; } else if (k === 'c' && r.chaos && r.chaos !== 'pass') { icon(g, r.chaos, tx, yy - 9, 18, TOOLS[r.chaos].col); tx += 24; } txt(g, r.san, tx, yy, HF(15, 700), k === 'c' ? PUR : INK); }); });
    if (!rows.length) txt(g, 'No moves yet', x0 + w / 2, y + 40, BF(16), '#6a665f', 'center');
    // the action bar
    const ay = 622, bw = (w - 16) / 3;
    const act = (i, ic, label, fn, o = {}) => { const bx = x0 + i * (bw + 8), hv = button(g, '', bx, ay, bw, 50, fn, Object.assign({ col: PAN2, flat: true }, o)); icon(g, ic, bx + 18, ay + 13, 24, o.ic || INK); txt(g, label, bx + 52, ay + 26, HF(15), INK); };
    act(0, 'coach', 'Ratings ' + (RATE() ? 'on' : G.rateOK ? 'off' : 'locked'), toggleRate, { col: RATE() ? '#1f5a50' : PAN2, ic: RATE() ? '#5ff0c8' : MUT });
    act(1, 'flip', 'Flip board', () => { flip = !flip; });
    act(2, G.over ? 'home' : 'flag', G.over ? 'Menu' : 'Resign', () => { if (G.over) return leaveGame(); const s = [0, 1, 2].find(mine); if (s == null) return leaveGame(); if (G.online) MP.send({ t: 'resign', s, n: G.n }); resign(s); }, { col: '#4a2a28' });
    // a short message over the board
    if (G.msgT > 0) { g.globalAlpha = Math.min(1, G.msgT); card(g, BX + 80, BY + SQ * 4 - 26, SQ * 8 - 160, 52, { fill: 'rgba(20,18,16,.9)', edge: '#ffd23f' }); txt(g, G.msg, BX + SQ * 4, BY + SQ * 4, BF(17, 700), '#ffd23f', 'center'); g.globalAlpha = 1; }
  }
  // the eval over the game: white area is White's side
  function sparkline(g, x, y, w, h) {
    const H = G.evHist; rr(g, x, y, w, h, 6); g.fillStyle = '#3a3733'; g.fill(); if (H.length < 2) return;
    g.save(); rr(g, x, y, w, h, 6); g.clip(); g.beginPath(); g.moveTo(x, y + h);
    H.forEach((cp, i) => g.lineTo(x + i / (H.length - 1) * w, y + h - winPct(cp) / 100 * h)); g.lineTo(x + w, y + h); g.closePath(); g.fillStyle = '#e8e4da'; g.fill();
    g.strokeStyle = 'rgba(129,182,76,.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke(); g.restore();
  }
  function resign(s) { if (!G || G.over) return; if (s === 2) finish('w', 'Chaos gave up'); else finish(s ? 'w' : 'b', (s ? 'Black' : 'White') + ' resigned'); }
  function drawEnd(g) {
    const O = G.over; if (!O || O.t < 1.2 || G.reel) return;
    const a = Math.min(1, (O.t - 1.2) * 3), cx = BX + SQ * 4;
    g.globalAlpha = a; g.fillStyle = 'rgba(20,18,16,.55)'; g.fillRect(BX, BY, SQ * 8, SQ * 8);
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 30; card(g, BX + 64, BY + 140, SQ * 8 - 128, 336, { fill: PAN }); g.restore();
    const col = O.win === 'c' ? PUR : O.win === 'draw' ? MUT : GRN; rr(g, BX + 64, BY + 140, SQ * 8 - 128, 8, 4); g.fillStyle = col; g.fill();
    const head = O.win === 'draw' ? 'Draw' : O.win === 'c' ? 'Chaos wins!' : (O.win === 'w' ? 'White' : 'Black') + ' wins';
    if (O.win === 'w' || O.win === 'b') drawPiece(g, O.win + 'K', cx - SQ / 2, BY + 160, 1); else if (O.win === 'c') { g.fillStyle = PUR; g.beginPath(); g.arc(cx, BY + 198, 30, 0, TAU); g.fill(); icon(g, 'bomb', cx - 18, BY + 180, 36, '#1b1a24'); }
    txt(g, head, cx, BY + 266, HF(36), INK, 'center'); txt(g, O.why, cx, BY + 304, BF(18), MUT, 'center');
    const XR = G.xpRes; if (XR) { const k = Math.min(1, Math.max(0, (O.t - 1.5) * 2)); txt(g, '+' + Math.round(XR.xp * k) + ' XP', BX + SQ * 8 - 100, BY + 176, HF(22), '#ffd23f', 'center'); if (XR.up && k >= 1) { const p = 1 + .08 * Math.sin(T * 8); g.save(); g.translate(BX + SQ * 8 - 100, BY + 204); g.scale(p, p); txt(g, 'LEVEL ' + XR.lvl + '!', 0, 0, HF(18), '#c77dff', 'center'); g.restore(); }
      if (XR.unl.length && k >= 1) txt(g, 'Unlocked: ' + XR.unl.join(', '), cx, BY + 462, BF(15), '#f0b8ff', 'center'); }
    if (RATE()) { [['w', cx - 120], ['b', cx + 120]].forEach(([sd, x]) => { const ac = accuracy(sd), n = k2 => G.log.filter(r => r.side === sd && r.grade && r.grade.k === k2).length;
        txt(g, (sd === 'w' ? 'White ' : 'Black ') + (ac == null ? '–' : ac + '%'), x, BY + 328, HF(15), '#9fd36a', 'center');
        let bx = x - 66; for (const k2 of ['best', 'mistake', 'blunder']) { const C = CLS[k2]; g.fillStyle = C.c; g.beginPath(); g.arc(bx, BY + 352, 9, 0, TAU); g.fill(); txt(g, C.g, bx, BY + 353, HF(C.g.length > 1 ? 8 : 10), '#fff', 'center'); txt(g, String(n(k2)), bx + 14, BY + 353, BF(14, 800), INK); bx += 50; } }); }
    if (a >= 1) { const hl = reelPicks(G).length > 0, w = hl ? 136 : 190, x0 = hl ? BX + 82 : BX + 100, gap = hl ? 150 : 218;
      if (!G.online || MP.isHost()) button(g, 'Rematch', x0, BY + 378, w, 56, rematch, { size: 19 }); else txt(g, 'Waiting…', x0 + w / 2, BY + 406, BF(16), MUT, 'center');
      if (hl) { g.save(); g.globalAlpha = .3 + .2 * Math.sin(T * 3); g.drawImage(glowSprite('#c77dff'), x0 + gap - 60, BY + 328, w + 120, 156); g.restore(); button(g, '▶ Highlights', x0 + gap, BY + 378, w, 56, startReel, { size: 17, col: '#7a3fb0' }); }
      button(g, 'Menu', x0 + gap * (hl ? 2 : 1), BY + 378, w, 56, leaveGame, { col: PAN3, size: 19 }); }
    g.globalAlpha = 1;
  }
  function rematch() { if (G.online) { MP.start(); return; } const seats = G.seats.map(o => Object.assign({}, o)); if (seats[0].kind === 'me' !== (seats[1].kind === 'me')) { const t = seats[0]; seats[0] = seats[1]; seats[1] = t; } newGame(G.mode, seats); }
  function leaveGame() { if (G && G.online) MP.leave(); G = null; screen = 'menu'; }
