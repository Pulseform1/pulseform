/* Lost Luggage: a detective game in one airport over ten nights. You are the night clerk at Desk 9: open the bags,
   question the people, scan what they will not show you, follow the belts into the staff-only rooms.
   The design is in plans/lost-luggage-master-prompt.md (it gives the story away). Built from the parts in this folder:
     00-game.js     the GAME header and shared helpers
     10-objects.js  every object's picture, drawn in code
     12-people.js   the storybook portraits
     20-cases-*.js  the written cases, as data
     25-story.js    the ten nights: scenes, small talk, letters
     30-engine.js   the detective rules (no drawing) and the checks every case must pass
     35-endless.js  made-up cases and the Bag of the Day
     40-hall.js     the painted hall and the night outside
     45-scanner.js  the scanner: one bag in layers, and the rush shift
     50-sort.js     the baggage sort
     55-rooms.js    the back rooms and the belt ride
     60-ui.js       the desk: things, slips, string, talk, notebook
     70-flow.js     nights, letters, the grey suitcase, endings
     80-sound.js    the music and sounds
     90-main.js     the kit hooks and the test handles */
const GAME = {
  id: 'lost-luggage', title: 'Lost Luggage', tagline: 'Every bag is telling the truth. Not every passenger is.',
  font: 'Fraunces', accent: '#ffb454', accent2: '#ff8f73', bg: '#0d2430', noHud: true, noSkins: true, scoreLabel: 'Cases solved',
  how: [
    'You are the new night clerk at Desk 9, the lost and found of Halfway International.',
    'Look closely at what is in a bag. Every sentence a passenger says is kept on a slip of paper.',
    'Put two things together that clash, or that fit. That is your proof.',
    'Then decide who gets the bag. Somebody here is losing them on purpose.',
  ],
  skins: [{ name: 'Classic', price: 0 }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k;
  const ease = t => 1 - Math.pow(1 - cl(t, 0, 1), 3), back = t => { t = cl(t, 0, 1) - 1; return 1 + 2.2 * t * t * t + 1.2 * t * t; };
  const HF = px => `700 ${px}px Fraunces, Georgia, serif`, BF = (px, w) => `${w || 700} ${px}px Nunito, system-ui, sans-serif`;
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => { const f = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.pick = a => a[Math.floor(f() * a.length)]; f.shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }; return f; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // the poster's colours: deep teal night, tungsten amber, coral, cream; lilac belongs to Odile alone
  const C = { night: '#0d2430', deep: '#143543', teal: '#1f5566', sea: '#3f8a8c', mist: '#8fc0b5', amber: '#ffb454', gold: '#e08e36', coral: '#ff8f73', rust: '#b9553f', cream: '#fbeed3', paper: '#f6e6c4', ink: '#24303a', wood: '#7a4a33', wood2: '#5a3427', lilac: '#b9a3e0', leaf: '#6fa36b', sky: '#7db7d6' };
