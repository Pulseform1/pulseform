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
  cx: 200, headTop: 86, templeW: 84, eyeY: 186, eyeDX: 40, browY: 159, noseY: 220, mouthY: 249,
  earX: 88, earY: 196, neckTop: 244, neckBot: 300, neckW: 24, shoulderY: 304,
  armL: 'M124 312Q97 384 105 464', armR: 'M276 312Q303 384 295 464', armW: 28, armC: 97, armCY: 386, wristX: 105, wristY: 464, shX: 127, shY: 318,
  handL: [103, 478], handR: [297, 478], waistY: 440, hipY: 452,
  legL: 'M172 446L170 566', legR: 'M228 446L230 566', legW: 44, ankleY: 566, soleY: 590,
  torso: 'M176 292C152 296 132 300 122 314C116 336 124 384 130 440L132 460L268 460L270 440C276 384 284 336 278 314C268 300 248 296 224 292Z',
  pfp: [50, 26, 300, 300], full: [0, 0, 400, 600],
};

/* ---------- body shape: build (width), height, and head proportion. The head and the body are drawn in their own
   coordinates and scaled here, so every hairstyle, hat and outfit fits every combination. ---------- */
/* build: upper body width (shoulders, chest, arms, hands), leg and hip width, neck thickness */
[['slim', 'Slim', .74, .7, .74], ['average', 'Average', .8, .76, .8], ['athletic', 'Athletic', .9, .84, .9], ['sturdy', 'Sturdy', 1.04, .98, 1.04], ['broad', 'Broad', 1.18, 1.1, 1.16]]
  .forEach(([id, name, ux, lx, nk]) => addAsset('build', { id, name, ux, lx, nk }));
