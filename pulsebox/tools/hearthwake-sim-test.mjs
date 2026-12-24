// Plays whole games of Hearthwake between rivals, with no page and no drawing, and checks the rules hold.
//   node tools/hearthwake-sim-test.mjs                 20 games, mixed worlds
//   node tools/hearthwake-sim-test.mjs --games 6 --type isles --size 1 --speed 1 --seed 50 --v
// Checks: no errors, nothing impossible in the state, every game ends, a save goes on exactly like the original.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/games/hearthwake');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1] === undefined || process.argv[i + 1].startsWith('--') ? true : process.argv[i + 1]; };
export function loadRules() {
  const src = fs.readdirSync(dir).filter(f => /^\d\d-.*\.js$/.test(f) && +f.slice(0, 2) < 40).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  const names = 'newGame,passTurn,startTurn,think,endRealm,murkTurn,worldTick,packGame,loadGame,legacy,citiesOf,unitsOf,flamesOf,songLead,discN,might,look,cityCalc,cityPower,plazasOf,wardsOf,luxOf,opinion,warmthOf,moodOf,FACS,SIZES,SPEEDS,UNITS,DISC,IMPS,WARDS,WONS,RES,TRADS,CREEDS,FAME_WIN,nightNeed,within,hexDist,buildOpts,itemScores,bestWork,siteFor,opinionOf:opinion'.split(',');
  const ctx = `\nglobalThis.HW={${names.map(n => n.includes(':') ? n : n).join(',')},get S(){return S},set S(v){S=v},get EV(){return EV},set EV(v){EV=v},get MN(){return MN}};})();`;
  vm.runInThisContext(src + ctx, { filename: 'hearthwake.js' }); return globalThis.HW;
}

// nothing in the state may be impossible
export function check(H) {
  const S = H.S, bad = [], n = H.MN;
  for (const id in S.units) { const u = S.units[id], help = ['civil', 'siege'].includes(H.UNITS[u.k].cl), s = help ? S.uh : S.ua; if (s[u.t] !== u.id) bad.push(`unit ${id} ${u.k} (realm ${u.r}) is not in its slot at ${u.t}`); if (!(u.hp > 0 && u.hp <= 100)) bad.push(`unit ${id} hp ${u.hp}`); if (u.mp < 0 || Number.isNaN(u.mp)) bad.push(`unit ${id} mp ${u.mp}`); }
  for (let t = 0; t < n; t++) for (const s of [S.ua, S.uh]) if (s[t] && (!S.units[s[t]] || S.units[s[t]].t !== t)) bad.push(`slot at ${t} holds a missing unit ${s[t]}`);
  for (const c of S.cities) { if (!(c.hp > 0)) bad.push(`city ${c.n} hp ${c.hp}`); if (S.own[c.t] !== c.i) bad.push(`city ${c.n} does not own its own hearth`); if (c.pop < 0 || Number.isNaN(c.food)) bad.push(`city ${c.n} pop ${c.pop} food ${c.food}`); const worked = H.within(c.t, 3).filter(t => S.own[t] === c.i && S.imp[t]).length; if (worked > c.pop) bad.push(`city ${c.n} works ${worked} tiles with ${c.pop} families`); }
  for (const R of S.realms) { for (const k of ['ember', 'song', 'fame', 'bank', 'weary']) if (!Number.isFinite(R[k])) bad.push(`realm ${R.i} ${k} is ${R[k]}`); if (R.ember < 0) bad.push(`realm ${R.i} has ${R.ember} Ember`); if (R.inc.some(v => !Number.isFinite(v))) bad.push(`realm ${R.i} income ${R.inc}`); }
  return bad;
}

