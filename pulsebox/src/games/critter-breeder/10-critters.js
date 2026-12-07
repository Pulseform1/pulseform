  /* ===== the critters: parts, rarity with exact odds, the pixel sprite ===== */
  /* ---------- drawing helpers (vector, before the crunch) ---------- */
  const ell = (x, cx, cy, rx, ry, c, r = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, Math.max(.1, rx), Math.max(.1, ry), r, 0, TAU); x.fill(); };
  const fp = (x, pts, c) => { x.fillStyle = c; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); };
  const sk = (x, pts, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); };
  const rr = (x, X, Y, w, h, c, r = 1) => { x.fillStyle = c; x.beginPath(); x.roundRect(X, Y, w, h, r); x.fill(); };
  const PE = (p, cx, cy, rx, ry) => { p.moveTo(cx + rx, cy); p.ellipse(cx, cy, rx, ry, 0, 0, TAU); };
  const PP = (p, pts) => { pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); };
  const BONE = '#f0e4c8', CLAW = '#fff6e4', INKC = '#0a0410';
  // talons: n white hooks at (X, Y), pointing forward (right)
  const claws = (x, X, Y, n = 3, sz = 1) => { for (let i = 0; i < n; i++) fp(x, [[X + i * 1.8 * sz - .8, Y - 1.4 * sz], [X + i * 1.8 * sz + .9, Y - 1.4 * sz], [X + i * 1.8 * sz + 1.8 * sz, Y + .6 * sz]], CLAW); };

  /* ---------- elements ---------- */
  const ELEM = [
    { k: 'fire', n: 'Fire', c: '#ff6a1a', eye: '#ffd23f', w: 12 }, { k: 'tide', n: 'Tide', c: '#2ab8ff', eye: '#7affff', w: 12 },
    { k: 'leaf', n: 'Leaf', c: '#5ae03a', eye: '#d8ff3a', w: 12 }, { k: 'storm', n: 'Storm', c: '#ffe23a', eye: '#ffffff', w: 12 },
    { k: 'stone', n: 'Stone', c: '#e0903a', eye: '#ffb43a', w: 12 }, { k: 'frost', n: 'Frost', c: '#8ae8ff', eye: '#e8ffff', w: 12 },
    { k: 'shadow', n: 'Shadow', c: '#b05aff', eye: '#ff3ab0', w: 6 }, { k: 'light', n: 'Light', c: '#fff0a0', eye: '#ffffff', w: 6 },
  ];
  // three palettes per element (main, dark, accent): dark, saturated bodies lit by a vivid accent; the rarest is a vivid special colour
  const PAL = [
    ['#b82a1e', '#2a0608', '#ffb43a'], ['#7a1a1a', '#1a0306', '#ff7a2a'], ['#ff5a1a', '#5a0a08', '#fff2a8'],
    ['#1a5ac8', '#061238', '#3affff'], ['#0a7080', '#021a22', '#7affea'], ['#2affd0', '#0a4a5a', '#ffffff'],
    ['#2a803a', '#061a0c', '#c8ff3a'], ['#4a6a1a', '#121c04', '#ffd23f'], ['#a8ff3a', '#2a5a08', '#ffffff'],
    ['#38389a', '#0c0c2a', '#ffe23a'], ['#b8901a', '#302004', '#ffffff'], ['#fff04a', '#5a4a08', '#5a5aff'],
    ['#7a5a3e', '#1a120a', '#ffb43a'], ['#565a66', '#12141a', '#ff7a2a'], ['#e8c890', '#5a3a18', '#ff7a2a'],
    ['#3a88c0', '#0a1e38', '#e8ffff'], ['#8ab0d8', '#1e2a48', '#5ae0ff'], ['#e8ffff', '#5a8ab0', '#5ae0ff'],
    ['#5a2a9a', '#12041e', '#ff3ab0'], ['#3a3a5a', '#08080e', '#b05aff'], ['#8a3aff', '#1a0640', '#ff3ab0'],
    ['#d8c890', '#5a4418', '#fff2a8'], ['#e0e0f4', '#4a4a7a', '#ffd23f'], ['#ffe066', '#8a5a08', '#ffffff'],
  ].map((p, i) => ({ a: p[0], b: p[1], c: p[2], e: Math.floor(i / 3), w: [10, 5, 2][i % 3] }));
  const palW = (pal, el) => PAL[pal].e === el ? PAL[pal].w : .35;

  /* ---------- bodies: a path (filled with the body gradient), parts behind (legs), parts in front, anchors ---------- */
  // anchors: f = face [x, y], t = top (horns), l = tail base, b = back (wings). All bodies face right, heads low and forward.
  const BODY = [
    { k: 'ooze', n: 'Maw Mound', w: 26, st: [85, 55, 55, 30], f: [31, 26], t: [28, 19], l: [8, 38], b: [20, 24],
      path: p => { PE(p, 24, 35, 17, 10); PE(p, 15, 30, 8, 7); PE(p, 30, 27, 10, 8.5); },
      front: (x, P) => { for (const [a, b, h] of [[12, 40, 4], [21, 43, 3], [36, 40, 3.5]]) { rr(x, a, b, 2.6, h, P.a, 1.2); ell(x, a + 1.3, b + h, 1.6, 1.6, P.a); } } },
    { k: 'beast', n: 'Sabrefang', w: 26, st: [60, 75, 45, 65], f: [39, 23], t: [35, 18], l: [8, 27], b: [22, 20],
      path: p => { PE(p, 20, 31, 13, 8); PE(p, 29, 25, 9, 8); PP(p, [[30, 20], [40, 19], [47, 25], [45, 30], [35, 32]]); },
      legs: (x, P) => { for (const [lx, top] of [[9, 33], [15, 34], [27, 30], [32, 30]]) { rr(x, lx, top, 5, 44 - top, P.b, 1.6); claws(x, lx + 2.4, 44.6, 2, .9); } } },
    { k: 'fiend', n: 'Fiend', w: 22, st: [55, 75, 50, 60], f: [27, 13], t: [25, 7], l: [14, 34], b: [24, 20],
      path: p => { PP(p, [[13, 17], [35, 17], [31, 33], [17, 33]]); PE(p, 25, 13, 6.4, 6); PE(p, 15, 19, 4.6, 4); PE(p, 33, 19, 4.6, 4); },
      legs: (x, P) => { rr(x, 17, 31, 5.5, 13, P.b, 1.6); rr(x, 25.5, 31, 5.5, 13, P.b, 1.6); rr(x, 16, 42, 7, 3, INKC, 1); rr(x, 25, 42, 7, 3, INKC, 1); sk(x, [[13, 20], [9, 28], [10, 35]], shade(P.b, .15), 4); claws(x, 9, 36, 3, .8); },
      front: (x, P) => { sk(x, [[35, 20], [39, 27], [40, 33]], P.a, 4); claws(x, 39, 34, 3, .9); for (let i = 0; i < 3; i++) sk(x, [[19, 21 + i * 3.4], [29, 21 + i * 3.4]], 'rgba(0,0,0,.28)', 1); } },
    { k: 'raptor', n: 'Raptor', w: 20, st: [50, 70, 40, 80], f: [33, 15], t: [31, 10], l: [10, 36], b: [18, 24],
      path: p => { PE(p, 21, 30, 11, 12); PE(p, 28, 21, 6.5, 6); PE(p, 32, 16, 6, 5.4); },
      legs: (x, P) => { sk(x, [[19, 39], [18, 45]], '#d8b060', 2.2); sk(x, [[25, 39], [26, 45]], '#d8b060', 2.2); claws(x, 17, 45.4, 3, .8); claws(x, 25, 45.4, 3, .8); },
      front: (x, P) => { ell(x, 17, 30, 9, 6, shade(P.a, -.3), .6); for (let i = 0; i < 4; i++) fp(x, [[10 + i * 3, 33 + i], [13 + i * 3, 33 + i], [9 + i * 3, 39 + i]], shade(P.a, -.42)); for (let i = 0; i < 4; i++) fp(x, [[24 + i * 2.6, 22], [26.6 + i * 2.6, 22], [24.4 + i * 2.6, 27]], P.c); } },
    { k: 'beetle', n: 'Carapace', w: 20, st: [55, 60, 80, 40], f: [38, 32], t: [36, 26], l: [5, 33], b: [21, 24],
      path: p => { PE(p, 21, 31, 15, 10); PE(p, 37, 33, 7, 6); },
      legs: (x, P) => { for (const lx of [14, 21, 28]) { sk(x, [[lx, 36], [lx - 3, 40], [lx - 1, 45]], INKC, 2); sk(x, [[lx, 36], [lx - 3, 40], [lx - 1, 45]], P.b, 1.2); } },
      front: (x, P) => { sk(x, [[7, 31], [21, 21.6], [35, 29]], shade(P.a, .5), 1.2); sk(x, [[21, 21.6], [20, 40]], INKC, 1); for (const [a, b] of [[12, 30], [16, 35], [26, 34], [29, 29]]) ell(x, a, b, 1.2, 1.2, P.c); } },
    { k: 'stalker', n: 'Stalker', w: 18, st: [45, 70, 40, 80], f: [36, 20], t: [33, 15], l: [10, 26], b: [20, 22],
      path: p => { PE(p, 22, 28, 12, 7); PE(p, 32, 22, 7.5, 7); PP(p, [[35, 18], [46, 22], [44, 27], [36, 27]]); },
      legs: (x, P) => { for (let i = 0; i < 6; i++) fp(x, [[20 + i * 2.4, 23], [24 + i * 2.4, 22], [19 + i * 2.6, 13 - (i % 2) * 2]], P.b); for (const lx of [12, 17, 26, 30]) { rr(x, lx, 31, 3.6, 13.6, P.b, 1.4); claws(x, lx + 1.6, 44.8, 2, .8); } } },
    { k: 'brute', n: 'Brute', w: 14, st: [90, 70, 70, 25], f: [38, 23], t: [31, 12], l: [8, 34], b: [20, 13],
      path: p => { PP(p, [[7, 40], [8, 24], [14, 14], [24, 10], [33, 13], [38, 20], [37, 32], [30, 40]]); PE(p, 37, 25, 7, 6); PP(p, [[31, 27], [44, 27], [43, 32], [33, 33]]); },
      legs: (x, P) => { rr(x, 13, 36, 7, 9, P.b, 1.5); rr(x, 24, 37, 7, 8, P.b, 1.5); sk(x, [[14, 22], [9, 32], [8, 40]], shade(P.b, .12), 6); ell(x, 8, 42, 5, 3.6, P.b); },
      front: (x, P) => { sk(x, [[30, 20], [38, 32], [41, 39]], P.a, 7); ell(x, 42, 41, 5.6, 4.4, shade(P.a, -.12)); claws(x, 42, 44, 3, 1); sk(x, [[16, 18], [24, 15]], 'rgba(255,255,255,.25)', 1.2); } },
    { k: 'cobra', n: 'Cobra', w: 14, st: [55, 75, 40, 70], f: [33, 15], t: [31, 8], l: [6, 40], b: [24, 32],
      path: p => { PE(p, 21, 40, 15, 5); PE(p, 25, 34, 10, 5); PE(p, 29, 26, 5.5, 8); PE(p, 29, 17, 10, 9.5); PP(p, [[26, 11], [39, 12], [41, 17], [34, 21], [26, 19]]); },
      front: (x, P) => { ell(x, 22, 17, 3, 6, shade(P.c, -.1), -.2); ell(x, 22, 17, 1.5, 3.6, INKC, -.2); for (let i = 0; i < 4; i++) sk(x, [[27, 26 + i * 3], [31, 26 + i * 3]], P.c, 1); } },
    { k: 'spikeshell', n: 'Spikeshell', w: 14, st: [80, 45, 85, 25], f: [40, 31], t: [22, 22], l: [5, 38], b: [22, 26],
      path: p => { p.moveTo(6, 38); p.ellipse(22, 38, 16, 15, 0, Math.PI, TAU); p.closePath(); PP(p, [[34, 29], [44, 29], [47, 34], [36, 38]]); },
      legs: (x, P) => { rr(x, 9, 36, 6, 8, P.b, 2); rr(x, 27, 36, 6, 8, P.b, 2); claws(x, 11, 44.6, 3, .8); claws(x, 29, 44.6, 3, .8); },
      front: (x, P) => { for (let i = 0; i < 6; i++) { const a = Math.PI + .35 + i * .48, bx = 22 + Math.cos(a) * 15, by = 38 + Math.sin(a) * 14; fp(x, [[bx + Math.cos(a + 1.57) * 2.2, by + Math.sin(a + 1.57) * 2.2], [bx - Math.cos(a + 1.57) * 2.2, by - Math.sin(a + 1.57) * 2.2], [bx + Math.cos(a) * 6, by + Math.sin(a) * 6]], BONE); } sk(x, [[10, 32], [22, 26], [34, 32]], 'rgba(0,0,0,.35)', 1); } },
    { k: 'drake', n: 'Drake', w: 8, st: [70, 75, 60, 50], f: [33, 16], t: [29, 10], l: [11, 37], b: [19, 25],
      path: p => { PE(p, 21, 33, 10, 10); PP(p, [[20, 28], [25, 15], [34, 18], [30, 30]]); PE(p, 30, 17, 8, 6.6); PP(p, [[33, 13], [44, 17], [44, 20], [34, 24]]); PP(p, [[32, 21], [42, 22], [40, 25], [31, 25]]); },
      legs: (x, P) => { rr(x, 15, 39, 5.5, 6, P.b, 1.5); rr(x, 24, 39, 5.5, 6, P.b, 1.5); claws(x, 17, 45, 3, .8); claws(x, 26, 45, 3, .8); },
      front: (x, P) => { sk(x, [[27, 30], [33, 32], [36, 28]], shade(P.a, -.18), 3.2); claws(x, 35, 27, 3, .8); for (let i = 0; i < 4; i++) sk(x, [[18, 28 + i * 3.4], [25, 28 + i * 3.4]], shade(P.c, -.2), 1); } },
    { k: 'wraith', n: 'Wraith', w: 6, st: [40, 80, 35, 70], f: [27, 18], t: [25, 8], l: [14, 40], b: [24, 22], float: 1,
      path: p => PP(p, [[13, 42], [15, 22], [19, 11], [26, 6], [33, 11], [36, 22], [37, 42], [33, 38], [29, 43], [25, 38], [21, 43], [17, 38]]),
      front: (x, P) => { ell(x, 27, 18, 6.4, 5.6, '#05020a'); sk(x, [[34, 24], [41, 29], [44, 35]], P.a, 3.2); for (let i = 0; i < 3; i++) sk(x, [[43, 34 + i * .4], [46 + i, 37 + i * 1.6]], CLAW, .9); } },
    { k: 'glider', n: 'Stingray', w: 6, st: [45, 65, 40, 80], f: [25, 26], t: [24, 20], l: [14, 32], b: [24, 24], float: 1,
      path: p => PP(p, [[24, 19], [36, 22], [46, 15], [42, 28], [30, 34], [24, 38], [18, 34], [6, 28], [2, 15], [12, 22]]),
      front: (x, P) => { sk(x, [[24, 21], [24, 35]], 'rgba(0,0,0,.3)', 1); for (const s of [-1, 1]) sk(x, [[24 + s * 4, 24], [24 + s * 16, 22]], P.c, .9); } },
  ];

  /* ---------- eyes, at the face anchor: angry brows over glowing eyes ---------- */
  // a heavy brow over the eye at X: high on the outside, low on the inside (s = -1 the far eye, 1 the near eye)
  const brow = (x, X, Y, s, w = 3) => fp(x, [[X + s * w, Y - 4.4], [X - s * w, Y - 2], [X - s * w, Y - .6], [X + s * w, Y - 2.8]], INKC);
  const EYES = [
    { k: 'slit', n: 'Glow Slits', w: 30, d: (x, f, E) => { for (const s of [-1, 1]) { const X = f[0] + s * 3.2; fp(x, [[X - 2.6, f[1] - 1.2], [X + 2.6, f[1] - .4], [X + 2.2, f[1] + 1.4], [X - 2.4, f[1] + 1]], INKC); fp(x, [[X - 1.8, f[1] - .1], [X + 1.8, f[1] + .3], [X + 1.6, f[1] + .9], [X - 1.8, f[1] + .6]], E.eye); brow(x, X, f[1], s); } } },
    { k: 'glare', n: 'Glare', w: 26, d: (x, f, E) => { for (const s of [-1, 1]) { const X = f[0] + s * 3.2; fp(x, [[X - 2.4, f[1] - 1], [X + 2.4, f[1] - 1], [X + 2, f[1] + 1.6], [X - 2, f[1] + 1.6]], '#ffffff'); ell(x, X + .5, f[1] + .4, .7, 1.1, INKC); brow(x, X, f[1], s); } } },
    { k: 'burn', n: 'Burning Eyes', w: 22, d: (x, f, E) => { for (const s of [-1, 1]) { const X = f[0] + s * 3.2; ell(x, X, f[1] + .3, 2.4, 1.8, E.eye); ell(x, X + .3, f[1] + .3, 1, .8, '#ffffff'); brow(x, X, f[1], s); } } },
    { k: 'rage', n: 'Blood Rage', w: 14, d: (x, f) => { for (const s of [-1, 1]) { const X = f[0] + s * 3.2; ell(x, X, f[1] + .3, 2.4, 1.9, '#ff3a2a'); rr(x, X - .3, f[1] - 1.2, .9, 3, INKC, .3); brow(x, X, f[1], s); } } },
    { k: 'hollow', n: 'Hollow Sockets', w: 12, d: (x, f, E) => { for (const s of [-1, 1]) { const X = f[0] + s * 3.2; ell(x, X, f[1] + .2, 2.8, 2.6, '#05020a'); ell(x, X + .4, f[1] + .4, .9, .9, E.eye); brow(x, X, f[1], s, 3.4); } } },
    { k: 'mask', n: 'War Mask', w: 10, d: (x, f, E) => { fp(x, [[f[0] - 7.4, f[1] - 3.6], [f[0] + 7.4, f[1] - 2.4], [f[0] + 6.6, f[1] + 2.6], [f[0] - 6.6, f[1] + 2]], INKC); for (const s of [-1, 1]) fp(x, [[f[0] + s * 3.2 - 2, f[1] - .6], [f[0] + s * 3.2 + 2, f[1] - .2], [f[0] + s * 3.2 + 1.6, f[1] + 1], [f[0] + s * 3.2 - 1.8, f[1] + .8]], E.eye); } },
    { k: 'triple', n: 'Three Eyes', w: 8, d: (x, f, E) => { for (const [dx, dy, s] of [[-3.4, .8, -1], [3.4, .8, 1], [0, -3.4, 0]]) { ell(x, f[0] + dx, f[1] + dy, 1.8, 1.4, E.eye); ell(x, f[0] + dx + .3, f[1] + dy, .7, .7, '#ffffff'); } brow(x, f[0] - 3.4, f[1] + .8, -1, 2.4); brow(x, f[0] + 3.4, f[1] + .8, 1, 2.4); } },
    { k: 'spider', n: 'Spider Eyes', w: 8, d: (x, f, E) => { for (const [dx, dy, r] of [[-3, -.6, 1.7], [3, -.6, 1.7], [-5.4, 2, 1], [5.4, 2, 1], [-1.4, 2.6, .9], [1.4, 2.6, .9]]) { ell(x, f[0] + dx, f[1] + dy, r + .6, r + .5, INKC); ell(x, f[0] + dx, f[1] + dy, r, r, E.eye); } } },
    { k: 'visor', n: 'Iron Visor', w: 7, d: (x, f, E) => { fp(x, [[f[0] - 7, f[1] - 3], [f[0] + 7, f[1] - 2], [f[0] + 6.4, f[1] + 2.4], [f[0] - 6.4, f[1] + 2]], '#3a3a4a'); fp(x, [[f[0] - 5.4, f[1] - .4], [f[0] + 5.4, f[1] + .2], [f[0] + 5.4, f[1] + 1.2], [f[0] - 5.4, f[1] + .8]], E.eye); sk(x, [[f[0] - 7, f[1] - 3], [f[0] + 7, f[1] - 2]], '#8a8aa0', .8); } },
    { k: 'compound', n: 'Compound Eyes', w: 7, d: (x, f, E) => { for (const s of [-1, 1]) { ell(x, f[0] + s * 3.6, f[1], 3, 3.3, shade(E.c, -.6)); for (const [a, b] of [[-1, -1], [1, -.6], [0, 1], [-1.2, 1.2], [1.2, 1.4]]) ell(x, f[0] + s * 3.6 + a, f[1] + b, .7, .7, E.eye); brow(x, f[0] + s * 3.6, f[1] - .6, s, 3.2); } } },
    { k: 'scar', n: 'Battle Scar', w: 6, d: (x, f, E) => { const X = f[0] + 3.2; fp(x, [[X - 2.4, f[1] - 1], [X + 2.4, f[1] - 1], [X + 2, f[1] + 1.6], [X - 2, f[1] + 1.6]], '#ffffff'); ell(x, X + .5, f[1] + .4, .7, 1.1, INKC); brow(x, X, f[1], 1); sk(x, [[f[0] - 3.2 - 2.4, f[1] + .4], [f[0] - 3.2 + 2.4, f[1] + .4]], INKC, 1.2); sk(x, [[f[0] - 5, f[1] - 4], [f[0] - 1.6, f[1] + 4]], '#ff9a9a', 1); brow(x, f[0] - 3.2, f[1], -1); } },
    { k: 'cyclops', n: 'Cyclops Glare', w: 5, d: (x, f, E) => { ell(x, f[0], f[1] + .4, 4.2, 3.4, E.eye); ell(x, f[0] + .6, f[1] + .4, .9, 2.8, INKC); fp(x, [[f[0] - 5.4, f[1] - 4.6], [f[0] + 5.4, f[1] - 4.6], [f[0] + 4.6, f[1] - 1.4], [f[0], f[1] - 2.4], [f[0] - 4.6, f[1] - 1.4]], INKC); } },
    { k: 'eclipse', n: 'Eclipse Eyes', w: 4, d: (x, f, E) => { for (const s of [-1, 1]) { const X = f[0] + s * 3.3; ell(x, X, f[1] + .3, 2.6, 2.4, E.eye); ell(x, X, f[1] + .3, 1.7, 1.6, INKC); brow(x, X, f[1], s); } } },
    { k: 'six', n: 'Six Eyes', w: 3, d: (x, f, E) => { for (let r = 0; r < 3; r++) for (const s of [-1, 1]) { ell(x, f[0] + s * (2.4 + r * .7), f[1] - 2.4 + r * 2.4, 1.1, .9, E.eye); } } },
    { k: 'flare', n: 'Flare Eye', w: 3, d: (x, f, E) => { const X = f[0] + 3.3; fp(x, [[X - 1.6, f[1]], [X - 10, f[1] - 3.4], [X - 5, f[1] + 1.2]], E.c); ell(x, X, f[1] + .3, 2.6, 2, E.eye); ell(x, X + .4, f[1] + .3, 1, .9, '#ffffff'); brow(x, X, f[1], 1); fp(x, [[f[0] - 5.4, f[1] - .2], [f[0] - 1.4, f[1] + .4], [f[0] - 1.6, f[1] + 1.4], [f[0] - 5.2, f[1] + 1]], E.eye); brow(x, f[0] - 3.3, f[1], -1); } },
    { k: 'void', n: 'Void Gaze', w: 2, d: (x, f) => { for (const s of [-1, 1]) { const X = f[0] + s * 3.3; ell(x, X, f[1] + .3, 2.8, 2.6, '#000000'); ell(x, X, f[1] + .3, .9, .9, '#ffffff'); brow(x, X, f[1], s); } } },
  ];
  /* ---------- mouths, just under the face ---------- */
  const MOUTH = [
    { k: 'fangs', n: 'Fangs', w: 26, d: (x, f) => { sk(x, [[f[0] - 3, f[1] + 4.6], [f[0] + 3.4, f[1] + 4]], INKC, 1.2); fp(x, [[f[0] - 2.4, f[1] + 4.4], [f[0] - .8, f[1] + 4.3], [f[0] - 1.5, f[1] + 7.8]], CLAW); fp(x, [[f[0] + 1, f[1] + 4.1], [f[0] + 2.6, f[1] + 4], [f[0] + 1.9, f[1] + 7.6]], CLAW); } },
    { k: 'jagged', n: 'Jagged Teeth', w: 22, d: (x, f) => { fp(x, [[f[0] - 4, f[1] + 3.6], [f[0] + 4.4, f[1] + 3], [f[0] + 3.6, f[1] + 6], [f[0] - 3.4, f[1] + 6.2]], INKC); for (let i = 0; i < 5; i++) { fp(x, [[f[0] - 3.4 + i * 1.7, f[1] + 3.6], [f[0] - 2 + i * 1.7, f[1] + 3.5], [f[0] - 2.7 + i * 1.7, f[1] + 5]], CLAW); fp(x, [[f[0] - 2.6 + i * 1.7, f[1] + 6.1], [f[0] - 1.2 + i * 1.7, f[1] + 6], [f[0] - 1.9 + i * 1.7, f[1] + 4.8]], CLAW); } } },
    { k: 'underbite', n: 'Underbite', w: 14, d: (x, f) => { sk(x, [[f[0] - 3.6, f[1] + 5], [f[0] + 3.6, f[1] + 4.4]], INKC, 1.4); for (const dx of [-2.6, 2.4]) fp(x, [[f[0] + dx - .9, f[1] + 5.4], [f[0] + dx + .9, f[1] + 5.2], [f[0] + dx + .4, f[1] + 2.2]], CLAW); } },
    { k: 'tusks', n: 'Tusks', w: 12, d: (x, f) => { sk(x, [[f[0] - 3, f[1] + 5], [f[0] + 3, f[1] + 4.6]], INKC, 1.2); for (const s of [-1, 1]) { x.strokeStyle = BONE; x.lineWidth = 1.8; x.lineCap = 'round'; x.beginPath(); x.moveTo(f[0] + s * 3, f[1] + 5.4); x.quadraticCurveTo(f[0] + s * 5.4, f[1] + 4.6, f[0] + s * 4.6, f[1] + 1.4); x.stroke(); } } },
    { k: 'maw', n: 'Gaping Maw', w: 12, d: (x, f) => { fp(x, [[f[0] - 4.4, f[1] + 3.4], [f[0] + 4.8, f[1] + 2.8], [f[0] + 3.6, f[1] + 8.4], [f[0] - 3.4, f[1] + 8.6]], '#2a040a'); ell(x, f[0], f[1] + 7.4, 2.4, 1, '#c8203a'); for (let i = 0; i < 5; i++) { fp(x, [[f[0] - 3.8 + i * 1.9, f[1] + 3.3], [f[0] - 2.2 + i * 1.9, f[1] + 3.1], [f[0] - 3 + i * 1.9, f[1] + 5.4]], CLAW); fp(x, [[f[0] - 3 + i * 1.7, f[1] + 8.5], [f[0] - 1.5 + i * 1.7, f[1] + 8.4], [f[0] - 2.2 + i * 1.7, f[1] + 6.8]], CLAW); } } },
    { k: 'mandibles', n: 'Mandibles', w: 8, d: (x, f) => { for (const s of [-1, 1]) { x.strokeStyle = shade(BONE, -.25); x.lineWidth = 1.8; x.lineCap = 'round'; x.beginPath(); x.moveTo(f[0] + s * 2.4, f[1] + 3.6); x.quadraticCurveTo(f[0] + s * 4.6, f[1] + 7, f[0] + s * .8, f[1] + 8.4); x.stroke(); } } },
    { k: 'hook', n: 'Hooked Beak', w: 8, d: (x, f) => { fp(x, [[f[0] - 1.6, f[1] + 2.4], [f[0] + 4, f[1] + 2], [f[0] + 6.4, f[1] + 4.4], [f[0] + 4.6, f[1] + 7.2], [f[0] + 4.4, f[1] + 5], [f[0] - 1, f[1] + 5.6]], '#e8b03a'); sk(x, [[f[0] - 1, f[1] + 4.6], [f[0] + 4, f[1] + 4.4]], INKC, .8); } },
    { k: 'stitched', n: 'Stitched Jaw', w: 6, d: (x, f) => { sk(x, [[f[0] - 4, f[1] + 5], [f[0] + 4, f[1] + 4.4]], INKC, 1.2); for (let i = 0; i < 4; i++) sk(x, [[f[0] - 3 + i * 2, f[1] + 3.6], [f[0] - 3 + i * 2, f[1] + 5.8]], '#c8c0b0', .8); } },
  ];
  /* ---------- horns and crests, at the top anchor ---------- */
  // a curved horn from (bx, by) sweeping out to (tx, ty), thickness w at the base
  function hornCurve(x, bx, by, mx, my, tx, ty, w, c) { x.fillStyle = c; x.beginPath(); x.moveTo(bx - w, by); x.quadraticCurveTo(mx - w * .5, my, tx, ty); x.quadraticCurveTo(mx + w * .5, my + w * .6, bx + w, by); x.closePath(); x.fill(); }
  const HORN = [
    { k: 'none', n: 'Bare Head', w: 16, d: () => {} },
    { k: 'bull', n: 'Bull Horns', w: 22, d: (x, t) => { for (const s of [-1, 1]) { hornCurve(x, t[0] + s * 3.4, t[1] + 2, t[0] + s * 9, t[1] + 1, t[0] + s * 8 + 3, t[1] - 8, 1.8, BONE); ell(x, t[0] + s * 3.4, t[1] + 1.6, 2, 1.2, shade(BONE, -.4)); } } },
    { k: 'blade', n: 'Blade Ears', w: 16, d: (x, t, P) => { for (const s of [-1, 1]) fp(x, [[t[0] + s * 2 - 1.6, t[1] + 2], [t[0] + s * 2 + 1.8, t[1] + 1.6], [t[0] + s * 7 + 2, t[1] - 9]], s < 0 ? P.b : P.a); } },
    { k: 'antennae', n: 'Barbed Antennae', w: 12, d: (x, t, P, E) => { for (const s of [-1, 1]) { sk(x, [[t[0] + s * 2, t[1] + 2], [t[0] + s * 4 + 2, t[1] - 5], [t[0] + s * 7 + 3, t[1] - 9]], P.b, 1.3); fp(x, [[t[0] + s * 7 + 1.6, t[1] - 8], [t[0] + s * 7 + 4.6, t[1] - 9.6], [t[0] + s * 7 + 3.6, t[1] - 6.6]], E.eye); } } },
    { k: 'bonecrest', n: 'Bone Crest', w: 12, d: (x, t) => { fp(x, [[t[0] - 6, t[1] + 3], [t[0] - 7, t[1] - 3], [t[0] - 2, t[1] - 1], [t[0], t[1] - 7], [t[0] + 2, t[1] - 1], [t[0] + 7, t[1] - 4], [t[0] + 6, t[1] + 3]], BONE); sk(x, [[t[0] - 4, t[1] + 1], [t[0] + 4, t[1] + 1]], shade(BONE, -.4), .8); } },
    { k: 'mohawk', n: 'Spike Mohawk', w: 12, d: (x, t, P) => { for (let i = -2; i <= 2; i++) fp(x, [[t[0] + i * 2.6 - 1.6, t[1] + 2], [t[0] + i * 2.6 + 1.6, t[1] + 2], [t[0] + i * 2.6 + 2.4, t[1] - 6 + Math.abs(i) * 1.4]], P.c); } },
    { k: 'lance', n: 'Lance Horn', w: 10, d: (x, t) => { fp(x, [[t[0] - 2.6, t[1] + 2], [t[0] + 2.6, t[1] + 2], [t[0] + 6, t[1] - 13]], BONE); for (const y of [-1, -4.5, -8]) sk(x, [[t[0] - 1.6 + (-y) * .25, t[1] + y], [t[0] + 2 + (-y) * .3, t[1] + y - 1]], shade(BONE, -.35), .8); } },
    { k: 'ram', n: 'Ram Curls', w: 9, d: (x, t) => { for (const s of [-1, 1]) { x.strokeStyle = BONE; x.lineWidth = 3; x.beginPath(); x.arc(t[0] + s * 5, t[1] + 1.4, 3.8, s > 0 ? Math.PI : 0, s > 0 ? Math.PI + 4.8 : -4.8, s < 0); x.stroke(); } } },
    { k: 'fin', n: 'Crest Fin', w: 9, d: (x, t, P) => { fp(x, [[t[0] - 6, t[1] + 3], [t[0] - 4, t[1] - 6], [t[0] - 1, t[1] - 2], [t[0] + 2, t[1] - 9], [t[0] + 4, t[1] - 2], [t[0] + 7, t[1] - 5], [t[0] + 6, t[1] + 3]], P.c); } },
    { k: 'antlers', n: 'Thorn Antlers', w: 7, d: (x, t) => { for (const s of [-1, 1]) { sk(x, [[t[0] + s * 2, t[1] + 2], [t[0] + s * 5, t[1] - 5], [t[0] + s * 9, t[1] - 11]], '#d8c090', 1.8); sk(x, [[t[0] + s * 5, t[1] - 5], [t[0] + s * 3.6, t[1] - 10]], '#d8c090', 1.4); sk(x, [[t[0] + s * 7, t[1] - 8], [t[0] + s * 11, t[1] - 7]], '#d8c090', 1.3); } } },
    { k: 'flame', n: 'Flame Crest', w: 6, d: (x, t, P, E) => { const c = E.k === 'fire' ? '#ff8a1a' : E.c; fp(x, [[t[0] - 6, t[1] + 3], [t[0] - 6, t[1] - 5], [t[0] - 2, t[1] - 2], [t[0] - 1, t[1] - 11], [t[0] + 2, t[1] - 3], [t[0] + 6, t[1] - 8], [t[0] + 6, t[1] + 3]], c); fp(x, [[t[0] - 3, t[1] + 3], [t[0] - 1, t[1] - 5], [t[0] + 1.6, t[1] - 1], [t[0] + 3, t[1] + 3]], '#fff2a8'); } },
    { k: 'crystal', n: 'Crystal Spires', w: 4, d: (x, t, P, E) => { const c = E.k === 'fire' ? '#ff9ad8' : E.c; for (const [dx, h, r] of [[-4, 8, -.35], [0, 12, 0], [4, 8, .35]]) { x.save(); x.translate(t[0] + dx, t[1] + 2); x.rotate(r); fp(x, [[-2, 0], [-2, -h + 2], [0, -h], [2, -h + 2], [2, 0]], c); fp(x, [[0, 0], [0, -h], [2, -h + 2], [2, 0]], shade(c, -.35)); x.restore(); } } },
    { k: 'crown', n: 'Iron Crown', w: 3, d: (x, t) => { fp(x, [[t[0] - 6, t[1] + 1], [t[0] - 7, t[1] - 6], [t[0] - 3, t[1] - 2], [t[0], t[1] - 8], [t[0] + 3, t[1] - 2], [t[0] + 7, t[1] - 6], [t[0] + 6, t[1] + 1]], '#8a8aa0'); ell(x, t[0], t[1] - 1.4, 1.3, 1.3, '#ff3a2a'); } },
    { k: 'halo', n: 'Dark Halo', w: 2, d: (x, t, P, E) => { x.strokeStyle = E.c; x.lineWidth = 1.8; x.beginPath(); x.ellipse(t[0], t[1] - 6, 6.4, 2.2, -.15, 0, TAU); x.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fp(x, [[t[0] + Math.cos(a) * 6.4 - .6, t[1] - 6 + Math.sin(a) * 2.2], [t[0] + Math.cos(a) * 6.4 + .6, t[1] - 6 + Math.sin(a) * 2.2], [t[0] + Math.cos(a) * 6.4, t[1] - 9 + Math.sin(a) * 2.2]], E.c); } } },
  ];
  /* ---------- tails, from the tail anchor, pointing back (left) ---------- */
  const TAIL = [
    { k: 'none', n: 'No Tail', w: 14, d: () => {} },
    { k: 'spike', n: 'Spike Tail', w: 20, d: (x, l, P) => { fp(x, [[l[0] + 4, l[1] - 2.6], [l[0] + 4, l[1] + 2.4], [l[0] - 9, l[1] - 4]], P.a); for (const d of [0, 3, 6]) fp(x, [[l[0] - d - 1.2, l[1] - 2.4 + d * .2], [l[0] - d + 1.4, l[1] - 2.4 + d * .2], [l[0] - d - .6, l[1] - 6 + d * .2]], BONE); } },
    { k: 'scythe', n: 'Scythe Tail', w: 16, d: (x, l, P) => { sk(x, [[l[0] + 3, l[1]], [l[0] - 5, l[1] - 2]], P.a, 3); fp(x, [[l[0] - 4, l[1] - 3], [l[0] - 14, l[1] - 12], [l[0] - 9, l[1] - 3], [l[0] - 6, l[1] + 1]], BONE); } },
    { k: 'thorn', n: 'Thorn Tail', w: 12, d: (x, l, P) => { sk(x, [[l[0] + 2, l[1]], [l[0] - 6, l[1] - 3], [l[0] - 12, l[1] - 1]], '#2a5a1a', 2); for (const [a, b] of [[-3, -2], [-7, -3], [-10, -2]]) fp(x, [[l[0] + a - .8, l[1] + b], [l[0] + a + .8, l[1] + b], [l[0] + a, l[1] + b - 3]], BONE); } },
    { k: 'club', n: 'Club Tail', w: 12, d: (x, l, P) => { sk(x, [[l[0] + 3, l[1]], [l[0] - 6, l[1] - 2]], P.a, 3); ell(x, l[0] - 8, l[1] - 2.4, 4, 3.4, P.b); for (const a of [0, 1.6, 3.2, 4.8]) fp(x, [[l[0] - 8 + Math.cos(a) * 3, l[1] - 2.4 + Math.sin(a) * 3], [l[0] - 8 + Math.cos(a + .45) * 3, l[1] - 2.4 + Math.sin(a + .45) * 3], [l[0] - 8 + Math.cos(a + .22) * 6.4, l[1] - 2.4 + Math.sin(a + .22) * 6.4]], BONE); } },
    { k: 'fishfin', n: 'Razor Fin', w: 10, d: (x, l, P) => { sk(x, [[l[0] + 3, l[1]], [l[0] - 3, l[1] - 1]], P.a, 3); fp(x, [[l[0] - 3, l[1] - 1], [l[0] - 12, l[1] - 9], [l[0] - 8, l[1] - 1], [l[0] - 12, l[1] + 5]], P.c); } },
    { k: 'plumes', n: 'Blade Plumes', w: 10, d: (x, l, P) => { for (const [a, c] of [[-.8, P.c], [-.35, P.a], [.1, P.c]]) fp(x, [[l[0] + 2, l[1]], [l[0] - 12, l[1] - 2 + a * 9], [l[0] - 3, l[1] + 1.4]], c); } },
    { k: 'whip', n: 'Whip Tail', w: 8, d: (x, l, P) => { sk(x, [[l[0] + 2, l[1]], [l[0] - 4, l[1] - 4], [l[0] - 9, l[1]], [l[0] - 13, l[1] - 5]], P.a, 1.6); fp(x, [[l[0] - 12, l[1] - 4], [l[0] - 16, l[1] - 8], [l[0] - 13, l[1] - 7]], BONE); } },
    { k: 'flame', n: 'Flame Tail', w: 6, d: (x, l, P, E) => { const c = E.k === 'fire' ? '#ff8a1a' : E.c; sk(x, [[l[0] + 3, l[1]], [l[0] - 4, l[1] - 2]], P.a, 2.6); fp(x, [[l[0] - 3, l[1] - 5], [l[0] - 12, l[1] - 13], [l[0] - 8, l[1] - 4], [l[0] - 14, l[1] - 2], [l[0] - 3, l[1] + 1]], c); fp(x, [[l[0] - 4, l[1] - 3], [l[0] - 8, l[1] - 6], [l[0] - 5, l[1]]], '#fff2a8'); } },
    { k: 'stinger', n: 'Stinger', w: 6, d: (x, l, P) => { sk(x, [[l[0] + 2, l[1]], [l[0] - 5, l[1] - 3], [l[0] - 6, l[1] - 10], [l[0] - 2, l[1] - 13]], P.a, 2.8); fp(x, [[l[0] - 3.6, l[1] - 14], [l[0] - .4, l[1] - 12.6], [l[0] + 3, l[1] - 16]], '#d8ff3a'); } },
    { k: 'chain', n: 'Chain Tail', w: 4, d: (x, l) => { x.strokeStyle = '#a0a8b8'; x.lineWidth = 1.2; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(l[0] - 1 - i * 4, l[1] - i, 2.4, 1.6, -.2, 0, TAU); x.stroke(); } fp(x, [[l[0] - 12, l[1] - 6], [l[0] - 16, l[1] - 2], [l[0] - 12, l[1] + 1], [l[0] - 9, l[1] - 2]], '#c0c8d8'); } },
    { k: 'bolt', n: 'Bolt Tail', w: 3, d: (x, l) => { fp(x, [[l[0] + 3, l[1] - 1], [l[0] - 3, l[1] - 6], [l[0] - 3, l[1] - 3], [l[0] - 10, l[1] - 10], [l[0] - 6, l[1] - 1], [l[0] - 6, l[1] - 4], [l[0] + 2, l[1] + 2]], '#ffe23a'); } },
  ];
  /* ---------- back parts, behind the body ---------- */
  const BACK = [
    { k: 'none', n: 'Nothing', w: 44, d: () => {} },
    { k: 'spines', n: 'Back Spines', w: 18, d: (x, b, P) => { for (let i = -2; i <= 2; i++) fp(x, [[b[0] + i * 4 - 2.4, b[1] + 3], [b[0] + i * 4 + 2.4, b[1] + 3], [b[0] + i * 4 - 1.6, b[1] - 7 + Math.abs(i)]], P.b); } },
    { k: 'bat', n: 'Bat Wings', w: 10, d: (x, b, P) => { for (const s of [-1, 1]) { fp(x, [[b[0], b[1] + 2], [b[0] + s * 4, b[1] - 11], [b[0] + s * 17, b[1] - 15], [b[0] + s * 13, b[1] - 7], [b[0] + s * 17, b[1] - 2], [b[0] + s * 9, b[1] + 1], [b[0] + s * 8, b[1] + 5]], s < 0 ? shade(P.b, .15) : P.b); sk(x, [[b[0] + s * 4, b[1] - 11], [b[0] + s * 17, b[1] - 15]], BONE, .9); } } },
    { k: 'bladewings', n: 'Blade Wings', w: 8, d: (x, b, P) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { x.save(); x.translate(b[0] + s * 2, b[1]); x.rotate(s * (.5 + i * .28)); fp(x, [[-1.6, 0], [0, -14 + i * 1.6], [1.6, 0]], i % 2 ? '#c8d0e0' : '#8a92a8'); x.restore(); } } },
    { k: 'orbit', n: 'Orbit Stones', w: 5, d: (x, b, P, E) => { for (const [dx, dy, r] of [[-14, -8, 2.6], [15, -12, 2.2], [-6, -16, 1.8]]) { fp(x, [[b[0] + dx, b[1] + dy - r], [b[0] + dx + r, b[1] + dy], [b[0] + dx, b[1] + dy + r], [b[0] + dx - r, b[1] + dy]], E.c); ell(x, b[0] + dx - .6, b[1] + dy - .6, r * .35, r * .35, '#ffffff'); } } },
    { k: 'crystal', n: 'Crystal Wings', w: 3, d: (x, b, P, E) => { const c = E.k === 'fire' ? '#ff9ad8' : E.c; for (const s of [-1, 1]) for (const [a, h] of [[.5, 17], [.95, 13], [1.35, 9]]) { x.save(); x.translate(b[0], b[1]); x.rotate(s * a); fp(x, [[-1.8, 0], [0, -h], [1.8, 0]], c); fp(x, [[0, 0], [0, -h], [1.8, 0]], shade(c, -.35)); x.restore(); } } },
    { k: 'flames', n: 'Aura Flames', w: 3, d: (x, b, P, E) => { const c = E.k === 'fire' ? '#ff6a1a' : E.c; for (const [dx, h] of [[-10, 11], [-4, 16], [3, 14], [9, 10]]) fp(x, [[b[0] + dx - 3, b[1] + 4], [b[0] + dx + 1, b[1] - h], [b[0] + dx + 3, b[1] + 4]], c); } },
  ];
  /* ---------- patterns, clipped to the body ---------- */
  const PAT = [
    { k: 'plain', n: 'Plain', w: 24, d: () => {} },
    { k: 'plates', n: 'Belly Plates', w: 24, d: (x, P, E, B) => { for (let i = 0; i < 5; i++) { ell(x, B.f[0] - 6, B.f[1] + 9 + i * 3.4, 7 - i * .6, 1.4, shade(P.c, -.15)); } } },
    { k: 'stripes', n: 'War Stripes', w: 18, d: (x, P) => { for (let i = -2; i < 8; i++) fp(x, [[i * 7, 0], [i * 7 + 2.6, 0], [i * 7 - 9.4, 48], [i * 7 - 12, 48]], P.b); } },
    { k: 'scars', n: 'Old Scars', w: 14, d: (x, P) => { for (const [a, b, c, d] of [[12, 22, 20, 30], [26, 30, 32, 38], [18, 36, 24, 33]]) { sk(x, [[a, b], [c, d]], shade(P.a, .5), 1); for (let i = 1; i < 3; i++) sk(x, [[a + (c - a) * i / 3 - 1.2, b + (d - b) * i / 3 + 1.2], [a + (c - a) * i / 3 + 1.2, b + (d - b) * i / 3 - 1.2]], shade(P.a, .5), .6); } } },
    { k: 'darkback', n: 'Dark Back', w: 14, d: (x, P) => { const g = x.createLinearGradient(0, 8, 0, 40); g.addColorStop(0, P.b); g.addColorStop(.45, P.b); g.addColorStop(.46, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 48, 48); } },
    { k: 'chevron', n: 'Chevrons', w: 10, d: (x, P) => { for (let i = 0; i < 4; i++) sk(x, [[4 + i * 9, 18], [9 + i * 9, 30], [4 + i * 9, 42]], P.c, 1.8); } },
    { k: 'scales', n: 'Armour Scales', w: 10, d: (x, P) => { x.strokeStyle = P.b; x.lineWidth = .9; for (let yy = 12; yy < 46; yy += 4) for (let xx = (yy / 4 % 2) * 2.5; xx < 48; xx += 5) { x.beginPath(); x.arc(xx, yy, 2.4, 0, Math.PI); x.stroke(); } } },
    { k: 'warpaint', n: 'War Paint', w: 8, d: (x, P, E, B) => { fp(x, [[B.f[0] - 8, B.f[1] - 2], [B.f[0] + 8, B.f[1] - 1], [B.f[0] + 7, B.f[1] + 1.6], [B.f[0] - 7, B.f[1] + 1]], P.c); for (let i = 0; i < 3; i++) fp(x, [[14 + i * 6, 26], [17 + i * 6, 26], [13 + i * 6, 34]], P.c); } },
    { k: 'runes', n: 'Glowing Runes', w: 4, d: (x, P, E) => { for (const [a, b] of [[14, 28], [24, 22], [30, 34], [20, 38]]) { sk(x, [[a - 2, b - 2], [a, b + 2], [a + 2, b - 2]], E.eye, 1.1); } } },
    { k: 'veins', n: 'Magma Veins', w: 3, d: (x, P, E) => { sk(x, [[6, 30], [14, 26], [20, 32], [28, 26], [36, 30], [44, 24]], E.c, 1.3); sk(x, [[14, 26], [16, 18]], E.c, 1); sk(x, [[28, 26], [26, 38]], E.c, 1); } },
  ];
  /* ---------- mutations: a whole-body finish ---------- */
  const MUT = [
    { k: 'none', n: 'None', w: 1000, x: 1 }, { k: 'glow', n: 'Radiant', w: 30, x: 25, c: '#fff7a0' }, { k: 'crystal', n: 'Crystal', w: 15, x: 60, c: '#a8f0ff' },
    { k: 'shadow', n: 'Shadow', w: 10, x: 100, c: '#a05aff' }, { k: 'gold', n: 'Golden', w: 6, x: 180, c: '#ffd23f' }, { k: 'rainbow', n: 'Prismatic', w: 3, x: 450, c: '#ff9ae8' }, { k: 'void', n: 'Void', w: 1, x: 1200, c: '#7affea' },
  ];
  const SLOTS = [['body', BODY], ['eyes', EYES], ['mouth', MOUTH], ['horn', HORN], ['tail', TAIL], ['back', BACK], ['pat', PAT], ['el', ELEM], ['pal', PAL], ['mut', MUT]];
  const SLOTN = { body: 'Body', eyes: 'Eyes', mouth: 'Mouth', horn: 'Head', tail: 'Tail', back: 'Back', pat: 'Pattern', pal: 'Colours', el: 'Element', mut: 'Mutation' };
  // nine tiers, each ten times rarer than the one before. A tier's number is real: "1 in 100,000" means one critter
  // in a hundred thousand is this rare or rarer. The top four sit above Legendary and each has its own look.
  const TIERS = [
    { n: 'COMMON', c: '#b8b8c8', at: 1 }, { n: 'UNCOMMON', c: '#5ae07a', at: 10 }, { n: 'RARE', c: '#3ab8ff', at: 100 }, { n: 'EPIC', c: '#b05aff', at: 1e3 },
    { n: 'LEGENDARY', c: '#ffb43a', at: 1e4 }, { n: 'MYTHIC', c: '#ff5aa8', at: 1e5 }, { n: 'CELESTIAL', c: '#fff2b0', at: 1e6, grad: ['#ffffff', '#fff2b0', '#ffd23f', '#fff2b0'] },
    { n: 'COSMIC', c: '#7affea', at: 1e7, grad: ['#5a2aff', '#b05aff', '#7affea', '#5a2aff'] }, { n: 'PRIMORDIAL', c: '#ff3a3a', at: 1e8, grad: ['#ff3a3a', '#ffb43a', '#ffe23a', '#5ae07a', '#3ab8ff', '#b05aff', '#ff3a3a'] },
  ];
  const PREFIX = { fire: ['Blaze', 'Cinder', 'Inferno', 'Scorch'], tide: ['Riptide', 'Brine', 'Surge', 'Maelstrom'], leaf: ['Thorn', 'Bramble', 'Venom', 'Briar'], storm: ['Volt', 'Thunder', 'Tempest', 'Storm'],
    stone: ['Crag', 'Boulder', 'Granite', 'Quake'], frost: ['Rime', 'Glacier', 'Blizzard', 'Frost'], shadow: ['Gloom', 'Umbra', 'Hex', 'Dread'], light: ['Halo', 'Solar', 'Radiant', 'Dawn'] };
  const SUFFIX = { ooze: ['maw', 'gulp', 'mire'], beast: ['fang', 'hound', 'jaw'], fiend: ['fiend', 'imp', 'horn'], raptor: ['talon', 'hawk', 'beak'], beetle: ['shell', 'mite', 'pincer'], stalker: ['prowl', 'lynx', 'claw'],
    brute: ['fist', 'brute', 'hulk'], cobra: ['coil', 'viper', 'naga'], spikeshell: ['back', 'spike', 'dome'], drake: ['drake', 'wyrm', 'scale'], wraith: ['wraith', 'shade', 'reaper'], glider: ['ray', 'glide', 'barb'] };
  const ABIL = { bull: 'Horn Charge', lance: 'Lance Strike', antlers: 'Antler Toss', ram: 'Skull Bash', crystal: 'Shard Storm', flame: 'Fire Crown', crown: 'Royal Roar', halo: 'Doom Halo', antennae: 'Static Ping', fin: 'Crest Slash', blade: 'Ear Blades', bonecrest: 'Bone Rush', mohawk: 'Spike Rush',
    spike: 'Tail Whip', club: 'Club Smash', stinger: 'Venom Sting', scythe: 'Reap', flame_t: 'Tail Blaze', bolt: 'Bolt Lash', chain: 'Chain Lash', plumes: 'Blade Gust', whip: 'Lash', thorn: 'Thorn Lash', fishfin: 'Razor Splash' };

  function wpick(R, list, luck = 0) { const W = list.map(q => Math.pow(q.w, 1 - luck)), tot = W.reduce((s, v) => s + v, 0); let r = R() * tot; for (let i = 0; i < W.length; i++) { r -= W[i]; if (r <= 0) return i; } return W.length - 1; }
  // a new critter; force sets any part, by index or by key
  function gen(seed, force = {}, luck = 0) {
    const R = mulberry(seed * 7919 + 13), c = { seed };
    for (const [k, L] of SLOTS) { const f = force[k]; c[k] = f != null ? (typeof f === 'string' ? L.findIndex(q => q.k === f) : f) : k === 'pal' ? wpick(R, PAL.map((q, i) => ({ w: palW(i, c.el) })), luck) : wpick(R, L, luck); }
    // odds: how many critters you would make, on average, to get one this rare
    c.odds = oddsOf(c);
    c.tier = 0; TIERS.forEach((t, i) => { if (c.odds >= t.at) c.tier = i; });
    const B = BODY[c.body], boost = 1 + c.tier * .06 + (c.mut ? .1 : 0);
    c.stats = B.st.map(v => Math.round(cl(v * (.7 + R() * .6) * boost, 5, 140)));
    const E = ELEM[c.el], pr = PREFIX[E.k], sf = SUFFIX[B.k]; c.name = pr[Math.floor(R() * pr.length)] + sf[Math.floor(R() * sf.length)];
    c.abil = [ABIL[HORN[c.horn].k], ABIL[TAIL[c.tail].k === 'flame' ? 'flame_t' : TAIL[c.tail].k]].filter(Boolean);
    if (!c.abil.length) c.abil = [{ fire: 'Ember Spit', tide: 'Riptide', leaf: 'Vine Snap', storm: 'Zap', stone: 'Rock Throw', frost: 'Ice Breath', shadow: 'Hex Bolt', light: 'Flash' }[E.k]];
    return c;
  }
  const fmtOdds = n => Math.round(n).toLocaleString('en-US');
  /* ---------- true odds ----------
     A critter's rarity score is how unlikely its parts are: the sum over its slots of log(most common weight / its weight).
     The slots are rolled independently, so the exact spread of scores over every possible critter is the convolution of
     each slot's own spread. Its tail gives the true share of critters at least this rare: odds = 1 / that share. */
  const OBIN = .02;
  function slotSpread(k, L) {
    if (k === 'pal') { const tot = PAL.slice(0, 3).reduce((s, q) => s + q.w, 0) + 21 * .35; return [...PAL.slice(0, 3).map(q => [Math.log(10 / q.w), q.w / tot]), [Math.log(10 / .35), 21 * .35 / tot]]; }
    const mx = Math.max(...L.map(q => q.w)), tot = L.reduce((s, q) => s + q.w, 0); return L.map(q => [Math.log(mx / q.w), q.w / tot]);
  }
  const SCORE = k => (c, L) => k === 'pal' ? Math.log(10 / palW(c.pal, c.el)) : Math.log(Math.max(...L.map(q => q.w)) / L[c[k]].w);
  const OTAIL = (() => {
    let dist = [1];
    for (const [k, L] of SLOTS) { const sp = slotSpread(k, L), mxb = Math.max(...sp.map(q => Math.round(q[0] / OBIN))), nd = new Float64Array(dist.length + mxb);
      for (let i = 0; i < dist.length; i++) if (dist[i]) for (const [v, p] of sp) nd[i + Math.round(v / OBIN)] += dist[i] * p; dist = nd; }
    const t = new Float64Array(dist.length + 1); for (let i = dist.length - 1; i >= 0; i--) t[i] = t[i + 1] + dist[i]; return t;
  })();
  const oddsAt = score => 1 / OTAIL[Math.min(OTAIL.length - 2, Math.round(score / OBIN))];
  function oddsOf(c) { let sc = 0; for (const [k, L] of SLOTS) sc += SCORE(k)(c, L); return Math.max(1, Math.round(oddsAt(sc))); }
  // the chance one hatch lands in each tier (from the same exact spread)
  function tierChances() { const out = []; for (let t = 0; t < TIERS.length; t++) { const share = s0 => { let lo = 0; while (lo < OTAIL.length - 1 && 1 / OTAIL[lo] < s0) lo++; return OTAIL[lo]; }; out.push(share(TIERS[t].at) - (t + 1 < TIERS.length ? share(TIERS[t + 1].at) : 0)); } return out; }

  /* ---------- the crunch: vector to pixel art ---------- */
  // o.rim: element light on the far (right) edge, like a backlight; o.ol: the outline colour
  function crunch(x, w, h, o = {}) {
    const im = x.getImageData(0, 0, w, h), d = im.data, n = w * h, A = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const j = i * 4; if (d[j + 3] < 110) { d[j + 3] = 0; continue; } A[i] = 1; d[j + 3] = 255; for (let k = 0; k < 3; k++) d[j + k] = Math.min(255, Math.round(d[j + k] / 24) * 24); }
    const rim = o.rim && rgb(o.rim);
    for (let i = 0; i < n; i++) { if (!A[i]) continue; const j = i * 4, xx = i % w, top = i < w || !A[i - w], bot = i >= n - w || !A[i + w], rt = xx === w - 1 || !A[i + 1], rt2 = xx < w - 2 && !A[i + 2] && A[i + 1];
      if (rim && (rt || (rt2 && !top))) { const k = rt ? .6 : .3; for (let q = 0; q < 3; q++) d[j + q] = Math.round(d[j + q] * (1 - k) + rim[q] * k); }
      else if (top) for (let q = 0; q < 3; q++) d[j + q] = Math.min(255, d[j + q] + 36); else if (bot) for (let q = 0; q < 3; q++) d[j + q] = Math.round(d[j + q] * .55); }
    const oc = rgb(o.ol || '#06030c');
    for (let i = 0; i < n; i++) { if (A[i]) continue; const xx = i % w; if ((xx > 0 && A[i - 1]) || (xx < w - 1 && A[i + 1]) || (i >= w && A[i - w]) || (i < n - w && A[i + w])) { const j = i * 4; d[j] = oc[0]; d[j + 1] = oc[1]; d[j + 2] = oc[2]; d[j + 3] = 255; } }
    x.putImageData(im, 0, 0);
  }
  // recolour everything drawn so far for a mutation (eyes are drawn after, so they keep their colour)
  function mutate(x, m, w, h) {
    if (!m || m.k === 'none' || m.k === 'glow') return;
    const im = x.getImageData(0, 0, w, h), d = im.data;
    const ramps = { crystal: ['#1a3a6a', '#3a8ad0', '#8ad8ff', '#e8ffff'], shadow: ['#140824', '#3a1a62', '#6a3ab0', '#b488ff'], gold: ['#5a2a08', '#b06a10', '#ffc23a', '#fff2a8'], void: ['#02060e', '#0a2a4a', '#1a6a8a', '#5affea'] };
    for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 110) continue; const L = (d[i] * .3 + d[i + 1] * .55 + d[i + 2] * .15) / 255, y = (i / 4 / w | 0), xx = (i / 4) % w;
      let c;
      if (m.k === 'rainbow') { const hue = ((y * 7 + xx * 3) % 360); c = hsl(hue, .8, .08 + L * .72); }
      else { const r = ramps[m.k]; c = rgb(r[Math.min(3, Math.floor(L * 4.2))]); }
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }
    x.putImageData(im, 0, 0);
    if (m.k === 'void') { x.save(); x.globalCompositeOperation = 'source-atop'; const R = mulberry(7); for (let i = 0; i < 22; i++) { x.fillStyle = i % 4 ? '#ffffff' : '#7affea'; x.fillRect(R() * 48 | 0, R() * 48 | 0, 1, 1); } x.restore(); }
    if (m.k === 'crystal') { x.save(); x.globalCompositeOperation = 'source-atop'; sk(x, [[10, 20], [18, 44]], 'rgba(255,255,255,.8)', 1); sk(x, [[26, 10], [34, 40]], 'rgba(255,255,255,.7)', 1); sk(x, [[16, 14], [40, 30]], 'rgba(255,255,255,.5)', .8); x.restore(); }
  }
  function hsl(h, s, l) { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; }

  const SPR = new Map();
  // the 48x48 pixel sprite of a critter (o.solid: a one-colour silhouette)
  function critterSprite(c, o = {}) {
    const key = JSON.stringify([c.body, c.eyes, c.mouth, c.horn, c.tail, c.back, c.pat, c.pal, c.el, c.mut, o.solid || 0, o.blink ? 1 : 0]); if (SPR.has(key)) { const v = SPR.get(key); SPR.delete(key); SPR.set(key, v); return v; }
    if (SPR.size > 700) { let n = 0; for (const k2 of SPR.keys()) { SPR.delete(k2); if (++n >= 100) break; } }   // keep the newest; a long climb meets thousands of foes
    const cv = document.createElement('canvas'); cv.width = cv.height = 48; const x = cv.getContext('2d', { willReadFrequently: true });
    const B = BODY[c.body], P = PAL[c.pal], E = ELEM[c.el], M = MUT[c.mut], fy = B.float ? -3 : 0;
    x.save(); x.translate(0, fy);
    BACK[c.back].d(x, B.b, P, E); TAIL[c.tail].d(x, B.l, P, E); if (B.legs) B.legs(x, P);
    const path = new Path2D(); B.path(path);
    const g = x.createLinearGradient(8, 6, 38, 46); g.addColorStop(0, shade(P.a, .22)); g.addColorStop(.42, P.a); g.addColorStop(1, P.b); x.fillStyle = g; x.fill(path);
    x.save(); x.clip(path); PAT[c.pat].d(x, P, E, B); ell(x, 28, 46, 24, 11, 'rgba(6,2,12,.42)'); ell(x, 15, 15, 9, 6, 'rgba(255,255,255,.12)', -.5); x.restore();
    if (B.front) B.front(x, P);
    HORN[c.horn].d(x, B.t, P, E);
    x.restore();
    mutate(x, M, 48, 48);
    x.save(); x.translate(0, fy);
    if (o.blink) { const one = EYES[c.eyes].k === 'cyclops'; for (const s2 of one ? [0] : [-1, 1]) { const X0 = B.f[0] + s2 * 3.2; rr(x, X0 - 2.4, B.f[1] - .2, 4.8, 1.3, INKC, .5); } }   // eyes shut, for a blink
    else EYES[c.eyes].d(x, B.f, E);
    MOUTH[c.mouth].d(x, B.f, E); x.restore();
    crunch(x, 48, 48, { rim: M.k !== 'none' ? M.c : E.c });
    if (o.solid) { x.globalCompositeOperation = 'source-in'; x.fillStyle = o.solid; x.fillRect(0, 0, 48, 48); }
    SPR.set(key, cv); return cv;
  }
  // the critter drawn big with its element aura (a pixel glow) and burning eyes, feet at (X, Y)
  function drawCritter(g, c, X, Y, s, o = {}) {
    const E = ELEM[c.el], M = MUT[c.mut], B = BODY[c.body], fl = o.flip ? -1 : 1;
    // alive: it breathes, sways, blinks, and every few seconds hops (a floating body bobs instead). Each critter keeps its own
    // rhythm (from its seed). o.anim === false holds it still; o.calm keeps it to breathing and blinking (the big close-ups).
    const an = o.anim !== false && !o.solid, T0 = performance.now() / 1000, ph = ((c.seed || c.id || 1) * 9301 % 997) / 997 * TAU;
    let sx = 1, sy = 1, rot = 0, bob = 0, blink = false; const calm = o.calm || s >= 4.5;
    if (an) { const br = Math.sin(T0 * 2.3 + ph); sy = 1 + .035 * br; sx = 1 - .02 * br; blink = (T0 * .9 + ph) % 3.6 < .14; rot = calm ? 0 : Math.sin(T0 * 1.4 + ph) * .035;
      if (!calm) { if (B.float) bob = Math.sin(T0 * 2 + ph) * 2.2 * s; else { const P2 = 3.2 + (ph % 1.7), u = ((T0 + ph) % P2) / P2 * P2; if (u < .42) { const k = u / .42, h = Math.sin(k * Math.PI); bob = -h * 5 * s; sy *= 1 + h * .08 - (k > .85 ? .1 : 0); sx *= 1 - h * .05 + (k > .85 ? .08 : 0); } else if (u < .55) { const k = (u - .42) / .13; sy *= 1 - .1 * (1 - k); sx *= 1 + .08 * (1 - k); } } } }
    const sp = critterSprite(c, blink ? { blink: 1 } : {});
    g.save(); g.imageSmoothingEnabled = false; g.translate(X, Y); if (o.flip) g.scale(-1, 1);
    { const sh = bob < 0 ? Math.max(.55, 1 + bob / (16 * s)) : 1; g.fillStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i < 3; i++) g.fillRect((-15 + i * 2) * s * sh, (-1 + i) * s - s, (30 - i * 4) * s * sh, s); }
    g.save(); g.rotate(rot); g.scale(sx, sy);
    if (o.solid) { g.drawImage(critterSprite(c, { solid: o.solid }), -24 * s, -46 * s, 48 * s, 48 * s); g.restore(); g.restore(); return; }
    if (o.aura !== false) { const sil = critterSprite(c, { solid: M.k !== 'none' ? M.c : E.c }); g.globalAlpha = o.auraA || (.22 + c.tier * .05);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-2, 0], [2, 0], [0, -2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) g.drawImage(sil, (-24 + dx) * s, (-46 + dy) * s + bob, 48 * s, 48 * s);
      g.globalAlpha = 1; }
    g.drawImage(sp, -24 * s, -46 * s + bob, 48 * s, 48 * s);
    g.restore(); g.restore();
    // the eyes burn: a soft glow where they are
    if (o.eyeGlow !== false) { const ex = X + (B.f[0] - 24) * s * fl * sx, ey = Y + (B.f[1] + (B.float ? -3 : 0) - 46) * s * sy + bob, r = 9 * s; if (blink) return; g.save(); g.globalCompositeOperation = 'lighter'; const rg = g.createRadialGradient(ex, ey, 0, ex, ey, r); rg.addColorStop(0, E.eye + '66'); rg.addColorStop(1, E.eye + '00'); g.fillStyle = rg; g.fillRect(ex - r, ey - r, r * 2, r * 2); g.restore(); }
  }
