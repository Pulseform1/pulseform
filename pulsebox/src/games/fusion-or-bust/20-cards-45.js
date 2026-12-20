  /* ---------- cards: era 4 (The Tower) and era 5 (The Reactor, with the finale) ---------- */

  // minor characters for the last two eras
  CHARS.envoy = { name: 'Envoy Tamsin Vell', role: 'Vallmora delegation', look: { skin: 4, hair: 'long', hairC: '#1a1410', shirt: '#2a6a8a', coat: '#e8e0c8', acc: 'scarf', age: 'adult' } };
  CHARS.minister = { name: 'Minister Tolle', role: 'Energy Minister of Kestria', look: { skin: 3, hair: 'short', hairC: '#2a2a2a', shirt: '#f4f0e6', coat: '#1f3a6a', acc: 'tie', age: 'old' } };
  CHARS.quill = { name: 'Mr. Quill', role: 'your board of directors', look: { skin: 1, hair: 'bald', hairC: '#9a9a9a', shirt: '#ffffff', coat: '#3a2a4a', acc: 'glasses', age: 'old' } };
  CHARS.moss = { name: 'Professor Moss', role: 'keeper of the Observatory', look: { skin: 5, hair: 'hat', hairC: '#e8e8e8', shirt: '#4a3a6a', coat: '#2a2440', acc: 'glasses', age: 'old' } };

  /* ===== ERA 4: THE TOWER ===== */
  CARDS.push(
  { id: 't_ribbon', era: 4, who: 'mayor', once: true,
    text: "The Marrow Tower opens tomorrow! Forty floors of glass on the riverbank. I'd love to cut the ribbon. With giant scissors. And every camera in the country.",
    yes: { label: 'Giant scissors it is', fx: { hype: 8, cash: -5, planet: -3 }, note: 'The scissors were too heavy. The mayor cut it with a butter knife.' },
    no: { label: 'Quiet opening', fx: { team: 5, hype: -6 }, note: 'Your staff walk in with coffee and no speeches. They love it.' } },

  { id: 't_lift', era: 4, who: 'worker',
    text: "The lifts in the tower talk. They say 'Going up! Like our share price!' every single time. Some of us are going a bit mad. Can we turn the voice off?",
    yes: { label: 'Silence the lifts', fx: { team: 5, hype: -3, cash: -3 } },
    no: { label: 'Keep the voice', fx: { hype: 4, team: -5 }, note: 'Someone taped a sock over the speaker on floor 12.' } },

  { id: 't_window_cleaners', era: 4, who: 'worker',
    text: "The window cleaners want a pay rise. Forty floors is a lot of glass, and the wind up there nearly took Barry to the next town.",
    yes: { label: 'Pay them well', fx: { cash: -6, team: 5, planet: 2 } },
    no: { label: 'Buy a robot', fx: { tech: 4, cash: -3, team: -5 }, note: 'The robot cleans one window perfectly. Then it cleans it again. Forever.' } },

  { id: 't_rooftop_garden', era: 4, who: 'sol',
    text: "Your roof is wasted on air-conditioners, darling. Give me a garden up there. Herbs for my dumplings, bees, a bench for tired people.",
    yes: { label: 'Plant the roof', fx: { planet: 7, team: 4, cash: -6 }, note: 'The bees are now officially on the payroll. Auntie Sol insisted.' },
    no: { label: 'We need the space', fx: { tech: 4, planet: -4, hype: -2 } } },

  { id: 't_board_seat', era: 4, who: 'quill',
    text: "The board would like a sixth seat. For my nephew. He's very bright. He once nearly finished a crossword.",
    yes: { label: 'Seat the nephew', fx: { backers: 7, team: -4, tech: -3 }, note: 'He asks if fusion is the one with the fish.' },
    no: { label: 'No nephews', fx: { backers: -6, team: 3 } } },

  { id: 't_quarterly', era: 4, who: 'quill',
    text: "Quarterly results day. We can report honestly, or 'creatively'. Creative means the share price climbs. Honest means a tiny dip and some sad faces.",
    yes: { label: 'Report honestly', fx: { backers: -5, team: 4, hype: -2 }, note: 'The dip is small. The respect is not.' },
    no: { label: 'Get creative', fx: { backers: 7, tech: -3, team: -6 }, note: 'Your accountants look at each other in a way you do not like.' } },

  { id: 't_global_ads', era: 4, who: 'worker',
    text: "Marketing wants one giant ad, shown in every country at once. A kid holding a Garage Glow lamp in the dark. It costs a fortune and it will make people cry.",
    yes: { label: 'Make them cry', fx: { hype: 10, cash: -8, planet: -3 }, note: 'Three countries cried. One country asked what a lamp was.' },
    no: { label: 'Spend it on R&D', fx: { tech: 6, hype: -4, backers: -3 } } },

  { id: 't_lamp_villages', era: 4, who: 'envoy',
    text: "In the hills of Vallmora, villages have never had steady power. Ten thousand Garage Glow lamps, at cost, would change everything.",
    yes: { label: 'Ship them at cost', fx: { planet: 7, hype: 5, cash: -8 }, note: 'Photos arrive of kids reading under your lamps. Dot frames one.' },
    no: { label: 'Sell at full price', fx: { cash: 6, planet: -4, hype: -3 } } },

  { id: 't_halberd_price', era: 4, who: 'halberd',
    text: "Halberd has raised Brightwater's power price by a third. 'Maintenance costs.' Your tower's bill doubles. Pay it, or run on your own lamps.",
    yes: { label: 'Pay the bill', fx: { cash: -8, backers: 3, planet: -3 }, note: 'The rep smiles like a closing door.' },
    no: { label: 'Unplug from Halberd', fx: { tech: 5, cash: -3, team: -4, planet: 3 }, note: 'Floor 30 is lit by four hundred desk lamps. It looks magical.' } },

  { id: 't_halberd_lobby', era: 4, who: 'halberd',
    text: "Halberd is paying politicians to pass the 'Safe Grid Act'. It bans any new power plant not approved by... Halberd. You could pay to fight it.",
    yes: { label: 'Fund the fight', fx: { cash: -8, backers: -3, planet: 5, hype: 4 } },
    no: { label: 'Stay out of it', fx: { cash: 3, planet: -5, team: -3 }, note: 'The Act passes its first vote. Juno writes a very angry article.' } },

  { id: 't_dot_cto', era: 4, who: 'dot', need: f => f.dot,
    text: "I'm your CTO now. Do I have to wear a blazer to the board meeting? Because I will. But it'll be a blazer with a lightning bolt on it.",
    yes: { label: 'Lightning blazer', fx: { team: 5, hype: 4, backers: -4 }, note: 'Mr. Quill faints slightly. Then asks where she got it.' },
    no: { label: 'Plain blazer', fx: { backers: 4, team: -3, hype: -2 } } },

  { id: 't_dot_burnout', era: 4, who: 'dot', need: f => f.dot,
    text: "I haven't slept since Tuesday. It's Sunday. The Halo Coil maths is nearly done, though. Can I have one more week? Then I'll rest. Promise.",
    yes: { label: 'One more week', fx: { tech: 8, team: -6 }, note: 'She finishes it. Then sleeps for two days under her desk.' },
    no: { label: 'Go home and sleep', fx: { team: 6, tech: -5 }, note: 'She grumbles. She also sleeps for eleven hours.' } },

  { id: 't_bram_tower', era: 4, who: 'bram', need: f => f.bram,
    text: "Forty floors and not one place to fix a thing with your hands. Give me a workshop in the basement or I'm going back to the lane. I mean it. Mostly.",
    yes: { label: 'Build the workshop', fx: { cash: -5, tech: 5, team: 4 }, note: 'It smells of oil and toast. Interns queue to learn from him.' },
    no: { label: 'Visit the lane instead', fx: { team: -5, cash: 3 }, note: 'Bram grumbles off. He leaves a spanner on your desk, like a warning.' } },

  { id: 't_sol_truck_world', era: 4, who: 'sol',
    text: "A company in Ostrand wants to put 'Auntie Sol's' trucks in fifty cities, powered by your lamps. I said I'd ask my favourite customer. That's you.",
    yes: { label: 'Partner with Sol', fx: { hype: 6, cash: -4, planet: 3 }, note: 'Dumplings, worldwide. Your face is on the wrappers. You look hungry.' },
    no: { label: 'Stay focused', fx: { tech: 4, team: -3, hype: -3 } } },

  { id: 't_pem_jetpack', era: 4, who: 'pem',
    text: "I've built a jetpack powered by your batteries! It works! Mostly up. Sometimes sideways. Can I demo it at the shareholder meeting?",
    yes: { label: 'Fly, Pemberton!', fx: { hype: 8, backers: -5, tech: 3 }, note: 'He lands in the fountain. The shareholders give a standing ovation.' },
    no: { label: 'Keep it in the lab', fx: { backers: 3, team: -3, hype: -2 } } },

  { id: 't_pem_cat', era: 4, who: 'pem',
    text: "I invented a translator for cats! Results so far: every cat in the building wants better chairs. Shall I sell it, or is the world not ready?",
    yes: { label: 'Sell it', fx: { cash: 6, hype: 4, tech: -4 }, note: 'Cats worldwide demand better chairs. Your support line melts.' },
    no: { label: 'The world is not ready', fx: { tech: 3, team: -2, cash: -3 } } },

  { id: 't_ash_bonds', era: 4, who: 'ash',
    text: "Riverbank Savings can sell 'Lantern Bonds' to ordinary families. They lend you money, you pay them back with interest. Their savings, your dream. Careful.",
    yes: { label: 'Issue the bonds', fx: { cash: 9, backers: 5, tech: 3, hype: -4 }, note: 'Ten thousand families now own a little bit of your future.' },
    no: { label: 'Not with their savings', fx: { backers: -4, planet: 3, cash: -3 } } },

  { id: 't_ash_warning', era: 4, who: 'ash',
    text: "I've been your banker since the garage. So I'll say it plainly: you are spending faster than you earn. A tower is not a business plan.",
    yes: { label: 'Cut the spending', fx: { cash: 7, team: -5, tech: -3 }, note: 'The free smoothie bar closes. A moment of silence on floor 9.' },
    no: { label: 'Growth first', fx: { hype: 4, cash: -6, backers: -3 } } },

  { id: 't_okafor_tower', era: 4, who: 'okafor', need: f => f.okafor,
    text: "I've been promoted to National Energy Safety. My first job is your full-size reactor plans. I'll be fair. I'll also be thorough. Very thorough.",
    yes: { label: 'Open every file', fx: { tech: -4, backers: 5, planet: 4 }, note: 'She reads every page. She even reads the footnotes. Twice.' },
    no: { label: 'Only what is needed', fx: { tech: 4, backers: -4, planet: -3 } } },

  { id: 't_okafor_new', era: 4, who: 'okafor', need: f => !f.okafor,
    text: "National Energy Safety. We've never met, but your plans for a fusion reactor are on my desk and I have questions. About two hundred of them.",
    yes: { label: 'Answer all 200', fx: { tech: -5, backers: 5, team: -3 } },
    no: { label: 'Send the lawyers', fx: { cash: -5, backers: -3, tech: 4 }, note: 'Lawyers answer three questions. They ask forty new ones.' } },

  { id: 't_juno_returns', era: 4, who: 'juno', need: f => f.juno,
    text: "I'm writing the big one. Halberd, the cannery fire, thirty years of the Dimming. My editor's scared. Will you go on the record?",
    yes: { label: 'On the record', fx: { hype: 8, backers: -6, planet: 4 }, note: 'Juno hugs you. Then remembers she is a serious journalist and shakes your hand.' },
    no: { label: 'Not yet', fx: { backers: 4, hype: -4, team: -2 } } },

  { id: 't_juno_new', era: 4, who: 'juno', need: f => !f.juno,
    text: "Juno Reyes, Brightwater Bugle. Everyone says you're the next Halberd. Prove them wrong. One honest interview, no PR people in the room.",
    yes: { label: 'No PR people', fx: { hype: 6, backers: -4, tech: -3 } },
    no: { label: 'PR people, please', fx: { backers: 4, hype: -5 }, note: 'The article calls you careful. It does not sound like a compliment.' } },

  { id: 't_gus_tower', era: 4, who: 'gus', need: f => f.gus,
    text: "Took the lift to floor 40. My knees said no, my heart said go. You can see the old cannery from here. Nell would've laughed herself silly.",
    yes: { label: 'Give Gus a tour', fx: { team: 4, cash: -3, tech: -2 }, note: 'He tells every intern about Night 41. They listen like it is a legend.' },
    no: { label: 'Meeting, sorry Gus', fx: { backers: 3, team: -4 } } },

  { id: 't_kid_fan', era: 4, who: 'kid',
    text: "My class voted you 'Person We'd Most Like To Be'. You beat a famous footballer and a dinosaur. Will you come to our school assembly?",
    yes: { label: 'Go to the assembly', fx: { hype: 5, planet: 3, backers: -3 }, note: 'A kid asks if you are rich. Another asks if you have a dog. Fair questions.' },
    no: { label: 'Send a video', fx: { hype: -3, cash: 2, team: -2 } } },

  { id: 't_kid_science', era: 4, who: 'kid',
    text: "I built a tiny wind turbine out of yoghurt pots. It powers one LED! My teacher says it's rubbish. Is it rubbish? Be honest.",
    yes: { label: 'Fund her prize', fx: { cash: -4, hype: 4, planet: 4 }, note: 'The Yoghurt Pot Prize is now a national science award.' },
    no: { label: 'Honest feedback', fx: { tech: 3, hype: -3, team: -2 }, note: 'She takes notes. Then she builds a better one, out of spite.' } },

  { id: 't_spy_intern', era: 4, who: 'worker',
    text: "The new intern asked where we keep the Halo Coil plans. Then asked again. Then tried to fax them. To Halberd. With a cover note.",
    yes: { label: 'Fire them', fx: { tech: 4, team: -3, hype: -2 } },
    no: { label: 'Feed them fake plans', fx: { tech: 6, backers: -3, team: -3 }, note: 'Halberd builds a coil out of your fake plans. It plays music. Badly.' } },

  { id: 't_poach', era: 4, who: 'halberd',
    text: "Your top twelve engineers got a letter from us today. Double pay, a car each, free lunch for life. We thought you should know. As a courtesy.",
    yes: { label: 'Match the offer', fx: { cash: -9, team: 5 }, note: 'They stay. One still takes the free car. Nobody blames her.' },
    no: { label: 'Trust their loyalty', fx: { team: -6, tech: -4, cash: 3 }, note: 'Nine stay. Three leave, and send you a sorry cake.' } },

  { id: 't_halberd_snub', era: 4, who: 'halberd', need: f => f.halberdSnub, once: true,
    text: "Remember when you laughed at our offer at the Shopfront? Mr. Crane remembers. All your cable suppliers are now... busy. For about a year.",
    yes: { label: 'Make our own cable', fx: { tech: 6, cash: -7, planet: -3 } },
    no: { label: 'Apologise, sort of', fx: { backers: 4, hype: -5, team: -3 }, note: 'You say sorry. It tastes like a lemon.' } },

  { id: 't_office_pets', era: 4, who: 'worker',
    text: "Can we bring dogs to work? Floor 18 already has one. And a goose. Nobody knows who brought the goose.",
    yes: { label: 'Pets allowed', fx: { team: 6, tech: -3, planet: 2, backers: -3 }, note: 'The goose is promoted to Head of Security. It is very good at it.' },
    no: { label: 'No pets', fx: { team: -4, tech: 3 } } },

  { id: 't_four_day', era: 4, who: 'worker',
    text: "Our team wants a four-day week. Same work, less burnout. Other companies are trying it. Investors will probably have opinions.",
    yes: { label: 'Try a 4-day week', fx: { team: 8, backers: -5, cash: -3, planet: 3 } },
    no: { label: 'Five days stays', fx: { backers: 4, team: -5, tech: 2 } } },

  { id: 't_hack_contest', era: 4, who: 'dot',
    text: "Let's pay hackers to try to break our systems. If they find a hole, they get a reward. If they don't, we look brilliant. Either way we learn.",
    yes: { label: 'Open the contest', fx: { tech: 6, cash: -5, hype: 3 }, note: 'A grandmother from Ostrand finds three bugs. She wants her prize in biscuits.' },
    no: { label: 'Too risky', fx: { tech: -4, cash: 3 } } },

  { id: 't_ai_assist', era: 4, who: 'worker',
    text: "We could let a computer write all our customer emails. It's fast. Last week it promised a man in Duskmere a free reactor.",
    yes: { label: 'Let it write', fx: { cash: 5, planet: -3, hype: -4 }, note: 'Three more people get promised free reactors. Your lawyers need a nap.' },
    no: { label: 'Humans answer humans', fx: { team: 4, cash: -5 } } },

  { id: 't_satellite_ad', era: 4, who: 'pem',
    text: "What if we spelled MARROW in the night sky with a thousand glowing balloons? Visible from three countries! Probably. Unless it's windy.",
    yes: { label: 'Launch the balloons', fx: { hype: 9, planet: -6, cash: -4 }, note: 'It spells MRAROW. People think it is a cat. It still goes viral.' },
    no: { label: 'Think of the birds', fx: { planet: 3, hype: -3 } } },

  { id: 't_kestria_grid', era: 4, who: 'minister',
    text: "Kestria's grid is older than me, and I am quite old. We'd pay you to rebuild it with your tech. But our money comes with... oversight.",
    yes: { label: 'Take the contract', fx: { cash: 10, planet: 4, team: -5, tech: -3 }, set: 'worldDeal', note: 'Kestrian inspectors move into floor 22. They brought their own kettle.' },
    no: { label: 'Too many strings', fx: { backers: -5, team: 3 } } },

  { id: 't_ostrand_ban', era: 4, who: 'buyer',
    text: "Ostrand has banned our lamps. Halberd's friends there say they're 'unsafe'. They aren't. Fight it in court, or leave Ostrand to it?",
    yes: { label: 'Fight in court', fx: { cash: -7, backers: 3, hype: 4 } },
    no: { label: 'Leave Ostrand', fx: { cash: -3, hype: -4, planet: -2 }, note: 'Ostrand kids now smuggle Garage Glows in cereal boxes.' } },

  { id: 't_vallmora_flood', era: 4, who: 'envoy',
    text: "Floods in southern Vallmora. The power is out in six towns. Your engineers could fly out tonight with portable cells. It will cost you, and it's dangerous.",
    yes: { label: 'Send the team', fx: { planet: 8, team: -4, cash: -6, hype: 3 }, note: 'Six towns light up. Your engineers come home heroes, and very damp.' },
    no: { label: 'Send money only', fx: { cash: -4, team: 2, hype: -3 } } },

  { id: 't_pell_islands', era: 4, who: 'buyer',
    text: "The Pell Islands run on diesel ships. Smelly, loud, pricey. They'd switch to your batteries, but they need them in six weeks, not six months.",
    yes: { label: 'Rush the order', fx: { cash: 7, planet: 5, team: -6, tech: -3 } },
    no: { label: 'Six months, properly', fx: { tech: 4, cash: -3, hype: -3 } } },

  { id: 't_university', era: 4, who: 'worker',
    text: "Brightwater University will name a building after you if you fund it. Or we could fund fifty scholarships for kids from Tinker Lane instead.",
    yes: { label: 'Fund scholarships', fx: { tech: 4, planet: 4, hype: -3, cash: -5 }, note: 'One of them is the yoghurt pot girl. Of course it is.' },
    no: { label: 'Name on a building', fx: { hype: 6, backers: 3, cash: -6, team: -2 } } },

  { id: 't_documentary', era: 4, who: 'worker',
    text: "A film crew wants to follow you for a year. 'From Garage To Glory'. Cameras in every meeting. Even the awkward ones.",
    yes: { label: 'Roll cameras', fx: { hype: 8, team: -5, tech: -3 }, note: 'Episode three is just you losing your keys. It is the most popular one.' },
    no: { label: 'No cameras', fx: { team: 4, hype: -4 } } },

  { id: 't_robot_mascot', era: 4, who: 'pem',
    text: "I built a robot mascot! It's called Sparky. It waves, it dances, it occasionally sets off the fire alarm. It's very good for morale!",
    yes: { label: 'Hire Sparky', fx: { team: 4, hype: 4, backers: -3, cash: -3 }, note: 'Sparky sets off the alarm on day one. Everyone gets a free outdoor lunch.' },
    no: { label: 'Unplug Sparky', fx: { backers: 3, team: -3 } } },

  { id: 't_tower_heat', era: 4, who: 'worker',
    text: "The tower's glass walls bake us in summer. Air-con costs a fortune and eats power. Or we cover the south side in solar panels and blinds.",
    yes: { label: 'Panels and blinds', fx: { planet: 6, cash: -7, tech: 3 } },
    no: { label: 'Crank the air-con', fx: { team: 4, planet: -6, cash: -3 } } },

  { id: 't_data_center', era: 4, who: 'dot',
    text: "Our servers are too hot and too thirsty. We could move them to the cold north of Duskmere. Cheaper, greener. But further from me, and I like hugging them.",
    yes: { label: 'Move to Duskmere', fx: { planet: 5, cash: 4, team: -4, tech: -3 } },
    no: { label: 'Keep them close', fx: { tech: 4, cash: -5, planet: -3 }, note: 'Dot hugs a server. It is warm. She is happy.' } },

  { id: 't_rival_copy', era: 4, who: 'buyer',
    text: "There's a company in Kestria selling 'Garij Glo' lamps. Same design, cheaper, and they explode a little. Customers think they're yours.",
    yes: { label: 'Sue the copycats', fx: { cash: -6, planet: 3, backers: 3 } },
    no: { label: 'Make ours cheaper', fx: { cash: -4, hype: 4, team: -3 }, note: 'Yours become cheaper than the fakes. The fakes stop. And stop exploding.' } },

  { id: 't_strike_threat', era: 4, who: 'worker', need: f => f.union,
    text: "The union you helped set up at the factory is asking for a seat on the board. One worker, one vote. You did say 'we're all in this together'.",
    yes: { label: 'Give them a seat', fx: { team: 8, backers: -6, hype: 2 }, note: 'The worker on the board asks the best question of the meeting.' },
    no: { label: 'Not on the board', fx: { backers: 4, team: -7 } } },

  { id: 't_worker_council', era: 4, who: 'worker', need: f => !f.union,
    text: "Some of us want to start a union. Not because we hate you. Because we're big now, and big companies forget people. We'd like to stop that happening.",
    yes: { label: 'Support it', fx: { team: 7, backers: -5, cash: -3 } },
    no: { label: 'Please don\'t', fx: { backers: 4, team: -6, hype: -3 }, note: 'The news gets out. It is not a good headline.' } },

  { id: 't_ipo_fair', era: 4, who: 'buyer', need: f => f.ipoFair,
    text: "I bought your shares on IPO day because you kept the price fair for little people like me. I've made a bit. I want to say thank you. Here's a pie.",
    yes: { label: 'Eat the pie', fx: { team: 4, hype: 3, tech: -2 }, note: 'It is a very good pie. You share it with floor 40.' },
    no: { label: 'Can\'t accept gifts', fx: { backers: 3, hype: -3 }, note: 'Compliance is happy. The pie is sad.' } },

  { id: 't_share_buyback', era: 4, who: 'quill',
    text: "Let's spend some spare cash buying back our own shares. The price goes up, the board is happy, I am happy. Nobody is unhappy. Except the research budget.",
    yes: { label: 'Buy back shares', fx: { backers: 8, cash: -6, tech: -4 } },
    no: { label: 'Fund research', fx: { tech: 6, backers: -5, planet: 3 } } },

  { id: 't_board_coup', era: 4, who: 'quill',
    text: "Some on the board think a 'proper CEO' should run the company now. Someone with grey hair and a firm handshake. I'm only telling you because I like you.",
    yes: { label: 'Win them over', fx: { backers: 6, cash: -5, tech: -3 }, note: 'Seven dinners. Eleven golf games. You hate golf. You win.' },
    no: { label: 'Let them try', fx: { backers: -7, team: 5, hype: 3 }, note: 'The staff sign a letter: no you, no us. The board backs down.' } },

  { id: 't_charity_gala', era: 4, who: 'mayor',
    text: "The Brightwater Gala! Everyone will be there. Well. Everyone rich. Buy a table and you'll sit next to three ministers and a duke.",
    yes: { label: 'Buy a table', fx: { backers: 6, cash: -6, planet: -3 }, note: 'The duke tells you about his moat for two hours.' },
    no: { label: 'Fund the food bank', fx: { planet: 5, backers: -4, hype: 2 } } },

  { id: 't_mayor_election', era: 4, who: 'mayor',
    text: "Election year! I'd love your endorsement. In return, I'll make sure the Observatory Hill land is... available. For a reactor, say.",
    yes: { label: 'Endorse the mayor', fx: { backers: 5, hype: -4, planet: -3 }, note: 'You get the land deal. You also get a lot of angry letters.' },
    no: { label: 'Stay neutral', fx: { team: 3, backers: -4 }, note: 'The mayor smiles very hard. The smile does not reach her eyes.' } },

  { id: 't_blackout_report', era: 4, who: 'juno',
    text: "I've got Halberd's own repair reports. They had the parts to fix the grid for twenty years. They chose not to. I need your engineers to check them.",
    yes: { label: 'Check the reports', fx: { tech: -3, hype: 6, backers: -5 }, note: 'Your engineers go pale. The reports are real.' },
    no: { label: 'Too dangerous', fx: { backers: 3, planet: -4, team: -2 } } },

  { id: 't_stranger_streetlight', era: 4, who: 'stranger',
    text: "Your tower's car park lights. They flicker. I could fix them, at night. No pay. I like fixing lights. I've had a lot of practice.",
    yes: { label: 'Yes, please', fx: { tech: 3, planet: 3, backers: -3 }, set: 'nightSeen', note: 'In the morning, every light works. A spanner is left behind, like Bram\'s.' },
    no: { label: 'Use our contractor', fx: { cash: -4, backers: 3 }, note: 'The stranger tips their hat and walks off toward the river.' } },

  { id: 't_heatwave', era: 4, who: 'worker',
    text: "Heatwave! Brightwater's grid is wobbling. We could share the tower's backup batteries with the old people's homes on River Road. We'd run short ourselves.",
    yes: { label: 'Share the batteries', fx: { planet: 7, team: 3, tech: -4, cash: -3 }, note: 'The homes stay cool. Floor 40 sweats. Nobody minds.' },
    no: { label: 'Keep the tower safe', fx: { tech: 3, hype: -6, planet: -3 } } },

  { id: 't_flying_taxi', era: 4, who: 'ravi', need: f => !f.raviFriend && !f.raviFoe,
    text: "Ravi Kettle, still here! I'm building flying taxis. I just need batteries. Lots. Light ones. Yours. Mates' rates? We're basically mates now.",
    yes: { label: 'Mates\' rates', fx: { hype: 5, cash: -5, planet: -3 }, note: 'A flying taxi lands on your roof. It is mostly a shed with a fan.' },
    no: { label: 'Full price, Ravi', fx: { cash: 5, hype: -3, team: -2 } } },

  { id: 't_research_open', era: 4, who: 'dot',
    text: "We've cracked a new battery recipe. We could patent it and charge everyone, or publish it free so the whole world can use it.",
    yes: { label: 'Publish it free', fx: { planet: 8, hype: 5, backers: -7, cash: -3 }, note: 'Scientists in nine countries send you thank-you notes. The board sends a frown.' },
    no: { label: 'Patent it', fx: { cash: 7, backers: 5, planet: -4, hype: -2 } } },

  { id: 't_mine_deal', era: 4, who: 'buyer',
    text: "We sell the rare metal your batteries need. Cheap! Don't ask about the mine. Really. Don't. It's... a very big hole.",
    yes: { label: 'Buy it cheap', fx: { cash: 7, planet: -8, hype: -3 } },
    no: { label: 'Find a clean source', fx: { cash: -6, planet: 5, tech: -2 } } },

  { id: 't_recycling', era: 4, who: 'kid',
    text: "My school collected four thousand old Garage Glow lamps! Can you recycle them? We made a sign. It says PLEASE in very big letters.",
    yes: { label: 'Build a recycling line', fx: { planet: 7, cash: -6, hype: 3 } },
    no: { label: 'Send a thank-you card', fx: { hype: -4, cash: 2 }, note: 'The kids put the card on the pile of lamps. It looks very sad.' } },

  { id: 't_tax_haven', era: 4, who: 'quill',
    text: "We could move our headquarters, on paper only, to the sunny islands of Corvo. No taxes! The tower stays here. It's just a little fib with a palm tree.",
    yes: { label: 'Move to Corvo', fx: { cash: 9, hype: -6, planet: -3 }, note: 'Brightwater finds out. Auntie Sol does not speak to you for a week.' },
    no: { label: 'Pay our taxes', fx: { cash: -5, hype: 3, backers: -3 } } },

  { id: 't_interns_rocket', era: 4, who: 'worker',
    text: "The interns built a small rocket for the summer fair. It's 'very safe'. It's also aimed at Halberd's billboard across the river.",
    yes: { label: 'Launch it (safely)', fx: { hype: 6, team: 4, backers: -5, planet: -2 }, note: 'It hits the billboard. Confetti. Halberd sends a lawyer and a fruit basket.' },
    no: { label: 'Aim it at the sky', fx: { team: -2, tech: 3, hype: 2 } } },

  { id: 't_ceo_book', era: 4, who: 'worker',
    text: "A publisher wants your life story. 'Sun In A Jar: My Journey'. They'll pay well. But you'd have to talk about Grandma Nell.",
    yes: { label: 'Write it', fx: { cash: 6, hype: 5, tech: -4 }, note: 'You write a chapter about the garage lamp. Then sit very still for a while.' },
    no: { label: 'Keep it private', fx: { team: 3, hype: -3, cash: -2 } } },

  { id: 't_reactor_site', era: 4, who: 'dot',
    text: "Where do we build the full Lantern? The cheap option is an empty field in Ostrand. The meaningful option is right here in Brightwater.",
    yes: { label: 'Here in Brightwater', fx: { hype: 5, planet: 3, cash: -7 } },
    no: { label: 'Cheap and far', fx: { cash: 6, hype: -5, planet: -3 }, note: 'Dot stares at you. You change your mind next week. It costs extra.' } },

  { id: 't_union_kestria', era: 4, who: 'minister', need: f => f.worldDeal, once: true,
    text: "Our deal is going well. Too well. My president would like the Lantern built in Kestria first. Not Brightwater. We would pay double.",
    yes: { label: 'Kestria first', fx: { cash: 10, backers: 5, hype: -6, team: -5 }, note: 'Brightwater feels betrayed. Dot locks herself in the server room.' },
    no: { label: 'Brightwater first', fx: { backers: -5, hype: 5, team: 4 }, note: 'The minister sighs. "Loyal. She was too." He does not explain.' } },

  { id: 't_ash_board', era: 4, who: 'ash',
    text: "My bank wants me to leave your board. Too close to you, they say. I'd stay if you asked. It might cost me my job.",
    yes: { label: 'Ask her to stay', fx: { backers: 5, team: 3, cash: -5 }, note: 'She stays. She also brings her own biscuits to every meeting now.' },
    no: { label: 'Let her go, kindly', fx: { backers: -6, cash: 3 }, note: 'She hugs you at the door. "Call me when you light it."' } },

  { id: 't_flag_day', era: 4, who: 'minister',
    text: "The King of Vallmora... sorry, wrong country. The President of Kestria wants a photo with you. It will annoy Ostrand a lot. That is partly the point.",
    yes: { label: 'Take the photo', fx: { backers: 5, hype: 4, planet: -3, team: -2 } },
    no: { label: 'Stay out of politics', fx: { backers: -4, team: 3 } } },

  { id: 't_noise', era: 4, who: 'buyer',
    text: "I live under your tower. Your helipad is so loud my parrot has learned to say 'chop-chop-chop'. It used to say 'hello darling'.",
    yes: { label: 'Close the helipad', fx: { planet: 5, backers: -4, team: 2 }, note: 'Six weeks later the parrot says "hello darling" again. You cry a little.' },
    no: { label: 'Buy her earmuffs', fx: { cash: -3, hype: -4, planet: -3 } } },

  { id: 't_space_power', era: 4, who: 'pem',
    text: "Solar mirrors in space! They beam power down to Earth! What could go wrong? I've only drawn it on a napkin. A big napkin, though.",
    yes: { label: 'Fund the napkin', fx: { tech: 5, cash: -8, planet: 4 }, note: 'Seven months later, the napkin is a real prototype. Mostly.' },
    no: { label: 'Stay on Earth', fx: { backers: 3, team: -2, tech: -2 } } },

  { id: 't_halberd_ad', era: 4, who: 'halberd',
    text: "We're running ads saying fusion is dangerous. Spooky music, scary glow, a crying owl. Unless you'd like to... come to an arrangement about Observatory Hill?",
    yes: { label: 'Fight back with ads', fx: { hype: 6, cash: -8, backers: -2 } },
    no: { label: 'Let the work speak', fx: { hype: -6, tech: 4, team: 2 }, note: 'The crying owl becomes a meme. Mostly against Halberd. Lucky.' } },
  );

  /* era 4: Vesper Crane in person, old friends, the notebook pages */
  CARDS.push(
  { id: 't_crane_first', era: 4, who: 'crane', once: true, need: f => !f.craneMet,
    text: "So you're Nell's grandchild. You have her stubbornness. And her habit of building things in rooms that are far too small. How is the garage?",
    yes: { label: 'Talk about the garage', fx: { team: 3, backers: -4 }, set: 'craneMet', note: 'His face does something strange when you mention the lamp in the window.' },
    no: { label: 'None of your business', fx: { hype: 4, backers: -3, team: 2 }, set: 'craneMet', note: '"Quite right," he says, and for a second he looks very old.' } },

  { id: 't_crane_again', era: 4, who: 'crane', once: true, need: f => f.craneMet,
    text: "We meet again. You've done well. Better than I did at your age. I'd like to say that without it sounding like a threat. I'm out of practice.",
    yes: { label: 'Shake his hand', fx: { backers: 5, team: -4, hype: -2 }, note: 'His hand is cold. He holds on a moment too long.' },
    no: { label: 'Keep your distance', fx: { team: 4, backers: -4 } } },

  { id: 't_crane_garage', era: 4, who: 'bram', once: true, need: f => f.craneMet,
    text: "Thought you should know. That Crane fellow was standing outside your garage last night. Just staring at the dead lamp. For an hour.",
    yes: { label: 'Go and talk to him', fx: { team: -3, backers: 4, hype: -2 }, note: 'He is gone when you get there. Only footprints in the frost.' },
    no: { label: 'Change the locks', fx: { cash: -3, team: 3, tech: 2 } } },

  { id: 't_crane_cold', era: 4, who: 'crane',
    text: "I own the grid. I own the cables. I own the judges' golf club. You own a lamp and a nice tower. Shall we be sensible, or shall we be brave?",
    yes: { label: 'We\'ll be brave', fx: { hype: 6, backers: -6, planet: 3 } },
    no: { label: 'Let\'s be sensible', fx: { backers: 6, hype: -5, team: -3 }, note: 'He nods. "She always chose brave. I always chose sensible. Look at us."' } },

  { id: 't_crane_lunch', era: 4, who: 'crane', once: true,
    text: "Lunch. Just the two of us. No lawyers, no cameras. I have something to say that I've never said out loud. Your grandmother would hate the restaurant.",
    yes: { label: 'Go to lunch', fx: { backers: 3, team: -3 }, call: 't_crane_lunch_back', note: 'You book the table. Dot makes you wear a hidden microphone.' },
    no: { label: 'Not alone with you', fx: { team: 3, backers: -4 }, note: '"Of course," he says. "Of course."' } },

  { id: 't_crane_lunch_back', era: 4, who: 'crane', back: true, once: true,
    text: "He talks for an hour about the old cannery. As he stands, a folded page falls from his coat. His handwriting. He hasn't noticed.",
    yes: { label: 'Read it, give it back', fx: { team: 3, backers: -3, hype: -2 }, page: 17, note: 'He sees you read it. He takes it back. He says nothing at all.' },
    no: { label: 'Give it to Juno', fx: { hype: 7, backers: -6, team: -3 }, page: 17, note: 'The page is on every front page. Crane cancels three meetings.' } },

  { id: 't_juno_diary', era: 4, who: 'juno', once: true, need: f => f.juno,
    text: "A Halberd cleaner found this in a shredder bag and brought it to me. It's in Crane's handwriting. It's... not what I expected. Do you want to read it?",
    yes: { label: 'Read it', fx: { team: -3, hype: 3, backers: -3 }, page: 17, note: 'You read it twice. Juno decides not to print it. "Some things are just sad."' },
    no: { label: 'It\'s private', fx: { team: 3, hype: -3 } } },

  { id: 't_auction', era: 4, who: 'gus', once: true,
    text: "There's an auction of old junk from the cannery basement. A big rusty magnet, stamped M&C. Halberd is bidding too. Want me to bid for you?",
    yes: { label: 'Win it, any price', fx: { cash: -8, tech: 4, backers: -2 }, page: 18, note: 'Inside the magnet casing: a page, rolled tight. The full-size Lantern.' },
    no: { label: 'Let Halberd have it', fx: { cash: 3, tech: -3, team: -3 }, note: 'Halberd melts it down. Gus goes very quiet.' } },

  { id: 't_pem_scale', era: 4, who: 'pem', once: true,
    text: "Let me build a working scale model of the full Lantern in the lobby. Tiny! Safe-ish! It will prove the design to the board. Or prove something.",
    yes: { label: 'Build the model', fx: { cash: -6, tech: 4 }, call: 't_pem_scale_back', note: 'Pemberton moves into the lobby with a sleeping bag and nine toolboxes.' },
    no: { label: 'Not in the lobby', fx: { tech: -3, team: -3, backers: 3 } } },

  { id: 't_pem_scale_back', era: 4, who: 'pem', back: true, once: true,
    text: "The model is finished. Everyone gathers in the lobby. Pemberton taps a dial, mutters 'please', and flips the switch.",
    res: { on: 'tech', base: .5,
      win: { text: "It hums. A tiny ring of light, steady as a heartbeat. Pemberton sobs. Tucked in his old notes, a page he copied from Nell years ago: the full-size design.", fx: { tech: 7, backers: 5, hype: 4 }, page: 18 },
      lose: { text: "It hums, then squeals, then fills the lobby with pink smoke. The board coughs. Pemberton bows anyway. Back to the drawing board.", fx: { backers: -6, planet: -3, tech: 3 } } } },

  { id: 't_ash_box', era: 4, who: 'ash', once: true,
    text: "Strange news. Riverbank Savings has a deposit box rented by N. Marrow. Someone has paid the rent in cash every year for thirty years. You're family. Shall I open it?",
    yes: { label: 'Open the box', fx: { team: 3, cash: -4, backers: -2 }, page: 19, note: 'One page inside. And a pressed flower from Observatory Hill.' },
    no: { label: 'Leave it sealed', fx: { backers: 4, team: -3 }, note: 'The next year, the rent arrives again. In cash. Slightly damp.' } },

  { id: 't_summit', era: 4, who: 'envoy', once: true,
    text: "The World Energy Summit in Vallmora. Forty nations. We'd like you to speak. Halberd is speaking too, right before you. They're very good at speeches.",
    yes: { label: 'Write a big speech', fx: { cash: -4, team: -3, hype: 3 }, call: 't_summit_back', note: 'You write nine drafts. Dot rewrites the jokes.' },
    no: { label: 'Stay home and build', fx: { tech: 5, hype: -4, backers: -3 } } },

  { id: 't_summit_back', era: 4, who: 'envoy', back: true, once: true,
    text: "Halberd's speech gets polite applause. Then it's your turn. Forty nations, a thousand cameras, and a glass of water that is shaking slightly.",
    res: { on: 'hype', base: .5,
      win: { text: "They stand and cheer. Afterwards an old interpreter gives you a page: 'Your grandmother spoke here once. She left this on the lectern.'", fx: { backers: 7, hype: 5, planet: 4 }, page: 19 },
      lose: { text: "You knock over the water, mix up your cards and call the summit a 'sumpit'. Halberd's rep laughs into a napkin. Next time.", fx: { hype: -6, backers: -5 } } } },

  { id: 't_kestria_hospitals', era: 4, who: 'minister', once: true,
    text: "Kestria's hospitals lose power every winter. Help us and our government will owe you, and so will every nurse in my country. It will not be cheap or easy.",
    yes: { label: 'Power the hospitals', fx: { cash: -7, team: -3, planet: 4 }, set: 'worldDeal', call: 't_kestria_hospitals_back', note: 'Your engineers pack thermal socks and fly east.' },
    no: { label: 'Not our country', fx: { backers: 3, hype: -4, planet: -3 } } },

  { id: 't_kestria_hospitals_back', era: 4, who: 'minister', back: true, once: true,
    text: "Midwinter in Kestria. The worst storm in fifty years hits the capital. Every hospital switches over to your power cells at once.",
    res: { on: 'tech', base: .5,
      win: { text: "Not one light flickers. A nurse sends a photo of a newborn under your lamp. The minister pins a medal on Dot, who pretends not to cry.", fx: { planet: 8, backers: 6, hype: 5 } },
      lose: { text: "Two wards go dark for an hour. Nobody is hurt, but the papers are furious and the minister stops answering your calls.", fx: { backers: -7, hype: -6, cash: -4 } } } },

  { id: 't_ravi_friend', era: 4, who: 'ravi', once: true, need: f => f.raviFriend,
    text: "Old friend! I'll be honest, I'm in trouble. My flying taxi company is sinking. Do a joint launch with me? My charm, your tech. I won't let you down. Again.",
    yes: { label: 'Help Ravi', fx: { cash: -6, team: -2, hype: 3 }, call: 't_ravi_friend_back' },
    no: { label: 'Can\'t this time', fx: { team: -3, cash: 3 }, note: 'Ravi says he understands. His shades hide his eyes.' } },

  { id: 't_ravi_friend_back', era: 4, who: 'ravi', back: true, once: true,
    text: "Launch day for Kettle Sky. Your batteries, his taxis. A hundred reporters watch the first one lift off over the river.",
    res: { on: 'hype', base: .55,
      win: { text: "It flies perfectly. Ravi lands on your roof and hugs you in front of everyone. 'I owe you everything. And I know where Halberd hides its secrets.'", fx: { hype: 7, cash: 5, backers: 4 }, set: 'emberClue' },
      lose: { text: "It flies... into a pigeon convention. Nobody is hurt, the pigeons are furious, and your logo is on the wreck.", fx: { hype: -6, backers: -5, planet: -3 } } } },

  { id: 't_ravi_foe', era: 4, who: 'ravi', once: true, need: f => f.raviFoe,
    text: "Remember me? I've bought every house on Tinker Lane. Every one. Except your garage. Sell it to me, or I'll build a car park round it. A loud one.",
    yes: { label: 'Fight for the garage', fx: { cash: -6, backers: -3, team: 3 }, call: 't_ravi_foe_back', note: 'The neighbours start a petition. Auntie Sol signs it nine times.' },
    no: { label: 'Offer him a truce', fx: { backers: 3, team: -5, hype: -3 }, note: 'Ravi laughs. He takes the truce. He keeps the houses.' } },

  { id: 't_ravi_foe_back', era: 4, who: 'ravi', back: true, once: true,
    text: "Court day. Ravi's lawyers against yours, and half of Tinker Lane in the public seats with banners. The judge asks for quiet. Nobody is quiet.",
    res: { on: 'backers', base: .5,
      win: { text: "The judge rules Tinker Lane is a historic street. Ravi has to sell the houses back, cheap. He leaves muttering. Bram claps so loudly he is told off.", fx: { team: 7, hype: 5, planet: 4 } },
      lose: { text: "Ravi keeps the houses. The car park goes up. The garage stays, but now it smells of exhaust and has a parking meter outside.", fx: { team: -6, planet: -5, hype: -3 } } } },

  { id: 't_stranger_page', era: 4, who: 'stranger', once: true,
    text: "Delivery for the top floor. No, I won't say who from. No, I won't take a tip. Yes, it's important. It has been waiting thirty years. Open it somewhere quiet.",
    yes: { label: 'Open it now', fx: { team: -3, backers: -3, tech: 3 }, page: 20, set: ['emberClue', 'nightSeen'], note: 'River. Gear. Star. And now you know where they are.' },
    no: { label: 'Security, please', fx: { backers: 3, team: -3 }, note: 'Security finds an empty corridor and a wet footprint. The parcel is gone.' } },

  { id: 't_gus_symbols', era: 4, who: 'gus', once: true, need: f => f.gus,
    text: "I remembered something. Nell used to draw three little pictures on her lunch box. A wave, a cog, a star. I asked once. She said 'that's where the treasure is'.",
    yes: { label: 'Tell me everything', fx: { team: 3, cash: -3, tech: 3 }, set: 'emberClue', note: 'Gus talks till midnight. You take eleven pages of notes.' },
    no: { label: 'Later, Gus', fx: { backers: 3, team: -4 }, note: 'Gus nods. "Later\'s what we always say. Later\'s a liar."' } },

  { id: 't_bram_gear', era: 4, who: 'bram', once: true, need: f => f.bram && !f.gus,
    text: "Been meaning to say. That lock on your grandmother's workbench. It's shaped like a gear. Never had the right key. Reckon the key's somewhere wet.",
    yes: { label: 'Somewhere wet?', fx: { team: 4, tech: 3, cash: -3 }, set: 'emberClue', note: '"River, maybe," says Bram. "She loved the old dam."' },
    no: { label: 'Leave it locked', fx: { backers: 3, team: -3, tech: -2 } } },

  { id: 't_lamp_memory', era: 4, who: 'dot', once: true, need: f => f.lamp0,
    text: "Remember the night in the garage when you tried the window lamp? It flickered. Just once. I've been thinking. Maybe it's not broken. Maybe it's wired to something.",
    yes: { label: 'Trace the wires', fx: { tech: 5, team: 3, cash: -5 }, note: 'The wire runs under the floor and stops at the workbench. Interesting.' },
    no: { label: 'It\'s just an old lamp', fx: { backers: 3, tech: -3 } } },
  );

  /* era 4: crises and gambles */
  CARDS.push(
  { id: 't_cx_dark1', era: 4, who: 'mayor', crisis: true, once: true,
    text: "The whole grid just collapsed! All of Brightwater is dark, the hospital included. Halberd says it will take a week. A WEEK. What can you do?",
    yes: { label: 'Power the hospital', fx: { tech: -5, cash: -5, planet: 6 }, next: 't_cx_dark2', note: 'Your trucks roar across the city with battery stacks.' },
    no: { label: 'Protect the tower', fx: { tech: 3, hype: -7, team: -3 }, next: 't_cx_dark2', note: 'The tower glows alone above a dark city. It does not look good.' } },

  { id: 't_cx_dark2', era: 4, who: 'halberd', crisis: true, back: true,
    text: "Halberd is on TV blaming YOU. 'Unsafe fusion experiments overloaded the grid.' It's a lie. But people are scared and cold, and scared people believe things.",
    yes: { label: 'Show them the data', fx: { tech: -3, backers: -4, hype: 5 }, next: 't_cx_dark3' },
    no: { label: 'Help first, talk later', fx: { planet: 5, hype: -5, cash: -4 }, next: 't_cx_dark3', note: 'You stay quiet and keep working. Some people notice. Some do not.' } },

  { id: 't_cx_dark3', era: 4, who: 'juno', crisis: true, back: true,
    text: "Day three. I've proof Halberd had the parts to fix the grid in their warehouse the whole time. Go live with me tonight, and Halberd will never forgive you.",
    yes: { label: 'Go live tonight', fx: { hype: 8, backers: -7, planet: 4 }, note: 'Halberd fixes the grid by morning. Funny, that.' },
    no: { label: 'Keep it quiet', fx: { backers: 5, hype: -5, team: -4 }, note: 'The lights come back on day seven. Juno does not call for a month.' } },

  { id: 't_cx_leak1', era: 4, who: 'dot', crisis: true, once: true,
    text: "Someone posted half the Halo Coil plans online an hour ago. Every lab in the world is downloading them. It came from inside the tower.",
    yes: { label: 'Take it down now', fx: { cash: -6, tech: 4, hype: -3 }, next: 't_cx_leak2', note: 'Lawyers, hackers and one very angry Dot work all night.' },
    no: { label: 'Let it spread', fx: { tech: -6, planet: 4, backers: -4 }, next: 't_cx_leak2', note: 'Half a coil is no use to anyone. You hope.' } },

  { id: 't_cx_leak2', era: 4, who: 'worker', crisis: true, back: true,
    text: "It was me. Halberd paid off my mum's house. I'm so sorry. I'll go to the police if you want. Or... I could feed Halberd lies, if you let me stay.",
    yes: { label: 'Let them stay', fx: { team: 4, tech: 4, backers: -6 }, note: 'Halberd spends a fortune on a coil design that is mostly a toaster.' },
    no: { label: 'Call the police', fx: { backers: 5, team: -6, hype: 2 }, note: 'The office is very quiet for a week.' } },

  { id: 't_gm_live_demo', era: 4, who: 'pem', gamble: true, once: true,
    text: "A live test of a mini Lantern on world TV! If it works, the whole planet believes. If it doesn't, the whole planet laughs. Coin flip, honestly.",
    yes: { label: 'Go live!', win: { fx: { hype: 12, backers: 8, tech: 4 }, note: 'A tiny star glows on a billion screens. Grown-ups weep. Kids cheer.' },
      lose: { fx: { hype: -12, backers: -8, tech: -3 }, note: 'It goes pop. A billion people see Pemberton\'s eyebrows go grey.' } },
    no: { label: 'Test in private', fx: { tech: 4, hype: -5 } } },

  { id: 't_gm_shares', era: 4, who: 'quill', gamble: true,
    text: "Halberd's shares have dropped. We could secretly buy a big chunk. If they keep falling, we lose a fortune. If they rise, we get a say in how Halberd runs.",
    yes: { label: 'Buy Halberd shares', win: { fx: { backers: 10, cash: 8, planet: 3 }, note: 'You get a seat at Halberd\'s table. Crane looks almost impressed.' },
      lose: { fx: { cash: -12, backers: -6 }, note: 'Halberd shares sink like a stone. So does Mr. Quill\'s mood.' } },
    no: { label: 'Keep our cash safe', fx: { cash: 3, backers: -4 } } },

  { id: 'boss_4', era: 4, who: 'crane', boss: true,
    text: "I'm tired. Merge with Halberd. Marrow and Crane again. In a year it's all yours: the grid, the money, the city. It's what she and I almost had. Say yes.",
    yes: { label: 'Merge with Halberd', fx: { cash: 15, backers: 12, team: -10 }, end: 'crane' },
    no: { label: 'No. We build it.', fx: { backers: -8, hype: 8, planet: 5 }, note: '"She said exactly that," Crane whispers. "Same words." Up to the hill.' } },
  );

  /* ===== ERA 5: THE REACTOR ===== */
  CARDS.push(
  { id: 'r_moss_hill', era: 5, who: 'moss', once: true,
    text: "I've kept Observatory Hill for forty years. Your grandmother came here every clear night. If you build the Lantern here, build it so the stars can still be seen.",
    yes: { label: 'Keep the sky dark', fx: { planet: 6, tech: -4, cash: -4 }, note: 'Shielded lights, low walls. Moss shakes your hand with both of his.' },
    no: { label: 'Floodlights, sorry', fx: { tech: 5, planet: -5, hype: -2 }, note: 'Moss nods slowly and closes his telescope dome early.' } },

  { id: 'r_moss_telescope', era: 5, who: 'moss',
    text: "The builders keep bumping my old telescope. It is 120 years old. It has seen comets. Could we move it, carefully, to the museum?",
    yes: { label: 'Move it carefully', fx: { cash: -5, planet: 3, team: 3 }, note: 'Nine people, one crane, zero bumps. Moss holds his breath for an hour.' },
    no: { label: 'Work around it', fx: { tech: -4, planet: -3 }, note: 'Every lorry does a seventeen-point turn around the dome.' } },

  { id: 'r_road', era: 5, who: 'worker',
    text: "The road up Observatory Hill is a goat path. Our lorries keep getting stuck. A proper road costs a lot and cuts through the old orchard.",
    yes: { label: 'Build the road', fx: { tech: 5, planet: -6, cash: -5 } },
    no: { label: 'Use small trucks', fx: { team: -4, cash: -3, planet: 3 }, note: 'Four thousand small trips. The goats are not happy either.' } },

  { id: 'r_orchard', era: 5, who: 'kid',
    text: "There are owls in the old orchard on the hill. Real ones! My gran says they've been there since forever. Please don't knock it down for your car park.",
    yes: { label: 'Save the orchard', fx: { planet: 7, cash: -5, team: -2 }, note: 'The owls hoot their approval. Probably. It is hard to tell with owls.' },
    no: { label: 'We need the parking', fx: { tech: 3, cash: 3, planet: -6, hype: -3 } } },

  { id: 'r_cooling', era: 5, who: 'dot',
    text: "The Lantern runs hot. We need cooling water. We can pipe it from the river, which is easy, or build a closed loop, which is clean and very, very expensive.",
    yes: { label: 'Closed loop', fx: { planet: 7, cash: -9 } },
    no: { label: 'Pipe from the river', fx: { cash: 4, planet: -7, tech: 2 }, note: 'The fish downstream are now slightly warmer. Some of them seem to like it.' } },

  { id: 'r_night_shift', era: 5, who: 'worker',
    text: "We're behind schedule. We could work through the night with floodlights, or keep normal hours and finish a month late.",
    yes: { label: 'Night shifts', fx: { tech: 6, team: -6, planet: -2 } },
    no: { label: 'Finish late', fx: { team: 5, backers: -5, hype: -2 } } },

  { id: 'r_safety_rail', era: 5, who: 'okafor',
    text: "The walkways round the reactor chamber have no proper rails. I can't sign off until they do. Two weeks, at least. I'm not moving on this.",
    yes: { label: 'Install the rails', fx: { cash: -5, team: 3, backers: -3 } },
    no: { label: 'Argue the point', fx: { backers: -5, tech: 2, team: -3 }, note: 'You lose the argument. You still install the rails. And lose a week.' } },

  { id: 'r_okafor_friend', era: 5, who: 'okafor', need: f => f.okafor, once: true,
    text: "I've inspected you since the factory. Strict, every time. I want you to know: if anyone can do this safely, it's your lot. Don't make me regret saying that.",
    yes: { label: 'We won\'t let you down', fx: { team: 4, backers: 4, cash: -4 }, note: 'She almost smiles. Almost.' },
    no: { label: 'Can we skip a check?', fx: { backers: -6, tech: 3, planet: -3 }, note: 'She stops almost smiling.' } },

  { id: 'r_ash_last_loan', era: 5, who: 'ash',
    text: "Riverbank Savings will lend you the last of what you need. But if the Lantern fails, the bank takes the tower. All forty floors. I need you to understand that.",
    yes: { label: 'Bet the tower', fx: { cash: 10, backers: 4, team: -4 }, note: 'You sign. Your hand is steady. Your stomach is not.' },
    no: { label: 'Find money elsewhere', fx: { backers: -5, cash: -3, hype: -2 } } },

  { id: 'r_quill_sell', era: 5, who: 'quill',
    text: "The board is nervous. A buyer will pay a fortune for half the Lantern's future power, now. Money in the bank. The city would pay them forever, though.",
    yes: { label: 'Sell half the power', fx: { cash: 10, backers: 6, planet: -7, hype: -3 } },
    no: { label: 'Not for sale', fx: { backers: -7, planet: 4, team: 3 } } },

  { id: 'r_quill_insure', era: 5, who: 'quill',
    text: "No insurer will cover a fusion reactor. Too new. One will, for a huge fee, if we put the company logo on their blimp. Yes, a blimp.",
    yes: { label: 'Pay for the blimp', fx: { cash: -7, backers: 6, planet: -3 }, note: 'The blimp floats over Brightwater. Kids wave at it every morning.' },
    no: { label: 'Go uninsured', fx: { backers: -6, cash: 3, team: -2 } } },

  { id: 'r_sol_feed', era: 5, who: 'sol',
    text: "Your builders eat cold sandwiches on a cold hill. Let me bring the dumpling truck up every day. You pay for the dumplings. I'll pay for the love.",
    yes: { label: 'Dumplings daily', fx: { team: 7, cash: -5, planet: -2 }, note: 'Productivity goes up by a third. Dot says the maths is undeniable.' },
    no: { label: 'Sandwiches are fine', fx: { team: -5, cash: 3 }, note: 'Auntie Sol brings them anyway, once a week, and tuts.' } },

  { id: 'r_sol_campers', era: 5, who: 'sol',
    text: "People are camping on the hill, darling. Hundreds. Families. They want to be here when it switches on. Shall I tell them to go home or bring more tents?",
    yes: { label: 'Bring more tents', fx: { hype: 7, planet: -3, cash: -4 }, note: 'The hill becomes a small, happy village. With a dumpling truck.' },
    no: { label: 'It\'s a building site', fx: { hype: -5, team: 2, tech: 2 } } },

  { id: 'r_pem_doorbell', era: 5, who: 'pem',
    text: "I've made the reactor a doorbell! When the plasma is happy, it plays a little tune. When it's unhappy, it plays a sad tune. Very useful! Mostly!",
    yes: { label: 'Install the doorbell', fx: { team: 4, tech: -3, hype: 3 }, note: 'The happy tune gets stuck in everyone\'s head for a month.' },
    no: { label: 'Use normal alarms', fx: { tech: 3, team: -3 } } },

  { id: 'r_pem_shield', era: 5, who: 'pem',
    text: "My new magnet shield is three times stronger and half the price. I've tested it on a kettle. The kettle is... still a kettle. Mostly. Shall we use it?",
    yes: { label: 'Use the new shield', fx: { tech: 7, cash: 3, backers: -5 }, note: 'The board asks for the kettle test report. It is a drawing of a kettle.' },
    no: { label: 'Stick to the old one', fx: { tech: -3, cash: -5, backers: 3 } } },

  { id: 'r_bram_welds', era: 5, who: 'bram',
    text: "These welds on the coil frame are sloppy. Robot did them. I could redo every one by hand. It'll take me a month. I'm not as quick as I was.",
    yes: { label: 'Bram redoes them', fx: { tech: 7, hype: 3, cash: -5 }, note: 'Every weld is perfect. He signs a tiny B on the last one.' },
    no: { label: 'They\'ll hold', fx: { tech: -5, cash: 3, team: -3 }, note: '"They\'ll hold," Bram repeats. "Famous last words."' } },

  { id: 'r_dot_tired', era: 5, who: 'dot',
    text: "Honest question. When this is done, can I go to university? I never went. I'd still work for you. I'd just like to learn something I don't already know.",
    yes: { label: 'Of course, go', fx: { team: 5, tech: -5, hype: 2 }, note: 'She hugs you so hard your back clicks. She stays till the switch-on.' },
    no: { label: 'I need you here', fx: { tech: 4, team: -6 }, note: 'She nods. She stops humming at her desk.' } },

  { id: 'r_juno_live', era: 5, who: 'juno',
    text: "I want to stream the build, live, all day, every day. Anyone in the world can watch. That includes Halberd. Every mistake, every win.",
    yes: { label: 'Stream it all', fx: { hype: 8, tech: -3, planet: -2 }, note: 'Thirty million viewers. Six million of them just watch the dumpling truck.' },
    no: { label: 'Weekly updates', fx: { hype: -4, tech: 3 } } },

  { id: 'r_juno_book', era: 5, who: 'juno', need: f => f.juno, once: true,
    text: "My book on Halberd comes out next week. Thirty years of the Dimming. It'll name names. It'll also mention the Lantern. Ready for the storm?",
    yes: { label: 'Publish, we\'re ready', fx: { hype: 6, planet: 4, backers: -6 }, note: 'The book sells out in a day. Halberd shares fall off a small cliff.' },
    no: { label: 'After the switch-on', fx: { backers: 4, hype: -4, team: -2 } } },

  { id: 'r_mayor_holiday', era: 5, who: 'mayor',
    text: "I'd like to make switch-on night a city holiday. Fireworks, a parade, a speech by me. A long speech. Your crew would have to work around it.",
    yes: { label: 'Make it a holiday', fx: { hype: 7, planet: -3, cash: -4 } },
    no: { label: 'Keep it simple', fx: { hype: -4, team: 3, backers: -2 }, note: 'The mayor writes the long speech anyway. Just in case.' } },

  { id: 'r_mayor_credit', era: 5, who: 'mayor',
    text: "Little request. When the Lantern switches on, could my face be on the big screen? Next to yours? Elections, you see. I'd make the hill a park forever.",
    yes: { label: 'Share the screen', fx: { backers: 5, planet: 4, hype: -5 }, note: 'The mayor practises her surprised face for weeks.' },
    no: { label: 'It\'s the city\'s night', fx: { hype: 4, backers: -5 } } },

  { id: 'r_halberd_road', era: 5, who: 'halberd',
    text: "Halberd owns the land at the bottom of Observatory Hill. We've decided to close our road. For repairs. For ten years. Unless you'd like to talk?",
    yes: { label: 'Build our own road', fx: { cash: -8, planet: -4, team: -2 } },
    no: { label: 'Talk to them', fx: { backers: 4, hype: -5, cash: -3 }, note: 'The talk costs money and pride. The road opens. Just.' } },

  { id: 'r_halberd_rumour', era: 5, who: 'halberd',
    text: "We're telling the papers your reactor could 'explode like a volcano'. It can't, of course. But people do love a volcano. Care to make this go away?",
    yes: { label: 'Open the gates', fx: { hype: 6, tech: -4, cash: -3 }, note: 'You give free tours. Kids poke the walls. No volcanoes found.' },
    no: { label: 'Ignore them', fx: { hype: -6, team: 3, tech: 2 } } },

  { id: 'r_halberd_snub2', era: 5, who: 'halberd', need: f => f.halberdSnub, once: true,
    text: "Mr. Crane says you've snubbed Halberd since the Shopfront. So the magnets you ordered from Duskmere? Halberd bought the factory. Delivery is 'delayed'.",
    yes: { label: 'Build our own', fx: { tech: 5, cash: -8, planet: -3 } },
    no: { label: 'Pay their price', fx: { cash: -6, backers: -3, hype: -3 }, note: 'You pay. Crane sends a note: "Business." Nothing else.' } },

  { id: 'r_crane_offer', era: 5, who: 'crane', need: f => !f.ember,
    text: "You don't have the Ember. Without it, your Lantern is a very large ornament. I can help you find it. Fifty-fifty. I've earned that, I think.",
    yes: { label: 'Fifty-fifty, then', fx: { cash: 6, backers: 5, team: -7, hype: -3 }, set: 'emberClue', note: 'He tells you one word. "River." Dot glares at you for an hour.' },
    no: { label: 'We\'ll find it alone', fx: { team: 4, backers: -4, tech: -2 } } },

  { id: 'r_union', era: 5, who: 'worker', need: f => f.union,
    text: "The union has voted. We'll work double shifts for the final month for free, if every worker gets a lamp from the first batch of Lantern power. A real one.",
    yes: { label: 'Lamps for all', fx: { team: 7, tech: 4, cash: -5 }, note: 'The vote is unanimous. Somebody starts singing. Nobody can stop them.' },
    no: { label: 'Pay them instead', fx: { cash: -7, team: 2, hype: -3 } } },

  { id: 'r_world_ministers', era: 5, who: 'minister', need: f => f.worldDeal,
    text: "Kestria kept its side of our deal. Now my president wants twelve Lanterns, built by you, in Kestria, by next year. And his name on the first one.",
    yes: { label: 'Promise twelve', fx: { cash: 9, planet: 4, team: -7, tech: -3 }, note: 'Dot\'s eye twitches. Twelve. Next year. She starts a list.' },
    no: { label: 'One at a time', fx: { backers: -6, team: 4 } } },

  { id: 'r_vallmora_share', era: 5, who: 'envoy',
    text: "Vallmora is watching. If your Lantern works, will you share the design with poorer countries? Free? You'd lose billions. You'd save... more.",
    yes: { label: 'Share it free', fx: { planet: 9, hype: 5, backers: -8, cash: -3 } },
    no: { label: 'License it fairly', fx: { cash: 6, backers: 5, planet: -5 }, note: 'The envoy nods politely. That is somehow worse than shouting.' } },

  { id: 'r_ostrand_spy', era: 5, who: 'stranger',
    text: "I am from Ostrand's government. Officially, I am a tourist. Unofficially, we'd pay very well for a copy of your coil plans. I have a lovely hat. Look.",
    yes: { label: 'Report the spy', fx: { backers: 5, tech: 3, hype: -3 }, note: 'Ostrand denies everything. The hat is returned to him by post.' },
    no: { label: 'Make a deal', fx: { cash: 9, tech: -7, team: -4 }, note: 'The money arrives. So do some very cold looks from Dot.' } },

  { id: 'r_kid_letter', era: 5, who: 'kid',
    text: "I'm nine. I have never seen my street with all its lights on at once. My mum says when your thing works, I will. Is that true? Please say it's true.",
    yes: { label: 'I promise', fx: { hype: 5, planet: 3, backers: -4 }, note: 'You pin her letter above the control desk. Everyone reads it.' },
    no: { label: 'I\'ll try my best', fx: { team: -2, backers: 3, hype: -3 } } },

  { id: 'r_kid_names', era: 5, who: 'kid', once: true,
    text: "Our school wants to write every pupil's name on a little brass tag and put them inside the Lantern. So we're part of it. All 4,000 of us. Can we?",
    yes: { label: 'Every single name', fx: { hype: 6, team: 3, tech: -4, cash: -3 }, note: 'The tags fill a whole wall of the chamber. It shines.' },
    no: { label: 'A plaque outside', fx: { tech: 3, hype: -4 } } },

  { id: 'r_gus_tea', era: 5, who: 'gus', need: f => f.gus,
    text: "I made a flask of tea. Same flask I took to the cannery on Night 41. Let me stand on the hill when you switch it on. That's all I'm asking.",
    yes: { label: 'Front row for Gus', fx: { team: 5, hype: 3, backers: -3 }, note: 'Gus polishes the flask every day until the switch-on.' },
    no: { label: 'Safety rules, Gus', fx: { backers: 3, team: -5 }, note: 'He nods. You change your mind that night and save him a chair.' } },

  { id: 'r_bram_old', era: 5, who: 'bram', need: f => f.bram,
    text: "I'm seventy-eight. Knees like rusty hinges. But I promised Nell I'd see her Lantern lit. So I'll carry cables till my arms fall off. Don't argue.",
    yes: { label: 'Let him help', fx: { team: 6, tech: 3, cash: -3 }, note: 'He carries one cable, then teaches twenty apprentices how to carry the rest.' },
    no: { label: 'Make him a chair', fx: { team: -3, tech: -2, planet: 2 }, note: 'He sits in it. Grumbling. Supervising. Loudly.' } },

  { id: 'r_power_lines', era: 5, who: 'dot',
    text: "Big problem. Halberd owns every power line in the city. Our Lantern can make light, but we need wires to carry it. New lines, or rent theirs?",
    yes: { label: 'Lay our own lines', fx: { cash: -9, planet: -3, team: -3, tech: 4 } },
    no: { label: 'Rent Halberd\'s lines', fx: { cash: -4, backers: 4, hype: -5 }, note: 'Crane himself signs the rental papers. His pen hesitates.' } },

  { id: 'r_tritium', era: 5, who: 'pem',
    text: "The fuel mix! We could use cheap fuel from a Kestrian supplier with a messy record, or make our own from seawater. Slow. Clean. Pricey.",
    yes: { label: 'Make our own', fx: { planet: 7, cash: -7, tech: 3 } },
    no: { label: 'Buy it cheap', fx: { cash: 6, planet: -7, hype: -2 } } },

  { id: 'r_hill_fence', era: 5, who: 'okafor',
    text: "With all these campers, I need a security fence round the site. A big one. It'll look like a prison and the people won't love it. But it's safe.",
    yes: { label: 'Build the fence', fx: { backers: 5, hype: -5, planet: -3 } },
    no: { label: 'Volunteers instead', fx: { team: 4, backers: -5, hype: 3 }, note: 'Two hundred volunteers in yellow vests. One of them is Auntie Sol.' } },

  { id: 'r_overtime', era: 5, who: 'worker',
    text: "My daughter's school play is on Thursday. It's the night we test the magnets. I know it matters. But she's playing a tree. A very important tree.",
    yes: { label: 'Go see the tree', fx: { team: 5, tech: -4 }, note: 'She is the best tree. The magnet test goes fine without him. Just about.' },
    no: { label: 'We need you here', fx: { tech: 4, team: -5 } } },

  { id: 'r_press_doubt', era: 5, who: 'buyer',
    text: "I own a bakery under the hill. Everyone says your reactor might go bang. I'm not saying I believe it. But I've moved the cakes to my cousin's. Just in case.",
    yes: { label: 'Free tour for bakers', fx: { hype: 4, team: -2, cash: -3 }, note: 'She leaves the tour and moves the cakes straight back.' },
    no: { label: 'Send a leaflet', fx: { hype: -4, cash: 2, backers: 2 } } },

  { id: 'r_neighbour_power', era: 5, who: 'buyer',
    text: "When it works, can the houses on the hill get power first? We put up with the noise, the lorries, the campers. We feel we've earned it.",
    yes: { label: 'Hill homes first', fx: { planet: 5, team: 2, backers: -4 } },
    no: { label: 'Hospitals first', fx: { planet: 3, hype: -4, team: -2 }, note: 'Fair, they admit. Grumpily.' } },

  { id: 'r_budget', era: 5, who: 'ash',
    text: "We're over budget by a third. I can cut costs in two places: staff bonuses, or the safety review. Please don't choose the safety review.",
    yes: { label: 'Cut the bonuses', fx: { cash: 7, team: -7 } },
    no: { label: 'Cut the review', fx: { cash: 7, tech: -6, planet: -4 }, note: 'Ms. Ashgrove writes something in her little book. You don\'t want to know.' } },

  { id: 'r_merch', era: 5, who: 'worker',
    text: "Lantern merch! Mugs, hats, glowing keyrings. 'I Was There'. We'd make a fortune. Also, a mountain of plastic.",
    yes: { label: 'Make the merch', fx: { cash: 7, hype: 4, planet: -6 } },
    no: { label: 'No plastic tat', fx: { planet: 4, cash: -3, hype: -2 }, note: 'Auntie Sol sells hand-knitted Lantern hats instead. Sold out.' } },

  { id: 'r_scientist_doubt', era: 5, who: 'stranger',
    text: "I'm a professor of physics from Duskmere. I've checked your maths. I think there's an error on page 300. I could be wrong. I'm rarely wrong.",
    yes: { label: 'Check page 300', fx: { tech: 6, team: -3, cash: -4 }, note: 'There was an error. A tiny one. A tiny, very important one.' },
    no: { label: 'We trust our maths', fx: { tech: -5, team: 3, backers: 2 } } },

  { id: 'r_ravi_back', era: 5, who: 'ravi', need: f => f.raviFriend,
    text: "Kettle Sky has twenty flying taxis. On switch-on night, they could fly a lap of honour round the hill with lights on. Free. For old times' sake.",
    yes: { label: 'Fly, Ravi!', fx: { hype: 7, planet: -3, backers: -3 }, note: 'Ravi practises the lap fifty times. He waves every time.' },
    no: { label: 'Keep the sky clear', fx: { planet: 3, hype: -3, team: -2 } } },

  { id: 'r_ravi_revenge', era: 5, who: 'ravi', need: f => f.raviFoe,
    text: "I've bought the hilltop billboard. On switch-on night it'll show a giant clock counting how many seconds your reactor lasts. Pay me and it shows your logo.",
    yes: { label: 'Pay him off', fx: { cash: -7, hype: 3, planet: -3 } },
    no: { label: 'Let the clock run', fx: { hype: -5, team: 4, tech: 2 }, note: 'Your team now have something to prove. And they love proving things.' } },

  { id: 'r_weather', era: 5, who: 'moss',
    text: "My barometer says a cold, clear spell is coming in three weeks. Perfect for switch-on. After that, a month of fog. Can you be ready in three weeks?",
    yes: { label: 'Three weeks!', fx: { tech: -4, team: -5, hype: 5 } },
    no: { label: 'We\'ll wait out the fog', fx: { backers: -5, cash: -4, tech: 4 } } },

  { id: 'r_halberd_staff', era: 5, who: 'worker',
    text: "Six engineers from Halberd want to switch sides. They say they're sick of keeping the city dark. They could be spies. They could be heroes.",
    yes: { label: 'Welcome them', fx: { tech: 6, planet: 3, backers: -3 }, note: 'They are heroes. Mostly. One is a little bit of a spy, and confesses on day two.' },
    no: { label: 'Too risky', fx: { team: 3, tech: -3, hype: -2 } } },

  { id: 'r_shareholders', era: 5, who: 'quill', need: f => f.ipoFair,
    text: "The little shareholders from IPO day have written in. Thousands of them. They say: 'Don't sell out now. We're with you to the end.' Shall I read it at the board?",
    yes: { label: 'Read it out loud', fx: { backers: 5, team: 4, cash: -4 }, note: 'Mr. Quill gets something in his eye. He blames the dust.' },
    no: { label: 'Just file it', fx: { backers: -3, cash: 3, team: -2 } } },

  { id: 'r_power_test', era: 5, who: 'dot',
    text: "We could test the full coil at half power tonight, in secret. Or wait for Okafor's official go-ahead next week, which means doing it in front of everyone.",
    yes: { label: 'Secret test', fx: { tech: 6, backers: -6, planet: -2 }, note: 'It works. Okafor finds out anyway. She is not happy.' },
    no: { label: 'Wait for Okafor', fx: { backers: 4, tech: -3, team: -3 } } },
  );

  /* era 5: the hunt for the Ember (river, gear, star), the Halo Coil, the last pages */
  CARDS.push(
  { id: 'r_dam', era: 5, who: 'gus', w: 2, need: f => !f.river && !f.ember,
    text: "River, gear, star. The river's got to be the old dam. Nell used to eat her lunch on it. There's a gauge post with a wave carved on it. I'll show you.",
    yes: { label: 'Climb down the dam', fx: { team: 3, cash: -3, tech: -3 }, set: 'river', note: 'Behind a loose brick under the wave: a brass key, shaped like a gear.' },
    no: { label: 'No time for riddles', fx: { tech: 3, team: -4 }, note: 'Gus sighs. "It\'ll still be there. It\'s waited thirty years."' } },

  { id: 'r_workbench', era: 5, who: 'bram', w: 2, need: f => (f.river || f.emberClue) && !f.ember,
    text: "The gear. It's the lock on Nell's workbench, back in the garage. You've walked past it a thousand times. Got the key? Or shall I fetch my big hammer?",
    yes: { label: 'Open the workbench', fx: { tech: 6, team: 4, cash: -4, backers: -3 }, set: 'ember', page: 21, note: 'Inside, wrapped in a scarf, something glows warm as a cup of tea. The Ember.' },
    no: { label: 'Not yet', fx: { backers: 3, tech: -3 }, note: 'Bram puts the hammer down. "Whenever you\'re ready. She\'d wait."' } },

  { id: 'r_star', era: 5, who: 'moss', once: true, need: f => f.ember,
    text: "The star. Look up. Nell carved a tiny star on the very top stone of this hill, the night before she left. Right where you're building. She knew.",
    yes: { label: 'Put the Ember here', fx: { team: 5, planet: 4, cash: -4 }, note: 'River, gear, star. Done in order. Moss takes off his hat.' },
    no: { label: 'Keep it in the vault', fx: { backers: 4, team: -3, tech: 2 }, note: 'The vault is safer. The hill feels a little colder.' } },

  { id: 'r_ember_test', era: 5, who: 'dot', once: true, need: f => f.ember,
    text: "Let me test the Ember in the small chamber. One tiny spark, to see what it can really do. If I get it wrong, we could crack it. And there's only one.",
    yes: { label: 'Test it, carefully', fx: { cash: -4, team: -2 }, call: 'r_ember_test_back', note: 'Dot wears three pairs of gloves. Then a fourth.' },
    no: { label: 'No tests. Trust Nell.', fx: { tech: -4, team: 3, backers: -2 } } },

  { id: 'r_ember_test_back', era: 5, who: 'dot', back: true, once: true,
    text: "The small chamber. The Ember sits in its cradle. Dot counts down from three, and on 'one' she whispers 'please, Nell'.",
    res: { on: 'tech', base: .55,
      win: { text: "A spark, then a glow, then a gentle light that fills the room like sunrise. The readings go off the chart. Dot laughs and can't stop.", fx: { tech: 9, team: 5, hype: 3 } },
      lose: { text: "The Ember flares, the chamber trips, and everything goes dark. The crystal is fine, thank goodness. The chamber is not. Back to work.", fx: { tech: -5, cash: -6, team: -3 } } } },

  { id: 'r_coil_halo', era: 5, who: 'pem', w: 2, need: f => f.halo && !f.coil,
    text: "Your old Halo Coil research from the factory days! It's nearly all here. Scale it up, wind it tight, twist it like Nell drew it. A crown of magnets. Go?",
    yes: { label: 'Assemble the Halo', fx: { tech: 7, cash: -6, team: -3 }, set: 'coil', note: 'Forty tonnes of magnets, twisting like a crown. It looks like her drawings.' },
    no: { label: 'Check it once more', fx: { tech: 3, backers: -4 } } },

  { id: 'r_coil_fresh', era: 5, who: 'pem', w: 2, need: f => !f.halo && !f.coil,
    text: "We never finished the Halo Coil research. We're starting nearly from scratch. I can do it, but it's eight months of work in four. And the bill. Oh, the bill.",
    yes: { label: 'Build it from scratch', fx: { tech: 6, cash: -9, team: -5 }, set: 'coil', note: 'It works. Pemberton sleeps for a weekend. The accountants do not.' },
    no: { label: 'Find a cheaper way', fx: { cash: -3, tech: -4, backers: -3 } } },

  { id: 'r_coil_lift', era: 5, who: 'worker', once: true, need: f => f.coil,
    text: "The Halo Coil has to be lifted onto the hill in one piece. Forty tonnes. We've hired the biggest crane in the country. Yes, it's called a crane. Nobody laugh.",
    yes: { label: 'Lift it in one go', fx: { cash: -5, hype: 3 }, call: 'r_coil_lift_back', note: 'The whole city stops to watch the lift.' },
    no: { label: 'Build it in pieces', fx: { tech: -5, team: -3, cash: -3 } } },

  { id: 'r_coil_lift_back', era: 5, who: 'worker', back: true, once: true,
    text: "Lift day. Wind on the hill. Forty tonnes of shining coil swings slowly above the city. Two hundred workers hold their breath and their ropes.",
    res: { on: 'team', base: .5,
      win: { text: "It lands with a gentle clunk, exactly on its marks. The crew throw their helmets in the air. One lands in Auntie Sol's soup.", fx: { team: 7, tech: 5, hype: 4 } },
      lose: { text: "A gust spins it. It lands a hand's width off. Nothing breaks, but moving forty tonnes a hand's width takes three miserable weeks.", fx: { team: -5, cash: -6, planet: -3 } } } },

  { id: 'r_console_dot', era: 5, who: 'dot', once: true, need: f => f.dot && f.ember,
    text: "I found Nell's old control console under the workbench. Thirty-year-old code. There's a routine hidden inside it, waiting. I think it's a message.",
    yes: { label: 'Read the code', fx: { tech: 4, team: 3, cash: -4 }, page: 22, note: 'One word, waiting for one signal. HOME.' },
    no: { label: 'Wipe it, start clean', fx: { tech: 5, team: -5 }, note: 'Dot\'s finger hovers over delete. She makes a secret copy anyway.' } },

  { id: 'r_console_new', era: 5, who: 'dot', once: true, need: f => !f.dot && f.ember,
    text: "Hi. You don't know me. I'm Dot, from next door to your old garage. I'm a coder. I heard you found Nell's console. I already read the code. You need to see this.",
    yes: { label: 'Hire her on the spot', fx: { tech: 5, team: 4, cash: -5 }, page: 22, note: 'A message routine, thirty years old. One word. HOME.' },
    no: { label: 'Who let you in?', fx: { backers: 3, tech: -3, team: -2 }, note: 'She leaves a sticky note: "Look at line 4,096." Then she is gone.' } },

  { id: 'r_night_note', era: 5, who: 'stranger', once: true, need: f => f.lamp0 || f.nightSeen,
    text: "Someone tied a note to the hill fence with a bit of copper wire. A spanner has been drawn on the envelope. It's addressed to 'Family'.",
    yes: { label: 'Open it', fx: { team: 5, hype: 3, backers: -4 }, page: 23, note: 'You read it four times. Then you sit down on the grass for a while.' },
    no: { label: 'Could be a trick', fx: { backers: 3, team: -4 }, note: 'You hand it to security. In the morning, it has gone. Someone took it back.' } },

  { id: 'r_last_page', era: 5, who: 'dot', once: true, need: f => f.ember && f.coil,
    text: "The final drawing. Nell's lines stop halfway across the page. We finished the rest ourselves. There's a blank space at the bottom, waiting for a signature.",
    yes: { label: 'Sign it together', fx: { team: 6, tech: 4, cash: -4, backers: -3 }, page: 24, note: 'N.M. & family. The ink is still wet. The Lantern is complete.' },
    no: { label: 'Sign it after', fx: { backers: 3, team: -3 }, note: 'The page sits on the desk, waiting. Like everything Nell left.' } },

  { id: 'r_crane_final', era: 5, who: 'crane', once: true, need: f => f.ember,
    text: "So you found it. The Ember. I've searched thirty years. I don't want to steal it. I want one thing: to stand on the hill when you switch it on. Will you let me?",
    yes: { label: 'Let him come', fx: { backers: 4, team: -5 }, call: 'r_crane_final_back', note: 'Dot says nothing for a very long time.' },
    no: { label: 'You don\'t deserve to', fx: { team: 4, hype: 3, backers: -5 }, note: '"No," he agrees quietly. "I don\'t."' } },

  { id: 'r_crane_final_back', era: 5, who: 'crane', back: true, once: true,
    text: "On the hill, Crane looks at the Lantern a long time. 'The cannery fire. Halberd's men locked that door. I knew, and I said nothing. For thirty years.'",
    yes: { label: 'Tell the world, Vesper', fx: { planet: 6, hype: 6, backers: -6 }, note: 'He confesses on live TV. Halberd falls apart by Friday. He looks lighter.' },
    no: { label: 'Tell her, not me', fx: { team: 5, backers: 3, hype: -4 }, note: '"She won\'t want to hear it." "Maybe. Write to her anyway."' } },

  { id: 'r_okafor_permit', era: 5, who: 'okafor', once: true,
    text: "Final safety inspection. Fourteen inspectors, nine days, every bolt. If you pass, you have a licence to light a star. If you fail, you start again.",
    yes: { label: 'Bring it on', fx: { cash: -5, team: -3 }, call: 'r_okafor_permit_back', note: 'Fourteen clipboards march up the hill.' },
    no: { label: 'Ask for more time', fx: { backers: -5, tech: 3, hype: -3 } } },

  { id: 'r_okafor_permit_back', era: 5, who: 'okafor', back: true, once: true,
    text: "Day nine. Inspector Okafor climbs out of the reactor chamber, takes off her hard hat and looks at you for a long, long moment.",
    res: { on: 'tech', base: .5,
      win: { text: "'Passed. Every bolt.' She signs the licence, then, very quietly: 'Light it up.' The crew cheer so loud the owls complain.", fx: { backers: 8, planet: 4, hype: 5 } },
      lose: { text: "'Forty-one problems. Fix them all and I'll come back.' She is not unkind. She is just right. Back to work.", fx: { backers: -6, cash: -6, team: -3 } } } },

  { id: 'r_halberd_cut', era: 5, who: 'halberd', once: true,
    text: "Final offer from Halberd. On switch-on night, our grid 'accidentally' goes dark, so your Lantern gets blamed for the blackout. Unless you sign this. Just a little form.",
    yes: { label: 'Tear up the form', fx: { team: 4, backers: -4 }, call: 'r_halberd_cut_back', note: 'You tear it into very small pieces. Confetti for later.' },
    no: { label: 'Sign the form', fx: { cash: -8, hype: -5, team: -4 }, note: 'It hands Halberd a slice of every watt. Dot will not look at you.' } },

  { id: 'r_halberd_cut_back', era: 5, who: 'juno', back: true, once: true,
    text: "We've got a whistleblower inside Halberd's control room. She says the 'accident' is set for 11:59 tonight. We can try to stop it. We have about an hour.",
    res: { on: 'backers', base: .5,
      win: { text: "The mayor, three ministers and a judge arrive at Halberd's control room at 11:58. The 'accident' is cancelled. Juno gets the whole thing on camera.", fx: { hype: 7, backers: 5, planet: 4 } },
      lose: { text: "Too late. Half the city goes dark and the papers blame you, until Juno proves the truth a week later. A rough week.", fx: { hype: -7, backers: -5, team: -2 } } } },

  { id: 'r_sol_vote', era: 5, who: 'sol', once: true,
    text: "The neighbourhood wants a say in how the Lantern is run. A people's council, meeting in my truck. Tuesdays. With dumplings. Will you come and listen?",
    yes: { label: 'Every Tuesday', fx: { team: 3, planet: 3, tech: -3 }, call: 'r_sol_vote_back', note: 'The first meeting runs four hours. Nobody leaves. The dumplings help.' },
    no: { label: 'I\'ll read the notes', fx: { hype: -4, backers: 3 } } },

  { id: 'r_sol_vote_back', era: 5, who: 'sol', back: true, once: true,
    text: "The people's council has voted. They want the Lantern's power to cost less for families than for big companies. The board will hate it. Will you agree?",
    yes: { label: 'The people decide', fx: { planet: 7, hype: 5, backers: -8 }, note: 'Auntie Sol bangs a ladle on the counter like a judge. Motion passed.' },
    no: { label: 'One price for all', fx: { backers: 6, planet: -4, team: -4 }, note: 'Sol takes off her apron, folds it, and puts it back on. "Disappointed, darling."' } },

  { id: 'r_city_watch', era: 5, who: 'mayor', once: true, need: f => f.coil,
    text: "Every rooftop in Brightwater has a telescope on it now. The schools are teaching fusion. Even Halberd's staff are sneaking up the hill. The whole city is watching you.",
    yes: { label: 'Wave to the city', fx: { hype: 6, planet: 3, tech: -4 }, note: 'Ten thousand torches wave back from the rooftops. Your heart does a flip.' },
    no: { label: 'Head down, keep going', fx: { tech: 5, hype: -4, team: -2 } } },

  { id: 'r_kids_rooftops', era: 5, who: 'kid', once: true,
    text: "Our class is going to sit on the school roof on switch-on night with candles. Teacher says that if it works, we can blow them out. Will it work?",
    yes: { label: 'Bring spare candles', fx: { hype: 4, planet: 3, backers: -3 }, note: 'You send them a box of candles and a note: "Just in case. But I think so."' },
    no: { label: 'It will. I hope.', fx: { team: 3, hype: -3, tech: 2 } } },
  );

  /* era 5: crises and gambles */
  CARDS.push(
  { id: 'r_cx_storm1', era: 5, who: 'moss', crisis: true, once: true, need: f => f.coil,
    text: "A huge storm is coming over the hill, hours early! Lightning, gale-force winds. The Halo Coil is half-cooled and wide open to the sky!",
    yes: { label: 'Cover the coil', fx: { team: -5, cash: -4, tech: 3 }, next: 'r_cx_storm2', note: 'Every worker runs up the hill with tarpaulins. And so does Auntie Sol.' },
    no: { label: 'Evacuate the hill', fx: { team: 4, tech: -6 }, next: 'r_cx_storm2', note: 'Everyone safe. The coil, alone in the storm.' } },

  { id: 'r_cx_storm2', era: 5, who: 'dot', crisis: true, back: true,
    text: "Lightning hit the old power mast! The coil's cooling is failing. I can reroute it through the campers' generators. Or drain the coil and lose a month.",
    yes: { label: 'Borrow the generators', fx: { tech: 4, hype: -4, planet: -3 }, next: 'r_cx_storm3' },
    no: { label: 'Drain the coil', fx: { tech: -6, backers: -4 }, next: 'r_cx_storm3', note: 'The coil sighs to a stop. A month of work drains away.' } },

  { id: 'r_cx_storm3', era: 5, who: 'sol', crisis: true, back: true,
    text: "Dawn. Storm's gone. Everyone's soaked and nobody's hurt. Half the campers stayed all night to help. Breakfast for three hundred, or back to work?",
    yes: { label: 'Breakfast for all', fx: { team: 7, hype: 5, cash: -5 }, note: 'The best breakfast in the history of Brightwater. People still talk about it.' },
    no: { label: 'Back to work', fx: { tech: 5, team: -5, hype: -3 }, note: 'Auntie Sol feeds them anyway. On your bill.' } },

  { id: 'r_cx_thief1', era: 5, who: 'worker', crisis: true, once: true, need: f => f.ember,
    text: "The vault's been opened! The Ember is gone! The cameras show two figures in Halberd jackets running for a van. They're heading for the river bridge!",
    yes: { label: 'Chase them!', fx: { team: -4, cash: -3, hype: 3 }, next: 'r_cx_thief2', note: 'You jump into the nearest vehicle. It is a dumpling truck.' },
    no: { label: 'Call the police', fx: { backers: 3, tech: -5, team: -3 }, next: 'r_cx_thief2', note: 'The police are on the way. So is a lot of traffic.' } },

  { id: 'r_cx_thief2', era: 5, who: 'sol', crisis: true, back: true,
    text: "I've parked my truck across the bridge, darling. The van's stuck. The thieves are hiding in it with the Ember. And they've asked for... dumplings?",
    yes: { label: 'Feed them, talk', fx: { team: 4, cash: -3, backers: -3 }, note: 'Over dumplings, they give back the Ember and tell you who paid them. Halberd.' },
    no: { label: 'Wait for police', fx: { backers: 4, hype: 3, team: -3 }, note: 'The police arrive. The thieves surrender. They still want the dumplings.' } },

  { id: 'r_gm_spark', era: 5, who: 'pem', gamble: true, once: true, need: f => f.coil,
    text: "A first spark test, tonight, at one percent power! If it works, investors will throw money at us. If it doesn't, well. Something will be on fire. Small fire!",
    yes: { label: 'Spark it!', win: { fx: { tech: 10, backers: 8, hype: 5 }, note: 'A pinprick of starlight, steady for a full minute. Pemberton faints, happily.' },
      lose: { fx: { tech: -8, cash: -8, planet: -4 }, note: 'Small fire. Very small. In Pemberton\'s hair. He is fine. His eyebrows are not.' } },
    no: { label: 'Not yet', fx: { backers: -4, team: 2 } } },

  { id: 'r_gm_concrete', era: 5, who: 'worker', gamble: true,
    text: "We need to pour the base for the reactor tonight. Moss says it might rain. If it rains, the concrete's ruined. If it doesn't, we save three weeks.",
    yes: { label: 'Pour tonight', win: { fx: { tech: 7, cash: 6, team: 3 }, note: 'Not a drop. Perfect concrete. Moss checks his barometer, baffled.' },
      lose: { fx: { cash: -10, team: -5, planet: -3 }, note: 'It pours. Rain, that is. The base is a very expensive puddle.' } },
    no: { label: 'Wait for dry weather', fx: { backers: -4, tech: -2, team: 2 } } },
  );

  /* era 5: THE FINALE. The game plays these in order at the end of the era. */
  CARDS.push(
  { id: 'final_open', era: 5, who: 'ash', boss: true,
    text: "Ten years. A garage, a shop, a factory, a campus, a tower, a hill. The Lantern is ready. One last question before it lights: who owns the light?",
    yes: { label: 'Light for everyone', fx: {}, set: 'open', note: 'You sign the Lantern over to the whole city. Ms. Ashgrove signs as witness, crying.' },
    no: { label: 'Keep the keys', fx: {}, set: 'keep', note: 'The keys are heavy and gold. Your name is on every one of them.' } },

  { id: 'final_lamp', era: 5, who: 'bram', boss: true, need: (f, m, pages) => pages >= 20,
    text: "Before you go up. The garage. Nell's lamp in the window, dark thirty years. Dot wired it to the hill. One switch. 'Light the lamp,' she wrote. 'I will know.'",
    yes: { label: 'Light the lamp', fx: {}, set: 'lamp', note: 'A small warm glow in a garage window on Tinker Lane. Across the river, a curtain moves.' },
    no: { label: 'Leave it dark', fx: {}, note: 'Bram nods and pockets the switch. "Your choice. It always was."' } },

  { id: 'final_switch', era: 5, who: 'dot', boss: true,
    text: "Midnight on Observatory Hill. The Halo Coil turns. The Ember glows. A whole city on its rooftops, holding its breath. Your hand on the switch. Ready?",
    yes: { label: 'Switch it on', fx: {}, end: (f, m, pages) => m.tech < 35 ? 'meltdown' : (f.lamp && pages >= 24 ? 'return' : (f.open ? 'dawn' : 'king')) },
    no: { label: 'Walk away', fx: {}, end: 'walkaway', note: 'You hand the switch to Dot, and start the long walk down the hill, toward home.' } },
  );
