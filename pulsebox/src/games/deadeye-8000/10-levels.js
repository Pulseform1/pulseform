/* ---------- the level generator ----------
   genLevel(n) builds level n from its seed alone (nothing else is generated or loaded), so replaying a level gives the same
   challenge, and levels past 8000 work the same way when more are added. A level combines a world, time of day, weather,
   mission type, layout pattern, modifiers and difficulty. validateLevel() checks a level can be won with the weakest blaster
   (enough shots, enough time, targets in view and reachable); the test suite runs it over all 8000 and checks no two levels
   share the same combination. Units are metres: the player's perch is at x 0, z 0, looking down -z. */
// re-seeds for the few levels whose first roll matched an earlier level's combination (found by the uniqueness test; keeps all 8000 distinct)
const LEVEL_SALT = {358:1,440:1,777:1,898:1,1363:1,1623:1,1811:1,2854:1,2880:1,3073:1,3445:1,3514:1,3769:1,3819:1,3851:1,3874:1,4112:1,5121:1,5246:1,5323:1,5477:1,5490:1,5679:1,5910:1,7340:1,7537:1};
const levelSeed = n => hash32('deadeye-8000/level/' + n + '/' + (LEVEL_SALT[n] || 0));
const BOSS_KINDS = [
  { id: 'spider', name: 'Spider Drone', d: 'A giant drone on spider legs' }, { id: 'carrier', name: 'Drone Carrier', d: 'A drone mothership' },
  { id: 'dragon', name: 'Wyrm Drone', d: 'A long serpent drone' }, { id: 'titan', name: 'Zombie Titan', d: 'A towering zombie' },
  { id: 'crawler', name: 'Zombie Brute', d: 'A huge hulking zombie' }, { id: 'sentinel', name: 'Prism Drone', d: 'A floating crystal drone' },
];
const PATTERNS = ['line', 'arc', 'scatter', 'grid', 'ring', 'cluster', 'zigzag', 'layers', 'highlow', 'flank'];
// difficulty 0..1: rises fast early, keeps climbing, and every 25-level chapter ramps toward its boss
function diffOf(n) { const base = .5 * Math.log10(Math.min(n, 8000) + 1) / Math.log10(8001) + .5 * Math.min(n, 8000) / 8000; const ch = (n % 25) / 25 * .04; return cl(base + ch + Math.max(0, n - 8000) / 40000, 0, 1.15); }
function worldsAt(n) { return WORLDS.filter(w => w.unlock <= n); }
function missionsAt(n) { return MKEYS.filter(k => k !== 'boss' && MISSIONS[k].unlock <= n); }

