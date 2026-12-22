/* ==========================================================================
   Pulsebox Avatar Studio: shared helpers (colours, paths, seeded random)
   All parts are joined in filename order into one script, so top-level names
   are shared between files.
   ========================================================================== */
'use strict';

// ---------- colours ----------
function hexRgb(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgbHex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function mix(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
/* shade: k < 0 darkens toward a cool deep purple (keeps shadows lively), k > 0 lightens toward white */
function shade(c, k) { return k < 0 ? mix(c, '#24123a', -k) : mix(c, '#ffffff', k); }
/* the outline colour for a fill: a deep, slightly cool version of it */
function ink(c) { return /^#[0-9a-f]{3,6}$/i.test(String(c)) ? mix(shade(c, -.42), '#1c1228', .34) : '#2a2036'; }
function lum(c) { const [r, g, b] = hexRgb(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; }
const isDark = c => lum(c) < .22;

// ---------- numbers ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const f1 = v => Math.round(v * 10) / 10;
function rng(seed) { let s = (seed >>> 0) || 1; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; r.int = n => Math.floor(r() * n); r.pick = a => a[Math.floor(r() * a.length)]; r.range = (a, b) => a + (b - a) * r(); return r; }
function hash32(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// ---------- SVG path helpers ----------
/* a smooth closed (or open) path through points [[x,y],...] (Catmull-Rom as cubic Beziers); t = tension, 1 = smooth, 0 = straight */
function smooth(pts, closed = true, t = 1) {
  const n = pts.length; if (n < 2) return '';
  const P = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  let d = 'M' + f1(pts[0][0]) + ' ' + f1(pts[0][1]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), k = t / 6;
    d += 'C' + f1(p1[0] + (p2[0] - p0[0]) * k) + ' ' + f1(p1[1] + (p2[1] - p0[1]) * k) + ' ' + f1(p2[0] - (p3[0] - p1[0]) * k) + ' ' + f1(p2[1] - (p3[1] - p1[1]) * k) + ' ' + f1(p2[0]) + ' ' + f1(p2[1]);
  }
  return d + (closed ? 'Z' : '');
}
/* mirror a list of right-side points (x > 200) to the left, for symmetric shapes; returns right points then mirrored left points reversed */
const MX = 200;
const mirX = x => 2 * MX - x;
function mirrorPts(right) { return right.concat(right.slice().reverse().map(([x, y]) => [mirX(x), y])); }
/* the same shape drawn on both sides: fn(s) with s = -1 (left of the avatar's centre) or 1 (right) */
const both = fn => fn(-1) + fn(1);

// ---------- SVG element helpers ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/* a filled shape with a clean outline: P(d, fill, {w: outline width, o: outline colour, op: opacity, extra attrs}) */
/* ---------- the soft 3D look: every solid fill gets a gentle lit-to-shaded gradient in its own colour, and a
   thin outline in a deeper shade of the same colour. Gradients are collected per picture (see volStart / volDefs). ---------- */
const VOL = { on: true, used: new Map() };
function vol(c) {
  if (!VOL.on || !/^#[0-9a-f]{6}$/i.test(c)) return c;
  const id = 'v3' + c.slice(1).toLowerCase();
  /* rounded volume: lit from the upper left, turning darker toward the far edges, with a soft bounce light at the bottom */
  if (!VOL.used.has(id)) VOL.used.set(id, `<radialGradient id="${id}" cx=".42" cy=".34" r=".78" fx=".36" fy=".24"><stop offset="0" stop-color="${shade(c, .34)}"/><stop offset=".4" stop-color="${shade(c, .07)}"/><stop offset=".78" stop-color="${shade(c, -.24)}"/><stop offset="1" stop-color="${shade(c, -.46)}"/></radialGradient>`);
  return `url(#${id})`;
}
const volStart = () => VOL.used.clear();
const volDefs = () => [...VOL.used.values()].join('');
const softInk = c => /^#[0-9a-f]{3,6}$/i.test(String(c)) ? mix(shade(c, -.45), '#1c1228', .3) : '#2a2036';
function P(d, fill, o = {}) {
  /* 3D look: no cartoon outline, only a faint edge in a darker tone of the fill itself */
  let w = o.w != null ? o.w * .58 : 1.7, st = o.o ?? (fill === 'none' ? '#2a2036' : softInk(fill));
  let so = '';
  if (VOL.on && w) { if (/^#[0-9a-f]{6}$/i.test(fill) && /^#[0-9a-f]{6}$/i.test(st)) st = mix(st, shade(fill, -.3), .6); w *= .6; so = ' stroke-opacity=".55"'; }
  fill = o.flat ? fill : vol(fill);
  return `<path d="${d}" fill="${fill}"${w ? ` stroke="${st}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${so}` : ''}${o.op != null ? ` opacity="${o.op}"` : ''}${o.a ? ' ' + o.a : ''}/>`;
}
/* a plain line/stroke path, no fill */
const L = (d, col, w = 3, o = {}) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o.op != null ? ` opacity="${o.op}"` : ''}${o.a ? ' ' + o.a : ''}/>`;
const E = (cx, cy, rx, ry, fill, o = {}) => P(`M${f1(cx - rx)} ${f1(cy)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(2 * rx)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-2 * rx)} 0Z`, fill, o);
const C = (cx, cy, r, fill, o = {}) => E(cx, cy, r, r, fill, o);
const ellD = (cx, cy, rx, ry) => `M${f1(cx - rx)} ${f1(cy)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(2 * rx)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-2 * rx)} 0Z`;
/* limbs and straps: a thick stroked path with an outline (drawn twice), so joints stay smooth */
const limb = (d, fill, w, o = {}) => `<path d="${d}" fill="none" stroke="${o.o ?? softInk(fill)}" stroke-width="${w + (o.ow ?? 7) * .5}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${vol(fill)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const g = (inner, attrs = '') => `<g${attrs ? ' ' + attrs : ''}>${inner}</g>`;
const trf = (inner, t) => `<g transform="${t}">${inner}</g>`;

/* a tapered limb along a quadratic curve p0 -> c -> p2: prof = [[t, half width], ...]; rounded ends */
function taper(p0, c, p2, prof) {
  const at = t => [(1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p2[1]];
  const tan = t => { const dx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p2[0] - c[0]), dy = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p2[1] - c[1]), l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  const A = [], B = [];
  for (const [t, w] of prof) { const [x, y] = at(t), [tx, ty] = tan(t); A.push([x - ty * w, y + tx * w]); B.push([x + ty * w, y - tx * w]); }
  const [sx, sy] = at(0), [ex, ey] = at(1), [t0x, t0y] = tan(0), [t1x, t1y] = tan(1), w0 = prof[0][1], w1 = prof[prof.length - 1][1];
  return smooth([[sx - t0x * w0 * .9, sy - t0y * w0 * .9], ...A, [ex + t1x * w1 * .8, ey + t1y * w1 * .8], ...B.reverse()], true, .95);
}
/* outline colour for skin: a warm deep version of the tone, lighter than other outlines */
const skinInk = c => mix(shade(c, -.32), '#2a1220', .3);

/* a soft, feathered spot (blush, shading, glow): a radial gradient that fades to nothing, never a hard edge */
function spot(cx, cy, rx, ry, col, op, rot) {
  const id = 'sp' + col.replace('#', '').toLowerCase() + Math.round(op * 100);
  if (!VOL.used.has(id)) VOL.used.set(id, `<radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity="${op}"/><stop offset=".55" stop-color="${col}" stop-opacity="${f1(op * .55)}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`);
  return `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="url(#${id})"${rot ? ` transform="rotate(${rot} ${f1(cx)} ${f1(cy)})"` : ''}/>`;
}
/* a cheek colour that suits the skin: rosy on light skin, a deeper warm berry on deep skin */
const blushOf = skin => isDark(skin) ? mix(skin, '#d0405a', .42) : mix(skin, '#ff5a72', .55);
