/* ==========================================================================
   Profile picture backgrounds and frames (see 70-render.js).

   Backgrounds: draw(ctx, x, y, w, h) fills exactly that box (the profile
   picture at any size, or the 400 x 600 full-body card). Everything is placed
   relative to the box, busy detail stays toward the edges and the bottom so
   the avatar's head (centre of the box) stays clear, and each one keeps a
   strong, simple silhouette so it still reads as a 32 px circle.

   Frames: draw(ctx, shape, S) is an overlay on an S x S picture, shape
   'circle' or 'square' (corner radius S * 0.14). A frame lives in the outer
   6-9% of the picture and never covers the face. Optional motion uses
   class="av-anim av-<name>" (keyframes in scenes.css; reduced motion stops it).

   Every gradient, mask, clip and pattern id starts with ctx.uid. Helpers here
   are prefixed sc so they do not clash with the other parts.
   ========================================================================== */

/* ---------- small SVG helpers ---------- */
function scBox(x, y, w, h) { const m = Math.min(w, h); return { x, y, w, h, m, cx: x + w / 2, cy: y + h / 2, X: t => x + t * w, Y: t => y + t * h }; }
const scR = (x, y, w, h, fill, ex = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${fill}"${ex}/>`;
const scFill = (b, fill, ex = '') => scR(b.x, b.y, b.w, b.h, fill, ex);
const scC = (cx, cy, r, fill, ex = '') => `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(Math.max(0, r))}" fill="${fill}"${ex}/>`;
const scEl = (cx, cy, rx, ry, fill, ex = '') => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}"${ex}/>`;
const scP = (d, fill, ex = '') => `<path d="${d}" fill="${fill}"${ex}/>`;
const scL = (d, col, w, ex = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round"${ex}/>`;
const scOl = (col, w) => ` stroke="${col}" stroke-width="${f1(w)}" stroke-linejoin="round" stroke-linecap="round"`;
const scOp = o => ` opacity="${o}"`;
const scPoly = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z';
const scLine = pts => 'M' + pts.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L');
const scStops = st => st.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('');
const scLin = (id, st, x1 = 0, y1 = 0, x2 = 0, y2 = 1, ex = '') => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${ex}>${scStops(st)}</linearGradient>`;
const scRad = (id, st, cx = .5, cy = .5, r = .5, ex = '') => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${ex}>${scStops(st)}</radialGradient>`;
const scDefs = s => `<defs>${s}</defs>`;
const scU = id => `url(#${id})`;
const scT = (inner, t) => `<g transform="${t}">${inner}</g>`;
const scRot = (deg, x, y) => `rotate(${f1(deg)} ${f1(x)} ${f1(y)})`;
/* a soft round glow (radial gradient on a circle) */
const scGlow = (id, cx, cy, r, col, op = 1) => scDefs(scRad(id, [[0, col, op], [.5, col, op * .4], [1, col, 0]])) + scC(cx, cy, r, scU(id));
/* a vertical sky gradient over the whole box */
const scSky = (b, id, stops) => scDefs(scLin(id, stops)) + scFill(b, scU(id));
/* shared finish: soft vignette at the edges and a top-left light, so every scene is lit the same way */
function scFinish(b, id, o = {}) {
  const dk = o.dark ?? .3, lt = o.light ?? .12;
  return scDefs(scRad(id + 'v', [[.5, '#0a0c12', 0], [1, '#0a0c12', dk]], .5, .46, .78) + scRad(id + 'l', [[0, '#ffffff', lt], [1, '#ffffff', 0]], .2, .1, .75)) +
    scFill(b, scU(id + 'v')) + (lt ? scFill(b, scU(id + 'l')) : '');
}
/* a 4-point sparkle and a 5-point star */
function scSpark(cx, cy, r) {
  const k = r * .2, p = (x, y) => f1(x) + ' ' + f1(y);
  return `M${p(cx, cy - r)}Q${p(cx + k, cy - k)} ${p(cx + r, cy)}Q${p(cx + k, cy + k)} ${p(cx, cy + r)}Q${p(cx - k, cy + k)} ${p(cx - r, cy)}Q${p(cx - k, cy - k)} ${p(cx, cy - r)}Z`;
}
function scStar(cx, cy, R, r = R * .46, n = 5, rot = -90) { const p = []; for (let i = 0; i < n * 2; i++) { const a = (rot + i * 180 / n) * Math.PI / 180, q = i % 2 ? r : R; p.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); } return scPoly(p); }
const scDot = (x, y, s) => `M${f1(x - s)} ${f1(y)}a${f1(s)} ${f1(s)} 0 1 0 ${f1(2 * s)} 0a${f1(s)} ${f1(s)} 0 1 0 ${f1(-2 * s)} 0Z`;
/* a field of small stars plus a few sparkles near the edges */
function scStarfield(b, seed, n, col, o = {}) {
  const r = rng(seed); let dots = '', sp = '';
  for (let i = 0; i < n; i++) { const x = b.X(r()), y = b.Y(r() * (o.maxY ?? 1)); dots += scDot(x, y, b.m * (.003 + r() * .006)); }
  for (const [fx, fy, k] of (o.sparks || [[.13, .14, .045], [.86, .18, .036], [.92, .6, .028], [.07, .62, .026]])) sp += scSpark(b.X(fx), b.Y(fy), b.m * k);
  return scP(dots, col, scOp(o.op ?? .8)) + scP(sp, col);
}
/* a puffy cartoon cloud: outline, shaded body, lit top (light from the top left) */
const SC_PUFFS = [[-.62, .14, .32], [-.3, -.12, .44], [.14, -.24, .5], [.56, -.04, .4], [.86, .18, .26], [-.04, .18, .4], [.4, .2, .36]];
function scCloud(id, cx, cy, s, col, ow, line) {
  const cs = SC_PUFFS.map(([x, y, r]) => [cx + x * s, cy + y * s, r * s]);
  const all = (f, ex = '', dx = 0, dy = 0, k = 1) => cs.map(([x, y, r]) => scC(x + dx, y + dy, r * k, f, ex)).join('');
  const ln = line || shade(col, -.35);
  return scDefs(`<clipPath id="${id}">${all('#000')}</clipPath>`) + all(ln, scOl(ln, ow * 2)) + all(shade(col, -.12)) +
    `<g clip-path="${scU(id)}">${all(col, '', -s * .07, -s * .12, .98)}</g>`;
}
/* a mountain range: polygon from the bottom-left, through the (fx, fy) points, to the bottom-right */
const scRange = (b, pts, fill, ex = '') => scP(scPoly([[b.x - 1, b.y + b.h + 1], ...pts.map(([fx, fy]) => [b.X(fx), b.Y(fy)]), [b.x + b.w + 1, b.y + b.h + 1]]), fill, ex);
function scCap(b, pts, i, fill, k = .32) {
  const P = pts.map(([fx, fy]) => [b.X(fx), b.Y(fy)]), p = P[i], l = P[i - 1], r = P[i + 1];
  const A = [p[0] + (l[0] - p[0]) * k, p[1] + (l[1] - p[1]) * k], B = [p[0] + (r[0] - p[0]) * k, p[1] + (r[1] - p[1]) * k], dy = Math.max(A[1], B[1]) - p[1];
  const at = (t, up) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - dy * up];
  return scP(scPoly([p, B, at(.72, .25), at(.5, -.05), at(.3, .22), A]), fill);
}
/* a smooth band: wavy top edge across the box, filled down to the bottom */
function scWave(b, y0, amp, waves, phase, fill, ex = '') {
  const pts = []; for (let i = -1; i <= 13; i++) { const t = i / 12; pts.push([b.X(t), y0 + amp * Math.sin((t * waves + phase) * Math.PI * 2)]); }
  return scP(smooth(pts, false) + `L${f1(b.x + b.w + 2)} ${f1(b.y + b.h + 2)}L${f1(b.x - 2)} ${f1(b.y + b.h + 2)}Z`, fill, ex);
}
const scWaveTop = (b, y0, amp, waves, phase) => { const pts = []; for (let i = -1; i <= 13; i++) { const t = i / 12; pts.push([b.X(t), y0 + amp * Math.sin((t * waves + phase) * Math.PI * 2)]); } return smooth(pts, false); };
/* a pine tree standing on (x, y), h tall */
function scPine(x, y, h, col, o = {}) {
  const tiers = []; for (let k = 0; k < 3; k++) { const yb = y - h * (.14 + .25 * k), yt = yb - h * (.4 - .04 * k), hw = h * (.34 - .075 * k); tiers.push([yb, yt, hw]); }
  const ow = o.ow || 0, ex = ow ? scOl(ink(col), ow) : '';
  let s = scR(x - h * .045, y - h * .18, h * .09, h * .18, o.trunk || shade(col, -.45), ex);
  for (const [yb, yt, hw] of tiers) {
    s += scP(`M${f1(x)} ${f1(yt)}Q${f1(x + hw * .4)} ${f1(yb - (yb - yt) * .45)} ${f1(x + hw)} ${f1(yb)}Q${f1(x)} ${f1(yb + h * .05)} ${f1(x - hw)} ${f1(yb)}Q${f1(x - hw * .4)} ${f1(yb - (yb - yt) * .45)} ${f1(x)} ${f1(yt)}Z`, col, ex);
    if (o.snow) s += scP(`M${f1(x)} ${f1(yt)}Q${f1(x + hw * .25)} ${f1(yt + (yb - yt) * .3)} ${f1(x + hw * .42)} ${f1(yt + (yb - yt) * .45)}Q${f1(x + hw * .15)} ${f1(yt + (yb - yt) * .38)} ${f1(x)} ${f1(yt + (yb - yt) * .48)}Q${f1(x - hw * .15)} ${f1(yt + (yb - yt) * .38)} ${f1(x - hw * .42)} ${f1(yt + (yb - yt) * .45)}Q${f1(x - hw * .25)} ${f1(yt + (yb - yt) * .3)} ${f1(x)} ${f1(yt)}Z`, o.snow);
    else if (!o.flat) s += scP(`M${f1(x)} ${f1(yt)}L${f1(x + hw * .85)} ${f1(yb - h * .01)}Q${f1(x + hw * .3)} ${f1(yb + h * .03)} ${f1(x)} ${f1(yb + h * .03)}Z`, shade(col, -.18));
  }
  return s;
}
/* a friendly pumpkin (no face) with stem, leaf and a curly vine */
function scPumpkin(cx, cy, s, col, ow) {
  const o = scOl(ink(col), ow), lobe = (x, rx, c) => scEl(x, cy, rx, s * .62, c, o);
  return scL(`M${f1(cx + s * .05)} ${f1(cy - s * .55)}C${f1(cx + s * .2)} ${f1(cy - s * .95)} ${f1(cx + s * .7)} ${f1(cy - s * .9)} ${f1(cx + s * .55)} ${f1(cy - s * .62)}C${f1(cx + s * .45)} ${f1(cy - s * .45)} ${f1(cx + s * .3)} ${f1(cy - s * .62)} ${f1(cx + s * .42)} ${f1(cy - s * .7)}`, '#3f8a3a', ow * .9) +
    lobe(cx - s * .4, s * .46, shade(col, -.1)) + lobe(cx + s * .4, s * .46, shade(col, -.16)) + lobe(cx, s * .5, col) +
    scEl(cx - s * .16, cy - s * .26, s * .14, s * .2, '#ffffff', scOp(.28)) +
    scP(`M${f1(cx - s * .07)} ${f1(cy - s * .52)}L${f1(cx - s * .1)} ${f1(cy - s * .86)}Q${f1(cx)} ${f1(cy - s * .94)} ${f1(cx + s * .1)} ${f1(cy - s * .86)}L${f1(cx + s * .07)} ${f1(cy - s * .52)}Z`, '#7a5a2c', o) +
    scP(`M${f1(cx + s * .06)} ${f1(cy - s * .7)}Q${f1(cx - s * .3)} ${f1(cy - s * 1.15)} ${f1(cx - s * .62)} ${f1(cy - s * .82)}Q${f1(cx - s * .3)} ${f1(cy - s * .6)} ${f1(cx + s * .06)} ${f1(cy - s * .7)}Z`, '#4cb944', scOl(ink('#4cb944'), ow));
}
/* pixel cells: one square per cell, slightly oversized so neighbours never show seams */
const scCell = (x, y, u) => `M${f1(x)} ${f1(y)}h${f1(u * 1.04)}v${f1(u * 1.04)}h${f1(-u * 1.04)}Z`;
function scPixArt(x0, y0, u, rows) { let d = ''; rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') d += scCell(x0 + i * u, y0 + j * u, u); })); return d; }
function scPixDisc(b, cx, cy, R, u, cut) {
  let d = '';
  for (let i = Math.floor((cx - R - b.x) / u); b.x + i * u < cx + R; i++) for (let j = Math.floor((cy - R - b.y) / u); b.y + j * u < cy + R; j++) {
    const px = b.x + (i + .5) * u, py = b.y + (j + .5) * u;
    if (Math.hypot(px - cx, py - cy) <= R && !(cut && Math.hypot(px - cut[0], py - cut[1]) <= cut[2])) d += scCell(b.x + i * u, b.y + j * u, u);
  }
  return d;
}
/* the Pulseform mark: rounded lime square tilted -6 degrees with the dark glyph (24-unit box) */
const scMark = (x, y, s, o = {}) => scT(`<g transform="rotate(-6 12 12)"><rect width="24" height="24" rx="6" fill="${o.fill || '#c6ff3d'}"${o.ol ? scOl(o.ol, o.olw || 1.6) : ''}/><path d="M7 7h10v4h-4v2h4v4H7v-4h2v-2H7z" fill="${o.glyph || '#0a0c12'}"/></g>`, `translate(${f1(x)} ${f1(y)}) scale(${(s / 24).toFixed(4)})`);
/* a cartoon lightning bolt standing in the box (x, y, w, h) */
const SC_BOLT = [[.42, 0], [.92, 0], [.62, .38], [.9, .38], [.22, 1], [.4, .52], [.08, .52]];
const scBolt = (x, y, w, h) => scPoly(SC_BOLT.map(([fx, fy]) => [x + fx * w, y + fy * h]));
/* a snowflake */
function scFlake(cx, cy, r, col, w, rot = 0) {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = (rot + i * 60) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), P = (t, side) => [cx + ca * r * t - sa * r * side, cy + sa * r * t + ca * r * side];
    const e = P(1, 0), m = P(.55, 0), l = P(.8, -.24), rr = P(.8, .24);
    d += `M${f1(cx)} ${f1(cy)}L${f1(e[0])} ${f1(e[1])}M${f1(l[0])} ${f1(l[1])}L${f1(m[0])} ${f1(m[1])}L${f1(rr[0])} ${f1(rr[1])}`;
  }
  return scL(d, col, w);
}

