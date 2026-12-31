/* What day it is, what part of it, and what there is to do. no pictures in here (diary.js has those), and nothing that needs a screen.
   a day is morning, afternoon and evening. on weekdays the morning belongs to school, and that looks after itself (class.js). nearly everything worth doing takes one of the three; when it is done the candle has burned down a third.
   five traits, each with five ranks, are brought up by what you spend your time on. ranks open some things up and help in the fights */
export const PARTS = ['Morning', 'Afternoon', 'Evening'];
const START = [2026, 9, 5], DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/* d counts from the first morning, a Monday in October */
export const date = d => { const q = new Date(START[0], START[1], START[2] + d), w = q.getDay(); return { d, w, n: q.getDate(), m: q.getMonth(), y: q.getFullYear(), day: DOW[w], short: DOW[w].slice(0, 3), month: MON[q.getMonth()], free: w === 0 || w === 6 }; };
/* twenty-eight days from one new moon to the next. 0 new, .5 full. the first full one is on the 24th */
/* LIFE.slip: how many nights the moon is behind. it waits for the story (tide in story.js), because otherwise somebody who took their time would have four weeks of nothing */
export const FULL = 19, slip = () => LIFE.slip || 0, moon = d => ((d - slip() - FULL + 14) % 28 + 28) % 28 / 28, full = d => moon(d) === .5, toFull = d => ((FULL + slip() - d) % 28 + 28) % 28, tide = { f: null };
/* rain, decided long ago, never on the first two days or under a full moon */
export const rain = d => { if (d < 2 || full(d)) return false; const s = Math.sin(d * 78.233 + 4.1) * 43758.5453; return s - Math.floor(s) < .27; };

export const STEP = [0, 8, 22, 42, 70];
export const TRAITS = [
  { id: 'wits', n: 'Wits', c: '#7fd0ff', say: 'How smart you are', ranks: ['Daydreaming', 'Curious', 'Sharp', 'Clever', 'Brilliant'], does: r => `+${r * 5} max glow for the team` },
  { id: 'nerve', n: 'Nerve', c: '#ff7a5a', say: 'How brave you are', ranks: ['Jumpy', 'Steady', 'Bold', 'Daring', 'Fearless'], does: r => `${r * 3}% more damage for the team` },
  { id: 'craft', n: 'Craft', c: '#ffc84a', say: 'How good you are at making things', ranks: ['Clumsy', 'Handy', 'Neat', 'Skilled', 'Expert'], does: r => `Healing items work ${r * 8}% better` },
  { id: 'warmth', n: 'Warmth', c: '#ff8fc0', say: 'How friendly you are', ranks: ['Shy', 'Friendly', 'Kind', 'Caring', 'Beloved'], does: r => `+${r * 7} max HP for the team` },
  { id: 'spark', n: 'Spark', c: '#b48aff', say: 'How well you stand out', ranks: ['Unnoticed', 'Noticed', 'Stylish', 'Dazzling', 'Unforgettable'], does: r => `${r * 4}% off in shops` }
];
export const rank = p => STEP.reduce((a, s, i) => p >= s ? i : a, 0);
/* how far out along its wing it is, 0 to 1. the first points show the most, so that even one can be seen. a rank is one of the lines on it (RINGS) */
const out_ = q => .18 + .82 * Math.sqrt(q / 4);
export const RINGS = [1, 2, 3].map(out_), reach = p => { const r = rank(p); return r > 3 ? 1 : out_(r + (p - STEP[r]) / (STEP[r + 1] - STEP[r])); };
export const trait = id => TRAITS.find(t => t.id === id);

