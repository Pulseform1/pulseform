  /* ---------- 50 bot: a player with the same body, guns and accuracy rules, and no knowledge it has not earned ----------
     Each tick botThink returns the same intent a person's input would. What a bot knows about its rival is only what it
     has seen (in its field of view, with a clear line), heard (running steps within earshot, gunfire) or been shown by a
     Ping. Its state lives in f.bot: the plan it is following, when it last knew where the rival was, and its aim error. */
  const laneOf = (x, z) => { const a = areaAt(x, z), k = a ? a.k : ''; if (a && a.lane) return a.lane; return k === 'pier' ? 'pier' : k === 'tunnel' ? 'tunnel' : k === 'yard' || k === 'gate' ? 'mid' : 'any'; };
  // on a two-site map: which site a lane leads to (null for Mid, which leads to both)
  const laneSite = lane => twoSites() && lane in RSITE ? RSITE[lane] : null;
  const dS0 = (f, s) => Math.hypot(s.x - f.x, s.z - f.z);   // flat distance to where a rival was seen
  // which site a defender holds this round: two defenders take one each; one alone guesses
  function defSiteFor(f) {
    const team = M.fs.filter(q => q.team === f.team && q.alive).sort((a, b) => a.key < b.key ? -1 : 1);
    if (!M.defPick || M.defPick.r !== M.round) M.defPick = { r: M.round, s: Math.floor(R() * SITES.length) };
    return team.length > 1 ? (team.indexOf(f) + M.defPick.s) % SITES.length : M.defPick.s;
  }
  // somewhere to stand with a clear view of a point, a set distance from it (the attacker's post after planting)
  function watchSpot(x, z, rMin, rMax) {
    const c = navCells.filter(q => { const d = Math.hypot(q[0] - x, q[1] - z); return d >= rMin && d <= rMax && los(q[0], hAt(q[0], q[1]) + 1.5, q[1], x, .6, z, false) >= Math.hypot(d, hAt(q[0], q[1]) + .9) - .6; });
    return c.length ? pick(c) : [x, z];
  }
  const goTo = (P, f, x, z) => { P.dest = [x, z]; P.path = findPath(f.x, f.z, x, z); };
  // a teleporter or a jump pad moves a bot before it reaches the middle of the pad: count that as arriving there,
  // and find the way on from where it came out (otherwise it walks back to the pad, and round it goes)
  const moved = (f, from, to) => { const P = f.bot && f.bot.plan; if (!P || !P.dest) return; if (Math.hypot(P.dest[0] - from[0], P.dest[1] - from[1]) < 2.4) { P.path = []; P.dest = [to[0], to[1]]; } else goTo(P, f, P.dest[0], P.dest[1]); };
  on('tp', (f, from, to) => moved(f, from, to));
  on('pad', (f, from, to) => { const P = f.bot && f.bot.plan; if (!P) return; if (P.dest && Math.hypot(P.dest[0] - from[0], P.dest[1] - from[1]) < 2.4) { P.path = []; P.dest = [to[0], to[1]]; } P.landing = true; });   // in the air: the next leg is worked out on landing
  function coverFrom(f, ex, ez, ey) {
    let best = null, bd = 1e9;
    for (const q of navCells) { const d = Math.hypot(q[0] - f.x, q[1] - f.z); if (d < 1.5 || d > 9 || d >= bd) continue;
      const de = Math.hypot(q[0] - ex, q[1] - ez); if (de < 4) continue;
      if (los(ex, ey, ez, q[0], hAt(q[0], q[1]) + 1.4, q[1], true) >= Math.hypot(de, ey - hAt(q[0], q[1]) - 1.4) - .3) continue;   // still seen there
      if (!walkLine(f.x, f.z, q[0], q[1]) && d > 4) continue; best = q; bd = d; }
    return best;
  }
  // attack: a route to a site. On a two-site map the attackers pick a site together each round, then each takes a way in
  // On a map where the attackers start at both ends, each takes a way in that starts on their own side.
  // A way in through a breakable wall (MAP.rbrk) shoots it down on the way; MAP.rw weights the ways on a one-site map.
  // A team spreads out: each attacker takes the way in the fewest teammates are already on (so four take every way to
  // the site between them), picking by the map's weights among those.
  function planAttack(f) {
    let lane, c; const all = MAP.rw || Object.keys(ROUTES), mine = MAP.split ? all.filter(k => (ROUTES[k][0][0] < MW / 2) === (f.x < MW / 2)) : all, ways = mine.length ? mine : all;
    if (twoSites()) { if (!M.atkPick || M.atkPick.r !== M.round) M.atkPick = { r: M.round, s: Math.floor(R() * SITES.length) }; c = ways.filter(k => RSITE[k] === M.atkPick.s); if (!c.length) c = ways; }
    else c = ways;
    { const used = {}; for (const q of M.fs) { const p = q !== f && q.team === f.team && q.alive && q.bot && q.bot.plan; if (p && p.k === 'push') used[p.way] = (used[p.way] || 0) + 1; }
      const least = Math.min(...c.map(k => used[k] || 0)); lane = pick(c.filter(k => (used[k] || 0) === least)); }
    const S = SITES[RSITE[lane] || 0], brk = MAP.rbrk && MAP.rbrk[lane] != null ? MAP.rbrk[lane] : null;
    return { k: 'push', way: lane, lane: lane === 'split' ? 'pier' : lane, pts: ROUTES[lane].map(p => [p[0], p[1]]), site: pick(S.cells), sc: S.c, path: [], brk };
  }
  // defend: a spot watching a way in. On a two-site map, at the site this defender is holding; a noise from a lane that
  // leads to the other site is a reason to rotate there
  // crouching at a hold is only worth it where the way in can still be seen from down there (not behind a half wall or a sill)
  const lowSees = h => { const y = hAt(h.p[0], h.p[1]) + CEYE, d = Math.hypot(h.look[0] - h.p[0], h.look[1] - h.p[1]); return los(h.p[0], y, h.p[1], h.look[0], hAt(h.look[0], h.look[1]) + 1.2, h.look[1], false) >= d - .5; };
  // the rotator: on a two-site map with four or more defenders, one of them starts half way between the sites (on the
  // shortest way from one to the other) instead of on either, and goes wherever the call is. From there either site is
  // half a rotation away; from the other site, help came after the charge was down.
  function midSpot() {
    if (MAP._mid !== undefined) return MAP._mid; MAP._mid = null; if (SITES.length !== 2) return null;
    const q = findPath(SITES[0].c[0], SITES[0].c[1], SITES[1].c[0], SITES[1].c[1]); if (!q.length) return null;
    const L = pathLen(q, SITES[0].c[0], SITES[0].c[1]); let x = SITES[0].c[0], z = SITES[0].c[1], d = 0;
    for (const p of q) { const s2 = Math.hypot(p[0] - x, p[1] - z); if (d + s2 >= L / 2) { const k = (L / 2 - d) / s2; MAP._mid = [x + (p[0] - x) * k, z + (p[1] - z) * k]; break; } d += s2; x = p[0]; z = p[1]; }
    return MAP._mid;
  }
  function planHold(f, lane) {
    const mid = !lane && twoSites() && (M.phase === 'buy' || M.t > roundT() - 20) && midSpot(), mates = M.fs.filter(o => o.team === f.team && o.alive);
    if (mid && mates.length >= 4 && !mates.some(o => o !== f && o.bot && o.bot.plan && o.bot.plan.mid)) {
      f.bot.hs = null; const A = SPAWN.att[0], P = { k: 'hold', mid: true, lane: 'mid', look: [mid[0] + (A[0] - mid[0]) * .3, mid[1] + (A[1] - mid[1]) * .3], crouch: false, sc: mid }; goTo(P, f, mid[0], mid[1]); return P; }
    let at = HOLDS;
    if (twoSites()) { const ls = laneSite(lane); f.bot.hs = ls != null ? ls : f.bot.hs != null ? f.bot.hs : defSiteFor(f); at = HOLDS.filter(h => h.s === f.bot.hs); }
    const c = at.filter(h => !lane || h.lane === lane || (lane === 'mid' && laneSite(h.lane) != null));
    // with teammates holding too: not a spot one of them has, and at the start of a round a way in nobody watches yet
    let pool = c.length ? c : at.length ? at : HOLDS; const held = M.fs.map(o => o !== f && o.team === f.team && o.alive && o.bot && o.bot.plan).filter(Boolean).map(p => p.h || (p.back && p.back.h)).filter(Boolean);
    if (held.length) { const free = pool.filter(h2 => !held.includes(h2)); if (free.length) pool = free; if (!lane) { const fresh = pool.filter(h2 => !held.some(q => q.lane === h2.lane)); if (fresh.length) pool = fresh; } }
    const h = pick(pool), P = { k: 'hold', h, lane: h.lane, look: h.look, crouch: R() < .35 && lowSees(h), sc: (SITES[h.s] || SITES[0]).c };
    // a map with gates: early in the round a defender may go and shut the one into its site first, then take its spot
    if (GATES.length && !lane && M.t > roundT() - 25 && R() < .6) {
      const g = GATES.findIndex(G2 => G2.open && G2.sw.some(q => Math.hypot(q[0] - P.sc[0], q[1] - P.sc[1]) < 16) && !M.fs.some(o => o !== f && o.bot && o.bot.plan && o.bot.plan.gate === GATES.indexOf(G2)));
      if (g >= 0) { const sw = GATES[g].sw.reduce((a, q) => Math.hypot(q[0] - P.sc[0], q[1] - P.sc[1]) < Math.hypot(a[0] - P.sc[0], a[1] - P.sc[1]) ? q : a); P.gate = g; P.holdP = h.p; goTo(P, f, sw[0], sw[1]); return P; }
    }
    goTo(P, f, h.p[0], h.p[1]); return P;
  }
  // a defender's call: attackers seen at site s (by key, so one seen twice is still one); two in five seconds make the call
  function teamSaw(team, s, key) {
    if (s < 0) return; M.seenAt = M.seenAt || {}; const k = team + ':' + s, m = M.seenAt[k] = M.seenAt[k] || new Map(); m.set(key, M.time);
    let n = 0; for (const t of m.values()) if (M.time - t < 5) n++; if (n >= 2) callSite(team, s);
  }
  function callSite(team, s) { M.calls = M.calls || {}; const C = M.calls[team]; if (C && C.s === s && M.time - C.t < 20) return; M.calls[team] = { s, t: M.time, id: (C ? C.id : 0) + 1 }; }
  on('kill', v => { if (!M || M.planted || !twoSites() || !v || sideOf(v) !== 'def') return; const S = nearestSite(v.x, v.z); if (Math.hypot(S.c[0] - v.x, S.c[1] - v.z) < 18) callSite(v.team, SITES.indexOf(S)); });
  on('round', () => { if (M) { M.calls = {}; M.seenAt = {}; } });
  // a big team does not all run to one noise: at most two watch a way in, and the last defender on a site stays on it
  function mayRotate(f, lane) {
    const mates = M.fs.filter(o => o !== f && o.team === f.team && o.alive); if (mates.length < 2) return true;   // two left (or one): as ever
    const plans = mates.map(o => o.bot && o.bot.plan).filter(Boolean); if (plans.filter(p => p.k === 'hold' && p.lane === lane).length >= 2) return false;
    if (twoSites()) { const ls = laneSite(lane); if (ls != null && ls !== f.bot.hs && !mates.some(o => o.bot && o.bot.hs === f.bot.hs && o.bot.plan && o.bot.plan.k === 'hold')) return false; }
    return true;
  }
  // the site a plan is about (its target, or the nearest)
  const siteOfPlan = (P, f) => P && P.sc ? P.sc : nearestSite(f.x, f.z).c;
  // buy for the kind of round: pistols on round 1 and 5, something cheap when short, a rifle and shields when rich
  function botBuy(f) {
    const c = f.credits, d = f.bot.diff, has = f.guns[1];
    if (pistolRound(M.round)) { const r = R(); if (r < .3) buy(f, 'hammer'); else if (r < .5) buy(f, 'quill'); else if (r < .75) { buy(f, 'light'); buy(f, 'stub'); } else { buy(f, 'wasp'); buy(f, 'stub'); } if (f.credits >= 200 && R() < .4) buy(f, 'smoke'); if (f.credits >= OPS[f.op].q.cost && R() < .6) buy(f, 'abq'); return; }
    if (has && GUNS[has].cost >= 2050) { if (f.sh < 50 && f.credits >= 1000) buy(f, 'heavy'); else if (f.sh < 25) buy(f, 'light'); }
    else if (c >= 3900) { const r = R(); buy(f, r < .1 + .08 * d && c >= 5700 ? 'longbow' : r < .2 ? 'torrent' : r < .55 ? 'lancer' : 'vesper'); buy(f, 'heavy'); }
    else if (c >= 3300) { buy(f, pick(['lancer', 'vesper'])); buy(f, 'light'); }
    else if (c >= 2450 && R() < .6) { buy(f, pick(['mako', 'paladin'])); buy(f, 'light'); }
    else if (c >= 1950 && R() < .55) { buy(f, pick(['hornet', 'thresher'])); buy(f, 'light'); }
    else if (c >= 1350 && R() < .4) { buy(f, pick(['gnat', 'breaker', 'kite'])); buy(f, 'light'); }
    else if (R() < .5) buy(f, pick(['quill', 'hammer', 'stub']));
    if (f.credits >= 200 && R() < .65) buy(f, 'smoke'); if (f.credits >= 1400 && R() < .45) buy(f, 'smoke');
    for (let n = 0; n < 2; n++) if (f.credits >= OPS[f.op].q.cost && R() < .8) buy(f, 'abq');   // ability charges
    for (let n = 0; n < 2; n++) if (f.credits >= OPS[f.op].c.cost && R() < .6) buy(f, 'abc');
  }

  // the newer operatives' abilities, each with a reason
  function kitBot(f, B, P, side, sees, engaged, fresh, near, dE, e, dt) {
    const ey = eyeY(f), there = P.path && !P.path.length, holdLook = P.look || (B.last ? [B.last.x, B.last.z] : null);
    const lob = (k, tx, tz, g) => { const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz), T = cl(d / 13, .45, 1.1), y0 = ey - .1, ty = hAt(tx, tz) + .1; botCast(f, k, { x: f.x, y: y0, z: f.z, vx: dx / T, vy: (ty - y0 + g / 2 * T * T) / T, vz: dz / T }); };
    if (f.op === 'nova') {
      if (f.ab.q && (engaged || (side === 'att' && P.k === 'push' && near < 18 && !sees) || P.k === 'retake')) ability(f, 'q');
      if (f.ab.e && fresh && !sees && dE > 5 && dE < 18 && R() < dt * 1.2) botCast(f, 'e', { x: B.last.x, y: hAt(B.last.x, B.last.z) + 1.2, z: B.last.z });
    } else if (f.op === 'wraith') {
      if (f.ab.q && !sees && ((side === 'att' && P.k === 'push' && near < 20) || (P.k === 'retake' && M.planted && Math.hypot(M.planted.x - f.x, M.planted.z - f.z) < 24))) ability(f, 'q');
      if (f.ab.e && side === 'att' && P.k === 'push' && !sees && M.t < roundT() - 8 && R() < dt * .4) {   // send the copy in first
        const o = SITES.length > 1 ? SITES[RSITE[P.lane] || 0].c : pick(HOLDS).look, dx = o[0] - f.x, dz = o[1] - f.z, L = Math.hypot(dx, dz) || 1; botCast(f, 'e', { x: f.x, z: f.z, dx: dx / L, dz: dz / L }); }   // Mirage: a copy runs ahead of the push
    } else if (f.op === 'talon') {
      if (f.ab.q && !sees && ((side === 'att' && P.k === 'push' && near < 26 && near > 8) || (side === 'def' && there && M.t < roundT() - 10))) {
        const tg = side === 'att' ? siteOfPlan(P, f) : holdLook; if (tg) { const dx = tg[0] - f.x, dz = tg[1] - f.z, dy = hAt(tg[0], tg[1]) + 2.4 - ey, L = Math.hypot(dx, dy, dz) || 1; botCast(f, 'q', { x: f.x, y: ey, z: f.z, vx: dx / L * 42, vy: dy / L * 42 + 1.5, vz: dz / L * 42, g: 4, b: 0 }); } }
      if (f.ab.e && there && ((side === 'def' && P.k === 'hold' && holdLook) || (side === 'att' && P.k === 'post' && M.planted))) {
        const tg = side === 'def' ? holdLook : [M.planted.x, M.planted.z], dx = tg[0] - f.x, dz = tg[1] - f.z, L = Math.hypot(dx, dz) || 1, dd = Math.min(4, L * .5); botCast(f, 'e', { x: f.x + dx / L * dd, z: f.z + dz / L * dd }); }
    } else if (f.op === 'ember') {
      if (f.ab.q && !sees && ((fresh && dE > 6 && dE < 20 && R() < dt * 1.2) || (side === 'att' && M.planted && e.defuse > 0))) { const tg = side === 'att' && M.planted && e.defuse > 0 ? [M.planted.x, M.planted.z] : [B.last.x, B.last.z]; lob('q', tg[0], tg[1], 14); }
      if (f.ab.e && side === 'att' && P.k === 'push' && near < 22 && near > 9 && !sees) {
        const hs = HOLDS.filter(q => q.lane === P.lane || q.lane === 'any'), h = hs.length ? pick(hs) : null;
        if (h) { const dx = h.p[0] - f.x, dz = h.p[1] - f.z, L = Math.hypot(dx, dz) || 1, dd = Math.min(9, L * .55); botCast(f, 'e', { x: f.x + dx / L * dd, z: f.z + dz / L * dd, px: -dz / L, pz: dx / L }); } }
    } else if (f.op === 'axiom') {
      if (f.ab.q && there && ((side === 'def' && P.k === 'hold') || (side === 'att' && P.k === 'post')) && holdLook) {
        const yaw = yawTo(f.x, f.z, holdLook[0], holdLook[1]), fx = -Math.sin(yaw), fz = -Math.cos(yaw); botCast(f, 'q', { x: f.x + fx * 1.2, z: f.z + fz * 1.2, yaw }); }
      // (Tripwire: 48's lockBot)
    }
  }
  // every operative's C, and Vanta's kit
  function kitBot2(f, B, P, side, sees, engaged, fresh, near, dE, e, dt) {
    const ey = eyeY(f), there = P.path && !P.path.length, holdLook = P.look || (B.last ? [B.last.x, B.last.z] : null), last = fresh && B.last ? B.last : null, roll = R() < dt * 1.2;
    const lob = (k, tx, tz) => { const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz), T = cl(d / 13, .45, 1.1), y0 = ey - .1, ty = hAt(tx, tz) + .1; botCast(f, k, { x: f.x, y: y0, z: f.z, vx: dx / T, vy: (ty - y0 + LOB_G / 2 * T * T) / T, vz: dz / T }); };
    if (f.ab.c) {
      if (f.op === 'vex' && last && !sees && dE > 6 && dE < 26 && roll) { const dx = last.x - f.x, dy = 1.2 - (ey - f.y), dz = last.z - f.z, L = Math.hypot(dx, dy, dz) || 1; botCast(f, 'c', { x: f.x, y: ey - .15, z: f.z, dx: dx / L, dy: dy / L, dz: dz / L }); }   // (Gloom through the wall at where it last heard them)
      else if (f.op === 'iris' && there && holdLook && ((side === 'def' && P.k === 'hold') || (side === 'att' && P.k === 'post'))) botCast(f, 'c', { x: f.x, y: ey + .2, z: f.z, yaw: yawTo(f.x, f.z, holdLook[0], holdLook[1]) });
      else if (f.op === 'bastion' && !sees && (f.sh | 0) < 25 && M.t < roundT() - 4 && M.fs.some(q => q !== f && q.team === f.team && q.alive && Math.hypot(q.x - f.x, q.z - f.z) < 6)) botCast(f, 'c', { x: f.x, y: f.y, z: f.z });
      else if (f.op === 'nova' && engaged && f.hp < 50 && f.ground && R() < dt * 2) ability(f, 'c');
      else if (f.op === 'wraith' && !f.tether && M.t > roundT() - 6) botCast(f, 'c', { x: f.x, y: f.y, z: f.z });
      else if (f.op === 'talon' && last && !sees && dE > 5 && dE < 18 && roll) lob('c', last.x, last.z);
      else if (f.op === 'ember' && last && !sees && dE > 5 && dE < 14 && roll) botCast(f, 'c', { ax: f.x, az: f.z, x: last.x, y: hAt(last.x, last.z) + 1.6, z: last.z });
      else if (f.op === 'axiom' && last && !sees && dE > 5 && dE < 18 && (side === 'def' || M.planted) && roll) lob('c', last.x, last.z);
      else if (f.op === 'vanta' && side === 'att' && P.k === 'push' && near < 22 && near > 8 && !sees && R() < dt * .8) ability(f, 'c');
    }
    if (f.op === 'wraith' && f.tether && engaged && f.hp < 40 && R() < dt * 3) ability(f, 'c');   // out of a losing fight, back to the anchor
    if (f.op === 'vanta') {
      if (f.ab.q && last && !sees && dE < 30 && roll) { const dx = last.x - f.x, dz = last.z - f.z, dy = hAt(last.x, last.z) + 1.1 - ey, L = Math.hypot(dx, dy, dz) || 1; botCast(f, 'q', { x: f.x, y: ey, z: f.z, dx: dx / L, dy: dy / L, dz: dz / L }); }
      if (f.ab.e && (engaged || (sees && dE < 25))) ability(f, 'e');
    }
    if (f.op === 'tessel') tesselBot(f, B, P, side, sees, engaged, fresh, near, dE, e, dt, last, roll);   // (47)
    if (f.op === 'meridian') meridianBot(f, B, P, side, sees, engaged, fresh, near, dE, e, dt, last, roll);   // (49)
  }
  // use an ability at a chosen place, without having to look there first
  // a Flare thrown to arrive at a point (it flies on from there until it hits something, then goes off)
  function flareToss(f, x, y, z, sp = 16) { const e = eyeY(f), dx = x - f.x, dy = y - e, dz = z - f.z, L = Math.hypot(dx, dy, dz) || 1, T = L / sp; return { x: f.x + dx / L * .4, y: e + dy / L * .4, z: f.z + dz / L * .4, vx: dx / T, vy: dy / T + FLARE_G * T / 2, vz: dz / T }; }
  function botCast(f, k, data) { if (!hasAb(f, k) || M.phase !== 'live' || f.lock > 0 || f.chan || pkWait(f, k)) return; if (data && data.id == null) data.id = f.key + ':' + k + ':' + M.round + ':' + Math.round(M.time * 100); spendAb(f, k); applyAbility(f, k, data); net({ t: 'ab', k, d: data, f: f.key }); }
  // the ultimate, when there is a reason for it
  function botUlt(f, B, P, side, sees, engaged, fresh, near, dE, e, dt) {
    const op = f.op, push = side === 'att' && P.k === 'push', retake = P.k === 'retake', chance = R() < dt * .8;
    if (op === 'vex' && !sees && chance && (push && near < 32 || retake)) { const tgt = retake && M.planted ? watchSpot(M.planted.x, M.planted.z, 3, 8) : pick(SITES[RSITE[P.lane] || 0].cells); botCast(f, 'x', { x: tgt[0], z: tgt[1] }); }
    else if (op === 'iris' && chance && (push && near < 30 || retake || (side === 'def' && fresh && !sees))) botCast(f, 'x', {});
    else if (op === 'bastion' && engaged && f.hp < 50) botCast(f, 'x', {});
    else if ((op === 'nova' || op === 'wraith') && !sees && chance && (push && near < 26 || retake)) botCast(f, 'x', {});
    else if (op === 'talon' && fresh && !sees && dE < 40 && Math.abs(angDiff(yawTo(f.x, f.z, B.last.x, B.last.z), f.yaw)) < .1) botCast(f, 'x', bowPath(f, viewDir(f.yaw, f.pitch)));   // (a bot looses the ult bow once)
    else if (op === 'ember' && fresh && !sees && dE > 6 && dE < 24 && chance) { const tx = B.last.x, tz = B.last.z, dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz), T = cl(d / 14, .5, 1.2), y0 = eyeY(f) - .1, ty = hAt(tx, tz) + .1; botCast(f, 'x', { x: f.x, y: y0, z: f.z, vx: dx / T, vy: (ty - y0 + 7 * T * T) / T, vz: dz / T }); }
    else if (op === 'vanta' && sees && e && e.alive && !e.duel && dE < 30 && R() < dt * 2) botCast(f, 'x', { t: e.key, px: e.x, py: e.y, pz: e.z });
    else if (op === 'tessel') tesselUlt(f, B, P, side, sees, engaged, fresh, near, dE, e, dt);   // (47)
    else if (op === 'meridian') meridianUlt(f, B, P, side, sees, engaged, fresh, near, dE, e, dt);   // (49)
    else if (op === 'axiom' && ((side === 'def' && fresh && dE < 13) || (retake && M.planted && Math.hypot(M.planted.x - f.x, M.planted.z - f.z) < 12))) botCast(f, 'x', { x: f.x, z: f.z });
  }
  const magOf = (f, s) => { const k = f.guns[s], A = k && f.ammo[k]; return A ? A.mag : 0; };
  const hasAmmo = (f, s) => { const k = f.guns[s], A = k && f.ammo[k]; return !!A && A.mag + A.res > 0; };

  function botThink(f, dt) {
    const B = f.bot, D = B.D || DIFF[B.diff], e = other(f), I = { mx: 0, mz: 0, walk: false, crouch: false, jump: false, use: false, fire: false };
    if (B.dummy) {   // the range's target: pace about, face the player, never shoot
      const h = B.home || [f.x, f.z]; f.yaw = yawTo(f.x, f.z, e.x, e.z); I.mx = Math.hypot(f.x - h[0], f.z - h[1]) > 2.5 ? Math.sign(Math.cos(f.yaw) * (h[0] - f.x) - Math.sin(f.yaw) * (h[1] - f.z)) : Math.sin(M.time * 1.1 + h[0]) > 0 ? 1 : -1;
      I.walk = Math.sin(M.time * .37 + h[1]) > .3; I.crouch = Math.sin(M.time * .23 + h[0]) > .8; return I;
    }
    if (M.phase === 'buy') { if (!B.bought) { B.bought = true; botBuy(f); f.ready = true; } if (sideOf(f) !== 'def' || loadingNow() || M.mode === 'range' || M.mode === 'demo') return I; }   // defenders go and take up their spots (the barrier keeps them on their own half; nothing fires before the round)
    if (M.phase === 'end') return I;
    const side = sideOf(f), dE = Math.hypot(e.x - f.x, e.z - f.z), toE = yawTo(f.x, f.z, e.x, e.z);
    if (B.ph == null) { B.ph = R() * 9; B.hp0 = f.hp; B.rx = D.react; }

    // --- what it knows
    const sees = e.alive && (Math.abs(angDiff(toE, f.yaw)) < 1.1 || dE < 4) && canSee(f, e);
    if (sees) { B.seen = (B.seen || 0) + dt; B.last = { x: e.x, z: e.z, t: M.time }; B.lostT = 0; } else { B.seen = 0; B.lostT = (B.lostT || 0) + dt; }
    if (e.alive && !sees && ((e.step > 0 && dE < D.hear) || (e.kick > 0 && dE < 45) || e.reveal > 0)) B.last = { x: e.x, z: e.z, t: M.time, heard: true };
    if (M.kit) for (const L of M.kit.lures) if (L.loud > 0 && L.by.team !== f.team && Math.hypot(L.x - f.x, L.z - f.z) < D.hear * 1.4) B.last = { x: L.x, z: L.z, t: M.time, heard: true }   // (Ghost Step, gone: kept for old lures);   // a Ghost Step sounds real
    if (B.hitBy && M.time - B.hitBy.t < .05) { if (!sees) { B.last = { x: B.hitBy.x, z: B.hitBy.z, t: M.time, heard: true }; B.alarm = M.time; } if (B.err) { B.err[0] += rnd(-1, 1) * .035; B.err[1] += rnd(-.2, 1) * .03; } }   // shot: turn to it, and the hit throws the aim
    // what it believes about where you are is a moment old: it aims at that, so moving makes it miss
    B.hist = B.hist || []; if (sees) B.hist.push({ t: M.time, x: e.x, z: e.z, y: e.y, cr: e.crouch, h: headOf(e) }); else B.hist.length = 0;
    while (B.hist.length > 1 && B.hist[1].t <= M.time - D.lag) B.hist.shift();
    const seen = B.hist[0] || { x: e.x, z: e.z, y: e.y, cr: e.crouch, h: headOf(e) };
    const fresh = B.last && M.time - B.last.t < 4;

    // --- the plan
    if (!B.plan) B.plan = side === 'att' ? planAttack(f) : planHold(f, null);
    // the retake: from far off, first to a spot about 16 m out on the way in, and in together once a second defender is
    // there too (or alone, if the clock says there is no time to wait). Running in one at a time, they were picked off at
    // nearly three to one.
    if (M.planted && side === 'def' && B.plan.k !== 'retake') { B.plan = { k: 'retake' }; goTo(B.plan, f, M.planted.x, M.planted.z);
      const C = M.planted, far = Math.hypot(C.x - f.x, C.z - f.z), mates = M.fs.filter(o => o.team === f.team && o.alive).length;
      if (far > 20 && mates > 1 && B.diff > 0) { const g = (B.plan.path || []).find(q => Math.hypot(q[0] - C.x, q[1] - C.z) < 17); if (g) { B.plan.wait = true; B.plan.gather = g; goTo(B.plan, f, g[0], g[1]); } } }
    if (B.plan.k === 'retake' && B.plan.wait && M.planted) { const C = M.planted, Pw = B.plan, need = Math.hypot(C.x - f.x, C.z - f.z) / SPD + DEFUSE_T + 4;
      const ready = M.fs.filter(o => o !== f && o.team === f.team && o.alive && Math.hypot(o.x - C.x, o.z - C.z) < 19).length;
      if (ready >= 1 || C.t < need || sees) { Pw.wait = false; goTo(Pw, f, C.x, C.z); } }
    if (M.planted && side === 'att' && B.plan.k !== 'post') { const s = watchSpot(M.planted.x, M.planted.z, 5, 13); B.plan = { k: 'post', look: [M.planted.x, M.planted.z], crouch: R() < .5 }; goTo(B.plan, f, s[0], s[1]); }
    // the charge on the floor: the nearest attacker goes for it (unless a teammate is nearer: a bot, or a person almost on it)
    if (side === 'att' && !M.planted && M.charge && !M.charge.k && B.plan.k !== 'fetch' && B.plan.k !== 'cover') {
      const C = M.charge, d0 = Math.hypot(C.x - f.x, C.z - f.z);
      if (!M.fs.some(q => q !== f && q.team === f.team && q.alive && Math.hypot(C.x - q.x, C.z - q.z) < Math.min(d0 - .5, q.bot ? 1e9 : 4))) { B.plan = { k: 'fetch' }; goTo(B.plan, f, C.x, C.z); }
    }
    if (B.plan.k === 'fetch' && (M.planted || !M.charge || M.charge.k)) B.plan = planAttack(f);
    let P = B.plan;
    if (P.k === 'hold' && B.diff > 0 && B.last && B.last.heard && M.time - B.last.t < .3 && !(P.until > M.time)) {   // turn to face the lane the noise came from
      const lane = laneOf(B.last.x, B.last.z); if (lane !== 'any' && lane !== P.lane && mayRotate(f, lane)) { P = B.plan = planHold(f, lane); P.until = M.time + 7; }
    }
    // team calls (two- and three-site maps): what one defender sees, the whole side knows. Two attackers seen at a site, or a
    // defender killed there, is a call ("they're on B"); defenders holding another site go to help after a moment to react,
    // all but one, who stays there as its anchor. (Without it they rotated only on a noise they heard themselves, so a
    // full push met two defenders and the charge went down nine rounds in ten.)
    if (side === 'def' && twoSites() && !M.planted) {
      if (sees || (B.last && B.last.heard && B.last.t === M.time && e.alive && Math.hypot(e.x - B.last.x, e.z - B.last.z) < 2)) { const S = nearestSite(e.x, e.z); if (Math.hypot(S.c[0] - e.x, S.c[1] - e.z) < (sees ? 22 : 28)) teamSaw(f.team, SITES.indexOf(S), e.key); }   // (seen, or their footsteps heard on the way in)
      const C = M.calls && M.calls[f.team];
      if (C && P.k === 'hold' && (P.mid || (f.bot.hs != null && f.bot.hs !== C.s)) && B.rotFor !== C.id && !sees) {
        if (B.rotWait !== C.id) { B.rotWait = C.id; B.rotAt = M.time + (B.diff >= 2 ? .6 : B.diff === 1 ? 1.4 : 2.6) + R() * .8; }
        else if (M.time >= B.rotAt) { B.rotFor = C.id;
          const staying = M.fs.filter(o => o.team === f.team && o.alive && o.bot && o.bot.hs === f.bot.hs && o.bot.rotFor !== C.id && o.bot.plan && o.bot.plan.k === 'hold').length;
          const lane = Object.keys(ROUTES).find(l => RSITE[l] === C.s);
          if ((staying >= 1 || P.mid) && lane) { B.rotFrom = f.bot.hs; P = B.plan = planHold(f, lane); P.until = M.time + 12; } }   // (staying counts the others still holding here: the last one stays)
      }
    }
    if (P.k === 'hold' && !sees && B.last && !B.last.heard && B.lostT > 3.5 && B.lostT < 3.6 && R() < .25 + .15 * B.diff) { P = B.plan = { k: 'hunt' }; goTo(P, f, B.last.x, B.last.z); }
    if (P.k === 'push' && M.t < 28 && P.pts.length) P.pts.length = 0;   // out of time: straight to the site
    if (P.k === 'post' && e.alive && e.defuse > 0 && !P.rush) { P.rush = true; goTo(P, f, M.planted.x, M.planted.z); }
    // --- the endgame: once you are down (the bots play the round out) or a side is down to its last one, nobody waits.
    // The charge goes straight in, and the rest go and find the other side: every few seconds each gets a rough idea of
    // where the nearest rival is (on a quiet map, steps carry), and a newer one sends it on
    { const you = me(), mine = M.fs.filter(q => q.team === f.team && q.alive).length, theirs = M.fs.filter(q => q.team !== f.team && q.alive).length;
      const teamN = M.fs.filter(q => q.team === f.team && !q.gone).length, foeN = M.fs.filter(q => q.team !== f.team && !q.gone).length;   // (a 1v1 is a duel from the start, not an endgame)
      B.urgent = M.phase === 'live' && M.mode !== 'range' && ((you && !you.bot && !you.alive) || (mine === 1 && teamN > 1) || (theirs === 1 && foeN > 1));
      if (B.urgent && e.alive) {
        // (once it is planted there is no need: both sides know where to be, at the charge)
        if (!M.planted && !(B.fixT > M.time) && !(B.last && M.time - B.last.t < 3)) { B.fixT = M.time + rnd(3.5, 5.5); const a = R() * TAU, r = rnd(0, 5); B.last = { x: e.x + Math.cos(a) * r, z: e.z + Math.sin(a) * r, t: M.time, heard: true }; }
        const carrier = side === 'att' && carries(f), done = !P.path || !P.path.length;
        if (carrier && P.k === 'push' && P.pts.length) P.pts.length = 0;   // straight to the site
        const hunt = B.last && !carrier && P.k !== 'cover' && P.k !== 'fetch' && P.k !== 'retake' && P.k !== 'post' && (
          (side === 'def' && !M.planted && (P.k === 'hold' || P.k === 'hunt') && M.t < roundT() - 8 && (theirs === 1 || mine >= theirs * 2)) ||   // (defenders only leave their spots for the last attacker, or when they far outnumber them: the attack still gets its chance to plant)
          (side === 'att' && !M.planted && (P.k === 'hunt' || (P.k === 'push' && P.toSite && done)) && (theirs === 1 || mine >= theirs * 2 || !M.charge || !M.charge.k)));   // (the rest of the attack stays by whoever plants, unless only one defender is left, they far outnumber them, or nobody is carrying it)
        if (hunt && (P.k !== 'hunt' || B.last.t > (P.at || 0) + .5)) { P = B.plan = { k: 'hunt', urgent: true, at: B.last.t }; goTo(P, f, B.last.x, B.last.z); }
      } }

    // --- out of bullets or losing badly: get out of sight first, reload there, then pick the fight up again
    { const A0 = f.ammo[gun(f).k], low = f.hp + f.sh < 45 && e.hp + e.sh > f.hp + f.sh + 35, dry = A0 && A0.mag === 0 && A0.res > 0;
      if (P.k !== 'cover' && B.diff > 0 && (sees || M.time - (B.engT || -9) < 1.5) && (dry || (low && !B.fled)) && !(side === 'def' && M.planted) && !gun(f).melee) {
        const c = coverFrom(f, B.last ? B.last.x : e.x, B.last ? B.last.z : e.z, eyeY(e));
        if (c) { B.fled = low; P = B.plan = { k: 'cover', back: P, t: M.time }; goTo(P, f, c[0], c[1]); }
      }
      if (P.k === 'cover' && ((!P.path || !P.path.length) && (!A0 || A0.mag >= gun(f).mag * .6 || A0.res === 0) || M.time - P.t > 6)) { const b = P.back; P = B.plan = b && b.k !== 'cover' ? b : planHold(f, null); if (P.dest) goTo(P, f, P.dest[0], P.dest[1]); }
      if (P.k === 'cover' && A0 && !sees && A0.mag < gun(f).mag) reload(f);
    }
    // --- the knife run: there is no sprint, so on a long quiet stretch (a rotation, a retake, the early push) a bot runs
    // with its knife out like a player would, and draws again well before it gets where it is going or the moment it sees you
    { const far0 = P.dest ? Math.hypot(P.dest[0] - f.x, P.dest[1] - f.z) : 0, calm = !sees && M.time - (B.engT || -9) > 2.5 && M.phase === 'live' && !f.plant && !f.defuse && P.k !== 'hold' && P.k !== 'cover';
      if (!calm || far0 < 10) B.knifeRun = false; else if (far0 > 16 && (B.diff > 0 || M.t > roundT() - 15)) B.knifeRun = true; }
    if (B.knifeRun) { if (f.slot !== 3) switchTo(f, 3); }
    // --- which weapon
    else if (f.slot !== 1 && hasAmmo(f, 1) && !(magOf(f, 1) === 0 && sees)) switchTo(f, 1);
    else if (f.slot === 1 && magOf(f, 1) === 0 && sees && magOf(f, 2) > 0 && B.diff > 0) switchTo(f, 2);
    else if (f.slot !== 3 && !hasAmmo(f, 1) && !hasAmmo(f, 2)) switchTo(f, 3);
    else if (f.slot === 3 && hasAmmo(f, 2) && !hasAmmo(f, 1)) switchTo(f, 2);
    const G = gun(f), A = f.ammo[G.k];
    if (A && !sees && B.lostT > 1.2 && A.mag < G.mag * .45 && A.res > 0) reload(f);

    // --- aim. Once it has reacted it swings toward where it believes you are (a moment old), starting off by a first-sight
    // error it corrects over a flick, with a wobble that never quite settles, at a capped turn speed. Moving, being hit and
    // a long spray all make it worse. Not seeing you, it holds its crosshair at head height on the angle it expects you from.
    let tYaw = f.yaw, tPitch = f.pitch, engaged = false, goal = null;
    if (sees && B.seen > B.rx) {
      engaged = true; B.engT = M.time;
      if (!B.locked) { B.locked = true; B.head = R() < D.hs; const a = R() * TAU, m = D.err * (.6 + R() * .8); B.err = [Math.cos(a) * m, Math.sin(a) * m * .6]; B.mt = rnd(.5, 1.2); }
      const k = Math.pow(.05, dt / D.flick); B.err[0] *= k; B.err[1] *= k;
      if ((B.mt -= dt) <= 0) { B.mt = rnd(.5, 1.3); B.err[0] += rnd(-1, 1) * D.jit * 1.5; B.err[1] += rnd(-1, 1) * D.jit; }   // a little re-adjust now and then
      // a head shot aims where the head really is (a crouch or a run moves it off the feet); a body shot at the chest
      const hd = B.head && dS0(f, seen) > 3, ax = hd ? seen.h.x : seen.x, az = hd ? seen.h.z : seen.z, dS = Math.hypot(ax - f.x, az - f.z), toS = yawTo(f.x, f.z, ax, az), mv = Math.hypot(f.vx, f.vz);
      const ty = hd ? seen.h.y - .01 : seen.y + lp(1.1, .75, seen.cr), aimP = Math.atan2(ty - eyeY(f), dS), pt = patOf(f, G);
      const wob = D.jit * (1 + mv * .25 + Math.min(2, f.spray * .15));
      tYaw = toS + B.err[0] + Math.sin(M.time * 3.1 + B.ph) * wob - pt[0] * D.spray; tPitch = aimP + B.err[1] + Math.cos(M.time * 2.7 + B.ph) * wob * .7 - pt[1] * D.spray;
      const off = Math.hypot(angDiff(toS - pt[0] * D.spray, f.yaw), aimP - pt[1] * D.spray - f.pitch), size = Math.atan2(.3, dS);
      if (B.rest > 0) B.rest -= dt;
      if (G.melee) I.fire = dE < 2.2 && off < .5;
      else {
        if (G.scope && !f.scoped && off < .3) f.scoped = 1;
        if (G.wind && off < .6) I.spin = true;   // a rotary gun: spin it up while bringing it on target
        const steady = spreadOf(f) < Math.max(.012, size * (2.2 - D.spray)) || dE < (G.pel ? 9 : 5);
        if (G.auto && dE > 12 && f.spray > 2 + D.spray * 6) B.rest = .2 + (1 - D.spray) * .25;   // let a long spray settle
        if (off < size * 1.2 + D.jit && steady && !(B.rest > 0) && (!G.scope || f.scoped)) {
          if (G.auto) I.fire = true; else { B.semi = (B.semi || 0) - dt; if (B.semi <= 0) { I.fire = true; B.semi = 60 / G.rpm + .12 + .3 * (1 - D.spray); } }
        }
      }
    } else {
      if (!sees) { B.locked = false; B.rx = D.react * rnd(.85, 1.25) + (B.alarm && M.time - B.alarm < 1 ? .1 : 0); }
      const node = P.path && P.path.length ? P.path[Math.min(1, P.path.length - 1)] : null;
      // clearing a site on the way in: look at the corners someone could hold, nearest first, rather than at the floor ahead
      if (P.k === 'push' && !fresh && Math.hypot(siteOfPlan(P, f)[0] - f.x, siteOfPlan(P, f)[1] - f.z) < 20 && !(B.chk && B.chkT > M.time)) {
        const vis = HOLDS.filter(h => { const d = Math.hypot(h.p[0] - f.x, h.p[1] - f.z); return d > 3 && d < 22 && los(f.x, eyeY(f), f.z, h.p[0], hAt(h.p[0], h.p[1]) + 1.5, h.p[1], true) >= d - .5; });
        B.chk = vis.length ? pick(vis).p : null; B.chkT = M.time + rnd(.9, 1.6);
      }
      const lk = sees ? [e.x, e.z] : fresh && (P.k !== 'push' || B.lostT < 2.5) ? [B.last.x, B.last.z] : P.k === 'push' && B.chk ? B.chk : node && Math.hypot(node[0] - f.x, node[1] - f.z) > .8 ? node : P.look;
      if (lk) { const d = Math.max(1.5, Math.hypot(lk[0] - f.x, lk[1] - f.z)); tYaw = yawTo(f.x, f.z, lk[0], lk[1]); tPitch = Math.atan2(hAt(lk[0], lk[1]) + 1.5 - eyeY(f), d); }
      if (G.scope && f.scoped) f.scoped = 0;
    }
    if (!sees && M.kit && M.phase === 'live' && !gun(f).melee) {   // a rival's sentry, beacon or trap in sight: shoot it out (48; looked for four times a second)
      const st = botTrapTarget(f, B);
      if (st) { const d = Math.hypot(st.x - f.x, st.z - f.z); tYaw = yawTo(f.x, f.z, st.x, st.z) + Math.sin(M.time * 3 + B.ph) * D.jit; tPitch = Math.atan2(st.y - eyeY(f), d); if (Math.abs(angDiff(tYaw, f.yaw)) < Math.atan2(.18, d) + .006 && Math.abs(tPitch - f.pitch) < Math.atan2(.18, d) + .01) I.fire = true; }
    }
    B.breaking = false;
    if (!sees && P.k === 'push' && P.brk != null && BRKS[P.brk] && BRKS[P.brk].hp > 0 && !gun(f).melee) {
      const W2 = BRKS[P.brk], d = Math.hypot(W2.c[0] - f.x, W2.c[1] - f.z), wy = 1.4;
      if (d < 13 && los(f.x, eyeY(f), f.z, W2.c[0], wy, W2.c[1], false) >= Math.hypot(d, wy - eyeY(f)) - 1.6) {
        B.breaking = true; tYaw = yawTo(f.x, f.z, W2.c[0], W2.c[1]) + Math.sin(M.time * 3 + B.ph) * D.jit; tPitch = Math.atan2(wy - eyeY(f), d);
        if (Math.abs(angDiff(tYaw, f.yaw)) < .08) { if (G.auto) I.fire = true; else { B.semi = (B.semi || 0) - dt; if (B.semi <= 0) { I.fire = true; B.semi = 60 / G.rpm + .1; } } }
        const A0 = f.ammo[G.k]; if (A0 && A0.mag === 0 && A0.res > 0) reload(f);
      }
    }
    if (GATES.length && M.phase === 'live') {
      const g = gateNear(f);
      if (g >= 0 && side === 'att' && !GATES[g].open && !sees) I.use = !f.useHeld;   // let ourselves through
      if (side === 'def' && P.gate != null) { const G2 = GATES[P.gate]; if (!G2 || !G2.open) { P.gate = null; if (P.holdP) { goTo(P, f, P.holdP[0], P.holdP[1]); P.holdP = null; } } else if (g === P.gate) I.use = !f.useHeld; }
    }
    const rate = (engaged ? D.turn : B.alarm && M.time - B.alarm < .6 ? D.turn * .8 : 2.2 + B.diff * .8) * dt;
    f.yaw += cl(angDiff(tYaw, f.yaw), -rate, rate); f.pitch += cl(tPitch - f.pitch, -rate * .7, rate * .7);

    // --- abilities, each with a reason
    if (M.phase === 'live') {
      const sc = siteOfPlan(P, f), near = Math.hypot(sc[0] - f.x, sc[1] - f.z);
      if (f.op === 'vex' && f.ab.e && side === 'att' && P.k === 'push' && near < 22 && !sees) { const h = pick(HOLDS.filter(q => q.lane === P.lane || q.lane === 'any')); if (Math.hypot(h.p[0] - f.x, h.p[1] - f.z) < 24) botCast(f, 'e', { x: h.p[0], z: h.p[1] }); }
      if (f.op === 'vex' && f.ab.q && engaged && f.hp < 45 && Math.hypot(f.vx, f.vz) > 2) { for (const a of [Math.PI, Math.PI / 2, -Math.PI / 2]) { const d = viewDir(f.yaw + a, -.12), sp = blinkSpot(f, d, castShot(f, d)); if (sp && Math.hypot(sp.x - f.x, sp.z - f.z) > 4) { botCast(f, 'q', sp); break; } } }   // (Blink: out of the fight, behind or to the side)
      if (f.op === 'iris' && f.ab.q && (side === 'att' ? near < 26 : M.t < roundT() - 10 || fresh)) ability(f, 'q');
      if (f.op === 'iris' && f.ab.e && !sees && fresh && B.last.heard && dE > 6 && dE < 16 && R() < dt * 1.5) botCast(f, 'e', flareToss(f, B.last.x, hAt(B.last.x, B.last.z) + 1.6, B.last.z));
      if (f.op === 'bastion' && f.ab.q && engaged && f.hp < 70 && dE > 5 && !rampOf(f)) ability(f, 'q');
      if (f.op === 'bastion' && f.ab.e && f.hp < 60 && !sees) ability(f, 'e');
      kitBot(f, B, P, side, sees, engaged, fresh, near, dE, e, dt); kitBot2(f, B, P, side, sees, engaged, fresh, near, dE, e, dt); lockBot(f, B, P, side, sees, P.path && !P.path.length, P.look || (B.last ? [B.last.x, B.last.z] : null), dt);
      if (hasAb(f, 'x')) botUlt(f, B, P, side, sees, engaged, fresh, near, dE, e, dt);
      // smoke grenades: attackers cover a corner before stepping onto the site; defenders smoke the lane they just heard someone in
      if (f.smokes > 0 && !sees && !(B.nadeT > M.time)) {
        if (side === 'att' && P.k === 'push' && near < 24 && near > 8) { const hs = HOLDS.filter(q => (q.lane === P.lane || q.lane === 'any') && Math.hypot(q.p[0] - f.x, q.p[1] - f.z) < 22); if (hs.length && R() < dt * 2) { const h = pick(hs); lobNade(f, h.p[0], h.p[1]); B.nadeT = M.time + 6; } }
        else if (side === 'def' && fresh && B.last.heard && dE > 8 && dE < 20 && R() < dt * .7) { lobNade(f, B.last.x, B.last.z); B.nadeT = M.time + 8; }
      }
    }

    // --- moving
    if (P.path && P.path.length) { goal = P.path[0]; if (Math.hypot(goal[0] - f.x, goal[1] - f.z) < .55) { P.path.shift(); goal = P.path[0] || null; } }
    const flying = P.landing && (f.padT > 0 || !f.ground); if (P.landing && !flying) { P.landing = false; if (P.path && P.path.length && P.dest) goTo(P, f, P.dest[0], P.dest[1]); }
    const arrived = !flying && (!P.path || !P.path.length);
    if (arrived) {
      if (P.k === 'push') { if (P.pts.length) { const q = P.pts.shift(); goTo(P, f, q[0], q[1]); } else if (!P.toSite) { P.toSite = true; goTo(P, f, P.site[0], P.site[1]); } }
      if (P.k === 'hunt' && !P.urgent) B.plan = planHold(f, null);
      if (P.k === 'fetch' && M.charge && !M.charge.k && !engaged) goal = [M.charge.x, M.charge.z];   // the last step onto it
      if (P.k === 'retake' && M.planted && !engaged && !P.wait) { const dp = Math.hypot(M.planted.x - f.x, M.planted.z - f.z); if (dp > 1.1) { goal = [M.planted.x, M.planted.z]; if (M.planted.y > f.y + .4 && dp < 2.6 && f.ground) I.jump = true; } }   // the last step onto the charge
      if (P.k === 'cover' && !engaged) I.crouch = B.diff > 1;
      if ((P.k === 'hold' || P.k === 'post') && P.crouch && !engaged) I.crouch = true;
    }
    if (engaged && P.k !== 'cover') {   // stop to shoot; step out between bursts; better bots brake with a counter-strafe
      goal = null; B.pk = (B.pk || 0) - dt;
      if (B.pk <= 0) { B.mv = !B.mv; B.pk = B.mv ? rnd(.2, .45) * (G.cat === 'SMG' || G.pel ? 1.6 : 1) : rnd(.5, 1.2); B.str = R() < .5 ? -1 : 1; }
      const lv = Math.cos(f.yaw) * f.vx - Math.sin(f.yaw) * f.vz;
      if (B.mv) { const sx = f.x + Math.cos(f.yaw) * B.str * 1.3, sz = f.z - Math.sin(f.yaw) * B.str * 1.3; if (!walkLine(f.x, f.z, sx, sz)) B.str = -B.str; I.mx = B.str; }
      else I.mx = B.diff > 0 && Math.abs(lv) > 1.2 ? -Math.sign(lv) : 0;
      if (G.melee) goal = [e.x, e.z];
      if (B.diff > 0 && G.auto && dE < 12 && f.spray > 4) I.crouch = true;
    } else if (M.time - (B.engT || -9) < .8 && P.k !== 'retake' && P.k !== 'cover') goal = null;   // just lost a rival it was fighting: hold the angle a moment
    if (B.breaking) goal = null;   // stand and knock the wall down first
    // the charge
    if (side === 'att' && !M.planted && carries(f) && P.k === 'push' && P.toSite && onSite(f.x, f.z) && (arrived || Math.hypot(P.site[0] - f.x, P.site[1] - f.z) < 1.4) && !sees && M.time - (B.engT || -9) > (B.urgent ? .4 : 1)) { I.use = true; goal = null; }
    if (side === 'def' && M.planted && Math.hypot(f.x - M.planted.x, f.z - M.planted.z) < 1.6) {
      if (f.hp < B.hp0 && M.planted.t > DEFUSE_T - f.defuse + 2.5) B.wait = 1.2;   // shot at while defusing: stand up and look
      if (B.wait > 0) B.wait -= dt;
      else if ((!sees && B.lostT > 1) || M.planted.t < DEFUSE_T - f.defuse + 1.5) { I.use = true; goal = null; I.mx = 0; I.fire = false; }
    }
    // an ultimate orb close by, with nothing else going on: go and take it
    if (M.orbs && !sees && !engaged && !fresh && !M.planted && P.k !== 'retake' && (f.ult | 0) < ultCost(f) && !gun(f).melee) {
      const o = M.orbs.find(q => !q.taken && Math.hypot(q.x - f.x, q.z - f.z) < 7 && Math.abs(hAt(q.x, q.z) - f.y) < .5 && walkLine(f.x, f.z, q.x, q.z));   // (one it can walk straight to: an orb the other side of a wall had a bot pushing at the wall all round)
      if (o) { if (Math.hypot(o.x - f.x, o.z - f.z) < ORB.r * .7) { I.use = true; goal = null; } else goal = [o.x, o.z]; }
    }
    B.hp0 = f.hp;
    if (goal) {
      const da = angDiff(yawTo(f.x, f.z, goal[0], goal[1]), f.yaw); I.mz = Math.cos(da); I.mx = -Math.sin(da);
      I.walk = M.t > 30 && !fresh && ((P.k === 'hold') || (P.k === 'push' && B.diff > 0 && Math.hypot(siteOfPlan(P, f)[0] - f.x, siteOfPlan(P, f)[1] - f.z) < 15));
      // now and then a good bot running with its knife out slides into a fight it heard
      const far = P.dest ? Math.hypot(P.dest[0] - f.x, P.dest[1] - f.z) : 0;
      if (canSlide(f) && gun(f).melee && B.diff > 1 && fresh && far < 9 && !B.slid) { B.slid = true; I.crouch = true; }
    }
    // stuck against something: hop, then find the way again
    B.sT = (B.sT || 0) + dt;
    if (B.sT > .6) {
      if (goal && Math.hypot(f.x - B.sx, f.z - B.sz) < .2) { B.stuck = (B.stuck || 0) + 1; I.jump = true; if (B.stuck > 1 && P.dest) goTo(P, f, P.dest[0], P.dest[1]); if (B.stuck > 4) B.plan = null; } else B.stuck = 0;
      B.sx = f.x; B.sz = f.z; B.sT = 0;
    }
    return I;
  }
