/* ---------- data: jets, cosmetics, maps, modes, difficulty, bot personalities ----------
   Every jet is fictional. Stats are on a 1-10 scale for the hangar bars; flight() turns them into real numbers.
     spd top speed · acc thrust · turn pitch rate · roll roll rate · hp hull · sh shield · bst boost tank · gun blaster · dart guided darts
   look: the model recipe for 15-jets (makeJet). Sizes are metres. */
const JETS = [
  { id: 'j0', name: 'Sparrow', cls: 'Trainer', price: 0, lvl: 1, desc: 'Forgiving and steady. Every ace started in one.',
    st: { spd: 4, acc: 5, turn: 6, roll: 6, hp: 5, sh: 4, bst: 5, gun: 4, dart: 4 }, look: { wing: 'straight', tail: 'single', eng: 1, nose: 'round', intake: 'side', len: 12, span: 10, canard: false, col: ['#e8edf2', '#f2a33a'] } },
  { id: 'j1', name: 'Kestrel', cls: 'Light fighter', price: 1200, lvl: 2, desc: 'Light and twitchy. Rolls before you finish thinking.',
    st: { spd: 5, acc: 6, turn: 7, roll: 8, hp: 4, sh: 4, bst: 5, gun: 5, dart: 4 }, look: { wing: 'swept', tail: 'single', eng: 1, nose: 'sharp', intake: 'chin', len: 13, span: 9, canard: false, col: ['#d9dde3', '#3a7bf2'] } },
  { id: 'j2', name: 'Bulwark', cls: 'Heavy', price: 1800, lvl: 3, desc: 'Thick armour, twin engines, slow to turn. Hard to bring down.',
    st: { spd: 4, acc: 5, turn: 4, roll: 4, hp: 9, sh: 7, bst: 4, gun: 6, dart: 6 }, look: { wing: 'cranked', tail: 'twin', eng: 2, nose: 'round', intake: 'side', len: 19, span: 15, canard: false, col: ['#6d7a63', '#c9b458'] } },
  { id: 'j3', name: 'Viper Mk II', cls: 'Multirole', price: 2400, lvl: 4, desc: 'A balanced all-rounder with a mean blaster.',
    st: { spd: 6, acc: 6, turn: 6, roll: 6, hp: 6, sh: 5, bst: 6, gun: 7, dart: 5 }, look: { wing: 'delta', tail: 'single', eng: 1, nose: 'sharp', intake: 'chin', len: 15, span: 10, canard: true, col: ['#9aa4ad', '#e04f3a'] } },
  { id: 'j4', name: 'Halcyon', cls: 'Interceptor', price: 3000, lvl: 5, desc: 'Built for speed. Catch anything, outturn little.',
    st: { spd: 8, acc: 8, turn: 4, roll: 6, hp: 5, sh: 5, bst: 7, gun: 5, dart: 6 }, look: { wing: 'delta', tail: 'twin', eng: 2, nose: 'needle', intake: 'side', len: 20, span: 11, canard: false, col: ['#c7ccd4', '#1f2a3a'] } },
  { id: 'j5', name: 'Mantis', cls: 'Agile fighter', price: 3600, lvl: 6, desc: 'Canards and thrust vanes: the tightest turns in the hangar.',
    st: { spd: 5, acc: 6, turn: 9, roll: 7, hp: 5, sh: 5, bst: 5, gun: 6, dart: 5 }, look: { wing: 'delta', tail: 'twin', eng: 2, nose: 'sharp', intake: 'chin', len: 16, span: 12, canard: true, col: ['#5f8f4e', '#d6e04a'] } },
  { id: 'j6', name: 'Nightjar', cls: 'Stealth', price: 4400, lvl: 7, desc: 'Faceted and quiet. Takes longer to lock onto.',
    st: { spd: 6, acc: 6, turn: 6, roll: 6, hp: 5, sh: 6, bst: 6, gun: 6, dart: 7 }, look: { wing: 'stealth', tail: 'v', eng: 2, nose: 'facet', intake: 'top', len: 17, span: 13, canard: false, col: ['#2b2f36', '#7a3cff'] }, stealth: true },
  { id: 'j7', name: 'Talon X', cls: 'Forward-swept', price: 5200, lvl: 8, desc: 'Forward-swept wings: wild at low speed, sharp at high.',
    st: { spd: 6, acc: 7, turn: 8, roll: 8, hp: 5, sh: 5, bst: 6, gun: 6, dart: 5 }, look: { wing: 'forward', tail: 'single', eng: 1, nose: 'sharp', intake: 'side', len: 16, span: 12, canard: true, col: ['#1d2430', '#22d3ee'] } },
  { id: 'j8', name: 'Stormcrow', cls: 'Heavy fighter', price: 6000, lvl: 9, desc: 'A flying fortress that still dances.',
    st: { spd: 6, acc: 6, turn: 5, roll: 5, hp: 8, sh: 8, bst: 5, gun: 8, dart: 7 }, look: { wing: 'cranked', tail: 'twin', eng: 2, nose: 'round', intake: 'side', len: 21, span: 16, canard: true, col: ['#3d4652', '#f2c230'] } },
  { id: 'j9', name: 'Aurora', cls: 'Racer', price: 6800, lvl: 10, desc: 'A racing frame with a huge boost tank.',
    st: { spd: 8, acc: 9, turn: 6, roll: 7, hp: 4, sh: 4, bst: 9, gun: 4, dart: 4 }, look: { wing: 'swept', tail: 'v', eng: 1, nose: 'needle', intake: 'chin', len: 14, span: 9, canard: false, col: ['#f4f6fb', '#ff4fa3'] } },
  { id: 'j10', name: 'Basilisk', cls: 'Gunship', price: 7600, lvl: 11, desc: 'Three blaster barrels. Melts shields.',
    st: { spd: 5, acc: 5, turn: 5, roll: 5, hp: 7, sh: 6, bst: 5, gun: 10, dart: 5 }, look: { wing: 'straight', tail: 'twin', eng: 2, nose: 'blunt', intake: 'side', len: 18, span: 17, canard: false, col: ['#5a5146', '#ff7a1a'] }, guns: 3 },
  { id: 'j11', name: 'Seraph', cls: 'Flying wing', price: 8400, lvl: 12, desc: 'No tail at all. Smooth, stable and slippery.',
    st: { spd: 7, acc: 6, turn: 6, roll: 7, hp: 6, sh: 7, bst: 6, gun: 6, dart: 7 }, look: { wing: 'flyingwing', tail: 'none', eng: 2, nose: 'round', intake: 'top', len: 12, span: 20, canard: false, col: ['#e9e4d8', '#b88a2e'] } },
  { id: 'j12', name: 'Wraithwing', cls: 'Stealth interceptor', price: 9400, lvl: 13, desc: 'Fast, faceted and hard to lock.',
    st: { spd: 8, acc: 7, turn: 6, roll: 6, hp: 5, sh: 6, bst: 7, gun: 6, dart: 7 }, look: { wing: 'stealth', tail: 'v', eng: 2, nose: 'facet', intake: 'top', len: 19, span: 13, canard: false, col: ['#1a1d22', '#39ff88'] }, stealth: true },
  { id: 'j13', name: 'Rook', cls: 'Brawler', price: 10400, lvl: 14, desc: 'Short, stubby and angry. Wins knife fights.',
    st: { spd: 5, acc: 7, turn: 8, roll: 9, hp: 6, sh: 6, bst: 5, gun: 7, dart: 5 }, look: { wing: 'cranked', tail: 'single', eng: 1, nose: 'blunt', intake: 'chin', len: 12, span: 10, canard: true, col: ['#8a2b2b', '#f0f0f0'] } },
  { id: 'j14', name: 'Tempest', cls: 'Multirole', price: 11600, lvl: 15, desc: 'Twin engines, twin tails, no weaknesses.',
    st: { spd: 7, acc: 7, turn: 7, roll: 7, hp: 6, sh: 6, bst: 6, gun: 7, dart: 7 }, look: { wing: 'delta', tail: 'twin', eng: 2, nose: 'sharp', intake: 'side', len: 18, span: 13, canard: true, col: ['#4b5d73', '#9fd3ff'] } },
  { id: 'j15', name: 'Corsair', cls: 'Gull-wing', price: 12800, lvl: 16, desc: 'Bent gull wings and a growling engine.',
    st: { spd: 6, acc: 7, turn: 7, roll: 6, hp: 7, sh: 5, bst: 6, gun: 8, dart: 5 }, look: { wing: 'gull', tail: 'single', eng: 1, nose: 'round', intake: 'chin', len: 15, span: 13, canard: false, col: ['#1e3b66', '#f5f5f5'] } },
  { id: 'j16', name: 'Valkyrie', cls: 'Swing-wing', price: 14200, lvl: 18, desc: 'Wings sweep back as it speeds up.',
    st: { spd: 8, acc: 7, turn: 6, roll: 6, hp: 7, sh: 6, bst: 7, gun: 7, dart: 8 }, look: { wing: 'swing', tail: 'twin', eng: 2, nose: 'sharp', intake: 'side', len: 20, span: 16, canard: false, col: ['#8f9499', '#2d6b3f'] } },
  { id: 'j17', name: 'Phantom Ray', cls: 'Ring-wing', price: 15800, lvl: 20, desc: 'An experimental ring wing. Rolls like a dream.',
    st: { spd: 7, acc: 8, turn: 7, roll: 10, hp: 5, sh: 7, bst: 7, gun: 6, dart: 7 }, look: { wing: 'ring', tail: 'none', eng: 1, nose: 'needle', intake: 'chin', len: 15, span: 11, canard: false, col: ['#c0c6cf', '#00b3ff'] } },
  { id: 'j18', name: 'Leviathan', cls: 'Super-heavy', price: 17500, lvl: 22, desc: 'Three engines. Enormous shields. Enormous darts.',
    st: { spd: 6, acc: 6, turn: 4, roll: 4, hp: 10, sh: 10, bst: 6, gun: 8, dart: 9 }, look: { wing: 'cranked', tail: 'twin', eng: 3, nose: 'blunt', intake: 'side', len: 24, span: 20, canard: true, col: ['#2a2f2a', '#c23b22'] } },
  { id: 'j19', name: 'Zephyr', cls: 'Glider fighter', price: 19000, lvl: 24, desc: 'Long wings, barely-there weight. Turns on air.',
    st: { spd: 6, acc: 6, turn: 10, roll: 7, hp: 4, sh: 5, bst: 6, gun: 6, dart: 6 }, look: { wing: 'straight', tail: 'v', eng: 1, nose: 'sharp', intake: 'top', len: 13, span: 18, canard: false, col: ['#f3efe2', '#53b84a'] } },
  { id: 'j20', name: 'Solaris', cls: 'Prototype', price: 22000, lvl: 26, desc: 'A sun-gold prototype tuned for everything.',
    st: { spd: 8, acc: 8, turn: 8, roll: 8, hp: 6, sh: 7, bst: 8, gun: 7, dart: 7 }, look: { wing: 'delta', tail: 'v', eng: 2, nose: 'needle', intake: 'chin', len: 17, span: 12, canard: true, col: ['#f2c14e', '#7a2e0e'] } },
  { id: 'j21', name: 'Obsidian', cls: 'Stealth heavy', price: 25000, lvl: 28, desc: 'Black glass armour. Slow to lock, slow to fall.',
    st: { spd: 7, acc: 6, turn: 6, roll: 6, hp: 9, sh: 8, bst: 6, gun: 8, dart: 8 }, look: { wing: 'stealth', tail: 'none', eng: 2, nose: 'facet', intake: 'top', len: 20, span: 18, canard: false, col: ['#0d0f12', '#ff3b6b'] }, stealth: true },
  { id: 'j22', name: 'Hyperion', cls: 'Hypersonic', price: 29000, lvl: 32, desc: 'The fastest jet ever built. Hold on.',
    st: { spd: 10, acc: 10, turn: 5, roll: 7, hp: 5, sh: 6, bst: 10, gun: 6, dart: 7 }, look: { wing: 'delta', tail: 'twin', eng: 3, nose: 'needle', intake: 'side', len: 23, span: 11, canard: true, col: ['#e6e9ee', '#ff2d2d'] } },
  { id: 'j23', name: 'Skybreaker', cls: 'Legend', price: 36000, lvl: 40, desc: 'The jet the game is named after. Top marks everywhere.',
    st: { spd: 9, acc: 9, turn: 9, roll: 9, hp: 8, sh: 8, bst: 9, gun: 9, dart: 9 }, look: { wing: 'forward', tail: 'twin', eng: 2, nose: 'needle', intake: 'chin', len: 18, span: 14, canard: true, col: ['#111827', '#ffd23f'] } },
];
const JETBY = {}; JETS.forEach(j => { JETBY[j.id] = j; });
// cosmetics: price in credits, lvl = pilot level needed (0 = none), r rarity 1-5
const PAINTS = [
  { id: 'p0', name: 'Factory', price: 0, r: 1, kind: 'factory' },
  { id: 'p1', name: 'Arctic Camo', price: 400, r: 1, kind: 'camo', c: ['#e8eef2', '#b8c4cc', '#8796a3'] },
  { id: 'p2', name: 'Desert Camo', price: 400, r: 1, kind: 'camo', c: ['#d9c08f', '#b0905a', '#7d6640'] },
  { id: 'p3', name: 'Forest Camo', price: 400, r: 1, kind: 'camo', c: ['#5d7148', '#3e4e30', '#8a9466'] },
  { id: 'p4', name: 'Ghost Grey', price: 600, r: 2, kind: 'solid', c: ['#8c949c', '#5e666e'] },
  { id: 'p5', name: 'Racing Stripes', price: 900, r: 2, kind: 'stripe', c: ['#f4f4f4', '#e0322c'] },
  { id: 'p6', name: 'Shark Mouth', price: 1200, r: 3, kind: 'shark', c: ['#7b8792', '#ffffff'] },
  { id: 'p7', name: 'Midnight', price: 1200, r: 3, kind: 'solid', c: ['#121826', '#3047a8'] },
  { id: 'p8', name: 'Splinter', price: 1500, r: 3, kind: 'splinter', c: ['#3a4048', '#6b737c', '#1c2026'] },
  { id: 'p9', name: 'Sunset Fade', price: 2000, r: 3, kind: 'fade', c: ['#ff7b39', '#8b2fc9'] },
  { id: 'p10', name: 'Checkerboard', price: 2200, r: 3, kind: 'checker', c: ['#ffffff', '#111111'] },
  { id: 'p11', name: 'Tiger', price: 2600, r: 4, kind: 'tiger', c: ['#ff9a1f', '#1a1a1a'] },
  { id: 'p12', name: 'Digital Ice', price: 2600, r: 4, kind: 'digital', c: ['#bfe9ff', '#5fb4e6', '#ffffff'] },
  { id: 'p13', name: 'Carbon', price: 3000, r: 4, kind: 'carbon', c: ['#1b1c1f', '#2c2e33'] },
  { id: 'p14', name: 'Chrome', price: 4500, r: 5, kind: 'chrome', c: ['#e9edf2', '#9aa3ad'] },
  { id: 'p15', name: 'Gold Leaf', price: 5000, r: 5, kind: 'chrome', c: ['#f6cf57', '#a8791d'] },
  { id: 'p16', name: 'Nebula', price: 6000, r: 5, kind: 'nebula', c: ['#20114a', '#d34bff', '#38e1ff'] },
  { id: 'p17', name: 'Aurora Borealis', price: 0, r: 5, kind: 'fade', c: ['#16f2a6', '#3359ff'], ach: true },
  { id: 'p18', name: 'Season Prism', price: 0, r: 5, kind: 'nebula', c: ['#ff4fa3', '#ffd23f', '#38e1ff'], season: true },
];
const ENGINES = [
  { id: 'e0', name: 'Standard Blue', price: 0, r: 1, c: '#5cc8ff' }, { id: 'e1', name: 'Afterburn Orange', price: 300, r: 1, c: '#ff9a2e' },
  { id: 'e2', name: 'Plasma Green', price: 500, r: 2, c: '#45ff8a' }, { id: 'e3', name: 'Violet Core', price: 700, r: 2, c: '#a15cff' },
  { id: 'e4', name: 'Crimson', price: 900, r: 3, c: '#ff3b4f' }, { id: 'e5', name: 'White Hot', price: 1200, r: 3, c: '#ffffff' },
  { id: 'e6', name: 'Gold Flame', price: 1800, r: 4, c: '#ffd23f' }, { id: 'e7', name: 'Rainbow Pulse', price: 3500, r: 5, c: 'rainbow' },
];
const TRAILS = [
  { id: 't0', name: 'Vapour', price: 0, r: 1, c: '#ffffff', kind: 'vapour' }, { id: 't1', name: 'Sky Blue', price: 400, r: 1, c: '#7cc7ff', kind: 'color' },
  { id: 't2', name: 'Ember', price: 700, r: 2, c: '#ff7a2e', kind: 'color' }, { id: 't3', name: 'Toxic', price: 900, r: 2, c: '#7dff4f', kind: 'color' },
  { id: 't4', name: 'Twin Ribbons', price: 1400, r: 3, c: '#ff4fa3', kind: 'twin' }, { id: 't5', name: 'Sparkle Dust', price: 2200, r: 4, c: '#ffe680', kind: 'sparkle' },
  { id: 't6', name: 'Rainbow', price: 4000, r: 5, c: 'rainbow', kind: 'rainbow' }, { id: 't7', name: 'Starfall', price: 0, r: 5, c: '#c9e4ff', kind: 'sparkle', ach: true },
];
const COCKPITS = [
  { id: 'c0', name: 'Standard', price: 0, r: 1, c: ['#2b3138', '#39d0ff'] }, { id: 'c1', name: 'Night Ops', price: 600, r: 2, c: ['#111418', '#45ff8a'] },
  { id: 'c2', name: 'Amber Classic', price: 900, r: 2, c: ['#3a3128', '#ffb347'] }, { id: 'c3', name: 'Racing Red', price: 1400, r: 3, c: ['#2a1416', '#ff4b5c'] },
  { id: 'c4', name: 'Arctic White', price: 1800, r: 3, c: ['#d8dde2', '#1c7cff'] }, { id: 'c5', name: 'Holo Violet', price: 3000, r: 4, c: ['#140f24', '#c08bff'] },
];
const EFFECTS = [
  { id: 'f0', name: 'None', price: 0, r: 1, kind: 'none' }, { id: 'f1', name: 'Wingtip Vortices', price: 500, r: 2, kind: 'vortex' },
  { id: 'f2', name: 'Spark Burst Takeoff', price: 900, r: 2, kind: 'sparks' }, { id: 'f3', name: 'Sonic Ring Boost', price: 1600, r: 3, kind: 'ring' },
  { id: 'f4', name: 'Neon Underglow', price: 2200, r: 4, kind: 'glow' }, { id: 'f5', name: 'Lightning Aura', price: 3800, r: 5, kind: 'lightning' },
  { id: 'f6', name: 'Champion Halo', price: 0, r: 5, kind: 'halo', ach: true },
];
const BANNERS = [
  { id: 'b0', name: 'Flight School', price: 0, c: ['#1b2a41', '#39d0ff'] }, { id: 'b1', name: 'Sunrise', price: 300, c: ['#ff7b39', '#ffd23f'] },
  { id: 'b2', name: 'Storm Front', price: 500, c: ['#22303f', '#8aa1b8'] }, { id: 'b3', name: 'Jungle', price: 500, c: ['#123d22', '#6fdc6f'] },
  { id: 'b4', name: 'Crimson Ace', price: 900, c: ['#3a0b12', '#ff3b4f'] }, { id: 'b5', name: 'Deep Space', price: 1200, c: ['#0b0820', '#a15cff'] },
  { id: 'b6', name: 'Golden Wings', price: 2500, c: ['#3a2a06', '#ffd23f'] }, { id: 'b7', name: 'Tournament Champion', price: 0, c: ['#2b1d00', '#fff1a8'], ach: true },
  { id: 'b8', name: 'Survivor', price: 0, c: ['#2a0e0e', '#ff8a3d'], ach: true }, { id: 'b9', name: 'Season Pioneer', price: 0, c: ['#101830', '#ff4fa3'], season: true },
];
const TITLES = [
  { id: 'ti0', name: 'Cadet' }, { id: 'ti1', name: 'Wingman', lvl: 5 }, { id: 'ti2', name: 'Flight Lead', lvl: 10 }, { id: 'ti3', name: 'Squadron Ace', lvl: 20 },
  { id: 'ti4', name: 'Sky Marshal', lvl: 35 }, { id: 'ti5', name: 'Living Legend', lvl: 50 }, { id: 'ti6', name: 'Ring Runner', ach: true }, { id: 'ti7', name: 'Last One Flying', ach: true },
  { id: 'ti8', name: 'Untouchable', ach: true }, { id: 'ti9', name: 'Wrecking Crew', ach: true }, { id: 'ti10', name: 'Champion', ach: true }, { id: 'ti11', name: 'Speed Demon', ach: true },
  { id: 'ti12', name: 'Storm Chaser', ach: true }, { id: 'ti13', name: 'Season Ace', season: true },
];
const COS = { paint: PAINTS, engine: ENGINES, trail: TRAILS, cockpit: COCKPITS, fx: EFFECTS, banner: BANNERS, title: TITLES };
const COSBY = {}; for (const k in COS) { COSBY[k] = {}; COS[k].forEach(c => { COSBY[k][c.id] = c; }); }

