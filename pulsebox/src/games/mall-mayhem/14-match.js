// Match flow for every mode: who plays, which rounds, scoring between rounds, awards and rewards at the end.
const MODES = {
  mayhem: { name: 'Mayhem Mode', icon: '🌀', desc: 'Five minutes before the mall closes. Coin dashes, random minigames and chaos everywhere.', online: true },
  party: { name: 'Party Mode', icon: '🎉', desc: 'Minigame after minigame. Most Mayhem Points wins.', online: true },
  team: { name: 'Team Battle', icon: '⚔️', desc: 'Team Sale against Team Bargain. Win rounds together.', online: true },
  free: { name: 'Free Roam', icon: '🛍️', desc: 'Explore the mall, find secrets, practise any minigame.', online: true },
  endless: { name: 'Endless Chaos', icon: '🌪️', desc: 'Survive as the chaos gets wilder. Three hearts. How long can you last?', online: false },
  daily: { name: 'Daily Challenge', icon: '📅', desc: 'Five rounds, the same for everyone today. One best score counts.', online: false }
};
function makeLocalPlayer() {
  return makePlayer({ id: G.myId || 1, name: S.nm, local: true, look: Object.assign({}, S.look), col: BODY_COLS[S.look.col] || PLAYER_COLS[0] });
}
const BOT_SK = { chill: .22, normal: .45, ruthless: .85 };
function botSkillBase() { return BOT_SK[S.set.bots] || BOT_SK.normal; }
function addBots(n, seed) {
  const r = seed != null ? rng(seed) : R, used = new Set(G.players.map(p => p.name));
  for (let i = 0; i < n; i++) {
    let nm; do { nm = r.pick(BOT_NAMES); } while (used.has(nm) && used.size < BOT_NAMES.length); used.add(nm);
    const bp = makePlayer({ id: 100 + G.players.length, name: nm, bot: true, look: BOT_LOOKS(), col: PLAYER_COLS[G.players.length % 8] });
    bp.bot_.skill = clamp(botSkillBase() + (r() - .5) * .2, .12, 1);
    G.players.push(bp);
  }
}
// pick n minigames, mixing stores and never repeating within a match
function pickMgs(n, r = R, teams = false) {
  let pool = MG_LIST.filter(d => !teams || d.teams);
  const recent = (S.recentMg || []).slice(-6);
  pool = r.shuffle(pool).sort((a, b) => recent.includes(a.id) - recent.includes(b.id));
  const out = []; for (const d of pool) { if (out.length >= n) break; if (out.length && out[out.length - 1].store === d.store && pool.length > n + 2) continue; out.push(d.id); }
  while (out.length < n && pool.length) out.push(r.pick(pool).id);
  S.recentMg = (S.recentMg || []).concat(out).slice(-10);
  return out;
}
function startMatch(mode, o = {}) {
  AU.init();
  const online = G.online;
  const seed = mode === 'daily' ? hashStr('mm-daily-' + dayKey()) : (o.seed || R.int(1e9));
  const r = rng(seed);
  if (!online) {
    G.host = true; G.players = [];
    const me = makeLocalPlayer(); G.players.push(me); G.me = me;
    const total = mode === 'endless' || mode === 'free' ? (mode === 'free' ? 4 : 1) : (o.players || S.set.players || 6);
    addBots(total - 1, mode === 'daily' ? seed : null);
  }
  G.players.forEach((p, i) => { p.slot = i; p.score = 0; p.rs = 0; p.team = -1; p.stats = { shoves: 0, shoved: 0, falls: 0, golds: 0, secrets: 0, cart: 0, mgwins: 0, jumps: 0, coins: 0, chaos: 0, places: [] }; p.col = p.local ? p.col : PLAYER_COLS[i % 8]; });
  const teams = mode === 'team';
  if (teams) { const order = r.shuffle(G.players); order.forEach((p, i) => { p.team = i % 2; }); }
  let plan;
  if (mode === 'mayhem') { const m = pickMgs(4, r); plan = [{ roam: 30 }, { mg: m[0] }, { roam: 25 }, { mg: m[1] }, { roam: 25 }, { mg: m[2] }, { mg: m[3], final: 1 }]; }
  else if (mode === 'party') plan = pickMgs(o.rounds || S.set.rounds || 5, r).map((id, i, a) => ({ mg: id, final: i === a.length - 1 }));
  else if (mode === 'team') plan = pickMgs(o.rounds || 5, r, true).map((id, i, a) => ({ mg: id, final: i === a.length - 1 }));
  else if (mode === 'daily') plan = pickMgs(5, r).map((id, i, a) => ({ mg: id, final: i === a.length - 1 }));
  else if (mode === 'practice') plan = [{ mg: o.mg, practice: 1 }];
  else if (mode === 'free') plan = [{ free: 1 }];
  else if (mode === 'endless') plan = [{ endless: 1 }];
  G.match = { mode, plan, i: 0, seed, teams, teamScore: [0, 0], played: [], startT: G.t, clock: mode === 'mayhem' ? 300 : 0, ranksBefore: null };
  G.endless = null;
  setScreen('game');
  if (online && G.host) netSend({ t: 'match', mode, seed, plan, roster: G.players.map(p => ({ id: p.id, team: p.team, slot: p.slot, bot: p.bot, name: p.name, look: p.look, col: p.col })) });
  nextStep();
}
function nextStep() {
  const M = G.match; if (!M) return;
  if (M.i > 0 && M.plan[M.i - 1].mg) M.ranksBefore = rankRound(G.players.map(p => Object.assign({}, p, { rs: p.score }))).map(p => p.id);
  const st = M.plan[M.i++];
  if (!st) { endMatch(); return; }
  M.cur = st;
  if (G.online && G.host) netSend({ t: 'step', i: M.i - 1, seed: M.seed + M.i * 101 });
  runStep(st, M.seed + M.i * 101);
}
function runStep(st, seed) {
  hideIntro(); hideResults();
  if (st.roam) { enterMall('mayhem'); G.roamT = st.roam; banner('COIN DASH!', 'Grab coins and chaos before the next challenge', '#ffd23f'); }
  else if (st.mg) { loadRound(st.mg, seed); if (st.final && G.match.mode !== 'practice') { G.s.final = 1; } G.match.played.push(st.mg); }
  else if (st.free) { enterMall('free'); banner('FREE ROAM', 'Explore! Stand on a glowing pad to practise a minigame', '#3fe0b0'); tip('roam'); }
  else if (st.endless) { enterMall('endless'); startEndlessState(); banner('ENDLESS CHAOS', 'Survive as long as you can. Three hearts!', '#ff5fa2'); }
}
function startPractice(id) {
  const prev = G.match;
  G.practiceReturn = prev && prev.mode === 'free';
  startMatch('practice', { mg: id, players: 4 });
}
// host: every frame of a match
function matchUpdate(dt) {
  const M = G.match; if (!M) return;
  if (M.mode === 'mayhem' && !(G.s && G.s.freeze && G.s.phase === 'intro')) M.clock = Math.max(0, M.clock - dt);
  if (G.roam === 'mayhem' && G.host) {
    G.roamT -= dt;
    eventsTick(dt, EVENT_IDS);
    if (G.roamT <= 0) nextStep();
  } else if (G.roam === 'free' && G.host) eventsTick(dt, ['balls', 'lowgrav', 'golden', 'flashmob', 'secretstore', 'blackout', 'inflate']);
  else if (G.roam === 'endless' && G.host) eventsTick(dt, EVENT_IDS.filter(e => e !== 'double' && e !== 'golden' && e !== 'flashmob'));
}
bus.on('roundOver', () => {
  if (!G.host || !G.match) return;
  if (G.match.mode === 'practice') { endPractice(); return; }
  nextStep();
});
bus.on('endlessOver', () => { setTimeout(() => endMatch(), 1400); });
function endPractice() {
  const me = G.me, place = me ? (G.s.res || []).find(r => r.id === me.id) : null;
  if (place && place.place === 1) { stat('mgwins'); reward(40, 30, 'Practice win!'); }
  if (G.practiceReturn) { G.match = null; startMatch('free'); } else { G.match = null; setScreen('menu'); }
}
// awards: funny titles from what happened in the match
const AWARDS = [
  { id: 'menace', name: 'Biggest Menace', v: p => p.stats.shoves, line: n => `Shoved ${n} shoppers. Mall security is on the way.` },
  { id: 'cart', name: 'Cart Champion', v: p => p.stats.cart + (p.stats.cartwins || 0) * 100, line: n => `Pushed carts like a pro.` },
  { id: 'secret', name: 'Secret Hunter', v: p => p.stats.golds * 3 + p.stats.secrets * 2 + p.stats.coins * .05, line: n => `Sniffed out every golden deal.` },
  { id: 'clutch', name: 'Clutch Player', v: p => p.stats.clutch || 0, line: n => `Climbed ${n} places in the final round!` },
  { id: 'chaos', name: 'Chaos King', v: p => p.stats.chaos, line: n => `Scored the most while the mall fell apart.` },
  { id: 'unlucky', name: 'Unluckiest Player', v: p => p.stats.falls * 2 + p.stats.shoved, line: n => `Knocked down or lost ${n} times. Someone get them a plaster.` },
  { id: 'air', name: 'Frequent Flyer', v: p => p.stats.jumps, line: n => `Jumped ${n} times. Has never touched the floor.` },
  { id: 'machine', name: 'Minigame Machine', v: p => p.stats.mgwins, line: n => `Won ${n} minigame${n === 1 ? '' : 's'}.` }
];
function computeAwards() {
  const out = [], given = new Set();
  for (const a of R.shuffle(AWARDS)) {
    let best = null, bv = 0; for (const p of G.players) { const v = a.v(p) || 0; if (v > bv) { bv = v; best = p; } }
    if (!best || bv <= 0) continue;
    if (given.has(best.id) && out.length >= 3) continue;
    given.add(best.id); out.push({ a, p: best, n: Math.round(bv) });
    if (out.length >= 5) break;
  }
  return out;
}
// a player's highlight for the summary
function highlight(p) {
  const s = p.stats, opts = [];
  if (s.mgwins) opts.push([s.mgwins * 3, `Won ${s.mgwins} minigame${s.mgwins > 1 ? 's' : ''}`]);
  if (s.golds) opts.push([5, 'Grabbed a Golden Deal']);
  if (s.shoves > 4) opts.push([s.shoves / 3, `Bonked ${s.shoves} people`]);
  if (s.falls > 2) opts.push([s.falls, `Fell off ${s.falls} times`]);
  if (s.clutch) opts.push([s.clutch * 2, `Final round comeback (+${s.clutch} places)`]);
  if (s.coins > 8) opts.push([s.coins / 6, `Collected ${s.coins} coins`]);
  if (s.jumps > 40) opts.push([s.jumps / 30, `${s.jumps} jumps`]);
  opts.sort((a, b) => b[0] - a[0]);
  return opts.length ? opts[0][1] : 'Just happy to be here';
}
function endMatch() {
  const M = G.match; if (!M) return;
  G.events.forEach(e => e.def.stop && e.def.stop(e)); G.events = []; G.dark = 0; G.grav = 1; G.slip = false; G.flood = false; G.conveyor = null;
  if (M.mode === 'free') { G.match = null; setScreen('menu'); return; }
  const order = G.players.slice().sort((a, b) => b.score - a.score);
  // clutch: places gained in the last round
  if (M.ranksBefore) order.forEach((p, i) => { const b = M.ranksBefore.indexOf(p.id); if (b > i) p.stats.clutch = b - i; });
  const me = G.me, myPlace = order.indexOf(me) + 1;
  let teamWin = -1; if (M.teams) teamWin = M.teamScore[0] === M.teamScore[1] ? -1 : M.teamScore[0] > M.teamScore[1] ? 0 : 1;
  const won = M.mode === 'endless' ? false : M.teams ? teamWin === me.team : myPlace === 1;
  const sum = { mode: M.mode, order: order.map(p => ({ id: p.id, name: p.name, score: Math.round(p.score), col: p.col, look: p.look, local: p.local, team: p.team, hl: highlight(p) })), awards: computeAwards().map(x => ({ name: x.a.name, who: x.p.name, id: x.p.id, line: x.a.line(x.n), col: x.p.col, look: x.p.look })), place: myPlace, won, teamWin, teamScore: M.teamScore };
  // rewards (local player only)
  if (M.mode !== 'practice') {
    const mp = Math.round(me.score);
    let xp = 120 + Math.round(mp / 18) + (won ? 120 : 0), bucks = 60 + Math.round(mp / 12) + (won ? 100 : 0);
    if (M.mode === 'endless') { xp = 60 + Math.round(mp / 10); bucks = 30 + Math.round(mp / 8); }
    sum.xp = xp; sum.bucks = bucks;
    stat('matches'); stat('points', mp);
    if (won) stat('wins');
    if (me.stats.mgwins) stat('mgwins', me.stats.mgwins);
    if (G.online) stat('online');
    if (M.teams && won) stat('teamwins');
    if (won && me.stats.clutch) stat('clutch');
    if (won && me.stats.mgwins >= M.played.length && M.played.length >= 3) stat('flawless');
    if (M.mode === 'endless') { stat('endlessbest', mp, true); }
    if (M.mode === 'daily') { stat('dailies'); if (S.daily.day !== dayKey()) S.daily = { day: dayKey(), best: 0, tries: 0 }; S.daily.tries++; sum.dailyBest = mp > S.daily.best; S.daily.best = Math.max(S.daily.best, mp); }
    const lbk = M.mode === 'mayhem' ? 'mayhem' : M.mode === 'endless' ? 'endless' : M.mode === 'daily' ? 'daily' : M.mode === 'party' ? 'party' : null;
    if (lbk) { const L = S.lb[lbk]; L.push({ s: mp, d: dayKey(), w: won ? 1 : 0, n: G.players.length }); L.sort((a, b) => b.s - a.s); L.length = Math.min(L.length, 10); sum.rank = L.findIndex(x => x.s === mp) + 1; }
    reward(xp, bucks);
  }
  if (M.mode === 'endless' && G.endless) { const E = G.endless; sum.endless = { t: E.t, lvl: E.lvl + 1, coins: E.coins }; }
  G.lastSummary = sum;
  if (G.online && G.host) netSend({ t: 'end', sum: { order: sum.order.map(o => ({ id: o.id, score: o.score, hl: o.hl })), awards: sum.awards.map(a => ({ name: a.name, id: a.id, line: a.line })), teamScore: M.teamScore, teamWin } });
  G.match = null; G.mg = null;
  showSummary(sum);
}
