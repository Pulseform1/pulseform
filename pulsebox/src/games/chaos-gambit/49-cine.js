  /* ---------- the camera, the lens and the light: a board that leans in on big moments, shakes the way a hit came from,
     goes soft around the action, takes on the mood of the game, names the opening, and leaves speed lines ---------- */
  // a big moment at (x, y): the camera drifts in and tilts a little toward it, then settles. dir: which way to lean
  function cine(x, y, a, dir) { if (!G) return; const C = G.cine; if (C && C.t < .5 && C.a > a) return; G.cine = { x, y, a: Math.min(1, a), dir: dir || (R() < .5 ? -1 : 1), t: 0 }; }
  // a shake that goes the way the hit went, with a spring back
  function dshake(dx, dy, a) { if (!G) return; const L = Math.hypot(dx, dy) || 1; G.dsh = { x: dx / L, y: dy / L, a, t: 0 }; }
  // slow machines: when frames stay slow for a while, drop the costly parts (blur, colour split, tilt) for the rest of the visit
  const PERF = { t: 0, dt: 1 / 60, low: false };
  function perfStep(dt) { if (PERF.low || dt <= 0 || dt > .25) return; PERF.t += dt; PERF.dt = lp(PERF.dt, dt, .04); if (PERF.t > 3 && PERF.dt > .034) PERF.low = true; }
  function cineStep(dt) { if (!G) return; perfStep(dt); if (G.cine) { G.cine.t += dt; if (G.cine.t > 2.4) G.cine = null; } if (G.dsh) { G.dsh.t += dt; if (G.dsh.t > .7) G.dsh = null; } if (G.cab) G.cab = Math.max(0, G.cab - dt); if (G.ocard) { G.ocard.t += dt; if (G.ocard.t > 3.5) G.ocard = null; } moodStep(dt); }
  // [centre x, centre y, zoom, turn, squash, shift x, shift y], or nothing when the camera is at rest
  function cineMat() {
    if (!G || G.promo || G.pmv) return null; const C = G.cine, D = G.dsh; let z = 1, r = 0, sq = 1, cx = BX + SQ * 4, cy = BY + SQ * 4, ox = 0, oy = 0;
    if (C) { const env = (C.t < .22 ? ease(C.t / .22) : Math.exp(-(C.t - .22) * 2.1)) * C.a; z = 1 + .075 * env; r = PERF.low ? 0 : C.dir * .026 * env; sq = 1 - .025 * env; cx = lp(cx, C.x, .55); cy = lp(cy, C.y, .55); }
    if (D) { const k = D.a * Math.exp(-D.t * 7) * Math.cos(D.t * 38); ox = D.x * k; oy = D.y * k; }
    if (!C && !D) return null; return [cx, cy, z, r, sq, ox, oy];
  }
  /* mood: cool and grey when it is tight, a red tint in check, warm gold from the side that is winning */
  function moodStep(dt) {
    const M = G.md = G.md || { red: 0, cool: 0, gold: 0, side: 'w' }, e = G.evNow, cp = e ? (e.mate != null ? (e.cp > 0 ? 2000 : -2000) : e.cp) : 0, chk = G.turn !== 'c' && !G.over && inCheck(G.P, G.P.side), k = 1 - Math.exp(-dt * 2.2);
    M.red = lp(M.red, chk ? 1 : 0, chk ? 1 - Math.exp(-dt * 8) : k); M.cool = lp(M.cool, !chk && Math.abs(cp) < 120 && G.log.length > 16 ? 1 : 0, k * .5); const win = Math.abs(cp) >= 300; if (win) M.side = cp > 0 ? 'w' : 'b'; M.gold = lp(M.gold, win ? Math.min(1, (Math.abs(cp) - 200) / 500) : 0, k * .6);
  }
  function drawMood(g) {
    const M = G.md; if (!M) return; const x = BX, y = BY, w = SQ * 8; g.save(); rr(g, x, y, w, w, 6); g.clip();
    if (M.cool > .02) { g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,' + .22 * M.cool + ')'; g.fillRect(x, y, w, w); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(60,100,170,' + .07 * M.cool + ')'; g.fillRect(x, y, w, w); }
    if (M.gold > .02) { const bottom = (M.side === 'w') !== flip, gr = g.createLinearGradient(0, bottom ? y + w : y, 0, bottom ? y : y + w); gr.addColorStop(0, 'rgba(255,196,90,' + .16 * M.gold + ')'); gr.addColorStop(.55, 'rgba(255,196,90,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x, y, w, w); g.globalCompositeOperation = 'source-over'; }
    if (M.red > .02) { const gr = g.createRadialGradient(x + w / 2, y + w / 2, w * .2, x + w / 2, y + w / 2, w * .75); gr.addColorStop(0, 'rgba(255,40,40,0)'); gr.addColorStop(1, 'rgba(255,40,40,' + .13 * M.red + ')'); g.fillStyle = gr; g.fillRect(x, y, w, w); }
    g.restore();
  }
  /* the lens: split the colours for a blink on a hard hit, using a small copy of the board */
  const LENS = {};
  const lensC = (k, w, h) => { let c = LENS[k]; if (!c) c = LENS[k] = document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; };
  // called after the board is drawn, in screen space; bm maps board points to the screen (the camera)
  function drawLens(g, bm) {
    if (PERF.low || SV().nofx || !(G.cab > 0)) return; const cab = true, m = g.getTransform(), cv = g.canvas, x0 = Math.max(0, Math.round(m.a * (BX - 4) + m.e)), y0 = Math.max(0, Math.round(m.d * (BY - 4) + m.f)), w = Math.min(cv.width - x0, Math.round(m.a * (SQ * 8 + 8))), h = Math.min(cv.height - y0, Math.round(m.d * (SQ * 8 + 8))); if (w < 8 || h < 8) return;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true;
    if (cab) { const k = G.cab / .18, c = lensC('c', Math.ceil(w / 2), Math.ceil(h / 2)), qc = c.getContext('2d'), d = Math.max(2, Math.round(m.a * 5 * k)); qc.globalCompositeOperation = 'copy'; qc.drawImage(cv, x0, y0, w, h, 0, 0, c.width, c.height); qc.globalCompositeOperation = 'multiply'; g.globalCompositeOperation = 'lighter';
      for (const [col, sx2] of [['#ff2020', d], ['#2040ff', -d]]) { qc.globalCompositeOperation = 'copy'; qc.drawImage(cv, x0, y0, w, h, 0, 0, c.width, c.height); qc.globalCompositeOperation = 'multiply'; qc.fillStyle = col; qc.fillRect(0, 0, c.width, c.height); g.globalAlpha = .28 * k; g.drawImage(c, 0, 0, c.width, c.height, x0 + sx2, y0, w, h); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    g.restore();
  }
  /* the opening, named like a film title when the moves on the board match a well-known line */
  const OPENINGS = [
    ['e2e4 e7e5 g1f3 b8c6 f1b5', 'Ruy Lopez'], ['e2e4 e7e5 g1f3 b8c6 f1b5 a7a6', 'Ruy Lopez: Morphy Defence'], ['e2e4 e7e5 g1f3 b8c6 f1b5 g8f6', 'Ruy Lopez: Berlin Defence'],
    ['e2e4 e7e5 g1f3 b8c6 f1c4', 'Italian Game'], ['e2e4 e7e5 g1f3 b8c6 f1c4 f8c5', 'Giuoco Piano'], ['e2e4 e7e5 g1f3 b8c6 f1c4 g8f6', 'Two Knights Defence'], ['e2e4 e7e5 g1f3 b8c6 d2d4', 'Scotch Game'], ['e2e4 e7e5 g1f3 g8f6', 'Petrov\'s Defence'], ['e2e4 e7e5 f2f4', 'King\'s Gambit'], ['e2e4 e7e5 g1f3 d7d6', 'Philidor Defence'], ['e2e4 e7e5 b1c3', 'Vienna Game'],
    ['e2e4 c7c5', 'Sicilian Defence'], ['e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6', 'Sicilian: Najdorf'], ['e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6', 'Sicilian: Dragon'], ['e2e4 c7c5 b1c3', 'Closed Sicilian'], ['e2e4 c7c5 c2c3', 'Sicilian: Alapin'],
    ['e2e4 e7e6', 'French Defence'], ['e2e4 c7c6', 'Caro-Kann Defence'], ['e2e4 d7d5', 'Scandinavian Defence'], ['e2e4 g8f6', 'Alekhine\'s Defence'], ['e2e4 d7d6', 'Pirc Defence'], ['e2e4 g7g6', 'Modern Defence'],
    ['d2d4 d7d5 c2c4', 'Queen\'s Gambit'], ['d2d4 d7d5 c2c4 e7e6', 'Queen\'s Gambit Declined'], ['d2d4 d7d5 c2c4 d5c4', 'Queen\'s Gambit Accepted'], ['d2d4 d7d5 c2c4 c7c6', 'Slav Defence'], ['d2d4 d7d5 c1f4', 'London System'], ['d2d4 g8f6 c1f4', 'London System'], ['d2d4 d7d5 g1f3 g8f6 c1f4', 'London System'],
    ['d2d4 g8f6', 'Indian Defence'], ['d2d4 g8f6 c2c4 g7g6', 'King\'s Indian Defence'], ['d2d4 g8f6 c2c4 e7e6 b1c3 f8b4', 'Nimzo-Indian Defence'], ['d2d4 g8f6 c2c4 e7e6 g1f3 b7b6', 'Queen\'s Indian Defence'], ['d2d4 g8f6 c2c4 g7g6 b1c3 d7d5', 'Grünfeld Defence'], ['d2d4 g8f6 c2c4 c7c5', 'Benoni Defence'], ['d2d4 f7f5', 'Dutch Defence'],
    ['c2c4', 'English Opening'], ['g1f3', 'Réti Opening'], ['b2b3', 'Larsen\'s Opening'], ['f2f4', 'Bird\'s Opening'],
  ].map(([m, n]) => [m.split(' '), n]);
  function openingCheck() {
    if (!G || !G.std || G.log.length > 14 || G.log.some(r => !r.m)) return; const L = G.log.map(r => uciOf(r.m)); let best = null; for (const [m, n] of OPENINGS) if (m.length <= L.length && m.length >= (best ? best[0].length : 1) && m.every((u, i) => u === L[i])) best = [m, n];
    if (!best || best[0].length !== L.length || G.oname === best[1]) return; G.oname = best[1]; G.ocard = { n: best[1], t: 0, mv: G.log.map((r, i) => (i % 2 ? '' : (i / 2 + 1) + '.') + r.san).join(' ') }; sTone(0, 523, 0, .5, 'sine', .03, .02);
  }
  // a real card: comes in face down from the side, flips over, shows the name, then slides away
  function cardWrap(g, s, font, maxW) { g.font = font; const out = []; let line = ''; for (const w of s.split(' ')) { const tr = line ? line + ' ' + w : w; if (line && g.measureText(tr).width > maxW) { out.push(line); line = w; } else line = tr; } if (line) out.push(line); return out; }
  function cardBack(g, w, h) {
    rr(g, -w / 2, -h / 2, w, h, 12); g.fillStyle = '#0c0b10'; g.fill(); g.strokeStyle = '#3a3226'; g.lineWidth = 2; g.stroke();
    rr(g, -w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 7); g.strokeStyle = 'rgba(222,180,100,.75)'; g.lineWidth = 1.5; g.stroke();
    g.save(); rr(g, -w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 5); g.clip(); g.strokeStyle = 'rgba(222,180,100,.13)'; g.lineWidth = 1; g.beginPath(); for (let k = -h; k < w + h; k += 16) { g.moveTo(-w / 2 + k, -h / 2); g.lineTo(-w / 2 + k - h, h / 2); g.moveTo(-w / 2 + k - h, -h / 2); g.lineTo(-w / 2 + k, h / 2); } g.stroke(); g.restore();
    for (const [r, a] of [[w * .26, .9], [w * .17, .55]]) { g.beginPath(); g.moveTo(0, -r * 1.3); g.lineTo(r, 0); g.lineTo(0, r * 1.3); g.lineTo(-r, 0); g.closePath(); g.fillStyle = a > .8 ? '#0c0b10' : 'rgba(222,180,100,.18)'; g.fill(); g.strokeStyle = 'rgba(222,180,100,' + a + ')'; g.lineWidth = 2; g.stroke(); }
  }
  function cardFront(g, w, h, O) {
    rr(g, -w / 2, -h / 2, w, h, 12); g.fillStyle = '#f6efdc'; g.fill(); g.strokeStyle = '#141218'; g.lineWidth = 2.5; g.stroke();
    rr(g, -w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 7); g.strokeStyle = 'rgba(176,128,48,.85)'; g.lineWidth = 1.5; g.stroke();
    for (const [px, py] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const cx = px * (w / 2 - 22), cy = py * (h / 2 - 24); g.beginPath(); g.moveTo(cx, cy - 7); g.lineTo(cx + 5, cy); g.lineTo(cx, cy + 7); g.lineTo(cx - 5, cy); g.closePath(); g.fillStyle = '#141218'; g.fill(); }
    txt(g, 'O P E N I N G', 0, -h / 2 + 46, HF(11), '#a8782c', 'center'); g.fillStyle = 'rgba(176,128,48,.8)'; g.fillRect(-w * .28, -h / 2 + 60, w * .56, 1.5);
    let fs = 30, L; do { L = cardWrap(g, O.n, HF(fs), w - 44); fs -= 2; } while ((L.length > 3 || L.some(l => g.measureText(l).width > w - 40)) && fs > 14); fs += 2;
    const lh = fs * 1.12, y0 = -8 - (L.length - 1) * lh / 2; L.forEach((l, i) => txt(g, l, 0, y0 + i * lh, HF(fs), '#141218', 'center'));
    g.fillStyle = 'rgba(176,128,48,.8)'; g.fillRect(-w * .28, h / 2 - 74, w * .56, 1.5); cardWrap(g, O.mv, BF(11, 700), w - 40).slice(0, 2).forEach((l, i) => txt(g, l, 0, h / 2 - 56 + i * 15, BF(11, 700), '#5a4c38', 'center'));
  }
  function drawOpenCard(g) {
    const O = G.ocard; if (!O) return; const t = O.t, w = SQ * 2.7, h = SQ * 3.7, cx = BX + SQ * 4, cy = BY + SQ * 4;
    const tIn = .45, f0 = .55, f1 = .95, tOut = 2.9;
    let x = cx, y = cy, rot = 0, sxk = 1, front = true, al = 1;
    if (t < tIn) { const k = ease(t / tIn); x = lp(BX + SQ * 8 + w, cx, k); y = cy + (1 - k) * SQ * .6; rot = (1 - k) * .55; front = false; }
    else if (t < f0) front = false;
    else if (t < f1) { const u = (t - f0) / (f1 - f0); sxk = Math.abs(Math.cos(u * Math.PI)); front = u > .5; y = cy - Math.sin(u * Math.PI) * SQ * .25; if (front && !O.fl) { O.fl = true; sTone(0, 784, 0, .35, 'triangle', .04, .02); } }
    else if (t > tOut) { const k = ease(Math.min(1, (t - tOut) / .55)); x = lp(cx, BX - w, k); rot = -k * .4; al = 1 - k; }
    if (t >= f1 && t <= tOut) y = cy + Math.sin((t - f1) * 3) * 2;
    const pop = t >= f1 && t < f1 + .25 ? 1 + .06 * Math.sin((t - f1) / .25 * Math.PI) : 1;
    g.save(); g.globalAlpha = al; g.translate(x + 8, y + 12); g.rotate(rot); g.scale(sxk * pop, pop); rr(g, -w / 2, -h / 2, w, h, 12); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill(); g.restore();
    g.save(); g.globalAlpha = al; g.translate(x, y); g.rotate(rot); g.scale(Math.max(.02, sxk) * pop, pop); if (front) cardFront(g, w, h, O); else cardBack(g, w, h); g.restore();
  }
  /* speed lines behind a long move */
  function drawSpeed(g) {
    const A = G.anim; if (!A || A.fin || A.k >= 1 || !'BRQ'.includes(A.p[1])) return; const fx0 = sx(A.f), fy0 = sy(A.f), tx = sx(A.t), ty = sy(A.t), L = Math.hypot(tx - fx0, ty - fy0); if (L < SQ * 2.5) return;
    const [x, y] = animPos(A), ux = (tx - fx0) / L, uy = (ty - fy0) / L, px = -uy, py = ux, k = Math.min(1, A.k), fade = k < .8 ? 1 : (1 - k) / .2, cx = x + SQ / 2, cy = y + SQ / 2, col = A.p[0] === 'w' ? '255,250,235' : '200,190,255';
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const o = (i - 3) * SQ * .13 + Math.sin(i * 7.3) * 4, len = SQ * (.9 + (i * 37 % 5) * .25) * Math.min(1, k * 4), st = SQ * .35 + (i % 3) * 6; g.strokeStyle = 'rgba(' + col + ',' + (.55 - Math.abs(i - 3) * .1) * fade + ')'; g.lineWidth = i === 3 ? 3 : 1.6; g.beginPath(); g.moveTo(cx - ux * st + px * o, cy - uy * st + py * o); g.lineTo(cx - ux * (st + len) + px * o, cy - uy * (st + len) + py * o); g.stroke(); }
    const sm = g.createLinearGradient(cx, cy, cx - ux * SQ * 1.6, cy - uy * SQ * 1.6); sm.addColorStop(0, 'rgba(' + col + ',' + .3 * fade + ')'); sm.addColorStop(1, 'rgba(' + col + ',0)'); g.strokeStyle = sm; g.lineWidth = SQ * .5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - ux * SQ * 1.6, cy - uy * SQ * 1.6); g.stroke(); g.restore();
  }
