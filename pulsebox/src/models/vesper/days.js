/* What day it is, what part of it, and what there is to do. no pictures in here (diary.js has those), and nothing that needs a screen.
   a day is morning, midday and evening. on weekdays the middle of it belongs to school, and that looks after itself (class.js). nearly everything worth doing takes one of the three; when it is done the candle has burned down a third.
   five traits, each with five ranks, are brought up by what you spend your time on. ranks open some things up and help in the fights */
export const PARTS = ['Morning', 'Midday', 'Evening'];
const START = [2026, 9, 5], DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/* d counts from the first morning, a Monday in October */
export const date = d => { const q = new Date(START[0], START[1], START[2] + d), w = q.getDay(); return { d, w, n: q.getDate(), m: q.getMonth(), y: q.getFullYear(), day: DOW[w], short: DOW[w].slice(0, 3), month: MON[q.getMonth()], free: w === 0 || w === 6 }; };
/* twenty-eight days from one new moon to the next. 0 new, .5 full. the first full one is on the 24th */
export const moon = d => ((d - 19 + 14) % 28 + 28) % 28 / 28, full = d => moon(d) === .5, toFull = d => ((19 - d) % 28 + 28) % 28;
/* rain, decided long ago, never on the first two days */
export const rain = d => { if (d < 2) return false; const s = Math.sin(d * 78.233 + 4.1) * 43758.5453; return s - Math.floor(s) < .27; };

export const STEP = [0, 8, 22, 42, 70];
export const TRAITS = [
  { id: 'wits', n: 'Wits', c: '#7fd0ff', say: 'Noticing things, and remembering them', ranks: ['Daydreaming', 'Curious', 'Sharp', 'Clever', 'Brilliant'], does: r => `+${r * 5} most glow for everyone` },
  { id: 'nerve', n: 'Nerve', c: '#ff7a5a', say: 'Doing it anyway', ranks: ['Jumpy', 'Steady', 'Bold', 'Daring', 'Fearless'], does: r => `${r * 3}% more damage for everyone` },
  { id: 'craft', n: 'Craft', c: '#ffc84a', say: 'Making things with your hands', ranks: ['All thumbs', 'Handy', 'Neat', 'Skilled', 'Masterly'], does: r => `Medicine works ${r * 8}% better` },
  { id: 'warmth', n: 'Warmth', c: '#ff8fc0', say: 'Being good to be around', ranks: ['Shy', 'Friendly', 'Kind', 'Big-hearted', 'Beloved'], does: r => `+${r * 12} most HP for everyone` },
  { id: 'spark', n: 'Spark', c: '#b48aff', say: 'Being looked at, and liking it', ranks: ['Overlooked', 'Noticed', 'Stylish', 'Dazzling', 'Unforgettable'], does: r => `Shops take ${r * 4}% off` }
];
export const rank = p => STEP.reduce((a, s, i) => p >= s ? i : a, 0);
/* how far out along its wing it is, 0 to 1. a rank is a fifth of it */
export const reach = p => { const r = rank(p); return r > 3 ? 1 : (r + 1 + (p - STEP[r]) / (STEP[r + 1] - STEP[r])) / 5 * .98 - .14 * (1 - r / 4) * (p ? .6 : 1); };
export const trait = id => TRAITS.find(t => t.id === id);

/* ---------------------------------------------------------------- what is on at the Lantern. one for each day of the week, Sunday first */
const FILMS = [['The Lighthouse Mouse', { warmth: 3 }], ['Eleven Locked Doors', { wits: 3 }], ['The Thing in the Well', { nerve: 3 }], ['The Clockmaker\u2019s Hands', { craft: 3 }], ['The Lighthouse Mouse', { warmth: 3 }], ['Feathers and Thunder', { spark: 3 }], ['The Thing in the Well 2', { nerve: 3 }]];
/* ---------------------------------------------------------------- things to do.
   when: which parts of the day. weekdays have no midday, because of school. tr: what it brings up. wet: what more, if it is raining. on: what more, on some days of the week.
   job: a place to work. pay goes up after three shifts, and again after seven (wage). cost, pay: coins. need: a trait and the rank it has to be. quick: takes no time, once a day. go: what is said while he does it */
