/* ==========================================================================
   Accessories by slot: eyes, face, ear, neck, wrist, back, pet, float (see 70-render.js).
   Layers: eyes -> front (over the hair), face / ear -> face, neck / wrist -> body (over the top),
   back -> back (behind the body) + straps in body, pet / float -> float (in front of everything).
   Landmarks: eyes (160 / 240, 186); ear lobes (112 / 288, ~214); neck x 176..224 to y 300;
   wrists (106 / 294, ~430); pets sit beside the right foot (x 300..360, y 520..590).
   Helpers are prefixed ac_ (shading comes from ha_S / ha_soft in 50-hats.js).
   ========================================================================== */
const ACC = o => addAsset('acc', Object.assign({ pal: 'cloth' }, o));

/* ---------- eyewear ---------- */
const EYE_Y = 186;
function ac_rrect(x, y, w, h, r) { return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`; }
/* lens outline for one side: cx = eye centre x, s = -1 (left lens) or 1 (right lens), outer side = s */
function ac_lens(kind, cx, s) {
  const y = EYE_Y;
  switch (kind) {
    case 'round': return ellD(cx, y, 23, 21);
    case 'square': return ac_rrect(cx - 26, y - 18, 52, 37, 9);
    case 'cat': return smooth([[cx - s * 23, y - 12], [cx + s * 4, y - 17], [cx + s * 29, y - 23], [cx + s * 25, y + 6], [cx + s * 6, y + 18], [cx - s * 16, y + 15], [cx - s * 24, y + 2]], true, .8);
    case 'aviator': return smooth([[cx - s * 22, y - 15], [cx + s * 2, y - 17], [cx + s * 26, y - 16], [cx + s * 24, y + 4], [cx + s * 10, y + 20], [cx - s * 8, y + 21], [cx - s * 20, y + 8]], true, .85);
    /* sharp rectangular shades: a flat top bar, straight sides, a slightly narrower flat bottom, small corners */
    case 'rect': { const t = y - 17, b = y + 14, o = cx - 28, i = cx + 28, bo = cx - 25, bi = cx + 25, r = 3;
      return `M${o + r} ${t}L${i - r} ${t}Q${i} ${t} ${i} ${t + r}L${bi} ${b - r}Q${bi} ${b} ${bi - r} ${b}L${bo + r} ${b}Q${bo} ${b} ${bo} ${b - r}L${o} ${t + r}Q${o} ${t} ${o + r} ${t}Z`; }
    case 'swim': return ellD(cx + s * 2, y, 19, 15);
    case 'small': return ac_rrect(cx - 22, y - 15, 44, 30, 12);
    default: return ellD(cx, y, 23, 20);
  }
}
/* o: kind, lens (fill colour), lensOp, frame (colour or null for rimless), fw (frame width), arms */
function ac_glasses(c, o) {
  const fr = o.frame, fw = o.fw ?? 4.6, lensC = o.lens || '#dff3ff', lop = o.lensOp ?? .28;
  let arms = '', lenses = '', rims = '', shine = '';
  for (const s of [-1, 1]) {
    const cx = 200 + s * 40, d = ac_lens(o.kind, cx, s);
    const ax = cx + s * (o.kind === 'cat' ? 27 : o.kind === 'swim' ? 20 : 24), ay = EYE_Y - (o.kind === 'cat' ? 14 : 8);
    if (o.arms !== false) arms += L(`M${ax} ${ay}L${200 + s * 92} ${EYE_Y - 4}`, ink(fr || '#9aa2ad'), (o.armW || 4) + 3) + L(`M${ax} ${ay}L${200 + s * 92} ${EYE_Y - 4}`, fr || '#c0c7d0', o.armW || 4);
    lenses += `<path d="${d}" fill="${lensC}" opacity="${lop}"/>`;
    if (o.grad) lenses += `<path d="${d}" fill="url(#${o.grad})"/>`;
    shine += ha_clip(c, d, L(`M${cx - 20} ${EYE_Y - 2}L${cx - 4} ${EYE_Y - 18}`, '#ffffff', 5, { op: o.dark ? .45 : .55 }) + L(`M${cx - 10} ${EYE_Y + 10}L${cx + 10} ${EYE_Y - 10}`, '#ffffff', 2.4, { op: o.dark ? .3 : .35 }), 'sh' + s);
    rims += fr ? L(d, ink(fr), fw + 3) + L(d, fr, fw) + L(d, shade(fr, .3), 1.4, { op: .5, a: `stroke-dasharray="14 60" stroke-dashoffset="-4"` }) : L(d, '#9aa2ad', 1.6, { op: .8 });
  }
  const bridge = o.kind === 'rect' ? `M172 ${EYE_Y - 14}L228 ${EYE_Y - 14}` : o.kind === 'swim' ? `M178 ${EYE_Y}Q200 ${EYE_Y - 6} 222 ${EYE_Y}` : `M${o.kind === 'square' ? 186 : 182} ${EYE_Y - 6}Q200 ${EYE_Y - 15} ${o.kind === 'square' ? 214 : 218} ${EYE_Y - 6}`;
  const bc = fr || '#c0c7d0';
  return arms + lenses + shine + rims + L(bridge, ink(bc), (o.bw || 4) + 3) + L(bridge, bc, o.bw || 4);
}
function ac_sunGrad(c, k, col) {
  const id = c.uid + 'xsg' + k;
  c.def(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(col, -.35)}"/><stop offset=".55" stop-color="${col}"/><stop offset="1" stop-color="${shade(col, .35)}"/></linearGradient>`);
  return id;
}
ACC({ id: 'glasses-round', name: 'Round glasses', group: 'Glasses', slot: 'eyes', colors: ['Frame'], def: { c1: '#363c45' }, draw(c) { return { front: ac_glasses(c, { kind: 'round', frame: c.c1 }) }; } });
ACC({ id: 'glasses-square', name: 'Square glasses', group: 'Glasses', slot: 'eyes', colors: ['Frame'], def: { c1: '#1b2f7a' }, draw(c) { return { front: ac_glasses(c, { kind: 'square', frame: c.c1, fw: 5.4 }) }; } });
ACC({ id: 'glasses-cat', name: 'Upswept glasses', group: 'Glasses', slot: 'eyes', colors: ['Frame'], def: { c1: '#c81e3a' }, draw(c) { return { front: ac_glasses(c, { kind: 'cat', frame: c.c1, fw: 5 }) }; } });
ACC({ id: 'glasses-rimless', name: 'Rimless glasses', group: 'Glasses', slot: 'eyes', colors: ['Arms'], pal: 'metal', def: { c1: '#c0c7d0' }, draw(c) { return { front: ac_glasses(c, { kind: 'small', frame: null, armW: 2.6, bw: 2.6, lensOp: .22 }) }; } });
ACC({ id: 'sun-aviator', name: 'Teardrop sunglasses', group: 'Sunglasses', slot: 'eyes', colors: ['Frame', 'Lens'], def: { c1: '#ffb020', c2: '#2459d6' },
  draw(c) { return { front: ac_glasses(c, { kind: 'aviator', frame: c.c1, fw: 3, lens: c.c2, lensOp: 1, dark: 1, grad: ac_sunGrad(c, 'a', c.c2) }) }; } });
ACC({ id: 'sun-round', name: 'Round sunglasses', group: 'Sunglasses', slot: 'eyes', colors: ['Frame', 'Lens'], def: { c1: '#1a1d23', c2: '#363c45' },
  draw(c) { return { front: ac_glasses(c, { kind: 'round', frame: c.c1, lens: c.c2, lensOp: 1, dark: 1, grad: ac_sunGrad(c, 'r', c.c2) }) }; } });
ACC({ id: 'sun-beach', name: 'Beach sunglasses', group: 'Sunglasses', slot: 'eyes', season: 'summer', colors: ['Frame', 'Lens'], def: { c1: '#ff8fc4', c2: '#ff7a2e' },
  draw(c) { return { front: ac_glasses(c, { kind: 'cat', frame: c.c1, fw: 6.5, lens: c.c2, lensOp: 1, dark: 1, grad: ac_sunGrad(c, 'b', c.c2) }) + C(150, 167, 2.6, '#ffffff', { w: 0, op: .9 }) + C(250, 167, 2.6, '#ffffff', { w: 0, op: .9 }) }; } });
