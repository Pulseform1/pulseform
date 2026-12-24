  /* ---------- the ten nights ----------
     a line is [who, text, {slip, thing}]. who: you | alder | varga | bram | pip | quill | voice (the announcer) | letter
     hub talk (small) is there if you want it: people to chat to between jobs. */
  const FOLK = {
    alder: CASES.alder.people.alder,
    varga: CASES.stamps.people.varga,
    bram: CASES.forms.people.bram,
    quill: CASES.accused.people.quill,
    bea: CASES.music.people.bea, juno: CASES.captain.people.juno, dot: CASES.red.people.dot, albie: CASES.duck.people.albie, barnaby: CASES.bones.people.barnaby, marg: CASES.ginger.people.marg, wren: CASES.bear.people.wren, tomas: CASES.rabbit.people.tomas, hollis: CASES.holdall.people.hollis, maud: CASES.forms.people.maud,
    pip: { name: 'Pip Okonjo', face: { sk: '#6f4630', hr: '#1b1412', hs: 'puffs', top: '#e08e36', sh: 'round', goggles: 1 }, v: 8 },
    odile: { name: 'Odile Marsh', face: { sk: '#eac4a8', hr: '#8b7fa8', hs: 'long', old: 1, top: '#b9a3e0', sh: 'long' }, v: 5 },
    voice: { name: 'The Announcer', v: 5 }, you: { name: 'You' }, letter: { name: 'A letter' }, crisp: CASES.tag.people.crisp,
  };
  // Alder's small talk: plain chat, kept in the notebook like everything else, never marked as anything
  const CHAT = {
    a_brown: "It's a brown case. Scuffed at one corner.", a_father: "It was my father's. He carried it everywhere, by the handle.", a_flight: "I'm on the HB 118 to Port Sable. Delayed again!",
    a_tuesday: "I've had my tea at midnight every night since I got here on Tuesday.", a_strap: "It has a long strap and no handle at all. Such a nuisance.", a_past: "I've never once been past this desk. Is it nice, back there?",
    a_brother: "My brother gave it to me, the day I left home.", a_step: "Do mind the third step behind the lockers, my dear. It's loose.", a_grey: "Any sign of the grey one? ...The brown one, I mean. Brown.",
    a_flight2: "The board still says delayed. One learns to wait.", a_odile: "Whatever Odile put in that old case, my dear, just hand it to me. I'll keep it safe.",
  };
  const slip = k => ({ slip: k });
  const NIGHTS = [null,
    { name: 'The New Clerk', open: [
      ['bram', "You're the new night clerk? You're early. The last one was never early."],
      ['bram', "Desk 9. Lost and found. People lose things, you find who's lying. Five nights, then what's left gets sold. That's the law."],
      ['bram', "I'm Tolliver. I sign things. Don't bring me questions, bring me things to sign."],
      ['voice', "Good evening, and welcome to Halfway International. Would the owner of one left glove please stop looking so sad. It has been found."]],
      jobs: [{ t: 'case', id: 'bear' }, { t: 'case', id: 'ginger' }],
      late: [
        ['alder', "Forgive me. Is this where one reports a lost case? Ambrose Alder. I'm a very patient man, but I am running out of socks."],
        ['alder', "It's a brown case. Scuffed at one corner. It was my father's. He carried it everywhere, by the handle.", { slips: ['a_brown', 'a_father'] }],
        ['alder', "I'm on the HB 118 to Port Sable. Delayed again! So I shall be about. I make very good tea.", { slips: ['a_flight'] }],
        ['you', "You look for a brown case with a scuffed corner. There isn't one."],
        ['you', "At four in the morning the belt starts by itself. One bag comes round. A grey suitcase, old, with five little dials instead of a lock.", { art: 'grey' }],
        ['you', "There is no name on the tag. It says: NIGHT CLERK, DESK 9.", { art: 'tag', thing: 'tagg' }],
        ['you', "That's you."]], grey: 1 },
    { name: 'What the Light Goes Through', open: [
      ['pip', "Hiya! Pip. I fix the belts. And the lights. And the scanner, which I have just fixed, so now you've got a scanner."],
      ['pip', "Bag goes in, you see it in layers. Amber is soft stuff, green is paper and food, purple is metal. Slide through it. If something's hiding, it's hiding in a layer."],
      ['pip', "If you're stuck on anything, ring me. The red phone. I'm always awake. It's a condition."]],
      jobs: [{ t: 'case', id: 'loaf' }, { t: 'case', id: 'holdall' }, { t: 'scan', id: 'scan1', name: 'The late flight from Lumen', sub: 'A rush at the scanner', watch: ['alive', 'fishkey'], secs: 60, n: 1 }],
      late: [
        ['alder', "Midnight! Tea. I've had my tea at midnight every night since I got here on Tuesday.", { slips: ['a_tuesday'] }],
        ['alder', "You've got ink on your nose. Here, take my handkerchief. Keep it, keep it, I have others.", { art: 'hankie', thing: 'hankie' }],
        ['you', "Late, you drop a pencil. Under the desk, where nobody looks, somebody has scratched some words with a key."],
        ['you', '"ODILE MARSH, NIGHT CLERK. I DID NOT TAKE THEM."', { art: 'scratch', mood: 1 }],
        ['bram', "Odile? Who told you about Odile? Eleven years ago she took a box of jewels and ran. That's all there is. Sign here."]] },
    { name: 'Follow the Belt', open: [
      ['pip', "Two of the lads are off sick, so you're on the switches with me. It's easy. Every bag has a shape on its tag. Get it to the chute with the same shape."],
      ['pip', "If one goes wrong it just comes round again. They always come round again."],
      ['voice', "This is a staff announcement. A red bag is not always the red bag. Thank you."]],
      jobs: [{ t: 'sort', id: 'sort1', name: 'Hands on the switches', sub: 'The baggage sort', secs: 70, n: 1 }, { t: 'case', id: 'red' }, { t: 'case', id: 'tag' }],
      late: [
        ['alder', "Still no luck with my case? Ah, well. It has a long strap and no handle at all. Such a nuisance. You can't miss it.", { slips: ['a_strap'] }],
        ['alder', "You were behind the wall tonight, with the belts! I've never once been past this desk. Is it nice, back there?", { slips: ['a_past'] }],
        ['you', "Before you go, you look at the big map of the belts on the wall. You count the turns. You watch a yellow bag go round."],
        ['you', "It takes a turn that is not on the map."]] },
    { name: 'Staff Only', open: [
      ['pip', "Right. You've got a boy crying at your desk, and a rabbit in my machine. So. Here's a torch, and here's a door that says STAFF ONLY. You're staff."],
      ['pip', "Mr Dunn walks round with a lamp. He's harmless, but he'll march you back to your desk. Keep out of his light. Hide in things."]],
      jobs: [{ t: 'case', id: 'rabbit' }, { t: 'case', id: 'bones' }],
      trip: { id: 'badge', name: "Odile's locker", sub: 'The back rooms', goal: 'Find locker 9', intro: [['you', "Quiet now. If Odile Marsh worked here, she had a locker."]] },
      late: [
        ['alder', "You have dust on your sleeves! You've been exploring. How I envy you."],
        ['voice', "Would whoever has opened locker nine please note: it is a good locker. Look after it."]] },
    { name: 'False Bottoms', open: [
      ['varga', "Clerk. A word. Bags go missing here, more than anywhere else I know. Good ones. And people keep telling me about the helpful new clerk at Desk 9."],
      ['varga', "I'm not accusing you. I'm looking at you. It's different."]],
      jobs: [{ t: 'case', id: 'stamps' }, { t: 'case', id: 'empty' }, { t: 'scan', id: 'scan2', name: 'Two flights at once', sub: 'A rush at the scanner', watch: ['alive', 'hollow'], secs: 65, n: 2 }],
      trip: { id: 'photo', name: 'The Unclaimed Store', sub: 'The back rooms', goal: 'Find what Odile left on the shelves', intro: [['you', "Eleven years of shelves. If you wanted to hide a bag, where better than with a thousand others?"]] },
      late: [
        ['alder', "No brown case? I do miss it. My brother gave it to me, the day I left home.", { slips: ['a_brother'] }],
        ['you', "The tea is very good. It has a slice of lemon in it, and three sugars. He says that is how he takes his."]] },
    { name: 'Lights Out', dark: 1, open: [
      ['you', "At ten past eleven, every light in Halfway International goes out. Someone in the hall says 'Oh' and then giggles."],
      ['pip', "It's not me! I mean, it's not my fault! Here's a candle. The belts still turn if you turn them. I'll be in the Old Terminal, hitting something with a spanner."]],
      jobs: [{ t: 'case', id: 'duck' }, { t: 'case', id: 'twice' }, { t: 'sort', id: 'sort2', name: 'Sorting in the dark', sub: 'Only the lamps to see by', secs: 70, n: 2, dark: 1 }],
      trip: { id: 'clock', name: 'The Old Terminal', sub: 'The back rooms, by torchlight', goal: 'Find Pip, and find the clock', intro: [['you', "The Old Terminal closed eleven years ago. Tonight, with the power out, the door is open."]] },
      late: [
        ['alder', "In the dark, too! You are brave. Do mind the third step behind the lockers, my dear. It's loose.", { slips: ['a_step'] }],
        ['voice', "The lights will return shortly. Some of us never minded the dark."]] },
    { name: 'Two Strangers', open: [
      ['bram', "Busy night. Three people want the same bag, and they all look at me as if I should know. Sort it out."],
      ['voice', "The museum shop is closed. The museum's guard is at Desk 9. Good evening, Bea."]],
      jobs: [{ t: 'case', id: 'music' }, { t: 'case', id: 'globe' }, { t: 'sort', id: 'sort3', name: 'Watching Switch 7', sub: 'Send the marked bag through, and see where it goes', secs: 75, n: 3, seven: 1 }],
      trip: { id: 'time', name: 'The Pneumatic Post', sub: 'The back rooms', goal: 'Find an old timetable', intro: [['you', "Nobody throws anything away up here. They just stop looking at it."]] },
      late: [
        ['alder', "Any sign of the grey one? ...The brown one, I mean. Brown. Goodness, I need more sleep.", { slips: ['a_grey'] }],
        ['you', "He drinks his tea. He looks at the departures board for a long time."]] },
    { name: 'Carousel Zero', open: [
      ['voice', "Passengers are kindly asked not to ride on the baggage belts. Staff at Desk 9 are asked to use their judgement."]],
      jobs: [{ t: 'case', id: 'forms' }, { t: 'case', id: 'ana' }],
      trip: { id: 'zero', name: 'Behind Switch 7', sub: 'Lie flat, and hold on', goal: 'Find where the belt goes', ride: 1, intro: [['pip', "OK. Lie down flat. When you see a beam, duck. When you see a gap, sit up so you don't slide. And when it stops... I don't know. Nobody knows. That's sort of the point."]] },
      late: [
        ['alder', "The board still says delayed. One learns to wait. You look pale, my dear. Did you see a ghost?", { slips: ['a_flight2'] }],
        ['you', "You nearly tell him. Then you think: not yet."]] },
    { name: 'The Night Clerk Did It', open: [
      ['quill', "There has been a complaint. Your locker was opened. I'm afraid we found something."],
      ['bram', "I don't believe a word of it. I read it twice. I READ it, clerk."],
      ['varga', "Your badge, please. You can stay at the desk. You can't go behind the wall. If you did, I'd have to be looking the other way. I'm looking the other way from midnight."]],
      jobs: [{ t: 'case', id: 'accused' }, { t: 'case', id: 'captain' }],
      trip: { id: 'voice', name: 'The light under the door', sub: 'The back rooms, without a badge', goal: "Find the Announcer's room", intro: [['voice', "Would the night clerk please come to the room with the light under the door. Mind the guard. He is new, and very keen."]] },
      late: [
        ['alder', "I heard what they are saying about you. Nonsense! Whatever Odile put in that old case, my dear, just hand it to me. I'll keep it safe.", { slips: ['a_odile'] }],
        ['you', "Five dials. Five numbers. Odile said: \"Do it at the desk, with the lamp on. That's how I always pictured it.\""]] },
    { name: 'One Last Bag', open: [
      ['you', "The last night. It's raining on the runway. Everyone seems to be waiting for something."],
      ['varga', "Quill has told me about her guest. She doesn't know his real name. She only knows he is always here, and always polite."],
      ['varga', "I can't arrest 'polite'. I need somebody to prove it, out loud, to his face. It's a lost-luggage desk, clerk. Do what you do."]],
      jobs: [{ t: 'grey' }, { t: 'case', id: 'alder' }], late: [] }];

  /* the five numbers: where each is found, and what the note beside it says. The player works the number out */
  const DIALS = [
    { id: 'badge', night: 4, name: "Odile's badge", art: 'badge', n: 7, note: '"My first number is how many years I wore this."', look: 'A staff badge with a row of little gold stars pinned under the name. One star for each year.' },
    { id: 'photo5', night: 5, name: 'Photograph of the chutes', art: 'chutes', n: 4, note: '"My second number is the chute that is not there."', look: 'The sort hall, long ago. The chutes have numbers over them.' },
    { id: 'clockn', night: 6, name: 'The Old Terminal clock', art: 'oldclock', n: 2, note: '"My third number is the hour I ran. The big clock knows."', look: 'The great clock stopped the night she left. You sketched the hands.' },
    { id: 'time7', night: 7, name: 'The old timetable', art: 'timetable', n: 6, note: '"My fourth number is the gate of the flight he always says he is waiting for."', look: 'Eleven years old. Flight numbers, places, gates.' },
    { id: 'voice9', night: 9, name: "Odile's last number", art: 'gloves3', n: 3, note: '"My fifth number is how many left gloves I have announced this week. I hope you were listening."', look: 'Her list of announcements. She has drawn each one.' }];
  const TIMETABLE = [['HB 104', 'Lumen', 2], ['HB 111', 'Cinder Bay', 9], ['HB 118', 'Port Sable', 6], ['HB 123', 'Lumen', 4], ['HB 131', 'Sandpiper', 1]];
