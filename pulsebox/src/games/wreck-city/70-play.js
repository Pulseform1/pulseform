
  /* ================= a run ================= */
  let GS = null, MODE = 'city';   // MODE: 'city' (Zombie Town, free roam) or 'zombie' (Endless Waves), picked on the title screen
  const HEAT_STARS = [0, 15, 50, 110, 190, 290];   // noise needed for each star: the louder you are, the more of the town's dead police and SWAT come for you
  function newRun() {
    loadDistrict(S && DBY[S.dist.cur] && DBY[S.dist.cur].lvl <= S.lvl ? S.dist.cur : 'oldtown');
    const spots = []; for (let y = 30; y < 74; y++) for (let x = 30; x < 74; x++) if (tAt(x, y) === WALK && tAt(x + 1, y) === ROAD) spots.push([x * T + 32, y * T + 32]);
    const [sx, sy] = spots.length ? pick(spots) : [WPX / 2, WPY / 2];
    const pl = makePerson('player', sx, sy);
    wrapCity(sx, sy, true, true);
    const up = S.up;
    pl.look = playerLook(); pl.hp = pl.max = 100 + 25 * (up.hp || 0); pl.armor = Math.min(100, 50 * (up.kev || 0));
    pl.weapon = S.owned.includes(S.main) ? S.main : 'pistol'; pl.ammo = {}; for (const id of S.owned) pl.ammo[id] = Infinity; pl.aim = 0; pl.aimX = sx; pl.aimY = sy; pl.fireCd = 0; pl.spin = 0; pl.car = null; pl.hitCd = 0; pl.kx = 0; pl.ky = 0; pl.recoil = 0; pl.temp = {};   // guns you own never run dry
    GS = { pl, peds: [], cars: [], spit: [], acid: [], slime: [], slimeS: [], drops: [], spurts: [], pools: [], bloodAt: [], prints: [], gibs: [], corpses: [], smoke: [], fire: [], booms: [], sparks: [], tracers: [], flashes: [], rockets: [], nades: [], flames: [], pending: [], pickups: [], pops: [],
      cam: { x: sx, y: sy, z: 1 }, stars: 0, heat: 0, crimeT: 99, mayhem: 0, combo: 0, comboT: 0, kills: 0, cashRun: 0, stats: { heads: 0, limbs: 0, splats: 0, cars: 0, cops: 0 }, ramp: null, shop: null, shopLock: null,
      t: 0, zoomBase: 1, skidS: 0, flameS: 0, spawnT: 0, wasted: 0, banner: null, msg: null, msgT: 0, lootT: 0, slow: 1, saveT: 0 };
    GS.mode = K.bot ? 'city' : MODE; GS.kBest = S.bk[GS.mode] || 0; GS.kRec = false; GS.z = { wave: 0, left: 0, breakT: 4, cleared: 0 };
    resetMap();
    // Zombie Town is full of the dead from the start, shuffling about, with cars left wherever their drivers turned
    // (Endless Waves starts empty: the dead are coming)
    if (GS.mode === 'city') { for (let k = 0; k < 30; k++) spawnPed(true); for (let k = 0; k < 14; k++) spawnAbandoned(true); }
    fillParking();
    for (let k = 0; k < 14 + lootX(); k++) spawnLoot();
    // a car to start with, right by the curb
    const [fx, fy] = [sx + T, sy]; const c = makeCar(!K.bot && S.ride ? S.ride : pick(['sports', 'muscle', 'sedan']), fx, fy, Math.PI / 2, 'none'); c.mine = !K.bot && !!S.ride; if (c.mine) applyRide(c); GS.cars.push(c); GS.rideCd = 0;
    metaRunStart(); kitRunStart();
  }
  // switch the map to a district (the 3D city is rebuilt when it changes)
  function loadDistrict(id) { if (city && city.dist === id) return; const d = DBY[id] || DISTS[0]; genCity(d.seed, d.id); if (X) rebuildCity(); }

  // every run starts on a clean map: no old blood, body stains or blown-up pumps and barrels
  function resetMap() {
    stains.clear();
    for (const p of city.props) {
      if (p.hp0 === undefined && p.hp !== undefined) p.hp0 = p.hp;
      if (p.hp0 !== undefined) p.hp = p.hp0;
      if (p.dead) { p.dead = false; p.solid = p.k === 'pump' || p.k === 'fountain'; if (p.mesh && p.k === 'pump' && X) p.mesh.material = X.vtoon; }
    }
    resetDecay();
  }
  /* ---------- spawning around the camera ---------- */
  function offscreenSpot(minD, maxD, ok) {
    const v = GS.view || { x0: GS.cam.x - 700, x1: GS.cam.x + 700, y0: GS.cam.y - 400, y1: GS.cam.y + 400 };
    for (let k = 0; k < 14; k++) {
      const a = R() * TAU, d = rr(minD, maxD), x = GS.cam.x + Math.cos(a) * d, y = GS.cam.y + Math.sin(a) * d;
      if (x > v.x0 - 60 && x < v.x1 + 60 && y > v.y0 - 60 && y < v.y1 + 60) continue;
      if (!ok(tileAt(x, y), x, y)) continue;
      return [x, y];
    }
    return null;
  }
  // a Zombie Town local: mostly plain walkers, some sprinters, now and then a brute or a dead cop still on patrol
  function spawnPed(anywhere) {
    const s = anywhere ? offscreenSpot(200, 1300, t => t === WALK || t === PLAZA || t === GAS || t === LOT) : offscreenSpot(800, 1300, t => t === WALK || t === PLAZA || t === GAS || t === LOT || t === GRASS);
    if (!s) return; const r = R(), kind = r < .74 ? 'zombie' : r < .87 ? 'runner' : r < .91 ? 'brute' : r < .98 ? 'zcop' : 'zswat';
    const p = makePerson(kind, s[0], s[1]); pickTarget(p); if (kind === 'zombie' || kind === 'runner') redzMaybe(p, 1 / 300); GS.peds.push(p);
  }
  // a car left in the road, a little crooked, sometimes already banged up: free to take
  function spawnAbandoned(anywhere) {
    const n = pick(city.nodes.filter(q => hyp(q.x - GS.cam.x, q.y - GS.cam.y) < 1500)); if (!n) return;
    const opts = [0, 1, 2, 3].filter(k => n.nb[k]); if (!opts.length) return; const d = pick(opts), [dx, dy] = DIRS[d], to = n.nb[d];
    const f = rr(.25, .75), side = R() < .5 ? 1 : -1, x = lp(n.x, to.x, f) - dy * 32 * side, y = lp(n.y, to.y, f) + dx * 32 * side;
    const v = GS.view; if (!anywhere && v && x > v.x0 - 80 && x < v.x1 + 80 && y > v.y0 - 80 && y < v.y1 + 80) return;
    if (GS.cars.some(c => hyp(c.x - x, c.y - y) < 90) || (!GS.pl.car && hyp(GS.pl.x - x, GS.pl.y - y) < 120)) return;
    const c = makeCar(pick(TRAFFIC.concat(['police'])), x, y, Math.atan2(dy, dx) * side + rr(-.5, .5), 'none'); c.abandoned = true;
    if (R() < .4) { c.hp = Math.round(c.max * rr(.45, .8)); for (let k = 0; k < 3; k++) c.dmgMarks.push([rr(-.4, .4), rr(-.35, .35), rr(4, 8)]); }
    GS.cars.push(c);
  }
  function fillParking() {
    for (const s of city.parking) {
      if (s.car && GS.cars.includes(s.car)) continue; s.car = null;
      const d = hyp(s.x - GS.cam.x, s.y - GS.cam.y); if (d > 1400) continue;
      const v = GS.view; if (v && s.x > v.x0 - 60 && s.x < v.x1 + 60 && s.y > v.y0 - 60 && s.y < v.y1 + 60 && GS.t > 1) continue;
      if (s.used && GS.t - s.used < 60) continue;
      if (GS.cars.some(c => hyp(c.x - s.x, c.y - s.y) < 50)) continue;
      const c = makeCar(pick(TRAFFIC.concat(['sports', 'muscle'])), s.x, s.y, s.a, 'none'); c.slot = s; s.car = c; GS.cars.push(c);
    }
  }
  // the noise brings the town's dead police: cops first, then SWAT as the stars climb
  function spawnLaw() {
    const s = offscreenSpot(650, 1050, t => walkable(t) || t === ROAD); if (!s) return;
    const p = makePerson(GS.stars >= 3 && R() < .25 + GS.stars * .08 ? 'zswat' : 'zcop', s[0], s[1]); p.aggro = true; p.cd = .5; GS.peds.push(p);
  }
  // at 2 stars and up the dead police come by car too: cruisers with two inside, SWAT trucks with four
  function spawnCop(foot) {
    if (foot) { spawnLaw(); return; }
    const swat = GS.stars >= 3 && GS.cars.filter(c => c.type === 'swat' && c.ai === 'police').length < GS.stars - 2;
    const s = offscreenSpot(800, 1200, t => t === ROAD); if (!s) return;
    const c = makeCar(swat ? 'swat' : 'police', s[0], s[1], Math.atan2(GS.cam.y - s[1], GS.cam.x - s[0]), 'police'); c.driver = makeLook(swat ? 'zswat' : 'zcop'); c.crew = swat ? 4 : 2; c.siren = true; GS.cars.push(c);
  }
  function spawnLoot() {
    const s = offscreenSpot(300, 1600, t => t === WALK || t === PLAZA || t === GRASS); if (!s) return;
    const r = R(), k = r < .35 ? 'health' : r < .6 ? 'armor' : 'cash';
    GS.pickups.push({ k, x: s[0], y: s[1], v: k === 'cash' ? ri(30, 110) : 0, t: 0, world: true });
  }
  const lootX = () => 4 * upL('loot');   // Scavenger: more pickups lying around
  function dropCash(x, y, v) { if (GS.pickups.length < 120) GS.pickups.push({ k: 'cash', x: x + rr(-10, 10), y: y + rr(-10, 10), v, t: 0 }); }

  function population(dt) {
    GS.spawnT -= dt; if (GS.spawnT > 0) return; GS.spawnT = .25;
    if (GS.mode === 'zombie') { zombiePop(); return; }
    const cx = GS.cam.x, cy = GS.cam.y;
    GS.peds = GS.peds.filter(p => !p.dead && (hyp(p.x - cx, p.y - cy) < 1750 || p.burn > 0));
    GS.cars = GS.cars.filter(c => c === GS.pl.car || c.mine && !c.dead || c.rare && !c.dead || hyp(c.x - cx, c.y - cy) < (c.ai === 'police' ? 2600 : 2000));
    for (const s of city.parking) if (s.car && !GS.cars.includes(s.car)) { if (hyp(s.car.x - s.x, s.car.y - s.y) > 20) s.used = GS.t; s.car = null; }
    const town = GS.peds.filter(p => !p.called).length, want = K.bot ? 50 : GS.sub === 'explore' ? 13 : GS.sub === 'race' ? 11 : GS.sub === 'blitz' ? 56 : 45;
    if (town < want) for (let k = 0; k < 3; k++) spawnPed(false);
    if (GS.cars.filter(c => c.abandoned).length < 14) spawnAbandoned(false);
    if ((GS.lootT -= .25) < 0) { GS.lootT = 3; GS.pickups = GS.pickups.filter(p => !p.world || hyp(p.x - cx, p.y - cy) < 2400); if (GS.pickups.filter(p => p.world).length < 14 + lootX()) spawnLoot(); fillParking(); }
    // the more noise, the more dead police and SWAT shamble in from out of sight
    if (GS.stars > 0 && !K.bot && GS.sub !== 'race' && GS.sub !== 'explore') {
      const law = GS.peds.filter(p => p.called && !p.dead).length;
      if (law < [0, 3, 6, 10, 14, 18][GS.stars] && R() < .25 + GS.stars * .08) { const n = GS.peds.length; spawnLaw(); if (GS.peds.length > n) GS.peds[GS.peds.length - 1].called = true; }
      const pcars = GS.cars.filter(c => c.ai === 'police').length;
      if (pcars < [0, 0, 2, 3, 5, 7][GS.stars] && R() < .3) spawnCop(false);
    }
  }

  /* ---------- zombie mode: waves of the dead ---------- */
  function spawnZombie() {
    const w = GS.z.wave, r = R();
    const kind = w >= 4 && r < Math.min(.15, (w - 3) * .035) ? 'brute' : w >= 3 && r < Math.min(.45, .15 + (w - 3) * .06) ? 'runner' : 'zombie';
    // they find you fast: they rise just off the screen, not far away, and they are quicker on their feet than the town's dead
    const s = offscreenSpot(480, 820, t => walkable(t) || t === ROAD) || offscreenSpot(650, 1150, t => walkable(t) || t === ROAD); if (!s) return false;
    const p = makePerson(kind, s[0], s[1]); p.hp = p.max = Math.round(p.hp * (1 + (w - 1) * .1)); p.spd = kind === 'zombie' ? 1.4 + Math.min(.9, w * .07) : kind === 'runner' ? 1.2 + Math.min(.3, w * .025) : 1.25 + Math.min(.3, w * .025); p.hunt = true;
    p.state = 'zombie'; p.cd = .5; redzMaybe(p, 1 / 200); GS.peds.push(p); return true;
  }
  function zombiePop() {
    const cx = GS.cam.x, cy = GS.cam.y, z = GS.z, st = .25;
    // stragglers left far behind circle back around
    for (const p of GS.peds) if (!p.dead && hyp(p.x - cx, p.y - cy) > 1250) { const s = offscreenSpot(480, 820, t => walkable(t) || t === ROAD); if (s) { p.x = s[0]; p.y = s[1]; p.stuck = 0; } }
    GS.peds = GS.peds.filter(p => !p.dead);
    GS.cars = GS.cars.filter(c => c === GS.pl.car || c.rare && !c.dead || hyp(c.x - cx, c.y - cy) < 2000);
    for (const s of city.parking) if (s.car && !GS.cars.includes(s.car)) { if (hyp(s.car.x - s.x, s.car.y - s.y) > 20) s.used = GS.t; s.car = null; }
    if ((GS.lootT -= st) < 0) { GS.lootT = 3; GS.pickups = GS.pickups.filter(p => !p.world || hyp(p.x - cx, p.y - cy) < 2400); if (GS.pickups.filter(p => p.world).length < 16 + lootX()) spawnLoot(); fillParking(); }
    if (K.bot || GS.pl.dead) return;
    if (z.breakT > 0) { z.breakT -= st; if (z.breakT <= 0) { z.wave++; z.boss = null; z.left = 8 + z.wave * 6; z.spawnT = 0; z.hordeT = Math.max(8, 22 - z.wave); banner('WAVE ' + z.wave, '#9be15d'); SFX('horde'); } return; }
    // the dead come faster every wave: shorter gaps between them, more of them on the street at once, and from
    // wave 3 sudden hordes that pour in together
    if (z.left > 0) {
      const cap = Math.min(64, 10 + z.wave * 4), gap = Math.max(.08, .8 * Math.pow(.84, z.wave - 1));
      z.spawnT = (z.spawnT || 0) + st;
      while (z.spawnT >= gap && z.left > 0 && GS.peds.length < cap) { z.spawnT -= gap; if (spawnZombie()) z.left--; else break; }
      if (z.spawnT > gap) z.spawnT = gap;
      if (z.wave >= 3 && (z.hordeT -= st) <= 0) { z.hordeT = Math.max(8, 22 - z.wave); let n = Math.min(z.left, 2 + Math.ceil(z.wave * .8)); if (n > 0) { banner('HORDE INCOMING!', '#ff4d4d'); SFX('horde', { v: 1.5 }); while (n-- > 0 && GS.peds.length < cap + 10 && spawnZombie()) z.left--; } }
      return;
    }
    // every wave ends with a boss; the wave is only over when it is dead
    if (!z.boss && GS.peds.length === 0) {
      const s = offscreenSpot(560, 900, t => walkable(t) || t === ROAD) || offscreenSpot(400, 1100, t => walkable(t) || t === ROAD || t === GRASS);
      if (!s) return;
      const b = makeBoss(z.wave, s[0], s[1]); GS.peds.push(b); z.boss = b;
      banner('BOSS: ' + b.name, '#ff3b3b'); SFX('roar', { x: b.x, y: b.y }); K.shake(6);
      return;
    }
    if (z.boss && z.boss.dead && GS.peds.length === 0) {
      z.boss = null; const bonus = 50 * z.wave; S.cash += bonus; GS.cashRun += bonus; GS.mayhem += 100 * z.wave; z.cleared = z.wave; z.breakT = Math.max(3, 9 - z.wave * .5);
      for (const c of GS.corpses) c.goT = R() * 1.4;   // the wave's bodies crumble to dust, one after another
      S.zbest = Math.max(S.zbest || 0, z.wave); track('wave', z.wave); addXP(40 + 10 * z.wave); banner('WAVE ' + z.wave + ' CLEARED! +$' + fmt(bonus), '#7ad957'); SFX('bell', { f: 330, n: 2 }); persist();
    }
  }

  /* ---------- noise and stars (Zombie Town) ---------- */
  // gunfire, blasts and kills make noise; enough of it and the town's dead police and SWAT come for you. It dies down
  // once you go quiet and none of them can see you
  const STAR_TEXT = ['', '', 'DEAD COPS IN CRUISERS', 'ZOMBIE SWAT TRUCKS INCOMING', 'THE WHOLE PRECINCT IS COMING', 'EVERY DEAD COP IN TOWN'];
  function addHeat(n, x, y) { if (K.bot || GS.mode !== 'city' || GS.sub === 'race' || GS.sub === 'explore') return; n *= (1 - .2 * (S.up.heat || 0)) * (GS.noiseK || 1); GS.heat = Math.min(320, GS.heat + n); GS.crimeT = 0; const s = starsFor(GS.heat); if (s > GS.stars) { GS.stars = s; S.stats.maxStars = Math.max(S.stats.maxStars, s); track('stars', s); if (s >= 2) { banner(s + ' STARS: ' + STAR_TEXT[s], '#ff4d4d'); SFX('radio'); } } }
  const starsFor = h => { let s = 0; for (let k = 1; k <= 5; k++) if (h >= HEAT_STARS[k]) s = k; return s; };
  function stepHeat(dt) {
    GS.crimeT += dt; const me = GS.pl.car || GS.pl;
    let seen = false; if (GS.stars > 0) for (const p of GS.peds) if (KINDS[p.kind].law && p.aggro && hyp(p.x - me.x, p.y - me.y) < 500 && los(p.x, p.y, me.x, me.y)) { seen = true; break; }
    GS.seen = seen;
    if (GS.crimeT > 3 + GS.stars && !seen) { GS.heat = Math.max(0, GS.heat - dt * (22 - GS.stars * 2.5)); const s = starsFor(GS.heat); if (s < GS.stars) { GS.stars = s; if (s === 0) { banner('THE DEAD LOST YOUR TRAIL', '#7ad957'); calmLaw(); } } }
  }
  // the dead police called in by the noise wander off again when it is gone
  function calmLaw() { for (const p of GS.peds) if (p.called) { p.aggro = false; p.called = false; pickTarget(p); } }

  /* ---------- mayhem and kills ---------- */
  function onKill(p, how, info) {
    GS.kills++;
    if (!K.bot) {   // the account's all-time kills, and the personal best for one match in this mode
      S.kills++;
      if (GS.kills > GS.kBest && !GS.kRec) { GS.kRec = true; if (GS.kBest > 0) { banner('NEW PERSONAL BEST!  ' + GS.kills + ' KILLS', '#ffd23f'); SFX('kaching'); } }
    }
    const law = KINDS[p.kind].law;
    GS.combo = GS.comboT > 0 ? GS.combo + 1 : 1; GS.comboT = 3.2;
    const base = p.boss ? 300 * GS.z.wave : p.kind === 'zswat' ? 45 : p.kind === 'zcop' ? 30 : p.kind === 'brute' ? 60 : p.kind === 'runner' ? 15 : 10;
    const bonus = { head: [15, 'HEADSHOT'], blast: [12, 'KNOCKOUT'], boom: [12, 'KABOOM!'], flat: [18, 'FLATTENED'], hit: [6, 'ROADKILL'], burn: [10, 'TOASTED'] }[how];
    addMayhem((base + (bonus ? bonus[0] : 0)), p.x, p.y, bonus ? bonus[1] : null);
    // cash for every kill, straight to you: more for tougher targets, style kills and combos
    if (!K.bot) { const pay = p.boss ? 150 + 60 * GS.z.wave : { zombie: 7, runner: 11, brute: 55, zcop: 22, zswat: 40 }[p.kind] || 6;   // kept small: cash should take work
      const v = Math.round(pay * (bonus ? 1.2 : 1) * (1 + Math.min(GS.combo - 1, 9) * .04 * (GS.comboK || 1)) * (1 + .25 * (S.up.cash || 0)) * (fest().cashK || 1) * (GS.cashK || 1));
      S.cash += v; GS.cashRun += v; GS.pops.push({ x: p.x + 14, y: p.y + 14, s: '+$' + v, c: '#7ad957', t: 0 }); SFX('coin', { v: .5 }); if ((GS.killSave = (GS.killSave || 0) + 1) % 5 === 0) persist(); }
    if (GS.combo >= 2) banner(COMBO_NAMES[Math.min(GS.combo, COMBO_NAMES.length - 1)] + '  x' + Math.min(GS.combo, 10), '#ffd23f', true);
    if (law) { GS.stats.cops++; if (!K.bot) S.stats.cops++; }
    addHeat(law ? (p.kind === 'zswat' ? 10 : 6) : p.kind === 'brute' ? 3 : 1, p.x, p.y);
    metaKill(p, how, info);
    const r = GS.ramp; if (r) { const w = info.car ? 'car' : (info.weapon || GS.pl.weapon); if (w === r.rp.w && (!r.rp.heads || how === 'head')) { r.n++; GS.pops.push({ x: p.x, y: p.y - 30, s: r.n + '/' + r.rp.n, c: '#ff4d4d', t: 0 }); } }
  }
  // a boss is down: whatever it called in drops with it, and the bloater bursts (stand back)
  function bossDies(p, info) {
    for (const q of GS.peds) if (q.minion === p && !q.dead) killPerson(q, { how: 'boom', a: R() * TAU, src: null, force: 200 });
    if (p.pop) GS.pending.push({ t: .15, f: () => { explode(p.x, p.y, 150 + 20 * p.tier, 70 + 15 * p.tier, p, true); slimeBurst(p.x, p.y, 46, 2.2); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + rr(-.3, .3), d = rr(70, 110); acidAt(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, rr(38, 52), 3, a); } } });
    GS.spit = GS.spit.filter(s => s.by !== p);
    banner(p.name + ' IS DOWN!', '#ffd23f'); SFX('bell', { f: 262, n: 2 }); K.shake(10);
  }
  function addMayhem(pts, x, y, label) {
    const m = Math.min(GS.combo || 1, 10), v = pts * m; GS.mayhem += v;
    GS.pops.push({ x, y, s: '+' + v + (label ? ' ' + label : ''), c: label ? '#ffd23f' : '#ffffff', t: 0, big: !!label });
  }
  function banner(s, c, small) { GS.banner = { s, c, t: 0, small }; }
  function toastMsg(s) { GS.msg = s; GS.msgT = 2.4; }

  /* ---------- the player ---------- */
  // a buzz in the hand on phones: the app's haptics when it has them, else the browser's vibrate (rate-limited)
  let buzzT = 0;
  function buzz(ms) {
    if (!GS || !GS.touch || K.bot || (S && S.set && S.set.haptics === false)) return; const now = performance.now(); if (now - buzzT < 70) return; buzzT = now;
    try { const H = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Haptics; if (H) H.impact({ style: ms >= 45 ? 'HEAVY' : ms >= 20 ? 'MEDIUM' : 'LIGHT' }); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }
  function hurtPlayer(dmg, how, a) {
    const pl = GS.pl; if (pl.dead || K.bot && dmg < 900) return;
    if (dmg < 900) dmg *= .75 * (pl.car ? 1 : 1 - .1 * upL('skin'));   // you last a bit longer: every hit lands at three quarters (less with Thick Skin)
    if (pl.car && dmg < 900) { damageCar(pl.car, dmg * .53, null); return; }
    GS.calmT = 0;
    if (pl.armor > 0) { const ab = Math.min(pl.armor, dmg * .7); pl.armor -= ab; dmg -= ab; }
    pl.hp -= dmg; kitHurt(pl, dmg); pl.flash = .15; GS.hurtT = .4; SFX('hurt', { v: Math.min(1, .4 + dmg / 40) }); buzz(dmg > 30 ? 30 : 15);
    if (a !== undefined) { bleed(pl.x, pl.y, 4, a, 200, .6); }
    if (pl.hp <= 0) playerDies(how === 'boom' || dmg >= 900 ? 'boom' : how === 'hit' ? 'hit' : how === 'burn' ? 'burn' : R() < .3 ? 'head' : 'shot', a || R() * TAU);
  }
  function playerDies(how, a) {
    const pl = GS.pl; if (pl.dead) return; pl.dead = true; pl.hp = 0; buzzT = 0; buzz(80);
    if (pl.car) { pl.car.ai = 'none'; pl.car = null; }
    goreDeath(pl, how, a, 300); GS.wasted = .001; GS.slow = .35;
    SFX('die'); auStop();
  }
  const carReach = c => c.d.len / 2 + 70 + Math.min(60, Math.abs(c.v || 0) * .15);   // generous, and more for moving cars
  function enterExit() {
    const pl = GS.pl; if (pl.dead) return;
    if (pl.car) {
      const c = pl.car, [fx, fy] = carFwd(c);
      for (const s of [-1, 1]) { const e = { x: c.x + fy * s * (c.d.wid / 2 + 16) - fx * 4, y: c.y - fx * s * (c.d.wid / 2 + 16) - fy * 4 }; collideCircle(e, 9); if (hyp(e.x - c.x, e.y - c.y) > c.d.wid / 2 + 6) { pl.x = e.x; pl.y = e.y; break; } }
      c.ai = 'none'; c.driver = null; pl.car = null; SFX('doorOpen'); setTimeout(() => SFX('doorShut'), 380); return;
    }
    let best = null, bd = 1e9; for (const c of GS.cars) { if (c.dead) continue; const d = hyp(c.x - pl.x, c.y - pl.y); if (d < carReach(c) && d < bd) { bd = d; best = c; } }
    if (!best) { toastMsg('No car close enough'); return; }
    const c = best;
    c.ai = 'player'; c.driver = pl.look; c.abandoned = false; pl.car = c; if (!K.bot) S.st.carsIn++; if (c.slot) { c.slot.car = null; c.slot.used = GS.t; c.slot = null; }
    SFX('doorOpen'); setTimeout(() => SFX('doorShut'), 420);
  }
  function stepPlayer(dt, inp) {
    const pl = GS.pl; if (pl.dead) return;
    pl.flash = Math.max(0, pl.flash - dt); pl.hitCd -= dt; pl.recoil = Math.max(0, pl.recoil - dt * 8);
    const src = pl.car || pl;
    if (inp.aimA !== undefined) pl.aim = inp.aimA; else { pl.aim = Math.atan2(pl.aimY - src.y, pl.aimX - src.x); }
    if (pl.car) {
      const c = pl.car; let thr = inp.thr, steer = inp.steer, brake = inp.brake;
      if (inp.stick) { // touch: drive toward the stick's direction
        const da = angD(c.a, inp.stick.a), m = inp.stick.m;
        if (Math.abs(da) > 2.3 && Math.abs(c.v) < 200) { thr = -m; steer = -Math.sign(da); } else { thr = m * (Math.abs(da) > 1.2 && c.v > 300 ? .3 : 1); steer = cl(da * 2, -1, 1); }
        brake = brake || (Math.abs(da) > 1.4 && c.v > 260);
      }
      driveCar(c, thr, steer, brake, dt); carHitsPeople(c);
      pl.x = c.x; pl.y = c.y; pl.a = c.a;
    } else {
      let mx = inp.mx, my = inp.my; const m = hyp(mx, my); if (m > 1) { mx /= m; my /= m; }
      pl.moving = m > .1; const sp = KINDS.player.sp * (1 + .12 * (S.up.feet || 0)) * (GS.spdK || 1) * (GS.adrT > 0 ? 1.4 : 1);
      pl.x += (mx * sp + pl.kx) * dt; pl.y += (my * sp + pl.ky) * dt; pl.kx *= Math.pow(.02, dt); pl.ky *= Math.pow(.02, dt);
      if (pl.moving) pl.ph += sp * dt * .09;
      collideCircle(pl, 9);
      for (const c of GS.cars) { const reach = carR(c) + 12; if (Math.abs(pl.x - c.x) > reach || Math.abs(pl.y - c.y) > reach) continue; for (const cc of carCircles(c, CCB)) { const dx = pl.x - cc[0], dy = pl.y - cc[1], d = hyp(dx, dy), mm = cc[2] + 9; if (d < mm && d > .01) { pl.x = cc[0] + dx / d * mm; pl.y = cc[1] + dy / d * mm; } } }
      // the body faces where you walk; only the arms and gun swing to the aim (shots always go where you aim)
      if (pl.moving) pl.a += angD(pl.a, Math.atan2(my, mx)) * Math.min(1, dt * 12);
      if (pl.burn > 0) { pl.burn -= dt; hurtPlayer(10 * dt, 'burn'); if (R() < dt * 6) GS.fire.push({ x: pl.x, y: pl.y, t: 0, T: .4, r: 9 }); }
    }
    playerFire(dt, inp.fire);
  }
  const haveGuns = () => WEAPONS.filter(w => GS.pl.ammo[w.id] !== undefined || (GS.ramp && GS.ramp.rp.w === w.id));
  function switchWeapon(dir, id) {
    const pl = GS.pl, have = haveGuns();
    if (typeof id === 'number') { const w = have[id]; if (w && w.id !== pl.weapon) { pl.weapon = w.id; pl.fireCd = Math.max(pl.fireCd, .15); SFX('clack'); } return; }
    if (id) { if (have.some(w => w.id === id)) pl.weapon = id; return; }
    let i = have.findIndex(w => w.id === pl.weapon); i = (i + dir + have.length) % have.length; pl.weapon = have[i].id; pl.fireCd = Math.max(pl.fireCd, .15); SFX('clack');
  }

  /* ---------- pickups, rampages, shops ---------- */
  function stepPickups(dt) {
    const pl = GS.pl; if (pl.dead) return; const me = pl.car || pl, mg = upL('magnet'), rad = pl.car ? (pl.car.d.len / 2 + 10) * (1 + .3 * mg) : 26 * (1 + .6 * mg);
    for (let i = GS.pickups.length - 1; i >= 0; i--) {
      const p = GS.pickups[i]; p.t += dt; if (!p.world && p.t > 30) { GS.pickups.splice(i, 1); continue; }
      if (p.t < .3 || hyp(p.x - me.x, p.y - me.y) > rad) continue;
      if (p.k === 'clock') { GS.blitzT = (GS.blitzT || 0) + 10; GS.pops.push({ x: p.x, y: p.y - 10, s: '+10 SECONDS', c: '#4dfcff', t: 0, big: true }); SFX('ping', { f: 1320 }); }
      else if (p.k === 'cash') { const v = Math.round(p.v * (1 + .25 * (S.up.cash || 0)) * (fest().lootK || 1) * (GS.cashK || 1)); if (!K.bot) S.cash += v; GS.cashRun += v; GS.pops.push({ x: p.x, y: p.y - 10, s: '+$' + v, c: '#7ad957', t: 0 }); SFX('coin'); }
      else if (p.k === 'health') { if (pl.hp >= pl.max) continue; pl.hp = Math.min(pl.max, pl.hp + (p.help ? 60 : 45) * (1 + .3 * upL('medi'))); GS.pops.push({ x: p.x, y: p.y - 10, s: 'MEDKIT +HEALTH', c: '#ff6a6a', t: 0, big: true }); SFX('medkit'); }   // used the moment you touch it
      else if (p.k === 'armor') { if (pl.armor >= 100) continue; pl.armor = Math.min(100, pl.armor + 50); GS.pops.push({ x: p.x, y: p.y - 10, s: '+ARMOR', c: '#6ac8ff', t: 0 }); SFX('armor'); }
      else if (p.k === 'mat') hqCityPick(p);   /* HQ */ // a Red Gem cache
      else if (p.k === 'ammo') {
        // ammo boxes lend you a gun you do not own yet, for this run
        const lend = WEAPONS.filter(q => !S.owned.includes(q.id) && q.price <= 18000);
        if (!lend.length) { const v = 35; if (!K.bot) S.cash += v; GS.cashRun += v; GS.pops.push({ x: p.x, y: p.y - 10, s: '+$' + v, c: '#7ad957', t: 0 }); SFX('coin'); GS.pickups.splice(i, 1); continue; }
        const w = pick(lend), had = pl.ammo[w.id] !== undefined;
        pl.ammo[w.id] = (had ? pl.ammo[w.id] : 0) + Math.ceil(w.ammoBuy * (had ? .5 : .6));
        GS.pops.push({ x: p.x, y: p.y - 10, s: (had ? '+AMMO ' : 'FOUND ') + w.name.toUpperCase(), c: '#ffd23f', t: 0, big: !had }); SFX('gun');
      }
      GS.pickups.splice(i, 1);
    }
    // rampage skulls
    if (!GS.ramp) for (const s of city.skulls) { if (s.done === GS || hyp(s.x - me.x, s.y - me.y) > rad + 6) continue; startRampage(s); break; }
    if (GS.ramp) { const r = GS.ramp; r.t -= dt; if (r.n >= r.rp.n) endRampage(true); else if (r.t <= 0) endRampage(false); }
    // shops
    for (const s of city.shops) {
      const d = hyp(s.x - me.x, s.y - me.y);
      if (d > 60) { if (GS.shopLock === s) GS.shopLock = null; continue; }
      if (GS.shopLock === s || d > (s.kind === 'spray' ? 56 : 34)) continue;
      GS.shopLock = s;
      if (s.kind === 'gun') medic();
      else respray();
    }
  }
  function startRampage(s) {
    const rp = s.rp; GS.ramp = { rp, s, t: rp.t, n: 0 }; s.done = GS;
    if (rp.w !== 'car') { GS.ramp.back = GS.pl.weapon; GS.pl.weapon = rp.w; if (GS.pl.ammo[rp.w] === undefined) { GS.pl.temp[rp.w] = true; GS.pl.ammo[rp.w] = 0; } }
    banner('RAMPAGE! ' + rp.text.toUpperCase() + ' IN ' + rp.t + 's', '#ff4d4d'); SFX('whoosh'); SFX('roar', { v: .6 }); K.flash('#ff2020', .3);
  }
  function endRampage(win) {
    const r = GS.ramp; GS.ramp = null;
    for (const id in GS.pl.temp) delete GS.pl.ammo[id]; GS.pl.temp = {}; if (r.back) GS.pl.weapon = r.back;   // back to the gun you brought
    if (win && K.bot) return;   // the title-screen demo never pays into the save
    if (win) { const first = !S.rampages[r.rp.id], cash = first ? Math.round(r.rp.cash * .4) : Math.round(r.rp.cash * .08); S.rampages[r.rp.id] = (S.rampages[r.rp.id] || 0) + 1; S.cash += cash; GS.cashRun += cash; GS.mayhem += 500; banner('RAMPAGE COMPLETE! +$' + fmt(cash), '#7ad957'); SFX('kaching'); persist(); }
    else banner('RAMPAGE FAILED', '#ff4d4d');
  }
  function respray() {
    const pl = GS.pl; if (K.bot) return;   // the title-screen demo never spends the player's cash
    if (!pl.car) { toastMsg('Drive a car in to get a respray'); return; }
    if (GS.stars === 0 && pl.car.hp >= pl.car.max) { toastMsg('Respray: fix your car and lose your stars'); return; }
    const cost = GS.stars ? sprayCost(GS.stars) : 150;
    if (S.cash < cost) { toastMsg('A respray costs ' + money(cost)); return; }
    S.cash -= cost; GS.heat = 0; GS.stars = 0; GS.crimeT = 99; const c = pl.car; c.hp = c.max; c.fireT = 0; c.dmgMarks = []; c.bloodFront = 0; c.col = pick(c.d.cols.length > 1 ? c.d.cols.filter(k => k !== c.col) : c.d.cols);
    calmLaw(); persist();
    banner('FRESH PAINT, NO SCENT. -' + money(cost), '#4dd2ff'); SFX('spray');
  }
  // bombs fall on the enemies nearest to you (never right on top of you), once the shop closes
  function airstrike() {
    const me = GS.pl.car || GS.pl, tg = [];
    pedsNear(me.x, me.y, 750, p => { const d = hyp(p.x - me.x, p.y - me.y); if (d > 150) tg.push([d, p.x, p.y]); });
    tg.sort((a, b) => a[0] - b[0]);
    const spots = tg.slice(0, 12).map(q => [q[1], q[2]]);
    while (spots.length < 6) { const a = R() * TAU, d = rr(260, 520); spots.push([me.x + Math.cos(a) * d, me.y + Math.sin(a) * d]); }
    banner('AIRSTRIKE INCOMING!', '#ffd23f');
    spots.forEach(([x, y], i) => GS.pending.push({ t: .5 + i * .16, f: () => explode(x + rr(-20, 20), y + rr(-20, 20), 120, 360, GS.pl, true) }));
    SFX('jet');
  }
  // a car dropped off on the nearest free bit of road (your ride from the garage)
  function dropCar(type, near) {
    const me = GS.pl.car || GS.pl; let spot = null;
    for (let k = 0; k < 80 && !spot; k++) { const a = R() * TAU, d = rr(near ? 50 : 70, (near ? 60 : 90) + k * 6), x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d, t = tileAt(x, y); if ((t === ROAD || t === LOT) && !GS.cars.some(c => hyp(c.x - x, c.y - y) < 75) && hyp(x - me.x, y - me.y) > 45) spot = [x, y, a + Math.PI / 2]; }
    if (!spot) return null;
    const c = makeCar(type, spot[0], spot[1], spot[2], 'none'); c.mine = true; GS.cars.push(c); return c;
  }
  // C: call your ride over (once a minute)
  function callRide() {
    if (!S.ride) { toastMsg('Buy a car in the Garage (main menu) to call your ride'); return; }
    if (GS.pl.car && GS.pl.car.mine) { toastMsg('You are already in your ride'); return; }
    if (GS.rideCd > 0) { toastMsg('Your ride is on its way back in ' + Math.ceil(GS.rideCd) + 's'); return; }
    const c = applyRide(dropCar(S.ride)); if (!c) { toastMsg('No road close enough for your ride'); return; }
    GS.rideCd = 60; GS.pops.push({ x: c.x, y: c.y - 20, s: 'YOUR ' + c.d.name.toUpperCase(), c: '#ffd23f', t: 0, big: true }); SFX('honk', { x: c.x, y: c.y });
  }
  // items you bought in the shop and carry into runs: J decoy
  function useItem(id) {
    const pl = GS.pl, n = S.items[id] || 0, it = ITEMS.find(q => q.id === id); if (pl.dead || !it) return;
    if (!n) { toastMsg('No ' + it.name.toLowerCase() + 's left: buy more in the shop'); return; }
    if (id === 'bribe') { if (GS.mode !== 'city') { toastMsg('Decoys only work in Zombie Town'); return; } if (!GS.stars) { toastMsg('No dead cops are after you'); return; } GS.heat = 0; GS.stars = 0; GS.crimeT = 99; calmLaw(); banner('THE DEAD COPS CHASE THE DECOY', '#4dd2ff'); SFX('radio'); }
    S.items[id] = n - 1; track('item'); persist();
  }
  // the red MEDIC stations in the city: full health and armor for a fee
  function medic() {
    const pl = GS.pl, cost = 300; if (K.bot) return; if (pl.car) { toastMsg('Get out of the car for the medic'); return; }
    if (pl.hp >= pl.max && pl.armor >= 100) { toastMsg('Medic: full health and armor for ' + money(cost)); return; }
    if (S.cash < cost) { toastMsg('The medic costs ' + money(cost)); return; }
    S.cash -= cost; pl.hp = pl.max; pl.armor = 100; persist(); banner('PATCHED UP! -' + money(cost), '#ff6a6a'); SFX('medkit');
  }

  /* ---------- the camera ---------- */
  function stepCamera(dt) {
    const pl = GS.pl, c = pl.car, tx = (c ? c.x + c.vx * .45 : pl.x + Math.cos(pl.aim) * 60), ty = (c ? c.y + c.vy * .45 : pl.y + Math.sin(pl.aim) * 40);
    GS.cam.x = lp(GS.cam.x, tx, Math.min(1, dt * 4)); GS.cam.y = lp(GS.cam.y, ty, Math.min(1, dt * 4));
    const zt = c ? 1 - Math.min(.32, Math.abs(c.v) / 1700) : 1; GS.cam.z = lp(GS.cam.z, zt * GS.zoomBase, Math.min(1, dt * 2));
  }

  /* ---------- one step of the whole city ---------- */
  // hurt? a medkit turns up nearby (shown on the radar) so you can run to it; it heals you as soon as you touch it
  function medkitHelp(dt) {
    const pl = GS.pl; if (K.bot || pl.dead) return;
    if ((GS.helpT = (GS.helpT || 0) - dt) > 0) return; GS.helpT = 1;
    if (pl.hp >= pl.max * .4) return;
    const me = pl.car || pl; if (GS.pickups.some(p => p.k === 'health' && hyp(p.x - me.x, p.y - me.y) < 650)) return;
    for (let k = 0; k < 40; k++) { const a = R() * TAU, d = rr(180, 400), x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d, t = tileAt(x, y);
      // somewhere you can see it: on screen, clear of the HUD and the buttons, and not behind a building
      const sp = X && toScreen(x, y, 16), kv = K.view, kh = kv.y1 - kv.y0, onScreen = !X || (sp && sp[0] > kv.x0 + 60 && sp[0] < kv.x1 - 60 && sp[1] > kv.y0 + kh * .25 && sp[1] < kv.y1 - kh * .32);
      if ((walkable(t) || t === ROAD) && los(me.x, me.y, x, y) && onScreen && !(X && behindBuilding(x, 16, y))) { GS.pickups.push({ k: 'health', x, y, v: 0, t: 0, world: true, help: true }); GS.helpT = 8; toastMsg('A medkit is nearby: look for the red cross'); return; } }
  }
  function stepWorld(dt, inp) {
    medkitHelp(dt);
    GS.t += dt; GS.rideCd = Math.max(0, (GS.rideCd || 0) - dt);
    GS.comboT = Math.max(0, GS.comboT - dt); if (GS.comboT === 0) GS.combo = 0;
    stepPlayer(dt, inp);
    // catching your breath: after 5 s without being hit, health creeps back (4 a second) up to 60% of the bar (more with Fast Healer)
    { const pl = GS.pl, rg = upL('regen'), top = pl.max * (.6 + .15 * rg); GS.calmT = (GS.calmT || 0) + dt; GS.adrT = Math.max(0, (GS.adrT || 0) - dt); if (!pl.dead && GS.calmT > 5 && pl.hp < top) pl.hp = Math.min(top, pl.hp + (4 + 3 * rg) * dt); }
    { const me = GS.pl.car || GS.pl; wrapCity(me.x, me.y); }   // the endless map: keep the town's fixed things on the copy you are in
    bucketPeople();
    for (const p of GS.peds) if (!p.dead) stepPerson(p, dt);
    stepCars(dt); stepSpit(dt); stepProjectiles(dt); stepGore(dt);
    stepPickups(dt); stepHeat(dt); population(dt); stepCamera(dt); metaStep(dt); stepMetaFx(dt);
    for (let i = GS.pops.length - 1; i >= 0; i--) { const p = GS.pops[i]; p.t += dt; p.y -= 30 * dt; if (p.t > 1.2) GS.pops.splice(i, 1); }
    if (GS.banner) { GS.banner.t += dt; if (GS.banner.t > 2.6) GS.banner = null; }
    GS.msgT = Math.max(0, GS.msgT - dt);
    if ((GS.saveT += dt) > 10) { GS.saveT = 0; persist(); }
  }