/* ---------------------------------------------------------------- what is on at the Lantern. one for each day of the week, Sunday first */
const FILMS = [['The Lighthouse Mouse', { warmth: 3 }], ['Eleven Locked Doors', { wits: 3 }], ['The Thing in the Well', { nerve: 3 }], ['The Clockmaker\u2019s Hands', { craft: 3 }], ['The Lighthouse Mouse', { warmth: 3 }], ['Feathers and Thunder', { spark: 3 }], ['The Thing in the Well 2', { nerve: 3 }]];
/* ---------------------------------------------------------------- things to do.
   when: which parts of the day. weekdays have no morning, because of school. tr: what it brings up. wet: what more, if it is raining. on: what more, on some days of the week.
   job: a place to work. pay goes up after three shifts, and again after seven (wage). cost, pay: coins. need: a trait and the rank it has to be. quick: takes no time, once a day. go: what is said while he does it */
export const DEEDS = {
  study: { n: 'Study', when: [0, 1, 2], tr: { wits: 2 }, wet: { wits: 1 }, go: ['You read the page four times. Then it makes sense.', 'Chapter three was easier than you thought.'] },
  wing: { n: 'Work on your wing project', when: [0, 1, 2], tr: { craft: 2 }, go: ['You bend some wire and glue on the silk. It looks good.', 'You swap an old part for a better one.'] },
  ghost: { n: 'Read a ghost story', when: [0, 1, 2], tr: { nerve: 2 }, at: { 2: { nerve: 1 } }, go: ['The stairs creak right at the scary part.', 'You finish the chapter, then check behind the door.'] },
  letters: { n: 'Text your friends back', when: [0, 1, 2], tr: { warmth: 1, spark: 1 }, go: ['Gus sent eleven messages. Nine are jokes. You answer them all.'] },
  cat: { n: 'Feed the cat', quick: 1, tr: { warmth: 1 }, go: ['The cat eats, then sits on your homework.'] },
  soup: { n: 'Cook a big dinner', when: [0, 1, 2], cost: 60, tr: { craft: 1, warmth: 2 }, need: ['craft', 1], go: ['You make too much, so you take some next door.'] },
  garden: { n: 'Water the gardens', when: [0, 1], tr: { warmth: 3 }, dry: 1, go: ['A neighbor leaves you a cookie to say thanks.', 'The flowers look better already.'] },
  wall: { n: 'Walk along the wall', when: [1, 2], tr: { nerve: 2 }, wet: { nerve: 1 }, go: ['You try not to look down. You make it to the end.'] },
  behind: { n: 'Stay late and study', when: [1, 2], tr: { wits: 3 }, wet: { wits: 1 }, go: ['It\u2019s quiet, and you get a lot done.'] },
  club: { n: 'Go to Moth Club', when: [1, 2], tr: { craft: 3 }, on: { 4: { warmth: 1 } }, go: ['You\u2019re the only member, but you have a good time.'] },
  run: { n: 'Train with the track team', when: [1], tr: { nerve: 3 }, dry: 1, go: ['You come in last, but you\u2019re getting faster.', 'Harrow waits for you at the finish line.'] },
  fish: { n: 'Feed the fish', quick: 1, tr: { warmth: 1 }, go: ['The fish swims up to say hello.'] },
  lead: { n: 'Read the school news on the speakers', when: [1], tr: { spark: 3 }, need: ['nerve', 1], go: ['The whole school hears you, and you sound great.'] },
  hot: { n: 'Eat the extra spicy noodles', when: [1, 2], cost: 90, tr: { nerve: 3 }, go: ['Your mouth is on fire, but you finish the bowl.', 'The cook is impressed.'] },
  stand: { n: 'Read at the bookstall', when: [1, 2], tr: { wits: 2 }, on: { 3: { wits: 1 } }, go: ['You read until the stall closes.'] },
  paper: { n: 'Deliver newspapers', job: 1, when: [0, 1], pay: 140, tr: { nerve: 1 }, go: ['Forty-one papers delivered. One dog barked at you.', 'You watch the sun come up on the way.'] },
  loaf: { n: 'Work a shift at the bakery', job: 1, when: [0, 1], pay: 190, tr: { craft: 1 }, go: ['You bake two hundred rolls and smell like toast.', 'They let you make the fancy bread today.'] },
  tables: { n: 'Wait tables at Late Noodles', job: 1, when: [1, 2], pay: 230, tr: { nerve: 1 }, go: ['You carry four bowls at once and don\u2019t spill any.', 'It\u2019s a busy shift, but the tips are good.'] },
  stock: { n: 'Fill bottles for Mrs. Comfrey', job: 1, when: [0, 1, 2], pay: 210, tr: { craft: 1 }, go: ['You fill and label every bottle.', 'Mrs. Comfrey checks your work. It\u2019s all correct.'] },
  bench: { n: 'Help Old Tack with repairs', job: 1, when: [0, 1, 2], pay: 330, tr: { craft: 2 }, need: ['craft', 1], go: ['You fix a boot. Old Tack nods. That means it\u2019s good.', 'You mend a glove, and it looks like new.'] },
  tickets: { n: 'Check tickets at the movies', job: 1, when: [1, 2], pay: 240, tr: { spark: 1 }, go: ['You get to see the end of the movie for free.', 'It\u2019s a full house tonight.'] },
  flyers: { n: 'Hand out flyers', job: 1, when: [0, 1, 2], pay: 130, tr: { nerve: 1 }, go: ['Most people say no, but you hand them all out.', 'You smile more, and more people take one.'] },
  hotel: { n: 'Work the hotel front desk', job: 1, when: [2], pay: 420, tr: { warmth: 1 }, need: ['warmth', 2], go: ['A guest loses a key. You find it for them.', 'It\u2019s a quiet night. A guest stops to chat.'] },
  shift: { n: 'Work at the flower stall', job: 1, when: [0, 1, 2], pay: 170, tr: { warmth: 2 }, go: ['You help someone choose flowers for a friend.', 'You wrap forty bunches of flowers.'] },
  lamps: { n: 'Fix lanterns for the stall', job: 1, when: [0, 1, 2], pay: 220, tr: { craft: 2 }, need: ['craft', 2], go: ['You fix nine lanterns. They all light up.'] },
  bake: { n: 'Bake with Harrow', when: [0, 1], tr: { warmth: 2, craft: 1 }, go: ['Harrow gets flour everywhere. The bread is great.'] },
  coat: { n: 'Try on coats', when: [0, 1, 2], tr: { spark: 2 }, on: { 6: { spark: 1 } }, go: ['You find one that looks really good on you.'] },
  disc: { n: 'Work at the record shop', job: 1, when: [1, 2], pay: 260, tr: { spark: 2 }, need: ['spark', 1], go: ['You play a song you love. Three people ask what it is.'] },
  coin: { n: 'Play arcade games', when: [0, 1, 2], cost: 40, tr: { craft: 1, nerve: 1 }, go: ['You get close, but Gus still has the top score.'] },
  film: { n: 'Watch the movie', when: [1, 2], cost: 120, film: 1, tr: {}, go: ['The lights go down and the movie starts.'] },
  sing: { n: 'Sing with the street singer', when: [2], pay: 60, tr: { spark: 3 }, need: ['nerve', 2], go: ['The crowd claps and asks for one more song.'] },
  sit: { n: 'Sit and relax', when: [0, 1, 2], tr: { warmth: 1, wits: 1 }, go: ['A little kid tells you all about snails.'] },
  busk: { n: 'Do card tricks for the crowd', when: [1, 2], pay: 120, tr: { spark: 2, craft: 1 }, go: ['You find the right card every time. People clap.'] },
  roof: { n: 'Climb up to see the view', when: [0, 1, 2], tr: { nerve: 2, wits: 1 }, wet: { nerve: 1 }, go: ['You climb nine floors. You can see the whole city.'] },
  shopC: { n: 'Go inside', door: 'chemist', quick: 1, tr: {}, go: [] }, shopM: { n: 'Go inside', door: 'mender', quick: 1, tr: {}, go: [] },
  rest: { n: 'Lie down for a while', when: [0, 1, 2], rest: 1, tr: {}, go: ['You close your eyes for a minute.'] }
};
/* where they are done. at: which place. line: what you see when you walk up */
export const SPOTS = [
  /* the little cage (rite.js). they are only there once Haren has given him one */ { at: 'room', cage: 1, x: -.72, z: -1.55, r: .52, y: 1.6, t: 'The little cage', b: 'Open', line: '', do: [] }, { at: 'lobby', cage: 1, x: -3.4, z: -8.1, r: 1.2, y: 1.7, t: 'The little cage', b: 'Open', line: '', do: [] },
  { at: 'room', x: 1.3, z: -1.7, r: 1.0, y: 1.75, t: 'Your desk', b: 'Sit', line: 'You brought your half-finished wing project with you', do: ['study', 'wing'] },
  { at: 'room', x: 2.6, z: -1.0, r: .85, y: 2.35, t: 'The shelf', b: 'Look', line: 'A photo from your old town. Everyone in it said they\u2019d call', do: ['ghost', 'letters'] },
  { at: 'room', x: -1.5, z: -1.15, r: 1.0, y: 1.45, m: [-2.35, -1.5], t: 'Your bed', b: 'Look', line: 'A cat is asleep on it. It isn\u2019t yours', do: ['cat', 'rest'] },
  { at: 'room', x: -1.92, z: 1.3, r: .8, y: 1.75, t: 'The stove', b: 'Look', line: 'It\u2019s still warm', do: ['soup'] },
  { at: 'home', x: 2.6, z: -25, r: 2.0, t: 'The gardens', b: 'Look', line: 'Your neighbors are out, and the plants look dry', do: ['garden'] },
  { at: 'home', x: -2.6, z: 12, r: 2.0, t: 'The long wall', b: 'Look', line: 'Rosette says walking along it is easy', do: ['wall'] },
  { at: 'school', x: 13.6, z: 29.6, r: .1, desk: 1, t: 'Your desk', b: 'Sit', line: 'You carved a little moth into it on your first day', do: ['behind'] },
  { at: 'school', x: 18.8, z: 28.2, r: .8, y: 1.9, t: 'The fish', b: 'Look', line: 'He looks hungry', do: ['fish'] },
  { at: 'school', x: 1.6, z: 9.45, r: .95, t: 'The notices', b: 'Read', line: 'There\u2019s a Moth Club. It needs members, because it has none', do: ['club', 'lead'] },
  { at: 'school', x: 0, z: 25.0, r: 1.25, t: 'The trophies', b: 'Look', line: 'Lots of second places. The track team wants new runners', do: ['run'] },
  { at: 'home', x: 2.6, z: 40, r: 2.0, t: 'The newsstand', b: 'Look', line: 'A sign says they need someone to deliver papers', do: ['paper'] },
  { at: 'town', x: -3.9, z: 2.2, r: 1.4, y: 1.9, t: 'Help wanted', b: 'Read', line: 'These places are looking for help', board: 1, do: ['loaf', 'bench', 'stock', 'disc', 'shift', 'lamps', 'tables', 'tickets'] },
  { at: 'town', x: -4.7, z: 5.6, r: 1.6, t: 'Loaf', b: 'Look', line: 'A bakery. It smells like fresh bread', do: ['loaf'] },
  { at: 'town', x: -4.7, z: 29.2, r: 2.0, t: 'Bitter & Sweet', b: 'Look', line: 'A drugstore. It sells medicine', do: ['shopC', 'stock'] },
  { at: 'town', x: 4.7, z: 4.3, r: 2.0, t: 'Mended Here', b: 'Look', line: 'A repair shop that sells weapons and gear', do: ['shopM', 'bench'] },
  { at: 'street', x: 5.6, z: -8, r: 2.1, t: 'The hotel', b: 'Look', line: 'They need someone at the front desk at night', do: ['hotel'] },
  { at: 'town', x: -9.6, z: 49.4, r: 1.5, t: 'Late Noodles', b: 'Smell', line: 'A noodle bar. The food smells great', do: ['hot', 'tables'] },
  { at: 'town', x: 9.6, z: 38.4, r: 1.5, t: 'The bookstall', b: 'Look', line: 'You can read here for free', do: ['stand'] },
  { at: 'town', x: 9.8, z: 43.6, r: 1.6, t: 'The flower stall', b: 'Look', line: 'Fresh flowers. They could use some help', do: ['shift'] },
  { at: 'town', x: -9.8, z: 43.6, r: 1.6, t: 'The lanterns', b: 'Look', line: 'Some of these lanterns are broken', do: ['lamps'] },
  { at: 'town', x: 9.6, z: 49.4, r: 1.5, t: 'The bread', b: 'Look', line: 'Harrow likes to bake here during the day', do: ['bake'] },
  { at: 'town', x: -4.7, z: 23.1, r: 1.9, t: 'Second Coat', b: 'Look', line: 'A shop full of second-hand clothes', do: ['coat'] },
  { at: 'town', x: 4.7, z: 23.1, r: 1.9, t: 'B-Side', b: 'Look', line: 'A record shop. They\u2019re playing a good song', do: ['disc'] },
  { at: 'town', x: 16.0, z: 37.5, r: 1.9, t: 'Coin Slot', b: 'Look', line: 'An arcade. Gus has the top score', do: ['coin'] },
  { at: 'town', x: 0, z: 55.2, r: 2.4, t: 'The Lantern', b: 'Look', film: 1, do: ['film', 'tickets'] },
  { at: 'town', x: 0, z: 39.4, r: 1.9, y: 2.6, t: 'The candle', b: 'Look', line: 'A big candle that never goes out', do: ['sing', 'sit'] },
  { at: 'street', x: -5.6, z: 4, r: 2.1, t: 'The corner', b: 'Look', line: 'Lots of people walk past here', do: ['busk', 'flyers'] },
  { at: 'street', x: 5.6, z: 26, r: 2.1, t: 'A fire escape', b: 'Look', line: 'The ladder is down. You could climb it', do: ['roof'] }
];
/* ---------------------------------------------------------------- lessons. the right one is always written first here, and shuffled later */
export const ASK = [
  ['Biology', 'How do most moths find each other in the dark?', ['By smell', 'By singing', 'By glowing']], ['Science', 'Why does the moon seem to change shape through the month?', ['We see different amounts of its sunlit side', 'The Earth\u2019s shadow covers it', 'Clouds hide some of it']], ['Math', 'What is half of three quarters?', ['Three eighths', 'One quarter', 'Six quarters']], ['Science', 'What does a candle flame need from the air?', ['Oxygen', 'Nitrogen', 'Helium']],
  ['Geography', 'What is the capital of Australia?', ['Canberra', 'Sydney', 'Melbourne']], ['Biology', 'Why can owls fly so quietly?', ['Soft edges on their feathers', 'Hollow feet', 'They never flap']], ['English', '\u201cThe city held its breath.\u201d What is that?', ['Personification', 'A simile', 'A rhyme']], ['Biology', 'Which of these is a mammal?', ['A bat', 'An owl', 'A moth']],
  ['Math', 'What do the corners of a triangle add up to?', ['180 degrees', '90 degrees', '360 degrees']], ['Science', 'Which planet is closest to the sun?', ['Mercury', 'Venus', 'Mars']], ['Biology', 'Why do wolves howl?', ['To keep in touch with the pack', 'Because the moon is full', 'To warm up']], ['Music', 'How many semitones are there in an octave?', ['Twelve', 'Eight', 'Ten']],
  ['Geography', 'Which is the largest ocean?', ['The Pacific', 'The Atlantic', 'The Indian']], ['Geography', 'What is the thick, hot layer under the Earth\u2019s crust called?', ['The mantle', 'The delta', 'The canopy']], ['English', 'What do you call a word that sounds like what it means, like \u201cbuzz\u201d?', ['Onomatopoeia', 'A metaphor', 'A synonym']], ['Math', 'What is 2 to the power of 6?', ['64', '12', '36']], ['English', 'Which word means the opposite of \u201cscarce\u201d?', ['Plentiful', 'Brave', 'Scary']], ['Art', 'What do blue and yellow paint make?', ['Green', 'Orange', 'Purple']], ['Biology', 'How many legs does an insect have?', ['Six', 'Eight', 'Ten']], ['Science', 'What burns in a candle?', ['Wax, once it has turned to vapor', 'Only the string', 'The air inside it']]
];

