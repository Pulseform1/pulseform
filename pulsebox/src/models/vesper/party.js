/* The four of them, as the fight sees them: health and glow when they are fully grown, colours, and what they do with their own hands. what their cognitos can do is in level.js.
   in a move, h is the damage of each blow, the last being the big one. all: everyone on the other side. to: 'one' or 'all' of their own side. fx: something other than damage. at: how many turns it lasts */
const HALVES = {
  moth: [[0, -3], [14, -18], [38, -31], [62, -46], [80, -64], [93, -90], [92, -60], [86, -36], [81, -24], [94, -16], [78, 10], [79, 30], [71, 71], [66, 46], [55, 30], [41, 48], [37, 34], [26, 23], [8, 24], [0, 42]],
  domino: [[0, -12], [18, -24], [44, -34], [74, -54], [99, -62], [92, -24], [84, 8], [66, 28], [38, 34], [16, 24], [0, 28]],
  /* iron, and bars */ gate: [[0, -30], [30, -34], [62, -42], [98, -58], [104, -20], [98, 22], [80, 42], [56, 44], [30, 32], [14, 30], [0, 44]],
  goggles: [[0, -20], [12, -40], [34, -52], [60, -50], [80, -34], [88, -14], [100, -16], [100, 14], [88, 12], [78, 32], [56, 46], [30, 42], [11, 24], [0, 14]]
};
const EYES = {
  moth: (c, k) => `<path d="M10,9 L24,0 L40,-7 L64,-15 L56,-2 L44,6 L28,11Z" fill="${c}"/><circle cx="36" cy="${-k}" r="${5 * k}" fill="#120a1d"/>`,
  domino: (c, k) => `<path d="M10,6 C18,-18 52,-28 76,-30 C70,-2 40,18 10,6Z" fill="${c}"/><ellipse cx="40" cy="-8" rx="${7 * k}" ry="${9 * k}" fill="#120a1d"/><path d="M60,-42 L88,-50 L80,-36Z" fill="${c}" opacity=".55"/>`,
  gate: (c, k) => `<path d="M4,-4 L34,-16 L98,-44 L98,-30 L52,-10 L6,10Z" fill="${c}"/><path d="M16,14 L36,-1 L70,-11 L60,8 L38,18Z" fill="${c}"/><circle cx="44" cy="5" r="${6 * k}" fill="#120a1d"/><path d="M62,20h5v16h-5zM72,18h5v16h-5zM82,16h5v14h-5z" fill="${c}" opacity=".6"/>`,
  goggles: (c, k) => `<circle cx="46" cy="-4" r="33" fill="none" stroke="${c}" stroke-width="8"/><path d="M24,-6 C32,-22 60,-22 68,-6 C60,8 32,8 24,-6Z" fill="${c}"/><circle cx="46" cy="-6" r="${8 * k}" fill="#120a1d"/>`
};
export const mask = (kind, fill, edge = 'var(--ac)') => { const H = HALVES[kind]; return `<path d="M${H.map(p => p.join()).join('L')}L${[...H].reverse().map(p => -p[0] + ',' + p[1]).join('L')}Z" fill="${fill}" stroke="${edge}" stroke-width="5" stroke-linejoin="round"/>`; };
export const slits = (kind, c, k = 1) => [1, -1].map(s => `<g transform="scale(${s} 1)">${EYES[kind](c, k)}</g>`).join('');

