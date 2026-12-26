/* Nobody's Garden: every plant, place, animal and lost thing. One dandelion takes back an empty city. */
// what a square is like: o wall, s sun (roofs and ledges), h shade, d damp, i indoors (behind a window). '.' is not part of the building
const KINDS = { o: { n: 'Bare wall', c: '#b8a58c' }, s: { n: 'Sunny', c: '#f2b33d' }, h: { n: 'Shady', c: '#6f86a8' }, d: { n: 'Damp', c: '#4fa3c7' }, i: { n: 'Indoors', c: '#a77bb5' } };
// plants. like: favourite squares (x3). nb: what it does for each neighbour. same / diff / lone / col: what makes it stronger. all: for its whole place
const PLANTS = [
  { id: 'dandelion', n: 'Dandelion', c: 10, like: 'o', f: 1, d: 'Grows where it lands. Happy on any bare wall.' },
  { id: 'moss', n: 'Moss', c: 80, like: 'hd', nb: .12, d: 'Soft and generous: neighbours grow 12% better.' },
  { id: 'clover', n: 'Clover', c: 1.5e3, like: 'os', nb: .3, weak: 1, f: 1, d: 'Makes little itself, but neighbours grow 30% better.' },
  { id: 'ivy', n: 'Ivy', c: 4e4, like: 'oh', same: .3, d: '30% stronger for each ivy beside it.' },
  { id: 'poppy', n: 'Poppy', c: 1e6, like: 's', lone: 1.2, f: 1, d: 'Likes to stand out: much stronger with no other poppy beside it.' },
  { id: 'fern', n: 'Fern', c: 4e7, like: 'hi', diff: .1, d: 'Happy in the dark. 10% stronger for each different neighbour.' },
  { id: 'mushroom', n: 'Mushrooms', c: 2e9, like: 'dh', diff: .3, d: 'Lives off company: 30% stronger for each different neighbour.' },
  { id: 'bramble', n: 'Bramble', c: 1.2e11, like: 'o', nb: -.12, big: 1, d: 'Very strong, but it crowds its neighbours by 12%.' },
  { id: 'sunflower', n: 'Sunflower', c: 1e13, like: 's', like2: 5, f: 1, d: 'Loves the sun more than anything: five times stronger there.' },
  { id: 'wisteria', n: 'Wisteria', c: 1e15, like: 'oh', col: .35, f: 1, d: 'Hangs in curtains: 35% stronger for each wisteria above or below.' },
  { id: 'lily', n: 'Water Lily', c: 2e17, like: 'd', like2: 7, f: 1, d: 'Seven times stronger where it is damp.' },
  { id: 'foxglove', n: 'Foxglove', c: 4e19, like: 'hi', nb: .2, f: 1, d: 'Full of bees. Neighbours grow 20% better.' },
  { id: 'birch', n: 'Birch', c: 1.5e22, like: 'so', nb: .3, tree: 1, d: 'A real tree. Neighbours grow 30% better in its shelter.' },
  { id: 'oak', n: 'Oak', c: 1e25, like: 'od', all: .05, tree: 1, d: 'Each oak makes its whole place grow 5% better.' },
];
// something new, when two plants stand side by side for long enough. It is as strong as both parents together
const MIXES = [
  { id: 'wishing', n: 'Wishing Clover', a: 'dandelion', b: 'clover', like: 'os', nb: .35, f: 1, d: 'Four leaves and a clock. Neighbours grow 35% better.', h: 'The first flower you ever were, beside something lucky.' },
  { id: 'glowcap', n: 'Glowcap', a: 'moss', b: 'mushroom', like: 'hid', diff: .35, d: 'Lights up the stairwell. 35% stronger for each different neighbour.', h: 'Two things that love the damp, one soft, one with a hat.' },
  { id: 'poppyvine', n: 'Lantern Vine', a: 'ivy', b: 'poppy', like: 'os', same: .4, f: 1, d: 'Red lamps on a green rope. 40% stronger for each one beside it.', h: 'Something that climbs, beside something red.' },
  { id: 'sunpuff', n: 'Sunpuff', a: 'dandelion', b: 'sunflower', like: 's', like2: 6, f: 1, d: 'A sunflower you can blow away. Six times stronger in the sun.', h: 'The smallest yellow and the tallest yellow.' },
  { id: 'thimble', n: 'Thimbleberry', a: 'bramble', b: 'foxglove', like: 'ohi', nb: .15, big: 1, f: 1, d: 'Strong as bramble, and polite. Neighbours grow 15% better.', h: 'Thorns and bells.' },
  { id: 'feather', n: 'Featherfall', a: 'fern', b: 'wisteria', like: 'hi', col: .45, f: 1, d: 'Falls like water. 45% stronger for each one above or below.', h: 'Something that uncurls, beside something that hangs.' },
  { id: 'puddle', n: 'Puddle Star', a: 'moss', b: 'lily', like: 'd', like2: 9, f: 1, d: 'Nine times stronger where it is damp.', h: 'What grows on the stone and what floats on the pond.' },
  { id: 'moonbirch', n: 'Moon Birch', a: 'birch', b: 'glowcap', like: 'hio', nb: .45, tree: 1, d: 'Silver all night. Neighbours grow 45% better.', h: 'A white tree beside something that glows.' },
  { id: 'goldrain', n: 'Golden Rain', a: 'sunflower', b: 'wisteria', like: 'so', col: .5, f: 1, d: 'Curtains of yellow. 50% stronger for each one above or below.', h: 'The tallest yellow beside something that hangs.' },
  { id: 'giant', n: 'Green Giant', a: 'oak', b: 'ivy', like: 'osd', all: .08, tree: 1, d: 'Each one makes its whole place grow 8% better.', h: 'The king of trees, in a green coat.' },
];
const ALL = PLANTS.concat(MIXES), PL = {}; ALL.forEach((p, i) => { p.i = i; PL[p.id] = p; });
// places. map: the squares; b first square's price, g how it climbs
const PLACES = [
  { id: 'stop', n: 'The bus stop', b: 12, g: 1.3, map: ['.ssss.', 'oiihdo', 'oohddo'], say: 'A dandelion comes up through the crack by the bus stop. There has not been a bus for a while.', done: 'The timetable says the 14 is due in four minutes. It has said that for two years. You cover it gently.' },
  { id: 'shop', n: 'The corner shop', b: 3e4, g: 1.36, map: ['.sssss.', 'oioioio', 'hhhhhhh', 'oiidiio'], say: 'The sign on the door says BACK SOON.', done: 'You read the sign again. You decide to believe it.' },
  { id: 'flats', n: 'Number 9 Flats', b: 2e7, g: 1.32, map: ['sssssss', 'oioioio', 'hioidih', 'oioidio', 'hiohoih', 'oiodoio'], say: 'Forty-two front doors. Somebody left their washing out.', done: 'There are sweet peas on the washing line now. The shirts seem pleased.' },
  { id: 'school', n: 'Hill Street School', b: 1.5e12, g: 1.25, map: ['....sss....', 'sssshihssss', 'oioiohoioio', 'hihioioihih', 'oioidddoioi'], say: 'Lesson on the board: how things grow. Nobody rubbed it out.', done: 'Full marks.' },
  { id: 'station', n: 'Grand Station', b: 3e17, g: 1.25, map: ['..ssssssss..', '.siiiiiiiis.', 'oihiohhoihio', 'hiohiddihoih', 'ohddohhoddho'], say: 'All the clocks here stopped on the same morning.', done: 'Platform 2 is a meadow. A robin has taken over the announcements.' },
  { id: 'store', n: 'Halloway\'s Department Store', b: 1.5e26, g: 1.22, map: ['ssssssssss', 'oiioiioiio', 'hiihiihiih', 'oiioddoiio', 'hiihiihiih', 'oiioiioiio', 'hhdhhhhdhh'], say: 'Seven floors of things nobody came back for. Garden tools are on the third.', done: 'The dummies in the window are wearing roses. It is the best display they have ever had.' },
  { id: 'tower', n: 'The Glass Tower', b: 2e33, g: 1.235, map: ['...sss...', '..ssiss..', '.siiiiis.', 'oiiihiiio', 'siihdhiis', 'oiiihiiio', 'hiididiih', 'oiiihiiio', 'hdihhhidh'], say: 'It used to be the tallest thing in the city. It is about to be the tallest garden.', done: 'From the top you can see the road out, and the sea at the end of it. Something is moving on the road.' },
  { id: 'square', n: 'The Old Square', b: 3e44, g: 1.265, map: ['ss..ssss..ssss', 'oiosoiiosoiiho', 'hiohhiihohiiho', 'oiooiiiioiiioo', 'hiohhddhhiohih', 'ooddooooddoooo'], say: 'Where the city began. There is a dry fountain, and a statue nobody remembers.', done: 'The fountain coughs, twice, and starts.' },
];
PLACES.forEach((p, i) => { p.i = i; p.rows = p.map.length; p.cols = p.map[0].length; p.cells = []; p.map.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') p.cells.push({ x, y, k, at: y * p.cols + x }); })); p.by = {}; p.cells.forEach((c, n) => { c.n = n; p.by[c.at] = c; }); p.cells.forEach(c => { c.nb = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([a, b]) => c.x + a < 0 || c.x + a >= p.cols ? null : p.by[(c.y + b) * p.cols + c.x + a]).filter(Boolean).map(q => q.n); c.ud = c.nb.filter(n => p.cells[n].x === c.x); }); p.start = p.cells.filter(c => c.y === p.rows - 1).sort((a, b) => Math.abs(a.x - p.cols / 2) - Math.abs(b.x - p.cols / 2))[0].n; });
// lost things, under certain squares: [place, which square (a share of the way through the list), name, what it says]
const FINDS = [
  [0, .15, 'Bus Ticket', 'One child, one way, to THE SEA. Never used.'], [0, .55, 'Yellow Umbrella', 'A label inside: "If found, keep it. It never rains now, it only gets dark."'], [0, .9, 'Half a Sandwich', 'Best not to ask.'],
  [1, .1, 'Shop Till', 'The last thing sold: one torch, nine batteries, a bag of toffees.'], [1, .4, 'Notice Board', '"The sun is up at the coast, they say. Whole street going. Leaving Tuesday."'], [1, .7, 'Jar of Buttons', 'Two hundred and six. Somebody counted.'], [1, .95, 'Toffee Tin', 'Empty, except for a note: "Sorry. It was a long week. M."'],
  [2, .08, 'Tartan Suitcase', 'Packed, then left behind. On top: a jumper with three arms.'], [2, .3, 'Goldfish Bowl', 'A note: "Took Gerald with us. Do not worry about Gerald."'], [2, .5, 'Piano', 'Four floors up. Nobody knows how. It still has middle C.'], [2, .72, 'Height Chart', 'Mina, aged 3, 4, 5, 6. Then a line much higher up: "when we get back".'], [2, .93, 'Radio', 'It says: "...lovely and bright here. Bring sun cream."'],
  [3, .1, 'Paper Crown', 'King for a day. 4B.'], [3, .3, 'Class Hamster Wheel', 'Very worn. Whoever ran in this really ran.'], [3, .5, 'Exercise Book', '"My plan, by Mina. When the city is empty I will leave a dandelion clock at the bus stop so it is not lonely."'], [3, .7, 'Football', 'On the roof the whole time.'], [3, .92, 'School Bell', 'You ring it. A pigeon goes in.'],
  [4, .08, 'Lost Glove', 'One of four hundred.'], [4, .28, 'Departures Board', 'Every train: THE SEA. THE SEA. THE SEA. THE SEA. LUTON.'], [4, .46, 'Station Clock', 'Stopped at 7:42. The morning the sun did not get up.'], [4, .66, 'Postcard', '"Dear city, we meant to come home when it got light. But there are ice creams. Love, everyone."'], [4, .9, 'Trumpet', 'For meeting people off trains.'],
  [5, .06, 'Shop Dummy', 'Good listener.'], [5, .24, 'Snow Globe', 'The city, very small, before.'], [5, .42, 'Wedding Hat', 'Reserved for: Aunt Jo, when we are all back.'], [5, .6, 'Garden Fork', 'Third floor, like it said.'], [5, .78, 'Music Box', 'Plays the tune the ice cream van used to play.'], [5, .95, 'Lift Button', 'Going up.'],
  [6, .06, 'Telescope', 'Somebody was watching the horizon for the sun. The chair is still warm. No, that is the cat.'], [6, .25, 'Important Desk', 'In the top drawer: a very important elastic band.'], [6, .45, 'Letter to the City', '"We can see something green from the hill. Is that you?"'], [6, .68, 'Window Cleaner\'s Bucket', 'He would be furious about all this. Or delighted.'], [6, .92, 'Visitor Badge', 'It says: YOU.'],
  [7, .05, 'Fountain Coin', 'A wish. Still in there.'], [7, .25, 'Statue\'s Name Plate', '"To whoever planted the first tree."'], [7, .45, 'Chalk Drawing', 'The city, with flowers coming out of every window. Signed, Mina.'], [7, .66, 'Door Key', 'Number 9, flat 12. Somebody will be wanting this.'], [7, .92, 'Map', 'Every road drawn in the wrong direction: from the sea, to here.'],
].map(([p, s, n, d], i) => ({ id: 'f' + i, p, cell: Math.min(PLACES[p].cells.length - 1, Math.floor(s * PLACES[p].cells.length)), n, d }));
// animals come when a place suits them. t gets a helper that knows the place; e is what they bring for good
const BEASTS = [
  { id: 'ladybird', n: 'Ladybird', h: 'Three dandelions in one place.', t: q => q.has('dandelion') >= 3, e: { all: 1.15 }, d: 'Seven spots. Counts them often.' },
  { id: 'snail', n: 'Snail', h: 'Two mosses side by side.', t: q => q.pair('moss', 'moss'), e: { off: .05 }, d: 'Set off for here in spring.' },
  { id: 'mouse', n: 'Mouse', h: 'Clover down at street level.', t: q => q.at('clover', c => c.y === q.p.rows - 1), e: { grow: .9 }, d: 'Lives in the ticket machine.' },
  { id: 'butterfly', n: 'Butterfly', h: 'Dandelion, clover and poppy in the same place.', t: q => q.has('dandelion') && q.has('clover') && q.has('poppy'), e: { dew: 1.6 }, d: 'Has opinions about red.' },
  { id: 'robin', n: 'Robin', h: 'Four ivies in one place.', t: q => q.has('ivy') >= 4, e: { all: 1.25 }, d: 'This is his wall now.' },
  { id: 'toad', n: 'Toad', h: 'Mushrooms somewhere damp.', t: q => q.at('mushroom', c => c.k === 'd'), e: { all: 1.3 }, d: 'Thinks the mushroom is a chair. It is.' },
  { id: 'hedgehog', n: 'Hedgehog', h: 'Bramble at street level, with moss beside it.', t: q => q.pair('bramble', 'moss', c => c.y === q.p.rows - 1), e: { level: .92 }, d: 'Snores.' },
  { id: 'bee', n: 'Bumblebee', h: 'Five kinds of flower in one place.', t: q => q.flowers() >= 5, e: { dew: 2, all: 1.2 }, d: 'Should not be able to fly. Has not been told.' },
  { id: 'cat', n: 'Cat', h: 'Finish the flats. She lived there.', t: q => q.p.i === 2 && q.full(), e: { all: 1.4 }, d: 'Has been in charge the whole time.' },
  { id: 'bat', n: 'Bat', h: 'Wisteria hanging three deep.', t: q => q.tall('wisteria', 3), e: { off: .1, cap: 2 }, d: 'Hangs with the wisteria. Same reasons.' },
  { id: 'frog', n: 'Frog', h: 'Two water lilies side by side.', t: q => q.pair('lily', 'lily'), e: { rain: 1.5 }, d: 'Sings when it rains. Also when it does not.' },
  { id: 'magpie', n: 'Magpie', h: 'Find fifteen lost things.', t: () => Object.keys(S.finds).length >= 15, e: { all: 1.5 }, d: 'Would like to buy your buttons.' },
  { id: 'squirrel', n: 'Squirrel', h: 'A birch beside an oak.', t: q => q.pair('birch', 'oak'), e: { seed: 1.15 }, d: 'Has buried something. Will not say where.' },
  { id: 'dragonfly', n: 'Dragonfly', h: 'A Puddle Star beside a water lily.', t: q => q.pair('puddle', 'lily'), e: { all: 1.6 }, d: 'Three hundred million years old and in a hurry.' },
  { id: 'owl', n: 'Owl', h: 'An oak at the very top of a building.', t: q => q.at('oak', c => c.y === 0), e: { off: .1, all: 1.4 }, d: 'Knew you would get this far.' },
  { id: 'fox', n: 'Fox', h: 'Ten different plants in one place.', t: q => q.kinds() >= 10, e: { all: 1.8 }, d: 'Has a timetable, and keeps to it.' },
  { id: 'heron', n: 'Heron', h: 'Every damp square in the station a lily or a Puddle Star.', t: q => q.p.i === 4 && q.every('d', ['lily', 'puddle']), e: { rain: 1.6, all: 1.5 }, d: 'Standing very still. Has been since Thursday.' },
  { id: 'deer', n: 'Deer', h: 'Eight trees in one place.', t: q => q.trees() >= 8, e: { all: 2.2, seed: 1.15 }, d: 'Walked in from the hills to see if it was true.' },
];
// Roots: bought with the seeds you keep through a winter
const ROOTS = [
  { id: 'deep', n: 'Deep Roots', max: 40, c: 1, g: 1.75, e: { all: 1.4 }, d: 'Everything grows ×1.4' },
  { id: 'creep', n: 'Creepers', max: 1, c: 4, g: 1, e: {}, d: 'You spread to new squares by yourself', auto: 'grow' },
  { id: 'quick', n: 'Quick Shoots', max: 12, c: 2, g: 2, e: { grow: .85 }, d: 'New squares cost 15% less' },
  { id: 'thumb', n: 'Wild Sense', max: 1, c: 6, g: 1, e: {}, d: 'Plants find their own best places', auto: 'plant' },
  { id: 'peren', n: 'Perennials', max: 6, c: 8, g: 4.5, e: {}, d: 'One more place stays grown through the winter' },
  { id: 'dew', n: 'Heavy Dew', max: 8, c: 3, g: 2, e: { dew: 1.7 }, d: 'Dewdrops are worth ×1.7' },
  { id: 'sleep', n: 'Long Evenings', max: 5, c: 3, g: 2, e: { cap: 4, off: .05 }, d: '4 more hours of growing while you are away' },
  { id: 'feed', n: 'Leaf Mould', max: 1, c: 14, g: 1, e: {}, d: 'Feeds your plants by itself', auto: 'level', need: 'creep' },
  { id: 'cheap', n: 'Good Compost', max: 10, c: 6, g: 2.3, e: { level: .85 }, d: 'Feeding plants costs 15% less' },
  { id: 'mate', n: 'Good Neighbours', max: 8, c: 10, g: 2.3, e: { nb: 1.18 }, d: 'Neighbours help each other 18% more' },
  { id: 'spot', n: 'Knows Its Place', max: 8, c: 16, g: 2.4, e: { like: 1.15 }, d: 'Favourite squares are 15% better' },
  { id: 'weath', n: 'Weather Eye', max: 6, c: 12, g: 2.2, e: { wx: 1.2 }, d: 'Good weather does 20% more' },
  { id: 'seedy', n: 'Windfall', max: 15, c: 40, g: 2.2, e: { seed: 1.13 }, d: '13% more seeds from a winter' },
  { id: 'mix', n: 'Hybrid Vigour', max: 8, c: 30, g: 2.4, e: { mix: 1.3 }, d: 'New kinds of plant grow ×1.3' },
];
// Rings: what an old tree keeps. One lot for each hundred years
const RINGS = [
  { id: 'r_all', n: 'Heartwood', max: 30, c: 1, g: 2, e: { all: 2.3 }, d: 'Everything grows ×2.3' },
  { id: 'r_seed', n: 'Mast Year', max: 12, c: 2, g: 2.3, e: { seed: 1.4 }, d: '40% more seeds' },
  { id: 'r_keep', n: 'Living Memory', max: 3, c: 4, g: 2.5, e: {}, d: 'Keep one more of the things that run by themselves' },
  { id: 'r_grow', n: 'Runners', max: 10, c: 3, g: 2.2, e: { grow: .65 }, d: 'New squares cost 35% less' },
  { id: 'r_off', n: 'Patience', max: 4, c: 3, g: 2, e: { cap: 6, off: .1 }, d: '6 more hours away, and more growing while away' },
  { id: 'r_beast', n: 'Good Company', max: 8, c: 5, g: 2.2, e: { beast: 1.15 }, d: 'Animals help 15% more' },
  { id: 'r_start', n: 'Early Spring', max: 5, c: 5, g: 2.3, e: {}, d: 'Begin with seeds already in the ground' },
  { id: 'r_auto', n: 'The Turning Year', max: 1, c: 12, g: 1, e: {}, d: 'Winters come by themselves when they are worth it', auto: 'winter' },
];
// weather: how long, what it does
const WEATHER = [
  { id: 'clear', n: 'Clear', w: 4, d: 'Sunny squares do 50% better.', k: { s: 1.5 } }, { id: 'rain', n: 'Rain', w: 3, d: 'Everything does 30% better, damp squares double. More dew.', all: 1.3, k: { d: 2 } }, { id: 'fog', n: 'Fog', w: 2, d: 'Shady squares do twice as well.', k: { h: 2 } }, { id: 'wind', n: 'Wind', w: 2, d: 'Now and then a seed lands on a free square.', all: 1.1 }, { id: 'storm', n: 'Storm', w: 1, d: 'Everything grows three times as fast, for a little while.', all: 3 },
];
if (typeof module !== 'undefined') module.exports = {};
