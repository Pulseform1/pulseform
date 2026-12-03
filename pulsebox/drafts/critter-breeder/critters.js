/* Critter Breeder draft: the critter generator. A critter is a set of parts (body, eyes, mouth, horns, tail, back,
   pattern, palette, element, mutation). Each part is drawn as small vector shapes on a 48x48 canvas, then crunched into
   pixel art (hard alpha, banded colour, rim light, dark outline). Rarity comes from how rare each chosen part is. */
'use strict';
const TAU = Math.PI * 2, cl = (v, a, b) => v < a ? a : v > b ? b : v;
function shade(c, k) { const n = parseInt(c.slice(1), 16), f = v => cl(Math.round(v + (k < 0 ? v * k : (255 - v) * k)), 0, 255); return '#' + [f(n >> 16), f(n >> 8 & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join(''); }
const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
function mulberry(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- drawing helpers (vector, before the crunch) ---------- */
const ell = (x, cx, cy, rx, ry, c, r = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, Math.max(.1, rx), Math.max(.1, ry), r, 0, TAU); x.fill(); };
const fp = (x, pts, c) => { x.fillStyle = c; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); };
const sk = (x, pts, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); };
const rr = (x, X, Y, w, h, c, r = 1) => { x.fillStyle = c; x.beginPath(); x.roundRect(X, Y, w, h, r); x.fill(); };
const PE = (p, cx, cy, rx, ry) => { p.moveTo(cx + rx, cy); p.ellipse(cx, cy, rx, ry, 0, 0, TAU); };
const PP = (p, pts) => { pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); };

/* ---------- elements ---------- */
const ELEM = [
  { k: 'fire', n: 'Fire', c: '#ff7a2a', eye: '#ffe066', w: 12 }, { k: 'tide', n: 'Tide', c: '#3ab8ff', eye: '#bff4ff', w: 12 },
  { k: 'leaf', n: 'Leaf', c: '#5ae05a', eye: '#e8ff7a', w: 12 }, { k: 'storm', n: 'Storm', c: '#ffe23a', eye: '#ffffff', w: 12 },
  { k: 'stone', n: 'Stone', c: '#d0a070', eye: '#ffb43a', w: 12 }, { k: 'frost', n: 'Frost', c: '#a8f0ff', eye: '#e8ffff', w: 12 },
  { k: 'shadow', n: 'Shadow', c: '#a05aff', eye: '#ff7ae0', w: 6 }, { k: 'light', n: 'Light', c: '#fff2a8', eye: '#ffffff', w: 6 },
];
/* ---------- palettes: main, dark, accent ---------- */
// three palettes per element (main, dark, accent): a critter mostly wears its element's colours; another element's are rare
const PAL = [
  ['#e8503a', '#5a1420', '#ffd23f'], ['#ff8a2a', '#6a2010', '#fff2a8'], ['#c02a2a', '#2a0a14', '#ffb43a'],
  ['#3a8aff', '#142a6a', '#a8f0ff'], ['#2ac0d0', '#103a5a', '#e8fff8'], ['#4a5aff', '#14145a', '#7affea'],
  ['#4ac05a', '#143a1e', '#e8ff7a'], ['#8ad040', '#2a4a10', '#fff7a0'], ['#2a9a6a', '#0a2a20', '#a0ffd0'],
  ['#ffd040', '#7a4a08', '#ffffff'], ['#6a6aff', '#1a1a4a', '#ffe23a'], ['#a0a0b8', '#2a2a3a', '#ffe23a'],
  ['#a07a5a', '#3a2418', '#ffd8a8'], ['#7a8090', '#2a2c34', '#ffb43a'], ['#c8a060', '#4a3010', '#f4ead4'],
  ['#a8d8ff', '#3a5a8a', '#ffffff'], ['#e0f0ff', '#6a7aa0', '#5ab8ff'], ['#5ab8d0', '#1a3a5a', '#e8ffff'],
  ['#5a3a8a', '#140a24', '#ff7ae0'], ['#3a3a4e', '#08080e', '#a05aff'], ['#8a2a6a', '#1a0818', '#ffd23f'],
  ['#fff2c8', '#a08050', '#ffd23f'], ['#ffe0f0', '#a06a8a', '#ffffff'], ['#f0e8d8', '#8a7a6a', '#5ab8ff'],
].map((p, i) => ({ a: p[0], b: p[1], c: p[2], e: Math.floor(i / 3), w: [10, 5, 2][i % 3] }));
const palW = (pal, el) => PAL[pal].e === el ? PAL[pal].w : .35;