export const FOLK = [
  { id: 'vesper', n: 'Vesper', kind: 'moth', cog: null, who: 'Lantern Queen', call: 'Call the Lantern Queen', hp: 175, gl: 110, ac: '#6fe6bd', ac2: '#c9ffe9', un: '#8a45f0', deep: '#58d9ad', dark: '#2a1440',
    atk: ['Attack', 'Throw three cards'], trick: ['steal', 'Steal', 'Hit and steal glow'] },
  { id: 'harrow', n: 'Harrow', kind: 'gate', cog: 'gate', who: 'Old Gatebreaker', call: 'Call Old Gatebreaker', hp: 210, gl: 64, ac: '#ffe14a', ac2: '#fff6bd', un: '#2f5cf0', deep: '#f0bf24', dark: '#101c4d',
    atk: ['Attack', 'Three quick punches'], blow: [[.62, 18], [.80, 18], [1.08, 28]], trick: ['taunt', 'Taunt', 'Enemies target you'] },
  { id: 'gus', n: 'Gus', kind: 'goggles', cog: 'bog', who: 'Judge Bogwick', call: 'Call Judge Bogwick', hp: 175, gl: 110, ac: '#a4e84a', ac2: '#ecffc4', un: '#e8542e', deep: '#6fbf2a', dark: '#1c3a1a',
    atk: ['Attack', 'Run in and swing'], blow: [[.68, 54]], trick: ['jinx', 'Heckle', 'Insult an enemy to weaken it'] },
  { id: 'poppy', n: 'Rosette', kind: 'domino', cog: 'mart', who: 'Miss Emberwick', call: 'Call Miss Emberwick', hp: 150, gl: 150, ac: '#ff8264', ac2: '#ffe0d2', un: '#8a2348', deep: '#f0583c', dark: '#3f1226',
    atk: ['Attack', 'Leap in and kick'], blow: [[.80, 50]], trick: ['cocoa', 'Cocoa', 'Heal a teammate'] },
];
export const BAG = [
  { id: 'nectar', n: 'Nectar', to: 'one', d: 'Heals one teammate for 80 HP.', el: 'cure', cure: 80 },
  { id: 'drop', n: 'Moondrop', to: 'one', d: 'Gives one teammate 55 glow.', el: 'moon', glow: 55 },
  { id: 'bell', n: 'Little Bell', to: 'out', d: 'Revives one teammate with half HP.', el: 'up', wake: .5 },
  { id: 'comb', n: 'Honeycomb', to: 'all', d: 'Heals the whole team for 65 HP each.', el: 'cure', cure: 65 },
  { id: 'jelly', n: 'Royal Jelly', to: 'one', d: 'Fully heals one teammate.', el: 'cure', cure: 999 },
  { id: 'milk', n: 'Night Milk', to: 'all', d: 'Gives the whole team 35 glow each.', el: 'moon', glow: 35 },
  { id: 'tea', n: 'Ember Tea', to: 'all', d: 'Your whole team deals 35% more damage for 3 turns.', el: 'up', fx: 'atk', at: 3 },
  { id: 'syrup', n: 'Wool Syrup', to: 'all', d: 'Your whole team takes 35% less damage for 3 turns.', el: 'up', fx: 'def', at: 3 }
], POCKETS = { nectar: 3, drop: 2, bell: 2 };
/* what each kind of enemy fears (over 1.5 knocks it down) and shrugs off */
export const WEAK = { fire: 1.6, hit: 1.5, moon: 1.1, ice: .55, gale: .6 }, WEAKW = { gale: 1.6, ice: 1.5, slash: 1.2, fire: .5, bolt: .7 };

/* ---------------------------------------------------------------- what things cost, and what can be worn. both shops are on Tallow Market (store.js is the rooms, till.js the buying)
   moon coins come out of fights and chests, and treasures can be sold. PURSE is what is in his pocket on the first morning */
