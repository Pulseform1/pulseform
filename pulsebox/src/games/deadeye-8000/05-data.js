/* ---------- worlds ----------
   sky: [zenith, horizon], fog, ground, a: accent light colour, props: the scenery set 20-gfx builds, unlock: first campaign level */
const WORLDS = [
  { id: 'city', name: 'Neo Harbor City', unlock: 1, sky: ['#2b6fd6', '#bfe3ff'], fog: '#a9c9e6', ground: '#59616e', a: '#7fd8ff', props: 'city', wx: ['clear', 'clear', 'rain', 'fog'] },
  { id: 'snow', name: 'Frostpeak Range', unlock: 1, sky: ['#5a8fd0', '#e8f2ff'], fog: '#dfe9f5', ground: '#eef4fb', a: '#bfe8ff', props: 'snow', wx: ['clear', 'snow', 'snow', 'fog'] },
  { id: 'desert', name: 'Dune Research Site', unlock: 1, sky: ['#3f86d8', '#ffe2b0'], fog: '#f0d6a6', ground: '#e0b77a', a: '#ffb347', props: 'desert', wx: ['clear', 'clear', 'dust', 'clear'] },
  { id: 'tropic', name: 'Coral Key Islands', unlock: 30, sky: ['#1f8fe0', '#c8f4ff'], fog: '#b8ecf5', ground: '#f3dfa6', a: '#5ef2d0', props: 'tropic', wx: ['clear', 'clear', 'rain', 'clear'] },
  { id: 'factory', name: 'Rustline Works', unlock: 70, sky: ['#5b5f6e', '#c9b9a0'], fog: '#a89c88', ground: '#5a524a', a: '#ff9a3c', props: 'factory', wx: ['clear', 'fog', 'rain', 'dust'] },
  { id: 'neon', name: 'Neon Circuit Arena', unlock: 130, sky: ['#0a0420', '#3a0f5c'], fog: '#2a0e45', ground: '#120a24', a: '#ff3df0', props: 'neon', wx: ['clear', 'rain', 'clear', 'fog'], night: true },
  { id: 'forest', name: 'Pinewatch Station', unlock: 220, sky: ['#3d7fc4', '#d6efd0'], fog: '#b9d6b4', ground: '#4f7a3f', a: '#a8ff70', props: 'forest', wx: ['clear', 'rain', 'fog', 'clear'] },
  { id: 'lab', name: 'Deep Vault Labs', unlock: 360, sky: ['#0b1622', '#1c3448'], fog: '#16283a', ground: '#2a3642', a: '#37f0ff', props: 'lab', wx: ['clear', 'steam', 'clear', 'steam'], indoor: true },
  { id: 'space', name: 'Orbital Station Kepler', unlock: 560, sky: ['#02030a', '#0d1430'], fog: '#0a1028', ground: '#3a4152', a: '#8ab4ff', props: 'space', wx: ['clear', 'clear', 'clear', 'clear'], night: true, space: true },
  { id: 'volcano', name: 'Cinder Caldera', unlock: 820, sky: ['#3a1410', '#ff8a4a'], fog: '#7a3424', ground: '#2a1c1a', a: '#ff5a1f', props: 'volcano', wx: ['ash', 'clear', 'ash', 'ash'] },
  { id: 'sky', name: 'Skyreach Isles', unlock: 1150, sky: ['#4b8ff0', '#ffd9f0'], fog: '#e8d8f4', ground: '#7ac86a', a: '#ffd23f', props: 'sky', wx: ['clear', 'clear', 'fog', 'clear'] },
  { id: 'ocean', name: 'Abyssal Dome', unlock: 1600, sky: ['#021a33', '#0a5a7a'], fog: '#06405a', ground: '#1a4a5a', a: '#3affd2', props: 'ocean', wx: ['bubbles', 'bubbles', 'clear', 'bubbles'], indoor: true },
];
const WBY = Object.fromEntries(WORLDS.map(w => [w.id, w]));
const TIMES = [{ id: 'day', name: 'Midday', l: 1 }, { id: 'sunset', name: 'Sunset', l: .8 }, { id: 'night', name: 'Night', l: .45 }, { id: 'dawn', name: 'Dawn', l: .75 }];
const WEATHER = { clear: 'Clear', rain: 'Rain', snow: 'Snow', fog: 'Fog', dust: 'Dust Storm', steam: 'Steam Vents', ash: 'Ash Fall', bubbles: 'Currents' };

