
  /* ================= people ================= */
  function makeLook(kind) {
    const k = KINDS[kind];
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
      const k = KINDS[p.kind];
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
  function enemyShoot(p, tgt) {
    const w = WBY[p.gun] || WBY.pistol;
    p.cd = p.kind === 'swat' ? (R() < .25 ? .9 : .13) : p.kind === 'cop' ? rr(.55, .95) : rr(.6, 1.2);
    const err = (p.kind === 'swat' ? .1 : .14) + (tgt.car ? .05 : 0) + (pl_moving() ? .06 : 0), a = p.a + rr(-err, err);
    fireBullet(p, p.x + Math.cos(p.a) * 14, p.y + Math.sin(p.a) * 14, a, p.kind === 'swat' ? 9 : 8, w.range, false);
    if (hyp(p.x - GS.cam.x, p.y - GS.cam.y) < 900) K.sfx(rr(700, 900), .05, 'square', .035, -400);
  }
  const pl_moving = () => GS.pl.moving || (GS.pl.car && Math.abs(GS.pl.car.v) > 120);

  /* ---------- drawing a person from above ---------- */
  function drawPerson(g, p, gunId) {
    const L = p.look, sw = Math.sin(p.ph) * (p.moving ? 1 : 0);
    g.save(); g.translate(p.x, p.y);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(3, 4, 12, 10, 0, 0, TAU); g.fill();
    g.rotate(p.a); g.lineCap = 'round';
    // legs
    for (const s of [-1, 1]) { const f = sw * s * 7; g.fillStyle = '#1f2229'; g.beginPath(); g.ellipse(f, s * 4.5, 6, 4, 0, 0, TAU); g.fill(); g.fillStyle = L.pants; g.beginPath(); g.ellipse(f, s * 4.5, 4.8, 3, 0, 0, TAU); g.fill(); }
    // arms: forward holding a gun, or swinging
    const gun = gunId ? WBY[gunId] : null;
    if (gun) {
      const gl = gun.id === 'pistol' ? 10 : gun.id === 'minigun' ? 22 : gun.id === 'rocket' ? 26 : gun.id === 'grenade' ? 0 : 18;
      g.strokeStyle = '#1f2229'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, -8); g.lineTo(11, -2); g.moveTo(0, 8); g.lineTo(11, 2); g.stroke();
      g.strokeStyle = L.shirt; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -8); g.lineTo(10, -2); g.moveTo(0, 8); g.lineTo(10, 2); g.stroke();
      if (gl) { g.fillStyle = '#14161c'; g.fillRect(8, -3.5, gl + 3, 7); g.fillStyle = gun.col; g.fillRect(9, -2.5, gl + 1, 5); if (gun.id === 'rocket') { g.fillStyle = '#5a7a4a'; g.fillRect(-6, -4.5, 34, 9); g.fillStyle = '#1f2229'; g.fillRect(26, -4.5, 4, 9); } if (gun.id === 'flamer') { g.fillStyle = '#d8402e'; g.beginPath(); g.arc(-7, 0, 5, 0, TAU); g.fill(); } }
      g.fillStyle = L.skin; g.beginPath(); g.arc(11, -2, 3, 0, TAU); g.arc(11, 2, 3, 0, TAU); g.fill();
    } else {
      for (const s of [-1, 1]) { const f = -sw * s * 6; g.strokeStyle = '#1f2229'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, s * 9); g.lineTo(f, s * 11); g.stroke(); g.strokeStyle = L.shirt; g.lineWidth = 4.5; g.beginPath(); g.moveTo(0, s * 9); g.lineTo(f, s * 11); g.stroke(); g.fillStyle = L.skin; g.beginPath(); g.arc(f + 1, s * 11, 2.8, 0, TAU); g.fill(); }
    }
    // body and head
    g.fillStyle = '#1f2229'; g.beginPath(); g.ellipse(0, 0, 8.5, 12.5, 0, 0, TAU); g.fill();
    g.fillStyle = L.shirt; g.beginPath(); g.ellipse(0, 0, 7, 11, 0, 0, TAU); g.fill();
    if (L.band) { g.fillStyle = L.band; g.fillRect(-2, -11, 4, 22); }
    if (p.kind === 'cop') { g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(2, -5, 1.8, 0, TAU); g.fill(); }
    if (p.kind === 'swat') { g.fillStyle = '#2f3540'; rrect(g, -5, -8, 10, 16, 3); g.fill(); }
    if (p.kind === 'player') { g.fillStyle = '#1f2229'; g.fillRect(-1, -10, 2, 20); }
    g.fillStyle = '#1f2229'; g.beginPath(); g.arc(1, 0, 7.6, 0, TAU); g.fill();
    g.fillStyle = L.skin; g.beginPath(); g.arc(1, 0, 6.2, 0, TAU); g.fill();
    const top = L.helmet || L.cap || L.hair; g.fillStyle = top; g.beginPath(); g.arc(-.5, 0, 6.3, Math.PI * .5, Math.PI * 1.5); g.fill();
    if (L.cap || L.helmet) { g.beginPath(); g.ellipse(-.5, 0, 6.5, 6.3, 0, Math.PI * .5, Math.PI * 1.5); g.fill(); if (L.cap) { g.fillRect(3, -4, 5, 8); } }
    if (p.flash > 0) { g.globalAlpha = p.flash * 6; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 9, 13, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
    g.restore();
    if (p.burn > 0 || p.state === 'burn') flames(g, p.x, p.y, 12);
  }
  function flames(g, x, y, s) {
    for (let k = 0; k < 4; k++) { const fx = x + Math.sin(K.t * 17 + k * 2) * s * .5, fy = y - k * s * .25 + Math.cos(K.t * 13 + k) * 3, r = s * (.9 - k * .17); g.fillStyle = k < 2 ? 'rgba(255,120,30,.85)' : 'rgba(255,220,80,.9)'; g.beginPath(); g.arc(fx, fy, r, 0, TAU); g.fill(); }
  }
