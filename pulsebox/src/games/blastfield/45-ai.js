  /* ----- VS AI: dogfights and tank battles against computer enemies, offline. Two formats: ENDLESS (waves that keep
     getting harder, three lives, chase a best score) and OBJECTIVES (four set jobs, as many tries as you need, stars for
     how few times you went down). The AI flies and drives with simple kinematics of its own (not the player's physics),
     but shoots with the game's real weapons where it can: its tank shells and missiles are real projectiles, and the
     player's guns, rockets and lock-on missiles hit it like any vehicle. Its machine guns and flak hit by chance. ----- */
  const AIK = {
    air: { n: 'DOGFIGHT', map: 'air', me: 'jet', picks: ['jet', 'ijet', 'prop', 'ajet', 'bjet', 'heli'], tip: 'Dogfight: enemy fighters are coming. Red markers show where they are. Right click fires missiles once locked.' },
    tank: { n: 'TANK BATTLE', map: 'sun', me: 'tank', picks: ['tank', 'ltank', 'htank', 'atank', 'rtank', 'ftank'], tip: 'Tank battle: enemy tanks are rolling in. Red markers show where they are. Keep moving, their shells are real.' },
    strike: { n: 'PLANES VS TANKS', map: 'sun', me: 'ajet', picks: ['ajet', 'jet', 'bjet', 'swing', 'heli', 'prop'], tip: 'Planes vs tanks: you fly, they drive. Rockets and bombs hit hardest. Watch out for the flak tanks.' },
  };
  // the objectives: each step spawns its enemies; kill them all (or last the clock) to move on
  const AIOBJ = {
    air: [
      { d: 'Shoot down 3 enemy fighters', foes: [['prop', .3], ['prop', .3], ['jet', .35]] },
      { d: 'Down the bomber and both escorts', foes: [['bjet', .5, { bomber: 1 }], ['jet', .45], ['jet', .45]] },
      { d: 'Destroy the 2 flak tanks by the airfield', foes: [['ftank', .55, { flak: 1 }], ['ftank', .55, { flak: 1 }]] },
      { d: 'Beat the Ace', foes: [['ijet', 1, { ace: 1, hp: 2.2 }], ['jet', .5]] },
    ],
    tank: [
      { d: 'Destroy 3 light tanks', foes: [['ltank', .3], ['ltank', .3], ['ltank', .35]] },
      { d: 'Take out the 2 rocket tanks', foes: [['rtank', .5, { volley: 3 }], ['rtank', .5, { volley: 3 }]] },
      { d: 'Survive for 60 seconds', survive: 60, foes: [['tank', .45], ['ltank', .45]] },
      { d: 'Destroy the Heavy Tank', foes: [['htank', .9, { hp: 1.6 }], ['ltank', .5], ['ltank', .5]] },
    ],
    strike: [
      { d: 'Destroy 4 tanks in the town', foes: [['ltank', .3], ['ltank', .3], ['ltank', .35], ['tank', .35]] },
      { d: 'Knock out the 3 flak tanks', foes: [['ftank', .45], ['ftank', .45], ['ftank', .5]] },
      { d: 'Stop the rocket tank column', foes: [['rtank', .5, { volley: 3 }], ['rtank', .5, { volley: 3 }], ['rtank', .5, { volley: 3 }], ['tank', .5]] },
      { d: 'Destroy the Heavy Tank and its guards', foes: [['htank', .9, { hp: 2 }], ['ftank', .6], ['ftank', .6], ['tank', .5]] },
    ],
  };
  // the endless waves: how many, what kinds, how sharp
  function aiWave(kind, n) {
    const L = [], cnt = Math.min(6, 1 + Math.floor(n * .7)), sk = Math.min(1, .25 + n * .07);
    if (kind === 'strike') {
      const pl = n < 3 ? ['ltank', 'ltank', 'tank'] : n < 6 ? ['tank', 'ltank', 'rtank', 'ftank'] : ['tank', 'rtank', 'htank', 'ftank', 'ftank'];
      if (n % 5 === 0) L.push(['htank', Math.min(1, sk + .15), { hp: 1.2 + n * .05 }]);
      while (L.length < cnt + 1) L.push([pl[Math.floor(Math.random() * pl.length)], sk]);
      return L;
    }
    const pool = kind === 'air' ? (n < 3 ? ['prop', 'jet'] : n < 6 ? ['jet', 'ijet', 'prop'] : ['jet', 'ijet', 'ajet']) : (n < 3 ? ['ltank', 'ltank', 'tank'] : n < 6 ? ['ltank', 'tank', 'rtank'] : ['tank', 'rtank', 'htank']);
    if (n % 5 === 0) L.push(kind === 'air' ? ['bjet', Math.min(1, sk + .15), { bomber: 1, hp: 1 + n * .05 }] : ['htank', Math.min(1, sk + .15), { hp: 1 + n * .05 }]);
    while (L.length < cnt) L.push([pool[Math.floor(Math.random() * pool.length)], sk]);
    if (kind === 'air' && n >= 4 && n % 2 === 0) L.push(['ftank', sk, { flak: 1 }]);
    return L;
  }
  const isJetT = vt => VEH[vt] && VEH[vt].b === 'jet';
  // a clear, dry, fairly flat spot on the ground between rmin and rmax metres from (cx, cz)
  function aiGround(cx, cz, rmin, rmax) {
    const lim = NX * BS - 24;
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * TAU, r = rmin + Math.random() * (rmax - rmin), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (x < 24 || z < 24 || x > lim || z > lim) continue;
      const gy = topAt(x, z, 80); if (gy < SEA + .6) continue;
      if (solidAt(x, gy + 1.5, z) || solidAt(x, gy + 3, z)) continue;
      let flat = true; for (const [ox, oz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if (Math.abs(topAt(x + ox, z + oz, gy + 4) - gy) > 1.2) flat = false;
      if (flat) return [x, gy, z];
    }
    return null;
  }
  function aiSpawnVeh(vt, sk, opt = {}) {
    const A = G.ai, me = ME.veh || ME, jet = isJetT(vt);
    if (vt === 'ftank') opt.flak = 1;
    let pos;
    if (jet) { const a = Math.random() * TAU, r = 260 + Math.random() * 140; pos = [cl(me.x + Math.cos(a) * r, 40, NX * BS - 40), 0, cl(me.z + Math.sin(a) * r, 40, NX * BS - 40)]; pos[1] = Math.max(topAt(pos[0], pos[2], 120) + 45, (me.y || 60) + (Math.random() - .3) * 40, 55); }
    else pos = aiGround(opt.near ? opt.near[0] : me.x, opt.near ? opt.near[2] : me.z, opt.near ? 20 : 140, opt.near ? 110 : 230) || aiGround(LM.spawn[0], LM.spawn[2], 60, 260);
    if (!pos) return null;
    const yaw = Math.atan2(-(me.x - pos[0]), -(me.z - pos[2]));
    addSpawned({ k: VEH[vt].b, vt, x: pos[0], y: pos[1], z: pos[2], yaw, air: jet ? 1 : 0, by: 'ai', id: G.vehs.length + 1 }, false);
    const v = G.vehs[G.vehs.length - 1]; if (!v || v.vt !== vt) return null;
    if (opt.hp) v.hp = Math.round(vc(v).hp * opt.hp);
    v.ai = Object.assign({ sk, cd: 1 + Math.random() * 2, mcd: 6 + Math.random() * 6, lock: 0, mode: 'attack', mt: 0, side: Math.random() < .5 ? 1 : -1, stuck: 0, rev: 0, sp: jet ? 46 * vq(v, 'spd', 1) * (.85 + sk * .25) : 0 }, opt);
    if (jet) { v.sp = v.ai.sp; v.pitch = 0; v.roll = 0; }
    A.list.push(v);
    return v;
  }
  // the player's own vehicle, made fresh (at the start and after each time they go down)
  function aiGiveMe() {
    const A = G.ai, k = AIK[A.k], vt = A.vt || k.me, b = VEH[vt].b;
    // a clean start: no crash or wreck sequence left over from the last life
    ME.dead = 0; ME.wr = null; ME.crash = null; ME.hp = 100; ME.vx = ME.vy = ME.vz = 0; if (ME.veh && ME.veh.dead) ME.veh = null;
    if (b === 'jet' || b === 'heli') {
      const x = LM.spawn[0], z = LM.spawn[2], y = Math.max(topAt(x, z, 120) + 70, 80);
      addSpawned({ k: b, vt, x, y, z, yaw: 0, air: 1, by: myId, enter: 1, id: G.vehs.length + 1 }, false);
    } else {
      const p = aiGround(LM.spawn[0], LM.spawn[2], 0, 60) || [LM.spawn[0], topAt(LM.spawn[0], LM.spawn[2], 60), LM.spawn[2]];
      addSpawned({ k: b, vt, x: p[0], y: p[1], z: p[2], yaw: 0, air: 0, by: myId, enter: 1, id: G.vehs.length + 1 }, false);
    }
    A.grace = 2.5; A.myV = ME.veh;
  }
  function aiStart(cfg) {
    G.ai = { k: cfg.ai.k, fmt: cfg.ai.fmt, list: [], wave: 0, kills: 0, lives: 3, deaths: 0, step: -1, stepT: 0, survive: 0, brk: 2.5, wasDead: false, rsT: 0, grace: 0, score: 0, warnT: 0, pick: 1, vt: (SV.aiPick || {})[cfg.ai.k] || AIK[cfg.ai.k].me };
    try { document.exitPointerLock(); } catch (e) {}
  }
  // the vehicle picker: at the start and every time the player goes down (the fight waits while it is open)
  function aiChoose(vt) {
    const A = G.ai; if (!A || !A.pick) return;
    A.vt = vt; SV.aiPick = SV.aiPick || {}; SV.aiPick[A.k] = vt; saveNow();
    A.pick = 0; aiGiveMe(); lockNow();
  }
  function aiPick(g) {
    const A = G.ai, V = K.view, th = vehThumbs(), L = AIK[A.k].picks;
    g.fillStyle = 'rgba(6,12,20,.6)'; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); box2(g, 150, 110, 980, 500, .93, 18);
    tx(g, A.deaths ? 'SHOT DOWN: PICK YOUR NEXT RIDE' : 'PICK YOUR RIDE', 640, 150, 28, '#fff');
    tx(g, AIK[A.k].n + (A.fmt === 'endless' ? '  ·  lives left ' + A.lives : ''), 640, 180, 14, GAME.accent);
    L.forEach((vt, i) => {
      const x = 178 + (i % 3) * 314, y = 206 + Math.floor(i / 3) * 176, on = vt === A.vt;
      btn(g, '', x, y, 298, 160, () => aiChoose(vt), { sel: on });
      if (th[vt]) g.drawImage(th[vt], x + 74, y + 6, 150, 100);
      tx(g, (i + 1) + '  ' + VEH[vt].n, x + 149, y + 120, 18, '#fff');
      tx(g, (SPAWND[vt] || '') + '  ·  ' + VEH[vt].hp + ' HP', x + 149, y + 144, 12, '#c6d3e0', 'center', true);
    });
    tx(g, 'Click one or press 1 to ' + L.length + '. Enter takes the lit one.', 640, 586, 13, '#9fb3c8', 'center', true);
    btn(g, 'LEAVE', 1010, 560, 110, 38, () => { if (A.kills > 0) aiFinish(false); else toMenu(); }, { size: 15 });
  }
  const aiAlive = () => G.ai.list.filter(v => !v.dead);
  function aiNext() {
    const A = G.ai;
    if (A.fmt === 'endless') {
      A.wave++; for (const f of aiWave(A.k, A.wave)) aiSpawnVeh(f[0], f[1], Object.assign({}, f[2] || {}));
      toast('WAVE ' + A.wave + (A.wave % 5 === 0 ? ': a big one is coming' : '')); FX.snd('horn');
    } else {
      A.step++; const S = AIOBJ[A.k][A.step]; if (!S) return;
      const near = S.foes.some(f => f[2] && f[2].flak) ? aiGround(LM.spawn[0], LM.spawn[2], 60, 160) : null;
      for (const f of S.foes) aiSpawnVeh(f[0], f[1], Object.assign(near ? { near } : {}, f[2] || {}));
      A.survive = S.survive || 0; toast('OBJECTIVE ' + (A.step + 1) + '/' + AIOBJ[A.k].length + ': ' + S.d); FX.snd('horn');
    }
  }
  function aiTick(dt) {
    const A = G.ai; if (!A || G.over) return;
    if (A.grace > 0) A.grace -= dt;
    // enemies down: score, and wrecks cleared away once they have finished falling apart
    for (const v of A.list) {
      if (v.dead && !v.aiDown) { v.aiDown = 1; A.kills++; const pts = Math.round(100 * (A.fmt === 'endless' ? 1 + A.wave * .1 : 1) * (v.ai.ace || v.ai.bomber || v.vt === 'htank' ? 3 : 1)); A.score += pts; G.score = A.score; G.stat.cash += 25; toast((vc(v).n) + ' destroyed  +' + pts); FX.snd('click'); }
      if (v.dead && v.dead > 1e8 && !v.aiGone) { v.aiGone = 1; v.x = -3000; v.z = -3000; v.y = -400; v.wk = null; }
    }
    // the player going down: a life gone (endless) and a fresh vehicle a moment later
    // down = the pilot or driver died, or their vehicle is gone (a plane breaking up throws them out before it counts as dead)
    const dead = !A.pick && A.myV ? (!!ME.dead || !ME.veh || !!ME.veh.dead) : A.wasDead;
    if (dead && !A.wasDead) { A.deaths++; if (A.fmt === 'endless') A.lives--; }
    A.wasDead = dead;
    // the picker needs a free mouse: let go of it if anything locked it again
    if (A.pick) { if (locked) { try { document.exitPointerLock(); } catch (e) {} } return; }
    // down in any way (dead, riding a burning wreck, thrown out, or the vehicle gone): watch the crash a moment, then pick
    if (ME.dead || ME.wr || !ME.veh || ME.veh.dead) {
      if (A.fmt === 'endless' && A.lives <= 0) { aiFinish(false); return; }
      A.rsT += dt; if (A.rsT > (ME.dead || ME.wr ? 1.6 : .6)) { A.rsT = 0; A.pick = 1; try { document.exitPointerLock(); } catch (e) {} }
    } else A.rsT = 0;
    // between waves (or steps): a short breather, and a patch-up for the player's vehicle
    const left = aiAlive().length;
    if (A.survive > 0) { A.survive -= dt; if (left < 2 && Math.random() < dt * .6) { const S = AIOBJ[A.k][A.step]; const f = S.foes[Math.floor(Math.random() * S.foes.length)]; aiSpawnVeh(f[0], f[1], Object.assign({}, f[2] || {})); } }
    const stepDone = A.step >= 0 || A.wave > 0 ? (A.survive !== 0 ? A.survive <= 0 : left === 0) : true;
    if (stepDone) {
      if (A.survive < 0) { A.survive = 0; for (const v of aiAlive()) { hurtVeh(v, 1e5); } }
      if (A.fmt === 'obj' && A.step >= AIOBJ[A.k].length - 1 && A.step >= 0) { aiFinish(true); return; }
      A.brk -= dt;
      if (A.brk <= 0) { A.brk = 3.5; if (ME.veh && !ME.veh.dead) ME.veh.hp = Math.min(vc(ME.veh).hp, ME.veh.hp + vc(ME.veh).hp * .35); aiNext(); }
    }
    // missile warning
    A.warnT = G.projs.some(p => p.aiM && !p.gone) ? A.warnT + dt : 0;
    if (A.warnT > 0 && Math.floor(A.warnT * 5) !== Math.floor((A.warnT - dt) * 5)) FX.snd('click');
  }
  function aiFinish(win) {
    const A = G.ai; if (!A || G.over) return;
    G.score = A.score;
    if (A.fmt === 'endless') { SV.aiBest = SV.aiBest || {}; const b = SV.aiBest[A.k] || 0; A.newBest = A.score > b; SV.aiBest[A.k] = Math.max(b, A.score); G.stat.cash += A.kills * 40; }
    else if (win) { G.stars = A.deaths === 0 ? 3 : A.deaths <= 2 ? 2 : 1; SV.aiStars = SV.aiStars || {}; SV.aiStars[A.k] = Math.max(SV.aiStars[A.k] || 0, G.stars); G.stat.cash += 600; }
    endRound(win);
  }
  /* ----- how the enemies fly, drive and shoot ----- */
  function aiTgt() { const v = ME.veh; if (v && !v.dead) { const ev = vVel(v); return { x: v.x, y: v.y + (v.k === 'jet' ? 1 : 1.6), z: v.z, vx: ev[0], vy: ev[1], vz: ev[2], air: isAir(v), v }; } if (ME.dead) return null; return { x: ME.x, y: ME.y + 1, z: ME.z, vx: 0, vy: 0, vz: 0, air: false }; }
  // machine guns: a tracer every shot, a hit by chance (better when close, lined up and the AI is sharper)
  function aiGun(v, o, t, err, dmgK) {
    const A = G.ai, d = Math.hypot(t.x - o[0], t.y - o[1], t.z - o[2]), sk = v.ai.sk;
    const p = (.15 + sk * .5) * cl(1 - d / 420, 0, 1) * cl(1 - err / .12, 0, 1) * (A.grace > 0 ? 0 : 1);
    const hit = Math.random() < p, miss = hit ? 0 : 3 + Math.random() * 6;
    const e = [t.x + (Math.random() - .5) * miss * 2, t.y + (Math.random() - .5) * miss, t.z + (Math.random() - .5) * miss * 2];
    FX.tracer(o, e, 3);
    if (hit && t.v) { const dm = 5 * (dmgK || 1); hurtVeh(t.v, dm); partHit(t.v, t.x, t.y, t.z, dm * .01); if (Math.random() < .25) FX.vehCarve(t.v, t.x + (Math.random() - .5), t.y, t.z + (Math.random() - .5), .22); FX.hit({ px: e[0], py: e[1], pz: e[2], nx: 0, ny: 1, nz: 0, y: 0 }, 0); }
    else if (hit) hurtMe(6 * (dmgK || 1), o[0], o[2]);
  }
  function aiStep(v, dt) {
    if (!G.ai || G.over || G.ai.pick) return;
    if (v.k === 'jet') aiJet(v, dt); else if (v.k === 'tank') aiTank(v, dt);
  }
  function aiJet(v, dt) {
    const a = v.ai, t = aiTgt(), cx = LM.spawn[0], cz = LM.spawn[2];
    let d = fwd(v.yaw, v.pitch), want;
    a.mt -= dt; a.cd -= dt; a.mcd -= dt;
    if (t) {
      const dx = t.x - v.x, dy = t.y - v.y, dz = t.z - v.z, dist = Math.hypot(dx, dy, dz) || 1, lt = dist / (a.sp + 90);
      const lx = t.x + t.vx * lt - v.x, ly = t.y + t.vy * lt - v.y, lz = t.z + t.vz * lt - v.z, ll = Math.hypot(lx, ly, lz) || 1;
      const behind = -(dx * d[0] + dy * d[1] + dz * d[2]) / dist, tv = Math.hypot(t.vx, t.vz) || 1, onMyTail = t.air && behind > .6 && dist < 180 && (t.vx * d[0] + t.vz * d[2]) / tv > .5;
      if (a.mt <= 0) { a.mode = onMyTail && Math.random() < .5 + a.sk * .4 ? 'evade' : dist < 45 ? 'extend' : 'attack'; a.mt = a.mode === 'attack' ? .8 : 1.6 + Math.random(); a.side = Math.random() < .5 ? 1 : -1; }
      if (a.bomber) want = [cx + Math.cos(G.t * .05 + v.id) * 200 - v.x, 70 - v.y + topAt(v.x, v.z, 120) * .2, cz + Math.sin(G.t * .05 + v.id) * 200 - v.z];
      else if (a.mode === 'evade') want = [d[0] + -d[2] * a.side * 1.8, d[1] + (Math.random() - .5) * .4, d[2] + d[0] * a.side * 1.8];
      else if (a.mode === 'extend') want = [d[0] - dx / dist * .6, d[1] + .25, d[2] - dz / dist * .6];
      else want = [lx / ll, ly / ll, lz / ll];
      // the guns: lined up and in range
      const err = Math.acos(cl((lx * d[0] + ly * d[1] + lz * d[2]) / ll, -1, 1));
      if (!a.bomber && dist < 360 && err < .1 && a.cd <= 0) { a.cd = .1 + (1 - a.sk) * .08; aiGun(v, [v.x + d[0] * 5, v.y + 1, v.z + d[2] * 5], t, err, 1); if ((a.sh = (a.sh || 0) + 1) % 3 === 0) FX.snd('shot'); }
      // a bomber's gunners shoot all round
      if (a.bomber && dist < 260 && a.cd <= 0) { a.cd = .16; const o = [v.x - d[0] * 6, v.y + 2, v.z - d[2] * 6]; aiGun(v, o, t, 0, .8); }
      // missiles: hold a lock for a moment on a flying target, then fire one that homes in
      if (!a.bomber && t.air && t.v && dist > 90 && dist < 520 && err < .35) a.lock += dt; else a.lock = Math.max(0, a.lock - dt);
      if (a.lock > 1.8 - a.sk * .6 && a.mcd <= 0 && G.ai.grace <= 0) {
        a.mcd = 9 + Math.random() * 7 - a.sk * 3; a.lock = 0; const p = launch('hrocket', [v.x + d[0] * 5, v.y + .6, v.z + d[2] * 5], d, true, [d[0] * a.sp, d[1] * a.sp, d[2] * a.sp]);
        p.src = v.id; p.tg = t.v.id; p.aiM = 1; toast('MISSILE INCOMING: turn hard!'); FX.snd('launch');
      }
    } else want = [cx - v.x, 0, cz - v.z];
    // stay off the ground and inside the play area
    const gy = topAt(v.x, v.z, v.y + 5), ahead = topAt(v.x + d[0] * 60, v.z + d[2] * 60, v.y + 30);
    if (v.y < Math.max(gy, ahead) + 28) want = [want[0], Math.abs(want[1]) + 1.2, want[2]];
    if (v.y > 150) want = [want[0], -.3, want[2]];
    if (Math.hypot(v.x - cx, v.z - cz) > 380) want = [cx - v.x, want[1], cz - v.z];
    const wl = Math.hypot(want[0], want[1], want[2]) || 1, wy = Math.atan2(-want[0] / wl, -want[2] / wl), wp = cl(Math.asin(cl(want[1] / wl, -1, 1)), -.6, .6);
    const turn = (a.bomber ? .35 : .7 + a.sk * .75) * dt, dyaw = cl(angd(wy, v.yaw), -turn, turn);
    v.yaw += dyaw; v.pitch += cl(wp - v.pitch, -turn * .8, turn * .8);
    v.roll = lp(v.roll || 0, cl(-dyaw / Math.max(dt, 1e-3) * .9, -1.2, 1.2), Math.min(1, 4 * dt));
    d = fwd(v.yaw, v.pitch);
    v.x += d[0] * a.sp * dt; v.y += d[1] * a.sp * dt; v.z += d[2] * a.sp * dt;
    v.fv = [d[0] * a.sp, d[1] * a.sp, d[2] * a.sp]; v.vx = v.fv[0]; v.vy = v.fv[1]; v.vz = v.fv[2]; v.sp = a.sp; v.air = true;
    if (v.y < topAt(v.x, v.z, v.y + 2) + .8 || solidAt(v.x + d[0] * 4, v.y + 1, v.z + d[2] * 4)) killVeh(v, 1);
  }
  function aiTank(v, dt) {
    const a = v.ai, t = aiTgt(), SPDk = vq(v, 'spd', 1);
    a.cd -= dt;
    let goal = null, sp = 0;
    const flakT = a.flak && t && t.air;
    if (t && !a.flak) {
      const dx = t.x - v.x, dz = t.z - v.z, dist = Math.hypot(dx, dz) || 1;
      if (dist > 150) { goal = Math.atan2(-dx, -dz); sp = 6.5; }
      else if (dist < 60) { goal = Math.atan2(dx, dz); sp = 4.5; }
      else if (a.los === false) { goal = Math.atan2(-dx, -dz) + a.side * .5; sp = 5.5; }
      else { goal = Math.atan2(-dx, -dz) + a.side * 1.25; sp = 4; }
      sp *= SPDk;
    }
    // driving: turn toward the goal, stop at walls and water, back off when stuck
    if (goal !== null) {
      if (a.rev > 0) { a.rev -= dt; sp = -3.5; }
      v.yaw += cl(angd(goal, v.yaw), -1.1 * dt, 1.1 * dt);
      const f = fwd(v.yaw), s2 = Math.sign(sp) || 1, nx = v.x + f[0] * 3.6 * s2, nz = v.z + f[2] * 3.6 * s2, ng = topAt(nx, nz, v.y + 2.5);
      const blocked = solidAt(nx, v.y + 1.2, nz) || ng - v.y > 1.3 || ng < SEA + .3;
      if (blocked) { sp = 0; a.stuck += dt; v.yaw += a.side * 1.3 * dt; if (a.stuck > 1.6) { a.stuck = 0; a.rev = 1.1; a.side = -a.side; } }
      else { a.stuck = Math.max(0, a.stuck - dt); v.x += f[0] * sp * dt; v.z += f[2] * sp * dt; }
      v.sp = sp;
    } else v.sp = 0;
    const gy = topAt(v.x, v.z, v.y + 2.5); if (gy > SEA - 1) v.y = lp(v.y, gy, Math.min(1, 10 * dt));
    if (!t) return;
    // the gun: lead the target, allow for the shell's drop, swing the turret, fire when lined up
    const mzH = 2.25 * vq(v, 'sc', 1), o0 = [v.x, v.y + mzH, v.z], P = flakT ? null : PROJ.shell;
    const dist = Math.hypot(t.x - o0[0], t.y - o0[1], t.z - o0[2]), tt = P ? dist / P.sp : 0;
    const aim = [t.x + t.vx * tt, t.y + t.vy * tt + (P ? .5 * P.g * tt * tt : 0), t.z + t.vz * tt];
    const w = dirTo(o0, aim), wantT = Math.atan2(-w[0], -w[2]), wantP = Math.asin(cl(w[1], -1, 1));
    v.tur = (v.tur === undefined ? v.yaw : v.tur) + cl(angd(wantT, v.tur === undefined ? v.yaw : v.tur), -1.3 * dt, 1.3 * dt); v.tp = lp(v.tp || 0, cl(wantP, -.15, a.flak ? 1.3 : .6), Math.min(1, 3 * dt));
    const lined = Math.abs(angd(wantT, v.tur)) < .06;
    if (flakT) {
      // flak: bursts near the plane, closer the sharper the gunner
      if (lined && dist < 420 && a.cd <= 0 && G.ai.grace <= 0) {
        a.cd = .7 + Math.random() * .3; const er = 6 + (1 - a.sk) * 22, b = [aim[0] + (Math.random() - .5) * er * 2, aim[1] + (Math.random() - .5) * er, aim[2] + (Math.random() - .5) * er * 2];
        const bd = fwd(v.tur, v.tp), mz = [o0[0] + bd[0] * 3, o0[1] + bd[1] * 3, o0[2] + bd[2] * 3]; FX.tracer(mz, b, 3); FX.boom(b[0], b[1], b[2], 1.4, false); FX.snd('cannon');
        const dd = Math.hypot(b[0] - t.x, b[1] - t.y, b[2] - t.z); if (dd < 10 && t.v) hurtVeh(t.v, 6 + 16 * (1 - dd / 10));
      }
      return;
    }
    if (a.flak) return;
    // can it see the target? (checked a few times a second; with no clear shot it mostly holds fire and moves round the cover)
    a.losT = (a.losT || 0) - dt;
    if (a.losT <= 0) { a.losT = .35 + Math.random() * .2; const h = ray(o0[0], o0[1], o0[2], w[0], w[1], w[2], dist); a.los = !h || h.t > dist - 3; }
    if (lined && !a.los && a.cd <= 0) { if (Math.random() < .25) a.cd = 0; else { a.cd = .6; return; } }
    if (lined && dist < 330 && a.cd <= 0 && G.ai.grace <= 0) {
      const bd = fwd(v.tur, v.tp), mz = [o0[0] + bd[0] * 4.6, o0[1] + bd[1] * 4.6, o0[2] + bd[2] * 4.6], sprd = .006 + (1 - a.sk) * .03;
      const n = a.volley || 1;
      for (let i = 0; i < n; i++) { const dd = [bd[0] + (Math.random() - .5) * sprd * 2, bd[1] + (Math.random() - .5) * sprd, bd[2] + (Math.random() - .5) * sprd * 2], l = Math.hypot(dd[0], dd[1], dd[2]); const p = launch('shell', mz, [dd[0] / l, dd[1] / l, dd[2] / l], true); p.src = v.id; p.tg = 0; }
      FX.mflash(mz, '#ffb060', 2.4); FX.snd('cannon'); v.rec = 1;
      a.cd = (vq(v, 'cd', 2.2) + 1.2) * (1.4 - a.sk * .5) * (n > 1 ? 1.8 : 1) + Math.random();
    }
  }
  /* ----- the HUD: the job at the top, red markers on every enemy, a missile warning ----- */
  function aiHud(g, T) {
    const A = G.ai; if (!A) return;
    box2(g, 410, T, 460, 70, .62);
    const k = AIK[A.k];
    if (A.fmt === 'endless') {
      tx(g, k.n + ' · WAVE ' + Math.max(1, A.wave), 430, T + 20, 17, '#fff', 'left');
      tx(g, '♥'.repeat(Math.max(0, A.lives)) + '♡'.repeat(Math.max(0, 3 - A.lives)), 850, T + 20, 18, '#ff6a5a', 'right');
      tx(g, 'Score ' + A.score.toLocaleString('en-US') + '   ·   enemies left ' + aiAlive().length + '   ·   best ' + ((SV.aiBest && SV.aiBest[A.k]) || 0).toLocaleString('en-US'), 430, T + 50, 14, '#c6d3e0', 'left', true);
    } else {
      const S = AIOBJ[A.k][Math.max(0, A.step)], tot = S ? S.foes.length : 1, left = aiAlive().length;
      tx(g, 'OBJECTIVE ' + Math.max(1, A.step + 1) + '/' + AIOBJ[A.k].length + ': ' + (S ? S.d : ''), 430, T + 20, 15, '#fff', 'left');
      if (A.survive > 0) { bar(g, 430, T + 40, 300, 12, 1 - A.survive / S.survive, '#7be36a'); tx(g, Math.ceil(A.survive) + ' s', 850, T + 46, 16, '#fff', 'right'); }
      else { bar(g, 430, T + 40, 300, 12, S ? 1 - left / Math.max(tot, left) : 0, '#7be36a'); tx(g, 'down ' + A.deaths + 'x', 850, T + 46, 14, '#c6d3e0', 'right', true); }
    }
    if (A.warnT > 0 && Math.floor(A.warnT * 4) % 2 === 0) tx(g, '⚠ MISSILE LOCK ⚠', 640, T + 104, 26, '#ff6a5a');
    // markers: a red box on enemies in view, an arrow at the edge for the rest
    if (!X || !X.camera) return;
    const P3 = X.aiv3 || (X.aiv3 = new THREE.Vector3()), cam = X.camera.position;
    for (const v of A.list) {
      if (v.dead) continue;
      P3.set(v.x, v.y + 2, v.z).project(X.camera); const dist = Math.hypot(v.x - cam.x, v.y - cam.y, v.z - cam.z);
      let sx = 640 + P3.x * 640, sy = 360 - P3.y * 360;
      const on = P3.z < 1 && sx > 20 && sx < 1260 && sy > 20 && sy < 700;
      g.strokeStyle = '#ff6a5a'; g.fillStyle = '#ff6a5a'; g.lineWidth = 2;
      if (on) { const s = cl(900 / dist, 8, 26); g.strokeRect(sx - s, sy - s, s * 2, s * 2); tx(g, Math.round(dist) + ' m', sx, sy + s + 12, 11, '#ffb0a8', 'center', true); }
      else { let dx = P3.x, dy = P3.y; if (P3.z >= 1) { dx = -dx; dy = -dy; } const l = Math.hypot(dx, dy) || 1, ex = 640 + dx / l * 560, ey = 360 - dy / l * 300, an = Math.atan2(-dy, dx); g.save(); g.translate(ex, ey); g.rotate(an); g.beginPath(); g.moveTo(14, 0); g.lineTo(-8, -9); g.lineTo(-8, 9); g.closePath(); g.fill(); g.restore(); }
    }
  }
  /* ----- the menu panel ----- */
  function aiPanel(g, px, pw) {
    box2(g, px, 80, pw, 560, .84); tx(g, 'VS AI', px + 24, 112, 26, '#fff', 'left'); tx(g, 'Fight computer enemies, offline. Pick your vehicle when you start and each time you go down.', px + 24, 138, 13, '#9fb3c8', 'left', true);
    const best = SV.aiBest || {}, st = SV.aiStars || {}, bw = (pw - 58) / 2;
    [['air', '✈ DOGFIGHT', 'Your plane against enemy planes'], ['tank', '▣ TANK BATTLE', 'Your tank against enemy tanks'], ['strike', '✈ PLANES VS TANKS', 'You fly, they drive: bomb and rocket the tanks, dodge the flak']].forEach(([k, n, d], i) => {
      const y = 156 + i * 158; tx(g, n, px + 24, y + 12, 19, '#fff', 'left'); tx(g, d, px + 24, y + 34, 13, '#c6d3e0', 'left', true);
      btn(g, 'ENDLESS', px + 24, y + 48, bw, 84, () => startGame({ mode: 'ai', seed: 7, map: AIK[k].map, ai: { k, fmt: 'endless' } }), { sub: 'Waves that keep coming. 3 lives. Best ' + (best[k] || 0).toLocaleString('en-US') });
      btn(g, 'OBJECTIVES', px + 34 + bw, y + 48, bw, 84, () => startGame({ mode: 'ai', seed: 7, map: AIK[k].map, ai: { k, fmt: 'obj' } }), { sub: '4 jobs. ' + '★'.repeat(st[k] || 0) + '☆'.repeat(3 - (st[k] || 0)) });
    });
  }

