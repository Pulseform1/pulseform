  /* ---------- the camera, the lens and the light: a board that leans in on big moments, shakes the way a hit came from,
     goes soft around the action, takes on the mood of the game, names the opening, and leaves speed lines ---------- */
  // a big moment at (x, y): the camera drifts in and tilts a little toward it, then settles. dir: which way to lean
  function cine(x, y, a, dir) { if (!G) return; const C = G.cine; if (C && C.t < .5 && C.a > a) return; G.cine = { x, y, a: Math.min(1, a), dir: dir || (R() < .5 ? -1 : 1), t: 0 }; }
  // a shake that goes the way the hit went, with a spring back
  function dshake(dx, dy, a) { if (!G) return; const L = Math.hypot(dx, dy) || 1; G.dsh = { x: dx / L, y: dy / L, a, t: 0 }; }
  // slow machines: when frames stay slow for a while, drop the costly parts (blur, colour split, tilt) for the rest of the visit
  const PERF = { t: 0, dt: 1 / 60, low: false };
  function perfStep(dt) { if (PERF.low || dt <= 0 || dt > .25) return; PERF.t += dt; PERF.dt = lp(PERF.dt, dt, .04); if (PERF.t > 3 && PERF.dt > .034) PERF.low = true; }
  function cineStep(dt) { if (!G) return; perfStep(dt); if (G.cine) { G.cine.t += dt; if (G.cine.t > 2.4) G.cine = null; } if (G.dsh) { G.dsh.t += dt; if (G.dsh.t > .7) G.dsh = null; } if (G.cab) G.cab = Math.max(0, G.cab - dt); if (G.ocard) { G.ocard.t += dt; if (G.ocard.t > 3) G.ocard = null; } moodStep(dt); dofStep(dt); }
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
  /* the lens: blur everything but the action, and split the colours for a blink on a hard hit. Both work on a small copy of
     the board, so they cost little */
  const LENS = { a: null, b: null, f: 0 };
  const lensC = (k, w, h) => { let c = LENS[k]; if (!c) c = LENS[k] = document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; };
  function dofFocus() {
    const A = G.anim; if (A && A.fin) { const F = finPos(A); return { on: A.tt < A.hitT + .3, P: [[F.x + SQ / 2, F.y + SQ / 2 - F.h * .3], [sx(A.vq) + SQ / 2, sy(A.vq) + SQ / 2]] }; }
    const M = G.mate; if (M && M.t < 2.2 && M.sq >= 0) return { on: true, P: [[sx(M.sq) + SQ / 2, sy(M.sq) + SQ / 2]].concat((M.from || []).slice(0, 2).map(q => [sx(q) + SQ / 2, sy(q) + SQ / 2])) };
    const S2 = G.sac; if (S2 && S2.t < 3) return { on: true, P: [[sx(S2.sq) + SQ / 2, sy(S2.sq) + SQ / 2]] }; return { on: false, P: [] };
  }
  function dofStep(dt) { const F = dofFocus(); LENS.P = F.P.length ? F.P : LENS.P; LENS.f = lp(LENS.f, F.on ? 1 : 0, 1 - Math.exp(-dt * (F.on ? 9 : 5))); }
  // called after the board is drawn, in screen space; bm maps board points to the screen (the camera)
  function drawLens(g, bm) {
    if (PERF.low) return; const want = LENS.f > .03 && LENS.P && !SV().nofx, cab = G.cab > 0; if (!want && !cab) return; const m = g.getTransform(), cv = g.canvas, x0 = Math.max(0, Math.round(m.a * (BX - 4) + m.e)), y0 = Math.max(0, Math.round(m.d * (BY - 4) + m.f)), w = Math.min(cv.width - x0, Math.round(m.a * (SQ * 8 + 8))), h = Math.min(cv.height - y0, Math.round(m.d * (SQ * 8 + 8))); if (w < 8 || h < 8) return;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true;
    if (want) { const a = lensC('a', Math.ceil(w / 3), Math.ceil(h / 3)), b = lensC('b', Math.ceil(w / 7), Math.ceil(h / 7)), qa = a.getContext('2d'), qb = b.getContext('2d'); qa.globalCompositeOperation = 'copy'; qa.drawImage(cv, x0, y0, w, h, 0, 0, a.width, a.height); qb.globalCompositeOperation = 'copy'; qb.drawImage(a, 0, 0, b.width, b.height);
      // a clear hole around each point of focus
      qb.globalCompositeOperation = 'destination-out'; const sc = b.width / w; for (const p of LENS.P) { const q = bm.transformPoint(new DOMPoint(p[0], p[1])), px = (m.a * q.x + m.e - x0) * sc, py = (m.d * q.y + m.f - y0) * sc, r = m.a * SQ * 1.25 * sc * (bm.a || 1), gr = qb.createRadialGradient(px, py, r * .45, px, py, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); qb.fillStyle = gr; qb.fillRect(px - r, py - r, r * 2, r * 2); }
      g.globalAlpha = Math.min(1, LENS.f) * .92; g.drawImage(b, 0, 0, b.width, b.height, x0, y0, w, h); g.globalAlpha = 1; }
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
    if (!best || best[0].length !== L.length || G.oname === best[1]) return; G.oname = best[1]; G.ocard = { n: best[1], t: 0 }; sTone(0, 523, 0, .5, 'sine', .03, .02);
  }
  function drawOpenCard(g) {
    const O = G.ocard; if (!O) return; const t = O.t, a = t < .35 ? ease(t / .35) : t > 2.4 ? Math.max(0, 1 - (t - 2.4) / .6) : 1, x = BX + SQ * 4, y = BY + SQ * 1.15, w = SQ * 6.4; g.save(); g.globalAlpha = a;
    const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, 'rgba(14,12,20,0)'); gr.addColorStop(.2, 'rgba(14,12,20,.78)'); gr.addColorStop(.8, 'rgba(14,12,20,.78)'); gr.addColorStop(1, 'rgba(14,12,20,0)'); g.fillStyle = gr; g.fillRect(x - w / 2, y - 44, w, 88);
    const lw = w * .36 * ease(Math.min(1, t / .6)); g.strokeStyle = 'rgba(255,210,120,.85)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - lw, y - 30); g.lineTo(x + lw, y - 30); g.moveTo(x - lw, y + 34); g.lineTo(x + lw, y + 34); g.stroke();
    txt(g, 'O P E N I N G', x, y - 16, HF(12), 'rgba(255,210,120,.95)', 'center'); g.save(); g.translate(x, y + 12); const s = 1 + .04 * (1 - ease(Math.min(1, t / .8))); g.scale(s, s); txt(g, O.n, 0, 0, HF(O.n.length > 22 ? 26 : 32), '#fbf6ea', 'center'); g.restore(); g.restore();
  }
  /* speed lines behind a long move */
  function drawSpeed(g) {
    const A = G.anim; if (!A || A.fin || A.k >= 1 || !'BRQ'.includes(A.p[1])) return; const fx0 = sx(A.f), fy0 = sy(A.f), tx = sx(A.t), ty = sy(A.t), L = Math.hypot(tx - fx0, ty - fy0); if (L < SQ * 2.5) return;
    const [x, y] = animPos(A), ux = (tx - fx0) / L, uy = (ty - fy0) / L, px = -uy, py = ux, k = Math.min(1, A.k), fade = k < .8 ? 1 : (1 - k) / .2, cx = x + SQ / 2, cy = y + SQ / 2, col = A.p[0] === 'w' ? '255,250,235' : '200,190,255';
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const o = (i - 3) * SQ * .13 + Math.sin(i * 7.3) * 4, len = SQ * (.9 + (i * 37 % 5) * .25) * Math.min(1, k * 4), st = SQ * .35 + (i % 3) * 6; g.strokeStyle = 'rgba(' + col + ',' + (.55 - Math.abs(i - 3) * .1) * fade + ')'; g.lineWidth = i === 3 ? 3 : 1.6; g.beginPath(); g.moveTo(cx - ux * st + px * o, cy - uy * st + py * o); g.lineTo(cx - ux * (st + len) + px * o, cy - uy * (st + len) + py * o); g.stroke(); }
    const sm = g.createLinearGradient(cx, cy, cx - ux * SQ * 1.6, cy - uy * SQ * 1.6); sm.addColorStop(0, 'rgba(' + col + ',' + .3 * fade + ')'); sm.addColorStop(1, 'rgba(' + col + ',0)'); g.strokeStyle = sm; g.lineWidth = SQ * .5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - ux * SQ * 1.6, cy - uy * SQ * 1.6); g.stroke(); g.restore();
  }
