/* ==========================================================================
   The body: one standing pose in a 400 x 600 box, centre line x = 200.
   Fixed landmarks (G) that hair, hats, clothes and accessories are drawn to:

     head (cranium)  top y 86, half-width at the temples 84 (every face shape keeps this,
                     so hair and hats fit all of them); eyes y 186 at x 200 +- 40
     ears            centre (200 +- 88, 196)
     neck            y 244..300, half-width 24
     shoulders       y ~304, joints at (124 / 276, 312)
     arms            shoulder -> wrist (106 / 294, 436), hands centred (104 / 296, 448)
     torso           302..458, sides x ~126..274
     waist           y 440 (bottoms start here, tops overlap down to ~458)
     legs            hips (172 / 228, 452) -> ankles (170 / 230, 566), leg width 44
     feet            soles at y ~590
   Profile picture crop: square (55, 38, 290, 290)
   ========================================================================== */
const G = {
  cx: 200, headTop: 86, templeW: 84, eyeY: 186, eyeDX: 40, browY: 156, noseY: 214, mouthY: 240,
  earX: 88, earY: 196, neckTop: 244, neckBot: 300, neckW: 24, shoulderY: 304,
  armL: 'M124 312Q104 372 106 436', armR: 'M276 312Q296 372 294 436', armW: 28,
  handL: [104, 450], handR: [296, 450], waistY: 440, hipY: 452,
  legL: 'M172 446L170 566', legR: 'M228 446L230 566', legW: 44, ankleY: 566, soleY: 590,
  torso: 'M176 292C152 296 132 300 122 314C116 336 124 384 130 440L132 460L268 460L270 440C276 384 284 336 278 314C268 300 248 296 224 292Z',
  pfp: [55, 38, 290, 290], full: [0, 0, 400, 600],
};

/* ---------- face shapes: right-side control points (the left side is mirrored); the cranium stays the same ---------- */
const SHAPES = [
  ['round', 'Round', [290, 196], [272, 240], 22, 262, 1],
  ['oval', 'Oval', [285, 192], [260, 242], 14, 270, 1],
  ['soft-square', 'Soft square', [290, 196], [284, 238], 38, 262, .9],
  ['heart', 'Heart', [291, 186], [250, 240], 6, 270, 1],
  ['long', 'Long', [283, 200], [264, 254], 18, 280, 1],
  ['wide', 'Wide', [297, 198], [286, 240], 30, 258, 1],
  ['diamond', 'Diamond', [293, 192], [256, 244], 8, 272, .85],
  ['pear', 'Pear', [288, 204], [291, 240], 34, 260, 1],
  ['bean', 'Soft round', [288, 202], [278, 248], 26, 266, 1.05],
  ['angular', 'Angular', [290, 192], [274, 246], 24, 268, .55],
];
SHAPES.forEach(([id, name, cheek, jaw, chinW, chinY, t]) => addAsset('shape', { id, name, cheek, jaw, chinW, chinY, t }));
function headPath(shape) {
  const s = assetOf('shape', shape) || AV.items.shape[0];
  const R = [[262, 102], [284, 146], s.cheek, s.jaw, [200 + s.chinW, s.chinY]];
  const pts = [[200, 86]].concat(R, R.slice().reverse().map(([x, y]) => [mirX(x), y]));
  // the chin points sit next to each other when chinW is small: drop the duplicate centre
  return smooth(pts, true, s.t);
}
const chinOf = shape => (assetOf('shape', shape) || AV.items.shape[0]).chinY;

