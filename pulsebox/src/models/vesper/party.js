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
    atk: ['Attack', 'Throw a card'], trick: ['steal', 'Steal', 'Take back glow'], sk: [
      { k: 'summon', n: 'Moon Scythe', el: 'slash', hp: 34, d: 'Two great crescents close into a full moon. Heavy.', h: [66, 66, 96] },
      { k: 'rush', n: 'Crescent Rush', el: 'slash', hp: 20, d: 'She cuts past and back. The wounds open late.', h: [26, 26, 32, 62] },
      { k: 'fire', n: 'Lantern Blaze', el: 'fire', c: 12, d: 'Three burning lights thrown from her lantern.', h: [24, 24, 24, 76] },
      { k: 'dusk', all: 1, n: 'Dusk Wings', el: 'moon', c: 14, d: 'Three wingbeats of pure night, and a storm of moths.', h: [20, 20, 20, 66] },
      { k: 'eclipse', all: 1, n: 'Eclipse', el: 'moon', c: 32, d: 'The moon goes out. Then all of its light returns at once.', h: [240] }] },
  { id: 'harrow', n: 'Harrow', kind: 'wolf', cog: 'gate', who: 'Old Gatebreaker', call: 'Call Old Gatebreaker', hp: 430, gl: 64, ac: '#ffe14a', ac2: '#fff6bd', un: '#2f5cf0', deep: '#f0bf24', dark: '#101c4d',
    atk: ['Attack', 'One, two, uppercut'], blow: [[.62, 18], [.80, 18], [1.08, 28]], trick: ['taunt', 'Taunt', 'Make them hit you'], sk: [
      { k: 'gate_break', n: 'Railbreaker', el: 'hit', hp: 30, d: 'Left, right, and then both fists through the floor.', h: [44, 44, 118] },
      { k: 'gate_charge', all: 1, n: 'Pack Rush', el: 'hit', hp: 44, d: 'He goes through all of them. He does not go round.', h: [30, 30, 96] },
      { k: 'gate_bolt', n: 'Storm Collar', el: 'bolt', c: 10, d: 'Pulls one bolt out of the sky and puts it where he likes.', h: [28, 36, 92] },
      { k: 'gate_storm', all: 1, n: 'Thunder Run', el: 'bolt', c: 18, d: 'The whole storm follows his fist down.', h: [24, 30, 74] },
      { k: 'gate_howl', to: 'all', n: 'Howl', el: 'up', c: 12, fx: 'atk', at: 3, d: 'Everyone hits harder for three turns.' }] },
  { id: 'pip', n: 'Pip', kind: 'bat', cog: 'baro', who: 'Upside Baroness', call: 'Call the Upside Baroness', hp: 250, gl: 130, ac: '#ff7dc0', ac2: '#ffdcef', un: '#3a9fe8', deep: '#ff5fae', dark: '#3d1038',
    atk: ['Attack', 'Tumble in and swat'], blow: [[.68, 50]], trick: ['jinx', 'Jinx', 'Trip one of them up'], sk: [
      { k: 'baro_chill', n: 'Cold Cave', el: 'ice', c: 10, d: 'She points. It gets very cold there.', h: [44, 104] },
      { k: 'baro_garden', all: 1, n: 'Frost Garden', el: 'ice', c: 18, d: 'She spins, and ice grows wherever her shadow falls.', h: [34, 88] },
      { k: 'baro_lull', n: 'Lullaby', el: 'moon', c: 14, fx: 'sleep', at: 1, d: 'One of them nods off and misses a turn. A blow wakes them.' },
      { k: 'baro_echo', all: 1, n: 'Echo', el: 'gale', c: 12, fx: 'dn', at: 3, d: 'They hear it from every side. All of them take more damage.' },
      { k: 'baro_cap', to: 'one', n: 'Nightcap', el: 'cure', c: 8, cure: 80, d: 'A small warm something. Gives one friend 80 HP.' }] },
  { id: 'tawny', n: 'Tawny', kind: 'owl', cog: 'hush', who: 'Matron Hush', call: 'Call Matron Hush', hp: 300, gl: 150, ac: '#ffa95c', ac2: '#ffe8c9', un: '#1c9a94', deep: '#f28a35', dark: '#4a2114',
    atk: ['Attack', 'Dive, wings first'], blow: [[.80, 52]], trick: ['cocoa', 'Cocoa', 'Warm up a friend'], sk: [
      { k: 'hush_mend', to: 'one', n: 'Mend', el: 'cure', c: 10, cure: 170, d: 'Turns the clock back on one friend. 170 HP.' },
      { k: 'hush_roost', to: 'all', n: 'Roost', el: 'cure', c: 24, cure: 110, d: 'Room for everyone under here. 110 HP each.' },
      { k: 'hush_wake', to: 'out', n: 'Wake Up, Love', el: 'cure', c: 22, wake: .6, d: 'Gets a fallen friend back on their feet.' },
      { k: 'hush_shawl', to: 'all', n: 'Shawl', el: 'up', c: 14, fx: 'def', at: 3, d: 'Wraps everyone up. They take less for three turns.' },
      { k: 'hush_gale', all: 1, n: 'Feather Gale', el: 'gale', c: 16, d: 'Two beats of those wings and the room is weather.', h: [28, 28, 74] },
      { k: 'hush_dive', n: 'Talon Dive', el: 'slash', hp: 24, d: 'Quiet, quiet, quiet, and then talons.', h: [26, 26, 26, 72] }] }
];
export const BAG = [
  { id: 'nectar', n: 'Nectar', to: 'one', d: 'Sweet and warm. Gives one friend 150 HP.', el: 'cure', cure: 150 },
  { id: 'drop', n: 'Moondrop', to: 'one', d: 'A bead of moonlight. Gives one friend 55 glow.', el: 'moon', glow: 55 },
  { id: 'bell', n: 'Little Bell', to: 'out', d: 'One ring and a fallen friend sits up with half their health.', el: 'up', wake: .5 }
], POCKETS = { nectar: 3, drop: 2, bell: 2 };
/* what each kind of enemy fears (over 1.5 knocks it down) and shrugs off */
export const WEAK = { fire: 1.6, hit: 1.5, moon: 1.1, ice: .55, gale: .6 }, WEAKW = { gale: 1.6, ice: 1.5, slash: 1.2, fire: .5, bolt: .7 };
