// a strand is a ribbon down a curve: narrow at the root, fullest a third of the way, sharp at the tip
const strand = (g, P, w, { sh = .5, side = -1, root = .55, belly = .38, col = C.hair, col2 = C.hair2, hi = 0, inkW = 2.8, start = 0, notch = 0 } = {}) => { const Q = curve(P), n = Q.length, L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const T = L[n - 1], N = [], l = [], r = [], K = []; for (let i = 0; i < n; i++) { const p = Q[Math.max(0, i - 2)], q = Q[Math.min(n - 1, i + 2)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; N.push([-(q[1] - p[1]) / d, (q[0] - p[0]) / d]); const t = L[i] / T, k = t < belly ? root + (1 - root) * Math.sin(t / belly * Math.PI / 2) : Math.pow(Math.cos((t - belly) / (1 - belly) * Math.PI / 2), .92); K.push(k * w / 2); } const off = f => Q.map((q, i) => [q[0] + N[i][0] * K[i] * f(L[i] / T), q[1] + N[i][1] * K[i] * f(L[i] / T)]); const A = off(() => 1), B = off(() => -1); const poly = (X, Y, c) => { g.fillStyle = c; trace(g, X.concat([...Y].reverse())); g.closePath(); g.fill(); }; poly(A, B, col); if (sh) { const M = off(t => side * (1 - 2 * sh * (.75 + .3 * Math.sin(t * 4 + w)) * Math.min(1, t * 3))); poly(side > 0 ? A : B, M, col2); } if (hi) { for (const [c, d0, len, th] of [[-.62, .00, .15, .20], [-.22, .035, .10, .13], [.10, -.02, .12, .09]]) { const i0 = Math.floor(n * (hi + d0)), i1 = Math.floor(n * (hi + d0 + len)), X = [], Y = []; for (let i = i0; i <= i1; i++) { const u = (i - i0) / (i1 - i0), v = Math.min(u * 4, 1 - u, .8) * th, z = side * c; X.push([Q[i][0] + N[i][0] * K[i] * (z + v), Q[i][1] + N[i][1] * K[i] * (z + v)]); Y.push([Q[i][0] + N[i][0] * K[i] * (z - v), Q[i][1] + N[i][1] * K[i] * (z - v)]); } if (X.length > 2) poly(X, Y, C.hi); } } const from = Math.floor(n * start), tk = X => X.slice(from).filter((_, i, a) => i % 4 === 0 || i === a.length - 1); if (inkW) { line(g, tk(A), inkW, { a: 0, b: .5, m: .72 }); line(g, tk(B), inkW, { a: 0, b: .5, m: .72 }); } };

const backHair2 = g => { const h = layer(), o = { col: C.hair2, col2: C.hair3, sh: .55 }; fill(h, [[400, 340], [372, 520], [402, 650], [470, 700], [560, 690], [560, 300]], C.hair3);
  strand(h, [[430, 420], [370, 560], [340, 660], [262, 712]], 80, o); strand(h, [[470, 480], [420, 620], [392, 720], [322, 780]], 76, o); strand(h, [[500, 520], [476, 640], [462, 730], [416, 800]], 70, o);
  strand(h, [[800, 330], [846, 430], [850, 530], [868, 610]], 46, o); put(g, h, 3); };

const frontHair2 = g => { const h = layer(), S = (P, w, o) => strand(h, P, w, o);
  // swept back from the temple, tips kicking out
  S([[520, 150], [400, 210], [322, 300], [252, 326]], 96, { sh: .55, start: .3 });
  S([[500, 170], [380, 280], [326, 384], [250, 424]], 110, { sh: .5, start: .35 });
  S([[480, 200], [372, 370], [326, 496], [198, 556]], 112, { sh: .6, start: .4 });
  S([[480, 240], [396, 430], [362, 570], [278, 650]], 104, { sh: .5, start: .4 });
  S([[480, 300], [424, 480], [402, 610], [330, 716]], 86, { sh: .55, start: .4 });
  // the crown
  fill(h, [[602, 112], [520, 116], [440, 146], [380, 204], [352, 290], [356, 380], [392, 440], [460, 440], [520, 350], [610, 366], [676, 268, 1], [724, 360], [800, 356], [858, 360], [862, 280], [828, 200], [760, 144], [680, 116]], C.hair);
  for (const [P, w] of [[[[470, 130], [400, 220], [366, 330], [352, 470]], 70], [[[520, 124], [440, 210], [410, 320], [404, 420]], 44], [[[742, 150], [806, 220], [836, 300]], 26]]) line(h, P, w, { a: 0, b: 0, m: .6, c: C.hair2, on: 1 });
  S([[600, 150], [540, 104], [478, 88], [414, 98]], 58, { sh: 0, start: .5, root: .9 }); S([[500, 170], [426, 146], [366, 156], [300, 206]], 62, { sh: .5, start: .45, root: .9 }); S([[690, 150], [760, 130], [822, 142], [878, 186]], 56, { sh: 0, start: .5, root: .9 });
  // far side, falling past the cheek
  S([[660, 136], [800, 200], [876, 330], [874, 450], [908, 520]], 74, { sh: .35, side: 1, start: .35 });
  S([[660, 140], [770, 210], [838, 340], [838, 480], [816, 632]], 78, { sh: .4, side: 1, start: .25, hi: .24 });
  // near side: the long lock before the ear and its neighbour
  S([[590, 136], [450, 230], [400, 390], [404, 540], [366, 668]], 100, { sh: .5, start: .3, hi: .2 });
  S([[600, 136], [492, 230], [440, 390], [452, 560], [440, 716]], 84, { sh: .5, start: .22, hi: .24 });
  // the fringe, parted off centre
  S([[650, 130], [764, 215], [812, 330], [806, 474]], 74, { sh: .45, side: 1, start: .3, hi: .26 });
  S([[606, 130], [500, 225], [462, 360], [474, 580]], 92, { sh: .5, start: .3, hi: .24 });
  S([[644, 130], [736, 225], [776, 330], [760, 440]], 70, { sh: .45, side: 1, start: .35, hi: .29 });
  S([[626, 130], [668, 240], [690, 330], [650, 446]], 60, { sh: .5, side: -1, start: .4 });
  S([[606, 130], [524, 226], [492, 340], [514, 478]], 78, { sh: .45, start: .3, hi: .27 });
  S([[612, 130], [556, 236], [546, 340], [584, 446]], 78, { sh: .45, start: .35, hi: .30 });
  S([[620, 130], [604, 240], [612, 340], [646, 420]], 62, { sh: .45, start: .4, hi: .33 });
  S([[632, 130], [704, 236], [736, 346], [690, 522]], 92, { sh: .5, side: -1, start: .22, hi: .27 });
  S([[640, 130], [752, 300], [742, 400], [724, 456]], 14, { sh: 0, start: .6, inkW: 2.2 });
  return h; };

// ---- the braid, from behind the neck, over the shoulder and down
const braid2 = g => { const b = layer(), path = curve([[770, 742], [830, 752], [880, 810], [902, 900], [918, 1010], [932, 1120], [938, 1260]]), at = d => { let s = 0; for (let i = 1; i < path.length; i++) { const e = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (s + e >= d) { const q = path[Math.min(path.length - 1, i + 6)], p = path[Math.max(0, i - 6)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [...path[i], (q[0] - p[0]) / l, (q[1] - p[1]) / l]; } s += e; } };
  for (let i = 0; i < 18; i++) { const c = at(8 + i * 32); if (!c) break; const [x, y, tx, ty] = c, s = i % 2 ? 1 : -1, w = Math.min(38, 26 + i * 4), o = layer(), p = (u, v, k) => [x + ty * u * s * w + tx * v, y - tx * u * s * w + ty * v, k]; // u across, v along
    const P = [p(-.15, -30), p(.6, -30), p(1.08, -4), p(.95, 26), p(.3, 46), p(-.5, 54, 1), p(-.42, 18)]; fill(o, P, C.hair); fill(o, [p(-.7, 70, 1), p(-.3, 40), p(.4, 34), p(1.3, 20, 1), p(1.2, 60, 1)], C.hair2, 1); if (s > 0) fill(o, [p(-.4, -40, 1), p(.05, -34, 1), p(.0, 0), p(-.2, 50, 1), p(-.7, 60, 1)], C.hair2, 1); fill(o, [p(.45, -22, 1), p(.86, -4), p(.74, 12, 1), p(.62, -4)], C.hi, 1);
    line(o, [p(.3, -26), p(.55, 0), p(.0, 38)], 2.2, { c: '#6a5a9c' }); line(o, [p(.02, -24), p(.2, 2), p(-.2, 36)], 1.8, { c: '#6a5a9c' }); put(b, o, 1.9); } put(g, b, 1.8); };
