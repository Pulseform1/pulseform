  /* ================= SANDBOX HEADQUARTERS: the data (rarities, the old furniture, residents, missions, titles, trophies) =================
     The sandbox headquarters is split over these parts:
       91-hq-data.js    this file: rarities, the 145 old furniture items, residents, HQ missions and achievements, titles, trophies
       91c-hq-items.js  the new building catalog (construction, buildings, property, landscaping, lighting, vehicles, protection,
                        luxury, seasonal), the 10 land levels and the prestige ranks
       92-hq-core.js    the save S.hq (v2), Red Gems, buying, placing and validation, prestige, missions, the intro, residents, city hooks
       93*-hq-*.js      the low-poly models; 94-hq-world.js the 3D plot; 95-hq-ui.js the interface; 96*-hq-*.js life and activities
     Units: one grid cell is HQ_CELL world units (a person is about 36 units tall). */
  const HQ_CELL = 20;
  // six rarities (item.rar 0..5)
  const HQ_RAR = [
    { id: 'common', n: 'Common', c: '#b9c0cc' }, { id: 'uncommon', n: 'Uncommon', c: '#5fd068' }, { id: 'rare', n: 'Rare', c: '#4da3ff' },
    { id: 'epic', n: 'Epic', c: '#a35cff' }, { id: 'legendary', n: 'Legendary', c: '#ffc531' }, { id: 'mythical', n: 'Mythical', c: '#ff4d6d' },
  ];

  /* ---------- the old furniture (models in 93-hq-models.js) ----------
     id, n name, c old category (now the furniture subcategory; light → Lighting, plant/outdoor → Landscaping, holiday →
     Seasonal), r old rarity 0..4, w/d footprint in cells, h height in cells, at: 'wall' hangs on a wall piece, fn what it
     does (seat, bed, tv, arcade, pool, hoop, plant, light, neon, store, case, water, fire, music, gym, cook, craft), p the
     old cash price (Red Gems = p / 40, between 5 and 300), how the old unlock (hqCatalog in 92-hq-core.js turns it into the
     new one: HQ_FHOW). Ids that the new catalog (91c) also uses are drawn and sold as the new piece. */
  const HQ_FURN = [
    { id: 'couch_old', n: 'Old Couch', c: 'seat', r: 0, w: 3, d: 1, h: 1, at: 'in', fn: 'seat', how: 'start' },
    { id: 'armchair', n: 'Armchair', c: 'seat', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'seat', p: 450 },
    { id: 'beanbag', n: 'Beanbag', c: 'seat', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'seat', p: 300 },
    { id: 'sofa', n: 'Leather Sofa', c: 'seat', r: 1, w: 3, d: 1, h: 1, at: 'in', fn: 'seat', p: 1800 },
    { id: 'sectional', n: 'Corner Sectional', c: 'seat', r: 2, w: 3, d: 3, h: 1, at: 'in', fn: 'seat', p: 5200 },
    { id: 'recliner', n: 'Recliner', c: 'seat', r: 1, w: 1, d: 2, h: 1, at: 'in', fn: 'seat', p: 1200 },
    { id: 'gaming_chair', n: 'Gaming Chair', c: 'seat', r: 1, w: 1, d: 1, h: 2, at: 'in', fn: 'seat', p: 1500 },
    { id: 'bar_stool', n: 'Bar Stool', c: 'seat', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'seat', p: 220 },
    { id: 'bench_wood', n: 'Wooden Bench', c: 'seat', r: 0, w: 2, d: 1, h: 1, at: 'any', fn: 'seat', p: 350 },
    { id: 'throne_skull', n: 'Bone Throne', c: 'seat', r: 4, w: 2, d: 2, h: 3, at: 'in', fn: 'seat', how: 'mis:tier10' },
    // beds
    { id: 'mattress', n: 'Floor Mattress', c: 'bed', r: 0, w: 2, d: 3, h: 1, at: 'in', fn: 'bed', how: 'start' },
    { id: 'bed_single', n: 'Single Bed', c: 'bed', r: 0, w: 2, d: 3, h: 1, at: 'in', fn: 'bed', p: 700 },
    { id: 'bed_bunk', n: 'Bunk Bed', c: 'bed', r: 1, w: 2, d: 3, h: 2, at: 'in', fn: 'bed', p: 1400 },
    { id: 'bed_double', n: 'Double Bed', c: 'bed', r: 1, w: 3, d: 3, h: 1, at: 'in', fn: 'bed', p: 2400 },
    { id: 'bed_king', n: 'King Bed', c: 'bed', r: 2, w: 3, d: 4, h: 2, at: 'in', fn: 'bed', p: 7500 },
    { id: 'bed_canopy', n: 'Canopy Bed', c: 'bed', r: 3, w: 3, d: 4, h: 3, at: 'in', fn: 'bed', p: 22000 },
    { id: 'hammock', n: 'Hammock', c: 'bed', r: 1, w: 3, d: 1, h: 2, at: 'out', fn: 'bed', p: 900 },
    // tables and desks
    { id: 'crate_table', n: 'Crate Table', c: 'table', r: 0, w: 1, d: 1, h: 1, at: 'any', how: 'start' },
    { id: 'coffee_table', n: 'Coffee Table', c: 'table', r: 0, w: 2, d: 1, h: 1, at: 'in', p: 400 },
    { id: 'dining_table', n: 'Dining Table', c: 'table', r: 1, w: 3, d: 2, h: 1, at: 'in', p: 1600 },
    { id: 'desk_metal', n: 'Metal Desk', c: 'table', r: 0, w: 2, d: 1, h: 1, at: 'in', p: 600 },
    { id: 'gaming_setup', n: 'Gaming Setup', c: 'table', r: 2, w: 2, d: 1, h: 2, at: 'in', fn: 'tv', p: 6500 },
    { id: 'workbench_old', n: 'Old Workbench', c: 'table', r: 0, w: 2, d: 1, h: 1, at: 'in', fn: 'craft', how: 'start' },
    { id: 'workbench_pro', n: 'Pro Workbench', c: 'table', r: 2, w: 3, d: 1, h: 2, at: 'in', fn: 'craft', p: 6000 },
    { id: 'map_table', n: 'War Map Table', c: 'table', r: 2, w: 2, d: 2, h: 1, at: 'in', p: 4200 },
    { id: 'bar_counter', n: 'Bar Counter', c: 'table', r: 1, w: 3, d: 1, h: 1, at: 'in', fn: 'cook', p: 2600 },
    { id: 'kitchen_island', n: 'Kitchen Island', c: 'table', r: 1, w: 3, d: 2, h: 1, at: 'in', fn: 'cook', p: 3200 },
    { id: 'picnic_table', n: 'Picnic Table', c: 'table', r: 0, w: 3, d: 2, h: 1, at: 'out', fn: 'seat', p: 650 },
    // electronics
    { id: 'tv_crt', n: 'CRT Television', c: 'tech', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'tv', how: 'start' },
    { id: 'tv_flat', n: 'Flat TV', c: 'tech', r: 1, w: 2, d: 1, h: 2, at: 'in', fn: 'tv', p: 2200 },
    { id: 'tv_huge', n: 'Cinema Screen', c: 'tech', r: 2, w: 4, d: 1, h: 3, at: 'in', fn: 'tv', p: 9000 },
    { id: 'radio_old', n: 'Old Radio', c: 'tech', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'music', p: 250 },
    { id: 'ham_radio', n: 'Ham Radio Station', c: 'tech', r: 2, w: 2, d: 1, h: 2, at: 'in', fn: 'music', p: 5500 },
    { id: 'jukebox', n: 'Jukebox', c: 'tech', r: 2, w: 1, d: 1, h: 2, at: 'in', fn: 'music', p: 6800 },
    { id: 'speakers', n: 'Speaker Stack', c: 'tech', r: 1, w: 1, d: 1, h: 2, at: 'in', fn: 'music', p: 1700 },
    { id: 'monitors', n: 'Security Monitors', c: 'tech', r: 2, w: 2, d: 1, h: 2, at: 'in', fn: 'tv', p: 4800 },
    { id: 'satellite', n: 'Satellite Dish', c: 'tech', r: 1, w: 2, d: 2, h: 2, at: 'out', p: 2800 },
    // kitchen
    { id: 'fridge_old', n: 'Old Fridge', c: 'kitchen', r: 0, w: 1, d: 1, h: 2, at: 'in', fn: 'cook', p: 500 },
    { id: 'fridge_steel', n: 'Steel Fridge', c: 'kitchen', r: 1, w: 2, d: 1, h: 2, at: 'in', fn: 'cook', p: 2000 },
    { id: 'stove', n: 'Stove', c: 'kitchen', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'cook', p: 650 },
    { id: 'sink', n: 'Sink Counter', c: 'kitchen', r: 0, w: 2, d: 1, h: 1, at: 'in', fn: 'cook', p: 550 },
    { id: 'coffee_machine', n: 'Coffee Machine', c: 'kitchen', r: 1, w: 1, d: 1, h: 1, at: 'in', fn: 'cook', p: 900 },
    { id: 'vending_soda', n: 'Soda Machine', c: 'kitchen', r: 1, w: 1, d: 1, h: 2, at: 'in', p: 2400 },
    { id: 'vending_snack', n: 'Snack Machine', c: 'kitchen', r: 1, w: 1, d: 1, h: 2, at: 'in', p: 2400 },
    { id: 'water_cooler', n: 'Water Cooler', c: 'kitchen', r: 0, w: 1, d: 1, h: 1, at: 'in', p: 350 },
    // games and sport
    { id: 'arcade_zombie', n: 'Arcade: Zombie Smash', c: 'games', r: 2, w: 1, d: 1, h: 2, at: 'in', fn: 'arcade', p: 5000 },
    { id: 'arcade_racer', n: 'Arcade: Road Rage', c: 'games', r: 2, w: 1, d: 2, h: 2, at: 'in', fn: 'arcade', p: 6200 },
    { id: 'claw_machine', n: 'Claw Machine', c: 'games', r: 2, w: 1, d: 1, h: 2, at: 'in', fn: 'arcade', p: 5600 },
    { id: 'pinball', n: 'Pinball Table', c: 'games', r: 2, w: 1, d: 2, h: 2, at: 'in', fn: 'arcade', p: 5800 },
    { id: 'pool_table', n: 'Pool Table', c: 'games', r: 1, w: 3, d: 2, h: 1, at: 'in', fn: 'pool', p: 3800 },
    { id: 'ping_pong', n: 'Ping-Pong Table', c: 'games', r: 1, w: 3, d: 2, h: 1, at: 'in', p: 2100 },
    { id: 'foosball', n: 'Foosball Table', c: 'games', r: 1, w: 2, d: 1, h: 1, at: 'in', p: 1900 },
    { id: 'dartboard', n: 'Dartboard', c: 'games', r: 0, w: 1, d: 1, h: 1, at: 'wall', p: 300 },
    { id: 'hoop', n: 'Basketball Hoop', c: 'games', r: 1, w: 2, d: 1, h: 3, at: 'any', fn: 'hoop', p: 1600 },
    { id: 'punching_bag', n: 'Punching Bag', c: 'games', r: 0, w: 1, d: 1, h: 2, at: 'in', fn: 'gym', p: 700 },
    { id: 'weight_bench', n: 'Weight Bench', c: 'games', r: 1, w: 1, d: 2, h: 1, at: 'in', fn: 'gym', p: 1300 },
    { id: 'treadmill', n: 'Treadmill', c: 'games', r: 1, w: 1, d: 2, h: 2, at: 'in', fn: 'gym', p: 2600 },
    // lighting and neon
    { id: 'bulb', n: 'Hanging Bulb', c: 'light', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'light', how: 'start' },
    { id: 'floor_lamp', n: 'Floor Lamp', c: 'light', r: 0, w: 1, d: 1, h: 2, at: 'in', fn: 'light', p: 400 },
    { id: 'desk_lamp', n: 'Desk Lamp', c: 'light', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'light', p: 200 },
    { id: 'lava_lamp', n: 'Lava Lamp', c: 'light', r: 1, w: 1, d: 1, h: 1, at: 'in', fn: 'light', p: 800 },
    { id: 'string_lights', n: 'String Lights', c: 'light', r: 1, w: 3, d: 1, h: 1, at: 'wall', fn: 'light', p: 700 },
    { id: 'lantern', n: 'Camp Lantern', c: 'light', r: 0, w: 1, d: 1, h: 1, at: 'any', fn: 'light', p: 250 },
    { id: 'lamp_post', n: 'Street Lamp', c: 'light', r: 1, w: 1, d: 1, h: 3, at: 'out', fn: 'light', p: 1500 },
    { id: 'spotlight', n: 'Spotlight', c: 'light', r: 1, w: 1, d: 1, h: 2, at: 'any', fn: 'light', p: 1300 },
    { id: 'chandelier', n: 'Crystal Chandelier', c: 'light', r: 3, w: 2, d: 2, h: 1, at: 'in', fn: 'light', p: 26000 },
    { id: 'neon_skull', n: 'Neon Skull', c: 'light', r: 2, w: 2, d: 1, h: 2, at: 'wall', fn: 'neon', p: 3800 },
    { id: 'neon_open', n: 'Neon: OPEN', c: 'light', r: 1, w: 2, d: 1, h: 1, at: 'wall', fn: 'neon', p: 2200 },
    { id: 'neon_deb', n: 'Neon: DEAD END BLVD', c: 'light', r: 3, w: 4, d: 1, h: 2, at: 'wall', fn: 'neon', how: 'mis:neon_all' },
    { id: 'neon_arrow', n: 'Neon Arrow', c: 'light', r: 1, w: 2, d: 1, h: 1, at: 'wall', fn: 'neon', p: 2000 },
    { id: 'neon_heart', n: 'Neon Heart', c: 'light', r: 2, w: 1, d: 1, h: 1, at: 'wall', fn: 'neon', p: 3000 },
    // decor
    { id: 'boxes', n: 'Cardboard Boxes', c: 'decor', r: 0, w: 1, d: 1, h: 1, at: 'any', fn: 'store', how: 'start' },
    { id: 'crates', n: 'Supply Crates', c: 'decor', r: 0, w: 2, d: 1, h: 1, at: 'any', fn: 'store', p: 200 },
    { id: 'tires', n: 'Tire Stack', c: 'decor', r: 0, w: 1, d: 1, h: 1, at: 'any', p: 120 },
    { id: 'barrels', n: 'Oil Drums', c: 'decor', r: 0, w: 1, d: 1, h: 1, at: 'any', p: 180 },
    { id: 'tool_wall', n: 'Tool Wall', c: 'decor', r: 1, w: 2, d: 1, h: 2, at: 'wall', p: 1100 },
    { id: 'shelf', n: 'Metal Shelf', c: 'decor', r: 0, w: 2, d: 1, h: 2, at: 'in', fn: 'store', p: 450 },
    { id: 'bookshelf', n: 'Bookshelf', c: 'decor', r: 0, w: 2, d: 1, h: 2, at: 'in', p: 800 },
    { id: 'bookshelf_tall', n: 'Library Wall', c: 'decor', r: 2, w: 3, d: 1, h: 3, at: 'in', p: 4500 },
    { id: 'rug_small', n: 'Small Rug', c: 'decor', r: 0, w: 2, d: 1, h: 0, at: 'in', p: 200 },
    { id: 'rug_big', n: 'Big Rug', c: 'decor', r: 1, w: 3, d: 2, h: 0, at: 'in', p: 900 },
    { id: 'rug_round', n: 'Round Rug', c: 'decor', r: 1, w: 2, d: 2, h: 0, at: 'in', p: 700 },
    { id: 'painting_land', n: 'Landscape Painting', c: 'decor', r: 1, w: 2, d: 1, h: 1, at: 'wall', p: 1200 },
    { id: 'painting_abstract', n: 'Abstract Painting', c: 'decor', r: 1, w: 2, d: 1, h: 1, at: 'wall', p: 1400 },
    { id: 'painting_zombie', n: 'Portrait of a Zombie', c: 'decor', r: 2, w: 1, d: 1, h: 2, at: 'wall', p: 4200 },
    { id: 'poster', n: 'Movie Poster', c: 'decor', r: 0, w: 1, d: 1, h: 1, at: 'wall', p: 150 },
    { id: 'clock', n: 'Wall Clock', c: 'decor', r: 0, w: 1, d: 1, h: 1, at: 'wall', p: 250 },
    { id: 'mirror', n: 'Tall Mirror', c: 'decor', r: 1, w: 1, d: 1, h: 2, at: 'wall', p: 900 },
    { id: 'globe', n: 'Old Globe', c: 'decor', r: 1, w: 1, d: 1, h: 1, at: 'in', p: 1000 },
    { id: 'safe', n: 'Safe', c: 'decor', r: 1, w: 1, d: 1, h: 1, at: 'in', fn: 'store', p: 1800 },
    { id: 'gun_rack', n: 'Weapon Display', c: 'decor', r: 2, w: 2, d: 1, h: 2, at: 'wall', p: 5000 },
    { id: 'katana_rack', n: 'Blade Rack', c: 'decor', r: 2, w: 2, d: 1, h: 1, at: 'wall', p: 4600 },
    { id: 'mannequin', n: 'Armor Mannequin', c: 'decor', r: 2, w: 1, d: 1, h: 2, at: 'in', p: 4400 },
    { id: 'drum_kit', n: 'Drum Kit', c: 'decor', r: 2, w: 2, d: 2, h: 1, at: 'in', fn: 'music', p: 5200 },
    { id: 'guitar', n: 'Electric Guitar', c: 'decor', r: 1, w: 1, d: 1, h: 2, at: 'in', fn: 'music', p: 1900 },
    { id: 'piano', n: 'Grand Piano', c: 'decor', r: 3, w: 3, d: 3, h: 2, at: 'in', fn: 'music', p: 30000 },
    { id: 'aquarium', n: 'Fish Tank', c: 'decor', r: 1, w: 2, d: 1, h: 2, at: 'in', fn: 'water', p: 2600 },
    { id: 'aquarium_big', n: 'Reef Aquarium', c: 'decor', r: 3, w: 4, d: 1, h: 3, at: 'in', fn: 'water', p: 28000 },
    { id: 'trophy_case', n: 'Trophy Case', c: 'decor', r: 1, w: 2, d: 1, h: 2, at: 'in', fn: 'case', p: 2400 },
    { id: 'display_case', n: 'Glass Display Case', c: 'decor', r: 2, w: 1, d: 1, h: 2, at: 'in', fn: 'case', p: 3600 },
    { id: 'statue_zombie', n: 'Zombie Statue', c: 'decor', r: 2, w: 1, d: 1, h: 2, at: 'any', p: 5400 },
    { id: 'statue_hero', n: 'Survivor Statue', c: 'decor', r: 3, w: 2, d: 2, h: 3, at: 'any', p: 24000 },
    { id: 'statue_gold', n: 'Golden Survivor', c: 'decor', r: 4, w: 2, d: 2, h: 3, at: 'any', how: 'mis:all_rooms' },
    { id: 'car_statue', n: 'Golden Car Sculpture', c: 'decor', r: 4, w: 3, d: 2, h: 2, at: 'any', how: 'mis:cars_20' },
    { id: 'meteor', n: 'Meteorite Display', c: 'decor', r: 4, w: 2, d: 2, h: 2, at: 'in', how: 'find' },
    { id: 'eternal_flame', n: 'Eternal Flame', c: 'decor', r: 4, w: 1, d: 1, h: 2, at: 'any', fn: 'fire', how: 'mis:waves_100' },
    { id: 'plant_pot', n: 'Potted Plant', c: 'plant', r: 0, w: 1, d: 1, h: 1, at: 'any', fn: 'plant', p: 150 },
    { id: 'plant_tall', n: 'Tall Plant', c: 'plant', r: 0, w: 1, d: 1, h: 2, at: 'any', fn: 'plant', p: 350 },
    { id: 'palm_pot', n: 'Potted Palm', c: 'plant', r: 1, w: 1, d: 1, h: 2, at: 'any', fn: 'plant', p: 800 },
    { id: 'cactus', n: 'Cactus', c: 'plant', r: 0, w: 1, d: 1, h: 1, at: 'any', fn: 'plant', p: 180 },
    { id: 'bonsai', n: 'Bonsai', c: 'plant', r: 2, w: 1, d: 1, h: 1, at: 'in', fn: 'plant', how: 'surv:gardener' },
    { id: 'flower_vase', n: 'Flower Vase', c: 'plant', r: 0, w: 1, d: 1, h: 1, at: 'in', fn: 'plant', p: 220 },
    // outdoor
    { id: 'tree_oak', n: 'Oak Tree', c: 'outdoor', r: 0, w: 2, d: 2, h: 4, at: 'out', fn: 'plant', p: 500 },
    { id: 'tree_pine', n: 'Pine Tree', c: 'outdoor', r: 0, w: 2, d: 2, h: 4, at: 'out', fn: 'plant', p: 500 },
    { id: 'tree_cherry', n: 'Cherry Blossom', c: 'outdoor', r: 2, w: 2, d: 2, h: 4, at: 'out', fn: 'plant', p: 3500 },
    { id: 'bush', n: 'Round Bush', c: 'outdoor', r: 0, w: 1, d: 1, h: 1, at: 'out', fn: 'plant', p: 120 },
    { id: 'hedge', n: 'Hedge', c: 'outdoor', r: 0, w: 3, d: 1, h: 1, at: 'out', fn: 'plant', p: 300 },
    { id: 'flower_bed', n: 'Flower Bed', c: 'outdoor', r: 0, w: 2, d: 1, h: 0, at: 'out', fn: 'plant', p: 260 },
    { id: 'gnome', n: 'Garden Gnome', c: 'outdoor', r: 1, w: 1, d: 1, h: 1, at: 'out', p: 600 },
    { id: 'flamingo', n: 'Pink Flamingo', c: 'outdoor', r: 1, w: 1, d: 1, h: 1, at: 'out', how: 'sea:summer' },
    { id: 'bird_bath', n: 'Bird Bath', c: 'outdoor', r: 1, w: 1, d: 1, h: 1, at: 'out', fn: 'water', p: 900 },
    { id: 'fountain', n: 'Garden Fountain', c: 'outdoor', r: 2, w: 2, d: 2, h: 2, at: 'out', fn: 'water', p: 6800 },
    { id: 'fountain_big', n: 'Grand Fountain', c: 'outdoor', r: 3, w: 4, d: 4, h: 3, at: 'out', fn: 'water', p: 32000 },
    { id: 'bbq', n: 'BBQ Grill', c: 'outdoor', r: 1, w: 1, d: 1, h: 1, at: 'out', fn: 'cook', p: 1100 },
    { id: 'fire_pit', n: 'Fire Pit', c: 'outdoor', r: 1, w: 2, d: 2, h: 1, at: 'out', fn: 'fire', p: 1300 },
    { id: 'patio_set', n: 'Patio Set', c: 'outdoor', r: 1, w: 2, d: 2, h: 1, at: 'out', fn: 'seat', p: 1700 },
    { id: 'umbrella', n: 'Patio Umbrella', c: 'outdoor', r: 1, w: 2, d: 2, h: 3, at: 'out', p: 800 },
    { id: 'lounger', n: 'Pool Lounger', c: 'outdoor', r: 1, w: 1, d: 2, h: 1, at: 'any', fn: 'seat', p: 900 },
    { id: 'hot_tub', n: 'Hot Tub', c: 'outdoor', r: 2, w: 3, d: 3, h: 1, at: 'any', fn: 'water', p: 9800 },
    { id: 'tent', n: 'Camping Tent', c: 'outdoor', r: 0, w: 2, d: 2, h: 2, at: 'out', p: 600 },
    { id: 'sandbags', n: 'Sandbag Wall', c: 'outdoor', r: 0, w: 2, d: 1, h: 1, at: 'out', p: 250 },
    { id: 'barricade', n: 'Barricade', c: 'outdoor', r: 0, w: 2, d: 1, h: 1, at: 'out', p: 300 },
    { id: 'flag_pole', n: 'Flag Pole', c: 'outdoor', r: 1, w: 1, d: 1, h: 4, at: 'out', p: 1200 },
    { id: 'mailbox', n: 'Mailbox', c: 'outdoor', r: 0, w: 1, d: 1, h: 1, at: 'out', p: 150 },
    { id: 'wind_turbine', n: 'Wind Turbine', c: 'outdoor', r: 2, w: 2, d: 2, h: 5, at: 'out', p: 7200 },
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
  ];  const HQ_FBY = Object.fromEntries(HQ_FURN.map(f => [f.id, f]));
  // the old furniture in the new catalog: what an old unlock becomes, gem prices for pieces that were never sold, and the
  // cheap-but-nice commons that are Uncommon now
  const HQ_FHOW = { throne_skull: 'mis:land_10', neon_deb: 'mis:neon_all', statue_gold: 'mis:cat_all', car_statue: 'mis:cars_20', meteor: 'mis:col_25',
    eternal_flame: 'mis:waves_100', bonsai: 'mis:harvest_5' };
  const HQ_FGEM = { couch_old: 8, mattress: 6, crate_table: 5, workbench_old: 6, tv_crt: 5, bulb: 5, boxes: 5, flamingo: 25, xmas_tree: 45, gift_pile: 25, snowman: 25,
    wreath: 25, pumpkins: 25, jack_lantern: 45, scarecrow: 25, tombstone: 25, flower_arch: 45, beach_chair: 25 };
  const HQ_FUNC = ['armchair', 'beanbag', 'bed_single', 'coffee_table', 'desk_metal', 'fridge_old', 'floor_lamp', 'bookshelf', 'clock', 'plant_tall', 'flower_bed',
    'picnic_table', 'tent', 'bench_wood', 'lantern', 'radio_old'];
  const HQ_FSUBS = [['seat', 'Seating'], ['bed', 'Beds'], ['table', 'Tables'], ['tech', 'Electronics'], ['kitchen', 'Kitchen'], ['games', 'Games & Sport'], ['decor', 'Decor']];

  // the greenhouse (LIFE): what can be grown (grow: real seconds) and the Red Gems a harvest gives
  const HQ_PLANTS = [
    { id: 'herbs', n: 'Herbs', c: '#5fbf5a', grow: 300, gem: 1 }, { id: 'tomato', n: 'Tomatoes', c: '#e0453a', grow: 600, gem: 2 },
    { id: 'sunflower', n: 'Sunflowers', c: '#ffd23f', grow: 900, gem: 2 }, { id: 'cotton', n: 'Cotton', c: '#f4f4f4', grow: 1500, gem: 3 },
    { id: 'bamboo', n: 'Bamboo', c: '#8fd14f', grow: 2400, gem: 4 }, { id: 'glowshroom', n: 'Glow Shrooms', c: '#4dfcff', grow: 3600, gem: 5 },
  ];
  const HQ_GARDEN = n => Math.max(2, Math.min(12, 2 + 4 * n));   // planting slots: 2, plus 4 for every greenhouse placed (n)

  /* ---------- residents ----------
     The town's people. A resident moves in when there is a free home (hqCapacity: the cap of placed buildings, hotels too);
     the waiting line is: people you rescued in the city first, then this list in order, then the townsfolk (HQ_TOWNSFOLK).
     find: they never just turn up: you rescue them in Zombie Town (free roam), where they wave for help once your land and
     level allow (dist 'any' = every district). bonus: what they do for your runs while they have a home here.
     look: for hqPerson(look) (look.role picks the model's work clothes). fac: the facility they like to work at. */
  const HQ_ROLES = {
    mechanic: { n: 'Mechanic', fac: 'garage', ic: 'wrench' }, gardener: { n: 'Gardener', fac: 'greenhouse', ic: 'leaf' }, builder: { n: 'Builder', fac: 'workshop', ic: 'brick' },
    engineer: { n: 'Engineer', fac: 'workshop', ic: 'bolt' }, shopkeeper: { n: 'Shopkeeper', fac: 'grocery', ic: 'bag' }, doctor: { n: 'Doctor', fac: 'hospital', ic: 'heart' },
    cook: { n: 'Cook', fac: 'restaurant', ic: 'cup' }, artist: { n: 'Artist', fac: 'museum', ic: 'star' }, athlete: { n: 'Athlete', fac: 'court', ic: 'ball' },
    resident: { n: 'Resident', fac: 'park', ic: 'home' },
  };
  const hqLk = (skin, hair, hairStyle, top, legs, shoes, hat, role) => ({ skin, hair, hairStyle, top, legs, shoes, hat, role });
  const HQ_RES = [
    { id: 'rusty', n: 'Rusty Mendez', role: 'mechanic', pers: 'Gruff and loyal; talks to engines more than to people.', look: hqLk('#c68a5a', '#2b1d14', 'short', '#3a5a8a', '#2f4a72', '#2a2a2a', '#c8402a', 'mechanic'),
      find: { dist: 'oldtown', lvl: 1, land: 1, txt: 'Hiding under a car in an Old Town garage' }, bonus: { k: 'ride', txt: 'Your own ride starts every run 20% tougher' },
      lines: ['Hand me that wrench. No, the other one.', 'Engines don\'t lie. People do.', 'I can hear a bad gearbox from three blocks away.', 'Your ride is purring. You\'re welcome.'] },
    { id: 'pip', n: 'Pip Kowalski', role: 'builder', pers: 'Hyper, nosy and fearless; never empty-handed.', look: hqLk('#f0c8a8', '#d8783a', 'messy', '#7ad957', '#4a4f5a', '#c8402a', null, 'scavenger'),
      find: { dist: 'any', lvl: 2, land: 1, txt: 'Rummaging through a ruined shop' }, bonus: { k: 'scav', txt: 'One more Red Gem in every city cache' },
      lines: ['Found a hammer! A good hammer!', 'Every crate is a present if you think about it.', 'I can build a shed out of anything. I have.', 'Bags full, pockets full, heart full.'] },
    { id: 'amara', n: 'Dr. Amara Osei', role: 'doctor', pers: 'Calm, dry-humoured and unshakeable.', look: hqLk('#5a3a24', '#120c08', 'bun', '#f4f4f4', '#4da3ff', '#f4f4f4', null, 'doctor'),
      find: { dist: 'downtown', lvl: 3, land: 2, txt: 'Barricaded inside a Downtown clinic' }, bonus: { k: 'medic', txt: 'Start every run with 15% more health' },
      lines: ['Hold still. This will only sting a lot.', 'Drink water. Avoid bites. Doctor\'s orders.', 'I patched up worse than you. Just not alive.', 'Sleep, eat, then go hit something.'] },
    { id: 'lou', n: 'Big Lou', role: 'cook', pers: 'Loud, warm and generous; feeds everyone.', look: hqLk('#e8b48a', '#3a2a1a', 'bald', '#f4f4f4', '#2b2f3a', '#1e1e24', '#ffffff', 'cook'),
      find: { dist: 'any', lvl: 4, land: 2, txt: 'Grilling on a rooftop, smoke rising for blocks' }, bonus: { k: 'xp', txt: '+10% XP in every run (nobody fights hungry)' },
      lines: ['Soup\'s on! It\'s mostly beans. It\'s always mostly beans.', 'Nobody fights hungry in my house.', 'Secret ingredient? Desperation.', 'You look thin. Sit. Eat.'] },
    { id: 'sarge', n: 'Sarge Holloway', role: 'athlete', pers: 'Ex-army, stern, secretly soft. Runs laps at dawn.', look: hqLk('#c68a5a', '#8a8a8a', 'buzz', '#5d6b43', '#4a5236', '#2a2a2a', '#4a5236', 'guard'),
      find: { dist: 'any', lvl: 5, land: 3, txt: 'Holding an old army checkpoint alone' }, bonus: { k: 'guard', txt: 'Start every run with 25 extra armor' },
      lines: ['Perimeter is secure. For now.', 'Twenty laps before breakfast. Move it.', 'I\'ve seen hordes. This is a Tuesday.', 'Good work out there. Don\'t let it go to your head.'] },
    { id: 'fern', n: 'Fern Okafor', role: 'gardener', pers: 'Gentle and patient; hums to the plants.', look: hqLk('#7a4e32', '#1c120c', 'afro', '#8fae8b', '#7a5534', '#5a4030', '#e6d08e', 'gardener'),
      find: { dist: 'any', lvl: 7, land: 3, txt: 'Tending a hidden rooftop garden' }, bonus: { k: 'garden', txt: 'Plants in your greenhouses grow twice as fast' },
      lines: ['Things still grow. That\'s the whole point.', 'Talk to your plants. They listen better than people.', 'A little green makes this place a home.', 'The weeds survived the apocalypse. So can we.'] },
    { id: 'volt', n: 'Volt Cruz', role: 'engineer', pers: 'Brilliant, twitchy, allergic to small talk.', look: hqLk('#d8a070', '#4dfcff', 'pony', '#2a2e48', '#3a3f4c', '#ffd23f', null, 'engineer'),
      find: { dist: 'industrial', lvl: 10, land: 4, txt: 'Rewiring a substation in the Industrial District' }, bonus: { k: 'radar', txt: 'Hidden collectibles show on the radar for the first minute of a run' },
      lines: ['Don\'t touch the blue wire. Or the red one. Just don\'t touch.', 'I rebuilt the generator with a toaster. It\'s fine.', 'Volts, amps, vibes.', 'Sparks mean it\'s working. Mostly.'] },
    { id: 'goldie', n: 'Goldie Banks', role: 'shopkeeper', pers: 'Smooth talker; always has a deal.', look: hqLk('#f0c8a8', '#f2d878', 'long', '#b45cff', '#14161c', '#ffd23f', null, 'merchant'),
      find: { dist: 'desert', lvl: 14, land: 5, txt: 'Running a trading stall in Desert Town' }, bonus: { k: 'cash', txt: '+10% cash from every run' },
      lines: ['For you? Special price.', 'Money still talks. It just whispers now.', 'Everything\'s for sale. Except me.', 'I traded a can of peaches for a jukebox once.'] },
    { id: 'nova', n: 'DJ Nova', role: 'artist', pers: 'Pure energy; turns everything into a party.', look: hqLk('#a8724a', '#ff4dd2', 'mohawk', '#14161c', '#2e3e63', '#ffffff', null, 'dj'),
      find: { dist: 'snow', lvl: 18, land: 6, txt: 'Broadcasting from a Snowy City radio station' }, bonus: { k: 'xp2', txt: '+10% XP in every run (morale is high)' },
      lines: ['This one goes out to the last ones alive!', 'Bass so heavy the dead nod along.', 'Silence is for graveyards. We\'re not dead yet.', 'Turn it up!'] },
    { id: 'hale', n: 'Professor Hale', role: 'artist', pers: 'Eccentric curator of strange and beautiful things.', look: hqLk('#e8c4a0', '#d8d8d8', 'side', '#7a5534', '#4a3a2a', '#3a2a1a', '#3a2a1a', 'curator'),
      find: { dist: 'any', lvl: 15, land: 7, txt: 'Guarding a crate of curiosities' }, bonus: { k: 'col', txt: 'Collectibles pay double Red Gems' },
      lines: ['Fascinating. Absolutely fascinating.', 'Every object tells a story. Most of them end badly.', 'A museum at the end of the world. Why not?', 'History is written by the survivors. That\'s us.'] },
    { id: 'dina', n: 'Dina "Sparkplug" Reyes', role: 'mechanic', pers: 'Fast, cheerful and always covered in oil.', look: hqLk('#d9a27a', '#1a1a1a', 'pony', '#e84a3c', '#2f4a72', '#2a2a2a', null, 'mechanic'),
      lines: ['Give me ten minutes and that car will fly. Not literally. Probably.', 'Oil is just perfume for engines.', 'I named the tow truck Gloria.', 'Need a tune-up? I need a coffee.'] },
    { id: 'moss', n: 'Old Moss', role: 'gardener', pers: 'Slow-talking, wise, older than the hills he plants.', look: hqLk('#e0b08a', '#e8e8e8', 'bald', '#6b7a3a', '#5a4a3a', '#4a3a2a', '#c9a86a', 'gardener'),
      lines: ['Plant a tree today. Sit under it tomorrow. Well, in ten years.', 'Patience grows best in poor soil.', 'Mind the seedlings, youngster.', 'The rain knows what it\'s doing.'] },
    { id: 'bricks', n: 'Tomasz "Bricks" Novak', role: 'builder', pers: 'Huge, quiet, builds walls straighter than a ruler.', look: hqLk('#f0c8a8', '#7a5a3a', 'buzz', '#f2c230', '#4a4f5a', '#6a4a2a', '#ffd23f', 'builder'),
      lines: ['A good wall is a happy wall.', 'Measure twice. Hammer once.', 'Foundations first. Always foundations.', 'Hand me that level. The bubble knows.'] },
    { id: 'jo', n: 'Jo Whitaker', role: 'builder', pers: 'A carpenter who hums while she saws.', look: hqLk('#8a5a3a', '#2a1a10', 'bun', '#9a6a3f', '#3a3f4c', '#6e4a2c', null, 'builder'),
      lines: ['Smell that? Fresh pine. Best smell there is.', 'I can make a porch out of a pallet. Watch me.', 'Sanded it twice. You\'re welcome.', 'Wood remembers. Treat it kindly.'] },
    { id: 'ada', n: 'Ada Lin', role: 'engineer', pers: 'Precise, curious, keeps the lights on.', look: hqLk('#f0d0b0', '#111111', 'short', '#3c8de8', '#2b2f3a', '#ffffff', null, 'engineer'),
      lines: ['The grid is stable. I checked it four times.', 'Every lamp in town is on my spreadsheet.', 'Solar panels: the only good thing about the sun.', 'If it blinks, it\'s mine.'] },
    { id: 'mo', n: 'Mo Haddad', role: 'shopkeeper', pers: 'Friendly grocer who knows everyone\'s order.', look: hqLk('#b5835a', '#1a1a1a', 'side', '#46b86a', '#2b2f3a', '#3a2a1a', null, 'merchant'),
      lines: ['Fresh canned peaches! Well, canned.', 'Your usual? I saved you one.', 'Open every day. Even the end of the world.', 'The shelves are full. That\'s a good day.'] },
    { id: 'kit', n: 'Nurse Kit Alvarez', role: 'doctor', pers: 'Kind, tough, remembers every scraped knee.', look: hqLk('#c99068', '#4a2a1a', 'long', '#7fb8d8', '#7fb8d8', '#f4f4f4', null, 'doctor'),
      lines: ['Bandage on, chin up.', 'You again? Sit down, let me look.', 'Wash your hands. Yes, now.', 'A clinic in our own town. Who\'d have thought?'] },
    { id: 'rosa', n: 'Rosa Bianchi', role: 'cook', pers: 'Runs the kitchen like a general, feeds like a grandma.', look: hqLk('#f0c8a8', '#3a1a10', 'bun', '#8e2f2a', '#2b2f3a', '#1e1e24', '#ffffff', 'cook'),
      lines: ['Sit! Eat! Then talk.', 'Sauce is a Sunday job. Every day is Sunday now.', 'Who touched my basil?', 'The diner is open. The pie is not optional.'] },
    { id: 'zane', n: 'Zane Okoro', role: 'artist', pers: 'Painter who turns ruins into murals.', look: hqLk('#6a4028', '#1a1a1a', 'spiky', '#f08a2c', '#2e3e63', '#ffffff', '#e84a3c', 'musician'),
      lines: ['That wall? Blank canvas.', 'I painted the water tower. You\'re welcome, town.', 'Colour is how we say we\'re still here.', 'Hold still, I\'m sketching you.'] },
    { id: 'tia', n: 'Tia Brooks', role: 'athlete', pers: 'Basketball star; trash talk is her love language.', look: hqLk('#7a4a2a', '#1a1a1a', 'afro', '#e84a3c', '#14161c', '#ffffff', null, 'scout'),
      lines: ['Nothing but net. Every time.', 'Want to play? I\'ll spot you twenty points.', 'The court is my office.', 'Defense wins games. Offense wins hearts.'] },
    { id: 'dash', n: 'Dash Cooper', role: 'athlete', pers: 'Runner who outpaced a horde and never stopped running.', look: hqLk('#f0c8a8', '#d8b060', 'messy', '#3dd9ff', '#2b2f3a', '#ff3d8b', null, 'scout'),
      lines: ['Morning run, ten laps of town. Easy.', 'Fast feet, full heart.', 'The gym is the best thing you built.', 'I don\'t walk anywhere. On principle.'] },
    { id: 'june', n: 'Granny June', role: 'resident', pers: 'Knits, gossips and outlived three apocalypse rumours.', look: hqLk('#f0d0b8', '#e0e0e0', 'bun', '#b07aff', '#6a5a7a', '#5a4a3a', null, ''),
      lines: ['Back in my day, the zombies had manners.', 'Come here, let me fix your collar.', 'This town is lovely, dear. Lovely.', 'I knitted a scarf for the scarecrow.'] },
    { id: 'milo', n: 'Milo Park', role: 'resident', pers: 'A kid with a skateboard and a thousand questions.', look: hqLk('#f0d0b0', '#2a1a10', 'messy', '#46b86a', '#3c8de8', '#e84a3c', '#f2c230', 'scout'),
      lines: ['Can I have a skate ramp? Please?', 'Did you really fight a giant zombie?', 'I found a frog. His name is Kevin.', 'This is the best town ever!'] },
    { id: 'bea', n: 'Bea Thornton', role: 'resident', pers: 'Retired teacher, reads on every bench in town.', look: hqLk('#c99068', '#7a7a7a', 'side', '#2e3e63', '#6a5a4a', '#3a2a1a', null, ''),
      lines: ['Have you read this one? You should.', 'Quiet, please. Chapter twelve.', 'A town needs a library. Just saying.', 'Good morning! Lovely day for surviving.'] },
  ];
  // the townsfolk: generated residents who follow the named ones once there are homes for them (ids t1..t120)
  const HQ_TOWNSFOLK = {
    first: ['Alex', 'Sam', 'Jamie', 'Riley', 'Casey', 'Morgan', 'Avery', 'Quinn', 'Rowan', 'Harper', 'Elliot', 'Noor', 'Kai', 'Lena', 'Omar', 'Priya', 'Hugo', 'Ines', 'Theo', 'Yara', 'Felix', 'Mina', 'Ezra', 'Sofia'],
    last: ['Hart', 'Lopez', 'Baker', 'Nguyen', 'Silva', 'Murphy', 'Khan', 'Ross', 'Ito', 'Kim', 'Moreau', 'Dube', 'Hayes', 'Costa', 'Byrne', 'Ward', 'Nakamura', 'Fox', 'Reid', 'Adeyemi'],
    skin: ['#f0d0b0', '#e8b48a', '#c99068', '#a8724a', '#7a4e32', '#5a3a24'], hair: ['#1a1a1a', '#3a2a1a', '#7a5a3a', '#d8b060', '#a83a1a', '#e0e0e0', '#4a2a4a'],
    style: ['short', 'messy', 'bun', 'bald', 'buzz', 'afro', 'pony', 'long', 'side', 'spiky'], legs: ['#2b2f3a', '#2e3e63', '#4a4f5a', '#6a5a4a', '#3a5a3a'],
    lines: ['Thanks for the roof over my head.', 'Nice day in town, isn\'t it?', 'I heard the mayor built that wall by hand.', 'Best neighbourhood in the dead city.', 'I sleep better behind your walls.',
      'Have you seen the view from the hill?', 'Somebody should start a band.', 'I\'m saving up for a hot tub. Dreaming, anyway.'],
    n: 120,
  };

  /* ---------- titles you can earn at the headquarters (wear them in the Profile like the game's own) ---------- */
  const HQ_TITLES = { builder: 'Master Builder', collector: 'Collector', mayor: 'Mayor', founder: 'Metropolis Founder', landlord: 'Landlord', architect: 'Hand Architect',
    gardener: 'Green Thumb', shutter: 'Shutterbug', gemlord: 'Gem Hoarder', baller: 'Baller', host: 'Host of the Town', seasons: 'All-Seasons Host' };

  /* ---------- HQ missions and achievements ----------
     kind 'mission' (the guide and the town's goals) or 'achievement' (milestones). val: a counter from hqTrack (h.prog[val])
     or a function (h, s) => number read from the save. need: the target. rew: { gems, item (catalog id), title (HQ_TITLES id),
     cos (a cosmetic id from COSM) }, paid once by hqClaim. after: opens only when that one is done ('intro': after the intro).
     sea: counts only during that season or festival. Counters (hqTrack): place, place_<cat>, place_<sub>, buy, recolor, photo,
     name, expand, driveout, visit, harvest, hoops, arcade, pool, wave, collect, sea_<season> (placing a seasonal piece then). */
  // what each facility is called in mission texts
  const HQ_FACN = { home: 'home (any house)', garage: 'vehicle garage', workshop: 'workshop', greenhouse: 'greenhouse', grocery: 'grocery store', restaurant: 'diner',
    gas: 'gas station', park: 'town park', court: 'basketball court', pool: 'swimming pool', arcade: 'arcade', gym: 'gym', parking: 'parking garage', dealer: 'car dealership',
    hospital: 'hospital', museum: 'museum', theater: 'movie theater', hotel: 'hotel', helipad: 'helipad', townhall: 'town hall', mall: 'shopping mall', office: 'skyscraper' };
  const HQ_MIS = [], HQ_MSBY = {};
  // built by 92-hq-core.js once 91c (land levels, ranks, categories) has loaded
  function hqMisData() {
  // rew.gems below are the old amounts. Red Gems are scarce: an HQ achievement pays 1 (2 for the biggest, old 250+), an HQ
  // mission a twentieth of the old amount, 1 to 3
  const hqGemCut = (kind, g) => kind === 'achievement' ? (g >= 250 ? 2 : 1) : Math.max(1, Math.min(3, Math.round(g / 20)));
  const hqM = (id, kind, n, t, need, val, rew, o) => { if (rew && rew.gems) rew.gems = hqGemCut(kind, rew.gems); HQ_MIS.push(Object.assign({ id, kind, n, t, need, val, rew }, o)); };
  // the guide after the intro
  [['g_furn', 'Make It Cosy', 'Place a piece of furniture', 'place_furniture', 1, 15], ['g_light', 'First Light', 'Place a light', 'place_lighting', 1, 15],
    ['g_plant', 'Green Thumb', 'Place 3 pieces of landscaping', 'place_landscaping', 3, 20], ['g_door', 'Come On In', 'Place a door', 'place_door', 1, 15],
    ['g_roof', 'A Roof Overhead', 'Put a roof piece on top of your walls', 'place_roof', 1, 25], ['g_hand', 'Built by Hand', 'Build a home by hand: 4 walls and a roof', (h) => hqHandN(h), 1, 40],
    ['g_road', 'Paved', 'Lay a road, path or driveway', 'place_property', 1, 10], ['g_color', 'Splash of Colour', 'Recolour a placed piece', 'recolor', 1, 10],
    ['g_name', 'Name Your Town', 'Give your town a name (Showcase)', 'name', 1, 15], ['g_photo', 'Say Cheese', 'Take a photo of your town', 'photo', 1, 15],
    ['g_bp', 'Blueprint', 'Place a whole building from a blueprint', 'place_buildings', 1, 50], ['g_res', 'First Neighbour', 'Have a resident move in: build a home for them', h => hqResN(h), 1, 40],
    ['g_expand', 'More Room', 'Expand your land', h => h.land, 2, 50], ['g_protect', 'Keep Them Out', 'Place a piece of protection', 'place_protection', 1, 25],
    ['g_drive', 'Road Trip', 'Drive out of your town into Zombie Town', 'driveout', 1, 15], ['g_car', 'Parked Pretty', 'Park a vehicle decoration', 'place_vehicles', 1, 20],
  ].forEach(([id, n, t, val, need, gems]) => hqM(id, 'mission', n, t, need, val, { gems }, { after: 'intro' }));
  // placed pieces, distinct items owned, gems earned, hand-built homes
  [[10, 20], [50, 40], [200, 80], [500, 150], [1000, 250, 'builder'], [1500, 400]].forEach(([need, gems, title], i) =>
    hqM('pl_' + need, 'achievement', ['Builder', 'Contractor', 'Developer', 'Construction Boss', 'Master Builder', 'Skyline Maker'][i], 'Have ' + need + ' pieces placed', need, h => h.placed.length, { gems, title }));
  [[5, 15], [15, 30], [30, 60], [60, 100], [100, 180], [150, 300, 'collector']].forEach(([need, gems, title], i) =>
    hqM('own_' + need, 'achievement', ['Shopper', 'Decorator', 'Interior Designer', 'Curator of Stuff', 'Collector', 'Catalog Complete-ish'][i], 'Own ' + need + ' different items', need, h => Object.keys(h.own).length, { gems, title }));
  [[500, 25], [2000, 50], [5000, 100], [10000, 150, null, 'acc:chain'], [25000, 250, 'gemlord'], [50000, 400]].forEach(([need, gems, title, cos], i) =>
    hqM('gl_' + need, 'achievement', ['Red Handed', 'Gem Pocket', 'Gem Sack', 'Gem Vault', 'Gem Hoarder', 'Red Fortune'][i], 'Earn ' + need.toLocaleString('en-US') + ' Red Gems in all', need, h => h.gemLife, { gems, title, cos }));
  [[1, 40], [5, 120, 'architect'], [20, 300]].forEach(([need, gems, title], i) =>
    hqM('hand_' + need, 'achievement', ['Handmade Home', 'Hand Architect', 'Self-Built Suburb'][i], 'Build ' + need + (need > 1 ? ' homes' : ' home') + ' by hand (4 walls and a roof each)', need, h => hqHandN(h), { gems, title }));
  // land levels and prestige ranks (names from HQ_LAND / HQ_RANKS in 91c)
  const HQ_LANDREW = { 2: [50], 3: [80, 'hat:hardhat'], 4: [100], 5: [140, 'acc:bandana'], 6: [180, 'hat:cowboy'], 7: [220, 'outfit:tux'], 8: [260], 9: [300, 'hat:tophat'], 10: [400, 'hat:crown', 'throne_skull', 'founder'] };
  for (let l = 2; l <= 10; l++) { const r = HQ_LANDREW[l]; hqM('land_' + l, 'achievement', HQ_LAND[l - 1].n, 'Expand your land to ' + HQ_LAND[l - 1].n, l, h => h.land, { gems: r[0], cos: r[1], item: r[2], title: r[3] }); }
  for (let i = 1; i < HQ_RANKS.length; i++) hqM('rank_' + i, 'achievement', HQ_RANKS[i].n, 'Reach the prestige rank ' + HQ_RANKS[i].n, i, h => hqRankMax(h), { gems: 15 * i + 10 });
  // one of each working facility
  [['home', 'Home Sweet Home', 30], ['garage', 'Car Keeper', 40, 'outfit:mechanic'], ['workshop', 'Workshop Open', 40], ['greenhouse', 'Glass House', 40], ['grocery', 'Corner Shop', 50],
    ['restaurant', 'Order Up', 50, 'hat:chef'], ['gas', 'Fill Her Up', 50], ['park', 'Park Life', 50], ['court', 'Courtside', 60], ['pool', 'Pool Party', 60, 'acc:shades'],
    ['arcade', 'Insert Coin', 60, 'hat:headphones'], ['gym', 'Pump Iron', 60], ['parking', 'Plenty of Parking', 70], ['dealer', 'Showroom Floor', 80], ['hospital', 'Town Clinic', 80, 'outfit:medic'],
    ['museum', 'Grand Opening', 80], ['theater', 'Now Showing', 80], ['hotel', 'Check-In', 90], ['helipad', 'Touchdown', 90], ['townhall', 'Town Hall', 100, null, 'mayor'],
    ['mall', 'Shop Till You Drop', 100], ['office', 'Skyline', 120],
  ].forEach(([fac, n, gems, cos, title]) => hqM('fac_' + fac, 'mission', n, 'Place a working ' + (HQ_FACN[fac] || fac), 1, h => hqFacN(h, fac), { gems, cos, title }));
  // residents
  [[1, 30], [5, 80, 'acc:scarf'], [10, 150, null, 'landlord'], [25, 300, 'outfit:neon'], [50, 500, null, 'host']].forEach(([need, gems, cos, title], i) =>
    hqM('res_' + need, 'achievement', ['First Resident', 'Neighbours', 'Ten Households', 'Busy Streets', 'Boom Town'][i], 'Have ' + need + (need > 1 ? ' residents' : ' resident') + ' living in your town', need, h => hqResN(h), { gems, cos, title }));
  // every category used
  for (const c of HQ_ICATS) hqM('cat_' + c.id, 'mission', c.n + ' Starter', 'Place something from ' + c.n, 1, 'place_' + c.id, { gems: c.id === 'buildings' ? 25 : 10 });
  hqM('cat_all', 'achievement', 'A Bit of Everything', 'Place something from every category', HQ_ICATS.length, h => HQ_ICATS.filter(c => (h.prog['place_' + c.id] || 0) > 0).length, { gems: 150, item: 'statue_gold' });
  // recolours, photos, the town's name
  [[1, 5], [10, 30], [50, 80]].forEach(([need, gems], i) => hqM('rc_' + need, 'achievement', ['Fresh Coat', 'Colour Scheme', 'Paint Everything'][i], 'Recolour placed pieces ' + need + (need > 1 ? ' times' : ' time'), need, 'recolor', { gems }));
  [[1, 10], [10, 40, 'hat:party'], [50, 100, null, 'shutter']].forEach(([need, gems, cos, title], i) => hqM('ph_' + need, 'achievement', ['First Snapshot', 'Photo Album', 'Shutterbug'][i], 'Take ' + need + (need > 1 ? ' photos' : ' photo') + ' of your town', need, 'photo', { gems, cos, title }));
  // seasons and festivals: place a seasonal piece while it is on
  [['winter', 'Winter Wonderland', 'acc:scarf'], ['spring', 'Spring Bloom'], ['summer', 'Summer Vibes', 'acc:shades'], ['fall', 'Harvest Moon'], ['christmas', 'Deck the Halls', 'hat:party'], ['halloween', 'Spooky Town']]
    .forEach(([s, n, cos]) => hqM('sea_' + s, 'mission', n, 'Place a seasonal piece in ' + s.replace(/^./, c => c.toUpperCase()), 1, 'sea_' + s, { gems: 40, cos }, { sea: s }));
  hqM('sea_all', 'achievement', 'All Year Round', 'Celebrate every season and festival in your town', 6, h => ['winter', 'spring', 'summer', 'fall', 'christmas', 'halloween'].filter(s => h.prog['sea_' + s] > 0).length, { gems: 200, title: 'seasons' });
  // the activities
  [[5, 20], [15, 40], [30, 80, 'baller']].forEach(([need, gems, title], i) => hqM('hoops_' + need, 'achievement', ['Swish', 'Hot Hand', 'Baller'][i], 'Score ' + need + ' in one game of hoops', need, h => +h.act.hoops || 0, { gems, title }));
  hqM('arcade_1', 'mission', 'Game Night', 'Play an arcade game', 1, 'arcade', { gems: 15 });
  hqM('arcade_3', 'achievement', 'Arcade Regular', 'Set a high score on 3 different arcade games', 3, h => Object.keys(h.act.arcade || {}).length, { gems: 60 });
  hqM('arcade_25', 'achievement', 'Arcade Rat', 'Play 25 arcade games', 25, 'arcade', { gems: 60 });
  [[1, 15], [5, 40], [20, 100]].forEach(([need, gems], i) => hqM('pool_' + need, 'achievement', ['Rack \'Em', 'Pool Shark', 'Table Boss'][i], 'Win ' + need + (need > 1 ? ' games' : ' game') + ' of pool', need, h => +h.act.pool || 0, { gems }));
  [[1, 15], [5, 40, null, 'bonsai'], [25, 80, null, null, 'gardener'], [60, 150]].forEach(([need, gems, cos, item, title], i) =>
    hqM('harvest_' + need, 'achievement', ['First Harvest', 'Green Fingers', 'Market Garden', 'Breadbasket'][i], 'Harvest ' + need + (need > 1 ? ' plants' : ' plant') + ' in a greenhouse', need, 'harvest', { gems, item, title }));
  // the old headquarters' special pieces
  hqM('neon_all', 'achievement', 'Neon Dreams', 'Own the Neon Skull, Heart, OPEN sign and Arrow', 4, h => ['neon_skull', 'neon_heart', 'neon_open', 'neon_arrow'].filter(i => h.own[i] > 0).length, { gems: 60, item: 'neon_deb' });
  hqM('cars_20', 'achievement', 'Car Museum', 'Own 20 vehicles (they park in your garages)', 20, (h, s) => (s.cars || []).length, { gems: 150, item: 'car_statue' });
  hqM('waves_100', 'achievement', 'Hundred Waves', 'Clear 100 waves in Endless Waves', 100, 'wave', { gems: 150, item: 'eternal_flame' });
  hqM('col_25', 'achievement', 'Rare Finds', 'Find 25 hidden collectibles in the city', 25, (h, s) => Object.keys(s.col && s.col.items || {}).length, { gems: 100, item: 'meteor' });
  hqM('prot_10', 'achievement', 'Fortress', 'Place 10 pieces of protection', 10, 'place_protection', { gems: 80, cos: 'outfit:camo' });
  hqM('lux_10', 'achievement', 'Living Large', 'Place 10 luxury pieces', 10, 'place_luxury', { gems: 150 });
  hqM('veh_5', 'achievement', 'Motor Pool', 'Park 5 vehicle decorations', 5, 'place_vehicles', { gems: 60 });
  hqM('light_25', 'achievement', 'Bright Lights', 'Place 25 lights', 25, 'place_lighting', { gems: 60 });
  hqM('tree_25', 'achievement', 'Plant a Forest', 'Place 25 pieces of landscaping', 25, 'place_landscaping', { gems: 60 });
  hqM('road_25', 'achievement', 'Road Crew', 'Lay 25 roads, paths or driveways', 25, 'place_property', { gems: 60 });
  hqM('story_5', 'achievement', 'Second Floor', 'Place 5 upper floors', 5, 'place_slab', { gems: 60 });
  hqM('bp_5', 'achievement', 'Town Planner', 'Place 5 buildings from blueprints', 5, 'place_buildings', { gems: 120 });
  hqM('visit_10', 'achievement', 'Homebody', 'Visit your town 10 times', 10, 'visit', { gems: 30 });
  hqM('drive_10', 'achievement', 'Commuter', 'Drive out of your town 10 times', 10, 'driveout', { gems: 40 });
  for (const m of HQ_MIS) HQ_MSBY[m.id] = m;
  }

  /* ---------- trophies: every achievement (ACH in 12-meta-data.js) is a physical trophy (the museum shows them) ----------
     [kind, tierNum] for hqTrophyModel(kind, tierNum) (0 bronze .. 3 platinum). Others get one from their category (HQ_TKIND). */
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

  // the headquarters' achievements in the game's own list (they show in Achievements with the rest and pay the same way);
  // the old ids are kept so the ones already earned stay earned, with the sandbox's meaning
  const hqResOf = s => { let n = 0; const r = s.hq && s.hq.res || {}; for (const k in r) if (r[k] && r[k].home != null) n++; return n; };
  ACH.push(
    { id: 'garage_1', cat: 'cars', name: 'First Wheels', t: 'Own your first vehicle', v: s => s.cars.length, n: 1, cash: 500 },
    { id: 'waves_t50', cat: 'fight', name: 'Wave Rider', t: 'Clear 50 waves in Endless Waves in total', v: s => s.hq.prog.wave || 0, n: 50, cash: 8000 },
    { id: 'waves_t100', cat: 'fight', name: 'Centurion', t: 'Clear 100 waves in Endless Waves in total', v: s => s.hq.prog.wave || 0, n: 100, cash: 20000, title: 'Centurion' },
    { id: 'hq_tier2', cat: 'hq', name: 'Moving In', t: 'Expand your headquarters\' land once', v: s => s.hq.land || 1, n: 2, cash: 1000 },
    { id: 'hq_tier5', cat: 'hq', name: 'Estate Owner', t: 'Expand your land to a Private Estate', v: s => s.hq.land || 1, n: 5, cash: 5000 },
    { id: 'hq_tier10', cat: 'hq', name: 'Apocalypse City', t: 'Expand your land to the Apocalypse Metropolis', v: s => s.hq.land || 1, n: 10, cash: 50000, title: 'City Founder' },
    { id: 'hq_surv1', cat: 'hq', name: 'Rescuer', t: 'Have a resident living in your town', v: hqResOf, n: 1, cash: 1000 },
    { id: 'hq_surv10', cat: 'hq', name: 'Shepherd', t: 'Have 10 residents living in your town', v: hqResOf, n: 10, cash: 20000, title: 'Shepherd' },
    { id: 'hq_rooms', cat: 'hq', name: 'Every Corner', t: 'Place something from every category at your headquarters', v: s => HQ_ICATS.filter(c => (s.hq.prog['place_' + c.id] || 0) > 0).length, n: 10, cash: 20000 },   // n: the 10 categories of HQ_ICATS (91c loads after this file)
    { id: 'hq_items50', cat: 'hq', name: 'Furnished', t: 'Own 50 pieces at your headquarters', v: s => Object.values(s.hq.own).reduce((a, b) => a + b, 0), n: 50, cash: 8000 },
  );
  for (const a of ACH) ACBY[a.id] = a;
  ACH_CATS.push(['hq', 'Headquarters']);
