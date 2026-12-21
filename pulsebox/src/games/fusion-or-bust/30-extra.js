  /* ---------- the extras: builds, crises, the rival, helper favours, parts and inventions, unlocks ---------- */

  // BUILDS: twice an era you pick one new thing for the room. It shows up in every room from then on, and pulls one
  // meter gently towards 60 every week (so it helps without ever pushing you over the top).
  //   spot: where it stands ('floor', 'wall' or 'ceil')
  const BUILDS = {
    coffee: { n: 'Espresso Machine', k: 'team', spot: 'floor', d: 'Team drifts up towards 60.' },
    beanbag: { n: 'Comfy Beanbags', k: 'team', spot: 'floor', d: 'Team drifts up towards 60.' },
    server: { n: 'Server Rack', k: 'tech', spot: 'floor', d: 'Tech drifts up towards 60.' },
    robot: { n: 'Helper Robot', k: 'tech', spot: 'floor', d: 'Tech drifts up towards 60.' },
    neon: { n: 'Neon Sign', k: 'hype', spot: 'wall', d: 'Hype drifts up towards 60.' },
    trophy: { n: 'Trophy Shelf', k: 'hype', spot: 'wall', d: 'Hype drifts up towards 60.' },
    vault: { n: 'Cash Safe', k: 'cash', spot: 'floor', d: 'Cash drifts up towards 60.' },
    ticker: { n: 'Money Board', k: 'cash', spot: 'wall', d: 'Cash drifts up towards 60.' },
    banner: { n: 'Big Banner', k: 'backers', spot: 'ceil', d: 'Backers drift up towards 60.' },
    map: { n: 'World Map', k: 'backers', spot: 'wall', d: 'Backers drift up towards 60.' },
    plants: { n: 'Plant Shelf', k: 'planet', spot: 'wall', d: 'Planet drifts up towards 60.' },
    turbine: { n: 'Wind Turbine', k: 'planet', spot: 'floor', d: 'Planet drifts up towards 60.' },
  };
  const BKEYS = Object.keys(BUILDS);

  // PARTS and GADGETS: parts turn up after some answers; two or three of them make a gadget, used when you like
  const PARTS = { gear: { n: 'Gear', c: '#c8c0b0' }, coil: { n: 'Coil', c: '#ff9a4a' }, chip: { n: 'Chip', c: '#5fe07a' }, lens: { n: 'Lens', c: '#7ad8ff' }, magnet: { n: 'Magnet', c: '#ff5a6a' } };
  const PKEYS = Object.keys(PARTS);
  const GADS = {
    skip: { n: 'Shoo Bell', d: 'Send this visitor away. Nothing changes.', need: { gear: 1, chip: 1 }, c: '#ffd23f' },
    shield: { n: 'Bubble Shield', d: 'Your next answer has no bad effects.', need: { coil: 1, magnet: 1 }, c: '#7ad8ff' },
    peek: { n: 'Crystal Ball', d: 'See which meters your next 5 answers move.', need: { lens: 1, chip: 1 }, c: '#c78bff' },
    pizza: { n: 'Pizza Cannon', d: 'Team +12, right now.', need: { gear: 1, coil: 1 }, c: '#ff8a5c' },
    coins: { n: 'Coin Press', d: 'Cash +12, right now.', need: { magnet: 1, gear: 1, lens: 1 }, c: '#ffd23f' },
    calm: { n: 'Balancer', d: 'Every meter moves 12 towards the middle.', need: { coil: 1, lens: 1, chip: 1 }, c: '#5fe07a' },
  };
  const GKEYS = Object.keys(GADS);

  // FAVOURS: a helper can give you a secret third answer, once each per era. It takes the better of the two answers
  // and drops the bad parts, plus a little of the helper's own strength.
  const HELP = [
    { k: 'dot', who: 'dot', m: 'tech', ok: (f) => !!f.dot, lab: "Dot: 'I can hack around this'", note: 'Dot types very fast for ten seconds. Problem gone.' },
    { k: 'bram', who: 'bram', m: 'team', ok: (f) => !!f.bram, lab: "Bram: 'Let me weld something'", note: 'Bram fixes it with a wrench and a grunt. Nobody asks how.' },
    { k: 'sol', who: 'sol', m: 'hype', ok: () => true, lab: "Auntie Sol: 'Leave it to me'", note: 'Sol turns up with dumplings and charm. Everyone leaves happy.' },
    { k: 'nell', who: 'nell', m: 'planet', ok: (f, pages) => pages >= 6, lab: "Grandma's notebook has a trick", note: "Nell's handwriting: 'There is always a third way.' There was." },
  ];

  // UNLOCKS: bought with Sparks, which every run earns (more for going further and finding things). They last for good.
  const UNL = [
    { k: 'dot', n: 'Dot from day one', d: 'Start every company with Dot already on the team.', cost: 8 },
    { k: 'bram', n: 'Bram from day one', d: 'Start every company with Bram already helping.', cost: 8 },
    { k: 'kit', n: 'Parts kit', d: 'Start every run with 3 random parts.', cost: 10 },
    { k: 'crystal', n: 'Lucky crystal', d: 'Start every run with a Crystal Ball gadget.', cost: 12 },
    { k: 'gold', n: 'Golden visitors', d: '8 rare golden visitors join the deck.', cost: 14 },
    { k: 'wind', n: 'Second wind', d: 'Once a run, a meter that hits the edge bounces back.', cost: 18 },
    { k: 'lights', n: 'String lights', d: 'Fairy lights hang in every room.', cost: 5, look: true },
    { k: 'cat', n: 'Office cat', d: 'A cat naps in every room.', cost: 6, look: true },
    { k: 'glow', n: 'Glow floor', d: 'Glowing floor tiles in every room.', cost: 6, look: true },
  ];
  let goldOn = false;

  // CRISES: big moments with a clock. Answer before the timer runs out, or the 'late' result happens.
  //   ev: what the room shows (dark, fire, flood, storm, gold, hack, steam, rush, viral)
  CARDS.push(
  { id: 'cx_blackout', era: [0, 2], sp: 'crisis', crisis: true, ev: 'dark', who: 'dot',
    text: "THE LIGHTS ARE OUT! The whole street is dark and orders are still coming in. What do we do?",
    yes: { label: 'Run on batteries', fx: { cash: -6, tech: 6, hype: 5 }, note: 'Your lamps glow in a dark city. People notice.' },
    no: { label: 'Close for the night', fx: { cash: -4, hype: -5, team: 3 }, note: 'Everyone goes home early and plays cards by candlelight.' },
    late: { label: 'Too slow!', fx: { cash: -8, hype: -6, team: -4 }, note: 'You froze. Orders got lost in the dark.' } },
  { id: 'cx_fire', era: [0, 3], sp: 'crisis', crisis: true, ev: 'fire', who: 'bram',
    text: "FIRE! A battery pack just burst into flames next to the workbench!",
    yes: { label: 'Grab the extinguisher', fx: { team: 4, tech: -5, cash: -3 }, note: 'White foam everywhere. The fire is out. Bram nods at you.' },
    no: { label: 'Everyone out, call it in', fx: { team: 6, cash: -8, hype: -3 }, note: 'Nobody is hurt. The fire crew saves most of the room.' },
    late: { label: 'Too slow!', fx: { team: -8, tech: -8, cash: -6 }, note: 'The fire spread before anyone moved. Everyone got out, but the bench is gone.' } },
  { id: 'cx_flood', era: [1, 3], sp: 'crisis', crisis: true, ev: 'flood', who: 'sol',
    text: "The river is over the street and water is pouring under the door!",
    yes: { label: 'Sandbags, now!', fx: { team: -4, planet: 4, cash: -3 }, note: 'Wet boots, a wall of sand, and a dry shop floor.' },
    no: { label: 'Save the stock first', fx: { cash: 4, team: -6, planet: -3 }, note: 'The boxes are safe. The floor is a pond.' },
    late: { label: 'Too slow!', fx: { cash: -8, tech: -6 }, note: 'The water got into everything.' } },
  { id: 'cx_investor', era: [1, 4], sp: 'crisis', crisis: true, ev: 'gold', who: 'pell',
    text: "Mr. Pell is outside in a gold car with the engine running. You have one minute. Pitch him!",
    yes: { label: 'Show the prototype', fx: { backers: 8, tech: -4, hype: 3 }, note: "It sparks, it hums, it works. Pell writes something in a tiny gold notebook." },
    no: { label: 'Show the sales numbers', fx: { backers: 6, cash: 3, team: -3 }, note: 'Pell likes numbers. He nods twice, which is a lot for him.' },
    late: { label: 'Too slow!', fx: { backers: -8, hype: -4 }, note: 'The gold car drives away.' } },
  { id: 'cx_storm', era: [2, 5], sp: 'crisis', crisis: true, ev: 'storm', who: 'worker',
    text: "Lightning hit the roof! Power is surging through every machine!",
    yes: { label: 'Pull the main switch', fx: { tech: -6, cash: -4, team: 4 }, note: 'Everything goes quiet. Nothing exploded. Good call.' },
    no: { label: 'Ride it out', fx: { tech: 5, planet: -5, team: -5 }, note: 'The machines scream, then calm down. Your hair stands on end.' },
    late: { label: 'Too slow!', fx: { tech: -10, team: -5 }, note: 'Pop, pop, pop. Three machines are toast.' } },
  { id: 'cx_hack', era: [3, 5], sp: 'crisis', crisis: true, ev: 'hack', who: 'dot',
    text: "Someone is inside our computers! Files are vanishing one by one!",
    yes: { label: 'Pull the plug', fx: { tech: -5, hype: -3, backers: 3 }, note: 'Dark screens, but your secrets are safe.' },
    no: { label: 'Trace them back', fx: { tech: 6, team: -5, backers: -2 }, note: 'Dot follows the trail. It leads somewhere very expensive.' },
    late: { label: 'Too slow!', fx: { tech: -8, backers: -6 }, note: 'Half your plans are gone.' } },
  { id: 'cx_leak', era: [4, 5], sp: 'crisis', crisis: true, ev: 'steam', who: 'okafor',
    text: "A cooling pipe burst! Steam everywhere, and the city inspector is in the building!",
    yes: { label: 'Clear out and report it', fx: { backers: -4, planet: 6, team: 4, cash: -5 }, note: 'Okafor writes: "Handled by the book." That counts for a lot.' },
    no: { label: 'Fix it quietly', fx: { cash: 3, planet: -6, backers: 2 }, note: 'Fixed. Okafor raises one eyebrow and says nothing.' },
    late: { label: 'Too slow!', fx: { planet: -8, team: -6 }, note: 'The steam cloud is on the evening news.' } },
  { id: 'cx_viral', era: [1, 5], sp: 'crisis', crisis: true, ev: 'viral', who: 'juno',
    text: "A video of your team dancing at work is everywhere! Reporters are calling right now!",
    yes: { label: 'Do a dance on camera', fx: { hype: 9, backers: -4, team: 3 }, note: 'The second video is even bigger.' },
    no: { label: 'No comment', fx: { hype: -3, backers: 4 }, note: 'Calm and serious. Your backers like that.' },
    late: { label: 'Too slow!', fx: { hype: -5 }, note: 'Someone else told the story, and told it wrong.' } },
  { id: 'cx_rush', era: [0, 5], sp: 'crisis', crisis: true, ev: 'rush', who: 'buyer',
    text: "A HUGE order just came in, and it's due TONIGHT!",
    yes: { label: 'All hands, all night', fx: { cash: 9, team: -7 }, note: 'Done at 5 a.m. Everyone sleeps under their desks.' },
    no: { label: 'Turn it down', fx: { cash: -3, team: 3, hype: -3 }, note: 'You say no politely. The team cheers quietly.' },
    late: { label: 'Too slow!', fx: { cash: -5, hype: -5 }, note: 'The customer went somewhere else.' } },
  );

  // THE RIVAL: Halberd Energy, and its boss Vesper Crane, push back once an era. Fight back to gather proof (and make
  // Crane angrier: his tricks hit harder). In the Tower you face him; with 3 pieces of proof, you win.
  CARDS.push(
  { id: 'rv_0', era: 0, sp: 'rival', rival: true, who: 'halberd',
    text: "Halberd Energy. Your little lamps are 'unlicensed'. Pay this fine and we'll forget all about it.",
    yes: { label: 'Show me that law', proof: 1, rage: 25, fx: { cash: -2, backers: -2, hype: 3 }, note: "There is no such law. You keep the letter. It's signed V. Crane. (Proof +1)" },
    no: { label: 'Pay the fine', rage: -10, fx: { cash: -8 }, note: 'The man smiles too much and leaves.' } },
  { id: 'rv_1', era: 1, sp: 'rival', rival: true, who: 'halberd',
    text: "Funny thing: your shop's power keeps cutting out. Sign up with Halberd and it stops. Funny, right?",
    yes: { label: 'Film their trucks', proof: 1, rage: 25, fx: { hype: 4, cash: -3 }, note: 'Your camera catches a Halberd truck at your fuse box at 2 a.m. (Proof +1)' },
    no: { label: 'Fine, sign us up', rage: -10, fx: { cash: -6, planet: -4, backers: 2 }, note: 'The lights stay on. So does a big new bill.' } },
  { id: 'rv_2', era: 2, sp: 'rival', rival: true, who: 'halberd',
    text: "Halberd bought the land around your factory. Your delivery road is now 'private'. Toll's due.",
    yes: { label: 'Take it to the city', proof: 1, rage: 25, fx: { backers: -3, team: 2, cash: -2 }, note: 'The city clerk finds the sale was rushed through. Copies, please. (Proof +1)' },
    no: { label: 'Pay the toll', rage: -10, fx: { cash: -7, team: -3 }, note: 'Every truck now pays Halberd to reach you.' } },
  { id: 'rv_3', era: 3, sp: 'rival', rival: true, who: 'crane',
    text: "I've hired three of your best people. Double pay. You can have them back if you sell me your patents.",
    yes: { label: 'Never', proof: 1, rage: 25, fx: { team: -5, tech: 2 }, note: 'One of them comes back with a memo: Crane planned the blackouts. (Proof +1)' },
    no: { label: 'Sell one patent', rage: -10, fx: { tech: -8, cash: 6 }, note: 'Crane smiles like a cat with a fish.' } },
  { id: 'rv_4', era: 4, sp: 'rival', rival: true, who: 'crane',
    text: "My newspapers are printing the truth about your reactor: 'unsafe', 'a bomb'. Such a shame.",
    yes: { label: 'Open the doors to reporters', proof: 1, rage: 25, fx: { hype: 4, cash: -4 }, note: 'The reporters see a clean, safe reactor, and a Halberd spy in the car park. (Proof +1)' },
    no: { label: 'Stay quiet', rage: -10, fx: { hype: -8, backers: -4 }, note: 'Silence looks like guilt.' } },
  { id: 'rival_show', era: 4, boss: true, rival: true, who: 'crane',
    text: "So. You've been keeping notes on me, little inventor. Shall we settle this, here, in front of everyone?",
    yes: { label: 'Show the proof', duel: true,
      win: { fx: { backers: 12, hype: 10, cash: 6 }, set: 'craneBeaten', note: 'You lay out every letter, photo and memo. The room gasps. Crane walks out without a word.' },
      lose: { fx: { backers: -8, hype: -6 }, note: 'You do not have enough proof. Crane laughs, and the cameras laugh with him.' } },
    no: { label: 'Shake his hand', fx: { cash: 8, planet: -6, hype: -4 }, note: 'His hand is cold. The deal is warm. Something feels wrong.' } },
  );

  // GOLDEN VISITORS (an unlock): rare, lucky, and a little strange
  const GOLD = () => goldOn;
  CARDS.push(
  { id: 'gd_coin', era: [0, 5], gold: true, once: true, w: 1.4, need: GOLD, who: 'stranger',
    text: "A woman in a long coat presses a gold coin into your hand. 'From an old friend,' she whispers. Keep it?",
    yes: { label: 'Keep it', fx: { cash: 10, hype: 2 }, note: 'The coin is warm. On the back: a tiny lamp.' },
    no: { label: 'Give it to charity', fx: { planet: 6, hype: 6 }, note: 'The food bank frames it.' } },
  { id: 'gd_dog', era: [0, 5], gold: true, once: true, w: 1.4, need: GOLD, who: 'pem', gamble: true,
    text: "My robot dog learned to fetch money. From where? Unclear! Will you adopt him?",
    yes: { label: 'Adopt the dog', win: { fx: { cash: 12, hype: 6 }, note: 'He fetches lost coins from the drains. Good boy.' }, lose: { fx: { backers: -8, hype: -4 }, note: "He fetched someone's wallet. Awkward." } },
    no: { label: 'No robot dogs', fx: { tech: 4 }, note: 'Pemberton is sad but builds a robot cat instead.' } },
  { id: 'gd_choir', era: [0, 5], gold: true, once: true, w: 1.4, need: GOLD, who: 'kid',
    text: "Our school choir wrote a song about your company! Can we sing it at your door?",
    yes: { label: 'Yes, sing!', fx: { hype: 10, team: 4, cash: -3 }, note: "It's catchy. Too catchy. The whole city is humming it." },
    no: { label: "We're busy", fx: { hype: -2, tech: 3 }, note: 'They sing it anyway, from across the street.' } },
  { id: 'gd_meteor', era: [0, 5], gold: true, once: true, w: 1.4, need: GOLD, who: 'gus',
    text: "A tiny meteorite fell in your yard! Scientists want it. So does a rich collector.",
    yes: { label: 'Give it to science', fx: { tech: 8, backers: 4 }, note: 'It is full of rare metal. The scientists name it after you.' },
    no: { label: 'Sell it', fx: { cash: 12 }, note: 'The collector pays in cash, in a briefcase.' } },
  { id: 'gd_lunch', era: [0, 5], gold: true, once: true, w: 1.4, need: GOLD, who: 'sol',
    text: "My dumpling truck won Best in Brightwater! Free lunch for your whole team. Yes?",
    yes: { label: 'Dumplings for all!', fx: { team: 10, hype: 3 }, note: 'Best. Lunch. Ever.' },
    no: { label: 'Maybe next week', fx: { cash: 4, team: -2 }, note: 'Sol pretends not to be hurt.' } },
  { id: 'gd_hint', era: [0, 5], gold: true, once: true, w: 1.4, need: GOLD, who: 'stranger',
    text: "I can't tell you who I am. But I can show you which way the wind blows next. Want to see?",
    yes: { label: 'Show me', gadget: 'peek', fx: {}, note: 'You got a Crystal Ball! For your next 5 answers you see which meters move.' },
    no: { label: 'I like surprises', fx: { hype: 4 }, note: 'The stranger tips their hat and is gone.' } },
  { id: 'gd_parts', era: [0, 5], gold: true, once: true, w: 1.4, need: GOLD, who: 'mags',
    text: "Mags drops a crate on your desk. 'Spare parts. On the house. Don't tell anyone.'",
    yes: { label: 'Thank you!', parts: 3, fx: { team: 2 }, note: 'Three parts for your workshop!' },
    no: { label: "I can't take it", fx: { backers: 3 }, note: 'Mags rolls her eyes and takes it back.' } },
  { id: 'gd_lantern', era: [0, 5], gold: true, once: true, w: 1.4, need: GOLD, who: 'mayor',
    text: "The city wants YOU to light the first lantern at the Festival of Lights tonight!",
    yes: { label: 'Light it!', fx: { hype: 8, backers: 6, cash: -5 }, note: 'The whole river glows. Somebody cries. Maybe you.' },
    no: { label: 'Too much work', fx: { hype: -3 }, note: 'Halberd lights it instead. Ugh.' } },
  );

  // the slot card for a build: filled in with two choices when it is dealt
  CARDS.push({ id: 'build', era: [0, 5], sp: 'build', who: 'bram', text: '', yes: { label: '' }, no: { label: '' } });
