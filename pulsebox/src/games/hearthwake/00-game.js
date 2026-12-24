/* Hearthwake: a turn-based game of cities, discovery and rival peoples in a world covered by living fog (see MASTER_PROMPT.md).
   Built from the numbered parts in this folder, joined in name order:
     00-game     the record the kit reads, small helpers, hexes, random numbers and noise
     10-data     everything that is content: land, resources, families' work, wards, wonders, units, discoveries, peoples
     12-words    names and what leaders say
     20-world    building a world from a seed
     22-rules    the state of a game, yields, cities, growth, building, research, song
     24-units    moving, seeing, fighting
     26-murk     day and night, beasts, dawn, events, villages, winning
     28-talk     what realms think of each other, deals, war and peace
     30-mind     how rivals (and stewards) play
     38-save     saving and loading
     40 and up   everything that draws, sounds or is clicked
   Parts below 40 never touch the page, so tools/hearthwake-sim-test.mjs can play whole games in Node.
   Everything after this record runs inside one function, closed in 90-main.js. */
const GAME = {
  id: 'hearthwake', title: 'Hearthwake', tagline: 'Light the world, age by age.',
  font: 'Marcellus', accent: '#ffc35a', accent2: '#7fc7ff', bg: '#070b1c', noSkins: true, noHud: true, noPause: true, maxDpr: .05, scoreLabel: 'Legacy',
  how: [
    'Lead a people out of the vaults and settle a world covered in living fog. Every city lights the land around it.',
    'When a city grows, choose where the new family lives and what they do. Build wards, wonders and plazas on the map itself.',
    'Four Ages. Each one ends in a Long Night, and each Dawn opens new land. Save Ember for the dark.',
    'Win with the Great Lens, with songs, by taking every First Flame, or by shining brightest at the end.',
  ],
  skins: [{ name: 'Default', price: 0 }],
};
(() => {
  'use strict';
  /* ---------- small helpers ---------- */
  const TAU = Math.PI * 2, SQ3 = Math.sqrt(3);
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const lp = (a, b, k) => a + (b - a) * k;
  const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const ss = (a, b, v) => sm((v - a) / (b - a));
  const sum = a => { let s = 0; for (const v of a) s += v; return s; };
  // a random number maker with its own state; the game's own one keeps its state in the save, so a loaded game goes on exactly as it would have
  function rngFrom(seed) {
    let a = seed >>> 0;
    const f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
    f.pick = arr => arr[Math.floor(f() * arr.length)];
    f.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; };
    return f;
  }
  // smooth noise from a seed: value noise in 2D, and layers of it
  function noiseFrom(seed) {
    const h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed | 0, 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
    const n2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
      const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    const fbm = (x, y, o) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += n2(x, y) * a; t += a; a *= .5; const nx = x * 1.62 + y * 1.18 + 17.3; y = y * 1.62 - x * 1.18 + 9.1; x = nx; } return s / t; };
    const ridge = (x, y, o) => { let s = 0, a = .5, t = 0, w = 1; for (let i = 0; i < o; i++) { let r = 1 - Math.abs(n2(x, y) * 2 - 1); r *= r; s += r * a * w; t += a; w = cl(r * 1.6, 0, 1); a *= .5; const nx = x * 1.66 + y * 1.12 + 5.7; y = y * 1.66 - x * 1.12 + 3.3; x = nx; } return s / t; };
    return { n2, fbm, ridge, h };
  }

  /* ---------- hexes: pointy tops, odd rows pushed right. Directions: 0 E, 1 NE, 2 NW, 3 W, 4 SW, 5 SE ---------- */
  let MW = 0, MH = 0, MN = 0, NB = null, RADC = [];
  const HDIR = [[[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]], [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]]];
  function hexInit(w, h) {
    if (MW === w && MH === h && NB) return;
    MW = w; MH = h; MN = w * h; NB = new Int32Array(MN * 6); RADC = [];
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) for (let d = 0; d < 6; d++) {
      const D = HDIR[r & 1][d], nc = c + D[0], nr = r + D[1];
      NB[(r * w + c) * 6 + d] = nc < 0 || nr < 0 || nc >= w || nr >= h ? -1 : nr * w + nc;
    }
  }
  const colOf = i => i % MW, rowOf = i => (i / MW) | 0;
  // where the middle of a hex is in the world (a hex is 1 from middle to corner)
  const hexX = i => SQ3 * (i % MW + .5 * (((i / MW) | 0) & 1)), hexZ = i => 1.5 * ((i / MW) | 0);
  function hexDist(a, b) { const ar = (a / MW) | 0, br = (b / MW) | 0, aq = a % MW - ((ar - (ar & 1)) >> 1), bq = b % MW - ((br - (br & 1)) >> 1), dq = aq - bq, dr = ar - br; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; }
  // every hex within r of i, nearest first, i itself first
  function within(i, r) {
    const C = RADC[r] || (RADC[r] = new Array(MN)); if (C[i]) return C[i];
    const out = [], c0 = i % MW, r0 = (i / MW) | 0;
    for (let y = Math.max(0, r0 - r); y <= Math.min(MH - 1, r0 + r); y++) for (let x = Math.max(0, c0 - r - 1); x <= Math.min(MW - 1, c0 + r + 1); x++) { const j = y * MW + x, d = hexDist(i, j); if (d <= r) out.push([d, j]); }
    out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return C[i] = out.map(q => q[1]);
  }
  // the hex under a point of the world
  function hexAt(x, z) {
    const q = (x * SQ3 / 3 - z / 3), r = z * 2 / 3; let cx = q, cz = r, cy = -cx - cz, rx = Math.round(cx), ry = Math.round(cy), rz = Math.round(cz);
    const dx = Math.abs(rx - cx), dy = Math.abs(ry - cy), dz = Math.abs(rz - cz); if (dx > dy && dx > dz) rx = -ry - rz; else if (dy <= dz) rz = -rx - ry;
    const col = rx + ((rz - (rz & 1)) >> 1); return col < 0 || rz < 0 || col >= MW || rz >= MH ? -1 : rz * MW + col;
  }
  const dirTo = (a, b) => { for (let d = 0; d < 6; d++) if (NB[a * 6 + d] === b) return d; return -1; };
