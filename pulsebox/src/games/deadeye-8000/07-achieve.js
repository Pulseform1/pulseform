/* ---------- achievements (200+) ----------
   Each: id, name, d (description), v: save -> current value, goal, cr (credits), title (optional unlockable title). Built from tables. */
const ACH = [];
const TITLES = [{ id: 't0', name: 'Rookie' }];
function ach(id, name, d, v, goal, cr, title) { const a = { id, name, d, v, goal, cr }; if (title) { a.title = 't' + TITLES.length; TITLES.push({ id: a.title, name: title }); } ACH.push(a); }
(() => {
  const st = k => s => s.st[k] || 0;
  // campaign progress
  [[5, 'First Steps'], [10, 'Warming Up'], [25, 'Boss Breaker', 'Boss Breaker'], [50, 'Half Century'], [100, 'Century Shot', 'Centurion'], [150, 'Steady Climb'], [200, 'Two Hundred'], [300, 'Spartan Aim'],
    [500, 'Halfway to a Thousand', 'Veteran'], [750, 'Three Quarters'], [1000, 'One Thousand Levels', 'Thousandaire'], [1500, 'Fifteen Hundred'], [2000, 'Two Thousand', 'Expert Eye'], [2500, 'Quarter Way'],
    [3000, 'Three Thousand'], [4000, 'Master Class', 'Master Marksman'], [5000, 'Five Thousand'], [6000, 'Elite Force', 'Elite'], [7000, 'Seven Thousand'], [7999, 'Legend Awaits', 'Legendary'], [8000, 'DEADEYE', 'Deadeye']]
    .forEach(([n, name, t], i) => ach('lv' + n, name, `Clear campaign level ${fmt(n)}.`, s => s.lvl - 1, n, Math.round(150 + n * 4), t));
  // stars
  [[10, 'Starry Eyed'], [50, 'Constellation'], [150, 'Star Collector'], [300, 'Galaxy'], [600, 'Supernova', 'Star Hunter'], [1000, 'Star Hoarder'], [2000, 'Milky Way'], [4000, 'Universe', 'Starlord'], [8000, 'Every Star Counts'], [15000, 'Cosmic'], [24000, 'Three-Star Legend', 'Perfectionist']]
    .forEach(([n, name, t]) => ach('star' + n, name, `Earn ${fmt(n)} stars.`, st('stars'), n, Math.round(100 + n * 2.5), t));
  // shots and hits
  [[100, 'Trigger Happy'], [1000, 'Thousand Rounds'], [5000, 'Ammo Belt'], [20000, 'Rapid Fire'], [50000, 'Endless Barrage'], [150000, 'Storm of Shots']].forEach(([n, name]) => ach('shot' + n, name, `Fire ${fmt(n)} shots.`, st('shots'), n, Math.round(80 + n * .08)));
  [[50, 'On Target'], [500, 'Bullseye'], [2500, 'Precision'], [10000, 'Sharp Eye'], [40000, 'Laser Focus', 'Laser Eye'], [100000, 'Unerring']].forEach(([n, name, t]) => ach('hit' + n, name, `Land ${fmt(n)} hits.`, st('hits'), n, Math.round(90 + n * .1), t));
  // target kinds
  [['robots', 'Zombie', [25, 250, 1500, 6000]], ['drones', 'Drone', [25, 250, 1500, 6000]], ['holo', 'Peeker', [20, 200, 1200, 5000]], ['balloons', 'Runaway Drone', [25, 250, 1500, 6000]], ['switches', 'Sign Drone', [20, 200, 1000, 4000]]]
    .forEach(([k, n, g]) => g.forEach((x, i) => ach(k + x, `${n} ${['Hunter', 'Breaker', 'Wrecker', 'Annihilator'][i]}`, `Take down ${fmt(x)} ${n.toLowerCase()}${x > 1 ? 's' : ''}.`, st(k), x, 100 + x * 2, i === 3 ? `${n} Annihilator` : null)));
  // bosses and championships
  [[1, 'Giant Slayer'], [5, 'Boss Hunter'], [12, 'Horde Breaker'], [25, 'Titan Toppler', 'Titan Toppler'], [50, 'Colossus Crusher'], [100, 'Boss Rush'], [200, 'Undead Bane', 'Undead Bane'], [320, 'All Bosses Down']]
    .forEach(([n, name, t]) => ach('boss' + n, name, `Defeat ${fmt(n)} boss${n > 1 ? 'es' : ''}.`, st('bossKills'), n, 300 + n * 40, t));
  [[1, 'Champion'], [3, 'Triple Crown'], [10, 'Decade Champ', 'Champion'], [25, 'Dynasty'], [50, 'Hall of Fame', 'Hall of Famer'], [80, 'Undisputed', 'Undisputed']]
    .forEach(([n, name, t]) => ach('champ' + n, name, `Win ${n} championship${n > 1 ? 's' : ''}.`, st('champs'), n, 800 + n * 200, t));
  // mission type mastery: every type, four tiers
  for (const k of MKEYS) [5, 25, 100, 400].forEach((x, i) => ach('m' + k + x, `${MISSIONS[k].name} ${['I', 'II', 'III', 'IV'][i]}`, `Clear ${x} ${MISSIONS[k].name} levels.`, s => s.mtype[k] || 0, x, 120 + x * 6, i === 3 ? MISSIONS[k].name + ' Pro' : null));
  // worlds
  for (const w of WORLDS) [10, 100].forEach((x, i) => ach('w' + w.id + x, `${w.name}${i ? ' Veteran' : ' Explorer'}`, `Clear ${x} levels in ${w.name}.`, s => s.env[w.id] || 0, x, 150 + x * 5));
  // accuracy and skill
  [[1, 'Flawless'], [10, 'Clean Sweep'], [50, 'Surgical'], [200, 'Perfect Machine', 'Flawless'], [800, 'Zero Waste']].forEach(([n, name, t]) => ach('perf' + n, name, `Finish ${n} level${n > 1 ? 's' : ''} with 100% accuracy.`, st('perfect'), n, 150 + n * 15, t));
  [[10, 'Streaker'], [25, 'Hot Hand'], [50, 'On Fire', 'Hot Shot'], [100, 'Unstoppable']].forEach(([n, name, t]) => ach('strk' + n, name, `Hit ${n} shots in a row.`, st('bestStreak'), n, 100 + n * 8, t));
  [[150, 'Long Shot'], [300, 'Far Sight'], [500, 'Horizon Hitter', 'Far Sighted'], [800, 'Impossible Shot']].forEach(([n, name, t]) => ach('long' + n, name, `Hit a target ${n} m away.`, st('longShot'), n, 120 + n, t));
  [[1, 'Slow Down'], [25, 'Bullet Time'], [150, 'Time Bender', 'Time Bender']].forEach(([n, name, t]) => ach('slow' + n, name, `Trigger ${n} slow-motion finishing shot${n > 1 ? 's' : ''}.`, st('slowmo'), n, 100 + n * 10, t));
  [[10, 'Weak Point'], [100, 'Core Specialist'], [500, 'Armor Piercer']].forEach(([n, name]) => ach('weak' + n, name, `Land ${n} headshots or core hits.`, st('headshots'), n, 100 + n * 3));
  [[10, 'Bank Shot'], [100, 'Mirror Master']].forEach(([n, name]) => ach('ric' + n, name, `Land ${n} ricochet hits.`, st('ricochets'), n, 150 + n * 5));
  [[10, 'Skewer'], [100, 'Kebab']].forEach(([n, name]) => ach('prc' + n, name, `Pierce through ${n} targets.`, st('pierces'), n, 150 + n * 5));
  [[3, 'Combo'], [5, 'Chain Reaction'], [8, 'Domino Effect']].forEach(([n, name]) => ach('chain' + n, name, `Destroy ${n} targets with one shot.`, st('chain'), n, 200 + n * 60));
  [[10, 'Night Owl'], [100, 'Nocturnal']].forEach(([n, name]) => ach('night' + n, name, `Clear ${n} night levels.`, st('nightLvls'), n, 150 + n * 4));
  [[10, 'Storm Chaser'], [100, 'All Weather']].forEach(([n, name]) => ach('wx' + n, name, `Clear ${n} levels in rain, snow, fog or storms.`, st('weatherLvls'), n, 150 + n * 4));
  [[10, 'Guardian'], [100, 'Power Keeper']].forEach(([n, name]) => ach('gen' + n, name, `Save ${n} generators.`, st('gens'), n, 150 + n * 5));
  [[5, 'Better Than Before'], [50, 'Self Improver'], [250, 'Record Breaker']].forEach(([n, name]) => ach('imp' + n, name, `Beat your own score on a level ${n} times.`, st('improves'), n, 100 + n * 6));
  // collection
  [[3, 'Collector'], [10, 'Arsenal'], [20, 'Armory'], [35, 'Gun Rack'], [50, 'Showroom'], [60, 'Complete Arsenal', 'Armorer']].forEach(([n, name, t]) => ach('own' + n, name, `Own ${n} blasters.`, s => s.owned.bl.length, n, 200 + n * 60, t));
  [[5, 'Scope Fan'], [16, 'All Eyes']].forEach(([n, name]) => ach('scope' + n, name, `Own ${n} scopes.`, s => s.owned.sc.length, n, 300 + n * 50));
  [[5, 'Light Show'], [16, 'Every Trail']].forEach(([n, name]) => ach('trail' + n, name, `Own ${n} projectile trails.`, s => s.owned.tr.length, n, 300 + n * 50));
  [[5, 'Fashion Forward'], [16, 'Skin Collector', 'Stylist']].forEach(([n, name, t]) => ach('skin' + n, name, `Own ${n} equipment skins.`, s => s.owned.sk.length, n, 300 + n * 50, t));
  [[4, 'Lucky Charms'], [12, 'Charm Bracelet']].forEach(([n, name]) => ach('charm' + n, name, `Own ${n} charms.`, s => s.owned.ch.length, n, 250 + n * 50));
  [[3, 'Arena Owner'], [12, 'Arena Mogul']].forEach(([n, name]) => ach('arena' + n, name, `Unlock ${n} challenge arenas.`, s => s.owned.ar.length, n, 400 + n * 80));
  [[1, 'Mastery'], [5, 'Multi-Master'], [15, 'Weapon Sage', 'Weapon Sage']].forEach(([n, name, t]) => ach('mast' + n, name, `Reach mastery (300 hits) with ${n} blaster${n > 1 ? 's' : ''}.`, s => Object.values(s.mast).filter(x => x >= 300).length, n, 300 + n * 100, t));
  // headquarters
  [[1, 'Moving In'], [8, 'Renovator'], [20, 'Architect'], [40, 'HQ Mogul', 'Commander']].forEach(([n, name, t]) => ach('hq' + n, name, `Buy ${n} headquarters upgrades.`, s => HQ_ROOMS.reduce((a, r) => a + (s.hq[r.id] || 0), 0), n, 300 + n * 80, t));
  ach('hqlight', 'Mood Lighting', 'Buy 4 HQ light colours.', s => s.hq.ownLight.length, 4, 600); ach('hqfurn', 'Interior Designer', 'Buy 3 furniture sets.', s => s.hq.ownFurn.length, 3, 900);
  // credits
  [[5000, 'Pocket Change'], [50000, 'Savings'], [250000, 'Wealthy'], [1000000, 'Millionaire', 'Tycoon'], [5000000, 'Credit Baron']].forEach(([n, name, t]) => ach('cred' + n, name, `Earn ${fmt(n)} credits in total.`, st('credEarned'), n, Math.round(n * .02), t));
  [[10000, 'Shopper'], [200000, 'Big Spender']].forEach(([n, name]) => ach('spend' + n, name, `Spend ${fmt(n)} credits.`, st('credSpent'), n, Math.round(n * .03)));
  // modes
  [[10, 'Endless Rookie'], [30, 'Endless Runner'], [60, 'Endless Legend', 'Unending']].forEach(([n, name, t]) => ach('end' + n, name, `Reach wave ${n} in Endless.`, st('endlessBest'), n, 200 + n * 25, t));
  [[20, 'Quick Draw'], [45, 'Speed Demon'], [80, 'Time Lord', 'Time Lord']].forEach(([n, name, t]) => ach('tt' + n, name, `Hit ${n} targets in one Time Trial.`, st('trialBest'), n, 200 + n * 15, t));
  [[5, 'Puzzler'], [25, 'Brain Shot'], [60, 'Riddle Sniper']].forEach(([n, name]) => ach('pz' + n, name, `Solve ${n} Puzzle Mode challenges.`, st('puzzleMode'), n, 200 + n * 20));
  [[1, 'Arena Debut'], [10, 'Arena Regular'], [40, 'Arena Legend']].forEach(([n, name]) => ach('ba' + n, name, `Win ${n} Boss Arena fights.`, st('arenaWins'), n, 250 + n * 40));
  [[3, 'Tournament Rounds'], [15, 'Circuit Pro'], [40, 'Grand Champion', 'Grand Champion']].forEach(([n, name, t]) => ach('cm' + n, name, `Win ${n} Championship Mode rounds.`, st('champMode'), n, 250 + n * 40, t));
  [[5, 'Free Spirit'], [30, 'Sandbox Star']].forEach(([n, name]) => ach('fp' + n, name, `Play ${n} Free Play sessions.`, st('freePlays'), n, 150 + n * 10));
  [[5, 'Practice Makes Perfect'], [40, 'Range Rat']].forEach(([n, name]) => ach('pr' + n, name, `Finish ${n} practice drills.`, st('practice'), n, 120 + n * 8));
  // challenges, collectibles, time
  [[1, 'Daily Duty'], [10, 'Regular'], [50, 'Committed'], [200, 'Devoted', 'Dedicated']].forEach(([n, name, t]) => ach('day' + n, name, `Finish ${n} daily challenges.`, st('dailies'), n, 150 + n * 10, t));
  [[1, 'Week One'], [10, 'Weekly Warrior'], [40, 'Season Sniper']].forEach(([n, name]) => ach('wk' + n, name, `Finish ${n} weekly challenges.`, st('weeklies'), n, 300 + n * 40));
  [[1, 'Data Core'], [10, 'Data Miner'], [50, 'Archivist'], [200, 'Treasure Hunter', 'Treasure Hunter'], [500, 'Seen It All']].forEach(([n, name, t]) => ach('col' + n, name, `Find ${n} hidden data cores.`, st('collects'), n, 150 + n * 12, t));
  [[3600e3, 'Hour on the Range'], [36000e3, 'Ten Hours'], [360000e3, 'Hundred Hours', 'Lifer']].forEach(([n, name, t]) => ach('time' + n, name, `Play for ${Math.round(n / 3600e3)} hour${n > 3600e3 ? 's' : ''}.`, st('playMs'), n, 300 + n / 3600e3 * 40, t));
  [[3, 'Rank Up'], [12, 'Promoted'], [24, 'Officer'], [36, 'High Command'], [41, 'Deadeye Rank', 'Supreme']].forEach(([n, name, t]) => ach('rank' + n, name, `Reach rank ${RANKS[n].name}.`, s => rankOf(s.xp).i, n, 300 + n * 50, t));
})();
const ACHBY = Object.fromEntries(ACH.map(a => [a.id, a]));

