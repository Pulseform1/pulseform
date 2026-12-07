  /* ---------- soldiers ---------- */
  // kind: melee (hits whoever touches them), gun (one target), shot (pellets in a cone), flame (everything in a cone),
  // pierce (one shot through a line), lob (a shell that bursts), chain (lightning that jumps), mini (very fast gun)
  const UNITS = [
    { id: 'brawler', name: 'Brawler', cost: 500, hp: 280, range: 48, dmg: 24, rate: .42, kind: 'melee', hits: 2, unlock: 1, body: '#e0574a', gun: 'knife', text: 'Tough knife fighter. Blocks a hall and hits whoever comes close.' },
    { id: 'rifle', name: 'Rifleman', cost: 1000, hp: 100, range: 250, dmg: 17, rate: .3, kind: 'gun', unlock: 1, body: '#4aa3ff', gun: 'rifle', text: 'Steady fire at range. The backbone of the squad.' },
    { id: 'shotgun', name: 'Shotgunner', cost: 3000, hp: 150, range: 150, dmg: 12, pellets: 7, spread: .5, rate: .85, kind: 'shot', unlock: 2, body: '#f29b38', gun: 'shotgun', text: 'Blasts a spread of pellets. Shreds packed crowds up close.' },
    { id: 'flamer', name: 'Flamer', cost: 6000, hp: 170, range: 118, dmg: 60, arc: .55, kind: 'flame', unlock: 4, body: '#d8452e', gun: 'flamer', text: 'Burns everything in a cone, every second it is in range.' },
    { id: 'sniper', name: 'Sniper', cost: 10000, hp: 80, range: 600, dmg: 150, rate: 1.5, pierce: 4, kind: 'pierce', unlock: 6, body: '#5f7a3a', gun: 'sniper', text: 'Huge range. Each shot goes through up to four zombies.' },
    { id: 'grenadier', name: 'Grenadier', cost: 15000, hp: 130, range: 340, dmg: 75, splash: 78, rate: 1.3, kind: 'lob', unlock: 8, body: '#8a6ad8', gun: 'launcher', text: 'Lobs grenades into the crowd. Great against big packs.' },
    { id: 'tesla', name: 'Tesla Trooper', cost: 25000, hp: 150, range: 220, dmg: 60, chain: 6, rate: .9, kind: 'chain', unlock: 10, body: '#2ec4d6', gun: 'tesla', text: 'Lightning that jumps between six zombies.' },
    { id: 'minigun', name: 'Minigunner', cost: 35000, hp: 220, range: 280, dmg: 12, rate: .06, kind: 'mini', unlock: 13, body: '#59606e', gun: 'minigun', text: 'A wall of bullets once the barrels spin up.' },
    { id: 'tank', name: 'Tank', cost: 50000, hp: 1800, range: 390, dmg: 280, splash: 96, rate: 1.7, kind: 'lob', unlock: 16, body: '#c9b77a', gun: 'tank', tank: true, text: 'A battle tank. Soaks hits and fires shells that clear corridors.' },
  ];
  const UBY = Object.fromEntries(UNITS.map(u => [u.id, u]));
  const MAXLV = 5;
  const upCost = (u, lv) => Math.round(u.cost * .7 * lv);
  const lvDmg = lv => 1 + .45 * (lv - 1), lvHp = lv => 1 + .3 * (lv - 1);

  /* ---------- zombies ---------- */
  const ZOMBIES = {
    walker: { hp: 22, sp: 46, r: 11, dps: 9, cash: 30, col: '#7fae6a', dark: '#4e7a45' },
    runner: { hp: 15, sp: 96, r: 10, dps: 7, cash: 30, col: '#b5d77a', dark: '#6f9447', eye: '#ff3b30' },
    armored: { hp: 60, sp: 40, r: 12, dps: 11, armor: 5, cash: 70, col: '#76a06a', dark: '#476b40', helm: true },
    spitter: { hp: 34, sp: 40, r: 11, dps: 6, spit: 135, spitDmg: 12, spitRate: 1.9, cash: 60, col: '#9b8fc9', dark: '#5d528f' },
    boomer: { hp: 40, sp: 40, r: 14, dps: 9, boom: 62, boomDmg: 60, cash: 60, col: '#c8cf63', dark: '#878d32' },
    brute: { hp: 360, sp: 30, r: 20, dps: 40, cash: 300, col: '#5f8f52', dark: '#355a2f' },
    boss: { hp: 6500, sp: 22, r: 34, dps: 160, cash: 10000, col: '#3f6e3a', dark: '#1f3d1c', boss: true },
  };

  /* ---------- maps: floor rectangles [x, y, w, h] in cells; the horde enters on the right edge, the base is the left edge ---------- */
  const MAPS = [
    { name: 'Main Street', rects: [[0, 5, 32, 4]] },
    { name: 'The Bend', rects: [[0, 2, 14, 3], [11, 2, 3, 10], [11, 9, 21, 3]] },
    { name: 'The Fork', rects: [[0, 5, 9, 4], [7, 1, 3, 5], [7, 1, 25, 3], [7, 8, 3, 5], [7, 10, 25, 3]] },
    { name: 'Crossroads', rects: [[0, 5, 32, 4], [14, 0, 4, 14]] },
    { name: 'Switchback', rects: [[22, 10, 10, 3], [22, 1, 3, 12], [10, 1, 15, 3], [10, 1, 3, 12], [0, 10, 13, 3]] },
    { name: 'Twin Halls', rects: [[0, 1, 32, 3], [0, 10, 32, 3], [4, 1, 3, 12]] },
    { name: 'The Killbox', rects: [[0, 6, 8, 2], [8, 2, 16, 10], [24, 5, 8, 4]] },
    { name: 'Zigzag', rects: [[0, 2, 10, 3], [7, 2, 3, 6], [7, 6, 10, 3], [14, 6, 3, 6], [14, 9, 10, 3], [21, 4, 3, 8], [21, 4, 11, 3]] },
    { name: 'Three Lanes', rects: [[0, 1, 32, 2], [0, 6, 32, 2], [0, 11, 32, 2], [3, 1, 2, 12], [27, 1, 2, 12]] },
    { name: 'The Fortress', rects: [[0, 6, 5, 2], [5, 3, 8, 8], [13, 6, 6, 2], [19, 1, 13, 12]] },
  ];
  // the four zones of the campaign, five levels each
  const ZONES = [
    { name: 'Downtown', floor: '#d5d8de', floor2: '#cdd0d7', wall: '#fbfbfc', wallTop: '#f1f2f4', edge: '#6f7682', bg: '#c9ccd2' },
    { name: 'The Mall', floor: '#e3d3ba', floor2: '#dccab0', wall: '#fffaf1', wallTop: '#f7eedd', edge: '#8f7656', bg: '#d8c8ae' },
    { name: 'St. Mercy Hospital', floor: '#c8e2da', floor2: '#bfdbd2', wall: '#fbfffd', wallTop: '#eefaf6', edge: '#5f8a7e', bg: '#b7d1ca' },
    { name: 'Fort Grimm', floor: '#bdb99f', floor2: '#b5b196', wall: '#ece7cc', wallTop: '#e2dcbd', edge: '#5f5a3d', bg: '#a7a387' },
  ];
  const LEVEL_MAP = [0, 1, 3, 2, 4, 6, 5, 7, 3, 9, 1, 4, 2, 7, 6, 5, 8, 1, 9, 7];
  const NLEVELS = 20;
  const level = L => ({ L, map: LEVEL_MAP[L - 1], zone: Math.floor((L - 1) / 5), waves: 5 + Math.ceil(L / 3), hp: 1 + .12 * (L - 1), count: 1 + .065 * (L - 1), boss: L % 5 === 0, cash: 1500 + 600 * (L - 1) });

  /* ---------- abilities ---------- */
  const ABIL = [
    { id: 'grenade', name: 'Grenade', key: 'KeyG', cd: 10, aim: true, unlock: 1, icon: 'grenade', text: 'Tap to throw. Blasts a crowd.' },
    { id: 'barricade', name: 'Barricade', key: 'KeyB', cd: 1.5, aim: true, cell: true, cost: 800, unlock: 3, icon: 'wall', text: 'Tap a corridor tile to build a wall. Zombies must smash it.' },
    { id: 'freeze', name: 'Freeze', key: 'KeyF', cd: 50, unlock: 5, icon: 'freeze', text: 'Slows the whole horde for 6 seconds.' },
    { id: 'airstrike', name: 'Airstrike', key: 'KeyA', cd: 40, aim: true, unlock: 7, icon: 'jet', text: 'Tap to call bombs down a strip of the map.' },
    { id: 'nuke', name: 'Nuke', key: 'KeyN', cd: 0, once: true, unlock: 12, icon: 'nuke', text: 'Once per battle: wipes out every zombie (bosses lose a third).' },
  ];
  const ABY = Object.fromEntries(ABIL.map(a => [a.id, a]));

  /* ---------- training: permanent upgrades bought with medals ---------- */
  const TRAIN = [
    { id: 'dmg', name: 'Firepower', text: '+8% damage for every soldier', max: 10, per: .08 },
    { id: 'hp', name: 'Body Armor', text: '+10% soldier health', max: 10, per: .1 },
    { id: 'cash', name: 'War Chest', text: '+400 starting cash', max: 10, per: 400 },
    { id: 'bounty', name: 'Bounty', text: '+6% cash for every kill', max: 10, per: .06 },
    { id: 'base', name: 'Fortify', text: '+3 base health', max: 10, per: 3 },
    { id: 'cool', name: 'Quick Hands', text: '-6% ability cooldowns', max: 8, per: .06 },
    { id: 'squad', name: 'Squad Size', text: '+1 soldier you can field (8 to start)', max: 8, per: 1 },
  ];
  const trainCost = (t, r) => 2 + r * 2 + (t.id === 'squad' ? r * 2 : 0);
  const tr = id => { const t = TRAIN.find(x => x.id === id); return (S.train[id] || 0) * t.per; };

  /* ---------- missions ---------- */
  const MISSIONS = [
    { t: 'kills', text: n => `Defeat ${fmt(n)} zombies`, goals: [1500, 4000, 10000, 25000], rw: [3, 5, 8, 12], stat: () => S.kills },
    { t: 'grenades', text: n => `Throw ${n} grenades`, goals: [10, 25, 60], rw: [3, 5, 8], stat: () => S.stats.grenades },
    { t: 'brutes', text: n => `Defeat ${n} Brutes`, goals: [10, 30, 80], rw: [3, 6, 9], stat: () => S.stats.brutes },
    { t: 'barricades', text: n => `Build ${n} barricades`, goals: [8, 20, 50], rw: [3, 5, 8], stat: () => S.stats.barricades },
    { t: 'wins', text: n => `Win ${n} battles`, goals: [2, 5, 10], rw: [4, 7, 12], stat: () => S.stats.wins },
    { t: 'bosses', text: n => `Defeat ${n} bosses`, goals: [1, 3, 6], rw: [5, 8, 12], stat: () => S.stats.bosses },
    { t: 'cash', text: n => `Earn ${fmt(n)} cash in battle`, goals: [200000, 600000, 2000000], rw: [3, 6, 10], stat: () => S.stats.cash },
  ];

  /* ---------- daily twists ---------- */
  const TWISTS = [
    { id: 'rush', name: 'Runner Rush', text: 'Nearly every zombie is a runner.', mix: { runner: 8, walker: 1 } },
    { id: 'big', name: 'Big Boys', text: 'Three times the Brutes.', brutes: 3 },
    { id: 'budget', name: 'Tight Budget', text: 'Kills pay half, but you start with more.', cash: .5, start: 4000 },
    { id: 'glass', name: 'Glass Cannons', text: 'Soldiers deal double damage but have half health.', udmg: 2, uhp: .5 },
    { id: 'swarm', name: 'The Swarm', text: 'Twice as many zombies with half the health.', count: 2, hp: .5 },
    { id: 'armor', name: 'Riot Gear', text: 'Most zombies wear helmets.', mix: { armored: 6, walker: 2 } },
    { id: 'boom', name: 'Pop Goes', text: 'Boomers everywhere. Keep your soldiers spread out.', mix: { boomer: 5, walker: 3 } },
  ];