/* ==========================================================================
   BACKGROUNDS
   ========================================================================== */
function addBg(id, name, group, o, draw) {
  addAsset('bg', Object.assign({ id, name, group, pal: 'bg', colors: [], def: {} }, o, { draw(c, x, y, w, h) { return draw(c, scBox(x, y, w, h), c.uid + 'b'); } }));
}
const SC_LOCK = {
  play10: { kind: 'play', label: 'Play 10 different games' }, play25: { kind: 'play', label: 'Play 25 games' },
  discover5: { kind: 'discover', label: 'Discover 5 new games' }, ach5: { kind: 'achievement', label: 'Earn 5 achievements' },
  ach10: { kind: 'achievement', label: 'Earn 10 achievements' }, level10: { kind: 'milestone', label: 'Reach profile level 10' },
  level20: { kind: 'milestone', label: 'Reach profile level 20' }, weekly: { kind: 'challenge', label: 'Complete a weekly challenge' },
  streak: { kind: 'challenge', label: 'Play on 7 different days' },
};

/* ---------- solid colours ---------- */
addBg('solid', 'Solid colour', 'Solid', { colors: ['Colour'], def: { c1: '#2459d6' } }, (c, b, u) =>
  scFill(b, c.c1) + scFinish(b, u, { dark: .28, light: .16 }));
addBg('spotlight', 'Spotlight', 'Solid', { colors: ['Colour'], def: { c1: '#7b5cff' } }, (c, b, u) =>
  scDefs(scRad(u + 's', [[0, shade(c.c1, .3)], [.42, c.c1], [1, shade(c.c1, -.55)]], .5, .42, .72)) + scFill(b, scU(u + 's')));
addBg('studio', 'Studio', 'Solid', { colors: ['Wall', 'Floor'], def: { c1: '#2a3144', c2: '#161a26' } }, (c, b, u) => {
  const fy = b.Y(.74);
  return scFill(b, c.c1) + scGlow(u + 'g', b.cx, b.Y(.42), b.m * .62, shade(c.c1, .28), .9) +
    scDefs(scLin(u + 'f', [[0, shade(c.c2, .12)], [1, shade(c.c2, -.3)]])) + scR(b.x, fy, b.w, b.y + b.h - fy, scU(u + 'f')) +
    scR(b.x, fy - b.m * .006, b.w, b.m * .012, shade(c.c1, .25), scOp(.6)) + scFinish(b, u, { dark: .35, light: .06 });
});

/* ---------- gradients ---------- */
addBg('pulse-grad', 'Pulse gradient', 'Gradients', { colors: ['Top', 'Bottom'], def: { c1: '#7b5cff', c2: '#29e0ff' } }, (c, b, u) =>
  scSky(b, u + 'g', [[0, c.c1], [1, c.c2]]) + scGlow(u + 'h', b.X(.22), b.Y(.12), b.m * .7, '#ffffff', .22) + scFinish(b, u, { dark: .22, light: 0 }));
addBg('diagonal', 'Diagonal', 'Gradients', { colors: ['Start', 'End'], def: { c1: '#ff2e88', c2: '#ffb020' } }, (c, b, u) =>
  scDefs(scLin(u + 'g', [[0, c.c1], [1, c.c2]], 0, 0, 1, 1) + scLin(u + 'h', [[0, '#ffffff', 0], [.5, '#ffffff', .18], [1, '#ffffff', 0]], 0, 1, 1, 0)) +
  scFill(b, scU(u + 'g')) + scP(scPoly([[b.X(-.1), b.Y(.62)], [b.X(.62), b.Y(-.1)], [b.X(.82), b.Y(-.1)], [b.X(-.1), b.Y(.82)]]), scU(u + 'h')) + scFinish(b, u, { dark: .22, light: 0 }));
addBg('radial', 'Radial glow', 'Gradients', { colors: ['Centre', 'Edge'], def: { c1: '#29e0ff', c2: '#2459d6' } }, (c, b, u) =>
  scDefs(scRad(u + 'g', [[0, mix(c.c1, '#ffffff', .25)], [.35, c.c1], [1, c.c2]], .5, .45, .75)) + scFill(b, scU(u + 'g')) + scFinish(b, u, { dark: .25, light: 0 }));
addBg('duotone', 'Duo-tone', 'Gradients', { colors: ['Left', 'Right'], def: { c1: '#7b5cff', c2: '#ff2e88' } }, (c, b, u) => {
  const d = `M${f1(b.X(.66))} ${f1(b.y - 2)}C${f1(b.X(.46))} ${f1(b.Y(.35))} ${f1(b.X(.56))} ${f1(b.Y(.65))} ${f1(b.X(.32))} ${f1(b.y + b.h + 2)}`;
  return scDefs(scLin(u + 'a', [[0, shade(c.c1, .18)], [1, shade(c.c1, -.2)]], 0, 0, 1, 1) + scLin(u + 'b', [[0, shade(c.c2, .12)], [1, shade(c.c2, -.25)]], 0, 0, 1, 1)) +
    scFill(b, scU(u + 'a')) + scP(d + `L${f1(b.x + b.w + 2)} ${f1(b.y + b.h + 2)}L${f1(b.x + b.w + 2)} ${f1(b.y - 2)}Z`, scU(u + 'b')) +
    scL(d, '#ffffff', b.m * .012, scOp(.55)) + scFinish(b, u, { dark: .2, light: .08 });
});
addBg('aurora', 'Aurora', 'Gradients', { colors: ['Glow 1', 'Glow 2'], def: { c1: '#7fe0c9', c2: '#7b5cff' } }, (c, b, u) =>
  scSky(b, u + 's', [[0, '#161a26'], [1, '#0a0c12']]) + scGlow(u + 'a', b.X(.12), b.Y(.18), b.m * .75, c.c1, .85) + scGlow(u + 'b', b.X(.92), b.Y(.78), b.m * .8, c.c2, .9) +
  scGlow(u + 'c', b.X(.85), b.Y(.08), b.m * .45, mix(c.c1, c.c2, .5), .6) + scGlow(u + 'd', b.X(.1), b.Y(.95), b.m * .45, mix(c.c2, '#ff2e88', .4), .5) + scFinish(b, u, { dark: .2, light: .05 }));

/* ---------- sports ---------- */
addBg('court', 'Basketball court', 'Sports', { colors: ['Floor', 'Lines'], def: { c1: '#ffb020', c2: '#f4f5f7' } }, (c, b, u) => {
  const hy = b.Y(.36), wood = mix(c.c1, '#b8662c', .45), lw = b.m * .014, cx = b.cx;
  let planks = '';
  for (let i = -14; i <= 14; i++) planks += `M${f1(cx + i * b.w * .055)} ${f1(hy)}L${f1(cx + i * b.w * .15)} ${f1(b.y + b.h)}`;
  let seams = ''; for (let i = 1; i < 8; i++) { const y = hy + (b.y + b.h - hy) * Math.pow(i / 8, 1.6); seams += `M${f1(b.x)} ${f1(y)}H${f1(b.x + b.w)}`; }
  let lights = ''; for (let i = 0; i < 9; i++) lights += scDot(b.X(.06 + i * .11), b.Y(.07), b.m * .008);
  const keyTop = b.Y(.64), kw0 = b.w * .17, kw1 = b.w * .22;
  return scSky(b, u + 'w', [[0, '#0a0c12'], [1, '#2a3144']]) + scGlow(u + 's1', b.X(.18), b.Y(.04), b.m * .32, '#ffffff', .35) + scGlow(u + 's2', b.X(.82), b.Y(.04), b.m * .32, '#ffffff', .35) +
    scP(lights, '#fff6d8') + scR(b.x, hy - b.m * .06, b.w, b.m * .06, '#161a26') + scR(b.x, hy - b.m * .036, b.w, b.m * .012, c.c1, scOp(.8)) +
    scDefs(scLin(u + 'f', [[0, shade(wood, .12)], [1, shade(wood, -.12)]])) + scR(b.x, hy, b.w, b.y + b.h - hy, scU(u + 'f')) +
    scL(planks, shade(wood, -.18), b.m * .004, scOp(.7)) + scL(seams, shade(wood, -.15), b.m * .003, scOp(.5)) +
    scP(scPoly([[cx - kw0, keyTop], [cx + kw0, keyTop], [cx + kw1, b.y + b.h + 2], [cx - kw1, b.y + b.h + 2]]), shade(wood, -.22), scOl(c.c2, lw)) +
    scL(`M${f1(cx - kw0)} ${f1(keyTop)}A${f1(kw0)} ${f1(b.h * .07)} 0 0 1 ${f1(cx + kw0)} ${f1(keyTop)}`, c.c2, lw) +
    scL(`M${f1(b.X(-.02))} ${f1(b.y + b.h)}C${f1(b.X(0))} ${f1(b.Y(.52))} ${f1(b.X(1))} ${f1(b.Y(.52))} ${f1(b.X(1.02))} ${f1(b.y + b.h)}`, c.c2, lw) +
    scL(`M${f1(b.x)} ${f1(hy + b.m * .01)}H${f1(b.x + b.w)}`, c.c2, lw) +
    scGlow(u + 'r', b.cx, b.Y(.62), b.m * .5, '#ffffff', .12) + scFinish(b, u, { dark: .3, light: .05 });
});
addBg('pitch', 'Football pitch', 'Sports', { colors: ['Grass', 'Lines'], def: { c1: '#4cd964', c2: '#f4f5f7' } }, (c, b, u) => {
  const g0 = mix(c.c1, '#1f7a3a', .35), n = 8, sw = b.w / n, lw = b.m * .014, R = b.m * .3;
  let stripes = ''; for (let i = 0; i < n; i += 2) stripes += scR(b.x + i * sw, b.y, sw, b.h, shade(g0, .1));
  const corner = (x, y, sx, sy) => `M${f1(x + sx * b.m * .09)} ${f1(y)}A${f1(b.m * .09)} ${f1(b.m * .09)} 0 0 ${sx * sy > 0 ? 1 : 0} ${f1(x)} ${f1(y + sy * b.m * .09)}`;
  const in_ = b.m * .05;
  return scFill(b, g0) + stripes +
    scL(`M${f1(b.x + in_)} ${f1(b.y + in_)}H${f1(b.x + b.w - in_)}V${f1(b.y + b.h - in_)}H${f1(b.x + in_)}Z`, c.c2, lw, scOp(.9)) +
    scL(`M${f1(b.x + in_)} ${f1(b.cy)}H${f1(b.x + b.w - in_)}`, c.c2, lw) + scC(b.cx, b.cy, R, 'none', scOl(c.c2, lw)) + scC(b.cx, b.cy, b.m * .022, c.c2) +
    scL(corner(b.x + in_, b.y + in_, 1, 1) + corner(b.x + b.w - in_, b.y + in_, -1, 1) + corner(b.x + in_, b.y + b.h - in_, 1, -1) + corner(b.x + b.w - in_, b.y + b.h - in_, -1, -1), c.c2, lw) +
    scFinish(b, u, { dark: .32, light: .12 });
});

/* ---------- space ---------- */
addBg('starfield', 'Starfield', 'Space', { colors: ['Sky', 'Glow'], def: { c1: '#161a26', c2: '#7b5cff' } }, (c, b, u) =>
  scSky(b, u + 's', [[0, shade(c.c1, -.2)], [1, mix(c.c1, c.c2, .35)]]) + scGlow(u + 'g', b.X(.8), b.Y(.95), b.m * .7, c.c2, .55) + scGlow(u + 'h', b.X(.1), b.Y(.1), b.m * .4, mix(c.c2, '#29e0ff', .5), .3) +
  scStarfield(b, 11, 70, '#ffffff') + scFinish(b, u, { dark: .25, light: 0 }));
addBg('planet', 'Ringed planet', 'Space', { colors: ['Planet', 'Space'], def: { c1: '#ff7a2e', c2: '#161a26' } }, (c, b, u) => {
  const px = b.X(.84), py = b.Y(.8), r = b.m * .3, ring = (half) => scT(`<path d="M${f1(px - r * 1.7)} ${f1(py)}A${f1(r * 1.7)} ${f1(r * .42)} 0 0 ${half} ${f1(px + r * 1.7)} ${f1(py)}" fill="none" stroke="${mix(c.c1, '#ffe14d', .5)}" stroke-width="${f1(b.m * .035)}" stroke-linecap="round"/><path d="M${f1(px - r * 1.7)} ${f1(py)}A${f1(r * 1.7)} ${f1(r * .42)} 0 0 ${half} ${f1(px + r * 1.7)} ${f1(py)}" fill="none" stroke="${ink(c.c1)}" stroke-width="${f1(b.m * .008)}" stroke-dasharray="0" opacity=".4"/>`, scRot(-18, px, py));
  let bands = ''; for (const [k, t] of [[-.45, .09], [-.05, .12], [.4, .08]]) bands += scEl(px, py + r * k, r * 1.1, r * t, shade(c.c1, -.18), scOp(.7));
  return scSky(b, u + 's', [[0, shade(c.c2, -.2)], [1, mix(c.c2, '#7b5cff', .35)]]) + scStarfield(b, 7, 60, '#ffffff', { sparks: [[.12, .14, .045], [.88, .2, .032], [.08, .58, .026]] }) +
    scGlow(u + 'g', px, py, r * 1.9, c.c1, .35) + ring(0) +
    scDefs(`<clipPath id="${u}c">${scC(px, py, r, '#000')}</clipPath>` + scRad(u + 'p', [[0, shade(c.c1, .35)], [.6, c.c1], [1, shade(c.c1, -.45)]], .35, .3, .8)) +
    scC(px, py, r, scU(u + 'p'), scOl(ink(c.c1), b.m * .01)) + `<g clip-path="${scU(u + 'c')}">${bands}</g>` + ring(1) +
    scC(b.X(.14), b.Y(.3), b.m * .06, '#d9dde3', scOl('#8e98a5', b.m * .008)) + scC(b.X(.125), b.Y(.29), b.m * .014, '#b5bcc6') + scC(b.X(.16), b.Y(.32), b.m * .01, '#b5bcc6') +
    scFinish(b, u, { dark: .25, light: 0 });
});
addBg('nebula', 'Nebula', 'Space', { colors: ['Glow 1', 'Glow 2'], def: { c1: '#ff2e88', c2: '#29e0ff' }, unlock: SC_LOCK.discover5 }, (c, b, u) => {
  const r = rng(5); let blobs = '';
  const spots = [[.1, .2, .5, c.c1], [.3, .05, .35, mix(c.c1, c.c2, .5)], [.92, .3, .45, c.c2], [.8, .85, .55, c.c1], [.15, .85, .45, c.c2], [.6, -.05, .35, c.c1]];
  spots.forEach(([fx, fy, k, col], i) => blobs += scGlow(u + 'n' + i, b.X(fx), b.Y(fy), b.m * k, col, .55 + r() * .25));
  return scSky(b, u + 's', [[0, '#120d24'], [1, '#0a0c12']]) + blobs + scStarfield(b, 23, 80, '#ffffff', { sparks: [[.15, .16, .05], [.85, .22, .04], [.88, .7, .03], [.12, .66, .03], [.5, .06, .025]] }) + scFinish(b, u, { dark: .25, light: 0 });
});

