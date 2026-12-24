  /* ---------- the cases ----------
     things: d first look, f [what you do, what you find, {gives: another thing}], at: 'scan' | 'room' | 'in' (found another way)
     say: what a person opens with; a line [text, slip id] is kept as a slip. ask: what they say about a thing ([text, slip id] keeps it)
     ties: a and b go together. k clash | agree. out: the choices it rules out (a tie with none is true, but proves nothing)
     The checks in 30-engine.js make sure exactly one choice is left standing and that there are two ways to get there. */
  const CASES = {};
  const CASE = (id, o) => { CASES[id] = Object.assign({ id }, o); };

  CASE('bear', {
    night: 1, title: 'A Friend Called Bear', bag: ['pack', '#6fa36b'], keep: ['dino', 'A drawing of you, with very long arms'],
    people: { wren: { name: 'Wren Adeyo', face: { sk: '#8a5a3c', hr: '#2a1c18', hs: 'puffs', top: '#ffb454', kid: 1 }, v: 9,
      say: ["Hello. Grandma says I have to say please.", ["Please can I have my backpack? It's the green one.", 'green'], ["My best friend is in there. He's called Bear.", 'friend'], ["And I drew a map so we don't get lost. We got lost.", 'map_']],
      ask: { tag: "That's his passport!", dino: "BEAR!", core: "That's not mine. That's Bear's.", map: "You can borrow it if you like." }, no: "I don't know about that. I'm seven." } },
    things: {
      dino: { art: 'dino', name: 'Toy dinosaur', d: 'A knitted dinosaur, hugged flat.', f: [['Turn it over', 'One button eye has been sewn back on with red thread. Somebody loves this.']] },
      tag: { art: 'tag', name: 'Name tag', d: 'A card on a loop of wool.', f: [['Read it', '"IF LOST PLEASE RETURN BEAR TO HIS FAMILY."']] },
      map: { art: 'drawing', name: 'Crayon map', d: 'A map of the airport. It has a volcano on it.', f: [['Look closer', 'A small person and a dinosaur, holding hands, by a big X.']] },
      core: { art: 'core', name: 'Apple core', d: 'A brown apple core.', f: [['Smell it', 'Old apple. Very old apple.']] } },
    ties: [
      { a: 'tag', b: 'friend', k: 'agree', who: 'wren', say: "I told you! He's called Bear. He's a dinosaur.", out: ['nobody'] },
      { a: 'dino', b: 'friend', k: 'agree', who: 'wren', say: "That's him. That's Bear. His eye fell off in the bath.", out: ['nobody'] },
      { a: 'map', b: 'map_', k: 'agree', who: 'wren', say: "The volcano is where the toilets are.", out: ['nobody'] }],
    choices: { wren: 'Give the backpack to Wren', nobody: 'Keep it. You are not sure' }, right: 'wren',
    end: { wren: "Thank you! Bear says thank you too. He says it in dinosaur.", nobody: "But... he's right there. I can see his foot." },
    letters: ['"Dear Desk 9, we are home. Bear told everyone about you. Love from Wren."', '"Dear Desk 9, my granddaughter cried all the way to Lumen. The backpack was hers. Please send it on."'],
  });
  CASE('ginger', {
    night: 1, title: 'The Ginger Suitcase', bag: ['case', '#4b86a8'], keep: ['biscuit', 'One ginger biscuit, too good to eat'],
    people: {
      teodor: { name: 'Teodor Blum', face: { sk: '#e6b48f', hr: '#5b5650', hs: 'swept', bd: 'tash', top: '#2c3145', bow: 1, sh: 'long' }, v: 2,
        say: ["At last. A person. I have been standing here since the invention of standing.", ["I am a violinist. I play every single night.", 'plays'], ["That blue case has my rosin in it. Without rosin, a violin is a cupboard.", 'rosin_'], ["I came in from Port Sable, an hour ago.", 'sable']],
        ask: { lining: "Do stop poking it.", rosin: ["Yes, yes. My rosin. I get through it like butter.", 'butter'], drawing: "I am carrying it home for my wife. She is somebody's grandma.", stub: "That? That could be anybody's.", list: "Fans.", biscuits: "I... enjoy ginger. In volume." }, no: "I am an artist. Do not ask me about objects." },
      marg: { name: 'Marguerite Sool', face: { sk: '#f0c9a8', hr: '#d9d3cb', hs: 'bun', gl: 1, old: 1, top: '#c47a86', sh: 'round' }, v: 6,
        say: ["Oh dear. Oh, I am sorry. Is somebody else asking for it?", ["I teach the violin, to little ones mostly.", 'teach'], ["My grandson drew me a picture. It's in there.", 'grandson'], ["There is... nothing else in there. Nothing at all.", 'nothing']],
        ask: { lining: "It's just a lumpy case, dear. An old, lumpy case.", rosin: "It's for sticky bows, dear.", drawing: "That's our cat. Or possibly a sofa.", stub: "Yes, I changed planes at Lumen. Such a lovely loo.", list: ["My Tuesday class. Six of them. Pray for me.", 'tuesday'], biscuits: "Oh no. Oh, you've found them." }, no: "I really couldn't say, dear. Is it getting warm in here?" } },
    things: {
      rosin: { art: 'rosin', name: 'Violin rosin', d: 'Little amber cakes in paper. You rub them on a bow.', f: [['Count them', 'Six cakes.'], ['Turn one over', 'The paper seal is not broken. Nobody has used any of them, ever.']] },
      drawing: { art: 'drawing', name: "Child's drawing", d: 'Orange crayon. A cat, or a sofa.', f: [['Turn it over', '"For Grandma", with a backwards G.']] },
      stub: { art: 'stub', name: 'Ticket stub', d: 'Half a boarding pass, from today.', f: [['Read it', 'LUMEN to HALFWAY. Seat 14C. Landed one hour ago.']] },
      list: { art: 'note', name: 'Folded list', d: 'Six first names in neat writing.', f: [['Unfold it', 'It is headed "Tuesday". Beside "Milo" it says "bring spare everything".']] },
      lining: { art: 'lining', name: 'Lumpy lining', d: 'The lining of the case crackles when you press it.', f: [['Smell it', 'Ginger. A great deal of ginger.'], ['Lift it', 'Biscuits. Rows and rows of biscuits.', { gives: 'biscuits' }]] },
      biscuits: { art: 'biscuit', name: 'Ginger biscuits', at: 'in', d: 'About three hundred of them.', f: [['Look closer', 'Each one has a tiny label: "Entry 41. Baker: Mrs Nobody."']] } },
    ties: [
      { a: 'stub', b: 'sable', k: 'clash', who: 'teodor', say: "Port Sable, Lumen... all airports are the same airport! ...Oh, very well. It is not my case.", out: ['teodor'] },
      { a: 'rosin', b: 'plays', k: 'clash', who: 'teodor', say: "Sealed? All six? ...A man who plays every night would have opened one. Yes. I hear it now.", out: ['teodor'] },
      { a: 'rosin', b: 'butter', k: 'clash', who: 'teodor', say: "Like butter that nobody has opened. Hm. I walked into that.", out: ['teodor'] },
      { a: 'list', b: 'teach', k: 'agree', who: 'marg', say: "That's them. My Tuesday class. Milo once ate a peg.", out: ['teodor', 'nobody'] },
      { a: 'rosin', b: 'tuesday', k: 'agree', who: 'marg', say: "One cake each. Six children, six cakes. They'll lose them by Thursday.", out: ['teodor', 'nobody'] },
      { a: 'rosin', b: 'teach', k: 'agree', who: 'marg', say: "I buy them for my pupils. They think it's sweets, so I count them.", out: ['teodor'] },
      { a: 'drawing', b: 'grandson', k: 'agree', who: 'marg', say: "That's the one. But I suppose anybody could be carrying a drawing.", out: [] },
      { a: 'biscuits', b: 'nothing', k: 'clash', who: 'marg', say: "All right! They're for the Lumen Baking Cup. I enter under a false name. If I lose, nobody has to know.", out: [] },
      { a: 'lining', b: 'nothing', k: 'clash', who: 'marg', say: "Oh, don't press it, dear, they'll crumble! ...I mean. Nothing. There's nothing.", out: [] }],
    choices: { teodor: 'Give it to Teodor Blum', marg: 'Give it to Marguerite Sool', nobody: 'Nobody gets it tonight' }, right: 'marg',
    end: { teodor: "A thousand thanks. Now if you will excuse me, I must leave rather quickly.", marg: "Bless you. Here, have a biscuit. And you never saw the other two hundred and ninety-nine.", nobody: "Oh. Well. I'll sit over there, then, and worry." },
    after: { marg: [['teodor', "I should not have lied. My own case has been missing for four nights, with my real violin things in it. They told me: any day now. I saw a blue one, and I..."], ['you', 'Four nights. After five, the airport is allowed to sell it.']], teodor: [['you', 'He left very fast, for a man with a violin and no violin.']] },
    letters: ['"Dear Desk 9: second place! Mrs Nobody sends her love. M. Sool."', '"Dear Desk 9, the blue case was mine. The children have no rosin. The cup was won by a man with a flan. M. Sool."'],
  });

  CASE('loaf', {
    night: 2, title: 'Please Do Not Scan My Bread', bag: ['duffel', '#c98f4e'], scan: 1, keep: ['loaf', 'A crust, dipped in varnish by somebody very happy'],
    people: {
      oskar: { name: 'Oskar Lunde', face: { sk: '#f2cfae', hr: '#d98a3d', hs: 'short', bd: 'beard', top: '#4d7a5a', sh: 'square' }, v: 3,
        say: ["Hi! Hello. That's my bag. Thank you. Goodbye.", ["There's nothing in it. Bread. Socks. Bread socks. Nothing.", 'bread'], ["Please don't scan it. Please. I'll do anything.", 'noscan']],
        ask: { loaf: "It's bread! Don't squeeze it!", song: "I'm learning it. For no reason.", socks: "Those are just socks. You can look at the socks all you like.", ring: "Shh! SHH. Please. She's right there." }, no: "Can we talk quietly? Quieter than that?" },
      mina: { name: 'Mina Sato-Reed', face: { sk: '#e9bd94', hr: '#1f2430', hs: 'bob', top: '#ff8f73', sh: 'round' }, v: 8,
        say: ["Is he in trouble? He's been odd all week.", ["He keeps asking what size gloves I wear.", 'gloves'], ["He hums my favourite song and then says he isn't humming.", 'song_'], ["He told me he had thrown that old loaf away on Monday.", 'monday']],
        ask: { loaf: "Oskar. Why do you still have that loaf?", song: "That's my song. How does he have my song?", socks: "Those are mine, actually.", ring: "(You put it behind your back just in time.) What's that?" }, no: "Ask him. I just want to know he's all right." } },
    things: {
      loaf: { art: 'loaf', name: 'Loaf of bread', d: 'A round loaf, hard as a helmet.', f: [['Knock on it', 'It sounds hollow. Somebody has cut out the bottom and glued it back with jam.']] },
      song: { art: 'music', name: 'Sheet of music', d: 'A love song, with the easy chords written in.', f: [['Read the corner', '"Practise!! You have until Lumen."']] },
      socks: { art: 'socks', name: 'Socks', d: 'Three pairs, rolled.', f: [['Unroll them', 'Just socks. Two are odd.']] },
      ring: { art: 'ring', name: 'A small box', at: 'scan', d: 'A ring box, hidden inside the loaf.', f: [['Look at the scan', 'There is writing inside the ring: "M. Shall we?"']] } },
    ties: [
      { a: 'ring', b: 'gloves', k: 'agree', who: 'oskar', say: "I needed your ring size! Your! Her! Oh no. Please keep your voice down.", out: ['open', 'customs'] },
      { a: 'ring', b: 'bread', k: 'clash', who: 'oskar', say: "Fine. Bread, socks and the rest of my life. She doesn't know. I ask her at Lumen, by the lake.", out: ['customs', 'open'] },
      { a: 'ring', b: 'noscan', k: 'agree', who: 'oskar', say: "Now you know why. Please. She thinks I've gone off her. I've just been hiding a loaf.", out: ['customs', 'open'] },
      { a: 'song', b: 'song_', k: 'agree', who: 'mina', say: "He's learning it? For me? ...I'm going to look out of that window and not say anything at all.", out: ['customs', 'open'] },
      { a: 'loaf', b: 'monday', k: 'clash', who: 'mina', say: "He LIED about a LOAF. Who lies about a loaf?", out: [] },
      { a: 'loaf', b: 'bread', k: 'clash', who: 'oskar', say: "Hollow? It's an airy loaf! It's... the style.", out: [] }],
    choices: { quiet: 'Give it back, and say nothing', open: 'Open it here, in front of both of them', customs: 'Send it to customs' }, right: 'quiet',
    end: { quiet: "Thank you. Thank you. If she says yes you can come. If she says no you can also come.", open: "...Well. There it is, then. On an airport desk. In a loaf.", customs: "No, no, no. The boat is at nine!" },
    letters: ['"SHE SAID YES. We are keeping the loaf. O. and M."', '"She said yes anyway, but she laughed for a very long time first. I had a speech. O."'],
  });

  CASE('holdall', {
    night: 2, title: 'The Man With No Sea', bag: ['duffel', '#8a6a4a'], keep: ['clock', 'An alarm clock that is always right'],
    people: { hollis: { name: 'Hollis Vane', face: { sk: '#c98d63', hr: '#e8e4dc', hs: 'bald', bd: 'full', gl: 1, old: 1, top: '#6d5c7a', sh: 'square' }, v: 1,
      say: ["Evening. Brown holdall. Mine. Three nights without it.", ["I mend clocks. There's always a clock in my bag.", 'clocks'], ["I'm a big lad. Feet like boats.", 'feet'], ["Straight from the workshop to here. I've not seen the sea in twenty years.", 'sea']],
      ask: { clock: "See? Clock. Told you. ...Cheap one, mind.", snorkel: "That'll be for... dusty clocks.", key: "Never stayed in a hotel in my life. Hm.", flops: "Now those are never mine.", cream: "What would I want with that? I work under a lamp." }, no: "I know clocks. Try me on clocks." } },
    things: {
      clock: { art: 'clock', name: 'Alarm clock', d: 'A small travel clock, ticking.', f: [['Turn it over', 'Seven minutes slow. A clock mender would not stand for that.']] },
      snorkel: { art: 'snorkel', name: 'Snorkel', d: 'Blue rubber, still damp.', f: [['Smell it', 'Salt.']] },
      key: { art: 'key', name: 'Hotel key', d: 'A brass key on a wooden fish.', f: [['Read the fish', '"Sandpiper Beach Hotel. Please do not take me home." There is a bill folded round it, dated yesterday.']] },
      flops: { art: 'flops', name: 'Beach sandals', d: 'Yellow, with sand in the straps.', f: [['Check the size', 'Tiny. You could not get them on past your toes.']] },
      cream: { art: 'cream', name: 'Sun cream', d: 'Half empty.', f: [['Read it', '"For days that go on for ever."']] } },
    ties: [
      { a: 'key', b: 'sea', k: 'clash', who: 'hollis', say: "Yesterday, at the beach? I'd have noticed. ...This isn't my bag, is it?", out: ['hollis'] },
      { a: 'flops', b: 'feet', k: 'clash', who: 'hollis', say: "Ha! I couldn't get those on my thumbs. You're right. It's just like mine, but it's not mine.", out: ['hollis'] },
      { a: 'snorkel', b: 'sea', k: 'clash', who: 'hollis', say: "Damp. With salt. And me straight from the workshop. I've made a fool of myself.", out: ['hollis'] },
      { a: 'clock', b: 'clocks', k: 'clash', who: 'hollis', say: "Seven minutes slow? In MY bag? Never. I'd be ashamed.", out: ['hollis'] }],
    choices: { hollis: 'Give the holdall to Hollis', nobody: 'Tell him, kindly, that it is not his' }, right: 'nobody',
    end: { hollis: "Much obliged. Funny. It's lighter than I remember.", nobody: "Well, thank you for being straight with me. I'd have got home and found a snorkel. Mine's still out there, then. Three nights." },
    letters: ['"To Desk 9. Enclosed: one clock. It will not be slow. H. Vane."', '"To Desk 9. I opened the bag at home. It was full of beach. Somebody is missing their beach. H. Vane."'],
  });

  CASE('red', {
    night: 3, title: 'Two Red Bags', bag: ['duffel', '#c8553d'], keep: ['bell', 'A tiny bell from a very high place'],
    people: {
      dot: { name: 'Dot Farrow', face: { sk: '#efc3a0', hr: '#f0eee8', hs: 'curly', old: 1, top: '#3f8a8c', sh: 'long', ear: '#ffb454' }, v: 7,
        say: ["Hello, chick. Two red bags went round and he's got mine, or I've got his.", ["I flew for a living. No plane.", 'flew'], ["Never cooked a thing in my life. I burn salad.", 'cook'], ["My hands were famous, you know. The Grip, they called me.", 'grip']],
        ask: { tin: "Never go up without it.", bell: "That's for luck. You sew it in where the crowd can't hear.", gloves: "Those have been round the world. By the wrists.", whisk: ["Ha! I won that.", 'won'], poster: "Oh, put it away. No, get it out again." }, no: "Couldn't tell you, chick. Heights I know about." },
      gus: { name: 'Gus Lorne', face: { sk: '#d9a27c', hr: '#3a2a22', hs: 'short', bd: 'tash', top: '#f3f0e6', sh: 'round', hat: 'chef' }, v: 0,
        say: ["Good evening. A red bag. My red bag. I am a chef, and I am late.", ["It has my flour in it. Best flour on three islands.", 'flour'], ["And my whisk. My mother's whisk.", 'whisk_'], ["All my working life I have been on the ground floor.", 'ground']],
        ask: { tin: "Flour! Do not sneeze.", bell: "For... when dinner is ready.", gloves: "Oven gloves. For somebody with cold wrists.", whisk: "There she is. My mother's own.", poster: "That is not a menu." }, no: "In a kitchen I would know." } },
    things: {
      tin: { art: 'tin', name: 'Tin of white powder', d: 'It could be flour.', f: [['Rub some', 'Dry and gritty. It makes your fingers grip. This is chalk, not flour.']] },
      whisk: { art: 'whisk', name: 'Whisk', d: 'A shiny whisk in a towel.', f: [['Read the ribbon', '"First prize, Egg Whisking Race. For the Fastest Arms at the Fair." It has been used once.']] },
      gloves: { art: 'gloves', name: 'Leather wrist straps', d: 'Thick leather, no fingers.', f: [['Look at the wear', 'Worn smooth in one line, right across the palm. Whoever wore these hung from a bar.']] },
      bell: { art: 'bell', name: 'Tiny bell', d: 'It hardly makes a sound.', f: [['Shake it', 'Ting.']] },
      poster: { art: 'poster', name: 'Folded poster', d: 'Old and soft at the folds.', f: [['Unfold it', '"THE FLYING FARROW! No net! No nerves! No refunds!"']] } },
    ties: [
      { a: 'tin', b: 'flour', k: 'clash', who: 'gus', say: "Chalk? I nearly baked with that. No. No, this is not my bag.", out: ['gus'] },
      { a: 'tin', b: 'grip', k: 'agree', who: 'dot', say: "Chalk for the hands, chick. No chalk, no Grip. No Grip, no Dot.", out: ['gus', 'nobody'] },
      { a: 'gloves', b: 'flew', k: 'agree', who: 'dot', say: "Forty feet up, twice nightly. And matinees.", out: ['gus', 'nobody'] },
      { a: 'poster', b: 'flew', k: 'agree', who: 'dot', say: "That's me. The one that isn't touching anything.", out: ['gus', 'nobody'] },
      { a: 'gloves', b: 'ground', k: 'clash', who: 'gus', say: "I have never hung from anything. I am not a ham.", out: ['gus'] },
      { a: 'whisk', b: 'whisk_', k: 'clash', who: 'gus', say: "My mother was never at a fair. That is not her whisk. Then where is mine?", out: ['gus'] },
      { a: 'whisk', b: 'cook', k: 'clash', who: 'dot', say: "Read the ribbon! It's a prize for arms, not for eggs.", out: [] },
      { a: 'whisk', b: 'won', k: 'agree', who: 'dot', say: "Fastest arms at the fair. The eggs never knew what hit them.", out: ['gus'] }],
    choices: { dot: 'Give it to Dot Farrow', gus: 'Give it to Gus Lorne', nobody: 'Keep it until you know more' }, right: 'dot',
    end: { dot: "Ta, chick. If you ever need somebody caught, you ring me.", gus: "Perfect. Tonight, pancakes!", nobody: "Fair enough. I've waited in worse places. Mostly upside down." },
    letters: ['"Hello chick. Did the show. Still got it. Can\'t move now. Dot."', '"To whoever gave me this: my guests have eaten chalk pancakes. Two have asked for more. G. Lorne."'],
  });

  CASE('tag', {
    night: 3, title: 'The Tag Under the Tag', bag: ['case', '#7d6ba0'], keep: ['wool', 'A scarf, knitted much too long'],
    people: {
      priya: { name: 'Priya Nand', face: { sk: '#b07a52', hr: '#20161a', hs: 'braid', top: '#e08e36', sh: 'long' }, v: 5,
        say: ["Hello. I hope this is quick, my sister is having a baby. Any minute. Possibly now.", ["I flew in from Cinder Bay.", 'cinder'], ["It's a purple case. I tied nothing on it, I just let the airline tag it.", 'airline'], ["There's half a jumper in it. A very small one.", 'jumper']],
        ask: { wool: "It was going to be a jumper. It's a race now.", brush: "My grandmother's. For my sister.", label: "Port Sable? I've never been there in my life.", under: "That's my flight! Who covered it up?", card: "I don't know that name." }, no: "I'm not sure. Sorry. Is that my phone?" },
      crisp: { name: 'Mr Crisp', face: { sk: '#eccab0', hr: '#6b6a70', hs: 'side', top: '#3b3f4c', sh: 'long', tie: '#8fc0b5' }, v: 11,
        say: ["Good evening. One purple case, tagged for Port Sable. My receipt.", ["It has been tagged for Port Sable since this morning.", 'morning'], ["The contents are my wife's. Knitting. Silver. The usual.", 'wife'], ["I travel alone, for business. I represent nobody.", 'nobody_']],
        ask: { wool: ["My wife's. She has been at it for months.", 'months'], brush: "Silver. Quite good silver, actually. Lot... a lot of sentimental value.", label: "As my receipt says.", under: "I have never seen that before.", card: "Anybody may own a card." }, no: "I would rather not say. I would rather just have the case." } },
    things: {
      label: { art: 'tag', name: 'Airline tag', d: 'PORT SABLE, in clean print.', f: [['Touch it', 'The glue is still wet. This was stuck on minutes ago.'], ['Peel the corner', 'There is another tag underneath.', { gives: 'under' }]] },
      under: { art: 'tagold', name: 'The tag underneath', at: 'in', d: 'Half torn off.', f: [['Read it', 'CINDER BAY to HALFWAY. Today.']] },
      wool: { art: 'wool', name: 'Knitting', d: 'Half of a very small jumper, with the needles still in.', f: [['Read the wool label', '"Cinder Bay Wool Shop". The price sticker is dated this Monday.']] },
      brush: { art: 'brush', name: 'Silver hairbrush', d: 'Old and heavy.', f: [['Turn it over', 'Three small letters, worn almost flat: "R. N."']] },
      card: { art: 'card', name: 'Business card', d: 'It was stuck to the wet glue.', f: [['Read it', '"FAIRWEATHER\'S. Auctions of the Finest Unclaimed Goods."']] } },
    ties: [
      { a: 'label', b: 'morning', k: 'clash', who: 'crisp', say: "Wet? It's... humid. The glue is humid.", out: ['crisp'] },
      { a: 'under', b: 'cinder', k: 'agree', who: 'priya', say: "Yes! That's my flight. Somebody stuck another tag on top of mine.", out: ['crisp', 'nobody'] },
      { a: 'wool', b: 'cinder', k: 'agree', who: 'priya', say: "I bought that wool on Monday, down by the harbour.", out: ['crisp', 'nobody'] },
      { a: 'wool', b: 'months', k: 'clash', who: 'crisp', say: "Since Monday, then. It has felt like months.", out: ['crisp'] },
      { a: 'wool', b: 'jumper', k: 'agree', who: 'priya', say: "That's it. It's meant to have two arms.", out: ['crisp'] },
      { a: 'card', b: 'nobody_', k: 'clash', who: 'crisp', say: "That is a private matter. Good night.", out: ['crisp'] },
      { a: 'under', b: 'airline', k: 'agree', who: 'priya', say: "Exactly. That's the airline's tag. The top one isn't.", out: ['crisp'] }],
    choices: { priya: 'Give it to Priya Nand', crisp: 'Give it to Mr Crisp', nobody: 'Nobody gets it tonight' }, right: 'priya',
    end: { priya: "Thank you! If it's a girl I'm not calling her Desk, but I'll think about it.", crisp: "A pleasure. You are far less trouble than the last clerk.", nobody: "Please, there isn't time! ...Fine. I'll knit faster tomorrow." },
    after: { priya: [['crisp', "How disappointing. Do give my regards to... no. Never mind."], ['you', "He had the right receipt for the wrong tag. Somebody inside the airport gave it to him."]], crisp: [['you', '"The last clerk"? You never said there was one.']] },
    letters: ['"It\'s a girl. The jumper has one arm. She doesn\'t mind. Priya."', '"You gave my case to a man I have never met. My sister\'s baby has no jumper. Please find it. P. Nand."'],
  });
