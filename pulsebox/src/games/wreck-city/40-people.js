
  /* ================= people ================= */
  function makeLook(kind) {
    const k = KINDS[kind];
    if (k.zombie) return { skin: pick(ZSKIN), hair: pick(['#2b2b22', '#4a3f2a', '#6b6b5a', '#1a1a1a']), shirt: kind === 'brute' ? '#4a3a3a' : pick(ZCLOTH), pants: pick(ZCLOTH), cap: null, helmet: null, band: null, zombie: true };
    return { skin: pick(SKIN), hair: pick(HAIR), shirt: k.shirt || pick(SHIRT), pants: k.pants || pick(PANTS), cap: k.cap || (kind === 'civ' && R() < .15 ? pick(SHIRT) : null), helmet: k.helmet || null, band: k.band || null };
  }
  function makePerson(kind, x, y) {
    const k = KINDS[kind];
    return { kind, x, y, a: R() * TAU, mv: R() * TAU, hp: k.hp, max: k.hp, look: makeLook(kind), state: 'walk', tx: x, ty: y, t: 0, stuck: 0, gun: k.gun || null, cd: rr(.5, 1.5), burn: 0, ph: R() * 6, moving: false, flash: 0, fleeT: 0, fx: 0, fy: 0, hostile: false, scream: 0 };
  }
  // people live in 128px buckets, rebuilt every frame, for quick "who is near this point" questions
  const PB = 128; let pbuck = new Map();
  function bucketPeople() {
    pbuck = new Map();
    for (const p of GS.peds) { if (p.dead) continue; const k = Math.floor(p.x / PB) + ',' + Math.floor(p.y / PB); let a = pbuck.get(k); if (!a) pbuck.set(k, a = []); a.push(p); }
  }
  function pedsNear(x, y, r, f) {
    for (let j = Math.floor((y - r) / PB); j <= Math.floor((y + r) / PB); j++) for (let i = Math.floor((x - r) / PB); i <= Math.floor((x + r) / PB); i++) {
      const a = pbuck.get(i + ',' + j); if (a) for (const p of a) if (!p.dead && hyp(p.x - x, p.y - y) < r) f(p);
    }
  }
  // gunfire, blasts and bodies scare people nearby; anyone who saw it adds to the heat
  function alarm(x, y, r, crime) {
    pedsNear(x, y, r, p => {
        const k = KINDS[p.kind]; if (k.zombie) return;
      if (k.fight && (k.law ? GS.stars > 0 || crime : p.hostile)) return;
      if (p.kind === 'gang' && crime && hyp(GS.pl.x - p.x, GS.pl.y - p.y) < 420 && R() < .6) { p.hostile = true; p.state = 'fight'; return; }
      if (p.state !== 'burn') { p.state = 'flee'; p.fleeT = rr(4, 8); p.fx = x; p.fy = y; if (R() < .35) scream(p); }
    });
  }
  function scream(p) {
    if (K.bot || GS.screams > 3 || hyp(p.x - GS.cam.x, p.y - GS.cam.y) > 900) return; GS.screams++;
    const f = rr(500, 900), d = rr(.25, .5); K.sfx(f, d, 'sawtooth', .025, -f * .45); K.sfx(f * 1.5, d * .8, 'triangle', .02, -f * .6, .02);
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
    const k = KINDS[p.kind], pl = GS.pl;
    p.flash = Math.max(0, p.flash - dt); p.cd -= dt;
    let mx = 0, my = 0, sp = k.sp;
    if (k.zombie) { stepZombie(p, k, dt); return; }
    if (p.burn > 0) { p.burn -= dt; p.state = 'burn'; hurt(p, 14 * dt, { how: 'burn', a: p.mv, src: p.burnBy }); if (R() < dt * 6) GS.fire.push({ x: p.x + rr(-6, 6), y: p.y + rr(-6, 6), t: 0, T: .5, r: 10 }); if (p.dead) return; if (p.burn <= 0) p.state = 'flee'; }
    if (p.state === 'burn') { if (R() < dt * 2) p.mv += rr(-1.5, 1.5); mx = Math.cos(p.mv); my = Math.sin(p.mv); sp = k.run * 1.1; if ((p.scream -= dt) < 0) { scream(p); p.scream = rr(.6, 1.2); } }
    else if (p.state === 'flee') {
      p.fleeT -= dt; const a = Math.atan2(p.y - p.fy, p.x - p.fx) + Math.sin(p.ph + K.t * 2) * .5; mx = Math.cos(a); my = Math.sin(a); sp = k.run;
      if (p.fleeT <= 0) { p.state = 'walk'; pickTarget(p); }
    } else if (p.state === 'fight') {
      const tgt = pl.dead ? null : pl.car || pl, d = tgt ? hyp(tgt.x - p.x, tgt.y - p.y) : 1e9;
      if (!tgt || d > 1500 || (k.law && GS.stars === 0) || (!k.law && !p.hostile)) { p.state = 'walk'; pickTarget(p); }
      else {
        const see = d < 620 && los(p.x, p.y, tgt.x, tgt.y);
        p.a = Math.atan2(tgt.y - p.y, tgt.x - p.x);
        if (!see || d > (p.kind === 'swat' ? 300 : 260)) { mx = Math.cos(p.a); my = Math.sin(p.a); sp = k.run; if (!see && p.stuck > .6) { const s = p.ph > 3 ? 1 : -1; mx = Math.cos(p.a + s * 1.4); my = Math.sin(p.a + s * 1.4); } }
        else if (d < 140) { mx = -Math.cos(p.a) * .6; my = -Math.sin(p.a) * .6; sp = k.sp; }
        if (see && p.cd <= 0) { enemyShoot(p, tgt); }
      }
    } else {
      const dx = p.tx - p.x, dy = p.ty - p.y, d = hyp(dx, dy);
      if (d < 10 || p.stuck > 1.2) { p.stuck = 0; pickTarget(p); if (R() < .3) { p.wait = rr(.5, 2.5); } }
      if (p.wait > 0) p.wait -= dt; else { mx = dx / (d || 1); my = dy / (d || 1); }
      if (k.fight && k.law && GS.stars > 0 && hyp(pl.x - p.x, pl.y - p.y) < 900) p.state = 'fight';
      if (p.hostile) p.state = 'fight';
    }
    p.moving = mx !== 0 || my !== 0;
    if (p.moving) {
      if (p.state !== 'fight') p.a = Math.atan2(my, mx); p.mv = Math.atan2(my, mx);
      const ox = p.x, oy = p.y; p.x += mx * sp * dt; p.y += my * sp * dt; p.ph += sp * dt * .09;
      collideCircle(p, 9);
      if (hyp(p.x - ox, p.y - oy) < sp * dt * .3) p.stuck += dt; else p.stuck = Math.max(0, p.stuck - dt);
      if (p.state === 'flee' && p.stuck > .5) { p.fx = p.x + rr(-100, 100); p.fy = p.y + rr(-100, 100); p.stuck = 0; }
    }
  }
  // a zombie: walks (or runs) straight at you, around corners when stuck, and bites when it reaches you
  function stepZombie(p, k, dt) {
    const pl = GS.pl;
    if (p.burn > 0) { p.burn -= dt; hurt(p, 14 * dt, { how: 'burn', a: p.mv, src: p.burnBy }); if (R() < dt * 6) GS.fire.push({ x: p.x + rr(-6, 6), y: p.y + rr(-6, 6), t: 0, T: .5, r: 10 }); if (p.dead) return; }
    const tgt = pl.dead ? null : pl.car || pl;
    let mx = 0, my = 0, sp = k.sp * (p.spd || 1);
    if (tgt) {
      const reach = (pl.car ? pl.car.d.len / 2 + 8 : 20) * (k.big || 1), d = hyp(tgt.x - p.x, tgt.y - p.y);
      p.a = Math.atan2(tgt.y - p.y, tgt.x - p.x);
      if (d > reach) {
        let a = p.a; if (p.stuck > .5) a += (p.ph > 3 ? 1 : -1) * 1.3;
        a += Math.sin(K.t * 1.7 + p.ph * 3) * (k.sp < 100 ? .35 : .12);
        mx = Math.cos(a); my = Math.sin(a);
        if (p.stuck > 2.2) p.stuck = 0;
      } else if (p.cd <= 0) {
        p.cd = k.bcd; p.lunge = .25;
        if (pl.car) damageCar(pl.car, k.bite * .6, null); else { hurtPlayer(k.bite, 'hit', Math.atan2(pl.y - p.y, pl.x - p.x)); }
        if (!K.bot) K.sfx(rr(110, 160), .18, 'sawtooth', .04, -60);
      }
    }
    p.lunge = Math.max(0, (p.lunge || 0) - dt);
    if ((p.groan = (p.groan || rr(2, 6)) - dt) < 0) { p.groan = rr(4, 9); if (!K.bot && hyp(p.x - GS.cam.x, p.y - GS.cam.y) < 700) K.sfx(rr(70, 110), rr(.5, .9), 'sawtooth', .012, -25); }
    p.moving = mx !== 0 || my !== 0;
    if (p.moving) {
      p.mv = Math.atan2(my, mx);
      const ox = p.x, oy = p.y; p.x += mx * sp * dt; p.y += my * sp * dt; p.ph += sp * dt * .09;
      collideCircle(p, 9 * (k.big || 1));
      if (hyp(p.x - ox, p.y - oy) < sp * dt * .3) p.stuck += dt; else p.stuck = Math.max(0, p.stuck - dt);
    }
  }
  function enemyShoot(p, tgt) {
    const w = WBY[p.gun] || WBY.pistol;
    p.cd = p.kind === 'swat' ? (R() < .25 ? .9 : .13) : p.kind === 'cop' ? rr(.55, .95) : rr(.6, 1.2);
    const err = (p.kind === 'swat' ? .1 : .14) + (tgt.car ? .05 : 0) + (pl_moving() ? .06 : 0), a = p.a + rr(-err, err);
    fireBullet(p, p.x + Math.cos(p.a) * 14, p.y + Math.sin(p.a) * 14, a, p.kind === 'swat' ? 9 : 8, w.range, false);
    if (hyp(p.x - GS.cam.x, p.y - GS.cam.y) < 900) K.sfx(rr(700, 900), .05, 'square', .035, -400);
  }
  const pl_moving = () => GS.pl.moving || (GS.pl.car && Math.abs(GS.pl.car.v) > 120);