/* maps: size is the half-width of the playable square in metres (a soft boundary turns you back); ceil the flight ceiling.
   times: the times of day the map can use; weather: the weather it can use (12-world reads both). */
const MAPS = [
  { id: 'pacific', name: 'Pacific Storm', desc: 'Open ocean, island chains, rolling waves and thunderstorms over a carrier group.', size: 5200, ceil: 3200,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'cloudy', 'rain', 'storm'], col: '#2c6e9e', icon: '🌊' },
  { id: 'frozen', name: 'Frozen Frontier', desc: 'Snow-covered peaks, frozen lakes and drifting snowfall in thin cold air.', size: 5000, ceil: 3600,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'cloudy', 'snow', 'blizzard'], col: '#9fc4e0', icon: '❄️' },
  { id: 'desert', name: 'Desert Fury', desc: 'Giant dunes, deep canyons, abandoned outposts and roaring sandstorms.', size: 5200, ceil: 3200,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'haze', 'sandstorm'], col: '#d9a25a', icon: '🏜️' },
  { id: 'metro', name: 'Metro Ruins', desc: 'An empty futuristic city of towers and sky bridges. Everything breaks.', size: 4200, ceil: 2600,
    times: ['day', 'dusk', 'night'], weather: ['clear', 'cloudy', 'rain', 'fog'], col: '#7b8ea8', icon: '🏙️' },
  { id: 'volcano', name: 'Volcanic Island', desc: 'Smoking volcanoes, glowing lava rivers, black rock and drifting ash.', size: 4800, ceil: 3200,
    times: ['day', 'dusk', 'night'], weather: ['clear', 'ash', 'eruption'], col: '#c2412a', icon: '🌋' },
  { id: 'sky', name: 'Sky Islands', desc: 'Floating islands with waterfalls pouring into an endless sea of cloud.', size: 5000, ceil: 3800,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'cloudy', 'rain'], col: '#7fd1c7', icon: '☁️' },
];
const MAPBY = {}; MAPS.forEach(m => { MAPBY[m.id] = m; });
const TIMES = { dawn: 'Dawn', day: 'Midday', dusk: 'Dusk', night: 'Night' };
const WEATHERS = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', storm: 'Thunderstorm', snow: 'Snow', blizzard: 'Blizzard', haze: 'Heat haze', sandstorm: 'Sandstorm', fog: 'Fog', ash: 'Ash clouds', eruption: 'Eruption' };