/* ---------- bodies: a path (filled with the body gradient), legs behind, a front part, anchors ---------- */
// anchors: f = face [x, y], t = top (horns), l = tail base, b = back (wings)
const BODY = [
  { k: 'blob', n: 'Blob', w: 30, st: [60, 45, 50, 45], f: [29, 30], t: [25, 21], l: [11, 36], b: [22, 26],
    path: p => PE(p, 24, 32, 14, 12), legs: (x, P) => { ell(x, 17, 43, 4.5, 2.6, P.b); ell(x, 31, 43, 4.5, 2.6, P.b); } },
  { k: 'bean', n: 'Bean', w: 28, st: [50, 50, 45, 55], f: [28, 23], t: [24, 13], l: [14, 36], b: [22, 24],
    path: p => PE(p, 24, 28, 10, 15), legs: (x, P) => { ell(x, 19, 43, 4, 2.6, P.b); ell(x, 29, 43, 4, 2.6, P.b); } },
  { k: 'beast', n: 'Beast', w: 24, st: [55, 60, 45, 60], f: [37, 23], t: [34, 16], l: [8, 29], b: [20, 24],
    path: p => { PE(p, 21, 31, 13, 8); PE(p, 34, 24, 8, 7.5); }, legs: (x, P) => { for (const [lx, lh] of [[11, 9], [17, 8], [25, 8], [30, 10]]) rr(x, lx, 44 - lh, 4.4, lh, P.b, 1.5); } },
  { k: 'serpent', n: 'Serpent', w: 14, st: [50, 65, 40, 70], f: [34, 14], t: [31, 8], l: [7, 39], b: [24, 30],
    path: p => { PE(p, 21, 39, 14, 5); PE(p, 25, 32, 10, 5); PE(p, 29, 25, 6, 7); PE(p, 31, 15, 8, 7); } },
  { k: 'bird', n: 'Avian', w: 22, st: [45, 55, 40, 75], f: [28, 25], t: [24, 18], l: [12, 36], b: [20, 26],
    path: p => PE(p, 23, 30, 11, 12), legs: (x, P) => { sk(x, [[20, 40], [20, 45], [17, 45]], P.c, 1.6); sk(x, [[26, 40], [26, 45], [29, 45]], P.c, 1.6); },
    front: (x, P) => ell(x, 19, 31, 7.5, 5, shade(P.a, -.28), .5) },
  { k: 'golem', n: 'Golem', w: 14, st: [85, 55, 75, 20], f: [26, 23], t: [24, 14], l: [10, 38], b: [24, 20],
    path: p => PP(p, [[13, 13], [35, 13], [39, 39], [9, 39]]), legs: (x, P) => { rr(x, 13, 37, 7, 8, P.b, 1); rr(x, 28, 37, 7, 8, P.b, 1); },
    front: (x, P) => { ell(x, 7, 32, 5, 5.5, shade(P.a, -.2)); ell(x, 41, 32, 5, 5.5, shade(P.a, -.1)); ell(x, 7, 30.5, 3, 2, shade(P.a, .2)); ell(x, 41, 30.5, 3, 2, shade(P.a, .25)); } },
  { k: 'bug', n: 'Bug', w: 22, st: [45, 55, 65, 50], f: [36, 25], t: [34, 20], l: [4, 33], b: [22, 25],
    path: p => { PE(p, 13, 32, 9, 7); PE(p, 24, 30, 6, 6); PE(p, 34, 26, 7, 6); }, legs: (x, P) => { for (const lx of [19, 24, 29]) { sk(x, [[lx, 32], [lx - 3, 38], [lx - 1, 45]], P.b, 1.6); } } },
  { k: 'fox', n: 'Prowler', w: 18, st: [45, 65, 40, 70], f: [36, 23], t: [34, 17], l: [9, 30], b: [20, 26],
    path: p => { PE(p, 21, 32, 12, 7); PE(p, 34, 24, 8, 7); PE(p, 40, 27, 4.5, 3.5); }, legs: (x, P) => { for (const lx of [12, 17, 25, 29]) rr(x, lx, 35, 3.4, 10, P.b, 1.4); } },
  { k: 'ray', n: 'Glider', w: 6, st: [45, 60, 40, 80], f: [25, 27], t: [24, 19], l: [8, 31], b: [24, 24], float: 1,
    path: p => PP(p, [[24, 17], [45, 30], [31, 33], [24, 38], [17, 33], [3, 30]]) },
  { k: 'spirit', n: 'Wisp', w: 6, st: [40, 75, 35, 70], f: [26, 30], t: [22, 11], l: [14, 38], b: [24, 28], float: 1,
    path: p => { PE(p, 24, 31, 11, 10); PP(p, [[14, 28], [21, 5], [34, 28]]); } },
  { k: 'drake', n: 'Drake', w: 8, st: [65, 70, 55, 50], f: [32, 17], t: [29, 10], l: [11, 37], b: [19, 26],
    path: p => { PE(p, 21, 33, 10, 10); PP(p, [[20, 28], [25, 15], [34, 18], [30, 30]]); PE(p, 30, 17, 8, 6.6); PP(p, [[33, 13], [44, 17], [44, 20], [34, 24]]); PP(p, [[32, 21], [42, 22], [40, 25], [31, 25]]); },
    legs: (x, P) => { rr(x, 15, 39, 5.5, 6, P.b, 1.5); rr(x, 24, 39, 5.5, 6, P.b, 1.5); }, front: (x, P) => ell(x, 29, 31, 3.4, 2.2, shade(P.a, -.15), .4) },
  { k: 'shell', n: 'Shellback', w: 16, st: [75, 40, 85, 25], f: [39, 31], t: [22, 22], l: [5, 38], b: [22, 26],
    path: p => { p.moveTo(6, 38); p.ellipse(22, 38, 16, 15, 0, Math.PI, TAU); p.closePath(); PE(p, 38, 33, 6, 5); },
    legs: (x, P) => { rr(x, 9, 36, 6, 8, P.b, 2); rr(x, 27, 36, 6, 8, P.b, 2); } },
];