/* ---------- scenery ---------- */
const SC_MTN = {
  back: [[0, .5], [.12, .36], [.24, .46], [.38, .24], [.52, .42], [.66, .28], [.8, .44], [.9, .34], [1, .42]],
  mid: [[0, .62], [.12, .52], [.28, .64], [.44, .5], [.6, .66], [.78, .5], [.92, .6], [1, .56]],
  front: [[0, .8], [.18, .7], [.4, .82], [.62, .74], [.84, .84], [1, .72]],
};
function scMountains(c, b, u, night) {
  const sky0 = night ? shade(c.c1, -.3) : c.c1, sky1 = night ? mix(c.c1, c.c2, .35) : mix(c.c1, '#ffffff', .6), P = c.c2;
  const back = mix(P, sky1, night ? .35 : .5), mid = mix(P, sky1, night ? .12 : .2), front = shade(P, -.3);
  const sun = night ? scGlow(u + 'm', b.X(.78), b.Y(.16), b.m * .3, '#fff6d8', .5) + scC(b.X(.78), b.Y(.16), b.m * .085, '#fff6d8') + scC(b.X(.75), b.Y(.15), b.m * .018, '#e8dcc6') + scC(b.X(.8), b.Y(.19), b.m * .012, '#e8dcc6')
    : scGlow(u + 'm', b.X(.8), b.Y(.2), b.m * .38, '#fff6d8', .8) + scC(b.X(.8), b.Y(.2), b.m * .1, '#fff3c4');
  let caps = ''; for (const i of [1, 3, 5, 7]) caps += scCap(b, SC_MTN.back, i, night ? '#d9e3f5' : '#ffffff');
  return scSky(b, u + 's', [[0, sky0], [1, sky1]]) + (night ? scStarfield(b, 3, 45, '#ffffff', { maxY: .5, sparks: [[.14, .12, .035], [.55, .06, .02]] }) : '') + sun +
    scRange(b, SC_MTN.back, back) + caps + scRange(b, SC_MTN.mid, mid) + scRange(b, SC_MTN.front, front) + scFinish(b, u, { dark: .25, light: night ? 0 : .1 });
}
addBg('mountains', 'Mountains', 'Scenery', { colors: ['Sky', 'Peaks'], def: { c1: '#2a9df4', c2: '#2459d6' } }, (c, b, u) => scMountains(c, b, u, false));
addBg('alpine-night', 'Alpine night', 'Scenery', { colors: ['Sky', 'Peaks'], def: { c1: '#161a26', c2: '#7b5cff' } }, (c, b, u) => scMountains(c, b, u, true));
addBg('city-dusk', 'City at dusk', 'Scenery', { colors: ['Sky', 'Buildings'], def: { c1: '#ff7a2e', c2: '#2a3144' } }, (c, b, u) => {
  const r = rng(41); let back = '', front = '', win = '';
  for (let x = -.02; x < 1.02;) { const w = .07 + r() * .08, h = .24 + r() * .22; back += scR(b.X(x), b.Y(1 - h - .1), b.w * w + 1, b.h * (h + .12), mix(c.c2, c.c1, .35)); if (r() < .3) back += scR(b.X(x + w * .4), b.Y(1 - h - .14), b.w * w * .2, b.h * .05, mix(c.c2, c.c1, .35)); x += w; }
  for (let x = -.03; x < 1.03;) {
    const w = .1 + r() * .1, h = .16 + r() * .16, X0 = b.X(x), Y0 = b.Y(1 - h); front += scR(X0, Y0, b.w * w + 1, b.h * h + 2, c.c2);
    const cw = b.w * w / 4;
    for (let i = 0; i < 3; i++) for (let j = 0; Y0 + b.h * .03 + j * cw * 1.3 < b.y + b.h; j++) if (r() < .55) win += scR(X0 + cw * (.55 + i * 1.1), Y0 + b.h * .03 + j * cw * 1.3, cw * .55, cw * .7, r() < .8 ? '#ffd36b' : '#b8e6ff');
    x += w + .01;
  }
  return scSky(b, u + 's', [[0, mix(c.c1, '#2459d6', .75)], [.55, mix(c.c1, '#ff2e88', .4)], [1, mix(c.c1, '#ffe14d', .35)]]) +
    scGlow(u + 'g', b.X(.3), b.Y(.72), b.m * .55, '#ffe14d', .7) + scC(b.X(.3), b.Y(.7), b.m * .12, mix(c.c1, '#fff3c4', .6)) +
    scStarfield(b, 2, 18, '#ffffff', { maxY: .3, sparks: [[.85, .1, .025]], op: .6 }) + back + front + win + scFinish(b, u, { dark: .28, light: 0 });
});
addBg('ocean', 'Ocean waves', 'Scenery', { colors: ['Water', 'Sky'], def: { c1: '#2a9df4', c2: '#b8e6ff' } }, (c, b, u) => {
  let waves = '';
  [[.5, .018, 2.2, 0], [.6, .022, 2, .3], [.72, .026, 1.7, .6], [.86, .03, 1.5, .15]].forEach(([y, a, n, ph], i) => {
    const col = shade(c.c1, -.08 * i + .1), y0 = b.Y(y);
    waves += scWave(b, y0, b.h * a, n, ph, col) + scL(scWaveTop(b, y0, b.h * a, n, ph), '#ffffff', b.m * (.01 + i * .004), scOp(.75));
  });
  return scSky(b, u + 's', [[0, mix(c.c2, '#2a9df4', .25)], [1, mix(c.c2, '#ffffff', .5)]]) +
    scGlow(u + 'g', b.X(.8), b.Y(.18), b.m * .35, '#fff6d8', .9) + scC(b.X(.8), b.Y(.18), b.m * .09, '#fff3c4') +
    scCloud(u + 'c', b.X(.22), b.Y(.26), b.m * .12, '#ffffff', b.m * .007, mix(c.c2, '#2459d6', .35)) + waves + scFinish(b, u, { dark: .22, light: .08 });
});
addBg('forest', 'Forest', 'Scenery', { colors: ['Sky', 'Trees'], def: { c1: '#7fe0c9', c2: '#1f9d55' } }, (c, b, u) => {
  const sky1 = mix(c.c1, '#ffffff', .5); let back = '', mid = '', front = '';
  for (let i = 0; i < 9; i++) back += scPine(b.X(i / 8 + (i % 2) * .03), b.Y(.62), b.m * (.22 + (i % 3) * .04), mix(c.c2, sky1, .55), { flat: 1 });
  for (let i = 0; i < 6; i++) mid += scPine(b.X(i / 5 + .05), b.Y(.8), b.m * (.32 + (i % 2) * .06), mix(c.c2, sky1, .25), {});
  front = scPine(b.X(.06), b.Y(1.04), b.m * .62, shade(c.c2, -.08), { ow: b.m * .008 }) + scPine(b.X(.95), b.Y(1.06), b.m * .66, shade(c.c2, -.12), { ow: b.m * .008 });
  return scSky(b, u + 's', [[0, c.c1], [1, sky1]]) + scGlow(u + 'g', b.X(.72), b.Y(.2), b.m * .32, '#fff6d8', .8) + scC(b.X(.72), b.Y(.2), b.m * .075, '#fff3c4') +
    scWave(b, b.Y(.6), b.h * .02, 1, .2, mix(c.c2, sky1, .6)) + back + scWave(b, b.Y(.78), b.h * .02, 1.3, .5, mix(c.c2, sky1, .35)) + mid +
    scWave(b, b.Y(.92), b.h * .015, 1, 0, shade(c.c2, -.25)) + front + scFinish(b, u, { dark: .25, light: .08 });
});
addBg('desert', 'Desert', 'Scenery', { colors: ['Sky', 'Sand'], def: { c1: '#ffb020', c2: '#ff7a2e' } }, (c, b, u) => {
  const sand = mix(c.c2, '#ffd08a', .45), ow = b.m * .01, cac = '#3fb950';
  const cactus = (x, y, s) => limb(`M${f1(x)} ${f1(y)}V${f1(y - s)}`, cac, s * .3, { ow: ow * 2 }) +
    limb(`M${f1(x)} ${f1(y - s * .42)}H${f1(x - s * .3)}V${f1(y - s * .72)}`, cac, s * .2, { ow: ow * 2 }) + limb(`M${f1(x)} ${f1(y - s * .55)}H${f1(x + s * .28)}V${f1(y - s * .85)}`, cac, s * .2, { ow: ow * 2 }) +
    scL(`M${f1(x - s * .05)} ${f1(y - s * .15)}V${f1(y - s * .9)}`, shade(cac, .3), s * .05, scOp(.8));
  const cac1 = (x, y, s) => cactus(x, y, s) + scP(scStar(x, y - s * 1.08, s * .11, s * .055), '#ff8fc4', scOl(ink('#ff8fc4'), ow * .8));
  return scSky(b, u + 's', [[0, mix(c.c1, '#ff7a2e', .3)], [1, mix(c.c1, '#fff3c4', .6)]]) +
    scGlow(u + 'g', b.X(.24), b.Y(.24), b.m * .45, '#fff6d8', .9) + scC(b.X(.24), b.Y(.24), b.m * .12, '#fff6d8') +
    scP(scPoly([[b.X(.55), b.Y(.62)], [b.X(.6), b.Y(.44)], [b.X(.8), b.Y(.44)], [b.X(.84), b.Y(.62)]]), mix(c.c2, c.c1, .5), scOp(.9)) +
    scP(scPoly([[b.X(.82), b.Y(.62)], [b.X(.86), b.Y(.5)], [b.X(.96), b.Y(.5)], [b.X(1), b.Y(.62)]]), mix(c.c2, c.c1, .6), scOp(.9)) +
    scWave(b, b.Y(.62), b.h * .03, 1.2, .1, shade(sand, .12)) + scWave(b, b.Y(.76), b.h * .04, .9, .55, sand) + scWave(b, b.Y(.9), b.h * .035, 1.1, .2, shade(sand, -.1)) +
    cac1(b.X(.12), b.Y(.94), b.m * .34) + cac1(b.X(.9), b.Y(.97), b.m * .2) + scFinish(b, u, { dark: .25, light: .06 });
});

/* ---------- sky ---------- */
function scSkyClouds(c, b, u, top, bot, cloud) {
  const ow = b.m * .008, ln = shade(mix(top, bot, .5), -.3);
  return scSky(b, u + 's', [[0, top], [1, bot]]) +
    scCloud(u + 'a', b.X(.2), b.Y(.24), b.m * .11, cloud, ow, ln) + scCloud(u + 'b', b.X(.84), b.Y(.3), b.m * .12, cloud, ow, ln) +
    scCloud(u + 'c', b.X(.14), b.Y(.86), b.m * .2, cloud, ow, ln) + scCloud(u + 'd', b.X(.88), b.Y(.88), b.m * .22, cloud, ow, ln) + scFinish(b, u, { dark: .18, light: .1 });
}
addBg('clouds', 'Cartoon clouds', 'Sky', { colors: ['Sky', 'Clouds'], def: { c1: '#2a9df4', c2: '#f4f5f7' } }, (c, b, u) => scSkyClouds(c, b, u, c.c1, mix(c.c1, '#ffffff', .55), c.c2));
addBg('dream-sky', 'Dreamy sky', 'Sky', { colors: ['Top', 'Bottom'], def: { c1: '#ffc1d9', c2: '#b8e6ff' } }, (c, b, u) => scSkyClouds(c, b, u, c.c1, c.c2, '#ffffff'));
addBg('storm', 'Thunderstorm', 'Sky', { colors: ['Sky', 'Bolts'], def: { c1: '#2a3144', c2: '#ffe14d' } }, (c, b, u) => {
  const ow = b.m * .01, bolt = (x, y, w, h, i) => scGlow(u + 'g' + i, x + w * .5, y + h * .5, h * .7, c.c2, .45) + scP(scBolt(x, y, w, h), c.c2, scOl(ink(c.c2), ow));
  let rain = ''; const r = rng(9); for (let i = 0; i < 22; i++) { const x = b.X(r()), y = b.Y(.3 + r() * .7); rain += `M${f1(x)} ${f1(y)}l${f1(-b.m * .02)} ${f1(b.m * .05)}`; }
  const cloud = mix(c.c1, '#b8c2d6', .45);
  return scSky(b, u + 's', [[0, shade(c.c1, -.35)], [1, mix(c.c1, '#7b5cff', .3)]]) + scL(rain, '#b8e6ff', b.m * .006, scOp(.35)) +
    bolt(b.X(.06), b.Y(.24), b.m * .18, b.m * .4, 1) + bolt(b.X(.78), b.Y(.3), b.m * .17, b.m * .36, 2) +
    scCloud(u + 'a', b.X(.16), b.Y(.17), b.m * .15, cloud, ow * .8) + scCloud(u + 'b', b.X(.86), b.Y(.2), b.m * .15, shade(cloud, -.05), ow * .8) + scFinish(b, u, { dark: .3, light: 0 });
});
addBg('zap-burst', 'Zap burst', 'Sky', { colors: ['Burst', 'Bolts'], def: { c1: '#7b5cff', c2: '#ffe14d' }, unlock: SC_LOCK.weekly }, (c, b, u) => {
  let rays = ''; const n = 18, R = Math.hypot(b.w, b.h);
  for (let i = 0; i < n; i += 2) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2; rays += scPoly([[b.cx, b.cy], [b.cx + R * Math.cos(a0), b.cy + R * Math.sin(a0)], [b.cx + R * Math.cos(a1), b.cy + R * Math.sin(a1)]]); }
  const ow = b.m * .012, bolt = (x, y, w, h, rot) => scT(scP(scBolt(x, y, w, h), c.c2, scOl(ink(c.c2), ow)), scRot(rot, x + w / 2, y + h / 2));
  let dots = ''; for (let i = 0; i < 5; i++) for (let j = 0; j < 4 - i; j++) dots += scDot(b.X(.96 - i * .05), b.Y(.04 + j * .05), b.m * (.012 - i * .0015));
  return scFill(b, c.c1) + scP(rays, shade(c.c1, .14)) + scGlow(u + 'g', b.cx, b.cy, b.m * .55, shade(c.c1, .45), .8) + scP(dots, shade(c.c1, -.3), scOp(.6)) +
    bolt(b.X(.02), b.Y(.04), b.m * .2, b.m * .36, -12) + bolt(b.X(.8), b.Y(.62), b.m * .2, b.m * .36, 14) +
    scP(scSpark(b.X(.85), b.Y(.2), b.m * .05) + scSpark(b.X(.12), b.Y(.78), b.m * .045), '#ffffff') + scFinish(b, u, { dark: .28, light: .05 });
});