ACC({ id: 'sun-shield', name: 'Shield shades', group: 'Sunglasses', slot: 'eyes', colors: ['Frame', 'Lens'], def: { c1: '#f4f5f7', c2: '#7b5cff' },
  draw(c) {
    const d = `M124 172Q200 156 276 172Q284 186 274 198Q254 214 222 204Q208 198 200 190Q192 198 178 204Q146 214 126 198Q116 186 124 172Z`, gid = ac_sunGrad(c, 's', c.c2);
    const id = c.uid + 'xshi';
    c.def(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff2e88" stop-opacity=".35"/><stop offset=".5" stop-color="#29e0ff" stop-opacity="0"/><stop offset="1" stop-color="#c6ff3d" stop-opacity=".3"/></linearGradient>`);
    let s = both(sg => L(`M${200 + sg * 76} 178L${200 + sg * 92} 182`, ink(c.c1), 8) + L(`M${200 + sg * 76} 178L${200 + sg * 92} 182`, c.c1, 5));
    s += `<path d="${d}" fill="url(#${gid})"/><path d="${d}" fill="url(#${id})"/>` + ha_clip(c, d, L('M140 190L164 166', '#ffffff', 6, { op: .45 }) + L('M154 196L176 172', '#ffffff', 2.4, { op: .35 }) + L('M232 190L250 172', '#ffffff', 3, { op: .3 }), 'sh');
    s += P(d, 'none', { w: 3.2, o: ink(c.c2) }) + L('M126 172Q200 156 274 172', c.c1, 6) + L('M126 172Q200 156 274 172', '#ffffff', 1.6, { op: .5 });
    return { front: s };
  } });
ACC({ id: 'party-stars', name: 'Star party glasses', group: 'Fun', slot: 'eyes', colors: ['Frame', 'Lens'], def: { c1: '#ff2e88', c2: '#ffe14d' },
  draw(c) {
    let s = both(sg => L(`M${200 + sg * 66} 180L${200 + sg * 92} 182`, ink(c.c1), 7) + L(`M${200 + sg * 66} 180L${200 + sg * 92} 182`, c.c1, 4));
    for (const sg of [-1, 1]) { const d = ha_starD(200 + sg * 40, 187, 31, sg * 6, .55); s += `<path d="${d}" fill="${c.c2}" opacity=".45"/>` + ha_clip(c, d, L(`M${200 + sg * 40 - 18} 190L${200 + sg * 40} 170`, '#ffffff', 5, { op: .6 }), 'h' + sg) + L(d, ink(c.c1), 8) + L(d, c.c1, 5); }
    s += L('M176 180Q200 172 224 180', ink(c.c1), 7) + L('M176 180Q200 172 224 180', c.c1, 4) + ha_twinkle(266, 156, 6, '#ffffff') + ha_twinkle(130, 210, 4, '#ffffff', .8);
    return { front: s };
  } });
ACC({ id: 'glasses-3d', name: '3D movie glasses', group: 'Fun', slot: 'eyes', colors: ['Frame'], def: { c1: '#f4f5f7' },
  draw(c) {
    const fr = `M124 168H276Q282 168 282 174V200Q282 206 276 206H226Q214 206 210 196Q206 188 200 188Q194 188 190 196Q186 206 174 206H124Q118 206 118 200V174Q118 168 124 168Z`;
    let s = both(sg => L(`M${200 + sg * 80} 178L${200 + sg * 92} 182`, ink(c.c1), 8) + L(`M${200 + sg * 80} 178L${200 + sg * 92} 182`, c.c1, 5));
    s += ha_S(c, fr, c.c1, [118, 168, 164, 38], 'fr', { dk: .2, hl: .2 });
    s += P(ac_rrect(132, 175, 50, 24, 5), '#ff3b47', { w: 2, op: .8 }) + P(ac_rrect(218, 175, 50, 24, 5), '#29e0ff', { w: 2, op: .8 }) + L('M140 194L154 178', '#ffffff', 3, { op: .5 }) + L('M226 194L240 178', '#ffffff', 3, { op: .5 });
    return { front: s };
  } });
ACC({ id: 'pixel-shades', name: 'Pixel shades', group: 'Fun', slot: 'eyes', colors: ['Shades'], def: { c1: '#1a1d23' }, unlock: { kind: 'challenge', label: 'Win 3 optional challenges' },
  draw(c) {
    const u = 6, x0 = 128, y0 = 172;
    const rows = ['########################', '.#########....#########.', '.##ww#####....##ww#####.', '..#######......#######..'];
    let px = `<rect x="${x0 - 3 * u}" y="${y0}" width="${3 * u}" height="${u}" fill="${c.c1}"/><rect x="${x0 + 24 * u}" y="${y0}" width="${3 * u}" height="${u}" fill="${c.c1}"/>`;
    rows.forEach((r, j) => r.split('').forEach((ch, i) => { if (ch !== '.') px += `<rect x="${x0 + i * u}" y="${y0 + j * u}" width="${u + .3}" height="${u + .3}" fill="${ch === 'w' ? '#ffffff' : c.c1}"/>`; }));
    return { front: g(px, 'shape-rendering="crispEdges"') };
  } });
ACC({ id: 'sport-goggles', name: 'Sport goggles', group: 'Sports', slot: 'eyes', colors: ['Frame', 'Lens'], def: { c1: '#ff7a2e', c2: '#29e0ff' },
  draw(c) {
    const d = `M128 170Q200 160 272 170Q286 176 284 192Q282 208 262 208Q234 210 216 200Q200 192 184 200Q166 210 138 208Q118 208 116 192Q114 176 128 170Z`;
    let s = both(sg => limb(`M${200 + sg * 84} 186L${200 + sg * 98} 188`, '#363c45', 9, { ow: 5 }));
    s += ha_S(c, d, c.c1, [114, 160, 172, 50], 'fr', { dk: .3, hl: .35 });
    const ld = `M134 176Q200 168 266 176Q276 182 274 192Q270 202 256 202Q234 202 218 194Q200 186 182 194Q166 202 144 202Q130 202 126 192Q124 182 134 176Z`;
    s += `<path d="${ld}" fill="${c.c2}" opacity=".55"/>` + ha_clip(c, ld, L('M144 196L170 172', '#ffffff', 7, { op: .5 }) + L('M232 196L252 174', '#ffffff', 3, { op: .4 }), 'l') + P(ld, 'none', { w: 2.4, o: ink(c.c1) });
    return { front: s };
  } });
ACC({ id: 'swim-goggles', name: 'Swim goggles', group: 'Sports', slot: 'eyes', colors: ['Strap', 'Lens'], def: { c1: '#2a9df4', c2: '#7fe0c9' },
  draw(c) { return { front: both(sg => limb(`M${200 + sg * 60} 186L${200 + sg * 96} 184`, c.c1, 6, { ow: 4 })) + ac_glasses(c, { kind: 'swim', frame: c.c1, fw: 6.5, lens: c.c2, lensOp: .55, arms: false, bw: 3.6 }) }; } });

/* ---------- face stickers and paint (on the right cheek unless noted) ---------- */
const CHEEK = [254, 220];
/* a sticker: the shape with a white die-cut border and a thin outline */
function ac_sticker(c, d, fill, k, extra = '') {
  return L(d, '#7c8592', 10) + L(d, '#ffffff', 7) + `<path d="${d}" fill="${fill}"/>` + ha_soft(c, d, [CHEEK[0] - 14, CHEEK[1] - 14, 28, 28], k, { dk: .3, hl: .35 }) + extra;
}
const ac_at = (inner, x, y, rot = 0, sc = 1) => trf(inner, `translate(${x} ${y}) rotate(${rot}) scale(${sc})`);
const AC_HEART = 'M0 9C-16 -2 -12 -15 0 -8C12 -15 16 -2 0 9Z';
const AC_BOLT = 'M3 -13L-8 2H-1L-4 13L8 -3H1Z';
ACC({ id: 'sticker-star', name: 'Star sticker', group: 'Stickers', slot: 'face', colors: ['Sticker'], def: { c1: '#ffe14d' },
  draw(c) { const [x, y] = CHEEK, d = ha_starD(x, y, 12, -8, .5); return { face: ac_sticker(c, d, c.c1, 's') }; } });
ACC({ id: 'sticker-heart', name: 'Heart sticker', group: 'Stickers', slot: 'face', colors: ['Sticker'], def: { c1: '#ff2e88' },
  draw(c) { const [x, y] = CHEEK, d = `M${x} ${y + 10}C${x - 16} ${y - 1} ${x - 12} ${y - 14} ${x} ${y - 7}C${x + 12} ${y - 14} ${x + 16} ${y - 1} ${x} ${y + 10}Z`; return { face: ac_sticker(c, d, c.c1, 's') }; } });
ACC({ id: 'sticker-bolt', name: 'Lightning sticker', group: 'Stickers', slot: 'face', colors: ['Sticker'], def: { c1: '#29e0ff' },
  draw(c) { const [x, y] = CHEEK, d = `M${x + 4} ${y - 14}L${x - 9} ${y + 2}H${x - 1}L${x - 5} ${y + 14}L${x + 9} ${y - 3}H${x + 1}Z`; return { face: ac_sticker(c, d, c.c1, 's') }; } });
ACC({ id: 'sticker-smile', name: 'Smiley sticker', group: 'Stickers', slot: 'face', colors: ['Sticker'], def: { c1: '#ffe14d' },
  draw(c) { const [x, y] = CHEEK, d = ellD(x, y, 11, 11); return { face: ac_sticker(c, d, c.c1, 's', C(x - 4, y - 3, 1.8, '#24172b', { w: 0 }) + C(x + 4, y - 3, 1.8, '#24172b', { w: 0 }) + L(`M${x - 5} ${y + 3}Q${x} ${y + 8} ${x + 5} ${y + 3}`, '#24172b', 1.8)) }; } });
ACC({ id: 'sticker-pulse', name: 'Pulsebox sticker', group: 'Stickers', slot: 'face', colors: [], def: {}, unlock: { kind: 'milestone', label: 'Play on Pulsebox for 30 days' }, tags: ['pulsebox'],
  draw(c) { const [x, y] = CHEEK; return { face: ac_at(`<rect x="-14" y="-14" width="28" height="28" rx="8" fill="#ffffff" stroke="#7c8592" stroke-width="1.6"/>`, x, y, -6) + ha_mark(x, y, 21) }; } });
ACC({ id: 'plaster', name: 'Bandage plaster', group: 'Stickers', slot: 'face', colors: ['Plaster'], def: { c1: '#e8dcc6' },
  draw(c) {
    const inner = P(ac_rrect(-17, -6, 34, 12, 6), c.c1, { w: 2.4 }) + P(ac_rrect(-6, -5, 12, 10, 2), shade(c.c1, -.12), { w: 0 }) + [-12, -9, 9, 12].map(x => C(x, -2, .9, shade(c.c1, -.3), { w: 0 }) + C(x, 2, .9, shade(c.c1, -.3), { w: 0 })).join('') + L('M-14 -3L-8 -3', '#ffffff', 1.6, { op: .6 });
    return { face: ac_at(inner, 146, 216, -24) };
  } });
ACC({ id: 'cheek-stripes', name: 'Team cheek stripes', group: 'Paint', slot: 'face', colors: ['Stripe 1', 'Stripe 2'], def: { c1: '#2459d6', c2: '#f4f5f7' },
  draw(c) {
    let s = ''; for (const sg of [-1, 1]) { const x = 200 + sg * 46; s += L(`M${x - 10} 210L${x + 10} 208`, c.c1, 5, { op: .9 }) + L(`M${x - 10} 218L${x + 10} 216`, c.c2, 5, { op: .9 }) + L(`M${x - 10} 226L${x + 10} 224`, c.c1, 5, { op: .9 }); }
    return { face: g(s, 'opacity=".9"') };
  } });
ACC({ id: 'sparkle-freckles', name: 'Sparkle freckles', group: 'Paint', slot: 'face', colors: ['Sparkle'], pal: 'metal', def: { c1: '#f2c94c' },
  draw(c) { const pts = [[146, 208, 4], [136, 218, 3], [156, 220, 2.6], [254, 208, 4], [264, 218, 3], [244, 220, 2.6], [200, 204, 2.4]]; return { face: pts.map(([x, y, r]) => ha_twinkle(x, y, r * 1.4, c.c1)).join('') + pts.slice(0, 2).map(([x, y]) => C(x + 6, y - 4, 1, '#ffffff', { w: 0 })).join('') }; } });
ACC({ id: 'sticker-snow', name: 'Snowflake sticker', group: 'Seasonal', slot: 'face', season: 'christmas', colors: ['Snowflake'], def: { c1: '#b8e6ff' },
  draw(c) {
    const [x, y] = CHEEK, d = ellD(x, y, 12, 12); let f = '';
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; f += L(`M${x} ${y}L${f1(x + Math.cos(a) * 9)} ${f1(y + Math.sin(a) * 9)}`, '#2a9df4', 2) + C(f1(x + Math.cos(a) * 9), f1(y + Math.sin(a) * 9), 1.4, '#2a9df4', { w: 0 }); }
    return { face: ac_sticker(c, d, c.c1, 's', f) };
  } });