/* modes. team: two teams; score: what wins. online: playable in online rooms. */
const MODES = [
  { id: 'free', name: 'Free Flight', icon: '🕊️', desc: 'No enemies, no timer. Explore any map, practise and break scenery.', online: true, bots: false, team: false },
  { id: 'duel', name: 'Arcade Dogfight', icon: '⚔️', desc: 'One on one. First to the kill target wins.', online: true, bots: true, team: false, maxBots: 1 },
  { id: 'team', name: 'Team Battle', icon: '🛡️', desc: 'Red against Blue. The team with the most takedowns wins.', online: true, bots: true, team: true },
  { id: 'ffa', name: 'Free-for-All', icon: '💥', desc: 'Everyone against everyone. Top score when time runs out wins.', online: true, bots: true, team: false },
  { id: 'survival', name: 'Survival Waves', icon: '🌪️', desc: 'Endless waves of drone squadrons. How long can you last?', online: true, bots: false, team: false, coop: true },
  { id: 'race', name: 'Aerial Racing', icon: '🏁', desc: 'Fly through the gates. Boost pads, three laps, no blasters.', online: true, bots: true, team: false },
  { id: 'zone', name: 'Capture the Zone', icon: '📡', desc: 'Hold the glowing sky zones to score points for your team.', online: true, bots: true, team: true },
  { id: 'course', name: 'Obstacle Course', icon: '🎯', desc: 'A tight line of gates through canyons, towers and arches. Beat the clock.', online: false, bots: false, team: false },
  { id: 'tourney', name: 'Tournament', icon: '🏆', desc: 'An eight-pilot bracket of dogfights. Win three in a row to lift the cup.', online: false, bots: true, team: false },
];
const MODEBY = {}; MODES.forEach(m => { MODEBY[m.id] = m; });
const DIFFS = {
  easy: { name: 'Easy', aim: .35, react: .9, turn: .7, dodge: .2, dart: .35, lead: .4, cred: .7 },
  normal: { name: 'Normal', aim: .6, react: .55, turn: .85, dodge: .45, dart: .6, lead: .75, cred: 1 },
  hard: { name: 'Hard', aim: .8, react: .35, turn: .95, dodge: .7, dart: .85, lead: .95, cred: 1.3 },
  expert: { name: 'Expert', aim: .95, react: .2, turn: 1.05, dodge: .9, dart: 1, lead: 1, cred: 1.6 },
};
// bot personalities change how each bot flies and picks fights
const PERSONAS = [
  { id: 'ace', name: 'Ace', agg: .9, keep: 650, flair: .3, cow: .1, team: .5, desc: 'Chases the best player, flies clean.' },
  { id: 'hunter', name: 'Hunter', agg: 1, keep: 400, flair: .1, cow: 0, team: .2, desc: 'Locks on and never lets go.' },
  { id: 'showoff', name: 'Showoff', agg: .6, keep: 700, flair: 1, cow: .2, team: .3, desc: 'Barrel rolls and loops between fights.' },
  { id: 'cautious', name: 'Cautious', agg: .4, keep: 1000, flair: .1, cow: .7, team: .6, desc: 'Breaks off when hurt, fires darts from range.' },
  { id: 'wingman', name: 'Wingman', agg: .6, keep: 600, flair: .2, cow: .3, team: 1, desc: 'Sticks to teammates and helps them out.' },
  { id: 'rookie', name: 'Rookie', agg: .5, keep: 500, flair: .4, cow: .4, team: .3, desc: 'Brave, wobbly and easily distracted.' },
];
const BOT_NAMES = ['Maverick-ish', 'Blue Heron', 'Copperhead', 'Static', 'Nimbus', 'Rocket Rae', 'Comet', 'Bandit', 'Flicker', 'Tailspin', 'Jetstream', 'Halo', 'Kite', 'Thunder', 'Cirrus', 'Sundog', 'Echo', 'Gale', 'Wildcat', 'Monsoon', 'Starling', 'Vortex', 'Mirage', 'Squall'];
// pilot levels: XP needed for the next level grows slowly; ranks are names for level bands
const xpFor = lvl => Math.round(400 + lvl * 160 + lvl * lvl * 6);
function levelOf(xp) { let l = 1, need = xpFor(1); while (xp >= need && l < 99) { xp -= need; l++; need = xpFor(l); } return { lvl: l, into: xp, need }; }
const RANKS = [[1, 'Cadet'], [5, 'Pilot'], [10, 'Lieutenant'], [15, 'Captain'], [20, 'Major'], [30, 'Commander'], [40, 'Colonel'], [50, 'Sky Marshal']];
const rankOf = lvl => { let r = RANKS[0][1]; for (const [l, n] of RANKS) if (lvl >= l) r = n; return r; };
// turns 1-10 stats into flight numbers (metres, seconds)
function jetSpec(jet) {
  const s = jet.st;
  return {
    vmax: 125 + s.spd * 9, vmin: 45, acc: 18 + s.acc * 3.2, pitch: 0.55 + s.turn * .085, roll: 1.6 + s.roll * .28, yaw: .35 + s.turn * .02,
    hp: 60 + s.hp * 12, sh: 30 + s.sh * 9, shRegen: 6 + s.sh * .9, boostCap: 3 + s.bst * .55, boostMul: 1.45 + s.bst * .035, boostRegen: .16 + s.bst * .012,
    gunRate: 7 + s.gun * .7, gunDmg: 3.2 + s.gun * .35, gunHeat: 1 / (3 + s.gun * .35), guns: jet.guns || 2,
    darts: 2 + Math.round(s.dart / 3), dartReload: 9 - s.dart * .45, dartDmg: 34 + s.dart * 3.5, lockTime: 1.7 - s.dart * .06 + (jet.stealth ? 0 : 0),
    stealth: !!jet.stealth,
  };
}
