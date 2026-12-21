/* Fusion or Bust: start a business in your grandmother's garage and grow it, one yes-or-no decision at a time, through
   six eras (the Garage, the Shopfront, the Factory, the Campus, the Tower, the Reactor) until you switch on your own
   fusion reactor. Six meters (Cash, Team, Tech, Hype, Backers, Planet): let any hit 0 or 100 and it's over. Pixel art.
   Story and card rules: docs/fusion-or-bust-lore.md. Built from the numbered parts in this folder, joined in name order:
     00-game.js      the GAME header, shared helpers, the card list
     10-lore.js      characters and their looks, the 24 Lantern Notebook pages, the endings, the eras
     20-cards-*.js   the cards, two eras per file
     40-pixel.js     the pixel stage, boxes, text and buttons
     50-art.js       visitors, rooms (one per era), meter icons
     60-play.js      the run: decks, follow-ups, meters, eras, endings, the save
     70-screens.js   every screen
     90-end.js       the kit hooks, the cover, test hooks */
const GAME = {
  id: 'fusion-or-bust', title: 'Fusion or Bust', tagline: 'From a garage to a star in a jar. Every choice counts.',
  font: 'Pixelify Sans', accent: '#c6ff3d', accent2: '#ffb43a', bg: '#0d0a16', noHud: true, noSkins: true, scoreLabel: 'Net worth',
  how: [
    'People come to you with offers, requests and problems. Pick an answer (click, or press 1, 2 or 3).',
    'Every answer moves your six meters: Cash, Team, Tech, Hype, Backers and Planet. Let one hit 0 or 100 and your company is finished.',
    'Each era is short. Hit its goal to grow: Garage, Shopfront, Factory, Campus, Tower, and at last the Reactor.',
    'Twice an era you add something new to your building. Crises come with a clock. A helper may offer a secret third answer.',
    'Collect parts and build gadgets in the Workshop. Gather proof against your rival, Vesper Crane. Play a mini-game between eras.',
    'Every run earns Sparks for unlocks. Try the Daily Challenge: the same start for everyone, with a leaderboard.',
  ],
  skins: [{ name: 'Classic', price: 0 }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, R = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k, pick = a => a[Math.floor(R() * a.length)];
  const ease = t => 1 - Math.pow(1 - cl(t, 0, 1), 3), back = t => { t = cl(t, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  // the pixel fonts: a chunky one for headings, a readable one for text
  try {
    if (!document.getElementById('fobPx')) { const l = document.createElement('link'); l.id = 'fobPx'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap'; document.head.appendChild(l); }
  } catch (e) {}
  const HF = px => `${px}px "Press Start 2P", "Pixelify Sans", monospace`, BF = px => `${px}px "Pixelify Sans", "Press Start 2P", monospace`;
  // a small seeded random, so a character always looks the same
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // every card in the game (the 20-cards files push into it)
  const CARDS = [], CHARS = {};
