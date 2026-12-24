  /* ---------- the kit hooks ---------- */
  GAME.reset = () => { T = 0; FX.length = 0; SV(); if (!K.bot) { screen = 'menu'; G = null; } };
  GAME.update = dt => {
    // highlights play in slow motion
    if (screen === 'game' && G && G.reel) { stepReel(dt); if (!G.reel) return; dt *= .6; }
    T += dt; stepFx(dt); cineStep(dt); stepHype(dt); stepSpeakers(dt); stepMusic(dt);
    if (screen !== 'game' || !G) return;
    if (G.hold > 0) G.hold -= dt;
    else if (G.anim && G.anim.fin) { const A = G.anim, t0 = A.tt; A.tt += dt * finSlow(A) * (A.spd || 1.5); A.k = A.tt / A.d; finEvents(A, t0, A.tt); const F = finPos(A); if (F.a > .5 && (F.h > 2 || A.fin === 'P' || A.tt > A.hitT)) { G.trail.push([F.x + SQ / 2, F.y + SQ / 2]); trailFx(EQ().trail, F.x + SQ / 2, F.y + SQ / 2); if (G.trail.length > 12) G.trail.shift(); }
      if (A.tt >= A.d) { G.anim = null; if (A.promo) startProm(A); if (A.fin === 'R') { dust(sx(A.t) + SQ / 2, sy(A.t) + SQ / 2); G.land = { sq: A.t, t: 0, w: .8 }; K.sfx(90, .15, 'sine', .1, -30); } } }
    else if (G.anim) { const A = G.anim; A.k += dt / (A.d || .24); if (A.w && !A.cs) moveStyle(A, dt); const [ax, ay] = animPos(A); G.trail.push([ax + SQ / 2, ay + SQ / 2]); trailFx(EQ().trail, ax + SQ / 2, ay + SQ / 2); if (G.trail.length > 12) G.trail.shift();
      if (A.k >= 1) { G.anim = null; if (A.promo) startProm(A); if (A.w) impact(A); else { const x = sx(A.t) + SQ / 2, y = sy(A.t) + SQ / 2; dust(x, y); G.land = { sq: A.t, t: 0, w: .6 }; K.shake(5); } } }
    if (!G.anim && G.trail.length) G.trail.shift();
    if (G.land) { G.land.t += dt; if (G.land.t > .36) G.land = null; } stepGhosts(dt); stepFork(dt); if (!(G && G.fork && G.fork.music)) stopGood(); stepProm(dt); stepClock(dt); stepLife(dt); stepSac(dt); stepSlayer(dt); stepPins(dt); for (const k of ['wave', 'punch', 'threat', 'ifr', 'wall']) if (G[k]) { G[k].t += dt; if (G[k].t > 1.8) G[k] = null; } heartbeat(dt); if (G.jolt) { G.jolt.t += dt; if (G.jolt.t > .7) G.jolt = null; }
    fuseSparks(dt); wisps(dt);
    if (G.banner) G.banner.t += dt; if (G.drop) { G.drop.t += dt; if (G.drop.t > .5) G.drop = null; } if (G.snap) { G.snap.t += dt; if (G.snap.t > .5) G.snap = null; }
    if (G.lastGrade) G.lastGrade.t += dt;
    if (G.msgT > 0) G.msgT -= dt;
    stepCheck(dt); stepMate(dt);
    if (G.over && !G.anim && !G.mate) { G.over.t += dt; if (G.pend) { banner(...G.pend); G.pend = null; } }
    think(dt);
  };
  // the board camera of the last frame drawn (null when the board sits still), and a screen point turned into a board point:
  // whatever the camera does, a click lands on the square you see under it
  let CAM = null, BMI = null, BMF = null;
  const onBoard = (x, y) => { if (BMI) { if (x < BX - 6 || x > BX + SQ * 8 + 6 || y < BY - 6 || y > BY + SQ * 8 + 6) return [-9999, -9999]; const q = BMI.transformPoint(new DOMPoint(x, y)); return [q.x, q.y]; } if (!CAM) return [x, y]; if (x < BX - 6 || x > BX + SQ * 8 + 6 || y < BY - 6 || y > BY + SQ * 8 + 6) return [-9999, -9999]; return [CAM[0] + (x - CAM[3]) / CAM[2], CAM[1] + (y - CAM[4]) / CAM[2]]; };
  GAME.draw = g => {
    btns = []; hover = null; CAM = null; BMI = BMF = null;
    if (screen === 'locker') { drawLocker(g); drawFx(g); return; }
    if (screen === 'menu' || screen === 'lobby' || !G) { drawMenu(g); drawFx(g); return; }
    bg(g); drawSpeakers(g); drawEvalBar(g); const top = flip ? 0 : 1; playerBar(g, top, 8); playerBar(g, 1 - top, BY + SQ * 8 + 8); const PU = G.punch, pa = PU && PU.t < .3 ? PU.a * Math.sin(PU.t / .3 * Math.PI) * (1 - PU.t / .3) * 2 : 0, MZ = mateZoom() || sacZoom() || danceZoom(), CM = cineMat(), base = g.getTransform(); g.save(); if (MZ) { g.beginPath(); g.rect(BX - 6, BY - 6, SQ * 8 + 12, SQ * 8 + 12); g.clip(); g.translate(MZ[3] != null ? MZ[3] : MZ[0], MZ[4] != null ? MZ[4] : MZ[1]); g.scale(MZ[2], MZ[2]); g.translate(-MZ[0], -MZ[1]); CAM = [MZ[0], MZ[1], MZ[2], MZ[3] != null ? MZ[3] : MZ[0], MZ[4] != null ? MZ[4] : MZ[1]]; }
    if (CM) { if (!MZ) { g.beginPath(); g.rect(BX - 6, BY - 6, SQ * 8 + 12, SQ * 8 + 12); g.clip(); } g.translate(CM[0] + CM[5], CM[1] + CM[6]); g.rotate(CM[3]); g.scale(CM[2], CM[2] * CM[4]); g.translate(-CM[0], -CM[1]); }
    if (CM || MZ) { BMF = base.inverse().multiply(g.getTransform()); BMI = BMF.inverse(); } const smx = mx, smy = my, nb = btns.length; [mx, my] = onBoard(mx, my); if (pa) { g.translate(PU.x, PU.y); g.scale(1 + pa, 1 + pa); g.translate(-PU.x, -PU.y); } drawBoard(g); drawPins(g); drawSlayer(g); drawPend(g); drawSacAura(g); drawLife(g); drawHypeBoard(g); drawForkFrame(g); drawWall(g); drawThreats(g); drawImpactFrame(g); drawMood(g); drawMate(g); drawCheck(g); drawFx(g); g.restore(); mx = smx; my = smy; drawLens(g, BMF || new DOMMatrix()); if (BMF) { g.save(); g.transform(BMF.a, BMF.b, BMF.c, BMF.d, BMF.e, BMF.f); drawOpenCard(g); g.restore(); } else drawOpenCard(g);
    // buttons drawn on the board (promotion, confirm) move with the camera too
    if (BMF) for (let i = nb; i < btns.length; i++) { const b = btns[i], q = BMF.transformPoint(new DOMPoint(b.x, b.y)); b.x = q.x; b.y = q.y; b.w *= BMF.a; b.h *= BMF.d; }
    drawDanger(g); drawPanel(g); drawMateBlackout(g); drawSacScreen(g); drawMateText(g); drawRateModal(g); drawEnd(g); drawReel(g);
    // phones held upright: the game is made for sideways
    const v = K.view; if (v.y1 - v.y0 > (v.x1 - v.x0) * 1.15) { rr(g, 240, v.y1 - 110, 800, 70, 16); g.fillStyle = '#302d3b'; g.fill(); txt(g, 'Turn your phone sideways to play', 640, v.y1 - 75, HF(26), INK, 'center'); }
  };
  GAME.down = (x, y) => {
    mx = x; my = y;
    for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; } }
    if (screen === 'game' && G) boardClick(sqAt(...onBoard(x, y)));
  };
  GAME.move = (x, y) => { mx = x; my = y; };
  GAME.key = (code, down) => { if (!down || !G) return; if (code === 'KeyF') flip = !flip; if (code === 'KeyR') toggleRate(); };
  GAME.esc = () => { if (screen === 'locker') { screen = 'menu'; return true; } if (G && (G.sel >= 0 || G.tool || G.promo || G.pmv)) { G.sel = -1; G.pmv = null; G.tool = null; G.promo = null; G.shoveFrom = -1; return true; } return false; };
  // the title screen plays a chaos game between bots, quickly
  GAME.bot = dt => {
    if (!G || G.over && G.over.t > 4) { newGame('chaos', [{ kind: 'bot', lv: 0, name: 'Bot' }, { kind: 'bot', lv: 0, name: 'Bot' }, { kind: 'bot', lv: 1, name: 'Chaos' }]); flip = false; }
  };
  GAME.pose = () => { newGame('chaos', [{ kind: 'me', lv: 1, name: 'You' }, { kind: 'bot', lv: 1, name: 'Bot (Medium)' }, { kind: 'bot', lv: 1, name: 'Chaos bot' }]); };
  // the store cover (600 x 600): a tilted board mid-game, a bomb going off in the middle, the name on top
  function coverArt() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 600; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(300, 360, 40, 300, 330, 520); gr.addColorStop(0, '#4a3a5a'); gr.addColorStop(.5, '#2a2530'); gr.addColorStop(1, '#16141a'); g.fillStyle = gr; g.fillRect(0, 0, 600, 600);
    const P = fromFen('r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 1'), S = 64;
    g.save(); g.translate(300, 392); g.transform(1, 0, -.18, .62, 0, 0); g.rotate(-.06); g.translate(-S * 4, -S * 4);
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40; g.fillStyle = DARK; g.fillRect(-10, -10, S * 8 + 20, S * 8 + 20); g.shadowBlur = 0; g.fillStyle = '#2a241e'; g.fillRect(-10, -10, S * 8 + 20, S * 8 + 20);
    for (let s = 0; s < 64; s++) { g.fillStyle = (rowOf(s) + colOf(s)) % 2 ? DARK : LIGHT; g.fillRect(colOf(s) * S, rowOf(s) * S, S, S); }
    const glue = sqOf('c3'); g.fillStyle = 'rgba(60,200,80,.7)'; g.beginPath(); g.ellipse(colOf(glue) * S + 32, rowOf(glue) * S + 34, 28, 20, 0, 0, TAU); g.fill();
    const sn = sqOf('f6') + 0, sq2 = sqOf('g4'); g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.setLineDash([8, 6]); g.strokeRect(colOf(sq2) * S + 4, rowOf(sq2) * S + 4, S - 8, S - 8); g.setLineDash([]);
    const M = g.getTransform();
    g.restore();
    // the pieces stand up off the tilted board, their feet on the middle of each square
    const proj = s => { const q = M.transformPoint({ x: colOf(s) * S + S / 2, y: rowOf(s) * S + S * .62 }); return [q.x, q.y]; };
    const order = []; for (let s = 0; s < 64; s++) if (P.b[s]) order.push(s);
    order.sort((a, b) => proj(a)[1] - proj(b)[1]);
    const blast = sqOf('e5'), [bx, by] = proj(blast);
    for (const s of order) { if (blastOf(blast).includes(s) && s !== blast) continue; const [x, y] = proj(s), k = .75 + (y - 250) / 900; g.drawImage(sprite(P.b[s]), x - 42 * k, y - 76 * k, 84 * k, 84 * k); }
    // the blast: pieces flying, a fireball, a ring
    const f = g.createRadialGradient(bx, by - 20, 4, bx, by - 20, 150); f.addColorStop(0, 'rgba(255,250,220,1)'); f.addColorStop(.25, 'rgba(255,200,80,.95)'); f.addColorStop(.55, 'rgba(255,100,40,.55)'); f.addColorStop(1, 'rgba(255,60,20,0)'); g.fillStyle = f; g.fillRect(bx - 160, by - 180, 320, 320);
    g.strokeStyle = 'rgba(255,210,63,.8)'; g.lineWidth = 5; g.beginPath(); g.ellipse(bx, by, 120, 70, 0, 0, TAU); g.stroke();
    [['bN', -120, -150, -.6], ['wP', 110, -170, .8], ['bP', -40, -220, 1.6], ['wB', 150, -60, -1.2]].forEach(([p, dx, dy, a]) => { g.save(); g.translate(bx + dx, by + dy); g.rotate(a); g.drawImage(sprite(p), -32, -32, 64, 64); g.restore(); });
    for (let i = 0; i < 60; i++) { const a = i * 2.4, r = 40 + (i * 37) % 170; g.fillStyle = ['#ffd23f', '#ff7a2a', '#ffffff'][i % 3]; g.fillRect(bx + Math.cos(a) * r, by - 30 + Math.sin(a) * r * .7, 5, 5); }
    // the name
    const t = g.createLinearGradient(0, 0, 0, 200); t.addColorStop(0, 'rgba(14,12,18,.92)'); t.addColorStop(1, 'rgba(14,12,18,0)'); g.fillStyle = t; g.fillRect(0, 0, 600, 200);
    const title = (s2, y, size, col) => { g.font = HF(size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#120f16'; g.strokeText(s2, 300, y); g.shadowColor = col; g.shadowBlur = 24; g.fillStyle = col; g.fillText(s2, 300, y); g.shadowBlur = 0; };
    title('CHAOS', 72, 84, '#c77dff'); title('GAMBIT', 150, 70, '#f5f4f1');
    return cv;
  }
  GAME.test = { mix: () => ({ trk: Object.fromEntries(Object.entries(TRK).map(([k, t]) => [k, t.src ? +t.gain.gain.value.toFixed(3) : null])), hype: HYPE.src ? +HYPE.gain.gain.value.toFixed(3) : null, duck: forkDuck() }), playGood, goodState: () => ({ buf: !!goodBuf, src: !!goodSrc }),
    cover: () => coverArt().toDataURL('image/png'),
    get G() { return G; }, get screen() { return screen; }, get SF() { return SF; }, SV, newGame, doMove, doChaosAct, legal, uciOf, sanOf, fromFen, toFen, status, chaosTargets, chaosTick, applyMove, doChaos, chessBot, chaosBot, analyse, grade, clone, inCheck, perft,
    setFlip: f => { flip = f; }, boardClick, sqOf, sqName, cam: () => CAM, startReel, findPins, DANCES, playDance, danceTime, RATE, rateAgree, rateMsg, tryMove, rateModal, goodGain: () => goodGain && goodGain.gain.value,
  };
  // counting positions n moves deep: the standard check that the move rules are right
  function perft(P, d) { if (!d) return 1; let n = 0; for (const m of legal(P)) { const Q = clone(P); applyMove(Q, m); n += perft(Q, d - 1); } return n; }
})();