/* ---------- eyes, at the face anchor ---------- */
function eyeW(x, X, Y, rx, ry, glow) { ell(x, X, Y, rx, ry, '#ffffff'); ell(x, X + rx * .35, Y, rx * .55, ry * .62, '#14081e'); ell(x, X + rx * .45, Y - ry * .3, rx * .28, ry * .28, glow || '#ffffff'); }
const EYES = [
  { k: 'round', n: 'Round Eyes', w: 22, d: (x, f, E) => { eyeW(x, f[0] - 3, f[1], 2.4, 2.8); eyeW(x, f[0] + 3, f[1], 2.2, 2.6); } },
  { k: 'angry', n: 'Fierce Eyes', w: 30, d: (x, f, E) => { for (const s of [-1, 1]) { const X = f[0] + s * 3.2; fp(x, [[X - 2.4, f[1] - 1.4], [X + 2.4, f[1] - 1.4 + s * 1.4], [X + 2.2, f[1] + 2], [X - 2.2, f[1] + 2]], '#ffffff'); ell(x, X + .6, f[1] + .6, 1.1, 1.3, '#14081e'); sk(x, [[X - 3, f[1] - 2.6 - s * .8], [X + 3, f[1] - 1.6 + s * .8]], '#14081e', 1.5); } } },
  { k: 'cute', n: 'Big Eyes', w: 24, d: (x, f) => { for (const s of [-1, 1]) { const X = f[0] + s * 3.3; ell(x, X, f[1], 2.6, 3.2, '#14081e'); ell(x, X + .8, f[1] - 1.2, 1, 1, '#ffffff'); ell(x, X - .7, f[1] + 1.1, .55, .55, '#ffffff'); } } },
  { k: 'crescent', n: 'Smug Eyes', w: 12, d: (x, f) => { for (const s of [-1, 1]) sk(x, [[f[0] + s * 3.2 - 2, f[1] + .6], [f[0] + s * 3.2, f[1] - 1.2], [f[0] + s * 3.2 + 2, f[1] + .6]], '#14081e', 1.6); } },
  { k: 'glow', n: 'Glow Slits', w: 20, d: (x, f, E) => { for (const s of [-1, 1]) { const X = f[0] + s * 3.2; fp(x, [[X - 2.6, f[1] - 1 - s * .4], [X + 2.6, f[1] - .2 + s * .6], [X + 2.2, f[1] + 1.4], [X - 2.4, f[1] + 1]], '#14081e'); fp(x, [[X - 1.8, f[1] - .2], [X + 1.8, f[1] + .4], [X + 1.6, f[1] + .9], [X - 1.8, f[1] + .6]], E.eye); } } },
  { k: 'mask', n: 'Bandit Mask', w: 12, d: (x, f) => { rr(x, f[0] - 7, f[1] - 2.4, 14, 5, '#14081e', 2.4); eyeW(x, f[0] - 3, f[1], 1.8, 1.9); eyeW(x, f[0] + 3, f[1], 1.8, 1.9); } },
  { k: 'hollow', n: 'Hollow Eyes', w: 10, d: (x, f, E) => { for (const s of [-1, 1]) { ell(x, f[0] + s * 3.2, f[1], 2.6, 2.8, '#0a0410'); ell(x, f[0] + s * 3.2 + .4, f[1] + .3, .95, .95, E.eye); } } },
  { k: 'triple', n: 'Three Eyes', w: 8, d: (x, f, E) => { eyeW(x, f[0] - 3.4, f[1] + .6, 1.9, 2.1, E.eye); eyeW(x, f[0] + 3.4, f[1] + .6, 1.9, 2.1, E.eye); eyeW(x, f[0], f[1] - 3.4, 1.9, 2.1, E.eye); } },
  { k: 'four', n: 'Four Eyes', w: 8, d: (x, f, E) => { for (const [dx, dy] of [[-3.4, -1.8], [3.4, -1.8], [-2.6, 2], [2.6, 2]]) { ell(x, f[0] + dx, f[1] + dy, 1.6, 1.5, '#0a0410'); ell(x, f[0] + dx + .3, f[1] + dy, .8, .8, E.eye); } } },
  { k: 'visor', n: 'Visor', w: 7, d: (x, f, E) => { rr(x, f[0] - 7, f[1] - 2.2, 14, 4.4, '#14081e', 1.2); rr(x, f[0] - 5.6, f[1] - .6, 11.2, 1.4, E.eye, .6); } },
  { k: 'compound', n: 'Compound Eyes', w: 7, d: (x, f, E) => { for (const s of [-1, 1]) { ell(x, f[0] + s * 3.6, f[1], 3.2, 3.6, shade(E.c, -.55)); ell(x, f[0] + s * 3.6 + .6, f[1] - 1, 1.6, 1.4, E.eye); ell(x, f[0] + s * 3.6 - 1, f[1] + 1.4, .7, .7, E.eye); } } },
  { k: 'spiral', n: 'Hypno Eyes', w: 6, d: (x, f, E) => { for (const s of [-1, 1]) { ell(x, f[0] + s * 3.3, f[1], 2.8, 2.8, '#ffffff'); x.strokeStyle = '#a05aff'; x.lineWidth = .9; x.beginPath(); for (let a = 0; a < 12; a += .3) x.lineTo(f[0] + s * 3.3 + Math.cos(a) * a * .2, f[1] + Math.sin(a) * a * .2); x.stroke(); } } },
  { k: 'cyclops', n: 'Cyclops Eye', w: 5, d: (x, f, E) => { ell(x, f[0], f[1], 4.6, 4.4, '#ffffff'); ell(x, f[0] + 1.2, f[1] + .2, 2.4, 2.8, E.c === '#fff2a8' ? '#c08a1a' : shade(E.c, -.3)); ell(x, f[0] + 1.4, f[1] + .2, 1, 1.6, '#0a0410'); ell(x, f[0] + 2.2, f[1] - 1.5, .9, .9, '#ffffff'); sk(x, [[f[0] - 4.6, f[1] - 4.6], [f[0] + 4.6, f[1] - 3]], '#14081e', 1.5); } },
  { k: 'star', n: 'Star Eyes', w: 4, d: (x, f) => { for (const s of [-1, 1]) { const X = f[0] + s * 3.4, Y = f[1]; fp(x, Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 1.2 : 3; return [X + Math.cos(a) * r, Y + Math.sin(a) * r]; }), '#ffe23a'); } } },
  { k: 'heart', n: 'Heart Eyes', w: 4, d: (x, f) => { for (const s of [-1, 1]) { const X = f[0] + s * 3.4, Y = f[1]; ell(x, X - 1.1, Y - .8, 1.5, 1.5, '#ff5aa8'); ell(x, X + 1.1, Y - .8, 1.5, 1.5, '#ff5aa8'); fp(x, [[X - 2.6, Y - .3], [X + 2.6, Y - .3], [X, Y + 2.6]], '#ff5aa8'); } } },
  { k: 'void', n: 'Void Eyes', w: 2, d: (x, f, E) => { for (const s of [-1, 1]) { ell(x, f[0] + s * 3.3, f[1], 3, 3.2, '#000000'); ell(x, f[0] + s * 3.3, f[1], 1.6, 1.7, '#ffffff'); ell(x, f[0] + s * 3.3, f[1], .8, .8, '#000000'); } } },
];
/* ---------- mouths, just under the face ---------- */
const MOUTH = [
  { k: 'none', n: 'No Mouth', w: 20, d: () => {} },
  { k: 'fangs', n: 'Fangs', w: 24, d: (x, f) => { sk(x, [[f[0] - 2.4, f[1] + 4.6], [f[0] + 2.4, f[1] + 4.6]], '#14081e', 1); fp(x, [[f[0] - 2, f[1] + 4.6], [f[0] - .6, f[1] + 4.6], [f[0] - 1.3, f[1] + 7]], '#ffffff'); fp(x, [[f[0] + .8, f[1] + 4.6], [f[0] + 2.2, f[1] + 4.6], [f[0] + 1.5, f[1] + 7]], '#ffffff'); } },
  { k: 'grin', n: 'Grin', w: 18, d: (x, f) => { fp(x, [[f[0] - 3.6, f[1] + 4], [f[0] + 3.6, f[1] + 4], [f[0] + 2, f[1] + 6.6], [f[0] - 2, f[1] + 6.6]], '#14081e'); rr(x, f[0] - 2.8, f[1] + 4.1, 5.6, 1, '#ffffff', .2); } },
  { k: 'beak', n: 'Beak', w: 14, d: (x, f) => { fp(x, [[f[0] - 1.4, f[1] + 2.8], [f[0] + 5.4, f[1] + 3.8], [f[0] - 1, f[1] + 6]], '#ffb43a'); fp(x, [[f[0] - 1.2, f[1] + 4.4], [f[0] + 5, f[1] + 3.9], [f[0] - 1, f[1] + 6]], '#c8701a'); } },
  { k: 'tusks', n: 'Tusks', w: 8, d: (x, f) => { sk(x, [[f[0] - 3, f[1] + 5], [f[0] - 3.6, f[1] + 2.6]], '#fff2dc', 1.8); sk(x, [[f[0] + 3, f[1] + 5], [f[0] + 3.6, f[1] + 2.6]], '#fff2dc', 1.8); sk(x, [[f[0] - 3, f[1] + 5], [f[0] + 3, f[1] + 5]], '#14081e', 1); } },
  { k: 'maw', n: 'Monster Maw', w: 6, d: (x, f) => { ell(x, f[0], f[1] + 5.6, 4.2, 2.8, '#14081e'); for (let i = -3; i <= 3; i += 1.5) { fp(x, [[f[0] + i - .7, f[1] + 3.2], [f[0] + i + .7, f[1] + 3.2], [f[0] + i, f[1] + 5]], '#ffffff'); } ell(x, f[0], f[1] + 7, 2, .9, '#ff5a7a'); } },
];
/* ---------- horns and crests, at the top anchor ---------- */
const BONE = '#f4ead4';
const HORN = [
  { k: 'none', n: 'Bare Head', w: 30, d: () => {} },
  { k: 'twin', n: 'Twin Horns', w: 22, d: (x, t, P) => { for (const s of [-1, 1]) fp(x, [[t[0] + s * 3 - 1.8, t[1] + 2], [t[0] + s * 3 + 1.8, t[1] + 2], [t[0] + s * 7, t[1] - 7]], BONE); } },
  { k: 'ears', n: 'Long Ears', w: 20, d: (x, t, P) => { for (const s of [-1, 1]) { ell(x, t[0] + s * 4, t[1] - 4, 2.6, 6.4, P.a, s * .35); ell(x, t[0] + s * 4, t[1] - 3.6, 1.2, 4.4, P.c, s * .35); } } },
  { k: 'antennae', n: 'Antennae', w: 16, d: (x, t, P, E) => { for (const s of [-1, 1]) { sk(x, [[t[0] + s * 2, t[1] + 2], [t[0] + s * 4, t[1] - 5], [t[0] + s * 7, t[1] - 8]], P.b, 1.3); ell(x, t[0] + s * 7, t[1] - 8.4, 2, 2, E.eye); } } },
  { k: 'sprout', n: 'Sprout', w: 14, d: (x, t) => { sk(x, [[t[0], t[1] + 2], [t[0], t[1] - 4]], '#3a8a2a', 1.4); ell(x, t[0] - 3, t[1] - 5, 3.6, 1.8, '#5ae05a', -.5); ell(x, t[0] + 3, t[1] - 6, 3.6, 1.8, '#7af06a', .5); } },
  { k: 'mohawk', n: 'Spike Mohawk', w: 12, d: (x, t, P) => { for (let i = -2; i <= 2; i++) fp(x, [[t[0] + i * 2.6 - 1.6, t[1] + 2], [t[0] + i * 2.6 + 1.6, t[1] + 2], [t[0] + i * 2.6 + 1.2, t[1] - 5 + Math.abs(i) * 1.4]], P.c); } },
  { k: 'unicorn', n: 'Lance Horn', w: 10, d: (x, t, P) => { fp(x, [[t[0] - 2.4, t[1] + 2], [t[0] + 2.4, t[1] + 2], [t[0] + 3, t[1] - 13]], BONE); sk(x, [[t[0] - 1, t[1] - 1], [t[0] + 1.8, t[1] - 2]], '#c8b890', .8); sk(x, [[t[0] - .2, t[1] - 5], [t[0] + 2.2, t[1] - 6]], '#c8b890', .8); } },
  { k: 'ram', n: 'Ram Curls', w: 9, d: (x, t, P) => { for (const s of [-1, 1]) { x.strokeStyle = BONE; x.lineWidth = 2.6; x.beginPath(); x.arc(t[0] + s * 5, t[1] + 1, 3.6, s > 0 ? Math.PI : 0, s > 0 ? Math.PI + 4.6 : -4.6, s < 0); x.stroke(); } } },
  { k: 'fin', n: 'Crest Fin', w: 9, d: (x, t, P) => { fp(x, [[t[0] - 5, t[1] + 3], [t[0] - 2, t[1] - 7], [t[0] + 1, t[1] - 3], [t[0] + 3, t[1] - 8], [t[0] + 6, t[1] + 3]], P.c); } },
  { k: 'antlers', n: 'Antlers', w: 7, d: (x, t) => { for (const s of [-1, 1]) { sk(x, [[t[0] + s * 2, t[1] + 2], [t[0] + s * 5, t[1] - 5], [t[0] + s * 9, t[1] - 10]], '#e0c890', 1.6); sk(x, [[t[0] + s * 5, t[1] - 5], [t[0] + s * 4, t[1] - 10]], '#e0c890', 1.4); sk(x, [[t[0] + s * 7, t[1] - 7.5], [t[0] + s * 10.5, t[1] - 6]], '#e0c890', 1.3); } } },
  { k: 'flame', n: 'Flame Crest', w: 6, d: (x, t, P, E) => { const c = E.k === 'fire' ? '#ff9a2a' : E.c; fp(x, [[t[0] - 6, t[1] + 3], [t[0] - 5, t[1] - 5], [t[0] - 2, t[1] - 2], [t[0] - 1, t[1] - 10], [t[0] + 2, t[1] - 3], [t[0] + 5, t[1] - 7], [t[0] + 6, t[1] + 3]], c); fp(x, [[t[0] - 3, t[1] + 3], [t[0] - 1, t[1] - 5], [t[0] + 1.6, t[1] - 1], [t[0] + 3, t[1] + 3]], '#fff2a8'); } },
  { k: 'crystal', n: 'Crystal Spires', w: 4, d: (x, t, P, E) => { const c = E.k === 'fire' ? '#ff9ad8' : E.c; for (const [dx, h, r] of [[-4, 7, -.35], [0, 11, 0], [4, 7, .35]]) { x.save(); x.translate(t[0] + dx, t[1] + 2); x.rotate(r); fp(x, [[-2, 0], [-2, -h + 2], [0, -h], [2, -h + 2], [2, 0]], c); fp(x, [[0, 0], [0, -h], [2, -h + 2], [2, 0]], shade(c, -.3)); x.restore(); } } },
  { k: 'crown', n: 'Spike Crown', w: 3, d: (x, t) => { fp(x, [[t[0] - 6, t[1] + 1], [t[0] - 6, t[1] - 5], [t[0] - 3, t[1] - 2], [t[0], t[1] - 7], [t[0] + 3, t[1] - 2], [t[0] + 6, t[1] - 5], [t[0] + 6, t[1] + 1]], '#ffd23f'); ell(x, t[0], t[1] - 1.4, 1.2, 1.2, '#ff3a6a'); } },
  { k: 'halo', n: 'Halo', w: 2, d: (x, t, P, E) => { x.strokeStyle = '#fff2a8'; x.lineWidth = 1.8; x.beginPath(); x.ellipse(t[0], t[1] - 6, 6, 2, 0, 0, TAU); x.stroke(); } },
];
/* ---------- tails, from the tail anchor, pointing back (left) ---------- */
const TAIL = [
  { k: 'none', n: 'No Tail', w: 22, d: () => {} },
  { k: 'spike', n: 'Spike Tail', w: 20, d: (x, l, P) => { fp(x, [[l[0] + 4, l[1] - 2.4], [l[0] + 4, l[1] + 2.4], [l[0] - 8, l[1] - 3]], P.a); for (const d of [0, 3]) fp(x, [[l[0] - d - 1, l[1] - 2], [l[0] - d + 1.4, l[1] - 2], [l[0] - d, l[1] - 5]], P.c); } },
  { k: 'fluffy', n: 'Fluff Tail', w: 18, d: (x, l, P) => { ell(x, l[0] - 3, l[1] - 4, 5.4, 4.4, P.a, -.6); ell(x, l[0] - 6, l[1] - 7, 3.4, 3, P.c, -.6); } },
  { k: 'leaf', n: 'Leaf Tail', w: 12, d: (x, l) => { sk(x, [[l[0] + 2, l[1]], [l[0] - 4, l[1] - 2]], '#3a8a2a', 1.6); ell(x, l[0] - 8, l[1] - 4, 5, 2.6, '#5ae05a', -.5); sk(x, [[l[0] - 4, l[1] - 2], [l[0] - 12, l[1] - 6]], '#2a6a1a', .8); } },
  { k: 'club', n: 'Club Tail', w: 12, d: (x, l, P) => { sk(x, [[l[0] + 3, l[1]], [l[0] - 6, l[1] - 2]], P.a, 3); ell(x, l[0] - 8, l[1] - 2.4, 4, 3.4, P.b); for (const a of [0, 2, 4]) { fp(x, [[l[0] - 8 + Math.cos(a) * 3, l[1] - 2.4 + Math.sin(a) * 3], [l[0] - 8 + Math.cos(a + .4) * 3, l[1] - 2.4 + Math.sin(a + .4) * 3], [l[0] - 8 + Math.cos(a + .2) * 6, l[1] - 2.4 + Math.sin(a + .2) * 6]], BONE); } } },
  { k: 'fishfin', n: 'Fin Tail', w: 12, d: (x, l, P) => { sk(x, [[l[0] + 3, l[1]], [l[0] - 3, l[1] - 1]], P.a, 3); fp(x, [[l[0] - 3, l[1] - 1], [l[0] - 10, l[1] - 7], [l[0] - 8, l[1] - 1], [l[0] - 10, l[1] + 4]], P.c); } },
  { k: 'feathers', n: 'Plume Tail', w: 10, d: (x, l, P) => { for (const [a, c] of [[-.7, P.c], [-.3, P.a], [.1, P.c]]) ell(x, l[0] - 5, l[1] - 2 + a * 6, 6, 1.8, c, a); } },
  { k: 'ribbon', n: 'Ribbon Tail', w: 8, d: (x, l, P, E) => { sk(x, [[l[0] + 2, l[1]], [l[0] - 3, l[1] - 4], [l[0] - 7, l[1] + 1], [l[0] - 11, l[1] - 4]], E.c, 1.8); } },
  { k: 'flame', n: 'Flame Tail', w: 6, d: (x, l, P, E) => { const c = E.k === 'fire' ? '#ff9a2a' : E.c; sk(x, [[l[0] + 3, l[1]], [l[0] - 4, l[1] - 2]], P.a, 2.6); fp(x, [[l[0] - 3, l[1] - 5], [l[0] - 12, l[1] - 12], [l[0] - 8, l[1] - 4], [l[0] - 13, l[1] - 2], [l[0] - 3, l[1] + 1]], c); fp(x, [[l[0] - 4, l[1] - 3], [l[0] - 8, l[1] - 6], [l[0] - 5, l[1]]], '#fff2a8'); } },
  { k: 'stinger', n: 'Stinger', w: 6, d: (x, l, P) => { sk(x, [[l[0] + 2, l[1]], [l[0] - 5, l[1] - 3], [l[0] - 6, l[1] - 10], [l[0] - 2, l[1] - 13]], P.a, 2.8); fp(x, [[l[0] - 3.6, l[1] - 14], [l[0] - .4, l[1] - 12.6], [l[0] + 2, l[1] - 15]], '#ff5aa8'); } },
  { k: 'chain', n: 'Chain Tail', w: 4, d: (x, l) => { x.strokeStyle = '#c0c8d8'; x.lineWidth = 1.2; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(l[0] - 1 - i * 4, l[1] - i, 2.4, 1.6, -.2, 0, TAU); x.stroke(); } fp(x, [[l[0] - 12, l[1] - 6], [l[0] - 15, l[1] - 2], [l[0] - 12, l[1] + 1], [l[0] - 9, l[1] - 2]], '#c0c8d8'); } },
  { k: 'bolt', n: 'Bolt Tail', w: 3, d: (x, l) => { fp(x, [[l[0] + 3, l[1] - 1], [l[0] - 3, l[1] - 6], [l[0] - 3, l[1] - 3], [l[0] - 9, l[1] - 9], [l[0] - 6, l[1] - 1], [l[0] - 6, l[1] - 4], [l[0] + 2, l[1] + 2]], '#ffe23a'); } },
];
/* ---------- back parts, behind the body ---------- */
const BACK = [
  { k: 'none', n: 'Nothing', w: 50, d: () => {} },
  { k: 'spines', n: 'Back Spines', w: 16, d: (x, b, P) => { for (let i = -2; i <= 2; i++) fp(x, [[b[0] + i * 4 - 2.4, b[1] + 3], [b[0] + i * 4 + 2.4, b[1] + 3], [b[0] + i * 4 - 1, b[1] - 6 + Math.abs(i)]], P.b); } },
  { k: 'bat', n: 'Bat Wings', w: 10, d: (x, b, P) => { for (const s of [-1, 1]) fp(x, [[b[0], b[1] + 2], [b[0] + s * 4, b[1] - 10], [b[0] + s * 16, b[1] - 14], [b[0] + s * 13, b[1] - 6], [b[0] + s * 16, b[1] - 1], [b[0] + s * 9, b[1] + 1], [b[0] + s * 8, b[1] + 5]], s < 0 ? shade(P.b, .1) : P.b); } },
  { k: 'feather', n: 'Feather Wings', w: 8, d: (x, b, P) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ell(x, b[0] + s * (5 + i * 2.6), b[1] - 5 - i * 1.6, 2.4, 7 - i, i % 2 ? '#ffffff' : '#e0e8f0', s * (.6 + i * .1)); } },
  { k: 'orbit', n: 'Orbit Stones', w: 5, d: (x, b, P, E) => { for (const [dx, dy, r] of [[-14, -8, 2.6], [15, -12, 2.2], [-6, -16, 1.8]]) { ell(x, b[0] + dx, b[1] + dy, r, r, E.c); ell(x, b[0] + dx - .6, b[1] + dy - .6, r * .45, r * .45, '#ffffff'); } } },
  { k: 'crystal', n: 'Crystal Wings', w: 3, d: (x, b, P, E) => { const c = E.k === 'fire' ? '#ff9ad8' : E.c; for (const s of [-1, 1]) for (const [a, h] of [[.5, 16], [.95, 12], [1.35, 9]]) { x.save(); x.translate(b[0], b[1]); x.rotate(s * a); fp(x, [[-1.8, 0], [0, -h], [1.8, 0]], c); fp(x, [[0, 0], [0, -h], [1.8, 0]], shade(c, -.3)); x.restore(); } } },
  { k: 'flames', n: 'Aura Flames', w: 3, d: (x, b, P, E) => { const c = E.k === 'fire' ? '#ff7a2a' : E.c; for (const [dx, h] of [[-10, 10], [-4, 15], [3, 13], [9, 9]]) fp(x, [[b[0] + dx - 3, b[1] + 4], [b[0] + dx, b[1] - h], [b[0] + dx + 3, b[1] + 4]], c); } },
];
/* ---------- patterns, clipped to the body ---------- */
const PAT = [
  { k: 'plain', n: 'Plain', w: 30, d: () => {} },
  { k: 'belly', n: 'Pale Belly', w: 26, d: (x, P, E, B) => ell(x, B.f[0] - 4, B.f[1] + 13, 9, 7, shade(P.c, .3)) },
  { k: 'spots', n: 'Spots', w: 18, d: (x, P) => { for (const [a, b, r] of [[14, 24, 2.4], [22, 18, 1.8], [30, 30, 2.6], [18, 34, 2], [36, 22, 1.6], [26, 38, 1.8], [10, 32, 1.8]]) ell(x, a, b, r, r, P.c); } },
  { k: 'stripes', n: 'Stripes', w: 18, d: (x, P) => { for (let i = -2; i < 8; i++) fp(x, [[i * 7, 0], [i * 7 + 2.6, 0], [i * 7 - 9.4, 48], [i * 7 - 12, 48]], P.b); } },
  { k: 'gradient', n: 'Two-Tone', w: 14, d: (x, P) => { const g = x.createLinearGradient(0, 14, 0, 44); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.55, 'rgba(0,0,0,0)'); g.addColorStop(.56, P.c); g.addColorStop(1, P.c); x.fillStyle = g; x.fillRect(0, 0, 48, 48); } },
  { k: 'chevron', n: 'Chevrons', w: 10, d: (x, P) => { for (let i = 0; i < 4; i++) sk(x, [[4 + i * 9, 18], [8 + i * 9, 30], [4 + i * 9, 42]], P.c, 2); } },
  { k: 'scales', n: 'Scales', w: 10, d: (x, P) => { x.strokeStyle = P.b; x.lineWidth = .9; for (let yy = 12; yy < 46; yy += 4) for (let xx = (yy / 4 % 2) * 2.5; xx < 48; xx += 5) { x.beginPath(); x.arc(xx, yy, 2.4, 0, Math.PI); x.stroke(); } } },
  { k: 'split', n: 'Split Coat', w: 8, d: (x, P) => fp(x, [[0, 0], [22, 0], [30, 48], [0, 48]], P.c) },
  { k: 'runes', n: 'Glowing Runes', w: 4, d: (x, P, E) => { for (const [a, b] of [[14, 28], [24, 22], [30, 34], [20, 38]]) { sk(x, [[a - 2, b - 2], [a, b + 2], [a + 2, b - 2]], E.eye, 1.1); } } },
  { k: 'veins', n: 'Magma Veins', w: 3, d: (x, P, E) => { sk(x, [[6, 30], [14, 26], [20, 32], [28, 26], [36, 30], [44, 24]], E.c, 1.3); sk(x, [[14, 26], [16, 18]], E.c, 1); sk(x, [[28, 26], [26, 38]], E.c, 1); } },
];
/* ---------- mutations: a whole-body finish ---------- */
const MUT = [
  { k: 'none', n: 'None', w: 1000, x: 1 }, { k: 'glow', n: 'Glowing', w: 30, x: 25, c: '#fff7a0' }, { k: 'crystal', n: 'Crystal', w: 15, x: 60, c: '#a8f0ff' },
  { k: 'shadow', n: 'Shadow', w: 10, x: 100, c: '#a05aff' }, { k: 'gold', n: 'Golden', w: 6, x: 180, c: '#ffd23f' }, { k: 'rainbow', n: 'Rainbow', w: 3, x: 450, c: '#ff9ae8' }, { k: 'void', n: 'Void', w: 1, x: 1200, c: '#7affea' },
];
const SLOTS = [['body', BODY], ['eyes', EYES], ['mouth', MOUTH], ['horn', HORN], ['tail', TAIL], ['back', BACK], ['pat', PAT], ['el', ELEM], ['pal', PAL], ['mut', MUT]];
const SLOTN = { body: 'Body', eyes: 'Eyes', mouth: 'Mouth', horn: 'Head', tail: 'Tail', back: 'Back', pat: 'Pattern', pal: 'Colours', el: 'Element', mut: 'Mutation' };
const TIERS = [
  { n: 'COMMON', c: '#b8b8c8', at: 0 }, { n: 'UNCOMMON', c: '#5ae07a', at: 40 }, { n: 'RARE', c: '#3ab8ff', at: 250 }, { n: 'EPIC', c: '#b05aff', at: 1500 },
  { n: 'LEGENDARY', c: '#ffb43a', at: 9000 }, { n: 'MYTHIC', c: '#ff5aa8', at: 60000 }, { n: 'COSMIC', c: '#7affea', at: 400000 },
];
const PREFIX = { fire: ['Blaze', 'Cinder', 'Ember', 'Scorch'], tide: ['Ripple', 'Brine', 'Surge', 'Drizzle'], leaf: ['Moss', 'Thorn', 'Bramble', 'Sprig'], storm: ['Volt', 'Zap', 'Thunder', 'Spark'],
  stone: ['Crag', 'Boulder', 'Flint', 'Gravel'], frost: ['Rime', 'Glacier', 'Sleet', 'Frost'], shadow: ['Gloom', 'Umbra', 'Hex', 'Murk'], light: ['Halo', 'Gleam', 'Radi', 'Lumen'] };