/* ---------- difficulty tiers ---------- */
const TIERS = [
  { name: 'Beginner', to: 100, c: '#7ad957' }, { name: 'Intermediate', to: 500, c: '#4dc3ff' }, { name: 'Advanced', to: 1000, c: '#9b7bff' },
  { name: 'Expert', to: 2000, c: '#ff9a3c' }, { name: 'Master', to: 4000, c: '#ff5a7a' }, { name: 'Elite', to: 6000, c: '#ffd23f' },
  { name: 'Legendary', to: 7999, c: '#ff6ad5' }, { name: 'Ultimate Championship', to: 8000, c: '#ffffff' },
];
const tierOf = n => TIERS.find(t => n <= t.to) || { name: 'Beyond', to: Infinity, c: '#7ff' };

/* ---------- mission types ---------- */
const MISSIONS = {
  robots: { name: 'Zombie Sweep', icon: 'bot', brief: 'Take down every zombie. Some hide behind cover: look for a head or feet.', unlock: 1 },
  drones: { name: 'Drone Takedown', icon: 'drone', brief: 'Shoot down every flying drone.', unlock: 1 },
  balloons: { name: 'Runaway Drones', icon: 'balloon', brief: 'Stop the supply drones before they fly off.', unlock: 3 },
  holo: { name: 'Peekaboo', icon: 'holo', brief: 'Zombies pop up from behind cover, then duck. Hit them while they are up.', unlock: 6 },
  timed: { name: 'Beat the Clock', icon: 'clock', brief: 'Take down the zombies and drones before time runs out.', unlock: 9 },
  switches: { name: 'Sign Drones', icon: 'switch', brief: 'Shoot the number signs the drones carry, in order.', unlock: 13 },
  ammo: { name: 'Last Rounds', icon: 'ammo', brief: 'Clear every target with limited shots.', unlock: 17 },
  defend: { name: 'Generator Guard', icon: 'gen', brief: 'Stop the zombies before they reach the generators.', unlock: 21 },
  puzzle: { name: 'Trick Shot', icon: 'puzzle', brief: 'Use mirrors and falling weights to reach hidden zombies.', unlock: 33 },
  perfect: { name: 'Zero Miss', icon: 'perfect', brief: 'Every shot must hit. One miss and it is over.', unlock: 41 },
  tourney: { name: 'Target Tournament', icon: 'trophy', brief: 'Zombies pop out of the ground. Outscore the rival shooters over three rounds.', unlock: 55 },
  boss: { name: 'Boss Battle', icon: 'boss', brief: 'Break the glowing cores to bring the giant zombie or drone down.', unlock: 25 },
};
const MKEYS = Object.keys(MISSIONS);
// optional modifiers a level can carry (they make levels distinct and are what tiers add over time)
const MODS = {
  wind: { name: 'Crosswind', unlock: 60, d: 'Shots drift with the wind.' },
  drop: { name: 'Heavy Rounds', unlock: 150, d: 'Shots drop over distance.' },
  shield: { name: 'Shielded', unlock: 90, d: 'Some targets need two hits.' },
  decoy: { name: 'Survivors', unlock: 45, d: 'Do not hit the survivors (blue shirts, orange caps).' },
  far: { name: 'Long Range', unlock: 120, d: 'Targets are far away.' },
  small: { name: 'Micro Targets', unlock: 300, d: 'Targets are smaller.' },
  fast: { name: 'Overclocked', unlock: 200, d: 'Targets move faster.' },
  sway: { name: 'Moving Perch', unlock: 450, d: 'Your perch rocks gently.' },
  dark: { name: 'Blackout', unlock: 700, d: 'Lights flicker: only their eyes glow.' },
  armor: { name: 'Armor Plating', unlock: 1000, d: 'Armored zombies: only headshots work.' },
};
const MODKEYS = Object.keys(MODS);