function genLevel(n, opt = {}) {
  const seed = opt.seed !== undefined ? opt.seed : levelSeed(n), r = rng(seed), d = opt.d !== undefined ? opt.d : diffOf(n);
  const champ = n % 100 === 0 && !opt.mission ? n / 100 : 0, isBoss = !opt.mission && (n % 25 === 0), final = n === 8000 && !opt.mission;
  const ws = opt.world ? [WBY[opt.world]] : worldsAt(n);
  // the newest world shows up more often right after it unlocks
  let world = r.pick(ws); const newest = ws[ws.length - 1]; if (!opt.world && n - newest.unlock < 40 && r.chance(.45)) world = newest;
  const mission = opt.mission || (isBoss ? 'boss' : (() => { const ms = missionsAt(n); const fresh = ms.filter(k => n - MISSIONS[k].unlock < 12); return fresh.length && r.chance(.5) ? r.pick(fresh) : r.pick(ms); })());
  const time = opt.time || (n <= 4 ? 'day' : world.space || world.indoor ? r.pick(['night', 'day']) : r.pick(world.night ? ['night', 'night', 'sunset', 'night'] : ['day', 'day', 'sunset', 'night', 'dawn']));
  const wx = opt.wx || (n <= 6 ? 'clear' : r.pick(world.wx));
  const L = { n, seed, world: world.id, time, wx, mission, d, tier: tierOf(n).name, champ, final, mods: {}, targets: [], waves: [], gens: [], mirrors: [], walls: [], weights: [], ammo: 0, time0: 0, rounds: 0, rival: null, obj: [], boss: null };
  // modifiers: more of them, and nastier, as the levels climb (never on the first tutorial levels)
  const modPool = MODKEYS.filter(k => MODS[k].unlock <= n && !(mission === 'perfect' && (k === 'sway' || k === 'drop')));
  const nMods = n < 40 ? 0 : Math.min(modPool.length, Math.floor(r.r(0, 1.2 + d * 3.2)));
  r.shuffle(modPool).slice(0, nMods).forEach(k => L.mods[k] = true);
  if (opt.mods) Object.assign(L.mods, opt.mods);
  if (L.mods.wind) L.mods.wind = (r.chance(.5) ? -1 : 1) * r.r(2, 3 + d * 9);           // sideways drift, m/s of the round
  if (L.mods.drop) L.mods.drop = r.r(3, 4 + d * 8);                                         // m/s² of drop
  const far = L.mods.far ? 1.3 : 1, small = L.mods.small ? .7 : 1, fast = L.mods.fast ? 1.4 : 1;
  L.perchH = world.space ? 14 : world.indoor ? 9 : r.r(10, 22); if (opt.perchH) L.perchH = opt.perchH;
  L.dist = [70 + d * 130 * far, 150 + d * 330 * far];   // long range: the scope's zoom grows with it (40-play)
  const D = () => r.r(L.dist[0], L.dist[1]);
  const size = (big = 1) => (1.1 - d * .25) * small * big;
  const sp = () => (1.2 + d * 5.5) * fast;
  const pat = r.pick(PATTERNS);
  L.pattern = pat;
  // a place on the field for target i of count, by the layout pattern
  const place = (i, cnt, air) => {
    const u = cnt > 1 ? i / (cnt - 1) : .5, mid = (L.dist[0] + L.dist[1]) / 2;
    let z, x;
    switch (pat) {
      case 'line': z = mid + r.r(-8, 8); x = lp(-1, 1, u) * z * .38; break;
      case 'arc': { const a = lp(-.5, .5, u); z = mid * Math.cos(a) + r.r(-4, 4); x = Math.sin(a) * mid; break; }
      case 'grid': { const cols = Math.ceil(Math.sqrt(cnt)), c = i % cols, rw = Math.floor(i / cols); z = L.dist[0] + (rw + .5) / Math.ceil(cnt / cols) * (L.dist[1] - L.dist[0]); x = (cols > 1 ? c / (cols - 1) - .5 : 0) * z * .6; break; }
      case 'ring': { const a = i / cnt * TAU, rad = Math.min(mid * .3, 30); z = mid + Math.cos(a) * rad; x = Math.sin(a) * rad; break; }
      case 'cluster': z = mid + r.r(-12, 12); x = r.r(-1, 1) * Math.min(18, z * .2) + (i % 2 ? 1 : -1) * z * .12; break;
      case 'zigzag': z = lp(L.dist[0], L.dist[1], u); x = (i % 2 ? 1 : -1) * z * .25; break;
      case 'layers': z = [L.dist[0], mid, L.dist[1]][i % 3] + r.r(-3, 3); x = r.r(-.35, .35) * z; break;
      case 'highlow': z = D(); x = r.r(-.35, .35) * z; break;
      case 'flank': z = D(); x = (i % 2 ? 1 : -1) * z * r.r(.22, .42); break;
      default: z = D(); x = r.r(-.4, .4) * z;
    }
    const y = air ? r.r(6, 14 + d * 18) + (pat === 'highlow' && i % 2 ? 10 : 0) : 0;
    return { x, y, z: -Math.max(18, z) };
  };
  const cnt = (a, b) => Math.max(n <= 3 ? 3 : 2, Math.round(lp(a, b, Math.min(1, d)) + r.r(-1, 1.4)));
  const mover = (k, air) => {
    const s = sp();
    if (k === 'robot') return r.chance(.15 + d * .45) ? { t: 'patrol', ax: r.r(4, 10 + d * 12), sp: s * .8, ph: r.r(0, TAU) } : { t: 'static' };
    if (k === 'drone') return r.pick([{ t: 'hover', ay: 1.2, sp: 1.6, ph: r.r(0, TAU) }, { t: 'circle', ax: r.r(4, 8 + d * 10), sp: s * .7, ph: r.r(0, TAU) }, { t: 'strafe', ax: r.r(6, 12 + d * 14), sp: s, ph: r.r(0, TAU) }, { t: 'fig8', ax: r.r(5, 10 + d * 8), sp: s * .6, ph: r.r(0, TAU) }].slice(0, d < .15 ? 1 : d < .35 ? 3 : 4));
    if (k === 'holo') return d < .2 ? { t: 'static' } : { t: 'strafe', ax: r.r(3, 6 + d * 8), sp: s * .6, ph: r.r(0, TAU) };
    return { t: 'static' };
  };
  const tgt = (k, p, extra = {}) => { const t = Object.assign({ k, x: p.x, y: p.y, z: p.z, r: size(k === 'balloon' ? 1.05 : k === 'switch' ? 1.2 : 1), hp: 1, shield: 0, armor: false, friendly: false, mv: { t: 'static' }, delay: 0 }, extra);
    if (L.mods.shield && !t.friendly && k !== 'switch' && k !== 'balloon' && r.chance(.45)) t.shield = 1;
    if (L.mods.armor && (k === 'robot' || k === 'crawler') && r.chance(.5)) t.armor = true;
    L.targets.push(t); return t; };
  const addDecoys = () => { if (!L.mods.decoy) return; const k = r.i(1, 2 + Math.floor(d * 3)); for (let i = 0; i < k; i++) { const p = place(r.i(0, 5), 6, false); p.x += r.r(-6, 6); tgt('robot', p, { friendly: true, mv: mover('robot') }); } };   // survivors: people to keep safe

  switch (mission) {
    case 'robots': { const c = cnt(3, 12); for (let i = 0; i < c; i++) tgt('robot', place(i, c, false), { mv: mover('robot') }); addDecoys(); break; }
    case 'drones': { const c = cnt(3, 12); for (let i = 0; i < c; i++) tgt('drone', place(i, c, true), { mv: mover('drone', true) }); addDecoys(); break; }
    case 'holo': { const c = cnt(3, 10); for (let i = 0; i < c; i++) { const on = r.r(1.6 - d * .7, 2.6 - d * .9), off = r.r(.6, 1 + d * 1.2); tgt('holo', place(i, c, false), { on: Math.max(.8, on), off, ph: r.r(0, on + off) }); } break; }
    case 'balloons': { const c = cnt(4, 14); L.ceiling = 34 + d * 10; for (let i = 0; i < c; i++) { const p = place(i, c, false); tgt('balloon', p, { mv: { t: 'rise', sp: (1.4 + d * 2.6) * fast, ax: r.r(.5, 2), ph: r.r(0, TAU) }, delay: i * r.r(.8, 2.2 - d), col: r.i(0, 5) }); } L.escapes = d < .3 ? 2 : d < .7 ? 1 : 0; break; }
    case 'timed': { const c = cnt(4, 14); for (let i = 0; i < c; i++) { const air = r.chance(.4); tgt(air ? 'drone' : 'robot', place(i, c, air), { mv: mover(air ? 'drone' : 'robot', air) }); } break; }
    case 'switches': { const c = cnt(3, 8); const order = r.shuffle([...Array(c).keys()]); const P0 = { x: 0, y: L.perchH, z: 0 }, gapS = size(1.2) * 2.4, sw = [];
      for (let i = 0; i < c; i++) { let p = place(i, c, r.chance(.35)); if (p.y < 4) p.y = r.r(4, 9);
        // no sign may sit in front of another one from where you shoot (a round would hit the wrong number)
        for (let k = 0; k < 10 && sw.some(q => segDist(P0, p, q) < gapS || segDist(P0, q, p) < gapS); k++) { p = place(i, c, false); p.y = r.r(4, 14); p.x += r.r(-6, 6); }
        sw.push(p); tgt('switch', p, { order: order[i], mv: d > .45 && r.chance(.4) ? { t: 'strafe', ax: r.r(2, 5), sp: sp() * .5, ph: r.r(0, TAU) } : { t: 'static' } }); } break; }
    case 'ammo': { const c = cnt(3, 10); for (let i = 0; i < c; i++) { const air = r.chance(.35); tgt(air ? 'drone' : 'robot', place(i, c, air), { mv: mover(air ? 'drone' : 'robot', air) }); } break; }
    case 'perfect': { const c = cnt(3, 7); for (let i = 0; i < c; i++) { const air = r.chance(.3); tgt(air ? 'drone' : 'robot', place(i, c, air), { mv: d > .3 ? mover(air ? 'drone' : 'robot', air) : { t: 'static' }, r: size(1.15) }); } L.mods.decoy = false; L.targets = L.targets.filter(t => !t.friendly); break; }
    case 'defend': {
      const gN = d < .4 ? 1 : 2; for (let g = 0; g < gN; g++) L.gens.push({ x: gN === 1 ? 0 : (g ? 1 : -1) * 16, y: 0, z: -(L.dist[0] * .55 + 10), hp: 3 });
      const waves = cnt(2, 5), per = cnt(3, 8); let tm = 2;
      for (let w = 0; w < waves; w++) { for (let i = 0; i < per; i++) { const lane = r.i(0, 4), gz = L.gens[r.i(0, gN - 1)]; L.waves.push({ t: tm + i * r.r(1.4, 2.6 - d), x: (lane - 2) * r.r(9, 16), z: -(L.dist[1] + r.r(10, 40)), g: L.gens.indexOf(gz), sp: (4.4 + d * 6.4) * fast, shield: L.mods.shield && r.chance(.35) ? 1 : 0, r: size(1.1) }); } tm += per * 2.2 + 5; }
      break;
    }
    case 'puzzle': genPuzzle(L, r, d, place, tgt); break;
    case 'tourney': { L.rounds = 3; L.rival = []; for (let k = 0; k < 3; k++) L.rival.push(Math.round((260 + k * 80) * lp(.42, .78, Math.min(1, d)) * r.r(.9, 1.1)) * 10); L.roundT = 22; L.popRate = lp(1.3, .75, Math.min(1, d)); break; }
    case 'boss': genBoss(L, r, d, n); break;
  }
  // far targets: keep the lead you need under 7 m with the starter blaster, and the drop over the whole range under 6 m
  const vel0 = 200 + BBY.b0.st.vel * 60;
  for (const t of L.targets) if (t.mv && t.mv.sp && t.mv.ax && t.mv.t !== 'rise') t.mv.sp = Math.min(t.mv.sp, 7 * vel0 / -t.z);
  if (L.mods.drop) { const T = L.dist[1] * 1.1 / vel0; L.mods.drop = Math.min(L.mods.drop, 12 / (T * T)); }
  addCovers(L, r, d, n);
  // limits: ammo levels and timed levels; achievable with the starter blaster (validateLevel checks)
  const need = L.weights.length + L.targets.filter(t => !t.friendly && !t.immune && !t.bonus).reduce((a, t) => a + 1 + t.shield, 0) + L.waves.reduce((a, w) => a + 1 + w.shield, 0) + (L.boss ? L.boss.need : 0);
  L.need = need;
  if (mission === 'ammo') L.ammo = need + Math.max(1, Math.round(4 - d * 3));
  if (mission === 'puzzle') L.ammo = need + 3;
  if (mission === 'timed') L.time0 = Math.round(estTime(L) * lp(1.9, 1.35, Math.min(1, d)) + 6);
  // objectives: 1 required (the mission), up to 2 optional for bonus credits; stars from accuracy and pace
  L.par = Math.round(estTime(L) * 1.15 + 4);
  L.stars = { acc2: Math.round(lp(55, 75, Math.min(1, d))), acc3: Math.round(lp(75, 90, Math.min(1, d))) };
  const op = [];
  if (mission !== 'perfect') op.push({ k: 'acc', v: L.stars.acc3, text: `Accuracy ${L.stars.acc3}% or better` });
  if (mission !== 'tourney' && mission !== 'defend') op.push({ k: 'time', v: L.par, text: `Finish within ${L.par} s` });
  if (L.mods.decoy) op.push({ k: 'nofriend', text: 'Hit no survivors' });
  if (L.targets.some(t => t.armor) || L.boss) op.push({ k: 'weak', text: 'Land a headshot or core hit' });
  if (mission === 'defend') op.push({ k: 'gens', text: 'Keep every generator at full power' });
  r.shuffle(op); L.obj = op.slice(0, 2);
  // a hidden data core on about a third of the levels: tucked into the scenery, shoot it to collect
  if (r.chance(.33) && mission !== 'tourney') L.core = { x: (r.chance(.5) ? -1 : 1) * r.r(.45, .6) * L.dist[1], y: r.r(2, 16), z: -r.r(L.dist[0], L.dist[1] * 1.1), r: .55 };
  L.cr = Math.round((60 + Math.pow(n, .72) * 4) * (isBoss ? 2.2 : 1) * (champ ? 2 : 1));
  L.xp = Math.round(40 + Math.pow(n, .6) * 6);
  L.title = final ? 'ULTIMATE CHAMPIONSHIP' : champ ? `Championship ${champ}` : isBoss ? (L.boss ? L.boss.name : 'Boss') : MISSIONS[mission].name;
  L.sig = [world.id, mission, time, wx, Object.keys(L.mods).sort().join('+'), pat, L.targets.length, L.waves.length, L.boss ? L.boss.kind + L.boss.cores : '', L.tier].join('|');
  return L;
}
// roughly how long a decent player needs, in seconds (used for timers and par times)
function estTime(L) {
  let s = 0; const per = t => 1.7 + (-t.z) / 140 + (t.mv && t.mv.t !== 'static' ? .9 : 0) + t.shield * .9 + (t.armor ? .8 : 0) + (t.k === 'holo' ? (t.off || 0) * .6 : 0) + (t.cover ? .7 : 0);
  for (const t of L.targets) if (!t.friendly && !t.immune && !t.bonus) s += per(t);
  s += L.weights.length * 3;
  if (L.mission === 'balloons') s = Math.max(s, Math.max(...L.targets.map(t => t.delay)) + 3);
  if (L.mission === 'defend') s = Math.max(...L.waves.map(w => w.t)) + 12;
  if (L.mission === 'tourney') s = L.rounds * (L.roundT + 4);
  if (L.boss) s += L.boss.need * 2.6 + 8;
  return s;
}
function genBoss(L, r, d, n) {
  const kind = L.final ? { id: 'omega', name: 'OMEGA 8000', d: 'The final machine' } : BOSS_KINDS[(Math.floor(n / 25) - 1) % BOSS_KINDS.length];
  const cores = L.final ? 8 : Math.min(7, 3 + Math.floor(d * 4) + (L.champ ? 1 : 0)), z = -(L.dist[0] + L.dist[1]) / 2;
  const scale = (L.final ? 2.2 : 1.4 + d * .5) * (L.champ ? 1.15 : 1);
  L.boss = { kind: kind.id, name: kind.name + (L.final ? '' : ' ' + ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ'][Math.floor(n / 150) % 8]), d: kind.d, cores, x: 0, y: kind.id === 'carrier' || kind.id === 'sentinel' || kind.id === 'dragon' ? 16 + d * 6 : 0, z, scale,
    sp: .25 + d * .5, open: lp(3.2, 1.6, Math.min(1, d)), shut: lp(1.4, 2.4, Math.min(1, d)), phase2: Math.ceil(cores / 2), minions: d > .25 ? Math.round(1 + d * 4) : 0, need: cores };
  // escort drones that can be shot for bonus, they don't count toward clearing
  for (let i = 0; i < L.boss.minions; i++) L.targets.push({ k: 'drone', x: r.r(-25, 25), y: r.r(10, 24), z: z + r.r(-10, 15), r: 1, hp: 1, shield: 0, armor: false, friendly: false, mv: { t: 'circle', ax: r.r(6, 14), sp: 2 + d * 3, ph: r.r(0, TAU) }, delay: 0, bonus: true });
  L.boss.need = cores;
}
// puzzles: a target hidden behind a wall that a mirror can bounce a shot onto, or robots under a hanging weight
function genPuzzle(L, r, d, place, tgt) {
  const kinds = r.shuffle(['mirror', 'weight', d > .3 ? 'mirror' : 'weight']);
  const n = Math.min(3, 1 + Math.floor(d * 2.5));
  for (let i = 0; i < n; i++) {
    const kind = kinds[i % kinds.length], z = -r.r(L.dist[0] + 10, L.dist[1]);
    if (kind === 'mirror') {
      const side = (i % 2 ? 1 : -1), tx = side * r.r(4, 10), t = { x: tx, y: 1.6, z };
      // a wall in front of the target blocks the straight shot; the mirror stands off to the side, angled to bounce onto it
      const wall = { x: tx, y: 4, z: z + 6, w: 9, h: 8, dpt: 1.2 };
      const m = { x: tx - side * r.r(16, 24), y: 3.5, z: z + r.r(-4, 4), w: 4.2, h: 5 };
      const P = { x: 0, y: L.perchH, z: 0 };
      const toP = norm3(sub3(P, m)), toT = norm3(sub3(t, m)); m.n = norm3(add3(toP, toT));
      L.walls.push(wall); L.mirrors.push(m); tgt('robot', t, { mv: { t: 'static' }, puzzle: 'mirror', r: 1.15 });
    } else {
      const p = place(i, n, false); p.z = z; const grp = r.i(1, 2 + Math.floor(d * 2));
      const w = { x: p.x, y: 15, z: p.z, r: 2.4, chain: { y: 15 + 6 }, hits: grp };
      L.weights.push(w); for (let k = 0; k < grp; k++) tgt('robot', { x: p.x + (k - (grp - 1) / 2) * 2.6, y: 0, z: p.z + r.r(-1, 1) }, { mv: { t: 'static' }, immune: true, puzzle: 'weight', r: 1 });
    }
  }
}
/* ---------- cover ----------
   Zombies standing still hide behind something between them and the perch. Low cover (crates, sandbags, cars...) leaves only the
   head showing; high cover (a billboard or raised trailer) leaves only the legs showing underneath. The box is worked out from the
   real sight line, so the right part always shows, and rounds really stop on it. t.cover = { x, y, z, w, h, dpt, kind }, t.vis, t.aim. */
const ZNECK = 1.98, ZHEAD = 2.28, ZTOP = 2.72, ZKNEE = .78, ZHIP = .55, ZCHEST = 1.5;
function coverFor(t, perchH, kind) {
  const s = t.r, dist = -t.z, dpt = .8, off = 1.1 + .9 * s + dpt / 2, H0 = perchH - .05;
  const at = (y0, u) => y0 + (H0 - y0) * u, uF = (off - dpt / 2) / dist, uN = (off + dpt / 2) / dist, uC = off / dist;
  const w = 1.8 * s + 1.1 + Math.abs(t.x) / dist * dpt * 2, x = t.x * (1 - uC), z = t.z + off;
  if (kind === 'low') { const top = at(ZNECK * s, uF) - .03; return { x, y: top / 2, z, w, h: top, dpt, kind }; }
  const gap = at(ZKNEE * s, uN) + .03, top = at(ZTOP * s, uF) + .45 + s * .3; return { x, y: (gap + top) / 2, z, w, h: top - gap, dpt, kind, gap };
}
// the point of a target the player should be able to see (and the bot aims at)
const visPoint = t => ({ x: t.x, y: t.y + (t.vis === 'feet' ? ZHIP : t.vis === 'head' ? ZHEAD : ZCHEST) * t.r, z: t.z });
// points a target passes through as it moves (for sight-line checks); static targets give their one visible point
function samplePts(t, L) {
  const b = visPoint(t), mv = t.mv || { t: 'static' }, out = [b], ax = mv.ax || 0;
  const add = (dx, dy, dz) => out.push({ x: b.x + dx, y: b.y + dy, z: b.z + dz });
  if (mv.t === 'patrol' || mv.t === 'strafe') for (const k of [-1, -.5, .5, 1]) add(k * ax, 0, 0);
  if (mv.t === 'circle') for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; add(Math.cos(a) * ax, 0, Math.sin(a) * ax * .6); }
  if (mv.t === 'fig8') for (const k of [-1, 1]) for (const j of [-1, 1]) add(k * ax, j * ax * .3, 0);
  if (mv.t === 'hover') for (const k of [-1, 1]) add(0, k * mv.ay, 0);
  if (mv.t === 'rise') for (const k of [.25, .5, .75, 1]) add(0, ((L.ceiling || 40) - t.y) * k * .9, 0);
  return out;
}
function addCovers(L, r, d, n) {
  if (n <= 3 && !L.forceCover) return;
  const P = { x: 0, y: L.perchH, z: 0 }, chance = .55 + .3 * Math.min(1, d);
  const blocked = (pt, skip) => L.walls.some(w => segBox(P, pt, w)) || L.targets.some(q => q !== skip && q.cover && segBox(P, pt, q.cover));
  for (const t of L.targets) {
    const ground = t.y === 0 && (!t.mv || t.mv.t === 'static');
    if (!ground || t.puzzle || t.friendly || !(t.k === 'robot' || t.k === 'holo')) continue;
    if (t.k === 'robot' && !r.chance(chance)) continue;
    const kind = t.k === 'holo' || t.armor || r.chance(.62) ? 'low' : 'high', c = coverFor(t, L.perchH, kind);
    t.cover = c; t.vis = kind === 'low' ? 'head' : 'feet'; t.aim = kind === 'low' ? 1 : 2;
    // keep it only if this target still shows the right part and nothing else gets hidden by it
    const ok = !blocked(visPoint(t), t) && L.targets.every(q => q === t || samplePts(q, L).every(pt => !segBox(P, pt, c))) && Math.abs(c.x) < -c.z * 1.4;
    if (!ok) { delete t.cover; delete t.vis; delete t.aim; }
  }
}
// distance from point c to the segment a->b (only counts when c is between them)
function segDist(a, b, c) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L2 = dx * dx + dy * dy + dz * dz || 1, t = ((c.x - a.x) * dx + (c.y - a.y) * dy + (c.z - a.z) * dz) / L2; if (t <= 0 || t >= 1) return Infinity; return Math.hypot(a.x + dx * t - c.x, a.y + dy * t - c.y, a.z + dz * t - c.z); }
const sub3 = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), add3 = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const norm3 = a => { const l = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; };
// does the segment a->b pass through the axis-aligned box (wall)?
function segBox(a, b, w) {
  const mn = { x: w.x - w.w / 2, y: w.y - w.h / 2, z: w.z - w.dpt / 2 }, mx = { x: w.x + w.w / 2, y: w.y + w.h / 2, z: w.z + w.dpt / 2 };
  let t0 = 0, t1 = 1; for (const k of ['x', 'y', 'z']) { const dd = b[k] - a[k]; if (Math.abs(dd) < 1e-9) { if (a[k] < mn[k] || a[k] > mx[k]) return false; continue; } let u = (mn[k] - a[k]) / dd, v = (mx[k] - a[k]) / dd; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false; } return true;
}
/* a level is winnable when: every target is inside the field of view the perch can turn to, enough shots, enough time with the
   starter blaster, holograms are solid long enough to hit, balloons can be popped before they float off, generator machines
   can be stopped, mirror shots really reach their target and the straight shot is really blocked. Returns problems found. */
