  /* ---------- the kit hooks ---------- */
  GAME.reset = () => {
    loadSave(); T = 0; pops.length = 0; run = null; cur = null;
    if (SV.run) { run = SV.run; mode = 'play'; cur = null; goldOn = !run.daily && has('gold'); }
    else { newRun(); mode = SV.seen ? 'play' : 'intro'; introI = 0; }
    modeT = 0;
  };
  GAME.update = dt => {
    T += dt; modeT += dt;
    fxStep(dt); stepOrbs(dt);
    if (!run) return;
    if (mode === 'mini') { miniUpdate(dt); return; }
    dimming(dt, run.era);
    for (const k of MK) dispM[k] = lp(dispM[k], run.m[k], Math.min(1, dt * 4));
    // endings: fireworks for the good ones, rain for the bad
    if (mode === 'end' && endInfo) { if (endInfo.E.bad) { if (R() < .9) fxAdd({ k: 'rain', x: pox + R() * pw, y: poy, vx: -6, vy: 120, life: 1.6, c: 'rgba(150,170,220,.5)' }); } else if (R() < dt * 2.5) burstAt(pox + 30 + R() * (pw - 60), 20 + R() * 60, endInfo.E.best ? ['#ffd23f', '#ffffff', '#c6ff3d'] : ['#c6ff3d', '#39d0ff', '#ff5fd2', '#ffd23f'], 40, 70); }
    if (mode === 'play') {
      if (!cur) deal();
      if (!cur) return;
      cur.t += dt;
      if (cur.ph === 'in' && cur.t > .6) { cur.ph = 'ask'; cur.t = 0; if (cur.c.crisis) { K.shake(5); K.sfx(140, .3, 'sawtooth', .05, -30); } if (cur.c.boss) K.chime(392, [0, 7, 12]); }
      if (cur.ph === 'note' && cur.page && !cur.paged) { cur.paged = 1; confetti(70); }
      // a crisis clock runs once the words are all out
      if (cur.ph === 'ask' && cur.clock && cur.typed >= (cur.c.text || '').length) { const was = Math.ceil(cur.clock); cur.clock -= dt; if (Math.ceil(cur.clock) !== was && cur.clock > 0) K.sfx(cur.clock < 3 ? 1200 : 900, .04, 'square', .05); if (cur.clock <= 0) { cur.clock = 0; choose('late'); sendOrbs(PX + PW / 2, PY + 450); K.shake(8); } }
      if (cur.ph === 'ask') { const before = Math.floor(cur.typed); cur.typed += dt * 75; if (Math.floor(cur.typed) !== before && Math.floor(cur.typed) % 3 === 0 && cur.typed < (cur.c.text || '').length) K.sfx(600 + (Math.floor(cur.typed) % 5) * 40, .02, 'square', .015); }
      if (cur.ph === 'out' && cur.t > .5) { cur = null; deal(); }
    }
  };
  GAME.draw = g => {
    btns = []; const keepHover = hoverB; hoverB = null;
    if (!run) { loadSave(); run = SV.run || null; if (!run) { stage(); room(0, T, {}); stageOut(g); return; } }
    drawScene(g);
    if (mode === 'play') { drawTop(g); drawCard(g); drawBottom(g); drawSide(g); }
    else if (mode === 'shop') { drawTop(g); drawShop(g); }
    else if (mode === 'mini') drawMini(g);
    else if (mode === 'era') drawEra(g);
    else if (mode === 'end') drawEnd(g);
    else if (mode === 'book') drawBook(g);
    else if (mode === 'intro') drawIntro(g);
    drawPops(g, 1 / 60);
    // phones held upright: the game is made for sideways
    const v = K.view; if (v.y1 - v.y0 > (v.x1 - v.x0) * 1.15) { box(g, 240, v.y1 - 120, 800, 80, { fill: P2 }); tx(g, '↻ Turn your phone sideways to play', 640, v.y1 - 80, BF(30), TXT, 'center'); }
    if (hoverB === null && keepHover) hoverB = null;
  };
  GAME.down = (x, y) => { mx = x; my = y; if (mode === 'mini') { miniDown(x, y); return; } clickAt(x, y); };
  GAME.up = () => miniUp();
  GAME.move = (x, y) => { mx = x; my = y; };
  GAME.key = (code, down) => {
    if (mode === 'mini') { miniKey(code, down); return; }
    if (!down) return;
    if (mode === 'shop') { if (code === 'Escape' || code === 'KeyW') mode = 'play'; return; }
    if (mode === 'play' && cur) {
      if (cur.ph === 'ask') { if (cur.typed < (cur.c.res && cur.out ? (cur.out.text || '') : cur.c.text).length) { cur.typed = 999; return; } if (cur.c.res) { if (['Space', 'Enter', 'Digit1', 'ArrowLeft'].includes(code)) { choose('res'); sendOrbs(PX + PW / 2, PY + 480); } return; } if (['Digit1', 'ArrowUp', 'KeyA'].includes(code)) { choose('yes'); sendOrbs(PX + PW / 2, PY + 414); } if (['Digit2', 'ArrowDown', 'KeyD'].includes(code)) { choose('no'); sendOrbs(PX + PW / 2, PY + 518); } if (code === 'Digit3' && cur.fav) { choose('fav'); sendOrbs(PX + PW / 2, PY + 540); } }
      else if (cur.ph === 'note' && ['Space', 'Enter'].includes(code)) afterNote();
    } else if (mode === 'era' && modeT > 2.2 && ['Space', 'Enter'].includes(code)) { mode = 'play'; cur = null; }
    else if (mode === 'intro' && ['Space', 'Enter'].includes(code)) clickAt(640, 360);
  };
  GAME.esc = () => { if (mode === 'shop') { mode = 'play'; return true; } if (mode === 'book') { mode = prevMode === 'book' ? 'play' : prevMode; return true; } return false; };
  // the attract mode on the title screen: a quick player who picks at random
  GAME.bot = dt => {
    if (!run || mode === 'end') { newRun(); mode = 'play'; }
    if (mode === 'mini') miniSkip();
    if (mode === 'era' || mode === 'intro' || mode === 'shop') { mode = 'play'; cur = null; }
    if (cur && cur.ph === 'ask') { cur.typed = 999; if ((cur.bt = (cur.bt || 0) + dt) > 1.4) choose(cur.c.res ? 'res' : coin()); }
    else if (cur && cur.ph === 'note' && (cur.nt = (cur.nt || 0) + dt) > 1) afterNote();
  };
  GAME.pose = () => { loadSave(); newRun(); mode = 'play'; run.m = { cash: 62, team: 48, tech: 71, hype: 38, backers: 55, planet: 44 }; run.era = 0; deal(); if (cur) { cur.ph = 'ask'; cur.typed = 999; } };
  // the store cover (600 x 600): the Lantern glowing on Observatory Hill, the cast lined up in front, the name on top
  function coverArt() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 600; const g = cv.getContext('2d');
    if (!pc) pc = document.createElement('canvas'); pc.width = pc.height = 150; p = pc.getContext('2d'); p.imageSmoothingEnabled = false;
    pox = 13; poy = 0; pw = 150; ph = 150; p.setTransform(1, 0, 0, 1, -pox, -poy);
    room(5, 2.3, { power: .4 });
    const cast = [['crane', 140, 168], ['bram', 36, 170], ['sol', 62, 176], ['pem', 116, 176], ['nell', 90, 180], ['dot', 40, 196]];
    cast.forEach(([id, x, fy], i) => person(x, fy, CHARS[id].look, 1.7 + i, {}));
    g.imageSmoothingEnabled = false; g.drawImage(pc, 0, 0, 600, 600);
    const vg = g.createLinearGradient(0, 0, 0, 260); vg.addColorStop(0, 'rgba(7,9,20,.95)'); vg.addColorStop(1, 'rgba(7,9,20,0)'); g.fillStyle = vg; g.fillRect(0, 0, 600, 260);
    tx(g, 'FUSION', 300, 70, HF(56), LIME, 'center', 2); tx(g, 'OR BUST', 300, 140, HF(46), '#ffb43a', 'center', 2);
    tx(g, 'FROM A GARAGE TO A STAR', 300, 196, HF(15), TXT, 'center', 1);
    return cv;
  }
  GAME.test = {
    cover: () => coverArt().toDataURL('image/png'),
    lastCheck: () => lastCheck,
    get run() { return run; }, get cur() { return cur; }, get mode() { return mode; }, get SV() { return SV; }, CARDS, CARD, ERAS, choose, deal, afterNote, newRun, retryEra, eraUp,
    setMode: m => { mode = m; modeT = 9; }, startMini, get MG() { return MG; }, miniDown, finishMini, useGad, makeGad, startDaily, backToMain, endRun, dailyScore, get DLB() { return DLB; }, addPart, sim: (n = 50, pol = 'smart', from) => { const hp = typeof pol === 'number' ? pol : null, P = hp !== null ? (c => (R() < hp ? smart(c) : coin(c))) : pol === 'smart' ? smart : coin; const out = []; for (let i = 0; i < n; i++) out.push(simRun(P, from)); return out; },
  };
})();