const SUFFIX = { blob: ['puff', 'glob', 'blub'], bean: ['bean', 'pip', 'tot'], beast: ['maw', 'hound', 'fang'], serpent: ['coil', 'wyrm', 'naga'], bird: ['beak', 'wing', 'hawk'], golem: ['fist', 'brute', 'hulk'],
  bug: ['mite', 'skitter', 'crawl'], fox: ['prowl', 'tail', 'lynx'], ray: ['glide', 'drift', 'ray'], spirit: ['wisp', 'shade', 'flick'], drake: ['drake', 'scale', 'claw'], shell: ['shell', 'back', 'dome'] };
const ABIL = { twin: 'Horn Charge', unicorn: 'Lance Strike', antlers: 'Antler Toss', ram: 'Headbutt', crystal: 'Shard Storm', flame: 'Fire Crown', crown: 'Royal Roar', halo: 'Blessing', antennae: 'Static Ping', fin: 'Crest Slash', ears: 'Keen Ears', sprout: 'Regrow', mohawk: 'Spike Rush',
  spike: 'Tail Whip', club: 'Club Smash', stinger: 'Venom Sting', fluffy: 'Fluff Guard', flame_t: 'Tail Blaze', bolt: 'Bolt Lash', chain: 'Chain Lash', feathers: 'Gust', ribbon: 'Ribbon Bind', leaf: 'Leaf Blade', fishfin: 'Splash' };