export const DEEDS = {
  study: { n: 'Study', when: [0, 1, 2], tr: { wits: 2 }, wet: { wits: 1 }, go: ['You read the same page four times. The fifth time it goes in.', 'Chapter three was not that bad. Chapter four is looking at you.'] },
  wing: { n: 'Work on the wing', when: [0, 1, 2], tr: { craft: 2 }, go: ['Wire, silk, glue. It is starting to look as if it could lift.', 'You take one part off and put a better one on.'] },
  ghost: { n: 'Read the ghost stories', when: [0, 1, 2], tr: { nerve: 2 }, at: { 2: { nerve: 1 } }, go: ['The stairs creak at exactly the wrong page.', 'You finish the chapter. You check behind the door. You start another.'] },
  letters: { n: 'Answer everybody\u2019s messages', when: [0, 1, 2], tr: { warmth: 1, spark: 1 }, go: ['Pip has sent eleven. You answer all eleven.'] },
  cat: { n: 'Give the cat its supper', quick: 1, tr: { warmth: 1 }, go: ['It eats, looks at you, and sits on your homework.'] },
  soup: { n: 'Cook for the week', when: [0, 1, 2], cost: 60, tr: { craft: 1, warmth: 2 }, need: ['craft', 1], go: ['You make far too much, and take a bowl next door.'] },
  garden: { n: 'Water the neighbours\u2019 gardens', when: [0, 1], tr: { warmth: 3 }, dry: 1, go: ['Next door leaves a biscuit on the wall for you. Nobody has ever mentioned it.', 'The hollyhocks stand up a bit straighter.'] },
  wall: { n: 'Walk along the top of the wall', when: [1, 2], tr: { nerve: 2 }, wet: { nerve: 1 }, go: ['Do not look down. It is only as high as you are. Do not look down.'] },
  bell: { n: 'Sit down and wait for the bell', when: [0], school: 1, rest: 1, tr: {}, go: [] },
  behind: { n: 'Stay behind and study', when: [2], tr: { wits: 3 }, wet: { wits: 1 }, go: ['Only you, the fish, and the clock.'] },
  club: { n: 'Moth Club', when: [2], tr: { craft: 3 }, on: { 4: { warmth: 1 } }, go: ['One member. The meeting starts on time. You vote, and it is unanimous.'] },
  run: { n: 'Run with the track team before school', when: [0], tr: { nerve: 3 }, dry: 1, go: ['You come in last. Then you come in second to last.', 'Harrow is waiting at the end. He has been waiting for some time.'] },
  fish: { n: 'Feed the fish', quick: 1, tr: { warmth: 1 }, go: ['He comes up to the glass. He knows you now.'] },
  lead: { n: 'Read the morning notices over the speakers', when: [0], tr: { spark: 3 }, need: ['nerve', 1], go: ['Your voice comes back down the corridor half a second late. It sounds good.'] },
  hot: { n: 'The Too Hot Bowl', when: [1, 2], cost: 90, tr: { nerve: 3 }, go: ['You cannot feel your face. The whole counter claps.', 'The cook watches you the entire time, with respect.'] },
  stand: { n: 'Read standing up until they close', when: [1, 2], tr: { wits: 2 }, on: { 3: { wits: 1 } }, go: ['Seven o\u2019clock. They turn the lights off one at a time, to be polite.'] },
  paper: { n: 'Do the paper round', job: 1, when: [0], pay: 140, tr: { nerve: 1 }, go: ['Forty-one papers, one dog, no regrets.', 'The sun comes up while you are on the hill. You are the only one who sees it.'] },
  loaf: { n: 'Early shift at Loaf', job: 1, when: [0], pay: 190, tr: { craft: 1 }, go: ['Two hundred rolls before eight. You smell of toast until lunch.', 'They let you do the plaits today. One of them looks like a plait.'] },
  tables: { n: 'Wait tables at Late Noodles', job: 1, when: [1, 2], pay: 230, tr: { nerve: 1 }, go: ['Eleven bowls on one arm. Nobody saw. It happened.', 'Table four want it hotter. Table four are children.'] },
  stock: { n: 'Fill bottles for Mrs Comfrey', job: 1, when: [0, 1, 2], pay: 210, tr: { craft: 1 }, go: ['Label, cork, shelf. Label, cork, shelf. One of them hums.', 'She checks every single one, and changes nothing. You have never been so proud.'] },
  bench: { n: 'Work at Old Tack\u2019s bench', job: 1, when: [0, 1, 2], pay: 330, tr: { craft: 2 }, need: ['craft', 1], go: ['He hands you a boot and says nothing. An hour later he nods at the boot.', 'You mend a glove so well that it is better than the other one. Now you have to do the other one.'] },
  tickets: { n: 'Tear tickets at the Lantern', job: 1, when: [1, 2], pay: 240, tr: { spark: 1 }, go: ['You learn to do it with one hand, and then with a flourish.', 'You see the last ten minutes of the film. It is the best ten minutes.'] },
  flyers: { n: 'Hand out leaflets', job: 1, when: [0, 1, 2], pay: 130, tr: { nerve: 1 }, go: ['Three hundred people say no thank you. One says yes please.', 'You find that if you bow first, they take one.'] },
  hotel: { n: 'Mind the desk at the hotel', job: 1, when: [2], pay: 420, tr: { warmth: 1 }, need: ['warmth', 2], go: ['Room nine has lost a key, a hat, and a parrot. You find all three.', 'It is quiet. Somebody comes down just to talk for a while.'] },
  shift: { n: 'Help on the flower stall', job: 1, when: [0, 1, 2], pay: 170, tr: { warmth: 2 }, go: ['Somebody buys flowers and will not say who for. You guess right.', 'You wrap forty bunches. You get quite fast at it.'] },
  lamps: { n: 'Mend lanterns for the stall', job: 1, when: [0, 1, 2], pay: 220, tr: { craft: 2 }, need: ['craft', 2], go: ['Nine lit, one that refuses. You take that one home.'] },
  bake: { n: 'Bake with Harrow', when: [0], tr: { warmth: 2, craft: 1 }, go: ['He is up to his elbows in flour and has never been happier.'] },
  coat: { n: 'Try on every coat in Second Coat', when: [0, 1, 2], tr: { spark: 2 }, on: { 6: { spark: 1 } }, go: ['The long one. No, the longer one. Turn round. Yes.'] },
  disc: { n: 'Work the counter at B-Side', job: 1, when: [1, 2], pay: 260, tr: { spark: 2 }, need: ['spark', 1], go: ['You put on something nobody has heard of. Three people ask what it is.'] },
  coin: { n: 'Play Coin Slot until your change runs out', when: [0, 1, 2], cost: 40, tr: { craft: 1, nerve: 1 }, go: ['Tawny still has the top score. Tawny has always had the top score.'] },
  film: { n: 'See the film', when: [1, 2], cost: 120, film: 1, tr: {}, go: ['The lights go down. Somebody behind you has brought a whole roast dinner.'] },
  sing: { n: 'Sing with the man by the candle', when: [2], pay: 60, tr: { spark: 3 }, need: ['nerve', 2], go: ['One song. Then they shout for another, and you know another.'] },
  sit: { n: 'Sit by the candle for a while', when: [0, 1, 2], tr: { warmth: 1, wits: 1 }, go: ['A small girl tells you everything about snails. You ask good questions.'] },
  busk: { n: 'Do card tricks for the people going home', when: [1, 2], pay: 120, tr: { spark: 2, craft: 1 }, go: ['Is this your card? It is. It was in his hat.'] },
  roof: { n: 'Climb the fire escape for the view', when: [0, 1, 2], tr: { nerve: 2, wits: 1 }, wet: { nerve: 1 }, go: ['Nine floors. The whole city is down there with its lights on.'] },
  shopC: { n: 'Go in and look round', door: 'chemist', quick: 1, tr: {}, go: [] }, shopM: { n: 'Go in and look round', door: 'mender', quick: 1, tr: {}, go: [] },
  rest: { n: 'Lie down for a while', when: [0, 1, 2], rest: 1, tr: {}, go: ['You close your eyes for a minute.'] }
};
/* where they are done. at: which place. line: what you see when you walk up */
export const SPOTS = [
  { at: 'room', x: 1.3, z: -1.7, r: 1.0, y: 1.75, t: 'Your desk', b: 'Sit', line: 'Half a wing drawn. The lamp stays on for them', do: ['study', 'wing'] },
  { at: 'room', x: 2.6, z: -1.0, r: .85, y: 2.35, t: 'The shelf', b: 'Look', line: 'The four of you, last summer. Pip blinked', do: ['ghost', 'letters'] },
  { at: 'room', x: -1.5, z: -1.15, r: 1.0, y: 1.45, m: [-2.35, -1.5], t: 'Your bed', b: 'Look', line: 'The cat has the warm half. It is not your cat', do: ['cat', 'rest'] },
  { at: 'room', x: -1.92, z: 1.3, r: .8, y: 1.75, t: 'The stove', b: 'Look', line: 'Still warm. Enough water for one more cup', do: ['soup'] },
  { at: 'home', x: 2.6, z: -25, r: 2.0, t: 'The gardens', b: 'Look', line: 'Everything on this side needs water, and nobody is in', do: ['garden'] },
  { at: 'home', x: -2.6, z: 12, r: 2.0, t: 'The long wall', b: 'Look', line: 'Pip has walked all of it. Pip says it is easy', do: ['wall'] },
  { at: 'school', x: 13.6, z: 29.6, r: .1, desk: 1, t: 'Your desk', b: 'Sit', line: 'You scratched that moth in on the first day', do: ['bell', 'behind'] },
  { at: 'school', x: 18.8, z: 28.2, r: .8, y: 1.9, t: 'The fish', b: 'Look', line: 'He is the only one who stays late every day', do: ['fish'] },
  { at: 'school', x: 1.6, z: 9.45, r: .95, t: 'The notices', b: 'Read', line: 'Moth Club: one member. The sign-up sheet is in your handwriting', do: ['club', 'lead'] },
  { at: 'school', x: 0, z: 25.0, r: 1.25, t: 'The trophies', b: 'Look', line: 'Second place, all of them. The track team wants people', do: ['run'] },
  { at: 'home', x: 2.6, z: 40, r: 2.0, t: 'The paper shop shutter', b: 'Look', line: 'A stack of papers, a bag, and a note that says \u201canybody\u201d', do: ['paper'] },
  { at: 'town', x: -3.9, z: 2.2, r: 1.4, y: 1.9, t: 'Help wanted', b: 'Read', line: 'Everybody on this street needs somebody', board: 1, do: ['loaf', 'bench', 'stock', 'disc', 'shift', 'lamps', 'tables', 'tickets'] },
  { at: 'town', x: -4.7, z: 5.6, r: 1.6, t: 'Loaf', b: 'Look', line: 'The ovens have been on since three', do: ['loaf'] },
  { at: 'town', x: -4.7, z: 29.2, r: 2.0, t: 'Bitter & Sweet', b: 'Look', line: 'Medicine. The door sticks. Push it like you mean it', do: ['shopC', 'stock'] },
  { at: 'town', x: 4.7, z: 4.3, r: 2.0, t: 'Mended Here', b: 'Look', line: 'Weapons and repairs. Something is being hit, in there, carefully', do: ['shopM', 'bench'] },
  { at: 'street', x: 5.6, z: -8, r: 2.1, t: 'The hotel', b: 'Look', line: 'The night desk is looking for somebody who is good with people', do: ['hotel'] },
  { at: 'town', x: -9.6, z: 49.4, r: 1.5, t: 'Late Noodles', b: 'Smell', line: 'Ginger, and something that has been in there since Tuesday', do: ['hot', 'tables'] },
  { at: 'town', x: 9.6, z: 38.4, r: 1.5, t: 'The bookstall', b: 'Look', line: 'Somebody has written the ending inside the cover', do: ['stand'] },
  { at: 'town', x: 9.8, z: 43.6, r: 1.6, t: 'The flower stall', b: 'Look', line: 'Hollyhocks. You can get those at home for nothing', do: ['shift'] },
  { at: 'town', x: -9.8, z: 43.6, r: 1.6, t: 'The lanterns', b: 'Look', line: 'You could stand here all evening. You have done it before', do: ['lamps'] },
  { at: 'town', x: 9.6, z: 49.4, r: 1.5, t: 'The bread', b: 'Look', line: 'Harrow says it is too soft. Harrow says that about all bread', do: ['bake'] },
  { at: 'town', x: -4.7, z: 23.1, r: 1.9, t: 'Second Coat', b: 'Look', line: 'Everything in the window has belonged to somebody interesting', do: ['coat'] },
  { at: 'town', x: 4.7, z: 23.1, r: 1.9, t: 'B-Side', b: 'Look', line: 'They are playing the song from the station', do: ['disc'] },
  { at: 'town', x: 16.0, z: 37.5, r: 1.9, t: 'Coin Slot', b: 'Look', line: 'Tawny has written her top score on your bag', do: ['coin'] },
  { at: 'town', x: 0, z: 55.2, r: 2.4, t: 'The Lantern', b: 'Look', film: 1, do: ['film', 'tickets'] },
  { at: 'town', x: 0, z: 39.4, r: 1.9, y: 2.6, t: 'The candle', b: 'Look', line: 'It has never gone out. Nobody can tell you who lit it', do: ['sing', 'sit'] },
  { at: 'street', x: -5.6, z: 4, r: 2.1, t: 'The corner', b: 'Look', line: 'Everybody going somewhere, and nobody looking up', do: ['busk', 'flyers'] },
  { at: 'street', x: 5.6, z: 26, r: 2.1, t: 'A fire escape', b: 'Look', line: 'The bottom ladder is down. It is not supposed to be', do: ['roof'] }
];
/* ---------------------------------------------------------------- lessons. the right one is always written first here, and shuffled later */
export const ASK = [
  ['Biology', 'How do most moths find each other in the dark?', ['By smell', 'By singing', 'By glowing']], ['Science', 'Why does the moon seem to change shape through the month?', ['We see different amounts of its sunlit side', 'The Earth\u2019s shadow covers it', 'Clouds hide some of it']], ['Maths', 'What is half of three quarters?', ['Three eighths', 'One quarter', 'Six quarters']], ['Science', 'What does a candle flame need from the air?', ['Oxygen', 'Nitrogen', 'Helium']],
  ['Geography', 'What is the capital of Australia?', ['Canberra', 'Sydney', 'Melbourne']], ['Biology', 'Why can owls fly so quietly?', ['Soft edges on their feathers', 'Hollow feet', 'They never flap']], ['English', '\u201cThe city held its breath.\u201d What is that?', ['Personification', 'A simile', 'A rhyme']], ['Biology', 'Which of these is a mammal?', ['A bat', 'An owl', 'A moth']],
  ['Maths', 'What do the corners of a triangle add up to?', ['180 degrees', '90 degrees', '360 degrees']], ['Science', 'Which planet is closest to the sun?', ['Mercury', 'Venus', 'Mars']], ['Biology', 'Why do wolves howl?', ['To keep in touch with the pack', 'Because the moon is full', 'To warm up']], ['Music', 'How many semitones are there in an octave?', ['Twelve', 'Eight', 'Ten']],
  ['Geography', 'Which is the largest ocean?', ['The Pacific', 'The Atlantic', 'The Indian']], ['Geography', 'What is the thick, hot layer under the Earth\u2019s crust called?', ['The mantle', 'The delta', 'The canopy']], ['English', 'What do you call a word that sounds like what it means, like \u201cbuzz\u201d?', ['Onomatopoeia', 'A metaphor', 'A synonym']], ['Maths', 'What is 2 to the power of 6?', ['64', '12', '36']], ['English', 'Which word means the opposite of \u201cscarce\u201d?', ['Plentiful', 'Brave', 'Scary']], ['Art', 'What do blue and yellow paint make?', ['Green', 'Orange', 'Purple']], ['Biology', 'How many legs does an insect have?', ['Six', 'Eight', 'Ten']], ['Science', 'What burns in a candle?', ['Wax, once it has turned to vapour', 'Only the string', 'The air inside it']]
];

