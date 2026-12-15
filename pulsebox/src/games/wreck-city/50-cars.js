  /* ================= cars ================= */
  /* ---------- articulated rigs: a cab and a trailer on a hitch ----------
     The Big Rig's box trailer, the tow truck's hooked wreck and the tractor's hay wagon. c.x, c.y, c.a are the cab's and
     c.d is the cab's own spec (A.cd: its own length, and the semi's tighter turn); CARS[type] stays the whole rig for the
     shop and the HQ. The trailer is c.tp, its angle to the cab: it hangs on the hitch (A.hitch along the cab's centre
     line), its middle A.pin behind it and its wheels A.lt behind it. Its wheels roll and don't slide, so it follows the
     hitch like a real trailer and swings wide through a turn, with a little inertia (c.tw) so it slides out on a hard
     turn or the handbrake. It eases back in line when reversing and stops at A.max (no full jack-knife). Its pose always
     comes from the cab's, so it goes wherever the cab is put (the run start, the endless map's wrap-round). */
  const ART = {
    semi: { cab: 62, turn: 2.05, grip: 6.6, hitch: -23, pin: 35, lt: 55, tl: 78, tw: 34, max: 1.31, ground: 13 },
    towtruck: { cab: 66, hitch: -50, pin: 16, lt: 32, tl: 52, tw: 26, max: 1.25, ground: 4 },
    tractor: { cab: 50, hitch: -29, pin: 34, lt: 36, tl: 40, tw: 30, max: 1.1, ground: 4 },
  };
  for (const k in ART) { const d = CARS[k], A = ART[k]; if (!d) continue; d.art = A; A.type = k; A.rch = -A.hitch + A.pin + A.tl / 2; A.th = A.tl / 2 - A.tw / 2;
    A.cd = Object.assign({}, d, { len: A.cab, turn: A.turn || d.turn, grip: A.grip || d.grip, rch: A.rch }); A.td = { len: A.tl, wid: A.tw, mA: null }; }
  const TRP = { x: 0, y: 0, a: 0, hx: 0, hy: 0 };
  // where an articulated car's trailer is: its middle (x, y), its heading (a) and the hitch (hx, hy)
  function trailerAt(c, o) { o = o || TRP; const A = c.d.art, ta = c.a + (c.tp || 0); o.hx = c.x + Math.cos(c.a) * A.hitch; o.hy = c.y + Math.sin(c.a) * A.hitch; o.a = ta; o.x = o.hx - Math.cos(ta) * A.pin; o.y = o.hy - Math.sin(ta) * A.pin; return o; }
  const TOWC = ['#6a6e78', '#7a5a3a', '#4a5a6a', '#8a3a2a', '#5a6a4a', '#9a8a6a'];   // the wrecks a tow truck has on its hook
  function makeCar(type, x, y, a, ai) {
    const d = CARS[type].art ? CARS[type].art.cd : CARS[type];
    const c = { type, d, x, y, a, vx: 0, vy: 0, v: 0, hp: d.hp, max: d.hp, col: pick(d.cols), ai, driver: null, crew: 0, dead: false, fireT: 0, blood: 0, bloodFront: 0, stuck: 0, rev: 0, horn: 0, seg: null, cruise: rr(160, 230), panic: 0, path: null, pathT: 0, skid: 0, wl: null, wr: null, hitT: 0, dmgMarks: [], siren: !!d.cop, lightT: R() };
    if (d.art) { c.tp = 0; c.tw = 0; c.tvx = 0; c.tvy = 0; c.tcol = pick(TOWC); }
    return c;
  }
  const carFwd = c => [Math.cos(c.a), Math.sin(c.a)];
  const carR = c => c.d.rch || c.d.len / 2;   // how far a car reaches from its middle (a rig's trailer reaches further)
  // three circles along the car for walls and other cars (and three more along an articulated car's trailer)
  // (out: six reusable [x, y, r] slots to fill instead of new arrays; the hot per-frame callers pass one, so they make no garbage)
  function carCircles(c, out) { const fx = Math.cos(c.a), fy = Math.sin(c.a), h = c.d.len / 2 - c.d.wid / 2, r = c.d.wid / 2, A = c.d.art;
    if (!out) { const o = [[c.x + fx * h, c.y + fy * h, r], [c.x, c.y, r], [c.x - fx * h, c.y - fy * h, r]]; if (A) { const P = trailerAt(c), tx = Math.cos(P.a) * A.th, ty = Math.sin(P.a) * A.th; o.push([P.x + tx, P.y + ty, A.tw / 2], [P.x, P.y, A.tw / 2], [P.x - tx, P.y - ty, A.tw / 2]); } return o; }
    const a = out[0], b = out[1], q = out[2]; a[0] = c.x + fx * h; a[1] = c.y + fy * h; a[2] = r; b[0] = c.x; b[1] = c.y; b[2] = r; q[0] = c.x - fx * h; q[1] = c.y - fy * h; q[2] = r;
    if (!A) return out.t3;
    const P = trailerAt(c), tx = Math.cos(P.a) * A.th, ty = Math.sin(P.a) * A.th, tr = A.tw / 2, d = out[3], e = out[4], f = out[5];
    d[0] = P.x + tx; d[1] = P.y + ty; d[2] = tr; e[0] = P.x; e[1] = P.y; e[2] = tr; f[0] = P.x - tx; f[1] = P.y - ty; f[2] = tr; return out; }
  // is (x, y) on the car (or on its trailer)? for rockets and flames
  function inCar(c, x, y) {
    if (hyp(c.x - x, c.y - y) < c.d.len / 2) return true; const A = c.d.art; if (!A) return false;
    const P = trailerAt(c), ux = Math.cos(P.a), uy = Math.sin(P.a), dx = x - P.x, dy = y - P.y; return Math.abs(dx * ux + dy * uy) < A.tl / 2 && Math.abs(dy * ux - dx * uy) < A.tw / 2;
  }
  const ccTmp = () => { const o = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]; o.t3 = o.slice(0, 3); return o; }, CCA = ccTmp(), CCB = ccTmp(), CCE = { x: 0, y: 0 };

  // push the trailer's circle s behind the hitch by (dx, dy): the part across the trailer mostly turns it on the hitch
  // (more so the further back it is), the rest moves the whole rig and takes the cab's speed into the wall with it
  function pushTrailer(c, A, s, dx, dy) {
    const ta = c.a + c.tp, ux = Math.cos(ta), uy = Math.sin(ta), nx = -uy, ny = ux, pn = dx * nx + dy * ny, pu = dx * ux + dy * uy;
    const tp = cl(c.tp - pn * s / (s + 30) / s, -A.max, A.max), turned = -(tp - c.tp) * s; c.tp = tp; c.tw *= .5;
    const mx = ux * pu + nx * (pn - turned), my = uy * pu + ny * (pn - turned), ml = hyp(mx, my);
    c.x += mx; c.y += my;
    if (ml > .01) { const qx = mx / ml, qy = my / ml, vn = c.vx * qx + c.vy * qy; if (vn < 0) { c.vx -= qx * vn; c.vy -= qy * vn; } }
  }
  // the trailer swings after the hitch (see ART above); returns how hard it hit a wall
  function stepTrailer(c, A, hx0, hy0, ta0, tx0, ty0, w, brake, dt) {
    const P = trailerAt(c), ax = hx0 - Math.cos(ta0) * A.lt, ay = hy0 - Math.sin(ta0) * A.lt;   // where its wheels were
    const wk = angD(ta0, Math.atan2(P.hy - ay, P.hx - ax)) / dt, lat = Math.abs(c.v * w);   // they roll on toward the hitch
    const g = (brake && Math.abs(c.v) > 60 ? 1.1 : 7 / (1 + Math.max(0, lat - 220) / 260)) * (A.slide || 1) * (TH.grip || 1);   // grip: it slides out (and fishtails) on a hard turn, the handbrake or ice
    c.tw += (wk - c.tw) * Math.min(1, g * dt);
    let tp = angD(c.a, ta0 + c.tw * dt);
    if (c.v < -5) tp -= tp * Math.min(1, -c.v / A.lt * 1.15 * dt);   // reversing: a real trailer folds up; this one eases back in line
    tp = cl(tp, -A.max, A.max); c.tw = angD(ta0, c.a + tp) / dt; c.tp = tp;
    trailerAt(c); c.tvx = (TRP.x - tx0) / dt; c.tvy = (TRP.y - ty0) / dt;
    // walls: three circles along it; a wall turns it on the hitch or stops the rig, never lets it through
    let hitV = 0;
    for (let it = 0; it < 2; it++) {
      let hit = false;
      for (let k = -1; k <= 1; k++) {
        trailerAt(c); const off = k * A.th, px = TRP.x + Math.cos(TRP.a) * off, py = TRP.y + Math.sin(TRP.a) * off, e = CCE; e.x = px; e.y = py;
        if (!collideCircle(e, A.tw / 2)) continue;
        const dx = e.x - px, dy = e.y - py, dl = hyp(dx, dy); if (dl < .01) continue; hit = true;
        const vn = (c.tvx * dx + c.tvy * dy) / dl; if (vn < 0) hitV = Math.max(hitV, -vn);
        pushTrailer(c, A, A.pin - off, dx, dy);
      }
      if (!hit) break;
      carWalls(c);   // the cab, if the trailer pushed it into something
    }
    return hitV;
  }
  // the cab's three circles against buildings; returns how hard it hit
  function carWalls(c) {
    let hitV = 0;
    for (let k = 0; k < 3; k++) {
      const cs = carCircles(c, CCA)[k], e = CCE; e.x = cs[0]; e.y = cs[1];
      if (collideCircle(e, cs[2])) { const dx = e.x - cs[0], dy = e.y - cs[1], dl = hyp(dx, dy) || 1, nx = dx / dl, ny = dy / dl, vn = c.vx * nx + c.vy * ny; c.x += dx; c.y += dy; if (vn < 0) { hitV = Math.max(hitV, -vn); c.vx -= nx * vn * 1.35; c.vy -= ny * vn * 1.35; } }
    }
    return hitV;
  }

  // drive one step: throttle -1..1, steer -1..1
  function driveCar(c, thr, steer, brake, dt) {
    const d = c.d, fx = Math.cos(c.a), fy = Math.sin(c.a), rx = -fy, ry = fx, A = d.art, a0 = c.a;
    let hx0 = 0, hy0 = 0, ta0 = 0, tx0 = 0, ty0 = 0; if (A) { trailerAt(c); hx0 = TRP.hx; hy0 = TRP.hy; ta0 = TRP.a; tx0 = TRP.x; ty0 = TRP.y; }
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
    let hitV = carWalls(c);
    if (A && dt > 0) hitV = Math.max(hitV, stepTrailer(c, A, hx0, hy0, ta0, tx0, ty0, angD(a0, c.a) / dt, brake, dt));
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
  // HB: the box doing the hitting (the car, or an articulated car's trailer swinging through them), set before hbTest runs
  const HB = { c: null, x: 0, y: 0, fx: 0, fy: 0, hl: 0, hw: 0, vx: 0, vy: 0, spd: 0 };
  function hbTest(p) {
    const c = HB.c, spd = HB.spd, fx = HB.fx, fy = HB.fy, rx = -fy, ry = fx;
    const dx = p.x - HB.x, dy = p.y - HB.y, lf = dx * fx + dy * fy, ls = dx * rx + dy * ry, b = p === GS.pl ? 1 : bigOf(p);
    if (Math.abs(lf) > HB.hl + 8 * b || Math.abs(ls) > HB.hw + 8 * b) return;
    const a = Math.atan2(HB.vy, HB.vx), src = c.ai === 'player' ? GS.pl : null, rm = src ? upL('ram') : 0, ram = c.d.ram || 1, rk = (1 + .4 * rm) * ram, flat = (300 - 40 * rm) / Math.sqrt(ram);   // rm: the Bull Bar; ram: a heavy truck hits harder
    if (p === GS.pl) { if (spd > 120 && GS.pl.hitCd <= 0) { GS.pl.hitCd = .8; hurtPlayer(spd * .09, 'hit'); GS.pl.kx = Math.cos(a) * spd * .8; GS.pl.ky = Math.sin(a) * spd * .8; } p.x += rx * Math.sign(ls || 1) * 6; p.y += ry * Math.sign(ls || 1) * 6; return; }
    if (p.boss) {   // a boss is like hitting a wall: it hurts it, but it hurts the car too and stops it dead
      if (p.carT > 0) return; p.carT = .5; hurt(p, spd * .5 * rk, { how: 'hit', a, src, force: spd, car: c }); damageCar(c, spd * .12 / ram, null); if (HB.cab) { c.vx *= -.25 / ram; c.vy *= -.25 / ram; } else c.tw *= -.3; if (c.ai === 'player') { K.shake(8); crunch(c, spd); } return;
    }
    const dmg = spd > flat ? 999 : spd * (spd > 150 ? .55 : .2) * rk;
    hurt(p, dmg, { how: spd > flat ? 'flat' : 'hit', a, src, force: spd, car: c });
    if (p.dead) { c.blood = Math.min(3, c.blood + (spd > flat ? 2 : 1)); c.bloodFront = Math.min(1, c.bloodFront + .35); c.vx *= 1 - .06 / ram; c.vy *= 1 - .06 / ram; if (c.ai === 'player') { K.shake(4); SFX('runover', { x: p.x, y: p.y }); } }
    else { p.x += Math.cos(a) * 30 + rx * Math.sign(ls || 1) * 12; p.y += Math.sin(a) * 30 + ry * Math.sign(ls || 1) * 12; p.flash = .15; p.aggro = true; }
  }
  function carHitsPeople(c) {
    const spd = hyp(c.vx, c.vy), A = c.d.art, pOn = !GS.pl.car && !GS.pl.dead;
    if (spd >= 50) {
      HB.c = c; HB.cab = true; HB.x = c.x; HB.y = c.y; HB.fx = Math.cos(c.a); HB.fy = Math.sin(c.a); HB.hl = c.d.len / 2; HB.hw = c.d.wid / 2; HB.vx = c.vx; HB.vy = c.vy; HB.spd = spd;
      pedsNear(c.x, c.y, c.d.len + 40, hbTest); if (pOn) hbTest(GS.pl);
    }
    // the trailer: it runs them over too, and a trailer swinging out wide through a turn bowls them over
    if (A && !c.dead) { const ts = hyp(c.tvx, c.tvy); if (ts >= 50) { const P = trailerAt(c);
      HB.c = c; HB.cab = false; HB.x = P.x; HB.y = P.y; HB.fx = Math.cos(P.a); HB.fy = Math.sin(P.a); HB.hl = A.tl / 2; HB.hw = A.tw / 2; HB.vx = c.tvx; HB.vy = c.tvy; HB.spd = ts;
      pedsNear(P.x, P.y, A.tl / 2 + 60, hbTest); if (pOn) hbTest(GS.pl); } }
  }

  /* ---------- cars bumping each other ---------- */
  function carCollisions() {
    const cs = GS.cars;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i], b = cs[j], rch = Math.max(80, carR(a) + carR(b) + 8); if (Math.abs(a.x - b.x) > rch || Math.abs(a.y - b.y) > rch) continue;   // rch: a bus or a semi reaches further
      const ca = carCircles(a, CCA), cb = carCircles(b, CCB);
      for (let u = 0; u < ca.length; u++) for (let w = 0; w < cb.length; w++) {
        const p = ca[u], q = cb[w], dx = q[0] - p[0], dy = q[1] - p[1], d = hyp(dx, dy), m = p[2] + q[2];
        if (d >= m || d < .01) continue;
        const nx = dx / d, ny = dy / d, ov = m - d, ma = a.dead ? 4 : a.d.mass, mb = b.dead ? 4 : b.d.mass, t = ma + mb;
        // (a trailer's circle (3 to 5) turns the trailer on its hitch rather than shoving the whole rig)
        if (u < 3) { a.x -= nx * ov * mb / t; a.y -= ny * ov * mb / t; } else pushTrailer(a, a.d.art, a.d.art.pin + (u - 4) * a.d.art.th, -nx * ov * mb / t, -ny * ov * mb / t);
        if (w < 3) { b.x += nx * ov * ma / t; b.y += ny * ov * ma / t; } else pushTrailer(b, b.d.art, b.d.art.pin + (w - 4) * b.d.art.th, nx * ov * ma / t, ny * ov * ma / t);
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
