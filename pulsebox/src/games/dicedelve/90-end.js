  /* ---------- the frame ---------- */
  GAME.draw = g => {
    btns = []; g.imageSmoothingEnabled = false;
    if (mode === 'town') drawTown(g); else if (mode === 'map') drawMap(g); else if (mode === 'combat') drawCombat(g); else if (mode === 'event') drawEvent(g); else if (mode === 'loot') drawLoot(g); else if (mode === 'stairs') drawStairs(g); else if (mode === 'dead') drawDead(g);
    drawPops(g); drawPU(g); drawBanner(g); drawCut(g);
    msgs.forEach((m, i) => { const a = Math.min(1, (3.6 - m.t) * 2); if (a <= 0) return; g.globalAlpha = a; g.font = BF(20); const w = Math.min(1120, g.measureText(m.s).width + 48), y = 160 + i * 46; box(g, 640 - w / 2, y - 20, w, 40, { fill: P0, edge: m.c, sh: false }); tx(g, m.s, 640, y + 1, fit(g, m.s, BF, 20, w - 24), m.c); g.globalAlpha = 1; });
    drawWipe(g);
  };
  GAME.pose = () => { S = NEW(); S.lv = 6; S.dice = [genDie(2, 2, 'blade'), genDie(2, 1, 'ember'), genDie(2, 1, 'storm'), genDie(2, 0, 'frost')]; S.slots = 4; S.hp = 52; S.armor.body = genArmor(2, 'body', 1); S.armor.head = genArmor(2, 'head', 2); S.know.boneking = { fire: 'w', psn: 'n' }; enter(5); fight('boss'); Q = []; CUT = null; WIPE = 0; pTurn(); BAN = null; C.dice.forEach(c => { c.spin = 0; }); C.dice[1].fi = 0; C.dice[1].lock = true; C.dice[0].lock = true; };
  GAME.test = {
    st: () => ({ q: Q.length, q0: Q[0] && +Q[0].t.toFixed(2), mode, panel, f: run && run.f, room: run && run.room, hp: S.hp, gold: S.gold, carried: run && run.gold, lv: S.lv, deep: S.deep, bosses: S.bosses, dice: S.dice.map(d => d.n), phase: C && C.phase, en: C && C.en.map(e => [e.n, e.hp, e.mv && e.mv[0], e.down ? 'down' : '']), rr: C && C.rr, doors: doors.slice(), chain: C && C.chain }),
    S: () => S, C: () => C, flee, enter, openDoor, attack, reroll, nextRoom, deeper, goHome, sleep, rush, more, wake, forgeRoll: (i, el) => { if (el) S.fel = el; forgeRoll(FORGE[i]); }, mon: () => MON, bio: () => BIO, takeLoot: i => loot && takeLoot(loot[i]), setGold: v => { S.gold = v; }, quiet: () => { msgs = []; },
    lock: i => { if (C && C.dice[i]) C.dice[i].lock = !C.dice[i].lock; }, lockGood: () => { if (C) lockSmart(); }, event: () => event, totals: () => C && totals(), target: i => { if (C) C.tgt = i; }, panel: k => { panel = k; }, bare: v => { BARE = v; }, die: (k, v, r, q) => mkDie(k, v, r, q), hold: (x, pose) => { hxOff = hxGoal = x; hA = { k: 'hold', t: 0, d: 999, hold: pose }; }, spawn: (ks, f = 3) => { enter(f); fight('fight'); C.en = ks.map(k => mkEnemy(k, f)); C.en.forEach(intent); place(); }, face: (i, fi) => { if (C && C.dice[i]) { C.dice[i].fi = fi; C.dice[i].spin = 0; } }, fx: () => ({ px: PX.length, orbs: ORBS.length, pops: POPS.length, cut: CUT && CUT.k }),
  };
})();
