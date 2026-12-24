/* ==========================================================================
   Avatar Studio, new style: every top, bottom and pair of shoes (the same
   ids as the current creator, so saved avatars carry over). Body
   coordinates: neck at y 174, shoulders at y 182, waist about y 296, hips at
   y 316, ankles near y 516. g.L(x) / g.R(x) give the left / right side at a
   distance x from the middle (150).
   ========================================================================== */
(function () {
  const A = typeof module !== 'undefined' ? require('./av2.js') : window.AV2;
  const { P, S, E, C, f, shade, lum, poly, star, INK, torsoPath, legsPath, PB_MARK } = A._k;
  const TOPS = A.TOPS, BOTTOMS = A.BOTTOMS, SHOES = A.SHOES;
  for (const o of [TOPS, BOTTOMS, SHOES]) for (const k of Object.keys(o)) delete o[k];

  const WHITE = '#f4f5f7', BLACK = '#1a1d23';
  const clipTo = (id, d, inner) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inner}</g>`;
  const inTorso = (g, hem, cfg, key, inner) => clipTo(cfg._uid + key, torsoPath(g, hem), inner);

  /* ---------- necklines and fronts ---------- */
  const crew = (col, trim) => S('M127 175Q150 195 173 175', trim || shade(col, -.25), 5) + S('M127 175Q150 195 173 175', INK, 2);
  const vneck = (col, skin, trim, depth = 206) => P(`M128 174L150 ${depth}L172 174Z`, skin, { w: 2 }) + S(`M127 174L150 ${depth + 2}L173 174`, trim || shade(col, -.22), 4) + S(`M127 174L150 ${depth + 2}L173 174`, INK, 1.6);
  const collar = (col, line = true) => P('M130 172L149 189L139 200L125 180Z', col, { w: 1.8 }) + P('M170 172L151 189L161 200L175 180Z', col, { w: 1.8 }) + (line ? S('M150 190L150 330', shade(col, -.3), 1.6) : '');
  const buttons = (col, y0, y1, n, x = 153) => Array.from({ length: n }, (_, i) => C(x, y0 + (y1 - y0) * i / Math.max(1, n - 1), 2.4, col, { w: 1 })).join('');
  const placket = (col, y1, n) => S(`M147 182L147 ${y1}M153 182L153 ${y1}`, shade(col, -.3), 1.4) + buttons(shade(col, -.15), 192, y1 - 6, n, 150);
  const hood = (col, strings = WHITE) => P('M120 172Q150 216 180 172Q186 186 176 196Q150 222 124 196Q114 186 120 172Z', shade(col, -.08), { w: 2.2 }) + (strings ? S('M143 204L141 238M157 204L159 238', strings, 2.2) + C(141, 240, 2.2, strings, { w: 1 }) + C(159, 240, 2.2, strings, { w: 1 }) : '');
  const kangaroo = (g, col) => P(`M${g.L(30)} 296L${g.R(30)} 296L${g.R(36)} 328L${g.L(36)} 328Z`, shade(col, -.05), { w: 2 });
  const ribHem = (g, col, y = 326) => S(`M${g.L(g.hip - 3)} ${y}L${g.R(g.hip - 3)} ${y}`, col, 7) + S(`M${g.L(g.hip - 3)} ${y - 3.5}L${g.R(g.hip - 3)} ${y - 3.5}`, INK, 1, { op: .5 });
  const zip = (y0, y1) => S(`M150 ${y0}L150 ${y1}`, INK, 2.4) + S(`M150 ${y0}L150 ${y1}`, '#c0c7d0', 1, { dash: '2 1.5' }) + P(`M147 ${y0 + 2}L153 ${y0 + 2}L152 ${y0 + 12}L148 ${y0 + 12}Z`, '#c0c7d0', { w: 1 });
  const stand = col => P('M126 164Q150 172 174 164L176 184Q150 192 124 184Z', col, { w: 2 });
  const open = (g, hem, inner, col, skin) => P(`M${g.L(20)} 174L${g.R(20)} 174L${g.R(22)} ${hem}L${g.L(22)} ${hem}Z`, inner, { w: 2 }) + crew(inner) +
    [-1, 1].map(s => { const X = x => f(150 + s * x); return P(`M${X(19)} 173L${X(40)} 180L${X(30)} 204L${X(22)} 196Z`, shade(col, .04), { w: 2 }) + P(`M${X(22)} 196L${X(30)} 204L${X(24)} ${hem}L${X(16)} ${hem}Z`, col, { w: 2 }); }).join('');
  const lapels = (col, satin) => [-1, 1].map(s => { const X = x => f(150 + s * (x - 150)); return P(`M${X(130)} 175L${X(150)} 252L${X(141)} 256L${X(116)} 214L${X(127)} 206L${X(113)} 197L${X(124)} 180Z`, satin ? shade(col, .14) : shade(col, .06), { w: 2 }) + S(`M${X(132)} 180L${X(149)} 246`, shade(col, .3), 1.3, { op: .8 }); }).join('');
  const chestPocket = (x, col, flap) => P(`M${x - 10} 218L${x + 10} 218L${x + 10} 238L${x} 242L${x - 10} 238Z`, shade(col, -.06), { w: 1.6 }) + (flap ? P(`M${x - 11} 214L${x + 11} 214L${x + 11} 222L${x - 11} 222Z`, shade(col, -.15), { w: 1.6 }) : '');
  const sidePockets = (g, col, y = 296) => S(`M${g.L(g.wa - 6)} ${y}L${g.L(20)} ${y + 4}M${g.R(20)} ${y + 4}L${g.R(g.wa - 6)} ${y}`, INK, 2.2) + S(`M${g.L(g.wa - 6)} ${y - 2}L${g.L(20)} ${y + 2}M${g.R(20)} ${y + 2}L${g.R(g.wa - 6)} ${y - 2}`, shade(col, .2), 1, { op: .6 });

  /* ---------- body patterns (clipped to the torso) ---------- */
  const stripesH = (col, gap = 14, w = 6, y0 = 196) => { let o = ''; for (let y = y0; y < 420; y += gap) o += S(`M40 ${y}L260 ${y}`, col, w); return o; };
  const stripesV = (col, x0, gap, w) => { let o = ''; for (let x = x0; x < 260; x += gap) o += S(`M${x} 160L${x} 420`, col, w); return o; };
  const plaid = (col, base) => stripesH(col, 22, 7, 190).replace(/stroke="/g, 'opacity=".55" stroke="') + stripesV(col, 40, 22, 7).replace(/stroke="/g, 'opacity=".55" stroke="') + stripesH(shade(base, -.35), 22, 1.4, 201) + stripesV(shade(base, -.35), 51, 22, 1.4);
  const checks = col => { let o = ''; for (let y = 176; y < 420; y += 16) for (let x = 40 + ((y / 16) % 2) * 16; x < 260; x += 32) o += `<rect x="${x}" y="${y}" width="16" height="16" fill="${col}" opacity=".55"/>`; return o; };
  const dots = (col, r = 1.4, gap = 10) => { let o = ''; for (let y = 180; y < 420; y += gap) for (let x = 40 + ((y / gap) % 2) * gap / 2; x < 260; x += gap) o += C(x, y, r, col, { s: 0, op: .6 }); return o; };
  const cable = col => { let o = ''; for (let x = 112; x < 196; x += 18) { let d = `M${x} 180`; for (let y = 180; y < 420; y += 12) d += `Q${x + 6} ${y + 3} ${x} ${y + 6}Q${x - 6} ${y + 9} ${x} ${y + 12}`; o += S(d, col, 2, { op: .7 }); } return o; };
  const ribs = col => stripesV(col, 44, 7, 1.4);
  const leaves = col => { let o = ''; for (let i = 0; i < 14; i++) { const x = 100 + (i * 37) % 110, y = 196 + (i * 53) % 140, a = i * 47; o += `<path d="M0 0Q8 -10 18 0Q8 10 0 0Z" transform="translate(${x} ${y}) rotate(${a})" fill="${col}" stroke="${INK}" stroke-width="1"/>`; } return o; };
  const stars = col => { let o = ''; for (let i = 0; i < 18; i++) o += star(96 + (i * 41) % 112, 190 + (i * 29) % 150, 1.6 + (i % 3), col); return o; };
  const snowBand = (col, y) => S(`M40 ${y - 12}L260 ${y - 12}M40 ${y + 12}L260 ${y + 12}`, col, 3) + Array.from({ length: 9 }, (_, i) => { const x = 96 + i * 14; return S(`M${x} ${y - 6}L${x} ${y + 6}M${x - 5} ${y - 3}L${x + 5} ${y + 3}M${x - 5} ${y + 3}L${x + 5} ${y - 3}`, col, 1.6); }).join('');
  const quilt = col => stripesH(col, 22, 1.8, 208);

  /* ---------- chest graphics ---------- */
  const GFX = {
    bolt: c => P('M156 206L134 244L148 244L140 276L168 232L153 232L162 206Z', c, { w: 2 }),
    star: c => star(150, 242, 22, c, INK),
    planet: c => C(150, 242, 16, c, { w: 2 }) + `<ellipse cx="150" cy="242" rx="30" ry="8" transform="rotate(-18 150 242)" fill="none" stroke="${INK}" stroke-width="4.4"/><ellipse cx="150" cy="242" rx="30" ry="8" transform="rotate(-18 150 242)" fill="none" stroke="${shade(c, .35)}" stroke-width="2.4"/>` + star(176, 220, 3, '#fff'),
    wave: c => S('M118 250Q128 232 140 246Q152 260 164 242Q176 226 184 244', c, 6) + S('M118 262Q128 246 140 258Q152 272 164 256Q176 240 184 256', c, 4, { op: .7 }),
    hoops: c => C(150, 242, 18, '#ff7a2e', { w: 2 }) + S('M132 242L168 242M150 224L150 260M137 229Q146 242 137 255M163 229Q154 242 163 255', INK, 1.6),
    mountain: c => P('M118 262L140 226L152 244L162 232L184 262Z', c, { w: 2 }) + P('M136 232L140 226L145 234L141 236Z', '#fff', { w: 1 }) + C(172, 220, 6, '#ffe14d', { w: 1.4 }),
    controller: c => P('M124 236Q124 224 136 224L164 224Q176 224 176 236L180 254Q181 262 172 262Q166 262 162 254L138 254Q134 262 128 262Q119 262 120 254Z', c, { w: 2 }) + S('M132 236L140 236M136 232L136 240', INK, 2.4) + C(162, 234, 2.4, '#ff3b47', { w: .8 }) + C(168, 240, 2.4, '#2a9df4', { w: .8 }),
    heart: c => { let o = ''; const px = [[1, 0], [2, 0], [4, 0], [5, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [2, 4], [3, 4], [4, 4], [3, 5]]; for (const [x, y] of px) o += `<rect x="${129 + x * 6}" y="${226 + y * 6}" width="6" height="6" fill="${c}" stroke="${INK}" stroke-width=".8"/>`; return o; },
    buddy: c => { let o = `<rect x="132" y="224" width="36" height="36" rx="4" fill="${c}" stroke="${INK}" stroke-width="2"/>`; o += `<rect x="140" y="234" width="6" height="6" fill="${INK}"/><rect x="154" y="234" width="6" height="6" fill="${INK}"/><rect x="142" y="248" width="16" height="4" fill="${INK}"/>`; return o; },
    pb: () => PB_MARK(150, 242, 1.5),
    headset: c => S('M134 246Q134 222 150 222Q166 222 166 246', INK, 6) + S('M134 246Q134 222 150 222Q166 222 166 246', c, 3.4) + `<rect x="128" y="240" width="10" height="16" rx="3" fill="${c}" stroke="${INK}" stroke-width="1.6"/><rect x="162" y="240" width="10" height="16" rx="3" fill="${c}" stroke="${INK}" stroke-width="1.6"/>`,
    pumpkin: () => P('M136 240L142 234L148 240Z', '#1a1d23', { s: 0 }) + P('M152 240L158 234L164 240Z', '#1a1d23', { s: 0 }) + P('M134 252Q150 264 166 252L160 256L156 252L150 258L144 252L140 256Z', '#1a1d23', { s: 0 }),
    monster: () => C(138, 236, 7, '#fff', { w: 1.6 }) + C(162, 236, 7, '#fff', { w: 1.6 }) + C(139, 237, 3, INK, { s: 0 }) + C(161, 237, 3, INK, { s: 0 }) + P('M132 254Q150 266 168 254L164 260L160 255L156 261L150 256L144 261L140 255L136 260Z', '#fff', { w: 1.4 }),
    ghost: c => E(138, 232, 4, 6, INK, { s: 0 }) + E(162, 232, 4, 6, INK, { s: 0 }) + E(150, 248, 6, 4, INK, { s: 0 }) + E(130, 242, 5, 3, c, { s: 0, op: .8 }) + E(170, 242, 5, 3, c, { s: 0, op: .8 }),
    crest: c => P('M184 214L198 214L198 228Q191 236 184 228Z', c, { w: 1.4 }) + S('M188 220L194 220', WHITE, 1.4),
  };
  const number = (n, col) => `<text x="150" y="274" font-family="Arial Black,Impact,sans-serif" font-weight="900" font-size="${n.length > 1 ? 46 : 52}" fill="${col}" stroke="${INK}" stroke-width="2" text-anchor="middle" paint-order="stroke">${n}</text>`;
  const letter = (ch, col, x = 128, y = 238, sz = 28) => `<text x="${x}" y="${y}" font-family="Georgia,serif" font-weight="700" font-size="${sz}" fill="${col}" stroke="${INK}" stroke-width="1.4" text-anchor="middle" paint-order="stroke">${ch}</text>`;

  /* ---------- sleeve details (long sleeves) ---------- */
  const sleeveStripes = (k = 'c2', n = 2) => (t, g, s, a) => { let o = ''; for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * 5; o += S(`M${f(a.O0[0] - a.nu[0] * (6 - off))} ${f(a.O0[1] + 8)}L${f(a.Ea[0] - a.nu[0] * (6 - off))} ${f(a.Ea[1])}L${f(a.Wo[0] - a.nv[0] * (6 - off))} ${f(a.Wo[1] - 6)}`, t[k], 2.6); } return o; };

  /* ---------- the tops ---------- */
  const T = (id, name, c1, c2, o, draw) => { TOPS[id] = Object.assign({ name, c1, c2: c2 || WHITE, sleeve: 'short', hem: 330, draw: draw || (() => '') }, o); };
  const sk = cfg => cfg.skin;
  const tee = (extra, o = {}) => (t, g, cfg) => (o.v ? vneck(t.c1, sk(cfg)) : crew(t.c1, o.trim ? t.c2 : null)) + (extra ? extra(t, g, cfg) : '');
  T('tee', 'Classic tee', '#2a9df4', WHITE, {}, tee());
  T('vneck-tee', 'V-neck tee', WHITE, '#d9dde3', {}, tee(null, { v: true }));
  T('ringer-tee', 'Ringer tee', '#e8dcc6', '#c81e3a', {}, tee(null, { trim: true }));
  T('raglan-tee', 'Raglan tee', WHITE, '#1b2f7a', { sleeve: 'long', sleeveC: 'c2' }, (t, g) => crew(t.c1, t.c2) + S(`M128 176L${g.L(g.sh - 10)} 230M172 176L${g.R(g.sh - 10)} 230`, t.c2, 5));
  T('longsleeve-tee', 'Long-sleeve tee', '#1f9d55', '#1f9d55', { sleeve: 'long' }, tee());
  T('pocket-tee', 'Pocket tee', '#7fe0c9', '#1b2f7a', {}, tee((t) => chestPocket(176, t.c2)));
  T('henley-tee', 'Henley', '#e8dcc6', '#8a6844', { sleeve: 'long' }, (t) => crew(t.c1) + S('M150 186L150 222', shade(t.c1, -.3), 1.6) + buttons(t.c2, 192, 216, 3, 153));
  T('layered-tee', 'Layered tee', '#ff3b47', '#363c45', { sleeve: 'long', sleeveC: 'c2', layer: true }, tee());
  T('bolt-tee', 'Lightning tee', '#363c45', '#ffe14d', {}, tee(t => GFX.bolt(t.c2)));
  T('star-tee', 'Star tee', '#1b2f7a', '#ffb020', {}, tee(t => GFX.star(t.c2)));
  T('planet-tee', 'Planet tee', BLACK, '#7b5cff', {}, tee(t => GFX.planet(t.c2)));
  T('wave-tee', 'Wave tee', WHITE, '#2a9df4', {}, tee(t => GFX.wave(t.c2)));
  T('hoops-tee', 'Hoops tee', '#2a9df4', WHITE, {}, tee(t => GFX.hoops(t.c2)));
  T('mountain-tee', 'Mountain tee', '#1f9d55', '#5f6873', {}, tee(t => GFX.mountain(t.c2)));
  T('controller-tee', 'Controller tee', '#7b5cff', WHITE, {}, tee(t => GFX.controller(t.c2)));
  T('pixel-heart-tee', 'Pixel heart tee', WHITE, '#ff3b47', {}, tee(t => GFX.heart(t.c2)));
  T('pixel-tee', 'Pixel buddy tee', '#363c45', '#4cd964', { unlock: true }, tee(t => GFX.buddy(t.c2)));
  T('pf-tee', 'Pulsebox tee', BLACK, '#c6ff3d', {}, tee((t) => GFX.pb(), { trim: true }));
  T('pf-longsleeve', 'Pulsebox long sleeve', WHITE, '#ff2e88', { sleeve: 'long', sleeveDraw: sleeveStripes('c2', 2) }, tee(() => PB_MARK(184, 214, .9), { trim: true }));
  T('training-tee', 'Training tee', '#363c45', '#29e0ff', {}, tee((t, g) => S(`M${g.L(g.sh - 10)} 214L${g.L(g.wa + 2)} 320M${g.R(g.sh - 10)} 214L${g.R(g.wa + 2)} 320`, t.c2, 5)));
  T('stripe-longsleeve', 'Breton long sleeve', WHITE, '#1b2f7a', { sleeve: 'long', sleeveDraw: sleeveStripes('c2', 3) }, (t, g, cfg) => inTorso(g, 330, cfg, 'br', stripesH(t.c2, 14, 5, 206)) + crew(t.c1));
  T('tank-top', 'Sporty tank', '#ffe14d', WHITE, { sleeve: 'none' }, (t, g) => P(`M${g.L(g.sh - 4)} 182Q${g.L(g.sh - 14)} 214 ${g.L(g.sh - 24)} 230L${g.L(g.sh + 6)} 230L${g.L(g.sh + 6)} 180Z`, 'none', { s: 0 }) + S(`M127 175Q150 200 173 175`, t.c2, 5) + S(`M127 175Q150 200 173 175`, INK, 1.8));
  T('running-top', 'Running top', '#ff2e88', '#c6ff3d', { sleeve: 'none' }, (t, g) => S(`M127 175Q150 200 173 175`, t.c2, 5) + S(`M127 175Q150 200 173 175`, INK, 1.8) + S(`M${g.L(g.wa + 4)} 240L${g.L(g.wa)} 320M${g.R(g.wa + 4)} 240L${g.R(g.wa)} 320`, t.c2, 5));
  const jersey = n => (t, g) => P(`M126 174L150 200L174 174`, 'none', { s: 0 }) + S('M126 174L150 202L174 174', t.c2, 6) + S('M126 174L150 202L174 174', INK, 1.6) + number(n, t.c2) + S(`M${g.L(g.wa)} 322L${g.R(g.wa)} 322`, t.c2, 4);
  for (const [n, c1, c2] of [['1', '#ff3b47', WHITE], ['3', '#1b2f7a', '#ffb020'], ['7', '#1f9d55', WHITE], ['10', '#a63cf0', '#ffe14d'], ['11', WHITE, '#2459d6'], ['23', '#c81e3a', WHITE], ['30', '#2a9df4', WHITE], ['0', BLACK, '#c6ff3d']])
    T('jersey-' + n, 'Jersey #' + n, c1, c2, { sleeve: 'none', hem: 340 }, jersey(n));
  T('soccer-kit', 'Football kit top', '#29e0ff', '#1b2f7a', {}, (t, g) => vneck(t.c1, t.c2, t.c2, 196) + GFX.crest(t.c2) + `<text x="118" y="232" font-family="Arial Black,sans-serif" font-size="16" fill="${t.c2}" text-anchor="middle">9</text>`);
  T('school-jersey', 'School sports jersey', '#1f9d55', WHITE, {}, (t) => crew(t.c1, t.c2) + number('5', t.c2));
  /* hoodies and sweats */
  const hoodie = extra => (t, g, cfg) => hood(t.c1) + kangaroo(g, t.c1) + ribHem(g, shade(t.c1, -.12), 336) + (extra ? extra(t, g, cfg) : '');
  T('hoodie', 'Pullover hoodie', '#5f6873', WHITE, { sleeve: 'long', hem: 340, rib: true }, hoodie());
  T('zip-hoodie', 'Zip hoodie', '#c81e3a', '#d9dde3', { sleeve: 'long', hem: 340, rib: true }, (t, g) => hood(t.c1, t.c2) + zip(198, 338) + sidePockets(g, t.c1, 296) + ribHem(g, shade(t.c1, -.12), 336));
  T('two-tone-hoodie', 'Two-tone hoodie', '#7b5cff', '#363c45', { sleeve: 'long', hem: 340, rib: true, sleeveC: 'c2' }, (t, g, cfg) => inTorso(g, 340, cfg, 'tt', P('M0 262L300 262L300 400L0 400Z', t.c2, { s: 0 })) + S(`M${g.L(g.sh)} 262L${g.R(g.sh)} 262`, INK, 2) + hoodie()(t, g, cfg));
  T('fleece-hoodie', 'Cozy fleece hoodie', '#e8dcc6', '#8a6844', { sleeve: 'long', hem: 340, rib: true, ribC: 'c2' }, (t, g, cfg) => inTorso(g, 340, cfg, 'fl', dots(shade(t.c1, -.18), 1.6, 8)) + hoodie()(t, g, cfg));
  T('sport-hoodie', 'Sport hoodie', '#ff3b47', WHITE, { sleeve: 'long', hem: 340, rib: true, sleeveDraw: sleeveStripes('c2', 2) }, hoodie((t) => S('M136 250L164 250', t.c2, 4)));
  T('headset-hoodie', 'Headset hoodie', '#1b2f7a', '#29e0ff', { sleeve: 'long', hem: 340, rib: true, unlock: true }, hoodie(t => GFX.headset(t.c2)));
  T('galaxy-hoodie', 'Galaxy hoodie', '#1b2f7a', '#b8e6ff', { sleeve: 'long', hem: 340, rib: true, unlock: true }, (t, g, cfg) => inTorso(g, 340, cfg, 'gx', stars(t.c2) + E(120, 230, 30, 14, '#7b5cff', { s: 0, op: .35 })) + hoodie()(t, g, cfg));
  T('pf-hoodie', 'Pulsebox hoodie', BLACK, '#c6ff3d', { sleeve: 'long', hem: 340, rib: true, ribC: 'c2', unlock: true }, hoodie(() => GFX.pb()));
  T('pumpkin-hoodie', 'Pumpkin hoodie', '#ff7a2e', '#5a3f2a', { sleeve: 'long', hem: 340, rib: true }, hoodie(() => GFX.pumpkin()));
  T('monster-hoodie', 'Friendly monster hoodie', '#4cd964', '#7b5cff', { sleeve: 'long', hem: 340, rib: true, ribC: 'c2' }, hoodie(() => GFX.monster()));
  T('school-hoodie', 'Team spirit hoodie', '#2459d6', '#ffb020', { sleeve: 'long', hem: 340, rib: true, ribC: 'c2' }, hoodie(t => letter('P', t.c2, 150, 262, 40)));
  T('sweatshirt', 'Crew sweatshirt', '#9aa2ad', '#9aa2ad', { sleeve: 'long', hem: 334, rib: true }, (t, g) => crew(t.c1) + S('M146 186L150 192L154 186', shade(t.c1, -.3), 1.4) + ribHem(g, shade(t.c1, -.1), 330));
  T('quarter-zip', 'Quarter-zip', '#1b2f7a', '#1b2f7a', { sleeve: 'long', hem: 334, rib: true, over: t => stand(t.c1) + zip(168, 214) }, (t, g) => ribHem(g, shade(t.c1, -.1), 330));
  T('turtleneck', 'Turtleneck', BLACK, BLACK, { sleeve: 'long', hem: 334, rib: true, over: t => P('M128 160Q150 168 172 160L175 186Q150 194 125 186Z', t.c1, { w: 2 }) + S('M128 168Q150 175 172 168M127 176Q150 183 173 176', shade(t.c1, .2), 1.2, { op: .7 }) }, (t, g, cfg) => inTorso(g, 334, cfg, 'tn', ribs(shade(t.c1, .12))));
  T('cable-knit', 'Cable-knit sweater', '#e8dcc6', '#e8dcc6', { sleeve: 'long', hem: 334, rib: true }, (t, g, cfg) => inTorso(g, 334, cfg, 'ck', cable(shade(t.c1, -.22))) + crew(t.c1) + ribHem(g, shade(t.c1, -.1), 330));
  T('knit-sweater', 'Chunky knit', '#1f9d55', '#e8dcc6', { sleeve: 'long', hem: 334, rib: true }, (t, g, cfg) => inTorso(g, 334, cfg, 'kn', ribs(shade(t.c1, -.2)) + snowBand(t.c2, 252)) + crew(t.c1, t.c2) + ribHem(g, shade(t.c1, -.1), 330));
  T('holiday-sweater', 'Snowflake sweater', '#c81e3a', '#1f9d55', { sleeve: 'long', hem: 334, rib: true, ribC: 'c2' }, (t, g, cfg) => inTorso(g, 334, cfg, 'hs', P('M0 236L300 236L300 268L0 268Z', t.c2, { s: 0 }) + snowBand(WHITE, 252) + dots(WHITE, 1.4, 18)) + crew(t.c1, t.c2) + ribHem(g, t.c2, 330));
  T('cardigan', 'Cardigan', '#7fe0c9', WHITE, { sleeve: 'long', hem: 334, rib: true }, (t, g, cfg) => P(`M${g.L(14)} 174L${g.R(14)} 174L150 236Z`, t.c2, { w: 2 }) + crew(t.c2) + S('M136 174L150 236L164 174', shade(t.c1, -.2), 5) + S('M150 236L150 332', INK, 2) + buttons(t.c2, 246, 316, 4, 154) + sidePockets(g, t.c1, 300));
  T('school-cardigan', 'Back-to-school cardigan', '#1b2f7a', '#ffb020', { sleeve: 'long', hem: 334, rib: true, ribC: 'c2' }, (t, g) => P(`M${g.L(14)} 174L${g.R(14)} 174L150 236Z`, WHITE, { w: 2 }) + collar(WHITE, false) + S('M136 174L150 236L164 174', t.c2, 5) + S('M150 236L150 332', INK, 2) + buttons(t.c2, 246, 316, 4, 154) + GFX.crest(t.c2));
  T('sweater-vest', 'Sweater vest', '#1b2f7a', WHITE, { sleeve: 'long', sleeveC: 'c2', cuff: 'shirt', shirt: WHITE }, (t, g) => P('M128 174L150 214L172 174Z', t.c2, { w: 2 }) + collar(t.c2, false) + S('M128 174L150 216L172 174', shade(t.c1, -.2), 5) + S(`M${g.L(g.sh - 6)} 196Q${g.L(g.sh - 20)} 222 ${g.L(g.sh - 22)} 240M${g.R(g.sh - 6)} 196Q${g.R(g.sh - 20)} 222 ${g.R(g.sh - 22)} 240`, shade(t.c1, -.25), 4));
  T('school-sweater', 'School V-neck sweater', '#c81e3a', WHITE, { sleeve: 'long', hem: 334, rib: true }, (t, g) => P('M128 174L150 214L172 174Z', t.c2, { w: 2 }) + collar(t.c2, false) + P('M146 188L154 188L156 212L150 216L144 212Z', '#1b2f7a', { w: 1.4 }) + S('M128 174L150 216L172 174', shade(t.c1, -.2), 5) + ribHem(g, shade(t.c1, -.12), 330));
  /* shirts */
  T('button-up', 'Button-up shirt', '#b8e6ff', WHITE, { sleeve: 'long', cuff: 'shirt', shirt: '#b8e6ff' }, (t) => collar(t.c1) + buttons(t.c2, 204, 316, 5));
  T('short-sleeve-shirt', 'Short-sleeve shirt', '#ffc1d9', WHITE, {}, (t) => collar(t.c1) + buttons(t.c2, 204, 316, 5) + chestPocket(176, t.c1));
  T('flannel', 'Flannel shirt', '#c81e3a', BLACK, { sleeve: 'long', cuff: 'shirt', shirt: '#c81e3a' }, (t, g, cfg) => inTorso(g, 330, cfg, 'fn', plaid(t.c2, t.c1)) + collar(t.c1) + buttons('#e8dcc6', 204, 316, 5) + chestPocket(126, t.c1, true) + chestPocket(174, t.c1, true));
  T('polo', 'Polo shirt', '#4cd964', WHITE, {}, (t) => collar(t.c1, false) + placket(t.c1, 222, 3));
  T('school-polo', 'School polo', WHITE, '#1b2f7a', {}, (t) => collar(t.c1, false) + placket(t.c1, 222, 3) + GFX.crest(t.c2));
  T('overshirt', 'Overshirt', '#c8a77e', '#363c45', { sleeve: 'long', cuff: 'shirt', shirt: '#c8a77e' }, (t, g, cfg) => open(g, 330, t.c2, t.c1, sk(cfg)) + chestPocket(126, t.c1, true) + chestPocket(174, t.c1, true));
  T('camp-shirt', 'Camp collar shirt', '#e8dcc6', '#1f9d55', {}, (t, g, cfg) => inTorso(g, 330, cfg, 'cp', stripesV(t.c2, 110, 26, 5)) + P('M128 174L150 210L172 174Z', sk(cfg), { w: 2 }) + P('M126 174L150 210L140 214L118 186Z', t.c1, { w: 2 }) + P('M174 174L150 210L160 214L182 186Z', t.c1, { w: 2 }) + buttons(t.c2, 222, 316, 4));
  T('beach-shirt', 'Tropical beach shirt', '#2a9df4', '#4cd964', {}, (t, g, cfg) => inTorso(g, 330, cfg, 'bc', leaves(t.c2) + dots('#ffe14d', 2.2, 26)) + P('M128 174L150 210L172 174Z', sk(cfg), { w: 2 }) + P('M126 174L150 210L140 214L118 186Z', t.c1, { w: 2 }) + P('M174 174L150 210L160 214L182 186Z', t.c1, { w: 2 }) + buttons(WHITE, 222, 316, 4));
  T('holiday-pj-top', 'Cozy pajama top', '#c81e3a', WHITE, { sleeve: 'long', cuff: 'shirt', shirt: WHITE }, (t, g, cfg) => inTorso(g, 330, cfg, 'pj', checks(t.c2)) + P('M128 174L150 210L172 174Z', sk(cfg), { w: 2 }) + P('M126 174L150 210L140 214L118 186Z', t.c2, { w: 2 }) + P('M174 174L150 210L160 214L182 186Z', t.c2, { w: 2 }) + buttons(t.c2, 222, 316, 4) + chestPocket(176, t.c2));
  /* jackets */
  T('denim-jacket', 'Denim jacket', '#2a9df4', WHITE, { sleeve: 'long', hem: 326 }, (t, g, cfg) => { const st = shade(t.c1, .35); return open(g, 326, t.c2, t.c1, sk(cfg)) + [-1, 1].map(s => { const X = x => f(150 + s * x); return P(`M${X(30)} 226L${X(50)} 226L${X(50)} 240L${X(40)} 244L${X(30)} 240Z`, shade(t.c1, -.25), { w: 1.6 }) + S(`M${X(32)} 236L${X(48)} 236`, st, 1, { dash: '2 2' }) + C(150 + s * 40, 238, 1.8, '#c9a774', { w: .8 }); }).join('') +
    S(`M${g.L(g.sh - 8)} 212L${g.L(g.wa + 2)} 292M${g.R(g.sh - 8)} 212L${g.R(g.wa + 2)} 292`, st, 1.1, { dash: '3 2', op: .8 }) + S(`M${g.L(g.hip - 2)} 316L${g.R(g.hip - 2)} 316`, st, 1.1, { dash: '3 2' }); });
  T('bomber', 'Bomber jacket', '#0f5d3a', '#363c45', { sleeve: 'long', hem: 332, rib: true, ribC: 'c2', puffy: true, over: t => P('M126 168Q150 176 174 168L176 184Q150 192 124 184Z', t.c2, { w: 2 }) }, (t, g) => zip(186, 330) + ribHem(g, t.c2, 328) + sidePockets(g, t.c1, 292));
  T('varsity', 'Varsity jacket', '#1b2f7a', '#e8dcc6', { sleeve: 'long', sleeveC: 'c2', rib: true, ribC: 'c1' }, (t, g) => S('M127 175Q150 196 173 175', BLACK, 7) + S('M127 179Q150 200 173 179', t.c2, 1.4) + S('M150 190L150 324', INK, 2) + buttons(t.c2, 214, 304, 4, 155) + ribHem(g, BLACK, 324) + letter('P', t.c2, g.L(26)));
  T('pf-varsity', 'Pulsebox varsity', BLACK, '#c6ff3d', { sleeve: 'long', sleeveC: '#f4f5f7', rib: true, ribC: 'c2', unlock: true }, (t, g) => S('M127 175Q150 196 173 175', t.c2, 7) + S('M150 190L150 324', INK, 2) + buttons(t.c2, 214, 304, 4, 155) + ribHem(g, t.c2, 324) + PB_MARK(g.L(26), 230, 1));
  T('windbreaker', 'Windbreaker', '#2a9df4', '#ffe14d', { sleeve: 'long', hem: 334, puffy: true, over: t => stand(t.c2) + zip(168, 200) }, (t, g, cfg) => inTorso(g, 334, cfg, 'wb', P('M0 160L300 160L300 214L0 250Z', t.c2, { s: 0 }) + S('M0 250L300 214', INK, 2)) + zip(186, 332));
  T('puffer', 'Puffer jacket', '#ff7a2e', '#363c45', { sleeve: 'long', hem: 334, puffy: true, over: t => P('M124 164Q150 154 176 164L178 186Q150 194 122 186Z', shade(t.c1, -.05), { w: 2.2 }) }, (t, g, cfg) => inTorso(g, 334, cfg, 'pf', quilt(shade(t.c1, -.2))) + zip(186, 332));
  T('scarf-puffer', 'Puffer with scarf', '#2a9df4', '#ff3b47', { sleeve: 'long', hem: 334, puffy: true, over: t => P('M122 166Q150 180 178 166L180 186Q150 200 120 186Z', t.c2, { w: 2.2 }) + P('M160 184L176 186L172 244L156 244Z', t.c2, { w: 2 }) + S('M158 236L172 236M158 240L172 240', shade(t.c2, -.25), 1.2) }, (t, g, cfg) => inTorso(g, 334, cfg, 'sp', quilt(shade(t.c1, -.2))) + zip(186, 332));
  T('coach-jacket', 'Snap jacket', BLACK, WHITE, { sleeve: 'long', hem: 332, rib: true }, (t) => collar(t.c1) + buttons(t.c2, 206, 312, 5) + letter('P', t.c2, 176, 226, 16));
  T('track-jacket', 'Track jacket', '#2459d6', WHITE, { sleeve: 'long', hem: 332, rib: true, sleeveDraw: sleeveStripes('c2', 2), over: t => stand(t.c1) + S('M126 172Q150 180 174 172', t.c2, 2.4) }, (t, g) => zip(186, 330) + S(`M${g.L(g.sh - 10)} 210L${g.L(g.wa + 2)} 326M${g.R(g.sh - 10)} 210L${g.R(g.wa + 2)} 326`, t.c2, 3));
  T('pf-track', 'Pulsebox track top', '#363c45', '#29e0ff', { sleeve: 'long', hem: 332, rib: true, unlock: true, sleeveDraw: sleeveStripes('c2', 2), over: t => stand(t.c1) }, (t) => zip(186, 330) + PB_MARK(176, 214, .8));
  T('arcade-jacket', 'Arcade jacket', BLACK, '#29e0ff', { sleeve: 'long', hem: 332, rib: true, unlock: true, sleeveDraw: sleeveStripes('c2', 1), over: t => stand(t.c1) }, (t, g) => zip(186, 330) + S(`M${g.L(g.sh - 8)} 200L${g.L(g.wa + 2)} 326M${g.R(g.sh - 8)} 200L${g.R(g.wa + 2)} 326`, t.c2, 2.4) + GFX.buddy('#ff2e88').replace(/132/g, '108').replace(/140/g, '116').replace(/154/g, '130').replace(/142/g, '118'));
  /* coats (long, over the trousers) */
  T('parka', 'Parka', '#0f5d3a', '#e8dcc6', { sleeve: 'long', hem: 396, puffy: true, over: t => P('M118 172Q150 150 182 172Q190 188 176 196Q150 206 124 196Q110 188 118 172Z', t.c2, { w: 2.2 }) }, (t, g) => zip(194, 392) + chestPocket(g.L(28), t.c1, true) + chestPocket(g.R(28), t.c1, true) + S(`M${g.L(g.wa)} 300Q150 306 ${g.R(g.wa)} 300`, shade(t.c1, -.3), 2));
  T('long-coat', 'Wool coat', '#c8a77e', '#363c45', { sleeve: 'long', hem: 400 }, (t, g, cfg) => P('M128 174L150 226L172 174Z', t.c2, { w: 2 }) + crew(t.c2) + lapels(t.c1) + buttons(shade(t.c1, -.35), 262, 330, 3, 140) + buttons(shade(t.c1, -.35), 262, 330, 3, 162) + sidePockets(g, t.c1, 340));
  T('duffle-coat', 'Toggle coat', '#1b2f7a', '#c8a77e', { sleeve: 'long', hem: 396 }, (t, g) => hood(t.c1, null) + S('M150 198L150 394', INK, 2) + [220, 256, 292].map(y => `<rect x="143" y="${y}" width="14" height="5" rx="2.5" fill="${t.c2}" stroke="${INK}" stroke-width="1.2"/>`).join('') + sidePockets(g, t.c1, 330));
  T('raincoat', 'Raincoat', '#ffe14d', '#5f6873', { sleeve: 'long', hem: 396 }, (t, g) => hood(t.c1, null) + S('M150 198L150 394', INK, 2) + buttons(t.c2, 214, 370, 5) + sidePockets(g, t.c1, 330));
  T('lab-coat', 'Lab coat', WHITE, '#2a9df4', { sleeve: 'long', hem: 400 }, (t, g, cfg) => open(g, 400, t.c2, t.c1, sk(cfg)) + chestPocket(g.R(28), t.c1) + S(`M${g.R(26)} 210L${g.R(26)} 228`, '#2a9df4', 3) + sidePockets(g, t.c1, 340));
  T('blazer', 'Smart blazer', '#1b2f7a', WHITE, { sleeve: 'long', hem: 334, cuff: 'shirt', shirt: WHITE }, (t, g) => P('M131 175L150 246L169 175Z', t.c2, { w: 2 }) + collar(t.c2, false) + lapels(t.c1) + S('M150 252L148 334', INK, 2) + buttons(shade(t.c1, .2), 266, 294, 2) + sidePockets(g, t.c1, 302) + GFX.crest('#ffb020').replace(/184/g, '112').replace(/198/g, '126').replace(/188/g, '116').replace(/194/g, '122').replace(/191/g, '119'));
  T('ghost-poncho', 'Friendly ghost poncho', WHITE, '#ffc1d9', { sleeve: 'long', hem: 352 }, (t) => GFX.ghost(t.c2));
  /* suits (exclusive): tailored jackets with a proper collar, lapels cut to a single button, seams that shape the waist,
     pocket flaps and a pocket square, and an open hem that shows the trousers.
     o: lap 'notch' | 'peak' | 'shawl', satin, vest, bow, skinny (tie), knit (tie pattern), square (pocket square), pin, double */
  const suit = (o = {}) => (t, g, cfg) => {
    const SH = o.shirt || WHITE, both = fn => [-1, 1].map(s => fn(x => f(150 + s * x), s)).join(''), dark = lum(t.c1) < .2, seam = dark ? shade(t.c1, .24) : shade(t.c1, -.35), edge = shade(t.c1, dark ? .3 : .2);
    const lapC = o.satin ? shade(t.c1, .2) : shade(t.c1, .07), by = o.double ? 270 : 264, trouser = (cfg && cfg.bottom && cfg.bottom.c1) || (BOTTOMS[cfg && cfg.bottom && cfg.bottom.id] || {}).c1 || t.c1;
    /* the shirt */
    let s = P(`M130 174L150 ${by}L170 174Z`, SH, { w: 2 });
    if (o.bow) s += [206, 220, 234].map(y => C(150, y, 1.7, o.studs || '#1a1d23', { s: 0 })).join('') + S('M143 200L146.5 238M157 200L153.5 238', shade(SH, -.14), 1.2);
    /* the waistcoat sits over the shirt, under the jacket */
    if (o.vest) s += both(X => P(`M${X(17)} 200L${X(12)} 206L${X(0)} 232L${X(0)} ${by + 4}L${X(12)} 250Z`, shade(t.c1, -.12), { w: 1.8 })) + [240, 252].map(y => C(150, y, 1.7, edge, { w: .8 })).join('');
    /* tie or bow tie, then the shirt collar over it */
    if (!o.bow) { const w = o.skinny ? 4.2 : 6.4, end = o.vest ? 236 : by - 8, blade = `M147.4 199L152.6 199L${150 + w} ${end - 12}L150 ${end}L${150 - w} ${end - 12}Z`;
      s += P(blade, t.c2, { w: 1.8 }) + (o.knit ? clipTo(cfg._uid + 'tie', blade, [204, 213, 222, 231, 240, 249].map(y => S(`M140 ${y + 6}L160 ${y - 6}`, shade(t.c2, .42), 2.2)).join('')) + P(blade, 'none', { w: 1.8 }) : S(`M${150 - w * .35} 204L${150 - w * .55} ${end - 16}`, shade(t.c2, .32), 1.3, { op: .8 })) + P('M144.5 188L155.5 188L153 200L147 200Z', t.c2, { w: 1.8 });
      if (o.clip) s += `<rect x="144" y="226" width="12" height="2.6" rx="1" fill="#dfe5ee" stroke="${INK}" stroke-width=".9"/>`; }
    s += both(X => P(`M${X(19)} 172L${X(0)} 189L${X(9)} 201L${X(21)} 181Z`, SH, { w: 1.8 }));
    if (o.bow) s += both(X => P(`M${X(1)} 191Q${X(8)} 183 ${X(15)} 183Q${X(17)} 191 ${X(15)} 199Q${X(8)} 199 ${X(1)} 191Z`, t.c2, { w: 1.7 }) + S(`M${X(4)} 191L${X(11)} 188.5M${X(4)} 192L${X(11)} 194`, shade(t.c2, .35), 1.1)) + `<rect x="146.6" y="187" width="6.8" height="8" rx="2" fill="${shade(t.c2, .12)}" stroke="${INK}" stroke-width="1.5"/>`;
    /* lapels */
    s += both(X => o.lap === 'shawl' ? P(`M${X(19)} 172Q${X(35)} 184 ${X(32)} 210Q${X(24)} 242 ${X(4)} ${by + 2}L${X(.5)} ${by}L${X(20)} 176Z`, lapC, { w: 2 }) + S(`M${X(25)} 184Q${X(28)} 208 ${X(12)} 242`, shade(lapC, .35), 1.8, { op: .7 })
      : P(`M${X(17)} 184L${X(.5)} ${by}L${X(5)} ${by + 2}Q${X(27)} 238 ${X(o.lap === 'peak' ? 39 : 36)} ${o.lap === 'peak' ? 196 : 203}L${X(24)} 204Z`, lapC, { w: 2 }) + P(`M${X(19)} 172L${X(27)} 177L${X(33)} ${o.lap === 'peak' ? 194 : 193}L${X(24)} 204L${X(16)} 186Z`, o.satin ? t.c1 : shade(lapC, .05), { w: 2 }) + S(`M${X(18)} 190L${X(3)} ${by - 6}`, shade(lapC, .3), 1.2, { op: .7 }));
    /* seams that shape the waist, pocket flaps, front edge and open hem */
    s += both(X => S(`M${X(g.wa - 12)} 236Q${X(g.wa - 17)} 270 ${X(g.wa - 13)} 300`, seam, 1.3, { op: .75 }) + P(`M${X(g.wa - 25)} 301L${X(g.wa - 5)} 298L${X(g.wa - 5)} 306L${X(g.wa - 25)} 309Z`, shade(t.c1, dark ? .08 : -.08), { w: 1.6 }));
    if (o.double) s += S(`M${150 - 10} ${by}L${150 - 11} 334`, INK, 2.2) + [[-13, 272], [13, 272], [-13, 292], [13, 292]].map(([x, y]) => C(150 + x + 1, y, 2.5, o.metal || edge, { w: 1.1 })).join('');
    else s += P(`M150 ${by + 22}Q149 318 140 339L160 339Q151 318 150 ${by + 22}Z`, trouser, { s: 0 }) + S(`M140 337Q149 318 150 ${by + 22}Q151 318 160 337`, INK, 2.2) + S(`M150 ${by}L150 ${by + 24}`, INK, 2.2) + C(151, by + 8, 2.6, o.metal || edge, { w: 1.1 });
    /* chest pocket (on the wearer's left), with a folded square */
    const px = g.R(g.sh - 27), py = o.pin ? 232 : o.lap === 'shawl' ? 222 : 220;
    if (o.square) s += P(`M${f(px - 7)} ${py + 1}L${f(px - 5)} ${py - 6}L${f(px - 1)} ${py - 2}L${f(px + 2)} ${py - 8}L${f(px + 6)} ${py}Z`, o.square === 'tie' ? t.c2 : o.square, { w: 1.4 });
    s += P(`M${f(px - 9)} ${py + 1}L${f(px + 8)} ${py - 1.5}L${f(px + 8)} ${py + 2.5}L${f(px - 9)} ${py + 5}Z`, shade(t.c1, dark ? .12 : -.1), { w: 1.3 });
    if (o.pin) s += cfg && cfg.pose === 'tie' ? PB_MARK(176, 256, .84) : PB_MARK(177, 209, .84);
    return s; };
  /* three little buttons on each jacket cuff */
  const cuffButtons = o => (t, g, s, a) => { const c = o.metal || (lum(t.c1) < .2 ? shade(t.c1, .34) : shade(t.c1, .3)), dx = a.wr[0] - a.el[0], dy = a.wr[1] - a.el[1], l = Math.hypot(dx, dy) || 1; return [15, 20.5, 26].map(d => C(a.Wo[0] - dx / l * d - a.nv[0] * 4, a.Wo[1] - dy / l * d - a.nv[1] * 4, 1.6, c, { w: .8 })).join(''); };
  const SUIT = (id, name, c1, c2, o, flags) => T(id, name, c1, c2, Object.assign({ sleeve: 'long', hem: 334, cuff: 'shirt', shirt: o.shirt || WHITE, sleeveDraw: cuffButtons(o) }, flags), suit(o));
  SUIT('suit-classic', 'Tailored suit', '#363c45', '#c81e3a', { lap: 'notch', square: WHITE, knit: true }, { exclusive: true });
  SUIT('suit-three', 'Three-piece suit', '#1b2f7a', '#ffb020', { lap: 'peak', vest: true, square: 'tie', metal: '#f2c94c' }, { exclusive: true });
  SUIT('suit-tux', 'Tuxedo', BLACK, BLACK, { lap: 'shawl', satin: true, bow: true, square: WHITE }, { exclusive: true });
  SUIT('suit-black', 'All-black suit', '#1c1f26', '#0c0d10', { lap: 'peak', shirt: '#2a2e37', square: '#0c0d10', pin: true, skinny: true }, { locked: true });
  SUIT('suit-agent', 'Agent suit', '#14161b', '#08090b', { lap: 'notch', skinny: true, square: WHITE, clip: true }, { locked: true });

  /* ---------- bottoms ---------- */
  const B = (id, name, c1, c2, o, draw) => { BOTTOMS[id] = Object.assign({ name, c1, c2: c2 || WHITE, draw: draw || (() => '') }, o); };
  const fly = col => S('M150 318L150 362', shade(col, -.3), 1.6);
  const seamsJ = (b, g) => { const st = shade(b.c1, .4); return S(`M${g.L(g.hip - 4)} 330Q${g.L(24)} 336 ${g.L(18)} 322M${g.R(g.hip - 4)} 330Q${g.R(24)} 336 ${g.R(18)} 322`, st, 1.2, { dash: '3 2' }) + fly(b.c1) + S(`M${g.L(g.hip - 1)} 320L${g.R(g.hip - 1)} 320`, shade(b.c1, -.25), 1.4); };
  const hemLine = (b, g, wd = 0, col) => S(`M${f(g.L(g.hip - 7 + wd))} ${g.ank - 8}L${f(g.L(6))} ${g.ank - 8}M${f(g.R(g.hip - 7 + wd))} ${g.ank - 8}L${f(g.R(6))} ${g.ank - 8}`, col || shade(b.c1, -.3), 2, { op: .7 });
  const crease = (b, g, y0 = 380) => S(`M${g.L(g.hip / 2 + 2)} ${y0}L${g.L(g.hip / 2 + 3)} ${g.ank - 4}M${g.R(g.hip / 2 + 2)} ${y0}L${g.R(g.hip / 2 + 3)} ${g.ank - 4}`, shade(b.c1, .25), 1.6, { op: .8 });
  const sideStripe = (col, g, y1, w = 4) => S(`M${g.L(g.hip - 1)} 320L${g.L(g.hip - 6)} ${y1}M${g.R(g.hip - 1)} 320L${g.R(g.hip - 6)} ${y1}`, col, w);
  const waistband = (b, g, col) => S(`M${g.L(g.hip - 1)} 322L${g.R(g.hip - 1)} 322`, col || shade(b.c1, -.22), 6, { op: .8 }) + S('M146 324L144 352M154 324L156 352', WHITE, 2);
  const ankleCuff = (b, g, col) => S(`M${g.L(g.hip - 7)} ${g.ank - 7}L${g.L(6)} ${g.ank - 7}M${g.R(g.hip - 7)} ${g.ank - 7}L${g.R(6)} ${g.ank - 7}`, col || shade(b.c1, -.22), 7, { op: .8 });
  const cargo = (b, g, y) => [-1, 1].map(s => P(`M${f(150 + s * (g.hip - 4))} ${y}L${f(150 + s * (g.hip - 22))} ${y}L${f(150 + s * (g.hip - 22))} ${y + 26}L${f(150 + s * (g.hip - 4))} ${y + 26}Z`, shade(b.c1, -.08), { w: 1.6 }) + S(`M${f(150 + s * (g.hip - 4))} ${y + 6}L${f(150 + s * (g.hip - 22))} ${y + 6}`, INK, 1.2)).join('');
  const shortsHem = (b, g, y, col) => S(`M${g.L(g.hip)} ${y - 6}L${g.L(8)} ${y - 6}M${g.R(g.hip)} ${y - 6}L${g.R(8)} ${y - 6}`, col || shade(b.c1, -.25), 2, { op: .7 });
  B('jeans', 'Classic jeans', '#2459d6', null, {}, (b, g) => seamsJ(b, g) + hemLine(b, g));
  B('slim-jeans', 'Slim jeans', BLACK, null, { wd: -3 }, (b, g) => seamsJ(b, g) + hemLine(b, g, -3));
  B('wide-jeans', 'Wide-leg jeans', '#2a9df4', null, { wd: 12 }, (b, g) => seamsJ(b, g) + hemLine(b, g, 12));
  B('cuffed-jeans', 'Rolled jeans', '#1b2f7a', '#b8e6ff', {}, (b, g) => seamsJ(b, g) + S(`M${g.L(g.hip - 7)} ${g.ank - 8}L${g.L(6)} ${g.ank - 8}M${g.R(g.hip - 7)} ${g.ank - 8}L${g.R(6)} ${g.ank - 8}`, b.c2, 10) + S(`M${g.L(g.hip - 7)} ${g.ank - 13}L${g.L(6)} ${g.ank - 13}M${g.R(g.hip - 7)} ${g.ank - 13}L${g.R(6)} ${g.ank - 13}`, INK, 1.4));
  B('joggers', 'Joggers', '#9aa2ad', '#9aa2ad', { wd: -2 }, (b, g) => waistband(b, g) + ankleCuff(b, g) + S(`M${g.L(g.hip - 8)} 400Q${g.L(g.hip / 2)} 410 ${g.L(10)} 396M${g.R(g.hip - 8)} 400Q${g.R(g.hip / 2)} 410 ${g.R(10)} 396`, shade(b.c1, -.22), 1.3, { op: .6 }));
  B('track-pants', 'Track pants', '#1b2f7a', WHITE, {}, (b, g) => waistband(b, g) + sideStripe(b.c2, g, g.ank - 4) + ankleCuff(b, g));
  B('neon-joggers', 'Neon joggers', BLACK, '#c6ff3d', { wd: -2, unlock: true }, (b, g) => waistband(b, g) + sideStripe(b.c2, g, g.ank - 4, 5) + ankleCuff(b, g, b.c2));
  B('cargo-pants', 'Cargo pants', '#c8a77e', null, { wd: 3 }, (b, g) => seamsJ(b, g) + cargo(b, g, 396) + hemLine(b, g, 3));
  B('chinos', 'Chinos', '#e8dcc6', null, {}, (b, g) => fly(b.c1) + crease(b, g) + S(`M${g.L(g.hip - 4)} 326L${g.L(20)} 322M${g.R(g.hip - 4)} 326L${g.R(20)} 322`, shade(b.c1, -.3), 1.4) + hemLine(b, g));
  B('corduroys', 'Corduroys', '#8a6844', null, {}, (b, g, cfg) => { let o = ''; for (let x = -40; x <= 40; x += 5) o += S(`M${150 + x * (g.hip / 40)} 324L${150 + x * ((g.hip - 7) / 40)} ${g.ank - 6}`, shade(b.c1, -.18), 1, { op: .6 }); return `<clipPath id="${cfg._uid}cd"><path d="${legsPath(g)}"/></clipPath><g clip-path="url(#${cfg._uid}cd)">${o}</g>` + fly(b.c1) + hemLine(b, g); });
  B('snow-pants', 'Snow pants', '#a63cf0', '#363c45', { wd: 6 }, (b, g) => S(`M${g.L(g.hip - 10)} 316L${g.L(g.hip - 14)} 240M${g.R(g.hip - 10)} 316L${g.R(g.hip - 14)} 240`, b.c2, 5) + [-1, 1].map(s => E(150 + s * (g.hip / 2 + 2), 440, 12, 18, shade(b.c1, -.12), { w: 1.6 })).join('') + ankleCuff(b, g, b.c2));
  B('wide-trousers', 'Wide trousers', '#363c45', null, { wd: 12 }, (b, g) => fly(b.c1) + crease(b, g, 340));
  B('suit-trousers', 'Suit trousers', '#363c45', null, { exclusive: true }, (b, g) => fly(b.c1) + crease(b, g));
  B('suit-black-trousers', 'All-black trousers', '#1a1d23', null, { locked: true }, (b, g) => S('M151 372L150 330', '#000', 1.4, { op: .6 }) + crease(b, g));
  B('holiday-pj-pants', 'Cozy pajama pants', '#c81e3a', WHITE, { wd: 4 }, (b, g, cfg) => `<clipPath id="${cfg._uid}pp"><path d="${legsPath(g, 0, 4)}"/></clipPath><g clip-path="url(#${cfg._uid}pp)">${checks(b.c2)}${checks(b.c2).replace(/y="(\d+)"/g, (m, y) => `y="${+y + 240}"`)}</g>` + waistband(b, g, b.c2));
  B('chino-shorts', 'Chino shorts', '#c8a77e', null, { to: 420 }, (b, g) => fly(b.c1) + shortsHem(b, g, 420));
  B('denim-shorts', 'Denim shorts', '#2a9df4', null, { to: 408 }, (b, g) => seamsJ(b, g) + S(`M${g.L(g.hip)} 406l4 4l4 -4l4 4l4 -4l4 4l4 -4l4 4M${g.R(g.hip - 32)} 406l4 4l4 -4l4 4l4 -4l4 4l4 -4l4 4`, WHITE, 1.4, { op: .8 }));
  B('cargo-shorts', 'Cargo shorts', '#1f9d55', null, { to: 432 }, (b, g) => fly(b.c1) + cargo(b, g, 380) + shortsHem(b, g, 432));
  B('athletic-shorts', 'Athletic shorts', '#ff3b47', WHITE, { to: 404 }, (b, g) => waistband(b, g) + sideStripe(b.c2, g, 402));
  B('basketball-shorts', 'Basketball shorts', '#1b2f7a', '#ffb020', { to: 442, wd: 8 }, (b, g) => waistband(b, g, b.c2) + sideStripe(b.c2, g, 438, 6) + shortsHem(b, g, 442, b.c2));
  B('jogger-shorts', 'Sweat shorts', '#b8e6ff', WHITE, { to: 414 }, (b, g) => waistband(b, g) + shortsHem(b, g, 414, shade(b.c1, -.2)));
  B('board-shorts', 'Board shorts', '#29e0ff', '#ff7a2e', { to: 434, wd: 4 }, (b, g, cfg) => `<clipPath id="${cfg._uid}bs"><path d="${legsPath(g, 434, 4)}"/></clipPath><g clip-path="url(#${cfg._uid}bs)">${leaves(b.c2).replace(/translate\((\d+) (\d+)\)/g, (m, x, y) => `translate(${x} ${+y + 150})`)}</g>` + S(`M${g.L(g.hip - 1)} 322L${g.R(g.hip - 1)} 322`, b.c2, 6));
  B('shorts-leggings', 'Shorts with leggings', '#ff2e88', BLACK, { to: 404, leggings: true }, (b, g) => waistband(b, g) + shortsHem(b, g, 404));
  const skirt = (len, flare, o = {}) => g => `M${g.L(g.hip - 2)} 312L${g.R(g.hip - 2)} 312L${g.R(g.hip + flare)} ${len}Q150 ${len + 6} ${g.L(g.hip + flare)} ${len}Z`;
  B('pleated-skirt', 'Pleated skirt', '#1b2f7a', null, { skirt: true, skirtPath: skirt(404, 22) }, (b, g) => { let o = ''; for (let i = -3; i <= 3; i++) o += S(`M${150 + i * (g.hip / 4)} 318L${150 + i * ((g.hip + 22) / 4)} 404`, shade(b.c1, -.3), 1.4); return o + S(`M${g.L(g.hip - 2)} 318L${g.R(g.hip - 2)} 318`, shade(b.c1, -.2), 5); });
  B('a-line-skirt', 'A-line skirt', '#1f9d55', null, { skirt: true, skirtPath: skirt(410, 18) }, (b, g) => S(`M${g.L(g.hip - 2)} 318L${g.R(g.hip - 2)} 318`, shade(b.c1, -.2), 5));
  B('midi-skirt', 'Midi skirt', '#a63cf0', null, { skirt: true, skirtPath: skirt(468, 24) }, (b, g) => S(`M${g.L(g.hip - 2)} 318L${g.R(g.hip - 2)} 318`, shade(b.c1, -.2), 5) + S(`M150 330Q146 400 152 466M${g.L(20)} 330Q${g.L(26)} 400 ${g.L(30)} 466`, shade(b.c1, -.2), 1.4, { op: .7 }));
  B('denim-skirt', 'Denim skirt', '#2a9df4', null, { skirt: true, skirtPath: skirt(398, 8) }, (b, g) => seamsJ(b, g) + S('M150 362L150 398', shade(b.c1, -.3), 1.6));
  B('tiered-skirt', 'Tiered skirt', '#ffc1d9', WHITE, { skirt: true, skirtPath: skirt(416, 26) }, (b, g) => S(`M${g.L(g.hip + 6)} 350Q150 358 ${g.R(g.hip + 6)} 350M${g.L(g.hip + 16)} 384Q150 392 ${g.R(g.hip + 16)} 384`, b.c2, 3) + S(`M${g.L(g.hip + 6)} 352Q150 360 ${g.R(g.hip + 6)} 352M${g.L(g.hip + 16)} 386Q150 394 ${g.R(g.hip + 16)} 386`, INK, 1.2));
  B('skirt-leggings', 'Skirt with leggings', '#7b5cff', '#363c45', { skirt: true, leggings: true, skirtPath: skirt(400, 16) }, (b, g) => S(`M${g.L(g.hip - 2)} 318L${g.R(g.hip - 2)} 318`, shade(b.c1, -.2), 5));

  /* ---------- shoes ---------- */
  const SH = (id, name, c1, c2, o, draw) => { SHOES[id] = Object.assign({ name, c1, c2: c2 || WHITE, draw }, o); };
  /* a low shoe: the upper from the ankle down, a sole, toe pointing out */
  const low = (k, o = {}) => { const { x, ank, yb, s } = k, top = ank - (o.high || 4), tx = x + s * 4;
    let d = P(`M${x - 17} ${top}L${x + 17} ${top}L${tx + 19} ${yb - 14}C${tx + 24} ${yb - 8} ${tx + 22} ${yb - 2} ${tx + 12} ${yb - 2}L${tx - 12} ${yb - 2}C${tx - 22} ${yb - 2} ${tx - 24} ${yb - 8} ${tx - 19} ${yb - 14}Z`, o.upper || k.c1);
    if (o.sole !== false) d += P(`M${tx - 22} ${yb - 9}L${tx + 22} ${yb - 9}C${tx + 24} ${yb - 4} ${tx + 22} ${yb + 1} ${tx + 14} ${yb + 1}L${tx - 14} ${yb + 1}C${tx - 22} ${yb + 1} ${tx - 24} ${yb - 4} ${tx - 22} ${yb - 9}Z`, o.sole || WHITE, { w: 2 });
    return d; };
  const laces = (k, n = 2, top) => Array.from({ length: n }, (_, i) => S(`M${k.x - 6} ${(top || k.ank) + 2 + i * 5}L${k.x + 6} ${(top || k.ank) + 2 + i * 5}`, shade(k.c1, -.35), 1.6)).join('');
  const sock = (k, col = WHITE, h = 16) => P(`M${k.x - 15} ${k.ank - h}L${k.x + 15} ${k.ank - h}L${k.x + 17} ${k.yb - 8}L${k.x - 17} ${k.yb - 8}Z`, col, { w: 2 }) + S(`M${k.x - 15} ${k.ank - h + 4}L${k.x + 15} ${k.ank - h + 4}`, shade(col, -.15), 1.4);
  const foot = k => P(`M${k.x - 14} ${k.ank - 4}L${k.x + 14} ${k.ank - 4}L${k.x + 16 + k.s * 4} ${k.yb - 8}Q${k.x + k.s * 4} ${k.yb - 2} ${k.x - 16 + k.s * 4} ${k.yb - 8}Z`, k.skin, { w: 2 });
  const flatSole = (k, col) => P(`M${k.x - 22 + k.s * 4} ${k.yb - 7}L${k.x + 22 + k.s * 4} ${k.yb - 7}L${k.x + 21 + k.s * 4} ${k.yb + 1}L${k.x - 21 + k.s * 4} ${k.yb + 1}Z`, col, { w: 2 });
  SH('sneakers', 'Classic sneakers', WHITE, '#363c45', {}, k => low(k) + S(`M${k.x - 18 + k.s * 4} ${k.yb - 12}Q${k.x + k.s * 4} ${k.yb - 18} ${k.x + 18 + k.s * 4} ${k.yb - 12}`, k.c2, 2.6) + laces(k));
  SH('hi-tops', 'Hi-tops', '#ff3b47', WHITE, {}, k => low(k, { high: 18 }) + C(k.x - k.s * 10, k.ank - 8, 3, k.c2, { w: 1 }) + laces(k, 3, k.ank - 16));
  SH('champion-hitops', 'Champion hi-tops', '#ffb020', WHITE, { unlock: true }, k => low(k, { high: 18 }) + star(k.x, k.yb - 18, 5, k.c2, INK) + laces(k, 3, k.ank - 16));
  SH('runners', 'Runners', '#29e0ff', WHITE, {}, k => low(k, { sole: k.c2 }) + S(`M${k.x - 14 + k.s * 4} ${k.yb - 12}L${k.x + 4 + k.s * 4} ${k.ank + 4}L${k.x + 16 + k.s * 4} ${k.yb - 12}`, k.c2, 2.4) + laces(k));
  SH('skate-shoes', 'Skate shoes', '#363c45', '#c8a77e', {}, k => low(k, { sole: k.c2 }) + S(`M${k.x - 16 + k.s * 4} ${k.yb - 14}Q${k.x + k.s * 4} ${k.yb - 22} ${k.x + 16 + k.s * 4} ${k.yb - 14}`, WHITE, 2) + laces(k));
  SH('slip-ons', 'Slip-ons', '#1b2f7a', WHITE, {}, k => low(k) + P(`M${k.x - 8} ${k.ank - 2}L${k.x + 8} ${k.ank - 2}L${k.x + 10} ${k.ank + 8}L${k.x - 10} ${k.ank + 8}Z`, shade(k.c1, -.2), { w: 1.4 }));
  SH('light-up', 'Light-up sneakers', WHITE, '#29e0ff', { unlock: true }, k => low(k, { sole: k.c2 }) + [-14, -5, 4, 13].map(dx => C(k.x + dx + k.s * 4, k.yb - 4, 2.2, '#fff', { s: 0 })).join('') + E(k.x + k.s * 4, k.yb + 4, 26, 4, k.c2, { s: 0, op: .4 }) + laces(k));
  SH('cleats', 'Cleats', '#c6ff3d', BLACK, {}, k => low(k, { sole: k.c2 }) + [-14, -4, 6, 16].map(dx => P(`M${k.x + dx + k.s * 4 - 3} ${k.yb + 1}L${k.x + dx + k.s * 4 + 3} ${k.yb + 1}L${k.x + dx + k.s * 4} ${k.yb + 6}Z`, k.c2, { w: 1 })).join('') + laces(k));
  SH('loafers', 'Loafers', '#5a3f2a', BLACK, {}, k => low(k, { sole: shade(k.c1, -.4) }) + S(`M${k.x - 10 + k.s * 4} ${k.ank + 8}L${k.x + 10 + k.s * 4} ${k.ank + 8}`, k.c2, 3) + E(k.x - 4 + k.s * 4, k.yb - 18, 6, 2.4, shade(k.c1, .35), { s: 0, op: .6 }));
  SH('dress-shoes', 'Dress shoes', BLACK, '#5a3f2a', { exclusive: true }, k => low(k, { sole: '#000' }) + S(`M${k.x - 6} ${k.ank + 4}L${k.x + 6} ${k.ank + 4}`, k.c2, 1.6) + E(k.x - 4 + k.s * 4, k.yb - 18, 7, 3, shade(k.c1, .45), { s: 0, op: .6 }));
  SH('suit-black-shoes', 'All-black dress shoes', '#0b0c0f', '#0b0c0f', { locked: true, dress: true }, k => low(k, { sole: '#000' }) + E(k.x - 4 + k.s * 4, k.yb - 18, 7, 3, shade(k.c1, .45), { s: 0, op: .6 }));
  SH('ankle-boots', 'Ankle boots', '#8a6844', '#5a3f2a', {}, k => low(k, { high: 26, sole: k.c2 }) + S(`M${k.x - 15} ${k.ank - 18}L${k.x + 15} ${k.ank - 18}`, shade(k.c1, -.25), 2));
  SH('hiking-boots', 'Hiking boots', '#c8a77e', '#5a3f2a', {}, k => low(k, { high: 26, sole: k.c2 }) + laces(k, 4, k.ank - 24) + S(`M${k.x - 17} ${k.yb - 14}L${k.x + 17} ${k.yb - 14}`, k.c2, 3));
  SH('snow-boots', 'Snow boots', '#5f6873', WHITE, {}, k => low(k, { high: 30, sole: shade(k.c1, -.4) }) + P(`M${k.x - 19} ${k.ank - 34}L${k.x + 19} ${k.ank - 34}L${k.x + 18} ${k.ank - 22}L${k.x - 18} ${k.ank - 22}Z`, k.c2, { w: 2 }));
  SH('rain-boots', 'Rain boots', '#ffe14d', '#363c45', {}, k => low(k, { high: 40, sole: k.c2 }) + S(`M${k.x - 10} ${k.ank - 34}L${k.x - 10} ${k.yb - 16}`, shade(k.c1, .4), 3, { op: .7 }));
  SH('socks-sandals', 'Sandals and socks', '#5a3f2a', WHITE, {}, k => sock(k, k.c2) + flatSole(k, k.c1) + S(`M${k.x - 16} ${k.yb - 22}L${k.x + 16} ${k.yb - 22}M${k.x - 16} ${k.yb - 14}L${k.x + 16} ${k.yb - 14}`, k.c1, 4));
  SH('slides-socks', 'Slides and socks', BLACK, WHITE, {}, k => sock(k, k.c2) + flatSole(k, k.c1) + P(`M${k.x - 18} ${k.yb - 22}L${k.x + 18} ${k.yb - 22}L${k.x + 19} ${k.yb - 8}L${k.x - 19} ${k.yb - 8}Z`, k.c1, { w: 2 }));
  SH('summer-sandals', 'Beach sandals', '#ff7a2e', '#c8a77e', {}, k => foot(k) + flatSole(k, k.c2) + S(`M${k.x - 12 + k.s * 4} ${k.yb - 8}L${k.x + k.s * 4} ${k.yb - 16}L${k.x + 12 + k.s * 4} ${k.yb - 8}`, k.c1, 4));
  SH('cozy-slippers', 'Fuzzy slippers', '#ff8fc4', WHITE, {}, k => P(lobesSlipper(k), k.c1) + E(k.x + k.s * 4, k.yb - 16, 12, 5, k.c2, { s: 0, op: .9 }));
  function lobesSlipper(k) { const x = k.x + k.s * 4, y = k.yb - 12; let d = `M${x - 24} ${y}`; for (let i = 1; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI, px = x + Math.cos(a) * 24, py = y + Math.sin(a) * 14; d += `Q${f(x + Math.cos(a - .2) * 28)} ${f(y + Math.sin(a - .2) * 18)} ${f(px)} ${f(py)}`; } return d + `L${x + 22} ${k.yb}L${x - 22} ${k.yb}Z`; }
})();