/* ---------------------------------------------------------------- the diary itself. L is kept, and is all there is to keep */
export const LIFE = { d: 0, t: 0, p: {}, done: {}, asked: 0, work: {} };
export const anew = () => Object.assign(LIFE, { d: 0, t: 0, p: Object.fromEntries(TRAITS.map(q => [q.id, 0])), done: {}, asked: 0, work: {} }); anew();
export const at = id => rank(LIFE.p[id] || 0);
export const schoolday = () => !date(LIFE.d).free;
/* why it cannot be done just now, or nothing if it can */
export const cannot = (k, coins) => { const q = DEEDS[k], t = LIFE.t; if (q.quick) return LIFE.done[k] === LIFE.d ? 'Done for today' : ''; if (q.school && !schoolday()) return 'No school today'; if (!q.when.includes(t)) return q.when.length === 1 ? `Only in the ${PARTS[q.when[0]].toLowerCase()}`.replace('in the midday', 'at midday') : q.when.includes(2) ? schoolday() ? 'This evening' : 'Later in the day' : 'Not this late'; if (q.dry && rain(LIFE.d)) return 'Not in this rain'; if (q.need && at(q.need[0]) < q.need[1]) { const w = trait(q.need[0]); return `Needs ${w.n}: ${w.ranks[q.need[1]]}`; } if (q.cost && coins < q.cost) return 'Not enough coins'; return ''; };
/* what it would bring, today */
export const brings = k => { const q = DEEDS[k], o = { ...(q.film ? FILMS[date(LIFE.d).w][1] : q.tr) }, add = L => { for (const i in L || {}) o[i] = (o[i] || 0) + L[i]; }; if (rain(LIFE.d)) add(q.wet); if (q.at) add(q.at[LIFE.t]); if (q.on) add(q.on[date(LIFE.d).w]); return o; };
export const bonus = k => { const q = DEEDS[k]; return rain(LIFE.d) && q.wet ? 'Better in the rain' : q.on && q.on[date(LIFE.d).w] ? `Better on a ${date(LIFE.d).day}` : q.at && q.at[LIFE.t] ? `Better in the ${PARTS[LIFE.t].toLowerCase()}` : ''; };
export const film = () => FILMS[date(LIFE.d).w][0];
/* points go in. answers with every rank that was reached on the way */
export const gain = o => { const up = []; for (const k in o) { const a = at(k); LIFE.p[k] = Math.min(STEP[4], (LIFE.p[k] || 0) + o[k]); if (at(k) > a) up.push(k); } return up; };
/* the candle burns down a third. true: it was the last of them, and it is tomorrow */
export const burn = () => { if (++LIFE.t > 2) { LIFE.t = 0; LIFE.d++; return true; } return false; };
/* once a week somebody is asked something, never on the same day two weeks running. the first Monday is safe */
export const picked = () => { const w = date(LIFE.d).w; return w === 1 + (Math.floor(LIFE.d / 7) * 3 + 2) % 5; };
/* what a shift pays now, how many there have been, and how many until it is more */
export const wage = k => { const n = (LIFE.work ??= {})[k] || 0; return { n, pay: Math.round(DEEDS[k].pay * (n >= 7 ? 1.6 : n >= 3 ? 1.3 : 1) / 5) * 5, more: n >= 7 ? 0 : n >= 3 ? 7 - n : 3 - n, name: n >= 7 ? 'Trusted' : n >= 3 ? 'Regular' : n ? 'New' : '' }; };
export const question = of => { const M = ASK.filter(q => q[0] === of), A = M.length ? M : ASK, q = A[LIFE.asked % A.length]; LIFE.asked++; const o = q[2].map((s, i) => [s, !i]); for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return { of: q[0], q: q[1], o }; };
/* where the trains go now */
export const shut = id => id === 'school' ? !schoolday() ? 'Closed at the weekend' : '' : '';
/* a line for under the candle */
export const hint = where => LIFE.t === 0 ? schoolday() ? 'Yours, until school' : 'Nowhere to be' : LIFE.t === 1 ? schoolday() ? 'In class' : 'The afternoon is yours' : where === 'school' ? 'The last bell has gone' : 'The others are downtown';
/* and the names of places, at different times */
const SAID = { room: ['The kettle has just boiled', 'Dust in the sun, and a cat in it', 'The lamp is on. Moths at the window'], home: ['Everybody is leaving for somewhere', 'Washing out, radios on', 'Lights on up and down the row'], school: ['Shoes on the stairs. Nobody is awake', 'Everybody is in class', 'Only the clubs are left'], town: ['The stalls are only just opening', 'Everybody has come out for lunch', 'Six o\u2019clock. The stalls are lighting up'], street: ['Everyone is late for something', 'Sandwiches on every step', 'Quarter to six. Everyone is going home'] };
export const said = where => SAID[where] && (rain(LIFE.d) && !['room', 'school'].includes(where) ? 'Rain, and umbrellas' : SAID[where][LIFE.t]);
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
