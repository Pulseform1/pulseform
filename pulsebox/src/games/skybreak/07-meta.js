/* ---------- progression: XP and levels, credits, lifetime stats, records, daily + weekly challenges, achievements, the season ----------
   Everything lives in the save S. Live events during a match go through stat()/statMax() (gameplay and 12-world call them);
   metaMatchEnd(res) counts only the per-match things (matches, wins, deaths, races, online, per-map/per-mode) and pays the rewards. */
const MT = { ctx: null, achT: 0, lvlUps: [], done: [], achs: [], unlocks: [] };
// the mode/map a stat belongs to: the running match, or the one metaMatchEnd is scoring
// stats tick every frame in flight: write the save at most every 8 s from here (match end and page hide save at once)
function mtSave() { const n = Date.now(); if (n - (MT.saveT || 0) > 8000) { MT.saveT = n; saveSoon(); } }
function mtCtx() {
  if (MT.ctx) return MT.ctx;
  const P = typeof PLAY !== 'undefined' ? PLAY : null; if (!P) return { mode: '', map: '' };
  const mp = P.cfg && P.cfg.map || (P.map && (P.map.id || P.map)) || '';
  return { mode: P.mode || (P.cfg && P.cfg.mode) || '', map: typeof mp === 'string' ? mp : '' };
}

