/* ---------- data: jets, cosmetics, maps, modes, difficulty, bot personalities ----------
   Jet names are fictional; each design is inspired by a real aircraft. Stats are on a 1-10 scale for the hangar bars; flight() turns them into real numbers.
     spd top speed · acc thrust · turn pitch rate · roll roll rate · hp hull · sh shield · bst boost tank · gun blaster · dart guided darts
   look: the model recipe for 15-jets (makeJet). Sizes are metres. */
const JETS = [
  { id: 'j0', name: 'Sparrow', cls: 'Trainer', price: 0, lvl: 1, desc: 'Inspired by the Hawk advanced trainer. Forgiving and steady: every ace started in one.',
    st: { spd: 4, acc: 5, turn: 6, roll: 6, hp: 5, sh: 4, bst: 5, gun: 4, dart: 4 }, look: { wing: 'swept', tail: 'single', eng: 1, nose: 'round', intake: 'side', len: 12, span: 9.5, canard: false, col: ['#ecedeb', '#c4161c'] } },
  { id: 'j1', name: 'Kestrel', cls: 'Light fighter', price: 1200, lvl: 2, desc: 'Inspired by the F-86 Sabre. A light 1950s swept-wing classic that rolls before you finish thinking.',
    st: { spd: 5, acc: 6, turn: 7, roll: 8, hp: 4, sh: 4, bst: 5, gun: 5, dart: 4 }, look: { wing: 'swept', tail: 'single', eng: 1, nose: 'round', intake: 'nose', len: 13, span: 12, canard: false, col: ['#b6bcc2', '#e3b51d'] } },
  { id: 'j2', name: 'Bulwark', cls: 'Heavy fighter', price: 1800, lvl: 3, desc: 'Inspired by the F-4 Phantom II. Thick armour, twin engines, slow to turn. Hard to bring down.',
    st: { spd: 4, acc: 5, turn: 4, roll: 4, hp: 9, sh: 7, bst: 4, gun: 6, dart: 6 }, look: { wing: 'swept', tail: 'single', eng: 2, nose: 'sharp', intake: 'side', len: 19, span: 12, canard: false, col: ['#9c8761', '#5a6644'] } },
  { id: 'j3', name: 'Viper Mk II', cls: 'Multirole', price: 2400, lvl: 4, desc: 'Inspired by the F-16. A balanced all-rounder with a mean blaster.',
    st: { spd: 6, acc: 6, turn: 6, roll: 6, hp: 6, sh: 5, bst: 6, gun: 7, dart: 5 }, look: { wing: 'cranked', tail: 'single', eng: 1, nose: 'sharp', intake: 'chin', len: 15, span: 10, canard: false, col: ['#7f8994', '#949ea8'] } },
  { id: 'j4', name: 'Halcyon', cls: 'Interceptor', price: 3000, lvl: 5, desc: 'Inspired by the F-104 Starfighter. Built for speed: catch anything, outturn little.',
    st: { spd: 8, acc: 8, turn: 4, roll: 6, hp: 5, sh: 5, bst: 7, gun: 5, dart: 6 }, look: { wing: 'straight', tail: 'single', eng: 1, nose: 'needle', intake: 'side', len: 20, span: 8, canard: false, col: ['#b6bcc2', '#e3b51d'] } },
  { id: 'j5', name: 'Mantis', cls: 'Agile fighter', price: 3600, lvl: 6, desc: 'Inspired by the MiG-29. Big wing-root strakes and twin tails: the tightest turns in the hangar.',
    st: { spd: 5, acc: 6, turn: 9, roll: 7, hp: 5, sh: 5, bst: 5, gun: 6, dart: 5 }, look: { wing: 'cranked', tail: 'twin', eng: 2, nose: 'sharp', intake: 'side', len: 16, span: 10.5, canard: false, col: ['#a2adb1', '#7f8e94'] } },
  { id: 'j6', name: 'Nightjar', cls: 'Stealth multirole', price: 4400, lvl: 7, desc: 'Inspired by the F-35. Faceted and quiet: takes longer to lock onto.',
    st: { spd: 6, acc: 6, turn: 6, roll: 6, hp: 5, sh: 6, bst: 6, gun: 6, dart: 7 }, look: { wing: 'stealth', tail: 'twin', eng: 1, nose: 'facet', intake: 'side', len: 17, span: 11.5, canard: false, col: ['#62676d', '#72777d'] }, stealth: true },
  { id: 'j7', name: 'Talon X', cls: 'Canard delta', price: 5200, lvl: 8, desc: 'Inspired by the Gripen. A light canard delta that turns on a coin.',
    st: { spd: 6, acc: 7, turn: 8, roll: 8, hp: 5, sh: 5, bst: 6, gun: 6, dart: 5 }, look: { wing: 'delta', tail: 'single', eng: 1, nose: 'sharp', intake: 'side', len: 16, span: 9.5, canard: true, col: ['#8b9198', '#4b525a'] } },
  { id: 'j8', name: 'Stormcrow', cls: 'Heavy fighter', price: 6000, lvl: 9, desc: 'Inspired by the Su-27 family. A flying fortress that still dances.',
    st: { spd: 6, acc: 6, turn: 5, roll: 5, hp: 8, sh: 8, bst: 5, gun: 8, dart: 7 }, look: { wing: 'cranked', tail: 'twin', eng: 2, nose: 'round', intake: 'side', len: 21, span: 14, canard: true, col: ['#bccbd5', '#6e92af'] } },
  { id: 'j9', name: 'Aurora', cls: 'Racer', price: 6800, lvl: 10, desc: 'Inspired by the MiG-21. A light, needle-nosed delta with a huge boost tank.',
    st: { spd: 8, acc: 9, turn: 6, roll: 7, hp: 4, sh: 4, bst: 9, gun: 4, dart: 4 }, look: { wing: 'delta', tail: 'single', eng: 1, nose: 'needle', intake: 'nose', len: 14, span: 7, canard: false, col: ['#dde2e5', '#9ba7b1'] } },
  { id: 'j10', name: 'Basilisk', cls: 'Close support', price: 7600, lvl: 11, desc: 'Inspired by the A-10. A flying gun with armour to match: melts shields.',
    st: { spd: 5, acc: 5, turn: 5, roll: 5, hp: 7, sh: 6, bst: 5, gun: 10, dart: 5 }, look: { wing: 'straight', tail: 'twin', eng: 2, nose: 'blunt', intake: 'top', len: 16.8, span: 18, canard: false, col: ['#4d5c3e', '#2f3a2c'] }, guns: 3 },
  { id: 'j11', name: 'Seraph', cls: 'Tailless delta', price: 8400, lvl: 12, desc: 'Inspired by the Mirage 2000. No tailplane at all: smooth, stable and slippery.',
    st: { spd: 7, acc: 6, turn: 6, roll: 7, hp: 6, sh: 7, bst: 6, gun: 6, dart: 7 }, look: { wing: 'delta', tail: 'single', eng: 1, nose: 'sharp', intake: 'side', len: 18, span: 12, canard: false, col: ['#71819a', '#8a99aa'] } },
  { id: 'j12', name: 'Wraithwing', cls: 'Stealth interceptor', price: 9400, lvl: 13, desc: 'Inspired by the J-20. Long, fast, faceted and hard to lock.',
    st: { spd: 8, acc: 7, turn: 6, roll: 6, hp: 5, sh: 6, bst: 7, gun: 6, dart: 7 }, look: { wing: 'stealth', tail: 'twin', eng: 2, nose: 'facet', intake: 'side', len: 19, span: 12.5, canard: true, col: ['#34383d', '#43484e'] }, stealth: true },
  { id: 'j13', name: 'Rook', cls: 'Brawler', price: 10400, lvl: 14, desc: 'Inspired by the A-4 Skyhawk. Short, stubby and angry. Wins knife fights.',
    st: { spd: 5, acc: 7, turn: 8, roll: 9, hp: 6, sh: 6, bst: 5, gun: 7, dart: 5 }, look: { wing: 'delta', tail: 'single', eng: 1, nose: 'round', intake: 'side', len: 12, span: 8.5, canard: false, col: ['#9aa2a8', '#dfe1e2'] } },
  { id: 'j14', name: 'Tempest', cls: 'Air superiority', price: 11600, lvl: 15, desc: 'Inspired by the F-15. Twin engines, twin tails, no weaknesses.',
    st: { spd: 7, acc: 7, turn: 7, roll: 7, hp: 6, sh: 6, bst: 6, gun: 7, dart: 7 }, look: { wing: 'swept', tail: 'twin', eng: 2, nose: 'sharp', intake: 'side', len: 18, span: 12, canard: false, col: ['#7c8894', '#97a2ac'] } },
  { id: 'j15', name: 'Corsair', cls: 'V/STOL striker', price: 12800, lvl: 16, desc: 'Inspired by the Harrier. Drooping wings, vectored thrust and a growling engine.',
    st: { spd: 6, acc: 7, turn: 7, roll: 6, hp: 7, sh: 5, bst: 6, gun: 8, dart: 5 }, look: { wing: 'gull', tail: 'single', eng: 1, nose: 'round', intake: 'side', len: 15, span: 10, canard: false, col: ['#4b5539', '#5b646d'] } },
  { id: 'j16', name: 'Valkyrie', cls: 'Swing-wing', price: 14200, lvl: 18, desc: 'Inspired by the F-14. Wings sweep back as it speeds up.',
    st: { spd: 8, acc: 7, turn: 6, roll: 6, hp: 7, sh: 6, bst: 7, gun: 7, dart: 8 }, look: { wing: 'swing', tail: 'twin', eng: 2, nose: 'sharp', intake: 'side', len: 20, span: 19.5, canard: false, col: ['#9aa2a8', '#dfe1e2'] } },
  { id: 'j17', name: 'Phantom Ray', cls: 'Canard delta', price: 15800, lvl: 20, desc: 'Inspired by the Rafale. A twin-engine canard delta that rolls like a dream.',
    st: { spd: 7, acc: 8, turn: 7, roll: 10, hp: 5, sh: 7, bst: 7, gun: 6, dart: 7 }, look: { wing: 'delta', tail: 'single', eng: 2, nose: 'sharp', intake: 'side', len: 15, span: 10.7, canard: true, col: ['#6c7279', '#7a8087'] } },
  { id: 'j18', name: 'Leviathan', cls: 'Swing-wing strike', price: 17500, lvl: 22, desc: 'Inspired by the Tornado. Enormous shields, enormous darts, wings that sweep back for the dash.',
    st: { spd: 6, acc: 6, turn: 4, roll: 4, hp: 10, sh: 10, bst: 6, gun: 8, dart: 9 }, look: { wing: 'swing', tail: 'single', eng: 2, nose: 'sharp', intake: 'side', len: 24, span: 20, canard: false, col: ['#c9a98c', '#7a5a44'] } },
  { id: 'j19', name: 'Zephyr', cls: 'Carrier fighter', price: 19000, lvl: 24, desc: 'Inspired by the F/A-18. Huge wing-root strakes let it turn on air.',
    st: { spd: 6, acc: 6, turn: 10, roll: 7, hp: 4, sh: 5, bst: 6, gun: 6, dart: 6 }, look: { wing: 'swept', tail: 'twin', eng: 2, nose: 'sharp', intake: 'side', len: 18, span: 12.9, canard: false, col: ['#8a949d', '#7b858e'] } },
  { id: 'j20', name: 'Solaris', cls: 'Prototype', price: 22000, lvl: 26, desc: 'Inspired by the Typhoon. A canard-delta prototype tuned for everything.',
    st: { spd: 8, acc: 8, turn: 8, roll: 8, hp: 6, sh: 7, bst: 8, gun: 7, dart: 7 }, look: { wing: 'delta', tail: 'single', eng: 2, nose: 'sharp', intake: 'chin', len: 17, span: 11.7, canard: true, col: ['#8f979e', '#4b525a'] } },
  { id: 'j21', name: 'Obsidian', cls: 'Stealth heavy', price: 25000, lvl: 28, desc: 'Inspired by the Su-57. Wide, flat and faceted: slow to lock, slow to fall.',
    st: { spd: 7, acc: 6, turn: 6, roll: 6, hp: 9, sh: 8, bst: 6, gun: 8, dart: 8 }, look: { wing: 'stealth', tail: 'twin', eng: 2, nose: 'facet', intake: 'side', len: 20, span: 14, canard: false, col: ['#7e96a9', '#5a7389'] }, stealth: true },
  { id: 'j22', name: 'Hyperion', cls: 'Mach 3 interceptor', price: 29000, lvl: 32, desc: 'Inspired by the MiG-25. Giant intakes, giant engines: the fastest jet ever built. Hold on.',
    st: { spd: 10, acc: 10, turn: 5, roll: 7, hp: 5, sh: 6, bst: 10, gun: 6, dart: 7 }, look: { wing: 'swept', tail: 'twin', eng: 2, nose: 'sharp', intake: 'side', len: 23, span: 16.3, canard: false, col: ['#a6acb1', '#c8102e'] } },
  { id: 'j23', name: 'Skybreaker', cls: 'Legend', price: 36000, lvl: 40, desc: 'Inspired by the F-22. The jet the game is named after: top marks everywhere.',
    st: { spd: 9, acc: 9, turn: 9, roll: 9, hp: 8, sh: 8, bst: 9, gun: 9, dart: 9 }, look: { wing: 'stealth', tail: 'twin', eng: 2, nose: 'facet', intake: 'side', len: 18, span: 13, canard: false, col: ['#7c828a', '#686e75'] } },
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
  { id: 'pacific', name: 'Pacific Fleet', desc: 'A carrier task force, battleships and a convoy among coral atolls, with an island airstrip and seaplane base.', size: 5200, ceil: 3200,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'cloudy', 'rain', 'storm'], col: '#2f6a86', icon: '🚢' },
  { id: 'frozen', name: 'Winter Front', desc: 'Snowy pine hills, a frozen river, stone villages, log bunkers and a steam train stopped on a wooden trestle.', size: 5000, ceil: 3600,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'cloudy', 'snow', 'blizzard'], col: '#8fa6b8', icon: '❄️' },
  { id: 'desert', name: 'Desert Front', desc: 'Dunes and mesas, a walled fort, an oasis, a dirt airfield and burned-out tanks along the canyon.', size: 5200, ceil: 3200,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'haze', 'sandstorm'], col: '#c49a5a', icon: '🏜️' },
  { id: 'metro', name: 'Bombed City', desc: 'An old river city under the blitz: a cathedral, stone bridges, factories and gasometers, rubble and smoke.', size: 4200, ceil: 2600,
    times: ['day', 'dusk', 'night'], weather: ['clear', 'cloudy', 'rain', 'fog'], col: '#8a6f5c', icon: '🏚️' },
  { id: 'volcano', name: 'Volcano Atoll', desc: 'A jungle island with a live volcano, an airstrip in revetments, pillboxes, gun casemates and beached landing craft.', size: 4800, ceil: 3200,
    times: ['day', 'dusk', 'night'], weather: ['clear', 'ash', 'eruption'], col: '#a8472e', icon: '🌋' },
  { id: 'sky', name: 'Channel Coast', desc: 'White chalk cliffs, a harbour town and lighthouse, coastal batteries, radar masts and barrage balloons over the fields.', size: 5000, ceil: 3800,
    times: ['dawn', 'day', 'dusk', 'night'], weather: ['clear', 'cloudy', 'rain', 'fog'], col: '#6f8f86', icon: '⚓' },
];
const MAPBY = {}; MAPS.forEach(m => { MAPBY[m.id] = m; });
const TIMES = { dawn: 'Dawn', day: 'Midday', dusk: 'Dusk', night: 'Night' };
const WEATHERS = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', storm: 'Thunderstorm', snow: 'Snow', blizzard: 'Blizzard', haze: 'Heat haze', sandstorm: 'Sandstorm', fog: 'Fog', ash: 'Ash clouds', eruption: 'Eruption' };

