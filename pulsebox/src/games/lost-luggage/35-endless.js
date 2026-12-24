  /* ---------- made-up cases ----------
     The truth comes first: somebody with a job, a place they came from, a hobby and somebody waiting. The bag holds what
     that life would leave behind. The owner says true things. The other says the same sort of things, and one or more of them
     cannot be true with this bag. Then the same checks as the written cases, and a count that exactly one person fits. */
  const JOBS = [
    ['a baker', 'loaf', 'Loaf of bread', 'Still warm. The bottom has a burn mark shaped like a tray, and somebody\'s thumb.', 'I bake. I am up before the birds.'],
    ['a diver', 'snorkel', 'Snorkel', 'Salt round the rim, and a bite mark in the rubber.', 'I dive for a living. Shallow bits, mostly.'],
    ['a clock mender', 'clock', 'Tiny travel clock', 'Right to the second. Somebody has scratched "do not touch" on it.', 'I mend clocks. Anything that ticks.'],
    ['a violin teacher', 'rosin', 'Violin rosin', 'Worn down on one side by a lot of small, sticky bows.', 'I teach the violin. It is a loud life.'],
    ['a pilot', 'hat', "Pilot's cap", 'The lining is worn through by a headset.', 'I fly planes. This is my night off.'],
    ['a chef', 'whisk', 'Bent whisk', 'Bent in the middle from years of angry eggs.', 'I cook. Forty dinners a night.'],
    ['a painter', 'brush2', 'Long paint brush', 'Seven colours on the handle and none on the bristles.', 'I paint. Boats, when they hold still.'],
    ['a stamp dealer', 'album', 'Album of stamps', 'Every stamp has a price beside it, in very small pencil.', 'I buy and sell stamps.']];
  const TOWNS = ['Lumen', 'Port Sable', 'Cinder Bay', 'Sandpiper', 'Low Harbour', 'Marrow Hill'];
  const PETS = [['a dog', 'ball', 'Chewed ball', 'Tooth marks. Dog-sized.', 'My dog will be waiting by the door.'], ['a horse', 'carrot', 'Bag of carrots', 'One has a horse-sized bite out of it.', 'I must get home to my horse.'], ['a duck', 'crumbs', 'Bag of crumbs', 'It says "FOR THE DUCK. NOT FOR YOU."', 'My duck gets lonely.'], ['a cat', 'wool', 'Ball of wool', 'Unwound, chewed, and wound up again by somebody patient.', 'I have one cat and no curtains.']];
  const LOVES = [['the seaside', 'shell', 'Jar of shells', 'Each one has a date on it.', 'I go to the beach every chance I get.'], ['the circus', 'poster', 'Circus poster', 'Signed by the whole troupe, and by the man who sweeps up after the ponies.', 'I love the circus. I cry at the bows.'], ['music', 'music', 'Sheet of music', 'The hard bits are circled. So are the easy bits.', 'I sing. Not well. Often.'], ['the snow', 'globe', 'Snow globe', 'From the top of a mountain. The little skier has been painted to look like somebody.', 'Give me snow. I would live in it.']];
  const KIN = [['a grandchild', 'drawing', "Child's drawing", '"TO MY BEST GRANDPARENT", in crayon.', 'My grandchild sends me pictures.'], ['a sister', 'letter', 'Letter', '"Dear big nose, love from your sister."', 'My sister writes to me every week.'], ['nobody', 'stub', 'Single ticket', '"One seat, by the window, nobody next to me please."', 'I travel alone. I like it.'], ['a twin', 'cards', 'Birthday card', '"Happy birthday to me. And you, I suppose."', 'I am one of two. The good-looking one.']];
  const FIRST = ['Otto', 'Lena', 'Ravi', 'Sofia', 'Kwame', 'Ingrid', 'Mateo', 'Yuki', 'Amina', 'Leo', 'Nora', 'Tariq', 'Elsie', 'Bruno', 'Mei', 'Oscar', 'Zadie', 'Pavel', 'Rosa', 'Idris'], LAST = ['Bell', 'Marlow', 'Okafor', 'Lindgren', 'Pereira', 'Hughes', 'Tanaka', 'Moss', 'Quint', 'Haddad', 'Frost', 'Novak', 'Reyes-Hill', 'Dove', 'Patel', 'Winter'];
  const SKIN = ['#f3d3ba', '#e6b48f', '#d9a27c', '#b97f58', '#9c6844', '#7a4c33', '#5f3b29'], HAIR = ['#2a1c18', '#1f2430', '#8a5a33', '#d98a3d', '#e8c76a', '#7a2f2a', '#cfcac0', '#5b5650'], TOPS = ['#c47a86', '#3f8a8c', '#6fa36b', '#e08e36', '#5d4b7a', '#7db7d6', '#b9553f', '#8a7a4f', '#3b3f4c'], HS = ['bob', 'bun', 'short', 'curly', 'long', 'braid', 'side', 'swept', 'puffs', 'fade', 'mop', 'fringe'];
  const OOPS = ["Ah. Well. That's... no. All right. It isn't mine.", "Is it hot in here? It's hot in here.", "I was hoping you wouldn't look at that.", "I may have mixed it up with a different life.", "Hm. You're better than the last desk I tried."], YES = ["That's right! You are good at this.", "Yes. See? Mine. Thank you for checking.", "There you are. I told you.", "Exactly that. I'd know it anywhere."], TRICK = ["Lots of people have one of those.", "True. But it doesn't prove much, does it?"];
  function person(R, used) { let name; do name = R.pick(FIRST) + ' ' + R.pick(LAST); while (used.has(name)); used.add(name); const f = { sk: R.pick(SKIN), hr: R.pick(HAIR), hs: R.pick(HS), top: R.pick(TOPS), sh: R.pick(['round', 'long', 'square']) }; if (R() < .35) f.gl = 1; if (R() < .25) f.old = 1; if (R() < .25 && !['long', 'braid', 'puffs', 'bun'].includes(f.hs)) f.bd = R.pick(['tash', 'beard']); if (R() < .2) f.ear = '#ffb454'; return { name, face: f, v: Math.floor(R() * 12) }; }
  /* one life is five answers: job, town, pet, love, kin. hard 0..1 sets how many lies the false one tells (fewer is harder) and how many claim it */
  function makeCase(seed, hard) {
    for (let go = 0; go < 60; go++) {
      const R = rng((seed + go * 7919) | 0), used = new Set(), n = hard > .55 ? 3 : 2, SETS = [JOBS, TOWNS, PETS, LOVES, KIN], life = SETS.map(s => Math.floor(R() * s.length));
      const keys = R.shuf([0, 1, 2, 3, 4]), inBag = keys.slice(0, hard > .3 ? 4 : 3).sort(), ID = ['job', 'town', 'pet', 'love', 'kin'];
      const c = { id: 'made' + seed, made: 1, seed, title: '', night: 0, bag: [R.pick(['case', 'duffel', 'pack', 'trunk']), R.pick(TOPS)], people: {}, things: {}, ties: [], choices: {}, end: {}, letters: ['', ''] };
      const thing = (k, v) => k === 1 ? { art: 'stub', name: 'Ticket stub', d: 'From today.', f: [['Read it', `${TOWNS[v].toUpperCase()} to HALFWAY.`]] } : { art: SETS[k][v][1], name: SETS[k][v][2], d: 'It was near the top.', f: [[R.pick(['Look closer', 'Turn it over', 'Hold it to the lamp']), SETS[k][v][3]]] };
      const line = (k, v) => k === 1 ? R.pick([`I flew in from ${TOWNS[v]}.`, `I came straight from ${TOWNS[v]}.`]) : SETS[k][v][4];
      inBag.forEach(k => { c.things['t_' + ID[k]] = thing(k, life[k]); });
      const ppl = []; for (let i = 0; i < n; i++) { const L = life.slice(); if (i) { const wrong = R.shuf(inBag).slice(0, Math.max(1, (hard > .7 ? 1 : 2))); wrong.forEach(k => { do L[k] = Math.floor(R() * SETS[k].length); while (L[k] === life[k]); }); keys.forEach(k => { if (!inBag.includes(k)) L[k] = Math.floor(R() * SETS[k].length); }); } ppl.push({ L, own: !i, P: person(R, used) }); }
      const order = R.shuf(ppl), claims = [];
      order.forEach((q, i) => {
        const id = 'p' + i, say = [R.pick(['Good evening. That one is mine.', "There it is! I've been looking everywhere.", 'Hello. I believe you have my bag.', "At last. I'll take that, thank you."])];
        // the owner talks about at least two things in the bag; the false one about every thing they are wrong on, and one they got right
        const wrong = inBag.filter(k => q.L[k] !== life[k]), rightK = R.shuf(inBag.filter(k => q.L[k] === life[k])), talk = R.shuf(q.own ? rightK.slice(0, 3) : wrong.concat(rightK.slice(0, hard > .4 ? 2 : 1)));
        q.id = id; q.talk = talk; talk.forEach(k => say.push([line(k, q.L[k]), id + '_' + ID[k]]));
        const A = {}; inBag.forEach(k => { A['t_' + ID[k]] = q.L[k] === life[k] ? R.pick(["Yes, that's mine.", 'Careful with that, please.', "Ah. I've missed that."]) : R.pick(['That? Yes. Mine. Probably.', "I forget what's in there, honestly.", 'A gift. From somebody.']); });
        c.people[id] = Object.assign({}, q.P, { say, ask: A, no: 'I could not tell you.' }); c.choices[id] = 'Give it to ' + q.P.name; c.end[id] = q.own ? R.pick(YES) : 'Thank you! Must dash.'; if (q.own) c.right = id; claims.push(q);
      });
      const hold = R() < .22 * (hard > .25 ? 1 : 0); if (hold) { const o = ppl[0]; delete c.people[o.id]; delete c.choices[o.id]; delete c.end[o.id]; claims.splice(claims.indexOf(o), 1); c.right = 'nobody'; }
      c.choices.nobody = 'It belongs to none of them'; c.end.nobody = hold ? 'The real owner turned up at dawn, out of breath and very grateful.' : 'The real owner sighed and sat down to wait.';
      const all = claims.map(q => q.id);
      claims.forEach(q => q.talk.forEach(k => { const lie = q.L[k] !== life[k]; c.ties.push(lie ? { a: 't_' + ID[k], b: q.id + '_' + ID[k], k: 'clash', who: q.id, say: R.pick(OOPS), out: [q.id] } : { a: 't_' + ID[k], b: q.id + '_' + ID[k], k: 'agree', who: q.id, say: q.own ? R.pick(YES) : R.pick(TRICK), out: [] }); }));
      // an owner is proved by every other being ruled out; "nobody" by an owner's story holding up in two places
      if (!hold) { const o = claims.find(q => q.own), t = c.ties.filter(t => t.who === o.id); if (t.length < 2) continue; t.forEach(x => { x.out = ['nobody']; }); }
      c.title = R.pick(['The', 'A Case of the', 'Return of the']) + ' ' + c.things[Object.keys(c.things)[0]].name; c.things = Object.fromEntries(R.shuf(Object.entries(c.things)));
      // count who fits: exactly one, or none when it belongs to nobody here
      const fit = claims.filter(q => q.talk.every(k => q.L[k] === life[k])).length; if (fit !== (hold ? 0 : 1)) continue;
      if (check(c).filter(b => b[0] !== '(').length) continue; return c;
    }
    return null;
  }
  const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
