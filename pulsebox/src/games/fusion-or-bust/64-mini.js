  /* ---------- mini-games between eras, the workshop, gadgets, the daily leaderboard ---------- */
  // A mini-game plays after each era's big decision, before the next era opens. Up to 3 stars; each star boosts the
  // new era's goal meters and your cash.
  const MINI = [
    { k: 'wires', n: 'WIRE THE SHOP SIGN', how: 'Click a wire on the left, then the same colour on the right.', time: 12, n2: 4 },
    { k: 'line', n: 'RUN THE PRODUCTION LINE', how: 'Click (or press Space) to stamp each good box under the stamp. Skip the broken red ones!', time: 14 },
    { k: 'pitch', n: 'PITCH THE INVESTOR', how: 'She says what she loves. Pick the matching words, fast!', time: 18 },
    { k: 'wires', n: 'PATCH THE SERVER ROOM', how: 'Click a cable on the left, then the same colour on the right.', time: 14, n2: 6 },
    { k: 'heat', n: 'COOL THE TEST REACTOR', how: 'Hold the mouse (or Space) to vent heat. Keep the needle in the green!', time: 12 },
  ];
  const WCOL = ['#ff5a4a', '#ffd23f', '#39d0ff', '#5fe07a', '#ff5fd2', '#ffffff'];
  const WORDS = { cash: ['Huge profits', 'Cash flow', 'Big margins'], team: ['Happy staff', 'Great people', 'Team spirit'], tech: ['Patents', 'Laser tech', 'Fast chips'], hype: ['Going viral', 'Superfans', 'Front page'], backers: ['Safe bet', 'Steady growth', 'Big partners'], planet: ['Clean power', 'Zero waste', 'Green energy'] };
  let MG = null;
  function startMini(i) {
    const D = MINI[i] || MINI[0];
    MG = { i, D, k: D.k, t: -2.2, left: D.time, score: 0, max: 1, bad: 0, done: 0, stars: 0, endT: 0, hold: false };
    if (D.k === 'wires') { const n = D.n2, L = [...Array(n).keys()], Rr = L.slice().sort(() => R() - .5); MG.L = L; MG.Rr = Rr; MG.con = {}; MG.sel = -1; MG.max = n; MG.zap = []; }
    if (D.k === 'line') { MG.boxes = []; MG.spawn = 0; MG.made = 0; MG.max = 0; MG.stamp = 0; }
    if (D.k === 'pitch') { MG.round = 0; MG.max = 6; newPitch(); }
    if (D.k === 'heat') { MG.h = 50; MG.v = 0; MG.in = 0; MG.tot = 0; MG.max = 1; }
  }
  function newPitch() { const ks = MK.slice().sort(() => R() - .5), want = ks[0], opts = ks.slice(0, 3).sort(() => R() - .5); MG.want = want; MG.opts = opts.map(k => ({ k, w: pick(WORDS[k]) })); MG.rt = 3.2; MG.fb = 0; }
  // the sim and the title demo skip straight past
  function miniSkip() { if (!MG) return; finishMini(2, true); }
  function finishMini(stars, quiet) {
    if (!MG || MG.done) return; MG.done = 1; MG.stars = stars; MG.endT = 0;
    const G = ERAS[run.era].goal, keys = Object.keys(G).length < 6 ? Object.keys(G) : MK;
    for (const k of keys) run.m[k] = cl(run.m[k] + stars * 3, 1, 92);
    run.m.cash = cl(run.m.cash + stars * 2, 1, 92); run.nw = Math.round(run.nw * (1 + stars * .05));
    if (quiet) { MG = null; mode = 'era'; modeT = 0; return; }
    if (stars) K.chime(523, [0, 4, 7, 12, 16].slice(0, stars + 2)); else K.sfx(150, .3, 'sawtooth', .05, -30);
    if (stars === 3) confetti(80);
  }
  function scoreStars() { const f = MG.max ? MG.score / MG.max : 0; return f >= .9 ? 3 : f >= .6 ? 2 : f >= .3 ? 1 : 0; }
  function miniUpdate(dt) {
    if (!MG) return;
    if (MG.done) { MG.endT += dt; if (MG.endT > 2.2) { MG = null; mode = 'era'; modeT = 0; } return; }
    MG.t += dt; if (MG.t < 0) return;
    MG.left -= dt;
    if (MG.k === 'line') {
      MG.spawn -= dt; if (MG.spawn <= 0 && MG.made < 12) { MG.made++; const bad = R() < .28; if (!bad) MG.max++; MG.boxes.push({ x: 180, bad, hit: 0 }); MG.spawn = .85 + R() * .35; }
      for (const b of MG.boxes) b.x += dt * (250 + MG.made * 6); MG.stamp = Math.max(0, MG.stamp - dt * 5);
      if (MG.made >= 12 && MG.boxes.every(b => b.x > 1110)) return finishMini(Math.max(0, scoreStars() - (MG.bad > 1 ? 1 : 0)));
    }
    if (MG.k === 'pitch') { if (MG.fb > 0) { MG.fb -= dt; if (MG.fb <= 0) { MG.round++; if (MG.round >= 6) return finishMini(scoreStars()); newPitch(); } } else { MG.rt -= dt; if (MG.rt <= 0) { MG.fb = .6; MG.res = 0; K.sfx(180, .15, 'square', .04); } } }
    if (MG.k === 'heat') { MG.v += (R() - .35) * dt * 60 + dt * (8 + MG.t * 2); if (MG.hold) MG.v -= dt * 95; MG.v = cl(MG.v, -40, 40); MG.h += MG.v * dt; if (MG.h > 100) { MG.h = 70; MG.v = -10; K.shake(6); K.sfx(110, .3, 'sawtooth', .06, -40); } MG.h = cl(MG.h, 0, 100); MG.tot += dt; if (MG.h >= 40 && MG.h <= 66) MG.in += dt; MG.score = MG.in / Math.max(1, MG.tot) ; }
    for (const z of MG.zap || []) z.t += dt;
    if (MG.left <= 0) { if (MG.k === 'wires') finishMini(MG.score === MG.max ? (MG.bad ? 2 : 3) : MG.score >= MG.max / 2 ? 1 : 0); else if (MG.k === 'heat') finishMini(MG.score >= .75 ? 3 : MG.score >= .5 ? 2 : MG.score >= .25 ? 1 : 0); else finishMini(scoreStars()); }
  }
  // wires: where each peg is
  const wy = (i, n) => 250 + i * (n > 4 ? 62 : 84), WLX = 420, WRX = 860;
  function miniDown(x, y) {
    if (!MG || MG.done || MG.t < 0) return;
    if (MG.k === 'wires') {
      const n = MG.max;
      for (let i = 0; i < n; i++) { const c = MG.L[i]; if (Math.abs(x - WLX) < 50 && Math.abs(y - wy(i, n)) < 26 && MG.con[c] == null) { MG.sel = c; K.sfx(660, .04, 'triangle', .05); return; } }
      if (MG.sel >= 0) for (let j = 0; j < n; j++) { if (Math.abs(x - WRX) < 50 && Math.abs(y - wy(j, n)) < 26) { const c = MG.Rr[j]; if (c === MG.sel) { MG.con[c] = j; MG.score++; MG.zap.push({ x: WRX, y: wy(j, n), t: 0, c: WCOL[c] }); K.chime(660 + MG.score * 60, [0, 7]); MG.sel = -1; if (MG.score === MG.max) finishMini(MG.bad ? 2 : MG.left > 4 ? 3 : 2); } else { MG.bad++; K.sfx(140, .2, 'square', .05); K.shake(4); MG.sel = -1; } return; } }
    }
    if (MG.k === 'line') stampNow();
    if (MG.k === 'pitch' && MG.fb <= 0) MG.opts.forEach((o, i) => { const bx = 260 + i * 260; if (x >= bx && x <= bx + 240 && y >= 470 && y <= 560) { const ok = o.k === MG.want; MG.res = ok ? 1 : -1; MG.fb = .7; if (ok) { MG.score++; K.chime(784, [0, 4, 7]); } else { K.sfx(160, .2, 'square', .05); } } });
    if (MG.k === 'heat') MG.hold = true;
  }
  function stampNow() { if (MG.stamp > .3) return; MG.stamp = 1; K.sfx(200, .08, 'square', .06); const b = MG.boxes.find(q => !q.hit && Math.abs(q.x - 640) < 52); if (!b) return; b.hit = 1; if (b.bad) { MG.bad++; K.sfx(120, .25, 'sawtooth', .05); K.shake(4); } else { MG.score++; K.sfx(880, .06, 'triangle', .05); } }
  function miniUp() { if (MG) MG.hold = false; }
  function miniKey(code, down) { if (!MG || MG.done) return; if (code === 'Space' || code === 'Enter') { if (MG.k === 'heat') MG.hold = down; else if (down && MG.k === 'line' && MG.t >= 0) stampNow(); } if (down && MG.k === 'pitch' && MG.fb <= 0 && MG.t >= 0) { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(code); if (i >= 0) miniDown(260 + i * 260 + 100, 510); } }
  function drawMini(g) {
    const v = K.view; g.fillStyle = 'rgba(6,4,12,.86)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    if (!MG) return;
    const D = MG.D;
    box(g, 140, 40, 1000, 640, { fill: P1, edge: LIME });
    tx(g, 'MINI-GAME', 640, 78, HF(12), DIM, 'center'); tx(g, D.n, 640, 116, HF(24), LIME, 'center', 2);
    // the clock
    if (MG.t >= 0 && !MG.done) { const f = cl(MG.left / D.time, 0, 1); g.fillStyle = '#0a0812'; g.fillRect(200, 148, 880, 12); g.fillStyle = f < .3 ? RED : LIME; g.fillRect(200, 148, Math.round(880 * f / 4) * 4, 12); }
    if (MG.t < 0) { txw(g, D.how, 260, 300, 760, BF(32), TXT, 40, 'center'); tx(g, String(Math.ceil(-MG.t)), 640, 470, HF(60), AMB, 'center', 2); tx(g, 'Stars here boost your next era.', 640, 560, BF(24), DIM, 'center'); return; }
    if (MG.k === 'wires') {
      const n = MG.max;
      for (let i = 0; i < n; i++) { const c = MG.L[i], y = wy(i, n); g.fillStyle = '#0a0812'; g.fillRect(250, y - 14, 170, 28); g.fillStyle = WCOL[c]; g.fillRect(250, y - 10, 160, 20); box(g, WLX - 10, y - 22, 44, 44, { fill: MG.sel === c ? '#ffffff' : shade(WCOL[c], -.3), edge: OUT, sh: false });
        const j = MG.Rr.indexOf(c), y2 = wy(j, n); if (MG.con[c] != null) { g.strokeStyle = WCOL[c]; g.lineWidth = 12; g.beginPath(); g.moveTo(WLX + 30, y); g.bezierCurveTo(640, y, 640, y2, WRX - 30, y2); g.stroke(); } }
      for (let j = 0; j < n; j++) { const c = MG.Rr[j], y = wy(j, n); g.fillStyle = '#0a0812'; g.fillRect(860, y - 14, 170, 28); g.fillStyle = WCOL[c]; g.fillRect(870, y - 10, 160, 20); box(g, WRX - 34, y - 22, 44, 44, { fill: MG.con[c] != null ? '#ffffff' : shade(WCOL[c], -.3), edge: OUT, sh: false }); }
      if (MG.sel >= 0) { const y = wy(MG.L.indexOf(MG.sel), n); g.strokeStyle = WCOL[MG.sel]; g.lineWidth = 8; g.setLineDash([12, 8]); g.beginPath(); g.moveTo(WLX + 30, y); g.lineTo(mx, my); g.stroke(); g.setLineDash([]); }
      for (const z of MG.zap) if (z.t < .5) { g.globalAlpha = 1 - z.t * 2; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, r = 10 + z.t * 90; g.fillStyle = z.c; g.fillRect(sn(z.x + Math.cos(a) * r), sn(z.y + Math.sin(a) * r), 8, 8); } g.globalAlpha = 1; }
      tx(g, MG.score + ' / ' + n + ' connected' + (MG.bad ? '   ✘ ' + MG.bad : ''), 640, 640, BF(24), TXT, 'center');
    }
    if (MG.k === 'line') {
      // the belt, the stamp, and the boxes riding along
      g.fillStyle = '#2a2436'; g.fillRect(180, 470, 920, 40); g.fillStyle = '#3a3248'; for (let x = 180 - ((T * 250) % 40); x < 1100; x += 40) g.fillRect(Math.max(180, Math.round(x / 4) * 4), 474, 16, 32);
      const sy = 300 + ease(MG.stamp) * 110; g.fillStyle = '#6a7080'; g.fillRect(628, 180, 24, sy - 180); box(g, 590, sy, 100, 40, { fill: '#9aa4b4', edge: OUT, sh: false });
      for (const b of MG.boxes) { if (b.x < 180 || b.x > 1100) continue; const x = Math.round(b.x / 4) * 4; box(g, x - 40, 400, 80, 70, { fill: b.bad ? '#8a3a2a' : '#c8a06a', edge: OUT, sh: false }); if (b.bad) { g.fillStyle = OUT; g.fillRect(x - 12, 412, 8, 36); g.fillRect(x - 4, 432, 20, 8); } if (b.hit && !b.bad) { tx(g, '✔', x, 436, HF(22), '#3a7a1a', 'center', 0); } if (b.hit && b.bad) tx(g, '✘', x, 436, HF(22), RED, 'center', 0); }
      g.fillStyle = 'rgba(198,255,61,.25)'; g.fillRect(588, 396, 104, 4);
      tx(g, 'Stamped ' + MG.score + (MG.bad ? '   ✘ ' + MG.bad + ' broken' : ''), 640, 600, BF(26), TXT, 'center');
      btns.push({ x: 140, y: 170, w: 1000, h: 500, fn: () => {} });
    }
    if (MG.k === 'pitch') {
      const W = METERS.find(q => q.k === MG.want);
      box(g, 320, 190, 640, 150, { fill: '#f6f1ff', edge: W.c });
      tx(g, '"I love…"', 640, 236, BF(30), INK, 'center', 0); icon(g, W.k, 560, 270, 5, W.c); tx(g, W.n.toUpperCase(), 620, 290, HF(22), shade(W.c, -.35), 'left', 0);
      if (MG.fb <= 0) { g.fillStyle = '#0a0812'; g.fillRect(320, 360, 640, 10); g.fillStyle = AMB; g.fillRect(320, 360, Math.round(640 * MG.rt / 3.2 / 4) * 4, 10); }
      MG.opts.forEach((o, i) => { const bx = 260 + i * 260, hv = mx >= bx && mx <= bx + 240 && my >= 470 && my <= 560 && MG.fb <= 0, col = MG.fb > 0 && o.k === MG.want ? LIME : P2; box(g, bx, 470 + (hv ? -4 : 0), 240, 90, { fill: col, edge: hv ? LIME : EDGE }); tx(g, o.w, bx + 120, 512 + (hv ? -4 : 0), BF(28), col === LIME ? INK : TXT, 'center', 0); tx(g, String(i + 1), bx + 18, 488, HF(10), MUT, 'left', 0); });
      if (MG.fb > 0) tx(g, MG.res > 0 ? 'She loves it!' : MG.res < 0 ? 'Hmm. No.' : 'Too slow!', 640, 610, HF(18), MG.res > 0 ? LIME : RED, 'center');
      tx(g, 'Round ' + Math.min(6, MG.round + 1) + ' / 6   ·   ' + MG.score + ' right', 640, 650, BF(22), DIM, 'center');
      btns.push({ x: 140, y: 170, w: 1000, h: 500, fn: () => {} });
    }
    if (MG.k === 'heat') {
      // a tall gauge: green band in the middle, the needle is the heat
      const gx = 600, gy = 190, gh = 400;
      box(g, gx - 10, gy - 10, 100, gh + 20, { fill: '#0a0812', edge: EDGE });
      for (let i = 0; i < 40; i++) { const h = 100 - (i + .5) * 2.5, c = h > 66 ? '#5a1a1a' : h >= 40 ? '#2a5a1a' : '#1a2a4a'; g.fillStyle = c; g.fillRect(gx, gy + i * 10, 80, 8); }
      const ny = gy + gh * (1 - MG.h / 100), inz = MG.h >= 40 && MG.h <= 66; g.fillStyle = inz ? LIME : MG.h > 66 ? RED : '#39d0ff'; g.fillRect(gx - 24, sn(ny) - 6, 128, 12);
      tx(g, 'HOT', gx + 130, gy + 20, HF(14), RED); tx(g, 'JUST RIGHT', gx + 130, gy + gh * .48, HF(14), LIME); tx(g, 'COLD', gx + 130, gy + gh - 20, HF(14), '#39d0ff');
      tx(g, MG.hold ? 'VENTING…' : 'Hold to vent', 360, 380, HF(16), MG.hold ? '#39d0ff' : DIM, 'center');
      if (MG.hold) for (let k = 0; k < 3; k++) fxAdd({ k: 'soft', x: 160 + R() * 10, y: 120, vx: -20 - R() * 20, vy: -20, life: 1, s: 10, c: '#e8ecf4' });
      tx(g, 'In the green: ' + Math.round(MG.score * 100) + '%', 640, 640, BF(24), TXT, 'center');
      btns.push({ x: 140, y: 170, w: 1000, h: 500, fn: () => {} });
    }
    if (MG.done) { g.fillStyle = 'rgba(6,4,12,.7)'; g.fillRect(140, 180, 1000, 480); tx(g, MG.stars === 3 ? 'PERFECT!' : MG.stars ? 'NICE WORK!' : 'OOPS…', 640, 330, HF(34), MG.stars ? LIME : RED, 'center', 2);
      for (let i = 0; i < 3; i++) { const on = i < MG.stars && MG.endT > .2 + i * .25, s = on ? 1 + Math.max(0, .4 - (MG.endT - .2 - i * .25)) : 1; g.save(); g.translate(520 + i * 120, 430); g.scale(s, s); tx(g, '★', 0, 0, HF(60), on ? '#ffd23f' : '#3a3058', 'center', 1); g.restore(); }
      tx(g, MG.stars ? 'Bonus: +' + MG.stars * 3 + ' to this era\'s goal, more cash' : 'No bonus this time', 640, 520, BF(24), DIM, 'center'); }
  }

  /* ---------- gadgets and the workshop ---------- */
  function canMake(k) { const N = GADS[k].need; return Object.keys(N).every(p2 => (run.parts[p2] || 0) >= N[p2]); }
  function makeGad(k) { if (!canMake(k)) return; const N = GADS[k].need; for (const p2 in N) run.parts[p2] -= N[p2]; run.gad[k] = (run.gad[k] || 0) + 1; K.chime(660, [0, 4, 7, 12]); pop(640, 300, 'Built: ' + GADS[k].n + '!', LIME, 18); persist(); }
  // using a gadget during a question
  function useGad(k) {
    if (!run.gad[k] || !cur || cur.ph !== 'ask' || mode !== 'play') return;
    if (k === 'skip' && (cur.c.boss || cur.c.res)) { pop(330, 420, 'Not on this one!', RED, 14); return; }
    run.gad[k]--; K.sfx(880, .1, 'triangle', .06, 200); K.flash(GADS[k].c, .25);
    const nudge = (m, d) => { run.m[m] = cl(run.m[m] + d, 1, 99); pop(meterX(MK.indexOf(m)) + 120, meterY(MK.indexOf(m)) + 62, (d > 0 ? '+' : '') + Math.round(d), d > 0 ? LIME : RED, 16); bump[m] = 1; };
    if (k === 'skip') { cur.ph = 'out'; cur.t = 0; pop(330, 420, 'Shoo!', '#ffd23f', 18); }
    if (k === 'shield') { run.shield = 1; pop(330, 420, 'Shield up!', '#7ad8ff', 18); }
    if (k === 'peek') { run.peek = 5; pop(330, 420, 'You can see the future!', '#c78bff', 14); }
    if (k === 'pizza') nudge('team', 12);
    if (k === 'coins') nudge('cash', 12);
    if (k === 'calm') for (const m of MK) nudge(m, cl(50 - run.m[m], -12, 12));
    persist();
  }
  function drawShop(g) {
    const v = K.view; g.fillStyle = 'rgba(6,4,12,.86)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    box(g, 120, 40, 1040, 640, { fill: '#221a2e', edge: AMB });
    tx(g, '🔧 WORKSHOP', 160, 86, HF(22), AMB); btn(g, 'CLOSE', 1000, 60, 140, 52, () => { mode = 'play'; }, { size: 12, col: AMB, id: 'wclose' });
    tx(g, 'Your parts:', 160, 142, BF(24), DIM);
    PKEYS.forEach((k, i) => { const x = 320 + i * 150; partIcon(g, k, x, 122, 10); tx(g, PARTS[k].n + ' ×' + (run.parts[k] || 0), x + 48, 142, BF(22), (run.parts[k] || 0) ? TXT : MUT); });
    tx(g, 'Parts turn up after some answers, and always after a crisis.', 160, 186, BF(20), MUT);
    GKEYS.forEach((k, i) => { const G = GADS[k], x = 160 + (i % 2) * 500, y = 220 + Math.floor(i / 2) * 146, ok = canMake(k);
      box(g, x, y, 480, 130, { fill: P1, edge: ok ? G.c : EDGE, sh: false });
      gadIcon(g, k, x + 22, y + 22, 7); tx(g, G.n, x + 96, y + 34, HF(14), G.c); txw(g, G.d, x + 96, y + 64, 360, BF(20), TXT, 24, 'left', 1, 2);
      let rx = x + 20; for (const p2 in G.need) for (let q = 0; q < G.need[p2]; q++) { partIcon(g, p2, rx, y + 94, 6); rx += 34; }
      if (run.gad[k]) tx(g, 'have ' + run.gad[k], x + 300, y + 108, BF(20), LIME);
      btn(g, 'BUILD', x + 370, y + 84, 96, 36, () => makeGad(k), { size: 11, off: !ok, id: 'mk' + k }); });
  }
  // little pixel icons for parts and gadgets (s = pixel size)
  const PIC = {
    gear: ['..#.#...', '.######.', '.##..##.', '###..###', '.##..##.', '.######.', '..#.#...', '........'],
    coil: ['.######.', '#......#', '.######.', '#......#', '.######.', '#......#', '.######.', '........'],
    chip: ['.#.#.#..', '#######.', '##...##.', '##.#.##.', '##...##.', '#######.', '.#.#.#..', '........'],
    lens: ['..###...', '.#...#..', '#.#...#.', '#.....#.', '#.....#.', '.#...#..', '..###...', '........'],
    magnet: ['##...##.', '##...##.', '##...##.', '##...##.', '.#####..', '..###...', '........', '........'],
  };
  const GIC = {
    skip: ['...#....', '..###...', '.#####..', '.#####..', '.#####..', '#######.', '...#....', '........'],
    shield: ['.######.', '#......#', '#......#', '#......#', '.#....#.', '..#..#..', '...##...', '........'],
    peek: ['..####..', '.#....#.', '#..##..#', '#..##..#', '.#....#.', '..####..', '.######.', '........'],
    pizza: ['########', '.#.##.#.', '.######.', '..#..#..', '..####..', '...##...', '...##...', '........'],
    coins: ['..####..', '.#....#.', '#..##..#', '#.#....#', '#..##..#', '.#....#.', '..####..', '........'],
    calm: ['...#....', '...#....', '#######.', '#..#..#.', '.#.#.#..', '...#....', '.#####..', '........'],
  };
  function pix(g, rows, x, y, s, c) { g.fillStyle = OUT; for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) if (rows[r][q] === '#') g.fillRect(x + q * s + 2, y + r * s + 2, s, s); g.fillStyle = c; for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) if (rows[r][q] === '#') g.fillRect(x + q * s, y + r * s, s, s); }
  const partIcon = (g, k, x, y, s) => pix(g, PIC[k], x, y, Math.round(s / 2), PARTS[k].c);
  const gadIcon = (g, k, x, y, s) => pix(g, GIC[k], x, y, s, GADS[k].c);

  /* ---------- the daily leaderboard (the site's own boards: one per day) ---------- */
  const LBU = /^https?:/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? '/api/lb' : 'https://box.pulseform.org/api/lb';
  let DLB = null;
  const lbKey = d => 'd' + d.replace(/-/g, '');
  const myName = () => { try { return localStorage.getItem('pbx-mp-name') || 'Founder'; } catch (e) { return 'Founder'; } };
  function dailyPost(d, sc) { if (K.bot) return; DLB = { busy: 1, top: [] }; try { fetch(LBU, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ g: 'fusion-or-bust', k: lbKey(d), n: myName(), t: sc }) }).then(r => r.json()).then(j => { DLB = { top: j.top || [], rank: j.rank, best: j.best }; }).catch(() => { DLB = { off: 1, top: [] }; }); } catch (e) { DLB = { off: 1, top: [] }; } }
  function dailyGet(d) { if (K.bot) return; DLB = { busy: 1, top: [] }; try { fetch(LBU + '?g=fusion-or-bust&k=' + lbKey(d)).then(r => r.json()).then(j => { DLB = { top: j.top || [], rank: j.me && j.me.rank, best: j.me && j.me.t }; }).catch(() => { DLB = { off: 1, top: [] }; }); } catch (e) { DLB = { off: 1, top: [] }; } }
  const scoreTxt = t => ERAS[Math.min(5, Math.floor(t / 1e8))].n + ' · ' + money((t % 1e8) * 1000);
  function drawLB(g, x, y, w) {
    tx(g, 'TODAY\'S TOP FOUNDERS', x + w / 2, y, HF(12), '#ffd23f', 'center');
    if (!DLB || DLB.busy) { tx(g, 'Loading…', x + w / 2, y + 40, BF(22), MUT, 'center'); return; }
    if (DLB.off) { tx(g, 'The leaderboard is offline right now.', x + w / 2, y + 40, BF(22), MUT, 'center'); return; }
    DLB.top.slice(0, 5).forEach((r, i) => { tx(g, (i + 1) + '. ' + String(r.n).slice(0, 14), x, y + 36 + i * 28, BF(22), i ? TXT : '#ffd23f'); tx(g, scoreTxt(r.t), x + w, y + 36 + i * 28, BF(20), DIM, 'right'); });
    if (DLB.rank) tx(g, 'You are #' + DLB.rank + ' today', x + w / 2, y + 36 + 5 * 28 + 6, HF(11), LIME, 'center');
  }
