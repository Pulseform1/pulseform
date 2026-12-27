/* The four of them, as the fight sees them. Physical moves cost health (hp), anything with magic in it costs glow (c).
   h: the damage of each blow, the last being the big one.  all: everyone on the other side.  to: 'one' or 'all' of their own side.
   fx: something other than damage. at: how many turns it lasts */
const HALVES = {
  moth: [[0, -3], [14, -18], [38, -31], [62, -46], [80, -64], [93, -90], [92, -60], [86, -36], [81, -24], [94, -16], [78, 10], [79, 30], [71, 71], [66, 46], [55, 30], [41, 48], [37, 34], [26, 23], [8, 24], [0, 42]],
  owl: [[0, -36], [16, -54], [42, -60], [58, -88], [74, -62], [84, -26], [82, 6], [68, 34], [46, 56], [22, 68], [0, 76]],
  wolf: [[0, -26], [22, -40], [40, -52], [56, -94], [76, -56], [84, -24], [96, 4], [78, 10], [86, 36], [60, 30], [48, 50], [26, 36], [12, 44], [0, 34]],
  bat: [[0, -16], [14, -32], [32, -40], [54, -64], [92, -92], [94, -50], [82, -20], [98, 6], [74, 8], [70, 34], [48, 18], [32, 38], [16, 22], [0, 30]]
};
const EYES = {
  moth: (c, k) => `<path d="M10,9 L24,0 L40,-7 L64,-15 L56,-2 L44,6 L28,11Z" fill="${c}"/><circle cx="36" cy="${-k}" r="${5 * k}" fill="#120a1d"/>`,
  owl: (c, k) => `<circle cx="36" cy="-10" r="25" fill="${c}"/><circle cx="36" cy="-10" r="25" fill="none" stroke="#120a1d" stroke-width="4"/><path d="M36,-10 V-27 M36,-10 L47,-3" stroke="#120a1d" stroke-width="6" stroke-linecap="round" opacity="${k > .5 ? 1 : 0}"/><path d="M0,4 L9,16 L0,36Z" fill="${c}"/>`,
  wolf: (c, k) => `<path d="M16,8 L34,-8 L68,-18 L58,0 L38,10Z" fill="${c}"/><circle cx="42" cy="-3" r="${5 * k}" fill="#120a1d"/><path d="M26,-28 L60,-40 L58,-32 L30,-22Z" fill="${c}" opacity=".55"/>`,
  bat: (c, k) => `<path d="M12,2 C18,-20 58,-26 68,-14 C64,6 32,14 12,2Z" fill="${c}"/><circle cx="42" cy="-7" r="${8 * k}" fill="#120a1d"/><path d="M64,-62 L82,-78 L80,-48 L70,-36Z" fill="${c}" opacity=".55"/>`
};
export const mask = (kind, fill, edge = 'var(--ac)') => { const H = HALVES[kind]; return `<path d="M${H.map(p => p.join()).join('L')}L${[...H].reverse().map(p => -p[0] + ',' + p[1]).join('L')}Z" fill="${fill}" stroke="${edge}" stroke-width="5" stroke-linejoin="round"/>`; };
export const slits = (kind, c, k = 1) => [1, -1].map(s => `<g transform="scale(${s} 1)">${EYES[kind](c, k)}</g>`).join('');