/* ---------- pixel ---------- */
addBg('pixel-hills', 'Pixel hills', 'Pixel', { colors: ['Sky', 'Hills'], def: { c1: '#29e0ff', c2: '#4cd964' } }, (c, b, u) => {
  const px = b.m / 18, cols = Math.ceil(b.w / px) + 1;
  const hill = (base, amp, f, ph) => { let d = '', top = ''; for (let i = 0; i < cols; i++) { const y = b.y + Math.round((base + amp * Math.sin(i * f + ph)) * b.h / px) * px; d += `M${f1(b.x + i * px)} ${f1(y)}h${f1(px * 1.04)}V${f1(b.y + b.h + 1)}h${f1(-px * 1.04)}Z`; top += scCell(b.x + i * px, y, px); } return [d, top]; };
  const [h1, t1] = hill(.62, .07, .35, 1), [h2, t2] = hill(.76, .06, .28, 3.5);
  const cloud = ['..xxx...', '.xxxxxx.', 'xxxxxxxx'];
  let bands = ''; for (let i = 0; i < 4; i++) bands += scR(b.x, b.Y(.36 + i * .07), b.w, b.h * .07 + 1, mix(c.c1, '#ffffff', .12 + i * .1));
  return scFill(b, c.c1) + bands + scP(scPixDisc(b, b.X(.78), b.Y(.2), b.m * .1, px), '#ffe14d') +
    scP(scPixArt(b.X(.1), b.Y(.2), px, cloud) + scPixArt(b.X(.62), b.Y(.36), px * .8, cloud), '#ffffff') +
    scP(h1, mix(c.c2, c.c1, .35)) + scP(t1, mix(shade(c.c2, .3), c.c1, .35)) + scP(h2, c.c2) + scP(t2, shade(c.c2, .35)) +
    scP(scPixArt(b.X(.06), b.Y(.9), px, ['x.x.....', '........', '....x.x.']), shade(c.c2, -.25));
});
addBg('pixel-night', 'Pixel night', 'Pixel', { colors: ['Sky', 'Stars'], def: { c1: '#161a26', c2: '#ffe14d' } }, (c, b, u) => {
  const px = b.m / 20, r = rng(17); let st = '', small = '';
  for (const [fx, fy] of [[.1, .12], [.86, .44], [.2, .62], [.62, .08], [.92, .86], [.08, .86]]) st += scPixArt(b.X(fx) - px * 1.5, b.Y(fy) - px * 1.5, px, ['.x.', 'xxx', '.x.']);
  for (let i = 0; i < 26; i++) small += scCell(b.X(r()), b.Y(r()), px * .6);
  let bands = ''; for (let i = 0; i < 5; i++) bands += scR(b.x, b.Y(.6 + i * .08), b.w, b.h * .08 + 1, mix(c.c1, '#2459d6', .08 + i * .07));
  return scFill(b, c.c1) + bands + scP(small, c.c2, scOp(.6)) + scP(st, c.c2) +
    scP(scPixDisc(b, b.X(.76), b.Y(.22), b.m * .11, px, [b.X(.71), b.Y(.18), b.m * .085]), '#fff6d8');
});
addBg('checker', 'Checker', 'Pixel', { colors: ['Tile A', 'Tile B'], def: { c1: '#2a3144', c2: '#161a26' } }, (c, b, u) => {
  const s = b.m / 7;
  return scDefs(`<pattern id="${u}p" width="${f1(2 * s)}" height="${f1(2 * s)}" patternUnits="userSpaceOnUse" x="${f1(b.cx - s)}" y="${f1(b.cy - s)}"><rect width="${f1(2 * s)}" height="${f1(2 * s)}" fill="${c.c1}"/><rect width="${f1(s)}" height="${f1(s)}" fill="${c.c2}"/><rect x="${f1(s)}" y="${f1(s)}" width="${f1(s)}" height="${f1(s)}" fill="${c.c2}"/></pattern>`) +
    scFill(b, scU(u + 'p')) + scGlow(u + 'g', b.cx, b.Y(.45), b.m * .6, '#ffffff', .12) + scFinish(b, u, { dark: .4, light: .08 });
});

/* ---------- gaming ---------- */
addBg('arcade', 'Arcade horizon', 'Gaming', { colors: ['Sky', 'Grid'], def: { c1: '#a63cf0', c2: '#29e0ff' }, unlock: SC_LOCK.play10 }, (c, b, u) => {
  const hy = b.Y(.64), R = b.m * .34, bot = b.y + b.h;
  let bars = ''; for (let i = 0; i < 6; i++) { const y = hy - R * (.62 - i * .11); bars += scR(b.cx - R, y, 2 * R, R * (.025 + i * .016), '#000'); }
  let grid = ''; for (let i = 1; i <= 7; i++) { const y = hy + (bot - hy) * Math.pow(i / 7, 1.8); grid += `M${f1(b.x)} ${f1(y)}H${f1(b.x + b.w)}`; }
  for (let j = -9; j <= 9; j++) grid += `M${f1(b.cx + j * b.w * .04)} ${f1(hy)}L${f1(b.cx + j * b.w * .26)} ${f1(bot)}`;
  return scSky(b, u + 's', [[0, shade(c.c1, -.8)], [.65, shade(c.c1, -.25)], [1, mix(c.c1, '#ff2e88', .45)]]) + scStarfield(b, 4, 30, '#ffffff', { maxY: .5, sparks: [[.12, .12, .03], [.88, .16, .025]], op: .6 }) +
    scDefs(scLin(u + 'sun', [[0, '#ffe14d'], [1, '#ff2e88']]) + `<mask id="${u}m" maskUnits="userSpaceOnUse" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}">${scC(b.cx, hy, R, '#fff')}${bars}</mask>`) +
    scGlow(u + 'sg', b.cx, hy, R * 1.7, '#ff2e88', .5) + scC(b.cx, hy, R, scU(u + 'sun'), ` mask="${scU(u + 'm')}"`) +
    scP(scPoly([[b.X(-.05), hy], [b.X(.12), b.Y(.5)], [b.X(.26), hy]]), '#120d24', scOl(c.c2, b.m * .006)) + scP(scPoly([[b.X(.74), hy], [b.X(.9), b.Y(.52)], [b.X(1.05), hy]]), '#120d24', scOl(c.c2, b.m * .006)) +
    scDefs(scLin(u + 'f', [[0, '#120d24'], [1, shade(c.c1, -.55)]])) + scR(b.x, hy, b.w, bot - hy, scU(u + 'f')) +
    scL(grid, c.c2, b.m * .018, scOp(.25)) + scL(grid, mix(c.c2, '#ffffff', .4), b.m * .006) + scL(`M${f1(b.x)} ${f1(hy)}H${f1(b.x + b.w)}`, mix(c.c2, '#ffffff', .5), b.m * .01) + scFinish(b, u, { dark: .3, light: 0 });
});
addBg('controllers', 'Controller pattern', 'Gaming', { colors: ['Base', 'Icons'], def: { c1: '#2459d6', c2: '#b8e6ff' } }, (c, b, u) => {
  const k = b.m * .34 / 48, pad = 'M12 13h16c4 0 6.6 2.6 7.6 6.6l1.5 6.6c.6 2.8-2.3 4.7-4.4 2.8L28.5 25h-17l-4.2 4c-2.1 1.9-5 0-4.4-2.8l1.5-6.6C5.4 15.6 8 13 12 13Z';
  const tile = `<path d="${pad}" fill="${c.c2}"/><path d="M10.5 17.5h2v-2h2v2h2v2h-2v2h-2v-2h-2Z" fill="${c.c1}"/><circle cx="27" cy="17.6" r="1.5" fill="${c.c1}"/><circle cx="30.5" cy="20.6" r="1.5" fill="${c.c1}"/>` +
    `<path d="M37 36h3v-3h2.4v3h3v2.4h-3v3H40v-3h-3Z" fill="${c.c2}"/><circle cx="12" cy="40" r="3.2" fill="none" stroke="${c.c2}" stroke-width="1.8"/><circle cx="40" cy="8" r="1.6" fill="${c.c2}"/>`;
  return scDefs(scLin(u + 'g', [[0, shade(c.c1, .15)], [1, shade(c.c1, -.25)]], 0, 0, 1, 1) + `<pattern id="${u}p" width="48" height="48" patternUnits="userSpaceOnUse" patternTransform="translate(${f1(b.x)} ${f1(b.y)}) rotate(-14) scale(${k.toFixed(4)})">${tile}</pattern>`) +
    scFill(b, scU(u + 'g')) + scFill(b, scU(u + 'p'), scOp(.3)) + scGlow(u + 'c', b.cx, b.Y(.45), b.m * .5, shade(c.c1, .1), .7) + scFinish(b, u, { dark: .3, light: .1 });
});
addBg('level-select', 'Level select', 'Gaming', { colors: ['Base', 'Tiles'], def: { c1: '#2459d6', c2: '#ffb020' }, unlock: SC_LOCK.play25 }, (c, b, u) => {
  const n = 4, cell = b.w / n, ts = cell * .78, rows = Math.ceil(b.h / cell), r = rng(3), ow = b.m * .008; let s = '';
  const tile = mix(c.c1, '#ffffff', .18);
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const x = b.x + i * cell + (cell - ts) / 2, y = b.y + j * cell + (cell - ts) / 2, cx = x + ts / 2, cy = y + ts / 2, st = (i + j * 3) % 5;
    s += `<rect x="${f1(x)}" y="${f1(y + ts * .06)}" width="${f1(ts)}" height="${f1(ts)}" rx="${f1(ts * .22)}" fill="${shade(c.c1, -.35)}"/>`;
    s += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(ts)}" height="${f1(ts)}" rx="${f1(ts * .22)}" fill="${st === 4 ? shade(c.c1, -.1) : tile}"${scOl(shade(c.c1, -.4), ow)}/>`;
    if (st < 3) { s += scP(scStar(cx, cy - ts * .04, ts * .28), c.c2, scOl(ink(c.c2), ow)); for (let k = -1; k <= 1; k++) s += scP(scStar(cx + k * ts * .2, cy + ts * .32, ts * .07), k <= st - 2 + 1 ? c.c2 : shade(c.c1, -.2)); }
    else if (st === 3) s += scC(cx, cy, ts * .22, 'none', scOl(c.c2, ts * .07)) + scC(cx, cy, ts * .07, c.c2);
    else s += `<rect x="${f1(cx - ts * .17)}" y="${f1(cy - ts * .04)}" width="${f1(ts * .34)}" height="${f1(ts * .26)}" rx="${f1(ts * .05)}" fill="${shade(c.c1, .35)}"/>` + scL(`M${f1(cx - ts * .1)} ${f1(cy - ts * .04)}V${f1(cy - ts * .13)}a${f1(ts * .1)} ${f1(ts * .1)} 0 0 1 ${f1(ts * .2)} 0V${f1(cy - ts * .04)}`, shade(c.c1, .35), ts * .05);
  }
  return scSky(b, u + 's', [[0, shade(c.c1, -.25)], [1, shade(c.c1, -.5)]]) + s + scGlow(u + 'g', b.cx, b.Y(.45), b.m * .48, shade(c.c1, -.45), .75) + scFinish(b, u, { dark: .3, light: .05 });
});

/* ---------- neon ---------- */
addBg('neon-grid', 'Neon grid', 'Neon', { colors: ['Grid', 'Haze'], def: { c1: '#ff2e88', c2: '#7b5cff' } }, (c, b, u) => {
  const s = b.m / 6; let d = '';
  for (let k = -Math.ceil(b.w / 2 / s); k <= Math.ceil(b.w / 2 / s); k++) d += `M${f1(b.cx + k * s)} ${f1(b.y)}V${f1(b.y + b.h)}`;
  for (let k = -Math.ceil(b.h / 2 / s); k <= Math.ceil(b.h / 2 / s); k++) d += `M${f1(b.x)} ${f1(b.cy + k * s)}H${f1(b.x + b.w)}`;
  return scFill(b, '#0a0c12') + scGlow(u + 'h', b.cx, b.Y(1), b.m * .9, c.c2, .55) + scGlow(u + 'h2', b.X(.1), b.Y(.05), b.m * .5, c.c2, .35) +
    scL(d, c.c1, s * .16, scOp(.14)) + scL(d, c.c1, s * .07, scOp(.35)) + scL(d, mix(c.c1, '#ffffff', .45), s * .022) +
    scDefs(scRad(u + 'd', [[0, '#0a0c12', .88], [.6, '#0a0c12', .5], [1, '#0a0c12', 0]])) + scC(b.cx, b.Y(.46), b.m * .5, scU(u + 'd')) + scFinish(b, u, { dark: .25, light: 0 });
});
addBg('neon-rings', 'Neon rings', 'Neon', { colors: ['Glow 1', 'Glow 2'], def: { c1: '#29e0ff', c2: '#ff2e88' }, unlock: SC_LOCK.ach5 }, (c, b, u) => {
  let s = '';
  [[.36, c.c1, ''], [.48, c.c2, ' stroke-dasharray="' + f1(b.m * .18) + ' ' + f1(b.m * .07) + '"'], [.6, c.c1, ''], [.74, c.c2, ' stroke-dasharray="' + f1(b.m * .04) + ' ' + f1(b.m * .05) + '"'], [.9, c.c1, '']].forEach(([k, col, da]) => {
    const r = b.m * k;
    s += scC(b.cx, b.cy, r, 'none', scOl(col, b.m * .04) + scOp(.14) + da) + scC(b.cx, b.cy, r, 'none', scOl(col, b.m * .016) + scOp(.45) + da) + scC(b.cx, b.cy, r, 'none', scOl(mix(col, '#ffffff', .5), b.m * .006) + da);
  });
  return scFill(b, '#0a0c12') + scGlow(u + 'g', b.cx, b.cy, b.m * .8, mix(c.c1, c.c2, .5), .3) + s + scFinish(b, u, { dark: .3, light: 0 });
});

