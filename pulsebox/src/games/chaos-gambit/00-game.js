/* Chaos Gambit: chess, with a coach that can grade every move as it happens (Best, Good, Mistake, Blunder...), and a
   Chaos mode where a third player takes a turn after every round to set bombs, glue traps and snares, or shove pieces.
   Any seat can be a bot. Play on one device, or online in a room with friends.
   Built from the numbered parts in this folder, joined in name order:
     00-game.js    the GAME header and shared helpers
     10-rules.js   the board, every chess rule, and the chaos tools
     20-engine.js  Stockfish in a worker (for grading and the bots), with a small engine of our own as a fallback
     30-bots.js    the chess bots and the chaos bot
     40-art.js     the board, the pieces, traps and effects
     50-ui.js      the menu, the game screen, the end screen
     60-net.js     playing online
     90-end.js     the kit hooks and test hooks */
// @use mp
const GAME = {
  id: 'chaos-gambit', title: 'Chaos Gambit', tagline: 'Chess with a live coach, and a third player who brings bombs.',
  font: 'Bricolage Grotesque', accent: '#8be04e', accent2: '#c77dff', bg: '#1b1a24', noHud: true, noSkins: true, scoreLabel: 'Wins',
  how: [
    'Classic: normal chess. Turn on Move Ratings to see every move graded live, yours and your opponent\'s.',
    'Chaos: a third player moves after every round. They can drop a bomb, lay glue, set a snare or shove a piece.',
    'Bombs tick down and then blow up a plus shape of squares. Kings are never hurt.',
    'Glue holds the next piece that lands on it for 2 turns. A snare blocks its square for 3 rounds.',
    'White and Black win by checkmate. Chaos wins with 40 chaos points, or if the game ends in a draw.',
  ],
  skins: [{ name: 'Classic', price: 0 }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, R = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k;
  const ease = t => 1 - Math.pow(1 - cl(t, 0, 1), 3), back = t => { t = cl(t, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const HF = (px, w) => `${w || 800} ${px}px "Bricolage Grotesque", system-ui, sans-serif`, BF = (px, w) => `${w || 600} ${px}px Nunito, system-ui, sans-serif`;
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const txt = (g, s, x, y, font, col, al = 'left', base = 'middle') => { g.font = font; g.textAlign = al; g.textBaseline = base; g.fillStyle = col; g.fillText(s, x, y); };
