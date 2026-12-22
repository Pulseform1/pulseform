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
  { id: 'drones', key: 'drones', n: [10, 15, 25], name: c => `Take down ${c.n} drones` },
  { id: 'dist', key: 'distKm', n: [30, 50, 80], name: c => `Fly ${c.n} km` },
  { id: 'racewin', key: 'wins', mode: 'race', map: '*', n: [1], name: c => `Win a race on ${MT_MAP_N(c.map)}` },
  { id: 'wave', key: 'bestWave', type: 'max', mode: 'drones', n: [3, 5, 7], name: c => `Clear wave ${c.n} in the Drone Challenge` },
  { id: 'darts', key: 'dartHits', n: [5, 8, 12], name: c => `Land ${c.n} missile hits` },
  { id: 'landings', key: 'landings', n: [3, 5, 8], name: c => `Make ${c.n} landings` },
  { id: 'greasers', key: 'greasers', n: [1, 2, 3], name: c => c.n > 1 ? `Make ${c.n} smooth touchdowns (under 1.2 m/s)` : 'Make a smooth touchdown (under 1.2 m/s)' },
  { id: 'takeoffs', key: 'takeoffs', n: [3, 5], name: c => `Take off ${c.n} times` },
  { id: 'tricks', key: 'tricks', n: [15, 25, 40], name: c => `Perform ${c.n} stunts` },
  { id: 'rescues', key: 'rescues', n: [2, 4, 6], name: c => `Rescue ${c.n} groups of people` },
  { id: 'modeplay', key: 'matches', mode: '*', n: [2, 3], name: c => `Play ${c.n} ${MT_MODE_N(c.mode)} rounds` },
  { id: 'rings', key: 'rings', n: [20, 40], name: c => `Fly through ${c.n} gates` },
  { id: 'boost', key: 'boostSec', n: [60, 120], name: c => `Use boost for ${c.n} seconds` },
  { id: 'course', key: 'courses', n: [1, 2], name: c => c.n > 1 ? `Finish ${c.n} Obstacle Course runs` : 'Finish an Obstacle Course run' },
  { id: 'low', key: 'lowPasses', n: [3, 5], name: c => `Make ${c.n} low passes under 30 m` },
];
const MT_WEEKLY = [
  { id: 'wdrones', key: 'drones', n: [75, 100], name: c => `Take down ${c.n} drones` },
  { id: 'wwins', key: 'wins', n: [8, 10], name: c => `Win ${c.n} rounds` },
  { id: 'wdist', key: 'distKm', n: [250, 400], name: c => `Fly ${c.n} km` },
  { id: 'wraces', key: 'races', n: [6, 8], name: c => `Finish ${c.n} races` },
  { id: 'wland', key: 'landings', n: [25, 40], name: c => `Make ${c.n} landings` },
  { id: 'wtricks', key: 'tricks', n: [150, 250], name: c => `Perform ${c.n} stunts` },
  { id: 'wresc', key: 'rescues', n: [12, 20], name: c => `Rescue ${c.n} groups of people` },
  { id: 'wwave', key: 'bestWave', type: 'max', mode: 'drones', n: [8, 10], name: c => `Clear wave ${c.n} in the Drone Challenge` },
  { id: 'wmatch', key: 'matches', n: [20, 25], name: c => `Play ${c.n} rounds` },
  { id: 'wrings', key: 'rings', n: [120, 160], name: c => `Fly through ${c.n} gates` },
  { id: 'wstunt', key: 'bestStunt', type: 'max', n: [8000, 12000], name: c => `Score ${fmt(c.n)} in one Stunt Competition` },
  { id: 'wmiss', key: 'missions', n: [4, 6], name: c => `Complete ${c.n} rescue missions` },
];
const MT_CH_MODES = ['drones', 'race', 'course', 'stunt', 'rescue', 'landing'];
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
  const L = { kills: 'Most takedowns in a round', score: 'Best score', wave: 'Highest drone wave', lap: 'Fastest race lap', race: 'Fastest race', canyon: 'Fastest Canyon Run', course: 'Fastest Obstacle Course', streak: 'Longest streak', rating: 'Best rating', stunt: 'Best stunt score', landing: 'Best Landing Challenge', rescue: 'Most rescues in a mission', speed: 'Top speed', accuracy: 'Best cannon accuracy (10+ shots)' };
  const w = a === 'canyon' && key.split(/[-_]/)[2]; return (L[a] || a) + mapN + (w ? ' · ' + w[0].toUpperCase() + w.slice(1) : '');
}
function mtRecFmt(key, v) {
  const a = key.split(/[-_]/)[0];
  if (a === 'lap' || a === 'race' || a === 'course' || a === 'canyon') return v < 60 ? v.toFixed(2) + ' s' : Math.floor(v / 60) + ':' + (v % 60).toFixed(2).padStart(5, '0');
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
    JETS.forEach(j => { if (j.lvl === l) un.push('Aircraft for sale: ' + j.name); });
    MT.lvlUps.push({ lvl: l, rank: rankOf(l), bonus, un });
  }
  saveSoon();
}