export const FOLK = [
  { id: 'vesper', n: 'Vesper', kind: 'moth', cog: null, who: 'Lantern Queen', call: 'Call the Lantern Queen', hp: 320, gl: 110, ac: '#6fe6bd', ac2: '#c9ffe9', un: '#8a45f0', deep: '#58d9ad', dark: '#2a1440',
    atk: ['Attack', 'Throw three cards'], trick: ['steal', 'Steal', 'Hit and steal glow'], sk: [
      { k: 'summon', n: 'Moon Scythe', el: 'slash', hp: 34, d: 'Heavy slash damage to one enemy.', h: [66, 66, 96] },
      { k: 'rush', n: 'Crescent Rush', el: 'slash', hp: 20, d: 'Medium slash damage to one enemy. Hits four times.', h: [26, 26, 32, 62] },
      { k: 'fire', n: 'Lantern Blaze', el: 'fire', c: 12, d: 'Medium fire damage to one enemy.', h: [24, 24, 24, 76] },
      { k: 'dusk', all: 1, n: 'Dusk Wings', el: 'moon', c: 14, d: 'Medium moon damage to all enemies.', h: [20, 20, 20, 66] },
      { k: 'eclipse', all: 1, n: 'Eclipse', el: 'moon', c: 32, d: 'Heavy moon damage to all enemies.', h: [240] }] },
  { id: 'harrow', n: 'Harrow', kind: 'wolf', cog: 'gate', who: 'Old Gatebreaker', call: 'Call Old Gatebreaker', hp: 430, gl: 64, ac: '#ffe14a', ac2: '#fff6bd', un: '#2f5cf0', deep: '#f0bf24', dark: '#101c4d',
    atk: ['Attack', 'Three quick punches'], blow: [[.62, 18], [.80, 18], [1.08, 28]], trick: ['taunt', 'Taunt', 'Enemies target you'], sk: [
      { k: 'gate_break', n: 'Railbreaker', el: 'hit', hp: 30, d: 'Heavy punch damage to one enemy.', h: [44, 44, 118] },
      { k: 'gate_charge', all: 1, n: 'Pack Rush', el: 'hit', hp: 44, d: 'Medium punch damage to all enemies.', h: [30, 30, 96] },
      { k: 'gate_bolt', n: 'Storm Collar', el: 'bolt', c: 10, d: 'Medium lightning damage to one enemy.', h: [28, 36, 92] },
      { k: 'gate_storm', all: 1, n: 'Thunder Run', el: 'bolt', c: 18, d: 'Medium lightning damage to all enemies.', h: [24, 30, 74] },
      { k: 'gate_howl', to: 'all', n: 'Howl', el: 'up', c: 12, fx: 'atk', at: 3, d: 'Your whole team deals 35% more damage for 3 turns.' }] },
  { id: 'pip', n: 'Pip', kind: 'bat', cog: 'baro', who: 'Upside Baroness', call: 'Call the Upside Baroness', hp: 250, gl: 130, ac: '#ff7dc0', ac2: '#ffdcef', un: '#3a9fe8', deep: '#ff5fae', dark: '#3d1038',
    atk: ['Attack', 'Flip in and hit'], blow: [[.68, 50]], trick: ['jinx', 'Jinx', 'Weaken an enemy'], sk: [
      { k: 'baro_chill', n: 'Cold Cave', el: 'ice', c: 10, d: 'Medium ice damage to one enemy.', h: [44, 104] },
      { k: 'baro_garden', all: 1, n: 'Frost Garden', el: 'ice', c: 18, d: 'Medium ice damage to all enemies.', h: [34, 88] },
      { k: 'baro_lull', n: 'Lullaby', el: 'moon', c: 14, fx: 'sleep', at: 1, d: 'Puts one enemy to sleep for a turn. Hitting them wakes them up.' },
      { k: 'baro_echo', all: 1, n: 'Echo', el: 'gale', c: 12, fx: 'dn', at: 3, d: 'All enemies take 30% more damage for a few turns.' },
      { k: 'baro_cap', to: 'one', n: 'Nightcap', el: 'cure', c: 8, cure: 80, d: 'Heals one teammate for 80 HP.' }] },
  { id: 'tawny', n: 'Tawny', kind: 'owl', cog: 'hush', who: 'Matron Hush', call: 'Call Matron Hush', hp: 300, gl: 150, ac: '#ffa95c', ac2: '#ffe8c9', un: '#1c9a94', deep: '#f28a35', dark: '#4a2114',
    atk: ['Attack', 'Dive in and hit'], blow: [[.80, 52]], trick: ['cocoa', 'Cocoa', 'Heal a teammate'], sk: [
      { k: 'hush_mend', to: 'one', n: 'Mend', el: 'cure', c: 10, cure: 170, d: 'Heals one teammate for 170 HP.' },
      { k: 'hush_roost', to: 'all', n: 'Roost', el: 'cure', c: 24, cure: 110, d: 'Heals the whole team for 110 HP each.' },
      { k: 'hush_wake', to: 'out', n: 'Wake Up, Love', el: 'cure', c: 22, wake: .6, d: 'Revives one teammate with 60% HP.' },
      { k: 'hush_shawl', to: 'all', n: 'Shawl', el: 'up', c: 14, fx: 'def', at: 3, d: 'Your whole team takes 35% less damage for 3 turns.' },
      { k: 'hush_gale', all: 1, n: 'Feather Gale', el: 'gale', c: 16, d: 'Medium wind damage to all enemies.', h: [28, 28, 74] },
      { k: 'hush_dive', n: 'Talon Dive', el: 'slash', hp: 24, d: 'Medium slash damage to one enemy.', h: [26, 26, 26, 72] }] }
];
export const BAG = [
  { id: 'nectar', n: 'Nectar', to: 'one', d: 'Heals one teammate for 150 HP.', el: 'cure', cure: 150 },
  { id: 'drop', n: 'Moondrop', to: 'one', d: 'Gives one teammate 55 glow.', el: 'moon', glow: 55 },
  { id: 'bell', n: 'Little Bell', to: 'out', d: 'Revives one teammate with half HP.', el: 'up', wake: .5 },
  { id: 'comb', n: 'Honeycomb', to: 'all', d: 'Heals the whole team for 120 HP each.', el: 'cure', cure: 120 },
  { id: 'jelly', n: 'Royal Jelly', to: 'one', d: 'Heals one teammate all the way.', el: 'cure', cure: 999 },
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
  { id: 'v0', k: 'arm', to: 'vesper', n: 'Old Deck', d: 'The one he learned on. Three cards are missing.', cost: 0 },
  { id: 'v1', k: 'arm', to: 'vesper', n: 'Silver-Edge Deck', d: 'Every card has been sharpened, very patiently.', up: .12, cost: 650 },
  { id: 'v2', k: 'arm', to: 'vesper', n: 'Eclipse Deck', d: 'All the suits are moons. It shuffles itself when nobody looks.', up: .26, cost: 1600 },
  { id: 'h0', k: 'arm', to: 'harrow', n: 'Taped Hands', d: 'Tape. Just tape.', cost: 0 },
  { id: 'h1', k: 'arm', to: 'harrow', n: 'Riveted Gloves', d: 'Eleven rivets each. He counted, and then he counted again.', up: .12, cost: 650 },
  { id: 'h2', k: 'arm', to: 'harrow', n: 'Gate Gloves', d: 'Made from a real gate. Please do not ask which one.', up: .26, cost: 1600 },
  { id: 'p0', k: 'arm', to: 'pip', n: 'School Shoes', d: 'Technically allowed.', cost: 0 },
  { id: 'p1', k: 'arm', to: 'pip', n: 'Spring Heels', d: 'There is a spring in them. An actual spring.', up: .12, cost: 650 },
  { id: 'p2', k: 'arm', to: 'pip', n: 'Loud Boots', d: 'They come down very hard, and everybody hears.', up: .26, cost: 1600 },
  { id: 't0', k: 'arm', to: 'tawny', n: 'Garden Gloves', d: 'Still a bit of soil in the left one.', cost: 0 },
  { id: 't1', k: 'arm', to: 'tawny', n: 'Talon Rings', d: 'Four rings, joined together. Do not wave at people.', up: .12, cost: 650 },
  { id: 't2', k: 'arm', to: 'tawny', n: 'Great Owl Talons', d: 'Light, quiet, and polished every Sunday.', up: .26, cost: 1600 },
  { id: 'g1', k: 'coat', n: 'Quilted Vest', d: 'Worn under everything. You will be warm.', down: .10, cost: 480 },
  { id: 'g2', k: 'coat', n: 'Moth-Wool Lining', d: 'Moths will not eat it. They seem to respect it.', down: .20, cost: 1300 },
  { id: 'c1', k: 'charm', n: 'Warm Locket', d: 'There is a very small candle in it.', hp: 70, cost: 700 },
  { id: 'c2', k: 'charm', n: 'Blue Glass Bead', d: 'Look into it for long enough and it looks back.', gl: 40, cost: 700 },
  { id: 'c3', k: 'charm', n: 'Lucky Button', d: 'It fell off something important.', purse: .15, cost: 850 }
], KINDS = [['arm', 'Weapons', 'To hit things with'], ['coat', 'Guards', 'To be hit in'], ['charm', 'Charms', 'To keep in a pocket']];
/* what it does, in numbers */
export const does = g => [g.up && `${Math.round(g.up * 100)}% more damage`, g.down && `${Math.round(g.down * 100)}% less damage taken`, g.hp && `+${g.hp} most HP`, g.gl && `+${g.gl} most glow`, g.purse && `${Math.round(g.purse * 100)}% more coins from fights`].filter(Boolean).join(', ') || 'What they started with';
export const worn = (m, k) => GEAR.find(g => g.id === (m.gear || {})[k]);
/* put it on, and work out again how much they can hold. whatever more there is room for, they have */
export const wear = (m, g) => { m.gear = { ...m.gear, [g.k]: g.id }; m.base ??= { hp: m.mhp, gl: m.mgl }; const plus = m.plus || {}, L = Object.values(m.gear).map(i => GEAR.find(q => q.id === i)).filter(Boolean), sum = k => L.reduce((a, q) => a + (q[k] || 0), 0), h = m.base.hp + sum('hp') + (plus.hp || 0), l = m.base.gl + sum('gl') + (plus.gl || 0); if (m.hp > 0) m.hp = Math.max(1, Math.min(h, m.hp + h - m.mhp)); m.gl = Math.max(0, Math.min(l, m.gl + l - m.mgl)); m.mhp = h; m.mgl = l; m.up_ = sum('up'); m.down_ = sum('down'); };
/* as they were on the first morning */
export const strip = m => { m.gear = {}; m.own = new Set(); const g = GEAR.find(q => q.to === m.id && !q.cost); m.own.add(g.id); wear(m, g); };
/* treasures. what the mender gives for each */
export const HOARD = { soul: ['Soul Jar', 220], candle: ['Golden Candle', 180], crown: ['Drowned Crown', 340], key: ['Warden\u2019s Key', 160], stone: ['Moonstone', 260] };