/* ---------- blasters (60) ----------
   frame: the shape family 25-models builds; stats 1..10: pow (hits per shot vs shields/armor), vel (projectile speed), stab (less sway),
   zoom (scope magnification), rof (faster recharge). sp: special. Themes set the materials and the glow. */
const RARITY = [
  { id: 'common', name: 'Common', c: '#b8c2cc', mult: 1 }, { id: 'uncommon', name: 'Uncommon', c: '#5fd36a', mult: 1.12 },
  { id: 'rare', name: 'Rare', c: '#3fa7ff', mult: 1.25 }, { id: 'epic', name: 'Epic', c: '#b26bff', mult: 1.4 },
  { id: 'legendary', name: 'Legendary', c: '#ffb020', mult: 1.55 }, { id: 'mythic', name: 'Mythical', c: '#ff4fd8', mult: 1.75 },
];
const THEMES = {
  steel: { body: '#8a94a3', acc: '#3a414d', glow: '#7fd8ff', met: .8, rough: .35 },
  carbon: { body: '#2a2e36', acc: '#5a6270', glow: '#4dfcff', met: .5, rough: .45 },
  sand: { body: '#c8a878', acc: '#5a4a32', glow: '#ffd27a', met: .3, rough: .6 },
  forest: { body: '#4a6a3a', acc: '#2a3424', glow: '#9dff6a', met: .3, rough: .55 },
  arctic: { body: '#e8eef5', acc: '#8aa0b8', glow: '#9fe8ff', met: .4, rough: .4 },
  neon: { body: '#1a1030', acc: '#ff3df0', glow: '#ff3df0', met: .6, rough: .3, anim: 1 },
  cyber: { body: '#10202a', acc: '#37f0ff', glow: '#37f0ff', met: .7, rough: .25, anim: 1 },
  gold: { body: '#e8b923', acc: '#7a5a10', glow: '#fff1a0', met: 1, rough: .18 },
  rose: { body: '#e8a0b0', acc: '#7a3a4a', glow: '#ffd0e0', met: .9, rough: .2 },
  crystal: { body: '#a8e8ff', acc: '#4a8ab8', glow: '#d8fbff', met: .2, rough: .05, glass: 1 },
  amethyst: { body: '#b48aff', acc: '#4a2a8a', glow: '#e0c8ff', met: .2, rough: .08, glass: 1 },
  fire: { body: '#3a1a14', acc: '#ff5a1f', glow: '#ff8a2a', met: .5, rough: .4, el: 'fire', anim: 1 },
  ice: { body: '#cfefff', acc: '#3a8ac8', glow: '#bff4ff', met: .4, rough: .15, el: 'ice', anim: 1 },
  storm: { body: '#2a3050', acc: '#8ab4ff', glow: '#cfe0ff', met: .6, rough: .3, el: 'storm', anim: 1 },
  void: { body: '#0c0816', acc: '#7a3aff', glow: '#b07aff', met: .7, rough: .2, el: 'void', anim: 1 },
  solar: { body: '#fff3c8', acc: '#ffb020', glow: '#fff8d8', met: .9, rough: .15, el: 'sun', anim: 1 },
  prism: { body: '#ffffff', acc: '#ff4fd8', glow: '#ffffff', met: .5, rough: .05, glass: 1, rainbow: 1, anim: 1 },
};
const SPECIALS = {
  none: '', pierce: 'Pierce: passes through the first target', bounce: 'Ricochet: bounces off one surface', blast: 'Blast: small splash on impact',
  chain: 'Arc: zaps one nearby target', slow: 'Frost: slows what it hits', mark: 'Tracker: shots curve slightly toward targets', twin: 'Twin: fires two parallel rounds', rapid: 'Rapid: very fast recharge',
};
const BLASTERS = [];
(() => {
  // name, frame, theme, rarity index, special, [pow, vel, stab, zoom, rof]
  const L = [
    ['Scout Mk I', 'needle', 'steel', 0, 'none', [2, 5, 5, 4, 6]], ['Field Pointer', 'pulse', 'steel', 0, 'none', [3, 5, 5, 5, 5]], ['Sandpiper', 'needle', 'sand', 0, 'none', [2, 6, 4, 4, 6]],
    ['Woodline', 'longbow', 'forest', 0, 'none', [3, 4, 6, 6, 4]], ['Frostbit', 'pulse', 'arctic', 0, 'none', [3, 5, 6, 5, 4]], ['Rivet', 'rail', 'carbon', 0, 'none', [4, 4, 5, 5, 4]],
    ['Tinkerer', 'bolt', 'steel', 0, 'none', [2, 5, 6, 4, 6]], ['Dustdevil', 'pulse', 'sand', 0, 'none', [3, 6, 4, 5, 5]], ['Ranger', 'longbow', 'steel', 0, 'none', [3, 5, 6, 6, 4]],
    ['Patch', 'needle', 'carbon', 0, 'none', [2, 6, 5, 4, 6]], ['Cobalt', 'pulse', 'carbon', 0, 'none', [3, 5, 5, 5, 5]], ['Pathfinder', 'rail', 'forest', 0, 'none', [4, 5, 5, 5, 4]],
    ['Hawk-2', 'longbow', 'steel', 1, 'none', [3, 6, 6, 7, 4]], ['Glacier', 'rail', 'arctic', 1, 'pierce', [4, 5, 6, 6, 4]], ['Mirage', 'needle', 'sand', 1, 'rapid', [2, 6, 5, 5, 8]],
    ['Thicket', 'bolt', 'forest', 1, 'bounce', [3, 5, 6, 5, 5]], ['Ion Stub', 'pulse', 'cyber', 1, 'none', [3, 6, 5, 5, 6]], ['Kestrel', 'needle', 'steel', 1, 'none', [3, 7, 5, 5, 6]],
    ['Bulwark', 'rail', 'carbon', 1, 'pierce', [5, 4, 6, 5, 3]], ['Starling', 'pulse', 'arctic', 1, 'none', [3, 6, 6, 6, 5]], ['Copperhead', 'bolt', 'sand', 1, 'bounce', [3, 6, 5, 5, 5]],
    ['Night Owl', 'longbow', 'carbon', 1, 'none', [3, 5, 7, 7, 4]], ['Sprocket', 'nova', 'steel', 1, 'blast', [4, 4, 5, 5, 4]], ['Lynx', 'needle', 'arctic', 1, 'none', [3, 7, 6, 5, 6]],
    ['Neon Viper', 'needle', 'neon', 2, 'rapid', [3, 7, 5, 6, 8]], ['Cyberlance', 'rail', 'cyber', 2, 'pierce', [5, 6, 6, 6, 4]], ['Tesla Fang', 'arc', 'storm', 2, 'chain', [3, 6, 5, 6, 5]],
    ['Permafrost', 'pulse', 'ice', 2, 'slow', [3, 6, 6, 6, 5]], ['Emberline', 'nova', 'fire', 2, 'blast', [4, 6, 5, 6, 4]], ['Falconer', 'longbow', 'steel', 2, 'mark', [3, 7, 7, 8, 4]],
    ['Ricochet Rex', 'bolt', 'cyber', 2, 'bounce', [3, 7, 6, 6, 5]], ['Gemini', 'twin', 'carbon', 2, 'twin', [3, 6, 5, 6, 5]], ['Quartz', 'needle', 'crystal', 2, 'none', [3, 7, 6, 6, 6]],
    ['Rosewire', 'pulse', 'rose', 2, 'rapid', [3, 6, 6, 6, 7]], ['Ironclad', 'rail', 'steel', 2, 'pierce', [6, 5, 6, 6, 3]], ['Nightglass', 'longbow', 'neon', 2, 'none', [4, 7, 7, 8, 4]],
    ['Aurora', 'arc', 'prism', 3, 'chain', [4, 7, 6, 7, 5]], ['Hailstorm', 'twin', 'ice', 3, 'twin', [4, 7, 6, 7, 5]], ['Magma Core', 'nova', 'fire', 3, 'blast', [5, 6, 6, 7, 4]],
    ['Amethyst Eye', 'longbow', 'amethyst', 3, 'mark', [4, 8, 7, 9, 4]], ['Static Queen', 'arc', 'storm', 3, 'chain', [4, 7, 7, 7, 5]], ['Gilded Wren', 'needle', 'gold', 3, 'rapid', [3, 8, 6, 7, 8]],
    ['Cryo Lance', 'rail', 'ice', 3, 'pierce', [6, 7, 6, 7, 4]], ['Pulse Phantom', 'pulse', 'cyber', 3, 'mark', [4, 8, 7, 7, 6]], ['Kaleido', 'bolt', 'prism', 3, 'bounce', [4, 8, 6, 7, 6]],
    ['Obsidian Fang', 'rail', 'void', 3, 'pierce', [6, 7, 7, 7, 4]],
    ['Sunspear', 'rail', 'solar', 4, 'pierce', [7, 8, 7, 8, 5]], ['Dragonbreath', 'nova', 'fire', 4, 'blast', [6, 8, 7, 8, 5]], ['Glacial Throne', 'longbow', 'ice', 4, 'slow', [5, 9, 8, 9, 4]],
    ['Thunderclap', 'arc', 'storm', 4, 'chain', [5, 8, 7, 8, 6]], ['Golden Deadeye', 'longbow', 'gold', 4, 'mark', [5, 9, 8, 10, 5]], ['Crystal Choir', 'twin', 'crystal', 4, 'twin', [5, 8, 7, 8, 6]],
    ['Nebula Saint', 'pulse', 'void', 4, 'mark', [5, 9, 8, 9, 6]], ['Rose Regent', 'bolt', 'rose', 4, 'bounce', [5, 9, 8, 8, 6]],
    ['Eclipse 8000', 'longbow', 'void', 5, 'mark', [7, 10, 9, 10, 6]], ['Prismheart', 'twin', 'prism', 5, 'twin', [6, 10, 9, 9, 7]], ['Phoenix Halo', 'nova', 'solar', 5, 'blast', [8, 9, 8, 9, 6]],
    ['Stormcaller', 'arc', 'storm', 5, 'chain', [7, 10, 9, 9, 7]], ['Absolute Zero', 'rail', 'ice', 5, 'pierce', [9, 10, 9, 10, 5]], ['Crown of Ages', 'needle', 'gold', 5, 'rapid', [6, 10, 9, 10, 10]],
  ];
  const price = [450, 1200, 4500, 14000, 42000, 120000];
  L.forEach(([name, frame, theme, r, sp, st], i) => BLASTERS.push({ id: 'b' + i, name, frame, theme, r, sp, st: { pow: st[0], vel: st[1], stab: st[2], zoom: st[3], rof: st[4] },
    price: i === 0 ? 0 : Math.round(price[r] * (1 + (i % 12) * .06) / 50) * 50, lvl: [1, 15, 60, 220, 600, 1500][r] + (i % 6) * [0, 3, 10, 25, 60, 150][r], seed: hash32(name) }));
})();
const BBY = Object.fromEntries(BLASTERS.map(b => [b.id, b]));