ACC({ id: 'sticker-pumpkin', name: 'Pumpkin sticker', group: 'Seasonal', slot: 'face', season: 'halloween', colors: ['Pumpkin'], def: { c1: '#ff7a2e' },
  draw(c) {
    const [x, y] = CHEEK, d = `M${x} ${y - 8}C${x + 8} ${y - 12} ${x + 15} ${y - 6} ${x + 14} ${y + 2}C${x + 13} ${y + 10} ${x + 6} ${y + 12} ${x} ${y + 10}C${x - 6} ${y + 12} ${x - 13} ${y + 10} ${x - 14} ${y + 2}C${x - 15} ${y - 6} ${x - 8} ${y - 12} ${x} ${y - 8}Z`;
    return { face: ac_sticker(c, d, c.c1, 's', L(`M${x} ${y - 7}L${x} ${y + 9}M${x - 7} ${y - 8}Q${x - 10} ${y + 1} ${x - 7} ${y + 10}M${x + 7} ${y - 8}Q${x + 10} ${y + 1} ${x + 7} ${y + 10}`, shade(c.c1, -.25), 1.6) + L(`M${x} ${y - 8}q1 -4 4 -6`, '#1f9d55', 2.6) + C(x - 4, y, 1.4, '#24172b', { w: 0 }) + C(x + 4, y, 1.4, '#24172b', { w: 0 }) + L(`M${x - 4} ${y + 5}Q${x} ${y + 8} ${x + 4} ${y + 5}`, '#24172b', 1.4)) };
  } });

/* ---------- earrings (on both lobes) ---------- */
const LOBE = [[108, 211], [292, 211]];
function ac_gem(x, y, r, col) { return C(x, y, r, col, { w: 2, o: ink(col) }) + C(x - r * .35, y - r * .35, r * .32, '#ffffff', { w: 0, op: .8 }); }
ACC({ id: 'ear-studs', name: 'Stud earrings', group: 'Earrings', slot: 'ear', colors: ['Stone'], pal: 'metal', def: { c1: '#29e0ff' }, draw(c) { return { face: LOBE.map(([x, y]) => ac_gem(x, y, 4.2, c.c1)).join('') }; } });
ACC({ id: 'ear-stars', name: 'Star studs', group: 'Earrings', slot: 'ear', colors: ['Metal'], pal: 'metal', def: { c1: '#f2c94c' }, draw(c) { return { face: LOBE.map(([x, y]) => P(ha_starD(x, y + 1, 6.5, 0, .5), c.c1, { w: 1.8 })).join('') }; } });
ACC({ id: 'ear-hoops', name: 'Hoop earrings', group: 'Earrings', slot: 'ear', colors: ['Metal'], pal: 'metal', def: { c1: '#f2c94c' },
  draw(c) { return { face: LOBE.map(([x, y], i) => { const d = ellD(x + (i ? 1 : -1) * 2, y + 11, 9, 11); return L(d, ink(c.c1), 5.6) + L(d, c.c1, 3) + L(`M${x - 6} ${y + 16}Q${x - 6} ${y + 20} ${x - 2} ${y + 21}`, '#ffffff', 1.4, { op: .7 }); }).join('') }; } });
ACC({ id: 'ear-dangles', name: 'Drop earrings', group: 'Earrings', slot: 'ear', colors: ['Metal', 'Drop'], pal: 'metal', def: { c1: '#c0c7d0', c2: '#ff2e88' },
  draw(c) { return { face: LOBE.map(([x, y]) => C(x, y, 2.6, c.c1, { w: 1.6 }) + L(`M${x} ${y + 2}L${x} ${y + 12}`, ink(c.c1), 2.4) + P(`M${x} ${y + 11}Q${x + 7} ${y + 20} ${x} ${y + 25}Q${x - 7} ${y + 20} ${x} ${y + 11}Z`, c.c2, { w: 2 }) + C(x - 2, y + 18, 1.3, '#ffffff', { w: 0, op: .8 })).join('') }; } });
ACC({ id: 'ear-cuff', name: 'Ear cuff', group: 'Earrings', slot: 'ear', colors: ['Metal'], pal: 'metal', def: { c1: '#c0c7d0' },
  draw(c) {
    /* two small rings on the rim of the right ear, a stud on the left */
    const cuff = (y, r) => L(`M${296} ${y - r}A${r} ${r} 0 0 1 ${296} ${y + r}`, ink(c.c1), 5) + L(`M${296} ${y - r}A${r} ${r} 0 0 1 ${296} ${y + r}`, c.c1, 2.8);
    return { face: cuff(186, 6) + cuff(199, 5) + ac_gem(LOBE[0][0], LOBE[0][1], 3.6, c.c1) + ac_gem(LOBE[1][0], LOBE[1][1], 3.6, c.c1) };
  } });

/* ---------- necklaces, scarves, ties, medals ---------- */
/* a necklace curve from the neck sides down onto the chest; t = 0..1 along it */
const ac_neckPt = (t, dep = 40) => { const u = 1 - t; return [u * u * 170 + 2 * u * t * 200 + t * t * 230, u * u * 286 + 2 * u * t * (286 + dep * 2) + t * t * 286]; };
const ac_neckD = (dep = 40) => `M170 286Q200 ${286 + dep * 2} 230 286`;
ACC({ id: 'chain', name: 'Chain necklace', group: 'Necklaces', slot: 'neck', colors: ['Metal'], pal: 'metal', def: { c1: '#f2c94c' },
  draw(c) { const d = ac_neckD(34); return { body: L(d, ink(c.c1), 6) + L(d, c.c1, 3.6, { a: 'stroke-dasharray="4 2.2"' }) + L(d, shade(c.c1, .4), 1.2, { op: .7, a: 'stroke-dasharray="2 4.2"' }) }; } });
ACC({ id: 'star-pendant', name: 'Star pendant', group: 'Necklaces', slot: 'neck', colors: ['Chain', 'Star'], pal: 'metal', def: { c1: '#c0c7d0', c2: '#f2c94c' },
  draw(c) { const d = ac_neckD(34), [x, y] = ac_neckPt(.5, 34); return { body: L(d, ink(c.c1), 4.6) + L(d, c.c1, 2.4) + P(ha_starD(x, y + 9, 10, 0, .5), c.c2, { w: 2.2 }) + ha_twinkle(x - 3, y + 6, 2.6, '#ffffff', .9) }; } });
ACC({ id: 'beaded', name: 'Beaded necklace', group: 'Necklaces', slot: 'neck', colors: ['Beads', 'Beads 2'], def: { c1: '#29e0ff', c2: '#ffe14d' },
  draw(c) { let s = L(ac_neckD(32), '#5f6873', 2); for (let i = 0; i <= 12; i++) { const [x, y] = ac_neckPt(i / 12, 32); s += C(f1(x), f1(y), i % 3 === 0 ? 4.6 : 3.6, i % 3 === 0 ? c.c2 : c.c1, { w: 1.6 }) + C(f1(x - 1.2), f1(y - 1.2), 1, '#ffffff', { w: 0, op: .7 }); } return { body: s }; } });
ACC({ id: 'shell-necklace', name: 'Shell necklace', group: 'Necklaces', slot: 'neck', season: 'summer', colors: ['Cord', 'Shells'], def: { c1: '#8a6844', c2: '#ffc1d9' },
  draw(c) {
    let s = L(ac_neckD(32), c.c1, 2.6);
    for (const t of [.2, .5, .8]) { const [x, y] = ac_neckPt(t, 32), sh = `M${f1(x)} ${f1(y - 2)}C${f1(x + 9)} ${f1(y - 1)} ${f1(x + 9)} ${f1(y + 9)} ${f1(x)} ${f1(y + 11)}C${f1(x - 9)} ${f1(y + 9)} ${f1(x - 9)} ${f1(y - 1)} ${f1(x)} ${f1(y - 2)}Z`; s += P(sh, c.c2, { w: 2 }) + L(`M${f1(x)} ${f1(y)}L${f1(x)} ${f1(y + 9)}M${f1(x - 3)} ${f1(y + 1)}L${f1(x - 4)} ${f1(y + 8)}M${f1(x + 3)} ${f1(y + 1)}L${f1(x + 4)} ${f1(y + 8)}`, shade(c.c2, -.3), 1.2); }
    for (const t of [.08, .35, .65, .92]) { const [x, y] = ac_neckPt(t, 32); s += C(f1(x), f1(y), 2.8, '#7fe0c9', { w: 1.4 }); }
    return { body: s };
  } });
