  /* ---------- the hits: what each element looks like ---------- */
  // the middle of a monster, and the tip of the hero's sword
  const mc = e => ({ x: e.x, y: e.y - mh(e) * .5 }), hand = () => ({ x: HX + hxOff + 64, y: HY - 118 });
  function launch(k, e) {
    if (!e) return; const c = mc(e), h = hand();
    castC = FT[k].c; if (k === 'atk') { hxGoal = e.x - (e.boss ? 300 : 150 * e.sz) - HX; heroAct('slash', .42); later(.3, () => { hxGoal = 0; }); K.sfx(300, .08, 'sawtooth', .05, 500); return; }
    heroAct(k === 'prc' ? 'raise' : 'cast', .45);
    if (k === 'fire') { K.sfx(180, .3, 'sawtooth', .05, 300); orb({ k: 'ball', x0: h.x, y0: h.y, x1: c.x, y1: c.y, d: FLY.fire, arc: 30, r: 4, c: '#ff9a2a', c2: '#fff6a8', trail: (x, y) => { for (let i = 0; i < 2; i++) part({ x: x + (R() - .5) * 12, y: y + (R() - .5) * 12, vx: -60 + R() * 40, vy: -40 - R() * 60, k: 'flame', max: .3 + R() * .2, s: R() < .5 ? 2 : 1, g: -80 }); } }); }
    else if (k === 'frost') { K.sfx(1400, .2, 'triangle', .04, -900); orb({ k: 'lance', x0: h.x, y0: h.y, x1: c.x, y1: c.y, d: FLY.frost, trail: (x, y) => { if (R() < .7) part({ x, y, vx: (R() - .5) * 60, vy: (R() - .5) * 60, c: pick(['#ffffff', FT.frost.c, '#5ac8ff']), max: .35, k: R() < .3 ? 'shard' : 'sq', g: 30 }); } }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; part({ x: c.x + Math.cos(a) * 90, y: c.y + Math.sin(a) * 70, vx: -Math.cos(a) * 280, vy: -Math.sin(a) * 220, c: FT.frost.c, k: 'shard', max: .3, g: 0 }); } }
    else if (k === 'prc') { K.sfx(90, .15, 'square', .05, 600); for (let i = 0; i < 8; i++) part({ x: h.x - 20 + (R() - .5) * 30, y: h.y - 70 + (R() - .5) * 30, vx: (R() - .5) * 200, vy: (R() - .5) * 200, c: pick(['#ffffff', FT.prc.c]), k: 'ln', max: .2, g: 0 }); }
    else if (k === 'psn') { K.sfx(140, .25, 'sine', .07, 200); orb({ k: 'ball', x0: h.x, y0: h.y, x1: c.x, y1: c.y, d: FLY.psn, arc: 70, r: 4, c: '#9a4adf', c2: '#e0b0ff', trail: (x, y) => { if (R() < .6) part({ x, y, vx: (R() - .5) * 40, vy: 20 + R() * 40, c: pick([FT.psn.c, '#7af05a']), k: 'sq', max: .4, g: 300 }); } }); }
  }
  function fxHit(e, k, small) {
    const c = mc(e), m = small ? .55 : 1;
    if (k === 'atk') { part({ x: c.x - 10, y: c.y, k: 'arc', r: Math.round(20 * e.sz), a0: -2.4, sw: 2.6, c: '#ffd0c0', max: .22, th: 4 }); part({ x: c.x + 6, y: c.y + 4, k: 'arc', r: Math.round(16 * e.sz), a0: 2.2, sw: -2.4, c: '#ff8a6a', max: .2, th: 3 }); burst(c.x, c.y, ['#ffffff', '#ffd0c0', '#ff6a5a'], 12 * m, 420, { k: 'ln', g: 0, max: .25 }); }
    else if (k === 'fire') { fxBoom(c.x, c.y, FLAME, m); for (let i = 0; i < 10 * m; i++) part({ x: c.x + (R() - .5) * 60, y: c.y + (R() - .5) * 40, vx: (R() - .5) * 60, vy: -80 - R() * 140, k: 'flame', max: .5 + R() * .4, s: R() < .4 ? 2 : 1, g: -60 }); }
    else if (k === 'frost') { burst(c.x, c.y, ['#ffffff', FT.frost.c, '#5ac8ff'], 18 * m, 520, { k: 'shard', g: 300, max: .5 }); part({ x: c.x, y: c.y, k: 'ring', r0: 4, r1: 22 * m, c: FT.frost.c, max: .3 }); for (let i = 0; i < 5 * m; i++) part({ x: c.x + (R() - .5) * 70, y: e.y - 10 - R() * 40, vx: 0, vy: 0, k: 'shard', c: '#ffffff', max: .6, g: 0 }); }
    else if (k === 'prc') { part({ x: c.x, y: c.y, y0: K.view.y0 - 20, k: 'bolt', c: FT.prc.c, max: .26, seed: Math.floor(R() * 99) }); K.flash('#fff6a8', .22 * m); burst(c.x, c.y, ['#ffffff', FT.prc.c], 14 * m, 480, { k: 'ln', g: 0, max: .25 }); part({ x: c.x, y: e.y - 4, k: 'ring', r0: 3, r1: 18, c: FT.prc.c, max: .25 }); K.sfx(60, .25, 'sawtooth', .07, 300); }
    else if (k === 'psn') { burst(c.x, c.y, [FT.psn.c, '#7af05a', '#e0b0ff'], 16 * m, 300, { g: 600, max: .6 }); for (let i = 0; i < 6 * m; i++) part({ x: c.x + (R() - .5) * 50, y: c.y + (R() - .5) * 30, vx: 0, vy: -40 - R() * 50, k: 'bub', s: 1 + (R() < .4 ? 1 : 0), c: FT.psn.c, max: .7, g: 0 }); }
    else if (k === 'rush') fxBoom(c.x, c.y, ['#ffffff', '#ffd23f', '#ffb43a', '#ff6a5a'], 1.3);
  }
  function fxBoom(x, y, cols, m = 1) { part({ x, y, k: 'ring', r0: 3, r1: 26 * m, c: cols[2] || cols[0], max: .32, th: 2 }); burst(x, y, cols.slice(0, 5), Math.round(26 * m), 520 * m, { k: 'sq', g: 200, max: .55 }); for (let i = 0; i < 6 * m; i++) part({ x: x + (R() - .5) * 30 * m, y: y + (R() - .5) * 30 * m, vx: (R() - .5) * 120, vy: -60 - R() * 80, k: 'flame', s: 2, max: .45, g: -40 }); }
  function fxShield() { const x = HX + hxOff, y = HY - 90; part({ x, y, k: 'ring', r0: 22, r1: 26, c: '#9ac8ff', max: .4, th: 1 }); part({ x, y, k: 'ring', r0: 16, r1: 24, c: FT.blk.c, max: .35, th: 2 }); burst(x, y, ['#ffffff', FT.blk.c], 8, 260, { g: 0, k: 'star', max: .4 }); }
  function fxHeal() { const x = HX + hxOff; for (let i = 0; i < 10; i++) part({ x: x + (R() - .5) * 110, y: HY - 20 - R() * 140, vx: 0, vy: -60 - R() * 60, k: 'plus', c: R() < .7 ? FT.hp.c : '#ffffff', max: .8, g: 0 }); }
  function fxCoins(n) { for (let i = 0; i < n; i++) part({ x: HX + hxOff + (R() - .5) * 40, y: HY - 140, vx: (R() - .5) * 220, vy: -300 - R() * 200, k: 'coin', max: .9, g: 900 }); }
  function fxClaw(e) { const x = HX + hxOff + 10, y = HY - 100; part({ x, y, k: 'claw', c: e.c, max: .22 }); burst(x, y, ['#ffffff', '#ff5a4a', e.c], 10, 380, { k: 'ln', g: 0, max: .22, a: Math.PI, spread: 2 }); }
  function fxBubbles(e) { const c = mc(e); for (let i = 0; i < 6; i++) part({ x: c.x + (R() - .5) * 60, y: c.y + (R() - .5) * 40, vy: -40 - R() * 40, k: 'bub', s: 1, c: FT.psn.c, max: .7, g: 0 }); }
  function fxGuard(e) { const c = mc(e); part({ x: c.x, y: c.y, k: 'ring', r0: 14 * e.sz, r1: 20 * e.sz, c: FT.blk.c, max: .45, th: 2 }); burst(c.x, c.y, ['#ffffff', FT.blk.c], 8, 200, { g: 0, k: 'star', max: .4 }); }
  function fxSpit(e, k) { const c = mc(e), col = k === 'burn' ? '#ff8a3a' : '#9a4adf'; orb({ k: 'ball', x0: c.x - 30, y0: c.y, x1: HX + hxOff, y1: HY - 100, d: .32, arc: 50, r: 3, c: col, c2: '#ffffff', trail: (x, y) => { if (R() < .6) part({ x, y, vx: 0, vy: 30, c: col, k: k === 'burn' ? 'flame' : 'sq', max: .3, g: 100 }); }, hit: () => burst(HX + hxOff, HY - 100, [col, '#ffffff'], 14, 300, { g: 500 }) }); }
  function fxBuff(e) { const c = mc(e); for (let i = 0; i < 12; i++) part({ x: c.x + (R() - .5) * 80, y: e.y - R() * 30, vy: -120 - R() * 100, k: 'sq', s: 1, c: pick(['#ff9a3a', '#ff5a3a', '#ffd23f']), max: .6, g: 0 }); part({ x: c.x, y: c.y, k: 'ring', r0: 10, r1: 22 * e.sz, c: '#ff9a3a', max: .4 }); }
  function fxCurse(e) { const c = mc(e); orb({ k: 'ball', x0: c.x, y0: c.y, x1: HX + hxOff, y1: HY - 110, d: .35, arc: 40, r: 3, c: '#5a2a7a', c2: FT.psn.c, trail: (x, y) => part({ x, y, vx: 0, vy: 0, c: pick(['#3a1a4a', FT.psn.c]), max: .3, g: 0 }), hit: () => burst(HX + hxOff, HY - 110, ['#3a1a4a', FT.psn.c, '#ffffff'], 16, 280, { g: 0, k: 'star' }) }); }
  function fxFreeze() { for (let i = 0; i < 12; i++) part({ x: HX + hxOff + (R() - .5) * 90, y: HY - R() * 80, vx: 0, vy: -10, k: 'shard', c: pick(['#ffffff', FT.frost.c]), max: .8, g: 0 }); }
  function fxCharge(e) { const c = mc(e); for (let i = 0; i < 16; i++) { const a = R() * TAU, r = 120 + R() * 60; part({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 2.4, vy: -Math.sin(a) * r * 2.4, k: 'ln', c: pick(['#ff5a6a', '#ffd23f']), max: .4, g: 0 }); } }
  function fxHealE(e) { const c = mc(e); for (let i = 0; i < 10; i++) part({ x: c.x + (R() - .5) * 90, y: c.y + (R() - .5) * 70, vy: -70 - R() * 50, k: 'plus', c: FT.hp.c, max: .7, g: 0 }); }
  function fxDrain(e) { const c = mc(e); for (let i = 0; i < 10; i++) later(i * .03, () => orb({ k: 'ball', x0: HX + hxOff + (R() - .5) * 40, y0: HY - 100 + (R() - .5) * 40, x1: c.x, y1: c.y, d: .3, arc: 20 + R() * 40, r: 1, c: '#ff4a7a', c2: '#ffb0c8' })); }
  function fxSmoke(x, y) { for (let i = 0; i < 14; i++) part({ x: x + (R() - .5) * 80, y: y - R() * 60, vx: (R() - .5) * 120, vy: -30 - R() * 60, k: 'sq', s: 2 + (R() < .4 ? 1 : 0), c: pick(['#8a8098', '#5a5068', '#bfb8c8']), max: .7, g: -20, drag: 2 }); }
  function fxNull(e) { const c = mc(e); part({ x: c.x, y: c.y, k: 'ring', r0: 8, r1: 14, c: '#8a8098', max: .3 }); burst(c.x, c.y, ['#8a8098', '#bfb8c8'], 6, 160, { g: 0, max: .3 }); }
  function fxDust(e) { for (let i = 0; i < 12; i++) { const s = R() < .5 ? -1 : 1; part({ x: e.x + s * (10 + R() * 30), y: e.y - 6, vx: s * (80 + R() * 160), vy: -20 - R() * 40, k: 'sq', s: 2, c: pick(['#8a8098', '#6a5e78']), max: .5, g: 100, drag: 3 }); } for (let i = 0; i < 3; i++) part({ x: e.x, y: e.y - 90 * e.sz, k: 'star', c: '#ffd23f', vx: (R() - .5) * 120, vy: -60, max: .6, g: 200 }); }
  function fxDeath(e) { const c = mc(e); for (let i = 0; i < 40 * e.sz; i++) part({ x: c.x + (R() - .5) * 90 * e.sz, y: c.y + (R() - .5) * 100 * e.sz, vx: (R() - .5) * 260, vy: -100 - R() * 260, k: 'sq', s: R() < .3 ? 2 : 1, c: pick([e.c, shade(e.c, -.4), shade(e.c, .4), '#ffffff']), max: .9, g: 500, drag: 1 }); part({ x: c.x, y: c.y, k: 'ring', r0: 3, r1: 15 * e.sz, c: shade(e.c, .4), max: .28 }); }
  // the rush: every die drops out of the sky onto the fallen, bursting in its own colour
  function fxRush() { const L = alive(); if (!L.length) return; C.dice.forEach((c, i) => { const e = L[i % L.length], m = mc(e), col = FT[dieEl(c.d)] ? FT[dieEl(c.d)].c : '#ffd23f'; later(i * .14, () => orb({ k: 'die', x0: m.x - 260 + R() * 120, y0: K.view.y0 - 40, x1: m.x + (R() - .5) * 60, y1: m.y + (R() - .5) * 40, d: .32, c: col, trail: (x, y) => part({ x, y, c: col, k: 'sq', max: .25, g: 0 }), hit: () => { fxBoom(m.x + (R() - .5) * 50, m.y + (R() - .5) * 40, ['#ffffff', col, shade(col, -.3), '#ffd23f'], .9); K.sfx(120 + i * 30, .12, 'square', .07, -60); K.shake(5); } })); }); }
  let IMP = null;
  const punch = (e, d = .075) => { IMP = { e, t, d }; };
  function drawImpact(g) { if (!IMP || t - IMP.t > IMP.d) return; const v = K.view; g.fillStyle = 'rgba(0,0,0,.88)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, 560 - v.y0); g.imageSmoothingEnabled = false;
    const sil = (spr, wx, wy, ax, ay) => g.drawImage(spr, (Math.round(wx / U) - ax) * U, (Math.round(wy / U) - ay) * U, spr.width * U, spr.height * U);
    if (IMP.e && !IMP.e.dead) { const s2 = monSprite(IMP.e, true); sil(s2, IMP.e.x, IMP.e.y, s2.width / 2, s2.height - 3); } sil(heroSprite(heroPose(), true), HX + hxOff, HY, 38, 66);
    g.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + IMP.t, cx2 = IMP.e ? IMP.e.x : 640, cy2 = IMP.e ? mc(IMP.e).y : 300; g.save(); g.translate(cx2, cy2); g.rotate(a); g.fillRect(140, -2, 500, 4); g.restore(); } }
  // light bursting out of a hit
  const rays = (x, y, c, r1 = 40, n = 10, max = .5) => part({ x, y, k: 'ray', c, c2: '#ffffff', r1, n, a0: R() * TAU, max });
  // a shockwave running out along the floor
  const quake = (x, y, c, r1 = 70) => { part({ x, y, k: 'gring', r0: 4, r1, c, max: .5 }); part({ x, y, k: 'gring', r0: 2, r1: r1 * .6, c: '#ffffff', max: .35 }); for (let i = 0; i < 14; i++) { const s = R() < .5 ? -1 : 1; part({ x: x + s * R() * 120, y: y - 4, vx: s * (80 + R() * 200), vy: -80 - R() * 160, c: pick(['#8a8098', '#5a5068', c]), k: 'sq', s: 2, max: .6, g: 600, drag: 1 }); } };
  // each boss hits in its own way
  function bossAttackFx(e) { const c = mc(e), hx = HX + hxOff, hy = HY - 90;
    if (e.k === 'boneking') { part({ x: hx + 10, y: hy, k: 'arc', r: 34, a0: -2.8, sw: 3.2, c: '#b83af0', max: .3, th: 7 }); part({ x: hx + 4, y: hy + 6, k: 'arc', r: 26, a0: -2.6, sw: 2.8, c: '#f0b0ff', max: .26, th: 4 }); burst(hx, hy, ['#efe6d0', '#b83af0', '#ffffff'], 18, 500, { k: 'ln', g: 0, max: .3 }); }
    else if (e.k === 'mother') { for (let i = 0; i < 26; i++) part({ x: c.x - 200, y: c.y - 30 + (R() - .5) * 60, vx: -(500 + R() * 400), vy: (R() - .5) * 160, c: pick(['#5affd0', '#3ab88a', '#c8fff0', '#1a6a4a']), k: 'sq', s: 2 + (R() < .3 ? 1 : 0), max: .55, g: 0, drag: 1.5 }); later(.25, () => burst(hx, hy, ['#5affd0', '#3ab88a'], 20, 260, { g: -20, s: 2, max: .8 })); }
    else if (e.k === 'golem') { quake(e.x - 200, e.y - 4, '#ff6a2a', 110); later(.12, () => { quake(hx, HY - 4, '#ff6a2a', 60); for (let i = 0; i < 16; i++) part({ x: hx + (R() - .5) * 90, y: HY - 6, vx: (R() - .5) * 80, vy: -300 - R() * 300, k: 'flame', s: 2, max: .6, g: 600 }); }); K.shake(12); }
    else if (e.k === 'wyrm') { for (let i = 0; i < 30; i++) later(i * .008, () => part({ x: c.x - 300, y: c.y - 110, vx: -(700 + R() * 300), vy: 60 + (R() - .5) * 220, c: pick(['#ffffff', '#9ad8ff', '#7affff']), k: R() < .4 ? 'shard' : 'sq', s: 2, max: .55, g: 0 })); later(.3, () => { rays(hx, hy, '#9ad8ff', 30, 8, .4); fxFreeze(); }); }
    else if (e.k === 'crown') { part({ x: hx, y: hy, x0: c.x - 10, y0: c.y - 160, k: 'beam', c: '#b07aff', th: 7, max: .35 }); rays(hx, hy, '#b07aff', 36, 12, .45); burst(hx, hy, ['#b07aff', '#ffffff', '#3a1460'], 20, 420, { k: 'star', g: 0, max: .4 }); }
  }
  // a boss's death: bursts all over it, then a white blast, rays and a long shake
  function bossDeath(e) { const c = mc(e), hh = mh(e); for (let i = 0; i < 12; i++) later(i * .1, () => { fxBoom(c.x + (R() - .5) * 220, c.y + (R() - .5) * hh * .8, ['#ffffff', BAURA[e.k] || '#ffd23f', '#ffd23f', '#ff6a2a'], 1.1); K.shake(8); K.sfx(80 + i * 15, .2, 'sawtooth', .07, -40); });
    later(1.25, () => { K.flash('#ffffff', .9); K.shake(18); punch(null, .1); rays(c.x, c.y, BAURA[e.k] || '#ffd23f', 110, 16, 1.2); rays(c.x, c.y, '#ffffff', 70, 8, .9); quake(c.x, e.y - 4, BAURA[e.k] || '#ffd23f', 160); for (let i = 0; i < 60; i++) part({ x: c.x + (R() - .5) * 160, y: c.y + (R() - .5) * 200, vx: (R() - .5) * 700, vy: -200 - R() * 500, k: 'sq', s: 2, c: pick([e.c, shade(e.c, -.4), '#ffffff', BAURA[e.k] || '#fff']), max: 1.4, g: 700, drag: .6 }); K.noise(.8, .15, 200); }); }
  // the entrance: the floor shakes, dust rises, lightning shows its shape
  function bossEnter(e) { for (let i = 0; i < 8; i++) later(i * .18, () => { K.shake(4 + i); part({ x: e.x + (R() - .5) * 300, y: e.y - 4, vx: 0, vy: -40, k: 'gring', r0: 2, r1: 30, c: '#8a8098', max: .5 }); });
    later(1.5, () => { K.flash('#ffffff', .6); punch(e, .1); quake(e.x, e.y - 4, BAURA[e.k] || '#ffffff', 150); rays(mc(e).x, mc(e).y, BAURA[e.k] || '#ffffff', 90, 14, .8); K.sfx(55, 1, 'sawtooth', .12, -20); }); }
  /* ---------- pops, banners, cut-ins and the wipe ---------- */
  function pop(x, y, s, c = '#fff', size = 24, o = {}) { if (o.burst) for (const q of POPS) if (q.o.burst && q.t < .5 && Math.abs(q.x - x) < 240 && Math.abs(q.y - y) < 70) y = q.y - 74; POPS.push({ x, y, s, c, size, t: 0, o, life: o.life || (o.burst ? 1.15 : o.dmg ? .9 : 1.05) }); if (POPS.length > 30) POPS.shift(); }
  const banner = (s, c) => { BAN = { s, c, t: 0 }; };
  const cut = (k, d, o = {}) => { CUT = { k, d, t: 0, o }; };
  const wipe = () => { if (!K.bot) WIPE = .42; };
  // a jagged star, for the loud words
  function spiky(g, x, y, r, c, n = 12, rot = 0) { const pts = []; for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU, rr = i % 2 ? r * .62 : r * (1 + (i % 4 === 0 ? .18 : 0)); pts.push([x + Math.cos(a) * rr * 1.5, y + Math.sin(a) * rr * .75]); } poly(g, pts, c, U); }
  function drawPops(g) {
    for (const q of POPS) {
      const f = q.t / q.life; if (f > .8 && Math.floor(q.t * 24) % 2) continue;
      const rise = q.o.burst ? sn(Math.min(1, q.t / .3) * 12) : sn(Math.min(1, q.t / .45) * (q.o.dmg ? 44 : 32) - (q.o.dmg && q.t > .45 ? (q.t - .45) * 20 : 0)), x = sn(q.x), y = sn(q.y - rise), big = q.t < .07 ? 1.45 : q.t < .12 ? 1.15 : 1, px = Math.round(q.size * big / 2) * 2;
      if (q.o.burst) { g.font = HF(px); const w = g.measureText(q.s).width; spiky(g, x, y, w * .42 + 18, INK, 12, q.t * .6); spiky(g, x, y, w * .42 + 12, q.o.burst === 2 ? '#ff5a3a' : '#e8402a', 12, q.t * .6); spiky(g, x, y, w * .42 + 4, q.c, 12, q.t * .6 + .2); tx(g, q.s, x, y + 2, HF(px), INK, 'center', 0); tx(g, q.s, x - 2, y, HF(px), '#ffffff', 'center', 0); continue; }
      tx(g, q.s, x, y, HF(px), q.c, 'center', px >= 20 ? 4 : 3);
    }
  }
  // the hero's face, close up, for the cut-ins
  const bust = () => sprite('bust|' + (S.armor.head ? S.armor.head.r : -1) + (S.armor.body ? S.armor.body.r : -1), 34, 30, x => { x.translate(14, 58); heroArt(x, Object.assign({ bust: 1 }, HPOSE.idle)); });
  function speedLines(g, y0, y1, n, c, seed) { g.fillStyle = c; for (let i = 0; i < n; i++) { const y = sn(lp(y0, y1, ((i * 37 + seed) % n) / n)), w = sn(80 + (i * 53 % 7) * 40), x = sn(((i * 211 + t * 2600) % 1700) - 200); g.fillRect(1280 - x, y, w, U); } }
  function drawBanner(g) { if (!BAN) return; const f = BAN.t, inn = Math.min(1, f / .14), out = f > .62 ? (f - .62) / .18 : 0, x = sn(-1400 * (1 - inn) + 1500 * out), y = 300, v = K.view;
    slabO(g, v.x0 + x - 60, y - 36, v.x1 - v.x0 + 120, 72, P0, .5, BAN.c); slab(g, v.x0 + x - 60, y - 28, v.x1 - v.x0 + 120, 4, shade(BAN.c, -.3), .5); tx(g, BAN.s, 640 + x, y + 2, HF(32), BAN.c, 'center', 4); }
  function drawCut(g) {
    if (!CUT) return; const v = K.view, f = CUT.t / CUT.d, T2 = CUT.t, k = CUT.k, W2 = v.x1 - v.x0;
    if (k === 'more' || k === 'rush') {
      const inn = Math.min(1, T2 / .14), out = f > .82 ? (f - .82) / .18 : 0, dx = sn(-1500 * (1 - inn) + 1700 * out), big = k === 'rush';
      g.fillStyle = `rgba(6,4,10,${big ? .7 : .45})`; g.fillRect(v.x0, v.y0, W2, v.y1 - v.y0);
      if (big) { for (let i = 0; i < 5; i++) { const yy = 120 + i * 110, d2 = sn(Math.max(0, 1 - (T2 - i * .05) / .2) * -1600 * (i % 2 ? -1 : 1)); slabO(g, v.x0 - 100 + d2, yy, W2 + 200, 70, i % 2 ? '#ff6a5a' : '#ffd23f', .6); } }
      const y = big ? 330 : 310, col = big ? '#ffffff' : '#ffb43a'; poly(g, [[v.x0 - 200 + dx, y - 70], [v.x1 + 200 + dx, y - 150], [v.x1 + 200 + dx, y + 70], [v.x0 - 200 + dx, y + 150]], INK, U); poly(g, [[v.x0 - 200 + dx, y - 58], [v.x1 + 200 + dx, y - 138], [v.x1 + 200 + dx, y + 58], [v.x0 - 200 + dx, y + 138]], col, U);
      speedLines(g, y - 110, y + 110, 18, big ? 'rgba(255,90,90,.5)' : 'rgba(255,255,255,.55)', 3);
      const b = bust(), s = big ? 9 : 7, bx = sn(150 + dx + (big ? 40 : 0) + T2 * 30), by = sn(y - b.height * s / 2 - 20); g.imageSmoothingEnabled = false; g.drawImage(b, bx, by, b.width * s, b.height * s);
      const shk = T2 < .5 ? sn((R() - .5) * 8) : 0;
      if (big) { tx(g, 'ALL-IN', 820 + dx + shk, y - 50, HF(56), '#ffd23f', 'center', 6); tx(g, 'RUSH!', 860 + dx - shk, y + 40, HF(72), '#ff5a3a', 'center', 6); }
      else { tx(g, 'ONE MORE!', 800 + dx + shk, y + 4, HF(56), '#ffffff', 'center', 6); if (CUT.o.chain >= 2) tx(g, `CHAIN x${CUT.o.chain}`, 1010 + dx, y + 66, HF(20), '#ffd23f', 'center', 4); }
      return;
    }
    if (k === 'boss') { const inn = Math.min(1, T2 / .3), out = f > .85 ? (f - .85) / .15 : 0, hb = sn(110 * inn * (1 - out));
      g.fillStyle = INK; g.fillRect(v.x0, v.y0, W2, hb - v.y0); g.fillRect(v.x0, 720 - hb, W2, v.y1 - 720 + hb);
      if (T2 > .25 && out < 1) { const dx = sn(-1400 * Math.max(0, 1 - (T2 - .25) / .2) + 1600 * out); slabO(g, v.x0 - 80 + dx, 250, W2 + 160, 150, '#8a1a2a', .35, '#ff5a6a');
        tx(g, `FLOOR ${CUT.o.f} GUARDIAN`, 640 + dx, 286, HF(20), '#ffb43a', 'center', 3); const n = CUT.o.n.toUpperCase(), shown = n.slice(0, Math.floor(Math.max(0, T2 - .45) * 30)); tx(g, shown, 640 + dx, 346, fit(g, n, HF, 44, 1100), '#ffffff', 'center', 5); }
      return; }
    if (k === 'win') { const inn = Math.min(1, T2 / .16), out = f > .8 ? (f - .8) / .2 : 0, dx = sn(-1400 * (1 - inn) + 1500 * out); slabO(g, v.x0 - 60 + dx, 230, W2 + 120, 110, P0, .5, '#ffd23f'); tx(g, 'VICTORY!', 640 + dx, 272, HF(48), '#ffd23f', 'center', 5); if (CUT.o.g != null) tx(g, `+${CUT.o.g} GOLD    +${CUT.o.xp} XP`, 640 + dx, 318, HF(16), '#ffffff', 'center', 3); if (CUT.o.up && T2 > .5) { const d2 = sn(Math.max(0, 1 - (T2 - .5) / .15) * 1400); slabO(g, 340 + d2, 360, 600, 64, '#123a24', .4, '#5cf28a'); tx(g, `LEVEL UP!  LV ${CUT.o.up}  +4 MAX HP`, 650 + d2, 393, HF(18), '#5cf28a', 'center', 3); }
      if (Math.floor(T2 * 20) % 3 === 0 && T2 < .9) uiBurst(640 + (R() - .5) * 700, 280, ['#ffd23f', '#ffffff', '#ffb43a'], 3); return; }
    if (k === 'sleep') { const a = f < .3 ? f / .3 : f > .75 ? (1 - f) / .25 : 1; g.fillStyle = `rgba(8,6,24,${.92 * a})`; g.fillRect(v.x0, v.y0, W2, v.y1 - v.y0); g.globalAlpha = a; icon(g, 'moon', 640, 280, 8); for (let i = 0; i < 3; i++) tx(g, 'Z', 720 + i * 40, sn(250 - i * 40 - T2 * 30), HF(24 + i * 8), '#bfb8ff', 'center', 3); tx(g, f > .55 ? 'A NEW DAY' : 'GOOD NIGHT', 640, 400, HF(28), '#ffd23f', 'center', 4); g.globalAlpha = 1; }
  }
  function drawWipe(g) { if (WIPE <= 0) return; const v = K.view, f = 1 - WIPE / .42; for (let i = 0; i < 6; i++) { const h = (v.y1 - v.y0) / 6 + 8, y = v.y0 + i * (v.y1 - v.y0) / 6, d2 = Math.max(0, Math.min(1, (f - i * .06) / .6)); slab(g, v.x0 - 200 + d2 * (v.x1 - v.x0 + 500), y, v.x1 - v.x0 + 200, h, i % 2 ? '#1e1630' : '#140f1f', .35); } }
