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
  const at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;

  /* a sleeve: shoulder to elbow to wrist, drawn as a thick stroke with an ink outline, a soft highlight and the shirt cuff */
  const sleeve = (sh, el, wr, w = 30) => {
    const d = `M${sh[0]} ${sh[1]}Q${f(el[0] + (sh[0] - el[0]) * .25)} ${f(el[1] - 10)} ${el[0]} ${el[1]}L${wr[0]} ${wr[1]}`, c0 = at(el, wr, .88);
    return S(d, INK, w + 5) + S(d, JK, w) + S(d, JKL, w * .28, { op: .55 }).replace('<path', `<path transform="translate(-4 -3)"`) +
      S(`M${f(c0[0])} ${f(c0[1])}L${wr[0]} ${wr[1]}`, INK, w - 6) + S(`M${f(c0[0])} ${f(c0[1])}L${wr[0]} ${wr[1]}`, SHIRT, w - 10);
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
  o += P('M128 174L84 182Q64 190 66 210L100 300Q103 314 104 334Q126 340 150 334Q174 340 196 334Q197 314 200 300L234 210Q236 190 216 182L172 174Z', `url(#${id}j)`);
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
  h += S(`M139 ${135 + dy}Q151 ${139 + dy} 162 ${133 + dy}`, '#7a4632', 2.4) + S(`M144 ${140 + dy}Q151 ${142 + dy} 157 ${139 + dy}`, SKD, 1.6, { op: .8 });
  const gy = 89 + dy;
  h += S(`M112 ${gy + 6}L117 ${gy + 3}M188 ${gy + 6}L183 ${gy + 3}`, '#121418', 3.2);
  for (const x of [116, 154]) h += `<rect x="${x}" y="${gy}" width="30" height="18" rx="3.5" fill="#0b0c0f" stroke="#121418" stroke-width="3.4"/>` + S(`M${x + 6} ${gy + 13}L${x + 15} ${gy + 4}M${x + 13} ${gy + 14}L${x + 19} ${gy + 8}`, '#ffffff', 1.6, { op: .45 });
  h += S(`M146 ${gy + 6}Q150 ${gy + 3} 154 ${gy + 6}`, '#121418', 3);
  /* hair */
  if (me) {
    /* spiky dirty blonde with frosted tips */
    const tips = [[106, 92], [104, 66], [108, 38], [118, 54], [124, 22], [134, 46], [144, 14], [152, 42], [164, 12], [170, 44], [182, 22], [184, 52], [196, 40], [194, 68], [194, 92]];
    let d = 'M108 96'; tips.forEach(([x, y], i) => { d += `L${x} ${y}`; });
    d += 'L188 86C180 78 172 74 164 76L168 84L156 76L150 86L144 74L134 84L136 74C126 76 116 82 112 94Z';
    h += P(d, `url(#${id}h)`, { w: 2.6 });
    h += S('M124 30L130 56M144 20L148 50M164 18L164 50M180 28L176 56', '#f4e6c2', 2, { op: .6 }) + S('M114 70L120 84M186 70L180 82', '#6a4e34', 1.6, { op: .6 });
  } else {
    /* thick, slightly poofy waves */
    const HC = '#3a281d', HL = '#6e4c36';
    h += P('M106 104C98 84 100 56 116 42C128 28 150 24 168 30C190 34 204 54 200 80C199 92 197 100 194 106C192 96 190 90 186 86C182 92 176 92 172 86C166 92 158 92 154 84C148 92 140 92 136 84C130 90 122 90 118 84C114 88 112 96 112 104Z', HC, { w: 2.6 });
    h += S('M118 48Q128 40 140 46Q152 52 164 44Q176 38 188 50', HL, 2.4, { op: .9 }) + S('M110 66Q120 58 132 64Q146 72 158 62Q172 52 192 66', HL, 2.2, { op: .8 }) + S('M120 80Q130 72 140 78M160 76Q172 68 184 78', HL, 2, { op: .7 });
    h += S('M128 36Q140 30 152 32', '#9a7258', 2.4, { op: .7 });
  }
  if (!me) h = `<g transform="rotate(-8 150 160)">${h}</g>`;
  /* the head a touch bigger and lower (a shorter neck) */
  h = `<g transform="translate(150 158) scale(1.12) translate(-150 -150)">${h}</g>`;

  /* arms and hands, on top of the jacket */
  let a = '';
  if (me) {
    /* both hands up at the knot, straightening the tie; the watch on his right wrist (the viewer's left) */
    const L = [[86, 192], [50, 262], [128, 206]], R = [[214, 192], [250, 262], [172, 206]];
    a = sleeve(...R) + grip([169, 202], ang(R[1], R[2]), true) + sleeve(...L) + watch(at(L[1], L[2], .78), ang(L[1], L[2])) + grip([131, 202], ang(L[1], L[2]), false);
  } else {
    /* one hand in the pocket, the other forearm raised across the front, checking the watch on his left wrist (the viewer's right) */
    const L = [[86, 192], [58, 268], [120, 340]], R = [[214, 192], [246, 286], [178, 252]];
    a += sleeve(...L);
    /* the hand tucked into the trouser pocket: the pocket edge over the wrist, the thumb hooked outside */
    a += P('M105 334Q120 338 140 335L139 364L106 364Z', `url(#${id}t)`, { s: 0 }) + S('M106 334Q120 339 139 335', INK, 2.2) + S('M106 362L105 362', INK, 2) + S('M110 340L134 339', '#2c3038', 1.4) + P('M124 327C130 325 135 329 135 335C132 338 127 337 124 334Z', SKIN, { w: 1.8 });
    a += sleeve(...R) + watch(at(R[1], R[2], .8), ang(R[1], R[2])) + open([176, 252], ang(R[1], R[2]));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 560">${defs}${o}${h}${a}</svg>`;
};
