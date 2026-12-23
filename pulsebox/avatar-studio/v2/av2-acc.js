/* ==========================================================================
   Avatar Studio, new style: accessories, in the same slots and with the same
   ids as the current creator (eyes, face, ear, neck, wrist, back, pet,
   float), plus face details. Head items use head coordinates (head oval y 50
   to 153, ears at y 104); the rest use body coordinates (shoulders at y 182,
   feet at g.foot).
   ========================================================================== */
(function () {
  const A = typeof module !== 'undefined' ? require('./av2.js') : window.AV2;
  const { P, S, E, C, f, shade, lum, lobes, star, INK, PB_MARK } = A._k;
  const ACC = A.ACC, DETAILS = A.DETAILS;
  const WHITE = '#f4f5f7';
  const add = (slot, id, name, c1, c2, draw, o) => { ACC[id] = Object.assign({ slot, name, c1, c2: c2 || WHITE, draw }, o || {}); };
  const gy = 89;   /* top of the glasses */

  /* ---------- eyes: glasses and goggles (head) ---------- */
  const arms = (col, w = 2.2) => S(`M111 ${gy + 7}L118 ${gy + 6}M189 ${gy + 7}L182 ${gy + 6}`, col, w);
  const lensPair = (shape, frame, fill, fop, w = 2.4) => [-1, 1].map(s => { const x = 150 + s * 18; return shape(x, frame, fill, fop, w); }).join('');
  const roundL = (x, fr, fill, op, w) => `<circle cx="${x}" cy="${gy + 9}" r="12" fill="${fill}" fill-opacity="${op}" stroke="${fr}" stroke-width="${w}"/>`;
  const rectL = (x, fr, fill, op, w) => `<rect x="${x - 14}" y="${gy}" width="28" height="18" rx="4" fill="${fill}" fill-opacity="${op}" stroke="${fr}" stroke-width="${w}"/>`;
  const catL = (x, fr, fill, op, w) => { const s = x < 150 ? -1 : 1; return `<path d="M${x - 14} ${gy + 4}Q${x} ${gy - 2} ${x + 14} ${gy + 4}L${x + s * 18} ${gy - 4}Q${x + s * 14} ${gy + 18} ${x} ${gy + 18}Q${x - s * 14} ${gy + 18} ${x - s * 14} ${gy + 4}Z" fill="${fill}" fill-opacity="${op}" stroke="${fr}" stroke-width="${w}" stroke-linejoin="round"/>`; };
  const dropL = (x, fr, fill, op, w) => `<path d="M${x - 14} ${gy + 2}Q${x} ${gy - 1} ${x + 14} ${gy + 2}Q${x + 13} ${gy + 20} ${x} ${gy + 20}Q${x - 13} ${gy + 20} ${x - 14} ${gy + 2}Z" fill="${fill}" fill-opacity="${op}" stroke="${fr}" stroke-width="${w}"/>`;
  const glint = () => S(`M${126} ${gy + 14}L${134} ${gy + 6}M${162} ${gy + 14}L${170} ${gy + 6}`, '#fff', 1.6, { op: .5 });
  const bridge = (col, w = 2.2) => S(`M146 ${gy + 7}Q150 ${gy + 4} 154 ${gy + 7}`, col, w);
  const clear = { see: true };
  add('eyes', 'glasses-round', 'Round glasses', '#363c45', null, k => arms(k.c1) + bridge(k.c1) + lensPair(roundL, k.c1, '#fff', .14), clear);
  add('eyes', 'glasses-square', 'Square glasses', '#1b2f7a', null, k => arms(k.c1) + bridge(k.c1) + lensPair(rectL, k.c1, '#fff', .14, 3), clear);
  add('eyes', 'glasses-cat', 'Upswept glasses', '#c81e3a', null, k => arms(k.c1) + bridge(k.c1) + lensPair(catL, k.c1, '#fff', .14, 2.6), clear);
  add('eyes', 'glasses-rimless', 'Rimless glasses', '#c0c7d0', null, k => arms(k.c1, 1.4) + bridge(k.c1, 1.6) + lensPair(rectL, '#c0c7d0', '#e8f4ff', .25, .8), clear);
  add('eyes', 'shades-black', 'Blacked-out shades', '#121418', '#0b0c0f', k => arms(k.c1, 3.2) + bridge(k.c1, 3) + lensPair(rectL, k.c1, k.c2, 1, 3.4) + glint());
  add('eyes', 'sun-aviator', 'Teardrop sunglasses', '#ffb020', '#2459d6', k => arms(k.c1) + S(`M144 ${gy + 3}Q150 ${gy} 156 ${gy + 3}`, k.c1, 2.2) + lensPair(dropL, k.c1, k.c2, .95) + glint());
  add('eyes', 'sun-round', 'Round sunglasses', BLACK(), '#363c45', k => arms(k.c1) + bridge(k.c1) + lensPair(roundL, k.c1, k.c2, 1) + glint());
  add('eyes', 'sun-beach', 'Beach sunglasses', '#ff8fc4', '#ff7a2e', k => arms(k.c1, 3) + bridge(k.c1, 3) + lensPair(rectL, k.c1, k.c2, .9, 4) + glint());
  add('eyes', 'sun-shield', 'Shield shades', WHITE, '#7b5cff', k => P(`M112 ${gy + 2}Q150 ${gy - 6} 188 ${gy + 2}L186 ${gy + 14}Q170 ${gy + 22} 156 ${gy + 14}L150 ${gy + 10}L144 ${gy + 14}Q130 ${gy + 22} 114 ${gy + 14}Z`, k.c2, { s: k.c1, w: 2.6 }) + S(`M120 ${gy + 12}L134 ${gy + 2}`, '#fff', 2, { op: .5 }));
  add('eyes', 'party-stars', 'Star party glasses', '#ff2e88', '#ffe14d', k => arms(k.c1) + [132, 168].map(x => star(x, gy + 9, 17, k.c1, INK) + star(x, gy + 9, 9, k.c2)).join(''));
  add('eyes', 'glasses-3d', '3D movie glasses', WHITE, null, k => arms(k.c1, 3) + `<rect x="116" y="${gy}" width="68" height="20" rx="3" fill="${k.c1}" stroke="${INK}" stroke-width="2"/>` + `<rect x="121" y="${gy + 4}" width="24" height="12" rx="2" fill="#ff3b47" opacity=".85"/><rect x="155" y="${gy + 4}" width="24" height="12" rx="2" fill="#29e0ff" opacity=".85"/>`);
  add('eyes', 'pixel-shades', 'Pixel shades', BLACK(), null, k => { let o = `<rect x="112" y="${gy}" width="76" height="6" fill="${k.c1}"/>`; for (const [x, y] of [[118, 6], [124, 6], [130, 6], [136, 6], [118, 12], [124, 12], [130, 12], [156, 6], [162, 6], [168, 6], [174, 6], [162, 12], [168, 12], [174, 12]]) o += `<rect x="${x}" y="${gy + y}" width="6" height="6" fill="${k.c1}"/>`; return o + `<rect x="120" y="${gy + 7}" width="4" height="4" fill="#fff"/><rect x="164" y="${gy + 7}" width="4" height="4" fill="#fff"/>`; }, { unlock: true });
  add('eyes', 'sport-goggles', 'Sport goggles', '#ff7a2e', '#29e0ff', k => S(`M106 ${gy + 8}L194 ${gy + 8}`, k.c1, 6) + P(`M114 ${gy}Q150 ${gy - 6} 186 ${gy}L184 ${gy + 18}Q150 ${gy + 24} 116 ${gy + 18}Z`, k.c2, { s: k.c1, w: 3, op: .9 }) + glint());
  add('eyes', 'swim-goggles', 'Swim goggles', '#2a9df4', '#7fe0c9', k => S(`M108 ${gy + 8}L194 ${gy + 8}`, k.c1, 4) + lensPair((x, fr, fill) => `<ellipse cx="${x}" cy="${gy + 9}" rx="13" ry="10" fill="${fill}" fill-opacity=".8" stroke="${fr}" stroke-width="3"/>`, k.c1, k.c2) + bridge(k.c1, 3) + glint());
  function BLACK() { return '#1a1d23'; }

  /* ---------- face stickers (head, on the cheek) ---------- */
  const cheek = (inner, x = 172, y = 122, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})">${inner}</g>`;
  add('face', 'sticker-star', 'Star sticker', '#ffe14d', null, k => cheek(star(0, 0, 7, k.c1, INK)));
  add('face', 'sticker-heart', 'Heart sticker', '#ff2e88', null, k => cheek(P('M0 5C-8 -1 -6 -7 -2 -6C0 -6 0 -4 0 -4C0 -4 0 -6 2 -6C6 -7 8 -1 0 5Z', k.c1, { w: 1.4 })));
  add('face', 'sticker-bolt', 'Lightning sticker', '#29e0ff', null, k => cheek(P('M2 -8L-5 1L0 1L-2 8L5 -1L0 -1Z', k.c1, { w: 1.4 })));
  add('face', 'sticker-smile', 'Smiley sticker', '#ffe14d', null, k => cheek(C(0, 0, 6.5, k.c1, { w: 1.4 }) + C(-2.2, -1.6, .9, INK, { s: 0 }) + C(2.2, -1.6, .9, INK, { s: 0 }) + S('M-3 1.6Q0 4.4 3 1.6', INK, 1)));
  add('face', 'sticker-pulse', 'Pulsebox sticker', '#c6ff3d', null, () => cheek(PB_MARK(0, 0, .5)), { unlock: true });
  add('face', 'plaster', 'Bandage plaster', '#e8dcc6', null, k => cheek(`<rect x="-9" y="-3.5" width="18" height="7" rx="3" fill="${k.c1}" stroke="${INK}" stroke-width="1.2"/><rect x="-3" y="-3.5" width="6" height="7" fill="${shade(k.c1, -.12)}"/>`, 172, 120, -20));
  add('face', 'cheek-stripes', 'Team cheek stripes', '#2459d6', WHITE, k => [126, 174].map(x => S(`M${x - 6} 120L${x + 6} 120`, k.c1, 3) + S(`M${x - 6} 125L${x + 6} 125`, k.c2, 3)).join(''));
  add('face', 'sparkle-freckles', 'Sparkle freckles', '#f2c94c', null, k => [[126, 116], [131, 121], [124, 123], [174, 116], [169, 121], [176, 123]].map(([x, y]) => star(x, y, 2, k.c1)).join(''));
  add('face', 'sticker-snow', 'Snowflake sticker', '#b8e6ff', null, k => cheek(S('M0 -7L0 7M-6 -3.5L6 3.5M-6 3.5L6 -3.5', INK, 3.4) + S('M0 -7L0 7M-6 -3.5L6 3.5M-6 3.5L6 -3.5', k.c1, 1.8)));
  add('face', 'sticker-pumpkin', 'Pumpkin sticker', '#ff7a2e', null, k => cheek(E(0, 1, 7, 6, k.c1, { w: 1.2 }) + S('M0 -5L1 -8', '#1f9d55', 2)));

  /* ---------- ears (head, hanging from both ear lobes) ---------- */
  const lobesAt = fn => [[111, 115], [189, 115]].map(([x, y]) => fn(x, y)).join('');
  add('ear', 'ear-studs', 'Stud earrings', '#29e0ff', null, k => lobesAt((x, y) => C(x, y, 2.6, k.c1, { w: 1 }) + C(x - .8, y - .8, .8, '#fff', { s: 0 })));
  add('ear', 'ear-stars', 'Star studs', '#f2c94c', null, k => lobesAt((x, y) => star(x, y, 4, k.c1, INK)));
  add('ear', 'ear-hoops', 'Hoop earrings', '#f2c94c', null, k => lobesAt((x, y) => `<circle cx="${x}" cy="${y + 7}" r="7" fill="none" stroke="${INK}" stroke-width="3.4"/><circle cx="${x}" cy="${y + 7}" r="7" fill="none" stroke="${k.c1}" stroke-width="2"/>`));
  add('ear', 'ear-dangles', 'Drop earrings', '#c0c7d0', '#ff2e88', k => lobesAt((x, y) => S(`M${x} ${y}L${x} ${y + 8}`, k.c1, 1.6) + P(`M${x} ${y + 7}L${x + 4} ${y + 13}L${x} ${y + 19}L${x - 4} ${y + 13}Z`, k.c2, { w: 1.2 })));
  add('ear', 'ear-cuff', 'Ear cuff', '#c0c7d0', null, k => S('M106 98Q104 104 107 110M194 98Q196 104 193 110', INK, 3.6) + S('M106 98Q104 104 107 110M194 98Q196 104 193 110', k.c1, 2));

  /* ---------- neck (body; scarves sit in front of the neck) ---------- */
  const chainD = 'M134 178Q150 216 166 178';
  const chain = (col, link = true) => S(chainD, shade(col, -.4), 4.6) + S(chainD, col, 3, link ? { dash: '3 1.4' } : {});
  const N = (id, name, c1, c2, body, over, o) => add('neck', id, name, c1, c2, k => ({ body: body ? body(k) : '', over: over ? over(k) : '' }), o);
  N('chain', 'Chain necklace', '#f2c94c', null, k => chain(k.c1));
  N('silver-chain', 'Silver chain', '#d8dee6', null, k => chain(k.c1));
  N('star-pendant', 'Star pendant', '#c0c7d0', '#f2c94c', k => S(chainD, k.c1, 1.8) + star(150, 202, 7, k.c2, INK));
  N('beaded', 'Beaded necklace', '#29e0ff', '#ffe14d', k => Array.from({ length: 11 }, (_, i) => { const t = i / 10, x = 134 + 32 * t, y = 178 + Math.sin(t * Math.PI) * 18; return C(x, y, 2.6, i % 2 ? k.c2 : k.c1, { w: .9 }); }).join(''));
  N('shell-necklace', 'Shell necklace', '#8a6844', '#ffc1d9', k => S(chainD, k.c1, 1.6) + P('M144 198Q150 188 156 198Q150 206 144 198Z', k.c2, { w: 1.2 }) + S('M150 192L150 202M147 194L148 202M153 194L152 202', shade(k.c2, -.3), .8));
  N('lights-necklace', 'Twinkle light necklace', '#1f9d55', null, k => S(chainD, k.c1, 1.8) + ['#ff3b47', '#ffe14d', '#29e0ff', '#ff2e88', '#4cd964'].map((c, i) => { const t = (i + .5) / 5, x = 134 + 32 * t, y = 178 + Math.sin(t * Math.PI) * 18; return E(x, y + 3, 2.2, 3.4, c, { w: .9 }); }).join(''));
  const scarf = (k, o = {}) => { let d = P('M124 166Q150 182 176 166L178 188Q150 202 122 188Z', k.c1, { w: 2.2 }) + P('M156 186L172 188L168 248L152 246Z', k.c1, { w: 2 });
    if (o.stripes) d += S('M124 174Q150 190 176 174', k.c2, 3) + S('M155 206L170 208M154 226L169 228', k.c2, 3);
    if (o.candy) d += S('M128 170L136 190M140 174L148 194M152 176L160 196M164 172L172 190', k.c2, 3) + S('M154 196L170 206M153 216L169 226M152 236L168 246', k.c2, 3);
    if (o.knit) d += S('M130 176L130 186M140 180L140 192M150 182L150 194M160 180L160 192M170 176L170 186', shade(k.c1, -.2), 1.2);
    if (o.chunky) d = P('M118 162Q150 184 182 162L186 194Q150 212 114 194Z', k.c1, { w: 2.4 }) + S('M120 176Q150 196 182 176', k.c2, 4) + P('M154 192L174 194L170 254L150 252Z', k.c1, { w: 2 }) + S('M150 246L170 248', k.c2, 4);
    return d + S('M153 244L151 252M158 245L157 253M163 245L163 253M168 246L169 254', shade(k.c1, -.2), 1.4); };
  N('scarf-knit', 'Knit scarf', '#ffb020', '#ff7a2e', null, k => scarf(k, { knit: true }));
  N('scarf-striped', 'Striped scarf', '#2459d6', '#ffe14d', null, k => scarf(k, { stripes: true }));
  N('scarf-winter', 'Chunky winter scarf', '#c81e3a', WHITE, null, k => scarf(k, { chunky: true }));
  N('scarf-candy', 'Candy-cane scarf', '#ff3b47', WHITE, null, k => scarf({ c1: WHITE, c2: k.c1 }, { candy: true }));
  N('bow-tie', 'Bow tie', '#c81e3a', null, null, k => P('M136 180L150 186L164 180L164 194L150 188L136 194Z', k.c1, { w: 1.6 }) + C(150, 187, 3.2, shade(k.c1, .2), { w: 1 }));
  N('necktie', 'Necktie', '#1b2f7a', '#ffb020', k => P('M144 180L156 180L154 192L146 192Z', k.c1, { w: 1.6 }) + P('M146 192L154 192L159 238L150 250L141 238Z', k.c1, { w: 1.6 }) + S('M146 206L156 200M145 222L157 216M144 238L156 232', k.c2, 2));
  const medal = (k, ribbon) => S('M132 176L146 214M168 176L154 214', INK, 6) + S('M132 176L146 214M168 176L154 214', ribbon, 4) + C(150, 222, 10, k.c1, { w: 2 }) + star(150, 222, 5, shade(k.c1, .4));
  N('medal-gold', 'Gold medal', '#f2c94c', '#ff2e88', k => medal(k, k.c2), null, { unlock: true });
  N('medal-silver', 'Silver medal', '#c0c7d0', '#29e0ff', k => medal(k, k.c2), null, { unlock: true });
  N('medal-bronze', 'Bronze medal', '#d98a5a', '#7b5cff', k => medal(k, k.c2));
  const lanyard = (k, card) => S('M134 176L148 232M166 176L152 232', k.c1, 3) + `<rect x="138" y="232" width="24" height="30" rx="3" fill="${WHITE}" stroke="${INK}" stroke-width="1.6"/>` + card;
  N('lanyard', 'Lanyard badge', '#2a9df4', '#2a9df4', k => lanyard(k, `<rect x="142" y="238" width="16" height="4" fill="${k.c2}"/><rect x="142" y="246" width="10" height="3" fill="#9aa2ad"/><rect x="142" y="252" width="14" height="3" fill="#9aa2ad"/>`));
  N('lanyard-school', 'School ID lanyard', '#ffb020', '#1b2f7a', k => lanyard(k, `<rect x="141" y="236" width="9" height="11" fill="${k.c2}"/><rect x="152" y="238" width="7" height="3" fill="#9aa2ad"/><rect x="152" y="243" width="6" height="3" fill="#9aa2ad"/><rect x="141" y="250" width="18" height="6" fill="${k.c1}"/>`));
  N('neck-phones', 'Neck headphones', '#ff2e88', '#363c45', null, k => S('M122 186Q150 206 178 186', INK, 7) + S('M122 186Q150 206 178 186', k.c2, 4) + E(122, 184, 9, 11, k.c1, { w: 2 }) + E(178, 184, 9, 11, k.c1, { w: 2 }));

  /* ---------- wrist (drawn on the forearm at p, turned to angle a) ---------- */
  const band = (col, w = 7, rim) => (p, a) => `<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(a + 90)})"><rect x="${-w / 2}" y="-15" width="${w}" height="30" rx="${w / 2}" fill="${col}" stroke="${rim || INK}" stroke-width="1.4"/></g>`;
  const W = (id, name, c1, c2, draw, o) => add('wrist', id, name, c1, c2, draw, o);
  W('watch-iced', 'Iced-out watch', '#eef4fb', '#bfe0ff', () => null, { watch: 'iced' });
  W('watch-gold', 'Gold watch', '#d9a93a', '#f7efd2', () => null, { watch: 'gold' });
  W('watch', 'Classic watch', '#5a3f2a', '#d9dde3', k => (p, a) => `<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(a + 90)})"><rect x="-6" y="-14" width="12" height="28" rx="3" fill="${k.c1}" stroke="${INK}" stroke-width="1.4"/><circle r="8.4" fill="${shade(k.c2, -.2)}" stroke="${INK}" stroke-width="1.6"/><circle r="6" fill="${k.c2}"/><path d="M0 0L0 -3.6M0 0L2.6 1.2" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/></g>`);
  W('smart-watch', 'Smart watch', '#363c45', '#29e0ff', k => (p, a) => `<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(a + 90)})"><rect x="-6" y="-14" width="12" height="28" rx="3" fill="${k.c1}" stroke="${INK}" stroke-width="1.4"/><rect x="-9" y="-8" width="18" height="16" rx="4" fill="#111" stroke="${INK}" stroke-width="1.6"/><rect x="-6" y="-5" width="12" height="10" rx="2" fill="${k.c2}" opacity=".9"/></g>`);
  W('watch-black', 'Black sport watch', '#1c1f26', '#9be6ff', () => null, { watch: 'black' });
  W('wristbands', 'Silicone wristbands', '#c6ff3d', '#ff2e88', k => (p, a) => band(k.c1, 5)(p, a) + band(k.c2, 5)([p[0] - Math.cos(a * Math.PI / 180) * 7, p[1] - Math.sin(a * Math.PI / 180) * 7], a));
  W('sweatbands', 'Terry sweatbands', WHITE, '#ff3b47', k => (p, a) => band(k.c1, 11)(p, a) + `<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(a + 90)})"><rect x="-1.5" y="-15" width="3" height="30" fill="${k.c2}"/></g>`, { both: true });
  W('friendship', 'Friendship bracelets', '#ff8fc4', '#7fe0c9', k => (p, a) => band(k.c1, 4)(p, a) + band(k.c2, 4)([p[0] - Math.cos(a * Math.PI / 180) * 5, p[1] - Math.sin(a * Math.PI / 180) * 5], a) + band('#ffe14d', 4)([p[0] - Math.cos(a * Math.PI / 180) * 10, p[1] - Math.sin(a * Math.PI / 180) * 10], a));

  /* ---------- back: worn behind the body, with straps in front (body) ---------- */
  const straps = (k, col) => { const c = col || shade(k.c1, -.25); return S('M118 184Q114 230 118 276M182 184Q186 230 182 276', INK, 8) + S('M118 184Q114 230 118 276M182 184Q186 230 182 276', c, 5); };
  const pack = (k, w, h, o = {}) => { const x = 150 - w / 2, y = 196; return P(`M${x - 10} ${y + 10}Q${x - 14} ${y + h} ${x} ${y + h + 6}L${x + w} ${y + h + 6}Q${x + w + 14} ${y + h} ${x + w + 10} ${y + 10}Q150 ${y - 14} ${x - 10} ${y + 10}Z`, k.c1, { w: 2.4 }) + (o.inner || ''); };
  const B = (id, name, c1, c2, back, front, o) => add('back', id, name, c1, c2, k => ({ back: back(k), front: front ? front(k) : '' }), o);
  B('pack-classic', 'Classic backpack', '#ff3b47', '#363c45', k => pack(k, 110, 120), k => straps(k, k.c2));
  B('pack-mini', 'Mini backpack', '#ffc1d9', '#ff8fc4', k => pack(k, 84, 84), k => straps(k, k.c2));
  B('pack-pixel', 'Pixel backpack', '#7b5cff', '#29e0ff', k => pack(k, 110, 116), k => straps(k, k.c2));
  B('pack-pulse', 'Pulsebox backpack', '#1a1d23', '#c6ff3d', k => pack(k, 110, 120), k => straps(k, k.c2), { unlock: true });
  B('pack-notebook', 'Notebook backpack', WHITE, '#2459d6', k => pack(k, 110, 120), k => straps(k, k.c2));
  B('skateboard', 'Skateboard on back', '#ff7a2e', '#ffe14d', k => `<g transform="rotate(-24 150 260)"><rect x="132" y="150" width="36" height="210" rx="18" fill="${k.c1}" stroke="${INK}" stroke-width="2.4"/><rect x="138" y="170" width="24" height="10" fill="${k.c2}"/><rect x="138" y="330" width="24" height="10" fill="${k.c2}"/></g>`, k => S('M120 186L176 300', INK, 6) + S('M120 186L176 300', '#363c45', 3));
  B('guitar-case', 'Guitar case', '#363c45', '#ff7a2e', k => `<g transform="rotate(20 150 260)"><path d="M132 120Q130 100 150 98Q170 100 168 120L170 230Q196 250 190 300Q184 352 150 354Q116 352 110 300Q104 250 130 230Z" fill="${k.c1}" stroke="${INK}" stroke-width="2.4"/><path d="M146 130L154 130L154 220L146 220Z" fill="${k.c2}"/></g>`, k => S('M180 186L126 296', INK, 6) + S('M180 186L126 296', k.c2, 3));
  B('wings-butterfly', 'Butterfly wings', '#7fe0c9', '#a63cf0', k => [-1, 1].map(s => P(`M150 220Q${150 + s * 90} 120 ${150 + s * 120} 170Q${150 + s * 110} 230 150 240Z`, k.c1, { w: 2.2 }) + P(`M150 240Q${150 + s * 100} 260 ${150 + s * 90} 320Q${150 + s * 50} 330 150 250Z`, k.c2, { w: 2.2 }) + C(150 + s * 90, 180, 8, k.c2, { s: 0, op: .7 })).join(''), null, { unlock: true });

  /* ---------- pets: sitting next to the feet (body, x around 262) ---------- */
  const PET = (id, name, c1, c2, draw, o) => add('pet', id, name, c1, c2, k => `<g transform="translate(262 ${k.foot}) scale(${k.sc || 1})">${draw(k)}<ellipse cx="0" cy="0" rx="24" ry="5" fill="#05060a" opacity=".3"/></g>`, o);
  const eyes2 = (y, dx = 6, r = 2.4) => C(-dx, y, r, INK, { s: 0 }) + C(dx, y, r, INK, { s: 0 }) + C(-dx - .8, y - .8, .8, '#fff', { s: 0 }) + C(dx - .8, y - .8, .8, '#fff', { s: 0 });
  PET('pet-cat', 'Kitten', '#ffb020', WHITE, k => E(0, -16, 16, 15, k.c1, { w: 2 }) + P('M14 -10Q34 -14 30 -34', 'none') + S('M14 -10Q32 -14 28 -32', INK, 6) + S('M14 -10Q32 -14 28 -32', k.c1, 3.6) + C(0, -40, 14, k.c1, { w: 2 }) + P('M-12 -48L-10 -62L-2 -52Z', k.c1, { w: 1.8 }) + P('M12 -48L10 -62L2 -52Z', k.c1, { w: 1.8 }) + E(0, -35, 7, 5, k.c2, { s: 0 }) + eyes2(-42) + S('M-2 -36L2 -36', '#ff8fc4', 2));
  PET('pet-puppy', 'Puppy', '#e8dcc6', '#8a6844', k => E(0, -16, 17, 15, k.c1, { w: 2 }) + C(0, -42, 15, k.c1, { w: 2 }) + E(-14, -40, 6, 11, k.c2, { w: 1.8 }) + E(14, -40, 6, 11, k.c2, { w: 1.8 }) + E(0, -35, 8, 6, shade(k.c1, .3), { s: 0 }) + E(0, -37, 3, 2.2, INK, { s: 0 }) + eyes2(-45) + S('M-2 -31Q0 -28 2 -31', INK, 1.2));
  PET('pet-bunny', 'Bunny', WHITE, '#ffc1d9', k => E(0, -16, 15, 15, k.c1, { w: 2 }) + E(-6, -66, 5, 14, k.c1, { w: 1.8 }) + E(6, -66, 5, 14, k.c1, { w: 1.8 }) + E(-6, -66, 2.4, 10, k.c2, { s: 0 }) + E(6, -66, 2.4, 10, k.c2, { s: 0 }) + C(0, -42, 13, k.c1, { w: 2 }) + eyes2(-44, 5) + E(0, -38, 2, 1.6, k.c2, { s: 0 }) + C(14, -10, 5, k.c1, { w: 1.4 }));
  PET('pet-robot', 'Robot buddy', '#c0c7d0', '#29e0ff', k => `<rect x="-14" y="-30" width="28" height="28" rx="6" fill="${k.c1}" stroke="${INK}" stroke-width="2"/><rect x="-16" y="-60" width="32" height="26" rx="7" fill="${k.c1}" stroke="${INK}" stroke-width="2"/><rect x="-11" y="-55" width="22" height="14" rx="4" fill="#1a1d23"/>` + C(-5, -48, 2.6, k.c2, { s: 0 }) + C(5, -48, 2.6, k.c2, { s: 0 }) + S('M0 -60L0 -68', INK, 2) + C(0, -70, 3, k.c2, { w: 1.2 }) + C(0, -16, 4, k.c2, { w: 1 }), { unlock: true });
  PET('pet-dragon', 'Baby dragon', '#4cd964', '#ffe14d', k => P('M10 -24Q34 -40 26 -10Q22 -24 10 -16Z', k.c2, { w: 1.6 }) + E(0, -16, 16, 15, k.c1, { w: 2 }) + E(0, -12, 9, 9, k.c2, { s: 0, op: .8 }) + C(0, -42, 14, k.c1, { w: 2 }) + P('M-8 -54L-6 -64L-2 -55Z', k.c2, { w: 1.4 }) + P('M8 -54L6 -64L2 -55Z', k.c2, { w: 1.4 }) + eyes2(-44) + S('M-16 -6Q-28 0 -24 -14', INK, 5) + S('M-16 -6Q-28 0 -24 -14', k.c1, 3), { unlock: true });
  PET('pet-penguin', 'Penguin', '#1b2f7a', WHITE, k => E(0, -24, 16, 24, k.c1, { w: 2 }) + E(0, -20, 10, 17, k.c2, { s: 0 }) + eyes2(-38, 5) + P('M-3 -33L3 -33L0 -29Z', '#ffb020', { w: 1 }) + E(-6, 0, 5, 2.6, '#ffb020', { w: 1 }) + E(6, 0, 5, 2.6, '#ffb020', { w: 1 }));
  PET('pet-ghost', 'Friendly ghost', WHITE, '#ff8fc4', k => P('M-16 -12Q-18 -54 0 -56Q18 -54 16 -12L12 -16L8 -10L4 -16L0 -10L-4 -16L-8 -10L-12 -16Z', k.c1, { w: 2 }) + eyes2(-38, 5) + E(-8, -30, 3, 2, k.c2, { s: 0, op: .8 }) + E(8, -30, 3, 2, k.c2, { s: 0, op: .8 }), {});

  /* ---------- floating things around the head (body) ---------- */
  const F = (id, name, c1, c2, draw, o) => add('float', id, name, c1, c2, draw, o);
  F('float-stars', 'Floating stars', '#f2c94c', null, k => star(232, 50, 9, k.c1, INK) + star(68, 76, 6, k.c1, INK) + star(250, 110, 5, k.c1, INK));
  F('float-planet', 'Orbiting planet', '#7b5cff', '#ffb020', k => C(240, 54, 12, k.c1, { w: 2 }) + `<ellipse cx="240" cy="54" rx="22" ry="6" transform="rotate(-18 240 54)" fill="none" stroke="${INK}" stroke-width="4"/><ellipse cx="240" cy="54" rx="22" ry="6" transform="rotate(-18 240 54)" fill="none" stroke="${k.c2}" stroke-width="2.2"/>`, { unlock: true });
  F('float-notes', 'Music notes', '#29e0ff', null, k => [[236, 50, 1], [64, 80, .8], [252, 104, .7]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">${E(-5, 8, 6, 4.4, k.c1, { w: 1.6 })}${S('M0 8L0 -14L10 -10', INK, 4)}${S('M0 8L0 -14L10 -10', k.c1, 2)}</g>`).join(''));
  F('float-heart', 'Pixel heart', '#ff3b47', null, k => { let o = ''; const px = [[1, 0], [2, 0], [4, 0], [5, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [2, 3], [3, 3], [4, 3], [3, 4]]; for (const [x, y] of px) o += `<rect x="${222 + x * 5}" y="${40 + y * 5}" width="5" height="5" fill="${k.c1}" stroke="${INK}" stroke-width=".6"/>`; return o; });
  F('float-sparkles', 'Sparkles', WHITE, null, k => [[232, 46, 8], [70, 70, 6], [248, 96, 5], [58, 120, 4]].map(([x, y, r]) => star(x, y, r, k.c1)).join(''));
  F('float-controller', 'Floating controller', WHITE, '#ff2e88', k => `<g transform="translate(236 54) rotate(-14)"><path d="M-18 0Q-18 -10 -8 -10L8 -10Q18 -10 18 0L20 10Q20 16 13 16Q9 16 7 10L-7 10Q-9 16 -13 16Q-20 16 -20 10Z" fill="${k.c1}" stroke="${INK}" stroke-width="2"/>${S('M-12 0L-6 0M-9 -3L-9 3', INK, 2)}${C(8, -2, 2, k.c2, { w: .8 })}${C(12, 2, 2, '#29e0ff', { w: .8 })}</g>`, { unlock: true });
  F('float-spooky', 'Spooky sparkles', '#a63cf0', '#ff7a2e', k => star(232, 48, 8, k.c1) + star(66, 76, 6, k.c2) + star(250, 104, 5, k.c1) + `<path d="M58 118q4 -8 8 0q4 -8 8 0l-8 8z" fill="${k.c2}" stroke="${INK}" stroke-width="1.2"/>`);

  /* ---------- face details (head) ---------- */
  Object.assign(DETAILS, {
    none: { name: 'None', draw: () => '' },
    'mark-l': { name: 'Beauty mark (left)', draw: s => C(132, 124, 1.5, shade(s, -.55), { s: 0 }) },
    'mark-r': { name: 'Beauty mark (right)', draw: s => C(168, 124, 1.5, shade(s, -.55), { s: 0 }) },
    'mark-chin': { name: 'Beauty mark (chin)', draw: s => C(156, 146, 1.4, shade(s, -.55), { s: 0 }) },
    rosy: { name: 'Rosy cheeks', draw: () => E(127, 121, 8, 5, '#ff6f7d', { s: 0, op: .3 }) + E(173, 121, 8, 5, '#ff6f7d', { s: 0, op: .3 }) },
    dimples: { name: 'Dimples', draw: s => S('M134 132Q133 135 135 137M166 132Q167 135 165 137', shade(s, -.3), 1.4) },
    sun: { name: 'Sun-kissed', draw: s => E(150, 112, 30, 7, '#ff8f6a', { s: 0, op: .22 }) + [[132, 112], [138, 115], [162, 115], [168, 112], [150, 111]].map(([x, y]) => C(x, y, .9, shade(s, -.35), { s: 0, op: .7 })).join('') },
    'lash-dots': { name: 'Cheek dots', draw: () => [[124, 118], [128, 122], [172, 122], [176, 118]].map(([x, y]) => C(x, y, 1.3, '#ff2e88', { s: 0, op: .8 })).join('') },
  });
})();
