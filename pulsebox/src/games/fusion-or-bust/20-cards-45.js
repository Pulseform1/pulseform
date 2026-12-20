  /* ---------- cards: era 4 (The Tower) and era 5 (The Reactor, with the finale) ---------- */

  // minor characters for the last two eras
  CHARS.envoy = { name: 'Envoy Tamsin Vell', role: 'Vallmora delegation', look: { skin: 4, hair: 'long', hairC: '#1a1410', shirt: '#2a6a8a', coat: '#e8e0c8', acc: 'scarf', age: 'adult' } };
  CHARS.minister = { name: 'Minister Tolle', role: 'Energy Minister of Kestria', look: { skin: 3, hair: 'short', hairC: '#2a2a2a', shirt: '#f4f0e6', coat: '#1f3a6a', acc: 'tie', age: 'old' } };
  CHARS.quill = { name: 'Mr. Quill', role: 'your board of directors', look: { skin: 1, hair: 'bald', hairC: '#9a9a9a', shirt: '#ffffff', coat: '#3a2a4a', acc: 'glasses', age: 'old' } };
  CHARS.moss = { name: 'Professor Moss', role: 'keeper of the Observatory', look: { skin: 5, hair: 'hat', hairC: '#e8e8e8', shirt: '#4a3a6a', coat: '#2a2440', acc: 'glasses', age: 'old' } };

  /* ===== ERA 4: THE TOWER ===== */
  CARDS.push(
  { id: 't_ribbon', era: 4, who: 'mayor', once: true,
    text: "The new Marrow Tower opens tomorrow! Can I cut the ribbon with giant scissors, live on TV?",
    yes: { label: 'Giant scissors!', fx: { hype: 8, cash: -5, planet: -3 }, note: 'The scissors were too heavy, so the mayor used a butter knife.' },
    no: { label: 'Quiet opening', fx: { team: 5, hype: -6 }, note: 'Your staff stroll in with coffee and love it.' } },

  { id: 't_lift', era: 4, who: 'worker',
    text: "The tower lifts shout 'Going up!' every single time. It's driving us mad. Can we turn the voice off?",
    yes: { label: 'Turn it off', fx: { team: 5, hype: -3, cash: -3 } },
    no: { label: 'Keep the voice', fx: { hype: 4, team: -5 }, note: 'Someone taped a sock over the speaker on floor 12.' } },

  { id: 't_window_cleaners', era: 4, who: 'worker',
    text: "The window cleaners want more pay. The wind up there nearly blew Barry away! Pay them, or buy a robot?",
    yes: { label: 'Pay them well', fx: { cash: -6, team: 5, planet: 2 } },
    no: { label: 'Buy a robot', fx: { tech: 4, cash: -3, team: -5 }, note: 'The robot cleans one window, over and over, forever.' } },

  { id: 't_rooftop_garden', era: 4, who: 'sol',
    text: "Your roof is wasted, darling. Let me plant a garden up there, with herbs and bees. Yes?",
    yes: { label: 'Plant the roof', fx: { planet: 7, team: 4, cash: -6 }, note: 'The bees now get paid, because Auntie Sol insisted.' },
    no: { label: 'We need the space', fx: { tech: 4, planet: -4, hype: -2 } } },

  { id: 't_board_seat', era: 4, who: 'quill',
    text: "I want my nephew to join the board that runs your company. He once nearly finished a crossword! Let him in?",
    yes: { label: 'Let him in', fx: { backers: 7, team: -4, tech: -3 }, note: 'He asks if fusion is the one with the fish.' },
    no: { label: 'No nephews', fx: { backers: -6, team: 3 } } },

  { id: 't_quarterly', era: 4, who: 'quill',
    text: "Time to tell investors how we did. The truth means our value dips a bit. Or we could... bend the numbers?",
    yes: { label: 'Tell the truth', fx: { backers: -5, team: 4, hype: -2 }, note: 'The dip is small, but the respect is big.' },
    no: { label: 'Bend the numbers', fx: { backers: 7, tech: -3, team: -6 }, note: 'Your money people give each other a worried look.' } },

  { id: 't_global_ads', era: 4, who: 'worker',
    text: "Marketing wants one giant ad in every country: a kid holding your lamp in the dark. It costs a fortune. Do it?",
    yes: { label: 'Make the ad', fx: { hype: 10, cash: -8, planet: -3 }, note: 'Three countries cried, and one asked what a lamp was.' },
    no: { label: 'Spend it on science', fx: { tech: 6, hype: -4, backers: -3 } } },

  { id: 't_lamp_villages', era: 4, who: 'envoy',
    text: "Villages in the hills of Vallmora have never had steady power. Will you send them ten thousand lamps, with no profit?",
    yes: { label: 'Send them cheap', fx: { planet: 7, hype: 5, cash: -8 }, note: 'Photos arrive of kids reading under your lamps, and Dot frames one.' },
    no: { label: 'Sell at full price', fx: { cash: 6, planet: -4, hype: -3 } } },

  { id: 't_halberd_price', era: 4, who: 'halberd',
    text: "Halberd just pushed Brightwater's power prices way up. Your tower's bill has doubled! Pay it, or run on your own lamps?",
    yes: { label: 'Pay the bill', fx: { cash: -8, backers: 3, planet: -3 }, note: 'The Halberd man smiles like a closing door.' },
    no: { label: 'Unplug from Halberd', fx: { tech: 5, cash: -3, team: -4, planet: 3 }, note: 'Floor 30 is lit by four hundred desk lamps, and it looks magical.' } },

  { id: 't_halberd_lobby', era: 4, who: 'halberd',
    text: "Halberd is pushing a new law to ban any power plant it doesn't like. Will you pay to fight it?",
    yes: { label: 'Fund the fight', fx: { cash: -8, backers: -3, planet: 5, hype: 4 } },
    no: { label: 'Stay out of it', fx: { cash: 3, planet: -5, team: -3 }, note: 'The law passes its first vote, and Juno writes a very angry article.' } },

  { id: 't_dot_cto', era: 4, who: 'dot', need: f => f.dot,
    text: "I'm your top tech boss now! Can I wear a blazer with a lightning bolt on it to the big meeting?",
    yes: { label: 'Lightning blazer', fx: { team: 5, hype: 4, backers: -4 }, note: 'Mr. Quill nearly faints, then asks where she got it.' },
    no: { label: 'Plain blazer', fx: { backers: 4, team: -3, hype: -2 } } },

  { id: 't_dot_burnout', era: 4, who: 'dot', need: f => f.dot,
    text: "I haven't slept since Tuesday, and it's Sunday. The Halo Coil maths is nearly done. One more week, then I'll rest?",
    yes: { label: 'One more week', fx: { tech: 8, team: -6 }, note: 'She finishes it, then sleeps under her desk for two days.' },
    no: { label: 'Go home and sleep', fx: { team: 6, tech: -5 }, note: 'She grumbles, then sleeps for eleven hours.' } },

  { id: 't_bram_tower', era: 4, who: 'bram', need: f => f.bram,
    text: "Forty floors and nowhere to fix things! Build me a workshop in the basement, or I'm going back to the lane.",
    yes: { label: 'Build the workshop', fx: { cash: -5, tech: 5, team: 4 }, note: 'It smells of oil and toast, and interns queue to learn from him.' },
    no: { label: 'No workshop, sorry', fx: { team: -5, cash: 3 }, note: 'Bram leaves a spanner on your desk, like a warning.' } },

  { id: 't_sol_truck_world', era: 4, who: 'sol',
    text: "A big company wants my dumpling trucks in fifty cities, running on your lamps! Team up with me, darling?",
    yes: { label: 'Team up with Sol', fx: { hype: 6, cash: -4, planet: 3 }, note: 'Your face is on dumpling wrappers worldwide, and you look hungry.' },
    no: { label: 'Stay focused', fx: { tech: 4, team: -3, hype: -3 } } },

  { id: 't_pem_jetpack', era: 4, who: 'pem',
    text: "I built a jetpack that runs on your batteries! It goes up. Sometimes sideways. Can I show it to the investors?",
    yes: { label: 'Fly, Pemberton!', fx: { hype: 8, backers: -5, tech: 3 }, note: 'He lands in the fountain, and the investors cheer.' },
    no: { label: 'Keep it indoors', fx: { backers: 3, team: -3, hype: -2 } } },

  { id: 't_pem_cat', era: 4, who: 'pem',
    text: "I built a cat translator! So far, every cat says it wants better chairs. Should we sell it?",
    yes: { label: 'Sell it', fx: { cash: 6, hype: 4, tech: -4 }, note: 'Cats everywhere demand better chairs, and your phone lines melt.' },
    no: { label: "The world isn't ready", fx: { tech: 3, team: -2, cash: -3 } } },

  { id: 't_ash_bonds', era: 4, who: 'ash',
    text: "Ordinary families could lend you money, and you'd pay them back with extra. It's their savings, so be careful. Do it?",
    yes: { label: 'Borrow from families', fx: { cash: 9, backers: 5, tech: 3, hype: -4 }, note: 'Ten thousand families now own a little bit of your future.' },
    no: { label: 'Not their savings', fx: { backers: -4, planet: 3, cash: -3 } } },

  { id: 't_ash_warning', era: 4, who: 'ash',
    text: "I've been your banker since the garage, so I'll be plain: you're spending more than you earn. Will you cut back?",
    yes: { label: 'Cut the spending', fx: { cash: 7, team: -5, tech: -3 }, note: 'The free smoothie bar closes, and floor 9 is very sad.' },
    no: { label: 'Keep growing', fx: { hype: 4, cash: -6, backers: -3 } } },

  { id: 't_okafor_tower', era: 4, who: 'okafor', need: f => f.okafor,
    text: "I'm now the country's top safety inspector, and I'm checking your reactor plans next. Will you show me everything?",
    yes: { label: 'Show every file', fx: { tech: -4, backers: 5, planet: 4 }, note: 'She reads every page, even the tiny notes at the bottom, twice.' },
    no: { label: 'Only what is needed', fx: { tech: 4, backers: -4, planet: -3 } } },

  { id: 't_okafor_new', era: 4, who: 'okafor', need: f => !f.okafor,
    text: "I'm the country's safety inspector. Your reactor plans are on my desk, and I have two hundred questions. Will you answer them?",
    yes: { label: 'Answer all 200', fx: { tech: -5, backers: 5, team: -3 } },
    no: { label: 'Send the lawyers', fx: { cash: -5, backers: -3, tech: 4 }, note: 'The lawyers answer three questions and get forty new ones.' } },

  { id: 't_juno_returns', era: 4, who: 'juno', need: f => f.juno,
    text: "I'm writing the big story: Halberd, the cannery fire, the Dimming. Will you speak to me with your real name?",
    yes: { label: 'Yes, name me', fx: { hype: 8, backers: -6, planet: 4 }, note: 'Juno hugs you, then remembers to be serious and shakes your hand.' },
    no: { label: 'Not yet', fx: { backers: 4, hype: -4, team: -2 } } },

  { id: 't_juno_new', era: 4, who: 'juno', need: f => !f.juno,
    text: "I'm Juno, from the Brightwater Bugle. People say you're the next Halberd. Prove them wrong: one honest interview, no helpers?",
    yes: { label: 'Just you and me', fx: { hype: 6, backers: -4, tech: -3 } },
    no: { label: 'Bring my helpers', fx: { backers: 4, hype: -5 }, note: "The article calls you careful, and it isn't a compliment." } },

  { id: 't_gus_tower', era: 4, who: 'gus', need: f => f.gus,
    text: "I took the lift to floor 40! You can see the old cannery from here. Nell would have laughed. Show me around?",
    yes: { label: 'Give Gus a tour', fx: { team: 4, cash: -3, tech: -2 }, note: "He tells every intern about Night 41, and they listen like it's a legend." },
    no: { label: 'Sorry, a meeting', fx: { backers: 3, team: -4 } } },

  { id: 't_kid_fan', era: 4, who: 'kid',
    text: "My class voted you the person we most want to be. You beat a footballer and a dinosaur! Will you visit our school?",
    yes: { label: 'Visit the school', fx: { hype: 5, planet: 3, backers: -3 }, note: "One kid asks if you're rich, and another asks if you have a dog." },
    no: { label: 'Send a video', fx: { hype: -3, cash: 2, team: -2 } } },

  { id: 't_kid_science', era: 4, who: 'kid',
    text: "I built a wind turbine from yoghurt pots, and it lights one bulb! My teacher says it's rubbish. Is it?",
    yes: { label: 'Give her a prize', fx: { cash: -4, hype: 4, planet: 4 }, note: 'The Yoghurt Pot Prize becomes a national science award.' },
    no: { label: 'Give honest tips', fx: { tech: 3, hype: -3, team: -2 }, note: 'She takes notes and builds a better one, out of spite.' } },

  { id: 't_spy_intern', era: 4, who: 'worker',
    text: "The new intern tried to fax our Halo Coil plans to Halberd. With a cover note! Fire them, or feed them fake plans?",
    yes: { label: 'Fire them', fx: { tech: 4, team: -3, hype: -2 } },
    no: { label: 'Feed them fake plans', fx: { tech: 6, backers: -3, team: -3 }, note: 'Halberd builds a coil from the fake plans, and it plays music badly.' } },

  { id: 't_poach', era: 4, who: 'halberd',
    text: "We've offered your top twelve engineers double pay and a free car each. Will you match it, or trust them to stay?",
    yes: { label: 'Match the offer', fx: { cash: -9, team: 5 }, note: 'They stay, and one still takes the free car.' },
    no: { label: 'Trust them', fx: { team: -6, tech: -4, cash: 3 }, note: 'Nine stay, and three leave you a sorry cake.' } },

  { id: 't_halberd_snub', era: 4, who: 'halberd', need: f => f.halberdSnub, once: true,
    text: "You laughed at our offer once. Mr. Crane remembers. Now nobody will sell you cable for a year. Make your own, or say sorry?",
    yes: { label: 'Make our own cable', fx: { tech: 6, cash: -7, planet: -3 } },
    no: { label: 'Say sorry, sort of', fx: { backers: 4, hype: -5, team: -3 }, note: 'Saying sorry tastes like a lemon.' } },

  { id: 't_office_pets', era: 4, who: 'worker',
    text: "Can we bring dogs to work? Floor 18 already has one. And a goose. Nobody knows whose goose it is.",
    yes: { label: 'Pets allowed', fx: { team: 6, tech: -3, planet: 2, backers: -3 }, note: "The goose becomes Head of Security, and it's very good at it." },
    no: { label: 'No pets', fx: { team: -4, tech: 3 } } },

  { id: 't_four_day', era: 4, who: 'worker',
    text: "The team wants to work four days a week instead of five, to stay fresh. Investors won't love it. Try it?",
    yes: { label: 'Try a 4-day week', fx: { team: 8, backers: -5, cash: -3, planet: 3 } },
    no: { label: 'Keep five days', fx: { backers: 4, team: -5, tech: 2 } } },

  { id: 't_hack_contest', era: 4, who: 'dot',
    text: "Let's pay hackers to try to break into our computers. Whatever they find, we fix. Shall we run the contest?",
    yes: { label: 'Run the contest', fx: { tech: 6, cash: -5, hype: 3 }, note: 'A grandmother from Ostrand finds three bugs and wants biscuits as her prize.' },
    no: { label: 'Too risky', fx: { tech: -4, cash: 3 } } },

  { id: 't_ai_assist', era: 4, who: 'worker',
    text: "A computer could write all our customer emails. It's fast, but last week it promised a man a free reactor. Use it?",
    yes: { label: 'Let it write', fx: { cash: 5, planet: -3, hype: -4 }, note: 'Three more people get promised free reactors.' },
    no: { label: 'People answer people', fx: { team: 4, cash: -5 } } },

  { id: 't_satellite_ad', era: 4, who: 'pem',
    text: "Let's spell MARROW in the night sky with a thousand glowing balloons! Unless it's windy. Launch them?",
    yes: { label: 'Launch the balloons', fx: { hype: 9, planet: -6, cash: -4 }, note: "It spells MRAROW, people think it's a cat, and it goes viral anyway." },
    no: { label: 'Think of the birds', fx: { planet: 3, hype: -3 } } },

  { id: 't_kestria_grid', era: 4, who: 'minister',
    text: "Kestria's power network is very old. We'll pay you well to rebuild it, but our inspectors will watch your every move. Deal?",
    yes: { label: 'Take the deal', fx: { cash: 10, planet: 4, team: -5, tech: -3 }, set: 'worldDeal', note: 'Kestrian inspectors move into floor 22 with their own kettle.' },
    no: { label: 'Too many strings', fx: { backers: -5, team: 3 } } },

  { id: 't_ostrand_ban', era: 4, who: 'buyer',
    text: "Ostrand has banned our lamps! Halberd's friends there say they're unsafe. They aren't. Fight it in court, or give up on Ostrand?",
    yes: { label: 'Fight in court', fx: { cash: -7, backers: 3, hype: 4 } },
    no: { label: 'Leave Ostrand', fx: { cash: -3, hype: -4, planet: -2 }, note: 'Ostrand kids now sneak your lamps home in cereal boxes.' } },

  { id: 't_vallmora_flood', era: 4, who: 'envoy',
    text: "Floods in Vallmora! Six towns have no power. Your engineers could fly out tonight with batteries, but it's dangerous. Send them?",
    yes: { label: 'Send the team', fx: { planet: 8, team: -4, cash: -6, hype: 3 }, note: 'Six towns light up, and your engineers come home as soggy heroes.' },
    no: { label: 'Send money only', fx: { cash: -4, team: 2, hype: -3 } } },

  { id: 't_pell_islands', era: 4, who: 'buyer',
    text: "The Pell Islands want your batteries to replace their smelly diesel ships. But they need them in six weeks, not six months!",
    yes: { label: 'Rush the order', fx: { cash: 7, planet: 5, team: -6, tech: -3 } },
    no: { label: 'Take six months', fx: { tech: 4, cash: -3, hype: -3 } } },

  { id: 't_university', era: 4, who: 'worker',
    text: "Brightwater University will name a building after you if you pay. Or you could pay for fifty Tinker Lane kids to study there.",
    yes: { label: 'Help fifty kids', fx: { tech: 4, planet: 4, hype: -3, cash: -5 }, note: 'One of them is the yoghurt pot girl, of course.' },
    no: { label: 'Name on a building', fx: { hype: 6, backers: 3, cash: -6, team: -2 } } },

  { id: 't_documentary', era: 4, who: 'worker',
    text: "A film crew wants to follow you for a whole year, with cameras in every meeting. Even the awkward ones. Say yes?",
    yes: { label: 'Roll cameras', fx: { hype: 8, team: -5, tech: -3 }, note: 'The most popular episode is just you losing your keys.' },
    no: { label: 'No cameras', fx: { team: 4, hype: -4 } } },

  { id: 't_robot_mascot', era: 4, who: 'pem',
    text: "Meet Sparky, my robot mascot! He waves, he dances, he sometimes sets off the fire alarm. Can he stay?",
    yes: { label: 'Hire Sparky', fx: { team: 4, hype: 4, backers: -3, cash: -3 }, note: 'Sparky sets off the alarm on day one, so everyone eats lunch outside.' },
    no: { label: 'Unplug Sparky', fx: { backers: 3, team: -3 } } },

  { id: 't_tower_heat', era: 4, who: 'worker',
    text: "The glass tower bakes us in summer. Cover the sunny side with solar panels and blinds, or just blast the air-con?",
    yes: { label: 'Panels and blinds', fx: { planet: 6, cash: -7, tech: 3 } },
    no: { label: 'Blast the air-con', fx: { team: 4, planet: -6, cash: -3 } } },

  { id: 't_data_center', era: 4, who: 'dot',
    text: "Our computers run too hot. We could move them to cold, cheap Duskmere. But then I can't hug them. Move them?",
    yes: { label: 'Move to Duskmere', fx: { planet: 5, cash: 4, team: -4, tech: -3 } },
    no: { label: 'Keep them close', fx: { tech: 4, cash: -5, planet: -3 }, note: 'Dot hugs a warm computer and is happy.' } },

  { id: 't_rival_copy', era: 4, who: 'buyer',
    text: "A company in Kestria sells fake copies of your lamp. They're cheaper and they explode a little. Sue them, or make yours cheaper?",
    yes: { label: 'Sue the copycats', fx: { cash: -6, planet: 3, backers: 3 } },
    no: { label: 'Make ours cheaper', fx: { cash: -4, hype: 4, team: -3 }, note: 'Yours get cheaper than the fakes, and the fakes disappear.' } },

  { id: 't_strike_threat', era: 4, who: 'worker', need: f => f.union,
    text: "The factory union wants one worker on the board that runs the company. You did say we're all in this together!",
    yes: { label: 'Give them a seat', fx: { team: 8, backers: -6, hype: 2 }, note: 'The worker asks the best question of the whole meeting.' },
    no: { label: 'Not on the board', fx: { backers: 4, team: -7 } } },

  { id: 't_worker_council', era: 4, who: 'worker', need: f => !f.union,
    text: "Some of us want to start a union, so the bosses of a big company never forget the workers. Will you support it?",
    yes: { label: 'Support it', fx: { team: 7, backers: -5, cash: -3 } },
    no: { label: "Please don't", fx: { backers: 4, team: -6, hype: -3 }, note: "The news gets out, and it's not a good headline." } },

  { id: 't_ipo_fair', era: 4, who: 'buyer', need: f => f.ipoFair,
    text: "I bought a little piece of your company because you kept the price fair. I've done well! Will you take my thank-you pie?",
    yes: { label: 'Eat the pie', fx: { team: 4, hype: 3, tech: -2 }, note: "It's a very good pie, and you share it with floor 40." },
    no: { label: "Can't accept gifts", fx: { backers: 3, hype: -3 }, note: 'The rule-checkers are happy, but the pie is sad.' } },

  { id: 't_share_buyback', era: 4, who: 'quill',
    text: "Let's use spare cash to buy back our own shares. Our value goes up and the board is happy. Research gets less, though.",
    yes: { label: 'Buy back shares', fx: { backers: 8, cash: -6, tech: -4 } },
    no: { label: 'Fund research', fx: { tech: 6, backers: -5, planet: 3 } } },

  { id: 't_board_coup', era: 4, who: 'quill',
    text: "Some of the board want a grey-haired 'proper boss' to replace you. Win them over, or let them try?",
    yes: { label: 'Win them over', fx: { backers: 6, cash: -5, tech: -3 }, note: 'Seven dinners and eleven golf games later, you win.' },
    no: { label: 'Let them try', fx: { backers: -7, team: 5, hype: 3 }, note: "Your staff say they'll leave if you go, so the board backs down." } },

  { id: 't_charity_gala', era: 4, who: 'mayor',
    text: "The Brightwater Gala! Buy a table and sit with three ministers and a duke. Or give the money to the food bank?",
    yes: { label: 'Buy a table', fx: { backers: 6, cash: -6, planet: -3 }, note: 'The duke talks about his moat for two hours.' },
    no: { label: 'Fund the food bank', fx: { planet: 5, backers: -4, hype: 2 } } },

  { id: 't_mayor_election', era: 4, who: 'mayor',
    text: "Election year! Say you support me, and I'll make sure the Observatory Hill land is free for your reactor. Deal?",
    yes: { label: 'Support the mayor', fx: { backers: 5, hype: -4, planet: -3 }, note: 'You get the land, and a lot of angry letters.' },
    no: { label: 'Stay neutral', fx: { team: 3, backers: -4 }, note: 'The mayor smiles very hard, but not with her eyes.' } },

  { id: 't_blackout_report', era: 4, who: 'juno',
    text: "I've got Halberd's repair reports. They could have fixed the city's power years ago, and didn't! Can your engineers check them?",
    yes: { label: 'Check the reports', fx: { tech: -3, hype: 6, backers: -5 }, note: 'Your engineers go pale, because the reports are real.' },
    no: { label: 'Too dangerous', fx: { backers: 3, planet: -4, team: -2 } } },

  { id: 't_stranger_streetlight', era: 4, who: 'stranger',
    text: "Your car park lights flicker. I could fix them tonight, for free. I like fixing lights. Shall I?",
    yes: { label: 'Yes, please', fx: { tech: 3, planet: 3, backers: -3 }, set: 'nightSeen', note: "By morning every light works, and a spanner like Bram's is left behind." },
    no: { label: 'Use our own crew', fx: { cash: -4, backers: 3 }, note: 'The stranger tips their hat and walks off toward the river.' } },

  { id: 't_heatwave', era: 4, who: 'worker',
    text: "Heatwave! The city's power is wobbling. Should we lend our backup batteries to the old people's homes? We'd run short ourselves.",
    yes: { label: 'Share the batteries', fx: { planet: 7, team: 3, tech: -4, cash: -3 }, note: 'The homes stay cool while floor 40 sweats, and nobody minds.' },
    no: { label: 'Keep the tower safe', fx: { tech: 3, hype: -6, planet: -3 } } },

  { id: 't_flying_taxi', era: 4, who: 'ravi', need: f => !f.raviFriend && !f.raviFoe,
    text: "Ravi here! I'm building flying taxis and I need lots of your batteries. Cheap price for a mate?",
    yes: { label: "Mates' rates", fx: { hype: 5, cash: -5, planet: -3 }, note: "A flying taxi lands on your roof, and it's mostly a shed with a fan." },
    no: { label: 'Full price, Ravi', fx: { cash: 5, hype: -3, team: -2 } } },

  { id: 't_research_open', era: 4, who: 'dot',
    text: "We invented a better battery! Keep the recipe secret and charge others to use it, or share it free with the world?",
    yes: { label: 'Share it free', fx: { planet: 8, hype: 5, backers: -7, cash: -3 }, note: 'Scientists in nine countries say thanks, but the board frowns.' },
    no: { label: 'Keep it ours', fx: { cash: 7, backers: 5, planet: -4, hype: -2 } } },

  { id: 't_mine_deal', era: 4, who: 'buyer',
    text: "We sell the rare metal your batteries need. Super cheap! Just don't ask about the mine. It's a very big hole.",
    yes: { label: 'Buy it cheap', fx: { cash: 7, planet: -8, hype: -3 } },
    no: { label: 'Find a clean source', fx: { cash: -6, planet: 5, tech: -2 } } },

  { id: 't_recycling', era: 4, who: 'kid',
    text: "My school collected four thousand old lamps! Can you recycle them? We made a sign that says PLEASE.",
    yes: { label: 'Recycle them all', fx: { planet: 7, cash: -6, hype: 3 } },
    no: { label: 'Send a thank-you card', fx: { hype: -4, cash: 2 }, note: 'The kids put your card on the pile of lamps, and it looks sad.' } },

  { id: 't_tax_haven', era: 4, who: 'quill',
    text: "Let's pretend our company lives on the sunny islands of Corvo, so we pay no taxes. It's just a little fib with a palm tree.",
    yes: { label: 'Move to Corvo', fx: { cash: 9, hype: -6, planet: -3 }, note: 'Brightwater finds out, and Auntie Sol ignores you for a week.' },
    no: { label: 'Pay our taxes', fx: { cash: -5, hype: 3, backers: -3 } } },

  { id: 't_interns_rocket', era: 4, who: 'worker',
    text: "The interns built a rocket for the summer fair. It's 'very safe'. It's also aimed at Halberd's billboard. Launch it?",
    yes: { label: 'Launch it (safely)', fx: { hype: 6, team: 4, backers: -5, planet: -2 }, note: 'Confetti hits the billboard, and Halberd sends a lawyer and a fruit basket.' },
    no: { label: 'Aim at the sky', fx: { team: -2, tech: 3, hype: 2 } } },

  { id: 't_ceo_book', era: 4, who: 'worker',
    text: "A publisher will pay well for your life story. But you'd have to write about Grandma Nell. Will you?",
    yes: { label: 'Write it', fx: { cash: 6, hype: 5, tech: -4 }, note: 'You write about the garage lamp, then sit very still for a while.' },
    no: { label: 'Keep it private', fx: { team: 3, hype: -3, cash: -2 } } },

  { id: 't_reactor_site', era: 4, who: 'dot',
    text: "Where do we build the big Lantern? A cheap field far away in Ostrand, or right here in Brightwater?",
    yes: { label: 'Here in Brightwater', fx: { hype: 5, planet: 3, cash: -7 } },
    no: { label: 'Cheap and far', fx: { cash: 6, hype: -5, planet: -3 }, note: 'Dot stares at you until you change your mind, which costs extra.' } },

  { id: 't_union_kestria', era: 4, who: 'minister', need: f => f.worldDeal, once: true,
    text: "Our president wants the Lantern built in Kestria first, not Brightwater. We'll pay double. Will you?",
    yes: { label: 'Kestria first', fx: { cash: 10, backers: 5, hype: -6, team: -5 }, note: 'Brightwater feels betrayed, and Dot locks herself in the server room.' },
    no: { label: 'Brightwater first', fx: { backers: -5, hype: 5, team: 4 }, note: 'The minister sighs and says, "Loyal, just like she was."' } },

  { id: 't_ash_board', era: 4, who: 'ash',
    text: "My bank wants me to leave your board. I'd stay if you asked, but it might cost me my job. Should I stay?",
    yes: { label: 'Please stay', fx: { backers: 5, team: 3, cash: -5 }, note: 'She stays, and brings her own biscuits to every meeting.' },
    no: { label: 'Let her go kindly', fx: { backers: -6, cash: 3 }, note: 'She hugs you at the door: "Call me when you light it."' } },

  { id: 't_flag_day', era: 4, who: 'minister',
    text: "The President of Kestria wants a photo with you. It will annoy Ostrand a lot, which is partly the point. Smile?",
    yes: { label: 'Take the photo', fx: { backers: 5, hype: 4, planet: -3, team: -2 } },
    no: { label: 'Stay out of politics', fx: { backers: -4, team: 3 } } },

  { id: 't_noise', era: 4, who: 'buyer',
    text: "Your helipad is so loud my parrot now says 'chop-chop-chop'. It used to say 'hello darling'. Please make it stop!",
    yes: { label: 'Close the helipad', fx: { planet: 5, backers: -4, team: 2 }, note: 'Six weeks later the parrot says "hello darling" again.' },
    no: { label: 'Buy her earmuffs', fx: { cash: -3, hype: -4, planet: -3 } } },

  { id: 't_space_power', era: 4, who: 'pem',
    text: "Giant mirrors in space that beam power down to Earth! I've only drawn it on a napkin. A big napkin. Fund it?",
    yes: { label: 'Fund the napkin', fx: { tech: 5, cash: -8, planet: 4 }, note: 'Seven months later, the napkin is a real, mostly working model.' },
    no: { label: 'Stay on Earth', fx: { backers: 3, team: -2, tech: -2 } } },

  { id: 't_halberd_ad', era: 4, who: 'halberd',
    text: "We're running scary ads saying fusion is dangerous, with spooky music and a crying owl. Will you fight back, or stay quiet?",
    yes: { label: 'Fight back with ads', fx: { hype: 6, cash: -8, backers: -2 } },
    no: { label: 'Let the work speak', fx: { hype: -6, tech: 4, team: 2 }, note: 'The crying owl becomes a joke online, mostly about Halberd.' } },
  );

  /* era 4: Vesper Crane in person, old friends, the notebook pages */
  CARDS.push(
  { id: 't_crane_first', era: 4, who: 'crane', once: true, need: f => !f.craneMet,
    text: "So you're Nell's grandchild. You have her stubborn streak. Tell me, how is the old garage?",
    yes: { label: 'Talk about the garage', fx: { team: 3, backers: -4 }, set: 'craneMet', note: 'His face changes when you mention the lamp in the window.' },
    no: { label: 'None of your business', fx: { hype: 4, backers: -3, team: 2 }, set: 'craneMet', note: '"Quite right," he says, and suddenly looks very old.' } },

  { id: 't_crane_again', era: 4, who: 'crane', once: true, need: f => f.craneMet,
    text: "We meet again. You've done better than I did at your age. That isn't a threat. Shall we shake hands?",
    yes: { label: 'Shake his hand', fx: { backers: 5, team: -4, hype: -2 }, note: 'His hand is cold, and he holds on a moment too long.' },
    no: { label: 'Keep your distance', fx: { team: 4, backers: -4 } } },

  { id: 't_crane_garage', era: 4, who: 'bram', once: true, need: f => f.craneMet,
    text: "That Crane fellow stood outside your garage last night, staring at the dead lamp for an hour. Go and talk to him?",
    yes: { label: 'Go talk to him', fx: { team: -3, backers: 4, hype: -2 }, note: "He's gone, leaving only footprints in the frost." },
    no: { label: 'Change the locks', fx: { cash: -3, team: 3, tech: 2 } } },

  { id: 't_crane_cold', era: 4, who: 'crane',
    text: "I own the power lines, the cables, even the judges' golf club. You own a lamp. Shall we be sensible, or brave?",
    yes: { label: "We'll be brave", fx: { hype: 6, backers: -6, planet: 3 } },
    no: { label: "Let's be sensible", fx: { backers: 6, hype: -5, team: -3 }, note: '"She always chose brave," he says, "and I always chose sensible."' } },

  { id: 't_crane_lunch', era: 4, who: 'crane', once: true,
    text: "Lunch, just us two. No lawyers, no cameras. I have something to tell you that I've never said out loud. Will you come?",
    yes: { label: 'Go to lunch', fx: { backers: 3, team: -3 }, call: 't_crane_lunch_back', note: 'Dot makes you wear a hidden microphone.' },
    no: { label: 'Not alone with you', fx: { team: 3, backers: -4 }, note: '"Of course," he says quietly.' } },

  { id: 't_crane_lunch_back', era: 4, who: 'crane', back: true, once: true,
    text: "At lunch, a folded page falls from Crane's coat. It's in his handwriting, and he hasn't noticed. Read it, or give it to Juno?",
    yes: { label: 'Read and return it', fx: { team: 3, backers: -3, hype: -2 }, page: 17, note: 'He sees you read it, takes it back, and says nothing.' },
    no: { label: 'Give it to Juno', fx: { hype: 7, backers: -6, team: -3 }, page: 17, note: 'The page is on every front page, and Crane cancels three meetings.' } },

  { id: 't_juno_diary', era: 4, who: 'juno', once: true, need: f => f.juno,
    text: "A Halberd cleaner found this in a shredder bag. It's in Crane's handwriting, and it's sad. Do you want to read it?",
    yes: { label: 'Read it', fx: { team: -3, hype: 3, backers: -3 }, page: 17, note: 'You read it twice, and Juno decides not to print it.' },
    no: { label: "It's private", fx: { team: 3, hype: -3 } } },

  { id: 't_auction', era: 4, who: 'gus', once: true,
    text: "Old junk from the cannery is up for sale, like a rusty magnet stamped M&C. Halberd wants it too. Shall I bid for you?",
    yes: { label: 'Win it, any price', fx: { cash: -8, tech: 4, backers: -2 }, page: 18, note: 'Rolled up inside the magnet is a page: the full-size Lantern.' },
    no: { label: 'Let Halberd have it', fx: { cash: 3, tech: -3, team: -3 }, note: 'Halberd melts it down, and Gus goes very quiet.' } },

  { id: 't_pem_scale', era: 4, who: 'pem', once: true,
    text: "Let me build a small working Lantern model in the lobby! Safe-ish! It will prove the design to the board. Can I?",
    yes: { label: 'Build the model', fx: { cash: -6, tech: 4 }, call: 't_pem_scale_back', note: 'Pemberton moves into the lobby with a sleeping bag and nine toolboxes.' },
    no: { label: 'Not in the lobby', fx: { tech: -3, team: -3, backers: 3 } } },

  { id: 't_pem_scale_back', era: 4, who: 'pem', back: true, once: true,
    text: "The model is finished. Everyone crowds into the lobby. Pemberton whispers 'please' and flips the switch.",
    res: { on: 'tech', base: .5,
      win: { text: "It hums with a tiny, steady ring of light, and Pemberton finds Nell's full-size design in his old notes.", fx: { tech: 7, backers: 5, hype: 4 }, page: 18 },
      lose: { text: "It squeals and fills the lobby with pink smoke, so it's back to the drawing board.", fx: { backers: -6, planet: -3, tech: 3 } } } },

  { id: 't_ash_box', era: 4, who: 'ash', once: true,
    text: "Our bank has a box rented by N. Marrow. Someone has paid for it in cash for thirty years. You're family. Open it?",
    yes: { label: 'Open the box', fx: { team: 3, cash: -4, backers: -2 }, page: 19, note: 'Inside is one page and a pressed flower from Observatory Hill.' },
    no: { label: 'Leave it sealed', fx: { backers: 4, team: -3 }, note: 'Next year the cash rent arrives again, slightly damp.' } },

  { id: 't_summit', era: 4, who: 'envoy', once: true,
    text: "Forty countries are meeting in Vallmora to talk about power. Will you give a speech? Halberd speaks right before you.",
    yes: { label: 'Write a big speech', fx: { cash: -4, team: -3, hype: 3 }, call: 't_summit_back', note: 'You write nine drafts, and Dot fixes the jokes.' },
    no: { label: 'Stay home and build', fx: { tech: 5, hype: -4, backers: -3 } } },

  { id: 't_summit_back', era: 4, who: 'envoy', back: true, once: true,
    text: "Halberd's speech gets polite claps. Now it's your turn: forty countries, a thousand cameras, and a shaky glass of water.",
    res: { on: 'hype', base: .5,
      win: { text: 'They stand and cheer, and an old interpreter hands you a page your grandmother left here long ago.', fx: { backers: 7, hype: 5, planet: 4 }, page: 19 },
      lose: { text: "You spill the water and call it the 'sumpit', and Halberd's man laughs into a napkin.", fx: { hype: -6, backers: -5 } } } },

  { id: 't_kestria_hospitals', era: 4, who: 'minister', once: true,
    text: "Kestria's hospitals lose power every winter. Will you help? It won't be cheap or easy, but every nurse will thank you.",
    yes: { label: 'Power the hospitals', fx: { cash: -7, team: -3, planet: 4 }, set: 'worldDeal', call: 't_kestria_hospitals_back', note: 'Your engineers pack warm socks and fly east.' },
    no: { label: 'Not our country', fx: { backers: 3, hype: -4, planet: -3 } } },

  { id: 't_kestria_hospitals_back', era: 4, who: 'minister', back: true, once: true,
    text: "Midwinter. The worst storm in fifty years hits Kestria, and every hospital switches to your power at once.",
    res: { on: 'tech', base: .5,
      win: { text: 'Not one light flickers, and the minister pins a medal on Dot, who pretends not to cry.', fx: { planet: 8, backers: 6, hype: 5 } },
      lose: { text: 'Two wards go dark for an hour, and though nobody is hurt, the papers are furious.', fx: { backers: -7, hype: -6, cash: -4 } } } },

  { id: 't_ravi_friend', era: 4, who: 'ravi', once: true, need: f => f.raviFriend,
    text: "Old friend, I'm in trouble. My flying taxi company is sinking! Will you launch with me? My charm, your tech.",
    yes: { label: 'Help Ravi', fx: { cash: -6, team: -2, hype: 3 }, call: 't_ravi_friend_back' },
    no: { label: "Can't this time", fx: { team: -3, cash: 3 }, note: 'Ravi says he understands, but his sunglasses hide his eyes.' } },

  { id: 't_ravi_friend_back', era: 4, who: 'ravi', back: true, once: true,
    text: "Launch day! Your batteries, Ravi's taxis. A hundred reporters watch the first one lift off over the river.",
    res: { on: 'hype', base: .55,
      win: { text: 'It flies perfectly, and Ravi hugs you and whispers that he knows where Halberd hides its secrets.', fx: { hype: 7, cash: 5, backers: 4 }, set: 'emberClue' },
      lose: { text: 'It flies straight into a pigeon convention, with your logo on the wreck.', fx: { hype: -6, backers: -5, planet: -3 } } } },

  { id: 't_ravi_foe', era: 4, who: 'ravi', once: true, need: f => f.raviFoe,
    text: "I've bought every house on Tinker Lane except your garage. Sell it to me, or I'll build a noisy car park round it!",
    yes: { label: 'Fight for the garage', fx: { cash: -6, backers: -3, team: 3 }, call: 't_ravi_foe_back', note: 'The neighbours start a petition, and Auntie Sol signs it nine times.' },
    no: { label: 'Offer a truce', fx: { backers: 3, team: -5, hype: -3 }, note: 'Ravi takes the truce, and keeps the houses.' } },

  { id: 't_ravi_foe_back', era: 4, who: 'ravi', back: true, once: true,
    text: "Court day. Your lawyers against Ravi's, with half of Tinker Lane in the seats waving banners.",
    res: { on: 'backers', base: .5,
      win: { text: 'The judge says Tinker Lane must be protected, so Ravi has to sell the houses back cheap.', fx: { team: 7, hype: 5, planet: 4 } },
      lose: { text: 'Ravi keeps the houses, and your garage now sits next to a smelly car park.', fx: { team: -6, planet: -5, hype: -3 } } } },

  { id: 't_stranger_page', era: 4, who: 'stranger', once: true,
    text: "A parcel for you. No, I won't say who from. It has waited thirty years. Open it now, or call security?",
    yes: { label: 'Open it now', fx: { team: -3, backers: -3, tech: 3 }, page: 20, set: ['emberClue', 'nightSeen'], note: 'River, gear, star, and now you know where they are.' },
    no: { label: 'Call security', fx: { backers: 3, team: -3 }, note: 'Security finds an empty hallway and one wet footprint.' } },

  { id: 't_gus_symbols', era: 4, who: 'gus', once: true, need: f => f.gus,
    text: "Nell drew a wave, a cog and a star on her lunch box. She said, 'That's where the treasure is.' Want to hear more?",
    yes: { label: 'Tell me everything', fx: { team: 3, cash: -3, tech: 3 }, set: 'emberClue', note: 'Gus talks till midnight while you fill eleven pages of notes.' },
    no: { label: 'Later, Gus', fx: { backers: 3, team: -4 }, note: 'Gus nods and mutters, "Later is a liar."' } },

  { id: 't_bram_gear', era: 4, who: 'bram', once: true, need: f => f.bram && !f.gus,
    text: "The lock on Nell's workbench is shaped like a gear. Never found the key. I reckon it's somewhere wet. Want to look?",
    yes: { label: 'Somewhere wet?', fx: { team: 4, tech: 3, cash: -3 }, set: 'emberClue', note: '"The river, maybe," says Bram, "she loved the old dam."' },
    no: { label: 'Leave it locked', fx: { backers: 3, team: -3, tech: -2 } } },

  { id: 't_lamp_memory', era: 4, who: 'dot', once: true, need: f => f.lamp0,
    text: "Remember when the old window lamp flickered, just once? Maybe it's not broken. Maybe it's wired to something. Shall we check?",
    yes: { label: 'Trace the wires', fx: { tech: 5, team: 3, cash: -5 }, note: 'The wire runs under the floor and stops at the workbench.' },
    no: { label: "It's just a lamp", fx: { backers: 3, tech: -3 } } },
  );

  /* era 4: crises and gambles */
  CARDS.push(
  { id: 't_cx_dark1', era: 4, who: 'mayor', crisis: true, once: true,
    text: "The power is out across all of Brightwater, even the hospital! Halberd says it'll take a week. What do we save first?",
    yes: { label: 'Power the hospital', fx: { tech: -5, cash: -5, planet: 6 }, next: 't_cx_dark2', note: 'Your trucks race across the city with batteries.' },
    no: { label: 'Protect the tower', fx: { tech: 3, hype: -7, team: -3 }, next: 't_cx_dark2', note: 'Your tower glows alone over a dark city, and it looks bad.' } },

  { id: 't_cx_dark2', era: 4, who: 'halberd', crisis: true, back: true,
    text: "Halberd is on TV saying your experiments broke the power. It's a lie, but people are scared. Show the proof, or just keep helping?",
    yes: { label: 'Show them the proof', fx: { tech: -3, backers: -4, hype: 5 }, next: 't_cx_dark3' },
    no: { label: 'Help first, talk later', fx: { planet: 5, hype: -5, cash: -4 }, next: 't_cx_dark3', note: 'You keep working quietly, and some people notice.' } },

  { id: 't_cx_dark3', era: 4, who: 'juno', crisis: true, back: true,
    text: "Day three. I can prove Halberd had the repair parts all along. Go live on TV with me tonight? Halberd will never forgive you.",
    yes: { label: 'Go live tonight', fx: { hype: 8, backers: -7, planet: 4 }, note: 'Funny how Halberd fixes the power by morning.' },
    no: { label: 'Keep it quiet', fx: { backers: 5, hype: -5, team: -4 }, note: "The lights return on day seven, and Juno doesn't call for a month." } },

  { id: 't_cx_leak1', era: 4, who: 'dot', crisis: true, once: true,
    text: "Someone put half the Halo Coil plans online, and labs everywhere are downloading them! It came from inside. Take it down?",
    yes: { label: 'Take it down now', fx: { cash: -6, tech: 4, hype: -3 }, next: 't_cx_leak2', note: 'Lawyers, hackers and one very angry Dot work all night.' },
    no: { label: 'Let it spread', fx: { tech: -6, planet: 4, backers: -4 }, next: 't_cx_leak2', note: 'Half a coil is no use to anyone, you hope.' } },

  { id: 't_cx_leak2', era: 4, who: 'worker', crisis: true, back: true,
    text: "It was me. Halberd paid for my mum's house. I'm so sorry. Call the police, or let me stay and feed Halberd lies?",
    yes: { label: 'Let them stay', fx: { team: 4, tech: 4, backers: -6 }, note: "Halberd spends a fortune on a fake coil that's mostly a toaster." },
    no: { label: 'Call the police', fx: { backers: 5, team: -6, hype: 2 }, note: 'The office is very quiet for a week.' } },

  { id: 't_gm_live_demo', era: 4, who: 'pem', gamble: true, once: true,
    text: "Let's test a mini Lantern live on world TV! If it works, everyone believes. If it flops, everyone laughs. Go?",
    yes: { label: 'Go live!', win: { fx: { hype: 12, backers: 8, tech: 4 }, note: 'A tiny star glows on a billion screens, and kids everywhere cheer.' },
      lose: { fx: { hype: -12, backers: -8, tech: -3 }, note: "It goes pop, and a billion people see Pemberton's eyebrows go grey." } },
    no: { label: 'Test in private', fx: { tech: 4, hype: -5 } } },

  { id: 't_gm_shares', era: 4, who: 'quill', gamble: true,
    text: "Halberd is losing value fast. We could secretly buy a big piece of it. Risky! If it works, we get a say in Halberd.",
    yes: { label: 'Buy into Halberd', win: { fx: { backers: 10, cash: 8, planet: 3 }, note: "You get a seat at Halberd's table, and Crane looks almost impressed." },
      lose: { fx: { cash: -12, backers: -6 }, note: "Halberd sinks like a stone, and so does Mr. Quill's mood." } },
    no: { label: 'Keep our cash safe', fx: { cash: 3, backers: -4 } } },

  { id: 'boss_4', era: 4, who: 'crane', boss: true,
    text: "I'm tired. Join your company with Halberd, and in a year it's all yours: the power, the money, the city. Say yes.",
    yes: { label: 'Join with Halberd', fx: { cash: 15, backers: 12, team: -10 }, end: 'crane' },
    no: { label: 'No. We build it.', fx: { backers: -8, hype: 8, planet: 5 }, note: '"She said exactly that," Crane whispers, as you head for the hill.' } },
  );

  /* ===== ERA 5: THE REACTOR ===== */
  CARDS.push(
  { id: 'r_moss_hill', era: 5, who: 'moss', once: true,
    text: "Your grandmother watched the stars from this hill every clear night. If you build here, will you keep the sky dark?",
    yes: { label: 'Keep the sky dark', fx: { planet: 6, tech: -4, cash: -4 }, note: 'Low walls and soft lights, and Moss shakes your hand with both of his.' },
    no: { label: 'Floodlights, sorry', fx: { tech: 5, planet: -5, hype: -2 }, note: 'Moss nods slowly and closes his telescope early.' } },

  { id: 'r_moss_telescope', era: 5, who: 'moss',
    text: "Your builders keep bumping my 120-year-old telescope. It has seen comets! Can we move it, carefully, to the museum?",
    yes: { label: 'Move it carefully', fx: { cash: -5, planet: 3, team: 3 }, note: 'Nine people, one crane, zero bumps, and Moss holds his breath the whole time.' },
    no: { label: 'Work around it', fx: { tech: -4, planet: -3 }, note: 'Every lorry now does a seventeen-point turn around it.' } },

  { id: 'r_road', era: 5, who: 'worker',
    text: "Our lorries keep getting stuck on the goat path up the hill. A proper road would cut through the old orchard. Build it?",
    yes: { label: 'Build the road', fx: { tech: 5, planet: -6, cash: -5 } },
    no: { label: 'Use small trucks', fx: { team: -4, cash: -3, planet: 3 }, note: 'Four thousand small trips later, even the goats are annoyed.' } },

  { id: 'r_orchard', era: 5, who: 'kid',
    text: "There are real owls in the old orchard on the hill! Please don't knock it down for your car park!",
    yes: { label: 'Save the orchard', fx: { planet: 7, cash: -5, team: -2 }, note: 'The owls hoot, which is probably a thank-you.' },
    no: { label: 'We need parking', fx: { tech: 3, cash: 3, planet: -6, hype: -3 } } },

  { id: 'r_cooling', era: 5, who: 'dot',
    text: "The Lantern gets hot and needs cooling water. Pipe it from the river, which is easy, or reuse our own, which is clean but costly?",
    yes: { label: 'Reuse our water', fx: { planet: 7, cash: -9 } },
    no: { label: 'Pipe from the river', fx: { cash: 4, planet: -7, tech: 2 }, note: 'The fish downstream are now a bit warmer, and some seem to like it.' } },

  { id: 'r_night_shift', era: 5, who: 'worker',
    text: "We're behind! Work through the night under floodlights, or keep normal hours and finish a month late?",
    yes: { label: 'Night shifts', fx: { tech: 6, team: -6, planet: -2 } },
    no: { label: 'Finish late', fx: { team: 5, backers: -5, hype: -2 } } },

  { id: 'r_safety_rail', era: 5, who: 'okafor',
    text: "The walkways round the reactor have no proper rails. I won't approve anything until they do. It'll take two weeks.",
    yes: { label: 'Add the rails', fx: { cash: -5, team: 3, backers: -3 } },
    no: { label: 'Argue with her', fx: { backers: -5, tech: 2, team: -3 }, note: 'You lose the argument, add the rails anyway, and lose a week.' } },

  { id: 'r_okafor_friend', era: 5, who: 'okafor', need: f => f.okafor, once: true,
    text: "I've been strict with you since the factory. But if anyone can do this safely, it's you. Don't make me regret that.",
    yes: { label: "We won't fail you", fx: { team: 4, backers: 4, cash: -4 }, note: 'She almost smiles.' },
    no: { label: 'Skip a check?', fx: { backers: -6, tech: 3, planet: -3 }, note: 'She stops almost smiling.' } },

  { id: 'r_ash_last_loan', era: 5, who: 'ash',
    text: "My bank will lend you the last money you need. But if the Lantern fails, we take the whole tower. Still want it?",
    yes: { label: 'Bet the tower', fx: { cash: 10, backers: 4, team: -4 }, note: 'You sign with a steady hand and a wobbly stomach.' },
    no: { label: 'Find money elsewhere', fx: { backers: -5, cash: -3, hype: -2 } } },

  { id: 'r_quill_sell', era: 5, who: 'quill',
    text: "A buyer will pay a fortune now for half the Lantern's future power. But then the city pays them forever. Sell?",
    yes: { label: 'Sell half the power', fx: { cash: 10, backers: 6, planet: -7, hype: -3 } },
    no: { label: 'Not for sale', fx: { backers: -7, planet: 4, team: 3 } } },

  { id: 'r_quill_insure', era: 5, who: 'quill',
    text: "Nobody wants to cover a fusion reactor if it breaks. One company will, for a huge fee, if our logo goes on their blimp. Pay?",
    yes: { label: 'Pay for the blimp', fx: { cash: -7, backers: 6, planet: -3 }, note: 'The blimp floats over Brightwater, and kids wave at it every morning.' },
    no: { label: 'Go without cover', fx: { backers: -6, cash: 3, team: -2 } } },

  { id: 'r_sol_feed', era: 5, who: 'sol',
    text: "Your builders eat cold sandwiches on a cold hill. Let me bring my dumpling truck every day! You pay for the dumplings.",
    yes: { label: 'Dumplings daily', fx: { team: 7, cash: -5, planet: -2 }, note: "Work speeds up by a third, and Dot says the maths doesn't lie." },
    no: { label: 'Sandwiches are fine', fx: { team: -5, cash: 3 }, note: 'Auntie Sol brings dumplings once a week anyway, and tuts.' } },

  { id: 'r_sol_campers', era: 5, who: 'sol',
    text: "Hundreds of families are camping on the hill to see the switch-on, darling. Send them home, or bring more tents?",
    yes: { label: 'Bring more tents', fx: { hype: 7, planet: -3, cash: -4 }, note: 'The hill becomes a happy little village with a dumpling truck.' },
    no: { label: "It's a building site", fx: { hype: -5, team: 2, tech: 2 } } },

  { id: 'r_pem_doorbell', era: 5, who: 'pem',
    text: "I gave the reactor a doorbell! It plays a happy tune when things are fine, and a sad tune when they're not. Install it?",
    yes: { label: 'Install the doorbell', fx: { team: 4, tech: -3, hype: 3 }, note: "The happy tune gets stuck in everyone's head for a month." },
    no: { label: 'Use normal alarms', fx: { tech: 3, team: -3 } } },

  { id: 'r_pem_shield', era: 5, who: 'pem',
    text: "My new magnet shield is three times stronger and half the price! I've only tested it on a kettle. Shall we use it?",
    yes: { label: 'Use the new shield', fx: { tech: 7, cash: 3, backers: -5 }, note: 'The board asks for the test report, which is a drawing of a kettle.' },
    no: { label: 'Keep the old one', fx: { tech: -3, cash: -5, backers: 3 } } },

  { id: 'r_bram_welds', era: 5, who: 'bram',
    text: "A robot did the joins on the coil frame, and they're sloppy. I could redo them all by hand. Takes a month. Shall I?",
    yes: { label: 'Bram redoes them', fx: { tech: 7, hype: 3, cash: -5 }, note: 'Every join is perfect, and he scratches a tiny B on the last one.' },
    no: { label: "They'll hold", fx: { tech: -5, cash: 3, team: -3 }, note: '"Famous last words," mutters Bram.' } },

  { id: 'r_dot_tired', era: 5, who: 'dot',
    text: "When this is done, can I go to university? I never went. I'd still work for you. I just want to learn new things.",
    yes: { label: 'Of course, go', fx: { team: 5, tech: -5, hype: 2 }, note: 'She hugs you so hard your back clicks.' },
    no: { label: 'I need you here', fx: { tech: 4, team: -6 }, note: 'She nods, and stops humming at her desk.' } },

  { id: 'r_juno_live', era: 5, who: 'juno',
    text: "I want to stream the build live, all day, for the whole world. Halberd could watch too. Every mistake, every win. Yes?",
    yes: { label: 'Stream it all', fx: { hype: 8, tech: -3, planet: -2 }, note: 'Thirty million people watch, and six million just watch the dumpling truck.' },
    no: { label: 'Weekly updates', fx: { hype: -4, tech: 3 } } },

  { id: 'r_juno_book', era: 5, who: 'juno', need: f => f.juno, once: true,
    text: "My book about Halberd comes out next week. It names names, and it mentions the Lantern. Ready for the storm?",
    yes: { label: "Publish, we're ready", fx: { hype: 6, planet: 4, backers: -6 }, note: "The book sells out in a day, and Halberd's value tumbles." },
    no: { label: 'After the switch-on', fx: { backers: 4, hype: -4, team: -2 } } },

  { id: 'r_mayor_holiday', era: 5, who: 'mayor',
    text: "Let's make switch-on night a city holiday! Fireworks, a parade, and a long speech by me. Your crew will have to work around it.",
    yes: { label: 'Make it a holiday', fx: { hype: 7, planet: -3, cash: -4 } },
    no: { label: 'Keep it simple', fx: { hype: -4, team: 3, backers: -2 }, note: 'The mayor writes the long speech anyway, just in case.' } },

  { id: 'r_mayor_credit', era: 5, who: 'mayor',
    text: "When the Lantern lights up, can my face be on the big screen next to yours? Do that, and the hill stays a park forever.",
    yes: { label: 'Share the screen', fx: { backers: 5, planet: 4, hype: -5 }, note: 'The mayor practises her surprised face for weeks.' },
    no: { label: "It's the city's night", fx: { hype: 4, backers: -5 } } },

  { id: 'r_halberd_road', era: 5, who: 'halberd',
    text: "We own the road at the bottom of the hill. We're closing it for ten years of 'repairs'. Build your own, or talk to us?",
    yes: { label: 'Build our own road', fx: { cash: -8, planet: -4, team: -2 } },
    no: { label: 'Talk to them', fx: { backers: 4, hype: -5, cash: -3 }, note: 'Talking costs money and pride, but the road opens.' } },

  { id: 'r_halberd_rumour', era: 5, who: 'halberd',
    text: "We're telling everyone your reactor could blow up like a volcano. It can't. Give tours to prove it, or ignore us?",
    yes: { label: 'Give free tours', fx: { hype: 6, tech: -4, cash: -3 }, note: 'Kids poke the walls on free tours and find no volcanoes.' },
    no: { label: 'Ignore them', fx: { hype: -6, team: 3, tech: 2 } } },

  { id: 'r_halberd_snub2', era: 5, who: 'halberd', need: f => f.halberdSnub, once: true,
    text: "You've snubbed Mr. Crane for years. So we bought the factory making your magnets, and they're 'delayed'. Build your own, or pay up?",
    yes: { label: 'Build our own', fx: { tech: 5, cash: -8, planet: -3 } },
    no: { label: 'Pay their price', fx: { cash: -6, backers: -3, hype: -3 }, note: 'Crane sends a note that just says "Business."' } },

  { id: 'r_crane_offer', era: 5, who: 'crane', need: f => !f.ember,
    text: "You don't have the Ember, and without it your Lantern is just a big ornament. I'll help you find it, for half of everything.",
    yes: { label: 'Fifty-fifty, then', fx: { cash: 6, backers: 5, team: -7, hype: -3 }, set: 'emberClue', note: 'He tells you one word, "River," and Dot glares at you for an hour.' },
    no: { label: "We'll find it alone", fx: { team: 4, backers: -4, tech: -2 } } },

  { id: 'r_union', era: 5, who: 'worker', need: f => f.union,
    text: "We'll work double shifts for free this last month, if every worker gets a lamp powered by the Lantern. Deal?",
    yes: { label: 'Lamps for all', fx: { team: 7, tech: 4, cash: -5 }, note: 'The vote is unanimous, and somebody starts singing.' },
    no: { label: 'Pay them instead', fx: { cash: -7, team: 2, hype: -3 } } },

  { id: 'r_world_ministers', era: 5, who: 'minister', need: f => f.worldDeal,
    text: "Our president now wants twelve Lanterns in Kestria by next year, with his name on the first one. Can you promise that?",
    yes: { label: 'Promise twelve', fx: { cash: 9, planet: 4, team: -7, tech: -3 }, note: "Dot's eye twitches, and she starts a list." },
    no: { label: 'One at a time', fx: { backers: -6, team: 4 } } },

  { id: 'r_vallmora_share', era: 5, who: 'envoy',
    text: "If your Lantern works, will you give the design free to poorer countries? You'd lose billions, but help many more people.",
    yes: { label: 'Share it free', fx: { planet: 9, hype: 5, backers: -8, cash: -3 } },
    no: { label: 'Charge a fair price', fx: { cash: 6, backers: 5, planet: -5 }, note: 'The envoy nods politely, which is somehow worse than shouting.' } },

  { id: 'r_ostrand_spy', era: 5, who: 'stranger',
    text: "I'm from Ostrand's government, but I'm 'just a tourist'. We'd pay a lot for your coil plans. Nice hat, isn't it?",
    yes: { label: 'Report the spy', fx: { backers: 5, tech: 3, hype: -3 }, note: 'Ostrand denies everything, and his hat is posted back to him.' },
    no: { label: 'Make a deal', fx: { cash: 9, tech: -7, team: -4 }, note: 'The money arrives, and so do some very cold looks from Dot.' } },

  { id: 'r_kid_letter', era: 5, who: 'kid',
    text: "I'm nine. I've never seen my street with all its lights on. Mum says I will when your thing works. Is that true?",
    yes: { label: 'I promise', fx: { hype: 5, planet: 3, backers: -4 }, note: 'You pin her letter above the control desk for everyone to read.' },
    no: { label: "I'll try my best", fx: { team: -2, backers: 3, hype: -3 } } },

  { id: 'r_kid_names', era: 5, who: 'kid', once: true,
    text: "Can our school put all 4,000 pupils' names on little brass tags inside the Lantern? Then we're part of it!",
    yes: { label: 'Every single name', fx: { hype: 6, team: 3, tech: -4, cash: -3 }, note: 'The tags cover a whole wall of the chamber, and it shines.' },
    no: { label: 'A plaque outside', fx: { tech: 3, hype: -4 } } },

  { id: 'r_gus_tea', era: 5, who: 'gus', need: f => f.gus,
    text: "This is the same tea flask I took to the cannery on Night 41. Can I stand on the hill when you switch it on?",
    yes: { label: 'Front row for Gus', fx: { team: 5, hype: 3, backers: -3 }, note: 'Gus polishes the flask every day until the switch-on.' },
    no: { label: 'Safety rules, Gus', fx: { backers: 3, team: -5 }, note: 'That night you change your mind and save him a chair.' } },

  { id: 'r_bram_old', era: 5, who: 'bram', need: f => f.bram,
    text: "I'm seventy-eight with rusty knees, but I promised Nell I'd see her Lantern lit. Let me carry cables. Don't argue.",
    yes: { label: 'Let him help', fx: { team: 6, tech: 3, cash: -3 }, note: 'He carries one cable, then teaches twenty helpers to carry the rest.' },
    no: { label: 'Give him a chair', fx: { team: -3, tech: -2, planet: 2 }, note: 'He sits in it, grumbling and bossing everyone around.' } },

  { id: 'r_power_lines', era: 5, who: 'dot',
    text: "Big problem! Halberd owns every power line in the city. Build our own lines, or rent theirs?",
    yes: { label: 'Build our own lines', fx: { cash: -9, planet: -3, team: -3, tech: 4 } },
    no: { label: "Rent Halberd's lines", fx: { cash: -4, backers: 4, hype: -5 }, note: 'Crane signs the papers himself, but his pen hesitates.' } },

  { id: 'r_tritium', era: 5, who: 'pem',
    text: "Fuel time! Buy it cheap from a Kestrian seller with a messy past, or make our own from seawater, slow and clean?",
    yes: { label: 'Make our own', fx: { planet: 7, cash: -7, tech: 3 } },
    no: { label: 'Buy it cheap', fx: { cash: 6, planet: -7, hype: -2 } } },

  { id: 'r_hill_fence', era: 5, who: 'okafor',
    text: "With all these campers, I need a big security fence round the site. It'll look like a prison. Build it, or use volunteers?",
    yes: { label: 'Build the fence', fx: { backers: 5, hype: -5, planet: -3 } },
    no: { label: 'Use volunteers', fx: { team: 4, backers: -5, hype: 3 }, note: 'Two hundred volunteers in yellow vests, including Auntie Sol.' } },

  { id: 'r_overtime', era: 5, who: 'worker',
    text: "My daughter's school play is the same night as the magnet test. She's playing a tree. A very important tree. Can I go?",
    yes: { label: 'Go see the tree', fx: { team: 5, tech: -4 }, note: "She's the best tree, and the test goes fine without him." },
    no: { label: 'We need you here', fx: { tech: 4, team: -5 } } },

  { id: 'r_press_doubt', era: 5, who: 'buyer',
    text: "I run the bakery under the hill. People say your reactor might go bang, so I've moved my cakes. Should I worry?",
    yes: { label: 'Free tour for bakers', fx: { hype: 4, team: -2, cash: -3 }, note: 'After the tour she moves the cakes straight back.' },
    no: { label: 'Send a leaflet', fx: { hype: -4, cash: 2, backers: 2 } } },

  { id: 'r_neighbour_power', era: 5, who: 'buyer',
    text: "We've put up with the noise, the lorries and the campers. When it works, can the houses on the hill get power first?",
    yes: { label: 'Hill homes first', fx: { planet: 5, team: 2, backers: -4 } },
    no: { label: 'Hospitals first', fx: { planet: 3, hype: -4, team: -2 }, note: "They admit it's fair, grumpily." } },

  { id: 'r_budget', era: 5, who: 'ash',
    text: "We're way over budget. I can cut staff bonuses or the safety check. Please don't cut the safety check.",
    yes: { label: 'Cut the bonuses', fx: { cash: 7, team: -7 } },
    no: { label: 'Cut the safety check', fx: { cash: 7, tech: -6, planet: -4 }, note: 'Ms. Ashgrove quietly writes something in her little book.' } },

  { id: 'r_merch', era: 5, who: 'worker',
    text: "Let's sell Lantern mugs, hats and glowing keyrings! We'd make a fortune, and a mountain of plastic. Do it?",
    yes: { label: 'Make the souvenirs', fx: { cash: 7, hype: 4, planet: -6 } },
    no: { label: 'No plastic junk', fx: { planet: 4, cash: -3, hype: -2 }, note: 'Auntie Sol sells hand-knitted Lantern hats instead, and they sell out.' } },

  { id: 'r_scientist_doubt', era: 5, who: 'stranger',
    text: "I'm a science professor from Duskmere. I think there's a mistake on page 300 of your maths. I'm rarely wrong. Check it?",
    yes: { label: 'Check page 300', fx: { tech: 6, team: -3, cash: -4 }, note: 'There was a tiny, very important mistake.' },
    no: { label: 'We trust our maths', fx: { tech: -5, team: 3, backers: 2 } } },

  { id: 'r_ravi_back', era: 5, who: 'ravi', need: f => f.raviFriend,
    text: "On switch-on night, my twenty flying taxis could fly round the hill with their lights on. Free, for old times' sake!",
    yes: { label: 'Fly, Ravi!', fx: { hype: 7, planet: -3, backers: -3 }, note: 'Ravi practises the lap fifty times, waving every time.' },
    no: { label: 'Keep the sky clear', fx: { planet: 3, hype: -3, team: -2 } } },

  { id: 'r_ravi_revenge', era: 5, who: 'ravi', need: f => f.raviFoe,
    text: "I bought the hilltop billboard. On switch-on night it'll count how many seconds your reactor lasts. Pay me, and it shows your logo.",
    yes: { label: 'Pay him off', fx: { cash: -7, hype: 3, planet: -3 } },
    no: { label: 'Let the clock run', fx: { hype: -5, team: 4, tech: 2 }, note: 'Now your team has something to prove, and they love that.' } },

  { id: 'r_weather', era: 5, who: 'moss',
    text: "My weather glass says a clear, cold spell comes in three weeks, then a month of fog. Can you be ready in three weeks?",
    yes: { label: 'Three weeks!', fx: { tech: -4, team: -5, hype: 5 } },
    no: { label: 'Wait out the fog', fx: { backers: -5, cash: -4, tech: 4 } } },

  { id: 'r_halberd_staff', era: 5, who: 'worker',
    text: "Six Halberd engineers want to join us. They're tired of keeping the city dark. They could be spies, or heroes. Let them in?",
    yes: { label: 'Welcome them', fx: { tech: 6, planet: 3, backers: -3 }, note: "They're heroes, mostly, and the one spy confesses on day two." },
    no: { label: 'Too risky', fx: { team: 3, tech: -3, hype: -2 } } },

  { id: 'r_shareholders', era: 5, who: 'quill', need: f => f.ipoFair,
    text: "Thousands of small owners of our company wrote in: 'Don't sell out. We're with you.' Shall I read it to the board?",
    yes: { label: 'Read it out loud', fx: { backers: 5, team: 4, cash: -4 }, note: 'Mr. Quill gets something in his eye and blames the dust.' },
    no: { label: 'Just file it', fx: { backers: -3, cash: 3, team: -2 } } },

  { id: 'r_power_test', era: 5, who: 'dot',
    text: "We could secretly test the full coil at half power tonight. Or wait for Okafor's okay and test in front of everyone next week.",
    yes: { label: 'Secret test', fx: { tech: 6, backers: -6, planet: -2 }, note: 'It works, but Okafor finds out and is not happy.' },
    no: { label: 'Wait for Okafor', fx: { backers: 4, tech: -3, team: -3 } } },
  );

  /* era 5: the hunt for the Ember (river, gear, star), the Halo Coil, the last pages */
  CARDS.push(
  { id: 'r_dam', era: 5, who: 'gus', w: 2, need: f => !f.river && !f.ember,
    text: "River, gear, star. The river must be the old dam, where Nell ate lunch by a post carved with a wave. Come look?",
    yes: { label: 'Climb down the dam', fx: { team: 3, cash: -3, tech: -3 }, set: 'river', note: 'Behind a loose brick under the wave is a brass key shaped like a gear.' },
    no: { label: 'No time for riddles', fx: { tech: 3, team: -4 }, note: 'Gus sighs, "It has waited thirty years, it can wait more."' } },

  { id: 'r_workbench', era: 5, who: 'bram', w: 2, need: f => (f.river || f.emberClue) && !f.ember,
    text: "The gear is the lock on Nell's workbench, in your garage! Got the key? Or shall I fetch my big hammer?",
    yes: { label: 'Open the workbench', fx: { tech: 6, team: 4, cash: -4, backers: -3 }, set: 'ember', page: 21, note: 'Inside, wrapped in a scarf, something glows as warm as tea: the Ember.' },
    no: { label: 'Not yet', fx: { backers: 3, tech: -3 }, note: 'Bram puts down the hammer: "Whenever you are ready."' } },

  { id: 'r_star', era: 5, who: 'moss', once: true, need: f => f.ember,
    text: "Look up! Nell carved a tiny star on the top stone of this hill, right where you're building. Put the Ember here?",
    yes: { label: 'Put the Ember here', fx: { team: 5, planet: 4, cash: -4 }, note: 'River, gear, star, all done, and Moss takes off his hat.' },
    no: { label: 'Lock it away', fx: { backers: 4, team: -3, tech: 2 }, note: 'The vault is safer, but the hill feels a little colder.' } },

  { id: 'r_ember_test', era: 5, who: 'dot', once: true, need: f => f.ember,
    text: "Let me test the Ember with one tiny spark. If I get it wrong, it could crack, and there's only one. Test it?",
    yes: { label: 'Test it, carefully', fx: { cash: -4, team: -2 }, call: 'r_ember_test_back', note: 'Dot puts on three pairs of gloves, then a fourth.' },
    no: { label: 'No tests. Trust Nell.', fx: { tech: -4, team: 3, backers: -2 } } },

  { id: 'r_ember_test_back', era: 5, who: 'dot', back: true, once: true,
    text: "The Ember sits in its cradle. Dot counts down from three, and on 'one' she whispers 'please, Nell'.",
    res: { on: 'tech', base: .55,
      win: { text: "A soft light fills the room like sunrise, the readings go wild, and Dot can't stop laughing.", fx: { tech: 9, team: 5, hype: 3 } },
      lose: { text: 'The Ember flares and the room goes dark, and though the crystal is fine, the machine is not.', fx: { tech: -5, cash: -6, team: -3 } } } },

  { id: 'r_coil_halo', era: 5, who: 'pem', w: 2, need: f => f.halo && !f.coil,
    text: "Your old Halo Coil research is nearly all here! We just scale it up and twist it like Nell drew it. Build it now?",
    yes: { label: 'Build the Halo', fx: { tech: 7, cash: -6, team: -3 }, set: 'coil', note: 'Forty tonnes of magnets twist like a crown, just like her drawings.' },
    no: { label: 'Check it once more', fx: { tech: 3, backers: -4 } } },

  { id: 'r_coil_fresh', era: 5, who: 'pem', w: 2, need: f => !f.halo && !f.coil,
    text: "We never finished the Halo Coil research, so we're starting almost from scratch. It's a huge job and a huge bill. Go?",
    yes: { label: 'Build it from scratch', fx: { tech: 6, cash: -9, team: -5 }, set: 'coil', note: 'It works, and Pemberton sleeps all weekend.' },
    no: { label: 'Find a cheaper way', fx: { cash: -3, tech: -4, backers: -3 } } },

  { id: 'r_coil_lift', era: 5, who: 'worker', once: true, need: f => f.coil,
    text: "Lift the forty-tonne Halo Coil up the hill in one go, with the country's biggest crane? Yes, it's called a crane. Nobody laugh.",
    yes: { label: 'One big lift', fx: { cash: -5, hype: 3 }, call: 'r_coil_lift_back', note: 'The whole city stops to watch.' },
    no: { label: 'Build it in pieces', fx: { tech: -5, team: -3, cash: -3 } } },

  { id: 'r_coil_lift_back', era: 5, who: 'worker', back: true, once: true,
    text: "Lift day, and it's windy. Forty tonnes of shiny coil swing slowly over the city while two hundred workers hold their ropes.",
    res: { on: 'team', base: .5,
      win: { text: "It lands gently on its marks, and one thrown helmet lands in Auntie Sol's soup.", fx: { team: 7, tech: 5, hype: 4 } },
      lose: { text: "A gust lands it a hand's width off, and fixing that takes three miserable weeks.", fx: { team: -5, cash: -6, planet: -3 } } } },

  { id: 'r_console_dot', era: 5, who: 'dot', once: true, need: f => f.dot && f.ember,
    text: "I found Nell's old control computer under the workbench. There's something hidden in the old code. I think it's a message. Read it?",
    yes: { label: 'Read the code', fx: { tech: 4, team: 3, cash: -4 }, page: 22, note: 'One word, waiting for one signal: HOME.' },
    no: { label: 'Wipe it clean', fx: { tech: 5, team: -5 }, note: 'Dot hovers over delete, then makes a secret copy anyway.' } },

  { id: 'r_console_new', era: 5, who: 'dot', once: true, need: f => !f.dot && f.ember,
    text: "Hi, I'm Dot, from next door to your old garage. I'm a coder, and I've read Nell's old code. You need to see this.",
    yes: { label: 'Hire her now', fx: { tech: 5, team: 4, cash: -5 }, page: 22, note: 'A thirty-year-old message, just one word: HOME.' },
    no: { label: 'Who let you in?', fx: { backers: 3, tech: -3, team: -2 }, note: 'She leaves a sticky note saying "Look at line 4,096" and vanishes.' } },

  { id: 'r_night_note', era: 5, who: 'stranger', once: true, need: f => f.lamp0 || f.nightSeen,
    text: "Someone tied a note to the hill fence with copper wire. There's a spanner drawn on it, and it says 'Family'. Open it?",
    yes: { label: 'Open it', fx: { team: 5, hype: 3, backers: -4 }, page: 23, note: 'You read it four times, then sit on the grass for a while.' },
    no: { label: 'Could be a trick', fx: { backers: 3, team: -4 }, note: 'By morning, someone has taken the note back.' } },

  { id: 'r_last_page', era: 5, who: 'dot', once: true, need: f => f.ember && f.coil,
    text: "Nell's final drawing stops halfway. We finished the rest ourselves. There's a space at the bottom for a signature. Sign it?",
    yes: { label: 'Sign it together', fx: { team: 6, tech: 4, cash: -4, backers: -3 }, page: 24, note: 'N.M. and family, in wet ink: the Lantern is complete.' },
    no: { label: 'Sign it later', fx: { backers: 3, team: -3 }, note: 'The page waits on the desk, like everything Nell left.' } },

  { id: 'r_crane_final', era: 5, who: 'crane', once: true, need: f => f.ember,
    text: "So you found the Ember. I searched thirty years. I won't steal it. I only ask to stand on the hill at switch-on. May I?",
    yes: { label: 'Let him come', fx: { backers: 4, team: -5 }, call: 'r_crane_final_back', note: 'Dot says nothing for a very long time.' },
    no: { label: "You don't deserve to", fx: { team: 4, hype: 3, backers: -5 }, note: '"No," he agrees quietly, "I do not."' } },

  { id: 'r_crane_final_back', era: 5, who: 'crane', back: true, once: true,
    text: "On the hill, Crane says: 'Halberd's men locked the cannery door the night of the fire. I knew, and said nothing for thirty years.'",
    yes: { label: 'Tell the world, Vesper', fx: { planet: 6, hype: 6, backers: -6 }, note: 'He confesses on live TV, and Halberd falls apart by Friday.' },
    no: { label: 'Tell Nell, not me', fx: { team: 5, backers: 3, hype: -4 }, note: 'He says she will not want to hear it, but you tell him to write anyway.' } },

  { id: 'r_okafor_permit', era: 5, who: 'okafor', once: true,
    text: "Final safety check: fourteen inspectors, nine days, every bolt. Pass and you can light it. Fail and you start again. Ready?",
    yes: { label: 'Bring it on', fx: { cash: -5, team: -3 }, call: 'r_okafor_permit_back', note: 'Fourteen clipboards march up the hill.' },
    no: { label: 'Ask for more time', fx: { backers: -5, tech: 3, hype: -3 } } },

  { id: 'r_okafor_permit_back', era: 5, who: 'okafor', back: true, once: true,
    text: "Day nine. Inspector Okafor climbs out of the reactor, takes off her hard hat, and stares at you for a long moment.",
    res: { on: 'tech', base: .5,
      win: { text: "'Passed, every bolt,' she says, then quietly adds, 'Light it up.'", fx: { backers: 8, planet: 4, hype: 5 } },
      lose: { text: "'Forty-one problems, fix them and I'll be back,' she says, kindly but firmly.", fx: { backers: -6, cash: -6, team: -3 } } } },

  { id: 'r_halberd_cut', era: 5, who: 'halberd', once: true,
    text: "Sign this form, or on switch-on night our power will 'accidentally' fail, and everyone will blame your Lantern.",
    yes: { label: 'Tear up the form', fx: { team: 4, backers: -4 }, call: 'r_halberd_cut_back', note: 'You tear it into tiny pieces, like confetti for later.' },
    no: { label: 'Sign the form', fx: { cash: -8, hype: -5, team: -4 }, note: "It gives Halberd a slice of all your power, and Dot won't look at you." } },

  { id: 'r_halberd_cut_back', era: 5, who: 'juno', back: true, once: true,
    text: "Someone inside Halberd says the 'accident' is set for 11:59 tonight. We have about an hour to stop it. Go!",
    res: { on: 'backers', base: .5,
      win: { text: "The mayor, three ministers and a judge burst into Halberd's control room at 11:58, and Juno films it all.", fx: { hype: 7, backers: 5, planet: 4 } },
      lose: { text: "Too late, half the city goes dark, and it takes Juno a week to prove it wasn't you.", fx: { hype: -7, backers: -5, team: -2 } } } },

  { id: 'r_sol_vote', era: 5, who: 'sol', once: true,
    text: "The neighbours want a say in how the Lantern is run. We'll meet in my truck on Tuesdays, with dumplings. Will you come?",
    yes: { label: 'Every Tuesday', fx: { team: 3, planet: 3, tech: -3 }, call: 'r_sol_vote_back', note: 'The first meeting lasts four hours, and nobody leaves.' },
    no: { label: "I'll read the notes", fx: { hype: -4, backers: 3 } } },

  { id: 'r_sol_vote_back', era: 5, who: 'sol', back: true, once: true,
    text: "The neighbours voted: families should pay less for Lantern power than big companies. The board will hate it. Agree?",
    yes: { label: 'The people decide', fx: { planet: 7, hype: 5, backers: -8 }, note: 'Auntie Sol bangs a ladle like a judge, and it is decided.' },
    no: { label: 'One price for all', fx: { backers: 6, planet: -4, team: -4 }, note: '"Disappointed, darling," says Sol, folding her apron.' } },

  { id: 'r_city_watch', era: 5, who: 'mayor', once: true, need: f => f.coil,
    text: "Every rooftop has a telescope now, schools are teaching fusion, and even Halberd's staff sneak up the hill. Wave to the city?",
    yes: { label: 'Wave to the city', fx: { hype: 6, planet: 3, tech: -4 }, note: 'Ten thousand torches wave back from the rooftops.' },
    no: { label: 'Head down, keep going', fx: { tech: 5, hype: -4, team: -2 } } },

  { id: 'r_kids_rooftops', era: 5, who: 'kid', once: true,
    text: "Our class will sit on the school roof with candles on switch-on night. If it works, we blow them out. Will it work?",
    yes: { label: 'Bring spare candles', fx: { hype: 4, planet: 3, backers: -3 }, note: 'You send spare candles and a note: "Just in case, but I think so."' },
    no: { label: 'It will. I hope.', fx: { team: 3, hype: -3, tech: 2 } } },
  );

  /* era 5: crises and gambles */
  CARDS.push(
  { id: 'r_cx_storm1', era: 5, who: 'moss', crisis: true, once: true, need: f => f.coil,
    text: "A huge storm is coming, hours early! The Halo Coil is open to the sky. Cover it, or get everyone off the hill?",
    yes: { label: 'Cover the coil', fx: { team: -5, cash: -4, tech: 3 }, next: 'r_cx_storm2', note: 'Every worker runs up with tarps, and so does Auntie Sol.' },
    no: { label: 'Clear the hill', fx: { team: 4, tech: -6 }, next: 'r_cx_storm2', note: 'Everyone is safe, but the coil faces the storm alone.' } },

  { id: 'r_cx_storm2', era: 5, who: 'dot', crisis: true, back: true,
    text: "Lightning hit the power mast, and the coil's cooling is failing! Borrow the campers' generators, or drain the coil and lose a month?",
    yes: { label: 'Borrow the generators', fx: { tech: 4, hype: -4, planet: -3 }, next: 'r_cx_storm3' },
    no: { label: 'Drain the coil', fx: { tech: -6, backers: -4 }, next: 'r_cx_storm3', note: 'The coil sighs to a stop, and a month of work drains away.' } },

  { id: 'r_cx_storm3', era: 5, who: 'sol', crisis: true, back: true,
    text: "Dawn. The storm's gone, and nobody's hurt. Half the campers stayed up to help. Breakfast for three hundred, or back to work?",
    yes: { label: 'Breakfast for all', fx: { team: 7, hype: 5, cash: -5 }, note: "It's the best breakfast in Brightwater history." },
    no: { label: 'Back to work', fx: { tech: 5, team: -5, hype: -3 }, note: 'Auntie Sol feeds them anyway, and sends you the bill.' } },

  { id: 'r_cx_thief1', era: 5, who: 'worker', crisis: true, once: true, need: f => f.ember,
    text: "The Ember has been stolen! Two people in Halberd jackets are racing to the river bridge in a van. Chase them, or call the police?",
    yes: { label: 'Chase them!', fx: { team: -4, cash: -3, hype: 3 }, next: 'r_cx_thief2', note: 'You jump into the nearest vehicle, which is a dumpling truck.' },
    no: { label: 'Call the police', fx: { backers: 3, tech: -5, team: -3 }, next: 'r_cx_thief2', note: 'The police are coming, and so is a lot of traffic.' } },

  { id: 'r_cx_thief2', era: 5, who: 'sol', crisis: true, back: true,
    text: "My truck is blocking the bridge, darling! The thieves are stuck in their van with the Ember. Now they want dumplings?",
    yes: { label: 'Feed them, talk', fx: { team: 4, cash: -3, backers: -3 }, note: 'Over dumplings, they hand back the Ember and admit Halberd paid them.' },
    no: { label: 'Wait for the police', fx: { backers: 4, hype: 3, team: -3 }, note: 'The thieves give up, but they still want dumplings.' } },

  { id: 'r_gm_spark', era: 5, who: 'pem', gamble: true, once: true, need: f => f.coil,
    text: "Let's try a tiny first spark tonight! If it works, investors will love us. If not, something catches fire. A small fire!",
    yes: { label: 'Spark it!', win: { fx: { tech: 10, backers: 8, hype: 5 }, note: 'A pinprick of starlight shines for a whole minute, and Pemberton happily faints.' },
      lose: { fx: { tech: -8, cash: -8, planet: -4 }, note: "A very small fire starts in Pemberton's hair, and his eyebrows are gone." } },
    no: { label: 'Not yet', fx: { backers: -4, team: 2 } } },

  { id: 'r_gm_concrete', era: 5, who: 'worker', gamble: true,
    text: "We need to pour the reactor's concrete base tonight. If it rains, it's ruined. If not, we save three weeks. Pour it?",
    yes: { label: 'Pour tonight', win: { fx: { tech: 7, cash: 6, team: 3 }, note: 'Not a drop of rain, and Moss stares at his weather glass, baffled.' },
      lose: { fx: { cash: -10, team: -5, planet: -3 }, note: 'It rains, and the base becomes a very expensive puddle.' } },
    no: { label: 'Wait for dry weather', fx: { backers: -4, tech: -2, team: 2 } } },
  );

  /* era 5: THE FINALE. The game plays these in order at the end of the era. */
  CARDS.push(
  { id: 'final_open', era: 5, who: 'ash', boss: true,
    text: "Ten years, from a garage all the way to this hill. The Lantern is ready. One last question: who should own its light?",
    yes: { label: 'Light for everyone', fx: {}, set: 'open', note: 'You give the Lantern to the whole city, and Ms. Ashgrove cries as she signs.' },
    no: { label: 'Keep the keys', fx: {}, set: 'keep', note: 'The keys are heavy and gold, with your name on every one.' } },

  { id: 'final_lamp', era: 5, who: 'bram', boss: true, need: (f, m, pages) => pages >= 20,
    text: "Nell's lamp in the garage window has been dark for thirty years. Dot wired it to the hill. Nell wrote: 'Light the lamp. I will know.'",
    yes: { label: 'Light the lamp', fx: {}, set: 'lamp', note: 'A warm glow fills a garage window, and across the river a curtain moves.' },
    no: { label: 'Leave it dark', fx: {}, note: '"Your choice," says Bram, "it always was."' } },

  { id: 'final_switch', era: 5, who: 'dot', boss: true,
    text: "Midnight on Observatory Hill. The coil turns, the Ember glows, and the whole city holds its breath. Your hand is on the switch. Ready?",
    yes: { label: 'Switch it on', fx: {}, end: (f, m, pages) => m.tech < 35 ? 'meltdown' : (f.lamp && pages >= 24 ? 'return' : (f.open ? 'dawn' : 'king')) },
    no: { label: 'Walk away', fx: {}, end: 'walkaway', note: 'You hand the switch to Dot and walk down the hill, toward home.' } },
  );
