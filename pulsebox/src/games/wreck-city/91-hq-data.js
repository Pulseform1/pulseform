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
    { id: 'warehouse', n: 'Storage Warehouse', fn: 'Big storage racks: you carry more home from every material cache (about +10%)', ic: 'box' },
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

  /* The ten tiers. Each upgrade rebuilds the property (see 91b-hq-layout.js); purchases and placed furniture are kept.
     BALANCE (CORE, checked against the real economy of this game):
       income   kills pay $7-55, a 5-10 minute run about $2-5k, the 15 dailies about $10k a day when all are done, weeklies $9k
                each, achievements $200-100k once. A regular player (about 5 runs and most dailies a day) makes $20-30k a day and
                also spends on guns ($500-120k) and cars ($1.5-34k), so about $12-18k a day is left for the headquarters.
       cash     tiers 2-10 cost $649k in all ($2k, $5k, $12k, $25k, $45k, $70k, $110k, $160k, $220k). HQ missions pay back about
                $110k along the way, so tier 10 is about 4-6 weeks of normal play; tiers 2-3 come in the first session or two.
       level    the gates (2, 3, 5, 8, 11, 15, 19, 24, 30) follow the same pace: level 30 is about 39k XP, 2-4 weeks of play.
       mats     a normal run finds 15-40 materials (about 12 caches of 1-4; see HQ_MATSPAWN), 5 runs a day about 150. The tiers
                ask about 1,250 in all; the slow ones are Electronics, Mechanical Parts and Rare Decor (about 1 rare cache in 4 runs,
                plus about 30 from missions), which pace the last tiers at about the same 4-6 weeks as the cash.
       furniture $120-32k: a sofa is a couple of runs, showpieces (piano, reef aquarium, grand fountain) are week-long goals.
                Crafting costs 40% of the price plus the materials (items that need Rare Decor are craft-only, at 50%). */
  const HQ_TIERS = [
    { t: 1, n: 'Abandoned Garage', cash: 0, lvl: 1, mats: {}, cars: 1, rooms: ['garage', 'living', 'storage', 'workshop', 'yard'], txt: 'A rusty garage on a dead-end street. It is yours.' },
    { t: 2, n: 'Restored Workshop', cash: 2000, lvl: 2, mats: { wood: 10, scrap: 8 }, cars: 2, rooms: ['trophy'], txt: 'Patched walls, working lights and a real workbench.' },
    { t: 3, n: 'Survivor Hideout', cash: 5000, lvl: 3, mats: { wood: 15, scrap: 15, concrete: 8 }, cars: 4, rooms: ['generator'], txt: 'Fortified walls, a generator and room for friends.' },
    { t: 4, n: 'Reinforced Warehouse', cash: 12000, lvl: 5, mats: { scrap: 25, concrete: 20, glass: 8 }, cars: 6, rooms: ['warehouse', 'ent'], txt: 'A whole warehouse: storage and an entertainment room.' },
    { t: 5, n: 'Survivor Station', cash: 25000, lvl: 8, mats: { concrete: 35, glass: 18, elec: 10, wood: 15 }, cars: 8, rooms: ['greenhouse', 'comms'], txt: 'A second floor, a greenhouse and a radio room.' },
    { t: 6, n: 'Private Compound', cash: 45000, lvl: 11, mats: { concrete: 50, glass: 30, elec: 18, fabric: 15 }, cars: 12, rooms: ['court', 'rooftop', 'courtyard'], txt: 'Walls all round, a basketball court and a rooftop lounge.' },
    { t: 7, n: 'Luxury Headquarters', cash: 70000, lvl: 15, mats: { glass: 50, elec: 30, fabric: 30, mech: 22 }, cars: 16, rooms: ['bedroom', 'pool', 'showroom'], txt: 'Glass, marble, a pool and a private showroom.' },
    { t: 8, n: 'Wasteland Estate', cash: 110000, lvl: 19, mats: { concrete: 80, mech: 45, elec: 40, rare: 4 }, cars: 20, rooms: ['helipad', 'observatory'], txt: 'An estate with a helipad and an observatory dome.' },
    { t: 9, n: 'Underground Sanctuary', cash: 160000, lvl: 24, mats: { concrete: 110, mech: 60, elec: 60, rare: 8 }, cars: 30, rooms: ['bunker', 'museum'], txt: 'A bunker and a museum dug deep under the estate.' },
    { t: 10, n: 'Apocalypse City', cash: 220000, lvl: 30, mats: { concrete: 150, glass: 80, mech: 80, elec: 80, rare: 15 }, cars: 50, rooms: [], txt: 'A fortress city of your own. You made it.' },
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

  /* ---------- materials in the city (92-hq-core.js spawns the caches) ----------
     w: how often each material turns up (Rare Decor is very rare), amt: [min, max] per cache. dist: a district's bias
     (multiplies w). Zombie Town (free roam, explore): a cache every `every` seconds up to `max` around you (`first` at the
     start); Endless Waves: fewer. A cache stands next to a building, on a parking lot or by a gas station; about 12 are
     picked up in a 6-minute run, 15-40 materials. kind: the look of the cache (crate, toolbox, scrap pile). */
  const HQ_MATSPAWN = {
    w: { wood: 17, scrap: 19, concrete: 20, glass: 12, fabric: 9, elec: 11, mech: 10, rare: 1.6 },
    amt: { wood: [2, 4], scrap: [2, 4], concrete: [2, 4], glass: [1, 3], fabric: [1, 3], elec: [1, 3], mech: [1, 3], rare: [1, 1] },
    kind: { wood: 'crate', fabric: 'crate', glass: 'crate', elec: 'toolbox', mech: 'toolbox', scrap: 'scrap', concrete: 'scrap', rare: 'crate' },
    dist: {
      industrial: { scrap: 1.8, mech: 1.9, concrete: 1.4, elec: 1.2 }, downtown: { glass: 1.8, elec: 1.5, fabric: 1.2 }, beach: { wood: 1.8, fabric: 1.6, glass: 1.2 },
      desert: { concrete: 1.6, scrap: 1.4, mech: 1.2 }, snow: { wood: 1.6, fabric: 1.4 }, future: { elec: 2.2, glass: 1.5, rare: 1.6 },
    },
    city: { first: 3, every: 16, max: 5 }, waves: { first: 1, every: 40, max: 2 },
    meteor: .06,   // a Rare Decor cache can hold the Meteorite Display (how: 'find'), once
  };
  // the greenhouse: what can be grown (grow: real seconds; the gardener halves it) and what a harvest gives
  const HQ_PLANTS = [
    { id: 'herbs', n: 'Herbs', c: '#5fbf5a', grow: 300, give: { fabric: 1 } }, { id: 'tomato', n: 'Tomatoes', c: '#e0453a', grow: 600, give: { wood: 2 } },
    { id: 'sunflower', n: 'Sunflowers', c: '#ffd23f', grow: 900, give: { wood: 2, fabric: 1 } }, { id: 'cotton', n: 'Cotton', c: '#f4f4f4', grow: 1500, give: { fabric: 4 } },
    { id: 'bamboo', n: 'Bamboo', c: '#8fd14f', grow: 2400, give: { wood: 7 } }, { id: 'glowshroom', n: 'Glow Shrooms', c: '#4dfcff', grow: 3600, give: { elec: 2, glass: 1 } },
  ];
  const HQ_GARDEN = t => t >= 5 ? 6 : 2;   // planting slots: two planters in the yard, six once the greenhouse is open

  /* ---------- survivors ----------
     Found in Zombie Town (free roam): now and then one waits somewhere visible, waving, marked on the radar. find: the
     district ('any' = every district), the level and tier needed before they turn up. bonus: what they do for you while
     they live at the headquarters (92-hq-core.js applies it). room: where they like to be. mis: their own mission (HQ_MIS).
     look: for hqPerson(look) in 93-hq-models.js. lines: what they say (96-hq-life.js). */
  const HQ_SURV = [
    { id: 'rusty', n: 'Rusty Mendez', role: 'mechanic', pers: 'Gruff and loyal; talks to engines more than to people.', room: 'garage', mis: 'sv_rusty',
      look: { skin: '#c68a5a', hair: '#2b1d14', hairStyle: 'short', top: '#3a5a8a', legs: '#2f4a72', shoes: '#2a2a2a', hat: '#c8402a', role: 'mechanic' },
      find: { dist: 'oldtown', lvl: 1, tier: 1, txt: 'Hiding under a car in an Old Town garage' },
      bonus: { k: 'ride', txt: 'Your own ride starts every run 20% tougher' },
      lines: ['Hand me that wrench. No, the other one.', 'Engines don\'t lie. People do.', 'I can hear a bad gearbox from three blocks away.', 'Bring me scrap and I\'ll bring you horsepower.', 'Your ride is purring. You\'re welcome.', 'Grease under the nails means a good day.'] },
    { id: 'pip', n: 'Pip Kowalski', role: 'scavenger', pers: 'Hyper, nosy and fearless; never empty-handed.', room: 'storage', mis: 'sv_pip',
      look: { skin: '#f0c8a8', hair: '#d8783a', hairStyle: 'messy', top: '#7ad957', legs: '#4a4f5a', shoes: '#c8402a', hat: null, role: 'scavenger' },
      find: { dist: 'any', lvl: 2, tier: 1, txt: 'Rummaging through a ruined shop' },
      bonus: { k: 'scav', txt: '+20% materials from every cache you find' },
      lines: ['Found a spoon! A good spoon!', 'Every crate is a present if you think about it.', 'I checked that store. Twice. Okay, three times.', 'Bags full, pockets full, heart full.', 'The dead don\'t loot. Their loss.', 'Shiny things go in the storage room. I have a system.'] },
    { id: 'amara', n: 'Dr. Amara Osei', role: 'medic', pers: 'Calm, dry-humoured and unshakeable.', room: 'living', mis: 'sv_amara',
      look: { skin: '#5a3a24', hair: '#120c08', hairStyle: 'bun', top: '#f4f4f4', legs: '#4da3ff', shoes: '#f4f4f4', hat: null, role: 'medic' },
      find: { dist: 'downtown', lvl: 3, tier: 2, txt: 'Barricaded inside a Downtown clinic' },
      bonus: { k: 'medic', txt: 'Start every run with 15% more health' },
      lines: ['Hold still. This will only sting a lot.', 'Drink water. Avoid bites. Doctor\'s orders.', 'I patched up worse than you. Just not alive.', 'Bandages are not a fashion statement.', 'Sleep, eat, then go hit something.', 'Your heart rate is fine. Mine is not.'] },
    { id: 'lou', n: 'Big Lou', role: 'cook', pers: 'Loud, warm and generous; feeds everyone.', room: 'living', mis: 'sv_lou',
      look: { skin: '#e8b48a', hair: '#3a2a1a', hairStyle: 'bald', top: '#f4f4f4', legs: '#2b2f3a', shoes: '#1e1e24', hat: '#ffffff', role: 'cook' },
      find: { dist: 'any', lvl: 4, tier: 2, txt: 'Grilling on a rooftop, smoke rising for blocks' },
      bonus: { k: 'meal', txt: 'A free hot meal every day: bonus XP' },
      lines: ['Soup\'s on! It\'s mostly beans. It\'s always mostly beans.', 'Nobody fights hungry in my house.', 'Secret ingredient? Desperation.', 'Eat first, save the world after.', 'I found real cheese today. Real cheese!', 'You look thin. Sit. Eat.'] },
    { id: 'sarge', n: 'Sarge Holloway', role: 'guard', pers: 'Ex-army, stern, secretly soft.', room: 'bunker', mis: 'sv_sarge',
      look: { skin: '#c68a5a', hair: '#8a8a8a', hairStyle: 'buzz', top: '#5d6b43', legs: '#4a5236', shoes: '#2a2a2a', hat: '#4a5236', role: 'guard' },
      find: { dist: 'any', lvl: 5, tier: 3, txt: 'Holding an old army checkpoint alone' },
      bonus: { k: 'guard', txt: 'Start every run with 25 extra armor' },
      lines: ['Perimeter is secure. For now.', 'Eyes up, soldier.', 'I\'ve seen hordes. This is a Tuesday.', 'Sandbags. You can never have enough sandbags.', 'Night watch is mine. Get some sleep.', 'Good work out there. Don\'t let it go to your head.'] },
    { id: 'fern', n: 'Fern Okafor', role: 'gardener', pers: 'Gentle and patient; hums to the plants.', room: 'greenhouse', mis: 'sv_fern',
      look: { skin: '#7a4e32', hair: '#1c120c', hairStyle: 'afro', top: '#8fae8b', legs: '#7a5534', shoes: '#5a4030', hat: '#e6d08e', role: 'gardener' },
      find: { dist: 'any', lvl: 7, tier: 4, txt: 'Tending a hidden rooftop garden' },
      bonus: { k: 'garden', txt: 'Plants grow twice as fast; she gives you a Bonsai', gift: 'bonsai' },
      lines: ['Things still grow. That\'s the whole point.', 'Talk to your plants. They listen better than people.', 'Water at dawn, harvest at dusk.', 'A little green makes this place a home.', 'The weeds survived the apocalypse. So can we.', 'This tomato is the size of my fist. I\'m so proud.'] },
    { id: 'volt', n: 'Volt Cruz', role: 'engineer', pers: 'Brilliant, twitchy, allergic to small talk.', room: 'workshop', mis: 'sv_volt',
      look: { skin: '#d8a070', hair: '#4dfcff', hairStyle: 'pony', top: '#2a2e48', legs: '#3a3f4c', shoes: '#ffd23f', hat: null, role: 'engineer' },
      find: { dist: 'industrial', lvl: 10, tier: 4, txt: 'Rewiring a substation in the Industrial District' },
      bonus: { k: 'tech', txt: 'Electronics cost 25% less to craft' },
      lines: ['Don\'t touch the blue wire. Or the red one. Just don\'t touch.', 'I rebuilt the generator with a toaster. It\'s fine.', 'Volts, amps, vibes.', 'Give me a soldering iron and an hour.', 'The grid is down. My grid is up.', 'Sparks mean it\'s working. Mostly.'] },
    { id: 'goldie', n: 'Goldie Banks', role: 'merchant', pers: 'Smooth talker; always has a deal.', room: 'warehouse', mis: 'sv_goldie',
      look: { skin: '#f0c8a8', hair: '#f2d878', hairStyle: 'long', top: '#b45cff', legs: '#14161c', shoes: '#ffd23f', hat: null, role: 'merchant' },
      find: { dist: 'desert', lvl: 14, tier: 5, txt: 'Running a trading stall in Desert Town' },
      bonus: { k: 'deal', txt: 'A daily deal: one piece of furniture 30% off' },
      lines: ['For you? Special price.', 'Money still talks. It just whispers now.', 'Everything\'s for sale. Except me.', 'Today\'s deal won\'t last. Neither will we.', 'I traded a can of peaches for a jukebox once.', 'Business is booming. Literally, sometimes.'] },
    { id: 'nova', n: 'DJ Nova', role: 'dj', pers: 'Pure energy; turns everything into a party.', room: 'ent', mis: 'sv_nova',
      look: { skin: '#a8724a', hair: '#ff4dd2', hairStyle: 'mohawk', top: '#14161c', legs: '#2e3e63', shoes: '#ffffff', hat: null, role: 'dj' },
      find: { dist: 'snow', lvl: 18, tier: 6, txt: 'Broadcasting from a Snowy City radio station' },
      bonus: { k: 'xp', txt: '+10% XP in every run (morale is high)' },
      lines: ['This one goes out to the last ones alive!', 'Bass so heavy the dead nod along.', 'Requests? I take requests.', 'Silence is for graveyards. We\'re not dead yet.', 'Dance like nobody\'s eating you.', 'Turn it up!'] },
    { id: 'hale', n: 'Professor Hale', role: 'collector', pers: 'Eccentric scholar of strange things.', room: 'museum', mis: 'sv_hale',
      look: { skin: '#e8c4a0', hair: '#d8d8d8', hairStyle: 'side', top: '#7a5534', legs: '#4a3a2a', shoes: '#3a2a1a', hat: '#3a2a1a', role: 'collector' },
      find: { dist: 'any', lvl: 15, tier: 7, txt: 'Guarding a crate of curiosities' },
      bonus: { k: 'radar', txt: 'Hidden collectibles show on the radar for the first minute of a run' },
      lines: ['Fascinating. Absolutely fascinating.', 'Every object tells a story. Most of them end badly.', 'Bring me oddities and I shall catalogue them.', 'A museum at the end of the world. Why not?', 'This snow globe is from before. Priceless.', 'History is written by the survivors. That\'s us.'] },
  ];
  const HQ_SBY = Object.fromEntries(HQ_SURV.map(s => [s.id, s]));

  /* ---------- headquarters missions ----------
     A chain that guides you: each one opens when `after` is done (and `tier`, a survivor `surv` or a season `sea` allow).
     Counted either by an event (ev: counted from the moment the mission opens; need: how many) or by the state of your
     save (v(s): a number compared with need, counted from the start). Rewards: cash, xp, mats, item (a furniture id: items
     with how 'mis:<id>' come from the mission with that id), cos (a cosmetic from COSM).
     Events (hqTrack): visit, arrange, place, place_<category>, room_<roomId>, plant_out, buy, buy_<category>, craft,
     craft_<category>, wall, floor, ext, doorwin, light, assign, rescue, driveout, mats, mat_<matId>, harvest, garden,
     hoops, arcade, pool, tv, music, stats, talk, meal; and from runs (72-meta.js track): kill, head, boss, wave, run,
     collect, wreck, roadkill, drive and the rest of the challenge events. */
  const hqRw = (cash, xp, mats, item, cos) => ({ cash, xp, mats: mats || {}, item: item || null, cos: cos || null });
  const hqParked = s => Math.min(s.cars.length, (HQ_TIERS[(s.hq.tier || 1) - 1] || HQ_TIERS[0]).cars);
  const hqOwnOf = (s, ids) => ids.filter(i => (s.hq.own[i] || 0) > 0).length;
  const hqSurvN = s => Object.keys(s.hq.surv).length, hqAchN = s => Object.keys(s.ach || {}).length;
  const HQ_KITCHEN = HQ_FURN.filter(f => f.c === 'kitchen' && f.p).map(f => f.id);
  const HQ_MIS = [
    // getting started
    { id: 'home', n: 'Home Sweet Garage', t: 'Visit your headquarters', ev: 'visit', need: 1, rew: hqRw(300, 50, { wood: 5, scrap: 5 }) },
    { id: 'mats_10', n: 'Scavenger', t: 'Collect 10 materials in the city (crates, toolboxes, scrap piles)', ev: 'mats', need: 10, after: 'home', rew: hqRw(500, 80, { wood: 4, scrap: 2 }) },
    { id: 'arrange', n: 'Make It Yours', t: 'Move or place a piece of furniture', ev: 'arrange', need: 1, after: 'home', rew: hqRw(300, 50, { fabric: 2 }) },
    { id: 'kills_200', n: 'Clearing the Street', t: 'Kill 200 zombies', ev: 'kill', need: 200, after: 'home', rew: hqRw(1500, 150, { scrap: 6 }) },
    { id: 'couch', n: 'Somewhere to Sit', t: 'Buy a new seat: a chair, beanbag or sofa', ev: 'buy_seat', need: 1, after: 'mats_10', rew: hqRw(600, 80, { fabric: 3 }) },
    { id: 'craft_1', n: 'Handmade', t: 'Craft an item at the workbench', ev: 'craft', need: 1, after: 'couch', rew: hqRw(800, 100, { wood: 4 }) },
    { id: 'tier2', n: 'Restore the Workshop', t: 'Upgrade your headquarters to tier 2', v: s => s.hq.tier, need: 2, after: 'mats_10', rew: hqRw(1500, 200, { glass: 4, elec: 2 }) },
    { id: 'paint', n: 'Fresh Paint', t: 'Paint the walls of a room', ev: 'wall', need: 1, after: 'tier2', rew: hqRw(600, 80, { concrete: 2 }) },
    { id: 'floor', n: 'New Floors', t: 'Lay a new floor in a room', ev: 'floor', need: 1, after: 'paint', rew: hqRw(700, 80, { wood: 3 }) },
    { id: 'trophy_1', n: 'Display Your First Trophy', t: 'Earn an achievement: it stands in your Trophy Room', v: hqAchN, need: 1, after: 'tier2', rew: hqRw(1000, 120, {}, 'trophy_case') },
    { id: 'garage_2', n: 'Second Garage Space', t: 'Park two cars in your garage (own two vehicles)', v: hqParked, need: 2, after: 'tier2', rew: hqRw(2000, 200, { mech: 4 }) },
    { id: 'rescue_1', n: 'Not Alone', t: 'Rescue a survivor in Zombie Town: look for someone waving (marked on the radar)', v: hqSurvN, need: 1, after: 'tier2', rew: hqRw(1500, 200, { fabric: 4, wood: 4 }) },
    { id: 'assign_1', n: 'A Room of Their Own', t: 'Move a survivor into a room', ev: 'assign', need: 1, after: 'rescue_1', rew: hqRw(600, 80, { fabric: 2 }) },
    { id: 'drive_1', n: 'Road Trip', t: 'Drive out of your garage into Zombie Town', ev: 'driveout', need: 1, after: 'garage_2', rew: hqRw(800, 100, { mech: 2 }) },
    // the hideout
    { id: 'tier3', n: 'Survivor Hideout', t: 'Upgrade your headquarters to tier 3', v: s => s.hq.tier, need: 3, after: 'tier2', rew: hqRw(3000, 350, { concrete: 8, elec: 3 }, null, 'hat:hardhat') },
    { id: 'decor_10', n: 'Interior Designer', t: 'Place 10 pieces of furniture', ev: 'place', need: 10, after: 'tier3', rew: hqRw(2500, 250, { fabric: 6 }) },
    { id: 'lights_3', n: 'Light It Up', t: 'Place 3 lights or neon signs', ev: 'place_light', need: 3, after: 'tier3', rew: hqRw(1500, 150, { glass: 3, elec: 2 }) },
    { id: 'mood', n: 'Mood Lighting', t: 'Change the lighting colour or mode', ev: 'light', need: 1, after: 'lights_3', rew: hqRw(600, 60, { elec: 2 }) },
    { id: 'ext', n: 'Curb Appeal', t: 'Repaint the outside walls', ev: 'ext', need: 1, after: 'tier3', rew: hqRw(1500, 150, { concrete: 5 }) },
    { id: 'doorwin', n: 'Doors and Windows', t: 'Change the doors or the windows', ev: 'doorwin', need: 1, after: 'ext', rew: hqRw(1200, 120, { glass: 4 }) },
    { id: 'trees', n: 'Plant Trees', t: 'Plant 3 trees or plants in the yard', ev: 'plant_out', need: 3, after: 'tier3', rew: hqRw(2000, 200, { wood: 6 }) },
    { id: 'rare_1', n: 'Rare Find', t: 'Find Rare Decor in the city', ev: 'mat_rare', need: 1, after: 'tier3', rew: hqRw(2000, 200, { rare: 1 }) },
    { id: 'mats_250', n: 'Hoarder', t: 'Collect 250 materials in the city', ev: 'mats', need: 250, after: 'mats_10', rew: hqRw(5000, 500, { mech: 8, elec: 8 }) },
    { id: 'surv_3', n: 'Safety in Numbers', t: 'Rescue 3 survivors', v: hqSurvN, need: 3, after: 'rescue_1', rew: hqRw(4000, 400, { concrete: 10 }, null, 'acc:bandana') },
    { id: 'waves_10', n: 'Wave Breaker', t: 'Clear 10 waves in Endless Waves', ev: 'wave', need: 10, after: 'kills_200', rew: hqRw(3000, 300, { concrete: 10 }) },
    { id: 'boss_3', n: 'Big Game', t: 'Defeat 3 bosses', ev: 'boss', need: 3, after: 'waves_10', rew: hqRw(4000, 400, { rare: 1 }) },
    // the warehouse and the fun
    { id: 'tier4', n: 'Reinforced Warehouse', t: 'Upgrade your headquarters to tier 4', v: s => s.hq.tier, need: 4, after: 'tier3', rew: hqRw(6000, 600, { glass: 10, elec: 6 }) },
    { id: 'arcade', n: 'Game Night', t: 'Play an arcade machine', ev: 'arcade', need: 1, after: 'tier4', rew: hqRw(1000, 100, { elec: 2 }) },
    { id: 'pool', n: 'Rack \'Em', t: 'Play a game of pool', ev: 'pool', need: 1, after: 'tier4', rew: hqRw(1000, 100, { fabric: 2 }) },
    { id: 'tv', n: 'Movie Night', t: 'Watch TV with the crew', ev: 'tv', need: 1, after: 'tier4', rew: hqRw(800, 80, { glass: 2 }) },
    { id: 'music', n: 'Turn It Up', t: 'Play some music', ev: 'music', need: 1, after: 'tier4', rew: hqRw(800, 80, { elec: 2 }) },
    { id: 'stats', n: 'Read the Board', t: 'Check the stats board', ev: 'stats', need: 1, after: 'tier4', rew: hqRw(600, 60, { wood: 3 }) },
    { id: 'hoops', n: 'Nothing but Net', t: 'Shoot some hoops (buy a hoop, or wait for the court)', ev: 'hoops', need: 1, after: 'tier4', rew: hqRw(1200, 120, { scrap: 4 }) },
    { id: 'kitchen', n: 'Full Kitchen', t: 'Complete a furniture collection: own every Kitchen item', v: s => hqOwnOf(s, HQ_KITCHEN), need: HQ_KITCHEN.length, after: 'tier4', rew: hqRw(6000, 500, { elec: 6, glass: 6 }) },
    { id: 'arcade_all', n: 'Arcade Owner', t: 'Own all four arcade machines', v: s => hqOwnOf(s, ['arcade_zombie', 'arcade_racer', 'claw_machine', 'pinball']), need: 4, after: 'arcade', rew: hqRw(8000, 600, { elec: 10 }) },
    { id: 'spend_50k', n: 'Investor', t: 'Spend $50K on your headquarters', v: s => s.hq.stat.spent, need: 50000, after: 'tier4', rew: hqRw(5000, 400, { mech: 8 }) },
    { id: 'trophy_10', n: 'Trophy Wall', t: 'Earn 10 trophies', v: hqAchN, need: 10, after: 'trophy_1', rew: hqRw(5000, 400, {}, 'display_case') },
    // the station
    { id: 'tier5', n: 'Survivor Station', t: 'Upgrade your headquarters to tier 5', v: s => s.hq.tier, need: 5, after: 'tier4', rew: hqRw(10000, 900, { rare: 1, mech: 8 }, null, 'acc:scarf') },
    { id: 'greenhouse', n: 'Restore the Greenhouse', t: 'Plant a seed in the greenhouse', ev: 'garden', need: 1, after: 'tier5', rew: hqRw(2000, 200, { wood: 6 }) },
    { id: 'harvest_5', n: 'Harvest Time', t: 'Harvest 5 plants', ev: 'harvest', need: 5, after: 'greenhouse', rew: hqRw(3000, 300, { fabric: 6 }) },
    { id: 'neon_all', n: 'Neon Dreams', t: 'Own all four neon signs: Skull, OPEN, Arrow and Heart', v: s => hqOwnOf(s, ['neon_skull', 'neon_open', 'neon_arrow', 'neon_heart']), need: 4, after: 'tier5', rew: hqRw(5000, 500, {}, 'neon_deb') },
    { id: 'surv_5', n: 'Community', t: 'Rescue 5 survivors', v: hqSurvN, need: 5, after: 'surv_3', rew: hqRw(8000, 800, { rare: 2 }) },
    { id: 'mats_1k', n: 'Stockpile', t: 'Collect 1,000 materials in the city', ev: 'mats', need: 1000, after: 'mats_250', rew: hqRw(12000, 900, { rare: 3 }) },
    // the compound and the luxury
    { id: 'tier6', n: 'Private Compound', t: 'Upgrade your headquarters to tier 6', v: s => s.hq.tier, need: 6, after: 'tier5', rew: hqRw(15000, 1300, { rare: 2 }, null, 'hat:cowboy') },
    { id: 'build_30', n: 'Home Improver', t: 'Have 30 pieces of furniture placed', v: s => s.hq.placed.length, need: 30, after: 'tier6', rew: hqRw(8000, 700, { fabric: 10 }) },
    { id: 'tier7', n: 'Luxury Headquarters', t: 'Upgrade your headquarters to tier 7', v: s => s.hq.tier, need: 7, after: 'tier6', rew: hqRw(22000, 1800, { rare: 2 }, null, 'outfit:tux') },
    { id: 'showhome', n: 'Showhome', t: 'Paint the walls of 8 different rooms', v: s => Object.values(s.hq.surf).filter(q => q.wall && q.wall !== 'w_bare').length, need: 8, after: 'tier7', rew: hqRw(8000, 700, { glass: 10 }) },
    { id: 'trophy_30', n: 'Hall of Fame', t: 'Earn 30 trophies', v: hqAchN, need: 30, after: 'trophy_10', rew: hqRw(15000, 1200, { rare: 3 }, null, 'hat:tophat') },
    { id: 'tier8', n: 'Wasteland Estate', t: 'Upgrade your headquarters to tier 8', v: s => s.hq.tier, need: 8, after: 'tier7', rew: hqRw(30000, 2500, { rare: 3 }) },
    { id: 'cars_20', n: 'Car Museum', t: 'Park 20 vehicles in your garage', v: hqParked, need: 20, after: 'tier8', rew: hqRw(25000, 2000, {}, 'car_statue') },
    { id: 'tier9', n: 'Unlock the Bunker', t: 'Upgrade to tier 9 and open the Underground Bunker', v: s => s.hq.tier, need: 9, after: 'tier8', rew: hqRw(40000, 3000, { rare: 4 }) },
    { id: 'museum', n: 'Curator', t: 'Place 5 pieces in the Museum of Rare Collectibles', ev: 'room_museum', need: 5, after: 'tier9', rew: hqRw(10000, 900, { rare: 3 }) },
    { id: 'tier10', n: 'Apocalypse City', t: 'Build tier 10: a fortress city of your own', v: s => s.hq.tier, need: 10, after: 'tier9', rew: hqRw(60000, 5000, {}, 'throne_skull', 'hat:crown') },
    { id: 'all_rooms', n: 'Grand Tour', t: 'Visit every room of your headquarters', v: s => Object.keys(s.hq.seen).length, need: HQ_ROOMS.length, after: 'tier10', rew: hqRw(20000, 1500, {}, 'statue_gold') },
    { id: 'surv_10', n: 'A Real Town', t: 'Rescue all 10 survivors', v: hqSurvN, need: 10, after: 'surv_5', rew: hqRw(20000, 1500, {}, null, 'outfit:neon') },
    { id: 'waves_100', n: 'Hundred Waves', t: 'Clear 100 waves in Endless Waves', ev: 'wave', need: 100, after: 'waves_10', rew: hqRw(15000, 1200, {}, 'eternal_flame') },
    // seasonal: open only in their season (the season's decorations are given the moment you visit then)
    { id: 'sea_winter', n: 'Winter Wonderland', t: 'Place a winter decoration (Snowman or Wreath)', ev: 'place_holiday', need: 1, sea: 'winter', after: 'home', rew: hqRw(2500, 300, { wood: 6 }, null, 'acc:scarf') },
    { id: 'sea_christmas', n: 'Deck the Halls', t: 'Place a Christmas decoration', ev: 'place_holiday', need: 1, sea: 'christmas', after: 'home', rew: hqRw(3000, 350, { fabric: 6 }, null, 'hat:party') },
    { id: 'sea_spring', n: 'Spring Bloom', t: 'Place the Flower Arch or 2 plants', ev: 'place_plant', need: 2, sea: 'spring', after: 'home', rew: hqRw(2500, 300, { wood: 6 }) },
    { id: 'sea_summer', n: 'Summer Vibes', t: 'Place a summer decoration (Flamingo or Beach Chair)', ev: 'place_holiday', need: 1, sea: 'summer', after: 'home', rew: hqRw(2500, 300, { fabric: 6 }, null, 'acc:shades') },
    { id: 'sea_fall', n: 'Harvest Moon', t: 'Place a fall decoration (Pumpkins or Scarecrow)', ev: 'place_holiday', need: 1, sea: 'fall', after: 'home', rew: hqRw(2500, 300, { wood: 6 }) },
    { id: 'sea_halloween', n: 'Spooky Season', t: 'Place a Halloween decoration', ev: 'place_holiday', need: 1, sea: 'halloween', after: 'home', rew: hqRw(3000, 350, { rare: 1 }) },
    // the survivors' own missions (open once they live with you)
    { id: 'sv_rusty', n: 'Tune-Up', t: 'Rusty: "Take your ride out of the garage three times."', ev: 'driveout', need: 3, surv: 'rusty', rew: hqRw(2500, 250, { mech: 6 }, null, 'outfit:mechanic') },
    { id: 'sv_pip', n: 'Pack Rat', t: 'Pip: "Bring back 60 materials. I\'ll sort them!"', ev: 'mats', need: 60, surv: 'pip', rew: hqRw(2000, 250, { rare: 1 }) },
    { id: 'sv_amara', n: 'Triage', t: 'Amara: "Clear the dead from the clinic streets: kill 150 zombies."', ev: 'kill', need: 150, surv: 'amara', rew: hqRw(3000, 300, { fabric: 6 }, null, 'outfit:medic') },
    { id: 'sv_lou', n: 'Kitchen Crew', t: 'Lou: "Get me a real kitchen: place 3 kitchen items."', ev: 'place_kitchen', need: 3, surv: 'lou', rew: hqRw(3000, 300, { scrap: 6 }, null, 'hat:chef') },
    { id: 'sv_sarge', n: 'Perimeter', t: 'Sarge: "Fortify the yard: place 4 outdoor pieces."', ev: 'place_outdoor', need: 4, surv: 'sarge', rew: hqRw(3500, 350, { concrete: 10 }, null, 'outfit:camo') },
    { id: 'sv_fern', n: 'Green Fingers', t: 'Fern: "Harvest 5 plants with me."', ev: 'harvest', need: 5, surv: 'fern', rew: hqRw(4000, 400, {}, 'tree_cherry') },
    { id: 'sv_volt', n: 'Power Grid', t: 'Volt: "Craft 3 electronics. I\'ll supervise."', ev: 'craft_tech', need: 3, surv: 'volt', rew: hqRw(5000, 450, { elec: 10 }) },
    { id: 'sv_goldie', n: 'Good Deal', t: 'Goldie: "Buy 5 pieces of furniture. Business is business."', ev: 'buy', need: 5, surv: 'goldie', rew: hqRw(6000, 500, {}, null, 'acc:chain') },
    { id: 'sv_nova', n: 'Party Time', t: 'Nova: "Play music three times. Let\'s go!"', ev: 'music', need: 3, surv: 'nova', rew: hqRw(6000, 500, { elec: 6 }, null, 'hat:headphones') },
    { id: 'sv_hale', n: 'Oddities', t: 'Hale: "Find 5 hidden collectibles in the city."', ev: 'collect', need: 5, surv: 'hale', rew: hqRw(8000, 700, { rare: 3 }) },
  ];
  const HQ_MSBY = Object.fromEntries(HQ_MIS.map(m => [m.id, m]));

  /* ---------- trophies: every achievement (ACH in 12-meta-data.js) is a physical trophy in the Trophy Room ----------
     [kind, tierNum]: the model hqTrophyModel(kind, tierNum) (0 bronze, 1 silver, 2 gold, 3 platinum). An achievement not
     listed gets one from its category and cash (HQ_TKIND). The brief's examples: first mission mission_1, first vehicle
     garage_1, waves wave_10 / waves_t50 / waves_t100, every secret place secret_all, every vehicle in a category rare_all,
     tier 10 hq_tier10, the story story_done, a legendary collectible cosm_leg. */
  const HQ_TROPHIES = {
    first_blood: ['skull', 0], slayer_100: ['skull', 0], slayer_1k: ['skull', 1], slayer_10k: ['skull', 2], slayer_50k: ['skull', 3], heads_100: ['target', 0], heads_1k: ['target', 2],
    road_100: ['car', 0], road_1k: ['car', 2], boss_1: ['crown', 0], boss_25: ['crown', 2], wave_10: ['wave', 1], wave_25: ['wave', 3], combo_10: ['flame', 1], stars_5: ['star', 2],
    cops_250: ['medal', 1], burn_200: ['flame', 1], boom_500: ['flame', 2], mission_1: ['medal', 0], mission_10: ['medal', 1], mission_50: ['medal', 2], side_5: ['medal', 1],
    side_all: ['heart', 3], race_1: ['cup', 0], race_gold_10: ['cup', 2], course_10: ['cup', 1], story_done: ['book', 3], walk_5: ['boot', 0], drive_50: ['car', 1], drive_500: ['car', 3],
    district_2: ['boot', 0], district_all: ['boot', 3], play_1h: ['star', 0], play_10h: ['star', 2], cars_100: ['key', 0], garage_1: ['car', 0], garage_5: ['car', 1], garage_12: ['car', 2],
    garage_all: ['car', 3], rare_1: ['key', 1], rare_all: ['key', 3], wreck_100: ['wrench', 1], mods_5: ['wrench', 0], paint_10: ['wrench', 0], collect_10: ['gem', 0], collect_35: ['gem', 1],
    collect_all: ['gem', 3], secret_5: ['key', 1], secret_all: ['key', 3], guns_10: ['target', 1], guns_all: ['target', 3], cosm_10: ['star', 1], cosm_leg: ['gem', 3], lvl_5: ['star', 0],
    lvl_10: ['star', 1], lvl_25: ['star', 2], lvl_50: ['crown', 2], lvl_100: ['crown', 3], rich_100k: ['cup', 1], rich_1m: ['cup', 3], daily_10: ['medal', 0], daily_100: ['medal', 2],
    weekly_10: ['medal', 2], festival_3: ['heart', 1], blitz_20k: ['cup', 2], egg_404: ['skull', 1], egg_title: ['car', 1], egg_fountain: ['wave', 1], egg_death: ['skull', 2],
    egg_corners: ['boot', 2], pacifist: ['heart', 2], egg_moon: ['flame', 3], egg_night: ['book', 1], waves_t50: ['wave', 2], waves_t100: ['wave', 3],
    hq_tier2: ['building', 0], hq_tier5: ['building', 1], hq_tier10: ['building', 3], hq_surv1: ['heart', 0], hq_surv10: ['heart', 3], hq_rooms: ['building', 2], hq_items50: ['crown', 1],
  };
  const HQ_TKIND = { fight: 'skull', missions: 'medal', explore: 'boot', cars: 'car', collect: 'gem', progress: 'star', secret: 'key', hq: 'building' };

  // new achievements (they join the game's own list, so they show in Achievements with the rest and pay the same way)
  ACH.push(
    { id: 'garage_1', cat: 'cars', name: 'First Wheels', t: 'Own your first vehicle', v: s => s.cars.length, n: 1, cash: 500 },
    { id: 'waves_t50', cat: 'fight', name: 'Wave Rider', t: 'Clear 50 waves in Endless Waves in total', v: s => s.hq.prog.wave || 0, n: 50, cash: 8000 },
    { id: 'waves_t100', cat: 'fight', name: 'Centurion', t: 'Clear 100 waves in Endless Waves in total', v: s => s.hq.prog.wave || 0, n: 100, cash: 20000, title: 'Centurion' },
    { id: 'hq_tier2', cat: 'hq', name: 'Moving In', t: 'Upgrade your headquarters to tier 2', v: s => s.hq.tier, n: 2, cash: 1000 },
    { id: 'hq_tier5', cat: 'hq', name: 'Station Chief', t: 'Upgrade your headquarters to tier 5', v: s => s.hq.tier, n: 5, cash: 5000 },
    { id: 'hq_tier10', cat: 'hq', name: 'Apocalypse City', t: 'Upgrade your headquarters to tier 10', v: s => s.hq.tier, n: 10, cash: 50000, title: 'City Founder' },
    { id: 'hq_surv1', cat: 'hq', name: 'Rescuer', t: 'Rescue a survivor', v: s => Object.keys(s.hq.surv).length, n: 1, cash: 1000 },
    { id: 'hq_surv10', cat: 'hq', name: 'Shepherd', t: 'Rescue 10 survivors', v: s => Object.keys(s.hq.surv).length, n: 10, cash: 20000, title: 'Shepherd' },
    { id: 'hq_rooms', cat: 'hq', name: 'Every Room', t: 'Visit every room of your headquarters', v: s => Object.keys(s.hq.seen).length, n: HQ_ROOMS.length, cash: 20000 },
    { id: 'hq_items50', cat: 'hq', name: 'Furnished', t: 'Own 50 pieces of furniture', v: s => Object.values(s.hq.own).reduce((a, b) => a + b, 0), n: 50, cash: 8000 },
  );
  for (const a of ACH) ACBY[a.id] = a;
  ACH_CATS.push(['hq', 'Headquarters']);

  // the starting furniture and where it stands: HQ_START in 91b-hq-layout.js (WORLD), placed by hqFix for a new headquarters
