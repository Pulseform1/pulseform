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
  // the store cover (600 x 600): night over Brightwater. Grandma's Lantern, a star in a glass jar, blazes over the city
  // between the little garage where it starts and the Tower where it ends; the team stands in its light; the name on top.
  function coverArt() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 600; const g = cv.getContext('2d');
    if (!pc) pc = document.createElement('canvas'); pc.width = pc.height = 300; p = pc.getContext('2d'); p.imageSmoothingEnabled = false;
    pox = 0; poy = 0; pw = 300; ph = 300; p.setTransform(1, 0, 0, 1, 0, 0);
    const rr = rng(77), CX = 150, CY = 168;
    // the sky: deep night at the top, a warm purple glow low down where the city is
    for (let y = 0; y < 300; y += 2) { const k = y / 300, c = k < .55 ? mixC('#070a1c', '#241544', k / .55) : mixC('#241544', '#5a1f4a', (k - .55) / .45); PR(0, y, 300, 2, c); }
    for (let i = 0; i < 140; i++) { const x = rr() * 300, y = rr() * 190, b = rr(); PR(x, y, 1, 1, b > .9 ? '#ffffff' : b > .6 ? '#b8c0ff' : '#5a6090'); if (b > .97) { PR(x - 1, y, 3, 1, '#ffffff'); PR(x, y - 1, 1, 3, '#ffffff'); } }
    // the Lantern's light fills the sky: soft glow, then rays
    LIT(CX, CY, 170, '#c6ff3d', .45); LIT(CX, CY, 90, '#7affc8', .5);
    for (let k = 0; k < 14; k++) { const a = -Math.PI / 2 + (k - 6.5) * .21; BEAM(CX, CY, a, 200, 9 + (k % 3) * 4, k % 2 ? '#c6ff3d' : '#5ff0c0', .16); }
    // the city: two rows of towers with lit windows
    const city = (base, col, win, dens) => { let x = -4; while (x < 304) { const w = 12 + Math.floor(rr() * 18), h = 20 + Math.floor(rr() * dens); if (Math.abs(x + w / 2 - CX) < 36) { x += w + 2; continue; } PR(x, base - h, w, h + 40, col); for (let wy = base - h + 4; wy < base - 2; wy += 6) for (let wx = x + 3; wx < x + w - 2; wx += 5) if (rr() < .4) PR(wx, wy, 2, 3, win); x += w + 1; } };
    city(232, '#2a1a40', '#6a4a8a', 60); city(250, '#160d26', '#ffd88a', 40);
    // the Tower on the right, the garage on the left
    PR(238, 100, 34, 160, '#120a20'); PR(244, 86, 22, 16, '#120a20'); PR(254, 64, 2, 24, '#3a3058'); PR(253, 62, 4, 3, '#ff5a4a');
    for (let wy = 106; wy < 250; wy += 7) for (let wx = 242; wx < 268; wx += 6) PR(wx, wy, 3, 4, rr() < .6 ? '#ffe680' : '#2a2040');
    PR(14, 222, 64, 40, '#3d2c25'); PO([[10, 224], [46, 204], [82, 224]], '#2a1d18'); PR(28, 232, 36, 30, '#ffd88a'); PD(28, 232, 36, 30, '#ff9a3a', 6); for (let k = 0; k < 4; k++) PR(28, 232 + k * 4, 36, 1, '#c8a060');
    LIT(46, 250, 40, '#ffb43a', .35);
    // the street
    PR(0, 258, 300, 42, '#0d0a16'); PR(0, 258, 300, 2, '#3a3058'); for (let x = 6; x < 300; x += 26) PR(x, 276, 12, 2, '#2c2445');
    // the Lantern: a tall glass jar, copper rings, a sun inside
    const JW = 44, JT = CY - 52, JB = CY + 52;
    PR(CX - JW / 2 - 6, JB, JW + 12, 10, '#6a4020'); PR(CX - JW / 2 - 6, JB, JW + 12, 2, '#c87a3a'); PR(CX - JW / 2 - 10, JB + 10, JW + 20, 6, '#3a2414');
    PR(CX - JW / 2 - 4, JT - 10, JW + 8, 10, '#6a4020'); PR(CX - JW / 2 - 4, JT - 10, JW + 8, 2, '#c87a3a'); PR(CX - 6, JT - 18, 12, 8, '#4a2c16'); PR(CX - 2, JT - 26, 4, 8, '#c87a3a');
    p.globalAlpha = .28; PR(CX - JW / 2, JT, JW, JB - JT, '#9ae8ff'); p.globalAlpha = 1;
    LIT(CX, CY, 40, '#c6ff3d', .7); LIT(CX, CY, 20, '#ffffff', .6);
    for (let k = 0; k < 3; k++) { const ry = 8 + k * 7, rx = 18 + k * 2; for (let a = 0; a < TAU; a += .05) { const x = CX + Math.cos(a) * rx, y = CY + Math.sin(a + k) * ry * Math.cos(k * .9); PR(x, y, 1, 1, k === 1 ? '#5ff0ff' : '#c6ff3d'); } }
    PE(CX, CY, 13, 13, '#8aff5a'); PE(CX, CY, 10, 10, '#d8ff8a'); PE(CX, CY, 6, 6, '#ffffff'); PR(CX - 7, CY - 8, 3, 2, '#ffffff');
    PR(CX - JW / 2, JT, 2, JB - JT, '#c8f4ff'); PR(CX + JW / 2 - 2, JT, 2, JB - JT, '#7ab8d0'); PR(CX - JW / 2 + 5, JT + 6, 3, 60, 'rgba(255,255,255,.55)');
    for (const yy of [JT + 18, JB - 22]) { PR(CX - JW / 2 - 3, yy, JW + 6, 5, '#b8642a'); PR(CX - JW / 2 - 3, yy, JW + 6, 1, '#ffb070'); }
    // sparks drifting up out of the light
    for (let i = 0; i < 60; i++) { const a = rr() * TAU, d = 30 + rr() * 110, x = CX + Math.cos(a) * d, y = CY + Math.sin(a) * d * .8 - rr() * 20; PR(x, y, 1, 1, rr() < .5 ? '#c6ff3d' : '#ffe680'); }
    // the team in the Lantern's light (rim-lit from behind)
    LIT(CX, 270, 120, '#c6ff3d', .22, 30);
    const cast = [['bram', 86, 288, 0], ['sol', 214, 290, 1], ['you', 150, 294, 2], ['dot', 112, 296, 3], ['pem', 188, 296, 4]];
    for (const [id, x, fy, i] of cast) person(x, fy, CHARS[id].look, 1.7 + i, {});
    // Crane watches from the Tower window
    PR(246, 130, 14, 18, '#ffe680'); PR(250, 134, 6, 6, '#141018'); PR(249, 140, 8, 8, '#14141c'); PR(251, 135, 1, 1, '#ff5a4a'); PR(254, 135, 1, 1, '#ff5a4a');
    g.imageSmoothingEnabled = false; g.drawImage(pc, 0, 0, 600, 600);
    // the name: chunky letters with a dark outline and a glow
    const vg = g.createLinearGradient(0, 0, 0, 230); vg.addColorStop(0, 'rgba(5,6,16,.85)'); vg.addColorStop(1, 'rgba(5,6,16,0)'); g.fillStyle = vg; g.fillRect(0, 0, 600, 230);
    const title = (s2, y, size, col) => { g.font = HF(size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#0d0a16'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(s2, 300, y + 12); g.fillStyle = '#0d0a16'; for (const [dx, dy] of [[-5, 0], [5, 0], [0, -5], [0, 6], [-4, -4], [4, -4], [-4, 5], [4, 5]]) g.fillText(s2, 300 + dx, y + dy); g.shadowColor = col; g.shadowBlur = 28; g.fillStyle = col; g.fillText(s2, 300, y); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.35)'; g.save(); g.beginPath(); g.rect(0, y - size / 2, 600, size * .3); g.clip(); g.fillText(s2, 300, y); g.restore(); };
    title('FUSION', 70, 64, '#c6ff3d'); title('OR BUST', 142, 50, '#ffb43a');
    return cv;
  }
  const mixC = (a, b, k) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = sh2 => Math.round(((A >> sh2) & 255) + ((((B >> sh2) & 255) - ((A >> sh2) & 255)) * cl(k, 0, 1))); return 'rgb(' + f(16) + ',' + f(8) + ',' + f(0) + ')'; };
  GAME.test = {
    cover: () => coverArt().toDataURL('image/png'),
    lastCheck: () => lastCheck,
    get run() { return run; }, get cur() { return cur; }, get mode() { return mode; }, get SV() { return SV; }, CARDS, CARD, ERAS, choose, deal, afterNote, newRun, retryEra, eraUp,
    setMode: m => { mode = m; modeT = 9; }, startMini, get MG() { return MG; }, miniDown, finishMini, useGad, makeGad, startDaily, backToMain, endRun, dailyScore, get DLB() { return DLB; }, addPart, sim: (n = 50, pol = 'smart', from) => { const hp = typeof pol === 'number' ? pol : null, P = hp !== null ? (c => (R() < hp ? smart(c) : coin(c))) : pol === 'smart' ? smart : coin; const out = []; for (let i = 0; i < n; i++) out.push(simRun(P, from)); return out; },
  };
})();
