  /* ================= DEAD HIGHWAY: the wide world (expansion phase 2) =================
     Regions and the world map, the weather, and the day and night.
     - 15 regions of 10 levels each (Final Horizon: level 141 on, with no end). Each has its own places along the road
       (a level's stretches of road are drawn from the region's own list, in the region's own colours), its own weather
       habits, the supply stations it is known for, its own ambient sound, a reward for discovering it and a bigger one
       (gears and a cosmetic only it gives) for clearing all its levels. The map shows them all; any region you have
       reached can be driven again.
     - The weather changes as you drive (clear, overcast, rain, thunderstorm, snowstorm, dust storm, heavy fog, and now
       and then a rare blazing sunset), easing from one to the next. Rain wets the road and leaves puddles, snow settles
       on the roadside and frosts the fortress, storms flash and rumble.
     - The day: a clock that only runs while you drive (a whole day in 12 minutes of road): dawn, sunrise, early morning,
       midday, afternoon, sunset, evening and midnight. At night the headlights reach further, the deck lights and the
       roadside lamps come on (a few of them flicker). Winter days are short and summer days long (the real season).
     - "Full weather effects" (settings) can be turned off for slower devices: fewer particles, no rain streaks,
       puddles, cloud shadows or lightning bolts. The game's Low graphics setting does the same.
     Crafting materials, survivors, golden zombies and region bosses come with their own phases: nothing here offers them. */

  /* ---------- the weathers ---------- */
  // sky: the colour it pulls the sky toward (k: how far); light: daylight left; fog: how far you can see; cloud: cloud
  // cover (sky and the shadows on the ground); star: how many stars show at night; p: its particles
  const DH_WXT = {
    clear: { n: 'Clear', sky: null, k: 0, light: 1, fog: 1, cloud: .2, star: 1, dens: .55 },
    over: { n: 'Overcast', sky: '#868a92', k: .55, light: .8, fog: .85, cloud: .75, star: .15, dens: .55 },
    rain: { n: 'Rain', sky: '#5e6674', k: .62, light: .7, fog: .72, cloud: .6, star: 0, p: 'rain', dens: .9, wet: 1 },
    storm: { n: 'Thunderstorm', sky: '#3c424e', k: .76, light: .56, fog: .62, cloud: .85, star: 0, p: 'storm', dens: 1, wet: 1, bolt: 1 },
    snow: { n: 'Snowstorm', sky: '#c4ccd8', k: .5, light: .9, fog: .6, cloud: .55, star: .1, p: 'snow', dens: 1, snow: 1 },
    dust: { n: 'Dust Storm', sky: '#d08a4c', k: .62, light: .82, fog: .42, cloud: 0, star: .1, p: 'dust', dens: 1 },
    fog: { n: 'Heavy Fog', sky: '#aeb2aa', k: .64, light: .84, fog: .34, cloud: 0, star: 0, p: 'fog', dens: .8 },
    sunset: { n: 'Blazing Sunset', sky: '#ff8a4a', k: .5, zen: '#6a3a8a', light: .92, fog: .95, cloud: .3, star: .3, dens: .55, warm: 1 },
  };
  const DH_WXK = Object.keys(DH_WXT);
  // little pictures for the weathers and the time of day (HUD chip, the map)
  const DH_WXIC = {
    clear: '<circle cx="12" cy="12" r="5" fill="#ffd23f" stroke="#14161c" stroke-width="1.4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" stroke="#ffd23f" stroke-width="2" stroke-linecap="round"/>',
    moon: '<path d="M15.5 3.5A8.5 8.5 0 1 0 20.5 17 7 7 0 0 1 15.5 3.5z" fill="#e8ecf8" stroke="#14161c" stroke-width="1.4"/>',
    over: '<path d="M6.5 18h11a4 4 0 0 0 .4-8 6 6 0 0 0-11.6 1.4A3.4 3.4 0 0 0 6.5 18z" fill="#b8bec8" stroke="#14161c" stroke-width="1.4"/>',
    rain: '<path d="M6.5 14h11a4 4 0 0 0 .4-8 6 6 0 0 0-11.6 1.4A3.4 3.4 0 0 0 6.5 14z" fill="#8a96a8" stroke="#14161c" stroke-width="1.4"/><path d="M8 16.5l-1 3M12 16.5l-1 3M16 16.5l-1 3" stroke="#6ab8ff" stroke-width="2" stroke-linecap="round"/>',
    storm: '<path d="M6.5 13h11a4 4 0 0 0 .4-8 6 6 0 0 0-11.6 1.4A3.4 3.4 0 0 0 6.5 13z" fill="#5a6474" stroke="#14161c" stroke-width="1.4"/><path d="M13 12.5l-3.5 5h3l-1.5 5 5-6.5h-3l1.5-3.5z" fill="#ffd23f" stroke="#14161c" stroke-width="1.1" stroke-linejoin="round"/>',
    snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" stroke="#e8f4ff" stroke-width="2.2" stroke-linecap="round"/><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" stroke="#14161c" stroke-width=".6" stroke-linecap="round" opacity=".5"/>',
    dust: '<path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5M3 12.5h16a2.5 2.5 0 1 1-2.5 2.5M3 17h9" stroke="#e8a05a" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    fog: '<path d="M4 7h16M2.5 11.5h19M4 16h16M6.5 20.5h11" stroke="#c8ccd2" stroke-width="2.2" stroke-linecap="round"/>',
    sunset: '<path d="M4 17a8 8 0 0 1 16 0z" fill="#ff8a3d" stroke="#14161c" stroke-width="1.4"/><path d="M2 20.5h20" stroke="#a85ae8" stroke-width="2.2" stroke-linecap="round"/><path d="M12 3.5v3M5.5 6.5l1.8 1.8M18.5 6.5l-1.8 1.8" stroke="#ffb03a" stroke-width="2" stroke-linecap="round"/>',
  };
  const dhWxIco = (k, s) => `<svg viewBox="0 0 24 24" width="${s || 18}" height="${s || 18}" aria-hidden="true">${DH_WXIC[k] || DH_WXIC.clear}</svg>`;

  /* ---------- the regions ---------- */
  // look: the places a level's road is made of, [the place it is built like, its name, its colours and props];
  // wx: how often each weather comes; sup: the supply stations it has more (or fewer) of; snd: its ambient sound;
  // art: what the map draws on its land; cos: what clearing it gives (only it gives these)
  const DH_REG = [
    { id: 'interstate', n: 'Broken Interstate', th: 'The starting highway', c: '#9a9488', art: ['car', 'bush', 'car'], snd: 'wind', cos: ['flag_interstate'], ach: 'Interstate Survivor',
      look: [['ind', 'Broken Interstate', { sky: '#9a968c', fog: '#8c887e' }], ['ruins', 'Interstate Overgrowth', {}]],
      wx: { clear: 5, over: 3, rain: 2, fog: 1, storm: .5, sunset: .5 }, sup: { gas: 2, rest: 1.5 } },
    { id: 'rust', n: 'Rust County', th: 'Industrial wasteland', c: '#a8643a', art: ['factory', 'tank', 'factory'], snd: 'metal', cos: ['paint_rustco'], ach: 'Rust Belt Roller',
      look: [['ind', 'Rust County Mills', { sky: '#a08268', fog: '#94765e', ground: '#6a4c36', wall: '#8a5e40', road: '#4e4038' }], ['rail', 'Rust County Rail Yard', { sky: '#ac8c6c', fog: '#9c7e62', ground: '#6a5038' }]],
      wx: { over: 4, clear: 3, dust: 2, rain: 2, storm: .6, sunset: .4 }, sup: { scrap: 3, ware: 2 } },
    { id: 'dust', n: 'Dust Valley', th: 'Desert roads', c: '#d8a86a', art: ['dune', 'cactus', 'dune'], snd: 'desert', cos: ['paint_dune'], ach: 'Dust Devil',
      look: [['desert', 'Dust Valley', {}], ['mount', 'Red Rock Canyon', { sky: '#e4b88a', fog: '#d8a878', ground: '#b07a4a', road: '#6a5444', wall: '#a8805a', veg: 'cactus', wx: 'dust', light: 1.1, props: { cliff: 4, rock: 4, car: 2, sign: 2, bones: 2 } }]],
      wx: { clear: 5, dust: 4, sunset: 1.2, over: .6 }, sup: { gas: 2.5, farm: .4, rest: 1.5 } },
    { id: 'pine', n: 'Pinewood Ruins', th: 'Overgrown forest', c: '#4f7a48', art: ['pine', 'pine', 'cabin', 'pine'], snd: 'forest', cos: ['flag_pine'], ach: 'Timberline Terror',
      look: [['forest', 'Pinewood Ruins', {}], ['ruins', 'Mossy Townships', { veg: 'pine', props: { tower: 2, pine: 5, car: 3, cabin: 1, sign: 1 } }]],
      wx: { rain: 4, fog: 3, clear: 3, over: 2, storm: 1 }, sup: { farm: 3, rest: 2 } },
    { id: 'frost', n: 'Frostline', th: 'Frozen interstate', c: '#d8e4f0', art: ['snowpine', 'peak', 'snowpine'], snd: 'ice', cos: ['nl_ice'], ach: 'Frozen Frontier',
      look: [['frozen', 'Frostline', {}], ['mount', 'Frostline Pass', { sky: '#c8d4e2', fog: '#b6c4d4', ground: '#e4ebf2', wall: '#a8b2bc', veg: 'snowpine', wx: 'snow', props: { cliff: 4, snowpine: 4, car: 2, sign: 2, rock: 2 } }]],
      wx: { snow: 6, over: 2, fog: 2, clear: 1.5 }, sup: { rest: 2, shop: 2 } },
    { id: 'iron', n: 'Iron District', th: 'Abandoned factories', c: '#6a6e78', art: ['factory', 'tower', 'factory'], snd: 'metal', cos: ['paint_iron'], ach: 'Industrial Legend',
      look: [['ind', 'Iron District', { sky: '#74747a', fog: '#68686e', ground: '#46464a', road: '#36373c', wall: '#6a6c72', light: .9, props: { factory: 5, tank: 3, pylon: 3, car: 3, sign: 1 } }], ['metro', 'Foundry Row', { sky: '#7a7470', fog: '#6a6460', ground: '#4a4440' }]],
      wx: { over: 4, rain: 3, storm: 1.2, fog: 1.2, clear: 1.5 }, sup: { ware: 3, cons: 2, scrap: 1.5 } },
    { id: 'hollow', n: 'Hollow City', th: 'Destroyed city outskirts', c: '#8a8690', art: ['tower', 'tower', 'tower'], snd: 'city', cos: ['flag_hollow'], ach: 'Hollow Victory',
      look: [['metro', 'Hollow City', {}], ['ruins', 'Collapsed Suburbs', { sky: '#9a9a8e', fog: '#888a7e', ground: '#55604a' }]],
      wx: { over: 3, fog: 2, rain: 2, clear: 2, storm: .6 }, sup: { mart: 3, hosp: 2 } },
    { id: 'black', n: 'Blackstone Pass', th: 'Mountain roads', c: '#4e4c4a', art: ['peak', 'peak', 'pine'], snd: 'wind', cos: ['paint_basalt'], ach: 'Pass Master',
      look: [['mount', 'Blackstone Pass', { sky: '#8a929c', fog: '#7a838e', ground: '#44423e', road: '#3c3e42', wall: '#6a6864', props: { cliff: 5, pine: 2, car: 2, sign: 2, rock: 4 } }], ['tunnel', 'Blackstone Tunnel', {}]],
      wx: { fog: 3, rain: 2, snow: 2, storm: 2, over: 2, clear: 1 }, sup: { shop: 1.5, cons: 2 } },
    { id: 'tunnels', n: 'Forgotten Tunnels', th: 'Underground highways', c: '#3a3c44', art: ['tunnel', 'peak', 'tunnel'], snd: 'drip', cos: ['nl_sodium'], ach: 'Tunnel Rat',
      look: [['tunnel', 'Forgotten Tunnels', {}], ['ind', 'Tunnel Works', { sky: '#7a7870', fog: '#6a685e', ground: '#4a4840', light: .85 }]],
      wx: { over: 3, fog: 3, rain: 2, clear: 1 }, sup: { vault: 4, ware: 1.5 } },
    { id: 'coast', n: 'Flooded Coast', th: 'Abandoned coastal roads', c: '#4a7a92', art: ['wave', 'wave', 'boat'], snd: 'coast', cos: ['paint_tide'], ach: 'Tide Breaker',
      look: [['storm', 'Flooded Coast', { sky: '#7a8c9c', fog: '#6e8090', ground: '#4a5a52', road: '#34383e', light: .8 }], ['fogland', 'Drowned Boardwalks', { sky: '#a0aeb6', fog: '#96a4ac', ground: '#5a6a64', fogK: .7 }]],
      wx: { rain: 5, storm: 3, fog: 3, over: 2, clear: 1 }, sup: { mart: 2, rails: .4, hosp: 1.5 } },
    { id: 'ash', n: 'Ashlands', th: 'Dark volcanic scenery', c: '#5a3a32', art: ['volcano', 'rock', 'volcano'], snd: 'ash', cos: ['nl_ember'], ach: 'Fire Walker',
      look: [['metro', 'Ashlands', { sky: '#6a4a40', fog: '#5a3e36', ground: '#2e2826', road: '#2a2828', wall: '#5a4a44', light: .8, veg: 'dead', wx: 'ash' }], ['desert', 'Cinder Flats', { sky: '#7a5444', fog: '#6a463a', ground: '#3a302c', road: '#34302e', wall: '#6a5048', veg: 'dead', wx: 'ash', light: .85, props: { mesa: 3, car: 3, sign: 1, bones: 3, shack: 1 } }]],
      wx: { over: 4, clear: 2, dust: 2, storm: 1 }, wxAs: { dust: { n: 'Ash Storm', sky: '#6e5e58', p: 'ash' } }, sup: { lab: 3, vault: 2 } },
    { id: 'plains', n: 'Silent Plains', th: 'Empty rural highways', c: '#b8aa5a', art: ['grass', 'barn', 'grass'], snd: 'plains', cos: ['flag_wheat'], ach: 'Silent Witness',
      look: [['fogland', 'Silent Plains', { sky: '#c8c6a8', fog: '#bcb898', ground: '#8a8a4e', road: '#56544a', wall: '#9a9478', veg: 'scrub', wx: 'pollen', fogK: 1, light: 1.05, props: { shack: 2, car: 2, sign: 2, pylon: 3 } }], ['desert', 'Golden Fields', { sky: '#d8c89a', fog: '#ccbc8c', ground: '#a89a52', road: '#5e5848', wall: '#a8a080', veg: 'scrub', wx: 'pollen', props: { shack: 2, car: 2, sign: 2, bones: 1 } }]],
      wx: { clear: 5, sunset: 2, storm: 1.5, over: 2, rain: 1 }, sup: { farm: 4, gas: 2 } },
    { id: 'deadwater', n: 'Deadwater', th: 'Swamp and flooded land', c: '#4a6a3a', art: ['reed', 'wave', 'reed'], snd: 'swamp', cos: ['nl_toxic'], ach: 'Swamp Thing',
      look: [['fogland', 'Deadwater', { sky: '#7e8a72', fog: '#727e66', ground: '#3a4a30', road: '#3a3e36', veg: 'dead' }], ['storm', 'Sunken Bayou', { sky: '#5a6656', fog: '#4e5a4a', ground: '#34442c', veg: 'jungle', light: .75 }]],
      wx: { fog: 5, rain: 3, storm: 2, over: 2, clear: .8 }, sup: { hosp: 2, lab: 2 } },
    { id: 'frontier', n: 'Lost Frontier', th: 'Remote abandoned settlements', c: '#a86a4a', art: ['cabin', 'dune', 'peak'], snd: 'desert', cos: ['paint_frontier'], ach: 'Frontier Legend',
      look: [['desert', 'Lost Frontier', { sky: '#d4a890', fog: '#c49a82', ground: '#9a7454', props: { mesa: 3, car: 2, sign: 2, bones: 2, shack: 3 } }], ['rail', 'Frontier Rail Line', { sky: '#c8b090', fog: '#b8a080' }], ['mount', 'High Frontier', { sky: '#b0b8c0', fog: '#a0a8b0' }]],
      wx: { clear: 3, dust: 3, over: 1.5, snow: 1, sunset: 1.5 }, sup: { rails: 3, rest: 2 } },
    { id: 'horizon', n: 'Final Horizon', th: 'The last road: level 141 and on', c: '#9a6ad8', art: ['star', 'peak', 'star'], snd: 'horizon', cos: ['nl_aurora', 'paint_horizon'], ach: 'Final Horizon',
      look: [['frozen', 'Final Horizon: Frozen Edge', { sky: '#b8c8e8', fog: '#a8b8d8' }], ['desert', 'Final Horizon: Ember Sands', { sky: '#f0a070', fog: '#e09060' }], ['forest', 'Final Horizon: Last Forest', { sky: '#8ab0a0', fog: '#7a9a8e' }],
        ['metro', 'Final Horizon: Dead Capital', { sky: '#8a7a9a', fog: '#7a6a8a' }], ['mount', "Final Horizon: World's End", { sky: '#a0a8c8', fog: '#9098b8' }]],
      wx: { clear: 2, sunset: 2, storm: 2, snow: 1.5, rain: 1.5, dust: 1.2, fog: 1.2, over: 1 }, sup: { lab: 2, vault: 2 } },
  ];
  const DH_RBY = {};
  DH_REG.forEach((g, i) => {
    g.i = i; g.L0 = i * 10 + 1; g.L1 = i === DH_REG.length - 1 ? Infinity : g.L0 + 9; DH_RBY[g.id] = g;
    g.gFind = Math.round((40 + 30 * i) * DH_GK); g.gDone = Math.round(200 * (i + 1) * (1 + i * .15) * DH_GK / 10) * 10;
    // the places, built from the ones the road already knows: their colours and props replaced, their name the region's
    g.envs = g.look.map(([base, n, ov], j) => { const b = dhEnvAny(base); return Object.assign({}, b, ov, { props: ov.props || b.props, n, key: g.id + ':' + j, rg: g.id }); });
  });
  const dhRegOf = L => DH_REG[Math.min(DH_REG.length - 1, Math.floor((Math.max(1, L) - 1) / 10))];
  // a level's first place (the levels of a region take turns starting in each of its places), and the places to come
  function dhRegEnvOf(L) { const g = dhRegOf(L); return g.envs[(Math.max(1, L) - g.L0) % g.envs.length]; }
  const dhRegPool = L => dhRegOf(L).envs;
  // the region's weather k (some regions dress one up: the Ashlands' dust storms are ash)
  const dhxW = (g, k) => Object.assign({}, DH_WXT[k] || DH_WXT.clear, g && g.wxAs && g.wxAs[k]);

  /* ---------- the cosmetics only regions give, and the night-light colours ---------- */
  {
    DH_CCATS.push(['nl', 'Night Lights']);
    const add = (cat, id, n, v, how) => { const c = { cat, id, n, v, how: how || {} }; DH_COS.push(c); DH_CBY[id] = c; };
    // the deck lights that come on after dark (the first is the one every fortress has)
    add('nl', 'nl_work', 'Work Lamps', '#ffe0a0'); add('nl', 'nl_white', 'Floodlight White', '#eef4ff', { g: 300 }); add('nl', 'nl_storm', 'Storm Violet', '#b07aff', { ach: 'wxs_1' });
    add('nl', 'nl_dawn', 'Dawn Rose', '#ff9ab8', { ach: 'dawn_1' }); add('nl', 'nl_night', 'Night Shift Blue', '#6ab8ff', { ach: 'night_2' });
    add('nl', 'nl_ice', 'Glacier Blue', '#9ae0ff', { reg: 'frost' }); add('nl', 'nl_sodium', 'Tunnel Sodium', '#ffa040', { reg: 'tunnels' }); add('nl', 'nl_ember', 'Ember Glow', '#ff5a2a', { reg: 'ash' });
    add('nl', 'nl_toxic', 'Swamp Glow', '#8aff5a', { reg: 'deadwater' }); add('nl', 'nl_aurora', 'Aurora', 'aurora', { reg: 'horizon' });
    // paints and flags from the regions
    add('flag', 'flag_interstate', 'Interstate Shield', '#2a5aa8', { reg: 'interstate' }); add('paint', 'paint_rustco', 'Rust County Copper', '#9a5a30', { reg: 'rust' });
    add('paint', 'paint_dune', 'Dune Tan', '#c8a46a', { reg: 'dust' }); add('flag', 'flag_pine', 'Pine Banner', '#2a5a32', { reg: 'pine' }); add('paint', 'paint_iron', 'Ironworks Grey', '#4a4e56', { reg: 'iron' });
    add('flag', 'flag_hollow', 'City Ruin Flag', '#5a5a62', { reg: 'hollow' }); add('paint', 'paint_basalt', 'Blackstone', '#2e2c2a', { reg: 'black' }); add('paint', 'paint_tide', 'Tidewater Blue', '#2a5a6a', { reg: 'coast' });
    add('flag', 'flag_wheat', 'Harvest Flag', '#d8b84a', { reg: 'plains' }); add('paint', 'paint_frontier', 'Frontier Red', '#8a3a2a', { reg: 'frontier' }); add('paint', 'paint_horizon', 'Horizon Violet', '#5a3a7a', { reg: 'horizon' });
  }

  /* ---------- the save: regions found and cleared, the clock, the weathers seen ---------- */
  function dhRegFix(v) {
    v = dhO(v) ? v : {};
    const o = { seen: {}, done: {}, sup: {}, wx: {}, clock: dhN(v.clock, 0, 24, 9), days: Math.floor(dhN(v.days, 0, 1e9, 0)), nights: Math.floor(dhN(v.nights, 0, 1e9, 0)), dawns: Math.floor(dhN(v.dawns, 0, 1e9, 0)) };
    if (o.clock >= 24) o.clock = 0;
    for (const k of ['seen', 'done']) if (dhO(v[k])) for (const id in v[k]) if (DH_RBY[id]) o[k][id] = 1;
    if (dhO(v.sup)) for (const id in v.sup) if (DH_RBY[id]) o.sup[id] = Math.floor(dhN(v.sup[id], 0, 1e9, 0));
    if (dhO(v.wx)) for (const k in v.wx) if (DH_WXT[k]) o.wx[k] = 1;
    return o;
  }
  // a region is open once the level before it is beaten
  const dhRegOpen = g => dhS().best >= g.L0 - 1;
  function dhRegCleared(g) { const d = dhS(); for (let L = g.L0; L <= g.L0 + 9; L++) if (!d.lr[L]) return false; return true; }
  function dhRegCount(g) { const d = dhS(); let n = 0; for (let L = g.L0; L <= g.L0 + 9; L++) if (d.lr[L]) n++; return n; }
  // rewards: discovering a region (the first time you drive in it, or already have) and clearing every level of it.
  // Each is marked in the save before anything is handed out, so it can only ever be paid once.
  function dhRegFind(g) {
    const d = dhS(); if (d.reg.seen[g.id]) return null;
    d.reg.seen[g.id] = 1; const gx = Math.round(g.gFind * dhCrewK('reg')); dhGearAdd(gx); const mats = dhCraftRegFind(g), crew = dhCrewRegFind(g); return { k: 'seen', g: gx, reg: g, cos: [], mats, crew };
  }
  function dhRegClear(g) {
    const d = dhS(); if (d.reg.done[g.id] || !dhRegCleared(g)) return null;
    d.reg.done[g.id] = 1; const gx = Math.round(g.gDone * dhCrewK('reg')); dhGearAdd(gx); const cos = [];
    for (const id of g.cos) if (DH_CBY[id] && !d.cown[id]) { d.cown[id] = 1; cos.push(DH_CBY[id]); }
    const x = dhCraftRegClear(g); return { k: 'done', g: gx, reg: g, cos, mats: x.mats, bp: x.bp };
  }
  // everything already earned (an older save, or progress made before this update): found, cleared, paid once
  function dhRegCatchUp() {
    const d = dhS(); if (!d) return []; const out = [];
    for (const g of DH_REG) { if (dhRegCount(g)) { const a = dhRegFind(g); if (a) out.push(a); } const b = dhRegClear(g); if (b) out.push(b); }
    if (out.length) { dhAchCheck(); dhSave(); }
    return out;
  }

  /* ---------- the achievements of the wide world ---------- */
  {
    const A = (stat, key, steps, names, gear, txt) => steps.forEach((n, i) => { const a = { id: key + '_' + (i + 1), stat, n: names[i], need: n, g: gear[i], d: txt(n) }; DH_ACH.push(a); DH_ABY[a.id] = a; });
    A('regSeen', 'regs', [2, 5, 10, 15], ['New Horizons', 'Wanderer', 'Wasteland Pioneer', 'World Explorer'], [100, 400, 1500, 5000], n => `Discover ${n} regions of the world map`);
    A('regDone', 'regd', [1, 3, 7, 15], ['Region Cleared', 'Cartographer', 'Highway Collector', 'Master of the Map'], [150, 600, 2000, 8000], n => n === 1 ? 'Complete every level of a region' : `Complete every level of ${n} regions`);
    for (const g of DH_REG) A('rg_' + g.id, 'rg_' + g.id, [1], [g.ach], [150 * (g.i + 1)], () => g.id === 'horizon' ? 'Complete levels 141 to 150 in Final Horizon' : `Complete every level of ${g.n}`);
    A('wxKinds', 'wxk', [4, 8], ['Weather Watcher', 'Every Sky'], [150, 800], n => `Drive through ${n} different kinds of weather`);
    A('wx_storm', 'wxs', [1], ['Storm Traveler'], [100], () => 'Drive through a thunderstorm');
    A('wx_snow', 'wxw', [1], ['Snowblind'], [100], () => 'Drive through a snowstorm');
    A('wx_dust', 'wxd', [1], ['Dust Eater'], [100], () => 'Drive through a dust storm');
    A('wx_fog', 'wxf', [1], ['Fog Walker'], [80], () => 'Drive through heavy fog');
    A('wx_sunset', 'wxg', [1], ['Golden Hour'], [250], () => 'See a rare blazing sunset');
    A('nights', 'night', [1, 10, 50], ['Midnight Driver', 'Night Shift', 'Creature of the Night'], [80, 300, 1200], n => n === 1 ? 'Complete a level at night' : `Complete ${n} levels at night`);
    A('dawns', 'dawn', [1, 10], ['Dawn Patrol', 'Early Riser'], [60, 300], n => n === 1 ? 'Drive through a sunrise' : `Drive through ${n} sunrises`);
    A('days', 'day', [1, 7, 30], ['Sun Chaser', 'A Week on the Road', 'Month of Miles'], [100, 500, 2500], n => `Drive through ${n} whole day${n > 1 ? 's' : ''} and night${n > 1 ? 's' : ''}`);
  }
  function dhStatOf3(k) {
    const d = dhS(); if (!d || !d.reg) return 0; const R = d.reg;
    if (k === 'regSeen') return Object.keys(R.seen).length; if (k === 'regDone') return Object.keys(R.done).length;
    if (k.startsWith('rg_')) return R.done[k.slice(3)] ? 1 : 0;
    if (k === 'wxKinds') return Object.keys(R.wx).length; if (k.startsWith('wx_')) return R.wx[k.slice(3)] ? 1 : 0;
    if (k === 'nights') return R.nights; if (k === 'dawns') return R.dawns; if (k === 'days') return R.days;
    return dhStatOf4(k);
  }
  // the supply stations a region is known for, and the ones collected there
  function dhRegSupW(id) { const r = DH.run, g = r ? dhRegOf(r.L) : null; return g && g.sup && g.sup[id] || 1; }
  function dhRegSupGot(r) { const d = dhS(), g = dhRegOf(r.L); d.reg.sup[g.id] = (d.reg.sup[g.id] || 0) + 1; }

  /* ---------- the clock ---------- */
  const DH_DAY = 720;   // seconds of driving in a whole day
  // sunrise and sunset by the real season
  function dhSun() { let s = 'spring'; try { s = seaB(); } catch (e) {} return s === 'winter' ? [7.2, 17.2] : s === 'summer' ? [5.2, 20.8] : s === 'fall' ? [6.6, 18.4] : [6, 19.5]; }
  const DH_PH = ['Dawn', 'Sunrise', 'Early Morning', 'Midday', 'Afternoon', 'Sunset', 'Evening', 'Midnight'];
  function dhPhase(h) {
    const [sr, ss] = dhSun();
    if (h >= sr - 1.2 && h < sr - .3) return 0; if (h >= sr - .3 && h < sr + 1) return 1; if (h >= sr + 1 && h < 10.5) return 2;
    if (h >= 10.5 && h < 14) return 3; if (h >= 14 && h < ss - 1) return 4; if (h >= ss - 1 && h < ss + .5) return 5; if (h >= ss + .5 && h < 22.5) return 6; return 7;
  }
  // how much day there is (0 night .. 1 day) and how much of the low, coloured light of sunrise and sunset
  function dhDayK(h) {
    const [sr, ss] = dhSun(), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
    const day = sm((h - (sr - .9)) / 1.8) * sm(((ss + .9) - h) / 1.8);
    const tw = Math.max(0, 1 - Math.abs(h - sr) / 1.3) * .85 + Math.max(0, 1 - Math.abs(h - ss) / 1.3);
    return { day, night: 1 - day, tw: Math.min(1, tw), dusk: h > 12 };
  }
  const dhClock = h => { const m = Math.floor(h * 60) % 1440; return (Math.floor(m / 60) % 12 || 12) + ':' + ('' + m % 60).padStart(2, '0') + (m < 720 ? ' AM' : ' PM'); };

  /* ---------- the weather and the sky, every frame ---------- */
  const DHX = { w: 'clear', from: 'clear', k: 1, t: 60, wet: 0, snow: 0, flash: 0, ltT: 6, bolt: 0, paintT: 0, key: '', run: null, nightK: 0, hz: .3, sky: null };
  function dhxFx() { const d = dhS(); let low = false; try { low = seaDens() === 'low'; } catch (e) {} return d && d.set.wfx !== false && !low; }
  // the next weather in this region (the real season leans on it: more snow in winter, more rain in spring, more dust and sun in summer, more fog in fall)
  function dhxPick(g, not) {
    let s = 'spring'; try { s = seaB(); } catch (e) {}
    const W = Object.assign({}, g.wx), m = { winter: { snow: 2.2, rain: .4, dust: .5 }, spring: { rain: 1.5, storm: 1.2 }, summer: { clear: 1.3, dust: 1.3, sunset: 1.3, snow: .3 }, fall: { fog: 1.4, over: 1.3, rain: 1.2 } }[s] || {};
    if (s === 'winter' && !W.snow) W.snow = .8;
    let tot = 0; for (const k in W) { W[k] *= (m[k] || 1) * (k === not ? .25 : 1); tot += W[k]; }
    let x = R() * tot; for (const k in W) { x -= W[k]; if (x <= 0) return k; } return 'clear';
  }
  // a level starts: its region's weather, the discovery of a new region
  function dhRegRunStart(r) {
    const g = dhRegOf(r.L); DHX.run = r; DHX.w = DHX.from = dhxPick(g); DHX.k = 1; DHX.t = rr(50, 110);
    const W = DH_WXT[DHX.w]; DHX.wet = W.wet ? .7 : DHX.wet * .5; DHX.snow = W.snow ? .6 : DHX.snow * .5; DHX.flash = 0;
    const f = dhRegFind(g);
    if (f) { dhAchCheck(); dhSave(); setTimeout(() => { if (DH.run !== r) return; dhuBanner(g.n, 'Region discovered · +' + fmt(f.g) + ' gears', 'env reg'); dhxSfx('find'); dhBuzz(30); }, 2700);
      setTimeout(() => { if (DH.run === r) dhuRoamToast('Keepsake found: ' + DH_KEEP[g.id] + (f.mats ? ' · ' + dhMatTxt(f.mats, true) : ''), 'star'); }, 5400);
      if (f.crew) setTimeout(() => { if (DH.run === r) dhuRoamToast('Survivor spotted: ' + f.crew.n + ' (' + DH_PROF[f.crew.p].n + ') will meet you at the garage', 'star'); }, 9000); }
  }
  // a level is won: night drives, a region cleared (its reward goes on the results card)
  function dhRegLevelDone(L, out) {
    const d = dhS(); if (DHX.nightK > .5) d.reg.nights++;
    const c = dhRegClear(dhRegOf(L)); if (c) { out.reg = c; for (const q of c.cos) out.cos.push(q); setTimeout(() => dhxSfx('find'), 1200); }
  }
  // the scene objects this part adds (made the first time the road is shown)
  function dhxInit() {
    if (DHX.init || !DHW.init) return; DHX.init = true; const sc = DHW.sc;
    DHX.zen = new THREE.Color(); DHX.hor = new THREE.Color(); DHX.tc = new THREE.Color(); DHX.c2 = new THREE.Color(); DHX.sunC = new THREE.Color(); DHX.cloudC = new THREE.Color();
    // the sky: a gradient painted into a small canvas, laid behind the scene with its horizon on the real horizon
    DHX.cv = document.createElement('canvas'); DHX.cv.width = 384; DHX.cv.height = 256; DHX.tex = new THREE.CanvasTexture(DHX.cv); DHX.tex.wrapS = THREE.ClampToEdgeWrapping; DHX.tex.wrapT = THREE.ClampToEdgeWrapping;
    let s = 91; const sr = () => (s = s * 16807 % 2147483647) / 2147483647;
    DHX.stars = Array.from({ length: 140 }, () => [sr() * 384, sr() * 200, sr() < .15 ? 2 : 1, .35 + sr() * .65]);
    DHX.clouds = Array.from({ length: 9 }, (_, i) => ({ x: sr() * 520, y: 40 + sr() * 150, w: 50 + sr() * 70, v: 1.5 + sr() * 2.5, a: .5 + sr() * .5, n: 3 + (i % 3) }));
    // cloud shadows sliding over the land
    const ct = canvasTex(256, 256, (g, w) => { for (let i = 0; i < 18; i++) { const x = sr() * w, y = sr() * w, r = 18 + sr() * 46; for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]]) { const q = g.createRadialGradient(x + dx, y + dy, 1, x + dx, y + dy, r); q.addColorStop(0, 'rgba(0,0,0,.85)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } } }, true);
    ct.repeat.set(2, 2);
    DHX.cs = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), basic(0x000000, { map: ct, transparent: true, depthWrite: false, opacity: 0 })); DHX.cs.position.y = .09; DHX.cs.renderOrder = 2; sc.add(DHX.cs);
    // puddles on a wet road
    const pt = canvasTex(256, 512, (g, w, h) => { g.lineJoin = 'round';
      for (let i = 0; i < 16; i++) { const x = 14 + sr() * (w - 28), y = sr() * h, rx = 4 + sr() * sr() * 20, ry = rx * (1.2 + sr() * 1.3), n = 11, pts = [];
        for (let j = 0; j < n; j++) { const a = j / n * TAU, r = .72 + sr() * .38; pts.push([Math.cos(a) * rx * r, Math.sin(a) * ry * r]); }
        for (const dy of [0, h, -h]) { g.save(); g.translate(x, y + dy);
          const shape = () => { g.beginPath(); pts.forEach(([px, py], j) => { const [qx, qy] = pts[(j + 1) % n]; if (!j) g.moveTo((px + qx) / 2, (py + qy) / 2); else g.quadraticCurveTo(px, py, (px + qx) / 2, (py + qy) / 2); }); const [px, py] = pts[0], [qx, qy] = pts[1]; g.quadraticCurveTo(px, py, (px + qx) / 2, (py + qy) / 2); g.closePath(); };
          shape(); g.fillStyle = 'rgba(28,34,44,.82)'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = 'rgba(14,16,20,.55)'; g.stroke();
          // the sky caught in the water: a pale sheen across one side, a ripple ring or two
          g.save(); shape(); g.clip(); const q = g.createLinearGradient(-rx, -ry, rx, ry); q.addColorStop(0, 'rgba(200,214,232,.0)'); q.addColorStop(.35, 'rgba(200,214,232,.32)'); q.addColorStop(.55, 'rgba(200,214,232,.12)'); q.addColorStop(1, 'rgba(200,214,232,0)'); g.fillStyle = q; g.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);
          g.strokeStyle = 'rgba(220,230,245,.35)'; g.lineWidth = 1; for (let k = 0; k < 2; k++) { g.beginPath(); g.ellipse((sr() - .5) * rx, (sr() - .5) * ry, 1.5 + sr() * 3, 1 + sr() * 2, 0, 0, TAU); g.stroke(); } g.restore(); g.restore(); } } }, true);
    pt.repeat.set(2, 700 / 80);
    DHX.pd = new THREE.Mesh(new THREE.PlaneGeometry(DH_RW * 2 - 2, 700).rotateX(-Math.PI / 2), basic(0xffffff, { map: pt, transparent: true, depthWrite: false, opacity: 0 })); DHX.pd.position.y = .035; DHX.pd.renderOrder = 1; sc.add(DHX.pd);
    // the roadside lamps' light: a glow at each head and a pool of light on the ground under it
    const N = 72, pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); pg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    DHX.lg = new THREE.Points(pg, new THREE.PointsMaterial({ size: 7, map: X.glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, fog: false })); DHX.lg.frustumCulled = false; sc.add(DHX.lg);
    DHX.lp = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), basic(0xffffff, { map: X.glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), N);
    DHX.lp.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); DHX.lp.frustumCulled = false; DHX.lp.count = 0; DHX.lp.renderOrder = 3; sc.add(DHX.lp);
    // a soft cone of light from each lamp head down to the road (drawn without canvas gradients, so no dither speckle)
    { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'), im = x.createImageData(4, 64); for (let j = 0; j < 64; j++) { const v = Math.round(255 * Math.pow(1 - j / 63, 1.6)); for (let i = 0; i < 4; i++) { const o = (j * 4 + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = 255; } } x.putImageData(im, 0, 0);
      const cg = new THREE.CylinderGeometry(.3, 3.1, 7.5, 18, 1, true); cg.translate(0, 3.9, 0);
      DHX.lc = new THREE.InstancedMesh(cg, basic(0xffffff, { map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }), N);
      DHX.lc.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); DHX.lc.frustumCulled = false; DHX.lc.count = 0; DHX.lc.renderOrder = 3; sc.add(DHX.lc); }
    // lightning: a jagged bolt far down the road
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24 * 3), 3));
    DHX.bl = new THREE.Line(bg, new THREE.LineBasicMaterial({ color: 0xeef4ff, transparent: true, opacity: 0, fog: false, depthWrite: false })); DHX.bl.frustumCulled = false; DHX.bl.visible = false; sc.add(DHX.bl);
    DHW.lamps = [];
  }
  const css = c => '#' + c.getHexString(), rgba = (c, a) => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a.toFixed(3)})`;
  // paint the sky: zenith to horizon, the glow of a low sun, stars and the moon at night, drifting clouds
  function dhxPaint(tw, starA, moonA, cloudA, t) {
    const g = DHX.cv.getContext('2d'), W = DHX.cv.width, H = DHX.cv.height, hy = H * .8;
    const gr = g.createLinearGradient(0, 0, 0, hy); gr.addColorStop(0, css(DHX.zen)); gr.addColorStop(.62, css(DHX.c2.copy(DHX.zen).lerp(DHX.hor, .6))); gr.addColorStop(1, css(DHX.hor));
    g.fillStyle = gr; g.fillRect(0, 0, W, hy + 1); g.fillStyle = css(DHX.hor); g.fillRect(0, hy, W, H - hy);
    if (tw > .02) { const q = g.createRadialGradient(W * .68, hy, 4, W * .68, hy, W * .62); q.addColorStop(0, rgba(DHX.sunC, .6 * tw)); q.addColorStop(.5, rgba(DHX.sunC, .22 * tw)); q.addColorStop(1, rgba(DHX.sunC, 0)); g.fillStyle = q; g.fillRect(0, 0, W, hy); }
    if (starA > .02) { g.fillStyle = '#ffffff'; for (const s of DHX.stars) { if (s[1] > hy - 8) continue; g.globalAlpha = starA * s[3] * (1 - s[1] / hy * .6); g.fillRect(s[0], s[1], s[2], s[2]); } g.globalAlpha = 1; }
    if (moonA > .02) { const mx = W * .2, my = H * .2; const q = g.createRadialGradient(mx, my, 2, mx, my, 34); q.addColorStop(0, `rgba(220,230,255,${.35 * moonA})`); q.addColorStop(1, 'rgba(220,230,255,0)'); g.fillStyle = q; g.fillRect(mx - 34, my - 34, 68, 68);
      g.globalAlpha = moonA; g.fillStyle = '#f2eedc'; g.beginPath(); g.arc(mx, my, 9, 0, TAU); g.fill(); g.fillStyle = 'rgba(150,150,140,.35)'; g.beginPath(); g.arc(mx - 3, my - 2, 2.2, 0, TAU); g.arc(mx + 3, my + 3, 1.6, 0, TAU); g.fill(); g.globalAlpha = 1; }
    if (cloudA > .02) for (const c of DHX.clouds) {
      const x = ((c.x + t * c.v) % (W + 200)) - 100, y = c.y * hy / 200;
      for (let i = 0; i < c.n; i++) { const px = x + (i - c.n / 2) * c.w * .42, py = y + Math.sin(i * 2.1 + c.x) * 6, r = c.w * (.5 + .2 * Math.sin(i * 1.7 + c.y)); const q = g.createRadialGradient(px, py, 1, px, py, r);
        q.addColorStop(0, rgba(DHX.cloudC, cloudA * c.a * .75)); q.addColorStop(1, rgba(DHX.cloudC, 0)); g.fillStyle = q; g.fillRect(px - r, py - r, r * 2, r * 2); }
    }
    DHX.tex.needsUpdate = true;
  }
  // every frame, after the place's own look (and any event's tint) is set: weather, time of day, the lights
  function dhxStep(dt) {
    if (!DHW.init) return; dhxInit(); const d = dhS(); if (!d) return;
    const run = DH.run, going = run && !DH.pause && run.ph !== 'dead', env = DHW.env || {}, tun = !!env.tunnel, fx = dhxFx(), g = run ? dhRegOf(run.L) : dhRegOf(d.cur);
    // the weather's own clock: a new weather every minute or two of driving, eased in over 8 seconds
    if (!run) { DHX.w = DHX.from = 'clear'; DHX.k = 1; DHX.wet = Math.max(0, DHX.wet - dt * .02); DHX.snow = Math.max(0, DHX.snow - dt * .02); }
    else if (going) {
      if ((DHX.t -= dt) <= 0) { DHX.from = DHX.k >= .5 ? DHX.w : DHX.from; DHX.w = dhxPick(g, DHX.w); DHX.k = 0; DHX.t = rr(55, 120); }
      if (DHX.k < 1) DHX.k = Math.min(1, DHX.k + dt / 8);
    }
    const ke = DHX.k * DHX.k * (3 - 2 * DHX.k), A = dhxW(g, DHX.from), B = dhxW(g, DHX.w), mix = key => (A[key] || 0) * (1 - ke) + (B[key] || 0) * ke;
    if (run && DHX.k > .6 && !d.reg.wx[DHX.w] && !tun) { d.reg.wx[DHX.w] = 1; dhAchCheck(); }
    // wet roads and settled snow build up and fade slowly
    if (going && !tun) { const wetT = mix('wet'), snT = mix('snow'); DHX.wet += (wetT - DHX.wet) * Math.min(1, dt * (wetT > DHX.wet ? .08 : .02)); DHX.snow += (snT - DHX.snow) * Math.min(1, dt * (snT > DHX.snow ? .05 : .015)); }
    // the clock: only while driving
    const R0 = d.reg; if (going) { const h0 = R0.clock, sr = dhSun()[0]; R0.clock += dt * 24 / DH_DAY; if (h0 < sr && R0.clock >= sr) { R0.dawns++; dhAchCheck(); } if (R0.clock >= 24) { R0.clock -= 24; R0.days++; dhAchCheck(); } }
    const h = R0.clock, D = dhDayK(h), wl = tun ? 1 : mix('light'), clouds = tun ? 0 : mix('cloud');
    let night = D.night * (tun ? .3 : 1); if (!run) night *= .7;   // the garage is never pitch black
    DHX.nightK = D.night;
    // the sky and the fog: the weather's colour first, then the time of day
    const sky = DHW.skyC || (DHW.skyC = new THREE.Color(0x888888)), fog = DHW.sc.fog.color;
    if (!tun) for (const [W, k] of [[A, 1 - ke], [B, ke]]) if (W.sky) { const c = col(W.sky); sky.lerp(c, W.k * k); fog.lerp(c, W.k * k * .9); }
    const tw = tun ? 0 : D.tw * (1 - clouds * .7), warm = mix('warm');
    DHX.tc.set(D.dusk ? '#ff7a42' : '#ffa46a'); DHX.sunC.copy(DHX.tc).lerp(col('#ff8a4a'), warm);
    DHX.hor.copy(fog).lerp(col('#1a2440'), night * .8).lerp(DHX.sunC, tw * .42 + warm * .2);
    DHX.zen.copy(sky).multiplyScalar(.86).lerp(col('#4a7ac0'), .28 * D.day * (1 - clouds)).lerp(col('#060a18'), night * .9).lerp(col('#3a3468'), tw * .45);
    if (warm > .01) DHX.zen.lerp(col(B.zen || A.zen || '#6a3a8a'), warm * .7);
    fog.copy(DHX.hor);
    // lightning lights everything up for a moment
    if (DHX.flash > 0) { DHX.flash = Math.max(0, DHX.flash - dt * 3.2); DHX.hor.lerp(col('#dfe6f4'), DHX.flash * .5); DHX.zen.lerp(col('#c8d4ec'), DHX.flash * .6); }
    // the lights: daylight under the weather; low warm sun at the ends of the day; a cold moon at night
    const dayL = tun ? 1 - .2 * D.night : .64 + .36 * D.day + .08 * tw;
    DHW.hemi.intensity *= wl * dayL; DHW.hemi.intensity += DHX.flash * 1.1;
    DHW.sun.intensity *= wl * (1 - clouds * .35) * (.42 + .58 * D.day);
    DHW.sun.color.set('#fff2dc').lerp(DHX.tc, tw * .6 + warm * .4).lerp(col('#9ab4e8'), night * .8);
    DHW.hemi.color.lerp(col('#8a9ce0'), night * .6).lerp(DHX.tc, tw * .25 + warm * .3);
    // snow settles on the land and frosts the fortress; rain darkens the road
    if (!tun) { DHW.M.ground.color.lerp(col('#eef2f6'), DHX.snow * .55); DHW.M.road.color.multiplyScalar(1 - DHX.wet * .3).lerp(col('#3a4250'), DHX.wet * .12); }
    DHW.M.hull.emissive.setRGB(.42, .48, .56).multiplyScalar(DHX.snow * .3);
    // how far you can see
    DHW.fogK = (DHW.fogK || 1) * (tun ? 1 : mix('fog'));
    // the particles: the weather's own, or the place's (dust, leaves, ash...) when the sky is quiet; thinner while one weather gives way to the next
    const pA = A.p || null, pB = B.p || null, p = ke < .5 ? pA : pB, dip = pA === pB ? 1 : Math.abs(ke - .5) * 2;
    DHW.wxP = tun ? null : p; const dens = (ke < .5 ? A.dens : B.dens) * (tun ? .6 : 1) * (fx ? 1 : .5) * Math.max(.15, dip);
    DHW.wxN = Math.max(20, Math.round(420 * dens)); DHW.wxLines = fx;
    // the sky texture: repainted a few times a second (or at once when the light jumps)
    const key = css(DHX.zen) + css(DHX.hor) + (DHX.flash > .05 ? 'f' : '');
    if ((DHX.paintT -= dt) <= 0 || (key !== DHX.key && DHX.flash > .05)) { DHX.paintT = DH.run ? .6 : .2; DHX.key = key;   /* the driving camera barely shows the sky */
      const cl0 = col('#ffffff'); DHX.cloudC.copy(cl0).lerp(col('#8a909a'), Math.max(0, clouds - .3)).lerp(DHX.sunC, tw * .5).lerp(col('#262c3c'), night * .85);
      dhxPaint(tw, night * (tun ? 0 : mix('star')), night * (1 - clouds) * (tun ? 0 : 1), tun ? 0 : clouds, DHW.t); }
    DHW.sc.background = DHX.tex;
    // line the painted horizon up with the real one (the camera looks down; on tall screens the sky may be off the top)
    const cam = DHW.cam; Dv.set(0, 0, -1).applyQuaternion(cam.quaternion); Dv.y = 0; if (Dv.lengthSq() < 1e-6) Dv.set(0, 0, -1); Dv.normalize().multiplyScalar(5000).add(cam.position); Dv.project(cam);
    const hz = cl((1 - Dv.y) / 2, .02, 1.2); DHX.hz = hz; DHX.tex.repeat.set(1, .8 / hz); DHX.tex.offset.set(0, 1 - .8 / hz);
    // cloud shadows, puddles
    const dist = run ? run.dist : DHW.dist, T = DHW.camT;
    DHX.cs.visible = fx && !tun && clouds * D.day > .07; DHX.cs.position.z = T.z - 100; DHX.cs.material.opacity = clouds * .22 * D.day; DHX.cs.material.map.offset.set(DHW.t * .004, (dist * 2 / 700 + DHW.t * .006) % 1);
    DHX.pd.visible = fx && !tun && DHX.wet > .05; DHX.pd.position.z = T.z - 100; DHX.pd.material.opacity = DHX.wet * .8; DHX.pd.material.color.setScalar(.85 - DHX.nightK * .4); DHX.pd.material.map.offset.y = (dist / 80) % 1;
    // lightning in a storm
    const bolt = tun ? 0 : mix('bolt');
    if (run && bolt > .5 && going) { if ((DHX.ltT -= dt) <= 0) { DHX.ltT = rr(3.5, 9); DHX.flash = 1; if (fx) dhxBolt(); const far = rr(.3, 1.8); setTimeout(() => dhxSfx('thunder', 1 - far / 2.4), far * 1000); dhBuzz(15); } }
    if (DHX.bl.visible) { DHX.bolt -= dt; DHX.bl.material.opacity = Math.max(0, DHX.bolt / .2); if (DHX.bolt <= 0) DHX.bl.visible = false; }
    // the lamps by the road: lit at dusk, all night, and always in tunnels; a few flicker
    const lampK = tun ? 1 : cl((D.night - .3) / .4, 0, 1); dhxLamps(lampK);
    // the fortress's own night lights
    dhxDeck(night);
    dhxAmb(dt, g, run, B, mix, tun);
    if (run) dhxChip(h, B, DHX.k);
  }
  function dhxBolt() {
    const a = DHX.bl.geometry.attributes.position, T = DHW.camT, x0 = T.x + rr(-90, 90), z0 = T.z - rr(230, 300); let x = x0, y = 95;
    for (let i = 0; i < 24; i++) { a.setXYZ(i, x, y, z0); x += rr(-5, 5); y -= rr(3, 5); if (y < 0) y = 0; }
    a.needsUpdate = true; DHX.bl.visible = true; DHX.bolt = .2; DHX.bl.material.opacity = 1;
  }
  function dhxLamps(k) {
    const L = DHW.lamps || [], P = DHX.lg.geometry.attributes.position, C = DHX.lg.geometry.attributes.color, n = Math.min(P.count, L.length / 3 | 0), t = DHW.t;
    DHX.lg.visible = DHX.lp.visible = DHX.lc.visible = k > .02 && n > 0;
    if (!DHX.lg.visible) { DHW.lamps.length = 0; return; }
    for (let i = 0; i < n; i++) {
      const x = L[i * 3], z = L[i * 3 + 1], id = L[i * 3 + 2], hs = dhHash(id, 77);
      let b = k; if (hs < .16) b *= Math.sin(t * 23 + id) * Math.sin(t * 7.3 + id * 3) > .15 ? 1 : .12; else if (hs < .22) b *= .55 + .45 * Math.sin(t * 2 + id);
      P.setXYZ(i, x, 7.75, z); C.setXYZ(i, 1 * b, .82 * b, .5 * b);
      Dm4.makeScale(10, 1, 10); Dm4.setPosition(x, .11, z); DHX.lp.setMatrixAt(i, Dm4); Dc.setRGB(.55 * b, .42 * b, .22 * b); DHX.lp.setColorAt(i, Dc);
      Dm4.makeTranslation(x, 0, z); DHX.lc.setMatrixAt(i, Dm4); Dc.setRGB(.2 * b, .16 * b, .09 * b); DHX.lc.setColorAt(i, Dc);
    }
    DHX.lg.geometry.setDrawRange(0, n); P.needsUpdate = C.needsUpdate = true; DHX.lp.count = n; DHX.lp.instanceMatrix.needsUpdate = true; DHX.lp.instanceColor.needsUpdate = true;
    DHX.lc.count = n; DHX.lc.instanceMatrix.needsUpdate = true; DHX.lc.instanceColor.needsUpdate = true;
    DHW.lamps.length = 0;
  }
  // the deck lights after dark (their colour is a cosmetic); the paint shop shows them while their tab is open
  function dhxDeck(night) {
    const F = DHW.fort; if (!F) return;
    if (DHX.nlF !== F) { DHX.nlF = F; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), DHW.M.glow.clone()); m.scale.set(F.half * 2 + 3, 1, F.len + 4); m.position.set(0, F.yd + .06, (F.minZ + F.maxZ) / 2); m.userData.keep = 1; F.g.add(m); DHX.nl = m; }
    const pre = DHU.tab === 'paint' && DHU.pCat === 'nl', v = dhCos('nl').v, k = Math.max(night > .25 ? (night - .25) / .55 : 0, pre ? .9 : 0);
    DHX.nl.visible = k > .02; if (!DHX.nl.visible) return;
    if (v === 'aurora') Dc.setHSL((DHW.t * .06) % 1, .8, .62); else Dc.set(v || '#ffe0a0');
    DHX.nl.material.color.copy(Dc).multiplyScalar(.9); DHX.nl.material.opacity = Math.min(1, k) * .85;
  }

  /* ---------- the HUD: the time of day and the weather ---------- */
  function dhxChip(h, B, k) {
    if (!DHU.el || DHU.tab) return; let e = DHU.el.querySelector('#dhSky');
    if (!e) { dhxCss(); e = document.createElement('div'); e.id = 'dhSky'; e.className = 'dh-sky'; DHU.el.appendChild(e); DHX.chipK = ''; }
    const ph = dhPhase(h), wn = k >= .5 ? DHX.w : DHX.from, ic = wn === 'clear' ? (DHX.nightK > .5 ? 'moon' : 'clear') : wn, W = dhxW(dhRegOf(DH.run.L), wn);
    const key = ic + ph + W.n + Math.floor(h * 4);
    if (key === DHX.chipK) return; const fresh = DHX.chipK && DHX.chipK.slice(0, 6) !== key.slice(0, 6); DHX.chipK = key;
    e.innerHTML = `${dhWxIco(ic, 18)}<span><b>${esc(wn === 'clear' ? DH_PH[ph] : W.n)}</b><small>${wn === 'clear' ? '' : esc(DH_PH[ph]) + ' · '}${dhClock(h)}</small></span>`;
    if (fresh) { e.classList.remove('new'); void e.offsetWidth; e.classList.add('new'); }
  }

  /* ---------- sounds: each region's air, rain on the hull, thunder, wind ---------- */
  const DHAM = { on: false };
  function dhxAmbStart() {
    try {
      if (DHAM.on) return true; const out = dhOut(); if (!out) return false; const c = AU.ctx, t = c.currentTime, mk = (buf, type, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const gn = c.createGain(); gn.gain.value = 0; s.connect(fl); fl.connect(gn); gn.connect(out); s.start(t); return { s, f: fl, g: gn }; };
      DHAM.wind = mk(AU.brown || AU.white, 'bandpass', 500, .7); DHAM.rain = mk(AU.white, 'highpass', 1500, .4); DHAM.low = mk(AU.brown || AU.white, 'lowpass', 160, .7); DHAM.snow = mk(AU.white, 'highpass', 5200, .5);
      DHAM.on = true; DHAM.out = out; DHAM.evT = 2; return true;
    } catch (e) { DHAM.on = false; return false; }
  }
  function dhxAmbStop() {
    if (!DHAM.on) return; DHAM.on = false;
    try { const t = AU.ctx.currentTime; for (const k of ['wind', 'rain', 'low', 'snow']) { const n = DHAM[k]; n.g.gain.setTargetAtTime(0, t, .3); setTimeout(() => { try { n.s.stop(); } catch (e) {} }, 1500); } } catch (e) {}
  }
  // the levels of the three beds of sound, eased (no jumps between regions or weathers); now and then a sound of the place
  const DH_SND = { wind: [.035, 500], metal: [.03, 380], desert: [.05, 650], forest: [.025, 900], ice: [.05, 1400], city: [.03, 420], drip: [.012, 300], coast: [.045, 340], ash: [.03, 260], plains: [.035, 700], swamp: [.02, 500], horizon: [.04, 560] };
  function dhxAmb(dt, g, run, B, mix, tun) {
    if (!DH.on || !DHW.on) { dhxAmbStop(); return; }
    if ((DHAM.chk = (DHAM.chk || 0) - dt) <= 0) { DHAM.chk = .5; const out = dhOut(); if (!out) { dhxAmbStop(); return; } if (!DHAM.on) dhxAmbStart(); }
    if (!DHAM.on) return;
    try {
      const t = AU.ctx.currentTime, base = DH_SND[g.snd] || DH_SND.wind, on = run ? (DH.pause ? .25 : 1) : .45, rain = tun ? 0 : mix('wet') * (mix('bolt') > .3 ? 1.4 : 1);
      const windy = (tun ? .3 : 1) * (base[0] + (B.p === 'dust' || B.p === 'snow' || B.p === 'ash' ? .05 : 0) + mix('cloud') * .01);
      DHAM.wind.g.gain.setTargetAtTime(windy * on, t, 1.2); DHAM.wind.f.frequency.setTargetAtTime(base[1] * (.85 + .3 * Math.sin(DHW.t * .23)), t, 1.5);
      DHAM.rain.g.gain.setTargetAtTime(rain * .07 * on, t, 1.5);
      DHAM.low.g.gain.setTargetAtTime(((g.snd === 'ash' || g.snd === 'coast' ? .05 : 0) + (tun ? .04 : 0)) * on, t, 1.5);
      dhAmb8(dt, run, mix, tun, on);
      if (!run || DH.pause) return;
      // rain ticking on the hull's metal
      if (rain > .2 && R() < rain * dt * 9) { const out = DHAM.out; auRing(rr(2600, 4800), [[1, 1]], .04, .008 * rain, out, t + rr(0, .05)); }
      // the place's own sounds now and then (birds by day, crickets at night, frogs in the swamp, clanks in the factories...)
      if ((DHAM.evT -= dt) <= 0) { DHAM.evT = rr(2.5, 6); dhxPlace(g.snd, tun); }
    } catch (e) {}
  }
  function dhxPlace(k, tun) {
    const out = dhOut(); if (!out) return; const t = AU.ctx.currentTime + .02, night = DHX.nightK > .5;
    if (tun || k === 'drip') { for (let i = 0; i < 2; i++) auTone('sine', rr(1400, 2200), rr(600, 900), .06, .02, out, t + i * rr(.2, .6)); return; }
    if (k === 'forest' || k === 'plains') { if (night) for (let i = 0; i < 6; i++) auTone('sine', 4200, 4100, .03, .008, out, t + i * .07); else for (let i = 0; i < 3; i++) { const f = rr(2200, 3200); auTone('sine', f, f * 1.3, .08, .012, out, t + i * .13); } return; }
    if (k === 'swamp') { for (let i = 0; i < 3; i++) auTone('square', rr(140, 190), rr(90, 120), .09, .01, out, t + i * .16); return; }
    if (k === 'metal' || k === 'city') { auRing(rr(180, 420), [[1, 1], [2.76, .5], [5.4, .25]], .9, .012, out, t); return; }
    if (k === 'coast') { auNoise(2.4, .03, 'lowpass', 300, 900, out, t, .5, true, .9); return; }
    if (k === 'ice') { auNoise(1.4, .02, 'bandpass', 1800, 2600, out, t, 4, false, .5); return; }
    if (k === 'ash') { auNoise(1.2, .03, 'lowpass', 120, 60, out, t, .7, true, .4); return; }
    if (k === 'desert' || k === 'wind' || k === 'horizon') { auNoise(1.8, .025, 'bandpass', 500, 1100, out, t, .9, true, .7); return; }
  }
  function dhxSfx(k, v) {
    try {
      const out = dhOut(); if (!out) return; const t = AU.ctx.currentTime + .005; v = v === undefined ? 1 : Math.max(.2, v);
      if (k === 'thunder') { auNoise(2.6, .16 * v, 'lowpass', 500, 60, out, t, .7, true, .02); auNoise(1.2, .08 * v, 'lowpass', 1400, 200, out, t + .05, .8, true, .01); auTone('sine', 55, 32, 1.6, .1 * v, out, t, .05); }
      else if (k === 'find') { [0, 5, 9, 12, 17].forEach((s, i) => auRing(523 * Math.pow(2, s / 12), [[1, 1], [2.01, .35], [3, .15]], .7, .06, out, t + i * .11)); auNoise(1.2, .03, 'highpass', 3000, 8000, out, t + .3, .6); }
    } catch (e) {}
  }

  /* ---------- the world map ---------- */
  // where each region sits on the map (a highway snaking from the bottom to the top)
  const DH_MAPXY = [[96, 702], [300, 690], [504, 706], [508, 556], [300, 566], [94, 548], [100, 408], [302, 420], [502, 402], [504, 262], [298, 272], [96, 258], [108, 118], [300, 126], [494, 104]];
  const DH_ART = {
    car: '<rect x="-7" y="-3" width="14" height="6" rx="2" fill="#8a3a2a"/><rect x="-4" y="-5" width="7" height="3" rx="1" fill="#6a2a1e"/>',
    bush: '<circle r="5" fill="#5a7a3a"/><circle cx="4" cy="1" r="4" fill="#4a6a32"/>',
    factory: '<path d="M-9 6V-2L-4 1V-2L1 1V-7H5V6Z" fill="#5a5048"/><rect x="2" y="-11" width="2" height="4" fill="#7a6a5a"/>',
    tank: '<ellipse cy="-1" rx="7" ry="6" fill="#8a6a4a"/><rect x="-7" y="-1" width="14" height="6" fill="#7a5a3a"/>',
    dune: '<path d="M-11 5Q-4-6 3 0T11 5Z" fill="#e8c07a"/><path d="M-5-1Q0-5 4-1" stroke="#c8984a" fill="none" stroke-width="1.2"/>',
    cactus: '<path d="M-1 7V-7a1.5 1.5 0 0 1 3 0V7ZM-1 1H-4V-3M2 -1H5V-5" stroke="#4a7a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    pine: '<path d="M0-10L6 2H-6Z" fill="#2f5a34"/><path d="M0-5L7 6H-7Z" fill="#2a5030"/><rect x="-1" y="6" width="2" height="3" fill="#4a3a2a"/>',
    snowpine: '<path d="M0-10L6 2H-6Z" fill="#3a6a4a"/><path d="M0-5L7 6H-7Z" fill="#2e5a40"/><path d="M0-10L2.6-5H-2.6Z" fill="#fff"/>',
    cabin: '<path d="M-7 5V-1L0-6L7-1V5Z" fill="#7a5a3a"/><rect x="-2" y="0" width="4" height="5" fill="#3a2a1a"/>',
    barn: '<path d="M-8 5V-2L0-7L8-2V5Z" fill="#a83a2a"/><path d="M-3 5V0H3V5" fill="#e8e0d0"/>',
    peak: '<path d="M-11 6L-2-8L3-1L6-5L11 6Z" fill="#6a6a70"/><path d="M-2-8L-4.6-4H.6Z" fill="#fff"/>',
    tower: '<rect x="-8" y="-6" width="6" height="12" fill="#5a5a66"/><rect x="-1" y="-11" width="6" height="17" fill="#6a6a76"/><rect x="5" y="-3" width="4" height="9" fill="#4e4e58"/>',
    tunnel: '<path d="M-10 6V0A10 10 0 0 1 10 0V6H5V1A5 5 0 0 0-5 1V6Z" fill="#5a5a62"/>',
    wave: '<path d="M-11 0Q-5.5-5 0 0T11 0M-8 5Q-3 1 2 5T11 5" stroke="#9ac8e4" fill="none" stroke-width="1.8" stroke-linecap="round"/>',
    boat: '<path d="M-8 1H8L5 5H-5Z" fill="#8a6a4a"/><path d="M0 1V-8L5 0Z" fill="#e8e0d0"/>',
    volcano: '<path d="M-11 6L-3-5H3L11 6Z" fill="#3a2a26"/><path d="M-3-5Q0-11 3-5" fill="#ff6a2a"/><path d="M-1-5L-3 1M1-5L2 0" stroke="#ff8a3a" stroke-width="1.4"/>',
    rock: '<path d="M-7 5L-5-2L1-4L7 0L6 5Z" fill="#4a3a36"/>',
    grass: '<path d="M-5 5L-4-4M-1 5V-6M3 5L4-4M6 5L8-2" stroke="#d8c060" stroke-width="1.6" stroke-linecap="round"/>',
    reed: '<ellipse cy="4" rx="9" ry="3" fill="#4a6a5a"/><path d="M-3 4V-6M0 4V-8M3 4V-5" stroke="#6a8a3a" stroke-width="1.6"/><ellipse cx="0" cy="-8" rx="1.2" ry="2.4" fill="#6a4a2a"/>',
    star: '<path d="M0-8L2.4-2.5L8-2L3.6 1.6L5 7L0 4L-5 7L-3.6 1.6L-8-2L-2.4-2.5Z" fill="#ffd24a" stroke="#8a5a1a" stroke-width=".8"/>',
  };
  // the world map: one island of fifteen regions that share their borders (each region's land is the part of the island
  // nearer its own spot than any other's), a coast and the sea around it, shading and contour lines on the land, little
  // pictures of what is there, clouds over the regions not reached yet, and the highway through them all
  const dhMapN = (x, y, k) => Math.sin(x * .047 + y * .031 + k) * 5 + Math.sin(x * .113 - y * .087 + k * 2.1) * 2.6 + Math.sin(-x * .21 + y * .19 + k * 3.7) * 1.2;
  function dhMapCell(i, pts, W, H) {
    // the borders run between the spots nudged a little, so they are not a neat grid
    let poly = [[-40, -40], [W + 40, -40], [W + 40, H + 40], [-40, H + 40]]; const J = q => [q[0] + dhMapN(q[1] * 3, q[0] * 3, 2) * 4, q[1] + dhMapN(q[0] * 3, q[1] * 3, 5) * 3.4]; pts = pts.map(J); const [px, py] = pts[i];
    for (let j = 0; j < pts.length; j++) {
      if (j === i) continue; const [qx, qy] = pts[j], nx = qx - px, ny = qy - py, mx = (px + qx) / 2, my = (py + qy) / 2, f = p => (p[0] - mx) * nx + (p[1] - my) * ny, out = [];
      for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length], fa = f(a), fb = f(b);
        if (fa <= 0) out.push(a); if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
      poly = out;
    }
    // ragged borders: each edge cut into short steps nudged by a smooth noise of the place, so both neighbours agree
    const o = [];
    for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7));
      for (let s = 0; s < n; s++) { const x = a[0] + (b[0] - a[0]) * s / n, y = a[1] + (b[1] - a[1]) * s / n, edge = x < -30 || y < -30 || x > W + 30 || y > H + 30; o.push(edge ? [x, y] : [x + dhMapN(x, y, 1) * 2.2 + dhMapN(x * 3.1, y * 3.1, 8) * .6, y + dhMapN(y, x, 4) * 2.2 + dhMapN(y * 3.1, x * 3.1, 9) * .6]); } }
    return o;
  }
  const dhMapD = p => 'M' + p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z';
  const dhMapIn = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  function dhMapSvg(sel) {
    const d = dhS(), cur = dhRegOf(d.best + 1), pts = DH_MAPXY, W = 600, H = 790;
    let s = 11; const sr = () => (s = s * 16807 % 2147483647) / 2147483647;
    // the coast: a rounded island with a wandering shore
    const coast = []; for (let k = 0; k < 220; k++) { const a = k / 220 * TAU, c = Math.cos(a), si = Math.sin(a), e = 3.4, rx = W / 2 - 14, ry = H / 2 - 12;
      const sx = Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * rx, sy = Math.sign(si) * Math.pow(Math.abs(si), 2 / e) * ry, x = W / 2 + sx, y = H / 2 + sy, w = 6 + dhMapN(x * .9, y * .9, 7) * 2 + dhMapN(x * 2.2, y * 2.2, 3) * .35;
      coast.push([W / 2 + sx - c * w, H / 2 + sy - si * w]); }
    const cd = dhMapD(coast);
    // the highway, sampled, so the pictures keep off it
    const all = [[40, 776]].concat(pts), path = q => { let o = 'M' + q[0][0] + ' ' + q[0][1]; for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; o += ` Q${a[0]} ${a[1]} ${m[0]} ${m[1]}`; } const z = q[q.length - 1]; return o + ` L${z[0]} ${z[1]}`; };
    const road = []; for (let i = 1; i < all.length; i++) for (let t = 0; t < 1; t += .1) road.push([all[i - 1][0] + (all[i][0] - all[i - 1][0]) * t, all[i - 1][1] + (all[i][1] - all[i - 1][1]) * t]);
    const nearRoad = (x, y) => road.some(q => Math.abs(q[0] - x) < 20 && Math.abs(q[1] - y) < 20);
    let defs = '', land = '', relief = '', art = '', clouds = '', marks = '';
    DH_REG.forEach((g, i) => {
      const [cx, cy] = pts[i], open = dhRegOpen(g), cell = dhMapCell(i, pts, W, H), p = dhMapD(cell), base = open ? g.c : dhMix(g.c, '#6a6e78', .55);
      defs += `<radialGradient id="dhMr${i}" gradientUnits="userSpaceOnUse" cx="${cx - 30}" cy="${cy - 40}" r="190"><stop offset="0" stop-color="${dhMix(base, '#ffffff', .22)}"/><stop offset=".65" stop-color="${base}"/><stop offset="1" stop-color="${dhMix(base, '#000000', .3)}"/></radialGradient>`;
      // a region not reached yet is a bank of cloud: no land, no pictures, and the road under it hidden
      if (!open) {
        land += `<path d="${p}" fill="#c3cad6"/>`; let c = `<path d="${p}" fill="#cdd4df" stroke="#cdd4df" stroke-width="5" stroke-linejoin="round"/>`; const pf = [];
        for (let t = 0; t < 220 && pf.length < 22; t++) { const x = cx + (sr() - .5) * 230, y = cy + (sr() - .5) * 170; if (dhMapIn(cell, x, y)) { let m = 1e9; for (const q of cell) m = Math.min(m, Math.hypot(q[0] - x, q[1] - y)); if (m > 12) pf.push([x, y, Math.min(20 + sr() * 16, m + 4)]); } }
        for (let k = 0; k < cell.length; k += 3) { const q = cell[k], dx = cx - q[0], dy = cy - q[1], dl = Math.hypot(dx, dy) || 1; pf.push([q[0] + dx / dl * 9, q[1] + dy / dl * 9, 9 + sr() * 4]); }
        pf.sort((u, v) => u[1] - v[1]).forEach(([x, y, R]) => { c += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><ellipse cy="${(R * .4).toFixed(1)}" rx="${(R * 1.35).toFixed(1)}" ry="${(R * .55).toFixed(1)}" fill="#a9b2c1"/><circle r="${R.toFixed(1)}" fill="#dde2ea"/><circle cx="${(R * .55).toFixed(1)}" cy="${(-R * .25).toFixed(1)}" r="${(R * .6).toFixed(1)}" fill="#eef1f6"/><circle cx="${(-R * .7).toFixed(1)}" cy="${(R * .15).toFixed(1)}" r="${(R * .62).toFixed(1)}" fill="#d3d9e3"/></g>`; });
        clouds += `<g class="cl" style="animation-delay:-${(i * 1.7).toFixed(1)}s">${c}</g>`; return; }
      land += `<path d="${p}" fill="url(#dhMr${i})"/>`;
      // contour lines: the region's outline drawn smaller around its middle, twice, like a relief map
      for (const k of [.78, .56, .34]) relief += `<path d="${p}" fill="none" stroke="${dhMix(base, '#ffffff', .35)}" stroke-opacity="${open ? .28 : .14}" stroke-width="${1.6 / k}" transform="translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})"/>`;
      relief += `<path d="${p}" fill="none" stroke="#14161c" stroke-opacity=".55" stroke-width="2.4" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="#ffffff" stroke-opacity=".16" stroke-width="1" stroke-dasharray="5 5"/>`;
      // pictures of the place: inside its border, away from its badge and the road, back to front
      const got = []; for (let t = 0; t < 80 && got.length < 9; t++) { const a = sr() * TAU, r = 40 + sr() * 85, x = cx + Math.cos(a) * r * 1.15, y = cy + Math.sin(a) * r * .8;
        if (!dhMapIn(cell, x, y) || !dhMapIn(coast, x, y) || nearRoad(x, y) || Math.hypot(x - cx, (y - cy - 20) * 1.4) < 52 || got.some(q => Math.hypot(q[0] - x, q[1] - y) < 24)) continue; got.push([x, y]); }
      got.sort((a, b) => a[1] - b[1]).forEach(([x, y], j) => { const k = g.art[j % g.art.length], sc = 1.15 + sr() * .5;
        art += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sc.toFixed(2)})" opacity="${open ? 1 : .6}"><ellipse cy="6.5" rx="8" ry="2.4" fill="#000" opacity=".22"/>${DH_ART[k]}</g>`; });
    });
    const upto = all.slice(0, cur.i + 2), full = path(all), done = path(upto);
    let nodes = '';
    DH_REG.forEach((g, i) => {
      const [x, y] = pts[i], open = dhRegOpen(g), clr = d.reg.done[g.id], here = g === cur, on = g.id === sel, B = typeof DH_BOSS15 !== 'undefined' ? DH_BOSS15[i] : null, bossUp = open && B && !(d.bx && d.bx.k && d.bx.k[B.id]) && g.L1 !== Infinity;
      nodes += `<g class="nd${on ? ' on' : ''}" data-r="${g.id}" transform="translate(${x} ${y})" role="button" aria-label="${esc(g.n)}">`
        + `<ellipse cy="22" rx="22" ry="6" fill="#000" opacity=".35"/>`
        + (here ? `<circle class="pulse" r="30" fill="none" stroke="#ffc24a" stroke-width="4"/>` : '')
        + (on ? `<circle r="34" fill="none" stroke="#fff" stroke-width="4"/>` : '')
        + `<circle r="25" fill="${open ? dhMix(g.c, '#ffffff', .15) : '#4a4e58'}" stroke="#0e1014" stroke-width="4"/><circle r="18" fill="${open ? dhMix(g.c, '#14161c', .45) : '#2a2d34'}"/><path d="M-15 -8A17 17 0 0 1 8 -16" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>`
        + (open ? `<text y="8" text-anchor="middle" class="num">${i + 1}</text>` : `<path d="M-6 -1h12v10h-12zM-3.5 -1v-3.5a3.5 3.5 0 0 1 7 0v3.5" fill="none" stroke="#9aa0ac" stroke-width="2.6" stroke-linejoin="round"/>`)
        + (clr ? `<g transform="translate(19 -19)"><circle r="10" fill="#4ac85a" stroke="#0e1014" stroke-width="3"/><path d="M-4.5 0l3 3 6-6" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>` : '')
        + (bossUp ? `<g transform="translate(-20 -19)"><circle r="10" fill="#c8302a" stroke="#0e1014" stroke-width="3"/><path d="M-5 0a5 5 0 0 1 10 0v2.4h-2v2h-6v-2h-2z" fill="#fff"/><circle cx="-2" cy=".3" r="1.4" fill="#c8302a"/><circle cx="2" cy=".3" r="1.4" fill="#c8302a"/></g>` : '')
        + (here ? `<g class="vn" transform="translate(0 -44)"><path d="M-13 3h26v-9h-8l-3-5h-15z" fill="#ffc24a" stroke="#0e1014" stroke-width="2.6" stroke-linejoin="round"/><rect x="-12" y="-9" width="9" height="5" fill="#9ad4ff" stroke="#0e1014" stroke-width="1.6"/><circle cx="-7" cy="4" r="3.6" fill="#2a2d34" stroke="#0e1014" stroke-width="2"/><circle cx="8" cy="4" r="3.6" fill="#2a2d34" stroke="#0e1014" stroke-width="2"/><path d="M0 9l-5 6h10z" fill="#0e1014"/></g>` : '')
        + `<text y="47" text-anchor="middle" class="lb${open ? '' : ' lk'}">${open ? esc(g.n) : '???'}</text></g>`;
    });
    // a compass in the corner of the sea
    const comp = `<g transform="translate(566 34) scale(.85)" opacity=".85"><circle r="22" fill="#14283a" stroke="#c8d4dc" stroke-width="2"/><path d="M0-19L5 0L0 19L-5 0Z" fill="#c8d4dc"/><path d="M0-19L5 0H-5Z" fill="#e8453a"/><path d="M-19 0L0-4L19 0L0 4Z" fill="#8a98a4"/><text y="-25" text-anchor="middle" class="cn">N</text></g>`;
    return `<svg viewBox="0 0 ${W} ${H}" class="dh-mapsvg" role="img" aria-label="World map">
      <defs>${defs}<linearGradient id="dhMsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f4a63"/><stop offset="1" stop-color="#143247"/></linearGradient>
      <pattern id="dhMw" width="46" height="26" patternUnits="userSpaceOnUse"><path d="M3 14q5-5 10 0t10 0M26 4q4-4 8 0t8 0" stroke="#7ab4d4" stroke-opacity=".28" stroke-width="1.6" fill="none" stroke-linecap="round"/></pattern>
      <clipPath id="dhMc"><path d="${cd}"/></clipPath>
      <filter id="dhMp" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .45  0 0 0 0 .4  0 0 0 .5 0"/></filter>
      <radialGradient id="dhMv" cx="50%" cy="50%" r="72%"><stop offset="62%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".5"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#dhMsea)"/><rect width="${W}" height="${H}" fill="url(#dhMw)" class="sea"/>
      <path d="${cd}" fill="none" stroke="#6ab8d0" stroke-opacity=".35" stroke-width="26" stroke-linejoin="round"/><path d="${cd}" fill="none" stroke="#a8e0ec" stroke-opacity=".45" stroke-width="9" stroke-linejoin="round"/>
      <path d="${cd}" fill="#3a3326" transform="translate(0 6)"/>
      <g clip-path="url(#dhMc)">${land}${relief}<rect width="${W}" height="${H}" filter="url(#dhMp)" opacity=".35" style="mix-blend-mode:multiply"/>${art}</g>
      <path d="${cd}" fill="none" stroke="#e8dcb4" stroke-width="3" stroke-linejoin="round"/><path d="${cd}" fill="none" stroke="#0e1014" stroke-opacity=".6" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="${full}" fill="none" stroke="#0e1014" stroke-width="16" stroke-linecap="round" opacity=".55" transform="translate(0 3)"/><path d="${full}" fill="none" stroke="#0e1014" stroke-width="15" stroke-linecap="round" opacity=".75"/><path d="${full}" fill="none" stroke="#6a6e76" stroke-width="10" stroke-linecap="round" opacity=".7"/><path d="${full}" fill="none" stroke="#d8d0b0" stroke-width="2" stroke-dasharray="5 9" opacity=".4"/>
      <path d="${done}" fill="none" stroke="#0e1014" stroke-width="16" stroke-linecap="round"/><path d="${done}" fill="none" stroke="#3e4148" stroke-width="11" stroke-linecap="round"/><path d="${done}" fill="none" stroke="#5a5e66" stroke-width="11" stroke-linecap="round" stroke-dasharray="1 0" opacity=".0"/><path d="${done}" fill="none" stroke="#ffc24a" stroke-width="2.8" stroke-dasharray="9 8" class="rd"/>
      <g clip-path="url(#dhMc)">${clouds}</g>
      ${nodes}${comp}<rect width="${W}" height="${H}" fill="url(#dhMv)" pointer-events="none"/></svg>`;
  }
  // the map sheet: the map, and the card of the region picked on it (its levels to drive)
  function dhuMap(sel) {
    dhxCss(); const d = dhS(); dhRegCatchUp(); dhuE('dhTabs').innerHTML = '';
    sel = sel || DHU.mapSel || dhRegOf(d.cur).id; if (!DH_RBY[sel]) sel = dhRegOf(d.cur).id; DHU.mapSel = sel;
    const g = DH_RBY[sel], body = dhuE('dhBody'), sc = body.scrollTop;
    body.innerHTML = `<div class="dh-map">${dhMapSvg(sel)}</div><div class="dh-rgc" id="dhRgc">${dhuRegCard(g)}</div>`;
    for (const n of body.querySelectorAll('.nd')) dhuClick(n, () => { dhuMap(n.dataset.r); const c = dhuE('dhRgc'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    for (const b of body.querySelectorAll('button[data-l]')) dhuClick(b, () => { const L = +b.dataset.l; dhuClose(); if (DH.run) dhRunAbandon(); d.cur = L; dhuStart(L); });
    for (const b of body.querySelectorAll('button[data-pg]')) dhuClick(b, () => { DHU.fhp = +b.dataset.pg; dhuMap(sel); });
    body.scrollTop = sc;
  }
  function dhuRegCard(g) {
    const d = dhS(), open = dhRegOpen(g), cleared = !!d.reg.done[g.id], found = !!d.reg.seen[g.id], fh = g.L1 === Infinity, top = d.best + 1, n = dhRegCount(g);
    const wx = Object.entries(g.wx).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => { const W = dhxW(g, k); return `<span class="wx">${dhWxIco(k === 'dust' && g.wxAs ? 'fog' : k, 16)}${esc(W.n)}</span>`; }).join('');
    const known = Object.entries(g.sup).filter(([, w]) => w > 1).map(([k]) => DH_SBY[k] ? DH_SBY[k].n : '').filter(Boolean);
    const cos = g.cos.map(id => DH_CBY[id]).filter(Boolean);
    let h = `<div class="hd"><span class="no" style="background:${g.c}">${g.i + 1}</span><div><small>REGION ${g.i + 1} · ${fh ? 'LEVEL 141+' : 'LEVELS ' + g.L0 + '–' + g.L1}</small><h3>${esc(g.n)}</h3><p>${esc(g.th)}</p></div></div>`;
    if (!open) return h + `<div class="lock">${IC('lock') || ''}Complete level ${g.L0 - 1} to reach ${esc(g.n)}.</div><div class="row"><b>Weather</b><div class="wxs">${wx}</div></div>`;
    h += `<div class="prog"><div class="bar"><b style="width:${Math.min(100, n * 10)}%"></b></div><span>${cleared ? 'Region complete' : n + ' of 10 levels' + (fh ? ' (141–150)' : '')}</span></div>`;
    h += `<div class="row"><b>Weather</b><div class="wxs">${wx}</div></div>`;
    h += `<div class="row"><b>Places</b><p>${g.envs.map(e => esc(e.n.replace(/^Final Horizon: /, ''))).join(' · ')}</p></div>`;
    h += `<div class="row"><b>Supply stations</b><p>${known.length ? 'Known for: ' + known.map(esc).join(', ') + '. ' : ''}${fmt(d.reg.sup[g.id] || 0)} collected here.</p></div>`;
    h += `<div class="row"><b>Rewards</b><div class="rw"><span class="${found ? 'got' : ''}">${found ? IC('check') : ''}Discover: ${dhuG(g.gFind)}</span><span class="${cleared ? 'got' : ''}">${cleared ? IC('check') : ''}Clear ${fh ? 'levels 141–150' : 'every level'}: ${dhuG(g.gDone)}${cos.length ? ' + ' + cos.map(c => esc(c.n)).join(', ') : ''}</span></div></div>`;
    // its levels
    let a = g.L0, b = Math.min(fh ? top : g.L1, Math.max(g.L0, top)), pg = '';
    if (fh && b - a >= 60) { const pages = Math.ceil((b - a + 1) / 60); DHU.fhp = Math.min(DHU.fhp === undefined ? pages - 1 : DHU.fhp, pages - 1); const s0 = a + DHU.fhp * 60; pg = `<div class="pg">${DHU.fhp > 0 ? `<button class="u-btn" data-pg="${DHU.fhp - 1}">Earlier</button>` : '<i></i>'}<span>${s0}–${Math.min(b, s0 + 59)}</span>${DHU.fhp < pages - 1 ? `<button class="u-btn" data-pg="${DHU.fhp + 1}">Later</button>` : '<i></i>'}</div>`; a = s0; b = Math.min(b, s0 + 59); }
    h += `<div class="row"><b>Levels</b></div>${pg}<div class="dh-lvls">`;
    const last = fh ? b : g.L1;
    for (let L = a; L <= last; L++) { const e = dhEnvOf(L), ok = L <= top; h += `<button ${ok ? `data-l="${L}"` : 'disabled'} class="${L === top ? 'next' : ''}${d.lr[L] ? ' done' : ''}${ok ? '' : ' lk'}" style="background:${ok ? dhMix(e.ground, '#262a34', .45) : '#22252c'}">${L}${L % 10 === 0 ? '★' : ''}</button>`; }
    return h + '</div>';
  }
  // the map's icon (a folded paper map with a pin), drawn like the garage's other buttons
  DHICO_M.map = b => {
    const P = ['#efe4c4', '#ded0a8', '#efe4c4'], ry = [.3, -.3, .3];
    for (let i = 0; i < 3; i++) { const x = -.72 + i * .72; dR(b, x, .75, 0, .74, 1.6, .06, P[i], 0, ry[i], 0); }
    const on = (i, dx, dy, w, h, c) => { const x = -.72 + i * .72 + dx * Math.cos(ry[i]), z = -dx * Math.sin(ry[i]) + .045; dR(b, x, .75 + dy, z, w, h, .02, c, 0, ry[i], 0); };
    on(0, -.08, .35, .34, .3, '#7ab85a'); on(1, .12, -.2, .3, .36, '#5a9ad8'); on(2, -.05, .3, .3, .26, '#c8a46a'); on(0, .1, -.35, .26, .22, '#c8a46a'); on(2, .1, -.32, .22, .3, '#7ab85a');
    for (let i = 0; i < 7; i++) { const t = i / 6, x = -1 + t * 2, y = .75 + Math.sin(t * 5) * .35; dR(b, x, y, .09 + Math.abs(Math.sin(t * 4)) * .03, .12, .05, .02, '#e8453a', 0, 0, Math.cos(t * 5) * .7); }
    dK(b, .55, 1.75, .25, .12, .5, '#c8302a', 10); dS(b, .55, 2.08, .25, .2, '#e8453a'); dS(b, .5, 2.14, .32, .06, '#ffb0a0');
  };
  DHICO_ROT.map = [.2, -.35];

  /* ---------- the look of the new pieces ---------- */
  const DH_GCSS = `.dh-sky{position:absolute;left:10px;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:6px;padding:4px 10px 4px 6px;border-radius:12px;background:rgba(14,16,20,.62);border:2px solid rgba(14,16,20,.9);color:#fff;pointer-events:none;z-index:3}
.dh-sky svg{flex:none;filter:drop-shadow(0 1px 0 rgba(0,0,0,.5))}.dh-sky span{display:flex;flex-direction:column;line-height:1.05}.dh-sky b{font:400 13px var(--u-fh);letter-spacing:.02em}.dh-sky small{font:800 9.5px var(--u-fb);color:#c8ccd6;letter-spacing:.04em}
.dh-sky.new{animation:dhSkyIn 1.2s ease-out}@keyframes dhSkyIn{0%{transform:scale(1.25);background:rgba(255,194,74,.55)}100%{transform:none}}
.dh-ban.reg b{color:#ffc24a}
.dh-map{position:relative;border:3px solid var(--u-ink);border-radius:16px;overflow:hidden;box-shadow:0 4px 0 var(--u-ink);max-width:560px;margin:0 auto 10px;background:#143247}
.dh-mapsvg{display:block;width:100%;height:auto}.dh-mapsvg .nd{cursor:pointer}.dh-mapsvg .num{font:400 22px var(--u-fh);fill:#fff;paint-order:stroke;stroke:#0e1014;stroke-width:4px}
.dh-mapsvg .lb{font:400 17px var(--u-fh);fill:#fff;paint-order:stroke;stroke:#0e1014;stroke-width:5px;stroke-linejoin:round}.dh-mapsvg .lb.lk{fill:#5a6170;stroke:#eef1f6}
.dh-mapsvg .pulse{transform-origin:0 0;animation:dhMapP 1.6s ease-out infinite}.dh-mapsvg .rd{animation:dhMapR 1.2s linear infinite}@keyframes dhMapR{to{stroke-dashoffset:-17}}.dh-mapsvg .vn{animation:dhMapV 1.4s ease-in-out infinite}@keyframes dhMapV{50%{transform:translate(0,-48px)}}.dh-mapsvg .cl{animation:dhMapC 9s ease-in-out infinite}@keyframes dhMapC{50%{transform:translate(6px,-2px)}}.dh-mapsvg .sea{animation:dhMapS 6s linear infinite}@keyframes dhMapS{to{transform:translate(-46px,0)}}.dh-mapsvg .cn{font:400 12px var(--u-fh);fill:#c8d4dc}@media (prefers-reduced-motion:reduce){.dh-mapsvg .rd,.dh-mapsvg .vn,.dh-mapsvg .cl,.dh-mapsvg .sea{animation:none}}@keyframes dhMapP{0%{transform:scale(.85);opacity:1}100%{transform:scale(1.5);opacity:0}}
.dh-rgc{max-width:560px;margin:0 auto;background:linear-gradient(#2a2e38,#1c1f26);border:3px solid var(--u-ink);border-radius:16px;padding:12px;box-shadow:0 4px 0 var(--u-ink);color:#fff}
.dh-rgc .hd{display:flex;gap:10px;align-items:center;margin-bottom:8px}.dh-rgc .no{flex:none;width:40px;height:40px;border-radius:12px;border:3px solid var(--u-ink);display:grid;place-items:center;font:400 22px var(--u-fh);color:#fff;-webkit-text-stroke:3px var(--u-ink);paint-order:stroke fill}
.dh-rgc small{font:800 10.5px var(--u-fb);letter-spacing:.08em;color:#ffc24a}.dh-rgc h3{margin:0;font:400 22px/1.1 var(--u-fh)}.dh-rgc p{margin:0;color:#c8ccd6;font:700 13px/1.35 var(--u-fb)}
.dh-rgc .lock{display:flex;gap:8px;align-items:center;padding:10px;border-radius:12px;background:#15171c;color:#c8ccd6;font:800 14px var(--u-fb);margin:4px 0 8px}.dh-rgc .lock svg{width:20px;height:20px}
.dh-rgc .prog{display:flex;align-items:center;gap:10px;margin:4px 0 10px}.dh-rgc .bar{flex:1;height:12px;border-radius:7px;background:#15171c;border:2px solid var(--u-ink);overflow:hidden}.dh-rgc .bar b{display:block;height:100%;background:linear-gradient(#ffd25a,#e8a020)}.dh-rgc .prog span{font:800 12px var(--u-fb);color:#fff;white-space:nowrap}
.dh-rgc .row{margin:8px 0}.dh-rgc .row>b{display:block;font:800 11px var(--u-fb);letter-spacing:.08em;color:#9aa3b2;text-transform:uppercase;margin-bottom:4px}
.dh-rgc .wxs{display:flex;flex-wrap:wrap;gap:6px}.dh-rgc .wx{display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 5px;border-radius:10px;background:#15171c;font:800 12px var(--u-fb)}
.dh-rgc .rw{display:flex;flex-direction:column;gap:5px}.dh-rgc .rw>span{display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:6px 9px;border-radius:10px;background:#15171c;font:800 12.5px var(--u-fb)}.dh-rgc .rw>span.got{background:#1f3a24;color:#b8f0b0}.dh-rgc .rw svg{width:15px;height:15px}
.dh-rgc .dh-lvls button.done{box-shadow:0 3px 0 var(--u-ink),inset 0 -4px 0 rgba(90,220,110,.55)}.dh-rgc .dh-lvls button.lk{color:#6a707c;cursor:default;box-shadow:none;opacity:.7}
.dh-rgc .pg{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;font:800 13px var(--u-fb)}.dh-rgc .pg i{width:70px}`;
  function dhxCss() { if (!document.getElementById('dhGCss')) { const s = document.createElement('style'); s.id = 'dhGCss'; s.textContent = DH_GCSS; document.head.appendChild(s); } }