/* ---------- abstract ---------- */
addBg('triangles', 'Triangles', 'Abstract', { colors: ['Main', 'Accent'], def: { c1: '#2459d6', c2: '#29e0ff' } }, (c, b, u) => {
  const nx = 5, ny = Math.max(5, Math.round(nx * b.h / b.w)), r = rng(13), P = [];
  for (let j = 0; j <= ny; j++) { P[j] = []; for (let i = 0; i <= nx; i++) { const jx = i > 0 && i < nx ? (r() - .5) * .6 : 0, jy = j > 0 && j < ny ? (r() - .5) * .6 : 0; P[j][i] = [b.x + (i + jx) * b.w / nx, b.y + (j + jy) * b.h / ny]; } }
  let s = '';
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = P[j][i], bb = P[j][i + 1], cc = P[j + 1][i + 1], d = P[j + 1][i], t = (i + j) / (nx + ny);
    for (const tri of ((i + j) % 2 ? [[a, bb, cc], [a, cc, d]] : [[a, bb, d], [bb, cc, d]])) { const col = shade(mix(c.c1, c.c2, clamp(t + (r() - .5) * .2, 0, 1)), (r() - .5) * .16); s += scP(scPoly(tri), col, scOl(col, b.m * .003)); }
  }
  return s + scFinish(b, u, { dark: .22, light: .1 });
});
addBg('bubbles', 'Bubbles', 'Abstract', { colors: ['Main', 'Bubbles'], def: { c1: '#a63cf0', c2: '#ff2e88' } }, (c, b, u) => {
  const r = rng(29); let s = '';
  for (let i = 0; i < 40 && s.length < 9000; i++) {
    const x = b.X(r()), y = b.Y(r()), rad = b.m * (.04 + r() * .13);
    if (Math.hypot((x - b.cx) / b.m, (y - b.Y(.45)) / b.m) < .28 + rad / b.m) continue;
    s += r() < .65 ? scC(x, y, rad, c.c2, scOp(f1(.2 + r() * .35))) + scL(`M${f1(x - rad * .55)} ${f1(y - rad * .2)}A${f1(rad * .6)} ${f1(rad * .6)} 0 0 1 ${f1(x - rad * .1)} ${f1(y - rad * .6)}`, '#ffffff', rad * .12, scOp(.5))
      : scC(x, y, rad, 'none', scOl(c.c2, b.m * .012) + scOp(.6));
  }
  return scSky(b, u + 's', [[0, shade(c.c1, .12)], [1, shade(c.c1, -.28)]]) + s + scFinish(b, u, { dark: .22, light: .08 });
});
addBg('waves', 'Waves', 'Abstract', { colors: ['Top', 'Bottom'], def: { c1: '#29e0ff', c2: '#2459d6' } }, (c, b, u) => {
  let s = ''; for (let i = 0; i < 5; i++) { const t = i / 4, y0 = b.Y(.46 + i * .12); s += scWave(b, y0, b.h * .035, 1.1, i * .23, mix(c.c1, c.c2, t)) + scL(scWaveTop(b, y0, b.h * .035, 1.1, i * .23), '#ffffff', b.m * .008, scOp(.3)); }
  return scSky(b, u + 's', [[0, mix(c.c1, '#ffffff', .4)], [1, c.c1]]) + s + scFinish(b, u, { dark: .2, light: .08 });
});
addBg('confetti', 'Confetti', 'Abstract', { colors: ['Base', 'Accent'], def: { c1: '#161a26', c2: '#ffb020' } }, (c, b, u) => {
  const r = rng(77), cols = ['#c6ff3d', '#ff2e88', '#29e0ff', c.c2, '#7b5cff', '#ffffff']; let s = '';
  for (let i = 0; i < 70; i++) {
    const x = b.X(r()), y = b.Y(r()), col = cols[i % cols.length], k = b.m * (.035 + r() * .03), rot = r() * 180;
    if (Math.hypot((x - b.cx) / b.m, (y - b.Y(.45)) / b.m) < .27) continue;
    const kind = i % 3;
    s += kind === 0 ? scT(scR(x - k * .5, y - k * .2, k, k * .4, col), scRot(rot, x, y)) : kind === 1 ? scC(x, y, k * .3, col)
      : scT(scL(`M${f1(x - k * .6)} ${f1(y)}q${f1(k * .3)} ${f1(-k * .4)} ${f1(k * .6)} 0t${f1(k * .6)} 0`, col, k * .18), scRot(rot, x, y));
  }
  return scSky(b, u + 's', [[0, shade(c.c1, .1)], [1, shade(c.c1, -.2)]]) + scGlow(u + 'g', b.cx, b.Y(.45), b.m * .55, mix(c.c1, c.c2, .25), .6) + s + scFinish(b, u, { dark: .25, light: .06 });
});

/* ---------- Pulseform originals ---------- */
addBg('pf-pulse', 'Pulse line', 'Pulseform', { colors: ['Base', 'Pulse'], def: { c1: '#0a0c12', c2: '#c6ff3d' } }, (c, b, u) => {
  const y = b.cy, P = (fx, fy) => [b.X(fx), y + fy * b.m];
  const pts = [P(-.02, 0), P(.1, 0), P(.13, -.03), P(.16, 0), P(.19, 0), P(.22, -.2), P(.26, .16), P(.29, -.06), P(.31, 0), P(.69, 0), P(.72, -.05), P(.74, 0), P(.76, 0), P(.79, -.22), P(.83, .14), P(.86, -.04), P(.88, 0), P(1.02, 0)];
  const d = scLine(pts); let grid = '';
  for (let i = 1; i < 8; i++) grid += `M${f1(b.X(i / 8))} ${f1(b.y)}V${f1(b.y + b.h)}M${f1(b.x)} ${f1(b.Y(i / 8))}H${f1(b.x + b.w)}`;
  return scSky(b, u + 's', [[0, shade(c.c1, .08)], [1, mix(c.c1, '#161a26', .6)]]) + scL(grid, c.c2, b.m * .003, scOp(.12)) +
    scGlow(u + 'g', b.X(.24), y, b.m * .3, c.c2, .25) + scGlow(u + 'g2', b.X(.8), y, b.m * .3, c.c2, .25) +
    scL(d, c.c2, b.m * .05, scOp(.15)) + scL(d, c.c2, b.m * .024, scOp(.4)) + scL(d, mix(c.c2, '#ffffff', .35), b.m * .011) +
    scC(b.X(.88), y, b.m * .02, mix(c.c2, '#ffffff', .5)) + scFinish(b, u, { dark: .3, light: 0 });
});
addBg('pf-brand', 'Pulseform gradient', 'Pulseform', { colors: [] }, (c, b, u) =>
  scDefs(scLin(u + 'g', [[0, '#c6ff3d'], [.48, '#29e0ff'], [1, '#ff2e88']], 0, 0, 1, 1)) + scFill(b, scU(u + 'g')) +
  scGlow(u + 'a', b.X(.85), b.Y(.15), b.m * .5, '#7b5cff', .35) + scGlow(u + 'b', b.X(.15), b.Y(.85), b.m * .45, '#ffffff', .2) + scFinish(b, u, { dark: .28, light: .1 }));
addBg('pf-marks', 'Pulseform marks', 'Pulseform', { colors: ['Base'], def: { c1: '#161a26' }, unlock: SC_LOCK.level10 }, (c, b, u) => {
  const T = b.m * .22, k = T / 60;
  const tile = scMark(6, 6, 20, { fill: '#c6ff3d', glyph: c.c1 }) + scMark(36, 36, 20, { fill: '#c6ff3d', glyph: c.c1 });
  return scSky(b, u + 's', [[0, shade(c.c1, .1)], [1, shade(c.c1, -.25)]]) +
    scDefs(`<pattern id="${u}p" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="translate(${f1(b.x)} ${f1(b.y)}) scale(${k.toFixed(4)})">${tile}</pattern>`) +
    scFill(b, scU(u + 'p'), scOp(.22)) + scGlow(u + 'g', b.X(.83), b.Y(.7), b.m * .4, '#c6ff3d', .35) + scGlow(u + 'g2', b.X(.08), b.Y(.08), b.m * .35, '#ff2e88', .3) +
    scMark(b.X(.76), b.Y(.62), b.m * .14, { ol: '#0a0c12', olw: 1.2 }) + scMark(b.X(.13), b.Y(.13), b.m * .1, { ol: '#0a0c12', olw: 1.4 }) + scFinish(b, u, { dark: .25, light: .05 });
});

