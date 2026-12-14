  /* ================= SURVIVOR HEADQUARTERS: the configuration =================
     Everything the headquarters is made of is defined here (and in 91b-hq-layout.js for the floor plans), so new tiers,
     rooms, furniture, survivors, trophies and missions are added by adding a line, not by touching the code that uses them.
       91-hq-data.js    tiers, rooms, materials, furniture, surfaces, lighting, survivors, missions, trophies (this file)
       91b-hq-layout.js the floor plan of every tier (rooms as rectangles of grid cells, doors, stairs, car slots, yard)
       92-hq-core.js    the save (S.hq), buying, crafting, upgrading, materials, missions, trophies, survivors, city hooks
       93-hq-models.js  the low-poly models: furniture, trophies, people (the avatar and the survivors)
       94-hq-world.js   the 3D headquarters: building every tier, seasons, day and night, the garage, walking, the camera
       95-hq-ui.js      the menus, build and decorate mode, the construction show, the home-screen button
       96-hq-life.js    the survivors' day, conversations and the activities (hoops, arcade, pool, gardening, stats)
     Units: one grid cell is HQ_CELL world units (about a metre; a person is about 36 units tall, a car 48-72 long). */
  const HQ_CELL = 20;
  const HQ_RAR = [
    { id: 'common', n: 'Common', c: '#b9c0cc' }, { id: 'rare', n: 'Rare', c: '#4da3ff' }, { id: 'epic', n: 'Epic', c: '#a35cff' },
    { id: 'legendary', n: 'Legendary', c: '#ffc531' }, { id: 'mythical', n: 'Mythical', c: '#ff4d6d' },
  ];
  // construction materials, found in the city (crates, garages, warehouses, ruined shops) and given by missions
  const HQ_MATS = [
    { id: 'wood', n: 'Wood', c: '#b07a45', ic: 'plank' }, { id: 'scrap', n: 'Scrap Metal', c: '#8f98a6', ic: 'scrap' },
    { id: 'concrete', n: 'Concrete', c: '#b8b2a6', ic: 'brick' }, { id: 'glass', n: 'Glass', c: '#8fd8ff', ic: 'glass' },
    { id: 'elec', n: 'Electronics', c: '#5fe08a', ic: 'chip' }, { id: 'fabric', n: 'Fabric', c: '#e0709a', ic: 'cloth' },
    { id: 'mech', n: 'Mechanical Parts', c: '#ffb14a', ic: 'gear' }, { id: 'rare', n: 'Rare Decor', c: '#ff4d6d', ic: 'gem' },
  ];
  const HQ_MBY = Object.fromEntries(HQ_MATS.map(m => [m.id, m]));

  // the rooms. fn: what the room is for (used by survivors, missions and the menus); each one has its own look in 94-hq-world.js
  const HQ_ROOMS = [
    { id: 'garage', n: 'Vehicle Garage', fn: 'Park, inspect and drive out your cars', ic: 'car' },
    { id: 'living', n: 'Living Quarters', fn: 'Rest and hang out; survivors relax here', ic: 'couch' },
    { id: 'storage', n: 'Storage', fn: 'Holds your materials and stored furniture', ic: 'box' },
    { id: 'workshop', n: 'Workshop', fn: 'Craft furniture from materials', ic: 'wrench' },
    { id: 'trophy', n: 'Trophy Room', fn: 'Your achievements as real trophies', ic: 'trophy' },
    { id: 'generator', n: 'Generator Room', fn: 'Powers lights, neon and the night look', ic: 'bolt' },
    { id: 'ent', n: 'Entertainment Room', fn: 'Arcade cabinets, pool table and TV', ic: 'game' },
    { id: 'warehouse', n: 'Storage Warehouse', fn: 'Big storage: more furniture slots and material finds', ic: 'box' },
    { id: 'greenhouse', n: 'Greenhouse', fn: 'Grow plants for materials and decorations', ic: 'leaf' },
    { id: 'comms', n: 'Communications Center', fn: 'Radio for survivor signals and daily jobs', ic: 'radio' },
    { id: 'court', n: 'Indoor Basketball Court', fn: 'Shoot hoops', ic: 'ball' },
    { id: 'rooftop', n: 'Rooftop Lounge', fn: 'A view over the dead city', ic: 'sun' },
    { id: 'bedroom', n: 'Luxury Bedroom', fn: 'Your own suite', ic: 'bed' },
    { id: 'pool', n: 'Indoor Swimming Pool', fn: 'Swim and relax', ic: 'wave' },
    { id: 'showroom', n: 'Private Vehicle Showroom', fn: 'Rotating platforms for your best cars', ic: 'star' },
    { id: 'observatory', n: 'Observatory', fn: 'Telescope and star map', ic: 'moon' },
    { id: 'helipad', n: 'Helicopter Display Pad', fn: 'A helicopter on display', ic: 'heli' },
    { id: 'bunker', n: 'Underground Bunker', fn: 'Safe room, armory display and supplies', ic: 'shield' },
    { id: 'museum', n: 'Museum of Rare Collectibles', fn: 'Rare finds, collectibles and legendary trophies', ic: 'gem' },
    { id: 'yard', n: 'Yard', fn: 'Outdoor space: trees, plants and outdoor furniture', ic: 'tree', out: true },
    { id: 'courtyard', n: 'Courtyard', fn: 'A landscaped courtyard', ic: 'tree', out: true },
  ];
  const HQ_RBY = Object.fromEntries(HQ_ROOMS.map(r => [r.id, r]));

  // The ten tiers. Each upgrade rebuilds the property (see 91b-hq-layout.js); purchases and placed furniture are kept.
  // Prices: the brief asked for $5k .. $20M. This game pays about $7-55 a kill and a few thousand a run, so those prices
  // would take years; these are scaled to the real economy (about weeks of play to reach tier 10), with a level gate and
  // materials so each tier also asks you to go out and scavenge.
  const HQ_TIERS = [
    { t: 1, n: 'Abandoned Garage', cash: 0, lvl: 1, mats: {}, cars: 1, rooms: ['garage', 'living', 'storage', 'workshop', 'yard'], txt: 'A rusty garage on a dead-end street. It is yours.' },
    { t: 2, n: 'Restored Workshop', cash: 2500, lvl: 2, mats: { wood: 12, scrap: 10 }, cars: 2, rooms: ['trophy'], txt: 'Patched walls, working lights and a real workbench.' },
    { t: 3, n: 'Survivor Hideout', cash: 8000, lvl: 4, mats: { wood: 20, scrap: 20, concrete: 10 }, cars: 4, rooms: ['generator'], txt: 'Fortified walls, a generator and room for friends.' },
    { t: 4, n: 'Reinforced Warehouse', cash: 20000, lvl: 7, mats: { scrap: 35, concrete: 30, glass: 10 }, cars: 6, rooms: ['warehouse', 'ent'], txt: 'A whole warehouse: storage and an entertainment room.' },
    { t: 5, n: 'Survivor Station', cash: 40000, lvl: 10, mats: { concrete: 45, glass: 25, elec: 15, wood: 20 }, cars: 8, rooms: ['greenhouse', 'comms'], txt: 'A second floor, a greenhouse and a radio room.' },
    { t: 6, n: 'Private Compound', cash: 75000, lvl: 14, mats: { concrete: 70, glass: 40, elec: 25, fabric: 20 }, cars: 12, rooms: ['court', 'rooftop', 'courtyard'], txt: 'Walls all round, a basketball court and a rooftop lounge.' },
    { t: 7, n: 'Luxury Headquarters', cash: 125000, lvl: 18, mats: { glass: 70, elec: 40, fabric: 40, mech: 30 }, cars: 16, rooms: ['bedroom', 'pool', 'showroom'], txt: 'Glass, marble, a pool and a private showroom.' },
    { t: 8, n: 'Wasteland Estate', cash: 200000, lvl: 23, mats: { concrete: 110, mech: 60, elec: 55, rare: 5 }, cars: 20, rooms: ['helipad', 'observatory'], txt: 'An estate with a helipad and an observatory dome.' },
    { t: 9, n: 'Underground Sanctuary', cash: 300000, lvl: 28, mats: { concrete: 160, mech: 85, elec: 85, rare: 12 }, cars: 30, rooms: ['bunker', 'museum'], txt: 'A bunker and a museum dug deep under the estate.' },
    { t: 10, n: 'Apocalypse City', cash: 450000, lvl: 34, mats: { concrete: 220, glass: 120, mech: 120, elec: 120, rare: 25 }, cars: 50, rooms: [], txt: 'A fortress city of your own. You made it.' },
  ];
  const hqRoomsAt = t => HQ_TIERS.filter(q => q.t <= t).flatMap(q => q.rooms);

  /* ---------- furniture and decorations ----------
     id, n name, c category, r rarity (0 common .. 4 mythical), w/d footprint in cells, h height in cells (for the
     preview and the trophy shelves), at: 'in' indoors, 'out' outdoors, 'any', 'wall' (hangs on a wall), fn: what it does
     (seat, bed, tv, arcade, pool, hoop, plant, light, neon, store, case, water, fire, music, gym, cook),
     p: cash price (0 = not sold), m: materials (crafted at the workshop: cash p plus these), how: how it is earned when
     not sold ('start' you own it from the beginning, 'mis:<id>' a headquarters mission, 'ach:<id>' an achievement,
     'find' found in the city, 'sea:<season>' a seasonal reward, 'surv:<id>' a survivor's gift, 'tier:<n>' reaching a tier).
     Items marked how are never for sale; the rest are bought or crafted. Model for each id: hqModel(id) in 93-hq-models.js. */
  const HQ_FURN = [
    // seating
    { id: 'couch_old', n: 'Old Couch', c: 'seat', r: 0, w: 3, d: 1, h: 1, at: 'in', fn: 'seat', how: 'start' },
    { id: 'armchair', n: 'Armchair', c: 'seat', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'seat', p: 450, m: { wood: 2, fabric: 2 } },
    { id: 'beanbag', n: 'Beanbag', c: 'seat', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'seat', p: 300, m: { fabric: 3 } },
    { id: 'sofa', n: 'Leather Sofa', c: 'seat', r: 1, w: 3, d: 1, h: 1, at: 'in', fn: 'seat', p: 1800, m: { wood: 4, fabric: 6 } },
    { id: 'sectional', n: 'Corner Sectional', c: 'seat', r: 2, w: 3, d: 3, h: 1, at: 'in', fn: 'seat', p: 5200, m: { wood: 6, fabric: 12 } },
    { id: 'recliner', n: 'Recliner', c: 'seat', r: 1, w: 1, d: 2, h: 1, at: 'in', fn: 'seat', p: 1200, m: { fabric: 4, mech: 2 } },
    { id: 'gaming_chair', n: 'Gaming Chair', c: 'seat', r: 1, w: 1, d: 1, h: 2, at: 'in', fn: 'seat', p: 1500, m: { fabric: 3, mech: 2 } },
    { id: 'bar_stool', n: 'Bar Stool', c: 'seat', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'seat', p: 220, m: { scrap: 2 } },
    { id: 'bench_wood', n: 'Wooden Bench', c: 'seat', r: 0, w: 2, d: 1, h: 1, at: 'any', fn: 'seat', p: 350, m: { wood: 4 } },
    { id: 'throne_skull', n: 'Bone Throne', c: 'seat', r: 4, w: 2, d: 2, h: 3, at: 'in', fn: 'seat', how: 'mis:tier10' },
    // beds
    { id: 'mattress', n: 'Floor Mattress', c: 'bed', r: 0, w: 2, d: 3, h: 1, at: 'in', fn: 'bed', how: 'start' },
    { id: 'bed_single', n: 'Single Bed', c: 'bed', r: 0, w: 2, d: 3, h: 1, at: 'in', fn: 'bed', p: 700, m: { wood: 4, fabric: 3 } },
    { id: 'bed_bunk', n: 'Bunk Bed', c: 'bed', r: 1, w: 2, d: 3, h: 2, at: 'in', fn: 'bed', p: 1400, m: { scrap: 6, fabric: 4 } },
    { id: 'bed_double', n: 'Double Bed', c: 'bed', r: 1, w: 3, d: 3, h: 1, at: 'in', fn: 'bed', p: 2400, m: { wood: 6, fabric: 6 } },
    { id: 'bed_king', n: 'King Bed', c: 'bed', r: 2, w: 3, d: 4, h: 2, at: 'in', fn: 'bed', p: 7500, m: { wood: 10, fabric: 12 } },
    { id: 'bed_canopy', n: 'Canopy Bed', c: 'bed', r: 3, w: 3, d: 4, h: 3, at: 'in', fn: 'bed', p: 22000, m: { wood: 14, fabric: 18, rare: 2 } },
    { id: 'hammock', n: 'Hammock', c: 'bed', r: 1, w: 3, d: 1, h: 2, at: 'out', fn: 'bed', p: 900, m: { wood: 4, fabric: 4 } },
    // tables and desks
    { id: 'crate_table', n: 'Crate Table', c: 'table', r: 0, w: 1, d: 1, h: 1, at: 'any', how: 'start' },
    { id: 'coffee_table', n: 'Coffee Table', c: 'table', r: 0, w: 2, d: 1, h: 1, at: 'in', p: 400, m: { wood: 3 } },
    { id: 'dining_table', n: 'Dining Table', c: 'table', r: 1, w: 3, d: 2, h: 1, at: 'in', p: 1600, m: { wood: 8 } },
    { id: 'desk_metal', n: 'Metal Desk', c: 'table', r: 0, w: 2, d: 1, h: 1, at: 'in', p: 600, m: { scrap: 5 } },
    { id: 'gaming_setup', n: 'Gaming Setup', c: 'table', r: 2, w: 2, d: 1, h: 2, at: 'in', fn: 'tv', p: 6500, m: { elec: 10, scrap: 4 } },
    { id: 'workbench_old', n: 'Old Workbench', c: 'table', r: 0, w: 2, d: 1, h: 1, at: 'in', fn: 'craft', how: 'start' },
    { id: 'workbench_pro', n: 'Pro Workbench', c: 'table', r: 2, w: 3, d: 1, h: 2, at: 'in', fn: 'craft', p: 6000, m: { scrap: 12, mech: 8 } },
    { id: 'map_table', n: 'War Map Table', c: 'table', r: 2, w: 2, d: 2, h: 1, at: 'in', p: 4200, m: { wood: 6, elec: 4 } },
    { id: 'bar_counter', n: 'Bar Counter', c: 'table', r: 1, w: 3, d: 1, h: 1, at: 'in', fn: 'cook', p: 2600, m: { wood: 8, glass: 4 } },
    { id: 'kitchen_island', n: 'Kitchen Island', c: 'table', r: 1, w: 3, d: 2, h: 1, at: 'in', fn: 'cook', p: 3200, m: { concrete: 6, wood: 4 } },
    { id: 'picnic_table', n: 'Picnic Table', c: 'table', r: 0, w: 3, d: 2, h: 1, at: 'out', fn: 'seat', p: 650, m: { wood: 6 } },
    // electronics
    { id: 'tv_crt', n: 'CRT Television', c: 'tech', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'tv', how: 'start' },
    { id: 'tv_flat', n: 'Flat TV', c: 'tech', r: 1, w: 2, d: 1, h: 2, at: 'in', fn: 'tv', p: 2200, m: { elec: 5, glass: 2 } },
    { id: 'tv_huge', n: 'Cinema Screen', c: 'tech', r: 2, w: 4, d: 1, h: 3, at: 'in', fn: 'tv', p: 9000, m: { elec: 12, glass: 6 } },
    { id: 'radio_old', n: 'Old Radio', c: 'tech', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'music', p: 250, m: { elec: 1 } },
    { id: 'ham_radio', n: 'Ham Radio Station', c: 'tech', r: 2, w: 2, d: 1, h: 2, at: 'in', fn: 'music', p: 5500, m: { elec: 10, scrap: 4 } },
    { id: 'jukebox', n: 'Jukebox', c: 'tech', r: 2, w: 1, d: 1, h: 2, at: 'in', fn: 'music', p: 6800, m: { elec: 8, glass: 4 } },
    { id: 'speakers', n: 'Speaker Stack', c: 'tech', r: 1, w: 1, d: 1, h: 2, at: 'in', fn: 'music', p: 1700, m: { elec: 4, wood: 2 } },
    { id: 'monitors', n: 'Security Monitors', c: 'tech', r: 2, w: 2, d: 1, h: 2, at: 'in', fn: 'tv', p: 4800, m: { elec: 10 } },
    { id: 'satellite', n: 'Satellite Dish', c: 'tech', r: 1, w: 2, d: 2, h: 2, at: 'out', p: 2800, m: { scrap: 6, elec: 4 } },
    // kitchen
    { id: 'fridge_old', n: 'Old Fridge', c: 'kitchen', r: 0, w: 1, d: 1, h: 2, at: 'in', fn: 'cook', p: 500, m: { scrap: 4 } },
    { id: 'fridge_steel', n: 'Steel Fridge', c: 'kitchen', r: 1, w: 2, d: 1, h: 2, at: 'in', fn: 'cook', p: 2000, m: { scrap: 6, elec: 3 } },
    { id: 'stove', n: 'Stove', c: 'kitchen', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'cook', p: 650, m: { scrap: 5 } },
    { id: 'sink', n: 'Sink Counter', c: 'kitchen', r: 0, w: 2, d: 1, h: 1, at: 'in', fn: 'cook', p: 550, m: { scrap: 3, wood: 2 } },
    { id: 'coffee_machine', n: 'Coffee Machine', c: 'kitchen', r: 1, w: 1, d: 1, h: 1, at: 'in', fn: 'cook', p: 900, m: { elec: 2, scrap: 2 } },
    { id: 'vending_soda', n: 'Soda Machine', c: 'kitchen', r: 1, w: 1, d: 1, h: 2, at: 'in', p: 2400, m: { elec: 4, glass: 2 } },
    { id: 'vending_snack', n: 'Snack Machine', c: 'kitchen', r: 1, w: 1, d: 1, h: 2, at: 'in', p: 2400, m: { elec: 4, glass: 2 } },
    { id: 'water_cooler', n: 'Water Cooler', c: 'kitchen', r: 0, w: 1, d: 1, h: 1, at: 'in', p: 350, m: { scrap: 2 } },
    // games and sport
    { id: 'arcade_zombie', n: 'Arcade: Zombie Smash', c: 'games', r: 2, w: 1, d: 1, h: 2, at: 'in', fn: 'arcade', p: 5000, m: { elec: 8, wood: 2 } },
    { id: 'arcade_racer', n: 'Arcade: Road Rage', c: 'games', r: 2, w: 1, d: 2, h: 2, at: 'in', fn: 'arcade', p: 6200, m: { elec: 10, mech: 2 } },
    { id: 'claw_machine', n: 'Claw Machine', c: 'games', r: 2, w: 1, d: 1, h: 2, at: 'in', fn: 'arcade', p: 5600, m: { elec: 6, glass: 4 } },
    { id: 'pinball', n: 'Pinball Table', c: 'games', r: 2, w: 1, d: 2, h: 2, at: 'in', fn: 'arcade', p: 5800, m: { elec: 8, glass: 2 } },
    { id: 'pool_table', n: 'Pool Table', c: 'games', r: 1, w: 3, d: 2, h: 1, at: 'in', fn: 'pool', p: 3800, m: { wood: 8, fabric: 4 } },
    { id: 'ping_pong', n: 'Ping-Pong Table', c: 'games', r: 1, w: 3, d: 2, h: 1, at: 'in', p: 2100, m: { wood: 6 } },
    { id: 'foosball', n: 'Foosball Table', c: 'games', r: 1, w: 2, d: 1, h: 1, at: 'in', p: 1900, m: { wood: 4, scrap: 2 } },
    { id: 'dartboard', n: 'Dartboard', c: 'games', r: 0, w: 1, d: 1, h: 1, at: 'wall', p: 300, m: { wood: 1 } },
    { id: 'hoop', n: 'Basketball Hoop', c: 'games', r: 1, w: 2, d: 1, h: 3, at: 'any', fn: 'hoop', p: 1600, m: { scrap: 6 } },
    { id: 'punching_bag', n: 'Punching Bag', c: 'games', r: 0, w: 1, d: 1, h: 2, at: 'in', fn: 'gym', p: 700, m: { fabric: 3 } },
    { id: 'weight_bench', n: 'Weight Bench', c: 'games', r: 1, w: 1, d: 2, h: 1, at: 'in', fn: 'gym', p: 1300, m: { scrap: 6 } },
    { id: 'treadmill', n: 'Treadmill', c: 'games', r: 1, w: 1, d: 2, h: 2, at: 'in', fn: 'gym', p: 2600, m: { mech: 4, elec: 2 } },
    // lighting and neon
    { id: 'bulb', n: 'Hanging Bulb', c: 'light', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'light', how: 'start' },
    { id: 'floor_lamp', n: 'Floor Lamp', c: 'light', r: 0, w: 1, d: 1, h: 2, at: 'in', fn: 'light', p: 400, m: { scrap: 2, elec: 1 } },
    { id: 'desk_lamp', n: 'Desk Lamp', c: 'light', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'light', p: 200, m: { elec: 1 } },
    { id: 'lava_lamp', n: 'Lava Lamp', c: 'light', r: 1, w: 1, d: 1, h: 1, at: 'in', fn: 'light', p: 800, m: { glass: 2, elec: 1 } },
    { id: 'string_lights', n: 'String Lights', c: 'light', r: 1, w: 3, d: 1, h: 1, at: 'wall', fn: 'light', p: 700, m: { elec: 2 } },
    { id: 'lantern', n: 'Camp Lantern', c: 'light', r: 0, w: 1, d: 1, h: 1, at: 'any', fn: 'light', p: 250, m: { scrap: 1, glass: 1 } },
    { id: 'lamp_post', n: 'Street Lamp', c: 'light', r: 1, w: 1, d: 1, h: 3, at: 'out', fn: 'light', p: 1500, m: { scrap: 6, elec: 2 } },
    { id: 'spotlight', n: 'Spotlight', c: 'light', r: 1, w: 1, d: 1, h: 2, at: 'any', fn: 'light', p: 1300, m: { scrap: 3, elec: 3 } },
    { id: 'chandelier', n: 'Crystal Chandelier', c: 'light', r: 3, w: 2, d: 2, h: 1, at: 'in', fn: 'light', p: 26000, m: { glass: 20, rare: 2 } },
    { id: 'neon_skull', n: 'Neon Skull', c: 'light', r: 2, w: 2, d: 1, h: 2, at: 'wall', fn: 'neon', p: 3800, m: { elec: 5, glass: 3 } },
    { id: 'neon_open', n: 'Neon: OPEN', c: 'light', r: 1, w: 2, d: 1, h: 1, at: 'wall', fn: 'neon', p: 2200, m: { elec: 3, glass: 2 } },
    { id: 'neon_deb', n: 'Neon: DEAD END BLVD', c: 'light', r: 3, w: 4, d: 1, h: 2, at: 'wall', fn: 'neon', how: 'mis:neon_all' },
    { id: 'neon_arrow', n: 'Neon Arrow', c: 'light', r: 1, w: 2, d: 1, h: 1, at: 'wall', fn: 'neon', p: 2000, m: { elec: 3, glass: 2 } },
    { id: 'neon_heart', n: 'Neon Heart', c: 'light', r: 2, w: 1, d: 1, h: 1, at: 'wall', fn: 'neon', p: 3000, m: { elec: 4, glass: 2 } },
    // decor
    { id: 'boxes', n: 'Cardboard Boxes', c: 'decor', r: 0, w: 1, d: 1, h: 1, at: 'any', fn: 'store', how: 'start' },
    { id: 'crates', n: 'Supply Crates', c: 'decor', r: 0, w: 2, d: 1, h: 1, at: 'any', fn: 'store', p: 200, m: { wood: 3 } },
    { id: 'tires', n: 'Tire Stack', c: 'decor', r: 0, w: 1, d: 1, h: 1, at: 'any', p: 120, m: { scrap: 1 } },
    { id: 'barrels', n: 'Oil Drums', c: 'decor', r: 0, w: 1, d: 1, h: 1, at: 'any', p: 180, m: { scrap: 2 } },
    { id: 'tool_wall', n: 'Tool Wall', c: 'decor', r: 1, w: 2, d: 1, h: 2, at: 'wall', p: 1100, m: { scrap: 4, wood: 2 } },
    { id: 'shelf', n: 'Metal Shelf', c: 'decor', r: 0, w: 2, d: 1, h: 2, at: 'in', fn: 'store', p: 450, m: { scrap: 4 } },
    { id: 'bookshelf', n: 'Bookshelf', c: 'decor', r: 0, w: 2, d: 1, h: 2, at: 'in', p: 800, m: { wood: 6 } },
    { id: 'bookshelf_tall', n: 'Library Wall', c: 'decor', r: 2, w: 3, d: 1, h: 3, at: 'in', p: 4500, m: { wood: 14 } },
    { id: 'rug_small', n: 'Small Rug', c: 'decor', r: 0, w: 2, d: 1, h: 0, at: 'in', p: 200, m: { fabric: 2 } },
    { id: 'rug_big', n: 'Big Rug', c: 'decor', r: 1, w: 3, d: 2, h: 0, at: 'in', p: 900, m: { fabric: 5 } },
    { id: 'rug_round', n: 'Round Rug', c: 'decor', r: 1, w: 2, d: 2, h: 0, at: 'in', p: 700, m: { fabric: 4 } },
    { id: 'painting_land', n: 'Landscape Painting', c: 'decor', r: 1, w: 2, d: 1, h: 1, at: 'wall', p: 1200, m: { wood: 1, fabric: 1 } },
    { id: 'painting_abstract', n: 'Abstract Painting', c: 'decor', r: 1, w: 2, d: 1, h: 1, at: 'wall', p: 1400, m: { wood: 1, fabric: 1 } },
    { id: 'painting_zombie', n: 'Portrait of a Zombie', c: 'decor', r: 2, w: 1, d: 1, h: 2, at: 'wall', p: 4200, m: { wood: 2, rare: 1 } },
    { id: 'poster', n: 'Movie Poster', c: 'decor', r: 0, w: 1, d: 1, h: 1, at: 'wall', p: 150, m: { fabric: 1 } },
    { id: 'clock', n: 'Wall Clock', c: 'decor', r: 0, w: 1, d: 1, h: 1, at: 'wall', p: 250, m: { wood: 1, mech: 1 } },
    { id: 'mirror', n: 'Tall Mirror', c: 'decor', r: 1, w: 1, d: 1, h: 2, at: 'wall', p: 900, m: { glass: 3 } },
    { id: 'globe', n: 'Old Globe', c: 'decor', r: 1, w: 1, d: 1, h: 1, at: 'in', p: 1000, m: { wood: 2, mech: 1 } },
    { id: 'safe', n: 'Safe', c: 'decor', r: 1, w: 1, d: 1, h: 1, at: 'in', fn: 'store', p: 1800, m: { scrap: 8, mech: 2 } },
    { id: 'gun_rack', n: 'Weapon Display', c: 'decor', r: 2, w: 2, d: 1, h: 2, at: 'wall', p: 5000, m: { wood: 4, scrap: 6 } },
    { id: 'katana_rack', n: 'Blade Rack', c: 'decor', r: 2, w: 2, d: 1, h: 1, at: 'wall', p: 4600, m: { wood: 3, scrap: 4 } },
    { id: 'mannequin', n: 'Armor Mannequin', c: 'decor', r: 2, w: 1, d: 1, h: 2, at: 'in', p: 4400, m: { fabric: 4, scrap: 6 } },
    { id: 'drum_kit', n: 'Drum Kit', c: 'decor', r: 2, w: 2, d: 2, h: 1, at: 'in', fn: 'music', p: 5200, m: { wood: 4, scrap: 4, mech: 2 } },
    { id: 'guitar', n: 'Electric Guitar', c: 'decor', r: 1, w: 1, d: 1, h: 2, at: 'in', fn: 'music', p: 1900, m: { wood: 2, elec: 2 } },
    { id: 'piano', n: 'Grand Piano', c: 'decor', r: 3, w: 3, d: 3, h: 2, at: 'in', fn: 'music', p: 30000, m: { wood: 20, mech: 6, rare: 2 } },
    { id: 'aquarium', n: 'Fish Tank', c: 'decor', r: 1, w: 2, d: 1, h: 2, at: 'in', fn: 'water', p: 2600, m: { glass: 6, elec: 2 } },
    { id: 'aquarium_big', n: 'Reef Aquarium', c: 'decor', r: 3, w: 4, d: 1, h: 3, at: 'in', fn: 'water', p: 28000, m: { glass: 24, elec: 8, rare: 2 } },
    { id: 'trophy_case', n: 'Trophy Case', c: 'decor', r: 1, w: 2, d: 1, h: 2, at: 'in', fn: 'case', p: 2400, m: { wood: 4, glass: 4 } },
    { id: 'display_case', n: 'Glass Display Case', c: 'decor', r: 2, w: 1, d: 1, h: 2, at: 'in', fn: 'case', p: 3600, m: { glass: 6, scrap: 2 } },
    { id: 'statue_zombie', n: 'Zombie Statue', c: 'decor', r: 2, w: 1, d: 1, h: 2, at: 'any', p: 5400, m: { concrete: 10 } },
    { id: 'statue_hero', n: 'Survivor Statue', c: 'decor', r: 3, w: 2, d: 2, h: 3, at: 'any', p: 24000, m: { concrete: 24, rare: 2 } },
    { id: 'statue_gold', n: 'Golden Survivor', c: 'decor', r: 4, w: 2, d: 2, h: 3, at: 'any', how: 'mis:all_rooms' },
    { id: 'car_statue', n: 'Golden Car Sculpture', c: 'decor', r: 4, w: 3, d: 2, h: 2, at: 'any', how: 'mis:cars_20' },
    { id: 'meteor', n: 'Meteorite Display', c: 'decor', r: 4, w: 2, d: 2, h: 2, at: 'in', how: 'find' },
    { id: 'eternal_flame', n: 'Eternal Flame', c: 'decor', r: 4, w: 1, d: 1, h: 2, at: 'any', fn: 'fire', how: 'mis:waves_100' },
    { id: 'plant_pot', n: 'Potted Plant', c: 'plant', r: 0, w: 1, d: 1, h: 1, at: 'any', fn: 'plant', p: 150, m: { wood: 1 } },
    { id: 'plant_tall', n: 'Tall Plant', c: 'plant', r: 0, w: 1, d: 1, h: 2, at: 'any', fn: 'plant', p: 350, m: { wood: 1 } },
    { id: 'palm_pot', n: 'Potted Palm', c: 'plant', r: 1, w: 1, d: 1, h: 2, at: 'any', fn: 'plant', p: 800, m: { wood: 2 } },
    { id: 'cactus', n: 'Cactus', c: 'plant', r: 0, w: 1, d: 1, h: 1, at: 'any', fn: 'plant', p: 180 },
    { id: 'bonsai', n: 'Bonsai', c: 'plant', r: 2, w: 1, d: 1, h: 1, at: 'in', fn: 'plant', how: 'surv:gardener' },
    { id: 'flower_vase', n: 'Flower Vase', c: 'plant', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'plant', p: 220, m: { glass: 1 } },
    // outdoor
    { id: 'tree_oak', n: 'Oak Tree', c: 'outdoor', r: 0, w: 2, d: 2, h: 4, at: 'out', fn: 'plant', p: 500 },
    { id: 'tree_pine', n: 'Pine Tree', c: 'outdoor', r: 0, w: 2, d: 2, h: 4, at: 'out', fn: 'plant', p: 500 },
    { id: 'tree_cherry', n: 'Cherry Blossom', c: 'outdoor', r: 2, w: 2, d: 2, h: 4, at: 'out', fn: 'plant', p: 3500, m: { rare: 1 } },
    { id: 'bush', n: 'Round Bush', c: 'outdoor', r: 0, w: 1, d: 1, h: 1, at: 'out', fn: 'plant', p: 120 },
    { id: 'hedge', n: 'Hedge', c: 'outdoor', r: 0, w: 3, d: 1, h: 1, at: 'out', fn: 'plant', p: 300 },
    { id: 'flower_bed', n: 'Flower Bed', c: 'outdoor', r: 0, w: 2, d: 1, h: 0, at: 'out', fn: 'plant', p: 260, m: { wood: 2 } },
    { id: 'gnome', n: 'Garden Gnome', c: 'outdoor', r: 1, w: 1, d: 1, h: 1, at: 'out', p: 600, m: { concrete: 1 } },
    { id: 'flamingo', n: 'Pink Flamingo', c: 'outdoor', r: 1, w: 1, d: 1, h: 1, at: 'out', how: 'sea:summer' },
    { id: 'bird_bath', n: 'Bird Bath', c: 'outdoor', r: 1, w: 1, d: 1, h: 1, at: 'out', fn: 'water', p: 900, m: { concrete: 3 } },
    { id: 'fountain', n: 'Garden Fountain', c: 'outdoor', r: 2, w: 2, d: 2, h: 2, at: 'out', fn: 'water', p: 6800, m: { concrete: 12, mech: 2 } },
    { id: 'fountain_big', n: 'Grand Fountain', c: 'outdoor', r: 3, w: 4, d: 4, h: 3, at: 'out', fn: 'water', p: 32000, m: { concrete: 40, mech: 6, rare: 3 } },
    { id: 'bbq', n: 'BBQ Grill', c: 'outdoor', r: 1, w: 1, d: 1, h: 1, at: 'out', fn: 'cook', p: 1100, m: { scrap: 5 } },
    { id: 'fire_pit', n: 'Fire Pit', c: 'outdoor', r: 1, w: 2, d: 2, h: 1, at: 'out', fn: 'fire', p: 1300, m: { concrete: 4 } },
    { id: 'patio_set', n: 'Patio Set', c: 'outdoor', r: 1, w: 2, d: 2, h: 1, at: 'out', fn: 'seat', p: 1700, m: { scrap: 4, fabric: 2 } },
    { id: 'umbrella', n: 'Patio Umbrella', c: 'outdoor', r: 1, w: 2, d: 2, h: 3, at: 'out', p: 800, m: { fabric: 3, scrap: 1 } },
    { id: 'lounger', n: 'Pool Lounger', c: 'outdoor', r: 1, w: 1, d: 2, h: 1, at: 'any', fn: 'seat', p: 900, m: { fabric: 2, scrap: 2 } },
    { id: 'hot_tub', n: 'Hot Tub', c: 'outdoor', r: 2, w: 3, d: 3, h: 1, at: 'any', fn: 'water', p: 9800, m: { wood: 8, mech: 4, elec: 3 } },
    { id: 'tent', n: 'Camping Tent', c: 'outdoor', r: 0, w: 2, d: 2, h: 2, at: 'out', p: 600, m: { fabric: 4 } },
    { id: 'sandbags', n: 'Sandbag Wall', c: 'outdoor', r: 0, w: 2, d: 1, h: 1, at: 'out', p: 250, m: { fabric: 2 } },
    { id: 'barricade', n: 'Barricade', c: 'outdoor', r: 0, w: 2, d: 1, h: 1, at: 'out', p: 300, m: { wood: 3, scrap: 1 } },
    { id: 'flag_pole', n: 'Flag Pole', c: 'outdoor', r: 1, w: 1, d: 1, h: 4, at: 'out', p: 1200, m: { scrap: 4, fabric: 1 } },
    { id: 'mailbox', n: 'Mailbox', c: 'outdoor', r: 0, w: 1, d: 1, h: 1, at: 'out', p: 150, m: { scrap: 1 } },
    { id: 'wind_turbine', n: 'Wind Turbine', c: 'outdoor', r: 2, w: 2, d: 2, h: 5, at: 'out', p: 7200, m: { scrap: 10, mech: 6, elec: 3 } },
    // holiday (earned in their season, kept for good)
    { id: 'xmas_tree', n: 'Christmas Tree', c: 'holiday', r: 2, w: 2, d: 2, h: 3, at: 'any', fn: 'light', how: 'sea:christmas' },
    { id: 'gift_pile', n: 'Gift Pile', c: 'holiday', r: 1, w: 1, d: 1, h: 1, at: 'any', how: 'sea:christmas' },
    { id: 'snowman', n: 'Snowman', c: 'holiday', r: 1, w: 1, d: 1, h: 2, at: 'out', how: 'sea:winter' },
    { id: 'wreath', n: 'Wreath', c: 'holiday', r: 1, w: 1, d: 1, h: 1, at: 'wall', how: 'sea:winter' },
    { id: 'pumpkins', n: 'Pumpkin Pile', c: 'holiday', r: 1, w: 1, d: 1, h: 1, at: 'any', how: 'sea:fall' },
    { id: 'jack_lantern', n: "Jack-o'-Lantern", c: 'holiday', r: 2, w: 1, d: 1, h: 1, at: 'any', fn: 'light', how: 'sea:halloween' },
    { id: 'scarecrow', n: 'Scarecrow', c: 'holiday', r: 1, w: 1, d: 1, h: 2, at: 'out', how: 'sea:fall' },
    { id: 'tombstone', n: 'Spooky Tombstone', c: 'holiday', r: 1, w: 1, d: 1, h: 1, at: 'out', how: 'sea:halloween' },
    { id: 'flower_arch', n: 'Flower Arch', c: 'holiday', r: 2, w: 2, d: 1, h: 3, at: 'out', how: 'sea:spring' },
    { id: 'beach_chair', n: 'Beach Chair', c: 'holiday', r: 1, w: 1, d: 2, h: 1, at: 'any', fn: 'seat', how: 'sea:summer' },
  ];
  const HQ_FBY = Object.fromEntries(HQ_FURN.map(f => [f.id, f]));
  const HQ_FCATS = [
    { id: 'seat', n: 'Seating' }, { id: 'bed', n: 'Beds' }, { id: 'table', n: 'Tables' }, { id: 'tech', n: 'Electronics' }, { id: 'kitchen', n: 'Kitchen' },
    { id: 'games', n: 'Games & Sport' }, { id: 'light', n: 'Lights & Neon' }, { id: 'decor', n: 'Decor' }, { id: 'plant', n: 'Plants' },
    { id: 'outdoor', n: 'Outdoor' }, { id: 'holiday', n: 'Holiday' },
  ];

  /* ---------- walls, floors, doors, windows, outside walls and lighting ---------- */
  // per room: wall and floor; per property: door and window style, outside wall. lvl/tier gate the fancier ones.
  const HQ_WALLS = [
    { id: 'w_bare', n: 'Bare Concrete', c: '#8d8a84', p: 0 }, { id: 'w_brick', n: 'Old Brick', c: '#9a5a44', p: 300, pat: 'brick' },
    { id: 'w_white', n: 'Fresh White', c: '#e9e6df', p: 250 }, { id: 'w_sand', n: 'Sand', c: '#d8c39a', p: 250 }, { id: 'w_sage', n: 'Sage Green', c: '#8fae8b', p: 300 },
    { id: 'w_navy', n: 'Navy', c: '#2e3e63', p: 300 }, { id: 'w_red', n: 'Barn Red', c: '#8e2f2a', p: 300 }, { id: 'w_char', n: 'Charcoal', c: '#33363d', p: 300 },
    { id: 'w_yellow', n: 'Hazard Yellow', c: '#e8b92c', p: 400, pat: 'stripe' }, { id: 'w_wood', n: 'Wood Panels', c: '#8a5d38', p: 900, pat: 'plank', tier: 2 },
    { id: 'w_tile', n: 'White Tiles', c: '#dfe6ea', p: 1100, pat: 'tile', tier: 3 }, { id: 'w_metal', n: 'Steel Plates', c: '#7d8590', p: 1300, pat: 'plate', tier: 4 },
    { id: 'w_marble', n: 'Marble', c: '#eceae6', p: 4000, pat: 'marble', tier: 7 }, { id: 'w_gold', n: 'Gold Trim', c: '#2a2420', p: 9000, pat: 'gold', tier: 9 },
  ];
  const HQ_FLOORS = [
    { id: 'f_crack', n: 'Cracked Concrete', c: '#7b7871', p: 0, pat: 'crack' }, { id: 'f_concrete', n: 'Smooth Concrete', c: '#8d8b85', p: 300 },
    { id: 'f_wood', n: 'Wood Boards', c: '#9b6a3e', p: 700, pat: 'plank' }, { id: 'f_check', n: 'Checker Tiles', c: '#e8e4dc', p: 800, pat: 'check' },
    { id: 'f_carpet', n: 'Red Carpet', c: '#8e2a33', p: 900 }, { id: 'f_blue', n: 'Blue Carpet', c: '#2f4d7a', p: 900 },
    { id: 'f_epoxy', n: 'Garage Epoxy', c: '#4a4f59', p: 1200, pat: 'fleck', tier: 2 }, { id: 'f_court', n: 'Court Wood', c: '#c99358', p: 1500, pat: 'plank', tier: 4 },
    { id: 'f_marble', n: 'Polished Marble', c: '#f0ede8', p: 4500, pat: 'marble', tier: 7 }, { id: 'f_black', n: 'Showroom Black', c: '#1a1c22', p: 6000, pat: 'gloss', tier: 7 },
  ];
  const HQ_DOORS = [
    { id: 'd_rust', n: 'Rusty Metal', c: '#6d4a35', p: 0 }, { id: 'd_wood', n: 'Wood', c: '#8a5a33', p: 400 }, { id: 'd_steel', n: 'Steel', c: '#7c8590', p: 900, tier: 3 },
    { id: 'd_glass', n: 'Glass', c: '#9fd4f0', p: 2000, tier: 5 }, { id: 'd_vault', n: 'Vault Door', c: '#5a5f68', p: 8000, tier: 9 },
  ];
  const HQ_WINDOWS = [
    { id: 'win_board', n: 'Boarded Up', c: '#7a5534', p: 0 }, { id: 'win_plain', n: 'Plain Glass', c: '#a9d8ef', p: 300 }, { id: 'win_bars', n: 'Barred', c: '#3a3d44', p: 600, tier: 2 },
    { id: 'win_arch', n: 'Arched', c: '#b8e2f5', p: 1500, tier: 5 }, { id: 'win_wall', n: 'Glass Wall', c: '#c6ecff', p: 5000, tier: 7 },
  ];
  const HQ_EXT = [
    { id: 'x_rust', n: 'Rusty Siding', c: '#7d6a5a', p: 0 }, { id: 'x_brick', n: 'Brick', c: '#9b5543', p: 1200, pat: 'brick' }, { id: 'x_white', n: 'White Render', c: '#e6e2da', p: 1200 },
    { id: 'x_grey', n: 'Grey Concrete', c: '#8f9196', p: 1000 }, { id: 'x_black', n: 'Black Steel', c: '#2b2e34', p: 3000, tier: 4 }, { id: 'x_camo', n: 'Camo Paint', c: '#5d6b43', p: 2500, pat: 'camo', tier: 3 },
    { id: 'x_stone', n: 'Stone', c: '#a49d90', p: 5000, pat: 'stone', tier: 6 }, { id: 'x_glass', n: 'Glass and Steel', c: '#7fb3cc', p: 12000, tier: 8 },
  ];
  // lighting: when the lights come on and their colour (the generator room unlocks the night extras)
  const HQ_LIGHTS = {
    modes: [{ id: 'cycle', n: 'Day and night cycle' }, { id: 'clock', n: 'Real time' }, { id: 'day', n: 'Always day' }, { id: 'night', n: 'Always night' }],
    tints: [{ id: 'warm', n: 'Warm', c: '#ffcf8a' }, { id: 'white', n: 'White', c: '#f4f6ff' }, { id: 'cool', n: 'Cool', c: '#9fd0ff' }, { id: 'party', n: 'Party', c: '#ff5ad8' }, { id: 'red', n: 'Red', c: '#ff5a4a' }],
    cycleSec: 480,   // a full day-and-night in the cycle mode
  };