/* ---------- challenges ---------- */
const MT_MODE_N = id => (MODEBY[id] || { name: id }).name, MT_MAP_N = id => (MAPBY[id] || { name: id }).name;
const MT_DAILY = [
  { id: 'kills', key: 'kills', n: [10, 15, 20], name: c => `Destroy ${c.n} jets` },
  { id: 'bld', key: 'destroyed', n: [10, 15, 25], name: c => `Destroy ${c.n} buildings` },
  { id: 'dist', key: 'distKm', n: [30, 50, 80], name: c => `Fly ${c.n} km` },
  { id: 'racewin', key: 'wins', mode: 'race', map: '*', n: [1], name: c => `Win a race on ${MT_MAP_N(c.map)}` },
  { id: 'wave', key: 'bestWave', type: 'max', mode: 'survival', n: [5, 8, 10], name: c => `Survive wave ${c.n}` },
  { id: 'darts', key: 'dartHits', n: [5, 8, 12], name: c => `Land ${c.n} dart hits` },
  { id: 'wins', key: 'wins', n: [2, 3], name: c => `Win ${c.n} matches` },
  { id: 'modeplay', key: 'matches', mode: '*', n: [2, 3], name: c => `Play ${c.n} ${MT_MODE_N(c.mode)} matches` },
  { id: 'zones', key: 'zonesCap', n: [4, 6], name: c => `Capture ${c.n} zones` },
  { id: 'rings', key: 'rings', n: [20, 40], name: c => `Fly through ${c.n} gates` },
  { id: 'boost', key: 'boostSec', n: [60, 120], name: c => `Boost for ${c.n} seconds` },
  { id: 'mapkills', key: 'kills', map: '*', n: [6, 10], name: c => `Destroy ${c.n} jets on ${MT_MAP_N(c.map)}` },
  { id: 'teamwin', key: 'wins', mode: 'team', n: [1, 2], name: c => c.n > 1 ? `Win ${c.n} Team Battles` : 'Win a Team Battle' },
  { id: 'course', key: 'courses', n: [1, 2], name: c => c.n > 1 ? `Finish ${c.n} Obstacle Course runs` : 'Finish an Obstacle Course run' },
];
const MT_WEEKLY = [
  { id: 'wkills', key: 'kills', n: [75, 100], name: c => `Destroy ${c.n} jets` },
  { id: 'wwins', key: 'wins', n: [8, 10], name: c => `Win ${c.n} matches` },
  { id: 'wdist', key: 'distKm', n: [250, 400], name: c => `Fly ${c.n} km` },
  { id: 'wbld', key: 'destroyed', n: [60, 100], name: c => `Destroy ${c.n} buildings` },
  { id: 'wraces', key: 'races', n: [6, 8], name: c => `Finish ${c.n} races` },
  { id: 'wwave', key: 'bestWave', type: 'max', mode: 'survival', n: [12, 15], name: c => `Reach wave ${c.n} in Survival` },
  { id: 'wdarts', key: 'dartHits', n: [40, 60], name: c => `Land ${c.n} dart hits` },
  { id: 'wmatch', key: 'matches', n: [20, 25], name: c => `Play ${c.n} matches` },
  { id: 'wzones', key: 'zonesCap', n: [20, 30], name: c => `Capture ${c.n} zones` },
  { id: 'wtour', key: 'tourneyWins', n: [1], name: () => 'Win a Tournament' },
  { id: 'wrings', key: 'rings', n: [120, 160], name: c => `Fly through ${c.n} gates` },
];
const MT_CH_MODES = ['duel', 'team', 'ffa', 'survival', 'race', 'zone', 'course', 'tourney'];
function mtRoll(defs, count, seedKey, weekly) {
  const r = rng(hash32('skybreak|' + seedKey)), pool = r.shuffle(defs.slice()), out = [];
  for (const d of pool) {
    if (out.length >= count) break;
    if (out.some(o => o.key === d.key && !d.mode && !o.mode)) continue;
    const ti = r.i(0, d.n.length - 1), c = { id: d.id, key: d.key, type: d.type || 'sum', n: d.n[ti] };
    if (d.mode) c.mode = d.mode === '*' ? r.pick(MT_CH_MODES) : d.mode;
    if (d.map) c.map = d.map === '*' ? r.pick(MAPS).id : d.map;
    c.name = d.name(c);
    c.cred = weekly ? 1500 + ti * 600 + r.i(0, 4) * 100 : 250 + ti * 125 + r.i(0, 3) * 25;
    c.xp = weekly ? 1600 + ti * 600 : 350 + ti * 150;
    out.push(c);
  }
  return out;
}
function rollChallenges() {
  if (!S) return;
  const dk = dayKey(), wk = weekKey();
  if (S.daily.key !== dk || !S.daily.list.length) S.daily = { key: dk, list: mtRoll(MT_DAILY, 3, dk, false), prog: {}, done: {} };
  if (S.weekly.key !== wk || !S.weekly.list.length) S.weekly = { key: wk, list: mtRoll(MT_WEEKLY, 5, wk, true), prog: {}, done: {} };
  mtSeason(); saveSoon();
}
// moves every matching daily/weekly challenge on; completes and pays out the ones that reach their goal
function mtAdvance(key, n, isMax) {
  if (!S || !(n > 0)) return;
  if (S.daily.key !== dayKey() || S.weekly.key !== weekKey()) rollChallenges();
  const ctx = mtCtx();
  for (const set of [S.daily, S.weekly]) for (const c of set.list) {
    if (c.key !== key || set.done[c.id]) continue;
    if (c.mode && c.mode !== ctx.mode) continue;
    if (c.map && c.map !== ctx.map) continue;
    const p = set.prog[c.id] || 0;
    set.prog[c.id] = c.type === 'max' || isMax ? Math.max(p, n) : p + n;
    if (set.prog[c.id] >= c.n) {
      set.done[c.id] = Date.now(); set.prog[c.id] = c.n;
      addCredits(c.cred); mtGiveXP(c.xp); S.st.challenges = (S.st.challenges || 0) + 1;
      MT.done.push(c.name);
      if (typeof toast === 'function') toast('Challenge complete', `${c.name} · +${fmt(c.cred)} credits`, '#ffb238');
      if (typeof SFX === 'function') SFX('level'); saveSoon();
    }
  }
  mtSave();
}
// a lifetime stat went up (also moves challenges and, a little later, achievements)
function stat(key, n = 1) {
  if (!S || !(n > 0)) return;
  S.st[key] = (+S.st[key] || 0) + n;
  mtAdvance(key, n, false);
  const now = Date.now(); if (now - MT.achT > 1500) { MT.achT = now; mtAchCheck(); }
  mtSave();
}
function statMax(key, v) {
  if (!S || !(v > 0)) return;
  if (v > (+S.st[key] || 0)) S.st[key] = v;
  mtAdvance(key, v, true); mtSave();
}
// personal records; returns true when v beats the old best
function rec(key, v, lowerIsBetter) {
  if (!S || !(v > 0) || !isFinite(v)) return false;
  const o = S.recs[key];
  if (o && (lowerIsBetter ? v >= o.v : v <= o.v)) return false;
  S.recs[key] = { v, t: Date.now(), low: !!lowerIsBetter }; saveSoon(); return true;
}
function mtRecLabel(key) {
  const [a, b] = key.split(/[-_]/), mapN = b && MAPBY[b] ? ' · ' + MAPBY[b].name : b && MODEBY[b] ? ' · ' + MODEBY[b].name : '';
  const L = { kills: 'Most takedowns in a match', score: 'Best match score', wave: 'Highest Survival wave', lap: 'Fastest race lap', race: 'Fastest race', course: 'Fastest Obstacle Course', streak: 'Longest takedown streak', rating: 'Best match rating', zones: 'Most zones in a match', destroyed: 'Most scenery destroyed in a match', speed: 'Top speed', accuracy: 'Best accuracy (10+ shots)' };
  return (L[a] || a) + mapN;
}
function mtRecFmt(key, v) {
  const a = key.split(/[-_]/)[0];
  if (a === 'lap' || a === 'race' || a === 'course') return v < 60 ? v.toFixed(2) + ' s' : Math.floor(v / 60) + ':' + (v % 60).toFixed(2).padStart(5, '0');
  if (a === 'speed') return Math.round(v) + ' km/h';
  if (a === 'accuracy') return Math.round(v) + '%';
  return fmt(v);
}