/* ---------- seasonal ---------- */
addBg('snowfall', 'Snowfall', 'Seasonal', { colors: ['Sky', 'Snow'], def: { c1: '#2459d6', c2: '#f4f5f7' }, season: 'christmas' }, (c, b, u) => {
  let fl = ''; const r = rng(31);
  for (const [fx, fy, k, rot] of [[.12, .14, .07, 0], [.86, .12, .06, 15], [.93, .46, .045, 8], [.07, .5, .05, 20], [.27, .3, .028, 10], [.74, .32, .032, 0], [.5, .07, .03, 25], [.15, .76, .04, 5], [.88, .76, .045, 12]])
    fl += scFlake(b.X(fx), b.Y(fy), b.m * k, c.c2, b.m * k * .18, rot);
  let dots = ''; for (let i = 0; i < 40; i++) dots += scDot(b.X(r()), b.Y(r() * .9), b.m * (.004 + r() * .007));
  return scSky(b, u + 's', [[0, shade(c.c1, -.4)], [1, mix(c.c1, '#b8e6ff', .4)]]) + scP(dots, c.c2, scOp(.75)) + fl +
    scWave(b, b.Y(.88), b.h * .03, 1.2, .1, mix(c.c2, '#b8e6ff', .4)) + scWave(b, b.Y(.93), b.h * .025, .9, .6, c.c2) + scFinish(b, u, { dark: .25, light: .05 });
});
addBg('winter-cabin', 'Winter cabin', 'Seasonal', { colors: ['Sky'], def: { c1: '#2459d6' }, season: 'christmas' }, (c, b, u) => {
  const ow = b.m * .008, x0 = b.X(.7), y0 = b.Y(.7), cw = b.m * .26, ch = b.m * .16, wood = '#8a5a34', snow = '#f4f5f7';
  const cabin = scR(x0 + cw * .66, y0 - ch * 1.05, cw * .12, ch * .5, '#6b4a30', scOl(ink('#6b4a30'), ow)) +
    scR(x0, y0, cw, ch, wood, scOl(ink(wood), ow)) + scL(`M${f1(x0)} ${f1(y0 + ch * .33)}H${f1(x0 + cw)}M${f1(x0)} ${f1(y0 + ch * .66)}H${f1(x0 + cw)}`, shade(wood, -.3), ow * .7) +
    scP(scPoly([[x0 - cw * .1, y0 + ch * .02], [x0 + cw * .5, y0 - ch * .62], [x0 + cw * 1.1, y0 + ch * .02]]), '#5a3f2a', scOl(ink('#5a3f2a'), ow)) +
    scP(`M${f1(x0 - cw * .12)} ${f1(y0 + ch * .04)}L${f1(x0 + cw * .5)} ${f1(y0 - ch * .66)}L${f1(x0 + cw * 1.12)} ${f1(y0 + ch * .04)}Q${f1(x0 + cw * .9)} ${f1(y0 - ch * .05)} ${f1(x0 + cw * .8)} ${f1(y0 - ch * .18)}Q${f1(x0 + cw * .5)} ${f1(y0 - ch * .3)} ${f1(x0 + cw * .2)} ${f1(y0 - ch * .18)}Q${f1(x0 + cw * .1)} ${f1(y0 - ch * .05)} ${f1(x0 - cw * .12)} ${f1(y0 + ch * .04)}Z`, snow, scOl('#b8c8de', ow)) +
    scGlow(u + 'w', x0 + cw * .3, y0 + ch * .45, cw * .45, '#ffc53d', .55) + scR(x0 + cw * .15, y0 + ch * .25, cw * .28, ch * .38, '#ffd36b', scOl(ink(wood), ow)) +
    scL(`M${f1(x0 + cw * .29)} ${f1(y0 + ch * .25)}V${f1(y0 + ch * .63)}M${f1(x0 + cw * .15)} ${f1(y0 + ch * .44)}H${f1(x0 + cw * .43)}`, ink(wood), ow * .8) +
    scR(x0 + cw * .6, y0 + ch * .35, cw * .2, ch * .65, '#5a3f2a', scOl(ink(wood), ow)) +
    scC(x0 + cw * .74, y0 - ch * 1.25, cw * .07, '#ffffff', scOp(.5)) + scC(x0 + cw * .8, y0 - ch * 1.55, cw * .09, '#ffffff', scOp(.38)) + scC(x0 + cw * .74, y0 - ch * 1.9, cw * .11, '#ffffff', scOp(.25));
  return scSky(b, u + 's', [[0, shade(c.c1, -.7)], [1, shade(c.c1, -.15)]]) + scStarfield(b, 8, 40, '#ffffff', { maxY: .6, sparks: [[.5, .07, .025], [.9, .1, .03]] }) +
    scGlow(u + 'm', b.X(.15), b.Y(.15), b.m * .25, '#fff6d8', .5) + scC(b.X(.15), b.Y(.15), b.m * .07, '#fff6d8') +
    scWave(b, b.Y(.66), b.h * .04, .8, .3, '#c9d9ef') + scPine(b.X(.08), b.Y(.88), b.m * .4, '#1f6b46', { snow, ow }) + scPine(b.X(.22), b.Y(.86), b.m * .28, '#1f6b46', { snow, ow }) +
    cabin + scWave(b, b.Y(.86), b.h * .02, 1, .1, snow) + scFinish(b, u, { dark: .25, light: 0 });
});
addBg('pumpkin-patch', 'Pumpkin patch', 'Seasonal', { colors: ['Sky', 'Pumpkins'], def: { c1: '#7b5cff', c2: '#ff7a2e' }, season: 'halloween' }, (c, b, u) => {
  const ow = b.m * .009; let ff = ''; const r = rng(66);
  for (let i = 0; i < 9; i++) { const x = b.X(r()), y = b.Y(.35 + r() * .45); if (Math.abs(x - b.cx) < b.m * .25) continue; ff += scGlow(u + 'f' + i, x, y, b.m * .03, '#ffe14d', .8) + scC(x, y, b.m * .006, '#fff6a8'); }
  return scSky(b, u + 's', [[0, shade(c.c1, -.6)], [.7, shade(c.c1, -.1)], [1, mix(c.c1, '#ff7a2e', .45)]]) + scStarfield(b, 12, 26, '#ffffff', { maxY: .5, sparks: [[.1, .1, .03]], op: .6 }) +
    scGlow(u + 'm', b.X(.8), b.Y(.2), b.m * .38, '#ffe9a8', .55) + scC(b.X(.8), b.Y(.2), b.m * .13, '#ffe9a8') + scC(b.X(.76), b.Y(.17), b.m * .025, '#f2d27e') + scC(b.X(.84), b.Y(.25), b.m * .018, '#f2d27e') +
    scWave(b, b.Y(.74), b.h * .04, .7, .2, shade(c.c1, -.45)) + scWave(b, b.Y(.86), b.h * .03, 1, .6, shade(c.c1, -.62)) + ff +
    scPumpkin(b.X(.15), b.Y(.88), b.m * .12, c.c2, ow) + scPumpkin(b.X(.32), b.Y(.97), b.m * .08, mix(c.c2, '#ffb020', .3), ow) +
    scPumpkin(b.X(.86), b.Y(.87), b.m * .13, c.c2, ow) + scPumpkin(b.X(.68), b.Y(.98), b.m * .07, mix(c.c2, '#ffb020', .3), ow) + scFinish(b, u, { dark: .28, light: 0 });
});
addBg('beach', 'Tropical beach', 'Seasonal', { colors: ['Sky', 'Sea'], def: { c1: '#29e0ff', c2: '#2a9df4' }, season: 'summer' }, (c, b, u) => {
  const ow = b.m * .008, sand = '#f6d79a', tx = b.X(.14), ty = b.Y(.3);
  const trunk = limb(`M${f1(b.X(.04))} ${f1(b.y + b.h + 4)}Q${f1(b.X(.2))} ${f1(b.Y(.65))} ${f1(tx)} ${f1(ty)}`, '#a8703f', b.m * .05, { ow: ow * 2 });
  let rings = ''; for (let i = 1; i < 7; i++) { const t = i / 7, x = (1 - t) * (1 - t) * b.X(.04) + 2 * (1 - t) * t * b.X(.2) + t * t * tx, y = (1 - t) * (1 - t) * (b.y + b.h) + 2 * (1 - t) * t * b.Y(.65) + t * t * ty; rings += `M${f1(x - b.m * .022)} ${f1(y)}h${f1(b.m * .044)}`; }
  let fronds = '';
  for (const a of [-160, -120, -60, -20, 30, 150]) {
    const L = b.m * .24, w = b.m * .06;
    fronds += scT(`<path d="M0 0Q${f1(L * .5)} ${f1(-w * 1.6)} ${f1(L)} ${f1(w * .7)}Q${f1(L * .45)} ${f1(w * .1)} 0 0Z" fill="#3fb950"${scOl(ink('#3fb950'), ow)}/><path d="M0 0Q${f1(L * .5)} ${f1(-w * .8)} ${f1(L * .92)} ${f1(w * .55)}" fill="none" stroke="#2a8f3a" stroke-width="${f1(ow * .8)}"/>`, `translate(${f1(tx)} ${f1(ty)}) rotate(${a}) ${Math.abs(a) > 90 ? 'scale(1 -1)' : ''}`);
  }
  const bx = b.X(.86), by = b.Y(.9), br = b.m * .07;
  const ball = scDefs(`<clipPath id="${u}bc">${scC(bx, by, br, '#000')}</clipPath>`) + scC(bx, by, br, '#ffffff') +
    `<g clip-path="${scU(u + 'bc')}">${scEl(bx - br * .9, by, br * .55, br * 1.2, '#ff3b47')}${scEl(bx + br * .9, by, br * .55, br * 1.2, '#2a9df4')}${scEl(bx, by - br * .9, br * 1.2, br * .5, '#ffe14d')}</g>` + scC(bx, by, br, 'none', scOl(ink('#ff3b47'), ow));
  return scSky(b, u + 's', [[0, mix(c.c1, '#2459d6', .3)], [1, mix(c.c1, '#ffffff', .55)]]) +
    scGlow(u + 'g', b.X(.82), b.Y(.16), b.m * .35, '#fff6d8', .9) + scC(b.X(.82), b.Y(.16), b.m * .09, '#fff3c4') +
    scR(b.x, b.Y(.6), b.w, b.h * .2, c.c2) + scL(`M${f1(b.X(.4))} ${f1(b.Y(.65))}h${f1(b.w * .1)}M${f1(b.X(.62))} ${f1(b.Y(.7))}h${f1(b.w * .12)}M${f1(b.X(.3))} ${f1(b.Y(.74))}h${f1(b.w * .08)}`, '#ffffff', b.m * .008, scOp(.6)) +
    scWave(b, b.Y(.78), b.h * .02, 1.4, .2, '#ffffff') + scWave(b, b.Y(.8), b.h * .02, 1.4, .25, sand) + trunk + scL(rings, ink('#a8703f'), ow * .8, scOp(.6)) + fronds +
    scC(tx + b.m * .01, ty + b.m * .025, b.m * .02, '#6b4a30') + scC(tx - b.m * .02, ty + b.m * .02, b.m * .02, '#7a5a3a') + ball + scFinish(b, u, { dark: .2, light: .06 });
});
addBg('notebook', 'Notebook paper', 'Seasonal', { colors: ['Paper', 'Lines'], def: { c1: '#f4f5f7', c2: '#2a9df4' }, season: 'school' }, (c, b, u) => {
  const step = b.m / 11; let lines = '';
  for (let y = b.y + step * 1.6; y < b.y + b.h; y += step) lines += `M${f1(b.x)} ${f1(y)}H${f1(b.x + b.w)}`;
  const pen = '#2459d6', pw = b.m * .009;
  const holes = [.2, .5, .8].map(f => scC(b.X(.055), b.Y(f), b.m * .028, '#2a3144', scOp(.85))).join('');
  const doodles = scL(scStar(b.X(.86), b.Y(.15), b.m * .06), pen, pw) + scL(`M${f1(b.X(.8))} ${f1(b.Y(.86))}c${f1(b.m * .02)} ${f1(-b.m * .05)} ${f1(b.m * .07)} ${f1(-b.m * .05)} ${f1(b.m * .06)} 0s${f1(-b.m * .07)} ${f1(b.m * .03)} ${f1(-b.m * .04)} ${f1(-b.m * .02)}s${f1(b.m * .07)} ${f1(-b.m * .03)} ${f1(b.m * .1)} 0`, pen, pw) +
    scL(scBolt(b.X(.88), b.Y(.42), b.m * .07, b.m * .12), pen, pw) + scL(`M${f1(b.X(.2))} ${f1(b.Y(.1))}l${f1(b.m * .03)} ${f1(-b.m * .03)}l${f1(b.m * .03)} ${f1(b.m * .03)}l${f1(b.m * .03)} ${f1(-b.m * .03)}l${f1(b.m * .03)} ${f1(b.m * .03)}`, '#ff2e88', pw);
  return scFill(b, c.c1) + scL(lines, c.c2, b.m * .006, scOp(.55)) + scL(`M${f1(b.X(.14))} ${f1(b.y)}V${f1(b.y + b.h)}`, '#ff3b47', b.m * .007, scOp(.7)) + holes + doodles +
    scFinish(b, u, { dark: .18, light: 0 });
});
addBg('chalkboard', 'Chalkboard', 'Seasonal', { colors: ['Board'], def: { c1: '#1f9d55' }, season: 'school' }, (c, b, u) => {
  const ch = '#f4f5f7', w = b.m * .011, m = b.m;
  const d = scStar(b.X(.13), b.Y(.15), m * .07) +
    `M${f1(b.X(.82))} ${f1(b.Y(.12))}h${f1(m * .1)}M${f1(b.X(.87))} ${f1(b.Y(.07))}v${f1(m * .1)}` +
    `M${f1(b.X(.8))} ${f1(b.Y(.24))}h${f1(m * .1)}M${f1(b.X(.8))} ${f1(b.Y(.27))}h${f1(m * .1)}` +
    scPoly([[b.X(.08), b.Y(.62)], [b.X(.15), b.Y(.5)], [b.X(.22), b.Y(.62)]]) +
    `M${f1(b.X(.9))} ${f1(b.Y(.56))}m${f1(-m * .055)} 0a${f1(m * .055)} ${f1(m * .055)} 0 1 0 ${f1(m * .11)} 0a${f1(m * .055)} ${f1(m * .055)} 0 1 0 ${f1(-m * .11)} 0` +
    `M${f1(b.X(.9))} ${f1(b.Y(.47))}v${f1(-m * .03)}M${f1(b.X(.9))} ${f1(b.Y(.65))}v${f1(m * .03)}M${f1(b.X(.81))} ${f1(b.Y(.56))}h${f1(-m * .03)}M${f1(b.X(.99))} ${f1(b.Y(.56))}h${f1(m * .03)}` +
    `M${f1(b.X(.3))} ${f1(b.Y(.1))}q${f1(m * .04)} ${f1(-m * .05)} ${f1(m * .08)} 0t${f1(m * .08)} 0`;
  return scSky(b, u + 's', [[0, mix(c.c1, '#0a0c12', .62)], [1, mix(c.c1, '#0a0c12', .72)]]) +
    scL(`M${f1(b.X(.05))} ${f1(b.Y(.4))}q${f1(b.w * .2)} ${f1(-b.h * .05)} ${f1(b.w * .4)} 0M${f1(b.X(.55))} ${f1(b.Y(.8))}q${f1(b.w * .2)} ${f1(-b.h * .05)} ${f1(b.w * .4)} 0`, '#ffffff', m * .08, scOp(.04)) +
    scL(d, ch, w, scOp(.8)) + scR(b.x, b.Y(.94), b.w, b.h * .06 + 1, '#8a5a34') + scR(b.x, b.Y(.94), b.w, b.m * .012, '#b07a48') + scFinish(b, u, { dark: .3, light: .06 });
});

/* ==========================================================================
   FRAMES
   ========================================================================== */
