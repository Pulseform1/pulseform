/* ---------- the extra modes ----------
   Endless     waves that keep coming, each harder; clear a wave before its timer runs out or lose a life (three lives)
   Time Trial  60 seconds, targets keep appearing, score as much as you can
   Boss Arena  fight any boss you have already beaten, again, for score
   Practice    any level you have reached, nothing can fail, the targets come back when you clear them
   Puzzle      50 hand-checked trick-shot levels (mirrors and weights)
   Championship replay any championship you have reached, for your best score
   Free Play   pick the world, time, weather, mission and difficulty */
const MODE_INFO = [
  { id: 'endless', name: 'Endless', d: 'Wave after wave. Clear each before its timer runs out. Three lives.', unlock: 8, icon: '∞' },
  { id: 'trial', name: 'Time Trial', d: 'Sixty seconds. Targets keep coming. Score as much as you can.', unlock: 5, icon: '⏱' },
  { id: 'arena', name: 'Boss Arena', d: 'Fight any boss you have already beaten again.', unlock: 26, icon: '☠' },
  { id: 'practice', name: 'Practice', d: 'Any level you have reached. Nothing fails; targets come back.', unlock: 1, icon: '◎' },
  { id: 'puzzle', name: 'Puzzle', d: '50 trick-shot puzzles with mirrors and falling weights.', unlock: 33, icon: '◇' },
  { id: 'champ', name: 'Championship', d: 'Replay championships you have reached for your best score.', unlock: 101, icon: '♛' },
  { id: 'free', name: 'Free Play', d: 'Choose the world, time, weather, mission and difficulty.', unlock: 12, icon: '✦' },
];
const PUZZLE_COUNT = 50;
const puzzleLevel = i => { let L = null; for (let k = 0; k < 12; k++) { L = genLevel(40 + i * 18, { mission: 'puzzle', seed: hash32('deadeye-puzzle/' + i + '/' + k), d: Math.min(1, .12 + i * .018) }); if (!validateLevel(L).length) break; } L.title = 'Puzzle ' + (i + 1); L.pz = i; return L; };
// a wave of fresh targets for Endless and Time Trial: borrowed from a generated level at this difficulty, in the run's world
function waveTargets(world, d, seed, kinds, perchH) {
  const ms = kinds || ['robots', 'drones', 'holo'];
  const r = rng(seed), L = genLevel(200, { mission: r.pick(ms), world, seed, d: Math.min(1.1, d), perchH });   // same perch height, so the cover lines up
  return { L, list: L.targets.filter(t => !t.bonus && t.k !== 'balloon') };
}
function startMode(id, opt = {}) {
  closeAllScreens();
  const unlockedWorlds = worldsAt(Math.max(1, S.lvl));
  if (id === 'endless' || id === 'trial') {
    const ar = opt.arena && ARENAS.find(a => a.id === opt.arena);
    const world = ar ? ar.w : (opt.world || rng(Date.now() >>> 0).pick(unlockedWorlds).id), seed = (Date.now() ^ 0x5eed) >>> 0;
    const w0 = waveTargets(world, id === 'trial' ? .3 : .08, seed);
    const L = w0.L; L.mission = id === 'trial' ? 'robots' : w0.L.mission; L.time = ar ? ar.time : L.time; L.mods = {}; L.ammo = 0; L.time0 = id === 'trial' ? 60 : 0; L.obj = []; L.core = null; L.walls = []; L.mirrors = []; L.weights = [];
    L.targets = w0.list.map(t => Object.assign({}, t, { friendly: false, shield: 0, delay: 0 })); L.title = id === 'trial' ? 'Time Trial' : 'Endless';
    startLevel(L, id, { noIntro: true });
    const P = PLAY; P.run = { seed, wave: 1, lives: 3, waveT: id === 'endless' ? waveTime(1, L.targets.length) : 0, kills: 0, spawned: 0, world };
    if (id === 'trial') S.st.timed++;
    showMsg(id === 'trial' ? '60 seconds — go!' : 'Wave 1');
    return;
  }
  if (id === 'arena') { const L = JSON.parse(JSON.stringify(level(opt.n))); L.obj = []; L.core = null; startLevel(L, 'arena'); return; }
  if (id === 'practice') { const L = JSON.parse(JSON.stringify(level(opt.n))); L.time0 = 0; L.ammo = 0; L.core = null; startLevel(L, 'practice'); S.st.practice++; return; }
  if (id === 'puzzle') { startLevel(puzzleLevel(opt.i), 'puzzle'); return; }
  if (id === 'champ') { startLevel(JSON.parse(JSON.stringify(level(opt.n))), 'champ'); return; }
  if (id === 'free') {
    const n = Math.max(10, Math.round(lp(10, 4000, opt.d))), m = opt.mission === 'any' ? null : opt.mission;
    let L = null; for (let k = 0; k < 12; k++) { L = genLevel(n, { mission: m || rng(Date.now() + k).pick(MKEYS.filter(x => x !== 'boss')), world: opt.world, time: opt.time, wx: opt.wx, seed: (Date.now() + k * 7919) >>> 0, d: opt.d }); if (!validateLevel(L).length) break; }
    L.title = 'Free Play'; startLevel(L, 'free'); S.st.freePlays++; return;
  }
}
const waveTime = (w, n) => Math.round(10 + n * 3.2 - Math.min(6, w * .25));
// called by 40-play when something dies in Endless or Time Trial
function modeKill(ob) { const P = PLAY; if (!P.run) return; P.run.kills++; if (P.mode === 'trial') { P.timeLeft = Math.min(60, P.timeLeft + .6); } }
function modeStep(dt) {
  const P = PLAY; if (!P || P.state !== 'aim' || P.ended) return;
  if (P.mode === 'practice') {
    // the targets come back once you clear them
    const left = P.objs.filter(o => o.alive && !o.t.friendly && !o.t.bonus && !o.t.immune).length + P.weights.filter(w => w.state === 'hang').length;
    if (!left && !P.proj.length && !(P.boss && !P.boss.dead) && P.t > 1) { P.objs.forEach(o => { if (!o.alive) dropObj(o); }); P.objs = P.objs.filter(o => o.alive); for (const t of P.L.targets) addObj(Object.assign({}, t, { delay: 0 }), P.rnd); P.weights.forEach(w => { w.state = 'hang'; w.y = w.w.y; w.vy = 0; w.o.userData.block.position.y = w.y; w.o.userData.chain.visible = true; }); showMsg('Targets reset'); }
    if (P.boss && P.boss.dead && !P.ended) { P.ended = true; IN.hold = false; setTimeout(() => { if (PLAY === P && P.state !== 'end') showResults(true, '', computeResults(true)); }, 1600); }
    return;
  }
  const R_ = P.run; if (!R_) return;
  if (P.mode === 'trial') {
    // keep about five targets up at all times
    const alive = P.objs.filter(o => o.alive).length;
    if (alive < 5) { R_.spawned++; const w = waveTargets(R_.world, .3 + R_.kills * .012, hash32(R_.seed + ':t' + R_.spawned), null, P.L.perchH); for (const t of w.list.slice(0, 5 - alive)) addObj(Object.assign({}, t, { friendly: false, shield: 0, delay: 0 }), P.rnd); }
    P.hudExtra = `${R_.kills} down`;
    return;
  }
  // endless
  R_.waveT -= dt;
  const alive = P.objs.filter(o => o.alive && !o.t.friendly).length;
  if (!alive && !P.proj.length) {
    R_.wave++; S.st.endlessBest = Math.max(S.st.endlessBest, R_.wave - 1); chProgress('endless', R_.wave - 1, true);
    P.score += 250 * (R_.wave - 1); SFX('round');
    P.objs.forEach(dropObj); P.objs = [];
    const kinds = R_.wave > 6 ? ['robots', 'drones', 'holo', 'switches'] : ['robots', 'drones', 'holo'];
    const w = waveTargets(R_.world, .08 + R_.wave * .045, hash32(R_.seed + ':w' + R_.wave), kinds, P.L.perchH);
    w.list.forEach(t => addObj(Object.assign({}, t, { delay: 0, friendly: R_.wave > 4 && t.friendly }), P.rnd)); P.nextSwitch = 0;
    R_.waveT = waveTime(R_.wave, w.list.length); showMsg('Wave ' + R_.wave);
  } else if (R_.waveT <= 0) {
    R_.lives--; SFX('hurt'); flashScreen('#ff3b3b'); shake(.8);
    if (R_.lives <= 0) return endRun('Out of lives on wave ' + R_.wave + '.');
    showMsg('Too slow! ' + R_.lives + (R_.lives === 1 ? ' life' : ' lives') + ' left'); R_.waveT = waveTime(R_.wave, alive) * .7;
  }
  P.hudExtra = `WAVE ${R_.wave} · ${'♥'.repeat(R_.lives)}${'♡'.repeat(3 - R_.lives)} · ${Math.max(0, Math.ceil(R_.waveT))} s`;
}
function trialEnd() { endRun('Time!'); }
function endRun(why) {
  const P = PLAY; if (!P || P.ended) return; P.ended = true; P.state = 'end'; IN.hold = false; SFX('win'); music('menu');
  const res = computeResults(true); res.run = { mode: P.mode, wave: P.run.wave, kills: P.run.kills, why };
  if (P.mode === 'trial') S.st.trialBest = Math.max(S.st.trialBest, P.run.kills);   // the Time Trial achievements count targets hit in one run
  setTimeout(() => { if (PLAY === P) showResults(true, why, res); }, 600);
}
// a local table of best runs (top 10). These are stored on this device only.
function addRecord(kind, score, label) {
  const t = S.recs[kind] || (S.recs[kind] = []); t.push({ s: Math.round(score), l: label, d: Date.now(), n: S.name }); t.sort((a, b) => b.s - a.s); t.length = Math.min(10, t.length);
  return t.findIndex(x => x.s === Math.round(score) && x.l === label);
}
