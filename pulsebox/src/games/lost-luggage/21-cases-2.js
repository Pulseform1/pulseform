  CASE('rabbit', {
    night: 4, title: 'Captain Toast', bag: ['pack', '#7db7d6'], room: 'rabbits', keep: ['rabbit1', 'A salute, drawn in felt tip'],
    people: {
      tomas: { name: 'Tomas Vell', face: { sk: '#f0c8a4', hr: '#8a5a33', hs: 'mop', top: '#7db7d6', kid: 1 }, v: 9,
        say: ["My rabbit fell out of my bag. On the moving bit. He went through the flaps.", ["He's got one ear, because of the lawnmower.", 'ear'], ["He smells like toast.", 'toast'], ["He's a captain. He's got a medal but it's only foil.", 'medal']],
        ask: { rabA: "CAPTAIN TOAST!", rabB: "That's not him. That one's never been anywhere.", strap: "That's where he looks out from." }, no: "Have you looked behind the machine?" },
      aunt: { name: 'Aunt Celia', face: { sk: '#f0c8a4', hr: '#8a5a33', hs: 'bob', gl: 1, top: '#5d4b7a', sh: 'long' }, v: 4,
        say: ["Any rabbit will do. Honestly. We board in twenty minutes.", ["It's a perfectly ordinary rabbit. Clean, two ears, blue ribbon.", 'clean'], ["I've only met it once.", 'once']],
        ask: { rabA: "Good heavens. Has it been in a war?", rabB: "There. That's a rabbit.", strap: "He chews things. The boy, not the rabbit." }, no: "I'm more of a plant person." } },
    things: {
      strap: { art: 'pack', name: "Tomas's backpack", d: 'The top flap has a rabbit-sized gap in it.', f: [['Feel inside', 'Crumbs, and a scrap of silver foil shaped like a star.']] },
      rabA: { art: 'rabbit1', name: 'Rabbit with one ear', at: 'room', d: 'Grey now. Probably white once.', f: [['Smell it', 'Toast. No question about it.'], ['Look closer', 'There is a glue spot on the chest, in the shape of a star.']] },
      rabB: { art: 'rabbit2', name: 'Rabbit with a ribbon', at: 'room', d: 'White and very clean. Two ears.', f: [['Look closer', 'A shop label: "Halfway Gifts". It still has its price.']] } },
    ties: [
      { a: 'rabA', b: 'ear', k: 'agree', who: 'tomas', say: "It was a small lawnmower. He was very brave.", out: ['second', 'none'] },
      { a: 'rabA', b: 'toast', k: 'agree', who: 'tomas', say: "That's how you can tell it's him with your eyes shut.", out: ['second', 'none'] },
      { a: 'strap', b: 'medal', k: 'agree', who: 'tomas', say: "That's his medal! For the lawnmower.", out: ['none', 'second'] },
      { a: 'rabA', b: 'medal', k: 'agree', who: 'tomas', say: "The medal goes there. On his heart.", out: ['second'] },
      { a: 'rabA', b: 'clean', k: 'clash', who: 'aunt', say: "Well, I have only met it once.", out: [] },
      { a: 'rabB', b: 'clean', k: 'agree', who: 'aunt', say: "Yes, that sort of thing. That's what I would call a rabbit.", out: [] }],
    choices: { first: 'Give him the rabbit with one ear', second: 'Give him the clean rabbit', none: 'Tell him you could not find it' }, right: 'first',
    end: { first: "Captain Toast says you may stand at ease.", second: "...That's not him. But thank you for looking.", none: "He'll be on the machine all night. In the dark. Without his medal." },
    letters: ['"Captain Toast has told us about the tunnel. He wants to go again. Tomas."', '"My nephew gave the clean rabbit to a baby and has not spoken since. It was the horrible one. Celia."'],
  });

  CASE('bones', {
    night: 4, title: 'The Professor\'s Bones', bag: ['trunk', '#6f6a58'], keep: ['ball', 'A ball. It is a gift. It is damp'],
    people: {
      prof: { name: 'Professor Elspeth Gry', face: { sk: '#e9c3a3', hr: '#c9c4bb', hs: 'wild', gl: 1, old: 1, top: '#8a7a4f', sh: 'long' }, v: 4,
        say: ["Careful! Careful with that trunk! It is older than everyone in this room put together.", ["The bones in it are forty million years old.", 'old'], ["I packed every item myself, in cotton wool.", 'cotton'], ["The whistle? I would never pack a whistle.", 'whistle_']],
        ask: { bone: "Ah! A toe! A magnificent toe! ...Why is it shiny?", ball: "Is that an egg? No. No, that is a ball.", brushd: "I do have brushes. Mine are for dust.", bowl: "That could be a bowl from an early people. An early people called... Duchess.", whistle: "Not mine." }, no: "My dear clerk, I study things that have stopped moving." },
      barnaby: { name: 'Barnaby Sweet', face: { sk: '#7a4c33', hr: '#1c1512', hs: 'fade', bd: 'beard', top: '#c47a86', sh: 'round' }, v: 1,
        say: ["Evening. It's not my trunk exactly. It's Duchess's.", ["Duchess won't sleep without her own things.", 'sleep'], ["She's got very soft ears and very firm opinions.", 'opinions'], ["I call her in with something nobody else can hear.", 'hear']],
        ask: { bone: "That's her second-best one.", ball: "Oh, she'll be pleased. Don't throw it.", brushd: "Fifty strokes each side. She counts.", bowl: "She prefers the good bowl.", whistle: "Give it a go. You won't hear anything. Somebody will." }, no: "You'd have to ask Duchess." } },
    things: {
      bone: { art: 'bone', name: 'Large bone', d: 'Wrapped in a tartan blanket.', f: [['Smell it', 'Gravy.'], ['Look closer', 'Tooth marks. Very recent tooth marks.']] },
      whistle: { art: 'whistle', name: 'Silver whistle', d: 'You blow it. Nothing happens.', f: [['Blow it again', 'Still nothing. Far away, behind a wall, something barks.']] },
      ball: { art: 'ball', name: 'Rubber ball', d: 'Chewed.', f: [['Squeeze it', 'It squeaks. So do you, a little.']] },
      brushd: { art: 'brush2', name: 'Soft brush', d: 'Good quality.', f: [['Look at the bristles', 'Full of long golden hair.']] },
      bowl: { art: 'bowl', name: 'China bowl', d: 'Gold rim. It has a name on it.', f: [['Read it', '"DUCHESS".']] } },
    ties: [
      { a: 'bone', b: 'old', k: 'clash', who: 'prof', say: "Gravy. Hm. The gravy period was rather later.", out: ['prof'] },
      { a: 'bone', b: 'cotton', k: 'clash', who: 'prof', say: "Tartan! I would never use tartan. Then where is my trunk?", out: ['prof'] },
      { a: 'whistle', b: 'hear', k: 'agree', who: 'barnaby', say: "There, hear that? No? She did.", out: ['prof', 'nobody'] },
      { a: 'bowl', b: 'sleep', k: 'agree', who: 'barnaby', say: "That's the good bowl. She'll sleep now.", out: ['prof', 'nobody'] },
      { a: 'brushd', b: 'opinions', k: 'agree', who: 'barnaby', say: "Golden all over, soft ears. You'd like her. She'd put up with you.", out: ['prof'] },
      { a: 'whistle', b: 'whistle_', k: 'agree', who: 'prof', say: "As I said. No whistle. We agree, then. It is not mine.", out: ['prof'] }],
    choices: { prof: 'Give the trunk to Professor Gry', barnaby: 'Give the trunk to Barnaby, for Duchess', nobody: 'Keep the trunk' }, right: 'barnaby',
    end: { prof: "To the museum! They will be astonished!", barnaby: "Duchess says thank you. That's what that look means.", nobody: "Then I'll sit up with her. She'll be singing by midnight. You'll hear." },
    letters: ['"Woof. (That is all of it. She was very clear.) B. Sweet."', '"The museum was astonished. They have asked me not to visit again. E. Gry."'],
  });

  CASE('stamps', {
    night: 5, title: 'Too Many Stamps', bag: ['case', '#5f7f5a'], scan: 1, keep: ['stamp', 'One real stamp, worth exactly one stamp'],
    people: {
      pym: { name: 'Cornelius Pym', face: { sk: '#f1d0b4', hr: '#b5784a', hs: 'side', gl: 1, bd: 'tash', top: '#7a3f4a', bow: 1, sh: 'round' }, v: 11,
        say: ["Good evening, good evening. A small green case. A hobby, nothing more.", ["I have had every one of these stamps since I was a boy.", 'boy'], ["There is only the one of each. That is what makes a collection.", 'one'], ["The case has no secret compartments, if that is what you are thinking.", 'secret']],
        ask: { album: "Isn't it neat? I like neat.", tweez: "One never touches a stamp.", tower: "Ah, a favourite. My uncle gave it to me when I was six.", sheet: "I have never seen those. They must have... grown.", ink: "For letters. To my uncle." }, no: "I only know about small flat things." },
      varga: { name: 'Officer Ines Varga', face: { sk: '#c99670', hr: '#2b1d1a', hs: 'tight', top: '#24435a', cap: 1, sh: 'square' }, v: 3,
        say: ["Evening, clerk. Ines Varga, customs. I happened to be passing. I happen to pass a lot.", ["Somebody is printing false stamps and flying them through here.", 'false'], ["I can't open a bag on a hunch. You can, if it's lost.", 'hunch']],
        ask: { album: "Pretty. Too pretty?", tweez: "Half the island owns tweezers.", tower: "I was on duty the day that tower opened.", sheet: "Forty of the same one. Well, well.", ink: "Stamp people don't carry ink." }, no: "You're the one with the bag. You tell me." } },
    things: {
      album: { art: 'album', name: 'Stamp album', d: 'Rows and rows, perfectly straight.', f: [['Turn the pages', 'Flowers, kings, boats. On the last page, a shiny one of a control tower.', { gives: 'tower' }]] },
      tower: { art: 'stamp', name: 'The tower stamp', at: 'in', d: 'It shows the airport\'s own control tower.', f: [['Read the edge', '"Halfway Tower, opened last spring."']] },
      ink: { art: 'ink', name: 'Bottle of green ink', d: 'Not writing ink. It is thick, like paint.', f: [['Compare it', 'It is the very same green as the tower stamp.']] },
      tweez: { art: 'tweezers', name: 'Tweezers', d: 'For stamps, or eyebrows.', f: [['Look closer', 'Clean.']] },
      sheet: { art: 'sheet', name: 'Sheet of stamps', at: 'scan', d: 'It was flat under a false bottom.', f: [['Touch it', 'Forty tower stamps, all the same. The ink comes off on your thumb.']] } },
    ties: [
      { a: 'tower', b: 'boy', k: 'clash', who: 'pym', say: "Last spring. Well. I am young at heart.", out: ['pym'] },
      { a: 'sheet', b: 'one', k: 'clash', who: 'pym', say: "One of each... forty times. That is still a kind of one.", out: ['pym', 'nobody'] },
      { a: 'sheet', b: 'secret', k: 'clash', who: 'pym', say: "Good gracious. How did that get in there? And who put the floor on top of it?", out: ['pym', 'nobody'] },
      { a: 'ink', b: 'false', k: 'agree', who: 'varga', say: "Printing ink. The right green, too. That will do nicely.", out: ['pym', 'nobody'] },
      { a: 'sheet', b: 'false', k: 'agree', who: 'varga', say: "Still wet. He must have printed these on the plane.", out: ['pym', 'nobody'] }],
    choices: { pym: 'Give it back to Mr Pym', varga: 'Hand the case to Officer Varga', nobody: 'Keep it here for the night' }, right: 'varga',
    end: { pym: "Too kind. Do let me send you a letter some time.", varga: "Come along, Mr Pym. Bring your uncle.", nobody: "By morning that ink will be dry, clerk. And so will the trail." },
    letters: ['"The stamps on this letter are real. I checked twice. Good work. Officer Varga."', '"This letter cost me nothing at all to send. C. Pym."'],
  });

  CASE('empty', {
    night: 5, title: 'The Empty Case', bag: ['case', '#a8506b'], keep: ['carrot', 'A signed copy, by Rex Thunder'],
    people: {
      rosalind: { name: 'Rosalind Thorne', face: { sk: '#f3d3ba', hr: '#7a2f2a', hs: 'long', top: '#2d5a52', sh: 'long', ear: '#ffb454' }, v: 6,
        say: ["Good evening. A dark pink case. It is empty.", ["There is nothing inside it at all. I simply like the case.", 'empty_'], ["I teach sums at a small school. A quiet life.", 'sums'], ["Do hurry. Pudding won't eat for anybody but me.", 'pudding']],
        ask: { book: ["I have never seen those pages. They look... rather exciting.", 'never'], carrot: "For Pudding.", pen: "Every teacher has a red pen.", letter: "Oh, please don't read that out." }, no: "I'm afraid I couldn't say. Is my face red?" },
      felix: { name: 'Felix Marr', face: { sk: '#dcae86', hr: '#23262e', hs: 'swept', top: '#6d5c7a', sh: 'square', gl: 1 }, v: 2,
        say: ["Hold on. That's MY case. Felix Marr. Of the newspapers. You'll have heard of me.", ["There's a novel in it. I am Rex Thunder. Yes. THE Rex Thunder.", 'rex'], ["I typed every word of it myself, on my trusty machine.", 'typed'], ["Animals? Can't stand them. There isn't one in the book.", 'animals']],
        ask: { book: "My masterpiece! What's it about? It's about... four hundred pages.", carrot: "A... writer's snack.", pen: "I never make mistakes.", letter: "Fan mail. I get sacks of it." }, no: "Look, do you know who I am?" } },
    things: {
      book: { art: 'manus', name: 'Pile of pages', d: '"THE WIND HAS MY HAT", by Rex Thunder.', f: [['Read a page', '"She leapt onto Pudding, the fastest horse in the valley, and Pudding was not even tired."'], ['Look at the writing', 'All four hundred pages are written by hand, in round, neat, joined-up letters.']] },
      pen: { art: 'pen', name: 'Red pen', d: 'Nearly empty.', f: [['Look at the pages again', 'Every spelling mistake is circled in red, with "see me" beside it.']] },
      carrot: { art: 'carrot', name: 'Bag of carrots', d: 'With the tops still on.', f: [['Look closer', 'One has a big, square, horse-shaped bite out of it.']] },
      letter: { art: 'letter', name: 'Letter from a publisher', d: 'It begins, "Dear Rex".', f: [['Read on', '"...and we quite understand that the school must never find out."']] } },
    ties: [
      { a: 'book', b: 'typed', k: 'clash', who: 'felix', say: "By hand? My typewriter... writes in... joined-up. Oh, forget it.", out: ['felix'] },
      { a: 'book', b: 'animals', k: 'clash', who: 'felix', say: "A horse called Pudding? I thought that was the hero!", out: ['felix'] },
      { a: 'book', b: 'pudding', k: 'agree', who: 'rosalind', say: "...Yes. He's real. He is not the fastest horse in the valley. I am Rex Thunder. Please don't tell the school.", out: ['felix', 'nobody'] },
      { a: 'carrot', b: 'pudding', k: 'agree', who: 'rosalind', say: "He starts them and then loses interest. He's a creative.", out: ['felix', 'nobody'] },
      { a: 'pen', b: 'sums', k: 'agree', who: 'rosalind', say: "I can't help it. I mark everything. I marked my own birthday card.", out: ['felix'] },
      { a: 'letter', b: 'sums', k: 'agree', who: 'rosalind', say: "The head teacher thinks Rex Thunder is a bad influence.", out: ['felix', 'nobody'] },
      { a: 'book', b: 'empty_', k: 'clash', who: 'rosalind', say: "Well, it is empty of anything I'd like to talk about.", out: [] }],
    choices: { rosalind: 'Give it to Rosalind Thorne', felix: 'Give it to Felix Marr', nobody: 'Nobody gets it tonight' }, right: 'rosalind',
    end: { rosalind: "Thank you for being quiet about it. I shall put you in the next one. You'll be on a boat.", felix: "Ha! Front page tomorrow. 'My Life as Rex Thunder'.", nobody: "Then I shall have to remember chapter nineteen. All of it. By heart." },
    letters: ['"Chapter One. It was a dark night at Desk 9, and the clerk was not afraid. (Thank you. R.)"', '"MARR ADMITS HE CANNOT RIDE A HORSE. The real Rex Thunder has not been found, and is very cross."'],
  });

  CASE('duck', {
    night: 6, title: 'The Breathing Bag', bag: ['duffel', '#4f7d8c'], keep: ['feather', 'One feather, given on purpose'],
    people: {
      albie: { name: 'Albie Finch', face: { sk: '#a86f49', hr: '#d8d4ca', hs: 'fringe', old: 1, top: '#5f7f5a', hat: 'flat', sh: 'round' }, v: 1,
        say: ["Ah. You've got my bag. Did it... do anything?", ["It's laundry. Only laundry. It settles.", 'laundry'], ["I bought two seats, because I like the room.", 'seats'], ["We go everywhere together. Me and my... laundry.", 'together']],
        ask: { duck: "Admiral! Oh, you found him. Is he cross? He looks cross.", crumbs: "Laundry gets hungry.", vet: "Ah. You can read, then.", ticket: "He likes the window." }, no: "Best not to shake the bag, whatever you do." },
      vera: { name: 'Vera Stroud', face: { sk: '#f4dcc8', hr: '#e6c34a', hs: 'big', top: '#b9553f', sh: 'long', ear: '#8fc0b5' }, v: 10,
        say: ["Darling. The moving bag. It's mine.", ["It's a rare Cinder Island pond duck. I bought it last week.", 'week'], ["It answers to nothing. Birds have no names, darling.", 'names'], ["It's for a hat.", 'hat']],
        ask: { duck: "There it is. Gorgeous. It would go with my shoes.", crumbs: "Birds eat pearls, I expect.", vet: "I don't read other people's letters, darling. What does it say?", ticket: "I fly first class. Whoever sat in row twelve?" }, no: "Ask me something about hats." } },
    things: {
      duck: { art: 'duck', name: 'A duck', d: 'A very calm duck. It looks at you as if you work for it.', f: [['Look at its leg', 'A brass ring: "ADMIRAL. Six years\' good service."'], ['Say "Admiral"', 'It salutes. There is no other word for it.']] },
      crumbs: { art: 'crumbs', name: 'Paper bag of crumbs', d: 'With the crusts cut off.', f: [['Look closer', 'Somebody has written "ELEVENSES" on it.']] },
      vet: { art: 'letter', name: "Vet's letter", d: 'Folded into a side pocket.', f: [['Read it', '"Admiral is fit to fly, in the cabin, with Mr A. Finch, who is also fit to fly."']] },
      ticket: { art: 'tickets', name: 'Two boarding passes', d: 'Seats 12A and 12B.', f: [['Read the names', '"Mr A. Finch" and "Mr A. Duck".']] } },
    ties: [
      { a: 'duck', b: 'week', k: 'clash', who: 'vera', say: "Six years? It doesn't look a day over two.", out: ['vera'] },
      { a: 'duck', b: 'names', k: 'clash', who: 'vera', say: "It saluted. Darling, it SALUTED. I can't put that on a hat.", out: ['vera'] },
      { a: 'vet', b: 'week', k: 'clash', who: 'vera', say: "Finch? Isn't that another kind of bird?", out: ['vera'] },
      { a: 'vet', b: 'together', k: 'agree', who: 'albie', say: "All right. It isn't laundry. He gets stared at, you see. He doesn't mind. I mind for him.", out: ['vera', 'kennel'] },
      { a: 'ticket', b: 'seats', k: 'agree', who: 'albie', say: "He had a ticket! Bought and paid for! He's better behaved than row thirteen.", out: ['vera', 'kennel'] },
      { a: 'duck', b: 'laundry', k: 'clash', who: 'albie', say: "Well... he's very clean.", out: [] }],
    choices: { albie: 'Give the bag, and Admiral, to Albie', vera: 'Give the duck to Vera Stroud', kennel: 'Put the duck in the kennels' }, right: 'albie',
    end: { albie: "Come on, Admiral. Say good night to the clerk. ...He says carry on.", vera: "Come along, hat.", kennel: "Can I sit with him? He's never been on his own in the dark." },
    letters: ['"Quack. (He insisted on signing it himself.) A. Finch."', '"He got out by himself, walked past two guards and sat down in seat 12A. No thanks to you. A. Finch."'],
  });

  CASE('twice', {
    night: 6, title: 'Forty Twice', bag: ['case', '#d6a23f'], keep: ['candle', 'A birthday candle, used twice'],
    people: { sunniva: { name: 'Sunniva Holt', face: { sk: '#f3cfb0', hr: '#e8c76a', hs: 'braids', top: '#b9553f', sh: 'round' }, v: 7,
      say: ["Hi. This is going to sound silly. Yellow case.", ["I turned forty twice this week.", 'twice_'], ["I left on Tuesday and landed the day before I left.", 'before'], ["My twin brother is a day older than me now. He's unbearable about it.", 'twin'], ["The tall trophy inside is for being late.", 'late']],
      ask: { passes: "Look at the dates. I did.", cards: "People were very kind. Twice.", trophy: "They gave it to me when I finally turned up.", umbrella: "It works fine. It's just shy." }, no: "I know how it sounds. I've been hearing it all week." } },
    things: {
      passes: { art: 'tickets', name: 'Two boarding passes', d: 'One out, one back.', f: [['Read the dates', 'She took off on the 9th, crossed the date line, and landed on the 8th.']] },
      cards: { art: 'cards', name: 'Birthday cards', d: 'Two piles, with two ribbons.', f: [['Read them', 'One pile says "Happy 40th!" The other says "Happy 40th! Again!"']] },
      trophy: { art: 'trophy', name: 'Small trophy', d: 'Heavy, for its size.', f: [['Read the plate', '"Island Fun Run. LAST. With Love."']] },
      umbrella: { art: 'umbrella', name: 'Umbrella', d: 'It will not open.', f: [['Try again', 'It opens. It closes itself again, slowly.']] } },
    ties: [
      { a: 'passes', b: 'before', k: 'agree', who: 'sunniva', say: "The date line! You fly over it and it's yesterday. Nobody ever believes me.", out: ['nobody'] },
      { a: 'passes', b: 'twice_', k: 'agree', who: 'sunniva', say: "Yes! I had my birthday on the 9th, got on a plane, and woke up with it still to come.", out: ['nobody'] },
      { a: 'cards', b: 'twice_', k: 'agree', who: 'sunniva', say: "I ate two whole cakes. I regret nothing.", out: ['nobody'] },
      { a: 'trophy', b: 'late', k: 'agree', who: 'sunniva', say: "I stopped to help a snail.", out: ['nobody'] },
      { a: 'cards', b: 'twin', k: 'agree', who: 'sunniva', say: "He sent the second pile. It says 'from your elder'.", out: [] }],
    choices: { sunniva: 'Give it to Sunniva Holt', nobody: 'Send her away. That cannot be true' }, right: 'sunniva',
    end: { sunniva: "You believed me! Right. Here's a candle. It's still good for one more.", nobody: "It's true, though. That's the annoying part." },
    letters: ['"Thank you for yesterday, which for me is tomorrow. Sunniva."', '"My brother says he told you so. He says it a day early. Please send my case. S. Holt."'],
  });

  CASE('music', {
    night: 7, title: 'Three for the Music Box', bag: ['case', '#3b3f4c'], scan: 1, keep: ['note8', 'Eight bars of a march, on paper'],
    people: {
      ida: { name: 'Ida Crane', face: { sk: '#f2d2bb', hr: '#3a2f3f', hs: 'bun', top: '#5d4b7a', sh: 'long', ear: '#ffb454' }, v: 10,
        say: ["That black case is mine. A music box, very dear to me.", ["It plays a slow waltz. I have heard it every night since I was a girl.", 'waltz'], ["I am travelling alone.", 'alone'], ["It has never needed mending or cleaning.", 'clean_']],
        ask: { box: "Isn't it darling?", polish: "A lady keeps things nice.", tix: "I have no idea whose those are.", paper: "I never read the news. So sad.", number: "What number?" }, no: "I'm sure I don't know." },
      julius: { name: 'Julius Reed', face: { sk: '#e2b592', hr: '#3a2f3f', hs: 'side', bd: 'tash', top: '#24303a', sh: 'long', bow: 1 }, v: 2,
        say: ["Excuse me. That case is mine, and I have never seen this lady before.", ["I have never met her in my life.", 'met'], ["The music box plays a waltz. Everybody knows that.", 'waltz2'], ["If it isn't mine, then I am quite sure it is hers.", 'hers']],
        ask: { box: "One, two, three. One, two, three. A waltz.", polish: "Not mine. Hers? No. I don't know her.", tix: "A coincidence of seats.", paper: "Terrible business, that robbery.", number: "Music boxes don't have numbers." }, no: "I couldn't possibly comment. Ask her. Whoever she is." },
      bea: { name: 'Bea Halloway', face: { sk: '#8a5c40', hr: '#241a18', hs: 'short', top: '#3b5a4a', cap: 1, sh: 'square' }, v: 5,
        say: ["Bea Halloway, night guard at the Lumen Museum. I've been following that case for nine days.", ["Every piece in our museum has a number on the bottom.", 'number_'], ["It plays the March of the Tin Soldiers. I hear it on every round.", 'march'], ["I was asleep when it was taken. That's on me. I'd like to put it right.", 'asleep']],
        ask: { box: "That's her. That's the box.", polish: "Somebody's painted over something.", tix: "Two seats together. Interesting.", paper: "They spelled my name wrong.", number: "M.214. I could say that in my sleep. I suppose I did." }, no: "I only know my museum. But I know it well." } },
    things: {
      box: { art: 'musicbox', name: 'Music box', d: 'Blue enamel, with a tiny brass key.', f: [['Wind it up', 'Left, right, left, right! It is a march. You want to salute.'], ['Turn it over', 'A square of fresh black paint on the bottom.']] },
      tix: { art: 'tickets', name: 'Two boarding passes', d: 'Stapled together, in the front pocket.', f: [['Read them', 'Seats 3A and 3B. Mr and Mrs J. Crane.']] },
      paper: { art: 'news', name: 'Newspaper', d: 'Nine days old.', f: [['Read it', '"MUSEUM ROBBED. Guard Bee Hallo Way says, \'I only shut my eyes.\'"']] },
      polish: { art: 'ink', name: 'Pot of black paint', d: 'With a very small brush.', f: [['Look at the brush', 'Still tacky.']] },
      number: { art: 'number', name: 'Hidden number', at: 'scan', d: 'The scanner sees straight through the paint.', f: [['Read it', 'Scratched into the metal: "M.214".']] } },
    ties: [
      { a: 'box', b: 'waltz', k: 'clash', who: 'ida', say: "Did I say waltz? I meant... a brisk waltz.", out: ['ida'] },
      { a: 'box', b: 'waltz2', k: 'clash', who: 'julius', say: "Left, right... One, two, thr... Oh, Ida, you said it was a WALTZ.", out: ['julius', 'ida'] },
      { a: 'tix', b: 'met', k: 'clash', who: 'julius', say: "Never met her properly. We've only been married for eleven years.", out: ['julius', 'ida'] },
      { a: 'tix', b: 'alone', k: 'clash', who: 'ida', say: "Julius! You STAPLED them?", out: ['ida', 'julius'] },
      { a: 'number', b: 'number_', k: 'agree', who: 'bea', say: "M.214. There you are, old girl. Let's go home.", out: ['ida', 'julius'] },
      { a: 'box', b: 'march', k: 'agree', who: 'bea', say: "Left, right, left, right. Nine days since I heard that.", out: ['ida', 'julius'] },
      { a: 'polish', b: 'clean_', k: 'clash', who: 'ida', say: "I was... touching it up.", out: ['ida'] },
      { a: 'waltz', b: 'waltz2', k: 'agree', who: 'julius', say: "You see? We both say waltz. Two strangers can't both be wrong.", out: [] }],
    choices: { ida: 'Give it to Ida Crane', julius: 'Give it to Julius Reed', bea: 'Give it to Bea Halloway' }, right: 'bea',
    end: { ida: "Thank you, dear. Come, Jul... stranger.", julius: "Most kind. Ida, get the... I mean, goodbye, madam.", bea: "Thank you. I'm going to sit up with it tonight. With both eyes open." },
    after: { bea: [['bea', "One more thing. A man offered them money for it, tonight, in this airport. A man from an auction house. He never gave a name."]] },
    letters: ['"Back on her shelf. I play it once each round. If you ever need a guard, call one. Bea."', '"We are selling it at Fairweather\'s. What a helpful desk. I. and J."'],
  });

  CASE('globe', {
    night: 7, title: 'The Snow Globe', bag: ['pack', '#b9553f'], keep: ['globe', 'A snow globe, glued, with a wonky penguin'],
    people: {
      nadia: { name: 'Nadia Brook', face: { sk: '#9c6844', hr: '#241818', hs: 'long', top: '#7db7d6', sh: 'round' }, v: 6,
        say: ["That's my rucksack. And yes. The snow globe in it is from the shop. I took it.", ["I took it at ten o'clock. Just me.", 'ten'], ["My brother was asleep the whole time.", 'brother'], ["So you can write down my name and leave him out of it.", 'me']],
        ask: { globe: "It was me. Can we be quick?", snote: "That's... my writing. I was upset.", pass: "Yes, that's my flight.", coins: "I don't know where those came from." }, no: "I already told you. It was me." },
      kit: { name: 'Kit Brook', face: { sk: '#9c6844', hr: '#241818', hs: 'mop', top: '#ffb454', kid: 1 }, v: 9,
        say: ["...", ["I wasn't asleep.", 'awake'], ["I like penguins.", 'penguins']],
        ask: { globe: "It broke. It wasn't meant to break.", snote: "I can't spell it.", pass: "We were on the plane for ages.", coins: "That's all of it. I counted." }, no: "..." } },
    things: {
      globe: { art: 'globe', name: 'Broken snow globe', d: 'A penguin on a hill. Cracked. The shop\'s sticker is still on it.', f: [['Read the sticker', '"Halfway Gifts. 6 crowns. Missing from shelf: 10 p.m."']] },
      pass: { art: 'stub', name: "Nadia's boarding pass", d: 'From tonight.', f: [['Read it', 'Miss N. Brook, landed 11.10 p.m. Master K. Brook came on the early flight with his school, landed 9.30 p.m.']] },
      snote: { art: 'kidnote', name: 'Folded note', d: 'Pencil, pressed very hard.', f: [['Read it', '"SORY I BROCK IT. I WIL PAY."']] },
      coins: { art: 'coins', name: 'Sock full of coins', d: 'It jingles.', f: [['Count it', 'Five crowns and ninety-one bits. Nine bits short of six crowns.']] } },
    ties: [
      { a: 'pass', b: 'ten', k: 'clash', who: 'nadia', say: "...I was still in the air at ten. Fine. It wasn't me. He's only six.", out: ['report', 'nothing'] },
      { a: 'snote', b: 'awake', k: 'agree', who: 'kit', say: "I wrote it after. I was going to put it through the shop door.", out: ['report', 'nothing'] },
      { a: 'coins', b: 'penguins', k: 'agree', who: 'kit', say: "It's all my money. The penguin looked cold.", out: ['report', 'nothing'] },
      { a: 'snote', b: 'brother', k: 'clash', who: 'nadia', say: "He should have been asleep. He's a terrible sleeper and a worse speller.", out: ['report'] },
      { a: 'globe', b: 'ten', k: 'agree', who: 'nadia', say: "There. Ten o'clock. It says so. So it was me.", out: [] }],
    choices: { report: 'Report Nadia for stealing', nothing: 'Say nothing and send them off', shop: 'Walk Kit to the shop to say sorry and pay' }, right: 'shop',
    end: { report: "Write it down, then. Just don't tell him why I'm late.", nothing: "Thanks. ...He hasn't stopped crying, though. I don't think this fixed it.", shop: "I said it. I said sorry. The lady said she drops them all the time." },
    after: { shop: [['you', "You were nine bits short of six crowns. You happened to find nine bits in your coat."]] },
    letters: ['"DEER DESK 9. THE PENGWIN IS FINE. FROM KIT."', '"My brother still has the snow globe. He keeps it in a drawer, and he won\'t look at it. N. Brook."'],
  });

  CASE('forms', {
    night: 8, title: 'Forty Signatures', bag: ['trunk', '#7a5a4a'], empty: 1, keep: ['teapot', 'A teapot lid. She kept the pot'],
    people: {
      maud: { name: 'Maud Penrose', face: { sk: '#f2d4bf', hr: '#efece6', hs: 'bun', old: 1, gl: 1, top: '#3f8a8c', sh: 'round' }, v: 6,
        say: ["I want to know who sold my trunk.", ["I have sat on that bench for five nights. I never left.", 'bench'], ["I asked at this desk every single evening. Before your time, dear.", 'asked'], ["It had my husband's letters in it. And a teapot.", 'letters_']],
        ask: { form: "My name isn't even on it.", stack: "Oh, you poor man. You never read a word.", claims: "One a night. I kept them all. I keep everything.", bill: "Forty crowns? For Harold's letters?" }, no: "I'm old, dear, not magic." },
      bram: { name: 'Bram Tolliver', face: { sk: '#d9a582', hr: '#6b625a', hs: 'bald', bd: 'tash', top: '#4a5a4a', sh: 'square', tie: '#b9553f' }, v: 0,
        say: ["What's all this? It's all in order. It's always in order.", ["The form says nobody asked for it. Five nights, nobody asked. That's the law.", 'nobody2'], ["I read every form that crosses my desk.", 'read'], ["I never took a penny. Look in my pockets. There's lint.", 'penny']],
        ask: { form: "Signed and dated. That's my signature. What's wrong with it?", stack: "Those are for later. It saves time.", claims: "Nobody showed me those.", bill: "Fairweather's. They always pay promptly." }, no: "Ask Quill. I just sign." } },
    things: {
      form: { art: 'form', name: 'Release form', d: '"This item is unclaimed and may be sold." Signed: B. Tolliver.', f: [['Read all of it', 'Where it says "name of passenger", somebody has typed "NAME OF PASSENGER".']] },
      stack: { art: 'stack', name: 'Stack of forms', d: 'Forty of them, for next month.', f: [['Flip through them', 'All blank. All signed already.']] },
      claims: { art: 'tickets', name: 'Five claim slips', d: 'Tied with a hair ribbon.', f: [['Read the stamps', 'Stamped at Desk 9, one for each of the last five nights: "PASSENGER WAITING".']] },
      bill: { art: 'receipt', name: 'Bill of sale', d: 'From Fairweather\'s.', f: [['Read it', 'Forty crowns, paid to "HALFWAY AIRPORT, storage". Not to any person.']] } },
    ties: [
      { a: 'form', b: 'read', k: 'clash', who: 'bram', say: "'Name of passenger... NAME OF PASSENGER.' Oh. Oh, no.", out: ['stole', 'late'] },
      { a: 'stack', b: 'read', k: 'clash', who: 'bram', say: "They're signed. They're blank and they're signed. How long have I been doing that?", out: ['stole', 'late'] },
      { a: 'claims', b: 'nobody2', k: 'clash', who: 'bram', say: "She did ask. Five times. And I signed that nobody had.", out: ['late'] },
      { a: 'claims', b: 'asked', k: 'agree', who: 'maud', say: "Every evening. The kettle boy stamped them for me.", out: ['late'] },
      { a: 'bill', b: 'penny', k: 'agree', who: 'bram', say: "Not a penny, I told you. It goes upstairs. I never asked where.", out: ['stole'] },
      { a: 'bill', b: 'letters_', k: 'clash', who: 'maud', say: "Forty crowns. He wrote to me every day for a year.", out: [] }],
    choices: { late: 'Maud asked too late. Rules are rules', stole: 'Tolliver sold it for himself', never: 'Tolliver signed it without ever reading it' }, right: 'never',
    end: { late: "Five nights, dear. I have the ribbon.", stole: "I never took a penny. I've been a fool. That's a different thing.", never: "Eleven years. Eleven years of forms. ...What do you need, clerk? Anything. I've got a lot of keys." },
    after: { never: [['maud', "Then let him help you find it, dear. He looks like he needs a job to do."], ['bram', "There's a belt behind Switch 7. It's on no map I ever saw. I always thought: not my business. I think it had better be."]] },
    letters: ['"He has read me all of Harold\'s letters, out loud. Every word. He\'s learning. Maud."', '"I am still on the bench. Maud Penrose."'],
  });

  CASE('ana', {
    night: 8, title: 'The Quiet Passenger', bag: ['case', '#4b86a8'], keep: ['shell', 'A shell, and how to sign "thank you"'],
    people: {
      ana: { name: 'Ana Verde', face: { sk: '#c68e66', hr: '#33211c', hs: 'curly', top: '#6fa36b', sh: 'round' }, v: 8, writes: 1,
        say: [["(She writes it down) I'm deaf. Please write, or look at me when you talk.", 'deaf'], ["(She writes) Blue case. My name is in it, in thread.", 'thread'], ["(She writes) I don't know this man.", 'dontknow']],
        ask: { coat: "(She smiles, and holds out her sleeve. The same green stitches.)", shells: "(She writes) From every beach. 31 so far.", book: "(She writes) My diary. No peeking. OK, one page." }, no: "(She shrugs, and taps her notebook: ask me again?)" },
      grant: { name: 'Grant Locke', face: { sk: '#eec3a0', hr: '#8a4b2c', hs: 'swept', top: '#c98f4e', sh: 'square', tie: '#24303a' }, v: 11,
        say: ["Don't trouble her. I'll speak for her. We're together.", ["We talked all the way over on the plane.", 'talked'], ["She told me I could collect the case for her.", 'told'], ["It's just clothes. She said so. Out loud.", 'clothes']],
        ask: { coat: "Her coat. As I said. Clothes.", shells: "Oh, she... likes soup?", book: "Boring stuff. I expect." }, no: "Look, just give it to me and I'll pass it on." } },
    things: {
      coat: { art: 'coat', name: 'Rain coat', d: 'Yellow, with a deep hood.', f: [['Look in the collar', 'Sewn in green thread: "Ana".']] },
      shells: { art: 'shell', name: 'Jar of shells', d: 'Every shell has a tiny date on it.', f: [['Read some', 'Thirty-one beaches, over nine years.']] },
      book: { art: 'book', name: 'Diary', d: 'Small, tidy writing.', f: [['Read one page', '"A man on the plane talked at me for an hour. I told him, in writing, that I can\'t hear. He kept going. He was very interested in my case."']] } },
    ties: [
      { a: 'coat', b: 'thread', k: 'agree', who: 'ana', say: "(She nods, and signs her name. You try it too. She laughs.)", out: ['grant', 'nobody'] },
      { a: 'talked', b: 'deaf', k: 'clash', who: 'grant', say: "Deaf? She never SAID. ...Ah.", out: ['grant'] },
      { a: 'clothes', b: 'deaf', k: 'clash', who: 'grant', say: "Out loud. Well. Not LOUD loud.", out: ['grant'] },
      { a: 'told', b: 'dontknow', k: 'clash', who: 'grant', say: "She's joking. We joke. We have a joke.", out: [] },
      { a: 'book', b: 'talked', k: 'clash', who: 'grant', say: "It's rude to read diaries, you know.", out: ['grant'] },
      { a: 'book', b: 'told', k: 'clash', who: 'grant', say: "I only said it looked like a valuable sort of case.", out: ['grant'] },
      { a: 'shells', b: 'clothes', k: 'clash', who: 'grant', say: "She wears them?", out: ['grant'] }],
    choices: { ana: 'Give it to Ana', grant: 'Give it to Grant, to pass on', nobody: 'Nobody gets it tonight' }, right: 'ana',
    end: { ana: "(She signs 'thank you'. You sign it back. Your thumb is wrong. She fixes it.)", grant: "Good, good. Come on, then, er... you.", nobody: "(She writes) OK. I'll wait. Please don't give it to him." },
    letters: ['"32 beaches. I found one that sounds nice, my sister says. Ana."', '"(In small, tidy writing) He sold my shells. Next time, please ask ME. Ana."'],
  });

  CASE('accused', {
    night: 9, title: 'Your Own Locker', bag: ['box', '#7a3f4a'], keep: ['badge0', 'Your badge, polished by Officer Varga'],
    people: {
      quill: { name: 'Director Quill', face: { sk: '#f0cdb4', hr: '#cfd2d6', hs: 'sharp', top: '#24303a', sh: 'long', ear: '#fbeed3' }, v: 4,
        say: ["A necklace, in your locker. I am so disappointed, and I have buyers coming at nine.", ["It has been in there since Monday. I am quite certain.", 'monday2'], ["Nobody but you can open that locker.", 'only'], ["I have no guests tonight. None.", 'guests']],
        ask: { neck: "Beautiful, isn't it? What a waste of a young career.", wrap: "Newspaper. How grubby.", keylog: ["The master key never leaves my office.", 'office'], cup: "I don't take sugar. Whose is that?" }, no: "I sign the cheques. Do ask somebody lower." },
      varga: { name: 'Officer Ines Varga', face: { sk: '#c99670', hr: '#2b1d1a', hs: 'tight', top: '#24435a', cap: 1, sh: 'square' }, v: 3,
        say: ["I have to ask, clerk. Eleven years ago it was the same thing. Jewels, a locker, the night clerk.", ["The last clerk ran away. You're still here. I noticed that.", 'ran'], ["Prove it wasn't you, and I'll believe you.", 'prove']],
        ask: { neck: "Reported missing tonight. Ten o'clock.", wrap: "Look at the date.", keylog: "Who signs for keys at one in the morning?", cup: "Three sugars, stirred with a pen. That's a person with habits." }, no: "You're the detective tonight. I'm only the officer." } },
    things: {
      neck: { art: 'necklace', name: 'Ruby necklace', d: 'Far too heavy to be yours.', f: [['Look at the box', 'A shop ticket: "Sold today. 9.40 p.m."']] },
      wrap: { art: 'news', name: 'Newspaper wrapping', d: 'The necklace was wrapped in it.', f: [['Read the date', "It is tonight's late edition."]] },
      keylog: { art: 'form', name: 'Key book', d: 'Who took which key, and when.', f: [['Find tonight', '"Master key. Out 12.40, back 12.55. Signed C. Quill, for a guest."']] },
      cup: { art: 'teacup', name: 'Teacup on the lockers', d: 'Left on top of your locker. Still warm.', f: [['Look inside', 'Three sugars, and a slice of lemon.']] } },
    ties: [
      { a: 'wrap', b: 'monday2', k: 'clash', who: 'quill', say: "Tonight's paper. On Monday. I see the difficulty.", out: ['me', 'odile'] },
      { a: 'neck', b: 'monday2', k: 'clash', who: 'quill', say: "Sold at 9.40 tonight... He told me it was from Monday. I mean. One hears things.", out: ['me', 'odile'] },
      { a: 'keylog', b: 'only', k: 'clash', who: 'quill', say: "Well, the master key opens everything. Obviously. That's what it is for.", out: ['me', 'odile'] },
      { a: 'keylog', b: 'guests', k: 'clash', who: 'quill', say: "I... lent it to a friend of the airport. For fifteen minutes. He was very polite.", out: ['me', 'odile'] },
      { a: 'keylog', b: 'office', k: 'clash', who: 'quill', say: "It left once. Tonight. Briefly.", out: ['me'] }],
    choices: { me: 'Say nothing. Let them search you', odile: 'It must have been Odile Marsh, come back', guest: "It was the director's guest, with her key" }, right: 'guest',
    end: { me: "No. No, I don't like this. I'm giving you until tomorrow night, clerk.", odile: "Odile? Nobody has seen Odile for eleven years. Try again tomorrow.", guest: "A guest with a master key. Now that is worth a walk upstairs, Director. After you." },
    after: { guest: [['varga', "It was the same with Odile Marsh, wasn't it? The same trick. I was new. I believed it. I've been sorry for eleven years."]] },
    letters: ['"Your badge is enclosed. I polished it. V."', '"Hold on to this note until I find something better. I am still looking. V."'],
  });

  CASE('captain', {
    night: 9, title: 'The Two Captains', bag: ['case', '#24303a'], keep: ['plane', 'A model plane, flown once round the desk'],
    people: {
      juno: { name: 'Captain Juno Reyes', face: { sk: '#b97f58', hr: '#8f8a86', hs: 'short', old: 1, top: '#1e2a44', sh: 'square', cap: 2 }, v: 5,
        say: ["Evening. Flight case. It went round without me.", ["Flew out of here for thirty years. Last flight was eleven years back.", 'last'], ["My log book's in it. Every flight I ever flew.", 'log'], ["I bring it back once a year and have a sandwich by the runway.", 'sandwich']],
        ask: { logbook: ["Go on, read the last page. Strange night, that.", 'strange'], hat: "That's my old hat. Sweat and all.", costume: "Ha! That's not mine.", lunch: "Egg and cress. Every year." }, no: "Ask me about weather. I'm good on weather." },
      dun: { name: '"Captain" Dunmore', face: { sk: '#f3cdb0', hr: '#c2793a', hs: 'short', bd: 'tash', top: '#1e2a44', sh: 'round', cap: 2 }, v: 2,
        say: ["Roger that! Captain Dunmore! That's my flight case! Over!", ["I flew the big ones for thirty years. Flap, flap, flap.", 'flap'], ["This uniform was given to me by the King of Planes.", 'king'], ["I sat here yesterday, and today, and I'll sit here tomorrow.", 'sit']],
        ask: { logbook: "Ah yes. The book of... logs.", hat: "My spare hat! Over!", costume: "That must have blown in here. Over.", lunch: "Captain's rations!" }, no: "You'd have to ask the tower! Over!" } },
    things: {
      logbook: { art: 'logbook', name: "Pilot's log book", d: 'Thirty years of small, square writing.', f: [['Read the last page', '"Final flight, HB 118 to Port Sable. Gate 6. One passenger never boarded: A. F. We waited. He waved from the window."', { note: 'log118' }]] },
      hat: { art: 'hat', name: "Captain's hat", d: 'Well worn.', f: [['Look inside', 'A name tape: "REYES".']] },
      costume: { art: 'receipt', name: 'Crumpled receipt', d: 'It fell off somebody\'s sleeve.', f: [['Read it', '"One pilot costume, large. Please return by Sunday. PARTY PALS."']] },
      lunch: { art: 'sandwich', name: 'Sandwich', d: 'Egg and cress, in brown paper.', f: [['Read the paper', '"To the runway. Same as ever. J."']] } },
    ties: [
      { a: 'costume', b: 'king', k: 'clash', who: 'dun', say: "The King of Planes also owns a party shop! ...Over. And out.", out: ['dun'] },
      { a: 'hat', b: 'log', k: 'agree', who: 'juno', say: "R-E-Y-E-S. My mum sewed that in. I was forty.", out: ['dun', 'nobody'] },
      { a: 'logbook', b: 'last', k: 'agree', who: 'juno', say: "HB 118. The very last one. There's not been a flight with that number since.", out: ['dun', 'nobody'] },
      { a: 'lunch', b: 'sandwich', k: 'agree', who: 'juno', say: "Same sandwich, same bench. You get used to a view.", out: ['dun'] },
      { a: 'logbook', b: 'flap', k: 'clash', who: 'dun', say: "All right. They don't flap. I just like the hat.", out: ['dun'] }],
    choices: { juno: 'Give it to Captain Reyes', dun: 'Give it to "Captain" Dunmore', nobody: 'Ground them both' }, right: 'juno',
    end: { juno: "Good clerk. That passenger, by the way. The one who waved. I'd know him again.", dun: "Chocks away! Which way is away?", nobody: "I'll have my sandwich and wait. It's a good night for it." },
    letters: ['"Fair winds, Desk 9. If you need a plane held at the gate, you know who to call. J. Reyes."', '"I cannot find reverse. Over. Dunmore."'],
  });

  /* the last case: your friend, at your desk, asking for the grey suitcase */
  CASE('alder', {
    night: 10, title: 'One Last Bag', bag: ['case', '#8b949c'], final: 1, keep: ['lamp', "Odile's desk lamp"],
    people: { alder: { name: 'Ambrose Alder', face: { sk: '#f0cfb6', hr: '#e9e6e0', hs: 'swept', old: 1, bd: 'neat', top: '#6a5a4a', sh: 'long', scarf: '#8fc0b5' }, v: 1,
      say: ["Good evening, my dear. You have found it, I see. My suitcase.", ["The grey one. It is mine. It has always been mine.", 'mine'], ["Shall we not make a fuss? We are friends.", 'friends'], ["My name is Ambrose Alder, and I am only waiting for my flight.", 'name_']],
      ask: { hankie: "A gift from... somebody with those letters.", board: "Old paper. You collect the strangest things.", lots: "I don't believe I know that signature.", tagg: "How curious. A joke, perhaps.", flightlog: "Pilots do tell stories.", photo: "Everybody looks like somebody." }, no: "You look tired, my dear. Give me the case and go home." } },
    things: {
      hankie: { art: 'hankie', name: 'His handkerchief', d: 'He lent it to you on the second night.', f: [['Look at the corner', 'Two letters in blue silk: "A. F."']] },
      board: { art: 'timetable', name: 'The old timetable', d: 'Eleven years old.', f: [['Find HB 118', '"HB 118, Port Sable, Gate 6. LAST FLIGHT."']] },
      tagg: { art: 'tag', name: "The grey suitcase's tag", d: 'It has been on there since the first night.', f: [['Read it', '"NIGHT CLERK, DESK 9."']] },
      lots: { art: 'form', name: 'Page from Carousel Zero', d: 'A list of other people\'s bags, with prices.', f: [['Read the bottom', 'Signed: "A. Fairweather, owner."']] },
      photo: { art: 'photo', name: "Odile's photograph", d: 'It was in the grey suitcase.', f: [['Look closer', 'Eleven years ago, at Switch 7. A man with a scarf is putting on somebody else\'s tag. He is smiling. It is a very kind smile.']] },
      flightlog: { art: 'logbook', name: "Captain Reyes's last page", d: 'She let you copy it.', f: [['Read it', '"HB 118. One passenger never boarded: A. F. He waved from the window."']] } },
    ties: [
      { a: 'a_father', b: 'a_brother', k: 'clash', who: 'alder', say: "My father's, my brother's... They were very close.", out: ['others', 'give'] },
      { a: 'a_brown', b: 'a_grey', k: 'clash', who: 'alder', say: "Brown, grey. The light in here is terrible.", out: ['others', 'give'] },
      { a: 'a_brown', b: 'mine', k: 'clash', who: 'alder', say: "Did I say brown? On the first night? What a memory you have.", out: ['others', 'give'] },
      { a: 'a_brother', b: 'mine', k: 'clash', who: 'alder', say: "Always mine, yes. Since my brother. Since my father. Since... quite.", out: ['give'] },
      { a: 'a_strap', b: 'a_father', k: 'clash', who: 'alder', say: "He... carried it by the strap. In his hand.", out: ['give'] },
      { a: 'a_past', b: 'a_step', k: 'clash', who: 'alder', say: "The third step. Ah. Now that was careless of me.", out: ['others', 'give'] },
      { a: 'hankie', b: 'name_', k: 'clash', who: 'alder', say: "A. F. Yes. One grows fond of a good handkerchief. I should have asked for it back.", out: ['others', 'give'] },
      { a: 'hankie', b: 'lots', k: 'agree', who: 'alder', say: "The same two letters. The same hand, even. You are good at this.", out: ['others', 'give'] },
      { a: 'lots', b: 'name_', k: 'clash', who: 'alder', say: "A. Fairweather. It is a better name than Alder, don't you think?", out: ['others', 'give'] },
      { a: 'board', b: 'a_flight', k: 'clash', who: 'alder', say: "The last HB 118 left eleven years ago. Yes. I have been waiting for something else.", out: ['others', 'give'] },
      { a: 'board', b: 'name_', k: 'clash', who: 'alder', say: "Only waiting for a flight that no longer flies. How sad it sounds, when you put it like that.", out: ['others', 'give'] },
      { a: 'flightlog', b: 'a_flight', k: 'clash', who: 'alder', say: "I did wave. It seemed polite.", out: ['others', 'give'] },
      { a: 'flightlog', b: 'hankie', k: 'agree', who: 'alder', say: "She noticed me. Pilots notice everything.", out: ['others', 'give'] },
      { a: 'tagg', b: 'mine', k: 'clash', who: 'alder', say: "'Night clerk, Desk 9.' She always did like her jokes. ...Oh. I ought not to know that.", out: ['give'] },
      { a: 'photo', b: 'a_past', k: 'clash', who: 'alder', say: "What a good photograph. She had an eye, Odile. I looked for that picture for eleven years.", out: ['others', 'give'] },
      { a: 'photo', b: 'name_', k: 'clash', who: 'alder', say: "I was wearing this very scarf. My wife said it made me look honest.", out: ['others', 'give'] },
      { a: 'a_odile', b: 'a_past', k: 'clash', who: 'alder', say: "You never told me her name, did you. No. You were too polite.", out: ['others', 'give'] }],
    choices: { give: 'Give him the grey suitcase', others: 'He is only the errand boy. Accuse the director', alder: 'He is A. Fairweather. Call Officer Varga' }, right: 'alder', need: 3,
    end: { give: "Thank you, my dear. You have been the best clerk of them all.", others: "The director? How dreadful. Then I will just take my case and leave you to it.", alder: "Yes. Well. It was a very good trick, for eleven years. And you made a lovely cup of tea." },
    letters: ['', ''],
  });