ACC({ id: 'lights-necklace', name: 'Twinkle light necklace', group: 'Seasonal', slot: 'neck', season: 'christmas', colors: ['Wire'], def: { c1: '#1f9d55' },
  draw(c) {
    let s = L(ac_neckD(34), c.c1, 2.4); const cols = ['#ff3b47', '#ffe14d', '#29e0ff', '#4cd964', '#ff2e88'];
    for (let i = 0; i <= 8; i++) { const [x, y] = ac_neckPt(i / 8, 34), col = cols[i % 5]; s += C(f1(x), f1(y + 6), 7, col, { w: 0, op: .3 }) + `<path d="M${f1(x - 3)} ${f1(y + 1)}h6v3h-6z" fill="#5f6873"/>` + E(f1(x), f1(y + 7), 3.6, 5, col, { w: 1.6 }) + C(f1(x - 1), f1(y + 5), 1, '#ffffff', { w: 0 }); }
    return { body: s };
  } });
/* scarf: a wrap around the neck with one or two tails down the chest; tex(d) adds stripes / knit to a piece */
function ac_scarf(c, o = {}) {
  const fill = o.fill || c.c1, tex = o.tex || (() => '');
  const tail = (x, k, ang) => { const d = smooth([[x - 15, 298], [x + 15, 296], [x + 17, 390], [x - 14, 392]], true, .3); return trf(ha_S(c, d, fill, [x - 15, 296, 32, 96], k, { dk: .32 }) + ha_clip(c, d, tex(x, k), k + 't') + (o.fringe ? [-10, -4, 2, 8, 14].map(dx => L(`M${x + dx} 392L${x + dx} 402`, o.fringe, 3)).join('') : ''), `rotate(${ang} ${x} 298)`); };
  const wrap = smooth([[164, 264], [200, 274], [236, 264], [252, 286], [244, 308], [200, 318], [156, 308], [148, 286]], true, .9);
  let s = (o.two ? tail(176, 'ta', 4) : '') + tail(226, 'tb', -6);
  s += ha_S(c, wrap, fill, [148, 264, 104, 54], 'wr', { dk: .32, hl: .3 }) + ha_clip(c, wrap, tex(200, 'w') + L('M156 292Q200 310 244 292', shade(fill, -.25), 3, { op: .5 }) + L('M164 280Q188 292 208 290', '#ffffff', 4, { op: .3 }), 'wt');
  return s;
}
const ac_knit = col => (x, k) => { let r = ''; for (let i = -40; i < 40; i += 8) r += L(`M${x + i} 270l4 140`, col, 2, { op: .35 }); return r; };
ACC({ id: 'scarf-knit', name: 'Knit scarf', group: 'Scarves', slot: 'neck', colors: ['Knit', 'Fringe'], def: { c1: '#ffb020', c2: '#ff7a2e' }, draw(c) { return { body: ac_scarf(c, { tex: ac_knit(shade(c.c1, -.3)), fringe: c.c2 }) }; } });
ACC({ id: 'scarf-striped', name: 'Striped scarf', group: 'Scarves', slot: 'neck', colors: ['Main', 'Stripe'], def: { c1: '#2459d6', c2: '#ffe14d' },
  draw(c) { return { body: ac_scarf(c, { tex: (x, k) => k === 'w' ? [164, 188, 212, 236].map(xx => `<rect x="${xx - 4}" y="250" width="9" height="80" fill="${c.c2}"/>`).join('') : [322, 342, 362, 382].map(y => `<rect x="${x - 40}" y="${y}" width="80" height="9" fill="${c.c2}"/>`).join(''), fringe: c.c1 }) }; } });
ACC({ id: 'scarf-winter', name: 'Chunky winter scarf', group: 'Scarves', slot: 'neck', colors: ['Main', 'Pattern'], def: { c1: '#c81e3a', c2: '#f4f5f7' },
  draw(c) { return { body: ac_scarf(c, { two: 1, tex: (x, k) => ac_knit(shade(c.c1, -.3))(x, k) + [338, 378].map(y => L(`M${x - 20} ${y}l6 -6l6 6l6 -6l6 6l6 -6l6 6`, c.c2, 2.6)).join(''), fringe: c.c2 }) }; } });
ACC({ id: 'scarf-candy', name: 'Candy-cane scarf', group: 'Seasonal', slot: 'neck', season: 'christmas', colors: ['Stripe', 'Base'], def: { c1: '#ff3b47', c2: '#f4f5f7' },
  draw(c) { return { body: ac_scarf(c, { fill: c.c2, two: 1, tex: x => { let r = ''; for (let y = 250; y < 420; y += 18) r += `<path d="M${x - 50} ${y}l100 -40v9l-100 40z" fill="${c.c1}"/>`; return r; }, fringe: c.c1 }) }; } });
ACC({ id: 'bow-tie', name: 'Bow tie', group: 'Ties', slot: 'neck', colors: ['Bow'], def: { c1: '#c81e3a' },
  draw(c) {
    const y = 300, wl = `M196 ${y}C186 ${y - 12} 174 ${y - 14} 170 ${y - 8}C168 ${y} 168 ${y + 4} 170 ${y + 10}C174 ${y + 16} 186 ${y + 12} 196 ${y}Z`, wr = wl.replace(/(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)/g, (m, x, yy) => `${400 - +x} ${yy}`).replace(/M(\d+)/, (m, x) => 'M' + (400 - +x));
    return { body: ha_S(c, wl, c.c1, [168, y - 14, 28, 30], 'l', { dk: .2 }) + ha_S(c, wr, c.c1, [204, y - 14, 28, 30], 'r', { dk: .35 }) + P(ac_rrect(193, y - 7, 14, 14, 4), shade(c.c1, -.1), { w: 2.6 }) + L(`M176 ${y - 4}L186 ${y - 1}M176 ${y + 5}L186 ${y + 2}`, shade(c.c1, -.3), 1.6, { op: .6 }) };
  } });
ACC({ id: 'necktie', name: 'Necktie', group: 'Ties', slot: 'neck', colors: ['Tie', 'Stripe'], def: { c1: '#1b2f7a', c2: '#ffb020' },
  draw(c) {
    const knot = `M190 290L210 290L206 306L194 306Z`, blade = `M194 304L206 304L216 384L200 402L184 384Z`;
    const stripes = [310, 330, 350, 370, 390].map(y => L(`M170 ${y + 12}L230 ${y - 8}`, c.c2, 4)).join('');
    return { body: P('M184 286L200 300L216 286L222 296L200 314L178 296Z', '#f4f5f7', { w: 2.4 }) + ha_S(c, blade, c.c1, [184, 304, 32, 98], 'b', { dk: .3 }) + ha_clip(c, blade, stripes, 'st') + P(blade, 'none', { w: 2.8, o: ink(c.c1) }) + ha_S(c, knot, c.c1, [190, 290, 20, 16], 'k', { dk: .25 }) };
  } });
function ac_medal(c, rib) {
  const y = 372, ribbon = `M178 282L194 ${y - 12}L206 ${y - 12}L222 282L212 282L200 ${y - 30}L188 282Z`;
  let s = P(`M176 284L194 ${y - 10}L206 ${y - 10}L224 284L210 284L200 ${y - 26}L190 284Z`, c.c2, { w: 2.6 }) + L(`M184 286L198 ${y - 14}M216 286L202 ${y - 14}`, '#ffffff', 2.4, { op: .55 });
  s += ha_S(c, ellD(200, y, 17, 17), c.c1, [183, y - 17, 34, 34], 'm', { dk: .4, hl: .5 }) + C(200, y, 11.5, 'none', { w: 2, o: shade(c.c1, -.3) }) + P(ha_starD(200, y + 1, 8, 0, .5), shade(c.c1, .2), { w: 1.6, o: shade(c.c1, -.35) }) + ha_twinkle(192, y - 9, 3, '#ffffff', .9);
  return s;
}
ACC({ id: 'medal-gold', name: 'Gold medal', group: 'Medals', slot: 'neck', colors: ['Medal', 'Ribbon'], pal: 'metal', def: { c1: '#f2c94c', c2: '#ff2e88' }, unlock: { kind: 'achievement', label: 'Earn 10 achievements' }, draw(c) { return { body: ac_medal(c) }; } });
ACC({ id: 'medal-silver', name: 'Silver medal', group: 'Medals', slot: 'neck', colors: ['Medal', 'Ribbon'], pal: 'metal', def: { c1: '#c0c7d0', c2: '#29e0ff' }, unlock: { kind: 'achievement', label: 'Earn 5 achievements' }, draw(c) { return { body: ac_medal(c) }; } });
ACC({ id: 'medal-bronze', name: 'Bronze medal', group: 'Medals', slot: 'neck', colors: ['Medal', 'Ribbon'], pal: 'metal', def: { c1: '#d98a5a', c2: '#7b5cff' }, draw(c) { return { body: ac_medal(c) }; } });
function ac_lanyard(c, badge) {
  const y = 384;
  let s = limb(`M180 284Q184 330 196 ${y - 28}`, c.c1, 6, { ow: 4 }) + limb(`M220 284Q216 330 204 ${y - 28}`, c.c1, 6, { ow: 4 });
  s += P(`M195 ${y - 30}h10v8h-10z`, '#c0c7d0', { w: 2 }) + L(`M200 ${y - 22}L200 ${y - 16}`, '#8e98a5', 2.4);
  s += ha_S(c, ac_rrect(180, y - 16, 40, 50, 6), '#f4f5f7', [180, y - 16, 40, 50], 'bg', { dk: .18, o: '#7c8592' }) + `<path d="M180 ${y - 10}Q180 ${y - 16} 186 ${y - 16}H214Q220 ${y - 16} 220 ${y - 10}V${y - 4}H180Z" fill="${c.c2}"/>` + L(`M194 ${y - 12}h12`, '#ffffff', 2.4, { op: .8 });
  return s + badge(y);
}
ACC({ id: 'lanyard', name: 'Lanyard badge', group: 'Lanyards', slot: 'neck', colors: ['Strap', 'Badge'], def: { c1: '#2a9df4', c2: '#2a9df4' },
  draw(c) { return { body: ac_lanyard(c, y => P(ac_rrect(187, y + 2, 26, 22, 4), '#d9dde3', { w: 1.6, o: '#9aa2ad' }) + C(200, y + 10, 4.6, '#b8c0ca', { w: 0 }) + P(`M190 ${y + 24}Q200 ${y + 14} 210 ${y + 24}Z`, '#b8c0ca', { w: 0 })) }; } });
