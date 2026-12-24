  /* ================= DEAD HIGHWAY: the road out there (expansion phase 1) =================
     Supply stations, highway events, forks in the road and the temporary bonuses they hand out.
     - Supply stations are real buildings beside the road (12 kinds, plus a few only events bring). When one comes into
       view a small card asks: COLLECT or keep driving. Collecting pulls the fortress over beside it and stops it while the
       supplies are loaded (the dead keep coming), then it rolls on. You never leave the fortress.
     - Highway events: something happens on the road now and then (26 kinds, each with its own rarity and cool-down;
       never more than one at a time, and never one notice on top of another).
     - Forks: every so often the road splits under a big overhead sign with two destinations. Pick one on the card (it
       shows the difficulty, what the route pays and how long it is) or just steer into a side; the divider holds you
       there, and a little later the land changes to the route you took. Finishing a route pays a completion reward.
     - Temporary bonuses run on driving time (not while paused or in menus) and show as small icons under the health bar.
     What phase 1 hands out is only what exists: gears, repairs, bonuses and cosmetics. Crafting materials, survivors
     and golden zombies come with their own phases (no buttons or rewards for them before then). */

  // rarities: the colour of their signs and the size of what they give
  const DH_RAR = {
    common: { n: 'Common', c: '#9aa3ad', g: [.6, 1], bon: .25, cos: 0, w: 10 },
    uncommon: { n: 'Uncommon', c: '#5ab84a', g: [1, 1.6], bon: .4, cos: .02, w: 5 },
    rare: { n: 'Rare', c: '#3a8ae8', g: [1.8, 3], bon: .6, cos: .08, w: 2 },
    epic: { n: 'Epic', c: '#a85ae8', g: [3, 5], bon: .8, cos: .25, w: .8 },
    legendary: { n: 'Legendary', c: '#ffb020', g: [6, 10], bon: 1, cos: .6, w: .25 },
  };
  // the supply stations. w: how often (higher = more often); rep: repairs this share of the hull; bon: the bonuses it can
  // give; ev: only an event brings it (never rolled as a plain station)
  const DH_SUP = [
    { id: 'gas', n: 'Abandoned Gas Station', rar: 'common', w: 16, rep: .1, bon: ['speed', 'gear'] },
    { id: 'mart', n: 'Destroyed Supermarket', rar: 'common', w: 12, rep: .05, bon: ['supply', 'gear'] },
    { id: 'rest', n: 'Highway Rest Stop', rar: 'common', w: 13, rep: .25, bon: ['fix', 'speed'] },
    { id: 'shop', n: 'Abandoned Repair Shop', rar: 'uncommon', w: 9, rep: .45, bon: ['armor', 'fix'] },
    { id: 'ware', n: 'Industrial Warehouse', rar: 'uncommon', w: 9, rep: .1, bon: ['fire', 'gear'] },
    { id: 'farm', n: 'Abandoned Farm', rar: 'uncommon', w: 8, rep: .2, bon: ['fix', 'supply'] },
    { id: 'scrap', n: 'Scrapyard', rar: 'uncommon', w: 9, rep: .3, bon: ['armor', 'gear'] },
    { id: 'cons', n: 'Construction Yard', rar: 'uncommon', w: 8, rep: .2, bon: ['armor', 'fire'] },
    { id: 'rails', n: 'Abandoned Railway Station', rar: 'rare', w: 4, rep: .2, bon: ['speed', 'supply'] },
    { id: 'hosp', n: 'Deserted Hospital', rar: 'rare', w: 3.5, rep: 1, bon: ['fix', 'armor'] },
    { id: 'lab', n: 'Deserted Research Facility', rar: 'epic', w: 1.6, rep: .2, bon: ['fire', 'gear', 'supply'] },
    { id: 'vault', n: 'Underground Storage Facility', rar: 'epic', w: 1.2, rep: .3, bon: ['armor', 'gear', 'supply'] },
    // brought by events
    { id: 'convoy', n: 'Abandoned Supply Convoy', rar: 'rare', ev: 1, rep: .3, bon: ['gear', 'supply'] },
    { id: 'box', n: 'Hidden Storage Container', rar: 'uncommon', ev: 1, rep: 0, bon: ['gear', 'fire'] },
    { id: 'workshop', n: 'Abandoned Workshop', rar: 'uncommon', ev: 1, rep: .35, bon: ['armor', 'fire'], look: 'shop' },
    { id: 'garage', n: 'Roadside Repair Station', rar: 'uncommon', ev: 1, rep: .7, bon: ['fix', 'armor'] },
    { id: 'market', n: 'Abandoned Roadside Market', rar: 'common', ev: 1, rep: .1, bon: ['supply', 'speed'] },
    { id: 'cave', n: 'Collapsed Tunnel Entrance', rar: 'rare', ev: 1, rep: .15, bon: ['armor', 'gear'] },
    { id: 'carlot', n: 'Roadside Vehicle Collection', rar: 'uncommon', ev: 1, rep: .4, bon: ['speed', 'armor'] },
    { id: 'stash', n: 'Hidden Paint Stash', rar: 'epic', ev: 1, rep: 0, bon: [], cos: 1 },
    { id: 'town', n: 'Mysterious Abandoned Settlement', rar: 'rare', ev: 1, rep: .3, bon: ['supply', 'fix', 'gear'] },
    { id: 'outpost', n: 'Forgotten Research Outpost', rar: 'epic', ev: 1, rep: .2, bon: ['fire', 'supply'], look: 'lab' },
    { id: 'legend', n: 'Legendary Supply Station', rar: 'legendary', ev: 1, rep: 1, bon: ['gear', 'fire', 'armor', 'supply'] },
  ];
  const DH_SBY = {}; for (const s of DH_SUP) DH_SBY[s.id] = s;
  const DH_SUP_MAIN = DH_SUP.filter(s => !s.ev);
  // the temporary bonuses (seconds of driving)
  const DH_BON = {
    gear: { n: 'Gear Rush', d: '+50% gears from zombies', t: 90, ic: 'gear', c: '#ffc531' },
    fix: { n: 'Field Repairs', d: 'The hull mends itself', t: 60, ic: 'wrench', c: '#5ad06a' },
    armor: { n: 'Scrap Plating', d: '30% less damage taken', t: 75, ic: 'shield', c: '#5ab4e8' },
    supply: { n: "Scavenger's Luck", d: '+50% from supply stations', t: 120, ic: 'cart', c: '#e88a3a' },
    fire: { n: 'Overdrive', d: 'Equipment fires 25% faster', t: 60, ic: 'bolt', c: '#ff5a4a' },
    speed: { n: 'Tailwind', d: '15% faster (more miles)', t: 60, ic: 'flag', c: '#c0a0ff' },
  };
  // the routes a fork can offer. len: zones of road (about half a mile each); diff: zombie toughness; the rest: what it pays
  const DH_ROUTE = [
    { id: 'ind', n: 'Industrial District', env: 'ind', lvl: 'Normal', diff: 1.1, len: 2, gear: 1.25, sup: { ware: 3, scrap: 3, cons: 2 }, d: '+25% gears from zombies · more warehouses and scrapyards' },
    { id: 'city', n: 'Abandoned City', env: 'metro', lvl: 'Normal', diff: 1.15, len: 2, supRate: 2, sup: { mart: 3, hosp: 2 }, d: 'Supply stations twice as often' },
    { id: 'desert', n: 'Desert Highway', env: 'desert', lvl: 'Easy', diff: .9, len: 2, gear: 1.4, d: '+40% gears from zombies' },
    { id: 'frozen', n: 'Frozen Interstate', env: 'frozen', lvl: 'Normal', diff: 1.1, len: 2, cos: 3, wx: 'snow', d: 'Stations three times as likely to hold a cosmetic' },
    { id: 'forest', n: 'Forest Road', env: 'forest', lvl: 'Easy', diff: .85, len: 3, evRate: 1.8, sup: { farm: 3, rest: 2 }, d: 'More roadside discoveries' },
    { id: 'tunnel', n: 'Underground Tunnel', env: 'tunnel', lvl: 'Hard', diff: 1.35, len: 1, rare: 3, sup: { vault: 5 }, d: 'Rare and epic stations far more likely' },
    { id: 'mount', n: 'Mountain Pass', env: 'mount', lvl: 'Hard', diff: 1.45, len: 2, done: 3, d: 'Triple completion reward' },
    { id: 'rail', n: 'Old Railway Road', env: 'rail', lvl: 'Normal', diff: 1.05, len: 2, sup: { rails: 6 }, evRate: 1.3, convoy: 1, d: 'Railway stations and supply convoys' },
  ];
  const DH_RTBY = {}; for (const q of DH_ROUTE) DH_RTBY[q.id] = q;
  // the highway events. rar: how rare; cd: road before it can come again; k: what it does (see dhEvDo)
  const DH_EVT = [
    { id: 'convoy', n: 'Abandoned supply convoy', rar: 'rare', cd: 2600, k: 'sup', sup: 'convoy' },
    { id: 'billboard', n: 'Damaged roadside billboard', rar: 'common', cd: 1400, k: 'billboard' },
    { id: 'container', n: 'Hidden storage container', rar: 'uncommon', cd: 1500, k: 'sup', sup: 'box' },
    { id: 'workshop', n: 'Abandoned workshop', rar: 'uncommon', cd: 1800, k: 'sup', sup: 'workshop' },
    { id: 'radio', n: 'Mysterious radio signal', rar: 'uncommon', cd: 2400, k: 'radio' },
    { id: 'detour', n: 'Broken bridge detour', rar: 'common', cd: 1600, k: 'detour' },
    { id: 'snow', n: 'Unexpected snowfall', rar: 'uncommon', cd: 3000, k: 'wx', wx: 'snow', t: 60 },
    { id: 'fog', n: 'Heavy fog approaching', rar: 'uncommon', cd: 3000, k: 'fog', t: 50 },
    { id: 'dust', n: 'Desert dust storm', rar: 'uncommon', cd: 3000, k: 'wx', wx: 'dust', t: 45, tint: '#e0904a', tk: .35 },
    { id: 'repair', n: 'Roadside repair station', rar: 'uncommon', cd: 1800, k: 'sup', sup: 'garage' },
    { id: 'railx', n: 'Forgotten railway crossing', rar: 'common', cd: 1500, k: 'pass', look: 'railx' },
    { id: 'market', n: 'Abandoned roadside market', rar: 'common', cd: 1500, k: 'sup', sup: 'market' },
    { id: 'tunnel', n: 'Collapsed tunnel entrance', rar: 'rare', cd: 2400, k: 'sup', sup: 'cave' },
    { id: 'scenic', n: 'Hidden scenic route', rar: 'rare', cd: 3000, k: 'scenic', t: 60 },
    { id: 'checkpoint', n: 'Old industrial checkpoint', rar: 'common', cd: 1600, k: 'pass', look: 'check' },
    { id: 'comms', n: 'Abandoned communications station', rar: 'uncommon', cd: 2200, k: 'comms' },
    { id: 'outpost', n: 'Forgotten research outpost', rar: 'epic', cd: 4000, k: 'sup', sup: 'outpost' },
    { id: 'carlot', n: 'Roadside vehicle collection', rar: 'uncommon', cd: 1800, k: 'sup', sup: 'carlot' },
    { id: 'stash', n: 'Hidden cosmetic discovery', rar: 'epic', cd: 5000, k: 'sup', sup: 'stash' },
    { id: 'sunset', n: 'Unexpected sunset', rar: 'rare', cd: 4000, k: 'tint', t: 70, tint: '#ff7a3a', tk: .45 },
    { id: 'town', n: 'Mysterious abandoned settlement', rar: 'rare', cd: 2600, k: 'sup', sup: 'town' },
    { id: 'legend', n: 'Legendary supply station', rar: 'legendary', cd: 9000, k: 'sup', sup: 'legend' },
    { id: 'horde', n: 'Zombie pile-up ahead', rar: 'uncommon', cd: 1800, k: 'horde' },
    { id: 'crate', n: 'Supply crate on the road', rar: 'common', cd: 1100, k: 'crate' },
    { id: 'tanker', n: 'Spilled fuel tanker', rar: 'uncommon', cd: 1800, k: 'slick' },
    { id: 'wrecks', n: 'Pile-up across the lanes', rar: 'common', cd: 1300, k: 'wrecks' },
  ];
  const DH_EVBY = {}; for (const e of DH_EVT) DH_EVBY[e.id] = e;

  /* ---------- the save: stations found, routes, statistics ---------- */
  function dhSupFix(v) {
    const o = { seen: {}, rt: {} };
    if (dhO(v) && dhO(v.seen)) for (const k in v.seen) if (DH_SBY[k]) o.seen[k] = Math.floor(dhN(v.seen[k], 0, 1e9, 0));
    if (dhO(v) && dhO(v.rt)) for (const k in v.rt) if (DH_RTBY[k]) o.rt[k] = Math.floor(dhN(v.rt[k], 0, 1e9, 0));
    return o;
  }
  // achievements for this part of the road
  {
    const A = (stat, key, steps, names, gear, txt) => steps.forEach((n, i) => { const a = { id: key + '_' + (i + 1), stat, n: names[i], need: n, g: gear[i], d: txt(n) }; DH_ACH.push(a); DH_ABY[a.id] = a; });
    A('sups', 'sup', [1, 10, 50, 150, 400], ['First Supply Station', 'Roadside Explorer', 'Scavenger', 'Supply Runner', 'Wasteland Quartermaster'], [20, 80, 250, 600, 1500], n => n === 1 ? 'Collect from a supply station' : `Collect from ${fmt(n)} supply stations`);
    A('supKinds', 'supk', [6, 12, 23], ['Sightseer of Ruins', 'Every Stop on the Map', 'Nothing Left Unturned'], [150, 600, 2000], n => `Collect from ${n} different kinds of supply station`);
    A('routes', 'route', [1, 10, 40], ['Fork in the Road', 'Navigator', 'Master Navigator'], [30, 200, 800], n => n === 1 ? 'Finish a route you chose at a fork' : `Finish ${n} routes you chose at forks`);
    A('routeKinds', 'routek', [8], ['Every Road Taken'], [1000], () => 'Finish every kind of route');
    A('evts', 'evt', [10, 100], ['Eventful Journey', 'Nothing Surprises Me'], [60, 400], n => `See ${n} highway events`);
  }
  function dhStatOf2(k) {
    const d = dhS(); if (!d) return 0;
    if (k === 'sups') return d.st.sups; if (k === 'routes') return d.st.routes; if (k === 'evts') return d.st.evts;
    if (k === 'supKinds') return Object.keys(d.sup.seen).length; if (k === 'routeKinds') return Object.keys(d.sup.rt).length;
    return dhStatOf3(k);
  }

  /* ---------- the bonuses (they outlast a level: driving time only) ---------- */
  DH.bon = DH.bon || {};
  function dhBonAdd(id, t) { const b = DH_BON[id]; if (!b) return; DH.bon[id] = Math.max(DH.bon[id] || 0, 0) + (t || b.t); dhRoamSfx('bonus'); }
  const dhBonOn = id => (DH.bon[id] || 0) > 0;
  // a multiplier the rest of the game reads: gears from kills, damage taken, fire rate, speed, hull mending, hp of the dead
  function dhRoamK(k) {
    const r = DH.run, rt = r && r.ro && r.ro.route && r.ro.route.on ? r.ro.route.def : null;
    switch (k) {
      case 'gear': return (dhBonOn('gear') ? 1.5 : 1) * (rt && rt.gear || 1) * dhCraftK('gear') * dhConvK('gear');
      case 'hurt': return dhBonOn('armor') ? .7 : 1;
      case 'fire': return (dhBonOn('fire') ? 1.25 : 1) * dhCraftK('fire') * dhConvK('fire') * dhCrewK('fire');
      case 'speed': return dhBonOn('speed') ? 1.15 : 1;
      case 'fix': return dhBonOn('fix') ? .025 : 0;
      case 'zhp': case 'zdmg': return rt ? rt.diff : 1;
      case 'sup': return (dhBonOn('supply') ? 1.5 : 1) * dhCraftK('sup') * dhConvK('sup') * dhCrewK('sup');
    }
    return 1;
  }

  /* ---------- the run's road: when the next thing comes, what is out there ---------- */
  function dhRoamInit(r) {
    r.ro = { next: r.dist + rr(260, 380), items: [], cd: {}, note: 0, pull: null, route: null, fork: null, nextRare: 0, hint: 0, slip: 0, wxOv: null, fogOv: null, tint: null, res: null };
  }
  const dhRoamMid = () => { const F = DHW.fort; return F ? (F.minZ + F.maxZ) / 2 : 0; };
  // the world z (fortress frame) of a spot on the road
  const dhSpotZ = (at, dist) => -at + dist;
  function dhRoamStep(dt) {
    const r = DH.run; if (!r) return; if (!r.ro) dhRoamInit(r); const ro = r.ro, d = dhS(), F = DHW.fort; if (!F) return;
    // bonuses tick on driving time
    for (const k in DH.bon) { DH.bon[k] -= dt; if (DH.bon[k] <= 0) delete DH.bon[k]; }
    dhCraftStep(r);   // a repair kit when the hull runs low (97h)
    if (dhBonOn('fix') && r.ph !== 'dead' && r.ph !== 'done') r.F.hp = Math.min(r.F.max, r.F.hp + r.F.max * dhRoamK('fix') * dt);
    ro.note = Math.max(0, ro.note - dt); ro.slip = Math.max(0, ro.slip - dt);
    for (const o of ['wxOv', 'fogOv', 'tint']) if (ro[o]) { ro[o].t -= dt; if (ro[o].t <= 0) ro[o] = null; }
    // the route you are on: does it start or end here?
    const R = ro.route; if (R) { if (!R.on && r.dist >= R.at) { R.on = true; dhuRoamBanner(R.def.n, R.def.lvl + ' route · ' + R.def.d, 'env'); }
      if (R.on && (r.dist >= R.end || r.ph === 'done')) dhRouteDone(r); }
    // what comes next on the road
    const live = r.ph === 'wave' || r.ph === 'break' || r.ph === 'intro';
    if (live && r.dist + 330 >= ro.next) {
      const at = ro.next, Z = DHW.zone, bad = (Z && Math.abs(at - Z.Db) < 60) || (ro.fork && at > ro.fork.Df - 260 && at < ro.fork.Df + 90);
      if (!bad) dhEncounter(r, at); ro.next = at + rr(420, 640) / ((R && R.on && R.def.supRate) ? 1.4 : 1);
    }
    // the things out there: offers, pick-ups, hazards
    const mid = dhRoamMid();
    for (let i = ro.items.length - 1; i >= 0; i--) {
      const it = ro.items[i], z = dhSpotZ(it.at, r.dist);
      if (it.k === 'sup') dhSupStep(r, it, z, mid, dt);
      else if (it.k === 'pass' && !it.done && z > F.minZ) { it.done = 1; dhPassReward(r, it); }
      else if (it.k === 'crate' && !it.done && z > F.minZ - 1 && z < F.maxZ + 1 && Math.abs(it.x - r.F.x) < F.half + 1.6) { it.done = 1; dhCrateGet(r, it); }
      else if (it.k === 'slick' && z > F.minZ - it.l / 2 && z < F.maxZ + it.l / 2 && Math.abs(it.x - r.F.x) < F.half + it.w / 2) { if (ro.slip <= 0) { dhuRoamToast('Fuel slick! Steering is sluggish', 'warn'); dhRoamSfx('slick'); } ro.slip = 1.6; }
      if (z > F.maxZ + 140) ro.items.splice(i, 1);
    }
    dhForkRun(r, dt);
  }
  // a station or an event at spot `at`
  function dhEncounter(r, at) {
    const ro = r.ro, R = ro.route && ro.route.on ? ro.route.def : null, evRate = R && R.evRate || 1;
    if (Math.random() < .42 * evRate / (.42 * evRate + .58)) {
      const pool = DH_EVT.filter(e => !(ro.cd[e.id] > r.dist)); let tot = 0; for (const e of pool) tot += DH_RAR[e.rar].w * (e.id === 'convoy' && R && R.convoy ? 4 : 1);
      let x = Math.random() * tot; for (const e of pool) { x -= DH_RAR[e.rar].w * (e.id === 'convoy' && R && R.convoy ? 4 : 1); if (x <= 0) { ro.cd[e.id] = r.dist + e.cd; dhEvent(r, e, at); return; } }
    }
    dhSupPlace(r, dhSupPick(r), at);
  }
  function dhSupPick(r) {
    const ro = r.ro, R = ro.route && ro.route.on ? ro.route.def : null, rare = (R && R.rare || 1) * (ro.nextRare ? 4 : 1) * dhCrewK('rare');
    let tot = 0; const w = s => s.w * (R && R.sup && R.sup[s.id] || 1) * dhRegSupW(s.id) * (s.rar === 'common' ? 1 : s.rar === 'uncommon' ? Math.sqrt(rare) : rare);
    for (const s of DH_SUP_MAIN) tot += w(s); let x = Math.random() * tot;
    for (const s of DH_SUP_MAIN) { x -= w(s); if (x <= 0) { if (ro.nextRare && s.rar !== 'common') ro.nextRare = 0; return s; } }
    return DH_SUP_MAIN[0];
  }
  function dhSupPlace(r, s, at) {
    const side = Math.random() < .5 ? -1 : 1;
    r.ro.items.push({ k: 'sup', s, at, side, st: 'ahead', len: dhSupLen(s) });
    // a navigator on duty calls out the good ones early (97j)
    if (s.rar !== 'common' && dhCrewV().nav > 0 && !s.cos) { const m = Math.max(50, Math.round((at - r.dist) / DH_MILE_U * 1609 / 10) * 10); dhuRoamToast('Navigator: ' + DH_RAR[s.rar].n.toLowerCase() + ' ' + s.n + ' about ' + m + ' m ahead, ' + (side < 0 ? 'left' : 'right'), 'pin'); }
  }
  const DH_SLEN = { gas: 26, mart: 30, rest: 24, shop: 22, ware: 30, farm: 30, scrap: 28, cons: 28, rails: 34, hosp: 26, lab: 26, vault: 24, convoy: 36, box: 14, garage: 20, market: 24, cave: 26, carlot: 26, stash: 12, town: 34, legend: 28 };
  const dhSupLen = s => DH_SLEN[s.look || s.id] || 24;
  // a station on its way past: offer it, pull over for it, load it, or let it go by
  function dhSupStep(r, it, z, mid, dt) {
    const ro = r.ro, F = DHW.fort;
    if (it.st === 'ahead' && z > -205 && z < F.minZ - 4) { it.st = 'offer'; if (!ro.offer) { ro.offer = it; dhRoamSfx('near'); } }
    if (it.st === 'offer' && z >= F.minZ - 4) { it.st = 'gone'; if (ro.offer === it) ro.offer = null; }
    if (it.st === 'pull') {
      if (r.ph === 'dead') { it.st = 'gone'; ro.pull = null; return; }
      if (r.ph === 'done') { it.st = 'done'; ro.pull = null; dhSupGive(r, it); return; }   // the level is over: load it on the way out
      if (r.spd < 1.2 && z - mid > -it.len * .8) { it.st = 'load'; it.lt = 2.6; dhRoamSfx('load'); }
    }
    if (it.st === 'load') {
      it.lt -= dt; const sx = it.side * (DH_RW + 8), sz = z;
      if (Math.random() < dt * 9) { const o = dhFx('gear', sx, rr(1, 4), sz + rr(-6, 6), 0, 0, 0, 3, 1, 1, '#ffffff'); if (o) { o.sx = 8; const tx = r.F.x, tz = mid;
        o.fol = (p, dt2) => { const dx = tx - p.x, dy = F.top + 1 - p.y, dz = tz - p.z, dd = Math.hypot(dx, dy, dz), v = 26; if (dd < 1) { dhSfx('gear', .5); return false; } p.x += dx / dd * v * dt2; p.y += dy / dd * v * dt2 + Math.sin(p.t * 6) * .1; p.z += dz / dd * v * dt2; return true; }; } }
      if (Math.random() < dt * 3) dhPuff(sx * .8, .4, sz + rr(-5, 5), 2, '#9a8f78', .6);
      if (it.lt <= 0) { it.st = 'done'; ro.pull = null; dhSupGive(r, it); }
    }
  }
  // the player tapped COLLECT
  function dhSupCollect() {
    const r = DH.run; if (!r || !r.ro || !r.ro.offer) return; const it = r.ro.offer; if (it.st !== 'offer') return;
    it.st = 'pull'; r.ro.pull = it; r.ro.offer = null;
    const lim = Math.max(1, DH_RW - DHW.fort.half - 1.2); dhSteer(it.side * lim);
  }
  function dhSupSkip() { const r = DH.run; if (!r || !r.ro || !r.ro.offer) return; r.ro.offer.st = 'skip'; r.ro.offer = null; }
  // the speed the fortress wants while it pulls over (1 = cruising)
  function dhRoamSpd(r) {
    let k = dhRoamK('speed'); const ro = r.ro; if (!ro || !ro.pull) return k;
    const it = ro.pull, z = dhSpotZ(it.at, r.dist), left = dhRoamMid() - z;   // road still to go
    if (it.st === 'load') return 0;
    return left <= 0 ? 0 : k * Math.max(.1, Math.min(1, Math.sqrt(left / 55)));
  }
  // what a station gives (rolled when it is loaded, so nothing is shown that is not handed over)
  function dhSupGive(r, it) {
    const s = it.s, R = DH_RAR[s.rar], d = dhS(), rt = r.ro.route && r.ro.route.on ? r.ro.route.def : null, out = [];
    const base = (6 + dhLevelReward(r.L) * .15) * DH_GK, g = Math.max(3, Math.round(base * rr(R.g[0], R.g[1]) * dhRoamK('sup')));
    if (!s.cos) { dhGearAdd(g); r.gears += g; out.push({ ic: 'gear', t: '+' + fmt(g) + ' gears' }); dhGearFly(it.side * (DH_RW + 6), 3, dhRoamMid(), Math.min(g, 99)); }
    if (s.rep > 0 && r.F.hp < r.F.max) { const was = r.F.hp; r.F.hp = Math.min(r.F.max, r.F.hp + r.F.max * s.rep * .5); /* salvage stops patch half what they did */ out.push({ ic: 'wrench', t: s.rep >= 1 ? 'Fully repaired' : 'Repaired ' + Math.round((r.F.hp - was) / r.F.max * 100) + '%' }); }
    if (s.bon.length && Math.random() < R.bon) { const b = s.bon[Math.floor(Math.random() * s.bon.length)]; dhBonAdd(b); out.push({ ic: DH_BON[b].ic, t: DH_BON[b].n + ' · ' + DH_BON[b].t + 's', c: DH_BON[b].c }); }
    const cosK = s.cos ? 1 : R.cos * (rt && rt.cos || 1);
    if (Math.random() < cosK) { const c = dhCosFind(); if (c) out.push({ ic: 'star', t: 'Found: ' + c.n, c: '#ffd04a' }); else if (s.cos) { const g2 = Math.round(base * 4); dhGearAdd(g2); r.gears += g2; out.push({ ic: 'gear', t: '+' + fmt(g2) + ' gears (every look is yours already)' }); } }
    dhMatStation(r, s, out);   // parts (97h)
    dhCrewStation(r, s, out);  // sometimes a survivor (97j)
    d.st.sups++; d.sup.seen[s.id] = (d.sup.seen[s.id] || 0) + 1; dhRegSupGot(r); dhAchCheck(); dhSave();
    dhRoamSfx(s.rar === 'legendary' || s.rar === 'epic' ? 'big' : 'got'); dhBuzz(30);
    dhuRoamResult(s, out);
  }
  // a cosmetic found out on the road: one you could otherwise only buy with gears
  function dhCosFind() {
    const d = dhS(), list = DH_COS.filter(c => !d.cown[c.id] && c.how && c.how.g); if (!list.length) return null;
    const c = list[Math.floor(Math.random() * list.length)]; d.cown[c.id] = 1; return c;
  }

  /* ---------- the events ---------- */
  function dhEvent(r, e, at) {
    const ro = r.ro, d = dhS(), F = DHW.fort, side = Math.random() < .5 ? -1 : 1; d.st.evts++;
    const say = (t, ic) => dhuRoamToast(t, ic || 'flag');
    switch (e.k) {
      case 'sup': dhSupPlace(r, DH_SBY[e.sup], at); break;
      case 'billboard': ro.items.push({ k: 'prop', look: 'bboard', at, side, x: side * (DH_RW + 9) }); ro.next = Math.min(ro.next, at + 200); ro.hint = 1; say('A billboard ahead: "SUPPLIES NEXT EXIT"', 'flag'); break;
      case 'radio': ro.nextRare = 1; say('A radio crackles: someone left good supplies up the road', 'zap'); dhRoamSfx('radio'); break;
      case 'comms': ro.items.push({ k: 'prop', look: 'mast2', at, side, x: side * (DH_RW + 14) }); dhBonAdd('supply'); say('Communications station: the chatter points to stashes · ' + DH_BON.supply.n, 'zap'); break;
      case 'detour': {   // half the road closed: barriers you have to steer around, and a sign
        ro.items.push({ k: 'prop', look: 'detour', at: at - 25, side: -side, x: -side * (DH_RW - 2.5) });
        for (let i = 0; i < 7; i++) { const x = side * (2 + i * ((DH_RW - 4) / 6)); r.obs.push({ k: 'barrier', x, z: dhSpotZ(at, r.dist) - i * .4, ry: Math.PI / 2 + rr(-.15, .15), w: 1.8, l: .7, c: '#e8a040', hit: false }); }
        say('Broken bridge ahead: detour to the ' + (side > 0 ? 'left' : 'right'), 'warn'); break; }
      case 'wx': ro.wxOv = { k: e.wx, t: e.t, T: e.t }; if (e.tint) ro.tint = { c: e.tint, k: e.tk, t: e.t, T: e.t }; if (e.wx === 'dust') ro.fogOv = { k: .55, t: e.t, T: e.t }; say(e.n, e.wx === 'snow' ? 'snow' : 'warn'); dhRoamSfx('wind'); break;
      case 'fog': ro.fogOv = { k: .35, t: e.t, T: e.t }; ro.wxOv = { k: 'fog', t: e.t, T: e.t }; say(e.n, 'warn'); dhRoamSfx('wind'); break;
      case 'tint': ro.tint = { c: e.tint, k: e.tk, t: e.t, T: e.t }; say('An unexpected sunset paints the road', 'star'); break;
      case 'scenic': ro.tint = { c: '#ffc860', k: .3, t: e.t, T: e.t }; dhBonAdd('speed', e.t); say('Hidden scenic route · ' + DH_BON.speed.n, 'flag'); break;
      case 'pass': ro.items.push({ k: 'pass', look: e.look, at, x: 0, side: 0, ev: e }); break;
      case 'horde': if (r.ph !== 'wave') { ro.items.push({ k: 'crate', at, x: rr(-DH_RW + 6, DH_RW - 6) }); break; }
        for (let i = 0; i < 8; i++) dhZMake('walk', rr(-DH_RW + 4, DH_RW - 4), F.minZ - rr(70, 110));
        dhBonAdd('gear', 40); say('A pile-up of the dead ahead! ' + DH_BON.gear.n, 'zombie'); break;
      case 'crate': ro.items.push({ k: 'crate', at, x: rr(-DH_RW + 6, DH_RW - 6) }); say('A supply crate on the road: drive over it', 'cart'); break;
      case 'slick': { const x = side * rr(6, DH_RW - 8); ro.items.push({ k: 'prop', look: 'tanker', at, side, x: side * (DH_RW - 5) }); ro.items.push({ k: 'slick', at: at + 6, x, w: 14, l: 20, side: 0 }); say('Spilled fuel ahead: keep off the slick', 'warn'); break; }
      case 'wrecks': for (let i = 0; i < 3; i++) { const x = rr(-DH_RW + 5, DH_RW - 5); r.obs.push({ k: Math.random() < .5 ? 'carB' : 'car', x, z: dhSpotZ(at, r.dist) - i * 9, ry: rr(-1, 1) + (Math.random() < .5 ? Math.PI : 0), w: 1, l: 2.1, c: '#7a4a2a', hit: false }); }
        say('Wrecks across the lanes: steer clear', 'warn'); break;
    }
  }
  // you drove through a crossing or a checkpoint: loose scrap
  function dhPassReward(r, it) {
    const g = Math.max(2, Math.round((4 + dhLevelReward(r.L) * .05) * DH_GK * rr(.8, 1.3) * dhRoamK('sup'))); dhGearAdd(g); r.gears += g; dhGearFly(r.F.x, 2, DHW.fort.minZ, g);
    dhuRoamToast((it.look === 'railx' ? 'Railway crossing' : 'Old checkpoint') + ': loose scrap +' + g + ' gears', 'gear');
  }
  function dhCrateGet(r, it) {
    const g = Math.max(3, Math.round((6 + dhLevelReward(r.L) * .1) * DH_GK * rr(.8, 1.4) * dhRoamK('sup'))); dhGearAdd(g); r.gears += g; dhGearFly(it.x, 1, DHW.fort.minZ, g);
    const ids = Object.keys(DH_BON), b = ids[Math.floor(Math.random() * ids.length)]; if (Math.random() < .5) dhBonAdd(b);
    for (let i = 0; i < 10; i++) dhFx('spark', it.x, 1, DHW.fort.minZ, rr(-6, 6), rr(3, 8), rr(-6, 6), .6, .2, .05, '#ffd04a', 12);
    const pm = dhMatCrate(r); dhuRoamToast('Supply crate +' + g + ' gears · ' + dhMatTxt(pm, true) + (dhBonOn(b) ? ' · ' + DH_BON[b].n : ''), 'gear'); dhRoamSfx('got');
  }

  /* ---------- forks in the road ---------- */
  // asked by the world when it lines up the next stretch: is the next boundary a fork?
  function dhForkWant(Z) {
    const r = DH.run; if (!r || !r.ro || r.ph === 'done' || r.ph === 'dead' || Z.zi < 1) return false;
    const R = r.ro.route; if (R) return false; if (r.boss || (r.wave && r.wave.boss)) return false;   // no road split during a boss fight
    return Math.random() < .8;
  }
  function dhForkMake(Z, Db) {
    const r = DH.run, cur = Z.A.env.id, pool = DH_ROUTE.filter(q => q.env !== cur), a = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    // the second one: a different difficulty if there is one, so the choice means something
    const other = pool.filter(q => q.lvl !== a.lvl), b = (other.length ? other : pool)[Math.floor(Math.random() * (other.length ? other : pool).length)];
    const f = { Df: Db - 160, Db, opts: [a, b], pick: -1, tap: false };
    // nothing to pull over for at the split itself
    for (const it of r.ro.items) if (it.k === 'sup' && it.st === 'ahead' && it.at > f.Df - 280 && it.at < f.Df + 100) it.st = 'gone';
    r.ro.next = Math.max(r.ro.next, f.Df + 110);
    r.ro.fork = f; dhwForkSign(f); dhRoamSfx('near'); return f;
  }
  function dhForkRun(r, dt) {
    const f = r.ro.fork; if (!f) return; const lim = Math.max(1, DH_RW - DHW.fort.half - 1.2), toGo = f.Df - r.dist;
    // the choice locks 130 before the split: a tap, or the side you are on
    if (f.pick < 0 && toGo < 170) dhForkPick(r, r.F.x > 1 ? 1 : 0);
    else if (f.pick >= 0 && !f.done && toGo < 170) dhForkLock(r, f);
    // the run-up and the divider: the fortress keeps to its side of the split
    if (f.done && toGo < 170 && toGo > -80) { const s = f.pick ? 1 : -1, inner = Math.min(lim, DHW.fort.half + 1.4);
      if (s * r.F.tx < inner) { r.F.tx = s * Math.max(inner, lim * .6); r.manT = 1; }
      if (toGo < 118 && s * r.F.x < inner) { r.F.x = s * inner; r.F.vx = 0; } }
    if (toGo < -80) { r.ro.fork = null; dhwForkSign(null); }
  }
  // the player tapped a route (0 left, 1 right), or the lock-in came
  function dhForkPick(r, i, tap) {
    const f = r.ro.fork; if (!f || f.done) return; f.pick = i; f.tap = !!tap; const lim = Math.max(1, DH_RW - DHW.fort.half - 1.2); dhSteer((i ? 1 : -1) * lim * .7);
    if (f.Df - r.dist < 170) dhForkLock(r, f);
    dhRoamSfx('ui');
  }
  function dhForkLock(r, f) {
    if (f.done) return; f.done = 1; const def = f.opts[f.pick], env = dhEnvAny(def.env) || DH_ENV[0], Z = DHW.zone;
    if (Z && Z.fork === f) { Z.B = dhwStripSet(env); Z.LB = dhwLook(env); dhwSign(env); }
    r.ro.route = { def, at: f.Db, end: f.Db + def.len * DH_ZL, on: false };
    dhuRoamToast('Route set: ' + def.n, 'flag');
  }
  // the world's road length for the stretch that starts at Db (a route keeps its land the whole way)
  function dhRouteEnd(Db) { const r = DH.run, R = r && r.ro && r.ro.route; return R && Math.abs(R.at - Db) < 1 ? R.end : 0; }
  function dhRouteDone(r) {
    const R = r.ro.route, d = dhS(); r.ro.route = null; if (!R.on) return;
    const g = Math.round((10 + dhLevelReward(r.L) * .25) * DH_GK * R.def.len * (R.def.done || 1) * R.def.diff);
    dhGearAdd(g); r.gears += g; d.st.routes++; d.sup.rt[R.def.id] = (d.sup.rt[R.def.id] || 0) + 1; dhAchCheck(); dhSave();
    dhuRoamBanner('ROUTE COMPLETE', R.def.n + ' · +' + fmt(g) + ' gears', 'gold'); dhRoamSfx('big');
  }

  // the camera leans toward a station while the fortress pulls over to it
  function dhRoamCam() { const r = DH.run, it = r && r.ro && r.ro.pull; return it ? it.side * (it.st === 'load' ? 21 : 10) : 0; }

  /* ---------- sounds (the mode's own output, so its volume and mute apply) ---------- */
  function dhRoamSfx(k) {
    try {
      const out = dhOut(); if (!out) return; const t = AU.ctx.currentTime + .005;
      if (k === 'near') { auRing(880, [[1, 1], [2, .3]], .3, .05, out, t); auRing(1320, [[1, 1]], .3, .04, out, t + .12); }
      else if (k === 'load') { auNoise(.6, .08, 'lowpass', 900, 300, out, t, .8, true); for (let i = 0; i < 4; i++) auRing(rr(300, 500), [[1, 1], [2.6, .4]], .25, .05, out, t + .2 + i * .25); }
      else if (k === 'got') [0, 4, 7].forEach((s, i) => auRing(784 * Math.pow(2, s / 12), [[1, 1], [2, .3]], .35, .06, out, t + i * .07));
      else if (k === 'big') [0, 4, 7, 12, 16, 19].forEach((s, i) => auRing(659 * Math.pow(2, s / 12), [[1, 1], [2.01, .35]], .5, .07, out, t + i * .08));
      else if (k === 'bonus') { auTone('triangle', 520, 1040, .3, .06, out, t); auRing(1560, [[1, 1]], .3, .04, out, t + .15); }
      else if (k === 'radio') { for (let i = 0; i < 6; i++) auNoise(.08, .05, 'bandpass', 1800, 2400, out, t + i * .11, 2); auTone('sine', 740, 760, .5, .03, out, t + .2); }
      else if (k === 'wind') auNoise(1.6, .07, 'bandpass', 400, 900, out, t, .5, true, .4);
      else if (k === 'slick') auNoise(.5, .06, 'lowpass', 600, 200, out, t, .8, true);
      else if (k === 'ui') dhSfx('ui');
    } catch (e) {}
  }

  /* ---------- the world: the buildings and props out there, the fork's sign and divider ---------- */
  // shifts a GB so a model can be drawn about another origin
  const dhSh = (b, dx, dz) => ({ box: (x0, y0, z0, x1, y1, z1, c, o) => b.box(x0 + dx, y0, z0 + dz, x1 + dx, y1, z1 + dz, c, o), geo: (g, m, c) => b.geo(g, new THREE.Matrix4().makeTranslation(dx, 0, dz).multiply(m), c) });
  const DH_RLOOK = {
    // the stations: the road side is x = 0, the buildings stand at x > 0; z runs along the road
    gas(b) { dB(b, 6, .05, 0, 12, .1, 24, '#6a6a6c'); DH_PROP.gas(dhSh(b, 12, 3)); dR(b, 9, .4, -6, 2, .8, 4.2, '#7a4a2a', 0, .5, .2); },
    mart(b) { dB(b, 7, .05, 0, 14, .1, 28, '#5f5f62'); for (let z = -10; z <= 10; z += 4) dB(b, 7, .07, z, 6, .02, .15, '#e8e4d8');
      dB(b, 22, 3.2, 0, 14, 6.4, 28, '#b8b0a0', '#8a8478'); dB(b, 14.9, 4.6, 0, .2, 1.6, 26, '#c8462a'); for (let z = -11; z <= 11; z += 3.6) dB(b, 14.92, 2, z, .1, 2.6, 3, '#1e2228');
      dR(b, 20, 6.6, 6, 10, .5, 12, '#8a8478', 0, 0, -.35); dB(b, 15.2, .5, 9, 1.2, 1, 1.2, '#6a6a6c'); for (const z of [-4, -3, 2]) { dB(b, 9, .6, z, 1.2, .8, .9, '#9aa3ad'); dB(b, 9, .15, z, 1, .1, .7, '#3a3d44'); } },
    rest(b) { dB(b, 6, .05, 0, 12, .1, 22, '#6a6a6c'); dB(b, 16, 1.8, 0, 8, 3.6, 12, '#c8b89a'); dR(b, 16, 4.3, -2.6, 9, .25, 7, '#6a3a2a', .55, 0, 0); dR(b, 16, 4.3, 2.6, 9, .25, 7, '#6a3a2a', -.55, 0, 0);
      dB(b, 11.95, 1.4, -2, .1, 2.4, 1.2, '#2a2a2e'); dB(b, 11.95, 1.4, 2, .1, 2.4, 1.2, '#2a2a2e'); for (const z of [-8, 8]) { dB(b, 9, .8, z, 2.6, .12, 1, '#8a6a44'); dB(b, 9, .45, z - .7, 2.6, .1, .4, '#7a5a3a'); dB(b, 9, .45, z + .7, 2.6, .1, .4, '#7a5a3a'); }
      dB(b, 12, 1.1, 6.5, .9, 2.2, 1, '#c8462a'); dB(b, 12, 1.1, 7.6, .9, 2.2, 1, '#3a7ad8'); DH_PROP.pine(dhSh(b, 20, -9)); DH_PROP.pine(dhSh(b, 21, 9)); },
    shop(b) { dB(b, 6, .05, 0, 12, .1, 22, '#55565a'); dB(b, 17, 3, 0, 10, 6, 18, '#9a8a7a', '#6a6a6c'); for (const z of [-4.5, 4.5]) dB(b, 11.95, 2.2, z, .1, 4.2, 6, '#1a1c20');
      dB(b, 12, 6.6, 0, .3, 1.4, 12, '#3a5a8a'); dR(b, 12.1, 6.6, 0, .1, .5, 3, '#e8e4d8', 0, 0, 0); for (let i = 0; i < 4; i++) dT(b, 10, .35 + i * .5, -8, .55, .25, '#1c1d21', Math.PI / 2, 0, 10);
      DH_PROP.carB(dhSh(b, 8, 4)); dB(b, 9.5, .9, -2, .6, 1.8, .9, '#c8462a'); },
    ware(b) { dB(b, 7, .05, 0, 14, .1, 30, '#5a5b5e'); dB(b, 22, 5, 0, 14, 10, 28, '#8a8f96', '#6a6f76'); dR(b, 22, 10.6, -3.6, 15, .3, 8, '#7a7f86', .4, 0, 0); dR(b, 22, 10.6, 3.6, 15, .3, 8, '#7a7f86', -.4, 0, 0);
      for (const z of [-7, 0, 7]) { dB(b, 14.95, 3, z, .1, 6, 5, '#4a4d52'); for (let y = .6; y < 6; y += .6) dB(b, 14.9, y, z, .05, .08, 5, '#3a3d42'); }
      for (const [x, z] of [[10, -10], [10, -8.4], [11.5, -9.2]]) { dB(b, x, .3, z, 1.4, .3, 1.2, '#8a6a44'); dB(b, x, .9, z, 1.2, .9, 1, '#6a7a5a'); } dB(b, 10, .9, 8, 1.4, 1.2, 2.2, '#e8b830'); dB(b, 9, 1.6, 8, .1, 2.6, .8, '#3a3d44'); },
    farm(b) { dB(b, 6, .05, 0, 12, .1, 30, '#7a6a4a'); dB(b, 20, 3.5, -3, 10, 7, 14, '#a8402a'); dR(b, 17.5, 8.2, -3, 6.2, .3, 14.4, '#5a5a5a', 0, 0, .7); dR(b, 22.5, 8.2, -3, 6.2, .3, 14.4, '#5a5a5a', 0, 0, -.7);
      dB(b, 14.95, 2.6, -3, .1, 5, 4, '#e8e4d8'); dB(b, 14.9, 2.6, -3, .12, 4.4, 3.4, '#6a2a1e'); dC(b, 22, 6, 9, 2.4, 12, '#c8c4b8', 0, 0, 14); dS(b, 22, 12, 9, 2.45, '#8a8f96', 1, .6, 1, 10);
      for (const z of [6, 9, 12]) dC(b, 11, .7, z, .7, 1.2, '#d8b860', Math.PI / 2, 0, 10); for (let z = -14; z < 14; z += 3) { dB(b, 3, .6, z, .15, 1.2, .15, '#7a5a3e'); } dB(b, 3, .9, 0, .08, .12, 28, '#8a6a48'); dB(b, 9, .9, -11, 2, 1.4, 3, '#3a7a3a'); },
    scrap(b) { dB(b, 7, .05, 0, 14, .1, 28, '#5a5248'); const cc = ['#8a4a2a', '#6a6f76', '#5a6a4a', '#7a2a24', '#4a5a7a', '#9a8a6a'];
      for (let i = 0; i < 18; i++) { const x = 12 + (i % 3) * 3.2, z = -10 + Math.floor(i / 3) * 4, y = .5 + (i % 2) * 1.1; dR(b, x, y, z, 2.4, 1, 3.6, cc[i % 6], (i % 3 - 1) * .2, i * .7, (i % 2 - .5) * .3); }
      dB(b, 22, 6, 4, 1, 12, 1, '#c8a030'); dR(b, 19, 11.5, 4, 8, .6, .6, '#c8a030', 0, 0, -.2); dC(b, 15.5, 9, 4, 1.4, .5, '#3a3d44', 0, 0, 12); dB(b, 15.5, 10.4, 4, .1, 2.2, .1, '#2a2a2e'); },
    cons(b) { dB(b, 7, .05, 0, 14, .1, 28, '#8a7a5a'); for (let y = 0; y < 22; y += 2) { for (const [x, z] of [[19, -1], [21, -1], [19, 1], [21, 1]]) dB(b, x, y + 1, z, .2, 2.05, .2, '#e8b830'); dB(b, 20, y + 2, 0, 2.2, .15, 2.2, '#d8a820'); }
      dB(b, 14, 22.4, 0, 18, .8, .8, '#e8b830'); dB(b, 24, 22.4, 0, 4, 1.4, 1.6, '#5a5d62'); dB(b, 8, 18, 0, .06, 8.6, .06, '#2a2a2e'); dB(b, 8, 13.4, 0, 1.6, .5, 1.6, '#3a3d44');
      for (let i = 0; i < 4; i++) dB(b, 11, .3 + i * .5, -9, 1.6, .4, 8, '#a8462a'); dC(b, 12, 2, 8, 1.6, 3.4, '#d8d4c8', 0, Math.PI / 2 - .4, 12); dB(b, 13.4, .9, 8, 3.4, 1.8, 2.4, '#e8b830'); for (const z of [-3, 0, 3]) dK(b, 3, .4, z, .3, .8, '#ff7a1a', 8); },
    rails(b) { dB(b, 6, .05, 0, 12, .1, 32, '#6a6a6c'); dB(b, 13, .6, 0, 6, 1.2, 30, '#a8a49a'); for (const x of [10.6, 15.4]) dC(b, x, 3, -8, .18, 4.6, '#3a3d44', 0, 0, 8); for (const x of [10.6, 15.4]) dC(b, x, 3, 8, .18, 4.6, '#3a3d44', 0, 0, 8);
      dB(b, 13, 5.5, 0, 7, .3, 26, '#5a3a2a'); dB(b, 22, 3.5, 0, 6, 7, 12, '#b8907a'); dR(b, 22, 7.8, 0, 7, .3, 13, '#5a3a2a', 0, 0, .5); dB(b, 18.95, 2, 0, .1, 3, 2, '#2a2a2e'); dB(b, 18.98, 6, 0, .08, .8, 5, '#e8e4d8');
      for (let z = -15; z <= 15; z += 1.5) dB(b, 26.5, .1, z, 3.2, .18, .4, '#5a4a3a'); for (const x of [25.7, 27.3]) dB(b, x, .25, 0, .14, .14, 32, '#9aa0a8'); dB(b, 26.5, 2.2, 6, 3, 3.4, 10, '#7a3a2a'); dB(b, 26.5, 3.95, 6, 3.1, .15, 10.1, '#5a2a1e'); },
    hosp(b) { dB(b, 6, .05, 0, 12, .1, 26, '#6a6a6c'); dB(b, 20, 6, 0, 12, 12, 24, '#d8d4c8', '#9a968c'); for (let y = 2; y < 12; y += 3) for (let z = -10; z <= 10; z += 2.6) dB(b, 13.95, y, z, .1, 1.4, 1.6, (y * 3 + z) % 5 > 3 ? '#ffd27a' : '#2a3038');
      dB(b, 20, 12.6, 0, .6, 3, 1, '#d8302a'); dB(b, 20, 12.6, 0, .6, 1, 3, '#d8302a'); dB(b, 13.9, 1.6, 0, .2, 3.2, 5, '#3a6fa8'); dB(b, 9, 1.4, 6, 2.4, 2.4, 5, '#f0eee8'); dB(b, 9, 1.4, 6, 2.42, .4, 5.02, '#d8302a'); for (const z of [4.2, 7.8]) dC(b, 9, .45, z, .45, 2.6, '#1c1d21', 0, Math.PI / 2, 8); },
    lab(b) { dB(b, 6, .05, 0, 12, .1, 26, '#5a5b5e'); dB(b, 19, 3, 0, 10, 6, 20, '#c8ccd0', '#8a8f96'); dB(b, 13.95, 3.5, 0, .1, 1, 18, '#3a8a7a'); for (let z = -8; z <= 8; z += 2) dB(b, 13.95, 2, z, .1, 1.2, 1.4, '#1e3a3a');
      dC(b, 21, 7.5, -5, .3, 3, '#8a8f96', 0, 0, 8); dK(b, 21, 9.6, -5, 2.6, 1.2, '#d8dce0', 14); dC(b, 23, 7, 5, 1.4, 2, '#5ac88a', 0, 0, 12); dS(b, 23, 8, 5, 1.4, '#7affaa', 1, .5, 1, 10);
      for (let z = -12; z <= 12; z += 3) dB(b, 2.5, 1.4, z, .1, 2.8, .1, '#7a8088'); dB(b, 2.5, 2.7, 0, .06, .06, 24, '#9aa0a8'); dB(b, 2.5, 1.5, 0, .02, 2.4, 24, '#8a9098'); },
    vault(b) { dB(b, 7, .05, 0, 14, .1, 24, '#5a5b5e'); dS(b, 24, 0, 0, 12, '#5a6a3a', 1, .55, 1.1, 12); dB(b, 15, 3.4, 0, 6, 6.8, 10, '#8a8a84', '#6a7a4a'); dC(b, 11.9, 3.2, 0, 2.4, .5, '#9aa0a8', 0, Math.PI / 2, 18);
      dC(b, 11.6, 3.2, 0, .5, .6, '#5a5d62', 0, Math.PI / 2, 10); for (let i = 0; i < 6; i++) dR(b, 11.95, .5, -4 + i * 1.6, .1, .5, 1.1, i & 1 ? '#1c1d21' : '#e8c030', 0, 0, 0); for (const z of [-7, 7]) { dC(b, 18, 7, z, .5, 3, '#7a7f86', 0, 0, 10); dK(b, 18, 8.8, z, .8, .6, '#5a5d62', 10); } },
    convoy(b) { dB(b, 5, .05, 0, 10, .1, 36, '#5a5b5e'); for (const z of [-12, 0, 12]) DH_PROP.semi(dhSh(b, 7, z)); for (const z of [-6, 6]) { dB(b, 10, .7, z, 1.4, 1.4, 1.4, '#8a6a44'); dB(b, 11.5, .5, z + .8, 1, 1, 1, '#6a7a5a'); } },
    box(b) { dB(b, 4, .05, 0, 8, .1, 14, '#5a5b5e'); dB(b, 8, 1.4, 0, 3, 2.8, 12, '#2f6a8a'); for (let z = -5.6; z <= 5.6; z += .7) dB(b, 6.48, 1.4, z, .06, 2.6, .25, '#255a78'); dR(b, 6.2, 1.4, 6.6, .1, 2.6, 1.4, '#2f6a8a', 0, -.9, 0); dB(b, 8, 1.4, 6.02, 2.8, 2.6, .05, '#1a1c20'); },
    garage(b) { dB(b, 6, .05, 0, 12, .1, 20, '#55565a'); dB(b, 9, 5, 0, 10, .4, 14, '#c8462a'); for (const [x, z] of [[5, -6], [13, -6], [5, 6], [13, 6]]) dB(b, x, 2.5, z, .4, 5, .4, '#6a6f76');
      dB(b, 9, 6.2, 0, .2, 1.6, 4, '#e8e4d8'); dR(b, 9, 6.2, 0, .25, 1, .3, '#3a3d44', .7, 0, 0); dB(b, 15, 1.5, -3, 1, 3, 6, '#5a6a7a'); dC(b, 14.6, .7, 4, .7, 1.4, '#c8a030', 0, 0, 10); },
    market(b) { dB(b, 6, .05, 0, 12, .1, 24, '#6a5f4a'); const aw = ['#c8462a', '#3a8ad8', '#e8b830', '#5ab84a'];
      for (let i = 0; i < 4; i++) { const z = -9 + i * 6; for (const [x, dz] of [[6, -2], [10, -2], [6, 2], [10, 2]]) dB(b, x, 1.2, z + dz, .15, 2.4, .15, '#6a4a32'); dR(b, 8, 2.6, z, 5.2, .1, 4.6, aw[i], 0, 0, .15); dB(b, 8, .9, z, 4, .3, 3.6, '#8a6a44'); dB(b, 7, 1.3, z - 1, .8, .5, .8, '#d8a040'); dC(b, 9, 1.3, z + 1, .4, .6, '#5a7a3a', 0, 0, 8); } },
    cave(b) { dB(b, 6, .05, 0, 12, .1, 26, '#5a5652'); dB(b, 22, 9, 0, 14, 18, 30, '#7a776c', '#5a6a4a'); dT(b, 14.8, 4, 0, 4.4, 1, '#8a867c', 0, Math.PI / 2, 14, Math.PI); dB(b, 14.9, 2, 0, .2, 4, 8.6, '#1a1a1c');
      for (let i = 0; i < 9; i++) dR(b, 12 + (i % 3), .5 + (i % 2) * .6, -3 + i * .8, 1.6, 1.1, 1.3, i & 1 ? '#6a675c' : '#7a776c', .3 * i, .5 * i, .2); dB(b, 15, 7.8, 0, .2, .4, 9, '#e8c030'); },
    carlot(b) { dB(b, 7, .05, 0, 14, .1, 26, '#5f5f62'); const cc = ['#8a4a2a', '#4a5a7a', '#9a8a6a', '#5a6a4a', '#7a2a24', '#6a6f76'];
      for (let i = 0; i < 6; i++) { const x = 7 + (i % 2) * 5, z = -8 + Math.floor(i / 2) * 7; DH_PROP.car(dhSh(b, x, z)); } for (let z = -12; z <= 12; z += 1.2) dK(b, 3, 3.6, z, .25, .5, aw2(z), 4); dB(b, 3, 3.9, 0, .04, .04, 24, '#3a3d44'); for (const z of [-12, 12]) dB(b, 3, 2, z, .2, 4, .2, '#6a6f76'); },
    stash(b) { dB(b, 3, .05, 0, 6, .1, 10, '#5a5b5e'); dB(b, 6, 1.1, 0, 2.2, 2.2, 2.2, '#5a3a8a'); dB(b, 4.88, 1.1, 0, .05, 1.6, 1.6, '#ff4dd2'); dB(b, 6, 2.25, 0, 2.3, .1, 2.3, '#3a2a5a'); for (const z of [-2.4, 2.4]) dC(b, 6, .6, z, .4, 1.2, '#c8a030', 0, 0, 10); },
    town(b) { dB(b, 7, .05, 0, 14, .1, 32, '#6a5f4a'); for (const [x, z, ry] of [[12, -11, .2], [18, -3, -.3], [12, 6, .4], [19, 12, 0]]) DH_PROP.shack(dhSh(b, x, z));
      for (const [x, z] of [[24, 0]]) { for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) dB(b, x + dx, 4, z + dz, .25, 8, .25, '#6a4a32'); dB(b, x, 8.2, z, 3, .3, 3, '#7a5a3e'); dR(b, x, 9.6, z, 3.4, .2, 3.4, '#5a5a5a', 0, .8, 0); }
      for (let z = -14; z <= 14; z += 4) { dC(b, 6, 1.6, z, .08, 3.2, '#3a3d44', 0, 0, 6); dS(b, 6, 3.3, z, .25, '#ffc860'); } },
    legend(b) { dB(b, 7, .05, 0, 14, .1, 28, '#4a4a4e'); dB(b, 19, 3, 0, 12, 6, 20, '#6a6a70', '#c8a030'); dB(b, 12.95, 2.4, 0, .1, 4, 6, '#2a2a2e'); dB(b, 12.9, 4.6, 0, .12, .5, 7, '#ffd04a');
      for (const z of [-10, 10]) { dB(b, 13, 3.5, z, 1.6, 7, 1.6, '#5a5a60'); dC(b, 13, 7.4, z, 1.1, .6, '#ffd04a', 0, 0, 10); } dC(b, 19, 9, 0, .12, 6, '#5a5d62', 0, 0, 6); dB(b, 19, 11.2, 1.2, .05, 1.6, 2.4, '#ffd04a');
      for (let i = 0; i < 3; i++) { dB(b, 9, .7 + i * 1.4, -5, 1.4, 1.4, 1.4, '#c8a030'); dB(b, 9, .7, 5 + i * 1.5, 1.4, 1.4, 1.4, '#8a6a44'); } },
    // event props
    mast2(b) { DH_PROP.mast(b); dC(b, 0, 22, 0, .1, 1, '#5a5d62'); dK(b, 1.4, 22, 0, 1.6, .8, '#d8dce0', 12, 0); dK(b, -1.2, 28, 0, 1.2, .6, '#d8dce0', 12, 0); dB(b, 2, 1.5, 0, 3, 3, 3, '#8a8f96'); },
    detour(b) { dB(b, 0, 1.6, 0, .2, 3.2, .2, '#5a5d62'); dB(b, -.12, 3, 0, .06, 1.4, 3, '#ff9a1a'); for (let i = 0; i < 3; i++) dR(b, -.16, 3, -1 + i * .8, .04, .9, .2, '#1c1d21', .6, 0, 0); for (const z of [-3, 3]) dB(b, 0, .6, z, 1, 1.2, .3, '#e8a040'); },
    tanker(b) { dR(b, 0, 1.8, 0, 2.6, 2.6, 10, '#c8c4b8', 0, 0, .9); dR(b, .6, 1.2, -6.6, 2.4, 2.2, 2.6, '#3a5a8a', 0, .4, .6); dC(b, -2.5, .4, 3, .5, 1, '#c8462a', 0, 0, 10); dC(b, -3.4, .4, 1.6, .5, 1, '#c8462a', Math.PI / 2, 0, 10); },
    slick(b) { dS(b, 0, 0, 0, 7, '#141418', 1, .02, 1.4, 14); dS(b, 2, 0, 3, 3.6, '#1c1a28', 1, .025, 1, 12); dS(b, -2, .01, -4, 2.6, '#2a2238', 1, .03, 1, 10); },
    crate(b) { dB(b, 0, 1.3, 0, 2.6, 2.6, 2.6, '#c8a030'); dB(b, 0, 1.3, 0, 2.66, .45, 2.66, '#8a6a20'); dB(b, 0, 1.3, 0, .45, 2.66, 2.66, '#8a6a20'); dB(b, 0, 2.65, 0, .9, .12, .9, '#ff4a3a'); dC(b, 0, 3.6, 0, .05, 1.8, '#5a5d62', 0, 0, 4); dB(b, .45, 4.2, 0, .9, .6, .05, '#ff4a3a'); },
    railx(b) { dB(b, 0, .03, 0, DH_RW * 2 + 8, .06, 5, '#8a867c'); for (const z of [-6, 6]) dB(b, 0, .05, z, DH_RW * 2 - 2, .04, .8, '#e8e4d8'); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) dB(b, s * (DH_RW - 8 - i * 9), .05, s * 4, 3.4, .04, 1.4, '#e8e4d8');
      for (const s of [-1, 1]) { const x = s * (DH_RW + 2.5); dB(b, x, 3, -s * 4, .3, 6, .3, '#e8e4d8'); dR(b, x, 5.6, -s * 4, .15, .5, 3.6, '#f2f2ea', .78, 0, 0); dR(b, x, 5.6, -s * 4, .15, .5, 3.6, '#f2f2ea', -.78, 0, 0); dB(b, x, 4.2, -s * 4, .5, .6, 1.8, '#1c1d21'); dS(b, x - s * .3, 4.2, -s * 4 - .55, .3, '#ff2a1a'); dS(b, x - s * .3, 4.2, -s * 4 + .55, .3, '#ff2a1a');
        for (let i = 0; i < 6; i++) dB(b, x - s * .2, 2.4 + i * 1.1, -s * 4 + .9, .2, 1.1, .2, i & 1 ? '#e8e4d8' : '#d8302a'); }
      for (let x = -DH_RW - 4; x <= DH_RW + 4; x += 1.5) dB(b, x, .06, 0, .45, .12, 3.2, '#5a4a3a'); for (const z of [-.75, .75]) dB(b, 0, .2, z, DH_RW * 2 + 10, .14, .14, '#9aa0a8');
      for (const s of [-1, 1]) { const x = s * (DH_RW + 1.5); dB(b, x, 2, s * 3, .2, 4, .2, '#e8e4d8'); dR(b, x, 3.8, s * 3, .1, .3, 2.4, '#e8e4d8', .8, 0, 0); dR(b, x, 3.8, s * 3, .1, .3, 2.4, '#e8e4d8', -.8, 0, 0); dS(b, x, 3.1, s * 3 + .3, .25, '#ff3a2a'); dR(b, x - s * 3, 3.4, s * 3, 7, .2, .2, '#e8e4d8', 0, 0, s * 1.1); } },
    check(b) { dB(b, 0, 9, 0, DH_RW * 2 + 6, 1.2, 6, '#c8462a'); dB(b, 0, 9.65, 0, DH_RW * 2 + 6.2, .12, 6.2, '#e8e4d8'); for (let x = -DH_RW; x <= DH_RW; x += 6) dB(b, x, 8.5, 3.02, 2.4, .5, .05, '#ffd04a');
      for (const s of [-1, 1]) { const x = s * (DH_RW - 1); dB(b, x, 4.2, 0, 1.2, 8.4, 1.2, '#9aa0a8'); dB(b, x + s * 3, 1.5, 0, 2.6, 3, 2.6, '#9aa0a8'); dB(b, x + s * 3, 3.2, 0, 3.2, .4, 3.2, '#c8462a'); dB(b, x + s * 1.69, 1.9, 0, .05, 1, 1.8, '#2a3038'); dR(b, x - s * 5, 1.4, -4, 10, .35, .35, '#e8e4d8', 0, 0, s * 1.2);
      for (let i = 0; i < 3; i++) dB(b, x + s * (5.5 + i * 2.2), .5, -3, 1.6, 1, 1, '#b9b4a8'); } dB(b, 0, .07, 0, DH_RW * 2, .04, .5, '#e8e4d8'); },
    bboard(b) { DH_PROP.bboard(b); },
    // a coloured sign before a station (tinted by its rarity)
    rsign(b) { dC(b, 0, 2.6, 0, .14, 5.2, '#5a5d62', 0, 0, 6); dB(b, -.05, 5.2, 0, .12, 2.4, 3.6, '#ffffff'); dB(b, -.13, 5.2, 0, .04, .5, 2.6, '#1c1d21'); dR(b, -.13, 5.2, 1.1, .04, .9, .9, '#1c1d21', Math.PI / 4, 0, 0); },
    // the fork: a jersey divider and its chevron nose
    divider(b) { dB(b, 0, .4, 0, 1.4, .8, 10, '#c9c6bd'); dB(b, 0, 1, 0, .8, .5, 10, '#d4d1c8'); for (const z of [-3, 1]) dB(b, 0, .75, z, 1.42, .16, .8, '#ffb020'); },
    nose(b) { dB(b, 0, .6, 0, 2.4, 1.2, 1.4, '#c9c6bd'); dB(b, 0, 2.2, -.2, 3.2, 1.6, .15, '#ffb020'); for (let i = 0; i < 3; i++) { dR(b, -.8 + i * .8, 2.2, -.3, .25, 1.2, .05, '#1c1d21', 0, 0, .6); } },
  };
  function aw2(z) { return ['#c8462a', '#3a8ad8', '#e8b830', '#5ab84a'][Math.abs(Math.round(z / 1.2)) % 4]; }
  const DH_RCAP = { divider: 20, rsign: 6, slick: 4, crate: 4 };
  function dhwRoamMesh(k) {
    const P = DHW.roam || (DHW.roam = {}); if (P[k]) return P[k];
    const b = new GB(); (DH_RLOOK[k] || DH_RLOOK.box)(b); const n = DH_RCAP[k] || 3, m = new THREE.InstancedMesh(b.build(), DHW.M.v, n);
    m.count = 0; m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); DHW.sc.add(m); return P[k] = { m, n: 0, max: n };
  }
  function dhwRoamDraw() {
    const P = DHW.roam || (DHW.roam = {}); for (const k in P) P[k].n = 0;
    const r = DH.run; DHW.roamGaps = null;
    const put = (k, x, z, ry, tint) => { const M = dhwRoamMesh(k); if (M.n >= M.max) return; De.set(0, ry || 0, 0); Dq.setFromEuler(De); Dm4.compose(Dv.set(x, 0, z), Dq, Ds.set(1, 1, 1)); M.m.setMatrixAt(M.n, Dm4); M.m.setColorAt(M.n, Dc.set(tint || '#ffffff')); M.n++; };
    if (r && r.ro) {
      const gaps = [];
      for (const it of r.ro.items) {
        const z = dhSpotZ(it.at, r.dist); if (z < DH_VIEW0 - 40 || z > DH_VIEW1 + 40) continue;
        if (it.k === 'sup') { const look = it.s.look || it.s.id, x = it.side * (DH_RW + 1.6); put(look, x, z, it.side < 0 ? Math.PI : 0); gaps.push([it.side, it.at - it.len / 2 - 2, it.at + it.len / 2 + 2]);
          put('rsign', it.side * (DH_RW - .4), z - it.len / 2 - 24, it.side < 0 ? Math.PI : 0, DH_RAR[it.s.rar].c); }
        else if (it.k === 'prop') put(it.look, it.x, z, it.side < 0 ? Math.PI : 0);
        else if (it.k === 'pass') put(it.look, 0, z, 0);
        else if (it.k === 'crate' && !it.done) put('crate', it.x, z, DHW.t * .8);
        else if (it.k === 'slick') put('slick', it.x, z, .3);
      }
      DHW.roamGaps = gaps.length ? gaps : null;
      const f = r.ro.fork; if (f) { for (let a = f.Df - 100; a <= f.Df + 60; a += 10) { const z = dhSpotZ(a, r.dist); if (z > DH_VIEW0 - 10 && z < DH_VIEW1 + 10) put('divider', 0, z, 0); } const zn = dhSpotZ(f.Df - 106, r.dist); if (zn > DH_VIEW0 && zn < DH_VIEW1) put('nose', 0, zn, 0);
        if (DHW.fork) { const zg = dhSpotZ(f.Df - 200, r.dist); DHW.fork.position.z = zg; DHW.fork.visible = zg > DH_VIEW0 - 20 && zg < DH_VIEW1; } }
      else if (DHW.fork) DHW.fork.visible = false;
    } else if (DHW.fork) DHW.fork.visible = false;
    for (const k in P) { const M = P[k]; M.m.count = M.n; M.m.instanceMatrix.needsUpdate = true; M.m.instanceColor.needsUpdate = true; }
  }
  // is spot `at` on side `side` inside a station's yard (no wall there)?
  function dhwRoamGap(side, at) { const G = DHW.roamGaps; if (!G) return false; for (const g of G) if (g[0] === side && at > g[1] && at < g[2]) return true; return false; }
  // the fork's overhead sign: both destinations, their difficulty, arrows left and right
  function dhwForkSign(f) {
    if (!DHW.fork) { const b = new GB(); for (const x of [-DH_RW - 1, DH_RW + 1]) { dB(b, x, 7.5, 0, .8, 15, .8, '#7a7f86'); dB(b, x, .3, 0, 1.8, .6, 1.8, '#5a5d62'); } dB(b, 0, 14.6, 0, DH_RW * 2 + 3, .6, .6, '#7a7f86'); dB(b, 0, 13.4, 0, DH_RW * 2 + 3, .35, .35, '#6a6f76');
      DHW.fork = new THREE.Group(); DHW.fork.add(new THREE.Mesh(b.build(), DHW.M.v)); DHW.forkTex = document.createElement('canvas'); DHW.forkTex.width = 1024; DHW.forkTex.height = 200;
      DHW.forkMat = basic(0xffffff, { map: new THREE.CanvasTexture(DHW.forkTex) }); const pl = new THREE.Mesh(new THREE.PlaneGeometry(52, 10.2), DHW.forkMat); pl.position.set(0, 10.2, .36); DHW.fork.add(pl);
      const bk = new THREE.Mesh(new THREE.BoxGeometry(52.4, 10.6, .4), toon(0x1f5f3a)); bk.position.set(0, 10.2, .1); DHW.fork.add(bk); DHW.fork.visible = false; DHW.sc.add(DHW.fork); }
    if (!f) { DHW.fork.visible = false; return; }
    const g = DHW.forkTex.getContext('2d'); g.fillStyle = '#1f6a3e'; g.fillRect(0, 0, 1024, 200);
    f.opts.forEach((q, i) => { const x0 = i * 512; g.strokeStyle = '#f2f2ea'; g.lineWidth = 7; g.strokeRect(x0 + 10, 10, 492, 180); g.fillStyle = '#f2f2ea'; g.textAlign = 'center';
      let fs = 54; g.font = `400 ${fs}px 'Lilita One', sans-serif`; const nm = q.n.toUpperCase(); while (g.measureText(nm).width > 400 && fs > 26) { fs -= 3; g.font = `400 ${fs}px 'Lilita One', sans-serif`; } g.fillText(nm, x0 + 256 + (i ? -24 : 24), 92);
      g.font = '800 30px Nunito, sans-serif'; g.fillStyle = q.lvl === 'Hard' ? '#ffb0a0' : q.lvl === 'Easy' ? '#c0f0b0' : '#f2f2ea'; g.fillText(q.lvl.toUpperCase() + ' · ' + (q.len * DH_ZL / DH_MILE_U).toFixed(1) + ' MI', x0 + 256 + (i ? -24 : 24), 150);
      g.fillStyle = '#f2f2ea'; g.beginPath(); const ax = i ? x0 + 470 : x0 + 42; g.moveTo(ax + (i ? 24 : -24), 100); g.lineTo(ax + (i ? -10 : 10), 66); g.lineTo(ax + (i ? -10 : 10), 134); g.closePath(); g.fill(); });
    g.fillStyle = '#f2f2ea'; g.fillRect(509, 18, 6, 164); DHW.forkMat.map.needsUpdate = true;
  }
  // weather, fog and sky changes from events, laid over the place's own look (eased in and out)
  function dhwRoamLook() {
    const r = DH.run, ro = r && r.ro; DHW.ovWx = ro && ro.wxOv ? ro.wxOv.k : null;
    const ease = o => o ? Math.min(1, Math.min(o.T - o.t, o.t) / 6) : 0;
    if (ro && ro.fogOv) DHW.fogK *= 1 - (1 - ro.fogOv.k) * ease(ro.fogOv);
    if (ro && ro.tint) { const k = ro.tint.k * ease(ro.tint), c = col(ro.tint.c); if (DHW.skyC) DHW.skyC.lerp(c, k); DHW.sc.fog.color.lerp(c, k * .8); DHW.hemi.color.lerp(c, k * .6); }
  }

  /* ---------- the screen: the offer card, the fork cards, the bonus icons, results and notes ---------- */
  const DH_RCSS = `.dh-sup{position:absolute;left:50%;bottom:calc(64px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(380px,calc(100% - 24px));z-index:6;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 12px;background:linear-gradient(180deg,#3a3f4a,#22262e);border:3px solid #0e1014;border-radius:16px;box-shadow:0 6px 0 #07080a,0 10px 20px rgba(0,0,0,.4),inset 0 2px 0 rgba(255,255,255,.12);color:#fff;animation:dhSupIn .35s cubic-bezier(.2,1.3,.4,1)}
@keyframes dhSupIn{from{transform:translate(-50%,40px);opacity:0}}
.dh-sup.top{bottom:auto;top:calc(env(safe-area-inset-top) + 182px)}
.dh-sup.hide{visibility:hidden}
.dh-sup .tx{flex:1;min-width:0}.dh-sup small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:800 11px var(--u-fb);letter-spacing:.08em;color:var(--rc)}.dh-sup b{display:block;font:400 17px/1.1 var(--u-fh);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dh-sup button{font:400 16px var(--u-fh);border:2px solid #0e1014;border-radius:12px;padding:9px 12px;color:#14161c;background:linear-gradient(#ffd25a,#e8a020);box-shadow:0 4px 0 #7a4a10;cursor:pointer}
.dh-sup button.no{background:linear-gradient(#5a6070,#3a404c);color:#fff;box-shadow:0 4px 0 #1a1c22;padding:9px 10px}
.dh-sup button:active{transform:translateY(3px);box-shadow:0 1px 0 #7a4a10}
.dh-sup .rb{width:10px;align-self:stretch;border-radius:5px;background:var(--rc);box-shadow:0 0 10px var(--rc)}
.dh-sup.pull{justify-content:center}.dh-sup.pull b{text-align:center}
.dh-bon{position:absolute;left:10px;right:10px;top:calc(env(safe-area-inset-top) + 146px);display:flex;flex-wrap:wrap;gap:5px;z-index:4;pointer-events:none}
.dh-bon i{display:flex;align-items:center;gap:3px;padding:3px 7px 3px 4px;border-radius:999px;background:rgba(14,16,20,.82);border:2px solid var(--bc);font:400 12px var(--u-fh);color:#fff;font-style:normal}
.dh-bon i .ic{width:16px;height:16px;color:var(--bc)}
.dh-fork{position:absolute;left:50%;top:calc(env(safe-area-inset-top) + 182px);transform:translateX(-50%);width:min(420px,calc(100% - 20px));z-index:6;text-align:center;color:#fff;animation:dhSupIn .35s}
.dh-fork h4{margin:0 0 6px;font:400 18px var(--u-fh);text-shadow:0 2px 0 #000}
.dh-fork .row{display:flex;gap:8px}.dh-fork button{flex:1;text-align:left;padding:8px 10px;border:3px solid #0e1014;border-radius:14px;background:linear-gradient(180deg,#2f7a4a,#1f5a36);color:#fff;box-shadow:0 5px 0 #07080a;cursor:pointer;font:700 11.5px/1.25 var(--u-fb)}
.dh-fork button b{display:block;font:400 16px/1.1 var(--u-fh)}.dh-fork button em{font-style:normal;font-weight:800;color:#c0f0b0}.dh-fork button em.Hard{color:#ffb0a0}.dh-fork button em.Normal{color:#f2f2ea}
.dh-fork button.on{outline:3px solid #ffd04a;background:linear-gradient(180deg,#3a9a5a,#2a6a40)}.dh-fork button.off{opacity:.55}
.dh-fork .ar{font-size:14px}
.dh-res{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);width:min(320px,calc(100% - 40px));z-index:7;padding:12px 14px;background:linear-gradient(180deg,#3a3f4a,#22262e);border:3px solid #0e1014;border-radius:18px;box-shadow:0 8px 0 #07080a,0 0 0 3px var(--rc) inset;color:#fff;animation:dhSupIn .4s cubic-bezier(.2,1.3,.4,1);pointer-events:none}
.dh-res small{display:block;font:800 11px var(--u-fb);letter-spacing:.08em;color:var(--rc);text-align:center}.dh-res h5{margin:2px 0 8px;font:400 19px/1.1 var(--u-fh);text-align:center}
.dh-res p{margin:4px 0;display:flex;align-items:center;gap:8px;font:800 14px var(--u-fb)}.dh-res p .ic{width:20px;height:20px;flex:none}
.dh-rtag{position:absolute;right:10px;top:calc(env(safe-area-inset-top) + 182px);z-index:4;padding:3px 9px;border-radius:999px;background:rgba(31,95,58,.9);border:2px solid #0e1014;color:#fff;font:400 12px var(--u-fh);pointer-events:none}`;
  const dhuRIc = n => { try { return IC(n); } catch (e) { return ''; } };
  function dhuRoamToast(t, ic) {
    const r = DH.run; if (!DHU.el || !r || !r.ro) return; if (r.ro.note > 0) { r.ro.queue = [t, ic]; return; } r.ro.note = 2.5; dhuToast(t, ic || 'flag');
  }
  function dhuRoamBanner(a, b, cls) { if (typeof dhuBanner === 'function') dhuBanner(a, b, cls); }
  function dhuRoamResult(s, out) {
    if (!DHU.el) return; const R = DH_RAR[s.rar], old = DHU.el.querySelector('.dh-res'); if (old) old.remove();
    const e = document.createElement('div'); e.className = 'dh-res'; e.style.setProperty('--rc', R.c);
    e.innerHTML = `<small>${R.n.toUpperCase()} SUPPLIES</small><h5>${esc(s.n)}</h5>${out.map(o => `<p style="color:${o.c || '#fff'}">${dhuRIc(o.ic)}<span>${esc(o.t)}</span></p>`).join('')}`;
    DHU.el.appendChild(e); setTimeout(() => e.remove(), 2800);
  }
  // kept in step with the run a few times a second (from the HUD's frame)
  function dhRoamUi() {
    const r = DH.run; if (!DHU.el || !r || !r.ro || DHU.tab) return;
    if (!document.getElementById('dhRCss')) { const s = document.createElement('style'); s.id = 'dhRCss'; s.textContent = DH_RCSS; document.head.appendChild(s); }
    const ro = r.ro, el = DHU.el;
    if (ro.note <= 0 && ro.queue) { const q = ro.queue; ro.queue = null; dhuRoamToast(q[0], q[1]); }
    // the offer, or the pull-over in progress
    let card = el.querySelector('.dh-sup'); const it = ro.offer || ro.pull;
    if (!it || r.ph === 'dead' || r.ph === 'done') { if (card) card.remove(); }
    else { const key = it.s.id + ':' + it.st; if (!card || card.dataset.k !== key) { if (card) card.remove(); card = document.createElement('div'); card.className = 'dh-sup' + (it.st === 'offer' ? '' : ' pull'); card.dataset.k = key; const R = DH_RAR[it.s.rar]; card.style.setProperty('--rc', R.c);
        card.innerHTML = it.st === 'offer' ? `<span class="rb"></span><div class="tx"><small>${R.n.toUpperCase()} SUPPLIES</small><b>${esc(it.s.n)}</b></div><button class="go">COLLECT</button><button class="no" aria-label="Keep driving">${dhuRIc('close') || '✕'}</button>`
          : `<div class="tx"><small>${it.st === 'load' ? 'LOADING SUPPLIES' : 'PULLING OVER'}</small><b>${esc(it.s.n)}</b></div>`;
        el.appendChild(card); if (it.st === 'offer') { dhuClick(card.querySelector('.go'), () => dhSupCollect()); dhuClick(card.querySelector('.no'), () => dhSupSkip()); } }
      card.classList.toggle('top', !!el.querySelector('.dh-brk')); card.classList.toggle('hide', !!el.querySelector('.dh-res')); }
    // the fork
    let fc = el.querySelector('.dh-fork'); const f = ro.fork;
    if (!f || f.done || r.ph === 'dead') { if (fc) fc.remove(); }
    else { if (!fc) { fc = document.createElement('div'); fc.className = 'dh-fork'; fc.innerHTML = `<h4>THE ROAD SPLITS: CHOOSE A ROUTE</h4><div class="row">${f.opts.map((q, i) => `<button data-i="${i}"><b>${i ? '' : '<span class="ar">◀</span> '}${esc(q.n)}${i ? ' <span class="ar">▶</span>' : ''}</b><em class="${q.lvl}">${q.lvl}</em> · ${(q.len * DH_ZL / DH_MILE_U).toFixed(1)} mi<br>${esc(q.d)}</button>`).join('')}</div>`; el.appendChild(fc);
        for (const b of fc.querySelectorAll('button')) dhuClick(b, () => { const rr2 = DH.run; if (rr2 && rr2.ro.fork === f) { dhForkPick(rr2, +b.dataset.i, true); } }); }
      const lean = f.pick >= 0 ? f.pick : r.F.x > 1 ? 1 : r.F.x < -1 ? 0 : -1; for (const b of fc.querySelectorAll('button')) { b.classList.toggle('on', +b.dataset.i === lean); b.classList.toggle('off', f.pick >= 0 && +b.dataset.i !== f.pick); } }
    // bonuses
    let bn = el.querySelector('.dh-bon'); const ids = Object.keys(DH.bon);
    if (!ids.length) { if (bn) bn.remove(); }
    else { if (!bn) { bn = document.createElement('div'); bn.className = 'dh-bon'; el.appendChild(bn); } const h = ids.map(k => `<i style="--bc:${DH_BON[k].c}" title="${esc(DH_BON[k].n + ': ' + DH_BON[k].d)}">${dhuRIc(DH_BON[k].ic)}${Math.ceil(DH.bon[k])}s</i>`).join(''); if (bn.dataset.h !== h) { bn.innerHTML = h; bn.dataset.h = h; } }
    // the route you are on
    let tg = el.querySelector('.dh-rtag'); const R2 = ro.route && ro.route.on ? ro.route : null;
    if (!R2) { if (tg) tg.remove(); } else { if (!tg) { tg = document.createElement('div'); tg.className = 'dh-rtag'; el.appendChild(tg); } const t = R2.def.n + ' · ' + Math.max(0, (R2.end - r.dist) / DH_MILE_U).toFixed(2) + ' mi'; if (tg.textContent !== t) tg.textContent = t; }
  }
