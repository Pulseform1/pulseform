  /* ---------- the 3D view: three.js, the texture sheet, block meshes, falling pieces, debris, smoke, models, sky and sea ---------- */
  let X = null, ready = false, failed = false, LITE = false;
  const loadScript = u => new Promise((res, rej) => { const s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const isTouch = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const lowEnd = () => isTouch() || /CrOS/.test(navigator.userAgent) || (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 4;
  // very weak machines (two cores, or 2 GB of memory) start on Low
  const veryLow = () => (navigator.hardwareConcurrency || 4) <= 2 || (navigator.deviceMemory || 8) <= 2;
  /* ----- the texture sheet: sixteen 256 px tiles painted by code, one for each material, each tile repeats cleanly ----- */
  // which tile a material shows on its sides, its top and its underside
  // each material's texture tile (sides, top, bottom); the last entry is the runway paint
  const TX = [26, 22, 23, 24, 25, 27, 28, 29], TS = [0, 1, 2, 16, 17, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0].concat(TX, [36, 33, 34, 35, 38, 39, 32, 30, 31]), TT = [0, 1, 2, 3, 4, 18, 19, 19, 8, 20, 10, 20, 12, 13, 14, 21, 0].concat(TX, [32, 33, 37, 35, 38, 29, 32, 30, 31]), TB = [0, 1, 2, 0, 17, 18, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0].concat(TX, [0, 33, 34, 35, 38, 29, 32, 30, 31]);
  function paintTiles() {
    // every tile is 32 x 32 flat squares, eight little cubes to a block (6 cm each), each cube lit on two edges and
    // shaded on the other two so it reads as a solid. Patterns are drawn cube by cube and wrap at the tile's edge.
    const R = mulberry(99), tiles = [], hx = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)], ri = (a, b) => a + ((R() * (b - a + 1)) | 0);
    const j = (c, a) => { const q = typeof c === 'string' ? hx(c) : c, k = 1 + (R() - .5) * 2 * a; return [q[0] * k, q[1] * k, q[2] * k]; }, dk = (c, k) => [c[0] * k, c[1] * k, c[2] * k], pk = a => a[(R() * a.length) | 0], mx2 = (a, b, t) => { const p = typeof a === 'string' ? hx(a) : a, q = typeof b === 'string' ? hx(b) : b; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; };
    const N = 32, tone = (n, a) => Array.from({ length: n }, () => 1 + (R() - .5) * 2 * (a || .12));
    // build(set, get, mul): fill an N x N grid of colours; coordinates wrap
    const grid = build => { const A = new Array(N * N), ix = (x, y) => ((y % N + N) % N) * N + ((x % N + N) % N); build((x, y, c) => { A[ix(x, y)] = c; }, (x, y) => A[ix(x, y)], (x, y, k) => { const q = A[ix(x, y)]; if (q) A[ix(x, y)] = dk(q, k); }); return A; };
    const fill = (set, fn) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) set(x, y, fn(x, y)); };
    const walk = (mul, n, len, k, down) => { for (let i = 0; i < n; i++) { let x = ri(0, N - 1), y = ri(0, N - 1); for (let q = 0; q < len; q++) { mul(x, y, k); if (down) { y++; if (R() < .3) x += R() < .5 ? -1 : 1; } else { const d = ri(0, 3); x += d === 0 ? 1 : d === 1 ? -1 : 0; y += d >= 2 ? 1 : R() < .3 ? 1 : 0; } } } };
    const draw = (A, flat) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = A[y * N + x]; g.fillStyle = `rgb(${cl(q[0], 0, 255) | 0},${cl(q[1], 0, 255) | 0},${cl(q[2], 0, 255) | 0})`; g.fillRect(x * 8, y * 8, 8, 8); }
      if (false) { g.fillStyle = 'rgba(255,255,255,.085)'; for (let k = 0; k < N; k++) { g.fillRect(0, k * 8, 256, 1); g.fillRect(k * 8, 0, 1, 256); } g.fillStyle = 'rgba(0,0,0,.1)'; for (let k = 0; k < N; k++) { g.fillRect(0, k * 8 + 7, 256, 1); g.fillRect(k * 8 + 7, 0, 1, 256); } } return c; };
    const flip = A => { const B = new Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) B[y * N + x] = A[x * N + y]; return B; };
    const dirt = grid((set, get, mul) => { fill(set, () => j(pk(['#7a6044', '#70583e', '#84694a', '#75593f']), .05)); for (let i = 0; i < 16; i++) { const x = ri(0, 31), y = ri(0, 31), c = j(pk(['#9c9486', '#857d70', '#b0a898']), .05); set(x, y, c); if (R() < .5) set(x + 1, y, dk(c, .92)); } for (let i = 0; i < 14; i++) { const x = ri(0, 31), y = ri(0, 31); mul(x, y, .8); mul(x + 1, y, .84); } walk(mul, 3, 6, .86); });
    tiles[0] = draw(dirt);
    tiles[1] = draw(grid((set, get, mul) => { const t = tone(8, .1); fill(set, (x, y) => dk(j('#52565e', .05), t[((y + ((x >> 3) & 1)) >> 2) % 8])); walk(mul, 4, 9, .72); for (let i = 0; i < 20; i++) mul(ri(0, 31), ri(0, 31), 1.16); }));
    tiles[2] = draw(grid((set, get, mul) => { fill(set, (x, y) => dk(j(pk(['#d3c39b', '#ccbb92', '#d9caa4']), .02), (y + [0, 0, 1, 1, 2, 1, 1, 0][x & 7]) % 7 === 0 ? .93 : 1)); for (let i = 0; i < 5; i++) set(ri(0, 31), ri(0, 31), j('#f6efe0', .02)); for (let i = 0; i < 26; i++) mul(ri(0, 31), ri(0, 31), .9); }));
    const grassA = grid((set, get, mul) => { fill(set, () => j(pk(['#5b7a3c', '#547238', '#628142', '#5b7a3c', '#4e6c35']), .035)); for (let i = 0; i < 70; i++) set(ri(0, 31), ri(0, 31), j(pk(['#718f49', '#69884a', '#7d9a52', '#8a8a4e']), .03)); for (let i = 0; i < 46; i++) mul(ri(0, 31), ri(0, 31), .78); for (let i = 0; i < 3; i++) set(ri(0, 31), ri(0, 31), j(pk(['#d9cf7a', '#e6e2d2']), .03)); for (let i = 0; i < 5; i++) { const cx = ri(0, 31), cy = ri(0, 31); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b < 4 + R() * 3) set(cx + a, cy + b, j(pk(['#7d744a', '#7a6044', '#86804f']), .04)); } });
    tiles[3] = draw(grassA);
    tiles[4] = draw(grid((set, get, mul) => { fill(set, () => j(pk(['#3b3d42', '#36383d', '#404247']), .035)); for (let i = 0; i < 90; i++) mul(ri(0, 31), ri(0, 31), pk([1.25, 1.35, 1.18, .8])); walk(mul, 2, 12, .7); }));
    const wood = grid((set, get, mul) => { for (let p = 0; p < 4; p++) { const base = dk(hx('#8f6a43'), 1 + (R() - .5) * .2), st = tone(8, .07), jy = ri(0, 31); for (let x = 0; x < 8; x++) for (let y = 0; y < N; y++) set(p * 8 + x, y, dk(j(base, .02), st[x] * (x === 0 ? .68 : x === 1 ? 1.07 : 1) * (y === jy ? .66 : 1)));
        for (const nx of [2, 6]) { set(p * 8 + nx, jy + 1, j('#4b4d52', .04)); set(p * 8 + nx, jy - 1 + N, j('#4b4d52', .04)); } const kx = p * 8 + ri(2, 5), ky = ri(0, 31); for (let a = -1; a <= 2; a++) for (let b = -1; b <= 2; b++) mul(kx + a, ky + b, a >= 0 && a <= 1 && b >= 0 && b <= 1 ? .58 : .86); } });
    tiles[5] = draw(wood); tiles[18] = draw(flip(wood));
    tiles[6] = draw(grid((set) => { const t = tone(64, .14), burnt = t.map(() => R() < .08); fill(set, (x, y) => { const row = y >> 2, xo = (x + (row % 2) * 4) % N; if (y % 4 === 3 || xo % 8 === 7) return j('#b3a898', .035); const b = (xo >> 3) + (row % 8) * 4; return dk(j(burnt[b] ? '#674038' : '#8a5548', .03), t[b] * (y % 4 === 0 ? 1.06 : y % 4 === 2 ? .93 : 1)); }); }));
    tiles[7] = draw(grid((set, get, mul) => { fill(set, (x, y) => dk(j('#9d9c98', .022), x % 16 === 0 || y % 16 === 0 ? .8 : x % 16 === 1 || y % 16 === 1 ? 1.04 : 1)); for (const px of [0, 16]) for (const py of [0, 16]) for (const [a, b] of [[3, 3], [13, 3], [3, 13], [13, 13]]) { mul(px + a, py + b, .62); mul(px + a, py + b + 1, 1.1); }
      for (let i = 0; i < 7; i++) { const x = ri(0, 31), y0 = pk([1, 17]), len = ri(4, 10); for (let q = 0; q < len; q++) mul(x, y0 + q, .9 + q * .008); } for (let i = 0; i < 40; i++) mul(ri(0, 31), ri(0, 31), pk([.92, 1.06])); }));
    tiles[19] = draw(grid((set, get, mul) => { fill(set, (x, y) => dk(j(pk(['#a3a29e', '#9a9995', '#abaaa6', '#92918d']), .035), x % 16 === 0 || y % 16 === 0 ? .88 : 1)); for (let i = 0; i < 60; i++) mul(ri(0, 31), ri(0, 31), pk([.8, 1.14])); }));
    tiles[8] = draw(grid((set) => { fill(set, (x, y) => { const a = x % 16, b = y % 16; if (a === 0 || b === 0) return j('#2c3940', .03); if (a === 1 || b === 1 || a === 15 || b === 15) return j('#4a5d66', .03); const d = a + b; return d >= 9 && d <= 11 ? j('#c9dde4', .01) : d === 14 || d === 20 ? j('#b4cdd6', .01) : mx2('#9fc0cc', '#6f97a8', b / 16 + (R() - .5) * .04); }); }), true);
    const metal = grid((set, get, mul) => { fill(set, (x, y) => dk(j('#8f9aa3', .022), [1.08, 1, .87, .98][x % 4] * (y % 16 === 0 ? .72 : y % 16 === 1 ? 1.08 : 1))); for (let x = 2; x < N; x += 4) for (const y of [0, 16]) set(x, y, j('#5f6d79', .04)); for (let i = 0; i < 7; i++) { const x = ri(0, 31), y0 = pk([1, 17]), len = ri(3, 8); for (let q = 0; q < len; q++) set(x, y0 + q, mx2(get(x, y0 + q), '#8a5230', .55 - q * .05)); } });
    tiles[9] = draw(metal);
    tiles[20] = draw(grid((set, get, mul) => { fill(set, (x, y) => dk(j('#8c979f', .025), x % 16 === 0 || y % 16 === 0 ? .74 : x % 16 === 1 || y % 16 === 1 ? 1.07 : 1)); for (let k = 2; k < N; k += 4) for (const e of [1, 17]) { mul(k, e, .7); mul(e, k, .7); } for (let i = 0; i < 6; i++) { const x = ri(0, 31), y = ri(0, 31); for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) set(x + a, y + b, mx2(get(x + a, y + b), '#8a5230', .4)); } }));
    tiles[10] = draw(grid((set, get, mul) => { fill(set, (x, y) => dk(j('#4a525d', .035), x % 16 === 0 || y % 16 === 0 ? .7 : x % 16 === 1 || y % 16 === 1 ? 1.14 : 1)); for (let k = 3; k < N; k += 4) for (const e of [2, 14, 18, 30]) { set(k, e, j('#8996a8', .03)); set(e, k, j('#8996a8', .03)); } for (let i = 0; i < 9; i++) { let x = ri(0, 31), y = ri(0, 31); const len = ri(3, 6); for (let q = 0; q < len; q++) mul(x + q, y + (q >> 1), 1.2); } for (let i = 0; i < 26; i++) mul(ri(0, 31), ri(0, 31), .86); }));
    tiles[11] = draw(grid((set, get, mul) => { fill(set, (x, y) => y >= 12 && y <= 19 ? (y === 12 || y === 19 ? j('#2a2a2e', .03) : ((x + y) >> 2) % 2 ? j('#f2c12e', .025) : j('#232327', .03)) : dk(j('#b8402b', .028), [1.08, 1, .86, .98][x % 4] * (y % 16 === 0 ? .74 : 1))); for (let i = 0; i < 5; i++) { const x = ri(0, 31), y0 = pk([1, 20]), len = ri(3, 7); for (let q = 0; q < len; q++) mul(x, y0 + q, .8); } }));
    tiles[12] = draw(grid((set, get, mul) => { fill(set, () => j('#d9d0bd', .02)); for (let i = 0; i < 7; i++) { const cx = ri(0, 31), cy = ri(0, 31), k = pk([.94, 1.04, .96]); for (let a = -3; a <= 3; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b * 2 < 9 + R() * 3) mul(cx + a, cy + b, k); } walk(mul, 2, 9, .8, true); for (let x = 0; x < N; x++) if (R() < .5) mul(x, 0, .93); }));
    tiles[13] = draw(grid((set) => { const t = tone(64, .11); fill(set, (x, y) => { const row = y >> 2, xo = (x + (row % 2) * 2) % N, b = (xo >> 2) + (row % 8) * 8, r = y % 4; return dk(j('#a85a3c', .02), t[b] * (r === 0 ? 1.12 : r === 3 ? .7 : r === 2 ? .92 : 1) * (xo % 4 === 3 ? .82 : xo % 4 === 0 ? 1.05 : 1)); }); }));
    tiles[14] = draw(grid((set, get, mul) => { fill(set, () => j(pk(['#2f5a2a', '#2a5226', '#35622e']), .045)); for (let i = 0; i < 110; i++) { const x = ri(0, 31), y = ri(0, 31), c = j(pk(['#3c6a2f', '#4a7a38', '#588a42', '#42723a']), .045); set(x, y, c); set(x + 1, y, dk(c, .94)); if (R() < .6) set(x, y + 1, dk(c, .88)); } for (let i = 0; i < 14; i++) set(ri(0, 31), ri(0, 31), j(pk(['#8a9a4a', '#9aa652']), .04)); for (let i = 0; i < 40; i++) mul(ri(0, 31), ri(0, 31), .7); }));
    const cont = grid((set, get, mul) => { fill(set, (x, y) => y >= 13 && y <= 16 ? j('#d6d9da', .015) : dk(j('#3b6a9a', .022), [1.1, 1, .85, .97][x % 4] * (y === 0 || y === 31 ? .7 : y === 1 ? 1.1 : 1))); for (let i = 0; i < 6; i++) { const x = ri(0, 31), y0 = ri(2, 28), len = ri(2, 6); for (let q = 0; q < len; q++) set(x, y0 + q, mx2(get(x, y0 + q), '#7a4a2a', .5)); } for (let i = 0; i < 14; i++) mul(ri(0, 31), ri(0, 31), 1.16); });
    tiles[15] = draw(cont); tiles[21] = draw(grid((set) => { fill(set, (x, y) => dk(j('#3b6a9a', .025), [1.1, 1, .85, .98][y % 4] * (x % 16 === 0 ? .74 : 1))); }));
    tiles[16] = draw(grid((set) => { const lip = Array.from({ length: N }, () => ri(1, 4)); fill(set, (x, y) => { const r = y % 8; return r < lip[x] ? dk(grassA[y * N + x], r === lip[x] - 1 ? .82 : 1) : dk(dirt[y * N + x], r === lip[x] ? .8 : 1); }); }));
    tiles[17] = draw(grid((set, get, mul) => { fill(set, (x, y) => { const r = y % 8; return r < 2 ? j('#3f434b', .05) : r < 4 ? j(pk(['#6b6a66', '#7b7a75', '#5d5c58']), .06) : dk(dirt[y * N + x], .92); }); }));
    // painted metal in plain colours (cars, bins, barrels), rubber, a lit lamp, rust, dark wood
    const paint = (c, wear) => draw(grid((set, get, mul) => { fill(set, () => j(c, .022)); for (let i = 0; i < wear; i++) { const x = ri(0, 31), y = ri(0, 31); set(x, y, mx2(get(x, y), pk(['#6b4a35', '#3a3a3c', '#c9c5bb']), .45)); if (R() < .5) mul(x + 1, y, .9); } walk(mul, 2, 5, 1.12); }));
    tiles[22] = paint('#a33a2c', 26); tiles[23] = paint('#c9a23a', 26); tiles[24] = paint('#d8d6cf', 30); tiles[25] = paint('#4d6b4a', 30); tiles[26] = paint('#26282b', 14); tiles[27] = draw(grid(set => fill(set, () => j('#fff0b8', .01))));
    tiles[28] = draw(grid((set, get, mul) => { fill(set, () => j(pk(['#7a4f35', '#6c4630', '#87583a', '#5e4a3c']), .05)); for (let i = 0; i < 60; i++) set(ri(0, 31), ri(0, 31), j(pk(['#9a6238', '#4a4440', '#8f9aa3']), .05)); walk(mul, 4, 6, .8, true); }));
    tiles[29] = draw(grid((set, get, mul) => { for (let p = 0; p < 4; p++) { const base = dk(hx('#5d4630'), 1 + (R() - .5) * .2), st = tone(8, .07); for (let x = 0; x < 8; x++) for (let y = 0; y < N; y++) set(p * 8 + x, y, dk(j(base, .02), st[x] * (x === 0 ? .7 : 1))); } }));
    // snow, ice, sandstone, pine, red planks, logs
    tiles[32] = draw(grid((set, get, mul) => { fill(set, () => j(pk(['#e8eef3', '#e2e9ef', '#edf2f6']), .015)); for (let i = 0; i < 6; i++) { const cx = ri(0, 31), cy = ri(0, 31); for (let a = -3; a <= 3; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b * 2 < 9) mul(cx + a, cy + b, .95); } for (let i = 0; i < 14; i++) set(ri(0, 31), ri(0, 31), j('#ffffff', .01)); for (let i = 0; i < 30; i++) set(ri(0, 31), ri(0, 31), j('#d3dde8', .02)); }));
    tiles[33] = draw(grid((set, get, mul) => { fill(set, (x, y) => mx2('#c5e6ef', '#9fcfdf', (Math.sin(x * .4 + y * .25) + 1) * .25 + R() * .08)); walk(mul, 5, 12, .82); for (let i = 0; i < 18; i++) set(ri(0, 31), ri(0, 31), j('#eef9fc', .02)); }));
    tiles[34] = draw(grid((set, get, mul) => { const band = Array.from({ length: 12 }, () => pk(['#c48a52', '#b97c46', '#d39a60', '#a96f3e', '#c99058'])); fill(set, (x, y) => j(band[Math.floor((y + (Math.sin(x / 5) * 1.2 | 0) + 32) / 3) % 12], .03)); for (let i = 0; i < 16; i++) { const x = ri(0, 31), y = ri(0, 31); mul(x, y, .7); mul(x + 1, y, .8); } walk(mul, 2, 6, .85, true); }));
    tiles[35] = draw(grid((set, get, mul) => { fill(set, () => j(pk(['#2e5238', '#29492f', '#335a3d']), .04)); for (let i = 0; i < 120; i++) { const x = ri(0, 31), y = ri(0, 31), c = j(pk(['#3f6b47', '#22402a', '#4a7650']), .04); set(x, y, c); set(x, y + 1, dk(c, .9)); } }));
    tiles[36] = draw(grid((set) => { const lip = Array.from({ length: N }, () => ri(5, 7)); fill(set, (x, y) => { const r = y % 8; return r < lip[x] ? j('#e6ecf0', .015) : dk(dirt[y * N + x], r === lip[x] ? .78 : .95); }); }));
    tiles[37] = draw(grid((set, get, mul) => { fill(set, () => j(pk(['#c9925a', '#c28a54', '#cf9a62']), .03)); for (let i = 0; i < 70; i++) set(ri(0, 31), ri(0, 31), j(pk(['#d9b07c', '#a87244']), .04)); }));
    const planks = c => grid((set, get, mul) => { for (let p = 0; p < 4; p++) { const base = dk(hx(c), 1 + (R() - .5) * .18), st = tone(8, .06); for (let x = 0; x < 8; x++) for (let y = 0; y < N; y++) set(x + p * 8, y, dk(j(base, .02), st[x] * (x === 0 ? .7 : x === 1 ? 1.06 : 1))); } for (let i = 0; i < 20; i++) { const x = ri(0, 31), y = ri(0, 31); set(x, y, mx2(get(x, y), '#e6ddd0', .35)); } });
    tiles[38] = draw(planks('#93402f'));
    tiles[39] = draw(grid((set, get, mul) => { fill(set, (x, y) => { const r = y % 4; return dk(j(pk(['#6b4a2e', '#654428', '#72502f']), .03), r === 0 ? .66 : r === 1 ? 1.08 : r === 3 ? .86 : 1); }); for (let i = 0; i < 6; i++) { const x = ri(0, 31), y = ri(0, 7) * 4 + 1; mul(x, y, .65); mul(x + 1, y, .75); mul(x, y + 1, .75); } }));
    // scorched earth at the bottom of a crater: dark soil, grey ash and a few clods of the dirt underneath
    tiles[30] = draw(grid((set, get, mul) => { fill(set, () => j(pk(['#3d342c', '#362e27', '#433930', '#3a3029']), .05)); for (let i = 0; i < 46; i++) set(ri(0, 31), ri(0, 31), j(pk(['#5c5650', '#6a645d', '#4f4943']), .05)); for (let i = 0; i < 10; i++) { const x = ri(0, 31), y = ri(0, 31), c = j('#6e5640', .06); set(x, y, c); set(x + 1, y, dk(c, .85)); } walk(mul, 4, 10, .78); }));
    // runway paint: off-white with a faint grain and a few scuffs
    tiles[31] = draw(grid((set, get, mul) => { fill(set, () => j(pk(['#ecebe4', '#e6e5de', '#f1f0ea', '#e2e1da']), .025)); for (let i = 0; i < 14; i++) mul(ri(0, 31), ri(0, 31), .9); }));
    for (let i = 0; i < 40; i++) if (!tiles[i]) tiles[i] = tiles[7];
    const A = document.createElement('canvas'); A.width = 2048; A.height = 1280; const ag = A.getContext('2d'); ag.imageSmoothingEnabled = false;
    for (let i = 0; i < 40; i++) { const cx = (i % 8) * 256, cy = (i >> 3) * 256; ag.save(); ag.beginPath(); ag.rect(cx, cy, 256, 256); ag.clip(); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) ag.drawImage(tiles[i], cx + 16 + dx * 224, cy + 16 + dy * 224, 224, 224); ag.restore(); }
    return A;
  }
  function canvasTex(w, h, fn, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; t.encoding = THREE.sRGBEncoding; return t; }
  // the block material: one texture sheet for every chunk; the shader picks the tile and repeats it across merged faces
  function blockMat(tex, gl2, glass) {
    const m = glass ? new THREE.MeshPhongMaterial({ map: tex, transparent: true, opacity: .66, depthWrite: false, shininess: 110, specular: '#ffffff' }) : new THREE.MeshLambertMaterial({ map: tex }); m.extensions = { derivatives: true };
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 tile;\nvarying float vTile;\nvarying float vAo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTile = tile.x; vAo = 0.4 + tile.y * 0.2;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTile;\nvarying float vAo;\nfloat h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }').replace('#include <map_fragment>',
        'vec2 tf = fract(vUv); tf.y = 1.0 - tf.y; float tl = floor(vTile + 0.5); vec2 tu = (vec2(mod(tl, 8.0), floor(tl * 0.125)) + 0.0625 + tf * 0.875) * vec2(0.125, 0.2);\n' +
        (gl2 ? 'vec4 texelColor = textureGrad(map, tu, dFdx(vUv) * vec2(0.109375, 0.175), dFdy(vUv) * vec2(0.109375, 0.175));' : 'vec4 texelColor = texture2D(map, tu);') + '\nif (tl < 0.5 || abs(tl - 2.0) < 0.5 || abs(tl - 3.0) < 0.5 || abs(tl - 32.0) < 0.5) { vec2 ru = mat2(0.8, -0.6, 0.6, 0.8) * vUv * 0.61 + 0.37; vec2 tf2 = fract(ru); tf2.y = 1.0 - tf2.y; vec2 tu2 = (vec2(mod(tl, 8.0), floor(tl * 0.125)) + 0.0625 + tf2 * 0.875) * vec2(0.125, 0.2); vec4 t2 = ' + (gl2 ? 'textureGrad(map, tu2, dFdx(ru) * vec2(0.109375, 0.175), dFdy(ru) * vec2(0.109375, 0.175))' : 'texture2D(map, tu2)') + '; float pm = vn(vUv * 0.23 + 3.7); texelColor = mix(texelColor, t2, 0.35 + 0.3 * pm); float pn = vn(vUv * 0.11 + 9.1); texelColor.rgb *= vec3(1.0 + (pn - 0.5) * 0.22, 1.0 + (pn - 0.5) * 0.1, 1.0 - (pn - 0.5) * 0.14); }' + '\ntexelColor = mapTexelToLinear(texelColor); vec2 vc = floor(vUv * 32.0); float hv = fract(sin(dot(vc + tl * 7.0, vec2(12.9898, 78.233))) * 43758.5453); float fw = clamp(1.0 - (abs(dFdx(vUv.x)) + abs(dFdy(vUv.y)) + abs(dFdx(vUv.y)) + abs(dFdy(vUv.x))) * 18.0, 0.0, 1.0);\nfloat wn = vn(vUv * 0.45 + tl * 3.0) * 0.65 + vn(vUv * 1.9 + tl) * 0.35; vec2 cc = fract(vUv * 32.0), ce = min(cc, 1.0 - cc); float bev = smoothstep(0.0, 0.17, min(ce.x, ce.y)); texelColor.rgb *= (1.0 + (hv - 0.5) * 0.035 * fw) * (0.9 + 0.18 * wn) * mix(1.0, 0.965 + 0.035 * bev, fw); if (tl > 26.5 && tl < 27.5) texelColor.rgb *= 2.6; diffuseColor *= texelColor; diffuseColor.rgb *= vAo * vAo * (1.9 - 0.9 * vAo);');
    };
    return m;
  }
  function initGfx() {
    LITE = qMode() !== 'full';
    const glc = document.createElement('canvas'); glc.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;background:#bfe0f2';
    const cv2 = document.getElementById('cv'); cv2.parentNode.insertBefore(glc, cv2);
    const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: !LITE, powerPreference: 'high-performance' }), gl2 = renderer.capabilities.isWebGL2;
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .98;
    const scene = new THREE.Scene(), haze = new THREE.Color('#dcd3c2'); scene.background = haze; scene.fog = new THREE.Fog(haze, 60, 300);
    const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .08, 1400); camera.rotation.order = 'YXZ'; scene.add(camera);
    const hemi = new THREE.HemisphereLight('#b9cdee', '#6e6456', .6); scene.add(hemi);
    const sun = new THREE.DirectionalLight('#ffd9a6', 1.45); sun.position.set(90, 78, 46); scene.add(sun); scene.add(sun.target);
    const atlas = new THREE.CanvasTexture(paintTiles()); atlas.flipY = false; atlas.encoding = THREE.sRGBEncoding; atlas.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); atlas.magFilter = THREE.NearestFilter; if (!gl2) { atlas.generateMipmaps = false; atlas.minFilter = THREE.LinearFilter; }
    X = { renderer, scene, camera, hemi, sun, gl2, atlas, mats: [blockMat(atlas, gl2, false), blockMat(atlas, gl2, true)], chunks: new Map(), bodies: [], flames: [], vm: new Map(), pm: [], rm: new Map(), shake: 0, t: 0, slow: 0, fpsA: 60, pr: 1, beams: [], balls: [], rings: [], marks: [], queue: [] };
    // sky: a gradient dome, a sun and slow clouds
    { const g = new THREE.SphereGeometry(1200, 24, 12), c = [], top = new THREE.Color('#4f7fb8'), mid = new THREE.Color('#aebfd0'), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = cl(p.getY(i) / 1200, 0, 1), col = mid.clone().lerp(top, Math.pow(k, .6)); if (p.getY(i) < 0) col.copy(haze); else col.lerp(new THREE.Color('#f3dcb8'), Math.pow(1 - k, 5)); c.push(col.r, col.g, col.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); X.sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); X.sky.renderOrder = -10; scene.add(X.sky);
      const st = canvasTex(128, 128, (g2) => { const gr = g2.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(.18, 'rgba(255,244,200,.9)'); gr.addColorStop(.4, 'rgba(255,230,160,.25)'); gr.addColorStop(1, 'rgba(255,230,160,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128); });
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, fog: false, depthWrite: false, transparent: true })); sp.scale.set(260, 260, 1); sp.position.set(90, 78, 46).normalize().multiplyScalar(1000); X.sky.add(sp); X.sunSp = sp;
      const ct = canvasTex(32, 16, (g2) => { g2.fillStyle = 'rgba(255,255,255,.92)'; for (let i = 0; i < 9; i++) { const w2 = 4 + ((Math.random() * 9) | 0), h2 = 2 + ((Math.random() * 3) | 0); g2.fillRect(4 + ((Math.random() * (24 - w2)) | 0), 5 + ((Math.random() * 5) | 0), w2, h2); } }); ct.magFilter = THREE.NearestFilter; ct.minFilter = THREE.LinearFilter;
      const cs = canvasTex(256, 128, (g2) => { for (let i = 0; i < 30; i++) { const x = 40 + Math.random() * 176, y = 46 + Math.random() * 40, q = 18 + Math.random() * 32, gr = g2.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, 'rgba(255,246,232,.5)'); gr.addColorStop(1, 'rgba(255,246,232,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 256, 128); } }); X.clouds = new THREE.Group(); for (let i = 0; i < (LITE ? 8 : 16); i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(300, 150), new THREE.MeshBasicMaterial({ map: cs, transparent: true, fog: false, depthWrite: false, opacity: .9 })); m.rotation.x = Math.PI / 2; m.position.set(-800 + Math.random() * 1600, 190 + Math.random() * 70, -800 + Math.random() * 1600); m.scale.setScalar(.8 + Math.random() * 1.4); X.clouds.add(m); } scene.add(X.clouds); }
    // the sea and the reservoir
    { const wt = canvasTex(32, 32, (g, w) => { for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const k = Math.random(); g.fillStyle = k < .05 ? '#5f97ad' : k < .2 ? '#235f78' : k < .6 ? '#28697f' : '#2d7088'; g.fillRect(x, y, 1, 1); } }, [330, 330]); wt.magFilter = THREE.NearestFilter;
      // ripples: a tiling normal map made of crossing waves, scrolled each frame; the sky shows in the water at low angles
      const wn = canvasTex(256, 256, (g) => { const im = g.createImageData(256, 256), H = (x, y) => { const a = TAU / 256; return Math.sin(a * (3 * x + y)) * .5 + Math.sin(a * (-2 * x + 5 * y)) * .35 + Math.sin(a * (7 * x - 4 * y)) * .2 + Math.sin(a * (11 * x + 9 * y)) * .12 + Math.sin(a * (-17 * x + 13 * y)) * .06; };
        for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const nx = (H(x - 1, y) - H(x + 1, y)) * 3, ny = (H(x, y - 1) - H(x, y + 1)) * 3, l = Math.hypot(nx, ny, 1), o = (x + y * 256) * 4; im.data[o] = (nx / l * .5 + .5) * 255; im.data[o + 1] = (ny / l * .5 + .5) * 255; im.data[o + 2] = (1 / l * .5 + .5) * 255; im.data[o + 3] = 255; } g.putImageData(im, 0, 0); }, [140, 140]);
      wn.encoding = THREE.LinearEncoding; X.wn = wn; X.wn2 = wn.clone(); X.wn2.needsUpdate = true; X.wn2.repeat.set(9, 9); X.skyC = { value: new THREE.Color('#aebfd0').convertSRGBToLinear() };
      const waterMat = (map, nmap) => { const m = new THREE.MeshPhongMaterial({ map, normalMap: nmap, normalScale: new THREE.Vector2(.55, .55), transparent: true, opacity: .9, shininess: 140, specular: '#d8e6ee' });
        m.onBeforeCompile = sh => { sh.uniforms.skyC = X.skyC; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 skyC;').replace('#include <tonemapping_fragment>', 'float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0); gl_FragColor.rgb = mix(gl_FragColor.rgb, skyC, fr * 0.75); gl_FragColor.a = mix(gl_FragColor.a, 1.0, fr);\n#include <tonemapping_fragment>'); }; return m; };
      X.waterMat = waterMat;
      X.seaTex = wt; X.sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), waterMat(wt, wn)); X.sea.rotation.x = -Math.PI / 2; X.sea.position.set(NX * BS / 2, SEA, NZ * BS / 2); scene.add(X.sea);
      const rt = wt.clone(); rt.needsUpdate = true; rt.repeat.set(5, 5); X.res = new THREE.Mesh(new THREE.CircleGeometry(1, 28), waterMat(rt, X.wn2)); X.res.rotation.x = -Math.PI / 2; scene.add(X.res); }
    // debris: one instanced mesh of small cubes
    // rubble that stays: debris that comes to rest is often kept here, piling up where things were broken
    { const n = X.rN = LITE ? 400 : 1500, z = new THREE.Matrix4().makeScale(0, 0, 0); X.rub = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), n); X.rub.frustumCulled = false; X.rub.receiveShadow = !LITE; X.rub.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < n; i++) { X.rub.setMatrixAt(i, z); X.rub.setColorAt(i, new THREE.Color('#ffffff')); } X.rA = new Float32Array(n * 5); X.rU = new Uint8Array(n); X.rI = 0; X.rC = 0; scene.add(X.rub); }
    { const n = X.dN = LITE ? 480 : 1500; X.dMat = new Uint8Array(n); X.deb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), n); X.deb.frustumCulled = false; X.deb.instanceMatrix.setUsage(THREE.DynamicDrawUsage); X.dA = new Float32Array(n * 12); X.dC = new Uint8Array(n); X.dI = 0; X.dummy = new THREE.Object3D();
      const z = new THREE.Matrix4().makeScale(0, 0, 0), c = new THREE.Color(1, 1, 1); for (let i = 0; i < n; i++) { X.deb.setMatrixAt(i, z); X.deb.setColorAt(i, c); } scene.add(X.deb); X.dcol = MAT.map(m => m ? new THREE.Color(m.col).convertSRGBToLinear() : null); }
    // smoke, dust, fire and sparks: one cloud of soft points
    { const n = X.pN = LITE ? 520 : 1500, g = new THREE.BufferGeometry(); X.pP = new Float32Array(n * 3); X.pCol = new Float32Array(n * 4); X.pS = new Float32Array(n * 2); X.pD = new Float32Array(n * 10); X.pI = 0;
      g.setAttribute('position', new THREE.BufferAttribute(X.pP, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('col', new THREE.BufferAttribute(X.pCol, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('sz', new THREE.BufferAttribute(X.pS, 2).setUsage(THREE.DynamicDrawUsage));
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { sc: { value: 600 } },
        vertexShader: 'attribute vec4 col; attribute vec2 sz; varying vec4 vC; varying float vA; uniform float sc; void main(){ vC = col; vA = sz.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(420.0, sz.x * sc / max(0.5, -mv.z)); }',
        fragmentShader: 'varying vec4 vC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.2, d) * vC.a; gl_FragColor = vec4(vC.rgb * a, a * (1.0 - vA)); }' });
      X.pts = new THREE.Points(g, mat); X.pts.frustumCulled = false; X.pts.renderOrder = 5; scene.add(X.pts); }
    X.flash = new THREE.PointLight('#ffb060', 0, 60, 1.6); scene.add(X.flash);
    X.gBall = new THREE.SphereGeometry(1, 14, 10); X.glowTex = canvasTex(64, 64, g2 => { const gr = g2.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 64, 64); }); X.gRing = new THREE.RingGeometry(.82, 1, 32); X.gCyl = new THREE.CylinderGeometry(1, 1, 1, 4, 1, true); X.gCyl.rotateX(Math.PI / 2);
    buildModels(); initPost(); X.low = qMode() === 'low'; X.noShadow = qMode() === 'smooth' || X.low; X.noAO = X.low; X.noPost = qMode() !== 'full'; setQuality(); lowWater(); onResize(); addEventListener('resize', onResize);
  }
  function initPost() {
    const mk = (w, h) => { const t = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); t.texture.generateMipmaps = false; return t; };
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(); sc.add(quad);
    const vert = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const bright = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: vert, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D t; uniform vec2 px; varying vec2 vU; void main(){ vec3 c = (texture2D(t, vU + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vU + px * vec2(1.0, -1.0)).rgb + texture2D(t, vU + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vU + px).rgb) * 0.25; float l = dot(c, vec3(0.299, 0.587, 0.114)); gl_FragColor = vec4(c * smoothstep(0.88, 1.0, l), 1.0); }' });
    const blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: vert, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D t; uniform vec2 d; varying vec2 vU; void main(){ vec3 c = texture2D(t, vU).rgb * 0.227; c += (texture2D(t, vU + d * 1.385).rgb + texture2D(t, vU - d * 1.385).rgb) * 0.316; c += (texture2D(t, vU + d * 3.231).rgb + texture2D(t, vU - d * 3.231).rgb) * 0.07; gl_FragColor = vec4(c, 1.0); }' });
    const comp = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, b: { value: null }, time: { value: 0 }, res: { value: new THREE.Vector2() } }, vertexShader: vert, depthTest: false, depthWrite: false,
      fragmentShader: 'uniform sampler2D t; uniform sampler2D b; uniform float time; uniform vec2 res; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\n' +
        'void main(){ vec3 c = texture2D(t, vU).rgb; vec3 bl = texture2D(b, vU).rgb; c += bl * vec3(1.0, 0.86, 0.68) * 0.45; float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, 0.93); c = (c - 0.5) * 1.07 + 0.5; c *= vec3(1.025, 1.0, 0.965); c += vec3(0.012, 0.008, 0.0) * (1.0 - l);\n' +
        'c += (h(floor(vU * res) + fract(time) * 91.0) - 0.5) * 0.035; gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }' });
    X.post = { mk, quad, sc, cam: new THREE.Camera(), bright, blur, comp, w: 0, h: 0 };
  }
  // the scene, drawn to a picture first, then a glow round bright things, a slight grade and film grain on top
  function postRender(cam) {
    const P = X.post, r = X.renderer, v = r.getDrawingBufferSize(X.tv2 || (X.tv2 = new THREE.Vector2())), w = v.x | 0, h = v.y | 0;
    if (P.w !== w || P.h !== h) { for (const k of ['rt', 'a', 'b2']) if (P[k]) P[k].dispose(); P.w = w; P.h = h;
      P.rt = X.gl2 ? new THREE.WebGLMultisampleRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }) : new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); if (X.gl2) P.rt.samples = 4; P.rt.texture.encoding = THREE.sRGBEncoding; P.rt.texture.generateMipmaps = false;
      P.a = P.mk(Math.max(1, w >> 2), Math.max(1, h >> 2)); P.b2 = P.mk(Math.max(1, w >> 2), Math.max(1, h >> 2)); }
    r.setRenderTarget(P.rt); r.render(X.scene, cam);
    P.quad.material = P.bright; P.bright.uniforms.t.value = P.rt.texture; P.bright.uniforms.px.value.set(1 / w, 1 / h); r.setRenderTarget(P.a); r.render(P.sc, P.cam);
    P.quad.material = P.blur; for (let k = 0; k < 2; k++) { P.blur.uniforms.t.value = P.a.texture; P.blur.uniforms.d.value.set((1 + k) * 4 / w, 0); r.setRenderTarget(P.b2); r.render(P.sc, P.cam); P.blur.uniforms.t.value = P.b2.texture; P.blur.uniforms.d.value.set(0, (1 + k) * 4 / h); r.setRenderTarget(P.a); r.render(P.sc, P.cam); }
    P.quad.material = P.comp; P.comp.uniforms.t.value = P.rt.texture; P.comp.uniforms.b.value = P.a.texture; P.comp.uniforms.time.value = X.t; P.comp.uniforms.res.value.set(w, h); r.setRenderTarget(null); r.render(P.sc, P.cam);
  }
  function onResize() { if (!X) return; X.renderer.setPixelRatio(X.pr); X.renderer.setSize(innerWidth, innerHeight, false); X.camera.aspect = innerWidth / innerHeight; X.camera.updateProjectionMatrix(); X.pts.material.uniforms.sc.value = innerHeight * X.pr * .9; }
  // the four settings: Smooth (no shadows), Balanced (shadows redrawn only when needed, no post effects), Full (everything), or Auto
  const qMode = () => SV.lite === 3 ? 'low' : SV.lite === 1 ? 'smooth' : SV.lite === 2 ? 'balanced' : SV.lite === 0 ? 'full' : X && X.autoLow ? 'low' : veryLow() ? 'low' : lowEnd() ? 'balanced' : 'full';
  function applyQ() { const m = qMode(); LITE = m !== 'full'; X.low = m === 'low'; X.noShadow = m === 'smooth' || m === 'low'; X.noPost = m !== 'full'; X.noAO = m === 'low'; setQuality(); lowWater(); for (const k of X.chunks.keys()) dirty.add(k); }
  /* Low: the sea is the biggest thing on screen, and shiny see-through water with a bump texture is costly to draw on
     every pixel of it. On Low it is plain, solid textured water */
  function lowWater() { if (!X || !X.sea) return; if (!X.seaHi) X.seaHi = X.sea.material; if (X.low) { if (!X.seaLo) X.seaLo = new THREE.MeshLambertMaterial({ map: X.seaHi.map, color: '#d6e6ee' }); X.sea.material = X.seaLo; } else X.sea.material = X.seaHi; }
  function setQuality() {
    const dpr = window.devicePixelRatio || 1, m = qMode(); X.prMax = m === 'full' ? Math.min(1.5, dpr) : m === 'balanced' ? Math.min(1, dpr) : m === 'low' ? Math.min(1, dpr) * .62 : Math.min(1, dpr) * .8; X.prMin = Math.min(X.prMax, m === 'low' ? .4 : .55); X.pr = X.prMax; X.fogN = m === 'full' ? 90 : m === 'balanced' ? 55 : m === 'low' ? 32 : 45; X.fogF = m === 'full' ? 380 : m === 'balanced' ? 175 : m === 'low' ? 112 : 145; X.scene.fog.near = X.fogN; X.scene.fog.far = X.fogF * (X.env ? X.env.fogK : 1);
    const sh = !X.noShadow; X.renderer.shadowMap.enabled = sh; X.renderer.shadowMap.type = LITE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; X.renderer.shadowMap.autoUpdate = false; X.sun.castShadow = sh;
    const c = X.sun.shadow.camera, e = LITE ? 62 : 80; c.left = c.bottom = -e; c.right = c.top = e; c.near = 10; c.far = 420; c.updateProjectionMatrix(); const ms = LITE ? 1024 : 2048; if (X.sun.shadow.mapSize.x !== ms) { X.sun.shadow.mapSize.set(ms, ms); if (X.sun.shadow.map) { X.sun.shadow.map.dispose(); X.sun.shadow.map = null; } } X.sun.shadow.bias = -.0005; X.sun.shadow.normalBias = LITE ? .12 : .06; X.shT = 0; X.shKey = '';
    X.hemi.intensity = (LITE ? .62 : .58) * (X.env ? X.env.hk : 1); for (const m of X.mats) m.needsUpdate = true; onResize();
  }
  /* ----- block meshes: each 32-block chunk becomes one mesh, flat neighbours of one material merged into big faces ----- */
  const mask = new Uint16Array(CS * CS), c3 = [0, 0, 0];
  const occ = () => { const x = c3[0], y = c3[1], z = c3[2]; if (x < 0 || z < 0 || x >= NX || z >= NZ || y < 0 || y >= NY) return 0; const m = W[x + NX * (z + NZ * y)]; return m && m !== 8 ? 1 : 0; };
  /* a chunk is built a few slices at a time (a generator that pauses), so one big rebuild never stalls a frame; the old mesh
     stays up until the new one is ready */
  function* meshChunk(key) { let yc = 0;
    const cx = key % CXN, cz = ((key / CXN) | 0) % CZN, cy = (key / (CXN * CZN)) | 0, x0 = cx * CS, y0 = cy * CS, z0 = cz * CS, old = X.chunks.get(key);
    const P = [[], []], Nn = [[], []], U = [[], []], T = [[], []], Ix = [[], []], o0 = [x0, y0, z0], pos = [0, 0, 0];
    // partly broken blocks in or next to this chunk: they are left out of the big faces and drawn small block by small block
    // far away they are drawn as whole blocks (subR); coming closer rebuilds the chunk with its small blocks
    const det = !!SUB.size && cdist(key, X.camera.position) < subR(); if (SUBC.has(key)) X.subLod.set(key, det); else X.subLod.delete(key);
    const PS = det ? SUBC.get(key) : null, hasP = det && (!!PS || [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => { const X2 = cx + a, Y2 = cy + b, Z2 = cz + c; return X2 >= 0 && Y2 >= 0 && Z2 >= 0 && X2 < CXN && Y2 < CYN && Z2 < CZN && SUBC.has(X2 + CXN * (Z2 + CZN * Y2)); }));
    const hasG = !!(X.ghostC && X.ghostC.size) && [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => X.ghostC.has(cx + a + CXN * (cz + c + CZN * (cy + b))));
    let any = false; for (let y = y0; y < y0 + CS && !any; y++) for (let z = z0; z < z0 + CS && !any; z++) { const b = x0 + NX * (z + NZ * y); for (let x = 0; x < CS; x++) if (W[b + x]) { any = true; break; } }
    if (any) for (let d = 0; d < 3; d++) { const u = (d + 1) % 3, v = (d + 2) % 3;
      for (let dir = 1; dir >= -1; dir -= 2) for (let s = 0; s < CS; s++) { let cnt = 0; yield;
        for (let j = 0; j < CS; j++) for (let i = 0; i < CS; i++) { pos[d] = s; pos[u] = i; pos[v] = j; const gx = x0 + pos[0], gy = y0 + pos[1], gz = z0 + pos[2], gi = gx + NX * (gz + NZ * gy); let m = W[gi], vis = 0; if (hasP && m && SUB.has(gi)) m = 0; if (hasG && m && X.ghost.has(gi)) m = 0;
          if (m) { const nx = gx + (d === 0 ? dir : 0), ny = gy + (d === 1 ? dir : 0), nz = gz + (d === 2 ? dir : 0), oob = nx < 0 || nz < 0 || nx >= NX || nz >= NZ || ny < 0; let n = oob ? 1 : ny >= NY ? 0 : W[nx + NX * (nz + NZ * ny)]; if ((hasP || hasG) && n && !oob && ny < NY) { const ni = nx + NX * (nz + NZ * ny); if ((hasP && SUB.has(ni)) || (hasG && X.ghost.has(ni))) n = 0; }
            if ((n === 0 || (n === 8 && m !== 8)) && X.noAO) vis = m | 65280; else if (n === 0 || (n === 8 && m !== 8)) { // the four corners of this face: darker where neighbours crowd in (soft shading in the creases)
              const L = o0[d] + s + dir, gi = o0[u] + i, gj = o0[v] + j; c3[d] = L;
              c3[u] = gi - 1; c3[v] = gj; const l = occ(); c3[u] = gi + 1; const r = occ(); c3[u] = gi; c3[v] = gj - 1; const b = occ(); c3[v] = gj + 1; const t = occ();
              c3[u] = gi - 1; c3[v] = gj - 1; const bl = occ(); c3[u] = gi + 1; const br = occ(); c3[v] = gj + 1; const tr = occ(); c3[u] = gi - 1; const tl = occ();
              const a0 = l && b ? 0 : 3 - (l + b + bl), a1 = r && b ? 0 : 3 - (r + b + br), a2 = r && t ? 0 : 3 - (r + t + tr), a3 = l && t ? 0 : 3 - (l + t + tl);
              vis = m | (a0 | a1 << 2 | a2 << 4 | a3 << 6) << 8; } }
          mask[i + j * CS] = vis; if (vis) cnt++; }
        if (!cnt) continue;
        for (let j = 0; j < CS; j++) for (let i = 0; i < CS;) { const mv = mask[i + j * CS]; if (!mv) { i++; continue; }
          const m = mv & 255, kq = mv >> 8, a0 = kq & 3, a1 = kq >> 2 & 3, a2 = kq >> 4 & 3, a3 = kq >> 6 & 3, uC = a0 === a1 && a3 === a2, vC = a0 === a3 && a1 === a2, uni = uC && vC;
          let w = 1, h = 1; if (uC) while (i + w < CS && mask[i + w + j * CS] === mv) w++; if (uni || (vC && w === 1)) { out: for (; j + h < CS; h++) for (let k = 0; k < w; k++) if (mask[i + k + (j + h) * CS] !== mv) break out; }
          for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) mask[i + a + (j + b) * CS] = 0;
          const g = m === 8 ? 1 : 0, p = P[g], base = p.length / 3, c = [0, 0, 0], ao = [a0, a1, a2, a3]; c[d] = o0[d] + s + (dir > 0 ? 1 : 0); c[u] = o0[u] + i; c[v] = o0[v] + j;
          for (let q = 0; q < 4; q++) { const a = (q === 1 || q === 2) ? w : 0, b = q >= 2 ? h : 0, e = [c[0], c[1], c[2]]; e[u] += a; e[v] += b; p.push(e[0] * BS, e[1] * BS, e[2] * BS); Nn[g].push(d === 0 ? dir : 0, d === 1 ? dir : 0, d === 2 ? dir : 0); const ua = e[u] * .25, va = e[v] * .25; if (d === 2) U[g].push(ua, va); else U[g].push(va, ua); T[g].push(d === 1 ? (dir > 0 ? TT[m] : TB[m]) : TS[m], ao[q]); }
          const fl = a0 + a2 < a1 + a3;
          if (dir > 0) { if (fl) Ix[g].push(base + 1, base + 2, base + 3, base + 1, base + 3, base); else Ix[g].push(base, base + 1, base + 2, base, base + 2, base + 3); } else { if (fl) Ix[g].push(base + 1, base + 3, base + 2, base + 1, base, base + 3); else Ix[g].push(base, base + 2, base + 1, base, base + 3, base + 2); }
          i += w; } } }
    if (any && PS) yield* subMesh(PS, P, Nn, U, T, Ix);
    yield; const tF = X.pf ? performance.now() : 0;
    if (old) { X.scene.remove(old); old.geometry.dispose(); X.chunks.delete(key); }
    const n0 = P[0].length / 3, n1 = P[1].length / 3; if (!n0 && !n1) return;
    const m = new THREE.Mesh(blockGeo(P[0].concat(P[1]), Nn[0].concat(Nn[1]), U[0].concat(U[1]), T[0].concat(T[1]), Ix[0], Ix[1], n0), X.mats); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; X.scene.add(m); X.chunks.set(key, m); X.shDirty = true; if (X.pf) X.pf.fin = Math.max(X.pf.fin || 0, performance.now() - tF);
  }
  // the small blocks of partly broken blocks: a face wherever the small block next to it is gone; crater walls a shade darker
  function* subMesh(PS, P, Nn, U, T, Ix) { let yc = 0;
    const sc = [0, 0, 0], q2 = [0, 0, 0], nb = [0, 0, 0], c = [0, 0, 0], e = [0, 0, 0], pos = [0, 0, 0], F = new Int32Array(162), mk = new Int32Array(9);
    for (const ci of Array.from(PS)) { if (++yc % 48 === 0) yield; const sm = SUB.get(ci), m = W[ci]; if (!m || sm === undefined || (X.ghost && X.ghost.has(ci))) continue; const gy = (ci / NXZ) | 0, rr = ci - gy * NXZ, gz = (rr / NX) | 0, gx = rr - gz * NX, g = m === 8 ? 1 : 0, p = P[g];
      // which faces of which small blocks show, and with what tile
      F.fill(0);
      for (let k = 0; k < 27; k++) { if (!((sm >> k) & 1)) continue; sc[0] = k % 3; sc[1] = (k / 9) | 0; sc[2] = ((k / 3) | 0) % 3;
        for (let d = 0; d < 3; d++) for (let di = 0; di < 2; di++) { const dir = di ? 1 : -1;
          q2[0] = sc[0]; q2[1] = sc[1]; q2[2] = sc[2]; q2[d] += dir; let vis;
          if (q2[d] >= 0 && q2[d] <= 2) vis = !((sm >> (q2[0] + 3 * q2[2] + 9 * q2[1])) & 1);
          else { nb[0] = gx; nb[1] = gy; nb[2] = gz; nb[d] += dir; q2[d] = (q2[d] + 3) % 3;
            if (nb[1] < 0 || nb[0] < 0 || nb[2] < 0 || nb[0] >= NX || nb[2] >= NZ) vis = false; else if (nb[1] >= NY) vis = true;
            else { const nj = nb[0] + NX * (nb[2] + NZ * nb[1]), n = W[nj]; if (!n || (X.ghost && X.ghost.has(nj))) vis = true; else { const ns = SUB.get(nj); vis = ns === undefined ? (n === 8 && m !== 8) : !((ns >> (q2[0] + 3 * q2[2] + 9 * q2[1])) & 1); } } }
          if (!vis) continue; const top = d === 1 && dir > 0, tile = top && sc[1] === 2 ? TT[m] : d === 1 && dir < 0 ? TB[m] : MAT[m].ter ? TB[m] : TS[m];
          F[(d * 2 + di) * 27 + k] = 1 + (tile << 2 | (top ? 3 : 2)); } }
      // join neighbouring faces of the same kind into one, layer by layer, like the big blocks
      for (let d = 0; d < 3; d++) { const u = (d + 1) % 3, v = (d + 2) % 3; for (let di = 0; di < 2; di++) { const dir = di ? 1 : -1, o = (d * 2 + di) * 27;
        for (let sl = 0; sl < 3; sl++) { let cnt = 0; pos[d] = sl; for (let jj = 0; jj < 3; jj++) for (let ii = 0; ii < 3; ii++) { pos[u] = ii; pos[v] = jj; const f = F[o + pos[0] + 3 * pos[2] + 9 * pos[1]]; mk[ii + jj * 3] = f; if (f) cnt++; }
          if (!cnt) continue;
          for (let jj = 0; jj < 3; jj++) for (let ii = 0; ii < 3;) { const f = mk[ii + jj * 3]; if (!f) { ii++; continue; } let w = 1, h = 1; while (ii + w < 3 && mk[ii + w + jj * 3] === f) w++; out: for (; jj + h < 3; h++) for (let q = 0; q < w; q++) if (mk[ii + q + (jj + h) * 3] !== f) break out;
            for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) mk[ii + a + (jj + b) * 3] = 0;
            const tile = (f - 1) >> 2, ao = (f - 1) & 3, base = p.length / 3; c[0] = gx; c[1] = gy; c[2] = gz; c[d] += (sl + (dir > 0 ? 1 : 0)) / 3; c[u] += ii / 3; c[v] += jj / 3;
            for (let q = 0; q < 4; q++) { e[0] = c[0]; e[1] = c[1]; e[2] = c[2]; if (q === 1 || q === 2) e[u] += w / 3; if (q >= 2) e[v] += h / 3; p.push(e[0] * BS, e[1] * BS, e[2] * BS); Nn[g].push(d === 0 ? dir : 0, d === 1 ? dir : 0, d === 2 ? dir : 0); const ua = e[u] * .25, va = e[v] * .25; if (d === 2) U[g].push(ua, va); else U[g].push(va, ua); T[g].push(tile, ao); }
            if (dir > 0) Ix[g].push(base, base + 1, base + 2, base, base + 2, base + 3); else Ix[g].push(base, base + 2, base + 1, base, base + 3, base + 2);
            ii += w; } } } } }
  }
  function blockGeo(P, Nn, U, T, I0, I1, n0) {
    const g = new THREE.BufferGeometry(), nI = I0.length + I1.length, idx = P.length / 3 > 65535 ? new Uint32Array(nI) : new Uint16Array(nI); idx.set(I0); for (let i = 0; i < I1.length; i++) idx[I0.length + i] = I1[i] + n0;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(Nn), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('tile', new THREE.BufferAttribute(new Uint8Array(T), 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1)); if (I0.length) g.addGroup(0, I0.length, 0); if (I1.length) g.addGroup(I0.length, I1.length, 1); g.computeBoundingSphere(); return g;
  }
  function allDirty() { if (X && X.dc) { const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < X.dcN; i++) { X.dc.setMatrixAt(i, z); X.dcCell[i] = -1; } X.dc.instanceMatrix.needsUpdate = true; } for (const m of X.chunks.values()) { X.scene.remove(m); m.geometry.dispose(); } X.chunks.clear(); X.mjob = null; if (X.rU) { for (let j = 0; j < X.rN; j++) if (X.rU[j]) rubGone(j, false); X.rub.instanceMatrix.needsUpdate = true; } if (X.ghost) { X.ghost.clear(); X.ghostC.clear(); } if (X.bre) X.bre.clear(); if (X.parked) X.parked.clear(); for (let k = 0; k < CXN * CYN * CZN; k++) dirty.add(k); for (const b of X.bodies) { X.scene.remove(b.mesh); b.mesh.geometry.dispose(); } X.bodies.length = 0; X.dA.fill(0); X.dC.fill(0); X.pD.fill(0); X.loadN = dirty.size; }
  // rebuild the chunks that changed, nearest first, for a few milliseconds a frame
  // the world is big, so only chunks near the camera get a mesh; far ones are parked and built when you come close
  const cdist = (k, c) => { const cx = k % CXN, cz = ((k / CXN) | 0) % CZN; return Math.hypot((cx + .5) * 16 - c.x, (cz + .5) * 16 - c.z); };
  const loadR = () => X.bigView ? (LITE ? 430 : 620) : X.scene.fog.far > 400 ? 230 : X.scene.fog.far + 24, subR = () => LITE ? 46 : 80;
  function meshWork(ms) {
    const c = X.camera.position, LR = loadR(); if (!X.parked) X.parked = new Set();
    if (X.parked.size && ((X.pkc = (X.pkc || 0) + 1) % 8 === 0 || X.loadN)) for (const k of X.parked) if (cdist(k, c) < LR) { X.parked.delete(k); dirty.add(k); }
    if (!X.subLod) X.subLod = new Map(); if (SUBC.size && (X.lodc = (X.lodc || 0) + 1) % 10 === 0) { const R = subR(); for (const [k, was] of X.subLod) if ((cdist(k, c) < R) !== was && !dirty.has(k) && X.chunks.has(k)) dirty.add(k); }
    if (!dirty.size && !X.mjob) return; for (const k of dirty) if (cdist(k, c) > LR) { dirty.delete(k); X.parked.add(k); const m = X.chunks.get(k); if (m) { X.scene.remove(m); m.geometry.dispose(); X.chunks.delete(k); } }
    if (!dirty.size && !X.mjob) return; const t0 = performance.now(); let arr = null, ai = 0;
    for (;;) { if (X.mjob && dirty.has(X.mjob.key)) X.mjob = null;
      if (!X.mjob) { if (!dirty.size) break;
        if (!arr) { arr = Array.from(dirty); if (arr.length > 1) { const dist = k => { const cx = k % CXN, cz = ((k / CXN) | 0) % CZN, cy = (k / (CXN * CZN)) | 0; return Math.abs((cx + .5) * 16 - c.x) + Math.abs((cz + .5) * 16 - c.z) + Math.abs((cy + .5) * 16 - c.y) * .5; }; arr = arr.map(k => [dist(k), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]); } }
        let k = -1; while (ai < arr.length) { const q = arr[ai++]; if (!dirty.has(q)) continue; dirty.delete(q); if (cdist(q, c) > LR) { X.parked.add(q); const m = X.chunks.get(q); if (m) { X.scene.remove(m); m.geometry.dispose(); X.chunks.delete(q); } continue; } k = q; break; }
        if (k < 0) break; X.mjob = { key: k, g: meshChunk(k) }; }
      { const a = performance.now(); if (X.mjob.g.next().done) X.mjob = null; const d = performance.now() - a; X.mst = X.mst ? X.mst * .8 + d * .2 : d; }
      // stop when the next step would likely run past this frame's budget (a step is never cut short, so look ahead)
      const used = performance.now() - t0; if (used > ms || used + (X.mst || 0) > ms) break; }
  }
  /* ----- debris and particles ----- */
  function debris(x, y, z, vx, vy, vz, size, mat, life) { if (X.low && (X.dc2 = (X.dc2 || 0) + 1) & 1) return; const i = X.dI; X.dI = (i + 1) % X.dN; const A = X.dA, o = i * 12; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = vx; A[o + 4] = vy; A[o + 5] = vz; A[o + 6] = size; A[o + 7] = life || (LITE ? 6 : 10) + Math.random() * 6; A[o + 8] = Math.random() * 6; A[o + 9] = Math.random() * 6; A[o + 10] = (Math.random() - .5) * 14; A[o + 11] = 0; X.dC[i] = 1; X.dMat[i] = mat; const dc = X.dcolT || (X.dcolT = new THREE.Color()); dc.copy(X.dcol[mat] || X.dcol[7]).multiplyScalar(.82 + Math.random() * .3); X.deb.setColorAt(i, dc); X.dcolDirty = true; }
  function toRubble(i) { const A = X.dA, o = i * 12, j = X.rI, D = X.dummy, c = X.rcol || (X.rcol = new THREE.Color()); X.rI = (j + 1) % X.rN; D.position.set(A[o], A[o + 1] - A[o + 6] * .2, A[o + 2]); D.rotation.set(A[o + 8], A[o + 9], 0); D.scale.setScalar(A[o + 6]); D.updateMatrix(); X.rub.setMatrixAt(j, D.matrix);
    X.deb.getColorAt(i, c); X.rub.setColorAt(j, c); const R = X.rA; R[j * 5] = A[o]; R[j * 5 + 1] = A[o + 1]; R[j * 5 + 2] = A[o + 2]; R[j * 5 + 3] = A[o + 6]; R[j * 5 + 4] = X.dMat[i]; X.rU[j] = 1; X.rubD = 1; }
  function rubGone(j, fly, cx, cy, cz, f) { const R = X.rA; X.rU[j] = 0; X.rub.setMatrixAt(j, X.zm || (X.zm = new THREE.Matrix4().makeScale(0, 0, 0))); X.rubD = 1; if (!fly) return; const dx = R[j * 5] - cx, dz = R[j * 5 + 2] - cz, l = Math.hypot(dx, dz) || 1; debris(R[j * 5], R[j * 5 + 1] + .1, R[j * 5 + 2], dx / l * f + rs(1.5), 2 + Math.random() * f * .5, dz / l * f + rs(1.5), R[j * 5 + 3], R[j * 5 + 4]); }
  // a blast (or a vehicle smashing through) throws the rubble near it about again
  FX.rubBlast = (x, y, z, r) => { if (!X || !X.rU) return; const R = X.rA, r2 = r * r; for (let j = 0; j < X.rN; j++) { if (!X.rU[j]) continue; const dx = R[j * 5] - x, dy = R[j * 5 + 1] - y, dz = R[j * 5 + 2] - z; if (dx * dx + dy * dy + dz * dz < r2) rubGone(j, true, x, y, z, 3 + r * 1.2); } };
  // rubble whose ground was blown away falls again; a few are checked each frame
  function rubCheck() { if (!X.rU) return; for (let n = 0; n < 24; n++) { const j = X.rC; X.rC = (j + 1) % X.rN; if (!X.rU[j]) continue; const R = X.rA; if (!solidAt(R[j * 5], R[j * 5 + 1] - R[j * 5 + 3] * .7 - .05, R[j * 5 + 2])) rubGone(j, true, R[j * 5], R[j * 5 + 1] + 1, R[j * 5 + 2], .5); }
    if (X.rubD) { X.rubD = 0; X.rub.instanceMatrix.needsUpdate = true; if (X.rub.instanceColor) X.rub.instanceColor.needsUpdate = true; } }
  function stepDebris(dt) {
    rubCheck(); const A = X.dA, C = X.dC, D = X.dummy; let any = false;
    for (let i = 0; i < X.dN; i++) { if (!C[i]) continue; const o = i * 12; any = true; A[o + 7] -= dt;
      if (A[o + 7] <= 0) { C[i] = 0; D.scale.setScalar(0); D.updateMatrix(); X.deb.setMatrixAt(i, D.matrix); continue; }
      if (C[i] === 1) { A[o + 4] -= 16 * dt; const nx = A[o] + A[o + 3] * dt, ny = A[o + 1] + A[o + 4] * dt, nz = A[o + 2] + A[o + 5] * dt;
        if (solidAt(nx, ny - A[o + 6] * .4, nz)) { if (!solidAt(A[o], ny - A[o + 6] * .4, A[o + 2])) { A[o + 3] *= -.35; A[o + 5] *= -.35; } else { A[o + 4] = -A[o + 4] * .32; A[o + 3] *= .62; A[o + 5] *= .62; A[o + 10] *= .5; if (Math.abs(A[o + 4]) < 1 && Math.abs(A[o + 3]) + Math.abs(A[o + 5]) < 1) { C[i] = 2; A[o + 11] = .5 + Math.random() * .5; if (A[o + 6] > .07 && A[o + 1] > SEA && Math.random() < (LITE ? .4 : .6)) { toRubble(i); C[i] = 0; D.scale.setScalar(0); D.updateMatrix(); X.deb.setMatrixAt(i, D.matrix); continue; } } } }
        else { A[o] = nx; A[o + 1] = ny; A[o + 2] = nz; if (ny < SEA - .3) { A[o + 3] *= .9; A[o + 5] *= .9; A[o + 4] = Math.max(A[o + 4], -1.5); if (A[o + 7] > 1.2) A[o + 7] = 1.2; } }
        A[o + 8] += A[o + 10] * dt; A[o + 9] += A[o + 10] * .7 * dt; }
      else { A[o + 11] -= dt; if (A[o + 11] <= 0) { A[o + 11] = .6; if (!solidAt(A[o], A[o + 1] - A[o + 6] * .7, A[o + 2])) C[i] = 1; } if (A[o + 7] > .8) continue; }
      D.position.set(A[o], A[o + 1], A[o + 2]); D.rotation.set(A[o + 8], A[o + 9], 0); D.scale.setScalar(A[o + 6] * Math.min(1, A[o + 7] / .8)); D.updateMatrix(); X.deb.setMatrixAt(i, D.matrix); }
    if (any) X.deb.instanceMatrix.needsUpdate = true; if (X.dcolDirty && X.deb.instanceColor) { X.deb.instanceColor.needsUpdate = true; X.dcolDirty = false; }
  }
  // kinds: 0 smoke, 1 dust, 2 fire, 3 spark, 4 spray (water), 5 dark smoke
  const PK = [[1, 1, 1, .85, 0, .1, .1, 6, -.5, 1.5], [.56, .55, .54, .5, 0, 1.1, 3.8, 2.8, 1.5, .6], [.74, .69, .6, .45, 0, .9, 3.2, 2, .4, 1.2], [1, .58, .18, .9, 1, .5, 2.2, .5, 2.2, 1], [1, .85, .4, 1, 1, .12, .1, .7, -9, .4], [.9, .96, 1, .6, 0, .4, 1.6, 1, -7, .5], [.17, .16, .16, .62, 0, 1.3, 4.6, 3.6, 2, .5], [.93, .93, .9, .42, 0, .7, 3.2, 2.4, 1.7, .6]];
  // (kind -1 is a snowflake: PK is shifted by one so it sits at index 0)
  function puff(k, x, y, z, vx, vy, vz, sc) { if (X.low && (X.pc = (X.pc || 0) + 1) & 1) return; const K2 = PK[k + 1], i = X.pI; X.pI = (i + 1) % X.pN; const D = X.pD, o = i * 10, s = sc || 1; X.pP[i * 3] = x; X.pP[i * 3 + 1] = y; X.pP[i * 3 + 2] = z; D[o] = vx; D[o + 1] = vy; D[o + 2] = vz; D[o + 3] = 0; D[o + 4] = K2[7] * (.7 + Math.random() * .6); D[o + 5] = K2[5] * s; D[o + 6] = K2[6] * s; D[o + 7] = K2[3]; D[o + 8] = K2[8]; D[o + 9] = K2[9];
    const sh = .85 + Math.random() * .3; X.pCol[i * 4] = K2[0] * sh; X.pCol[i * 4 + 1] = K2[1] * sh; X.pCol[i * 4 + 2] = K2[2] * sh; X.pS[i * 2 + 1] = K2[4]; }
  function stepParts(dt) { const D = X.pD, P = X.pP, C = X.pCol, S = X.pS;
    for (let i = 0; i < X.pN; i++) { const o = i * 10; if (D[o + 4] <= 0) continue; D[o + 3] += dt; const k = D[o + 3] / D[o + 4]; if (k >= 1) { D[o + 4] = 0; C[i * 4 + 3] = 0; S[i * 2] = 0; continue; }
      const dr = Math.max(0, 1 - D[o + 9] * 2 * dt); D[o] *= dr; D[o + 2] *= dr; D[o + 1] = D[o + 1] * dr + D[o + 8] * dt * (D[o + 8] < 0 ? 1 : .5); P[i * 3] += D[o] * dt; P[i * 3 + 1] += D[o + 1] * dt; P[i * 3 + 2] += D[o + 2] * dt;
      S[i * 2] = D[o + 5] + (D[o + 6] - D[o + 5]) * Math.sqrt(k); C[i * 4 + 3] = D[o + 7] * (k < .1 ? k / .1 : 1 - (k - .1) / .9); }
    X.pts.geometry.attributes.position.needsUpdate = X.pts.geometry.attributes.col.needsUpdate = X.pts.geometry.attributes.sz.needsUpdate = true; }
  const rs = a => (Math.random() - .5) * 2 * a;
  /* ----- pieces that come away: a mesh of the loose blocks that falls, tumbles and bursts into rubble ----- */
  function shatterCells(cells, mats, n, x, y, z, q, vx, vy, vz, w, budget) {
    const v = new THREE.Vector3(), step = Math.max(1, Math.floor(n / budget)), big = n > 600 ? 1.5 : 1;
    for (let k = (Math.random() * step) | 0; k < n; k += step) { const i = cells[k], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0, cx = r - cz * NX; v.set((cx + .5) * BS - x, (cy + .5) * BS - y, (cz + .5) * BS - z); const lx = v.x, ly = v.y, lz = v.z; if (q) v.applyQuaternion(q);
      const wx = w ? w.y * v.z - w.z * v.y : 0, wy = w ? w.z * v.x - w.x * v.z : 0, wz = w ? w.x * v.y - w.y * v.x : 0; debris(q ? q._ox + v.x : x + lx, q ? q._oy + v.y : y + ly, q ? q._oz + v.z : z + lz, vx + wx + rs(2.2), vy + wy + Math.random() * 2.5, vz + wz + rs(2.2), BS * (.35 + Math.random() * .5) * big, mats[k]); }
  }
  // the mesh of a loose piece from its blocks (the ones still there when alive is given), centred on (cx, cy, cz);
  // also where its faces start per block (for crushing it from the bottom) and the points it touches the ground with
  function bodyGeo(cells, mats, alive, cx, cyy, czz, lo) {
    const n = cells.length, set = new Set(); for (let k = 0; k < n; k++) if (!alive || alive[k]) set.add(cells[k]);
    const P = [], Nn = [], U = [], T = [], Ix = [], pts = [], fs = new Uint32Array(n + 1), F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], OFF = [1, -1, NXZ, -NXZ, NX, -NX], every = Math.max(1, (n / 110) | 0); let rad = 0;
    for (let k = 0; k < n; k++) { fs[k] = Ix.length; if (alive && !alive[k]) continue; const i = cells[k], y = (i / NXZ) | 0, r = i - y * NXZ, z = (r / NX) | 0, x = r - z * NX, m = mats[k], lx = x * BS - cx, ly = y * BS - cyy, lz = z * BS - czz; let open = 0;
      for (let f = 0; f < 6; f++) { if (set.has(i + OFF[f])) continue; open++; const base = P.length / 3, d = f >> 1, dir = F[f][d], u = (d + 1) % 3, v = (d + 2) % 3, c = [x, y, z]; if (dir > 0) c[d]++;
        for (let q = 0; q < 4; q++) { const e2 = [c[0], c[1], c[2]]; if (q === 1 || q === 2) e2[u]++; if (q >= 2) e2[v]++; P.push(e2[0] * BS - cx, e2[1] * BS - cyy, e2[2] * BS - czz); Nn.push(F[f][0], F[f][1], F[f][2]); const ua = e2[u] * .25, va = e2[v] * .25; if (d === 2) U.push(ua, va); else U.push(va, ua); T.push(d === 1 ? (dir > 0 ? TT[m] : TB[m]) : TS[m], 3); }
        if (dir > 0) Ix.push(base, base + 1, base + 2, base, base + 2, base + 3); else Ix.push(base, base + 2, base + 1, base, base + 3, base + 2); }
      const d2 = lx * lx + ly * ly + lz * lz; if (d2 > rad) rad = d2; if (open >= 2 && (k % every === 0 || (y === lo && k % 3 === 0))) pts.push(lx + .25, ly + .25, lz + .25); }
    fs[n] = Ix.length; const geo = blockGeo(P, Nn, U, T, Ix, [], P.length / 3); geo.clearGroups(); return { geo, fs, pts, rad: Math.sqrt(rad) };
  }
  function spawnBody(isl, e, bid) {
    const n = isl.cells.length; let sx = 0, sy = 0, sz = 0, lo = 1e9;
    for (let k = 0; k < n; k++) { const i = isl.cells[k], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0; sx += r - cz * NX; sy += cy; sz += cz; if (cy < lo) lo = cy; }
    const cx = (sx / n + .5) * BS, cyy = (sy / n + .5) * BS, czz = (sz / n + .5) * BS, bx = e[0] === 'c' ? (e[1] + e[4]) / 2 : e[1], bz = e[0] === 'c' ? (e[3] + e[6]) / 2 : e[3];
    let dx = cx - bx, dz = czz - bz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    if (n < 10 || n > 26000 || X.bodies.filter(q => !q.still).length >= (LITE ? 12 : 28)) { shatterCells(isl.cells, isl.mats, n, cx, cyy, czz, null, dx * 2, 1.5, dz * 2, null, n < 10 ? n : LITE ? 50 : 130); if (n > 200) for (let k = 0; k < 14; k++) puff(1, cx + rs(3), cyy + rs(3), czz + rs(3), rs(2), 1, rs(2), 2); return; }
    // lowest blocks first, so the bottom of the piece can be crushed away by drawing less of it
    const ord = new Uint32Array(n); for (let k = 0; k < n; k++) ord[k] = k; ord.sort((a, q) => isl.cells[a] - isl.cells[q]);
    const cells = new Int32Array(n), mats = new Uint8Array(n); for (let k = 0; k < n; k++) { cells[k] = isl.cells[ord[k]]; mats[k] = isl.mats[ord[k]]; }
    const tall = (cyy - lo * BS), tip = cl(.5 / (1 + tall * .12), .05, .5);
    makeBody(cells, mats, cx, cyy, czz, lo, [cx, cyy, czz], null, [dx * (.6 + rs(.3)), 0, dz * (.6 + rs(.3))], new THREE.Vector3(dz * tip + rs(.05), rs(.06), -dx * tip + rs(.05)), bid, X.bpid || 0);
  }
  function makeBody(cells, mats, cx, cyy, czz, lo, pos, q, vel, w, bid, pid) { const n = cells.length;
    const BG = bodyGeo(cells, mats, null, cx, cyy, czz, lo), mesh = new THREE.Mesh(BG.geo, X.mats[0]); mesh.castShadow = !LITE; mesh.position.set(pos[0], pos[1], pos[2]); if (q) mesh.quaternion.copy(q); X.scene.add(mesh);
    const b = { mesh, cells, mats, n, fs: BG.fs, ci: 0, lo: lo * BS - cyy, cx, cy: cyy, cz: czz, x: pos[0], y: pos[1], z: pos[2], q: mesh.quaternion, vx: vel[0], vy: vel[1], vz: vel[2], w, pts: BG.pts, t: 0, rest: 0, rad: BG.rad, air: 0, dp: (LITE ? 130 : 420) / n, snd: 0, ed: 0, pid, bid, wait: 0 }; X.bodies.push(b); return b;
  }
  /* a big piece landing hard breaks apart along its material: wood and glass into several pieces, brick and concrete into a
     few big chunks; steel bends rather than breaks. Each piece keeps its share of the speed and spin and is thrown outward */
  const SPLITB = 1073741824;
  function splitBody(b) {
    const live = []; for (let k = b.ci; k < b.n; k++) live.push(k); if (live.length < 80) return false;
    let weak = 0, steel = 0; for (const k of live) { const M = MAT[b.mats[k]]; if (M.weak) weak++; if (M.n === 'steel') steel++; } if (steel > live.length * .5) return false;
    const np = Math.min(5, 2 + Math.round(weak / live.length * 2) + (live.length > 3000 ? 1 : 0)), P3 = k => { const i = b.cells[k], y = (i / NXZ) | 0, r = i - y * NXZ, z = (r / NX) | 0; return [r - z * NX, y, z]; };
    const seeds = []; for (let q = 0; q < np; q++) seeds.push(P3(live[(Math.random() * live.length) | 0])); const grp = seeds.map(() => []);
    for (const k of live) { const p = P3(k); let bi = 0, bd = 1e9; for (let q = 0; q < np; q++) { const d = (p[0] - seeds[q][0]) ** 2 + (p[1] - seeds[q][1]) ** 2 * 1.4 + (p[2] - seeds[q][2]) ** 2; if (d < bd) { bd = d; bi = q; } } grp[bi].push(k); }
    b.gone = 1; X.scene.remove(b.mesh); b.mesh.geometry.dispose(); const v = new THREE.Vector3();
    grp.forEach((g, gi) => { if (!g.length) return;
      if (g.length < 12) { for (const k of g.slice(0, 8)) { const p = P3(k); v.set((p[0] + .5) * BS - b.cx, (p[1] + .5) * BS - b.cy, (p[2] + .5) * BS - b.cz).applyQuaternion(b.q); debris(b.x + v.x, b.y + v.y, b.z + v.z, b.vx + rs(3), 1 + Math.random() * 3, b.vz + rs(3), BS * (.4 + Math.random() * .5), b.mats[k]); } return; }
      g.sort((a, q) => b.cells[a] - b.cells[q]); const n = g.length, cells = new Int32Array(n), mats = new Uint8Array(n); let sx = 0, sy = 0, sz = 0, lo = 1e9;
      for (let t = 0; t < n; t++) { cells[t] = b.cells[g[t]]; mats[t] = b.mats[g[t]]; const p = P3(g[t]); sx += p[0]; sy += p[1]; sz += p[2]; if (p[1] < lo) lo = p[1]; }
      const cx = (sx / n + .5) * BS, cyy = (sy / n + .5) * BS, czz = (sz / n + .5) * BS; v.set(cx - b.cx, cyy - b.cy, czz - b.cz).applyQuaternion(b.q); const ol = v.length() || 1, push = 1.5 + Math.random() * 2.5;
      const c = makeBody(cells, mats, cx, cyy, czz, lo, [b.x + v.x, b.y + v.y, b.z + v.z], b.q, [b.vx * .8 + v.x / ol * push, Math.abs(b.vy) * .2 + 1 + Math.random() * 2, b.vz * .8 + v.z / ol * push], b.w.clone().multiplyScalar(.7).add(new THREE.Vector3(rs(1.2), rs(.8), rs(1.2))), SPLITB + b.bid * 8 + gi + 1, b.pid);
      c.split = 1; c.t = b.t; });
    for (let k = 0; k < (LITE ? 4 : 10); k++) puff(1, b.x + rs(b.rad * .5), b.y + rs(.5), b.z + rs(b.rad * .5), rs(3), 1 + Math.random() * 2, rs(3), 1.6 + Math.min(1.5, b.n / 3000)); boomSnd(cl(b.n / 6000, .1, .5), true);
    return true;
  }
  /* ----- pieces at rest keep the angle they landed at. The grid under them holds plain blocks (written by the 'p' edit), so
     people and vehicles stand on them and blasts find them, but those blocks are not drawn ('ghosts'): the tilted piece is
     drawn instead. Breaking a ghost block takes away the piece's blocks that sat in it ----- */
  function ghostAdd(i, b) { if (!X.ghost) { X.ghost = new Map(); X.ghostC = new Map(); } X.ghost.set(i, b); const y = (i / NXZ) | 0, r = i - y * NXZ, z = (r / NX) | 0, x = r - z * NX, k = ckOf(x, y, z); X.ghostC.set(k, (X.ghostC.get(k) || 0) + 1); markDirty(x, y, z); }
  function ghostDel(i) { if (!X.ghost || !X.ghost.delete(i)) return; const y = (i / NXZ) | 0, r = i - y * NXZ, z = (r / NX) | 0, x = r - z * NX, k = ckOf(x, y, z), c = (X.ghostC.get(k) || 1) - 1; if (c) X.ghostC.set(k, c); else X.ghostC.delete(k); markDirty(x, y, z); }
  function stillBody(b, e) {
    if (!b.still) { b.still = 1; b.settle = 1; b.stillT = X.t; const P = e[4]; if (Array.isArray(P) && P.length === 7 && P.every(Number.isFinite)) { b.x = P[0]; b.y = P[1]; b.z = P[2]; b.q.set(P[3], P[4], P[5], P[6]).normalize(); b.mesh.position.set(b.x, b.y, b.z); }
      b.alive = new Uint8Array(b.n); for (let k = b.ci; k < b.n; k++) b.alive[k] = 1; b.gmap = new Map(); b.gc = []; const v = X.tv || (X.tv = new THREE.Vector3());
      for (let k = b.ci; k < b.n; k++) { const i = b.cells[k], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0; v.set((r - cz * NX + .5) * BS - b.cx, (cy + .5) * BS - b.cy, (cz + .5) * BS - b.cz).applyQuaternion(b.q);
        const x = Math.floor((b.x + v.x) / BS), y = Math.floor((b.y + v.y) / BS), z = Math.floor((b.z + v.z) / BS); if (x < 0 || z < 0 || x >= NX || z >= NZ || y < 0 || y >= NY) continue; const j = x + NX * (z + NZ * y); let L = b.gmap.get(j); if (!L) b.gmap.set(j, L = []); L.push(k); }
      if (b.ci) (X.bre || (X.bre = new Set())).add(b); }
    for (const j of e[2]) if (W[j] && b.gmap.has(j) && !(X.ghost && X.ghost.has(j))) { ghostAdd(j, b); b.gc.push(j); }
    // too many pieces lying about: the oldest one far from the camera turns into plain blocks
    const st = X.bodies.filter(q => q.still && !q.gone); if (st.length > (LITE ? 14 : 34)) { const c = X.camera.position; st.sort((a, q) => (a.stillT - q.stillT) - (Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z)) * .02); unstill(st[0]); }
  }
  function unstill(b) { for (const j of b.gc) ghostDel(j); b.gc = []; b.gone = 1; X.scene.remove(b.mesh); b.mesh.geometry.dispose(); }
  // after any edit: ghost blocks that went take their piece's blocks with them
  function ghostHits(out) { if (!X.ghost || !X.ghost.size) return; const chk = i => { const b = X.ghost.get(i); if (!b) return; ghostDel(i); const L = b.gmap && b.gmap.get(i); if (L) for (const k of L) b.alive[k] = 0; (X.bre || (X.bre = new Set())).add(b); };
    for (const i of out.cells) chk(i); for (const isl of out.isl) for (const i of isl.cells) chk(i); for (let k = 0; k < out.chips.length; k += 3) chk(out.chips[k]); }
  // pieces that lost blocks are re-meshed, a few milliseconds a frame
  function bodyRemesh(ms) { if (!X.bre || !X.bre.size) return; const t0 = performance.now();
    for (const b of X.bre) { X.bre.delete(b); if (b.gone) continue; let any = 0; for (let k = 0; k < b.n; k++) if (b.alive[k]) { any = 1; break; } if (!any) { unstill(b); continue; }
      const g = bodyGeo(b.cells, b.mats, b.alive, b.cx, b.cy, b.cz, 0).geo; b.mesh.geometry.dispose(); b.mesh.geometry = g; if (performance.now() - t0 > ms) break; } }
  // falling pieces caught by a blast are flung and spun, the small ones harder
  function bodyPush(x, y, z, r) { const RR = r * 2.2; for (const b of X.bodies) { if (b.still || b.gone || b.settle) continue; const dx = b.x - x, dy = b.y - y, dz = b.z - z, d = Math.hypot(dx, dy, dz); if (d > RR + b.rad) continue;
      const k = Math.pow(Math.max(0, 1 - Math.max(0, d - b.rad * .5) / RR), 1.5), dv = r * 11 * k / Math.sqrt(b.n - b.ci + 1), l = d || 1; b.vx += dx / l * dv; b.vy += Math.max(.3, dy / l + .4) * dv; b.vz += dz / l * dv; b.w.x += rs(dv * .3); b.w.y += rs(dv * .2); b.w.z += rs(dv * .3); } }
  function stepBodies(dt) {
    if (!X.bodies.length || dt <= 0) return; const v = X.tv || (X.tv = new THREE.Vector3()), dq = X.dq || (X.dq = new THREE.Quaternion()), cam = X.camera.position;
    for (let bi = 0; bi < X.bodies.length; bi++) { const b = X.bodies[bi]; if (b.settle || b.gone || b.still) continue; b.t += dt;
      // a piece coming down upright and fast is crushed from its bottom (below); otherwise it is a rigid body like any other
      { const upY0 = 1 - 2 * (b.q.x * b.q.x + b.q.z * b.q.z), sp0 = Math.hypot(b.vx, b.vy, b.vz); if (!(sp0 > 5 && b.t < 12 && b.ci < b.n * .33 && upY0 > .8)) { b.snd -= dt; b.ed -= dt; rbPiece(b, dt); if (b.splitNow) { b.splitNow = 0; if (splitBody(b)) continue; } b.mesh.position.set(b.x, b.y, b.z); continue; } }
      b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.snd -= dt; b.ed -= dt;
      const wl = b.w.length(); if (wl > 1e-4) { dq.setFromAxisAngle(v.copy(b.w).multiplyScalar(1 / wl), wl * dt); b.q.premultiply(dq); b.q.normalize(); }
      let cn = 0, ax = 0, ay = 0, az = 0, top = -1e9; const pts = b.pts;
      for (let k = 0; k < pts.length; k += 3) { if (pts[k + 1] < -1e8) continue; v.set(pts[k], pts[k + 1], pts[k + 2]).applyQuaternion(b.q); const wx = b.x + v.x, wy = b.y + v.y, wz = b.z + v.z; if (solidAt(wx, wy, wz) || wy < SEA - 1) { cn++; ax += v.x; ay += v.y; az += v.z; if (pts[k + 1] > top) top = pts[k + 1]; } }
      if (cn) { const sp = Math.hypot(b.vx, b.vy, b.vz) + wl * b.rad * .5; ax /= cn; ay /= cn; az /= cn; b.air = 0;
        if (sp > 7.5 && !b.split && b.n - b.ci >= 80 && (!G || !online || isAuth())) { b.split = 1; if (splitBody(b)) continue; }
        const k = 5.5 * dt / (1 + b.rad * .22); b.w.x += -az * k; b.w.z += ax * k; b.w.multiplyScalar(1 - 1.2 * dt);
        const upY = 1 - 2 * (b.q.x * b.q.x + b.q.z * b.q.z);
        // only a piece coming down roughly upright is crushed from its bottom; one on its side just lands
        if (sp > 5 && b.t < 12 && b.ci < b.n * .33 && upY > .8) {
          // coming down hard: the part that has reached the ground is crushed to rubble, the rest keeps coming
          const cut = top + .3, c0 = b.ci, cmax = Math.floor(b.n * .4); while (b.ci < cmax && (((b.cells[b.ci] / NXZ) | 0) * BS - b.cy) < cut) { if (Math.random() < b.dp) { const i = b.cells[b.ci], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0; v.set((r - cz * NX + .5) * BS - b.cx, (cy + .5) * BS - b.cy, (cz + .5) * BS - b.cz).applyQuaternion(b.q); const out = Math.hypot(v.x, v.z) || 1; debris(b.x + v.x, b.y + v.y + .4, b.z + v.z, b.vx + v.x / out * (2 + Math.random() * 5), 1 + Math.random() * 4, b.vz + v.z / out * (2 + Math.random() * 5), BS * (.8 + Math.random() * 1.3), b.mats[b.ci]); } b.ci++; }
          for (let q = 0; q < pts.length; q += 3) if (pts[q + 1] < cut) pts[q + 1] = -1e9;
          if (b.ci > c0) { b.mesh.geometry.setDrawRange(b.fs[b.ci], b.fs[b.n] - b.fs[b.ci]); const nd = Math.min(LITE ? 2 : 5, 1 + ((b.ci - c0) / 60) | 0); for (let q = 0; q < nd; q++) { const a = Math.random() * TAU, rr2 = b.rad * .35 * Math.random(); puff(q % 2, b.x + ax + Math.cos(a) * rr2, b.y + ay + .5, b.z + az + Math.sin(a) * rr2, Math.cos(a) * (3 + Math.random() * 5), .6 + Math.random() * 2, Math.sin(a) * (3 + Math.random() * 5), 1.8 + Math.min(1.6, b.n / 4000)); }
            const dist = Math.hypot(b.x - cam.x, b.z - cam.z); X.shake = Math.max(X.shake, cl(b.n / 6000, .08, .7) * cl(1 - dist / 140, 0, 1)); if (b.snd <= 0) { b.snd = .22; boomSnd(cl(b.n / 6000, .12, .7) * cl(1 - dist / 220, 0, 1), true); } }
          if (b.ed <= 0 && b.n > 120 && G && isAuth()) { b.ed = .2; hostEdit(['s', q2(b.x + ax), q2(b.y + ay - .4), q2(b.z + az), q2(cl(b.rad * .24, 1.3, 3.2)), 2], b.pid); }
          b.vy = Math.max(b.vy * (1 - 2.5 * dt), -9); b.vx *= 1 - 1.5 * dt; b.vz *= 1 - 1.5 * dt; }
        else { b.y += Math.min(.12, .5 * dt + .02); if (b.vy < 0) b.vy *= -.12; b.vx *= .9; b.vz *= .9; if (sp < 2.5) b.w.multiplyScalar(Math.max(0, 1 - 3.5 * dt)); b.vx += ax * -.6 * dt; b.vz += az * -.6 * dt; b.rest = sp < 2 ? b.rest + dt : Math.max(0, b.rest - dt * 2); if (b.rest > .45 || b.t >= 9) b.settle = 1; } }
      else { b.air += dt; if (b.t > 14) b.settle = 1; if (b.y < -30 || (b.air > 1.5 && b.y < SEA - 6)) b.dead = 1; }
      b.mesh.position.set(b.x, b.y, b.z); }
    for (const b of X.bodies) if (b.dead && !b.gone) { const left = b.n - b.ci; b.q._ox = b.x; b.q._oy = b.y; b.q._oz = b.z; if (left > 0) shatterCells(b.cells.subarray(b.ci), b.mats.subarray(b.ci), left, b.cx, b.cy, b.cz, b.q, b.vx * .6, Math.abs(b.vy) * .25, b.vz * .6, b.w, Math.min(left, LITE ? 60 : 180));
      const dn = Math.min(LITE ? 10 : 30, 4 + (left / 80) | 0); for (let k = 0; k < dn; k++) puff(k % 3 ? 1 : 0, b.x + rs(b.rad * .5), Math.max(SEA, b.y + rs(b.rad * .3)), b.z + rs(b.rad * .5), rs(4), .5 + Math.random() * 2, rs(4), 1.6 + Math.min(2.2, b.n / 2500));
      X.scene.remove(b.mesh); b.mesh.geometry.dispose(); b.gone = 1; }
    // settled pieces become blocks in the world. The host decides (so every screen gets the same rubble); the others hold the piece still until told, and give up after 8 s
    for (const b of X.bodies) if (b.settle && !b.gone && !b.dead && !b.still && !b.sent) { if (!G || isAuth()) settleBody(b); else if ((b.wait += dt) > 8) b.dead = 1; }
    for (const b of X.bodies) if (b.dead && !b.gone) { X.scene.remove(b.mesh); b.mesh.geometry.dispose(); b.gone = 1; }
    X.bodies = X.bodies.filter(b => !b.gone);
  }
  // a falling piece as a rigid body: it lands on a corner and tips, slides, rolls, and what it lands on hard breaks
  function rbPiece(b, dt) {
    const B = b.rb || (b.rb = (() => { let hx = 0, hy = 0, hz = 0; const p = b.pts; for (let k = 0; k < p.length; k += 3) { if (p[k + 1] < -1e8) continue; hx = Math.max(hx, Math.abs(p[k])); hy = Math.max(hy, Math.abs(p[k + 1])); hz = Math.max(hz, Math.abs(p[k + 2])); } return { ii: rbBoxI(Math.max(.3, hx), Math.max(.3, hy), Math.max(.3, hz)), mu: .65, e: .15, rest: 0 }; })());
    B.p = [b.x, b.y, b.z]; B.v = [b.vx, b.vy, b.vz]; B.w = [b.w.x, b.w.y, b.w.z]; B.q = [b.q.x, b.q.y, b.q.z, b.q.w]; let hard = 0, hp = null;
    const n = rbStep(B, b.pts, dt, (P, nn, sn) => { if (sn > hard) { hard = sn; hp = P; } }, 13);
    b.x = B.p[0]; b.y = B.p[1]; b.z = B.p[2]; b.vx = B.v[0]; b.vy = B.v[1]; b.vz = B.v[2]; b.w.set(B.w[0], B.w[1], B.w[2]); b.q.set(B.q[0], B.q[1], B.q[2], B.q[3]);
    if (n) { b.air = 0;
      if (hard > 7.5 && !b.split && b.n - b.ci >= 80 && (!G || !online || isAuth())) { b.split = 1; b.splitNow = 1; }
      if (hard > 6 && b.ed <= 0 && b.n > 120 && G && isAuth()) { b.ed = .2; hostEdit(['s', q2(hp[0]), q2(hp[1] - .3), q2(hp[2]), q2(cl(b.rad * .2, 1, 2.6)), 2], b.pid); }
      if (hard > 4 && b.snd <= 0) { b.snd = .25; const dist = Math.hypot(b.x - X.camera.position.x, b.z - X.camera.position.z); boomSnd(cl(b.n / 8000, .08, .5) * cl(1 - dist / 200, 0, 1), true); for (let q = 0; q < (LITE ? 2 : 5); q++) puff(1, hp[0] + rs(b.rad * .3), hp[1] + .3, hp[2] + rs(b.rad * .3), rs(3), .5 + Math.random() * 1.5, rs(3), 1.2 + Math.min(1.4, b.n / 3000)); }
      if (B.rest > .45 || b.t >= 9) b.settle = 1; }
    else { b.air += dt; if (b.t > 14) b.settle = 1; if (b.y < -30 || (b.air > 1.5 && b.y < SEA - 6)) b.dead = 1; } }
  // where each block of a settled piece now sits: its old centre, turned and moved with the piece, rounded to the grid
  function settleBody(b) {
    const v = X.tv || (X.tv = new THREE.Vector3()), seen = new Set(), C = [], M = [];
    for (let k = b.ci; k < b.n; k++) { const i = b.cells[k], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0; v.set((r - cz * NX + .5) * BS - b.cx, (cy + .5) * BS - b.cy, (cz + .5) * BS - b.cz).applyQuaternion(b.q);
      const x = Math.floor((b.x + v.x) / BS), y = Math.floor((b.y + v.y) / BS), z = Math.floor((b.z + v.z) / BS); if (x < 0 || z < 0 || x >= NX || z >= NZ || y < 1 || y >= NY) continue; const j = x + NX * (z + NZ * y); if (seen.has(j) || W[j]) continue; seen.add(j); C.push(j); M.push(b.mats[k]); }
    b.sent = 1; if (!C.length) { b.gone = 1; X.scene.remove(b.mesh); b.mesh.geometry.dispose(); return; }
    // the pose it came to rest in goes with the blocks, so every screen shows the piece lying the same way
    const pose = [b.x, b.y, b.z, b.q.x, b.q.y, b.q.z, b.q.w].map(n => Math.round(n * 1e4) / 1e4);
    for (let s = 0; s < C.length; s += 6000) { const e = ['p', b.bid, C.slice(s, s + 6000), M.slice(s, s + 6000), pose]; if (G) hostEdit(e, b.pid); else { applyEdit(e); stillBody(b, e); } }
    const dist = Math.hypot(b.x - X.camera.position.x, b.z - X.camera.position.z); for (let k = 0; k < Math.min(LITE ? 6 : 16, 3 + C.length / 200); k++) puff(1, b.x + rs(b.rad * .6), b.y + rs(b.rad * .3), b.z + rs(b.rad * .6), rs(2.5), .5 + Math.random(), rs(2.5), 1.4 + Math.min(1.6, C.length / 3000)); if (dist < 120) X.shake = Math.max(X.shake, .12);
  }
  // bullet holes: small dark chips exactly where shots land; they go when their block goes
  function decal(h) {
    if (!X.dc) { const n = X.dcN = LITE ? 220 : 600; X.dc = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#17130f', transparent: true, opacity: .82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), n); X.dc.frustumCulled = false; X.dcCell = new Int32Array(n).fill(-1); X.dcI = 0; const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) X.dc.setMatrixAt(i, z); X.scene.add(X.dc); }
    const i = X.dcI; X.dcI = (i + 1) % X.dcN; const D = X.dummy, s = .07 + Math.random() * .09; D.position.set(h.px + h.nx * .006, h.py + h.ny * .006, h.pz + h.nz * .006); D.lookAt(D.position.x + h.nx, D.position.y + h.ny, D.position.z + h.nz); D.rotateZ(Math.random() * 3); D.scale.set(s, s * (.7 + Math.random() * .5), 1); D.updateMatrix(); X.dc.setMatrixAt(i, D.matrix); X.dc.instanceMatrix.needsUpdate = true; X.dcCell[i] = h.x + NX * (h.z + NZ * h.y);
  }
  function decalCheck() { const z = X.dz || (X.dz = new THREE.Matrix4().makeScale(0, 0, 0)); let ch = false; for (let i = 0; i < X.dcN; i++) { const c = X.dcCell[i]; if (c >= 0 && !W[c]) { X.dcCell[i] = -1; X.dc.setMatrixAt(i, z); ch = true; } } if (ch) X.dc.instanceMatrix.needsUpdate = true; }
  /* ----- effects the sim asks for ----- */
  function boomSnd(v, low) { if (v < .02 || !K.ac || K.save.mute || K.bot) return; const ac = K.ac, t = ac.currentTime, d = low ? 1.5 : 1.1, n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(low ? 500 : 1500, t); f.frequency.exponentialRampToValueAtTime(90, t + d); a.gain.value = v * .9; s.buffer = b; s.connect(f).connect(a).connect(K.master); s.start();
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(low ? 70 : 95, t); o.frequency.exponentialRampToValueAtTime(28, t + .5); g.gain.setValueAtTime(v * .8, t); g.gain.exponentialRampToValueAtTime(.001, t + .55); o.connect(g).connect(K.master); o.start(t); o.stop(t + .6); }
  function fxBall(x, y, z, r, col, life) { let m = X.balls.find(b => b.t <= 0); if (!m) { if (X.balls.length > 10) return; m = { mesh: new THREE.Sprite(new THREE.SpriteMaterial({ map: X.glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })), t: 0 }; X.scene.add(m.mesh); X.balls.push(m); } m.mesh.material.color.set(col); m.mesh.position.set(x, y, z); m.r = r; m.t = m.max = life; m.mesh.visible = true; }
  function fxRing(x, y, z, r) { let m = X.rings.find(b => b.t <= 0); if (!m) { if (X.rings.length > 6) return; m = { mesh: new THREE.Mesh(X.gRing, new THREE.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })), t: 0 }; m.mesh.rotation.x = -Math.PI / 2; X.scene.add(m.mesh); X.rings.push(m); } m.mesh.position.set(x, y, z); m.r = r; m.t = m.max = .45; m.mesh.visible = true; }
  // an explosion in stages: a white-hot flash, a fireball that rolls up into dark smoke, burning streamers flung out
  // trailing smoke, a ground ring of dust, a few late pops, sparks and embers, and a column of smoke that hangs about
  FX.boom = (x, y, z, r, own) => { if (!X) return; if (r > 5) r = 5 + (r - 5) * .55; const c = X.camera.position, dist = Math.hypot(x - c.x, y - c.y, z - c.z), near = cl(1 - dist / (40 + r * 22), 0, 1), q = LITE ? .5 : 1, gy = topAt(x, z, y + 1), low = y < gy + r;
    fxBall(x, y, z, r * .55, '#fff6dc', .12); fxBall(x, y, z, r * 1.3, '#ff6a12', .42); fxBall(x, y + r * .15, z, r * .85, '#ffd24a', .26); if (r >= 2.5) fxBall(x, y, z, r * 1.9, '#ffb070', .1);
    if (low) fxRing(x, gy + .15, z, r * 2.1);
    X.flash.position.set(x, y + 1, z); X.flash.intensity = 4 + r * 1.4; X.flash.distance = 24 + r * 14; X.flashT = .35;
    // the rolling fireball
    for (let i = 0; i < 16 * q * r / 3; i++) { const a = Math.random() * TAU, b = Math.random() * .9, sp = r * (1 + Math.random() * 1.6); puff(2, x + rs(r * .4), y + rs(r * .3), z + rs(r * .4), Math.cos(a) * Math.cos(b) * sp, Math.sin(b) * sp * .8 + r * .6, Math.sin(a) * Math.cos(b) * sp, r / 2.2 * (.7 + Math.random() * .6)); }
    // smoke that billows out of it
    for (let i = 0; i < 12 * q * r / 3; i++) puff(i % 3 ? 5 : 0, x + rs(r * .6), y + rs(r * .4), z + rs(r * .6), rs(r * 1.6), 1 + Math.random() * r * 1.2, rs(r * 1.6), r / 2.1);
    // sparks and glowing bits
    for (let i = 0; i < 18 * q; i++) puff(3, x, y, z, rs(r * 8), Math.random() * r * 7, rs(r * 8), .8 + Math.random() * .6);
    // a dust ring along the ground
    if (low) for (let i = 0; i < 12 * q; i++) { const a = i / (12 * q) * TAU; puff(1, x + Math.cos(a) * r * .6, gy + .2, z + Math.sin(a) * r * .6, Math.cos(a) * r * 3.4, .5, Math.sin(a) * r * 3.4, r / 2.2); }
    // burning streamers flung out of the blast, each trailing smoke
    if (!X.str) X.str = []; const ns = Math.min(7, Math.round((r >= 3 ? 5 : 2) * q)); for (let i = 0; i < ns && X.str.length < 24; i++) { const a = Math.random() * TAU, el = .5 + Math.random() * .9, sp = 9 + r * 2.4 + Math.random() * 6; X.str.push({ x, y, z, vx: Math.cos(a) * Math.cos(el) * sp, vy: Math.sin(el) * sp, vz: Math.sin(a) * Math.cos(el) * sp, t: .7 + Math.random() * .6, s: r / 4 }); }
    // late pops round the edge, and the smoke column that rises after
    if (!X.later) X.later = []; if (r >= 2.5) for (let i = 0; i < (r >= 4 ? 4 : 2); i++) { const ox = rs(r * 1.1), oy = Math.random() * r * .6, oz = rs(r * 1.1); X.later.push({ t: .06 + Math.random() * .22, f: () => { fxBall(x + ox, y + oy, z + oz, r * .45, '#ff8a2a', .22); for (let k = 0; k < 5 * q; k++) puff(2, x + ox, y + oy, z + oz, rs(r), Math.random() * r, rs(r), r / 3.2); } }); }
    for (let i = 0; i < (r >= 4 ? 4 : 2); i++) X.later.push({ t: .25 + i * .22, f: () => { for (let k = 0; k < 4 * q; k++) puff(5, x + rs(r * .5), y + r * .4 + i * r * .35, z + rs(r * .5), rs(.8), 2.5 + Math.random() * 2, rs(.8), r / 1.8 * (1 + i * .25)); } });
    X.shake = Math.max(X.shake, near * (.3 + r * .19)); boomSnd(cl(1.1 - dist / (90 + r * 30), 0, 1) * cl(r / 4, .4, 1.2), r > 4.5); };
  FX.edit = (e, out, pid) => { if (!X) return; const t = e[0];
    if (t === 's' && e[5] === 3) { X.flames.push({ x: e[1], y: e[2], z: e[3], t: 2.6 }); if (X.flames.length > 24) X.flames.shift(); }
    if (t === 's') { if (!e[5] && pid !== myId) FX.boom(e[1], e[2], e[3], e[4]); if (!e[5] || e[5] === 2) { FX.rubBlast(e[1], e[2], e[3], e[4] * 1.4); bodyPush(e[1], e[2], e[3], e[4]); } const R = out.rem, n = R.length / 2, want = Math.min(n, LITE ? 34 : Math.round(40 + e[4] * 16)), step = Math.max(1, (n / want) | 0);
      for (let k = (Math.random() * step) | 0; k < n; k += step) { const i = R[k * 2], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0, cx = r - cz * NX, px = (cx + .5) * BS, py = (cy + .5) * BS, pz = (cz + .5) * BS; let dx = px - e[1], dy = py - e[2], dz = pz - e[3]; const l = Math.hypot(dx, dy, dz) || 1, sp = (e[5] ? 3 : 5 + Math.random() * e[4] * 3.2) / l; debris(px, py, pz, dx * sp + rs(1.5), dy * sp + 2 + Math.random() * 4, dz * sp + rs(1.5), BS * (.14 + Math.random() * Math.random() * .62), R[k * 2 + 1]); }
      // the crater's rim: small chips flung from the blocks it only bit into
      { const C = out.chips, nc = C.length / 3, w2 = Math.min(nc, LITE ? 10 : Math.round(16 + e[4] * 6)), st = Math.max(1, (nc / Math.max(1, w2)) | 0); for (let k = 0; k < nc; k += st) { const i = C[k * 3], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0, cx = r - cz * NX, px = (cx + .5) * BS, py = (cy + .5) * BS, pz = (cz + .5) * BS, dx = px - e[1], dy = py - e[2], dz = pz - e[3], l = Math.hypot(dx, dy, dz) || 1, sp = (3 + Math.random() * e[4] * 2.5) / l; debris(px, py, pz, dx * sp + rs(1), dy * sp + 2 + Math.random() * 3, dz * sp + rs(1), BS / 3 * (.5 + Math.random() * .6), C[k * 3 + 1]); } }
      if (e[5] && out.n) { for (let k = 0; k < 5; k++) puff(1, e[1] + rs(1.2), e[2] + rs(1), e[3] + rs(1.2), rs(2), 1, rs(2), 1.3); X.shake = Math.max(X.shake, .12); } }
    // a vehicle crashing through: what it broke is thrown ahead of it, with dust where it went in
    else if (t === 'v') { FX.rubBlast(e[1] + e[4] * e[8] * .5, (e[2] + e[7]) / 2, e[3] + e[5] * e[8] * .5, e[6] + 1); const R = out.rem, n = R.length / 2, want = Math.min(n, LITE ? 10 : 28), st = Math.max(1, (n / Math.max(1, want)) | 0), sp = Math.min(14, 3 + Math.sqrt(e[9]) * .35); let gl = 0;
      for (let k = 0; k < n; k += st) { const i = R[k * 2], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0, cx = r - cz * NX; if (MAT[R[k * 2 + 1]].glass) gl = 1; debris((cx + .5) * BS, (cy + .5) * BS, (cz + .5) * BS, e[4] * sp * (.5 + Math.random()) + rs(2), 1 + Math.random() * 3.5, e[5] * sp * (.5 + Math.random()) + rs(2), BS * .4 * (.4 + Math.random() * .8), R[k * 2 + 1]); }
      const C = out.chips; for (let k = 0; k < Math.min(C.length / 3, LITE ? 4 : 10); k++) { const i = C[k * 3], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0, cx = r - cz * NX; debris((cx + .5) * BS, (cy + .5) * BS, (cz + .5) * BS, e[4] * sp * .6 + rs(1.5), 1 + Math.random() * 2, e[5] * sp * .6 + rs(1.5), BS / 3 * (.5 + Math.random() * .5), C[k * 3 + 1]); }
      if (out.n) { for (let k = 0; k < (LITE ? 2 : 4); k++) puff(1, e[1] + e[4] * .5 + rs(e[6] * .7), (e[2] + e[7]) / 2 + rs(.5), e[3] + e[5] * .5 + rs(e[6] * .7), e[4] * 2 + rs(1.5), .8, e[5] * 2 + rs(1.5), 1.2); if (gl) FX.snd('glass'); } }
    else if (t === 'c') { if (pid !== myId && e[7] >= 1.2) FX.beam([e[1], e[2], e[3]], [e[4], e[5], e[6]], e[7] > 2 ? 2 : 1, .5); const R = out.rem, n = R.length / 2, want = Math.min(n, LITE ? 10 : e[7] > 1 ? 60 : 8), step = Math.max(1, (n / Math.max(1, want)) | 0);
      for (let k = 0; k < n; k += step) { const i = R[k * 2], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0, cx = r - cz * NX; debris((cx + .5) * BS, (cy + .5) * BS, (cz + .5) * BS, rs(3), 1 + Math.random() * 4, rs(3), BS * .55 * (.4 + Math.random() * .7), R[k * 2 + 1]); if (k % (step * 3) === 0) puff(e[7] > 1 ? 2 : 3, (cx + .5) * BS, (cy + .5) * BS, (cz + .5) * BS, rs(2), 2, rs(2), 1); } }
    else if (t === 'b' && !out.rem.length && out.chips.length) { const i = out.chips[0], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0, cx = r - cz * NX; for (let k = 0; k < Math.min(4, out.chips[2]); k++) debris((cx + .5) * BS + rs(.2), (cy + .5) * BS + rs(.2), (cz + .5) * BS + rs(.2), rs(2.5), 1 + Math.random() * 3, rs(2.5), BS / 3 * (.5 + Math.random() * .5), out.chips[1], 3); puff(1, (cx + .5) * BS, (cy + .5) * BS, (cz + .5) * BS, 0, .5, 0, .5); }
    else if (out.rem.length) { const i = out.rem[0], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0, cx = r - cz * NX; for (let k = 0; k < 3; k++) debris((cx + .5) * BS, (cy + .5) * BS, (cz + .5) * BS, rs(2.5), 1 + Math.random() * 3, rs(2.5), BS * (.3 + Math.random() * .4), out.rem[1], 3); puff(1, (cx + .5) * BS, (cy + .5) * BS, (cz + .5) * BS, 0, .5, 0, .8); if (MAT[out.rem[1]].glass) FX.snd('glass'); }
    X.bpid = pid; out.isl.forEach((isl, k) => spawnBody(isl, e, G ? G.eseq * 64 + k : 0));
    if (t === 'p') { const b = X.bodies.find(q => q.bid === e[1] && !q.gone);
      if (b && Array.isArray(e[4])) stillBody(b, e); else if (b) { b.gone = 1; X.scene.remove(b.mesh); b.mesh.geometry.dispose(); }
      // a piece the host split that this screen kept whole: drop the whole one, the blocks show as they are
      else if (e[1] >= SPLITB) { const par = X.bodies.find(q => q.bid === Math.floor((e[1] - SPLITB) / 8) && !q.gone && !q.still); if (par) { par.gone = 1; X.scene.remove(par.mesh); par.mesh.geometry.dispose(); } } }
    ghostHits(out);
    if (out.n && X.dcN) decalCheck();
    if (out.fall > 400) FX.snd('rumble'); };
  FX.hit = (h, hot) => { if (!X) return; if (!hot && h.y > 0) decal(h); puff(hot ? 3 : 1, h.px + h.nx * .1, h.py + h.ny * .1, h.pz + h.nz * .1, h.nx * 2 + rs(1), h.ny * 2 + 1, h.nz * 2 + rs(1), hot ? 1 : .5); if (hot || Math.random() < .4) puff(3, h.px, h.py, h.pz, h.nx * 4 + rs(3), h.ny * 4 + 2, h.nz * 4 + rs(3), 1); };
  // kind 0 cutter (thin, red-orange), 1 lance (thick, cyan), 2 orbital (huge, white-gold), 3 a bullet's tracer
  const BEAMC = [['#ff7a3a', .07], ['#6ff0ff', .7], ['#fff0b0', 2.2], ['#ffe9a0', .025], ['#ffb04a', .02], ['#ffffff', .07], ['#ff6a2a', .03]];
  const TRF = { 3: ['#ffc66a', 1], 4: ['#ffb04a', 1.8], 5: ['#fff3c0', 2], 6: ['#ff8a3a', 1.2] };
  FX.beam = (a, b, kind, life) => { if (!X) return; let m = X.beams.find(q => q.t <= 0); if (!m) { if (X.beams.length > 22) return; const mk = () => new THREE.Mesh(X.gCyl, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false })); m = { g: new THREE.Group(), t: 0 }; m.core = mk(); m.glow = mk(); m.g.add(m.core, m.glow); X.scene.add(m.g); X.beams.push(m); }
    const c = BEAMC[kind], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); m.g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.g.lookAt(b[0], b[1], b[2]); m.len = len; m.w = c[1]; m.core.material.color.set('#ffffff'); m.glow.material.color.set(c[0]); m.glow.material.opacity = .45; m.t = m.max = life; m.g.visible = true; m.kind = kind;
    if (kind === 1 || kind === 2) { X.shake = Math.max(X.shake, kind === 2 ? 1 : .5); X.flash.position.set(b[0], b[1] + 2, b[2]); X.flash.intensity = 4; X.flash.distance = 60; } };
  // your own shots start at the gun's muzzle (not the middle of the screen), with a flash there
  // the world point at the end of the gun in your hands (null when it isn't showing)
  FX.muzzle = () => { if (!X || !X.gun || !X.gun.visible) return null; X.camera.updateMatrixWorld(true); const gm = X.gunM[curW()].children[0], gg = gm.geometry; if (!gg.boundingBox) gg.computeBoundingBox(); const bb = gg.boundingBox;
    if (gg.userData.mzY === undefined) { let fy = 0, n = 0; const P = gg.attributes.position.array; for (let i = 0; i < P.length; i += 3) if (P[i + 2] < bb.min.z + .06) { fy += P[i + 1]; n++; } gg.userData.mzY = n ? fy / n : (bb.min.y + bb.max.y) / 2; }
    const p = gm.localToWorld((X.mzv || (X.mzv = new THREE.Vector3())).set((bb.min.x + bb.max.x) / 2, gg.userData.mzY, bb.min.z - .02)); return [p.x, p.y, p.z]; };
  FX.mflash = (p, col, sc) => { if (!X.mz) { X.mz = new THREE.Sprite(new THREE.SpriteMaterial({ map: X.glowTex, color: '#ffc66a', transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); X.mz.renderOrder = 999; X.scene.add(X.mz); }
    X.mz.position.set(p[0], p[1], p[2]); X.mz.material.color.set(col || '#ffc66a'); X.mz.scale.setScalar((.22 + Math.random() * .14) * (sc || 1)); X.mz.material.rotation = Math.random() * 6; X.mz.visible = true; X.mzT = .05; X.flash.position.set(p[0], p[1], p[2]); X.flash.intensity = Math.max(X.flash.intensity, 1.2); X.flash.distance = Math.max(X.flash.distance, 7); };
  // your own shots start at the gun's muzzle (not the middle of the screen), with a flash there
  FX.tracer = (a, b, kind) => { kind = kind || 3; const tf = TRF[kind] || TRF[3]; if (X && X.gun && X.gun.visible) { const c = X.camera.position; if (Math.hypot(a[0] - c.x, a[1] - c.y, a[2] - c.z) < .6) { const m = FX.muzzle(); if (m) { a = m; FX.mflash(m, tf[0], tf[1]); if (kind === 4 || kind === 5) for (let i = 0; i < 3; i++) puff(1, m[0], m[1], m[2], rs(.6), .6 + Math.random() * .6, rs(.6), .35); } } }
    FX.beam(a, b, kind, kind === 5 ? .35 : kind === 4 ? .07 : .05); if (kind === 5 && X) { puff(3, b[0], b[1], b[2], 0, 2, 0, 1.6); X.shake = Math.max(X.shake, .25); } };
  FX.glowAt = (col, sc) => { const m = FX.muzzle(); if (m) FX.mflash(m, col, sc); };
  FX.mark = (x, y, z, t, r) => { if (!X) return; let m = X.marks.find(q => q.t <= 0); if (!m) { m = { mesh: new THREE.Mesh(X.gRing, new THREE.MeshBasicMaterial({ color: '#ff5a2a', transparent: true, depthTest: false, side: THREE.DoubleSide, fog: false })), t: 0 }; m.mesh.rotation.x = -Math.PI / 2; X.scene.add(m.mesh); X.marks.push(m); } m.mesh.position.set(x, y + .2, z); m.r = r; m.t = m.max = t; m.mesh.visible = true; };
  FX.splash = (x, y, z, s) => { if (!X) return; for (let i = 0; i < 10 * s + 3; i++) puff(4, x + rs(s), y + .1, z + rs(s), rs(3 * s), 4 + Math.random() * 7 * s, rs(3 * s), .8 + s); };
  FX.kick = a => { if (X) { X.shake = Math.max(X.shake, a * .35); X.rec = Math.min(1, (X.rec || 0) + a * .6); } };
  /* ----- vehicles come apart a voxel at a time, like the world does ----- */
  let VT = null, VR = null; const vinit = () => { if (!VT) { VT = new THREE.Vector3(); VR = new THREE.Raycaster(); X.vt2 = new THREE.Vector3(); X.vt3 = new THREE.Vector3(); } };
  // cut a ball out of every part of this vehicle that it touches; the cut voxels fly off as small debris
  /* how much wing a plane has left, on each side: its wing cubes (outside its body, at wing height) counted once from the
     model, then counted down as they are shot away or torn off. The flight code lifts each wing by what is left */
  function wingLeft(v, m) { if (v.k !== 'jet' || !m) return; const me = m.g.children.find(o => o.isMesh && o.geometry.userData.vox); if (!me) return; const vx = me.geometry.userData.vox, V = me.userData.V || vx.V, fw = (FUSW[v.vt] || 1) * 1.05, wy = WINGY[v.vt] || 1.05;
    const cnt = A => { let L = 0, R = 0; for (let k = 0; k < vx.nz; k++) for (let j = 0; j < vx.ny; j++) { const y = vx.y0 + (j + .5) * vx.vs; if (Math.abs(y - wy) > .7) continue; for (let i = 0; i < vx.nx; i++) { if (!A[i + vx.nx * (j + vx.ny * k)]) continue; const x = vx.x0 + (i + .5) * vx.vs; if (x < -fw) L++; else if (x > fw) R++; } } return [L, R]; };
    if (!m.w0) { const c0 = X.w0c && X.w0c[v.vt] || ((X.w0c = X.w0c || {})[v.vt] = cnt(vx.V)); m.w0 = [Math.max(1, c0[0]), Math.max(1, c0[1])]; } const c = cnt(V); v.lfL = c[0] / m.w0[0]; v.lfR = c[1] / m.w0[1]; }
  FX.vehCarve = (v, x, y, z, r) => { if (!X) return 0; vinit(); const m = X.vm.get(v.id); if (!m) return 0; m.g.updateMatrixWorld(true); let tot = 0; const meshes = []; m.g.traverse(o => { if (o.isMesh && o.geometry.userData.vox) meshes.push(o); }); if (m.fly) meshes.push(...[]);
    for (const me of meshes) { const vx = me.geometry.userData.vox, p = me.worldToLocal(X.vt3.set(x, y, z)), s = me.getWorldScale(new THREE.Vector3()).x || 1, rl = r / s, vs = vx.vs;
      if (p.x < vx.x0 - rl || p.y < vx.y0 - rl || p.z < vx.z0 - rl || p.x > vx.x0 + vx.nx * vs + rl || p.y > vx.y0 + vx.ny * vs + rl || p.z > vx.z0 + vx.nz * vs + rl) continue;
      if (!me.userData.V) { me.userData.V = vx.V.slice(); me.userData.sl = (me.geometry.userData.slabs || []).slice(); if (v.k === 'jet' || v.k === 'heli') hollowV(me, vx, v.k === 'jet' ? (FUSW[v.vt] || 1) * 1.05 : 99); } const V = me.userData.V; let n = 0, deb = 0;
      const i0 = Math.max(0, Math.floor((p.x - rl - vx.x0) / vs)), i1 = Math.min(vx.nx - 1, Math.floor((p.x + rl - vx.x0) / vs)), j0 = Math.max(0, Math.floor((p.y - rl - vx.y0) / vs)), j1 = Math.min(vx.ny - 1, Math.floor((p.y + rl - vx.y0) / vs)), k0 = Math.max(0, Math.floor((p.z - rl - vx.z0) / vs)), k1 = Math.min(vx.nz - 1, Math.floor((p.z + rl - vx.z0) / vs));
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const ix = i + vx.nx * (j + vx.ny * k); if (!V[ix]) continue; const cx = vx.x0 + (i + .5) * vs - p.x, cy = vx.y0 + (j + .5) * vs - p.y, cz = vx.z0 + (k + .5) * vs - p.z;
        if (cx * cx + cy * cy + cz * cz > rl * rl * (.6 + Math.random() * .55)) continue; V[ix] = 0; n++;
        if (deb < (LITE ? 6 : 16) && Math.random() < .5) { deb++; const D = X.vt2.set(vx.x0 + (i + .5) * vs, vx.y0 + (j + .5) * vs, vx.z0 + (k + .5) * vs); me.localToWorld(D); debris(D.x, D.y, D.z, rs(5) + (D.x - x) * 4, 2 + Math.random() * 5, rs(5) + (D.z - z) * 4, vs * s * (1 + Math.random()), Math.random() < .5 ? 9 : 10, 4); } }
      if (!n) continue; tot += n; me.userData.lz = s; const ds = me.userData.ds || (me.userData.ds = new Set()); for (let q = Math.max(0, k0 - 1); q <= Math.min(vx.nz - 1, k1 + 1); q++) ds.add((q / VSL) | 0); (X.vre || (X.vre = new Set())).add(me); }
    if (tot) { puff(1, x, y, z, rs(1), 1, rs(1), .6); bodyLost(v, m, tot); if (v.k === 'jet' && !v.dead) { if ((X.fr || 0) - (m.wF || -99) >= 4) { m.wF = X.fr || 0; wingLeft(v, m); } else m.wP = 1; } } return tot; };
  /* nothing hangs in the air: after a dent, any bit of a vehicle no longer joined to the rest (its biggest piece) drops off
     as debris, instead of floating where it was */
  // label the joined pieces of a voxel grid: lab[i] is the piece of voxel i (0 for empty), returns the sizes
  function vLabel(V, vx, lab, st) { const N = V.length, nx = vx.nx, ny = vx.ny, nxy = nx * ny; lab.fill(0, 0, N); const sizes = [0]; let id = 0;
    for (let i0 = 0; i0 < N; i0++) { if (!V[i0] || lab[i0]) continue; id++; let sp = 0, c = 0; st[sp++] = i0; lab[i0] = id;
      while (sp) { const i = st[--sp]; c++; const x = i % nx, y = ((i / nx) | 0) % ny, z = (i / nxy) | 0;
        if (x > 0 && V[i - 1] && !lab[i - 1]) { lab[i - 1] = id; st[sp++] = i - 1; } if (x < nx - 1 && V[i + 1] && !lab[i + 1]) { lab[i + 1] = id; st[sp++] = i + 1; }
        if (y > 0 && V[i - nx] && !lab[i - nx]) { lab[i - nx] = id; st[sp++] = i - nx; } if (y < ny - 1 && V[i + nx] && !lab[i + nx]) { lab[i + nx] = id; st[sp++] = i + nx; }
        if (z > 0 && V[i - nxy] && !lab[i - nxy]) { lab[i - nxy] = id; st[sp++] = i - nxy; } if (z < vx.nz - 1 && V[i + nxy] && !lab[i + nxy]) { lab[i + nxy] = id; st[sp++] = i + nxy; } }
      sizes.push(c); }
    return sizes; }
  /* nothing hangs in the air: after a dent, a bit of a vehicle that is no longer joined to the rest drops off as debris
     instead of floating where it was. Parts the model was built in separate pieces keep their biggest piece each */
  function loose(me, vx, V, s) { const N = V.length; if (N > 400000) return 0; const lab = X.lzL && X.lzL.length >= N ? X.lzL : (X.lzL = new Int32Array(N)), st = X.lzS && X.lzS.length >= N ? X.lzS : (X.lzS = new Int32Array(N));
    if (!vx.oL) { vLabel(vx.V, vx, lab, st); vx.oL = lab.slice(0, N); }
    const sizes = vLabel(V, vx, lab, st); if (sizes.length < 3) return 0; const best = new Map(), org = new Int32Array(sizes.length);
    for (let i = 0; i < N; i++) { const l = lab[i]; if (!l || org[l]) continue; org[l] = vx.oL[i]; const b = best.get(org[l]); if (b === undefined || sizes[l] > sizes[b]) best.set(org[l], l); }
    let n = 0, deb = 0; const nx = vx.nx, nxy = nx * vx.ny, ds = me.userData.ds || (me.userData.ds = new Set());
    for (let i = 0; i < N; i++) { const l = lab[i]; if (!l || best.get(org[l]) === l) continue; V[i] = 0; n++; const z = (i / nxy) | 0; ds.add((z / VSL) | 0);
      if (deb < (LITE ? 8 : 22) && (sizes[l] < 12 || Math.random() < .35)) { deb++; const x = i % nx, y = ((i / nx) | 0) % vx.ny, D = X.vt2.set(vx.x0 + (x + .5) * vx.vs, vx.y0 + (y + .5) * vx.vs, vx.z0 + (z + .5) * vx.vs); me.localToWorld(D); debris(D.x, D.y, D.z, rs(3), 1 + Math.random() * 3, rs(3), vx.vs * s * (1.2 + Math.random() * 1.6), Math.random() < .5 ? 9 : 10, 6); } }
    return n; }
  // how much of a vehicle's body is gone (the cubes it was built from), so its durability follows what you can see
  function bodyLost(v, m, n) { if (!m.vtot) { let c = 0; m.g.traverse(o => { const vx = o.isMesh && o.geometry.userData.vox; if (vx) { const V = vx.V; for (let i = 0; i < V.length; i++) if (V[i]) c++; } }); m.vtot = Math.max(1, c); } m.lost = (m.lost || 0) + n; v.sd = Math.min(1, m.lost / m.vtot); }
  /* the first time a material is drawn the browser builds its shader, which can stall a Chromebook for a tenth of a second.
     So everything that only shows up later (wrecks, every vehicle, fireballs, shock rings) is built once while the island loads */
  function warmShaders() { if (X.warmed || !X.vg) return; X.warmed = 1; const g = new THREE.Group(), B = new THREE.BoxGeometry(.01, .01, .01), seen = new Set();
    if (!X.wreckM) X.wreckM = new THREE.MeshLambertMaterial({ vertexColors: true, color: '#3b3632' });
    const add = m => { if (!m || seen.has(m)) return; seen.add(m); const o = new THREE.Mesh(B, m); o.position.copy(X.camera.position); g.add(o); };
    if (!X.wreckA) X.wreckA = new THREE.MeshLambertMaterial({ vertexColors: true, color: '#8d847c' }); add(X.wreckM); add(X.wreckA); for (const k in X.vg) { const geo = X.vg[k]; if (geo && geo.userData && geo.userData.vs) add(X.vmatFor(geo.userData.vs)); } for (const k in X.M) add(X.M[k]);
    g.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: X.glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })));
    if (X.gRing) g.add(new THREE.Mesh(X.gRing, new THREE.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })));
    X.scene.add(g); try { X.renderer.compile(X.scene, X.camera); } catch (e) {} X.scene.remove(g); }
  // dented vehicle parts are rebuilt here, the touched slices only, a few milliseconds a frame
  function vehRemesh(ms) { if (!X.vre || !X.vre.size) return; const t0 = performance.now();
    for (const me of X.vre) { if (performance.now() - t0 > ms) break; const ud = me.userData, vx = me.geometry.userData.vox, V = ud.V; if (!vx || !V || !ud.ds) { X.vre.delete(me); continue; } if (!ud.sl || !ud.sl.length) ud.sl = [];
      // bits knocked loose drop off: checked once per rebuild, not on every dent
      if (ud.lz && X.t - (ud.lzT || -9) > .6 && X.lzF !== X.fr) { X.lzF = X.fr; ud.lzT = X.t; loose(me, vx, V, ud.lz); ud.lz = 0; }
      if (!ud.ds.size) { if (!ud.lz) X.vre.delete(me); continue; }
      let more = false; for (const k of ud.ds) { ud.sl[k] = meshVoxArr(V, vx.nx, vx.ny, vx.nz, vx.vs, vx.x0, vx.y0, vx.z0, vx.pal, k * VSL, Math.min(vx.nz, (k + 1) * VSL)); ud.ds.delete(k); if (ud.ds.size && performance.now() - t0 > ms) { more = true; break; } }
      if (more) break; if (!ud.lz) X.vre.delete(me);
      const ng = joinSlabs(ud.sl); ng.userData.vox = vx; ng.userData.vs = vx.vs; ng.userData.slabs = me.geometry.userData.slabs; if (ud.own) me.geometry.dispose(); me.geometry = ng; ud.own = 1;
      if (performance.now() - t0 > ms) break; } X.vreMs = performance.now() - t0; }
  // where a shot first meets a vehicle (not the one you are in), or null
  FX.shotVeh = (ox, oy, oz, dx, dy, dz, max, skip) => { if (!X || !G) return null; vinit(); const objs = [], ids = []; for (const v of G.vehs) { if (v === skip) continue; const m = X.vm.get(v.id); if (!m) continue; if (Math.hypot(v.x - ox, v.z - oz) > max + 12 + (VEH[v.vt] && VEH[v.vt].rb ? VEH[v.vt].rb[3] : 0)) continue; objs.push(m.g); ids.push(v); }
    if (!objs.length) return null; VR.set(VT.set(ox, oy, oz), new THREE.Vector3(dx, dy, dz)); VR.far = max; const hit = VR.intersectObjects(objs, true)[0]; if (!hit) return null;
    let o = hit.object; while (o.parent && !objs.includes(o)) o = o.parent; const v = ids[objs.indexOf(o)]; return v ? { v, x: hit.point.x, y: hit.point.y, z: hit.point.z, d: hit.distance } : null; };
  FX.vehBoom = v => { if (!X) return; FX.boom(v.x, v.y + 1, v.z, 6.5); for (let k = 0; k < (LITE ? 24 : 60); k++) debris(v.x + rs(1.5), v.y + 1 + rs(1), v.z + rs(1.5), rs(9), 3 + Math.random() * 9, rs(9), .08 + Math.random() * .2, k % 2 ? 10 : 9, 6); };
  FX.spark = (x, y, z, n) => { if (!X) return; for (let k = 0; k < (LITE ? n : n * 2); k++) puff(3, x, y, z, rs(5), 1 + Math.random() * 3, rs(5), .25 + Math.random() * .2); };
  /* ----- an aircraft breaking up, the way Teardown does it: where it strikes, it crumples; a wing, the tail or a rotor
     tears off as a piece of its own (the very cubes it was made of) and tumbles away; each engine that blows takes its
     wing with it, and the last blast in the middle breaks the body in two. [B, T, N]: half the body's width (a wing is
     what is further out), where the tail starts and where the nose ends, in model units (front is -z) ----- */
  const AIRB = { swing: [2.6, 4.4, -4.6], jet: [.95, 2.6, -3.9], ijet: [1.0, 3.3, -4.6], bjet: [1.2, 3.8, -4.0], ajet: [1.6, 4.6, -4.6], prop: [.8, 2.8, -3.3], gship: [1.1, 4.3, -4.2], sstrike: [.8, 3.5, -3.9], drone: [.5, 1.0, -1.6], glider: [.55, 3.2, -3.0], tilt: [1.1, 4.8, -4.0], airliner: [2.1, 9.5, -12], heli: [1.15, 2.0, -2.0], sheli: [.95, 1.4, -1.5], hheli: [1.35, 4.3, -3.5] };
  FX.tear = (v, part, vel) => X && X.vm ? tearOff(v, part, [vel[0] * .5 + rs(4), 3 + Math.random() * 4, vel[2] * .5 + rs(4)], [rs(6), rs(6), rs(6)]) : null;
  /* breaking a part off builds new meshes, which is slow; several at once (a plane coming apart) would stall a frame. So a
     part is marked torn at once and actually comes off from a queue, one a frame */
  function tearOff(v, part, vel, spin) { const m = X.vm.get(v.id); if (!m || (m.torn && m.torn[part])) return null; (m.torn = m.torn || {})[part] = 1; (X.tq || (X.tq = [])).push([v, part, vel, spin]); return true; }
  function tearStep() { if (!X.tq || !X.tq.length) return; const [v, part, vel, spin] = X.tq.shift(); const m = X.vm.get(v.id); if (m && m.g.parent) tearNow(v, m, part, vel, spin); }
  function tearNow(v, m, part, vel, spin) {
    const me = m.g.children.find(o => o.isMesh && o.geometry.userData.vox); if (!me) return null; const vx = me.geometry.userData.vox, ab = AIRB[v.vt] || AIRB[v.k] || [1, 3, -3], vs = vx.vs;
    if (!me.userData.V) { me.userData.V = vx.V.slice(); me.userData.sl = (me.geometry.userData.slabs || []).slice(); if (v.k === 'jet' || v.k === 'heli') hollowV(me, vx, v.k === 'jet' ? (FUSW[v.vt] || 1) * 1.05 : 99); } const V = me.userData.V;
    // the body itself breaks too: 'zf' is its front third, 'zr' its back third
    const zA = ab[2] * .3, zB = ab[1] * .3, inP = (x, z) => part === 'wl' ? x < -ab[0] : part === 'wr' ? x > ab[0] : part === 'tail' ? z > ab[1] : part === 'zf' ? z < zA : part === 'zr' ? z > zB : z < ab[2];
    let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1, k0 = 1e9, k1 = -1, n = 0;
    for (let k = 0; k < vx.nz; k++) { const z = vx.z0 + (k + .5) * vs; if ((part === 'tail' && z <= ab[1]) || (part === 'nose' && z >= ab[2])) continue;
      if ((part === 'zf' && z >= zA) || (part === 'zr' && z <= zB)) continue; for (let i = 0; i < vx.nx; i++) { const x = vx.x0 + (i + .5) * vs; if (!inP(x, z)) continue; for (let j = 0; j < vx.ny; j++) { if (!V[i + vx.nx * (j + vx.ny * k)]) continue; n++; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; if (k < k0) k0 = k; if (k > k1) k1 = k; } } }
    if (n < 12) return null; const nx = i1 - i0 + 1, ny = j1 - j0 + 1, nz = k1 - k0 + 1, V2 = new Uint8Array(nx * ny * nz);
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const ix = i + vx.nx * (j + vx.ny * k); if (!V[ix] || !inP(vx.x0 + (i + .5) * vs, vx.z0 + (k + .5) * vs)) continue; V2[(i - i0) + nx * ((j - j0) + ny * (k - k0))] = V[ix]; V[ix] = 0; }
    const geo = meshVox(V2, nx, ny, nz, vs, -nx * vs / 2, -ny * vs / 2, -nz * vs / 2, vx.pal), o = new THREE.Mesh(geo, v.dead && X.wreckA ? X.wreckA : me.material); o.castShadow = !LITE; o.userData.own = 1; o.userData.vg = { V: V2, nx, ny, nz, vs }; if (v.k === 'jet' && !v.dead) m.wP = 1;
    me.updateMatrixWorld(true); o.position.set(vx.x0 + (i0 + nx / 2) * vs, vx.y0 + (j0 + ny / 2) * vs, vx.z0 + (k0 + nz / 2) * vs); me.localToWorld(o.position); me.getWorldQuaternion(o.quaternion); me.getWorldScale(o.scale); X.scene.add(o);
    const ds = me.userData.ds || (me.userData.ds = new Set()); for (let q = Math.max(0, k0 - 1); q <= Math.min(vx.nz - 1, k1 + 1); q++) ds.add((q / VSL) | 0); X.vre.add(me);
    me.userData.lz = me.getWorldScale(new THREE.Vector3()).x || 1; bodyLost(v, m, n); flyOff(o, vel[0], vel[1], vel[2], spin); const P = o.position; for (let q = 0; q < (LITE ? 5 : 12); q++) debris(P.x + rs(1), P.y + rs(.5), P.z + rs(1), vel[0] * .4 + rs(5), 2 + Math.random() * 5, vel[2] * .4 + rs(5), .1 + Math.random() * .14, q % 2 ? 9 : 10, 6);
    for (let q = 0; q < (LITE ? 3 : 7); q++) puff(q % 3 ? 5 : 2, P.x + rs(1), P.y, P.z + rs(1), rs(2), 1 + Math.random() * 2, rs(2), 1); return o; }
  FX.air = (v, kind, i, P) => { if (!X) return; vinit(); const m = X.vm.get(v.id); if (!m) return; if (!X.vre) X.vre = new Set(); m.g.updateMatrixWorld(true);
    const sc = vq(v, 'sc', 1), w = v.wk, vel = w ? [w.vx, w.vy, w.vz] : [v.vx || 0, v.vy || 0, v.vz || 0], heli = v.k === 'heli', ab = AIRB[v.vt] || AIRB[v.k] || [1, 3, -3];
    const at = (x, y, z) => m.g.localToWorld(new THREE.Vector3(x, y, z)), fling = (k, up) => [vel[0] * k + rs(5), up + Math.random() * 4, vel[2] * k + rs(5)], spin = s => [rs(s), rs(s), rs(s)];
    const rotorsOff = () => { if (m.r && !m.rOff) { const rp = m.r.getWorldPosition(new THREE.Vector3()); for (let k = 0; k < (LITE ? 10 : 24); k++) { const a = Math.random() * TAU, s2 = 6 + Math.random() * 12; debris(rp.x + Math.cos(a) * 2, rp.y, rp.z + Math.sin(a) * 2, Math.cos(a) * s2, 1 + Math.random() * 4, Math.sin(a) * s2, .1 + Math.random() * .2, 9, 8); } sparksAt(rp, 8); m.rOff = 1; flyOff(m.r, vel[0] * .5 + rs(6), 6 + Math.random() * 5, vel[2] * .5 + rs(6), [rs(3), 24, rs(3)]); if (m.r2) flyOff(m.r2, vel[0] * .5 + rs(6), 5 + Math.random() * 5, vel[2] * .5 + rs(6), [rs(3), -22, rs(3)]); }
      if (m.tr && !m.trOff) { m.trOff = 1; flyOff(m.tr, vel[0] * .5 + rs(5), 4, vel[2] * .5 + rs(5), [18, rs(3), rs(3)]); } if (m.p && !m.pOff) { m.pOff = 1; flyOff(m.p, vel[0] * .6 + rs(4), 3 + Math.random() * 3, vel[2] * .6 + rs(4), [rs(4), rs(4), 20]); } };
    const fireSplash = (x, y, z, r) => { const gy = topAt(x, z, y + 2); if (y - gy > 4) return; fxRing(x, gy + .2, z, r * 1.7); for (let k = 0; k < (LITE ? 14 : 32); k++) { const a = Math.random() * TAU, s = r * (1.6 + Math.random() * 2.6); puff(2, x + Math.cos(a) * .6, gy + .35, z + Math.sin(a) * .6, Math.cos(a) * s + vel[0] * .15, .4 + Math.random(), Math.sin(a) * s + vel[2] * .15, .8 + Math.random() * .6); }
      embers(x, gy + .5, z, LITE ? 10 : 26); for (let k = 0; k < (LITE ? 2 : 4); k++) X.flames.push({ x: x + rs(r * 1.3), y: gy + .25, z: z + rs(r * 1.3), t: 5 + Math.random() * 7 }); if (X.flames.length > 24) X.flames.splice(0, X.flames.length - 24); };
    const embers = (x, y, z, n) => { for (let k = 0; k < n; k++) puff(3, x + rs(1), y, z + rs(1), rs(10), 3 + Math.random() * 8, rs(10), .25 + Math.random() * .35); };
    const sparksAt = (p, n) => { for (let k = 0; k < (LITE ? n : n * 2); k++) puff(3, p.x, p.y, p.z, rs(6) + vel[0] * .3, 1 + Math.random() * 4, rs(6) + vel[2] * .3, .3); };
    if (kind === 'hit') { // the first strike: the nose crumples, the rotors shatter, a wing goes
      const nose = at(0, 1.1, ab[2] * .95); FX.vehCarve(v, nose.x, nose.y, nose.z, 1.5 * sc); const n2 = at(0, 1.0, ab[2] * .6); FX.vehCarve(v, n2.x, n2.y, n2.z, 1.1 * sc); sparksAt(nose, 10); rotorsOff();
      if (!heli) tearOff(v, Math.random() < .5 ? 'wl' : 'wr', fling(.55, 3), spin(5)); else tearOff(v, 'tail', fling(.5, 4), spin(6));
      for (let k = 0; k < (LITE ? 8 : 20); k++) puff(1, nose.x + rs(2), nose.y, nose.z + rs(2), rs(4), 1 + Math.random() * 3, rs(4), 1.2); if (P) fireSplash(P[0], P[1], P[2], 2.2 * sc); }
    else if (kind === 'shot') { const E = vc(v).eng || [[0, 1, 0]], p = at(E[0][0], E[0][1], E[0][2]); FX.vehCarve(v, p.x, p.y, p.z, 1.1 * sc); sparksAt(p, 8); for (let k = 0; k < (LITE ? 8 : 18); k++) puff(2, p.x + rs(.6), p.y + rs(.6), p.z + rs(.6), rs(3), 1 + Math.random() * 2, rs(3), 1 + Math.random() * .8); if (heli) { if (m.tr && !m.trOff) { m.trOff = 1; flyOff(m.tr, vel[0] + rs(4), 4, vel[2] + rs(4), [18, rs(3), rs(3)]); } } else if (Math.abs(E[0][0]) > ab[0]) tearOff(v, E[0][0] < 0 ? 'wl' : 'wr', fling(.8, 2), spin(4)); }
    else if (kind === 'bounce') { // rolling along the ground it sheds what is left: the other wing, the tail, the nose
      const order = heli ? ['tail', 'wl', 'wr', 'nose'] : ['wl', 'wr', 'tail', 'nose'], q = order.filter(p => !(m.torn && m.torn[p])); if (q.length && Math.random() < .75) tearOff(v, q[0], fling(.6, 3), spin(6)); rotorsOff();
      if (P) { FX.vehCarve(v, P[0], P[1] + .6, P[2], .9 * sc); sparksAt({ x: P[0], y: P[1] + .3, z: P[2] }, 6); for (let k = 0; k < (LITE ? 4 : 10); k++) puff(1, P[0] + rs(2), P[1] + .3, P[2] + rs(2), rs(3), 1 + Math.random() * 2, rs(3), 1.3); } }
    else if (kind === 'eng') { const E = (vc(v).eng || [])[i]; if (E) { if (P) { FX.vehCarve(v, P[0], P[1], P[2], 1.2 * sc); embers(P[0], P[1], P[2], LITE ? 8 : 18); X.flames.push({ x: P[0], y: P[1], z: P[2], t: 6 + Math.random() * 5 }); if (X.flames.length > 24) X.flames.shift(); } if (Math.abs(E[0]) > ab[0]) tearOff(v, E[0] < 0 ? 'wl' : 'wr', fling(.3, 7), spin(5)); } }
    else if (kind === 'shred') { // dragged over the ground at speed: the underside is ground away
      const hs = i || 10, n = hs > 25 ? 3 : 2; for (let q = 0; q < n; q++) { const p = at(rs(ab[0] * 2.2), Math.random() * .9, ab[2] + Math.random() * (ab[1] - ab[2])); FX.vehCarve(v, p.x, p.y, p.z, (.3 + Math.random() * .3) * sc); }
      if (P) { const back = [-(vel[0] || 0) * .25, -(vel[2] || 0) * .25]; for (let q = 0; q < (LITE ? 5 : 12); q++) debris(P[0] + rs(2 * sc), P[1] + .3, P[2] + rs(2 * sc), back[0] + rs(5), 2 + Math.random() * 6, back[1] + rs(5), .08 + Math.random() * .16, q % 3 === 0 ? 16 : q % 2 ? 9 : 10, 5);
        for (let q = 0; q < (LITE ? 6 : 14); q++) puff(3, P[0] + rs(1.5), P[1] + .2, P[2] + rs(1.5), rs(7) + back[0] * .5, 1 + Math.random() * 4, rs(7) + back[1] * .5, .25); for (let q = 0; q < (LITE ? 2 : 5); q++) puff(1, P[0] + rs(2), P[1] + .3, P[2] + rs(2), rs(2), 1 + Math.random() * 2, rs(2), 1.4 + Math.random()); }
      if (Math.random() < .05) { const q = (heli ? ['tail', 'wl', 'wr', 'nose'] : ['wl', 'wr', 'tail', 'nose']).filter(pt => !(m.torn && m.torn[pt])); if (q.length) tearOff(v, q[(Math.random() * q.length) | 0], fling(.5, 3), spin(6)); } }
    else if (kind === 'crumble') { // bits keep breaking off the wreck before it blows
      const p = at(rs(ab[0] * 1.6), .5 + Math.random() * 2, ab[2] + Math.random() * (ab[1] - ab[2])); FX.vehCarve(v, p.x, p.y, p.z, (.45 + Math.random() * .35) * sc); sparksAt(p, 3); puff(5, p.x, p.y, p.z, rs(1), 1.5, rs(1), 1.2);
      if (Math.random() < .3) { const q = (heli ? ['tail', 'wl', 'wr', 'nose'] : ['wl', 'wr', 'tail', 'nose']).filter(pt => !(m.torn && m.torn[pt])); if (q.length) tearOff(v, q[0], fling(.3, 2), spin(3)); } }
    else if (kind === 'mid') { if (P) { FX.vehCarve(v, P[0], P[1], P[2], 1.9 * sc); FX.vehCarve(v, P[0] + rs(1.5 * sc), P[1] + .4, P[2] + rs(1.5 * sc), 1.3 * sc); for (let k = 0; k < (LITE ? 10 : 24); k++) puff(k % 3 ? 5 : 1, P[0] + rs(2 * sc), P[1] + Math.random() * 2, P[2] + rs(2 * sc), rs(3), 2 + Math.random() * 4, rs(3), 2 + Math.random() * 1.5); fireSplash(P[0], P[1], P[2], 3 * sc); } tearOff(v, 'tail', fling(.2, 8), spin(5)); tearOff(v, 'nose', fling(.2, 6), spin(4)); for (const s2 of ['wl', 'wr']) tearOff(v, s2, fling(.3, 6), spin(5)); tearOff(v, 'zf', fling(.15, 7), spin(4)); tearOff(v, 'zr', fling(.15, 6), spin(4)); rotorsOff(); } };
  const SND = { horn: () => { K.sfx(330, .28, 'square', .05); K.sfx(415, .28, 'square', .04); }, shot: () => { K.noise(.05, .1, 1800); K.sfx(190, .05, 'square', .05, -90); }, bang: () => { K.noise(.16, .22, 700); K.sfx(120, .12, 'sawtooth', .1, -70); }, launch: () => { K.noise(.3, .14, 400); K.sfx(260, .25, 'sawtooth', .05, -180); }, cannon: () => { boomSnd(.7); K.noise(.2, .3, 300); },
    throw: () => K.sfx(300, .12, 'sine', .06, 200), stick: () => K.sfx(700, .05, 'square', .05), click: () => K.sfx(1200, .04, 'square', .06), call: () => K.chime(660, [0, 5, 12]), lance: () => { K.sfx(900, .5, 'sawtooth', .12, -820); K.noise(.5, .2, 1200); }, orbital: () => { K.sfx(1400, 1, 'sawtooth', .14, -1340); boomSnd(1, true); },
    ram: () => K.noise(.18, .16, 250), drop: () => K.sfx(420, .2, 'sine', .06, -250), enter: () => K.sfx(240, .12, 'triangle', .08, 160), ko: () => K.sfx(300, .5, 'sawtooth', .1, -250), spawn: () => K.chime(440, [0, 7, 12]), glass: () => { K.noise(.12, .1, 4000); K.sfx(2400, .06, 'triangle', .03, 900); }, rumble: () => boomSnd(.5, true), buy: () => K.chime(523, [0, 4, 7, 12]), no: () => K.sfx(140, .15, 'square', .06, -40), win: () => K.chime(523, [0, 4, 7, 12, 16]) };
  FX.snd = (n, a) => { if (n === 'chg') { if ((X.chgT = (X.chgT || 0) - 1) <= 0) { X.chgT = 4; K.sfx(200 + a * 900, .07, 'sawtooth', .04); } return; } if (SND[n]) SND[n](); };
  // engines, rotor, wind, and a small tune on the menus. One humming voice and one noise voice, retuned every frame
  function audioFrame(dt) {
    const ac = K.ac; if (!ac || !K.master) return; let A = X.au;
    if (!A) { A = X.au = { mt: 0, mi: 0 }; A.o = ac.createOscillator(); A.o.type = 'sawtooth'; A.lp = ac.createBiquadFilter(); A.lp.type = 'lowpass'; A.lp.frequency.value = 300; A.g = ac.createGain(); A.g.gain.value = 0; A.o.connect(A.lp).connect(A.g).connect(K.master); A.o.start();
      const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1; A.n = ac.createBufferSource(); A.n.buffer = b; A.n.loop = true; A.bp = ac.createBiquadFilter(); A.bp.type = 'bandpass'; A.bp.Q.value = .7; A.ng = ac.createGain(); A.ng.gain.value = 0; A.n.connect(A.bp).connect(A.ng).connect(K.master); A.n.start(); }
    const t = ac.currentTime, play = scr === 'play' && G && !paused && !G.over, v = play ? ME.veh : null; let f = 60, g1 = 0, nf = 420, g2 = play ? .012 : 0, tc = .1;
    if (v && v.k === 'tank') { f = 42 + Math.abs(v.sp) * 6; g1 = .1; g2 = .03 + Math.abs(v.sp) * .004; nf = 260; }
    else if (v && v.k === 'car') { const r = (Math.abs(v.sp) % 9) / 9; f = 55 + r * 70 + Math.abs(v.sp) * 2; g1 = .07; nf = 700; g2 = .02 + Math.abs(v.sp) * .003; }
    else if (v && v.k === 'heli') { f = 74; g1 = .045; nf = 520; g2 = .05 + (Math.sin(X.t * 44) > 0 ? .1 : 0); tc = .012; }
    else if (v && v.k === 'jet') { f = 80 + v.sp * 2.2; g1 = .035; nf = 900 + v.sp * 26; g2 = .05 + v.sp / 70 * .13; }
    else if (v) { f = 52 + Math.abs(v.sp) * 5; g1 = .075; nf = 640; g2 = .03 + Math.abs(v.sp) * .004; }
    else if (play && ME.jet) { g2 = .1; nf = 1050; }
    A.o.frequency.setTargetAtTime(f, t, .08); A.g.gain.setTargetAtTime(g1, t, .1); A.bp.frequency.setTargetAtTime(nf, t, .1); A.ng.gain.setTargetAtTime(g2, t, tc);
    if (SV.music !== 0 && !K.bot && (scr === 'menu' || (G && G.over))) { A.mt -= dt; if (A.mt <= 0) { A.mt = .42; const sc = [0, 3, 5, 7, 10, 12, 15, 12, 10, 7, 5, 3], i = A.mi++; K.sfx(196 * Math.pow(2, sc[i % 12] / 12), .5, 'triangle', .035); if (i % 4 === 0) K.sfx(98 * Math.pow(2, [0, 0, 5, 3][(i >> 2) % 4] / 12), 1.2, 'sine', .06); } }
  }
  // a ring of dust where a vehicle appears
  function puffRing(v) { for (let i = 0; i < (LITE ? 10 : 20); i++) { const a = i / (LITE ? 10 : 20) * TAU; puff(v.y <= SEA + .1 ? 4 : 1, v.x + Math.cos(a) * 3, v.y + .4, v.z + Math.sin(a) * 3, Math.cos(a) * 4, 1, Math.sin(a) * 4, 1.4); } }
  // pictures of the four vehicles for the spawn menu, drawn once from the real models
  // armory pictures: each weapon in 3D with its ammo or what it does beside it, on a coloured card
  // weapon upgrades you can see: each level bolts more onto the gun (level 1 steel parts, level 2 gold plating, level 3 glowing strips)
  const UPGLOW = ['#ffd76a', '#ff8a2e', '#6ff0ff'];
  let BOX1 = null;
  function upLook(k, lv) {
    const g = new THREE.Group(); if (!lv) return g; BOX1 = BOX1 || new THREE.BoxGeometry(1, 1, 1);
    const geo = X.gunM[k].children[0].geometry; if (!geo.boundingBox) geo.computeBoundingBox(); const bb = geo.boundingBox, sh = WPN[k].shape;
    // the barrel's centre at the front: the average height of the points nearest the muzzle
    let ym = 0, n = 0; { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) if (P.getZ(i) < bb.min.z + .04) { ym += P.getY(i); n++; } ym = n ? ym / n : (bb.min.y + bb.max.y) / 2; }
    const z0 = bb.min.z, z1 = bb.max.z, len = z1 - z0, top = bb.max.y, sx = Math.max(Math.abs(bb.min.x), bb.max.x);
    const Lm = c => new THREE.MeshLambertMaterial({ color: c }), steel = Lm('#8e9aa6'), dark = Lm('#2b2f35'), gold = Lm('#e0b23a');
    const glow = new THREE.MeshBasicMaterial({ color: UPGLOW[sh], transparent: true, opacity: .95 }); g.userData.glow = glow;
    const bx = (m, w, h, d, x, y, z) => { const o = new THREE.Mesh(BOX1, m); o.scale.set(w, h, d); o.position.set(x, y, z); g.add(o); return o; };
    // level 1: a muzzle part and a sight or ring, in steel
    if (sh === 0) { bx(dark, .075, .075, .07, 0, ym, z0 - .03); bx(steel, .085, .02, .05, 0, ym + .03, z0 - .03); bx(steel, .085, .02, .05, 0, ym - .03, z0 - .03); bx(dark, .05, .045, .1, 0, top + .025, z0 + len * .55); bx(glow, .02, .02, .005, 0, top + .03, z0 + len * .55 - .052); }
    else if (sh === 1) { bx(steel, .24, .24, .04, 0, ym, z0 + .02); bx(dark, .06, .1, .16, sx + .03, ym - .02, z0 + len * .55); }
    else { for (const f of [.12, .24]) bx(steel, .13, .13, .025, 0, ym, z0 + len * f); }
    if (lv < 2) return g;
    // level 2: gold side plates, plus a second muzzle part or fins
    for (const sgn of [-1, 1]) bx(gold, .016, .07, len * .45, sgn * (sx + .008), ym - .01, z0 + len * .6);
    if (sh === 0) { bx(gold, .09, .09, .025, 0, ym, z0 - .075); bx(dark, .04, .04, .08, 0, ym - .07, z0 + len * .25); }
    else if (sh === 1) { bx(gold, .26, .26, .03, 0, ym, z0 + .08); for (const sgn of [-1, 1]) bx(dark, .02, .12, .12, sgn * .1, ym + .08, z0 + len * .75); }
    else { bx(gold, .14, .14, .025, 0, ym, z0 + len * .36); bx(dark, .02, .08, .2, 0, top + .04, z0 + len * .6); }
    if (lv < 3) return g;
    // level 3: glowing strips down both sides and a glowing ring at the muzzle
    for (const sgn of [-1, 1]) { bx(glow, .012, .018, len * .75, sgn * (sx + .02), ym + .03, z0 + len * .55); bx(glow, .012, .018, len * .55, sgn * (sx + .02), ym - .045, z0 + len * .6); }
    bx(glow, sh === 1 ? .27 : .1, sh === 1 ? .27 : .1, .012, 0, ym, z0 - (sh === 0 ? .1 : .005));
    return g;
  }
  // keep the upgrade parts on the gun in your hands in step with its level, and pulse the level 3 glow
  function syncUp(k, t) {
    if (!X.upLv) X.upLv = {}; const lv = lvl(k), gm = X.gunM[k];
    if (X.upLv[k] !== lv) { if (gm.userData.up) gm.remove(gm.userData.up); gm.userData.up = upLook(k, lv); gm.add(gm.userData.up); X.upLv[k] = lv; }
    const gl = gm.userData.up && gm.userData.up.userData.glow; if (gl) gl.opacity = .6 + .4 * Math.sin(t * 4);
  }
  function wpnThumbs() {
    if (X.wthumbs) return X.wthumbs; const W2 = 640, H2 = 384, rt = new THREE.WebGLRenderTarget(W2, H2); rt.texture.encoding = THREE.sRGBEncoding; const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, W2 / H2, .05, 100);
    sc.add(new THREE.HemisphereLight('#dfe8f5', '#5a5046', 1.0)); const sl = new THREE.DirectionalLight('#fff0d8', 1.4); sl.position.set(3, 6, 5); sc.add(sl); const rl = new THREE.DirectionalLight('#9cc8ff', .6); rl.position.set(-4, 2, -3); sc.add(rl);
    const L = c => new THREE.MeshLambertMaterial({ color: c }), E = c => new THREE.MeshBasicMaterial({ color: c }), B = new THREE.BoxGeometry(1, 1, 1), C = new THREE.CylinderGeometry(1, 1, 1, 14), S = new THREE.SphereGeometry(1, 16, 12);
    const add = (g, geo, m, sx, sy, sz, x, y, z, rx, rz) => { const o = new THREE.Mesh(geo, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.rotation.set(rx || 0, 0, rz || 0); g.add(o); return o; };
    const dark = L('#33383f'), red = L('#d8452e'), yel = L('#f0b62e'), wht = L('#efefe8'), olive = L('#6f7f4c'), glowC = E('#7ff6ff'), glowO = E('#ffb347'), glowR = E('#ff7a5a'), steel = L('#9aa6b2');
    const extra = {};
    const cat = ['#2c4058', '#5a3418', '#124a52'], cat2 = ['#5d7fa6', '#c86a2a', '#2fb8c4']; X.wthumbs = {};
    const px = new Uint8Array(W2 * H2 * 4), sh = X.renderer.shadowMap.enabled, oc = X.renderer.getClearColor(new THREE.Color()).clone(), oa = X.renderer.getClearAlpha(); X.renderer.shadowMap.enabled = false; X.renderer.setClearColor(0x000000, 0);
    for (const k in WPN) { const w = WPN[k], g = new THREE.Group(), gm = new THREE.Mesh(X.gunM[k].children[0].geometry, X.gunM[k].children[0].material); g.add(gm); if (extra[k]) extra[k](g); if (lvl(k)) g.add(upLook(k, lvl(k))); g.rotation.y = -1.95; g.rotation.x = .12; sc.add(g);
      cam.position.set(0, .35, 3.1); cam.lookAt(0, -.02, 0); X.renderer.setRenderTarget(rt); X.renderer.clear(); X.renderer.render(sc, cam); X.renderer.readRenderTargetPixels(rt, 0, 0, W2, H2, px); X.renderer.setRenderTarget(null); sc.remove(g);
      const big = document.createElement('canvas'); big.width = W2; big.height = H2; const bg = big.getContext('2d'), im = bg.createImageData(W2, H2); for (let y = 0; y < H2; y++) im.data.set(px.subarray((H2 - 1 - y) * W2 * 4, (H2 - y) * W2 * 4), y * W2 * 4); bg.putImageData(im, 0, 0);
      const c = document.createElement('canvas'); c.width = 320; c.height = 192; const g2 = c.getContext('2d'), gr = g2.createRadialGradient(170, 80, 10, 160, 96, 210); gr.addColorStop(0, cat2[w.shape]); gr.addColorStop(1, cat[w.shape]); g2.fillStyle = gr; g2.fillRect(0, 0, 320, 192);
      g2.globalAlpha = .12; g2.fillStyle = '#fff'; for (let i = -192; i < 320; i += 18) { g2.beginPath(); g2.moveTo(i, 192); g2.lineTo(i + 192, 0); g2.lineTo(i + 200, 0); g2.lineTo(i + 8, 192); g2.fill(); } g2.globalAlpha = 1;
      g2.fillStyle = 'rgba(0,0,0,.35)'; g2.beginPath(); g2.ellipse(160, 160, 110, 14, 0, 0, Math.PI * 2); g2.fill(); g2.drawImage(big, 0, 0, 320, 192); X.wthumbs[k] = c; }
    X.renderer.setClearColor(oc, oa); X.renderer.shadowMap.enabled = sh; rt.dispose(); return X.wthumbs;
  }
  function vehThumbs() {
    if (X.thumbs) return X.thumbs; const W2 = 300, H2 = 180, rt = new THREE.WebGLRenderTarget(W2, H2); rt.texture.encoding = THREE.sRGBEncoding; const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W2 / H2, .1, 200);
    sc.add(new THREE.HemisphereLight('#c9d8ee', '#6e6456', .9)); const sl = new THREE.DirectionalLight('#ffe2b8', 1.3); sl.position.set(6, 9, 4); sc.add(sl); sc.background = new THREE.Color('#1b2633'); X.thumbs = {};
    const px = new Uint8Array(W2 * H2 * 4), sh = X.renderer.shadowMap.enabled; X.renderer.shadowMap.enabled = false;
    for (const [k, dist, h] of Object.keys(VEH).map(vt => { const b = VEH[vt].b, s = VEH[vt].sc || 1; return b === 'car' ? [vt, vt === 'car' ? 8.5 : vt === 'truck' ? 10 : 11.5, vt === 'armor' ? 1.3 : .9] : [vt, VEH[vt].td || { tank: 13, heli: 19, jet: 21, boat: 15 }[b] * s, VEH[vt].th || { tank: 1.2, heli: 1.8, jet: 1.4, boat: 1.3 }[b] * s]; })) { const m = X.mkV(k); m.g.rotation.y = -2.4; if (m.f) for (const f of m.f) f.visible = false; sc.add(m.g); cam.position.set(dist * .62, h + dist * .38, dist * .78); cam.lookAt(0, h, k === 'heli' ? 1.2 : 0);
      X.renderer.setRenderTarget(rt); X.renderer.render(sc, cam); X.renderer.readRenderTargetPixels(rt, 0, 0, W2, H2, px); X.renderer.setRenderTarget(null); sc.remove(m.g);
      const c = document.createElement('canvas'); c.width = W2; c.height = H2; const g = c.getContext('2d'), im = g.createImageData(W2, H2); for (let y = 0; y < H2; y++) im.data.set(px.subarray((H2 - 1 - y) * W2 * 4, (H2 - y) * W2 * 4), y * W2 * 4); g.putImageData(im, 0, 0); X.thumbs[k] = c; }
    X.renderer.shadowMap.enabled = sh; rt.dispose(); return X.thumbs;
  }
  // each map has its own light: sky, haze, sun colour and height, how far you can see, snow or not
  const ENV = { rust: { haze: '#dcd3c2', top: '#4f7fb8', mid: '#aebfd0', hor: '#f3dcb8', hs: '#b9cdee', hg: '#6e6456', sun: '#ffd9a6', si: 1.7, off: [180, 156, 92], sea: '#ffffff', exp: .98, fogK: 1, cloud: .9, hk: .8 },
    frost: { haze: '#dce4ec', top: '#7393bb', mid: '#c6d3e1', hor: '#f2ede6', hs: '#d2e0f2', hg: '#8d97a6', sun: '#fff2df', si: 1.45, off: [150, 105, -160], sea: '#8fa6b8', exp: 1.0, fogK: .8, cloud: .95, snow: 1, hk: .9 },
    sun: { haze: '#e6c49a', top: '#5a82b4', mid: '#e0c19a', hor: '#ffb36e', hs: '#ead3b0', hg: '#8a6a4a', sun: '#ffb870', si: 1.9, off: [-215, 100, 70], sea: '#b8ccb6', exp: .94, fogK: 1.05, cloud: .55, hk: .72 } };
  function applyEnv(map) {
    const e = ENV[map] || ENV.rust, hz = new THREE.Color(e.haze); X.env = e; X.scene.background = hz; X.scene.fog.color.copy(hz); X.hemi.color.set(e.hs); X.hemi.groundColor.set(e.hg); X.sun.color.set(e.sun); X.sun.intensity = e.si; X.sunOff = e.off; X.shKey = ''; X.renderer.toneMappingExposure = e.exp; X.sea.material.color.set(e.sea); X.skyC.value.set(e.mid).lerp(new THREE.Color(e.hor), .35).convertSRGBToLinear(); X.hemi.intensity = (LITE ? .62 : .58) * e.hk;
    const gm = X.sky.geometry, p = gm.attributes.position, arr = gm.attributes.color.array, top = new THREE.Color(e.top), mid = new THREE.Color(e.mid), hor = new THREE.Color(e.hor), col = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const k = cl(p.getY(i) / 1200, 0, 1); col.copy(mid).lerp(top, Math.pow(k, .6)); if (p.getY(i) < 0) col.copy(hz); else col.lerp(hor, Math.pow(1 - k, 5)); arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; } gm.attributes.color.needsUpdate = true;
    X.sunSp.position.set(e.off[0], e.off[1], e.off[2]).normalize().multiplyScalar(1000); for (const c of X.clouds.children) c.material.opacity = e.cloud;
  }
  function stepFx(dt) {
    if (X.later && X.later.length) { for (const l of X.later) { l.t -= dt; if (l.t <= 0) l.f(); } X.later = X.later.filter(l => l.t > 0); }
    if (X.str && X.str.length) { for (const st of X.str) { st.t -= dt; st.vy -= 16 * dt; st.x += st.vx * dt; st.y += st.vy * dt; st.z += st.vz * dt; if (Math.random() < .7) puff(5, st.x, st.y, st.z, rs(.3), .6, rs(.3), .4 + st.s * .35); if (Math.random() < .8) puff(2, st.x, st.y, st.z, rs(.5), 0, rs(.5), .25 + st.s * .18); if (solidAt(st.x, st.y, st.z)) st.t = 0; } X.str = X.str.filter(st => st.t > 0); }
    if (X.flashT > 0) X.flashT -= dt;
    for (const m of X.balls) if (m.t > 0) { m.t -= dt; const k = 1 - m.t / m.max; m.mesh.scale.setScalar(m.r * 3.4 * (.35 + .65 * Math.sqrt(k))); m.mesh.material.opacity = (1 - k) * .95; if (m.t <= 0) m.mesh.visible = false; }
    for (const m of X.rings) if (m.t > 0) { m.t -= dt; const k = 1 - m.t / m.max; m.mesh.scale.setScalar(m.r * (.2 + k)); m.mesh.material.opacity = (1 - k) * .7; if (m.t <= 0) m.mesh.visible = false; }
    for (const m of X.marks) if (m.t > 0) { m.t -= dt; const k = m.t / m.max; m.mesh.scale.setScalar(m.r * (.25 + k * .75)); m.mesh.material.opacity = .5 + .5 * Math.sin(m.t * 20); m.mesh.rotation.z += dt * 2; if (m.t <= 0) m.mesh.visible = false; }
    for (const m of X.beams) if (m.t > 0) { m.t -= dt; const k = cl(m.t / m.max, 0, 1), w = m.w * (m.kind === 3 ? 1 : .4 + .6 * k) * (1 + Math.sin(X.t * 60) * .08); m.core.scale.set(w * .45, w * .45, m.len); m.glow.scale.set(w, w, m.len); m.core.material.opacity = k; m.glow.material.opacity = .55 * k; if (m.t <= 0) m.g.visible = false; }
    for (const f of X.flames) { f.t -= dt; if (Math.random() < dt * (LITE ? 9 : 18)) puff(Math.random() < .75 ? 2 : 5, f.x + rs(.5), f.y + rs(.3), f.z + rs(.5), rs(.4), 1.5 + Math.random() * 1.5, rs(.4), .7); } if (X.flames.length && X.flames[0].t <= 0) X.flames.shift();
    X.flash.intensity *= Math.max(0, 1 - (X.flashT > 0 ? 3.5 : 9) * dt) * (X.flashT > 0 ? .9 + Math.random() * .2 : 1); if (X.mz && X.mz.visible && (X.mzT -= dt) <= 0) X.mz.visible = false; X.shake = Math.max(0, X.shake - dt * 2.2); X.rec = Math.max(0, (X.rec || 0) - dt * 5);
  }
  /* ----- models, all built from simple shapes with painted panel textures ----- */
  /* ----- voxel models: every vehicle, person and gun is a grid of small cubes (10 cm on vehicles), sculpted with a few
     shapes, each cube its own shade, meshed with merged faces and soft corner shading, the same way as the town ----- */
  function voxModel(vs, x0, y0, z0, x1, y1, z1, pal, build) {
    const nx = Math.max(1, Math.round((x1 - x0) / vs)), ny = Math.max(1, Math.round((y1 - y0) / vs)), nz = Math.max(1, Math.round((z1 - z0) / vs)), V = new Uint8Array(nx * ny * nz);
    const rng = (a, b, o, n) => [Math.max(0, Math.floor((Math.min(a, b) - o) / vs + 1e-6)), Math.min(n - 1, Math.ceil((Math.max(a, b) - o) / vs - 1e-6) - 1)];
    const S = {
      // every cube in the box whose centre passes test gets colour c (a palette index, 0 to carve, or a function of the point); paint only recolours cubes already there
      fill(ax, ay, az, bx, by, bz, c, test, paint) { const [i0, i1] = rng(ax, bx, x0, nx), [j0, j1] = rng(ay, by, y0, ny), [k0, k1] = rng(az, bz, z0, nz);
        for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = x0 + (i + .5) * vs, py = y0 + (j + .5) * vs, pz = z0 + (k + .5) * vs, ix = i + nx * (j + ny * k);
          if (paint && !V[ix]) continue; if (test && !test(px, py, pz)) continue; V[ix] = typeof c === 'function' ? c(px, py, pz) : c; } },
      box(ax, ay, az, bx, by, bz, c, test) { S.fill(ax, ay, az, bx, by, bz, c, test); },
      paint(ax, ay, az, bx, by, bz, c, test) { S.fill(ax, ay, az, bx, by, bz, c, test, true); },
      ell(cx, cy, cz, rx, ry, rz, c, t2) { S.fill(cx - rx, cy - ry, cz - rz, cx + rx, cy + ry, cz + rz, c, (x, y, z) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 <= 1 && (!t2 || t2(x, y, z))); },
      // a round bar along an axis, centred on (p, q) in the other two axes, radius r tapering to r1
      cyl(ax, p, q, r, a0, a1, c, r1) { const R = Math.max(r, r1 === undefined ? r : r1), t = (a) => r + ((r1 === undefined ? r : r1) - r) * cl((a - a0) / (a1 - a0), 0, 1);
        if (ax === 'z') S.fill(p - R, q - R, a0, p + R, q + R, a1, c, (x, y, z) => (x - p) ** 2 + (y - q) ** 2 <= t(z) ** 2);
        else if (ax === 'x') S.fill(a0, p - R, q - R, a1, p + R, q + R, c, (x, y, z) => (y - p) ** 2 + (z - q) ** 2 <= t(x) ** 2);
        else S.fill(p - R, a0, q - R, p + R, a1, q + R, c, (x, y, z) => (x - p) ** 2 + (z - q) ** 2 <= t(y) ** 2); },
    };
    build(S);
    const geo = meshVox(V, nx, ny, nz, vs, x0, y0, z0, pal); geo.userData.vox = { V, nx, ny, nz, vs, x0, y0, z0, pal }; return geo;
  }
  /* vehicle models are meshed in slices 8 cubes deep (front to back), so a dent only rebuilds the slices it touched;
     the slices are joined into one mesh to keep it one draw */
  const VSL = 8;
  /* the inside of an aircraft: a model is solid cubes (only the outside is ever drawn), so when one breaks open it would
     look like a solid chunk. The first time a plane or helicopter is damaged, its insides are emptied, leaving a skin
     about 15 to 20 cm thick with a floor, ring frames along the body and rows of seats where there is room. Nothing
     changes until then, so an undamaged aircraft costs nothing extra to draw */
  // the hollow version of a model is worked out once (ahead of time while loading, see below) and copied in on the first hit
  function hollowV(me, vx, fw) { if (!vx.Vh) vx.Vh = hollowCore(vx, fw); me.userData.V.set(vx.Vh); const ds = me.userData.ds || (me.userData.ds = new Set()); for (let q = 0; q < Math.ceil(vx.nz / VSL); q++) ds.add(q); (X.vre || (X.vre = new Set())).add(me); }
  function hollowCore(vx, fw) { const V = vx.V.slice(), nx = vx.nx, ny = vx.ny, nz = vx.nz, vs = vx.vs, N = nx * ny * nz, T = Math.max(1, Math.round(.17 / vs));
    const D = new Uint8Array(N).fill(255), ix = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = ix(i, j, k); if (!V[q]) { D[q] = 0; continue; }
      if (i === 0 || j === 0 || k === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1 || !V[q - 1] || !V[q + 1] || !V[q - nx] || !V[q + nx] || !V[q - nx * ny] || !V[q + nx * ny]) D[q] = 1; }
    // only the body is hollowed: wings stay solid, so their lift is unchanged
    for (let q = 0; q < N; q++) if (D[q] === 255 && Math.abs(vx.x0 + ((q % nx) + .5) * vs) > fw) D[q] = 1;
    for (let p = 1; p <= T; p++) for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = ix(i, j, k); if (D[q] !== 255) continue; if (D[q - 1] === p || D[q + 1] === p || D[q - nx] === p || D[q + nx] === p || D[q - nx * ny] === p || D[q + nx * ny] === p) D[q] = p + 1; }
    // colours for the inside, from the model's own palette: its darkest for the floor and frames, the next for seats
    const lum = c => { if (typeof c !== 'string' || c.endsWith('!')) return 9; const n = parseInt(c.slice(1, 7), 16); return ((n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11) / 255; };
    const ord = (vx.pal || []).map((c, i) => [lum(c), i]).filter(p => p[1] > 0 && p[0] < 9).sort((a, b) => a[0] - b[0]), dark = ord.length ? ord[0][1] : 1, mid = ord.length > 1 ? ord[Math.min(ord.length - 1, 1)][1] : dark;
    const rib = Math.max(3, Math.round(1.1 / vs)), seatW = Math.max(1, Math.round(.45 / vs)), seatP = Math.max(3, Math.round(.85 / vs));
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { let floor = -1;
      for (let j = 0; j < ny; j++) { const q = ix(i, j, k); if (D[q] !== 255) continue; if (floor < 0) floor = j;
        const x = vx.x0 + (i + .5) * vs, edge = D[q - 1] <= T + 1 || D[q + 1] <= T + 1 || D[q + nx] <= T + 1, h = j - floor;
        if (h === 0) V[q] = dark;
        else if (k % rib === 0 && edge) V[q] = dark;
        else if (h >= 1 && h <= seatW && Math.abs(x) > .28 && k % seatP < Math.max(1, seatP - Math.round(.35 / vs))) V[q] = mid;
        else if (h === seatW + 1 && Math.abs(x) > .28 && k % seatP === 0) V[q] = mid;
        else V[q] = 0; } }
    return V; }
  function meshVox(V, nx, ny, nz, vs, x0, y0, z0, pal) { const sl = []; for (let k = 0; k < nz; k += VSL) sl.push(meshVoxArr(V, nx, ny, nz, vs, x0, y0, z0, pal, k, Math.min(nz, k + VSL))); const g = joinSlabs(sl); g.userData.vs = vs; g.userData.slabs = sl; return g; }
  function joinSlabs(sl) { let nv = 0, ni = 0; for (const a of sl) { nv += a.P.length / 3; ni += a.I.length; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let ov = 0, oi = 0;
    for (const a of sl) { P.set(a.P, ov * 3); N.set(a.N, ov * 3); C.set(a.C, ov * 3); for (let k = 0; k < a.I.length; k++) I[oi + k] = a.I[k] + ov; ov += a.P.length / 3; oi += a.I.length; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g; }
  function meshVoxArr(V, nx, ny, nz, vs, x0, y0, z0, pal, kA, kB) {
    const N = [nx, ny, nz], LO = [0, 0, kA], HI = [nx, ny, kB], P = [], C = [], Nn = [], Ix = [], q = [0, 0, 0], o = [x0, y0, z0], AOF = [.5, .7, .86, 1], JIT = [.92, 1, 1.07];
    const pk = pal.join('|'), PC = palCache.get(pk) || palCache.set(pk, { smooth: pal.map(h => !!h && h.endsWith('!')), col: pal.map(h => h ? new THREE.Color(h.replace('!', '')).convertSRGBToLinear() : null) }).get(pk), smooth = PC.smooth, col = PC.col;
    const at = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) ? 0 : V[x + nx * (y + ny * z)];
    const oc = () => at(q[0], q[1], q[2]) ? 1 : 0;
    for (let d = 0; d < 3; d++) { const u = (d + 1) % 3, v = (d + 2) % 3, Lu = LO[u], Lv = LO[v], Nu = HI[u] - Lu, Nv = HI[v] - Lv, mask = new Uint32Array(Nu * Nv);
      for (let dir = 1; dir >= -1; dir -= 2) for (let s = LO[d]; s < HI[d]; s++) { let cnt = 0;
        for (let j = 0; j < Nv; j++) for (let i = 0; i < Nu; i++) { q[d] = s; q[u] = i + Lu; q[v] = j + Lv; const c = at(q[0], q[1], q[2]); let key = 0;
          if (c) { q[d] = s + dir; if (!oc()) { const I2 = i + Lu, J2 = j + Lv; q[u] = I2 - 1; const l = oc(); q[u] = I2 + 1; const r = oc(); q[u] = I2; q[v] = J2 - 1; const b = oc(); q[v] = J2 + 1; const t = oc();
              q[u] = I2 - 1; q[v] = J2 - 1; const bl = oc(); q[u] = I2 + 1; const br = oc(); q[v] = J2 + 1; const tr = oc(); q[u] = I2 - 1; const tl = oc();
              const a0 = l && b ? 0 : 3 - (l + b + bl), a1 = r && b ? 0 : 3 - (r + b + br), a2 = r && t ? 0 : 3 - (r + t + tr), a3 = l && t ? 0 : 3 - (l + t + tl);
              q[d] = s; q[u] = I2; q[v] = J2; const h = smooth[c] ? 1 : ((Math.imul(q[0], 73856093) ^ Math.imul(q[1], 19349663) ^ Math.imul(q[2], 83492791)) >>> 0) % 3;
              key = c | h << 8 | (a0 | a1 << 2 | a2 << 4 | a3 << 6) << 10; } }
          mask[i + j * Nu] = key; if (key) cnt++; }
        if (!cnt) continue;
        for (let j = 0; j < Nv; j++) for (let i = 0; i < Nu;) { const key = mask[i + j * Nu]; if (!key) { i++; continue; }
          let w = 1, h = 1; while (i + w < Nu && mask[i + w + j * Nu] === key) w++; out: for (; j + h < Nv; h++) for (let k = 0; k < w; k++) if (mask[i + k + (j + h) * Nu] !== key) break out;
          for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) mask[i + a + (j + b) * Nu] = 0;
          const c = key & 255, jt = JIT[key >> 8 & 3], ak = key >> 10, ao = [ak & 3, ak >> 2 & 3, ak >> 4 & 3, ak >> 6 & 3], base = P.length / 3, cc = col[c], e0 = [0, 0, 0]; e0[d] = s + (dir > 0 ? 1 : 0); e0[u] = i + Lu; e0[v] = j + Lv;
          for (let k = 0; k < 4; k++) { const e = [e0[0], e0[1], e0[2]]; if (k === 1 || k === 2) e[u] += w; if (k >= 2) e[v] += h; P.push(o[0] + e[0] * vs, o[1] + e[1] * vs, o[2] + e[2] * vs); Nn.push(d === 0 ? dir : 0, d === 1 ? dir : 0, d === 2 ? dir : 0); const f = jt * AOF[ao[k]]; C.push(cc.r * f, cc.g * f, cc.b * f); }
          const fl = ao[0] + ao[2] < ao[1] + ao[3];
          if (dir > 0) { if (fl) Ix.push(base + 1, base + 2, base + 3, base + 1, base + 3, base); else Ix.push(base, base + 1, base + 2, base, base + 2, base + 3); } else { if (fl) Ix.push(base + 1, base + 3, base + 2, base + 1, base, base + 3); else Ix.push(base, base + 2, base + 1, base, base + 3, base + 2); }
          i += w; } } }
    return { P: new Float32Array(P), N: new Float32Array(Nn), C: new Float32Array(C), I: new Uint32Array(Ix) };
  }
  const palCache = new Map();
  // the shapes of everything: built once, shared by every copy
  function buildVoxGeos() {
    const camo = (a, b, c2) => (x, y, z) => { const n = vnoise(x * 1.1 + 3, z * 1.1 + y * .9, 11); return n < .36 ? b : n > .64 ? c2 : a; }, L = {};
    // the tank: hull (tracks, road wheels, skirts, sloped front, deck), turret, gun
    const TP = [null, '#5f6a44', '#3f482f', '#7d7552', '#2a2b2d', '#3e4044', '#4a4d50', '#8a8d90', '#33363a', '#ffe9a8!', '#a33a2c', '#4a3a30', '#6b4e33', '#7fb6d0!'], TC = camo(1, 2, 3);
    L.tankHull = voxModel(.1, -2.1, 0, -3, 2.1, 1.6, 3, TP, S => {
      for (const sg of [-1, 1]) { S.fill(sg * 1.3, 0, -2.95, sg * 1.95, 1.0, 2.95, (x, y, z) => ((Math.floor((z + 3) / .2) % 2) && (y < .12 || y > .88 || Math.abs(x) > 1.85)) ? 5 : 4, (x, y, z) => { const ez = Math.abs(z) - 2.45; return ez <= 0 || ez * ez + (y - .5) ** 2 <= .25; });
        for (const z of [-2.2, -1.1, 0, 1.1, 2.2]) { S.cyl('x', .42, z, .38, sg * 1.86, sg * 2.03, 6); S.cyl('x', .42, z, .14, sg * 1.95, sg * 2.08, 7); }
        S.box(sg * 1.32, .66, -2.65, sg * 2.0, 1.0, 2.7, TC); S.box(sg * 1.3, 1.0, -2.55, sg * 2.0, 1.1, 2.85, TC);
        S.box(sg * 1.55, 1.1, -2.55, sg * 1.8, 1.25, -2.42, 9); S.box(sg * 1.55, 1.1, 2.75, sg * 1.8, 1.2, 2.85, 10); S.box(sg * 1.45, 1.1, .3, sg * 1.9, 1.38, 1.6, 2); S.box(sg * 1.5, 1.38, .5, sg * 1.85, 1.42, 1.4, 8);
        S.cyl('z', sg * .75, 1.22, .11, 2.6, 2.95, 11); }
      S.fill(-1.3, .45, -2.7, 1.3, 1.5, 2.75, TC, (x, y, z) => z >= -1.9 || (y < 1.5 - (-1.9 - z) * .9 && y > .45 + (-1.9 - z) * .5));
      S.fill(-.9, 1.5, 1.2, .9, 1.6, 2.6, (x, y, z) => Math.floor((z + 3) / .1) % 2 ? 8 : 2);
      S.box(-1.25, 1.1, 2.5, -.85, 1.55, 2.85, 1); S.box(.85, 1.1, 2.5, 1.25, 1.55, 2.85, 1);
      for (let k = 0; k < 4; k++) S.paint(-1.0, .9 - k * .14, -2.8, 1.0, .96 - k * .14, -2.0, (x) => Math.floor((x + 3) / .3) % 2 ? 5 : 4); });
    L.tankTur = voxModel(.1, -1.3, -.5, -1.9, 1.3, 2.3, 1.9, TP, S => {
      S.cyl('y', 0, -.1, 1.02, -.48, .05, 8); S.cyl('y', 0, -.1, 1.1, -.5, -.38, 2);
      S.fill(-1.2, 0, -1.4, 1.2, .8, 1.5, TC, (x, y, z) => Math.abs(x) <= 1.2 - y * .35 - Math.max(0, -1.0 - z) * .6 - Math.max(0, z - 1.1) * .5 && z > -1.4 + y * .25);
      S.fill(-1.0, .2, 1.4, 1.0, .62, 1.85, 8, (x, y, z) => y < .3 || Math.abs(x) > .9 || z > 1.76); S.box(-.8, .3, 1.5, -.15, .55, 1.74, 12); S.box(.1, .3, 1.5, .7, .5, 1.74, 1);
      S.cyl('y', .45, .4, .32, .78, 1.0, TC); S.cyl('y', .45, .4, .24, .98, 1.06, 2); S.box(-.75, .78, .05, -.25, .86, .6, 2);
      S.box(-.5, .05, -1.8, .5, .65, -1.3, TC); for (const sg of [-1, 1]) S.box(sg * .92, .32, -1.2, sg * 1.18, .66, -.88, 8);
      S.box(.2, .78, -.95, .6, 1.02, -.6, 8); S.box(.24, .84, -.97, .56, .96, -.93, 13); S.box(-.98, .78, 1.15, -.88, 2.25, 1.25, 8); });
    L.tankGun = voxModel(.1, -.3, -.3, -3.8, .3, .3, .3, TP, S => { S.cyl('z', 0, 0, .15, -3.3, .2, 8); S.cyl('z', 0, 0, .22, -1.9, -1.3, 1); S.box(-.24, -.16, -3.65, .24, .16, -3.25, 8); S.cyl('z', 0, 0, .08, -3.8, -3.0, 0); });
    // the helicopter: body with a glass nose, tail boom and fin, engine, skids, stub wings with pods; rotors apart
    const HP = [null, '#5a6650', '#4a5444', '#2f4652', '#7da2b2', '#2c2f33', '#7b8186', '#c9a23a', '#a33a2c', '#d8d6cf'];
    L.heli = voxModel(.1, -2, 0, -3.2, 2, 3.4, 6.5, HP, S => {
      S.ell(0, 1.45, -.2, 1.05, 1.05, 2.4, (x, y) => y < 1.0 ? 2 : 1);
      S.paint(-1.2, 1.2, -2.8, 1.2, 2.6, -.75, (x, y, z) => Math.abs(x) < .06 || Math.abs(z + 1.55) < .06 ? 5 : y > 2.0 ? 4 : 3);
      S.paint(-1.2, 1.45, -.55, 1.2, 1.95, .45, (x, y, z) => Math.abs(z + .05) < .06 ? 5 : 3, (x) => Math.abs(x) > .85);
      S.cyl('z', 0, 1.75, .45, 1.6, 6.0, 1, .18); S.fill(-.06, 1.6, 5.3, .06, 3.1, 6.3, (x, y, z) => y > 2.7 ? (Math.floor(y / .1) % 2 ? 7 : 5) : 1, (x, y, z) => z > 5.4 + (y - 1.6) * .45);
      S.box(-.9, 1.7, 5.6, .9, 1.8, 6.1, 1); S.box(-.05, 3.0, 6.2, .05, 3.1, 6.32, 8);
      S.fill(-.55, 2.3, -.8, .55, 2.85, 1.1, 1, (x, y) => Math.abs(x) < .55 - Math.max(0, y - 2.6) * 1.5); S.box(-.45, 2.38, -.86, .45, 2.66, -.76, 5);
      for (const sg of [-1, 1]) { S.cyl('z', sg * .32, 2.56, .12, 1.0, 1.4, 5); S.cyl('z', sg * 1.0, .08, .07, -1.9, 1.6, 5); S.box(sg * 1.0, .08, -2.05, sg * 1.0 + .01, .2, -1.88, 5);
        for (const z of [-1.0, .8]) S.fill(sg * .7, .1, z - .05, sg * 1.05, 1.0, z + .05, 5, (x, y) => Math.abs(Math.abs(x) - (1.0 - (y - .1) * .33)) < .07);
        S.box(sg * 1.0, 1.25, -.3, sg * 1.75, 1.36, .5, 1); S.cyl('z', sg * 1.6, 1.04, .22, -.6, .8, 5); S.paint(sg * 1.35, .8, -.65, sg * 1.85, 1.3, -.45, 7); }
      S.ell(0, .62, -2.0, .26, .26, .26, 5); S.cyl('z', 0, .55, .06, -3.0, -2.0, 5); S.cyl('y', 0, 0, .12, 2.8, 3.15, 6);
      S.box(-.3, 1.0, 2.2, .3, 1.3, 2.25, 9); });
    L.rotor = voxModel(.1, -5.1, -.15, -5.1, 5.1, .15, 5.1, HP, S => { S.box(-5, -.05, -.17, 5, .05, .17, (x) => Math.abs(x) > 4.6 ? 7 : 5); S.box(-.17, -.05, -5, .17, .05, 5, (x, y, z) => Math.abs(z) > 4.6 ? 7 : 5); S.cyl('y', 0, 0, .28, -.15, .15, 6); });
    L.trotor = voxModel(.05, -.1, -.9, -.9, .1, .9, .9, HP, S => { S.box(-.03, -.85, -.08, .03, .85, .08, 5); S.box(-.03, -.08, -.85, .03, .08, .85, 5); S.cyl('x', 0, 0, .1, -.08, .08, 6); });
    // the jet: fuselage that narrows to a nose, canopy, intakes, swept wings, twin canted fins, tailplanes, nozzles, missiles, wheels
    const JP = [null, '#7d8794', '#9aa3ad', '#3a3f47', '#2e4450', '#7aa0b0', '#c8682e', '#d8d6cf', '#a33a2c', '#4a4540', '#6b7480'];
    L.jet = voxModel(.1, -4.6, 0, -5.7, 4.6, 3.3, 5.0, JP, S => {
      const RX = z => z < -3 ? .8 * Math.pow(Math.max(0, (z + 5.6) / 2.6), .75) : z > 2.6 ? .8 - (z - 2.6) * .1 : .8, RY = z => RX(z) * .82;
      S.fill(-.85, .3, -5.6, .85, 1.9, 4.6, (x, y, z) => z < -5.0 ? 3 : y < 1.0 ? 2 : (Math.abs(x) < .06 && Math.floor((z + 6) / .8) % 3 === 0 ? 10 : 1), (x, y, z) => (x / RX(z)) ** 2 + ((y - 1.1) / RY(z)) ** 2 <= 1);
      S.ell(0, 1.55, -2.5, .46, .44, 1.4, (x, y, z) => Math.abs(z + 2.0) < .06 ? 3 : y > 1.86 ? 5 : 4, (x, y) => y > 1.45);
      for (const sg of [-1, 1]) { S.fill(sg * .5, .62, -1.75, sg * 1.12, 1.32, .9, (x, y, z) => z < -1.6 ? 2 : 1, (x, y, z) => { const k = 1 - Math.max(0, z + .2) * .45; return ((x - sg * .83) / (.29 * k)) ** 2 + ((y - .97) / (.33 * k)) ** 2 <= 1; }); S.fill(sg * .5, .62, -1.8, sg * 1.12, 1.32, -1.45, (x, y, z) => z < -1.62 ? 0 : 3, (x, y, z) => ((x - sg * .83) / .2) ** 2 + ((y - .97) / .24) ** 2 <= 1);
        S.fill(sg * .55, 1.35, 2.3, sg * 1.5, 3.2, 4.5, (x, y) => y > 2.8 ? 6 : 1, (x, y, z) => { const cx = .72 + (y - 1.4) * .32; return Math.abs(Math.abs(x) - cx) < .07 && z > 2.6 + (y - 1.4) * .75 && z < 4.3 - (y - 1.4) * .1; });
        S.cyl('z', sg * .36, 1.05, .34, 4.1, 4.9, 9); S.cyl('z', sg * .36, 1.05, .2, 4.4, 5.0, 0);
        for (const mx of [2.6, 3.6]) { S.cyl('z', sg * mx, .86, .1, .2, 2.0, 7); S.cyl('z', sg * mx, .86, .1, -.2, .2, 8, .02); S.box(sg * mx - .02, .86, .4, sg * mx + .02, .98, .6, 3); }
        S.box(sg * .9, 0, 1.3, sg * .9 + .05, .7, 1.4, 3); S.cyl('x', .16, 1.35, .16, sg * .8, sg * 1.0, 3); }
      S.fill(-4.5, .98, -1.8, 4.5, 1.12, 2.4, (x) => { const a = Math.abs(x); return a > 3.9 ? 6 : a > 2.2 && a < 2.45 ? 6 : 1; }, (x, y, z) => { const a = Math.abs(x); return a >= .6 && a < 4.4 && z > -1.6 + (a - .6) * .75 && z < 2.3 - (a - .6) * .08; });
      S.fill(-2.6, 1.0, 2.9, 2.6, 1.1, 4.6, 1, (x, y, z) => { const a = Math.abs(x); return a > .6 && a < 2.5 && z > 3.0 + (a - .6) * .6 && z < 4.5; });
      S.box(-.03, 0, -2.85, .03, .7, -2.7, 3); S.cyl('x', .15, -2.78, .15, -.1, .1, 3); });
    // the boat: a V hull with a stripe, deck, cabin with windows, mast and radar, rails, torpedo tubes, engine; gun turret apart
    const BP = [null, '#d8d6cf', '#c8682e', '#7a2e26', '#3e4044', '#2e4450', '#8b9298', '#2a2b2d', '#b8bcc0', '#ffe9a8!', '#a33a2c'];
    const hw = (y, z) => { let w = 1.4 * cl((y + .45) / .8, 0, 1); if (z < -1.6) w *= Math.max(0, 1 - Math.pow((-1.6 - z) / 2.6, 1.6)); return w; };
    L.boat = voxModel(.1, -1.6, -.5, -4.3, 1.6, 3.3, 4.1, BP, S => {
      S.fill(-1.45, -.45, -4.2, 1.45, .9, 3.6, (x, y) => y < .05 ? 3 : y > .38 && y < .52 ? 2 : 1, (x, y, z) => Math.abs(x) <= hw(y, z) + .02);
      S.fill(-1.3, .6, -3.0, 1.3, .9, 3.45, (x, y) => y < .7 ? 4 : 0, (x, y, z) => Math.abs(x) <= hw(y, z) - .15);
      S.box(-.95, .7, .4, .95, 1.9, 2.6, 1); S.paint(-1, 1.3, .3, 1, 1.7, 2.7, (x, y, z) => Math.abs(x) < .06 && z < .5 ? 1 : 5, (x, y, z) => z < .5 || Math.abs(x) > .9);
      S.box(-1.05, 1.9, .3, 1.05, 2.0, 2.7, 2); S.box(-.05, 2.0, 2.0, .05, 3.0, 2.1, 6); S.box(-.45, 2.95, 2.0, .45, 3.05, 2.1, 7); S.box(-.05, 3.05, 2.0, .05, 3.15, 2.1, 9);
      for (const sg of [-1, 1]) { for (let z = -3.0; z <= .2; z += .1) { const x = sg * (hw(.85, z) - .08); if (Math.abs(x) < .1) continue; if (Math.round(z * 10) % 5 === 0) S.box(x - .03, .9, z - .03, x + .03, 1.25, z + .03, 8); S.box(x - .04, 1.2, z - .05, x + .04, 1.28, z + .05, 8); }
        S.cyl('z', sg * 1.15, 1.02, .18, -1.8, .6, 6); S.cyl('z', sg * 1.15, 1.02, .1, -1.9, -1.6, 7); S.box(sg * 1.38, .55, -.3, sg * 1.44, .7, -.1, sg > 0 ? 10 : 9); }
      S.box(-.4, .2, 3.5, .4, 1.25, 3.95, 7); S.box(-.3, 1.25, 3.55, .3, 1.35, 3.9, 6); });
    L.boatTur = voxModel(.1, -.6, 0, -.6, .6, .5, .6, BP, S => { S.cyl('y', 0, 0, .5, 0, .4, 6); S.cyl('y', 0, 0, .3, .38, .45, 7); });
    L.boatGun = voxModel(.05, -.45, -.3, -1.9, .45, .35, .45, BP, S => { S.box(-.25, -.2, -.4, .25, .2, .4, 7); S.box(-.4, -.25, -.6, .4, .3, -.5, 6); for (const sg of [-1, 1]) { S.cyl('z', sg * .12, 0, .06, -1.85, -.3, 7); S.cyl('z', sg * .12, 0, .08, -1.85, -1.65, 6); } });
    // the other types each have their own build: a six-wheeled light tank, a heavy tank with skirts and block armour,
    // a bubble-nosed scout helicopter, a twin-rotor lifter, a delta-wing interceptor and a four-engine bomber
    const LTP = [null, '#b39b6a', '#8f7a50', '#c9b27e', '#2a2b2d', '#3e4044', '#6b6e72', '#8a8d90', '#33363a', '#ffe9a8!', '#a33a2c'];
    L.ltankHull = voxModel(.1, -1.7, 0, -2.7, 1.7, 1.5, 2.7, LTP, S => {
      S.fill(-1.35, .5, -2.6, 1.35, 1.35, 2.6, (x, y, z) => y < .68 ? 2 : Math.abs(y - 1.0) < .06 ? 3 : 1, (x, y, z) => Math.abs(x) < 1.35 - Math.max(0, y - 1.0) * .7 && z > -2.6 + Math.max(0, y - .8) * 1.4 && z < 2.6 - Math.max(0, y - 1.1) * .8);
      for (const z of [-1.75, 0, 1.75]) for (const sg of [-1, 1]) { S.cyl('x', .5, z, .5, sg * 1.12, sg * 1.62, 4); S.cyl('x', .5, z, .2, sg * 1.5, sg * 1.67, 6); S.box(sg * 1.3, .95, z - .62, sg * 1.62, 1.03, z + .62, 2); }
      for (const sg of [-1, 1]) { S.box(sg * .55, .8, -2.66, sg * .9, .92, -2.5, 9); S.box(sg * .9, .9, 2.45, sg * 1.15, 1.25, 2.68, 8); S.cyl('z', sg * 1.05, 1.42, .08, 1.2, 2.3, 7); }
      S.box(-.7, 1.35, .9, .7, 1.45, 1.9, (x, y, z) => Math.floor((z + 3) / .2) % 2 ? 8 : 2); });
    L.ltankTur = voxModel(.1, -.9, -.1, -1.0, .9, 1.3, 1.1, LTP, S => { S.cyl('y', 0, 0, .8, -.05, .5, 1); S.cyl('y', 0, 0, .62, .45, .62, 3); S.cyl('y', .3, .25, .22, .6, .72, 2);
      S.box(-.6, .1, -.95, -.32, .38, -.72, 8); S.box(.5, .6, .55, .56, 1.25, .61, 8); S.box(-.75, .05, .5, .75, .45, 1.05, 2); });
    L.ltankGun = voxModel(.05, -.15, -.15, -3.25, .15, .15, .25, LTP, S => { S.cyl('z', 0, 0, .08, -3.0, .2, 5); S.cyl('z', 0, 0, .12, -3.2, -2.9, 8); S.cyl('z', 0, 0, .14, -.3, .2, 1); });
    const HTP = [null, '#5d5f58', '#45473f', '#76735f', '#2a2b2d', '#3e4044', '#4a4d50', '#8a8d90', '#33363a', '#ffe9a8!', '#a33a2c'];
    L.htankHull = voxModel(.1, -2.35, 0, -3.4, 2.35, 1.9, 3.4, HTP, S => {
      for (const sg of [-1, 1]) { S.fill(sg * 1.45, 0, -3.3, sg * 2.2, 1.1, 3.3, (x, y, z) => ((Math.floor((z + 4) / .2) % 2) && (y < .12 || y > .98)) ? 5 : 4, (x, y, z) => { const ez = Math.abs(z) - 2.8; return ez <= 0 || ez * ez + (y - .55) ** 2 <= .3; });
        for (let k = 0; k < 7; k++) S.cyl('x', .45, -2.7 + k * .9, .4, sg * 2.0, sg * 2.24, 6);
        S.box(sg * 1.5, .55, -3.0, sg * 2.32, 1.3, 3.0, (x, y, z) => Math.floor((z + 4) / .6) % 2 ? 1 : 3); S.box(sg * 1.45, 1.3, -3.1, sg * 2.3, 1.42, 3.2, 2);
        S.cyl('z', sg * 1.0, 1.6, .14, 3.0, 3.38, 8); }
      S.fill(-1.5, .45, -3.3, 1.5, 1.8, 3.3, 1, (x, y, z) => z >= -2.2 || (y < 1.8 - (-2.2 - z) * .85 && y > .45 + (-2.2 - z) * .45));
      for (let x = -1.3; x < 1.3; x += .45) S.box(x, 1.25, -3.05 + (1.25 - .9) * .2, x + .38, 1.55, -2.7, 3);
      S.fill(-1.1, 1.8, 1.6, 1.1, 1.9, 3.1, (x, y, z) => Math.floor((z + 4) / .1) % 2 ? 8 : 2); });
    L.htankTur = voxModel(.1, -1.7, -.2, -2.3, 1.7, 1.5, 2.6, HTP, S => {
      S.fill(-1.6, 0, -2.0, 1.6, 1.0, 2.5, 1, (x, y, z) => Math.abs(x) <= 1.6 - Math.max(0, -1.1 - z) * .95 - y * .15 && z < 2.5 - y * .2);
      for (const sg of [-1, 1]) { S.fill(sg * .5, .05, -2.2, sg * 1.5, .9, -1.2, 3, (x, y, z) => Math.abs(x) < 1.5 - Math.max(0, -1.6 - z) * 1.1); S.cyl('z', sg * 1.55, .7, .1, .4, 1.2, 8); S.cyl('z', sg * 1.58, .45, .1, .4, 1.2, 8); }
      S.cyl('y', .65, .7, .38, 1.0, 1.3, 2); S.box(.5, 1.3, .5, .55, 1.45, 1.0, 8); S.box(-1.0, 1.0, .1, -.5, 1.2, .5, 8); S.box(-.95, 1.05, .05, -.55, 1.15, .1, 9); S.box(-1.3, 1.0, 2.0, -1.24, 1.5, 2.06, 8); });
    L.htankGun = voxModel(.1, -.4, -.4, -5.1, .4, .4, .4, HTP, S => { S.cyl('z', 0, 0, .2, -4.7, .3, 5); S.cyl('z', 0, 0, .3, -3.1, -2.3, 1); S.box(-.32, -.24, -5.05, .32, .24, -4.6, 8); S.box(-.42, -.42, -.4, .42, .42, .35, 1); });
    const SHP = [null, '#d8a83a', '#a87e22', '#2f4652', '#8fc0d4', '#2c2f33', '#7b8186', '#e8e6df', '#a33a2c'];
    L.sheli = voxModel(.1, -1.5, 0, -2.3, 1.5, 2.7, 5.6, SHP, S => {
      S.ell(0, 1.35, -.5, .95, 1.0, 1.4, (x, y, z) => y < .72 || z > .5 ? 1 : Math.abs(x) < .05 ? 5 : 4);
      S.box(-.5, 1.95, -.1, .5, 2.35, 1.1, 1); S.cyl('y', 0, 0, .1, 2.3, 2.65, 6); S.cyl('z', 0, 1.7, .2, .6, 5.1, 1, .1);
      S.fill(-.05, 1.6, 4.5, .05, 2.8, 5.4, (x, y) => y > 2.4 ? 8 : 1, (x, y, z) => z > 4.65 + (y - 1.6) * .45); S.box(-.7, 1.62, 4.2, .7, 1.7, 4.55, 2);
      for (const sg of [-1, 1]) { S.cyl('z', sg * .8, .08, .06, -1.7, 1.3, 5); S.cyl('z', sg * .8, .08, .06, -1.9, -1.7, 5, .02); for (const z of [-.9, .7]) S.fill(sg * .45, .1, z - .05, sg * .85, .8, z + .05, 5, (x, y) => Math.abs(Math.abs(x) - (.8 - (y - .1) * .4)) < .07); S.box(sg * .9, .9, -.3, sg * 1.2, 1.1, .3, 6); } });
    const HLP = [null, '#6f7a5c', '#525b44', '#3a5560', '#7da2b2', '#2c2f33', '#7b8186', '#c9a23a', '#a33a2c'];
    L.hheli = voxModel(.1, -1.7, 0, -4.4, 1.7, 3.7, 5.4, HLP, S => {
      S.fill(-1.3, .45, -3.4, 1.3, 2.6, 5.0, (x, y, z) => y < .75 ? 2 : Math.abs(y - 1.95) < .14 && Math.abs(x) > 1.15 && Math.floor((z + 4) / .55) % 2 ? 3 : 1, (x, y) => (Math.max(0, Math.abs(x) - .85)) ** 2 + (Math.max(0, Math.abs(y - 1.55) - .65)) ** 2 < .2);
      S.ell(0, 1.55, -3.4, 1.25, 1.05, 1.0, (x, y, z) => y > 1.75 && z < -3.3 ? (Math.abs(x) < .05 ? 5 : 4) : 1); S.paint(-1.4, .4, 4.6, 1.4, 2.7, 5.1, 2);
      S.box(-.45, 2.45, -3.0, .45, 3.0, -2.0, 1); S.fill(-.55, 2.4, 3.2, .55, 3.6, 4.9, 1, (x, y, z) => z > 3.2 + (y - 2.4) * .35); S.box(-.4, 2.6, -1.5, .4, 2.85, 3.0, 2);
      for (const sg of [-1, 1]) { S.box(sg * 1.2, .5, -1.4, sg * 1.6, 1.15, 2.6, 2); for (const z of [-2.6, 3.6]) S.cyl('x', .32, z, .32, sg * 1.0, sg * 1.35, 5); S.box(sg * 1.25, 1.2, -.6, sg * 1.3, 1.9, .4, 7); } });
    const IP = [null, '#a9b4c2', '#c4ccd6', '#3a3f47', '#2e4450', '#7aa0b0', '#3b6fb0', '#d8d6cf', '#a33a2c', '#4a4540'];
    L.ijet = voxModel(.1, -3.3, 0, -6.6, 3.3, 3.0, 4.8, IP, S => {
      const RX = z => z < -2 ? .72 * Math.pow(Math.max(0, (z + 6.5) / 4.5), .8) : z > 3.4 ? .72 - (z - 3.4) * .15 : .72;
      S.fill(-.8, .3, -6.5, .8, 1.9, 4.6, (x, y, z) => z < -6.0 ? 3 : y < .95 ? 2 : 1, (x, y, z) => (x / RX(z)) ** 2 + ((y - 1.1) / (RX(z) * .8)) ** 2 <= 1);
      S.ell(0, 1.5, -3.2, .4, .42, 1.3, (x, y, z) => y > 1.8 ? 5 : 4, (x, y) => y > 1.4);
      S.fill(-3.2, .95, -2.4, 3.2, 1.08, 4.0, (x, y, z) => { const a = Math.abs(x); return a > 2.9 || z > 3.75 ? 6 : 1; }, (x, y, z) => { const a = Math.abs(x); return a >= .5 && z > -2.2 + a * 1.85 && z < 4.0; });
      S.fill(-.06, 1.4, 1.6, .06, 3.0, 4.3, (x, y) => y > 2.6 ? 6 : 1, (x, y, z) => z > 1.9 + (y - 1.4) * 1.05 && z < 4.3);
      S.cyl('z', 0, 1.05, .45, 3.9, 4.75, 9); S.cyl('z', 0, 1.05, .3, 4.3, 4.8, 0); for (const sg of [-1, 1]) { S.box(sg * .55, .6, -1.6, sg * .95, 1.15, .6, 1); S.box(sg * .58, .66, -1.66, sg * .9, 1.1, -1.5, 3); S.cyl('z', sg * 3.05, .9, .08, -.2, 1.8, 7); } });
    const BJP = [null, '#5c6069', '#6f747e', '#2c3036', '#2e4450', '#7aa0b0', '#c8682e', '#d8d6cf', '#a33a2c', '#3a3d43', '#4f535b'];
    L.bjet = voxModel(.1, -6.3, 0, -6.2, 6.3, 3.8, 6.2, BJP, S => {
      const RX = z => z < -3.6 ? 1.05 * Math.pow(Math.max(0, (z + 6.1) / 2.5), .6) : z > 3.6 ? 1.05 - (z - 3.6) * .3 : 1.05;
      S.fill(-1.1, .3, -6.1, 1.1, 2.5, 6.1, (x, y, z) => y < .75 && z > -1.2 && z < 2.2 ? (Math.abs(x) < .05 ? 9 : 3) : y < .9 ? 2 : 1, (x, y, z) => (x / RX(z)) ** 2 + ((y - 1.4) / RX(z)) ** 2 <= 1);
      S.paint(-1.2, 1.75, -5.2, 1.2, 2.6, -4.0, (x, y, z) => Math.abs(x) < .05 ? 3 : 4);
      S.fill(-6.2, 1.3, -1.0, 6.2, 1.46, 1.8, (x) => Math.abs(x) > 5.6 ? 6 : 1, (x, y, z) => { const a = Math.abs(x); return a >= .9 && z > -.9 + a * .14 && z < 1.8 - a * .06; });
      for (const ex of [2.1, 3.9]) for (const sg of [-1, 1]) { const x = sg * ex; S.box(x - .06, 1.15, -.6, x + .06, 1.32, .6, 10); }
      S.fill(-.08, 1.9, 3.6, .08, 3.7, 6.0, (x, y) => y > 3.3 ? 6 : 1, (x, y, z) => z > 3.9 + (y - 1.9) * .7);
      S.fill(-2.6, 2.0, 4.2, 2.6, 2.12, 5.9, 1, (x, y, z) => { const a = Math.abs(x); return a > .3 && z > 4.4 + a * .3; }); });
    // the cars: a hatchback, a pickup with an open bed, an armoured truck with a gun on the roof (front is -z)
    const carM = (P, o) => voxModel(.1, -o.hw - .1, 0, -o.len - .2, o.hw + .1, o.top + .1, o.len + .2, P, S => {
      const arch = (x, y, z) => Math.abs(x) < o.hw - .34 || !o.wz.some(wz => (z - wz) ** 2 + (y - o.r) ** 2 < (o.r + .1) ** 2), nose = o.nose || .4;
      S.fill(-o.hw, o.r * .5, -o.len, o.hw, o.belt, o.len, (x, y) => y < o.r * .5 + .2 ? 6 : Math.abs(y - (o.belt - .12)) < .05 && o.stripe ? 11 : 1, (x, y, z) => arch(x, y, z) && y < o.belt - Math.max(0, -o.len + nose - z) * .9 - Math.max(0, z - o.len + .25) * .6);
      S.fill(-o.hw + .06, o.belt, o.c0, o.hw - .06, o.top, o.c1, (x, y, z) => y > o.top - .12 || y < o.belt + .08 || Math.abs(z - o.bp) < .07 || (o.slit && !(z < o.c0 + .7 && Math.abs(y - o.belt - .32) < .1)) ? 1 : 3,
        (x, y, z) => z > o.c0 + (y - o.belt) * o.ws && z < o.c1 - (y - o.belt) * o.rs && Math.abs(x) < o.hw - .06 - (y - o.belt) * (o.tw || .18));
      if (o.bed) S.fill(-o.hw, o.belt, o.c1, o.hw, o.belt + .38, o.len, (x, y) => y > o.belt + .3 ? 6 : 1, (x, y, z) => Math.abs(x) > o.hw - .12 || z > o.len - .12);
      for (const wz of o.wz) for (const sg of [-1, 1]) { S.cyl('x', o.r, wz, o.r, sg * (o.hw - .3), sg * (o.hw + .04), 4); S.cyl('x', o.r, wz, o.r * .48, sg * (o.hw - .04), sg * (o.hw + .08), 5); }
      for (const sg of [-1, 1]) { S.box(sg * (o.hw - .4), o.belt - nose * .9 - .2, -o.len - .06, sg * (o.hw - .1), o.belt - nose * .9 - .06, -o.len + .06, 7); S.box(sg * (o.hw - .36), o.belt - .32, o.len - .06, sg * (o.hw - .08), o.belt - .14, o.len + .06, 8); }
      S.box(-o.hw - .04, o.r * .5, -o.len - .14, o.hw + .04, o.r * .5 + .22, -o.len + .08, 6); S.box(-o.hw - .04, o.r * .5, o.len - .08, o.hw + .04, o.r * .5 + .22, o.len + .14, 6);
      if (o.slit) { for (const sg of [-1, 1]) S.box(sg * (o.hw - .02), o.belt - .3, -o.len + .6, sg * (o.hw + .06), o.belt + .9, o.len - .5, 10, (x, y, z) => Math.floor((z + 9) / .5) % 2 === 0); S.box(-o.hw + .2, o.top, -o.len + .9, o.hw - .2, o.top + .08, o.len - .9, 10); } });
    const CP = (b, d) => [null, b, d, '#6fa8c4', '#232427', '#9aa0a6', '#3c3f44', '#ffe9a8!', '#c23a2a', '#2b2d31', '#5d646a', '#e8e6df'];
    L.car = carM(CP('#2f74c0', '#245a96'), { hw: .9, len: 1.95, r: .34, wz: [-1.25, 1.2], belt: .85, c0: -.55, c1: 1.85, top: 1.5, ws: .85, rs: .45, bp: .55, stripe: 1 });
    L.truck = carM(CP('#b8442e', '#8e3322'), { hw: 1.02, len: 2.5, r: .44, wz: [-1.55, 1.65], belt: 1.1, c0: -.65, c1: .75, top: 1.9, ws: .7, rs: .1, bp: .3, bed: 1, nose: .3 });
    L.armor = carM(CP('#5f6a50', '#465039'), { hw: 1.15, len: 2.6, r: .5, wz: [-1.65, 1.6], belt: 1.4, c0: -1.9, c1: 2.6, top: 2.4, ws: .45, rs: 0, bp: 9, slit: 1, nose: .25, tw: .1 });
    // the guns in your hands (2 cm cubes)
    const GP = [null, '#4d5258', '#8a9097', '#c8682e', '#6b7650', '#e0ded7', '#5ff0ff!', '#2a2c30', '#8a6440', '#c9a23a'];
    L.rifle = voxModel(.02, -.06, -.26, -.74, .06, .14, .56, GP, S => {
      S.box(-.045, -.065, -.27, .045, .065, .27, 1); S.cyl('z', 0, .02, .028, -.72, -.25, 7); S.box(-.05, -.05, -.5, .05, .05, -.25, (x, y, z) => Math.floor((z + 1) / .04) % 2 ? 2 : 1);
      S.fill(-.03, -.25, -.14, .03, -.06, .0, 1, (x, y, z) => z > -.12 + (-.06 - y) * .3 && z < -.02 + (-.06 - y) * .3); S.fill(-.035, -.22, .06, .035, -.06, .2, 7, (x, y, z) => z > .08 + (-.06 - y) * .3 && z < .16 + (-.06 - y) * .3);
      S.box(-.04, -.06, .27, .04, .04, .52, 8); S.box(-.045, -.08, .5, .045, .06, .55, 7); S.box(-.05, -.05, -.5, .05, .05, -.25, 8); S.box(-.03, .065, -.2, .03, .085, .15, 7); S.box(-.02, .085, .08, .02, .12, .12, 1); S.box(-.01, .04, -.67, .01, .1, -.63, 1); S.box(.044, -.02, -.2, .05, .02, .05, 3); });
    L.tube = voxModel(.02, -.14, -.22, -.66, .16, .2, .58, GP, S => {
      S.cyl('z', 0, .02, .09, -.55, .45, 4); S.cyl('z', 0, .02, .11, -.62, -.48, 1); S.cyl('z', 0, .02, .1, .4, .56, 1, .12); S.cyl('z', 0, .02, .065, -.66, -.3, 0); S.paint(-.12, -.1, -.22, .12, .14, -.12, 9);
      S.box(-.03, -.2, -.05, .03, -.07, .05, 1); S.box(.07, .1, -.15, .13, .18, .05, 1); S.box(.08, .11, -.17, .12, .17, -.15, 6); });
    L.beam = voxModel(.02, -.08, -.24, -.8, .08, .12, .34, GP, S => {
      S.box(-.06, -.07, -.32, .06, .07, .3, (x, y) => Math.abs(x) > .05 && y < 0 ? 2 : 5); S.box(-.065, .06, -.3, .065, .085, .25, 6); S.cyl('z', 0, 0, .035, -.75, -.3, 2);
      for (let k = 0; k < 3; k++) S.cyl('z', 0, 0, .075, -.44 - k * .1, -.38 - k * .1, 6); S.box(-.035, -.22, .08, .035, -.06, .17, 1); });
    // one model per weapon, all held the same way: barrel toward -z, stock toward +z
    const WP = [null, '#4d5258', '#8a9097', '#c8682e', '#6b7650', '#e0ded7', '#5ff0ff!', '#2a2c30', '#8a6440', '#c9a23a', '#b33a2c', '#ff8a2e!', '#b07cff!', '#3a6ea8', '#ffd84a', '#5f8f3a', '#7dff6a!', '#ff4a3a!'];
    L.w_rifle = L.rifle; L.w_rocket = L.tube; L.w_cutter = L.beam;
    L.w_shotgun = voxModel(.02, -.07, -.24, -.76, .07, .12, .56, WP, S => {
      S.cyl('z', 0, .035, .03, -.74, -.1, 7); S.cyl('z', 0, -.025, .03, -.74, -.1, 7); S.box(-.05, -.06, -.1, .05, .07, .26, 1); S.box(-.045, -.07, -.5, .045, -.04, -.22, 8);
      for (let z = -.48; z < -.24; z += .06) S.box(-.05, -.072, z, .05, -.065, z + .02, 7); S.box(-.04, -.05, .26, .04, .05, .54, 8); S.box(-.045, -.07, .5, .045, .06, .55, 7);
      for (let k = 0; k < 4; k++) S.box(.05, .0, -.02 + k * .05, .07, .04, .02 + k * .05, 10); S.fill(-.03, -.22, .08, .03, -.06, .18, 8, (x, y, z) => z > .1 + (-.06 - y) * .3 && z < .17 + (-.06 - y) * .3); S.box(-.012, .07, -.7, .012, .095, -.66, 9); });
    L.w_sticky = voxModel(.02, -.12, -.24, -.66, .12, .2, .5, WP, S => {
      S.cyl('z', 0, 0, .06, -.5, .3, 15); S.cyl('z', 0, 0, .09, -.64, -.5, 15, .06); S.cyl('z', 0, 0, .065, -.66, -.52, 7);
      S.cyl('y', 0, -.08, .085, .04, .19, 16); S.cyl('y', 0, -.08, .095, .03, .06, 1); S.cyl('y', 0, -.08, .095, .17, .2, 1); for (const a of [0, 2.1, 4.2]) S.ell(Math.cos(a) * .07, .12, -.08 + Math.sin(a) * .07, .025, .025, .025, 16);
      S.ell(.05, -.03, -.62, .025, .025, .025, 16); S.ell(-.04, .04, -.63, .02, .02, .02, 16); S.box(-.03, -.22, .08, .03, -.06, .18, 1); S.box(-.04, -.05, .3, .04, .05, .5, 1); });
    L.w_sniper = voxModel(.02, -.06, -.26, -.98, .06, .2, .6, WP, S => {
      S.cyl('z', 0, .01, .018, -.96, -.25, 7); S.box(-.03, -.015, -.98, .03, .035, -.9, 1); S.box(-.045, -.06, -.28, .045, .06, .24, 13); S.box(-.04, -.055, .24, .04, .05, .58, 7);
      S.cyl('z', 0, .12, .03, -.2, .12, 7); S.cyl('z', 0, .12, .042, -.26, -.18, 7); S.cyl('z', 0, .12, .036, .1, .16, 7); S.box(-.008, .06, -.06, .008, .09, -.02, 1); S.box(-.008, .06, .06, .008, .09, .1, 1); S.ell(0, .12, -.265, .028, .028, .006, 6);
      S.fill(-.03, -.24, .06, .03, -.06, .15, 7, (x, y, z) => z > .08 + (-.06 - y) * .3 && z < .15 + (-.06 - y) * .3); S.box(-.03, -.2, -.6, -.02, -.02, -.58, 2); S.box(.02, -.2, -.6, .03, -.02, -.58, 2); });
    L.w_glaunch = voxModel(.02, -.12, -.24, -.6, .12, .14, .5, WP, S => {
      S.cyl('z', 0, 0, .07, -.58, -.2, 1); S.cyl('z', 0, 0, .05, -.6, -.3, 7); S.cyl('z', 0, -.01, .105, -.2, .06, 3); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; S.cyl('z', Math.cos(a) * .07, -.01 + Math.sin(a) * .07, .025, -.21, .07, 7); }
      S.box(-.05, -.06, .06, .05, .06, .24, 1); S.box(-.045, -.05, .24, .045, .04, .48, 8); S.box(-.03, -.22, .1, .03, -.06, .2, 1); S.box(-.02, .07, -.5, .02, .11, -.44, 14); });
    L.w_minigun = voxModel(.02, -.13, -.26, -.8, .13, .16, .44, WP, S => {
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; S.cyl('z', Math.cos(a) * .055, Math.sin(a) * .055, .018, -.78, -.12, 7); } S.cyl('z', 0, 0, .085, -.62, -.58, 2); S.cyl('z', 0, 0, .085, -.3, -.26, 2);
      S.box(-.09, -.09, -.14, .09, .09, .26, 1); S.box(-.095, .02, -.1, .095, .05, .2, 3); S.box(.09, -.07, -.06, .13, .04, .16, 9); for (let z = -.04; z < .16; z += .04) S.box(.1, -.18, z, .12, -.07, z + .02, 14);
      S.box(-.03, -.24, .05, .03, -.09, .14, 7); S.box(-.02, .09, -.04, .02, .15, .08, 7); });
    L.w_charge = voxModel(.02, -.12, -.24, -.34, .12, .3, .3, WP, S => {
      S.box(-.1, -.12, -.3, .1, .1, .1, (x, y, z) => (Math.floor((x + z + 1) / .05) % 2) ? 14 : 7); S.box(-.11, -.13, -.32, .11, -.1, .12, 7); S.ell(0, .12, -.2, .035, .025, .035, 17); S.box(-.012, .1, .02, .012, .28, .04, 2); S.ell(0, .29, .03, .018, .018, .018, 17);
      S.box(-.08, -.05, -.33, .08, .05, -.31, 5); S.box(-.03, -.24, -.02, .03, -.12, .08, 1); });
    L.w_mortar = voxModel(.02, -.12, -.24, -.36, .12, .34, .3, WP, S => {
      S.box(-.1, -.14, -.25, .1, .1, .12, 15); S.box(-.08, -.06, -.27, .08, .06, -.25, 7); for (let k = 0; k < 3; k++) S.box(-.06 + k * .05, -.1, -.26, -.03 + k * .05, -.08, -.25, 14); S.ell(0, .02, -.26, .04, .04, .008, 16);
      S.box(.05, .1, .0, .07, .33, .02, 7); S.ell(.06, .33, .01, .015, .015, .015, 10); S.box(-.11, -.1, -.1, -.1, .05, .05, 7); S.box(-.03, -.24, -.02, .03, -.14, .08, 1); });
    L.w_lance = voxModel(.02, -.1, -.24, -.95, .1, .14, .44, WP, S => {
      S.box(-.06, -.07, -.3, .06, .07, .3, 5); S.box(-.065, -.075, -.28, .065, -.06, .26, 9); for (const sg of [-1, 1]) S.box(sg * .025, -.035, -.93, sg * .065, .035, -.3, 5);
      for (let k = 0; k < 5; k++) S.box(-.075, -.06, -.85 + k * .11, .075, .06, -.82 + k * .11, 12); S.cyl('z', 0, 0, .018, -.9, -.3, 12); S.box(-.035, -.22, .08, .035, -.06, .17, 1); S.box(-.03, .07, -.15, .03, .12, .1, 9); });
    L.w_orbital = voxModel(.02, -.13, -.24, -.4, .13, .24, .3, WP, S => {
      for (const sg of [-1, 1]) { S.cyl('z', sg * .055, 0, .05, -.36, .1, 1); S.ell(sg * .055, 0, -.37, .04, .04, .01, 17); } S.box(-.06, -.04, -.2, .06, .04, .02, 7); S.cyl('y', 0, .02, .02, .04, .14, 2); S.ell(0, .18, .02, .08, .015, .08, 5, (x, y) => y < .19);
      S.box(-.03, -.24, -.02, .03, -.06, .08, 1); S.box(.06, .02, -.1, .08, .06, -.06, 14); });
    return L;
  }
  /* ----- the newer types (an airliner, a propeller fighter, a ground attack jet, artillery, flak and rocket tanks, a motor
     yacht), built the first time one is needed so they cost nothing at startup ----- */
  const VG2 = {}, vg2 = n => VG2[n] || (VG2[n] = MK2[n]());
  // a tracked hull: tracks with road wheels and skirts, a hull with a sloped front, a deck with a grille
  function trackHull(P, o) { const hw = o.hw, L = o.len, H = o.h, tw = o.tw || .62, C = o.c || 1, ih = hw - tw;
    return voxModel(.1, -hw - .1, 0, -L - .1, hw + .1, H + .25, L + .1, P, S => {
      for (const sg of [-1, 1]) {
        S.fill(sg * ih, 0, -L + .05, sg * hw, .95, L - .05, (x, y, z) => ((Math.floor((z + 9) / .2) % 2) && (y < .12 || y > .83 || Math.abs(x) > hw - .08)) ? 5 : 4, (x, y, z) => { const ez = Math.abs(z) - (L - .5); return ez <= 0 || ez * ez + (y - .48) ** 2 <= .22; });
        const nw = Math.max(4, Math.round(L * 2 / 1.1)); for (let k = 0; k < nw; k++) { const z = -L + .75 + k * (2 * L - 1.5) / (nw - 1); S.cyl('x', .4, z, .36, sg * (ih + .05), sg * (hw + .02), 6); S.cyl('x', .4, z, .13, sg * (hw - .05), sg * (hw + .06), 7); }
        S.box(sg * ih, .62, -L + .35, sg * (hw + .04), .95, L - .3, C); S.box(sg * (ih - .04), .95, -L + .45, sg * (hw + .04), 1.05, L - .2, C);
        S.box(sg * (hw - .55), 1.05, -L + .45, sg * (hw - .25), 1.18, -L + .58, 9); S.box(sg * (hw - .55), 1.05, L - .32, sg * (hw - .25), 1.15, L - .2, 10); }
      S.fill(-ih, .42, -L + .2, ih, H, L - .05, C, (x, y, z) => z >= -L + 1.0 || (y < H - (-L + 1.0 - z) * .9 && y > .42 + (-L + 1.0 - z) * .5));
      S.fill(-ih + .3, H, L - 1.6, ih - .3, H + .1, L - .3, (x, y, z) => Math.floor((z + 9) / .1) % 2 ? 8 : 2);
      for (let k = 0; k < 3; k++) S.paint(-ih + .2, H - .5 - k * .14, -L + .2, ih - .2, H - .44 - k * .14, -L + 1.0, (x) => Math.floor((x + 3) / .3) % 2 ? 5 : 4);
      if (o.extra) o.extra(S); }); }
  const camo2 = (a, b, c2, s) => (x, y, z) => { const n = vnoise(x * 1.1 + s, z * 1.1 + y * .9, 11 + s); return n < .36 ? b : n > .64 ? c2 : a; };
  const ATP = [null, '#a89a6a', '#8c7f55', '#bfb382', '#2a2b2d', '#3e4044', '#4a4d50', '#8a8d90', '#33363a', '#ffe9a8!', '#a33a2c', '#5b4f3a'];
  const FTP = [null, '#66705f', '#525b4c', '#7b8572', '#2a2b2d', '#3e4044', '#4a4d50', '#8a8d90', '#33363a', '#ffe9a8!', '#a33a2c', '#c9a23a'];
  const RTP = [null, '#4f5d3c', '#3d4930', '#68744f', '#2a2b2d', '#3e4044', '#4a4d50', '#8a8d90', '#33363a', '#ffe9a8!', '#a33a2c', '#1d1f22'];
  const AP = [null, '#eceff2', '#b9c0c8', '#25313d', '#1d4f8f', '#d2a032', '#7d848c', '#2b2e33', '#a33a2c', '#ffe9a8!', '#c4cad1'];
  const PP = [null, '#5f6b45', '#a9b0a6', '#2b2d30', '#86b8cf', '#d9b23a', '#8b8f93', '#3a3d40'];
  const GSP = [null, '#5d6670', '#47505a', '#2b2e33', '#86b8cf', '#d9b23a', '#8b8f93', '#1d1f22'];
  const SSP = [null, '#9aa4ad', '#7b858f', '#2b2e33', '#2e4450', '#c8682e', '#d8d6cf'];
  const TLP = [null, '#6b7a5a', '#55634a', '#2b2d30', '#86b8cf', '#d9b23a', '#8b8f93'];
  const DRP = [null, '#3a3f46', '#25282d', '#5ff0ff!', '#c8682e'];
  const GLP = [null, '#f2f2ee', '#c9ccd0', '#2b2d30', '#4a7ab0', '#d8682e'];
  const AJP = [null, '#6e7680', '#8a929b', '#33373d', '#2e4450', '#7aa0b0', '#c8682e', '#d8d6cf', '#a33a2c', '#4d545c'];
  const YP = [null, '#f3f4f2', '#a87a4a', '#1d2a36', '#c9d4dc', '#2c3e50', '#1f5f9e', '#22303c', '#b8bcc0', '#ffe9a8!', '#a33a2c'];
  const SUBP = [null, '#3a3f46', '#2c3036', '#1f2226', '#8f2a22', '#5a6068', '#ffe9a8!', '#c9a23a', '#6b7178'];
  const CVP = [null, '#5d666f', '#3b4046', '#e9e3c9', '#8f2a22', '#6d767f', '#1d2731', '#ffe9a8!', '#80888f', '#c9a23a', '#2b3035'];
  const BBP = [null, '#66707a', '#9b7f57', '#2a2e33', '#8f2a22', '#7a848e', '#1d2731', '#ffe9a8!', '#4b535b', '#2b3035', '#86704f'];
  const SWP = [null, '#3a3e45', '#2b2f35', '#474c54', '#1a2026', '#ffe9a8!', '#30343a'];
  /* an engine pod in fine cubes so it reads round: a rounded intake lip, a recessed fan with a spinner cone, a body
     tapering toward the back, and a hollow exhaust with a tail cone. P: [body, lip, dark, metal] colours */
  const ENGP = [null, '#c4cad1', '#e3e6ea', '#24272c', '#8c939b', '#5a6068', '#3a3f46'];
  const engPod = (r, len, P) => voxModel(r / 11, -r * 1.12, -r * 1.12, -.05, r * 1.12, r * 1.12, len + .05, P, S => {
    S.cyl('z', 0, 0, r, .12, len * .72, 1, r * .9); S.cyl('z', 0, 0, r * .9, len * .72, len - .02, 5, r * .66);
    S.cyl('z', 0, 0, r * 1.06, 0, .2 * r, 2); S.cyl('z', 0, 0, r * .84, -.01, .5 * r, 0); S.cyl('z', 0, 0, r * .84, .5 * r, .62 * r, 3);
    S.cyl('z', 0, 0, r * .05, .16 * r, .58 * r, 4, r * .3); S.cyl('z', 0, 0, r * .6, len - .3 * r, len + .01, 0); S.cyl('z', 0, 0, r * .62, len - .42 * r, len - .3 * r, 6);
    S.cyl('z', 0, 0, r * .3, len - .42 * r, len - .05 * r, 4, r * .06); S.paint(-r * 1.1, -r * 1.1, len * .35, r * 1.1, r * 1.1, len * .4, 6); });
  const MK2 = {
    engA: () => engPod(1.0, 4.4, ENGP), engB: () => engPod(.36, 2.5, [null, '#6f747e', '#9aa0a8', '#24272c', '#8c939b', '#4f535b', '#3a3d43']), engJ: () => engPod(.52, 2.45, [null, '#4d545c', '#8a929b', '#24272c', '#9aa3ad', '#3f454c', '#33373d']),
    // the stealth bomber: a flying wing, no tail, a saw-tooth trailing edge, the cockpit a bump at the front, engines buried in the top
    swing: () => voxModel(.12, -10.6, 0, -5.4, 10.6, 2.3, 4.8, SWP, S => {
      const le = x => -5.2 + Math.abs(x) * .74, tri = t => { const f = t - Math.floor(t); return f < .5 ? f * 2 : 2 - f * 2; }, te = x => Math.max(le(x) + .7, 4.4 - 1.7 * tri(Math.abs(x) / 3.4)), th = x => Math.max(.16, .62 - Math.abs(x) * .046) + Math.max(0, 1.2 - Math.abs(x) * .42);
      S.fill(-10.5, 0, -5.3, 10.5, 2.2, 4.7, (x, y, z) => y > .62 + th(x) * .5 - .14 ? 3 : y < .62 - th(x) * .4 + .1 ? 6 : 1, (x, y, z) => { if (z < le(x) || z > te(x)) return false; const c = (z - le(x)) / Math.max(.01, te(x) - le(x)), t = th(x) * Math.sin(Math.min(1, c * 1.15 + .08) * Math.PI) ** .6; return y >= .62 - t * .4 && y <= .62 + t * .6; });
      S.ell(0, 1.45, -3.2, .9, .4, 1.1, (x, y, z) => z < -3.5 ? 4 : 2, (x, y) => y > 1.3);
      for (const sg of [-1, 1]) { const ex = sg * 2.2; S.ell(ex, 1.05, .1, .78, .5, 1.6, 2, (x, y) => y > 1.05); S.fill(ex - .5, 1.2, -1.55, ex + .5, 1.5, -1.1, (x, y, z) => z < -1.4 ? 0 : 4, (x, y, z) => ((x - ex) / .48) ** 2 + ((y - 1.18) / .3) ** 2 <= 1 && y > 1.18); S.paint(ex - .55, 1.0, 1.1, ex + .55, 1.6, 2.0, 4, (x, y, z) => Math.abs(x - ex) < .5 - (z - 1.1) * .15); }
      S.box(-10.4, .55, 2.3, -10.1, .7, 2.6, 5); S.box(10.1, .55, 2.3, 10.4, .7, 2.6, 5); }),
    // an aircraft carrier: 150 m, a raked bow, the flight deck overhanging the hull with its markings, a stepped island to starboard, flak on sponsons
    carrier: () => voxModel(1, -19, -4, -77, 19, 35, 77, CVP, S => {
      const bw = y => -69 - 7 * cl((y + 4) / 13, 0, 1), hw = (y, z) => { let w = 8 + 3.5 * cl((y + 4) / 13, 0, 1); if (z < -46) w *= Math.sqrt(Math.max(0, 1 - ((z + 46) / (bw(y) + 46)) ** 2)); if (z > 64) w *= Math.max(.6, 1 - (z - 64) / 28); return w; };
      S.fill(-12, -4, -76, 12, 9, 76, (x, y, z) => y < .6 ? 4 : y < 1.6 ? 10 : y > 6 && y < 7.5 && z > -36 && z < 56 && Math.floor((z + 80) / 4) % 3 === 0 ? 6 : 1, (x, y, z) => z >= bw(y) && Math.abs(x) <= hw(y, z) + .01);
      const dw = z => z < -56 ? 17 - (-56 - z) * .75 : 17;
      S.fill(-17, 9, -76, 17, 10.4, 75, (x, y, z) => { const ax = Math.abs(x); if (Math.abs(ax - (dw(z) - 1.4)) < .5) return 3; if (ax < .5 && z > -50 && Math.floor((z + 80) / 6) % 2 === 0) return 3; if (Math.abs(ax - 5) < .5 && z > -72 && z < -22) return 8; if (Math.abs(x + 4 - (z - 20) * .22) < .5 && z > -20) return 9; if (z > 66 && Math.abs(x) < 6 && Math.floor(z) % 2 === 0) return 9; return 2; }, (x, y, z) => Math.abs(x) <= dw(z) && !(x > 9.5 && z > -3 && z < 27));
      S.box(10.4, 9, -2, 16, 19, 25, 5); S.box(10, 19, 0, 16.4, 22, 21, 5); S.box(11, 22, 4, 15.4, 25, 16, 5); S.box(11.5, 22, 17, 14.5, 27, 21, 8); S.box(11.5, 26.6, 17, 14.5, 27.4, 21, 3);
      S.paint(10, 12, -3, 17, 13, 26, 6, (x, y, z) => Math.floor(z) % 2 === 0); S.paint(10, 16, -3, 17, 17, 26, 6, (x, y, z) => Math.floor(z) % 2 === 0); S.paint(9.9, 20, -1, 16.5, 21, 22, 6);
      S.box(12.5, 25, 9, 13.5, 35, 10, 8); S.box(10.6, 31, 9, 15.4, 31.5, 10, 8); S.box(11, 27, 12, 15, 28.6, 13, 8); S.box(12, 33.5, 8.5, 14, 34, 10.5, 7);
      for (let z = 28; z <= 58; z += 10) S.fill(-14, 10.4, z, -7, 11.6, z + 6, 8, (x, y, z2) => Math.abs(x + 10.5) <= (z2 - z < 2 ? .8 : 3.4) && y < 11 + (Math.abs(x + 10.5) < 1 ? .6 : 0));
      for (const p of CVF.concat(CVC)) { const s = Math.sign(p[0]); S.box(p[0] - 2.4, 8.4, p[2] - 2.4, p[0] + 2.4, 10.4, p[2] + 2.4, 1, (x, y, z) => Math.abs(x) > 15 && Math.abs(x - p[0]) + Math.abs(z - p[2]) <= 3.6 + (s * x > s * p[0] ? 0 : 2)); } }),
    // a battleship: 130 m, a raked bow, a teak deck, three triple turrets, twin secondary guns and flak along the sides (all fitted separately so they turn), a stepped tower and a funnel
    battleship: () => voxModel(1, -12, -4, -67, 12, 34, 67, BBP, S => {
      const bw = y => -59 - 7 * cl((y + 4) / 12, 0, 1), hw = (y, z) => { let w = 6.5 + 4 * cl((y + 4) / 12, 0, 1); if (z < -34) w *= Math.sqrt(Math.max(0, 1 - ((z + 34) / (bw(y) + 34)) ** 2)); if (z > 48) w *= Math.max(.35, 1 - (z - 48) / 24); return w; };
      S.fill(-11, -4, -66, 11, 8, 66, (x, y, z) => y > 7 ? (Math.abs(Math.abs(x) - hw(y, z)) < 1 ? 8 : Math.floor(x + 20) % 2 ? 2 : 10) : y < .6 ? 4 : y < 1.6 ? 9 : 1, (x, y, z) => z >= bw(y) && Math.abs(x) <= hw(y, z) + .01);
      S.fill(-7, 8, -52, 7, 9.4, -44, 5, (x, y, z) => Math.abs(z + 45 + Math.abs(x) * .55) < .7);
      S.cyl('y', 0, -40, 3.8, 8, 9, 8); S.cyl('y', 0, -27, 3.8, 8, 12, 8); S.cyl('y', 0, 38, 3.8, 8, 9, 8);
      S.box(-5.5, 8, -18, 5.5, 12, 8, 5); S.box(-4.5, 12, -16, 4.5, 16, 3, 5); S.box(-3.5, 16, -14, 3.5, 19, -2, 5); S.box(-4.5, 19, -14, 4.5, 21, -5, 5);
      S.paint(-6, 10, -19, 6, 11, 9, 6, (x, y, z) => Math.floor(z) % 3 !== 0); S.paint(-5, 14, -17, 5, 15, 4, 6, (x, y, z) => Math.floor(z) % 3 !== 0); S.paint(-5, 19, -15, 5, 20, -4, 6);
      S.box(-2, 21, -11, 2, 24, -6, 5); S.box(-3.6, 22, -9.5, 3.6, 23, -8, 8); S.box(-.5, 24, -9, .5, 33, -8, 8); S.box(-3, 30, -9, 3, 30.4, -8, 8); S.box(-1, 32.6, -9, 1, 33, -8, 7);
      S.cyl('y', 0, 12, 2.8, 8, 22, 1); S.cyl('y', 0, 12, 3, 20, 21, 8); S.cyl('y', 0, 12, 2.4, 21.6, 22.4, 3);
      S.box(-4.5, 8, 18, 4.5, 11, 24, 5); S.paint(-5, 9, 17, 5, 10, 25, 6, (x, y, z) => Math.floor(z) % 2 === 0); S.box(-.4, 11, 20, .4, 20, 21, 8); }),
    // a main turret: three long guns in a sloped house
    bbTur: () => voxModel(.25, -3.8, 0, -12, 3.8, 3.4, 4.2, BBP, S => { S.cyl('y', 0, 0, 3.6, 0, .6, 8); S.fill(-3.4, .6, -4, 3.4, 3.2, 4, 5, (x, y, z) => z >= -4 + (y - .6) * .5 && Math.abs(x) <= 3.4 - (y - .6) * .25); S.box(-3.6, 2.6, 2, 3.6, 3, 3.2, 8); for (const sx of [-1.3, 0, 1.3]) { S.cyl('z', sx, 1.9, .4, -12, -3.5, 3); S.cyl('z', sx, 1.9, .55, -4.6, -3.5, 8); } }),
    // a twin cannon mount (the carrier's deck guns, the battleship's secondaries): a round house with two guns
    secT: () => voxModel(.2, -2.4, 0, -7.4, 2.4, 2.8, 2.6, BBP, S => { S.cyl('y', 0, 0, 2.2, 0, .5, 8); S.fill(-2, .5, -2, 2, 2.4, 2.4, 5, (x, y, z) => Math.hypot(x, z * .9) <= 2.1 - Math.max(0, y - 1.8) * .6 && z >= -2 + Math.max(0, y - 1) * .6); for (const sx of [-.6, .6]) { S.cyl('z', sx, 1.3, .26, -7.4, -1.6, 3); S.cyl('z', sx, 1.3, .36, -2.4, -1.6, 8); } }),
    // a flak mount: a ring base and a shield; the twin barrels (flakB) are fitted separately so they lift
    flakT: () => voxModel(.2, -1.6, 0, -1.6, 1.6, 2.2, 1.6, BBP, S => { S.cyl('y', 0, 0, 1.5, 0, .6, 8); S.fill(-1.4, .6, -1.4, 1.4, 2, 1.4, 5, (x, y, z) => { const r = Math.hypot(x, z); return r <= 1.4 && (r > 1.05 || y < .9) && !(z < 0 && Math.abs(x) < .8 && y > .9); }); }),
    flakB: () => voxModel(.15, -.9, -.5, -4.8, .9, .5, .7, BBP, S => { S.box(-.8, -.45, -.5, .8, .45, .7, 8); for (const sx of [-.45, .45]) { S.cyl('z', sx, 0, .18, -4.4, -.4, 3); S.cyl('z', sx, 0, .26, -4.8, -4.2, 3); } }),
    // the Leviathan: 300 m long, 1 m cubes; a rounded hull riding low, a flat deck with missile hatches, a tall sail with dive planes, a cross of fins at the stern
    sub: () => voxModel(1, -17.5, -9, -151, 17.5, 27, 151, SUBP, S => {
      const R = z => z < -125 ? Math.sqrt(Math.max(0, 1 - ((z + 125) / 26) ** 2)) : z > 100 ? Math.max(.12, 1 - (z - 100) / 52) : 1;
      S.fill(-17, -9, -151, 17, 9, 151, (x, y, z) => Math.abs(y - .3) < .6 ? 4 : y > 6.5 ? (Math.abs(x) < 5 ? 3 : 2) : 1, (x, y, z) => { const k = R(z); return (x / (16 * k)) ** 2 + (y / (9 * Math.max(.35, k))) ** 2 <= 1; });
      S.box(-5, 8, -118, 5, 9.5, 112, 3); for (let z = 10; z < 100; z += 8) for (const sx of [-2.5, 2.5]) S.box(sx - 1, 9.5, z, sx + 1, 10, z + 3, 5);
      S.fill(-4.5, 9, -34, 4.5, 24, 16, (x, y, z) => y > 22.5 ? 8 : Math.abs(y - 19) < .6 ? 5 : 1, (x, y, z) => { const t = (z + 34) / 50; return Math.abs(x) <= 4.5 * Math.sqrt(Math.max(0, 1 - ((t - .55) / .6) ** 2)) + .01 && z <= 16 - Math.max(0, y - 18) * .6; });
      S.box(-13, 18, -20, 13, 19, -12, 1); S.box(-1, 24, -10, 1, 27, -8, 8);
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) S.fill(-17, -9, 128, 17, 18, 151, 1, (x, y, z) => { const reach = 3 + (z - 128) * .5; return ax ? Math.abs(y) < .8 && x * ax > 0 && Math.abs(x) < reach + 3 : Math.abs(x) < .8 && y * ay > 0 && Math.abs(y) < reach + 2; });
      S.cyl('z', 0, 0, 3.2, 146, 151, 7); S.box(-1, -5, -140, 1, -3, -100, 2); }),
    subTur: () => voxModel(.25, -1.6, 0, -4.2, 1.6, 2, 1.6, SUBP, S => { S.cyl('y', 0, 0, 1.4, 0, .6, 2); S.box(-1.1, .6, -1.1, 1.1, 1.8, 1.4, 8); for (const sx of [-.45, .45]) S.cyl('z', sx, 1.2, .18, -4.2, -1, 3); S.box(-.3, 1.8, .4, .3, 2, .9, 6); }),
    // artillery: a long hull, a big boxy turret set back, a very long gun with a muzzle brake
    atHull: () => trackHull(ATP, { hw: 1.75, len: 3.3, h: 1.45, c: camo2(1, 2, 3, 5) }),
    atTur: () => voxModel(.1, -1.45, -.1, -1.6, 1.45, 1.5, 2.2, ATP, S => { const C = camo2(1, 2, 3, 5);
      S.fill(-1.4, 0, -1.5, 1.4, 1.3, 2.1, C, (x, y, z) => Math.abs(x) <= 1.4 - y * .12 && z > -1.5 + y * .45);
      for (const sg of [-1, 1]) { S.box(sg * 1.38, .25, .3, sg * 1.44, 1.0, 1.4, 11); S.box(sg * 1.2, 1.3, 1.6, sg * .7, 1.42, 2.0, 2); }
      S.cyl('y', -.6, .9, .34, 1.28, 1.48, 2); S.box(-.7, 1.48, .7, -.5, 1.56, 1.2, 8); S.box(.4, 1.3, -.2, .9, 1.4, .3, 8); }),
    atGun: () => voxModel(.1, -.45, -.45, -6.4, .45, .45, .5, ATP, S => { S.box(-.42, -.42, -.5, .42, .42, .45, 2); S.cyl('z', 0, 0, .17, -6.0, .1, 8); S.cyl('z', 0, 0, .26, -3.6, -2.7, 6); S.box(-.3, -.22, -6.4, .3, .22, -5.95, 8); S.cyl('z', 0, 0, .09, -6.4, -6.0, 4); }),
    // flak: an angular turret with two quick-firing guns side by side and a radar on the back
    ftHull: () => trackHull(FTP, { hw: 1.65, len: 2.9, h: 1.35, c: camo2(1, 2, 3, 7) }),
    ftTur: () => voxModel(.1, -1.3, -.1, -1.3, 1.3, 2.4, 1.6, FTP, S => { const C = camo2(1, 2, 3, 7);
      S.fill(-1.25, 0, -1.2, 1.25, 1.0, 1.4, C, (x, y, z) => Math.abs(x) <= 1.25 - y * .25 && z > -1.2 + y * .35 && z < 1.4 - y * .2);
      S.box(-.12, 1.0, .84, .12, 1.75, 1.08, 8); S.box(-.25, 1.0, .75, .25, 1.12, 1.2, 2); S.fill(-.6, 1.6, .7, .6, 2.2, 1.05, 7, (x, y, z) => Math.abs(x) <= .6 - Math.abs(y - 1.9) * .6 && Math.abs(z - .88 - (y - 1.9) * .12) < .08);
      S.box(-1.0, .3, -.9, -.6, .75, -.6, 8); S.box(.6, .3, -.9, 1.0, .75, -.6, 8); S.box(-.15, 1.0, -.3, .15, 1.12, .2, 11); }),
    ftGun: () => voxModel(.05, -.55, -.35, -3.1, .55, .35, .4, FTP, S => { S.box(-.5, -.3, -.6, .5, .3, .35, 2); for (const sg of [-1, 1]) { S.cyl('z', sg * .32, 0, .07, -2.95, -.5, 8); S.cyl('z', sg * .32, 0, .11, -3.1, -2.85, 4); S.cyl('z', sg * .32, 0, .13, -1.2, -.6, 6); } }),
    // rocket artillery: a low base with a cab and a pod of eight tubes that tilts up
    rtHull: () => trackHull(RTP, { hw: 1.7, len: 3.0, h: 1.3, c: camo2(1, 2, 3, 9) }),
    rtTur: () => voxModel(.1, -1.2, -.1, -1.3, 1.2, 1.2, 1.4, RTP, S => { S.cyl('y', 0, .1, 1.05, -.05, .3, 2); S.box(-1.15, .3, .5, 1.15, 1.1, 1.35, 1); S.paint(-1.2, .65, .45, 1.2, .95, 1.4, 3, (x, y, z) => z > 1.3 || Math.abs(x) > 1.1);
      for (const sg of [-1, 1]) S.box(sg * .55, .3, -.3, sg * .7, .85, .3, 8); }),
    rtPod: () => voxModel(.1, -.85, -.55, -1.7, .85, .55, 1.7, RTP, S => { S.box(-.8, -.5, -1.65, .8, .5, 1.65, 1); S.paint(-.85, -.55, -1.7, .85, .55, 1.7, 2, (x, y, z) => Math.abs(y) > .44 || Math.abs(x) > .74);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) S.cyl('z', -.54 + c * .36, -.22 + r * .44, .13, -1.7, -1.5, 11); S.box(-.8, -.05, 1.6, .8, .05, 1.7, 10); }),
    // a wide-body twin-jet airliner: long tube with a round nose, low swept wings, an engine under each, a tall fin
    airliner: () => voxModel(.25, -14.25, 0, -15.25, 14.25, 10.25, 15.25, AP, S => {
      const R = z => z < -11 ? 1.9 * Math.sqrt(Math.max(0, 1 - ((z + 11) / 4.15) ** 2)) : z > 8 ? 1.9 * Math.max(.2, 1 - (z - 8) / 7.6) : 1.9, CY = z => z > 8 ? 2.8 + (z - 8) * .22 : 2.8;
      S.fill(-1.95, .7, -15.2, 1.95, 6.0, 15.2, (x, y, z) => { const yc = y - CY(z); if (z < -12.6 && yc > .2 && yc < .85 && Math.abs(x) < 1.3) return 3; if (Math.abs(yc - .6) < .14 && z > -11 && z < 8.6 && Math.floor((z + 20) / .5) % 2 === 0) return 3; if (Math.abs(yc + .05) < .13) return 4; if (Math.abs(yc + .3) < .1) return 5; return yc < -.8 ? 2 : 1; }, (x, y, z) => x * x + (y - CY(z)) ** 2 <= R(z) ** 2);
      S.fill(-14.1, 1.4, -3.2, 14.1, 3.2, 7.4, (x) => Math.abs(x) > 13.3 ? 4 : 10, (x, y, z) => { const a = Math.abs(x); if (a < 1.6 || a > 14) return false; const yb = 1.65 + a * .075, th = .46 - a * .018; return y >= yb && y <= yb + th && z >= -2.7 + (a - 1.6) * .62 && z <= 3.3 + (a - 1.6) * .3; });
      S.fill(-2.2, .9, -3.0, 2.2, 1.9, 4.0, 2, (x, y, z) => x * x / 4.8 + (y - 1.9) ** 2 / 1.0 <= 1);
      for (const sg of [-1, 1]) { const ex = sg * 5.2; S.box(ex - .15, 1.95, -3.4, ex + .15, 2.4, .2, 10);
        S.box(sg * 2.6 - .12, .1, 1.3, sg * 2.6 + .12, 1.9, 1.6, 7); S.cyl('x', .35, 1.45, .35, sg * 2.25, sg * 2.95, 7); }
      S.box(-.1, .1, -11.2, .1, 1.4, -11.0, 7); S.cyl('x', .25, -11.1, .25, -.25, .25, 7);
      S.fill(-.22, 4.0, 9.4, .22, 10.2, 15.25, (x, y, z) => y > 7.4 ? 4 : y > 6.9 ? 5 : 1, (x, y, z) => z >= 9.8 + (y - 4.2) * .78 && z <= Math.min(15.1, 14.0 + (y - 4.2) * .2));
      S.fill(-6.3, 3.6, 10.8, 6.3, 4.3, 15.25, 10, (x, y, z) => { const a = Math.abs(x), yb = 3.75 + a * .04; return a < 6.2 && y >= yb && y < yb + .3 && z >= 11.2 + a * .55 && z <= 14.3 + a * .15; });
      S.box(-.12, 10.0, 14.6, .12, 10.25, 14.9, 8); for (const sg of [-1, 1]) S.box(sg * 13.9, 1.65 + 14 * .075, 4.9, sg * 14.1, 2.0 + 14 * .075, 5.3, sg > 0 ? 9 : 8); }),
    // a propeller fighter: round engine cowling, bubble canopy, elliptical wings, a tail wheel; the propeller spins apart
    prop: () => voxModel(.1, -5.6, 0, -5.0, 5.6, 3.0, 4.7, PP, S => {
      const R = z => z < -3.2 ? .72 : z < 2.0 ? .72 - Math.max(0, z - .5) * .05 : Math.max(.12, .645 - (z - 2.0) * .2), CY = z => 1.3 + Math.max(0, z - 1.5) * .08;
      S.fill(-.8, .4, -4.6, .8, 2.3, 4.5, (x, y, z) => z < -3.4 ? (Math.abs(z + 4.3) < .12 ? 5 : 7) : y < CY(z) - .3 ? 2 : Math.abs(z - 1.4) < .1 ? 3 : 1, (x, y, z) => x * x + (y - CY(z)) ** 2 <= R(z) ** 2);
      S.ell(0, 1.95, -.6, .42, .45, 1.3, (x, y, z) => Math.abs(z + .6) < .06 || Math.abs(z + 1.4) < .06 ? 3 : 4, (x, y) => y > 1.75);
      S.fill(-5.5, .7, -1.8, 5.5, 1.4, 1.0, (x) => Math.abs(x) > 5.0 ? 5 : 1, (x, y, z) => { const a = Math.abs(x); if (a < .5 || a > 5.45) return false; const c = Math.sqrt(1 - (a / 5.5) ** 2), yb = .85 + a * .045; return y >= yb && y <= yb + .1 + .1 * c && z >= -.35 - 1.25 * c && z <= -.35 + .85 * c; });
      S.paint(-5.5, .7, -1.8, 5.5, .95, 1.0, 2, (x, y, z) => Math.abs(x) > .7);
      S.fill(-.07, 1.6, 3.1, .07, 2.9, 4.6, (x, y) => y > 2.5 ? 5 : 1, (x, y, z) => z >= 3.3 + (y - 1.6) * .55 && z <= 4.55 - Math.max(0, y - 2.5) * .5);
      S.fill(-2.0, 1.45, 3.2, 2.0, 1.6, 4.55, 1, (x, y, z) => { const a = Math.abs(x); return a < 1.95 && z >= 3.35 + a * .3 && z <= 4.5 - a * .05; });
      for (const sg of [-1, 1]) { S.box(sg * 1.45 - .06, .3, -.9, sg * 1.45 + .06, .95, -.75, 3); S.cyl('x', .26, -.82, .26, sg * 1.38, sg * 1.52, 3); for (const z of [-3.0, -2.7, -2.4]) S.box(sg * .64, 1.3, z, sg * .78, 1.4, z + .12, 3); }
      S.cyl('x', .12, 4.2, .12, -.05, .05, 3); }),
    propB: () => voxModel(.05, -1.5, -1.5, -.2, 1.5, 1.5, .2, PP, S => { S.box(-.08, -1.45, -.05, .08, 1.45, .05, (x, y) => Math.abs(y) > 1.25 ? 5 : 3); S.box(-1.45, -.08, -.05, 1.45, .08, .05, (x) => Math.abs(x) > 1.25 ? 5 : 3); S.ell(0, 0, .05, .26, .26, .2, 6); }),
    // a ground attack jet: straight wings with stores, two engines high on the back, twin fins, a big gun in the nose
    ajet: () => voxModel(.1, -6.1, 0, -6.5, 6.1, 3.7, 6.3, AJP, S => {
      const R = z => z < -4.2 ? .8 * Math.pow(Math.max(0, (z + 6.3) / 2.1), .7) : z > 3.4 ? Math.max(.25, .8 - (z - 3.4) * .18) : .8;
      S.fill(-.85, .25, -6.3, .85, 2.05, 6.2, (x, y, z) => z < -5.9 ? 3 : y < 1.0 ? 2 : 1, (x, y, z) => x * x + ((y - 1.15) / .95) ** 2 <= R(z) ** 2);
      S.ell(0, 1.72, -3.7, .45, .5, 1.0, (x, y, z) => Math.abs(z + 3.7) < .06 ? 4 : y > 2.0 ? 5 : 4, (x, y) => y > 1.55);
      S.cyl('z', 0, .78, .14, -6.5, -5.6, 3);
      S.fill(-6.0, .85, -1.0, 6.0, 1.2, 1.7, (x) => Math.abs(x) > 5.6 ? 6 : 1, (x, y, z) => { const a = Math.abs(x); return a >= .7 && a <= 6.0 && z >= -.9 + a * .05 && z <= 1.6 - a * .05; });
      for (const sg of [-1, 1]) { const ex = sg * 1.05; S.box(ex - .1, 1.4, 2.4, ex + .1, 1.6, 3.6, 1);
        for (const px of [2.2, 3.4, 4.6]) { S.box(sg * px - .05, .6, -.2, sg * px + .05, .85, .6, 3); S.cyl('z', sg * px, .48, .13, -.6, 1.0, px > 4 ? 7 : 8); }
        S.box(sg * 2.5 - .07, 1.0, 4.7, sg * 2.5 + .07, 3.5, 6.1, (x, y) => y > 3.0 ? 6 : 1); S.box(sg * 1.0, .1, -.6, sg * 1.0 + .1, .85, -.4, 3); S.cyl('x', .22, -.5, .22, sg * .9, sg * 1.15, 3); }
      S.fill(-2.6, 1.25, 4.6, 2.6, 1.4, 6.1, 1, (x, y, z) => Math.abs(x) <= 2.55 && z >= 4.8); S.box(-.05, .1, -4.9, .05, .7, -4.7, 3); }),
    // a twin-boom gunship: a fat pod with a glass nose under a long straight wing, two engines on booms joined at the tail, guns out of both sides
    gship: () => voxModel(.12, -8.2, 0, -5.4, 8.2, 4.8, 8.2, GSP, S => {
      const R = z => z < -3.6 ? Math.max(.3, 1.05 * Math.sqrt(Math.max(0, (z + 5.2) / 1.6))) : z > 2.2 ? Math.max(.35, 1.05 - (z - 2.2) * .35) : 1.05;
      S.fill(-1.1, .3, -5.2, 1.1, 2.6, 4.2, (x, y, z) => z < -4.1 && y > 1.3 ? 4 : y < 1.0 ? 2 : 1, (x, y, z) => x * x + ((y - 1.45) / 1.1) ** 2 <= R(z) ** 2);
      S.fill(-8.1, 2.45, -1.3, 8.1, 2.75, 1.2, (x) => Math.abs(x) > 7.6 ? 5 : 1, (x, y, z) => z >= -1.2 + Math.abs(x) * .03 && z <= 1.1 - Math.abs(x) * .04);
      for (const sg of [-1, 1]) { const bx = sg * 3.75; S.cyl('z', bx, 2.6, .55, -2.9, -.6, 6); S.cyl('z', bx, 2.6, .32, -.6, 6.4, 1);
        S.fill(bx - .08, 2.6, 5.6, bx + .08, 4.6, 7.4, (x, y) => y > 4.2 ? 5 : 1, (x, y, z) => z >= 5.8 + (y - 2.6) * .5);
        S.cyl('x', 1.25, -1.6, .11, sg * 1.0, sg * 1.75, 7); S.cyl('x', 1.0, .3, .17, sg * 1.0, sg * 1.95, 7); }
      S.box(-3.8, 4.1, 6.6, 3.8, 4.25, 7.5, 1); S.box(-1.3, .2, -.8, 1.3, .7, .8, 2); }),
    // a swing-wing striker: a slim body with two intakes and twin fins; the wings are separate (they sweep)
    ssBody: () => voxModel(.1, -2.5, 0, -5.4, 2.5, 3.2, 5.6, SSP, S => {
      const R = z => z < -3.2 ? .65 * Math.pow(Math.max(0, (z + 5.3) / 2.1), .7) : z > 3.6 ? Math.max(.3, .65 - (z - 3.6) * .15) : .65;
      S.fill(-.7, .35, -5.3, .7, 1.9, 5.4, (x, y, z) => z < -5.0 ? 3 : y < .95 ? 2 : 1, (x, y, z) => x * x + ((y - 1.1) / .8) ** 2 <= R(z) ** 2);
      S.ell(0, 1.62, -2.9, .38, .42, 1.1, 4, (x, y) => y > 1.5);
      for (const sg of [-1, 1]) { S.box(sg * .65, .55, -1.6, sg * 1.15, 1.25, 2.2, 2); S.fill(sg * .7, .95, -1.0, sg * 2.3, 1.15, 1.8, 1, (x, y, z) => z >= -1.0 + (Math.abs(x) - .7) * 1.2);
        S.fill(sg * .55 - .06, 1.6, 3.6, sg * .55 + .06, 3.1, 5.4, (x, y) => y > 2.8 ? 5 : 1, (x, y, z) => z >= 3.8 + (y - 1.6) * .7); S.fill(sg * .6, .95, 3.9, sg * 2.4, 1.1, 5.5, 1, (x, y, z) => z >= 3.9 + (Math.abs(x) - .6) * .55); } }),
    ssWL: () => voxModel(.1, -5.2, 0, -1.2, 0, .3, 2.0, SSP, S => { S.fill(-5.1, .02, -1.1, 0, .22, 1.9, (x) => x < -4.8 ? 5 : 1, (x, y, z) => z >= -1.1 - x * .12 && z <= 1.9 + x * .38); }),
    ssWR: () => voxModel(.1, 0, 0, -1.2, 5.2, .3, 2.0, SSP, S => { S.fill(0, .02, -1.1, 5.1, .22, 1.9, (x) => x > 4.8 ? 5 : 1, (x, y, z) => z >= -1.1 + x * .12 && z <= 1.9 - x * .38); }),
    // a tiltrotor: a boxy body under a straight wing, twin fins; the engines with their rotors sit on the wingtips and tilt
    tiltBody: () => voxModel(.1, -4.7, 0, -5.7, 4.7, 3.6, 6.2, TLP, S => {
      const R = z => z < -3.4 ? Math.max(.3, 1.0 * Math.sqrt(Math.max(0, (z + 5.1) / 1.7))) : z > 2.6 ? Math.max(.3, 1.0 - (z - 2.6) * .25) : 1.0;
      S.fill(-1.05, .3, -5.1, 1.05, 2.4, 6.0, (x, y, z) => z < -3.8 && y > 1.4 ? 4 : y < .9 ? 2 : 1, (x, y, z) => x * x + ((y - 1.35) / 1.05) ** 2 <= R(z) ** 2);
      S.box(-4.6, 2.35, -.9, 4.6, 2.6, .9, 1); S.box(-1.9, 2.0, 5.0, 1.9, 2.15, 6.0, 1);
      for (const sg of [-1, 1]) S.fill(sg * 1.85 - .07, 2.0, 4.9, sg * 1.85 + .07, 3.4, 6.0, (x, y) => y > 3.1 ? 5 : 1, (x, y, z) => z >= 5.0 + (y - 2.0) * .5);
      S.cyl('z', 0, .45, .1, -5.6, -4.4, 3); }),
    tiltNac: () => voxModel(.1, -.55, -1.6, -.55, .55, 1.2, .55, TLP, S => { S.cyl('y', 0, 0, .45, -1.4, 1.0, 6); S.box(-.5, -1.55, -.5, .5, -1.35, .5, 3); }),
    // a flying wing drone: no body or tail, a dark swept wing with a glowing eye
    drone: () => voxModel(.1, -3.6, 0, -2.0, 3.6, 1.3, 2.0, DRP, S => {
      S.fill(-3.5, .2, -1.9, 3.5, 1.1, 1.9, (x, y, z) => Math.abs(x) > 3.2 ? 4 : 1, (x, y, z) => { const a = Math.abs(x), lead = -1.8 + a * .48, trail = 1.0 + a * .12 - (a > 2.6 ? (a - 2.6) * .6 : 0), mid = (lead + trail) / 2, th = Math.max(.1, .45 - a * .11); return z >= lead && z <= trail && Math.abs(y - .6) <= th * (1 - Math.min(1, ((z - mid) / (trail - lead + .01) * 2) ** 2) * .6); });
      S.ell(0, .75, -1.2, .3, .12, .25, 3); S.cyl('z', 0, .6, .2, .9, 1.9, 2); }),
    // a glider: a slim white body, very long thin wings, a T-tail, no engine at all
    glider: () => voxModel(.1, -7.6, 0, -4.6, 7.6, 3.4, 4.8, GLP, S => {
      const R = z => z < -3.2 ? .5 * Math.pow(Math.max(0, (z + 4.5) / 1.3), .6) : z < 0 ? .5 : Math.max(.15, .5 - z * .08);
      S.fill(-.55, .3, -4.5, .55, 1.4, 4.6, 1, (x, y, z) => x * x + ((y - .85) / .55) ** 2 <= R(z) ** 2);
      S.ell(0, 1.15, -2.6, .34, .32, 1.0, 4, (x, y) => y > 1.05);
      S.fill(-7.5, 1.2, -.8, 7.5, 1.35, .7, (x) => Math.abs(x) > 7.0 ? 5 : 1, (x, y, z) => { const a = Math.abs(x); return z >= -.7 + a * .03 && z <= .6 - a * .045; });
      S.fill(-.07, 1.2, 3.4, .07, 3.0, 4.6, 1, (x, y, z) => z >= 3.6 + (y - 1.2) * .35); S.box(-1.6, 2.9, 3.9, 1.6, 3.05, 4.6, 1); }),
    // a motor yacht: white hull with a navy stripe, teak deck, a long salon with dark windows, a flybridge, a radar arch
    yacht: () => voxModel(.1, -2.3, -.6, -7.4, 2.3, 5.6, 7.4, YP, S => {
      const hw = (y, z) => { let w = .3 + 1.8 * Math.pow(cl((y + .55) / 1.6, 0, 1), .55); if (z < -3) w *= Math.max(0, 1 - Math.pow((-3 - z) / 4.4, 1.6)); return w; };
      S.fill(-2.2, -.55, -7.35, 2.2, 1.35, 7.15, (x, y, z) => y < .05 ? 7 : Math.abs(y - .6) < .08 ? 6 : 1, (x, y, z) => Math.abs(x) <= hw(y, z) && y >= -.55 + Math.max(0, -z - 3.5) * .3);
      S.paint(-2.2, 1.25, -7.3, 2.2, 1.36, 7.15, (x, y, z) => Math.abs(x) > hw(1.3, z) - .14 ? 1 : 2);
      S.box(-1.8, .25, 7.1, 1.8, .4, 7.4, 2);
      S.fill(-1.7, 1.35, -2.8, 1.7, 2.65, 4.8, (x, y, z) => y > 1.75 && y < 2.4 && Math.floor((z + 9) / .9) % 6 !== 0 ? 3 : 1, (x, y, z) => z >= -2.8 + (y - 1.35) * 1.15 && Math.abs(x) <= 1.7 - (y - 1.35) * .12);
      S.fill(-1.5, 2.65, -1.4, 1.5, 2.8, 4.0, 1); S.fill(-1.4, 2.8, -1.2, 1.4, 3.25, -.9, 3, (x, y, z) => z < -1.15 + (y - 2.8) * .4);
      for (const sg of [-1, 1]) { for (let z = -1.3; z <= 3.9; z += .65) S.box(sg * 1.45 - .03, 2.8, z, sg * 1.45 + .03, 3.2, z + .06, 8); S.box(sg * 1.45 - .04, 3.18, -1.3, sg * 1.45 + .04, 3.24, 3.95, 8);
        S.box(sg * 1.3 - .06, 2.8, 2.6, sg * 1.3 + .06, 4.3, 2.75, 4); for (let z = -6.4; z <= 1.0; z += .7) { const x = sg * (hw(1.3, z) - .1); if (Math.abs(x) > .15) S.box(x - .03, 1.35, z - .03, x + .03, 1.8, z + .03, 8); } }
      S.box(-1.4, 3.5, .2, 1.4, 3.62, 3.4, 1); S.box(-1.35, 4.25, 2.55, 1.35, 4.4, 2.8, 4); S.box(-.7, 4.4, 2.6, .7, 4.5, 2.75, 5); S.box(-.04, 4.4, 2.1, .04, 5.4, 2.18, 8); S.box(-.08, 5.35, 2.05, .08, 5.45, 2.2, 9);
      S.box(-.5, 2.8, .4, .5, 3.25, .9, 4); S.box(-1.6, 1.35, 4.9, 1.6, 1.45, 6.9, 2); S.box(-.25, 1.35, -6.6, .25, 1.55, -6.2, 8); }),
  };
  function guyGeo(col) { const c = new THREE.Color(col), d = c.clone().multiplyScalar(.68);
    return voxModel(.08, -.48, 0, -.8, .48, 1.92, .4, [null, '#' + c.getHexString(), '#' + d.getHexString(), '#d9b08c', '#2e4450', '#2a2b2d', '#5b5f63', '#3e4044', '#d8d6cf', '#2c2f33'], S => {
      for (const sg of [-1, 1]) { S.box(sg * .04, 0, -.16, sg * .26, .16, .14, 5); S.box(sg * .04, .16, -.1, sg * .24, .86, .1, 2); S.box(sg * .28, .94, -.1, sg * .44, 1.46, .1, 1); S.box(sg * .28, .84, -.08, sg * .42, .94, .08, 3); }
      S.box(-.28, .86, -.14, .28, .96, .14, 7); S.box(-.28, .96, -.15, .28, 1.48, .15, 1); S.paint(-.3, 1.24, -.2, .3, 1.32, .2, 8); S.box(-.22, 1.0, .15, .22, 1.42, .32, 6);
      S.box(-.14, 1.48, -.14, .14, 1.74, .14, 3); S.fill(-.17, 1.62, -.17, .17, 1.88, .17, 1, (x, y, z) => !(z < -.1 && y < 1.74)); S.box(-.13, 1.58, -.18, .13, 1.68, -.13, 4); S.box(.12, 1.1, -.74, .24, 1.22, -.1, 9); }); }
  // a soldier made of small cubes (5 cm), in parts that move: body with arms and rifle, head, and two legs.
  // Colours: 1 team, 2 team dark, 3 skin, 4 goggle glass, 5 boots, 6 vest, 7 belt and straps, 8 light trim, 9 gun,
  // 10 trousers, 11 metal, 12 sole, 13 pouch, 14 glove
  function soldierGeos(col) {
    const c = new THREE.Color(col), d = c.clone().multiplyScalar(.62), hx = x => '#' + x.getHexString();
    const pal = [null, hx(c), hx(d), '#d6a47c', '#2b3a44', '#26272a', '#5d6248', '#2e2f2b', '#e4e0d4', '#2a2c30', '#4a4e55', '#7d838c', '#161617', '#4f5440', '#3a3b36'], V = .05;
    // the body, from the hips (0) up: belt, jacket, vest with pouches, backpack, arms holding a rifle
    const body = voxModel(V, -.42, -.1, -1.0, .42, .7, .36, pal, S => {
      S.box(-.24, -.08, -.13, .24, .06, .13, 7); S.box(-.05, -.06, -.15, .05, .04, -.13, 11);
      S.box(-.25, .06, -.14, .25, .56, .14, 1);
      S.box(-.27, .14, -.18, .27, .5, .17, 6); S.paint(-.27, .14, -.18, .27, .18, .17, 7);
      for (const x of [-.18, -.06, .06, .18]) { S.box(x - .05, .18, -.24, x + .05, .32, -.18, 13); S.box(x - .05, .3, -.25, x + .05, .33, -.18, 7); }
      S.box(-.2, .14, .17, .2, .5, .3, 13); S.box(-.18, .44, .17, .18, .52, .32, 2); S.box(-.08, .26, .3, .08, .38, .33, 1); for (const x of [-.14, .14]) S.box(x - .03, .14, -.19, x + .03, .56, -.17, 7);
      S.box(-.13, .52, -.12, .13, .62, .12, 2); S.box(-.07, .58, -.07, .07, .7, .07, 3);
      for (const sg of [-1, 1]) { S.box(sg * .22, .46, -.12, sg * .36, .6, .12, 2); S.box(sg * .25, .26, -.08, sg * .35, .48, .08, 1); S.paint(sg * .25, .4, -.09, sg * .35, .43, .09, 8); }
      // right forearm to the grip, left forearm out under the barrel
      S.box(.18, .24, -.42, .3, .34, -.06, 1); S.box(.16, .23, -.5, .28, .35, -.4, 14);
      S.box(-.3, .3, -.3, -.18, .4, -.06, 1); S.box(-.2, .28, -.62, -.04, .38, -.3, 1); S.box(-.08, .27, -.7, .04, .38, -.6, 14);
      // the rifle along -z
      S.box(.0, .34, -.8, .1, .46, -.12, 9); S.box(.02, .3, -.12, .09, .44, .14, 9); S.box(.02, .18, -.46, .09, .34, -.36, 9); S.box(.03, .24, -.56, .08, .34, -.5, 9);
      S.box(.03, .38, -.98, .07, .42, -.8, 11); S.box(.025, .46, -.5, .075, .52, -.32, 11); S.box(.03, .46, -.84, .07, .5, -.8, 11); });
    // the head, from the neck: face, helmet with a team stripe, goggles, ear guards
    const head = voxModel(V, -.2, -.02, -.22, .2, .4, .2, pal, S => {
      S.box(-.11, 0, -.12, .11, .24, .12, 3); S.box(-.11, 0, .02, .11, .16, .12, 2);
      S.ell(0, .2, .0, .16, .14, .17, 10, (x, y, z) => y > .15 || z > .02); S.paint(-.03, .2, -.2, .03, .36, .2, 1);
      S.box(-.14, .14, -.15, .14, .2, -.1, 7); S.box(-.11, .12, -.17, -.015, .21, -.12, 4); S.box(.015, .12, -.17, .11, .21, -.12, 4);
      for (const sg of [-1, 1]) S.box(sg * .11, .06, -.05, sg * .16, .18, .06, 2); S.box(-.1, -.02, -.13, .1, .02, -.1, 7); });
    // a leg, from the hip down: thigh with a pocket, knee pad, shin, boot with a sole
    const leg = sg => voxModel(V, -.14, -.92, -.2, .14, .04, .16, pal, S => {
      S.box(-.1, -.42, -.1, .1, .04, .1, 10); S.box(sg * .09, -.3, -.06, sg * .13, -.14, .06, 13);
      S.box(-.1, -.52, -.13, .1, -.36, -.08, 13); S.box(-.09, -.76, -.09, .09, -.42, .09, 10);
      S.box(-.11, -.88, -.18, .11, -.74, .12, 5); S.box(-.115, -.92, -.19, .115, -.88, .13, 12); S.paint(-.05, -.8, -.19, .05, -.76, -.15, 11); });
    return { body, head, legL: leg(-1), legR: leg(1) };
  }
  function buildModels() {
    const vox = (cols, n) => { const t = canvasTex(n * 8, n * 8, (g) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.fillRect(x * 8, y * 8, 8, 8); } }, [1, 1]); t.magFilter = THREE.NearestFilter; return t; };
    const panel = vox(['#f1f1ee', '#ebebe8', '#eeeeea', '#e6e6e2', '#f0f0ec'], 8), camo = vox(['#5f6a44', '#5f6a44', '#4a5437', '#6f7650', '#3f482f', '#566040'], 8), tread = vox(['#26282c', '#3c4046', '#1c1d20', '#2e3136'], 4); tread.repeat.set(1, 6);
    const L = (c, map, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c, map: map === undefined ? panel : map }, o || {}));
    const Mm = X.M = { camo: L('#ffffff', camo), tread: L('#ffffff', tread), dark: L('#3a3f47'), steel: L('#8b96a3'), navy: L('#7f8fa3'), navyD: L('#5b6878'), olive: L('#7a8a55'), yellow: L('#f0b62e'), white: L('#f3f3ef'), orange: L('#f07a2a'), red: L('#d8452e'), black: L('#1d1f23', null),
      glass: new THREE.MeshPhongMaterial({ color: '#7fd0f0', transparent: true, opacity: .55, shininess: 120, specular: '#ffffff' }), glow: new THREE.MeshBasicMaterial({ color: '#ff8a1a', fog: false, toneMapped: false }), cyan: new THREE.MeshBasicMaterial({ color: '#5ff0ff', toneMapped: false }), redG: new THREE.MeshBasicMaterial({ color: '#ff3b2a', toneMapped: false }), skin: L('#f1c9a0', null) };
    const B1 = new THREE.BoxGeometry(1, 1, 1), SB = new THREE.BoxGeometry(1.7, 1.7, 1.7), geoC = {};
    const bx = (p, w, h, d, m, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(B1, m); o.scale.set(w, h, d); o.position.set(x, y, z); if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = !LITE; o.receiveShadow = true; p.add(o); return o; };
    // a cylinder (or cone) lying along Z
    const cy = (p, r1, r2, len, m, x, y, z, seg, up) => { const sg = seg === 10 && r1 === .42 ? 8 : 4, k = r1 + '_' + r2 + '_' + sg, g = geoC[k] || (geoC[k] = new THREE.CylinderGeometry(r1 * (sg === 4 ? 1.25 : 1), r2 * (sg === 4 ? 1.25 : 1), 1, sg).rotateY(Math.PI / sg)), o = new THREE.Mesh(g, m); o.scale.y = len; if (!up) o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = !LITE; p.add(o); return o; };
    const G3 = () => new THREE.Group();
    const vmats = new Map(); X.vmatFor = vsz => { if (vmats.has(vsz)) return vmats.get(vsz); const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.extensions = { derivatives: true };
      m.onBeforeCompile = sh => { sh.uniforms.vsz = { value: vsz }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP = position; vON = normal;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying vec3 vON; uniform float vsz;').replace('#include <color_fragment>', '#include <color_fragment>\nvec3 an = abs(vON); vec2 uc = (an.x > 0.5 ? vOP.yz : an.y > 0.5 ? vOP.xz : vOP.xy) / vsz; vec2 cc = fract(uc + 0.001), ce = min(cc, 1.0 - cc); float bev = smoothstep(0.0, 0.18, min(ce.x, ce.y)); float hv = fract(sin(dot(floor(uc + 0.001), vec2(12.9898, 78.233))) * 43758.5453); float fw = clamp(1.0 - length(fwidth(uc)) * 0.9, 0.0, 1.0); diffuseColor.rgb *= mix(1.0, (0.84 + 0.16 * bev) * (0.95 + 0.1 * hv), fw);'); };
      vmats.set(vsz, m); return m; }; X.vmat = X.vmatFor(.1); const VG = X.vg = buildVoxGeos(), guys = new Map();
    const part = (p, geo, x, y, z) => { const m = new THREE.Mesh(geo, X.vmatFor(geo.userData.vs || .1)); m.castShadow = m.receiveShadow = true; if (x !== undefined) m.position.set(x, y, z); p.add(m); return m; };
    const flameGeo = new THREE.CylinderGeometry(.03, .28, 1, 8).translate(0, .5, 0).rotateX(Math.PI / 2), flameGeo2 = new THREE.CylinderGeometry(.06, .42, 1, 8).translate(0, .5, 0).rotateX(Math.PI / 2), flameOut = new THREE.MeshBasicMaterial({ color: '#ff5a10', transparent: true, opacity: .45, depthWrite: false, fog: false, toneMapped: false });
    const mount = (g, ps, nm, ft, fb) => { for (const p of ps) { const t = G3(); t.position.set(p[0], p[1], p[2]); g.add(t); part(t, vg2(nm)); ft.push(t); if (nm === 'flakT') { const b = G3(); b.position.y = 1.4; t.add(b); part(b, vg2('flakB')); fb.push(b); } } };
    X.mk = {
      swing: () => { const g = G3(); part(g, vg2('swing')); return { g }; },
      tank: () => { const g = G3(), t = G3(), b = G3(); part(g, VG.tankHull); t.position.set(0, 1.95, .2); g.add(t); part(t, VG.tankTur); b.position.set(0, .32, -1.5); t.add(b); part(b, VG.tankGun); return { g, t, b, bz: -1.5 }; },
      heli: () => { const g = G3(), r = G3(), tr = G3(); part(g, VG.heli); r.position.set(0, 3.15, 0); g.add(r); part(r, VG.rotor); tr.position.set(.16, 2.5, 6); g.add(tr); part(tr, VG.trotor); return { g, r, tr }; },
      jet: () => { const g = G3(), f = []; part(g, VG.jet); for (const sg of [-1, 1]) { const a = new THREE.Mesh(flameGeo, Mm.glow), o = new THREE.Mesh(flameGeo2, flameOut); a.position.set(sg * .36, 1.05, 4.85); o.position.copy(a.position); g.add(a, o); f.push(a, o); } return { g, f }; },
      boat: () => { const g = G3(), t = G3(), b = G3(); part(g, VG.boat); t.position.set(0, 1.05, -1.2); g.add(t); part(t, VG.boatTur); b.position.set(0, .5, 0); t.add(b); part(b, VG.boatGun); return { g, t, b }; },
      ltank: () => { const g = G3(), t = G3(), b = G3(); part(g, VG.ltankHull); t.position.set(0, 1.35, .3); g.add(t); part(t, VG.ltankTur); b.position.set(0, .3, -.75); t.add(b); part(b, VG.ltankGun); return { g, t, b, bz: -.75 }; },
      htank: () => { const g = G3(), t = G3(), b = G3(); part(g, VG.htankHull); t.position.set(0, 1.85, .3); g.add(t); part(t, VG.htankTur); b.position.set(0, .45, -1.95); t.add(b); part(b, VG.htankGun); return { g, t, b, bz: -1.95 }; },
      sheli: () => { const g = G3(), r = G3(), tr = G3(); part(g, VG.sheli); r.position.set(0, 2.7, .2); g.add(r); part(r, VG.rotor); tr.position.set(.12, 2.3, 5.0); g.add(tr); part(tr, VG.trotor); return { g, r, tr }; },
      hheli: () => { const g = G3(), r = G3(), r2 = G3(), tr = G3(); part(g, VG.hheli); r.position.set(0, 3.05, -2.5); g.add(r); part(r, VG.rotor); r2.position.set(0, 3.7, 4.1); g.add(r2); part(r2, VG.rotor); return { g, r, r2, tr }; },
      ijet: () => { const g = G3(), f = []; part(g, VG.ijet); const a = new THREE.Mesh(flameGeo, Mm.glow), o = new THREE.Mesh(flameGeo2, flameOut); a.scale.x = o.scale.x = 1.5; a.position.set(0, 1.05, 4.8); o.position.copy(a.position); g.add(a, o); f.push(a, o); return { g, f }; },
      bjet: () => { const g = G3(), f = []; part(g, VG.bjet); for (const x of [-3.9, -2.1, 2.1, 3.9]) part(g, vg2('engB'), x, .85, -1.38); for (const x of [-3.9, -2.1, 2.1, 3.9]) { const a = new THREE.Mesh(flameGeo, Mm.glow), o = new THREE.Mesh(flameGeo2, flameOut); a.position.set(x, .85, 1.1); o.position.copy(a.position); g.add(a, o); f.push(a, o); } return { g, f }; },
      car: () => { const g = G3(); part(g, VG.car); return { g }; }, truck: () => { const g = G3(); part(g, VG.truck); return { g }; },
      atank: () => { const g = G3(), t = G3(), b = G3(); part(g, vg2('atHull')); t.position.set(0, 1.47, .55); g.add(t); part(t, vg2('atTur')); b.position.set(0, .72, -1.3); t.add(b); part(b, vg2('atGun')); return { g, t, b, bz: -1.3 }; },
      ftank: () => { const g = G3(), t = G3(), b = G3(); part(g, vg2('ftHull')); t.position.set(0, 1.37, .2); g.add(t); part(t, vg2('ftTur')); b.position.set(0, .55, -.9); t.add(b); part(b, vg2('ftGun')); return { g, t, b, bz: -.9 }; },
      rtank: () => { const g = G3(), t = G3(), b = G3(); part(g, vg2('rtHull')); t.position.set(0, 1.32, .3); g.add(t); part(t, vg2('rtTur')); b.position.set(0, .85, -.1); t.add(b); part(b, vg2('rtPod')); return { g, t, b, bz: -.1 }; },
      airliner: () => { const g = G3(), f = []; part(g, vg2('airliner')); for (const sg of [-1, 1]) part(g, vg2('engA'), sg * 5.2, 1.15, -5.05); for (const sg of [-1, 1]) { const a = new THREE.Mesh(flameGeo, Mm.glow), o = new THREE.Mesh(flameGeo2, flameOut); a.scale.set(1.6, 1.6, 1); o.scale.set(1.6, 1.6, 1); a.position.set(sg * 5.2, 1.15, -.5); o.position.copy(a.position); g.add(a, o); f.push(a, o); } return { g, f }; },
      ajet: () => { const g = G3(), f = []; part(g, vg2('ajet')); for (const sg of [-1, 1]) part(g, vg2('engJ'), sg * 1.05, 1.95, 1.85); for (const sg of [-1, 1]) { const a = new THREE.Mesh(flameGeo, Mm.glow), o = new THREE.Mesh(flameGeo2, flameOut); a.position.set(sg * 1.05, 1.95, 4.35); o.position.copy(a.position); g.add(a, o); f.push(a, o); } return { g, f }; },
      prop: () => { const g = G3(), p = G3(); part(g, vg2('prop')); p.position.set(0, 1.3, -4.75); g.add(p); part(p, vg2('propB')); return { g, p }; },
      gship: () => { const g = G3(), p = G3(), p2 = G3(); part(g, vg2('gship')); p.position.set(-3.75, 2.6, -3.0); p2.position.set(3.75, 2.6, -3.0); g.add(p, p2); part(p, vg2('propB')); part(p2, vg2('propB')); p.scale.setScalar(1.25); p2.scale.setScalar(1.25); return { g, p, p2 }; },
      sstrike: () => { const g = G3(), f = [], wl = G3(), wr = G3(); part(g, vg2('ssBody')); wl.position.set(-2.0, .97, .2); wr.position.set(2.0, .97, .2); g.add(wl, wr); part(wl, vg2('ssWL')); part(wr, vg2('ssWR')); for (const sg of [-1, 1]) { const a = new THREE.Mesh(flameGeo, Mm.glow), o = new THREE.Mesh(flameGeo2, flameOut); a.position.set(sg * .3, 1.1, 5.5); o.position.copy(a.position); g.add(a, o); f.push(a, o); } return { g, f, sw: [wl, wr] }; },
      tilt: () => { const g = G3(), nac = [], rs2 = []; part(g, vg2('tiltBody')); for (const sg of [-1, 1]) { const n = G3(), r = G3(); n.position.set(sg * 4.6, 2.5, 0); g.add(n); part(n, vg2('tiltNac')); r.position.set(0, 1.25, 0); r.scale.setScalar(.62); n.add(r); part(r, VG.rotor); nac.push(n); rs2.push(r); } return { g, r: rs2[0], r2: rs2[1], nac }; },
      drone: () => { const g = G3(), f = []; part(g, vg2('drone')); const a = new THREE.Mesh(flameGeo, Mm.glow); a.scale.set(.7, .7, .7); a.position.set(0, .6, 2.0); g.add(a); f.push(a); return { g, f }; },
      glider: () => { const g = G3(); part(g, vg2('glider')); return { g }; },
      yacht: () => { const g = G3(); part(g, vg2('yacht')); return { g }; },
      battleship: () => { const g = G3(), bt = [], ft = [], fb = []; part(g, vg2('battleship')); for (const p of BBT) { const t = G3(); t.position.set(p[0], p[1], p[2]); g.add(t); part(t, vg2('bbTur')); bt.push(t); } mount(g, BBC, 'secT', ft, fb); mount(g, BBF, 'flakT', ft, fb); return { g, bt, ft, fb }; },
      carrier: () => { const g = G3(), ft = [], fb = []; part(g, vg2('carrier')); mount(g, CVC, 'secT', ft, fb); mount(g, CVF, 'flakT', ft, fb); return { g, ft, fb }; },
      sub: () => { const g = G3(), tu = []; part(g, vg2('sub')); for (const p of SUBT) { const t = G3(); t.position.set(p[0], p[1], p[2]); g.add(t); part(t, vg2('subTur')); tu.push(t); }
        const sh = new THREE.Mesh(X.subSG || (X.subSG = new THREE.SphereGeometry(1, 28, 18)), new THREE.MeshBasicMaterial({ color: '#5fd0ff', transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); sh.scale.set(26, 22, 168); sh.position.y = 4; g.add(sh);
        const core = new THREE.Mesh(B1, Mm.redG.clone()); core.scale.setScalar(4); core.renderOrder = 12; g.add(core); return { g, tu, sh, core }; },
      armor: () => { const g = G3(), t = G3(), b = G3(); part(g, VG.armor); t.position.set(0, 2.45, .3); g.add(t); part(t, VG.boatTur); b.position.set(0, .5, 0); t.add(b); part(b, VG.boatGun); return { g, t, b }; },
      // a soldier: legs swing from the hips, the head turns, the whole body bobs as they walk (see syncModels)
      guy: col => { const g = G3(); if (!guys.has(col)) guys.set(col, soldierGeos(col)); const S2 = guys.get(col), rig = G3(); g.add(rig);
        const hip = G3(); hip.position.y = .92; rig.add(hip); part(hip, S2.body);
        const neck = G3(); neck.position.set(0, .66, 0); hip.add(neck); part(neck, S2.head);
        const lL = G3(), lR = G3(); lL.position.set(-.13, .92, 0); lR.position.set(.13, .92, 0); rig.add(lL, lR); part(lL, S2.legL); part(lR, S2.legR);
        return { g, rig, hip, neck, lL, lR, ph: 0 }; },
    };
    // a model for any vehicle type: its own build where it has one, else its family's, sized
    const tints = new Map(); X.mkV = vt => { const c = VEH[vt] || VEH.tank, m = (X.mk[vt] || X.mk[c.b])(); if (c.sc) m.g.scale.setScalar(c.sc);
      if (c.tint) m.g.traverse(o => { if (!o.isMesh || !o.material.vertexColors) return; const key = c.tint + o.material.id; let tm = tints.get(key); if (!tm) { tm = o.material.clone(); tm.onBeforeCompile = o.material.onBeforeCompile; tm.extensions = o.material.extensions; tm.color.set(c.tint); tints.set(key, tm); } o.material = tm; });
      return m; };
    const PG = X.pgeo = {
      // the Stealth Bomber's giant bomb: about 4.5 m long, dark with a red band and a big finned tail, a light blinking on its nose so it can be followed down
      mega: () => { const g = G3(), b = new THREE.Mesh(SB, Mm.dark); b.scale.set(1.5, 1.5, 3.6); g.add(b); bx(g, 3.2, .14, 1.1, Mm.dark, 0, 0, 2.9); bx(g, .14, 3.2, 1.1, Mm.dark, 0, 0, 2.9); bx(g, 3.05, 3.05, .3, Mm.red, 0, 0, .6); const l = new THREE.Mesh(SB, Mm.glow); l.scale.setScalar(.32); l.position.z = -3.5; g.add(l); g.userData.blink = l; return g; },
      rocket: () => { const g = G3(); cy(g, .1, .1, .8, Mm.white, 0, 0, 0, 8); cy(g, .01, .1, .3, Mm.red, 0, 0, -.55, 8); return g; }, hbomb: () => { const g = G3(), b = new THREE.Mesh(SB, Mm.dark); b.scale.set(.5, .5, 1.3); g.add(b); bx(g, 1.1, .06, .45, Mm.red, 0, 0, 1.1); bx(g, .06, 1.1, .45, Mm.red, 0, 0, 1.1); return g; }, bomb: () => { const g = G3(); const b = new THREE.Mesh(SB, Mm.dark); b.scale.set(.3, .3, .8); g.add(b); bx(g, .7, .04, .3, Mm.yellow, 0, 0, .7); bx(g, .04, .7, .3, Mm.yellow, 0, 0, .7); return g; },
      ball: () => { const g = G3(), b = new THREE.Mesh(SB, Mm.olive); b.scale.setScalar(.14); g.add(b); return g; }, sticky: () => { const g = G3(), b = new THREE.Mesh(SB, Mm.dark); b.scale.setScalar(.17); g.add(b); const l = new THREE.Mesh(SB, Mm.redG); l.scale.setScalar(.08); l.position.y = .15; g.add(l); return g; },
      charge: () => { const g = G3(); bx(g, .55, .4, .55, Mm.yellow, 0, 0, 0); bx(g, .6, .1, .6, Mm.dark, 0, 0, 0); const l = new THREE.Mesh(SB, Mm.redG); l.scale.setScalar(.1); l.position.y = .26; g.add(l); return g; }, shell: () => { const g = G3(); cy(g, .02, .12, 1.4, Mm.glow, 0, 0, 0, 6); return g; }, torp: () => { const g = G3(); cy(g, .16, .16, 1.6, Mm.dark, 0, 0, 0, 8); return g; } };
    X.pk = { mega: 'mega', ashell: 'shell', flak: 'shell', rocket: 'rocket', hrocket: 'rocket', nade: 'ball', hand: 'ball', sticky: 'sticky', charge: 'charge', shell: 'shell', mshell: 'bomb', bomb: 'bomb', hbomb: 'hbomb', torp: 'torp' };
    // the weapon in your hands: three shapes (gun, tube, beam weapon)
    const gun = X.gun = G3(); gun.scale.setScalar(.6); gun.position.set(.27, -.25, -.5); X.camera.add(gun);
    X.gunS = [VG.rifle, VG.tube, VG.beam].map(geo => { const g2 = G3(), m = new THREE.Mesh(geo, X.vmatFor(geo.userData.vs)); g2.add(m); return g2; });
    X.gunTip = new THREE.Mesh(B1, Mm.cyan); X.gunTip.scale.setScalar(.05); X.gunTip.position.set(0, 0, -.78); X.gunS[2].add(X.gunTip);
    X.gunM = {}; for (const k in WPN) { const geo = VG['w_' + k], g2 = G3(), m = new THREE.Mesh(geo, X.vmatFor(geo.userData.vs)); g2.add(m); g2.visible = false; X.gunM[k] = g2; gun.add(g2); }
    for (const s of X.gunS) { s.visible = false; }
  }
  /* ----- parts that come off: a destroyed rotor or tail rotor flies away spinning, a car's wheel pops off and bounces
     down the road, a wing is torn up, a track is ripped. They follow the damage every screen already shares ----- */
  const CARW = { car: [.9, .34, -1.25, 1.2], truck: [1.02, .44, -1.55, 1.65], armor: [1.15, .5, -1.65, 1.6] };
  // a torn-off plane part has come to rest: each half-metre cell it fills becomes a metal block, and the loose model goes
  // (in an online game the host does this, and everyone gets the blocks)
  function bakePart(f) { const o = f.o, g2 = o.userData.vg; if (!G || (online && !MP.isHost())) return; f.baked = 1; o.updateMatrixWorld(true); const P = X.tv5 || (X.tv5 = new THREE.Vector3()), seen = new Set(), C = [], M = [];
    for (let k = 0; k < g2.nz; k++) for (let j = 0; j < g2.ny; j++) for (let i = 0; i < g2.nx; i++) { if (!g2.V[i + g2.nx * (j + g2.ny * k)]) continue; P.set((-g2.nx / 2 + i + .5) * g2.vs, (-g2.ny / 2 + j + .5) * g2.vs, (-g2.nz / 2 + k + .5) * g2.vs); o.localToWorld(P);
      const x = Math.floor(P.x / BS), y = Math.floor(P.y / BS), z = Math.floor(P.z / BS); if (x < 0 || z < 0 || x >= NX || z >= NZ || y < 1 || y >= NY) continue; const c = x + NX * (z + NZ * y); if (seen.has(c)) continue; seen.add(c); C.push(c); M.push(9); }
    X.scene.remove(o); o.geometry.dispose(); for (let s2 = 0; s2 < C.length; s2 += 6000) hostEdit(['p', 0, C.slice(s2, s2 + 6000), M.slice(s2, s2 + 6000)], myId); }
  function flyOff(o, vx, vy, vz, spin) { if (!X.fly2) X.fly2 = []; X.scene.attach(o); X.fly2.push({ o, vx, vy, vz, sx: spin[0], sy: spin[1], sz: spin[2], t: LITE ? 14 : 24 }); if (X.fly2.length > (LITE ? 12 : 30)) { const f = X.fly2.shift(); X.scene.remove(f.o); } }
  function stepFly(dt) { if (!X.fly2 || !X.fly2.length) return; for (const f of X.fly2) { f.t -= dt; const o = f.o; if (f.rest) { if (((X.t * 10) | 0) % 6 === 0 && topAt(o.position.x, o.position.z, o.position.y) + .3 < o.position.y - .4) { f.rest = 0; f.vy = 0; } else continue; } f.vy -= 14 * dt; const dr = Math.max(0, 1 - .3 * dt); f.vx *= dr; f.vz *= dr; const ox = o.position.x, oz = o.position.z; o.position.x += f.vx * dt; o.position.y += f.vy * dt; o.position.z += f.vz * dt; o.rotation.x += f.sx * dt; o.rotation.y += f.sy * dt; o.rotation.z += f.sz * dt;
      if (solidAt(o.position.x, o.position.y, o.position.z) && !solidAt(ox, o.position.y, oz)) { o.position.x = ox; o.position.z = oz; f.vx *= -.25; f.vz *= -.25; }
      // a torn plane part that has all but stopped (on a ledge, in the water) counts as landed too
      if (o.userData.vg && !f.baked) { f.st = Math.hypot(f.vx, f.vy, f.vz) < .8 ? (f.st || 0) + dt : 0; if (f.st > 1) { f.rest = 1; bakePart(f); continue; } }
      const gy = topAt(o.position.x, o.position.z, o.position.y + .3) + .3; if (o.position.y < gy && gy - o.position.y < 1) { o.position.y = gy; if (f.vy < -2) { f.vy *= -.35; f.vx *= .7; f.vz *= .7; f.sx *= .6; f.sy *= .6; f.sz *= .6; if (Math.random() < .6) puff(1, o.position.x, gy, o.position.z, rs(1), .5, rs(1), .5); } else { f.vy = 0; f.vx *= Math.max(0, 1 - 3 * dt); f.vz *= Math.max(0, 1 - 3 * dt); f.sx *= .9; f.sz *= .9; if (Math.hypot(f.vx, f.vz) < .2) { f.rest = 1; if (o.userData.vg && !f.baked) bakePart(f); } } } } if (X.fly2.some(f => f.baked)) X.fly2 = X.fly2.filter(f => !f.baked);
    while (X.fly2.length && X.fly2[0].t <= 0) { const f = X.fly2.shift(); X.scene.remove(f.o); } }
  // an engine on fire in flight: a bright flame streaming back from it (laid down along the path it flew, so it is one
  // unbroken streak however fast it goes), black smoke behind that, sparks
  function airFire(v, m, dt, n) { vinit(); const E = vc(v).eng || [[0, 1, 0]], sc = Math.sqrt(vq(v, 'sc', 1)); m.g.updateMatrixWorld(); if (!m.fp) m.fp = [];
    for (let i = 0; i < Math.min(n, E.length); i++) { const e = E[i], p = m.g.localToWorld(X.vt2.set(e[0], e[1], e[2])), q = m.fp[i] || [p.x, p.y, p.z], dl = Math.hypot(p.x - q[0], p.y - q[1], p.z - q[2]), steps = dl > 30 ? 1 : Math.min(LITE ? 3 : 6, Math.max(1, Math.ceil(dl / .9)));
      for (let k = 0; k < steps; k++) { const t = (k + Math.random()) / steps, x = q[0] + (p.x - q[0]) * t, y = q[1] + (p.y - q[1]) * t, z = q[2] + (p.z - q[2]) * t;
        puff(2, x + rs(.25), y + rs(.25), z + rs(.25), rs(.8), .4 + Math.random() * .8, rs(.8), (1.1 + Math.random() * .7) * sc); if (Math.random() < .35) puff(-1, x, y, z, 0, .2, 0, .55 * sc); if (Math.random() < (LITE ? .25 : .45)) puff(5, x + rs(.4), y + rs(.4), z + rs(.4), rs(.5), .9, rs(.5), (1.3 + Math.random() * .7) * sc); }
      m.fp[i] = [p.x, p.y, p.z]; if (Math.random() < (LITE ? 6 : 14) * dt) puff(3, p.x, p.y, p.z, rs(3), rs(2), rs(3), .2); } }
  function partsOff(v, m) { if (v.dead) return; const d = fwd(v.yaw), sdx = -d[2], sdz = d[0], vel = [v.vx || 0, v.vy || 0, v.vz || 0];
    // rotors
    if (m.r && !m.rOff && (v.pR || 0) >= 1) { m.rOff = 1; flyOff(m.r, vel[0] + rs(4), 7 + Math.random() * 4, vel[2] + rs(4), [rs(2), 22, rs(2)]); if (m.r2) flyOff(m.r2, vel[0] + rs(4), 6 + Math.random() * 4, vel[2] + rs(4), [rs(2), -20, rs(2)]); for (let k = 0; k < 6; k++) debris(v.x + rs(1), v.y + 3, v.z + rs(1), rs(6), 2 + Math.random() * 4, rs(6), .12, 10, 6); FX.snd('ram'); }
    // a plane's wing or tail destroyed in flight comes off for real: it tumbles away and lands as a solid piece
    if (v.k === 'jet') for (const [pk, part, sg] of [['pWL', 'wl', -1], ['pWR', 'wr', 1], ['pT', 'tail', 0]]) if ((v[pk] || 0) >= 1 && !(m.torn && m.torn[part])) tearOff(v, part, [vel[0] + sdx * sg * 5 + rs(2), 2 + Math.random() * 3, vel[2] + sdz * sg * 5 + rs(2)], [rs(4), rs(4), sg * 6 + rs(2)]);
    if (m.tr && !m.trOff && (v.pT || 0) >= 1 && v.k === 'heli') { m.trOff = 1; if (m.tr.visible) flyOff(m.tr, vel[0] + sdx * 4, 4, vel[2] + sdz * 4, [18, rs(3), rs(3)]); }
    // car wheels: the wheel carved out of the car, a new wheel thrown from where it was
    if (v.k === 'car' && (v.lw || 0) !== (m.lwD || 0)) { const W2 = CARW[v.vt] || CARW.car, nw = (v.lw || 0) & ~(m.lwD || 0); m.lwD = v.lw;
      for (let w = 0; w < 4; w++) if ((nw >> w) & 1) { const sx = w & 1 ? 1 : -1, lz = w < 2 ? W2[2] : W2[3], wx = v.x + sdx * sx * W2[0] - d[0] * lz, wz = v.z + sdz * sx * W2[0] - d[2] * lz, wy = v.y + W2[1];
        FX.vehCarve(v, wx, wy, wz, W2[1] + .12); const g = new THREE.Mesh(X.wheelG || (X.wheelG = new THREE.CylinderGeometry(1, 1, .26, 10).rotateZ(Math.PI / 2)), X.M.black); g.scale.set(1, W2[1], W2[1]); g.position.set(wx, wy, wz); g.rotation.y = v.yaw; g.castShadow = !LITE; X.scene.add(g);
        flyOff(g, vel[0] + sdx * sx * (3 + Math.random() * 3), 3 + Math.random() * 3, vel[2] + sdz * sx * (3 + Math.random() * 3), [rs(6), rs(2), 12 * sx]); for (let k = 0; k < 5; k++) puff(3, wx, wy, wz, rs(3), 1 + Math.random() * 2, rs(3), .4); } }
    // a torn wing and a ripped track
    if (v.k === 'jet' && (v.pT || 0) >= 1 && !m.offpT) { m.offpT = 1; tearOff(v, 'tail', [vel[0] * .9 + rs(3), (v.vy || 0) + 2, vel[2] * .9 + rs(3)], [rs(4), rs(4), rs(4)]); }
    if (v.k === 'jet') for (const [pk, sx] of [['pWL', -1], ['pWR', 1]]) if ((v[pk] || 0) >= 1 && !m['off' + pk]) { m['off' + pk] = 1; const sc = vq(v, 'sc', 1); if (!tearOff(v, sx < 0 ? 'wl' : 'wr', [vel[0] * .92 + sdx * sx * 3, (v.vy || 0) + 1, vel[2] * .92 + sdz * sx * 3], [rs(3), rs(3), sx * 5])) for (const span of [1.8, 2.7, 3.6]) FX.vehCarve(v, v.x + sdx * sx * span * sc, v.y + 1.05 * sc, v.z + sdz * sx * span * sc, .7 * sc); for (let k = 0; k < 8; k++) debris(v.x + sdx * sx * 2.5 * sc, v.y + 1, v.z + sdz * sx * 2.5 * sc, vel[0] * .5 + rs(4), Math.random() * 3, vel[2] * .5 + rs(4), .15 + Math.random() * .15, 9, 8); }
    if (v.k === 'tank') for (const [pk, sx] of [['pTL', -1], ['pTR', 1]]) if ((v[pk] || 0) >= 1 && !m['off' + pk]) { m['off' + pk] = 1; const sc = vq(v, 'sc', 1); for (const lz of [-2, 0, 2]) FX.vehCarve(v, v.x + sdx * sx * 1.75 * sc - d[0] * lz * sc, v.y + .45, v.z + sdz * sx * 1.75 * sc - d[2] * lz * sc, .55); for (let k = 0; k < 10; k++) debris(v.x + sdx * sx * 1.9 * sc + rs(2), v.y + .4, v.z + sdz * sx * 1.9 * sc + rs(2), sdx * sx * (1 + Math.random() * 3), 1 + Math.random() * 2, sdz * sx * (1 + Math.random() * 3), .16 + Math.random() * .12, 17, 10); }
    // sparks from a car dragging on a bare corner
    if (v.k === 'car' && v.lw && Math.abs(v.sp || 0) > 3 && Math.random() < .5) { const W2 = CARW[v.vt] || CARW.car; for (let w = 0; w < 4; w++) if ((v.lw >> w) & 1) { const sx = w & 1 ? 1 : -1, lz = w < 2 ? W2[2] : W2[3]; puff(3, v.x + sdx * sx * W2[0] - d[0] * lz, v.y + .05, v.z + sdz * sx * W2[0] - d[2] * lz, rs(1.5) - d[0] * 2, .5 + Math.random(), rs(1.5) - d[2] * 2, .3); } }
  }
  function syncModels(dt) { stepFly(dt);
    const seen = new Set();
    for (const v of G.vehs) { let m = X.vm.get(v.id); if (!m) { m = X.mkV(v.vt); m.g.rotation.order = 'YXZ'; X.scene.add(m.g); X.vm.set(v.id, m); }
      if (v.dead) { if (!m.wreck) { m.wreck = 1; m.g.position.set(v.x, v.y, v.z); if (!X.wreckM) X.wreckM = new THREE.MeshLambertMaterial({ vertexColors: true, color: '#3b3632' }); if (!X.wreckA) X.wreckA = new THREE.MeshLambertMaterial({ vertexColors: true, color: '#8d847c' }); for (let k = 0; k < 4; k++) FX.vehCarve(v, v.x + rs(1.6), v.y + .6 + Math.random() * 1.4, v.z + rs(1.6), .7 + Math.random() * .5); const wm = v.k === 'jet' || v.k === 'heli' ? X.wreckA : X.wreckM; if (m.f) for (const fl of m.f) fl.visible = false; m.g.traverse(o => { if (o.isMesh && o.visible && (!m.f || !m.f.includes(o))) o.material = wm; });
          const top = m.t || (m.rOff ? null : m.r); if (top) { X.scene.attach(top); m.fly = { o: top, vx: rs(5), vy: 9 + Math.random() * 4, vz: rs(5), w: rs(5) }; } }
        m.g.position.set(v.x, v.y, v.z); m.g.rotation.set(v.pitch, v.yaw, v.roll);
        // a wreck burns out: thick smoke at first, flames for a while, then fading away (about 35 s), never forever
        m.burn = (m.burn || 0) + dt; const fade = m.burn < 20 ? 1 : Math.max(0, 1 - (m.burn - 20) / 15);
        if (m.burn < 8 && Math.random() < dt * (v.wk ? 40 : 14)) puff(Math.random() < .5 ? 2 : 5, v.x + rs(1.2), v.y + 1 + Math.random(), v.z + rs(1.2), rs(1), 2.5, rs(1), 1.4);
        // an aircraft wreck burns on long after: flames over the wreck and a column of black smoke
        else if ((v.k === 'jet' || v.k === 'heli') && fade > 0 && !(v.wk && v.wk.gT < 0)) { const sc2 = Math.sqrt(vq(v, 'sc', 1)) * fade; if (Math.random() < dt * (LITE ? 10 : 22) * sc2) puff(2, v.x + rs(1.6 * sc2), v.y + .6 + Math.random(), v.z + rs(1.6 * sc2), rs(.5), 1.5 + Math.random(), rs(.5), 1 + Math.random() * .6); if (Math.random() < dt * (LITE ? 5 : 10) * fade) puff(5, v.x + rs(1), v.y + 2, v.z + rs(1), rs(.6) + .6, 3 + Math.random() * 2, rs(.6), 1.8 + Math.random()); }
        if (v.wk && (v.wk.gT < 0 || v.wk.q.length) && (v.k === 'jet' || v.k === 'heli') && Math.random() < fade) airFire(v, m, dt, v.wk.gT < 0 ? 4 : 1);
        const f = m.fly; if (f && f.vy !== null) { const o = f.o; o.position.x += f.vx * dt; o.position.y += f.vy * dt; o.position.z += f.vz * dt; f.vy -= 14 * dt; o.rotation.x += f.w * dt; o.rotation.z += f.w * .6 * dt; const gy = topAt(o.position.x, o.position.z, o.position.y + .3); if (o.position.y < gy && f.vy < 0 && gy - o.position.y < 1) { o.position.y = gy; f.vy = null; } else if (solidAt(o.position.x, o.position.y, o.position.z)) { f.vx *= -.3; f.vz *= -.3; o.position.x += f.vx * dt * 2; o.position.z += f.vz * dt * 2; } }
        continue; }
      if (m.wreck) { X.scene.remove(m.g); if (m.fly) X.scene.remove(m.fly.o); m.g.traverse(o => { if (o.isMesh && o.userData.own) o.geometry.dispose(); }); X.vm.delete(v.id); continue; }
      m.g.visible = true; m.g.position.set(v.x, v.y, v.z); m.g.rotation.set(v.pitch, v.yaw, v.roll); if (m.wP && (X.fr || 0) - (m.wF || -99) >= 4) { m.wP = 0; m.wF = X.fr || 0; wingLeft(v, m); }
      if (m.t) { m.t.rotation.y = v.tur - v.yaw; m.b.rotation.x = v.tp - (v.k === 'tank' ? v.pitch * Math.cos(v.tur - v.yaw) : 0); if (v.k === 'tank') { m.b.position.z = m.bz + Math.max(0, v.rec || 0) * .5; m.b.scale.z = (v.pG || 0) >= 1 ? .4 : 1; } }
      if (m.bt) for (const t of m.bt) t.rotation.y = v.tur - v.yaw;
      if (m.ft) { for (const t of m.ft) t.rotation.y = v.tur - v.yaw; for (const b of m.fb) b.rotation.x = Math.max(v.tp || 0, .12); }
      if (m.sh) { const s0 = v.sh === undefined ? SUBSH : v.sh; m.sh.visible = s0 > 0; m.sh.material.opacity = .06 + .1 * (s0 / SUBSH) + Math.max(0, v.shF || 0) * .6; if (v.core) m.core.position.set(v.core[0], v.core[1], v.core[2]); m.core.material.depthTest = s0 > 0; m.core.visible = s0 <= 0 || myRole() === 'c'; m.core.scale.setScalar(3.6 + Math.sin(X.t * 6) * .4);
        m.tu.forEach((t, i) => { const dead = v.turs ? v.turs[i].hp <= 0 : ((v.tm || 0) >> i) & 1; t.visible = !dead; if (v.turs) t.rotation.y = v.turs[i].ay - v.yaw; }); }
      if (m.r && !m.rOff) { m.r.rotation.y = v.rot; if (m.r2) m.r2.rotation.y = -v.rot; } if (m.p && !m.pOff) { m.p.rotation.z = v.rot * 1.7; if (m.p2) m.p2.rotation.z = -v.rot * 1.7; } if (m.sw) { m.sw[0].rotation.y = (v.sw || 0) * .85; m.sw[1].rotation.y = -(v.sw || 0) * .85; } if (m.nac) for (const n of m.nac) n.rotation.x = -(v.tm || 0) * 1.45; if (m.tr && !m.trOff) m.tr.rotation.x = v.rot * 1.3;
      partsOff(v, m);
      if (m.f) { const k = v.air ? cl((v.sp - 28) / 40, .3, 1.2) : v.sp / 40; for (let q = 0; q < m.f.length; q++) { m.f[q].scale.set(1, 1, (q % 2 ? 1.7 : 2.4) * k * (.9 + Math.random() * .2)); m.f[q].visible = k > .05; } }
      // smoke pouring from a damaged rotor, tail or wing
      { const d = fwd(v.yaw); for (const [pk, ox, oy, oz] of v.k === 'heli' ? [['pR', 0, 2.4, 0], ['pT', -d[0] * 3.6, 1.4, -d[2] * 3.6], ['pE', 0, 2.2, 0]] : v.k === 'tank' ? [['pE', -d[0] * 2.4, 1.6, -d[2] * 2.4], ['pTL', d[2] * 1.8, .6, -d[0] * 1.8], ['pTR', -d[2] * 1.8, .6, d[0] * 1.8], ['pTu', 0, 2.6, 0]] : v.k === 'car' ? [['pE', d[0] * 1.6, 1, d[2] * 1.6], ['pF', -d[0] * 1.6, 1, -d[2] * 1.6]] : v.k === 'jet' ? [['pWL', -d[2] * 2.2, .9, d[0] * 2.2], ['pWR', d[2] * 2.2, .9, -d[0] * 2.2], ['pT', -d[0] * 4, 1.3, -d[2] * 4]] : []) { const pv = v[pk] || 0; if (pv > .25 && !v.dead && Math.random() < dt * 20 * pv) puff(pv > .7 ? 5 : 0, v.x + ox + rs(.4), v.y + oy, v.z + oz + rs(.4), rs(.4), 1.5, rs(.4), .8 + pv); } }
      // damage shows as smoke that thickens: white, then grey, then black
      { const hf = v.hp / vc(v).hp; if (hf < .7 && Math.random() < dt * (hf < .45 ? 14 : 6)) puff(hf < .2 ? 5 : hf < .45 ? 0 : 6, v.x + rs(.6), v.y + 1.6, v.z + rs(.6), rs(.5), 2, rs(.5), 1); if ((v.dis || v.hp < vc(v).hp * .25) && Math.random() < dt * (v.dis ? 30 : 12)) puff(5, v.x + rs(1.4), v.y + 1.2 + Math.random(), v.z + rs(1.4), rs(.8), 3, rs(.8), v.dis ? 1.8 : 1.3); if (v.leak && Math.random() < dt * 10) puff(5, v.x + rs(.5), v.y + .6, v.z + rs(.5), rs(.3), 1.2, rs(.3), .8); }
      // a plane or helicopter hit hard enough burns in the air: a flame from its engine, a ribbon of black smoke, sparks
      if ((v.k === 'jet' || v.k === 'heli') && (v.hp < vc(v).hp * .3 || (v.pE || 0) >= .66)) airFire(v, m, dt, v.hp < vc(v).hp * .15 ? 2 : 1);
      if (v.k === 'boat' && Math.abs(v.sp) > 3 && Math.random() < dt * 30) { const d = fwd(v.yaw); puff(4, v.x - d[0] * 3 + rs(.8), SEA + .1, v.z - d[2] * 3 + rs(.8), rs(1.5), 1.5 + Math.random() * 2, rs(1.5), 1); }
      if (v.k === 'heli' && v.air && v.y - Math.max(topAt(v.x, v.z, v.y), SEA) < 6 && Math.random() < dt * 10) { const a = Math.random() * TAU; puff(v.y < SEA + 6 && topAt(v.x, v.z, v.y) < SEA ? 4 : 1, v.x + Math.cos(a) * 3, Math.max(topAt(v.x, v.z, v.y), SEA) + .2, v.z + Math.sin(a) * 3, Math.cos(a) * 5, .5, Math.sin(a) * 5, 1.2); } }
    for (const p of G.projs) { if (!p.m) { p.m = (X.pgeo[X.pk[p.k]] || X.pgeo.bomb)(); X.scene.add(p.m); X.pm.push(p); } p.m.position.set(p.x, p.y, p.z); if (p.k === 'mega') { const l = p.m.userData.blink; if (l) l.visible = Math.floor(X.t * 4) % 2 === 0; if (Math.random() < dt * 30) puff(2, p.x + rs(.6), p.y + 1.5, p.z + rs(.6), 0, .5, 0, 1.6); } if (!p.stuck) { const sp = Math.hypot(p.vx, p.vy, p.vz); if (sp > .5) p.m.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz), p.m.rotateY(Math.PI); }
      if ((p.k === 'rocket' || p.k === 'hrocket') && Math.random() < dt * 60) puff(Math.random() < .5 ? 2 : 0, p.x, p.y, p.z, rs(.4), rs(.4), rs(.4), .45); else if (p.k === 'torp' && Math.random() < dt * 30) puff(4, p.x, SEA + .05, p.z, rs(.5), 1.2, rs(.5), .5); else if ((p.k === 'sticky' || p.k === 'charge') && p.m.children.length > 1) p.m.children[p.m.children.length - 1].visible = (X.t * (p.fuse && p.fuse < 1.5 ? 10 : 3)) % 1 < .5; }
    if (X.pm.some(p => p.gone || !G.projs.includes(p))) X.pm = X.pm.filter(p => { if (p.gone || !G.projs.includes(p)) { X.scene.remove(p.m); p.m = null; return false; } return true; });
    for (const id in OTH) { const o = OTH[id]; let m = X.rm.get(id); if (!m) { m = X.mk.guy(o.col || '#3ec5ff'); X.scene.add(m.g); X.rm.set(id, m); } seen.add(id); const k = Math.min(1, 12 * dt), ah = netAhead(o), px = o.x + (o.nvx || 0) * ah, py = o.y + (o.nvy || 0) * ah, pz = o.z + (o.nvz || 0) * ah; o.sx = lp(o.sx === undefined ? px : o.sx, px, k); o.sy = lp(o.sy === undefined ? py : o.sy, py, k); o.sz = lp(o.sz === undefined ? pz : o.sz, pz, k); m.g.visible = !o.v; const mv = Math.hypot(o.sx - (m.lx === undefined ? o.sx : m.lx), o.sz - (m.lz === undefined ? o.sz : m.lz)) / Math.max(dt, .001); m.lx = o.sx; m.lz = o.sz; m.spd = lp(m.spd || 0, Math.min(mv, 9), Math.min(1, 8 * dt));
      if (m.lL) { const w = Math.min(1, m.spd / 5); m.ph += dt * (4 + m.spd * 1.3); const sw = Math.sin(m.ph) * .7 * w; m.lL.rotation.x = sw; m.lR.rotation.x = -sw; m.rig.position.y = Math.abs(Math.cos(m.ph)) * .05 * w; m.hip.rotation.x = -.12 * w; m.hip.rotation.y = Math.sin(m.ph) * .06 * w; m.neck.rotation.x = .1 * w; }
      m.g.position.set(o.sx, o.sy, o.sz); m.g.rotation.y = o.yw; }
    for (const [id, m] of X.rm) if (!seen.has(id)) { X.scene.remove(m.g); X.rm.delete(id); }
  }
  function clearModels() { for (const m of X.vm.values()) { X.scene.remove(m.g); if (m.fly) X.scene.remove(m.fly.o); } X.vm.clear(); if (X.fly2) { for (const f of X.fly2) X.scene.remove(f.o); X.fly2 = []; } for (const p of X.pm) if (p.m) X.scene.remove(p.m); X.pm = []; for (const m of X.rm.values()) X.scene.remove(m.g); X.rm.clear(); }
  function renderFrame(dt, noDraw) {
    X.t += dt; const cam = X.camera, playing = scr === 'play' && G;
    const PF = X.pf, T0 = PF ? performance.now() : 0; meshWork(X.loadN ? 16 : LITE ? 4 : 7); if (X.loadN && dirty.size === 0 && !X.mjob) { X.loadN = 0; warmShaders(); } const T1 = PF ? performance.now() : 0; if (!X.vre) X.vre = new Set(); vehRemesh(LITE ? 3 : 5); bodyRemesh(LITE ? 2 : 4); const T2 = PF ? performance.now() : 0;
    { const a = PF ? performance.now() : 0; tearStep(); if (PF) PF.tear = Math.max(PF.tear || 0, performance.now() - a); } if (G) syncModels(dt);
    // the see-through outline of a plane being placed: green where it fits, red where it does not
    if (G && PLC && PLC.vis && scr === 'play') { if (!X.gh || X.gh.vt !== PLC.vt) { if (X.gh) X.scene.remove(X.gh.g); const m = X.mkV(PLC.vt), mat = X.ghM || (X.ghM = new THREE.MeshBasicMaterial({ color: '#5cf28a', transparent: true, opacity: .32, depthWrite: false })); m.g.traverse(o => { if (o.isMesh) o.material = mat; }); if (m.f) for (const f of m.f) f.visible = false; X.gh = { vt: PLC.vt, g: m.g }; X.scene.add(m.g); }
      X.gh.g.visible = true; X.gh.g.position.set(PLC.x, PLC.y, PLC.z); X.gh.g.rotation.set(0, PLC.yaw, 0); X.ghM.color.set(PLC.ok ? '#5cf28a' : '#ff5a4a'); X.ghM.opacity = .26 + .1 * Math.sin(X.t * 6); } else if (X.gh) X.gh.g.visible = false;
    const T3 = PF ? performance.now() : 0;
    stepBodies(dt); const T4 = PF ? performance.now() : 0; stepDebris(dt); stepParts(dt); stepFx(dt); if (PF) { const T5 = performance.now(); PF.mesh = Math.max(PF.mesh || 0, T1 - T0); PF.vre = Math.max(PF.vre || 0, T2 - T1); PF.sync = Math.max(PF.sync || 0, T3 - T2); PF.bod = Math.max(PF.bod || 0, T4 - T3); PF.fx = Math.max(PF.fx || 0, T5 - T4); }
    if (playing) { const v = ME.veh, sh = X.shake, big = (v && vc(v).big) || (G && G.mode === 'sub'); X.bigView = big; X.scene.fog.near = big ? X.fogN * 3 : X.fogN; X.scene.fog.far = big ? Math.max(750, X.fogF * 2.2) : X.fogF;
      if (v) { const q = vehCam(v), px = q[0], py = q[1], pz = q[2]; cam.position.set(px + rs(sh) * .2, py + rs(sh) * .2, pz + rs(sh) * .2); cam.rotation.set(ME.pitch + rs(sh) * .01, ME.yaw + rs(sh) * .01, v.k === 'jet' ? v.roll * .25 : 0); cam.fov = lp(cam.fov, v.k === 'jet' ? 66 + (v.sp - 46) * .35 : 62, .1); }
      else if (ME.wr && G.vehs[ME.wr.id - 1]) { const q = vehCam(G.vehs[ME.wr.id - 1]); cam.position.set(q[0] + rs(sh) * .2, q[1] + rs(sh) * .2, q[2] + rs(sh) * .2); cam.rotation.set(ME.pitch, ME.yaw, 0); cam.fov = lp(cam.fov, 62, .1); }
      else if (ME.dead && ME.crash && G.vehs[ME.crash.id - 1]) { const w = G.vehs[ME.crash.id - 1], c = vc(w), C = ME.crash; C.rt += dt; const an = C.a + C.rt * .35, ds = c.cam * 1.4 + 5 - Math.min(3, C.rt); let px = w.x + Math.sin(an) * ds, pz = w.z + Math.cos(an) * ds, py = w.y + c.ch + 3.5; py = Math.max(py, topAt(px, pz, py + 2) + 1, SEA + .8);
        cam.position.set(px + rs(sh) * .3, py + rs(sh) * .3, pz + rs(sh) * .3); cam.lookAt(w.x, w.y + 1, w.z); cam.fov = lp(cam.fov, 58, .1); }
      else { cam.position.set(ME.x + rs(sh) * .06, ME.y + (ME.dead ? .5 : 1.6) + rs(sh) * .06, ME.z + rs(sh) * .06); cam.rotation.set(ME.pitch + rs(sh) * .012 + (X.rec || 0) * .03, ME.yaw + rs(sh) * .012, ME.dead ? .5 : 0); cam.fov = lp(cam.fov, IN.sprint && IN.f > 0 ? 67 : 62, .15); }
      cam.updateProjectionMatrix(); const w = WPN[curW()]; X.gun.visible = !v && !ME.dead && !ME.wr && !(G && G.mode === 'hide' && myRole() === 'h'); { const ck = curW(); for (const k in X.gunM) X.gunM[k].visible = k === ck; if (X.gunM[ck]) syncUp(ck, X.t); } X.gun.position.set(.3, -.27 - (ME.gnd ? Math.abs(Math.sin(X.t * 9)) * .012 * Math.min(1, Math.hypot(ME.vx, ME.vz) / 5) : 0), -.56 + (X.rec || 0) * .1); X.gun.rotation.x = (X.rec || 0) * .12; X.gunTip.scale.setScalar(.05 * (1 + ME.chg * 3 + ME.heat * 1.5));
      if (ME.jet && Math.random() < dt * 40) puff(2, ME.x, ME.y + .6, ME.z, rs(.6), -4, rs(.6), .5); }
    else { const a = X.t * .06 + 1; cam.position.set(128 + Math.cos(a) * 105, 46 + Math.sin(X.t * .1) * 6, 150 + Math.sin(a) * 105); cam.lookAt(128, 14, 150); cam.fov = 60; X.scene.fog.near = 140; X.scene.fog.far = 520; cam.updateProjectionMatrix(); X.gun.visible = false; }
    if (X.env && X.env.snow && Math.random() < 1) for (let i = 0, n = Math.round(dt * (LITE ? 30 : 70)); i < n; i++) puff(-1, cam.position.x + rs(28), cam.position.y + 10 + rs(4), cam.position.z + rs(28), rs(.6) + .4, -1.4, rs(.6), 1);
    if (LM.smoke && W[LM.smoke[3] + NX * (LM.smoke[5] + NZ * LM.smoke[4])] && Math.random() < dt * (LITE ? 5 : 9)) puff(5, LM.smoke[0] + rs(.5), LM.smoke[1], LM.smoke[2] + rs(.5), 1.2 + rs(.4), 2.2, rs(.4), 1.5);
    X.sky.position.copy(cam.position); X.seaTex.offset.set(X.t * .004, X.t * .0025); X.wn.offset.set(X.t * .011, -X.t * .007); X.wn2.offset.set(-X.t * .02, X.t * .013); X.sea.position.x = Math.round(cam.position.x / 100) * 100; X.sea.position.z = Math.round(cam.position.z / 100) * 100; for (const c of X.clouds.children) { c.position.x += dt * 3; if (c.position.x > 800) c.position.x = -800; }
    if (LM && LM.res) { const flood = G && G.flood ? G.flood : 0, y = lp(LM.res[3], SEA - .05, sm(flood)); X.res.position.set(LM.res[0], y, LM.res[1]); X.res.scale.setScalar(LM.res[2] * (1 - .25 * sm(flood))); X.res.material.map.offset.set(X.t * .006, 0);
      if (G && flood > 0 && flood < 1 && Math.random() < dt * 60) puff(4, 125 + rs(4), SEA + Math.random() * 4, 44 - Math.random() * 16, rs(3), 2, -8 - Math.random() * 8, 2.4); }
    { const t = playing ? ME : { x: 128, y: 10, z: 150 }, sx = Math.round(t.x / 12) * 12, sy = Math.round(t.y / 12) * 12, sz = Math.round(t.z / 12) * 12, key = sx + ',' + sy + ',' + sz; X.shT -= dt;
      if (key !== X.shKey) { X.shKey = key; X.sun.target.position.set(sx, sy, sz); const so = X.sunOff || [180, 156, 92]; X.sun.position.set(sx + so[0], sy + so[1], sz + so[2]); X.sun.target.updateMatrixWorld(); X.shDirty = true; }
      if (!X.noShadow && (!LITE || (X.shDirty && X.shT <= 0) || (X.bodies.length && X.shT <= 0))) { X.renderer.shadowMap.needsUpdate = true; X.shDirty = false; X.shT = LITE ? (X.bodies.length ? .12 : .35) : 0; } }
    // chunks lost in the haze are not drawn at all
    if ((X.fr = (X.fr || 0) + 1) % 6 === 0) { const far = X.scene.fog.far + 6, p = cam.position; const LR = loadR() + 90; if (!X.parked) X.parked = new Set(); for (const [k, m] of X.chunks) { const b = m.geometry.boundingSphere, d = Math.hypot(b.center.x - p.x, b.center.y - p.y, b.center.z - p.z) - b.radius; m.visible = d < far; if (d > LR) { X.scene.remove(m); m.geometry.dispose(); X.chunks.delete(k); X.parked.add(k); } } }
    // build the vehicle models ahead of time, while the island loads or the menu is up, so the first one spawned never stalls
    if ((X.loadN || !playing) && (X.pre = (X.pre || 0) + 1) % 3 === 0) { const ks = Object.keys(MK2), k = ks.find(n => !VG2[n] && n !== 'sub'); if (k) vg2(k); }
    // and the hollow insides of the aircraft, one a frame, so the first hit on one never stalls
    else if ((X.loadN || !playing) && X.pre % 3 === 1) { for (const vt of ['jet', 'ijet', 'bjet', 'heli', 'sheli', 'hheli', 'airliner', 'prop', 'ajet', 'swing', 'gship', 'sstrike', 'tilt', 'drone', 'glider']) { const geo = (X.vg && X.vg[vt]) || VG2[vt], vx = geo && geo.userData && geo.userData.vox; if (vx && !vx.Vh) { vx.Vh = hollowCore(vx, VEH[vt].b === 'jet' ? (FUSW[vt] || 1) * 1.05 : 99); break; } } }
    if (!noDraw) { if (!LITE && !X.noPost) postRender(cam); else X.renderer.render(X.scene, cam); }
    // a slow device drops to the smooth look by itself
    // the resolution follows the frame rate: fewer pixels the moment it slows, more again when there is time to spare
    if (dt > 0 && !X.loadN && playing) { X.drT = (X.drT || 0) - dt; if (X.drT <= 0) { X.drT = .6; const p0 = X.pr; if (X.fpsA < 47 && X.pr > X.prMin) X.pr = Math.max(X.prMin, X.pr - .1); else if (X.fpsA > 58 && X.pr < X.prMax) X.pr = Math.min(X.prMax, X.pr + .05); if (X.pr !== p0) onResize(); } }
    if (dt > 0 && !X.loadN) { X.fpsA = lp(X.fpsA, 1 / dt, .03); const atMin = X.pr <= X.prMin + .01; if (playing && atMin && X.fpsA < 28 && !LITE && SV.lite !== 0) { X.slow += dt; if (X.slow > 5) { LITE = true; X.noPost = true; setQuality(); X.slow = 0; toast('Switched to Balanced graphics'); } } else if (playing && atMin && X.fpsA < 24 && LITE && !X.noShadow) { X.slow += dt; if (X.slow > 6) { X.noShadow = true; setQuality(); X.slow = 0; toast('Shadows off, for speed'); } } else if (playing && atMin && X.fpsA < 22 && LITE && !X.noAO) { X.slow += dt; if (X.slow > 6) { X.noAO = true; for (const k of X.chunks.keys()) dirty.add(k); X.slow = 0; toast('Lighter shading, for speed'); } } else if (playing && atMin && X.fpsA < 20 && X.noAO && !X.low && SV.lite === -1) { X.slow += dt; if (X.slow > 6) { X.autoLow = true; applyQ(); X.slow = 0; toast('Low graphics, for speed'); } } else X.slow = Math.max(0, X.slow - dt); }
    audioFrame(dt);
  }