/* ---------- XP, levels, level-up unlocks ---------- */
function mtLevel() { const L = levelOf(S.xp); L.rank = rankOf(L.lvl); return L; }
function mtGiveXP(n) {
  n = Math.max(0, Math.round(n)); if (!n) return;
  const before = levelOf(S.xp).lvl; S.xp += n;
  mtSeason(); S.season.xp += n; mtSeasonClaim();
  const after = levelOf(S.xp).lvl;
  for (let l = before + 1; l <= after; l++) {
    const bonus = 200 + l * 20; addCredits(bonus);
    const un = [];
    TITLES.forEach(t => { if (t.lvl && t.lvl <= l && !S.owned.title.includes(t.id)) { S.owned.title.push(t.id); un.push('Title: ' + t.name); } });
    JETS.forEach(j => { if (j.lvl === l) un.push('Jet for sale: ' + j.name); });
    MT.lvlUps.push({ lvl: l, rank: rankOf(l), bonus, un });
  }
  saveSoon();
}

/* ---------- achievements (87; some unlock the ach-only cosmetics and titles) ---------- */
const ACH_LIST = [];
(function mtAchBuild() {
  const A = (id, name, desc, get, goal, cred, item) => ACH_LIST.push({ id, name, desc, get, goal, cred, xp: Math.round(cred * .8), item });
  const st = k => () => +(S.st[k] || 0);
  const tier = (key, rows, unit) => rows.forEach(([g, name, cred, item]) => A(key + g, name, unit(g), st(key), g, cred, item));
  tier('kills', [[1, 'First Takedown', 100], [10, 'Double Digits', 200], [50, 'Dogfighter', 400], [100, 'Centurion', 700], [250, 'Ace of Aces', 1200], [500, 'Sky Terror', 2000], [1000, 'Thousand Sparks', 3500], [2500, 'Legend of the Skies', 6000]], g => `Destroy ${fmt(g)} jet${g > 1 ? 's' : ''}`);
  tier('wins', [[1, 'First Victory', 150], [5, 'Winning Habit', 300], [25, 'Victor', 800], [50, 'Conqueror', 1400], [100, 'Unstoppable', 2500], [250, 'Hall of Fame', 5000]], g => `Win ${fmt(g)} match${g > 1 ? 'es' : ''}`);
  tier('matches', [[1, 'Wheels Up', 100], [10, 'Regular', 250], [50, 'Veteran', 600], [100, 'Lifer', 1200], [250, 'Sky Resident', 2500], [500, 'Never Lands', 5000]], g => `Play ${fmt(g)} match${g > 1 ? 'es' : ''}`);
  tier('destroyed', [[1, 'Oops', 100], [25, 'Demolition', 300], [100, 'Urban Renewal', 700], [500, 'Bulldozer', 1500], [1000, 'Wrecking Crew', 3000, ['title', 'ti9']]], g => `Destroy ${fmt(g)} building${g > 1 ? 's' : ''} or structures`);
  tier('distKm', [[10, 'Sightseer', 100], [100, 'Long Haul', 300], [500, 'Frequent Flyer', 900], [1000, 'Around the Map', 1600], [5000, 'Orbital', 4000]], g => `Fly ${fmt(g)} km in total`);
  tier('raceWins', [[1, 'Checkered Flag', 200], [10, 'Podium Regular', 700], [50, 'Grand Prix', 2500]], g => `Win ${fmt(g)} race${g > 1 ? 's' : ''}`);
  tier('rings', [[50, 'Threading the Needle', 200], [500, 'Ring Runner', 1200, ['title', 'ti6']], [2000, 'Gatekeeper', 3000]], g => `Fly through ${fmt(g)} gates`);
  tier('zonesCap', [[5, 'Zone In', 200], [50, 'Territorial', 800], [200, 'Sky Landlord', 2500]], g => `Capture ${fmt(g)} zones`);
  tier('bestWave', [[5, 'Holding On', 200], [10, 'Storm Weathered', 600], [15, 'Survivor', 1200, ['banner', 'b8']], [25, 'Last One Flying', 3000, ['title', 'ti7']]], g => `Reach wave ${g} in Survival`);
  tier('tourneyWins', [[1, 'Cup Lifter', 800, ['banner', 'b7']], [5, 'Champion', 2500, ['title', 'ti10']], [10, 'Dynasty', 5000, ['fx', 'f6']]], g => `Win ${g} Tournament${g > 1 ? 's' : ''}`);
  tier('courses', [[1, 'Course Rookie', 150], [25, 'Course Master', 1500]], g => `Finish ${g} Obstacle Course run${g > 1 ? 's' : ''}`);
  tier('dartHits', [[10, 'Guided', 200], [100, 'Dart Thrower', 800], [500, 'Bullseye Battery', 2500]], g => `Land ${fmt(g)} dart hits`);
  tier('online', [[1, 'Hello, World', 200], [25, 'Social Pilot', 1200]], g => `Play ${g} online match${g > 1 ? 'es' : ''}`);
  tier('onlineWins', [[1, 'Beat a Human', 300], [10, 'Crowd Favourite', 1800]], g => `Win ${g} online match${g > 1 ? 'es' : ''}`);
  tier('challenges', [[5, 'Daily Driver', 300], [25, 'Taskmaster', 1000], [100, 'Northern Lights', 3000, ['paint', 'p17']]], g => `Complete ${g} daily or weekly challenges`);
  tier('credEarned', [[10000, 'Saving Up', 500], [100000, 'Tycoon', 3000]], g => `Earn ${fmt(g)} credits in total`);
  tier('flawless', [[1, 'Untouched', 400], [10, 'Untouchable', 2500, ['title', 'ti8']]], g => `Win ${g} match${g > 1 ? 'es' : ''} with 3+ takedowns and no losses`);
  tier('stormWins', [[1, 'Storm Chaser', 500, ['title', 'ti12']], [10, 'Eye of the Storm', 2000]], g => `Win ${g} match${g > 1 ? 'es' : ''} in a storm, blizzard or sandstorm`);
  tier('expertWins', [[1, 'Expert Pilot', 600], [25, 'Starfall', 4000, ['trail', 't7']]], g => `Win ${g} match${g > 1 ? 'es' : ''} on Expert`);
  tier('flightSec', [[3600, 'One Hour Up', 400], [36000, 'Ten Hours Up', 2500]], g => `Fly for ${g / 3600} hour${g > 3600 ? 's' : ''}`);
  tier('bestStreak', [[5, 'On a Roll', 400], [10, 'Rampage', 1500]], g => `Get ${g} takedowns without being downed`);
  tier('lowPasses', [[25, 'Grass Cutter', 600]], g => `Make ${g} low passes under 30 m`);
  tier('loops', [[25, 'Loop the Loop', 600]], g => `Fly ${g} loops`);
  tier('races', [[1, 'Race Day', 100]], () => 'Finish a race');
  A('maxSpeed900', 'Fast Lane', 'Reach 900 km/h', st('maxSpeed'), 900, 500);
  A('maxSpeed1100', 'Speed Demon', 'Reach 1,100 km/h', st('maxSpeed'), 1100, 1500, ['title', 'ti11']);
  [5, 10, 20, 30, 50].forEach(l => A('lvl' + l, ['Wingman', 'Flight Lead', 'Squadron Ace', 'Commander', 'Sky Marshal'][[5, 10, 20, 30, 50].indexOf(l)] + ' Status', `Reach pilot level ${l}`, () => levelOf(S.xp).lvl, l, l * 60));
  A('jets3', 'Collector', 'Own 3 jets', () => S.owned.jet.length, 3, 500);
  A('jets10', 'Squadron', 'Own 10 jets', () => S.owned.jet.length, 10, 2000);
  A('jets24', 'The Whole Hangar', 'Own every jet', () => S.owned.jet.length, JETS.length, 8000);
  const cosN = () => ['paint', 'engine', 'trail', 'cockpit', 'fx', 'banner'].reduce((s, k) => s + S.owned[k].length - 1, 0);
  A('cos10', 'Fashion Flyer', 'Own 10 cosmetics', cosN, 10, 600);
  A('cos40', 'Showroom', 'Own 40 cosmetics', cosN, 40, 3000);
  A('maps6', 'World Tour', 'Fly a match on every map', () => Object.keys(S.st.perMap || {}).length, MAPS.length, 800);
  A('modes8', 'Jack of All Trades', 'Play 8 different game modes', () => Object.keys(S.st.perMode || {}).filter(m => MODEBY[m] && m !== 'free').length, 8, 1200);
  A('tut', 'Flight School Graduate', 'Finish the flight lesson', () => S.tut.done ? 1 : 0, 1, 300);
})();
const ACHBY = {}; ACH_LIST.forEach(a => { ACHBY[a.id] = a; });
const ACH_ITEM = {}; ACH_LIST.forEach(a => { if (a.item) ACH_ITEM[a.item[0] + ':' + a.item[1]] = a; });
function mtAchCheck() {
  if (!S) return;
  for (let pass = 0; pass < 3; pass++) {
    let any = false;
    for (const a of ACH_LIST) {
      if (S.ach[a.id]) continue;
      let v = 0; try { v = a.get(); } catch (e) { v = 0; }
      if (v < a.goal) continue;
      S.ach[a.id] = Date.now(); any = true;
      addCredits(a.cred); mtGiveXP(a.xp);
      let extra = '';
      if (a.item) { const [k, id] = a.item; if (!S.owned[k].includes(id)) S.owned[k].push(id); extra = ' · unlocked ' + COSBY[k][id].name; MT.unlocks.push(COSBY[k][id].name); }
      MT.achs.push(a.name);
      if (typeof toast === 'function') toast('Achievement: ' + a.name, a.desc + ' · +' + fmt(a.cred) + ' credits' + extra, '#45e08a');
    }
    if (!any) break;
    saveSoon();
  }
}

