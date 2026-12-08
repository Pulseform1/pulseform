
  /* ================= cars ================= */
  function makeCar(type, x, y, a, ai) {
    const d = CARS[type];
    return { type, d, x, y, a, vx: 0, vy: 0, v: 0, hp: d.hp, max: d.hp, col: pick(d.cols), ai, driver: null, crew: 0, dead: false, fireT: 0, blood: 0, bloodFront: 0, stuck: 0, rev: 0, horn: 0, seg: null, cruise: rr(160, 230), panic: 0, path: null, pathT: 0, skid: 0, wl: null, wr: null, hitT: 0, dmgMarks: [], siren: !!d.cop, lightT: R() };
  }
  const carFwd = c => [Math.cos(c.a), Math.sin(c.a)];
  // three circles along the car for walls and other cars
  function carCircles(c) { const [fx, fy] = carFwd(c), h = c.d.len / 2 - c.d.wid / 2, r = c.d.wid / 2; return [[c.x + fx * h, c.y + fy * h, r], [c.x, c.y, r], [c.x - fx * h, c.y - fy * h, r]]; }

  // drive one step: throttle -1..1, steer -1..1
  function driveCar(c, thr, steer, brake, dt) {
    const d = c.d, [fx, fy] = carFwd(c), rx = -fy, ry = fx;
    let fwd = c.vx * fx + c.vy * fy, side = c.vx * rx + c.vy * ry;
    if (c.dead) { thr = 0; steer = 0; }
    const maxV = d.maxV * (c.hp < c.max * .3 ? .75 : 1);
    if (thr > 0) fwd += (fwd < -5 ? d.acc * 2.2 : d.acc) * thr * dt;
    else if (thr < 0) fwd += (fwd > 5 ? d.acc * 2.4 : d.acc * .7) * thr * dt;
    else fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), 160 * dt);
    if (brake) fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), 340 * dt);
    fwd = cl(fwd, -maxV * .45, maxV); fwd -= fwd * .12 * dt;
    side *= Math.exp(-(brake ? 1.3 : d.grip) * dt);
    c.a += steer * d.turn * dt * cl(fwd / 190, -1, 1) * (brake ? 1.25 : 1);
    c.vx = fx * fwd + rx * side; c.vy = fy * fwd + ry * side; c.v = fwd; c.slide = side;
    c.x += c.vx * dt; c.y += c.vy * dt;
    // tire marks when sliding; red ones after running someone over
    const sk = Math.abs(side) > 150 || (brake && Math.abs(fwd) > 160) || (thr > .5 && fwd < 120 && fwd > 10 && d.acc > 600);
    if ((sk || c.blood > 0) && Math.abs(fwd) > 20) tireMarks(c, sk); else { c.wl = c.wr = null; }
    c.blood = Math.max(0, c.blood - Math.abs(fwd) * dt / 900);
    // walls
    let hitV = 0;
    for (let k = 0; k < 3; k++) {
      const cs = carCircles(c)[k], e = { x: cs[0], y: cs[1] };
      if (collideCircle(e, cs[2])) { const dx = e.x - cs[0], dy = e.y - cs[1], dl = hyp(dx, dy) || 1, nx = dx / dl, ny = dy / dl, vn = c.vx * nx + c.vy * ny; c.x += dx; c.y += dy; if (vn < 0) { hitV = Math.max(hitV, -vn); c.vx -= nx * vn * 1.35; c.vy -= ny * vn * 1.35; } }
    }
    if (hitV > 170) { damageCar(c, (hitV - 150) * .09, null); if (hitV > 260) { K.shake(c.ai === 'player' ? 6 : 0); crunch(c, hitV); } }
  }
  function tireMarks(c, skid) {
    const [fx, fy] = carFwd(c), rx = -fy, ry = fx, h = c.d.len * .32, w = c.d.wid * .38;
    const L = [c.x - fx * h + rx * w, c.y - fy * h + ry * w], Rr = [c.x - fx * h - rx * w, c.y - fy * h - ry * w];
    const bloody = c.blood > 0, col = bloody ? 'rgba(150,10,15,' + Math.min(.85, c.blood * .5 + .3) + ')' : 'rgba(25,25,30,.35)';
    if (c.wl && hyp(c.wl[0] - L[0], c.wl[1] - L[1]) < 40) { const a = c.wl, b = c.wr; stamp((L[0] + a[0]) / 2, (L[1] + a[1]) / 2, 40, g => { g.strokeStyle = col; g.lineWidth = bloody ? 6 : 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(L[0], L[1]); g.moveTo(b[0], b[1]); g.lineTo(Rr[0], Rr[1]); g.stroke(); }); }
    c.wl = L; c.wr = Rr;
    if (skid && c.ai === 'player' && (GS.skidS -= 1) < 0) { GS.skidS = 6; K.noise(.08, .03, 2500); }
  }
  function crunch(c, v) { if (hyp(c.x - GS.cam.x, c.y - GS.cam.y) < 900) { K.noise(.12, Math.min(.16, v / 2500), 500); K.sfx(120, .1, 'square', .05, -40); } }
  function damageCar(c, dmg, src) {
    if (c.dead) return; c.hp -= dmg; c.hitT = .1;
    if (c.dmgMarks.length < 6 && R() < dmg / 40) c.dmgMarks.push([rr(-.4, .4), rr(-.35, .35), rr(4, 8)]);
    if (src === GS.pl && c.ai !== 'player') { if (c.d.cop) addHeat(12, c.x, c.y); else if (c.driver) addHeat(2, c.x, c.y); if (c.driver && R() < .5) c.panic = 6; }
    if (c.hp <= c.max * .15 && c.fireT === 0) { c.fireT = 3.5; c.burnBy = src; }
    if (c.hp <= -c.max * .25) wreckCar(c, src);
  }
  function wreckCar(c, src) {
    if (c.dead) return; c.dead = true; c.fireT = 0; c.hp = 0;
    explode(c.x, c.y, 120, 260, src, true);
    if (c.driver && c.ai !== 'player') { const p = makePerson(c.d.cop ? (c.type === 'swat' ? 'swat' : 'cop') : 'civ', c.x, c.y); p.look = c.driver; GS.peds.push(p); killPerson(p, { how: 'boom', a: R() * TAU, src, force: 300 }); }
    c.driver = null; c.crew = 0; c.siren = false;
    if (c === GS.pl.car) { const p = GS.pl; p.car = null; p.x = c.x; p.y = c.y; hurtPlayer(999, 'boom'); }
    if (src === GS.pl) { addMayhem(c.d.cop ? 60 : 30, c.x, c.y, c.d.cop ? 'COP CAR!' : 'CAR WRECKED'); S.stats.cars++; }
    c.ai = 'wreck';
  }

  /* ---------- running people over ---------- */
  function carHitsPeople(c) {
    const spd = hyp(c.vx, c.vy); if (spd < 50) return;
    const [fx, fy] = carFwd(c), rx = -fy, ry = fx, hl = c.d.len / 2 + 8, hw = c.d.wid / 2 + 8;
    const test = p => {
      const dx = p.x - c.x, dy = p.y - c.y, lf = dx * fx + dy * fy, ls = dx * rx + dy * ry;
      if (Math.abs(lf) > hl || Math.abs(ls) > hw) return;
      const a = Math.atan2(c.vy, c.vx), src = c.ai === 'player' ? GS.pl : null;
      if (p === GS.pl) { if (spd > 120 && GS.pl.hitCd <= 0) { GS.pl.hitCd = .8; hurtPlayer(spd * .09, 'hit'); GS.pl.kx = Math.cos(a) * spd * .8; GS.pl.ky = Math.sin(a) * spd * .8; } p.x += rx * Math.sign(ls || 1) * 6; p.y += ry * Math.sign(ls || 1) * 6; return; }
      const dmg = spd > 300 ? 999 : spd * (spd > 150 ? .55 : .2);
      hurt(p, dmg, { how: spd > 300 ? 'flat' : 'hit', a, src, force: spd, car: c });
      if (p.dead) { c.blood = Math.min(3, c.blood + (spd > 300 ? 2 : 1)); c.bloodFront = Math.min(1, c.bloodFront + .35); c.vx *= .94; c.vy *= .94; if (c.ai === 'player') { K.shake(4); K.noise(.15, .12, 300); K.sfx(90, .12, 'sine', .1, -30); } }
      else { p.x += Math.cos(a) * 30 + rx * Math.sign(ls || 1) * 12; p.y += Math.sin(a) * 30 + ry * Math.sign(ls || 1) * 12; p.flash = .15; if (p.state !== 'fight') { p.state = 'flee'; p.fleeT = 5; p.fx = c.x; p.fy = c.y; } }
    };
    pedsNear(c.x, c.y, c.d.len, test);
    if (!GS.pl.car && !GS.pl.dead) test(GS.pl);
  }

  /* ---------- cars bumping each other ---------- */
  function carCollisions() {
    const cs = GS.cars;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i], b = cs[j]; if (Math.abs(a.x - b.x) > 80 || Math.abs(a.y - b.y) > 80) continue;
      const ca = carCircles(a), cb = carCircles(b);
      for (const p of ca) for (const q of cb) {
        const dx = q[0] - p[0], dy = q[1] - p[1], d = hyp(dx, dy), m = p[2] + q[2];
        if (d >= m || d < .01) continue;
        const nx = dx / d, ny = dy / d, ov = m - d, ma = a.dead ? 4 : a.d.mass, mb = b.dead ? 4 : b.d.mass, t = ma + mb;
        a.x -= nx * ov * mb / t; a.y -= ny * ov * mb / t; b.x += nx * ov * ma / t; b.y += ny * ov * ma / t;
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rv < 0) {
          const imp = -1.3 * rv / t; a.vx -= nx * imp * mb; a.vy -= ny * imp * mb; b.vx += nx * imp * ma; b.vy += ny * imp * ma;
          if (-rv > 140) { const dm = (-rv - 120) * .07; damageCar(a, dm * mb / t * 2, b.ai === 'player' ? GS.pl : null); damageCar(b, dm * ma / t * 2, a.ai === 'player' ? GS.pl : null); crunch(a, -rv); if (a.ai === 'player' || b.ai === 'player') K.shake(Math.min(10, -rv / 60)); }
          if (a.ai === 'traffic' && b.ai === 'player' || b.ai === 'traffic' && a.ai === 'player') { const tc = a.ai === 'traffic' ? a : b; tc.horn = .6; if (R() < .3) tc.panic = 5; }
        }
      }
    }
  }

  /* ---------- traffic: lane following on the road network ---------- */
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  // a point in the lane: keeping right, so the offset is the right-hand normal (-dy, dx) (moving east, the lane is south)
  const laneP = (n, d, along) => { const [dx, dy] = DIRS[d]; return [n.x - dy * 32 + dx * along, n.y + dx * 32 + dy * along]; };
  function startSeg(c, from, d) { const to = from.nb[d]; c.seg = { from, to, d, phase: 'seg' }; }
  function trafficAI(c, dt) {
    const s = c.seg; if (!s || !s.to) { driveCar(c, 0, 0, true, dt); return; }
    let tx, ty;
    if (s.phase === 'seg') {
      [tx, ty] = laneP(s.to, s.d, -78);
      if (hyp(tx - c.x, ty - c.y) < 46) {
        const opts = [0, 1, 2, 3].filter(k => k !== (s.d + 2) % 4 && s.to.nb[k]);
        const nd = opts.length ? (opts.includes(s.d) && R() < .55 ? s.d : pick(opts)) : (s.d + 2) % 4;
        s.from = s.to; s.to = s.from.nb[nd]; s.d = nd; s.phase = 'turn';
      }
    }
    if (s.phase === 'turn') { [tx, ty] = laneP(s.from, s.d, 74); if (hyp(tx - c.x, ty - c.y) < 40) s.phase = 'seg'; }
    if (!s.to) { driveCar(c, 0, 0, true, dt); return; }
    const want = Math.atan2(ty - c.y, tx - c.x), steer = cl(angD(c.a, want) * 2.4, -1, 1);
    c.panic = Math.max(0, c.panic - dt);
    let cruise = (s.phase === 'turn' ? 120 : c.cruise) * (c.panic > 0 ? 1.7 : 1), blocked = false;
    // brake for anything in front
    const [fx, fy] = carFwd(c), look = 40 + Math.abs(c.v) * .45;
    const ahead = (x, y, r) => { const dx = x - c.x, dy = y - c.y, f = dx * fx + dy * fy, sd = Math.abs(-dx * fy + dy * fx); return f > 0 && f < c.d.len / 2 + look && sd < c.d.wid / 2 + r; };
    for (const o of GS.cars) if (o !== c && Math.abs(o.x - c.x) < 160 && Math.abs(o.y - c.y) < 160 && ahead(o.x, o.y, o.d.wid / 2)) { blocked = true; if (o.ai === 'player' || o.ai === 'wreck' || o.ai === 'none') c.stuck += dt; break; }
    if (!blocked && c.panic <= 0) pedsNear(c.x + fx * 60, c.y + fy * 60, 70, p => { if (ahead(p.x, p.y, 8)) blocked = true; });
    if (!blocked && !GS.pl.car && !GS.pl.dead && ahead(GS.pl.x, GS.pl.y, 10)) { blocked = true; c.stuck += dt; }
    if (!blocked) c.stuck = Math.max(0, c.stuck - dt * 2);
    if (c.stuck > 1.2 && c.horn <= 0) { c.horn = 2.5; honk(c); }
    c.horn -= dt;
    if (c.stuck > 3.5) { // go around: reverse a little, then carry on
      c.rev = 1; c.stuck = 0;
    }
    if (c.rev > 0) { c.rev -= dt; driveCar(c, -.6, -steer, false, dt); return; }
    const thr = blocked ? 0 : c.v < cruise ? 1 : 0;
    driveCar(c, thr * (c.panic > 0 ? 1 : .7), steer, blocked, dt);
  }
  function honk(c) { if (hyp(c.x - GS.cam.x, c.y - GS.cam.y) < 700 && !K.bot) { K.sfx(420, .25, 'square', .03); K.sfx(530, .25, 'square', .025); } }

  /* ---------- police and SWAT ---------- */
  function nearestNode(x, y) { let b = null, bd = 1e9; for (const n of city.nodes) { const d = Math.abs(n.x - x) + Math.abs(n.y - y); if (d < bd) { bd = d; b = n; } } return b; }
  function routeTo(from, to) {
    if (!from || !to) return null; const prev = new Map([[from, null]]), q = [from];
    while (q.length) { const n = q.shift(); if (n === to) break; for (const m of n.nb) if (m && !prev.has(m)) { prev.set(m, n); q.push(m); } }
    if (!prev.has(to)) return null; const path = []; for (let n = to; n; n = prev.get(n)) path.unshift(n); return path;
  }
  function policeAI(c, dt) {
    const pl = GS.pl, tgt = pl.car || pl;
    if (GS.stars === 0 || pl.dead) { c.siren = false; if (!c.seg) { const n = nearestNode(c.x, c.y); startSeg(c, n, [0, 1, 2, 3].find(k => n.nb[k]) || 0); } c.ai = 'traffic'; return; }
    const d = hyp(tgt.x - c.x, tgt.y - c.y), see = d < 650 && los(c.x, c.y, tgt.x, tgt.y);
    // close to a player on foot (or a stopped car): stop and get out
    if (c.crew > 0 && d < 230 && (!pl.car || Math.abs(pl.car.v) < 60) && see) {
      driveCar(c, 0, 0, true, dt);
      if (Math.abs(c.v) < 40) { const [fx, fy] = carFwd(c); for (let k = 0; k < c.crew; k++) { const p = makePerson(c.type === 'swat' ? 'swat' : 'cop', c.x - fy * (k % 2 ? 30 : -30) - fx * (k > 1 ? 20 : 0), c.y + fx * (k % 2 ? 30 : -30) - fy * (k > 1 ? 20 : 0)); p.state = 'fight'; collideCircle(p, 9); GS.peds.push(p); } c.crew = 0; c.ai = 'none'; c.driver = null; }
      return;
    }
    let tx, ty;
    if (see) { tx = tgt.x + (pl.car ? pl.car.vx * .35 : 0); ty = tgt.y + (pl.car ? pl.car.vy * .35 : 0); c.path = null; }
    else {
      c.pathT -= dt;
      if (!c.path || c.pathT <= 0) { c.path = routeTo(nearestNode(c.x, c.y), nearestNode(tgt.x, tgt.y)); c.pathT = 1.2; }
      while (c.path && c.path.length > 1 && hyp(c.path[0].x - c.x, c.path[0].y - c.y) < 90) c.path.shift();
      const n = c.path && c.path[0]; if (n) { tx = n.x; ty = n.y; } else { tx = tgt.x; ty = tgt.y; }
    }
    let want = Math.atan2(ty - c.y, tx - c.x);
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
      if (c.ai === 'traffic') trafficAI(c, dt);
      else if (c.ai === 'police') policeAI(c, dt);
      else driveCar(c, 0, 0, true, dt);
      carHitsPeople(c);
    }
    carCollisions();
  }

  /* ---------- drawing ---------- */
  function drawCar(g, c) {
    const d = c.d, L = d.len, Wd = d.wid, dead = c.dead;
    g.save(); g.translate(c.x, c.y);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.save(); g.translate(5, 6); g.rotate(c.a); rrect(g, -L / 2, -Wd / 2, L, Wd, 8); g.fill(); g.restore();
    g.rotate(c.a);
    const body = dead ? '#2b2724' : c.type === 'police' ? '#f5f7fa' : c.col;
    // wheels
    g.fillStyle = '#14161c'; for (const sx of [-1, 1]) for (const sy of [-1, 1]) rrect(g, sx * L * .3 - 7, sy * Wd / 2 - 4 + (sy > 0 ? 0 : 0), 14, 8, 3), g.fill();
    g.fillStyle = '#14161c'; rrect(g, -L / 2 - 2, -Wd / 2 - 2, L + 4, Wd + 4, 9); g.fill();
    g.fillStyle = body; rrect(g, -L / 2, -Wd / 2, L, Wd, 8); g.fill();
    if (c.type === 'police' && !dead) { g.fillStyle = '#1f2a44'; g.fillRect(-L * .18, -Wd / 2, L * .36, Wd); g.fillStyle = '#f5f7fa'; g.fillRect(-L * .12, -Wd / 2 + 5, L * .24, Wd - 10); }
    if (d.stripe && !dead) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(-L / 2 + 2, -3, L - 4, 6); }
    if (d.box) { g.fillStyle = dead ? '#221f1c' : shade(body === '#1e2229' ? '#3a3f4c' : body, -.08); rrect(g, -L / 2 + 2, -Wd / 2 + 2, L * .62, Wd - 4, 5); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.stroke(); if (c.type === 'swat' && !dead) txt(g, 'SWAT', -L * .2, 0, HF(10), '#ffffff'); }
    // glass and roof
    const glass = dead ? '#151312' : '#2a3a4f';
    g.fillStyle = glass; rrect(g, L * .08, -Wd / 2 + 4, L * .2, Wd - 8, 4); g.fill();
    if (!d.box) { rrect(g, -L * .32, -Wd / 2 + 5, L * .13, Wd - 10, 3); g.fill(); g.fillStyle = dead ? '#2b2724' : shade(body === '#f5f7fa' ? '#d8dce4' : body, .12); rrect(g, -L * .2, -Wd / 2 + 4, L * .29, Wd - 8, 4); g.fill(); }
    if (d.bed && !dead) { g.fillStyle = shade(body, -.25); rrect(g, -L / 2 + 3, -Wd / 2 + 4, L * .34, Wd - 8, 3); g.fill(); }
    if (!dead) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(L * .1, -Wd / 2 + 6, L * .05, Wd - 12); }
    // lights
    if (!dead) { g.fillStyle = '#fff3b0'; g.fillRect(L / 2 - 4, -Wd / 2 + 3, 4, 6); g.fillRect(L / 2 - 4, Wd / 2 - 9, 4, 6); g.fillStyle = '#d8402e'; g.fillRect(-L / 2, -Wd / 2 + 3, 3, 6); g.fillRect(-L / 2, Wd / 2 - 9, 3, 6); }
    if (d.sign && !dead) { g.fillStyle = '#1f2229'; g.fillRect(-5, -7, 10, 14); g.fillStyle = '#fff'; g.fillRect(-3, -5, 6, 10); }
    if (d.cop && !dead) { const on = c.siren && Math.floor(c.lightT * 8) % 2; g.fillStyle = on ? '#ff2e3a' : '#7a1a20'; g.fillRect(-4, -Wd / 2 + 4, 8, Wd / 2 - 4); g.fillStyle = !on && c.siren ? '#3a8bff' : '#1a2f6a'; g.fillRect(-4, 0, 8, Wd / 2 - 4); if (c.siren) { g.globalAlpha = .25; g.fillStyle = on ? '#ff2e3a' : '#3a8bff'; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill(); g.globalAlpha = 1; } }
    // dents, blood on the bumper, flash when hit
    g.fillStyle = 'rgba(20,20,25,.4)'; for (const m of c.dmgMarks) { g.beginPath(); g.arc(m[0] * L, m[1] * Wd, m[2], 0, TAU); g.fill(); }
    if (c.bloodFront > 0) { g.fillStyle = 'rgba(150,10,15,' + (.5 + c.bloodFront * .4) + ')'; g.beginPath(); g.ellipse(L / 2 - 4, 0, 6, Wd * .4 * c.bloodFront + 3, 0, 0, TAU); g.fill(); for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(L * (.42 - k * .12), (k - 1) * Wd * .25, 2 + c.bloodFront * 2, 0, TAU); g.fill(); } }
    if (c.hitT > 0) { g.globalAlpha = .5; g.fillStyle = '#fff'; rrect(g, -L / 2, -Wd / 2, L, Wd, 8); g.fill(); g.globalAlpha = 1; }
    g.restore();
    if (c.fireT > 0) flames(g, c.x, c.y, 18);
  }

  /* ---------- the police helicopter ---------- */
  function stepHeli(dt) {
    const h = GS.heli; if (!h) return;
    const pl = GS.pl, tgt = pl.car || pl;
    if (h.dead) { h.z -= 160 * dt; h.a += 6 * dt; h.x += h.vx * dt; h.y += h.vy * dt; if (h.z <= 0) { explode(h.x, h.y, 150, 300, h.killer, true); GS.heli = null; } return; }
    if (GS.stars < 4) { h.leave = (h.leave || 0) + dt; }
    const ang = K.t * .5, gx = tgt.x + Math.cos(ang) * 230 + (h.leave ? h.leave * 600 : 0), gy = tgt.y + Math.sin(ang) * 160 - (h.leave ? h.leave * 600 : 0);
    h.vx = lp(h.vx, (gx - h.x) * 1.4, dt * 1.5); h.vy = lp(h.vy, (gy - h.y) * 1.4, dt * 1.5); h.x += h.vx * dt; h.y += h.vy * dt; h.a = Math.atan2(tgt.y - h.y, tgt.x - h.x);
    if (h.leave > 4) { GS.heli = null; return; }
    h.cd -= dt;
    if (h.cd <= 0 && !pl.dead && !h.leave && hyp(tgt.x - h.x, tgt.y - h.y) < 600) {
      h.burst = (h.burst || 0) + 1; h.cd = h.burst % 6 ? .1 : 1.6;
      fireBullet(h, h.x, h.y, h.a + rr(-.12, .12), 7, 700, false, true);
      if (!K.bot) K.sfx(1000, .04, 'square', .03, -500);
    }
    if (!K.bot && R() < dt * 10) K.noise(.05, .012, 120);
  }
  function drawHeli(g) {
    const h = GS.heli; if (!h) return; const z = h.z;
    g.fillStyle = 'rgba(0,0,0,.25)'; g.save(); g.translate(h.x + z * .5, h.y + z * .6); g.rotate(h.a); rrect(g, -30, -13, 60, 26, 12); g.fill(); g.fillRect(-62, -3, 34, 6); g.restore();
    if (!h.dead && GS.stars >= 4) { g.fillStyle = 'rgba(255,255,220,.12)'; g.beginPath(); g.arc((GS.pl.car || GS.pl).x, (GS.pl.car || GS.pl).y, 60, 0, TAU); g.fill(); }
    g.save(); g.translate(h.x, h.y - z * .25); g.rotate(h.a);
    g.fillStyle = '#14161c'; rrect(g, -32, -15, 64, 30, 14); g.fill(); g.fillRect(-66, -4, 40, 8);
    g.fillStyle = h.dead ? '#3a2f2a' : '#2c4f9e'; rrect(g, -30, -13, 60, 26, 12); g.fill(); g.fillStyle = '#f5f7fa'; g.fillRect(-64, -2, 36, 4); g.fillStyle = '#9fd3ff'; rrect(g, 8, -10, 20, 20, 8); g.fill();
    g.rotate(K.t * 30); g.fillStyle = 'rgba(30,30,35,.55)'; g.fillRect(-60, -3, 120, 6); g.fillRect(-3, -60, 6, 120);
    g.restore();
    if (h.dead) flames(g, h.x, h.y - z * .25, 20);
  }
