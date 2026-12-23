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
  /* a braid along a line: overlapping slanted links */
  function braid(x0, y0, x1, y1, w, col, n) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux, cnt = n || Math.max(2, Math.round(L / (w * 1.25)));
    const base = Math.atan2(dy, dx) * 180 / Math.PI - 90, seg = L / cnt;
    /* a dark core along the braid, then woven links leaning left and right */
    let o = S(`M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`, shade(col, -.45), w * .7);
    for (let i = 0; i < cnt; i++) {
      for (const side of [-1, 1]) {
        const t = (i + (side > 0 ? .25 : .75)) / cnt, cx = x0 + dx * t + nx * side * w * .2, cy = y0 + dy * t + ny * side * w * .2;
        o += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(w * .34)}" ry="${f(seg * .62)}" transform="rotate(${f(base + side * 34)} ${f(cx)} ${f(cy)})" fill="${col}" stroke="${INK}" stroke-width="1.3"/>`;
      }
    }
    return o;
  }
  /* a loc or twist: a rope with diagonal lines */
  function rope(x0, y0, x1, y1, w, col, twist) {
    const d = `M${f(x0)} ${f(y0)}Q${f((x0 + x1) / 2 + (twist || 0))} ${f((y0 + y1) / 2)} ${f(x1)} ${f(y1)}`;
    let o = S(d, INK, w + 3) + S(d, col, w);
    const L = Math.hypot(x1 - x0, y1 - y0), n = Math.round(L / 7);
    for (let i = 1; i < n; i++) { const t = i / n, x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2 + (twist || 0)) + t * t * x1, y = y0 + (y1 - y0) * t; o += S(`M${f(x - w * .4)} ${f(y - 2)}L${f(x + w * .4)} ${f(y + 2)}`, shade(col, -.35), 1.1, { op: .8 }); }
    return o;
  }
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
    pixie: (k, o = {}) => mass(k, 'px', 'M110 100C104 70 118 44 150 42C182 44 196 70 190 100C188 90 186 84 182 80Q170 70 150 72Q132 76 122 90Q118 96 114 104Z', k.c1, S('M118 92Q130 76 150 72Q168 70 182 80M124 84Q136 66 160 62M130 50Q150 44 170 52', k.dk, 1.5, { op: .6 }) + (o.streak ? S('M126 86Q138 70 158 66', k.c2, 4, { op: .95 }) : '') + S('M136 50Q152 44 168 50', k.hl, 2.2, { op: .7 })),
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
    /* cornrows: tight rows running back from the hairline */
    cornrows: k => { const d = 'M111 98C108 70 122 48 150 47C178 48 192 70 189 98C186 86 184 80 180 76Q150 66 120 76C116 80 114 86 111 98Z';
      let t = ''; for (let i = 0; i < 6; i++) { const x = 122 + i * 11.2; t += braid(x, 76, 150 + (x - 150) * .5, 44, 7, k.c1, 6); }
      return P(d, shade(k.skin, -.2), { w: 2 }) + clip(k.uid + 'cw', d, t) + P(d, 'none', { w: 2 }); },
    /* hair pulled back (for buns and ponytails): smooth with a soft hairline */
    pulled: (k, o = {}) => mass(k, 'pl', 'M110 98C106 72 118 50 146 46C170 44 190 58 190 86C190 92 189 96 188 98C186 88 182 80 176 76Q150 66 124 76C118 80 114 88 110 98Z', k.c1, S('M120 80Q140 60 176 66M126 70Q148 54 180 74', k.dk, 1.5, { op: .6 }) + S('M132 54Q150 48 168 54', k.hl, 2.2, { op: .8 }) + (o.part ? S('M150 50L150 72', shade(k.c1, -.45), 1.8) : '')),
    /* long hair on top: framing the face down past the cheeks, with a part or bangs */
    long: (k, o = {}) => {
      const fringe = o.bangs ? 'L182 88Q182 94 178 94Q150 98 122 94Q118 94 118 88' : o.side ? 'Q176 70 160 64Q130 62 118 92' : 'Q166 70 150 60Q134 70 118 88';
      const len = o.len || 142;
      let d = `M104 ${len}C96 84 110 44 150 42C190 44 204 84 196 ${len}L189 ${len}C188 112 186 96 182 88${fringe}C114 96 112 112 111 ${len}Z`;
      if (o.wavy) d = `M104 ${len}C96 84 110 44 150 42C190 44 204 84 196 ${len}Q194 ${len - 8} 190 ${len - 6}Q192 ${len - 18} 188 ${len - 22}C188 112 186 96 182 88${fringe}C114 96 112 112 112 ${len - 22}Q108 ${len - 18} 110 ${len - 6}Q106 ${len - 8} 104 ${len}Z`;
      const fill = o.ombre ? `url(#${k.uid}om)` : k.c1;
      return (o.ombre ? grad(k.uid + 'om', k.c1, k.c2) : '') + mass(k, 'lg', d, fill,
        S(o.bangs ? 'M130 52Q140 70 136 94M150 50L150 96M170 52Q160 70 164 94' : o.side ? 'M160 64Q140 58 122 70M168 66Q182 80 186 120M126 70Q116 90 116 130' : 'M150 60Q136 52 122 62M150 60Q164 52 178 62M124 70Q114 96 114 134M176 70Q186 96 186 134', k.dk, 1.6, { op: .6 }) +
        (o.streaks ? S('M140 46Q124 70 118 130M174 52Q186 80 188 130', k.c2, 4.5, { op: .95 }) : '') + S('M128 48Q146 40 166 46', k.hl, 2.4, { op: .8 }));
    },
    /* wolf cut: shaggy layers with a choppy fringe */
    wolf: k => mass(k, 'wf', poly([[104, 150], [100, 120], [104, 96], [100, 74], [110, 54], [122, 42], [140, 34], [160, 34], [178, 40], [192, 54], [200, 74], [196, 96], [200, 120], [196, 150], [188, 138], [190, 118], [184, 100], [182, 88], [176, 94], [170, 84], [162, 94], [154, 84], [146, 94], [138, 84], [130, 94], [124, 86], [118, 98], [116, 118], [112, 138]]), k.c1,
      S('M150 40L148 90M132 46L126 90M168 46L174 90M114 60L108 130M186 60L192 130', k.dk, 1.5, { op: .6 }) + S('M132 44Q150 36 168 44', k.hl, 2.2, { op: .7 })),
    /* curly fringe over the forehead, used by the longer curly styles */
    curlyfront: (k, o = {}) => mass(k, 'cf', lobes([[106, 140], [98, 110], [100, 80], [108, 56], [124, 40], [150, 32], [176, 40], [192, 56], [200, 80], [202, 110], [194, 140]], 150, 86, 7) +
      (o.bangs ? 'Q188 112 186 96Q180 98 176 92Q168 98 160 92Q152 98 144 92Q136 98 128 92Q120 98 114 96Q112 112 106 140Z' : 'Q188 112 186 92Q172 70 150 66Q128 70 114 92Q112 112 106 140Z'), k.c1, curls(150, 80, 48, 56, 44, k.hl)),
    /* braids, locs and twists: the parted cap they grow from */
    parted: (k, o = {}) => { const d = 'M110 104C104 70 120 46 150 44C180 46 196 70 190 104C188 92 186 86 182 82Q166 70 150 72Q134 70 118 82C114 86 112 92 110 104Z';
      let t = S('M150 46L150 72M130 50L128 76M170 50L172 76', shade(k.skin, -.15), 1.6);
      for (let i = 0; i < 9; i++) t += S(`M${114 + i * 9} ${82 - Math.abs(i - 4) * 2}Q${116 + i * 9} ${62} ${130 + i * 5} 46`, k.dk, 1.2, { op: .5 });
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
    long: (k, o = {}) => { const len = o.len || 240, d = o.wavy ? `M106 96C94 140 92 190 98 ${len - 10}Q104 ${len + 8} 116 ${len}Q128 ${len + 10} 140 ${len + 2}Q150 ${len + 12} 160 ${len + 2}Q172 ${len + 10} 184 ${len}Q196 ${len + 8} 202 ${len - 10}C208 190 206 140 194 96Z` : `M108 96C100 140 98 200 104 ${len}Q150 ${len + 12} 196 ${len}C202 200 200 140 192 96Z`;
      return (o.ombre ? grad(k.uid + 'ob', k.c1, k.c2) : '') + P(d, o.ombre ? `url(#${k.uid}ob)` : shade(k.c1, -.08)) + S(`M116 150Q112 ${len - 50} 118 ${len - 6}M184 150Q188 ${len - 50} 182 ${len - 6}`, k.dk, 1.6, { op: .6 }) + (o.streaks ? S(`M124 150Q120 ${len - 50} 126 ${len - 4}`, k.c2, 4, { op: .9 }) : ''); },
    curly: (k, o = {}) => { const len = o.len || 220, d = lobes([[104, 96], [94, 130], [90, 166], [94, len - 30], [104, len - 6], [124, len + 6], [150, len + 10], [176, len + 6], [196, len - 6], [206, len - 30], [210, 166], [206, 130], [196, 96]], 150, 160, 8) + 'Z';
      return (o.ombre ? grad(k.uid + 'oc', k.c1, k.c2) : '') + P(d, o.ombre ? `url(#${k.uid}oc)` : shade(k.c1, -.06)) + curls(150, (96 + len) / 2 + 10, 52, (len - 96) / 2, 40, k.hl, 3); },
    ringlets: (k, o = {}) => { let t = ''; for (let i = 0; i < 9; i++) { const x = 100 + i * 12.5, len = 200 + (i % 3) * 14; t += S(`M${x} 100Q${x - 8} ${(100 + len) / 2 - 30} ${x + 4} ${(100 + len) / 2}Q${x + 12} ${(100 + len) / 2 + 30} ${x} ${len}`, INK, 12) + S(`M${x} 100Q${x - 8} ${(100 + len) / 2 - 30} ${x + 4} ${(100 + len) / 2}Q${x + 12} ${(100 + len) / 2 + 30} ${x} ${len}`, i % 2 ? k.c1 : shade(k.c1, .1), 9); } return t; },
    strands: (k, o = {}) => { const len = o.len || 236; let t = P(`M106 96C98 140 98 200 104 ${len - 20}L196 ${len - 20}C202 200 202 140 194 96Z`, shade(k.c1, -.2));
      for (let i = 0; i < 9; i++) { const x = 104 + i * 11.5, l = len - (i % 2) * 8; t += o.kind === 'braids' ? braid(x, 104, x + (i - 4) * .8, l, 9, k.c1) + tie(x + (i - 4) * .8, l + 3, k.c2) : rope(x, 104, x + (i - 4), l, 8, k.c1, (i % 2 ? 3 : -3)); }
      return t; },
    bob: (k, o = {}) => P(`M104 100C96 130 98 ${o.len || 150} 104 ${(o.len || 150) + 4}L196 ${(o.len || 150) + 4}C202 ${o.len || 150} 204 130 196 100Z`, shade(k.c1, -.1)),
    afro: (k, o = {}) => { const sc = o.size || 1, rx = 54 * sc, ry = 46 * sc, cy = 76 - (sc - 1) * 26;
      const g2 = o.tipped ? `<radialGradient id="${k.uid}ag" cx=".5" cy=".55" r=".6"><stop offset=".62" stop-color="${k.c1}"/><stop offset="1" stop-color="${k.c2}"/></radialGradient>` : '';
      return g2 + P(lobed(150, cy, rx, ry, 18, 6 * sc, Math.PI * .5), o.tipped ? `url(#${k.uid}ag)` : k.c1) + curls(150, cy, rx * .9, ry * .9, 60, k.hl); },
    ponyLow: k => P('M170 118C190 120 200 150 198 190C196 214 188 232 180 240C184 214 184 190 178 168C174 150 170 136 166 128Z', k.c1) + tie(170, 124, k.c2) + S('M186 150Q192 190 184 228', k.dk, 1.5, { op: .6 }),
    ponyHigh: (k, o = {}) => (o.braided ? braid(186, 74, 200, 196, 13, k.c1) : P('M178 64C200 60 214 84 210 120C208 150 196 176 186 196C192 168 194 140 188 116C186 98 182 82 172 74Z', k.c1) + S('M196 92Q204 124 194 172', k.dk, 1.6, { op: .6 })) + tie(180, 70, k.c2),
    halfup: k => C(150, 46, 12, k.c1, { w: 2.2 }) + S('M142 42Q150 38 158 44', k.hl, 2, { op: .7 }),
    lowBun: k => C(186, 122, 14, k.c1, { w: 2.2 }) + S('M178 118Q186 112 194 120', k.hl, 1.8, { op: .7 }),
  };
  /* ---------- extras on top or at the sides (drawn in front) ---------- */
  const ADD = {
    topBun: k => C(150, 34, 17, k.c1, { w: 2.4 }) + S('M140 30Q150 20 162 30M142 40Q152 34 160 40', k.dk, 1.6, { op: .7 }) + tie(150, 50, k.c2),
    messyBun: k => P(lobed(150, 32, 20, 16, 9, 4), k.c1) + S('M138 24L132 14M162 22L170 14M150 18L152 8', k.c1, 3) + S('M138 24L132 14M162 22L170 14M150 18L152 8', INK, 1, { op: .5 }) + curls(150, 32, 16, 12, 6, k.hl),
    spaceBuns: k => [116, 184].map(x => C(x, 46, 15, k.c1, { w: 2.4 }) + S(`M${x - 8} 42Q${x} 34 ${x + 8} 42`, k.dk, 1.5, { op: .7 })).join(''),
    puffs: k => [104, 196].map(x => P(lobed(x, 52, 24, 22, 12, 4), k.c1) + curls(x, 52, 20, 18, 12, k.hl) + tie(x + (x < 150 ? 14 : -14), 66, k.c2)).join(''),
    highPuff: k => P(lobed(150, 26, 30, 24, 14, 4.5), k.c1) + curls(150, 26, 26, 20, 18, k.hl) + S('M126 46Q150 54 174 46', k.c2, 5),
    bantu: k => [[118, 54], [138, 40], [162, 40], [182, 54], [150, 64]].map(([x, y]) => C(x, y, 9, k.c1, { w: 2 }) + `<path d="M${x - 4} ${y}a4 4 0 1 1 4 4" fill="none" stroke="${k.hl}" stroke-width="1.4" opacity=".7"/>`).join(''),
    crownBraid: k => { let o = ''; const pts = [[112, 84], [116, 62], [128, 46], [150, 38], [172, 46], [184, 62], [188, 84]]; for (let i = 1; i < pts.length; i++) o += braid(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], 12, k.c1, 2); return o; },
    locsUpdo: k => { let o = ''; for (let i = 0; i < 7; i++) o += rope(128 + i * 7, 60, 140 + i * 3, 18 + (i % 2) * 6, 7, k.c1, i % 2 ? 4 : -4); return o + tie(150, 54, k.c2); },
    sidePony: k => P('M178 104C196 112 204 150 200 190C198 214 192 232 184 240C186 210 186 186 182 166C180 146 176 128 170 116Z', k.c1) + tie(178, 108, k.c2) + S('M190 140Q196 180 188 226', k.dk, 1.5, { op: .6 }),
    twoBraids: k => braid(112, 112, 106, 236, 13, k.c1) + braid(188, 112, 194, 236, 13, k.c1) + tie(106, 240, k.c2) + tie(194, 240, k.c2),
    sideBraid: k => braid(186, 108, 196, 236, 14, k.c1) + tie(196, 240, k.c2),
    pigtails: k => [[-1, 100], [1, 200]].map(([s, x]) => P(`M${x - s * 6} 92C${x + s * 20} 96 ${x + s * 26} 130 ${x + s * 18} 168C${x + s * 14} 150 ${x + s * 8} 130 ${x - s * 2} 112Z`, k.c1) + tie(x - s * 2, 98, k.c2)).join(''),
    locsFront: k => [[112, 96, 106, 150], [120, 92, 116, 140], [180, 92, 184, 140], [188, 96, 194, 150]].map(([a, b, c, d]) => rope(a, b, c, d, 7, k.c1, 2)).join(''),
    braidFront: k => braid(114, 96, 108, 160, 10, k.c1) + braid(186, 96, 192, 160, 10, k.c1),
  };

  /* ---------- the styles (same ids as the current creator) ---------- */
  const add = (id, name, def, parts) => { HAIRS[id] = Object.assign({ name, c1: def[0], c2: def[1] || '#ead7a6' }, parts); };
  const kOf = cfg => { const H = HAIRS[cfg.hair.id] || HAIRS['textured-crop'], c1 = cfg.hair.c1 || H.c1; return { c1, c2: cfg.hair.c2 || H.c2, dk: shade(c1, -.32), hl: shade(c1, lum(c1) > .5 ? -.14 : .32), uid: cfg._uid + 'h', skin: cfg.skin }; };
  const F = (cap, o, adds) => cfg => { const k = kOf(cfg); return (CAP[cap] ? CAP[cap](k, o || {}) : '') + (adds || []).map(a => ADD[a](k)).join(''); };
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
  add('long-straight', 'Long straight', ['#5c4229'], { front: F('long'), back: B('long') });
  add('long-side-part', 'Long side part', [BRN], { front: F('long', { side: true }), back: B('long') });
  add('long-bangs', 'Long with bangs', [BLK], { front: F('long', { bangs: true }), back: B('long') });
  add('long-wavy', 'Long wavy', ['#8d5a34'], { front: F('long', { side: true, wavy: true }), back: B('long', { wavy: true }) });
  add('long-ombre', 'Long ombre', [DRK, BLD], { front: F('long', { ombre: true }), back: B('long', { ombre: true }), two: 'Ends' });
  add('long-streaks', 'Long with streaks', [BLK, '#ff6fb1'], { front: F('long', { side: true, streaks: true }), back: B('long', { streaks: true }), two: 'Streaks' });
  add('half-up', 'Half up', [LBR], { front: F('long'), back: BB(B('long'), B('halfup')) });
  add('bob', 'Bob', [BLK], { front: F('long', { len: 140 }), back: B('bob') });
  add('bob-bangs', 'Bob with bangs', [BRN], { front: F('long', { len: 140, bangs: true }), back: B('bob') });
  add('lob-wavy', 'Wavy lob', ['#8d5a34'], { front: F('long', { side: true, wavy: true, len: 150 }), back: B('long', { wavy: true, len: 176 }) });
  add('shoulder-straight', 'Shoulder length', [DRK], { front: F('long', { len: 146 }), back: B('long', { len: 180 }) });
  add('wolf-cut', 'Layered wolf cut', [BRN], { front: F('wolf'), back: B('long', { len: 176, wavy: true }) });
  add('curly-top', 'Curly top', [DRK], { front: F('curlytop') });
  add('curly-crop', 'Curly crop', [BRN], { front: F('curlycap') });
  add('coily-short', 'Short coils', [BLK], { front: F('coily') });
  add('afro-medium', 'Afro', [BLK], { front: F('afro'), back: B('afro') });
  add('afro-large', 'Big afro', [BLK], { front: F('afro'), back: B('afro', { size: 1.25 }) });
  add('afro-tipped', 'Tipped afro', [BLK, '#d2b073'], { front: F('afro'), back: B('afro', { tipped: true }), two: 'Tips' });
  add('afro-puffs', 'Afro puffs', [BLK], { front: F('pulled', { part: true }, ['puffs']) });
  add('high-puff', 'High puff', [BLK], { front: F('pulled', {}, ['highPuff']) });
  add('high-top', 'High top', [BLK], { front: F('hightop') });
  add('curly-medium', 'Shoulder curls', [BRN], { front: F('curlyfront'), back: B('curly', { len: 196 }) });
  add('curly-long', 'Long curls', [DRK], { front: F('curlyfront'), back: B('curly', { len: 240 }) });
  add('curly-bangs', 'Curly bangs', [BRN], { front: F('curlyfront', { bangs: true }), back: B('curly', { len: 210 }) });
  add('curly-ombre', 'Ombre curls', [DRK, BLD], { front: F('curlyfront'), back: B('curly', { len: 226, ombre: true }), two: 'Ends' });
  add('ringlets', 'Ringlets', ['#8d5a34'], { front: F('curlyfront'), back: B('ringlets') });
  add('twists-short', 'Short twists', [BLK], { front: F('parted', {}, ['locsFront']) });
  add('box-braids', 'Box braids', [BLK, '#c6a15a'], { front: F('parted', {}, ['braidFront']), back: B('strands', { kind: 'braids' }), two: 'Beads' });
  add('braided-ponytail', 'Braided ponytail', [DRK], { front: F('pulled'), back: B('ponyHigh', { braided: true }) });
  add('cornrows', 'Cornrows', [BLK], { front: F('cornrows') });
  add('cornrow-braids', 'Cornrow braids', [BLK, '#c6a15a'], { front: F('cornrows'), back: B('strands', { kind: 'braids', len: 216 }), two: 'Beads' });
  add('two-braids', 'Two braids', [BRN], { front: F('pulled', { part: true }, ['twoBraids']) });
  add('side-braid', 'Side braid', [LBR], { front: F('pulled', {}, ['sideBraid']) });
  add('crown-braid', 'Crown braid', [BLD], { front: F('pulled', {}, ['crownBraid']) });
  add('locs-short', 'Short locs', [BLK], { front: F('parted', {}, ['locsFront']), back: B('strands', { len: 170 }) });
  add('locs-long', 'Long locs', [BLK], { front: F('parted', {}, ['locsFront']), back: B('strands', { len: 240 }) });
  add('twists-long', 'Long twists', [DRK], { front: F('parted', {}, ['locsFront']), back: B('strands', { len: 226 }) });
  add('locs-updo', 'Locs updo', [BLK], { front: F('pulled', {}, ['locsUpdo']) });
  add('bantu-knots', 'Bantu knots', [BLK], { front: F('cornrows', {}, ['bantu']) });
  add('ponytail-high', 'High ponytail', [DRK], { front: F('pulled'), back: B('ponyHigh') });
  add('ponytail-low', 'Low ponytail', [BRN], { front: F('pulled', { part: true }), back: B('ponyLow') });
  add('ponytail-side', 'Side ponytail', [LBR], { front: F('pulled', {}, ['sidePony']) });
  add('top-bun', 'Top bun', [DRK], { front: F('pulled', {}, ['topBun']) });
  add('messy-bun', 'Messy bun', [LBR], { front: F('pulled', {}, ['messyBun']) });
  add('space-buns', 'Space buns', [BRN], { front: F('pulled', { part: true }, ['spaceBuns']) });
  add('low-bun', 'Low bun', [BLK], { front: F('pulled', { part: true }), back: B('lowBun') });
  add('pigtails', 'Pigtails', [BRN], { front: F('pulled', { part: true }, ['pigtails']) });
  /* the order the creator lists them in: short styles first, then long, curly, braids and updos */
})();
