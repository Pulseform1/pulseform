  /* ---------- the frame ---------- */
  GAME.draw = g => {
    btns = []; g.imageSmoothingEnabled = false;
    if (mode === 'relic') drawRelic(g); else if (mode === 'town') drawTown(g); else if (mode === 'map') drawMap(g); else if (mode === 'combat') drawCombat(g); else if (mode === 'event') drawEvent(g); else if (mode === 'loot') drawLoot(g); else if (mode === 'stairs') drawStairs(g); else if (mode === 'dead') drawDead(g);
    drawPops(g); drawPU(g); drawBanner(g); drawCut(g);
    msgs.forEach((m, i) => { const a = Math.min(1, (3.6 - m.t) * 2); if (a <= 0) return; g.globalAlpha = a; g.font = BF(20); const w = Math.min(1120, g.measureText(m.s).width + 48), y = 160 + i * 46; box(g, 640 - w / 2, y - 20, w, 40, { fill: P0, edge: m.c, sh: false }); tx(g, m.s, 640, y + 1, fit(g, m.s, BF, 20, w - 24), m.c); g.globalAlpha = 1; });
    drawWipe(g);
  };
  GAME.pose = () => { S = NEW(); S.lv = 6; S.dice = [genDie(2, 2, 'blade'), genDie(2, 1, 'ember'), genDie(2, 1, 'storm'), genDie(2, 0, 'frost')]; S.slots = 4; S.hp = 52; S.armor.body = genArmor(2, 'body', 1); S.armor.head = genArmor(2, 'head', 2); S.know.boneking = { fire: 'w', psn: 'n' }; enter(5); fight('boss'); Q = []; CUT = null; WIPE = 0; pTurn(); BAN = null; C.dice.forEach(c => { c.spin = 0; }); C.dice[1].fi = 0; C.dice[1].lock = true; C.dice[0].lock = true; };
  // the store cover, composed from the game's own art: the crypt, the hero leaping at the Bone King, dice flying, the name
  function coverArt(cv) {
    const g = cv.getContext('2d'), W = cv.width, k = W / 600; g.save(); g.scale(k, k); g.imageSmoothingEnabled = false; stage();
    g.drawImage(dungeonBack(1), 92 - pox, 18 - poy, 150, 150, 0, 0, 600, 600);
    const rg = g.createRadialGradient(430, 300, 20, 430, 300, 330); rg.addColorStop(0, 'rgba(255,90,60,.55)'); rg.addColorStop(1, 'rgba(255,90,60,0)'); g.fillStyle = rg; g.fillRect(0, 0, 600, 600);
    const vg2 = g.createLinearGradient(0, 0, 0, 600); vg2.addColorStop(0, 'rgba(8,5,12,.92)'); vg2.addColorStop(.26, 'rgba(8,5,12,.15)'); vg2.addColorStop(.7, 'rgba(8,5,12,0)'); vg2.addColorStop(1, 'rgba(8,5,12,.85)'); g.fillStyle = vg2; g.fillRect(0, 0, 600, 600);
    // speed lines behind the hero's leap
    g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 12; i++) g.fillRect(-40 + (i * 53) % 240, 210 + i * 17, 120 + (i * 37) % 90, 4);
    const B = mkEnemy('boneking', 5); B.seed = 0; const bs = monSprite(B, false, 1, 0); spiky(g, 500, 236, 80, INK, 12, .2); spiky(g, 500, 236, 72, '#e8402a', 12, .2); spiky(g, 500, 236, 60, '#ffd23f', 12, .4);
    g.drawImage(bs, 450 - bs.width / 2 * 3.8, 612 - (bs.height - 3) * 3.8, bs.width * 3.8, bs.height * 3.8);
    const hs = heroSprite('slash', false, '', 1); g.drawImage(hs, -66, 460 - hs.height * 4, hs.width * 4, hs.height * 4);
    // the slash
    tx(g, 'WEAK!', 500, 238, HF(26), INK, 'center', 0); tx(g, 'WEAK!', 497, 234, HF(26), '#ffffff', 'center', 0);
    // dice tumbling through the front
    const D = [[mkDie('ember', 5, 2, 1), 0, 96, 512, -.42, 104], [mkDie('blade', 5, 3, 2), 2, 300, 540, .22, 120], [mkDie('storm', 5, 1, 1), 0, 500, 506, -.18, 100]];
    for (const [d, fi, x, y, r, s] of D) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x - s / 2 + 8, y + s / 2 + 4, s - 8, 10); g.fillStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < 3; i++) g.fillRect(x - s - 40 - i * 30, y - 20 + i * 16, 50 + i * 10, 4); g.save(); g.translate(x, y); g.rotate(r); g.drawImage(faceCV(g, d, fi, s), -s * .78, -s * .78, s * 1.56, s * 1.56); g.restore(); }
    tx(g, 'DICEDELVE', 300, 60, HF(52), '#ffd23f', 'center', 6); tx(g, 'HIT THEM WHERE IT HURTS', 300, 116, HF(16), '#ffffff', 'center', 3);
    g.restore();
  }
  GAME.test = {
    coverArt,
    st: () => ({ q: Q.length, q0: Q[0] && +Q[0].t.toFixed(2), mode, panel, f: run && run.f, room: run && run.room, hp: S.hp, gold: S.gold, carried: run && run.gold, lv: S.lv, deep: S.deep, bosses: S.bosses, dice: S.dice.map(d => d.n), phase: C && C.phase, en: C && C.en.map(e => [e.n, e.hp, e.mv && e.mv[0], e.down ? 'down' : '']), rr: C && C.rr, doors: doors.slice(), chain: C && C.chain }),
    S: () => S, C: () => C, flee, enter, openDoor, attack, reroll, nextRoom, deeper, goHome, sleep, rush, more, wake, forgeRoll: (i, el) => { if (el) S.fel = el; forgeRoll(FORGE[i]); }, mon: () => MON, bio: () => BIO, takeLoot: i => loot && takeLoot(loot[i]), setGold: v => { S.gold = v; }, quiet: () => { msgs = []; },
    lock: i => { if (C && C.dice[i]) C.dice[i].lock = !C.dice[i].lock; }, lockGood: () => { if (C) lockSmart(); }, event: () => event, totals: () => C && totals(), target: i => { if (C) C.tgt = i; }, panel: k => { panel = k; }, bare: v => { BARE = v; }, heroSpr: ps => heroSprite(ps, false, '', 0, null, 0), bustSpr: () => bust(), die: (k, v, r, q) => mkDie(k, v, r, q), hold: (x, pose) => { hxOff = hxGoal = x; hA = { k: 'hold', t: 0, d: 999, hold: pose }; }, spawn: (ks, f = 3) => { enter(f); fight('fight'); C.en = ks.map(k => mkEnemy(k, f)); C.en.forEach(intent); place(); }, face: (i, fi) => { if (C && C.dice[i]) { C.dice[i].fi = fi; C.dice[i].side = fi + 1; C.dice[i].nat = false; C.dice[i].spin = 0; } }, relic: k => { if (run) run.relics.push(k); }, takeRelic: i => relics && takeRelic(relics[i]), relics: () => relics, offerRelic: () => relicOffer(nextRoom), rayList: () => PX.filter(q => q.k === 'ray').map(q => [Math.round(q.x), Math.round(q.y), q.c, +q.life.toFixed(2)]), fx: () => ({ px: PX.length, orbs: ORBS.length, pops: POPS.length, cut: CUT && CUT.k }),
  };
})();
