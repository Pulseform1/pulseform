/* Orbitrary: a daily answer game in space. Seven prompts ("Name a fruit"), 25 seconds each: type any right answer. The
   fewer players who gave the same one, the rarer it is (1 in N), and the higher it launches your ship. The odds of your
   seven answers multiply, so a run of rare answers climbs past the Moon, the planets and out to the edge of the galaxy:
   1 in a pulse-billion. Built from the numbered parts in this folder, joined in name order:
     00-game.js      the GAME header and shared helpers
     20-prompts.js   every prompt and its accepted answers (with how common each is)
     21-more.js      thousands more accepted answers (made by tools/orbit/build-more.mjs)
     30-logic.js     matching answers, the daily prompts, rarity, the server tally, the save
     50-space.js     the sky and space, planets, the ship, the altitude gauge
     70-screens.js   the menu, asking, the reveal, the results
     90-end.js       the kit hooks, the answer box, test hooks */
const GAME = {
  id: 'orbitrary', title: 'Orbitrary', tagline: 'Rare answers fly higher. Reach 1 in a pulse-billion.',
  font: 'Orbitron', accent: '#5ff0ff', accent2: '#ffb43a', bg: '#05060f', noHud: true, noSkins: true, scoreLabel: 'Best launch',
  how: [
    'Every day there are 7 prompts, the same for everyone, like "Name a fruit". You have 25 seconds for each.',
    'Type any right answer. The fewer players who said the same thing, the rarer it is: 1 in 5, 1 in 300...',
    'Rare answers launch your ship higher. Your seven answers multiply together.',
    'Climb past the clouds, the Moon and the planets. The edge of the galaxy is 1 in a pulse-billion.',
    'Free Flight gives you random prompts any time.',
  ],
  skins: [{ name: 'Classic', price: 0 }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, R = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k;
  const ease = t => 1 - Math.pow(1 - cl(t, 0, 1), 3);
  const HF = px => `800 ${px}px Orbitron, "Arial Black", sans-serif`, BF = (px, w) => `${w || 800} ${px}px Nunito, system-ui, sans-serif`;
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
