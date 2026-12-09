/* Lighthouse Keeper Rush: one lighthouse, ten nights, ships to bring home and something enormous in the water that
   hates the light. First person, for 1 to 3 keepers: the lamp room at the top, the ground floor that keeps it fed, and
   the basement under that. (Plan: pulsebox/plans/lighthouse-keeper-rush-roadmap.md.)
   Parts, joined in name order by tools/build-lighthouse.mjs:
     10-sim    the night itself: ships, the creature, coal, every job. No drawing in here, so it can be tested alone.
     20-world  the tower, the sea, the ships and the creature, built from code
     30-play   walking about, using things, the HUD, sound
     40-net    rooms for 2 or 3 keepers: the host runs the night and tells the others
     50-menu   the title, the map of nights, the shop between nights */
const TAU = Math.PI * 2, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k;
const angd = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const NIGHTS = [
  { n: 'Calm water', len: 130, ships: 3, need: 2, tip: 'Take the wheel and hold the beam on each ship until it is home. Feed the lamp with coal.' },
  { n: 'Fog', len: 140, ships: 4, need: 3, tip: 'Ships hide in the fog. Pull the foghorn and they answer with their lamps.' },
  { n: 'The Undertow', len: 150, ships: 4, need: 3, tip: 'Something is out there. Light pushes it back. Darkness lets it come closer.' },
  { n: 'Salt and wind', len: 155, ships: 5, need: 3, tip: 'Salt clouds the lens: wipe it. Windows blow open downstairs and the lamp burns faster.' },
  { n: 'The storm', len: 160, ships: 5, need: 4, tip: 'The gears jam: crank them free. The sea comes into the basement: pump.' },
  { n: 'The wreck', len: 165, ships: 6, need: 4, tip: 'Two shipping lanes now. A crew is in the water: winch them up the cliff.' },
  { n: 'Arms', len: 170, ships: 6, need: 4, tip: 'It reaches the tower. Beat its arms off the glass and the dumbwaiter. Bar the door.' },
  { n: 'Blackout', len: 175, ships: 6, need: 4, tip: 'Fuses blow and the beam flickers. Wreckers light a false lamp: outshine it.' },
  { n: 'The brood', len: 180, ships: 7, need: 4, tip: 'Small ones crawl in and steal the coal. Guide the supply boat home for more.' },
  { n: 'The long night', len: 200, ships: 7, need: 4, tip: 'Everything at once. At sunrise, every keeper pulls a lever together.' }];
const UPS = [{ k: 'lens', n: 'Bigger lens', d: 'A wider beam' }, { k: 'coal', n: 'Better coal', d: 'The lamp burns slower' }, { k: 'lift', n: 'Faster dumbwaiter', d: 'Coal comes up quicker' },
  { k: 'walls', n: 'Storm shutters', d: '+2 tower strength' }, { k: 'bell', n: 'Warning bell', d: 'The compass always shows the creature', max: 1 }];
const UPCOST = [25, 50, 90];
// what a night has in it, by its number and how many keepers there are
function feats(n, P) { return { fog: n === 2 || n === 5 || n >= 10, cr: n >= 3, salt: n >= 4, win: n >= 4 && P >= 2, storm: n >= 5, jam: n >= 5, flood: n >= 5 && P >= 3, wreck: n >= 6 && P >= 2, lanes: n >= 6 ? 2 : 1,
  arms: n >= 7, door: n >= 7 && P >= 2, fuse: n >= 8, decoy: n >= 8, brood: n >= 9 && P >= 2, supply: n >= 9, fin: n === 10 }; }