/* ---------- daily and weekly challenges ----------
   Seeded from the date. Missing a day costs nothing: new ones just appear. Progress counts in every mode. */
const CH_KINDS = [
  { k: 'hits', n: 'Land {g} hits', g: [40, 80, 150], w: [500, 900] }, { k: 'levels', n: 'Clear {g} campaign levels', g: [3, 5, 8], w: [25, 40] },
  { k: 'stars', n: 'Earn {g} stars', g: [6, 12, 20], w: [60, 100] }, { k: 'drones', n: 'Shoot down {g} drones', g: [15, 30, 50], w: [200, 350] },
  { k: 'robots', n: 'Take down {g} zombies', g: [15, 30, 50], w: [200, 350] }, { k: 'balloons', n: 'Stop {g} runaway drones', g: [15, 30, 50], w: [200, 300] },
  { k: 'perfect', n: 'Finish {g} levels with 100% accuracy', g: [1, 2, 4], w: [10, 18] }, { k: 'long', n: 'Hit {g} targets over 150 m', g: [5, 12, 20], w: [60, 120] },
  { k: 'boss', n: 'Defeat {g} bosses', g: [1, 1, 2], w: [3, 6] }, { k: 'endless', n: 'Reach wave {g} in Endless', g: [5, 8, 12], w: [15, 22], max: true },
  { k: 'weak', n: 'Land {g} headshots', g: [5, 10, 20], w: [60, 120] }, { k: 'streak', n: 'Hit {g} shots in a row', g: [8, 12, 18], w: [25, 35], max: true },
];
function rollChallenges(kind) {
  const key = kind === 'daily' ? dayKey() : weekKey(), slot = S[kind];
  if (slot.key === key && slot.list.length) return;
  const r = rng(hash32(key + kind)), pool = r.shuffle(CH_KINDS.filter(c => !(c.k === 'boss' && S.lvl < 26) && !(c.k === 'endless' && S.lvl < 8) && !(c.k === 'perfect' && S.lvl < 3))), list = [];
  for (let i = 0; i < 3; i++) { const c = pool[i], g = kind === 'daily' ? c.g[i] : c.w[i % 2]; list.push({ k: c.k, g, n: c.n.replace('{g}', g).replace(/^(Defeat|Finish) 1 (bosses|levels)/, (m, a, b) => `${a} 1 ${b === 'bosses' ? 'boss' : 'level'}`), cr: kind === 'daily' ? 250 + i * 200 : 2500 + i * 1500, xp: kind === 'daily' ? 150 + i * 100 : 1200 + i * 600 }); }
  S[kind] = { key, list, prog: {}, done: {} };
}
function chProgress(k, v, isMax) {
  for (const kind of ['daily', 'weekly']) { const slot = S[kind]; slot.list.forEach((c, i) => { if (c.k !== k || slot.done[i]) return; const cur = slot.prog[i] || 0; slot.prog[i] = (CH_KINDS.find(x => x.k === k) || {}).max ? Math.max(cur, v) : cur + v; }); }
}
