/* ==========================================================================
   Avatar Studio, new style: hats, headphones and headwear (the same ids as
   the current creator). Head coordinates: head oval y 50 to 153, x 110 to
   190, ears at y 104. A hat with `cut` hides the hair above that line (the
   hair under the hat); headphones, headbands and crowns leave the hair alone.
   ========================================================================== */
(function () {
  const A = typeof module !== 'undefined' ? require('./av2.js') : window.AV2;
  const { P, S, E, C, f, shade, lum, lobes, star, INK } = A._k;
  const HATS = A.HATS;

  /* ---------- shared shapes ---------- */
  /* the crown of a cap or beanie: over the head from the top (y0) to the rim (yb), a little wider than the head */
  const dome = (y0, yb, ex = 4) => `M${110 - ex} ${yb}C${104 - ex} ${y0 + 22} ${122 - ex} ${y0} 150 ${y0}C${178 + ex} ${y0} ${196 + ex} ${y0 + 22} ${190 + ex} ${yb}Q150 ${yb - 9} ${110 - ex} ${yb}Z`;
  /* a cap brim seen from the front: a curved band below the rim */
  const brim = (yb, w, dp, col) => P(`M${150 - w} ${yb - 2}Q150 ${yb - 10} ${150 + w} ${yb - 2}Q${150 + w + 6} ${yb + dp * .6} ${150 + w - 4} ${yb + dp * .8}Q150 ${yb + dp + 2} ${150 - w + 4} ${yb + dp * .8}Q${150 - w - 6} ${yb + dp * .6} ${150 - w} ${yb - 2}Z`, col) + S(`M${150 - w + 6} ${yb + dp * .55}Q150 ${yb + dp - 2} ${150 + w - 6} ${yb + dp * .55}`, shade(col, -.3), 1.4, { op: .7 });
  /* a wide brim (a flat ring seen at an angle) */
  const ring = (y, rx, ry, col) => E(150, y, rx, ry, col, { w: 2.4 }) + E(150, y - 1, rx - 8, ry - 5, shade(col, -.18), { s: 0, op: .5 });
  /* panel seams and a button on top of a cap */
  const seams = (y0, yb, col) => S(`M150 ${y0 + 1}L150 ${yb - 8}M150 ${y0 + 1}Q130 ${y0 + 10} 124 ${yb - 4}M150 ${y0 + 1}Q170 ${y0 + 10} 176 ${yb - 4}`, shade(col, -.25), 1.3, { op: .7 }) + C(150, y0 + 2, 3.2, shade(col, -.1), { w: 1.4 });
  const sheen = (y0, col) => S(`M128 ${y0 + 14}Q140 ${y0 + 6} 154 ${y0 + 6}`, shade(col, .4), 3, { op: .6 });
  const knit = (y0, yb, col) => { let o = ''; for (let x = 116; x <= 184; x += 8) o += S(`M${x} ${yb - 4}Q${x + (150 - x) * .25} ${(y0 + yb) / 2} ${150 + (x - 150) * .35} ${y0 + 8}`, shade(col, -.22), 1.2, { op: .6 }); return o; };
  const cuff = (y, h, col, rib = true) => { let o = P(`M106 ${y}Q150 ${y - 8} 194 ${y}L195 ${y + h}Q150 ${y + h - 8} 105 ${y + h}Z`, col); if (rib) for (let x = 112; x <= 188; x += 7) o += S(`M${x} ${y + 2 - Math.abs(150 - x) * -.0}L${x} ${y + h - 2}`, shade(col, -.2), 1.1, { op: .6 }); return o; };
  const pom = (x, y, r, col) => { let o = P(lobes(Array.from({ length: 13 }, (_, i) => [f(x + Math.cos(i / 12 * Math.PI * 2) * r), f(y + Math.sin(i / 12 * Math.PI * 2) * r)]), x, y, 3) + 'Z', col); for (let i = 0; i < 8; i++) o += S(`M${f(x + Math.cos(i) * r * .5)} ${f(y + Math.sin(i) * r * .5)}l${f(Math.cos(i) * 3)} ${f(Math.sin(i) * 3)}`, shade(col, -.2), 1.2); return o; };
  const cup = (x, col, rim, r = 14) => E(x, 104, r * .72, r * 1.08, col, { w: 2.2 }) + E(x + (x < 150 ? 3 : -3), 104, r * .4, r * .7, rim, { s: 0, op: .9 });
  const band = (col, w = 7, y = 40) => S(`M108 100C102 ${y + 30} 122 ${y} 150 ${y}C178 ${y} 198 ${y + 30} 192 100`, INK, w + 3) + S(`M108 100C102 ${y + 30} 122 ${y} 150 ${y}C178 ${y} 198 ${y + 30} 192 100`, col, w);
  const crownSpikes = (pts, col) => P('M112 74' + pts.map(([x, y]) => `L${x} ${y}`).join('') + 'L188 74Q150 82 112 74Z', col);
  const jewel = (x, y, r, col) => P(`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`, col, { w: 1.4 }) + C(x - r * .3, y - r * .3, r * .25, '#fff', { s: 0, op: .8 });
  const helmCut = 200;

  const H = (id, name, c1, c2, cut, front, back, extra) => { HATS[id] = Object.assign({ name, c1, c2: c2 || '#f4f5f7', cut, front, back }, extra || {}); };
  const PB = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k}) translate(-12 -12)"><rect width="24" height="24" rx="6" fill="#c6ff3d" stroke="#0a0c12" stroke-width="2.4"/><path d="M7 7h10v4h-4v2h4v4H7v-4h2v-2H7z" fill="#0a0c12"/></g>`;

  /* ---------- caps ---------- */
  const cap = (k, o = {}) => P(dome(32, 80), k.c1) + (o.mesh ? P('M118 78C116 60 124 46 136 40L164 40C176 46 184 60 182 78Q150 70 118 78Z', 'none', { s: 0 }) + (() => { let m = ''; for (let x = 160; x < 192; x += 5) for (let y = 44; y < 80; y += 5) m += C(x, y, .9, shade(k.c2, -.3), { s: 0, op: .5 }); return P('M160 34C178 36 194 52 194 78L160 74Z', k.c2, { w: 2 }) + m; })() : '') +
    seams(32, 80, k.c1) + sheen(32, k.c1) + (o.logo || '') + brim(82, o.flat ? 66 : 62, o.flat ? 10 : 16, o.flat ? k.c2 : k.c2);
  H('classic-cap', 'Classic cap', '#2a9df4', '#1b2f7a', 76, k => cap(k));
  H('dad-cap', 'Soft cap', '#e8dcc6', '#e8dcc6', 76, k => cap(k, { logo: S('M138 62Q150 58 162 62', shade(k.c1, -.35), 2) }));
  H('snapback', 'Flat-brim snapback', '#1a1d23', '#ff2e88', 76, k => cap(k, { flat: true }) + P('M120 84L180 84L178 90L122 90Z', shade(k.c2, -.1), { s: 0, op: .5 }));
  H('trucker-cap', 'Trucker cap', '#f4f5f7', '#ff3b47', 76, k => cap(k, { mesh: true }));
  H('pulse-cap', 'Pulsebox cap', '#1a1d23', '#c6ff3d', 76, k => cap(k, { flat: true, logo: PB(150, 58, .9) }));
  H('backward-cap', 'Backward cap', '#ff3b47', '#f4f5f7', 72, k => P(dome(34, 78), k.c1) + seams(34, 78, k.c1) + sheen(34, k.c1) + P('M136 70Q150 62 164 70L162 78Q150 74 138 78Z', '#0b0c0f', { w: 1.6 }) + S('M138 72L162 72', k.c2, 2.4) +
    P('M116 46Q108 30 122 22Q150 14 178 22Q192 30 184 46Q150 36 116 46Z', k.c2), k => P('M116 46Q108 30 122 22Q150 14 178 22Q192 30 184 46Q150 36 116 46Z', shade(k.c2, -.1)));
  H('visor', 'Sport visor', '#f4f5f7', '#2a9df4', null, k => P('M108 82Q150 68 192 82L192 90Q150 78 108 90Z', k.c1) + brim(90, 58, 14, k.c2));

  /* ---------- beanies ---------- */
  const beanie = (k, o = {}) => (o.slouch ? P('M180 40Q210 40 206 70Q200 86 190 84Z', shade(k.c1, -.08)) : '') + P(dome(o.slouch ? 30 : 34, 82, 6), k.c1) + knit(34, 82, k.c1) + (o.stripes ? S('M110 66Q150 56 190 66', k.c2, 6) + S('M106 56Q150 46 194 56', k.c2, 4, { op: .8 }) : '') +
    (o.noCuff ? '' : cuff(76, 14, o.cuffCol || shade(k.c1, -.06))) + (o.pom ? pom(150, 26, 12, k.c2) : '') + (o.extra || '');
  H('cuffed-beanie', 'Cuffed beanie', '#ff7a2e', null, 78, k => beanie(k));
  H('pom-beanie', 'Pom-pom beanie', '#2459d6', '#f4f5f7', 78, k => beanie(k, { pom: true }));
  H('slouch-beanie', 'Slouchy beanie', '#5f6873', null, 78, k => beanie(k, { slouch: true, noCuff: true }) + S('M106 82Q150 72 194 82', shade(k.c1, -.3), 3));
  H('knit-pom', 'Pattern knit hat', '#c81e3a', '#f4f5f7', 78, k => beanie(k, { pom: true, stripes: true }));
  H('propeller-beanie', 'Propeller beanie', '#ffe14d', '#2a9df4', 78, k => beanie(k, { noCuff: true, extra: S('M150 34L150 22', INK, 3) + P('M150 20Q128 12 118 20Q128 26 150 22Z', k.c2) + P('M150 20Q172 28 182 20Q172 14 150 18Z', '#ff3b47') + C(150, 20, 3.4, '#f4f5f7', { w: 1.4 }) }) + P('M106 82Q150 72 194 82L194 88Q150 78 106 88Z', k.c2));
  H('trapper', 'Earflap trapper', '#1f9d55', '#e8dcc6', 80, k => P('M104 84L100 122Q110 132 120 124L122 84Z', k.c2) + P('M196 84L200 122Q190 132 180 124L178 84Z', k.c2) + P(dome(32, 84, 6), k.c1) + knit(32, 84, k.c1) + P('M104 74Q150 64 196 74L196 88Q150 78 104 88Z', k.c2) + S('M108 78Q150 70 192 78', shade(k.c2, -.15), 1.2, { dash: '2 2' }));
  H('snow-beanie', 'Snowflake beanie', '#2459d6', '#f4f5f7', 78, k => beanie(k, { pom: true, extra: S('M150 44L150 64M141 49L159 59M141 59L159 49', k.c2, 2.2) }));

  /* ---------- brimmed hats ---------- */
  H('bucket-hat', 'Bucket hat', '#7fe0c9', '#f4f5f7', 76, k => P('M98 90Q150 70 202 90L210 104Q150 92 90 104Z', shade(k.c1, -.06)) + P('M116 84C114 56 126 36 150 36C174 36 186 56 184 84Q150 76 116 84Z', k.c1) + S('M116 78Q150 70 184 78', k.c2, 4) + S('M96 96Q150 82 204 96', shade(k.c1, -.25), 1.2, { dash: '3 2' }));
  H('sun-hat', 'Floppy sun hat', '#e8dcc6', '#ff8fc4', 76, k => ring(84, 84, 20, k.c1) + P('M118 82C116 56 128 40 150 40C172 40 184 56 182 82Q150 74 118 82Z', k.c1) + S('M118 74Q150 66 182 74', k.c2, 6) + C(178, 74, 6, k.c2, { w: 1.6 }));
  H('straw-hat', 'Straw hat', '#ffe14d', '#ff3b47', 76, k => { let o = ring(84, 80, 18, k.c1) + P('M120 82C118 58 130 42 150 42C170 42 182 58 180 82Q150 74 120 82Z', k.c1); for (let i = 0; i < 12; i++) o += S(`M${78 + i * 12} ${80 + (i % 2) * 6}l8 3`, shade(k.c1, -.3), 1.2, { op: .6 }); return o + S('M120 74Q150 66 180 74', k.c2, 5); });
  H('cowboy-hat', 'Ranch hat', '#c8a77e', '#5a3f2a', 76, k => P('M74 74Q92 96 150 90Q208 96 226 74Q214 92 150 98Q86 92 74 74Z', k.c1) + P('M118 84C114 56 124 34 138 32Q150 40 162 32C176 34 186 56 182 84Q150 76 118 84Z', k.c1) + S('M150 36L150 60', shade(k.c1, -.3), 1.6) + S('M118 76Q150 68 182 76', k.c2, 5));
  H('flat-cap', 'Flat cap', '#8a6844', null, 74, k => P('M106 82C102 58 122 42 152 42C184 42 198 56 196 70Q170 64 144 70Q120 76 106 82Z', k.c1) + P('M118 80Q150 64 196 70Q192 82 150 86Q126 88 118 80Z', shade(k.c1, -.12)) + S('M110 60Q150 50 190 58', shade(k.c1, -.3), 1.2, { dash: '2 2' }));
  H('beret', 'Beret', '#ff3b47', null, 70, k => P('M104 76C96 58 120 38 160 38C196 40 206 58 196 70Q170 80 130 80Q112 80 104 76Z', k.c1) + S('M150 38L152 32', INK, 3) + S('M112 74Q150 82 192 70', shade(k.c1, -.3), 2));
  H('top-hat', 'Tall top hat', '#363c45', '#7b5cff', 76, k => E(150, 80, 54, 10, k.c1, { w: 2.4 }) + P('M120 80L122 6Q150 0 178 6L180 80Q150 86 120 80Z', k.c1) + P('M121 62Q150 68 179 62L179 74Q150 80 121 74Z', k.c2) + S('M130 12L130 58', shade(k.c1, .3), 3, { op: .5 }));

  /* ---------- work and school ---------- */
  H('hard-hat', 'Builder hard hat', '#ffb020', null, 78, k => P('M96 86Q150 76 204 86L204 94Q150 84 96 94Z', shade(k.c1, -.08)) + P(dome(34, 86, 2), k.c1) + S('M150 34L150 80', shade(k.c1, .2), 8) + S('M150 34L150 80', shade(k.c1, -.2), 1.4) + sheen(34, k.c1));
  H('chef-hat', 'Chef hat', '#f4f5f7', null, 78, k => P(lobes([[118, 70], [108, 40], [124, 16], [150, 10], [176, 16], [192, 40], [182, 70]], 150, 44, 10) + 'Z', k.c1) + P('M116 66L184 66L184 84Q150 78 116 84Z', k.c1) + S('M134 40L136 64M150 34L150 64M166 40L164 64', shade(k.c1, -.12), 1.4));
  H('grad-cap', 'Graduation cap', '#1a1d23', '#ffb020', 76, k => P(dome(46, 84, 0), k.c1) + P('M92 46L150 24L208 46L150 66Z', k.c1) + C(150, 45, 3, k.c2, { w: 1 }) + S('M150 45Q190 50 196 64L196 86', k.c2, 2.4) + P('M192 84L200 84L201 100L191 100Z', k.c2, { w: 1.4 }));

  /* ---------- headphones and headsets (drawn over the hair, cups on the ears) ---------- */
  const phones = (k, o = {}) => band(o.band || k.c2, o.w || 7, 36) + (o.pad ? S('M126 44Q150 34 174 44', o.pad, 6) : '') + cup(106, k.c1, k.c2, o.r || 16) + cup(194, k.c1, k.c2, o.r || 16) + (o.mic ? S(`M100 116Q104 140 128 144`, INK, 5) + S(`M100 116Q104 140 128 144`, k.c1, 3) + C(130, 144, 4, k.c2, { w: 1.4 }) : '') + (o.glow ? E(106, 104, 4, 9, o.glow, { s: 0, op: .9 }) + E(194, 104, 4, 9, o.glow, { s: 0, op: .9 }) : '');
  H('phones-over', 'Over-ear headphones', '#f4f5f7', '#363c45', null, k => phones(k, { pad: '#5f6873' }));
  H('phones-retro', 'Retro headphones', '#ff7a2e', '#ffb020', null, k => phones(k, { band: '#c0c7d0', w: 4, r: 13 }));
  H('phones-neon', 'Neon headphones', '#1a1d23', '#29e0ff', null, k => phones(k, { glow: k.c2 }));
  H('headset-pro', 'Pro gaming headset', '#363c45', '#c6ff3d', null, k => phones(k, { mic: true, pad: '#1a1d23' }));
  H('headset-rgb', 'Neon gaming headset', '#f4f5f7', '#ff2e88', null, k => phones(k, { mic: true, glow: k.c2 }));
  H('headset-slim', 'Slim headset', '#2459d6', '#1a1d23', null, k => phones(k, { w: 4, r: 11, mic: true }));

  /* ---------- headbands ---------- */
  H('sport-headband', 'Sport headband', '#ff2e88', null, null, k => P('M106 76Q150 62 194 76L195 86Q150 72 105 86Z', k.c1) + S('M110 80Q150 68 190 80', '#f4f5f7', 1.6, { op: .8 }));
  H('wide-headband', 'Striped headband', '#f4f5f7', '#2459d6', null, k => P('M105 70Q150 56 195 70L196 88Q150 74 104 88Z', k.c1) + S('M106 76Q150 63 194 76M106 82Q150 69 194 82', k.c2, 2.4));
  H('sweatband', 'Terry sweatband', '#ffe14d', '#1b2f7a', null, k => { let o = P('M105 72Q150 58 195 72L196 88Q150 74 104 88Z', k.c1); for (let x = 110; x < 192; x += 5) o += S(`M${x} ${74 - (x < 150 ? (x - 110) * .25 : (190 - x) * .25)}l0 10`, shade(k.c1, -.15), 1, { op: .6 }); return o + S('M140 72L160 72', k.c2, 3); });

  /* ---------- crowns ---------- */
  H('crown-gold', 'Classic crown', '#f2c94c', '#ff2e88', null, k => crownSpikes([[110, 40], [128, 60], [140, 30], [150, 52], [160, 30], [172, 60], [190, 40]], k.c1) + [[110, 38], [140, 28], [160, 28], [190, 38]].map(([x, y]) => C(x, y, 3.4, k.c2, { w: 1.2 })).join('') + jewel(150, 66, 5, k.c2) + S('M114 70Q150 64 186 70', shade(k.c1, .35), 2, { op: .7 }));
  H('crown-jewel', 'Jewel crown', '#f2c94c', '#7b5cff', null, k => crownSpikes([[114, 46], [126, 56], [138, 34], [150, 50], [162, 34], [174, 56], [186, 46]], k.c1) + jewel(150, 62, 6, k.c2) + jewel(130, 64, 4, '#29e0ff') + jewel(170, 64, 4, '#ff2e88') + C(150, 30, 4, k.c2, { w: 1.2 }));
  H('crown-pixel', 'Pixel crown', '#f2c94c', '#29e0ff', null, k => P('M112 76L112 50L122 50L122 60L132 60L132 40L142 40L142 56L158 56L158 40L168 40L168 60L178 60L178 50L188 50L188 76Z', k.c1, { w: 2 }) + `<rect x="146" y="62" width="8" height="8" fill="${k.c2}" stroke="${INK}" stroke-width="1.4"/><rect x="124" y="64" width="6" height="6" fill="#ff2e88" stroke="${INK}" stroke-width="1.2"/><rect x="170" y="64" width="6" height="6" fill="#ff2e88" stroke="${INK}" stroke-width="1.2"/>`);
  H('crystal-circlet', 'Crystal circlet', '#c0c7d0', '#29e0ff', null, k => S('M108 82Q150 64 192 82', INK, 5) + S('M108 82Q150 64 192 82', k.c1, 3) + P('M150 56L158 68L150 80L142 68Z', k.c2, { w: 1.6 }) + C(147, 64, 1.6, '#fff', { s: 0 }) + star(162, 58, 3));

  /* ---------- helmets ---------- */
  H('knight-helm', 'Rounded helm', '#c0c7d0', '#ff2e88', helmCut, k => P('M96 150C88 80 108 36 150 34C192 36 212 80 204 150L186 150C188 120 186 96 180 86Q150 76 120 86C114 96 112 120 114 150Z', k.c1) + S('M150 34L150 80', shade(k.c1, -.25), 2) + sheen(34, k.c1) + [104, 196].map(x => C(x, 120, 3, shade(k.c1, -.2), { w: 1 })).join('') + P('M150 34Q160 10 176 14Q166 22 156 36Z', k.c2));
  H('space-helmet', 'Space bubble helmet', '#f4f5f7', '#b8e6ff', null, k => `<circle cx="150" cy="100" r="74" fill="${k.c2}" fill-opacity=".22" stroke="${INK}" stroke-width="2.6"/>` + S('M98 66Q112 40 140 34', '#fff', 6, { op: .7 }) + C(178, 52, 5, '#fff', { s: 0, op: .6 }) + P('M88 156Q150 186 212 156L212 172Q150 202 88 172Z', k.c1) + C(150, 30, 4, '#ff3b47', { w: 1.2 }));

  /* ---------- fun hats ---------- */
  H('wizard-hat', 'Starry wizard hat', '#1b2f7a', '#ffe14d', 76, k => E(150, 80, 66, 13, k.c1, { w: 2.4 }) + P('M116 80Q132 40 150 -6Q168 2 172 10Q166 40 184 80Q150 88 116 80Z', k.c1) + star(140, 54, 6, k.c2) + star(164, 36, 4, k.c2) + star(156, 70, 3.4, k.c2) + S('M118 76Q150 82 182 76', k.c2, 4));
  H('witch-hat', 'Friendly witch-style hat', '#a63cf0', '#ff7a2e', 76, k => E(150, 80, 70, 13, k.c1, { w: 2.4 }) + P('M118 80Q130 44 148 4Q170 -2 190 12Q170 14 164 30Q170 54 182 80Q150 88 118 80Z', k.c1) + P('M120 74Q150 80 180 74L180 66Q150 72 121 66Z', k.c2) + `<rect x="142" y="64" width="16" height="12" rx="2" fill="none" stroke="#ffe14d" stroke-width="2.4"/>`);
  H('party-hat', 'Party hat', '#7b5cff', '#ffe14d', null, k => P('M126 64L150 4L174 64Q150 72 126 64Z', k.c1) + S('M134 46L156 40M140 30L156 24M130 58L168 50', k.c2, 3) + pom(150, 4, 7, k.c2) + S('M126 64Q118 96 116 120M174 64Q182 96 184 120', '#f4f5f7', 1, { op: .7 }));
  H('flower-crown', 'Flower crown', '#ff8fc4', '#ffe14d', null, k => S('M108 80Q150 62 192 80', '#2f7a4f', 3) + [[110, 78], [126, 70], [142, 66], [158, 66], [174, 70], [190, 78]].map(([x, y], i) => { const c = [k.c1, '#f4f5f7', k.c1, '#7b5cff', k.c1, '#f4f5f7'][i]; let o = ''; for (let j = 0; j < 5; j++) { const a = j * 1.2566; o += C(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4.4, c, { w: 1.2 }); } return o + C(x, y, 3, k.c2, { w: 1 }); }).join(''));
  H('cat-ears', 'Cat-ear headband', '#1a1d23', '#ff8fc4', null, k => band(k.c1, 5, 42) + [-1, 1].map(s => P(`M${150 + s * 22} 46L${150 + s * 40} 14L${150 + s * 46} 54Z`, k.c1) + P(`M${150 + s * 28} 46L${150 + s * 39} 24L${150 + s * 42} 50Z`, k.c2, { s: 0 })).join(''));
  H('bear-ears', 'Bear-ear headband', '#8a6844', '#e8dcc6', null, k => band(k.c1, 5, 42) + [-1, 1].map(s => C(150 + s * 36, 36, 14, k.c1, { w: 2.2 }) + C(150 + s * 36, 37, 7, k.c2, { s: 0 })).join(''));
  H('santa-hat', 'Festive Santa hat', '#ff3b47', '#f4f5f7', 78, k => P('M110 80C108 50 130 30 160 32C186 34 204 50 214 76Q216 90 208 96Q200 70 188 62Q194 74 190 82Q150 74 110 80Z', k.c1) + pom(210, 96, 9, k.c2) + P('M104 74Q150 62 196 74L197 90Q150 78 103 90Z', k.c2) + S('M110 80Q150 70 190 80', shade(k.c2, -.12), 2, { dash: '1 3' }));
  H('antler-band', 'Reindeer antlers', '#8a6844', '#ff3b47', null, k => band('#5a3f2a', 5, 42) + [-1, 1].map(s => S(`M${150 + s * 30} 44L${150 + s * 40} 10M${150 + s * 37} 22L${150 + s * 52} 16M${150 + s * 39} 14L${150 + s * 30} 4`, INK, 9) + S(`M${150 + s * 30} 44L${150 + s * 40} 10M${150 + s * 37} 22L${150 + s * 52} 16M${150 + s * 39} 14L${150 + s * 30} 4`, k.c1, 6)).join('') + C(150, 42, 4, k.c2, { w: 1.2 }));
  H('pumpkin-hat', 'Pumpkin hat', '#ff7a2e', '#1f9d55', 80, k => P('M102 84C96 50 120 28 150 28C180 28 204 50 198 84Q150 76 102 84Z', k.c1) + S('M126 32Q118 56 120 80M150 28L150 78M174 32Q182 56 180 80', shade(k.c1, -.25), 2) + P('M146 30Q144 16 152 10L156 12Q150 18 154 30Z', k.c2) + P('M156 16Q170 8 176 16Q166 22 156 18Z', k.c2, { w: 1.4 }));
  H('ghost-hood', 'Friendly ghost hood', '#b8e6ff', '#ff8fc4', helmCut, k => P('M92 170C82 96 104 30 150 28C196 30 218 96 208 170L186 168C190 128 188 98 180 86Q150 74 120 86C112 98 110 128 114 168Z', k.c1) + E(132, 44, 5, 7, '#1a1d23', { s: 0 }) + E(168, 44, 5, 7, '#1a1d23', { s: 0 }) + E(150, 56, 6, 4, k.c2, { s: 0, op: .8 }), k => P('M92 170C82 96 104 30 150 28C196 30 218 96 208 170Z', shade(k.c1, -.12)));

  /* ---------- wraps and close-fitting caps ---------- */
  H('wrap-scarf', 'Head wrap scarf', '#1f9d55', '#7fe0c9', 90, k => P(dome(32, 84, 6), k.c1) + S('M110 74Q150 60 190 74M108 62Q150 48 192 62', k.c2, 3, { op: .9 }) + P('M174 40Q196 24 206 40Q196 54 180 50Z', k.c1) + P('M180 50Q198 60 192 80Q184 66 172 60Z', k.c1));
  H('wrap-turban', 'Wrapped head turban', '#ff7a2e', null, 82, k => P(lobes([[104, 86], [100, 60], [114, 36], [150, 26], [186, 36], [200, 60], [196, 86]], 150, 60, 4) + 'Q150 76 104 86Z', k.c1) + S('M106 78Q140 50 194 52M108 62Q150 36 190 40M112 48Q150 64 192 72', shade(k.c1, -.22), 2, { op: .8 }) + P('M146 70L154 70L156 82L144 82Z', shade(k.c1, .2), { w: 1.4 }));
  H('kufi-cap', 'Rounded knit cap', '#f4f5f7', '#c8a77e', 72, k => { let o = P('M110 74C110 52 126 40 150 40C174 40 190 52 190 74Q150 64 110 74Z', k.c1); for (let x = 118; x < 184; x += 9) o += C(x, 62 - Math.abs(150 - x) * .12, 2, k.c2, { s: 0, op: .9 }); return o + S('M112 70Q150 60 188 70', k.c2, 2); });
  H('wave-cap', 'Smooth wave cap', '#1b2f7a', null, 82, k => P(dome(38, 86, 2), k.c1) + S('M108 82Q150 70 192 82', shade(k.c1, .25), 6) + S('M140 44Q150 40 160 44', shade(k.c1, .45), 3, { op: .7 }) + P('M178 82Q192 100 188 126L182 126Q184 102 172 86Z', k.c1));
})();