function newNight(n, seed, ids, up) {
  const C = NIGHTS[Math.min(n, 10) - 1], r = mulberry(seed), P = ids.length, f = feats(n, P), hard = Math.max(0, n - 10), total = C.ships + Math.min(3, hard);
  const N = { n, P, f, up, seed, hard, t: 0, len: C.len, hp: 8 + 2 * (up.walls || 0), fuel: 75, ang: 0, want: 0, holder: 0, on: true, W: .13, R: 175, ships: [], sched: [], saved: 0, lost: 0, need: C.need + Math.min(2, hard), total, salv: 0,
    crew: f.wreck ? 3 : 0, crewUp: 0, winch: 0, cr: { a: r() * TAU, d: 135, va: 0, at: 0, flee: 0, burn: 0, lit: false }, dw: { pos: 0, load: 0, st: 'down' }, bin: 6, auto: 6, binT: 0,
    salt: 0, jam: 0, jamT: 18 + r() * 15, wins: [0, 0], winT: 14 + r() * 10, door: 0, flood: 0, fuse: 1, fuseT: 22 + r() * 14, fuseFix: 0, arms: [], brood: 0, broodT: 15, steal: 0,
    decoy: { a: 0, on: 0, t: 20 + r() * 10, out: 0 }, horn: 0, reveal: 0, bolt: 0, boltT: 6, fin: 0, flash: 0, done: null, ev: [], pl: {} };
  N.maxHp = N.hp;
  ids.forEach((id, i) => { N.pl[id] = { floor: P === 1 ? 2 : i === 0 ? 2 : i === 1 ? 1 : 0, carry: null, load: 0, hold: null, dig: 0 }; });
  const lanes = [r() * TAU]; if (f.lanes === 2) lanes.push(lanes[0] + 2.2 + r() * 1.8); N.lanes = lanes;
  for (let i = 0; i < total; i++) N.sched.push({ id: i + 1, at: 6 + (C.len - 68) * i / total + r() * 6, a: lanes[i % lanes.length] + (r() - .5) * .8, kind: 'ship' });
  if (f.supply) N.sched.push({ id: 99, at: C.len * .4, a: lanes[0] + .7, kind: 'supply' });
  N.sched.sort((a, b) => a.at - b.at); N.r = r; return N;
}
const nev = (N, e, o) => { if (N.ev.length < 40) N.ev.push(Object.assign({ e }, o)); };
function stepNight(N, dt) {
  if (N.done) return;
  const f = N.f, up = N.up, r = N.r, pls = Object.values(N.pl), hold = k => pls.filter(p => p.hold === k).length; N.t += dt;
  N.fuel = Math.max(0, N.fuel - 1.2 * (1 - .12 * (up.coal || 0)) * (1 + .5 * (N.wins[0] + N.wins[1])) * dt);
  if (f.fuse) { if (N.fuse) { N.fuseT -= dt; if (N.fuseT <= 0) { N.fuse = 0; N.fuseFix = 7; nev(N, 'fuse'); } } else if (N.P < 3) { N.fuseFix -= dt; if (N.fuseFix <= 0) { N.fuse = 1; N.fuseT = 30 + r() * 20; nev(N, 'fixed'); } } }
  N.on = N.fuel > 0 && (N.fuse === 1 || Math.sin(N.t * 9) > .2);
  if (f.salt) N.salt = Math.min(1, N.salt + dt / 60); if (hold('lens')) N.salt = Math.max(0, N.salt - dt / 2.2);
  if (f.jam) { if (!N.jam) { N.jamT -= dt; if (N.jamT <= 0) { N.jam = 1; nev(N, 'jam'); } } else if (hold('crank')) { N.jam -= dt / 2.5; if (N.jam <= 0) { N.jam = 0; N.jamT = 28 + r() * 22; nev(N, 'unjam'); } } }
  if (!N.pl[N.holder] || N.pl[N.holder].floor !== 2) N.holder = 0;
  const rate = (N.jam ? .2 : 3) * dt; N.ang += cl(angd(N.want, N.ang), -rate, rate);
  N.W = (.13 + .03 * (up.lens || 0)) * (1 - .45 * N.salt) * (N.arms.some(a => a.w === 'lamp') ? .5 : 1); N.R = 175 * (1 - .35 * N.salt);
  const lit = (a, d) => N.on && d < N.R && Math.abs(angd(a, N.ang)) < N.W + Math.atan2(4, d);
  // ships
  while (N.sched.length && N.sched[0].at <= N.t) { const s = N.sched.shift(); N.ships.push({ id: s.id, a: s.a, d: 150, lost: 0, kind: s.kind, st: 0, lit: false }); nev(N, 'ship', { a: s.a }); }
  for (const s of N.ships) {
    if (s.st) { s.st += s.st > 0 ? dt : -dt; continue; }
    s.lit = lit(s.a, s.d); s.d -= (s.lit ? 4.2 : 3) * dt;
    const pull = f.decoy && N.decoy.on && Math.abs(angd(s.a, N.decoy.a)) < .55 ? 1.7 : 1;
    s.lost = cl(s.lost + (s.lit ? -dt / 3.5 : dt / 17 * pull * (1 + N.hard * .15)), 0, 1);
    if (s.lost >= 1) { s.st = -.01; N.lost++; nev(N, 'wreck', { a: s.a }); }
    else if (s.d <= 34) { s.st = .01; N.saved++; N.salv += 10; nev(N, 'home', { k: s.kind }); if (s.kind === 'supply') { if (N.P >= 2) N.bin = Math.min(12, N.bin + 6); else N.fuel = Math.min(100, N.fuel + 40); N.saved--; } }
  }
  N.ships = N.ships.filter(s => Math.abs(s.st) < 6);
  // the creature
  const c = N.cr;
  if (f.cr) {
    c.va = cl(c.va + (r() - .5) * dt * .5, -.11, .11); c.a += c.va * dt; c.lit = !N.fin && lit(c.a, c.d);
    if (N.fin) c.d = Math.max(30, c.d - 12 * dt);
    else if (c.flee > 0) { c.flee -= dt; c.d = Math.min(135, c.d + 24 * dt); }
    else if (c.lit) { c.d = Math.min(135, c.d + 10 * dt); c.burn += dt; if (c.d <= 36 && c.burn > 1.4) { c.flee = 2.4; c.burn = 0; nev(N, 'flee'); } }
    else { c.burn = Math.max(0, c.burn - dt); c.d = Math.max(30, c.d - (2.4 + N.n * .22 + N.hard * .3) * dt); }
    if (c.d <= 30.5 && c.flee <= 0) {
      if (!c.was) { c.was = 1; nev(N, 'arrive'); } c.at += dt;
      if (c.at >= (N.fin ? 3.5 : 5)) { c.at = 0; const spots = (N.P >= 2 ? ['lamp', 'dw', 'door'] : ['lamp']).filter(w => !N.arms.some(a => a.w === w));
        if (f.arms && spots.length && !N.fin) { const w = spots[Math.floor(r() * spots.length)]; N.arms.push({ w, hp: 4, t: 0 }); nev(N, 'arm', { w }); } else { N.hp--; nev(N, 'hit'); } }
    } else { c.was = 0; c.at = 0; }
  }
  for (const a of N.arms) { a.t += dt; if (a.w === 'door') { if (hold('door')) { N.door += dt / 2.5; if (N.door >= 1) { a.hp = 0; N.door = 0; nev(N, 'barred'); } } if (a.t > 8) { a.t = 0; N.hp--; nev(N, 'hit'); } } }
  N.arms = N.arms.filter(a => a.hp > 0);
  // coal on its way up
  const dw = N.dw, lift = 4 - (up.lift || 0) * .8;
  if (dw.st === 'up2') { if (!N.arms.some(a => a.w === 'dw')) dw.pos += dt / lift; if (dw.pos >= 1) { dw.pos = 1; dw.st = 'top'; nev(N, 'ding'); } }
  else if (dw.st === 'dn2') { dw.pos -= dt / lift; if (dw.pos <= 0) { dw.pos = 0; dw.st = 'down'; } }
  if (N.P === 1) { if (dw.st === 'down') { N.auto -= dt; if (N.auto <= 0) { dw.load = 3; dw.st = 'up2'; N.auto = 15 - 2 * (up.lift || 0); } } }
  else if (N.P === 2) { N.binT += dt; if (N.binT > 5) { N.binT = 0; N.bin = Math.min(10, N.bin + 1); } }
  for (const p of pls) if (p.hold === 'pile' && !p.carry) { p.dig += dt / 1.1; if (p.dig >= 1) { p.dig = 0; p.carry = 'coal'; p.hold = null; nev(N, 'scoop'); } }
  if (f.flood) { N.flood = Math.max(0, N.flood + dt / 45 - .2 * dt * hold('pump')); if (N.flood >= 1) { N.flood = .75; N.hp--; nev(N, 'flooded'); } }
  if (f.win) { N.winT -= dt; if (N.winT <= 0) { N.winT = 18 + r() * 16; const i = r() < .5 ? 0 : 1; if (!N.wins[i]) { N.wins[i] = 1; nev(N, 'window', { i }); } } }
  if (f.brood) { N.broodT -= dt; if (N.broodT <= 0) { N.broodT = 14 + r() * 10; if (N.brood < 4) { N.brood++; nev(N, 'brood'); } } N.steal += N.brood * dt / 8; if (N.steal >= 1) { N.steal = 0; if (N.bin > 0) { N.bin--; nev(N, 'stolen'); } } }
  if (f.wreck && N.crew > N.crewUp && N.t > N.len * .25 && hold('winch')) { N.winch += dt / 3.5; if (N.winch >= 1) { N.winch = 0; N.crewUp++; N.salv += 5; nev(N, 'rescued'); } }
  if (f.decoy) { const d = N.decoy; if (!d.on) { d.t -= dt; if (d.t <= 0) { d.on = 1; d.out = 0; d.a = N.lanes[Math.floor(r() * N.lanes.length)] + (r() < .5 ? -.45 : .45); nev(N, 'decoy', { a: d.a }); } } else if (lit(d.a, 62)) { d.out += dt; if (d.out >= 2.2) { d.on = 0; d.t = 28 + r() * 12; nev(N, 'snuff'); } } }
  if (N.horn > 0) N.horn -= dt; if (N.reveal > 0) N.reveal -= dt;
  if (f.storm) { N.boltT -= dt; if (N.bolt > 0) N.bolt -= dt; if (N.boltT <= 0) { N.boltT = 7 + r() * 9; N.bolt = .4; nev(N, 'bolt'); } }
  // dawn
  if (N.hp <= 0) { N.hp = 0; N.done = { win: false, why: 'The tower fell.' }; return; }
  if (N.t >= N.len) {
    if (f.fin && N.saved >= N.need) { if (!N.fin) { N.fin = 1; nev(N, 'sunrise'); } if (pls.every(p => p.hold === 'lever')) { N.flash = 1; N.done = { win: true, why: 'One blinding flash, and it went home.' }; nev(N, 'flash'); } else if (N.t > N.len + 22) { N.finT = (N.finT || 0) + dt; if (N.finT > 3) { N.finT = 0; N.hp--; nev(N, 'hit'); } } }
    else N.done = N.saved >= N.need ? { win: true, why: 'Dawn. The harbour is full of lights.' } : { win: false, why: `Only ${N.saved} of the ${N.need} ships needed came home.` };
  }
}
// a keeper uses something (one press)
function act(N, id, s) {
  const p = N.pl[id], dw = N.dw; if (!p || N.done) return;
  if (s !== 'wheel' && N.holder === id) N.holder = 0;
  switch (s) {
    case 'wheel': N.holder = N.holder === id ? 0 : N.holder ? N.holder : id; break;
    case 'hatch': if (dw.st === 'top' && !p.carry) { p.carry = 'bucket'; p.load = dw.load; dw.load = 0; dw.st = 'dn2'; nev(N, 'take'); } break;
    case 'fire': if (p.carry === 'bucket') { N.fuel = Math.min(100, N.fuel + p.load * 12); p.carry = null; nev(N, 'feed'); } break;
    case 'horn': if (N.horn <= 0) { N.horn = 14; N.reveal = 8; nev(N, 'horn'); } break;
    case 'bin': if (!p.carry && N.bin > 0) { N.bin--; p.carry = 'coal'; nev(N, 'scoop'); } break;
    case 'dw': if (p.carry === 'coal' && dw.st === 'down' && dw.load < 3) { dw.load++; p.carry = null; nev(N, 'thump'); } break;
    case 'rope': if (dw.st === 'down' && dw.load > 0) { dw.st = 'up2'; nev(N, 'rope'); } break;
    case 'win0': case 'win1': if (N.wins[+s[3]]) { N.wins[+s[3]] = 0; nev(N, 'shut'); } break;
    case 'chute': if (p.carry === 'coal') { if (N.flood > .7) nev(N, 'wet'); else { N.bin = Math.min(10, N.bin + 1); p.carry = null; nev(N, 'thump'); } } break;
    case 'fuse': if (!N.fuse) { N.fuse = 1; N.fuseT = 30 + N.r() * 20; nev(N, 'fixed'); } break;
    case 'brood': if (N.brood > 0) { N.brood--; nev(N, 'whack'); } break;
    case 'armlamp': case 'armdw': { const a = N.arms.find(q => q.w === s.slice(3)); if (a) { a.hp--; nev(N, 'bash', { w: a.w, off: a.hp <= 0 }); } break; }
  }
}