/* height: torso length and leg length (adult legs are long next to the torso; short is the old, younger look) */
[['short', 'Short', 1.02, 1.42], ['average', 'Average', 1.06, 1.66], ['tall', 'Tall', 1.1, 1.86]].forEach(([id, name, uy, ly]) => addAsset('height', { id, name, uy, ly }));
/* proportion: how big the head is next to the body (Cartoon is the classic big-head look; Mature is closer to a teen or adult) */
[['cartoon', 'Cartoon', 1, 0], ['balanced', 'Balanced', .84, -8], ['mature', 'Mature', .74, -16], ['realistic', 'Realistic', .64, -15], ['modern', 'Modern', .75, -19]].forEach(([id, name, k, dy]) => addAsset('prop', { id, name, k, dy }));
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
/* adult face shapes: the cheekbones are never wider than the temples, the jaw tapers, the chin sits low (a longer face) */
const SHAPES = [
  ['round', 'Round', [284, 198], [270, 248], 24, 280, 1],
  ['oval', 'Oval', [282, 196], [260, 252], 16, 286, 1],
  ['soft-square', 'Soft square', [284, 198], [276, 250], 34, 280, .9],
  ['heart', 'Heart', [285, 190], [250, 250], 8, 288, 1],
  ['long', 'Long', [279, 200], [262, 260], 18, 294, 1],
  ['wide', 'Wide', [288, 200], [280, 248], 30, 276, 1],
  ['diamond', 'Diamond', [287, 194], [256, 252], 10, 288, .85],
  ['pear', 'Pear', [281, 206], [282, 250], 32, 278, 1],
  ['bean', 'Soft round', [283, 204], [272, 254], 26, 284, 1.05],
  ['angular', 'Angular', [284, 194], [272, 252], 22, 286, .55],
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
  const o = skinInk(skin), inner = shade(skin, -.16);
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
  const { skin, uid } = ctx, hp = headPath(ctx.face.shape), o = skinInk(skin);
  /* soft form shading: a darker sweep on the right and under the jaw, a light patch top-left */
  return `<clipPath id="${uid}hc"><path d="${hp}"/></clipPath><radialGradient id="${uid}hr" cx=".4" cy=".38" r=".66" fx=".36" fy=".3"><stop offset="0" stop-color="${shade(skin, .18)}"/><stop offset=".5" stop-color="${skin}"/><stop offset=".85" stop-color="${shade(skin, -.2)}"/><stop offset="1" stop-color="${shade(skin, -.32)}"/></radialGradient>` + P(hp, `url(#${uid}hr)`, { o, w: 2.6, flat: 1 }) +
    `<linearGradient id="${uid}hs" x1="0" y1="0" x2="1" y2="0"><stop offset=".5" stop-color="${shade(skin, -.3)}" stop-opacity="0"/><stop offset="1" stop-color="${shade(skin, -.3)}" stop-opacity=".42"/></linearGradient>` +
    `<radialGradient id="${uid}hh" cx=".36" cy=".2" r=".5"><stop offset="0" stop-color="#ffffff" stop-opacity=".22"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="${uid}hj" x1="0" y1="0" x2="0" y2="1"><stop offset=".72" stop-color="${shade(skin, -.3)}" stop-opacity="0"/><stop offset="1" stop-color="${shade(skin, -.3)}" stop-opacity=".38"/></linearGradient>` +
    `<linearGradient id="${uid}hf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(skin, -.45)}" stop-opacity=".42"/><stop offset="1" stop-color="${shade(skin, -.45)}" stop-opacity="0"/></linearGradient>` +
    g(`<rect x="100" y="100" width="200" height="62" fill="url(#${uid}hf)"/>` + spot(160, 228, 26, 16, blushOf(skin), .16) + spot(240, 228, 26, 16, blushOf(skin), .16) + defShade(ctx) + sculpt(ctx) + `<rect x="100" y="80" width="200" height="200" fill="url(#${uid}hs)"/><rect x="100" y="80" width="200" height="200" fill="url(#${uid}hj)"/><rect x="100" y="80" width="200" height="200" fill="url(#${uid}hh)"/>`, `clip-path="url(#${uid}hc)"`) +
    `<path d="${hp}" fill="none" stroke="${o}" stroke-width="1.3" stroke-opacity=".5" stroke-linejoin="round"/>`;
}
function sculpt(ctx) {
  const sk = ctx.skin, dk = shade(sk, -.45), sh = assetOf('shape', ctx.face.shape) || AV.items.shape[0], dx = ctx.eyeDX || 40;
  return spot(186, 132, 40, 22, '#ffffff', .16) +                                   /* forehead */
    both(s => spot(200 + s * dx, 178, 24, 15, dk, .2)) +                              /* eye sockets under the brow */
    both(s => spot(200 + s * 76, 160, 14, 34, dk, .18)) +                             /* temples */
    spot(158, 212, 20, 11, '#ffffff', .2) + spot(242, 212, 18, 10, '#ffffff', .08) +   /* cheekbones (left lit) */
    spot(200, sh.chinY - 4, 40, 10, dk, .12);                                         /* under the jaw line */
}
function defShade(ctx) {
  const lv = (assetOf('def', ctx.face.def) || { lv: 0 }).lv; if (!lv) return '';
  const sh = shade(ctx.skin, -.34), s = assetOf('shape', ctx.face.shape) || AV.items.shape[0], op = lv === 1 ? .16 : .26, jy = s.jaw[1];
  /* soft shadows under the cheekbones and toward the jaw corners, a light plane on the chin: the face reads older and less round */
  const cx = s.cheek[0] - 200, jx = s.jaw[0] - 200;
  const sk = shade(ctx.skin, -.4), o2 = lv === 1 ? .22 : .34;
  return both(sd => spot(200 + sd * (cx - 24), 232, 30, 11, sk, o2, sd * -26)) + both(sd => spot(200 + sd * (jx - 8), jy + 4, 26, 12, sk, o2, sd * -50)) +
    spot(200, s.chinY - 10, 16 + s.chinW * .4, 7, '#ffffff', lv === 1 ? .16 : .22) + spot(200, 150, 34, 14, '#ffffff', .1);
}
function neckSvg(ctx) {
  const { skin } = ctx, o = skinInk(skin), c = chinOf(ctx.face.shape), nb = ctx.neckBot || 300;
  const nw = 24 * (ctx.neckK || 1), l = 200 - nw, r = 200 + nw;
  return P(`M${f1(l)} ${c - 30}L${f1(l)} ${nb}Q200 ${nb + 12} ${f1(r)} ${nb}L${f1(r)} ${c - 30}Z`, skin, { o }) + spot(200, c + 6, 34, 16, shade(skin, -.5), .6);
}
/* limbs with real shape: shoulder, upper arm, elbow, forearm, wrist; hip, thigh, knee, calf, ankle */
const ARM_PROF = [[0, 15.5], [.3, 14.2], [.52, 12], [.68, 12.6], [.88, 10.6], [1, 9.6]], LEG_PROF = [[0, 24], [.28, 22], [.52, 17], [.66, 18.6], [.86, 14], [1, 12]];
function armPath(s) { const a = armGeo(s); return s < 0 ? taper([a.sx, a.sy], [a.cx, a.cy], [a.wx, a.wy], ARM_PROF) : taper([400 - a.sx, a.sy], [400 - a.cx, a.cy], [400 - a.wx, a.wy], ARM_PROF); }
function legPath(s) { return s < 0 ? taper([172, 446], [171, 506], [170, 566], LEG_PROF) : taper([228, 446], [229, 506], [230, 566], LEG_PROF); }
function limbShade(d, skin, uid, k, s) {
  /* the side away from the light (right) is darker; a soft highlight runs down the lit side */
  return `<clipPath id="${uid}${k}"><path d="${d}"/></clipPath>` + g(`<path d="${d}" transform="translate(7 0)" fill="${shade(skin, -.28)}" opacity=".32"/><path d="${d}" transform="translate(-6 -2) scale(1 1)" fill="none" stroke="#ffffff" stroke-width="3" opacity=".1"/>`, `clip-path="url(#${uid}${k})"`);
}
function legsSkinSvg(ctx) {
  const { skin, uid } = ctx, o = skinInk(skin);
  return both(s => { const d = legPath(s); return P(d, skin, { o, w: 3 }) + limbShade(d, skin, uid, 'lg' + (s < 0 ? 'l' : 'r'), s) + `<path d="${d}" fill="none" stroke="${o}" stroke-width="1.5" stroke-opacity=".5"/>` + L(`M${f1(s < 0 ? 163 : 223)} 508q4 3 10 0`, shade(skin, -.3), 1.6, { op: .45 }); });
}
function upperSkinSvg(ctx) {
  const { skin, uid } = ctx, o = skinInk(skin);
  return P(G.torso, skin, { o, w: 3 }) + both(s => { const d = armPath(s); return P(d, skin, { o, w: 3 }) + limbShade(d, skin, uid, 'ar' + (s < 0 ? 'l' : 'r'), s) + `<path d="${d}" fill="none" stroke="${o}" stroke-width="1.5" stroke-opacity=".5"/>` + (RPOSE && (s < 0 ? RPOSE.L : RPOSE.R) ? '' : L(`M${f1(s < 0 ? 100 : 290)} 384q4 2 9 -1`, shade(skin, -.3), 1.4, { op: .4 })); });
}
/* relaxed open hands, palms toward the body: a slim palm, four fingers hanging with a soft curl, the thumb in front */
function handsSvg(ctx) {
  const { skin } = ctx, o = skinInk(skin), dk = shade(skin, -.28);
  const finger = (x0, y0, x1, y1, cx, cy, w) => { const d = `M${f1(x0)} ${f1(y0)}Q${f1(cx)} ${f1(cy)} ${f1(x1)} ${f1(y1)}`; return `<path d="${d}" fill="none" stroke="${o}" stroke-width="${f1(w + 1.3)}" stroke-opacity=".6" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${skin}" stroke-width="${f1(w)}" stroke-linecap="round"/>`; };
  const hand = s => {
    const [x0, y0] = s < 0 ? G.handL : G.handR, x = x0, y = y0 - 8, n = -s;   // n points toward the body
    const palm = smooth([[x + s * 7, y - 6], [x + s * 8.5, y + 6], [x + s * 6.5, y + 15], [x + n * 5.5, y + 16], [x + n * 7.5, y + 5], [x + n * 6.5, y - 6]], true, .9);
    let f = '';
    // back fingers first (outer edge), the front ones last; each curls slightly toward the body
    [[s * 5.2, 15, 11, 3], [s * 1.8, 17, 14, 3.4], [n * 1.6, 17, 14.5, 3.4], [n * 4.8, 15, 12, 3.1]].forEach(([dx, sy, len, w]) =>
      f += finger(x + dx, y + sy - 3, x + dx + n * 2.2, y + sy + len, x + dx + s * .6, y + sy + len * .6, w));
    const thumb = finger(x + n * 6, y + 2, x + n * 7.5, y + 14, x + n * 9.5, y + 7, 3.8);
    return f + P(palm, skin, { o, w: 2.4 }) + E(x + s * 3, y + 6, 4, 8, dk, { w: 0, op: .22 }) + thumb +
      L(`M${f1(x + n * 3)} ${f1(y - 2)}q${f1(n * 1.5)} 5 ${f1(n * 1)} 10`, '#ffffff', 1.3, { op: .2 });
  };
  /* a closed fist (for poses): the back of the hand, four knuckles along the end and the thumb wrapped across the front */
  const fist = s => {
    const [x0, y0] = s < 0 ? G.handL : G.handR, x = x0, y = y0 - 8, n = -s;
    const back = smooth([[x + s * 8, y - 6], [x + s * 10, y + 8], [x + s * 9, y + 19], [x + n * 9, y + 20], [x + n * 10, y + 8], [x + n * 8, y - 6]], true, .9);
    const kn = [-6.6, -2.2, 2.2, 6.6].map(dx => E(x + dx, y + 19, 3.4, 3, skin, { o, w: 1.6 })).join('');
    return P(back, skin, { o, w: 2.4 }) + kn + [-4.4, 0, 4.4].map(dx => L(`M${f1(x + dx)} ${f1(y + 12)}l0 6`, o, 1.2, { op: .4 })).join('') +
      P(`M${f1(x + n * 9)} ${f1(y + 4)}Q${f1(x)} ${f1(y + 7)} ${f1(x + s * 3)} ${f1(y + 12)}Q${f1(x)} ${f1(y + 15)} ${f1(x + n * 9.5)} ${f1(y + 12)}Z`, skin, { o, w: 1.8 }) +
      E(x + s * 3, y + 3, 4, 7, dk, { w: 0, op: .2 });
  };
  /* an iced-out watch on the wrist (poses only): a diamond band and bezel, sparkles and a pale blue face */
  const watch = s => {
    const [x0, y0] = s < 0 ? G.handL : G.handR, x = x0, y = y0 - 15, ice = '#eef4fb', rim = '#9aa8b8';
    let d = P(`M${x - 13} ${y - 6}L${x + 13} ${y - 6}L${x + 13} ${y + 5}L${x - 13} ${y + 5}Z`, ice, { o: rim, w: 1.4 });
    for (let i = -11; i <= 11; i += 3.7) d += C(x + i, y - 2.6, 1.3, '#ffffff', { o: '#b8d4ee', w: .6 }) + C(x + i + 1.8, y + 1.8, 1.3, '#ffffff', { o: '#b8d4ee', w: .6 });
    d += C(x, y, 8.6, ice, { o: rim, w: 1.4 });
    for (let a = 0; a < 12; a++) { const t = a * Math.PI / 6; d += C(x + Math.cos(t) * 7.2, y + Math.sin(t) * 7.2, 1.2, '#ffffff', { o: '#a9c8e6', w: .5 }); }
    d += C(x, y, 5.6, '#cfe6ff', { o: '#7f95ad', w: 1 }) + L(`M${x} ${y}l0 -3.6M${x} ${y}l2.6 1.2`, '#34404e', 1, {}) + C(x - 2, y - 2, 1.4, '#ffffff', { w: 0, op: .9 });
    const star = (sx, sy, r) => P(`M${sx} ${sy - r}L${sx + r * .25} ${sy - r * .25}L${sx + r} ${sy}L${sx + r * .25} ${sy + r * .25}L${sx} ${sy + r}L${sx - r * .25} ${sy + r * .25}L${sx - r} ${sy}L${sx - r * .25} ${sy - r * .25}Z`, '#ffffff', { w: 0 });
    return d + star(x + 9, y - 8, 4.2) + star(x - 10, y + 6, 3);
  };
  if (RPOSE && RPOSE.crossed) return '';
  return both(s => { const wp = RPOSE && (s < 0 ? RPOSE.L : RPOSE.R); if (wp && wp.watch) { const [x0, y0] = s < 0 ? G.handL : G.handR, h = trf(hand(s) + watch(s), `translate(${x0} ${y0 - 14}) scale(1.32) translate(${-x0} ${-(y0 - 14)})`); return trf(h, handT(s)); } if (RPOSE && (s < 0 ? RPOSE.L : RPOSE.R) && (s < 0 ? RPOSE.L : RPOSE.R).fist) { const [x0, y0] = s < 0 ? G.handL : G.handR; return trf(trf(fist(s), `translate(${x0} ${y0 - 14}) scale(1.55) translate(${-x0} ${-(y0 - 14)})`), handT(s)); } const pp = RPOSE && (s < 0 ? RPOSE.L : RPOSE.R); if (pp && pp.hide) return ''; const [x0, y0] = s < 0 ? G.handL : G.handR, h = trf(hand(s), `translate(${x0} ${y0 - 14}) scale(1.32) translate(${-x0} ${-(y0 - 14)})`), t = handT(s); return t ? trf(h, t) : h; });
}
