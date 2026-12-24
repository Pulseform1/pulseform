  /* ---------- the museum: three by three rooms, wide doorways between them. North, east, south and west are the wings. ---------- */
  const RM = 11, HALF = RM * 1.5, WH = 4.4, DOOR = 1.7, EXR = .62;
  const ROOMS = [
    { n: 'Café', c: '#d99a3a', w: -1 }, { n: WINGS[0].n, c: '#b8663c', w: 0 }, { n: 'Gift Shop', c: '#d8574f', w: -1 },
    { n: WINGS[3].n, c: '#2f4a8a', w: 3 }, { n: 'Atrium', c: '#c9b48a', w: -1 }, { n: WINGS[1].n, c: '#e6dfe8', w: 1 },
    { n: 'Garden Room', c: '#5f9a86', w: -1 }, { n: WINGS[2].n, c: '#3d7148', w: 2 }, { n: 'Store Room', c: '#7a7690', w: -1 },
  ].map((r, i) => Object.assign(r, { i, x: (i % 3 - 1) * RM, z: (Math.floor(i / 3) - 1) * RM }));
  const roomAt = (x, z) => ROOMS[cl(Math.floor((x + HALF) / RM), 0, 2) + 3 * cl(Math.floor((z + HALF) / RM), 0, 2)];
  // walls as flat boxes [x0, z0, x1, z1]
  const FIXED = (() => { const t = .15, W = []; for (const s of [-1, 1]) { W.push([-HALF - .3, s * HALF - .3, HALF + .3, s * HALF + .3], [s * HALF - .3, -HALF - .3, s * HALF + .3, HALF + .3]); } for (const c of [-RM / 2, RM / 2]) for (let i = -1; i <= 1; i++) { const m = i * RM; W.push([c - t, m - RM / 2, c + t, m - DOOR], [c - t, m + DOOR, c + t, m + RM / 2], [m - RM / 2, c - t, m - DOOR, c + t], [m + DOOR, c - t, m + RM / 2, c + t]); } return W; })();
  /* what stands where this round. stage 0: what guards study; stage 1: after the evening delivery (some new, some moved) */
  let MAP = null;
  function layout(seed, stage) {
    const R = rng(seed), M = { seed, walls: FIXED.slice(), scr: [], ex: [], gold: [], props: [], late: 0 };
    for (const r of ROOMS) if (r.w >= 0) { const v = R() < .5, s = R() < .5 ? -1 : 1, a = R() < .5 ? -1 : 1, x = r.x + s * 2.7, z = r.z + a * 2.7; const b = v ? [x - .12, z - 1.3, x + .12, z + 1.3] : [x - 1.3, z - .12, x + 1.3, z + .12]; M.walls.push(b); M.scr.push({ b, v, r: r.i }); }
    const free = (x, z, m) => { for (const b of M.walls) if (x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m) return false; return true; }, lane = (r, x, z, w) => Math.abs(x - r.x) > w && Math.abs(z - r.z) > w;
    const spot = (r, gap, m, w = 1.25) => { for (let k = 0; k < 160; k++) { const x = r.x + R.r(-4.6, 4.6), z = r.z + R.r(-4.6, 4.6); if (lane(r, x, z, w) && free(x, z, m) && M.ex.every(e => hyp(e.x - x, e.z - z) > gap) && M.props.every(e => hyp(e.x - x, e.z - z) > gap * .5 + e.r) && M.gold.every(e => hyp(e.x - x, e.z - z) > 1.4)) return [r3(x), r3(z)]; } return null; };
    M.props.push({ k: 'centre', x: 0, z: 0, r: 1.5, a: 0 });
    const PR = [['table', 'table', 'plant'], [], ['shelf', 'shelf', 'plant'], [], ['bench', 'bench', 'plant', 'plant'], [], ['tree', 'tree', 'bench', 'plant'], [], ['crate', 'crate', 'crate', 'crate']];
    for (const r of ROOMS) for (const k of PR[r.i]) { const p = spot(r, 1.7, .95); if (p) M.props.push({ k, x: p[0], z: p[1], r: k === 'tree' ? .75 : .65, a: R.i(4) * Math.PI / 2 }); }
    for (const r of ROOMS) for (let i = 0; i < (r.i === 4 ? 2 : 1); i++) { const p = spot(r, 1.8, .6); if (p) M.gold.push({ i: M.gold.length, x: p[0], z: p[1], k: R.i(4), by: null }); }
    const TP = [0, 1, 2, 3].map(() => R.mix([0, 1, 2, 3, 4, 5, 6])), nT = [0, 0, 0, 0], put = (r, late) => { const p = spot(r, 1.75, .95); if (!p) return; const w = r.w >= 0 ? r.w : R.i(4), a = Math.atan2(r.x - p[0], r.z - p[1]) + R.r(-.35, .35); M.ex.push({ x: p[0], z: p[1], a: r3(a), w, d: sculpt(rng(seed * 31 + M.ex.length * 977 + (late ? 5e5 : 0)), w, TP[w][nT[w]++ % 7]), late }); };
    for (let i = 0; i < 6; i++) for (const r of ROOMS) if (r.w >= 0 && (i < 5 || R() < .5)) put(r); for (const r of ROOMS) if (r.w < 0 && r.i !== 4) { put(r); if (R() < .5) put(r); }
    if (stage) { for (let i = 0; i < 3; i++) { const e = M.ex.splice(R.i(M.ex.length), 1)[0], r = roomAt(e.x, e.z), p = spot(r, 1.75, .95); if (p) { e.x = p[0]; e.z = p[1]; e.moved = true; } M.ex.push(e); } for (let i = 0; i < 4; i++) { const n = M.ex.length; put(ROOMS[[1, 3, 5, 7][R.i(4)]], true); if (M.ex.length > n) M.late++; } }
    M.gold = [];
    M.solid = [...M.ex.map(e => [e.x, e.z, EXR]), ...M.gold.map(e => [e.x, e.z, .26]), ...M.props.map(e => [e.x, e.z, e.r])]; navInit(M); return MAP = M;
  }
  // push a circle out of walls and things
  function collide(p, r, M = MAP) {
    for (let k = 0; k < 2; k++) { for (const b of M.walls) { const cx = cl(p.x, b[0], b[2]), cz = cl(p.z, b[1], b[3]), dx = p.x - cx, dz = p.z - cz, d = hyp(dx, dz); if (d < r) { if (d > 1e-5) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; } else { const e = [p.x - b[0], b[2] - p.x, p.z - b[1], b[3] - p.z], m = Math.min(...e), i = e.indexOf(m); if (i === 0) p.x = b[0] - r; else if (i === 1) p.x = b[2] + r; else if (i === 2) p.z = b[1] - r; else p.z = b[3] + r; } } } for (const s of M.solid) { const dx = p.x - s[0], dz = p.z - s[1], d = hyp(dx, dz), q = r + s[2]; if (d < q) { const f = d > 1e-5 ? q / d : 0; p.x = f ? s[0] + dx * f : s[0] + q; p.z = f ? s[1] + dz * f : s[1]; } } }
    p.x = cl(p.x, -HALF + .3 + r, HALF - .3 - r); p.z = cl(p.z, -HALF + .3 + r, HALF - .3 - r);
  }
  // how far a flat ray goes before a wall
  function ray(x, z, dx, dz, max, M = MAP) { let t = max; const ix = 1 / (dx || 1e-9), iz = 1 / (dz || 1e-9); for (const b of M.walls) { let a0 = (b[0] - x) * ix, a1 = (b[2] - x) * ix, c0 = (b[1] - z) * iz, c1 = (b[3] - z) * iz; if (a0 > a1) [a0, a1] = [a1, a0]; if (c0 > c1) [c0, c1] = [c1, c0]; const n = Math.max(a0, c0), f = Math.min(a1, c1); if (f >= n && f > 0 && n < t) t = Math.max(0, n); } return t; }
  const clear = (ax, az, bx, bz) => { const d = hyp(bx - ax, bz - az); return d < .01 || ray(ax, az, (bx - ax) / d, (bz - az) / d, d) >= d - .01; };
  // can this guard see that place? (a guard sees about 100 degrees, 17 metres)
  function sees(g, x, z) { const dx = x - g.x, dz = z - g.z, d = hyp(dx, dz); if (d > 17) return false; if (d > 1.2 && Math.abs(angD(Math.atan2(dx, dz), g.r)) > .88) return false; return clear(g.x, g.z, x, z); }
  /* paths for bots: a grid of half-metre squares, walked breadth first from the goal */
  const NG = 66, NS = .5, cellOf = v => cl(Math.floor((v + HALF) / NS), 0, NG - 1), midOf = c => (c + .5) * NS - HALF;
  function navInit(M) { const b = M.nav = new Uint8Array(NG * NG), p = { x: 0, z: 0 }; for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) { const x = midOf(i), z = midOf(j); let bad = false; for (const w of M.walls) if (x > w[0] - .5 && x < w[2] + .5 && z > w[1] - .5 && z < w[3] + .5) { bad = true; break; } if (!bad) for (const s of M.solid) if (hyp(x - s[0], z - s[1]) < s[2] + .5) { bad = true; break; } b[j * NG + i] = bad ? 1 : 0; } }
  const openCell = (x, z) => { const ci = cellOf(x), cj = cellOf(z); for (let r = 0; r < 8; r++) { let best = -1, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = ci + i, b = cj + j; if (a < 0 || b < 0 || a >= NG || b >= NG || MAP.nav[b * NG + a]) continue; const d = hyp(midOf(a) - x, midOf(b) - z); if (d < bd) { bd = d; best = b * NG + a; } } if (best >= 0) return best; } return cj * NG + ci; };
  function path(ax, az, bx, bz) {
    const s = openCell(ax, az), g = openCell(bx, bz), from = new Int32Array(NG * NG).fill(-1), Q = [g]; from[g] = g; for (let h = 0; h < Q.length && from[s] < 0; h++) { const c = Q[h], x = c % NG, y = (c / NG) | 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= NG || b >= NG) continue; const n = b * NG + a; if (from[n] >= 0 || MAP.nav[n] || (i && j && (MAP.nav[y * NG + a] || MAP.nav[b * NG + x]))) continue; from[n] = c; Q.push(n); } }
    if (from[s] < 0) return [[bx, bz]]; const P = []; let c = s; while (c !== g && P.length < 400) { c = from[c]; P.push([midOf(c % NG), midOf((c / NG) | 0)]); } const O = []; let i = 0, px = ax, pz = az; const ok = (x0, z0, x1, z1) => { const d = hyp(x1 - x0, z1 - z0), n = Math.ceil(d / .22); for (let k = 1; k <= n; k++) { const x = lp(x0, x1, k / n), z = lp(z0, z1, k / n); if (MAP.nav[cellOf(z) * NG + cellOf(x)]) return false; } return true; }; while (i < P.length) { let j = Math.min(P.length - 1, i + 24); while (j > i && !ok(px, pz, P[j][0], P[j][1])) j--; O.push(P[j]); [px, pz] = P[j]; i = j + 1; } return O;
  }
  // a place where a fake could pass for an exhibit: off the walkway, with room around it
  function nook(R, w) { const rs = ROOMS.filter(r => r.w === w), r = rs[0] || R.p(ROOMS); for (let k = 0; k < 80; k++) { const x = r.x + R.r(-4.4, 4.4), z = r.z + R.r(-4.4, 4.4); if (Math.abs(x - r.x) > 1.1 && Math.abs(z - r.z) > 1.1 && !MAP.nav[cellOf(z) * NG + cellOf(x)] && spacing(x, z) > .8) return [x, z]; } return [r.x + 2, r.z + 2]; }
  const spacing = (x, z) => { let m = 9; for (const e of MAP.ex) m = Math.min(m, hyp(e.x - x, e.z - z)); return cl((m - 1.1) / .8, 0, 1); };
  // how well a fake passes where it stands
  function blendAt(e) { const r = roomAt(e.x, e.z), s = r.w >= 0 ? styleOf(e.d, r.w) : bestWing(e.d)[1] * .7, off = cl(Math.min(Math.abs(e.x - r.x), Math.abs(e.z - r.z)) / 1.2, 0, 1); return cl(s * (.62 + .22 * spacing(e.x, e.z) + .16 * off), 0, 1); }
