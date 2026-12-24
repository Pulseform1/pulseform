/* ==========================================================================
   Face features: eyes (20), brows (15), noses (12), mouths (20),
   expressions (15), details (8) and freckles (0 to 3).
   An expression changes brows, eyelids and sometimes the mouth, on top of the
   chosen styles, so every combination still looks like the same person.
   ========================================================================== */
const DARK = '#24172b', WHITE = '#fffdf8', MOUTH_IN = '#5b1d32', TONGUE = '#ff7d8f', TEETH = '#fffaf2';

/* ---------- eyes ---------- */
// kind 'w' = whites + iris; 'd' = solid cartoon dot. w/h half sizes, tilt lifts the outer corner, ir iris scale, lash 0-3, low lower lash, hl highlights
const EYES = [
  ['classic', 'Classic', { kind: 'w', shape: 'almond', w: 15, h: 11, ir: .78, lash: 1 }],
  ['round', 'Round', { kind: 'w', shape: 'round', w: 14, h: 14, ir: .7, lash: 1 }],
  ['bright', 'Big & bright', { kind: 'w', shape: 'round', w: 16, h: 17, ir: .74, lash: 1, hl: 2 }],
  ['lashes', 'Lashes', { kind: 'w', shape: 'almond', w: 16, h: 10, ir: .8, lash: 3 }],
  ['winged', 'Winged', { kind: 'w', shape: 'almond', w: 16, h: 10, ir: .8, lash: 2, tilt: 3 }],
  ['hooded', 'Hooded', { kind: 'w', shape: 'hooded', w: 15, h: 10, ir: .82, lash: 1 }],
  ['soft', 'Soft', { kind: 'w', shape: 'almond', w: 15, h: 9, ir: .9, lash: 1, lid: .22 }],
  ['upturned', 'Upturned', { kind: 'w', shape: 'almond', w: 15, h: 10, ir: .8, lash: 1, tilt: 4 }],
  ['downturned', 'Downturned', { kind: 'w', shape: 'almond', w: 15, h: 10, ir: .8, lash: 1, tilt: -3 }],
  ['narrow', 'Narrow', { kind: 'w', shape: 'almond', w: 16, h: 7.5, ir: .95, lash: 1 }],
  ['smooth-lid', 'Smooth lid', { kind: 'w', shape: 'smooth', w: 16, h: 8.5, ir: .9, lash: 1, tilt: 1.5 }],
  ['sparkle', 'Sparkle', { kind: 'w', shape: 'round', w: 15, h: 15, ir: .78, lash: 1, hl: 3 }],
  ['dot', 'Dot', { kind: 'd', rx: 6.5, ry: 8.5 }],
  ['bean', 'Bean', { kind: 'd', rx: 6, ry: 11 }],
  ['small-dot', 'Small dot', { kind: 'd', rx: 4.8, ry: 5.8 }],
  ['button', 'Button', { kind: 'd', rx: 8.5, ry: 8.5, big: 1 }],
  ['gentle', 'Gentle', { kind: 'w', shape: 'almond', w: 14, h: 10, ir: .8, lash: 1, low: 1 }],
  ['liner', 'Bold liner', { kind: 'w', shape: 'almond', w: 15, h: 10, ir: .8, lash: 2, low: 2 }],
  ['cartoon', 'Big iris', { kind: 'w', shape: 'round', w: 14, h: 15, ir: .98, lash: 1 }],
  ['ringed', 'Ringed iris', { kind: 'w', shape: 'round', w: 15, h: 14, ir: .82, lash: 1, ring: 1 }],
];
EYES.forEach(([id, name, p]) => addAsset('eyes', Object.assign({ id, name }, p)));

