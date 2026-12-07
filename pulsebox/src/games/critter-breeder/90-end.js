  /* ===== the frame ===== */
  TC = tierChances();
  GAME.draw = g => {
    btns = []; g.imageSmoothingEnabled = false;
    if (mode === 'town') drawTown(g); else if (mode === 'hatch') drawHatch(g); else if (mode === 'multi') drawMulti(g); else if (mode === 'reveal') drawReveal(g); else if (mode === 'nest') drawNest(g); else if (mode === 'breed') drawBreed(g);
    else if (mode === 'appraise') drawAppraise(g); else if (mode === 'tower') drawTower(g); else if (mode === 'battle') drawBattle(g); else if (mode === 'market') drawMarket(g); else if (mode === 'dex') drawDex(g);
    drawPicker(g); drawMsgs(g);
  };
  // the store cover (600x600): the name on top, a Primordial bursting from its egg, its odds
  function coverArt(cv) {
    const g = cv.getContext('2d'), k = cv.width / 600; g.save(); g.scale(k, k); g.imageSmoothingEnabled = false;
    const T = TIERS[8], bg = g.createRadialGradient(300, 340, 10, 300, 340, 460); bg.addColorStop(0, '#5a1a6a'); bg.addColorStop(.45, '#1e0a2e'); bg.addColorStop(1, '#06030c'); g.fillStyle = bg; g.fillRect(0, 0, 600, 600);
    stars(g, 60, 12, 600, ['#ffffff', '#7affea', '#ffd23f', '#ff7ae0']);
    T.grad.forEach((col, i) => rays(g, 300, 350, col, 8, 560, .2 + i * .78, .16)); rays(g, 300, 350, '#ffffff', 12, 380, .05, .12);
    const hg = g.createRadialGradient(300, 330, 5, 300, 330, 190); hg.addColorStop(0, 'rgba(255,240,210,.75)'); hg.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = hg; g.fillRect(100, 130, 400, 400);
    const L = gen(61, { body: 'beast', eyes: 'burn', mouth: 'fangs', horn: 'bull', tail: 'spike', back: 'spines', pat: 'stripes', el: 0, pal: 0, mut: 0 }), Rr = gen(62, { body: 'cobra', eyes: 'slit', mouth: 'fangs', horn: 'crystal', tail: 'stinger', back: 'bat', pat: 'scales', el: 5, pal: 17, mut: 0 });
    drawCritter(g, L, 98, 516, 3, { anim: false }); drawCritter(g, Rr, 504, 516, 3, { flip: true, anim: false });
    const hero = findTier(8, { body: 'drake', mut: 5, back: 'bat', horn: 'crown' }, 900);
    drawCritter(g, hero, 300, 486, 5.4, { auraA: .55, anim: false });
    const shell = crunchSmall(64, 26, x => { fp(x, [[2, 4], [10, 0], [16, 7], [24, 1], [32, 8], [40, 1], [48, 7], [56, 0], [62, 4], [58, 18], [48, 25], [16, 25], [6, 18]], '#fff2dc'); fp(x, [[6, 16], [58, 16], [48, 25], [16, 25]], '#e8d8c0'); ell(x, 20, 14, 4, 3, '#ff9ac8'); ell(x, 44, 12, 3, 2.4, '#7affea'); });
    g.drawImage(shell, 300 - 112, 470, 224, 91);
    const R2 = mulberry(17); for (let i = 0; i < 7; i++) { const a = -Math.PI * (.15 + R2() * .7), d = 170 + R2() * 60; g.save(); g.translate(300 + Math.cos(a) * d, 360 + Math.sin(a) * d * .7); g.rotate(R2() * 3); fp(g, [[-14, 9], [-4, -12], [3, -3], [9, -13], [15, 9]], INK); fp(g, [[-10, 6], [-4, -6], [3, 2], [9, -7], [11, 6]], '#fff2dc'); g.restore(); }
    for (let i = 0; i < 22; i++) spark(g, 40 + R2() * 520, 150 + R2() * 400, R2() < .3 ? 6 : 3, T.grad[i % 6]);
    tx(g, 'CRITTER', 300, 52, HF(54), '#ffd23f', 'center', 7); tx(g, 'BREEDER', 300, 118, HF(54), tierFill(g, T, 90, 420), 'center', 7);
    g.save(); g.translate(300, 186); g.rotate(-.04); box(g, -172, -26, 344, 52, { edge: '#ff3a3a', fill: '#0a0410' }); tx(g, 'PRIMORDIAL!', 0, 2, HF(26), tierFill(g, T, -150, 300), 'center', 4); g.restore();
    g.save(); g.translate(300, 568); box(g, -200, -20, 400, 40, { edge: '#ffffff', fill: '#0a0410' }); tx(g, '1 IN ' + fmtOdds(hero.odds), 0, 2, HF(18), '#ffffff', 'center', 3); g.restore();
    g.restore();
  }
  GAME.test = {
    twistOf, takePerk, openChest, chestFor, coverArt, S: () => S, B: () => B, mode: () => mode, go, pull, hatch, startBattle, special, breed, openAppraise, addCrit, crit, rec, gen, TIERS, LUCKP,
    st: () => ({ mode, coins: S.coins, shards: S.shards, n: S.crits.length, team: S.team.slice(), floor: S.floor, best: S.best, pity: S.pity, rev: REV && { id: REV.id, shown: REV.shown, t: +REV.t.toFixed(2) }, hs: { spin: HS.spin, res: HS.res, msg: HS.msg }, battle: B && { over: B.over && B.over.win, t: +B.t.toFixed(1), team: B.team.map(u => u.hp), foes: B.foes.map(u => u.hp) } }),
    setBreed: (a, b) => { BR.a = a; BR.b = b; }, setBet: i => { bet = i; }, BR: () => BR, HS: () => HS, MS: () => MS, revealDone, quiet: () => { msgs = []; },
    // fight a floor at full speed without drawing: returns true for a win
    simFight: (f, daily) => { startBattle(f, daily); if (!B) return null; B.auto = true; for (let i = 0; i < 20000 && !B.over; i++) tickBattle(1 / 30); return B.over ? B.over.win : null; },
    setTeam: ids => { S.team = ids; }, nextEgg: (seed, lk, f) => { PICKNEXT = [seed, lk, f]; }, findTier, forceReveal: (id, from) => { REVQ.push({ id, from: from || 'hatch' }); startReveal(); },
  };
})();
