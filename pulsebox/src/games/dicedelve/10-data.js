  /* ---------- dice ---------- */
  // what a face can be: five kinds of damage (each an element a monster can be weak to), and the rest
  const FT = {
    atk: { c: '#ff6a5a', n: 'Slash' }, fire: { c: '#ff9a2a', n: 'Fire' }, frost: { c: '#8ff0ff', n: 'Frost' }, prc: { c: '#ffe23a', n: 'Shock' }, psn: { c: '#c07aff', n: 'Venom' },
    blk: { c: '#5a9aff', n: 'Block' }, hp: { c: '#5cf28a', n: 'Heal' }, coin: { c: '#ffc23a', n: 'Gold' }, crit: { c: '#ff6ad0', n: 'Crit' }, x: { c: '#6a6470', n: 'Blank' } };
  const EL = ['atk', 'fire', 'frost', 'prc', 'psn'];
  const ELD = { atk: 'plain damage', fire: 'half of it splashes on the others', frost: 'chills: its next hit is weaker', prc: 'goes straight through block', psn: 'poison that hurts every turn' };
  const KINDS = {
    blade: { n: 'Blade', main: 'atk', f: v => [['atk', v], ['atk', v], ['atk', v + 1], ['atk', v - 1], ['blk', v - 1], ['x', 0]] },
    ember: { n: 'Ember', main: 'fire', f: v => [['fire', v], ['fire', v], ['fire', v + 1], ['fire', v - 1], ['atk', v - 1], ['x', 0]] },
    frost: { n: 'Frost', main: 'frost', f: v => [['frost', v], ['frost', v + 1], ['frost', v], ['blk', v], ['frost', v - 1], ['x', 0]] },
    storm: { n: 'Storm', main: 'prc', f: v => [['prc', v], ['prc', v - 1], ['prc', v + 1], ['atk', v - 1], ['x', 0], ['x', 0]] },
    venom: { n: 'Venom', main: 'psn', f: v => [['psn', v - 1], ['psn', v], ['atk', v - 1], ['psn', v - 1], ['atk', v], ['x', 0]] },
    bulwark: { n: 'Bulwark', main: 'blk', f: v => [['blk', v], ['blk', v + 1], ['blk', v], ['atk', v - 1], ['hp', v - 1], ['x', 0]] },
    mender: { n: 'Mender', main: 'hp', f: v => [['hp', v], ['hp', v - 1], ['blk', v], ['atk', v - 1], ['hp', v + 1], ['x', 0]] },
    fortune: { n: 'Fortune', main: 'coin', f: v => [['coin', v + 1], ['crit', 2], ['atk', v], ['coin', v], ['blk', v - 1], ['x', 0]] },
  };
  const RAR = ['Plain', 'Fine', 'Grand', 'Mythic'], RARC = ['#c8c8d0', '#5ad8ff', '#c07aff', '#ffb43a'];
  const MAT = ['Iron', 'Steel', 'Mythril', 'Starsteel', 'Voidglass', 'Dawnmetal'];
  function mkDie(kind, v, r, q) {
    const K2 = KINDS[kind], F = K2.f(v).map(([t, n]) => ({ t, v: t === 'x' ? 0 : t === 'crit' ? 2 : Math.max(1, n) }));
    if (r >= 1) { const i = F.findIndex(f => f.t === 'x'); if (i >= 0) F[i] = { t: K2.main, v: Math.max(1, v) }; }
    if (r >= 2) F.forEach(f => { if (f.t !== 'x' && f.t !== 'crit') f.v++; });
    if (r >= 3) { let lo = 0; F.forEach((f, i) => { if (f.t !== 'crit' && (F[lo].t === 'crit' || f.v < F[lo].v)) lo = i; }); F[lo] = { t: 'crit', v: 2 }; F.forEach(f => { if (f.t === K2.main) f.v++; }); }
    return { k: kind, r, q, h: 0, n: (r ? RAR[r] + ' ' : '') + MAT[Math.min(q, MAT.length - 1)] + ' ' + K2.n, f: F };
  }
  function rollRarity(q, bump = 0) { const x = R() * 100 - bump * 12 - q * 3; return x < 2 ? 3 : x < 12 ? 2 : x < 40 ? 1 : 0; }
  const genDie = (q, bump = 0, kind) => mkDie(kind || pick(Object.keys(KINDS)), 2 + Math.round(q * 1.4), rollRarity(q, bump), q);
  const dieAvg = d => d.f.reduce((a, f) => a + f.v, 0) / 6;
  const dieEl = d => KINDS[d.k] ? KINDS[d.k].main : 'atk';
  /* ---------- armour ---------- */
  const SLOTS = ['head', 'body', 'feet', 'charm'], SLOTN = { head: ['Helm', 'Hood', 'Coif'], body: ['Mail', 'Plate', 'Jerkin'], feet: ['Boots', 'Greaves', 'Treads'], charm: ['Amulet', 'Ring', 'Talisman'] };
  function genArmor(q, slot, bump = 0) {
    slot = slot || pick(SLOTS); const r = rollRarity(q, bump), m = 1 + q * .9 + r * .45, A = { slot, r, q, s: {} };
    if (slot === 'head') { A.s.hp = Math.round(4 * m); if (r >= 2) A.s.rr = 1; }
    if (slot === 'body') { A.s.hp = Math.round(7 * m); A.s.blk = Math.round(.9 * m); }
    if (slot === 'feet') { A.s.blk = Math.round(1.4 * m); if (r >= 1) A.s.regen = Math.max(1, Math.round(.6 * m)); }
    if (slot === 'charm') { const c = pick(['thorns', 'gold', 'steal', 'rr']); if (c === 'thorns') A.s.thorns = Math.round(2 * m); if (c === 'gold') A.s.gold = 10 + r * 10 + q * 5; if (c === 'steal') A.s.steal = 10 + r * 6; if (c === 'rr') { A.s.rr = 1; A.s.hp = Math.round(3 * m); } }
    A.n = (r ? RAR[r] + ' ' : '') + ['Leather', 'Iron', 'Steel', 'Mythril', 'Starsteel', 'Voidglass'][Math.min(q, 5)] + ' ' + pick(SLOTN[slot]);
    A.price = Math.round((30 + 30 * q + 45 * q * q) * (1 + r * .6)); return A;
  }
  const STATN = { hp: v => `+${v} max HP`, blk: v => `+${v} block each turn`, rr: v => `+${v} reroll`, regen: v => `heal ${v} each turn`, thorns: v => `${v} thorns`, gold: v => `+${v}% gold`, steal: v => `${v}% lifesteal` };
  const statLines = A => Object.entries(A.s).filter(([, v]) => v).map(([k, v]) => STATN[k](v));
  /* ---------- the dungeon ---------- */
  // each area: its stone, its light, the drifting specks in the air, its monsters and its boss
  const BIO = [
    { n: 'The Crypt', wall: '#3a3040', wall2: '#2c2432', floor: '#241d2a', light: '#ffa03a', air: 'dust', mobs: ['skel', 'rat', 'ghoul', 'cult'], boss: 'boneking' },
    { n: 'Fungal Caves', wall: '#25382f', wall2: '#1b2a24', floor: '#16221d', light: '#5affd0', air: 'spore', mobs: ['spore', 'brute', 'bat', 'puff'], boss: 'mother' },
    { n: 'Ember Forge', wall: '#40241c', wall2: '#2e1914', floor: '#22120e', light: '#ff6a2a', air: 'ember', mobs: ['imp', 'hound', 'sentinel', 'witch'], boss: 'golem' },
    { n: 'Frozen Vault', wall: '#2a3a50', wall2: '#1e2a3c', floor: '#18222e', light: '#9ad8ff', air: 'snow', mobs: ['wolf', 'wraith', 'yeti', 'shard'], boss: 'wyrm' },
    { n: 'The Abyss', wall: '#261c38', wall2: '#1a1428', floor: '#110c1a', light: '#b07aff', air: 'void', mobs: ['eye', 'knight', 'worm', 'priest'], boss: 'crown' },
  ];
  // sh: how it is drawn; c: its colour; af: its weak spots (w), what it resists (r) and what does nothing to it (n);
  // mv: what it does, in turn: [kind, value, extra]
  const MON = {
    skel: { n: 'Skeleton', sh: 'skel', c: '#e8e0cc', hp: 10, xp: 4, g: 6, af: { fire: 'w', psn: 'n' }, mv: [['atk', 4], ['atk', 4], ['blk', 4]] },
    rat: { n: 'Rat Swarm', sh: 'rat', c: '#8a7a70', hp: 7, xp: 3, g: 4, af: { atk: 'w' }, mv: [['multi', 2, 2], ['atk', 3]] },
    ghoul: { n: 'Ghoul', sh: 'ghoul', c: '#7a9a6a', hp: 14, xp: 5, g: 7, af: { fire: 'w', psn: 'r' }, mv: [['psn', 2], ['atk', 3], ['atk', 5]] },
    cult: { n: 'Cultist', sh: 'robe', c: '#8a2a3a', hp: 12, xp: 5, g: 8, af: { prc: 'w', fire: 'r' }, mv: [['buff', 2], ['atk', 4], ['curse', 1]] },
    boneking: { n: 'The Bone King', sh: 'skel', c: '#fff2d0', hp: 80, xp: 40, g: 80, boss: 1, af: { prc: 'w', psn: 'n' }, mv: [['atk', 6], ['summon', 'skel'], ['blk', 7], ['charge'], ['curse', 1]] },
    spore: { n: 'Sporeling', sh: 'shroom', c: '#5ab88a', hp: 10, xp: 5, g: 8, af: { fire: 'w', psn: 'n' }, mv: [['psn', 2], ['atk', 4]] },
    brute: { n: 'Myco Brute', sh: 'brute', c: '#6a8a5a', hp: 22, xp: 8, g: 12, af: { prc: 'w', atk: 'r' }, mv: [['atk', 7], ['blk', 6]] },
    bat: { n: 'Glow Bat', sh: 'bat', c: '#3affd0', hp: 9, xp: 5, g: 8, af: { frost: 'w', psn: 'r' }, mv: [['multi', 2, 3], ['atk', 4]] },
    puff: { n: 'Puffball', sh: 'puff', c: '#d8c86a', hp: 7, xp: 4, g: 6, af: { fire: 'w', atk: 'w' }, mv: [['atk', 3], ['explode', 11]] },
    mother: { n: 'Mother Spore', sh: 'shroom', c: '#3ab88a', hp: 175, xp: 70, g: 160, boss: 1, af: { atk: 'w', psn: 'n', frost: 'r' }, mv: [['psn', 4], ['summon', 'spore'], ['heal', 12], ['atk', 9], ['charge']] },
    imp: { n: 'Imp', sh: 'imp', c: '#ff5a2a', hp: 12, xp: 6, g: 10, af: { frost: 'w', fire: 'n' }, mv: [['atk', 6], ['multi', 3, 2]] },
    hound: { n: 'Magma Hound', sh: 'beast', c: '#c8462a', hp: 18, xp: 8, g: 12, af: { frost: 'w', fire: 'n' }, mv: [['atk', 7], ['burn', 3]] },
    sentinel: { n: 'Forge Sentinel', sh: 'golem', c: '#8a7a70', hp: 28, xp: 10, g: 15, af: { prc: 'w', atk: 'r', fire: 'n' }, mv: [['blk', 10], ['atk', 7]] },
    witch: { n: 'Cinder Witch', sh: 'witch', c: '#ff8a3a', hp: 15, xp: 9, g: 14, af: { atk: 'w', fire: 'n' }, mv: [['burn', 4], ['buff', 2], ['heal', 7]] },
    golem: { n: 'The Slag Golem', sh: 'golem', c: '#ff6a2a', hp: 280, xp: 110, g: 260, boss: 1, af: { frost: 'w', fire: 'n', atk: 'r' }, mv: [['blk', 14], ['atk', 13], ['charge'], ['burn', 5]] },
    wolf: { n: 'Ice Wolf', sh: 'beast', c: '#c8d8e8', hp: 16, xp: 9, g: 14, af: { fire: 'w', frost: 'n' }, mv: [['multi', 4, 2], ['atk', 7]] },
    wraith: { n: 'Frost Wraith', sh: 'wraith', c: '#9ad8ff', hp: 14, xp: 10, g: 15, af: { fire: 'w', atk: 'n', frost: 'n' }, mv: [['curse', 1], ['freeze', 1], ['drain', 6]] },
    yeti: { n: 'Yeti', sh: 'yeti', c: '#f2f4f8', hp: 32, xp: 12, g: 18, af: { fire: 'w', frost: 'n' }, mv: [['atk', 10], ['buff', 2]] },
    shard: { n: 'Shardling', sh: 'shard', c: '#7ad8ff', hp: 9, xp: 8, g: 12, af: { atk: 'w', frost: 'n', prc: 'r' }, mv: [['multi', 3, 3]] },
    wyrm: { n: 'The Rime Wyrm', sh: 'wyrm', c: '#9ad8ff', hp: 470, xp: 160, g: 380, boss: 1, af: { fire: 'w', frost: 'n', prc: 'r' }, mv: [['freeze', 1], ['atk', 15], ['multi', 5, 3], ['charge'], ['curse', 1]] },
    eye: { n: 'Void Eye', sh: 'eye', c: '#b07aff', hp: 15, xp: 11, g: 16, af: { atk: 'w', psn: 'r' }, mv: [['curse', 1], ['atk', 7], ['drain', 6]] },
    knight: { n: 'Shade Knight', sh: 'knight', c: '#5a4a8a', hp: 32, xp: 14, g: 20, af: { prc: 'w', atk: 'r' }, mv: [['blk', 9], ['atk', 11]] },
    worm: { n: 'Mindworm', sh: 'worm', c: '#c86aa8', hp: 13, xp: 11, g: 16, af: { fire: 'w', psn: 'n' }, mv: [['freeze', 1], ['psn', 4]] },
    priest: { n: 'Hollow Priest', sh: 'priest', c: '#6a4a9a', hp: 19, xp: 13, g: 19, af: { atk: 'w', prc: 'r' }, mv: [['heal', 9], ['buff', 3], ['summon', 'eye']] },
    // the Hollow Crown's weak spot moves every turn: the gem on its brow glows the colour of it
    crown: { n: 'The Hollow Crown', sh: 'wraith', c: '#d0a8ff', hp: 680, xp: 230, g: 520, boss: 1, shift: 1, mv: [['curse', 2], ['drain', 11], ['summon', 'knight'], ['charge'], ['multi', 6, 3], ['buff', 3]] },
  };
  const bioOf = f => BIO[Math.floor((f - 1) / 5) % 5], loopOf = f => Math.floor((f - 1) / 25), isBoss = f => f % 5 === 0;
  const ROOMS = { fight: { n: 'Fight', c: '#ff6a5a', d: 'monsters', ic: 'atk' }, elite: { n: 'Elite', c: '#ff5a8a', d: 'tough, better loot', ic: 'skull' }, treasure: { n: 'Treasure', c: '#ffd23f', d: 'gold, maybe gear', ic: 'chest' }, camp: { n: 'Campfire', c: '#ff9a3a', d: 'rest or hone a die', ic: 'fire' }, shrine: { n: 'Shrine', c: '#c07aff', d: 'a blessing', ic: 'crit' }, mystery: { n: '???', c: '#7ad8ff', d: 'who knows', ic: 'q' } };
  const FORGE = [{ n: 'Iron', cost: 50, q: 0 }, { n: 'Steel', cost: 170, q: 1 }, { n: 'Mythril', cost: 480, q: 2 }, { n: 'Starsteel', cost: 1250, q: 3 }, { n: 'Voidglass', cost: 3200, q: 4 }];
  /* ---------- the save ---------- */
  const NEW = () => ({ gold: 40, hp: 30, lv: 1, xp: 0, day: 1, slots: 3, bag: [], armor: { head: null, body: null, feet: null, charm: null }, deep: 0, bosses: 0, kills: {}, stock: [], bounties: [], seen: {}, know: {}, v2: 1,
    dice: [mkDie('blade', 2, 0, 0), mkDie('ember', 2, 0, 0), mkDie('mender', 2, 0, 0)] });
