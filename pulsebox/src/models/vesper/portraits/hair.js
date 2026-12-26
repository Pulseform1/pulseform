// a strand is a ribbon down a curve: narrow at the root, fullest a third of the way, sharp at the tip
const strand = (g, P, w, { sh = .5, side = -1, root = .55, belly = .38, col = C.hair, col2 = C.hair2, hi = 0, inkW = 2.3, start = 0, notch = 0 } = {}) => { const Q = curve(P), n = Q.length, L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const T = L[n - 1], N = [], l = [], r = [], K = []; for (let i = 0; i < n; i++) { const p = Q[Math.max(0, i - 2)], q = Q[Math.min(n - 1, i + 2)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; N.push([-(q[1] - p[1]) / d, (q[0] - p[0]) / d]); const t = L[i] / T, k = t < belly ? root + (1 - root) * Math.sin(t / belly * Math.PI / 2) : Math.pow(Math.cos((t - belly) / (1 - belly) * Math.PI / 2), .92); K.push(k * w / 2); } const off = f => Q.map((q, i) => [q[0] + N[i][0] * K[i] * f(L[i] / T), q[1] + N[i][1] * K[i] * f(L[i] / T)]); const A = off(() => 1), B = off(() => -1); const poly = (X, Y, c) => { g.fillStyle = c; trace(g, X.concat([...Y].reverse())); g.closePath(); g.fill(); }; { const G = g.createLinearGradient(...Q[0], ...Q[n - 1]); G.addColorStop(0, col); G.addColorStop(.45, col); G.addColorStop(1, col === C.hair ? '#bfb1e4' : col); poly(A, B, G); } if (sh) { const M = off(t => side * (1 - 2 * sh * (.75 + .3 * Math.sin(t * 4 + w)) * Math.min(1, t * 3))); poly(side > 0 ? A : B, M, col2); } if (hi) { for (const [c, d0, len, th] of [[-.62, .00, .15, .20], [-.22, .035, .10, .13], [.10, -.02, .12, .09]]) { const i0 = Math.floor(n * (hi + d0)), i1 = Math.floor(n * (hi + d0 + len)), X = [], Y = []; for (let i = i0; i <= i1; i++) { const u = (i - i0) / (i1 - i0), v = Math.min(u * 4, 1 - u, .8) * th, z = side * c; X.push([Q[i][0] + N[i][0] * K[i] * (z + v), Q[i][1] + N[i][1] * K[i] * (z + v)]); Y.push([Q[i][0] + N[i][0] * K[i] * (z - v), Q[i][1] + N[i][1] * K[i] * (z - v)]); } if (X.length > 2) poly(X, Y, C.hi); } } if (w > 40) for (const [u, i0, i1, k] of [[-.5, .30, .86, 1.7], [-.12, .18, .7, 1.3], [.22, .36, .92, 1.7], [.5, .22, .62, 1.2], [.02, .55, .95, 1.4]]) { const X = []; for (let i = Math.floor(n * i0); i < n * i1; i += 5) X.push([Q[i][0] + N[i][0] * K[i] * u, Q[i][1] + N[i][1] * K[i] * u]); if (X.length > 2) line(g, X, k, { a: 0, b: 0, c: col === C.hair ? 'rgba(104,88,160,.75)' : 'rgba(50,36,92,.7)' }); } const from = Math.floor(n * start), tk = X => X.slice(from).filter((_, i, a) => i % 4 === 0 || i === a.length - 1); if (inkW) { line(g, tk(A), inkW, { a: 0, b: .5, m: .72 }); line(g, tk(B), inkW, { a: 0, b: .5, m: .72 }); } };

const backHair2 = g => { const h = layer(), o = { col: C.hair2, col2: C.hair3, sh: .55 }; fill(h, [[400, 340], [372, 520], [402, 650], [470, 700], [560, 690], [560, 300]], C.hair3);
  strand(h, [[430, 420], [370, 560], [340, 660], [262, 712]], 80, o); strand(h, [[470, 480], [420, 620], [392, 720], [322, 780]], 76, o); strand(h, [[500, 520], [476, 640], [462, 730], [416, 800]], 70, o);
  strand(h, [[800, 330], [846, 430], [850, 530], [868, 610]], 46, o); put(g, h, 3); };

const sideHair = g => { const h = layer(), S = (P, w, o) => strand(h, P, w, o);
  // swept back from the temple, tips kicking out
  S([[520, 150], [400, 210], [322, 300], [252, 326]], 96, { sh: .55, start: .3 });
  S([[500, 170], [380, 280], [326, 384], [250, 424]], 110, { sh: .5, start: .35 });
  S([[480, 200], [372, 370], [326, 496], [198, 556]], 112, { sh: .6, start: .4 });
  S([[480, 240], [396, 430], [362, 570], [278, 650]], 104, { sh: .5, start: .4 });
  S([[480, 300], [424, 480], [402, 610], [330, 716]], 86, { sh: .55, start: .4 });
  S([[520, 200], [440, 330], [410, 520], [372, 680]], 92, { sh: .5, start: .4 }); S([[540, 300], [462, 440], [448, 580], [424, 706]], 70, { sh: .6, start: .4 });
  h.save(); h.globalCompositeOperation = 'source-atop'; h.filter = 'blur(14px)'; h.fillStyle = 'rgba(94,79,146,.55)'; h.beginPath(); h.ellipse(470, 560, 60, 130, .1, 0, 7); h.fill(); h.restore(); put(g, h, 2.5); };
const frontHair2 = g => { const h = layer(), S = (P, w, o) => strand(h, P, w, o);
  // the crown
  fill(h, [[602, 112], [520, 116], [440, 146], [380, 204], [352, 290], [356, 380], [392, 440], [460, 440], [520, 350], [610, 366], [676, 268, 1], [724, 360], [800, 356], [858, 360], [862, 280], [828, 200], [760, 144], [680, 116]], C.hair);
  for (const [P, w] of [[[[470, 130], [400, 220], [366, 330], [352, 470]], 70], [[[520, 124], [440, 210], [410, 320], [404, 420]], 44], [[[742, 150], [806, 220], [836, 300]], 26]]) line(h, P, w, { a: 0, b: 0, m: .6, c: C.hair2, on: 1 });
  S([[620, 160], [574, 116], [520, 96], [462, 104]], 46, { sh: 0, start: .5, root: .9 }); S([[500, 180], [420, 158], [356, 184], [300, 246]], 66, { sh: .5, start: .45, root: .9 }); S([[660, 130], [742, 134], [812, 172], [874, 250]], 44, { sh: 0, start: .6, root: .9 }); S([[640, 140], [668, 108], [704, 92], [742, 98]], 26, { sh: 0, start: .5, root: .9 });
  // far side, falling past the cheek
  S([[660, 136], [800, 200], [876, 330], [874, 450], [908, 520]], 74, { sh: .35, side: 1, start: .35 });
  S([[660, 140], [770, 210], [838, 340], [838, 480], [816, 632]], 78, { sh: .4, side: 1, start: .25, hi: .24 });
  // near side: combed back over the top of the ear, one thin lock let go in front of it
  S([[590, 136], [470, 210], [390, 330], [352, 470]], 110, { sh: .5, start: .35, hi: .3 });
  S([[596, 136], [492, 220], [430, 340], [412, 486]], 96, { sh: .5, start: .35, hi: .28 });
  S([[600, 136], [510, 226], [466, 350], [482, 470], [470, 632]], 60, { sh: .5, start: .4, hi: .28 });
  // the fringe, parted off centre, short enough to leave the brows clear
  S([[650, 130], [768, 215], [822, 330], [816, 486]], 72, { sh: .45, side: 1, start: .3, hi: .28 });
  S([[606, 130], [516, 225], [482, 340], [500, 462]], 78, { sh: .5, start: .3, hi: .28 });
  S([[644, 130], [742, 225], [788, 330], [784, 438]], 70, { sh: .45, side: 1, start: .35, hi: .31 });
  S([[626, 130], [668, 230], [700, 320], [694, 426]], 60, { sh: .5, side: -1, start: .4 });
  S([[606, 130], [532, 226], [512, 330], [546, 440]], 78, { sh: .45, start: .3, hi: .30 });
  S([[640, 130], [716, 230], [752, 330], [738, 430]], 66, { sh: .45, side: 1, start: .35, hi: .32 });
  S([[612, 130], [566, 236], [560, 330], [604, 426]], 76, { sh: .45, start: .35, hi: .33 });
  S([[628, 130], [676, 236], [698, 346], [662, 500]], 78, { sh: .5, side: -1, start: .25, hi: .30 });
  S([[620, 130], [608, 240], [614, 320], [642, 404]], 60, { sh: .45, start: .4, hi: .36 });
  return h; };

// ---- the braid, from behind the neck, over the shoulder and down
const braid2 = g => { const b = layer(), path = curve([[838, 768], [866, 796], [892, 846], [902, 900], [918, 1010], [932, 1120], [938, 1260]]), at = d => { let s = 0; for (let i = 1; i < path.length; i++) { const e = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (s + e >= d) { const q = path[Math.min(path.length - 1, i + 6)], p = path[Math.max(0, i - 6)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [...path[i], (q[0] - p[0]) / l, (q[1] - p[1]) / l]; } s += e; } };
  for (let i = 0; i < 18; i++) { const c = at(8 + i * 32); if (!c) break; const [x, y, tx, ty] = c, s = i % 2 ? 1 : -1, w = Math.min(38, 26 + i * 4), o = layer(), p = (u, v, k) => [x + ty * u * s * w + tx * v, y - tx * u * s * w + ty * v, k]; // u across, v along
    const P = [p(-.15, -30), p(.6, -30), p(1.08, -4), p(.95, 26), p(.3, 46), p(-.5, 54, 1), p(-.42, 18)]; fill(o, P, C.hair); fill(o, [p(-.7, 70, 1), p(-.3, 40), p(.4, 34), p(1.3, 20, 1), p(1.2, 60, 1)], C.hair2, 1); if (s > 0) fill(o, [p(-.4, -40, 1), p(.05, -34, 1), p(.0, 0), p(-.2, 50, 1), p(-.7, 60, 1)], C.hair2, 1); fill(o, [p(.45, -22, 1), p(.86, -4), p(.74, 12, 1), p(.62, -4)], C.hi, 1);
    line(o, [p(.3, -26), p(.55, 0), p(.0, 38)], 2.2, { c: '#6a5a9c' }); line(o, [p(.02, -24), p(.2, 2), p(-.2, 36)], 1.8, { c: '#6a5a9c' }); put(b, o, 1.9); } put(g, b, 1.8); };

// the hair that feeds the braid: down behind the far cheek and round from the nape, drawn tight into a tie
const gather = g => { const h = layer(), S = (P, w, o) => strand(h, P, w, { sh: .5, belly: .35, root: .9, inkW: 2, ...o });
  S([[640, 660], [700, 712], [770, 740], [890, 838]], 66, { col: C.hair2, col2: C.hair3 }); S([[660, 610], [724, 690], [790, 738], [890, 838]], 62, { col: C.hair2, col2: C.hair3 });
  S([[800, 350], [860, 470], [866, 620], [848, 710], [886, 850]], 74, { side: 1 }); S([[760, 380], [820, 500], [820, 620], [816, 710], [880, 846]], 76, {}); S([[700, 500], [744, 610], [776, 694], [820, 750], [884, 846]], 64, {});
  g.save(); trace(g, [[667, 300], [667, 740], [676, 800], [760, 900], [1000, 900], [1000, 300]]); g.closePath(); g.clip(); put(g, h, 2.5); g.restore(); };
const tie = g => { const t = layer(), P = [[806, 786], [832, 776], [868, 748]]; line(t, P, 21, { a: 1, b: 1, c: C.mint }); line(t, P.map(p => [p[0] + 2, p[1] + 6]), 8, { a: 1, b: 1, c: C.mint2 }); line(t, P.map(p => [p[0] - 1, p[1] - 5]), 3, { c: '#e6fff6' }); put(g, t, 2.2); };