/* ---------- the season: a free 30-tier track per calendar quarter, filled by XP ---------- */
const SEASON_XP = 1000;
const SEASON_TIERS = []; for (let t = 1; t <= 30; t++) {
  const item = t === 10 ? ['banner', 'b9'] : t === 20 ? ['title', 'ti13'] : t === 30 ? ['paint', 'p18'] : null;
  SEASON_TIERS.push({ t, xp: t * SEASON_XP, cred: item ? 500 : t % 5 === 0 ? 1000 : 150 + t * 20, item });
}
function mtSeason() { const s = seasonOf(); if (S.season.key !== s.key) S.season = { key: s.key, xp: 0, claimed: [] }; return s; }
function mtSeasonTier() { return Math.min(30, Math.floor(S.season.xp / SEASON_XP)); }
function mtSeasonClaim() {
  const got = [];
  for (const T of SEASON_TIERS) {
    if (S.season.xp < T.xp || S.season.claimed.includes(T.t)) continue;
    S.season.claimed.push(T.t); addCredits(T.cred);
    let nm = fmt(T.cred) + ' credits';
    if (T.item) { const [k, id] = T.item; if (!S.owned[k].includes(id)) S.owned[k].push(id); nm = COSBY[k][id].name + ' + ' + nm; MT.unlocks.push(COSBY[k][id].name); }
    got.push(nm);
    if (typeof toast === 'function') toast('Season tier ' + T.t, nm, '#ff4fa3');
  }
  return got;
}

