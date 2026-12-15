
  /* ================= cars ================= */
  function makeCar(type, x, y, a, ai) {
    const d = CARS[type];
    return { type, d, x, y, a, vx: 0, vy: 0, v: 0, hp: d.hp, max: d.hp, col: pick(d.cols), ai, driver: null, crew: 0, dead: false, fireT: 0, blood: 0, bloodFront: 0, stuck: 0, rev: 0, horn: 0, seg: null, cruise: rr(160, 230), panic: 0, path: null, pathT: 0, skid: 0, wl: null, wr: null, hitT: 0, dmgMarks: [], siren: !!d.cop, lightT: R() };
  }
  const carFwd = c => [Math.cos(c.a), Math.sin(c.a)];
  // three circles along the car for walls and other cars
  // (out: three reusable [x, y, r] slots to fill instead of new arrays; the hot per-frame callers pass one, so they make no garbage)
  function carCircles(c, out) { const fx = Math.cos(c.a), fy = Math.sin(c.a), h = c.d.len / 2 - c.d.wid / 2, r = c.d.wid / 2;
    if (!out) return [[c.x + fx * h, c.y + fy * h, r], [c.x, c.y, r], [c.x - fx * h, c.y - fy * h, r]];
    const a = out[0], b = out[1], q = out[2]; a[0] = c.x + fx * h; a[1] = c.y + fy * h; a[2] = r; b[0] = c.x; b[1] = c.y; b[2] = r; q[0] = c.x - fx * h; q[1] = c.y - fy * h; q[2] = r; return out; }
  const ccTmp = () => [[0, 0, 0], [0, 0, 0], [0, 0, 0]], CCA = ccTmp(), CCB = ccTmp(), CCE = { x: 0, y: 0 };

  // drive one step: throttle -1..1, steer -1..1
  function driveCar(c, thr, steer, brake, dt) {
    const d = c.d, fx = Math.cos(c.a), fy = Math.sin(c.a), rx = -fy, ry = fx;
    let fwd = c.vx * fx + c.vy * fy, side = c.vx * rx + c.vy * ry;
    if (c.dead) { thr = 0; steer = 0; }
    const ek = c.ai === 'player' && GS ? GS.carK || 1 : 1, maxV = d.maxV * (c.vk || 1) * ek * (c.hp < c.max * .3 ? .75 : 1);   // ek: Hot Engine and the Nitro Can
    if (thr > 0) fwd += (fwd < -5 ? d.acc * 2.2 : d.acc * ek) * thr * dt;
    else if (thr < 0) fwd += (fwd > 5 ? d.acc * 2.4 : d.acc * .7) * thr * dt;
    else fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), 160 * dt);
    if (brake) fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), 340 * dt);
    fwd = cl(fwd, -maxV * .45, maxV); fwd -= fwd * .12 * dt;
    side *= Math.exp(-(brake ? 1.3 : d.grip) * (TH.grip || 1) * dt);   // icy roads in the Snowy City
    c.a += steer * d.turn * dt * cl(fwd / 190, -1, 1) * (brake ? 1.25 : 1);
    c.vx = fx * fwd + rx * side; c.vy = fy * fwd + ry * side; c.v = fwd; c.slide = side;
    c.x += c.vx * dt; c.y += c.vy * dt;
    // tire marks when sliding; red ones after running someone over
    const sk = Math.abs(side) > 150 || (brake && Math.abs(fwd) > 160) || (thr > .5 && fwd < 120 && fwd > 10 && d.acc > 600);
    if (sk && Math.abs(fwd) > 20) tireMarks(c, sk); else { c.wl = c.wr = null; }
    c.blood = Math.max(0, c.blood - Math.abs(fwd) * dt / 900);
    // walls
    let hitV = 0;
    for (let k = 0; k < 3; k++) {
      const cs = carCircles(c, CCA)[k], e = CCE; e.x = cs[0]; e.y = cs[1];
      if (collideCircle(e, cs[2])) { const dx = e.x - cs[0], dy = e.y - cs[1], dl = hyp(dx, dy) || 1, nx = dx / dl, ny = dy / dl, vn = c.vx * nx + c.vy * ny; c.x += dx; c.y += dy; if (vn < 0) { hitV = Math.max(hitV, -vn); c.vx -= nx * vn * 1.35; c.vy -= ny * vn * 1.35; } }
    }
    if (hitV > 170) { damageCar(c, (hitV - 150) * .09, null); if (hitV > 260) { K.shake(c.ai === 'player' ? 6 : 0); crunch(c, hitV); } }
  }
  function tireMarks(c, skid) {
    const [fx, fy] = carFwd(c), rx = -fy, ry = fx, h = c.d.len * .32, w = c.d.wid * .38;
    const L = [c.x - fx * h + rx * w, c.y - fy * h + ry * w], Rr = [c.x - fx * h - rx * w, c.y - fy * h - ry * w];
    const bloody = false, col = bloody ? 'rgba(150,10,15,' + Math.min(.85, c.blood * .5 + .3) + ')' : 'rgba(25,25,30,.35)';
    // marks go down in short segments (every 22px of travel, not every frame): far fewer canvas draws and texture uploads while driving
    const md2 = c.wl ? hyp(c.wl[0] - L[0], c.wl[1] - L[1]) : 99;
    if (md2 >= 22) { if (c.wl && md2 < 60) { const a = c.wl, b = c.wr; stamp((L[0] + a[0]) / 2, (L[1] + a[1]) / 2, 64, g => { g.strokeStyle = col; g.lineWidth = bloody ? 6 : 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(L[0], L[1]); g.moveTo(b[0], b[1]); g.lineTo(Rr[0], Rr[1]); g.stroke(); }); }
    c.wl = L; c.wr = Rr; }
    if (skid && c.ai === 'player' && (GS.skidS -= 1) < 0) { GS.skidS = 6; } if (skid && c.ai === 'player') c.skidT = K.t;
  }
  function crunch(c, v) { if (hyp(c.x - GS.cam.x, c.y - GS.cam.y) < 900) SFX('crash', { x: c.x, y: c.y, v: v / 500 }); }
  function damageCar(c, dmg, src) {
    if (c.dead) return; if (c.ai === 'player') dmg *= (S.up.wheels ? .7 : 1) * (GS.carDmgK || 1); c.hp -= dmg; c.hitT = .1;
    if (c.dmgMarks.length < 6 && R() < dmg / 40) c.dmgMarks.push([rr(-.4, .4), rr(-.35, .35), rr(4, 8)]);
    if (src === GS.pl && c.ai === 'police') addHeat(4, c.x, c.y);
    if (c.hp <= c.max * .15 && c.fireT === 0) { c.fireT = 3.5; c.burnBy = src; }
    if (c.hp <= -c.max * .25) wreckCar(c, src);
  }
  function wreckCar(c, src) {
    if (c.dead || c.ai === 'player' && kitCar(c)) return; c.dead = true; c.fireT = 0; c.hp = 0;
    explode(c.x, c.y, 120, 260, src, true);
    if (c.ai === 'police' && c.driver) { const p = makePerson(c.type === 'swat' ? 'zswat' : 'zcop', c.x, c.y); p.called = true; GS.peds.push(p); killPerson(p, { how: 'boom', a: R() * TAU, src, force: 300 }); }
    c.driver = null; c.crew = 0; c.siren = false;
    if (c === GS.pl.car) { const p = GS.pl; p.car = null; p.x = c.x; p.y = c.y; hurtPlayer(999, 'boom'); }
    if (src === GS.pl) { const cop = c.d.cop && c.ai === 'police'; addMayhem(cop ? 60 : 30, c.x, c.y, cop ? 'COP CAR!' : 'CAR WRECKED'); if (!K.bot) S.stats.cars++; metaWreck(c); }
    c.ai = 'wreck';
  }

  /* ---------- running people over ---------- */
  function carHitsPeople(c) {
    const spd = hyp(c.vx, c.vy); if (spd < 50) return;
    const fx = Math.cos(c.a), fy = Math.sin(c.a), rx = -fy, ry = fx;
    const test = p => {
      const dx = p.x - c.x, dy = p.y - c.y, lf = dx * fx + dy * fy, ls = dx * rx + dy * ry, b = p === GS.pl ? 1 : bigOf(p);
      if (Math.abs(lf) > c.d.len / 2 + 8 * b || Math.abs(ls) > c.d.wid / 2 + 8 * b) return;
      const a = Math.atan2(c.vy, c.vx), src = c.ai === 'player' ? GS.pl : null, rm = src ? upL('ram') : 0, ram = c.d.ram || 1, rk = (1 + .4 * rm) * ram, flat = (300 - 40 * rm) / Math.sqrt(ram);   // rm: the Bull Bar; ram: a heavy truck hits harder
      if (p === GS.pl) { if (spd > 120 && GS.pl.hitCd <= 0) { GS.pl.hitCd = .8; hurtPlayer(spd * .09, 'hit'); GS.pl.kx = Math.cos(a) * spd * .8; GS.pl.ky = Math.sin(a) * spd * .8; } p.x += rx * Math.sign(ls || 1) * 6; p.y += ry * Math.sign(ls || 1) * 6; return; }
      if (p.boss) {   // a boss is like hitting a wall: it hurts it, but it hurts the car too and stops it dead
        if (p.carT > 0) return; p.carT = .5; hurt(p, spd * .5 * rk, { how: 'hit', a, src, force: spd, car: c }); damageCar(c, spd * .12 / ram, null); c.vx *= -.25 / ram; c.vy *= -.25 / ram; if (c.ai === 'player') { K.shake(8); crunch(c, spd); } return;
      }
      const dmg = spd > flat ? 999 : spd * (spd > 150 ? .55 : .2) * rk;
      hurt(p, dmg, { how: spd > flat ? 'flat' : 'hit', a, src, force: spd, car: c });
      if (p.dead) { c.blood = Math.min(3, c.blood + (spd > flat ? 2 : 1)); c.bloodFront = Math.min(1, c.bloodFront + .35); c.vx *= 1 - .06 / ram; c.vy *= 1 - .06 / ram; if (c.ai === 'player') { K.shake(4); SFX('runover', { x: p.x, y: p.y }); } }
      else { p.x += Math.cos(a) * 30 + rx * Math.sign(ls || 1) * 12; p.y += Math.sin(a) * 30 + ry * Math.sign(ls || 1) * 12; p.flash = .15; p.aggro = true; }
    };
    pedsNear(c.x, c.y, c.d.len + 40, test);
    if (!GS.pl.car && !GS.pl.dead) test(GS.pl);
  }

  /* ---------- cars bumping each other ---------- */
  function carCollisions() {
    const cs = GS.cars;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i], b = cs[j], rch = Math.max(80, (a.d.len + b.d.len) / 2 + 8); if (Math.abs(a.x - b.x) > rch || Math.abs(a.y - b.y) > rch) continue;   // rch: a bus or a semi reaches further
      const ca = carCircles(a, CCA), cb = carCircles(b, CCB);
      for (const p of ca) for (const q of cb) {
        const dx = q[0] - p[0], dy = q[1] - p[1], d = hyp(dx, dy), m = p[2] + q[2];
        if (d >= m || d < .01) continue;
        const nx = dx / d, ny = dy / d, ov = m - d, ma = a.dead ? 4 : a.d.mass, mb = b.dead ? 4 : b.d.mass, t = ma + mb;
        a.x -= nx * ov * mb / t; a.y -= ny * ov * mb / t; b.x += nx * ov * ma / t; b.y += ny * ov * ma / t;
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rv < 0) {
          const imp = -1.3 * rv / t; a.vx -= nx * imp * mb; a.vy -= ny * imp * mb; b.vx += nx * imp * ma; b.vy += ny * imp * ma;
          if (-rv > 140) { const dm = (-rv - 120) * .07; damageCar(a, dm * mb / t * 2, b.ai === 'player' ? GS.pl : null); damageCar(b, dm * ma / t * 2, a.ai === 'player' ? GS.pl : null); crunch(a, -rv); if (a.ai === 'player' || b.ai === 'player') K.shake(Math.min(10, -rv / 60)); }
        }
      }
    }
  }

  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

  /* ---------- dead police and SWAT at the wheel ---------- */
  function nearestNode(x, y) { let b = null, bd = 1e9; for (const n of city.nodes) { const d = Math.abs(n.x - x) + Math.abs(n.y - y); if (d < bd) { bd = d; b = n; } } return b; }
  function routeTo(from, to) {
    if (!from || !to) return null; const prev = new Map([[from, null]]), q = [from];
    while (q.length) { const n = q.shift(); if (n === to) break; for (const m of n.nb) if (m && !prev.has(m)) { prev.set(m, n); q.push(m); } }
    if (!prev.has(to)) return null; const path = []; for (let n = to; n; n = prev.get(n)) path.unshift(n); return path;
  }
  // the crew climbs out: dead cops or SWAT, hunting you (or wandering off if the noise has died down)
  function unloadCrew(c, hunt) {
    const [fx, fy] = carFwd(c), kind = c.type === 'swat' ? 'zswat' : 'zcop';
    for (let k = 0; k < c.crew; k++) { const p = makePerson(kind, c.x - fy * (k % 2 ? 30 : -30) - fx * (k > 1 ? 20 : 0), c.y + fx * (k % 2 ? 30 : -30) - fy * (k > 1 ? 20 : 0)); p.aggro = hunt; p.called = true; p.cd = rr(.3, .9); collideCircle(p, 9 * bigOf(p)); GS.peds.push(p); }
    c.crew = 0; c.ai = 'none'; c.driver = null; c.abandoned = true;
  }
  function policeAI(c, dt) {
    const pl = GS.pl, tgt = pl.car || pl;
    if (GS.stars === 0 || pl.dead) { driveCar(c, 0, 0, true, dt); if (Math.abs(c.v) < 40) { c.siren = false; unloadCrew(c, false); } return; }
    const d = hyp(tgt.x - c.x, tgt.y - c.y), see = d < 650 && los(c.x, c.y, tgt.x, tgt.y);
    // close to you on foot (or in a car that has stopped): brake and pile out
    if (c.crew > 0 && d < 230 && (!pl.car || Math.abs(pl.car.v) < 60) && see) { driveCar(c, 0, 0, true, dt); if (Math.abs(c.v) < 40) unloadCrew(c, true); return; }
    let tx, ty;
    if (see) { tx = tgt.x + (pl.car ? pl.car.vx * .35 : 0); ty = tgt.y + (pl.car ? pl.car.vy * .35 : 0); c.path = null; }
    else {
      c.pathT -= dt;
      if (!c.path || c.pathT <= 0) { c.path = routeTo(nearestNode(c.x, c.y), nearestNode(tgt.x, tgt.y)); c.pathT = 1.2; }
      while (c.path && c.path.length > 1 && hyp(c.path[0].x - c.x, c.path[0].y - c.y) < 90) c.path.shift();
      const n = c.path && c.path[0]; if (n) { tx = n.x; ty = n.y; } else { tx = tgt.x; ty = tgt.y; }
    }
    const want = Math.atan2(ty - c.y, tx - c.x);
    // feelers: steer away from walls ahead
    const [fx, fy] = carFwd(c), fl = rayWall(c.x, c.y, Math.cos(c.a - .45), Math.sin(c.a - .45), 120), fr = rayWall(c.x, c.y, Math.cos(c.a + .45), Math.sin(c.a + .45), 120), ff = rayWall(c.x, c.y, fx, fy, 140);
    let steer = cl(angD(c.a, want) * 2.6, -1, 1); if (fl < 70) steer += .8; if (fr < 70) steer -= .8; if (ff < 60) steer += fl > fr ? -.6 : .6;
    if (c.rev > 0) { c.rev -= dt; driveCar(c, -1, -Math.sign(steer || 1), false, dt); return; }
    driveCar(c, 1, cl(steer, -1, 1), Math.abs(angD(c.a, want)) > 1.6 && c.v > 250, dt);
    if (Math.abs(c.v) < 30) c.stuck += dt; else c.stuck = Math.max(0, c.stuck - dt);
    if (c.stuck > 1) { c.stuck = 0; c.rev = .8; }
  }

  /* ---------- cars each frame ---------- */
  function stepCars(dt) {
    for (const c of GS.cars) {
      c.hitT = Math.max(0, c.hitT - dt); c.lightT += dt;
      if (c.fireT > 0) { c.fireT -= dt; if (R() < dt * 14) GS.fire.push({ x: c.x + rr(-12, 12), y: c.y + rr(-10, 10), t: 0, T: .45, r: 12 }); if (c.fireT <= 0) wreckCar(c, c.burnBy); }
      if (!c.dead && c.hp < c.max * .45 && R() < dt * (c.hp < c.max * .25 ? 14 : 5)) GS.smoke.push({ x: c.x + Math.cos(c.a) * c.d.len * .35, y: c.y + Math.sin(c.a) * c.d.len * .35, r: 6, t: 0, T: 1.2, dark: c.hp < c.max * .25 });
      if (c.ai === 'player') continue;   // the player's car is driven from the input
      if (c.ai === 'police') policeAI(c, dt);   // the dead police hunt you down in their cruisers and SWAT trucks
      else driveCar(c, 0, 0, true, dt);   // nobody else is at the wheel: every other car just rolls to a stop
      carHitsPeople(c);
    }
    carCollisions();
  }
