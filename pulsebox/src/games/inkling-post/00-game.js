/* Inkling Post: a typing game where the word you type is the effect. Creatures made of unsent letters come toward your desk;
   type a creature's word and it bursts into what it means, and the colour stays on the paper until a painting appears.
   Plan: plans/inkling-post-master-prompt.md. Built from the numbered parts in this folder, joined in name order:
     00-game.js     the GAME header and shared helpers
     10-words.js    the words, by family
     12-places.js   the districts: their waves, letters and paintings
     18-shapes.js   the big shapes, one small shader each
     20-gl.js       the drawing engine (WebGL2): moving ink, stains, big shapes, lines, particles, glow, the eye-safety limiter
     25-flat.js     the plain canvas version, for machines without WebGL2
     30-show.js     what each family does: the five beats of a burst, blends, animals, signature words
     40-sound.js    the music and every sound
     50-play.js     creatures, typing, lamps, combo, stamps, postmarks, bosses
     60-draw.js     creatures, labels, the desk and the screens
     90-end.js      the kit hooks, keys, touch keyboard, workshop (?fx=1) */
const GAME = {
  id: 'inkling-post', title: 'Inkling Post', tagline: 'Say the word, and it happens.',
  font: 'Fraunces', accent: '#ffd98a', accent2: '#8fd8ff', bg: '#141229', noHud: true, noSkins: true, scoreLabel: 'Score', maxDpr: 1.5,
  how: [
    'Creatures made of unsent letters come toward your desk. Type a creature\'s word to set it free.',
    'Every word bursts into what it means, and paints the empty world.',
    'Longer words burst wider and catch other creatures. Words in a row without a slip make the show grow.',
    'A creature that reaches your desk blows out a light. You have five.',
  ],
  skins: [{ name: 'Classic', price: 0 }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, R = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k, pick = a => a[Math.floor(R() * a.length)];
  const ease = t => 1 - Math.pow(1 - cl(t, 0, 1), 3), back = t => { t = cl(t, 0, 1) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; }, sst = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), css = (c, a = 1) => 'rgba(' + c.map(v => Math.round(cl(v, 0, 1) * 255)).join(',') + ',' + a + ')';
  const HF = (px, w) => `${w || 700} ${px}px Fraunces, Georgia, serif`, BF = (px, w) => `${w || 800} ${px}px Nunito, system-ui, sans-serif`;
  const rr = (g, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const txt = (g, s, x, y, font, col, al = 'center') => { g.font = font; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
  let T = 0;
