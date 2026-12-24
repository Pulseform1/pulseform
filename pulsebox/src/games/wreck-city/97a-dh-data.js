  /* ================= DEAD HIGHWAY: the data =================
     The third mode: a rolling fortress on an endless highway. Everything here is plain data (the fortress tiers, the
     expansions, the equipment, the zombie kinds, the highway environments, the cosmetics, the milestones and the
     achievements); 97b-dh-core.js owns the save and the rules, 97c the 3D world, 97d the driving and the fighting,
     97e the screens. Gears are this mode's own currency: earned only here, spent only here. */
  const DH_CS = 2;   // one construction cell, in world units

  /* ---------- the ten fortress tiers: each raises the caps on the expansions and the equipment slots ---------- */
  // lvl: the highest completed level needed; cost: gears; mw/ml: the main deck's widest and longest; slots: equipment pieces
  // that can be placed; front/rear/side/sec/wheel/armor/cabin/deco: the highest level each expansion may reach
  const DH_TIERS = [
    { n: 'Scrap Runner', lvl: 0, cost: 0, mw: 6, ml: 10, slots: 4, front: 1, rear: 1, side: 1, sec: 0, wheel: 2, armor: 3, cabin: 2, deco: 2, d: 'A salvaged chassis, a cab and a prayer.' },
    { n: 'Road Survivor', lvl: 2, cost: 250, mw: 6, ml: 12, slots: 6, front: 2, rear: 1, side: 1, sec: 0, wheel: 2, armor: 4, cabin: 2, deco: 3, d: 'Wider, braced, and a little more honest about its rust.' },
    { n: 'Wasteland Hauler', lvl: 4, cost: 700, mw: 8, ml: 12, slots: 8, front: 2, rear: 2, side: 2, sec: 0, wheel: 3, armor: 5, cabin: 3, deco: 4, d: 'A real industrial platform with side sponsons.' },
    { n: 'Iron Convoy', lvl: 7, cost: 1600, mw: 8, ml: 14, slots: 11, front: 3, rear: 2, side: 2, sec: 1, wheel: 3, armor: 6, cabin: 3, deco: 5, d: 'Tows its first trailer section.' },
    { n: 'Rolling Stronghold', lvl: 10, cost: 3200, mw: 10, ml: 16, slots: 14, front: 3, rear: 3, side: 2, sec: 1, wheel: 4, armor: 7, cabin: 4, deco: 6, d: 'A fortress that happens to have wheels.' },
    { n: 'Steel Behemoth', lvl: 15, cost: 6000, mw: 10, ml: 18, slots: 18, front: 4, rear: 3, side: 3, sec: 2, wheel: 4, armor: 8, cabin: 4, deco: 7, d: 'An enormous industrial landship.' },
    { n: 'Wasteland Titan', lvl: 20, cost: 10500, mw: 12, ml: 20, slots: 22, front: 4, rear: 4, side: 3, sec: 2, wheel: 5, armor: 9, cabin: 5, deco: 8, d: 'Multi-section and taller than the overpasses.' },
    { n: 'Iron Colossus', lvl: 30, cost: 17000, mw: 12, ml: 22, slots: 27, front: 5, rear: 4, side: 4, sec: 3, wheel: 5, armor: 10, cabin: 5, deco: 9, d: 'A rolling compound of steel and smoke.' },
    { n: 'Highway Leviathan', lvl: 40, cost: 26000, mw: 14, ml: 24, slots: 32, front: 5, rear: 5, side: 4, sec: 3, wheel: 6, armor: 11, cabin: 6, deco: 10, d: 'The road shakes when it passes.' },
    { n: 'Apocalypse Monarch', lvl: 50, cost: 40000, mw: 14, ml: 26, slots: 40, front: 6, rear: 5, side: 5, sec: 4, wheel: 6, armor: 12, cabin: 6, deco: 10, d: 'A whole survival compound rolling down the highway.' },
  ];

  /* ---------- the expansions: each level visibly changes the fortress ---------- */
  // cap(t): the tier's limit; c: the price of the next level (from level l); fx: what it does, in words
  const DH_EXP = [
    { id: 'wid', n: 'Wider Deck', ic: 'wid', cap: t => (t.mw - 4) / 2, c: l => Math.round(140 * Math.pow(2.05, l)), fx: '+2 columns of deck across the whole fortress' },
    { id: 'len', n: 'Longer Deck', ic: 'len', cap: t => (t.ml - 6) / 2, c: l => Math.round(100 * Math.pow(1.85, l)), fx: '+2 rows of deck' },
    { id: 'front', n: 'Front Platform', ic: 'front', cap: t => t.front, c: l => Math.round(180 * Math.pow(2, l)), fx: 'A prow row ahead of the cab, and a heavier plow' },
    { id: 'rear', n: 'Rear Platform', ic: 'rear', cap: t => t.rear, c: l => Math.round(150 * Math.pow(2, l)), fx: 'A row of deck hanging off the back' },
    { id: 'side', n: 'Side Sponsons', ic: 'side', cap: t => t.side, c: l => Math.round(380 * Math.pow(2.1, l)), fx: 'Equipment platforms bolted to both flanks' },
    { id: 'sec', n: 'Trailer Section', ic: 'sec', cap: t => t.sec, c: l => Math.round(1200 * Math.pow(2.3, l)), fx: 'A whole new 6-row section towed behind' },
    { id: 'wheel', n: 'Bigger Wheels', ic: 'wheel', cap: t => t.wheel, c: l => Math.round(120 * Math.pow(1.9, l)), fx: '+5% speed, +10% condition, harder ramming' },
    { id: 'armor', n: 'Hull Armor', ic: 'armor', cap: t => t.armor, c: l => Math.round(90 * Math.pow(1.7, l)), fx: '+12% condition, -3% damage taken, more plates' },
    { id: 'cabin', n: 'Cabin Rebuild', ic: 'cabin', cap: t => t.cabin - 1, c: l => Math.round(260 * Math.pow(2.2, l)), fx: 'A bigger cab and faster self-repair' },
    { id: 'deco', n: 'Industrial Dressing', ic: 'deco', cap: t => t.deco, c: l => Math.round(70 * Math.pow(1.6, l)), fx: 'Smokestacks, pipes, antennas, cranes and lamps (looks only)' },
  ];
  const DH_EBY = {}; for (const e of DH_EXP) DH_EBY[e.id] = e;

  /* ---------- the equipment: salvaged, arcade, five levels each ---------- */
  // w x l: footprint in cells (turned a quarter: l x w); c: price; lv: the level that unlocks it; tier: the tier it needs.
  // k: how it works; rng/dmg/rate etc. at level 1 (each level: +g of each stat). dir: it fires the way it faces.
  const DH_EQ = [
    { id: 'plink', n: 'Scrap Plinker', cat: 'turret', w: 1, l: 1, c: 60, lv: 0, tier: 0, k: 'bolt', rng: 24, dmg: 7, rate: 2.2, g: .28, d: 'A pipe on a swivel. Plinks at anything that gets close.' },
    { id: 'plate', n: 'Plate Stack', cat: 'armor', w: 1, l: 1, c: 110, lv: 0, tier: 0, k: 'armor', hp: 30, red: .02, g: .3, d: 'Bolted scrap plating: more condition, less damage.' },
    { id: 'patch', n: 'Patch Rig', cat: 'repair', w: 1, l: 1, c: 200, lv: 0, tier: 0, k: 'repair', hps: 1.2, g: .35, d: 'A welder on a robot arm. Fixes the hull while you drive.' },
    { id: 'bolt', n: 'Bolt Thrower', cat: 'turret', w: 1, l: 1, c: 220, lv: 0, tier: 0, k: 'bolt', rng: 34, dmg: 16, rate: 1.3, pierce: 2, g: .3, d: 'Fires rebar bolts that punch through two zombies.' },
    { id: 'spout', n: 'Furnace Spout', cat: 'flame', w: 1, l: 2, c: 320, lv: 0, tier: 0, k: 'flame', rng: 13, dps: 28, g: .32, d: 'A boiler pipe on a swivel that breathes fire at anything close.' },
    { id: 'magnet', n: 'Gear Magnet', cat: 'gear', w: 1, l: 1, c: 380, lv: 0, tier: 0, k: 'gear', pct: .1, g: .5, d: 'Pulls in loose parts: more gears from every zombie.' },
    { id: 'rattle', n: 'Rattle Tower', cat: 'rotary', w: 2, l: 2, c: 480, lv: 0, tier: 0, k: 'bolt', rng: 30, dmg: 5, rate: 8, g: .28, d: 'A rotary blaster tower that never stops spinning.' },
    { id: 'thump', n: 'Thump Coil', cat: 'pulse', w: 2, l: 2, c: 680, lv: 2, tier: 0, k: 'pulse', rng: 15, dmg: 26, rate: .55, g: .3, d: 'A big spring coil: a shockwave that knocks the dead flat.' },
    { id: 'dome', n: 'Junk Dome', cat: 'shield', w: 2, l: 2, c: 850, lv: 3, tier: 0, k: 'shield', sh: 60, rg: 6, g: .35, d: 'A cage of car doors and humming wire: soaks hits first.' },
    { id: 'rocket', n: 'Bottle Rocket Rack', cat: 'turret', w: 2, l: 1, c: 1000, lv: 2, tier: 0, k: 'rocket', rng: 46, dmg: 30, rate: .7, rad: 5, g: .3, d: 'Fizzing rockets that home in and pop in a cloud of confetti.' },
    { id: 'wasp', n: 'Scrap Wasp Hive', cat: 'drone', w: 2, l: 1, c: 1200, lv: 3, tier: 0, k: 'drone', n2: 2, rng: 44, dmg: 9, rate: 2, g: .3, d: 'Little propeller drones that buzz out and back.' },
    { id: 'grind', n: 'Gatling Grinder', cat: 'rotary', w: 2, l: 2, c: 1500, lv: 5, tier: 0, k: 'bolt', rng: 34, dmg: 9, rate: 11, g: .28, d: 'Six barrels of salvaged fury on a crane bearing.' },
    { id: 'mortar', n: 'Mortar Kettle', cat: 'experimental', w: 2, l: 2, c: 1900, lv: 6, tier: 0, k: 'mortar', rng: 58, dmg: 44, rate: .42, rad: 7, g: .3, d: 'Lobs a whistling kettle far down the road.' },
    { id: 'arc', n: 'Arc Lantern', cat: 'experimental', w: 2, l: 2, c: 2600, lv: 8, tier: 0, k: 'arc', rng: 24, dmg: 30, rate: 1.1, chain: 4, g: .3, d: 'A storm in a jar: lightning that jumps zombie to zombie.' },
    { id: 'dragon', n: 'Dragon Boiler', cat: 'flame', w: 2, l: 2, c: 3200, lv: 10, tier: 0, k: 'flame', rng: 19, dps: 75, g: .32, d: 'A locomotive boiler with a very bad temper.' },
    { id: 'bay', n: 'Rebuild Bay', cat: 'repair', w: 2, l: 2, c: 3600, lv: 6, tier: 0, k: 'repair', hps: 5, g: .35, d: 'A whole workshop on the deck. Serious repairs on the move.' },
    { id: 'sun', n: 'Sun Furnace', cat: 'legendary', w: 3, l: 3, c: 9500, lv: 25, tier: 0, k: 'beam', rng: 42, dps: 150, g: .3, d: 'LEGENDARY. A mirror dish that burns a line down the highway.' },
    { id: 'storm', n: 'Thunder Mill', cat: 'legendary', w: 3, l: 3, c: 13000, lv: 40, tier: 0, k: 'storm', rng: 60, dmg: 70, rate: 5, g: .3, d: 'LEGENDARY. A windmill that calls lightning on the swarm.' },
    // the second wave of salvage: 27 more pieces (most open from the start)
    { id: 'nail', n: 'Nail Gun Nest', cat: 'turret', w: 1, l: 1, c: 90, lv: 0, tier: 0, k: 'bolt', rng: 22, dmg: 4, rate: 4.5, g: .28, d: 'A roofing nailer on a lazy Susan. Fast, cheap, annoying.' },
    { id: 'twin', n: 'Twin Pipe Cannon', cat: 'turret', w: 1, l: 1, c: 160, lv: 0, tier: 0, k: 'bolt', rng: 28, dmg: 12, rate: 1.8, g: .3, d: 'Two exhaust pipes welded side by side, firing turns.' },
    { id: 'buck', n: 'Buckshot Barrel', cat: 'turret', w: 1, l: 1, c: 240, lv: 0, tier: 0, k: 'bolt', rng: 18, dmg: 9, rate: 1.1, multi: 3, g: .3, d: 'An oil drum full of bolts: hits three zombies a shot.' },
    { id: 'harpoon', n: 'Harpoon Launcher', cat: 'turret', w: 1, l: 2, c: 420, lv: 0, tier: 0, k: 'bolt', rng: 40, dmg: 26, rate: .8, pierce: 4, g: .3, d: 'A whaling gun. Skewers a whole line of the dead.' },
    { id: 'tom', n: 'Long Tom Rifle', cat: 'turret', w: 1, l: 2, c: 600, lv: 1, tier: 0, k: 'bolt', rng: 64, dmg: 55, rate: .45, g: .3, d: 'A barrel as long as a lamp post. Picks off the far ones.' },
    { id: 'cannon', n: 'Scrap Cannon', cat: 'turret', w: 2, l: 2, c: 1100, lv: 3, tier: 0, k: 'rocket', rng: 40, dmg: 48, rate: .5, rad: 4, g: .3, d: 'Fires a hubcap packed with gunpowder. Big bang.' },
    { id: 'buzz', n: 'Buzz Box', cat: 'rotary', w: 1, l: 1, c: 200, lv: 0, tier: 0, k: 'bolt', rng: 24, dmg: 3, rate: 6, g: .28, d: 'A leaf blower motor turning three tiny barrels.' },
    { id: 'chain', n: 'Chain Gun Cart', cat: 'rotary', w: 2, l: 1, c: 700, lv: 0, tier: 0, k: 'bolt', rng: 30, dmg: 6, rate: 8, g: .28, d: 'A shopping cart with a bicycle-chain gatling.' },
    { id: 'whirl', n: 'Whirlwind Quad', cat: 'rotary', w: 2, l: 2, c: 2400, lv: 12, tier: 0, k: 'bolt', rng: 36, dmg: 8, rate: 15, g: .28, d: 'Four spinning barrel packs on a crane turret.' },
    { id: 'torch', n: 'Blow Torch', cat: 'flame', w: 1, l: 1, c: 150, lv: 0, tier: 0, k: 'flame', rng: 9, dps: 18, g: .32, d: 'A welding torch turned all the way up.' },
    { id: 'tar', n: 'Tar Sprayer', cat: 'flame', w: 2, l: 1, c: 650, lv: 0, tier: 0, k: 'flame', rng: 15, dps: 36, slow: .5, g: .32, d: 'Burning road tar: it scorches and it sticks (they slow down).' },
    { id: 'inferno', n: 'Inferno Drum', cat: 'flame', w: 2, l: 2, c: 4200, lv: 15, tier: 0, k: 'flame', rng: 24, dps: 120, g: .32, d: 'A rolling furnace. Nothing walks through it.' },
    { id: 'horn', n: 'Air Horn Blaster', cat: 'pulse', w: 1, l: 1, c: 260, lv: 0, tier: 0, k: 'pulse', rng: 10, dmg: 12, rate: .8, g: .3, d: 'A truck horn so loud it knocks them off the hull.' },
    { id: 'quake', n: 'Quake Hammer', cat: 'pulse', w: 2, l: 2, c: 2200, lv: 9, tier: 0, k: 'pulse', rng: 21, dmg: 60, rate: .35, g: .3, d: 'A pile driver that pounds the road into a shockwave.' },
    { id: 'umb', n: 'Umbrella Shield', cat: 'shield', w: 1, l: 1, c: 240, lv: 0, tier: 0, k: 'shield', sh: 25, rg: 3, g: .35, d: 'A patio umbrella with a car battery. It works. Mostly.' },
    { id: 'aegis', n: 'Hubcap Aegis', cat: 'shield', w: 2, l: 2, c: 3000, lv: 12, tier: 0, k: 'shield', sh: 150, rg: 12, g: .35, d: 'A great humming wall of polished hubcaps.' },
    { id: 'tape', n: 'Duct Tape Dispenser', cat: 'repair', w: 1, l: 1, c: 120, lv: 0, tier: 0, k: 'repair', hps: .7, g: .35, d: 'Fixes everything. Eventually.' },
    { id: 'crane', n: 'Repair Crane', cat: 'repair', w: 2, l: 1, c: 1300, lv: 2, tier: 0, k: 'repair', hps: 3, g: .35, d: 'A tow crane with a welder on the hook.' },
    { id: 'sifter', n: 'Scrap Sifter', cat: 'gear', w: 1, l: 1, c: 180, lv: 0, tier: 0, k: 'gear', pct: .06, g: .5, d: 'A rattling sieve that catches loose bolts.' },
    { id: 'vault', n: 'Gear Vault', cat: 'gear', w: 2, l: 2, c: 2000, lv: 4, tier: 0, k: 'gear', pct: .3, g: .5, d: 'A bank vault on the deck, full of shiny gears.' },
    { id: 'gnat', n: 'Gnat Drone Pad', cat: 'drone', w: 1, l: 1, c: 380, lv: 0, tier: 0, k: 'drone', n2: 1, rng: 36, dmg: 6, rate: 2.2, g: .3, d: 'One little drone with a peashooter.' },
    { id: 'hornet', n: 'Hornet Carrier', cat: 'drone', w: 2, l: 2, c: 3400, lv: 10, tier: 0, k: 'drone', n2: 4, rng: 52, dmg: 14, rate: 2.2, g: .3, d: 'A flight deck of angry yellow drones.' },
    { id: 'tesla', n: 'Tesla Spike', cat: 'experimental', w: 1, l: 1, c: 520, lv: 0, tier: 0, k: 'arc', rng: 16, dmg: 14, rate: 1.2, chain: 2, g: .3, d: 'A lightning rod that throws the lightning back.' },
    { id: 'frost', n: 'Frost Fan', cat: 'experimental', w: 2, l: 1, c: 900, lv: 1, tier: 0, k: 'flame', rng: 17, dps: 10, slow: .35, frost: 1, g: .32, d: 'A freezer-truck fan. They slow right down in the cold.' },
    { id: 'sandbag', n: 'Sandbag Wall', cat: 'armor', w: 1, l: 1, c: 70, lv: 0, tier: 0, k: 'armor', hp: 18, red: .01, g: .3, d: 'Sacks of sand. Cheap, heavy, honest.' },
    { id: 'bulk', n: 'Bulkhead Block', cat: 'armor', w: 2, l: 2, c: 1400, lv: 4, tier: 0, k: 'armor', hp: 130, red: .05, g: .3, d: 'A slab of ship hull riveted to the deck.' },
    { id: 'rail', n: 'Rail Lancer', cat: 'legendary', w: 2, l: 3, c: 11000, lv: 30, tier: 0, k: 'bolt', rng: 90, dmg: 220, rate: .5, pierce: 12, g: .3, d: 'LEGENDARY. A magnet rail that fires a train spike down the whole road.' },
  ];
  const DH_QBY = {}; for (const e of DH_EQ) DH_QBY[e.id] = e;
  const DH_QCATS = [['turret', 'Turrets'], ['hull', 'Hull Add-ons'], ['rotary', 'Rotary'], ['flame', 'Flame'], ['pulse', 'Pulse'], ['shield', 'Shields'], ['repair', 'Repair'], ['gear', 'Gear'], ['armor', 'Armor'], ['drone', 'Drones'], ['experimental', 'Experimental'], ['legendary', 'Legendary']];
  const DH_QMAX = 5;
  const dhQUp = (q, lvl) => Math.round(q.c * .6 * Math.pow(1.75, lvl));      // the price to raise a piece from level lvl (1..4)
  const dhQStat = (q, s, lvl) => q[s] * (1 + q.g * (lvl - 1));               // a stat at level lvl

  /* ---------- hull add-ons: bolted to the outside of the hull (no deck space), one of each, five levels ----------
     spot: side (both flanks), front (the plow), rear (the tail). dps: what touching it does to a zombie a second;
     slow: how much slower they walk next to it; ram: more plow damage; knock: chance a second to throw a clinger off;
     mine: mines dropped a second. Each level: +g of each stat. */
  const DH_HULL = [
    { id: 'wire', n: 'Barbed Wire', spot: 'side', c: 150, lv: 0, dps: 6, slow: .35, g: .35, d: 'Coils of rusty barbed wire along both sides. Climbers get cut up and slowed down.' },
    { id: 'spikes', n: 'Spike Rails', spot: 'side', c: 350, lv: 0, dps: 12, g: .35, d: 'Sharpened rebar sticking out of both flanks.' },
    { id: 'grease', n: 'Grease Jets', spot: 'side', c: 450, lv: 0, slow: .5, knock: .25, g: .3, d: 'Squirts engine grease down the sides: they slip and slide off.' },
    { id: 'saws', n: 'Saw Skirts', spot: 'side', c: 900, lv: 2, dps: 24, g: .35, d: 'Spinning circular saws along both skirts.' },
    { id: 'shock', n: 'Shock Fence', spot: 'side', c: 1400, lv: 4, dps: 16, knock: .6, g: .35, d: 'Live wire on posts: zaps anything holding on and throws it off.' },
    { id: 'ramsp', n: 'Ram Spikes', spot: 'front', c: 300, lv: 0, ram: .35, g: .3, d: 'Big steel spikes on the plow. The ram hits much harder.' },
    { id: 'catch', n: 'Cow Catcher', spot: 'front', c: 600, lv: 0, ram: .2, knock: 1, g: .3, d: 'A steel grille on the nose that flings zombies aside instead of letting them climb on.' },
    { id: 'blade', n: 'Plow Blade', spot: 'front', c: 1600, lv: 5, ram: .8, g: .3, d: 'A sharpened bulldozer blade. Big ones go down too.' },
    { id: 'tail', n: 'Tail Spikes', spot: 'rear', c: 250, lv: 0, dps: 10, g: .35, d: 'A bristle of spikes on the back for the ones that chase you.' },
    { id: 'mines', n: 'Mine Dropper', spot: 'rear', c: 800, lv: 1, mine: .35, dmg: 40, g: .3, d: 'Drops little mines out the back for the chasers to step on.' },
    { id: 'lamps', n: 'Flood Lamps', spot: 'side', c: 500, lv: 0, slow: .2, g: .3, d: 'Blinding work lamps along the sides. Dazzled zombies stumble and slow.' },
  ];
  const DH_HBY = {}; for (const e of DH_HULL) DH_HBY[e.id] = e;
  const DH_HMAX = 5;
  const dhHUp = (h, lvl) => Math.round(h.c * .7 * Math.pow(1.7, lvl));     // the price to raise an add-on from level lvl
  const dhHStat = (h, s, lvl) => (h[s] || 0) * (1 + h.g * (lvl - 1));

  /* ---------- the zombies ---------- */
  // hp, spd (world units a second toward you), r: size, gear: what it pays, dps: what it does clinging to the hull, lv: the first level it walks
  const DH_ZK = {
    walk: { n: 'Shambler', hp: 20, spd: 5.5, r: 1, gear: 1, dps: 4, lv: 1, skin: '#8fbf6a', shirt: '#5a6a7a', pants: '#3a3f4b' },
    run: { n: 'Sprinter', hp: 13, spd: 15, r: .95, gear: 1, dps: 3, lv: 3, skin: '#a9d47a', shirt: '#8a3a2a', pants: '#2a2e38' },
    big: { n: 'Chonker', hp: 95, spd: 4.6, r: 1.7, gear: 4, dps: 10, lv: 6, skin: '#7aa85a', shirt: '#5a4a2a', pants: '#3a3226' },
    armor: { n: 'Hubcap Knight', hp: 48, spd: 5.2, r: 1.05, gear: 3, dps: 5, lv: 9, arm: 4, skin: '#86b066', shirt: '#7f8894', pants: '#4a505c' },
    tank: { n: 'Slab', hp: 170, spd: 3, r: 1.45, gear: 5, dps: 8, lv: 12, skin: '#6a8f50', shirt: '#3a4a3a', pants: '#2a3028' },
    gem: { n: 'Gem Zombie', hp: 26, spd: 6.5, r: 1, gear: 2, dps: 4, lv: 1, skin: '#e7a6ff', shirt: '#3a1450', pants: '#24102e' },
    red: { n: 'Glowing Red', hp: 32, spd: 7.5, r: 1.05, gear: 3, dps: 5, lv: 1, skin: '#ff5544', shirt: '#5a0d12', pants: '#3a0a0c' },
  };
  // the arcade bosses (every tenth level): they come in turn, each lap tougher
  const DH_BOSS = [
    { n: 'THE HIGHWAY KING', skin: '#9bd06a', shirt: '#d9a420', pants: '#3a2a5a', crown: 1 },
    { n: 'RUST TITAN', skin: '#7aa05a', shirt: '#8a4a2a', pants: '#4a3a2a', plates: 1 },
    { n: 'TIRE LORD', skin: '#8fbf6a', shirt: '#1c1e24', pants: '#2a2e38', tires: 1 },
    { n: 'WRECK MOTHER', skin: '#a0c070', shirt: '#6a3a6a', pants: '#3a2a3a', big: 1 },
  ];
  // every fifth level's last wave is a challenge wave with a twist
  const DH_CHAL = [
    { id: 'rush', n: 'RUNNER RUSH', d: 'Everything sprints', mix: { run: 1 } },
    { id: 'iron', n: 'IRON MARCH', d: 'Armored dead in hubcap plate', mix: { armor: .7, walk: .3 } },
    { id: 'heavy', n: 'HEAVY ROLLERS', d: 'Chonkers and Slabs', mix: { big: .5, tank: .5 } },
    { id: 'ambush', n: 'AMBUSH', d: 'They come from behind', mix: { run: .5, walk: .5 }, behind: 1 },
    { id: 'red', n: 'RED NIGHT', d: 'Glowing red ones walk tonight', mix: { walk: .7, run: .3 }, red: 6 },
    { id: 'fog', n: 'FOG BANK', d: 'Thick fog, close quarters', mix: { walk: .6, big: .4 }, fog: 1 },
  ];

  /* ---------- the highway environments (one per ten levels, then round again) ---------- */
  // sky/fog colours, the ground beyond the walls, the road and the walls, what grows, the weather and the scenery mix
  const DH_ENV = [
    { id: 'ind', wallK: 'wall', n: 'Abandoned Industrial Highway', sky: '#8a8478', fog: '#7d776c', ground: '#5d5a4e', road: '#4c473e', wall: '#8d8a80', veg: 'scrub', wx: 'dust', light: 1, props: { factory: 3, tank: 2, sign: 2, car: 3, pylon: 2 } },
    { id: 'desert', wallK: 'rail', n: 'Desert Wasteland', sky: '#e0b682', fog: '#d6a874', ground: '#c99a5e', road: '#6e5c48', wall: '#b89a74', veg: 'cactus', wx: 'dust', light: 1.15, props: { mesa: 3, car: 3, sign: 2, bones: 2, shack: 1 } },
    { id: 'forest', wallK: 'wood', n: 'Forest Highway', sky: '#8fa89a', fog: '#6f8a7a', ground: '#3f5a36', road: '#44474a', wall: '#7f8a7a', veg: 'pine', wx: 'leaf', light: .95, props: { pine: 6, car: 2, sign: 2, cabin: 1, log: 2 } },
    { id: 'frozen', wallK: 'rail', n: 'Frozen Interstate', sky: '#c8d4e0', fog: '#b8c6d4', ground: '#e8eef4', road: '#56606e', wall: '#a8b2bc', veg: 'snowpine', wx: 'snow', light: 1.05, props: { snowpine: 5, car: 3, sign: 2, plow: 1, pylon: 1 } },
    { id: 'metro', wallK: 'wall', n: 'Ruined Metropolitan Outskirts', sky: '#7f7a7a', fog: '#6a6566', ground: '#4a4848', road: '#38393f', wall: '#86848a', veg: 'scrub', wx: 'ash', light: .9, props: { tower: 5, car: 4, sign: 2, bus: 1, pylon: 1 } },
    { id: 'mount', wallK: 'rail', n: 'Mountain Highway', sky: '#9aaab8', fog: '#8696a6', ground: '#6a6a60', road: '#46484c', wall: '#8a8880', veg: 'pine', wx: 'wind', light: 1, props: { cliff: 4, pine: 3, car: 2, sign: 2, rock: 3 } },
    { id: 'tunnel', wallK: 'wall', n: 'Abandoned Underground Tunnel', sky: '#1c1d22', fog: '#18191c', ground: '#2a2a2e', road: '#36373c', wall: '#55565c', veg: 'none', wx: 'drip', light: .55, tunnel: 1, props: { car: 4, sign: 3, crate: 3, pipe: 2 } },
    { id: 'fogland', wallK: 'fence', n: 'Fog-Covered Wasteland', sky: '#a8aca4', fog: '#a2a69e', ground: '#5f6458', road: '#54554e', wall: '#8a8c84', veg: 'dead', wx: 'fog', light: .85, fogK: .45, props: { dead: 5, car: 3, sign: 2, shack: 2, pylon: 2 } },
    { id: 'storm', wallK: 'fence', n: 'Stormy Highway', sky: '#4a5060', fog: '#3e4452', ground: '#3d4a3a', road: '#2e3138', wall: '#6e747c', veg: 'dead', wx: 'rain', light: .7, storm: 1, props: { dead: 3, car: 3, sign: 3, pylon: 3, tower: 1 } },
    { id: 'ruins', wallK: 'wood', n: 'Overgrown Civilization Ruins', sky: '#a4b496', fog: '#8a9c80', ground: '#4f6a3e', road: '#4a5242', wall: '#8a9080', veg: 'jungle', wx: 'pollen', light: 1, props: { tower: 3, pine: 3, car: 3, statue: 1, sign: 1 } },
  ];
  // places only a fork's route leads to (never a level's own place)
  const DH_ENV_RO = [
    { id: 'rail', wallK: 'fence', n: 'Old Railway Road', sky: '#b4a890', fog: '#9e927c', ground: '#6a5f48', road: '#4e4a42', wall: '#8a7f6a', veg: 'dead', wx: 'dust', light: .95, rail: 1, props: { shack: 2, car: 2, sign: 2, pylon: 3, crate: 1 } },
  ];
  const dhEnvAny = id => DH_ENV.find(e => e.id === id) || DH_ENV_RO.find(e => e.id === id);
  const dhEnvOf = L => dhRegEnvOf(L);   // each level's place belongs to its region (97g)

  /* ---------- rewards for finishing a level, and the milestones ---------- */
  // how freely gears come in: every reward in the mode is scaled by this (lowered from 1 to make gears harder to earn)
  const DH_GK = .6;
  const DH_LRW = [0, 15, 25, 35, 50, 75];
  // 15, 25, 35, 50, 75 for the first five; then 18 a level (180 at 10, 450 at 25, 900 at 50), climbing faster after 50 (2,100 at 100)
  const dhLevelReward = L => L <= 5 ? DH_LRW[L] : Math.round(18 * L + (L > 50 ? (L - 50) * 6 : 0));
  // the milestones: what finishing that level gives once (gears, cosmetics by id, a title)
  const DH_MILE = [
    { L: 5, g: 150, cos: ['flag_rag'], t: 'Road Rat' }, { L: 10, g: 400, cos: ['paint_rust', 'emb_gear'], t: 'Scrap Captain' }, { L: 15, g: 500, cos: ['ex_white'] },
    { L: 20, g: 800, cos: ['flag_skull', 'lt_amber'], t: 'Convoy Boss' }, { L: 25, g: 1000, cos: ['paint_olive', 'wheel_spike'] }, { L: 30, g: 1300, cos: ['deck_grate', 'head_green'], t: 'Highway Survivor' },
    { L: 40, g: 1800, cos: ['emb_eagle', 'mark_num'] }, { L: 50, g: 2600, cos: ['paint_navy', 'flag_monarch'], t: 'Iron Warden' }, { L: 60, g: 3200, cos: ['ex_green', 'cab_bunker'] },
    { L: 75, g: 4200, cos: ['paint_black', 'lt_red'], t: 'Wasteland Titan' }, { L: 90, g: 5000, cos: ['wheel_gold'] }, { L: 100, g: 7000, cos: ['paint_gold', 'emb_crown', 'flag_gold'], t: 'King of the Highway' },
    { L: 125, g: 8500, cos: ['ex_spark', 'deck_brass'] }, { L: 150, g: 10000, cos: ['cab_cathedral', 'lt_rainbow'], t: 'Leviathan Rider' }, { L: 200, g: 14000, cos: ['paint_chrome', 'emb_sun'] },
    { L: 250, g: 18000, cos: ['flag_storm', 'head_red'], t: 'Storm Driver' }, { L: 300, g: 22000, cos: ['rust_heavy', 'mark_hazgold'] }, { L: 400, g: 30000, cos: ['ex_rainbow'], t: 'Endless' },
    { L: 500, g: 40000, cos: ['paint_ember', 'cab_throne'], t: 'Apocalypse Monarch' }, { L: 750, g: 60000, cos: ['emb_star', 'wheel_chrome'] }, { L: 1000, g: 100000, cos: ['flag_legend', 'lt_white'], t: 'Highway Legend' },
  ];

  /* ---------- the cosmetics (looks only) ---------- */
  // cat, id, n, v (the value the look uses), how: { lvl } a level to finish, { mile } a milestone, { ach } an achievement, { g } gears
  const DH_COS = [];
  {
    const add = (cat, id, n, v, how) => DH_COS.push({ cat, id, n, v, how: how || {} });
    // exterior paint
    add('paint', 'paint_scrap', 'Scrap Grey', '#7d7a72'); add('paint', 'paint_rust', 'Rust Bucket', '#8a4a2a', { mile: 10 }); add('paint', 'paint_olive', 'Army Surplus', '#5a6238', { mile: 25 });
    add('paint', 'paint_navy', 'Dock Navy', '#2f4258', { mile: 50 }); add('paint', 'paint_black', 'Soot Black', '#2a2a2e', { mile: 75 }); add('paint', 'paint_gold', 'Monarch Gold', '#b8902a', { mile: 100 });
    add('paint', 'paint_chrome', 'Scuffed Chrome', '#b8bec6', { mile: 200 }); add('paint', 'paint_ember', 'Ember Red', '#8a2a1e', { mile: 500 }); add('paint', 'paint_sand', 'Desert Sand', '#b89a6a', { g: 400 });
    add('paint', 'paint_teal', 'Faded Teal', '#3a6a6a', { g: 600 }); add('paint', 'paint_orange', 'Hazard Orange', '#c8641e', { g: 900 }); add('paint', 'paint_bone', 'Bone White', '#d8d0bc', { ach: 'kills_5' });
    // rust patterns
    add('rust', 'rust_light', 'Light Rust', .25); add('rust', 'rust_patchy', 'Patchy Rust', .5, { g: 200 }); add('rust', 'rust_heavy', 'Heavy Rust', .85, { mile: 300 }); add('rust', 'rust_none', 'Fresh Primer', 0, { g: 500 });
    // industrial markings
    add('mark', 'mark_none', 'No Markings', ''); add('mark', 'mark_haz', 'Hazard Stripes', 'haz', { lvl: 2 }); add('mark', 'mark_num', 'Fleet Number', 'num', { mile: 40 });
    add('mark', 'mark_hazgold', 'Gold Hazard', 'hazgold', { mile: 300 }); add('mark', 'mark_chev', 'Chevrons', 'chev', { g: 350 }); add('mark', 'mark_check', 'Checkerboard', 'check', { ach: 'dist_3' });
    // flags
    add('flag', 'flag_none', 'No Flag', ''); add('flag', 'flag_rag', 'Torn Rag', '#c8c0a8', { mile: 5 }); add('flag', 'flag_skull', 'Skull Banner', '#2a2a2e', { mile: 20 });
    add('flag', 'flag_monarch', 'Monarch Standard', '#6a2a8a', { mile: 50 }); add('flag', 'flag_gold', 'Golden Pennant', '#d8a82a', { mile: 100 }); add('flag', 'flag_storm', 'Storm Flag', '#2a4a8a', { mile: 250 });
    add('flag', 'flag_legend', 'Legend Banner', '#e8e8e8', { mile: 1000 }); add('flag', 'flag_red', 'Red Rag', '#a82a24', { ach: 'red_1' }); add('flag', 'flag_green', 'Survivor Green', '#3a7a3a', { g: 300 });
    // headlight colours
    add('head', 'head_warm', 'Warm Bulbs', '#ffe08a'); add('head', 'head_white', 'Cold White', '#f4f8ff', { g: 150 }); add('head', 'head_green', 'Toxic Green', '#9bff5a', { mile: 30 });
    add('head', 'head_red', 'Red Eyes', '#ff4a3a', { mile: 250 }); add('head', 'head_blue', 'Arc Blue', '#6ab8ff', { g: 450 }); add('head', 'head_amber', 'Amber', '#ffb030', { ach: 'lvl_3' });
    // wheels
    add('wheel', 'wheel_plain', 'Plain Rims', '#6a6e78'); add('wheel', 'wheel_spike', 'Spiked Hubs', '#9aa3ad', { mile: 25 }); add('wheel', 'wheel_gold', 'Gold Hubs', '#d8a82a', { mile: 90 });
    add('wheel', 'wheel_chrome', 'Chrome Hubs', '#d8dee6', { mile: 750 }); add('wheel', 'wheel_red', 'Red Rims', '#a82a24', { g: 500 }); add('wheel', 'wheel_rust', 'Rusted Rims', '#7a4a2a', { g: 150 });
    // cabin designs
    add('cab', 'cab_box', 'Box Cab', 'box'); add('cab', 'cab_bunker', 'Bunker Cab', 'bunker', { mile: 60 }); add('cab', 'cab_cathedral', 'Cathedral Cab', 'cathedral', { mile: 150 });
    add('cab', 'cab_throne', 'Throne Cab', 'throne', { mile: 500 }); add('cab', 'cab_shack', 'Shack Cab', 'shack', { g: 700 });
    // exhaust
    add('ex', 'ex_black', 'Black Smoke', '#4a4a50'); add('ex', 'ex_white', 'Steam', '#e8ecf0', { mile: 15 }); add('ex', 'ex_green', 'Toxic Fumes', '#8adf4a', { mile: 60 });
    add('ex', 'ex_spark', 'Spark Shower', '#ffb030', { mile: 125 }); add('ex', 'ex_rainbow', 'Prism Smoke', 'rainbow', { mile: 400 }); add('ex', 'ex_purple', 'Purple Haze', '#9a5adf', { ach: 'boss_5' });
    // emblems on the cab
    add('emb', 'emb_none', 'No Emblem', ''); add('emb', 'emb_skull', 'Skull', 'skull', { lvl: 4 }); add('emb', 'emb_gear', 'Gear', 'gear', { mile: 10 }); add('emb', 'emb_eagle', 'Eagle', 'eagle', { mile: 40 });
    add('emb', 'emb_crown', 'Crown', 'crown', { mile: 100 }); add('emb', 'emb_sun', 'Sun', 'sun', { mile: 200 }); add('emb', 'emb_star', 'Star', 'star', { mile: 750 }); add('emb', 'emb_bolt', 'Lightning', 'bolt', { g: 650 });
    // deck textures
    add('deck', 'deck_plate', 'Diamond Plate', 'plate'); add('deck', 'deck_wood', 'Pallet Planks', 'wood', { g: 250 }); add('deck', 'deck_grate', 'Steel Grating', 'grate', { mile: 30 });
    add('deck', 'deck_brass', 'Brass Plate', 'brass', { mile: 125 }); add('deck', 'deck_conc', 'Poured Concrete', 'conc', { ach: 'exp_9' });
    // decorative string lights
    add('lt', 'lt_none', 'No String Lights', ''); add('lt', 'lt_warm', 'Warm Bulbs', '#ffd27a', { lvl: 3 }); add('lt', 'lt_amber', 'Amber Warning', '#ffa020', { mile: 20 });
    add('lt', 'lt_red', 'Red Glow', '#ff3a3a', { mile: 75 }); add('lt', 'lt_rainbow', 'Party Bulbs', 'rainbow', { mile: 150 }); add('lt', 'lt_white', 'Starlight', '#f4f8ff', { mile: 1000 }); add('lt', 'lt_green', 'Lime Bulbs', '#9bff5a', { g: 400 });
  }
  const DH_CBY = {}; for (const c of DH_COS) DH_CBY[c.id] = c;
  const DH_CCATS = [['paint', 'Paint'], ['rust', 'Rust'], ['mark', 'Markings'], ['flag', 'Flag'], ['head', 'Headlights'], ['wheel', 'Wheels'], ['cab', 'Cabin'], ['ex', 'Exhaust'], ['emb', 'Emblem'], ['deck', 'Deck'], ['lt', 'String Lights']];

  /* ---------- the achievements: built from ladders of one statistic each (gears, and a few cosmetics, as rewards) ---------- */
  const DH_ACH = [];
  {
    const L = (stat, key, steps, names, gear, txt) => steps.forEach((n, i) => DH_ACH.push({ id: key + '_' + (i + 1), stat, n: names[i], need: n, g: gear(i, n), d: txt(n) }));
    L('best', 'lvl', [1, 3, 5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 1000], ['First Mile', 'Warming Up', 'Road Rat', 'Road Warrior', 'Long Haul', 'Highway Survivor', 'Iron Will', 'Wasteland Veteran', 'King of the Highway', 'Leviathan', 'Endless Road', 'Myth of the Asphalt', 'Apocalypse Monarch', 'Highway Legend'],
      i => [20, 40, 80, 150, 300, 500, 900, 1400, 2200, 3000, 4000, 6000, 10000, 20000][i], n => `Complete level ${n}`);
    L('kills', 'kills', [50, 250, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000], ['Speed Bumps', 'Bug Splatter', 'Road Kill', 'Grim Commuter', 'Swarm Breaker', 'Ten Thousand Down', 'Horde Harvester', 'Undead Bulldozer', 'Hundred Grand', 'Quarter Million'],
      i => [15, 40, 100, 200, 350, 600, 1200, 2000, 4000, 8000][i], n => `Defeat ${fmt(n)} zombies on the highway`);
    L('gearsAll', 'gears', [100, 1000, 5000, 20000, 75000, 200000, 500000, 1000000], ['Scrap Collector', 'Junk Dealer', 'Gear Hoarder', 'Cog Baron', 'Parts Tycoon', 'Gear Magnate', 'Machine Emperor', 'Millionaire Mechanic'],
      i => [20, 80, 250, 600, 1500, 3000, 6000, 12000][i], n => `Collect ${fmt(n)} gears in all`);
    L('dist', 'dist', [1, 10, 50, 150, 400, 1000, 2500, 5000], ['Rolling Out', 'Ten Miles of Teeth', 'Long Way Home', 'Cross Country', 'Interstate Ghost', 'Thousand Miler', 'Endless Odometer', 'Around the World'],
      i => [15, 60, 200, 450, 900, 2000, 4000, 8000][i], n => `Drive ${fmt(n)} miles`);
    L('reds', 'red', [1, 5, 15, 40, 100, 250], ['Red Gem Hunter', 'Seeing Red', 'Crimson Collector', 'Red Alert', 'Ruby Reaper', 'Scarlet Legend'],
      i => [50, 150, 400, 900, 2000, 4000][i], n => `Defeat ${n} glowing red zombie${n > 1 ? 's' : ''} in any mode`);
    L('exps', 'exp', [1, 3, 6, 10, 15, 22, 30, 40, 55], ['Bolt-On', 'Growing Pains', 'Rolling Fortress', 'Extended Cut', 'Wide Load', 'Iron Giant', 'Land Leviathan', 'Small City', 'Everything Bolted'],
      i => [30, 80, 160, 300, 500, 900, 1500, 2500, 4000][i], n => `Buy ${n} fortress expansion${n > 1 ? 's' : ''}`);
    L('eqOwn', 'eq', [1, 3, 6, 10, 14, 18, 25, 35, 45, 56], ['Armed', 'Arsenal on Wheels', 'Kitted Out', 'Junkyard Armory', 'Every Gadget', 'Hardware Hoarder', 'Scrap Collector', 'Rolling Arsenal', 'Gadget Baron', 'Full Catalog'],
      i => [20, 80, 200, 500, 1000, 1600, 2400, 3500, 5000, 8000][i], n => `Own ${n} different piece${n > 1 ? 's' : ''} of equipment`);
    L('miles', 'mile', [1, 3, 6, 10, 15, 21], ['Milestone', 'Signpost Collector', 'Road Atlas', 'Mile Marker Maniac', 'Map Filler', 'Every Mile Marker'],
      i => [50, 150, 400, 900, 2000, 5000][i], n => `Reach ${n} milestone${n > 1 ? 's' : ''}`);
    L('ups', 'up', [1, 10, 25, 50, 100, 200], ['Tinkerer', 'Wrench Wizard', 'Grease Monkey', 'Master Mechanic', 'Chief Engineer', 'Mad Inventor'],
      i => [20, 100, 250, 500, 1200, 3000][i], n => `Make ${n} equipment upgrade${n > 1 ? 's' : ''}`);
    L('envs', 'env', [2, 4, 6, 8, 10], ['Wasteland Explorer', 'Sightseer', 'Road Tripper', 'World Weary', 'Seen It All'],
      i => [80, 250, 600, 1200, 2500][i], n => `Reach ${n} different highway environments`);
    L('bosses', 'boss', [1, 5, 15, 40, 100], ['Giant Slayer', 'Crown Breaker', 'Titan Tipper', 'Boss Rush', 'Hundred Crowns'],
      i => [100, 300, 800, 2000, 5000][i], n => `Defeat ${n} milestone boss${n > 1 ? 'es' : ''}`);
    L('tier', 'tier', [2, 4, 6, 8, 10], ['Road Survivor', 'Iron Convoy', 'Steel Behemoth', 'Iron Colossus', 'Apocalypse Monarch'],
      i => [100, 400, 1200, 3000, 8000][i], n => `Reach fortress tier ${n}: ${DH_TIERS[n - 1].n}`);
    L('waves', 'wave', [10, 50, 200, 1000], ['Wave Rider', 'Tide Turner', 'Storm Breaker', 'Ocean of the Dead'],
      i => [30, 150, 600, 3000][i], n => `Clear ${n} waves`);
    L('chal', 'chal', [1, 5, 20], ['Up for a Challenge', 'Challenge Accepted', 'Glutton for Punishment'], i => [80, 400, 1500][i], n => `Clear ${n} challenge wave${n > 1 ? 's' : ''}`);
  }
  const DH_ABY = {}; for (const a of DH_ACH) DH_ABY[a.id] = a;
