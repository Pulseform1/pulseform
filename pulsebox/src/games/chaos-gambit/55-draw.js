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
    if (k === 'home') { g.beginPath(); g.moveTo(3, 12); g.lineTo(12, 4); g.lineTo(21, 12); g.stroke(); g.fillRect(6, 12, 12, 9); }
    g.restore();
  }

  /* the menu: pick a mode, who sits where, ratings on or off */
  function drawMenu(g) {
    bg(g);
    const s = SV(), chaos = s.mode === 'chaos';
    // a board fanned out behind the title
    drawDrift(g, 1 / 60);
    card(g, 220, 24, 840, 672, { fill: 'rgba(38,36,33,.92)' });
    drawPiece(g, 'wN', 250, 36, 1.15); drawPiece(g, 'bQ', 950, 36, 1.15);
    txt(g, 'CHAOS', 640, 74, HF(56), PUR, 'center'); txt(g, 'GAMBIT', 640, 124, HF(46), INK, 'center');
    txt(g, 'Chess with a live coach, and a third player who brings bombs.', 640, 166, BF(19), MUT, 'center');
    // the mode
    [['classic', 'Classic', 'Normal chess, two players', 'flag'], ['chaos', 'Chaos', 'Bombs, glue, snares and shoves', 'bomb']].forEach(([k, n, d, ic], i) => {
      const x = 260 + i * 390, on = s.mode === k, col = k === 'chaos' ? PUR : GRN;
      button(g, '', x, 190, 370, 84, () => { s.mode = k; K.persist(); K.sfx(520, .05, 'triangle', .06); }, { col: on ? (k === 'chaos' ? '#3e2a52' : '#2f3d24') : PAN2, ring: on ? col : null, flat: true });
      icon(g, ic, x + 20, 212, 40, on ? col : MUT); txt(g, n, x + 80, 220, HF(24), on ? '#ffffff' : MUT); txt(g, d, x + 80, 250, BF(17), on ? '#dcd8e8' : '#7a7772');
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
    icon(g, 'coach', 280, y2 + 18, 28, s.rate ? '#26c2a3' : MUT); txt(g, 'Move ratings', 324, y2 + 22, HF(19), INK); txt(g, 'Grades every move live: Best, Mistake, Blunder… and an eval bar', 324, y2 + 46, BF(15), MUT);
    toggle(g, 940, y2 + 18, s.rate, () => { s.rate = !s.rate; K.persist(); });
    button(g, 'PLAY', 260, y2 + 84, 370, 66, () => { const seats = s.seats.slice(0, chaos ? 3 : 2).map(o => Object.assign({}, o, { name: o.kind === 'me' ? 'You' : 'Bot · ' + LEVELS[o.lv].n })); if (!chaos) seats.push({ kind: 'bot', lv: 1 }); newGame(s.mode, seats); }, { size: 26 });
    button(g, 'PLAY ONLINE', 650, y2 + 84, 370, 66, () => netOpen(), { size: 22, col: '#4a7fa8' });
    if (s.played) txt(g, 'Games played ' + s.played + '  ·  wins ' + s.wins, 640, 676, BF(15), '#7a7772', 'center');
  }
  // an on/off switch
  function toggle(g, x, y, on, fn) { rr(g, x, y, 56, 30, 15); g.fillStyle = on ? '#26a08a' : '#55524c'; g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(on ? x + 41 : x + 15, y + 15, 11, 0, TAU); g.fill(); btns.push({ x: x - 10, y: y - 6, w: 76, h: 42, fn }); }

  function drawBoard(g) {
    const P = G.P;
    // the frame
    g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30; g.shadowOffsetY = 10; rr(g, BX, BY, SQ * 8, SQ * 8, 6); g.fillStyle = DARK; g.fill(); g.restore();
    g.save(); rr(g, BX, BY, SQ * 8, SQ * 8, 6); g.clip();
    for (let s = 0; s < 64; s++) {
      const x = sx(s), y = sy(s), light = (rowOf(s) + colOf(s)) % 2 === 0;
      g.fillStyle = light ? LIGHT : DARK; g.fillRect(x, y, SQ, SQ);
      if (G.last && (s === G.last.f || s === G.last.t)) { g.fillStyle = 'rgba(245,246,130,.5)'; g.fillRect(x, y, SQ, SQ); }
      const fg = forkGlow(s); if (fg > .02) { g.fillStyle = 'rgba(255,122,217,' + Math.min(.32, fg * .2) + ')'; g.fillRect(x, y, SQ, SQ); }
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
      if (G.over && G.over.why === 'Checkmate' && p === other(G.over.win) + 'K') { const k = 1; g.save(); g.translate(sx(s) + SQ * .75, sy(s) + SQ * .88); g.rotate(k * 1.45); drawPiece(g, p, -SQ * .75, -SQ * .88); g.restore(); continue; }
      const lift = s === G.sel ? 1.1 : 1, wob = (P.stuck[s] ? Math.sin(T * 8 + s) * 1.5 : 0) + chkRecoil(s)[0], [jx, j1] = joltOf(s), j0 = j1 + chkRecoil(s)[1], jy = j0 - waveOf(s) * 3.5 - (G.fork && G.fork.ts.includes(s) ? forkGlow(s) * 3 : 0) - (lift > 1 ? 4 + Math.sin(T * 6) * 3 : 0);
      if (lift > 1) { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(sx(s) + SQ / 2, sy(s) + SQ * .88, SQ * .3, SQ * .07, 0, 0, TAU); g.fill(); }
      if (G.prom && G.prom.sq === s) { drawProm(g, G.prom); continue; }
      if (G.fork && G.fork.music && s === G.fork.sq && p[1] === 'N' && !A) { drawDanceKnight(g, p, s); continue; }
      if (G.land && G.land.sq === s) { const k = G.land.t / .36, sq = Math.sin(k * Math.PI * 2) * (1 - k) * (.14 + (G.land.w || .6) * .14); g.save(); g.translate(sx(s) + SQ / 2, sy(s) + SQ * .9); g.scale(1 + sq, 1 - sq); drawPiece(g, p, -SQ / 2, -SQ * .9); g.restore(); }
      else drawPiece(g, p, sx(s) + wob + jx, sy(s) + jy, lift);
      if (P.stuck[s]) drawStuck(g, sx(s), sy(s), P.stuck[s], T); }
    if (A && A.fin) { drawFinUnder(g, A); drawLaser(g, A); }
    if (G.trail.length > 1) { g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; const tr = G.trail, wc = A && A.p[0] === 'b' ? '120,140,255' : '255,230,160'; for (let i = 1; i < tr.length; i++) { const f = i / tr.length; g.strokeStyle = 'rgba(' + wc + ',' + f * .3 + ')'; g.lineWidth = 3 + f * 13; g.beginPath(); g.moveTo(tr[i - 1][0], tr[i - 1][1]); g.lineTo(tr[i][0], tr[i][1]); g.stroke(); } g.restore(); }
    drawGhosts(g);
    if (A && A.fin) drawFinOver(g, A);
    else if (A) {
      const [x, y, hk, k] = animPos(A), gx = x, gy = lp(sy(A.f), sy(A.t), inOut(k)), tilt = Math.sign(sx(A.t) - sx(A.f)) * Math.sin(k * Math.PI) * .2;
      g.fillStyle = 'rgba(0,0,0,' + (.28 - hk * .14) + ')'; g.beginPath(); g.ellipse(gx + SQ / 2, gy + SQ * .88, SQ * (.32 - hk * .1), SQ * .075, 0, 0, TAU); g.fill();
      const [qx, qy] = moveSquash(A); g.save(); g.translate(x + SQ / 2, y + SQ * .9); g.rotate(A.p[1] === 'R' ? Math.sign(sx(A.t) - sx(A.f)) * .1 * Math.sin(k * Math.PI) : tilt); g.scale(qx, qy); drawPiece(g, A.p, -SQ / 2, -SQ * .9, 1 + hk * .16); g.restore(); }
    // bombs sit on top
    for (const t of P.traps) if (t.k === 'bomb') { const d = G.drop && G.drop.sq === t.sq ? 1 - ease(Math.min(1, G.drop.t / .35)) : 0; if (d > 0) { g.fillStyle = 'rgba(0,0,0,' + (.35 * (1 - d)) + ')'; g.beginPath(); g.ellipse(sx(t.sq) + SQ / 2, sy(t.sq) + SQ - 12, 22 * (1 - d * .6), 6, 0, 0, TAU); g.fill(); } drawBomb(g, sx(t.sq), sy(t.sq) - d * 320, t.t, T); }
    // the coach's better move, after a slip
    const LGa = G.lastGrade; if (LGa && SV().rate && LGa.rec.best && ['inaccuracy', 'mistake', 'blunder'].includes(LGa.rec.grade.k) && G.log[G.log.length - 1] === LGa.rec) arrow(g, sqOf(LGa.rec.best.slice(0, 2)), sqOf(LGa.rec.best.slice(2, 4)), '#81b64c', .7 * Math.min(1, LGa.t * 2));
    // where the chosen piece can go
    if (G.sel >= 0 && !G.over) for (const m of legal(P).filter(o => o.f === G.sel)) { const x = sx(m.t) + SQ / 2, y = sy(m.t) + SQ / 2; g.fillStyle = 'rgba(20,20,20,.22)'; g.beginPath(); if (P.b[m.t] || m.ep) { g.lineWidth = 7; g.strokeStyle = 'rgba(20,20,20,.25)'; g.arc(x, y, SQ / 2 - 5, 0, TAU); g.stroke(); const r = SQ / 2 - 3 + Math.sin(T * 10) * 2, c = 14; g.strokeStyle = 'rgba(230,50,40,.85)'; g.lineWidth = 4; for (const [a1, b1] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(x + a1 * r, y + b1 * (r - c)); g.lineTo(x + a1 * r, y + b1 * r); g.lineTo(x + a1 * (r - c), y + b1 * r); g.stroke(); } } else { g.arc(x, y, 13, 0, TAU); g.fill(); } }
    // the grade of the last move, on its square
    const LG = G.lastGrade; if (LG && SV().rate && LG.rec.m) { const C = CLS[LG.rec.grade.k], q = LG.rec.m.t, s2 = back(Math.min(1, LG.t * 3)), x = sx(q) + SQ - 14, y = sy(q) + 12;
      g.save(); g.translate(x, y); g.scale(s2, s2); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(1, 3, 17, 0, TAU); g.fill(); g.fillStyle = C.c; g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.stroke(); txt(g, C.g, 0, 1, HF(C.g.length > 1 ? 13 : 16), '#ffffff', 'center'); g.restore(); }
    // promotion: pick a piece
    if (G.promo) { const t = G.promo.t, side = G.P.side; g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(BX, BY, SQ * 8, SQ * 8);
      ['Q', 'R', 'B', 'N'].forEach((k, i) => { const x = sx(t), y = sy(t) + (rowOf(t) === 0 !== flip ? i : -i) * SQ; rr(g, x + 2, y + 2, SQ - 4, SQ - 4, 12); g.fillStyle = '#f4f1e8'; g.fill(); drawPiece(g, side + k, x, y); btns.push({ x, y, w: SQ, h: SQ, fn: () => { const m = legal(G.P).find(o => o.f === G.promo.f && o.t === t && o.pr === k); G.promo = null; if (m) doMove(m); } }); });
      btns.push({ x: BX, y: BY, w: SQ * 8, h: SQ * 8, fn: () => { G.promo = null; } }); }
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
    const st = G.seats[s], on = !G.over && seatOf() === s, side = s ? 'b' : 'w', caps = G.caps[side], ac = SV().rate ? accuracy(side) : null;
    if (on) { rr(g, BX - 4, y - 3, SQ * 8 + 8, 48, 10); g.fillStyle = 'rgba(129,182,76,.18)'; g.fill(); }
    rr(g, BX, y, 40, 40, 8); g.fillStyle = s ? '#3a3733' : '#e8e4da'; g.fill(); drawPiece(g, side + 'K', BX - 18, y - 18, .55);
    txt(g, st.name || SEATN[s], BX + 52, y + 13, HF(16), INK); txt(g, (st.kind === 'bot' ? 'Bot · ' + LEVELS[st.lv].n + (s < 2 ? ' (' + LEVELS[st.lv].elo + ')' : '') : st.kind === 'net' ? 'Online' : 'You') + ' · ' + SEATN[s], BX + 52, y + 32, BF(13), MUT);
    // pieces taken, and the material lead
    let cx = BX + 250; for (const p of caps.slice().sort((a, b) => VAL[a[1]] - VAL[b[1]])) { drawPiece(g, p, cx - 22, y - 16, .46); cx += 16; }
    const lead = caps.reduce((t, p) => t + VAL[p[1]], 0) - G.caps[other(side)].reduce((t, p) => t + VAL[p[1]], 0); if (lead > 0) txt(g, '+' + lead, cx + 22, y + 21, BF(14, 800), MUT);
    if (ac != null) { rr(g, BX + SQ * 8 - 170, y + 8, 66, 26, 6); g.fillStyle = '#3a3733'; g.fill(); txt(g, ac + '%', BX + SQ * 8 - 137, y + 21, HF(13), '#9fd36a', 'center'); }
    // whose turn: a clock-like box on the right
    rr(g, BX + SQ * 8 - 94, y + 2, 94, 36, 6); g.fillStyle = on ? (s ? '#2c2a26' : '#f4f1e8') : '#33302c'; g.fill();
    if (on && (st.kind !== 'me' || G.busy)) for (let k = 0; k < 3; k++) { g.fillStyle = s ? INK : '#262421'; g.globalAlpha = .3 + .7 * Math.max(0, Math.sin(T * 6 - k)); g.beginPath(); g.arc(BX + SQ * 8 - 64 + k * 16, y + 20, 5, 0, TAU); g.fill(); g.globalAlpha = 1; }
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
    if (SV().rate) {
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
      cols.forEach(([k, xx]) => { const r = row[k]; if (!r) return; let tx = x0 + xx; if (r.grade && SV().rate) { const C = CLS[r.grade.k]; g.fillStyle = C.c; g.beginPath(); g.arc(tx + 9, yy, 10, 0, TAU); g.fill(); txt(g, C.g, tx + 9, yy + 1, HF(C.g.length > 1 ? 9 : 11), '#fff', 'center'); tx += 26; } else if (k === 'c' && r.chaos && r.chaos !== 'pass') { icon(g, r.chaos, tx, yy - 9, 18, TOOLS[r.chaos].col); tx += 24; } txt(g, r.san, tx, yy, HF(15, 700), k === 'c' ? PUR : INK); }); });
    if (!rows.length) txt(g, 'No moves yet', x0 + w / 2, y + 40, BF(16), '#6a665f', 'center');
    // the action bar
    const ay = 622, bw = (w - 16) / 3;
    const act = (i, ic, label, fn, o = {}) => { const bx = x0 + i * (bw + 8), hv = button(g, '', bx, ay, bw, 50, fn, Object.assign({ col: PAN2, flat: true }, o)); icon(g, ic, bx + 18, ay + 13, 24, o.ic || INK); txt(g, label, bx + 52, ay + 26, HF(15), INK); };
    act(0, 'coach', 'Ratings ' + (SV().rate ? 'on' : 'off'), toggleRate, { col: SV().rate ? '#1f5a50' : PAN2, ic: SV().rate ? '#5ff0c8' : MUT });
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
    const O = G.over; if (!O || O.t < 1.2) return;
    const a = Math.min(1, (O.t - 1.2) * 3), cx = BX + SQ * 4;
    g.globalAlpha = a; g.fillStyle = 'rgba(20,18,16,.55)'; g.fillRect(BX, BY, SQ * 8, SQ * 8);
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 30; card(g, BX + 64, BY + 140, SQ * 8 - 128, 316, { fill: PAN }); g.restore();
    const col = O.win === 'c' ? PUR : O.win === 'draw' ? MUT : GRN; rr(g, BX + 64, BY + 140, SQ * 8 - 128, 8, 4); g.fillStyle = col; g.fill();
    const head = O.win === 'draw' ? 'Draw' : O.win === 'c' ? 'Chaos wins!' : (O.win === 'w' ? 'White' : 'Black') + ' wins';
    if (O.win === 'w' || O.win === 'b') drawPiece(g, O.win + 'K', cx - SQ / 2, BY + 160, 1); else if (O.win === 'c') { g.fillStyle = PUR; g.beginPath(); g.arc(cx, BY + 198, 30, 0, TAU); g.fill(); icon(g, 'bomb', cx - 18, BY + 180, 36, '#1b1a24'); }
    txt(g, head, cx, BY + 266, HF(36), INK, 'center'); txt(g, O.why, cx, BY + 304, BF(18), MUT, 'center');
    if (SV().rate) { [['w', cx - 120], ['b', cx + 120]].forEach(([sd, x]) => { const ac = accuracy(sd), n = k2 => G.log.filter(r => r.side === sd && r.grade && r.grade.k === k2).length;
        txt(g, (sd === 'w' ? 'White ' : 'Black ') + (ac == null ? '–' : ac + '%'), x, BY + 328, HF(15), '#9fd36a', 'center');
        let bx = x - 66; for (const k2 of ['best', 'mistake', 'blunder']) { const C = CLS[k2]; g.fillStyle = C.c; g.beginPath(); g.arc(bx, BY + 352, 9, 0, TAU); g.fill(); txt(g, C.g, bx, BY + 353, HF(C.g.length > 1 ? 8 : 10), '#fff', 'center'); txt(g, String(n(k2)), bx + 14, BY + 353, BF(14, 800), INK); bx += 50; } }); }
    if (a >= 1) { if (!G.online || MP.isHost()) button(g, 'Rematch', BX + 100, BY + 378, 190, 56, rematch, { size: 20 }); else txt(g, 'Waiting for the host…', BX + 195, BY + 406, BF(16), MUT, 'center');
      button(g, 'Menu', BX + 318, BY + 378, 190, 56, leaveGame, { col: PAN3, size: 20 }); }
    g.globalAlpha = 1;
  }
  function rematch() { if (G.online) { MP.start(); return; } const seats = G.seats.map(o => Object.assign({}, o)); if (seats[0].kind === 'me' !== (seats[1].kind === 'me')) { const t = seats[0]; seats[0] = seats[1]; seats[1] = t; } newGame(G.mode, seats); }
  function leaveGame() { if (G && G.online) MP.leave(); G = null; screen = 'menu'; }
