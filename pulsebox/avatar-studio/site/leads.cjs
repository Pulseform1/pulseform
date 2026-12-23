// The two leads of the home page banner, drawn by hand (not made with the creator): the owner and their friend in all-black suits
// with the Pulsebox mark, blacked-out shades and iced-out watches. Everyone behind them is made with the creator (see crew.cjs).
//   leadSvg('me')     spiky dirty-blonde hair, fixing his tie with both hands, iced-out watch on his right wrist (the viewer's left)
//   leadSvg('friend') thick, slightly poofy wavy dark hair, checking the iced-out watch on his left wrist (the viewer's right)
// Returns an <svg> string, 300 x 560, feet at the bottom. It runs in the browser (crew.cjs injects it), so it must stay self-contained.
module.exports = function leadSvg(who) {
  const me = who === 'me', id = 'ld' + who;
  const INK = '#07080a', SKIN = me ? '#e3a97c' : '#d39466', SKD = me ? '#c4875c' : '#b47449', SKL = me ? '#f0c29c' : '#e2ab80';
  const JK = '#1c1f26', JKD = '#121419', JKL = '#2f343e', SHIRT = '#2a2e37', TIE = '#0c0d10';
  const f = n => Math.round(n * 10) / 10;
  const P = (d, fill, o = {}) => `<path d="${d}" fill="${fill}"${o.s !== 0 ? ` stroke="${o.s || INK}" stroke-width="${o.w || 2.4}" stroke-linejoin="round"` : ''}${o.op ? ` opacity="${o.op}"` : ''}/>`;
  const S = (d, col, w, o = {}) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o.op ? ` opacity="${o.op}"` : ''}/>`;
  const E = (x, y, rx, ry, fill, o = {}) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}"${o.s !== 0 ? ` stroke="${o.s || INK}" stroke-width="${o.w || 2}"` : ''}${o.op ? ` opacity="${o.op}"` : ''}/>`;
  const shadeLip = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 + k))))).map(v => v.toString(16).padStart(2, '0')).join('');
  const at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;

  /* a sleeve that grows out of the jacket shoulder (no round knob on top), bends smoothly at the elbow and ends in a shirt cuff;
     side s is -1 for the arm on the viewer's left, 1 for the right */
  const sleeve = (s, el, wr, w = 30) => {
    const X = x => s < 0 ? x : 300 - x, O0 = [X(86), 182], SC = [X(84), 210], I0 = [X(106), 240];
    const nrm = (a2, b2) => { const dx = b2[0] - a2[0], dy = b2[1] - a2[1], l = Math.hypot(dx, dy) || 1; return [s * dy / l, -s * dx / l]; };   // points away from the body
    const nu = nrm(SC, el), nv = nrm(el, wr), na = [(nu[0] + nv[0]) / 2, (nu[1] + nv[1]) / 2], la = Math.hypot(...na) || 1, nb = [na[0] / la, na[1] / la];
    const r = w / 2, ch = Math.max(.35, nb[0] * nu[0] + nb[1] * nu[1]);
    /* the outer edge rounds over the elbow; the inner edge meets in a soft crease */
    const Ea = [el[0] + nu[0] * r, el[1] + nu[1] * r], Eb = [el[0] + nv[0] * r, el[1] + nv[1] * r], Ek = [el[0] + nb[0] * r / ch, el[1] + nb[1] * r / ch];
    const Ei = [el[0] - nb[0] * Math.min(r / ch, r * 1.6), el[1] - nb[1] * Math.min(r / ch, r * 1.6)];
    const Wo = [wr[0] + nv[0] * r * .86, wr[1] + nv[1] * r * .86], Wi = [wr[0] - nv[0] * r * .86, wr[1] - nv[1] * r * .86];
    const Co = [SC[0] + nu[0] * (r + 9), SC[1] + nu[1] * (r + 9)], Ci = [SC[0] - nu[0] * r * .6 + (el[0] - SC[0]) * .35, SC[1] - nu[1] * r * .6 + (el[1] - SC[1]) * .35];
    const Eo = Eb;
    const pt = q => `${f(q[0])} ${f(q[1])}`;
    const outer = `M${pt(O0)}Q${pt(Co)} ${pt(Ea)}Q${pt(Ek)} ${pt(Eb)}L${pt(Wo)}`, inner = `M${pt(Wi)}L${pt(Ei)}Q${pt(Ci)} ${pt(I0)}`;
    let d = P(`${outer}L${pt(Wi)}L${pt(Ei)}Q${pt(Ci)} ${pt(I0)}Z`, JK, { s: 0 });
    /* a soft sheen along the outer edge, and the crease at the inside of the elbow */
    const io = (q, k) => [q[0] - nb[0] * k, q[1] - nb[1] * k];
    d += S(`M${pt([O0[0] - nu[0] * 8, O0[1] - nu[1] * 8 + 6])}Q${pt([Co[0] - nu[0] * 10, Co[1] - nu[1] * 10])} ${pt([Ea[0] - nu[0] * 8, Ea[1] - nu[1] * 8])}`, JKL, 4, { op: .45 });
    d += S(`M${pt([Ei[0] + nb[0] * 3, Ei[1] + nb[1] * 3])}l${f(nb[0] * 7 + (wr[0] - el[0]) * .06)} ${f(nb[1] * 7 + (wr[1] - el[1]) * .06)}`, INK, 1.6, { op: .6 });
    d += S(outer, INK, 2.6) + S(inner, INK, 2.6);
    /* the shirt cuff, square to the forearm */
    const vx = wr[0] - el[0], vy = wr[1] - el[1], vl = Math.hypot(vx, vy) || 1, ux = vx / vl, uy = vy / vl;
    const c1 = [Wo[0] - ux * 7, Wo[1] - uy * 7], c2 = [Wi[0] - ux * 7, Wi[1] - uy * 7], e1 = [Wo[0] + ux * 2, Wo[1] + uy * 2], e2 = [Wi[0] + ux * 2, Wi[1] + uy * 2];
    d += P(`M${pt(c1)}L${pt(e1)}L${pt(e2)}L${pt(c2)}Z`, SHIRT, { w: 2 });
    return d;
  };
  /* the iced-out watch: diamond band and bezel, a pale blue face, glints; placed across the forearm at p, turned with it */
  const watch = (p, a) => {
    let d = `<rect x="-8" y="-15" width="16" height="30" rx="4" fill="#eef4fb" stroke="#6f7f92" stroke-width="1.4"/>`;
    for (let y = -12; y <= 12; y += 4) d += `<circle cx="-3.6" cy="${y}" r="1.5" fill="#fff" stroke="#a9c8e6" stroke-width=".5"/><circle cx="3.6" cy="${y + 2}" r="1.5" fill="#fff" stroke="#a9c8e6" stroke-width=".5"/>`;
    d += `<circle r="10.5" fill="#e6eef8" stroke="#6f7f92" stroke-width="1.6"/>`;
    for (let i = 0; i < 14; i++) { const t = i * Math.PI / 7; d += `<circle cx="${f(Math.cos(t) * 8.6)}" cy="${f(Math.sin(t) * 8.6)}" r="1.4" fill="#fff" stroke="#9dbfe0" stroke-width=".5"/>`; }
    d += `<circle r="6.4" fill="#bfe0ff" stroke="#5d7088" stroke-width="1"/><path d="M0 0L0 -4.4M0 0L3.2 1.6" stroke="#25303d" stroke-width="1.1" stroke-linecap="round"/><circle cx="-2.4" cy="-2.6" r="1.6" fill="#fff" opacity=".9"/>`;
    const star = (x, y, r) => `<path d="M${x} ${y - r}L${x + r * .22} ${y - r * .22}L${x + r} ${y}L${x + r * .22} ${y + r * .22}L${x} ${y + r}L${x - r * .22} ${y + r * .22}L${x - r} ${y}L${x - r * .22} ${y - r * .22}Z" fill="#fff"/>`;
    return `<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(a + 90)})">${d}</g>` + star(p[0] + 11, p[1] - 12, 5.5) + star(p[0] - 12, p[1] + 9, 3.6);
  };
  /* a hand gripping (the tie knot): the back of the hand with knuckles, turned along the forearm */
  const grip = (p, a, flip) => `<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(a)})${flip ? ' scale(1 -1)' : ''}">` +
    P('M-4 -11C6 -13 15 -10 18 -4C20 2 18 9 12 12C4 14 -4 12 -6 6Z', SKIN) + S('M9 -8C12 -3 12 3 9 8', SKD, 1.4, { op: .8 }) +
    P('M2 -12C8 -17 14 -16 16 -12C14 -9 8 -8 4 -8Z', SKIN, { w: 1.8 }) + `</g>`;
  /* a relaxed open hand (the one wearing the watch while he checks it) */
  const open = (p, a) => `<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(a)})">` +
    P('M-3 -10C8 -12 17 -9 24 -5C28 -3 28 1 24 2L16 3C20 5 21 9 17 10L6 10C0 11 -4 7 -4 2Z', SKIN) +
    S('M16 3L8 3M17 10L8 7', SKD, 1.3, { op: .8 }) + P('M2 -10C6 -15 12 -16 15 -13C12 -10 8 -9 5 -8Z', SKIN, { w: 1.6 }) + `</g>`;

  const defs = `<defs><linearGradient id="${id}j" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2b2f39"/><stop offset=".55" stop-color="${JK}"/><stop offset="1" stop-color="${JKD}"/></linearGradient>` +
    `<linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#22252c"/><stop offset=".5" stop-color="#17191e"/><stop offset="1" stop-color="#0f1014"/></linearGradient>` +
    `<linearGradient id="${id}h" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7a5a3c"/><stop offset=".55" stop-color="#a7835a"/><stop offset="1" stop-color="#ecd7a6"/></linearGradient>` +
    `<radialGradient id="${id}f" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="${SKL}"/><stop offset=".6" stop-color="${SKIN}"/><stop offset="1" stop-color="${SKD}"/></radialGradient></defs>`;

  /* legs, trousers and shoes */
  let o = `<ellipse cx="150" cy="547" rx="70" ry="9" fill="#05060a" opacity=".35"/>`;
  o += P('M104 316L196 316L195 362L188 522L156 522L151 372L149 372L144 522L112 522L105 362Z', `url(#${id}t)`);
  o += S('M128 380L128 516M172 380L172 516', '#2c3038', 1.6, { op: .8 }) + S('M151 372L150 330', '#000', 1.4, { op: .6 });
  for (const s of [-1, 1]) {
    const x = 150 + s * 22 + s * 4;
    o += P(`M${x - 17} 512L${x + 17} 512L${x + 18} 530C${x + 22} 540 ${x + 20} 548 ${x + 8} 548L${x - 8} 548C${x - 20} 548 ${x - 22} 540 ${x - 18} 530Z`, '#0b0c0f');
    o += S(`M${x - 16} 543L${x + 16} 543`, '#000', 2.4) + E(x - 4, 527, 7, 3, '#6a7282', { s: 0, op: .55 });
  }
  /* the arms that sit behind the torso: none; the jacket body (broad shoulders, narrow waist) */
  o += P('M128 174L88 182Q78 192 82 214L100 300Q103 314 104 334Q126 340 150 334Q174 340 196 334Q197 314 200 300L218 214Q222 192 212 182L172 174Z', `url(#${id}j)`);
  /* shirt, collar and tie */
  o += P('M131 175L150 246L169 175Z', SHIRT, { w: 2 });
  o += P('M133 172L150 190L141 200L130 180Z', '#30343e', { w: 1.8 }) + P('M167 172L150 190L159 200L170 180Z', '#30343e', { w: 1.8 });
  o += P('M144 186L156 186L154 198L146 198Z', TIE, { w: 1.8 }) + P('M146 198L154 198L159 238L150 250L141 238Z', TIE, { w: 1.8 }) + S('M151 204L154 236', '#3a3f4a', 1.4, { op: .9 });
  /* notched lapels with a soft sheen along the edge */
  for (const s of [-1, 1]) {
    const X = x => f(150 + s * (x - 150));
    o += P(`M${X(130)} 175L${X(150)} 252L${X(141)} 256L${X(116)} 214L${X(127)} 206L${X(113)} 197L${X(124)} 180Z`, '#23262e', { w: 2 }) + S(`M${X(132)} 180L${X(149)} 246`, '#454b57', 1.3, { op: .8 });
  }
  /* front edge, buttons, pocket flaps, the Pulsebox mark on the chest */
  o += S('M150 252L148 334', INK, 2) + E(153, 266, 3.2, 3.2, '#2e323b', { w: 1.4 }) + E(153, 294, 3.2, 3.2, '#2e323b', { w: 1.4 });
  o += S('M110 302L134 304M166 304L190 302', INK, 2.2) + S('M110 300L134 302M166 302L190 300', '#3a3f4a', 1, { op: .7 });
  o += `<g transform="translate(${me ? 186 : 184} ${me ? 254 : 214}) rotate(-6) scale(.78) translate(-12 -12)"><rect width="24" height="24" rx="6" fill="#c6ff3d" stroke="#0a0c12" stroke-width="2.4"/><path d="M7 7h10v4h-4v2h4v4H7v-4h2v-2H7z" fill="#0a0c12"/></g>`;
  o += S('M86 186Q78 196 76 212', '#3d424d', 2, { op: .7 }) + S('M214 186Q222 196 224 212', '#0a0b0e', 2, { op: .6 });

  /* neck and head (the friend's head tips down toward his watch) */
  let h = P('M132 132L130 172Q150 180 170 172L168 132Z', SKIN) + P('M133 150Q150 162 167 150L167 140L133 140Z', SKD, { s: 0, op: .7 });
  h += E(111, 104, 7, 12, SKIN) + E(189, 104, 7, 12, SKIN) + S('M110 98Q113 104 110 111M190 98Q187 104 190 111', SKD, 1.4);
  h += P('M150 50C177 50 191 70 190 98C189 118 185 130 177 139C168 148 160 153 150 153C140 153 132 148 123 139C115 130 111 118 110 98C109 70 123 50 150 50Z', `url(#${id}f)`);
  h += P('M182 112C181 125 176 136 166 145C172 133 176 122 177 110Z', SKD, { s: 0, op: .55 });
  const dy = me ? 0 : 3;
  /* brows, nose, mouth (a confident half smile), then the blacked-out shades */
  h += S(`M120 ${84 + dy}L144 ${82 + dy}M156 ${82 + dy}L180 ${84 + dy}`, me ? '#6a4a30' : '#24180f', 4.2);
  h += S(`M150 ${106 + dy}L146 ${121 + dy}Q150 ${125 + dy} 155 ${121 + dy}`, SKD, 2) + E(152, 117 + dy, 4, 2.4, SKL, { s: 0, op: .5 });
  if (me) {
    /* a smirk with the teeth showing (the right corner pulled up) and a little sparkle */
    h += P('M137 131Q150 134 164 126Q162 137 151 140Q141 140 137 131Z', '#fbfbf7', { s: '#7a4632', w: 2.2 });
    h += S('M144 133.4L144.3 135.6M150 133.8L150.2 136.2M156 132.4L156.2 134.8', '#d5dae0', .9, { op: .9 }) + S('M138 132Q150 135 163 127', '#7a4632', 1.2, { op: .7 });
    h += S('M142 143Q151 145 158 141', SKD, 1.6, { op: .8 }) + S('M164 126Q167 124 168 121', SKD, 1.4, { op: .7 });
    const spark = (x, y, r) => `<path d="M${x} ${y - r}L${x + r * .24} ${y - r * .24}L${x + r} ${y}L${x + r * .24} ${y + r * .24}L${x} ${y + r}L${x - r * .24} ${y + r * .24}L${x - r} ${y}L${x - r * .24} ${y - r * .24}Z" fill="#fff" stroke="#7cc4ff" stroke-width=".9" stroke-linejoin="round"/>`;
    h += `<circle cx="145" cy="134" r="2.6" fill="#bfe6ff" opacity=".5"/>` + spark(145, 134, 3.6) + spark(140.5, 130, 1.8);   /* on the teeth, on the left side */
  } else {
    /* the pout from his photo, kept subtle: a slightly pushed-out mouth with a defined cupid's bow, natural lip colour and soft shading */
    const y = 136 + dy, x = 153, LIP = '#c27c63', LD = '#8a4a38';
    h += P(`M${x - 7} ${y}Q${x - 4.5} ${y - 3.4} ${x - 1.6} ${y - 3}Q${x} ${y - 2} ${x + 1.6} ${y - 3}Q${x + 4.5} ${y - 3.4} ${x + 7} ${y}Q${x} ${y + .8} ${x - 7} ${y}Z`, shadeLip(LIP, -.06), { s: LD, w: 1.2 });
    h += P(`M${x - 6.5} ${y + .3}Q${x} ${y + 1.2} ${x + 6.5} ${y + .3}Q${x + 5.5} ${y + 5.2} ${x} ${y + 5.6}Q${x - 5.5} ${y + 5.2} ${x - 6.5} ${y + .3}Z`, LIP, { s: LD, w: 1.2 });
    h += S(`M${x - 7} ${y}Q${x} ${y + 1.4} ${x + 7} ${y}`, '#6a3428', 1.4) + E(x - 1.2, y + 2.8, 2.4, 1, '#e8b09a', { s: 0, op: .75 });
    h += S(`M${x - 4} ${y + 8.5}Q${x} ${y + 9.6} ${x + 4} ${y + 8.5}`, SKD, 1.2, { op: .6 }) + S(`M${x - 10.5} ${y - 2}Q${x - 11.5} ${y + 1} ${x - 9.5} ${y + 3.5}M${x + 10.5} ${y - 2}Q${x + 11.5} ${y + 1} ${x + 9.5} ${y + 3.5}`, SKD, 1.1, { op: .6 });
  }
  const gy = 89 + dy;
  h += S(`M112 ${gy + 6}L117 ${gy + 3}M188 ${gy + 6}L183 ${gy + 3}`, '#121418', 3.2);
  for (const x of [116, 154]) h += `<rect x="${x}" y="${gy}" width="30" height="18" rx="3.5" fill="#0b0c0f" stroke="#121418" stroke-width="3.4"/>` + S(`M${x + 6} ${gy + 13}L${x + 15} ${gy + 4}M${x + 13} ${gy + 14}L${x + 19} ${gy + 8}`, '#ffffff', 1.6, { op: .45 });
  h += S(`M146 ${gy + 6}Q150 ${gy + 3} 154 ${gy + 6}`, '#121418', 3);
  /* hair: one clean outline with the strands and highlights drawn inside it */
  const poly = pts => 'M' + pts.map(([x, y]) => `${x} ${y}`).join('L') + 'Z';
  /* a run of rounded lobes between points, bulging away from (cx, cy): for wavy, curly edges */
  const lobes = (pts, cx, cy, k) => { let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2, my = (y0 + y1) / 2, l = Math.hypot(mx - cx, my - cy) || 1, kk = Array.isArray(k) ? k[i - 1] : k; d += `Q${f(mx + (mx - cx) / l * kk)} ${f(my + (my - cy) / l * kk)} ${x1} ${y1}`; } return d; };
  if (me) {
    /* a messy textured crop: light brown with frosted tips, short choppy pieces on top and a fringe falling onto the forehead */
    const HC = '#86643f', HD = '#5c4229', TIPC = '#ead7a6';
    h += `<linearGradient id="${id}hm" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#6e5034"/><stop offset=".6" stop-color="${HC}"/><stop offset="1" stop-color="#b8925f"/></linearGradient>`;
    const hd = poly([[111, 100], [106, 80], [107, 62], [103, 52], [114, 48], [115, 38], [127, 41], [131, 30], [142, 36], [151, 26], [159, 35], [171, 29], [175, 39], [188, 37], [187, 49], [198, 55], [193, 66], [195, 84], [190, 100],
      [186, 88], [182, 82], [178, 91], [170, 80], [162, 91], [155, 80], [146, 92], [139, 80], [130, 90], [125, 79], [117, 88], [113, 80]]);
    h += P(hd, `url(#${id}hm)`, { w: 2.6 }) + `<clipPath id="${id}hc"><path d="${hd}"/></clipPath><g clip-path="url(#${id}hc)">`;
    /* strands flowing from the crown out to the tips */
    h += S('M150 54Q146 70 146 90M150 54Q160 70 162 89M141 50Q130 62 130 88M160 50Q172 62 178 89M146 50Q128 52 117 86M156 50Q176 52 186 86M150 52L151 30M144 52L131 33M157 52L171 32M138 54L115 41M163 54L187 40', HD, 1.6, { op: .75 });
    /* frosted tips: the ends lighter, on top and on the fringe */
    h += S('M115 46L115 39M131 38L131 31M151 34L151 27M171 37L171 30M187 45L188 38M197 56L193 58M146 84L146 91M162 84L162 90M178 84L178 90M130 83L130 89M117 82L117 87', TIPC, 3.2, { op: .95 });
    h += S('M126 44Q140 38 152 40M156 40Q170 38 182 46', '#c9a774', 2.2, { op: .8 });
    h += '</g>' + P(hd, 'none', { w: 2.6 });
  } else {
    /* tousled wavy-curly hair: warm dark brown, full on top, loose waves falling onto the forehead, shorter at the sides */
    const HC = '#4d2f20', HD = '#2e1b12', HL = '#93603f';
    let d = lobes([[109, 104], [103, 86], [102, 68], [106, 54], [114, 42], [124, 34], [136, 27], [148, 25], [160, 25], [172, 28], [183, 35], [192, 46], [198, 60], [199, 76], [197, 90], [193, 104]], 150, 74, [3, 6, 5, 8, 6, 9, 6, 10, 7, 9, 6, 8, 5, 6, 3]);
    /* the fringe: loose waves hanging down, each ending in a little hook */
    d += 'Q189 92 185 88Q186 80 180 80Q181 90 174 92Q170 84 167 79Q166 89 158 92Q155 84 152 78Q151 89 143 92Q139 85 137 79Q134 88 127 90Q124 84 122 79Q119 88 113 88Q112 94 109 104Z';
    h += P(d, HC, { w: 2.6 });
    /* waves and curls inside */
    h += S('M116 54Q128 44 140 50Q152 56 164 46Q176 38 188 50', HL, 2.4, { op: .9 }) + S('M108 72Q120 62 132 68Q146 76 158 66Q172 56 194 70', HL, 2.2, { op: .85 });
    h += S('M126 40Q136 34 146 38', HL, 2, { op: .7 }) + S('M130 82Q138 74 146 80M154 80Q162 72 170 80', HL, 1.8, { op: .7 });
    h += S('M120 62Q116 56 122 52Q128 50 128 56M150 44Q146 38 152 35Q158 34 158 40M174 62Q170 56 176 53Q182 52 182 58M138 70Q134 64 140 61Q146 60 146 66', HD, 1.6, { op: .85 });
  }
  if (!me) h = `<g transform="rotate(-8 150 160)">${h}</g>`;
  /* the head a touch bigger and lower (a shorter neck) */
  h = `<g transform="translate(150 158) scale(1.12) translate(-150 -150)">${h}</g>`;

  /* arms and hands, on top of the jacket */
  let a = '';
  if (me) {
    /* both hands up at the knot, straightening the tie; the watch on his right wrist (the viewer's left) */
    const L = [[86, 192], [50, 262], [128, 206]], R = [[214, 192], [250, 262], [172, 206]];
    a = sleeve(1, R[1], R[2]) + grip([169, 202], ang(R[1], R[2]), true) + sleeve(-1, L[1], L[2]) + watch(at(L[1], L[2], .78), ang(L[1], L[2])) + grip([131, 202], ang(L[1], L[2]), false);
  } else {
    /* one hand in the pocket, the other forearm raised across the front, checking the watch on his left wrist (the viewer's right) */
    const L = [[86, 192], [58, 268], [120, 340]], R = [[214, 192], [246, 286], [178, 252]];
    a += sleeve(-1, L[1], L[2]);
    /* the hand tucked into the trouser pocket: the pocket edge over the wrist, the thumb hooked outside */
    a += P('M105 334Q120 338 140 335L139 364L106 364Z', `url(#${id}t)`, { s: 0 }) + S('M106 334Q120 339 139 335', INK, 2.2) + S('M106 362L105 362', INK, 2) + S('M110 340L134 339', '#2c3038', 1.4) + P('M124 327C130 325 135 329 135 335C132 338 127 337 124 334Z', SKIN, { w: 1.8 });
    a += sleeve(1, R[1], R[2]) + watch(at(R[1], R[2], .8), ang(R[1], R[2])) + open([176, 252], ang(R[1], R[2]));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 560">${defs}${o}${h}${a}</svg>`;
};
