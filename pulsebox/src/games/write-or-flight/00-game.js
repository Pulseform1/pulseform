/* Write or Flight: a white page, scribble monsters, and a pen. Write any word and it comes to life: arrows fly, a dragon fights
   for you, a wall blocks the way, rain washes ink off the page. Built from the numbered parts in this folder, joined in name order:
     00-game.js     the GAME header and shared helpers
     10-pen.js      the hand-drawn look: every picture is drawn three times and flickers between them
     12-art.js      the pictures
     12b-art2.js    more pictures
     13-more.js     thousands more words by kind (made by tools/wof/build-words.mjs)
     14-words.js    what each word is and does; describing words
     14b-words2.js  more words
     14c-brainrot.js the internet's nonsense words and their creatures
     14d-words4.js  more of every kind of word
     20-read.js     reading what was written: numbers, describing words, plurals, slips of the pen, words put together
     40-sound.js    every sound
     50-world.js    monsters, things, and what happens when they meet
     60-draw.js     drawing the page and the screens
     90-end.js      the kit hooks, keys, touch keyboard */
const GAME = {
  id: 'write-or-flight', title: 'Write or Flight', tagline: 'Whatever you write comes to life.',
  font: 'Gochi Hand', accent: '#ffcf3f', accent2: '#4fb7ff', bg: '#ffffff', noHud: true, noSkins: true, scoreLabel: 'Score', maxDpr: 1.5,
  how: [
    'Scribble monsters are coming. Write a word, press Enter, and it comes to life.',
    'Try arrows, a dragon, a wall, rain, banana, eraser, or anything else you can think of.',
    'Add describing words: giant hammer, 5 fire arrows, tiny angry chicken.',
    'Put words together: knight riding a dragon, cake cannon, rain of frogs, army of cats.',
    'The same word wears out, and so do words that do the same thing. Mix it up.',
    'Big ideas cost more ink, and two in a row come out weaker. Beat a boss to get a heart back.',
  ],
  skins: [{ name: 'Classic', price: 0 }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, R = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k, pick = a => a[Math.floor(R() * a.length)];
  const ease = t => 1 - Math.pow(1 - cl(t, 0, 1), 3), back = t => { t = cl(t, 0, 1) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
  const hashS = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const rngOf = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const HF = px => `${px}px "Gochi Hand", "Comic Sans MS", cursive`, BF = (px, w) => `${w || 800} ${px}px Nunito, system-ui, sans-serif`;
  const INK = '#1a1626';
  const txt = (g, s, x, y, font, col, al = 'center') => { g.font = font; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
  let T = 0;
