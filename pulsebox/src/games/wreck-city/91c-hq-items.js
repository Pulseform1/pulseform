  /* ================= SANDBOX HEADQUARTERS: the fortress catalog (data only) =================
     The headquarters is a post-apocalyptic survival FORTRESS: wall in a compound, buy fully assembled defences and
     helicopter patrols with Red Gems, grow through 5 stages (HQ_STAGES, 92-hq-core.js) and expand the land to a fortified town.
     Every piece is one line here (or one generator call); hqCatalog() (92-hq-core.js) builds HQ_IBY (every id, retired ones
     too) and HQ_ITEMS (only what the catalog lists: no retired, no upgrade-only levels).
     Fields of an entry:
       id, n name, txt a line of flavour, cat category id (HQ_ICATS), w/d footprint in cells (x and z), h height in cells,
       cls layer: 'ground' flat (floors: solids may stand on it), 'solid' (everything with volume),
       gem Red Gem price, rar rarity 0..5 (HQ_RAR), exp land level needed (default 1), cols colour variants (c indexes it),
       fort 'wall' | 'gate' | 'def' | 'heli' | 'struct' | 'barr' | 'light' | 'deco', tier 1..5 (walls, gates; a badge on defences),
       chain / lv / upTo / upGem / cum: an upgrade chain (every id in a chain has the same w/d; upGem = next.gem - gem;
       cum = gems to reach it from the root = gem), hide: 1 upgrade-only level (not listed), stage: 0..4 lowest fortress
       stage to buy or upgrade into, def { range (cells), dmg, rate (hits/s), kind, splash }, whp wall hit points in a
       defence event, heli { r, alt, spd }, anim what moves ('gate' | 'def' | 'heli' | 'flag' | 'search' | 'fire' | 'flicker'),
       cap residents it houses, fac what LIFE runs there, fn old furniture use (spots), slow speed factor for zombies walking
       through (barricades), chip damage per second to zombies touching it, glow lit at night, open: passable (gates),
       ret: 1 retired (kept only so the save migration can recognise and refund it; never listed or sold). */
  const HQ_STORY = 3;   // one story is 3 cells (60 units) tall (kept for the models and the world)
  const HQ_LAND = [     // the 10 expansion levels: s is the side of the square plot in cells, centred on 0,0; fp fortress points (HQ_STAGES)
    { l: 1, id: 'plot', n: 'Wasteland Lot', s: 12, gem: 0, fp: 0, txt: 'A cracked, weedy lot at the end of a dead street. Start with a fire and a fence.' },
    { l: 2, id: 'small', n: 'Scavenged Yard', s: 18, gem: 15, fp: 10, txt: 'Pull down the neighbours\' fences and claim the yard.' },
    { l: 3, id: 'hideout', n: 'Survival Camp Grounds', s: 24, gem: 35, fp: 25, txt: 'Room for tents, a garden and a proper watch.' },
    { l: 4, id: 'residence', n: 'Fenced Compound', s: 30, gem: 60, fp: 45, txt: 'Enough ground to wall in a real compound.' },
    { l: 5, id: 'estate', n: 'Frontier Outpost', s: 38, gem: 100, fp: 70, txt: 'An outpost the hordes will think twice about.' },
    { l: 6, id: 'compound', n: 'Settlement Grounds', s: 46, gem: 160, fp: 100, txt: 'Space for workshops, barracks and the people to fill them.' },
    { l: 7, id: 'luxury', n: 'Walled Settlement', s: 56, gem: 240, fp: 140, txt: 'A whole block behind your walls.' },
    { l: 8, id: 'district', n: 'Stronghold Grounds', s: 68, gem: 340, fp: 190, txt: 'Towers on every corner, and still room to grow.' },
    { l: 9, id: 'town', n: 'Fortress Grounds', s: 82, gem: 480, fp: 250, txt: 'Grounds for a fortress the whole dead city talks about.' },
    { l: 10, id: 'metro', n: 'Fortified Town', s: 100, gem: 650, fp: 320, txt: 'The biggest plot in the dead city. A town no horde can take.' },
  ];
  const HQ_ICATS = [   // tab: which HQ tab lists the category
    { id: 'walls', n: 'Walls', tab: 'build', ic: 'wall' }, { id: 'gates', n: 'Gates', tab: 'build', ic: 'door' },
    { id: 'defense', n: 'Defences', tab: 'build', ic: 'shield' }, { id: 'air', n: 'Air Patrol', tab: 'build', ic: 'heli' },
    { id: 'struct', n: 'Structures', tab: 'build', ic: 'house' }, { id: 'barr', n: 'Barricades', tab: 'decorate', ic: 'scrap' },
    { id: 'light', n: 'Lights', tab: 'decorate', ic: 'lamp' }, { id: 'deco', n: 'Salvage Decor', tab: 'decorate', ic: 'paint' },
    { id: 'land', n: 'Landscaping', tab: 'decorate', ic: 'tree' },
  ];
  const HQ_ISUBS = {};   // no subcategories in the fortress catalog
  // colour sets reused by pieces (the old ones are kept for the retired catalog and the models)
  const HQ_COL = {
    wood: ['#9a6a3f', '#6e4a2c', '#c49a6c', '#4f5d3a', '#7a2f28'], brick: ['#9a5a44', '#b5764f', '#6f3b31', '#c9b8a6'],
    concrete: ['#a7a39b', '#8a8c90', '#c9c2b4', '#6f7378'], metal: ['#8f98a6', '#5d6672', '#b54a3c', '#3f6e5a', '#d9a23c'],
    glass: ['#8fd8ff', '#9fe8d0', '#c9b6ff', '#ffd99a'], stone: ['#e8e2d6', '#d6c7a8', '#b9bec7', '#f1ece4'],
    paint: ['#e9e6df', '#d8c39a', '#8fae8b', '#2e3e63', '#8e2f2a', '#33363d', '#e0a0b0', '#7fb8d8'],
    light: ['#ffd27a', '#fff3d6', '#7ad8ff', '#ff7ad1', '#9bff7a', '#ff5a4a'], bright: ['#e84a3c', '#3c8de8', '#f2c230', '#46b86a', '#9b59d0', '#f08a2c'],
    neon: ['#ff3d8b', '#3dd9ff', '#b6ff3d', '#ffb23d', '#a65bff'], gold: ['#e8c25a', '#d9d9de', '#c98a5a', '#2b2b30'],
    faded: ['#8a3a2e', '#4f5d3a', '#3e4f63', '#9a7a3a', '#5a4a3e'], canvas: ['#7a6e52', '#4f5d3a', '#6b4a32', '#5d6470'],
  };
  const HQ_ITEMS_NEW = [];
  const hqI = (o) => (HQ_ITEMS_NEW.push(Object.assign({ cls: 'solid', rar: 0, exp: 1, h: 1 }, o)), o);
  // an upgrade chain: L is a list of entries (root first); links them (chain, lv, upTo, upGem, cum) and adds them
  const hqChain = (chain, L) => L.map((o, i) => hqI(Object.assign(o, { chain, lv: i + 1, upTo: L[i + 1] ? L[i + 1].id : undefined,
    upGem: L[i + 1] ? Math.max(1, L[i + 1].gem - o.gem) : undefined, cum: o.gem })));

  /* ================= THE FORTRESS ================= */
  /* walls fw1..fw5 and gates fg1..fg5 (2 cells long; both ends on grid nodes, posts drawn by the world at the ends) */
  const HQ_FWALL = [ // n, gem, h, whp, stage, gate name, gate gem, txt
    ['Broken Wood Barricade', 2, 1.3, 40, 0, 'Barricade Gate', 15, 'Doors, planks and a prayer. Better than nothing.'],
    ['Rusty Sheet Metal Wall', 5, 1.6, 90, 0, 'Sheet Metal Gate', 25, 'Corrugated sheets bolted to posts. Rattles, holds.'],
    ['Reinforced Scrap Wall', 10, 1.9, 160, 1, 'Scrap Gate', 40, 'Car doors, girders and welded plate, braced from behind.'],
    ['Heavy Industrial Wall', 18, 2.3, 260, 2, 'Industrial Gate', 60, 'Factory panels and concrete blocks. Bites back on impact.'],
    ['Fortress Wall', 25, 2.8, 400, 3, 'Fortress Gate', 90, 'Thick, spiked and walkable. The horde breaks here.'],
  ];
  hqChain('fw', HQ_FWALL.map(([n, gem, h, whp, stage, , , txt], i) => ({ id: 'fw' + (i + 1), n, txt, cat: 'walls', fort: 'wall', tier: i + 1, w: 2, d: 0.5, h, gem, whp, stage, rar: i })));
  hqChain('fg', HQ_FWALL.map(([, , h, whp, stage, n, gem], i) => ({ id: 'fg' + (i + 1), n, cat: 'gates', fort: 'gate', tier: i + 1, w: 2, d: 0.5, h, gem, whp: Math.round(whp * 1.2), stage,
    rar: Math.min(5, i + 1), open: 1, anim: 'gate', txt: ['A barricade on hinges. Drag it shut at night.', 'A sheet metal door on a squealing hinge.', 'A heavy scrap gate with a chain lock.',
      'Twin industrial doors on rollers.', 'A massive armoured gate. Nothing walks through uninvited.'][i] })));

  /* defences: 3 levels each (level 1 listed, 2 and 3 are upgrade-only); per level: what each level adds to def */
  [ // base, name, gems L1..L3, w, d, h, def L1, per level, stage, tier, txt
    ['dt_scrap', 'Scrap Watchtower', [40, 70, 120], 2, 2, 4, { range: 8, dmg: 1, rate: 1.2, kind: 'rifle' }, { range: 1, rate: 0.4 }, 0, 1, 'A lookout of scaffolding and scrap with a rifle on top.'],
    ['dt_turret', 'Auto Defence Turret', [75, 120, 180], 1, 1, 1.6, { range: 7, dmg: 1, rate: 3, kind: 'auto' }, { range: 1, rate: 1 }, 1, 2, 'A salvaged auto-gun on a pivot. Never blinks.'],
    ['dt_obs', 'Reinforced Observation Platform', [60, 100, 160], 3, 3, 4.5, { range: 11, dmg: 1, rate: 1, kind: 'rifle' }, { range: 1.5, rate: 0.5 }, 1, 2, 'A high deck with a long view and a steady marksman.'],
    ['dt_ind', 'Industrial Defence Tower', [120, 190, 280], 2, 2, 5, { range: 9, dmg: 4, rate: 0.5, kind: 'cannon', splash: 1.5 }, { range: 1, dmg: 2 }, 2, 3, 'A steel tower with a scrap cannon that scatters crowds.'],
    ['dt_mg', 'Heavy Minigun Tower', [200, 300, 450], 2, 2, 4.5, { range: 9, dmg: 1, rate: 8, kind: 'mg' }, { range: 1, rate: 3 }, 3, 4, 'Spinning barrels behind a wall of plate. Loud. Very loud.'],
    ['dt_bast', 'Scrapyard Bastion', [400, 600, 900], 3, 3, 6, { range: 12, dmg: 3, rate: 3, kind: 'cannon', splash: 1.2 }, { range: 1, dmg: 1, rate: 1 }, 4, 5, 'A rare fortress-in-a-fortress of armour, cannons and banners.'],
  ].forEach(([b, n, G, w, d, h, D, per, stage, tier, txt]) => hqChain(b, G.map((gem, i) => ({ id: b + (i + 1), n: n + (i ? ' L' + (i + 1) : ''), txt, cat: 'defense', fort: 'def', anim: 'def',
    tier, rar: tier - 1, w, d, h: h + 0.3 * i, gem, stage, hide: i ? 1 : undefined,
    def: Object.assign({}, D, { range: D.range + (per.range || 0) * i, dmg: D.dmg + (per.dmg || 0) * i, rate: Math.round((D.rate + (per.rate || 0) * i) * 100) / 100 }) }))));

  /* helicopters: a helipad with the helicopter parked on it (it lifts off to patrol); max 4 placed in all (HQ_HELIMAX) */
  const HQ_HELIMAX = 4;
  [ // base, name, gems, w, def L1, heli, stage, tier, gunship (+1 dmg at L3), txt
    ['hl_scout', 'Salvaged Patrol Helicopter', [500, 700, 950], 3, { range: 10, dmg: 1, rate: 4, kind: 'heli' }, { r: 0.75, alt: 7, spd: 0.35 }, 3, 4, 0, 'A patched-up scout chopper with a door gunner. Circles the walls.'],
    ['hl_gun', 'Elite Scrap Gunship', [1000, 1400, 1900], 4, { range: 12, dmg: 2, rate: 6, kind: 'heli' }, { r: 0.9, alt: 9, spd: 0.28 }, 4, 5, 1, 'A heavy gunship of welded armour. The sky is yours.'],
  ].forEach(([b, n, G, w, D, H, stage, tier, gun, txt]) => hqChain(b, G.map((gem, i) => ({ id: b + (i + 1), n: n + (i ? ' L' + (i + 1) : ''), txt, cat: 'air', fort: 'heli', anim: 'heli',
    tier, rar: tier - 1, w, d: w, h: 2.5, gem, stage, hide: i ? 1 : undefined, heli: Object.assign({}, H),
    def: Object.assign({}, D, { range: D.range + i, rate: D.rate + i, dmg: D.dmg + (gun && i === 2 ? 1 : 0) }) }))));

  /* structures: open-sided so you can see in; cap houses residents, fac is what LIFE runs there */
  [ // id, name, gem, w, d, h, stage, extra, txt
    ['st_fire', 'Campfire', 1, 1, 1, 0.6, 0, { anim: 'fire', fn: 'seat', glow: 1 }, 'Logs, stones and a few crates to sit on. Where stories get told.'],
    ['st_tent', 'Survivor Tent', 5, 2, 2, 1.6, 0, { cap: 2, fac: 'home', cols: HQ_COL.canvas }, 'Patched canvas and two bedrolls. Houses 2 residents.'],
    ['st_shack', 'Scrap Shack', 15, 3, 3, 2.4, 0, { cap: 3, fac: 'home' }, 'Tin, pallets and a door that almost shuts. Houses 3 residents.'],
    ['st_storage', 'Supply Depot', 10, 2, 2, 1.8, 0, {}, 'Crates, drums and tarps under a lean-to.'],
    ['st_garden', 'Rooftop-style Garden Plot', 8, 2, 2, 0.8, 0, { fac: 'greenhouse' }, 'Raised beds in old tyres and crates. Grow food, harvest gems.'],
    ['st_gen', 'Diesel Generator', 12, 1, 1, 1.2, 1, { anim: 'fire' }, 'Coughs smoke, keeps the lights on. Mostly.'],
    ['st_workshop', 'Salvage Workshop', 20, 3, 2, 2.2, 1, { fac: 'workshop' }, 'Benches, vices and a welder under a tin roof.'],
    ['st_med', 'Med Tent', 18, 2, 2, 1.8, 1, { fac: 'hospital' }, 'Cots, bandages and a red cross painted on canvas.'],
    ['st_water', 'Water Tower', 25, 2, 2, 4, 1, {}, 'A rusty tank on stilts. Clean(ish) water for everyone.'],
    ['st_radio', 'Radio Mast', 30, 1, 1, 5, 2, { glow: 1 }, 'Calls in scavengers: +1 Red Gem on rewarded defence wins.'],
    ['st_barracks', 'Barracks', 45, 4, 3, 2.6, 2, { cap: 6, fac: 'home' }, 'Bunks for a whole squad. Houses 6 residents.'],
    ['st_garage', 'Scrap Garage', 35, 4, 3, 2.6, 2, { fac: 'garage' }, 'A roll-up door, a ramp and a lot of spare parts.'],
  ].forEach(([id, n, gem, w, d, h, stage, x, txt]) => hqI(Object.assign({ id, n, txt, cat: 'struct', fort: 'struct', w, d, h, gem, stage, cum: gem, rar: gem >= 30 ? 2 : gem >= 15 ? 1 : 0 }, x)));

  /* barricades and yard floors */
  [ // id, name, gem, w, d, h, extra, txt
    ['gb_sand', 'Sandbag Wall', 1, 2, 0.6, 0.8, {}, 'Stacked sandbags. Cheap cover.'],
    ['gb_wire', 'Barbed Wire', 2, 2, 0.5, 0.8, { slow: 0.5 }, 'Coils of wire on stakes. Slows zombies down.'],
    ['gb_spike', 'Spike Barricade', 3, 2, 0.8, 1, { slow: 0.6, chip: 2 }, 'Sharpened stakes. Slows and chips the dead.'],
    ['gb_trap', 'Tank Traps', 3, 1, 1, 1, { slow: 0.7 }, 'Welded steel hedgehogs. Nothing drives through.'],
    ['gb_path', 'Gravel Path', 1, 2, 2, 0.05, { cls: 'ground' }, 'Crunchy gravel. Keeps the mud down.'],
    ['gb_slab', 'Cracked Concrete Slab', 2, 2, 2, 0.05, { cls: 'ground' }, 'Old pavement, weeds in the cracks.'],
    ['gb_plate', 'Steel Plate Floor', 3, 2, 2, 0.05, { cls: 'ground' }, 'Rusty deck plates laid flat.'],
  ].forEach(([id, n, gem, w, d, h, x, txt]) => hqI(Object.assign({ id, n, txt, cat: 'barr', fort: 'barr', w, d, h, gem, cum: gem }, x)));

  /* lights */
  [ // id, name, gem, w, d, h, stage, extra, txt
    ['lt_barrel', 'Barrel Fire', 1, 1, 1, 1, 0, { anim: 'fire' }, 'An oil drum full of flames. Warm hands, long shadows.'],
    ['lt_string', 'Salvaged String Bulbs', 2, 2, 0.3, 2.2, 0, { anim: 'flicker', cols: HQ_COL.light }, 'Mismatched bulbs on a wire. Most of them work.'],
    ['lt_flood', 'Floodlight Mast', 6, 1, 1, 4, 0, { anim: 'flicker' }, 'A buzzing floodlight on a scaffold pole.'],
    ['lt_search', 'Searchlight', 10, 1, 1, 1.6, 1, { anim: 'search' }, 'Sweeps the dark for anything that moves.'],
  ].forEach(([id, n, gem, w, d, h, stage, x, txt]) => hqI(Object.assign({ id, n, txt, cat: 'light', fort: 'light', w, d, h, gem, stage, cum: gem, glow: 1 }, x)));

  /* salvage decor */
  [ // id, name, gem, w, d, h, extra, txt
    ['dc_flag', 'Faded Flag', 2, 1, 1, 3, { anim: 'flag', cols: HQ_COL.faded }, 'A sun-bleached flag on a pipe. Still flying.'],
    ['dc_banner', 'Torn Banner', 3, 1, 0.5, 2.6, { anim: 'flag', cols: HQ_COL.faded }, 'A ragged banner on a crossbar.'],
    ['dc_windsock', 'Windsock', 2, 1, 1, 3, { anim: 'flag' }, 'Tells the pilots where the wind blows.'],
    ['dc_scrap', 'Scrap Pile', 1, 1, 1, 0.8, {}, 'Bent metal, wheels and wire. Might be useful.'],
    ['dc_tires', 'Tire Stack', 1, 1, 1, 1, {}, 'Bald tyres, stacked high.'],
    ['dc_barrels', 'Rusty Barrels', 1, 1, 1, 1, {}, 'Dented drums. Do not ask what is inside.'],
    ['dc_crates', 'Supply Crates', 1, 1, 1, 1, {}, 'Stencilled crates from a long-gone convoy.'],
    ['dc_sign', 'Hand-painted Sign', 2, 1, 0.4, 1.6, {}, '"KEEP OUT. WE MEAN IT."'],
    ['dc_car', 'Burnt-out Car', 4, 2, 3, 1.2, {}, 'A charred wreck. Makes decent cover.'],
    ['dc_container', 'Shipping Container', 8, 2, 4, 2.4, { cols: HQ_COL.faded }, 'A rusty steel box. Storage, shelter, wall.'],
    ['dc_bus', 'Wrecked Bus', 10, 2, 5, 2.6, {}, 'A dead school bus on flat tyres.'],
  ].forEach(([id, n, gem, w, d, h, x, txt]) => hqI(Object.assign({ id, n, txt, cat: 'deco', fort: 'deco', w, d, h, gem, cum: gem }, x)));

  /* ================= RETIRED: the old sandbox catalog =================
     Kept only so the save migration (hqFix, 92-hq-core.js) can recognise and refund old pieces, and so the old models still
     build. Everything below gets ret: 1 except a few apocalyptic landscaping pieces (HQ_LANDKEEP) that move to 'land'. */
  const HQ_RET0 = HQ_ITEMS_NEW.length;
  const HQ_LANDKEEP = { tree_dead: 'Dead Tree', tree_pine: 'Scraggly Pine', bush: 'Dry Bush', rock: 'Rock', boulder: 'Boulder', lawn_tufts: 'Weeds' };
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

  for (let i = HQ_RET0; i < HQ_ITEMS_NEW.length; i++) {
    const it = HQ_ITEMS_NEW[i];
    if (HQ_LANDKEEP[it.id]) { it.n = HQ_LANDKEEP[it.id]; it.cat = 'land'; it.exp = 1; it.rar = 0; it.cum = it.gem; delete it.cols; }
    else it.ret = 1;
  }

  /* ---------- prestige ranks (Base Prestige) ---------- */
  // hqPrestige (92-hq-core.js) scores a base; ranks are kept once reached (the ledger)
  const HQ_RANKS = [
    { i: 0, n: 'Wasteland Squatter', at: 0 }, { i: 1, n: 'Scavenger', at: 50 }, { i: 2, n: 'Survivor', at: 400 }, { i: 3, n: 'Wall Builder', at: 1500 },
    { i: 4, n: 'Camp Leader', at: 3500 }, { i: 5, n: 'Compound Founder', at: 7000 }, { i: 6, n: 'Settlement Boss', at: 12000 },
    { i: 7, n: 'Warlord of the Block', at: 18000 }, { i: 8, n: 'Wasteland Tycoon', at: 25000 }, { i: 9, n: 'Apocalypse Legend', at: 34000 },
  ];