function eyeOutline(e, cx, cy, s) {
  const w = e.w, h = e.h, t = e.tilt || 0, ix = cx - s * w, ox = cx + s * w;
  if (e.shape === 'round') {
    const top = [], bot = [];
    for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6; top.push([cx - s * w * Math.cos(a), cy - h * Math.sin(a) - t * (s * Math.cos(a) < 0 ? 0 : 0) - t * (i / 6) * .6]); }
    for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; bot.push([cx + s * w * Math.cos(a), cy + h * Math.sin(a)]); }
    return { top, bot };
  }
  const flat = e.shape === 'hooded' ? .72 : e.shape === 'smooth' ? .85 : 1;
  const top = [[ix, cy + 1], [cx - s * w * .45, cy - h * flat], [cx + s * w * .35, cy - h * flat - t * .55], [ox, cy - t]];
  const bot = [[cx + s * w * .4, cy + h * .78 - t * .35], [cx - s * w * .4, cy + h * .82]];
  return { top, bot };
}
function eyeSvg(id, cx, cy, s, ctx, X) {
  const e = assetOf('eyes', id) || AV.items.eyes[0], skin = ctx.skin, col = ctx.face.eyeColor || PAL.eye[0], uid = ctx.uid + 'e' + (s < 0 ? 'l' : 'r');
  const mode = X.mode || 'open', look = X.look || [0, 0];
  const happy = (w, sq) => L(`M${f1(cx - w)} ${f1(cy + 3)}Q${f1(cx)} ${f1(cy - (sq ? 9 : 12))} ${f1(cx + w)} ${f1(cy + 3)}`, DARK, 4.5);
  const closed = w => L(`M${f1(cx - w)} ${f1(cy - 1)}Q${f1(cx)} ${f1(cy + 8)} ${f1(cx + w)} ${f1(cy - 1)}`, DARK, 4.2) + (e.lash >= 2 || e.lash === 3 ? L(`M${f1(cx + s * w)} ${f1(cy - 1)}l${f1(s * 5)} -3`, DARK, 3) : '');
  if (mode === 'happy') return happy(e.kind === 'd' ? 9 : e.w * .9);
  if (mode === 'closed') return closed(e.kind === 'd' ? 9 : e.w * .9);
  const lidT = clamp((X.lidT || 0) + (e.lid || 0), 0, .85), lidB = clamp(X.lidB || 0, 0, .6), wide = X.wide ? 1.16 : 1;
  if (e.kind === 'd') {
    const rx = e.rx * ctx.eyeK * 1.04 * (wide > 1 ? 1.1 : 1), ry = e.ry * ctx.eyeK * 1.04 * wide, d = ellD(cx + look[0], cy + look[1], rx, ry);
    /* glossy dot eyes: a soft shadow ring around them and a gentle lid line, so they sit in the face */
    let out = spot(cx + look[0], cy + look[1] + 1, rx * 1.9, ry * 1.6, shade(ctx.skin, -.35), .28) + `<clipPath id="${uid}"><path d="${d}"/></clipPath>` + P(d, DARK, { w: 0 }) +
      C(cx + look[0] - rx * .3, cy + look[1] - ry * .35, Math.max(1.8, rx * (e.big ? .42 : .34)), '#ffffff', { w: 0 }) + (e.big ? C(cx + rx * .35, cy + ry * .35, 1.6, '#ffffff', { w: 0 }) : '');
    if (X.sparkle) out += C(cx + rx * .3, cy - ry * .1, 1.7, '#ffffff', { w: 0 });
    if (lidT > 0) out += g(`<rect x="${cx - rx - 3}" y="${cy - ry - 3}" width="${2 * rx + 6}" height="${f1((2 * ry + 4) * lidT + 2)}" fill="${skin}"/>`, `clip-path="url(#${uid})"`) + L(`M${f1(cx - rx - 1)} ${f1(cy - ry + (2 * ry) * lidT)}L${f1(cx + rx + 1)} ${f1(cy - ry + (2 * ry) * lidT)}`, DARK, 2.6);
    return out;
  }
  const ew = Object.assign({}, e, { w: e.w * ctx.eyeK, h: e.h * wide * ctx.eyeK, tilt: (e.tilt || 0) + ctx.eyeTilt });
  const { top, bot } = eyeOutline(ew, cx, cy, s), shape = smooth(top.concat(bot), true, .95), topLine = smooth(top, false, .95);
  const ir = Math.min(ew.w, ew.h * 1.05) * (e.ir || .8) * (X.wide ? .82 : 1), ix = cx + s * .5 + look[0], iy = cy + 1 + look[1];
  let inner = P(shape, WHITE, { w: 0 }) + E(cx, cy - ew.h * .95, ew.w * 1.2, ew.h * .62, shade(skin, -.45), { w: 0, op: .22 }) +
    C(ix, iy, ir, irisPaint(col), { w: 0, flat: 1 }) + C(ix, iy, ir, 'none', { w: 2.4, o: shade(col, -.55), flat: 1 }) + (e.ring ? C(ix, iy, ir * .7, 'none', { w: 1.6, o: shade(col, .4) }) : '') +
    E(ix, iy + ir * .25, ir * .7, ir * .55, shade(col, .28), { w: 0, op: .45 }) + C(ix, iy, ir * .48, '#140b16', { w: 0 }) +
    C(ix - ir * .38, iy - ir * .42, Math.max(1.8, ir * .3), '#ffffff', { w: 0 }) + C(ix + ir * .35, iy + ir * .3, Math.max(1, ir * .13), '#ffffff', { w: 0 });
  if ((e.hl || 0) >= 2) inner += C(ix + ir * .4, iy - ir * .5, ir * .16, '#ffffff', { w: 0 });
  if ((e.hl || 0) >= 3 || X.sparkle) inner += trf(`<path d="M0-5Q.8-.8 5 0Q.8 .8 0 5Q-.8 .8-5 0Q-.8-.8 0-5Z" fill="#ffffff"/>`, `translate(${f1(ix + ir * .42)} ${f1(iy - ir * .38)})`);
  /* eyelids: skin drawn over the top (and bottom), clipped to the eye, with the lid edge as a line */
  const top0 = cy - ew.h - 2, H = 2 * ew.h + 4;
  if (lidT > 0) inner += `<rect x="${f1(cx - ew.w - 4)}" y="${f1(top0 - 2)}" width="${f1(2 * ew.w + 8)}" height="${f1(H * lidT + 2)}" fill="${skin}"/>` + L(`M${f1(cx - ew.w - 4)} ${f1(top0 + H * lidT)}L${f1(cx + ew.w + 4)} ${f1(top0 + H * lidT)}`, ink(skin), 2.4);
  if (lidB > 0) inner += `<rect x="${f1(cx - ew.w - 4)}" y="${f1(top0 + H * (1 - lidB))}" width="${f1(2 * ew.w + 8)}" height="${f1(H * lidB + 2)}" fill="${skin}"/>`;
  let out = `<clipPath id="${uid}"><path d="${shape}"/></clipPath>` + g(inner, `clip-path="url(#${uid})"`);
  out += `<path d="${smooth(bot.concat([top[0]]).reverse().concat([top[3]]), false, .95)}" fill="none" stroke="${shade(skin, -.38)}" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>`;
  out += L(topLine, DARK, e.lash ? 4.4 : 3);
  if (e.lash === 2) out += L(`M${f1(top[3][0])} ${f1(top[3][1])}l${f1(s * 7)} -4.5`, DARK, 3.6);
  if (e.lash === 3) for (let i = 0; i < 3; i++) { const p = top[3]; out += L(`M${f1(p[0] - s * i * 4)} ${f1(p[1] - i * 1.6)}l${f1(s * (5 - i))} -${f1(4.5 - i * .5)}`, DARK, 2.4); }
  if (e.low) out += L(smooth([[bot[1][0], bot[1][1]], [bot[0][0], bot[0][1]]], false), DARK, e.low === 2 ? 2.8 : 1.8, { op: .8 });
  if (e.shape === 'hooded') out += L(`M${f1(cx - s * ew.w * .7)} ${f1(cy - ew.h - 4)}Q${f1(cx)} ${f1(cy - ew.h - 8)} ${f1(cx + s * (ew.w + 1))} ${f1(cy - ew.h - 1)}`, ink(skin), 2, { op: .7 });
  else if (e.shape !== 'smooth' && ew.h > 9) out += L(`M${f1(cx - s * ew.w * .55)} ${f1(cy - ew.h - 6)}Q${f1(cx + s * 2)} ${f1(cy - ew.h - 9)} ${f1(cx + s * ew.w * .8)} ${f1(cy - ew.h - 5)}`, ink(skin), 1.6, { op: .45 });
  return out;
}

