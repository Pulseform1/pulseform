
  /* ================= SANDBOX HEADQUARTERS: the build catalog (data only) =================
     Every piece the player can build with on their plot is one line here (or one generator call). The old 145 furniture
     items in HQ_FURN (91-hq-data.js) join this list in hqCatalog() (92-hq-core.js) so there is ONE catalog: HQ_ITEMS.
     Fields of an entry:
       id, n name, cat category id (HQ_ICATS), sub subcategory (HQ_ISUBS), w/d footprint in cells (x and z, may be .5 or
       less for thin pieces), h height in cells (for previews and stacking), cls layer: 'ground' flat (floors, roads,
       paths: solids may stand on it), 'base' (foundations: floors and solids stand on them, lifted by lift cells), 'solid' (everything with volume) or 'hang' (hangs on a wall piece),
       gem Red Gem price (0 = never sold: earned through how), rar rarity 0 common .. 5 mythical (HQ_RAR),
       exp land level needed to buy it (HQ_LAND, default 1), cols colour variants (first is the default look),
       mat material style the model is drawn in, st stories tall (buildings), sup it holds up the story above (walls, pillars),
       fac what the building does (LIFE runs it), cap residents it houses, sea the season it is sold in (kept forever once
       owned), how a non-gem unlock ('mis:<id>', 'ach:<id>', 'rank:<n>'), lux 0..3 how fancy (decides the look of the land
       around it a little), pv prestige points (default from price and rarity in hqPrestige). */
  const HQ_STORY = 3;   // one story is 3 cells (60 units) tall: walls are this high, upper floors sit at y * HQ_STORY cells
  const HQ_LAND = [     // the 10 expansion levels: s is the side of the square plot in cells, centred on 0,0 (it grows on every side)
    { l: 1, id: 'plot', n: 'Empty Plot', s: 12, gem: 0, txt: 'A cracked, weedy lot at the end of a dead street. Nothing on it yet.' },
    { l: 2, id: 'small', n: 'Small Property', s: 18, gem: 500, txt: 'The lots next door. Room for a real little home.' },
    { l: 3, id: 'hideout', n: 'Private Hideout', s: 24, gem: 1000, txt: 'Enough land to wall in a proper hideout.' },
    { l: 4, id: 'residence', n: 'Survivor Residence', s: 30, gem: 1600, txt: 'A full residence plot with a yard and a drive.' },
    { l: 5, id: 'estate', n: 'Private Estate', s: 38, gem: 2400, txt: 'Grounds for an estate: gardens, a pool, a garage.' },
    { l: 6, id: 'compound', n: 'Survivor Compound', s: 46, gem: 3400, txt: 'A compound with room for neighbours and facilities.' },
    { l: 7, id: 'luxury', n: 'Luxury Neighborhood', s: 56, gem: 4800, txt: 'A whole block. Build the street everyone wants to live on.' },
    { l: 8, id: 'district', n: 'Private District', s: 68, gem: 6500, txt: 'Several blocks: shops, roads and a skyline starting.' },
    { l: 9, id: 'town', n: 'Survivor Town', s: 82, gem: 8200, txt: 'A town of your own, with a town hall to run it.' },
    { l: 10, id: 'metro', n: 'Apocalypse Metropolis', s: 100, gem: 10000, txt: 'The biggest plot in the dead city. Make it shine.' },
  ];
  const HQ_ICATS = [   // tab: which of the 5 HQ tabs lists the category
    { id: 'construction', n: 'Construction', tab: 'build', ic: 'brick' }, { id: 'buildings', n: 'Buildings', tab: 'build', ic: 'home' },
    { id: 'property', n: 'Property', tab: 'build', ic: 'road' }, { id: 'furniture', n: 'Furniture', tab: 'decorate', ic: 'couch' },
    { id: 'landscaping', n: 'Landscaping', tab: 'decorate', ic: 'leaf' }, { id: 'lighting', n: 'Lighting', tab: 'decorate', ic: 'bulb' },
    { id: 'vehicles', n: 'Vehicles', tab: 'decorate', ic: 'car' }, { id: 'protection', n: 'Protection', tab: 'decorate', ic: 'shield' },
    { id: 'luxury', n: 'Luxury', tab: 'decorate', ic: 'gem' }, { id: 'seasonal', n: 'Seasonal', tab: 'decorate', ic: 'snow' },
  ];
  const HQ_ISUBS = {
    construction: [['wall', 'Walls'], ['fence', 'Fences'], ['floor', 'Floors'], ['door', 'Doors'], ['window', 'Windows'], ['roof', 'Roofs'],
      ['stairs', 'Stairs'], ['pillar', 'Pillars'], ['balcony', 'Balconies'], ['garagedoor', 'Garage Doors'], ['foundation', 'Foundations'], ['slab', 'Upper Floors']],
    buildings: [['home', 'Homes'], ['shop', 'Shops'], ['service', 'Services'], ['fun', 'Fun'], ['civic', 'Civic'], ['tower', 'Towers']],
    property: [['road', 'Roads'], ['walk', 'Paths & Drives'], ['park', 'Parking']],
  };
  // colour sets reused by many pieces
  const HQ_COL = {
    wood: ['#9a6a3f', '#6e4a2c', '#c49a6c', '#4f5d3a', '#7a2f28'], brick: ['#9a5a44', '#b5764f', '#6f3b31', '#c9b8a6'],
    concrete: ['#a7a39b', '#8a8c90', '#c9c2b4', '#6f7378'], metal: ['#8f98a6', '#5d6672', '#b54a3c', '#3f6e5a', '#d9a23c'],
    glass: ['#8fd8ff', '#9fe8d0', '#c9b6ff', '#ffd99a'], stone: ['#e8e2d6', '#d6c7a8', '#b9bec7', '#f1ece4'],
    paint: ['#e9e6df', '#d8c39a', '#8fae8b', '#2e3e63', '#8e2f2a', '#33363d', '#e0a0b0', '#7fb8d8'],
    light: ['#ffd27a', '#fff3d6', '#7ad8ff', '#ff7ad1', '#9bff7a', '#ff5a4a'], bright: ['#e84a3c', '#3c8de8', '#f2c230', '#46b86a', '#9b59d0', '#f08a2c'],
    neon: ['#ff3d8b', '#3dd9ff', '#b6ff3d', '#ffb23d', '#a65bff'], gold: ['#e8c25a', '#d9d9de', '#c98a5a', '#2b2b30'],
  };
  const HQ_ITEMS_NEW = [];
  const hqI = (o) => (HQ_ITEMS_NEW.push(Object.assign({ cls: 'solid', rar: 0, exp: 1, h: 1 }, o)), o);

  /* ---------- construction: walls in 7 materials, each as a plain wall, a window wall, a doorway wall and a low wall ---------- */
  [ // m material, n name, g gem for a plain wall, r rarity, e land level, cols
    ['wood', 'Wooden', 2, 0, 1, HQ_COL.wood], ['brick', 'Brick', 4, 0, 1, HQ_COL.brick], ['concrete', 'Concrete', 5, 0, 1, HQ_COL.concrete],
    ['metal', 'Metal', 6, 1, 2, HQ_COL.metal], ['glass', 'Glass', 14, 2, 4, HQ_COL.glass], ['stone', 'Luxury Stone', 22, 3, 6, HQ_COL.stone],
    ['interior', 'Interior', 3, 0, 1, HQ_COL.paint],
  ].forEach(([m, n, g, r, e, cols]) => {
    hqI({ id: 'wall_' + m, n: n + ' Wall', cat: 'construction', sub: 'wall', w: 2, d: 0.4, h: HQ_STORY, gem: g, rar: r, exp: e, cols, mat: m, sup: 1 });
    hqI({ id: 'wallw_' + m, n: n + ' Window Wall', cat: 'construction', sub: 'wall', w: 2, d: 0.4, h: HQ_STORY, gem: g + 2, rar: r, exp: e, cols, mat: m, sup: 1, win: 1 });
    hqI({ id: 'walld_' + m, n: n + ' Doorway', cat: 'construction', sub: 'wall', w: 2, d: 0.4, h: HQ_STORY, gem: g + 1, rar: r, exp: e, cols, mat: m, sup: 1, open: 1 });
    hqI({ id: 'walll_' + m, n: 'Low ' + n + ' Wall', cat: 'construction', sub: 'wall', w: 2, d: 0.4, h: 1, gem: Math.max(1, g - 1), rar: r, exp: e, cols, mat: m });
  });
  /* fences and their gates */
  [['wood', 'Wooden', 3, 0, 1, HQ_COL.wood], ['chain', 'Chain-Link', 4, 0, 1, HQ_COL.metal], ['barbed', 'Barbed Wire', 5, 0, 1, HQ_COL.metal],
    ['industrial', 'Industrial', 8, 1, 2, HQ_COL.metal], ['concrete', 'Concrete', 7, 1, 2, HQ_COL.concrete], ['luxury', 'Wrought Iron', 18, 3, 5, HQ_COL.gold],
  ].forEach(([m, n, g, r, e, cols]) => {
    hqI({ id: 'fence_' + m, n: n + ' Fence', cat: 'construction', sub: 'fence', w: 2, d: 0.3, h: 1.5, gem: g, rar: r, exp: e, cols, mat: m });
    hqI({ id: 'gate_' + m, n: n + ' Gate', cat: 'construction', sub: 'fence', w: 2, d: 0.3, h: 1.6, gem: g * 3, rar: Math.min(5, r + 1), exp: e, cols, mat: m, open: 1, anim: 'gate' });
  });
  /* floors: 2x2 tiles */
  [['dirt', 'Dirt', 1, 0, 1], ['gravel', 'Gravel', 1, 0, 1], ['concrete', 'Concrete', 2, 0, 1], ['asphalt', 'Asphalt', 2, 0, 1], ['grass', 'Lawn', 2, 0, 1],
    ['wood', 'Wood Plank', 4, 1, 2], ['tile', 'Tile', 5, 1, 2], ['marble', 'Marble', 14, 3, 5], ['luxury', 'Gold-Inlay Parquet', 28, 4, 7],
  ].forEach(([m, n, g, r, e]) => hqI({ id: 'floor_' + m, n: n + ' Floor', cat: 'construction', sub: 'floor', w: 2, d: 2, h: 0.05, cls: 'ground', gem: g, rar: r, exp: e, mat: m,
    cols: m === 'tile' ? ['#e6e2da', '#7fb8d8', '#2b2b30', '#c9a77a'] : m === 'wood' ? HQ_COL.wood : m === 'marble' ? HQ_COL.stone : undefined }));
  /* doors and windows are wall pieces with the door or window built in */
  [['door_wood', 'Wooden Door Wall', 'wood', 4, 0, 1], ['door_metal', 'Steel Door Wall', 'metal', 8, 1, 1], ['door_glass', 'Sliding Glass Door', 'glass', 18, 2, 3],
    ['door_barn', 'Barn Door Wall', 'wood', 10, 1, 2], ['door_double', 'Grand Double Door', 'stone', 45, 3, 5], ['door_vault', 'Bunker Door', 'metal', 30, 2, 3],
  ].forEach(([id, n, m, g, r, e]) => hqI({ id, n, cat: 'construction', sub: 'door', w: 2, d: 0.4, h: HQ_STORY, gem: g, rar: r, exp: e, mat: m, sup: 1, open: 1, anim: 'door', cols: HQ_COL[m === 'stone' ? 'stone' : m] }));
  [['win_boarded', 'Boarded Window Wall', 'wood', 3, 0, 1], ['win_broken', 'Broken Window Wall', 'brick', 2, 0, 1], ['win_big', 'Picture Window Wall', 'glass', 16, 2, 3],
    ['win_arched', 'Arched Window Wall', 'stone', 30, 3, 5], ['win_shutter', 'Shuttered Window Wall', 'wood', 8, 1, 2],
  ].forEach(([id, n, m, g, r, e]) => hqI({ id, n, cat: 'construction', sub: 'window', w: 2, d: 0.4, h: HQ_STORY, gem: g, rar: r, exp: e, mat: m, sup: 1, win: 1, cols: HQ_COL[m] }));
  /* roofs: 2x2 pieces placed one story up (on walls or pillars) */
  [['roof_tin', 'Tin Roof', 'metal', 3, 0, 1], ['roof_flat', 'Flat Concrete Roof', 'concrete', 4, 0, 1], ['roof_shingle', 'Shingle Roof Slope', 'wood', 5, 0, 2],
    ['roof_ridge', 'Shingle Roof Ridge', 'wood', 5, 0, 2], ['roof_tile', 'Clay Tile Roof Slope', 'brick', 9, 1, 3], ['roof_glass', 'Glass Roof', 'glass', 20, 2, 4],
    ['roof_garden', 'Green Roof', 'grass', 16, 2, 4],
  ].forEach(([id, n, m, g, r, e]) => hqI({ id, n, cat: 'construction', sub: 'roof', w: 2, d: 2, h: 1, cls: 'ground', gem: g, rar: r, exp: e, mat: m, up: 1,
    cols: m === 'metal' ? HQ_COL.metal : m === 'wood' ? ['#5b4a44', '#7a3a2c', '#3c4f6b', '#4f5d3a'] : m === 'brick' ? ['#b5583c', '#8e4a34', '#c98a5a'] : undefined }));
  /* stairs, pillars, balconies, garage doors, foundations, upper floors */
  [['stairs_wood', 'Wooden Stairs', 'wood', 12, 0, 2], ['stairs_concrete', 'Concrete Stairs', 'concrete', 15, 0, 2], ['stairs_metal', 'Spiral Metal Stairs', 'metal', 25, 1, 3],
    ['stairs_marble', 'Marble Staircase', 'stone', 60, 3, 5],
  ].forEach(([id, n, m, g, r, e]) => hqI({ id, n, cat: 'construction', sub: 'stairs', w: id === 'stairs_metal' ? 2 : 2, d: id === 'stairs_metal' ? 2 : 4, h: HQ_STORY, gem: g, rar: r, exp: e, mat: m, cols: HQ_COL[m] }));
  [['pillar_wood', 'Wooden Post', 'wood', 2, 0, 1], ['pillar_brick', 'Brick Pillar', 'brick', 3, 0, 1], ['pillar_concrete', 'Concrete Pillar', 'concrete', 3, 0, 1],
    ['pillar_steel', 'Steel Beam', 'metal', 5, 1, 2], ['pillar_marble', 'Marble Column', 'stone', 20, 3, 5],
  ].forEach(([id, n, m, g, r, e]) => hqI({ id, n, cat: 'construction', sub: 'pillar', w: 0.6, d: 0.6, h: HQ_STORY, gem: g, rar: r, exp: e, mat: m, sup: 1, cols: HQ_COL[m] }));
  [['balcony_wood', 'Wooden Balcony', 'wood', 14, 1, 2], ['balcony_iron', 'Iron Balcony', 'metal', 22, 2, 3], ['balcony_glass', 'Glass Balcony', 'glass', 40, 3, 5],
  ].forEach(([id, n, m, g, r, e]) => hqI({ id, n, cat: 'construction', sub: 'balcony', w: 2, d: 1, h: 1, cls: 'ground', gem: g, rar: r, exp: e, mat: m, up: 1, cols: HQ_COL[m] }));
  [['garage_roll', 'Roll-Up Garage Door', 'metal', 15, 0, 1], ['garage_wood', 'Carriage Garage Door', 'wood', 24, 1, 3], ['garage_glass', 'Glass Garage Door', 'glass', 55, 3, 5],
  ].forEach(([id, n, m, g, r, e]) => hqI({ id, n, cat: 'construction', sub: 'garagedoor', w: 3, d: 0.4, h: HQ_STORY, gem: g, rar: r, exp: e, mat: m, sup: 1, open: 1, anim: 'garage', cols: HQ_COL[m] }));
  [['found_concrete', 'Concrete Foundation', 'concrete', 3, 0, 1], ['found_stone', 'Stone Foundation', 'stone', 10, 2, 4],
  ].forEach(([id, n, m, g, r, e]) => hqI({ id, n, cat: 'construction', sub: 'foundation', w: 2, d: 2, h: 0.25, cls: 'base', gem: g, rar: r, exp: e, mat: m, lift: 0.25 }));
  [['slab_wood', 'Wooden Upper Floor', 'wood', 4, 0, 2], ['slab_concrete', 'Concrete Upper Floor', 'concrete', 5, 0, 2], ['slab_marble', 'Marble Upper Floor', 'stone', 16, 3, 5],
  ].forEach(([id, n, m, g, r, e]) => hqI({ id, n, cat: 'construction', sub: 'slab', w: 2, d: 2, h: 0.2, cls: 'ground', gem: g, rar: r, exp: e, mat: m, up: 1 }));

  /* ---------- property: roads, paths, driveways, parking (flat ground pieces) ---------- */
  [['road_straight', 'Road', 'road', 4, 4, 6, 0, 2], ['road_corner', 'Road Corner', 'road', 4, 4, 6, 0, 2], ['road_t', 'T Junction', 'road', 4, 4, 8, 0, 2],
    ['road_cross', 'Intersection', 'road', 4, 4, 10, 1, 2], ['road_cross_walk', 'Crosswalk', 'road', 4, 4, 8, 0, 2], ['road_end', 'Road End', 'road', 4, 4, 6, 0, 2],
    ['roundabout', 'Roundabout', 'road', 8, 8, 60, 2, 6], ['sidewalk', 'Sidewalk', 'walk', 2, 2, 2, 0, 1], ['walkway_stone', 'Stone Walkway', 'walk', 2, 2, 3, 0, 1],
    ['walkway_brick', 'Brick Path', 'walk', 2, 2, 3, 0, 1], ['driveway_concrete', 'Concrete Driveway', 'walk', 4, 4, 8, 0, 2], ['driveway_pavers', 'Paver Driveway', 'walk', 4, 4, 20, 2, 4],
    ['parking_lot', 'Parking Lot', 'park', 4, 4, 8, 0, 3], ['parking_space', 'Parking Space', 'park', 2, 4, 4, 0, 2], ['parking_ev', 'EV Charging Space', 'park', 2, 4, 30, 2, 5],
  ].forEach(([id, n, sub, w, d, g, r, e]) => hqI({ id, n, cat: 'property', sub, w, d, h: 0.05, cls: 'ground', gem: g, rar: r, exp: e }));

  /* ---------- buildings: whole-building blueprints (or build it yourself from pieces). fac: what it does, cap: residents it houses ---------- */
  [ // id, name, sub, w, d, stories, gem, rarity, land level, fac, cap, lux
    ['b_shack', 'Survivor Shack', 'home', 4, 4, 1, 150, 0, 1, 'home', 1, 0], ['b_cabin', 'Log Cabin', 'home', 6, 5, 1, 300, 0, 2, 'home', 2, 0],
    ['b_house', 'Family House', 'home', 7, 6, 2, 500, 1, 3, 'home', 3, 1], ['b_bungalow', 'Modern Bungalow', 'home', 8, 6, 1, 900, 1, 4, 'home', 3, 2],
    ['b_townhouse', 'Townhouse Row', 'home', 9, 5, 2, 1400, 2, 5, 'home', 5, 1], ['b_apartment', 'Apartment Block', 'home', 8, 7, 4, 2200, 2, 6, 'home', 8, 1],
    ['b_mansion', 'Mansion', 'home', 14, 11, 2, 5000, 4, 7, 'home', 6, 3], ['b_glassmansion', 'Glass Mansion', 'home', 14, 12, 2, 7500, 5, 9, 'home', 8, 3],
    ['b_grocery', 'Grocery Store', 'shop', 9, 7, 1, 450, 0, 3, 'grocery', 0, 1], ['b_restaurant', 'Diner', 'shop', 8, 7, 1, 500, 1, 3, 'restaurant', 0, 1],
    ['b_gas', 'Gas Station', 'shop', 10, 8, 1, 600, 1, 3, 'gas', 0, 1], ['b_mall', 'Shopping Mall', 'shop', 16, 12, 2, 4500, 3, 8, 'mall', 0, 2],
    ['b_dealer', 'Car Dealership', 'shop', 12, 9, 1, 2400, 3, 6, 'dealer', 0, 2], ['b_garage', 'Vehicle Garage', 'service', 8, 7, 1, 350, 0, 2, 'garage', 0, 0],
    ['b_workshop', 'Workshop', 'service', 7, 6, 1, 400, 0, 2, 'workshop', 0, 0], ['b_hospital', 'Hospital', 'service', 12, 10, 3, 3000, 3, 6, 'hospital', 0, 2],
    ['b_parkgarage', 'Parking Garage', 'service', 10, 10, 3, 1800, 2, 6, 'parking', 0, 1], ['b_greenhouse', 'Greenhouse', 'service', 8, 6, 1, 450, 1, 2, 'greenhouse', 0, 1],
    ['b_court', 'Basketball Court', 'fun', 10, 7, 0, 1000, 2, 3, 'court', 0, 1], ['b_pool', 'Swimming Pool', 'fun', 8, 6, 0, 750, 2, 3, 'pool', 0, 1],
    ['b_infinity', 'Infinity Pool', 'fun', 12, 7, 0, 3200, 4, 7, 'pool', 0, 3], ['b_park', 'Town Park', 'fun', 10, 10, 0, 500, 1, 3, 'park', 0, 1],
    ['b_arcade', 'Arcade', 'fun', 8, 7, 1, 900, 2, 4, 'arcade', 0, 2], ['b_gym', 'Gym', 'fun', 8, 7, 1, 800, 1, 4, 'gym', 0, 1],
    ['b_theater', 'Movie Theater', 'fun', 11, 9, 2, 2600, 3, 6, 'theater', 0, 2], ['b_hotel', 'Hotel', 'civic', 10, 9, 5, 3800, 3, 7, 'hotel', 12, 2],
    ['b_museum', 'Museum', 'civic', 12, 9, 2, 2800, 3, 6, 'museum', 0, 2], ['b_townhall', 'Town Hall', 'civic', 12, 10, 2, 4000, 4, 8, 'townhall', 0, 2],
    ['b_helipad', 'Helipad', 'civic', 6, 6, 0, 2000, 4, 7, 'helipad', 0, 3], ['b_office', 'Skyscraper', 'tower', 8, 8, 12, 6000, 4, 9, 'office', 20, 2],
    ['b_glasstower', 'Glass Tower', 'tower', 9, 9, 16, 9000, 5, 10, 'office', 30, 3], ['b_watertower', 'Water Tower', 'civic', 4, 4, 4, 300, 0, 2, '', 0, 0],
  ].forEach(([id, n, sub, w, d, st, gem, rar, exp, fac, cap, lux]) => hqI({ id, n, cat: 'buildings', sub, w, d, h: Math.max(0.3, st * HQ_STORY), st, gem, rar, exp, fac, cap, lux, bp: 1,
    cols: sub === 'home' || sub === 'shop' ? HQ_COL.paint : undefined }));

  /* ---------- landscaping ---------- */
  [['tree_oak', 'Oak Tree', 2, 2, 4, 8, 0, 1], ['tree_pine', 'Pine Tree', 2, 2, 5, 8, 0, 1], ['tree_birch', 'Birch Tree', 2, 2, 5, 10, 0, 1],
    ['tree_dead', 'Dead Tree', 2, 2, 4, 3, 0, 1], ['tree_palm', 'Palm Tree', 2, 2, 5, 18, 1, 3], ['tree_cherry', 'Cherry Blossom', 2, 2, 4, 40, 3, 5],
    ['tree_willow', 'Weeping Willow', 3, 3, 5, 45, 3, 5], ['bush', 'Bush', 1, 1, 1, 4, 0, 1], ['hedge', 'Hedge', 2, 0.8, 1.2, 6, 0, 1],
    ['topiary', 'Topiary', 1, 1, 2, 35, 2, 4], ['flowerbed', 'Flower Bed', 2, 1, 0.5, 8, 0, 1], ['flowerpot', 'Flower Pots', 1, 1, 1, 5, 0, 1],
    ['rock', 'Rock', 1, 1, 0.6, 2, 0, 1], ['boulder', 'Boulder', 2, 2, 1.5, 6, 0, 1], ['pond', 'Pond', 4, 3, 0.2, 60, 2, 3],
    ['fountain_small', 'Garden Fountain', 2, 2, 2, 50, 2, 3], ['gardenbed', 'Vegetable Bed', 2, 1, 0.5, 10, 0, 1], ['lawn_tufts', 'Wild Grass', 2, 2, 0.4, 1, 0, 1],
    ['bench_park', 'Park Bench', 2, 1, 1, 8, 0, 1], ['picnic', 'Picnic Table', 2, 2, 1, 12, 0, 2], ['birdbath', 'Bird Bath', 1, 1, 1.2, 15, 1, 2],
    ['gazebo', 'Gazebo', 4, 4, 3, 90, 2, 4], ['arch_vine', 'Vine Arch', 2, 1, 3, 30, 1, 3], ['sandbox', 'Sandbox', 2, 2, 0.4, 10, 0, 2],
    ['playground', 'Playground', 5, 4, 3, 120, 2, 4],
  ].forEach(([id, n, w, d, h, gem, rar, exp]) => hqI({ id, n, cat: 'landscaping', w, d, h, gem, rar, exp,
    cols: /^(flower|topiary|arch_vine)/.test(id) ? ['#ff6b8b', '#ffd34d', '#b07aff', '#ffffff', '#ff8a3d'] : /^(bench|picnic|gazebo|playground)/.test(id) ? HQ_COL.bright : undefined }));

  /* ---------- lighting (their glow colour is the colour variant) ---------- */
  [['streetlight', 'Streetlight', 1, 1, 5, 10, 0, 1], ['streetlight2', 'Double Streetlight', 1, 2, 5, 18, 1, 2], ['lamppost', 'Old Lamp Post', 1, 1, 3.5, 8, 0, 1],
    ['stringlights', 'String Lights', 4, 0.4, 3, 12, 0, 1], ['spotlight', 'Spotlight', 1, 1, 1, 10, 0, 1], ['floodtower', 'Floodlight Tower', 2, 2, 7, 45, 1, 3],
    ['pathlight', 'Path Lights', 2, 0.5, 0.6, 6, 0, 1], ['lantern', 'Lantern Post', 1, 1, 2, 9, 0, 1], ['tiki', 'Tiki Torches', 1, 1, 2, 10, 1, 2],
    ['neon_open', 'Neon "OPEN" Sign', 2, 0.4, 1, 25, 1, 2], ['neon_palm', 'Neon Palm', 1, 1, 3, 60, 3, 5], ['neon_arrow', 'Neon Arrow', 2, 0.4, 1.2, 30, 2, 3],
    ['uplight', 'Uplight', 1, 1, 0.4, 8, 0, 1], ['poollight', 'Pool Light Strip', 2, 0.4, 0.2, 14, 1, 3], ['chandelier_out', 'Garden Chandelier', 2, 2, 4, 140, 4, 6],
  ].forEach(([id, n, w, d, h, gem, rar, exp]) => hqI({ id, n, cat: 'lighting', w, d, h, gem, rar, exp, glow: 1, cols: /^neon/.test(id) ? HQ_COL.neon : HQ_COL.light }));

  /* ---------- vehicles (parked decorations; your own cars live in Vehicle Garages) ---------- */
  [['v_wreck', 'Burnt-Out Wreck', 3, 2, 1.5, 6, 0, 1], ['v_pickup', 'Rusty Pickup', 3, 2, 1.5, 25, 0, 1], ['v_bus', 'School Bus', 6, 2.5, 3, 70, 1, 3],
    ['v_foodtruck', 'Food Truck', 5, 2.5, 3, 90, 2, 3], ['v_rv', 'Camper RV', 5, 2.5, 3, 110, 2, 4], ['v_golf', 'Golf Cart', 2, 1.5, 1.5, 40, 1, 2],
    ['v_bike', 'Motorbike', 2, 1, 1.2, 30, 1, 2], ['v_boat', 'Boat on Trailer', 5, 2, 2, 150, 3, 5], ['v_heli', 'Helicopter', 6, 6, 3, 400, 4, 7],
    ['v_monster', 'Monster Truck', 4, 3, 3, 220, 3, 5], ['v_icecream', 'Ice Cream Truck', 5, 2.5, 3, 95, 2, 4], ['v_limo', 'Stretch Limo', 6, 2, 1.5, 260, 4, 6],
  ].forEach(([id, n, w, d, h, gem, rar, exp]) => hqI({ id, n, cat: 'vehicles', w, d, h, gem, rar, exp, cols: id === 'v_wreck' ? undefined : id === 'v_bus' ? ['#f2c230', '#e84a3c', '#3c8de8', '#46b86a'] : HQ_COL.bright }));

  /* ---------- protection: cartoon base defences (they only scare zombies off, never hurt) ---------- */
  [['p_turret', 'Foam Turret', 1, 1, 1.6, 60, 1, 1], ['p_turret2', 'Twin Light Turret', 2, 2, 2, 110, 2, 3], ['p_flame', 'Flame Jet Post', 1, 1, 1.4, 75, 2, 2],
    ['p_barrier', 'Energy Barrier', 2, 0.4, 1.6, 90, 2, 3], ['p_repel', 'Repeller Light', 1, 1, 2.2, 50, 1, 1], ['p_sonic', 'Sonic Emitter', 1, 1, 1.5, 70, 1, 2],
    ['p_alarm', 'Alarm Light', 0.6, 0.6, 1, 50, 0, 1], ['p_camera', 'Security Camera', 0.6, 0.6, 2.5, 55, 0, 1], ['p_tesla', 'Tesla Coil', 1, 1, 3, 140, 3, 4],
    ['p_gate', 'Motorized Gate', 4, 0.5, 2, 150, 2, 3], ['p_tower', 'Watchtower', 3, 3, 6, 150, 3, 4], ['p_searchlight', 'Searchlight Tower', 2, 2, 4, 120, 2, 3],
    ['p_sandbags', 'Sandbag Wall', 2, 0.8, 1, 50, 0, 1], ['p_barricade', 'Barricade', 2, 0.6, 1.2, 50, 0, 1],
  ].forEach(([id, n, w, d, h, gem, rar, exp]) => hqI({ id, n, cat: 'protection', w, d, h, gem, rar, exp, prot: 1, glow: /turret|flame|barrier|repel|alarm|tesla|search/.test(id) ? 1 : 0,
    cols: ['#e8b92c', '#3dd9ff', '#ff5a4a', '#7dff8a', '#c06bff'], anim: /gate/.test(id) ? 'gate' : undefined }));

  /* ---------- luxury ---------- */
  [['x_statue', 'Golden Statue', 2, 2, 4, 180, 4, 5], ['x_fountain', 'Marble Fountain', 4, 4, 3, 260, 4, 6], ['x_aquarium', 'Aquarium Wall', 4, 1, 3, 220, 4, 6],
    ['x_hottub', 'Hot Tub', 3, 3, 1, 150, 3, 5], ['x_firepit', 'Luxury Fire Pit', 2, 2, 0.6, 100, 3, 4], ['x_cinema', 'Outdoor Cinema Screen', 6, 1, 4, 240, 4, 6],
    ['x_arch', 'Crystal Arch', 4, 1, 5, 280, 5, 8], ['x_carpet', 'Red Carpet', 2, 6, 0.05, 100, 3, 5], ['x_sculpture', 'Modern Sculpture', 2, 2, 3, 160, 4, 6],
    ['x_cabana', 'Pool Cabana', 3, 3, 3, 170, 3, 5], ['x_yacht', 'Yacht Display', 8, 3, 4, 300, 5, 8], ['x_gold_gate', 'Golden Gate', 4, 0.5, 3, 250, 4, 7],
    ['x_lounger', 'Sun Loungers', 2, 2, 0.6, 100, 2, 4], ['x_bar', 'Outdoor Bar', 4, 2, 2, 190, 4, 6],
  ].forEach(([id, n, w, d, h, gem, rar, exp]) => hqI({ id, n, cat: 'luxury', w, d, h, gem, rar, exp, lux: 3, cols: /statue|gate|arch|sculpture/.test(id) ? HQ_COL.gold : undefined, cls: id === 'x_carpet' ? 'ground' : 'solid' }));

  /* ---------- seasonal (sold only in their season; kept forever once owned) ---------- */
  [['s_xtree', 'Town Christmas Tree', 3, 3, 7, 120, 3, 'christmas'], ['s_snowman', 'Snowman', 1, 1, 2, 30, 1, 'winter'], ['s_reindeer', 'Light-Up Reindeer', 2, 1, 2, 45, 2, 'christmas'],
    ['s_gingerbread', 'Gingerbread House', 3, 3, 3, 90, 3, 'christmas'], ['s_candycane', 'Candy Cane Lights', 1, 1, 2, 25, 1, 'christmas'], ['s_iceslide', 'Ice Slide', 4, 2, 2, 80, 2, 'winter'],
    ['s_pumpkins', 'Pumpkin Patch', 2, 2, 0.6, 30, 1, 'fall'], ['s_jackolantern', 'Giant Jack-o\'-Lantern', 2, 2, 2, 70, 2, 'halloween'], ['s_scarecrow', 'Scarecrow', 1, 1, 2.5, 25, 1, 'fall'],
    ['s_hauntarch', 'Haunted Arch', 4, 1, 4, 110, 3, 'halloween'], ['s_leafpile', 'Leaf Pile', 2, 2, 0.6, 10, 0, 'fall'], ['s_flowerarch', 'Spring Flower Arch', 3, 1, 3, 60, 2, 'spring'],
    ['s_tulips', 'Tulip Field', 4, 2, 0.6, 35, 1, 'spring'], ['s_umbrella', 'Beach Umbrella', 2, 2, 2.5, 20, 0, 'summer'], ['s_flamingo', 'Pool Flamingo', 2, 2, 1, 30, 1, 'summer'],
    ['s_tikibar', 'Tiki Bar', 4, 2, 3, 120, 3, 'summer'],
  ].forEach(([id, n, w, d, h, gem, rar, sea]) => hqI({ id, n, cat: 'seasonal', w, d, h, gem, rar, sea, glow: /tree|reindeer|candy|jack|haunt|tiki/.test(id) ? 1 : 0 }));

  /* ---------- exclusive prestige-rank rewards (never sold: reaching the rank gives one) ---------- */
  [['k_flag', 'Survivor Flagpole', 1, 1, 6, 1], ['k_banner', 'Town Banner Arch', 4, 1, 4, 2], ['k_bust', "Founder's Bust", 1, 1, 2.5, 3],
    ['k_obelisk', 'Estate Obelisk', 2, 2, 6, 4], ['k_beacon', 'Compound Beacon', 2, 2, 5, 5], ['k_clock', 'Town Clock Tower', 4, 4, 10, 6],
    ['k_monument', 'City Monument', 5, 5, 7, 7], ['k_goldcar', 'Golden Car Statue', 4, 3, 3, 8], ['k_legend', 'Legend Statue', 4, 4, 9, 9],
  ].forEach(([id, n, w, d, h, rk]) => hqI({ id, n, cat: 'luxury', w, d, h, gem: 0, rar: Math.min(5, 1 + (rk >> 1)), how: 'rank:' + rk, lux: 2, glow: rk >= 5 ? 1 : 0 }));

  /* ---------- prestige ranks (Base Prestige) ---------- */
  // tuned by simulating sensible bases (92-hq-core.js hqPrestige): the intro reaches rank 1, a first evening rank 2, a
  // week rank 4, a month rank 6, a full Apocalypse Metropolis about rank 9
  const HQ_RANKS = [
    { i: 0, n: 'Empty Lot', at: 0 }, { i: 1, n: 'Beginner Builder', at: 50 }, { i: 2, n: 'Survivor', at: 400 }, { i: 3, n: 'Architect', at: 1500 },
    { i: 4, n: 'Estate Owner', at: 3500 }, { i: 5, n: 'Compound Founder', at: 7000 }, { i: 6, n: 'Town Developer', at: 12000 },
    { i: 7, n: 'City Architect', at: 18000 }, { i: 8, n: 'Wasteland Tycoon', at: 25000 }, { i: 9, n: 'Apocalypse Legend', at: 34000 },
  ];
