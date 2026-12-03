/* Dicedelve: a turn-based dungeon crawler drawn in pixel art, where your weapons are dice. Roll them, lock the good ones,
   reroll the rest, then slash, burn, freeze, shock or poison with what you rolled. Every monster has weak spots (and things
   it shrugs off), which you find out by hitting it. Hit a weak spot and the monster is knocked DOWN and you get ONE MORE
   roll; knock every monster down and you can throw all your dice at them at once in an ALL-IN RUSH. Bosses crack three
   times before they fall. Floors of three rooms (you pick the door), a boss every fifth floor, and at each floor's stairs
   the question: go deeper with what you carry, or head home and bank it. In town you sleep at the inn to heal, roll new
   weapon dice at the forge, buy armour and take bounties. Falling costs half the gold you were carrying, never your gear.
   Built from the numbered parts in this folder, joined in name order:
     00-game.js     the GAME header, shared helpers, the fonts
     10-data.js     dice, elements, armour, biomes, monsters and their weak spots, the save
     20-play.js     the town, the run, combat (weak spots, DOWN, ONE MORE, ALL-IN RUSH), the forge, input, kit hooks
     30-pixel.js    the pixel stage, pixel boxes, text and buttons, icons, the sprite filter, effects, pops and cut-ins
     40-art.js      the hero and every monster, the dungeon and town backdrops
     50-screens.js  every screen
     90-end.js      the frame and the test hooks */
const GAME = {
  id: 'dicedelve', title: 'Dicedelve', tagline: 'Roll your weapons. Hit them where it hurts.',
  font: 'Pixelify Sans', accent: '#ffb43a', accent2: '#7ad8ff', bg: '#0c0812', noHud: true, noSkins: true, scoreLabel: 'Deepest floor',
  how: [
    'Your weapons are dice. Swords slash, flames burn, frost chills, bolts shock through armour, drops poison.',
    'Tap dice to lock the good ones, REROLL the rest, then ATTACK. Every monster shows what it will do next.',
    'Hit a WEAK spot to knock a monster DOWN and get ONE MORE roll. Knock them all down for an ALL-IN RUSH.',
    'Your dice are d20s: a natural 20 doubles that die. Elites and bosses give relics that last the trip.',
    'At the stairs, go deeper or head home to bank your gold. Sleep at the inn, forge better dice, buy armour.',
  ],
  skins: [{ name: 'Classic', price: 0 }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, R = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k, pick = a => a[Math.floor(R() * a.length)];
  // the second pixel font (the page loads Pixelify Sans; the chunky headline font comes from the same place)
  try {
    if (!document.getElementById('ddPx')) { const l = document.createElement('link'); l.id = 'ddPx'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap'; l.onload = () => { try { document.fonts.load('16px "Press Start 2P"', 'A1'); } catch (e) {} }; document.head.appendChild(l); }
    document.fonts.load('16px "Pixelify Sans"', 'Ab');
  } catch (e) {}
  const HF = px => `${px}px "Press Start 2P", "Pixelify Sans", monospace`, BF = px => `${px}px "Pixelify Sans", "Press Start 2P", monospace`;
  function shade(c, k) { const n = parseInt(c.slice(1), 16), f = v => cl(Math.round(v + (k < 0 ? v * k : (255 - v) * k)), 0, 255); return '#' + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); }
  const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