/* ---------- achievements (100+; some unlock the achievement-only cosmetics and titles) ---------- */
const ACH_LIST = [];
(function mtAchBuild() {
  const A = (id, name, desc, get, goal, cred, item) => ACH_LIST.push({ id, name, desc, get, goal, cred, xp: Math.round(cred * .8), item });
  const st = k => () => +(S.st[k] || 0);
  const tier = (key, rows, unit) => rows.forEach(([g, name, cred, item]) => A(key + g, name, unit(g), st(key), g, cred, item));
  const pl = (g, a, b) => g > 1 ? b : a;
  tier('takeoffs', [[1, 'Wheels Up', 100], [25, 'Rotate!', 500], [100, 'Positive Climb', 1500]], g => `Take off ${fmt(g)} time${pl(g, '', 's')}`);
  tier('landings', [[1, 'Wheels Down', 100], [10, 'Regular Approach', 300], [50, 'Frequent Lander', 800], [200, 'Touch and Go', 2000]], g => `Land ${fmt(g)} time${pl(g, '', 's')} without crashing`);
  tier('greasers', [[1, 'Butter', 200], [10, 'Featherweight', 700], [50, 'Greaser', 2000]], g => `Make ${fmt(g)} touchdown${pl(g, '', 's')} softer than 1.2 m/s`);
  tier('vlandings', [[1, 'Straight Down', 300], [10, 'Pad Hopper', 1000]], g => `Land vertically ${g} time${pl(g, '', 's')} in hover mode`);
  tier('hoverSec', [[60, 'Hummingbird', 300], [600, 'Hover Master', 1500]], g => `Hover for ${g / 60} minute${pl(g / 60, '', 's')} in total`);
  tier('drones', [[1, 'First Target', 100], [10, 'Range Regular', 200], [50, 'Sharpshooter', 400], [100, 'Centurion', 700], [250, 'Drone Wrangler', 1200], [500, 'Range Master', 2000], [1000, 'Thousand Sparks', 3500]], g => `Take down ${fmt(g)} drone${pl(g, '', 's')}`);
  tier('wins', [[1, 'First Win', 150], [5, 'Winning Habit', 300], [25, 'Victor', 800], [50, 'Top Pilot', 1400], [100, 'Unstoppable', 2500], [250, 'Hall of Fame', 5000]], g => `Win ${fmt(g)} round${pl(g, '', 's')}`);
  tier('matches', [[1, 'First Flight', 100], [10, 'Regular', 250], [50, 'Veteran', 600], [100, 'Lifer', 1200], [250, 'Sky Resident', 2500], [500, 'Never Lands', 5000]], g => `Play ${fmt(g)} round${pl(g, '', 's')}`);
  tier('distKm', [[10, 'Sightseer', 100], [100, 'Long Haul', 300], [500, 'Frequent Flyer', 900], [1000, 'Around the Map', 1600], [5000, 'Million Miler', 4000]], g => `Fly ${fmt(g)} km in total`);
  tier('raceWins', [[1, 'Checkered Flag', 200], [10, 'Podium Regular', 700], [50, 'Grand Prix', 2500]], g => `Win ${fmt(g)} race${pl(g, '', 's')}`);
  tier('rings', [[50, 'Threading the Needle', 200], [500, 'Ring Runner', 1200, ['title', 'ti6']], [2000, 'Gatekeeper', 3000]], g => `Fly through ${fmt(g)} gates`);
  tier('bestWave', [[3, 'Holding On', 200], [6, 'Steady Aim', 600], [10, 'Range Survivor', 1200, ['banner', 'b8']], [15, 'Last One Flying', 3000, ['title', 'ti7']]], g => `Clear wave ${g} in the Drone Challenge`);
  tier('courses', [[1, 'Course Rookie', 150], [25, 'Course Master', 1500]], g => `Finish ${g} Obstacle Course run${pl(g, '', 's')}`);
  tier('canyons', [[1, 'Slot Canyon Rookie', 200], [10, 'Canyon Threader', 1200]], g => `Clear ${g} Canyon Run${pl(g, '', 's')}`);
  tier('dartHits', [[10, 'Guided', 200], [100, 'Fox Two', 800], [500, 'Missile Master', 2500]], g => `Land ${fmt(g)} missile hits`);
  tier('tricks', [[10, 'Show-off', 200], [100, 'Airshow', 800], [500, 'Display Team', 2500]], g => `Perform ${fmt(g)} stunts`);
  tier('bestStunt', [[5000, 'Crowd Pleaser', 500], [15000, 'Airshow Legend', 2500, ['title', 'ti10']]], g => `Score ${fmt(g)} in one Stunt Competition`);
  tier('bestLanding', [[3600, 'Check Ride', 500], [4300, 'Captain Material', 2000, ['fx', 'f6']]], g => `Score ${fmt(g)} in one Landing Challenge`);
  tier('rescues', [[1, 'First Responder', 200], [10, 'Lifeline', 800], [50, 'Guardian Angel', 2500]], g => `Rescue ${fmt(g)} group${pl(g, '', 's')} of people`);
  tier('missions', [[1, 'Mission Complete', 300], [10, 'Search and Rescue', 1500, ['banner', 'b7']]], g => `Complete ${g} rescue mission${pl(g, '', 's')}`);
  tier('underBridge', [[1, 'Under the Bridge', 500], [10, 'Bridge Threader', 1500]], g => `Fly under a bridge ${g} time${pl(g, '', 's')}`);
  tier('knifeSec', [[30, 'Knife Edge', 400]], g => `Fly ${g} seconds of knife-edge in total`);
  tier('online', [[1, 'Hello, World', 200], [25, 'Social Pilot', 1200]], g => `Play ${g} online round${pl(g, '', 's')}`);
  tier('onlineWins', [[1, 'Beat a Human', 300], [10, 'Crowd Favourite', 1800]], g => `Win ${g} online round${pl(g, '', 's')}`);
  tier('challenges', [[5, 'Daily Driver', 300], [25, 'Taskmaster', 1000], [100, 'Northern Lights', 3000, ['paint', 'p17']]], g => `Complete ${g} daily or weekly challenges`);
  tier('credEarned', [[10000, 'Saving Up', 500], [100000, 'Tycoon', 3000]], g => `Earn ${fmt(g)} credits in total`);
  tier('flawless', [[1, 'Untouched', 400], [10, 'Untouchable', 2500, ['title', 'ti8']]], g => `Win ${g} Drone Challenge${pl(g, '', 's')} without being hit down`);
  tier('stormWins', [[1, 'Storm Chaser', 500, ['title', 'ti12']], [10, 'Eye of the Storm', 2000]], g => `Win ${g} round${pl(g, '', 's')} in a thunderstorm, blizzard or sandstorm`);
  tier('expertWins', [[1, 'Expert Pilot', 600], [25, 'Starfall', 4000, ['trail', 't7']]], g => `Win ${g} round${pl(g, '', 's')} on Expert`);
  tier('flightSec', [[3600, 'One Hour Up', 400], [36000, 'Ten Hours Up', 2500]], g => `Fly for ${g / 3600} hour${g > 3600 ? 's' : ''}`);
  tier('lowPasses', [[25, 'Grass Cutter', 600]], g => `Make ${g} low passes under 30 m`);
  tier('loops', [[25, 'Loop the Loop', 600]], g => `Fly ${g} loops`);
  tier('rolls', [[50, 'Barrel of Rolls', 500]], g => `Fly ${g} rolls`);
  tier('races', [[1, 'Race Day', 100]], () => 'Finish a race');
  A('maxSpeed900', 'Fast Lane', 'Reach 900 km/h', st('maxSpeed'), 900, 500);
  A('maxSpeed1250', 'Sound Barrier', 'Reach 1,250 km/h', st('maxSpeed'), 1250, 1500, ['title', 'ti11']);
  [5, 10, 20, 30, 50].forEach(l => A('lvl' + l, ['Private Pilot', 'Flight Officer', 'Senior Captain', 'Flight Instructor', 'Chief Test Pilot'][[5, 10, 20, 30, 50].indexOf(l)], `Reach pilot level ${l}`, () => levelOf(S.xp).lvl, l, l * 60));
  A('jets3', 'Collector', 'Own 3 aircraft', () => S.owned.jet.length, 3, 500);
  A('jets10', 'Squadron', 'Own 10 aircraft', () => S.owned.jet.length, 10, 2000);
  A('jetsAll', 'The Whole Hangar', 'Own every aircraft', () => S.owned.jet.length, JETS.length, 8000);
  const cosN = () => ['paint', 'engine', 'trail', 'cockpit', 'fx', 'banner'].reduce((s, k) => s + S.owned[k].length - 1, 0);
  A('cos10', 'Fashion Flyer', 'Own 10 cosmetics', cosN, 10, 600);
  A('cos40', 'Showroom', 'Own 40 cosmetics', cosN, 40, 3000);
  A('maps6', 'World Tour', 'Fly on every map', () => Object.keys(S.st.perMap || {}).filter(m => MAPS.some(x => x.id === m)).length, MAPS.length, 800);
  A('modes6', 'Jack of All Trades', 'Play 6 different game modes', () => Object.keys(S.st.perMode || {}).filter(m => MODEBY[m] && m !== 'free').length, 6, 1200);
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
const MT_BASE = { free: 0, tutorial: 0, drones: 100, race: 130, course: 110, canyon: 130, stunt: 110, rescue: 140, landing: 110, combat: 150, team: 150 };
function metaMatchEnd(res) {
  if (!S || !res) return { credits: 0, xp: 0, lvlUp: [], done: [], ach: [], season: null };
  rollChallenges();
  MT.lvlUps = []; MT.done = []; MT.achs = []; MT.unlocks = [];
  const mode = res.mode || 'ffa', map = res.map || '', diff = DIFFS[res.diff] ? res.diff : 'normal', D = DIFFS[diff];
  MT.ctx = { mode, map };
  const num = k => Math.max(0, +res[k] || 0);
  // lifetime stats: gameplay streams kills/drones/shots/hits/darts/dartHits/rings/flightSec/distKm/boostSec/waves/courses/takeoffs/landings/
  // greasers/tricks/rescues/missions live with stat() (and bestWave/maxSpeed/bestStunt/bestLanding with statMax); here only the per-round things
  const add = (k, v) => { if (v > 0) { S.st[k] = (+S.st[k] || 0) + v; mtAdvance(k, v, false); } };
  const tut = mode === 'tutorial' || !!res.tutorial;
  if (!tut) {
    add('matches', 1); add('deaths', num('deaths'));
    if (res.won) { add('wins', 1); if (diff === 'expert' && !res.online) add('expertWins', 1); if (/storm|blizzard|sandstorm|eruption/.test(res.weather || (typeof PLAY !== 'undefined' && PLAY && PLAY.cfg && PLAY.cfg.weather) || '')) add('stormWins', 1); if (mode === 'drones' && num('kills') >= 3 && !num('deaths')) add('flawless', 1); }
    if (mode === 'race') { add('races', 1); if (res.won || res.place === 1) add('raceWins', 1); }
    if (mode === 'drones' && num('wave')) statMax('bestWave', num('wave'));
    if (res.online) { add('online', 1); if (res.won) add('onlineWins', 1); }
    const pm = S.st.perMode[mode] || (S.st.perMode[mode] = { m: 0, w: 0, k: 0, d: 0, best: 0 });
    pm.m++; if (res.won) pm.w++; pm.k += num('kills'); pm.d += num('deaths'); pm.best = Math.max(pm.best, num('score'));
    if (map) { const pp = S.st.perMap[map] || (S.st.perMap[map] = { m: 0, w: 0, k: 0, sec: 0 }); pp.m++; if (res.won) pp.w++; pp.k += num('kills'); pp.sec += num('flightSec'); }
  }
  // personal records
  const recs = [], R2 = (k, v, low) => { if (rec(k, v, low)) recs.push(mtRecLabel(k) + ': ' + mtRecFmt(k, v)); };
  if (!tut) {
    R2('kills', num('kills')); R2('score-' + mode, num('score'));
    if (mode === 'drones' && num('wave')) R2('wave', num('wave'));
    if (mode === 'rescue') R2('rescue', num('rescues'));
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
    const base = MT_BASE[mode] || 120; lines.push(['Flight pay', base]); cred += base;
    const of = Math.max(1, num('of') || 1), place = num('place') || (res.won ? 1 : of);
    const res1 = res.won ? Math.round(base * .8) : of > 1 ? Math.round(base * .4 * (1 - (place - 1) / of)) : 0;
    if (res1) { lines.push([res.won ? 'Victory' : 'Placed ' + place + ' of ' + of, res1]); cred += res1; }
    const obj = num('kills') * 25 + num('assists') * 10 + num('rings') * 5 + num('laps') * 15 + (mode === 'drones' ? num('wave') * 35 : 0) + num('tricks') * 8 + num('rescues') * 150 + Math.round(num('landingScore') / 12) + (res.delivered ? 200 : 0);
    if (obj) { lines.push([mode === 'drones' ? 'Drones and objectives' : mode === 'combat' || mode === 'team' ? 'Takedowns' : 'Objectives', obj]); cred += obj; }
    const mb = { gold: 200, silver: 120, bronze: 60 }[res.medal] || 0;
    if (mb) { lines.push([res.medal[0].toUpperCase() + res.medal.slice(1) + ' medal', mb]); cred += mb; }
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
  const r = n('kills') * 100 + n('assists') * 40 + n('rings') * 20 + n('wave') * 150 + n('tricks') * 15 + n('rescues') * 300 + Math.round(n('landingScore') / 4) + (res.won ? 400 : 0) + Math.min(2000, n('score') / (res.mode === 'stunt' ? 8 : 1));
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
