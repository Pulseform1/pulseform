  /* ================= DEAD HIGHWAY: PARTS, THE WORKSHOP AND THE INVENTORY (expansion phase 3) =================
     Twelve kinds of salvaged parts turn up on the road: at supply stations, in crates, as level and region rewards,
     from boss levels and achievements. Gears stay the money; parts are only ever found, never bought.
     The workshop turns parts (and some gears) into: modules (permanent upgrades in five marks, one per rarity),
     repair kits (used by themselves when the hull runs low), bonus canisters (loaded at the start of a level),
     exclusive fortress components (deck equipment found nowhere else) and crafted looks.
     Rare and better recipes need a blueprint first: boss levels, clearing a region, or four damaged blueprints restored.
     Crafting always works: the parts are checked, taken and the item given in one step, or nothing happens at all. */

  const DH_RO = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
  const dhRi = r => DH_RO.indexOf(r);
  // the parts. cat: mat (materials), comp (mechanical components), bp (blueprint scraps); sh: the picture's shape
  const DH_MAT = [
    { id: 'scrap', n: 'Scrap Metal', sn: 'Scrap', rar: 'common', cat: 'mat', c: '#a8b0ba', sh: 'plate', d: 'Twisted sheets of old car body. The backbone of every build.', src: 'Every supply station, supply crates, level rewards' },
    { id: 'bolts', n: 'Industrial Bolts', sn: 'Bolts', rar: 'common', cat: 'mat', c: '#d0b070', sh: 'bolt', d: 'Fat rusty bolts by the bucket.', src: 'Supply stations, crates, level rewards (plenty in Rust County)' },
    { id: 'panel', n: 'Reinforced Panels', sn: 'Panels', rar: 'uncommon', cat: 'mat', c: '#6a90b8', sh: 'panel', d: 'Riveted steel plate that is somehow still straight.', src: 'Supply stations and level rewards (plenty in Pinewood Ruins and Iron District)' },
    { id: 'elec', n: 'Salvaged Electronics', sn: 'Electronics', rar: 'uncommon', cat: 'comp', c: '#5ac84a', sh: 'chip', d: 'Chips and relays pulled from dead dashboards.', src: 'Supply stations and level rewards (plenty in Hollow City)' },
    { id: 'bear', n: 'Mechanical Bearings', sn: 'Bearings', rar: 'uncommon', cat: 'comp', c: '#d0d4da', sh: 'ring', d: 'Ball bearings that still spin true.', src: 'Supply stations and level rewards (plenty in Rust County and Frostline)' },
    { id: 'circ', n: 'Old Circuit Boards', sn: 'Circuits', rar: 'rare', cat: 'comp', c: '#3ab870', sh: 'board', d: 'Green boards from the old world, gold contacts and all.', src: 'Uncommon and better stations, level rewards (plenty in Hollow City and Lost Frontier)' },
    { id: 'batt', n: 'Industrial Batteries', sn: 'Batteries', rar: 'rare', cat: 'comp', c: '#f0c030', sh: 'batt', d: 'Forklift batteries with a little charge left.', src: 'Uncommon and better stations, level rewards (plenty in Frostline and Flooded Coast)' },
    { id: 'alloy', n: 'Rare Alloy Fragments', sn: 'Alloy', rar: 'rare', cat: 'mat', c: '#8ac0f0', sh: 'shard', d: 'Light, hard, shiny metal nobody makes any more.', src: 'Uncommon and better stations, level rewards (plenty in Dust Valley and Blackstone Pass)' },
    { id: 'bp', n: 'Damaged Equipment Blueprints', sn: 'Blueprint scraps', rar: 'rare', cat: 'bp', c: '#5a9af0', sh: 'scroll', d: 'Torn plans. Four of them restore a whole blueprint in the workshop.', src: 'Uncommon and better stations, level rewards (plenty in Silent Plains)' },
    { id: 'ancient', n: 'Ancient Machine Components', sn: 'Ancient parts', rar: 'epic', cat: 'comp', c: '#c8884a', sh: 'gearx', d: 'Brass machinery older than the highway itself.', src: 'Only in Hollow City, Blackstone Pass, Forgotten Tunnels and Final Horizon' },
    { id: 'core', n: 'Experimental Energy Cores', sn: 'Energy cores', rar: 'epic', cat: 'comp', c: '#5affd0', sh: 'core', d: 'Humming glass cells from a research lab. Handle with care.', src: 'Only in Iron District, Ashlands, Deadwater, Lost Frontier and Final Horizon' },
    { id: 'legend', n: 'Legendary Mechanical Fragments', sn: 'Legend fragments', rar: 'legendary', cat: 'mat', c: '#ffb020', sh: 'star', d: 'Pieces of something magnificent. Nobody knows what.', src: 'From Flooded Coast onward (rare and better stations, region rewards), and boss levels from level 50' },
  ];
  const DH_MBY = {}; for (const m of DH_MAT) DH_MBY[m.id] = m;
  // where the rarest parts can turn up at all, and what each region has plenty of
  const DH_MONLY = { ancient: ['hollow', 'black', 'tunnels', 'horizon'], core: ['iron', 'ash', 'deadwater', 'frontier', 'horizon'], legend: ['coast', 'ash', 'plains', 'deadwater', 'frontier', 'horizon'] };
  const DH_MFAV = { interstate: ['scrap'], rust: ['bolts', 'bear'], dust: ['alloy', 'scrap'], pine: ['panel', 'bear'], frost: ['bear', 'batt'], iron: ['panel', 'core'], hollow: ['elec', 'circ', 'ancient'],
    black: ['alloy', 'ancient'], tunnels: ['ancient', 'circ'], coast: ['batt', 'legend'], ash: ['core', 'alloy'], plains: ['bp', 'bolts'], deadwater: ['core', 'batt'], frontier: ['circ', 'legend'], horizon: ['legend', 'ancient', 'core'] };
  // a keepsake for every region: found the first time you reach it
  const DH_KEEP = { interstate: 'Bent Mile Marker', rust: 'Rusty License Plate', dust: 'Desert Snow Globe', pine: 'Carved Pinecone', frost: 'Frozen Compass', iron: 'Foundry Badge', hollow: 'Broken City Key',
    black: 'Basalt Arrowhead', tunnels: "Miner's Lamp", coast: 'Message in a Bottle', ash: 'Glass Ember', plains: 'Brass Windmill', deadwater: 'Glowing Fishing Lure', frontier: 'Old Sheriff Star', horizon: 'Last Sunset Photograph' };

  // the blueprints, in the order they are found (a boss level, a region cleared or a restore always gives the next one)
  const DH_BP = [
    { id: 'bp_mk3', n: 'Mark III Schematics', rar: 'rare', d: 'Rare (Mark III) workshop modules' },
    { id: 'bp_hkit', n: 'Heavy Repair Kit Plans', rar: 'rare', d: 'Heavy repair kits' },
    { id: 'bp_rivet', n: 'Rivet Storm Blueprint', rar: 'rare', d: 'The Rivet Storm turret' },
    { id: 'bp_mend', n: 'Mender Pad Blueprint', rar: 'rare', d: 'The Mender Drone Pad' },
    { id: 'bp_cos1', n: "Finisher's Pattern Book", rar: 'rare', d: 'Alloy Sheen paint and Circuit Smoke' },
    { id: 'bp_mk4', n: 'Mark IV Schematics', rar: 'epic', d: 'Epic (Mark IV) workshop modules' },
    { id: 'bp_coil', n: 'Core Coil Blueprint', rar: 'epic', d: 'The Core Coil' },
    { id: 'bp_cos2', n: 'Glow Works Pattern Book', rar: 'epic', d: 'Core Glow headlights and Energy Bulbs' },
    { id: 'bp_mk5', n: 'Mark V Schematics', rar: 'legendary', d: 'Legendary (Mark V) workshop modules' },
    { id: 'bp_lance', n: 'Horizon Lance Blueprint', rar: 'legendary', d: 'The Horizon Lance' },
    { id: 'bp_forge', n: 'Forgemaster Pattern Book', rar: 'legendary', d: 'Forgemaster Bronze paint' },
  ];
  const DH_BPBY = {}; for (const b of DH_BP) DH_BPBY[b.id] = b;
  const DH_BP_SRC = 'Boss levels (every tenth level, the first time), clearing a region, or four Damaged Equipment Blueprints restored in the workshop';

  // the modules: permanent, five marks each (Mark I common ... Mark V legendary); u, r, e: the parts each one is built from
  const DH_MOD = [
    { id: 'frame', n: 'Reinforced Frame', d: 'A stronger chassis: more hull.', fx: m => `+${m * 4}% hull`, u: 'panel', r: 'alloy', e: 'ancient' },
    { id: 'weld', n: 'Auto-Welder', d: 'A robot welder that patches the hull as you drive.', fx: m => `+${(m * .35).toFixed(2)} hull repaired a second`, u: 'bear', r: 'batt', e: 'core' },
    { id: 'press', n: 'Gear Press', d: 'Squeezes more usable gears out of every zombie.', fx: m => `+${m * 5}% gears from zombies`, u: 'bear', r: 'circ', e: 'ancient' },
    { id: 'radar', n: 'Scavenger Radar', d: 'Finds the good stuff at supply stations.', fx: m => `+${m * 8}% station gears, +${m * 10}% parts found`, u: 'elec', r: 'circ', e: 'core' },
    { id: 'fire', n: 'Fire Control', d: 'A targeting computer for every gun on the deck.', fx: m => `Equipment fires ${m * 3}% faster`, u: 'elec', r: 'batt', e: 'core' },
    { id: 'ram', n: 'Ram Plating', d: 'Heavier plating on the plow.', fx: m => `+${m * 10}% ram damage`, u: 'panel', r: 'alloy', e: 'ancient' },
    { id: 'locker', n: 'Supply Locker', d: 'More room for kits and canisters.', fx: m => `${1 + m} repair kits a level, ${1 + Math.ceil(m / 2)} canisters loaded at once`, u: 'panel', r: 'circ', e: 'ancient' },
  ];
  const DH_MODBY = {}; for (const m of DH_MOD) DH_MODBY[m.id] = m;
  const DH_MODICO = { frame: 'panel', weld: 'kit', press: 'ancient', radar: 'elec', fire: 'batt', ram: 'alloy', locker: 'can' };
  const dhModNeed = (M, mk) => mk === 1 ? { scrap: 8, bolts: 5 } : mk === 2 ? { scrap: 12, bolts: 8, [M.u]: 5 } : mk === 3 ? { scrap: 16, [M.u]: 8, [M.r]: 5 }
    : mk === 4 ? Object.assign({ scrap: 20, [M.u]: 10, [M.r]: 8 }, { [M.e]: 4 }) : Object.assign({ [M.r]: 10 }, { ancient: 4, core: 4, legend: 3 });
  const DH_MODG = [0, 200, 600, 1600, 4000, 10000];
  const DH_MODBP = [0, 0, 0, 'bp_mk3', 'bp_mk4', 'bp_mk5'];

  // the bonus canisters (the bonuses of the road, bottled): loaded at the start of a level
  const DH_CAN = { speed: { rar: 'common', need: { bolts: 4, scrap: 3 }, g: 90 }, gear: { rar: 'uncommon', need: { bolts: 4, elec: 2 }, g: 120 }, fix: { rar: 'uncommon', need: { scrap: 4, panel: 2 }, g: 120 },
    armor: { rar: 'uncommon', need: { panel: 3, bolts: 3 }, g: 140 }, supply: { rar: 'uncommon', need: { bear: 2, elec: 2 }, g: 140 }, fire: { rar: 'rare', need: { batt: 1, elec: 3 }, g: 260 } };
  const DH_KIT = { kit: { n: 'Repair Kit', rar: 'common', k: .35, need: { scrap: 5, bolts: 3 }, g: 80, d: 'Repairs 35% of the hull.' },
    hkit: { n: 'Heavy Repair Kit', rar: 'rare', k: .75, need: { scrap: 6, panel: 3, batt: 2 }, g: 350, bp: 'bp_hkit', d: 'Repairs 75% of the hull.' } };

  // crafted looks (they join the paint shop; this is the only way to get them)
  const DH_CCOS = [
    { id: 'flag_forge', cat: 'flag', n: 'Forge Banner', v: '#ff7a2a', rar: 'uncommon', need: { scrap: 10, panel: 4 }, g: 300 },
    { id: 'wheel_bear', cat: 'wheel', n: 'Bearing Rims', v: '#c8b880', rar: 'uncommon', need: { bear: 8, bolts: 10 }, g: 400 },
    { id: 'paint_alloy', cat: 'paint', n: 'Alloy Sheen', v: '#9ab0c8', rar: 'rare', need: { alloy: 8, scrap: 20 }, g: 1200, bp: 'bp_cos1' },
    { id: 'ex_circ', cat: 'ex', n: 'Circuit Smoke', v: '#5ad0ff', rar: 'rare', need: { circ: 6, elec: 8 }, g: 1000, bp: 'bp_cos1' },
    { id: 'head_core', cat: 'head', n: 'Core Glow', v: '#7affe0', rar: 'epic', need: { core: 3, batt: 4 }, g: 2500, bp: 'bp_cos2' },
    { id: 'lt_core', cat: 'lt', n: 'Energy Bulbs', v: '#5affd0', rar: 'epic', need: { core: 3, elec: 10 }, g: 2500, bp: 'bp_cos2' },
    { id: 'paint_forge', cat: 'paint', n: 'Forgemaster Bronze', v: '#a8703a', rar: 'legendary', need: { legend: 4, ancient: 4, alloy: 10 }, g: 8000, bp: 'bp_forge' },
  ];
  for (const c of DH_CCOS) { const o = { cat: c.cat, id: c.id, n: c.n, v: c.v, how: { craft: c.id } }; DH_COS.push(o); DH_CBY[c.id] = o; }

  // the exclusive fortress components: deck equipment you can only craft (and upgrade with gears like any other piece)
  const DH_CEQ = [
    { q: { id: 'cx_plate', n: 'Bastion Panel', cat: 'craft', w: 1, l: 1, c: 500, lv: 0, tier: 0, k: 'armor', hp: 55, red: .03, g: .3, d: 'CRAFTED. A layered alloy panel: lots of hull for one cell.' }, rar: 'uncommon', need: { panel: 6, bolts: 8 }, g: 400 },
    { q: { id: 'cx_rivet', n: 'Rivet Storm', cat: 'craft', w: 1, l: 1, c: 1200, lv: 0, tier: 0, k: 'bolt', rng: 30, dmg: 6, rate: 7, g: .28, d: 'CRAFTED. Four spinning rivet guns in one small turret.' }, rar: 'rare', need: { circ: 4, bear: 6, scrap: 12 }, g: 1200, bp: 'bp_rivet' },
    { q: { id: 'cx_mend', n: 'Mender Drone Pad', cat: 'craft', w: 1, l: 1, c: 1600, lv: 0, tier: 0, k: 'repair', hps: 2.6, g: .35, d: 'CRAFTED. A little repair drone that never stops welding.' }, rar: 'rare', need: { batt: 4, elec: 6, panel: 6 }, g: 1500, bp: 'bp_mend' },
    { q: { id: 'cx_coil', n: 'Core Coil', cat: 'craft', w: 2, l: 2, c: 4000, lv: 0, tier: 0, k: 'arc', rng: 30, dmg: 40, rate: 1.2, chain: 6, g: .3, d: 'CRAFTED. An energy core in a cage of copper: lightning that jumps six zombies.' }, rar: 'epic', need: { core: 3, circ: 6, alloy: 6 }, g: 4500, bp: 'bp_coil' },
    { q: { id: 'cx_lance', n: 'Horizon Lance', cat: 'craft', w: 2, l: 3, c: 14000, lv: 0, tier: 0, k: 'beam', rng: 64, dps: 190, g: .3, d: 'CRAFTED LEGENDARY. A golden beam that reaches the horizon.' }, rar: 'legendary', need: { legend: 5, core: 4, ancient: 4, alloy: 10 }, g: 12000, bp: 'bp_lance' },
  ];
  for (const c of DH_CEQ) { DH_EQ.push(c.q); DH_QBY[c.q.id] = c.q; }

  // every recipe, by tab. kind: mod (one mark of a module), kit, can, cos, eq
  const DH_RCP = [];
  for (const M of DH_MOD) for (let mk = 1; mk <= 5; mk++) DH_RCP.push({ id: 'mod_' + M.id + '_' + mk, kind: 'mod', tab: 'mod', mod: M.id, mk, n: M.n + ' Mk ' + ['I', 'II', 'III', 'IV', 'V'][mk - 1], rar: DH_RO[mk - 1], need: dhModNeed(M, mk), g: DH_MODG[mk], bp: DH_MODBP[mk] || '' });
  for (const k in DH_KIT) DH_RCP.push(Object.assign({ id: 'kit_' + k, kind: 'kit', tab: 'rec', kit: k, bp: '' }, DH_KIT[k]));
  for (const k in DH_CAN) DH_RCP.push(Object.assign({ id: 'can_' + k, kind: 'can', tab: 'bon', bon: k, n: DH_BON[k].n + ' Canister', bp: '', d: DH_BON[k].d + ' for ' + DH_BON[k].t + 's of driving.' }, DH_CAN[k]));
  for (const c of DH_CEQ) DH_RCP.push({ id: 'eq_' + c.q.id, kind: 'eq', tab: 'eq', eq: c.q.id, n: c.q.n, rar: c.rar, need: c.need, g: c.g, bp: c.bp || '', d: c.q.d });
  for (const c of DH_CCOS) DH_RCP.push({ id: 'cos_' + c.id, kind: 'cos', tab: 'cos', cos: c.id, n: c.n, rar: c.rar, need: c.need, g: c.g, bp: c.bp || '', d: 'A crafted look for the paint shop (' + DH_CCATS.find(x => x[0] === c.cat)[1].toLowerCase() + ').' });
  const DH_RBYID = {}; for (const r of DH_RCP) DH_RBYID[r.id] = r;

  /* ---------- the save ---------- */
  function dhCraftFix(v) {
    const o = { m: {}, seen: {}, bp: {}, mods: {}, kits: { kit: 0, hkit: 0 }, can: {}, arm: {}, auto: true, keep: {}, got: {}, made: {}, st: { crafted: 0, leg: 0, comp: 0, kitsUsed: 0, cansUsed: 0, mats: 0 } };
    if (!dhO(v)) return o; const N = (x, m) => Math.floor(dhN(x, 0, m || 1e9, 0));
    if (dhO(v.m)) for (const k in v.m) if (DH_MBY[k]) o.m[k] = N(v.m[k]);
    if (dhO(v.seen)) for (const k in v.seen) if (DH_MBY[k]) o.seen[k] = 1;
    if (dhO(v.bp)) for (const k in v.bp) if (DH_BPBY[k]) o.bp[k] = 1;
    if (dhO(v.mods)) for (const k in v.mods) if (DH_MODBY[k]) o.mods[k] = N(v.mods[k], 5);
    if (dhO(v.kits)) for (const k in DH_KIT) o.kits[k] = N(v.kits[k]);
    if (dhO(v.can)) for (const k in v.can) if (DH_CAN[k]) o.can[k] = N(v.can[k]);
    if (dhO(v.arm)) for (const k in v.arm) if (DH_CAN[k] && v.arm[k]) o.arm[k] = 1;
    o.auto = v.auto !== false;
    if (dhO(v.keep)) for (const k in v.keep) if (DH_KEEP[k]) o.keep[k] = 1;
    if (dhO(v.got)) for (const k in v.got) if (typeof k === 'string' && k.length < 40) o.got[k] = 1;
    if (dhO(v.made)) for (const k in v.made) if (DH_RBYID[k]) o.made[k] = N(v.made[k]);
    if (dhO(v.st)) for (const k in o.st) o.st[k] = N(v.st[k]);
    return o;
  }
  const dhC = () => { const d = dhS(); return d && d.craft; };
  const dhMatN = id => (dhC().m[id] || 0);
  // the Workshop is closed: upgrades come only from the level's cards (97o). Saved parts, modules and blueprints are kept, unused.
  const DH_NOMETA = true;
  const dhMod = id => DH_NOMETA ? 0 : (dhC().mods[id] || 0);

  /* ---------- what the modules do (read by the rest of the game) ---------- */
  function dhCraftK(k) {
    const d = dhS(); if (!d || !d.craft) return 1;
    switch (k) { case 'gear': return 1 + .05 * dhMod('press'); case 'fire': return 1 + .03 * dhMod('fire'); case 'sup': return 1 + .08 * dhMod('radar'); case 'mats': return 1 + .1 * dhMod('radar'); }
    return 1;
  }
  function dhCraftStat(st) {
    const d = dhS(); if (!d || !d.craft) return;
    st.hp = Math.round(st.hp * (1 + .04 * dhMod('frame'))); st.rep += .35 * dhMod('weld'); st.ram *= 1 + .1 * dhMod('ram');
  }
  const dhKitCap = () => 1 + dhMod('locker') + dhCrewK('kits');
  const dhCanCap = () => 1 + Math.ceil(dhMod('locker') / 2) + dhCrewK('cans');

  /* ---------- finding parts ---------- */
  // the region a level is in, and whether a part can turn up there
  const dhMatOk = (id, g) => !DH_MONLY[id] || DH_MONLY[id].includes(g.id);
  // n random parts, no rarer than maxR (and at least minR where the region allows it). Region favourites come three times as often
  function dhMatRoll(L, n, maxR, minR) {
    const g = dhRegOf(L), fav = DH_MFAV[g.id] || [], out = {}, mx = dhRi(maxR), mn = Math.min(mx, dhRi(minR || 'common'));
    for (let i = 0; i < n; i++) {
      let list = DH_MAT.filter(m => dhRi(m.rar) <= mx && dhRi(m.rar) >= mn && dhMatOk(m.id, g));
      if (!list.length) list = DH_MAT.filter(m => dhRi(m.rar) <= mx && dhMatOk(m.id, g));
      let tot = 0; const w = m => DH_RAR[m.rar].w * (fav.includes(m.id) ? 3 : 1); for (const m of list) tot += w(m);
      let x = Math.random() * tot, pick = list[0]; for (const m of list) { x -= w(m); if (x <= 0) { pick = m; break; } }
      out[pick.id] = (out[pick.id] || 0) + 1;
    }
    return out;
  }
  const dhMatMerge = (a, b) => { for (const k in b) a[k] = (a[k] || 0) + b[k]; return a; };
  // parts into the save (nothing is ever taken away here)
  function dhMatAdd(map) { if (DH_NOMETA) return;
    const C = dhC(); if (!C) return map;
    for (const k in map) { const n = Math.floor(map[k]); if (!DH_MBY[k] || !(n > 0)) continue; C.m[k] = Math.min(1e9, (C.m[k] || 0) + n); C.seen[k] = 1; C.st.mats += n; }
    return map;
  }
  const dhMatTxt = (map, short) => Object.keys(map).filter(k => map[k] > 0).sort((a, b) => dhRi(DH_MBY[b].rar) - dhRi(DH_MBY[a].rar)).map(k => map[k] + ' ' + (short ? DH_MBY[k].sn : DH_MBY[k].n)).join(', ');
  // the next blueprint not yet found (null when they are all found)
  function dhBpGive() { const C = dhC(); const b = DH_BP.find(x => !C.bp[x.id]); if (!b) return null; C.bp[b.id] = 1; return b; }

  // a supply station: parts on top of what it gave already (out: the lines its result shows)
  function dhMatStation(r, s, out) { if (DH_NOMETA) return;
    if (s.cos) return; const i = dhRi(s.rar), n0 = [2, 2, 3, 3, 5][i];
    const n = Math.max(1, Math.round(n0 * dhCraftK('mats') * dhConvK('mats') * dhCrewK('mats') * (dhBonOn('supply') ? 1.5 : 1)));
    const got = dhMatRoll(r.L, n - 1, DH_RO[Math.min(4, i + 1)]); dhMatMerge(got, dhMatRoll(r.L, 1, s.rar, s.rar));
    // the very best stations past the coast can hold a legendary fragment
    if (i >= 2 && dhMatOk('legend', dhRegOf(r.L)) && Math.random() < [0, 0, .08, .2, .6][i]) got.legend = (got.legend || 0) + 1;
    dhMatAdd(got); r.mats = dhMatMerge(r.mats || {}, got);
    out.push({ ic: 'box', t: 'Parts: ' + dhMatTxt(got, true), c: '#9ad8ff' });
  }
  // a supply crate on the road: a part or two
  function dhMatCrate(r) { if (DH_NOMETA) return {}; const got = dhMatRoll(r.L, 1 + (Math.random() < .4 ? 1 : 0), 'uncommon'); dhMatAdd(got); r.mats = dhMatMerge(r.mats || {}, got); return got; }
  // a level won: parts (more the first time), and a blueprint for a boss level
  function dhCraftLevelDone(L, out) { if (DH_NOMETA) return;
    out.bps = out.reg && out.reg.bp ? [out.reg.bp] : []; const d = dhS(), C = d.craft, first = out.first, top = L < 10 ? 'uncommon' : L < 30 ? 'rare' : L < 60 ? 'epic' : 'legendary', got = {};
    if (first) dhMatMerge(got, dhMatRoll(L, 2 + Math.floor(L / 8), top)); else dhMatMerge(got, dhMatRoll(L, 1, L < 30 ? 'uncommon' : 'rare'));
    if (L % 10 === 0 && !C.got['boss' + L]) {   // a boss level, the first time: rarer parts and a blueprint
      C.got['boss' + L] = 1; dhMatMerge(got, dhMatRoll(L, 2, top, 'rare')); if (L >= 50) got.legend = (got.legend || 0) + 1;
      const b = dhBpGive(); if (b) out.bps.push(b);
    }
    dhMatAdd(got); out.mats = dhMatMerge(got, out.reg && out.reg.mats || {});
    const kk = dhConvKits(); if (kk && first) { C.kits.kit = Math.min(99, C.kits.kit + kk); out.kitsP = kk; }   // the workshop platform makes repair kits (97i)   // the region's parts (already in the save) shown with the rest
  }
  // regions: a keepsake and parts when you reach one; parts and a blueprint when you clear one
  function dhCraftRegFind(g) { if (DH_NOMETA) return;
    const C = dhC(); if (!C) return null; C.keep[g.id] = 1; const fav = (DH_MFAV[g.id] || ['scrap']).filter(id => dhMatOk(id, g)), got = {};
    for (let i = 0; i < 3; i++) { const id = fav[i % fav.length]; if (dhRi(DH_MBY[id].rar) <= Math.min(4, 1 + Math.floor(g.i / 3))) got[id] = (got[id] || 0) + 1; else got.scrap = (got.scrap || 0) + 2; }
    dhMatAdd(got); return got;
  }
  function dhCraftRegClear(g) { if (DH_NOMETA) return;
    const C = dhC(); if (!C) return {}; const got = dhMatRoll(g.L0 + 9, 6, DH_RO[Math.min(4, 1 + Math.floor(g.i / 3))]);
    if (dhMatOk('legend', g)) got.legend = (got.legend || 0) + 1; dhMatAdd(got); return { mats: got, bp: dhBpGive() };
  }
  // an older save opening the workshop for the first time: parts for the road already driven (once)
  function dhCraftCatchUp() { if (DH_NOMETA) return;
    const d = dhS(), C = d && d.craft; if (!C || C.got.start) return null; C.got.start = 1;
    const b = d.best, got = { scrap: 8 + b, bolts: 5 + Math.floor(b * .6) };
    if (b >= 4) { got.panel = Math.floor(b / 4); got.elec = Math.floor(b / 5); got.bear = Math.floor(b / 6); }
    if (b >= 15) { got.circ = Math.floor(b / 15); got.batt = Math.floor(b / 15); got.alloy = Math.floor(b / 15); }
    dhMatAdd(got); const bps = [];
    for (let L = 10; L <= b; L += 10) if (d.lr[L] && !C.got['boss' + L]) { C.got['boss' + L] = 1; const x = dhBpGive(); if (x) bps.push(x); }
    for (const g of DH_REG) if (d.reg.seen[g.id]) C.keep[g.id] = 1;
    dhAchCheck(); dhSave(); return { mats: got, bps };
  }

  /* ---------- crafting ---------- */
  // why a recipe cannot be crafted right now ('' when it can)
  function dhRcpWhy(rc, n) {
    const C = dhC(), d = dhS(); n = n || 1;
    if (rc.bp && !C.bp[rc.bp]) return 'Blueprint needed: ' + DH_BPBY[rc.bp].n;
    if (rc.kind === 'mod') { const m = dhMod(rc.mod); if (m >= rc.mk) return 'Built'; if (m < rc.mk - 1) return 'Build Mark ' + ['I', 'II', 'III', 'IV'][rc.mk - 2] + ' first'; }
    if (rc.kind === 'cos' && d.cown[rc.cos]) return 'Owned';
    for (const k in rc.need) if (dhMatN(k) < rc.need[k] * n) return 'Missing parts';
    if (d.gears < dhRcpG(rc) * n) return 'Not enough gears';
    return '';
  }
  const dhRcpMissing = (rc, n) => { const o = {}; for (const k in rc.need) { const m = rc.need[k] * (n || 1) - dhMatN(k); if (m > 0) o[k] = m; } return o; };
  // crafts n of a recipe: everything is checked first, then taken and given together. Returns what was made, or null
  function dhCraft(id, n) {
    const rc = DH_RBYID[id], d = dhS(), C = d && d.craft; n = Math.max(1, Math.min(rc && (rc.kind === 'kit' || rc.kind === 'can') ? 10 : 1, Math.floor(n || 1)));
    if (!rc || dhRcpWhy(rc, n)) return null;
    if (!dhGearSpend(dhRcpG(rc) * n)) return null;
    for (const k in rc.need) C.m[k] -= rc.need[k] * n;
    let it = null;
    if (rc.kind === 'mod') C.mods[rc.mod] = rc.mk;
    else if (rc.kind === 'kit') C.kits[rc.kit] += n;
    else if (rc.kind === 'can') C.can[rc.bon] = (C.can[rc.bon] || 0) + n;
    else if (rc.kind === 'cos') d.cown[rc.cos] = 1;
    else if (rc.kind === 'eq') {   // onto the first free spot of the deck, or into storage
      it = { u: d.uid++, id: rc.eq, lv: 1, on: false, s: 0, x: 0, z: 0, r: 0, spent: dhRcpG(rc), mats: Object.assign({}, rc.need) }; const sp = dhFreeSpot(d, dhDeckNow(), it, 0);
      if (sp) Object.assign(it, sp, { on: true }); d.items.push(it); C.st.comp++;
    }
    C.made[id] = (C.made[id] || 0) + n; C.st.crafted += n; if (rc.rar === 'legendary') C.st.leg += n;
    DH.ver++; const ach = dhAchCheck(); dhSave(); return { rc, n, it, ach };
  }
  // four damaged blueprints restored into the next blueprint
  function dhBpRestore() { const C = dhC(); if (dhMatN('bp') < 4 || !DH_BP.find(x => !C.bp[x.id])) return null; C.m.bp -= 4; const b = dhBpGive(); dhAchCheck(); dhSave(); return b; }

  /* ---------- on the road: canisters at the start of a level, repair kits when the hull runs low ---------- */
  function dhCraftRunStart(r) {
    const C = dhC(); r.kitN = 0; if (!C || DH_NOMETA) return; const used = [];
    for (const k in C.arm) { if (used.length >= dhCanCap()) break; if ((C.can[k] || 0) > 0) { C.can[k]--; C.st.cansUsed++; dhBonAdd(k); used.push(DH_BON[k].n); } }
    if (used.length) { dhAchCheck(); setTimeout(() => { if (DH.run === r) dhuRoamToast('Canisters loaded: ' + used.join(', '), 'bolt'); }, 2800); }
  }
  function dhCraftStep(r) {
    const C = dhC(); if (!C || !C.auto || !r.F || r.F.hp <= 0 || (r.ph !== 'wave' && r.ph !== 'break') || r.F.hp >= r.F.max * .3 || (r.kitN || 0) >= dhKitCap()) return;
    const k = C.kits.hkit > 0 && (r.F.hp < r.F.max * .15 || C.kits.kit <= 0) ? 'hkit' : C.kits.kit > 0 ? 'kit' : null; if (!k) return;
    C.kits[k]--; r.kitN = (r.kitN || 0) + 1; C.st.kitsUsed++; r.F.hp = Math.min(r.F.max, r.F.hp + r.F.max * DH_KIT[k].k);
    try { for (let i = 0; i < 14; i++) dhFx('spark', r.F.x + rr(-3, 3), 1.5, DHW.fort.minZ + rr(2, 8), rr(-5, 5), rr(4, 9), rr(-5, 5), .6, .25, .05, '#5ad06a', 12); } catch (e) {}
    dhRoamSfx('got'); dhBuzz(40); dhuRoamToast(DH_KIT[k].n + ' used: +' + Math.round(DH_KIT[k].k * 100) + '% hull (' + C.kits[k] + ' left)', 'wrench');
    dhAchCheck(); dhSave();
  }

  /* ---------- achievements ---------- */
  {
    const A = (stat, key, steps, names, gear, mats, txt) => steps.forEach((n, i) => { const a = { id: key + '_' + (i + 1), stat, n: names[i], need: n, g: gear[i], m: mats && mats[i], d: txt(n) }; DH_ACH.push(a); DH_ABY[a.id] = a; });
    A('craft', 'craft', [1, 10, 50, 200], ['First Craft', 'Tinkerer', 'Mechanical Genius', 'Master Fabricator'], [30, 150, 600, 2000], [{ scrap: 10 }, { panel: 5, elec: 5 }, { circ: 4, batt: 4 }, { alloy: 6, bp: 4 }], n => n === 1 ? 'Craft anything in the workshop' : `Craft ${n} things in the workshop`);
    A('craftLeg', 'craftleg', [1], ['Legendary Crafter'], [3000], [{ legend: 2 }], () => 'Craft something legendary');
    A('craftComp', 'craftcomp', [1, 5], ['Custom Rig', 'Convoy Engineer'], [150, 1200], [{ bolts: 10 }, { alloy: 4 }], n => n === 1 ? 'Craft an exclusive fortress component' : `Craft ${n} exclusive fortress components`);
    A('mats', 'mats', [50, 500, 3000], ['Scrap Picker', 'Parts Hoarder', 'Salvage Baron'], [60, 400, 1500], [{ bolts: 8 }, { bear: 6 }, { bp: 4 }], n => `Find ${fmt(n)} parts`);
    A('matKinds', 'matk', [6, 12], ['Parts Collector', 'Highway Collector'], [200, 1500], [{ circ: 3 }, { legend: 1 }], n => `Find ${n} different kinds of part`);
    A('bps', 'bps', [1, 5, 11], ['Blueprint Finder', 'Draftsman', 'Archivist'], [100, 600, 2500], [{ scrap: 15 }, { batt: 4 }, { core: 2 }], n => n === 1 ? 'Find a blueprint' : `Find ${n} blueprints`);
    A('modMax', 'modmax', [1, 7], ['Overbuilt', 'Industrial Legend'], [1500, 8000], [{ alloy: 5 }, { legend: 3 }], n => n === 1 ? 'Build a module up to Mark V' : 'Build every module up to Mark V');
    A('modMarks', 'modmk', [5, 15], ['Workshop Regular', 'Module Maker'], [200, 900], [{ panel: 6 }, { circ: 5 }], n => `Build ${n} module marks`);
    A('kitsUsed', 'kits', [1, 25], ['Patched Up', 'Never Say Scrap'], [40, 500], [{ scrap: 8 }, { panel: 6 }], n => n === 1 ? 'Have a repair kit save the hull' : `Use ${n} repair kits`);
    A('cansUsed', 'cans', [1, 25], ['Loaded Up', 'Canister King'], [40, 500], [{ bolts: 8 }, { elec: 6 }], n => n === 1 ? 'Load a bonus canister' : `Load ${n} bonus canisters`);
    A('keeps', 'keep', [5, 15], ['Souvenir Hunter', 'Keepsake Keeper'], [300, 3000], [{ bear: 5 }, { legend: 2 }], n => `Find ${n} region keepsakes`);
  }
  function dhStatOf4(k) {
    const d = dhS(), C = d && d.craft; if (!C) return 0;
    switch (k) {
      case 'craft': return C.st.crafted; case 'craftLeg': return C.st.leg; case 'craftComp': return C.st.comp; case 'mats': return C.st.mats;
      case 'matKinds': return Object.keys(C.seen).length; case 'bps': return Object.keys(C.bp).length; case 'kitsUsed': return C.st.kitsUsed; case 'cansUsed': return C.st.cansUsed;
      case 'modMax': return DH_MOD.filter(m => dhMod(m.id) >= 5).length; case 'modMarks': { let n = 0; for (const m of DH_MOD) n += dhMod(m.id); return n; }
      case 'keeps': return Object.keys(C.keep).length;
    }
    return dhStatOf5(k);
  }

  /* ---------- the exclusive components' models (asked by the equipment model builder) ---------- */
  function dhEqModelX(id, lv, H) {
    const { box, cyl, sph, tor, head, w, l } = H, dark = '#2e3238', steel = '#8a929c';
    switch (id) {
      case 'cx_plate': { const n = 2 + Math.min(3, lv); for (let i = 0; i < n; i++) { box(1.6 - i * .08, .24, 1.6 - i * .08, i & 1 ? '#4a6a8a' : '#6a90b8', 0, .42 + i * .24, 0); box(1.62 - i * .08, .04, .06, '#5affd0', 0, .42 + i * .24, .8 - i * .04); }
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(.06, .2, '#d0d4da', sx * .62, .42 + n * .24, sz * .62); return { hy: .42 + n * .24, noHead: true }; }
      case 'cx_rivet': { box(.9, .5, .9, '#3a5a8a', 0, .55, 0); box(.95, .08, .95, '#ffb020', 0, .82, 0); H.setPar(head); box(.6, .45, .6, dark, 0, 0, .2);
        const sg = new THREE.Group(); sg.position.set(0, 0, -.2); head.add(sg); H.setPar(sg); for (let i = 0; i < 4; i++) cyl(.07, 1, '#1e2024', Math.cos(i / 4 * TAU) * .15, Math.sin(i / 4 * TAU) * .15, -.35, Math.PI / 2);
        cyl(.24, .08, '#d0d4da', 0, 0, -.1, Math.PI / 2); cyl(.24, .08, '#d0d4da', 0, 0, -.7, Math.PI / 2); return { hy: 1.1, tip: [0, 0, -1], spin: sg }; }
      case 'cx_mend': { box(.95, .35, .95, '#2a7a7a', 0, .48, 0); cyl(.42, .06, '#e8e4da', 0, .68, 0, 0, 0, 0, .42, 16); for (let i = 0; i < 4; i++) box(.1, .02, .5, '#ffb020', 0, .72, 0, 0, i * Math.PI / 4, 0);
        H.setPar(head); sph(.2, '#e8e4da', 0, 0, 0, 1.3, .6, 1); for (const a of [0, 1, 2, 3]) { const x = Math.cos(a * Math.PI / 2 + .78) * .34, z = Math.sin(a * Math.PI / 2 + .78) * .34; box(.36, .03, .05, '#5a5f66', x / 2, 0, z / 2, 0, -(a * Math.PI / 2 + .78), 0); cyl(.14, .02, '#9aa3ad', x, .05, z, 0, 0, 0, .14, 10); }
        sph(.08, '#5ad06a', 0, -.1, -.18); return { hy: 1.25, tip: [0, -.1, -.2], glow: [.12, 1.15, '#5ad06a'] }; }
      case 'cx_coil': { cyl(1.1, .45, dark, 0, .5, 0, 0, 0, 0, 1.2, 12); for (const sx of [-1, 1]) { cyl(.16, 2.2, '#b8783a', sx * .7, 1.75, 0); for (let i = 0; i < 6; i++) tor(.26, .06, '#d8a050', sx * .7, 1 + i * .3, 0, Math.PI / 2); sph(.18, '#5affd0', sx * .7, 2.9, 0); }
        cyl(.35, 1.2, '#3a3d44', 0, 1.2, 0); H.setPar(head); sph(.5, '#5affd0', 0, 0, 0); tor(.62, .05, '#d0d4da', 0, 0, 0, Math.PI / 2); tor(.62, .05, '#d0d4da', 0, 0, 0, 0, Math.PI / 2);
        return { hy: 2.3, tip: [0, 0, 0], glow: [.5, 2.3, '#5affd0'] }; }
      case 'cx_lance': { box(w * .82, .5, l * .82, dark, 0, .5, 0); for (const sz of [-1, 0, 1]) box(w * .86, .06, .12, '#ffb020', 0, .76, sz * l * .3); cyl(.7, .7, '#4a4e56', 0, 1.1, .6);
        H.setPar(head); box(1.2, .8, 1.7, '#5a4a7a', 0, 0, .9); box(1.24, .1, 1.74, '#ffb020', 0, .42, .9); cyl(.22, 4.2, '#d8b860', 0, 0, -1.6, Math.PI / 2, 0, 0, .3);
        for (let i = 0; i < 5; i++) tor(.36, .07, '#ffd04a', 0, 0, -.4 - i * .7, 0); sph(.2, '#fff0b0', 0, 0, -3.7); return { hy: 1.75, tip: [0, 0, -3.8], glow: [.45, 1.75, '#ffd04a'] }; }
    }
    return { hy: .5, tip: [0, 0, -1] };
  }

  /* ---------- the parts' pictures (flat, for lists) ---------- */
  function dhMatIco(id, sz, col) {
    const m = DH_MBY[id], c = col || (m ? m.c : '#9aa3ad'), s = sz || 34, sh = m ? m.sh : id; let g = '';
    const ink = '#0e1014', hi = 'rgba(255,255,255,.55)';
    switch (sh) {
      case 'plate': g = `<path d="M5 20 L16 8 L29 12 L26 27 L10 29 Z" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M9 21 L17 12 L25 14" fill="none" stroke="${hi}" stroke-width="2"/><circle cx="12" cy="24" r="1.5" fill="${ink}"/><circle cx="22" cy="23" r="1.5" fill="${ink}"/>`; break;
      case 'bolt': g = `<path d="M11 6 h12 l3 5 l-3 5 h-12 l-3 -5 z" fill="${c}" stroke="${ink}" stroke-width="2"/><rect x="14" y="16" width="6" height="13" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M14 20 l6 -2 M14 24 l6 -2" stroke="${ink}" stroke-width="1.5"/>`; break;
      case 'panel': g = `<rect x="5" y="7" width="24" height="20" rx="2" fill="${c}" stroke="${ink}" stroke-width="2"/><rect x="9" y="11" width="16" height="12" fill="none" stroke="${hi}" stroke-width="1.5"/>${[[8, 10], [26, 10], [8, 24], [26, 24]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="1.6" fill="${ink}"/>`).join('')}`; break;
      case 'chip': g = `<rect x="9" y="9" width="16" height="16" rx="2" fill="#2a2e36" stroke="${ink}" stroke-width="2"/><rect x="13" y="13" width="8" height="8" fill="${c}"/>${[11, 15, 19, 23].map(v => `<path d="M${v} 5 v4 M${v} 25 v4 M5 ${v} h4 M25 ${v} h4" stroke="${c}" stroke-width="2"/>`).join('')}`; break;
      case 'ring': g = `<circle cx="17" cy="17" r="12" fill="${c}" stroke="${ink}" stroke-width="2"/><circle cx="17" cy="17" r="5" fill="#2a2e36" stroke="${ink}" stroke-width="2"/>${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${17 + Math.cos(i * 1.047) * 8.5}" cy="${17 + Math.sin(i * 1.047) * 8.5}" r="1.8" fill="#fff" stroke="${ink}"/>`).join('')}`; break;
      case 'board': g = `<rect x="4" y="8" width="26" height="18" rx="2" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M8 12 h7 v5 h6 M8 21 h10 M22 12 v10 h4" fill="none" stroke="#ffd04a" stroke-width="1.6"/><rect x="18" y="14" width="5" height="5" fill="#1e2024"/>`; break;
      case 'batt': g = `<rect x="7" y="9" width="20" height="19" rx="2" fill="#2a2e36" stroke="${ink}" stroke-width="2"/><rect x="7" y="9" width="20" height="6" fill="${c}" stroke="${ink}" stroke-width="2"/><rect x="10" y="5" width="4" height="4" fill="#d0d4da" stroke="${ink}"/><rect x="20" y="5" width="4" height="4" fill="#d0d4da" stroke="${ink}"/><path d="M18 17 l-4 6 h4 l-2 4" fill="none" stroke="${c}" stroke-width="2"/>`; break;
      case 'shard': g = `<path d="M17 4 L26 15 L20 30 L9 22 L10 11 Z" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M17 4 L18 20 L9 22 M18 20 L26 15" fill="none" stroke="${hi}" stroke-width="1.4"/>`; break;
      case 'scroll': g = `<path d="M7 7 h18 v20 h-18 z" fill="#dfe8f4" stroke="${ink}" stroke-width="2"/><path d="M7 7 h18 v20 h-18 z" fill="${c}" opacity=".55"/><path d="M10 12 h12 M10 16 h8 M10 20 h11" stroke="#fff" stroke-width="1.6"/><path d="M19 22 l6 5 l-2 -7 z" fill="${ink}"/>`; break;
      case 'gearx': g = `<path d="${Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, r = i & 1 ? 9.5 : 13; return (i ? 'L' : 'M') + (17 + Math.cos(a) * r).toFixed(1) + ' ' + (17 + Math.sin(a) * r).toFixed(1); }).join(' ')}Z" fill="${c}" stroke="${ink}" stroke-width="2"/><circle cx="17" cy="17" r="4.5" fill="#2a2e36" stroke="${ink}" stroke-width="1.5"/><path d="M12 12 l10 10" stroke="${hi}" stroke-width="1.4"/>`; break;
      case 'core': g = `<rect x="10" y="5" width="14" height="24" rx="6" fill="#1e3a3a" stroke="${ink}" stroke-width="2"/><rect x="13" y="9" width="8" height="16" rx="4" fill="${c}"/><rect x="8" y="5" width="18" height="4" rx="1" fill="#9aa3ad" stroke="${ink}" stroke-width="1.5"/><rect x="8" y="25" width="18" height="4" rx="1" fill="#9aa3ad" stroke="${ink}" stroke-width="1.5"/>`; break;
      case 'star': g = `<path d="${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i / 10 * TAU, r = i & 1 ? 6 : 14; return (i ? 'L' : 'M') + (17 + Math.cos(a) * r).toFixed(1) + ' ' + (17 + Math.sin(a) * r).toFixed(1); }).join(' ')}Z" fill="${c}" stroke="${ink}" stroke-width="2"/><circle cx="17" cy="17" r="3" fill="#fff6c8"/>`; break;
      case 'gears': g = `<circle cx="17" cy="17" r="11" fill="#ffc531" stroke="${ink}" stroke-width="2"/><circle cx="17" cy="17" r="4" fill="#8a5a10"/>`; break;
      case 'kit': g = `<rect x="5" y="10" width="24" height="17" rx="3" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M13 10 v-3 h8 v3" fill="none" stroke="${ink}" stroke-width="2"/><path d="M17 13 v11 M11.5 18.5 h11" stroke="#fff" stroke-width="3.5"/>`; break;
      case 'can': g = `<rect x="9" y="6" width="16" height="23" rx="4" fill="${c}" stroke="${ink}" stroke-width="2"/><rect x="12" y="3" width="10" height="4" fill="#9aa3ad" stroke="${ink}" stroke-width="1.5"/><rect x="9" y="13" width="16" height="7" fill="rgba(0,0,0,.25)"/>`; break;
      case 'keep': g = `<path d="M17 4 l4 9 l9 1 l-7 6 l2 10 l-8 -5 l-8 5 l2 -10 l-7 -6 l9 -1 z" fill="${c}" stroke="${ink}" stroke-width="2"/>`; break;
      case 'bpfull': g = `<rect x="5" y="6" width="24" height="22" rx="2" fill="#2a5aa8" stroke="${ink}" stroke-width="2"/><path d="M9 11 h16 M9 15 h10 M9 19 h14 M9 23 h8" stroke="#bcd8ff" stroke-width="1.5"/><circle cx="23" cy="21" r="3.5" fill="none" stroke="#bcd8ff" stroke-width="1.5"/>`; break;
      default: g = `<circle cx="17" cy="17" r="11" fill="${c}" stroke="${ink}" stroke-width="2"/>`;
    }
    return `<svg class="dh-mi" viewBox="0 0 34 34" width="${s}" height="${s}" aria-hidden="true">${g}</svg>`;
  }
  const dhRarC = r => DH_RAR[r].c;

  /* ---------- the 3D garage icons for the two new rooms ---------- */
  DHICO_M.forge = b => {
    const I = '#4a4e56', H = '#2e3238';
    dB(b, 0, .25, 0, 1.2, .5, .8, H); dB(b, 0, .62, 0, .6, .3, .5, I); dB(b, 0, 1.0, 0, 1.9, .45, .75, '#5a5f68'); dR(b, 1.15, 1.08, 0, .7, .3, .55, '#5a5f68', 0, 0, .25);
    dB(b, 0, 1.25, 0, 1.9, .06, .75, '#8a929c');
    dC(b, -.35, 1.9, .05, .1, 1.1, '#8a5a30', 0, 0, 8, undefined, 0); dR(b, -.35, 2.45, .05, .7, .32, .38, '#9aa3ad', 0, 0, 0);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; dS(b, .45 + Math.cos(a) * .35, 1.5 + Math.sin(a) * .3, .2, .07, i & 1 ? '#ffd04a' : '#ff8a2a'); }
    dS(b, .45, 1.45, .2, .16, '#fff0a0');
  };
  DHICO_ROT.forge = [.3, -.5];
  DHICO_M.crate = b => {
    const W = '#b07a3a', D = '#7a4e22';
    dB(b, 0, .7, 0, 1.7, 1.2, 1.3, W); for (const y of [.16, 1.24]) dB(b, 0, y, .66, 1.74, .14, .04, D); for (const x of [-.78, .78]) dB(b, x, .7, .66, .14, 1.22, .04, D);
    dR(b, 0, .7, .67, .12, 1.4, .04, D, 0, 0, .72);
    dR(b, -.35, 1.45, 0, .9, .14, .9, '#9aa3ad', 0, .4, .2); dC(b, .45, 1.52, -.1, .26, .22, '#d0d4da', 0, 0, 12); dC(b, .45, 1.52, -.1, .1, .24, '#2a2e36', 0, 0, 10);
    dR(b, .1, 1.5, .3, .5, .2, .3, '#5ac84a', 0, -.3, 0); dS(b, -.2, 1.62, -.3, .14, '#5affd0');
  };
  DHICO_ROT.crate = [.35, -.55];

  /* ---------- the workshop (a garage room) ---------- */
  const DHU_RT = [['mod', 'Modules'], ['rec', 'Repair Kits'], ['bon', 'Canisters'], ['eq', 'Components'], ['cos', 'Looks'], ['bp', 'Blueprints']];
  // the parts you own, as a strip at the top of the workshop
  const dhuMatStrip = () => `<div class="dh-mstrip">${DH_MAT.map(m => `<span title="${esc(m.n)}" style="--rc:${dhRarC(m.rar)}" class="${dhMatN(m.id) ? '' : 'none'}">${dhMatIco(m.id, 24)}<b>${fmt(dhMatN(m.id))}</b></span>`).join('')}</div>`;
  // what a recipe needs: every part with how many you have / how many it takes
  const dhuNeed = (rc, n) => `<div class="dh-need">${Object.keys(rc.need).map(k => { const h = dhMatN(k), w = rc.need[k] * (n || 1);
    return `<span class="${h >= w ? 'ok' : 'no'}" title="${esc(DH_MBY[k].n)}">${dhMatIco(k, 20)}<em>${esc(DH_MBY[k].sn)}</em><b>${fmt(Math.min(h, 1e6))}/${fmt(w)}</b></span>`; }).join('')}${dhRcpG(rc) ? `<span class="${dhS().gears >= dhRcpG(rc) * (n || 1) ? 'ok' : 'no'} g">${dhuG(dhRcpG(rc) * (n || 1))}</span>` : ''}</div>`;
  function dhuRcpCard(rc, o) {
    o = o || {}; const why = dhRcpWhy(rc), C = dhC(), lockBp = rc.bp && !C.bp[rc.bp], stack = rc.kind === 'kit' || rc.kind === 'can';
    const own = rc.kind === 'kit' ? C.kits[rc.kit] : rc.kind === 'can' ? (C.can[rc.bon] || 0) : rc.kind === 'eq' ? dhOwnN(rc.eq) : 0;
    const ico = o.ico || (rc.kind === 'kit' ? dhMatIco('kit', 40, rc.kit === 'hkit' ? '#3a8ae8' : '#5ab84a') : rc.kind === 'can' ? dhMatIco('can', 40, DH_BON[rc.bon].c) : rc.kind === 'eq' ? dhuPic(rc.eq, 1) : dhMatIco('bpfull', 40));
    return `<div class="dh-rc${lockBp ? ' lock' : ''}" style="--rc:${dhRarC(rc.rar)}" data-r="${rc.id}"><div class="hd"><span class="ico">${ico}</span><div class="tt"><h3>${esc(o.n || rc.n)}</h3><small>${o.sub ? esc(o.sub).toUpperCase() + ' · NEXT: ' : ''}${DH_RAR[rc.rar].n.toUpperCase()}</small></div>${own ? `<span class="dh-tag own">×${fmt(own)}</span>` : ''}</div>
      ${o.p !== undefined ? o.p : `<p>${esc(rc.d || '')}</p>`}
      ${lockBp ? `<div class="dh-lk">${IC('lock')}<span>Needs the ${esc(DH_BPBY[rc.bp].n)}. Find blueprints on boss levels, by clearing regions, or restore one from four Damaged Equipment Blueprints.</span></div>`
        : why === 'Built' || why === 'Owned' ? `<div class="row"><span class="dh-tag own">${why === 'Owned' ? 'OWNED' : 'BUILT'}</span></div>` : `${dhuNeed(rc)}<div class="row">
        <button class="u-btn ${why ? 'off' : 'pri'}" data-a="mk" ${why ? 'disabled' : ''}>${why ? esc(why) : 'Craft'}</button>${stack ? `<button class="u-btn ${dhRcpWhy(rc, 5) ? 'off' : ''}" data-a="mk5" ${dhRcpWhy(rc, 5) ? 'disabled' : ''}>Craft ×5</button>` : ''}</div>`}</div>`;
  }
  function dhuCraft(tab) {
    tab = tab || DHU.cTab || 'mod'; DHU.cTab = tab; dhuTabs(DHU_RT, tab, dhuCraft);
    const C = dhC(), body = dhuE('dhBody'); let h = dhuMatStrip();
    if (tab === 'mod') {
      h += `<div class="dh-sub">Permanent upgrades for the fortress. Each module has five marks, from common to legendary.</div><div class="dh-rcs">`;
      for (const M of DH_MOD) { const mk = dhMod(M.id), rc = mk < 5 ? DH_RBYID['mod_' + M.id + '_' + (mk + 1)] : DH_RBYID['mod_' + M.id + '_5'];
        h += dhuRcpCard(rc, { n: M.n, sub: mk >= 5 ? '' : mk ? 'Mark ' + ['I', 'II', 'III', 'IV', 'V'][mk - 1] + ' built' : 'Not built', ico: dhMatIco(DH_MODICO[M.id], 40, dhRarC(DH_RO[Math.min(4, mk)])),
          p: `<p>${esc(M.d)}</p><div class="dh-pips">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= mk ? 'on' : ''}" style="${i <= mk ? 'background:' + dhRarC(DH_RO[i - 1]) : ''}"></i>`).join('')}</div>
            <p class="fx">${mk ? 'Now: <b>' + esc(M.fx(mk)) + '</b>' : 'Not built yet'}${mk < 5 ? ' · Mark ' + ['I', 'II', 'III', 'IV', 'V'][mk] + ': <b>' + esc(M.fx(mk + 1)) + '</b>' : ' · <b>MAX</b>'}</p>` }); }
      h += '</div>';
    } else if (tab === 'rec') {
      h += `<div class="dh-sub">Repair kits wait in the locker and are used by themselves when the hull drops below 30% (up to ${dhKitCap()} a level).</div>
        <div class="dh-li"><div class="tx"><h3>Use kits by themselves</h3><p>Turn off to save them.</p></div><button class="u-btn ${C.auto ? 'pri' : ''}" data-a="auto">${C.auto ? 'On' : 'Off'}</button></div><div class="dh-rcs">`;
      for (const k in DH_KIT) h += dhuRcpCard(DH_RBYID['kit_' + k]);
      h += '</div>';
    } else if (tab === 'bon') {
      h += `<div class="dh-sub">Bottled road bonuses. Load one and it starts the next level, and every level after while you have them (${dhCanCap()} at once).</div><div class="dh-rcs">`;
      for (const k in DH_CAN) { const rc = DH_RBYID['can_' + k], on = !!C.arm[k];
        h += dhuRcpCard(rc, { p: `<p>${esc(rc.d)}</p><div class="row"><button class="u-btn ${on ? 'pri' : ''}" data-a="arm" data-k="${k}">${on ? 'Loaded' : 'Load'}</button></div>` }); }
      h += '</div>';
    } else if (tab === 'eq') {
      h += `<div class="dh-sub">Deck equipment found nowhere else. It goes on the first free spot (or into storage) and upgrades with gears like any piece.</div><div class="dh-rcs">${DH_CEQ.map(c => dhuRcpCard(DH_RBYID['eq_' + c.q.id])).join('')}</div>`;
    } else if (tab === 'cos') {
      h += `<div class="dh-sub">Looks you can only make here. They join the paint shop.</div><div class="dh-rcs">${DH_CCOS.map(c => dhuRcpCard(DH_RBYID['cos_' + c.id], { ico: `<span class="chip" style="background:${c.v}"></span>` })).join('')}</div>`;
    } else {
      const next = DH_BP.find(x => !C.bp[x.id]), n = dhMatN('bp');
      h += `<div class="dh-li"><div class="tx"><h3>Restore a blueprint</h3><p>Four Damaged Equipment Blueprints make a whole one${next ? ': next is the <b>' + esc(next.n) + '</b>' : ''}. You have ${fmt(n)}.</p></div>
        <button class="u-btn ${n >= 4 && next ? 'pri' : 'off'}" data-a="rest" ${n >= 4 && next ? '' : 'disabled'}>${next ? 'Restore' : 'All found'}</button></div><div class="dh-list">`;
      for (const b of DH_BP) { const got = !!C.bp[b.id];
        h += `<div class="dh-li bp${got ? '' : ' lock'}" style="--rc:${dhRarC(b.rar)}">${dhMatIco('bpfull', 34)}<div class="tx"><h3>${esc(b.n)}</h3><p>Unlocks: ${esc(b.d)}</p></div><span class="dh-tag ${got ? 'own' : ''}">${got ? 'FOUND' : 'NOT FOUND'}</span></div>`; }
      h += `</div><div class="dh-sub">${esc(DH_BP_SRC)}.</div>`;
    }
    body.innerHTML = h;
    body.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; e.stopPropagation(); const card = b.closest('.dh-rc');
      if (b.dataset.a === 'auto') { C.auto = !C.auto; dhSave(); dhSfx('ui'); return dhuCraft(tab); }
      if (b.dataset.a === 'arm') { const k = b.dataset.k; if (C.arm[k]) delete C.arm[k]; else { if (!(C.can[k] > 0)) { dhSfx('no'); return dhuToast('Craft a canister first', 'lock'); } if (Object.keys(C.arm).length >= dhCanCap()) { dhSfx('no'); return dhuToast(`Only ${dhCanCap()} can be loaded at once (a better Supply Locker holds more)`, 'lock'); } C.arm[k] = 1; } dhSave(); dhSfx('ui'); return dhuCraft(tab); }
      if (b.dataset.a === 'rest') { const x = dhBpRestore(); if (x) { dhCraftSfx(true); dhuBanner(x.n.toUpperCase(), 'Blueprint restored', 'reg'); } return dhuCraft(tab); }
      if (card && (b.dataset.a === 'mk' || b.dataset.a === 'mk5')) dhuDoCraft(card.dataset.r, b.dataset.a === 'mk5' ? 5 : 1, card);
    };
  }
  // the workshop's tile shows a badge while a module's next mark can be built
  const dhuCraftReady = () => { const d = dhS(); if (!d || !d.craft) return false; return DH_MOD.some(M => { const mk = dhMod(M.id); return mk < 5 && !dhRcpWhy(DH_RBYID['mod_' + M.id + '_' + (mk + 1)]); }); };
  function dhuCraftOpen() { dhuCraft(); }
  // the first garage visit after this update: parts for the road already driven (shown once)
  function dhuCraftCatchUp() {
    const up = dhCraftCatchUp(); if (!up) return;
    setTimeout(() => dhuToast('The workshop is open! Parts for your journey so far: ' + dhMatTxt(up.mats, true) + (up.bps.length ? ' and ' + up.bps.length + ' blueprint' + (up.bps.length > 1 ? 's' : '') : ''), 'gear'), 1400);
  }
  // the crafting itself: a short forge animation, then the item
  function dhuDoCraft(id, n, card) {
    const rc = DH_RBYID[id]; if (dhRcpWhy(rc, n)) { dhSfx('no'); return; }
    const res = dhCraft(id, n); if (!res) { dhSfx('no'); return; }
    dhCraftSfx(rc.rar === 'epic' || rc.rar === 'legendary'); dhBuzz(25); dhuRefreshG();
    const f = document.createElement('div'); f.className = 'dh-forge'; f.style.setProperty('--rc', dhRarC(rc.rar));
    f.innerHTML = `<div><i></i>${Array.from({ length: 10 }, (_, i) => `<s style="--a:${i * 36}deg"></s>`).join('')}<b>${esc(rc.n)}${n > 1 ? ' ×' + n : ''}</b><small>${DH_RAR[rc.rar].n.toUpperCase()} · CRAFTED</small></div>`;
    DHU.el.appendChild(f); setTimeout(() => f.remove(), 1500);
    if (res.it) setTimeout(() => dhuToast(res.it.on ? rc.n + ' is on the deck' : rc.n + ' is in storage (the deck is full)', 'grid'), 900);
    if (rc.kind === 'cos') setTimeout(() => dhuToast(rc.n + ' is in the paint shop', 'shirt'), 900);
    dhuCraft(DHU.cTab);
  }
  function dhCraftSfx(big) {
    try { const out = dhOut(); if (!out) return; const t = AU.ctx.currentTime + .01;
      for (let i = 0; i < 3; i++) { auRing(1200 + i * 90, [[1, 1], [2.7, .5], [5.4, .25]], .35, .08, out, t + i * .14); auNoise(.05, .06, 'highpass', 3000, 3000, out, t + i * .14, 1, false, .002); }
      auTone('triangle', 520, 780, .25, .07, out, t + .45, .01); if (big) [0, 4, 7, 12].forEach((s, i) => auRing(660 * Math.pow(2, s / 12), [[1, 1], [2, .4]], .5, .07, out, t + .55 + i * .08));
    } catch (e) {}
  }

  /* ---------- the inventory (a garage room) ---------- */
  const DHU_IT = [['all', 'All'], ['gears', 'Gears'], ['mat', 'Materials'], ['comp', 'Components'], ['bp', 'Blueprints'], ['rec', 'Recovery'], ['bon', 'Bonuses'], ['cos', 'Cosmetics'], ['col', 'Collectibles']];
  // every entry: { cat, n, rar, q (quantity), d, src, ico, x (an extra control) }
  function dhInvList() {
    const d = dhS(), C = d.craft, L = [];
    L.push({ cat: 'gears', n: 'Gears', rar: 'common', q: d.gears, d: 'Dead Highway money: equipment, upgrades, expansions and crafting.', src: 'Zombies, supply stations, level and region rewards, achievements', ico: IC('gear'), gold: 1 });
    for (const m of DH_MAT) L.push({ cat: m.cat, n: m.n, rar: m.rar, q: dhMatN(m.id), d: m.d, src: m.src, ico: dhMatIco(m.id, 34) });
    for (const b of DH_BP) L.push({ cat: 'bp', n: b.n, rar: b.rar, q: C.bp[b.id] ? 1 : 0, d: 'Unlocks: ' + b.d + '.', src: DH_BP_SRC, ico: dhMatIco('bpfull', 34) });
    for (const k in DH_KIT) L.push({ cat: 'rec', n: DH_KIT[k].n, rar: DH_KIT[k].rar, q: C.kits[k], d: DH_KIT[k].d + ' Used by itself when the hull drops below 30%.', src: 'Crafted in the workshop', ico: dhMatIco('kit', 34, k === 'hkit' ? '#3a8ae8' : '#5ab84a'), x: 'auto' });
    for (const k in DH_CAN) L.push({ cat: 'bon', n: DH_BON[k].n + ' Canister', rar: DH_CAN[k].rar, q: C.can[k] || 0, d: DH_BON[k].d + ' for ' + DH_BON[k].t + 's.', src: 'Crafted in the workshop', ico: dhMatIco('can', 34, DH_BON[k].c), x: 'arm', k });
    for (const [cat, nm] of DH_CCATS) { const all = DH_COS.filter(c => c.cat === cat), own = all.filter(c => d.cown[c.id]).length;
      L.push({ cat: 'cos', n: nm, rar: own >= all.length ? 'legendary' : own > all.length / 2 ? 'rare' : 'common', q: own, of: all.length, d: `${own} of ${all.length} owned. Wear them in the paint shop.`, src: 'Milestones, achievements, supply stations, regions, the workshop and gears', ico: IC('shirt'), x: 'paint' }); }
    for (const g of DH_REG) L.push({ cat: 'col', n: DH_KEEP[g.id], rar: DH_RO[Math.min(4, Math.floor(g.i / 3))], q: C.keep[g.id] ? 1 : 0, d: 'A keepsake from ' + g.n + '.', src: 'Reach ' + g.n + ' (level ' + g.L0 + ')', ico: dhMatIco('keep', 34, g.c) });
    return L;
  }
  function dhuInv(cat) {
    cat = cat || DHU.iCat || 'all'; DHU.iCat = cat; dhuTabs(DHU_IT, cat, dhuInv);
    const C = dhC(), body = dhuE('dhBody'), so = DHU.iSort || 'rar', own = DHU.iOwn !== false;
    let L = dhInvList().filter(e => cat === 'all' ? true : e.cat === cat || (cat === 'mat' && e.cat === 'mat')); if (own) L = L.filter(e => e.q > 0);
    const cmp = { rar: (a, b) => dhRi(b.rar) - dhRi(a.rar) || b.q - a.q, qty: (a, b) => b.q - a.q, name: (a, b) => a.n.localeCompare(b.n) }[so]; L.sort(cmp);
    body.innerHTML = `<div class="dh-isort"><span>Sort</span>${[['rar', 'Rarity'], ['qty', 'Amount'], ['name', 'Name']].map(([k, n]) => `<button class="${so === k ? 'on' : ''}" data-s="${k}">${n}</button>`).join('')}<button class="own ${own ? 'on' : ''}" data-o="1">${own ? 'Owned only' : 'Show all'}</button></div>
      ${L.length ? `<div class="dh-inv">${L.map(e => `<div class="dh-ii${e.q ? '' : ' none'}" style="--rc:${e.gold ? '#ffc531' : dhRarC(e.rar)}"><span class="ico">${e.ico}</span><div class="tx"><h3>${esc(e.n)}</h3><small>${e.gold ? 'CURRENCY' : (e.cat === 'cos' ? 'COSMETICS' : DH_RAR[e.rar].n.toUpperCase())}</small><p>${esc(e.d)}</p><p class="src">${IC('pin')}${esc(e.src)}</p>
        ${e.x === 'auto' ? `<button class="u-btn sm ${C.auto ? 'pri' : ''}" data-x="auto">Use by itself: ${C.auto ? 'On' : 'Off'}</button>` : e.x === 'arm' ? `<button class="u-btn sm ${C.arm[e.k] ? 'pri' : ''}" data-x="arm" data-k="${e.k}">${C.arm[e.k] ? 'Loaded for the next level' : 'Load'}</button>` : e.x === 'paint' ? `<button class="u-btn sm" data-x="paint">Paint shop</button>` : ''}</div>
        <b class="q">${e.of ? e.q + '/' + e.of : e.cat === 'bp' || e.cat === 'col' ? (e.q ? '✓' : '–') : fmt(e.q)}</b></div>`).join('')}</div>` : `<div class="dh-sub" style="padding:20px 0">Nothing here yet. ${cat === 'rec' || cat === 'bon' ? 'Make some in the workshop.' : 'Drive on: parts turn up at supply stations, in crates and as rewards.'}</div>`}`;
    body.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); dhSfx('ui');
      if (b.dataset.s) { DHU.iSort = b.dataset.s; return dhuInv(cat); }
      if (b.dataset.o) { DHU.iOwn = !own; return dhuInv(cat); }
      if (b.dataset.x === 'auto') { C.auto = !C.auto; dhSave(); return dhuInv(cat); }
      if (b.dataset.x === 'arm') { const k = b.dataset.k; if (C.arm[k]) delete C.arm[k]; else if (Object.keys(C.arm).length >= dhCanCap()) return dhuToast(`Only ${dhCanCap()} can be loaded at once`, 'lock'); else C.arm[k] = 1; dhSave(); return dhuInv(cat); }
      if (b.dataset.x === 'paint') { dhuClose(); dhuOpen('paint'); }
    };
  }

  const DH_CRCSS = `.dh-grid.g4{grid-template-columns:repeat(4,1fr)!important;gap:7px!important}.dh-grid.g4 .dh-tile{font-size:13.5px!important;padding:5px 2px 7px!important;letter-spacing:-.2px}.dh-grid.g4 .dh-tile .ic3{width:42px;height:42px}
.dh-tile[data-c=o]{background:linear-gradient(180deg,#f0a04a 0%,#cc7022 50%,#9e5218 100%)!important}.dh-tile[data-c=k]{background:linear-gradient(180deg,#9a8a6a 0%,#76664a 50%,#584a34 100%)!important}
.dh-end .ln.parts span:last-child{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}.dh-end .ln.parts i{font-style:normal;display:inline-flex;align-items:center;gap:2px}
.dh-mstrip{display:flex;gap:5px;overflow-x:auto;padding:2px 0 8px;margin-bottom:4px;scrollbar-width:none}.dh-mstrip::-webkit-scrollbar{display:none}
.dh-mstrip span{flex:0 0 auto;display:flex;align-items:center;gap:3px;padding:3px 7px 3px 4px;border-radius:10px;background:#1c2028;border:2px solid var(--rc);font:800 12px/1 var(--u-fb);color:#fff}.dh-mstrip span.none{opacity:.38}
.dh-rcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:9px}
.dh-rc{background:linear-gradient(180deg,#30364a,#232733);border:2px solid #0e1014;border-left:6px solid var(--rc);border-radius:14px;padding:9px 10px;box-shadow:0 4px 0 #0e1014;display:flex;flex-direction:column;gap:6px}
.dh-rc.lock{filter:saturate(.5)}.dh-rc .hd{display:flex;align-items:center;gap:8px}.dh-rc .ico{width:44px;height:44px;flex:0 0 44px;display:flex;align-items:center;justify-content:center;background:#1a1d24;border-radius:10px;overflow:hidden}
.dh-rc .ico img{width:100%;height:100%;object-fit:contain}.dh-rc .ico .chip{width:34px;height:34px;border-radius:50%;border:2px solid #0e1014;display:block}
.dh-rc .tt{flex:1;min-width:0}.dh-rc h3{margin:0;font:400 16px/1.1 var(--u-fh);color:#fff}.dh-rc small{font:800 10px/1 var(--u-fb);color:var(--rc);letter-spacing:.4px}
.dh-rc p{margin:0;font:600 12px/1.35 var(--u-fb);color:#c8d0dc}.dh-rc p.fx b{color:#9bff5a}.dh-rc .row{display:flex;gap:6px}.dh-rc .row .u-btn{flex:1}
.dh-need{display:flex;flex-wrap:wrap;gap:4px}.dh-need span{display:flex;align-items:center;gap:3px;padding:2px 6px 2px 3px;border-radius:8px;background:#1a1d24;font:800 11px/1 var(--u-fb);color:#fff}
.dh-need em{font-style:normal;color:#aab4c2;font-weight:700}.dh-need .ok b{color:#9bff5a}.dh-need .no b{color:#ff7a6a}.dh-need .g.no{color:#ff7a6a}.dh-need .g{padding:3px 7px}
.dh-li.bp{border-left:5px solid var(--rc)}.dh-li.bp.lock{opacity:.6}.dh-li.bp .dh-mi{flex:0 0 34px}
.dh-isort{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-bottom:8px;font:800 12px/1 var(--u-fb);color:#aab4c2}
.dh-isort button{border:2px solid #0e1014;border-radius:9px;background:#2a303d;color:#dfe4ec;font:800 12px/1 var(--u-fb);padding:6px 9px;cursor:pointer}.dh-isort button.on{background:#ffb347;color:#1a1206}.dh-isort .own{margin-left:auto}
.dh-inv{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:7px}
.dh-ii{display:flex;gap:8px;align-items:flex-start;background:#262b36;border:2px solid #0e1014;border-left:5px solid var(--rc);border-radius:12px;padding:8px}.dh-ii.none{opacity:.5}
.dh-ii .ico{width:38px;height:38px;flex:0 0 38px;display:flex;align-items:center;justify-content:center;background:#1a1d24;border-radius:9px;color:#ffc531;font-size:24px}
.dh-ii .tx{flex:1;min-width:0}.dh-ii h3{margin:0;font:400 15px/1.1 var(--u-fh);color:#fff}.dh-ii small{font:800 10px/1 var(--u-fb);color:var(--rc)}.dh-ii p{margin:3px 0 0;font:600 11.5px/1.3 var(--u-fb);color:#c8d0dc}
.dh-ii p.src{color:#8a96a8;display:flex;gap:3px;align-items:flex-start}.dh-ii p.src svg{flex:0 0 12px;width:12px;height:12px;margin-top:1px}.dh-ii .q{font:400 18px/1 var(--u-fh);color:#fff;-webkit-text-stroke:2px #0e1014;paint-order:stroke fill;min-width:34px;text-align:right}
.dh-ii .u-btn.sm{margin-top:6px;padding:5px 9px;font-size:12px;min-height:0}
.dh-forge{position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(8,10,14,.55);pointer-events:none;animation:dhfF 1.5s ease forwards}
.dh-forge>div{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;animation:dhfP .5s cubic-bezier(.2,1.6,.4,1)}
.dh-forge i{width:96px;height:96px;border-radius:50%;background:radial-gradient(circle,#fff 0,var(--rc) 35%,transparent 70%);animation:dhfG .9s ease-out}
.dh-forge s{position:absolute;left:50%;top:48px;width:6px;height:6px;margin:-3px;border-radius:50%;background:#ffd04a;box-shadow:0 0 6px #ffb020;animation:dhfS .8s ease-out forwards;transform:rotate(var(--a)) translateY(0)}
.dh-forge b{font:400 24px/1.1 var(--u-fh);color:#fff;-webkit-text-stroke:4px #0e1014;paint-order:stroke fill;text-align:center;max-width:86vw}.dh-forge small{font:800 12px/1 var(--u-fb);color:var(--rc);-webkit-text-stroke:0;letter-spacing:1px}
@keyframes dhfF{0%,70%{opacity:1}100%{opacity:0}}@keyframes dhfP{0%{transform:scale(.4)}100%{transform:scale(1)}}@keyframes dhfG{0%{transform:scale(.2);opacity:1}100%{transform:scale(1.4);opacity:.6}}
@keyframes dhfS{0%{transform:rotate(var(--a)) translateY(0);opacity:1}100%{transform:rotate(var(--a)) translateY(-90px);opacity:0}}`;
  function dhCraftCss() { if (document.getElementById('dhCrCss')) return; const s = document.createElement('style'); s.id = 'dhCrCss'; s.textContent = DH_CRCSS; document.head.appendChild(s); }
  try { dhCraftCss(); } catch (e) {}
  try { if (GAME.test && GAME.test.dh) GAME.test.dh.craft = { C: () => dhC(), give: m => dhMatAdd(m), make: (id, n) => dhCraft(id, n), bp: () => dhBpGive(), why: (id, n) => dhRcpWhy(DH_RBYID[id], n), rcp: () => DH_RCP.map(r => r.id), stat: () => dhStat(), kitStep: () => dhCraftStep(DH.run) }; } catch (e) {}