ACC({ id: 'lanyard-school', name: 'School ID lanyard', group: 'Lanyards', slot: 'neck', season: 'school', colors: ['Strap', 'Badge'], def: { c1: '#ffb020', c2: '#1b2f7a' },
  draw(c) { return { body: ac_lanyard(c, y => P(`M188 ${y + 6}h11v18h-11z`, '#ff3b47', { w: 1.6 }) + P(`M201 ${y + 6}h11v18h-11z`, '#2a9df4', { w: 1.6 }) + L(`M200 ${y + 5}L200 ${y + 25}`, '#363c45', 2) + L(`M190 ${y + 11}h7M190 ${y + 15}h7M203 ${y + 11}h7M203 ${y + 15}h7`, '#ffffff', 1.4, { op: .8 })) }; } });
ACC({ id: 'neck-phones', name: 'Neck headphones', group: 'Audio', slot: 'neck', colors: ['Shell', 'Cushion'], def: { c1: '#ff2e88', c2: '#363c45' },
  draw(c) {
    const cup = sg => { const x = 200 + sg * 40, y = 304; return trf(P(ac_rrect(-15, -20, 30, 40, 13), c.c2, { w: 2.6 }) + ha_S(c, ac_rrect(-13 + sg * 4, -18, 26, 36, 12), c.c1, [-13, -18, 26, 36], 'cp' + sg, { dk: .35 }) + E(sg * 4, 0, 6, 9, shade(c.c1, -.15), { w: 1.8 }), `translate(${x} ${y}) rotate(${sg * 62})`); };
    /* the band goes round the back of the neck; only the cups sit in front, on the collarbones */
    return { back: limb('M166 300Q200 270 234 300', c.c1, 7, { ow: 5 }), body: cup(-1) + cup(1) };
  } });

/* ---------- wrist ---------- */
const WRIST = [[105, 456], [295, 456]];
function ac_band(c, x, y, h, col, k, extra = '') { const d = ac_rrect(x - 17, y - h / 2, 34, h, Math.min(5, h / 2)); return ha_S(c, d, col, [x - 17, y - h / 2, 34, h], k, { dk: .38, hl: .3, w: 2.8 }) + extra; }
ACC({ id: 'watch', name: 'Classic watch', group: 'Watches', slot: 'wrist', colors: ['Strap', 'Case'], def: { c1: '#5a3f2a', c2: '#d9dde3' },
  draw(c) { const [x, y] = WRIST[0]; return { body: ac_band(c, x, y, 11, c.c1, 'w') + C(x, y, 9.5, c.c2, { w: 2.6 }) + C(x, y, 6.5, '#f4f5f7', { w: 1.4, o: '#9aa2ad' }) + L(`M${x} ${y}L${x} ${y - 4.5}M${x} ${y}L${x + 3.5} ${y + 1}`, '#363c45', 1.4) + C(x - 2.5, y - 3, 1.4, '#ffffff', { w: 0, op: .8 }) }; } });
ACC({ id: 'smart-watch', name: 'Smart watch', group: 'Watches', slot: 'wrist', colors: ['Strap', 'Screen'], def: { c1: '#363c45', c2: '#29e0ff' },
  draw(c) { const [x, y] = WRIST[0]; return { body: ac_band(c, x, y, 11, c.c1, 'w') + P(ac_rrect(x - 9, y - 11, 18, 22, 5), '#1a1d23', { w: 2.4 }) + P(ac_rrect(x - 6.5, y - 8.5, 13, 17, 3), c.c2, { w: 0, op: .85 }) + L(`M${x - 4} ${y + 1}l2.5 -3l2.5 4l3 -6`, '#0a0c12', 1.6) + L(`M${x - 4} ${y - 6}l4 0`, '#ffffff', 1.4, { op: .7 }) }; } });
ACC({ id: 'wristbands', name: 'Silicone wristbands', group: 'Bands', slot: 'wrist', colors: ['Band 1', 'Band 2'], def: { c1: '#c6ff3d', c2: '#ff2e88' },
  draw(c) { return { body: WRIST.map(([x, y], i) => ac_band(c, x, y - 5, 6, i ? c.c2 : c.c1, 'a' + i) + ac_band(c, x, y + 3, 6, i ? c.c1 : c.c2, 'b' + i)).join('') }; } });
ACC({ id: 'sweatbands', name: 'Terry sweatbands', group: 'Bands', slot: 'wrist', colors: ['Band', 'Stripe'], def: { c1: '#f4f5f7', c2: '#ff3b47' },
  draw(c) { return { body: WRIST.map(([x, y], i) => { let t = ''; for (let xx = x - 14; xx < x + 15; xx += 5) for (let yy = y - 7; yy < y + 9; yy += 5) t += C(xx, yy, 1, shade(c.c1, -.25), { w: 0, op: .6 }); return ac_band(c, x, y, 20, c.c1, 'b' + i, ha_clip(c, ac_rrect(x - 17, y - 10, 34, 20, 5), t + `<rect x="${x - 18}" y="${y - 2}" width="36" height="4" fill="${c.c2}"/>`, 'c' + i)); }).join('') }; } });
ACC({ id: 'friendship', name: 'Friendship bracelets', group: 'Bands', slot: 'wrist', colors: ['Thread 1', 'Thread 2'], def: { c1: '#ff8fc4', c2: '#7fe0c9' },
  draw(c) {
    return { body: WRIST.map(([x, y], i) => { let s = ac_band(c, x, y - 3, 7, c.c1, 'f' + i); for (let k = 0; k < 6; k++) s += L(`M${x - 15 + k * 6} ${y - 6}l3 6`, c.c2, 2); s += [-8, 0, 8].map((dx, j) => C(x + dx, y + 5, 3, ['#ffe14d', '#2a9df4', '#ff3b47'][(j + i) % 3], { w: 1.4 })).join(''); return s; }).join('') };
  } });

/* ---------- back: backpacks and things carried on the back ---------- */
function ac_straps(c, col, w = 13, o = {}) {
  let s = '';
  for (const sg of [-1, 1]) {
    const d = `M${200 + sg * 46} 294Q${200 + sg * 58} 350 ${200 + sg * 62} 420`;
    s += limb(d, col, w, { ow: 5 }) + L(d, shade(col, .3), 1.6, { op: .5, a: 'stroke-dasharray="4 4"' });
    if (o.buckle) s += P(ac_rrect(200 + sg * 58 - 8, 372, 16, 10, 2), '#9aa2ad', { w: 2 });
  }
  if (o.chest) s += limb('M150 352L250 352', o.chest, 5, { ow: 4 }) + P(ac_rrect(192, 346, 16, 12, 3), '#363c45', { w: 2 });
  return s;
}
function ac_pack(c, o) {
  const w = o.w || 92, top = o.top || 264, bot = o.bot || 440, d = smooth([[200 - w, bot], [200 - w - 4, top + 50], [200 - w + 14, top + 4], [200, top - 6], [200 + w - 14, top + 4], [200 + w + 4, top + 50], [200 + w, bot]], true, .9);
  let s = ha_S(c, d, o.col || c.c1, [200 - w - 4, top - 6, 2 * w + 8, bot - top + 6], 'pk', { dk: .4, hl: .35 });
  if (o.tex) s += ha_clip(c, d, o.tex, 'tx');
  s += ha_clip(c, d, L(`M${200 - w + 10} ${top + 40}Q200 ${top + 8} ${200 + w - 10} ${top + 40}`, shade(o.col || c.c1, -.3), 3, { op: .55, a: 'stroke-dasharray="6 5"' }), 'z');
  return s;
}
ACC({ id: 'pack-classic', name: 'Classic backpack', group: 'Backpacks', slot: 'back', colors: ['Bag', 'Straps'], def: { c1: '#ff3b47', c2: '#363c45' }, draw(c) { return { back: ac_pack(c, {}), body: ac_straps(c, c.c2, 13, { buckle: 1 }) }; } });
ACC({ id: 'pack-mini', name: 'Mini backpack', group: 'Backpacks', slot: 'back', colors: ['Bag', 'Straps'], def: { c1: '#ffc1d9', c2: '#ff8fc4' }, draw(c) { return { back: ac_pack(c, { w: 76, top: 278, bot: 400 }), body: ac_straps(c, c.c2, 8) }; } });
ACC({ id: 'pack-pixel', name: 'Pixel backpack', group: 'Backpacks', slot: 'back', colors: ['Bag', 'Pixels'], def: { c1: '#7b5cff', c2: '#29e0ff' },
  draw(c) {
    let px = ''; for (let x = 100; x < 300; x += 12) for (let y = 256; y < 440; y += 12) if (((x / 12 | 0) + (y / 12 | 0)) % 3 === 0) px += `<rect x="${x}" y="${y}" width="12" height="12" fill="${c.c2}" opacity=".55"/>`;
    const d = `M110 440V286H122V274H134V262H266V274H278V286H290V440Z`;
    return { back: ha_S(c, d, c.c1, [110, 262, 180, 178], 'pk', { dk: .4 }) + ha_clip(c, d, px, 'px'), body: both(sg => { let s = ''; for (let y = 292; y < 420; y += 10) s += `<rect x="${200 + sg * 52 - 6 + (y - 292) * .1 * sg}" y="${y}" width="12" height="10.5" fill="${y % 20 ? c.c2 : shade(c.c2, -.25)}" stroke="${ink(c.c2)}" stroke-width="2"/>`; return s; }) };
  } });