/* ---------- ears: 10 styles, drawn behind the head ---------- */
const EARS = [
  ['round', 'Round', 15, 21, 0], ['small', 'Small', 12, 17, 0], ['large', 'Large', 19, 26, 0], ['tall', 'Tall', 13, 27, 0],
  ['wide', 'Wide', 19, 19, 0], ['lobed', 'Soft lobe', 15, 23, 1], ['pointed', 'Pointed', 15, 24, 2], ['flat', 'Close-set', 11, 20, 3],
  ['cupped', 'Cupped', 17, 23, 4], ['tiny', 'Tiny', 10, 14, 0],
];
EARS.forEach(([id, name, rx, ry, kind]) => addAsset('ears', { id, name, rx, ry, kind }));
function earSvg(id, skin, s) {
  const e = assetOf('ears', id) || AV.items.ears[0], x = 200 + s * (G.earX - (e.kind === 3 ? 4 : 0)), y = G.earY;
  const o = ink(skin), inner = shade(skin, -.16);
  let d;
  if (e.kind === 2) d = smooth([[x - s * 8, y - e.ry * .9], [x + s * e.rx * 1.25, y - e.ry * 1.25], [x + s * e.rx, y + e.ry * .3], [x + s * 2, y + e.ry * .95], [x - s * 8, y + e.ry * .6]]);
  else if (e.kind === 1) d = smooth([[x - s * 8, y - e.ry * .85], [x + s * e.rx * .9, y - e.ry * .8], [x + s * e.rx, y + e.ry * .2], [x + s * e.rx * .55, y + e.ry * 1.1], [x - s * 6, y + e.ry * .85]]);
  else if (e.kind === 4) d = smooth([[x - s * 8, y - e.ry * .9], [x + s * e.rx * 1.05, y - e.ry * .7], [x + s * e.rx * .8, y + e.ry * .5], [x, y + e.ry], [x - s * 8, y + e.ry * .5]]);
  else d = ellD(x, y, e.rx, e.ry);
  const ix = x + s * e.rx * .15;
  return P(d, skin, { o }) + L(`M${f1(ix - s * 3)} ${f1(y - e.ry * .5)}Q${f1(ix + s * e.rx * .5)} ${f1(y - e.ry * .2)} ${f1(ix + s * 1)} ${f1(y + e.ry * .45)}`, inner, 4) + L(`M${f1(ix)} ${f1(y - e.ry * .05)}q${f1(s * 4)} 2 ${f1(s * 1)} 8`, inner, 3, { op: .8 });
}

/* ---------- head, neck, body ---------- */
function headSvg(ctx) {
  const { skin, uid } = ctx, hp = headPath(ctx.face.shape), o = ink(skin);
  /* soft form shading: a darker sweep on the right and under the jaw, a light patch top-left */
  return `<clipPath id="${uid}hc"><path d="${hp}"/></clipPath>` + P(hp, skin, { o, w: 3.8 }) +
    `<linearGradient id="${uid}hs" x1="0" y1="0" x2="1" y2="0"><stop offset=".5" stop-color="${shade(skin, -.3)}" stop-opacity="0"/><stop offset="1" stop-color="${shade(skin, -.3)}" stop-opacity=".42"/></linearGradient>` +
    `<radialGradient id="${uid}hh" cx=".36" cy=".2" r=".5"><stop offset="0" stop-color="#ffffff" stop-opacity=".22"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="${uid}hj" x1="0" y1="0" x2="0" y2="1"><stop offset=".72" stop-color="${shade(skin, -.3)}" stop-opacity="0"/><stop offset="1" stop-color="${shade(skin, -.3)}" stop-opacity=".38"/></linearGradient>` +
    g(`<rect x="100" y="80" width="200" height="200" fill="url(#${uid}hs)"/><rect x="100" y="80" width="200" height="200" fill="url(#${uid}hj)"/><rect x="100" y="80" width="200" height="200" fill="url(#${uid}hh)"/>`, `clip-path="url(#${uid}hc)"`) +
    `<path d="${hp}" fill="none" stroke="${o}" stroke-width="3.8" stroke-linejoin="round"/>`;
}
function neckSvg(ctx) {
  const { skin } = ctx, o = ink(skin), c = chinOf(ctx.face.shape);
  return P(`M176 ${c - 30}L176 300Q200 312 224 300L224 ${c - 30}Z`, skin, { o }) + P(`M177 ${c - 6}Q200 ${c + 16} 223 ${c - 6}L223 ${c + 8}Q200 ${c + 26} 177 ${c + 8}Z`, shade(skin, -.24), { w: 0, op: .55 });
}
function bodySkinSvg(ctx) {
  const { skin } = ctx, o = ink(skin);
  return limb(G.legL, skin, G.legW, { o }) + limb(G.legR, skin, G.legW, { o }) + P(G.torso, skin, { o }) + limb(G.armL, skin, G.armW, { o }) + limb(G.armR, skin, G.armW, { o });
}
function handsSvg(ctx) {
  const { skin } = ctx, o = ink(skin);
  const hand = s => { const [x, y] = s < 0 ? G.handL : G.handR; return P(smooth([[x - 12, y - 10], [x + 11, y - 11], [x + 13, y + 6], [x + 2, y + 17], [x - 11, y + 8]]), skin, { o }) + P(smooth([[x - s * 9, y - 6], [x - s * 17, y - 3], [x - s * 15, y + 6], [x - s * 8, y + 5]]), skin, { o, w: 3 }); };
  return hand(-1) + hand(1);
}
