
  /* ================= a run ================= */
  let GS = null, MODE = 'city';   // MODE: 'city' or 'zombie', picked on the title screen
  const HEAT_STARS = [0, 15, 50, 110, 190, 290];   // heat needed for each star (raised so the cops come less easily)
  function newRun() {
    if (!city) genCity(20261208);
    const spots = []; for (let y = 30; y < 74; y++) for (let x = 30; x < 74; x++) if (tAt(x, y) === WALK && tAt(x + 1, y) === ROAD) spots.push([x * T + 32, y * T + 32]);
    const [sx, sy] = spots.length ? pick(spots) : [WPX / 2, WPY / 2];
    const pl = makePerson('player', sx, sy);
    const up = S.up;
    pl.look = { skin: '#e8b48a', hair: '#2b1d14', shirt: '#e0453a', pants: '#2e3a59' }; pl.hp = pl.max = 100 + 25 * (up.hp || 0); pl.armor = Math.min(100, 50 * (up.kev || 0));
    pl.weapon = S.owned.includes(S.main) ? S.main : 'pistol'; pl.ammo = {}; for (const id of S.owned) pl.ammo[id] = Infinity; pl.aim = 0; pl.aimX = sx; pl.aimY = sy; pl.fireCd = 0; pl.spin = 0; pl.car = null; pl.hitCd = 0; pl.kx = 0; pl.ky = 0; pl.recoil = 0; pl.temp = {};   // guns you own never run dry
    GS = { pl, peds: [], cars: [], heli: null, drops: [], spurts: [], pools: [], bloodAt: [], prints: [], gibs: [], corpses: [], smoke: [], fire: [], booms: [], sparks: [], tracers: [], flashes: [], rockets: [], nades: [], flames: [], pending: [], pickups: [], pops: [],
      cam: { x: sx, y: sy, z: 1 }, stars: 0, heat: 0, crimeT: 99, mayhem: 0, combo: 0, comboT: 0, kills: 0, cashRun: 0, stats: { heads: 0, limbs: 0, splats: 0, cars: 0, cops: 0 }, ramp: null, shop: null, shopLock: null,
      t: 0, zoomBase: 1, screams: 0, skidS: 0, flameS: 0, spawnT: 0, wasted: 0, banner: null, msg: null, msgT: 0, lootT: 0, slow: 1, saveT: 0 };
    GS.mode = K.bot ? 'city' : MODE; GS.kBest = S.bk[GS.mode] || 0; GS.kRec = false; GS.z = { wave: 0, left: 0, breakT: 4, cleared: 0 };
    resetMap();
    // the city fills up around you straight away (in zombie mode it is empty, and the dead are coming)
    if (GS.mode === 'city') { for (let k = 0; k < 40; k++) spawnPed(true); for (let k = 0; k < 16; k++) spawnTraffic(true); }
    fillParking();
    for (let k = 0; k < 14; k++) spawnLoot();
    // a car to start with, right by the curb
    const [fx, fy] = [sx + T, sy]; const c = makeCar(!K.bot && S.ride ? S.ride : pick(['sports', 'muscle', 'sedan']), fx, fy, Math.PI / 2, 'none'); c.mine = !K.bot && !!S.ride; GS.cars.push(c); GS.rideCd = 0;
  }

  // every run starts on a clean map: no old blood, body stains or blown-up pumps and barrels
  function resetMap() {
    stains.clear();
    for (const p of city.props) {
      if (p.hp0 === undefined && p.hp !== undefined) p.hp0 = p.hp;
      if (p.hp0 !== undefined) p.hp = p.hp0;
      if (p.dead) { p.dead = false; p.solid = p.k === 'pump' || p.k === 'fountain'; if (p.mesh && p.k === 'pump' && X) p.mesh.material = X.vtoon; }
    }
  }
  /* ---------- spawning around the camera ---------- */
  function offscreenSpot(minD, maxD, ok) {
    const v = GS.view || { x0: GS.cam.x - 700, x1: GS.cam.x + 700, y0: GS.cam.y - 400, y1: GS.cam.y + 400 };
    for (let k = 0; k < 14; k++) {
      const a = R() * TAU, d = rr(minD, maxD), x = GS.cam.x + Math.cos(a) * d, y = GS.cam.y + Math.sin(a) * d;
      if (x > v.x0 - 60 && x < v.x1 + 60 && y > v.y0 - 60 && y < v.y1 + 60) continue;
      if (x < 0 || y < 0 || x >= WPX || y >= WPY || !ok(tileAt(x, y), x, y)) continue;
      return [x, y];
    }
    return null;
  }
  function spawnPed(anywhere) {
    const s = anywhere ? offscreenSpot(200, 1300, t => t === WALK || t === PLAZA || t === GAS || t === LOT) : offscreenSpot(800, 1300, t => t === WALK || t === PLAZA || t === GAS || t === LOT || t === GRASS);
    if (!s) return; const p = makePerson(R() < .1 ? 'gang' : 'civ', s[0], s[1]); pickTarget(p); GS.peds.push(p);
  }
  function spawnTraffic(anywhere) {
    const n = pick(city.nodes.filter(q => hyp(q.x - GS.cam.x, q.y - GS.cam.y) < 1500)); if (!n) return;
    const opts = [0, 1, 2, 3].filter(k => n.nb[k]); if (!opts.length) return; const d = pick(opts), [dx, dy] = DIRS[d], to = n.nb[d];
    const f = rr(.25, .75), x = lp(n.x, to.x, f) - dy * 32, y = lp(n.y, to.y, f) + dx * 32;
    const v = GS.view; if (!anywhere && v && x > v.x0 - 80 && x < v.x1 + 80 && y > v.y0 - 80 && y < v.y1 + 80) return;
    if (GS.cars.some(c => hyp(c.x - x, c.y - y) < 90) || (!GS.pl.car && hyp(GS.pl.x - x, GS.pl.y - y) < 120)) return;
    const c = makeCar(pick(TRAFFIC), x, y, Math.atan2(dy, dx), 'traffic'); c.driver = makeLook('civ'); startSeg(c, n, d); c.v = c.cruise * .8; c.vx = dx * c.v; c.vy = dy * c.v; GS.cars.push(c);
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
  function spawnCop(foot) {
    if (foot) { const s = offscreenSpot(700, 1100, t => walkable(t) || t === ROAD); if (!s) return; const p = makePerson(GS.stars >= 3 && R() < .4 ? 'swat' : 'cop', s[0], s[1]); p.state = 'fight'; GS.peds.push(p); return; }
    const swat = GS.stars >= 3 && GS.cars.filter(c => c.type === 'swat' && c.ai === 'police').length < GS.stars - 2;
    const s = offscreenSpot(650, 1100, t => t === ROAD); if (!s) return;
    const c = makeCar(swat ? 'swat' : 'police', s[0], s[1], Math.atan2(GS.cam.y - s[1], GS.cam.x - s[0]), 'police'); c.driver = makeLook(swat ? 'swat' : 'cop'); c.crew = swat ? 4 : 2; c.siren = true; GS.cars.push(c);
  }
  function spawnLoot() {
    const s = offscreenSpot(300, 1600, t => t === WALK || t === PLAZA || t === GRASS); if (!s) return;
    const r = R(), k = r < .3 ? 'health' : r < .5 ? 'armor' : r < .85 ? 'ammo' : 'cash';
    GS.pickups.push({ k, x: s[0], y: s[1], v: k === 'cash' ? ri(30, 110) : 0, t: 0, world: true });
  }
  function dropCash(x, y, v) { if (GS.pickups.length < 120) GS.pickups.push({ k: 'cash', x: x + rr(-10, 10), y: y + rr(-10, 10), v, t: 0 }); }

  function population(dt) {
    GS.spawnT -= dt; if (GS.spawnT > 0) return; GS.spawnT = .25;
    if (GS.mode === 'zombie') { zombiePop(); return; }
    const cx = GS.cam.x, cy = GS.cam.y;
    GS.peds = GS.peds.filter(p => !p.dead && (hyp(p.x - cx, p.y - cy) < 1750 || p.burn > 0));
    GS.cars = GS.cars.filter(c => c === GS.pl.car || hyp(c.x - cx, c.y - cy) < (c.ai === 'police' ? 2600 : 2000));
    for (const s of city.parking) if (s.car && !GS.cars.includes(s.car)) { if (hyp(s.car.x - s.x, s.car.y - s.y) > 20) s.used = GS.t; s.car = null; }
    const civ = GS.peds.filter(p => !KINDS[p.kind].law).length, want = K.bot ? 50 : 58;
    if (civ < want) for (let k = 0; k < 3; k++) spawnPed(false);
    if (GS.cars.filter(c => c.ai === 'traffic').length < 20) spawnTraffic(false);
    if ((GS.lootT -= .25) < 0) { GS.lootT = 3; GS.pickups = GS.pickups.filter(p => !p.world || hyp(p.x - cx, p.y - cy) < 2400); if (GS.pickups.filter(p => p.world).length < 14) spawnLoot(); fillParking(); }
    // the police response grows with the stars
    if (GS.stars > 0 && !K.bot) {
      const cops = GS.peds.filter(p => KINDS[p.kind].law).length, pcars = GS.cars.filter(c => c.ai === 'police').length;
      if (cops < Math.min(10, GS.stars * 2) && R() < .35) spawnCop(true);
      if (pcars < [0, 1, 2, 4, 5, 7][GS.stars] && R() < .3) spawnCop(false);
      if (GS.stars >= 4 && !GS.heli) { const a = R() * TAU; GS.heli = { x: cx + Math.cos(a) * 900, y: cy + Math.sin(a) * 900, z: 120, a: 0, vx: 0, vy: 0, hp: 900, cd: 2 }; }
    }
  }

  /* ---------- zombie mode: waves of the dead ---------- */
  function spawnZombie() {
    const w = GS.z.wave, r = R();
    const kind = w >= 4 && r < Math.min(.15, (w - 3) * .035) ? 'brute' : w >= 3 && r < Math.min(.45, .15 + (w - 3) * .06) ? 'runner' : 'zombie';
    const s = offscreenSpot(650, 1150, t => walkable(t) || t === ROAD); if (!s) return false;
    const p = makePerson(kind, s[0], s[1]); p.hp = p.max = Math.round(p.hp * (1 + (w - 1) * .1)); p.spd = kind === 'zombie' ? 1 + Math.min(.8, w * .06) : 1 + Math.min(.25, w * .02);
    p.state = 'zombie'; p.cd = .5; GS.peds.push(p); return true;
  }
  function zombiePop() {
    const cx = GS.cam.x, cy = GS.cam.y, z = GS.z, st = .25;
    // stragglers left far behind circle back around
    for (const p of GS.peds) if (!p.dead && hyp(p.x - cx, p.y - cy) > 1700) { const s = offscreenSpot(700, 1100, t => walkable(t) || t === ROAD); if (s) { p.x = s[0]; p.y = s[1]; p.stuck = 0; } }
    GS.peds = GS.peds.filter(p => !p.dead);
    GS.cars = GS.cars.filter(c => c === GS.pl.car || hyp(c.x - cx, c.y - cy) < 2000);
    for (const s of city.parking) if (s.car && !GS.cars.includes(s.car)) { if (hyp(s.car.x - s.x, s.car.y - s.y) > 20) s.used = GS.t; s.car = null; }
    if ((GS.lootT -= st) < 0) { GS.lootT = 3; GS.pickups = GS.pickups.filter(p => !p.world || hyp(p.x - cx, p.y - cy) < 2400); if (GS.pickups.filter(p => p.world).length < 16) spawnLoot(); fillParking(); }
    if (K.bot || GS.pl.dead) return;
    if (z.breakT > 0) { z.breakT -= st; if (z.breakT <= 0) { z.wave++; z.left = 10 + z.wave * 7; z.spawnT = 0; z.hordeT = Math.max(8, 22 - z.wave); banner('WAVE ' + z.wave, '#9be15d'); K.chime(196, [0, 3, 6, 10]); } return; }
    // the dead come faster every wave: shorter gaps between them, more of them on the street at once, and from
    // wave 3 sudden hordes that pour in together
    if (z.left > 0) {
      const cap = Math.min(80, 12 + z.wave * 5), gap = Math.max(.08, .8 * Math.pow(.84, z.wave - 1));
      z.spawnT = (z.spawnT || 0) + st;
      while (z.spawnT >= gap && z.left > 0 && GS.peds.length < cap) { z.spawnT -= gap; if (spawnZombie()) z.left--; else break; }
      if (z.spawnT > gap) z.spawnT = gap;
      if (z.wave >= 3 && (z.hordeT -= st) <= 0) { z.hordeT = Math.max(8, 22 - z.wave); let n = Math.min(z.left, 3 + z.wave); if (n > 0) { banner('HORDE INCOMING!', '#ff4d4d'); K.sfx(110, .5, 'sawtooth', .06, -40); while (n-- > 0 && GS.peds.length < cap + 10 && spawnZombie()) z.left--; } }
      return;
    }
    if (GS.peds.length === 0) {
      const bonus = 50 * z.wave; S.cash += bonus; GS.cashRun += bonus; GS.mayhem += 100 * z.wave; z.cleared = z.wave; z.breakT = Math.max(3, 9 - z.wave * .5);
      S.zbest = Math.max(S.zbest || 0, z.wave); banner('WAVE ' + z.wave + ' CLEARED! +$' + fmt(bonus), '#7ad957'); K.chime(523, [0, 4, 7, 12]); persist();
    }
  }

  /* ---------- heat and stars ---------- */
  function addHeat(n, x, y) { if (K.bot || GS.mode === 'zombie') return; n *= 1 - .2 * (S.up.heat || 0); GS.heat = Math.min(320, GS.heat + n); GS.crimeT = 0; const s = starsFor(GS.heat); if (s > GS.stars) { GS.stars = s; S.stats.maxStars = Math.max(S.stats.maxStars, s); if (s >= 2) { banner(s + ' STAR' + (s > 1 ? 'S' : '') + ' WANTED', '#ff4d4d'); K.sfx(880, .2, 'square', .05); K.sfx(660, .2, 'square', .05, 0, .2); } } }
  // a cop (on foot or in a car) within r of a spot: small crimes only count when one is around
  function copNear(x, y, r) { if (GS.stars > 0) return true; for (const p of GS.peds) if (!p.dead && KINDS[p.kind].law && Math.abs(p.x - x) < r && Math.abs(p.y - y) < r) return true; for (const c of GS.cars) if (c.d.cop && !c.dead && c.ai !== 'player' && Math.abs(c.x - x) < r && Math.abs(c.y - y) < r) return true; return false; }
  const starsFor = h => { let s = 0; for (let k = 1; k <= 5; k++) if (h >= HEAT_STARS[k]) s = k; return s; };
  function stepHeat(dt) {
    GS.crimeT += dt; const pl = GS.pl, me = pl.car || pl;
    let seen = false; if (GS.stars > 0) { for (const p of GS.peds) if (KINDS[p.kind].law && hyp(p.x - me.x, p.y - me.y) < 500 && los(p.x, p.y, me.x, me.y)) { seen = true; break; } if (!seen) for (const c of GS.cars) if (c.ai === 'police' && hyp(c.x - me.x, c.y - me.y) < 600 && los(c.x, c.y, me.x, me.y)) { seen = true; break; } if (GS.heli && !GS.heli.dead) seen = true; }
    GS.seen = seen;
    if (GS.crimeT > 3 + GS.stars && !seen) { GS.heat = Math.max(0, GS.heat - dt * (22 - GS.stars * 2.5)); const s = starsFor(GS.heat); if (s < GS.stars) { GS.stars = s; if (s === 0) { banner('YOU LOST THE COPS', '#7ad957'); for (const c of GS.cars) if (c.d.cop) c.siren = false; } } }
  }

  /* ---------- mayhem and kills ---------- */
  function onKill(p, how, info) {
    GS.kills++;
    if (!K.bot) {   // the account's all-time kills, and the personal best for one match in this mode
      S.kills++;
      if (GS.kills > GS.kBest && !GS.kRec) { GS.kRec = true; if (GS.kBest > 0) { banner('NEW PERSONAL BEST!  ' + GS.kills + ' KILLS', '#ffd23f'); K.chime(784, [0, 4, 7, 12]); } }
    }
    const law = KINDS[p.kind].law;
    GS.combo = GS.comboT > 0 ? GS.combo + 1 : 1; GS.comboT = 3.2;
    const base = p.kind === 'swat' ? 45 : p.kind === 'cop' ? 30 : p.kind === 'gang' ? 20 : p.kind === 'brute' ? 60 : p.kind === 'runner' ? 15 : 10;
    const bonus = { head: [15, 'HEADSHOT'], blast: [12, 'DISMEMBERED'], boom: [12, 'BLOWN APART'], flat: [18, 'SPLAT!'], hit: [6, 'ROADKILL'], burn: [10, 'TOASTED'] }[how];
    addMayhem((base + (bonus ? bonus[0] : 0)), p.x, p.y, bonus ? bonus[1] : null);
    // cash for every kill, straight to you: more for tougher targets, style kills and combos
    if (!K.bot) { const pay = { civ: 6, gang: 15, cop: 22, swat: 40, zombie: 7, runner: 11, brute: 55 }[p.kind] || 6;   // kept small: cash should take work
      const v = Math.round(pay * (bonus ? 1.2 : 1) * (1 + Math.min(GS.combo - 1, 9) * .04) * (1 + .25 * (S.up.cash || 0)));
      S.cash += v; GS.cashRun += v; GS.pops.push({ x: p.x + 14, y: p.y + 14, s: '+$' + v, c: '#7ad957', t: 0 }); K.sfx(1320, .05, 'square', .025); if ((GS.killSave = (GS.killSave || 0) + 1) % 5 === 0) persist(); }
    if (GS.combo >= 2) banner(COMBO_NAMES[Math.min(GS.combo, COMBO_NAMES.length - 1)] + '  x' + Math.min(GS.combo, 10), '#ffd23f', true);
    if (law) GS.stats.cops++, S.stats.cops++;
    addHeat(law ? (p.kind === 'swat' ? 20 : 14) : p.kind === 'gang' ? 1 : copNear(p.x, p.y, 700) ? 6 : 3, p.x, p.y);
    const r = GS.ramp; if (r) { const w = info.car ? 'car' : (info.weapon || GS.pl.weapon); if (w === r.rp.w && (!r.rp.heads || how === 'head')) { r.n++; GS.pops.push({ x: p.x, y: p.y - 30, s: r.n + '/' + r.rp.n, c: '#ff4d4d', t: 0 }); } }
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
    if (!GS || !GS.touch || K.bot) return; const now = performance.now(); if (now - buzzT < 70) return; buzzT = now;
    try { const H = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Haptics; if (H) H.impact({ style: ms >= 45 ? 'HEAVY' : ms >= 20 ? 'MEDIUM' : 'LIGHT' }); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }
  function hurtPlayer(dmg, how, a) {
    const pl = GS.pl; if (pl.dead || K.bot && dmg < 900) return;
    if (pl.car && dmg < 900) { damageCar(pl.car, dmg * .5, null); return; }
    if (pl.armor > 0) { const ab = Math.min(pl.armor, dmg * .7); pl.armor -= ab; dmg -= ab; }
    pl.hp -= dmg; pl.flash = .15; GS.hurtT = .4; buzz(dmg > 30 ? 30 : 15);
    if (a !== undefined) { bleed(pl.x, pl.y, 4, a, 200, .6); }
    if (pl.hp <= 0) playerDies(how === 'boom' || dmg >= 900 ? 'boom' : how === 'hit' ? 'hit' : how === 'burn' ? 'burn' : R() < .3 ? 'head' : 'shot', a || R() * TAU);
  }
  function playerDies(how, a) {
    const pl = GS.pl; if (pl.dead) return; pl.dead = true; pl.hp = 0; buzzT = 0; buzz(80);
    if (pl.car) { pl.car.ai = 'none'; pl.car = null; }
    goreDeath(pl, how, a, 300); GS.wasted = .001; GS.slow = .35;
    K.sfx(300, 1.2, 'sawtooth', .08, -250); K.noise(.4, .12, 200);
  }
  const carReach = c => c.d.len / 2 + 70 + Math.min(60, Math.abs(c.v || 0) * .15);   // generous, and more for moving cars
  function enterExit() {
    const pl = GS.pl; if (pl.dead) return;
    if (pl.car) {
      const c = pl.car, [fx, fy] = carFwd(c);
      for (const s of [-1, 1]) { const e = { x: c.x + fy * s * (c.d.wid / 2 + 16) - fx * 4, y: c.y - fx * s * (c.d.wid / 2 + 16) - fy * 4 }; collideCircle(e, 9); if (hyp(e.x - c.x, e.y - c.y) > c.d.wid / 2 + 6) { pl.x = e.x; pl.y = e.y; break; } }
      c.ai = 'none'; c.driver = null; pl.car = null; K.sfx(300, .08, 'square', .04); return;
    }
    let best = null, bd = 1e9; for (const c of GS.cars) { if (c.dead) continue; const d = hyp(c.x - pl.x, c.y - pl.y); if (d < carReach(c) && d < bd) { bd = d; best = c; } }
    if (!best) { toastMsg('No car close enough'); return; }
    const c = best;
    if (c.driver || c.crew) {
      // drag the driver out
      const [fx, fy] = carFwd(c), kind = c.d.cop ? (c.type === 'swat' ? 'swat' : 'cop') : R() < .15 ? 'gang' : 'civ';
      const n = Math.max(1, c.crew || 1);
      for (let k = 0; k < n; k++) { const p = makePerson(kind, c.x + fy * (c.d.wid / 2 + 18) + fx * (k * 14 - 10), c.y - fx * (c.d.wid / 2 + 18) + fy * (k * 14 - 10)); if (k === 0 && c.driver) p.look = c.driver; collideCircle(p, 9); if (KINDS[kind].fight) { p.state = 'fight'; p.hostile = true; } else { p.state = 'flee'; p.fleeT = 6; p.fx = c.x; p.fy = c.y; scream(p); } GS.peds.push(p); }
      if (c.d.cop) addHeat(10, c.x, c.y); else if (copNear(c.x, c.y, 600)) addHeat(2, c.x, c.y);
      c.crew = 0; K.noise(.1, .06, 900);
    }
    c.ai = 'player'; c.driver = pl.look; c.siren = false; c.seg = null; pl.car = c; if (c.slot) { c.slot.car = null; c.slot.used = GS.t; c.slot = null; }
    K.sfx(500, .06, 'square', .04); K.sfx(700, .06, 'square', .04, 0, .06);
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
      pl.moving = m > .1; const sp = KINDS.player.sp * (1 + .12 * (S.up.feet || 0));
      pl.x += (mx * sp + pl.kx) * dt; pl.y += (my * sp + pl.ky) * dt; pl.kx *= Math.pow(.02, dt); pl.ky *= Math.pow(.02, dt);
      if (pl.moving) pl.ph += sp * dt * .09;
      collideCircle(pl, 9);
      for (const c of GS.cars) for (const cc of carCircles(c)) { const dx = pl.x - cc[0], dy = pl.y - cc[1], d = hyp(dx, dy), mm = cc[2] + 9; if (d < mm && d > .01) { pl.x = cc[0] + dx / d * mm; pl.y = cc[1] + dy / d * mm; } }
      pl.a = pl.aim;
      if (pl.burn > 0) { pl.burn -= dt; hurtPlayer(10 * dt, 'burn'); if (R() < dt * 6) GS.fire.push({ x: pl.x, y: pl.y, t: 0, T: .4, r: 9 }); }
    }
    playerFire(dt, inp.fire);
  }
  const haveGuns = () => WEAPONS.filter(w => GS.pl.ammo[w.id] !== undefined || (GS.ramp && GS.ramp.rp.w === w.id));
  function switchWeapon(dir, id) {
    const pl = GS.pl, have = haveGuns();
    if (typeof id === 'number') { const w = have[id]; if (w && w.id !== pl.weapon) { pl.weapon = w.id; pl.fireCd = Math.max(pl.fireCd, .15); K.sfx(700, .04, 'square', .03); } return; }
    if (id) { if (have.some(w => w.id === id)) pl.weapon = id; return; }
    let i = have.findIndex(w => w.id === pl.weapon); i = (i + dir + have.length) % have.length; pl.weapon = have[i].id; pl.fireCd = Math.max(pl.fireCd, .15); K.sfx(700, .04, 'square', .03);
  }

  /* ---------- pickups, rampages, shops ---------- */
  function stepPickups(dt) {
    const pl = GS.pl; if (pl.dead) return; const me = pl.car || pl, rad = pl.car ? pl.car.d.len / 2 + 10 : 26;
    for (let i = GS.pickups.length - 1; i >= 0; i--) {
      const p = GS.pickups[i]; p.t += dt; if (!p.world && p.t > 30) { GS.pickups.splice(i, 1); continue; }
      if (p.t < .3 || hyp(p.x - me.x, p.y - me.y) > rad) continue;
      if (p.k === 'cash') { const v = Math.round(p.v * (1 + .25 * (S.up.cash || 0))); S.cash += v; GS.cashRun += v; GS.pops.push({ x: p.x, y: p.y - 10, s: '+$' + v, c: '#7ad957', t: 0 }); K.sfx(1320, .06, 'square', .04); K.sfx(1760, .07, 'square', .04, 0, .05); }
      else if (p.k === 'health') { if (pl.hp >= pl.max) continue; pl.hp = Math.min(pl.max, pl.hp + 45); GS.pops.push({ x: p.x, y: p.y - 10, s: '+HEALTH', c: '#ff6a6a', t: 0 }); K.chime(660, [0, 7]); }
      else if (p.k === 'armor') { if (pl.armor >= 100) continue; pl.armor = Math.min(100, pl.armor + 50); GS.pops.push({ x: p.x, y: p.y - 10, s: '+ARMOR', c: '#6ac8ff', t: 0 }); K.chime(587, [0, 7]); }
      else if (p.k === 'ammo') {
        // ammo boxes lend you a gun you do not own yet, for this run
        const lend = WEAPONS.filter(q => !S.owned.includes(q.id) && q.price <= 18000);
        if (!lend.length) { const v = 35; S.cash += v; GS.cashRun += v; GS.pops.push({ x: p.x, y: p.y - 10, s: '+$' + v, c: '#7ad957', t: 0 }); K.chime(784, [0, 4, 7]); GS.pickups.splice(i, 1); continue; }
        const w = pick(lend), had = pl.ammo[w.id] !== undefined;
        pl.ammo[w.id] = (had ? pl.ammo[w.id] : 0) + Math.ceil(w.ammoBuy * (had ? .5 : .6));
        GS.pops.push({ x: p.x, y: p.y - 10, s: (had ? '+AMMO ' : 'FOUND ') + w.name.toUpperCase(), c: '#ffd23f', t: 0, big: !had }); K.chime(784, [0, 4, 7]);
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
    if (rp.w !== 'car') { GS.pl.weapon = rp.w; if (GS.pl.ammo[rp.w] === undefined) { GS.pl.temp[rp.w] = true; GS.pl.ammo[rp.w] = 0; } }
    banner('RAMPAGE! ' + rp.text.toUpperCase() + ' IN ' + rp.t + 's', '#ff4d4d'); K.chime(330, [0, 3, 7, 10]); K.flash('#ff2020', .3);
  }
  function endRampage(win) {
    const r = GS.ramp; GS.ramp = null;
    for (const id in GS.pl.temp) { delete GS.pl.ammo[id]; if (GS.pl.weapon === id) GS.pl.weapon = 'pistol'; } GS.pl.temp = {};
    if (win) { const first = !S.rampages[r.rp.id], cash = first ? Math.round(r.rp.cash * .4) : Math.round(r.rp.cash * .08); S.rampages[r.rp.id] = (S.rampages[r.rp.id] || 0) + 1; S.cash += cash; GS.cashRun += cash; GS.mayhem += 500; banner('RAMPAGE COMPLETE! +$' + fmt(cash), '#7ad957'); K.chime(523, [0, 4, 7, 12, 16]); persist(); }
    else banner('RAMPAGE FAILED', '#ff4d4d');
  }
  function respray() {
    const pl = GS.pl;
    if (!pl.car) { toastMsg('Drive a car in to get a respray'); return; }
    if (GS.stars === 0 && pl.car.hp >= pl.car.max) { toastMsg('Respray: lose your stars and fix your car'); return; }
    const cost = GS.stars ? sprayCost(GS.stars) : 150;
    if (S.cash < cost) { toastMsg('A respray costs ' + money(cost)); return; }
    S.cash -= cost; GS.heat = 0; GS.stars = 0; GS.crimeT = 99; const c = pl.car; c.hp = c.max; c.fireT = 0; c.dmgMarks = []; c.bloodFront = 0; c.col = pick(c.d.cols.length > 1 ? c.d.cols.filter(k => k !== c.col) : c.d.cols);
    for (const q of GS.cars) if (q.ai === 'police') { q.siren = false; } persist();
    banner('FRESH PAINT. NO STARS. -' + money(cost), '#4dd2ff'); K.chime(880, [0, 4, 7, 12]);
  }
  // bombs fall on the enemies nearest to you (never right on top of you), once the shop closes
  function airstrike() {
    const me = GS.pl.car || GS.pl, tg = [];
    pedsNear(me.x, me.y, 750, p => { const d = hyp(p.x - me.x, p.y - me.y); if (d > 150) tg.push([d, p.x, p.y]); });
    for (const c of GS.cars) if (c !== GS.pl.car && !c.dead && (c.ai === 'police' || GS.mode === 'zombie')) { const d = hyp(c.x - me.x, c.y - me.y); if (d > 170 && d < 750) tg.push([d, c.x, c.y]); }
    tg.sort((a, b) => a[0] - b[0]);
    const spots = tg.slice(0, 12).map(q => [q[1], q[2]]);
    while (spots.length < 6) { const a = R() * TAU, d = rr(260, 520); spots.push([me.x + Math.cos(a) * d, me.y + Math.sin(a) * d]); }
    banner('AIRSTRIKE INCOMING!', '#ffd23f');
    spots.forEach(([x, y], i) => GS.pending.push({ t: .5 + i * .16, f: () => explode(x + rr(-20, 20), y + rr(-20, 20), 120, 360, GS.pl, true) }));
    K.sfx(1400, 1, 'sine', .03, -900);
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
    const c = dropCar(S.ride); if (!c) { toastMsg('No road close enough for your ride'); return; }
    GS.rideCd = 60; GS.pops.push({ x: c.x, y: c.y - 20, s: 'YOUR ' + c.d.name.toUpperCase(), c: '#ffd23f', t: 0, big: true }); K.chime(659, [0, 4, 7]);
  }
  // items you bought in the shop and carry into runs: H medkit, G airstrike, J bribe
  function useItem(id) {
    const pl = GS.pl, n = S.items[id] || 0, it = ITEMS.find(q => q.id === id); if (pl.dead || !it) return;
    if (!n) { toastMsg('No ' + it.name.toLowerCase() + 's left: buy more in the shop'); return; }
    if (id === 'med') { if (pl.hp >= pl.max && pl.armor >= 100) { toastMsg('You are already at full health'); return; } pl.hp = pl.max; pl.armor = Math.min(100, pl.armor + 50); GS.pops.push({ x: pl.x, y: pl.y - 30, s: '+HEALTH', c: '#ff6a6a', t: 0, big: true }); K.chime(660, [0, 7, 12]); }
    else if (id === 'strike') airstrike();
    else if (id === 'bribe') { if (GS.mode === 'zombie') { toastMsg('Zombies do not take bribes'); return; } if (!GS.stars) { toastMsg('The cops are not after you'); return; } GS.heat = 0; GS.stars = 0; GS.crimeT = 99; for (const q of GS.cars) if (q.ai === 'police') q.siren = false; banner('THE COPS LOOK THE OTHER WAY', '#4dd2ff'); K.chime(880, [0, 4, 7, 12]); }
    S.items[id] = n - 1; persist();
  }
  // the red MEDIC stations in the city: full health and armor for a fee
  function medic() {
    const pl = GS.pl, cost = 300; if (pl.car) { toastMsg('Get out of the car for the medic'); return; }
    if (pl.hp >= pl.max && pl.armor >= 100) { toastMsg('Medic: full health and armor for ' + money(cost)); return; }
    if (S.cash < cost) { toastMsg('The medic costs ' + money(cost)); return; }
    S.cash -= cost; pl.hp = pl.max; pl.armor = 100; persist(); banner('PATCHED UP! -' + money(cost), '#ff6a6a'); K.chime(660, [0, 4, 7, 12]);
  }

  /* ---------- the camera ---------- */
  function stepCamera(dt) {
    const pl = GS.pl, c = pl.car, tx = (c ? c.x + c.vx * .45 : pl.x + Math.cos(pl.aim) * 60), ty = (c ? c.y + c.vy * .45 : pl.y + Math.sin(pl.aim) * 40);
    GS.cam.x = lp(GS.cam.x, tx, Math.min(1, dt * 4)); GS.cam.y = lp(GS.cam.y, ty, Math.min(1, dt * 4));
    const zt = c ? 1 - Math.min(.32, Math.abs(c.v) / 1700) : 1; GS.cam.z = lp(GS.cam.z, zt * GS.zoomBase, Math.min(1, dt * 2));
  }

  /* ---------- one step of the whole city ---------- */
  function stepWorld(dt, inp) {
    GS.t += dt; GS.screams = Math.max(0, GS.screams - dt * 3); GS.rideCd = Math.max(0, (GS.rideCd || 0) - dt);
    GS.comboT = Math.max(0, GS.comboT - dt); if (GS.comboT === 0) GS.combo = 0;
    stepPlayer(dt, inp);
    bucketPeople();
    for (const p of GS.peds) if (!p.dead) stepPerson(p, dt);
    stepCars(dt); stepHeli(dt); stepProjectiles(dt); stepGore(dt);
    stepPickups(dt); stepHeat(dt); population(dt); stepCamera(dt);
    for (let i = GS.pops.length - 1; i >= 0; i--) { const p = GS.pops[i]; p.t += dt; p.y -= 30 * dt; if (p.t > 1.2) GS.pops.splice(i, 1); }
    if (GS.banner) { GS.banner.t += dt; if (GS.banner.t > 2.6) GS.banner = null; }
    GS.msgT = Math.max(0, GS.msgT - dt);
    if ((GS.saveT += dt) > 10) { GS.saveT = 0; persist(); }
  }
