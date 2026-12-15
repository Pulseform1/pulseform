  /* ================= SANDBOX HEADQUARTERS: life part 2, the town (residents, facilities, protection, zombie encounters) ================= */
  // residents   one person (hqPerson) per resident from CORE's hqResidents(), with a routine by role and the clock: they sleep
  //             inside their home at night, eat at a restaurant at meal times, work at their role's facility in the day and
  //             spend the rest at the park, the court, the pool, a bench or chatting. Doors: hqDoorOf(u); paths: hqNav.
  //             Only the nearest ones are drawn (at most HQT_MAXV), far ones pose every few frames; the rest only keep timers.
  // hqTalk      a conversation card with personality lines and lines about the town as it is now.
  // hqUse       what a placed facility or activity item does when you walk up and tap it (hqUseLabel: its button text).
  // cars        your own cars (S.cars) parked in the carSlots of garages, dealerships and parking, drawn with the city's
  //             own car shapes (CV.geo from carGeo in 77-actors.js).
  // encounters  with S.hq.set.zombies on, in walk/view mode, a few zombies now and then shamble in from outside the land to
  //             the boundary. They are the city's zombies: makePerson('zombie') looks drawn by the city's own bodyParts()
  //             (77-actors.js) into instance pools that share its geometry and materials, in the headquarters scene.
  //             Protection decor in range reacts in cartoon style and they stagger back and wander off; nothing is hurt.
  const HQT = { on: false, ppl: [], grp: null, t: 0, fr: 0, navN: 0, near: null, prompt: 0, cars: null, carKey: '', carT: 0, z: [], zNext: 0, zp: null, fx: [], prot: null, protKey: '', geo: {}, mat: {}, day: -1, log: [] };
  const HQT_MAXV = 14, HQT_FAR = 420, HQT_CULL = 1100, HQT_WALK = 30;
  const hqtC = () => (typeof HQ_CELL === 'number' ? HQ_CELL : 20);
  const hqtTry = (f, ...a) => { try { return typeof f === 'function' ? f(...a) : undefined; } catch (e) { console.error('[HQ town]', e); } };
  const hqtItem = id => hqlItemOf(id);
  const hqtObj = u => { try { if (typeof hqObj === 'function') return hqObj(u); } catch (e) {} return (hqlHQ().placed || []).find(o => o.u === u) || null; };
  const hqtHalf = () => { try { if (typeof hqLandHalf === 'function') return hqLandHalf() * hqtC(); } catch (e) {} const L = typeof HQ_LAND !== 'undefined' ? HQ_LAND[Math.max(0, (hqlHQ().land || 1) - 1)] : null; return (L ? L.s / 2 : 6) * hqtC(); };
  const hqtSet = () => hqlHQ().set || {};
  function hqtHour() { const t = hqtSet().time; if (t != null && isFinite(t)) return +t; const d = new Date(hqlNow()); return d.getHours() + d.getMinutes() / 60; }
  const hqtNight = () => { const h = hqtHour(); return h >= 22.5 || h < 6.5; };
  const hqtMeal = () => { const h = hqtHour(); return (h >= 7 && h < 8.5) || (h >= 12 && h < 13.5) || (h >= 18 && h < 19.5); };
  const hqtWork = () => { const h = hqtHour(); return h >= 9 && h < 17; };
  const hqtFirst = n => String(n || '').replace(/^(Dr\.|DJ|Big|Professor|Sarge)\s+/, '').split(' ')[0];
  // placed facilities of a kind: [{ o, it }] (CORE's hqFacilities, or the same from the save)
  function hqtFacs(fac) {
    try { if (typeof hqFacilities === 'function') return hqFacilities(fac) || []; } catch (e) {}
    return (hqlHQ().placed || []).map(o => ({ o, it: hqtItem(o.id) })).filter(q => q.it && q.it.fac && (!fac || q.it.fac === fac));
  }
  // a local point of an object (cells, item axes) to world units, and an object's rotation
  const hqtRot = o => (o.r || 0) * Math.PI / 4;
  function hqtLocal(o, lx, lz) { const C = hqtC(), a = hqtRot(o), c = Math.cos(a), s = Math.sin(a); return [o.x * C + (lx * c + lz * s) * C, o.z * C + (-lx * s + lz * c) * C]; }
  const hqtY = o => { try { if (typeof hqBaseY === 'function') return hqBaseY(o) || 0; } catch (e) {} return (o.y || 0) * (typeof HQ_STORY === 'number' ? HQ_STORY : 3) * hqtC(); };
  // a building's entrance (units): WORLD's hqDoorOf, or the front centre (local +Z) just outside the footprint
  function hqtDoor(u) {
    try { if (typeof hqDoorOf === 'function') { const d = hqDoorOf(u); if (d && isFinite(d.x)) return d; } } catch (e) {}
    const o = hqtObj(u), it = o && hqtItem(o.id); if (!o) return null; const [x, z] = hqtLocal(o, 0, (it ? it.d : 2) / 2 + .45); return { x, z, a: hqtRot(o) };
  }
  // a random point inside a footprint (units), kept away from the edges
  function hqtInside(o, k = .6) { const it = hqtItem(o.id) || { w: 2, d: 2 }; return hqtLocal(o, (R() - .5) * it.w * k, (R() - .5) * it.d * k); }
  // NPC spots from WORLD (TEMP FALLBACK until WORLD's hqSpots is in: old furniture by its fn, at the object's centre)
  const HQT_SPOTFN = { seat: 'seat', bed: 'bed', plant: 'plant', tv: 'tv', arcade: 'arcade', pool: 'pool', hoop: 'hoop', cook: 'cook', gym: 'gym', table: 'seat' };
  function hqtSpots(kind) {
    try { if (typeof hqSpots === 'function') return (hqSpots(kind) || []).filter(q => { const o = q.u != null && hqtObj(q.u), it = o && hqtItem(o.id); return !(kind === 'seat' && it && it.bp && it.st >= 1); }); } catch (e) {}
    const fn = HQT_SPOTFN[kind]; if (!fn) return [];
    return (hqlHQ().placed || []).filter(o => { const it = hqtItem(o.id); return it && it.fn === fn; }).map(o => { const [x, z] = hqtLocal(o, 0, 0); return { x, z, y: hqtY(o), a: hqtRot(o), u: o.u }; });
  }
  // a walkable path (units). TEMP FALLBACK until WORLD's hqNav is in: a straight line
  function hqtPath(x0, z0, x1, z1) {
    let p = null; try { if (typeof hqNav === 'function') p = hqNav([x0, z0], [x1, z1]); } catch (e) { p = null; }
    p = Array.isArray(p) && p.length ? p.map(q => [q[0], q[1]]) : []; const l = p[p.length - 1];
    if (!l || hyp(l[0] - x1, l[1] - z1) > 2) p.push([x1, z1]); return p;
  }

  /* ---------- who lives here ---------- */
  const HQT_ROLEFAC = { mechanic: ['garage', 'workshop', 'dealer', 'gas', 'parking'], gardener: ['greenhouse', 'park'], cook: ['restaurant'], doctor: ['hospital'], medic: ['hospital'],
    shopkeeper: ['grocery', 'mall', 'gas'], merchant: ['mall', 'grocery'], athlete: ['court', 'gym', 'pool'], artist: ['museum', 'theater'], collector: ['museum'], dj: ['theater', 'arcade'],
    builder: ['build'], engineer: ['build', 'workshop'], guard: ['patrol'], scavenger: ['wander'], mayor: ['townhall'], resident: ['park'], pilot: ['helipad'], clerk: ['office', 'townhall'], hotelier: ['hotel'] };
  const HQT_ROLEN = { mechanic: 'Mechanic', gardener: 'Gardener', cook: 'Cook', doctor: 'Doctor', medic: 'Doctor', shopkeeper: 'Shopkeeper', merchant: 'Shopkeeper', athlete: 'Athlete', artist: 'Artist',
    collector: 'Curator', dj: 'DJ', builder: 'Builder', engineer: 'Engineer', guard: 'Guard', scavenger: 'Scavenger', resident: 'Resident' };
  // the facilities a resident works at, best first (CORE's role facility, then the others that fit the role)
  const hqtFl = r => [...new Set([r.fac].concat(HQT_ROLEFAC[r.role] || HQT_ROLEFAC[hqtRoleK(r.role)] || []).filter(Boolean))];
  const HQT_FACN = { garage: 'Vehicle Garage', workshop: 'Workshop', dealer: 'Car Dealership', gas: 'Gas Station', parking: 'Parking Garage', greenhouse: 'Greenhouse', park: 'Town Park', restaurant: 'Diner',
    hospital: 'Hospital', grocery: 'Grocery Store', mall: 'Shopping Mall', court: 'Basketball Court', gym: 'Gym', pool: 'Swimming Pool', museum: 'Museum', theater: 'Movie Theater', arcade: 'Arcade',
    townhall: 'Town Hall', helipad: 'Helipad', office: 'Skyscraper', hotel: 'Hotel' };
  const HQT_LINES = {
    mechanic: ['Engines don\'t lie. People do.', 'Bring your ride by. I\'ll make it purr.', 'Grease under the nails means a good day.'],
    gardener: ['Things still grow. That\'s the whole point.', 'Water at dawn, harvest at dusk.', 'A little green makes this place a home.'],
    cook: ['Nobody fights hungry in my town.', 'Secret ingredient? Desperation.', 'Eat first, save the world after.'],
    doctor: ['Drink water. Avoid bites. Doctor\'s orders.', 'Sleep, eat, then go hit something.', 'Your heart rate is fine. Mine is not.'],
    shopkeeper: ['For you? Special price.', 'Money still talks. It just whispers now.', 'Fresh stock today. Fresh-ish.'],
    athlete: ['Twenty more laps, then breakfast.', 'You call that a jump shot?', 'Running from zombies counts as cardio.'],
    artist: ['I painted the sunset. It looked better than the real one.', 'Art is how we remember we\'re alive.', 'This wall needs a mural. Every wall does.'],
    builder: ['Measure twice, cut once, run if it groans.', 'Give me a hammer and I\'ll give you a skyline.', 'Every wall here, I\'ve leaned on.'],
    guard: ['Perimeter is secure. For now.', 'Eyes up.', 'Sandbags. You can never have enough sandbags.'],
    any: ['Nice day for it.', 'Did you hear that?', 'I miss pizza.', 'Quiet out there today.', 'This place feels like home now.', 'Good to see you, boss.'] };
  const HQT_CHAT = ['Nice day for it.', 'Did you hear that?', 'Beans again?', 'I miss pizza.', 'Who left the lights on?', 'Ha! No way.', 'Same old, same old.', 'Pass the wrench?', 'Quiet out there.', 'You hungry?', 'Love the new place.', 'See you at dinner.'];
  const hqtRoleK = r => ({ medic: 'doctor', merchant: 'shopkeeper', engineer: 'builder', collector: 'artist', dj: 'artist' })[r] || r;
  // CORE's residents
  function hqtRoster() {
    let l = []; try { if (typeof hqResidents === 'function') l = hqResidents() || []; } catch (e) { l = []; }
    return l.filter(r => r && r.id);
  }
  const hqtRes = id => hqtRoster().find(r => r.id === id) || null;
  function hqtLines(r) {
    const D = typeof HQ_RESBY !== 'undefined' && HQ_RESBY[r.id] || {}, out = [];
    if (r.line) out.push(r.line); for (const q of r.lines || D.lines || HQT_LINES[hqtRoleK(r.role)] || []) if (!out.includes(q)) out.push(q);
    return out.length ? out : HQT_LINES.any.slice();
  }
  // a resident's workplace now: the nearest placed facility of their role (or null)
  function hqtWorkplace(r, p) {
    const fl = hqtFl(r); let best = null, bd = 1e12; const C = hqtC();
    for (const f of fl) for (const q of hqtFacs(f)) { const d = p ? hyp(q.o.x * C - p.x, q.o.z * C - p.z) : q.o.u; if (d < bd) { bd = d; best = q; } }
    return best;
  }
  const hqtNewest = () => { let b = null; for (const o of hqlHQ().placed || []) if (!b || o.u > b.u) b = o; return b; };

  /* ---------- the people in the scene ---------- */
  function hqtSync() {
    const list = hqtRoster(), keep = [];
    for (const r of list) { let p = HQT.ppl.find(q => q.id === r.id); if (!p) { p = { id: r.id, r, x: 0, z: 0, y: 0, a: R() * 6.28, st: 'new', tm: R(), path: null, pi: 0, job: null, rig: null, anim: 'idle', vis: false, inside: null, fade: 1, say: '', sayT: 0, ph: R() * 9 }; } p.r = r; keep.push(p); }
    for (const p of HQT.ppl) if (!keep.includes(p)) hqtUnrig(p, true);
    HQT.ppl = keep;
  }
  function hqtUnrig(p, all) {
    if (p.bub && all) { p.bub.remove(); p.bub = null; } if (!p.rig) return;
    try { if (p.rig.g.parent) p.rig.g.parent.remove(p.rig.g); const sk = new Set(); p.rig.g.traverse(o => { if (o.isSkinnedMesh && o.skeleton) sk.add(o.skeleton); }); for (const k of sk) k.dispose(); } catch (e) {}
    if (p.fm) { p.fm.dispose(); p.fm = null; } p.rig = null;
  }
  // put someone straight into a sensible place (entering the headquarters, or catching up when not drawn)
  function hqtDrop(p) {
    const r = p.r, home = r.home != null ? hqtObj(r.home) : null;
    if (hqtNight() && home) { const d = hqtDoor(home.u) || { x: 0, z: 0 }; p.x = d.x; p.z = d.z; p.inside = home.u; p.st = 'in'; p.tm = 40 + R() * 60; p.job = { k: 'sleep', u: home.u, lab: 'Sleeping at home' }; return; }
    const wp = hqtWorkplace(r, null), seats = hqtSpots('seat'), C = hqtC(), H = hqtHalf() * .7;
    let at = null; if (wp && hqtWork()) at = hqtDoor(wp.o.u); else if (home) at = hqtDoor(home.u); else if (seats.length) at = seats[Math.floor(R() * seats.length)];
    if (at) { p.x = at.x + (R() - .5) * C * 2; p.z = at.z + (R() - .5) * C * 2; } else { p.x = (R() - .5) * H * 2; p.z = (R() - .5) * H * 2; }
    p.inside = null; p.st = 'idle'; p.tm = .5 + R() * 2; p.job = null;
  }
  // what to do next: { k, u, x, z, enter, anim, dur, lab, pts }
  function hqtPlan(p) {
    const r = p.r, C = hqtC(), home = r.home != null ? hqtObj(r.home) : null, rk = hqtRoleK(r.role), it = o => hqtItem(o.id) || {};
    const go = (k, o, lab, extra) => Object.assign({ k, u: o ? o.u : null, lab }, extra || {});
    if (hqtNight()) {
      if (home) return go('sleep', home, 'Sleeping at home', { enter: 1, dur: 60 + R() * 60 });
      if (rk === 'guard') { const H = hqtHalf() * .85, s = Math.floor(R() * 4), t = (R() - .5) * 2 * H; return go('walk', null, 'On night watch', { x: s < 2 ? t : (s === 2 ? H : -H), z: s < 2 ? (s ? H : -H) : t, anim: 'idle', dur: 8 + R() * 8 }); }
      const seats = hqtSpots('seat'); if (seats.length) { const sp = seats[Math.floor(R() * seats.length)]; return go('sit', null, 'Dozing on a bench (no home yet)', { x: sp.x, z: sp.z, a: sp.a, sy: sp.y, anim: 'sit', dur: 40 + R() * 40 }); }
      return go('walk', null, 'Looking for somewhere to sleep', { x: (R() - .5) * hqtHalf(), z: (R() - .5) * hqtHalf(), anim: 'idle', dur: 10 });
    }
    if (hqtMeal() && (p.ate !== HQT.day + ':' + Math.floor(hqtHour() / 6))) {
      const rs = hqtFacs('restaurant'); if (rs.length) { const q = rs[Math.floor(R() * rs.length)]; p.ate = HQT.day + ':' + Math.floor(hqtHour() / 6); p.ateDay = HQT.day; return go('eat', q.o, 'Eating at the ' + q.it.n, { enter: 1, dur: 25 + R() * 25 }); }
      if (home && R() < .6) { p.ate = HQT.day + ':' + Math.floor(hqtHour() / 6); p.ateDay = HQT.day; return go('eat', home, 'Having a meal at home', { enter: 1, dur: 20 + R() * 20 }); }
    }
    // work: most of the working day at their role's place
    if (hqtWork() && R() < .62) {
      if (rk === 'builder') { const o = hqtNewest(); if (o) { const i = it(o), side = R() < .5 ? 1 : -1, [x, z] = hqtLocal(o, side * ((i.w || 2) / 2 + .6), (R() - .5) * (i.d || 2) * .6); return go('work', o, 'Building near the ' + (i.n || 'new piece'), { x, z, face: o, anim: 'work', dur: 14 + R() * 16 }); } }
      const wp = hqtWorkplace(r, p);
      if (wp) { const f = wp.it.fac, n = wp.it.n;
        if (f === 'park' || f === 'court' || f === 'pool' || f === 'helipad' || !(wp.it.st >= 1)) {
          if (f === 'pool') { const [x, z] = hqtInside(wp.o, .5); return go('swim', wp.o, 'Training in the ' + n, { x, z, anim: 'swim', dur: 18 + R() * 14 }); }
          if (f === 'court') return go('hoops', wp.o, 'Shooting hoops on the ' + n, { dur: 16 + R() * 14 });
          const pl = hqtSpots('plant'); if (rk === 'gardener' && pl.length && R() < .5) { const sp = pl[Math.floor(R() * pl.length)]; return go('work', null, 'Tending the plants', { x: sp.x + 8, z: sp.z + 8, anim: 'water', dur: 14 + R() * 10 }); }
          const [x, z] = hqtInside(wp.o); return go('work', wp.o, 'Working at the ' + n, { x, z, anim: rk === 'gardener' ? 'water' : 'work', dur: 14 + R() * 12 }); }
        if (f === 'garage' || f === 'workshop' || f === 'gas' || f === 'dealer') { const d = hqtDoor(wp.o.u); if (d && R() < .5) return go('work', wp.o, 'Fixing a car at the ' + n, { x: d.x + Math.sin(d.a) * 14, z: d.z + Math.cos(d.a) * 14, a: d.a + Math.PI, anim: 'work', dur: 16 + R() * 12 }); }
        return go('job', wp.o, 'Working at the ' + n, { enter: 1, dur: 40 + R() * 50 }); }
    }
    // free time
    const opts = [], add = (w, f) => opts.push([w, f]);
    const parks = hqtFacs('park'), courts = hqtFacs('court'), pools = hqtFacs('pool'), seats = hqtSpots('seat'), fun = ['gym', 'arcade', 'theater', 'museum', 'mall', 'grocery'].flatMap(hqtFacs);
    if (parks.length) add(3, () => { const q = parks[Math.floor(R() * parks.length)], [x, z] = hqtInside(q.o); return go('walk', q.o, 'Strolling in the ' + q.it.n, { x, z, anim: 'idle', dur: 10 + R() * 12 }); });
    if (courts.length) add(rk === 'athlete' ? 4 : 1.2, () => { const q = courts[Math.floor(R() * courts.length)]; return go('hoops', q.o, 'Shooting hoops', { dur: 14 + R() * 12 }); });
    if (pools.length) add(rk === 'athlete' ? 3 : 1.2, () => { const q = pools[Math.floor(R() * pools.length)], [x, z] = hqtInside(q.o, .5); return go('swim', q.o, 'Swimming in the ' + q.it.n, { x, z, anim: 'swim', dur: 16 + R() * 14 }); });
    if (seats.length) add(2.2, () => { const sp = seats[Math.floor(R() * seats.length)]; if (HQT.ppl.some(q => q !== p && q.job && q.job.k === 'sit' && hyp(q.job.x - sp.x, q.job.z - sp.z) < 4)) return null; return go('sit', null, 'Taking a seat', { x: sp.x, z: sp.z, a: sp.a, sy: sp.y, anim: 'sit', dur: 14 + R() * 18 }); });
    if (fun.length) add(1.6, () => { const q = fun[Math.floor(R() * fun.length)]; return go('visit', q.o, 'At the ' + q.it.n, { enter: 1, dur: 20 + R() * 25 }); });
    if (home) add(1, () => go('home', home, 'At home', { enter: 1, dur: 20 + R() * 30 }));
    add(1.4, () => { const o = HQT.ppl.find(q => q !== p && !q.inside && q.vis !== undefined && q.st === 'do' && !q.with && q.job && q.job.k !== 'swim' && q.job.k !== 'sleep' && hyp(q.x - p.x, q.z - p.z) < 260); if (!o) return null; return go('chat', null, 'Chatting with ' + hqtFirst(o.r.n), { other: o, x: o.x + 16 * Math.sin(o.a), z: o.z + 16 * Math.cos(o.a), anim: 'talk', dur: 9 }); });
    add(1.2, () => { const H = hqtHalf() * .8; return go('walk', null, 'Taking a walk', { x: (R() - .5) * 2 * H, z: (R() - .5) * 2 * H, anim: 'idle', dur: 4 + R() * 6 }); });
    for (let k = 0; k < 4; k++) { let tot = 0; for (const o of opts) tot += o[0]; let x = R() * tot; for (const o of opts) { x -= o[0]; if (x <= 0) { const j = o[1](); if (j) return j; break; } } }
    return go('idle', null, 'Taking a breather', { dur: 3 + R() * 4 });
  }
  // start a job: walk to the door (to enter) or to the spot
  function hqtStart(p, j) {
    p.job = j; p.with = null; let tx = j.x, tz = j.z;
    if (j.enter) { const d = j.u != null ? hqtDoor(j.u) : null; if (!d) { p.st = 'idle'; p.tm = 2; return; } tx = d.x; tz = d.z; }
    if (j.k === 'hoops') { const o = hqtObj(j.u); if (!o) { p.st = 'idle'; p.tm = 2; return; } [tx, tz] = hqtInside(o, .5); }
    if (j.k === 'chat' && j.other) { j.other.with = p; p.with = j.other; j.other.tm = Math.max(j.other.tm, 12); }
    if (!isFinite(tx)) { p.st = 'idle'; p.tm = 2; return; }
    if (p.inside != null) { hqtOut(p); }
    // not drawn or very far: no need to walk the path, just be there
    if (!p.vis && !p.near) { p.x = tx; p.z = tz; hqtArrive(p); return; }
    p.path = hqtPath(p.x, p.z, tx, tz); HQT.navN++; p.pi = 0; p.st = 'walk'; p.anim = j.k === 'hoops' ? 'run' : 'walk';
  }
  function hqtArrive(p) {
    const j = p.job || { k: 'idle', dur: 2 }; p.path = null;
    if (j.enter) { p.st = 'fadeout'; p.fade = 1; return; }
    p.st = 'do'; p.tm = j.dur || 8; p.anim = j.anim || 'idle'; p.y = j.sy || 0;
    if (isFinite(j.a)) p.a = j.a; else if (j.face) { const [fx, fz] = hqtLocal(j.face, 0, 0); p.a = Math.atan2(fx - p.x, fz - p.z); }
    if (j.k === 'chat' && p.with) { const o = p.with; p.a = Math.atan2(o.x - p.x, o.z - p.z); o.a = p.a + Math.PI; o.anim = 'talk'; p.chatT = .3; p.chatI = 0; }
    if (j.k === 'hoops') { p.anim = 'wave'; p.tm = Math.min(p.tm, 1.2); p.hoopLeft = (p.hoopLeft == null ? j.dur : p.hoopLeft) - 3; }
    if (j.k === 'swim') { p.swimT = 0; }
  }
  // out through the door (fade in)
  function hqtOut(p) { const d = p.inside != null ? hqtDoor(p.inside) : null; if (d) { p.x = d.x; p.z = d.z; p.a = d.a; } p.inside = null; p.fade = 0; p.st = 'fadein'; }
  function hqtSay(p, txt, sec) { p.say = txt; p.sayT = sec || 2.6; }

  // the per-frame tick (WORLD's hqWorldStep calls hqLifeStep): cheap decisions for everyone, animation only for the drawn ones
  function hqtStepPeople(dt) {
    const sc = typeof hqWorldScene === 'function' ? hqtTry(hqWorldScene) : null; if (!sc) return;
    if (!HQT.grp) { HQT.grp = new THREE.Group(); HQT.grp.name = 'hqTown'; } if (HQT.grp.parent !== sc) sc.add(HQT.grp);
    if ((HQT.fr % 90) === 0) hqtSync();
    // who is drawn: the nearest to the avatar (walk) or the middle of the land (orbit views)
    const A = typeof hqAvatar === 'object' && hqAvatar ? hqAvatar : null, walk = HQ.mode === 'walk' && A, rx = walk ? A.x : 0, rz = walk ? A.z : 0;
    if (HQT.fr % 10 === 0) { const vis = HQT.ppl.filter(p => p.inside == null).map(p => [p, hyp(p.x - rx, p.z - rz)]).filter(q => q[1] < HQT_CULL).sort((a, b) => a[1] - b[1]).slice(0, HQT_MAXV);
      for (const p of HQT.ppl) { const v = vis.find(q => q[0] === p); p.vis = !!v; p.dist = v ? v[1] : 1e9; } }
    HQT.navN = 0; const C = hqtC(), H = hqtHalf();
    // the time of day changed phase (bedtime, a meal, morning): everyone drops what they're doing, a few at a time
    if (HQT.fr % 30 === 0) { const ph = hqtNight() ? 'n' : hqtMeal() ? 'm' : 'd'; if (HQT.phase && HQT.phase !== ph) for (const p of HQT.ppl) {
      const k = p.job && p.job.k; if (ph === 'n' ? k === 'sleep' : ph === 'm' ? k === 'eat' : k !== 'sleep') continue;
      if (p.st === 'in') p.tm = Math.min(p.tm, R() * 6); else if (p.st === 'walk' || p.st === 'do' || p.st === 'idle') { p.st = 'idle'; p.tm = R() * 6; p.hoopLeft = null; p.y = 0; if (p.anim === 'sit' || p.anim === 'swim') p.anim = 'idle'; } }
      HQT.phase = ph; }
    for (const p of HQT.ppl) {
      if (p.st === 'new') { hqtDrop(p); continue; }
      p.near = p.vis || hyp(p.x - rx, p.z - rz) < HQT_CULL;
      if (p.talkT > 0) { p.talkT -= dt; p.anim = 'talk'; if (A) p.a = Math.atan2(A.x - p.x, A.z - p.z); hqtDraw(p, dt); continue; }
      switch (p.st) {
        case 'walk': {
          const q = p.path && p.path[p.pi]; if (!q) { hqtArrive(p); break; }
          const sp = (p.anim === 'run' ? 62 : HQT_WALK) * dt, dx = q[0] - p.x, dz = q[1] - p.z, d = hyp(dx, dz);
          if (d <= sp) { p.x = q[0]; p.z = q[1]; p.pi++; } else { p.x += dx / d * sp; p.z += dz / d * sp; const ta = Math.atan2(dx, dz); let da = ta - p.a; da = Math.atan2(Math.sin(da), Math.cos(da)); p.a += da * Math.min(1, dt * 10); }
          p.y = 0; break; }
        case 'fadeout': p.fade -= dt * 2.2; if (p.fade <= 0) { p.fade = 0; p.inside = p.job.u; p.st = 'in'; p.tm = p.job.dur || 30; p.anim = 'idle'; if (p.job.k === 'sleep') p.slept = HQT.day; } break;
        case 'fadein': p.fade += dt * 2.2; if (p.fade >= 1) { p.fade = 1; p.st = 'idle'; p.tm = .4; } break;
        case 'in': if ((p.tm -= dt) <= 0) { if (p.job && p.job.k === 'sleep' && hqtNight()) { p.tm = 30; break; } if (!hqtObj(p.inside)) { p.inside = null; hqtDrop(p); break; } hqtOut(p); } break;
        case 'do': {
          const j = p.job || {};
          if (j.k === 'hoops' && (p.tm -= dt) <= 0) { if (p.hoopLeft > 0) { const o = hqtObj(j.u); if (o) { const [x, z] = hqtInside(o, .5); p.path = [[x, z]]; p.pi = 0; p.st = 'walk'; p.anim = 'run'; break; } } p.hoopLeft = null; p.st = 'idle'; p.tm = .2; break; }
          if (j.k === 'swim') { p.swimT += dt; const o = hqtObj(j.u); if (o && p.vis) { const it = hqtItem(o.id) || { w: 4, d: 4 }; const [cx, cz] = hqtLocal(o, 0, 0), rr = Math.min(it.w, it.d) * C * .28, a = p.swimT * .35 + p.ph; p.x = cx + Math.cos(a) * rr; p.z = cz + Math.sin(a) * rr; p.a = Math.atan2(-Math.sin(a), Math.cos(a)); p.y = hqtY(o) + 4; } }
          if (j.k === 'chat' && p.with) { if ((p.chatT -= dt) <= 0) { const s = p.chatI++ % 2 ? p.with : p; hqtSay(s, R() < .4 ? hqtLines(s.r)[Math.floor(R() * hqtLines(s.r).length)] : HQT_CHAT[Math.floor(R() * HQT_CHAT.length)], 2.4); p.chatT = 2.7; } }
          if (j.k === 'walk' && j.anim === 'idle' && R() < dt * .1 && p.vis) p.anim = 'wave';
          if ((p.tm -= dt) <= 0) { if (p.with) { const o = p.with; p.with = null; if (o.with === p) { o.with = null; o.anim = o.job && o.job.anim || 'idle'; } } p.st = 'idle'; p.tm = .3 + R(); p.y = 0; }
          break; }
        default: if ((p.tm -= dt) <= 0) { if (HQT.navN > 3 && p.vis) { p.tm = .1; break; } p.anim = 'idle'; hqtStart(p, hqtPlan(p)); }
      }
      // never outside the land (a land shrink cannot happen, but a bad path could)
      if (p.inside == null && (Math.abs(p.x) > H + 10 || Math.abs(p.z) > H + 10) && !p.arrive) { p.x = cl(p.x, -H, H); p.z = cl(p.z, -H, H); }
      if (p.sayT > 0) p.sayT -= dt; else if (p.st === 'in' || !p.vis) p.say = '';
      if (p.arrive && p.st === 'do') { p.arrive = 0; hqtSay(p, 'Hi everyone! I live here now!', 3.5); p.anim = 'wave'; }
      hqtDraw(p, dt);
    }
    hqtBubbles();
  }
  function hqtDraw(p, dt) {
    const show = p.vis && p.inside == null && HQT.grp;
    if (!show) { if (p.rig) { p.rig.g.visible = false; if (p.fr0 == null) p.fr0 = HQT.fr; if (HQT.fr - p.fr0 > 600) hqtUnrig(p); } return; }
    p.fr0 = null;
    if (!p.rig) { try { if (typeof hqPerson !== 'function') return; p.rig = hqPerson(p.r.look || {}); p.rig.g.userData.npc = p.id; p.rig.g.traverse(o => { o.userData.npc = p.id; }); HQT.grp.add(p.rig.g); } catch (e) { p.rig = null; return; } }
    const g = p.rig.g; g.visible = true; g.position.set(p.x, p.y || 0, p.z); g.rotation.y = p.a;
    // fading in and out of doors: a see-through copy of the shared skin material, only while it lasts
    const f = p.fade == null ? 1 : p.fade, body = g.children[0], ol = g.children[1];
    if (f < 1) { if (!p.fm && body) { p.fm0 = body.material; p.fm = body.material.clone(); p.fm.transparent = true; body.material = p.fm; } if (p.fm) p.fm.opacity = Math.max(0, f); if (ol) ol.visible = false; }
    else if (p.fm) { if (body) body.material = p.fm0; p.fm.dispose(); p.fm = null; if (ol) ol.visible = true; }
    // far ones pose every third frame (cheap), near ones every frame
    if (p.dist > HQT_FAR && (HQT.fr + p.ph * 7 | 0) % 3) return;
    try { p.rig.pose(p.anim, HQT.t + p.ph, p.dist > HQT_FAR ? dt * 3 : dt); } catch (e) {}
  }
  function hqtBubbles() {
    for (const p of HQT.ppl) {
      const on = p.vis && p.inside == null && p.sayT > 0 && p.say && typeof hqScreenOf === 'function' && !HQL.pan;
      if (!on) { if (p.bub) p.bub.style.opacity = 0; continue; }
      if (!p.bub) { hqlCss(); p.bub = document.createElement('div'); p.bub.className = 'hql-bub'; document.body.appendChild(p.bub); }
      if (p.bub.textContent !== p.say) p.bub.textContent = p.say;
      let s = null; try { s = hqScreenOf(p.x, (p.y || 0) + 44, p.z); } catch (e) {}
      if (!s) { p.bub.style.opacity = 0; continue; } const x = Array.isArray(s) ? s[0] : s.x, y = Array.isArray(s) ? s[1] : s.y;
      p.bub.style.opacity = 1; p.bub.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translate(-50%,-100%)`;
    }
  }
  // who is near a point (units). WORLD shows the Talk button itself from hqLifePeople()
  function hqLifeAt(x, z, r = 24) { let b = null, bd = r; for (const p of HQT.ppl) { if (p.inside != null || !p.vis) continue; const d = hyp(p.x - x, p.z - z); if (d < bd) { bd = d; b = p.id; } } return b; }
  function hqLifePeople() { return HQT.ppl.map(p => ({ id: p.id, n: p.r.n, x: p.x, z: p.z, y: p.y || 0, a: p.a, anim: p.anim, inside: p.inside != null, vis: !!p.vis, doing: p.job ? p.job.lab : '' })); }
  // a new resident walks in from the edge of the land, waving
  function hqtArrival(d) {
    const id = d && (d.id || d); hqtSync(); const p = HQT.ppl.find(q => q.id === id); if (!p) return;
    const H = hqtHalf(), s = Math.floor(R() * 4), t = (R() - .5) * H; p.x = s < 2 ? t : (s === 2 ? H + 30 : -H - 30); p.z = s < 2 ? (s ? H + 30 : -H - 30) : t;
    p.inside = null; p.fade = 1; p.arrive = 1; p.vis = true; p.near = true;
    const home = p.r.home != null ? hqtObj(p.r.home) : null, d2 = home ? hqtDoor(home.u) : { x: 0, z: 0 };
    p.job = { k: 'walk', lab: 'Moving in', anim: 'wave', dur: 4 }; p.path = hqtPath(p.x, p.z, d2.x, d2.z); p.path.unshift([cl(p.x, -H + 6, H - 6), cl(p.z, -H + 6, H - 6)]); p.pi = 0; p.st = 'walk'; p.anim = 'walk';
    hqtSay(p, 'Hello! Is this the place?', 3); hqlSnd('win');   // CORE shows the "new resident" note
  }

  /* ================= TALKING ================= */
  function hqtTalkClose() { const d = document.getElementById('hqlDlg'); if (d) d.remove(); }
  // lines about the town as it is now (real data only)
  function hqtContext(r, p) {
    const out = [], C = hqtC(), home = r.home != null ? hqtObj(r.home) : null, hi = home && hqtItem(home.id), wp = hqtWorkplace(r, p), h = hqtHour(), rk = hqtRoleK(r.role);
    const nb = (hqlHQ().placed || []).filter(o => { const i = hqtItem(o.id); return i && i.bp && (!home || o.u !== home.u); }).sort((a, b) => b.u - a.u)[0], ni = nb && hqtItem(nb.id);
    if (ni) out.push(`Love what you did with the ${ni.n.toLowerCase().replace(/^the /, '')}.`);
    if (hi) out.push(`Home sweet ${hi.n.toLowerCase()}. Thanks for the roof.`); else out.push('I could really use a place of my own. Got a spare house?');
    const fl = hqtFl(r);
    if (wp) out.push(`The ${wp.it.n} is my happy place.`); else if (fl[0] && HQT_FACN[fl[0]]) out.push(`Build a ${HQT_FACN[fl[0]]} and I'll run it for you.`);
    else if (fl[0] === 'build') out.push('Keep building. I\'ll keep hammering.');
    if (h < 10) out.push('Morning, boss!'); else if (h >= 21) out.push('Late one, huh? Shouldn\'t you be asleep?');
    const pr = typeof hqPrestige === 'function' ? hqtTry(hqPrestige) : null; if (pr && pr.rank && pr.rank.i > 0) out.push(`${pr.rank.n} already? This town is going places.`);
    const prot = (hqlHQ().placed || []).filter(o => { const i = hqtItem(o.id); return i && (i.prot || i.cat === 'protection'); }).length;
    if (hqtSet().zombies !== false) out.push(prot ? 'Those defences make me sleep easy.' : 'Saw one of them shambling at the fence. Maybe some defences?');
    const se = typeof hqSeason === 'function' ? hqtTry(hqSeason) : null; if (se) { if (se.fest === 'christmas') out.push('Merry Christmas! Even the zombies look festive.'); else if (se.fest === 'halloween') out.push('Halloween in a zombie town. Very meta.'); else if (se.base === 'winter') out.push('Cold one today. Wrap up.'); else if (se.base === 'summer') out.push('Perfect pool weather.'); }
    const n = HQT.ppl.length; if (n > 1) out.push(`${n} of us here now. It's becoming a real town.`);
    return out;
  }
  function hqTalk(id) {
    try {
      hqlCss(); hqtTalkClose(); const r = hqtRes(id) || (HQT.ppl.find(q => q.id === id) || {}).r; if (!r) return false;
      const p = HQT.ppl.find(q => q.id === id), lines = hqtLines(r).concat(hqtContext(r, p)); let i = r.line ? 0 : Math.floor(R() * lines.length);
      const d = document.createElement('div'); d.className = 'hql-dlg u-ui'; d.id = 'hqlDlg'; document.body.appendChild(d);
      const home = r.home != null ? hqtObj(r.home) : null, hi = home && hqtItem(home.id), rn = HQT_ROLEN[r.role] || String(r.role || 'Resident').replace(/^./, c => c.toUpperCase());
      const draw = () => {
        const wp = hqtWorkplace(r, p), doing = p ? (p.inside != null && p.job ? p.job.lab : p.job ? p.job.lab : 'Hanging around') : '';
        d.innerHTML = `<div class="hql-card"><div class="hql-who"><span data-face></span><div style="flex:1;min-width:0"><div class="n">${hqlE(r.n)}</div><span class="u-chip">${hqlE(rn)}</span><div style="margin-top:4px;font:700 12px/1.3 Nunito,sans-serif;color:#a3abb9">${hqlE(r.pers || '')}</div></div><button class="hql-x" data-t="x" style="width:40px;height:40px;background:#2e3340">${hqlIC('close') || 'X'}</button></div>
          <div class="hql-say">${hqlE(lines[i % lines.length])}</div>
          <div class="hql-sec" style="--c:#a6ea5c"><h4>Right now</h4><div>${hqlE(doing || 'Hanging around')}</div></div>
          <div class="hql-sec"><h4>Home</h4><div>${hi ? hqlE(hi.n) : 'No home yet: build a home with room for one more.'}</div></div>
          <div class="hql-sec" style="--c:#4da3ff"><h4>Work</h4><div>${wp ? hqlE(wp.it.n) : hqlE(HQT_FACN[hqtFl(r)[0]] ? 'Waiting for a ' + HQT_FACN[hqtFl(r)[0]] : 'Helps out around town')}</div>${wp && hqUseLabel(wp.o.u) ? `<button class="u-btn pri" data-t="use">${hqlE(hqUseLabel(wp.o.u).toUpperCase())}</button>` : ''}</div>
          <div class="hql-row"><button class="u-btn" data-t="more">TALK MORE</button><button class="u-btn pri" data-t="x">BYE</button></div></div>`;
        d.querySelector('[data-face]').appendChild(hqlFace(r.look, 64));
      };
      d.onclick = e => {
        if (e.target === d) { hqtTalkClose(); return; } const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t; hqlSnd('tap');
        if (t === 'x') { hqtTalkClose(); return; }
        if (t === 'more') { i++; hqlTrack('talk'); }
        if (t === 'use') { const wp = hqtWorkplace(r, p); hqtTalkClose(); if (wp) hqUse(wp.o.u); return; }
        draw();
      };
      draw(); hqlTrack('talk'); if (p) { p.talkT = 5; if (p.st === 'walk') { p.st = 'idle'; p.tm = 5.5; } } return true;
    } catch (e) { console.error('[HQ town] talk', e); return false; }
  }

  /* ================= FACILITIES: what a placed thing does when you use it ================= */
  // [label, icon, run(u, o, it)] by item.fac, then by old furniture fn
  const HQT_FAC = {
    garage: ['Open garage', 'garage', u => hqtGarage(u)], dealer: ['Your cars', 'car', u => hqtGarage(u)], parking: ['Your cars', 'car', u => hqtGarage(u)],
    court: ['Shoot hoops', 'target', u => hqActivity('hoops', { u })], arcade: ['Play arcade', 'star', u => hqActivity('arcade', { u })],
    greenhouse: ['Tend the garden', 'gift', u => hqActivity('garden', { u })], museum: ['Visit the museum', 'trophy', u => hqtMuseum(u)],
    townhall: ['Town stats', 'chart', u => hqActivity('stats', { u })], theater: ['Watch a movie', 'play', u => hqActivity('movie', { u })],
    pool: ['Swim or play pool', 'wind', u => hqtPoolPick(u)], gym: ['Work out', 'bolt', u => hqActivity('gym', { u })],
    restaurant: ['See the menu', 'book', u => hqtRestaurant(u)], workshop: ['Paint shop', 'gear', u => hqtPaint(u)],
    hotel: ['Hotel guests', 'user', u => hqtPlace(u, 'hotel')], hospital: ['Residents\' wellbeing', 'help', u => hqtWell(u)],
    home: ['Who lives here', 'user', u => hqtPlace(u, 'home')], office: ['Who works here', 'user', u => hqtPlace(u)], grocery: ['Look inside', 'cart', u => hqtPlace(u)],
    mall: ['Look inside', 'cart', u => hqtPlace(u)], gas: ['Look inside', 'car', u => hqtPlace(u)], park: ['Who is in the park', 'user', u => hqtPlace(u)], helipad: ['Look around', 'compass', u => hqtPlace(u)] };
  const HQT_FN = { tv: ['Watch TV', 'play', u => hqActivity('tv', { u })], arcade: ['Play', 'star', (u, o) => hqActivity(o.id, { u })], pool: ['Play pool', 'target', u => hqActivity('pool', { u })],
    hoop: ['Shoot hoops', 'target', u => hqActivity('hoops', { u })], music: ['Jukebox', 'music', u => hqActivity('music', { u })], plant: ['Tend the garden', 'gift', u => hqActivity('garden', { u })],
    gym: ['Work out', 'bolt', u => hqActivity('gym', { u })], case: ['Collection', 'trophy', u => hqtMuseum(u)] };
  const HQT_ID = { parking_lot: HQT_FAC.parking, parking_space: HQT_FAC.parking, parking_ev: HQT_FAC.parking, x_cinema: HQT_FAC.theater, s_tikibar: HQT_FAC.restaurant, x_bar: HQT_FAC.restaurant, v_foodtruck: HQT_FAC.restaurant, x_hottub: HQT_FAC.pool };
  function hqtUseOf(u) { const o = hqtObj(u), it = o && hqtItem(o.id); if (!it) return null; const d = HQT_ID[it.id] || (it.fac && HQT_FAC[it.fac]) || (it.fn && HQT_FN[it.fn]); return d ? { d, o, it } : null; }
  function hqUseLabel(u) { const q = hqtUseOf(u); return q ? q.d[0] : null; }
  function hqUse(u) {
    const q = hqtUseOf(u); if (!q) return false;
    try { hqtTalkClose(); hqlSnd('tap'); q.d[2](u, q.o, q.it); hqlTrack('use', 1, { fac: q.it.fac || q.it.fn, id: q.it.id }); return true; } catch (e) { console.error('[HQ town] use', e); return false; }
  }
  const hqtUseIcon = u => { const q = hqtUseOf(u); return q ? q.d[1] : null; };

  // a panel in the activities' look (96): title, subtitle, body html, click handler
  function hqtPanel(title, sub, cab, html, click) {
    const p = hqlShell(title, sub, cab, 1), body = document.createElement('div'); body.className = 'hql-body'; p.appendChild(body);
    const set = h => { body.innerHTML = h; }; set(typeof html === 'function' ? html() : html);
    body.onclick = e => { const b = e.target.closest('[data-a]'); if (!b || !click) return; hqlSnd('tap'); const r = click(b.dataset.a, b); if (r !== false && typeof html === 'function') set(html()); };
    return p;
  }
  const hqtSec = (t, inner, c) => `<div class="hql-sec"${c ? ` style="--c:${c}"` : ''}><h4>${hqlE(t)}</h4><div>${inner}</div></div>`;
  const hqtWho = (list, empty, btn = 1) => list.length ? list.map(p => `<div style="display:flex;align-items:center;gap:8px;margin:4px 0"><b style="flex:1;color:#fff">${hqlE(p.r ? p.r.n : p.n)}</b><span style="color:#a3abb9">${hqlE(p.lab || '')}</span>${btn ? `<button class="u-btn" style="padding:4px 10px;font-size:13px" data-a="talk:${hqlE(p.id)}">TALK</button>` : ''}</div>`).join('') : `<span style="color:#a3abb9">${hqlE(empty)}</span>`;
  const hqtTalkAct = a => { if (a.startsWith('talk:')) { hqlClose(); hqTalk(a.slice(5)); return false; } };
  // who is inside / working at / living in a placed building, from the live town
  function hqtAt(u) {
    const ppl = HQT.ppl.length ? HQT.ppl : hqtRoster().map(r => ({ id: r.id, r }));
    return { ppl, inside: ppl.filter(p => p.inside === u || (p.job && p.job.u === u && p.st === 'do')).map(p => Object.assign({ lab: p.job ? p.job.lab.replace(/ at the .*| in the .*/, '') : '' }, p)),
      live: ppl.filter(p => p.r && p.r.home === u).map(p => Object.assign({ lab: HQT_ROLEN[p.r.role] || '' }, p)) };
  }
  // garage, dealership and parking: the UI's garage panel (set ride, drive out); a small one of our own until it is in
  function hqtGarage(u) {
    hqtCarsBuild(true);
    if (typeof hqPanel === 'function') { hqtTry(hqPanel, 'garage', u); return; }
    const list = hqtCarList();
    hqtPanel('Garage', 'Your own cars, parked here', '#1f2a36', () => list.length ? list.map(t => `<div class="hql-sec"><h4>${hqlE(CARS[t].name)}${S.ride === t ? ' · YOUR RIDE' : ''}</h4><div class="hql-row" style="justify-content:flex-start;margin-top:4px">${S.ride === t ? '' : `<button class="u-btn" data-a="ride:${t}">SET AS RIDE</button>`}<button class="u-btn pri" data-a="out:${t}">DRIVE OUT</button></div></div>`).join('') : hqtSec('No cars yet', 'Buy one at the dealer in the city, or find a rare one hidden in the districts.'),
      a => { const [k, t] = a.split(':'); if (k === 'ride' && S.cars.includes(t)) { S.ride = t; hqlSave(); hqtCarsBuild(true); } if (k === 'out') { hqlClose(); hqtTry(typeof hqDriveOut === 'function' && hqDriveOut, t); return false; } });
  }
  // the museum: the city's collection book (collectibles, secret places, rare cars, easter eggs) with locked slots
  function hqtMuseum() {
    const ok = typeof DISTS !== 'undefined' && S && S.col;
    hqtPanel('Museum', 'Everything you have found in the dead city', '#2a2230', () => {
      if (!ok) return hqtSec('Closed', 'The collection book is not available.');
      const items = S.col.items || {}, secs = S.col.secrets || {}, eggs = typeof ACH !== 'undefined' ? ACH.filter(a => a.secret) : [], eggN = eggs.filter(a => S.ach && S.ach[a.id]).length;
      const rares = typeof VEHX !== 'undefined' ? VEHX.filter(v => v.rare) : [], rN = rares.filter(v => S.cars.includes(v.id)).length, tot = Object.keys(items).length + Object.keys(secs).length;
      let h = `<div class="hql-row" style="justify-content:flex-start;margin:0 0 8px"><span class="u-chip">FOUND ${tot}/${DISTS.length * 12}</span><span class="u-chip">RARE CARS ${rN}/${rares.length}</span><span class="u-chip">EASTER EGGS ${eggN}/${eggs.length}</span></div>`;
      for (const d of DISTS) {
        const lk = d.lvl > (S.lvl || 1), nm = typeof SECRET_NAMES !== 'undefined' ? SECRET_NAMES[d.id] || [] : [], rare = typeof RARE_AT !== 'undefined' ? RARE_AT[d.id] : null;
        const slots = Array.from({ length: 10 }, (_, i) => { const f = items[d.id + ':' + i]; return `<i title="${f ? hqlE(d.item) : 'Not found yet'}" style="display:inline-grid;place-items:center;width:24px;height:24px;margin:2px;border-radius:7px;border:2px solid #0e1014;font:900 12px Nunito;font-style:normal;background:${f ? d.col : '#2e3340'};color:${f ? '#0e1014' : '#6c7484'}">${f ? '★' : '?'}</i>`; }).join('');
        const sc = [0, 1].map(i => secs[d.id + ':' + i] ? `<b style="color:#b98cff">${hqlE((nm[i] || ['Secret place'])[0])}</b>` : '???').join(' · ');
        h += `<div class="hql-sec" style="--c:${d.col};${lk ? 'opacity:.55' : ''}"><h4>${hqlE(d.name)}${lk ? ' · opens at level ' + d.lvl : ''}</h4><div>${hqlE(d.item)}: ${Array.from({ length: 10 }, (_, i) => items[d.id + ':' + i]).filter(Boolean).length}/10</div><div>${slots}</div><div>Secret places: ${sc}</div>${rare && typeof CARS !== 'undefined' && CARS[rare] ? `<div>Rare car: ${S.cars.includes(rare) ? '<b style="color:#ffb020">' + hqlE(CARS[rare].name) + '</b>' : '???'}</div>` : ''}</div>`;
      }
      h += `<div class="hql-sec" style="--c:#b98cff"><h4>Easter eggs</h4><div>${eggs.map(a => S.ach && S.ach[a.id] ? `<b style="color:#fff">${hqlE(a.name)}</b>` : '???').join(' · ') || 'None'}</div></div>`;
      const an = typeof ACH !== 'undefined' ? ACH.filter(a => !a.secret && S.ach && S.ach[a.id]) : [];
      h += `<div class="hql-sec" style="--c:#ffc531"><h4>Trophy hall · ${an.length}/${typeof ACH !== 'undefined' ? ACH.filter(a => !a.secret).length : 0} achievements</h4><div>${an.slice(-12).reverse().map(a => hqlE(a.name)).join(' · ') || 'No trophies yet: play the city to earn achievements.'}</div></div>`;
      return h;
    });
    hqlTrack('museum');
  }
  // the restaurant: today's menu and who is eating there right now
  const HQT_DISH = ['Bean Chili', 'Rooftop Tomato Soup', 'Scrap-Iron Skillet Hash', 'Canned Peach Cobbler', 'Garden Herb Omelette', 'Smoky Roadside Burgers', 'Sunflower Seed Bread', 'Bamboo Stir-Fry',
    'Glow Shroom Risotto (it glows)', 'Grilled Corn on the Cob', 'Mystery Meat Pie (do not ask)', 'Big Lou\'s Famous Pancakes', 'Cold Brew Coffee', 'Lemonade from Real Lemons'];
  function hqtRestaurant(u) {
    const o = hqtObj(u), it = o && hqtItem(o.id), day = hqlDay();
    hqtPanel(it ? it.n : 'Restaurant', 'Open 7:00 to 22:00 · meals at 7, 12 and 18', '#3a2414', () => {
      const m = [0, 1, 2, 3].map(i => HQT_DISH[(day * 7 + (u || 0) * 3 + i * 5) % HQT_DISH.length]), at = hqtAt(u), h = hqtHour(), open = h >= 7 && h < 22;
      const cook = at.ppl.find(p => p.r && hqtRoleK(p.r.role) === 'cook'), ate = hqlA().meal === day;
      return hqtSec("Today's menu", m.map(s => '· ' + hqlE(s)).join('<br>'), '#ffc531')
        + hqtSec('In the kitchen', cook ? `<b style="color:#fff">${hqlE(cook.r.n)}</b>${cook.inside === u || (cook.job && cook.job.u === u) ? ' is cooking right now.' : ' cooks here.'}` : 'No cook lives in town yet: the menu is self-service.')
        + hqtSec('Eating here now', hqtWho(at.inside, open ? 'Nobody right now. Meal times get busy.' : 'Closed for the night.'), '#a6ea5c')
        + `<div class="hql-row"><button class="u-btn ${ate || !open ? 'off' : 'pri'}" data-a="eat" ${ate || !open ? 'disabled' : ''}>${ate ? 'YOU ATE TODAY' : open ? 'GRAB A BITE (+XP)' : 'CLOSED'}</button></div>`;
    }, a => { if (a === 'eat' && hqlA().meal !== day) { hqlA().meal = day; const xp = hqlXP(30); hqlSave(); hqlSnd('coin'); hqlToast(xp ? `Delicious! +${xp} XP` : 'Delicious!', 'coin'); hqlTrack('meal'); } return hqtTalkAct(a); });
  }
  // any building: who lives here, who is inside, who works here
  function hqtPlace(u, kind) {
    const o = hqtObj(u), it = o && hqtItem(o.id) || { n: 'Building' };
    hqtPanel(it.n, kind === 'hotel' ? 'Guests and who is in right now' : kind === 'home' ? 'Home for ' + (it.cap || 0) + ' resident' + (it.cap === 1 ? '' : 's') : 'Who is here right now', '#1f2a36', () => {
      const at = hqtAt(u), wk = at.ppl.filter(p => p.r && hqtFl(p.r).includes(it.fac)).map(p => Object.assign({ lab: HQT_ROLEN[p.r.role] || '' }, p));
      let h = '';
      if (it.cap) h += hqtSec(kind === 'hotel' ? `Guests (${at.live.length}/${it.cap})` : `Lives here (${at.live.length}/${it.cap})`, hqtWho(at.live, 'Nobody yet. New residents move in when there is a free home.'), '#a6ea5c');
      h += hqtSec(it.st ? 'Inside now' : 'Here now', hqtWho(at.inside, 'Nobody right now.'));
      if (wk.length) h += hqtSec('Works here', hqtWho(wk, ''), '#4da3ff');
      return h;
    }, hqtTalkAct);
  }
  // the hospital: how everyone is doing (home, work, meals and sleep today: the town's live state)
  function hqtWell() {
    hqtPanel('Hospital', 'Residents\' wellbeing', '#1a2a30', () => {
      const ppl = HQT.ppl; if (!ppl.length) return hqtSec('No patients', 'Nobody lives in town yet. Build a home and residents will move in.');
      return ppl.map(p => { const r = p.r, home = r.home != null && hqtObj(r.home), wp = hqtWorkplace(r, p), fl = hqtFl(r), needW = fl.length && !['wander', 'patrol', 'build'].includes(fl[0]);
        const ck = [['Home', !!home], ['Work', !needW || !!wp], ['Ate today', p.ateDay === HQT.day], ['Slept well', p.slept === HQT.day || p.slept === HQT.day - 1]], n = ck.filter(c => c[1]).length;
        const mood = ['Miserable', 'Low', 'Okay', 'Good', 'Great'][n];
        return `<div class="hql-sec" style="--c:${['#ff5a4a', '#ff8a3d', '#ffc531', '#a6ea5c', '#4dfcff'][n]}"><h4>${hqlE(r.n)} · ${mood}</h4><div>${ck.map(c => `<span class="u-chip" style="margin:2px;opacity:${c[1] ? 1 : .5}">${c[1] ? '✓' : '✗'} ${c[0]}</span>`).join('')}</div><div style="color:#a3abb9">${hqlE(p.job ? p.job.lab : '')}</div></div>`; }).join('');
    });
  }
  // the pool: swim laps, or a game of pool
  function hqtPoolPick(u) {
    hqtPanel('Swimming Pool', 'Take a dip or rack them up', '#14303a', `<div class="hql-songs"><button class="hql-song" data-a="swim">${hqlIC('wind')}<span>Swim laps<small>Best: ${hqlA().swim || 0} laps</small></span></button><button class="hql-song" data-a="pool">${hqlIC('target')}<span>Play pool<small>${hqlA().pool || 0} wins</small></span></button></div>`,
      a => { hqActivity(a, { u }); return false; });
  }
  // the workshop's paint shop: recolour your cars with paints you already own (factory colours, paints you bought
  // for any car in the garage, earned seasonal paints), free. New paints and mods are in the city garage.
  function hqtPaint() {
    const own = typeof CARS !== 'undefined' && S && S.cars ? S.cars.filter(c => CARS[c]) : []; let sel = own.includes(S && S.ride) ? S.ride : own[0];
    const paints = t => { const out = [], add = (c, n) => { if (c && !out.some(q => q.c === c)) out.push({ c, n }); }, PN = c => (typeof PAINTS !== 'undefined' && PAINTS.find(p => p.c === c) || {}).n;
      for (const c of CARS[t].cols || []) add(c, PN(c) || 'Factory'); for (const k in (S.veh && S.veh.paint) || {}) add(S.veh.paint[k], PN(S.veh.paint[k]) || 'Custom');
      if (typeof PAINTS !== 'undefined') for (const p of PAINTS) if (p.sea && typeof seaPaintLock === 'function' && !seaPaintLock(p)) add(p.c, p.n); return out; };
    hqtPanel('Paint Shop', 'Recolour your cars with paints you own, free', '#2a2436', () => {
      if (!sel) return hqtSec('No cars yet', 'Buy one at the dealer in the city first.');
      const cur = (S.veh.paint || {})[sel] || CARS[sel].cols[0];
      return `<div class="hql-row" style="justify-content:flex-start;margin:0 0 8px">${own.map(t => `<button class="u-btn${t === sel ? ' pri' : ''}" data-a="car:${t}">${hqlE(CARS[t].name)}</button>`).join('')}</div>`
        + hqtSec(CARS[sel].name, `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">${paints(sel).map(p => `<button data-a="paint:${p.c}" title="${hqlE(p.n)}" aria-label="${hqlE(p.n)}" style="width:46px;height:46px;border-radius:12px;border:3px solid ${p.c === cur ? '#ffd23f' : '#0e1014'};background:${p.c};box-shadow:${p.c === cur ? '0 0 0 3px #0e1014' : 'none'};cursor:pointer"></button>`).join('')}</div><div style="margin-top:6px">Now: <b style="color:#fff">${hqlE((paints(sel).find(p => p.c === cur) || { n: 'Custom' }).n)}</b></div>`, '#ff8a3d')
        + `<div class="hql-row"><button class="u-btn" data-a="more">MORE PAINTS & MODS (CITY GARAGE)</button></div>`;
    }, a => {
      const [k, v] = a.split(/:(.*)/); if (k === 'car' && own.includes(v)) sel = v;
      else if (k === 'paint' && sel && paints(sel).some(p => p.c === v)) { S.veh.paint[sel] = v; hqlSave(); try { SFX('spray'); } catch (e) {} hqlTrack('paint'); hqtCarsBuild(true); }
      else if (k === 'more') { hqlClose(); try { garSel = sel; } catch (e) {} if (typeof openMeta === 'function') hqtTry(openMeta, 'garage', document.getElementById('hqUi') ? 'hqUi' : 'sTitle'); return false; }
    });
  }

  /* ---------- two small games for the pool and the gym (in the activities' frame, 96) ---------- */
  // swim laps: tap left, right, left... in rhythm; the same side twice splashes and slows you. 40 seconds.
  function hqtSwim() {
    const G = { W: 360, H: 640, name: 'swim', title: 'Swim Laps', sub: 'Pool · 40 seconds', cab: '#14303a', hint: 'Tap the left and right side in turn to stroke. Keep a rhythm: the same side twice splashes.', ev: 'swim', pops: [], sLabel: 'LAPS', hLabel: 'TIME' };
    G.getBest = () => hqlA().swim || 0; G.setBest = v => { hqlA().swim = v; }; G.hud = () => Math.ceil(Math.max(0, G.time)) + 's';
    G.init = () => Object.assign(G, { score: 0, time: 40, v: 0, y: 0, dir: 1, last: 0, over: false, t: 0, pops: [], arm: 0, spl: 0, n: 0 });
    G.step = h => { G.t += h; G.time -= h; if (G.time <= 0) { G.time = 0; G.over = true; return; } G.v = Math.max(0, G.v - h * (40 + G.v * .9)); G.y += G.v * h * G.dir; G.arm += h * (2 + G.v / 30); G.spl = Math.max(0, G.spl - h * 2);
      if (G.y > 480 || G.y < 0) { G.y = cl(G.y, 0, 480); G.dir = -G.dir; G.score++; hqlPop(G, 180, 300, 'LAP ' + G.score + '!', '#ffd23f', true); hqlSnd('score'); } };
    G.down = x => { const s = x < 180 ? 1 : 2; if (s === G.last) { G.v *= .45; G.spl = 1; hqlSnd('water', .5); hqlPop(G, x, 360, 'SPLASH!', '#8fd8ff'); } else { G.v = Math.min(260, G.v + 55); G.n++; hqlSnd('water', .25); } G.last = s; };
    G.key = (c, on) => { if (!on) return false; if (c === 'ArrowLeft' || c === 'KeyA') G.down(60); else if (c === 'ArrowRight' || c === 'KeyD') G.down(300); else return false; };
    G.draw = g => {
      g.fillStyle = '#1b8fc0'; g.fillRect(0, 0, 360, 640); g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 14; i++) { const y = (i * 50 + G.t * 30) % 640; g.fillRect(0, y, 360, 3); }
      for (const x of [60, 300]) { g.fillStyle = '#e8383d'; for (let y = 60; y < 600; y += 24) { hqlO(g, x, y, 6); g.fill(); g.fillStyle = g.fillStyle === '#e8383d' ? '#ffffff' : '#e8383d'; } }
      g.fillStyle = '#0e4a6a'; g.fillRect(170, 60, 20, 520); g.fillStyle = '#d8d2c4'; g.fillRect(0, 0, 360, 56); g.fillRect(0, 584, 360, 56);
      const py = 560 - G.y, k = G.dir > 0 ? -1 : 1; g.save(); g.translate(180, py); if (k > 0) g.rotate(Math.PI);
      if (G.spl) { g.fillStyle = `rgba(255,255,255,${G.spl * .7})`; hqlO(g, 0, 0, 30 + (1 - G.spl) * 20); g.fill(); }
      g.fillStyle = '#e8b48a'; hqlK(g, 3); const a = Math.sin(G.arm * 3); g.beginPath(); g.ellipse(-16, -6 + a * 14, 5, 14, .4, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(16, -6 - a * 14, 5, 14, -.4, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#e8383d'; g.beginPath(); g.ellipse(0, 10, 11, 20, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffd23f'; hqlO(g, 0, -14, 10); g.fill(); g.stroke(); g.restore();
      g.globalAlpha = .25; hqlTxt(g, 'L', 60, 610, 26, '#fff', 'center', 0); hqlTxt(g, 'R', 300, 610, 26, '#fff', 'center', 0); g.globalAlpha = 1;
      if (!G.n) hqlTxt(g, 'TAP LEFT, THEN RIGHT', 180, 320, 24, '#fff'); hqlPops(g, G);
    };
    G.result = () => ({ title: 'TIME!', score: G.score, show: G.score + ' laps', lines: [`${G.n} strokes`], xp: 6 + G.score * 2 });
    return G;
  }
  // the gym: tap fast to push the bar up; gravity pulls it back. A rep counts at the top. 30 seconds.
  function hqtGym() {
    const G = { W: 360, H: 640, name: 'gym', title: 'Bench Press', sub: 'Gym · 30 seconds', cab: '#2a2a1c', hint: 'Tap anywhere, fast, to push the bar all the way up. Each full lift is a rep.', ev: 'gym', pops: [], sLabel: 'REPS', hLabel: 'TIME' };
    G.getBest = () => hqlA().gym || 0; G.setBest = v => { hqlA().gym = v; }; G.hud = () => Math.ceil(Math.max(0, G.time)) + 's';
    G.init = () => Object.assign(G, { score: 0, time: 30, h: 0, v: 0, up: 1, over: false, t: 0, pops: [], taps: 0 });
    G.step = d => { G.t += d; G.time -= d; if (G.time <= 0) { G.time = 0; G.over = true; return; } G.v -= 2.4 * d; G.h = cl(G.h + G.v * d, 0, 1); if (G.h <= 0) { G.v = 0; G.up = 1; }
      if (G.up && G.h >= 1) { G.up = 0; G.score++; G.v = -1.5; hqlPop(G, 180, 150, 'REP ' + G.score, '#ffd23f', true); hqlSnd('score'); } };
    G.down = () => { G.v = Math.max(G.v, 0) + .55; G.taps++; hqlSnd('tap', .4); };
    G.key = (c, on) => { if (on && (c === 'Space' || c === 'Enter')) G.down(); else return false; };
    G.draw = g => {
      g.fillStyle = '#3a3428'; g.fillRect(0, 0, 360, 640); g.fillStyle = '#4a4436'; for (let i = 0; i < 8; i++) g.fillRect(i * 48, 0, 24, 640);
      g.fillStyle = '#2a2a30'; hqlRR(g, 90, 420, 180, 40, 10); g.fill(); g.fillRect(110, 460, 14, 120); g.fillRect(236, 460, 14, 120);
      g.fillStyle = '#8f98a6'; g.fillRect(70, 200, 10, 260); g.fillRect(280, 200, 10, 260);
      const by = 400 - G.h * 190, ex = G.h; hqlK(g, 3);
      g.fillStyle = '#e8b48a'; g.beginPath(); g.ellipse(180, 440, 40, 18, 0, 0, 7); g.fill(); g.stroke(); hqlO(g, 180, 400 + 30, 0);
      g.strokeStyle = '#e8b48a'; g.lineWidth = 12; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(180 + s * 36, 440); g.lineTo(180 + s * (60 + ex * 8), (440 + by) / 2 + 20 * (1 - ex)); g.lineTo(180 + s * 70, by); g.stroke(); }
      g.lineCap = 'butt'; g.fillStyle = '#cfd5df'; g.fillRect(40, by - 5, 280, 10); g.fillStyle = '#14161c'; for (const x of [44, 290]) { hqlRR(g, x, by - 38, 26, 76, 6); g.fill(); }
      g.fillStyle = '#0e1014'; g.fillRect(320, 210, 16, 200); g.fillStyle = G.h > .85 ? '#a6ea5c' : '#ffc531'; g.fillRect(322, 408 - G.h * 196, 12, G.h * 196);
      if (!G.taps) hqlTxt(g, 'TAP TAP TAP!', 180, 120, 30, '#fff'); hqlPops(g, G);
    };
    G.result = () => ({ title: 'TIME!', score: G.score, show: G.score + ' reps', lines: [`${G.taps} taps`], xp: 6 + G.score });
    return G;
  }

  /* ================= YOUR CARS in garages, dealerships and parking (the city's own car shapes) ================= */
  function hqtCarList() {
    if (typeof CARS === 'undefined' || !S) return []; const own = [...new Set((S.ride ? [S.ride] : []).concat(S.cars || []))].filter(c => CARS[c]); return own;
  }
  const HQT_SLOTS = {};
  // the car spots of a model (MODELS' userData.carSlots, local units); without them: side by side across the footprint
  function hqtSlotsOf(id) {
    if (HQT_SLOTS[id]) return HQT_SLOTS[id]; let s = null;
    try { if (typeof hqModel === 'function') { const m = hqModel(id, 0); s = m && m.userData && Array.isArray(m.userData.carSlots) && m.userData.carSlots.length ? m.userData.carSlots.map(q => ({ x: +q.x || 0, z: +q.z || 0, a: +q.a || 0, y: +q.y || 0 })) : null; } } catch (e) { s = null; }
    if (!s) { const it = hqtItem(id) || { w: 4, d: 4 }, W = it.w * hqtC(), n = Math.max(1, Math.min(8, Math.floor(W / 58))); s = []; for (let i = 0; i < n; i++) s.push({ x: (i - (n - 1) / 2) * W / n, z: 0, a: 0, y: 0 }); }
    return (HQT_SLOTS[id] = s);
  }
  function hqtCarMat(k, c) { const key = k + c; return HQT.mat[key] || (HQT.mat[key] = k === 'p' ? toon(col(c)) : toon(0xffffff, { vertexColors: true })); }
  function hqtCarsBuild(force) {
    if (!HQT.grp || typeof CV === 'undefined' || !CV || !CV.geo) return;
    const facs = (hqlHQ().placed || []).map(o => ({ o, it: hqtItem(o.id) })).filter(q => q.it && (['garage', 'dealer', 'parking'].includes(q.it.fac) || (q.it.cat === 'property' && q.it.sub === 'park'))).sort((a, b) => a.o.u - b.o.u), list = hqtCarList(), veh = S.veh || { paint: {}, mods: {} };
    const key = facs.map(q => [q.o.u, q.o.x, q.o.z, q.o.r, q.o.y].join(',')).join(';') + '|' + list.map(t => t + (veh.paint[t] || '') + (veh.mods && veh.mods[t] || []).join('.')).join(',');
    if (!force && key === HQT.carKey) return; HQT.carKey = key;
    if (HQT.cars) { HQT.cars.parent && HQT.cars.parent.remove(HQT.cars); HQT.cars.traverse(o => { if (o.userData.own) o.geometry.dispose(); }); }
    const g = HQT.cars = new THREE.Group(); g.name = 'hqTownCars'; HQT.grp.add(g); let i = 0;
    for (const q of facs) for (const s of hqtSlotsOf(q.o.id)) {
      if (i >= list.length) break; const t = list[i++], d = CARS[t], G = CV.geo[t]; if (!d || !G) continue;
      const a = hqtRot(q.o), c = Math.cos(a), sn = Math.sin(a), x = q.o.x * hqtC() + s.x * c + s.z * sn, z = q.o.z * hqtC() - s.x * sn + s.z * c;
      const car = new THREE.Group(); car.position.set(x, hqtY(q.o) + (s.y || 0), z); car.rotation.y = a + s.a - (q.it.cat === 'property' ? 0 : Math.PI / 2); car.userData.car = t;
      car.add(new THREE.Mesh(G.paint, hqtCarMat('p', veh.paint[t] || d.cols[0])), new THREE.Mesh(G.trim, hqtCarMat('t', '')));
      const ol = new THREE.Mesh(G.ol || G.paint, CV.ol); ol.position.y = -.6; ol.scale.set(1 + 2.2 / d.len, 1 + 2.2 / (d.x3 ? Math.max(24, G.h) : 24), 1 + 2.2 / d.wid); car.add(ol);
      if (d.len > 76) car.scale.setScalar(76 / d.len);   // a bus or a semi is shrunk to fit a parking bay (a model of it, like the car statue)
      const mods = (veh.mods && veh.mods[t] || []).filter(m => m !== 'glow');
      if (mods.length && typeof GB === 'function' && typeof carMod === 'function') { try { const Tm = new GB(); for (const id of mods) carMod(Tm, d, id, G.roofY, G.lift || 0); if (Tm.p.length) { const m = new THREE.Mesh(Tm.build(), hqtCarMat('t', 'm')); m.userData.own = 1; car.add(m); } } catch (e) {} }
      g.add(car);
    }
  }

  /* ================= PROTECTION DECOR: cartoon reactions (nothing is ever hurt) ================= */
  // kind, range (cells), deter: it scares zombies off (the others only watch: turn, spin, light them up)
  const HQT_PROT = { p_turret: ['turret', 9, 1], p_turret2: ['turret', 11, 1], p_flame: ['flame', 5, 1], p_barrier: ['barrier', 4, 1], p_repel: ['repel', 8, 1], p_sonic: ['sonic', 8, 1],
    p_alarm: ['alarm', 10, 0], p_camera: ['camera', 10, 0], p_tesla: ['tesla', 7, 1], p_searchlight: ['search', 12, 0], p_tower: ['search', 12, 0] };
  function hqtProt() {
    const pl = hqlHQ().placed || [], key = pl.map(o => o.u + ',' + o.x + ',' + o.z + ',' + o.r).join(';');
    if (HQT.prot && key === HQT.protKey) return HQT.prot; HQT.protKey = key; const C = hqtC(), out = [];
    for (const o of pl) { const it = hqtItem(o.id); if (!it || !(it.prot || it.cat === 'protection')) continue; const P = HQT_PROT[it.id]; if (!P) continue;
      const [x, z] = hqtLocal(o, 0, 0); out.push({ o, it, kind: P[0], R: P[1] * C, deter: P[2], x, z, y: hqtY(o), h: Math.max(1, it.h || 1) * C, cd: R(), g: null, head: null, muzzle: null, tgt: null, beam: null, spin: 0, look: 0 }); }
    HQT.prot = out; hqtProtFind(); return out;
  }
  // the live model WORLD placed for it (so its userData.head can turn): tagged with u, or the moving model at that spot
  function hqtProtFind() {
    const sc = typeof hqWorldScene === 'function' ? hqtTry(hqWorldScene) : null; if (!sc || !HQT.prot) return; const v = new THREE.Vector3();
    const cand = []; sc.traverse(o => { if (o.userData && (o.userData.head || o.userData.u != null) && o !== HQT.grp) cand.push(o); });
    for (const pr of HQT.prot) { pr.g = cand.find(o => o.userData.u === pr.o.u && o.userData.head) || cand.find(o => { if (!o.userData.head) return false; o.getWorldPosition(v); return hyp(v.x - pr.x, v.z - pr.z) < 3; }) || null;
      pr.head = pr.g ? pr.g.userData.head : null; pr.muzzle = pr.g ? pr.g.userData.muzzle || null : null; }
  }
  // effects: small pools of shared meshes
  function hqtFxInit() {
    if (HQT.geo.bolt) return; const G = HQT.geo, M = HQT.mat, add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    G.bolt = new THREE.SphereGeometry(2.6, 8, 6); G.puff = new THREE.IcosahedronGeometry(1, 0); G.ring = new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2);
    G.seg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, .5); G.beam = new THREE.ConeGeometry(1, 1, 18, 1, true).translate(0, -.5, 0).rotateX(-Math.PI / 2); G.box = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
    M.bolt = basic(0xfff27a); M.boltC = basic(0x7af4ff); M.fire1 = basic(0xff7a1a); M.fire2 = basic(0xffd23f); M.dust = basic(0xd8ceb4, { transparent: true, opacity: .8, depthWrite: false });
    M.arc = basic(0xd8faff); M.ring = 0x5af0ff; M.flash = 0x5af0ff; M.beam = 0xfff2b0; M.alarm = 0xff3b3b;
    HQT.free = {};
  }
  // take a mesh from its pool (kind) or make one; per-mesh materials for the see-through kinds
  function hqtFxMesh(k, geo, mat) {
    const f = (HQT.free[k] || (HQT.free[k] = [])), m = f.pop() || new THREE.Mesh(HQT.geo[geo], typeof mat === 'number' ? basic(mat, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }) : mat);
    m.visible = true; m.scale.set(1, 1, 1); m.rotation.set(0, 0, 0); m.userData.fk = k; if (m.parent !== HQT.grp) HQT.grp.add(m); return m;
  }
  const hqtFxFree = m => { m.visible = false; (HQT.free[m.userData.fk] || (HQT.free[m.userData.fk] = [])).push(m); };
  function hqtFx(o) { o.t = 0; HQT.fx.push(o); return o; }
  function hqtFxStep(dt) {
    for (let i = HQT.fx.length - 1; i >= 0; i--) { const f = HQT.fx[i]; f.t += dt; const k = Math.min(1, f.t / f.life);
      try { f.step(k, f, dt); } catch (e) { f.t = f.life; }
      if (f.t >= f.life) { for (const m of f.ms || []) hqtFxFree(m); if (f.done) hqtTry(f.done); HQT.fx.splice(i, 1); } }
  }
  function hqtPuffs(x, y, z, n, mats, dx, dz, spd, life, sz) {
    const ms = []; for (let i = 0; i < n; i++) { const m = hqtFxMesh('puff' + mats[i % mats.length].id, 'puff', mats[i % mats.length]); m.userData.v = [(dx || 0) * spd + (R() - .5) * 40, 20 + R() * 30, (dz || 0) * spd + (R() - .5) * 40]; m.position.set(x, y, z); ms.push(m); }
    hqtFx({ life, ms, step: k => { for (const m of ms) { const v = m.userData.v; m.position.x = x + v[0] * k * life; m.position.y = y + v[1] * k * life; m.position.z = z + v[2] * k * life; m.scale.setScalar(sz * (k < .3 ? k / .3 : 1 - (k - .3) / .7 * .9)); m.rotation.y = k * 3; } } });
  }
  // where a protection piece shoots from (world units)
  function hqtMuzzle(pr) {
    if (pr.head && pr.muzzle) { try { const v = pr.muzzle.clone(); pr.head.updateWorldMatrix(true, false); return pr.head.localToWorld(v); } catch (e) {} }
    if (pr.head) { const v = new THREE.Vector3(); pr.head.getWorldPosition(v); return v; }
    return new THREE.Vector3(pr.x, pr.y + pr.h * .85, pr.z);
  }
  // fire at a zombie: each kind its own cartoon effect; the zombie is "hit" (staggers back) when it lands
  function hqtFire(pr, z) {
    const tx = z.p.x, tz = z.p.y, ty = 22 * (z.big || 1), from = hqtMuzzle(pr);
    if (pr.kind === 'turret') {
      const n = pr.it.id === 'p_turret2' ? 2 : 1; pr.cd = .75;
      for (let i = 0; i < n; i++) { const m = hqtFxMesh('bolt' + (pr.o.c & 1), 'bolt', pr.o.c & 1 ? HQT.mat.boltC : HQT.mat.bolt), d = hyp(tx - from.x, tz - from.z); m.scale.set(1, 1, 1);
        hqtFx({ life: .18 + d / 900 + i * .08, ms: [m], step: k => { const q = Math.max(0, (k * (1 + i * .3)) - i * .3); m.position.set(from.x + (tx - from.x) * q, from.y + (ty - from.y) * q + Math.sin(q * Math.PI) * 6, from.z + (tz - from.z) * q); m.scale.setScalar(1 + Math.sin(k * 30) * .25); },
          done: () => { hqtPuffs(tx, ty, tz, 5, [HQT.mat.fire2, HQT.mat.bolt], 0, 0, 0, .35, 3.2); hqtZHit(z, pr); } }); }
      hqlSnd('pop', .5);
    } else if (pr.kind === 'flame') {
      pr.cd = 1.3; const dx = tx - pr.x, dz = tz - pr.z, d = hyp(dx, dz) || 1; hqtPuffs(from.x, from.y, from.z, 8, [HQT.mat.fire1, HQT.mat.fire2], dx / d, dz / d, Math.min(d, pr.R) * 1.6, .55, 5.5);
      hqtFx({ life: .3, step: () => {}, done: () => hqtZHit(z, pr) }); hqlSnd('throw', .6);
    } else if (pr.kind === 'barrier') {
      pr.cd = 1; const m = hqtFxMesh('flash', 'box', HQT.mat.flash), C = hqtC(); m.position.set(pr.x, pr.y, pr.z); m.rotation.y = hqtRot(pr.o);
      hqtFx({ life: .55, ms: [m], step: k => { m.scale.set(pr.it.w * C * (1 + k * .15), pr.h * (1 + k * .1), Math.max(4, pr.it.d * C) * (1 + k * .5)); m.material.opacity = (1 - k) * (Math.sin(k * 40) > 0 ? .7 : .35); } });
      hqtZHit(z, pr); hqlSnd('bump', .6);
    } else if (pr.kind === 'repel' || pr.kind === 'sonic') {
      pr.cd = 1.6; const n = pr.kind === 'sonic' ? 3 : 1, d = hyp(tx - pr.x, tz - pr.z);
      for (let i = 0; i < n; i++) { const m = hqtFxMesh('ring', 'ring', HQT.mat.ring); m.visible = false;
        hqtFx({ life: .7 + i * .15, ms: [m], step: k => { const q = (k * (.7 + i * .15) - i * .15) / .7; if (q < 0) return; m.visible = true; m.position.set(pr.x, pr.y + (pr.kind === 'sonic' ? 18 : 4) + i * 6, pr.z); m.scale.setScalar(4 + q * pr.R * 1.05); m.material.opacity = (1 - q) * .85; } }); }
      hqtFx({ life: .7 * Math.min(1, d / pr.R), step: () => {}, done: () => hqtZHit(z, pr) }); hqlSnd(pr.kind === 'sonic' ? 'buzz' : 'pop', .35);
    } else if (pr.kind === 'tesla') {
      pr.cd = 1.3; const ms = []; for (let i = 0; i < 7; i++) ms.push(hqtFxMesh('arc', 'seg', HQT.mat.arc));
      hqtFx({ life: .4, ms, step: (k, f) => { const pts = [[from.x, from.y, from.z]]; for (let i = 1; i < 7; i++) { const q = i / 7; pts.push([from.x + (tx - from.x) * q + (R() - .5) * 16, from.y + (ty - from.y) * q + (R() - .5) * 14, from.z + (tz - from.z) * q + (R() - .5) * 16]); } pts.push([tx, ty, tz]);
        ms.forEach((m, i) => { const a = pts[i], b = pts[i + 1]; m.position.set(a[0], a[1], a[2]); m.lookAt(b[0], b[1], b[2]); const L = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]); m.scale.set(1.6, 1.6, L); m.visible = R() < .9 || k < .5; }); } });
      hqtZHit(z, pr); hqlSnd('buzz', .5);
    }
  }
  // the watchers and the aiming: turn heads, spin alarms, point beams (every frame while a zombie is around)
  function hqtProtStep(dt) {
    const P = HQT.prot || []; if (!P.length) return;
    for (const pr of P) {
      pr.cd -= dt; let tg = null, bd = 1e9;
      for (const z of HQT.z) { if (z.st === 'wait' || z.st === 'fade') continue; const d = hyp(z.p.x - pr.x, z.p.y - pr.z); if (d < pr.R && d < bd) { bd = d; tg = z; } }
      pr.tgt = tg;
      if (tg && pr.head) { const want = Math.atan2(tg.p.x - pr.x, tg.p.y - pr.z) - hqtRot(pr.o); if (pr.kind === 'alarm') pr.head.rotation.y += dt * 9; else { let da = want - pr.head.rotation.y; da = Math.atan2(Math.sin(da), Math.cos(da)); pr.head.rotation.y += da * Math.min(1, dt * 8); } }
      if (tg && pr.deter && pr.cd <= 0 && (tg.st === 'in' || tg.st === 'bump' || tg.st === 'confused')) hqtFire(pr, tg);
      // light beams: searchlights follow, alarms sweep a red light round
      const beamK = pr.kind === 'search' ? 'beam' : pr.kind === 'alarm' ? 'alarmb' : null;
      if (beamK && tg) { if (!pr.beam) pr.beam = hqtFxMesh(beamK, 'beam', beamK === 'beam' ? HQT.mat.beam : HQT.mat.alarm); const from = hqtMuzzle(pr), b = pr.beam; b.position.copy(from);
        if (beamK === 'beam') { b.lookAt(tg.p.x, 2, tg.p.y); const L = hyp(tg.p.x - from.x, tg.p.y - from.z, from.y); b.scale.set(L * .13, L * .13, L); b.material.opacity = .32; }
        else { pr.spin += dt * 7; b.lookAt(from.x + Math.sin(pr.spin) * 60, from.y - 8, from.z + Math.cos(pr.spin) * 60); b.scale.set(14, 14, 70); b.material.opacity = .45 + Math.sin(pr.spin * 3) * .15; } }
      else if (pr.beam) { hqtFxFree(pr.beam); pr.beam = null; }
    }
  }

  /* ================= ZOMBIE ENCOUNTERS at the edge of the land ================= */
  // The city's zombies, unchanged: makePerson('zombie' | 'brute') gives their look, and the city's bodyParts() draws
  // them, pointed at our own instance pools (same geometries and materials as 77-actors.js's pools) in the HQ scene.
  function hqtZPools(fade) {
    if (typeof I === 'undefined' || !I || !I.leg) return null; const P = {}, keys = ['leg', 'shoe', 'hip', 'torso', 'arm', 'hand', 'head', 'hair', 'eye', 'visor', 'mask', 'shadow'];
    for (const k in I) P[k] = { m: null, n: 0, max: 0, ol: null };   // anything else the body code might touch: a full (no-op) pool
    for (const k of keys) { const s = I[k]; if (!s || !s.m) continue; const max = 8;
      let mat = s.m.material; if (fade) { mat = mat.clone(); mat.transparent = true; mat.depthWrite = k !== 'shadow' ? true : false; (HQT.zfm || (HQT.zfm = [])).push(mat); }
      const m = new THREE.InstancedMesh(s.m.geometry, mat, max); m.count = 0; m.visible = false; m.frustumCulled = false; m.renderOrder = s.m.renderOrder;
      if (s.m.instanceColor) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
      let ol = null; if (s.ol && !fade) { ol = new THREE.InstancedMesh(s.m.geometry, s.ol.material, max); ol.instanceMatrix = m.instanceMatrix; ol.count = 0; ol.visible = false; ol.frustumCulled = false; ol.renderOrder = s.ol.renderOrder; }
      P[k] = { m, n: 0, max, ol }; }
    P._real = keys.filter(k => P[k].m); return P;
  }
  // one zombie, posed exactly as the city poses a walking zombie (drawPerson3's zombie arms, lean and head), into the pools
  function hqtZDraw(z) {
    const p = z.p, L = p.look, mv = p.moving ? 1 : 0, sw = Math.sin(p.ph) * mv, bob = Math.abs(Math.cos(p.ph)) * 1.3 * mv, big = z.big || 1, t = HQT.t;
    mB.makeRotationY(-p.a); mB.setPosition(p.x, bob - (z.sink || 0), p.y); if (big !== 1) mB.scale(vA.set(big, big, big)); const B = BM.copy(mB);
    shadow(p.x, p.y, 26 * big, 22 * big, p.a);
    const o = PO, A = PO.arm; o.flash = p.flash > 0 ? Math.min(1, p.flash * 8) : 0; o.leg[0] = sw * .75; o.leg[1] = -sw * .75; o.headX = 0;
    const ln = p.lunge > 0 ? .35 : 0, wb = Math.sin(t * 3 + p.ph) * .12; arm2(A, 0, -.08, Math.PI / 2 - .25 + wb + ln, 0, .08, Math.PI / 2 - .25 - wb + ln);
    o.lean = z.st === 'hit' ? .3 : -(.12 + ln * .4); o.headX = Math.sin(t * 2 + p.ph) * .25 + (z.st === 'confused' ? Math.sin(t * 5) * .3 : 0);
    if (o.miss) o.miss = null; bodyParts(B, L, o);
  }
  const hqtZOk = () => {
    if (!HQ.on || hqtSet().zombies === false || !(HQ.mode === 'walk' || HQ.mode === 'view') || HQL.pan) return false;
    try { if (typeof hqIntro === 'function') { const it = hqIntro(); if (it && !it.done && (it.step === 1 || it.step === 2)) return false; } } catch (e) {}
    return true;
  };
  // 1-3 zombies from one side of the land, aiming at points just outside the boundary
  function hqtZSpawn(n, side) {
    if (typeof makePerson !== 'function' || typeof bodyParts !== 'function' || typeof I === 'undefined' || !I) return 0;
    const H = hqtHalf(), s = side != null ? side & 3 : Math.floor(R() * 4), N = [[1, 0], [-1, 0], [0, 1], [0, -1]][s], T = [-N[1], N[0]], t0 = (R() - .5) * H * 1.4; n = n || 1 + Math.floor(R() * 3);
    for (let i = 0; i < n && HQT.z.length < 6; i++) {
      const kind = R() < .1 ? 'brute' : 'zombie', t = cl(t0 + (R() - .5) * 120, -H * .9, H * .9), dd = H + 240 + R() * 140, sx = N[0] * dd + T[0] * (t + (R() - .5) * 80), sz = N[1] * dd + T[1] * (t + (R() - .5) * 80);
      const p = makePerson(kind, sx, sz); p.moving = true; p.flash = 0; p.lunge = 0;
      HQT.z.push({ p, kind, big: kind === 'brute' ? (KINDS.brute.big || 1.45) : 1, st: 'wait', t: -i * (1 + R() * 1.5), n: N, tx: N[0] * (H + 16) + T[0] * t, tz: N[1] * (H + 16) + T[1] * t, sp: kind === 'brute' ? 20 : 24 + R() * 6, alpha: 1, rep: 0 });
    }
    HQT.zCount = (HQT.zCount || 0) + n; return n;
  }
  function hqtZHit(z, pr) {
    if (!(z.st === 'in' || z.st === 'bump' || z.st === 'confused')) { z.p.flash = .12; return; }
    const dx = z.p.x - pr.x, dz = z.p.y - pr.z, d = hyp(dx, dz) || 1; z.st = 'hit'; z.t = 0; z.p.flash = .15; z.vx = z.n[0] * 70 + dx / d * 40; z.vz = z.n[1] * 70 + dz / d * 40;
    if (!z.rep) { z.rep = 1; hqlTrack('repel'); const a = hqlA(); a.repel = (+a.repel || 0) + 1; hqlSave(); }
    hqlSnd('bonk', .6);
  }
  function hqtZStep(dt) {
    const ok = hqtZOk();
    if (!ok) { if (HQT.z.length) hqtZClear(); HQT.zNext = Math.max(HQT.zNext, 8); }
    else if ((HQT.zNext -= dt) <= 0) { HQT.zNext = 45 + R() * 45; hqtZSpawn(); }
    if (!HQT.z.length) { if (HQT.zp) for (const P of [HQT.zp, HQT.zf]) if (P) for (const k of P._real) { P[k].n = 0; flush(P[k]); } return; }
    if (!HQT.zp) { HQT.zp = hqtZPools(false); HQT.zf = hqtZPools(true); if (!HQT.zp) { HQT.z = []; return; } }
    for (const P of [HQT.zp, HQT.zf]) for (const k of P._real) { if (P[k].m.parent !== HQT.grp) { HQT.grp.add(P[k].m); if (P[k].ol) HQT.grp.add(P[k].ol); } }
    const H = hqtHalf(), lim = H + 9;
    for (let i = HQT.z.length - 1; i >= 0; i--) {
      const z = HQT.z[i], p = z.p; z.t += dt; p.flash = Math.max(0, (p.flash || 0) - dt);
      const walk = (vx, vz, sp) => { const d = hyp(vx, vz) || 1; p.x += vx / d * sp * dt; p.y += vz / d * sp * dt; p.a = Math.atan2(vz, vx); p.ph += sp * dt * .09 / Math.sqrt(z.big); p.moving = true; };
      if (z.st === 'wait') { p.moving = false; if (z.t >= 0) { z.st = 'in'; z.t = 0; } }
      else if (z.st === 'in') { const dx = z.tx - p.x, dz = z.tz - p.y; if (hyp(dx, dz) < 5) { z.st = 'bump'; z.t = 0; p.flash = .08; hqlSnd('bounce', .3); hqtPuffs(p.x - z.n[0] * 10, 6, p.y - z.n[1] * 10, 4, [HQT.mat.dust], 0, 0, 0, .5, 3); } else walk(dx, dz, z.sp); }
      else if (z.st === 'bump') { p.x += z.n[0] * 30 * dt * (1 - z.t / .35); p.y += z.n[1] * 30 * dt * (1 - z.t / .35); p.moving = false; if (z.t > .35) { z.st = 'confused'; z.t = 0; } }
      else if (z.st === 'confused') { p.moving = false; p.a += Math.sin(z.t * 3) * dt * 1.5; if (z.t > 1.8) { z.st = 'leave'; z.t = 0; z.lx = z.n[0] + (R() - .5) * 1.2 * (z.n[1] ? 1 : 0); z.lz = z.n[1] + (R() - .5) * 1.2 * (z.n[0] ? 1 : 0); } }
      else if (z.st === 'hit') { const k = Math.max(0, 1 - z.t / .8); p.x += z.vx * k * dt; p.y += z.vz * k * dt; p.a = Math.atan2(-z.n[1], -z.n[0]); p.ph -= dt * 4; p.moving = k > .2; if (z.t > 1) { z.st = 'leave'; z.t = 0; z.lx = z.n[0] + (R() - .5); z.lz = z.n[1] + (R() - .5); } }
      else if (z.st === 'leave') { walk(z.lx, z.lz, z.sp * 1.1); if (z.t > 7 || Math.max(Math.abs(p.x), Math.abs(p.y)) > H + 380) { z.st = 'fade'; z.t = 0; } }
      else if (z.st === 'fade') { walk(z.lx, z.lz, z.sp); z.alpha = 1 - z.t / 1.4; if (z.alpha <= 0) { HQT.z.splice(i, 1); continue; } }
      // never inside the land: anything that reaches the boundary is pushed back out
      if (Math.abs(p.x) < lim && Math.abs(p.y) < lim) { if (z.n[0]) p.x = z.n[0] * lim; else p.y = z.n[1] * lim; }
    }
    // draw: opaque ones into the shared-material pools, fading ones into the see-through copies
    const sv = I; let fa = 1;
    try { for (const P of [HQT.zp, HQT.zf]) for (const k of P._real) P[k].n = 0;
      for (const z of HQT.z) { if (z.st === 'wait') continue; I = z.alpha < 1 ? HQT.zf : HQT.zp; if (z.alpha < 1) fa = Math.min(fa, z.alpha); hqtZDraw(z); }
    } catch (e) { console.error('[HQ town] zombies', e); } finally { I = sv; }
    for (const m of HQT.zfm || []) m.opacity = fa;
    for (const P of [HQT.zp, HQT.zf]) for (const k of P._real) flush(P[k]);
  }
  function hqtZClear() { HQT.z = []; for (const P of [HQT.zp, HQT.zf]) if (P) for (const k of P._real) { P[k].n = 0; flush(P[k]); } for (const pr of HQT.prot || []) if (pr.beam) { hqtFxFree(pr.beam); pr.beam = null; } }

  /* ================= THE LIFE API (WORLD calls these) ================= */
  function hqLifeEnter() {
    HQT.on = true; HQT.t = 0; HQT.fr = 0; HQT.near = null; HQT.prompt = 0; HQT.carKey = ''; HQT.protKey = ''; HQT.prot = null; HQT.zNext = 30 + R() * 20; HQT.day = hqlDay(); hqlCss(); hqtSync();
    for (const p of HQT.ppl) p.st = 'new';
    try { const m = hqlA().music; if (m && m !== 'radio') hqlMusic(m, true); hqlGardenSync(); } catch (e) {}
  }
  function hqLifeExit() {
    HQT.on = false; hqlClose(); hqtTalkClose(); try { hqlMusicStop(); } catch (e) {}
    for (const p of HQT.ppl) hqtUnrig(p, true); hqtZClear(); for (const f of HQT.fx) for (const m of f.ms || []) hqtFxFree(m); HQT.fx = [];
    if (HQT.cars && HQT.cars.parent) HQT.cars.parent.remove(HQT.cars); HQT.cars = null; HQT.carKey = '';
    if (HQT.grp && HQT.grp.parent) HQT.grp.parent.remove(HQT.grp); if (HQT.prompt) { HQT.prompt = 0; hqtTry(typeof hqPrompt === 'function' && hqPrompt, null); }
  }
  function hqLifeStep(dt) {
    if (!HQT.on || !(dt > 0) || typeof THREE !== 'object') return; dt = Math.min(dt, .1); HQT.t += dt; HQT.fr++; HQT.day = hqlDay();
    try { hqtStepPeople(dt); } catch (e) { console.error('[HQ town] people', e); }
    if (!HQT.grp || !HQT.grp.parent) return;
    if (HQT.fr % 60 === 1) { try { hqtCarsBuild(false); hqtProt(); } catch (e) { console.error('[HQ town] cars', e); } }
    hqtFxInit();
    try { hqtZStep(dt); hqtProtStep(dt); hqtFxStep(dt); } catch (e) { console.error('[HQ town] encounters', e); }
  }
  if (typeof hqOn === 'function') {
    hqOn('resident', d => { if (HQT.on) hqtArrival(d); });
    for (const ev of ['place', 'move', 'store', 'recolor', 'expand']) hqOn(ev, () => { HQT.carKey = ''; HQT.protKey = ''; HQT.prot = null; for (const k in HQT_SLOTS) if (ev === 'expand') delete HQT_SLOTS[k]; });
    hqOn('set', s => { if (s && s.zombies === false) hqtZClear(); });
  }
  // test helpers (only with ?hqtest in the address)
  if (/hqtest/.test(location.search)) window.HQLIFE = Object.assign(window.HQLIFE || {}, { close: () => { hqtTalkClose(); hqlClose(); },
    town: HQT, hq: () => ({ on: HQ.on, mode: HQ.mode }), ppl: () => HQT.ppl, people: hqLifePeople, step: hqLifeStep, enter: hqLifeEnter, exit: hqLifeExit, sync: hqtSync, talk: hqTalk, use: hqUse, useLabel: hqUseLabel,
    zspawn: (n, side) => { const k = hqtZSpawn(n, side); HQT.zNext = 999; return k; }, zombies: () => HQT.z.map(z => ({ st: z.st, x: z.p.x, z: z.p.y, a: z.alpha, rep: z.rep })), zok: hqtZOk, prot: () => (hqtProt() || []).map(p => ({ id: p.it.id, kind: p.kind, g: !!p.g, head: !!p.head, tgt: !!p.tgt })),
    panel: (k, u) => ({ museum: hqtMuseum, restaurant: hqtRestaurant, paint: hqtPaint, well: hqtWell, place: hqtPlace, garage: hqtGarage, pool: hqtPoolPick })[k](u), cars: () => HQT.cars ? HQT.cars.children.map(c => ({ t: c.userData.car, x: c.position.x, z: c.position.z })) : [], arrive: hqtArrival, plan: id => { const p = HQT.ppl.find(q => q.id === id); return p && hqtPlan(p); },
    givecars: l => { for (const c of l) if (CARS[c] && !S.cars.includes(c)) S.cars.push(c); if (!S.ride) S.ride = l[0]; HQT.carKey = ''; return S.cars.slice(); }, hour: () => hqtHour(),
    perf: (n = 300) => { const t0 = performance.now(); for (let i = 0; i < n; i++) hqLifeStep(1 / 60); return (performance.now() - t0) / n; },
  });
