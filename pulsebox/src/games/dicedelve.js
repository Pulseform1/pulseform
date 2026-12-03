/* Dicedelve: a turn-based dungeon crawler where your weapons are dice. Roll them, lock the good ones, reroll the rest,
   then strike, block, heal, poison or pierce with what you rolled. Each enemy shows what it will do next, so every roll is
   a little puzzle. Floors of three rooms (you pick the door: fights, elites, treasure, campfires, shrines), a boss every
   fifth floor, and at each floor's stairs the question: go deeper with what you carry, or head home and bank it.
   In town you sleep at the inn to heal, roll new weapon dice at the forge, buy armour, and take bounties. Falling in the
   dungeon costs half the gold you were carrying, never your gear: you wake at the inn and go again. */
const GAME = {
  id: 'dicedelve', title: 'Dicedelve', tagline: 'Roll your weapons. Delve deeper. Sleep it off.',
  font: 'Fredoka One', accent: '#ffb43a', accent2: '#7ad8ff', bg: '#120e16', noHud: true, noSkins: true, scoreLabel: 'Deepest floor',
  how: [
    'Your weapons are dice. Roll them, tap dice to lock the good ones, REROLL the rest, then ATTACK with what you rolled.',
    'Swords hit, shields block, hearts heal, bolts pierce armour, drops poison. Three or more of a kind hit much harder.',
    'Every enemy shows what it will do next: block before a big hit, strike when it is busy. A boss waits every fifth floor.',
    'At the stairs, go deeper or head home to bank your gold. Sleep at the inn to heal, roll better dice at the forge, buy armour.',
  ],
  skins: [{ name: 'Classic', price: 0 }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, R = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k, pick = a => a[Math.floor(R() * a.length)];
  /* ---------- dice ---------- */
  const FT = { atk: { c: '#ff6a5a', n: 'Strike' }, blk: { c: '#6ab8ff', n: 'Block' }, hp: { c: '#5cf28a', n: 'Heal' }, prc: { c: '#ffd23f', n: 'Pierce' }, psn: { c: '#c07aff', n: 'Poison' }, coin: { c: '#ffcf4a', n: 'Gold' }, crit: { c: '#ff9a3a', n: 'Crit' }, x: { c: '#6a6470', n: 'Blank' } };
  const KINDS = {
    blade: { n: 'Blade', main: 'atk', f: v => [['atk', v], ['atk', v], ['atk', v + 1], ['atk', v - 1], ['blk', v - 1], ['x', 0]] },
    bulwark: { n: 'Bulwark', main: 'blk', f: v => [['blk', v], ['blk', v + 1], ['blk', v], ['atk', v - 1], ['hp', v - 1], ['x', 0]] },
    mender: { n: 'Mender', main: 'hp', f: v => [['hp', v], ['hp', v - 1], ['blk', v], ['atk', v - 1], ['hp', v + 1], ['x', 0]] },
    venom: { n: 'Venom', main: 'psn', f: v => [['psn', v - 1], ['psn', v], ['atk', v - 1], ['psn', v - 1], ['atk', v], ['x', 0]] },
    storm: { n: 'Storm', main: 'prc', f: v => [['prc', v], ['prc', v - 1], ['prc', v + 1], ['atk', v - 1], ['x', 0], ['x', 0]] },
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
  const BIO = [
    { n: 'The Crypt', wall: '#2e2834', wall2: '#3a3240', floor: '#1e1924', light: '#ff9a3a', mobs: ['skel', 'rat', 'ghoul', 'cult'], boss: 'boneking' },
    { n: 'Fungal Caves', wall: '#1f2c28', wall2: '#283a34', floor: '#151f1c', light: '#5affd0', mobs: ['spore', 'brute', 'bat', 'puff'], boss: 'mother' },
    { n: 'Ember Forge', wall: '#2e1a16', wall2: '#3e221c', floor: '#1e100c', light: '#ff6a2a', mobs: ['imp', 'hound', 'sentinel', 'witch'], boss: 'golem' },
    { n: 'Frozen Vault', wall: '#1e2a3a', wall2: '#283848', floor: '#141c28', light: '#9ad8ff', mobs: ['wolf', 'wraith', 'yeti', 'shard'], boss: 'wyrm' },
    { n: 'The Abyss', wall: '#1a1426', wall2: '#241c34', floor: '#0e0a16', light: '#b07aff', mobs: ['eye', 'knight', 'worm', 'priest'], boss: 'crown' },
  ];
  // sh: how it is drawn; moves: [kind, value, extra]
  const MON = {
    skel: { n: 'Skeleton', sh: 'skel', c: '#e8e0cc', hp: 10, xp: 4, g: 6, mv: [['atk', 4], ['atk', 4], ['blk', 4]] },
    rat: { n: 'Rat Swarm', sh: 'rat', c: '#8a7a70', hp: 7, xp: 3, g: 4, mv: [['multi', 2, 2], ['atk', 3]] },
    ghoul: { n: 'Ghoul', sh: 'blob', c: '#7a9a6a', hp: 14, xp: 5, g: 7, mv: [['psn', 2], ['atk', 3], ['atk', 5]] },
    cult: { n: 'Cultist', sh: 'robe', c: '#8a2a3a', hp: 12, xp: 5, g: 8, mv: [['buff', 2], ['atk', 4], ['curse', 1]] },
    boneking: { n: 'The Bone King', sh: 'skel', c: '#fff2d0', hp: 66, xp: 40, g: 80, boss: 1, mv: [['atk', 6], ['summon', 'skel'], ['blk', 7], ['charge'], ['curse', 1]] },
    spore: { n: 'Sporeling', sh: 'blob', c: '#5ab88a', hp: 10, xp: 5, g: 8, mv: [['psn', 2], ['atk', 4]] },
    brute: { n: 'Myco Brute', sh: 'beast', c: '#6a8a5a', hp: 22, xp: 8, g: 12, mv: [['atk', 7], ['blk', 6]] },
    bat: { n: 'Glow Bat', sh: 'bat', c: '#3affd0', hp: 9, xp: 5, g: 8, mv: [['multi', 2, 3], ['atk', 4]] },
    puff: { n: 'Puffball', sh: 'blob', c: '#d8c86a', hp: 7, xp: 4, g: 6, mv: [['atk', 3], ['explode', 11]] },
    mother: { n: 'Mother Spore', sh: 'blob', c: '#3ab88a', hp: 175, xp: 70, g: 160, boss: 1, mv: [['psn', 4], ['summon', 'spore'], ['heal', 12], ['atk', 9], ['charge']] },
    imp: { n: 'Imp', sh: 'robe', c: '#ff5a2a', hp: 12, xp: 6, g: 10, mv: [['atk', 6], ['multi', 3, 2]] },
    hound: { n: 'Magma Hound', sh: 'beast', c: '#c8462a', hp: 18, xp: 8, g: 12, mv: [['atk', 7], ['burn', 3]] },
    sentinel: { n: 'Forge Sentinel', sh: 'golem', c: '#8a7a70', hp: 28, xp: 10, g: 15, mv: [['blk', 10], ['atk', 7]] },
    witch: { n: 'Cinder Witch', sh: 'robe', c: '#ff8a3a', hp: 15, xp: 9, g: 14, mv: [['burn', 4], ['buff', 2], ['heal', 7]] },
    golem: { n: 'The Slag Golem', sh: 'golem', c: '#ff6a2a', hp: 320, xp: 110, g: 260, boss: 1, mv: [['blk', 14], ['atk', 13], ['charge'], ['burn', 5]] },
    wolf: { n: 'Ice Wolf', sh: 'beast', c: '#c8d8e8', hp: 16, xp: 9, g: 14, mv: [['multi', 4, 2], ['atk', 7]] },
    wraith: { n: 'Frost Wraith', sh: 'wraith', c: '#9ad8ff', hp: 14, xp: 10, g: 15, mv: [['curse', 1], ['freeze', 1], ['drain', 6]] },
    yeti: { n: 'Yeti', sh: 'beast', c: '#f2f4f8', hp: 32, xp: 12, g: 18, mv: [['atk', 10], ['buff', 2]] },
    shard: { n: 'Shardling', sh: 'shard', c: '#7ad8ff', hp: 9, xp: 8, g: 12, mv: [['multi', 3, 3]] },
    wyrm: { n: 'The Rime Wyrm', sh: 'beast', c: '#9ad8ff', hp: 470, xp: 160, g: 380, boss: 1, mv: [['freeze', 1], ['atk', 15], ['multi', 5, 3], ['charge'], ['curse', 1]] },
    eye: { n: 'Void Eye', sh: 'eye', c: '#b07aff', hp: 15, xp: 11, g: 16, mv: [['curse', 1], ['atk', 7], ['drain', 6]] },
    knight: { n: 'Shade Knight', sh: 'golem', c: '#4a3a6a', hp: 32, xp: 14, g: 20, mv: [['blk', 9], ['atk', 11]] },
    worm: { n: 'Mindworm', sh: 'rat', c: '#c86aa8', hp: 13, xp: 11, g: 16, mv: [['freeze', 1], ['psn', 4]] },
    priest: { n: 'Hollow Priest', sh: 'robe', c: '#6a4a9a', hp: 19, xp: 13, g: 19, mv: [['heal', 9], ['buff', 3], ['summon', 'eye']] },
    crown: { n: 'The Hollow Crown', sh: 'wraith', c: '#d0a8ff', hp: 680, xp: 230, g: 520, boss: 1, mv: [['curse', 2], ['drain', 11], ['summon', 'knight'], ['charge'], ['multi', 6, 3], ['buff', 3]] },
  };
  const bioOf = f => BIO[Math.floor((f - 1) / 5) % 5], loopOf = f => Math.floor((f - 1) / 25), isBoss = f => f % 5 === 0;
  const ROOMS = { fight: { n: 'Fight', c: '#ff6a5a', d: 'monsters' }, elite: { n: 'Elite', c: '#ff3a5a', d: 'tough, better loot' }, treasure: { n: 'Treasure', c: '#ffd23f', d: 'gold, maybe gear' }, camp: { n: 'Campfire', c: '#ff9a3a', d: 'rest or hone a die' }, shrine: { n: 'Shrine', c: '#c07aff', d: 'a blessing' }, mystery: { n: '???', c: '#7ad8ff', d: 'who knows' } };
  const FORGE = [{ n: 'Iron', cost: 50, q: 0 }, { n: 'Steel', cost: 170, q: 1 }, { n: 'Mythril', cost: 480, q: 2 }, { n: 'Starsteel', cost: 1250, q: 3 }, { n: 'Voidglass', cost: 3200, q: 4 }];
  /* ---------- the save ---------- */
  const NEW = () => ({ gold: 40, hp: 30, lv: 1, xp: 0, day: 1, slots: 3, bag: [], armor: { head: null, body: null, feet: null, charm: null }, deep: 0, bosses: 0, kills: {}, stock: [], bounties: [], seen: {},
    dice: [mkDie('blade', 2, 0, 0), mkDie('bulwark', 2, 0, 0), mkDie('mender', 2, 0, 0)] });
  let S = null;
  const SV = () => { const s = K.save; if (!s.dd) s.dd = NEW(); return s.dd; }, save = () => { if (!K.bot) K.persist(); };
  const report = () => { K.score = S.deep; try { if (!K.bot && S.deep > 0 && window.parent !== window) window.parent.postMessage({ pbx: 'score', score: S.deep }, location.origin); } catch (e) {} };
  /* ---------- the hero's numbers ---------- */
  function hero() { const H = { max: 30 + (S.lv - 1) * 4, blk: 0, rr: 2, regen: 0, thorns: 0, gold: 0, steal: 0 };
    for (const sl of SLOTS) { const A = S.armor[sl]; if (A) for (const [k, v] of Object.entries(A.s)) H[k === 'hp' ? 'max' : k] += v; }
    if (run) { H.max += run.bl.hp; H.blk += run.bl.blk; H.rr += run.bl.rr; H.gold += run.bl.gold; } return H; }
  const xpNeed = lv => 15 + lv * lv * 7;
  /* ---------- state ---------- */
  let mode = 'town', panel = null, run = null, C = null, room = null, doors = [], loot = null, event = null, sel = null, t = 0, Q = [], msgs = [], heroHit = 0, heroLunge = 0, rolled = null, botT = 0;
  const say = (s, c = '#fff') => { msgs.push({ s, c, t: 0 }); if (msgs.length > 3) msgs.shift(); };
  const after = (d, fn) => Q.push({ t: d, fn });
  /* ---------- town ---------- */
  function restock() { const q = Math.min(S.bosses, 5); S.stock = [0, 1, 2, 3].map(i => genArmor(Math.max(0, q - (i === 0 ? 1 : 0)) + (i === 3 && R() < .5 ? 1 : 0), null, i === 3 ? 1 : 0)); }
  function newBounty() { const reach = Math.min(4, S.bosses), b = BIO[Math.floor(R() * (reach + 1))], tp = pick(['kill', 'kill', 'floor', 'elite', 'gold']), sc = 1 + S.bosses;
    if (tp === 'kill') { const k = pick(b.mobs), n = 4 + Math.floor(R() * 5); return { tp, k, n, at: 0, rw: Math.round((25 + n * 6) * sc), txt: `Slay ${n} ${MON[k].n}${MON[k].n.endsWith('m') ? '' : 's'}` }; }
    if (tp === 'floor') { const n = Math.max(3, S.deep + 1 + Math.floor(R() * 2)); return { tp, n, at: S.deep, rw: Math.round(30 + n * 14), txt: `Reach floor ${n}` }; }
    if (tp === 'elite') { const n = 2 + Math.floor(R() * 2); return { tp, n, at: 0, rw: Math.round(60 * sc + n * 20), txt: `Defeat ${n} elites` }; }
    const n = Math.round(120 * sc / 10) * 10; return { tp: 'gold', n, at: 0, rw: Math.round(n * .4), txt: `Bring home ${n} gold in one trip` }; }
  function fillBounties() { S.bounties = S.bounties.filter(b => !b.claimed); while (S.bounties.length < 3) S.bounties.push(newBounty()); }
  const bounty = (tp, k, n = 1) => { for (const b of S.bounties) { if (b.claimed || b.tp !== tp) continue; if (tp === 'kill' && b.k !== k) continue; if (tp === 'floor') b.at = Math.max(b.at, n); else b.at = Math.min(b.n, b.at + n); } };
  function sleep() { const H = hero(); S.hp = H.max; S.day++; restock(); fillBounties(); save(); say('You sleep like a rock. HP full, the shops have new stock.', '#5cf28a'); K.chime(392, [0, 4, 7, 12]); }
  /* ---------- the run ---------- */
  function enter(f) { run = { f, room: 0, gold: 0, bl: { hp: 0, blk: 0, rr: 0, gold: 0 }, earned: 0 }; if (f > S.deep) { S.deep = f; bounty('floor', null, f); report(); } panel = null; mode = 'map'; newDoors(); if (S.hp < 1) S.hp = 1; K.sfx(180, .4, 'sawtooth', .06, -60); }
  function newDoors() {
    const f = run.f;
    if (isBoss(f)) { doors = ['boss']; return; }
    const W = [['fight', 46], ['elite', f >= 2 ? 13 : 0], ['treasure', 12], ['camp', run.room === 2 ? 22 : 10], ['shrine', 8], ['mystery', 8]], tot = W.reduce((a, w) => a + w[1], 0), one = () => { let x = R() * tot; for (const [k, w] of W) { if ((x -= w) < 0) return k; } return 'fight'; };
    const n = R() < .35 ? 3 : 2; doors = []; let guard = 0; while (doors.length < n && guard++ < 40) { const k = one(); if (!doors.includes(k) || k === 'fight') doors.push(k); } if (!doors.includes('fight') && !doors.includes('elite')) doors[0] = 'fight';
  }
  function openDoor(k) {
    K.sfx(240, .15, 'triangle', .06, 80);
    if (k === 'mystery') k = pick(['fight', 'treasure', 'idol', 'fountain', 'camp']);
    if (k === 'fight' || k === 'elite' || k === 'boss') return fight(k);
    if (k === 'treasure') { const g = gain(Math.round((14 + run.f * 5) * (.8 + R() * .5))); event = { k: 'treasure', txt: `A chest! +${g} gold.` }; if (R() < .55) lootOffer(1, 0); else mode = 'event'; K.chime(659, [0, 4, 7]); return; }
    if (k === 'camp') { event = { k: 'camp' }; mode = 'event'; return; }
    if (k === 'shrine') { const B = [['rr', 1, '+1 reroll every turn'], ['hp', 8, '+8 max HP (and heal 8)'], ['blk', 2, '+2 block every turn'], ['gold', 30, '+30% gold'], ['heal', 0, 'heal to full']]; const a = pick(B); let b = pick(B); while (b === a) b = pick(B); event = { k: 'shrine', opts: [a, b] }; mode = 'event'; return; }
    if (k === 'idol') { event = { k: 'idol' }; mode = 'event'; return; }
    if (k === 'fountain') { const H = hero(), h = Math.round(H.max * .25); S.hp = Math.min(H.max, S.hp + h); event = { k: 'fountain', txt: `A clear fountain. You drink: +${h} HP.` }; mode = 'event'; return; }
  }
  function gain(g) { g = Math.round(g * (1 + hero().gold / 100)); run.gold += g; run.earned += g; return g; }
  function nextRoom() { loot = null; event = null; C = null; run.room++; if (run.room >= 3 || isBoss(run.f)) { mode = 'stairs'; return; } mode = 'map'; newDoors(); }
  function deeper() { run.f++; run.room = 0; if (run.f > S.deep) { S.deep = run.f; bounty('floor', null, run.f); report(); } mode = 'map'; newDoors(); save(); K.sfx(140, .5, 'sawtooth', .05, -40); }
  function goHome() { S.gold += run.gold; bounty('gold', null, run.gold); say(`Home safe: +${run.gold} gold banked. Sleep at the inn to heal.`, '#ffd23f'); run = null; mode = 'town'; panel = null; save(); K.chime(523, [0, 4, 7]); }
  /* ---------- combat ---------- */
  const SPOTS = { 1: [[880, 400]], 2: [[770, 405], [1040, 405]], 3: [[700, 415], [890, 380], [1080, 415]] };
  // (mercy: a boss that keeps beating you starts weaker each time, down to 60% of its HP)
  function mkEnemy(k, f, elite) { const M = MON[k], lf = (f - 1) % 5, lo = loopOf(f), bi = Math.floor((f - 1) / 5), hs = M.boss ? 1 + lo * 1.1 : (1 + lf * .12) * (1 + bi * .27), ds = M.boss ? 1 + lo * .55 : (1 + lf * .07) * (1 + bi * .2);   // (deeper areas grow faster than the gear: two to four trips an area)
    const mercy = M.boss ? Math.max(.6, 1 - .08 * ((S.tries || {})[k] || 0)) : 1, hp = Math.round(M.hp * hs * (elite ? 1.7 : 1) * mercy); return { k, n: (elite ? 'Elite ' : '') + M.n, sh: M.sh, c: M.c, hp, max: hp, blk: 0, str: 0, psn: 0, ds: ds * (elite ? 1.3 : 1), mv: null, mi: Math.floor(R() * M.mv.length), boss: !!M.boss, elite, hit: 0, lunge: 0, dead: false, x: 0, y: 0, die: 0 }; }
  function place() { const L = C.en.filter(e => !e.dead), P = SPOTS[Math.min(3, L.length)] || SPOTS[3]; L.forEach((e, i) => { const p = e.boss && L.length === 1 ? [900, 350] : P[i] || [700 + i * 120, 420]; e.tx = p[0]; e.ty = p[1]; if (!e.x) { e.x = p[0] + 300; e.y = p[1]; } }); }
  function fight(kind) {
    const f = run.f, B = bioOf(f), en = [];
    if (kind === 'boss') en.push(mkEnemy(B.boss, f));
    else { en.push(mkEnemy(pick(B.mobs), f, kind === 'elite')); const n2 = kind === 'elite' ? (f % 5 >= 3 && R() < .4 ? 1 : 0) : (R() < .25 + (f % 5) * .12 ? 1 : 0) + (f % 5 >= 3 && R() < .3 ? 1 : 0); for (let i = 0; i < n2; i++) en.push(mkEnemy(pick(B.mobs), f)); }
    C = { en, kind, dice: S.dice.map(d => ({ d, fi: 0, lock: false, spin: 0, cursed: false })), rr: 0, phase: 'busy', tgt: 0, pblk: 0, ppsn: 0, curse: 0, frozen: 0, turn: 0, flash: null };
    if (kind === 'boss') { C.bossK = en[0].k; C.bossN = en[0].n; }
    en.forEach(intent); place(); mode = 'combat';
    if (kind === 'boss') { const tr = (S.tries || {})[en[0].k] || 0; say(tr ? `${en[0].n} rises… still hurt from your last fight (-${Math.round(Math.min(.4, tr * .08) * 100)}% HP)` : `${en[0].n} rises!`, '#ff6a5a'); K.shake(8); K.sfx(70, .9, 'sawtooth', .1, -30); } else if (kind === 'elite') say('An elite blocks the way!', '#ff3a5a');
    after(.6, pTurn);
  }
  const mvVal = (e, m) => { const v = m[1] || 0; return ['atk', 'multi', 'drain', 'explode'].includes(m[0]) ? Math.round(v * e.ds) + e.str : ['blk', 'heal'].includes(m[0]) ? Math.round(v * (.7 + e.ds * .3)) : ['psn', 'burn'].includes(m[0]) ? Math.round(v * (.8 + e.ds * .2)) : v; };
  function intent(e) {
    const M = MON[e.k];
    if (e.charged) { const big = Math.max(...M.mv.filter(m => m[0] === 'atk').map(m => m[1]), 6); e.mv = ['atk', Math.round(big * 2.4)]; e.charged = false; e.big = true; return; }
    e.big = false; e.mi = (e.mi + 1 + (R() < .25 ? 1 : 0)) % M.mv.length; e.mv = M.mv[e.mi];
    if (e.mv[0] === 'summon' && C && C.en.filter(q => !q.dead).length >= 3) e.mv = ['atk', M.mv.find(m => m[0] === 'atk') ? M.mv.find(m => m[0] === 'atk')[1] : 6];
  }
  function rollOne(c) { c.fi = Math.floor(R() * 6); c.spin = .35 + R() * .25; }
  function pTurn() {
    if (!C) return; C.turn++; const H = hero();
    if (C.ppsn > 0) { hurtHero(C.ppsn, true); K.pop(260, 300, '-' + C.ppsn, '#c07aff', 30); C.ppsn--; if (S.hp <= 0) return lose(); }
    if (H.regen) healHero(H.regen);
    C.pblk = H.blk; C.rr = Math.max(0, H.rr - C.frozen); if (C.frozen) say('Frozen! One fewer reroll this turn.', '#9ad8ff'); C.frozen = 0;
    C.dice.forEach(c => { c.lock = false; c.cursed = false; rollOne(c); });
    if (C.curse) { const free = C.dice.slice().sort(() => R() - .5).slice(0, Math.min(C.curse, C.dice.length - 1)); free.forEach(c => { c.cursed = true; c.lock = true; }); say(`Cursed! ${free.length} die can't be used this turn.`, '#c07aff'); C.curse = 0; }
    for (let i = 0; i < 4; i++) K.noise(.03, .05, 1800 + i * 300);
    C.phase = 'roll';
  }
  function reroll() { if (!C || C.phase !== 'roll' || C.rr <= 0) return; const free = C.dice.filter(c => !c.lock); if (!free.length) { say('Unlock a die to reroll it', '#ffb36a'); return; } C.rr--; free.forEach(rollOne); for (let i = 0; i < 3; i++) K.noise(.03, .05, 2000 + i * 400); }
  function totals() {
    const T = { atk: 0, blk: 0, hp: 0, prc: 0, psn: 0, coin: 0, crit: 0 }, N = { atk: 0, blk: 0, hp: 0, prc: 0, psn: 0, coin: 0 }, combo = [];
    for (const c of C.dice) { if (c.cursed) continue; const F = c.d.f[c.fi]; if (F.t === 'x') continue; if (F.t === 'crit') { T.crit++; continue; } T[F.t] += F.v; N[F.t]++; }
    for (const k in N) if (N[k] >= 3) { const m = 1 + (N[k] - 2) * .5; T[k] = Math.round(T[k] * m); combo.push(`${N[k] >= 5 ? 'JACKPOT' : N[k] + ' of a kind'} ${FT[k].n} ×${m}`); }
    if (T.crit) { const m = 1 + T.crit; T.atk *= m; T.prc *= m; combo.push(`Crit ×${m}`); }
    return { T, combo };
  }
  const alive = () => C.en.filter(e => !e.dead), target = () => { const L = alive(); return L.find(e => e === C.en[C.tgt]) || L[0]; };
  function hurtEnemy(e, d, pierce) { if (e.dead || d <= 0) return 0; let left = d; if (!pierce && e.blk > 0) { const b = Math.min(e.blk, left); e.blk -= b; left -= b; if (b) K.sfx(320, .06, 'triangle', .06); }
    e.hp -= left; e.hit = .25; K.pop(e.x, e.y - 90, '-' + d, pierce ? '#ffd23f' : '#ff6a5a', 36); K.burst(e.x, e.y - 30, [e.c, '#fff'], 10, 260); if (left > 0) K.sfx(140, .1, 'square', .08, -60);
    if (e.hp <= 0) kill(e); return left; }
  function kill(e) { e.dead = true; e.hp = 0; e.die = 1; S.kills[e.k] = (S.kills[e.k] || 0) + 1; bounty('kill', e.k); if (e.elite) bounty('elite'); K.burst(e.x, e.y - 40, [e.c, '#ffd23f', '#fff'], 30, 420); K.sfx(90, .3, 'sawtooth', .07, -50);
    if (!S.seen[e.k]) { S.seen[e.k] = 1; const g = gain(10); say(`New in your bestiary: ${MON[e.k].n} (+${g} gold)`, '#7ad8ff'); } }
  function hurtHero(d, nob) { let left = d; if (!nob && C.pblk > 0) { const b = Math.min(C.pblk, left); C.pblk -= b; left -= b; if (b) { K.sfx(420, .06, 'triangle', .07); K.pop(300, 330, 'blocked ' + b, '#6ab8ff', 24); } }
    if (left > 0) { S.hp -= left; heroHit = .3; K.shake(Math.min(10, 3 + left * .5)); K.flash('#ff2a2a', .15); K.pop(260, 300, '-' + left, '#ff6a5a', 40); K.sfx(110, .15, 'square', .1, -50); } return left; }
  function healHero(h) { const H = hero(), b = S.hp; S.hp = Math.min(H.max, S.hp + h); if (S.hp > b) K.pop(260, 280, '+' + (S.hp - b), '#5cf28a', 32); }
  function attack() {
    if (!C || C.phase !== 'roll') return; C.phase = 'busy'; const { T, combo } = totals(), H = hero(); heroLunge = .35;
    if (combo.length) { say(combo.join(' · '), '#ffd23f'); K.chime(523, [0, 7, 12]); }
    let d = .1;
    if (T.blk) after(d, () => { C.pblk += T.blk; K.pop(300, 330, '+' + T.blk + ' block', '#6ab8ff', 26); K.sfx(380, .08, 'triangle', .07); }), d = .25;
    if (T.hp) after(d, () => { healHero(T.hp); K.chime(784, [0, 4]); }), d = .25;
    if (T.coin) after(d, () => { const g = gain(T.coin); K.pop(300, 250, '+' + g + 'g', '#ffd23f', 28); K.sfx(990, .08, 'triangle', .06); }), d = .25;
    if (T.atk || T.prc || T.psn) after(d, () => { const e = target(); if (!e) return; e.lunge = 0; let dealt = 0; if (T.atk) dealt += hurtEnemy(e, T.atk); const e2 = !e.dead ? e : target(); if (T.prc && e2) dealt += hurtEnemy(e2, T.prc, true); const e3 = target(); if (T.psn && e3) { e3.psn += T.psn; K.pop(e3.x + 40, e3.y - 120, '+' + T.psn + ' poison', '#c07aff', 24); }
      if (H.steal && dealt) healHero(Math.max(1, Math.round(dealt * H.steal / 100))); place(); });
    after(d + .45, () => { if (!alive().length) return win(); enemyTurn(); });
  }
  function enemyTurn() {
    const L = alive(); let d = 0; const H = hero();
    L.forEach(e => { after(d, () => act(e, H)); d = .55; });
    after(.6, () => { if (S.hp <= 0) return lose(); if (!alive().length) return win(); C.en.forEach(e => { if (!e.dead) intent(e); }); C.en = C.en.filter(e => !e.dead || e.die > 0); place(); pTurn(); });
  }
  function act(e, H) {
    if (e.dead || S.hp <= 0) return; e.blk = 0;
    if (e.psn > 0) { e.hp -= e.psn; K.pop(e.x, e.y - 100, '-' + e.psn, '#c07aff', 30); e.psn--; e.hit = .2; if (e.hp <= 0) { kill(e); return; } }
    const M = MON[e.k], m = e.mv, v = mvVal(e, m), k = m[0];
    if (e.boss && !e.rage && e.hp < e.max / 2) { e.rage = true; e.str += 3; say(`${e.n} is enraged!`, '#ff3a5a'); K.shake(6); }
    const hit = dd => { e.lunge = .3; const got = hurtHero(dd); if (got > 0 && H.thorns) hurtEnemy(e, H.thorns, true); return got; };
    if (k === 'atk') hit(v);
    else if (k === 'multi') { for (let i = 0; i < (m[2] || 2); i++) after(i * .14, () => { if (!e.dead && S.hp > 0) hit(v); }); }
    else if (k === 'blk') { e.blk += v; K.pop(e.x, e.y - 110, '+' + v + ' block', '#6ab8ff', 24); }
    else if (k === 'psn' || k === 'burn') { C.ppsn += v; K.pop(260, 300, `+${v} ${k === 'burn' ? 'burn' : 'poison'}`, k === 'burn' ? '#ff8a3a' : '#c07aff', 26); e.lunge = .2; }
    else if (k === 'buff') { e.str += v; K.pop(e.x, e.y - 110, 'stronger +' + v, '#ff9a3a', 24); }
    else if (k === 'curse') { C.curse += v; K.pop(260, 300, 'cursed!', '#c07aff', 28); }
    else if (k === 'freeze') { C.frozen += v; K.pop(260, 300, 'frozen!', '#9ad8ff', 28); }
    else if (k === 'charge') { e.charged = true; K.pop(e.x, e.y - 110, 'CHARGING!', '#ff3a5a', 30); K.sfx(200, .5, 'sawtooth', .06, 200); }
    else if (k === 'heal') { e.hp = Math.min(e.max, e.hp + v); K.pop(e.x, e.y - 110, '+' + v, '#5cf28a', 28); }
    else if (k === 'drain') { const got = hit(v); e.hp = Math.min(e.max, e.hp + Math.max(2, got)); }
    else if (k === 'explode') { hit(v); kill(e); K.burst(e.x, e.y - 30, ['#ffd23f', '#ff6a2a', '#fff'], 40, 500); }
    else if (k === 'summon' && alive().length >= 3) { e.blk += Math.round(6 * e.ds); K.pop(e.x, e.y - 110, 'guards', '#6ab8ff', 24); }
    else if (k === 'summon') { const n = mkEnemy(m[1], run.f); n.x = e.x; n.y = e.y; intent(n); C.en.push(n); place(); K.pop(e.x, e.y - 110, 'summons!', '#ff9a3a', 26); }
  }
  function win() {
    if (!C || C.phase === 'won') return; C.phase = 'won'; const H = hero();
    let g = 0, xp = 0; for (const e of C.en) { const M = MON[e.k]; g += M.g * (e.elite ? 2 : 1) * e.ds; xp += M.xp * (e.elite ? 2 : 1) * e.ds; }
    g = gain(Math.round(g * (.85 + R() * .3))); xp = Math.round(xp); S.xp += xp; let up = false; while (S.xp >= xpNeed(S.lv)) { S.xp -= xpNeed(S.lv); S.lv++; up = true; }
    if (up) { S.hp += 4; say(`Level up! You are level ${S.lv}: +4 max HP.`, '#5cf28a'); K.chime(523, [0, 4, 7, 12, 16]); }
    K.chime(659, [0, 4, 7]); say(`Victory! +${g} gold, +${xp} XP`, '#ffd23f');
    if (C.kind === 'boss') { if (S.tries) delete S.tries[C.bossK]; S.bosses = Math.max(S.bosses, Math.floor(run.f / 5)); bounty('boss'); K.shake(10); K.burst(640, 300, ['#ffd23f', '#fff', '#ffb43a'], 90, 700); say(`${C.bossN} is defeated! A checkpoint opens on floor ${run.f + 1}, and the forge learns a new metal.`, '#ffd23f'); }
    save(); after(.9, () => { if (C.kind === 'boss' || C.kind === 'elite') lootOffer(3, C.kind === 'boss' ? 2 : 1); else if (R() < .32) lootOffer(2, 0); else nextRoom(); });
  }
  function lose() { if (!C || C.phase === 'lost') return; C.phase = 'lost'; if (C.kind === 'boss') { S.tries = S.tries || {}; S.tries[C.bossK] = (S.tries[C.bossK] || 0) + 1; } Q = []; K.shake(12); K.sfx(60, 1.2, 'sawtooth', .1, -30); mode = 'dead'; }
  function wake() { const kept = Math.floor(run.gold / 2); S.gold += kept; S.hp = hero().max; S.day++; restock(); fillBounties(); say(`You wake at the inn. You kept ${kept} gold. Your gear is safe.`, '#ffd23f'); run = null; C = null; mode = 'town'; panel = null; save(); }
  function lootOffer(n, bump) { const q = Math.min(5, Math.floor((run.f - 1) / 5) + (bump > 1 ? 1 : 0)); loot = []; for (let i = 0; i < n; i++) loot.push(R() < .55 ? { die: genDie(q, bump) } : { arm: genArmor(q, null, bump) }); mode = 'loot'; }
  function takeLoot(L) {
    if (L.die) { const free = S.dice.length < S.slots; if (free) S.dice.push(L.die); else if (S.bag.length < 8) S.bag.push(L.die); else { const g = gain(15); say(`Your bag is full: sold for ${g} gold`, '#ffb36a'); } if (free || S.bag.length <= 8) say(`${L.die.n} ${free ? 'equipped' : 'is in your bag (swap it in at the forge)'}`, '#7ad8ff'); }
    if (L.arm) { const old = S.armor[L.arm.slot]; S.armor[L.arm.slot] = L.arm; if (old) { const g = gain(Math.round(old.price * .3)); say(`Wearing ${L.arm.n}. Old one sold: +${g} gold`, '#7ad8ff'); } else say(`Wearing ${L.arm.n}`, '#7ad8ff'); }
    K.chime(784, [0, 4, 7]); save(); if (event && event.k === 'treasure') { event = null; } nextRoom();
  }
  /* ---------- the forge ---------- */
  const honeCost = d => Math.round(20 * Math.pow(1 + dieAvg(d), 1.35) * (1 + d.h * .35));
  function hone(d) { const c = honeCost(d); if (S.gold < c) return say('Not enough gold', '#ff8a8a'); if (d.h >= 6) return say('That die is fully honed', '#ffb36a'); S.gold -= c; d.h++; let lo = -1; d.f.forEach((f, i) => { if (f.t !== 'x' && f.t !== 'crit' && (lo < 0 || f.v < d.f[lo].v)) lo = i; }); if (lo >= 0) d.f[lo].v++; K.sfx(880, .08, 'square', .06); K.sfx(1320, .08, 'square', .05, 0, .08); say(`Honed: ${d.n} is stronger (+1 on a face)`, '#ffd23f'); save(); }
  function forgeRoll(T) { if (S.bosses < T.q) return; if (S.gold < T.cost) return say('Not enough gold', '#ff8a8a'); if (S.dice.length >= S.slots && S.bag.length >= 8) return say('Your bag is full: scrap a die first', '#ffb36a');
    S.gold -= T.cost; const d = genDie(T.q); rolled = { d, t: 0 }; if (S.dice.length < S.slots) S.dice.push(d); else S.bag.push(d); K.chime(392 + d.r * 120, [0, 4, 7, 12]); K.burst(640, 300, [RARC[d.r], '#fff'], 30 + d.r * 20, 420); if (d.r >= 2) K.shake(4); save(); }
  function swap(a, b) { const A = a.where === 'dice' ? S.dice : S.bag, B = b.where === 'dice' ? S.dice : S.bag; if (a.where === b.where) return; const x = A[a.i], y = B[b.i]; if (y) { A[a.i] = y; B[b.i] = x; } else { B.push(x); A.splice(a.i, 1); } if (!S.dice.length) { S.dice.push(S.bag.shift()); } K.sfx(500, .06, 'triangle', .06); save(); }
  /* ---------- input ---------- */
  let btns = [];
  GAME.down = (x, y) => { K.audio && K.audio(); for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; } } };
  GAME.key = (c, d) => { if (!d) return; if (mode === 'combat' && C && C.phase === 'roll') { if (c === 'Space' || c === 'Enter') attack(); if (c === 'KeyR') reroll(); const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4 }[c]; if (n != null && C.dice[n] && !C.dice[n].cursed) { C.dice[n].lock = !C.dice[n].lock; K.sfx(600, .04, 'square', .04); } } };
  GAME.esc = () => { if (mode === 'town' && panel) { panel = null; sel = null; return true; } return false; };
  /* ---------- kit hooks ---------- */
  GAME.reset = () => {
    S = SV(); if (!S.stock.length) restock(); if (!S.bounties.length) fillBounties(); mode = 'town'; panel = null; run = null; C = null; Q = []; msgs = []; loot = null; event = null; sel = null; report();
    if (K.bot) { S = NEW(); S.lv = 4; S.dice = [genDie(1, 1, 'blade'), genDie(1, 0, 'bulwark'), genDie(1, 1, 'storm'), genDie(1, 0, 'venom')]; S.slots = 4; S.hp = 50; S.armor.body = genArmor(1, 'body'); enter(3); run.room = 1; fight(R() < .5 ? 'elite' : 'fight'); }
  };
  GAME.update = dt => {
    t += dt; for (const m of msgs) m.t += dt; msgs = msgs.filter(m => m.t < 3.4);
    heroHit = Math.max(0, heroHit - dt); heroLunge = Math.max(0, heroLunge - dt); if (rolled) { rolled.t += dt; if (rolled.t > 3) rolled = null; }
    if (Q.length) { Q[0].t -= dt; while (Q.length && Q[0].t <= 0) { const s = Q.shift(); s.fn(); if (Q.length && Q[0].t > 0) break; } }
    if (C) { for (const c of C.dice) c.spin = Math.max(0, c.spin - dt); for (const e of C.en) { e.hit = Math.max(0, e.hit - dt); e.lunge = Math.max(0, e.lunge - dt); if (e.dead) e.die = Math.max(0, e.die - dt * 1.5); e.x += ((e.tx || e.x) - e.x) * Math.min(1, dt * 6); e.y += ((e.ty || e.y) - e.y) * Math.min(1, dt * 6); } }
  };
  // the attract demo: locks the useful dice, rerolls the rest, fights on
  GAME.bot = dt => {
    if ((botT -= dt) > 0) return; botT = .7;
    if (mode === 'combat' && C && C.phase === 'roll') { const e = target(), danger = e && e.mv && ['atk', 'multi', 'drain', 'explode'].includes(e.mv[0]) && mvVal(e, e.mv) > 6;
      C.dice.forEach(c => { const F = c.d.f[c.fi]; c.lock = c.cursed || (F.t !== 'x' && (F.v >= 3 || (danger && F.t === 'blk'))); }); if (C.rr > 0 && C.dice.some(c => !c.lock)) reroll(); else attack(); return; }
    if (mode === 'loot' && loot) return takeLoot(loot[0]);
    if (mode === 'map') return openDoor(doors.includes('fight') ? 'fight' : doors[0]);
    if (mode === 'event') { if (event.k === 'camp') { healHero(Math.round(hero().max * .35)); } event = null; return nextRoom(); }
    if (mode === 'stairs') return run.f % 5 === 4 ? goHome() : deeper();
    if (mode === 'dead' || mode === 'town') { GAME.reset(); }
  };
  /* ---------- drawing helpers ---------- */
  const F = (px, w = 800) => `${w} ${px}px Nunito, sans-serif`, D = px => `${px}px "Fredoka One", sans-serif`;
  function tx(g, s, x, y, font, c, al = 'center', st) { g.font = font; g.textAlign = al; g.textBaseline = 'middle'; if (st) { g.lineWidth = st; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineJoin = 'round'; g.strokeText(s, x, y); } g.fillStyle = c; g.fillText(s, x, y); }
  function rr(g, x, y, w, h, r, fill, stroke, lw = 2) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
  function button(g, x, y, w, h, label, fn, o = {}) {
    const dis = o.dis; btns.push({ x, y, w, h, fn: dis ? () => { if (o.why) say(o.why, '#ff8a8a'); } : fn });
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(x, y + 5, w, h, 12); g.fill();
    const c = dis ? '#3a3440' : o.col || '#ffb43a', gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c); gr.addColorStop(1, shade(c, -.22)); rr(g, x, y, w, h, 12, gr, 'rgba(255,255,255,.18)', 1.5);
    g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.roundRect(x + 6, y + 4, w - 12, h * .3, 8); g.fill();
    const tc = dis ? '#8a8490' : o.tc || '#1a1220'; tx(g, label, x + w / 2, y + h / 2 + (o.sub ? -8 : 1), D(o.px || Math.min(22, h * .36)), tc); if (o.sub) tx(g, o.sub, x + w / 2, y + h / 2 + 14, F(12), tc);
  }
  function shade(c, k) { const n = parseInt(c.slice(1), 16), f = v => cl(Math.round(v + (k < 0 ? v * k : (255 - v) * k)), 0, 255); return '#' + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); }
  // a small picture for each face and each intent
  function icon(g, k, x, y, s, col) {
    g.save(); g.translate(x, y); g.fillStyle = col || (FT[k] ? FT[k].c : '#fff'); g.strokeStyle = col || (FT[k] ? FT[k].c : '#fff'); g.lineWidth = s * .14; g.lineCap = 'round'; g.lineJoin = 'round';
    if (k === 'atk' || k === 'multi') { g.rotate(-Math.PI / 4); g.fillRect(-s * .07, -s * .55, s * .14, s * .8); g.beginPath(); g.moveTo(-s * .07, -s * .55); g.lineTo(0, -s * .7); g.lineTo(s * .07, -s * .55); g.fill(); g.fillRect(-s * .28, s * .22, s * .56, s * .1); g.fillRect(-s * .05, s * .3, s * .1, s * .25); }
    else if (k === 'blk') { g.beginPath(); g.moveTo(0, -s * .55); g.lineTo(s * .45, -s * .35); g.quadraticCurveTo(s * .45, s * .3, 0, s * .58); g.quadraticCurveTo(-s * .45, s * .3, -s * .45, -s * .35); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-s * .05, -s * .4, s * .1, s * .8); }
    else if (k === 'hp' || k === 'heal') { g.beginPath(); g.moveTo(0, s * .5); g.bezierCurveTo(-s * .7, 0, -s * .4, -s * .6, 0, -s * .22); g.bezierCurveTo(s * .4, -s * .6, s * .7, 0, 0, s * .5); g.fill(); }
    else if (k === 'prc') { g.beginPath(); g.moveTo(s * .12, -s * .6); g.lineTo(-s * .3, s * .08); g.lineTo(0, s * .08); g.lineTo(-s * .12, s * .6); g.lineTo(s * .3, -s * .08); g.lineTo(0, -s * .08); g.closePath(); g.fill(); }
    else if (k === 'psn') { g.beginPath(); g.moveTo(0, -s * .55); g.quadraticCurveTo(s * .45, s * .05, s * .3, s * .3); g.arc(0, s * .25, s * .32, 0, Math.PI); g.quadraticCurveTo(-s * .45, s * .05, 0, -s * .55); g.fill(); }
    else if (k === 'burn') { g.beginPath(); g.moveTo(0, -s * .6); g.quadraticCurveTo(s * .5, -s * .1, s * .3, s * .4); g.quadraticCurveTo(0, s * .6, -s * .3, s * .4); g.quadraticCurveTo(-s * .5, -s * .1, 0, -s * .6); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, s * .25, s * .16, 0, TAU); g.fill(); }
    else if (k === 'coin') { g.beginPath(); g.arc(0, 0, s * .45, 0, TAU); g.fill(); g.fillStyle = 'rgba(120,80,0,.5)'; g.beginPath(); g.arc(0, 0, s * .28, 0, TAU); g.fill(); }
    else if (k === 'crit') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * .22 : s * .55; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); }
    else if (k === 'x') { g.globalAlpha = .6; g.fillRect(-s * .25, -s * .05, s * .5, s * .1); }
    else if (k === 'buff') { g.beginPath(); g.moveTo(0, -s * .55); g.lineTo(s * .4, 0); g.lineTo(s * .15, 0); g.lineTo(s * .15, s * .5); g.lineTo(-s * .15, s * .5); g.lineTo(-s * .15, 0); g.lineTo(-s * .4, 0); g.closePath(); g.fill(); }
    else if (k === 'curse') { g.beginPath(); g.arc(0, -s * .08, s * .4, 0, TAU); g.fill(); g.fillRect(-s * .25, s * .2, s * .5, s * .28); g.fillStyle = '#1a1220'; g.beginPath(); g.arc(-s * .15, -s * .1, s * .1, 0, TAU); g.arc(s * .15, -s * .1, s * .1, 0, TAU); g.fill(); }
    else if (k === 'freeze') { for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, -s * .55); g.lineTo(0, s * .55); g.moveTo(-s * .15, -s * .4); g.lineTo(0, -s * .25); g.lineTo(s * .15, -s * .4); g.stroke(); g.restore(); } }
    else if (k === 'charge') { g.beginPath(); g.arc(0, 0, s * .45, 0, TAU * .8); g.stroke(); g.fillRect(-s * .06, -s * .3, s * .12, s * .34); g.beginPath(); g.arc(0, s * .25, s * .07, 0, TAU); g.fill(); }
    else if (k === 'drain') { g.beginPath(); g.moveTo(-s * .4, -s * .4); g.lineTo(-s * .2, s * .5); g.lineTo(0, -s * .1); g.lineTo(s * .2, s * .5); g.lineTo(s * .4, -s * .4); g.closePath(); g.fill(); }
    else if (k === 'summon') { g.fillRect(-s * .08, -s * .45, s * .16, s * .9); g.fillRect(-s * .45, -s * .08, s * .9, s * .16); }
    else if (k === 'explode') { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? s * .25 : s * .58; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); }
    g.restore();
  }
  const INTC = { atk: '#ff6a5a', multi: '#ff6a5a', blk: '#6ab8ff', psn: '#c07aff', burn: '#ff8a3a', buff: '#ff9a3a', curse: '#c07aff', freeze: '#9ad8ff', charge: '#ff3a5a', heal: '#5cf28a', drain: '#ff4a7a', summon: '#ffd23f', explode: '#ffd23f' };
  function drawDie(g, d, fi, x, y, s, o = {}) {
    const face = d.f[o.spin ? Math.floor(t * 30 + x) % 6 : fi], c = RARC[d.r];
    g.save(); g.translate(x, y); if (o.spin) g.rotate(Math.sin(t * 40 + x) * .25 * o.spin * 3);
    if (o.lock) { g.shadowColor = '#ffd23f'; g.shadowBlur = 16; }
    const gr = g.createLinearGradient(0, -s / 2, 0, s / 2); gr.addColorStop(0, o.cursed ? '#3a2a44' : '#fbf6ee'); gr.addColorStop(1, o.cursed ? '#22182a' : '#d8d0c4');
    rr(g, -s / 2, -s / 2, s, s, s * .18, gr, o.lock ? '#ffd23f' : c, o.lock ? 5 : 3.5); g.shadowBlur = 0;
    if (o.cursed) { icon(g, 'curse', 0, -s * .05, s * .5, '#c07aff'); }
    else { icon(g, face.t, 0, -s * .1, s * .5); if (face.t !== 'x') tx(g, face.t === 'crit' ? '×2' : String(face.v), 0, s * .3, D(s * .26), '#1a1220'); }
    if (o.lock && !o.cursed) { g.fillStyle = '#ffd23f'; g.beginPath(); g.roundRect(s * .22, -s * .58, s * .3, s * .24, 4); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.beginPath(); g.arc(s * .37, -s * .58, s * .09, Math.PI, 0); g.stroke(); }
    g.restore();
  }
  function faceStrip(g, d, x, y, w) { const s = w / 6; d.f.forEach((f, i) => { const cx = x + s * (i + .5); rr(g, cx - s * .45, y - s * .45, s * .9, s * .9, 5, 'rgba(255,255,255,.9)'); icon(g, f.t, cx, y - s * .1, s * .45); if (f.t !== 'x') tx(g, f.t === 'crit' ? '×2' : String(f.v), cx, y + s * .26, D(s * .3), '#1a1220'); }); }
  function dieCard(g, d, x, y, w, h, o = {}) {
    const on = o.sel; rr(g, x, y, w, h, 12, on ? 'rgba(255,210,63,.18)' : 'rgba(255,255,255,.06)', on ? '#ffd23f' : RARC[d.r], on ? 3 : 2);
    const best = d.f.reduce((a, f, i) => f.v > d.f[a].v ? i : a, 0);
    if (h >= 110) { drawDie(g, d, best, x + 40, y + 42, 54); tx(g, d.n, x + 76, y + 22, D(14), RARC[d.r], 'left'); tx(g, `${KINDS[d.k].n} die${d.h ? ' · honed ' + d.h : ''}`, x + 76, y + 44, F(12), '#bfb8c8', 'left'); }
    else tx(g, d.n + (d.h ? `  · honed ${d.h}` : ''), x + 12, y + 16, D(14), RARC[d.r], 'left');
    faceStrip(g, d, x + 10, y + h - (h >= 110 ? 26 : 30), Math.min(w - 20, h >= 110 ? 999 : 270)); if (o.fn) btns.push({ x, y, w, h, fn: o.fn });
  }
  function armCard(g, A, x, y, w, h, o = {}) {
    rr(g, x, y, w, h, 12, o.sel ? 'rgba(255,210,63,.18)' : 'rgba(255,255,255,.06)', A ? RARC[A.r] : 'rgba(255,255,255,.12)', 2);
    tx(g, (o.slot || (A && A.slot) || '').toUpperCase(), x + 12, y + 16, F(11, 900), '#8a8490', 'left');
    if (!A) { tx(g, 'empty', x + w / 2, y + h / 2 + 6, F(14), '#5a5460'); return; }
    armorPic(g, A.slot, x + w - 34, y + 34, 26, RARC[A.r]); tx(g, A.n, x + 12, y + 36, D(14), RARC[A.r], 'left'); statLines(A).forEach((s, i) => tx(g, s, x + 12, y + 58 + i * 18, F(13), '#e8e0f0', 'left'));
    if (o.fn) btns.push({ x, y, w, h, fn: o.fn });
  }
  function armorPic(g, slot, x, y, s, c) { g.save(); g.translate(x, y); g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 3;
    if (slot === 'head') { g.beginPath(); g.arc(0, 0, s * .6, Math.PI, 0); g.lineTo(s * .6, s * .4); g.lineTo(-s * .6, s * .4); g.fill(); g.fillStyle = '#1a1220'; g.fillRect(-s * .4, -s * .05, s * .8, s * .14); }
    else if (slot === 'body') { g.beginPath(); g.moveTo(-s * .6, -s * .5); g.lineTo(-s * .2, -s * .6); g.lineTo(0, -s * .4); g.lineTo(s * .2, -s * .6); g.lineTo(s * .6, -s * .5); g.lineTo(s * .45, s * .6); g.lineTo(-s * .45, s * .6); g.closePath(); g.fill(); }
    else if (slot === 'feet') { g.fillRect(-s * .6, -s * .5, s * .4, s * .8); g.fillRect(-s * .6, s * .15, s * .65, s * .3); g.fillRect(s * .15, -s * .5, s * .4, s * .8); g.fillRect(s * .15, s * .15, s * .65, s * .3); }
    else { g.beginPath(); g.arc(0, s * .15, s * .4, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(-s * .3, -s * .5); g.lineTo(0, -s * .1); g.lineTo(s * .3, -s * .5); g.stroke(); g.beginPath(); g.arc(0, s * .15, s * .18, 0, TAU); g.fill(); }
    g.restore(); }
  /* ---------- the hero and the monsters ---------- */
  function drawHero(g, x, y) {
    const b = Math.sin(t * 3) * 3, hit = heroHit > 0, lu = heroLunge > 0 ? Math.sin(heroLunge / .35 * Math.PI) * 40 : 0, A = S.armor; x += lu;
    g.save(); g.translate(x, y + b); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 92 - b, 60, 14, 0, 0, TAU); g.fill();
    const steel = A.body ? RARC[A.body.r] : '#8a7a6a', helm = A.head ? RARC[A.head.r] : '#9a9aa4', boot = A.feet ? RARC[A.feet.r] : '#5a4a3a';
    const col = c => hit ? '#ffffff' : c;
    g.fillStyle = col(boot); g.fillRect(-30, 56, 22, 34); g.fillRect(8, 56, 22, 34);
    g.fillStyle = col('#4a3a5a'); g.fillRect(-28, 30, 56, 32);
    const tg = g.createLinearGradient(-40, -40, 40, 40); tg.addColorStop(0, col(shade(steel, .25))); tg.addColorStop(1, col(shade(steel, -.3))); g.fillStyle = tg; g.beginPath(); g.roundRect(-40, -34, 80, 72, 14); g.fill();
    g.fillStyle = col('#c8a070'); g.fillRect(-40, 22, 80, 10);
    const hg = g.createLinearGradient(0, -100, 0, -36); hg.addColorStop(0, col(shade(helm, .3))); hg.addColorStop(1, col(shade(helm, -.25))); g.fillStyle = hg; g.beginPath(); g.roundRect(-32, -98, 64, 66, 18); g.fill();
    g.fillStyle = '#1a1220'; g.fillRect(-22, -72, 44, 10); g.fillStyle = '#ffd23f'; g.fillRect(-14, -70, 8, 6); g.fillRect(6, -70, 8, 6);
    g.fillStyle = col('#c83a3a'); g.beginPath(); g.moveTo(0, -98); g.quadraticCurveTo(26, -122, 34, -96); g.quadraticCurveTo(14, -108, 0, -96); g.fill();
    // the sword and the shield
    g.save(); g.translate(46, -6); g.rotate(-.5 - (heroLunge > 0 ? .8 : 0)); g.fillStyle = col('#e8eef4'); g.fillRect(-5, -92, 10, 92); g.beginPath(); g.moveTo(-5, -92); g.lineTo(0, -106); g.lineTo(5, -92); g.fill(); g.fillStyle = col('#c8a040'); g.fillRect(-16, -4, 32, 8); g.fillStyle = col('#5a3a2a'); g.fillRect(-4, 4, 8, 20); g.restore();
    g.save(); g.translate(-48, 4); const sg = g.createLinearGradient(-26, 0, 26, 0); sg.addColorStop(0, col('#3a5aa8')); sg.addColorStop(1, col('#2a3a78')); g.fillStyle = sg; g.beginPath(); g.moveTo(0, -40); g.lineTo(28, -30); g.quadraticCurveTo(28, 20, 0, 42); g.quadraticCurveTo(-28, 20, -28, -30); g.closePath(); g.fill(); g.fillStyle = col('#ffd23f'); g.fillRect(-3, -30, 6, 60); g.fillRect(-18, -6, 36, 6);
    if (C && C.pblk > 0) { g.strokeStyle = 'rgba(106,184,255,.8)'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 50 + Math.sin(t * 6) * 3, 0, TAU); g.stroke(); }
    g.restore(); g.restore();
  }
  function drawMon(g, e) {
    const s = e.boss ? 1.55 : e.elite ? 1.2 : 1, b = Math.sin(t * 3 + e.x) * 4, lu = e.lunge > 0 ? -Math.sin(e.lunge / .3 * Math.PI) * 50 : 0, al = e.dead ? e.die : 1; if (al <= 0) return;
    g.save(); g.globalAlpha = al; g.translate(e.x + lu, e.y + b); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 70 * s - b, 54 * s, 12 * s, 0, 0, TAU); g.fill(); g.scale(s, s);
    const c = e.hit > 0 ? '#ffffff' : e.c, dk = e.hit > 0 ? '#ffffff' : shade(e.c, -.35), eyeC = e.boss ? '#ff3a3a' : '#ffd23f';
    const eyes = (y, sp = 14, r = 6) => { g.fillStyle = eyeC; g.shadowColor = eyeC; g.shadowBlur = 10; g.beginPath(); g.arc(-sp, y, r, 0, TAU); g.arc(sp, y, r, 0, TAU); g.fill(); g.shadowBlur = 0; };
    const sh = e.sh;
    if (sh === 'skel') { g.strokeStyle = c; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -20); g.lineTo(0, 40); for (let i = 0; i < 3; i++) { g.moveTo(-22, -8 + i * 12); g.quadraticCurveTo(0, -2 + i * 12, 22, -8 + i * 12); } g.moveTo(0, 40); g.lineTo(-16, 70); g.moveTo(0, 40); g.lineTo(16, 70); g.moveTo(-22, -12); g.lineTo(-40, 20); g.moveTo(22, -12); g.lineTo(40, 20); g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(0, -46, 28, 0, TAU); g.fill(); g.fillRect(-16, -26, 32, 14); g.fillStyle = '#1a1220'; g.beginPath(); g.arc(-10, -48, 8, 0, TAU); g.arc(10, -48, 8, 0, TAU); g.fill(); eyes(-48, 10, 3.5); }
    else if (sh === 'rat') { g.fillStyle = c; g.beginPath(); g.ellipse(0, 30, 52, 30, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-50, 20, 24, 20, -.3, 0, TAU); g.fill(); g.fillStyle = dk; g.beginPath(); g.arc(-56, 0, 10, 0, TAU); g.arc(-38, -2, 10, 0, TAU); g.fill(); g.strokeStyle = dk; g.lineWidth = 5; g.beginPath(); g.moveTo(50, 34); g.quadraticCurveTo(90, 20, 80, -10); g.stroke(); g.fillStyle = eyeC; g.beginPath(); g.arc(-58, 16, 4, 0, TAU); g.fill(); }
    else if (sh === 'blob') { const gr = g.createRadialGradient(-15, -10, 5, 0, 10, 70); gr.addColorStop(0, e.hit > 0 ? '#fff' : shade(e.c, .3)); gr.addColorStop(1, dk); g.fillStyle = gr; g.beginPath(); g.moveTo(-60, 60); g.quadraticCurveTo(-70, -40, 0, -50); g.quadraticCurveTo(70, -40, 60, 60); g.quadraticCurveTo(0, 70, -60, 60); g.fill(); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(-30 + i * 15, -20 + (i % 2) * 18, 5, 0, TAU); g.fill(); } eyes(-6, 18, 8); g.fillStyle = '#1a1220'; g.beginPath(); g.arc(0, 22, 14, 0, Math.PI); g.fill(); }
    else if (sh === 'robe') { g.fillStyle = c; g.beginPath(); g.moveTo(0, -70); g.lineTo(46, 70); g.lineTo(-46, 70); g.closePath(); g.fill(); g.fillStyle = dk; g.beginPath(); g.arc(0, -40, 30, Math.PI, 0); g.lineTo(26, -10); g.lineTo(-26, -10); g.fill(); g.fillStyle = '#0e0a12'; g.beginPath(); g.ellipse(0, -30, 18, 16, 0, 0, TAU); g.fill(); eyes(-32, 8, 4); g.fillStyle = INTC.buff; g.shadowColor = '#ff9a3a'; g.shadowBlur = 16; g.beginPath(); g.arc(44, 10, 8 + Math.sin(t * 5) * 2, 0, TAU); g.fill(); g.shadowBlur = 0; }
    else if (sh === 'bat') { const w = Math.sin(t * 14) * 18; g.fillStyle = dk; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(sx * 70, -30 + w); g.lineTo(sx * 56, 10 + w * .5); g.lineTo(sx * 40, 0); g.lineTo(sx * 24, 14); g.closePath(); g.fill(); } g.fillStyle = c; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill(); eyes(-4, 9, 4); }
    else if (sh === 'beast') { g.fillStyle = c; g.beginPath(); g.roundRect(-56, -10, 100, 56, 22); g.fill(); g.fillStyle = dk; for (const lx of [-46, -20, 14, 34]) g.fillRect(lx, 36, 14, 32); g.fillStyle = c; g.beginPath(); g.roundRect(-84, -40, 52, 46, 16); g.fill(); g.fillStyle = dk; g.beginPath(); g.moveTo(-76, -40); g.lineTo(-70, -62); g.lineTo(-60, -40); g.moveTo(-50, -40); g.lineTo(-44, -62); g.lineTo(-36, -40); g.fill(); g.fillStyle = '#fff'; g.fillRect(-82, -4, 6, 10); g.fillRect(-70, -4, 6, 10); g.fillStyle = eyeC; g.beginPath(); g.arc(-66, -24, 5, 0, TAU); g.fill(); }
    else if (sh === 'golem') { const gr = g.createLinearGradient(0, -80, 0, 70); gr.addColorStop(0, e.hit > 0 ? '#fff' : shade(e.c, .2)); gr.addColorStop(1, dk); g.fillStyle = gr; g.beginPath(); g.roundRect(-50, -40, 100, 80, 10); g.fill(); g.beginPath(); g.roundRect(-30, -82, 60, 46, 8); g.fill(); g.fillRect(-74, -34, 22, 70); g.fillRect(52, -34, 22, 70); g.fillRect(-40, 40, 30, 30); g.fillRect(10, 40, 30, 30); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; g.strokeRect(-50, -40, 100, 80); eyes(-62, 12, 5); if (e.boss) { g.fillStyle = '#ffd23f'; g.globalAlpha = .6 + .4 * Math.sin(t * 4); g.fillRect(-30, -10, 60, 6); g.globalAlpha = al; } }
    else if (sh === 'eye') { g.fillStyle = dk; g.beginPath(); g.arc(0, 0, 52, 0, TAU); g.fill(); g.fillStyle = e.hit > 0 ? '#fff' : '#f2eaf8'; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(Math.sin(t) * 8, 0, 20, 0, TAU); g.fill(); g.fillStyle = '#0e0a12'; g.beginPath(); g.arc(Math.sin(t) * 8, 0, 9, 0, TAU); g.fill(); g.strokeStyle = dk; g.lineWidth = 5; for (let i = 0; i < 6; i++) { const a = Math.PI * .2 + i * .35; g.beginPath(); g.moveTo(Math.cos(a) * 46, Math.sin(a) * 46); g.quadraticCurveTo(Math.cos(a) * 70, Math.sin(a) * 70 + Math.sin(t * 3 + i) * 10, Math.cos(a) * 66, Math.sin(a) * 90); g.stroke(); } }
    else if (sh === 'wraith') { const gr = g.createLinearGradient(0, -70, 0, 70); gr.addColorStop(0, e.hit > 0 ? '#fff' : c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-46, 70); g.quadraticCurveTo(-56, -60, 0, -70); g.quadraticCurveTo(56, -60, 46, 70); for (let i = 0; i <= 6; i++) g.lineTo(46 - i * 15.3, 60 + Math.sin(t * 6 + i * 2) * 10); g.fill(); g.fillStyle = '#0e0a12'; g.beginPath(); g.ellipse(0, -30, 26, 20, 0, 0, TAU); g.fill(); eyes(-32, 10, 5); }
    else if (sh === 'shard') { g.fillStyle = c; for (const [dx, h2, r2] of [[-24, 70, .2], [0, 96, 0], [24, 64, -.2]]) { g.save(); g.translate(dx, 40); g.rotate(r2); g.beginPath(); g.moveTo(0, -h2); g.lineTo(14, -h2 * .4); g.lineTo(10, 0); g.lineTo(-10, 0); g.lineTo(-14, -h2 * .4); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(-3, -h2 * .8, 4, h2 * .6); g.fillStyle = c; g.restore(); } eyes(-6, 9, 4); }
    if (e.boss) { g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(-30, -84); g.lineTo(-30, -104); g.lineTo(-15, -92); g.lineTo(0, -112); g.lineTo(15, -92); g.lineTo(30, -104); g.lineTo(30, -84); g.closePath(); g.fill(); }
    g.restore();
    if (e.dead) return;
    // health, block, poison, and what it will do next
    const bw = e.boss ? 220 : 130, by = e.y + 80 * s + 12;
    rr(g, e.x - bw / 2, by, bw, 16, 8, 'rgba(0,0,0,.6)'); rr(g, e.x - bw / 2, by, bw * cl(e.hp / e.max, 0, 1), 16, 8, e.boss ? '#ff3a5a' : '#ff6a5a'); tx(g, `${Math.max(0, Math.ceil(e.hp))} / ${e.max}`, e.x, by + 8, F(12, 900), '#fff');
    tx(g, e.n, e.x, by + 30, D(e.boss ? 20 : 15), e.boss ? '#ffd23f' : e.elite ? '#ff8aa0' : '#e8e0f0', 'center', 4);
    let sx = e.x - bw / 2 - 30; if (e.blk > 0) { icon(g, 'blk', sx + 10, by + 8, 26); tx(g, String(e.blk), sx + 10, by + 10, D(13), '#fff', 'center', 3); } if (e.psn > 0) { icon(g, 'psn', e.x + bw / 2 + 18, by + 8, 24); tx(g, String(e.psn), e.x + bw / 2 + 18, by + 12, D(12), '#fff', 'center', 3); }
    if (e.mv && C) { const k = e.mv[0], v = mvVal(e, e.mv), iy = e.y - 100 * s - 26, lab = k === 'multi' ? `${v}×${e.mv[2]}` : ['atk', 'blk', 'psn', 'burn', 'heal', 'drain', 'explode', 'buff'].includes(k) ? String(v) : '';
      const w2 = lab ? 92 : 56; g.save(); if (e.big) { g.shadowColor = '#ff3a5a'; g.shadowBlur = 18 + Math.sin(t * 8) * 6; } rr(g, e.x - w2 / 2, iy - 22, w2, 44, 14, 'rgba(14,10,20,.9)', INTC[k] || '#fff', e.big ? 3 : 2); g.restore();
      icon(g, k, e.x - (lab ? 20 : 0), iy, 30, INTC[k]); if (lab) tx(g, lab, e.x + 18, iy + 1, D(20), e.big ? '#ff6a7a' : '#fff');
      if (C.en.filter(q => !q.dead).length > 1 && target() === e) { g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.setLineDash([8, 6]); g.lineDashOffset = -t * 30; g.beginPath(); g.ellipse(e.x, e.y + 70 * s, 70 * s, 18 * s, 0, 0, TAU); g.stroke(); g.setLineDash([]); } }
    btns.push({ x: e.x - 80 * s, y: e.y - 110 * s, w: 160 * s, h: 200 * s, fn: () => { const i = C.en.indexOf(e); if (i >= 0) { C.tgt = i; K.sfx(500, .04, 'square', .04); } } });
  }
  /* ---------- scenes ---------- */
  function dungeonBg(g, f) {
    const v = K.view, B = bioOf(f || 1); g.fillStyle = B.wall; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    g.fillStyle = B.wall2; for (let y = 0, r = 0; y < 470; y += 44, r++) for (let x = (r % 2) * -40 - 80; x < 1360; x += 80) { g.beginPath(); g.roundRect(x + 3, y + 3, 74, 38, 4); g.fill(); }
    const fg = g.createLinearGradient(0, 470, 0, 720); fg.addColorStop(0, B.floor); fg.addColorStop(1, '#08060a'); g.fillStyle = fg; g.fillRect(v.x0, 470, v.x1 - v.x0, v.y1 - 470);
    g.strokeStyle = 'rgba(255,255,255,.04)'; g.lineWidth = 2; for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(640 + i * 60, 470); g.lineTo(640 + i * 180, 720); g.stroke(); }
    for (const tx2 of [120, 1160]) { g.fillStyle = '#3a2a20'; g.fillRect(tx2 - 5, 200, 10, 50); const fl = 1 + Math.sin(t * 13 + tx2) * .15; const tg = g.createRadialGradient(tx2, 190, 4, tx2, 190, 160 * fl); tg.addColorStop(0, B.light + 'aa'); tg.addColorStop(1, B.light + '00'); g.fillStyle = tg; g.fillRect(tx2 - 170, 30, 340, 340); g.fillStyle = B.light; g.beginPath(); g.ellipse(tx2, 188, 9 * fl, 16 * fl, 0, 0, TAU); g.fill(); g.fillStyle = '#fff6c8'; g.beginPath(); g.ellipse(tx2, 192, 4, 8, 0, 0, TAU); g.fill(); }
    const vg = g.createRadialGradient(640, 380, 200, 640, 380, 820); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.65)'); g.fillStyle = vg; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  }
  function topBar(g, inRun) {
    const H = hero(); rr(g, 16, 10, 1248, 56, 14, 'rgba(10,8,14,.82)', 'rgba(255,255,255,.1)', 1.5);
    tx(g, inRun ? `FLOOR ${run.f} · ${bioOf(run.f).n.toUpperCase()}` : `DAY ${S.day} · THE TOWN`, 76, 38, D(20), '#ffd23f', 'left');
    const hx = 400; icon(g, 'hp', hx, 38, 24); rr(g, hx + 18, 28, 220, 20, 10, 'rgba(0,0,0,.5)'); rr(g, hx + 18, 28, 220 * cl(S.hp / H.max, 0, 1), 20, 10, S.hp < H.max * .3 ? '#ff4a4a' : '#5cf28a'); tx(g, `${Math.max(0, S.hp)} / ${H.max}`, hx + 128, 38, F(13, 900), '#fff');
    tx(g, `LV ${S.lv}`, 680, 30, D(16), '#7ad8ff'); rr(g, 650, 42, 60, 6, 3, 'rgba(255,255,255,.12)'); rr(g, 650, 42, 60 * cl(S.xp / xpNeed(S.lv), 0, 1), 6, 3, '#7ad8ff');
    icon(g, 'coin', 760, 38, 24); tx(g, inRun ? `${run.gold} carried` : `${S.gold}`, 778, 39, D(18), '#ffd23f', 'left');
    tx(g, `deepest: ${S.deep || '-'}`, 1240, 38, F(14), '#bfb8c8', 'right');
  }
  function drawCombat(g) {
    dungeonBg(g, run.f); topBar(g, true); drawHero(g, 260, 380);
    const st = []; if (C.ppsn > 0) st.push(['psn', C.ppsn]); if (C.curse) st.push(['curse', C.curse]); if (C.frozen) st.push(['freeze', C.frozen]); if (C.pblk > 0) st.push(['blk', C.pblk]);
    st.forEach(([k, v], i) => { const x = 180 + i * 56, y = 486; rr(g, x - 24, y - 20, 48, 40, 10, 'rgba(10,8,14,.8)', INTC[k] || '#6ab8ff'); icon(g, k, x - 8, y, 22, INTC[k] || '#6ab8ff'); tx(g, String(v), x + 12, y + 1, D(15), '#fff'); });
    const L = C.en.slice().sort((a, b) => a.y - b.y); for (const e of L) drawMon(g, e);
    // the tray
    rr(g, 16, 540, 1248, 168, 18, 'rgba(10,8,14,.86)', 'rgba(255,255,255,.1)', 1.5);
    const n = C.dice.length, s = 96, gap = 18, w = n * s + (n - 1) * gap, x0 = 640 - w / 2 + s / 2, rolling = C.phase === 'roll';
    C.dice.forEach((c, i) => { const x = x0 + i * (s + gap), y = 636; drawDie(g, c.d, c.fi, x, y, s, { lock: c.lock, cursed: c.cursed, spin: c.spin }); if (rolling) { btns.push({ x: x - s / 2, y: y - s / 2, w: s, h: s, fn: () => { if (c.cursed) return; c.lock = !c.lock; K.sfx(c.lock ? 700 : 500, .04, 'square', .04); } }); tx(g, String(i + 1), x - s / 2 + 10, y - s / 2 + 12, F(11, 900), '#8a8490'); } });
    if (rolling) { const { T, combo } = totals(), parts = []; for (const k of ['atk', 'prc', 'psn', 'blk', 'hp', 'coin']) if (T[k]) parts.push([k, T[k]]);
      let px = 640 - parts.length * 46; parts.forEach(([k, v]) => { icon(g, k, px + 14, 560, 22); tx(g, String(v), px + 46, 561, D(20), '#fff', 'left'); px += 92; }); if (!parts.length) tx(g, 'nothing yet: reroll!', 640, 561, F(14), '#8a8490');
      if (combo.length) tx(g, combo.join('  ·  '), 640, 588, D(14), '#ffd23f');
      button(g, 40, 590, 200, 90, `REROLL`, reroll, { col: '#7ad8ff', sub: `${C.rr} left · tap dice to lock`, dis: C.rr <= 0, why: 'No rerolls left' });
      button(g, 1040, 590, 200, 90, 'ATTACK', attack, { col: '#ff6a5a', sub: 'Space' }); }
    else if (C.phase === 'busy') tx(g, 'enemy turn…', 640, 562, F(14), '#8a8490');
  }
  function doorPic(g, k, x, y, w, h) {
    const c = k === 'boss' ? '#ff3a3a' : ROOMS[k].c; g.save(); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#2a2030'); gr.addColorStop(1, '#120c16'); g.fillStyle = '#5a4a40'; g.beginPath(); g.moveTo(x - 10, y + h); g.lineTo(x - 10, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2 + 10, Math.PI, 0); g.lineTo(x + w + 10, y + h); g.fill();
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.fill();
    const glow = g.createRadialGradient(x + w / 2, y + h * .55, 4, x + w / 2, y + h * .55, w * .7); glow.addColorStop(0, c + '88'); glow.addColorStop(1, c + '00'); g.fillStyle = glow; g.fillRect(x, y, w, h);
    const ik = { fight: 'atk', elite: 'curse', treasure: 'coin', camp: 'burn', shrine: 'crit', mystery: 'freeze', boss: 'curse' }[k]; if (k === 'mystery') tx(g, '?', x + w / 2, y + h * .5, D(70), c, 'center', 6); else icon(g, ik, x + w / 2, y + h * .5, k === 'boss' ? 90 : 64, c);
    g.restore();
  }
  function drawMap(g) {
    dungeonBg(g, run.f); topBar(g, true); const B = bioOf(run.f);
    tx(g, isBoss(run.f) ? `FLOOR ${run.f}: THE BOSS` : `FLOOR ${run.f} · ROOM ${run.room + 1} OF 3`, 640, 112, D(30), '#fff', 'center', 6);
    for (let i = 0; i < 4; i++) { const x = 560 + i * 54, done = i < run.room; rr(g, x - 14, 140, 28, 12, 6, done ? '#ffd23f' : i === run.room ? '#fff' : 'rgba(255,255,255,.2)'); } tx(g, isBoss(run.f) ? '' : 'stairs →', 760, 168, F(12), '#8a8490');
    const n = doors.length, w = 220, gap = 60, x0 = 640 - (n * w + (n - 1) * gap) / 2;
    doors.forEach((k, i) => { const x = x0 + i * (w + gap), y = 200, h = 300, R0 = k === 'boss' ? { n: MON[B.boss].n, c: '#ff3a3a', d: 'the floor\'s guardian' } : ROOMS[k];
      doorPic(g, k, x, y, w, h); tx(g, R0.n.toUpperCase(), x + w / 2, y + h + 30, D(24), R0.c, 'center', 4); tx(g, R0.d, x + w / 2, y + h + 58, F(14), '#cfc8d8'); btns.push({ x: x - 10, y, w: w + 20, h: h + 70, fn: () => openDoor(k) }); });
    tx(g, 'Pick a door. Your HP does not refill between rooms: only sleep heals fully.', 640, 690, F(14), '#8a8490');
  }
  function panelBox(g, title, sub) { const v = K.view; g.fillStyle = 'rgba(6,4,10,.72)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); rr(g, 120, 80, 1040, 600, 22, '#1c1424', '#ffb43a', 3); tx(g, title, 640, 118, D(30), '#ffd23f'); if (sub) tx(g, sub, 640, 150, F(15), '#bfb8c8'); }
  function drawEvent(g) {
    drawMap0(g); const E = event;
    if (E.k === 'camp') { panelBox(g, 'A CAMPFIRE', 'The fire crackles. One choice before you move on.'); const H = hero(), h = Math.round(H.max * .35);
      button(g, 300, 220, 300, 110, `REST`, () => { healHero(h); K.chime(523, [0, 4, 7]); event = null; nextRoom(); }, { col: '#5cf28a', sub: `heal ${h} HP` });
      tx(g, 'or HONE a die (+1 on its weakest face, free):', 900, 200, F(14), '#cfc8d8');
      S.dice.forEach((d, i) => dieCard(g, d, 690, 220 + i * 92, 420, 86, { fn: () => { let lo = -1; d.f.forEach((f, j) => { if (f.t !== 'x' && f.t !== 'crit' && (lo < 0 || f.v < d.f[lo].v)) lo = j; }); if (lo >= 0) d.f[lo].v++; d.h++; K.chime(880, [0, 7]); say(`${d.n} honed by the fire`, '#ffd23f'); event = null; save(); nextRoom(); } })); }
    else if (E.k === 'shrine') { panelBox(g, 'A SHRINE', 'Take one blessing for the rest of this trip.'); E.opts.forEach(([k, v, d], i) => button(g, 260 + i * 400, 300, 360, 140, d.toUpperCase(), () => { if (k === 'heal') S.hp = hero().max; else { run.bl[k] += v; if (k === 'hp') S.hp += v; } K.chime(659, [0, 4, 7, 12]); event = null; nextRoom(); }, { col: '#c07aff', px: 20 })); }
    else if (E.k === 'idol') { panelBox(g, 'A GOLDEN IDOL', 'It hums. Gold spills from its eyes… for a price.'); const g2 = 30 + run.f * 9;
      button(g, 300, 300, 320, 120, 'TAKE THE GOLD', () => { S.hp = Math.max(1, S.hp - 6); gain(g2); K.shake(4); say(`It bites! -6 HP, +${g2} gold`, '#ffd23f'); event = null; nextRoom(); }, { col: '#ffd23f', sub: `-6 HP, +${g2} gold` });
      button(g, 660, 300, 320, 120, 'LEAVE IT', () => { event = null; nextRoom(); }, { col: '#5a5460', tc: '#fff' }); }
    else { panelBox(g, E.k === 'treasure' ? 'TREASURE' : 'A FOUNTAIN', E.txt); button(g, 490, 360, 300, 90, 'ONWARD', () => { event = null; nextRoom(); }, { col: '#ffb43a' }); }
  }
  const drawMap0 = g => { dungeonBg(g, run.f); topBar(g, true); };
  function drawLoot(g) {
    drawMap0(g); panelBox(g, 'CHOOSE YOUR REWARD', 'Dice go into your slots or your bag. Armour is worn at once (the old piece is sold).');
    const n = loot.length, w = 300, gap = 30, x0 = 640 - (n * w + (n - 1) * gap) / 2;
    loot.forEach((L, i) => { const x = x0 + i * (w + gap), y = 200; if (L.die) { dieCard(g, L.die, x, y, w, 150, { fn: () => takeLoot(L) }); tx(g, 'NEW WEAPON DIE', x + w / 2, y + 172, F(12, 900), '#8a8490'); }
      else { const old = S.armor[L.arm.slot]; armCard(g, L.arm, x, y, w, 150, { fn: () => takeLoot(L) }); tx(g, old ? 'replaces: ' + statLines(old).join(', ') : 'empty slot: pure upgrade', x + w / 2, y + 172, F(12), old ? '#bfb8c8' : '#5cf28a'); }
      button(g, x + 40, y + 196, w - 80, 56, 'TAKE', () => takeLoot(L), { col: '#5cf28a' }); });
    const sk = Math.round(12 + run.f * 4); button(g, 540, 560, 200, 60, `SKIP +${sk}g`, () => { gain(sk); nextRoom(); }, { col: '#5a5460', tc: '#fff' });
  }
  function drawStairs(g) {
    drawMap0(g); const nb = isBoss(run.f + 1), B = bioOf(run.f + 1);
    panelBox(g, isBoss(run.f) ? `${bioOf(run.f).n.toUpperCase()} IS CLEAR!` : `FLOOR ${run.f} CLEARED`, `You carry ${run.gold} gold. Falling costs half of it.`);
    const H = hero(); tx(g, `HP ${S.hp} / ${H.max}`, 640, 190, D(22), S.hp < H.max * .35 ? '#ff6a5a' : '#5cf28a');
    button(g, 240, 260, 360, 160, 'DELVE DEEPER', deeper, { col: '#ff6a5a', sub: nb ? `floor ${run.f + 1}: ${MON[B.boss].n} waits` : `floor ${run.f + 1}${bioOf(run.f + 1) !== bioOf(run.f) ? ': ' + B.n : ''}`, px: 26 });
    button(g, 680, 260, 360, 160, 'HEAD HOME', goHome, { col: '#ffd23f', sub: `bank ${run.gold} gold, sleep, upgrade`, px: 26 });
    if (nb) tx(g, '⚠ A boss is next. Make sure your HP and dice are ready.', 640, 470, F(15), '#ffb36a');
    if (isBoss(run.f)) tx(g, `Checkpoint: next time you can start from floor ${run.f + 1}.`, 640, 500, F(15), '#7ad8ff');
  }
  function drawDead(g) {
    dungeonBg(g, run.f); C && C.en.forEach(e => drawMon(g, e)); const v = K.view; g.fillStyle = 'rgba(30,0,10,.7)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    tx(g, 'YOU FELL', 640, 230, D(80), '#ff6a5a', 'center', 8); tx(g, `on floor ${run.f}. A kind stranger drags you back to the inn.`, 640, 300, F(18), '#e8e0f0');
    tx(g, `You keep ${Math.floor(run.gold / 2)} of ${run.gold} gold. All your dice and armour are safe.`, 640, 340, F(18), '#ffd23f');
    button(g, 490, 410, 300, 90, 'WAKE UP', wake, { col: '#ffb43a' });
  }
  /* ---------- town ---------- */
  function drawTown(g) {
    const v = K.view, sky = g.createLinearGradient(0, v.y0, 0, 460); sky.addColorStop(0, '#1a1438'); sky.addColorStop(.6, '#4a2a5a'); sky.addColorStop(1, '#c86a4a'); g.fillStyle = sky; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${.3 + .3 * Math.sin(t * 2 + i)})`; g.fillRect((i * 211) % 1280, (i * 73) % 260 + 70, 2, 2); }
    g.fillStyle = '#ffe8c0'; g.beginPath(); g.arc(1080, 150, 36, 0, TAU); g.fill(); g.fillStyle = '#4a2a5a'; g.beginPath(); g.arc(1094, 140, 32, 0, TAU); g.fill();
    g.fillStyle = '#2a1a3a'; g.beginPath(); g.moveTo(v.x0, 460); for (let x = 0; x <= 1280; x += 40) g.lineTo(x, 380 - Math.abs(Math.sin(x * .006)) * 90 - (x > 1000 ? (x - 1000) * .5 : 0)); g.lineTo(v.x1, 460); g.fill();
    const gr = g.createLinearGradient(0, 460, 0, 720); gr.addColorStop(0, '#3a2a30'); gr.addColorStop(1, '#1a1218'); g.fillStyle = gr; g.fillRect(v.x0, 460, v.x1 - v.x0, v.y1 - 460);
    g.fillStyle = '#5a4a44'; g.beginPath(); g.moveTo(560, 720); g.quadraticCurveTo(640, 560, 1110, 470); g.lineTo(1150, 480); g.quadraticCurveTo(700, 580, 760, 720); g.fill();
    const lit = (x, y, w, h) => { g.fillStyle = `rgba(255,200,110,${.85 + .15 * Math.sin(t * 3 + x)})`; g.fillRect(x, y, w, h); };
    const bld = (k, x, y, w, h, wall, roof, label, draw) => { const hot = panel === k; g.fillStyle = wall; g.fillRect(x, y, w, h); g.fillStyle = roof; g.beginPath(); g.moveTo(x - 16, y); g.lineTo(x + w / 2, y - h * .45); g.lineTo(x + w + 16, y); g.fill(); draw && draw(x, y, w, h);
      rr(g, x + w / 2 - 70, y + h + 12, 140, 30, 10, 'rgba(10,8,14,.8)', hot ? '#ffd23f' : 'rgba(255,255,255,.2)'); tx(g, label, x + w / 2, y + h + 27, D(16), '#ffd23f'); btns.push({ x: x - 16, y: y - h * .45, w: w + 32, h: h * 1.45 + 50, fn: () => { panel = k; sel = null; K.sfx(500, .06, 'triangle', .05); } }); };
    bld('inn', 70, 300, 200, 160, '#7a5a3a', '#8a3a2a', 'INN', (x, y, w, h) => { lit(x + 24, y + 30, 40, 40); lit(x + w - 64, y + 30, 40, 40); g.fillStyle = '#3a2418'; g.fillRect(x + w / 2 - 24, y + h - 70, 48, 70); g.fillStyle = '#5a4030'; g.fillRect(x + w / 2 - 50, y - 6, 100, 26); tx(g, 'zZz', x + w / 2, y + 7, D(14), '#ffd23f'); });
    bld('forge', 330, 320, 200, 140, '#4a4448', '#2a2428', 'FORGE', (x, y, w, h) => { g.fillStyle = '#3a3438'; g.fillRect(x + w - 50, y - 110, 30, 110); for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(120,110,120,${.35 - i * .07})`; g.beginPath(); g.arc(x + w - 35 + Math.sin(t + i) * 10, y - 130 - i * 26 - (t * 20 % 26), 14 + i * 5, 0, TAU); g.fill(); } const fg = g.createRadialGradient(x + w / 2, y + h - 30, 4, x + w / 2, y + h - 30, 80); fg.addColorStop(0, `rgba(255,140,40,${.9 + .1 * Math.sin(t * 9)})`); fg.addColorStop(1, 'rgba(255,100,20,0)'); g.fillStyle = fg; g.fillRect(x, y + 20, w, h - 20); g.fillStyle = '#1a1418'; g.fillRect(x + w / 2 - 34, y + h - 60, 68, 60); g.fillStyle = '#5a5458'; g.fillRect(x + 20, y + h - 26, 44, 14); g.fillRect(x + 32, y + h - 12, 20, 12); });
    bld('armory', 580, 320, 180, 140, '#6a6a74', '#3a4a6a', 'ARMOURY', (x, y, w, h) => { lit(x + 20, y + 30, 36, 36); g.fillStyle = '#2a2a34'; g.fillRect(x + w - 70, y + h - 64, 46, 64); g.save(); g.translate(x + w / 2, y - 10); armorPic(g, 'head', 0, 0, 28, '#c8c8d0'); g.restore(); });
    bld('board', 820, 360, 130, 100, '#6a4a30', '#5a3a24', 'BOUNTIES', (x, y, w, h) => { for (let i = 0; i < 3; i++) { g.fillStyle = S.bounties[i] && S.bounties[i].at >= S.bounties[i].n && !S.bounties[i].claimed ? '#ffd23f' : '#efe6d0'; g.save(); g.translate(x + 26 + i * 38, y + 40); g.rotate((i - 1) * .08); g.fillRect(-14, -18, 28, 36); g.fillStyle = '#5a4030'; g.fillRect(-9, -10, 18, 3); g.fillRect(-9, -3, 18, 3); g.fillRect(-9, 4, 12, 3); g.restore(); } });
    { const x = 1010, y = 300, w = 200, h = 160, hot = panel === 'gate'; g.fillStyle = '#3a3040'; g.beginPath(); g.moveTo(x - 30, y + h); g.lineTo(x - 30, y + 40); g.quadraticCurveTo(x + w / 2, y - 80, x + w + 30, y + 40); g.lineTo(x + w + 30, y + h); g.fill(); g.fillStyle = '#08060a'; g.beginPath(); g.moveTo(x + 20, y + h); g.lineTo(x + 20, y + 60); g.arc(x + w / 2, y + 60, w / 2 - 20, Math.PI, 0); g.lineTo(x + w - 20, y + h); g.fill();
      const eg = g.createRadialGradient(x + w / 2, y + 100, 4, x + w / 2, y + 100, 80); eg.addColorStop(0, `rgba(255,80,80,${.25 + .15 * Math.sin(t * 2)})`); eg.addColorStop(1, 'rgba(255,80,80,0)'); g.fillStyle = eg; g.fillRect(x, y, w, h); for (const sx of [x + 6, x + w - 6]) { g.fillStyle = '#ff9a3a'; g.beginPath(); g.ellipse(sx, y + 50, 6, 11 + Math.sin(t * 12 + sx) * 2, 0, 0, TAU); g.fill(); }
      rr(g, x + w / 2 - 80, y + h + 12, 160, 30, 10, 'rgba(10,8,14,.8)', hot ? '#ffd23f' : '#ff6a5a'); tx(g, 'THE DUNGEON', x + w / 2, y + h + 27, D(16), '#ff8a7a'); btns.push({ x: x - 30, y: y - 40, w: w + 60, h: h + 90, fn: () => { panel = 'gate'; K.sfx(200, .1, 'sawtooth', .05); } }); }
    topBar(g, false);
    const H = hero(), goal = S.bosses < 5 ? `Next goal: defeat ${MON[BIO[S.bosses].boss].n} on floor ${(S.bosses + 1) * 5}` : `Next goal: go deeper than floor ${S.deep}`;
    rr(g, 300, 640, 680, 56, 14, 'rgba(10,8,14,.82)', 'rgba(255,215,63,.3)', 1.5); tx(g, goal, 640, 660, D(18), '#ffd23f'); tx(g, S.hp < H.max ? 'Tip: sleep at the INN to heal before you go back down.' : 'Tap a building. The dungeon gate is on the right.', 640, 682, F(13), '#bfb8c8');
    if (panel === 'inn') drawInn(g); else if (panel === 'forge') drawForge(g); else if (panel === 'armory') drawArmory(g); else if (panel === 'board') drawBoard(g); else if (panel === 'gate') drawGate(g);
    if (panel) { button(g, 1100, 92, 48, 44, '✕', () => { panel = null; sel = null; }, { col: '#5a5460', tc: '#fff' }); }
  }
  function drawInn(g) {
    panelBox(g, 'THE SLEEPING DICE INN', 'A warm bed heals you fully. The shops restock while you sleep.'); const H = hero();
    drawHero(g, 330, 400); tx(g, `HP ${S.hp} / ${H.max}`, 330, 540, D(22), S.hp < H.max ? '#ff8a6a' : '#5cf28a');
    const L = [`Level ${S.lv} (${S.xp} / ${xpNeed(S.lv)} XP)`, `Max HP ${H.max}`, `Rerolls each turn: ${H.rr}`, `Block each turn: ${H.blk}`];
    if (H.regen) L.push(`Heal each turn: ${H.regen}`); if (H.thorns) L.push(`Thorns: ${H.thorns}`); if (H.gold) L.push(`Gold found: +${H.gold}%`); if (H.steal) L.push(`Lifesteal: ${H.steal}%`);
    L.forEach((s, i) => tx(g, s, 560, 220 + i * 30, F(17), '#e8e0f0', 'left'));
    tx(g, `Monsters met: ${Object.keys(S.seen).length} / ${Object.keys(MON).length}`, 560, 220 + L.length * 30 + 10, F(15), '#7ad8ff', 'left');
    button(g, 760, 520, 320, 110, 'SLEEP', sleep, { col: '#7ad8ff', sub: S.hp < H.max ? 'heal fully · new day · new stock' : 'a new day: new stock and bounties', px: 32 });
  }
  function drawForge(g) {
    panelBox(g, 'THE FORGE', 'Your weapons are dice. Roll new ones, hone them, and pick which ones to carry.');
    tx(g, `EQUIPPED (${S.dice.length}/${S.slots} slots)`, 150, 180, F(13, 900), '#ffd23f', 'left');
    const pickD = (where, i) => () => { const me = { where, i }; if (sel && sel.where === where && sel.i === i) { sel = null; return; } if (sel && sel.where !== where) { swap(sel, me); sel = null; return; } sel = me; K.sfx(600, .04, 'square', .04); };
    for (let i = 0; i < S.slots; i++) { const x = 150 + (i % 3) * 210, y = 194 + Math.floor(i / 3) * 128, d = S.dice[i]; if (d) dieCard(g, d, x, y, 200, 118, { sel: sel && sel.where === 'dice' && sel.i === i, fn: pickD('dice', i) }); else { rr(g, x, y, 200, 118, 12, 'rgba(255,255,255,.03)', 'rgba(255,255,255,.15)'); tx(g, 'empty slot', x + 100, y + 59, F(14), '#5a5460'); btns.push({ x, y, w: 200, h: 118, fn: () => { if (sel && sel.where === 'bag') { swap(sel, { where: 'dice', i: S.dice.length }); sel = null; } } }); } }
    const by = 194 + Math.ceil(S.slots / 3) * 128 + 10; tx(g, `BAG (${S.bag.length}/8)`, 150, by, F(13, 900), '#bfb8c8', 'left');
    S.bag.forEach((d, i) => { const x = 150 + (i % 4) * 158, y = by + 12 + Math.floor(i / 4) * 92; rr(g, x, y, 150, 84, 10, sel && sel.where === 'bag' && sel.i === i ? 'rgba(255,210,63,.18)' : 'rgba(255,255,255,.05)', sel && sel.where === 'bag' && sel.i === i ? '#ffd23f' : RARC[d.r], 2); tx(g, d.n, x + 8, y + 14, F(11, 900), RARC[d.r], 'left'); faceStrip(g, d, x + 6, y + 56, 138); btns.push({ x, y, w: 150, h: 84, fn: pickD('bag', i) }); });
    if (!S.bag.length) tx(g, 'empty: dice you find or roll with full slots land here', 150, by + 30, F(13), '#5a5460', 'left');
    tx(g, 'Tap a die, then tap one in the other row to swap.', 150, 660, F(13), '#8a8490', 'left');
    // the right side: rolling, honing, scrapping, slots
    const rx = 810; tx(g, 'ROLL A NEW WEAPON DIE', rx, 180, F(13, 900), '#ffd23f', 'left');
    FORGE.forEach((T, i) => { const ok = S.bosses >= T.q; button(g, rx, 194 + i * 58, 330, 50, ok ? `${T.n.toUpperCase()} · ${T.cost}g` : `${T.n.toUpperCase()} · locked`, () => forgeRoll(T), { col: ok ? (S.gold >= T.cost ? '#ffb43a' : '#8a6a4a') : '#3a3440', dis: !ok, why: `Beat ${MON[BIO[T.q - 1] ? BIO[T.q - 1].boss : 'boneking'].n} to unlock ${T.n}`, sub: ok ? ['common to rare', 'better faces', 'strong faces', 'great faces', 'the best'][i] : `beat boss ${T.q}`, px: 17 }); });
    const sd = sel && (sel.where === 'dice' ? S.dice[sel.i] : S.bag[sel.i]);
    if (sd) { const hc = honeCost(sd); button(g, rx, 494, 160, 56, `HONE ${hc}g`, () => hone(sd), { col: '#ffd23f', sub: '+1 weakest face', dis: sd.h >= 6, why: 'Fully honed' });
      button(g, rx + 170, 494, 160, 56, `SCRAP +${Math.round(25 + sd.q * 40 + sd.r * 30)}g`, () => { if (sel.where === 'dice' && S.dice.length <= 1) return say('Keep at least one die', '#ff8a8a'); const g2 = Math.round(25 + sd.q * 40 + sd.r * 30); S.gold += g2; (sel.where === 'dice' ? S.dice : S.bag).splice(sel.i, 1); sel = null; K.sfx(200, .1, 'square', .05); save(); }, { col: '#c86a5a', tc: '#fff', sub: 'sell it' }); }
    else tx(g, 'tap a die to hone or scrap it', rx + 165, 522, F(13), '#5a5460');
    if (S.slots < 5) { const c = S.slots === 3 ? 500 : 2500; button(g, rx, 566, 330, 56, `NEW DICE SLOT · ${c}g`, () => { if (S.gold < c) return say('Not enough gold', '#ff8a8a'); S.gold -= c; S.slots++; K.chime(523, [0, 4, 7, 12]); save(); }, { col: '#7ad8ff', sub: 'roll one more die every turn' }); }
    if (rolled) { const a = Math.min(1, (3 - rolled.t) * 2); g.globalAlpha = a; rr(g, 380, 240, 520, 200, 20, '#1c1424', RARC[rolled.d.r], 4); tx(g, rolled.d.r >= 2 ? '✨ ' + RAR[rolled.d.r].toUpperCase() + ' ROLL! ✨' : 'YOU ROLLED', 640, 270, D(22), RARC[rolled.d.r]); dieCard(g, rolled.d, 410, 290, 460, 130); g.globalAlpha = 1; }
  }
  function drawArmory(g) {
    panelBox(g, 'THE ARMOURY', 'Buying wears it at once; your old piece is sold back for 30%. New stock every morning.');
    tx(g, 'WEARING', 150, 182, F(13, 900), '#ffd23f', 'left'); SLOTS.forEach((sl, i) => armCard(g, S.armor[sl], 150, 196 + i * 116, 400, 108, { slot: sl }));
    tx(g, 'FOR SALE', 600, 182, F(13, 900), '#ffd23f', 'left');
    S.stock.forEach((A, i) => { const x = 600, y = 196 + i * 116; armCard(g, A, x, y, 360, 108); button(g, x + 370, y + 18, 150, 72, `${A.price}g`, () => { if (S.gold < A.price) return say('Not enough gold', '#ff8a8a'); S.gold -= A.price; const old = S.armor[A.slot]; if (old) S.gold += Math.round(old.price * .3); S.armor[A.slot] = A; S.stock.splice(i, 1); const H = hero(); S.hp = Math.min(S.hp + (A.s.hp || 0), H.max); K.chime(659, [0, 4, 7]); save(); }, { col: S.gold >= A.price ? '#5cf28a' : '#8a6a4a', sub: 'buy & wear' }); });
    if (!S.stock.length) tx(g, 'Sold out. Sleep at the inn for new stock.', 760, 300, F(15), '#8a8490');
  }
  function drawBoard(g) {
    panelBox(g, 'BOUNTY BOARD', 'Jobs from the townsfolk. Finish them in the dungeon, then claim your gold here.');
    S.bounties.forEach((b, i) => { const y = 200 + i * 130, done = b.at >= b.n; rr(g, 180, y, 920, 112, 14, done ? 'rgba(255,210,63,.12)' : 'rgba(255,255,255,.05)', done ? '#ffd23f' : 'rgba(255,255,255,.12)');
      tx(g, b.txt, 210, y + 34, D(22), done ? '#ffd23f' : '#fff', 'left'); rr(g, 210, y + 66, 460, 16, 8, 'rgba(0,0,0,.4)'); rr(g, 210, y + 66, 460 * cl(b.at / b.n, 0, 1), 16, 8, done ? '#ffd23f' : '#7ad8ff'); tx(g, `${Math.min(b.at, b.n)} / ${b.n}`, 690, y + 74, F(14, 900), '#cfc8d8', 'left');
      button(g, 880, y + 24, 190, 64, done ? `CLAIM ${b.rw}g` : `${b.rw}g`, () => { if (!done) return; S.gold += b.rw; b.claimed = true; K.chime(523, [0, 4, 7, 12]); K.burst(980, y + 56, ['#ffd23f', '#fff'], 30, 300); S.bounties = S.bounties.filter(q => !q.claimed); save(); }, { col: done ? '#ffd23f' : '#3a3440', tc: done ? '#1a1220' : '#8a8490' }); });
    if (!S.bounties.length) tx(g, 'All done! New jobs go up when you sleep.', 640, 340, F(16), '#8a8490');
  }
  function drawGate(g) {
    panelBox(g, 'THE DUNGEON GATE', 'Start from the top, or from a checkpoint below a boss you have beaten.'); const H = hero();
    if (S.hp < H.max * .5) tx(g, `⚠ You have ${S.hp} of ${H.max} HP. Sleep at the inn first?`, 640, 186, F(16), '#ff8a6a');
    for (let i = 0; i <= Math.min(S.bosses, 9); i++) { const f = i * 5 + 1, B = bioOf(f), x = 180 + (i % 3) * 310, y = 220 + Math.floor(i / 3) * 140;
      button(g, x, y, 290, 120, `FLOOR ${f}`, () => enter(f), { col: shade(B.light, -.1), sub: B.n + (loopOf(f) ? ` (+${loopOf(f)})` : ''), px: 28 }); }
  }
  /* ---------- the frame ---------- */
  GAME.draw = g => {
    btns = [];
    if (mode === 'town') drawTown(g); else if (mode === 'map') drawMap(g); else if (mode === 'combat') drawCombat(g); else if (mode === 'event') drawEvent(g); else if (mode === 'loot') drawLoot(g); else if (mode === 'stairs') drawStairs(g); else if (mode === 'dead') drawDead(g);
    msgs.forEach((m, i) => { g.globalAlpha = Math.min(1, (3.4 - m.t) * 2); g.font = D(17); const w = Math.min(1000, g.measureText(m.s).width + 40); rr(g, 640 - w / 2, 76 + i * 38, w, 32, 10, 'rgba(10,8,14,.88)', 'rgba(255,255,255,.12)', 1); tx(g, m.s, 640, 93 + i * 38, D(17), m.c); g.globalAlpha = 1; });
  };
  GAME.pose = () => { S = NEW(); S.lv = 6; S.dice = [genDie(2, 2, 'blade'), genDie(2, 1, 'storm'), genDie(2, 1, 'bulwark'), genDie(2, 0, 'fortune')]; S.slots = 4; S.hp = 52; S.armor.body = genArmor(2, 'body', 1); S.armor.head = genArmor(2, 'head', 2); enter(5); fight('boss'); Q = []; pTurn(); C.dice.forEach(c => { c.spin = 0; }); C.dice[0].lock = C.dice[1].lock = true; };
  GAME.test = { st: () => ({ q: Q.length, q0: Q[0] && +Q[0].t.toFixed(2), mode, panel, f: run && run.f, room: run && run.room, hp: S.hp, gold: S.gold, carried: run && run.gold, lv: S.lv, deep: S.deep, bosses: S.bosses, dice: S.dice.map(d => d.n), phase: C && C.phase, en: C && C.en.map(e => [e.n, e.hp, e.mv && e.mv[0]]), rr: C && C.rr, doors: doors.slice() }), S: () => S, enter, openDoor, attack, reroll, nextRoom, deeper, goHome, sleep, forgeRoll: i => forgeRoll(FORGE[i]), takeLoot: i => loot && takeLoot(loot[i]), wake, setGold: v => { S.gold = v; }, quiet: () => { msgs = []; }, lock: i => { if (C && C.dice[i]) C.dice[i].lock = !C.dice[i].lock; }, lockGood: () => { if (!C) return; C.dice.forEach(c => { const F2 = c.d.f[c.fi]; c.lock = c.cursed || (F2.t !== 'x' && F2.v >= 3); }); }, event: () => event, totals: () => C && totals() };
})();
