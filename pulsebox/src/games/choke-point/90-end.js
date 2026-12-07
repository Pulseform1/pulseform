  /* ===== the computer player: plays on the title screen and in balance tests ===== */
  function botStep(dt) {
    if (!B || B.over) return;
    B.botT = (B.botT || 0) - dt; if (B.botT > 0) return; B.botT = .4;
    if (B.state === 'break' && B.wave === 0 && B.breakT > 1.5 && B.units.length >= 2) B.breakT = 1;
    if (B.crate && B.crate.t > 1) openCrate();
    // where the horde runs: cells on the route ranked by how far they are from the base
    const open = UNITS.filter(d => unitOpen(d));
    const best = open.slice().reverse().find(d => priceOf(d) <= B.cash && (B.units.length < 6 || d.cost >= open[open.length - 1].cost * .15 || open.length < 3));
    if (best) {
      const want = 7 + B.units.length * .9 + (best.kind === 'melee' || best.tank ? 3 : 0);
      let bc = null, bs = -1e9;
      for (let cy = 0; cy < GH; cy++) for (let cx = 1; cx < GW - 6; cx++) {
        if (!canPlace(cx, cy)) continue; const d = B.dist[cy * GW + cx]; if (d > 200) continue;
        // stay near the base end of the route, but cover the lanes nobody is watching yet
        let nearest = 99; for (const u of B.units) nearest = Math.min(nearest, Math.hypot(u.cx - cx, u.cy - cy));
        const watched = B.units.some(u => u.d.range > 100 && Math.hypot(u.x - (cx * CELL + 20), u.y - (TOP + cy * CELL + 20)) < u.d.range * .6 && los(u.x, u.y, cx * CELL + 20, TOP + cy * CELL + 20));
        const s = -Math.abs(d - want) * .6 + Math.min(nearest, 4) * 1.2 - (watched ? 4 : 0) - (nearest < 1.5 ? 3 : 0) + R(); if (s > bs) { bs = s; bc = [cx, cy]; }
      }
      if (bc) { placeUnit(best, bc[0], bc[1]); return; }
    }
    // upgrade the weakest soldier
    const up = B.units.filter(u => u.lv < MAXLV).sort((a, b) => a.lv - b.lv || b.d.cost - a.d.cost)[0];
    if (up && B.units.length >= 6 && B.cash >= upCost(up.d, up.lv) * 1.1) { upgradeUnit(up); return; }
    // abilities: aim at the thickest crowd
    const crowd = () => { let bx = 0, by = 0, bn = 0; for (const z of B.zs) { if (z.x > GW * CELL - 40) continue; let n = 0; forNear(z.x, z.y, 70, () => n++); if (n > bn) { bn = n; bx = z.x; by = z.y; } } return bn > 6 ? [bx, by] : null; };
    if (B.zs.length > 20) {
      const c = crowd();
      if (c && B.abil.grenade.cd <= 0) useAbility('grenade', c[0], c[1]);
      else if (c && abilityOpen(ABY.airstrike) && B.abil.airstrike.cd <= 0) useAbility('airstrike', c[0], c[1]);
      if (abilityOpen(ABY.freeze) && B.abil.freeze.cd <= 0 && B.zs.filter(z => z.fd < 12).length > 15) useAbility('freeze');
      if (abilityOpen(ABY.nuke) && !B.abil.nuke.used && (B.baseHp < B.baseMax * .45 || B.zs.some(z => z.t === 'boss' && z.fd < 14))) useAbility('nuke');
    }
    if (abilityOpen(ABY.barricade) && B.bars.length < 3 && B.cash > 6000 && B.units.length >= 4) {
      let bc = null, bs = -1e9; const want = 7 + B.units.length * .9 + 4;
      for (let cy = 0; cy < GH; cy++) for (let cx = 1; cx < GW - 6; cx++) { if (!canPlace(cx, cy)) continue; const d = B.dist[cy * GW + cx]; const s = -Math.abs(d - want) + R(); if (s > bs) { bs = s; bc = [cx, cy]; } }
      if (bc) placeBarricade(bc[0], bc[1]);
    }
  }

  /* ===== phones held upright: the field is too small to play, so ask to turn it ===== */
  const portrait = () => !K.bot && innerHeight > innerWidth * 1.15 && innerWidth < 760;
  (() => {
    const st = document.createElement('style');
    st.textContent = '#cpRotate{position:fixed;inset:0;z-index:99;display:none;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:#1c2029;color:#fff;font:800 22px Nunito,system-ui,sans-serif;text-align:center;padding:24px}#cpRotate b{font:40px "Lilita One","Arial Black",sans-serif;color:#7ad957}#cpRotate i{font-style:normal;font-size:64px;animation:cpTurn 1.6s ease-in-out infinite}@keyframes cpTurn{0%,30%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}@media (max-aspect-ratio:20/23) and (max-width:759px){#cpRotate{display:flex}}';
    document.head.appendChild(st);
    const d = document.createElement('div'); d.id = 'cpRotate'; d.innerHTML = '<i>📱</i><b>Turn your phone sideways</b><span>Choke Point plays in landscape.</span>';
    document.body.appendChild(d);
  })();

  /* ===== the kit hooks ===== */
  function attractBattle() { const m = Math.floor(R() * 6); newBattle({ L: 6, map: [0, 1, 2, 3, 6, 7][m], zone: m % 4, waves: 1e9, endless: true, hp: 1.6, count: 1.6, cash: 6000, free: true, sim: true }); B.breakT = 1.5; mode = 'battle'; }
  GAME.reset = () => {
    // leaving a real battle through the pause menu still banks its kills, stats and medals
    if (mode === 'battle' && B && !B.over && !B.o.sim) { const kb = K.bot; K.bot = false; endBattle(false); K.bot = kb; }
    loadSave(); btns = []; msgs = [];
    const mb = document.getElementById('bMute'); if (mb) mb.style.display = K.bot ? '' : 'none';
    if (K.bot) attractBattle(); else { mode = 'menu'; B = null; ensureMissions(); dailyInfo(); }
  };
  GAME.update = dt => {
    if (mode !== 'battle' || !B || portrait()) return;
    if (B.over) { B.over.t += dt; if (K.bot && B.over.t > 2) K.over(); return; }
    if (B.msg) B.msg.t += dt;
    const steps = K.bot ? 1 : B.speed; for (let i = 0; i < steps && B && !B.over; i++) { stepBattle(dt); if (K.bot) botStep(dt); }
    if (K.bot && B && B.wave > 14) K.over();
  };
  GAME.bot = () => {};
  GAME.draw = g => {
    btns = [];
    if (mode === 'battle' && B) drawBattle(g); else if (S) drawMenu(g);
    drawMsgs(g);
  };
  GAME.down = (x, y) => {
    hov = [x, y]; K.audio && K.audio();
    for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.f(); return; } }
    if (mode === 'battle' && B && !B.over) tapField(x, y);
  };
  GAME.move = (x, y) => { hov = [x, y]; };
  GAME.key = (c, d) => {
    if (!d) return;
    if (mode === 'battle' && B && !B.over) {
      const n = /^Digit([1-9])$/.exec(c); if (n) { const u = UNITS[+n[1] - 1]; if (u && unitOpen(u)) { B.selU = null; B.sel = B.sel === u.id ? null : u.id; } return; }
      const a = ABIL.find(q => q.key === c); if (a) { tapAbility(a); return; }
      if (c === 'KeyU' && B.selU) upgradeUnit(B.selU); if (c === 'KeyX' && B.selU) sellUnit(B.selU);
      if (c === 'Space') callEarly();
      if (c === 'KeyT') { B.speed = B.speed % 3 + 1; S.speed = B.speed; persist(); }
    } else if (mode === 'battle' && B && B.over && B.over.t > 1 && (c === 'Enter' || c === 'Space')) { if (B.o.level && B.over.win && B.o.L < NLEVELS) startLevel(B.o.L + 1); else replay(); }
  };
  GAME.esc = () => { if (mode === 'battle' && B && (B.sel || B.selU)) { B.sel = null; B.selU = null; return true; } if (mode === 'battle' && B && B.over) { toMenu(); return true; } return false; };

  GAME.test = {
    bot: botStep, S: () => S, B: () => B, mode: () => mode, setTab: t => { tab = t; }, startLevel, startEndless, startDaily, toMenu, placeUnit, upgradeUnit, sellUnit, useAbility, placeBarricade, openCrate, dropCrate, UNITS, MAPS, level,
    st: () => B ? { mode, wave: B.wave, waves: B.waves, state: B.state, zs: B.zs.length, units: B.units.length, cash: Math.round(B.cash), kills: B.kills, base: B.baseHp, over: B.over && { win: B.over.win, stars: B.over.stars, medals: B.over.medals } } : { mode, medals: S && S.medals, cleared: S && S.cleared },
    // play a whole battle at full speed without drawing, with the computer player; returns the result
    sim: (o, maxT = 1500) => {
      const keep = K.bot; newBattle(Object.assign({ sim: true }, o)); mode = 'battle'; let t = 0;
      while (!B.over && t < maxT) { stepBattle(1 / 30); botStep(1 / 30); t += 1 / 30; }
      K.bot = keep; return { win: B.over && B.over.win, stars: B.over && B.over.stars, wave: B.wave, base: B.baseHp, kills: B.kills, units: B.units.map(u => u.d.id + u.lv).join(' '), t: Math.round(t) };
    },
    reach: o => { o = Object.assign(level(o.L), o); return o; },
    validate: () => MAPS.map((m, i) => { newBattle({ map: i, L: 1, waves: 1, hp: 1, count: 1 }); let bad = 0; for (let cy = 0; cy < GH; cy++) if (B.ent[cy] && B.dist[cy * GW + GW - 1] > 1e8) bad++; return [m.name, B.bands.length, bad]; }),
  };
})();
