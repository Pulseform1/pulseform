/* ==========================================================================
   Clothes: tops (with patterns), bottoms and shoes (see the contract in 70-render.js).

   Everything is drawn to the body landmarks in G (20-body.js):
     tops     sleeves follow the arm curve (G.armL / G.armR) as tapered tubes, ending at the elbow
              (t .4, y ~360) or the wrist (t .95, y ~430) so the hands stay visible; the torso is a
              parametric shape (wider and longer for hoodies and coats); hoods return a `back` layer.
     bottoms  one outline from the waist (y 436, under the top's hem) down the legs (G.legL / G.legR)
              to the ankle (y 566), or shorter for shorts and skirts.
     shoes    one shoe per foot, centred on the ankles (x 170 / 230), soles at y ~592, toes pointing
              slightly outward.
   The main colour is ctx.fill, so an approved pattern can replace it; trims use the plain colours.
   Only original art: no brands, logos, teams, crests or words (jersey numbers come from a fixed,
   approved list, and the only mark is Pulsebox's own).
   ========================================================================== */
(() => {
/* the approved cloth palette (PAL.cloth) by name, for default colours */
const K = {
  white: '#f4f5f7', silver: '#d9dde3', grey: '#9aa2ad', slate: '#5f6873', charcoal: '#363c45', black: '#1a1d23', cream: '#e8dcc6', tan: '#c8a77e',
  brown: '#8a6844', cocoa: '#5a3f2a', red: '#ff3b47', crimson: '#c81e3a', orange: '#ff7a2e', amber: '#ffb020', yellow: '#ffe14d', lime: '#c6ff3d',
  green: '#4cd964', forest: '#1f9d55', pine: '#0f5d3a', cyan: '#29e0ff', sky: '#2a9df4', blue: '#2459d6', navy: '#1b2f7a', violet: '#7b5cff',
  purple: '#a63cf0', pink: '#ff2e88', rose: '#ff8fc4', blush: '#ffc1d9', mint: '#7fe0c9', ice: '#b8e6ff',
};
const DEEP = '#24123a', PF_LIME = '#c6ff3d', PF_DARK = '#0a0c12';
let N = 0;
const nid = c => c.uid + 'cl' + (++N).toString(36);
const pt = p => f1(p[0]) + ' ' + f1(p[1]);
const thru = pts => smooth(pts, false).replace(/^M[^C]*/, '');
const oc = c => ({ o: ink(c.c1) });
const fold = (c, d, op = .5, w = 2.4) => L(d, shade(c.c1, -.32), w, { op });
const hi = (d, op = .22, w = 3) => L(d, '#ffffff', w, { op });
const stitch = (d, col, op = .7) => L(d, col, 1.6, { op, a: 'stroke-dasharray="3.5 3"' });
const clipTo = (c, ds, inner) => { const k = nid(c); c.def(`<clipPath id="${k}">${[].concat(ds).map(d => `<path d="${d}"/>`).join('')}</clipPath>`); return g(inner, `clip-path="url(#${k})"`); };
const starD = (cx, cy, R, r, n = 5, rot = -90) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (rot + i * 180 / n) * Math.PI / 180, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + f1(cx + Math.cos(a) * q) + ' ' + f1(cy + Math.sin(a) * q); } return d + 'Z'; };
const rect = (x, y, w, h, fill, op) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${fill}"${op != null ? ` opacity="${op}"` : ''}/>`;
/* soft form shading for a garment: darker toward the right and the bottom, a light patch top left */
function shadeOver(c, ds, o = {}) {
  const k = nid(c), [x, y, w, h] = o.box || [70, 270, 260, 250];
  c.def(`<linearGradient id="${k}x" x1="0" y1="0" x2="1" y2="0"><stop offset="${o.at ?? .56}" stop-color="${DEEP}" stop-opacity="0"/><stop offset="1" stop-color="${DEEP}" stop-opacity="${o.k ?? .3}"/></linearGradient>` +
    `<linearGradient id="${k}y" x1="0" y1="0" x2="0" y2="1"><stop offset=".72" stop-color="${DEEP}" stop-opacity="0"/><stop offset="1" stop-color="${DEEP}" stop-opacity="${o.kb ?? .16}"/></linearGradient>` +
    `<radialGradient id="${k}h" cx=".3" cy=".12" r=".55"><stop offset="0" stop-color="#ffffff" stop-opacity="${o.h ?? .17}"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>`);
  return clipTo(c, ds, [`${k}x`, `${k}y`, `${k}h`].map(id => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>`).join(''));
}

/* ---------- the Pulsebox mark: a lime rounded square tilted -6 degrees with the dark glyph ---------- */
const pfMark = (x, y, sz) => { const k = (sz / 24).toFixed(3), sw = (2.4 * 24 / sz).toFixed(2); return `<g transform="translate(${f1(x)} ${f1(y)}) rotate(-6) scale(${k}) translate(-12 -12)"><rect width="24" height="24" rx="6" fill="${PF_LIME}" stroke="${PF_DARK}" stroke-width="${sw}"/><path d="M7 7h10v4h-4v2h4v4H7v-4h2v-2H7z" fill="${PF_DARK}"/></g>`; };

/* ---------- approved jersey numerals (only 0 1 2 3 7 are needed for 0, 1, 3, 7, 10, 11, 23, 30) ---------- */
const DIGIT = { 0: 'M4 7Q4 0 10 0Q16 0 16 7L16 25Q16 32 10 32Q4 32 4 25Z', 1: 'M5 6L11 1L11 32', 2: 'M3.5 8Q4 0 10 0Q16.5 0 16.5 8Q16.5 14 4 31L17 31', 3: 'M4 2L16 2L9 13Q17 13 17 22Q17 32 9.5 32Q4.5 32 3 28', 7: 'M3 2L17 2L8 32' };
function numeral(str, cx, cy, h, col, out) {
  const k = h / 32, wd = str.length * 22 - 2;
  return trf(str.split('').map((d, i) => trf(limb(DIGIT[d], col, 6, { o: out, ow: 4.5 }), `translate(${i * 22} 0)`)).join(''), `translate(${f1(cx - wd * k / 2)} ${f1(cy - h / 2)}) scale(${k.toFixed(3)})`);
}
/* a small bitmap drawn as pixels: rows of characters, colours by character */
function pixels(rows, cx, cy, px, cols) {
  const w = rows[0].length * px, h = rows.length * px; let s = '';
  rows.forEach((r, j) => r.split('').forEach((ch, i) => { if (cols[ch]) s += rect(cx - w / 2 + i * px, cy - h / 2 + j * px, px + .3, px + .3, cols[ch]); }));
  return s;
}

/* ==========================================================================
   Patterns (approved list). (pid, c1, c2) -> <pattern>; c1 is the base, c2 the motif.
   ========================================================================== */
const pc2 = (a, b) => (b && b.toLowerCase() !== a.toLowerCase() ? b : shade(a, -.32));
const pat = (id, w, h, a, inner) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${a}"/>${inner}</pattern>`;
addPattern('solid', 'Solid', () => '');
addPattern('stripes', 'Stripes', (id, a, b) => pat(id, 20, 20, a, rect(0, 11, 20, 9, pc2(a, b))));
addPattern('pinstripe', 'Pinstripe', (id, a, b) => pat(id, 11, 20, a, rect(4.6, 0, 1.8, 20, pc2(a, b))));
addPattern('plaid', 'Plaid', (id, a, b) => { const k = pc2(a, b), d = shade(a, -.4); return pat(id, 36, 36, a, rect(0, 0, 14, 36, k, .55) + rect(0, 0, 36, 14, k, .55) + rect(23, 0, 2, 36, d, .6) + rect(0, 23, 36, 2, d, .6) + rect(6, 0, 1.6, 36, '#ffffff', .22) + rect(0, 6, 36, 1.6, '#ffffff', .22)); });
addPattern('checks', 'Gingham', (id, a, b) => { const k = pc2(a, b); return pat(id, 18, 18, a, rect(0, 0, 9, 18, k, .5) + rect(0, 0, 18, 9, k, .5)); });
addPattern('dots', 'Polka dots', (id, a, b) => { const k = pc2(a, b); return pat(id, 18, 18, a, `<circle cx="4.5" cy="4.5" r="2.7" fill="${k}"/><circle cx="13.5" cy="13.5" r="2.7" fill="${k}"/>`); });
addPattern('stars', 'Stars', (id, a, b) => { const k = pc2(a, b); return pat(id, 34, 34, a, `<path d="${starD(9, 9, 5.6, 2.5)}" fill="${k}"/><path d="${starD(26, 25, 4.2, 1.9)}" fill="${k}" opacity=".8"/><circle cx="26" cy="7" r="1.3" fill="${k}"/><circle cx="7" cy="27" r="1.1" fill="${k}"/>`); });
addPattern('chevron', 'Chevrons', (id, a, b) => pat(id, 20, 14, a, `<path d="M-2 11L10 3L22 11" fill="none" stroke="${pc2(a, b)}" stroke-width="3.6" stroke-linejoin="round"/>`));
addPattern('pixel', 'Pixel checker', (id, a, b) => { const k = pc2(a, b); return pat(id, 16, 16, a, rect(0, 0, 8, 8, k) + rect(8, 8, 8, 8, k)); });
addPattern('lightning', 'Lightning', (id, a, b) => pat(id, 30, 30, a, `<path d="M17 3L9 16L14.5 16L11.5 27L21.5 12.5L16 12.5L19.5 3Z" fill="${pc2(a, b)}"/>`));
addPattern('waves', 'Waves', (id, a, b) => pat(id, 24, 14, a, `<path d="M0 8Q6 2 12 8T24 8" fill="none" stroke="${pc2(a, b)}" stroke-width="2.8" stroke-linecap="round"/>`));
addPattern('swirl', 'Tie-dye swirl', (id, a, b) => { const k = pc2(a, b), m = mix(a, k, .5); return pat(id, 64, 64, a, [[32, 32], [0, 0], [64, 0], [0, 64], [64, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="24" fill="none" stroke="${m}" stroke-width="9" opacity=".7"/><circle cx="${x}" cy="${y}" r="13" fill="none" stroke="${k}" stroke-width="7" opacity=".75"/><circle cx="${x}" cy="${y}" r="4" fill="${k}" opacity=".8"/>`).join('')); });
addPattern('tropical', 'Tropical leaves', (id, a, b) => {
  const k = pc2(a, b), dk = shade(k, -.25), fl = mix(k, '#ffffff', .55);
  const leaf = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0Q8 -10 0 -22Q-8 -10 0 0Z" fill="${k}"/><path d="M0 -2L0 -19" stroke="${dk}" stroke-width="1.2"/></g>`;
  return pat(id, 48, 48, a, leaf(12, 26, -30) + leaf(14, 26, 25) + leaf(38, 46, 160) + leaf(36, 47, 200) + `<g fill="${fl}"><circle cx="34" cy="14" r="3.4"/><circle cx="39" cy="17" r="3.4"/><circle cx="37" cy="22" r="3.4"/><circle cx="31" cy="22" r="3.4"/><circle cx="29.5" cy="17" r="3.4"/></g><circle cx="34" cy="18.5" r="2" fill="${dk}"/>`);
});
const PT = {
  tee: ['solid', 'stripes', 'checks', 'dots', 'stars', 'chevron', 'pixel', 'lightning', 'waves', 'swirl', 'tropical'],
  knit: ['solid', 'stripes', 'checks', 'dots', 'stars', 'chevron', 'pixel', 'waves'],
  shirt: ['solid', 'stripes', 'pinstripe', 'plaid', 'checks', 'dots', 'stars', 'waves', 'tropical'],
  jacket: ['solid', 'stripes', 'plaid', 'checks', 'chevron', 'pixel', 'lightning', 'stars', 'swirl'],
  coat: ['solid', 'plaid', 'checks', 'pinstripe', 'stars'],
  pants: ['solid', 'pinstripe', 'plaid', 'checks', 'stripes', 'stars', 'pixel'],
  shorts: ['solid', 'stripes', 'plaid', 'checks', 'dots', 'stars', 'waves', 'tropical', 'swirl', 'lightning'],
  skirt: ['solid', 'plaid', 'checks', 'dots', 'stars', 'stripes', 'pinstripe', 'waves'],
};

/* ==========================================================================
   Tops: geometry
   ========================================================================== */
/* a point on an arm curve at t (0 shoulder joint, 1 wrist), with its tangent */
function armPt(s, t) {
  const A = armGeo(s), ac = A.cx, ay = A.cy, wx = A.wx, wy = A.wy, sx = A.sx, sy = A.sy, u = 1 - t, x = u * u * sx + 2 * u * t * ac + t * t * wx, y = u * u * sy + 2 * u * t * ay + t * t * wy;
  const dx = 2 * u * (ac - sx) + 2 * t * (wx - ac), dy = 2 * u * (ay - sy) + 2 * t * (wy - ay);
  return s < 0 ? [x, y, dx, dy] : [400 - x, y, -dx, dy];
}
/* a tapered tube along the arm from t0 to t1 (widths w0 -> w1); cap: bulge of the end; scap: bulge of the start (negative = follows the end's curve) */
function tube(s, t0, t1, w0, w1, cap = 3, scap) {
  const n = 8, A = [], B = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + (t1 - t0) * i / n, [x, y, dx, dy] = armPt(s, t), l = Math.hypot(dx, dy), w = (w0 + (w1 - w0) * i / n) / 2;
    A.push([x - dy / l * w, y + dx / l * w]); B.push([x + dy / l * w, y - dx / l * w]);
  }
  const [ex, ey, edx, edy] = armPt(s, t1), el = Math.hypot(edx, edy), [sx, sy, sdx, sdy] = armPt(s, t0), sl = Math.hypot(sdx, sdy), sc = scap ?? w0 * .12;
  return 'M' + pt(A[0]) + thru(A) + `Q${f1(ex + edx / el * cap * 2)} ${f1(ey + edy / el * cap * 2)} ${pt(B[n])}` + thru(B.slice().reverse()) + `Q${f1(sx - sdx / sl * sc * 2)} ${f1(sy - sdy / sl * sc * 2)} ${pt(A[0])}Z`;
}
/* a line across the sleeve at t (seams, cuff edges, folds) */
function across(s, t, w, k = 1) {
  const [x, y, dx, dy] = armPt(s, t), l = Math.hypot(dx, dy), h = w / 2 * k;
  return `M${f1(x - dy / l * h)} ${f1(y + dx / l * h)}Q${f1(x + dx / l * 3)} ${f1(y + dy / l * 3)} ${f1(x + dy / l * h)} ${f1(y - dx / l * h)}`;
}
/* necklines: from (224, 292) back to (176, 292) */
const NECK = { crew: 'Q200 316 176 292', v: 'Q213 310 200 336Q187 310 176 292', scoop: 'Q200 326 176 292', closed: 'Q200 304 176 292', deepv: 'Q214 320 200 352Q186 320 176 292' };
/* the torso: ex wider at the chest, hem y, hx wider at the hem, nl neckline */
function bodyD(o = {}) {
  const ex = o.ex || 0, hem = o.hem || 460, hx = o.hx ?? -10, hc = o.hc ?? 5;   // a slight waist taper by default
  const l = x => f1(x - ex), r = x => f1(400 - x + ex);
  return `M176 292C152 293 ${l(130)} 296 ${l(116)} 306C${l(104)} 314 ${l(102)} 325 ${l(108)} 334C${l(115)} 341 ${l(122)} 346 ${l(124)} 358C${l(124)} 390 ${l(126 + hx * .5 - hx)} ${hem - 44} ${l(129 - hx * .5)} ${hem - 22}L${l(131 - hx)} ${hem}Q200 ${hem + hc} ${r(131 - hx)} ${hem}L${r(129 - hx * .5)} ${hem - 22}C${r(126 + hx * .5 - hx)} ${hem - 44} ${r(124)} 390 ${r(124)} 358C${r(122)} 346 ${r(115)} 341 ${r(108)} 334C${r(102)} 325 ${r(104)} 314 ${r(116)} 306C${r(130)} 296 248 293 224 292` + NECK[o.nl || 'crew'] + 'Z';
}
/* a sleeveless (tank / jersey) torso */
const tankD = (o = {}) => { const st = o.st ?? 160, nd = o.nd ?? 322, hem = o.hem || 460; return `M178 292L${st} 293C${st - 2} 316 ${st - 12} 338 ${st - 32} 348C${st - 36} 380 ${st - 32} 420 ${st - 28} ${hem}Q200 ${hem + 5} ${428 - st} ${hem}C${432 - st} 420 ${436 - st} 380 ${432 - st} 348C${412 - st} 338 ${402 - st} 316 ${400 - st} 293L222 292Q200 ${nd} 178 292Z`; };
const armhole = st => [`M${st} 293C${st - 2} 316 ${st - 12} 338 ${st - 32} 348`, `M${400 - st} 293C${402 - st} 316 ${412 - st} 338 ${432 - st} 348`];

/* the core top: sleeves (+ cuffs), torso, shading, neck rib, hem band, crisp outline. Returns { s, bd, sleeves } */
function top(c, o = {}) {
  const fill = o.fill || c.fill, sf = o.sf || fill, out = { o: ink(c.c1) };
  const sl = o.sl ?? .4, long = sl > .6, w0 = (o.sw0 ?? (long ? 36 : 40)) + (o.puff || 0), w1 = (o.sw1 ?? (long ? 30 : 34)) + (o.puff || 0);   /* fitted sleeves */
  const sleeves = sl ? [-1, 1].map(s => tube(s, o.st0 ?? 0, sl, w0, w1, o.cap ?? 3)) : [];
  const bd = o.bd || bodyD(o);
  let s = o.under || '';
  if (o.skinV) s += P('M176 291L224 291L216 330L200 356L184 330Z', c.skin, { w: 0 });
  s += sleeves.map(d => P(d, sf, out)).join('');
  if (o.cuff) s += [-1, 1].map(k => P(tube(k, sl - (o.cuffL ?? .07), sl, w1 + 1.5, w1 + 1.5, o.cap ?? 3, -(o.cap ?? 3)), o.cuff, { o: ink(o.cuff), w: 3 })).join('');
  if (o.sleeveX) s += o.sleeveX;
  s += P(bd, fill, out);
  if (o.inner) s += o.inner;
  s += shadeOver(c, sleeves.concat(bd), o.sh);
  if (o.hemBand) { const hb = o.hemBand, hem = o.hem || 460; s += clipTo(c, bd, rect(60, hem - hb.h, 280, hb.h + 14, hb.col) + (hb.rib ? ribs(110, 290, hem - hb.h, hem + 6, shade(hb.col, -.3)) : '') + L(`M100 ${hem - hb.h}L300 ${hem - hb.h}`, ink(hb.col), 2.2, { op: .8 })); }
  s += P(bd, 'none', out);
  if (o.rib) s += limb('M224 292' + NECK[o.nl || 'crew'], o.rib, o.ribW ?? 6, { ow: 3.2 });
  return { s, bd, sleeves, w1, sl };
}
const ribs = (x0, x1, y0, y1, col, step = 7) => { let d = ''; for (let x = x0; x <= x1; x += step) d += `M${x} ${y0 + 2}L${x} ${y1}`; return L(d, col, 1.5, { op: .45 }); };
/* folds most garments share */
const tFolds = (c, hem = 460) => fold(c, `M150 ${hem - 34}Q158 ${hem - 24} 156 ${hem - 6}`, .4) + fold(c, `M248 ${hem - 40}Q240 ${hem - 26} 244 ${hem - 8}`, .45) + fold(c, 'M140 330Q150 346 148 362', .3);
const sleeveFolds = (c, t = .62, w = 40) => [-1, 1].map(s => fold(c, across(s, t, w, .5), .45) + fold(c, across(s, t + .1, w, .38), .35)).join('');
/* shirt collar flaps, placket and buttons */
const collar = (col, spread = 0) => [-1, 1].map(s => P(`M200 ${303 + spread}L${200 + s * 21} 284Q${200 + s * 32} 290 ${200 + s * 37} 298L${200 + s * (22 + spread)} 323Z`, col, { o: ink(col), w: 3 })).join('');
const placket = (c, y0 = 306, y1 = 458, col, n = 5, bc) => L(`M196 ${y0}L196 ${y1}M204 ${y0}L204 ${y1}`, shade(c.c1, -.3), 1.6, { op: .55 }) + Array.from({ length: n }, (_, i) => C(200, y0 + 16 + i * (y1 - y0 - 24) / Math.max(1, n - 1), 3.2, bc || shade(col || c.c1, .55), { w: 1.6 })).join('');
const zip = (y0, y1, col = '#c0c7d0') => L(`M200 ${y0}L200 ${y1}`, ink(col), 4.5) + L(`M200 ${y0}L200 ${y1}`, col, 2.4) + P(`M197 ${y0 + 2}h6v13h-6z`, col, { w: 1.8 });
const pocket = (x, y, w, h, col, flap, o) => P(`M${x} ${y}L${x + w} ${y}L${x + w} ${y + h - 5}Q${x + w / 2} ${y + h + 3} ${x} ${y + h - 5}Z`, col, { w: 2.6, o: o || ink(col) }) + (flap ? P(`M${x - 2} ${y - 2}L${x + w + 2} ${y - 2}L${x + w + 1} ${y + 8}Q${x + w / 2} ${y + 13} ${x - 1} ${y + 8}Z`, flap, { w: 2.6, o: o || ink(flap) }) : '');
const standCollar = (col, h = 22) => P(`M171 294Q170 ${290 - h * .6} 174 ${292 - h}Q200 ${300 - h} 226 ${292 - h}Q230 ${290 - h * .6} 229 294Q214 304 200 304Q186 304 171 294Z`, col, { o: ink(col), w: 3 }) + L(`M178 ${294 - h * .5}Q200 ${301 - h * .4} 222 ${294 - h * .5}`, shade(col, -.25), 1.8, { op: .5 });
/* hood: back layer (behind the head) and the drape around the neck */
function hood(c, col, lining) {
  const out = { o: ink(c.c1) };
  return {
    back: P(smooth([[146, 310], [126, 284], [130, 252], [156, 230], [200, 222], [244, 230], [270, 252], [274, 284], [254, 310]]), col, out) +
      P(smooth([[160, 308], [144, 284], [148, 258], [170, 242], [200, 236], [230, 242], [252, 258], [256, 284], [240, 308]]), lining || shade(c.c1, -.42), { o: ink(c.c1), w: 2.5 }),
    front: P('M152 293Q154 324 200 338Q246 324 248 293Q238 285 225 288Q214 318 200 320Q186 318 175 288Q162 285 152 293Z', col, out) + L('M160 298Q168 320 196 330', shade(c.c1, -.3), 2.2, { op: .45 }) + hi('M160 296Q162 306 170 314', .25, 2.5),
  };
}
const strings = col => [191, 209].map((x, i) => { const s = i ? 1 : -1, d = `M${x} 322Q${x + s * 3} 344 ${x + s * 1} 366`; return limb(d, col, 3.2, { ow: 2.6 }) + P(`M${x + s - 2.6} 364h5.2v9q-2.6 2 -5.2 0z`, shade(col, -.25), { w: 1.6 }); }).join('');
const kanga = (c, y = 400, col) => { const b = y + 50; return P(`M166 ${y}L234 ${y}Q244 ${y + 26} 260 ${b}L140 ${b}Q156 ${y + 26} 166 ${y}Z`, col || c.fill, { o: ink(c.c1), w: 3 }) + fold(c, `M166 ${y + 4}Q160 ${y + 28} 148 ${b - 4}M234 ${y + 4}Q240 ${y + 28} 252 ${b - 4}`, .5, 2) + hi(`M170 ${y + 6}L228 ${y + 6}`, .18, 2); };
/* an undershirt panel showing through an open front (jackets, cardigans, coats) */
function openFront(c, bd, col, o = {}) {
  const w = o.w ?? 15, y = o.y ?? 352, top = o.nl === 'v' ? 'Q213 312 200 334Q187 312 176 292' : 'Q200 316 176 292';
  let s = clipTo(c, bd, P(`M176 292Q178 300 182 306Q${200 - w} 324 ${200 - w} ${y}L${200 - w} 480L${200 + w} 480L${200 + w} ${y}Q${200 + w} 324 218 306Q222 300 224 292${top}Z`, col, { o: ink(c.c1), w: 3 }) + shadeOver(c, [`M182 300L218 300L${200 + w} 480L${200 - w} 480Z`], { k: .18, at: .3 }));
  if (o.rib !== false) s += limb('M224 292' + (o.nl === 'v' ? NECK.v : NECK.crew), o.rib || shade(col, -.06), 5, { ow: 3 });
  return s;
}
/* notched lapels for blazers and coats */
const lapels = (col, w = 15, y = 352) => [-1, 1].map(s => P(`M${200 + s * 22} 290L${200 + s * (w + 1)} ${y}L${200 + s * (w + 16)} ${y - 30}L${200 + s * (w + 13)} ${y - 46}L${200 + s * (w + 22)} ${y - 52}L${200 + s * 34} 296Z`, col, { o: ink(col), w: 3 })).join('');
/* chest graphics, centred on (200, 374) */
const GFX = {
  bolt: c => P('M207 338L182 380L198 380L190 412L222 364L205 364L216 338Z', c.c2, { w: 3 }) + hi('M205 344L190 372', .4, 2.5),
  controller: c => P('M176 356Q178 346 190 348L210 348Q222 346 224 356L232 386Q234 398 222 396L212 384L188 384L178 396Q166 398 168 386Z', c.c2, { w: 3 }) +
    P('M180 361h6v-6h5v6h6v5h-6v6h-5v-6h-6z', shade(c.c2, -.55), { w: 0 }) + C(212, 361, 3.4, K.red, { w: 1.5 }) + C(219, 368, 3.4, K.cyan, { w: 1.5 }) + C(205, 368, 3.4, K.yellow, { w: 1.5 }) + C(212, 375, 3.4, K.green, { w: 1.5 }),
  star: c => P(starD(200, 376, 32, 14), c.c2, { w: 3 }) + P(starD(200, 376, 16, 7), shade(c.c2, .45), { w: 0, op: .6 }) + C(232, 346, 3, c.c2, { w: 1.5 }) + C(168, 400, 2.4, c.c2, { w: 1.5 }),
  planet: c => { const r = mix(c.c2, '#ffffff', .4); return L('M164 384Q200 366 236 366', ink(r), 8) + L('M164 384Q200 366 236 366', r, 4) + C(200, 374, 22, c.c2, { w: 3 }) + L('M184 362Q196 358 208 362M182 386Q198 392 214 386', shade(c.c2, -.25), 3, { op: .6 }) + L('M164 384Q174 392 200 388Q224 384 236 366', ink(r), 8) + L('M164 384Q174 392 200 388Q224 384 236 366', r, 4) + C(230, 346, 2.6, r, { w: 0 }) + C(170, 354, 2, r, { w: 0 }); },
  heart: c => pixels(['.XX.XX.', 'XWXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'], 200, 374, 9, { X: c.c2, W: mix(c.c2, '#ffffff', .6) }),
  wave: c => { const k = nid(c), lt = mix(c.c2, '#ffffff', .6); c.def(`<clipPath id="${k}"><circle cx="200" cy="374" r="30"/></clipPath>`); return C(200, 374, 30, lt, { o: ink(c.c2) }) + g(C(214, 360, 8, K.amber, { w: 0 }) + P('M166 410L166 384Q176 372 188 380Q200 388 212 380Q224 372 236 384L236 410Z', shade(c.c2, .25), { w: 2.5 }) + P('M166 410L166 396Q178 386 190 394Q202 402 214 394Q226 386 236 396L236 410Z', c.c2, { w: 2.5 }), `clip-path="url(#${k})"`) + C(200, 374, 30, 'none', { o: ink(c.c2), w: 3 }); },
  hoops: c => C(200, 374, 26, K.orange, { w: 3 }) + L('M174 374L226 374M200 348L200 400M182 355Q194 374 182 393M218 355Q206 374 218 393', ink(K.orange), 2.6) + hi('M184 358Q190 352 198 351', .45, 2.5),
  mountain: c => C(222, 352, 9, K.yellow, { w: 2 }) + P('M162 400L190 356L204 376L214 364L240 400Z', c.c2, { w: 3 }) + P('M183 367L190 356L197 367L192 364L188 368Z', '#ffffff', { w: 0 }) + L('M164 404L238 404', ink(c.c2), 3),
  slime: c => pixels(['...XXXX...', '..XXXXXX..', '.XXXXXXXXX', '.XOOXXOOXX', 'XXOKXXOKXX', 'XXXXXXXXXX', 'XXXXMMXXXX', '.XXXXXXXX.'], 200, 374, 7, { X: c.c2, O: '#ffffff', K: PF_DARK, M: shade(c.c2, -.5) }),
  headset: c => L('M172 380Q170 342 200 340Q230 342 228 380', ink(c.c2), 11) + L('M172 380Q170 342 200 340Q230 342 228 380', c.c2, 6) + P('M162 370Q162 362 170 362L176 362L176 394L170 394Q162 394 162 386Z', c.c2, { w: 3 }) + P('M238 370Q238 362 230 362L224 362L224 394L230 394Q238 394 238 386Z', c.c2, { w: 3 }) + L('M170 392Q174 408 194 408', ink(c.c2), 3) + C(196, 408, 3.5, K.lime, { w: 1.5 }),
};

/* ---------- registration helpers ---------- */
const T = (id, name, group, colors, def, draw, x = {}) => addAsset('top', Object.assign({ id, name, group, colors, pal: 'cloth', def: Object.assign({ pat: '' }, def), draw }, x));
const B = (id, name, group, colors, def, draw, x = {}) => addAsset('bottom', Object.assign({ id, name, group, colors, pal: 'cloth', def: Object.assign({ pat: '' }, def), draw }, x));
const S = (id, name, group, colors, def, draw, x = {}) => addAsset('shoes', Object.assign({ id, name, group, colors, pal: 'cloth', def, draw }, x));
const MA = ['Main', 'Accent'];

/* ==========================================================================
   Tops: T-shirts
   ========================================================================== */
const tee = (c, o = {}) => { const t = top(c, Object.assign({ sl: .4, nl: 'crew', rib: c.c2 }, o)); return t.s + tFolds(c) + fold(c, across(-1, .3, 44, .4), .35) + fold(c, across(1, .3, 44, .4), .35); };
T('tee', 'Classic tee', 'T-shirts', ['Main', 'Trim'], { c1: K.sky, c2: K.white }, c => tee(c), { pats: PT.tee });
T('vneck-tee', 'V-neck tee', 'T-shirts', ['Main', 'Trim'], { c1: K.white, c2: K.silver }, c => tee(c, { nl: 'v', skinV: 1 }), { pats: PT.tee });
T('ringer-tee', 'Ringer tee', 'T-shirts', ['Main', 'Ring'], { c1: K.cream, c2: K.crimson }, c => tee(c, { cuff: c.c2, ribW: 7 }), { pats: PT.tee });
T('raglan-tee', 'Raglan tee', 'T-shirts', ['Body', 'Sleeves'], { c1: K.white, c2: K.navy }, c => { const t = top(c, { sl: .62, sw0: 44, sw1: 39, sf: c.c2, nl: 'crew', rib: c.c2, sh: {} }); return t.s + clipTo(c, t.bd, [-1, 1].map(s => P(`M${200 + s * 20} 286Q${200 + s * 44} 320 ${200 + s * 74} 348L${200 + s * 110} 348L${200 + s * 110} 280Z`, c.c2, { o: ink(c.c2), w: 3 })).join('')) + P(t.bd, 'none', oc(c)) + limb('M224 292' + NECK.crew, c.c2, 6, { ow: 3.2 }) + tFolds(c) + sleeveFolds({ c1: c.c2 }, .5, 40); }, { pats: PT.tee });
T('longsleeve-tee', 'Long-sleeve tee', 'T-shirts', ['Main', 'Trim'], { c1: K.forest, c2: K.forest }, c => tee(c, { sl: .95, cuff: shade(c.c1, -.08) }) + sleeveFolds(c), { pats: PT.tee });
T('pocket-tee', 'Pocket tee', 'T-shirts', ['Main', 'Pocket'], { c1: K.mint, c2: K.navy }, c => tee(c, { rib: shade(c.c1, -.1) }) + pocket(220, 332, 28, 30, c.c2) + stitch('M223 338L245 338', shade(c.c2, .5), .6), { pats: PT.tee });
T('henley-tee', 'Henley', 'T-shirts', ['Main', 'Buttons'], { c1: K.cream, c2: K.brown }, c => tee(c, { sl: .95, cuff: shade(c.c1, -.06), rib: shade(c.c1, -.08) }) + P('M193 302L207 302L207 352Q200 356 193 352Z', c.c1, { o: ink(c.c1), w: 2.4 }) + [316, 330, 344].map(y => C(200, y, 3, c.c2, { w: 1.4 })).join('') + sleeveFolds(c), { pats: PT.tee });
T('layered-tee', 'Layered tee', 'T-shirts', ['Tee', 'Long sleeves'], { c1: K.red, c2: K.charcoal }, c => { const u = [-1, 1].map(s => P(tube(s, .3, .95, 38, 36), c.c2, { w: 3 }) + P(tube(s, .88, .95, 37.5, 37.5, 3, -3), shade(c.c2, -.12), { w: 2.6 }) + fold({ c1: c.c2 }, across(s, .7, 36, .5), .4)).join(''); return tee(c, { under: u }); }, { pats: PT.tee });
[['bolt-tee', 'Lightning tee', 'bolt', K.charcoal, K.yellow], ['star-tee', 'Star tee', 'star', K.navy, K.amber], ['planet-tee', 'Planet tee', 'planet', K.black, K.violet],
  ['wave-tee', 'Wave tee', 'wave', K.white, K.sky], ['hoops-tee', 'Hoops tee', 'hoops', K.sky, K.white], ['mountain-tee', 'Mountain tee', 'mountain', K.forest, K.slate]].forEach(([id, name, gfx, c1, c2]) =>
  T(id, name, 'T-shirts', ['Main', 'Graphic'], { c1, c2 }, c => tee(c, { rib: shade(c.c1, -.1) }) + GFX[gfx](c), { pats: [] }));

/* ---------- hoodies ---------- */
function hoodie(c, o = {}) {
  const h = hood(c, c.fill), cuff = shade(c.c1, -.07);
  const t = top(c, Object.assign({ sl: .95, sw0: 46, sw1: 40, ex: 5, hem: 466, hx: 2, nl: 'crew', cuff, cuffL: .09, hemBand: { h: 14, col: cuff, rib: 1 } }, o));
  return { back: h.back, body: t.s + (o.mid || '') + (o.pocket === false ? '' : kanga(c, 400)) + tFolds(c, 452) + sleeveFolds(c, .6, 44) + h.front + (o.zip ? '' : strings(o.str || c.c2)) + (o.after || '') };
}
T('hoodie', 'Pullover hoodie', 'Hoodies', ['Main', 'Strings'], { c1: K.slate, c2: K.white }, c => hoodie(c), { pats: PT.jacket });
T('zip-hoodie', 'Zip hoodie', 'Hoodies', ['Main', 'Zip'], { c1: K.crimson, c2: K.silver }, c => hoodie(c, { zip: 1, pocket: false, after: zip(334, 470, c.c2) + [-1, 1].map(s => P(`M${200 + s * 26} 404L${200 + s * 50} 400L${200 + s * 54} 446L${200 + s * 32} 448Z`, c.fill, { o: ink(c.c1), w: 2.6 })).join('') + strings(c.c2) }), { pats: PT.jacket });
T('two-tone-hoodie', 'Two-tone hoodie', 'Hoodies', ['Body', 'Sleeves'], { c1: K.violet, c2: K.charcoal }, c => hoodie(c, { sf: c.c2, str: K.white }), { pats: PT.jacket });
T('fleece-hoodie', 'Cozy fleece hoodie', 'Hoodies', ['Main', 'Yoke'], { c1: K.cream, c2: K.brown }, c => hoodie(c, { str: c.c2, mid: clipTo(c, [bodyD({ ex: 5, hem: 466, hx: 2 }), tube(-1, 0, .95, 46, 40), tube(1, 0, .95, 46, 40)], P('M60 280L340 280L340 336Q200 350 60 336Z', c.c2, { o: ink(c.c2), w: 3 })) }), { pats: PT.knit });

/* ---------- sweatshirts and sweaters ---------- */
const sweat = (c, o = {}) => { const cuff = o.cuffC || shade(c.c1, -.07); const t = top(c, Object.assign({ sl: .95, sw0: 45, sw1: 39, ex: 3, hem: 462, nl: 'crew', rib: cuff, ribW: 8, cuff, cuffL: .09, hemBand: { h: 13, col: cuff, rib: 1 } }, o)); return t.s + tFolds(c, 449) + sleeveFolds(c, .6, 42); };
T('sweatshirt', 'Crew sweatshirt', 'Sweaters', ['Main', 'Rib'], { c1: K.grey, c2: K.grey }, c => sweat(c, { cuffC: shade(c.c2, -.07) }) + P('M193 306L207 306L200 318Z', shade(c.c2, -.1), { w: 2 }), { pats: PT.knit });
T('quarter-zip', 'Quarter-zip', 'Sweaters', ['Main', 'Collar'], { c1: K.navy, c2: K.navy }, c => sweat(c, { nl: 'closed', rib: null }) + standCollar(shade(c.c2, -.05), 22) + zip(272, 340, K.silver), { pats: PT.knit });
T('turtleneck', 'Turtleneck', 'Sweaters', ['Main'], { c1: K.black }, c => sweat(c, { nl: 'closed', rib: null, sw0: 42, sw1: 37, ex: 0 }) + P('M174 302L174 262Q200 272 226 262L226 302Q200 312 174 302Z', shade(c.c1, -.04), oc(c)) + L('M176 276Q200 286 224 276', shade(c.c1, -.3), 2, { op: .6 }) + ribs(180, 220, 264, 300, shade(c.c1, -.35), 6), { pats: PT.knit });
T('cable-knit', 'Cable-knit sweater', 'Sweaters', ['Main'], { c1: K.cream }, c => { const k = shade(c.c1, -.25); let cab = ''; for (const x of [158, 200, 242]) { let d = ''; for (let y = 318; y < 446; y += 16) d += `M${x - 7} ${y}Q${x} ${y + 4} ${x + 7} ${y + 12}M${x + 7} ${y}Q${x} ${y + 4} ${x - 7} ${y + 12}`; cab += L(d, k, 2.4, { op: .7 }) + L(`M${x - 13} 312L${x - 13} 448M${x + 13} 312L${x + 13} 448`, k, 1.6, { op: .5 }); } return sweat(c) + clipTo(c, bodyD({ ex: 3, hem: 449, nl: 'crew' }), cab); }, { pats: ['solid', 'stripes', 'checks'] });
T('knit-sweater', 'Chunky knit', 'Sweaters', ['Main', 'Stripe'], { c1: K.forest, c2: K.cream }, c => sweat(c) + clipTo(c, bodyD({ ex: 3, hem: 449, nl: 'crew' }), rect(80, 360, 240, 10, c.c2) + rect(80, 376, 240, 4, c.c2) + L('M80 360L320 360M80 370L320 370', ink(c.c2), 1.4, { op: .5 })) + [-1, 1].map(s => P(tube(s, .55, .6, 41, 41, 2, -2), c.c2, { w: 2 })).join(''), { pats: PT.knit });
T('cardigan', 'Cardigan', 'Sweaters', ['Main', 'Tee'], { c1: K.mint, c2: K.white }, c => { const cuff = shade(c.c1, -.07), t = top(c, { sl: .95, sw0: 44, sw1: 38, ex: 3, hem: 464, nl: 'crew', cuff, cuffL: .09, hemBand: { h: 12, col: cuff, rib: 1 } }); return t.s + openFront(c, t.bd, c.c2, { w: 13, nl: 'v' }) + [-1, 1].map(s => L(`M${200 + s * 22} 292Q${200 + s * 14} 330 ${200 + s * 14} 352L${200 + s * 14} 466`, ink(c.c1), 8) + L(`M${200 + s * 22} 292Q${200 + s * 14} 330 ${200 + s * 14} 352L${200 + s * 14} 466`, cuff, 4.5)).join('') + [366, 392, 418, 444].map(y => C(186, y, 3.2, shade(c.c1, .55), { w: 1.6 })).join('') + pocket(146, 410, 26, 26, c.fill, null, ink(c.c1)) + pocket(228, 410, 26, 26, c.fill, null, ink(c.c1)) + tFolds(c, 450) + sleeveFolds(c, .6, 42); }, { pats: PT.knit });
T('sweater-vest', 'Sweater vest', 'Sweaters', ['Vest', 'Shirt'], { c1: K.navy, c2: K.white }, c => { const u = top({ ...c, c1: c.c2, fill: c.c2 }, { sl: .95, sw0: 42, sw1: 37, nl: 'closed', cuff: shade(c.c2, -.05) }).s + sleeveFolds({ c1: c.c2 }, .6, 40); const vb = tankD({ st: 156, nd: 352, hem: 462 }); return u + P(vb, c.fill, oc(c)) + shadeOver(c, [vb]) + clipTo(c, vb, rect(60, 450, 280, 20, shade(c.c1, -.08)) + ribs(110, 290, 450, 466, shade(c.c1, -.35))) + P(vb, 'none', oc(c)) + limb('M222 292Q200 352 178 292', shade(c.c1, -.05), 6, { ow: 3 }) + armhole(156).map(d => limb(d, shade(c.c1, -.05), 6, { ow: 3 })).join('') + collar(c.c2) + tFolds(c, 452); }, { pats: PT.knit });

/* ---------- shirts ---------- */
const shirt = (c, o = {}) => { const cuff = o.cuffC || c.c1; const t = top(c, Object.assign({ sl: .95, sw0: 43, sw1: 37, nl: 'closed', cuff: o.sl === .4 ? null : cuff, cuffL: .08, hem: 462, hc: 8 }, o)); return t.s + placket(c, 306, 460, c.c1, 5, o.btn) + collar(o.colC || cuff) + tFolds(c) + (t.sl > .6 ? sleeveFolds(c, .62, 40) : '') + (o.pk ? pocket(220, 336, 26, 28, c.fill, null, ink(c.c1)) + L('M220 342L246 342', ink(c.c1), 1.6, { op: .5 }) : ''); };
T('button-up', 'Button-up shirt', 'Shirts', ['Main', 'Buttons'], { c1: K.ice, c2: K.white }, c => shirt(c, { btn: c.c2, pk: 1 }), { pats: PT.shirt });
T('short-sleeve-shirt', 'Short-sleeve shirt', 'Shirts', ['Main', 'Buttons'], { c1: K.blush, c2: K.white }, c => shirt(c, { sl: .4, sw1: 42, btn: c.c2 }) + fold(c, across(-1, .3, 44, .4), .35), { pats: PT.shirt });
T('flannel', 'Flannel shirt', 'Shirts', ['Main', 'Check'], { c1: K.crimson, c2: K.black, pat: 'plaid' }, c => shirt(c, { pk: 1, btn: K.cream }) + pocket(154, 336, 26, 28, c.fill, null, ink(c.c1)) + L('M154 342L180 342', ink(c.c1), 1.6, { op: .5 }), { pats: PT.shirt });
T('polo', 'Polo shirt', 'Shirts', ['Main', 'Collar'], { c1: K.green, c2: K.white }, c => { const t = top(c, { sl: .4, sw1: 42, nl: 'closed', cuff: c.c2, cuffL: .06 }); return t.s + P('M192 300L208 300L208 344Q200 348 192 344Z', c.fill, { o: ink(c.c1), w: 2.4 }) + C(200, 316, 2.8, c.c2, { w: 1.4 }) + C(200, 332, 2.8, c.c2, { w: 1.4 }) + collar(c.c2) + tFolds(c); }, { pats: ['solid', 'stripes', 'checks', 'pinstripe'] });
T('overshirt', 'Overshirt', 'Shirts', ['Main', 'Tee'], { c1: K.tan, c2: K.charcoal }, c => { const t = top(c, { sl: .95, sw0: 46, sw1: 40, ex: 4, hem: 466, nl: 'crew', cuff: c.c1, cuffL: .08 }); return t.s + openFront(c, t.bd, c.c2, { w: 16 }) + [-1, 1].map(s => P(`M${200 + s * 22} 291L${200 + s * 16} 330L${200 + s * 16} 466`, 'none', { o: ink(c.c1), w: 3 }) + P(`M${200 + s * 22} 288L${200 + s * 36} 296L${200 + s * 22} 316Z`, c.c1, { o: ink(c.c1), w: 2.6 })).join('') + pocket(148, 340, 28, 30, c.fill, c.c1, ink(c.c1)) + pocket(224, 340, 28, 30, c.fill, c.c1, ink(c.c1)) + tFolds(c) + sleeveFolds(c, .62, 44); }, { pats: PT.shirt });
T('camp-shirt', 'Camp collar shirt', 'Shirts', ['Main', 'Accent'], { c1: K.cream, c2: K.forest, pat: 'stripes' }, c => shirt(c, { sl: .4, sw1: 43, btn: c.c1, colC: c.c1 }), { pats: PT.shirt });

/* ---------- jackets ---------- */
const jacket = (c, o = {}) => top(c, Object.assign({ sl: .95, sw0: 48, sw1: 41, ex: 6, hem: 464, hx: 2, nl: 'closed' }, o));
T('bomber', 'Bomber jacket', 'Jackets', ['Main', 'Rib'], { c1: K.pine, c2: K.charcoal }, c => { const t = jacket(c, { cuff: c.c2, cuffL: .1, hemBand: { h: 16, col: c.c2, rib: 1 } }); return t.s + standCollar(c.c2, 18) + ribs(176, 224, 278, 300, shade(c.c2, -.4), 6) + zip(300, 462) + [-1, 1].map(s => L(`M${200 + s * 40} 400Q${200 + s * 46} 420 ${200 + s * 44} 440`, ink(c.c1), 2.6)).join('') + P('M90 340l20 -4l3 16l-20 4z', c.c2, { w: 2 }) + tFolds(c, 446) + sleeveFolds(c, .58, 46) + fold(c, 'M174 314Q190 330 192 350M226 314Q210 330 208 350', .35); }, { pats: PT.jacket });
T('varsity', 'Varsity jacket', 'Jackets', ['Body', 'Sleeves'], { c1: K.navy, c2: K.cream }, c => { const rib = (col) => ({ h: 16, col, rib: 1 }); const t = jacket(c, { sf: c.c2, cuff: c.c1, cuffL: .1, hemBand: rib(c.c1) }); return t.s + clipTo(c, t.bd, L('M100 452L300 452', c.c2, 2.6)) + standCollar(c.c1, 16) + L('M172 287Q200 300 228 287', c.c2, 2.4) + [330, 360, 390, 420, 446].map(y => C(206, y, 3.4, c.c2, { w: 1.6 })).join('') + L('M200 300L200 462', ink(c.c1), 2.6) + P(starD(232, 344, 15, 7), c.c2, { o: ink(c.c2) }) + P(starD(232, 344, 8, 4), c.c1, { w: 0 }) + [-1, 1].map(s => L(across(s, .78, 42, .5), c.c1, 3) + L(across(s, .82, 42, .5), c.c1, 3)).join('') + tFolds(c, 446) + sleeveFolds({ c1: c.c2 }, .58, 46); }, { pats: ['solid', 'checks', 'stripes'] });
T('denim-jacket', 'Denim jacket', 'Jackets', ['Denim', 'Tee'], { c1: K.sky, c2: K.white }, c => { const t = jacket(c, { nl: 'crew', cuff: c.c1, cuffL: .1, hemBand: { h: 14, col: c.c1 } }); const st = shade(K.amber, -.05); return t.s + clipTo(c, t.bd, stitch('M100 448L300 448', st)) + openFront(c, t.bd, c.c2, { w: 16 }) + [-1, 1].map(s => P(`M${200 + s * 22} 288L${200 + s * 42} 294L${200 + s * 24} 320Z`, c.c1, { o: ink(c.c1), w: 2.8 }) + L(`M${200 + s * 22} 291L${200 + s * 16} 330L${200 + s * 16} 466`, ink(c.c1), 3) + pocket(200 + s * 40 - 13, 338, 26, 26, c.c1, c.c1) + C(200 + s * 40, 343, 2.6, K.silver, { w: 1.2 }) + stitch(`M${200 + s * 24} 330L${200 + s * 24} 440`, st) + stitch(`M${200 + s * 74} 330L${200 + s * 26} 330`, st)).join('') + tFolds(c, 446) + sleeveFolds(c, .6, 46); }, { pats: ['solid', 'stripes', 'stars'] });
T('windbreaker', 'Windbreaker', 'Jackets', ['Main', 'Block'], { c1: K.sky, c2: K.yellow }, c => { const t = jacket(c, { cuff: shade(c.c1, -.1), cuffL: .07 }); return t.s + clipTo(c, t.sleeves.concat(t.bd), P('M60 352L340 314L340 352L60 392Z', c.c2, { o: ink(c.c2), w: 3 }) + shadeOver(c, ['M60 352L340 314L340 352L60 392Z'], { k: .22 })) + standCollar(shade(c.c1, -.05), 22) + zip(280, 462) + clipTo(c, t.bd, L('M100 448L300 448', ink(c.c1), 2.2, { op: .6 })) + tFolds(c, 448) + sleeveFolds(c, .6, 46); }, { pats: PT.jacket });
T('puffer', 'Puffer jacket', 'Jackets', ['Main', 'Lining'], { c1: K.orange, c2: K.charcoal }, c => { const t = jacket(c, { puff: 6, ex: 10, hem: 468, hx: 4 }); let q = ''; for (const y of [336, 368, 400, 432]) q += `M100 ${y}Q150 ${y + 6} 200 ${y}Q250 ${y + 6} 300 ${y}`; const sq = [-1, 1].map(s => [.32, .52, .72].map(k => across(s, k, 52, .5)).join('')).join(''); return t.s + clipTo(c, t.bd, L(q, ink(c.c1), 2.6, { op: .7 }) + L(q.replace(/(\d+) (\d+)/g, (m, x, y) => x + ' ' + (+y + 5)), '#ffffff', 3, { op: .18 })) + L(sq, ink(c.c1), 2.4, { op: .7 }) + standCollar(c.fill, 24) + zip(280, 466, c.c2) + tFolds(c, 456); }, { pats: PT.jacket });
T('coach-jacket', 'Snap jacket', 'Jackets', ['Main', 'Snaps'], { c1: K.black, c2: K.white }, c => { const t = jacket(c, { nl: 'crew', cuff: shade(c.c1, .05), cuffL: .06 }); return t.s + collar(c.c1, 2) + L('M200 304L200 462', ink(c.c1), 2.8) + [326, 356, 386, 416, 446].map(y => C(205, y, 3.2, c.c2, { w: 1.4 })).join('') + tFolds(c, 448) + sleeveFolds(c, .6, 46) + hi('M150 316Q140 350 146 380', .2, 4); }, { pats: PT.jacket });

/* ---------- jerseys (tank style; numbers only from the approved list) ---------- */
const JERSEY = [['1', K.red, K.white], ['3', K.navy, K.amber], ['7', K.forest, K.white], ['10', K.purple, K.yellow], ['11', K.white, K.blue], ['23', K.crimson, K.white], ['30', K.sky, K.white], ['0', K.black, K.lime]];
function jersey(c, num) {
  const bd = tankD({ st: 160, nd: 330 }), out = oc(c);
  return P(bd, c.fill, out) + shadeOver(c, [bd]) + clipTo(c, bd, rect(118, 340, 12, 130, c.c2) + rect(270, 340, 12, 130, c.c2) + L('M134 340L134 470M266 340L266 470', ink(c.c2), 2, { op: .5 })) + P(bd, 'none', out) +
    limb('M222 292Q200 330 178 292', c.c2, 6, { ow: 3.2 }) + armhole(160).map(d => limb(d, c.c2, 6, { ow: 3.2 })).join('') +
    numeral(num, 200, 392, 50, c.c2, ink(c.c1)) + fold(c, 'M150 428Q158 440 156 456M248 424Q240 440 244 456', .45);
}
JERSEY.forEach(([n, c1, c2]) => T('jersey-' + n, 'Jersey #' + n, 'Jerseys', ['Main', 'Trim'], { c1, c2 }, c => jersey(c, n), { pats: [], tags: ['basketball', 'number'] }));

/* ---------- sportswear ---------- */
T('track-jacket', 'Track jacket', 'Sportswear', ['Main', 'Stripes'], { c1: K.blue, c2: K.white }, c => { const t = jacket(c, { ex: 3, cuff: shade(c.c1, -.08), cuffL: .07, hemBand: { h: 12, col: shade(c.c1, -.08) } }); return t.s + [-1, 1].map(s => { const d = Array.from({ length: 9 }, (_, i) => armPt(s, .05 + i * .11)).map(p => [p[0] + s * -16, p[1]]); return L(smooth(d, false), c.c2, 4.5) + L(smooth(d.map(p => [p[0] + s * 8, p[1]]), false), c.c2, 4.5); }).join('') + standCollar(c.fill, 22) + zip(280, 462) + tFolds(c, 448); }, { pats: ['solid', 'chevron', 'pixel', 'lightning'] });
T('soccer-kit', 'Football kit top', 'Sportswear', ['Main', 'Panels'], { c1: K.cyan, c2: K.navy }, c => { const t = top(c, { sl: .4, sw1: 42, nl: 'v', skinV: 1, cuff: c.c2, cuffL: .07 }); return t.s + clipTo(c, t.bd, rect(118, 330, 16, 140, c.c2) + rect(266, 330, 16, 140, c.c2)) + P(t.bd, 'none', oc(c)) + limb('M224 292' + NECK.v, c.c2, 7, { ow: 3.2 }) + tFolds(c); }, { pats: ['solid', 'stripes', 'chevron', 'pinstripe'] });
T('running-top', 'Running top', 'Sportswear', ['Main', 'Reflect'], { c1: K.pink, c2: K.lime }, c => { const t = top(c, { sl: .95, sw0: 40, sw1: 35, nl: 'crew', rib: shade(c.c1, -.1), cuff: shade(c.c1, -.1), cuffL: .05 }); return t.s + clipTo(c, t.bd, P('M60 396L340 352L340 362L60 406Z', c.c2, { w: 0 })) + [-1, 1].map(s => L(across(s, .78, 36, .55), c.c2, 3.4)).join('') + L('M142 330Q138 380 140 440M258 330Q262 380 260 440', shade(c.c1, -.25), 1.8, { op: .5 }) + tFolds(c) + sleeveFolds(c, .6, 36); }, { pats: ['solid', 'chevron', 'waves', 'lightning'] });
T('training-tee', 'Training tee', 'Sportswear', ['Main', 'Panel'], { c1: K.charcoal, c2: K.cyan }, c => { const t = top(c, { sl: .38, sw1: 41, nl: 'crew', rib: c.c2 }); return t.s + [-1, 1].map(s => L(Array.from({ length: 5 }, (_, i) => armPt(s, .02 + i * .085)).map((p, i) => (i ? 'L' : 'M') + f1(p[0] + s * -6) + ' ' + f1(p[1])).join(''), c.c2, 4)).join('') + clipTo(c, t.bd, L('M128 340Q140 400 136 470M272 340Q260 400 264 470', c.c2, 5)) + tFolds(c); }, { pats: ['solid', 'pixel', 'chevron'] });

/* ---------- coats ---------- */
T('parka', 'Parka', 'Coats', ['Main', 'Trim'], { c1: K.pine, c2: K.cream }, c => { const h = hood(c, c.fill); const fur = P(smooth([[140, 314], [120, 284], [124, 246], [154, 220], [200, 210], [246, 220], [276, 246], [280, 284], [260, 314], [250, 300], [262, 280], [256, 256], [236, 240], [200, 232], [164, 240], [144, 256], [138, 280], [150, 300]]), c.c2, { o: ink(c.c2) }); const t = jacket(c, { sw0: 50, sw1: 43, ex: 9, hem: 504, hx: 6, cuff: shade(c.c1, -.1), cuffL: .08 }); return { back: h.back + fur, body: t.s + P('M190 300L210 300L210 504L190 504Z', c.fill, oc(c)) + [330, 370, 410, 450, 486].map(y => C(200, y, 3, shade(c.c1, -.35), { w: 0 })).join('') + pocket(140, 438, 38, 34, c.fill, c.fill, ink(c.c1)) + pocket(222, 438, 38, 34, c.fill, c.fill, ink(c.c1)) + L('M134 420Q200 428 266 420', ink(c.c1), 2.2, { op: .6 }) + h.front + L('M156 298Q160 324 200 336Q240 324 244 298', c.c2, 6, { op: .9 }) + sleeveFolds(c, .58, 48) + fold(c, 'M150 470Q156 486 154 500M250 466Q244 484 246 500', .45) }; }, { pats: PT.coat });
T('long-coat', 'Wool coat', 'Coats', ['Main', 'Inner'], { c1: K.tan, c2: K.charcoal }, c => { const t = jacket(c, { sw0: 46, sw1: 40, ex: 6, hem: 508, hx: 8, nl: 'crew', cuff: c.c1, cuffL: .09 }); return t.s + openFront(c, t.bd, c.c2, { w: 12, y: 340, rib: false }) + P(t.bd, 'none', oc(c)) + lapels(c.c1, 12, 350) + [376, 410].map(y => C(222, y, 4, shade(c.c1, -.35), { w: 1.4 }) + C(178, y, 4, shade(c.c1, -.35), { w: 1.4 })).join('') + L('M140 440L168 440M232 440L260 440', ink(c.c1), 2.4) + fold(c, 'M156 470Q162 490 160 506M244 470Q238 490 240 506', .45) + sleeveFolds(c, .6, 44); }, { pats: PT.coat });
T('duffle-coat', 'Toggle coat', 'Coats', ['Main', 'Toggles'], { c1: K.navy, c2: K.tan }, c => { const h = hood(c, c.fill); const t = jacket(c, { sw0: 48, sw1: 42, ex: 7, hem: 500, hx: 6, cuff: c.c1, cuffL: .08 }); return { back: h.back, body: t.s + L('M200 304L200 500', ink(c.c1), 2.8) + [338, 380, 422].map(y => L(`M186 ${y}L214 ${y}`, ink(c.c2), 2) + P(`M193 ${y - 4}h14q3 4 0 8h-14q-3 -4 0 -8z`, c.c2, { w: 1.8 })).join('') + pocket(140, 430, 38, 36, c.fill, null, ink(c.c1)) + pocket(222, 430, 38, 36, c.fill, null, ink(c.c1)) + h.front + sleeveFolds(c, .6, 46) }; }, { pats: PT.coat });
T('raincoat', 'Raincoat', 'Coats', ['Main', 'Snaps'], { c1: K.yellow, c2: K.slate }, c => { const h = hood(c, c.fill); const t = jacket(c, { sw0: 48, sw1: 42, ex: 7, hem: 498, hx: 7, cuff: shade(c.c1, -.06), cuffL: .07, sh: { h: .28 } }); return { back: h.back, body: t.s + P('M190 300L210 300L210 498L190 498Z', c.fill, oc(c)) + [330, 372, 414, 456].map(y => C(200, y, 3.6, c.c2, { w: 1.6 })).join('') + pocket(140, 424, 36, 34, c.fill, c.fill, ink(c.c1)) + pocket(224, 424, 36, 34, c.fill, c.fill, ink(c.c1)) + h.front + hi('M146 320Q140 360 146 420', .4, 5) + hi('M110 330Q104 360 106 390', .35, 4) + sleeveFolds(c, .6, 46) }; }, { pats: ['solid', 'dots', 'stars'] });

/* ---------- gaming ---------- */
T('controller-tee', 'Controller tee', 'Gaming', ['Main', 'Graphic'], { c1: K.violet, c2: K.white }, c => tee(c, { rib: shade(c.c1, -.1) }) + GFX.controller(c), { pats: [] });
T('pixel-heart-tee', 'Pixel heart tee', 'Gaming', ['Main', 'Graphic'], { c1: K.white, c2: K.red }, c => tee(c, { rib: shade(c.c1, -.1) }) + GFX.heart(c), { pats: [] });
T('pixel-tee', 'Pixel buddy tee', 'Gaming', ['Main', 'Graphic'], { c1: K.charcoal, c2: K.green }, c => tee(c, { rib: c.c2 }) + GFX.slime(c), { pats: [], unlock: { kind: 'play', label: 'Play 3 different games' } });
T('arcade-jacket', 'Arcade jacket', 'Gaming', ['Main', 'Neon'], { c1: K.black, c2: K.cyan }, c => { const t = jacket(c, { cuff: c.c2, cuffL: .06, hemBand: { h: 12, col: c.c2 } }); const zz = 'M60 372L96 360L124 376L152 360L180 376L208 360L236 376L264 360L292 376L320 360L350 372'; return t.s + clipTo(c, t.sleeves.concat(t.bd), L(zz, ink(c.c2), 8) + L(zz, c.c2, 4.5) + L(zz.replace(/(\d+) (\d+)/g, (m, x, y) => x + ' ' + (+y + 14)), K.pink, 3.5)) + standCollar(c.fill, 20) + L('M174 288Q200 296 226 288', c.c2, 2.6) + zip(282, 462, c.c2) + pixels(['X.X', '.X.', 'X.X'], 234, 336, 4, { X: c.c2 }) + tFolds(c, 448) + sleeveFolds(c, .62, 46); }, { pats: ['solid', 'pixel', 'lightning'], unlock: { kind: 'discover', label: 'Discover 5 new games' } });
T('headset-hoodie', 'Headset hoodie', 'Gaming', ['Main', 'Graphic'], { c1: K.navy, c2: K.cyan }, c => hoodie(c, { pocket: false, after: trf(GFX.headset(c), 'translate(0 22)') }), { pats: [], unlock: { kind: 'challenge', label: 'Complete a weekly challenge' } });
T('galaxy-hoodie', 'Galaxy hoodie', 'Gaming', ['Main', 'Stars'], { c1: K.navy, c2: K.ice, pat: 'stars' }, c => hoodie(c), { pats: ['stars', 'solid', 'swirl'], unlock: { kind: 'achievement', label: 'Earn 15 achievements' } });

/* ---------- Pulsebox merch ---------- */
T('pf-tee', 'Pulsebox tee', 'Pulsebox', ['Main', 'Trim'], { c1: K.black, c2: K.lime }, c => tee(c, { rib: c.c2 }) + pfMark(200, 370, 50), { pats: [] });
T('pf-longsleeve', 'Pulsebox long sleeve', 'Pulsebox', ['Main', 'Trim'], { c1: K.white, c2: K.pink }, c => tee(c, { sl: .95, cuff: c.c2, rib: c.c2 }) + sleeveFolds(c) + pfMark(236, 340, 26) + [-1, 1].map(s => L(across(s, .72, 38, .52), c.c2, 3.5)).join(''), { pats: [] });
T('pf-hoodie', 'Pulsebox hoodie', 'Pulsebox', ['Main', 'Strings'], { c1: K.black, c2: K.lime }, c => hoodie(c, { pocket: false, after: pfMark(200, 400, 44) }), { pats: [], unlock: { kind: 'play', label: 'Play 10 different games' } });
T('pf-varsity', 'Pulsebox varsity', 'Pulsebox', ['Body', 'Sleeves'], { c1: K.black, c2: K.lime }, c => { const t = jacket(c, { sf: c.c2, cuff: c.c1, cuffL: .1, hemBand: { h: 16, col: c.c1, rib: 1 } }); return t.s + clipTo(c, t.bd, L('M100 452L300 452', K.pink, 2.6)) + standCollar(c.c1, 16) + L('M172 287Q200 300 228 287', K.pink, 2.4) + L('M200 300L200 462', ink(c.c1), 2.6) + [330, 360, 390, 420, 446].map(y => C(206, y, 3.4, K.white, { w: 1.6 })).join('') + pfMark(234, 346, 30) + [-1, 1].map(s => L(across(s, .78, 42, .5), K.pink, 3) + L(across(s, .82, 42, .5), c.c1, 3)).join('') + tFolds(c, 446) + sleeveFolds({ c1: c.c2 }, .58, 46); }, { pats: [], unlock: { kind: 'milestone', label: 'Play 25 games' } });
T('pf-track', 'Pulsebox track top', 'Pulsebox', ['Main', 'Stripes'], { c1: K.charcoal, c2: K.cyan }, c => { const t = jacket(c, { ex: 3, cuff: shade(c.c1, -.1), cuffL: .07, hemBand: { h: 12, col: shade(c.c1, -.1) } }); return t.s + [-1, 1].map(s => { const d = Array.from({ length: 9 }, (_, i) => armPt(s, .05 + i * .11)).map(p => [p[0] - s * 14, p[1]]); return L(smooth(d, false), c.c2, 4.5) + L(smooth(d.map(p => [p[0] + s * 8, p[1]]), false), K.pink, 4.5); }).join('') + standCollar(c.fill, 22) + zip(280, 462, PF_LIME) + pfMark(234, 342, 24) + tFolds(c, 448); }, { pats: [], unlock: { kind: 'achievement', label: 'Earn 5 achievements' } });

/* ---------- school-friendly ---------- */
T('school-sweater', 'School V-neck sweater', 'School', ['Sweater', 'Shirt'], { c1: K.crimson, c2: K.white }, c => { const cuff = shade(c.c1, -.07); const t = top(c, { sl: .95, sw0: 44, sw1: 38, ex: 3, hem: 462, nl: 'deepv', cuff, cuffL: .09, hemBand: { h: 13, col: cuff, rib: 1 }, inner: '' }); return t.s + P('M176 291L224 291L214 322L200 350L186 322Z', c.c2, { o: ink(c.c2), w: 2.4 }) + collar(c.c2) + limb('M224 292' + NECK.deepv, cuff, 7, { ow: 3.2 }) + tFolds(c, 449) + sleeveFolds(c, .6, 42); }, { pats: ['solid', 'stripes', 'checks'] });
T('blazer', 'Smart blazer', 'School', ['Main', 'Shirt'], { c1: K.navy, c2: K.white }, c => { const t = jacket(c, { sw0: 45, sw1: 39, ex: 4, hem: 470, hx: 3, nl: 'crew', cuff: c.c1, cuffL: .06 }); return t.s + openFront(c, t.bd, c.c2, { w: 12, y: 380, rib: false }) + L('M200 304L200 470', shade(c.c2, -.25), 1.6) + collar(c.c2) + P(t.bd, 'none', oc(c)) + lapels(c.c1, 12, 378) + C(208, 404, 3.6, shade(c.c1, .4), { w: 1.4 }) + C(208, 436, 3.6, shade(c.c1, .4), { w: 1.4 }) + L('M142 436L170 436M230 436L258 436M232 340L254 340', ink(c.c1), 2.4) + sleeveFolds(c, .6, 42) + fold(c, 'M150 446Q156 458 154 468', .4); }, { pats: ['solid', 'pinstripe', 'checks', 'plaid'] });
T('lab-coat', 'Lab coat', 'School', ['Coat', 'Tee'], { c1: K.white, c2: K.sky }, c => { const t = jacket(c, { sw0: 46, sw1: 40, ex: 6, hem: 510, hx: 8, nl: 'crew', cuff: c.c1, cuffL: .07 }); return t.s + openFront(c, t.bd, c.c2, { w: 14, y: 360 }) + P(t.bd, 'none', oc(c)) + lapels(c.c1, 14, 362) + pocket(140, 442, 34, 32, c.c1, null) + pocket(226, 442, 34, 32, c.c1, null) + pocket(228, 352, 22, 24, c.c1, null) + L('M233 350L233 340M240 350L240 338', K.blue, 3) + sleeveFolds(c, .6, 44) + fold(c, 'M156 470Q162 490 160 506M244 470Q238 490 240 506', .4); }, { pats: [] });
T('school-polo', 'School polo', 'School', ['Main', 'Collar'], { c1: K.white, c2: K.navy }, c => { const t = top(c, { sl: .4, sw1: 42, nl: 'closed', cuff: c.c2, cuffL: .05 }); return t.s + P('M192 300L208 300L208 344Q200 348 192 344Z', c.c1, { o: ink(c.c1), w: 2.4 }) + C(200, 316, 2.8, c.c2, { w: 1.4 }) + C(200, 332, 2.8, c.c2, { w: 1.4 }) + collar(c.c1) + L('M180 288L200 302L220 288', c.c2, 2) + tFolds(c); }, { pats: ['solid'] });

/* ---------- more free basics (tank top is seasonal) ---------- */
T('stripe-longsleeve', 'Breton long sleeve', 'T-shirts', ['Main', 'Stripe'], { c1: K.white, c2: K.navy, pat: 'stripes' }, c => tee(c, { sl: .95, nl: 'scoop', rib: c.c1 === c.c2 ? shade(c.c1, -.1) : c.c1, cuff: c.c1 }) + sleeveFolds(c), { pats: PT.tee });
T('sport-hoodie', 'Sport hoodie', 'Hoodies', ['Main', 'Stripe'], { c1: K.red, c2: K.white }, c => hoodie(c, { after: [-1, 1].map(s => L(across(s, .46, 46, .5), c.c2, 4) + L(across(s, .52, 46, .5), c.c2, 4)).join('') }), { pats: ['solid', 'chevron', 'stripes'] });

/* ==========================================================================
   Seasonal tops
   ========================================================================== */
T('holiday-sweater', 'Snowflake sweater', 'Seasonal', ['Main', 'Knit'], { c1: K.crimson, c2: K.forest }, c => {
  const bd = bodyD({ ex: 3, hem: 449, nl: 'crew' }), wh = K.white, tree = (x, y) => P(`M${x} ${y - 14}L${x + 10} ${y + 2}L${x + 4} ${y + 2}L${x + 4} ${y + 6}L${x - 4} ${y + 6}L${x - 4} ${y + 2}L${x - 10} ${y + 2}Z`, c.c2, { w: 1.8 });
  const flake = (x, y, r) => L(`M${x - r} ${y}L${x + r} ${y}M${x - r * .5} ${y - r * .86}L${x + r * .5} ${y + r * .86}M${x - r * .5} ${y + r * .86}L${x + r * .5} ${y - r * .86}`, wh, 2.6);
  let zz = ''; for (let x = 96; x < 304; x += 10) zz += `${x === 96 ? 'M' : 'L'}${x} ${x % 20 ? 336 : 330}`; let zz2 = zz.replace(/ 33(\d)/g, (m, d) => ' ' + (d === '6' ? 418 : 412));
  return sweat(c, { cuffC: c.c2, rib: c.c2 }) + clipTo(c, bd, rect(80, 348, 240, 56, wh) + L(zz, wh, 3) + L(zz2, wh, 3) + [150, 200, 250].map(x => tree(x, 375)).join('') + [125, 175, 225, 275].map(x => C(x, 372, 3, K.red, { w: 0 })).join('') + L('M80 348L320 348M80 404L320 404', ink(c.c1), 1.6, { op: .6 })) + flake(160, 432, 7) + flake(240, 432, 7) + flake(200, 318, 0) + [-1, 1].map(s => L(across(s, .55, 42, .5), wh, 4) + L(across(s, .62, 42, .5), wh, 2.5)).join('');
}, { pats: [], season: 'christmas' });
T('holiday-pj-top', 'Cozy pajama top', 'Seasonal', ['Main', 'Piping'], { c1: K.crimson, c2: K.white, pat: 'plaid' }, c => { const t = top(c, { sl: .95, sw0: 46, sw1: 40, ex: 4, hem: 468, hx: 2, nl: 'v', skinV: 1, cuff: c.c2, cuffL: .06 }); return t.s + [-1, 1].map(s => L(`M${200 + s * 24} 292Q${200 + s * 12} 320 200 340`, c.c2, 4.5) + L(`M${200 + s * 24} 292L${200 + s * 40} 300L${200 + s * 20} 322`, c.c2, 3)).join('') + L('M204 340L204 468', ink(c.c1), 2.2) + [370, 404, 438].map(y => C(208, y, 3.2, c.c2, { w: 1.4 })).join('') + pocket(222, 344, 26, 26, c.fill, null, ink(c.c1)) + L('M222 346L248 346', c.c2, 3) + tFolds(c, 454) + sleeveFolds(c, .6, 44); }, { pats: ['plaid', 'checks', 'stars', 'dots', 'solid'], season: 'christmas' });
T('scarf-puffer', 'Puffer with scarf', 'Seasonal', ['Main', 'Scarf'], { c1: K.sky, c2: K.red }, c => { const t = jacket(c, { puff: 6, ex: 10, hem: 468, hx: 4 }); let q = ''; for (const y of [336, 368, 400, 432]) q += `M100 ${y}Q150 ${y + 6} 200 ${y}Q250 ${y + 6} 300 ${y}`; const sq = [-1, 1].map(s => [.32, .52, .72].map(k => across(s, k, 52, .5)).join('')).join(''); const sc = c.c2, st = K.white; return t.s + clipTo(c, t.bd, L(q, ink(c.c1), 2.6, { op: .7 })) + L(sq, ink(c.c1), 2.4, { op: .7 }) + zip(300, 466) + P('M166 280Q200 300 234 280Q246 290 242 304Q200 326 158 304Q154 290 166 280Z', sc, { o: ink(sc) }) + L('M162 296Q200 316 238 296', st, 3.5, { op: .9 }) + P('M214 306L236 300L240 380L218 384Z', sc, { o: ink(sc) }) + L('M216 330L238 326M218 354L239 350', st, 3.5) + L('M220 384L220 394M226 383L226 393M232 382L232 392M238 381L238 391', sc, 3) + hi('M168 288Q186 300 204 302', .3, 3); }, { pats: PT.jacket, season: 'christmas' });
T('pumpkin-hoodie', 'Pumpkin hoodie', 'Seasonal', ['Main', 'Face'], { c1: K.orange, c2: K.cocoa }, c => { const r = hoodie(c, { str: K.green, pocket: false }); r.body += clipTo(c, bodyD({ ex: 5, hem: 452, hx: 2 }), L('M160 320Q150 390 158 452M240 320Q250 390 242 452M200 336L200 452', shade(c.c1, -.25), 3, { op: .6 })) + P('M172 368L184 352L194 370Z', c.c2, { w: 2 }) + P('M206 370L216 352L228 368Z', c.c2, { w: 2 }) + P('M170 392Q200 418 230 392Q222 404 214 402L210 410L200 404L190 410L186 402Q178 404 170 392Z', c.c2, { w: 2 }); return r; }, { pats: [], season: 'halloween' });
T('ghost-poncho', 'Friendly ghost poncho', 'Seasonal', ['Main', 'Cheeks'], { c1: K.white, c2: K.blush }, c => { const d = 'M176 290Q136 292 110 308Q86 326 84 400Q82 440 90 470Q102 458 114 472Q126 486 140 470Q152 456 166 474Q180 488 194 472Q206 460 220 474Q234 488 248 472Q260 458 274 472Q288 486 302 470Q318 440 316 400Q314 326 290 308Q264 292 224 290Q200 318 176 290Z'; return P(d, c.fill, oc(c)) + shadeOver(c, [d], { box: [80, 280, 240, 220] }) + P(d, 'none', oc(c)) + E(180, 380, 9, 13, PF_DARK, { w: 0 }) + E(220, 380, 9, 13, PF_DARK, { w: 0 }) + C(183, 375, 3, '#ffffff', { w: 0 }) + C(223, 375, 3, '#ffffff', { w: 0 }) + L('M190 404Q200 414 210 404', PF_DARK, 3.4) + E(166, 400, 8, 5, c.c2, { w: 0, op: .8 }) + E(234, 400, 8, 5, c.c2, { w: 0, op: .8 }) + fold(c, 'M120 360Q112 400 116 440M280 360Q288 400 284 440', .35) + limb('M224 292' + NECK.crew, shade(c.c1, -.08), 6, { ow: 3 }); }, { pats: [], season: 'halloween' });
T('monster-hoodie', 'Friendly monster hoodie', 'Seasonal', ['Main', 'Spots'], { c1: K.green, c2: K.violet }, c => { const r = hoodie(c, { str: c.c2, pocket: false }); r.body += C(160, 350, 8, c.c2, { w: 2, op: .9 }) + C(246, 420, 10, c.c2, { w: 2, op: .9 }) + C(236, 342, 5, c.c2, { w: 2, op: .9 }) + C(186, 392, 12, '#ffffff', { w: 2.6 }) + C(214, 392, 12, '#ffffff', { w: 2.6 }) + C(189, 394, 5, PF_DARK, { w: 0 }) + C(211, 394, 5, PF_DARK, { w: 0 }) + P('M176 418Q200 440 224 418Z', PF_DARK, { w: 2 }) + P('M186 420l5 8l5 -7zM204 421l5 7l5 -8z', '#ffffff', { w: 0 }); return r; }, { pats: [], season: 'halloween' });
T('beach-shirt', 'Tropical beach shirt', 'Seasonal', ['Main', 'Print'], { c1: K.sky, c2: K.green, pat: 'tropical' }, c => shirt(c, { sl: .4, sw1: 44, btn: K.white, colC: c.c1 }), { pats: ['tropical', 'waves', 'dots', 'stripes', 'solid'], season: 'summer' });
T('tank-top', 'Sporty tank', 'Seasonal', ['Main', 'Trim'], { c1: K.yellow, c2: K.white }, c => { const bd = tankD({ st: 166, nd: 320 }); return P(bd, c.fill, oc(c)) + shadeOver(c, [bd]) + P(bd, 'none', oc(c)) + limb('M222 292Q200 320 178 292', c.c2, 5, { ow: 3 }) + armhole(166).map(d => limb(d, c.c2, 5, { ow: 3 })).join('') + tFolds(c); }, { pats: PT.tee, season: 'summer' });
T('school-hoodie', 'Team spirit hoodie', 'Seasonal', ['Main', 'Accent'], { c1: K.blue, c2: K.amber }, c => hoodie(c, { str: c.c2, pocket: false, after: P(starD(200, 400, 28, 12), c.c2, { o: ink(c.c2), w: 3 }) + P(starD(200, 400, 14, 6), shade(c.c2, .45), { w: 0, op: .6 }) + [-1, 1].map(s => L(across(s, .48, 46, .5), c.c2, 4)).join('') }), { pats: [], season: 'school' });
T('school-jersey', 'School sports jersey', 'Seasonal', ['Main', 'Number'], { c1: K.forest, c2: K.white }, c => { const t = top(c, { sl: .36, sw1: 43, nl: 'v', skinV: 1, cuff: c.c2, cuffL: .06 }); return t.s + limb('M224 292' + NECK.v, c.c2, 7, { ow: 3.2 }) + numeral('23', 200, 386, 46, c.c2, ink(c.c1)) + tFolds(c); }, { pats: [], season: 'school' });
T('school-cardigan', 'Back-to-school cardigan', 'Seasonal', ['Main', 'Stripe'], { c1: K.navy, c2: K.amber }, c => { const cuff = shade(c.c1, -.07), t = top(c, { sl: .95, sw0: 44, sw1: 38, ex: 3, hem: 464, nl: 'crew', cuff, cuffL: .09, hemBand: { h: 14, col: cuff, rib: 1 } }); return t.s + clipTo(c, t.bd, L('M100 455L300 455', c.c2, 3)) + openFront(c, t.bd, K.white, { w: 13, nl: 'v' }) + [-1, 1].map(s => L(`M${200 + s * 22} 292Q${200 + s * 14} 330 ${200 + s * 14} 352L${200 + s * 14} 466`, ink(c.c1), 8) + L(`M${200 + s * 22} 292Q${200 + s * 14} 330 ${200 + s * 14} 352L${200 + s * 14} 466`, c.c2, 4.5) + L(across(s, .78, 40, .5), c.c2, 3) + L(across(s, .83, 40, .5), c.c2, 3)).join('') + [366, 392, 418, 444].map(y => C(186, y, 3.2, shade(c.c1, .6), { w: 1.6 })).join('') + tFolds(c, 450) + sleeveFolds(c, .6, 42); }, { pats: [], season: 'school' });

/* ==========================================================================
   Bottoms
   ========================================================================== */
const legC = (s, y) => s < 0 ? 172 - 2 * (y - 446) / 120 : 228 + 2 * (y - 446) / 120;
/* pants outline: y hem, aw half width at the hem, hip extra at the hips, fl flare */
/* half width of a trouser leg at the hem: every style a little slimmer than first drawn, so trousers follow the leg */
const legW = o => (o.aw ?? 26) - 4;
function pantsD(o = {}) {
  const y = o.y ?? 566, aw = legW(o), hip = o.hip ?? 0, fl = o.fl || 0, cr = o.cr ?? 488;
  const xl = legC(-1, y), xr = legC(1, y), inL = Math.min(xl + aw, 196), inR = Math.max(xr - aw, 204);
  return `M134 436L266 436C${270 + hip} 450 ${273 + hip} 466 ${271 + hip} 482L${f1(xr + aw + fl)} ${y}Q${f1(xr + fl / 2)} ${y + 4} ${f1(inR)} ${y}L203 ${cr + 4}Q200 ${cr - 1} 197 ${cr + 4}L${f1(inL)} ${y}Q${f1(xl - fl / 2)} ${y + 4} ${f1(xl - aw - fl)} ${y}L${129 - hip} 482C${127 - hip} 466 ${130 - hip} 450 134 436Z`;
}
/* the outer edge x of a leg at height y (for stripes and pockets) */
const outerX = (s, o, y) => { const Y = o.y ?? 566, aw = legW(o), hip = o.hip ?? 0, fl = o.fl || 0, x0 = s < 0 ? 129 - hip : 271 + hip, x1 = s < 0 ? legC(-1, Y) - aw - fl : legC(1, Y) + aw + fl; return y <= 482 ? x0 : x0 + (x1 - x0) * (y - 482) / (Y - 482); };
const cuffD = (s, o, h) => { const y = o.y ?? 566, aw = legW(o) + (o.fl || 0), x = legC(s, y), a = s < 0 ? x - aw : Math.max(x - aw, 204), b = s < 0 ? Math.min(x + aw, 196) : x + aw; return `M${f1(a - .5)} ${y - h}L${f1(b + .5)} ${y - h}L${f1(b)} ${y}Q${f1(x)} ${y + 4} ${f1(a)} ${y}Z`; };
function pants(c, o = {}) {
  const d = pantsD(o), out = oc(c), y = o.y ?? 566;
  let s = (o.under || '') + P(d, c.fill, out) + shadeOver(c, [d], { box: [120, 430, 160, 145], at: .5, k: .32, kb: .12 }) + clipTo(c, d, L('M120 448L280 448', ink(c.c1), 2, { op: .5 }) + (o.inner || ''));
  if (o.cuff) s += [-1, 1].map(k => P(cuffD(k, o, o.cuff), o.cuffC || shade(c.c1, .08), { o: ink(c.c1), w: 2.8 })).join('');
  s += P(d, 'none', out) + fold(c, 'M203 462Q206 476 200 486', .5, 2);
  if (y > 530) s += [-1, 1].map(k => { const x = legC(k, 512); return fold(c, `M${x - 12} 508Q${x - 2} 514 ${x + 8} 509M${x - 8} 520Q${x + 2} 524 ${x + 10} 519`, .4, 2); }).join('');
  return s + (o.after || '');
}
const stripes2 = (c, o, col, w = 5) => clipTo(c, pantsD(o), [-1, 1].map(s => { const pts = [440, 470, 482, 510, 540, (o.y ?? 566) + 2].map(y => [outerX(s, o, y) - s * 6, y]); return L(smooth(pts, false, .4), col, w); }).join(''));
const cargoPk = (c, o, y0 = 486) => [-1, 1].map(s => { const x = outerX(s, o, y0 + 20) - s * 2, a = s < 0 ? x : x - 24; return pocket(a, y0, 24, 34, c.fill, c.fill, ink(c.c1)); }).join('');
B('jeans', 'Classic jeans', 'Pants', ['Denim'], { c1: K.blue }, c => pants(c, { cuff: 10, inner: stitch('M150 466Q160 470 166 448M250 466Q240 470 234 448', K.amber, .6) }), { pats: ['solid', 'stripes', 'stars'] });
B('slim-jeans', 'Slim jeans', 'Pants', ['Denim'], { c1: K.black }, c => pants(c, { aw: 23, inner: stitch('M150 466Q160 470 166 448M250 466Q240 470 234 448', shade(c.c1, .4), .6) }), { pats: ['solid', 'stars'] });
B('wide-jeans', 'Wide-leg jeans', 'Pants', ['Denim'], { c1: K.sky }, c => pants(c, { aw: 29, fl: 6, hip: 2, inner: stitch('M150 466Q160 470 166 448M250 466Q240 470 234 448', K.amber, .6) }), { pats: ['solid', 'stars', 'checks'] });
B('cuffed-jeans', 'Rolled jeans', 'Pants', ['Denim', 'Cuff'], { c1: K.navy, c2: K.ice }, c => pants(c, { y: 554, aw: 25, cuff: 12, cuffC: c.c2 }), { pats: ['solid'] });
B('joggers', 'Joggers', 'Pants', ['Main', 'Cuff'], { c1: K.grey, c2: K.grey }, c => pants(c, { aw: 23, hip: 2, after: [-1, 1].map(s => P(cuffD(s, { aw: 23 }, 12), shade(c.c2, -.08), { o: ink(c.c1), w: 2.8 }) + fold(c, `M${legC(s, 540) - 14} 538Q${legC(s, 540)} 546 ${legC(s, 540) + 14} 538`, .45)).join('') + L('M196 448L194 470M204 448L206 470', K.white, 2.4) }), { pats: ['solid', 'stripes', 'pixel', 'stars'] });
B('track-pants', 'Track pants', 'Pants', ['Main', 'Stripes'], { c1: K.navy, c2: K.white }, c => pants(c, { aw: 25 }) + stripes2(c, { aw: 25 }, c.c2, 4) + stripes2(c, { aw: 25 }, c.c2, 0), { pats: ['solid'] });
B('cargo-pants', 'Cargo pants', 'Pants', ['Main'], { c1: K.tan }, c => pants(c, { aw: 27, hip: 2, after: cargoPk(c, { aw: 27, hip: 2 }) }), { pats: ['solid', 'checks'] });
B('chinos', 'Chinos', 'Pants', ['Main'], { c1: K.cream }, c => pants(c, { aw: 24, cuff: 6, inner: [-1, 1].map(s => L(`M${legC(s, 470)} 470L${legC(s, 560)} 560`, shade(c.c1, -.2), 1.8, { op: .6 })).join('') }), { pats: PT.pants });
B('corduroys', 'Corduroys', 'Pants', ['Main'], { c1: K.brown }, c => pants(c, { aw: 26, inner: Array.from({ length: 22 }, (_, i) => `M${136 + i * 6} 440L${130 + i * 6.6} 570`).reduce((a, d) => a + L(d, shade(c.c1, -.25), 1.4, { op: .5 }), '') }), { pats: ['solid'] });
B('snow-pants', 'Snow pants', 'Pants', ['Main', 'Patches'], { c1: K.purple, c2: K.charcoal }, c => pants(c, { aw: 30, hip: 4, fl: 2, after: [-1, 1].map(s => P(cuffD(s, { aw: 30, fl: 2 }, 20), c.c2, { o: ink(c.c2), w: 2.8 }) + L(`M${f1(outerX(s, { aw: 30, hip: 4, fl: 2 }, 470) - s * 8)} 470L${f1(outerX(s, { aw: 30, hip: 4, fl: 2 }, 544) - s * 8)} 544`, ink(c.c1), 2.4, { op: .7 }) + P(`M${f1(legC(s, 500) - 12)} 494h24v22h-24z`, shade(c.c1, .12), { o: ink(c.c1), w: 2.2 })).join('') + hi('M142 470Q138 500 142 530', .3, 4) }), { pats: ['solid', 'stars', 'pixel'] });
B('neon-joggers', 'Neon joggers', 'Pants', ['Main', 'Neon'], { c1: K.black, c2: K.lime }, c => pants(c, { aw: 23, hip: 2, after: [-1, 1].map(s => P(cuffD(s, { aw: 23 }, 12), c.c2, { o: ink(c.c2), w: 2.8 })).join('') }) + stripes2(c, { aw: 23, hip: 2 }, c.c2, 4), { pats: ['solid'], unlock: { kind: 'discover', label: 'Discover 10 new games' } });
B('wide-trousers', 'Wide trousers', 'Pants', ['Main'], { c1: K.charcoal }, c => pants(c, { aw: 30, fl: 4, hip: 2, inner: [-1, 1].map(s => L(`M${legC(s, 470)} 470L${legC(s, 562) + s * 2} 562`, shade(c.c1, .2), 1.6, { op: .6 })).join('') }), { pats: PT.pants });

const shortsO = { y: 520, aw: 28, cr: 484 };
B('chino-shorts', 'Chino shorts', 'Shorts', ['Main'], { c1: K.tan }, c => pants(c, Object.assign({ cuff: 7 }, shortsO)), { pats: PT.shorts });
B('denim-shorts', 'Denim shorts', 'Shorts', ['Denim'], { c1: K.sky }, c => pants(c, Object.assign({ cuff: 8, inner: stitch('M150 466Q160 470 166 448M250 466Q240 470 234 448', K.amber, .6) }, shortsO)), { pats: ['solid', 'stars'] });
B('cargo-shorts', 'Cargo shorts', 'Shorts', ['Main'], { c1: K.forest }, c => pants(c, Object.assign({ y: 522, aw: 30, after: cargoPk(c, { y: 522, aw: 30 }, 478) }, {})), { pats: ['solid', 'checks', 'plaid'] });
B('athletic-shorts', 'Athletic shorts', 'Shorts', ['Main', 'Trim'], { c1: K.red, c2: K.white }, c => pants(c, { y: 516, aw: 29, cr: 482 }) + clipTo(c, pantsD({ y: 516, aw: 29, cr: 482 }), [-1, 1].map(s => L(`M${outerX(s, { y: 516, aw: 29 }, 440) - s * 5} 440L${outerX(s, { y: 516, aw: 29 }, 518) - s * 5} 520`, c.c2, 5)).join('') + L('M120 513L280 513', c.c2, 3)), { pats: ['solid', 'lightning', 'chevron'] });
B('basketball-shorts', 'Basketball shorts', 'Shorts', ['Main', 'Trim'], { c1: K.navy, c2: K.amber }, c => { const o = { y: 530, aw: 33, cr: 486, hip: 3 }; return pants(c, o) + clipTo(c, pantsD(o), [-1, 1].map(s => P(`M${outerX(s, o, 440) - s * 2} 440L${outerX(s, o, 440) - s * 16} 440L${outerX(s, o, 536) - s * 16} 536L${outerX(s, o, 536) + s * 4} 536Z`, c.c2, { o: ink(c.c2), w: 2 })).join('') + L('M100 524L300 524', c.c2, 4)) + P(pantsD(o), 'none', oc(c)); }, { pats: ['solid'] });
B('jogger-shorts', 'Sweat shorts', 'Shorts', ['Main', 'Cord'], { c1: K.ice, c2: K.white }, c => pants(c, Object.assign({ cuff: 6, cuffC: shade(c.c1, -.06) }, shortsO)) + L('M196 448Q192 466 190 476M204 448Q208 466 210 476', c.c2, 2.6), { pats: ['solid', 'stripes', 'swirl'] });
B('shorts-leggings', 'Shorts with leggings', 'Shorts', ['Shorts', 'Leggings'], { c1: K.pink, c2: K.black }, c => { const lg = pantsD({ aw: 23, cr: 486 }); return P(lg, c.c2, { o: ink(c.c2) }) + shadeOver(c, [lg], { box: [120, 430, 160, 145], at: .5 }) + pants(c, Object.assign({ cuff: 6 }, shortsO)); }, { pats: PT.shorts });

const skirtD = (y, fl = 0, hw = 0) => `M134 436L266 436C${271 + hw} 456 ${280 + fl} ${y - 34} ${286 + fl} ${y}Q200 ${y + 10} ${114 - fl} ${y}C${120 - fl} ${y - 34} ${129 - hw} 456 134 436Z`;
function skirt(c, o = {}) {
  const y = o.y ?? 528, d = o.d || skirtD(y, o.fl || 0), out = oc(c);
  return (o.under || '') + P(d, c.fill, out) + (o.inner ? clipTo(c, d, o.inner) : '') + shadeOver(c, [d], { box: [110, 430, 180, y - 420], at: .5, k: .3 }) + P(d, 'none', out) + (o.after || '');
}
B('pleated-skirt', 'Pleated skirt', 'Skirts', ['Main'], { c1: K.navy, pat: 'plaid' }, c => { const y = 528, n = 10; let hem = 'M134 436L266 436C271 456 280 494 286 528', fd = ''; for (let i = n - 1; i >= 0; i--) { const x0 = 114 + i * 172 / n, x1 = x0 + 172 / n * .5; hem += `L${f1(x1 + 172 / n * .5)} ${i % 2 ? y + 3 : y + 6}L${f1(x1)} ${y + 1}`; fd += `M${f1(134 + i * 132 / n)} 446L${f1(x1)} ${y}`; } hem += `L114 528C120 494 129 456 134 436Z`; return skirt(c, { d: hem, inner: L(fd, shade(c.c1, -.35), 1.8, { op: .6 }) }); }, { pats: PT.skirt });
B('a-line-skirt', 'A-line skirt', 'Skirts', ['Main'], { c1: K.forest }, c => skirt(c, { y: 530, fl: 4, inner: fold(c, 'M170 470Q164 500 160 530M232 470Q238 500 244 530', .4) + L('M200 446L200 470', shade(c.c1, -.3), 1.6) }), { pats: PT.skirt });
B('midi-skirt', 'Midi skirt', 'Skirts', ['Main'], { c1: K.purple }, c => skirt(c, { y: 552, fl: 6, inner: fold(c, 'M168 470Q160 520 156 556M200 476L200 556M234 470Q242 520 248 556', .4) }), { pats: PT.skirt });
B('denim-skirt', 'Denim skirt', 'Skirts', ['Denim'], { c1: K.sky }, c => skirt(c, { y: 526, inner: stitch('M200 446L200 528M140 520Q200 530 260 520', K.amber, .7) + stitch('M150 470Q160 474 166 450M250 470Q240 474 234 450', K.amber, .6) }), { pats: ['solid', 'stars'] });
B('tiered-skirt', 'Tiered skirt', 'Skirts', ['Main', 'Trim'], { c1: K.blush, c2: K.white }, c => { const y = 540; return skirt(c, { y, fl: 8, inner: L('M100 474Q200 482 300 474M100 506Q200 514 300 506', ink(c.c1), 2.4, { op: .7 }) + L('M100 478Q200 486 300 478M100 510Q200 518 300 510', '#ffffff', 2, { op: .3 }), after: L(`M108 ${y + 1}Q200 ${y + 12} 292 ${y + 1}`, c.c2, 3.5) }); }, { pats: PT.skirt });
B('skirt-leggings', 'Skirt with leggings', 'Skirts', ['Skirt', 'Leggings'], { c1: K.violet, c2: K.charcoal }, c => { const lg = pantsD({ aw: 23, cr: 486 }); return skirt(c, { y: 518, under: P(lg, c.c2, { o: ink(c.c2) }) + shadeOver(c, [lg], { box: [120, 430, 160, 145], at: .5 }) }); }, { pats: PT.skirt });

B('holiday-pj-pants', 'Cozy pajama pants', 'Seasonal', ['Main', 'Cuff'], { c1: K.crimson, c2: K.white, pat: 'plaid' }, c => pants(c, { aw: 30, hip: 3, fl: 2, cuff: 8, cuffC: c.c2 }), { pats: ['plaid', 'checks', 'stars', 'dots', 'solid'], season: 'christmas' });
B('board-shorts', 'Board shorts', 'Seasonal', ['Main', 'Stripe'], { c1: K.cyan, c2: K.orange, pat: 'waves' }, c => { const o = { y: 524, aw: 31, cr: 486 }; return pants(c, o) + clipTo(c, pantsD(o), [-1, 1].map(s => L(`M${outerX(s, o, 440) - s * 7} 440L${outerX(s, o, 524) - s * 7} 526`, c.c2, 6)).join('')) + L('M200 446L200 480', ink(c.c1), 2) + L('M194 450L186 470M206 450L214 470', K.white, 2.4); }, { pats: ['waves', 'tropical', 'stripes', 'solid', 'swirl'], season: 'summer' });

/* ==========================================================================
   Shoes. One per foot: s -1 (avatar's right, viewer's left) / 1; u is the outward offset from the ankle centre.
   ========================================================================== */
const fx = (s, u) => f1((s < 0 ? 170 : 230) + s * u);
/* the upper: top = collar height (560 low shoes, ~536 hi-tops, ~520 boots), toe = toe length, wb = half width of a boot shaft */
function upperD(s, o = {}) {
  const x = u => fx(s, u), top = o.top ?? 560, toe = o.toe ?? 34, low = top >= 552, wb = o.wb ?? 27;
  if (low) return `M${x(-25)} 591C${x(-27)} 576 ${x(-21)} ${top + 2} ${x(-13)} ${top}L${x(9)} ${top}C${x(16)} ${top + 3} ${x(21)} 569 ${x(toe - 9)} 574C${x(toe + 2)} 578 ${x(toe + 4)} 590 ${x(toe - 2)} 592L${x(-21)} 592Q${x(-26)} 592 ${x(-25)} 591Z`;
  return `M${x(-25)} 591C${x(-27)} 572 ${x(-wb)} 556 ${x(-wb + 1)} ${top + 4}Q${x(-wb + 2)} ${top} ${x(-wb + 6)} ${top}L${x(wb - 6)} ${top}Q${x(wb - 2)} ${top} ${x(wb - 1)} ${top + 4}C${x(wb)} 552 ${x(wb)} 564 ${x(toe - 9)} 573C${x(toe + 2)} 578 ${x(toe + 4)} 590 ${x(toe - 2)} 592L${x(-21)} 592Q${x(-26)} 592 ${x(-25)} 591Z`;
}
const soleD = (s, o = {}) => { const x = u => fx(s, u), toe = o.toe ?? 34, y = o.sy ?? 584, h = o.sh ?? 8; return `M${x(-27)} ${y}L${x(toe + 3)} ${y}Q${x(toe + 6)} ${y + h} ${x(toe - 2)} ${y + h + 1}L${x(-22)} ${y + h + 1}Q${x(-28)} ${y + h} ${x(-27)} ${y}Z`; };
function shoe(c, s, o = {}) {
  const up = upperD(s, o), col = o.col || c.c1, x = u => fx(s, u), toe = o.toe ?? 34;
  let r = (o.before || '') + P(up, col, { o: ink(col) }) + clipTo(c, [up], rect(80, 580, 240, 14, DEEP, .16) + (s > 0 ? rect(fx(s, -2), 520, 50, 80, DEEP, .12) : '') + (o.inner || ''));
  if (o.sole !== false) r += P(soleD(s, o), o.soleC || c.c2, { o: ink(o.soleC || c.c2), w: 3 });
  const top = o.top ?? 560, wb = o.wb ?? 27;
  if (top < 552 && o.collar !== false) r += L(`M${x(-wb + 2)} ${top + 7}Q${x(0)} ${top + 10} ${x(wb - 2)} ${top + 7}`, shade(col, -.3), 2.2, { op: .6 }) + L(`M${x(-wb + 1)} 572Q${x(-14)} 566 ${x(-10)} 584`, shade(col, -.3), 2, { op: .45 });
  r += hi(`M${x(toe - 16)} 571Q${x(toe - 8)} 572 ${x(toe - 3)} 578`, .35, 3) + (top < 552 ? hi(`M${x(-wb + 6)} ${top + 12}L${x(-wb + 6)} ${top + 26}`, .25, 3) : '');
  return r;
}
const laces = (s, col, y0 = 563, n = 3) => { const x = u => fx(s, u); let d = ''; for (let i = 0; i < n; i++) { const y = y0 + i * 5; d += `M${x(-3 + i * 1.5)} ${y}L${x(8 + i * 1.5)} ${y + 2.5}`; } return L(d, ink(col), 4.6, { op: .5 }) + L(d, col, 2.4); };
const tongue = (s, col, top = 553) => { const x = u => fx(s, u); return P(`M${x(-8)} 562L${x(-7)} ${top + 2}Q${x(1)} ${top - 3} ${x(9)} ${top + 2}L${x(10)} 562Z`, col, { w: 2.6 }); };
const sock = (s, col, top = 538) => { const x = u => fx(s, u); return P(`M${x(-23)} 590C${x(-24)} 570 ${x(-23)} 552 ${x(-22)} ${top}L${x(22)} ${top}C${x(23)} 552 ${x(24)} 566 ${x(28)} 576Q${x(34)} 584 ${x(30)} 590Z`, col, { w: 3 }) + L(`M${x(-21)} ${top + 6}L${x(21)} ${top + 6}`, shade(col, -.2), 2, { op: .6 }) + ribs2(s, top, col); };
const ribs2 = (s, top, col) => { let d = ''; for (let u = -16; u <= 16; u += 6) d += `M${fx(s, u)} ${top + 1}L${fx(s, u)} ${top + 5}`; return L(d, shade(col, -.25), 1.4, { op: .6 }); };
const both2 = fn => fn(-1) + fn(1);
S('sneakers', 'Classic sneakers', 'Sneakers', ['Main', 'Sole'], { c1: K.white, c2: K.charcoal }, c => both2(s => shoe(c, s, { before: tongue(s, c.c1) }) + laces(s, shade(c.c1, -.3)) + L(`M${fx(s, -24)} 578Q${fx(s, 4)} 574 ${fx(s, 34)} 580`, c.c2, 2.2, { op: .6 })));
S('hi-tops', 'Hi-tops', 'Sneakers', ['Main', 'Sole'], { c1: K.red, c2: K.white }, c => both2(s => shoe(c, s, { top: 536, wb: 26 }) + laces(s, c.c2, 546, 5) + C(+fx(s, -16), 552, 6, c.c2, { w: 2 }) + P(`M${fx(s, 10)} 572Q${fx(s, 24)} 568 ${fx(s, 33)} 578L${fx(s, 34)} 584L${fx(s, 8)} 584Z`, c.c2, { w: 2.4 })));
S('runners', 'Runners', 'Sneakers', ['Main', 'Accent'], { c1: K.cyan, c2: K.white }, c => both2(s => shoe(c, s, { toe: 37, sh: 9, sy: 582, before: tongue(s, c.c2, 551), inner: L(`M${fx(s, -24)} 572Q${fx(s, 0)} 584 ${fx(s, 38)} 578`, c.c2, 4) }) + laces(s, c.c2) + P(`M${fx(s, -27)} 566L${fx(s, -20)} 560L${fx(s, -18)} 582L${fx(s, -26)} 584Z`, c.c2, { w: 2.2 })));
S('skate-shoes', 'Skate shoes', 'Sneakers', ['Main', 'Sole'], { c1: K.charcoal, c2: K.tan }, c => both2(s => shoe(c, s, { toe: 35, sh: 10, sy: 581, before: tongue(s, shade(c.c1, .15), 549) }) + laces(s, K.white) + L(`M${fx(s, -24)} 562Q${fx(s, -18)} 557 ${fx(s, -10)} 557`, shade(c.c1, .3), 5) + stitch(`M${fx(s, 14)} 574Q${fx(s, 26)} 574 ${fx(s, 34)} 580`, shade(c.c1, .5))));
S('slip-ons', 'Slip-ons', 'Sneakers', ['Main', 'Sole'], { c1: K.navy, c2: K.white }, c => both2(s => shoe(c, s, { top: 562 }) + P(`M${fx(s, -12)} 563Q${fx(s, 0)} 568 ${fx(s, 10)} 563L${fx(s, 9)} 562L${fx(s, -11)} 562Z`, shade(c.c1, -.4), { w: 0 }) + P(`M${fx(s, -22)} 566l6 0l1 10l-7 0z`, shade(c.c1, -.2), { w: 1.6 })));
S('light-up', 'Light-up sneakers', 'Sneakers', ['Main', 'Glow'], { c1: K.white, c2: K.cyan }, c => both2(s => L(`M${fx(s, -26)} 589L${fx(s, 37)} 589`, c.c2, 14, { op: .25 }) + shoe(c, s, { before: tongue(s, c.c1), soleC: c.c2 }) + laces(s, c.c2) + C(+fx(s, -16), 588, 2, '#ffffff', { w: 0 }) + C(+fx(s, 4), 588.5, 2, '#ffffff', { w: 0 }) + C(+fx(s, 24), 588.5, 2, '#ffffff', { w: 0 })), { unlock: { kind: 'milestone', label: 'Play 50 games' } });
S('champion-hitops', 'Champion hi-tops', 'Sneakers', ['Main', 'Accent'], { c1: K.amber, c2: K.white }, c => both2(s => shoe(c, s, { top: 534, wb: 26 }) + laces(s, c.c2, 546, 5) + P(starD(+fx(s, -15), 551, 7, 3), c.c2, { w: 1.6 }) + L(`M${fx(s, -26)} 562L${fx(s, 26)} 562`, c.c2, 3)), { unlock: { kind: 'challenge', label: 'Win a weekly challenge' } });
S('cleats', 'Cleats', 'Sneakers', ['Main', 'Studs'], { c1: K.lime, c2: K.black }, c => both2(s => [-18, -6, 8, 22].map(u => P(`M${fx(s, u - 3)} 590l6 0l-1.5 7l-3 0z`, c.c2, { w: 1.6 })).join('') + shoe(c, s, { sh: 5, sy: 587, before: tongue(s, c.c1) }) + laces(s, c.c2) + L(`M${fx(s, -22)} 576Q${fx(s, 6)} 566 ${fx(s, 30)} 580`, c.c2, 3)));
S('loafers', 'Loafers', 'Smart', ['Main', 'Sole'], { c1: K.cocoa, c2: K.black }, c => both2(s => shoe(c, s, { top: 563, toe: 35, sh: 6, sy: 586 }) + P(`M${fx(s, -14)} 565Q${fx(s, 0)} 570 ${fx(s, 12)} 565Q${fx(s, 0)} 562 ${fx(s, -14)} 565Z`, shade(c.c1, -.5), { w: 0 }) + P(`M${fx(s, 4)} 568L${fx(s, 22)} 570L${fx(s, 22)} 576L${fx(s, 4)} 575Z`, shade(c.c1, -.15), { w: 2 }) + hi(`M${fx(s, -18)} 568Q${fx(s, -10)} 566 ${fx(s, -4)} 567`, .3, 2)));
S('ankle-boots', 'Ankle boots', 'Boots', ['Main', 'Sole'], { c1: K.brown, c2: K.cocoa }, c => both2(s => shoe(c, s, { top: 534, wb: 28, sh: 9, sy: 583 }) + P(`M${fx(s, 20)} 538l6 0l2 20l-6 0z`, shade(c.c1, -.25), { w: 1.6 }) + stitch(`M${fx(s, -22)} 572Q${fx(s, 4)} 566 ${fx(s, 32)} 578`, shade(c.c1, .4))));
S('hiking-boots', 'Hiking boots', 'Boots', ['Main', 'Sole'], { c1: K.tan, c2: K.cocoa }, c => both2(s => shoe(c, s, { top: 532, wb: 28, sh: 11, sy: 581, inner: rect(80, 568, 240, 20, shade(c.c1, -.25)) }) + P(`M${fx(s, -29)} 534Q${fx(s, 0)} 528 ${fx(s, 29)} 534L${fx(s, 28)} 541Q${fx(s, 0)} 537 ${fx(s, -28)} 541Z`, shade(c.c1, -.2), { w: 2.4 }) + laces(s, K.red, 545, 5) + [0, 1, 2, 3].map(i => C(+fx(s, 12 + i * 2), 547 + i * 5, 1.8, K.silver, { w: 1 })).join('') + L([-20, -8, 4, 16, 28].map(u => `M${fx(s, u)} 592L${fx(s, u + 4)} 592`).join(''), ink(c.c2), 3)));
S('snow-boots', 'Snow boots', 'Boots', ['Main', 'Cuff'], { c1: K.slate, c2: K.white }, c => both2(s => shoe(c, s, { top: 532, wb: 30, toe: 36, sh: 11, sy: 581, soleC: K.charcoal }) + P(smooth([[+fx(s, -32), 540], [+fx(s, -30), 528], [+fx(s, -20), 524], [+fx(s, -8), 527], [+fx(s, 4), 523], [+fx(s, 16), 527], [+fx(s, 28), 524], [+fx(s, 34), 532], [+fx(s, 32), 544], [+fx(s, 18), 548], [+fx(s, 4), 545], [+fx(s, -10), 548], [+fx(s, -24), 546]]), c.c2, { w: 2.8 }) + laces(s, c.c2, 554, 3)));
S('rain-boots', 'Rain boots', 'Boots', ['Main', 'Trim'], { c1: K.yellow, c2: K.charcoal }, c => both2(s => shoe(c, s, { top: 516, wb: 30, sh: 8, sy: 584 }) + L(`M${fx(s, -27)} 521L${fx(s, 27)} 521`, c.c2, 4) + hi(`M${fx(s, -18)} 530L${fx(s, -18)} 570`, .45, 4) + P(`M${fx(s, 24)} 514l6 -8l4 4l-4 8z`, c.c2, { w: 1.6 })));
S('socks-sandals', 'Sandals and socks', 'Sandals', ['Straps', 'Socks'], { c1: K.cocoa, c2: K.white }, c => both2(s => sock(s, c.c2) + P(soleD(s, { sy: 586, sh: 6 }), shade(c.c1, -.1), { w: 2.8 }) + [568, 578].map(y => L(`M${fx(s, -24)} ${y}L${fx(s, 26)} ${y + 2}`, ink(c.c1), 7) + L(`M${fx(s, -24)} ${y}L${fx(s, 26)} ${y + 2}`, c.c1, 4)).join('') + C(+fx(s, -24), 568, 2.5, K.silver, { w: 1 })));
S('slides-socks', 'Slides and socks', 'Sandals', ['Slides', 'Socks'], { c1: K.black, c2: K.white }, c => both2(s => sock(s, c.c2, 542) + P(soleD(s, { sy: 585, sh: 7 }), c.c1, { w: 2.8 }) + P(`M${fx(s, -18)} 586Q${fx(s, -20)} 566 ${fx(s, 2)} 565Q${fx(s, 24)} 566 ${fx(s, 28)} 586Z`, c.c1, { w: 3 }) + hi(`M${fx(s, -12)} 572Q${fx(s, 2)} 568 ${fx(s, 16)} 572`, .3, 3)));

/* seasonal shoes */
S('summer-sandals', 'Beach sandals', 'Seasonal', ['Straps', 'Sole'], { c1: K.orange, c2: K.tan }, c => both2(s => { const x = u => fx(s, u), sk = c.skin; return P(`M${x(-21)} 590C${x(-23)} 576 ${x(-20)} 562 ${x(-18)} 556L${x(18)} 556C${x(22)} 566 ${x(26)} 572 ${x(30)} 578Q${x(35)} 586 ${x(30)} 590Z`, sk, { w: 3 }) + L([12, 19, 25].map(u => `M${x(u)} ${578 + (u - 12) * .3}l0 6`).join(''), ink(sk), 1.6, { op: .6 }) + P(soleD(s, { sy: 588, sh: 5 }), c.c2, { w: 2.6 }) + L(`M${x(-20)} 574Q${x(0)} 566 ${x(24)} 578`, ink(c.c1), 8) + L(`M${x(-20)} 574Q${x(0)} 566 ${x(24)} 578`, c.c1, 5) + L(`M${x(-20)} 584L${x(-20)} 574`, c.c1, 4); }), { season: 'summer' });
S('cozy-slippers', 'Fuzzy slippers', 'Seasonal', ['Main', 'Cuff'], { c1: K.rose, c2: K.white }, c => both2(s => shoe(c, s, { top: 556, toe: 36, sh: 5, sy: 587, soleC: shade(c.c1, -.3) }) + P(smooth([[+fx(s, -26), 562], [+fx(s, -20), 552], [+fx(s, -8), 555], [+fx(s, 4), 550], [+fx(s, 14), 556], [+fx(s, 18), 566], [+fx(s, 4), 566], [+fx(s, -10), 568], [+fx(s, -22), 568]]), c.c2, { w: 2.6 }) + C(+fx(s, 26), 572, 4.5, c.c2, { w: 2 })), { season: 'christmas' });
/* ---------- exclusive suits: granted to chosen accounts by an admin only (never earned, never bought) ---------- */
const EXCL = { unlock: { kind: 'exclusive', label: 'Exclusive: given by a Pulsebox admin' } };
const SHIRT = K.white;
const tie = col => P('M194.5 300L205.5 300L203 313L197 313Z', col, { o: ink(col), w: 2.4 }) + P('M197 313L203 313L208.5 396L200 408L191.5 396Z', col, { o: ink(col), w: 2.4 }) + L('M196 330L205 322M195 350L206 340M194 370L207 358M193 390L207 377', shade(col, -.25), 2, { op: .55 });
const bowTie = col => P('M200 304L186 296L184 312Z', col, { o: ink(col), w: 2.4 }) + P('M200 304L214 296L216 312Z', col, { o: ink(col), w: 2.4 }) + C(200, 304, 4, shade(col, -.1), { o: ink(col), w: 2.2 });
function suit(c, o = {}) {
  const t = jacket(c, { sw0: 44, sw1: 38, ex: 3, hem: 474, hx: 2, nl: 'crew', cuff: c.c1, cuffL: .05 });
  const SH = o.shirt || SHIRT;
  let x = t.s + openFront(c, t.bd, SH, { w: 13, y: o.y || 392, rib: false }) + L('M200 304L200 474', shade(SH, o.shirt ? .2 : -.25), 1.4);
  if (o.vest) x += clipTo(c, t.bd, P('M184 330L216 330L218 440L200 452L182 440Z', shade(c.c1, -.08), { o: ink(c.c1), w: 2.4 }) + [356, 380, 404, 428].map(y => C(200, y, 2.4, shade(c.c1, .35), { w: 1.2 })).join(''));
  x += collar(SH) + (o.bow ? bowTie(c.c2) : tie(c.c2)) + P(t.bd, 'none', oc(c));
  x += lapels(o.satin ? shade(c.c1, .16) : c.c1, 13, o.y ? o.y - 4 : 388);
  x += C(208, 414, 3.4, shade(c.c1, .4), { w: 1.4 }) + (o.vest || o.bow ? '' : C(208, 446, 3.4, shade(c.c1, .4), { w: 1.4 }));
  x += L('M144 446L172 446M228 446L256 446', ink(c.c1), 2.2) + P('M232 336L252 336L252 344L232 344Z', o.bow ? SHIRT : c.c2, { w: 1.2 }) + L('M232 340L252 340', ink(c.c1), 2);
  return x + sleeveFolds(c, .6, 40) + fold(c, 'M150 452Q156 464 154 472', .4);
}
T('suit-classic', 'Tailored suit', 'Exclusive', ['Suit', 'Tie'], { c1: K.charcoal, c2: K.crimson }, c => suit(c), Object.assign({ pats: ['solid', 'pinstripe', 'checks'] }, EXCL));
T('suit-three', 'Three-piece suit', 'Exclusive', ['Suit', 'Tie'], { c1: K.navy, c2: K.amber }, c => suit(c, { vest: 1 }), Object.assign({ pats: ['solid', 'pinstripe'] }, EXCL));
T('suit-tux', 'Tuxedo', 'Exclusive', ['Jacket', 'Bow tie'], { c1: K.black, c2: K.black }, c => suit(c, { bow: 1, satin: 1, y: 400 }), EXCL);
B('suit-trousers', 'Suit trousers', 'Exclusive', ['Main'], { c1: K.charcoal }, c => pants(c, { aw: 23, inner: [-1, 1].map(s => L(`M${legC(s, 452)} 452L${legC(s, 562)} 562`, shade(c.c1, -.25), 1.6, { op: .7 })).join('') }), Object.assign({ pats: ['solid', 'pinstripe', 'checks'] }, EXCL));
S('dress-shoes', 'Dress shoes', 'Exclusive', ['Main', 'Sole'], { c1: K.black, c2: K.cocoa }, c => both2(s => shoe(c, s, { top: 564, toe: 34, sh: 5, sy: 586 }) + hi(`M${fx(s, -16)} 569Q${fx(s, -6)} 566 ${fx(s, 6)} 568`, .5, 2.4) + L(`M${fx(s, -8)} 566L${fx(s, 10)} 566`, shade(c.c1, .3), 1.4, { op: .6 })), EXCL);
/* the all-black suit: locked to the owner's account only (black jacket, black shirt, black tie, black trousers, black shoes) */
const MINE = { unlock: { kind: 'exclusive', owner: 'me', label: 'Pulsebox admins only' } };
T('suit-black', 'All-black suit', 'Exclusive', ['Suit', 'Tie'], { c1: K.black, c2: K.black }, c => suit(c, { shirt: '#24282f' }) + pfMark(242, 352, 22), Object.assign({ pats: ['solid'] }, MINE));   /* the Pulsebox mark on the chest */
T('suit-agent', 'Agent suit', 'Exclusive', ['Suit', 'Tie'], { c1: K.black, c2: K.black }, c => suit(c), Object.assign({ pats: ['solid'] }, MINE));
B('suit-black-trousers', 'All-black trousers', 'Exclusive', ['Main'], { c1: K.black }, c => pants(c, { aw: 23, inner: [-1, 1].map(s => L(`M${legC(s, 452)} 452L${legC(s, 562)} 562`, shade(c.c1, .25), 1.6, { op: .6 })).join('') }), Object.assign({ pats: ['solid'] }, MINE));
S('suit-black-shoes', 'All-black dress shoes', 'Exclusive', ['Main', 'Sole'], { c1: K.black, c2: K.black }, c => both2(s => shoe(c, s, { top: 564, toe: 34, sh: 5, sy: 586 }) + hi(`M${fx(s, -16)} 569Q${fx(s, -6)} 566 ${fx(s, 6)} 568`, .5, 2.4)), MINE);
})();