/* ---------- brows ---------- */
// L half length, arch, t0 inner thickness, t1 outer thickness, cap: square ends, fuzz: hair strokes
const BROWS = [
  ['natural', 'Natural', 15, 4, 6, 4], ['thin', 'Thin', 14, 4, 3.4, 2.4], ['thick', 'Thick', 16, 3, 9, 7], ['arched', 'Arched', 15, 8, 6, 3.4],
  ['straight', 'Straight', 15, .5, 6.5, 5], ['bushy', 'Bushy', 17, 3, 10, 8, { fuzz: 1 }], ['rounded', 'Rounded', 13, 7, 6, 6], ['angled', 'Angled', 15, 6, 7, 3.6, { peak: 1 }],
  ['short', 'Short', 10, 3, 6.5, 5.5], ['tapered', 'Tapered', 16, 5, 7.5, 2], ['flat-thick', 'Flat & thick', 15, 1, 9, 9, { cap: 1 }], ['high', 'High curve', 13, 10, 5, 4],
  ['feathered', 'Feathered', 15, 4, 7, 4.5, { fuzz: 2 }], ['block', 'Block', 13, 1, 8, 8, { cap: 1 }], ['lifted', 'Lifted', 15, 3, 6, 4, { lift: 4 }],
];
BROWS.forEach(([id, name, len, arch, t0, t1, ex]) => addAsset('brows', Object.assign({ id, name, len, arch, t0, t1 }, ex || {})));
function browSvg(id, s, col, X, dx = G.eyeDX) {
  const b = assetOf('brows', id) || AV.items.brows[0], cx = 200 + s * dx, by = G.browY + (X.dy || 0) + (s < 0 ? (X.dyL || 0) : (X.dyR || 0));
  const tilt = X.tilt || 0;   /* + lifts the inner ends (worried), - lowers them (determined) */
  const ix = cx - s * b.len * .95, ox = cx + s * b.len, iy = by + 3 - tilt, oy = by + 2 - (b.lift || 0) + tilt * .3;
  const mx = cx + s * (b.peak ? 5 : 1), my = by - b.arch * .9;
  const n = 7, pts = [], top = [], bot = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = (1 - t) * (1 - t) * ix + 2 * (1 - t) * t * mx + t * t * ox, y = (1 - t) * (1 - t) * iy + 2 * (1 - t) * t * (my - (b.peak ? 3 : 0)) + t * t * oy;
    const th = b.t0 + (b.t1 - b.t0) * t; pts.push([x, y]); top.push([x, y - th / 2]); bot.push([x, y + th / 2]);
  }
  const d = smooth(top.concat(bot.reverse()), true, b.peak ? .6 : b.cap ? .7 : .95);
  let out = P(d, col, { w: 1.6, o: shade(col, -.35) });
  if (b.fuzz) for (let i = 1; i < n; i++) { const [x, y] = pts[i], th = b.t0 + (b.t1 - b.t0) * i / n; out += L(`M${f1(x - s * 2)} ${f1(y + th * .4)}l${f1(s * 4)} -${f1(th * .9)}`, shade(col, b.fuzz === 2 ? .25 : -.2), 1.4, { op: .8 }); }
  return out;
}

/* ---------- noses ---------- */
const NOSES = [['button', 'Button'], ['soft', 'Soft curve'], ['round', 'Round'], ['small', 'Small'], ['pointed', 'Pointed'], ['wide', 'Wide'],
  ['nostrils', 'Nostrils'], ['long', 'Long'], ['snub', 'Snub'], ['bridge', 'Bridge'], ['bulb', 'Rounded tip'], ['shadow', 'Soft shadow']];
NOSES.forEach(([id, name]) => addAsset('nose', { id, name }));
/* every nose is sculpted the same way (no outlines): a shadow down the far side of the bridge, a soft shadow under the
   nose, nostrils, a lit tip; the styles differ in length, width, tip size and how much the nostrils show */