/* the ring centre line at inset d from the picture edge, starting top centre, clockwise */
function scRingD(shape, S, d) {
  const h = S / 2;
  if (shape === 'circle') { const r = h - d; return `M${f1(h)} ${f1(d)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(h)} ${f1(S - d)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(h)} ${f1(d)}Z`; }
  const a = d, z = S - d, r = Math.max(.01, S * .14 - d);
  return `M${f1(h)} ${f1(a)}H${f1(z - r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(z)} ${f1(a + r)}V${f1(z - r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(z - r)} ${f1(z)}H${f1(a + r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(a)} ${f1(z - r)}V${f1(a + r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(a + r)} ${f1(a)}Z`;
}
const scRing = (shape, S, d, col, w, ex = '') => `<path d="${scRingD(shape, S, d)}" fill="none" stroke="${col}" stroke-width="${f1(w)}"${ex}/>`;
/* a filled band between insets d0 (outer) and d1 (inner) */
const scBand = (shape, S, d0, d1, fill, ex = '') => `<path d="${scRingD(shape, S, d0)}${scRingD(shape, S, d1)}" fill="${fill}" fill-rule="evenodd"${ex}/>`;
/* a point on the ring at inset d in direction deg (0 = right, 90 = down): [x, y, outward normal deg] */
function scAt(shape, S, d, deg) {
  const h = S / 2, A = deg * Math.PI / 180, cx = Math.cos(A), cy = Math.sin(A);
  if (shape === 'circle') return [h + (h - d) * cx, h + (h - d) * cy, deg];
  const a = h - d, r = Math.max(0, S * .14 - d), t = a / Math.max(Math.abs(cx), Math.abs(cy));
  let px = t * cx, py = t * cy;
  if (Math.abs(px) > a - r && Math.abs(py) > a - r) {
    const ox = Math.sign(cx) * (a - r), oy = Math.sign(cy) * (a - r), bq = cx * ox + cy * oy, s = bq + Math.sqrt(Math.max(0, bq * bq - (ox * ox + oy * oy - r * r)));
    px = s * cx; py = s * cy; return [h + px, h + py, Math.atan2(py - oy, px - ox) * 180 / Math.PI];
  }
  return [h + px, h + py, Math.abs(px) >= a - 1e-6 ? (px > 0 ? 0 : 180) : (py > 0 ? 90 : -90)];
}
/* a point by arc length (t in 0..1 from top centre, clockwise): evenly spaced decorations on both shapes */
function scAtT(shape, S, d, t) {
  if (shape === 'circle') return scAt(shape, S, d, -90 + 360 * t);
  const h = S / 2, a = h - d, r = Math.max(0, S * .14 - d), L = 2 * (a - r), q = Math.PI * r / 2, P = 4 * (L + q);
  let s = ((t % 1 + 1) % 1 * P + L / 2) % P;
  for (let k = 0; k < 4; k++) {
    const K = k * Math.PI / 2, rot = (x, y) => [x * Math.cos(K) - y * Math.sin(K), x * Math.sin(K) + y * Math.cos(K)];
    if (s <= L) { const [x, y] = rot(-(a - r) + s, -a); return [h + x, h + y, -90 + 90 * k]; }
    s -= L;
    if (s <= q) { const ang = -90 + 90 * k + s / q * 90, A = ang * Math.PI / 180, [ox, oy] = rot(a - r, -(a - r)); return [h + ox + r * Math.cos(A), h + oy + r * Math.sin(A), ang]; }
    s -= q;
  }
  return [h, d, -90];
}
/* clean ink edges on both sides of a band */
const scEdges = (shape, S, d0, d1, col, w) => scRing(shape, S, d0, col, w) + scRing(shape, S, d1, col, w);
/* a soft top-left gloss line along a ring and a faint inner shadow onto the picture */
function scGloss(id, shape, S, d, w, op = .55) {
  return scDefs(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${S}" y2="${S}">${scStops([[0, '#ffffff', op], [.45, '#ffffff', 0], [.85, '#ffffff', 0], [1, '#ffffff', op * .35]])}</linearGradient>`) + scRing(shape, S, d, scU(id), w, ' stroke-linecap="round"');
}
const scInner = (shape, S, d, op = .28) => scRing(shape, S, d + S * .01, '#0a0c12', S * .02, scOp(op));
/* a conic colour wheel (wedges around the centre), used inside a ring mask */
function scConic(S, cols, n = 60) {
  const c = S / 2, R = S * .8; let s = '';
  for (let i = 0; i < n; i++) {
    const a0 = ((i - .03) / n * 360 - 90) * Math.PI / 180, a1 = ((i + 1.03) / n * 360 - 90) * Math.PI / 180, t = (i + .5) / n * cols.length, k = Math.floor(t), col = mix(cols[k % cols.length], cols[(k + 1) % cols.length], t - k);
    s += `<path d="M${f1(c)} ${f1(c)}L${f1(c + R * Math.cos(a0))} ${f1(c + R * Math.sin(a0))}L${f1(c + R * Math.cos(a1))} ${f1(c + R * Math.sin(a1))}Z" fill="${col}"/>`;
  }
  return s;
}
/* content shown only through a mask (strokes or bands drawn in white), optionally turning slowly */
function scMasked(c, id, S, maskInner, content, cls) {
  const spin = cls && c.anim ? ` class="av-anim ${cls}" style="transform-origin:${f1(S / 2)}px ${f1(S / 2)}px"` : '';
  return scDefs(`<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${S}" height="${S}">${maskInner}</mask>`) + `<g mask="${scU(id)}"><g${spin}>${content}</g></g>`;
}
const scAnim = (c, name, ex = '') => c.anim ? ` class="av-anim av-${name}"${ex}` : '';

function addFrame(id, name, group, o, draw) { addAsset('frame', Object.assign({ id, name, group, colors: [], pal: 'metal', def: {} }, o, { draw(c, shape, S) { return draw(c, shape, S, c.uid + 'f'); } })); }

/* ---------- basic ---------- */
addFrame('basic', 'Classic ring', 'Basic', { colors: ['Colour'], def: { c1: '#c6ff3d' } }, (c, sh, S, u) => {
  const w = S * .055;
  return scInner(sh, S, w) + scRing(sh, S, w / 2, c.c1, w) + scGloss(u + 'g', sh, S, w * .32, S * .012) + scEdges(sh, S, S * .003, w, ink(c.c1), S * .007);
});
addFrame('thin', 'Thin line', 'Basic', { colors: ['Colour'], def: { c1: '#f4f5f7' } }, (c, sh, S) =>
  scRing(sh, S, S * .028, '#0a0c12', S * .034, scOp(.3)) + scRing(sh, S, S * .028, c.c1, S * .016));
addFrame('thick', 'Bold ring', 'Basic', { colors: ['Colour', 'Edge'], def: { c1: '#7b5cff', c2: '#2a2d35' } }, (c, sh, S, u) => {
  const w = S * .088;
  return scDefs(`<linearGradient id="${u}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${S}" y2="${S}">${scStops([[0, shade(c.c1, .25)], [.5, c.c1], [1, shade(c.c1, -.25)]])}</linearGradient>`) +
    scInner(sh, S, w, .35) + scBand(sh, S, 0, w, scU(u + 'g')) + scGloss(u + 'h', sh, S, w * .3, S * .014, .45) + scEdges(sh, S, S * .005, w, c.c2, S * .012);
});
addFrame('double', 'Double ring', 'Basic', { colors: ['Outer', 'Inner'], def: { c1: '#29e0ff', c2: '#ff2e88' } }, (c, sh, S, u) =>
  scInner(sh, S, S * .07, .25) + scBand(sh, S, 0, S * .036, c.c1) + scEdges(sh, S, S * .003, S * .036, ink(c.c1), S * .006) + scGloss(u + 'g', sh, S, S * .013, S * .009) +
  scRing(sh, S, S * .056, '#0a0c12', S * .03, scOp(.35)) + scRing(sh, S, S * .056, c.c2, S * .018) + scRing(sh, S, S * .056, mix(c.c2, '#ffffff', .4), S * .005, scOp(.7)));

/* ---------- metallic and golden ---------- */
const SC_METALS = {
  silver: [[0, '#ffffff'], [.2, '#c9d0d8'], [.42, '#7d8794'], [.6, '#eef1f5'], [.8, '#9aa3ae'], [1, '#f4f6f8']],
  bronze: [[0, '#ffd9b5'], [.2, '#d98a5a'], [.42, '#8a4a2a'], [.6, '#efb07c'], [.8, '#a8603a'], [1, '#f6c49a']],
  gold: [[0, '#fff3b0'], [.2, '#f2c94c'], [.42, '#a8781f'], [.6, '#f7d977'], [.8, '#c48f2c'], [1, '#fff0a8']],
};
function scMetal(c, sh, S, u, stops, w, o = {}) {
  const vert = o.vert, inkC = o.ink || mix(stops[2][1], '#1c1228', .5);
  return scDefs(`<linearGradient id="${u}m" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${vert ? 0 : S}" y2="${S}">${scStops(stops)}</linearGradient>`) +
    scInner(sh, S, w, .38) + scBand(sh, S, 0, w, scU(u + 'm')) +
    scRing(sh, S, w * .5, '#ffffff', S * .004, scOp(.35)) + scGloss(u + 'g', sh, S, w * .2, S * .01, .7) +
    scRing(sh, S, w - S * .008, '#ffffff', S * .005, scOp(.45)) + scEdges(sh, S, S * .003, w, inkC, S * .007);
}
/* a soft light sweeping around the ring (gold shimmer): two bright wedges seen through the band */
function scShimmer(c, sh, S, u, w) {
  const c0 = S / 2, R = S * .8; let s = '';
  for (const base of [-135, 45]) for (let i = -4; i <= 4; i++) { const a0 = (base + i * 5) * Math.PI / 180, a1 = (base + (i + 1) * 5) * Math.PI / 180; s += `<path d="M${c0} ${c0}L${f1(c0 + R * Math.cos(a0))} ${f1(c0 + R * Math.sin(a0))}L${f1(c0 + R * Math.cos(a1))} ${f1(c0 + R * Math.sin(a1))}Z" fill="#ffffff" opacity="${f1((1 - Math.abs(i + .5) / 5) * (base < 0 ? .55 : .3) * 100) / 100}"/>`; }
  return scMasked(c, u + 'sm', S, scBand(sh, S, S * .006, w - S * .006, '#fff'), s, 'av-shimmer');
}
addFrame('silver', 'Silver', 'Metallic', {}, (c, sh, S, u) => scMetal(c, sh, S, u, SC_METALS.silver, S * .06));
addFrame('bronze', 'Bronze', 'Metallic', {}, (c, sh, S, u) => scMetal(c, sh, S, u, SC_METALS.bronze, S * .06));
addFrame('chrome', 'Chrome', 'Metallic', { unlock: SC_LOCK.play25 }, (c, sh, S, u) =>
  scMetal(c, sh, S, u, [[0, '#ffffff'], [.3, '#dfe6ee'], [.49, '#8a96a6'], [.5, '#2a2d35'], [.62, '#5d6878'], [.82, '#c9d2dc'], [1, '#ffffff']], S * .066, { vert: 1, ink: '#2a2d35' }) +
  scRing(sh, S, S * .033, '#29e0ff', S * .004, scOp(.35)));
addFrame('gold', 'Gold', 'Golden', { animated: true }, (c, sh, S, u) => scMetal(c, sh, S, u, SC_METALS.gold, S * .062) + scShimmer(c, sh, S, u, S * .062));
addFrame('royal-gold', 'Royal gold', 'Golden', { colors: ['Gems'], def: { c1: '#29e0ff' }, animated: true, unlock: SC_LOCK.ach10 }, (c, sh, S, u) => {
  const w = S * .078; let beads = '', gems = '';
  for (let i = 0; i < 40; i++) { const [x, y] = scAtT(sh, S, w - S * .012, i / 40); beads += scDot(x, y, S * .0065); }
  for (const [deg, k] of [[-45, 1], [45, 1], [135, 1], [-135, 1], [90, 1.35]]) {
    const [x, y] = scAt(sh, S, w * .5, deg), r = S * .03 * k;
    gems += scC(x, y, r * 1.35, '#f2c94c', scOl('#8a6417', S * .006)) + scP(scPoly([[x, y - r], [x + r, y], [x, y + r], [x - r, y]]), c.c1, scOl(ink(c.c1), S * .005)) +
      scP(scPoly([[x, y - r], [x + r, y], [x, y]]), shade(c.c1, .35)) + scP(scPoly([[x, y + r], [x - r, y], [x, y]]), shade(c.c1, -.25)) + scC(x - r * .3, y - r * .35, r * .18, '#ffffff', scOp(.9));
  }
  return scMetal(c, sh, S, u, SC_METALS.gold, w) + scRing(sh, S, w * .5, '#8a6417', S * .005, scOp(.5) + ` stroke-dasharray="${f1(S * .02)} ${f1(S * .012)}"`) +
    scShimmer(c, sh, S, u, w) + scP(beads, '#fff0a8', scOl('#a8781f', S * .003)) + gems;
});

/* ---------- neon ---------- */
const scNeonMask = (sh, S, d) => scRing(sh, S, d, '#fff', S * .085, scOp(.12)) + scRing(sh, S, d, '#fff', S * .05, scOp(.3)) + scRing(sh, S, d, '#fff', S * .026, scOp(.75)) + scRing(sh, S, d, '#fff', S * .013);
addFrame('neon', 'Neon glow', 'Neon', { colors: ['Glow'], def: { c1: '#29e0ff' }, animated: true }, (c, sh, S) => {
  const d = S * .043;
  return `<g${scAnim(c, 'glow')}>${scRing(sh, S, d, c.c1, S * .086, scOp(.13))}${scRing(sh, S, d, c.c1, S * .052, scOp(.28))}</g>` +
    scRing(sh, S, d, c.c1, S * .028, scOp(.8)) + scRing(sh, S, d, mix(c.c1, '#ffffff', .65), S * .012);
});
addFrame('neon-twin', 'Neon twin', 'Neon', { colors: ['Glow 1', 'Glow 2'], def: { c1: '#ff2e88', c2: '#29e0ff' }, animated: true, unlock: SC_LOCK.play10 }, (c, sh, S, u) =>
  scMasked(c, u + 'm', S, scNeonMask(sh, S, S * .043), scConic(S, [c.c1, c.c2], 48), 'av-spin') + scRing(sh, S, S * .043, '#ffffff', S * .005, scOp(.7)));

/* ---------- pixel ---------- */
function scPixRing(sh, S, layers, n = 30) {
  const u = S / n, h = S / 2, out = layers.map(() => '');
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const px = (i + .5) * u, py = (j + .5) * u, x = Math.abs(px - h), y = Math.abs(py - h);
    let sd; if (sh === 'circle') sd = h - Math.hypot(x, y); else { const r = S * .14, q = h - r, dx = Math.max(x - q, 0), dy = Math.max(y - q, 0); sd = -(Math.hypot(dx, dy) + Math.min(Math.max(x - q, y - q), 0) - r); }
    const dep = sd / u; if (dep < -.45) continue;
    const k = layers.findIndex(L => dep < L.to && (!L.test || L.test(px, py)));
    if (k >= 0) out[k] += scCell(i * u, j * u, u);
  }
  return layers.map((L, k) => out[k] ? scP(out[k], L.col) : '').join('');
}
addFrame('pixel', 'Pixel border', 'Pixel', { colors: ['Main', 'Outline'], def: { c1: '#c6ff3d', c2: '#2a2d35' } }, (c, sh, S) => scPixRing(sh, S, [
  { to: 1, col: c.c2 }, { to: 2, col: shade(c.c1, .45), test: (x, y) => x + y < S * .92 }, { to: 2, col: shade(c.c1, -.25), test: (x, y) => x + y > S * 1.18 },
  { to: 3, col: c.c1 }, { to: 4, col: c.c2 }]));
addFrame('retro', 'Retro 8-bit', 'Pixel', { colors: ['Colour A', 'Colour B'], def: { c1: '#ff2e88', c2: '#29e0ff' } }, (c, sh, S) => {
  const seg = (x, y) => Math.floor((Math.atan2(y - S / 2, x - S / 2) * 180 / Math.PI + 360) / 22.5) % 2 === 0;
  return scPixRing(sh, S, [{ to: 1, col: '#0a0c12' }, { to: 3, col: c.c1, test: seg }, { to: 3, col: c.c2 }, { to: 4, col: '#0a0c12' }]);
});

/* ---------- elemental and colourful ---------- */
addFrame('fire', 'Flame ring', 'Elemental', { animated: true, unlock: SC_LOCK.weekly }, (c, sh, S, u) => {
  const n = 18, ow = S * .006; let fl = '';
  for (let i = 0; i < n; i++) {
    const [x, y, nd] = scAtT(sh, S, S * .08, (i + .5) / n), H = S * (i % 2 ? .068 : .088), W = H * .95;
    const flame = (h, w, col, o) => `<path d="M0 0C${f1(-w * .6)} 0 ${f1(-w * .62)} ${f1(-h * .5)} ${f1(-w * .25)} ${f1(-h * .72)}C${f1(-w * .1)} ${f1(-h * .8)} ${f1(-w * .2)} ${f1(-h * .92)} ${f1(-w * .12)} ${f1(-h)}C${f1(w * .3)} ${f1(-h * .8)} ${f1(w * .62)} ${f1(-h * .55)} ${f1(w * .5)} ${f1(-h * .25)}C${f1(w * .44)} ${f1(-h * .05)} ${f1(w * .25)} 0 0 0Z" fill="${col}"${o}/>`;
    fl += scT(`<g${scAnim(c, 'flicker', ` style="animation-delay:${-(i * .37 % 3).toFixed(2)}s"`)}>${flame(H, W, '#ff7a2e', scOl('#c2331f', ow))}${flame(H * .6, W * .5, '#ffd23d', '')}</g>`, `translate(${f1(x)} ${f1(y)}) rotate(${f1(nd + 90)})`);
  }
  const w0 = S * .06, w1 = S * .094;
  return scDefs(`<linearGradient id="${u}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${S}">${scStops([[0, '#ffb020'], [1, '#ff3b47']])}</linearGradient>`) +
    scInner(sh, S, w1, .3) + fl + scBand(sh, S, w0, w1, scU(u + 'g')) + scRing(sh, S, (w0 + w1) / 2, '#ffe14d', S * .006, scOp(.8)) + scEdges(sh, S, w0, w1, '#a8241a', S * .006);
});
addFrame('rainbow', 'Rainbow', 'Colourful', { animated: true, unlock: SC_LOCK.discover5 }, (c, sh, S, u) => {
  const w = S * .06;
  return scInner(sh, S, w, .3) + scMasked(c, u + 'm', S, scBand(sh, S, 0, w, '#fff'), scConic(S, ['#ff3b47', '#ff7a2e', '#ffe14d', '#4cd964', '#29e0ff', '#2459d6', '#a63cf0'], 70), 'av-spin-slow') +
    scGloss(u + 'g', sh, S, w * .3, S * .014, .6) + scEdges(sh, S, S * .003, w, '#24123a', S * .007);
});
addFrame('starlight', 'Starlight', 'Colourful', { colors: ['Ring', 'Stars'], def: { c1: '#7b5cff', c2: '#f2c94c' } }, (c, sh, S, u) => {
  const w = S * .055; let st = '';
  for (let i = 0; i < 10; i++) { const big = i === 4, [x, y] = scAtT(sh, S, w * .5, (i + .5) / 10), R = S * (big ? .05 : .026); st += scP(scStar(x, y, R), c.c2, scOl(ink(c.c2), S * .006)) + scC(x - R * .25, y - R * .3, R * .15, '#ffffff', scOp(.8)); }
  return scDefs(`<linearGradient id="${u}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${S}" y2="${S}">${scStops([[0, shade(c.c1, .3)], [1, shade(c.c1, -.3)]])}</linearGradient>`) +
    scInner(sh, S, w) + scBand(sh, S, 0, w, scU(u + 'g')) + scEdges(sh, S, S * .003, w, ink(c.c1), S * .007) + st;
});

