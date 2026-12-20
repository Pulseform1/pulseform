
  /* ================= people ================= */
  // every one of them is dead: green-grey skin, torn clothes, and the uniform they died in (cops, SWAT, bosses)
  function makeLook(kind, b) {
    const k = KINDS[kind], o = b || k;
    return { skin: o.skin || pick(ZSKIN), hair: o.hair || pick(['#2b2b22', '#4a3f2a', '#6b6b5a', '#1a1a1a']), shirt: o.shirt || (kind === 'brute' ? '#4a3a3a' : pick(ZCLOTH)), pants: o.pants || pick(ZCLOTH), cap: o.cap || null, helmet: o.helmet || null, band: null, zombie: true };
  }
  function makePerson(kind, x, y) {
    const k = KINDS[kind];
    return { kind, x, y, a: R() * TAU, mv: R() * TAU, hp: k.hp, max: k.hp, look: kind === 'player' ? null : makeLook(kind), state: 'walk', tx: x, ty: y, t: 0, stuck: 0, cd: rr(.5, 1.5), burn: 0, ph: R() * 6, moving: false, flash: 0, aggro: false };
  }
  const bigOf = p => p.big || KINDS[p.kind].big || 1;
  // people live in 128px buckets, rebuilt every frame, for quick "who is near this point" questions
  // (numeric keys and arrays reused frame to frame, so the rebuild makes no garbage)
  const PB = 128, pbuck = new Map(), pkey = (i, j) => md(j, 4096) * 4096 + md(i, 4096);
  function bucketPeople() {
    for (const a of pbuck.values()) a.length = 0;
    for (const p of GS.peds) { if (p.dead) continue; const k = pkey(Math.floor(p.x / PB), Math.floor(p.y / PB)); let a = pbuck.get(k); if (!a) pbuck.set(k, a = []); a.push(p); }
    if (pbuck.size > 4000) for (const [k, a] of pbuck) if (!a.length) pbuck.delete(k);
  }
  function pedsNear(x, y, r, f) {
    for (let j = Math.floor((y - r) / PB); j <= Math.floor((y + r) / PB); j++) for (let i = Math.floor((x - r) / PB); i <= Math.floor((x + r) / PB); i++) {
      const a = pbuck.get(pkey(i, j)); if (a) for (let n = 0; n < a.length; n++) { const p = a[n]; if (!p.dead && hyp(p.x - x, p.y - y) < r) f(p); }
    }
  }
  // noise (gunfire, blasts) wakes the dead nearby in Zombie Town: they stop wandering and come for you
  function alarm(x, y, r) {
    if (GS.mode !== 'city') return;
    pedsNear(x, y, r, p => { if (!p.aggro) { p.aggro = true; p.groan = 0; } });
  }
  // a random spot to walk to: mostly along the sidewalk, sometimes across the street
  function pickTarget(p) {
    for (let k = 0; k < 8; k++) {
      const a = Math.floor(R() * 4) * Math.PI / 2 + (R() < .2 ? rr(-.6, .6) : 0), d = rr(80, 380), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, t = tileAt(x, y);
      if (walkable(t) || (t === ROAD && R() < .12)) { p.tx = x; p.ty = y; return; }
    }
    p.tx = p.x + rr(-60, 60); p.ty = p.y + rr(-60, 60);
  }
  function stepPerson(p, dt) {
    const k = KINDS[p.kind];
    p.flash = Math.max(0, p.flash - dt); p.cd -= dt; if (p.carT > 0) p.carT -= dt;
    stepZombie(p, k, dt);
  }
  // a zombie: walks (or runs) straight at you, around corners when stuck, and bites when it reaches you. In Zombie
  // Town most of them shuffle about aimlessly until they see you close by or hear you, and give up if you get far away
  function stepZombie(p, k, dt) {
    const pl = GS.pl;
    if (p.burn > 0) { p.burn -= dt; hurt(p, 14 * dt, { how: 'burn', a: p.mv, src: p.burnBy }); if (R() < dt * 6) GS.fire.push({ x: p.x + rr(-6, 6), y: p.y + rr(-6, 6), t: 0, T: .5, r: 10 }); if (p.dead) return; }
    const me = pl.car || pl, dme = hyp(me.x - p.x, me.y - p.y);
    // the dead police have to actually notice you before they hunt or shoot: you must be in the open in front of them
    // (or right next to them, or shooting close by) for a moment. Out of sight, they slowly lose you again.
    let seen = false;
    if (k.law && !pl.dead) {
      seen = dme < 560 && los(p.x, p.y, me.x, me.y);
      const front = Math.abs(angD(p.a, Math.atan2(me.y - p.y, me.x - p.x))) < 1.15, loud = (pl.shotT || 0) > K.t - .6 && dme < 380;
      const was = p.spot || 0;
      p.spot = seen && (front || p.aggro || dme < 120 || loud) ? Math.min(1.4, was + dt * (dme < 200 ? 1.8 : dme < 380 ? 1.1 : .7)) : Math.max(0, was - dt * (seen ? .3 : .7));
      if (was < .6 && p.spot >= .6) p.spotT = K.t;
    }
    if (GS.mode === 'city' && !p.boss) {
      if (!p.aggro && !pl.dead && (k.law ? p.spot >= .6 && dme < 420 : dme < 300 && los(p.x, p.y, me.x, me.y))) p.aggro = true;
      if (p.aggro && (dme > 1300 || pl.dead)) { p.aggro = false; pickTarget(p); }
    } else p.aggro = true;
    const tgt = pl.dead || !p.aggro ? null : me, big = bigOf(p);
    let mx = 0, my = 0, sp = k.sp * (p.spd || 1);
    if (p.boss && tgt) { const r = stepBoss(p, dt, dme); if (r) { mx = r[0]; my = r[1]; sp = r[2]; } }
    else if (tgt) {
      const reach = (pl.car ? pl.car.d.len / 2 + 8 : 20) * big, d = dme;
      p.a = Math.atan2(tgt.y - p.y, tgt.x - p.x);
      // the dead police still remember their guns: in range and in sight they stop and shoot, and only bite up close
      const see = k.gun && d > reach && d < 560 && seen && p.spot >= .6;
      if (see && p.cd <= 0) zombieShoot(p, k, tgt);
      if (see && d < (k.gun === 'smg' ? 300 : 250)) { /* hold still and shoot */ }
      else if (d > reach) {
        let a = p.a; if (p.stuck > .5) a += (p.ph > 3 ? 1 : -1) * 1.3;
        a += Math.sin(K.t * 1.7 + p.ph * 3) * (p.hunt ? .08 : k.sp < 100 ? .35 : .12);   // Endless Waves' hunters barely wander off your line
        mx = Math.cos(a); my = Math.sin(a);
        if (p.stuck > 2.2) p.stuck = 0;
      } else if (p.cd <= 0) bite(p, k);
    } else {
      // wandering: a slow shuffle from spot to spot, with long stops to sway on the spot
      const dx = p.tx - p.x, dy = p.ty - p.y, d = hyp(dx, dy);
      if (d < 10 || p.stuck > 1.2) { p.stuck = 0; pickTarget(p); if (R() < .5) p.wait = rr(1, 4); }
      if (p.wait > 0) p.wait -= dt; else { mx = dx / (d || 1); my = dy / (d || 1); sp = Math.min(sp, 40) * .8; }
      if (mx || my) p.a = Math.atan2(my, mx);
    }
    p.lunge = Math.max(0, (p.lunge || 0) - dt);
    if ((p.groan = (p.groan || rr(2, 6)) - dt) < 0) { p.groan = rr(4, 9); if (!K.bot && hyp(p.x - GS.cam.x, p.y - GS.cam.y) < 700) SFX('groan', { x: p.x, y: p.y, boss: p.boss }); }
    p.moving = mx !== 0 || my !== 0;
    if (p.moving) {
      p.mv = Math.atan2(my, mx);
      const ox = p.x, oy = p.y; p.x += mx * sp * dt; p.y += my * sp * dt; p.ph += sp * dt * .09 / Math.sqrt(big);
      collideCircle(p, 9 * big);
      if (hyp(p.x - ox, p.y - oy) < sp * dt * .3) p.stuck += dt; else p.stuck = Math.max(0, p.stuck - dt);
    }
  }
  function zombieShoot(p, k, tgt) {
    const swat = k.gun === 'smg', pl = GS.pl;
    if (swat) { p.burst = (p.burst || 0) + 1; p.cd = p.burst % 5 ? .14 : rr(1, 1.5); } else p.cd = rr(.8, 1.3);
    const moving = pl.moving || (pl.car && Math.abs(pl.car.v) > 120);
    const err = (swat ? .13 : .16) + (pl.car ? .05 : 0) + (moving ? .07 : 0), a = p.a + rr(-err, err);   // dead hands shake: a little worse than the living police were
    fireBullet(p, p.x + Math.cos(p.a) * 14 * bigOf(p), p.y + Math.sin(p.a) * 14 * bigOf(p), a, swat ? 8 : 9, 620, false);
    if (!K.bot && hyp(p.x - GS.cam.x, p.y - GS.cam.y) < 900) gunShot(swat ? 'smg' : 'pistol', p.x, p.y, false);
  }
  function bite(p, k) {
    const pl = GS.pl; p.cd = k.bcd; p.lunge = .25;
    const dmg = p.bite || k.bite;
    if (pl.car) damageCar(pl.car, dmg * .6, null); else hurtPlayer(dmg, 'hit', Math.atan2(pl.y - p.y, pl.x - p.x));
    SFX('chomp', { x: pl.x, y: pl.y }); SFX('snarl', { x: p.x, y: p.y, boss: p.boss });
  }

  /* ---------- bosses ---------- */
  // abilities fire one at a time from a shared cooldown; each has a wind-up you can see (it stops and shakes, red)
  function stepBoss(p, dt, d) {
    const pl = GS.pl, me = pl.car || pl, k = KINDS.boss, big = bigOf(p), reach = (pl.car ? pl.car.d.len / 2 + 8 : 22) * big * .8;
    p.abT -= dt;
    if (p.act) {   // in the middle of an ability
      const A = p.act; A.t += dt;
      if (A.k === 'charge') {
        if (A.t < .7) { p.a = Math.atan2(me.y - p.y, me.x - p.x); p.flash = .05; return null; }   // wind-up: locks on
        if (A.t > 1.9 || (A.t > .9 && p.stuck > .25)) { p.act = null; return null; }
        if (!A.hit && d < reach + 14) { A.hit = true; const a = Math.atan2(me.y - p.y, me.x - p.x); if (pl.car) damageCar(pl.car, p.bite * 1.5, null); else { hurtPlayer(p.bite * 1.6, 'hit', a); pl.kx += Math.cos(a) * 900; pl.ky += Math.sin(a) * 900; } K.shake(10); SFX('hurt'); SFX('snarl', { x: p.x, y: p.y, boss: true }); }
        return [Math.cos(p.a), Math.sin(p.a), p.sp * 4.2];
      }
      if (A.k === 'slam') {
        if (A.t < .8) { p.flash = .05; return null; }
        p.act = null; const R0 = 170 + 30 * big;
        GS.booms.push({ x: p.x, y: p.y, r: R0 * .7, t: 0, T: .45 }); K.shake(14); SFX('boom', { x: p.x, y: p.y });
        for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; GS.smoke.push({ x: p.x + Math.cos(a) * R0 * .6, y: p.y + Math.sin(a) * R0 * .6, t: 0, T: .9, r: 16, dark: true }); }
        if (d < R0) { const a = Math.atan2(me.y - p.y, me.x - p.x), f = 1 - d / R0 * .5; if (pl.car) { damageCar(pl.car, p.bite * 1.4 * f, null); pl.car.vx += Math.cos(a) * 300; pl.car.vy += Math.sin(a) * 300; } else { hurtPlayer(p.bite * 1.3 * f, 'hit', a); pl.kx += Math.cos(a) * 1100; pl.ky += Math.sin(a) * 1100; } }
        return null;
      }
      if (A.k === 'summon') {
        if (A.t < .9) { p.flash = .05; if (A.t - dt < .05 && !K.bot) SFX('scream', { x: p.x, y: p.y }); return null; }
        p.act = null; const n = 3 + 2 * p.tier;
        for (let i = 0; i < n; i++) { const a = i / n * TAU + R(), r = 60 * big; const z = makePerson('runner', p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); collideCircle(z, 9); z.hp = z.max = Math.round(z.hp * (1 + GS.z.wave * .1)); z.spd = 1 + Math.min(.3, GS.z.wave * .02); z.aggro = true; z.cd = .6; z.minion = p; GS.peds.push(z); }
        banner(p.name + ' CALLS THE DEAD!', '#c070ff', true); return null;
      }
      if (A.k === 'spit') {
        if (A.t < .5) { p.flash = .05; return null; }
        p.act = null; const sh = 1 + Math.min(3, p.tier);
        for (let i = 0; i < sh; i++) {   // lands where you are now, or where you are heading
          const lead = i === 0 ? 0 : .5 * i, tx = me.x + (pl.car ? pl.car.vx : 0) * lead + rr(-40, 40) * i, ty = me.y + (pl.car ? pl.car.vy : 0) * lead + rr(-40, 40) * i;
          GS.spit.push({ x0: p.x, y0: p.y, x1: tx, y1: ty, t: -i * .18, T: .95, by: p });
        }
        SFX('spit', { x: p.x, y: p.y }); return null;
      }
    }
    p.a = Math.atan2(me.y - p.y, me.x - p.x);
    // pick an ability when it is ready and it makes sense from here
    if (p.abT <= 0) {
      const ok = p.ab.filter(a => a === 'charge' ? d > 140 && d < 650 && los(p.x, p.y, me.x, me.y) : a === 'slam' ? d < 200 + 25 * big : a === 'spit' ? d > 120 && d < 700 : a === 'summon' ? GS.peds.filter(q => q.minion === p && !q.dead).length < 4 + 2 * p.tier : false);
      if (ok.length) { const a = pick(ok); p.act = { k: a, t: 0 }; p.abT = p.abCd * rr(.85, 1.15); return null; }
    }
    if (d > reach) { let a = p.a; if (p.stuck > .5) a += (p.ph > 3 ? 1 : -1) * 1.3; if (p.stuck > 2.2) p.stuck = 0; return [Math.cos(a), Math.sin(a), p.sp]; }
    if (p.cd <= 0) bite(p, k);
    return null;
  }
  // a boss made for wave w: the four take turns; each lap (every 4 waves) they come back meaner
  function makeBoss(w, x, y) {
    const i = (w - 1) % BOSSES.length, tier = Math.floor((w - 1) / BOSSES.length), b = BOSSES[i], p = makePerson('boss', x, y);
    p.look = makeLook('boss', b); p.look.bt = b.id; p.bt = b.id; p.tier = tier; p.boss = true;
    p.name = (BOSS_RANK[Math.min(tier, BOSS_RANK.length - 1)] + b.name.replace('THE ', '')).trim(); if (!tier) p.name = b.name;
    p.hp = p.max = Math.round(b.hp * (1 + (w - 1) * .22) * (1 + tier * .35));
    p.sp = b.sp * (1 + Math.min(.6, tier * .12)); p.bite = Math.round(b.bite * (1 + tier * .3)); p.big = b.big * (1 + Math.min(.3, tier * .06)); p.armor = b.armor || 0;
    p.ab = b.ab.slice(); for (let t = 0; t < tier; t++) { const e = BOSS_EXTRA.find(q => !p.ab.includes(q)); if (e) p.ab.push(e); }
    p.pop = p.ab.includes('pop'); p.ab = p.ab.filter(a => a !== 'pop');
    p.abCd = Math.max(2.2, 5.5 - tier * .7); p.abT = 2.5; p.cd = 1; p.aggro = true;
    return p;
  }
  // a puddle of the bloater's acid (it burns whoever stands in it), splashed along heading a
  function acidAt(x, y, r, T, a) { GS.acid.push({ x, y, r, t: 0, T, rot: (a || 0) + rr(-.5, .5), v: (Math.random() * 4) | 0, sd: Math.random() * 10 }); }
  // the splash as a gob hits: droplets thrown out and up, mostly the way it was going
  function slimeBurst(x, y, n, pow, a) {
    for (let k = 0; k < n && GS.slime.length < 160; k++) {
      const dir = a === undefined ? rr(0, TAU) : a + rr(-1.4, 1.4) * (Math.random() < .7 ? .6 : 1.6), sp = rr(80, 330) * pow;
      GS.slime.push({ x, y, z: rr(2, 8), vx: Math.cos(dir) * sp, vy: Math.sin(dir) * sp, vz: rr(140, 420) * Math.sqrt(pow), r: rr(1.6, 4.2) * (pow > 1 ? 1.3 : 1) });
    }
  }
  // the bloater's acid: a blob in the air, then a sizzling green puddle that burns whoever stands in it
  function stepSpit(dt) {
    const pl = GS.pl;
    for (let i = GS.spit.length - 1; i >= 0; i--) {
      const s = GS.spit[i]; s.t += dt; if (s.t < s.T) continue; GS.spit.splice(i, 1);
      const a = Math.atan2(s.y1 - s.y0, s.x1 - s.x0); acidAt(s.x1, s.y1, 58, 4, a); slimeBurst(s.x1, s.y1, 18, 1, a); SFX('sizzle', { x: s.x1, y: s.y1 });
    }
    // flying gobs of slime: they arc, land and leave a little splat of their own (looks only, they do not burn)
    for (let i = GS.slime.length - 1; i >= 0; i--) {
      const d = GS.slime[i]; d.vz -= 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      if (d.z > 0) continue; GS.slime.splice(i, 1);
      if (GS.slimeS.length >= 70) GS.slimeS.shift();
      GS.slimeS.push({ x: d.x, y: d.y, r: d.r * rr(1.5, 2.3), t: 0, T: rr(3, 5), rot: rr(0, TAU), v: (Math.random() * 4) | 0 });
    }
    for (let i = GS.slimeS.length - 1; i >= 0; i--) { const s = GS.slimeS[i]; if ((s.t += dt) > s.T) GS.slimeS.splice(i, 1); }
    for (let i = GS.acid.length - 1; i >= 0; i--) {
      const a = GS.acid[i]; a.t += dt; if (a.t > a.T) { GS.acid.splice(i, 1); continue; }
      if (pl.dead) continue; const me = pl.car || pl;
      if (hyp(me.x - a.x, me.y - a.y) < a.r + (pl.car ? 20 : 4)) { if (pl.car) damageCar(pl.car, 14 * dt, null); else hurtPlayer(16 * dt, 'burn'); }
    }
  }