const NOSE_FORM = {
  button: { len: 10, w: 9, tip: 5.5, nos: 2 }, soft: { len: 20, w: 10, tip: 5, nos: 2.2 }, round: { len: 14, w: 11, tip: 7.5, nos: 2.2 },
  small: { len: 8, w: 7, tip: 4, nos: 1.6 }, pointed: { len: 24, w: 8, tip: 3.6, nos: 1.8, pt: 1 }, wide: { len: 16, w: 14, tip: 6, nos: 3 },
  nostrils: { len: 14, w: 10, tip: 5, nos: 3.2 }, long: { len: 30, w: 10, tip: 5.5, nos: 2.2 }, snub: { len: 10, w: 9, tip: 6, nos: 2.9, up: 1 },
  bridge: { len: 30, w: 10, tip: 5, nos: 2.2, br: 1 }, bulb: { len: 18, w: 12, tip: 8.5, nos: 2.4 }, shadow: { len: 22, w: 10, tip: 5, nos: 2.4 },
};
function noseSvg(id, skin) {
  const n = NOSE_FORM[id] || NOSE_FORM.shadow, y = G.noseY, sh = shade(skin, -.42), dk = shade(skin, -.58), ty = y + 2 - (n.up ? 2 : 0);
  let out = '';
  /* the far side of the bridge (light comes from the upper left) */
  out += `<path d="M${f1(202)} ${f1(ty - n.len)}Q${f1(204 + n.w * .55)} ${f1(ty - n.len * .3)} ${f1(200 + n.w * .9)} ${f1(ty + 4)}Q${f1(200 + n.w * .3)} ${f1(ty + 7)} ${f1(201)} ${f1(ty + 6)}Q${f1(204 + n.w * .1)} ${f1(ty - n.len * .2)} 202 ${f1(ty - n.len)}Z" fill="${sh}" opacity=".3"/>`;
  out += spot(200, ty + 8, n.w * 1.45, 5, sh, .45);
  /* the wings of the nose and the nostrils */
  out += both(s => spot(200 + s * n.w * .78, ty + 3, n.w * .5, n.tip * .7, sh, .3));
  out += both(s => E(200 + s * n.w * .42, ty + (n.up ? 5 : 6), n.nos * 1.25, n.nos * (n.up ? .9 : .7), dk, { w: 0, op: .65, flat: 1 }));
  if (n.pt) out += `<path d="M${f1(200 + n.w * .6)} ${f1(ty + 2)}L${f1(203)} ${f1(ty + 7)}" stroke="${sh}" stroke-width="1.6" opacity=".5" fill="none"/>`;
  if (n.br) out += `<path d="M196 ${f1(ty - n.len)}Q195 ${f1(ty - n.len * .4)} 197 ${f1(ty - 2)}" stroke="${sh}" stroke-width="1.6" opacity=".35" fill="none"/>`;
  /* the lit tip and a soft highlight down the bridge */
  out += spot(198.5, ty, n.tip * 1.1, n.tip * .85, '#ffffff', .4) + `<path d="M197.5 ${f1(ty - n.len + 2)}Q196.5 ${f1(ty - n.len * .45)} 198 ${f1(ty - 3)}" stroke="#ffffff" stroke-width="${f1(1.4 + n.tip * .2)}" stroke-linecap="round" opacity=".14" fill="none"/>`;
  return out;
}

/* ---------- mouths ---------- */
const MOUTHS = [['smile', 'Smile'], ['big-smile', 'Big smile'], ['grin', 'Grin'], ['small-smile', 'Small smile'], ['neutral', 'Neutral'], ['smirk', 'Smirk'],
  ['o', 'Little o'], ['open-happy', 'Open happy'], ['laugh', 'Laugh'], ['tongue', 'Tongue out'], ['cat', 'Cat smile'], ['dimple', 'Dimpled smile'],
  ['braces', 'Braces grin'], ['gap', 'Gap tooth'], ['pout', 'Pout'], ['wavy', 'Wavy'], ['side-open', 'Side smile'], ['frown', 'Slight frown'],
  ['beam', 'Beaming'], ['ah', 'Ah']];