function wpick(R, list) { const tot = list.reduce((s, q) => s + q.w, 0); let r = R() * tot; for (let i = 0; i < list.length; i++) { r -= list[i].w; if (r <= 0) return i; } return list.length - 1; }
// a new critter; force sets any part by index
function gen(seed, force = {}) {
  const R = mulberry(seed * 7919 + 13), c = { seed };
  for (const [k, L] of SLOTS) c[k] = force[k] != null ? force[k] : k === 'pal' ? wpick(R, PAL.map((q, i) => ({ w: palW(i, c.el) }))) : wpick(R, L);
  // odds: how many critters you would make, on average, to get one this rare
  let odds = 1; for (const [k, L] of SLOTS) { if (k === 'mut') continue; const mx = Math.max(...L.map(q => q.w)), w = k === 'pal' ? palW(c.pal, c.el) : L[c[k]].w; odds *= Math.pow(mx / w, k === 'pal' ? .55 : .8); }
  odds *= MUT[c.mut].x; c.odds = Math.max(1, Math.round(odds));
  c.tier = 0; TIERS.forEach((t, i) => { if (c.odds >= t.at) c.tier = i; });
  const B = BODY[c.body], boost = 1 + c.tier * .06 + (c.mut ? .1 : 0);
  c.stats = B.st.map(v => Math.round(cl(v * (.7 + R() * .6) * boost, 5, 140)));
  const E = ELEM[c.el], pr = PREFIX[E.k], sf = SUFFIX[B.k]; c.name = pr[Math.floor(R() * pr.length)] + sf[Math.floor(R() * sf.length)];
  c.abil = [ABIL[HORN[c.horn].k], ABIL[TAIL[c.tail].k === 'flame' ? 'flame_t' : TAIL[c.tail].k]].filter(Boolean);
  if (!c.abil.length) c.abil = [{ fire: 'Ember Spit', tide: 'Bubble Jet', leaf: 'Vine Snap', storm: 'Zap', stone: 'Rock Throw', frost: 'Ice Breath', shadow: 'Hex Bolt', light: 'Flash' }[E.k]];
  return c;
}
const fmtOdds = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n.toLocaleString('en-US');