ACC({ id: 'pack-pulse', name: 'Pulsebox backpack', group: 'Backpacks', slot: 'back', colors: ['Bag', 'Straps'], def: { c1: '#1a1d23', c2: '#c6ff3d' }, unlock: { kind: 'milestone', label: 'Play 50 games on Pulsebox' }, tags: ['pulsebox'],
  draw(c) { return { back: ac_pack(c, { tex: L('M100 300Q200 270 300 300', c.c2, 4) }), body: ac_straps(c, c.c1, 13, { chest: c.c2 }) + ha_mark(258, 346, 18) }; } });
ACC({ id: 'pack-notebook', name: 'Notebook backpack', group: 'Seasonal', slot: 'back', season: 'school', colors: ['Bag', 'Straps'], def: { c1: '#f4f5f7', c2: '#2459d6' },
  draw(c) { let ln = ''; for (let y = 270; y < 440; y += 10) ln += L(`M90 ${y}H310`, '#2a9df4', 1.4, { op: .5 }); ln += L('M124 250V450', '#ff3b47', 2, { op: .7 }) + L('M276 250V450', '#ff3b47', 2, { op: .7 }); return { back: ac_pack(c, { tex: ln }), body: ac_straps(c, c.c2, 12, { buckle: 1 }) }; } });
ACC({ id: 'skateboard', name: 'Skateboard on back', group: 'Carry', slot: 'back', colors: ['Deck', 'Wheels'], def: { c1: '#ff7a2e', c2: '#ffe14d' },
  draw(c) {
    const deck = ac_rrect(-30, -150, 60, 300, 30);
    let b = ha_S(c, deck, c.c1, [-30, -150, 60, 300], 'dk', { dk: .35 }) + L('M-20 -120V120', shade(c.c1, .3), 3, { op: .4 }) + [-118, -100, 100, 118].map(y => [-24, 24].map(x => C(x, y, 7, c.c2, { w: 2.4 })).join('')).join('');
    return { back: trf(b, 'translate(200 330) rotate(-32)'), body: limb('M246 296Q214 360 150 430', '#363c45', 8, { ow: 4 }) };
  } });
ACC({ id: 'guitar-case', name: 'Guitar case', group: 'Carry', slot: 'back', colors: ['Case', 'Strap'], def: { c1: '#363c45', c2: '#ff7a2e' },
  draw(c) {
    const d = smooth([[0, -170], [16, -168], [18, -60], [44, -10], [40, 50], [56, 110], [40, 160], [-40, 160], [-56, 110], [-40, 50], [-44, -10], [-18, -60], [-16, -168]], true, .8);
    const b = ha_S(c, d, c.c1, [-56, -170, 112, 330], 'gc', { dk: .4 }) + L('M-8 -150V-70', shade(c.c1, .3), 3, { op: .4 }) + P(ac_rrect(-10, 120, 20, 10, 3), '#9aa2ad', { w: 2 });
    return { back: trf(b, 'translate(204 300) rotate(40)'), body: limb('M152 298Q200 360 266 430', c.c2, 8, { ow: 4 }) };
  } });
ACC({ id: 'wings-butterfly', name: 'Butterfly wings', group: 'Carry', slot: 'back', colors: ['Wings', 'Spots'], def: { c1: '#7fe0c9', c2: '#a63cf0' }, unlock: { kind: 'achievement', label: 'Earn 20 achievements' },
  draw(c) {
    let s = '';
    for (const sg of [-1, 1]) {
      const X = x => 200 + sg * x, up = smooth([[X(30), 330], [X(70), 270], [X(150), 236], [X(176), 270], [X(160), 330], [X(90), 360]], true, .9), lo = smooth([[X(30), 350], [X(100), 372], [X(150), 412], [X(134), 456], [X(80), 446], [X(40), 400]], true, .9);
      s += ha_S(c, lo, c.c1, [Math.min(X(30), X(150)), 350, 120, 106], 'l' + sg, { dk: .3, hl: .4 }) + ha_S(c, up, c.c1, [Math.min(X(30), X(176)), 236, 146, 124], 'u' + sg, { dk: .3, hl: .45 });
      s += C(X(136), 278, 12, c.c2, { w: 2, op: .9 }) + C(X(110), 310, 7, c.c2, { w: 2, op: .9 }) + C(X(110), 414, 9, c.c2, { w: 2, op: .9 }) + C(X(136), 278, 4, '#ffffff', { w: 0, op: .7 });
      s += L(`M${X(36)} 336Q${X(100)} 300 ${X(150)} 256`, shade(c.c1, -.3), 2, { op: .6 }) + L(`M${X(36)} 356Q${X(90)} 390 ${X(120)} 430`, shade(c.c1, -.3), 2, { op: .6 });
    }
    return { back: s };
  } });

/* ---------- pets: sit beside the right foot ---------- */
const PET = [330, 560];
const ac_eyes = (x1, x2, y, r = 4) => [x1, x2].map(x => E(x, y, r * .85, r, '#24172b', { w: 0 }) + C(x - r * .3, y - r * .4, r * .35, '#ffffff', { w: 0 })).join('');
const ac_blush = (x1, x2, y) => E(x1, y, 4.5, 2.6, '#ff8fc4', { w: 0, op: .65 }) + E(x2, y, 4.5, 2.6, '#ff8fc4', { w: 0, op: .65 });
const ac_shadow = (x, y, rx) => E(x, y, rx, 5, '#000000', { w: 0, op: .18 });
ACC({ id: 'pet-cat', name: 'Kitten', group: 'Pets', slot: 'pet', colors: ['Fur', 'Patch'], def: { c1: '#ffb020', c2: '#f4f5f7' },
  draw(c) {
    const [x, y] = PET;
    let s = ac_shadow(x, y + 30, 30) + limb(`M${x + 18} ${y + 22}Q${x + 44} ${y + 18} ${x + 38} ${y - 8}`, c.c1, 8, { ow: 5 });
    s += ha_S(c, smooth([[x - 18, y + 28], [x - 20, y + 2], [x, y - 10], [x + 20, y + 2], [x + 20, y + 28]], true, .9), c.c1, [x - 20, y - 10, 40, 38], 'bd', { dk: .35 }) + E(x, y + 16, 9, 11, c.c2, { w: 0 });
    s += [[-9, 28], [9, 28]].map(([dx, yy]) => E(x + dx, y + yy, 7, 4.5, c.c2, { w: 2.4, o: ink(c.c1) })).join('');
    const hy = y - 20;
    s += P(`M${x - 20} ${hy - 4}L${x - 18} ${hy - 26}L${x - 4} ${hy - 14}Z`, c.c1, { w: 3 }) + P(`M${x + 20} ${hy - 4}L${x + 18} ${hy - 26}L${x + 4} ${hy - 14}Z`, c.c1, { w: 3 }) + P(`M${x - 15} ${hy - 8}L${x - 15} ${hy - 19}L${x - 8} ${hy - 13}Z`, '#ff8fc4', { w: 0 }) + P(`M${x + 15} ${hy - 8}L${x + 15} ${hy - 19}L${x + 8} ${hy - 13}Z`, '#ff8fc4', { w: 0 });
    s += ha_S(c, ellD(x, hy, 23, 19), c.c1, [x - 23, hy - 19, 46, 38], 'hd', { dk: .35 }) + ac_eyes(x - 9, x + 9, hy - 1) + ac_blush(x - 15, x + 15, hy + 7) + P(`M${x - 2.5} ${hy + 4}h5l-2.5 3z`, '#ff6b8a', { w: 0 }) + L(`M${x - 4} ${hy + 9}Q${x - 2} ${hy + 11} ${x} ${hy + 8}Q${x + 2} ${hy + 11} ${x + 4} ${hy + 9}`, '#24172b', 1.6) + L(`M${x - 24} ${hy + 3}l-8 -2M${x - 24} ${hy + 7}l-8 2M${x + 24} ${hy + 3}l8 -2M${x + 24} ${hy + 7}l8 2`, ink(c.c1), 1.4) + L(`M${x - 6} ${hy - 16}l2 5M${x} ${hy - 18}l0 5M${x + 6} ${hy - 16}l-2 5`, shade(c.c1, -.25), 2);
    return { float: s };
  } });
ACC({ id: 'pet-puppy', name: 'Puppy', group: 'Pets', slot: 'pet', colors: ['Fur', 'Ears'], def: { c1: '#e8dcc6', c2: '#8a6844' },
  draw(c) {
    const [x, y] = PET, hy = y - 18;
    let s = ac_shadow(x, y + 30, 30) + limb(`M${x + 18} ${y + 18}q14 -6 12 -20`, c.c1, 7, { ow: 5 });
    s += ha_S(c, smooth([[x - 19, y + 28], [x - 20, y + 2], [x, y - 8], [x + 20, y + 2], [x + 19, y + 28]], true, .9), c.c1, [x - 20, y - 8, 40, 36], 'bd', { dk: .35 }) + [[-9, 28], [9, 28]].map(([dx, yy]) => E(x + dx, y + yy, 7, 4.5, c.c1, { w: 2.4 })).join('');
    s += limb(`M${x - 14} ${y + 4}Q${x} ${y + 10} ${x + 14} ${y + 4}`, '#ff3b47', 4, { ow: 3 }) + C(x, y + 11, 3.2, '#ffe14d', { w: 1.4 });
    s += ha_S(c, smooth([[x - 22, hy + 4], [x - 18, hy - 16], [x, hy - 21], [x + 18, hy - 16], [x + 22, hy + 4], [x + 12, hy + 17], [x - 12, hy + 17]], true, .9), c.c1, [x - 22, hy - 21, 44, 38], 'hd', { dk: .35 });
    s += P(`M${x - 18} ${hy - 14}Q${x - 32} ${hy - 6} ${x - 28} ${hy + 14}Q${x - 18} ${hy + 10} ${x - 16} ${hy - 2}Z`, c.c2, { w: 2.6 }) + P(`M${x + 18} ${hy - 14}Q${x + 32} ${hy - 6} ${x + 28} ${hy + 14}Q${x + 18} ${hy + 10} ${x + 16} ${hy - 2}Z`, c.c2, { w: 2.6 });
    s += E(x + 9, hy - 4, 6, 5, c.c2, { w: 0, op: .6 }) + ac_eyes(x - 8, x + 8, hy - 3) + E(x, hy + 6, 4.6, 3.4, '#24172b', { w: 0 }) + C(x - 1.5, hy + 5, 1.2, '#ffffff', { w: 0 }) + L(`M${x - 5} ${hy + 11}Q${x} ${hy + 14} ${x + 5} ${hy + 11}`, '#24172b', 1.6) + P(`M${x - 2} ${hy + 12}q2 6 4 0z`, '#ff6b8a', { w: 0 });
    return { float: s };
  } });