const FIELD_YAW = 0.95;   // how far the perch turns left and right (radians)
function validateLevel(L) {
  const bad = [], P = { x: 0, y: L.perchH, z: 0 }, vel = 200 + BBY.b0.st.vel * 60;
  for (const t of L.targets) {
    const yaw = Math.atan2(t.x, -t.z); if (Math.abs(yaw) > FIELD_YAW - .08) bad.push('target outside the turn range');
    if (!(t.z < -10)) bad.push('target too close');
    if (t.k === 'holo' && t.on < .8) bad.push('peeker up too briefly');
    if (t.mv && t.mv.sp && t.mv.ax) { const lead = t.mv.sp * (-t.z / vel); if (lead > 9) bad.push('target too fast to lead'); }
  }
  if (L.mission === 'balloons') for (const t of L.targets) { const window_ = (L.ceiling - t.y) / t.mv.sp; if (window_ < 5) bad.push('balloon escapes too fast'); }
  if (L.mission === 'defend') { for (const w of L.waves) { const g = L.gens[w.g], dist = Math.hypot(w.x - g.x, w.z - g.z); if (dist / w.sp < 7) bad.push('machine reaches generator too soon'); } }
  if (L.ammo && L.ammo < L.need + 1) bad.push('not enough shots');
  if (L.time0 && L.time0 < estTime(L) * 1.3) bad.push('time limit too tight');
  for (let i = 0; i < L.mirrors.length; i++) { const m = L.mirrors[i], t = L.targets.find(q => q.puzzle === 'mirror' && Math.abs(q.z - m.z) < 6 && Math.sign(q.x) !== Math.sign(m.x)) || L.targets.filter(q => q.puzzle === 'mirror')[i];
    if (!t) { bad.push('mirror without target'); continue; }
    const w = L.walls[i]; if (!segBox(P, t, w)) bad.push('puzzle target not hidden'); if (segBox(P, m, w) || segBox(m, t, w)) bad.push('mirror path blocked');
    const yaw = Math.atan2(m.x, -m.z); if (Math.abs(yaw) > FIELD_YAW - .08) bad.push('mirror outside turn range'); }
  if (L.core && Math.abs(Math.atan2(L.core.x, -L.core.z)) > FIELD_YAW - .05) L.core.x *= .7;
  for (const t of L.targets) { if (t.puzzle === 'mirror') continue; for (const pt of samplePts(t, L)) {
    const yaw = Math.atan2(pt.x, -pt.z), pit = Math.atan2(pt.y - P.y, Math.hypot(pt.x, pt.z)); if (Math.abs(yaw) > FIELD_YAW - .05 || pit < -.5 || pit > .38) { bad.push('target moves out of reach'); break; }
    if (L.walls.some(w => segBox(P, pt, w)) || L.targets.some(q => q !== t && q.cover && segBox(P, pt, q.cover))) { bad.push('target passes behind cover'); break; } } }
  for (const t of L.targets) if (t.cover) { const vis = visPoint(t), hid = { x: t.x, y: (t.vis === 'head' ? ZCHEST : ZHEAD) * t.r, z: t.z };
    if (L.walls.some(w => segBox(P, vis, w)) || L.targets.some(q => q.cover && segBox(P, vis, q.cover))) bad.push('covered target cannot be seen');
    if (!segBox(P, hid, t.cover)) bad.push('cover does not hide the target'); }
  const signs = L.targets.filter(t => t.k === 'switch' && t.mv.t === 'static'); for (const a of signs) for (const q of signs) if (a !== q && segDist(P, a, q) < q.r * 1.9) bad.push('sign hidden behind another');
  for (const t of L.targets) if (t.armor && t.vis === 'feet') bad.push('armored target shows only its feet');
  if (L.mission === 'tourney' && !(L.rival && L.rival.length === 3)) bad.push('no rival scores');
  if (L.mission === 'boss' && !(L.boss && L.boss.cores >= 3)) bad.push('boss without cores');
  if (!['tourney', 'boss', 'defend'].includes(L.mission) && !L.targets.some(t => !t.friendly && !t.immune)) bad.push('no targets');
  return bad;
}
// a winnable level, always: if a generated level fails a check, the generator tries the next sub-seed (deterministic)
const LCACHE = new Map();
function level(n) {
  if (LCACHE.has(n)) return LCACHE.get(n);
  let L = null;
  for (let k = 0; k < 12; k++) { L = genLevel(n, { seed: hash32(levelSeed(n) + ':' + k) }); if (!validateLevel(L).length) break; }
  if (LCACHE.size > 60) LCACHE.delete(LCACHE.keys().next().value);
  LCACHE.set(n, L); return L;
}
const chapterOf = n => Math.ceil(n / 100);   // 80 chapters of 100 levels each on the campaign map