/* ---------- match rewards ---------- */
const MT_BASE = { free: 0, tutorial: 0, duel: 120, team: 150, ffa: 150, survival: 60, race: 130, zone: 150, course: 110, tourney: 140 };
function metaMatchEnd(res) {
  if (!S || !res) return { credits: 0, xp: 0, lvlUp: [], done: [], ach: [], season: null };
  rollChallenges();
  MT.lvlUps = []; MT.done = []; MT.achs = []; MT.unlocks = [];
  const mode = res.mode || 'ffa', map = res.map || '', diff = DIFFS[res.diff] ? res.diff : 'normal', D = DIFFS[diff];
  MT.ctx = { mode, map };
  const num = k => Math.max(0, +res[k] || 0);
  // lifetime stats: gameplay streams kills/shots/hits/darts/dartHits/rings/zonesCap/flightSec/distKm/boostSec/waves/courses/tourneys/
  // tourneyWins live with stat() (and bestWave/maxSpeed/bestStreak with statMax); here only the per-match things are counted
  const add = (k, v) => { if (v > 0) { S.st[k] = (+S.st[k] || 0) + v; mtAdvance(k, v, false); } };
  const tut = mode === 'tutorial' || !!res.tutorial;
  if (!tut) {
    add('matches', 1); add('deaths', num('deaths'));
    if (res.won) { add('wins', 1); if (diff === 'expert' && !res.online) add('expertWins', 1); if (/storm|blizzard|sandstorm|eruption/.test(res.weather || (typeof PLAY !== 'undefined' && PLAY && PLAY.cfg && PLAY.cfg.weather) || '')) add('stormWins', 1); if (num('kills') >= 3 && !num('deaths')) add('flawless', 1); }
    if (mode === 'race') { add('races', 1); if (res.won || res.place === 1) add('raceWins', 1); }
    if (mode === 'survival' && num('wave')) statMax('bestWave', num('wave'));
    if (res.online) { add('online', 1); if (res.won) add('onlineWins', 1); }
    const pm = S.st.perMode[mode] || (S.st.perMode[mode] = { m: 0, w: 0, k: 0, d: 0, best: 0 });
    pm.m++; if (res.won) pm.w++; pm.k += num('kills'); pm.d += num('deaths'); pm.best = Math.max(pm.best, num('score'));
    if (map) { const pp = S.st.perMap[map] || (S.st.perMap[map] = { m: 0, w: 0, k: 0, sec: 0 }); pp.m++; if (res.won) pp.w++; pp.k += num('kills'); pp.sec += num('flightSec'); }
  }
  // personal records
  const recs = [], R2 = (k, v, low) => { if (rec(k, v, low)) recs.push(mtRecLabel(k) + ': ' + mtRecFmt(k, v)); };
  if (!tut) {
    R2('kills', num('kills')); R2('score-' + mode, num('score')); R2('destroyed', num('destroyed')); R2('zones', num('zones'));
    if (mode === 'survival') R2('wave', num('wave'));
    if (mode === 'race' && res.won && res.time > 0 && map) R2('race-' + map, +res.time, true);
    if (num('shots') >= 10) R2('accuracy', 100 * num('hits') / num('shots'));
    if (res.streak) R2('streak', +res.streak);
  }
  // credits
  const lines = [];
  let cred = 0;
  if (tut) { S.tut.done = true; if (!S.tut.paid) { S.tut.paid = 1; cred = 500; lines.push(['Flight lesson complete', 500]); } }
  else if (mode === 'free') { cred = Math.min(150, Math.round(num('flightSec') / 8) + num('destroyed') * 2); lines.push(['Free flight', cred]); }
  else {
    const base = MT_BASE[mode] || 120; lines.push(['Match', base]); cred += base;
    const of = Math.max(1, num('of') || 1), place = num('place') || (res.won ? 1 : of);
    const res1 = res.won ? Math.round(base * .8) : of > 1 ? Math.round(base * .4 * (1 - (place - 1) / of)) : 0;
    if (res1) { lines.push([res.won ? 'Victory' : 'Placed ' + place + ' of ' + of, res1]); cred += res1; }
    const obj = num('kills') * 25 + num('assists') * 10 + num('destroyed') * 4 + num('rings') * 5 + num('zones') * 30 + num('laps') * 15 + (mode === 'survival' ? num('wave') * 35 : 0);
    if (obj) { lines.push(['Takedowns and objectives', obj]); cred += obj; }
    if (D.cred !== 1) { const d = Math.round(cred * (D.cred - 1)); lines.push([D.name + ' difficulty', d]); cred += d; }
    if (res.online) { const o = Math.round(cred * .2); lines.push(['Online bonus', o]); cred += o; }
  }
  cred = Math.max(0, Math.round(cred)); addCredits(cred);
  const xp = tut ? 400 : mode === 'free' ? Math.round(cred * 1.2) : Math.round(80 + cred * 1.4 + (res.won ? 120 : 0));
  const tierBefore = mtSeasonTier();
  mtGiveXP(xp);
  mtAchCheck();
  MT.ctx = null;
  const rating = mtRating(res);
  if (rating > 0 && !tut && mode !== 'free') { R2('rating', rating); mtLbPost(rating); }
  saveSoon();
  return {
    credits: cred, xp, lines, rating, lvlUp: MT.lvlUps.map(l => l.lvl), lvlInfo: MT.lvlUps.slice(), done: MT.done.slice(), ach: MT.achs.slice(), unlocks: MT.unlocks.slice(), recs,
    season: { n: seasonOf().n, tier: mtSeasonTier(), before: tierBefore, xp: S.season.xp },
  };
}
// a single number for the global board: how well one match went, on its difficulty
function mtRating(res) {
  const n = k => Math.max(0, +res[k] || 0);
  const r = n('kills') * 100 + n('assists') * 40 + n('destroyed') * 10 + n('rings') * 20 + n('zones') * 80 + n('wave') * 150 + (res.won ? 400 : 0) + Math.min(2000, n('score'));
  return Math.round(r * (DIFFS[res.diff] || DIFFS.normal).cred);
}