function play(H, o, opts = {}) {
  H.newGame(o); H.EV = opts.ev ? [] : null; const S = () => H.S; const nights = [], log = { war: 0, peace: 0, taken: 0, fall: 0, pact: 0, deal: 0, wonder: 0, joined: 0, cleared: 0, fights: 0, beastKill: 0, truce: 0, unitsLost: 0 }; let t0 = performance.now(), worst = 0, saved = null; const curve = [];
  const limit = (H.SPEEDS[o.speed].day + H.SPEEDS[o.speed].night) * 4 + 5;
  while (!S().over && S().turn < limit) {
    const a = performance.now(), wasNight = S().night; H.EV = []; for (const _ of H.passTurn()) { /* each step is one realm */ } for (const e of H.EV) { if (log[e.k] !== undefined) log[e.k]++; if (e.k === 'fight') log.fights++; if (e.k === 'die') { if (e.r === 99) log.beastKill++; else log.unitsLost++; } } H.EV = opts.ev ? [] : null; if (wasNight && !S().night) nights.push(S().realms.map(R => R.alive && R.lastNight ? `${R.lastNight.lost}/${R.lastNight.all}` : '-').join(' ')); worst = Math.max(worst, performance.now() - a);
    const bad = check(H); if (bad.length) throw new Error(`turn ${S().turn}: ${bad.slice(0, 5).join('; ')}`);
    if (opts.saveAt === S().turn) saved = H.packGame();
    if (opts.curve) curve.push(S().realms.map(R => ({ alive: R.alive, c: H.citiesOf(R.i).length, p: H.citiesOf(R.i).reduce((q, c) => q + c.pop, 0), inc: R.inc.map(v => Math.round(v)), e: Math.round(R.ember), d: Object.keys(R.disc).length - 1, f: Math.round(R.fame), n: R.nT, u: H.unitsOf(R.i).length, m: Math.round(H.might(R.i)), l: H.legacy(R.i), w: R.wn || 0, pl: R.plz || 0, k: R.kills, h: R.holes })));
  }
  return { log, nights, over: S().over, turn: S().turn, ms: performance.now() - t0, worst, saved, curve, end: H.packGame() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const H = loadRules(), games = +arg('games', 20), v = arg('v', false), types = ['heart', 'twin', 'isles', 'lakes'], seed0 = +arg('seed', 1), wins = {}, people = {}, played = {}; let fails = 0, worst = 0;
  for (let g = 0; g < games; g++) {
    const si = arg('size', null) === null ? g % 3 : +arg('size'), z = H.SIZES[si], seed = seed0 + g * 17, type = arg('type', null) || types[g % 4], speed = +arg('speed', 1);
    const order = [0, 1, 2, 3, 4, 5].map(i => [(i * 2654435761 + seed * 40503) % 1000, i]).sort((a, b) => a[0] - b[0]).map(q => q[1]).slice(0, z.p), o = { seed, w: z.w, h: z.h, type, speed, level: 1, facs: order, human: -1 };
    try {
      const r = play(H, o, { curve: v, saveAt: g === 0 ? 30 : -1, ev: g % 5 === 1 }), S = H.S, O = r.over; worst = Math.max(worst, r.worst); for (const f of order) played[f] = (played[f] || 0) + 1;
      if (!O) { fails++; console.log(`game ${g}: never ended`); continue; } wins[O.how] = (wins[O.how] || 0) + 1; const wf = S.realms[O.r].fac; people[wf] = (people[wf] || 0) + 1;
      console.log(`game ${g} ${type} ${z.n}: ${H.FACS[wf].n} by ${O.how} on turn ${O.turn}  ${Math.round(r.ms)} ms (${r.worst.toFixed(0)} worst)  ` + S.realms.map(R => `${H.FACS[R.fac].n.slice(0, 5)}${R.alive ? '' : '†'} L${H.legacy(R.i)} c${H.citiesOf(R.i).length} d${H.discN(R.i)} f${Math.round(R.fame)} t${R.nT} n${R.nights || 0}`).join(' | '));
      if (v) for (const T of [5, 10, 20, 25, 35, 45, 50, 60, 75, 85, 99]) { const q = r.curve[T - 1]; if (q) console.log(`  t${T}`, q.map(x => x.alive ? `c${x.c} p${x.p} [${x.inc}] e${x.e} d${x.d} f${x.f} tr${x.n} u${x.u} m${x.m} L${x.l} w${x.w} pl${x.pl} k${x.k} h${x.h}` : 'gone').join('\n       ')); }
      console.log('  nights lost/all:', r.nights.join(' || '), ' ', JSON.stringify(r.log)); if (r.saved) { const end = r.end; H.loadGame(r.saved); const lim = 400; let k = 0; while (!H.S.over && k++ < lim) for (const _ of H.passTurn()) { /* go on from the save */ } const same = H.packGame() === end; console.log(same ? '  a loaded save goes on exactly like the original' : '  SAVE DIFFERS from the original'); if (!same) fails++; }
    } catch (e) { fails++; console.log(`game ${g} ${type} ${z.n} seed ${seed}: ERROR ${e.stack.split('\n').slice(0, 6).join('\n')}`); }
  }
  console.log('\nwins:', JSON.stringify(wins), ' worst turn', worst.toFixed(0) + ' ms'); console.log('peoples (won/played):', H.FACS.map((f, i) => `${f.n} ${people[i] || 0}/${played[i] || 0}`).join(', ')); console.log(fails ? `${fails} FAILED` : 'all games finished with no errors'); process.exit(fails ? 1 : 0);
}