/* ---------- the crunch: vector to pixel art ---------- */
function crunch(x, w, h, o = {}) {
  const im = x.getImageData(0, 0, w, h), d = im.data, n = w * h, A = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const j = i * 4; if (d[j + 3] < 110) { d[j + 3] = 0; continue; } A[i] = 1; d[j + 3] = 255; for (let k = 0; k < 3; k++) d[j + k] = Math.min(255, Math.round(d[j + k] / 24) * 24); }
  for (let i = 0; i < n; i++) { if (!A[i]) continue; const j = i * 4, top = i < w || !A[i - w], bot = i >= n - w || !A[i + w], lf = i % w === 0 || !A[i - 1];
    if (top || lf) for (let k = 0; k < 3; k++) d[j + k] = Math.min(255, d[j + k] + 50); else if (bot) for (let k = 0; k < 3; k++) d[j + k] = Math.round(d[j + k] * .66); }
  const oc = rgb(o.ol || '#0c0816');
  for (let i = 0; i < n; i++) { if (A[i]) continue; const xx = i % w; if ((xx > 0 && A[i - 1]) || (xx < w - 1 && A[i + 1]) || (i >= w && A[i - w]) || (i < n - w && A[i + w])) { const j = i * 4; d[j] = oc[0]; d[j + 1] = oc[1]; d[j + 2] = oc[2]; d[j + 3] = 255; } }
  x.putImageData(im, 0, 0);
}
// recolour everything drawn so far for a mutation (eyes are drawn after, so they keep their colour)
function mutate(x, m, w, h) {
  if (!m || m.k === 'none' || m.k === 'glow') return;
  const im = x.getImageData(0, 0, w, h), d = im.data;
  const ramps = { crystal: ['#1a3a6a', '#3a8ad0', '#8ad8ff', '#e8ffff'], shadow: ['#08040e', '#1e1030', '#3a1e5a', '#6a3aa0'], gold: ['#5a2a08', '#b06a10', '#ffc23a', '#fff2a8'], void: ['#000000', '#0a0a16', '#16162a', '#2a2a48'] };
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 110) continue; const L = (d[i] * .3 + d[i + 1] * .55 + d[i + 2] * .15) / 255, y = (i / 4 / w | 0), xx = (i / 4) % w;
    let c;
    if (m.k === 'rainbow') { const hue = ((y * 9 + xx * 4) % 360); c = hsl(hue, .85, .3 + L * .45); }
    else { const r = ramps[m.k]; c = rgb(r[Math.min(3, Math.floor(L * 4.2))]); }
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }
  x.putImageData(im, 0, 0);
  if (m.k === 'void') { x.save(); x.globalCompositeOperation = 'source-atop'; const R = mulberry(7); for (let i = 0; i < 22; i++) { x.fillStyle = i % 4 ? '#ffffff' : '#7affea'; x.fillRect(R() * 48 | 0, R() * 48 | 0, 1, 1); } x.restore(); }
  if (m.k === 'crystal') { x.save(); x.globalCompositeOperation = 'source-atop'; sk(x, [[10, 20], [18, 44]], 'rgba(255,255,255,.8)', 1); sk(x, [[26, 10], [34, 40]], 'rgba(255,255,255,.7)', 1); sk(x, [[16, 14], [40, 30]], 'rgba(255,255,255,.5)', .8); x.restore(); }
}
function hsl(h, s, l) { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; }