/* ---------- global leaderboard (the hub's /api/lb; answers 'unknown board' until SKYBREAK is added to the site) ---------- */
const MT_LBU = () => /(^|\.)pulseform\.org$/.test(location.hostname) ? '/api/lb' : 'https://box.pulseform.org/api/lb';
function mtEtDay() {
  try { return 'd' + new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).replace(/-/g, ''); }
  catch (e) { const d = new Date(); return 'd' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
}
const MT_LBC = {};
// -> { ok: true, top, me, count } or { ok: false, why: 'refused' | 'offline', msg }
async function mtLbGet(k, force) {
  const c = MT_LBC[k]; if (c && !force && Date.now() - c.at < 30000) return c.r;
  let r;
  try {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null, to = ctl && setTimeout(() => ctl.abort(), 8000);
    const resp = await fetch(MT_LBU() + '?g=skybreak&k=' + encodeURIComponent(k), ctl ? { signal: ctl.signal } : {}); if (to) clearTimeout(to);
    let j = null; try { j = await resp.json(); } catch (e) { j = null; }
    r = resp.ok && j && Array.isArray(j.top) ? { ok: true, top: j.top, me: j.me || null, count: j.count || j.top.length } : { ok: false, why: 'refused', msg: j && j.error || 'HTTP ' + resp.status };
  } catch (e) { r = { ok: false, why: 'offline', msg: String(e && e.message || e) }; }
  MT_LBC[k] = { at: Date.now(), r }; return r;
}
function mtLbPost(t) {
  /* scores are only sent from the Pulseform site itself; other hosts (test links) cannot post */
  if (!(t > 0) || !/(^|\.)pulseform\.org$/.test(location.hostname)) return;
  const body = k => JSON.stringify({ g: 'skybreak', k, n: String(S.name || 'Pilot').slice(0, 18), t: Math.round(t) });
  for (const k of ['best', mtEtDay()]) { try { fetch(MT_LBU(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: body(k) }).then(r => { if (r.ok) delete MT_LBC[k]; }).catch(() => {}); } catch (e) { /* offline */ } }
}
