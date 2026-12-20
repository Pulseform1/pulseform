
  /* ================= the long game: levels, challenges, achievements, cosmetics, vehicles, districts, missions ================= */
  // Everything here is data. The rules that use it live in 72-meta.js (progress, missions, events) and 87-meta-ui.js
  // (the menus). Prices are in the game's one currency, cash ($), earned only by playing: nothing here costs real money.

  /* ---------- rarities ---------- */
  const RAR = {
    common: { n: 'Common', c: '#b8c0cc', k: 0 }, rare: { n: 'Rare', c: '#4da3ff', k: 1 }, epic: { n: 'Epic', c: '#b45cff', k: 2 },
    legendary: { n: 'Legendary', c: '#ffb020', k: 3 }, mythic: { n: 'Mythic', c: '#ff3b6b', k: 4 },
  };

  /* ---------- levels ---------- */
  // XP to go from level L to L+1. It keeps climbing to level 100 and then holds, so levels never run out.
  const xpNeed = L => { const l = Math.min(L, 100) - 1; return Math.round(100 + 50 * l + 2 * l * l); };
  const LVL_CASH = L => 200 + 40 * Math.min(L, 120);   // cash for reaching level L
  // titles you can wear under your name: from levels, and from achievements (see ACH: title)
  const LVTITLES = [[1, 'Survivor'], [3, 'Scavenger'], [5, 'Street Rat'], [8, 'Zombie Hunter'], [12, 'Road Warrior'], [16, 'Undertaker'], [20, 'Dead End Legend'], [25, 'Horde Breaker'],
    [30, 'Apocalypse Ace'], [40, 'Last Hope'], [50, 'Mayor of the Dead'], [60, 'Night Stalker'], [75, 'Immortal'], [100, 'The Last One Alive']];
  // what each level opens up (shown on the level-up card and the Profile's road map)
  const LV_UNLOCK = {
    2: ['mode:blitz'], 3: ['dist:downtown'], 4: ['mode:race'], 5: ['mode:explore'], 6: ['dist:beach'], 10: ['dist:industrial'], 14: ['dist:desert'], 18: ['dist:snow'], 24: ['dist:future'],
  };
  // every 5 levels: a milestone gift (free, kept for good)
  const MILESTONES = { 5: { cash: 2500, item: 'hat:beanie' }, 10: { cash: 5000, item: 'acc:backpack' }, 15: { cash: 7500, item: 'trail:spark' }, 20: { cash: 10000, item: 'car:buggy' },
    25: { cash: 12500, item: 'outfit:hazmat' }, 30: { cash: 15000, item: 'hat:viking' }, 40: { cash: 20000, item: 'kill:ghost' }, 50: { cash: 30000, item: 'car:golden' },
    60: { cash: 35000, item: 'skin:shadow' }, 75: { cash: 50000, item: 'hat:halo' }, 100: { cash: 100000, item: 'skin:gold' } };

  /* ---------- districts ---------- */
  // Old Town is the original map, exactly as it was. The others are new towns across the bay, each with its own look,
  // weather, hidden things and jobs. They open as you level up.
  const OLD_THEME = { water: '#2f7db0', shore: '#e8d7a0', road: '#4b505b', line: '#f2c94c', walk: '#cfcabd', curb: '#9b968a', grass: '#6cbf4f', grassDot: 'rgba(40,110,40,.25)', flowers: true,
    plaza: ['#dccaa2', '#d2bf96'], lot: '#5d626d', gas: '#9ea2aa', bld: '#6a6e78', sea: 0x2f7db0,
    walls: ['#c98f6a', '#b9a58e', '#9aa6b6', '#d4c39a', '#a98aa0', '#8fa98a', '#c7b8a8', '#9a8a7a'], roofs: ['#7e8794', '#a35d4a', '#6e7f6a', '#8a7a9a', '#b8a27a', '#5f6b7d', '#9a6a5a', '#c4c0b6'],
    glass: .3, hgt: 1, tree: 'round', treeCols: ['#3f9a3a', '#4fae45', '#358a3a', '#5bb04a'], trunk: 0x7a5233, park: .76, bldK: .62,
    sky: 0x96a196, hemi: 0xdfe8da, sun: 0xf4e8cf, fogN: 1150, fogF: 2650, grip: 1, mini: { grass: [90, 160, 80], walk: [150, 150, 150], water: [40, 110, 160] } };
  const DISTS = [
    { id: 'oldtown', name: 'Old Town', lvl: 1, seed: 20261208, ic: 'ruin', col: '#ff7a3c', text: 'Where it all started: the original streets of Dead End Blvd.', item: 'Lost Tapes', weather: ['clear', 'clear', 'rain', 'fog'], th: {} },
    { id: 'downtown', name: 'Downtown', lvl: 3, seed: 7310, ic: 'city', col: '#4da3ff', text: 'Glass towers, wide avenues and a lot of dead office workers.', item: 'Gold Records', weather: ['clear', 'rain', 'fog'],
      th: { walls: ['#8a96a8', '#a8b4c4', '#6e7a8c', '#c4ccd8', '#5a6678', '#9aa8b8'], roofs: ['#4a5462', '#5a6474', '#3e4652'], glass: .62, hgt: 1.9, park: .7, bldK: .72, walk: '#c8c8cc', plaza: ['#c8c4bc', '#bcb8b0'], treeCols: ['#3f8a3a', '#4a9a44'], sky: 0x9aa4b2, hemi: 0xe0e6f0, sun: 0xf0f0ff } },
    { id: 'beach', name: 'Beach Town', lvl: 6, seed: 5521, ic: 'beach', col: '#ffd23f', text: 'Pastel houses, palm trees and sand everywhere. The tide brought the dead in.', item: 'Seashells', weather: ['clear', 'clear', 'clear', 'rain'],
      th: { drift: 'rgba(240,226,180,.7)', grass: '#e6d08e', grassDot: 'rgba(190,150,80,.25)', flowers: false, walk: '#f0e6cc', curb: '#cbbf9e', plaza: ['#f2e0b0', '#e8d4a0'], water: '#2fa8c8', sea: 0x2fa8c8, shore: '#f4e4b0',
        walls: ['#ffb4a8', '#a8e0d8', '#fff0a8', '#c8b4ff', '#ffd0a0', '#ffffff', '#b4e4ff'], roofs: ['#e07a5a', '#5ab4c8', '#f0c050', '#ffffff'], glass: .1, hgt: .62, tree: 'palm', treeCols: ['#3fae5a', '#4fc06a', '#2f9a4a'], park: .82,
        sky: 0x9fd4e8, hemi: 0xfff4e0, sun: 0xfff0c0, mini: { grass: [220, 200, 140], walk: [230, 220, 190], water: [40, 160, 200] } } },
    { id: 'industrial', name: 'Industrial District', lvl: 10, seed: 9917, ic: 'factory', col: '#9aa3ad', text: 'Warehouses, fuel tanks and rail yards. Loud, smoky and full of barrels.', item: 'Lost Gears', weather: ['fog', 'rain', 'clear', 'smog'],
      th: { grass: '#7a7a5a', grassDot: 'rgba(60,60,40,.3)', flowers: false, walk: '#a8a69c', curb: '#7c7a70', plaza: ['#8c8a80', '#848278'], lot: '#4c4f56', road: '#3c3f46',
        walls: ['#8a5a48', '#6e6e6e', '#9a8a6a', '#5a6a72', '#7a4a3a', '#a0a090'], roofs: ['#4a4a4a', '#5a5048', '#3a4248'], glass: .05, hgt: .85, tree: 'round', treeCols: ['#5a7a3a', '#4a6a30'], park: .7, bldK: .7, barrels: 3,
        sky: 0x8a8a80, hemi: 0xd0ccc0, sun: 0xe8dcc0, fogN: 900, fogF: 2200, mini: { grass: [120, 120, 90], walk: [160, 160, 150], water: [50, 90, 110] } } },
    { id: 'desert', name: 'Desert Town', lvl: 14, seed: 3301, ic: 'cactus', col: '#e0a050', text: 'A dusty town in the dunes. Adobe walls, cactus and heat haze.', item: 'Fossils', weather: ['clear', 'clear', 'sand'],
      th: { drift: 'rgba(232,196,138,.85)', grass: '#e0b878', grassDot: 'rgba(170,110,50,.25)', flowers: false, walk: '#e8d0a8', curb: '#c4a880', plaza: ['#e4c08c', '#d8b480'], water: '#3a9ab0', sea: 0x3a9ab0, shore: '#f0d8a0', road: '#5a5048',
        walls: ['#d4a070', '#e0b888', '#c88a5a', '#e8c8a0', '#b87a4a'], roofs: ['#b06a40', '#c88050', '#a05a38'], glass: 0, hgt: .6, tree: 'cactus', treeCols: ['#4a8a3a', '#5a9a44'], park: .74,
        sky: 0xe8c890, hemi: 0xfff0d0, sun: 0xffe0a0, fogN: 1300, fogF: 2800, mini: { grass: [220, 180, 120], walk: [230, 210, 170], water: [60, 150, 170] } } },
    { id: 'snow', name: 'Snowy City', lvl: 18, seed: 1224, ic: 'snow', col: '#bfe6ff', text: 'Frozen streets and icy roads: cars slide. The dead do not feel the cold.', item: 'Snow Globes', weather: ['snow', 'snow', 'clear', 'fog'],
      th: { drift: '#f6f9fc', grass: '#eef4fa', grassDot: 'rgba(160,190,220,.3)', flowers: false, walk: '#e8eef4', curb: '#b4bcc8', plaza: ['#e4eaf2', '#d8e0ea'], road: '#5a606c', line: '#e8eef4', water: '#5a8aa8', sea: 0x5a8aa8, shore: '#f4f8fc',
        walls: ['#a85a4a', '#8a9ab0', '#c8b8a0', '#6a7a90', '#b0a090'], roofs: ['#f4f8fc', '#e8eef6'], glass: .15, hgt: .9, tree: 'pine', treeCols: ['#2f6a4a', '#3a7a54', '#2a5a40'], park: .74, grip: .55,
        sky: 0xc8d4e0, hemi: 0xf0f4ff, sun: 0xe8f0ff, fogN: 900, fogF: 2300, mini: { grass: [230, 240, 250], walk: [210, 218, 228], water: [80, 130, 160] } } },
    { id: 'future', name: 'Neon City', lvl: 24, seed: 2099, ic: 'neon', col: '#ff4dd2', text: 'A city of tomorrow: neon towers, glowing roads and hover cars left humming in the street.', item: 'Data Chips', weather: ['clear', 'rain', 'neon'],
      th: { grass: '#2a2c3a', grassDot: 'rgba(120,60,200,.25)', flowers: false, walk: '#3a3c4c', curb: '#5a5ce0', plaza: ['#30324a', '#383a54'], road: '#1e2030', line: '#4dfcff', lot: '#24263a', gas: '#3a3c50', water: '#1a2a5a', sea: 0x1a2a5a, shore: '#4dfcff',
        walls: ['#2a2e48', '#3a2e58', '#1e3448', '#2e2e3e'], roofs: ['#ff4dd2', '#4dfcff', '#9b5cff', '#ffd23f'], glass: .7, hgt: 2.1, tree: 'pylon', treeCols: ['#4dfcff', '#ff4dd2', '#9b5cff'], park: .7, bldK: .7,
        sky: 0x2a2440, hemi: 0xb0a0ff, sun: 0xc8b0ff, fogN: 1000, fogF: 2500, neon: true, mini: { grass: [50, 50, 70], walk: [70, 70, 90], water: [30, 40, 90] } } },
  ];
  const DBY = Object.fromEntries(DISTS.map(d => [d.id, d]));
  const themeOf = id => seaTheme(grimeTheme(Object.assign({}, OLD_THEME, (DBY[id] || DISTS[0]).th, { mini: Object.assign({}, OLD_THEME.mini, ((DBY[id] || DISTS[0]).th || {}).mini || {}) }), id), id);   // washed out by the outbreak (74-decay.js), then dressed for the season (73-season.js)

  /* ---------- new vehicles (they join the CARS list: every one drives, crashes and burns like the rest) ---------- */
  Object.assign(CARS, {
    supercar: { name: 'Vortex', len: 58, wid: 29, hp: 200, maxV: 730, acc: 920, turn: 3.1, grip: 6.6, mass: .95, cols: ['#ff2e4d', '#1fd1a5', '#ffcc00', '#2c64c9'], low: true, spoiler: true },
    monster: { name: 'Crusher', len: 64, wid: 38, hp: 560, maxV: 470, acc: 620, turn: 2.4, grip: 6, mass: 2.2, cols: ['#2c64c9', '#e14b2b', '#3e7d4a'], monster: true },
    buggy: { name: 'Dune Buggy', len: 46, wid: 28, hp: 160, maxV: 570, acc: 820, turn: 3.4, grip: 6, mass: .7, cols: ['#ff8a3d', '#ffd23f', '#9be15d'], buggy: true },
    limo: { name: 'Stretch', len: 92, wid: 30, hp: 300, maxV: 470, acc: 480, turn: 2.0, grip: 7, mass: 1.7, cols: ['#14161c', '#f5f5f5'] },
    icecream: { name: 'Mr Frosty', len: 64, wid: 32, hp: 320, maxV: 420, acc: 450, turn: 2.3, grip: 6.5, mass: 1.6, cols: ['#ffc8e0'], box: true, cone: true },
    hearse: { name: 'Last Ride', len: 72, wid: 29, hp: 290, maxV: 530, acc: 560, turn: 2.5, grip: 6.8, mass: 1.4, cols: ['#1e1e24'], wagon: true },
    hover: { name: 'Hover Taxi', len: 56, wid: 30, hp: 230, maxV: 640, acc: 780, turn: 3.3, grip: 4.6, mass: .9, cols: ['#4dfcff', '#ff4dd2', '#ffd23f'], hover: true },
    plow: { name: 'Snow Plow', len: 66, wid: 34, hp: 620, maxV: 430, acc: 480, turn: 2.3, grip: 7.5, mass: 2.6, cols: ['#ff8a00'], bed: true, plow: true },
    golden: { name: 'Golden Bolt', len: 56, wid: 27, hp: 260, maxV: 700, acc: 860, turn: 3.05, grip: 6.4, mass: .95, cols: ['#e8b923'], stripe: true, gold: true },
    rally: { name: 'Rally X', len: 54, wid: 27, hp: 230, maxV: 620, acc: 840, turn: 3.25, grip: 7.6, mass: .9, cols: ['#2c64c9', '#ffffff', '#ff4d4d'], rack: true, stripe: true },
    jeep: { name: 'Trail Jeep', len: 52, wid: 30, hp: 300, maxV: 500, acc: 640, turn: 2.8, grip: 7.2, mass: 1.3, cols: ['#4a6a3a', '#c8a060', '#2b2f3a'], buggy: true, jeep: true },
  });
  // the big garage: work trucks, buses, the semi and other odd rides, each with its own shape (x3: carGeoX in
  // 77b-cars-x.js draws it; carIconX its flat picture). ram: how hard it hits the dead (and bosses) when you run them down
  Object.assign(CARS, {
    tuktuk: { name: 'Putt-Putt', len: 40, wid: 24, hp: 130, maxV: 380, acc: 560, turn: 3.6, grip: 7, mass: .6, cols: ['#ffd23f', '#2f9e6f', '#3d7fd6', '#ff6fa8'], x3: 1 },
    tractor: { name: 'Old Bessie', len: 50, wid: 30, hp: 380, maxV: 300, acc: 430, turn: 2.7, grip: 8.2, mass: 1.8, cols: ['#2f9e4f', '#e0263a', '#ff8a00'], x3: 1, ram: 1.25 },
    roadster: { name: 'Belle', len: 56, wid: 26, hp: 190, maxV: 560, acc: 640, turn: 3, grip: 6.4, mass: .9, cols: ['#7a0f16', '#1d2f5e', '#f4efe6', '#2f6a4a'], x3: 1 },
    towtruck: { name: 'Hook', len: 66, wid: 30, hp: 420, maxV: 470, acc: 520, turn: 2.4, grip: 6.8, mass: 1.8, cols: ['#ffd23f', '#e0263a', '#2c64c9'], x3: 1, ram: 1.2 },
    lowrider: { name: 'Bouncer', len: 64, wid: 28, hp: 250, maxV: 500, acc: 560, turn: 2.5, grip: 6.2, mass: 1.25, cols: ['#8a1fd1', '#e0263a', '#1fb8b0', '#ff6fa8'], x3: 1 },
    ambulance: { name: 'Lifeline', len: 68, wid: 32, hp: 380, maxV: 520, acc: 560, turn: 2.4, grip: 6.8, mass: 1.6, cols: ['#f5f5f5', '#ffd23f'], x3: 1, ram: 1.1 },
    rv: { name: 'Wanderer', len: 92, wid: 34, hp: 520, maxV: 400, acc: 380, turn: 1.9, grip: 6.5, mass: 2.4, cols: ['#c14a3a', '#2c64c9', '#2f9e6f'], x3: 1, ram: 1.3 },
    garbage: { name: 'Trash King', len: 80, wid: 34, hp: 760, maxV: 390, acc: 400, turn: 2, grip: 7, mass: 3, cols: ['#3e7d4a', '#e8e8ee', '#ff8a00'], x3: 1, ram: 1.5 },
    bus: { name: 'Big Yellow', len: 104, wid: 34, hp: 680, maxV: 420, acc: 380, turn: 1.8, grip: 6.8, mass: 3, cols: ['#ffcc00', '#e8e8ee', '#2c64c9'], x3: 1, ram: 1.5 },
    dump: { name: 'Rock Hauler', len: 80, wid: 36, hp: 860, maxV: 400, acc: 420, turn: 2, grip: 7, mass: 3.4, cols: ['#ffd23f', '#ff8a00', '#c14a3a'], x3: 1, ram: 1.6 },
    mixer: { name: 'Mixmaster', len: 82, wid: 34, hp: 820, maxV: 380, acc: 400, turn: 1.95, grip: 7, mass: 3.4, cols: ['#e8e8ee', '#ff8a00', '#2c64c9'], x3: 1, ram: 1.6 },
    racer: { name: 'Nitro Zero', len: 56, wid: 29, hp: 210, maxV: 700, acc: 900, turn: 3.2, grip: 6.8, mass: .9, cols: ['#1fd1a5', '#ff2e4d', '#ffcc00', '#14161c'], x3: 1, low: true },
    firetruck: { name: 'Red Alert', len: 96, wid: 34, hp: 900, maxV: 470, acc: 460, turn: 1.9, grip: 7, mass: 3.2, cols: ['#d8262e', '#ffd23f'], x3: 1, ram: 1.5 },
    armored: { name: 'Vault', len: 70, wid: 34, hp: 1150, maxV: 430, acc: 440, turn: 2.1, grip: 7.2, mass: 3.4, cols: ['#5a6070', '#2f4a3a', '#e8e8ee'], x3: 1, ram: 1.7 },
    apc: { name: 'Bulldog', len: 82, wid: 38, hp: 1450, maxV: 420, acc: 460, turn: 2, grip: 7.6, mass: 4, cols: ['#556b2f', '#c8a060', '#3a3f4c'], x3: 1, ram: 1.9 },
    semi: { name: 'Big Rig', len: 128, wid: 34, hp: 1600, maxV: 420, acc: 300, turn: 1.55, grip: 7.4, mass: 5, cols: ['#e0263a', '#2c64c9', '#14161c', '#e8e8ee'], x3: 1, ram: 2.2 },
  });
  // a few of the small new ones are left about town too (the big rigs only ever come from your garage)
  TRAFFIC.push('tuktuk', 'roadster', 'ambulance');
  // how you get each car into your garage: buy it (price, from a level; gems = costs Red Gems instead of cash), or earn it (rare cars: an achievement or a secret)
  const VEHX = [
    { id: 'compact', price: 1500 }, { id: 'taxi', price: 2500 }, { id: 'pickup', price: 3000 }, { id: 'van', price: 3500 }, { id: 'sedan', price: 2000 },
    { id: 'muscle', price: 5000 }, { id: 'jeep', price: 6000, lvl: 4 }, { id: 'sports', price: 7000 }, { id: 'buggy', price: 9000, lvl: 8 }, { id: 'limo', price: 11000, lvl: 9 },
    { id: 'police', price: 12000 }, { id: 'rally', price: 16000, lvl: 12 }, { id: 'supercar', gems: 80 }, { id: 'monster', gems: 150 }, { id: 'swat', price: 25000 },
    // the big garage (later): cheap little runabouts up to the semi
    { id: 'tuktuk', price: 1200 }, { id: 'tractor', price: 3800 }, { id: 'roadster', price: 4500 }, { id: 'towtruck', price: 7500, lvl: 4 }, { id: 'lowrider', price: 8000, lvl: 6 },
    { id: 'ambulance', price: 9500, lvl: 5 }, { id: 'rv', price: 13000, lvl: 7 }, { id: 'garbage', price: 14000, lvl: 8 }, { id: 'bus', price: 16000, lvl: 9 }, { id: 'dump', price: 18000, lvl: 10 },
    { id: 'mixer', price: 20000, lvl: 11 }, { id: 'racer', gems: 100 }, { id: 'firetruck', price: 26000, lvl: 14 }, { id: 'armored', price: 32000, lvl: 16 }, { id: 'apc', gems: 200 },
    { id: 'semi', gems: 250 },
    // rare: never for sale
    { id: 'icecream', rare: 'Hidden somewhere in Beach Town', rar: 'epic' }, { id: 'hearse', rare: 'Hidden somewhere in Old Town', rar: 'epic' },
    { id: 'plow', rare: 'Hidden somewhere in the Snowy City', rar: 'epic' }, { id: 'hover', rare: 'Hidden somewhere in Neon City', rar: 'legendary' },
    { id: 'golden', rare: 'Reach level 50 (or find it in Downtown)', rar: 'mythic' },
  ];
  const VBY = Object.fromEntries(VEHX.map(v => [v.id, v]));
  const vehRar = v => v.rar || (v.gems ? 'mythic' : v.price >= 25000 ? 'legendary' : v.price >= 11000 ? 'epic' : v.price >= 5000 ? 'rare' : 'common');
  // paint for your cars: the plain colours are cheap, the special finishes open with levels
  const PAINTS = [
    { c: '#e8e8ee', n: 'White', p: 300 }, { c: '#14161c', n: 'Black', p: 300 }, { c: '#e0263a', n: 'Red', p: 300 }, { c: '#2c64c9', n: 'Blue', p: 300 }, { c: '#2f9e6f', n: 'Green', p: 300 },
    { c: '#ffd23f', n: 'Yellow', p: 300 }, { c: '#ff8a3d', n: 'Orange', p: 300 }, { c: '#8a5cd1', n: 'Purple', p: 300 }, { c: '#ff6fa8', n: 'Pink', p: 500 }, { c: '#6cc4ff', n: 'Sky', p: 500 },
    { c: '#3a3f4c', n: 'Gunmetal', p: 800, lvl: 5 }, { c: '#7ad957', n: 'Toxic', p: 1200, lvl: 8 }, { c: '#4dfcff', n: 'Neon Cyan', p: 2000, lvl: 12 }, { c: '#ff4dd2', n: 'Neon Pink', p: 2000, lvl: 12 },
    { c: '#c8ccd4', n: 'Chrome', p: 5000, lvl: 20 }, { c: '#e8b923', n: 'Gold', p: 12000, lvl: 30 }, { c: '#7a0f16', n: 'Crimson', p: 4000, lvl: 16 },
    // added later: kept at the end, since a paint button is found by its place in this list
    { c: '#556b2f', n: 'Army Olive', p: 600, lvl: 3 }, { c: '#a0522d', n: 'Rust', p: 900, lvl: 4 }, { c: '#1d2f5e', n: 'Midnight', p: 1200, lvl: 6 }, { c: '#f4efe6', n: 'Pearl', p: 1500, lvl: 7 },
    // seasonal paints and designs: rewards from the seasonal challenges (73-season.js), free once earned
    { c: '#f6b8cc', n: 'Cherry Blossom', p: 0, sea: 'paint:blossom' }, { c: '#9ee0c0', n: 'Spring Mint', p: 0, sea: 'paint:mint' },
    { c: '#1fb8b0', n: 'Tropical (design)', p: 0, sea: 'paint:tropic', dz: ['#ffd23f', '#ff4d8a', '#2f9e4f'] }, { c: '#ff5a7a', n: 'Hibiscus (design)', p: 0, sea: 'paint:hibiscus', dz: ['#ffffff', '#ffd23f', '#2f9e4f'] },
  ];
  const CMODS = [
    { id: 'spoiler', name: 'Spoiler', p: 2500, text: 'A big rear wing' }, { id: 'bullbar', name: 'Bull Bar', p: 3000, text: 'Push the dead aside: +10% armor', armor: .1 },
    { id: 'rack', name: 'Roof Rack', p: 1500, text: 'Spare tyre and crates on top' }, { id: 'lightbar', name: 'Light Bar', p: 2500, text: 'Roof floodlights' },
    { id: 'flames', name: 'Flame Decals', p: 3500, text: 'Hot-rod flames down the sides' }, { id: 'exhaust', name: 'Twin Exhaust', p: 2000, text: 'Chrome pipes: +5% top speed', speed: .05 },
    { id: 'glow', name: 'Underglow', p: 6000, lvl: 10, text: 'Neon light under the car' }, { id: 'armor', name: 'Armor Plates', p: 9000, lvl: 14, text: '+25% armor', armor: .25 },
  ];
  const GLOWS = ['#4dfcff', '#ff4dd2', '#7ad957', '#ffd23f', '#ff3b3b'];

  /* ---------- character cosmetics ---------- */
  // parts: [shape, x, y, z, sx, sy, sz, colour, rx, ry, rz]. Shapes: b box, c cylinder, k cone, s sphere, t ring.
  // A hat's parts sit on the head (its centre; x is the way the face looks, y up). A body piece's parts sit on the
  // body (feet at 0). Drawn in the 3D world and on the wardrobe's paper-doll alike, from the same numbers.
  // ---- gear models, built from parts. Part: [shape, x, y, z, sx, sy, sz, colour, rx, ry, rz] in the body frame
  // (faces +x, back is -x, feet at y 0, torso 9.5 deep x 14 wide centred at y 22) or, with head: true, the head frame
  // a rod (cylinder or box) from point a to point b
  function seg(sh, a, b, w, col, d) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
    return [sh, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, w, L, d || w, col, Math.atan2(dz, dy), 0, Math.atan2(-dx, Math.hypot(dy, dz))];
  }
  // parts laid out flat (y up, z across), then turned by ang about the x axis and moved to (cy, cz)
  function tilt(cy, cz, ang, list) {
    const c = Math.cos(ang), s = Math.sin(ang);
    return list.map(q => { const r = q.slice(); r[2] = cy + q[2] * c - q[3] * s; r[3] = cz + q[2] * s + q[3] * c; r[8] = (q[8] || 0) + ang; r[9] = q[9] || 0; r[10] = q[10] || 0; return r; });
  }
  const HP = Math.PI / 2;
  // acoustic guitar slung across the back, neck up over the right shoulder, strap across the chest
  const GEAR_GUITAR = tilt(19, -1, .62, [
    ['s', -6.7, -4.2, 0, 3.2, 13.6, 14.2, '#4a230c'], ['s', -6.7, 4.4, 0, 3.2, 10.8, 11.2, '#4a230c'],          // sides
    ['s', -7.3, -4.2, 0, 3.2, 12.8, 13.4, '#d98b3a'], ['s', -7.3, 4.4, 0, 3.2, 10, 10.4, '#d98b3a'],            // top
    ['t', -8.85, 2.2, 0, 5.4, 5.4, 3, '#f2ddb0', 0, HP], ['c', -8.75, 2.2, 0, 4.2, .3, 4.2, '#1a0d05', 0, 0, HP],  // sound hole
    ['b', -8.8, -6.4, 0, .7, 1.3, 5.6, '#2a1408'], ['b', -8.95, -6.1, 0, .3, .3, 4.4, '#f2ddb0'],                 // bridge
    ['b', -8.5, -1.6, 2.8, .3, 5, 3.2, '#7a3a14', 0, 0, 0],                                                         // pick guard
    ['b', -7.9, 15.4, 0, 1.6, 17, 2.4, '#7a4420'], ['b', -8.75, 15.8, 0, .4, 16.2, 2.2, '#1e0f06'],              // neck, fretboard
    ['b', -8.98, 12, 0, .15, .25, 2.2, '#c8c8c8'], ['b', -8.98, 16, 0, .15, .25, 2.2, '#c8c8c8'], ['b', -8.98, 20, 0, .15, .25, 2.2, '#c8c8c8'],
    ['b', -9.1, 8.4, .55, .12, 29.6, .12, '#eeeeee'], ['b', -9.1, 8.4, -.55, .12, 29.6, .12, '#eeeeee'],         // strings
    ['b', -7.9, 26.2, 0, 1.4, 5.2, 3.4, '#2a1408'],                                                                // headstock
    ['s', -7.9, 25, 2.3, 1, 1.1, 1.4, '#e0e0e0'], ['s', -7.9, 27.2, 2.3, 1, 1.1, 1.4, '#e0e0e0'], ['s', -7.9, 25, -2.3, 1, 1.1, 1.4, '#e0e0e0'], ['s', -7.9, 27.2, -2.3, 1, 1.1, 1.4, '#e0e0e0'],
  ]).concat([
    ['b', 5.05, 22.4, 0, .7, 24, 2.6, '#22242c', -.62], ['b', 5.4, 22.4, 0, .3, 24, .7, '#e0263a', -.62],          // strap across the chest
    ['b', 0, 29.2, -4.6, 10.4, .7, 2.6, '#22242c'],                                                                 // over the shoulder
  ]);
  // feathered wings: each feather a flattened sphere fanned out from the shoulder blade
  function wing(sd) {
    const out = [], root = [-7.4, 26.5, sd * 4];
    [[1.05, 15, '#ffffff'], [.62, 19, '#eef3ff'], [.2, 18, '#ffffff'], [-.2, 15, '#e4ecff'], [-.58, 11, '#ffffff']].forEach(([ph, L, c], i) => {
      const dy = Math.sin(ph), dz = sd * Math.cos(ph);
      out.push(['s', root[0] - i * .25, root[1] + dy * L * .48, root[2] + dz * L * .48, 1.3, 4.4, L, c, sd > 0 ? -ph : ph]); });
    out.push(['s', -7.6, 30.5, sd * 10, 1.8, 4, 16, '#ffffff', sd > 0 ? -.75 : .75]);                              // the bony top edge
    return out;
  }
  // the zombie arm: a dead green arm reaching up out of your back, torn sleeve, a bone showing, clawed hand
  const ZA = { sh: [-5.6, 25, 3.6], el: [-10.5, 32.5, 6.4], wr: [-9.2, 40.5, 8.2] };
  const GEAR_ARM = [
    seg('c', [-4.6, 24.6, 3.2], [-7.4, 28, 4.6], 5.4, '#4a5a3a'), ['s', -7.2, 27.6, 4.6, 5, 2.4, 5, '#3a4a2c'],   // torn sleeve
    seg('c', ZA.sh, ZA.el, 3.4, '#86b25e'), ['s', ...ZA.el, 3.8, 3.8, 3.8, '#7ea657'],
    seg('c', ZA.el, ZA.wr, 3, '#8fbf6a'), ['s', ...ZA.wr, 3.2, 3, 3.6, '#8fbf6a'],
    seg('c', [-10.6, 32.6, 6.4], [-12.8, 34.4, 7.4], .9, '#efe6cc'), ['s', -12.9, 34.5, 7.4, 1.3, 1.3, 1.3, '#efe6cc'], // bone out of the elbow
    ['s', -9.4, 35.8, 7.6, 1.2, 3.6, 2.6, '#6a1c1c'], ['s', -7.4, 29.6, 5.2, .9, 2.6, 2, '#6a1c1c'],                // wounds
    ['b', -8.8, 43, 8.4, 2, 4.2, 4.4, '#8fbf6a', .2, 0, .15],                                                       // palm
  ].concat([-1.6, -.55, .55, 1.6].flatMap((z, i) => { const b = [-8.6, 44.8, 8.4 + z], m = [-8.9 + i * .1, 48 - Math.abs(z) * .5, 8.6 + z * 1.25], t = [-6.9, 50 - Math.abs(z) * .7, 8.7 + z * 1.4];
    return [seg('c', b, m, 1, '#8fbf6a'), seg('c', m, t, .85, '#7ea657'), seg('k', t, [t[0] + 1.3, t[1] - .6, t[2]], .7, '#3a2a1c')]; }),
    [seg('c', [-8.4, 42.2, 6.2], [-7.6, 45, 5.2], 1.1, '#8fbf6a')]);
  // a gold chain: links strung around the neck, hanging lower on the chest
  const GEAR_CHAIN = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2, x = Math.cos(a) * 5.6, z = Math.sin(a) * 7.4, y = 27.4 - Math.max(0, Math.cos(a)) * 3.6 + Math.max(0, -Math.cos(a)) * 1.6;
    return ['s', x, y, z, 1.25, 1.25, 1.25, i % 2 ? '#c8961a' : '#f0c43a']; });
  const COSM = [
    // skins
    { id: 'skin:default', slot: 'skin', name: 'Survivor', rar: 'common', price: 0, d: { skin: '#e8b48a', hair: '#2b1d14' } },
    { id: 'skin:tan', slot: 'skin', name: 'Sun-Kissed', rar: 'common', price: 500, d: { skin: '#c68a5a', hair: '#1c120c' } },
    { id: 'skin:deep', slot: 'skin', name: 'Midnight', rar: 'common', price: 500, d: { skin: '#7a4e32', hair: '#0e0a08' } },
    { id: 'skin:ginger', slot: 'skin', name: 'Ginger', rar: 'common', price: 800, d: { skin: '#f0c8a8', hair: '#c8502a' } },
    { id: 'skin:blond', slot: 'skin', name: 'Bleach Blond', rar: 'rare', price: 2000, d: { skin: '#f2c6a0', hair: '#f2d878' } },
    { id: 'skin:punk', slot: 'skin', name: 'Punk', rar: 'rare', price: 3500, lvl: 6, d: { skin: '#e8b48a', hair: '#ff3b9a' } },
    { id: 'skin:alien', slot: 'skin', name: 'Visitor', rar: 'epic', price: 15000, lvl: 15, d: { skin: '#8fe36a', hair: '#2a5a1a', eye: '#14161c' } },
    { id: 'skin:robot', slot: 'skin', name: 'Robo-Survivor', rar: 'epic', price: 22000, lvl: 20, d: { skin: '#a8b0bc', hair: '#5a6270', eye: '#4dfcff' } },
    { id: 'skin:skeleton', slot: 'skin', name: 'Bone Dry', rar: 'legendary', how: 'ach:egg_404', d: { skin: '#f0ead8', hair: '#f0ead8', eye: '#14161c' } },
    { id: 'skin:shadow', slot: 'skin', name: 'Shadow', rar: 'legendary', how: 'lvl:60', d: { skin: '#24262e', hair: '#14161c', eye: '#ff3b3b' } },
    { id: 'skin:ghost', slot: 'skin', name: 'Ghost', rar: 'legendary', how: 'ach:collect_all', d: { skin: '#e8f4ff', hair: '#c8e0ff', eye: '#4da3ff' } },
    { id: 'skin:gold', slot: 'skin', name: 'Golden God', rar: 'mythic', how: 'lvl:100', d: { skin: '#f0c040', hair: '#c8961e', eye: '#ffffff' } },
    // outfits (shirt, trousers, and a bandana on some)
    { id: 'outfit:default', slot: 'outfit', name: 'Red Tee', rar: 'common', price: 0, d: { shirt: '#e0453a', pants: '#2e3a59' } },
    { id: 'outfit:denim', slot: 'outfit', name: 'Denim', rar: 'common', price: 600, d: { shirt: '#4a6a9a', pants: '#2a3a5a' } },
    { id: 'outfit:hunter', slot: 'outfit', name: 'Hunter', rar: 'common', price: 900, d: { shirt: '#5a6a3a', pants: '#4a3a2a' } },
    { id: 'outfit:hoodie', slot: 'outfit', name: 'Black Hoodie', rar: 'common', price: 1200, d: { shirt: '#24262e', pants: '#3a3f4c' } },
    { id: 'outfit:lifeguard', slot: 'outfit', name: 'Lifeguard', rar: 'rare', price: 3000, lvl: 6, d: { shirt: '#ff3b3b', pants: '#ffd23f' } },
    { id: 'outfit:medic', slot: 'outfit', name: 'Paramedic', rar: 'rare', price: 3500, d: { shirt: '#f0f0f4', pants: '#2c64c9' } },
    { id: 'outfit:biker', slot: 'outfit', name: 'Biker', rar: 'rare', price: 4500, lvl: 8, d: { shirt: '#2a2018', pants: '#14161c', band: '#e0263a' } },
    { id: 'outfit:mechanic', slot: 'outfit', name: 'Mechanic', rar: 'common', price: 1500, d: { shirt: '#3a5a8a', pants: '#26364f' } },
    { id: 'outfit:camo', slot: 'outfit', name: 'Camo', rar: 'rare', price: 2500, lvl: 4, d: { shirt: '#5a6a3a', pants: '#4a4232', band: '#3a4a2a' } },
    { id: 'outfit:jail', slot: 'outfit', name: 'Jailbird', rar: 'rare', price: 3200, lvl: 7, d: { shirt: '#ff8a00', pants: '#e07800' } },
    { id: 'outfit:hazmat', slot: 'outfit', name: 'Hazmat', rar: 'epic', how: 'lvl:25', d: { shirt: '#ffd23f', pants: '#e0b020' } },
    { id: 'outfit:swat', slot: 'outfit', name: 'Riot Gear', rar: 'epic', price: 14000, lvl: 14, d: { shirt: '#22262e', pants: '#1a1d23' } },
    { id: 'outfit:tux', slot: 'outfit', name: 'Tuxedo', rar: 'epic', price: 18000, lvl: 16, d: { shirt: '#14161c', pants: '#14161c', band: '#f0f0f4' } },
    { id: 'outfit:neon', slot: 'outfit', name: 'Neon Runner', rar: 'legendary', price: 40000, lvl: 24, d: { shirt: '#ff4dd2', pants: '#4dfcff' } },
    { id: 'outfit:ninja', slot: 'outfit', name: 'Shinobi', rar: 'legendary', how: 'ach:pacifist', d: { shirt: '#1a1a22', pants: '#1a1a22', band: '#1a1a22' } },
    { id: 'outfit:royal', slot: 'outfit', name: 'Royal Robes', rar: 'mythic', how: 'ach:story_done', d: { shirt: '#8a2be2', pants: '#e8b923' } },
    // hats
    { id: 'hat:none', slot: 'hat', name: 'No Hat', rar: 'common', price: 0, d: { p: [] } },
    { id: 'hat:cap', slot: 'hat', name: 'Ball Cap', rar: 'common', price: 700, d: { p: [['s', 0, 2.2, 0, 17.6, 12.2, 17.6, '#2c64c9'], ['b', 7.6, 3.4, 0, 6.5, 1.3, 10, '#2c64c9', 0, 0, -.15], ['s', 0, 8.2, 0, 1.8, 1.2, 1.8, '#1f4ea8'], ['b', 6.4, 4.2, 0, 1.2, 3.4, 4.2, '#ffffff', 0, 0, .35], ['b', 6.6, 4.3, 0, 1.25, 2, 2.4, '#e0263a', 0, 0, .35], ['b', 10.8, 2.9, 0, .5, .9, 9.6, '#1f4ea8', 0, 0, -.15]] } },
    { id: 'hat:beanie', slot: 'hat', name: 'Beanie', rar: 'rare', how: 'lvl:5', d: { p: [['s', 0, 2.4, 0, 17, 13, 17, '#e0453a'], ['c', 0, 2.2, 0, 17.6, 3.2, 17.6, '#c03028'], ['s', 0, 10.4, 0, 4.4, 4.4, 4.4, '#ffffff'], ['c', 0, 2.2, 0, 17.8, .5, 17.8, '#ffffff'], ['s', 1.6, 11.4, 1, 1.6, 1.6, 1.6, '#f0f0f0'], ['s', -1.4, 11, -1.2, 1.8, 1.8, 1.8, '#f0f0f0']] } },
    { id: 'hat:cowboy', slot: 'hat', name: 'Stetson', rar: 'rare', price: 2800, d: { p: [['c', 0, 4.6, 0, 30, 1.3, 28, '#8a5a30'], ['c', 0, 9, 0, 13, 9, 13, '#8a5a30'], ['c', 0, 6.4, 0, 13.6, 2, 13.6, '#3a2010'], ['b', 0, 13.4, 0, 6, 1.4, 1.6, '#6e4422'], ['b', 6.8, 6.4, 0, .4, 1.8, 2.4, '#d8c080'], ['c', 0, 4, 0, 30.4, .5, 28.4, '#6e4422']] } },
    { id: 'hat:bucket', slot: 'hat', name: 'Bucket Hat', rar: 'common', price: 1100, d: { p: [['c', 0, 4.2, 0, 23, 1.4, 23, '#c8b48a'], ['c', 0, 7.6, 0, 16.6, 6.6, 16.6, '#c8b48a'], ['c', 0, 5.6, 0, 17, 1.8, 17, '#6b5a3a'], ['c', 0, 10.9, 0, 15, .6, 15, '#b8a47a'], ['s', 8.3, 5.6, 2, .5, .9, .9, '#d8d8d8'], ['s', 8.3, 5.6, -2, .5, .9, .9, '#d8d8d8']] } },
    { id: 'hat:hardhat', slot: 'hat', name: 'Hard Hat', rar: 'common', price: 1500, d: { p: [['s', 0, 2.6, 0, 17.4, 12, 17.4, '#ffd23f'], ['c', 0, 2.4, 0, 21, 1, 21, '#ffd23f'], ['b', 0, 8.4, 0, 14, 2, 2.6, '#f0c020'], ['b', 7.6, 3.8, 0, 3.4, 1.2, 9, '#ffd23f', 0, 0, -.15], ['b', 7.6, 5.4, 0, .3, 2.4, 3, '#e0263a']] } },
    { id: 'hat:party', slot: 'hat', name: 'Party Cone', rar: 'rare', price: 3200, d: { p: [['k', 0, 12.4, 0, 9, 13, 9, '#ff4dd2'], ['s', 0, 19.4, 0, 3.4, 3.4, 3.4, '#ffd23f'], ['c', 0, 9.6, 0, 8.6, 1.4, 8.6, '#4dfcff'], ['c', 0, 13.4, 0, 6, 1.2, 6, '#ffd23f'], ['c', 0, 16.8, 0, 3.4, 1, 3.4, '#4dfcff'], ['c', 0, 6.4, 0, 9.6, 1.3, 9.6, '#ffd23f']] } },
    { id: 'hat:chef', slot: 'hat', name: 'Chef', rar: 'rare', price: 3500, d: { p: [['c', 0, 8, 0, 13, 7, 13, '#ffffff'], ['s', 0, 13.5, 0, 17, 9, 17, '#ffffff'], ['c', 0, 5, 0, 13.6, 1.2, 13.6, '#e8e8ee'], ['s', 4, 14.6, 3, 8, 6.6, 8, '#ffffff'], ['s', -3.6, 14.8, -3.4, 8, 6.6, 8, '#ffffff'], ['s', -3, 15, 3.6, 7, 6, 7, '#f4f4f8']] } },
    { id: 'hat:tophat', slot: 'hat', name: 'Top Hat', rar: 'epic', price: 9000, lvl: 10, d: { p: [['c', 0, 5.6, 0, 20, 1.3, 20, '#14161c'], ['c', 0, 13, 0, 12.6, 15, 12.6, '#14161c'], ['c', 0, 7.6, 0, 13, 2.6, 13, '#e0263a'], ['c', 0, 20.5, 0, 12.8, .6, 12.8, '#2a2c36'], ['b', 6.4, 8, 2.6, .6, 1.6, 2.6, '#ffffff', 0, -.2]] } },
    { id: 'hat:helmet', slot: 'hat', name: 'Moto Helmet', rar: 'epic', price: 11000, lvl: 12, d: { p: [['s', 0, 1, 0, 18.6, 18.6, 18.6, '#e0263a'], ['b', 6.8, .6, 0, 3, 6.4, 12, '#14161c'], ['b', 7.9, .6, 0, .3, 6.6, 12.4, '#3a4050'], ['b', 8.1, 2.6, 2.4, .2, 1.6, 3.6, '#8fa8d8'], ['c', 0, -4.6, 0, 18, 1.4, 18, '#14161c']] } },
    { id: 'hat:viking', slot: 'hat', name: 'Viking', rar: 'epic', how: 'lvl:30', d: { p: [['s', 0, 2.4, 0, 17.4, 12.5, 17.4, '#8a8f99'], ['k', 0, 7.5, 9, 4, 10, 4, '#f0ead8', .9], ['k', 0, 7.5, -9, 4, 10, 4, '#f0ead8', -.9], ['c', 0, 2.6, 0, 17.8, 2, 17.8, '#6a5030'], ['s', 8.7, 2.6, 0, 1.2, 1.2, 1.2, '#c8ccd4'], ['s', 6.2, 2.6, 6.2, 1.2, 1.2, 1.2, '#c8ccd4'], ['s', 6.2, 2.6, -6.2, 1.2, 1.2, 1.2, '#c8ccd4'], ['b', 0, 7.6, 0, 1.6, 1.6, 15, '#6a7078', HP]] } },
    { id: 'hat:horns', slot: 'hat', name: 'Devil Horns', rar: 'epic', price: 13000, lvl: 15, d: { p: [['k', 1, 8.6, 3.8, 3, 7, 3, '#e0263a', .35], ['k', 1, 8.6, -3.8, 3, 7, 3, '#e0263a', -.35], ['k', 1.4, 13.2, 4.8, 1.6, 3, 1.6, '#a0101a', .7], ['k', 1.4, 13.2, -4.8, 1.6, 3, 1.6, '#a0101a', -.7]] } },
    { id: 'hat:headphones', slot: 'hat', name: 'Headphones', rar: 'rare', price: 4200, d: { p: [['t', 0, 1.5, 0, 18.5, 18.5, 18.5, '#14161c', 0, Math.PI / 2], ['c', 0, 0, 8.6, 6.4, 3, 6.4, '#ff4dd2', Math.PI / 2], ['c', 0, 0, -8.6, 6.4, 3, 6.4, '#ff4dd2', Math.PI / 2], ['b', 0, 9.2, 0, 4, 1.4, 9, '#ff4dd2'], ['c', 0, 0, 9.8, 4.4, .6, 4.4, '#14161c', HP], ['c', 0, 0, -9.8, 4.4, .6, 4.4, '#14161c', HP], ['c', 0, 0, 7.2, 6.8, 1.6, 6.8, '#2a2c36', HP], ['c', 0, 0, -7.2, 6.8, 1.6, 6.8, '#2a2c36', HP]] } },
    { id: 'hat:crown', slot: 'hat', name: 'Crown', rar: 'legendary', price: 60000, lvl: 30, d: { p: [['c', 0, 7.2, 0, 13.6, 5, 13.6, '#e8b923'], ['k', 0, 11.4, 5.2, 3, 4.5, 3, '#e8b923'], ['k', 0, 11.4, -5.2, 3, 4.5, 3, '#e8b923'], ['k', 5.2, 11.4, 0, 3, 4.5, 3, '#e8b923'], ['k', -5.2, 11.4, 0, 3, 4.5, 3, '#e8b923'], ['s', 6.7, 7.2, 0, 2.4, 2.4, 2.4, '#e0263a'], ['c', 0, 5, 0, 14.2, 1.2, 14.2, '#c8961a'], ['s', 0, 14.4, 5.2, 1.4, 1.4, 1.4, '#ffe680'], ['s', 0, 14.4, -5.2, 1.4, 1.4, 1.4, '#ffe680'], ['s', 5.2, 14.4, 0, 1.4, 1.4, 1.4, '#ffe680'], ['s', -5.2, 14.4, 0, 1.4, 1.4, 1.4, '#ffe680'], ['s', 0, 7.2, 6.7, 2, 2, 2, '#2c64c9'], ['s', 0, 7.2, -6.7, 2, 2, 2, '#2fb85a'], ['s', -6.7, 7.2, 0, 2, 2, 2, '#e0263a'], ['c', 0, 5.6, 0, 13, 3, 13, '#7a1a8a']] } },
    { id: 'hat:halo', slot: 'hat', name: 'Halo', rar: 'legendary', how: 'lvl:75', d: { p: [['t', 0, 15, 0, 13, 13, 13, '#fff3a0', Math.PI / 2], ['t', 0, 15, 0, 13.6, 13.6, 6, '#ffffff', HP]], glow: '#fff3a0' } },
    { id: 'hat:cone', slot: 'hat', name: 'Traffic Cone', rar: 'epic', how: 'ach:course_10', d: { p: [['k', 0, 12, 0, 12, 14, 12, '#ff8a00'], ['c', 0, 10, 0, 9.5, 2.4, 9.5, '#ffffff'], ['c', 0, 15.6, 0, 6.2, 1.8, 6.2, '#ffffff'], ['b', 0, 5.1, 0, 15, 1.4, 15, '#ff8a00'], ['b', 0, 4.3, 0, 15.4, .4, 15.4, '#3a3f4c']] } },
    { id: 'hat:pumpkin', slot: 'hat', name: 'Pumpkin Head', rar: 'epic', how: 'season:halloween', d: { p: [['s', 0, .8, 0, 19.6, 17, 19.6, '#ff8a00'], ['c', 0, 9.6, 0, 2, 4, 2, '#3e7d4a'], ['b', 8.8, 2, 0, 1, 3, 7, '#14161c'], ['b', 9.4, 3.4, 3.4, 1.4, 2.6, 3, '#14161c', -.3], ['b', 9.4, 3.4, -3.4, 1.4, 2.6, 3, '#14161c', .3], ['b', 9, -2.4, 0, 1.4, 2, 9, '#14161c'], ['b', 9.3, -1.2, 2.2, 1.2, 1.2, 1.4, '#14161c'], ['b', 9.3, -1.2, -2.2, 1.2, 1.2, 1.4, '#14161c'], ['s', 0, .8, 0, 12, 16.4, 20.4, '#f07a00'], ['k', 1.6, 11.6, 1, 2, 3, .6, '#3e7d4a', 0, 0, -1]] } },
    { id: 'hat:santa', slot: 'hat', name: 'Santa Hat', rar: 'epic', how: 'season:christmas', d: { p: [['k', -1, 10, 0, 15, 13, 15, '#e0263a', 0, 0, .35], ['c', 0, 4, 0, 17.6, 3.4, 17.6, '#ffffff'], ['s', -6, 15.5, 0, 4.2, 4.2, 4.2, '#ffffff'], ['c', 0, 4, 0, 18.2, 1.2, 18.2, '#f0f0f0']] } },
    // seasonal rewards (seasonal challenges, 73-season.js): earned once, kept for good
    { id: 'outfit:parka', slot: 'outfit', name: 'Winter Parka', rar: 'rare', how: 'sea:winter', d: { shirt: '#c8323a', pants: '#2a3550' } },
    { id: 'outfit:elf', slot: 'outfit', name: 'Elf Suit', rar: 'epic', how: 'sea:christmas', d: { shirt: '#2f9e4f', pants: '#e0263a', band: '#ffd23f' } },
    { id: 'outfit:aloha', slot: 'outfit', name: 'Aloha Shirt', rar: 'rare', how: 'sea:summer', d: { shirt: '#ff7a3c', pants: '#e8d8a8' } },
    { id: 'outfit:scarecrow', slot: 'outfit', name: 'Scarecrow', rar: 'rare', how: 'sea:fall', d: { shirt: '#c8783a', pants: '#4a5a8a', band: '#d8b050' } },
    { id: 'outfit:bones', slot: 'outfit', name: 'Skeleton Costume', rar: 'epic', how: 'sea:fall', d: { shirt: '#24242c', pants: '#e8e2d0', band: '#e8e2d0' } },
    { id: 'outfit:vampire', slot: 'outfit', name: 'Vampire', rar: 'legendary', how: 'sea:halloween', d: { shirt: '#14161c', pants: '#14161c', band: '#a0101a' } },
    { id: 'hat:earmuffs', slot: 'hat', name: 'Earmuffs', rar: 'rare', how: 'sea:winter', d: { p: [['t', 0, 1.5, 0, 18.5, 18.5, 18.5, '#d8dce4', 0, Math.PI / 2], ['s', 0, 0, 8.8, 6.6, 6.6, 4, '#ff6fa8'], ['s', 0, 0, -8.8, 6.6, 6.6, 4, '#ff6fa8'], ['s', 0, 0, 11.6, 4, 4, 1.4, '#ffffff'], ['s', 0, 0, -11.6, 4, 4, 1.4, '#ffffff']] } },
    { id: 'hat:flowers', slot: 'hat', name: 'Flower Crown', rar: 'epic', how: 'sea:spring', d: { p: [['t', 0, 7, 0, 15, 15, 15, '#4f8a3a', Math.PI / 2], ['s', 7, 7.6, 0, 3.8, 3.8, 3.8, '#ff6fa8'], ['s', -7, 7.6, 0, 3.8, 3.8, 3.8, '#ffd23f'], ['s', 0, 7.6, 7, 3.8, 3.8, 3.8, '#ffffff'], ['s', 0, 7.6, -7, 3.8, 3.8, 3.8, '#b07aff'], ['s', 5, 7.6, 5, 3.4, 3.4, 3.4, '#ff8a3d'], ['s', -5, 7.6, -5, 3.4, 3.4, 3.4, '#ff6fa8']] } },
    { id: 'hat:sunhat', slot: 'hat', name: 'Straw Sun Hat', rar: 'rare', how: 'sea:summer', d: { p: [['c', 0, 4.6, 0, 30, 1.2, 30, '#e8c878'], ['c', 0, 8.4, 0, 13, 7, 13, '#e8c878'], ['c', 0, 6.2, 0, 13.6, 2, 13.6, '#e0263a'], ['s', 6, 6.6, 5, 3, 3, 3, '#ff6fa8'], ['s', 7.2, 6.6, 2.6, 2.4, 2.4, 2.4, '#ffffff'], ['c', 0, 4.2, 0, 30.4, .4, 30.4, '#c8a858']] } },
    { id: 'hat:witch', slot: 'hat', name: 'Witch Hat', rar: 'epic', how: 'sea:fall', d: { p: [['c', 0, 4.6, 0, 30, 1.2, 30, '#1c1626'], ['k', -1, 14, 0, 13, 18, 13, '#1c1626', 0, 0, .25], ['c', 0, 6.4, 0, 14, 2.4, 14, '#ff8a00'], ['b', 6.8, 6.4, 0, .6, 2, 2.6, '#ffd23f'], ['b', 6.9, 6.4, 0, .6, 1.2, 1.6, '#1c1626']] } },
    { id: 'trail:snow', slot: 'trail', name: 'Snowfall', rar: 'epic', how: 'sea:winter', d: { cols: ['#ffffff', '#dff2ff', '#bfe6ff'] } },
    // accessories
    { id: 'acc:none', slot: 'acc', name: 'Nothing', rar: 'common', price: 0, d: { p: [] } },
    { id: 'acc:shades', slot: 'acc', name: 'Shades', rar: 'common', price: 900, d: { head: true, p: [['b', 7.3, 3.1, 0, 1.1, .8, 11.6, '#0c0d10'], ['b', 7.45, 1.6, 2.9, 1, 3, 4.6, '#14161c'], ['b', 7.45, 1.6, -2.9, 1, 3, 4.6, '#14161c'], ['b', 7.98, 2.3, 3.6, .2, .7, 1.6, '#6a7fa8'], ['b', 7.98, 2.3, -2.2, .2, .7, 1.6, '#6a7fa8'], ['b', 7.7, 2.5, 0, .7, .6, 1.4, '#0c0d10'], ['b', 3.6, 2.6, 6.9, 7.4, .6, .5, '#0c0d10'], ['b', 3.6, 2.6, -6.9, 7.4, .6, .5, '#0c0d10']] } },
    { id: 'acc:bandana', slot: 'acc', name: 'Face Bandana', rar: 'common', price: 1200, d: { head: true, p: [['s', 2.6, -2.4, 0, 12.2, 6.4, 16.4, '#2c64c9'], ['k', 7.2, -6.6, 0, 1.6, 5, 8.6, '#2c64c9', Math.PI], ['s', 7.6, -2.2, 2.4, .6, 1, 1, '#ffffff'], ['s', 7.7, -3.6, -1.8, .6, 1, 1, '#ffffff'], ['s', 7.4, -5.2, 1, .6, .8, .8, '#ffffff'], ['c', 0, -.2, 0, 16, .9, 16.2, '#1f4ea8'], ['s', -7.7, -.6, 0, 2.4, 2.4, 2.4, '#1f4ea8'], ['b', -8.6, -3.6, 1, .8, 5, 1.8, '#2c64c9', .3], ['b', -8.6, -3.6, -1, .8, 5, 1.8, '#2c64c9', -.3]] } },
    { id: 'acc:gasmask', slot: 'acc', name: 'Gas Mask', rar: 'epic', price: 8000, lvl: 8, d: { head: true, p: [['t', 0, 1.6, 0, 15.6, 15.6, 5, '#22252c', HP], ['s', 5.6, -.4, 0, 5.4, 11.6, 13, '#3a3f4c'], ['c', 7.6, 1.8, 2.9, 4.2, 1.4, 4.2, '#262a32', 0, 0, HP], ['c', 7.6, 1.8, -2.9, 4.2, 1.4, 4.2, '#262a32', 0, 0, HP], ['c', 8.3, 1.8, 2.9, 3.2, .4, 3.2, '#8fd0ff', 0, 0, HP], ['c', 8.3, 1.8, -2.9, 3.2, .4, 3.2, '#8fd0ff', 0, 0, HP], ['b', 8.5, 2.5, 3.4, .1, .5, 1, '#e8f6ff'], ['b', 8.5, 2.5, -2.4, .1, .5, 1, '#e8f6ff'], ['c', 9.2, -3.6, 0, 4.4, 3.4, 4.4, '#5a6270', 0, 0, HP], ['c', 11, -3.6, 0, 4.8, .8, 4.8, '#3a3f4c', 0, 0, HP], ['c', 11.45, -3.6, 0, 3.4, .2, 3.4, '#1a1c22', 0, 0, HP], ['c', 6.8, -4.4, 5, 2.8, 2.2, 2.8, '#5a6270', 0, 0, HP - .7]] } },
    { id: 'acc:backpack', slot: 'acc', name: 'Backpack', rar: 'rare', how: 'lvl:10', d: { p: [['b', -7.9, 22.4, 0, 5.4, 11.6, 10.4, '#3e7d4a'], ['s', -7.9, 28, 0, 5.6, 4, 10.6, '#2f6a3a'], ['b', -10.8, 20.2, 0, 1.8, 5.4, 7.4, '#356e40'], ['b', -11.75, 22.9, 0, .2, .3, 6.4, '#c8c8c8'], ['b', -8, 22.6, 5.3, 4, 8, .6, '#2f6a3a'], ['c', -8.4, 31, 0, 3.4, 11.4, 3.4, '#c8783a', HP], ['b', -8.4, 31, 3.2, 3.6, 3.6, .7, '#3a2a1c'], ['b', -8.4, 31, -3.2, 3.6, 3.6, .7, '#3a2a1c'], ['b', 5, 23, 4.4, .7, 11, 1.8, '#2f6a3a'], ['b', 5, 23, -4.4, .7, 11, 1.8, '#2f6a3a'], ['b', 0, 29.3, 4.4, 10.2, .7, 1.8, '#2f6a3a'], ['b', 0, 29.3, -4.4, 10.2, .7, 1.8, '#2f6a3a'], ['b', 5.4, 22, 4.4, .4, 1.4, 2, '#c8c8c8'], ['b', 5.4, 22, -4.4, .4, 1.4, 2, '#c8c8c8']] } },
    { id: 'acc:scarf', slot: 'acc', name: 'Scarf', rar: 'rare', price: 2500, d: { p: [['c', 0, 29.4, 0, 11.6, 3.4, 15.6, '#ffd23f'], ['c', 0, 29.4, 0, 11.8, .8, 15.8, '#e0453a'], ['c', 0, 30.8, 0, 10.8, .8, 14.6, '#e0453a'], ['s', 5.4, 28, 2.4, 3, 3, 3.6, '#ffd23f'], ['b', 5.6, 22.8, 3, 1.4, 10, 3.4, '#ffd23f', .12], ['b', 5.7, 23.6, 1.2, 1.4, 8, 3.2, '#ffd23f', -.08], ['b', 5.75, 21, 3.3, 1.5, .9, 3.5, '#e0453a', .12], ['b', 5.85, 22.6, 1.3, 1.5, .9, 3.3, '#e0453a', -.08], ['b', 5.7, 17.4, 3.7, 1.2, 1.2, 3.2, '#f2c020', .12], ['b', 5.8, 19.2, 1.5, 1.2, 1.2, 3, '#f2c020', -.08]] } },
    { id: 'acc:chain', slot: 'acc', name: 'Gold Chain', rar: 'rare', price: 5000, d: { p: [...GEAR_CHAIN, ['c', 5.4, 22.4, 0, 4.6, .8, 4.6, '#ffd84a', 0, 0, HP], ['c', 5.85, 22.4, 0, 3.2, .3, 3.2, '#e8b923', 0, 0, HP], ['s', 6, 22.4, 0, .8, 1.6, 1.6, '#3ad0ff'], ['s', 5.5, 24.6, 0, 1, 1, 1, '#e8b923']] } },
    { id: 'acc:guitar', slot: 'acc', name: 'Guitar', rar: 'epic', price: 9000, lvl: 9, d: { p: GEAR_GUITAR } },
    { id: 'acc:cape', slot: 'acc', name: 'Hero Cape', rar: 'epic', price: 16000, lvl: 16, d: { p: [['b', -5.8, 18.6, 0, 1, 22, 15.4, '#e0263a', 0, 0, -.1], ['b', -7, 8.6, 0, 1, 6, 17.6, '#e0263a', 0, 0, -.18], ['b', -5.2, 18.6, 0, .4, 21, 14.6, '#7a1020', 0, 0, -.1], ['b', -7.5, 5.6, 0, 1.2, 1.2, 17.8, '#ffd23f', 0, 0, -.18], ['b', -3.4, 29.4, 0, 4, 3, 15.8, '#b01e2e'], ['s', 4.9, 28, 4.6, 2.4, 2.4, 2.4, '#e8b923'], ['s', 4.9, 28, -4.6, 2.4, 2.4, 2.4, '#e8b923'], ['b', 5.2, 28, 0, .5, .6, 9, '#e8b923'], ['c', -6.8, 21, 0, 7, .5, 7, '#ffd23f', 0, 0, HP], ['k', -7.1, 21.6, 0, .4, 4.8, 3, '#e0263a', 0, 0, HP]] } },
    { id: 'acc:jetpack', slot: 'acc', name: 'Jetpack', rar: 'legendary', price: 45000, lvl: 22, d: { p: [['b', -6.8, 23.4, 0, 3, 13, 7, '#5a6270'], ['c', -9.6, 24, 3.5, 5.2, 11, 5.2, '#c9ced8'], ['c', -9.6, 24, -3.5, 5.2, 11, 5.2, '#c9ced8'], ['s', -9.6, 29.5, 3.5, 5.2, 4.4, 5.2, '#e14b2b'], ['s', -9.6, 29.5, -3.5, 5.2, 4.4, 5.2, '#e14b2b'], ['c', -9.6, 22, 3.5, 5.4, 1.2, 5.4, '#ffd23f'], ['c', -9.6, 22, -3.5, 5.4, 1.2, 5.4, '#ffd23f'], ['k', -9.6, 17.2, 3.5, 4.4, 3.4, 4.4, '#3a3f4c'], ['k', -9.6, 17.2, -3.5, 4.4, 3.4, 4.4, '#3a3f4c'], ['k', -9.6, 13.4, 3.5, 3.6, 5.4, 3.6, '#ff8a00', Math.PI], ['k', -9.6, 13.4, -3.5, 3.6, 5.4, 3.6, '#ff8a00', Math.PI], ['k', -9.6, 14.2, 3.5, 2, 3.4, 2, '#ffe36a', Math.PI], ['k', -9.6, 14.2, -3.5, 2, 3.4, 2, '#ffe36a', Math.PI], ['s', -7.4, 27.6, 0, 2, 2, 2, '#4dfcff'], ['b', 5, 22, 4.2, .7, 11, 1.6, '#22252c'], ['b', 5, 22, -4.2, .7, 11, 1.6, '#22252c'], ['b', 5.4, 19, 0, .8, 1.8, 10, '#22252c'], ['b', 5.8, 19, 0, .3, 1.2, 2.4, '#c9ced8']] } },
    { id: 'acc:wings', slot: 'acc', name: 'Angel Wings', rar: 'legendary', how: 'ach:secret_all', d: { p: wing(1).concat(wing(-1)) } },
    { id: 'acc:tail', slot: 'acc', name: 'Zombie Arm', rar: 'mythic', how: 'ach:slayer_50k', d: { p: GEAR_ARM } },
    // trails (behind you as you walk) and kill effects
    { id: 'trail:none', slot: 'trail', name: 'No Trail', rar: 'common', price: 0, d: {} },
    { id: 'trail:dust', slot: 'trail', name: 'Dust', rar: 'common', price: 1000, d: { cols: ['#c8b898', '#a89878'] } },
    { id: 'trail:spark', slot: 'trail', name: 'Sparks', rar: 'rare', how: 'lvl:15', d: { cols: ['#ffe36a', '#fff8c0', '#ffb020'] } },
    { id: 'trail:hearts', slot: 'trail', name: 'Hearts', rar: 'rare', price: 6000, d: { cols: ['#ff6fa8', '#ff3b6b'] } },
    { id: 'trail:bubbles', slot: 'trail', name: 'Bubbles', rar: 'rare', price: 6000, d: { cols: ['#bfe6ff', '#8fd0ff'] } },
    { id: 'trail:fire', slot: 'trail', name: 'Fire Walk', rar: 'epic', price: 20000, lvl: 18, d: { cols: ['#ffe36a', '#ff9a2a', '#e0451c'] } },
    { id: 'trail:toxic', slot: 'trail', name: 'Toxic', rar: 'epic', how: 'ach:boom_500', d: { cols: ['#7cff3a', '#b6ff6a'] } },
    { id: 'trail:rainbow', slot: 'trail', name: 'Rainbow', rar: 'legendary', price: 70000, lvl: 35, d: { cols: ['#ff3b3b', '#ff8a3d', '#ffd23f', '#7ad957', '#4da3ff', '#9b5cff'] } },
    { id: 'kill:none', slot: 'kill', name: 'Plain', rar: 'common', price: 0, d: {} },
    { id: 'kill:coins', slot: 'kill', name: 'Coin Shower', rar: 'rare', price: 5000, d: { cols: ['#ffd23f', '#e8b923'], k: 'coins' } },
    { id: 'kill:confetti', slot: 'kill', name: 'Confetti', rar: 'rare', price: 7000, d: { cols: ['#ff3b3b', '#ffd23f', '#4da3ff', '#7ad957', '#ff4dd2'], k: 'confetti' } },
    { id: 'kill:ghost', slot: 'kill', name: 'Spirit Leaves', rar: 'epic', how: 'lvl:40', d: { cols: ['#e8f4ff'], k: 'ghost' } },
    { id: 'kill:stars', slot: 'kill', name: 'Starburst', rar: 'epic', price: 25000, lvl: 20, d: { cols: ['#fff3a0', '#ffffff'], k: 'stars' } },
    { id: 'kill:bolt', slot: 'kill', name: 'Smite', rar: 'legendary', price: 80000, lvl: 40, d: { cols: ['#8fe3ff', '#ffffff'], k: 'bolt' } },
  ];
  const COSBY = Object.fromEntries(COSM.map(c => [c.id, c]));
  const SLOTS = [['skin', 'Skin'], ['outfit', 'Outfit'], ['hat', 'Hat'], ['acc', 'Gear'], ['trail', 'Trail'], ['kill', 'Kill FX']];

  /* ---------- challenges ---------- */
  // ev: what counts. max: the best single run counts (else everything adds up). n: [easy, medium, hard, weekly]
  const CHT = [
    { id: 'kill', ev: 'kill', n: [60, 150, 300, 1500], t: 'Kill {n} zombies' },
    { id: 'head', ev: 'head', n: [15, 40, 80, 400], t: 'Get {n} headshots' },
    { id: 'road', ev: 'roadkill', n: [15, 40, 80, 300], t: 'Run over {n} zombies' },
    { id: 'drive', ev: 'drive', n: [2, 5, 10, 40], t: 'Drive {n} km', km: true },
    { id: 'walk', ev: 'walk', n: [1, 2, 4, 15], t: 'Walk {n} km', km: true },
    { id: 'cash', ev: 'cash', n: [1500, 4000, 9000, 50000], t: 'Earn ${n} in runs' },
    { id: 'race', ev: 'race', n: [1, 2, 3, 8], t: 'Finish {n} races' },
    { id: 'coll', ev: 'collect', n: [1, 2, 3, 6], t: 'Find {n} hidden collectibles' },
    { id: 'boss', ev: 'boss', n: [1, 2, 4, 10], t: 'Defeat {n} bosses' },
    { id: 'wave', ev: 'wave', n: [3, 5, 8, 12], t: 'Reach wave {n} in Endless Waves', max: true },
    { id: 'wreck', ev: 'wreck', n: [3, 6, 12, 40], t: 'Wreck {n} cars' },
    { id: 'stars', ev: 'stars', n: [2, 3, 4, 5], t: 'Reach {n} stars in Zombie Town', max: true },
    { id: 'combo', ev: 'combo', n: [4, 6, 8, 10], t: 'Get a x{n} combo', max: true },
    { id: 'blitz', ev: 'blitz', n: [3000, 6000, 12000, 20000], t: 'Score {n} in Blitz', max: true },
    { id: 'burn', ev: 'burn', n: [10, 25, 50, 250], t: 'Set {n} zombies on fire' },
    { id: 'boom', ev: 'boomkill', n: [15, 40, 80, 400], t: 'Blow up {n} zombies' },
    { id: 'cops', ev: 'cop', n: [10, 25, 50, 200], t: 'Put down {n} dead cops' },
    { id: 'buygun', ev: 'buygun', n: [1, 2, 3, 8], t: 'Buy {n} new gun{s}' },
    { id: 'buyup', ev: 'buyup', n: [1, 3, 5, 15], t: 'Buy {n} upgrade{s} in the shop' },
    { id: 'item', ev: 'item', n: [2, 5, 10, 40], t: 'Use {n} items in runs' },
    { id: 'runs', ev: 'run', n: [2, 4, 7, 25], t: 'Play {n} runs' },
    { id: 'copcar', ev: 'copcar', n: [1, 3, 6, 25], t: 'Wreck {n} cop car{s}' },
    { id: 'zwaves', ev: 'zrun', n: [1, 2, 3, 10], t: 'Play {n} Endless Waves run{s}' },
    { id: 'away', ev: 'awayrun', n: [1, 2, 3, 6], t: 'Play {n} runs outside Old Town' },
  ];
  const CH_REW = [{ cash: 600, xp: 60, d: 'EASY', c: '#7ad957' }, { cash: 1500, xp: 150, d: 'MEDIUM', c: '#ffd23f' }, { cash: 3500, xp: 320, d: 'HARD', c: '#ff5a4a' }, { cash: 9000, xp: 900, d: 'WEEKLY', c: '#b45cff' }];

  /* ---------- festivals: one each week, in turn; each brings its own look, a bonus and three challenges, and comes back later ---------- */
  const FESTS = [
    { id: 'bloodmoon', name: 'Blood Moon', ic: 'moon', col: '#ff3b3b', text: 'Every night is red. Zombie kills give +50% XP.', xpK: 1.5, night: true, sky: 0x5a2024,
      ch: [{ ev: 'kill', n: 666, t: 'Kill 666 zombies under the Blood Moon' }, { ev: 'combo', n: 9, t: 'Get a x9 combo', max: true }, { ev: 'boss', n: 5, t: 'Defeat 5 bosses' }] },
    { id: 'carnival', name: 'Carnival of the Dead', ic: 'tent', col: '#ffd23f', text: 'Confetti on every kill and +25% cash.', cashK: 1.25, confetti: true,
      ch: [{ ev: 'cash', n: 25000, t: 'Earn $25,000' }, { ev: 'buyup', n: 5, t: 'Buy 5 upgrades' }, { ev: 'collect', n: 4, t: 'Find 4 collectibles' }] },
    { id: 'speedweek', name: 'Speed Week', ic: 'flag', col: '#4dfcff', text: 'Racing event: race rewards are doubled.', raceK: 2,
      ch: [{ ev: 'race', n: 6, t: 'Finish 6 races' }, { ev: 'gold', n: 3, t: 'Win 3 gold medals' }, { ev: 'drive', n: 30, t: 'Drive 30 km', km: true }] },
    { id: 'scavenger', name: 'Scavenger Hunt', ic: 'compass', col: '#7ad957', text: 'Supply drops everywhere: loot pays double.', lootK: 2,
      ch: [{ ev: 'collect', n: 6, t: 'Find 6 collectibles' }, { ev: 'item', n: 15, t: 'Use 15 items' }, { ev: 'walk', n: 6, t: 'Walk 6 km', km: true }] },
    { id: 'neon', name: 'Neon Nights', ic: 'bulb', col: '#ff4dd2', text: 'The city glows: the nights never quite end, and +25% XP from everything.', xpK: 1.25, night: true, neon: true,
      ch: [{ ev: 'kill', n: 400, t: 'Kill 400 zombies at night' }, { ev: 'wreck', n: 20, t: 'Wreck 20 cars' }, { ev: 'copcar', n: 10, t: 'Wreck 10 cop cars' }] },
  ];
  const FEST_REW = { cash: 7500, xp: 700 };

  /* ---------- achievements ---------- */
  // v: progress (read from your stats), n: target. secret: hidden until unlocked. title: a title it gives.
  const kmOf = px => px / 16000;   // 16 px is a metre on the map
  const ACH = [
    // the fight
    { id: 'first_blood', cat: 'fight', name: 'First Strike', t: 'Kill your first zombie', v: s => s.st.kills, n: 1, cash: 200 },
    { id: 'slayer_100', cat: 'fight', name: 'Pest Control', t: 'Kill 100 zombies', v: s => s.st.kills, n: 100, cash: 500 },
    { id: 'slayer_1k', cat: 'fight', name: 'Zombie Hunter', t: 'Kill 1,000 zombies', v: s => s.st.kills, n: 1000, cash: 2500 },
    { id: 'slayer_10k', cat: 'fight', name: 'Exterminator', t: 'Kill 10,000 zombies', v: s => s.st.kills, n: 10000, cash: 10000 },
    { id: 'slayer_50k', cat: 'fight', name: 'Apocalypse Now', t: 'Kill 50,000 zombies', v: s => s.st.kills, n: 50000, cash: 40000 },
    { id: 'heads_100', cat: 'fight', name: 'Sharpshooter', t: 'Get 100 headshots', v: s => s.st.heads, n: 100, cash: 1000 },
    { id: 'heads_1k', cat: 'fight', name: 'Head Hunter', t: 'Get 1,000 headshots', v: s => s.st.heads, n: 1000, cash: 6000 },
    { id: 'road_100', cat: 'fight', name: 'Speed Bumps', t: 'Run over 100 zombies', v: s => s.st.roadkill, n: 100, cash: 1000 },
    { id: 'road_1k', cat: 'fight', name: 'Road Rage', t: 'Run over 1,000 zombies', v: s => s.st.roadkill, n: 1000, cash: 6000 },
    { id: 'boss_1', cat: 'fight', name: 'Giant Slayer', t: 'Defeat a boss', v: s => s.st.bosses, n: 1, cash: 800 },
    { id: 'boss_25', cat: 'fight', name: 'Boss Breaker', t: 'Defeat 25 bosses', v: s => s.st.bosses, n: 25, cash: 8000 },
    { id: 'wave_10', cat: 'fight', name: 'Holding the Line', t: 'Reach wave 10 in Endless Waves', v: s => s.zbest, n: 10, cash: 4000 },
    { id: 'wave_25', cat: 'fight', name: 'Unbreakable', t: 'Reach wave 25 in Endless Waves', v: s => s.zbest, n: 25, cash: 15000 },
    { id: 'combo_10', cat: 'fight', name: 'City Wrecker', t: 'Get a x10 combo', v: s => s.st.combo, n: 10, cash: 2000 },
    { id: 'stars_5', cat: 'fight', name: 'Most Wanted', t: 'Reach 5 stars in Zombie Town', v: s => s.stats.maxStars, n: 5, cash: 3000 },
    { id: 'cops_250', cat: 'fight', name: 'Badge Collector', t: 'Put down 250 dead cops', v: s => s.stats.cops, n: 250, cash: 4000 },
    { id: 'burn_200', cat: 'fight', name: 'Firestarter', t: 'Set 200 zombies on fire', v: s => s.st.burn, n: 200, cash: 3000 },
    { id: 'boom_500', cat: 'fight', name: 'Demolition', t: 'Blow up 500 zombies', v: s => s.st.boomkill, n: 500, cash: 5000 },
    // missions
    { id: 'mission_1', cat: 'missions', name: 'Odd Jobs', t: 'Complete a daily mission', v: s => s.st.dailies, n: 1, cash: 500 },
    { id: 'mission_10', cat: 'missions', name: 'Reliable', t: 'Complete 25 daily missions', v: s => s.st.dailies, n: 25, cash: 2500 },
    { id: 'mission_50', cat: 'missions', name: 'Fixer', t: 'Complete 150 daily missions', v: s => s.st.dailies, n: 150, cash: 10000 },
    { id: 'side_5', cat: 'missions', name: 'Good Neighbour', t: 'Complete 5 weekly missions', v: s => s.st.weeklies, n: 5, cash: 3000 },
    { id: 'side_all', cat: 'missions', name: 'Everyone\'s Hero', t: 'Complete 25 weekly missions', v: s => s.st.weeklies, n: 25, cash: 15000, title: 'Good Samaritan' },
    { id: 'race_1', cat: 'missions', name: 'Green Light', t: 'Finish a race', v: s => s.st.races, n: 1, cash: 500 },
    { id: 'race_gold_10', cat: 'missions', name: 'Speed Demon', t: 'Win 10 gold medals', v: s => s.st.golds, n: 10, cash: 8000, title: 'Speed Demon' },
    { id: 'course_10', cat: 'missions', name: 'Cone Zone', t: 'Finish 10 obstacle courses', v: s => s.st.courses, n: 10, cash: 4000 },
    { id: 'story_done', cat: 'missions', name: 'The Last Broadcast', t: 'Complete 500 daily missions', v: s => s.st.dailies, n: 500, cash: 25000, title: 'Hero of Dead End' },
    // exploring
    { id: 'walk_5', cat: 'explore', name: 'Stretch Your Legs', t: 'Walk 5 km', v: s => kmOf(s.st.walk), n: 5, cash: 1500, km: true },
    { id: 'drive_50', cat: 'explore', name: 'Road Tripper', t: 'Drive 50 km', v: s => kmOf(s.st.drive), n: 50, cash: 3000, km: true },
    { id: 'drive_500', cat: 'explore', name: 'Highway Star', t: 'Drive 500 km', v: s => kmOf(s.st.drive), n: 500, cash: 20000, km: true },
    { id: 'district_2', cat: 'explore', name: 'Across the Bay', t: 'Play in 2 districts', v: s => Object.keys(s.dist.seen).length, n: 2, cash: 1500 },
    { id: 'district_all', cat: 'explore', name: 'Globetrotter', t: 'Play in all 7 districts', v: s => Object.keys(s.dist.seen).length, n: 7, cash: 20000, title: 'Explorer' },
    { id: 'play_1h', cat: 'explore', name: 'Regular', t: 'Play for an hour in total', v: s => s.st.playT / 3600, n: 1, cash: 2000 },
    { id: 'play_10h', cat: 'explore', name: 'Lifer', t: 'Play for 10 hours in total', v: s => s.st.playT / 3600, n: 10, cash: 12000 },
    // vehicles
    { id: 'cars_100', cat: 'cars', name: 'Car Thief', t: 'Get into 100 cars', v: s => s.st.carsIn, n: 100, cash: 2500 },
    { id: 'garage_5', cat: 'cars', name: 'Collector', t: 'Own 5 vehicles', v: s => s.cars.length, n: 5, cash: 3000 },
    { id: 'garage_12', cat: 'cars', name: 'Car Nut', t: 'Own 12 vehicles', v: s => s.cars.length, n: 12, cash: 10000 },
    { id: 'garage_all', cat: 'cars', name: 'Full Garage', t: 'Own every vehicle', v: s => s.cars.length, n: () => VEHX.length, cash: 50000, title: 'Car Collector' },
    { id: 'rare_1', cat: 'cars', name: 'Barn Find', t: 'Find a rare hidden vehicle', v: s => VEHX.filter(v => v.rare && s.cars.includes(v.id)).length, n: 1, cash: 3000 },
    { id: 'rare_all', cat: 'cars', name: 'Treasure Hunter', t: 'Own every rare vehicle', v: s => VEHX.filter(v => v.rare && s.cars.includes(v.id)).length, n: () => VEHX.filter(v => v.rare).length, cash: 25000 },
    { id: 'wreck_100', cat: 'cars', name: 'Scrapyard', t: 'Wreck 100 cars', v: s => s.stats.cars, n: 100, cash: 4000 },
    { id: 'mods_5', cat: 'cars', name: 'Grease Monkey', t: 'Fit 5 car mods', v: s => modCount(s), n: 5, cash: 3000, title: 'Grease Monkey' },
    { id: 'paint_10', cat: 'cars', name: 'Fresh Coat', t: 'Paint your cars 10 times', v: s => s.st.paints, n: 10, cash: 2000 },
    // collecting
    { id: 'collect_10', cat: 'collect', name: 'Treasure Seeker', t: 'Find 10 hidden collectibles', v: s => colCount(s), n: 10, cash: 3000 },
    { id: 'collect_35', cat: 'collect', name: 'Hoarder', t: 'Find 35 hidden collectibles', v: s => colCount(s), n: 35, cash: 10000 },
    { id: 'collect_all', cat: 'collect', name: 'Completionist', t: 'Find all 70 hidden collectibles', v: s => colCount(s), n: 70, cash: 40000, title: 'Completionist' },
    { id: 'secret_5', cat: 'collect', name: 'Off the Map', t: 'Find 5 secret places', v: s => secCount(s), n: 5, cash: 5000 },
    { id: 'secret_all', cat: 'collect', name: 'Secret Keeper', t: 'Find every secret place', v: s => secCount(s), n: () => DISTS.length * 2, cash: 25000, title: 'Secret Keeper' },
    { id: 'guns_10', cat: 'collect', name: 'Armory', t: 'Own 10 guns', v: s => s.owned.length, n: 10, cash: 5000 },
    { id: 'guns_all', cat: 'collect', name: 'Arsenal', t: 'Own every gun in the shop', v: s => s.owned.filter(id => WBY[id] && !WBY[id].wheel && !WBY[id].quest).length, n: () => WEAPONS.filter(w => !w.wheel && !w.quest).length, cash: 50000, title: 'Arms Dealer' },
    { id: 'cosm_10', cat: 'collect', name: 'Fashionista', t: 'Own 10 cosmetics', v: s => s.cos.own.length, n: 10, cash: 3000, title: 'Fashionista' },
    { id: 'cosm_leg', cat: 'collect', name: 'Legendary Look', t: 'Own a Legendary cosmetic', v: s => s.cos.own.filter(i => COSBY[i] && RAR[COSBY[i].rar].k >= 3).length, n: 1, cash: 5000 },
    // progress
    { id: 'lvl_5', cat: 'progress', name: 'Getting Started', t: 'Reach level 5', v: s => s.lvl, n: 5, cash: 1000 },
    { id: 'lvl_10', cat: 'progress', name: 'Seasoned', t: 'Reach level 10', v: s => s.lvl, n: 10, cash: 3000 },
    { id: 'lvl_25', cat: 'progress', name: 'Veteran', t: 'Reach level 25', v: s => s.lvl, n: 25, cash: 10000 },
    { id: 'lvl_50', cat: 'progress', name: 'Elite', t: 'Reach level 50', v: s => s.lvl, n: 50, cash: 30000 },
    { id: 'lvl_100', cat: 'progress', name: 'Legend of Dead End', t: 'Reach level 100', v: s => s.lvl, n: 100, cash: 100000 },
    { id: 'rich_100k', cat: 'progress', name: 'Pocket Money', t: 'Earn $100K in total', v: s => s.st.earned, n: 100000, cash: 5000 },
    { id: 'rich_1m', cat: 'progress', name: 'Millionaire', t: 'Earn $1M in total', v: s => s.st.earned, n: 1000000, cash: 50000, title: 'Millionaire' },
    { id: 'daily_10', cat: 'progress', name: 'Daily Grind', t: 'Complete 10 daily challenges', v: s => s.st.dailies, n: 10, cash: 4000 },
    { id: 'daily_100', cat: 'progress', name: 'Every Single Day', t: 'Complete 100 daily challenges', v: s => s.st.dailies, n: 100, cash: 25000 },
    { id: 'weekly_10', cat: 'progress', name: 'Weekly Warrior', t: 'Complete 10 weekly challenges', v: s => s.st.weeklies, n: 10, cash: 10000 },
    { id: 'festival_3', cat: 'progress', name: 'Party Animal', t: 'Complete 3 festival challenges', v: s => s.st.fests, n: 3, cash: 5000 },
    { id: 'blitz_20k', cat: 'progress', name: 'Blitzkrieg', t: 'Score 20,000 in Blitz', v: s => s.hi.blitz || 0, n: 20000, cash: 8000 },
    // secret ones (easter eggs)
    { id: 'egg_404', cat: 'secret', secret: true, name: 'Not Found', t: 'Have exactly 404 all-time kills at the end of a run', v: s => s.eggs.e404 ? 1 : 0, n: 1, cash: 4040 },
    { id: 'egg_title', cat: 'secret', secret: true, name: 'Hit and Run', t: 'Send the title car through the name 10 times', v: s => s.eggs.title ? 1 : 0, n: 1, cash: 1000 },
    { id: 'egg_fountain', cat: 'secret', secret: true, name: 'Round and Round', t: 'Drive 3 laps around a fountain', v: s => s.eggs.fountain ? 1 : 0, n: 1, cash: 2000 },
    { id: 'egg_death', cat: 'secret', secret: true, name: 'Death Wish', t: 'Land on DEATH on the wheel 3 times', v: s => s.st.deaths, n: 3, cash: 3000 },
    { id: 'egg_corners', cat: 'secret', secret: true, name: 'Edge of the World', t: 'Visit all four corners of a district in one run', v: s => s.eggs.corners ? 1 : 0, n: 1, cash: 4000 },
    { id: 'pacifist', cat: 'secret', secret: true, name: 'Pacifist', t: 'Explore for 5 minutes without firing a shot', v: s => s.eggs.pacifist ? 1 : 0, n: 1, cash: 5000 },
    { id: 'egg_moon', cat: 'secret', secret: true, name: 'Howl', t: 'Get a x13 combo under the Blood Moon', v: s => s.eggs.moon ? 1 : 0, n: 1, cash: 6000 },
    { id: 'egg_night', cat: 'secret', secret: true, name: 'Night Owl', t: 'Stay alive from dusk till dawn in one run', v: s => s.eggs.night ? 1 : 0, n: 1, cash: 3000 },
  ];
  const ACBY = Object.fromEntries(ACH.map(a => [a.id, a]));
  const ACH_CATS = [['fight', 'Fight'], ['missions', 'Missions'], ['explore', 'Explore'], ['cars', 'Cars'], ['collect', 'Collect'], ['progress', 'Progress'], ['secret', 'Secret']];

  /* ---------- missions ---------- */
  // A mission is a list of steps. Step kinds:
  //   go      reach a place (far: across town; near: a few blocks)          car: must be in a car
  //   ring    drive through checkpoints (cones: an obstacle course with cones to dodge)
  //   collect pick up n things scattered around      kill: kill n zombies (kind)     survive: stay alive
  //   car     get into a car                         wreck: wreck n cars
  // Missions run in free roam (Zombie Town). Their places are picked from the district you are in when they start.
  const STORY = [
    { id: 's1', name: 'Static', txt: 'A radio crackles: someone else is alive out there. Find a car and get moving.', steps: [{ k: 'car' }, { k: 'go', at: 'near', t: 'Drive to the radio signal' }], cash: 800, xp: 150 },
    { id: 's2', name: 'Supply Run', txt: 'The voice on the radio needs medicine. Raid the pharmacy before the dead swarm it.', steps: [{ k: 'go', at: 'near', t: 'Get to the pharmacy' }, { k: 'collect', n: 4, time: 90, t: 'Grab the medicine' }], cash: 1200, xp: 200 },
    { id: 's3', name: 'Clear the Way', txt: 'The dead are crowding the radio tower. Thin them out.', steps: [{ k: 'go', at: 'far', t: 'Go to the radio tower' }, { k: 'kill', n: 25, t: 'Kill 25 zombies' }], cash: 1600, xp: 260 },
    { id: 's4', name: 'Batteries', txt: 'The tower needs power. Batteries were dropped all over the block.', steps: [{ k: 'collect', n: 6, time: 120, t: 'Collect the batteries' }], cash: 1800, xp: 300 },
    { id: 's5', name: 'Hot Pursuit', txt: 'The noise brought dead cops. Lose them, then get back to the tower.', steps: [{ k: 'heat', n: 2, t: 'Make noise: reach 2 stars' }, { k: 'calm', t: 'Lose the dead cops' }, { k: 'go', at: 'near', t: 'Return to the tower' }], cash: 2400, xp: 360 },
    { id: 's6', name: 'The Getaway', txt: 'Another survivor is pinned down across town. Drive like you mean it.', steps: [{ k: 'car' }, { k: 'ring', n: 6, time: 80, t: 'Race to the survivor' }], cash: 2800, xp: 420 },
    { id: 's7', name: 'Precinct', txt: 'The police station has a working transmitter. The dead SWAT inside will not like visitors.', steps: [{ k: 'go', at: 'far', t: 'Reach the precinct' }, { k: 'kill', n: 15, kind: 'law', t: 'Put down 15 dead cops' }], cash: 3500, xp: 520, lvl: 4 },
    { id: 's8', name: 'Signal Boost', txt: 'Wire the transmitter: three relay points around town.', steps: [{ k: 'go', at: 'near', t: 'Relay one' }, { k: 'go', at: 'near', t: 'Relay two' }, { k: 'go', at: 'far', t: 'Relay three' }], cash: 3800, xp: 560, lvl: 5 },
    { id: 's9', name: 'The Horde', txt: 'The broadcast is live... and every zombie in town heard it. Hold out.', steps: [{ k: 'survive', time: 60, t: 'Survive the horde' }, { k: 'kill', n: 40, t: 'Kill 40 zombies' }], cash: 5000, xp: 700, lvl: 6 },
    { id: 's10', name: 'Convoy', txt: 'Survivors are answering. Reach their convoy and hold off the dead.', steps: [{ k: 'go', at: 'far', t: 'Reach the convoy' }, { k: 'survive', time: 45, t: 'Defend the convoy' }, { k: 'wreck', n: 3, t: 'Wreck 3 cars blocking the road' }], cash: 6000, xp: 820, lvl: 8 },
    { id: 's11', name: 'Big Bad', txt: 'Something huge is hunting the convoy. Draw it out and end it.', steps: [{ k: 'go', at: 'far', t: 'Find the beast' }, { k: 'boss', t: 'Kill the brute leader' }], cash: 8000, xp: 1000, lvl: 10 },
    { id: 's12', name: 'The Last Broadcast', txt: 'One last message to every town across the bay: we are still here.', steps: [{ k: 'ring', n: 8, time: 120, t: 'Drive the broadcast van through town' }, { k: 'survive', time: 45, t: 'Hold the tower' }], cash: 15000, xp: 1600, lvl: 12 },
  ];
  // survivors you meet in the streets: each has a little chain of favours
  const NPCS = [
    { id: 'mara', name: 'Mara', look: { skin: '#c68a5a', hair: '#1c120c', shirt: '#4da3ff', pants: '#2e3a59' }, line: 'My shop got overrun. Help me get my stock back?', dist: 'oldtown' },
    { id: 'gus', name: 'Old Gus', look: { skin: '#e8b48a', hair: '#d8d8d8', shirt: '#7b5b3a', pants: '#3a3020' }, line: 'Name\'s Gus. Used to drive a cab. Still the fastest in town, if you can keep up.', dist: 'downtown' },
    { id: 'kai', name: 'Kai', look: { skin: '#f0c8a8', hair: '#f2d878', shirt: '#ffd23f', pants: '#ff3b3b' }, line: 'Dude! The dead ate my surfboards. Well, they chewed them.', dist: 'beach' },
    { id: 'rosa', name: 'Rosa', look: { skin: '#7a4e32', hair: '#0e0a08', shirt: '#ff8a00', pants: '#3a3f4c' }, line: 'I keep the old plant running. Barely. Lend me a hand?', dist: 'industrial' },
    { id: 'dusty', name: 'Dusty', look: { skin: '#c68a5a', hair: '#8a5a30', shirt: '#e0b888', pants: '#5a4030' }, line: 'Out here the dunes eat cars. And the dead eat drivers.', dist: 'desert' },
    { id: 'nika', name: 'Nika', look: { skin: '#f0c8a8', hair: '#2b1d14', shirt: '#e0263a', pants: '#f0f0f4' }, line: 'Brr. The heaters are out and the dead are everywhere. Help?', dist: 'snow' },
    { id: 'vex', name: 'VEX-9', look: { skin: '#a8b0bc', hair: '#4dfcff', shirt: '#2a2e48', pants: '#ff4dd2' }, line: 'GREETINGS, HUMAN. MY SENSORS REQUIRE... ASSISTANCE.', dist: 'future' },
  ];
  const NBY = Object.fromEntries(NPCS.map(n => [n.id, n]));
  const SIDEQ = [
    { id: 'mara1', npc: 'mara', name: 'Stock Take', txt: 'Mara\'s crates are scattered across the block.', steps: [{ k: 'collect', n: 5, time: 120, t: 'Collect Mara\'s crates' }], cash: 1500, xp: 220 },
    { id: 'mara2', npc: 'mara', name: 'Break-In', txt: 'The dead broke into Mara\'s storeroom. Get there before they wreck the place.', steps: [{ k: 'go', at: 'near', t: 'Get to the storeroom' }, { k: 'kill', n: 15, t: 'Kill 15 zombies' }], cash: 2200, xp: 300, after: 'mara1' },
    { id: 'mara3', npc: 'mara', name: 'Closing Time', txt: 'The dead keep coming back to the shop. Make it quiet.', steps: [{ k: 'kill', n: 30, t: 'Kill 30 zombies' }], cash: 3000, xp: 400, after: 'mara2' },
    { id: 'gus1', npc: 'gus', name: 'Fare Game', txt: 'Gus bets you cannot beat his old taxi route.', steps: [{ k: 'car' }, { k: 'ring', n: 7, time: 75, t: 'Beat Gus\'s route' }], cash: 2500, xp: 320 },
    { id: 'gus2', npc: 'gus', name: 'Cone Weaver', txt: 'His old driving test. Cones and all.', steps: [{ k: 'car' }, { k: 'ring', n: 6, time: 70, cones: true, t: 'Weave through the cones' }], cash: 3200, xp: 420, after: 'gus1' },
    { id: 'kai1', npc: 'kai', name: 'Board Hunt', txt: 'Kai\'s boards washed up all over town.', steps: [{ k: 'collect', n: 6, time: 140, t: 'Find the surfboards' }], cash: 3000, xp: 380 },
    { id: 'kai2', npc: 'kai', name: 'Beach Patrol', txt: 'Clear the boardwalk so Kai can surf again.', steps: [{ k: 'go', at: 'far', t: 'Get to the boardwalk' }, { k: 'kill', n: 35, t: 'Clear out 35 zombies' }], cash: 4000, xp: 500, after: 'kai1' },
    { id: 'rosa1', npc: 'rosa', name: 'Fuel Line', txt: 'The plant needs fuel. Barrels are scattered all over the yard.', steps: [{ k: 'collect', n: 5, time: 110, t: 'Find the fuel barrels' }], cash: 3500, xp: 450 },
    { id: 'rosa2', npc: 'rosa', name: 'Scrap Drive', txt: 'Rosa needs scrap metal. Lots of it. Wreck some cars.', steps: [{ k: 'wreck', n: 5, t: 'Wreck 5 cars' }], cash: 4200, xp: 520, after: 'rosa1' },
    { id: 'dusty1', npc: 'dusty', name: 'Dune Run', txt: 'Dusty\'s rally course is still marked out in the sand.', steps: [{ k: 'car' }, { k: 'ring', n: 7, time: 80, cones: true, t: 'Run the rally course' }], cash: 4500, xp: 560 },
    { id: 'dusty2', npc: 'dusty', name: 'Water Run', txt: 'The well is dry. Guard the old water tower while the tank fills.', steps: [{ k: 'go', at: 'far', t: 'Get to the water tower' }, { k: 'survive', time: 40, t: 'Guard the pump' }], cash: 5000, xp: 620, after: 'dusty1' },
    { id: 'nika1', npc: 'nika', name: 'Heat Wave', txt: 'Find the spare heaters before everyone freezes.', steps: [{ k: 'collect', n: 6, time: 150, t: 'Find the heaters' }], cash: 5000, xp: 640 },
    { id: 'nika2', npc: 'nika', name: 'Ice Road', txt: 'The ice road is the only way out. Drive it.', steps: [{ k: 'car' }, { k: 'ring', n: 8, time: 100, t: 'Drive the ice road' }], cash: 6000, xp: 760, after: 'nika1' },
    { id: 'vex1', npc: 'vex', name: 'Data Retrieval', txt: 'VEX-9 has lost its memory cores. Please locate them.', steps: [{ k: 'collect', n: 7, time: 150, t: 'Collect memory cores' }], cash: 6500, xp: 820 },
    { id: 'vex2', npc: 'vex', name: 'Firewall', txt: 'HOSTILE PROCESSES DETECTED. TERMINATE THEM.', steps: [{ k: 'kill', n: 40, t: 'Terminate 40 zombies' }, { k: 'survive', time: 40, t: 'Hold the server' }], cash: 8000, xp: 1000, after: 'vex1' },
  ];
  // the repeatable jobs on the board: one of each kind per district, with new places every time you take them
  const JOBS = [
    { id: 'explore', name: 'Scout Run', ic: 'compass', kind: 'explore', txt: 'Check three spots for survivors.', steps: [{ k: 'go', at: 'near', t: 'Scout spot 1' }, { k: 'go', at: 'near', t: 'Scout spot 2' }, { k: 'go', at: 'far', t: 'Scout spot 3' }], cash: 900, xp: 160 },
    { id: 'race', name: 'Street Race', ic: 'flag', kind: 'race', txt: 'Checkpoints, a clock, and nothing to lose.', steps: [{ k: 'car' }, { k: 'ring', n: 6, time: 60, t: 'Hit every checkpoint' }], cash: 1300, xp: 200 },
    { id: 'course', name: 'Cone Course', ic: 'cone', kind: 'course', txt: 'An obstacle course: each cone you hit costs 2 seconds.', steps: [{ k: 'car' }, { k: 'ring', n: 6, time: 65, cones: true, t: 'Clear the course' }], cash: 1400, xp: 220 },
    { id: 'collect', name: 'Scavenge', ic: 'bag', kind: 'collect', txt: 'Supplies were dropped all over. Grab them.', steps: [{ k: 'collect', n: 5, time: 100, t: 'Grab the supplies' }], cash: 1000, xp: 170 },
    { id: 'clear', name: 'Clean Sweep', ic: 'skull', kind: 'combat', txt: 'Clear a block of the dead.', steps: [{ k: 'go', at: 'near', t: 'Get to the block' }, { k: 'kill', n: 20, t: 'Kill 20 zombies' }], cash: 1000, xp: 170 },
  ];
  const ALLMISS = () => STORY.concat(SIDEQ, JOBS, seaMissions());   // seaMissions: this season's job (73-season.js)

  /* ---------- game modes (beyond Zombie Town and Endless Waves) ---------- */
  const MODES = [
    { id: 'city', name: 'Zombie Town', sub: 'Free roam · Missions · Dead cops', lvl: 1 },
    { id: 'zombie', name: 'Endless Waves', sub: 'Arcade · Waves · Bosses', lvl: 1 },
    { id: 'blitz', name: 'Blitz', sub: '3 minutes · Score attack', lvl: 2, ic: 'clock', col: '#ff8a3d' },
    { id: 'race', name: 'Racing', sub: 'Tracks · Medals · Best times', lvl: 4, ic: 'flag', col: '#4dfcff' },
    { id: 'explore', name: 'Explore', sub: 'Quiet streets · Secrets', lvl: 5, ic: 'compass', col: '#7ad957' },
  ];
  const BLITZ_T = 180;

  /* ---------- easter-egg and secret helpers used by the achievement list ---------- */
  const colCount = s => Object.keys(s.col.items).length;
  const secCount = s => Object.keys(s.col.secrets).length;
  const modCount = s => Object.values(s.veh.mods).reduce((n, a) => n + a.length, 0);
  const sideDone = s => SIDEQ.filter(m => (s.ms.done[m.id] || 0) > 0).length;