/* ---------- scopes, trails, skins, charms, profile ---------- */
const SCOPES = [
  ['Standard Cross', 'cross', '#ffffff', 0], ['Red Dot', 'dot', '#ff3b3b', 600], ['Mil-Dot', 'mil', '#d8ff6a', 1500], ['Chevron', 'chev', '#ffb020', 2200], ['Halo Ring', 'ring', '#4dfcff', 3000],
  ['Hex Grid', 'hex', '#37f0ff', 4500], ['Tri-Point', 'tri', '#ff6ad5', 5200], ['Duplex', 'duplex', '#ffffff', 6000], ['Starburst', 'star', '#fff3a0', 8000], ['Crystal Lens', 'diamond', '#bff4ff', 11000],
  ['Inferno', 'flame', '#ff7a2a', 14000], ['Circuit', 'circuit', '#5aff9a', 17000], ['Void Eye', 'eye', '#b07aff', 22000], ['Golden Iris', 'iris', '#ffd23f', 30000], ['Prism', 'prism', '#ffffff', 45000], ['Deadeye 8K', 'skull8', '#ff4fd8', 70000],
].map(([name, style, c, price], i) => ({ id: 'sc' + i, name, style, c, price, r: Math.min(5, Math.floor(i / 3)) }));
const TRAILS = [
  ['Tracer', 'line', ['#ffe8a0'], 0], ['Azure', 'line', ['#4dc3ff'], 500], ['Lime Streak', 'line', ['#9dff6a'], 900], ['Twin Ribbon', 'double', ['#ff6ad5', '#4dfcff'], 2000], ['Comet', 'spark', ['#fff3a0', '#ffb020'], 3200],
  ['Helix', 'spiral', ['#37f0ff'], 4500], ['Ember Wake', 'flame', ['#ffcf4a', '#ff5a1f'], 6500], ['Frost Wake', 'spark', ['#ffffff', '#9fe8ff'], 7500], ['Static', 'zig', ['#cfe0ff'], 9000], ['Rose Petals', 'spark', ['#ffb0c8', '#ff6a9a'], 11000],
  ['Gilded', 'spiral', ['#ffe680', '#ffb020'], 15000], ['Void Thread', 'double', ['#7a3aff', '#000000'], 19000], ['Neon Pulse', 'pulse', ['#ff3df0'], 24000], ['Starfall', 'spark', ['#ffffff', '#b07aff', '#4dfcff'], 32000],
  ['Rainbow', 'rainbow', ['#ff3b3b', '#ffb020', '#ffd23f', '#5fd36a', '#3fa7ff', '#b26bff'], 48000], ['Deadeye Wake', 'spiral', ['#ff4fd8', '#ffffff'], 80000],
].map(([name, style, cols, price], i) => ({ id: 'tr' + i, name, style, cols, price, r: Math.min(5, Math.floor(i / 3)) }));
const SKINS = [
  ['Factory', null, 0], ['Gunmetal', 'carbon', 800], ['Desert Ops', 'sand', 1200], ['Woodland', 'forest', 1200], ['Whiteout', 'arctic', 1800], ['Synthwave', 'neon', 4000], ['Cyber Grid', 'cyber', 5000],
  ['Rose Gold', 'rose', 9000], ['Glass Quartz', 'crystal', 14000], ['Amethyst', 'amethyst', 16000], ['Molten', 'fire', 22000], ['Cryo', 'ice', 22000], ['Storm Cell', 'storm', 26000],
  ['Pure Gold', 'gold', 40000], ['Abyss', 'void', 52000], ['Prismatic', 'prism', 90000],
].map(([name, theme, price], i) => ({ id: 'sk' + i, name, theme, price, r: Math.min(5, Math.floor(i / 3)) }));
const CHARMS = [
  ['None', null, 0], ['Bolt Nut', 'nut', 400], ['Tiny Drone', 'drone', 1500], ['Gold Star', 'star', 2500], ['Robo Head', 'bot', 3500], ['Crystal Shard', 'shard', 5000],
  ['Paper Crane', 'crane', 6500], ['Dice', 'dice', 8000], ['Mini Balloon', 'balloon', 9500], ['Planet', 'planet', 14000], ['Flame Orb', 'orb', 20000], ['Crown', 'crown', 35000],
].map(([name, kind, price], i) => ({ id: 'ch' + i, name, kind, price, r: Math.min(5, Math.floor(i / 2)) }));
const AVATARS = ['Visor', 'Owl', 'Fox', 'Hawk', 'Bot', 'Star', 'Bolt', 'Crown', 'Ghost', 'Wolf', 'Comet', 'Skull8', 'Crystal', 'Flame', 'Moon', 'Eye']
  .map((name, i) => ({ id: 'av' + i, name, price: i === 0 ? 0 : 500 + i * 900, c: ['#4dfcff', '#ffb020', '#ff7a3c', '#9fe8ff', '#5fd36a', '#ffd23f', '#ffe36a', '#ffd23f', '#e8f4ff', '#a8b8c8', '#ff6ad5', '#ff4fd8', '#bff4ff', '#ff5a1f', '#e8e0ff', '#b07aff'][i] }));
