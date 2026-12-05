/* Critter Breeder: hatch tough pixel critters from a slot machine, breed them on roulette wheels, get them rated by an
   owl appraiser, and climb a 100-floor tower in quick auto battles where you tap to fire special moves.
   Every critter is built from parts (body, eyes, mouth, horns, tail, back, pattern, colours, element, mutation), and
   its rarity is exact: "1 in 100,000" means one critter in a hundred thousand is that rare or rarer. Nine tiers, each
   ten times rarer than the last, from Common to Primordial. Luck (from slot clovers, potions and bosses) tilts rolls
   towards rare parts. The big rolls get their own hatch cutscenes.
   Built from the numbered parts in this folder, joined in name order:
     00-game.js      the GAME header, shared helpers, the fonts
     10-critters.js  parts, exact odds, the pixel sprite of a critter
     20-art.js       the UI kit, effect shapes, the town buildings and the owl
     30-play.js      the save, economy, the hatch machine, breeding, appraising, tower battles, input, kit hooks
     40-screens.js   every screen
     90-end.js       the frame and the test hooks */
const GAME = {
  id: 'critter-breeder', title: 'Critter Breeder', tagline: 'Hatch it. Breed it. Rate it. Climb the tower.',
  font: 'Pixelify Sans', accent: '#ff5aa8', accent2: '#7affea', bg: '#0a0612', noHud: true, noSkins: true, scoreLabel: 'Best floor',
  how: [
    'Pull the Hatch Machine to hatch a critter. Clovers on the reels give LUCK, coins and shards are yours to keep.',
    'Every critter shows its real rarity: 1 in 10, 1 in 100,000... up to Primordial, 1 in 100 million.',
    'Breed two critters on the roulette wheels. Old Oculus the owl rates any critter out of ten stars.',
    'Climb the Critter Tower with a team of three. Battles are automatic: tap a glowing card for a SPECIAL MOVE.',
    'Bosses give shards and luck potions. Beat the daily boss for a guaranteed Epic egg.',
    'The higher your best tower floor, the luckier the Hatch Machine: TOWER BONUS adds luck for every floor.',
  ],
  skins: [{ name: 'Classic', price: 0 }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, R = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k, pick = a => a[Math.floor(R() * a.length)];
  try {
    if (!document.getElementById('cbPx')) { const l = document.createElement('link'); l.id = 'cbPx'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap'; l.onload = () => { try { document.fonts.load('16px "Press Start 2P"', 'A1'); } catch (e) {} }; document.head.appendChild(l); }
    document.fonts.load('bold 16px "Pixelify Sans"', 'Ab');
  } catch (e) {}
  const HF = px => `${px}px "Press Start 2P", "Pixelify Sans", monospace`, BF = px => `bold ${px}px "Pixelify Sans", "Press Start 2P", monospace`;
  function shade(c, k) { const n = parseInt(c.slice(1), 16), f = v => cl(Math.round(v + (k < 0 ? v * k : (255 - v) * k)), 0, 255); return '#' + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); }
  const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  function mulberry(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // luck shown to players as a multiplier on rare odds; in the generator it flattens part weights (calibrated: x2 = .07, x10 = .23, x100 = .46)
  const LUCKP = m => m <= 1 ? 0 : Math.log(m) * .1;
