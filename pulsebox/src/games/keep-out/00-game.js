/* Keep Out!: you are the villain. A grumpy wizard wants peace and quiet, and hordes of cheerful little heroes keep
   charging his tower. The road is a grid of tiles. Each wave you pick trap cards ("Pit: build x3") and place them
   tile by tile: bricks to wall them in, pits to swallow them, spike balls, saws, springs that fling them into the
   spikes. Then the horde runs, jumps, climbs and bashes its way across, and you stomp on what gets through with the
   BOOT. Traps stay between waves. Ten towers of eight waves, each with a twist, then Endless and a Daily tower.
   With friends: CO-OP (one tower, everyone builds) or VERSUS (a tower each; stop heroes and extras charge your rivals).
   The run is a fixed-step simulation from a seed, so every device in a room sees the same heroes do the same things.
   Parts, joined in name order: 00 the header and the lists, 10 the simulation, 20 the game around it (cards, waves,
   the campaign, rooms), 30 the pixel art (every sprite is drawn by code here), 40 drawing the screens. */
// @use mp
const GAME = {
  id: 'keep-out', title: 'Keep Out!', tagline: 'You are the villain. Build the traps. Stomp the horde!',
  font: 'Press Start 2P', accent: '#b98cff', accent2: '#ffd23f', bg: '#16102a', noHud: true, maxDpr: 1.5, scoreLabel: 'Heroes stopped',
  how: ['A horde of heroes runs from the gate on the left to your tower door on the right. Do not let them knock.',
    'Pick trap cards, then tap a tile to build. Bricks block, pits swallow, spikes and saws stop them, springs fling them.',
    'Press GO. Once they run, building is locked: tap the road to STOMP with the wizard\'s boot. Drag the bar under the road to look along it.',
    'They learn from what stops them, and a clever horde double jumps, dashes and dodges. Change your traps to keep up!',
    'Traps stay for the next wave, so the road becomes one big machine. Clear 8 waves to unlock the next tower and new traps.',
    'FRIENDS: build one tower together in CO-OP, or race in VERSUS where every stop sends heroes to your rivals.'],
  skins: [{ name: 'Purple Robe', price: 0, c: ['#8a5cff', '#ffd23f'] }, { name: 'Midnight', price: 80, c: ['#2a3a7a', '#9ad0ff'] }, { name: 'Swamp', price: 160, c: ['#3f8a4a', '#d8ff6a'] }, { name: 'Ember', price: 260, c: ['#c8442a', '#ffb347'] },
    { name: 'Frost', price: 380, c: ['#7ad0e8', '#ffffff'] }, { name: 'Royal Gold', price: 600, c: ['#d8a82a', '#fff2a8'], glow: true }],
};
/* ---------- the lists ---------- */
// COLS is the shortest road (one screen). Every wave the road grows at the gate end, and every tower starts longer,
// so a tower's last wave is up to three screens long. MAXC is the longest it can ever get.
const COLS = 27, MAXC = 96, ROWS = 15, GR = 11, C0 = 2, PITCAP = 5, WAVES = 8, GROW = 3;
const startCols = ti => Math.min(MAXC, COLS + ti * 4);
// traps: k, name, how it is placed (block, pit, floor: needs something solid under it, air: any empty tile), builds a card gives,
// the tower that unlocks it, what the card says
const TRAPS = [
  { k: 'brick', n: 'Bricks', p: 'block', b: 10, u: 0, d: 'A wall. Two high they jump it. Three high they must bash through.' },
  { k: 'pit', n: 'Pit', p: 'pit', b: 3, u: 0, d: 'Dig out the road. Swallows 5 heroes, then it is full.' },
  { k: 'spikes', n: 'Spikes', p: 'floor', b: 6, u: 0, d: 'On a floor, or under a block as a spiked ceiling. 10 pokes a wave.' },
  { k: 'ball', n: 'Spike Ball', p: 'air', b: 4, u: 0, d: 'Hangs in the air. Anything flung into it regrets it.' },
  { k: 'spring', n: 'Spring', p: 'floor', b: 3, u: 0, d: 'Flings heroes up and back. Aim them at something sharp.' },
  { k: 'saw', n: 'Saw', p: 'air', b: 2, u: 1, d: 'Slides two tiles each way, for ever.' },
  { k: 'glue', n: 'Glue', p: 'floor', b: 4, u: 1, d: 'Slows them to a crawl, and no jumping.' },
  { k: 'bomb', n: 'Bomb', p: 'floor', b: 3, u: 1, d: 'Step on it: boom. Blows the crowd sky high. Once a wave.' },
  { k: 'crusher', n: 'Crusher', p: 'air', b: 2, u: 2, d: 'Slams down on whoever walks under it.' },
  { k: 'stone', n: 'Stone', p: 'block', b: 6, u: 2, d: 'Blocks that take three times as long to bash.' },
  { k: 'flame', n: 'Flame Jet', p: 'floor', b: 2, u: 2, d: 'Fire three tiles high. On, off, on.' },
  { k: 'cannon', n: 'Cannon', p: 'floor', b: 1, u: 3, d: 'Shoots down the road. Each ball goes through three.' },
  { k: 'geyser', n: 'Geyser', p: 'floor', b: 2, u: 3, d: 'Blasts heroes straight up. Put spikes above it.' },
  { k: 'bumper', n: 'Bumper', p: 'air', b: 3, u: 3, d: 'A pinball bumper. Boing. Boing. Boing.' },
  { k: 'firebar', n: 'Fire Bar', p: 'air', b: 1, u: 4, d: 'A block with a chain of fireballs going round and round.' },
  { k: 'chomper', n: 'Chomper', p: 'floor', b: 2, u: 4, d: 'A hungry plant. One hero a bite.' },
  { k: 'tesla', n: 'Zap Coil', p: 'floor', b: 1, u: 5, d: 'Lightning jumps to three heroes close by.' },
  { k: 'belt', n: 'Conveyor', p: 'floor', b: 5, u: 5, d: 'A floor that rolls the wrong way.' },
  { k: 'gold', n: 'Gold Pile', p: 'floor', b: 2, u: 5, d: 'Every hero stops to stuff their pockets. You get a coin.' },
  { k: 'boulder', n: 'Boulder', p: 'air', b: 2, u: 6, d: 'Drops when they come near and rolls down the road. Once a wave.' },
  { k: 'magnet', n: 'Magnet', p: 'air', b: 1, u: 6, d: 'Rips shields and armour off anyone near.' },
  { k: 'cloud', n: 'Storm Cloud', p: 'air', b: 2, u: 7, d: 'Strikes whoever is underneath.' },
  { k: 'freeze', n: 'Ice Totem', p: 'floor', b: 1, u: 7, d: 'Now and then freezes everyone around it solid.' },
  { k: 'portal', n: 'Portal', p: 'air', b: 1, u: 8, d: 'Sends a hero all the way back to the gate. Once each.' },
  { k: 'mace', n: 'Chain Mace', p: 'air', b: 2, u: 1, d: 'A spiked ball on a chain, swinging through everything below it.' },
  { k: 'arrows', n: 'Arrow Tower', p: 'floor', b: 1, u: 2, d: 'Lobs arrows at the nearest heroes, near or far.' },
  { k: 'snapper', n: 'Snapper Pool', p: 'pit', b: 2, u: 3, d: 'A deep pit with a hungry snapper. It bites heroes jumping over it.' },
  { k: 'ballista', n: 'Ballista', p: 'floor', b: 1, u: 5, d: 'Fires a giant bolt down the road through everyone in its row.' },
];
const TRAP = Object.fromEntries(TRAPS.map(t => [t.k, t]));
// what a card costs in the shop between waves (gold, earned by stopping heroes): cheap walls and pits, dear towers and slammers
const PRICE0 = { brick: 6, pit: 9, spikes: 8, ball: 10, spring: 6, saw: 13, glue: 6, bomb: 11, crusher: 15, stone: 9, flame: 13, cannon: 17, geyser: 11, bumper: 9, firebar: 17, chomper: 15,
  tesla: 19, belt: 6, gold: 5, boulder: 13, magnet: 9, cloud: 15, freeze: 17, portal: 19, mace: 14, arrows: 18, snapper: 16, ballista: 20 };