/* ---------- gaming ---------- */
addFrame('controller', 'Controller', 'Gaming', { colors: ['Ring', 'Accent'], def: { c1: '#2a2d35', c2: '#29e0ff' } }, (c, sh, S, u) => {
  const w = S * .055, ow = S * .006, [bx, by] = scAt(sh, S, S * .1, 42), [dx, dy] = scAt(sh, S, S * .1, 138), pr = S * .075, br = S * .019, o = S * .032;
  const plate = (x, y) => scC(x, y, pr, c.c1, scOl(ink(c.c1), ow)) + scC(x - pr * .15, y - pr * .2, pr * .7, '#ffffff', scOp(.06));
  const btn = (x, y, col) => scC(x, y, br, col, scOl(ink(col), ow)) + scC(x - br * .3, y - br * .35, br * .35, '#ffffff', scOp(.6));
  const k = S * .016, dpad = `M${f1(dx - k)} ${f1(dy - 3 * k)}h${f1(2 * k)}v${f1(2 * k)}h${f1(2 * k)}v${f1(2 * k)}h${f1(-2 * k)}v${f1(2 * k)}h${f1(-2 * k)}v${f1(-2 * k)}h${f1(-2 * k)}v${f1(-2 * k)}h${f1(2 * k)}Z`;
  return scDefs(`<linearGradient id="${u}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${S}">${scStops([[0, shade(c.c1, .25)], [1, shade(c.c1, -.2)]])}</linearGradient>`) +
    scInner(sh, S, w) + scBand(sh, S, 0, w, scU(u + 'g')) + scRing(sh, S, w - S * .012, c.c2, S * .008) + scEdges(sh, S, S * .003, w, ink(c.c1), S * .007) +
    plate(bx, by) + btn(bx, by - o, '#4cd964') + btn(bx + o, by, '#ff3b47') + btn(bx, by + o, '#2a9df4') + btn(bx - o, by, '#ffe14d') +
    plate(dx, dy) + scP(dpad, '#4a4f5c', scOl('#0a0c12', ow)) + scC(dx, dy, k * .5, '#2a2d35');
});
addFrame('health-bar', 'Health bar', 'Gaming', { colors: ['Bar'], def: { c1: '#c6ff3d' } }, (c, sh, S) => {
  const d = S * .04, w = S * .05, ow = S * .006, [hx, hy] = scAt(sh, S, d, 135), r = S * .065, P = ` pathLength="100"`;
  const heart = s => `M${f1(hx)} ${f1(hy + s * .38)}C${f1(hx - s * .62)} ${f1(hy)} ${f1(hx - s * .5)} ${f1(hy - s * .5)} ${f1(hx)} ${f1(hy - s * .2)}C${f1(hx + s * .5)} ${f1(hy - s * .5)} ${f1(hx + s * .62)} ${f1(hy)} ${f1(hx)} ${f1(hy + s * .38)}Z`;
  const D = scRingD(sh, S, d);
  return scInner(sh, S, d + w / 2) + scRing(sh, S, d, '#2a2d35', w + S * .014) + scRing(sh, S, d, '#11141d', w) +
    `<path d="${D}" fill="none" stroke="${c.c1}" stroke-width="${f1(w * .72)}"${P} stroke-dasharray="78 22" stroke-dashoffset="-63"/>` +
    `<path d="${scRingD(sh, S, d - w * .18)}" fill="none" stroke="${shade(c.c1, .55)}" stroke-width="${f1(w * .14)}"${P} stroke-dasharray="78 22" stroke-dashoffset="-63"/>` +
    `<path d="${D}" fill="none" stroke="#11141d" stroke-width="${f1(w * .8)}"${P} stroke-dasharray=".7 3.3"/>` +
    scC(hx, hy, r, '#2a2d35', scOl('#0a0c12', ow)) + scP(heart(r * 1.15), '#ff3b47', scOl('#8e1a2a', ow)) + scC(hx - r * .25, hy - r * .12, r * .1, '#ffffff', scOp(.85));
});
addFrame('level-badge', 'Level badge', 'Gaming', { colors: ['Ring', 'Badge'], def: { c1: '#7b5cff', c2: '#f2c94c' }, unlock: SC_LOCK.level20 }, (c, sh, S, u) => {
  const w = S * .05, ow = S * .007, bx = S / 2, by = S - S * .105, R = S * .085;
  const hex = scPoly(Array.from({ length: 6 }, (_, i) => [bx + R * Math.cos((i * 60 - 90) * Math.PI / 180), by + R * Math.sin((i * 60 - 90) * Math.PI / 180)]));
  return scDefs(`<linearGradient id="${u}g" x1="0" y1="0" x2="0" y2="1">${scStops([[0, shade(c.c1, .3)], [1, shade(c.c1, -.3)]])}</linearGradient>`) +
    scInner(sh, S, w) + scBand(sh, S, 0, w, c.c1) + `<path d="${scRingD(sh, S, w * .5)}" fill="none" stroke="${c.c2}" stroke-width="${f1(w * .36)}" pathLength="100" stroke-dasharray="64 36" stroke-dashoffset="-56" stroke-linecap="round"/>` +
    scGloss(u + 'h', sh, S, w * .25, S * .01, .5) + scEdges(sh, S, S * .003, w, ink(c.c1), S * .007) +
    scP(hex, scU(u + 'g'), scOl(ink(c.c1), ow * 1.3)) + scP(scPoly(Array.from({ length: 6 }, (_, i) => [bx + R * .78 * Math.cos((i * 60 - 90) * Math.PI / 180), by + R * .78 * Math.sin((i * 60 - 90) * Math.PI / 180)])), 'none', scOl(c.c2, ow)) +
    scP(scStar(bx, by - R * .12, R * .46), c.c2, scOl(ink(c.c2), ow)) + scL(`M${f1(bx - R * .3)} ${f1(by + R * .38)}l${f1(R * .3)} ${f1(R * .16)}l${f1(R * .3)} ${f1(-R * .16)}`, c.c2, ow * 1.4);
});

/* ---------- Pulseform ---------- */
addFrame('pf-ring', 'Pulse ring', 'Pulseform', { animated: true }, (c, sh, S, u) => {
  const w = S * .056;
  return scInner(sh, S, w, .35) + scMasked(c, u + 'm', S, scBand(sh, S, 0, w, '#fff'), scConic(S, ['#c6ff3d', '#29e0ff', '#ff2e88'], 60), 'av-spin') +
    scRing(sh, S, w * .55, '#0a0c12', S * .006, scOp(.5)) + scEdges(sh, S, S * .003, w, '#0a0c12', S * .008);
});
addFrame('pf-badge', 'Pulseform badge', 'Pulseform', { colors: ['Ring'], def: { c1: '#2a2d35' } }, (c, sh, S) => {
  const w = S * .04, [x, y] = scAt(sh, S, S * .11, 45), r = S * .085, s = S * .1;
  return scInner(sh, S, w) + scBand(sh, S, 0, w, c.c1) + scRing(sh, S, w - S * .008, '#c6ff3d', S * .008) + scEdges(sh, S, S * .003, w, ink(c.c1), S * .006) +
    scC(x, y, r, '#0a0c12', scOl('#c6ff3d', S * .008)) + scMark(x - s / 2, y - s / 2, s);
});

/* ---------- seasonal ---------- */
addFrame('frost', 'Frosted', 'Seasonal', { season: 'christmas' }, (c, sh, S, u) => {
  const w = S * .055, ow = S * .006, ice = '#3a7bbf'; let cr = '';
  for (let i = 0; i < 16; i++) { const [x, y, nd] = scAtT(sh, S, w, (i + .25) / 16), L = S * (i % 2 ? .022 : .034); cr += scT(`<path d="M${f1(-L * .3)} 0L0 ${f1(L)}L${f1(L * .3)} 0Z" fill="#e8f6ff"${scOl(ice, ow * .6)}/>`, `translate(${f1(x)} ${f1(y)}) rotate(${f1(nd + 90)})`); }
  let fl = ''; for (const deg of [20, 160, 90]) { const [x, y] = scAt(sh, S, w * .5, deg); fl += scFlake(x, y, S * .026, '#ffffff', S * .006); }
  const pts = [], pin = [];
  for (let i = 0; i <= 12; i++) { const deg = -146 + i * 112 / 12; pts.push(scAt(sh, S, S * .002, deg)); }
  for (let i = 12; i >= 0; i--) { const deg = -146 + i * 112 / 12, k = (i === 0 || i === 12) ? .02 : .075 + .02 * Math.abs(Math.sin(i * 1.7)); pin.push(scAt(sh, S, S * k, deg)); }
  const snow = smooth(pts.concat(pin).map(p => [p[0], p[1]]), true, .9);
  return scDefs(`<linearGradient id="${u}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${S}" y2="${S}">${scStops([[0, '#ffffff'], [.4, '#b8e6ff'], [.7, '#e8f6ff'], [1, '#7fc0ee']])}</linearGradient>`) +
    scInner(sh, S, w) + cr + scBand(sh, S, 0, w, scU(u + 'g')) + scGloss(u + 'h', sh, S, w * .3, S * .012, .8) + scEdges(sh, S, S * .003, w, ice, ow) + fl +
    scP(snow, '#ffffff', scOl('#9cc3e6', ow)) + scP(snow, 'none', ` stroke="#ffffff" stroke-width="${f1(ow * .5)}"`) ;
});
addFrame('candy-cane', 'Candy cane', 'Seasonal', { season: 'christmas' }, (c, sh, S) => {
  const w = S * .058, n = 40; let st = '';
  for (let i = 0; i < n; i++) { const t = i / n, a = scAtT(sh, S, 0, t), b2 = scAtT(sh, S, 0, t + .45 / n), cc = scAtT(sh, S, w, t + .45 / n + .5 / n), d = scAtT(sh, S, w, t + .5 / n); st += scPoly([a, b2, cc, d]); }
  const [hx, hy] = scAt(sh, S, w * .5, 45), L = S * .05, ow = S * .006;
  const leaf = rot => scT(`<path d="M0 0Q${f1(L * .5)} ${f1(-L * .4)} ${f1(L)} 0Q${f1(L * .5)} ${f1(L * .4)} 0 0Z" fill="#1f9d55"${scOl('#0f5d3a', ow)}/>`, `translate(${f1(hx)} ${f1(hy)}) rotate(${rot})`);
  return scDefs(`<clipPath id="${c.uid}cc"><path d="${scRingD(sh, S, 0)}${scRingD(sh, S, w)}" clip-rule="evenodd"/></clipPath>`) +
    scInner(sh, S, w) + scBand(sh, S, 0, w, '#fbfbfd') + `<g clip-path="${scU(c.uid + 'cc')}">${scP(st, '#e8233f')}</g>` + scGloss(c.uid + 'g', sh, S, w * .3, S * .012, .6) + scEdges(sh, S, S * .003, w, '#8e1a2a', ow) +
    leaf(-20) + leaf(110) + scC(hx, hy, S * .016, '#ff3b47', scOl('#8e1a2a', ow)) + scC(hx + S * .022, hy + S * .012, S * .014, '#ff3b47', scOl('#8e1a2a', ow)) + scC(hx - S * .005, hy - S * .005, S * .005, '#ffffff');
});
addFrame('pumpkin-vine', 'Pumpkin vine', 'Seasonal', { season: 'halloween' }, (c, sh, S) => {
  const ow = S * .006, pts = [], N = 140, vine = '#3f8a3a'; let leaves = '';
  for (let i = 0; i <= N; i++) { const t = i / N, k = S * (.035 + .012 * Math.sin(t * Math.PI * 2 * 14)), p = scAtT(sh, S, k, t); pts.push([p[0], p[1]]); }
  for (let i = 0; i < 14; i++) {
    const [x, y, nd] = scAtT(sh, S, S * .04, (i + .25) / 14), L = S * .045;
    leaves += scT(`<path d="M0 0Q${f1(L * .4)} ${f1(-L * .5)} ${f1(L)} 0Q${f1(L * .4)} ${f1(L * .5)} 0 0Z" fill="#4cb944"${scOl('#2a6b2a', ow)}/>`, `translate(${f1(x)} ${f1(y)}) rotate(${f1(nd + (i % 2 ? 140 : -140))})`);
  }
  const pk = (deg, s) => { const [x, y] = scAt(sh, S, S * .06, deg); return scPumpkin(x, y, S * s, '#ff7a2e', ow); };
  return scInner(sh, S, S * .05, .25) + scRing(sh, S, S * .035, '#2a1a3a', S * .06, scOp(.55)) + scL(smooth(pts, false), '#1f4f22', S * .02) + scL(smooth(pts, false), vine, S * .012) + leaves +
    pk(60, .068) + pk(120, .068) + pk(90, .048);
});
addFrame('sunburst', 'Sunburst', 'Seasonal', { season: 'summer' }, (c, sh, S, u) => {
  const n = 32, w0 = S * .052, w1 = S * .082, ow = S * .006; let rays = '';
  for (let i = 0; i < n; i++) { const t = i / n, a = scAtT(sh, S, w0, t - .4 / n), b2 = scAtT(sh, S, w0, t + .4 / n), tip = scAtT(sh, S, i % 2 ? S * .018 : S * .003, t); rays += scP(scPoly([a, tip, b2]), i % 2 ? '#ffb020' : '#ffe14d', scOl('#c26a12', ow)); }
  return scDefs(`<linearGradient id="${u}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${S}" y2="${S}">${scStops([[0, '#fff0a0'], [.5, '#ffc53d'], [1, '#ff8a2e']])}</linearGradient>`) +
    scInner(sh, S, w1) + rays + scBand(sh, S, w0, w1, scU(u + 'g')) + scEdges(sh, S, w0, w1, '#c26a12', ow) + scGloss(u + 'h', sh, S, w0 + S * .008, S * .008, .7);
});
addFrame('binder', 'Notebook binder', 'Seasonal', { season: 'school' }, (c, sh, S) => {
  const w = S * .06, ow = S * .006; let rings = '';
  for (let i = 0; i < 9; i++) {
    const t = .62 + i * .028, [hx, hy] = scAtT(sh, S, w * .72, t), [ox, oy] = scAtT(sh, S, w * .12, t + .012);
    rings += scC(hx, hy, S * .012, '#2a3144') + limb(`M${f1(hx)} ${f1(hy)}L${f1(ox)} ${f1(oy)}`, '#d6dbe2', S * .016, { ow: ow * 1.4, o: '#5d6878' }) + scL(`M${f1(hx)} ${f1(hy)}L${f1(ox)} ${f1(oy)}`, '#ffffff', S * .005, scOp(.85));
  }
  return scInner(sh, S, w) + scBand(sh, S, 0, w, '#fbfbf6') + scRing(sh, S, w * .42, '#2a9df4', S * .004, scOp(.6)) + scRing(sh, S, w * .72, '#2a9df4', S * .004, scOp(.6)) +
    scRing(sh, S, w * .9, '#ff3b47', S * .004, scOp(.6)) + scEdges(sh, S, S * .003, w, '#8e98a5', ow) + rings;
});