ACC({ id: 'pet-bunny', name: 'Bunny', group: 'Pets', slot: 'pet', colors: ['Fur', 'Inner ears'], def: { c1: '#f4f5f7', c2: '#ffc1d9' },
  draw(c) {
    const [x, y] = PET, hy = y - 12;
    let s = ac_shadow(x, y + 30, 28) + C(x + 20, y + 20, 7, '#ffffff', { w: 2.4, o: '#9aa2ad' });
    s += ha_S(c, smooth([[x - 20, y + 28], [x - 18, y + 4], [x, y - 4], [x + 18, y + 4], [x + 20, y + 28]], true, .9), c.c1, [x - 20, y - 4, 40, 32], 'bd', { dk: .3, o: ink(shade(c.c1, -.3)) });
    for (const sg of [-1, 1]) s += trf(P('M0 0C-10 -16 -8 -44 0 -50C8 -44 10 -16 0 0Z', c.c1, { w: 3, o: ink(shade(c.c1, -.3)) }) + P('M0 -6C-5 -18 -4 -38 0 -42C4 -38 5 -18 0 -6Z', c.c2, { w: 0 }), `translate(${x + sg * 8} ${hy - 12}) rotate(${sg * 12})`);
    s += ha_S(c, ellD(x, hy, 20, 17), c.c1, [x - 20, hy - 17, 40, 34], 'hd', { dk: .3, o: ink(shade(c.c1, -.3)) }) + ac_eyes(x - 8, x + 8, hy - 1) + ac_blush(x - 13, x + 13, hy + 6) + P(`M${x - 2.5} ${hy + 4}h5l-2.5 3z`, '#ff6b8a', { w: 0 }) + L(`M${x} ${hy + 7}l0 3M${x - 4} ${hy + 10}Q${x} ${hy + 13} ${x + 4} ${hy + 10}`, '#24172b', 1.4) + [[-9, 28], [9, 28]].map(([dx, yy]) => E(x + dx, y + yy, 7, 4.5, c.c1, { w: 2.4, o: ink(shade(c.c1, -.3)) })).join('');
    return { float: s };
  } });
ACC({ id: 'pet-robot', name: 'Robot buddy', group: 'Pets', slot: 'pet', colors: ['Body', 'Lights'], pal: 'metal', def: { c1: '#c0c7d0', c2: '#29e0ff' }, unlock: { kind: 'play', label: 'Play 25 games' },
  draw(c) {
    const [x, y] = PET, hy = y - 16;
    let s = ac_shadow(x, y + 30, 28) + [[-12, 28], [12, 28]].map(([dx, yy]) => C(x + dx, y + yy, 6.5, '#363c45', { w: 2.4 }) + C(x + dx, y + yy, 2.2, '#9aa2ad', { w: 0 })).join('');
    s += ha_S(c, ac_rrect(x - 17, y - 2, 34, 28, 8), c.c1, [x - 17, y - 2, 34, 28], 'bd', { dk: .38, hl: .4 }) + C(x, y + 12, 5, c.c2, { w: 2 }) + C(x - 1.5, y + 10.5, 1.4, '#ffffff', { w: 0 });
    s += limb(`M${x - 17} ${y + 6}q-10 4 -12 14`, '#9aa2ad', 4, { ow: 3 }) + limb(`M${x + 17} ${y + 6}q10 -4 12 -14`, '#9aa2ad', 4, { ow: 3 }) + C(x + 29, y - 10, 3.6, c.c2, { w: 1.6 });
    s += L(`M${x} ${hy - 18}L${x} ${hy - 30}`, '#5f6873', 3) + C(x, hy - 32, 4.6, c.c2, { w: 2 }) + C(x, hy - 32, 8, c.c2, { w: 0, op: .25 });
    s += ha_S(c, ac_rrect(x - 24, hy - 18, 48, 34, 11), c.c1, [x - 24, hy - 18, 48, 34], 'hd', { dk: .38, hl: .45 }) + P(ac_rrect(x - 18, hy - 12, 36, 22, 8), '#1a1d23', { w: 2 });
    s += E(x - 8, hy - 1, 4, 5, c.c2, { w: 0 }) + E(x + 8, hy - 1, 4, 5, c.c2, { w: 0 }) + L(`M${x - 4} ${hy + 5}Q${x} ${hy + 8} ${x + 4} ${hy + 5}`, c.c2, 1.8) + C(x - 9, hy - 2.5, 1.3, '#ffffff', { w: 0 }) + C(x + 7, hy - 2.5, 1.3, '#ffffff', { w: 0 }) + C(x - 26, hy, 4, '#9aa2ad', { w: 2 }) + C(x + 26, hy, 4, '#9aa2ad', { w: 2 });
    return { float: s };
  } });
ACC({ id: 'pet-dragon', name: 'Baby dragon', group: 'Pets', slot: 'pet', colors: ['Scales', 'Belly'], def: { c1: '#4cd964', c2: '#ffe14d' }, unlock: { kind: 'achievement', label: 'Earn 30 achievements' },
  draw(c) {
    const [x, y] = PET, hy = y - 18;
    let s = ac_shadow(x, y + 30, 32) + limb(`M${x + 16} ${y + 22}Q${x + 44} ${y + 26} ${x + 42} ${y + 2}`, c.c1, 8, { ow: 5 }) + P(`M${x + 38} ${y + 4}l4 -12l6 10z`, c.c2, { w: 2 });
    for (const sg of [-1, 1]) s += P(`M${x + sg * 12} ${y + 2}Q${x + sg * 34} ${y - 22} ${x + sg * 38} ${y - 4}Q${x + sg * 30} ${y - 2} ${x + sg * 28} ${y + 8}Q${x + sg * 22} ${y + 4} ${x + sg * 14} ${y + 12}Z`, shade(c.c1, -.1), { w: 2.6 });
    s += ha_S(c, smooth([[x - 18, y + 28], [x - 19, y + 2], [x, y - 8], [x + 19, y + 2], [x + 18, y + 28]], true, .9), c.c1, [x - 19, y - 8, 38, 36], 'bd', { dk: .35 }) + E(x, y + 14, 10, 12, c.c2, { w: 0 }) + L(`M${x - 7} ${y + 10}h14M${x - 8} ${y + 16}h16`, shade(c.c2, -.25), 1.4);
    s += [[-9, 28], [9, 28]].map(([dx, yy]) => E(x + dx, y + yy, 7, 4.5, c.c1, { w: 2.4 })).join('');
    s += P(`M${x - 12} ${hy - 14}l-4 -14l10 8z`, c.c2, { w: 2.2 }) + P(`M${x + 12} ${hy - 14}l4 -14l-10 8z`, c.c2, { w: 2.2 });
    s += ha_S(c, smooth([[x - 22, hy + 2], [x - 16, hy - 17], [x, hy - 20], [x + 16, hy - 17], [x + 22, hy + 2], [x + 14, hy + 16], [x - 14, hy + 16]], true, .9), c.c1, [x - 22, hy - 20, 44, 36], 'hd', { dk: .35 });
    s += ac_eyes(x - 8, x + 8, hy - 2, 4.6) + ac_blush(x - 14, x + 14, hy + 7) + C(x - 3, hy + 6, 1.2, shade(c.c1, -.4), { w: 0 }) + C(x + 3, hy + 6, 1.2, shade(c.c1, -.4), { w: 0 }) + L(`M${x - 5} ${hy + 10}Q${x} ${hy + 13} ${x + 5} ${hy + 10}`, '#24172b', 1.6);
    return { float: s };
  } });
ACC({ id: 'pet-penguin', name: 'Penguin', group: 'Pets', slot: 'pet', colors: ['Back', 'Belly'], def: { c1: '#1b2f7a', c2: '#f4f5f7' },
  draw(c) {
    const [x, y] = PET, d = smooth([[x - 22, y + 26], [x - 24, y - 6], [x - 14, y - 34], [x, y - 40], [x + 14, y - 34], [x + 24, y - 6], [x + 22, y + 26], [x, y + 30]], true, .9);
    let s = ac_shadow(x, y + 30, 28);
    s += P(`M${x - 22} ${y - 6}Q${x - 34} ${y + 6} ${x - 30} ${y + 18}Q${x - 22} ${y + 10} ${x - 20} ${y + 4}Z`, c.c1, { w: 2.6 }) + P(`M${x + 22} ${y - 6}Q${x + 34} ${y + 6} ${x + 30} ${y + 18}Q${x + 22} ${y + 10} ${x + 20} ${y + 4}Z`, c.c1, { w: 2.6 });
    s += ha_S(c, d, c.c1, [x - 24, y - 40, 48, 70], 'bd', { dk: .35 }) + P(smooth([[x - 15, y + 24], [x - 17, y - 4], [x - 10, y - 24], [x, y - 18], [x + 10, y - 24], [x + 17, y - 4], [x + 15, y + 24], [x, y + 28]], true, .9), c.c2, { w: 0 });
    s += ac_eyes(x - 7, x + 7, y - 22, 3.8) + P(`M${x - 5} ${y - 14}L${x + 5} ${y - 14}L${x} ${y - 8}Z`, '#ffb020', { w: 1.8 }) + ac_blush(x - 12, x + 12, y - 12);
    s += [[-9, 29], [9, 29]].map(([dx, yy]) => E(x + dx, y + yy, 8, 4, '#ffb020', { w: 2.4 })).join('') + L(`M${x - 12} ${y - 30}Q${x - 4} ${y - 38} ${x + 6} ${y - 36}`, '#ffffff', 3, { op: .3 });
    return { float: s };
  } });
