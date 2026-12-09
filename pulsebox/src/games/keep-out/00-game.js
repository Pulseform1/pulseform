/* Keep Out!: you are the villain. A grumpy wizard wants peace and quiet; cheerful heroes keep marching on his tower.
   Each wave you are dealt trap cards and build a gauntlet on the road to your door, then let the heroes in and watch
   it work. Traps stay between waves, so a tower becomes one big machine. Ten towers of eight waves, each with a twist,
   then Endless and a Daily tower. With friends: CO-OP (one tower, everyone builds) or VERSUS (a tower each; stop heroes
   fast and extras march on your rivals).
   The run is a fixed-step simulation from a seed, so every device in a room sees the same heroes do the same things.
   Parts, joined in name order: 00 the header and the lists (traps, heroes, towers), 10 the simulation,
   20 the game around it (cards, waves, perks, campaign, rooms), 30 drawing. */
// @use mp
const GAME = {
  id: 'keep-out', title: 'Keep Out!', tagline: 'You are the villain. Build the traps. Keep the heroes out!',
  font: 'Bowlby One', accent: '#b98cff', accent2: '#ffd23f', bg: '#1a1430', noHud: true, maxDpr: 1.5, scoreLabel: 'Heroes stopped',
  how: ['Heroes march from the gate on the left to your tower door on the right. Do not let them knock.',
    'Each wave you get trap cards. Tap a card, then tap a spot on the road (floor traps) or above it (hanging traps).',
    'Press LET THEM IN. Traps stay for the next wave, so build a machine: glue under a swinging weight, a fan before a trapdoor.',
    'After each wave pick a perk. Clear all 8 waves to unlock the next tower and new traps.',
    'FRIENDS: build one tower together in CO-OP, or race in VERSUS where fast stops send extra heroes to your rivals.'],
  skins: [{ name: 'Purple Robe', price: 0, c: ['#8a5cff', '#ffd23f'] }, { name: 'Midnight', price: 80, c: ['#2a3a7a', '#9ad0ff'] }, { name: 'Swamp', price: 160, c: ['#3f8a4a', '#d8ff6a'] }, { name: 'Ember', price: 260, c: ['#c8442a', '#ffb347'] },
    { name: 'Frost', price: 380, c: ['#7ad0e8', '#ffffff'] }, { name: 'Royal Gold', price: 600, c: ['#d8a82a', '#fff2a8'], glow: true }],
};
/* ---------- the lists ---------- */
// traps: k, name, where it goes (f floor, a hanging), builds a card gives, the tower that unlocks it, what the card says
const TRAPS = [
  { k: 'spring', n: 'Spring Floor', s: 'f', b: 2, u: 0, d: 'Bounces a hero 5 steps back.' }, { k: 'spikes', n: 'Spike Mat', s: 'f', b: 3, u: 0, d: 'Hurts whoever steps on it. Wears out after 10.' },
  { k: 'glue', n: 'Glue Puddle', s: 'f', b: 3, u: 0, d: 'Heroes wade through at a third of their speed.' }, { k: 'swing', n: 'Swing Ball', s: 'a', b: 2, u: 0, d: 'A weight on a rope. Clobbers heroes under it every swing.' },
  { k: 'trapdoor', n: 'Trapdoor', s: 'f', b: 1, u: 0, d: 'A hole in the road. Most heroes walk right in.' }, { k: 'fan', n: 'Big Fan', s: 'a', b: 2, u: 0, d: 'Blows heroes back: they crawl through 4 steps of wind.' },
  { k: 'banana', n: 'Banana Peel', s: 'f', b: 4, u: 1, d: 'Slip! 3 steps back and a sit-down. 6 slips.' }, { k: 'glove', n: 'Boxing Glove', s: 'f', b: 2, u: 1, d: 'Punches a hero 6 steps back, then winds up again.' },
  { k: 'piano', n: 'Falling Piano', s: 'a', b: 1, u: 1, d: 'Drops on whoever is below. Hauls itself back up.' }, { k: 'flame', n: 'Flame Jet', s: 'f', b: 2, u: 2, d: 'Fire on, fire off. Time it right and it is a wall.' },
  { k: 'barrel', n: 'Barrel Chute', s: 'f', b: 1, u: 2, d: 'Rolls a barrel back down the road every few seconds.' }, { k: 'freeze', n: 'Freeze Plate', s: 'f', b: 2, u: 2, d: 'Now and then freezes everyone standing near it.' },
  { k: 'portal', n: 'Return Portal', s: 'f', b: 1, u: 3, d: 'Sends a hero all the way back to the gate.' }, { k: 'crusher', n: 'Crusher', s: 'a', b: 1, u: 3, d: 'A piston in the ceiling. Slam. Slam. Slam.' },
  { k: 'bees', n: 'Bee Hive', s: 'a', b: 2, u: 3, d: 'Angry bees sting and slow anyone close by.' }, { k: 'conveyor', n: 'Conveyor', s: 'f', b: 2, u: 4, d: 'Three steps of floor that roll the wrong way.' },
  { k: 'cannon', n: 'Pop Cannon', s: 'f', b: 1, u: 4, d: 'Fires down the road at the first hero it sees.' }, { k: 'wall', n: 'Brick Wall', s: 'f', b: 1, u: 4, d: 'Heroes must knock it down. Climbers go over.' },
  { k: 'flower', n: 'Snooze Flower', s: 'f', b: 2, u: 5, d: 'Puffs pollen: nearby heroes nap for 3 seconds.' }, { k: 'bubbles', n: 'Bubble Blower', s: 'a', b: 1, u: 5, d: 'Lifts three heroes up and floats them 6 steps back.' },
  { k: 'zapper', n: 'Zap Rod', s: 'f', b: 1, u: 6, d: 'Lightning jumps to three heroes within reach.' }, { k: 'magnet', n: 'Magnet', s: 'a', b: 1, u: 6, d: 'Rips shields off and drags armour backwards.' },
  { k: 'scarecrow', n: 'Decoy Wizard', s: 'f', b: 2, u: 7, d: 'Every hero stops to yell at it for 2 seconds.' }, { k: 'cage', n: 'Drop Cage', s: 'a', b: 1, u: 7, d: 'Cages up to 3 heroes for 4 seconds.' },
  { k: 'statue', n: 'Gold Statue', s: 'f', b: 1, u: 8, d: 'Heroes stop to admire it and drop a coin.' }, { k: 'tornado', n: 'Tornado Jar', s: 'f', b: 1, u: 8, d: 'Now and then spins everyone nearby 8 steps back.' },
];
const TRAP = Object.fromEntries(TRAPS.map(t => [t.k, t]));
// heroes: health, steps a second, what makes them different, hat colour
const HEROES = {
  walker: { n: 'Door Knocker', hp: 4, v: 1, c: '#e8a23a', d: 'Just keeps walking.' }, runner: { n: 'Sprinter', hp: 2, v: 1.9, c: '#ff6a5a', d: 'Fast and flimsy.' },
  jumper: { n: 'Hopper', hp: 3, v: 1.2, c: '#5ad07a', d: 'Leaps over floor traps now and then.' }, shield: { n: 'Shield Bearer', hp: 5, v: .9, c: '#7ab8ff', d: 'A shield soaks up 3 hits.' },
  climber: { n: 'Climber', hp: 3, v: 1.1, c: '#c88a4a', d: 'Walks over walls.' }, tank: { n: 'Big Lug', hp: 14, v: .6, c: '#8a8f9a', d: 'Slow, tough, cannot be knocked back.' },
  builder: { n: 'Carpenter', hp: 4, v: 1, c: '#ffd23f', d: 'Boards over the first trapdoor it meets.' }, disarmer: { n: 'Tinkerer', hp: 3, v: 1.1, c: '#c77dff', d: 'Switches a floor trap off for 8 seconds.' },
  balloon: { n: 'Balloonist', hp: 3, v: 1, c: '#ff9ac8', d: 'Floats over floor traps until something pops it.' }, twins: { n: 'Twins', hp: 4, v: 1, c: '#5ae0e0', d: 'Stop it and two sprinters jump out.' },
  healer: { n: 'Medic', hp: 4, v: 1, c: '#ffffff', d: 'Patches up heroes close by.' }, thief: { n: 'Sneak', hp: 2, v: 1.6, c: '#4a4a5a', d: 'Knocks twice as hard on your door.' },
};
// towers: name, colours (sky top, sky low, ground, grass), who comes, and its twist
const TOWERS = [
  { n: 'Meadow Keep', sky: ['#8fd0ff', '#e8f6c8'], g: '#7a5a3a', top: '#6ac24a', who: ['walker', 'runner'], tw: null, d: 'A gentle start.' },
  { n: 'Pine Watch', sky: ['#6ab0d8', '#cfe8d8'], g: '#5a4a38', top: '#3f8a4a', who: ['walker', 'runner', 'jumper', 'shield'], tw: null, d: 'Hoppers and shields arrive.' },
  { n: 'Frostbite Spire', sky: ['#bfe4ff', '#f4fbff'], g: '#8aa8c0', top: '#f2f8ff', who: ['walker', 'runner', 'jumper', 'climber', 'tank'], tw: 'ice', d: 'ICE: knocked heroes slide twice as far, glue is half as sticky.' },
  { n: 'Windy Bluff', sky: ['#ffd8a8', '#ffeed8'], g: '#8a6a48', top: '#c8b050', who: ['walker', 'runner', 'shield', 'balloon', 'builder'], tw: 'wind', d: 'WIND: a gust at their backs every few seconds.' },
  { n: 'Moonhop Tower', sky: ['#2a2a5a', '#6a5a9a'], g: '#5a5a7a', top: '#9a8ad0', who: ['walker', 'jumper', 'runner', 'twins', 'climber'], tw: 'moon', d: 'LOW GRAVITY: everything that flies, flies further.' },
  { n: 'Sneakmire', sky: ['#4a6a5a', '#a8c8a0'], g: '#3a4a38', top: '#5a8a4a', who: ['thief', 'runner', 'disarmer', 'walker', 'shield'], tw: 'rush', d: 'RUSH: they come in tight packs.' },
  { n: 'Ironhide Fort', sky: ['#c8a890', '#f0d8c0'], g: '#6a4a3a', top: '#a87a4a', who: ['tank', 'shield', 'walker', 'healer', 'builder'], tw: 'armor', d: 'ARMOUR: every hero carries a shield.' },
  { n: 'Cloudtop', sky: ['#7ab8ff', '#ffffff'], g: '#d8e4f0', top: '#ffffff', who: ['balloon', 'jumper', 'runner', 'twins', 'healer'], tw: 'drop', d: 'AIRSHIP: some drop in halfway down the road.' },
  { n: 'Gloomgate', sky: ['#1a1028', '#4a2a5a'], g: '#3a2a3a', top: '#6a4a7a', who: ['thief', 'disarmer', 'climber', 'tank', 'twins', 'healer'], tw: 'dark', d: 'DARK: you only see heroes near a trap or the tower.' },
  { n: 'The Last Doorbell', sky: ['#5a1a2a', '#ffb070'], g: '#4a2a2a', top: '#c85a3a', who: ['walker', 'runner', 'jumper', 'shield', 'climber', 'tank', 'builder', 'disarmer', 'balloon', 'twins', 'healer', 'thief'], tw: 'all', d: 'EVERYONE comes. Wind, packs and armour too.' },
];
const WAVES = 8, COLS = 32, ROWS = 12, CELL = 40, TOP = 150, DOOR = 29;
// perks offered after a wave
const PERKS = [{ k: 'builds', n: 'Bigger Blueprints', d: '+1 build on every card' }, { k: 'card', n: 'Extra Card', d: 'One more card each wave' }, { k: 'hp', n: 'Thicker Door', d: 'Tower +3 health' }, { k: 'dmg', n: 'Nastier Traps', d: 'Traps hurt 25% more' },
  { k: 'quick', n: 'Quick Hands', d: 'Mid-wave cards come twice as fast' }, { k: 'knock', n: 'Springier', d: 'Knockbacks go 30% further' }, { k: 'coin', n: 'Tip Jar', d: '+50% coins this tower' }, { k: 'slow', n: 'Thick Air', d: 'All heroes 8% slower' }];