export const PURSE = 900, PRICE = { nectar: 80, drop: 110, bell: 200, comb: 260, jelly: 240, milk: 280, tea: 180, syrup: 180 }, NEW = { tea: 1, syrup: 1 };
/* to: whose hands it fits, or anybody's. up: how much harder they hit. down: how much less it hurts. hp, gl: how much more they can hold. purse: more coins from every fight */
export const GEAR = [
  { id: 'v0', k: 'arm', to: 'vesper', n: 'Old Deck', d: 'The first deck he ever used.', cost: 0 },
  { id: 'v1', k: 'arm', to: 'vesper', n: 'Silver-Edge Deck', d: 'Cards with sharp silver edges.', up: .12, cost: 650 },
  { id: 'v2', k: 'arm', to: 'vesper', n: 'Eclipse Deck', d: 'A strong deck covered in moons.', up: .26, cost: 1600 },
  { id: 'h0', k: 'arm', to: 'harrow', n: 'Taped Hands', d: 'Just tape around his hands.', cost: 0 },
  { id: 'h1', k: 'arm', to: 'harrow', n: 'Riveted Gloves', d: 'Tough gloves with metal rivets.', up: .12, cost: 650 },
  { id: 'h2', k: 'arm', to: 'harrow', n: 'Gate Gloves', d: 'Heavy gloves made from an old iron gate.', up: .26, cost: 1600 },
  { id: 'p0', k: 'arm', to: 'gus', n: 'Trash Can Lid', d: 'He found it behind the gym.', cost: 0 },
  { id: 'p1', k: 'arm', to: 'gus', n: 'Hockey Stick', d: 'Borrowed from the team. They don\u2019t know.', up: .12, cost: 650 },
  { id: 'p2', k: 'arm', to: 'gus', n: 'Cast-Iron Pan', d: 'His grandmother\u2019s. Very heavy.', up: .26, cost: 1600 },
  { id: 't0', k: 'arm', to: 'poppy', n: 'Dance Shoes', d: 'Her old practice shoes.', cost: 0 },
  { id: 't1', k: 'arm', to: 'poppy', n: 'Steel Heels', d: 'Boots with steel in the heels.', up: .12, cost: 650 },
  { id: 't2', k: 'arm', to: 'poppy', n: 'Red Curtain Boots', d: 'Made for a famous dancer. Light and strong.', up: .26, cost: 1600 },
  { id: 'g1', k: 'coat', n: 'Quilted Vest', d: 'A padded vest to wear under your clothes.', down: .10, cost: 480 },
  { id: 'g2', k: 'coat', n: 'Moth-Wool Lining', d: 'A soft lining that is very hard to cut.', down: .20, cost: 1300 },
  { id: 'c1', k: 'charm', n: 'Warm Locket', d: 'A locket with a tiny candle inside.', hp: 40, cost: 700 },
  { id: 'c2', k: 'charm', n: 'Blue Glass Bead', d: 'A glass bead that looks like an eye.', gl: 40, cost: 700 },
  { id: 'c3', k: 'charm', n: 'Lucky Button', d: 'A button that brings good luck.', purse: .15, cost: 850 }
], KINDS = [['arm', 'Weapons', 'Do more damage'], ['coat', 'Guards', 'Take less damage'], ['charm', 'Charms', 'Small bonuses']];
/* what it does, in numbers */
export const does = g => [g.up && `${Math.round(g.up * 100)}% more damage`, g.down && `${Math.round(g.down * 100)}% less damage taken`, g.hp && `+${g.hp} max HP`, g.gl && `+${g.gl} max glow`, g.purse && `${Math.round(g.purse * 100)}% more coins from fights`].filter(Boolean).join(', ') || 'Starting gear';
export const worn = (m, k) => GEAR.find(g => g.id === (m.gear || {})[k]);
/* put it on, and work out again how much they can hold. whatever more there is room for, they have */
export const wear = (m, g) => { m.gear = { ...m.gear, [g.k]: g.id }; m.base ??= { hp: m.mhp, gl: m.mgl }; const plus = m.plus || {}, L = Object.values(m.gear).map(i => GEAR.find(q => q.id === i)).filter(Boolean), sum = k => L.reduce((a, q) => a + (q[k] || 0), 0), h = m.base.hp + sum('hp') + (plus.hp || 0), l = m.base.gl + sum('gl') + (plus.gl || 0); if (m.hp > 0) m.hp = Math.max(1, Math.min(h, m.hp + h - m.mhp)); m.gl = Math.max(0, Math.min(l, m.gl + l - m.mgl)); m.mhp = h; m.mgl = l; m.up_ = sum('up'); m.down_ = sum('down'); };
/* as they were on the first morning */
export const strip = m => { m.gear = {}; m.own = new Set(); const g = GEAR.find(q => q.to === m.id && !q.cost); m.own.add(g.id); wear(m, g); };
/* treasures. what the mender gives for each */
export const HOARD = { soul: ['Soul Jar', 220], candle: ['Golden Candle', 180], crown: ['Drowned Crown', 340], key: ['Warden\u2019s Key', 160], stone: ['Moonstone', 260] };