// card prices, one place to tune the shop
const PRICE = {}; for (const k in PRICE0) PRICE[k] = Math.round(PRICE0[k] * 1.5);
const PERK_PRICE = 40, REROLL0 = 5;
// cards that are not traps
const PERKS = [{ k: 'door', n: 'Thicker Door', d: 'Tower door +3 health' }, { k: 'boot', n: 'Bigger Boot', d: 'The boot comes back a third sooner and stomps wider' }, { k: 'sharp', n: 'Sharper', d: 'Traps hurt 30% more' }, { k: 'bulk', n: 'Bulk Order', d: '+30% builds on every card from now on' }];
// heroes: health, tiles a second, how high they jump, chance they jump a pit, colours (tunic, hat), what makes them different
const HEROES = {
  walker: { n: 'Door Knocker', hp: 2, v: 3, jh: 2, pit: .25, c: ['#f2b33d', '#3f9a4a'], d: 'Just keeps coming.' },
  runner: { n: 'Sprinter', hp: 1, v: 5, jh: 2, pit: .5, c: ['#ff8a3a', '#f4f4f4'], d: 'Fast and flimsy.' },
  jumper: { n: 'Hopper', hp: 2, v: 3.4, jh: 3, pit: 1, c: ['#5ad07a', '#2a7a3a'], d: 'Jumps three tiles high and hops over floor traps.' },
  shield: { n: 'Shield Bearer', hp: 3, v: 2.5, jh: 2, pit: .3, c: ['#7ab8ff', '#9aa4b0'], d: 'Armour soaks up 3 hits.' },
  climber: { n: 'Climber', hp: 2, v: 3.2, jh: 2, pit: .7, c: ['#9a6ad8', '#5a3a9a'], d: 'Climbs any wall.' },
  tank: { n: 'Big Lug', hp: 14, v: 1.8, jh: 1, pit: 0, c: ['#8a8f9a', '#5a5f6a'], d: 'Slow, tough, cannot be flung. Bashes fast.' },
  builder: { n: 'Carpenter', hp: 2, v: 3, jh: 2, pit: 0, c: ['#e8c83a', '#ffd23f'], d: 'Lays planks over two pits.' },
  disarmer: { n: 'Tinkerer', hp: 2, v: 3.2, jh: 2, pit: .4, c: ['#c77dff', '#5ae0e0'], d: 'Switches a trap off for 8 seconds.' },
  balloon: { n: 'Balloonist', hp: 2, v: 2.4, jh: 2, pit: 1, c: ['#ff9ac8', '#ff5a9a'], d: 'Floats over everything until something pops it.' },
  twins: { n: 'Twins', hp: 2, v: 3, jh: 2, pit: .3, c: ['#5ae0e0', '#2a9a9a'], d: 'Stop it and two sprinters jump out.' },
  healer: { n: 'Medic', hp: 3, v: 3, jh: 2, pit: .5, c: ['#f4f4f4', '#e8483a'], d: 'Patches up heroes close by.' },
  thief: { n: 'Sneak', hp: 1, v: 4.4, jh: 2, pit: 1, c: ['#4a4a5a', '#2a2a36'], d: 'Jumps every pit. Knocks twice as hard.' },
  bomber: { n: 'Blaster', hp: 2, v: 2.8, jh: 2, pit: .3, c: ['#e8483a', '#3a3a44'], d: 'Blows up the first wall in the way.' },
};
// towers: name, sky (top, low), ground, grass, hills, who comes, twist
const TOWERS = [
  { n: 'Meadow Keep', sky: ['#5ab8f0', '#c8f0e0'], g: '#7a5236', top: '#5ac24a', hill: '#8ad8a0', who: ['walker', 'runner'], tw: null, d: 'A gentle start.' },
  { n: 'Pine Watch', sky: ['#4a98c8', '#b8e0c8'], g: '#5a4630', top: '#2f8a44', hill: '#5aa878', who: ['walker', 'runner', 'jumper', 'shield'], tw: null, d: 'Hoppers and shields arrive.' },
  { n: 'Frostbite Spire', sky: ['#8ac8f0', '#e8f8ff'], g: '#6a88a8', top: '#f2f8ff', hill: '#c0e0f4', who: ['walker', 'runner', 'jumper', 'climber', 'tank'], tw: 'ice', d: 'ICE: flung heroes fly twice as far, glue is half as sticky.' },
  { n: 'Windy Bluff', sky: ['#f8b878', '#ffe8c0'], g: '#8a6240', top: '#d8b048', hill: '#e8c890', who: ['walker', 'runner', 'shield', 'balloon', 'builder'], tw: 'wind', d: 'WIND: a gust at their backs every few seconds.' },
  { n: 'Moonhop Tower', sky: ['#1a1a4a', '#5a4a9a'], g: '#5a5a7a', top: '#9a8ad0', hill: '#3a3a7a', who: ['walker', 'jumper', 'runner', 'twins', 'climber'], tw: 'moon', d: 'LOW GRAVITY: everyone jumps and flies much further.' },
  { n: 'Sneakmire', sky: ['#3a5a4a', '#98c090'], g: '#34422e', top: '#5a8a3a', hill: '#4a7a5a', who: ['thief', 'runner', 'disarmer', 'walker', 'shield'], tw: 'rush', d: 'RUSH: they come in tight packs.' },
  { n: 'Ironhide Fort', sky: ['#c89878', '#f0d8b8'], g: '#6a4632', top: '#a87a4a', hill: '#b88a68', who: ['tank', 'shield', 'walker', 'healer', 'bomber'], tw: 'armor', d: 'ARMOUR: every hero has a helmet that takes a hit.' },
  { n: 'Cloudtop', sky: ['#6aa8f8', '#f8fcff'], g: '#b8c8e0', top: '#ffffff', hill: '#d8e8ff', who: ['balloon', 'jumper', 'runner', 'twins', 'healer'], tw: 'drop', d: 'AIRSHIP: some parachute in halfway down the road.' },
  { n: 'Gloomgate', sky: ['#120a22', '#3a2052'], g: '#32243a', top: '#6a4a7a', hill: '#241638', who: ['thief', 'disarmer', 'climber', 'tank', 'twins', 'bomber'], tw: 'dark', d: 'DARK: you only see heroes near your traps and the tower.' },
  { n: 'The Last Doorbell', sky: ['#4a1424', '#f8a060'], g: '#46262a', top: '#c85a3a', hill: '#7a2a34', who: ['walker', 'runner', 'jumper', 'shield', 'climber', 'tank', 'builder', 'disarmer', 'balloon', 'twins', 'healer', 'thief', 'bomber'], tw: 'all', d: 'EVERYONE comes. Wind, packs and armour too.' },
];