const BANNERS = [['Slate', '#1c2533', '#2b3a50'], ['Ocean', '#0a3d62', '#3fa7ff'], ['Jungle', '#1d4d2b', '#5fd36a'], ['Sunset', '#ff7a3c', '#ff4fd8'], ['Midnight', '#0a0420', '#3a0f5c'], ['Lava', '#3a1410', '#ff5a1f'],
  ['Glacier', '#cfefff', '#3a8ac8'], ['Royal', '#3a1a6a', '#ffd23f'], ['Neon', '#ff3df0', '#37f0ff'], ['Gold', '#7a5a10', '#ffe680'], ['Aurora', '#0a6a5a', '#b07aff'], ['Deadeye', '#000000', '#ff4fd8']]
  .map(([name, a, b], i) => ({ id: 'bn' + i, name, a, b, price: i === 0 ? 0 : 400 + i * 1100 }));
// purchasable challenge arenas for Free Play and Endless: a world restyled
const ARENAS = [
  ['Midnight Harbor', 'city', 'night', 2500], ['Whiteout Peak', 'snow', 'dawn', 4000], ['Mirage Flats', 'desert', 'sunset', 5500], ['Lagoon at Dusk', 'tropic', 'sunset', 7000],
  ['Foundry Nights', 'factory', 'night', 9000], ['Hyper Grid', 'neon', 'night', 12000], ['Moonlit Pines', 'forest', 'night', 15000], ['Core Breach', 'lab', 'night', 19000],
  ['Eclipse Ring', 'space', 'night', 24000], ['Magma Throne', 'volcano', 'sunset', 30000], ['Cloud Kingdom', 'sky', 'dawn', 38000], ['Trench Light', 'ocean', 'night', 48000],
].map(([name, w, time, price], i) => ({ id: 'ar' + i, name, w, time, price }));

