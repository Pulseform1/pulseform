/* What Haren says. he reads ahead: he knows what has happened, and some of what is about to, and he is never surprised. short and plain, dry, kind underneath. he never says what the lights are before Vesper has found out, and the embers are nobody's.
   S: say(line, where from), pick([three things], [[his answers] x 3], where from) */
export const FIRST = early => async S => {
  await S.say('You’re two minutes early.', 'talkA');
  await S.pick(['Where am I?', 'Who are you?', 'Is this a dream?'], [['Very high up. Don’t worry. Nobody’s ever fallen out.'], ['Haren. I keep the cage.'], ['Yes. It’s also real. Those two get along better than people think.']], 'across');
  await S.say('You’re Vesper. New school. The desk by the window. You moved away, and nobody asked where you went.');
  await S.pick(['How do you know that?', 'Are you watching me?', '…'], [['It’s in the book.', 'I only do the writing.'], ['No. I read ahead.'], ['Right. You don’t say much.', 'I’ve got that written down, too.']]);
  if (early) { await S.say('Tonight you followed a light. Everybody else on that street was looking at their phone.'); await S.say('You looked up. That’s why you’re here, and they aren’t.', 'low');
    await S.pick(['What are the lights?', 'What do you want?', 'Can I go home?'], [['You’ll work it out by Friday. I’d hate to ruin it.'], ['Me? Nothing. I’m just early with my work.'], ['In a minute. You’ve got school.']]);
    await S.say('Two things, and then you can go. The big guy in your class isn’t really mad at you. Let him talk.', 'talkB'); }
  else { await S.say('You’ve been busy. You look up, and nobody else does. That’s why you’re here, and they aren’t.', 'low'); await S.pick(['What is this place?', 'What do you want?', 'Can I go home?'], [['A cage. It’s to keep things out, not in.'], ['Me? Nothing. I’m a little behind with you, that’s all.'], ['In a minute.']]); await S.say('Two things, and then you can go. The people you’ve got with you are good ones. Keep them.', 'talkB'); }
  await S.say(early ? 'And soon, somebody’s going to ask you to say a name. Say it out loud.' : 'And there’s more room in you than you think. We’ll talk about that next time.', 'face');
  await S.pick(['Whose name?', 'Why?', 'You’re kind of creepy'], [['You’ll know it.'], ['Because it works.'], ['I get that a lot. It’s the mustache.']]);
  await S.say('Now wake up. Your alarm goes off in four seconds.', 'talkA'); await S.say('Three.', 'face');
};
export const SECOND = async S => {
  await S.say('You said the name.', 'face');
  await S.pick(['You knew I would', 'Who is she?', 'We almost died'], [['I had it written down in pen.'], ['She’s you. The part that looks up.'], ['Almost. I skipped to the end of that page. You were fine.']]);
  await S.say('Most people have room for one. If that.'); await S.say('You’ve got room for three.', 'low');
  await S.pick(['Why me?', 'Three what?', 'Is that bad?'], [['You’ve moved around a lot. You’ve been a few different people.', 'It turns out that’s useful.'], ['Cognitos. One at a time, but you can change who’s out whenever you like.'], ['No. It’s a little crowded, that’s all.']]);
  await S.say('When a shadow goes out, it leaves an ember. You’ve been walking right past them.', 'talkB'); await S.pick(['Are those people’s lights?', 'What do I do with them?', 'Gross'], [['No. Those go home. An ember was never anybody’s.'], ['You bring them here.'], ['A bit. They smell like birthday candles.']]);
  await S.say('Two of them go into one jar. We pour, and somebody wakes up.', 'jars'); await S.say('I kept some for you. Come here. Do one with me.', 'talkA');
};
export const AFTER = (name, w) => async S => { await S.say(`${name}. I wondered who it would be.`, 'talkA'); await S.pick(['You didn’t know?', 'That was amazing', 'My hands are shaking'], [['I left that line blank. It’s more fun.'], ['It is, isn’t it? I’ve done it for years. I still hold my breath.'], ['They’ll stop. Mine did, around the hundredth.']]); await S.say('In a fight, change who’s out before you pick a move. What you’re weak to changes, too.', 'talkB'); await S.say('There’ll be a little cage by your bed when you wake up. Open it when you want to come back.', 'face'); await S.pick(['Thanks, Haren', 'What if I lose it?', 'Is my alarm about to go off?'], [['Go on. You’ll be late.'], ['You don’t. I checked.'], ['Four seconds.']]); };
/* what he says when one of them has just woken up on any other night */
export const WOKE = { lamp: 'He’ll light your way. Don’t let him get the last word.', usher: 'Wear a coat around that one.', stitch: 'Don’t let her near your sleeves.', nine: 'Never bet against her.', ouro: 'If you start swaying, sit down.', bell: 'Old friend. We don’t talk about it.', moon: 'Well. I haven’t seen him in a long time.' };
/* to pass the time. one a visit, in order; n is how many he has said */
export const CHAT = [
  async S => { await S.say('Ask me something.'); await S.pick(['What’s in the book?', 'Do you ever leave?', 'Why a cage?'], [['You, mostly. This is a slow year.'], ['I went down once. It was raining, and everybody was running. I didn’t see the point.'], ['Moths come to a light. It’s good to have something between them and it.']]); },
  async S => { await S.say('Rosette tells people she’s fine a lot. You noticed.'); await S.pick(['Is she not?', 'You know her?', 'I noticed'], [['Ask her twice. The second answer’s usually the real one.'], ['I know how her page starts.'], ['Good. That’s most of the work.']]); },
  async S => { await S.say('Gus wrote “Gus was here” on a page he’s never seen. I have no idea how.'); await S.pick(['That sounds like Gus', 'Can you erase it?', 'What page?'], [['I left it. It improves the page.'], ['I tried. It came back with a drawing.'], ['A good one. Don’t rush.']]); },
  async S => { await S.say('Harrow counts the stairs on the way down. Out loud, if he thinks you can’t hear.'); await S.pick(['Why?', 'I heard him', 'I won’t say anything'], [['So he knows how many there are on the way back up.'], ['He knows. Neither of you said anything. It’s very sweet.'], ['I know. It says so here.']]); },
  async S => { await S.say('You want to know if it ends well.'); await S.pick(['Does it?', 'Don’t tell me', 'You already know'], [['I’ve read the last page. I liked it.', 'I’m not going to tell you why.'], ['Good answer. It’s the one I had written down.'], ['I know what’s written. You’re the one holding the pen, half the time.']]); },
  async S => { await S.say('Nothing new tonight. Sit for a minute, if you like. The clouds are good.', 'far'); }
];
