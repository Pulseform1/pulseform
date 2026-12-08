
  /* ================= combat ================= */
  // where a ray from (x, y) along (dx, dy) first meets a circle, or -1
  function rayCircle(x, y, dx, dy, cx, cy, r) {
    const ox = cx - x, oy = cy - y, t = ox * dx + oy * dy; if (t < 0) return -1;
    const px = ox - dx * t, py = oy - dy * t, d2 = px * px + py * py; if (d2 > r * r) return -1;
    return t - Math.sqrt(r * r - d2);
  }
  // an instant bullet: hits the first person, car, barrel or building on its line; the player's better guns
  // pass through several people (w.pierce) before stopping
  function fireBullet(src, x, y, a, dmg, range, byPlayer, fromAir, wid, w) {
    const dx = Math.cos(a), dy = Math.sin(a), pr = byPlayer ? 16 : 11, pierce = (w && w.pierce) || 1;
    let best = fromAir ? range : rayWall(x, y, dx, dy, range), hit = null, hk = 'wall';
    const pl = GS.pl;
    if (!byPlayer && !pl.car && !pl.dead) { const t = rayCircle(x, y, dx, dy, pl.x, pl.y, 11); if (t >= 0 && t < best) { best = t; hit = pl; hk = 'pl'; } }
    for (const c of GS.cars) { if (c === src || (byPlayer && c === pl.car) || Math.abs(c.x - x) > range + 60 || Math.abs(c.y - y) > range + 60) continue; for (const cc of carCircles(c)) { const t = rayCircle(x, y, dx, dy, cc[0], cc[1], cc[2]); if (t >= 0 && t < best) { best = t; hit = c; hk = 'car'; } } }
    for (const o of nearbyProps(x, y, range)) { if (o.dead || (o.k !== 'barrel' && o.k !== 'pump')) continue; const t = rayCircle(x, y, dx, dy, o.x, o.y, o.r); if (t >= 0 && t < best) { best = t; hit = o; hk = 'prop'; } }
    if (byPlayer && GS.heli && !GS.heli.dead) { const h = GS.heli, t = rayCircle(x, y, dx, dy, h.x, h.y - h.z * .25, 34); if (t >= 0 && t < best + 200) { best = Math.min(best, t); hit = h; hk = 'heli'; } }
    // the people on the line before whatever stops it
    const ppl = [];
    pedsNear(x + dx * range / 2, y + dy * range / 2, range / 2 + 20, p => { if (p === src || p.dead) return; const t = rayCircle(x, y, dx, dy, p.x, p.y, pr); if (t >= 0 && t < best) ppl.push([t, p]); });
    ppl.sort((u, v) => u[0] - v[0]);
    if (ppl.length >= pierce) { best = ppl[pierce - 1][0]; hit = ppl[0][1]; hk = 'ped'; ppl.length = pierce; }
    const ex = x + dx * best, ey = y + dy * best;
    GS.tracers.push({ x0: x, y0: y, x1: ex, y1: ey, t: 0, w: (w && w.tw) || wid || 2, c: w && w.tc ? w.tc : byPlayer ? '#fff6a8' : '#ffb0a0' });
    const by = byPlayer ? pl : src;
    for (const [t, p] of ppl) { if (w && w.burn && !p.dead) { p.burn = Math.max(p.burn || 0, w.burn); p.burnBy = by; } hurt(p, dmg, { a, src: by, force: dmg * 6, bullet: true, dist: t, weapon: byPlayer ? pl.weapon : null }); }
    if (w && byPlayer) {
      if (w.xb) explode(ex, ey, w.xb, w.xd, by, false);   // explosive rounds go off where they stop
      if (w.chain && ppl.length) {   // lightning jumps from the first person hit to the nearest others
        let from = ppl[0][1]; const done = new Set([from]);
        for (let n = 0; n < w.chain; n++) {
          let nx = null, nd = 190; pedsNear(from.x, from.y, 190, q => { if (q.dead || done.has(q) || q === pl) return; const d = hyp(q.x - from.x, q.y - from.y); if (d < nd) { nd = d; nx = q; } });
          if (!nx) break; done.add(nx);
          GS.tracers.push({ x0: from.x, y0: from.y, x1: nx.x, y1: nx.y, t: 0, w: 2.2, c: '#bff3ff' });
          sparks(nx.x, nx.y, R() * TAU, 3); hurt(nx, dmg * .75, { a: Math.atan2(nx.y - from.y, nx.x - from.x), src: by, force: 200, bullet: true, weapon: pl.weapon }); from = nx;
        }
      }
    }
    if (hk === 'ped') return ppl[0][1];
    if (hk === 'pl') hurtPlayer(dmg, 'shot', a);
    else if (hk === 'car') { damageCar(hit, dmg * .55, by); sparks(ex, ey, a + Math.PI, 3); if (hit.driver && hit.ai !== 'player' && R() < .08 * dmg / 30 && byPlayer) { // a lucky shot through the window
        hit.panic = 6; } }
    else if (hk === 'prop') propHit(hit, dmg, by);
    else if (hk === 'heli') { hit.hp -= dmg; sparks(ex, ey, a + Math.PI, 3); if (hit.hp <= 0 && !hit.dead) { hit.dead = true; hit.killer = by; addMayhem(150, hit.x, hit.y, 'CHOPPER DOWN!'); } }
    else if (best < range - 1) sparks(ex, ey, a + Math.PI, 2);
    return ppl.length ? ppl[0][1] : hit;
  }
  function nearbyProps(x, y, range) { const out = []; for (const p of city.props) if (Math.abs(p.x - x) < range && Math.abs(p.y - y) < range) out.push(p); return out; }
  function sparks(x, y, a, n) { for (let k = 0; k < n; k++) { const t = a + rr(-.9, .9), s = rr(80, 260); GS.sparks.push({ x, y, vx: Math.cos(t) * s, vy: Math.sin(t) * s, t: 0, T: rr(.12, .25) }); } }
  function propHit(o, dmg, src) { if (o.dead) return; o.hp -= dmg; if (o.hp <= 0) { o.dead = true; o.solid = o.k === 'pump'; GS.pending.push({ t: .12, f: () => explode(o.x, o.y, o.k === 'pump' ? 150 : 110, o.k === 'pump' ? 320 : 240, src, true) }); } }

  /* ---------- hurting people ---------- */
  function hurt(p, dmg, info) {
    if (p.dead) return;
    const k = KINDS[p.kind];
    if (k.armor && info.bullet) dmg *= 1 - k.armor;
    if (k.zombie && info.src === GS.pl && S.up.slayer) dmg *= 1.5;
    p.hp -= dmg; p.flash = .1;
    const a = info.a || 0;
    if (info.bullet) { bleed(p.x, p.y, 4 + Math.floor(dmg / 10), a, 240, .7); if (R() < .5) splat(p.x + Math.cos(a) * 18, p.y + Math.sin(a) * 18, 4, a); }
    if (info.src === GS.pl && !k.zombie) {
      if (k.fight) { p.state = 'fight'; p.hostile = true; }
      else if (p.state !== 'burn') { p.state = 'flee'; p.fleeT = 8; p.fx = GS.pl.x; p.fy = GS.pl.y; }
      if (!K.bot && R() < .5) scream(p);
    }
    if (p.hp <= 0) killPerson(p, info);
  }
  function killPerson(p, info) {
    if (p.dead) return; p.dead = true;
    let how = info.how;
    if (!how) {
      const w = info.weapon, wd = w && WBY[w];
      if (wd && wd.gore) how = wd.gore;
      else if (wd && wd.blast && info.dist < 170) how = 'blast';
      else if (w === 'minigun' && R() < .3) how = 'blast';
      else if (R() < (wd && wd.head ? wd.head : w === 'rifle' ? .4 : w === 'pistol' ? .2 : .12)) how = 'head';
      else how = 'shot';
    }
    goreDeath(p, how, info.a || 0, info.force || 200);
    if (how !== 'burn' && !K.bot && hyp(p.x - GS.cam.x, p.y - GS.cam.y) < 900) { K.noise(.12, .07, 400); K.sfx(140, .1, 'sine', .05, -60); }
    alarm(p.x, p.y, 320, info.src === GS.pl);
    if (info.src === GS.pl) onKill(p, how, info);
    if (info.src !== GS.pl && R() < .3) dropCash(p.x, p.y, ri(3, 11));   // your own kills pay straight into your pocket (onKill)
  }

  /* ---------- explosions ---------- */
  function explode(x, y, r, dmg, src, big) {
    GS.booms.push({ x, y, r, t: 0, T: .55 }); { const me = GS.pl.car || GS.pl; if (hyp(me.x - x, me.y - y) < 600) buzz(big ? 50 : 30); }
    for (let k = 0; k < 14; k++) GS.fire.push({ x: x + rr(-r * .4, r * .4), y: y + rr(-r * .4, r * .4), t: -k * .02, T: rr(.4, .8), r: rr(14, 26) });
    for (let k = 0; k < 8; k++) GS.smoke.push({ x: x + rr(-30, 30), y: y + rr(-30, 30), r: 14, t: -k * .05, T: 1.8, dark: true });
    stamp(x, y, r, g => { g.fillStyle = 'rgba(20,18,16,.55)'; g.beginPath(); for (let k = 0; k <= 14; k++) { const t = k / 14 * TAU, rad = r * (.45 + R() * .2); g.lineTo(x + Math.cos(t) * rad, y + Math.sin(t) * rad); } g.fill(); });
    const cd = hyp(x - GS.cam.x, y - GS.cam.y);
    if (cd < 1100) { K.shake(Math.max(2, (big ? 16 : 10) * (1 - cd / 1100))); K.noise(.6, .22 * (1 - cd / 1400), 120); K.sfx(70, .5, 'sawtooth', .1 * (1 - cd / 1100), -40); if (cd < 400) K.flash('#fff2c0', .25); }
    pedsNear(x, y, r * 1.25, p => {
      const d = hyp(p.x - x, p.y - y), a = Math.atan2(p.y - y, p.x - x);
      if (d < r * .6) hurt(p, dmg, { how: 'boom', a, src, force: dmg, weapon: src === GS.pl ? GS.pl.weapon : null });
      else if (d < r) { hurt(p, dmg * (1 - d / r) + 30, { how: R() < .5 ? 'burn' : 'hit', a, src, force: 400 }); if (!p.dead) { p.burn = 3; p.burnBy = src; } }
      else if (!p.dead) { p.burn = Math.max(p.burn, 1.5); p.burnBy = src; }
    });
    for (const c of GS.cars) { const d = hyp(c.x - x, c.y - y); if (d < r + 30) { const a = Math.atan2(c.y - y, c.x - x), f = (1 - d / (r + 30)); c.vx += Math.cos(a) * 420 * f / c.d.mass; c.vy += Math.sin(a) * 420 * f / c.d.mass; if (!c.dead) damageCar(c, dmg * f * 1.4, src); } }
    for (const o of nearbyProps(x, y, r + 20)) if (!o.dead && (o.k === 'barrel' || o.k === 'pump') && hyp(o.x - x, o.y - y) < r + 10) propHit(o, 999, src);
    const pl = GS.pl; if (!pl.dead) { const pd = hyp((pl.car || pl).x - x, (pl.car || pl).y - y); if (!pl.car && pd < r) hurtPlayer(dmg * (1 - pd / r) * .6, pd < r * .5 ? 'boom' : 'hit', Math.atan2(pl.y - y, pl.x - x)); }
    if (GS.heli && !GS.heli.dead && hyp(GS.heli.x - x, GS.heli.y - y) < r + 30) { GS.heli.hp -= dmg; if (GS.heli.hp <= 0) { GS.heli.dead = true; GS.heli.killer = src; if (src === GS.pl) addMayhem(150, x, y, 'CHOPPER DOWN!'); } }
    alarm(x, y, 650, src === GS.pl);
    if (src === GS.pl && copNear(x, y, 900)) addHeat(2, x, y);
  }

  /* ---------- the player's guns ---------- */
  function playerFire(dt, want) {
    const pl = GS.pl, w = WBY[pl.weapon];
    pl.fireCd -= dt; pl.spin = w.spin ? (want ? Math.min(1, pl.spin + dt * 2.2) : Math.max(0, pl.spin - dt * 2)) : 0;
    if (!want) { pl.trig = false; return; }
    if (!w.auto && pl.trig && !GS.touch) return;   // on touch, holding the stick keeps firing
    if (pl.fireCd > 0) return;
    if (w.spin && pl.spin < .45) { if (R() < .3) K.sfx(200 + pl.spin * 300, .04, 'square', .02); return; }
    const ammo = pl.ammo[w.id];
    if (!(ammo > 0) && !(GS.ramp && GS.ramp.rp.w === w.id)) { pl.trig = true; if (!pl.clickT || K.t - pl.clickT > .4) { pl.clickT = K.t; K.sfx(1800, .02, 'square', .04); toastMsg('Out of ammo: buy more at a gun shop'); } return; }
    pl.trig = true; pl.fireCd = w.rate * (S.up.mags ? .8 : 1);
    if (!GS.ramp || GS.ramp.rp.w !== w.id) pl.ammo[w.id] = ammo - 1;
    const src = pl.car || pl, a = pl.aim, mx = src.x + Math.cos(a) * (pl.car ? pl.car.d.wid / 2 + 6 : 18), my = src.y + Math.sin(a) * (pl.car ? pl.car.d.wid / 2 + 6 : 18);
    pl.recoil = 1;
    if (w.kind === 'hit') {
      const spr = w.spread * (GS.lock && !GS.lock.dead ? .45 : 1);
      for (let k = 0; k < w.pellets; k++) fireBullet(pl, mx, my, a + rr(-spr, spr), w.dmg, w.range * (w.pellets > 1 ? rr(.8, 1) : 1), true, false, w.pellets > 1 ? 1.5 : 2.2, w);
      GS.flashes.push({ x: mx, y: my, a, t: 0, s: w.pellets > 1 ? 1.4 : w.id === 'pistol' ? .8 : w.tw ? 1.3 : 1 });
      gunSound(w); alarm(src.x, src.y, 420, true); if (copNear(src.x, src.y, 650)) addHeat(.1, src.x, src.y);
    } else if (w.kind === 'rocket') {
      GS.rockets.push({ x: mx, y: my, a, t: 0, src: pl, w: w.id }); if (w.shell) { K.noise(.12, .1, 500); K.sfx(220, .12, 'square', .05, -120); } else { K.noise(.3, .1, 300); K.sfx(150, .3, 'sawtooth', .06, 200); } alarm(src.x, src.y, 500, true);
    } else if (w.kind === 'throw') {
      const d = Math.min(w.range, hyp(pl.aimX - src.x, pl.aimY - src.y) || w.range), sp = d * 1.25;
      GS.nades.push({ x: mx, y: my, z: 10, vx: Math.cos(a) * sp + (pl.car ? pl.car.vx : 0), vy: Math.sin(a) * sp + (pl.car ? pl.car.vy : 0), vz: 170, t: 1.5, src: pl }); K.sfx(400, .1, 'triangle', .05, -200);
    } else if (w.kind === 'flame') {
      for (let k = 0; k < 2; k++) { const t = a + rr(-.16, .16), s = rr(380, 460); GS.flames.push({ x: mx, y: my, vx: Math.cos(t) * s + (pl.car ? pl.car.vx : 0), vy: Math.sin(t) * s + (pl.car ? pl.car.vy : 0), t: 0, T: rr(.5, .65), hit: new Set() }); }
      if ((GS.flameS -= 1) < 0) { GS.flameS = 4; K.noise(.12, .05, 900); } alarm(src.x, src.y, 360, true); if (copNear(src.x, src.y, 500)) addHeat(.03, src.x, src.y);
    }
  }
  function gunSound(w) {
    const [f, d] = w.snd; K.noise(d * 1.4, w.pellets > 1 ? .2 : w.id === 'minigun' ? .06 : .11, w.pellets > 1 ? 300 : 900);
    K.sfx(f, d, 'square', .05, -f * .6); if (w.pellets > 1) K.sfx(90, .18, 'sawtooth', .07, -30);
  }
  function stepHoles(dt) {
    if (!GS.holes) return;
    for (let i = GS.holes.length - 1; i >= 0; i--) {
      const h = GS.holes[i]; h.t += dt; const R0 = 330;
      pedsNear(h.x, h.y, R0, p => { if (p.dead || p === GS.pl) return; const dx = h.x - p.x, dy = h.y - p.y, d = Math.max(8, hyp(dx, dy)), f = (1 - d / R0) * 520 + 90; p.x += dx / d * Math.min(d, f * dt); p.y += dy / d * Math.min(d, f * dt); p.state = 'flee'; });
      for (const c of GS.cars) { if (c === GS.pl.car) continue; const dx = h.x - c.x, dy = h.y - c.y, d = hyp(dx, dy); if (d < R0 && d > 10) { c.vx += dx / d * 600 * dt; c.vy += dy / d * 600 * dt; } }
      for (let k = 0; k < 3; k++) { const t = R() * TAU, d = rr(60, 220); GS.sparks.push({ x: h.x + Math.cos(t) * d, y: h.y + Math.sin(t) * d, vx: -Math.cos(t) * d * 3 + Math.sin(t) * 300, vy: -Math.sin(t) * d * 3 - Math.cos(t) * 300, t: 0, T: .3 }); }
      if (R() < dt * 30) GS.smoke.push({ x: h.x + rr(-20, 20), y: h.y + rr(-20, 20), r: 18, t: 0, T: .6, dark: true });
      if (h.t >= h.T) { GS.holes.splice(i, 1); const w = WBY.blackhole; pedsNear(h.x, h.y, 110, p => { if (!p.dead && p !== GS.pl) hurt(p, 9999, { how: 'boom', a: R() * TAU, src: h.src, force: 600, weapon: 'blackhole' }); }); explode(h.x, h.y, w.boomR, w.dmg * .5, h.src, true); K.flash('#b13cff', .35); }
    }
  }
  function stepProjectiles(dt) {
    stepHoles(dt);
    for (let i = GS.rockets.length - 1; i >= 0; i--) {
      const r = GS.rockets[i]; r.t += dt; const sp = 950, dx = Math.cos(r.a), dy = Math.sin(r.a);
      const nx = r.x + dx * sp * dt, ny = r.y + dy * sp * dt; let boom = r.t > 1.3 || tileAt(nx, ny) === BLD;
      if (!boom) pedsNear(nx, ny, 20, p => { boom = true; });
      if (!boom) for (const c of GS.cars) if (c !== r.src.car && hyp(c.x - nx, c.y - ny) < c.d.len / 2) { boom = true; break; }
      if (!boom && GS.heli && !GS.heli.dead && hyp(GS.heli.x - nx, GS.heli.y - GS.heli.z * .25 - ny) < 40) boom = true;
      if (!boom) for (const o of nearbyProps(nx, ny, 30)) if (!o.dead && o.solid && hyp(o.x - nx, o.y - ny) < o.r + 4) boom = true;
      r.x = nx; r.y = ny; if (R() < (r.w === 'launcher' ? .35 : .9)) GS.smoke.push({ x: r.x - dx * 14, y: r.y - dy * 14, r: 5, t: 0, T: .6 });
      if (boom) {
        GS.rockets.splice(i, 1); const rw = WBY[r.w || 'rocket'];
        if (rw.vortex) { GS.holes = GS.holes || []; GS.holes.push({ x: r.x, y: r.y, t: 0, T: 1.6, src: r.src }); K.sfx(70, 1.4, 'sawtooth', .07, -40); continue; }
        explode(r.x, r.y, rw.boomR || 115, rw.dmg, r.src, !rw.shell);
        if (rw.cluster) for (let k = 0; k < rw.cluster; k++) { const t = R() * TAU, d = rr(70, 150), bx = r.x + Math.cos(t) * d, by2 = r.y + Math.sin(t) * d; GS.pending.push({ t: .18 + k * .09, f: () => explode(bx, by2, 75, 160, r.src, false) }); }
        if (rw.id === 'nuke') { K.flash('#fff6d0', .7); K.shake && K.shake(30); for (let k = 0; k < 6; k++) { const t = k / 6 * TAU; GS.pending.push({ t: .15 + k * .05, f: () => explode(r.x + Math.cos(t) * 160, r.y + Math.sin(t) * 160, 110, 300, r.src, true) }); } }
      }
    }
    for (let i = GS.nades.length - 1; i >= 0; i--) {
      const n = GS.nades[i]; n.t -= dt; n.vz -= 600 * dt; n.z += n.vz * dt; if (n.z < 0) { n.z = 0; n.vz *= -.4; n.vx *= .6; n.vy *= .6; }
      const ox = n.x, oy = n.y; n.x += n.vx * dt; n.y += n.vy * dt;
      if (tileAt(n.x, n.y) === BLD) { if (tileAt(n.x, oy) === BLD) n.vx *= -.5; if (tileAt(ox, n.y) === BLD) n.vy *= -.5; n.x = ox; n.y = oy; }
      if (n.t <= 0) { GS.nades.splice(i, 1); explode(n.x, n.y, 125, 320, n.src, false); }
    }
    for (let i = GS.flames.length - 1; i >= 0; i--) {
      const f = GS.flames[i]; f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= Math.pow(.25, dt); f.vy *= Math.pow(.25, dt);
      if (tileAt(f.x, f.y) === BLD || f.t > f.T) { GS.flames.splice(i, 1); continue; }
      const r = 8 + f.t * 40;
      pedsNear(f.x, f.y, r, p => { if (f.hit.has(p)) return; f.hit.add(p); p.burn = Math.max(p.burn, 4.5); p.burnBy = GS.pl; hurt(p, WBY.flamer.dmg, { how: 'burn', a: Math.atan2(f.vy, f.vx), src: GS.pl, weapon: 'flamer' }); });
      for (const c of GS.cars) if (c !== GS.pl.car && !f.hit.has(c) && hyp(c.x - f.x, c.y - f.y) < c.d.len / 2) { f.hit.add(c); damageCar(c, 4, GS.pl); }
      for (const o of nearbyProps(f.x, f.y, 30)) if (!o.dead && o.k === 'barrel' && hyp(o.x - f.x, o.y - f.y) < o.r + r) propHit(o, 6, GS.pl);
    }
    for (let i = GS.pending.length - 1; i >= 0; i--) { const q = GS.pending[i]; q.t -= dt; if (q.t <= 0) { GS.pending.splice(i, 1); q.f(); } }
  }