MOUTHS.unshift(['lips-smile', 'Lips: smile'], ['lips-closed', 'Lips: relaxed'], ['lips-grin', 'Lips: grin'], ['lips-soft', 'Lips: soft'], ['lips-full', 'Lips: full']);
MOUTHS.forEach(([id, name]) => addAsset('mouth', { id, name }));
/* natural lips: a shaped upper lip (cupid's bow), a fuller lower lip with a highlight, and the line between them */
function lipsSvg(id, skin) {
  const y = G.mouthY, lip = mix(skin, '#b8475f', isDark(skin) ? .3 : .42), up = shade(lip, -.16), ln = shade(lip, -.45);
  const k = id === 'lips-soft' ? .86 : 1, ky = id === 'lips-full' ? 1.3 : 1, sm = id === 'lips-closed' || id === 'lips-full' || id === 'lips-soft' ? 0 : 3;
  const X = x => f1(200 + (x - 200) * k), Y = (yy, d = 0) => f1(y + (yy) * ky + d);
  const upper = `M${X(180)} ${Y(0, -sm)}Q${X(189)} ${Y(-6)} ${X(196)} ${Y(-5)}Q${X(200)} ${Y(-3)} ${X(204)} ${Y(-5)}Q${X(211)} ${Y(-6)} ${X(220)} ${Y(0, -sm)}Q${X(200)} ${Y(3)} ${X(180)} ${Y(0, -sm)}Z`;
  const lower = `M${X(182)} ${Y(1, -sm * .6)}Q${X(200)} ${Y(4)} ${X(218)} ${Y(1, -sm * .6)}Q${X(212)} ${Y(11)} ${X(200)} ${Y(12)}Q${X(188)} ${Y(11)} ${X(182)} ${Y(1, -sm * .6)}Z`;
  const line = `M${X(179)} ${Y(0, -sm - .5)}Q${X(200)} ${Y(4)} ${X(221)} ${Y(0, -sm - .5)}`;
  if (id === 'lips-grin') {
    const open = `M${X(182)} ${Y(0, -3)}Q${X(200)} ${Y(3)} ${X(218)} ${Y(0, -3)}Q${X(213)} ${Y(12)} ${X(200)} ${Y(13)}Q${X(187)} ${Y(12)} ${X(182)} ${Y(0, -3)}Z`, cid = 'lg' + hash32(skin).toString(36);
    return P(upper, up, { w: 0 }) + `<clipPath id="${cid}"><path d="${open}"/></clipPath>` + P(open, MOUTH_IN, { w: 0, flat: 1 }) + g(`<rect x="170" y="${Y(-4)}" width="60" height="7" fill="${TEETH}"/>`, `clip-path="url(#${cid})"`) +
      P(`M${X(186)} ${Y(10)}Q${X(200)} ${Y(16)} ${X(214)} ${Y(10)}Q${X(200)} ${Y(13)} ${X(186)} ${Y(10)}Z`, lip, { w: 0 }) + L(open, ln, 1.4, { op: .7 });
  }
  return P(lower, lip, { w: 0 }) + spot(198, y + 6 * ky, 6 * k, 2.2, '#ffffff', .4) + P(upper, up, { w: 0 }) + L(line, ln, 1.6, { op: .85 }) + L(`M${X(197)} ${Y(-5)}Q${X(200)} ${Y(-3.5)} ${X(203)} ${Y(-5)}`, shade(lip, .25), 1, { op: .5 });
}
function mouthSvg(id, skin) {
  if (String(id).startsWith('lips-')) return lipsSvg(id, skin);
  const y = G.mouthY, ln = mix(ink(skin), '#7a1f3d', .35), lw = 3.6;
  const openD = (w, h, top = 0) => `M${200 - w} ${y + top}Q200 ${y + top - 2} ${200 + w} ${y + top}Q${200 + w * .8} ${y + h} 200 ${y + h}Q${200 - w * .8} ${y + h} ${200 - w} ${y + top}Z`;
  const open = (w, h, tongue, teeth) => {
    const d = openD(w, h), id2 = 'm' + hash32(d + skin).toString(36);
    return `<clipPath id="${id2}"><path d="${d}"/></clipPath>` + P(d, MOUTH_IN, { o: ln, w: 3 }) + g((teeth ? `<rect x="${200 - w}" y="${y - 4}" width="${2 * w}" height="${f1(h * .32 + 3)}" fill="${TEETH}"/>` : '') + (tongue ? E(200, y + h * .95, w * .55, h * .45, TONGUE, { w: 0 }) : ''), `clip-path="url(#${id2})"`) + `<path d="${d}" fill="none" stroke="${ln}" stroke-width="3" stroke-linejoin="round"/>`;
  };
  switch (id) {
    case 'big-smile': return open(17, 15, 1, 1);
    case 'grin': return P(`M180 ${y - 2}Q200 ${y + 2} 220 ${y - 2}Q219 ${y + 11} 200 ${y + 12}Q181 ${y + 11} 180 ${y - 2}Z`, TEETH, { o: ln, w: 3 }) + L(`M182 ${y + 4}Q200 ${y + 8} 218 ${y + 4}`, '#d9cfc4', 1.6);
    case 'small-smile': return L(`M192 ${y}Q200 ${y + 6} 208 ${y}`, ln, lw);
    case 'neutral': return L(`M189 ${y + 3}L211 ${y + 3}`, ln, lw);
    case 'smirk': return L(`M188 ${y + 4}Q202 ${y + 7} 212 ${y - 2}`, ln, lw) + L(`M212 ${y - 2}l3 -1`, ln, 2.6);
    case 'o': return E(200, y + 4, 6, 7.5, MOUTH_IN, { o: ln, w: 3 }) + E(200, y + 8, 3.5, 2.5, TONGUE, { w: 0 });
    case 'open-happy': return open(14, 14, 1, 0);
    case 'laugh': return open(21, 20, 1, 1);
    case 'tongue': return L(`M186 ${y}Q200 ${y + 8} 214 ${y}`, ln, lw) + P(`M196 ${y + 4}L196 ${y + 12}Q200 ${y + 18} 205 ${y + 12}L205 ${y + 4}Z`, TONGUE, { o: shade(TONGUE, -.4), w: 2.4 }) + L(`M200.5 ${y + 6}L200.5 ${y + 12}`, shade(TONGUE, -.25), 1.4);
    case 'cat': return L(`M188 ${y + 1}Q194 ${y + 8} 200 ${y + 2}Q206 ${y + 8} 212 ${y + 1}`, ln, lw);
    case 'dimple': return L(`M186 ${y}Q200 ${y + 10} 214 ${y}`, ln, lw) + L(`M184 ${y - 3}q-1 3 1 5`, ln, 2) + L(`M216 ${y - 3}q1 3 -1 5`, ln, 2);
    case 'braces': return P(`M181 ${y - 2}Q200 ${y + 2} 219 ${y - 2}Q218 ${y + 11} 200 ${y + 12}Q182 ${y + 11} 181 ${y - 2}Z`, TEETH, { o: ln, w: 3 }) + L(`M184 ${y + 4}Q200 ${y + 7} 216 ${y + 4}`, '#8e98a5', 2.4) + [188, 194, 200, 206, 212].map(x => `<rect x="${x - 1.6}" y="${y + 3}" width="3.2" height="3.2" rx=".6" fill="#c0c7d0"/>`).join('');
    case 'gap': return open(16, 13, 0, 0) + `<rect x="193" y="${y - 2}" width="6" height="7" rx="1.5" fill="${TEETH}"/><rect x="201" y="${y - 2}" width="6" height="7" rx="1.5" fill="${TEETH}"/>`;
    case 'pout': return E(200, y + 3, 7, 4.5, mix(skin, '#c2405e', .35), { o: ln, w: 2.6 }) + L(`M195 ${y + 3}L205 ${y + 3}`, ln, 1.6, { op: .7 });
    case 'wavy': return L(`M186 ${y + 3}q3.5-4 7 0t7 0 7 0 7 0`, ln, 3.2);
    case 'side-open': return P(`M184 ${y + 1}Q200 ${y + 4} 216 ${y - 4}Q214 ${y + 10} 204 ${y + 11}Q190 ${y + 10} 184 ${y + 1}Z`, MOUTH_IN, { o: ln, w: 3 }) + P(`M186 ${y + 2}Q200 ${y + 4} 214 ${y - 2}L213 ${y + 2}Q200 ${y + 7} 187 ${y + 4}Z`, TEETH, { w: 0 });
    case 'frown': return L(`M190 ${y + 6}Q200 ${y} 210 ${y + 6}`, ln, lw);
    case 'beam': return L(`M182 ${y - 3}Q200 ${y + 14} 218 ${y - 3}`, ln, 4) + L(`M180 ${y - 5}q-1 2 1 4`, ln, 2) + L(`M220 ${y - 5}q1 2 -1 4`, ln, 2);
    case 'ah': return P(`M192 ${y}Q200 ${y - 3} 208 ${y}Q210 ${y + 13} 200 ${y + 16}Q190 ${y + 13} 192 ${y}Z`, MOUTH_IN, { o: ln, w: 3 }) + E(200, y + 12, 5, 3.5, TONGUE, { w: 0 });
    default: return L(`M186 ${y}Q200 ${y + 11} 214 ${y}`, ln, lw);
  }
}

