  /* ================= SURVIVOR HEADQUARTERS: the floor plans (data) =================
     One master plan for all ten tiers. Every line says from which tier (and until which tier) it applies, so a tier is
     the plan "as of" that tier and a new tier or room is one more line. HQ_LAYOUT[t] (t = 1..10) is built from it below.
     Grid: x runs east, z runs south (the street and the camera are to the south), one cell = HQ_CELL units. A rectangle
     is [x, z, w, d] in cells. Floors: -1 basement, 0 ground, 1 first floor, 2 roof. A room keeps (or grows) its cells
     from tier to tier, so furniture placed in it stays valid; the tier-1 garage sits at cells 0..14 x 0..10 for ever.
       rooms  [roomId, floor, fromTier, ...rects]        the room's area from that tier on (a later line for the same room
                                                          and floor replaces the earlier one)
       doors  [floor, 'h'|'v', x, z, w, from, to, kind]  a gap in the wall line: 'h' the line z = const from x to x + w,
                                                          'v' the line x = const from z to z + w. kind: 'roll' garage door,
                                                          'glass', 'gate' (outdoor), '' a plain door
       links  stairs and elevators: zone rect, the floors served, and the cell you step out on at each floor
       slots  [floor, x, z, w, d, a, from, to, kind]     car slots; a = the way the car's nose points (quarter turns, 0 = +z
                                                          south); kind 'turn' = a rotating showroom platform
       fx     [kind, floor, x, z, w, d, r, from, to, opt] fixed pieces (hqFixture kinds plus a few of WORLD's own)
       gates, paths, plot, towers: the outside */
  const HQ_FH = 80, HQ_WH = 64;   // floor-to-floor height and wall height in units
  const HQ_PLAN = {
    plot: [[1, -6, -6, 28, 24], [2, -6, -6, 32, 24], [3, -14, -10, 40, 28], [4, -22, -16, 52, 34], [5, -30, -18, 66, 36],
      [6, -42, -22, 82, 42], [7, -44, -26, 88, 54], [8, -48, -30, 96, 60], [9, -52, -32, 104, 64], [10, -60, -36, 120, 72]],
    rooms: [
      ['garage', 0, 1, [0, 0, 8, 10]], ['garage', 0, 3, [-8, 0, 16, 10]], ['garage', 0, 4, [-16, 0, 24, 10]], ['garage', 0, 5, [-24, 0, 32, 10]], ['garage', 0, 8, [-40, 0, 48, 10]],
      ['living', 0, 1, [8, 0, 6, 5]],
      ['workshop', 0, 1, [8, 5, 3, 5], [11, 5, 3, 2]], ['workshop', 0, 2, [8, 5, 3, 5], [11, 5, 3, 2], [14, 6, 6, 4]],
      ['storage', 0, 1, [11, 7, 3, 3]],
      ['trophy', 0, 2, [14, 0, 6, 6]],
      ['generator', 0, 3, [14, -5, 6, 5]],
      ['warehouse', 0, 4, [-16, -12, 16, 12]], ['warehouse', 0, 5, [-24, -12, 24, 12]],
      ['ent', 0, 4, [0, -8, 14, 8]],
      ['greenhouse', 1, 5, [0, -8, 12, 8]],
      ['comms', 1, 5, [12, -5, 8, 5], [12, -8, 2, 3]],
      ['court', 0, 6, [20, -12, 14, 12]],
      ['courtyard', 0, 6, [20, 0, 14, 10]],
      ['rooftop', 2, 6, [0, -8, 12, 8], [12, -5, 8, 5]],
      ['pool', 0, 7, [0, -20, 20, 12]],
      ['showroom', 0, 7, [14, 10, 20, 16]], ['showroom', 0, 10, [14, 10, 26, 16]],
      ['bedroom', 1, 7, [-12, -12, 12, 12]],
      ['helipad', 1, 8, [20, -12, 14, 12]],
      ['observatory', 2, 8, [-8, -8, 8, 8]],
      ['garage', -1, 9, [-32, -12, 40, 12]], ['garage', -1, 10, [-56, -24, 64, 24]],
      ['bunker', -1, 9, [8, -12, 12, 12]], ['bunker', -1, 10, [8, -24, 16, 24]],
      ['museum', -1, 9, [-24, 0, 32, 12]], ['museum', -1, 10, [-32, 0, 40, 14]],
      ['living', 1, 10, [-24, 0, 32, 10]],
    ],
    // rooms without full walls: a railing (roof decks) or a hedge (the courtyard)
    open: { rooftop: 'rail', helipad: 'rail', courtyard: 'hedge' },
    // rooms with glass outer walls (and from which tier)
    glass: { greenhouse: 5, showroom: 7, observatory: 8 },
    doors: [
      [0, 'h', 2, 10, 4, 1, 1, 'roll'], [0, 'h', 1, 10, 6, 2, 0, 'roll'], [0, 'h', -7, 10, 6, 3, 0, 'roll'], [0, 'h', -15, 10, 6, 4, 0, 'roll'],
      [0, 'h', -23, 10, 6, 5, 0, 'roll'], [0, 'h', -31, 10, 6, 8, 0, 'roll'], [0, 'h', -39, 10, 6, 8, 0, 'roll'],
      [0, 'v', 8, 2, 1, 1], [0, 'v', 8, 7, 1, 1], [0, 'h', 9, 5, 1, 1], [0, 'h', 12, 7, 1, 1], [0, 'h', 9, 10, 1, 1], [0, 'h', 11, 0, 1, 1],
      [0, 'v', 14, 2, 1, 2], [0, 'h', 16, 6, 1, 2], [0, 'h', 17, 10, 1, 2, 0], [0, 'h', 16, 0, 1, 3], [0, 'v', 20, -3, 1, 3],
      [0, 'h', -6, 0, 2, 4], [0, 'v', 0, -4, 1, 4], [0, 'h', 4, 0, 1, 4], [0, 'v', 14, -3, 1, 4], [0, 'h', -20, 0, 2, 5],
      [1, 'v', 12, -4, 1, 5],
      [0, 'h', 26, 0, 2, 6], [0, 'v', 20, 2, 1, 6], [0, 'v', 20, 8, 1, 6], [0, 'h', 30, 10, 2, 6, 0, 'glass'], [0, 'v', 34, 4, 2, 6, 9, 'gate'], [0, 'v', 34, 4, 2, 10, 0, 'glass'],
      [0, 'h', 6, -8, 2, 7], [0, 'v', 20, -10, 1, 7], [0, 'h', 22, 26, 4, 7, 0, 'glass'], [1, 'v', 0, -4, 1, 7],
      [1, 'v', 20, -3, 1, 8], [2, 'v', 0, -4, 1, 8],
      [-1, 'v', 8, -2, 1, 9], [-1, 'h', 4, 0, 2, 9], [-1, 'h', -10, 0, 2, 10], [-1, 'v', 8, -14, 1, 10],
      [1, 'h', -6, 0, 2, 10],
    ],
    links: [
      { k: 'stairs', from: 5, r: [12, -8, 2, 3], fl: [0, 1], ex: { 0: [12, -5], 1: [12, -5] } },
      { k: 'stairs', from: 6, r: [18, -5, 2, 3], fl: [1, 2], ex: { 1: [18, -2], 2: [18, -2] } },
      { k: 'stairs', from: 9, r: [17, -4, 2, 3], fl: [0, -1], ex: { 0: [16, -3], '-1': [16, -3] } },
      { k: 'elevator', from: 8, r: [10, -8, 2, 2], fl: [0, 1, 2], ex: { 0: [10, -6], 1: [10, -6], 2: [10, -6] } },
      { k: 'elevator', from: 9, r: [10, -8, 2, 2], fl: [-1, 0, 1, 2], ex: { '-1': [10, -6], 0: [10, -6], 1: [10, -6], 2: [10, -6] } },
    ],
    slots: [
      [0, 2, 2, 4, 7, 0, 1, 1], [0, 0, 2, 4, 7, 0, 2], [0, 4, 2, 4, 7, 0, 2],
      [0, -8, 2, 4, 7, 0, 3], [0, -4, 2, 4, 7, 0, 3], [0, -16, 2, 4, 7, 0, 4], [0, -12, 2, 4, 7, 0, 4], [0, -24, 2, 4, 7, 0, 5], [0, -20, 2, 4, 7, 0, 5],
      [0, -38, 12, 4, 7, 2, 6], [0, -34, 12, 4, 7, 2, 6], [0, -30, 12, 4, 7, 2, 6], [0, -26, 12, 4, 7, 2, 6],
      [0, 15, 11, 6, 6, 1, 7, 0, 'turn'], [0, 22, 11, 6, 6, 1, 7, 0, 'turn'], [0, 15, 18, 6, 6, 1, 7, 0, 'turn'], [0, 22, 18, 6, 6, 1, 7, 0, 'turn'],
      [0, -40, 2, 4, 7, 0, 8], [0, -36, 2, 4, 7, 0, 8], [0, -32, 2, 4, 7, 0, 8], [0, -28, 2, 4, 7, 0, 8],
      // the underground car park (tier 9: one row; tier 10: two long rows)
      ...[-32, -28, -24, -20, -16, -12, -8, -4, 0, 4].map(x => [-1, x, -11, 4, 7, 0, 9]),
      ...[-56, -52, -48, -44, -40, -36].map(x => [-1, x, -11, 4, 7, 0, 10]),
      ...[-52, -48, -44, -40, -36, -32, -28, -24, -20, -16, -12, -8].map(x => [-1, x, -23, 4, 7, 0, 10]),
      [0, 29, 11, 6, 6, 1, 10, 0, 'turn'], [0, 29, 18, 6, 6, 1, 10, 0, 'turn'],
    ],
    fx: [
      // the garage: the roll-up doors, the paint and mods station, lifts
      ['paint_station', 0, 0, 0, 2, 1, 0, 1, 1], ['paint_station', 0, 6, 0, 2, 1, 0, 2],
      ['car_lift', 0, -8, 0, 0, 0, 0, 3, 0, { slot: 1 }],
      ['junk_pile', 0, 6, 1, 2, 1, 0, 1, 1, { broken: 1 }], ['rubble', 0, 0, 8, 2, 2, 0, 1, 1, { broken: 1 }],
      ['hbulb', 0, 3, 5, 1, 1, 0, 1, 1, { flick: 1 }],
      ['warmap', 0, 0, 0, 2, 1, 0, 1, 4], ['elight', 0, 1, 3, 1, 1, 0, 1, 4], ['elight', 0, 7, 6, 1, 1, 0, 1, 4],   // the quarantine look inside: a war map with a field radio, red emergency lamps
      ['tool_board', 0, 2, 0, 3, 1, 0, 2],
      ['storage_rack', 0, 11, 9, 3, 1, 2, 1, 3], ['storage_rack', 0, 13, 7, 1, 2, 3, 1],
      ['pipes', 0, 8, 9, 1, 1, 0, 1, 1, { broken: 1 }],
      // trophy room shelves (WORLD's own: 2 cells wide, 3 shelves of trophies) and plinths
      ['tshelf', 0, 14, 0, 2, 1, 0, 2], ['tshelf', 0, 18, 0, 2, 1, 0, 2], ['tshelf', 0, 14, 3, 1, 2, 1, 2], ['tshelf', 0, 19, 2, 1, 2, 3, 2],
      ['plinth', 0, 16, 3, 1, 1, 0, 4], ['plinth', 0, 18, 4, 1, 1, 0, 6],
      // generator room
      ['generator', 0, 14, -5, 3, 2, 0, 3], ['fuse_box', 0, 19, -5, 1, 1, 0, 3], ['pipes', 0, 17, -5, 2, 1, 0, 3],
      // warehouse racks
      ['storage_rack', 0, -16, -12, 4, 1, 0, 4], ['storage_rack', 0, -11, -12, 4, 1, 0, 4], ['storage_rack', 0, -6, -12, 4, 1, 0, 4],
      ['storage_rack', 0, -24, -12, 4, 1, 0, 5], ['storage_rack', 0, -16, -7, 4, 1, 0, 5], ['storage_rack', 0, -24, -7, 4, 1, 0, 5],
      // greenhouse planters (the garden beds) and the radio room
      ['planter', 0, 10, 12, 3, 1, 0, 1, 5], ['planter', 0, 10, 14, 3, 1, 0, 1, 5],   // the two yard beds until the greenhouse and the roof take over
      ['planter', 1, 1, -8, 4, 1, 0, 5], ['planter', 1, 6, -8, 4, 1, 0, 5], ['planter', 1, 1, -4, 4, 1, 0, 5], ['planter', 1, 6, -4, 4, 1, 0, 5],
      ['server_rack', 1, 19, -5, 1, 2, 3, 5], ['radio_desk', 1, 14, -5, 3, 1, 0, 5], ['radio_mast', 2, 16, -5, 2, 2, 0, 6],
      // the court, the pool, the rooftop, the showroom, the helipad, the observatory
      ['court', 0, 20, -12, 14, 12, 0, 6],
      ['pool_water', 0, 3, -18, 14, 7, 0, 7],
      ['planter', 2, 0, -8, 3, 1, 0, 6], ['planter', 2, 9, -8, 3, 1, 0, 6], ['string_lights', 2, 0, -8, 12, 1, 0, 6],
      ['helicopter', 1, 23, -9, 8, 6, 1, 8], ['hpad', 1, 21, -11, 12, 10, 0, 8],
      ['telescope', 2, -6, -6, 4, 4, 0, 8], ['dome', 2, -8, -8, 8, 8, 0, 8],
      ['skylight', 0, 4, -16, 4, 4, 0, 7],
      // underground: the vault, server racks, supplies; museum plinths
      ['vault_door', -1, 8, -6, 1, 3, 1, 9], ['server_rack', -1, 19, -12, 1, 2, 3, 9], ['storage_rack', -1, 12, -12, 4, 1, 0, 9],
      ['plinth', -1, -20, 3, 1, 1, 0, 9], ['plinth', -1, -16, 3, 1, 1, 0, 9], ['plinth', -1, -12, 3, 1, 1, 0, 9], ['plinth', -1, -8, 3, 1, 1, 0, 9], ['plinth', -1, -4, 3, 1, 1, 0, 9], ['plinth', -1, 0, 3, 1, 1, 0, 9],
      ['plinth', -1, -20, 8, 1, 1, 0, 9], ['plinth', -1, -16, 8, 1, 1, 0, 9], ['plinth', -1, -12, 8, 1, 1, 0, 9], ['plinth', -1, -8, 8, 1, 1, 0, 9], ['plinth', -1, -4, 8, 1, 1, 0, 9], ['plinth', -1, 0, 8, 1, 1, 0, 9],
      // the bunker dressed: racks of supplies, crates, the armory wall, caged lamps (WORLD's 'crates', 'armory', 'clamp')
      ['storage_rack', -1, 9, -12, 3, 1, 0, 9], ['crates', -1, 16, -12, 2, 2, 0, 9], ['crates', -1, 13, -1, 2, 1, 0, 9], ['armory', -1, 19, -9, 1, 3, 3, 9, 9],
      ['clamp', -1, 11, -10, 1, 1, 0, 9], ['clamp', -1, 15, -6, 1, 1, 0, 9], ['clamp', -1, 11, -3, 1, 1, 0, 9],
      ['storage_rack', -1, 12, -24, 4, 1, 0, 10], ['storage_rack', -1, 17, -24, 4, 1, 0, 10], ['crates', -1, 22, -24, 2, 2, 0, 10], ['armory', -1, 23, -18, 1, 3, 3, 10], ['crates', -1, 22, -10, 2, 2, 0, 10],
      ['clamp', -1, 15, -19, 1, 1, 0, 10], ['clamp', -1, 20, -14, 1, 1, 0, 10],
      // the museum: lamps over the plinth rows
      ['clamp', -1, -18, 5, 1, 1, 0, 9], ['clamp', -1, -10, 5, 1, 1, 0, 9], ['clamp', -1, -2, 5, 1, 1, 0, 9],
      ['tshelf', -1, -24, 0, 2, 1, 0, 9], ['tshelf', -1, -21, 0, 2, 1, 0, 9], ['tshelf', -1, -18, 0, 2, 1, 0, 9],
      ['plinth', -1, -28, 4, 1, 1, 0, 10], ['plinth', -1, -28, 9, 1, 1, 0, 10], ['tshelf', -1, -32, 5, 1, 2, 1, 10], ['tshelf', -1, -32, 9, 1, 2, 1, 10],
      // the yard: weeds and junk while abandoned, the fence and gate
      ['weeds', 0, -5, -5, 5, 4, 0, 1, 2], ['weeds', 0, 15, 13, 5, 4, 0, 1, 1], ['weeds', 0, -4, 12, 4, 4, 0, 1, 1], ['junk_pile', 0, 18, -4, 3, 2, 0, 1, 2, { broken: 1 }],
    ],
    // the gap in the perimeter (in the south fence) and the paved paths (rects)
    gates: [[2, 6, 1, 2], [-8, 16, 3, 5], [-26, 24, 6, 7], [-40, 30, 8, 0]],
    paths: [[1, [2, 10, 6, 8]], [2, [1, 10, 6, 8]], [3, [-8, 10, 16, 8]], [5, [-24, 10, 32, 8]], [6, [-38, 10, 46, 2], [-40, 19, 80, 1], [8, 10, 6, 10]], [7, [-38, 10, 46, 2], [-40, 26, 84, 2], [8, 10, 6, 16]]],
    // fortifications by tier: fence kind and towers at the plot corners
    wall: { 1: 'broken', 2: 'fence', 3: 'sandbag', 4: 'steel', 6: 'concrete', 9: 'fortress' },
    towers: { 4: 2, 6: 2, 8: 4, 10: 6 },
  };
  // what each room looks like before the player picks its surfaces: [wall, floor] from a tier on
  const HQ_RLOOK = {
    garage: { 1: ['w_bare', 'f_crack'], 2: ['w_brick', 'f_epoxy'], 5: ['w_metal', 'f_epoxy'], 8: ['w_white', 'f_epoxy'] },
    living: { 1: ['w_bare', 'f_crack'], 2: ['w_sand', 'f_wood'], 6: ['w_sage', 'f_wood'] }, storage: { 1: ['w_bare', 'f_crack'], 2: ['w_bare', 'f_concrete'] },
    workshop: { 1: ['w_bare', 'f_crack'], 2: ['w_brick', 'f_concrete'], 5: ['w_metal', 'f_epoxy'] }, trophy: { 2: ['w_navy', 'f_carpet'], 7: ['w_marble', 'f_marble'] },
    generator: { 3: ['w_yellow', 'f_concrete'] }, ent: { 4: ['w_char', 'f_check'] }, warehouse: { 4: ['w_metal', 'f_concrete'] },
    greenhouse: { 5: ['w_white', 'f_wood'] }, comms: { 5: ['w_char', 'f_blue'] }, court: { 6: ['w_white', 'f_court'] }, rooftop: { 6: ['w_bare', 'f_wood'] },
    bedroom: { 7: ['w_navy', 'f_carpet'] }, pool: { 7: ['w_tile', 'f_marble'] }, showroom: { 7: ['w_char', 'f_black'] }, observatory: { 8: ['w_navy', 'f_blue'] },
    helipad: { 8: ['w_bare', 'f_concrete'] }, bunker: { 9: ['w_metal', 'f_concrete'] }, museum: { 9: ['w_gold', 'f_marble'] },
    yard: { 1: ['w_bare', 'f_crack'] }, courtyard: { 6: ['w_bare', 'f_wood'] },
  };
  // the outside, the doors and the windows before the player picks them
  const HQ_TLOOK = { 1: ['x_rust', 'd_rust', 'win_board'], 2: ['x_brick', 'd_wood', 'win_plain'], 3: ['x_camo', 'd_steel', 'win_bars'], 4: ['x_grey', 'd_steel', 'win_bars'],
    5: ['x_white', 'd_steel', 'win_arch'], 6: ['x_stone', 'd_steel', 'win_arch'], 7: ['x_white', 'd_glass', 'win_wall'], 8: ['x_stone', 'd_glass', 'win_wall'], 9: ['x_black', 'd_vault', 'win_wall'], 10: ['x_glass', 'd_vault', 'win_wall'] };
  // the furniture a new headquarters starts with, where it stands (CORE may place these when S.hq is new)
  const HQ_START = [
    { id: 'couch_old', f: 0, x: 9, z: 0, r: 0, room: 'living' }, { id: 'mattress', f: 0, x: 12, z: 2, r: 0, room: 'living' }, { id: 'tv_crt', f: 0, x: 10, z: 3, r: 2, room: 'living' },
    { id: 'crate_table', f: 0, x: 11, z: 2, r: 0, room: 'living' }, { id: 'workbench_old', f: 0, x: 12, z: 5, r: 0, room: 'workshop' },
    { id: 'boxes', f: 0, x: 13, z: 9, r: 0, room: 'storage' }, { id: 'boxes', f: 0, x: 11, z: 8, r: 0, room: 'storage' }, { id: 'bulb', f: 0, x: 10, z: 7, r: 0, room: 'workshop' },
  ];

  /* ---------- the plan for one tier ---------- */
  const hqIn = (t, a, b) => t >= a && (!b || t <= b);
  function hqLayoutOf(t) {
    const P = HQ_PLAN, L = { t, rooms: {}, floors: [], doors: [], links: [], slots: [], fx: [], gates: [], paths: [], cell: {} };
    for (const p of P.plot) if (p[0] <= t) L.plot = { x: p[1], z: p[2], w: p[3], d: p[4] };
    const open = new Set(typeof hqRoomsAt === 'function' ? hqRoomsAt(t) : []);
    const def = {}; for (const [id, f, from, ...rs] of P.rooms) if (from <= t && (!open.size || open.has(id))) def[id + '|' + f] = { id, f, rs };
    for (const k in def) { const { id, f, rs } = def[k]; (L.rooms[id] || (L.rooms[id] = {}))[f] = rs; if (!L.floors.includes(f)) L.floors.push(f); }
    L.floors.sort((a, b) => a - b);
    // cell -> room on each floor (later rooms never overlap earlier ones in the plan)
    for (const f of L.floors) { const m = L.cell[f] = new Map(); for (const id in L.rooms) for (const r of L.rooms[id][f] || []) for (let z = r[1]; z < r[1] + r[3]; z++) for (let x = r[0]; x < r[0] + r[2]; x++) m.set(x + ',' + z, id); }
    for (const d of P.doors) if (hqIn(t, d[5], d[6])) L.doors.push({ f: d[0], o: d[1], x: d[2], z: d[3], w: d[4], k: d[7] || '' });
    let lk = {}; for (const l of P.links) if (l.from <= t) lk[l.k + l.r.join(',')] = l; L.links = Object.values(lk).map(l => ({ k: l.k, x: l.r[0], z: l.r[1], w: l.r[2], d: l.r[3], fl: l.fl.filter(f => L.floors.includes(f)), ex: l.ex })).filter(l => l.fl.length > 1);
    for (const s of P.slots) if (hqIn(t, s[6], s[7])) L.slots.push({ f: s[0], x: s[1], z: s[2], w: s[3], d: s[4], a: s[5], k: s[8] || '' });
    // display order: showroom platforms first (your best cars), then the garage, the carport and the car park
    L.slots.sort((a, b) => (b.k === 'turn') - (a.k === 'turn') || (b.f === 0) - (a.f === 0) || (a.z - b.z) || (b.x - a.x));
    const cap = (typeof HQ_TIERS !== 'undefined' && HQ_TIERS[t - 1]) ? HQ_TIERS[t - 1].cars : L.slots.length; L.slots.length = Math.min(L.slots.length, cap);
    for (const q of P.fx) if (hqIn(t, q[7], q[8])) L.fx.push({ k: q[0], f: q[1], x: q[2], z: q[3], w: q[4], d: q[5], r: q[6], o: q[9] || {} });
    for (const g of P.gates) if (hqIn(t, g[2], g[3])) L.gates.push({ x: g[0], w: g[1] });
    for (const p of P.paths) if (p[0] <= t) L.paths = p.slice(1);
    for (const k in P.wall) if (+k <= t) L.wall = P.wall[k];
    L.towers = 0; for (const k in P.towers) if (+k <= t) L.towers = P.towers[k];
    const g = L.gates[0] || { x: 2, w: 6 }; L.spawn = [g.x + g.w / 2, L.plot.z + L.plot.d - 3];
    L.look = HQ_TLOOK[t] || HQ_TLOOK[10];
    return L;
  }
  // the room's default look at a tier: [wall, floor]
  function hqRoomLook(id, t) { const m = HQ_RLOOK[id] || { 1: ['w_white', 'f_concrete'] }; let v = null; for (const k in m) if (+k <= t || !v) v = m[k]; return v; }
  const HQ_LAYOUT = []; for (let t = 1; t <= 10; t++) HQ_LAYOUT[t] = hqLayoutOf(t);
  function hqLay(t) { return HQ_LAYOUT[t] || (HQ_LAYOUT[t] = hqLayoutOf(t)); }
  // room at a cell (yard for open plot ground on floor 0, null outside the plot or in the air)
  function hqLayRoom(L, x, z, f) {
    const id = L.cell[f] && L.cell[f].get(Math.floor(x) + ',' + Math.floor(z)); if (id) return id;
    if (f === 0) { const p = L.plot; if (x >= p.x && z >= p.z && x < p.x + p.w && z < p.z + p.d) return 'yard'; }
    return null;
  }