const SPR = new Map();
// the 48x48 pixel sprite of a critter (o.white: a white silhouette)
function critterSprite(c, o = {}) {
  const key = c.seed + JSON.stringify([c.body, c.eyes, c.mouth, c.horn, c.tail, c.back, c.pat, c.pal, c.el, c.mut, o.white || 0, o.solid || 0]); if (SPR.has(key)) return SPR.get(key);
  const cv = document.createElement('canvas'); cv.width = cv.height = 48; const x = cv.getContext('2d', { willReadFrequently: true });
  const B = BODY[c.body], P = PAL[c.pal], E = ELEM[c.el], M = MUT[c.mut], fy = B.float ? -3 : 0;
  x.save(); x.translate(0, fy);
  BACK[c.back].d(x, B.b, P, E); TAIL[c.tail].d(x, B.l, P, E); if (B.legs) B.legs(x, P);
  const path = new Path2D(); B.path(path);
  const g = x.createLinearGradient(8, 8, 40, 46); g.addColorStop(0, shade(P.a, .28)); g.addColorStop(.5, P.a); g.addColorStop(1, P.b); x.fillStyle = g; x.fill(path);
  x.save(); x.clip(path); PAT[c.pat].d(x, P, E, B); ell(x, 30, 44, 22, 9, 'rgba(10,4,20,.32)'); ell(x, 16, 16, 9, 6, 'rgba(255,255,255,.16)', -.5); x.restore();
  if (B.front) B.front(x, P);
  HORN[c.horn].d(x, B.t, P, E);
  x.restore();
  mutate(x, M, 48, 48);
  x.save(); x.translate(0, fy); EYES[c.eyes].d(x, B.f, E); MOUTH[c.mouth].d(x, B.f, E); x.restore();
  crunch(x, 48, 48);
  if (o.white || o.solid) { x.globalCompositeOperation = 'source-in'; x.fillStyle = o.solid || '#ffffff'; x.fillRect(0, 0, 48, 48); }
  SPR.set(key, cv); return cv;
}
// the critter drawn big with its element aura (a pixel glow), feet at (x, y)
function drawCritter(g, c, X, Y, s, o = {}) {
  const sp = critterSprite(c), E = ELEM[c.el], M = MUT[c.mut], B = BODY[c.body], t = o.t || 0, bob = B.float ? Math.round(Math.sin(t * 3) * 1.5) * s : 0;
  g.save(); g.imageSmoothingEnabled = false; g.translate(X, Y); if (o.flip) g.scale(-1, 1);
  // shadow
  g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 3; i++) g.fillRect((-14 + i * 2) * s, (-1 + i) * s - s, (28 - i * 4) * s, s);
  if (o.aura !== false) { const sil = critterSprite(c, { solid: M.k !== 'none' ? M.c : E.c }); g.globalAlpha = o.auraA || (.28 + c.tier * .05);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-2, 0], [2, 0], [0, -2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) g.drawImage(sil, (-24 + dx) * s, (-46 + dy) * s + bob, 48 * s, 48 * s);
    g.globalAlpha = 1; }
  g.drawImage(sp, -24 * s, -46 * s + bob, 48 * s, 48 * s);
  g.restore();
}