/* ---------- expressions ---------- */
// brow {dy, tilt, dyL, dyR}, eyes {lidT, lidB, mode, wide, look, sparkle} (L/R override one side), mouth override, blush, extra
const EXPRS = [
  ['neutral', 'Neutral', {}],
  ['happy', 'Happy', { brow: { dy: -2 }, eye: { lidB: .14 } }],
  ['joyful', 'Joyful', { brow: { dy: -4 }, eye: { mode: 'happy' }, mouth: 'open-happy' }],
  ['laughing', 'Laughing', { brow: { dy: -5, tilt: 2 }, eye: { mode: 'happy' }, mouth: 'laugh', blush: 1 }],
  ['confident', 'Confident', { brow: { dyL: 0, dyR: -5 }, eye: { lidT: .22 }, mouth: 'smirk' }],
  ['surprised', 'Surprised', { brow: { dy: -9 }, eye: { wide: 1 }, mouth: 'o' }],
  ['thinking', 'Thinking', { brow: { dyL: -6, dyR: 1, tilt: -1 }, eye: { lidT: .12, look: [3, -3] }, mouth: 'smirk' }],
  ['determined', 'Determined', { brow: { tilt: -5, dy: 1 }, eye: { lidT: .2 }, mouth: 'neutral' }],
  ['sleepy', 'Sleepy', { brow: { dy: 2 }, eye: { lidT: .58 }, mouth: 'small-smile', extra: 'zzz' }],
  ['wink', 'Wink', { brow: { dyL: -3, dyR: 2 }, R: { mode: 'closed' }, mouth: 'grin' }],
  ['shy', 'Shy', { brow: { tilt: 3 }, eye: { lidT: .18, look: [0, 3] }, mouth: 'small-smile', blush: 1 }],
  ['cool', 'Cool', { brow: { dy: 1 }, eye: { lidT: .36 }, mouth: 'smirk' }],
  ['excited', 'Excited', { brow: { dy: -6 }, eye: { sparkle: 1, wide: 1 }, mouth: 'big-smile', blush: 1, extra: 'sparkle' }],
  ['focused', 'Focused', { brow: { tilt: -3 }, eye: { lidT: .3, lidB: .16 }, mouth: 'neutral' }],
  ['silly', 'Silly', { brow: { dyL: -5, dyR: 1 }, R: { mode: 'closed' }, mouth: 'tongue' }],
];
EXPRS.forEach(([id, name, x]) => addAsset('expr', Object.assign({ id, name }, x)));

/* ---------- details and freckles ---------- */
const DETAILS = [['none', 'None'], ['mark-l', 'Beauty mark (left)'], ['mark-r', 'Beauty mark (right)'], ['mark-chin', 'Beauty mark (chin)'], ['rosy', 'Rosy cheeks'],
  ['dimples', 'Dimples'], ['sun', 'Sun-kissed'], ['lash-dots', 'Cheek dots']];
