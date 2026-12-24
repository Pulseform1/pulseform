/* ==========================================================================
   Avatar Studio, new style: every hairstyle (the same ids as the current
   creator, so saved avatars carry over). Drawn in head coordinates: the head
   is the oval from y 50 to 153, x 110 to 190; ears at y 104.
   Each style is built from parts: a cap (the hair on top of the head and the
   fringe), an optional back piece (hangs behind the neck and shoulders) and
   optional extras (buns, puffs, ponytails, braids).
   ========================================================================== */
(function () {
  const A = typeof module !== 'undefined' ? require('./av2.js') : window.AV2;
  const { P, S, E, C, f, shade, lum, poly, lobes, INK } = A._k;
  const HAIRS = A.HAIRS;
  for (const k of Object.keys(HAIRS)) delete HAIRS[k];

  /* ---------- small helpers ---------- */
  const clip = (id, d, inner) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;
  const grad = (id, top, bottom) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
  /* a filled shape with texture strokes clipped inside, then its outline on top */
  const mass = (k, key, d, fill, inner, w = 2.6) => P(d, fill, { s: 0 }) + (inner ? clip(k.uid + key, d, inner) : '') + P(d, 'none', { w });
  /* a smooth line through points */
  const smooth = (pts, start = true) => { let d = start ? `M${f(pts[0][0])} ${f(pts[0][1])}` : ''; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`; } return d; };
  const mir = pts => pts.map(([x, y]) => [300 - x, y]);
  /* a braid along a line: one solid plait, with crossing strands drawn on it and scalloped sides */
  function braid(x0, y0, x1, y1, w, col, n) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, cnt = n || Math.max(2, Math.round(L / (w * .72))), seg = L / cnt, hw = w / 2;
    const q = (t, o) => [x0 + ux * t + nx * o, y0 + uy * t + ny * o], pp = a => `${f(a[0])} ${f(a[1])}`;
    let d = `M${pp(q(0, -hw * .7))}`;
    for (let i = 0; i < cnt; i++) d += `Q${pp(q((i + .5) * seg, -hw * 1.35))} ${pp(q((i + 1) * seg, -hw * .72))}`;
    d += `L${pp(q(L, hw * .72))}`;
    for (let i = cnt; i > 0; i--) d += `Q${pp(q((i - .5) * seg, hw * 1.35))} ${pp(q((i - 1) * seg, hw * .7))}`;
    const line = lum(col) < .16 ? shade(col, .26) : shade(col, -.45); let o = P(d + 'Z', col, { w: 2 });
    for (let i = 0; i < cnt; i++) { const s = i % 2 ? 1 : -1; o += S(`M${pp(q(i * seg, s * hw * .72))}Q${pp(q((i + .7) * seg, s * hw * .35))} ${pp(q((i + 1) * seg, -s * hw * .5))}`, line, 1.4); }
    return o;
  }
  /* a loc or twist: a rope with a rounded end; it hangs straight down after leaving the head */
  function rope(x0, y0, x1, y1, w, col, bend) {
    const mx = x1 + (bend || 0), my = y0 + (y1 - y0) * .35, d = `M${f(x0)} ${f(y0)}Q${f(mx)} ${f(my)} ${f(x1)} ${f(y1)}`, line = lum(col) < .16 ? shade(col, .3) : shade(col, -.35);
    let o = S(d, INK, w + 3.4) + S(d, col, w);
    const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 7);
    for (let i = 1; i < n; i++) { const t = i / n, x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1, y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1; o += S(`M${f(x - w * .36)} ${f(y - 1.8)}L${f(x + w * .36)} ${f(y + 1.8)}`, line, 1.1, { op: .8 }); }
    return o;
  }
  /* a spiral ringlet: a column of tilted turns that gets thinner */
  function ringlet(x, y0, y1, w, col) { const n = Math.round((y1 - y0) / 7); let o = ''; for (let i = n; i >= 0; i--) { const t = i / n, r = w * (1 - t * .45), px = x + Math.sin(i * 1.1) * 1.2, py = y0 + (y1 - y0) * t; o += `<ellipse cx="${f(px)}" cy="${f(py)}" rx="${f(r / 2)}" ry="5.4" transform="rotate(-20 ${f(px)} ${f(py)})" fill="${i % 2 ? col : shade(col, .1)}" stroke="${INK}" stroke-width="1.6"/>`; } return o; }
  const lobed = (cx, cy, rx, ry, n, k, rot = 0) => { const pts = []; for (let i = 0; i <= n; i++) { const a = rot + i / n * Math.PI * 2; pts.push([f(cx + Math.cos(a) * rx), f(cy + Math.sin(a) * ry)]); } return lobes(pts, cx, cy, k) + 'Z'; };
  const curls = (cx, cy, rx, ry, n, col, seed = 1) => { let o = ''; for (let i = 0; i < n; i++) { const a = i * 2.39 + seed, r = Math.sqrt((i + .5) / n); o += `<path d="M${f(cx + Math.cos(a) * rx * r)} ${f(cy + Math.sin(a) * ry * r)}a2.6 2.6 0 1 1 3.2 1.2" fill="none" stroke="${col}" stroke-width="1.4" opacity=".6"/>`; } return o; };
  const tie = (x, y, col = '#ff6fb1') => E(x, y, 6, 4.4, col, { w: 1.8 });

  /* ---------- caps: the hair on the head and the fringe ---------- */
  const CAP = {
    /* textured crop: choppy pieces on top and a fringe; tips can be lighter */
    crop: (k, o = {}) => {
      const d = poly([[111, 100], [106, 80], [107, 62], [103, 52], [114, 48], [115, 38], [127, 41], [131, 30], [142, 36], [151, 26], [159, 35], [171, 29], [175, 39], [188, 37], [187, 49], [198, 55], [193, 66], [195, 84], [190, 100],
        [186, 88], [182, 82], [178, 91], [170, 80], [162, 91], [155, 80], [146, 92], [139, 80], [130, 90], [125, 79], [117, 88], [113, 80]]);
      return grad(k.uid + 'cg', shade(k.c1, .22), shade(k.c1, -.12)) + mass(k, 'cr', d, `url(#${k.uid}cg)`,
        S('M150 54Q146 70 146 90M150 54Q160 70 162 89M141 50Q130 62 130 88M160 50Q172 62 178 89M146 50Q128 52 117 86M156 50Q176 52 186 86M150 52L151 30M144 52L131 33M157 52L171 32M138 54L115 41M163 54L187 40', k.dk, 1.6, { op: .75 }) +
        (o.tips ? S('M115 46L115 39M131 38L131 31M151 34L151 27M171 37L171 30M187 45L188 38M197 56L193 58M146 84L146 91M162 84L162 90M178 84L178 90M130 83L130 89M117 82L117 87', k.c2, 3.2, { op: .95 }) : ''));
    },
    /* tall spikes */
    spiky: (k, o = {}) => {
      const tips = [[106, 92], [104, 66], [108, 38], [118, 54], [124, 22], [134, 46], [144, 14], [152, 42], [164, 12], [170, 44], [182, 22], [184, 52], [196, 40], [194, 68], [194, 92]];
      const d = 'M108 96' + tips.map(([x, y]) => `L${x} ${y}`).join('') + 'L188 86C180 78 172 74 164 76L168 84L156 76L150 86L144 74L134 84L136 74C126 76 116 82 112 94Z';
      return grad(k.uid + 'sg', o.tips ? k.c2 : shade(k.c1, .2), shade(k.c1, -.1)) + mass(k, 'sp', d, `url(#${k.uid}sg)`, S('M124 30L130 56M144 20L148 50M164 18L164 50M180 28L176 56', shade(k.c1, .35), 2, { op: .6 }));
    },
    /* messy: loose pieces in every direction */
    messy: k => {
      const d = poly([[111, 100], [105, 78], [100, 66], [110, 60], [104, 46], [118, 46], [120, 32], [134, 40], [142, 26], [152, 38], [164, 28], [168, 42], [184, 36], [182, 50], [198, 52], [192, 66], [198, 80], [190, 100], [184, 86], [176, 94], [170, 82], [158, 92], [152, 80], [140, 94], [134, 82], [122, 92], [118, 82]]);
      return mass(k, 'ms', d, k.c1, S('M150 56Q140 70 138 90M150 56Q162 70 170 88M150 56L130 36M150 56L166 32M150 56L112 60M150 56L190 56', k.dk, 1.6, { op: .7 }) + S('M128 46Q140 40 152 44', k.hl, 2.2, { op: .7 }));
    },
    /* short neat crop with a soft fringe line */
    short: k => mass(k, 'sh', 'M110 98C106 70 120 46 150 44C180 46 194 70 190 98C188 88 186 82 182 78Q166 74 158 77L154 73L148 77Q134 73 118 78C114 82 112 88 110 98Z', k.c1, S('M126 56Q140 52 150 54Q162 52 176 58M120 70Q134 64 148 68M154 68Q168 64 182 70', k.dk, 1.5, { op: .6 }) + S('M132 52Q150 46 168 52', k.hl, 2.2, { op: .6 })),
    /* side part: swept across with a clean part line */
    sidepart: k => mass(k, 'sd', 'M110 98C106 66 122 42 152 40C182 42 196 66 190 100C188 88 184 80 176 74Q156 66 134 70Q120 74 116 84C113 88 111 92 110 98Z', k.c1, S('M130 44Q128 58 126 70', shade(k.c1, -.45), 2) + S('M132 46Q160 44 184 64M134 54Q162 52 186 74M134 62Q160 60 180 74', k.dk, 1.5, { op: .6 }) + S('M140 44Q160 40 176 50', k.hl, 2.4, { op: .7 })),
    /* quiff: volume up and back at the front */
    quiff: k => mass(k, 'qf', 'M110 98C106 72 114 54 126 48C126 30 146 20 168 26C186 30 196 50 190 98C188 86 184 78 178 74Q150 66 122 76C116 82 112 90 110 98Z', k.c1, S('M128 48Q140 30 166 28M130 56Q146 38 176 40M134 66Q156 50 184 56', k.dk, 1.6, { op: .6 }) + S('M136 36Q150 26 166 30', k.hl, 2.4, { op: .7 })),
    /* soft crest: a gentle ridge down the middle */
    crest: k => mass(k, 'cs', 'M112 98C108 76 116 58 132 50L136 36L146 42L150 26L156 40L166 34L168 50C184 58 192 76 188 98C186 90 184 84 180 80Q150 72 120 80C116 84 114 90 112 98Z', k.c1, S('M150 30L150 78M140 44Q142 60 138 78M160 42Q158 60 162 78', k.dk, 1.5, { op: .6 })),
    /* swept undercut: longer top swept over, short buzzed sides */
    undercut: k => buzzSides(k) + mass(k, 'uc', 'M116 80C112 56 128 40 154 40C178 40 192 56 190 74C176 66 160 64 146 68Q130 72 116 80Z', k.c1, S('M122 70Q148 52 186 66M126 60Q152 46 184 56', k.dk, 1.5, { op: .6 }) + S('M136 46Q156 40 176 48', k.hl, 2.2, { op: .7 })),
    /* slicked back: smooth, combed back, the hairline shows */
    slick: k => mass(k, 'sl', 'M110 96C106 68 120 44 150 42C180 44 194 68 190 96C188 84 184 76 176 70Q150 60 124 70C116 76 112 86 110 96Z', k.c1, S('M126 70Q132 54 140 46M140 66Q144 52 150 44M160 66Q156 52 150 44M174 70Q168 54 160 46', k.dk, 1.5, { op: .6 }) + S('M128 52Q150 44 172 52', k.hl, 2.6, { op: .7 })),
    /* curtains: a middle part, both sides falling to the temples */
    curtains: k => mass(k, 'ct', 'M110 102C102 74 110 46 134 38C150 32 168 36 182 46C196 58 198 80 190 102C188 92 186 86 182 82Q176 70 160 66Q154 64 150 70Q146 64 140 66Q124 70 118 82C114 86 112 92 110 102Z', k.c1, S('M150 70Q148 54 152 40M150 70Q136 62 124 58Q116 62 114 78M150 70Q164 62 176 58Q184 62 186 78M140 44Q130 50 124 60M160 44Q170 50 176 60', k.dk, 1.6, { op: .7 }) + S('M132 46Q144 40 156 42', k.hl, 2.2, { op: .8 })),
    /* pixie: short, with a long side-swept fringe */
    pixie: (k, o = {}) => mass(k, 'px', 'M110 100C104 70 118 44 150 42C182 44 196 70 190 100C188 90 186 84 182 80Q170 70 150 72Q132 76 122 90Q118 96 114 104Z', k.c1, S('M118 92Q130 76 150 72Q168 70 182 80M124 84Q136 66 160 62M130 50Q150 44 170 52', k.dk, 1.5, { op: .6 }) + (o.streak ? S('M112 101Q124 78 152 69Q168 66 184 78', k.c2, 7) : '') + S('M136 50Q152 44 168 50', k.hl, 2.2, { op: .7 })),
    /* mop top: a full rounded fringe down to the brows */
    mop: k => mass(k, 'mp', lobes([[108, 108], [102, 84], [106, 60], [120, 44], [140, 36], [160, 36], [180, 44], [194, 60], [198, 84], [192, 108]], 150, 76, 5) + 'Q190 96 186 90Q176 92 168 88Q160 92 150 90Q140 92 132 88Q124 92 114 90Q110 96 108 108Z', k.c1, S('M122 88Q124 70 132 56M140 88Q140 66 146 46M160 88Q162 66 158 46M178 88Q176 70 170 56', k.dk, 1.5, { op: .6 }) + S('M128 48Q150 38 172 48', k.hl, 2.2, { op: .7 })),
    /* swept fringe: a long fringe swept across one side of the forehead */
    swept: k => mass(k, 'sw', 'M110 104C104 72 118 44 150 42C182 44 196 70 190 100C188 90 186 84 182 80Q172 74 162 76Q146 80 132 92Q122 100 116 110Z', k.c1, S('M180 80Q160 76 138 90Q126 98 118 108M176 70Q150 66 126 86M168 52Q146 50 124 66', k.dk, 1.5, { op: .6 }) + S('M136 50Q152 44 168 50', k.hl, 2.2, { op: .7 })),
    /* buzz cut, fade and the line variant */
    buzz: (k, o = {}) => {
      const d = 'M111 96C108 70 122 50 150 49C178 50 192 70 189 96C186 86 184 80 180 76Q150 66 120 76C116 80 114 86 111 96Z';
      let t = ''; for (let i = 0; i < 44; i++) { const x = 116 + (i * 37) % 68, y = 54 + (i * 23) % 22; t += C(x, y, .9, k.dk, { s: 0, op: .6 }); }
      if (o.line) t += S('M124 66L138 56', shade(k.skin, .05), 2.4);
      return P(d, k.c1, { w: 2 }) + clip(k.uid + 'bz', d, t + S('M126 58Q150 50 174 58', k.hl, 2, { op: .5 }));
    },
    fade: k => buzzSides(k) + mass(k, 'fd', 'M118 78C114 58 128 44 150 44C172 44 186 58 182 78Q150 68 118 78Z', k.c1, curls(150, 60, 28, 12, 14, k.hl, 2) + S('M128 52Q150 46 172 52', k.hl, 2, { op: .5 })),
    /* the friend's messy waves */
    waves: k => {
      let d = lobes([[109, 104], [104, 86], [104, 68], [108, 55], [115, 44], [125, 37], [136, 30], [148, 28], [160, 28], [172, 31], [182, 38], [191, 48], [196, 61], [197, 76], [196, 90], [193, 104]], 150, 74, [2, 4, 4, 6, 5, 7, 5, 7, 5, 7, 5, 6, 4, 4, 2]);
      d += 'Q189 92 185 88Q186 80 180 80Q181 90 174 92Q170 84 167 79Q166 89 158 92Q155 84 152 78Q151 89 143 92Q139 85 137 79Q134 88 127 90Q124 84 122 79Q119 88 113 88Q112 94 109 104Z';
      return mass(k, 'wv', d, k.c1, S('M116 54Q128 44 140 50Q152 56 164 46Q176 38 188 50', k.hl, 2.4, { op: .9 }) + S('M108 72Q120 62 132 68Q146 76 158 66Q172 56 194 70', k.hl, 2.2, { op: .85 }) +
        S('M126 40Q136 34 146 38', k.hl, 2, { op: .7 }) + S('M120 62Q116 56 122 52Q128 50 128 56M150 44Q146 38 152 35Q158 34 158 40M174 62Q170 56 176 53Q182 52 182 58M138 70Q134 64 140 61Q146 60 146 66', k.dk, 1.6, { op: .85 }));
    },
    /* curly top: curls on top, short sides */
    curlytop: (k, o = {}) => (o.sides === false ? '' : buzzSides(k)) + mass(k, 'cu', lobed(150, 58, o.rx || 40, o.ry || 24, 14, o.k || 6) , k.c1, curls(150, 58, (o.rx || 40) * .9, (o.ry || 24) * .9, 18, k.hl)),
    /* curly crop: curls all over the head down to the hairline */
    curlycap: k => mass(k, 'cc', lobes([[110, 102], [104, 84], [104, 66], [110, 52], [122, 40], [138, 33], [150, 32], [162, 33], [178, 40], [190, 52], [196, 66], [196, 84], [190, 102]], 150, 72, 5.5) + 'Q186 88 180 82Q172 88 166 80Q158 88 150 80Q142 88 134 80Q128 88 120 82Q114 88 110 102Z', k.c1, curls(150, 60, 42, 26, 34, k.hl)),
    /* tight coils, short all over */
    coily: k => { const d = lobes([[111, 100], [106, 80], [108, 62], [116, 50], [130, 42], [150, 40], [170, 42], [184, 50], [192, 62], [194, 80], [189, 100]], 150, 70, 3.4) + 'Q186 86 180 80Q150 72 120 80Q114 86 111 100Z'; let t = ''; for (let i = 0; i < 60; i++) { const x = 112 + (i * 29) % 76, y = 44 + (i * 17) % 40; t += C(x, y, 1.6, 'none', { s: k.hl, w: 1, op: .6 }); } return mass(k, 'co', d, k.c1, t); },
    /* high top: a tall flat-topped box */
    hightop: k => buzzSides(k) + mass(k, 'ht', 'M116 84L114 30Q114 12 132 12L168 12Q186 12 186 30L184 84Q150 74 116 84Z', k.c1, (() => { let t = ''; for (let i = 0; i < 70; i++) t += C(118 + (i * 31) % 66, 16 + (i * 13) % 64, 1.4, 'none', { s: k.hl, w: .9, op: .5 }); return t; })() + S('M118 14L182 14', k.hl, 2, { op: .5 })),
    /* afros: a big rounded cloud of curls */
    afro: (k, o = {}) => mass(k, 'afl', 'M112 98C108 72 122 54 150 52C178 54 192 72 188 98C186 88 184 82 180 78Q150 70 120 78C116 82 114 88 112 98Z', o.tipped ? k.c2 : k.c1, curls(150, 66, 34, 12, 14, k.hl)),
    /* cornrows: rows running back from the hairline, with the parts showing between them */
    cornrows: k => { const d = 'M110 100C106 70 121 46 150 45C179 46 194 70 190 100C188 88 184 81 178 77Q150 67 122 77C116 81 112 88 110 100Z', line = lum(k.c1) < .16 ? shade(k.c1, .34) : shade(k.c1, -.4);
      let t = ''; for (let i = 0; i < 8; i++) { const x = 108 + i * 12, tx = 150 + (x - 150) * .42, my = 58 + Math.abs(i - 3.5) * 2; t += S(`M${f(x)} 100Q${f(x + (150 - x) * .1)} ${f(my)} ${f(tx)} 42`, shade(k.skin, -.12), 1.8);
        for (let j = 0; j < 7; j++) { const u = j / 7, bx = x + 6 + (tx + 2.6 - x - 6) * u * u, by = 92 - u * 46; t += S(`M${f(bx - 2.6)} ${f(by - 2)}L${f(bx)} ${f(by + 1)}L${f(bx + 2.6)} ${f(by - 2)}`, line, 1.1); } }
      return P(d, k.c1, { s: 0 }) + clip(k.uid + 'cw', d, t) + P(d, 'none', { w: 2.4 }); },
    /* hair pulled back (for buns and ponytails): smooth with a soft hairline */
    pulled: (k, o = {}) => mass(k, 'pl', 'M110 98C106 72 118 50 146 46C170 44 190 58 190 86C190 92 189 96 188 98C186 88 182 80 176 76Q150 66 124 76C118 80 114 88 110 98Z', k.c1, S('M120 80Q140 60 176 66M126 70Q148 54 180 74', k.dk, 1.5, { op: .6 }) + S('M132 54Q150 48 168 54', k.hl, 2.2, { op: .8 }) + (o.part ? S('M150 50L150 72', shade(k.c1, -.45), 1.8) : '')),
    /* long hair, one shape: over the head, past the cheeks and down in front of the shoulders to soft tips */
    long: (k, o = {}) => {
      const len = o.len || 214, amp = o.wavy ? 3.4 : 0, wv = (x, y, a = 1) => [x + (y > 92 ? Math.sin((y - 92) / 9.5) * amp * a : 0), y], low = len > 160;
      const ys = [114]; for (let y = 126; y < len - 12; y += 12) ys.push(y);
      const outX = y => 98 - 2 * Math.sin((y - 100) / 40) + (low && y > 160 ? (y - 160) * .16 : 0), inX = y => y < 150 ? 112 + (y - 108) * .1 : low ? 116 + Math.min(12, (y - 150) * .32) : 115;
      const tip = low ? [[outX(len) + 3, len - 7], [outX(len) + 11, len + 3], [inX(len) - 3, len - 9]] : [[99, len - 6], [106, len], [115, len - 5]];
      const L = [[150, 38], [130, 41], [112, 52], [102, 69], [98, 91], ...ys.map(y => wv(outX(y), y)), ...tip, ...ys.slice().reverse().map(y => wv(inX(y), y, .8)), [111.5, 104], [113, 95]];
      const R = mir(L);
      const fr = o.bangs ? 'Q116 84 119 89Q124 86 129 89.5Q134 86 140 90Q145 86 150 90Q155 86 160 90Q166 86 171 89.5Q176 86 181 89Q184 84 187 95' : o.side ? 'C117 82 136 70 168 57C173 68 184 78 187 95' : 'C116 82 132 72 150 57C168 72 184 82 187 95';
      const d = smooth(L) + fr + smooth(R.slice().reverse(), false) + 'Z', px = o.side ? 168 : 150, uid = k.uid + 'om';
      const down = (x0, x1, x2) => [[x0, 0], [300 - x0, 1]].map(([, r]) => { const m = x => f(r ? 300 - x : x); return `M${m(x0)} 86Q${m(x1)} 118 ${m(x1)} 142Q${m(x1)} ${f(len - 30)} ${m(x2)} ${f(len - 8)}`; }).join('');
      const mid = low ? outX(len) + 9 : 107;
      return (o.ombre ? `<linearGradient id="${uid}" gradientUnits="userSpaceOnUse" x1="0" y1="70" x2="0" y2="${len}"><stop offset="0" stop-color="${k.c1}"/><stop offset=".25" stop-color="${k.c1}"/><stop offset="1" stop-color="${k.c2}"/></linearGradient>` : '') + mass(k, 'lg', d, o.ombre ? `url(#${uid})` : k.c1,
        (o.streaks ? [0, 1].map(r => { const m = x => f(r ? 300 - x : x); return S(`M${m(r ? 140 : 150)} 44Q${m(108)} 62 ${m(105)} 110Q${m(104)} 150 ${m(mid)} ${len}`, k.c2, 5.5); }).join('') : '') +
        S(down(106, 106, mid) + (o.bangs ? 'M132 48Q128 66 130 88M150 46L150 88M168 48Q172 66 170 88M118 62Q112 76 114 92M182 62Q188 76 186 92' : `M${px - 4} 58Q${px - 26} 56 114 84M${px - 6} 50Q${px - 30} 46 108 78M${px + 4} 58Q${px + 14} 60 186 86M${px + 6} 50Q${f(px + 18)} 50 192 80`), k.dk, 1.5, { op: .65 }) +
        S('M122 56Q134 46 150 45Q166 46 178 56', k.hl, 2.6, { op: .7 }));
    },
    /* wolf cut: a rounded crown, a choppy fringe and layers that flick out */
    wolf: k => { const L = 'C116 37 99 58 99 90C99 110 96 124 88 138L101 133C99 146 95 156 89 166L105 158C105 168 103 176 100 184Q114 176 119 158Q121 146 114 128Q111 112 113 97';
      const R = 'M150 37' + L; const pts = R.match(/-?[\d.]+/g).map(Number), cmds = R.match(/[A-Z]/g);
      /* the right side is the left one mirrored and walked back up */
      const segs = []; let i = 0, cur; for (const c of cmds) { const n = { M: 1, L: 1, Q: 2, C: 3 }[c], a = []; for (let j = 0; j < n; j++) { a.push([300 - pts[i], pts[i + 1]]); i += 2; } if (c !== 'M') segs.push([c, cur, a]); cur = a[a.length - 1]; }
      const back = segs.reverse().map(([c, from, a]) => c + a.slice(0, -1).reverse().concat([from]).map(q => `${f(q[0])} ${f(q[1])}`).join(' ')).join('');
      const d = R + 'L120 87L125 95L133 84L139 93L147 83L154 93L161 84L168 94L175 86L181 94L187 97' + back + 'Z';
      return mass(k, 'wf', d, k.c1, S('M150 42Q138 58 136 86M146 42Q118 54 116 90M154 42Q164 60 164 86M156 42Q182 54 184 90M106 92Q106 116 100 130M194 92Q194 116 200 130M110 128Q112 146 106 156M190 128Q188 146 194 156', k.dk, 1.5, { op: .65 }) + S('M122 56Q134 46 150 45Q166 46 178 56', k.hl, 2.6, { op: .7 })); },
    /* longer curly hair: a full round shape that carries on down in front of the shoulders */
    curlyfront: (k, o = {}) => { const len = o.len || 200, ys = []; for (let y = 104; y < len - 8; y += 17) ys.push(y);
      const ox = y => 95 - 5 * Math.sin((y - 90) / 45) + (y > 160 ? (y - 160) * .2 : 0), L = [[150, 31], [130, 34], [112, 45], [101, 62], [96, 84], ...ys.map(y => [ox(y), y]), [104 + (len > 170 ? 6 : 0), len], [120, len - 6]];
      const inn = [[120, len - 6]]; for (let y = len - 20; y > 112; y -= 13) inn.push([115 + (y > 150 ? 6 : 0) + (inn.length % 2 ? 2.6 : -1.6), y]); inn.push([112, 106], [114, 94]);
      const R = mir(L).reverse(), rin = mir(inn).reverse(), lob = (pts, cx, cy) => lobes(pts.map(([x, y]) => [f(x), f(y)]), cx, cy, 6).replace(/^M[^Q]*/, '');
      const fr = o.bangs ? 'Q116 82 121 90Q127 98 132 90Q138 98 144 90Q150 98 156 90Q162 98 168 90Q173 98 179 90Q184 82 186 94' : 'C117 80 132 72 150 60C168 72 183 80 186 94', uid = k.uid + 'oc2';
      const d = `M150 31${lob(L, 150, 100)}${smooth(inn, false)}${fr}${smooth(rin, false)}${lob(R, 150, 100)}Z`;
      let t = curls(150, 50, 50, 17, 20, k.hl); for (let y = 76; y < len - 4; y += 11) for (const x of [103, 111]) { const q = x + (y > 160 ? 5 : 0) + (y / 11 % 2) * 2; t += curls(q, y, 0, 0, 1, k.hl) + curls(300 - q, y + 4, 0, 0, 1, k.hl); }
      return (o.ombre ? `<linearGradient id="${uid}" gradientUnits="userSpaceOnUse" x1="0" y1="70" x2="0" y2="${len}"><stop offset=".2" stop-color="${k.c1}"/><stop offset="1" stop-color="${k.c2}"/></linearGradient>` : '') + mass(k, 'cf', d, o.ombre ? `url(#${uid})` : k.c1, t); },
    /* spiral ringlets hanging from a smooth middle part */
    ringlets: k => { let o = ''; for (const [x, y0, y1, w] of [[97, 100, 184, 13], [116, 112, 206, 12], [107, 94, 214, 15]]) for (const r of [0, 1]) o += ringlet(r ? 300 - x : x, y0, y1, w, k.c1); return CAP.long(k, { len: 118 }) + o; },
    /* braids, locs and twists: the parted cap they grow from */
    parted: (k, o = {}) => { const d = 'M110 104C104 70 120 46 150 44C180 46 196 70 190 104C188 92 186 86 182 82Q166 70 150 72Q134 70 118 82C114 86 112 92 110 104Z';
      let t = S('M150 44L150 72', shade(k.skin, -.12), 1.8);
      for (let i = 0; i < 9; i++) t += S(`M${114 + i * 9} ${90 - (4 - Math.abs(i - 4)) * 4}Q${116 + i * 9} ${62} ${130 + i * 5} 46`, k.hl, 1.2, { op: .55 });
      return mass(k, 'pt', d, k.c1, t); },
    none: () => '',
  };
  function buzzSides(k) {
    const d = 'M111 100C108 76 116 60 132 54L168 54C184 60 192 76 189 100C186 88 184 82 180 78Q150 70 120 78C116 82 114 88 111 100Z';
    let t = ''; for (let i = 0; i < 30; i++) t += C(114 + (i * 41) % 72, 62 + (i * 19) % 24, .8, k.dk, { s: 0, op: .55 });
    return P(d, shade(k.c1, .18), { w: 1.8 }) + clip(k.uid + 'bs', d, t);
  }

  /* ---------- back pieces: behind the head, neck and shoulders ---------- */
  const BACK = {
    /* what shows behind the neck; the length itself is drawn in front */
    long: (k, o = {}) => { const len = Math.min(o.len || 190, 190); return P(`M108 80C98 120 98 160 102 ${len}Q150 ${len + 10} 198 ${len}C202 160 202 120 192 80Z`, shade(k.c1, -.28)) + S(`M122 130L120 ${len}M136 140L135 ${len}M164 140L165 ${len}M178 130L180 ${len}`, shade(k.c1, -.5), 1.4, { op: .6 }); },
    curly: (k, o = {}) => BACK.long(k, o),
    /* hair tucked behind the ears, for low styles */
    nape: k => P('M114 76C100 84 99 108 112 126Q150 140 188 126C201 108 200 84 186 76Z', shade(k.c1, -.2)),
    strands: (k, o = {}) => { const len = Math.min(o.len || 186, 186); let t = P(`M106 90C100 130 100 160 104 ${len}L196 ${len}C200 160 200 130 194 90Z`, shade(k.c1, -.3)); for (let i = 0; i < 6; i++) t += S(`M${115 + i * 14} 130L${115 + i * 14} ${len}`, k.hl, 1.2, { op: .4 }); return t; },
    bob: k => P('M108 90C99 120 99 140 101 148Q150 156 199 148C201 140 201 120 192 90Z', shade(k.c1, -.28)),
    afro: (k, o = {}) => { const sc = o.size || 1, rx = 54 * sc, ry = 46 * sc, cy = 76 - (sc - 1) * 26;
      const g2 = o.tipped ? `<radialGradient id="${k.uid}ag" cx=".5" cy=".55" r=".6"><stop offset=".62" stop-color="${k.c1}"/><stop offset="1" stop-color="${k.c2}"/></radialGradient>` : '';
      return g2 + P(lobed(150, cy, rx, ry, 18, 6 * sc, Math.PI * .5), o.tipped ? `url(#${k.uid}ag)` : k.c1) + curls(150, cy, rx * .9, ry * .9, 60, k.hl); },
    ponyLow: k => BACK.nape(k),
    ponyHigh: k => '',
    halfup: k => '',
    lowBun: k => BACK.nape(k) + C(192, 128, 15, k.c1, { w: 2.4 }) + S('M182 124Q192 114 202 124M184 132Q194 124 204 132', k.dk, 1.5, { op: .7 }) + S('M186 118Q193 114 199 118', k.hl, 1.8, { op: .7 }),
  };
  /* ---------- extras on top or at the sides (drawn in front) ---------- */
  const ADD = {
    topBun: k => C(150, 34, 17, k.c1, { w: 2.4 }) + S('M140 30Q150 20 162 30M142 40Q152 34 160 40', k.dk, 1.6, { op: .7 }) + tie(150, 50, k.c2),
    messyBun: k => S('M136 40Q126 34 130 24M164 40Q176 36 173 25M146 24Q144 15 153 14', INK, 5) + S('M136 40Q126 34 130 24M164 40Q176 36 173 25M146 24Q144 15 153 14', k.c1, 2.6) + P(lobed(150, 34, 19, 14, 9, 4), k.c1) + S('M136 36Q142 24 154 28Q164 32 158 39Q150 43 146 36M140 42Q152 48 164 38', k.dk, 1.6, { op: .8 }) + S('M140 28Q148 22 157 25', k.hl, 2, { op: .8 }),
    halfBun: k => C(150, 33, 12.5, k.c1, { w: 2.4 }) + S('M142 30Q150 22 158 30M142 36Q150 30 158 36', k.dk, 1.5, { op: .7 }) + tie(150, 44, k.c2),
    ponyHigh: (k, o = {}) => (o.braided ? P('M172 42C194 34 212 52 211 82L196 82C196 68 188 58 172 58Z', k.c1) + S('M178 46Q198 46 204 74M178 52Q192 56 199 76', k.dk, 1.5, { op: .7 }) + braid(203.5, 80, 201, 192, 15, k.c1) + P('M196 192L192 208Q201 213 210 207L206 192Z', k.c1, { w: 1.8 }) + tie(201, 192, k.c2) : P('M172 44C190 30 210 44 213 78C217 116 210 156 196 190C196 160 197 132 192 108C189 88 184 68 172 56Z', k.c1) + S('M184 46Q202 60 204 96Q206 130 200 164M180 52Q194 72 196 104', k.dk, 1.6, { op: .7 }) + S('M192 44Q206 56 208 84', k.hl, 2.2, { op: .7 })) + tie(176, 49, k.c2),
    ponyLow: k => P('M185 122C202 122 210 146 206 174C204 192 196 206 184 214C186 196 185 180 181 164C178 148 178 134 185 122Z', k.c1) + S('M192 132Q200 156 192 196M187 136Q188 160 190 180', k.dk, 1.5, { op: .7 }) + tie(189, 124, k.c2),
    spaceBuns: k => [116, 184].map(x => C(x, 46, 15, k.c1, { w: 2.4 }) + S(`M${x - 8} 42Q${x} 34 ${x + 8} 42`, k.dk, 1.5, { op: .7 })).join(''),
    puffs: k => [104, 196].map(x => P(lobed(x, 52, 24, 22, 12, 4), k.c1) + curls(x, 52, 20, 18, 12, k.hl) + tie(x + (x < 150 ? 14 : -14), 66, k.c2)).join(''),
    highPuff: k => P(lobed(150, 34, 31, 19, 14, 4.5), k.c1) + curls(150, 34, 27, 15, 18, k.hl) + S('M128 51Q150 58 172 51', INK, 8) + S('M128 51Q150 58 172 51', k.c2, 4.6),
    bantu: k => [[118, 54], [138, 40], [162, 40], [182, 54], [150, 64]].map(([x, y]) => C(x, y, 9, k.c1, { w: 2 }) + `<path d="M${x - 4} ${y}a4 4 0 1 1 4 4" fill="none" stroke="${k.hl}" stroke-width="1.4" opacity=".7"/>`).join(''),
    crownBraid: k => { let o = ''; const pts = [[112, 88], [115, 68], [127, 52], [150, 45], [173, 52], [185, 68], [188, 88]]; for (const [a, b] of [[0, 1], [6, 5], [1, 2], [5, 4], [2, 3], [4, 3]]) o += braid(pts[a][0], pts[a][1], pts[b][0], pts[b][1], 13, k.c1, 2); return o; },
    locsUpdo: k => { let o = ''; for (const i of [-4, 4, -3, 3, -2, 2, -1, 1, 0]) o += rope(150 + i * 5, 54, 150 + i * 10.5, 22 + Math.abs(i) * 6, 7.5, k.c1, i * 1.5); return o + S('M130 52Q150 60 170 52', INK, 8) + S('M130 52Q150 60 170 52', k.c2, 4.6); },
    sidePony: k => P('M184 120C204 120 212 148 209 180C206 206 194 222 178 230C184 208 185 188 180 168C176 150 177 134 184 120Z', k.c1) + S('M192 130Q204 164 190 212M187 136Q190 164 190 190', k.dk, 1.5, { op: .7 }) + S('M198 132Q205 150 203 172', k.hl, 2, { op: .6 }) + tie(189, 122, k.c2),
    twoBraids: k => braid(108, 120, 112, 214, 13, k.c1) + braid(192, 120, 188, 214, 13, k.c1) + P('M107 216L104 228Q112 232 120 227L117 216Z', k.c1, { w: 1.8 }) + P('M183 216L180 227Q188 232 196 228L193 216Z', k.c1, { w: 1.8 }) + tie(112, 215, k.c2) + tie(188, 215, k.c2),
    sideBraid: k => braid(190, 120, 184, 216, 15, k.c1) + P('M178 217L175 230Q184 235 193 229L190 217Z', k.c1, { w: 1.8 }) + tie(184, 217, k.c2),
    pigtails: k => { const d = [[106, 70], [88, 64], [75, 82], [73, 110], [80, 138], [92, 160], [94, 140], [99, 122], [107, 104], [111, 86]]; return [0, 1].map(r => { const m = x => r ? 300 - x : x; return P(smooth(r ? mir(d) : d) + 'Z', k.c1) + S(`M${m(98)} 74Q${m(82)} 88 ${m(82)} 112Q${m(83)} 132 ${m(89)} 146M${m(103)} 78Q${m(92)} 94 ${m(91)} 118`, k.dk, 1.5, { op: .7 }) + tie(m(106), 74, k.c2); }).join(''); },
    /* locs, twists and braids on each side: they start under the cap and hang past the ears, clear of the eyes */
    locsFront: (k, o = {}) => { const len = o.len || 208; let t = ''; for (const [x0, x1, dl] of [[108, 97, -14], [114, 116, -4], [111, 106, 0]]) for (const r of [0, 1]) { const m = x => r ? 300 - x : x; t += o.kind === 'braids' ? braid(m(x0), 84, m(x1), 116, 9, k.c1, 4) + braid(m(x1), 114, m(x1 + (x1 > 110 ? 3 : 4)), len + dl, 9, k.c1) + E(m(x1 + (x1 > 110 ? 3 : 4)), len + dl + 2, 5, 4, k.c2, { w: 1.6 }) : rope(m(x0), 80, m(x1 + 3), len + dl, 8, k.c1, r ? 5 : -5); } return t; },
    twistsShort: k => { let t = ''; for (const [x0, y0, x1, y1] of [[112, 84, 98, 126], [114, 86, 106, 134], [116, 78, 112, 118]]) for (const r of [0, 1]) { const m = x => r ? 300 - x : x; t += rope(m(x0), y0, m(x1), y1, 8, k.c1, r ? 4 : -4); } return t; },
  };

  /* ---------- the styles (same ids as the current creator) ---------- */
  const add = (id, name, def, parts) => { HAIRS[id] = Object.assign({ name, c1: def[0], c2: def[1] || '#ead7a6' }, parts); };
  const kOf = cfg => { const H = HAIRS[cfg.hair.id] || HAIRS['textured-crop'], c1 = cfg.hair.c1 || H.c1; return { c1, c2: cfg.hair.c2 || H.c2, dk: shade(c1, -.32), hl: shade(c1, lum(c1) > .5 ? -.14 : .32), uid: cfg._uid + 'h', skin: cfg.skin }; };
  const F = (cap, o, adds) => cfg => { const k = kOf(cfg); return (CAP[cap] ? CAP[cap](k, o || {}) : '') + (adds || []).map(a => ADD[a](k, o)).join(''); };
  /* the same, with the hanging pieces drawn first so the cap covers where they start */
  const U = (cap, o, adds, over) => cfg => { const k = kOf(cfg); return adds.map(a => ADD[a](k, o || {})).join('') + CAP[cap](k, o || {}) + (over || []).map(a => ADD[a](k, o || {})).join(''); };
  const B = (back, o) => cfg => BACK[back](kOf(cfg), o || {});
  const BB = (...fns) => cfg => fns.map(fn => fn(cfg)).join('');
  const BRN = '#4d2f20', DRK = '#2e1d14', BLK = '#141010', LBR = '#86643f', BLD = '#d2b073';
  add('short-crop', 'Short crop', [DRK], { front: F('short') });
  add('side-part', 'Side part', [BRN], { front: F('sidepart') });
  add('quiff', 'Quiff', [LBR], { front: F('quiff') });
  add('textured-crop', 'Textured crop', ['#86643f', '#ead7a6'], { front: F('crop', { tips: true }), two: 'Tips' });
  add('messy', 'Messy', [BRN], { front: F('messy') });
  add('spiky', 'Spiky', [LBR], { front: F('spiky') });
  add('spiky-tips', 'Frosted spikes', ['#5c4229', '#ead7a6'], { front: F('spiky', { tips: true }), two: 'Tips' });
  add('crest', 'Soft crest', [DRK], { front: F('crest') });
  add('undercut', 'Swept undercut', [BRN], { front: F('undercut') });
  add('slicked-back', 'Slicked back', [BLK], { front: F('slick') });
  add('curtains', 'Curtains', ['#5c4229'], { front: F('curtains') });
  add('pixie', 'Pixie', [BRN], { front: F('pixie') });
  add('pixie-streak', 'Streaked pixie', [BLK, '#7b5cff'], { front: F('pixie', { streak: true }), two: 'Streak' });
  add('mop-top', 'Mop top', [LBR], { front: F('mop') });
  add('swept-fringe', 'Swept fringe', [DRK], { front: F('swept') });
  add('buzz-cut', 'Buzz cut', [DRK], { front: F('buzz') });
  add('skin-fade', 'Fade', [BLK], { front: F('fade') });
  add('line-buzz', 'Buzz with line', [BLK], { front: F('buzz', { line: true }) });
  add('bald', 'Bald', ['#000000'], { front: () => '' });
  add('bald-shine', 'Bald with shine', ['#000000'], { front: () => E(136, 66, 14, 7, '#ffffff', { s: 0, op: .35 }) + E(130, 70, 5, 3, '#ffffff', { s: 0, op: .5 }) });
  add('waves', 'Messy waves', [BRN], { front: F('waves') });
  add('long-straight', 'Long straight', ['#5c4229'], { front: F('long'), back: B('long'), drape: true });
  add('long-side-part', 'Long side part', [BRN], { front: F('long', { side: true }), back: B('long'), drape: true });
  add('long-bangs', 'Long with bangs', [BLK], { front: F('long', { bangs: true }), back: B('long'), drape: true });
  add('long-wavy', 'Long wavy', ['#8d5a34'], { front: F('long', { side: true, wavy: true }), back: B('long'), drape: true });
  add('long-ombre', 'Long ombre', [DRK, BLD], { front: F('long', { ombre: true }), back: B('long'), two: 'Ends', drape: true });
  add('long-streaks', 'Long with streaks', [BLK, '#ff6fb1'], { front: F('long', { side: true, streaks: true }), back: B('long'), two: 'Streaks', drape: true });
  add('half-up', 'Half up', [LBR], { front: F('long', {}, ['halfBun']), back: B('long'), drape: true });
  add('bob', 'Bob', [BLK], { front: F('long', { len: 148 }), back: B('bob') });
  add('bob-bangs', 'Bob with bangs', [BRN], { front: F('long', { len: 148, bangs: true }), back: B('bob') });
  add('lob-wavy', 'Wavy lob', ['#8d5a34'], { front: F('long', { side: true, wavy: true, len: 184 }), back: B('long'), drape: true });
  add('shoulder-straight', 'Shoulder length', [DRK], { front: F('long', { len: 178 }), back: B('long', { len: 178 }), drape: true });
  add('wolf-cut', 'Layered wolf cut', [BRN], { front: F('wolf'), back: B('long', { len: 176 }), drape: true });
  add('curly-top', 'Curly top', [DRK], { front: F('curlytop') });
  add('curly-crop', 'Curly crop', [BRN], { front: F('curlycap') });
  add('coily-short', 'Short coils', [BLK], { front: F('coily') });
  add('afro-medium', 'Afro', [BLK], { front: F('afro'), back: B('afro') });
  add('afro-large', 'Big afro', [BLK], { front: F('afro'), back: B('afro', { size: 1.25 }) });
  add('afro-tipped', 'Tipped afro', [BLK, '#d2b073'], { front: F('afro'), back: B('afro', { tipped: true }), two: 'Tips' });
  add('afro-puffs', 'Afro puffs', [BLK], { front: F('pulled', { part: true }, ['puffs']) });
  add('high-puff', 'High puff', [BLK], { front: F('pulled', {}, ['highPuff']) });
  add('high-top', 'High top', [BLK], { front: F('hightop') });
  add('curly-medium', 'Shoulder curls', [BRN], { front: F('curlyfront', { len: 172 }), back: B('curly'), drape: true });
  add('curly-long', 'Long curls', [DRK], { front: F('curlyfront', { len: 214 }), back: B('curly'), drape: true });
  add('curly-bangs', 'Curly bangs', [BRN], { front: F('curlyfront', { len: 192, bangs: true }), back: B('curly'), drape: true });
  add('curly-ombre', 'Ombre curls', [DRK, BLD], { front: F('curlyfront', { len: 206, ombre: true }), back: B('curly'), two: 'Ends', drape: true });
  add('ringlets', 'Ringlets', ['#8d5a34'], { front: F('ringlets'), back: B('curly'), drape: true });
  add('twists-short', 'Short twists', [BLK], { front: U('parted', {}, ['twistsShort']) });
  add('box-braids', 'Box braids', [BLK, '#c6a15a'], { front: U('parted', { kind: 'braids', len: 212 }, ['locsFront']), back: B('strands'), two: 'Beads', drape: true });
  add('braided-ponytail', 'Braided ponytail', [DRK], { front: U('pulled', { braided: true }, ['ponyHigh']), drape: true });
  add('cornrows', 'Cornrows', [BLK], { front: F('cornrows') });
  add('cornrow-braids', 'Cornrow braids', [BLK, '#c6a15a'], { front: U('cornrows', { kind: 'braids', len: 196 }, ['locsFront']), back: B('strands'), two: 'Beads', drape: true });
  add('two-braids', 'Two braids', [BRN], { front: F('pulled', { part: true }, ['twoBraids']), back: B('nape'), drape: true });
  add('side-braid', 'Side braid', [LBR], { front: F('pulled', {}, ['sideBraid']), back: B('nape'), drape: true });
  add('crown-braid', 'Crown braid', [BLD], { front: F('pulled', {}, ['crownBraid']) });
  add('locs-short', 'Short locs', [BLK], { front: U('parted', { len: 152 }, ['locsFront']), back: B('strands', { len: 150 }) });
  add('locs-long', 'Long locs', [BLK], { front: U('parted', { len: 214 }, ['locsFront']), back: B('strands'), drape: true });
  add('twists-long', 'Long twists', [DRK], { front: U('parted', { len: 200 }, ['locsFront']), back: B('strands'), drape: true });
  add('locs-updo', 'Locs updo', [BLK], { front: U('pulled', {}, ['locsUpdo']) });
  add('bantu-knots', 'Bantu knots', [BLK], { front: F('cornrows', {}, ['bantu']) });
  add('ponytail-high', 'High ponytail', [DRK], { front: U('pulled', {}, ['ponyHigh']), drape: true });
  add('ponytail-low', 'Low ponytail', [BRN], { front: F('pulled', { part: true }, ['ponyLow']), back: B('nape'), drape: true });
  add('ponytail-side', 'Side ponytail', [LBR], { front: F('pulled', {}, ['sidePony']), back: B('nape'), drape: true });
  add('top-bun', 'Top bun', [DRK], { front: F('pulled', {}, ['topBun']) });
  add('messy-bun', 'Messy bun', [LBR], { front: F('pulled', {}, ['messyBun']) });
  add('space-buns', 'Space buns', [BRN], { front: F('pulled', { part: true }, ['spaceBuns']) });
  add('low-bun', 'Low bun', [BLK], { front: F('pulled', { part: true }), back: B('lowBun') });
  add('pigtails', 'Pigtails', [BRN], { front: U('pulled', { part: true }, ['pigtails']) });
  /* the order the creator lists them in: short styles first, then long, curly, braids and updos */
})();
