  /* ---------- the content of the game. Yields are always in this order: Food, Craft, Ember, Lore, Song ---------- */
  const YN = ['Food', 'Craft', 'Ember', 'Lore', 'Song'], YC = ['#8fd45a', '#f39a45', '#ffd257', '#66bdff', '#cf97ff'], YI = ['food', 'craft', 'ember', 'lore', 'song'];
  const FO = 0, CR = 1, EM = 2, LO = 3, SO = 4;
  const AGES = ['Ember', 'Lantern', 'Forge', 'Beacon'];

  /* ---------- land ---------- */
  const T_MEADOW = 0, T_STEPPE = 1, T_DUNE = 2, T_MOOR = 3, T_ICE = 4, T_COAST = 5, T_OCEAN = 6, T_LAKE = 7;
  const TERR = [
    { n: 'Meadow', y: [2, 0, 0, 0, 0], d: 'Soft green land. Farms do well here.' },
    { n: 'Steppe', y: [1, 1, 0, 0, 0], d: 'Open golden grass. A bit of everything, and fast to cross.' },
    { n: 'Dune', y: [0, 0, 1, 0, 0], d: 'Hot sand. Little grows, but the light itself is worth catching.' },
    { n: 'Moor', y: [1, 0, 0, 0, 0], d: 'Cold heath and moss. Good for hunters and old secrets.' },
    { n: 'Ice', y: [0, 0, 0, 0, 0], d: 'Frozen all year.' },
    { n: 'Coast', y: [1, 0, 0, 0, 0], d: 'Shallow water. Boats can work here once you know rafts.' },
    { n: 'Ocean', y: [1, 0, 0, 0, 0], d: 'Deep water. Needs shipwrights to cross.' },
    { n: 'Lake', y: [2, 0, 0, 0, 0], d: 'Fresh water. Good for farms, gardens and mills beside it.' },
  ];
  const isWater = t => t >= T_COAST;
  const R_FLAT = 0, R_HILL = 1, R_MOUNT = 2;
  const RELF = ['', 'Hills', 'Mountain'];
  const C_NONE = 0, C_WOODS = 1, C_RAIN = 2, C_MARSH = 3, C_OASIS = 4;
  const COVR = [
    { n: '', y: [0, 0, 0, 0, 0] },
    { n: 'Woods', y: [0, 1, 0, 0, 0] },
    { n: 'Rainwood', y: [1, 0, 0, 0, 0] },
    { n: 'Marsh', y: [1, 0, 0, 0, 0] },
    { n: 'Oasis', y: [3, 0, 1, 0, 0] },
  ];

  /* ---------- resources: f food, l luxury (one Warmth in every city), s needed by some soldiers ---------- */
  const RES = [null,
    { id: 'wheat', n: 'Goldgrain', k: 'f', y: [1, 0, 0, 0, 0], imp: 'farm', on: 'flat', terr: [0, 1], cov: [0], w: 10 },
    { id: 'deer', n: 'Deer', k: 'f', y: [1, 0, 0, 0, 0], imp: 'lodge', on: 'any', terr: [0, 1, 3], cov: [1], w: 8 },
    { id: 'cattle', n: 'Longhorn', k: 'f', y: [1, 0, 0, 0, 0], imp: 'herds', on: 'flat', terr: [0, 1], cov: [0], w: 8 },
    { id: 'fish', n: 'Silverfish', k: 'f', y: [1, 0, 0, 0, 0], imp: 'boats', on: 'water', terr: [5, 7], cov: [0], w: 15 },
    { id: 'stone', n: 'Fairstone', k: 'f', y: [0, 1, 0, 0, 0], imp: 'quarry', on: 'any', terr: [0, 1, 2, 3], cov: [0], w: 8 },
    { id: 'amber', n: 'Amber', k: 'l', y: [0, 0, 1, 0, 0], imp: 'digs', on: 'flat', terr: [0, 3], cov: [1, 3], w: 4 },
    { id: 'silk', n: 'Moonsilk', k: 'l', y: [0, 0, 1, 0, 0], imp: 'orchard', on: 'any', terr: [0, 1], cov: [1], w: 4 },
    { id: 'spice', n: 'Redspice', k: 'l', y: [1, 0, 0, 0, 0], imp: 'orchard', on: 'any', terr: [0, 1], cov: [2], w: 6 },
    { id: 'pearl', n: 'Pearls', k: 'l', y: [0, 0, 1, 0, 0], imp: 'boats', on: 'water', terr: [5], cov: [0], w: 5 },
    { id: 'wine', n: 'Duskgrape', k: 'l', y: [0, 0, 1, 0, 0], imp: 'orchard', on: 'any', terr: [0, 1], cov: [0], w: 5 },
    { id: 'honey', n: 'Wild honey', k: 'l', y: [1, 0, 0, 0, 0], imp: 'orchard', on: 'flat', terr: [0], cov: [0, 1], w: 4 },
    { id: 'gem', n: 'Skygems', k: 'l', y: [0, 0, 1, 0, 0], imp: 'mine', on: 'hill', terr: [0, 1, 2, 3], cov: [0, 2], w: 5 },
    { id: 'dye', n: 'Bluebell', k: 'l', y: [0, 0, 0, 0, 1], imp: 'orchard', on: 'flat', terr: [0, 3], cov: [0], w: 5 },
    { id: 'horse', n: 'Horses', k: 's', y: [0, 1, 0, 0, 0], imp: 'herds', on: 'flat', terr: [0, 1], cov: [0], w: 9 },
    { id: 'iron', n: 'Iron', k: 's', y: [0, 1, 0, 0, 0], imp: 'mine', on: 'hill', terr: [0, 1, 2, 3], cov: [0, 1], w: 9, need: 'smelt' },
    { id: 'coal', n: 'Blackstone', k: 's', y: [0, 1, 0, 0, 0], imp: 'mine', on: 'hill', terr: [0, 1, 3], cov: [0, 1], w: 7, need: 'mason' },
    { id: 'sun', n: 'Sunstone', k: 's', y: [0, 0, 1, 0, 0], imp: 'mine', on: 'any', terr: [2, 3, 4], cov: [0], w: 7, need: 'glass' },
  ];
  const RESI = {}; RES.forEach((r, i) => { if (r) RESI[r.id] = i; });

  /* ---------- natural wonders: they pay the land around them ---------- */
  const NATW = [
    { id: 'heartwood', n: 'The Old Heartwood', adj: [1, 0, 0, 0, 2], f: 'hearth', on: 'woods', d: 'A tree older than the Murk. Villages could live in its branches, and once did.' },
    { id: 'spires', n: 'The Glass Spires', adj: [0, 0, 1, 2, 0], f: 'star', on: 'dune', d: 'Lightning struck the same sand for a thousand years.' },
    { id: 'stair', n: 'The Weeping Stair', adj: [2, 0, 0, 0, 1], f: 'wave', on: 'hill', d: 'Warm water steps down from pool to pool, singing as it goes.' },
    { id: 'maw', n: 'The Ember Maw', adj: [1, 2, 0, 0, 0], f: 'craft', on: 'any', d: 'A mountain with a fire inside. The soil around it grows anything.' },
    { id: 'moonwell', n: 'The Moonwell', adj: [0, 0, 2, 1, 0], f: 'star', on: 'meadow', d: 'A pool that never stopped shining, even on the darkest Night.' },
    { id: 'arches', n: 'The Thousand Arches', adj: [0, 1, 0, 0, 2], f: 'craft', on: 'steppe', d: 'Nobody built them. Everybody has a story about who did.' },
    { id: 'scar', n: 'The Skyfall Scar', adj: [0, 0, 0, 3, 0], f: 'star', on: 'moor', d: 'Something fell here, and it is still humming.' },
    { id: 'chorus', n: 'The Humming Stones', adj: [0, 0, 1, 0, 2], f: 'blade', on: 'any', d: 'When the wind turns, the whole valley hears one note.' },
  ];

  /* ---------- what a family can do on its tile ---------- */
  // where: a test on (tile, realm); y: added to the land's own yields; clear: the woods or marsh go
  const IMPS = [null,
    { id: 'farm', n: 'Farm', y: [2, 0, 0, 0, 0], d: 'Fields of grain. More beside fresh water once you know Waterworks.' },
    { id: 'terrace', n: 'Terraces', y: [2, 0, 0, 0, 0], d: 'Stepped gardens cut into the hillside.' },
    { id: 'herds', n: 'Herds', y: [1, 1, 0, 0, 0], d: 'Animals, fences and a barn.' },
    { id: 'lodge', n: "Hunters' lodge", y: [1, 1, 0, 0, 0], d: 'Furs, meat and people who know the paths.' },
    { id: 'mine', n: 'Mine', y: [0, 2, 0, 0, 0], d: 'Tunnels into the hill.' },
    { id: 'quarry', n: 'Quarry', y: [0, 3, 0, 0, 0], d: 'Cut stone for walls and wonders.' },
    { id: 'lumber', n: 'Lumber camp', y: [0, 2, 0, 0, 0], d: 'Takes some trees and plants some back.' },
    { id: 'grove', n: 'Songgrove', y: [0, 0, 0, 1, 1], d: 'Left wild. People come to listen, and leave with ideas.' },
    { id: 'boats', n: 'Fishing boats', y: [1, 0, 1, 0, 0], d: 'Nets by day, lamps on the water by night.' },
    { id: 'salt', n: 'Salt pans', y: [0, 1, 1, 0, 0], d: 'Sun, sea and patience.' },
    { id: 'orchard', n: 'Orchard', y: [1, 0, 2, 0, 0], d: 'Rows of whatever grows best here and sells best elsewhere.' },
    { id: 'mirror', n: 'Sunmirrors', y: [0, 0, 2, 0, 0], d: 'Polished dishes that bottle the daylight.' },
    { id: 'way', n: 'Wayhouse', y: [0, 0, 2, 0, 0], d: 'Beds, soup and lamp oil for travellers. One more Ember on a road.' },
    { id: 'digs', n: 'Diggings', y: [0, 0, 0, 2, 0], d: 'Something was here before the Murk.' },
    { id: 'green', n: 'Commons', y: [1, 0, 0, 0, 1], d: 'A shared green with a bandstand. One more Song beside a wonder.' },
    { id: 'look', n: 'Lookout', y: [0, 1, 1, 0, 0], d: 'Sees far, warns early. Soldiers here defend better.' },
    { id: 'deep', n: 'Deep hall', y: [0, 2, 0, 0, 0], d: 'A whole street inside a mountain. Stonefolk only.' },
  ];
  const IMPI = {}; IMPS.forEach((q, i) => { if (q) { IMPI[q.id] = i; q.i = i; } });

  /* ---------- wards: the town itself. b: the three buildings each can grow, with what they need and cost ---------- */
  const WARDS = [null,
    { id: 'lore', n: 'Lorehall', y: LO, base: [0, 0, 0, 1, 0], need: 'star', col: '#5aa9ee', want: 'variety', d: 'Scholars like to see different things out of every window.',
      rule: '+1 Lore for each different kind of land around it (first one free).',
      b: [{ n: 'Scriptorium', need: 'star', y: [0, 0, 0, 2, 0], c: 40 }, { n: 'Academy', need: 'paper', y: [0, 0, 0, 5, 0], c: 105 }, { n: 'Observatory', need: 'glass', y: [0, 0, 0, 10, 0], c: 230 }] },
    { id: 'forge', n: 'Forgeworks', y: CR, base: [0, 1, 0, 0, 0], need: 'smelt', col: '#e8863a', want: 'mines', d: 'Close to the ore, and to the trees.',
      rule: '+1 Craft for each mine, quarry, lumber camp or deep hall beside it, and +1 for a river.',
      b: [{ n: 'Smithy', need: 'smelt', y: [0, 2, 0, 0, 0], c: 40 }, { n: 'Foundry', need: 'iron', y: [0, 5, 0, 0, 0], c: 105 }, { n: 'Steamworks', need: 'steam', y: [0, 10, 0, 0, 0], c: 230 }] },
    { id: 'market', n: 'Lantern Market', y: EM, base: [0, 0, 1, 0, 0], need: 'barter', col: '#f2c33c', want: 'density', d: 'In the thick of it, where everyone walks past.',
      rule: '+1 Ember for each ward or hearth beside it, and +1 on a road to another city.',
      b: [{ n: 'Stalls', need: 'barter', y: [0, 0, 3, 0, 0], c: 40 }, { n: 'Counting House', need: 'ledger', y: [0, 0, 6, 0, 0], c: 100 }, { n: 'Grand Arcade', need: 'bank', y: [0, 0, 12, 0, 0], c: 220 }] },
    { id: 'song', n: "Singers' Court", y: SO, base: [0, 0, 0, 0, 1], need: 'chant', col: '#b680ea', want: 'beauty', d: 'Songs come easier with something lovely to look at.',
      rule: '+1 Song for each wild wood, river side, mountain or shore beside it, +2 for a wonder.',
      b: [{ n: 'Stage', need: 'chant', y: [0, 0, 0, 0, 2], c: 40 }, { n: 'Amphitheatre', need: 'fest', y: [0, 0, 0, 0, 5], c: 105 }, { n: 'Echo Hall', need: 'opera', y: [0, 0, 0, 0, 10], c: 230 }] },
    { id: 'garden', n: 'Hearth Gardens', y: FO, base: [1, 0, 0, 0, 0], need: 'water', col: '#6fc56b', want: 'water', warm: 1, d: 'Warm pools, fruit trees and somewhere to sit.',
      rule: 'Needs fresh water or coast beside it. +1 Food for each water side. +1 Warmth.',
      b: [{ n: 'Well Garden', need: 'water', y: [1, 0, 0, 0, 0], warm: 1, c: 45 }, { n: 'Bathhouse', need: 'clean', y: [3, 0, 0, 0, 0], warm: 2, c: 120 }, { n: 'Glasshouse', need: 'glassh', y: [6, 0, 0, 0, 0], warm: 3, c: 230 }] },
    { id: 'harbour', n: 'Harbour', y: EM, base: [1, 0, 1, 0, 0], need: 'ship', col: '#3fb6c9', want: 'sea', d: 'Built on the water, for the water.',
      rule: 'Goes on a coast tile beside the town. +1 Food and Ember for each sea resource, +1 Ember for each ward beside it. Builds ships.',
      b: [{ n: 'Docks', need: 'ship', y: [1, 0, 2, 0, 0], c: 45 }, { n: 'Shipyard', need: 'nav', y: [2, 3, 2, 0, 0], c: 120 }, { n: 'Seaport', need: 'bank', y: [4, 0, 8, 0, 0], c: 230 }] },
    { id: 'bastion', n: 'Bastion', y: CR, base: [0, 1, 0, 0, 0], need: 'mason', col: '#c4574b', want: 'high', d: 'A fort with a long view.',
      rule: 'Shoots at enemies two tiles away. +4 strength to the city, +2 more on a hill. Soldiers build faster.',
      b: [{ n: 'Muster Yard', need: 'mason', y: [0, 1, 0, 0, 0], def: 3, c: 45 }, { n: 'Barracks', need: 'powder', y: [0, 3, 0, 0, 0], def: 6, c: 110 }, { n: 'Citadel', need: 'steel', y: [0, 5, 0, 0, 0], def: 10, c: 210 }] },
    { id: 'beacon', n: 'Beacon', y: EM, base: [0, 0, 1, 0, 0], need: 'oil', col: '#ffdf8a', want: 'light', d: 'The Murk hates it. Everyone else sleeps better.',
      rule: 'Land within 2 tiles cannot be snuffed out at Night and beasts there are weaker. +1 Ember, +1 more on a hill.',
      b: [{ n: 'Watchfire', need: 'oil', y: [0, 0, 1, 0, 0], c: 45 }, { n: 'Lantern Tower', need: 'glass', y: [0, 0, 3, 1, 0], c: 115 }, { n: 'Sunspire', need: 'sunglass', y: [0, 0, 8, 2, 0], c: 230 }] },
  ];
  const WARDI = {}; WARDS.forEach((q, i) => { if (q) { WARDI[q.id] = i; q.i = i; } });
  const W_HEARTH = 9, W_WONDER = 10;

  /* ---------- buildings in the hearth itself ---------- */
  const BLDS = [
    { id: 'oven', n: 'Hearth Oven', need: 'sow', c: 34, y: [2, 0, 0, 0, 0], d: 'Bread for the whole street. +2 Food.' },
    { id: 'stone', n: 'Song Stone', need: 'chant', c: 32, y: [0, 0, 0, 0, 2], d: 'Everyone carves a line on it. +2 Song.' },
    { id: 'wall1', n: 'Palisade', need: 'dig', c: 36, wall: 50, d: 'City walls with 50 strength. The city can shoot back.' },
    { id: 'wall2', n: 'Stone Walls', need: 'mason', c: 90, wall: 100, pre: 'wall1', d: 'City walls with 100 strength.' },
    { id: 'wall3', n: 'Star Fort', need: 'steel', c: 190, wall: 170, pre: 'wall2', d: 'City walls with 170 strength.' },
    { id: 'council', n: 'Council House', need: 'ledger', c: 90, y: [0, 1, 1, 1, 1], slot: 1, d: '+1 of everything but Food, and room for one more ward.' },
    { id: 'granary', n: 'Great Granary', need: 'crop', c: 80, y: [3, 0, 0, 0, 0], d: '+3 Food, and half of what a growing city used is kept.' },
    { id: 'grid', n: 'Lamp Grid', need: 'spark', c: 200, y: [0, 4, 4, 4, 4], d: '+4 of everything but Food. The city burns nothing at Night.' },
  ];
  const BLDI = {}; BLDS.forEach(b => { BLDI[b.id] = b; });

  /* ---------- wonders: one of each in the world ---------- */
  const WONS = [
    { id: 'skystair', n: 'The Sky Stair', age: 0, need: 'dig', c: 130, on: 'hill', onT: 'A hill', y: [0, 0, 0, 3, 0], mods: { sight: 1 }, gives: { ins: 'star', n: 1 }, d: '+3 Lore. Every one of your cities and units sees one tile further. One Star Insight.' },
    { id: 'choir', n: 'The Stone Choir', age: 0, need: 'chant', c: 130, on: 'open', onT: 'Flat meadow or steppe', y: [0, 0, 0, 0, 3], gives: { trad: 1 }, d: '+3 Song. A Tradition at once.' },
    { id: 'weir', n: 'The Great Weir', age: 0, need: 'sow', c: 140, on: 'river', onT: 'Flat land by a river', y: [3, 2, 0, 0, 0], city: { riverF: 1 }, d: '+3 Food, +2 Craft. Farms by rivers in this city make 1 more Food.' },
    { id: 'lamps', n: 'Hall of a Thousand Lamps', age: 1, need: 'oil', c: 270, on: 'flat', onT: 'Flat land beside a Market or the hearth', beside: ['market', 'hearth'], y: [0, 0, 6, 0, 0], mods: { nightBurn: -40 }, d: '+6 Ember. All your cities burn 40% less at Night.' },
    { id: 'library', n: 'The Whispering Library', age: 1, need: 'paper', c: 280, on: 'woods', onT: 'Woods or rainwood, or beside them', y: [0, 0, 0, 5, 0], gives: { insAll: 1 }, d: '+5 Lore. One Insight of every kind.' },
    { id: 'warden', n: 'The Warden', age: 1, need: 'ship', c: 280, on: 'shore', onT: 'Land beside the coast', y: [0, 0, 5, 0, 0], mods: { routes: 2, mpSea: 1 }, d: '+5 Ember. Two more trade routes, and ships move one further.' },
    { id: 'orrery', n: 'The Clockwork Orrery', age: 2, need: 'glass', c: 520, on: 'any', onT: 'Any land beside a Lorehall', beside: ['lore'], y: [0, 0, 0, 8, 0], mods: { pL: 10 }, d: '+8 Lore, and 10% more Lore everywhere.' },
    { id: 'gardens', n: 'The Glass Gardens', age: 2, need: 'clean', c: 500, on: 'flat', onT: 'Flat land beside fresh water, or dunes', y: [6, 0, 0, 0, 2], mods: { warm: 2 }, d: '+6 Food, +2 Song, and +2 Warmth in every city.' },
    { id: 'bell', n: 'The Bell of Ages', age: 2, need: 'opera', c: 520, on: 'any', onT: "Any land beside a Singers' Court", beside: ['song'], y: [0, 0, 0, 0, 8], mods: { pS: 10, heal: 5 }, d: '+8 Song and 10% more Song everywhere. Your units heal faster.' },
    { id: 'spire', n: 'The Stormspire', age: 3, need: 'spark', c: 860, on: 'high', onT: 'A hill, or beside a mountain', y: [0, 15, 0, 0, 0], mods: { pC: 15 }, d: '+15 Craft, and 15% more Craft everywhere.' },
    { id: 'skyport', n: 'The Skyharbour', age: 3, need: 'sky', c: 860, on: 'flat', onT: 'Flat land', y: [0, 0, 15, 0, 0], mods: { routes: 3, pE: 10 }, d: '+15 Ember, 10% more Ember everywhere and three more trade routes.' },
    { id: 'bloom', n: 'The Everbloom', age: 3, need: 'glassh', c: 880, on: 'flat', onT: 'Flat land beside Hearth Gardens', beside: ['garden'], y: [5, 0, 0, 0, 12], mods: { fame: 20 }, d: '+5 Food, +12 Song, and your fame grows 20% faster.' },
  ];
  const WONI = {}; WONS.forEach((w, i) => { WONI[w.id] = i; w.i = i; });
  const LENS_C = 525, LENS_HOLD = 5;

  /* ---------- units. cl: foot, bow, horse, siege, ship, scout, civil, beast ---------- */
  const UNITS = {
    way: { n: 'Wayfinder', cl: 'scout', age: 0, str: 9, mp: 3, sight: 3, c: 24, up: 'outr', d: 'Fast and sharp-eyed. Finds ruins, villages and good land.' },
    outr: { n: 'Outrider', cl: 'scout', age: 2, str: 34, mp: 4, sight: 3, c: 90, need: 'nav', up: 'skyw', d: 'A scout on a quick horse.' },
    skyw: { n: 'Skywatch', cl: 'scout', age: 3, str: 48, mp: 6, sight: 4, c: 170, need: 'sky', fly: 1, d: 'A balloon with a brave crew. Ignores all terrain.' },
    torch: { n: 'Torchguard', cl: 'foot', age: 0, str: 20, mp: 2, sight: 2, c: 30, up: 'shield', d: 'Shield in one hand, fire in the other.' },
    shield: { n: 'Shieldsworn', cl: 'foot', age: 1, str: 35, mp: 2, sight: 2, c: 66, need: 'iron', res: 'iron', up: 'rifle', d: 'Iron, oak and a promise.' },
    rifle: { n: 'Rifleguard', cl: 'foot', age: 2, str: 53, mp: 2, sight: 2, c: 125, need: 'powder', up: 'sung', d: 'A steady line in long coats.' },
    sung: { n: 'Sunguard', cl: 'foot', age: 3, str: 74, mp: 3, sight: 2, c: 215, need: 'auto', res: 'sun', d: 'Armour that drinks daylight.' },
    bow: { n: 'Bowkeeper', cl: 'bow', age: 0, str: 12, rs: 21, rng: 2, mp: 2, sight: 2, c: 34, need: 'bow', up: 'longb', d: 'Weak up close, dangerous from behind a wall of friends.' },
    longb: { n: 'Longbow', cl: 'bow', age: 1, str: 24, rs: 37, rng: 2, mp: 2, sight: 2, c: 72, need: 'herald', up: 'fgun', d: 'Two tiles is nothing to these.' },
    fgun: { n: 'Field Gun', cl: 'bow', age: 2, str: 40, rs: 57, rng: 2, mp: 2, sight: 2, c: 135, need: 'powder', up: 'lensc', d: 'Loud, heavy and very convincing.' },
    lensc: { n: 'Lenscaster', cl: 'bow', age: 3, str: 56, rs: 79, rng: 3, mp: 2, sight: 3, c: 230, need: 'sunglass', d: 'Bends sunlight into a line and points it at the problem.' },
    rider: { n: 'Rider', cl: 'horse', age: 0, str: 25, mp: 4, sight: 2, c: 46, need: 'ride', res: 'horse', up: 'lancer', d: 'Strikes and is gone.' },
    lancer: { n: 'Lancer', cl: 'horse', age: 1, str: 42, mp: 4, sight: 2, c: 88, need: 'herald', res: 'horse', up: 'dragoon', d: 'Heavy horse with bright pennants.' },
    dragoon: { n: 'Dragoon', cl: 'horse', age: 2, str: 60, mp: 5, sight: 2, c: 160, need: 'steel', res: 'horse', up: 'strider', d: 'Sabre, carbine and speed.' },
    strider: { n: 'Strider', cl: 'horse', age: 3, str: 82, mp: 5, sight: 3, c: 260, need: 'auto', res: 'sun', d: 'A walking machine that steps over walls and rivers.' },
    thrower: { n: 'Stonethrower', cl: 'siege', age: 1, str: 14, rs: 24, city: 14, rng: 2, mp: 2, sight: 2, c: 85, need: 'mason', up: 'cannon', d: 'Made for walls: +14 against cities. Needs a turn to set up. Shares a tile with an army.' },
    cannon: { n: 'Cannon', cl: 'siege', age: 2, str: 26, rs: 42, city: 18, rng: 2, mp: 2, sight: 2, c: 150, need: 'powder', res: 'coal', up: 'sunl', d: 'No wall enjoys this: +18 against cities. Needs a turn to set up. Shares a tile with an army.' },
    sunl: { n: 'Sunlance', cl: 'siege', age: 3, str: 40, rs: 62, city: 22, rng: 3, mp: 2, sight: 2, c: 260, need: 'sunglass', res: 'sun', d: 'A great lens on wheels: +22 against cities. Needs a turn to set up. Shares a tile with an army.' },
    galley: { n: 'Galley', cl: 'ship', age: 0, str: 20, rs: 18, rng: 1, mp: 3, sight: 2, c: 40, need: 'raft', up: 'cog', d: 'Oars and a square sail. Keeps to the coast.' },
    cog: { n: 'Cog', cl: 'ship', age: 1, str: 34, rs: 32, rng: 2, mp: 4, sight: 3, c: 78, need: 'ship', ocean: 1, up: 'iprow', d: 'High sides and archers. Can cross the deep.' },
    iprow: { n: 'Ironprow', cl: 'ship', age: 2, str: 56, rs: 54, rng: 2, mp: 5, sight: 3, c: 150, need: 'steam', res: 'coal', ocean: 1, up: 'suns', d: 'Smoke, rivets and big guns.' },
    suns: { n: 'Sunship', cl: 'ship', age: 3, str: 78, rs: 76, rng: 3, mp: 6, sight: 3, c: 250, need: 'sunglass', ocean: 1, d: 'Runs on light. Never needs to come home.' },
    settler: { n: 'Wayfarers', cl: 'civil', age: 0, str: 0, mp: 2, sight: 2, c: 52, d: 'Families carrying a flame from the hearth. They found a new city.' },
    // one for each people, in place of the one named in rep
    weirg: { n: 'Weirguard', cl: 'foot', age: 1, str: 37, mp: 2, sight: 2, c: 66, need: 'iron', up: 'rifle', rep: 'shield', own: 0, d: 'Fights +7 beside a river and wades straight across. Needs no iron.' },
    delver: { n: 'Deepdelver', cl: 'foot', age: 1, str: 39, mp: 2, sight: 2, c: 68, need: 'iron', res: 'iron', up: 'rifle', rep: 'shield', own: 1, d: '+8 against cities and on hills and mountains.' },
    thorn: { n: 'Thornbow', cl: 'bow', age: 1, str: 28, rs: 40, rng: 2, mp: 3, sight: 3, c: 74, need: 'herald', up: 'fgun', rep: 'longb', own: 2, d: 'Woods never slow it, and it fights +6 from inside them.' },
    glance: { n: 'Glass Lancer', cl: 'horse', age: 1, str: 44, mp: 4, sight: 2, c: 88, need: 'herald', up: 'dragoon', rep: 'lancer', own: 3, d: 'Mirrored armour: +8 by Day. Needs no horses.' },
    storm: { n: 'Stormrunner', cl: 'ship', age: 0, str: 25, rs: 23, rng: 1, mp: 5, sight: 3, c: 42, need: 'raft', up: 'cog', rep: 'galley', own: 4, ocean: 1, d: 'Built for weather. Crosses the deep from the first Age.' },
    horizon: { n: 'Horizon Rider', cl: 'horse', age: 0, str: 27, rs: 20, rng: 1, mp: 5, sight: 3, c: 46, need: 'ride', up: 'lancer', rep: 'rider', own: 5, d: 'Shoots from the saddle and never stops moving. Needs no horses.' },
    // what comes out of the Murk
    hound: { n: 'Gloamhound', cl: 'beast', age: 0, str: 15, hp: 60, mp: 3, sight: 2, d: 'Runs in packs and hates lamps.' },
    horn: { n: 'Murkhorn', cl: 'beast', age: 1, str: 29, hp: 75, mp: 3, sight: 2, d: 'Lowers its head and does not slow down.' },
    shade: { n: 'Shade', cl: 'beast', age: 2, str: 49, hp: 85, mp: 3, sight: 2, d: 'A long coat of mist with nobody in it.' },
    colos: { n: 'Night Colossus', cl: 'beast', age: 3, str: 82, hp: 100, mp: 2, sight: 2, d: 'The Night, standing up.' },
  };
  for (const k in UNITS) UNITS[k].id = k;
  const BEASTS = ['hound', 'horn', 'shade', 'colos'];

  /* ---------- promotions: a choice of two each time a unit has learned enough ---------- */
  const PROMOS = {
    drill: { n: 'Drilled', d: '+4 when attacking', k: ['foot', 'horse'], atk: 4 },
    wallp: { n: 'Shield wall', d: '+5 when defending', k: ['foot'], def: 5 },
    woodp: { n: 'Rangers', d: '+5 in woods and hills, and no slower there', k: ['foot', 'scout', 'bow'], rough: 5 },
    cityp: { n: 'City breakers', d: '+7 against cities', k: ['foot', 'siege', 'horse'], city: 7 },
    aimp: { n: 'Steady aim', d: '+5 when shooting', k: ['bow', 'ship', 'siege'], shot: 5 },
    farp: { n: 'Fleet', d: '+1 movement', k: ['foot', 'horse', 'scout', 'ship'], mp: 1 },
    medp: { n: 'Healers', d: 'Heals 10 more each turn, and 5 for friends beside it', k: ['foot', 'scout', 'bow'], heal: 10 },
    lampp: { n: 'Lamp bearers', d: '+8 at Night, and the dark does not hurt it', k: ['foot', 'horse', 'bow', 'scout'], night: 8 },
    eyep: { n: 'Far sight', d: '+1 sight', k: ['scout', 'ship', 'bow'], sight: 1 },
    chasep: { n: 'Run down', d: '+6 against wounded enemies', k: ['horse', 'ship'], hurt: 6 },
  };
  const XPL = [0, 12, 30, 56, 90];

  /* ---------- discoveries: a star map in five constellations ---------- */
  const CONS = {
    hearth: { n: 'The Hearth', c: '#8fd45a', d: 'land, food and living well' },
    craft: { n: 'The Hammer', c: '#f39a45', d: 'making and building' },
    blade: { n: 'The Blade', c: '#f07c6a', d: 'soldiers and forts' },
    wave: { n: 'The Wave', c: '#4fd0c8', d: 'trade, ships and distance' },
    star: { n: 'The Star', c: '#8ab6ff', d: 'thought, song and light' },
  };
  const CONK = ['hearth', 'craft', 'blade', 'wave', 'star'];
  // x and y place each star on the map (x runs 0 to 100 through the Ages, y 0 to 100)
  const DISC = {
    fire: { n: 'Fire-keeping', age: 0, k: 'hearth', c: 0, req: [], x: 2, y: 50, d: 'You kept one flame alive in the dark. Everything starts here.' },
    sow: { n: 'Sowing', age: 0, k: 'hearth', c: 24, req: ['fire'], x: 8, y: 17, d: 'Farms and terraces make 1 more Food.', u: ['b:oven', 'x:weir'] },
    herd: { n: 'Herding', age: 0, k: 'hearth', c: 24, req: ['fire'], x: 14, y: 6, d: 'Herds and lodges make 1 more Food.', u: [] },
    dig: { n: 'Stonecutting', age: 0, k: 'craft', c: 26, req: ['fire'], x: 8, y: 34, d: 'Quarries and a first wall.', u: ['b:wall1', 'x:skystair'] },
    smelt: { n: 'Smelting', age: 0, k: 'craft', c: 40, req: ['dig'], x: 16, y: 30, d: 'Mines make 1 more Craft. You can see Iron.', u: ['w:forge'] },
    bow: { n: 'Bowcraft', age: 0, k: 'blade', c: 26, req: ['fire'], x: 9, y: 54, d: 'Fight from a distance.', u: ['u:bow'] },
    ride: { n: 'Riding', age: 0, k: 'blade', c: 42, req: ['bow', 'herd'], x: 18, y: 50, d: 'The world gets smaller.', u: ['u:rider'] },
    raft: { n: 'Rafting', age: 0, k: 'wave', c: 28, req: ['fire'], x: 9, y: 74, d: 'Families can work the coast, and land units can cross it.', u: ['u:galley'] },
    barter: { n: 'Barter', age: 0, k: 'wave', c: 38, req: ['raft'], x: 17, y: 70, d: 'Your first trade route.', u: ['w:market'] },
    star: { n: 'Star-watching', age: 0, k: 'star', c: 28, req: ['fire'], x: 8, y: 92, d: 'Somebody has to write all this down.', u: ['w:lore'] },
    chant: { n: 'Firesongs', age: 0, k: 'star', c: 34, req: ['star'], x: 17, y: 90, d: 'A people is the songs it keeps.', u: ['w:song', 'b:stone', 'x:choir'] },

    water: { n: 'Waterworks', age: 1, k: 'hearth', c: 96, req: ['sow'], x: 28, y: 14, d: 'Farms beside fresh water make 1 more Food.', u: ['w:garden'] },
    crop: { n: 'Crop Turning', age: 1, k: 'hearth', c: 108, req: ['sow', 'herd'], x: 36, y: 5, d: 'Every farm with two farms beside it makes 1 more Food.', u: ['b:granary'] },
    fest: { n: 'Festivals', age: 1, k: 'hearth', c: 124, req: ['water', 'chant'], x: 42, y: 20, d: 'A Warmth in every city. Commons make 1 more Song.', u: ['wb:song'] },
    iron: { n: 'Ironwork', age: 1, k: 'craft', c: 112, req: ['smelt'], x: 27, y: 32, d: 'Lumber camps make 1 more Craft.', u: ['u:shield', 'wb:forge'] },
    mason: { n: 'Master Masons', age: 1, k: 'craft', c: 116, req: ['dig', 'smelt'], x: 36, y: 38, d: 'Quarries make 2 more Craft. You can see Blackstone.', u: ['w:bastion', 'b:wall2', 'u:thrower'] },
    herald: { n: 'Heraldry', age: 1, k: 'blade', c: 128, req: ['ride', 'iron'], x: 35, y: 54, d: 'Banners, pennants and the longbow.', u: ['u:lancer', 'u:longb'] },
    ship: { n: 'Shipwrights', age: 1, k: 'wave', c: 114, req: ['raft'], x: 28, y: 76, d: 'Land units can cross the deep. Boats make 1 more Food.', u: ['w:harbour', 'u:cog', 'x:warden'] },
    ledger: { n: 'Ledgers', age: 1, k: 'wave', c: 122, req: ['barter'], x: 37, y: 68, d: 'One more trade route.', u: ['wb:market', 'b:council'] },
    oil: { n: 'Lamp Oil', age: 1, k: 'star', c: 94, req: ['star', 'barter'], x: 27, y: 88, d: 'Cities burn a quarter less at Night.', u: ['w:beacon', 'x:lamps'] },
    paper: { n: 'Paper', age: 1, k: 'star', c: 120, req: ['star', 'chant'], x: 37, y: 95, d: 'Diggings and songgroves make 1 more Lore.', u: ['wb:lore', 'x:library'] },

    clean: { n: 'Clean Water', age: 2, k: 'hearth', c: 270, req: ['water'], x: 53, y: 8, d: 'Cities grow 10% faster.', u: ['wb:garden', 'x:gardens'] },
    opera: { n: 'Great Stages', age: 2, k: 'hearth', c: 300, req: ['fest', 'press'], x: 64, y: 17, d: 'Songs that fill a square.', u: ['wb:song', 'x:bell'] },
    steam: { n: 'Steam', age: 2, k: 'craft', c: 316, req: ['iron', 'mason'], x: 54, y: 30, d: 'Mines make 1 more Craft.', u: ['wb:forge', 'u:iprow'] },
    rails: { n: 'Iron Roads', age: 2, k: 'craft', c: 330, req: ['steam'], x: 65, y: 34, d: 'Roads are twice as fast, and trade routes pay 2 more Ember.', u: [] },
    powder: { n: 'Blast Powder', age: 2, k: 'blade', c: 284, req: ['herald'], x: 53, y: 52, d: 'The end of bows.', u: ['u:rifle', 'u:fgun', 'u:cannon', 'wb:bastion'] },
    steel: { n: 'Steel', age: 2, k: 'blade', c: 326, req: ['powder', 'steam'], x: 65, y: 50, d: 'Wards and wonders cost 10% less.', u: ['u:dragoon', 'b:wall3', 'wb:bastion'] },
    nav: { n: 'Deep Charts', age: 2, k: 'wave', c: 268, req: ['ship'], x: 53, y: 78, d: 'Units at sea move 1 further. Ocean boats make 1 more Ember.', u: ['wb:harbour', 'u:outr'] },
    bank: { n: 'Banking', age: 2, k: 'wave', c: 306, req: ['ledger'], x: 64, y: 68, d: '1 Ember a turn for every 40 you have saved, up to 20.', u: ['wb:market', 'wb:harbour'] },
    glass: { n: 'Ground Glass', age: 2, k: 'star', c: 288, req: ['paper', 'oil'], x: 54, y: 92, d: 'Units and cities see 1 further. You can see Sunstone.', u: ['wb:lore', 'wb:beacon', 'x:orrery'] },
    press: { n: 'Printing', age: 2, k: 'star', c: 272, req: ['paper'], x: 63, y: 84, d: 'Lorehalls make 2 more Lore, and an Insight pays 60% instead of half.', u: [] },

    glassh: { n: 'Glasshouses', age: 3, k: 'hearth', c: 560, req: ['clean'], x: 79, y: 6, d: 'Farms make 1 more Food.', u: ['wb:garden', 'x:bloom'] },
    heal: { n: 'Healing Arts', age: 3, k: 'hearth', c: 550, req: ['clean', 'opera'], x: 88, y: 14, d: '+1 Warmth everywhere. Units heal 10 more. Cities grow 10% faster.', u: [] },
    spark: { n: 'Stormpower', age: 3, k: 'craft', c: 560, req: ['steam'], x: 78, y: 28, d: 'The third building in every ward makes a quarter more.', u: ['b:grid', 'x:spire'] },
    charter: { n: 'Common Charter', age: 3, k: 'craft', c: 570, req: ['rails', 'opera'], x: 88, y: 32, d: 'Room for one more ward in every city. Changing your Creed is free.', u: [] },
    auto: { n: 'Automata', age: 3, k: 'blade', c: 610, req: ['steel', 'spark'], x: 81, y: 50, d: 'The machines stand up.', u: ['u:sung', 'u:strider'] },
    sky: { n: 'Skyships', age: 3, k: 'wave', c: 570, req: ['nav', 'bank'], x: 79, y: 68, d: 'One more trade route.', u: ['u:skyw', 'x:skyport'] },
    voice: { n: 'Far Voices', age: 3, k: 'wave', c: 580, req: ['bank', 'press'], x: 88, y: 74, d: '15% more Song and Ember. You can see every capital.', u: [] },
    sunglass: { n: 'Sunglass', age: 3, k: 'star', c: 590, req: ['glass'], x: 78, y: 92, d: 'Sunmirrors make 3 more Ember.', u: ['wb:beacon', 'u:lensc', 'u:sunl', 'u:suns'] },
    prism: { n: 'Prism Theory', age: 3, k: 'star', c: 640, req: ['sunglass', 'press'], x: 88, y: 88, d: '12% more Lore.', u: [] },
    lens: { n: 'The Great Lens', age: 3, k: 'star', c: 860, req: ['prism', 'spark'], x: 97, y: 54, d: 'You know how to bring the dawn back for good. Build the Lens in three stages, then hold it for five turns.', u: ['p:lens'] },
  };
  // later Ages cost more than the plain numbers above, to keep to about ten discoveries an Age
  for (const k in DISC) { DISC[k].id = k; DISC[k].c = Math.round(DISC[k].c * [1, 1.3, 1.7, 1.9][DISC[k].age]); }
  const DISK = Object.keys(DISC);

  /* ---------- deeds: things done out in the world that give an Insight ---------- */
  const DEEDS = [
    { id: 'coast', k: 'wave', n: 'Salt in the air', d: 'Found a city by the sea' },
    { id: 'river', k: 'hearth', n: 'Sweet water', d: 'Found a city on a river' },
    { id: 'farms', k: 'hearth', n: 'Full tables', d: 'Have 4 farms or terraces' },
    { id: 'mines', k: 'craft', n: 'Deep holes', d: 'Have 3 mines or quarries' },
    { id: 'hollow', k: 'blade', n: 'Light the pit', d: 'Clear a Murk hollow' },
    { id: 'meet', k: 'wave', n: 'Another fire', d: 'Meet another people' },
    { id: 'natw', k: 'star', n: 'Look at that', d: 'Find a natural wonder' },
    { id: 'natw3', k: 'star', n: 'Three marvels', d: 'Find 3 natural wonders' },
    { id: 'ruins', k: 'star', n: 'Old lanterns', d: 'Search 3 ruins' },
    { id: 'grove', k: 'hearth', n: 'Leave it be', d: 'Have 3 songgroves' },
    { id: 'plaza', k: 'craft', n: 'Where three meet', d: 'Make your first Plaza' },
    { id: 'plaza4', k: 'craft', n: 'A proper town', d: 'Have 4 Plazas' },
    { id: 'wins', k: 'blade', n: 'Stand fast', d: 'Win 5 fights' },
    { id: 'vet', k: 'blade', n: 'Old soldiers', d: 'Promote a unit twice' },
    { id: 'night', k: 'blade', n: 'Nobody slept', d: 'End a Night with no land snuffed out' },
    { id: 'lux', k: 'wave', n: 'Nice things', d: 'Have 3 different luxuries' },
    { id: 'routes', k: 'wave', n: 'Busy roads', d: 'Run 3 trade routes' },
    { id: 'friend', k: 'wave', n: 'Good neighbours', d: 'Become a close friend of a village' },
    { id: 'wonder', k: 'craft', n: 'They said we could not', d: 'Finish a wonder' },
    { id: 'big', k: 'hearth', n: 'Crowded streets', d: 'Have a city of 8 families' },
    { id: 'cities', k: 'hearth', n: 'Many hearths', d: 'Have 5 cities' },
    { id: 'seen', k: 'star', n: 'Wide world', d: 'Discover 350 tiles' },
    { id: 'ward3', k: 'craft', n: 'Room to work', d: 'Have 3 wards in one city' },
    { id: 'pact', k: 'star', n: 'Shared light', d: 'Make a Pact of Light' },
  ];

  /* ---------- traditions: three cards each time your Song fills its measure ----------
     Everything a tradition, creed, people or wonder changes is a number in a list of modifiers that the rules add up. */
  const TRADS = [
    { id: 'harvest', n: 'Harvest Home', s: 'hearth', d: 'Farms and terraces +1 Food', m: { farm0: 1, terrace0: 1 } },
    { id: 'table', n: 'Open Table', s: 'hearth', d: 'Cities grow 12% faster', m: { grow: 12 } },
    { id: 'cradle', n: 'Cradle Songs', s: 'hearth', d: '+2 Food in every hearth', m: { cen0: 2 } },
    { id: 'warmst', n: 'Warm Stones', s: 'hearth', d: '+1 Warmth in every city', m: { warm: 1 } },
    { id: 'pioneer', n: 'New Hearths', s: 'hearth', d: 'Wayfarers cost 30% less and new cities start with 2 families', m: { settle: -30, newpop: 1 } },
    { id: 'wide', n: 'Many Fires', s: 'hearth', d: 'Keep 2 more cities without losing Warmth', m: { cap: 2 } },
    { id: 'hands', n: 'Many Hands', s: 'craft', d: '+2 Craft in every hearth', m: { cen1: 2 } },
    { id: 'pit', n: 'Pit Shanties', s: 'craft', d: 'Mines, quarries and lumber camps +1 Craft', m: { mine1: 1, quarry1: 1, lumber1: 1 } },
    { id: 'plan', n: 'Town Plans', s: 'craft', d: 'Wards cost 25% less', m: { wardC: -25 } },
    { id: 'guildm', n: 'Guild Marks', s: 'craft', d: 'Buildings cost 20% less', m: { bldC: -20 } },
    { id: 'monu', n: 'Built to Last', s: 'craft', d: 'Wonders cost 20% less', m: { wonC: -20 } },
    { id: 'square', n: 'Market Square', s: 'craft', d: 'Every Plaza +1 Ember and +1 Craft', m: { plaza2: 1, plaza1: 1 } },
    { id: 'oath', n: 'Oath of Iron', s: 'blade', d: 'Your units fight +3', m: { str: 3 } },
    { id: 'home', n: 'Hold the Gate', s: 'blade', d: '+5 strength in your own land', m: { strHome: 5 } },
    { id: 'levy', n: 'Quick Muster', s: 'blade', d: 'Units cost 20% less', m: { unitC: -20 } },
    { id: 'vigil', n: 'The Long Vigil', s: 'blade', d: '+6 against the Murk, and twice the reward for hollows', m: { strBeast: 6, hollow: 100 } },
    { id: 'spoils', n: 'Victory Songs', s: 'blade', d: 'Winning a fight gives Song and Ember', m: { spoils: 1 } },
    { id: 'march', n: 'Marching Rhythm', s: 'blade', d: 'Foot soldiers +1 movement', m: { mpFoot: 1 } },
    { id: 'roads', n: 'Open Roads', s: 'wave', d: 'One more trade route, and routes pay 2 more', m: { routes: 1, routeE: 2 } },
    { id: 'thrift', n: 'Trimmed Wicks', s: 'wave', d: 'Cities burn 25% less at Night', m: { nightBurn: -25 } },
    { id: 'toll', n: 'Way Tolls', s: 'wave', d: 'Wayhouses, mirrors and orchards +1 Ember', m: { way2: 1, mirror2: 1, orchard2: 1 } },
    { id: 'tide', n: 'Tide Songs', s: 'wave', d: 'Boats and salt pans +1 Food', m: { boats0: 1, salt0: 1 } },
    { id: 'guest', n: 'Guest Right', s: 'wave', d: 'Gifts please villages and leaders half again as much', m: { gift: 50 } },
    { id: 'askwhy', n: 'Ask Why', s: 'star', d: '+2 Lore in every hearth', m: { cen3: 2 } },
    { id: 'silence', n: 'Listening', s: 'star', d: 'Songgroves and commons +1 Song', m: { grove4: 1, green4: 1 } },
    { id: 'tales', n: "Diggers' Tales", s: 'star', d: 'Diggings and lookouts +1 Lore', m: { digs3: 1, look3: 1 } },
    { id: 'lantern', n: 'Lantern Walk', s: 'star', d: 'Every Plaza +1 Song and +1 Lore', m: { plaza4: 1, plaza3: 1 } },
    { id: 'saga', n: 'The Long Saga', s: 'star', d: 'Your fame grows 15% faster', m: { fame: 15 } },
    { id: 'choice', n: 'Every Voice', s: 'star', d: 'One more card to choose from each time', m: { draw: 1 } },
    { id: 'apprent', n: 'Apprentices', s: 'star', d: 'Ward buildings +1 of what they make', m: { bld1: 1 } },
  ];
  const TRADI = {}; TRADS.forEach((t, i) => { TRADI[t.id] = i; t.i = i; });

  /* ---------- creeds: how a realm is led ---------- */
  const CREEDS = {
    kin: { n: 'Kinship', age: 0, d: 'Everyone knows everyone. No bonuses, no arguments.', m: {}, ic: 'food' },
    crown: { n: 'The Crown', age: 1, d: 'Units cost 15% less and fight +3 in your own land. Keep 2 more cities.', m: { unitC: -15, strHome: 3, cap: 2 }, ic: 'crown' },
    guild: { n: 'Guild Circle', age: 1, d: '8% more Craft. Wards and buildings cost 10% less.', m: { pC: 8, wardC: -10, bldC: -10 }, ic: 'craft' },
    moot: { n: 'Song Moot', age: 1, d: '12% more Song, and one more Tradition card to choose from.', m: { pS: 12, draw: 1 }, ic: 'song' },
    marshal: { n: 'Iron Marshal', age: 2, d: 'Units fight +4 and cost 20% less. 5% less Lore.', m: { str: 4, unitC: -20, pL: -5 }, ic: 'sword' },
    free: { n: 'Free Cities', age: 2, d: '12% more Ember, one more trade route, and Plazas make 1 more Ember.', m: { pE: 12, routes: 1, plaza2: 1 }, ic: 'ember' },
    college: { n: 'High College', age: 2, d: '12% more Lore. An Insight pays 15% more.', m: { pL: 12, insight: 15 }, ic: 'lore' },
    legion: { n: 'Everflame Legion', age: 3, d: 'Units fight +7 and heal 10 more.', m: { str: 7, heal: 10 }, ic: 'sword' },
    compact: { n: 'Dawn Compact', age: 3, d: '+2 Warmth everywhere, 12% more Song and Ember.', m: { warm: 2, pS: 12, pE: 12 }, ic: 'warm' },
    works: { n: 'Great Works', age: 3, d: '15% more Craft. Wonders and the Lens cost 15% less.', m: { pC: 15, wonC: -15 }, ic: 'wonder' },
  };
  for (const k in CREEDS) CREEDS[k].id = k;

  /* ---------- gifts of the Dawn ---------- */
  const GIFTS = [
    { id: 'family', n: 'A new family', d: 'Two of your cities grow at once.', ic: 'food' },
    { id: 'cache', n: 'The buried cache', d: 'A pile of Ember, more each Age.', ic: 'ember' },
    { id: 'wise', n: 'Two Insights', d: 'Two Insights of the kinds you have least of.', ic: 'lore' },
    { id: 'songs', n: 'Night songs', d: 'A Tradition at once.', ic: 'song' },
    { id: 'squad', n: 'Volunteers', d: 'Your best foot soldiers, already seasoned, at your capital.', ic: 'sword' },
    { id: 'wagons', n: 'The road calls', d: 'Free Wayfarers at your capital.', ic: 'flag' },
    { id: 'hands', n: 'All together now', d: 'Half of what each city is building is done for free.', ic: 'craft' },
    { id: 'charts', n: 'Charts of the new land', d: 'The newly opened land near you is revealed.', ic: 'eye' },
    { id: 'mend', n: 'Everyone home safe', d: 'All your units heal fully and learn from the Night.', ic: 'heart' },
  ];

  /* ---------- the six peoples ---------- */
  const FACS = [
    { id: 'velmar', n: 'Riverborn', of: 'Velmar', full: 'Riverborn of Velmar', c: '#2fb8b0', c2: '#e9f4ea', leader: 'Oressa Vane', title: 'the Weir Queen', style: 'timber',
      m: { riverF: 1, riverE: 1, riverRoad: 1 }, unit: 'weirg', start: 'river', ab: 'Water Roads', abd: 'Rivers never slow your units. Every worked tile on a river makes 1 more Food and 1 more Ember.',
      love: 'trade', hate: 'oath', t: { war: .25, trade: .95, grow: .6, lore: .5, song: .55 }, lv: 'realms that trade', ht: 'broken promises', voice: 'calm' },
    { id: 'korrund', n: 'Stonefolk', of: 'Korrund', full: 'Stonefolk of Korrund', c: '#d8772f', c2: '#3a3430', leader: 'Hadrun Deepdelver', title: 'Keeper of the Under-hall', style: 'stone',
      m: { mount: 1, hillC: 1 }, unit: 'delver', start: 'hill', ab: 'Deep Halls', abd: 'Your units cross mountains, and families can live inside them. Hill mines make 1 more Craft.',
      love: 'hunter', hate: 'lazy', t: { war: .5, trade: .45, grow: .45, lore: .35, song: .4 }, lv: 'realms that fight the Murk', ht: 'realms that leave it to others', voice: 'gruff' },
    { id: 'wynmere', n: 'Greenward', of: 'Wynmere', full: 'Greenward of Wynmere', c: '#4fa845', c2: '#f3e3a6', leader: 'Old Thornwick', title: 'who remembers the first tree', style: 'timber',
      m: { grove4: 1, grove0: 1, strWood: 4 }, unit: 'thorn', start: 'woods', ab: 'Living Wood', abd: 'Songgroves make 1 more Song and Food. Your units fight +4 in woods.',
      love: 'wild', hate: 'axe', t: { war: .25, trade: .5, grow: .45, lore: .5, song: .9 }, lv: 'realms that leave woods standing', ht: 'realms that cut them down', voice: 'slow' },
    { id: 'cindara', n: 'Glassmakers', of: 'Cindara', full: 'Glassmakers of Cindara', c: '#a35ce0', c2: '#ffe0a3', leader: 'Azha Cinder', title: 'First Lens of Cindara', style: 'clay',
      m: { duneF: 2, duneE: 1, duneL: 1, lensC: -25 }, unit: 'glance', start: 'dune', ab: 'Sand and Light', abd: 'Every worked dune makes 2 more Food, 1 more Ember and 1 more Lore. The Great Lens costs a quarter less.',
      love: 'wise', hate: 'dim', t: { war: .35, trade: .6, grow: .5, lore: .95, song: .5 }, lv: 'realms full of Lore', ht: 'realms that stop asking questions', voice: 'quick' },
    { id: 'merrow', n: 'Tidewalkers', of: 'Merrow', full: 'Tidewalkers of Merrow', c: '#3f78e6', c2: '#ffffff', leader: 'Captain Juno Salt', title: 'of the longest log-book', style: 'clay',
      m: { coastF: 1, coastC: 1, afloat: 1, harbC: -50, harbL: 4 }, unit: 'storm', start: 'coast', ab: 'Born Afloat', abd: 'Your units cross water from the start. Boats make 1 more Food and Craft. Harbours cost half and make 4 more Lore.',
      love: 'explorer', hate: 'shut', t: { war: .4, trade: .75, grow: .75, lore: .65, song: .5 }, lv: 'explorers', ht: 'realms that never leave home', voice: 'bright' },
    { id: 'tessk', n: 'Windriders', of: 'Tessk', full: 'Windriders of Tessk', c: '#e3b51f', c2: '#7a2f1c', leader: 'Khessa Longgrass', title: 'who has never slept indoors', style: 'timber',
      m: { mpHorse: 1, steppeF: 1, herdC: 1, herdS: 1 }, unit: 'horizon', start: 'steppe', ab: 'Endless Grass', abd: 'Every worked steppe makes 1 more Food. Herds make 1 more Craft and Song. Riders move 1 further.',
      love: 'strong', hate: 'crowd', t: { war: .85, trade: .4, grow: .7, lore: .42, song: .45 }, lv: 'realms with strong armies', ht: 'cities crowding her land', voice: 'bold' },
  ];
  const MURK = 99;

  /* ---------- villages ---------- */
  const VILK = [
    { id: 'mill', n: 'Millers', y: FO, d: 'Friends get Food in every city.' },
    { id: 'smith', n: 'Smiths', y: CR, d: 'Friends get Craft in every city.' },
    { id: 'trade', n: 'Peddlers', y: EM, d: 'Friends get Ember.' },
    { id: 'sage', n: 'Star readers', y: LO, d: 'Friends get Lore.' },
    { id: 'bard', n: 'Fiddlers', y: SO, d: 'Friends get Song.' },
  ];

  /* ---------- how long and how hard ---------- */
  const SPEEDS = [{ n: 'Quick', day: 12, night: 3, k: .62, d: 'about 25 minutes' }, { n: 'Standard', day: 20, night: 5, k: 1, d: 'about an hour' }, { n: 'Epic', day: 30, night: 6, k: 1.45, d: 'an evening' }];
  const SIZES = [{ n: 'Small', w: 40, h: 26, p: 3 }, { n: 'Standard', w: 48, h: 30, p: 4 }, { n: 'Large', w: 58, h: 36, p: 6 }];
  const LEVELS = [
    { n: 'Story', d: 'Rivals are easygoing and Nights are gentle.', ai: .8, me: 1.15, beast: -6, night: .7 },
    { n: 'Fair', d: 'Everyone plays by the same rules.', ai: 1, me: 1, beast: 0, night: 1 },
    { n: 'Hard', d: 'Rivals work faster than you do.', ai: 1.22, me: 1, beast: 3, night: 1.15 },
    { n: 'Longest Night', d: 'Rivals are far ahead of you, and the dark is worse.', ai: 1.5, me: 1, beast: 6, night: 1.35 },
  ];
  const WORLDS = [{ id: 'heart', n: 'Heartland', d: 'One great land with inland seas.' }, { id: 'twin', n: 'Two Shores', d: 'Two lands and an ocean between.' }, { id: 'isles', n: 'Isles', d: 'Many islands. Ships matter early.' }, { id: 'lakes', n: 'Thousand Lakes', d: 'Green land broken by water.' }];