DETAILS.forEach(([id, name]) => addAsset('detail', { id, name }));
function detailSvg(id, skin, shape) {
  const ln = ink(skin), blush = blushOf(skin);
  switch (id) {
    case 'mark-l': return C(166, 226, 2.3, shade(skin, -.55), { w: 0 });
    case 'mark-r': return C(238, 222, 2.3, shade(skin, -.55), { w: 0 });
    case 'mark-chin': return C(213, chinOf(shape) - 14, 2.1, shade(skin, -.55), { w: 0 });
    case 'rosy': return spot(158, 224, 24, 15, blush, .5) + spot(242, 224, 24, 15, blush, .5);
    case 'dimples': return L('M178 246q-2 4 1 7', ln, 2, { op: .7 }) + L('M222 246q2 4 -1 7', ln, 2, { op: .7 });
    case 'sun': return spot(200, 212, 40, 12, blush, .34) + spot(160, 220, 20, 13, blush, .34) + spot(240, 220, 20, 13, blush, .34);
    case 'lash-dots': return [[154, 214], [160, 220], [148, 219], [246, 214], [240, 220], [252, 219]].map(([x, y]) => C(x, y, 1.6, shade(skin, -.4), { w: 0, op: .8 })).join('');
    default: return '';
  }
}
function frecklesSvg(n, skin) {
  if (!n) return '';
  const r = rng(77), col = shade(skin, isDark(skin) ? -.32 : -.26), dots = [];
  const per = [0, 6, 10, 15][n];
  for (const s of [-1, 1]) for (let i = 0; i < per; i++) { const x = 200 + s * (24 + r() * 30), y = 204 + r() * 20; dots.push(C(x, y, .9 + r() * 1.1, col, { w: 0, op: .85 })); }
  if (n >= 2) for (let i = 0; i < n * 2; i++) dots.push(C(193 + r() * 14, 198 + r() * 10, .9 + r() * .7, col, { w: 0, op: .85 }));
  return dots.join('');
}
function exprExtra(x) {
  if (x === 'zzz') return `<g fill="#9ad8ff" stroke="#24172b" stroke-width="1.6" font-family="Chakra Petch, Arial, sans-serif" font-weight="700" paint-order="stroke"><text x="272" y="112" font-size="20">z</text><text x="288" y="94" font-size="15">z</text></g>`;
  if (x === 'sparkle') return [[284, 128, 7], [118, 116, 5], [296, 162, 4]].map(([x0, y0, r]) => `<path d="M${x0} ${y0 - r * 1.6}Q${x0 + r * .25} ${y0 - r * .25} ${x0 + r * 1.6} ${y0}Q${x0 + r * .25} ${y0 + r * .25} ${x0} ${y0 + r * 1.6}Q${x0 - r * .25} ${y0 + r * .25} ${x0 - r * 1.6} ${y0}Q${x0 - r * .25} ${y0 - r * .25} ${x0} ${y0 - r * 1.6}Z" fill="#ffe14d" stroke="#24172b" stroke-width="1.6"/>`).join('');
  return '';
}
function faceSvg(ctx) {
  const f = ctx.face, skin = ctx.skin, x = assetOf('expr', f.expr) || AV.items.expr[0];
  const browCol = ctx.browCol, eyeX = s => Object.assign({}, x.eye || {}, s < 0 ? x.L || {} : x.R || {});
  let out = frecklesSvg(f.freckles, skin) + detailSvg(f.detail, skin, f.shape);
  if (x.blush) out += spot(156, 226, 25, 15, blushOf(skin), .5) + spot(244, 226, 25, 15, blushOf(skin), .5);
  out += both(s => eyeSvg(f.eyes, 200 + s * ctx.eyeDX, G.eyeY, s, ctx, eyeX(s)));
  out += both(s => browSvg(f.brows, s, browCol, x.brow || {}, ctx.eyeDX));
  const nk = fsv('noseSize', f.noseSize), mk = fsv('mouthSize', f.mouthSize);
  const lip = mix(skin, '#c0455e', isDark(skin) ? .3 : .38);
  out += spot(200, G.mouthY + 7, 13 * mk, 5, lip, .42) + spot(200, G.mouthY + 17, 14, 5, shade(skin, -.35), .22);
  out += trf(noseSvg(f.nose, skin), `translate(200 ${G.noseY}) scale(${nk}) translate(-200 ${-G.noseY})`) + trf(mouthSvg(x.mouth || f.mouth, skin), `translate(200 0) scale(${mk} 1) translate(-200 0)`);
  return out;
}

/* ---------- fine tuning: sizes, spacing and tilt (small closed lists, saved by name) ---------- */
const FACE_SIZES = {
  eyeSize: [['small', 'Small', .94], ['medium', 'Medium', 1.06], ['large', 'Large', 1.2]],
  eyeSpace: [['close', 'Close', 36], ['normal', 'Normal', 40], ['wide', 'Wide', 44]],
  eyeTilt: [['down', 'Down', -2.5], ['level', 'Level', 0], ['up', 'Up', 2.5]],
  noseSize: [['small', 'Small', .85], ['medium', 'Medium', 1], ['large', 'Large', 1.2]],
  mouthSize: [['narrow', 'Narrow', .85], ['medium', 'Medium', 1], ['wide', 'Wide', 1.18]],
};
const FACE_DEF = { eyeSize: 'medium', eyeSpace: 'normal', eyeTilt: 'level', noseSize: 'medium', mouthSize: 'medium' };
const fsv = (k, v) => (FACE_SIZES[k].find(x => x[0] === v) || FACE_SIZES[k].find(x => x[0] === FACE_DEF[k]))[2];

