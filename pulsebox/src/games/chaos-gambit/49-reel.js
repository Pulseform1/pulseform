  /* ---------- pins: ghost chains hold down a piece that can't move without exposing a bigger one behind it ---------- */
  // every pin on the board: a bishop, rook or queen (a) looks through one enemy piece (p) at a bigger one behind it (t)
  function findPins(P) {
    const out = [], D = { B: [[1, 1], [1, -1], [-1, 1], [-1, -1]], R: [[1, 0], [-1, 0], [0, 1], [0, -1]] }; D.Q = D.B.concat(D.R);
    for (let s = 0; s < 64; s++) { const a = P.b[s]; if (!a || !D[a[1]]) continue;
      for (const [dc, dr] of D[a[1]]) { let c = colOf(s) + dc, r = rowOf(s) + dr, hit = -1;
        while (c >= 0 && c < 8 && r >= 0 && r < 8) { const q = r * 8 + c, o = P.b[q];
          if (o) { if (o[0] === a[0]) break; if (hit < 0) { if (o[1] === 'K') break; hit = q; } else { if (o[1] === 'K' || VAL[o[1]] > VAL[P.b[hit][1]]) out.push({ a: s, p: hit, t: q, k: s + '-' + hit + '-' + q }); break; } }
          c += dc; r += dr; } } }
    return out;
  }
  function stepPins(dt) {
    if (!G.pins) { G.pins = findPins(G.P).map(q => Object.assign(q, { t0: 1 })); return; }
    for (const q of G.pins) { q.t0 += dt; if (q.snap != null) q.snap += dt; }
    G.pins = G.pins.filter(q => q.snap == null || q.snap < .6);
    if (G.anim || G.over) return;
    const now = findPins(G.P), keys = new Set(now.map(q => q.k));
    for (const q of G.pins) if (q.snap == null && !keys.has(q.k)) snapPin(q);
    for (const q of now) if (!G.pins.some(o => o.k === q.k && o.snap == null)) {
      G.pins.push(Object.assign(q, { t0: 0 })); const x = sx(q.p) + SQ / 2, y = sy(q.p) + SQ / 2;
      say(G.P.b[q.t][1] === 'K' ? 'PINNED!' : 'PINNED', x, y - 40, '#9ad0ff', 24);
      // chains rattling shut
      for (let i = 0; i < 4; i++) setTimeout(() => { K.sfx(1500 + i * 220, .05, 'square', .025); K.noise(.05, .03, 5200); }, i * 70);
      setTimeout(() => K.sfx(110, .2, 'triangle', .07, -20), 300);
      moment(40, 'PINNED!', '#9ad0ff');
    }
  }
  // a pin that breaks: the links burst apart
  function snapPin(q) {
    q.snap = 0; const x1 = sx(q.p) + SQ / 2, y1 = sy(q.p) + SQ / 2;
    for (let i = 0; i < 18; i++) { const a = R() * TAU, v = 50 + R() * 120; fx({ k: 'spark', x: x1 + Math.cos(a) * SQ * .4, y: y1 + Math.sin(a) * SQ * .4, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: -40, life: .7, s: 3, c: i % 2 ? '#e1f5ff' : '#96d7ff' }); }
    K.sfx(2400, .04, 'square', .03); K.noise(.12, .05, 3000); K.sfx(180, .12, 'triangle', .05, -60);
  }
  // ghost chains: spectral chains rise out of the board around the pinned piece and hold it down
  function ghostChain(g, x1, y1, x2, y2, k, seed) {
    const L = Math.hypot(x2 - x1, y2 - y1) * k, ang = Math.atan2(y2 - y1, x2 - x1), step = 13, n = Math.floor(L / step);
    g.save(); g.translate(x1, y1); g.rotate(ang);
    for (let i = 0; i <= n; i++) { const x = i * step, wv = Math.sin(T * 5 + i * .9 + seed) * 1.6, flat = i % 2, a = .55 + .3 * Math.sin(T * 3 + i + seed);
      g.strokeStyle = 'rgba(120,200,255,' + a * .5 + ')'; g.lineWidth = 8; g.beginPath(); g.ellipse(x, wv, 8.5, flat ? 2.8 : 5.6, 0, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(235,250,255,' + Math.min(1, a + .2) + ')'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(x, wv, 8.5, flat ? 2.8 : 5.6, 0, 0, TAU); g.stroke(); }
    g.restore();
  }
  function drawPins(g) {
    if (!G.pins || !G.pins.length) return;
    for (const q of G.pins) { if (q.snap != null) continue;
      const xa = sx(q.a) + SQ / 2, ya = sy(q.a) + SQ / 2, x = sx(q.p) + SQ / 2, y = sy(q.p) + SQ / 2, grow = ease(Math.min(1, q.t0 / .4)), pulse = .5 + .5 * Math.sin(T * 3 + q.p);
      g.save(); g.globalCompositeOperation = 'lighter';
      // a faint spectral line from the pinning piece
      g.strokeStyle = 'rgba(150,215,255,' + (.08 + .07 * pulse) * grow + ')'; g.lineWidth = 5; g.lineCap = 'round'; g.setLineDash([4, 10]); g.lineDashOffset = -T * 30; g.beginPath(); g.moveTo(xa, ya); g.lineTo(lp(xa, x, grow), lp(ya, y, grow)); g.stroke(); g.setLineDash([]);
      // a cold glowing seal on the floor under the piece
      const gr = g.createRadialGradient(x, y + SQ * .3, 2, x, y + SQ * .3, SQ * .55); gr.addColorStop(0, 'rgba(150,215,255,' + (.35 + .15 * pulse) * grow + ')'); gr.addColorStop(1, 'rgba(150,215,255,0)'); g.fillStyle = gr; g.fillRect(x - SQ * .6, y - SQ * .3, SQ * 1.2, SQ * 1.2);
      g.strokeStyle = 'rgba(200,235,255,' + .5 * grow + ')'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y + SQ * .34, SQ * .38 * grow, SQ * .11 * grow, 0, 0, TAU); g.stroke();
      // four chains, from stakes beside the square's corners, crossing over the piece and pulling it down
      const H = SQ * .5, anchors = [[-H * 1.1, H * .95], [H * 1.1, H * .95], [-H * 1.15, -H * .1], [H * 1.15, -H * .1]], grips = [[H * .45, -H * .6], [-H * .45, -H * .6], [H * .5, H * .25], [-H * .5, H * .25]];
      anchors.forEach(([ax, ay], i) => { const k = ease(Math.min(1, Math.max(0, (q.t0 - i * .06) / .3))); if (k <= 0) return;
        const bx = x + ax, by = y + ay; ghostChain(g, bx, by, x + grips[i][0], y + grips[i][1], k, i * 2 + q.p);
        g.fillStyle = 'rgba(200,235,255,' + .85 * k + ')'; g.beginPath(); g.arc(bx, by, 4.5, 0, TAU); g.fill(); });
      // wisps drifting up off the chains
      if (R() < .08) fx({ k: 'spark', x: x + (R() - .5) * SQ * .8, y: y + (R() - .2) * SQ * .5, vx: (R() - .5) * 8, vy: -20 - R() * 20, g: -10, life: .9, s: 2, c: '#bfe6ff' });
      g.restore();
    }
  }

  /* ---------- the highlight reel: the game's best moments, replayed after it ends ---------- */
  // a move earns a highlight score; the biggest moment on each move wins
  function moment(score, title, col, rec) {
    if (!G || G.reel) return; rec = rec || G.log[G.log.length - 1]; if (!rec || !rec.m) return;
    if (!rec.hs || score > rec.hs) { rec.hs = score; rec.ht = title; rec.hc = col || '#ffd23f'; }
  }
  // the best three, played in rising order so the best is last
  const reelPicks = Gs => Gs.log.filter(r => r.m && r.hs >= 30).sort((a, b) => b.hs - a.hs).slice(0, 3).reverse();
  function startReel() {
    const list = reelPicks(G); if (!list.length) return;
    G.reel0 = { saved: G, list, i: -1, flip }; nextClip(G.reel0);
  }
  function nextClip(RL) {
    RL.i++; stopGood();
    if (RL.i >= RL.list.length) return endReel(RL);
    const mo = RL.list[RL.i], seats = RL.saved.seats.map(o => Object.assign({}, o, { kind: 'me' }));
    newGame(RL.saved.mode, seats, false, 0);
    Object.assign(G, { reel: RL, rateOK: false, rateAsk: null, clock: null, banner: null, P: clone(mo.before), turn: mo.side, lastTurn: mo.side, std: false });
    G.pins = null; flip = RL.flip; RL.t = 0; RL.played = false; RL.mo = mo; hypeKick(1);
    K.sfx(220, .25, 'sawtooth', .04, 220); K.noise(.3, .05, 1200);
  }
  function endReel(RL) { stopGood(); G = RL.saved; flip = RL.flip; G.reel0 = null; FX.length = 0; screen = 'game'; }
  function stepReel(rdt) {
    const RL = G.reel; if (!RL) return; RL.t += rdt;
    if (!RL.played && RL.t > 1.1) { RL.played = true; RL.mt = RL.t; const m = legal(G.P).find(o => uciOf(o) === uciOf(RL.mo.m)); if (m) doMove(m); else RL.mt = -99; }
    const since = RL.played ? RL.t - RL.mt : 0, busy = G.anim || G.sac || G.sacPend || G.mate || G.qslay || (G.fork && G.fork.music);
    if (RL.played && ((since > 2.4 && !busy) || since > 8)) nextClip(RL);
  }
  function drawReel(g) {
    const RL = G.reel; if (!RL) return; const mo = RL.mo, t = RL.t, cx = BX + SQ * 4;
    // letterbox bars and a film-grain flicker
    const bar = 46 * Math.min(1, t * 4); g.fillStyle = '#000'; g.fillRect(0, 0, 1280, bar); g.fillRect(0, 720 - bar, 1280, bar);
    g.fillStyle = 'rgba(255,255,255,' + (.02 + .02 * R()) + ')'; g.fillRect(BX, BY, SQ * 8, SQ * 8);
    // the corner tag: REPLAY with a blinking dot
    if (T % 1 < .6) { g.fillStyle = '#e0403a'; g.beginPath(); g.arc(BX + 22, BY + 22, 7, 0, TAU); g.fill(); }
    txt(g, 'REPLAY', BX + 40, BY + 23, HF(18), '#fff');
    txt(g, 'HIGHLIGHT ' + (RL.i + 1) + ' / ' + RL.list.length, 640, 24, HF(18), '#ffd23f', 'center');
    txt(g, 'Move ' + (Math.floor(mo.ply / 2) + 1) + ' · ' + mo.san, 640, 698, BF(17), '#cfcfd8', 'center');
    // the title card before the move
    if (t < 1.3) { const a = t < .15 ? t / .15 : t > 1 ? Math.max(0, 1 - (t - 1) / .3) : 1, sc = 1 + .25 * Math.max(0, 1 - t * 5);
      g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(8,6,12,.6)'; g.fillRect(BX, BY + SQ * 3, SQ * 8, SQ * 2);
      g.translate(cx, BY + SQ * 4); g.scale(sc, sc); txt(g, '#' + (RL.list.length - RL.i), 0, -34, HF(30), '#ffffff', 'center'); txt(g, mo.ht, 0, 18, HF(46), mo.hc, 'center'); g.restore(); }
    // the side panel is covered while the reel plays, with the skip button on it
    const px = BX + SQ * 8 + 14; g.fillStyle = 'rgba(10,8,14,.82)'; g.fillRect(px, bar, 1280 - px, 720 - bar * 2); btns.push({ x: px, y: 0, w: 1280 - px, h: 720, fn: () => {} });
    const pcx = (px + 1280) / 2; txt(g, 'HIGHLIGHTS', pcx, 250, HF(34), '#ffd23f', 'center');
    RL.list.forEach((r, i) => { const y = 300 + i * 36, on = i === RL.i; txt(g, (RL.list.length - i) + '.  ' + r.ht, pcx, y, HF(on ? 20 : 17), on ? r.hc : i < RL.i ? '#6c6878' : '#a9a5b6', 'center'); });
    button(g, 'Skip ▸▸', pcx - 90, 440, 180, 52, () => endReel(RL), { col: PAN3, size: 18 });
  }
