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
  pfp: [50, 26, 300, 300], full: [0, 0, 400, 600],
};

/* ---------- body shape: build (width), height, and head proportion. The head and the body are drawn in their own
   coordinates and scaled here, so every hairstyle, hat and outfit fits every combination. ---------- */
/* build: upper body width (shoulders, chest, arms, hands), leg and hip width, neck thickness */
[['slim', 'Slim', 1, .94, 1], ['average', 'Average', 1.12, 1.02, 1.12], ['athletic', 'Athletic', 1.24, 1.04, 1.24], ['sturdy', 'Sturdy', 1.3, 1.16, 1.32], ['broad', 'Broad', 1.38, 1.26, 1.4]]
  .forEach(([id, name, ux, lx, nk]) => addAsset('build', { id, name, ux, lx, nk }));
/* height: torso length and leg length (adult legs are long next to the torso; short is the old, younger look) */
[['short', 'Short', 1, 1.22], ['average', 'Average', 1.04, 1.42], ['tall', 'Tall', 1.08, 1.62]].forEach(([id, name, uy, ly]) => addAsset('height', { id, name, uy, ly }));
/* proportion: how big the head is next to the body (Cartoon is the classic big-head look; Mature is closer to a teen or adult) */
[['cartoon', 'Cartoon', 1, 0], ['balanced', 'Balanced', .85, -8], ['mature', 'Mature', .74, -16]].forEach(([id, name, k, dy]) => addAsset('prop', { id, name, k, dy }));
function headT(cfg) { const p = assetOf('prop', cfg.body && cfg.body.prop) || assetOf('prop', 'balanced'); return { k: p.k, dy: p.dy, t: `translate(200 ${300 + p.dy}) scale(${p.k}) translate(-200 -300)` }; }
/* the body in three layers: upper (torso, arms, tops, hands), lower (legs, bottoms, scaled from the hips) and feet (shoes, moved to the ankles but never stretched) */
function bodyT(cfg) {
  const b = assetOf('build', cfg.body && cfg.body.build) || assetOf('build', 'average'), h = assetOf('height', cfg.body && cfg.body.height) || assetOf('height', 'average');
  const ux = b.ux, uy = h.uy, lx = b.lx, ly = h.ly, hip = 300 + (446 - 300) * uy, ankle = hip + (566 - 446) * ly;
  return { ux, uy, lx, ly, hip, ankle, nk: b.nk, U: `translate(200 300) scale(${ux} ${uy}) translate(-200 -300)`, L: `translate(200 ${f1(hip)}) scale(${lx} ${ly}) translate(-200 -446)`, F: `translate(200 ${f1(ankle)}) scale(${lx} 1) translate(-200 -566)`, P: `translate(0 ${f1(ankle - 566)})` };
}
/* a box given in head coordinates (or body coordinates) mapped to the page for this avatar */
function mapBox(box, kind, cfg) {
  const [x, y, w, h] = box;
  if (kind === 'h') { const { k, dy } = headT(cfg); return [200 + (x - 200) * k, 300 + (y - 300) * k + dy, w * k, h * k]; }
  if (kind === 'u' || kind === 'b') { const t = bodyT(cfg); return [200 + (x - 200) * t.ux, 300 + (y - 300) * t.uy, w * t.ux, h * t.uy]; }
  if (kind === 'l') { const t = bodyT(cfg); return [200 + (x - 200) * t.lx, t.hip + (y - 446) * t.ly, w * t.lx, h * t.ly]; }
  return box;
}

/* ---------- face definition: soft (round cheeks), defined (cheekbones, a firmer jaw), strong ---------- */
[['soft', 'Soft', 0], ['defined', 'Defined', 1], ['strong', 'Strong', 2]].forEach(([id, name, lv]) => addAsset('def', { id, name, lv }));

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
    g(defShade(ctx) + `<rect x="100" y="80" width="200" height="200" fill="url(#${uid}hs)"/><rect x="100" y="80" width="200" height="200" fill="url(#${uid}hj)"/><rect x="100" y="80" width="200" height="200" fill="url(#${uid}hh)"/>`, `clip-path="url(#${uid}hc)"`) +
    `<path d="${hp}" fill="none" stroke="${o}" stroke-width="3.8" stroke-linejoin="round"/>`;
}
function defShade(ctx) {
  const lv = (assetOf('def', ctx.face.def) || { lv: 0 }).lv; if (!lv) return '';
  const sh = shade(ctx.skin, -.34), s = assetOf('shape', ctx.face.shape) || AV.items.shape[0], op = lv === 1 ? .16 : .26, jy = s.jaw[1];
  /* soft shadows under the cheekbones and toward the jaw corners, a light plane on the chin: the face reads older and less round */
  const cx = s.cheek[0] - 200, jx = s.jaw[0] - 200;
  return both(sd => `<ellipse cx="${200 + sd * (cx - 26)}" cy="230" rx="22" ry="7" transform="rotate(${sd * -28} ${200 + sd * (cx - 26)} 230)" fill="${sh}" opacity="${op}"/>`) +
    both(sd => `<ellipse cx="${200 + sd * (jx - 10)}" cy="${jy + 2}" rx="${lv === 1 ? 16 : 20}" ry="9" transform="rotate(${sd * -48} ${200 + sd * (jx - 10)} ${jy + 2})" fill="${sh}" opacity="${op * 1.1}"/>`) +
    E(200, s.chinY - 9, 13 + s.chinW * .4, 5.5, '#ffffff', { w: 0, op: lv === 1 ? .1 : .15 }) +
    (lv === 2 ? L(`M${200 - cx + 22} 210Q${200 - cx + 30} 228 ${200 - cx + 40} 236`, sh, 2, { op: .22 }) + L(`M${200 + cx - 22} 210Q${200 + cx - 30} 228 ${200 + cx - 40} 236`, sh, 2, { op: .22 }) : '');
}
function neckSvg(ctx) {
  const { skin } = ctx, o = ink(skin), c = chinOf(ctx.face.shape), nb = ctx.neckBot || 300;
  const nw = 24 * (ctx.neckK || 1), l = 200 - nw, r = 200 + nw;
  return P(`M${f1(l)} ${c - 30}L${f1(l)} ${nb}Q200 ${nb + 12} ${f1(r)} ${nb}L${f1(r)} ${c - 30}Z`, skin, { o }) + P(`M177 ${c - 6}Q200 ${c + 16} 223 ${c - 6}L223 ${c + 8}Q200 ${c + 26} 177 ${c + 8}Z`, shade(skin, -.24), { w: 0, op: .55 });
}
function legsSkinSvg(ctx) { const { skin } = ctx, o = ink(skin); return limb(G.legL, skin, G.legW, { o }) + limb(G.legR, skin, G.legW, { o }); }
function upperSkinSvg(ctx) { const { skin } = ctx, o = ink(skin); return P(G.torso, skin, { o }) + limb(G.armL, skin, G.armW, { o }) + limb(G.armR, skin, G.armW, { o }); }
function handsSvg(ctx) {
  const { skin } = ctx, o = ink(skin);
  const hand = s => { const [x, y] = s < 0 ? G.handL : G.handR; return P(smooth([[x - 12, y - 10], [x + 11, y - 11], [x + 13, y + 6], [x + 2, y + 17], [x - 11, y + 8]]), skin, { o }) + P(smooth([[x - s * 9, y - 6], [x - s * 17, y - 3], [x - s * 15, y + 6], [x - s * 8, y + 5]]), skin, { o, w: 3 }); };
  return hand(-1) + hand(1);
}