ACC({ id: 'pet-ghost', name: 'Friendly ghost', group: 'Seasonal', slot: 'pet', season: 'halloween', colors: ['Ghost', 'Cheeks'], def: { c1: '#f4f5f7', c2: '#ff8fc4' },
  draw(c) {
    const [x, y] = [PET[0], PET[1] - 8], d = `M${x - 22} ${y + 26}L${x - 22} ${y - 4}C${x - 22} ${y - 40} ${x + 22} ${y - 40} ${x + 22} ${y - 4}L${x + 22} ${y + 26}Q${x + 16} ${y + 20} ${x + 11} ${y + 27}Q${x + 6} ${y + 20} ${x} ${y + 27}Q${x - 6} ${y + 20} ${x - 11} ${y + 27}Q${x - 16} ${y + 20} ${x - 22} ${y + 26}Z`;
    let s = ac_shadow(x, y + 40, 20) + P(`M${x - 22} ${y + 2}Q${x - 34} ${y + 4} ${x - 32} ${y - 6}Q${x - 26} ${y - 4} ${x - 22} ${y - 6}Z`, c.c1, { w: 2.4, o: '#9aa2ad' });
    s += ha_S(c, d, c.c1, [x - 22, y - 30, 44, 58], 'gh', { dk: .25, o: '#8e98a5' }) + ac_eyes(x - 8, x + 8, y - 8, 4.4) + P(`M${x - 5} ${y + 2}Q${x} ${y + 9} ${x + 5} ${y + 2}Z`, '#24172b', { w: 0 }) + E(x, y + 5.5, 2.4, 1.6, '#ff6b8a', { w: 0 }) + ac_blush(x - 14, x + 14, y + 1) + ha_twinkle(x + 30, y - 26, 5, '#ffe14d');
    return { float: s };
  } });

/* ---------- floating things around the head ---------- */
ACC({ id: 'float-stars', name: 'Floating stars', group: 'Floating', slot: 'float', colors: ['Stars'], pal: 'metal', def: { c1: '#f2c94c' },
  draw(c) { return { float: [[96, 116, 11, -10], [302, 104, 10, 12], [318, 166, 7, 4], [84, 172, 6, 20]].map(([x, y, r, a]) => P(ha_starD(x, y, r, a, .5), c.c1, { w: 2.2 }) + C(x - r * .25, y - r * .25, r * .18, '#ffffff', { w: 0, op: .8 })).join('') + ha_twinkle(292, 136, 5, '#ffffff', .9) + ha_twinkle(80, 142, 4, '#ffffff', .8) }; } });
ACC({ id: 'float-planet', name: 'Orbiting planet', group: 'Floating', slot: 'float', colors: ['Planet', 'Ring'], def: { c1: '#7b5cff', c2: '#ffb020' }, unlock: { kind: 'discover', label: 'Discover 20 new games' },
  draw(c) {
    const x = 302, y = 106;
    let s = L(`M${x - 28} ${y + 4}A30 9 -16 0 1 ${x + 28} ${y - 12}`, ink(c.c2), 7) + L(`M${x - 28} ${y + 4}A30 9 -16 0 1 ${x + 28} ${y - 12}`, c.c2, 3.6);
    s += ha_S(c, ellD(x, y, 17, 17), c.c1, [x - 17, y - 17, 34, 34], 'p', { dk: .4, hl: .45 }) + ha_clip(c, ellD(x, y, 17, 17), L(`M${x - 18} ${y + 2}Q${x} ${y - 4} ${x + 18} ${y - 4}`, shade(c.c1, .25), 3, { op: .6 }) + L(`M${x - 16} ${y + 9}Q${x} ${y + 5} ${x + 16} ${y + 4}`, shade(c.c1, -.25), 3, { op: .5 }), 'b');
    s += L(`M${x - 28} ${y + 4}A30 9 -16 0 0 ${x + 28} ${y - 12}`, ink(c.c2), 7) + L(`M${x - 28} ${y + 4}A30 9 -16 0 0 ${x + 28} ${y - 12}`, c.c2, 3.6);
    s += L(`M${x - 22} ${y + 26}A30 12 -20 0 0 ${x + 30} ${y + 18}`, '#ffffff', 1.6, { op: .5, a: 'stroke-dasharray="3 5"' }) + C(x + 18, y + 34, 4.6, '#d9dde3', { w: 2 }) + ha_twinkle(x - 34, y - 24, 4, '#ffffff', .8);
    return { float: s };
  } });
ACC({ id: 'float-notes', name: 'Music notes', group: 'Floating', slot: 'float', colors: ['Notes'], def: { c1: '#29e0ff' },
  draw(c) {
    const note = (x, y, sc, dbl) => trf((dbl ? L('M0 0V-26L18 -30V-4', ink(c.c1), 6.5) + L('M0 0V-26L18 -30V-4', c.c1, 3.5) + E(-4, 0, 6, 4.6, c.c1, { w: 2.2, a: 'transform="rotate(-20 -4 0)"' }) + E(14, -4, 6, 4.6, c.c1, { w: 2.2, a: 'transform="rotate(-20 14 -4)"' }) : L('M0 0V-26Q4 -18 12 -16', ink(c.c1), 6.5) + L('M0 0V-26Q4 -18 12 -16', c.c1, 3.5) + E(-4, 0, 6, 4.6, c.c1, { w: 2.2, a: 'transform="rotate(-20 -4 0)"' })), `translate(${x} ${y}) scale(${sc})`);
    return { float: note(300, 122, 1.05, 1) + note(94, 130, .85, 0) + note(320, 184, .7, 0) + ha_twinkle(86, 164, 4, '#ffffff', .8) };
  } });
ACC({ id: 'float-heart', name: 'Pixel heart', group: 'Floating', slot: 'float', colors: ['Heart'], def: { c1: '#ff3b47' },
  draw(c) {
    const rows = ['.##.##.', '#w#####', '#######', '.#####.', '..###..', '...#...'], u = 5, x0 = 278, y0 = 100;
    let ol = '', px = '';
    rows.forEach((r, j) => r.split('').forEach((ch, i) => { if (ch === '.') return; const x = x0 + i * u, y = y0 + j * u; ol += `<rect x="${x - 2.5}" y="${y - 2.5}" width="${u + 5}" height="${u + 5}" fill="${ink(c.c1)}"/>`; px += `<rect x="${x}" y="${y}" width="${u + .3}" height="${u + .3}" fill="${ch === 'w' ? '#ffffff' : (i > 4 || j > 3 ? shade(c.c1, -.2) : c.c1)}"/>`; }));
    return { float: g(ol + px, 'shape-rendering="crispEdges"') + ha_twinkle(270, 96, 4, '#ffffff', .8) };
  } });
ACC({ id: 'float-sparkles', name: 'Sparkles', group: 'Floating', slot: 'float', colors: ['Sparkle'], pal: 'metal', def: { c1: '#f4f5f7' },
  draw(c) { return { float: [[92, 116, 10], [302, 106, 12], [314, 150, 7], [86, 172, 6], [298, 72, 5], [112, 80, 5]].map(([x, y, r]) => ha_twinkle(x, y, r + 2, ink(c.c1), .6) + ha_twinkle(x, y, r, c.c1)).join('') }; } });
ACC({ id: 'float-controller', name: 'Floating controller', group: 'Floating', slot: 'float', colors: ['Controller', 'Buttons'], def: { c1: '#f4f5f7', c2: '#ff2e88' }, unlock: { kind: 'play', label: 'Play 30 games' },
  draw(c) {
    const x = 290, y = 104, d = `M${x - 26} ${y - 8}Q${x - 26} ${y - 14} ${x - 18} ${y - 14}H${x + 18}Q${x + 26} ${y - 14} ${x + 26} ${y - 8}L${x + 30} ${y + 10}Q${x + 31} ${y + 18} ${x + 22} ${y + 17}L${x + 12} ${y + 8}H${x - 12}L${x - 22} ${y + 17}Q${x - 31} ${y + 18} ${x - 30} ${y + 10}Z`;
    let s = ha_S(c, d, c.c1, [x - 31, y - 14, 62, 32], 'c', { dk: .3, o: ink(shade(c.c1, -.4)) });
    s += P(`M${x - 18} ${y - 4}h4v-4h4v4h4v4h-4v4h-4v-4h-4z`, '#363c45', { w: 0 }) + C(x + 14, y - 5, 2.8, c.c2, { w: 1.2 }) + C(x + 20, y + 0, 2.8, '#29e0ff', { w: 1.2 }) + C(x + 8, y + 0, 2.8, '#c6ff3d', { w: 1.2 }) + C(x + 14, y + 5, 2.8, '#ffb020', { w: 1.2 });
    s += ha_twinkle(x - 30, y - 22, 5, '#ffffff', .85) + ha_twinkle(x + 32, y - 18, 3.5, '#ffffff', .7) + L(`M${x - 14} ${y + 26}q4 4 0 8M${x + 14} ${y + 26}q-4 4 0 8`, c.c2, 2, { op: .5 });
    return { float: trf(s, `translate(${x} ${y}) scale(.8) translate(${-x} ${-y})`) };
  } });
ACC({ id: 'float-spooky', name: 'Spooky sparkles', group: 'Seasonal', slot: 'float', season: 'halloween', colors: ['Sparkle 1', 'Sparkle 2'], def: { c1: '#a63cf0', c2: '#ff7a2e' },
  draw(c) { return { float: [[92, 116, 10, c.c1], [302, 104, 11, c.c2], [312, 150, 7, c.c1], [86, 170, 6, c.c2], [124, 74, 5, c.c2]].map(([x, y, r, col]) => ha_twinkle(x, y, r + 2, ink(col), .6) + ha_twinkle(x, y, r, col)).join('') + P('M312 170a9 9 0 1 0 6 14a7 7 0 1 1 -6 -14Z', '#ffe14d', { w: 2 }) }; } });