/* ---------- facial hair: full styles only (no stand-alone small moustache styles); colour follows the hair unless chosen ---------- */
function beardRegion(kind, s) {
  /* the top edge of the beard: from the sideburns, along the cheeks, dipping under the nose for the moustache */
  const R = kind === 'low'
    ? [[286, 210], [270, 230], [244, 244], [222, 244], [210, 240], [200, 241]]
    : [[284, 198], [268, 218], [242, 236], [222, 238], [208, 233], [200, 235]];
  const pts = R.concat(R.slice(0, -1).reverse().map(([x, y]) => [mirX(x), y]));
  return smooth(pts, false, .9) + `L${mirX(320)} ${pts[pts.length - 1][1]}L80 360L320 360L320 ${R[0][1]}Z`;
}
const BEARDS = [['none', 'None'], ['stubble', 'Stubble'], ['sideburns', 'Sideburns'], ['chinstrap', 'Chin strap'], ['goatee', 'Goatee'], ['short', 'Short beard'], ['boxed', 'Boxed beard'], ['full', 'Full beard']];
BEARDS.forEach(([id, name]) => addAsset('beard', { id, name }));
function beardSvg(ctx) {
  const id = ctx.face.beard; if (!id || id === 'none') return '';
  const s = assetOf('shape', ctx.face.shape) || AV.items.shape[0], col = ctx.beardCol, o = ink(col), uid = ctx.uid + 'bd', hp = headPath(ctx.face.shape);
  const clip = `<clipPath id="${uid}h"><path d="${hp}"/></clipPath>`, inHead = x => g(x, `clip-path="url(#${uid}h)"`);
  const texture = (y0, n, op) => { const r = rng(41), out = []; for (let i = 0; i < n; i++) { const x = 130 + r() * 140, y = y0 + r() * (s.chinY + 6 - y0); out.push(`M${f1(x)} ${f1(y)}l${f1(r() * 2 - 1)} 3`); } return L(out.join(''), shade(col, .22), 1.2, { op }); };
  const edge = d => `<clipPath id="${uid}r"><path d="${d}"/></clipPath>` + g(`<path d="${hp}" fill="none" stroke="${o}" stroke-width="3.8"/>`, `clip-path="url(#${uid}r)"`);
  if (id === 'stubble') { const d = beardRegion('low'); return clip + inHead(`<path d="${d}" fill="${col}" opacity=".28"/>` + texture(214, 90, .5)); }
  if (id === 'sideburns') { const d = both(sd => `M${200 + sd * 98} 150L${200 + sd * 72} 150L${200 + sd * 76} 222L${200 + sd * 98} 226Z`); return clip + inHead(P(d, col, { w: 0 }) + texture(170, 20, .4)) + edge(d); }
  if (id === 'chinstrap') return clip + `<clipPath id="${uid}c"><rect x="60" y="204" width="280" height="200"/></clipPath>` + inHead(g(`<path d="${hp}" fill="none" stroke="${col}" stroke-width="22"/>`, `clip-path="url(#${uid}c)"`));
  if (id === 'goatee') {
    const d = smooth([[176, 246], [186, 237], [200, 239], [214, 237], [224, 246], [222, 264], [212, s.chinY + 5], [188, s.chinY + 5], [178, 264]], true, .9);
    return clip + E(200, s.chinY + 2, 13, 8, col, { o }) + inHead(P(d, col, { w: 0 }) + texture(232, 18, .5)) + edge(d) + L(`M186 237Q200 233 214 237`, o, 1.6, { op: .5 });
  }
  const d = beardRegion(id === 'short' ? 'low' : 'high');
  const lobe = id === 'full' ? P(smooth([[200 + (s.jaw[0] - 200) * .78, s.jaw[1] - 6], [200 + s.chinW + 18, s.chinY + 14], [200, s.chinY + 22], [200 - s.chinW - 18, s.chinY + 14], [200 - (s.jaw[0] - 200) * .78, s.jaw[1] - 6]], true, .9), col, { o })
    : id === 'boxed' ? P(`M${170 - s.chinW * .3} ${s.chinY - 12}L${230 + s.chinW * .3} ${s.chinY - 12}L${228 + s.chinW * .3} ${s.chinY + 10}Q200 ${s.chinY + 16} ${172 - s.chinW * .3} ${s.chinY + 10}Z`, col, { o }) : '';
  return clip + lobe + inHead(P(d, col, { w: 0 }) + `<path d="${d}" fill="none" stroke="${o}" stroke-width="1.8" opacity=".55"/>` + texture(222, 40, .55)) + edge(d);
}

/* a glossy iris: lighter in the lower half (light passing through), a dark ring at the edge */
function irisPaint(col) {
  const id = 'ir' + col.slice(1).toLowerCase();
  if (VOL.on && !VOL.used.has(id)) VOL.used.set(id, `<radialGradient id="${id}" cx=".5" cy=".62" r=".62"><stop offset="0" stop-color="${shade(col, .38)}"/><stop offset=".55" stop-color="${col}"/><stop offset="1" stop-color="${shade(col, -.45)}"/></radialGradient>`);
  return VOL.on ? `url(#${id})` : col;
}
