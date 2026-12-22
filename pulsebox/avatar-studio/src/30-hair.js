/* ==========================================================================
   Hair styles (see the hair contract in 70-render.js). Colours: c1 main, c2 second colour (tips, highlights, beads).

   How a style is built (hairKit below):
     mass   one or more closed shapes: the whole hair silhouette (cap, volume, lengths). It is drawn twice:
            behind the head (back layer) and again over the head (front layer), where it is cut away inside the
            face window, so the same shape frames the face and continues behind the head and neck.
     hl     the hairline: an open curve from the right sideburn, over the forehead, to the left one. Together
            with everything below `bot` it makes the face window; it is drawn as the hair's lower outline.
     tex    texture (strands, curls) clipped to the mass; extra back / front pieces (buns, braids, ties).
   Cranium: superellipse centre (200,158) rx 85 ry 72 (top y 86, temples x 116 / 284 at y ~146).
   ========================================================================== */

/* ---------- geometry helpers ---------- */
const HCY = 158;
/* a point on the cranium superellipse grown by vs (sides) and vt (top); a = angle in degrees (180 left, 90 top, 0 right) */
function hpt(a, vt, vs, e = 2.3) {
  const r = a * Math.PI / 180, co = Math.cos(r), si = Math.sin(r);
  return [200 + (85 + vs) * Math.sign(co) * Math.pow(Math.abs(co), 2 / e), HCY - (72 + vt) * Math.sign(si) * Math.pow(Math.abs(si), 2 / e)];
}
/* points along the dome from angle a0 to a1; bump(a) adds extra height at angle a (quiffs, side volume) */
function dome(vt, vs, a0 = 180, a1 = 0, n = 10, bump) {
  const o = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, b = bump ? bump(a) : 0; o.push(hpt(a, vt + b, vs + b * .5)); }
  return o;
}
const mir = pts => pts.map(([x, y]) => [mirX(x), y]);
const rev = pts => pts.slice().reverse();
/* path fragments (each starts with "L x y"); hp(...) joins them into a closed path */
const pt = p => f1(p[0]) + ' ' + f1(p[1]);
const cs = (pts, t = 1) => 'L' + pt(pts[0]) + (pts.length > 1 ? smooth(pts, false, t).replace(/^M[^C]*/, '') : '');
const ls = pts => pts.map(p => 'L' + pt(p)).join('');
function hp(...frags) { const d = frags.join(''); return 'M' + d.slice(1) + 'Z'; }
/* sample a Catmull-Rom curve through pts into a dense polyline */
function crPts(pts, per = 8) {
  const n = pts.length, o = [], Q = i => pts[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) {
    const p0 = Q(i - 1), p1 = Q(i), p2 = Q(i + 1), p3 = Q(i + 2);
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      o.push([0, 1].map(j => .5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  o.push(pts[n - 1]); return o;
}
/* evenly spaced points (and directions) along a polyline */
function along(poly, step) {
  const o = []; let acc = 0;
  o.push({ x: poly[0][0], y: poly[0][1], a: Math.atan2(poly[1][1] - poly[0][1], poly[1][0] - poly[0][0]) });
  for (let i = 1; i < poly.length; i++) {
    const [x0, y0] = poly[i - 1], [x1, y1] = poly[i], l = Math.hypot(x1 - x0, y1 - y0); if (!l) continue;
    let s = step - acc;
    while (s <= l) { o.push({ x: x0 + (x1 - x0) * s / l, y: y0 + (y1 - y0) * s / l, a: Math.atan2(y1 - y0, x1 - x0) }); s += step; }
    acc = l - (s - step);
  }
  return o;
}
/* a scalloped (curly) edge through pts: arcs bulging to the left of the direction of travel (outwards for a
   left-to-right dome, downwards for a right-to-left hairline). Returns a fragment. */
function bumps(pts, step, k = .62, seed = 1, jit = .18) {
  const R = rng(seed), poly = crPts(pts, 10), sp = along(poly, step), last = poly[poly.length - 1];
  if (Math.hypot(last[0] - sp[sp.length - 1].x, last[1] - sp[sp.length - 1].y) > step * .4) sp.push({ x: last[0], y: last[1] }); else sp[sp.length - 1] = { x: last[0], y: last[1] };
  let d = 'L' + pt([sp[0].x, sp[0].y]);
  for (let i = 1; i < sp.length; i++) {
    const l = Math.hypot(sp[i].x - sp[i - 1].x, sp[i].y - sp[i - 1].y), r = Math.max(l * .51, l * k * (1 + (R() - .5) * 2 * jit));
    d += `A${f1(r)} ${f1(r)} 0 0 1 ${f1(sp[i].x)} ${f1(sp[i].y)}`;
  }
  return d;
}
const Qd = (a, b, c) => `M${pt(a)}Q${pt(b)} ${pt(c)}`;

/* ---------- rendering kit ---------- */
function hairGrad(c) {
  const id = c.uid + 'hgr';
  if (!c._hg) {
    c._hg = 1;
    c.def(`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="${shade(c.c1, .07)}"/><stop offset=".48" stop-color="${c.c1}"/><stop offset="1" stop-color="${shade(c.c1, -.24)}"/></linearGradient>`);
  }
  return `url(#${id})`;
}
let HKEY = 0;
function clipG(c, d, inner, rule) {
  const id = c.uid + 'hc' + (++HKEY).toString(36);
  c.def(`<clipPath id="${id}"${rule ? ' clip-rule="evenodd"' : ''}>${[].concat(d).map(x => `<path d="${x}"${rule ? ' clip-rule="evenodd"' : ''}/>`).join('')}</clipPath>`);
  return g(inner, `clip-path="url(#${id})"`);
}
/* a hair shape: gradient fill, clipped texture, clean outline. fill may be overridden (ombre etc.) */
function hmass(c, d, tex = '', fill, o = {}) {
  return P(d, fill || hairGrad(c), { w: 0 }) + (tex ? clipG(c, d, tex) : '') + `<path d="${d}" fill="none" stroke="${o.ink || ink(c.c1)}" stroke-width="${o.w || 3.6}" stroke-linejoin="round"/>`;
}
const hDark = (c, k = -.32) => shade(c.c1, k), hLite = (c, k = .34) => shade(c.c1, k);
/* texture strokes */
const tx = (c, ds, w = 2.3, op = .55) => [].concat(ds).map(d => L(d, hDark(c), w, { op })).join('');
const hi = (c, ds, w = 5, op = .5) => [].concat(ds).map(d => L(d, hLite(c), w, { op })).join('');
/* a soft shine arc along the dome (top-left) */
const shine = (c, vt, vs, a0 = 152, a1 = 112, inset = 9, w = 5, op = .5) => hi(c, smooth(dome(vt - inset, vs - inset, a0, a1, 4), false), w, op);

/*
  hairKit(c, spec) -> { back, front }
   spec.m      mass path or list of mass paths (or {d, tex, fill})
   spec.tex    texture for the main mass (clipped to it)
   spec.hl     hairline points (right sideburn -> forehead -> left sideburn) or { d, a, b } (a = start, b = end point)
   spec.t      hairline tension (default .9)
   spec.bot    the window reaches down to this y (default: the lower hairline end); below it the front shows nothing
   spec.back   extra svg behind (drawn first), spec.backTop extra svg behind but over the mass
   spec.front  extra svg over everything, spec.frontUnder extra svg in front but under the mass
   spec.over   masses drawn whole in front of the head (not cut by the window): curly tops, puffs, buns on top
   spec.noShadow  no soft shadow on the forehead
*/
function hairKit(c, s) {
  const masses = [].concat(s.m || []).map(m => typeof m === 'string' ? { d: m } : m);
  if (masses[0] && s.tex) masses[0].tex = (masses[0].tex || '') + s.tex;
  const art = masses.map(m => hmass(c, m.d, m.tex, m.fill, m)).join('');
  let front = s.frontUnder || '';
  if (s.hl && masses.length) {
    let hd, a, b;
    if (Array.isArray(s.hl)) { hd = smooth(s.hl, false, s.t ?? .9); a = s.hl[0]; b = s.hl[s.hl.length - 1]; } else ({ d: hd, a, b } = s.hl);
    const bot = s.bot ?? Math.max(a[1], b[1]);
    const win = hd + `L${pt(b)}L${f1(b[0])} ${bot}L-80 ${bot}L-80 780L480 780L480 ${bot}L${f1(a[0])} ${bot}Z`;
    const outside = `M-100 -100H500V800H-100Z` + win;
    const md = masses.map(m => m.d);
    /* a soft shadow the hair casts on the forehead */
    const sh = s.noShadow ? '' : clipG(c, win.replace(/^M/, 'M'), L(hd, shade(c.skin || '#c98a5c', -.35), 9, { op: .28, a: 'transform="translate(0 5)"' }));
    front += sh + clipG(c, outside, art, true) + clipG(c, md, L(hd, ink(c.c1), 3.6));
  } else front += art;
  const over = [].concat(s.over || []).map(m => typeof m === 'string' ? { d: m } : m).map(m => hmass(c, m.d, m.tex, m.fill, m)).join('');
  return { back: (s.back || '') + art + (s.backTop || ''), front: front + over + (s.front || '') };
}


/* ---------- more building blocks ---------- */
/* pointed locks along a root line (right -> left): a hairline fragment. depth = lock length, lean = sideways sweep */
function locksF(base, n, depth, lean = 0, seed = 3, jit = .3) {
  const R = rng(seed), poly = crPts(base, 10);
  let len = 0; for (let i = 1; i < poly.length; i++) len += Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]);
  const sp = along(poly, len / n - .01).slice(0, n + 1), last = poly[poly.length - 1]; sp[n] = { x: last[0], y: last[1], a: sp[n - 1].a };
  let d = 'L' + pt([sp[0].x, sp[0].y]);
  for (let i = 0; i < n; i++) {
    const r0 = sp[i], r1 = sp[i + 1], a = Math.atan2(r1.y - r0.y, r1.x - r0.x), nx = Math.sin(a), ny = -Math.cos(a), tx_ = Math.cos(a), ty = Math.sin(a);
    const dp = depth * (1 + (R() - .5) * 2 * jit), mx = (r0.x + r1.x) / 2, my = (r0.y + r1.y) / 2;
    const tip = [mx + nx * dp + tx_ * lean, my + ny * dp + ty * lean];
    d += `Q${pt([r0.x + nx * dp * .55 + tx_ * lean * .2, r0.y + ny * dp * .55 + ty * lean * .2])} ${pt(tip)}Q${pt([r1.x + nx * dp * .3, r1.y + ny * dp * .3])} ${pt([r1.x, r1.y])}`;
  }
  return d;
}
/* join hairline pieces into { d, a, b } for hairKit: pieces are fragments ("L..."), the first point is a, the last b */
function hlJoin(a, b, ...frags) { return { d: 'M' + frags.join('').slice(1), a, b }; }
/* jagged bottom ends for long hair, right -> left: alternating roots and tips */
function zigPts(xr, xl, y, n, depth, seed = 5, curve = 0) {
  const R = rng(seed), o = [];
  for (let i = 0; i <= 2 * n; i++) {
    const t = i / (2 * n), x = xr + (xl - xr) * t, cy = y - curve * Math.sin(Math.PI * t);
    o.push([x, cy + (i % 2 ? depth * (.7 + R() * .5) : 0)]);
  }
  return o;
}
/* the short cap: dome + sideburns, closed through the face (hidden by the window) */
function capM(vt, vs, sb = 184, bump, sx = 0, n = 12) {
  return hp(ls([[114 - sx, sb]]), cs([[110 - sx, 166]].concat(dome(vt, vs, 172, 8, n, bump), [[290 + sx, 166]])), ls([[286 + sx, sb], [200, 196]]));
}
/* long hair: dome, sides falling to y len, jagged ends. flare widens the ends */
function longM(vt, vs, len, o = {}) {
  const fl = o.flare ?? 10, R = [[300 + vs * .5, 200], [302 + fl * .3, 240], [293 + fl * .7, (len + 236) / 2], [292 + fl, len - 14]];
  const top = dome(vt, vs, 172, 8, 12, o.bump);
  const ends = zigPts(R[3][0] - 6, mirX(R[3][0] - 6), len, o.n ?? 5, o.depth ?? 14, o.seed ?? 5, o.curve ?? -10);
  return hp(cs(mir(rev(R)).concat(top, R), .95), cs(ends, .5));
}
/* curly outline: dome with scallops, sides down to y len (curls all the way) */
function curlyM(vt, vs, len, step = 18, seed = 2, flare = 14) {
  const R = [[297 + vs * .5, 196], [296 + flare * .5, (len + 196) / 2], [288 + flare, len]];
  const ptsOut = mir(rev(R)).concat(dome(vt, vs, 172, 8, 12), R);
  const bottom = [[R[2][0] - 10, len + 6], [240, len + 14], [200, len + 16], [160, len + 14], [mirX(R[2][0] - 10), len + 6]];
  return hp(bumps(ptsOut, step, .64, seed), bumps(bottom, step, .6, seed + 1));
}
/* an elliptical cloud of curls (afros, puffs, buns) */
function cloudD(cx, cy, rx, ry, step, seed = 4, k = .62) {
  const pts = []; for (let i = 0; i <= 36; i++) { const a = Math.PI + i / 36 * 2 * Math.PI; pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
  return hp(bumps(pts, step, k, seed));
}
/* coil texture: small crescents (shadow bottom-right, light top-left) on a jittered grid */
function coils(c, x0, y0, x1, y1, step, r, seed = 7, op = .6) {
  const R = rng(seed), dk = hDark(c, -.34), lt = hLite(c, .36); let a = '', b = '';
  for (let y = y0, row = 0; y <= y1; y += step * .8, row++) for (let x = x0 + (row % 2) * step / 2; x <= x1; x += step) {
    const px = x + (R() - .5) * step * .5, py = y + (R() - .5) * step * .4, rr = r * (.8 + R() * .4);
    a += `M${f1(px - rr * .94)} ${f1(py + rr * .34)}A${f1(rr)} ${f1(rr)} 0 0 0 ${f1(px + rr * .94)} ${f1(py + rr * .34)}`;
    b += `M${f1(px - rr * .94)} ${f1(py - rr * .34)}A${f1(rr)} ${f1(rr)} 0 0 1 ${f1(px + rr * .34)} ${f1(py - rr * .94)}`;
  }
  return `<path d="${a}" fill="none" stroke="${dk}" stroke-width="${f1(Math.max(1.6, r * .32))}" stroke-linecap="round" opacity="${op}"/>` +
    `<path d="${b}" fill="none" stroke="${lt}" stroke-width="${f1(Math.max(1.4, r * .26))}" stroke-linecap="round" opacity="${op * .8}"/>`;
}
/* stubble dots for buzz cuts */
function stubble(c, x0, y0, x1, y1, step = 7, seed = 9) {
  const R = rng(seed); let d = '';
  for (let y = y0; y <= y1; y += step) for (let x = x0; x <= x1; x += step) { const px = x + (R() - .5) * step * .7, py = y + (R() - .5) * step * .7; d += `M${f1(px)} ${f1(py)}l.1 1.6`; }
  return `<path d="${d}" fill="none" stroke="${shade(c.c1, -.25)}" stroke-width="2" stroke-linecap="round" opacity=".45"/>`;
}
/* braids: overlapping lobes along a centre line (pts top -> bottom); w = width */
function plait(c, pts, w, o = {}) {
  const poly = crPts(pts, 10), sp = along(poly, w * .4), fill = o.fill || c.c1, dk = shade(fill, -.16), out = ink(c.c1), n = sp.length;
  let s = limb(smooth(pts, false), shade(fill, -.28), w * .6, { o: out, ow: 5 });
  sp.forEach((p, i) => {
    const sd = i % 2 ? 1 : -1, taper = o.taper === false ? 1 : clamp((n - i) / 3, .6, 1), ww = w * taper;
    const nx = Math.sin(p.a), ny = -Math.cos(p.a), x = p.x + nx * sd * ww * .17, y = p.y + ny * sd * ww * .17;
    const rot = p.a * 180 / Math.PI + sd * 38;
    s += trf(P(ellD(0, 0, ww * .46, ww * .3), sd > 0 ? dk : fill, { o: out, w: 2.6 }) + L(`M${f1(-ww * .22)} ${f1(-ww * .09)}Q0 ${f1(-ww * .18)} ${f1(ww * .2)} ${f1(-ww * .1)}`, shade(fill, .35), 2, { op: .55 }), `translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)})`);
  });
  const end = sp[n - 1];
  return { svg: s, end: [end.x, end.y], a: end.a };
}
/* a hair tie / cuff / bead at (x,y) across direction a */
function tie(x, y, a, w, col, h = 7) {
  return trf(P(`M${f1(-w / 2)} ${f1(-h / 2)}h${f1(w)}q2 ${f1(h / 2)} 0 ${f1(h)}h${f1(-w)}q-2 ${f1(-h / 2)} 0 ${f1(-h)}Z`, col, { w: 2.6 }) + L(`M${f1(-w / 2 + 2)} ${f1(-h / 2 + 2)}h${f1(w * .45)}`, shade(col, .45), 1.8, { op: .7 }), `translate(${f1(x)} ${f1(y)}) rotate(${f1(a * 180 / Math.PI - 90)})`);
}
/* a rope-like strand (locs, twists, box braids): stroke + texture marks across it */
function strand(c, pts, w, kind = 'loc', fill) {
  fill = fill || c.c1; const d = smooth(pts, false), poly = crPts(pts, 8), sp = along(poly, kind === 'twist' ? w * .8 : kind === 'braid' ? w * .62 : w * .95);
  let marks = '';
  sp.slice(1).forEach((p, i) => {
    const nx = Math.sin(p.a), ny = -Math.cos(p.a), tx_ = Math.cos(p.a), ty = Math.sin(p.a), h = w / 2;
    if (kind === 'braid') marks += `M${f1(p.x + nx * h)} ${f1(p.y + ny * h)}L${f1(p.x + tx_ * w * .35)} ${f1(p.y + ty * w * .35)}L${f1(p.x - nx * h)} ${f1(p.y - ny * h)}`;
    else if (kind === 'twist') marks += `M${f1(p.x + nx * h - tx_ * w * .35)} ${f1(p.y + ny * h - ty * w * .35)}Q${f1(p.x + tx_ * 2)} ${f1(p.y + ty * 2)} ${f1(p.x - nx * h + tx_ * w * .35)} ${f1(p.y - ny * h + ty * w * .35)}`;
    else marks += `M${f1(p.x + nx * h * .85)} ${f1(p.y + ny * h * .85)}Q${f1(p.x + tx_ * 3)} ${f1(p.y + ty * 3)} ${f1(p.x - nx * h * .85)} ${f1(p.y - ny * h * .85)}`;
  });
  const lite = poly.map(([x, y], i) => { const q = poly[Math.min(i + 1, poly.length - 1)], p0 = poly[Math.max(i - 1, 0)], a = Math.atan2(q[1] - p0[1], q[0] - p0[0]); return [x - Math.sin(a) * w * .2 * (a > -Math.PI / 2 && a < Math.PI / 2 ? 1 : -1), y + Math.cos(a) * w * .2]; });
  return limb(d, fill, w, { o: ink(c.c1), ow: 5.5 }) + `<path d="${marks}" fill="none" stroke="${shade(fill, -.32)}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>` +
    L(smooth(lite.filter((_, i) => i % 4 === 0), false), shade(fill, .35), Math.max(1.6, w * .16), { op: .45 });
}
/* a coiled knot (bantu knots, small buns) */
function knot(c, x, y, r, fill) {
  fill = fill || c.c1;
  return C(x, y, r, fill, { o: ink(c.c1), w: 3 }) + L(`M${f1(x - r * .62)} ${f1(y + r * .2)}A${f1(r * .62)} ${f1(r * .62)} 0 1 1 ${f1(x + r * .3)} ${f1(y + r * .55)}M${f1(x - r * .25)} ${f1(y + r * .05)}A${f1(r * .3)} ${f1(r * .3)} 0 1 1 ${f1(x + r * .1)} ${f1(y + r * .3)}`, isDark(fill) ? shade(fill, .3) : shade(fill, -.32), 2.2, { op: .8 }) +
    L(`M${f1(x - r * .55)} ${f1(y - r * .45)}A${f1(r * .75)} ${f1(r * .75)} 0 0 1 ${f1(x + r * .1)} ${f1(y - r * .72)}`, shade(fill, .45), 3, { op: .6 });
}
/* gradient helpers for two-colour styles */
function vgrad(c, key, stops, y1, y2) {
  const id = c.uid + 'hv' + key;
  c.def(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}">${stops.map(([o, col]) => `<stop offset="${o}" stop-color="${col}"/>`).join('')}</linearGradient>`);
  return `url(#${id})`;
}
const ombre = (c, y1, y2) => vgrad(c, 'om', [[0, c.c1], [.35, c.c1], [1, c.c2]], y1, y2);
const fadeFill = (c, y1, y2) => vgrad(c, 'fd', [[0, c.c1], [1, mix(c.c1, c.skin || '#c98a5c', .72)]], y1, y2);

/* ---------- standard hairlines (right sideburn -> forehead -> left sideburn) ---------- */
const HL = {
  natural: (y = 116, sb = 184) => [[285, sb], [282, 160], [273, 138], [252, y + 7], [226, y + 1], [200, y], [174, y + 1], [148, y + 7], [127, 138], [118, 160], [115, sb]],
  /* long hair framing the face: inner edge at x ix beside the eyes, down to y by */
  curtain: (top, ix = 270, by = 262) => [[284, by], [ix + 3, by - 26], [ix, 200], [ix - 1, 166]].concat(top, [[mirX(ix - 1), 166], [mirX(ix), 200], [mirX(ix + 3), by - 26], [116, by]]),
  midTop: (py = 102) => [[262, 136], [240, 118], [216, py + 6], [200, py], [184, py + 6], [160, 118], [138, 136]],
  sideTopR: px => rev(mir(HL.sideTop(px))),
  sideTop: (px = 152) => [[264, 140], [244, 128], [214, 118], [184, 106], [px + 8, 98], [px, 95], [px - 8, 102], [138, 124]],
};
/* a whole hairline built with pointed locks across the forehead */
const lockLine = (base, n, depth, lean, seed, sb = 184) => hlJoin([285, sb], [115, sb], cs([[285, sb], [283, 160], base[0]]), locksF(base, n, depth, lean, seed), cs([base[base.length - 1], [117, 160], [115, sb]]));

/* ==========================================================================
   Styles
   ========================================================================== */
const HAIR = [];
const hair = (id, name, group, o, draw) => HAIR.push(Object.assign({ id, name, group, colors: ['Hair'], pal: 'hair', def: { c1: '#3f2b20' }, top: 72, wide: 96, draw }, o));
const two = (label, c1, c2) => ({ colors: ['Hair', label], def: { c1, c2 } });

/* ===== Short ===== */
hair('short-crop', 'Short crop', 'Short', { top: 68, wide: 94 }, c => hairKit(c, {
  m: capM(20, 9), hl: lockLine([[272, 136], [250, 124], [200, 120], [150, 124], [128, 136]], 7, 9, -4, 3),
  tex: tx(c, [Qd([214, 74], [238, 94], [256, 120]), Qd([186, 74], [168, 94], [160, 118]), Qd([238, 80], [270, 100], [282, 138]), Qd([164, 80], [132, 100], [120, 138]), Qd([200, 72], [200, 96], [204, 118])]) + shine(c, 20, 9, 150, 110),
}));
hair('side-part', 'Side part', 'Short', { top: 62, wide: 95, def: { c1: '#5a3a26' } }, c => hairKit(c, {
  m: capM(22, 10, 184, a => a < 100 && a > 20 ? 6 * Math.sin((a - 20) / 80 * Math.PI) : 0),
  hl: hlJoin([285, 184], [115, 184], cs([[285, 184], [283, 160], [274, 140], [250, 128], [214, 120], [184, 108], [160, 98], [152, 94]], .9), cs([[152, 94], [146, 104], [134, 120], [122, 140], [117, 162], [115, 184]], .9)),
  tex: tx(c, [Qd([156, 92], [200, 76], [256, 94]), Qd([158, 98], [214, 90], [270, 118]), Qd([166, 104], [232, 106], [278, 146]), Qd([148, 92], [130, 104], [121, 132])]) + hi(c, [Qd([170, 84], [210, 72], [246, 84])], 5, .5),
}));
hair('quiff', 'Quiff', 'Short', { top: 48, wide: 95, def: { c1: '#74492c' } }, c => {
  const bump = a => a > 50 && a < 140 ? 18 * Math.sin((a - 50) / 90 * Math.PI) : 0;
  return hairKit(c, {
    m: capM(16, 9, 182, bump, 0, 16), hl: hlJoin([285, 182], [115, 182], cs([[285, 182], [283, 160], [274, 140], [256, 126], [234, 118]]), cs([[234, 118], [214, 104], [196, 100], [174, 110], [150, 120], [128, 136], [118, 160], [115, 182]], .9)),
    tex: tx(c, [Qd([170, 108], [176, 70], [222, 54]), Qd([196, 100], [206, 70], [246, 64]), Qd([220, 108], [240, 80], [268, 86]), Qd([150, 118], [140, 90], [176, 64]), Qd([128, 134], [120, 110], [136, 92])]) +
      hi(c, [Qd([156, 92], [170, 62], [206, 56])], 6, .45),
  });
});
hair('textured-crop', 'Textured crop', 'Short', { top: 62, wide: 95, def: { c1: '#2e211b' } }, c => {
  const top = dome(22, 10, 172, 8, 14).map(([x, y], i) => [x, y + (i % 2 ? 5 : -2)]);
  const m = hp(ls([[114, 184]]), cs([[110, 166]].concat(top, [[290, 166]]), .55), ls([[286, 184], [200, 196]]));
  return hairKit(c, {
    m, hl: lockLine([[274, 134], [250, 128], [200, 128], [150, 128], [126, 134]], 8, 11, -2, 11),
    tex: tx(c, [Qd([150, 84], [160, 104], [150, 126]), Qd([176, 76], [184, 100], [174, 128]), Qd([204, 74], [210, 100], [202, 128]), Qd([232, 78], [238, 100], [230, 128]), Qd([258, 88], [262, 108], [256, 128]), Qd([128, 102], [132, 118], [124, 134]), Qd([274, 104], [276, 118], [276, 134])], 2.2, .6) +
      hi(c, [Qd([150, 92], [166, 76], [190, 72]), Qd([142, 110], [146, 100], [152, 96])], 4, .45),
  });
});
hair('messy', 'Messy', 'Short', { top: 54, wide: 100, def: { c1: '#8d5a34' } }, c => {
  const R = rng(21), top = dome(24, 12, 174, 6, 16).map(([x, y], i) => i % 2 ? [x + (R() - .5) * 6, y + 7] : [x + (R() - .5) * 8, y - 6 - R() * 6]);
  const m = hp(ls([[113, 186]]), cs([[106, 168]].concat(top, [[294, 168]]), .5), ls([[287, 186], [200, 196]]));
  return hairKit(c, {
    m, hl: lockLine([[274, 138], [244, 126], [204, 124], [160, 128], [126, 138]], 6, 16, -6, 7),
    tex: tx(c, [Qd([176, 84], [190, 104], [176, 124]), Qd([214, 78], [226, 98], [214, 122]), Qd([248, 86], [262, 108], [262, 130]), Qd([148, 96], [142, 116], [132, 130]), Qd([200, 70], [180, 80], [160, 76])]) +
      hi(c, [Qd([156, 84], [176, 70], [196, 74]), Qd([222, 74], [240, 72], [252, 82])], 4.5, .45),
  });
});
function spikyM(len, n, rootVt, seed) {
  const R = rng(seed), pts = [];
  for (let i = 0; i <= 2 * n; i++) { const a = 176 - i / (2 * n) * 172; pts.push(i % 2 ? hpt(a, len + (R() - .5) * 8, 10 + len * .35 * Math.abs(Math.cos(a * Math.PI / 180))) : hpt(a, rootVt, 8)); }
  return hp(ls([[114, 184]]), cs([[110, 168]].concat(pts, [[290, 168]]), .32), ls([[286, 184], [200, 196]]));
}
hair('spiky', 'Spiky', 'Short', { top: 50, wide: 104, def: { c1: '#1b1412' } }, c => hairKit(c, {
  m: spikyM(36, 7, 14, 4), hl: lockLine([[274, 136], [240, 126], [200, 124], [160, 126], [126, 136]], 5, 13, -3, 5),
  tex: tx(c, [Qd([200, 120], [198, 96], [200, 64]), Qd([170, 120], [160, 96], [150, 72]), Qd([232, 120], [242, 96], [254, 74]), Qd([140, 130], [130, 110], [118, 96]), Qd([262, 130], [272, 110], [284, 98])]) + hi(c, [Qd([150, 96], [160, 78], [176, 68])], 4.5, .5),
}));
hair('spiky-tips', 'Frosted spikes', 'Short', Object.assign({ top: 50, wide: 104 }, two('Tips', '#5a3a26', '#f1d9a2')), c => hairKit(c, {
  m: { d: spikyM(34, 8, 16, 8), fill: vgrad(c, 'tp', [[0, c.c2], [.3, c.c2], [1, c.c1]], 50, 108) }, hl: lockLine([[274, 136], [240, 126], [200, 124], [160, 126], [126, 136]], 5, 13, -3, 5),
  tex: tx(c, [Qd([200, 120], [198, 96], [200, 64]), Qd([170, 120], [160, 96], [150, 72]), Qd([232, 120], [242, 96], [254, 74])]) + hi(c, [Qd([150, 96], [160, 78], [176, 68])], 4.5, .4),
}));
hair('crest', 'Soft crest', 'Short', Object.assign({ top: 40, wide: 92 }, two('Crest', '#2e211b', '#3fa2ff')), c => {
  const side = { d: capM(5, 4, 182), fill: mix(c.c1, c.skin || '#c98a5c', .35), tex: stubble(c, 110, 90, 290, 184), ink: shade(mix(c.c1, c.skin || '#c98a5c', .35), -.45), w: 2.6 };
  const R = [[226, 124], [234, 96], [236, 74], [226, 54], [206, 40], [184, 44], [168, 62], [162, 90], [168, 116], [176, 124]];
  const crest = { d: hp(cs(R, .7), ls([[200, 128]])), fill: vgrad(c, 'cr', [[0, c.c2], [.5, mix(c.c1, c.c2, .5)], [1, c.c1]], 40, 120), tex: tx(c, [Qd([200, 120], [196, 80], [212, 48]), Qd([182, 118], [176, 86], [186, 56]), Qd([218, 118], [222, 90], [224, 66])]) + hi(c, [Qd([178, 92], [178, 62], [196, 48])], 4, .5) };
  return hairKit(c, { m: [side, crest], hl: HL.natural(118, 182) });
});
hair('undercut', 'Swept undercut', 'Short', { top: 50, wide: 96, def: { c1: '#a8703f' } }, c => {
  const sideF = mix(c.c1, c.skin || '#c98a5c', .4);
  const side = { d: capM(4, 4, 182), fill: sideF, tex: stubble(c, 110, 90, 290, 184), ink: shade(sideF, -.45), w: 2.6 };
  const top = { d: hp(cs([[132, 122], [124, 96], [140, 66], [182, 50], [230, 54], [270, 74], [288, 106], [290, 132], [278, 120], [262, 112]], .9), cs([[262, 112], [230, 112], [196, 116], [164, 124], [140, 132]], .9)),
    tex: tx(c, [Qd([140, 120], [170, 70], [250, 70]), Qd([150, 124], [196, 84], [272, 92]), Qd([170, 120], [230, 96], [284, 118]), Qd([136, 104], [150, 74], [196, 60])]) + hi(c, [Qd([150, 80], [176, 60], [214, 58])], 5, .45) };
  return hairKit(c, { m: [side, top], hl: HL.natural(118, 182) });
});
hair('slicked-back', 'Slicked back', 'Short', { top: 66, wide: 93, def: { c1: '#1b1412' } }, c => hairKit(c, {
  m: capM(20, 8, 182), hl: hlJoin([285, 182], [115, 182], cs([[285, 182], [283, 160], [274, 138], [254, 118], [228, 110], [212, 112], [200, 108], [188, 112], [172, 110], [146, 118], [126, 138], [117, 160], [115, 182]], .85)),
  tex: tx(c, [140, 164, 188, 212, 236, 260].map(x => Qd([x + (x - 200) * .1, 116], [x + (x - 200) * .12, 86], [x + (x - 200) * .5, 70])), 2.1, .55) + shine(c, 20, 8, 150, 100, 10, 5, .55) + hi(c, Qd([236, 80], [256, 86], [270, 100]), 3, .3),
}));
hair('curtains', 'Curtains', 'Short', { top: 64, wide: 96, def: { c1: '#c48a4e' } }, c => hairKit(c, {
  m: capM(22, 11, 190), hl: hlJoin([286, 190], [114, 190], cs([[286, 190], [284, 168], [276, 152], [268, 150]], .9), cs([[268, 150], [258, 132], [236, 116], [212, 106], [200, 100], [188, 106], [164, 116], [142, 132], [132, 150]], .9), cs([[132, 150], [124, 152], [116, 168], [114, 190]], .9)),
  tex: tx(c, [Qd([204, 104], [240, 112], [266, 146]), Qd([210, 92], [258, 100], [280, 150]), Qd([196, 104], [160, 112], [134, 146]), Qd([190, 92], [142, 100], [120, 150]), Qd([200, 98], [200, 80], [204, 70])]) + hi(c, [Qd([150, 92], [174, 76], [196, 78]), Qd([212, 80], [236, 78], [256, 92])], 4.5, .45),
}));
hair('pixie', 'Pixie', 'Short', { top: 64, wide: 96, def: { c1: '#74492c' } }, c => hairKit(c, {
  m: capM(20, 10, 200),
  hl: hlJoin([284, 200], [116, 200], locksF([[284, 200], [282, 178], [280, 160]], 2, 6, 2, 3), cs([[280, 160], [272, 140], [256, 128], [236, 120]]), locksF([[236, 120], [200, 130], [170, 138], [146, 146]], 4, 10, -6, 4), cs([[146, 146], [132, 148], [122, 156]]), locksF([[122, 156], [118, 176], [116, 200]], 2, 6, 2, 6)),
  tex: tx(c, [Qd([240, 84], [204, 96], [176, 136]), Qd([256, 96], [224, 108], [198, 130]), Qd([214, 76], [178, 90], [150, 140]), Qd([272, 118], [278, 150], [280, 176]), Qd([132, 120], [122, 150], [120, 178])]) + shine(c, 20, 10, 140, 104),
}));
hair('pixie-streak', 'Streaked pixie', 'Short', Object.assign({ top: 64, wide: 96 }, two('Streak', '#1b1412', '#d64ee0')), c => {
  const streak = ['M222 74Q196 98 178 148', 'M238 80Q212 104 196 146'].map(d => L(d, ink(c.c2), 9, { op: .5 }) + L(d, c.c2, 6.5) + L(d, shade(c.c2, .4), 2, { op: .6 })).join('');
  return hairKit(c, {
    m: capM(20, 10, 196),
    hl: hlJoin([284, 196], [116, 196], cs([[284, 196], [281, 166], [270, 140]]), locksF([[270, 140], [248, 130], [214, 134], [180, 140], [150, 148]], 5, 9, -8, 9), cs([[150, 148], [130, 150], [120, 166], [116, 196]])),
    tex: streak + tx(c, [Qd([246, 84], [216, 100], [186, 138]), Qd([262, 100], [244, 120], [220, 134])]) + shine(c, 20, 10, 140, 104),
  });
});
hair('mop-top', 'Mop top', 'Short', { top: 62, wide: 100, def: { c1: '#d9a865' } }, c => hairKit(c, {
  m: capM(24, 13, 204, null, 2), hl: hlJoin([286, 204], [114, 204], locksF([[286, 204], [282, 176], [276, 152]], 2, 8, 0, 4), locksF([[276, 146], [240, 136], [200, 135], [160, 136], [124, 146]], 7, 7, -1, 12), locksF([[124, 152], [118, 176], [114, 204]], 2, 8, 0, 8)),
  tex: tx(c, [Qd([200, 72], [196, 110], [190, 140]), Qd([176, 76], [160, 112], [150, 140]), Qd([226, 76], [238, 112], [242, 140]), Qd([150, 88], [128, 120], [124, 150]), Qd([252, 88], [276, 120], [280, 150])]) + shine(c, 24, 13, 150, 106),
}));
hair('swept-fringe', 'Swept fringe', 'Short', { top: 62, wide: 98, def: { c1: '#3f2b20' } }, c => hairKit(c, {
  m: capM(22, 12, 206, a => a < 120 && a > 40 ? 4 : 0),
  hl: hlJoin([286, 206], [114, 206], locksF([[286, 206], [282, 180], [278, 158]], 2, 7, 1, 6), cs([[278, 158], [272, 136], [258, 122]]), locksF([[258, 122], [226, 124], [196, 132], [166, 142], [138, 152]], 5, 12, -9, 14), cs([[138, 152], [126, 160]]), locksF([[126, 160], [120, 184], [114, 206]], 2, 7, 1, 2)),
  tex: tx(c, [Qd([258, 82], [214, 100], [170, 140]), Qd([244, 76], [196, 90], [144, 148]), Qd([270, 100], [240, 112], [204, 132]), Qd([280, 124], [282, 160], [282, 186])]) + shine(c, 22, 12, 150, 108),
}));

/* ===== Buzz & bald ===== */
const buzzFill = c => mix(c.c1, c.skin || '#c98a5c', .3);
hair('buzz-cut', 'Buzz cut', 'Buzz & bald', { top: 82, wide: 88, hatClip: false, def: { c1: '#1b1412' } }, c => hairKit(c, {
  m: { d: capM(4, 4, 180), fill: buzzFill(c), ink: shade(buzzFill(c), -.42), w: 2.6, tex: stubble(c, 110, 84, 290, 182) + shine(c, 4, 4, 150, 112, 10, 6, .3) }, hl: HL.natural(114, 180),
}));
hair('skin-fade', 'Fade', 'Buzz & bald', { top: 72, wide: 92, def: { c1: '#2e211b' } }, c => hairKit(c, {
  m: { d: capM(14, 6, 180), fill: vgrad(c, 'fd', [[0, c.c1], [.42, c.c1], [1, mix(c.c1, c.skin || '#c98a5c', .75)]], 96, 178), ink: shade(c.c1, -.35), w: 3,
    tex: stubble(c, 110, 120, 290, 182) + tx(c, [Qd([158, 82], [168, 100], [160, 122]), Qd([188, 76], [194, 100], [188, 120]), Qd([220, 76], [226, 100], [220, 120]), Qd([248, 86], [254, 106], [250, 124])], 2, .45) + shine(c, 14, 6, 150, 112, 8, 4.5, .4) },
  hl: lockLine([[272, 132], [240, 124], [200, 122], [160, 124], [128, 132]], 6, 4, -2, 7, 180),
}));
hair('line-buzz', 'Buzz with line', 'Buzz & bald', { top: 82, wide: 88, hatClip: false, def: { c1: '#3f2b20' } }, c => {
  const k = hairKit(c, { m: { d: capM(4, 4, 180), fill: buzzFill(c), ink: shade(buzzFill(c), -.42), w: 2.6, tex: stubble(c, 110, 84, 290, 182) + shine(c, 4, 4, 150, 112, 10, 6, .3) }, hl: HL.natural(114, 180) });
  k.front += L('M120 126Q132 102 152 92', mix(c.skin || '#c98a5c', '#ffffff', .1), 3, { op: .9 });
  return k;
});
hair('bald', 'Bald', 'Buzz & bald', { top: 86, wide: 86, hatClip: false, bald: true, colors: ['Brows'], def: { c1: '#3f2b20' } }, c => ({ front: '' }));
hair('bald-shine', 'Bald with shine', 'Buzz & bald', { top: 86, wide: 86, hatClip: false, bald: true, colors: ['Brows'], def: { c1: '#3f2b20' } }, c => ({
  front: P('M150 104Q170 92 196 92Q180 98 166 110Q158 116 150 104Z', '#ffffff', { w: 0, op: .45 }) + C(210, 96, 4, '#ffffff', { w: 0, op: .4 }),
}));
hair('waves', 'Waves', 'Buzz & bald', { top: 78, wide: 90, hatClip: false, def: { c1: '#1b1412' } }, c => {
  const f = mix(c.c1, c.skin || '#c98a5c', .14);
  let w = '';
  for (let k = 0; k < 4; k++) { const pts = dome(-2 - k * 10, -4 - k * 8, 166, 14, 24).map(([x, y], i) => [x, y + (i % 2 ? 2.2 : -2.2)]); w += smooth(pts, false, .8); }
  const waveTex = `<path d="${w}" fill="none" stroke="${shade(f, .32)}" stroke-width="3" stroke-linecap="round" opacity=".5"/><path d="${w}" fill="none" stroke="${shade(f, -.3)}" stroke-width="2" stroke-linecap="round" opacity=".5" transform="translate(0 4)"/>`;
  return hairKit(c, { m: { d: capM(8, 5, 180), fill: f, ink: ink(f), tex: waveTex + shine(c, 8, 5, 150, 112, 8, 4, .3) }, hl: HL.natural(114, 180) });
});


/* ===== Medium & long ===== */
/* the same curve on both sides */
const Qs = (a, b, e) => Qd(a, b, e) + Qd([mirX(a[0]), a[1]], [mirX(b[0]), b[1]], [mirX(e[0]), e[1]]);
const curtainJ = (ix, by, a, b, mid) => hlJoin([284, by], [116, by], cs([[284, by], [ix + 3, by - 26], [ix, 200], [ix - 1, 166], a]), mid, cs([b, [mirX(ix - 1), 166], [mirX(ix), 200], [mirX(ix + 3), by - 26], [116, by]]));
const neckShadow = (c, d, y = 250) => clipG(c, d, E(200, y, 96, 70, shade(c.c1, -.4), { w: 0, op: .55 }));
const longTex = (c, len) => tx(c, [Qs([206, 104], [256, 112], [282, 170]), Qs([214, 96], [272, 106], [294, 186]), Qs([284, 196], [292, 260], [296, len - 30]), Qs([296, 210], [302, 280], [306, len - 20]), Qs([236, 96], [280, 116], [300, 196])]);
hair('long-straight', 'Long straight', 'Long', { top: 64, wide: 108, def: { c1: '#2e211b' } }, c => {
  const m = longM(22, 12, 390);
  return hairKit(c, { m, hl: HL.curtain(HL.midTop(102)), tex: longTex(c, 390) + shine(c, 22, 12, 150, 110) + hi(c, Qd([214, 82], [240, 80], [262, 94]), 4, .4), backTop: neckShadow(c, m) });
});
hair('long-side-part', 'Long side part', 'Long', { top: 60, wide: 110, def: { c1: '#74492c' } }, c => {
  const m = longM(24, 14, 400, { bump: a => a < 110 && a > 20 ? 6 * Math.sin((a - 20) / 90 * Math.PI) : 0, seed: 8 });
  return hairKit(c, {
    m, hl: HL.curtain(HL.sideTop(152)), backTop: neckShadow(c, m),
    tex: tx(c, [Qd([158, 96], [220, 84], [274, 120]), Qd([164, 102], [236, 100], [282, 150]), Qd([172, 108], [250, 116], [282, 196]), Qd([148, 96], [128, 110], [120, 150]), Qs([288, 196], [294, 270], [298, 370]), Qs([298, 210], [304, 290], [306, 380])]) + hi(c, [Qd([176, 82], [214, 70], [252, 84])], 5, .45),
  });
});
hair('long-bangs', 'Long with bangs', 'Long', { top: 64, wide: 108, def: { c1: '#1b1412' } }, c => {
  const m = longM(22, 12, 380, { seed: 3 });
  return hairKit(c, {
    m, hl: curtainJ(270, 262, [264, 140], [136, 140], locksF([[264, 140], [232, 136], [200, 135], [168, 136], [136, 140]], 7, 7, -1, 5)), backTop: neckShadow(c, m),
    tex: tx(c, [Qd([200, 80], [200, 110], [198, 138]), Qd([176, 82], [170, 110], [164, 138]), Qd([224, 82], [230, 110], [236, 138]), Qs([150, 92], [138, 116], [132, 142]), Qs([282, 150], [290, 230], [296, 360]), Qs([296, 200], [302, 280], [306, 370])]) + shine(c, 22, 12, 150, 112),
  });
});
hair('long-wavy', 'Long wavy', 'Long', { top: 60, wide: 116, def: { c1: '#a8703f' } }, c => {
  const R = [[304, 196], [308, 226], [300, 258], [310, 292], [302, 330], [314, 366], [304, 392]];
  const m = hp(cs(mir(rev(R)).concat(dome(24, 15, 172, 8, 12), R), .95), cs(zigPts(298, 102, 394, 5, 12, 6, -8), .6));
  return hairKit(c, {
    m, hl: hlJoin([286, 266], [114, 266], cs([[286, 266], [276, 240], [272, 212], [278, 186], [270, 162]].concat(HL.midTop(102), [[130, 162], [122, 186], [128, 212], [124, 240], [114, 266]]))), backTop: neckShadow(c, m),
    tex: tx(c, [Qs([206, 104], [256, 112], [280, 160]), Qs([288, 196], [282, 226], [296, 256]), Qs([296, 258], [290, 292], [304, 326]), Qs([302, 330], [296, 360], [306, 386]), Qs([226, 92], [276, 104], [298, 190])]) + shine(c, 24, 15, 150, 110),
  });
});
hair('long-ombre', 'Long ombre', 'Long', Object.assign({ top: 64, wide: 110 }, two('Ends', '#3f2b20', '#e8c27f')), c => {
  const m = longM(22, 13, 390, { seed: 11 });
  return hairKit(c, { m: { d: m, fill: ombre(c, 120, 330) }, hl: HL.curtain(HL.sideTopR(152)), tex: longTex(c, 390) + shine(c, 22, 13, 150, 110), backTop: neckShadow(c, m) });
});
hair('long-streaks', 'Long with streaks', 'Long', Object.assign({ top: 64, wide: 110 }, two('Streaks', '#5a3a26', '#ff5aa8')), c => {
  const m = longM(22, 13, 390, { seed: 13 });
  const st = [Qd([224, 98], [286, 108], [292, 196]), Qd([292, 196], [298, 300], [298, 380]), Qd([176, 98], [114, 108], [108, 196]), Qd([108, 196], [102, 300], [102, 380])].map(d => L(d, c.c2, 8, { op: .9 }) + L(d, shade(c.c2, .35), 2.5, { op: .55 })).join('');
  return hairKit(c, { m, hl: HL.curtain(HL.midTop(102)), tex: st + longTex(c, 390) + shine(c, 22, 13, 150, 110), backTop: neckShadow(c, m) });
});
hair('half-up', 'Half up', 'Long', { top: 40, wide: 108, def: { c1: '#5a3a26' } }, c => {
  const m = longM(18, 11, 380, { seed: 17 });
  return hairKit(c, {
    m, hl: HL.curtain(HL.midTop(104)), backTop: neckShadow(c, m), back: knot(c, 200, 62, 24),
    tex: longTex(c, 380) + tx(c, [Qs([206, 104], [220, 86], [206, 76])]) + shine(c, 18, 11, 150, 112),
  });
});
function bobM(vt, vs, by, flare = 8, bump) {
  const R = [[300 + vs * .4, 200], [303 + flare * .4, 226], [302 + flare * .5, by - 12], [284, by + 6], [258, by + 2]];
  return hp(cs(mir(rev(R)).concat(dome(vt, vs, 172, 8, 12, bump), R), .9), ls([[200, by + 10]]));
}
hair('bob', 'Bob', 'Medium', { top: 62, wide: 106, def: { c1: '#1b1412' } }, c => {
  const m = bobM(22, 13, 258);
  return hairKit(c, { m, hl: HL.curtain(HL.sideTop(150), 271, 252), tex: tx(c, [Qd([158, 96], [222, 86], [276, 126]), Qd([166, 104], [240, 104], [284, 166]), Qs([284, 170], [292, 220], [290, 256]), Qd([148, 98], [128, 120], [118, 170])]) + shine(c, 22, 13, 150, 106) });
});
hair('bob-bangs', 'Bob with bangs', 'Medium', { top: 62, wide: 106, def: { c1: '#8e2f1e' } }, c => {
  const m = bobM(22, 13, 256);
  return hairKit(c, {
    m, hl: curtainJ(271, 252, [266, 138], [134, 138], locksF([[266, 138], [232, 135], [200, 134], [168, 135], [134, 138]], 8, 6, 0, 9)),
    tex: tx(c, [Qd([200, 80], [200, 110], [200, 136]), Qd([174, 82], [168, 110], [166, 136]), Qd([226, 82], [232, 110], [234, 136]), Qs([150, 92], [136, 116], [138, 138]), Qs([284, 166], [292, 220], [290, 254])]) + shine(c, 22, 13, 150, 108),
  });
});
hair('lob-wavy', 'Wavy lob', 'Medium', { top: 60, wide: 112, def: { c1: '#c48a4e' } }, c => {
  const R = [[304, 196], [308, 222], [298, 248], [308, 276], [300, 302]];
  const m = hp(cs(mir(rev(R)).concat(dome(24, 15, 172, 8, 12), R), .95), cs(zigPts(294, 106, 306, 4, 10, 4, -6), .6));
  return hairKit(c, {
    m, hl: hlJoin([284, 262], [116, 262], cs([[284, 262], [274, 236], [272, 212], [278, 186], [270, 162]].concat(HL.sideTop(150), [[126, 162], [122, 188], [128, 214], [124, 238], [116, 262]]))), backTop: neckShadow(c, m),
    tex: tx(c, [Qd([158, 96], [222, 86], [276, 126]), Qs([288, 196], [282, 222], [296, 250]), Qs([296, 254], [290, 280], [300, 300]), Qd([166, 104], [240, 104], [286, 176])]) + shine(c, 24, 15, 150, 108),
  });
});
hair('shoulder-straight', 'Shoulder length', 'Medium', { top: 64, wide: 106, def: { c1: '#e8c27f' } }, c => {
  const m = longM(22, 12, 318, { flare: 6, n: 4, depth: 10, seed: 21 });
  return hairKit(c, { m, hl: HL.curtain(HL.midTop(104)), tex: longTex(c, 318) + shine(c, 22, 12, 150, 110), backTop: neckShadow(c, m) });
});
hair('wolf-cut', 'Layered wolf cut', 'Medium', Object.assign({ top: 56, wide: 112 }, two('Tips', '#2e211b', '#25c4a8')), c => {
  const R = rng(31), top = dome(26, 14, 172, 8, 14).map(([x, y], i) => [x, y + (i % 2 ? 5 : -3)]);
  const side = [[302, 192], [310, 208], [300, 224], [310, 246], [298, 264], [306, 290], [290, 300]];
  const m = hp(cs(mir(rev(side)).concat(top, side), .45), cs(zigPts(286, 114, 300, 4, 10, 5, -4), .5));
  return hairKit(c, {
    m: { d: m, fill: vgrad(c, 'wt', [[0, c.c1], [.55, c.c1], [1, c.c2]], 150, 300) },
    hl: hlJoin([284, 262], [116, 262], locksF([[284, 262], [272, 230], [272, 196], [268, 164]], 3, 8, 2, 4), locksF([[268, 164], [262, 140], [236, 132], [200, 130], [164, 132], [138, 140], [132, 164]], 7, 12, -2, 33), locksF([[132, 164], [128, 196], [128, 230], [116, 262]], 3, 8, 2, 8)),
    tex: tx(c, [Qd([200, 74], [204, 104], [200, 132]), Qs([176, 78], [166, 104], [160, 134]), Qs([150, 92], [130, 120], [126, 150]), Qs([292, 196], [296, 240], [300, 290])]) + shine(c, 26, 14, 150, 110),
  });
});

/* ===== Curly & coily ===== */
/* a hairline of small curls along a base line (right -> left) */
const curlHl = (pts, step = 13, seed = 3) => hlJoin(pts[0], pts[pts.length - 1], bumps(pts, step, .62, seed));
const curlyTex = (c, x0, y0, x1, y1, step = 20, r = 7, seed = 5) => coils(c, x0, y0, x1, y1, step, r, seed);
hair('curly-top', 'Curly top', 'Curly & coily', { top: 48, wide: 100, def: { c1: '#1b1412' } }, c => {
  const side = { d: capM(5, 4, 182), fill: fadeFill(c, 110, 180), ink: shade(buzzFill(c), -.42), w: 2.6, tex: stubble(c, 110, 100, 290, 184) };
  const top = { d: hp(bumps([[128, 132]].concat(dome(34, 12, 162, 18, 10), [[272, 132]]), 17, .62, 3), bumps([[272, 132], [250, 132], [226, 138], [200, 136], [174, 138], [150, 132], [128, 132]], 13, .6, 4)), tex: curlyTex(c, 120, 50, 290, 140, 18, 6.5, 7) };
  return hairKit(c, { m: side, hl: HL.natural(118, 182), over: top });
});
hair('curly-crop', 'Curly crop', 'Curly & coily', { top: 54, wide: 106, def: { c1: '#5a3a26' } }, c => {
  const m = hp(bumps([[116, 186], [106, 160]].concat(dome(28, 16, 170, 10, 12), [[294, 160], [284, 186]]), 17, .62, 5), ls([[200, 196]]));
  return hairKit(c, { m, hl: hlJoin([284, 186], [116, 186], cs([[284, 186], [281, 160]]), bumps([[281, 160], [272, 138], [250, 126], [200, 122], [150, 126], [128, 138], [119, 160]], 13, .6, 6), cs([[119, 160], [116, 186]])), tex: curlyTex(c, 100, 50, 300, 190, 18, 6.5, 8) });
});
hair('coily-short', 'Short coils', 'Curly & coily', { top: 56, wide: 104, def: { c1: '#1b1412' } }, c => {
  const m = hp(bumps([[116, 186], [106, 160]].concat(dome(26, 14, 170, 10, 14), [[294, 160], [284, 186]]), 11, .6, 9, .25), ls([[200, 196]]));
  return hairKit(c, { m, hl: hlJoin([284, 186], [116, 186], cs([[284, 186], [282, 160]]), bumps([[282, 160], [272, 138], [250, 124], [200, 120], [150, 124], [128, 138], [118, 160]], 9, .6, 6), cs([[118, 160], [116, 186]])), tex: curlyTex(c, 100, 54, 300, 190, 12, 4.4, 11) + shine(c, 26, 14, 150, 110, 12, 6, .25) });
});
function afro(c, cx, cy, rx, ry, hlY = 116, fill) {
  const m = cloudD(cx, cy, rx, ry, 22, 7, .6);
  return hairKit(c, {
    m: { d: m, fill }, hl: hlJoin([284, 190], [116, 190], cs([[284, 190], [282, 162]]), bumps([[282, 162], [273, 138], [252, hlY + 6], [200, hlY], [148, hlY + 6], [127, 138], [118, 162]], 11, .6, 6), cs([[118, 162], [116, 190]])),
    tex: curlyTex(c, cx - rx, cy - ry, cx + rx, cy + ry, 16, 5.5, 13) + hi(c, smooth([[cx - rx * .7, cy - ry * .35], [cx - rx * .45, cy - ry * .72], [cx - rx * .1, cy - ry * .86]], false), 9, .18),
  });
}
hair('afro-medium', 'Afro', 'Curly & coily', { top: 34, wide: 120, def: { c1: '#2e211b' } }, c => afro(c, 200, 136, 114, 96));
hair('afro-large', 'Big afro', 'Curly & coily', { top: 18, wide: 140, def: { c1: '#1b1412' } }, c => afro(c, 200, 130, 134, 106));
hair('afro-tipped', 'Tipped afro', 'Curly & coily', Object.assign({ top: 36, wide: 120 }, two('Tips', '#2e211b', '#c48a4e')), c => {
  const id = c.uid + 'hrad'; c.def(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="200" cy="150" r="125"><stop offset=".55" stop-color="${c.c1}"/><stop offset="1" stop-color="${c.c2}"/></radialGradient>`);
  return afro(c, 200, 136, 114, 96, 116, `url(#${id})`);
});
hair('afro-puffs', 'Afro puffs', 'Curly & coily', Object.assign({ top: 30, wide: 126 }, two('Bands', '#1b1412', '#ff6b4a')), c => {
  const puff = (x, s) => ({ d: cloudD(x, 76, 42, 40, 16, 3 + s, .6), tex: curlyTex(c, x - 44, 34, x + 44, 118, 14, 5, 5 + s) + hi(c, Qd([x - 28, 66], [x - 22, 48], [x - 4, 42]), 6, .25) });
  const band = s => { const x = 200 + s * 76, d = `M${x - s * 28} 96A32 32 0 0 ${s < 0 ? 1 : 0} ${x - s * 4} 108`; return L(d, ink(c.c2), 12) + L(d, c.c2, 7) + L(d, shade(c.c2, .45), 2, { op: .6 }); };
  return hairKit(c, { m: capM(8, 5, 182), hl: midHl(108, 182), tex: tx(c, [Qs([204, 106], [230, 96], [250, 100]), Qs([210, 118], [250, 112], [272, 132])]) + shine(c, 8, 5, 150, 120), over: [puff(124, 0), puff(276, 1)], front: band(-1) + band(1) });
});
hair('high-puff', 'High puff', 'Curly & coily', Object.assign({ top: 18, wide: 92 }, two('Band', '#2e211b', '#25c4a8')), c => {
  const puff = { d: cloudD(200, 60, 64, 40, 18, 21, .6), tex: curlyTex(c, 130, 16, 270, 104, 15, 5.5, 23) + hi(c, Qd([156, 54], [168, 34], [196, 28]), 7, .22) };
  return hairKit(c, { m: capM(8, 5, 182), hl: HL.natural(114, 182), tex: tx(c, [Qs([170, 112], [174, 98], [188, 90]), Qs([140, 126], [150, 104], [176, 88])]) + shine(c, 8, 5, 150, 120), back: hmass(c, puff.d, puff.tex), front: L('M162 88Q200 76 238 88', ink(c.c2), 13) + L('M162 88Q200 76 238 88', c.c2, 8) + L('M168 85Q200 76 226 83', shade(c.c2, .4), 2.4, { op: .7 }) });
});
hair('high-top', 'High top', 'Curly & coily', { top: 28, wide: 92, def: { c1: '#1b1412' } }, c => {
  const side = { d: capM(5, 4, 182), fill: fadeFill(c, 104, 180), ink: shade(buzzFill(c), -.42), w: 2.6, tex: stubble(c, 110, 100, 290, 184) };
  const box = { d: hp(cs([[128, 128], [124, 92], [128, 54], [136, 36], [200, 30], [264, 36], [272, 54], [276, 92], [272, 128]], .7), cs([[272, 128], [200, 124], [128, 128]])), tex: curlyTex(c, 124, 28, 280, 130, 12, 4.4, 31) + hi(c, Qd([140, 90], [138, 54], [160, 40]), 6, .25) };
  return hairKit(c, { m: side, hl: HL.natural(116, 182), over: box });
});
hair('curly-medium', 'Shoulder curls', 'Curly & coily', { top: 50, wide: 118, def: { c1: '#74492c' } }, c => {
  const m = curlyM(28, 16, 300, 20, 3);
  return hairKit(c, { m, hl: curlHl([[286, 262], [274, 236], [270, 200], [268, 166], [260, 138], [238, 118], [214, 108], [200, 104], [186, 108], [162, 118], [140, 138], [132, 166], [130, 200], [126, 236], [114, 262]], 13, 4), tex: curlyTex(c, 90, 50, 310, 320, 18, 6.5, 9), backTop: neckShadow(c, m, 260) });
});
hair('curly-long', 'Long curls', 'Curly & coily', { top: 48, wide: 122, def: { c1: '#3f2b20' } }, c => {
  const m = curlyM(30, 18, 390, 21, 5, 18);
  return hairKit(c, { m, hl: curlHl([[286, 262], [274, 236], [270, 200], [268, 166], [262, 140], [244, 124], [216, 112], [184, 102], [162, 98], [148, 108], [136, 132], [132, 166], [130, 200], [126, 236], [114, 262]], 13, 7), tex: curlyTex(c, 84, 48, 316, 400, 18, 6.5, 12), backTop: neckShadow(c, m, 260) });
});
hair('curly-bangs', 'Curly bangs', 'Curly & coily', { top: 50, wide: 116, def: { c1: '#b5532a' } }, c => {
  const m = curlyM(28, 16, 296, 19, 8);
  return hairKit(c, { m, hl: curlHl([[286, 262], [274, 236], [270, 200], [268, 162], [258, 142], [230, 140], [200, 142], [170, 140], [142, 142], [132, 162], [130, 200], [126, 236], [114, 262]], 14, 9), tex: curlyTex(c, 90, 50, 310, 320, 18, 6.5, 14), backTop: neckShadow(c, m, 260) });
});
hair('curly-ombre', 'Ombre curls', 'Curly & coily', Object.assign({ top: 50, wide: 118 }, two('Ends', '#2e211b', '#ff6b4a')), c => {
  const m = curlyM(28, 16, 320, 20, 13);
  return hairKit(c, { m: { d: m, fill: ombre(c, 150, 320) }, hl: curlHl([[286, 262], [274, 236], [270, 200], [268, 166], [260, 138], [238, 118], [214, 108], [200, 104], [186, 108], [162, 118], [140, 138], [132, 166], [130, 200], [126, 236], [114, 262]], 13, 14), tex: curlyTex(c, 90, 50, 310, 330, 18, 6.5, 15), backTop: neckShadow(c, m, 260) });
});
hair('ringlets', 'Ringlets', 'Curly & coily', { top: 54, wide: 114, def: { c1: '#d9a865' } }, c => {
  const m = curlyM(24, 14, 280, 22, 17, 10);
  const ring = (x, y0, len, s) => { let o = ''; for (let y = y0; y < y0 + len; y += 13) o += E(x + (((y - y0) / 13) % 2 ? 3 : -3) * s, y, 10, 8, c.c1, { o: ink(c.c1), w: 2.6 }) + L(`M${x - 6} ${y - 2}q6 -5 12 0`, shade(c.c1, .35), 2, { op: .6 }); return o; };
  return hairKit(c, {
    m, hl: curlHl([[286, 262], [274, 236], [270, 200], [268, 166], [258, 138], [236, 120], [210, 112], [190, 112], [164, 120], [142, 138], [132, 166], [130, 200], [126, 236], [114, 262]], 14, 18), tex: curlyTex(c, 90, 50, 310, 300, 20, 7, 19), backTop: neckShadow(c, m, 260),
    front: ring(292, 210, 70, 1) + ring(108, 210, 70, -1),
  });
});
hair('twists-short', 'Short twists', 'Curly & coily', { top: 52, wide: 110, def: { c1: '#2e211b' } }, c => {
  let tw = ''; const R = rng(41);
  for (let a = 170; a >= 10; a -= 10) { const r = a * Math.PI / 180, [x, y] = hpt(a, 18, 10); tw += strand(c, [[x, y], [x + Math.cos(r) * 16, y + 16], [x + Math.cos(r) * 22 + (R() - .5) * 4, y + 34 - Math.sin(r) * 4]], 13, 'twist'); }
  for (let a = 150; a >= 30; a -= 12) { const r = a * Math.PI / 180, [x, y] = hpt(a, 6, 0); tw += strand(c, [[x, y], [x + Math.cos(r) * 14, y + 18], [x + Math.cos(r) * 20, Math.min(132, y + 40)]], 13, 'twist'); }
  return hairKit(c, { m: capM(16, 9, 186), hl: HL.natural(118, 186), tex: coils(c, 110, 60, 290, 180, 12, 4, 3, .4), front: clipG(c, 'M-50 -50H450V200H-50Z', tw) });
});


/* ===== Braids & locs ===== */
/* scalp parts between braids / knots, in a soft skin tone */
const parts = (c, ds) => L([].concat(ds).join(''), mix(c.skin || '#c98a5c', c.c1, .25), 2, { op: .75 });
const midHl = (y = 108, sb = 184) => hlJoin([285, sb], [115, sb], cs([[285, sb], [282, 158], [272, 136]].concat(HL.midTop(y), [[128, 136], [118, 158], [115, sb]])));
hair('box-braids', 'Box braids', 'Braids & locs', Object.assign({ top: 70, wide: 116 }, two('Cuffs', '#3f2b20', '#f2c94c')), c => {
  let back = '', front = '';
  for (let a = 168, i = 0; a >= 12; a -= 7, i++) { const [x, y] = hpt(a, 6, 8), s = x < 200 ? -1 : 1, ex = 200 + s * (96 + Math.abs(x - 200) * .16); back += strand(c, [[x, y], [x + s * 16, y + 60], [ex, 250], [ex + s * 4, 396 - (i % 3) * 8]], 12, 'braid'); }
  [-1, 1].forEach(s => { for (let k = 5; k >= 0; k--) {
    const [x, y] = hpt(s < 0 ? 148 - k * 6 : 32 + k * 6, 8, 6), ex = 200 + s * (76 + k * 6.5);
    front += strand(c, [[x, y], [200 + s * (70 + k * 6.5), 150], [ex, 220], [ex + s * 3, 330 + k * 10]], 13, 'braid', shade(c.c1, k % 2 ? .07 : -.05));
    if (k === 1 || k === 4) front += tie(ex + s * .5, 206 + k * 9, Math.PI / 2, 17, c.c2, 10);
  } });
  return hairKit(c, { m: capM(12, 8, 186), hl: midHl(106, 186), tex: parts(c, [Qs([204, 108], [226, 92], [252, 98]), 'M200 100L200 74']) + shine(c, 12, 8, 150, 116, 8, 4, .35), back, front });
});
hair('braided-ponytail', 'Braided ponytail', 'Braids & locs', Object.assign({ top: 20, wide: 140 }, two('Wrap', '#2e211b', '#ff2e88')), c => {
  let back = '';
  for (let i = 0; i < 9; i++) { const o = (i - 4) * 5; back += strand(c, [[200 + o, 84], [204 + o, 62], [236 + o * .6, 30 + Math.abs(o) * .4], [292 + o * .4, 50 + o], [322 + o * .7, 130 + o], [324 + o * .8, 240], [314 + o * .5, 330 - i * 4]], 11, 'braid'); }
  const wrap = trf(P('M-15 -10h30q4 10 0 20h-30q-4 -10 0 -20Z', c.c2, { w: 2.6 }) + L('M-10 -5h20M-10 2h20', shade(c.c2, -.3), 1.6, { op: .7 }), 'translate(206 64) rotate(-14)');
  return hairKit(c, { m: capM(10, 6, 184), hl: HL.natural(112, 184), tex: parts(c, [Qs([200, 114], [200, 90], [204, 64]), Qs([228, 116], [222, 88], [208, 66]), Qs([258, 126], [244, 90], [214, 68])]) + shine(c, 10, 6, 150, 116, 8, 4, .35), back, backTop: wrap });
});
function cornrowRows(c, n = 7) {
  let o = '';
  for (let i = 0; i <= n; i++) { const t = (i - .5) / (n - 1) - .5; o += parts(c, smooth([[200 + t * 150, 120 + Math.pow(Math.abs(t) * 2, 2.2) * 18], [200 + t * 118, 86], [200 + t * 70, 60], [200 + t * 30, 40]], false)); }
  for (let i = 0; i < n; i++) { const t = i / (n - 1) - .5, x0 = 200 + t * 150, y0 = 118 + Math.pow(Math.abs(t) * 2, 2.2) * 18; o += plait(c, [[x0, y0 + 4], [200 + t * 118, 86], [200 + t * 70, 60], [200 + t * 30, 40]], 22, { taper: false }).svg; }
  return o;
}
hair('cornrows', 'Cornrows', 'Braids & locs', { top: 80, wide: 92, def: { c1: '#1b1412' } }, c => hairKit(c, {
  m: { d: capM(6, 5, 182), fill: mix(c.c1, c.skin || '#c98a5c', .4), ink: shade(c.c1, -.2), tex: cornrowRows(c) },
  hl: HL.natural(116, 182),
}));
hair('cornrow-braids', 'Cornrow braids', 'Braids & locs', Object.assign({ top: 80, wide: 112 }, two('Beads', '#2e211b', '#ffc53d')), c => {
  let back = '';
  [-1, 1].forEach(s => [0, 1].forEach(k => { const p = plait(c, [[200 + s * 30, 150], [200 + s * (84 + k * 12), 240], [200 + s * (96 + k * 10), 320], [200 + s * (98 + k * 10), 390 - k * 16]], 22); back += p.svg + C(p.end[0], p.end[1] + 10, 7, c.c2, { w: 2.4 }) + C(p.end[0] - 2, p.end[1] + 8, 2, '#ffffff', { w: 0, op: .6 }); }));
  return hairKit(c, { m: { d: capM(6, 5, 182), fill: mix(c.c1, c.skin || '#c98a5c', .4), ink: shade(c.c1, -.2), tex: cornrowRows(c, 6) }, hl: HL.natural(116, 182), back });
});
hair('two-braids', 'Two braids', 'Braids & locs', Object.assign({ top: 64, wide: 112 }, two('Ties', '#5a3a26', '#ff5aa8')), c => {
  let front = '';
  [-1, 1].forEach(s => { const p = plait(c, [[200 + s * 88, 196], [200 + s * 100, 250], [200 + s * 104, 330], [200 + s * 104, 380]], 30); front += p.svg + P(`M${p.end[0] - 8} ${p.end[1] + 4}q8 22 ${s * 2} 30q4 -12 ${8 - s * 2} -30Z`, c.c1, { w: 2.6 }) + tie(p.end[0], p.end[1] + 2, Math.PI / 2, 18, c.c2, 9); });
  return hairKit(c, { m: capM(20, 11, 206, null, 2), hl: hlJoin([286, 206], [114, 206], cs([[286, 206], [276, 180], [272, 156], [262, 136]].concat(HL.midTop(102), [[138, 136], [128, 156], [124, 180], [114, 206]]))), tex: tx(c, [Qs([206, 104], [252, 110], [276, 160]), Qs([214, 94], [270, 104], [290, 180])]) + shine(c, 20, 11, 150, 110), front });
});
hair('side-braid', 'Side braid', 'Braids & locs', Object.assign({ top: 62, wide: 104 }, two('Tie', '#a8703f', '#29e0ff')), c => {
  const p = plait(c, [[276, 196], [292, 250], [282, 320], [270, 390]], 32);
  const front = p.svg + P(`M${p.end[0] - 9} ${p.end[1] + 4}q6 26 2 34q8 -8 14 -34Z`, c.c1, { w: 2.6 }) + tie(p.end[0], p.end[1] + 2, Math.PI / 2 + .2, 20, c.c2, 9);
  return hairKit(c, { m: capM(22, 12, 204, null, 2), hl: hlJoin([286, 204], [114, 204], cs([[286, 204], [278, 176], [272, 150], [256, 130]].concat(HL.sideTop(150).slice(2), [[128, 150], [122, 178], [114, 204]]))), tex: tx(c, [Qd([158, 96], [222, 86], [276, 126]), Qd([166, 104], [240, 104], [286, 170])]) + shine(c, 22, 12, 150, 108), front });
});
hair('crown-braid', 'Crown braid', 'Braids & locs', { top: 66, wide: 100, def: { c1: '#c48a4e' } }, c => {
  const p = plait(c, dome(12, 8, 170, 10, 10).map(([x, y]) => [x, y + 6]), 26);
  return hairKit(c, { m: capM(16, 9, 196), hl: midHl(108, 196), tex: tx(c, [Qs([206, 106], [236, 100], [260, 116]), Qs([214, 118], [256, 120], [276, 150])]) + shine(c, 16, 9, 150, 110), front: p.svg });
});
function locsHang(c, len, o = {}) {
  let back = '', front = '';
  for (let a = 166; a >= 14; a -= 10) { const [x, y] = hpt(a, 8, 8), s = x < 200 ? -1 : 1; back += strand(c, [[x, y], [x + s * 14, y + 50], [200 + s * (94 + Math.abs(x - 200) * .12), Math.min(len, 230 + Math.abs(x - 200))]], 13, o.kind || 'loc'); }
  const fr = [];
  for (let a = 160; a >= 20; a -= 10) {
    if (Math.abs(a - 90) < 34) continue;
    const [x, y] = hpt(a, 10, 6), s = x < 200 ? -1 : 1;
    fr.push({ k: Math.abs(a - 90), side: 1, pts: [[x, y], [x + s * 16, y + 34], [200 + s * 100, Math.max(150, y + 70)], [200 + s * (102 + (a % 20 ? 4 : 0)), o.frontLen || 222]] });
  }
  [-1, 1].forEach(s => [3, 2, 1, 0].forEach(j => fr.push({ k: 30 - j * 7, pts: [[200 + s * (5 + j * 9), 74 + j * 2], [200 + s * (30 + j * 12), 86 + j * 4], [200 + s * (56 + j * 9), 112 + j * 3], [200 + s * (66 + j * 7), 138 - j * 2]] })));
  fr.sort((p, q) => q.k - p.k).forEach((f, i) => { front += strand(c, f.pts, 13, o.kind || 'loc'); if (o.cuffs && f.side && i % 3 === 0) { const e = f.pts[f.pts.length - 1]; front += tie(e[0], e[1] - 40, Math.PI / 2, 17, c.c2, 8); } });
  return { back, front };
}
hair('locs-short', 'Short locs', 'Braids & locs', { top: 68, wide: 112, def: { c1: '#2e211b' } }, c => {
  const l = locsHang(c, 240);
  return hairKit(c, { m: capM(14, 8, 186), hl: HL.natural(118, 186), back: l.back, front: l.front });
});
hair('locs-long', 'Long locs', 'Braids & locs', Object.assign({ top: 68, wide: 114 }, two('Cuffs', '#3f2b20', '#c0c7d0')), c => {
  const l = locsHang(c, 400, { frontLen: 340, cuffs: 1 });
  return hairKit(c, { m: capM(14, 8, 186), hl: HL.natural(118, 186), back: l.back, front: l.front });
});
hair('twists-long', 'Long twists', 'Braids & locs', Object.assign({ top: 68, wide: 114 }, two('Tips', '#1b1412', '#9b5cf0')), c => {
  const l = locsHang(c, 390, { frontLen: 330, kind: 'twist' });
  let tips = '';
  for (let a = 160; a >= 20; a -= 10) { if (Math.abs(a - 90) < 34) continue; const s = a > 90 ? -1 : 1; tips += strand(c, [[200 + s * (102 + (a % 20 ? 4 : 0)), 296], [200 + s * (102 + (a % 20 ? 4 : 0)), 330]], 13, 'twist', c.c2); }
  return hairKit(c, { m: capM(14, 8, 186), hl: HL.natural(118, 186), back: l.back, front: l.front + tips });
});
hair('locs-updo', 'Locs updo', 'Braids & locs', { top: 14, wide: 104, def: { c1: '#5a3a26' } }, c => {
  let bun = '', up = '';
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; bun += strand(c, [[200 + Math.cos(a) * 30, 46 + Math.sin(a) * 22], [200 + Math.cos(a + 1.2) * 36, 46 + Math.sin(a + 1.2) * 26], [200 + Math.cos(a + 2.4) * 22, 46 + Math.sin(a + 2.4) * 16]], 14); }
  for (let x = 132; x <= 268; x += 17) up += strand(c, [[x, 128 - Math.pow((x - 200) / 70, 2) * 8], [200 + (x - 200) * .7, 92], [200 + (x - 200) * .3, 66]], 13);
  const side = s => strand(c, [[200 + s * 80, 130], [200 + s * 96, 170], [200 + s * 98, 220]], 13);
  return hairKit(c, { m: capM(10, 6, 184), hl: HL.natural(120, 184), back: bun, front: clipG(c, 'M-50 -50H450V132H-50Z', up) + side(-1) + side(1) });
});
hair('bantu-knots', 'Bantu knots', 'Braids & locs', { top: 46, wide: 104, def: { c1: '#1b1412' } }, c => {
  const ks = [[200, 70, 22], [150, 84, 20], [250, 84, 20], [118, 122, 18], [282, 122, 18]];
  return hairKit(c, {
    m: { d: capM(4, 4, 182), fill: mix(c.c1, c.skin || '#c98a5c', .35), ink: shade(c.c1, -.2) }, hl: HL.natural(116, 182),
    tex: parts(c, ['M200 96L200 126', 'M176 94L148 126', 'M224 94L252 126', 'M130 104L176 98', 'M270 104L224 98']),
    front: ks.map(([x, y, r]) => knot(c, x, y, r)).join(''),
  });
});

/* ===== Updos ===== */
const sleekTex = (c, tx_, ty) => tx(c, [Qs([150, 120], [160, 90], [tx_ - 10, ty + 6]), Qs([180, 116], [186, 90], [tx_ - 4, ty + 2]), Qs([126, 140], [130, 100], [tx_ - 16, ty + 14])], 2, .45);
hair('ponytail-high', 'High ponytail', 'Updos', Object.assign({ top: 30, wide: 128 }, two('Tie', '#3f2b20', '#ff2e88')), c => {
  const tail = hp(cs([[196, 70], [214, 40], [256, 34], [300, 56], [324, 110], [330, 180], [322, 250], [310, 300], [304, 250], [304, 190], [296, 120], [270, 80], [232, 70]], .95));
  return hairKit(c, {
    m: capM(14, 8, 184), hl: HL.natural(112, 184), tex: sleekTex(c, 206, 64) + shine(c, 14, 8, 150, 112),
    back: hmass(c, tail, tx(c, [Qd([220, 52], [290, 50], [314, 140]), Qd([240, 64], [304, 90], [316, 230]), Qd([300, 110], [318, 200], [312, 280])])), backTop: tie(212, 60, -.4, 24, c.c2, 12),
  });
});
hair('ponytail-low', 'Low ponytail', 'Updos', { top: 66, wide: 124, def: { c1: '#8d5a34' } }, c => {
  const tail = hp(cs([[226, 236], [262, 250], [300, 290], [322, 350], [318, 400], [300, 420], [300, 370], [284, 320], [252, 284], [220, 262]], .95));
  return hairKit(c, { m: capM(18, 9, 190), hl: midHl(106, 190), tex: tx(c, [Qs([206, 106], [240, 104], [270, 136]), Qs([214, 96], [266, 100], [288, 160])]) + shine(c, 18, 9, 150, 110), back: hmass(c, tail, tx(c, [Qd([240, 250], [300, 290], [310, 390]), Qd([250, 270], [290, 310], [302, 380])])) });
});
hair('ponytail-side', 'Side ponytail', 'Updos', Object.assign({ top: 64, wide: 108 }, two('Tie', '#e8c27f', '#7b5cff')), c => {
  const tail = hp(cs([[118, 196], [134, 204], [134, 250], [128, 310], [118, 370], [100, 396], [90, 350], [88, 290], [96, 236], [104, 204]], .95));
  return hairKit(c, { m: capM(20, 10, 200), hl: hlJoin([285, 200], [115, 200], cs([[285, 200], [282, 170], [274, 144], [254, 128]].concat(HL.sideTopR(152).slice(2), [[124, 156], [118, 178], [115, 200]]))), tex: tx(c, [Qd([238, 96], [178, 90], [126, 140]), Qd([232, 104], [160, 106], [120, 176])]) + shine(c, 20, 10, 150, 108), front: hmass(c, tail, tx(c, [Qd([124, 210], [130, 280], [108, 380]), Qd([110, 214], [106, 290], [96, 360])])) + tie(120, 202, Math.PI / 2 + .3, 24, c.c2, 10) });
});
hair('top-bun', 'Top bun', 'Updos', { top: 20, wide: 94, def: { c1: '#2e211b' } }, c => hairKit(c, { m: capM(12, 7, 184), hl: HL.natural(112, 184), tex: sleekTex(c, 200, 62) + shine(c, 12, 7, 150, 112), back: knot(c, 200, 46, 30) }));
hair('messy-bun', 'Messy bun', 'Updos', { top: 16, wide: 100, def: { c1: '#c48a4e' } }, c => {
  const bun = cloudD(200, 46, 36, 30, 16, 41, .64);
  const wisp = s => P(`M${200 + s * 62} 116Q${200 + s * 84} 140 ${200 + s * 80} 196Q${200 + s * 74} 150 ${200 + s * 56} 124Z`, c.c1, { w: 2.6 });
  return hairKit(c, { m: capM(14, 8, 184), hl: lockLine([[272, 130], [240, 120], [200, 116], [160, 120], [128, 130]], 6, 5, -2, 9), tex: sleekTex(c, 200, 64) + shine(c, 14, 8, 150, 112), back: hmass(c, bun, tx(c, [Qd([176, 40], [196, 26], [222, 36]), Qd([178, 56], [204, 64], [226, 52])]) + hi(c, Qd([178, 34], [190, 24], [206, 22]), 4, .4)) + L('M226 26q14 -10 22 -4', ink(c.c1), 4), front: wisp(-1) + wisp(1) });
});
hair('space-buns', 'Space buns', 'Updos', Object.assign({ top: 40, wide: 112 }, two('Scrunchies', '#74492c', '#ffc53d')), c => {
  const sc = (x, s) => trf(P(cloudD(0, 0, 25, 8, 8, 3, .6), c.c2, { w: 2.6 }) + L('M-16 -3q10 -5 22 -3', shade(c.c2, .45), 2.4, { op: .7 }), `translate(${x + s * 2} 98) rotate(${s * 12})`);
  return hairKit(c, { m: capM(14, 8, 184), hl: midHl(106), tex: tx(c, [Qs([206, 106], [232, 96], [250, 96]), Qs([212, 118], [244, 108], [262, 98])]) + shine(c, 14, 8, 150, 112), back: knot(c, 138, 68, 30) + knot(c, 262, 68, 30), front: sc(136, -1) + sc(264, 1) });
});
hair('low-bun', 'Low bun', 'Updos', { top: 66, wide: 100, def: { c1: '#1b1412' } }, c => hairKit(c, {
  m: capM(18, 9, 190), hl: midHl(104, 190), tex: tx(c, [Qs([206, 104], [244, 106], [272, 140]), Qs([214, 96], [266, 104], [288, 168])]) + shine(c, 18, 9, 150, 110),
  back: hmass(c, ellD(200, 262, 74, 30), tx(c, [Qd([140, 258], [200, 238], [260, 258]), Qd([146, 270], [200, 286], [254, 270])])),
}));
hair('pigtails', 'Pigtails', 'Updos', Object.assign({ top: 64, wide: 140 }, two('Ties', '#d9a865', '#ff6b4a')), c => {
  const tail = s => hmass(c, hp(cs([[200 + s * 82, 140], [200 + s * 116, 132], [200 + s * 140, 160], [200 + s * 146, 220], [200 + s * 132, 290], [200 + s * 124, 236], [200 + s * 112, 196], [200 + s * 94, 174]].map(([x, y]) => [x, y]), .95)), tx(c, [Qd([200 + s * 108, 146], [200 + s * 134, 180], [200 + s * 134, 270]), Qd([200 + s * 100, 160], [200 + s * 122, 200], [200 + s * 126, 250])]));
  return hairKit(c, { m: capM(18, 9, 188), hl: midHl(104, 188), tex: tx(c, [Qs([206, 104], [244, 106], [272, 140]), Qs([214, 96], [266, 104], [290, 160])]) + shine(c, 18, 9, 150, 110), back: tail(-1) + tail(1), front: tie(296, 150, .5, 22, c.c2, 11) + tie(104, 150, Math.PI - .5, 22, c.c2, 11) });
});

/* ---------- register ---------- */
HAIR.forEach(h => addAsset('hair', h));
