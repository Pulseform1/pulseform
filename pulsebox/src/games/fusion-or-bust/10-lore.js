  /* ---------- the people, the notebook, the endings, the eras ---------- */
  // a character's look: skin 0-5 (light to deep), hair 'short' | 'long' | 'bun' | 'bald' | 'spiky' | 'curly' | 'cap' | 'hat'
  // | 'slick' | 'pony', hairC (colour), shirt (colour), coat (colour or null), acc 'glasses' | 'goggles' | 'tie' | 'apron'
  // | 'badge' | 'scarf' | 'shades' | 'headset' | 'none', age 'kid' | 'adult' | 'old'
  Object.assign(CHARS, {
    you: { name: 'You', role: 'founder', look: { skin: 2, hair: 'short', hairC: '#3a2414', shirt: '#c6ff3d', acc: 'none', age: 'adult' } },
    dot: { name: 'Dot', role: 'coder from next door', look: { skin: 3, hair: 'bun', hairC: '#1a1a24', shirt: '#7a5cff', coat: null, acc: 'headset', age: 'kid' } },
    bram: { name: 'Bram', role: 'mechanic', look: { skin: 1, hair: 'bald', hairC: '#9a8a7a', shirt: '#3f6fb0', coat: null, acc: 'goggles', age: 'old' } },
    sol: { name: 'Auntie Sol', role: 'dumpling truck', look: { skin: 4, hair: 'curly', hairC: '#2a1a12', shirt: '#e8523a', coat: null, acc: 'apron', age: 'old' } },
    pem: { name: 'Pemberton', role: 'inventor', look: { skin: 0, hair: 'spiky', hairC: '#e8e2d0', shirt: '#d8d0b8', coat: '#f4f0e6', acc: 'goggles', age: 'adult' } },
    ash: { name: 'Ms. Ashgrove', role: 'Riverbank Savings', look: { skin: 2, hair: 'bun', hairC: '#6a4a2a', shirt: '#f2efe6', coat: '#3a4658', acc: 'glasses', age: 'adult' } },
    ravi: { name: 'Ravi Kettle', role: 'rival founder', look: { skin: 3, hair: 'slick', hairC: '#141018', shirt: '#ff5fa2', coat: '#1c1c28', acc: 'shades', age: 'adult' } },
    juno: { name: 'Juno Reyes', role: 'journalist', look: { skin: 3, hair: 'pony', hairC: '#7a2a1a', shirt: '#ffd23f', coat: '#5a4a3a', acc: 'badge', age: 'adult' } },
    okafor: { name: 'Inspector Okafor', role: 'city inspector', look: { skin: 5, hair: 'short', hairC: '#141010', shirt: '#e6e6e0', coat: '#2f5a3a', acc: 'badge', age: 'adult' } },
    crane: { name: 'Vesper Crane', role: 'CEO, Halberd Energy', look: { skin: 1, hair: 'slick', hairC: '#d8dce4', shirt: '#14141c', coat: '#2a2a36', acc: 'tie', age: 'old' } },
    halberd: { name: 'Halberd Energy', role: 'company rep', look: { skin: 2, hair: 'slick', hairC: '#2a2420', shirt: '#ffffff', coat: '#1a1c24', acc: 'shades', age: 'adult' } },
    gus: { name: 'Old Gus', role: 'retired cannery worker', look: { skin: 4, hair: 'cap', hairC: '#c8c0b0', shirt: '#6a7a4a', coat: null, acc: 'none', age: 'old' } },
    mayor: { name: 'Mayor Lindqvist', role: 'Mayor of Brightwater', look: { skin: 0, hair: 'long', hairC: '#e0c070', shirt: '#ffffff', coat: '#7a1e3a', acc: 'scarf', age: 'adult' } },
    kid: { name: 'A kid', role: 'from the neighbourhood', look: { skin: 3, hair: 'cap', hairC: '#4a2a1a', shirt: '#39d0ff', coat: null, acc: 'none', age: 'kid' } },
    worker: { name: 'A worker', role: 'on your team', look: { skin: 2, hair: 'short', hairC: '#5a3a20', shirt: '#ffb43a', coat: null, acc: 'none', age: 'adult' } },
    buyer: { name: 'A customer', role: 'customer', look: { skin: 1, hair: 'long', hairC: '#a0602a', shirt: '#4ac28a', coat: null, acc: 'none', age: 'adult' } },
    stranger: { name: 'A stranger', role: '???', look: { skin: 2, hair: 'hat', hairC: '#3a3a44', shirt: '#2a2a34', coat: '#4a4250', acc: 'scarf', age: 'adult' } },
    nell: { name: 'Dr. Nell Marrow', role: 'your grandmother', look: { skin: 2, hair: 'bun', hairC: '#f0eee8', shirt: '#c6ff3d', coat: '#5a4a3a', acc: 'goggles', age: 'old' } },
  });

  // the six meters: key, name, icon colour
  const METERS = [
    { k: 'cash', n: 'Cash', c: '#ffd23f' }, { k: 'team', n: 'Team', c: '#ff8a5c' }, { k: 'tech', n: 'Tech', c: '#39d0ff' },
    { k: 'hype', n: 'Hype', c: '#ff5fd2' }, { k: 'backers', n: 'Backers', c: '#a98bff' }, { k: 'planet', n: 'Planet', c: '#5fe07a' },
  ];
  // the eras: name, the year it starts, how hard choices hit, decisions to survive, the goal to move on, the slow drift
  // per decision (cash burn and fading hype), and where the visitors stand
  const ERAS = [
    { n: 'The Garage', yr: 1, k: 1.0, len: 80, goal: { cash: 40 }, burn: 0.15, fade: 0.05, tip: 'Make something people want. Keep the lights on.' },
    { n: 'The Shopfront', yr: 2, k: 1.2, len: 100, goal: { hype: 50 }, burn: 0.2, fade: 0.06, tip: 'Open a real shop. Win the street.' },
    { n: 'The Factory', yr: 3, k: 1.4, len: 120, goal: { tech: 55 }, burn: 0.25, fade: 0.075, tip: 'Build at scale in the old cannery. Keep everyone safe.' },
    { n: 'The Campus', yr: 5, k: 1.6, len: 130, goal: { team: 50 }, burn: 0.3, fade: 0.09, tip: 'Grow a real company. Keep your people.' },
    { n: 'The Tower', yr: 7, k: 1.8, len: 140, goal: { backers: 50 }, burn: 0.35, fade: 0.1, tip: 'The whole world is watching now.' },
    { n: 'The Reactor', yr: 10, k: 2.0, len: 100, goal: { cash: 30, team: 30, tech: 30, hype: 30, backers: 30, planet: 30 }, burn: 0.35, fade: 0.1, tip: 'Build the Lantern. Light a star.' },
  ];

  // the Lantern Notebook: 24 pages of Grandma Nell's, found across the eras (pages 1-4 in the Garage, 5-8 at the
  // Shopfront ...). Found pages are kept for good, run after run.
  const PAGES = [
    null,
    { t: 'To whoever opens this', s: 'If you are reading this, the garage is yours now. Don\'t sell the workbench. And don\'t let anyone tell you a garage is too small to change a city. — N.' },
    { t: 'The Lantern', s: 'A fusion reactor the size of a fridge. Not a bomb: a sun in a jar. Hydrogen goes in, light comes out, and nothing nasty is left behind. I am so close.' },
    { t: 'Brightwater, the first blackout', s: 'Third cut this month. Mrs. Adeyemi\'s fridge, the school, the hospital wing. The grid is old and Halberd won\'t fix it. Somebody has to.' },
    { t: 'V. says', s: '"Investors want a monopoly, Nell, not a miracle." V. means well. V. always means well. I wish V. meant something else.' },
    { t: 'Marrow & Crane Labs', s: 'We signed the lease on the old cannery today! Two desks, one kettle, a magnet the size of a car. Vesper brought a cake that said SUN IN A JAR. Best day.' },
    { t: 'The Halo Coil', s: 'The plasma keeps escaping. The answer is a ring of magnets that twists as it holds, a halo. It looks like a crown. Vesper says it looks like money.' },
    { t: 'Night 41', s: 'NINE SECONDS. The Lantern held a star for nine whole seconds. We danced on the cannery floor at 3 a.m. I have never been so happy in my life.' },
    { t: 'The patent', s: 'Vesper sold the rights to Halberd Energy without asking me. They don\'t want to build the Lantern. They want to bury it.' },
    { t: 'The Dimming', s: 'I have seen the Halberd plans. Keep the grid weak, keep the city dim, sell power dear. They will call it bad luck. It is a business model.' },
    { t: 'The Ember', s: 'The heart of the Lantern is a fuel crystal I grew myself over two years. It glows warm in your hand. I call it the Ember. Nobody else knows how to make one.' },
    { t: 'Where only family looks', s: 'I have hidden the Ember where only family would ever think to look. If you are family: you have walked past it a hundred times.' },
    { t: 'The cannery fire', s: 'The lab burned tonight. Vesper told the papers it was my fault, my reckless experiment. It wasn\'t. The door was locked from outside.' },
    { t: 'A letter, never sent', s: 'My darling, I am sorry I have to go. One day the garage will be your child\'s. Tell them the lamp in the window is not broken. It is waiting.' },
    { t: 'The Night Engineer', s: 'I fix the streetlights on Tinker Lane at night now, with a ladder and a torch. The city thinks it is a ghost. I quite like being a ghost.' },
    { t: 'Three symbols', s: 'River. Gear. Star. If you ever need to finish my work, those are the three places. In that order.' },
    { t: 'Case file 7734', s: 'Inspector\'s file on the cannery fire: no charges against N. Marrow. Evidence of a locked door. File sealed at the request of Halberd Energy\'s lawyers.' },
    { t: 'A page that isn\'t Nell\'s', s: 'In Vesper Crane\'s own hand: "I wanted us to be safe. I wanted us to win. I never wanted her to leave. I have looked for her every day for thirty years."' },
    { t: 'The full-size Lantern', s: 'Scaled up, the Lantern needs both: the Halo Coil to hold the star and the Ember to light it. One without the other is just very expensive scrap.' },
    { t: 'Like weather', s: 'Power should be like weather. Nobody owns the rain. Nobody should own the light.' },
    { t: 'River, gear, star', s: 'The river is the Brightwater dam. The gear is the garage. The star is Observatory Hill. Build it on the hill, where the whole city can see.' },
    { t: 'The lamp', s: 'If they come for the Ember, I will take my secrets far away. But if anyone of mine ever finishes the Lantern: light the lamp in the garage window, and I will know.' },
    { t: 'Dot finds something', s: 'Hidden in the old console code, a message routine, thirty years old, waiting for one signal: the garage lamp. It sends one word to an address nobody knows. HOME.' },
    { t: 'From the Night Engineer', s: 'You lit the lamp. I watched it from across the river and I cried like a kettle. I\'m coming home. Save me a chair by the workbench.' },
    { t: 'The last page', s: 'The full Lantern, every line of it, drawn in two hands. The old writing says N.M. The new writing is yours. Signed together at the bottom: N.M. & family.' },
  ];

  // every way a run can end (kept in the endings book once seen)
  const ENDINGS = {
    cash0: { t: 'Bankrupt', s: 'The money ran out. The bailiffs took the lamps, the desks, even the kettle. Grandma\'s workbench is all that is left.', bad: 1 },
    cash100: { t: 'Swallowed Whole', s: 'Too much cash, too little sense. A giant company bought you up with your own money, and the Lantern went into a vault.', bad: 1 },
    team0: { t: 'Empty Desks', s: 'One by one, they all left. You built the company alone, and alone it fell over.', bad: 1 },
    team100: { t: 'Mutiny of Friends', s: 'Your team loved the work so much they voted to run it without you. They even threw you a nice party.', bad: 1 },
    tech0: { t: 'Held Together With Tape', s: 'Your products broke, then the next ones broke faster. "Marrow Lights" became a joke for "it won\'t last".', bad: 1 },
    tech100: { t: 'Stolen Genius', s: 'Your tech was so far ahead that someone simply stole all of it. By the time the lawyers finished, there was nothing left to fight for.', bad: 1 },
    hype0: { t: 'Forgotten', s: 'Nobody remembered your name. The sign over the door faded, and so did you.', bad: 1 },
    hype100: { t: 'The Bubble Pops', s: 'Everyone wanted a piece of you, until one bad week, when nobody did. The hype went up like a rocket and came down like one.', bad: 1 },
    backers0: { t: 'Loans Called In', s: 'Your backers lost faith and called in every loan the same morning. The company was sold off in pieces by lunchtime.', bad: 1 },
    backers100: { t: 'The Board Takes Over', s: 'Your investors were so sure of you they bought you out of your own company, and gave it to someone who would do as they were told.', bad: 1 },
    planet0: { t: 'Shut Down', s: 'The river turned a strange colour and the city turned on you. Inspector Okafor padlocked the gates herself.', bad: 1 },
    planet100: { t: 'The People\'s Choice', s: 'The city loved you so much they made you mayor. You were good at it, too. But the Lantern was never finished.', bad: 0 },
    soldEarly: { t: 'Sold Early', s: 'You took Halberd\'s money. You were rich by Friday. Within a month the shop on Canal Street was gone, and the lights of Brightwater stayed dim.', bad: 1 },
    crane: { t: 'Crane\'s Heir', s: 'You merged with Halberd and, a year later, Vesper Crane handed you the keys to everything. The city stayed dim. You got very good at telling yourself it was fine.', bad: 1 },
    meltdown: { t: 'Meltdown', s: 'The star in the jar was too much for the jar. Nobody was hurt, but the hill glowed for a month and the Lantern was finished, in the wrong way.', bad: 1 },
    king: { t: 'The Lantern King', s: 'The Lantern lit up Brightwater, and you owned every watt of it. The richest person in the country. Somewhere across the river, an old woman turned away from the window.', bad: 0 },
    dawn: { t: 'Dawn for Everyone', s: 'You switched on the Lantern and gave its power to the whole city. The Dimming ended in one bright night. Children who had never seen a whole street lit up ran out to look.', bad: 0 },
    walkaway: { t: 'The Long Walk Home', s: 'At the very last moment you handed the switch to Dot and walked home to the garage. You never said why. The Lantern lit, and nobody forgot who started it.', bad: 0 },
    'return': { t: 'Nell Comes Home', s: 'The lamp in the garage window lit for the first time in thirty years. Across the river, a light answered. The next morning, there was an old woman in your garage, crying, holding a kettle.', bad: 0, best: 1 },
  };
