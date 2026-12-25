/* Let There Be Watts: every number and word in the game. The sun has overslept; you relight the world until it wakes up. */
// effect keys (see engine.js): all, g0..g13 multiply; crank, lamp (lamp price), cost (machine price), off (share earned while away), cap (hours away), spark, beam, fly (how often), flyb (firefly strength), cd (skill wait), surge (skill strength), mile (extra per milestone), glow (extra per lamp), slot
const EXPO = .65;
const GENS = [
  { id: 'crank', n: 'Hand Crank', c: 10, d: 'Squeaky. Honest. Yours.', inv: ['Oiled Handle', 'Longer Lever', 'Second Hand', 'Double Gears', 'Crank That Cranks Itself'] },
  { id: 'hamster', n: 'Hamster Wheel', c: 130, d: 'He was going to run anyway.', inv: ['Sunflower Seeds', 'Tiny Trainers', 'Motivational Poster', 'Hamster Relay', 'Marathon Season'] },
  { id: 'potato', n: 'Potato Battery', c: 1600, d: 'Science fair winner, four years running.', inv: ['Copper Nails', 'Bigger Spuds', 'Sweet Potatoes', 'Mash Circuit', 'The Eternal Potato'] },
  { id: 'bike', n: 'Bike Club', c: 2.1e4, d: 'Going nowhere, lighting everything.', inv: ['Padded Seats', 'Fast Playlist', 'Tandem Night', 'Downhill Both Ways', 'Tour de Dark'] },
  { id: 'wind', n: 'Windmill', c: 2.9e5, d: 'It helps if you blow.', inv: ['Taller Tower', 'Whale-shaped Blades', 'Kite Assistants', 'Bottled Gales', 'North Wind on Payroll'] },
  { id: 'water', n: 'Water Wheel', c: 4.2e6, d: 'The river never clocks out.', inv: ['Wider Buckets', 'Otter Crew', 'Melted Snow', 'Rapids by Appointment', 'A Very Long River'] },
  { id: 'solar', n: 'Moon Panels', c: 6.4e7, d: 'No sun? Fine. Moonlight it is.', inv: ['Polished Glass', 'Full Moon Contract', 'Moon Mirrors', 'Extra Moon', 'Moonlight Savings Time'] },
  { id: 'geo', n: 'Volcano Tap', c: 1e9, d: 'Do not ask how we got the tap in.', inv: ['Heatproof Boots', 'Lava Straws', 'Polite Eruptions', 'Core Sample', 'The Mountain Hums Along'] },
  { id: 'dam', n: 'Great Dam', c: 1.7e10, d: 'Holds back a whole lake of maybe.', inv: ['Thicker Walls', 'Fish Elevator', 'Triple Turbines', 'Lake on Top of the Lake', 'Dam Fine Engineering'] },
  { id: 'storm', n: 'Storm Catcher', c: 3.1e11, d: 'A jar, a kite and a lot of nerve.', inv: ['Rubber Gloves', 'Thunder Whistle', 'Cloud Farm', 'Storm Subscription', 'Lightning Strikes Twice'] },
  { id: 'fusion', n: 'Pocket Star', c: 6e12, d: 'A small one. For practice.', inv: ['Star Leash', 'Magnetic Mittens', 'Second Pocket', 'Star Daycare', 'Constellation Licence'] },
  { id: 'tide', n: 'Moon Tether', c: 1.3e14, d: 'We tied a rope to the moon. It pulls.', inv: ['Stronger Rope', 'Tide Timetable', 'Spare Moon', 'Moon Carousel', 'The Moon Leans In'] },
  { id: 'dream', n: 'Dream Mill', c: 3e15, d: 'Everyone asleep is dreaming of morning.', inv: ['Softer Pillows', 'Warm Milk', 'Shared Dreams', 'Lucid Shift', 'The Same Dream, Everywhere'] },
  { id: 'spark', n: 'First Spark', c: 7.5e16, d: 'The one that started everything. Found it under the sofa.', inv: ['Dust It Off', 'Cup Your Hands', 'Tell It a Story', 'Let It Remember', 'Begin Again'] },
];
// one curve sets what every machine makes, so a dearer machine is always better but never by too much
GENS.forEach(g => { const r = .7 * Math.pow(g.c / 10, EXPO), p = Math.pow(10, Math.floor(Math.log10(r)) - 1); g.r = r < 10 ? Math.round(r * 10) / 10 : Math.round(r / p) * p; });
const INV_AT = [5, 25, 60, 120, 200], INV_X = [2, 2, 2, 3, 3];
// the places, from one bedroom to all the stars. n lamps, b the first lamp's price, g how fast it climbs, x what each lamp does to everything
const AREAS = [
  { id: 'bedroom', n: 'The bedroom', lamps: 8, b: 14, g: 1.5, x: 1.06, say: 'It is dark. It has been dark since the sun went to bed and did not get up. You find a crank.', done: 'You can see your own hands again. Across the landing, the rest of the house is waiting.' },
  { id: 'house', n: 'The house', lamps: 14, b: 900, g: 1.45, x: 1.045, say: 'Grandma has been knitting by feel for a week. The jumper has three arms.', done: 'Grandma counts the sleeves and says nothing. Outside, somebody notices your windows.' },
  { id: 'street', n: 'Lantern Street', lamps: 18, b: 120000, g: 1.42, x: 1.035, say: 'The neighbours stand at their gates. They have brought their broken lamps with them.', done: 'The street stays up all night, just to look at itself.' },
  { id: 'town', n: 'Little Dimsby', lamps: 22, b: 2.5e08, g: 1.4, x: 1.03, say: 'The town clock stopped at 7:42. Nobody knows which 7:42.', done: 'The clock starts. It is 7:43. Everyone cheers.' },
  { id: 'city', n: 'Nocturne City', lamps: 26, b: 4e12, g: 1.45, x: 1.03, say: 'Nine million people, one torch between them. They take turns.', done: 'From the top floor you can see how far the dark goes. It goes quite far.' },
  { id: 'country', n: 'The whole country', lamps: 30, b: 2e18, g: 1.5, x: 1.03, say: 'The trains have been driving very, very carefully.', done: 'Farmers wave from field to field. The cows are pretending they were never scared.' },
  { id: 'planet', n: 'The planet', lamps: 34, b: 9e23, g: 1.55, x: 1.03, say: 'Penguins, sailors, astronauts: everybody has been waiting for you.', done: 'The whole round world is glowing. High above, something enormous rolls over and mumbles.' },
  { id: 'sky', n: 'The neighbour planets', lamps: 38, b: 1e35, g: 1.65, x: 1.03, say: 'Mars asks if you could do Mars next.', done: 'Every planet has a porch light now. The sun pulls the blanket over its head.' },
  { id: 'stars', n: 'All the stars', lamps: 48, b: 1e46, g: 1.75, x: 1.03, say: 'The stars went out to be polite. It is time to tell them they can come back on.', done: 'Every star is lit. The sun opens one eye. Then the other.' },
];
// big ideas: things you invent for everybody. need: how many watts you must have made this run before it shows up
const IDEAS = [
  ['Light Switch', 400, { crank: 3 }, 'Up is on. This changes everything.'], ['Spare Fuses', 6e3, { all: 1.25 }, 'For when, not if.'], ['Extension Cord', 9e4, { all: 1.25 }, 'Reaches the garden.'], ['Lamp Oil Swap', 1.2e6, { lamp: 0.75 }, 'Lamps cost a third less.'], ['Copper Wire', 2e7, { all: 1.25 }, 'Shiny side out.'], ['Power Lunch', 3e8, { crank: 6 }, 'Soup counts.'], ['Fuse Box', 4e9, { all: 1.4 }, 'With labels. Finally.'], ['Night Shift', 6e10, { all: 1.4 }, 'It is always night. It is always their shift.'], ['Wholesale Bulbs', 9e11, { lamp: 0.7 }, 'Buy a billion, get a bulb free.'], ['Substation', 2e13, { all: 1.4 }, 'Hums in B flat.'], ['Machine Shop', 5e14, { cost: .85 }, 'Machines cost less.'], ['National Grid', 1e16, { all: 1.4 }, 'Everyone is on the same line now.'], ['Superconductors', 4e17, { all: 1.4 }, 'Very cold, very quick.'], ['Glow Paint', 2e19, { lamp: 0.65 }, 'On everything. Including the cat.'], ['Undersea Cable', 1e21, { all: 1.4 }, 'The squid are being very good about it.'], ['Factory Factory', 6e22, { cost: .8 }, 'It makes factories.'],
  ['Wireless Watts', 5e24, { all: 1.6 }, 'Stand near it and your hair agrees.'], ['Orbital Relay', 4e26, { all: 1.6 }, 'Mind your head.'], ['Moon Lamp', 5e28, { lamp: 0.6 }, 'We put a lamp on the moon. It was right there.'], ['Star Charts', 1e31, { all: 1.6 }, 'You are here. It is dark here.'], ['Gravity Belt', 1e34, { cost: .7 }, 'Heavy things, light prices.'], ['Comet Courier', 1e37, { all: 1.6 }, 'Delivers every seventy-six years. We hired several.'], ['Nebula Net', 1e40, { all: 1.6 }, 'Catch and release.'], ['Alarm Clock', 1e44, { all: 1.6 }, 'Very, very big. Aim it at the sun.'], ['Breakfast', 1e49, { all: 2 }, 'If the smell of toast does not do it, nothing will.'], ['Good Morning', 1e55, { all: 2 }, 'Practise saying it.'],
].map(([n, c, e, d], i) => ({ id: 'i' + i, n, c, e, d }));
// Sparks: what is left glowing after a blackout. max levels, first price, price growth, what each level does
const TREE = [
  { id: 'warm', n: 'Warm Wires', max: 40, c: 1, g: 1.75, e: { all: 1.35 }, d: 'All power ×1.35' },
  { id: 'grip', n: 'Strong Grip', max: 10, c: 1, g: 2, e: { crank: 2 }, d: 'Cranking ×2' },
  { id: 'cheap', n: 'Bulk Bulbs', max: 12, c: 2, g: 2.1, e: { lamp: .82 }, d: 'Lamps cost 18% less' },
  { id: 'auto0', n: 'Clockwork Buyer', max: 1, c: 6, g: 1, e: {}, d: 'Buys machines for you (can be switched off)', auto: 'gens' },
  { id: 'sleep', n: 'Night Watch', max: 5, c: 3, g: 1.9, e: { cap: 4 }, d: 'Earns for 4 more hours while you are away' },
  { id: 'dream', n: 'Sleepwalkers', max: 5, c: 4, g: 1.8, e: { off: .1 }, d: 'Earns 10% more of full power while you are away' },
  { id: 'mem', n: 'Muscle Memory', max: 5, c: 8, g: 5, e: {}, d: 'After a blackout, one more place is already lit', need: 'warm' },
  { id: 'net', n: 'Bigger Net', max: 6, c: 5, g: 2.2, e: { fly: 1.2 }, d: 'Fireflies visit 20% more often' },
  { id: 'jar', n: 'Roomier Jar', max: 3, c: 12, g: 5, e: { slot: 1 }, d: 'One more firefly in the jar' },
  { id: 'auto1', n: 'Curious Mind', max: 1, c: 25, g: 1, e: {}, d: 'Invents things by itself', auto: 'inv', need: 'auto0' },
  { id: 'mile', n: 'Round Numbers', max: 8, c: 15, g: 2.6, e: { mile: .05 }, d: 'Machine milestones are 5% stronger' },
  { id: 'glow', n: 'Softer Shades', max: 10, c: 20, g: 2.5, e: { glow: .001 }, d: 'Every lamp adds a little more' },
  { id: 'quick', n: 'Quick Fuses', max: 5, c: 14, g: 2.6, e: { cd: .88 }, d: 'Skills are ready 12% sooner' },
  { id: 'auto2', n: 'Lamplighter', max: 1, c: 80, g: 1, e: {}, d: 'Lights lamps by itself', auto: 'lamps', need: 'auto1' },
  { id: 'spend', n: 'Factory Seconds', max: 8, c: 30, g: 2.6, e: { cost: .88 }, d: 'Machines cost 12% less' },
  { id: 'ember', n: 'Keep an Ember', max: 15, c: 45, g: 2.4, e: { spark: 1.12 }, d: '12% more sparks from a blackout' },
  { id: 'small', n: 'Small but Mighty', max: 6, c: 60, g: 3.2, e: { g0: 8, g1: 6, g2: 5, g3: 4 }, d: 'The first four machines get much stronger' },
  { id: 'big', n: 'Heavy Industry', max: 10, c: 150, g: 3, e: { g8: 1.8, g9: 1.8, g10: 1.8, g11: 1.8, g12: 1.8, g13: 1.8 }, d: 'The last six machines ×1.8' },
];
// Sunbeams: what you get each time the sun nearly wakes up
const DAWN = [
  { id: 'd_all', n: 'First Ray', max: 30, c: 1, g: 2, e: { all: 2.2 }, d: 'All power ×2.2' },
  { id: 'd_spark', n: 'Morning Embers', max: 12, c: 2, g: 2.4, e: { spark: 1.35 }, d: '35% more sparks' },
  { id: 'd_keep', n: 'Never Quite Dark', max: 3, c: 4, g: 2.5, e: {}, d: 'Keep the self-running buyers after a dawn' },
  { id: 'd_lamp', n: 'Golden Bulbs', max: 10, c: 3, g: 2.4, e: { lamp: .65 }, d: 'Lamps cost 35% less' },
  { id: 'd_off', n: 'Lie In', max: 4, c: 3, g: 2, e: { cap: 6, off: .1 }, d: '6 more hours away, and more power while away' },
  { id: 'd_fly', n: 'Dusk Garden', max: 6, c: 4, g: 2.4, e: { flyb: 1.2 }, d: 'Fireflies are 20% stronger' },
  { id: 'd_glow', n: 'Long Shadows', max: 10, c: 6, g: 2.4, e: { glow: .002 }, d: 'Every lamp adds more' },
  { id: 'd_start', n: 'Head Start', max: 5, c: 5, g: 2.2, e: {}, d: 'Begin each dawn with sparks already in your pocket' },
  { id: 'd_beam', n: 'Open Curtains', max: 10, c: 10, g: 2.6, e: { beam: 1.12 }, d: '12% more sunbeams' },
  { id: 'd_auto', n: 'The Town Runs Itself', max: 1, c: 14, g: 1, e: {}, d: 'Blackouts can happen by themselves when they are worth it', auto: 'black' },
];
// Strange Nights: a blackout with an odd rule. Light the named place to win; each can be won three times, further each time
const NIGHTS = [
  { id: 'still', n: 'The Still Night', d: 'No wind, no water, no waves. Only the first four machines work.', r: 'First four machines ×8', e: { g0: 8, g1: 8, g2: 8, g3: 8 }, goal: [2, 3, 4] },
  { id: 'dear', n: 'The Expensive Night', d: 'Somebody bought all the bulbs. Lamps cost a thousand times more.', r: 'Lamps cost 40% less', e: { lamp: .6 }, goal: [2, 3, 4] },
  { id: 'dull', n: 'The Dull Night', d: 'Nobody has any ideas. No inventions.', r: 'All power ×2', e: { all: 2 }, goal: [2, 3, 4] },
  { id: 'moth', n: 'The Night of Moths', d: 'Moths. Every half a minute one of them puts a lamp out.', r: 'Fireflies 20% stronger', e: { flyb: 1.2 }, goal: [2, 3, 4] },
  { id: 'solo', n: 'The Lonely Night', d: 'You can own only one of each machine for every lamp that is lit.', r: 'Milestones 10% stronger', e: { mile: .1 }, goal: [2, 3, 4] },
  { id: 'cold', n: 'The Cold Night', d: 'Everything is stiff with frost. The more power you have, the more of it freezes.', r: '20% more sparks', e: { spark: 1.2 }, goal: [1, 2, 3] },
];
// Fireflies: caught when they drift past. More of the same kind makes them stronger. rar: 0 common .. 4 legendary
const FLIES = [
  ['pip', 'Pip', 0, { all: 1.15 }, 'Mostly enthusiasm.'], ['dot', 'Dot', 0, { crank: 2 }, 'Lands on the handle and stays there.'], ['fizz', 'Fizz', 0, { g1: 2, g2: 2 }, 'Friends with every hamster.'], ['wick', 'Wick', 0, { lamp: .9 }, 'Saves the ends of candles.'], ['bramble', 'Bramble', 0, { g3: 2, g4: 2 }, 'Smells of hedges.'], ['moss', 'Moss', 0, { off: .06 }, 'Sleeps with the light on.'], ['tick', 'Tick', 0, { cd: .92 }, 'Always early.'], ['crumb', 'Crumb', 0, { cost: .95 }, 'Pays in biscuits.'],
  ['ember', 'Ember', 1, { all: 1.35 }, 'A little warmer than the others.'], ['puddle', 'Puddle', 1, { g5: 3, g6: 3 }, 'Glows underwater.'], ['flicker', 'Flicker', 1, { surge: 1.25 }, 'Cannot sit still.'], ['lullaby', 'Lullaby', 1, { off: .12, cap: 1 }, 'Hums while you are out.'], ['nib', 'Nib', 1, { fly: 1.15 }, 'Knows everybody.'], ['cobble', 'Cobble', 1, { g7: 3, g8: 3 }, 'Heavier than it looks.'],
  ['aurora', 'Aurora', 2, { all: 1.5 }, 'Three colours at once.'], ['lantern', 'Old Lantern', 2, { glow: .0015 }, 'Older than the town.'], ['static', 'Static', 2, { g9: 5, g10: 5 }, 'Do not pat.'], ['penny', 'Penny', 2, { lamp: .7 }, 'Always finds a bargain.'], ['rook', 'Rook', 2, { spark: 1.12 }, 'Collects shiny things.'],
  ['comet', 'Comet', 3, { all: 2 }, 'Passing through.'], ['tidal', 'Tidal', 3, { g11: 8, g12: 8 }, 'The moon asked it to help.'], ['clockmaker', 'The Clockmaker', 3, { mile: .06 }, 'Likes round numbers.'],
  ['noon', 'Noon', 4, { all: 3 }, 'Remembers what twelve o\'clock looked like.'], ['yolk', 'Yolk', 4, { spark: 1.25, beam: 1.1 }, 'Might be a very small sun.'],
].map(([id, n, rar, e, d]) => ({ id, n, rar, e, d }));
const RARITY = [{ n: 'Common', c: '#a8e6a1', w: 60 }, { n: 'Uncommon', c: '#7fd6ff', w: 26 }, { n: 'Rare', c: '#c7a2ff', w: 10 }, { n: 'Epic', c: '#ff9ad0', w: 3.2 }, { n: 'Legendary', c: '#ffd257', w: .8 }];
// things you can set off. need: the place that must be lit first
const SKILLS = [
  { id: 'surge', n: 'Power Surge', d: 'All power ×5 for 30 seconds', cd: 300, need: 1 },
  { id: 'thunder', n: 'Call Thunder', d: 'Lightning brings 6 minutes of power at once', cd: 900, need: 2 },
  { id: 'dusk', n: 'Dusk Whistle', d: 'Three fireflies come straight away', cd: 1800, need: 3 },
];
if (typeof module !== 'undefined') module.exports = { GENS, INV_AT, INV_X, AREAS, IDEAS, TREE, DAWN, NIGHTS, FLIES, RARITY, SKILLS };
