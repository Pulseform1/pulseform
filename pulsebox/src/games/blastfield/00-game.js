// @use mp
/* Blastfield: a 3D sandbox where every building is made of small blocks and all of it can be blown apart.
   On foot or in tanks, helicopters, jets and boats, alone or online with friends (see MASTER_PROMPT.md).
   Built from the numbered parts in this folder, joined in name order:
     00-game   the record the kit reads, small helpers
     10-world  the block world: materials, the town of Rustbay, edits (blasts, beams, hits) and what falls after them. No drawing.
     20-sim    you, the vehicles, weapons and flying shells. No drawing.
     30-gfx    three.js: textures, block meshes, falling pieces, debris, smoke, models, sky and sea
     40-play   the match: modes, missions, input, the HUD and menus
     50-net    rooms: the host orders every edit so all screens hold the same town
     90-main   the kit hooks and test hooks
   Everything after this part runs inside one function, closed in 90-main.js. */
const GAME = {
  id: 'blastfield', title: 'Blastfield', tagline: 'Every wall breaks. Tanks, jets, lasers, friends.',
  font: 'Russo One', accent: '#ffb02e', accent2: '#39d0ff', bg: '#0d1520', noSkins: true, noHud: true, scoreLabel: 'Blocks destroyed',
  how: [
    'WASD moves, mouse aims, click fires. Number keys or the wheel swap weapons. G throws a grenade, X sets off sticky bombs.',
    'Space jumps, and held in the air fires your jetpack. E gets in and out of tanks, helicopters, jets and boats.',
    'In a vehicle: click is the main gun, right click the second weapon. Jets drop bombs with Space.',
    'Everything is made of blocks. Cut the base of a tower and the rest comes down. Fuel tanks set each other off.',
  ],
  skins: [{ name: 'Default', price: 0 }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k;
  const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const angd = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  // where a yaw and pitch point (yaw 0 looks down -Z, like the camera)
  const fwd = (yaw, pitch) => { const c = Math.cos(pitch || 0); return [-Math.sin(yaw) * c, Math.sin(pitch || 0), -Math.cos(yaw) * c]; };