/* modes. team: two teams; armed: needs an armed aircraft (cannon + missiles); offline/online: where it can be played;
   bots: AI opponents (drones in combat, rival pilots in races). variants: sub-options shown in the setup screen. */
const MODES = [
  { id: 'free', name: 'Free Flight', icon: 'free', desc: 'No timer, no pressure. Start on the runway or in the air and explore.', offline: true, online: true, bots: false, team: false },
  { id: 'drones', name: 'Drone Challenge', icon: 'drones', desc: 'Waves of fictional unmanned target drones. Cannon and missiles; they break into sparks and parts.', offline: true, online: false, bots: false, team: false, armed: true,
    variants: [['waves', 'Waves'], ['time', 'Time attack']] },
  { id: 'race', name: 'Racing', icon: 'race', desc: 'Fly through the gates against rival pilots. Boost on the straights, three laps.', offline: true, online: true, bots: true, team: false },
  { id: 'course', name: 'Obstacle Course', icon: 'course', desc: 'A tight line of gates through canyons, towers and bridges. Beat the clock for a medal.', offline: true, online: false, bots: false, team: false },
  { id: 'stunt', name: 'Stunt Competition', icon: 'stunt', desc: 'Loops, rolls, knife-edge, inverted and low passes. Chain tricks for a combo before time runs out.', offline: true, online: false, bots: false, team: false },
  { id: 'rescue', name: 'Rescue Missions', icon: 'rescue', desc: 'Fly to people in trouble, land beside them, pick them up and bring them home. Hover aircraft shine here.', offline: true, online: false, bots: false, team: false },
  { id: 'landing', name: 'Landing Challenge', icon: 'landing', desc: 'Start on a long final approach. Scored on sink rate, speed, centreline and touchdown point.', offline: true, online: false, bots: false, team: false,
    variants: [['calm', 'Calm'], ['crosswind', 'Crosswind'], ['night', 'Night'], ['storm', 'Thunderstorm']] },
  { id: 'combat', name: 'Air Combat Practice', icon: 'combat', desc: 'Online: everyone against everyone with cannon and missiles. Empty seats are filled with drones.', offline: false, online: true, bots: true, team: false, armed: true },
  { id: 'team', name: 'Team Combat Practice', icon: 'team', desc: 'Online: two teams with cannon and missiles. Drones fill empty seats.', offline: false, online: true, bots: true, team: true, armed: true },
];
const MODEBY = {}; MODES.forEach(m => { MODEBY[m.id] = m; });
const DIFFS = {
  easy: { name: 'Easy', aim: .35, react: .9, turn: .7, dodge: .2, dart: .35, lead: .4, cred: .7 },
  normal: { name: 'Normal', aim: .6, react: .55, turn: .85, dodge: .45, dart: .6, lead: .75, cred: 1 },
  hard: { name: 'Hard', aim: .8, react: .35, turn: .95, dodge: .7, dart: .85, lead: .95, cred: 1.3 },
  expert: { name: 'Expert', aim: .95, react: .2, turn: 1.05, dodge: .9, dart: 1, lead: 1, cred: 1.6 },
};
// AI personalities change how drones and rival racers fly
const PERSONAS = [
  { id: 'ace', name: 'Ace', agg: .9, keep: 650, flair: .3, cow: .1, team: .5, desc: 'Chases the best player, flies clean.' },
  { id: 'hunter', name: 'Hunter', agg: 1, keep: 400, flair: .1, cow: 0, team: .2, desc: 'Locks on and never lets go.' },
  { id: 'showoff', name: 'Showoff', agg: .6, keep: 700, flair: 1, cow: .2, team: .3, desc: 'Barrel rolls and loops between passes.' },
  { id: 'cautious', name: 'Cautious', agg: .4, keep: 1000, flair: .1, cow: .7, team: .6, desc: 'Breaks off when hurt, fires missiles from range.' },
  { id: 'wingman', name: 'Wingman', agg: .6, keep: 600, flair: .2, cow: .3, team: 1, desc: 'Sticks to teammates and helps them out.' },
  { id: 'rookie', name: 'Rookie', agg: .5, keep: 500, flair: .4, cow: .4, team: .3, desc: 'Brave, wobbly and easily distracted.' },
];
const BOT_NAMES = ['Blue Heron', 'Copperhead', 'Static', 'Nimbus', 'Rocket Rae', 'Comet', 'Flicker', 'Tailspin', 'Jetstream', 'Halo', 'Kite', 'Thunder', 'Cirrus', 'Sundog', 'Echo', 'Gale', 'Wildcat', 'Monsoon', 'Starling', 'Vortex', 'Mirage', 'Squall', 'Kestrel', 'Updraft'];
// pilot levels: XP needed for the next level grows slowly; ranks are names for level bands
const xpFor = lvl => Math.round(400 + lvl * 160 + lvl * lvl * 6);
function levelOf(xp) { let l = 1, need = xpFor(1); while (xp >= need && l < 99) { xp -= need; l++; need = xpFor(l); } return { lvl: l, into: xp, need }; }
const RANKS = [[1, 'Student Pilot'], [5, 'Private Pilot'], [10, 'Flight Officer'], [15, 'Captain'], [20, 'Senior Captain'], [30, 'Flight Instructor'], [40, 'Test Pilot'], [50, 'Chief Test Pilot']];
const rankOf = lvl => { let r = RANKS[0][1]; for (const [l, n] of RANKS) if (lvl >= l) r = n; return r; };
// the aircraft's category and flags, with safe defaults for entries that predate them (treated as a fighter)
const GM_CATS = { fighter: 'Modern fighters', stealth: 'Stealth', vector: 'Thrust vectoring', vtol: 'Vertical takeoff', supersonic: 'Supersonic', classic: 'Classic jets', aerobatic: 'Aerobatic', airliner: 'Airliners', cargo: 'Cargo', experimental: 'Experimental' };
function gmFlags(jet) {
  const cat = GM_CATS[jet.cat] ? jet.cat : 'fighter';
  const eng = jet.eng || (cat === 'airliner' || cat === 'cargo' ? 'fan' : cat === 'aerobatic' ? 'prop' : 'ab');
  const heavy = jet.heavy !== undefined ? !!jet.heavy : cat === 'airliner' || cat === 'cargo';
  const armed = jet.armed !== undefined ? !!jet.armed : !(cat === 'airliner' || cat === 'cargo' || cat === 'aerobatic');
  return { cat, eng, heavy, armed, hover: !!jet.hover || cat === 'vtol', tv: !!jet.tv || cat === 'vector', prop: eng === 'prop' || eng === 'turboprop' || cat === 'aerobatic', rocket: eng === 'rocket' };
}
// turns 1-10 stats into flight numbers (metres, seconds); arcade, not a simulation
function jetSpec(jet) {
  const s = Object.assign({ spd: 5, acc: 5, turn: 5, roll: 5, hp: 5, bst: 5, gun: 5, dart: 5 }, jet.st || {}), f = gmFlags(jet);
  const o = {
    vmax: 125 + s.spd * 9, vmin: 45, acc: 18 + s.acc * 3.2, pitch: .55 + s.turn * .085, roll: 1.6 + s.roll * .28, yaw: .35 + s.turn * .02,
    hp: 60 + s.hp * 12, boostCap: 3 + s.bst * .55, boostMul: 1.45 + s.bst * .035, boostRegen: .16 + s.bst * .012,
    gunRate: 7 + s.gun * .7, gunDmg: 4.6 + s.gun * .5, gunHeat: 1 / (3 + s.gun * .35), guns: jet.guns || 2,
    darts: f.armed ? 2 + Math.round(s.dart / 3) : 0, dartReload: 9 - s.dart * .45, dartDmg: 34 + s.dart * 3.5, lockTime: 1.7 - s.dart * .06,
    stealth: !!jet.stealth || f.cat === 'stealth',
    /* ground and landing: thrust on the runway, rotation speed, the hardest touchdown the gear takes */
    gAcc: 5 + s.acc * .55, vrot: 0, sinkMax: 7.5, sinkHard: 3.2, lowPitch: .3, aoaMax: .35, hoverLift: 0,
  };
  Object.assign(o, f);
  if (f.heavy) { o.pitch *= .5; o.roll *= .38; o.yaw *= .6; o.vmin = 60; o.gAcc *= .55; o.sinkMax = 6; o.boostMul = Math.min(o.boostMul, 1.25); o.vmax = Math.min(o.vmax, 250); }
  if (f.prop) { o.roll *= 1.45; o.vmax = Math.min(o.vmax, 120 + s.spd * 2); o.vmin = 32; o.gAcc *= .9; o.pitch *= 1.15; o.boostMul = Math.min(o.boostMul, 1.25); }
  if (f.tv) { o.lowPitch = .8; o.vmin *= .78; o.aoaMax = .9; }
  if (f.hover) { o.hoverLift = 1; o.vmin *= .85; }
  if (f.rocket) { o.boostMul += .25; }
  if (!f.armed) { o.gunRate = 0; o.darts = 0; }
  o.vrot = o.vmin + (f.heavy ? 14 : 10);
  return o;
}