/* ---------------------------------------------------------------- the diary itself. L is kept, and is all there is to keep */
export const LIFE = { d: 0, t: 0, p: {}, done: {}, asked: 0, work: {}, now: {} };
export const anew = () => Object.assign(LIFE, { d: 0, t: 0, slip: 0, p: Object.fromEntries(TRAITS.map(q => [q.id, 0])), done: {}, asked: 0, work: {}, now: {} }); anew();
export const at = id => rank(LIFE.p[id] || 0);
export const schoolday = () => !date(LIFE.d).free;
/* why it cannot be done just now, or nothing if it can */
export const cannot = (k, coins) => { const q = DEEDS[k], t = LIFE.t; if (q.quick) return LIFE.done[k] === LIFE.d ? 'Done for today' : ''; if (t === 0 && schoolday() && !q.rest) return 'After school'; if (!q.when.includes(t)) { const w = q.when.find(x => x > t); return q.when.length === 1 ? `Only in the ${PARTS[q.when[0]].toLowerCase()}` : w ? w === 2 ? 'This evening' : 'This afternoon' : 'Only during the day'; } if (q.dry && rain(LIFE.d)) return 'Not while it is raining'; if (q.need && at(q.need[0]) < q.need[1]) { const w = trait(q.need[0]); return `Needs ${w.n}: ${w.ranks[q.need[1]]}`; } if (q.cost && coins < q.cost) return 'Not enough coins'; return ''; };
/* what it would bring, today */
export const brings = k => { const q = DEEDS[k], o = { ...(q.film ? FILMS[date(LIFE.d).w][1] : q.tr) }, add = L => { for (const i in L || {}) o[i] = (o[i] || 0) + L[i]; }; if (rain(LIFE.d)) add(q.wet); if (q.at) add(q.at[LIFE.t]); if (q.on) add(q.on[date(LIFE.d).w]); return o; };
export const bonus = k => { const q = DEEDS[k]; return rain(LIFE.d) && q.wet ? 'Better in the rain' : q.on && q.on[date(LIFE.d).w] ? `Better on a ${date(LIFE.d).day}` : q.at && q.at[LIFE.t] ? `Better in the ${PARTS[LIFE.t].toLowerCase()}` : ''; };
export const film = () => FILMS[date(LIFE.d).w][0];
/* points go in (now: only today's, for the diary page). answers with every rank that was reached on the way */
export const gain = o => { const up = []; for (const k in o) { const a = at(k); LIFE.p[k] = Math.min(STEP[4], (LIFE.p[k] || 0) + o[k]); (LIFE.now ??= {})[k] = (LIFE.now[k] || 0) + o[k]; if (at(k) > a) up.push(k); } return up; };
/* the candle burns down a third. true: it was the last of them, and it is tomorrow */
export const burn = () => { if (++LIFE.t > 2) { LIFE.t = 0; LIFE.d++; LIFE.now = {}; if (tide.f) tide.f(); return true; } return false; };
/* once a week somebody is asked something, never on the same day two weeks running. the first Monday is safe */
export const picked = () => { const w = date(LIFE.d).w; return w === 1 + (Math.floor(LIFE.d / 7) * 3 + 2) % 5; };
/* what a shift pays now, how many there have been, and how many until it is more */
export const wage = k => { const n = (LIFE.work ??= {})[k] || 0; return { n, pay: Math.round(DEEDS[k].pay * (n >= 7 ? 1.6 : n >= 3 ? 1.3 : 1) / 5) * 5, more: n >= 7 ? 0 : n >= 3 ? 7 - n : 3 - n, name: n >= 7 ? 'Trusted' : n >= 3 ? 'Regular' : n ? 'New' : '' }; };
export const question = of => { const M = ASK.filter(q => q[0] === of), A = M.length ? M : ASK, q = A[LIFE.asked % A.length]; LIFE.asked++; const o = q[2].map((s, i) => [s, !i]); for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return { of: q[0], q: q[1], o }; };
/* where the trains go now */
export const tale = { goal: () => null, shut: () => '', team: () => 4 };
export const shut = id => tale.shut(id) || (id === 'school' && !schoolday() ? 'Closed on weekends' : '');
/* a line for under the candle */
export const hint = where => tale.goal() || (LIFE.t === 0 ? schoolday() ? 'Head out to school' : 'No school today' : LIFE.t === 1 ? schoolday() ? 'School is over' : 'Free afternoon' : (tale.team() > 2 ? 'Your friends are downtown' : 'Harrow is downtown'));
/* and the names of places, at different times */
const SAID = { room: ['A new day', 'A quiet afternoon', 'The end of the day'], home: ['A quiet morning', 'A quiet afternoon', 'The lights are coming on'], school: ['Students are arriving', 'Classes are over', 'Only the clubs are still here'], town: ['The shops are opening', 'The market is busy', 'The evening market is open'], street: ['The city is waking up', 'A busy afternoon', 'Everyone is heading home'] };
export const said = where => SAID[where] && (rain(LIFE.d) && !['room', 'school'].includes(where) ? 'It’s raining' : SAID[where][LIFE.t]);
/* how the light is. added to what a place was painted with: red, green, blue, and how much of its colour goes. then the sky, bottom and top, and how much of it is that */
export const TONE = {
  room: [[.02, .05, .12, .04], [.10, .10, .10, 0], [-.52, -.54, -.12, .06]],
  home: [[.02, .10, .30, .14, [.98, .86, .80], [.42, .62, .92], .85], [.14, .14, .16, .02, [.80, .90, .98], [.20, .46, .88], .9], [-.52, -.52, -.10, .10, [.30, .14, .34], [.030, .036, .13], .93]],
  school: [[-.02, .05, .20, .10], [.02, .10, .20, .06], [-.6, -.6, -.3, .1]],
  town: [[.70, .95, .95, .30, [.98, .86, .80], [.42, .62, .92], .9], [1.10, 1.30, 1.20, .24, [.80, .90, .98], [.20, .46, .88], .92], [0, 0, 0, 0]],
  street: [[1.2, 1.35, 1.1, .30, [.98, .84, .78], [.42, .60, .90], .9], [1.7, 1.8, 1.5, .24, [.80, .90, .98], [.20, .46, .88], .92], [0, 0, 0, 0]]
};
export const keepIn = more => { try { localStorage.setItem('vesper-diary', JSON.stringify({ v: 1, life: LIFE, ...more })); } catch (e) { /* no storage here */ } };
export const kept = () => { try { const q = JSON.parse(localStorage.getItem('vesper-diary')); return q && q.v === 1 && q.life && q.life.d >= 0 ? q : null; } catch (e) { return null; } };
export const forget = () => { try { localStorage.removeItem('vesper-diary'); } catch (e) { /* no storage here */ } };