/* ---------- headquarters ---------- */
const HQ_ROOMS = [
  { id: 'display', name: 'Equipment Display', d: 'A lit gun wall that shows off the rifles you own.', perk: 'Shows up to {n} rifles' },
  { id: 'trophy', name: 'Trophy Room', d: 'Championship trophies and boss relics.', perk: '+{p}% credits from bosses' },
  { id: 'practice', name: 'Practice Arena', d: 'A live range: test any rifle you own.', perk: '{n} practice drills' },
  { id: 'control', name: 'Mission Control', d: 'Screens, maps and intel for every mission.', perk: '+{p}% mission credits' },
  { id: 'cases', name: 'Collectible Cases', d: 'Glass cases for hidden data cores you find.', perk: '+{p}% collectible bonus' },
  { id: 'decor', name: 'Lounge & Furniture', d: 'Furniture and lighting for the whole HQ.', perk: 'More furniture styles' },
  { id: 'wall', name: 'Achievement Wall', d: 'Plaques for every achievement.', perk: '+{p}% achievement rewards' },
  { id: 'upgrade', name: 'Upgrade Station', d: 'A workbench that tunes your rifles.', perk: '+{n} stability to every rifle' },
];
const HQ_COST = [0, 2500, 9000, 24000, 60000, 140000];
const HQ_LIGHTS = [['cyan', '#37f0ff', 0], ['amber', '#ffb020', 1500], ['magenta', '#ff3df0', 2500], ['lime', '#9dff6a', 2500], ['white', '#fff6e0', 3500], ['violet', '#b07aff', 5000], ['red', '#ff4d4d', 5000], ['gold', '#ffd23f', 12000]];
const HQ_FURN = [['f0', 'Field Kit', 0], ['f1', 'Industrial', 6000], ['f2', 'Executive', 14000], ['f3', 'Neon Lounge', 22000], ['f4', 'Arctic Base', 30000], ['f5', 'Golden Suite', 60000]];
const hqPerk = (id, lv) => ({ display: { n: 4 + lv * 4 }, trophy: { p: lv * 5 }, practice: { n: 1 + lv }, control: { p: lv * 3 }, cases: { p: lv * 10 }, decor: { n: lv }, wall: { p: lv * 5 }, upgrade: { n: lv * .3 } })[id];

/* ---------- ranks ---------- */
const RANKS = [];
['Recruit', 'Spotter', 'Marksman', 'Sharpshooter', 'Sniper', 'Ace', 'Specialist', 'Phantom', 'Elite', 'Master', 'Grandmaster', 'Legend', 'Mythic', 'Deadeye'].forEach((n, i) =>
  ['I', 'II', 'III'].forEach((r, j) => RANKS.push({ name: `${n} ${r}`, xp: Math.round(Math.pow(RANKS.length, 2.05) * 220) })));
const rankOf = xp => { let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++; return { i, r: RANKS[i], next: RANKS[i + 1] || null }; };
