/* ==========================================================================
   Hats and head accessories (see the hat contract in 70-render.js).
   Covering hats set `cut` (their band / brim line): the renderer hides hair
   above it, so the hat body covers the cranium (top y 86, temples +-84) with
   room for hair volume. Headphones, headbands, crowns and party hats have no
   cut and sit on the hair: they read ctx.hairTop / ctx.hairWide to fit over
   big hair. Helpers are prefixed ha_ (55-acc.js reuses ha_S / ha_soft).
   ========================================================================== */

/* ---------- shared drawing helpers (also used by accessories) ---------- */
/* soft form shading clipped to a closed path: a darker sweep on the right (and optionally the bottom), a light patch top-left.
   box = [x, y, w, h] of the shape; k = a key unique within the item */
function ha_soft(c, d, box, k, o = {}) {
  const id = c.uid + (c.item ? c.item.cat[0] + c.item.id : 'x') + k, [x, y, w, h] = box;
  c.def(`<clipPath id="${id}c"><path d="${d}"${o.rule ? ` clip-rule="${o.rule}"` : ''}/></clipPath>` +
    `<linearGradient id="${id}r" gradientUnits="userSpaceOnUse" x1="${f1(x)}" y1="0" x2="${f1(x + w)}" y2="0"><stop offset="${o.at ?? .5}" stop-color="#24123a" stop-opacity="0"/><stop offset="1" stop-color="#24123a" stop-opacity="${o.dk ?? .34}"/></linearGradient>` +
    `<linearGradient id="${id}b" gradientUnits="userSpaceOnUse" x1="0" y1="${f1(y)}" x2="0" y2="${f1(y + h)}"><stop offset="${o.bat ?? .62}" stop-color="#24123a" stop-opacity="0"/><stop offset="1" stop-color="#24123a" stop-opacity="${o.bk ?? .22}"/></linearGradient>` +
    `<radialGradient id="${id}h" gradientUnits="userSpaceOnUse" cx="${f1(x + w * (o.hx ?? .3))}" cy="${f1(y + h * (o.hy ?? .2))}" r="${f1(Math.max(w, h) * (o.hr ?? .5))}"><stop offset="0" stop-color="#ffffff" stop-opacity="${o.hl ?? .3}"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>`);
  const R = u => `<rect x="${f1(x - 4)}" y="${f1(y - 4)}" width="${f1(w + 8)}" height="${f1(h + 8)}" fill="url(#${id}${u})"/>`;
  return g(R('r') + R('b') + R('h'), `clip-path="url(#${id}c)"`);
}
/* a filled, outlined, softly shaded shape */
function ha_S(c, d, fill, box, k, o = {}) {
  const st = o.o ?? ink(fill), rule = o.rule ? ` fill-rule="${o.rule}"` : '';
  return `<path d="${d}" fill="${fill}"${rule}/>` + ha_soft(c, d, box, k, o) + `<path d="${d}" fill="none" stroke="${st}" stroke-width="${o.w ?? 3.5}" stroke-linejoin="round" stroke-linecap="round"/>`;
}
/* clip any svg to a path (for textures and seams that must stay inside a shape) */
function ha_clip(c, d, inner, k) { const id = c.uid + (c.item ? c.item.cat[0] + c.item.id : 'x') + 'k' + k; c.def(`<clipPath id="${id}"><path d="${d}"/></clipPath>`); return g(inner, `clip-path="url(#${id})"`); }
/* a rounded dome from the band line (cut) up to top, half width w; the band edge sags a little in the middle (seen from below) */
const ha_dome = (cut, top, w, sag = 5, k = .22, f = .56) => `M${200 - w} ${cut}C${f1(200 - w)} ${f1(top + (cut - top) * k)} ${f1(200 - w * f)} ${top} 200 ${top}C${f1(200 + w * f)} ${top} ${200 + w} ${f1(top + (cut - top) * k)} ${200 + w} ${cut}Q200 ${cut + 2 * sag} ${200 - w} ${cut}Z`;
const ha_domeBox = (cut, top, w, sag = 5) => [200 - w, top, 2 * w, cut - top + sag];
/* a band strip following the head: y0 top edge, y1 bottom edge at the sides; both sag by s in the middle */
const ha_strip = (y0, y1, w0, w1, s = 6) => `M${200 - w0} ${y0}Q200 ${y0 + 2 * s} ${200 + w0} ${y0}L${200 + w1} ${y1}Q200 ${y1 + 2 * s} ${200 - w1} ${y1}Z`;
/* fit over the hair for hats without a cut: half width and top of a band that clears the hair */
function ha_fit(c, pad = 9) { const w = Math.max(c.hairWide ?? 92, 86) + pad, top = Math.max(Math.min(c.hairTop ?? 72, 84) - pad * .8, 32); return { w, top }; }
/* a headband over the hair: from (200 - ex, ey) out around the hair (half width w) over the top (y top) and back down to (200 + ex, ey).
   Big hair is pressed in a little (top never above y 32, so it stays in the profile picture). pt(t) / rot(t): t 0 = left end, 1 = right end */
function ha_band(ex, ey, w, top) {
  const h = [[200 - ex, ey], [200 - w - 2, ey - (ey - top) * .45], [200 - w * .78, top], [200, top]];
  const bez = (P, u) => { const v = 1 - u; return [0, 1].map(i => v * v * v * P[0][i] + 3 * v * v * u * P[1][i] + 3 * v * u * u * P[2][i] + u * u * u * P[3][i]); };
  const pt = t => { if (t <= .5) return bez(h, t * 2); const [x, y] = bez(h, (1 - t) * 2); return [mirX(x), y]; };
  const rot = t => { const a = pt(Math.max(0, t - .01)), b = pt(Math.min(1, t + .01)); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; };
  const r = h.slice(1).map(([x, y]) => f1(x) + ' ' + f1(y)).join(' '), m = [h[2], h[1], h[0]].map(([x, y]) => f1(mirX(x)) + ' ' + f1(y)).join(' ');
  return { d: `M${f1(h[0][0])} ${ey}C${r}C${m}`, pt, rot };
}
/* the Pulseform mark: a lime rounded square tilted -6 degrees with the dark glyph, s = size in px */
const ha_mark = (x, y, s) => trf(`<rect x="-12" y="-12" width="24" height="24" rx="6" fill="#c6ff3d" stroke="#0a0c12" stroke-width="1.6"/><path d="M7 7h10v4h-4v2h4v4H7v-4h2v-2H7z" transform="translate(-12 -12)" fill="#0a0c12"/>`, `translate(${x} ${y}) rotate(-6) scale(${f1(s / 24 * 10) / 10})`);
/* a 4-point twinkle star and a 5-point star */
const ha_twinkle = (x, y, r, fill, op = 1) => `<path d="M${x} ${y - r}Q${f1(x + r * .18)} ${f1(y - r * .18)} ${x + r} ${y}Q${f1(x + r * .18)} ${f1(y + r * .18)} ${x} ${y + r}Q${f1(x - r * .18)} ${f1(y + r * .18)} ${x - r} ${y}Q${f1(x - r * .18)} ${f1(y - r * .18)} ${x} ${y - r}Z" fill="${fill}" opacity="${op}"/>`;
function ha_starD(x, y, r, rot = 0, inner = .48) {
  let d = '';
  for (let i = 0; i < 10; i++) { const a = (i * 36 - 90 + rot) * Math.PI / 180, rr = i % 2 ? r * inner : r; d += (i ? 'L' : 'M') + f1(x + rr * Math.cos(a)) + ' ' + f1(y + rr * Math.sin(a)); }
  return d + 'Z';
}
/* a five-petal flower */
function ha_flower(x, y, r, col, mid, rot = 0) {
  let s = '';
  for (let i = 0; i < 5; i++) { const a = (i * 72 - 90 + rot) * Math.PI / 180; s += C(f1(x + Math.cos(a) * r * .62), f1(y + Math.sin(a) * r * .62), r * .52, col, { w: 2 }); }
  return s + C(x, y, r * .36, mid, { w: 1.8 }) + C(x - r * .1, y - r * .1, r * .12, '#ffffff', { w: 0, op: .7 });
}
const ha_hairCol = c => (c.cfg && c.cfg.hair && c.cfg.hair.c1) || '#3f2b20';
const HAT = o => addAsset('hat', Object.assign({ pal: 'cloth' }, o));

/* ---------- caps ---------- */
/* o: cut, top, w, brim 'curve' | 'flat' | 'short' | 'visor', panels: front panel colour, mesh, mark */
function ha_cap(c, o) {
  const { cut, top, w } = o, d = ha_dome(cut, top, w, 5), br = o.brimCol || c.c2;
  let s = ha_S(c, d, c.c1, ha_domeBox(cut, top, w), 'cr', { dk: .3 });
  if (o.mesh) {
    const pid = c.uid + 'hmesh';
    c.def(`<pattern id="${pid}" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.4" fill="${shade(c.c2, -.45)}" opacity=".55"/></pattern>`);
    s += ha_clip(c, d, `<rect x="90" y="40" width="220" height="110" fill="url(#${pid})"/>`, 'm');
  }
  if (o.panel) { const pd = `M${200 - w * .52} ${cut + 4}C${200 - w * .5} ${cut - 34} ${200 - w * .34} ${top + 3} 200 ${top + 2}C${200 + w * .34} ${top + 3} ${200 + w * .5} ${cut - 34} ${200 + w * .52} ${cut + 4}Z`; s += ha_clip(c, d, ha_S(c, pd, o.panel, [200 - w * .52, top, w * 1.04, cut - top], 'pn', { w: 2.6, dk: .2 }), 'p'); }
  const sc = shade(c.c1, -.28);
  s += ha_clip(c, d, L(`M200 ${top + 3}L200 ${cut + 4}`, sc, 2.2, { op: .6 }) + L(`M196 ${top + 4}C${200 - w * .55} ${top + 12} ${200 - w * .82} ${cut - 30} ${200 - w * .86} ${cut + 4}`, sc, 2, { op: .55 }) +
    L(`M204 ${top + 4}C${200 + w * .55} ${top + 12} ${200 + w * .82} ${cut - 30} ${200 + w * .86} ${cut + 4}`, sc, 2, { op: .55 }) + L(`M${200 - w * .7} ${top + 22}Q${200 - w * .46} ${top + 8} ${200 - w * .2} ${top + 6}`, '#ffffff', 4, { op: .28 }), 's');
  if (!o.mark) s += E(200, top + 1, 9, 4.5, shade(c.c1, -.08), { w: 2.6 });
  if (o.mark) s += ha_mark(200, (cut + top) / 2 + 4, 28);
  const L0 = 200 - w, R0 = 200 + w;
  if (o.brim === 'flat') {
    const bd = `M${L0 - 8} ${cut + 2}Q200 ${cut + 12} ${R0 + 8} ${cut + 2}L${R0 + 6} ${cut + 14}Q200 ${cut + 26} ${L0 - 6} ${cut + 14}Z`;
    s += ha_S(c, bd, br, [L0 - 8, cut, 2 * w + 16, 26], 'br', { dk: .3, bk: .4, bat: .4 }) + L(`M${L0 - 3} ${cut + 6}Q200 ${cut + 16} ${R0 + 3} ${cut + 6}`, shade(br, .35), 2.4, { op: .7 });
  } else if (o.brim !== 'none') {
    const dep = o.brim === 'short' ? 20 : o.brim === 'visor' ? 24 : 26, ex = o.brim === 'short' ? 0 : 6;
    const bd = `M${L0} ${cut}Q200 ${cut + 10} ${R0} ${cut}C${R0 + ex + 6} ${cut + 4} ${R0 + ex} ${cut + 14} ${R0 - 14} ${cut + dep * .7}Q200 ${cut + dep * 1.55} ${L0 + 14} ${cut + dep * .7}C${L0 - ex} ${cut + 14} ${L0 - ex - 6} ${cut + 4} ${L0} ${cut}Z`;
    s += ha_S(c, bd, br, [L0 - ex - 6, cut, 2 * w + 2 * ex + 12, dep * 1.2], 'br', { dk: .32, bk: .3, bat: .45 }) +
      L(`M${L0 + 10} ${cut + 6}Q200 ${cut + 16} ${R0 - 10} ${cut + 6}`, shade(br, .32), 2.6, { op: .55 }) + L(`M${L0 + 22} ${cut + dep * .62}Q200 ${cut + dep * 1.3} ${R0 - 22} ${cut + dep * .62}`, shade(br, .22), 2, { op: .5 });
  }
  return s;
}
HAT({ id: 'classic-cap', name: 'Classic cap', group: 'Caps', colors: ['Crown', 'Brim'], def: { c1: '#2a9df4', c2: '#1b2f7a' }, cut: 128, draw(c) { return { front: ha_cap(c, { cut: 128, top: 62, w: 100, brim: 'curve' }) }; } });
HAT({ id: 'dad-cap', name: 'Soft cap', group: 'Caps', colors: ['Crown', 'Brim'], def: { c1: '#e8dcc6', c2: '#e8dcc6' }, cut: 130, draw(c) { return { front: ha_cap(c, { cut: 130, top: 70, w: 98, brim: 'short' }) }; } });
HAT({ id: 'snapback', name: 'Flat-brim snapback', group: 'Caps', colors: ['Crown', 'Brim'], def: { c1: '#1a1d23', c2: '#ff2e88' }, cut: 126, draw(c) { return { front: ha_cap(c, { cut: 126, top: 58, w: 101, brim: 'flat' }) }; } });
HAT({ id: 'trucker-cap', name: 'Trucker cap', group: 'Caps', colors: ['Front', 'Mesh'], def: { c1: '#f4f5f7', c2: '#ff3b47' }, cut: 126,
  draw(c) { const cc = Object.assign({}, c, { c1: c.c2, c2: c.c2 }); return { front: ha_cap(cc, { cut: 126, top: 58, w: 101, brim: 'curve', mesh: 1, panel: c.c1, brimCol: c.c2 }) }; } });
HAT({ id: 'pulse-cap', name: 'Pulseform cap', group: 'Caps', colors: ['Crown', 'Brim'], def: { c1: '#1a1d23', c2: '#c6ff3d' }, cut: 128, tags: ['pulseform', 'merch'], draw(c) { return { front: ha_cap(c, { cut: 128, top: 62, w: 100, brim: 'curve', mark: 1 }) }; } });
HAT({ id: 'backward-cap', name: 'Backward cap', group: 'Caps', colors: ['Crown', 'Strap'], def: { c1: '#ff3b47', c2: '#f4f5f7' }, cut: 124,
  draw(c) {
    const cut = 124, top = 60, w = 100, d = ha_dome(cut, top, w, 5);
    let s = ha_S(c, d, c.c1, ha_domeBox(cut, top, w), 'cr', { dk: .3 });
    const sc = shade(c.c1, -.28);
    s += ha_clip(c, d, L(`M200 ${top + 3}L200 ${cut - 26}`, sc, 2.2, { op: .6 }) + L(`M196 ${top + 4}C150 ${top + 12} 118 ${cut - 30} 114 ${cut + 4}`, sc, 2, { op: .55 }) + L(`M204 ${top + 4}C250 ${top + 12} 282 ${cut - 30} 286 ${cut + 4}`, sc, 2, { op: .55 }) + L(`M130 ${top + 22}Q154 ${top + 8} 180 ${top + 6}`, '#ffffff', 4, { op: .28 }), 's');
    /* the opening at the front shows the hair (or forehead) underneath, with the adjuster strap across */
    const hairy = c.hair && !c.hair.bald && c.hair.hatClip !== false, oc = hairy ? ha_hairCol(c) : c.skin;
    const od = `M172 ${cut + 9}C172 ${cut - 18} 184 ${cut - 28} 200 ${cut - 28}C216 ${cut - 28} 228 ${cut - 18} 228 ${cut + 9}Z`;
    s += P(od, oc, { w: 3 }) + L(`M184 ${cut - 18}Q200 ${cut - 24} 216 ${cut - 18}`, shade(oc, .25), 3, { op: .5 });
    s += P(`M170 ${cut - 4}Q200 ${cut + 2} 230 ${cut - 4}L230 ${cut + 5}Q200 ${cut + 11} 170 ${cut + 5}Z`, c.c2, { w: 2.6 }) + [184, 194, 204, 214].map(x => C(x, cut + 3, 1.6, shade(c.c2, -.4), { w: 0 })).join('');
    /* the brim peeks out at the back, behind the head */
    const back = P(`M122 ${cut - 20}Q200 ${cut - 4} 278 ${cut - 20}Q300 ${cut + 2} 288 ${cut + 12}Q200 ${cut + 28} 112 ${cut + 12}Q100 ${cut + 2} 122 ${cut - 20}Z`, shade(c.c1, -.25));
    return { back, front: s };
  } });
HAT({ id: 'visor', name: 'Sport visor', group: 'Caps', colors: ['Band', 'Brim'], def: { c1: '#f4f5f7', c2: '#2a9df4' },
  draw(c) {
    const w = Math.min(Math.max(c.hairWide ?? 92, 90), 122) + 3, y0 = 112, y1 = 128;
    const band = ha_strip(y0, y1, w - 3, w, 5);
    let s = ha_S(c, band, c.c1, [200 - w, y0, 2 * w, 26], 'bd', { dk: .3, hl: .2 }) + L(`M${200 - w + 8} ${y0 + 8}Q200 ${y0 + 18} ${200 + w - 8} ${y0 + 8}`, shade(c.c1, -.16), 2, { op: .7 });
    const cut = y1, L0 = 200 - w + 4, R0 = 200 + w - 4;
    const bd = `M${L0} ${cut}Q200 ${cut + 10} ${R0} ${cut}C${R0 + 10} ${cut + 4} ${R0 + 4} ${cut + 14} ${R0 - 14} ${cut + 18}Q200 ${cut + 38} ${L0 + 14} ${cut + 18}C${L0 - 4} ${cut + 14} ${L0 - 10} ${cut + 4} ${L0} ${cut}Z`;
    s += ha_S(c, bd, c.c2, [L0 - 10, cut, R0 - L0 + 20, 30], 'br', { dk: .32, bk: .3 }) + L(`M${L0 + 10} ${cut + 6}Q200 ${cut + 16} ${R0 - 10} ${cut + 6}`, shade(c.c2, .32), 2.6, { op: .55 });
    return { front: s };
  } });

/* ---------- beanies and winter hats ---------- */
/* knit ribs clipped to the dome */
function ha_ribs(c, d, col, top, cut, k, step = 11) {
  let r = '';
  for (let x = 92; x <= 308; x += step) r += L(`M${x} ${cut + 10}Q${f1(200 + (x - 200) * .82)} ${f1((top + cut) / 2)} ${f1(200 + (x - 200) * .45)} ${top - 4}`, col, 2.2, { op: .4 });
  return ha_clip(c, d, r, k);
}
function ha_cuff(c, cut, w, col, k, h = 24) {
  const d = ha_strip(cut - h, cut, w + 1, w + 3, 6);
  let rib = '';
  for (let x = 200 - w + 6; x < 200 + w; x += 9) { const t = (x - 200) / w, sg = 12 * (1 - t * t); rib += L(`M${x} ${f1(cut - h + 3 + sg * .5)}L${x} ${f1(cut - 3 + sg * .5)}`, shade(col, -.2), 2.4, { op: .6 }); }
  return ha_S(c, d, col, [200 - w - 3, cut - h, 2 * w + 6, h + 12], k, { dk: .3, hl: .22 }) + ha_clip(c, d, rib, k + 'r');
}
function ha_pom(c, x, y, r, col, k) {
  const pts = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, rr = r * (i % 2 ? .9 : 1.06); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  const d = smooth(pts, true, .8);
  return ha_S(c, d, col, [x - r, y - r, 2 * r, 2 * r], k, { dk: .32, hl: .35 }) + L(`M${x - r * .5} ${y - r * .2}q${r * .2} ${-r * .3} ${r * .5} ${-r * .4}`, shade(col, .4), 2, { op: .6 }) + L(`M${x + r * .1} ${y + r * .5}q${r * .2} ${-r * .1} ${r * .35} ${-r * .35}`, shade(col, -.2), 2, { op: .5 });
}
function ha_beanie(c, o) {
  const cut = o.cut, top = o.top, w = o.w, d = ha_dome(cut - 18, top, w - 1, 6, .25, .6);
  let s = ha_S(c, d, c.c1, ha_domeBox(cut - 18, top, w), 'dm', { dk: .32 }) + ha_ribs(c, d, shade(c.c1, -.25), top, cut - 18, 'rb');
  if (o.motif) s += o.motif(d);
  s += L(`M${200 - w * .62} ${top + 26}Q${200 - w * .4} ${top + 8} ${200 - w * .1} ${top + 6}`, '#ffffff', 5, { op: .22 });
  s += ha_cuff(c, cut, w, o.cuff || c.c1, 'cf', o.cuffH || 24);
  return s;
}
HAT({ id: 'cuffed-beanie', name: 'Cuffed beanie', group: 'Beanies', colors: ['Knit'], def: { c1: '#ff7a2e' }, cut: 132, draw(c) { return { front: ha_beanie(c, { cut: 132, top: 56, w: 100 }) }; } });
HAT({ id: 'pom-beanie', name: 'Pom-pom beanie', group: 'Beanies', colors: ['Knit', 'Pom'], def: { c1: '#2459d6', c2: '#f4f5f7' }, cut: 132,
  draw(c) { return { front: ha_pom(c, 200, 50, 19, c.c2, 'pm') + ha_beanie(c, { cut: 132, top: 60, w: 100, cuff: c.c1 }) }; } });
HAT({ id: 'slouch-beanie', name: 'Slouchy beanie', group: 'Beanies', colors: ['Knit'], def: { c1: '#5f6873' }, cut: 130,
  draw(c) {
    const cut = 130, d = smooth([[100, cut - 14], [98, 92], [128, 62], [190, 48], [256, 44], [306, 54], [328, 80], [318, 104], [300, cut - 14], [200, cut - 6]], true, .9);
    let s = ha_S(c, d, c.c1, [98, 44, 230, cut - 44], 'dm', { dk: .34 }) + ha_ribs(c, d, shade(c.c1, -.25), 46, cut - 14, 'rb', 12);
    s += ha_clip(c, d, L('M270 56Q300 78 296 118', shade(c.c1, -.3), 3, { op: .5 }) + L('M140 72Q170 56 206 54', '#ffffff', 5, { op: .22 }), 'f');
    return { front: s + ha_cuff(c, cut, 100, c.c1, 'cf', 18) };
  } });
HAT({ id: 'knit-pom', name: 'Pattern knit hat', group: 'Beanies', colors: ['Knit', 'Pattern'], def: { c1: '#c81e3a', c2: '#f4f5f7' }, cut: 134,
  draw(c) {
    const motif = d => { let z = ''; for (let x = 96; x < 304; x += 16) z += L(`M${x} 112L${x + 8} 102L${x + 16} 112`, c.c2, 4) + C(x + 8, 92, 2.6, c.c2, { w: 0 }); return ha_clip(c, d, `<path d="M90 98h220v18H90z" fill="${shade(c.c1, -.18)}"/>` + z, 'mo'); };
    return { front: ha_pom(c, 200, 52, 17, c.c2, 'pm') + ha_beanie(c, { cut: 134, top: 62, w: 101, motif, cuff: c.c2, cuffH: 20 }) };
  } });
HAT({ id: 'propeller-beanie', name: 'Propeller beanie', group: 'Beanies', colors: ['Panel A', 'Panel B'], def: { c1: '#ffe14d', c2: '#2a9df4' }, cut: 126,
  unlock: { kind: 'discover', label: 'Try 15 different games' },
  draw(c) {
    const cut = 126, top = 70, w = 98, d = ha_dome(cut, top, w, 5, .2, .6);
    const panels = [[-1, -.5, c.c1], [-.5, 0, c.c2], [0, .5, c.c1], [.5, 1, c.c2]].map(([a, b, col]) => `<path d="M${200 + a * w * 1.08} ${cut + 12}Q${200 + a * w * .7} ${top + 6} 200 ${top}Q${200 + b * w * .7} ${top + 6} ${200 + b * w * 1.08} ${cut + 12}Z" fill="${col}"/>`).join('');
    let s = `<path d="${d}" fill="${c.c1}"/>` + ha_clip(c, d, panels, 'pa') + ha_soft(c, d, ha_domeBox(cut, top, w), 'sh', { dk: .3 }) + `<path d="${d}" fill="none" stroke="${ink(c.c2)}" stroke-width="3.5" stroke-linejoin="round"/>`;
    s += P(ha_strip(cut - 9, cut, w, w + 1, 5), '#ff3b47', { w: 2.8 });
    /* the propeller */
    s += P('M197 70L197 52L203 52L203 70Z', '#9aa2ad', { w: 2.4 }) + P('M200 52C184 40 160 44 156 52C164 58 186 58 200 52Z', '#ff3b47', { w: 2.6 }) + P('M200 52C216 64 240 60 244 52C236 46 214 46 200 52Z', '#4cd964', { w: 2.6 }) + C(200, 52, 5, '#ffb020', { w: 2.4 });
    return { front: s };
  } });
HAT({ id: 'trapper', name: 'Earflap trapper', group: 'Beanies', colors: ['Shell', 'Fleece'], def: { c1: '#1f9d55', c2: '#e8dcc6' }, cut: 130,
  draw(c) {
    const cut = 130, top = 58, w = 101, d = ha_dome(cut, top, w, 5);
    const flap = s => { const x = 200 + s * 96; return ha_S(c, smooth([[x - s * 16, 128], [x + s * 10, 126], [x + s * 14, 176], [x + s * 4, 216], [x - s * 10, 220], [x - s * 18, 180]], true, .9), c.c2, [x - 20, 124, 40, 100], 'fl' + s, { dk: .25 }) + L(`M${x - s * 4} 146L${x - s * 2} 200`, shade(c.c2, -.18), 2, { op: .6 }) + L(`M${x} 218Q${x + s * 2} 236 ${x - s * 4} 252`, shade(c.c1, -.2), 3); };
    let s = flap(-1) + flap(1) + ha_S(c, d, c.c1, ha_domeBox(cut, top, w), 'dm', { dk: .32 }) + ha_clip(c, d, L(`M200 ${top + 2}L200 ${cut}`, shade(c.c1, -.3), 2.2, { op: .6 }) + L(`M130 ${top + 22}Q156 ${top + 8} 182 ${top + 6}`, '#ffffff', 5, { op: .25 }), 's');
    const fd = smooth([[96, cut - 16], [140, cut - 22], [200, cut - 16], [260, cut - 22], [304, cut - 16], [308, cut + 4], [260, cut + 10], [200, cut + 14], [140, cut + 10], [92, cut + 4]], true, .9);
    s += ha_S(c, fd, c.c2, [92, cut - 22, 216, 36], 'fd', { dk: .28 });
    for (let x = 108; x < 296; x += 14) s += L(`M${x} ${cut - 6}q3 -5 7 0`, shade(c.c2, -.2), 2, { op: .7 });
    return { front: s };
  } });

/* ---------- brimmed hats ---------- */
function ha_wideBrim(c, cy, rx, ry, col, k, o = {}) {
  const d = o.wavy ? smooth(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2, r = 1 + (i % 2 ? .02 : -.02); return [200 + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r + (Math.sin(a) > 0 ? Math.sin(a) * (o.droop || 0) : 0)]; }), true, 1) : ellD(200, cy, rx, ry);
  return ha_S(c, d, col, [200 - rx, cy - ry, 2 * rx, 2 * ry + (o.droop || 0)], k, { dk: .3, bk: .3, bat: .45, hy: .3 }) + L(`M${200 - rx * .78} ${cy + ry * .35}Q200 ${cy + ry * 1.25 + (o.droop || 0) * .6} ${200 + rx * .78} ${cy + ry * .35}`, shade(col, .3), 2.4, { op: .45 });
}
HAT({ id: 'bucket-hat', name: 'Bucket hat', group: 'Brimmed', colors: ['Main', 'Stitch'], def: { c1: '#7fe0c9', c2: '#f4f5f7' }, cut: 126,
  draw(c) {
    const cut = 126, top = 64, w = 90, d = `M${200 - w} ${cut}C${200 - w} ${top + 10} ${200 - w * .7} ${top} 200 ${top}C${200 + w * .7} ${top} ${200 + w} ${top + 10} ${200 + w} ${cut}Q200 ${cut + 10} ${200 - w} ${cut}Z`;
    const bd = `M${200 - w} ${cut - 4}Q200 ${cut + 6} ${200 + w} ${cut - 4}C${200 + w + 20} ${cut + 4} ${200 + w + 30} ${cut + 18} ${200 + w + 26} ${cut + 26}Q200 ${cut + 50} ${200 - w - 26} ${cut + 26}C${200 - w - 30} ${cut + 18} ${200 - w - 20} ${cut + 4} ${200 - w} ${cut - 4}Z`;
    let s = ha_S(c, d, c.c1, [200 - w, top, 2 * w, cut - top + 5], 'dm', { dk: .32 }) + ha_clip(c, d, L(`M${200 - w + 6} ${cut - 14}Q200 ${cut - 4} ${200 + w - 6} ${cut - 14}`, c.c2, 2, { op: .8, a: 'stroke-dasharray="5 5"' }) + L(`M130 ${top + 18}Q156 ${top + 6} 184 ${top + 5}`, '#ffffff', 5, { op: .25 }), 's');
    s += ha_S(c, bd, c.c1, [200 - w - 30, cut - 4, 2 * w + 60, 44], 'br', { dk: .3, bk: .32, bat: .4 });
    for (let i = 1; i <= 2; i++) s += L(`M${200 - w - 16 + i * 4} ${cut + 8 + i * 6}Q200 ${cut + 24 + i * 9} ${200 + w + 16 - i * 4} ${cut + 8 + i * 6}`, c.c2, 2, { op: .75, a: 'stroke-dasharray="5 5"' });
    return { front: s };
  } });
function ha_brimHat(c, o) {
  /* o: cut, top, w, rx, ry, crown path override, band colour */
  const { cut } = o, top = o.top, w = o.w;
  const cd = o.crown || `M${200 - w} ${cut + 2}C${200 - w - 2} ${top + 18} ${200 - w * .62} ${top} 200 ${top + 2}C${200 + w * .62} ${top} ${200 + w + 2} ${top + 18} ${200 + w} ${cut + 2}Q200 ${cut + 12} ${200 - w} ${cut + 2}Z`;
  let s = ha_wideBrim(c, cut + 4, o.rx, o.ry, o.brim || c.c1, 'br', o);
  s += ha_S(c, cd, c.c1, [200 - w, top, 2 * w, cut - top + 8], 'cr', { dk: .32 });
  if (o.tex) s += ha_clip(c, cd, o.tex, 'tx');
  if (o.band) s += ha_clip(c, cd, `<path d="M${200 - w - 4} ${cut - 16}Q200 ${cut - 6} ${200 + w + 4} ${cut - 16}L${200 + w + 4} ${cut + 14}L${200 - w - 4} ${cut + 14}Z" fill="${o.band}"/>` + L(`M${200 - w} ${cut - 16}Q200 ${cut - 6} ${200 + w} ${cut - 16}`, ink(o.band), 2.4), 'bd');
  s += ha_clip(c, cd, L(`M${200 - w * .6} ${top + 22}Q${200 - w * .4} ${top + 8} ${200 - w * .1} ${top + 6}`, '#ffffff', 5, { op: .24 }), 'hl');
  return s;
}
HAT({ id: 'sun-hat', name: 'Floppy sun hat', group: 'Brimmed', colors: ['Hat', 'Ribbon'], def: { c1: '#e8dcc6', c2: '#ff8fc4' }, cut: 126,
  draw(c) { return { front: ha_brimHat(c, { cut: 126, top: 66, w: 84, rx: 138, ry: 26, wavy: 1, droop: 10, band: c.c2 }) + ha_flower(272, 112, 12, c.c2, '#ffe14d', 10) }; } });
HAT({ id: 'straw-hat', name: 'Straw hat', group: 'Seasonal', season: 'summer', colors: ['Straw', 'Ribbon'], def: { c1: '#ffe14d', c2: '#ff3b47' }, cut: 126,
  draw(c) {
    let tex = ''; for (let i = -10; i < 22; i++) tex += L(`M${60 + i * 12} 40l40 110`, shade(c.c1, -.22), 1.6, { op: .45 }) + L(`M${100 + i * 12} 40l-40 110`, shade(c.c1, -.22), 1.6, { op: .45 });
    const s = ha_brimHat(c, { cut: 126, top: 70, w: 82, rx: 134, ry: 24, band: c.c2, tex });
    let bt = ''; for (let a = 0; a < 360; a += 15) { const r = a * Math.PI / 180; bt += L(`M${f1(200 + Math.cos(r) * 104)} ${f1(130 + Math.sin(r) * 18)}L${f1(200 + Math.cos(r) * 128)} ${f1(130 + Math.sin(r) * 22)}`, shade(c.c1, -.22), 1.6, { op: .5 }); }
    return { front: s + ha_clip(c, ellD(200, 130, 134, 24), bt, 'bt') + P('M262 118q14 4 18 18q-14 -2 -18 -18Z', c.c2, { w: 2.4 }) + P('M266 118q-2 16 6 26q6 -14 -6 -26Z', c.c2, { w: 2.4 }) };
  } });
HAT({ id: 'cowboy-hat', name: 'Ranch hat', group: 'Brimmed', colors: ['Hat', 'Band'], def: { c1: '#c8a77e', c2: '#5a3f2a' }, cut: 126,
  draw(c) {
    const cut = 126, top = 58;
    const bd = `M64 ${cut - 22}C78 ${cut - 2} 120 ${cut + 4} 200 ${cut + 4}C280 ${cut + 4} 322 ${cut - 2} 336 ${cut - 22}C344 ${cut - 4} 330 ${cut + 22} 300 ${cut + 28}Q200 ${cut + 46} 100 ${cut + 28}C70 ${cut + 22} 56 ${cut - 4} 64 ${cut - 22}Z`;
    const cd = `M118 ${cut + 4}C112 ${cut - 30} 116 ${top + 10} 140 ${top + 2}C160 ${top - 4} 176 ${top + 10} 200 ${top + 12}C224 ${top + 10} 240 ${top - 4} 260 ${top + 2}C284 ${top + 10} 288 ${cut - 30} 282 ${cut + 4}Q200 ${cut + 14} 118 ${cut + 4}Z`;
    let s = ha_S(c, cd, c.c1, [112, top - 4, 176, cut - top + 18], 'cr', { dk: .32 }) + ha_clip(c, cd, `<path d="M100 ${cut - 18}Q200 ${cut - 6} 300 ${cut - 18}L300 ${cut + 20}L100 ${cut + 20}Z" fill="${c.c2}"/>` + L(`M100 ${cut - 18}Q200 ${cut - 6} 300 ${cut - 18}`, ink(c.c2), 2.4) + L(`M200 ${top + 16}L200 ${top + 40}`, shade(c.c1, -.3), 3, { op: .5 }) + L(`M140 ${top + 14}Q160 ${top + 4} 176 ${top + 12}`, '#ffffff', 5, { op: .25 }), 'bd');
    s += ha_S(c, bd, c.c1, [56, cut - 22, 288, 68], 'br', { dk: .3, bk: .3, bat: .4 }) + L(`M100 ${cut + 16}Q200 ${cut + 32} 300 ${cut + 16}`, shade(c.c1, .3), 2.4, { op: .5 });
    /* brim drawn after the crown at the front edge so the crown sits inside it */
    return { front: s };
  } });
HAT({ id: 'flat-cap', name: 'Flat cap', group: 'Brimmed', colors: ['Cap'], def: { c1: '#8a6844' }, cut: 126,
  draw(c) {
    const cut = 126, d = smooth([[98, cut + 2], [96, 98], [126, 72], [200, 64], [276, 70], [306, 92], [306, cut - 4], [200, cut + 12]], true, .9);
    let tex = ''; for (let y = 70; y < 140; y += 7) tex += L(`M90 ${y}L310 ${y + 6}`, shade(c.c1, -.2), 1.4, { op: .35 });
    let s = ha_S(c, d, c.c1, [96, 64, 210, cut - 52], 'cr', { dk: .32 }) + ha_clip(c, d, tex + L('M122 92Q160 72 210 72', '#ffffff', 5, { op: .2 }) + L(`M104 ${cut - 14}Q200 ${cut + 2} 300 ${cut - 18}`, shade(c.c1, -.35), 2.6, { op: .6 }), 'tx');
    s += C(200, 70, 4, shade(c.c1, -.1), { w: 2 });
    const bd = `M118 ${cut}Q200 ${cut + 14} 286 ${cut - 2}Q290 ${cut + 10} 276 ${cut + 16}Q200 ${cut + 28} 124 ${cut + 14}Q112 ${cut + 8} 118 ${cut}Z`;
    s += ha_S(c, bd, shade(c.c1, -.1), [112, cut - 2, 178, 30], 'br', { dk: .3, bk: .3 });
    return { front: s };
  } });
HAT({ id: 'beret', name: 'Beret', group: 'Brimmed', colors: ['Beret'], def: { c1: '#ff3b47' }, cut: 114,
  draw(c) {
    const cut = 114, d = smooth([[108, cut + 4], [98, 96], [126, 66], [200, 52], [278, 56], [322, 76], [324, 96], [296, cut], [200, cut + 8]], true, .95);
    let s = ha_S(c, d, c.c1, [98, 52, 226, 70], 'cr', { dk: .34, hx: .35 }) + ha_clip(c, d, L('M136 76Q180 58 236 62', '#ffffff', 6, { op: .22 }) + L('M270 66Q312 82 304 104', shade(c.c1, -.3), 3, { op: .45 }), 'h');
    s += P(ha_strip(cut - 4, cut + 6, 88, 90, 5), shade(c.c1, -.12), { w: 2.8 });
    s += P('M208 54Q210 42 218 40Q220 48 214 56Z', shade(c.c1, -.05), { w: 2.4 });
    return { front: s };
  } });
HAT({ id: 'top-hat', name: 'Tall top hat', group: 'Brimmed', colors: ['Hat', 'Band'], def: { c1: '#363c45', c2: '#7b5cff' }, cut: 124,
  draw(c) {
    const cut = 124, cd = `M130 ${cut + 4}L124 38Q200 28 276 38L270 ${cut + 4}Q200 ${cut + 14} 130 ${cut + 4}Z`;
    let s = ha_wideBrim(c, cut + 4, 116, 16, c.c1, 'br') + ha_S(c, cd, c.c1, [124, 30, 152, cut - 22], 'cr', { dk: .36 });
    s += ha_clip(c, cd, `<path d="M120 ${cut - 22}Q200 ${cut - 14} 280 ${cut - 22}L280 ${cut + 20}L120 ${cut + 20}Z" fill="${c.c2}"/>` + L(`M120 ${cut - 22}Q200 ${cut - 14} 280 ${cut - 22}`, ink(c.c2), 2.4) + L('M146 48L146 96', '#ffffff', 6, { op: .18 }), 'bd');
    s += E(200, 36, 76, 8, shade(c.c1, .12), { w: 3 });
    return { front: s };
  } });
HAT({ id: 'hard-hat', name: 'Builder hard hat', group: 'Brimmed', colors: ['Shell'], def: { c1: '#ffb020' }, cut: 126,
  draw(c) {
    const cut = 126, top = 58, w = 98, d = ha_dome(cut, top, w, 5, .3, .62);
    let s = ha_S(c, d, c.c1, ha_domeBox(cut, top, w), 'dm', { dk: .32, hl: .4 }) + ha_clip(c, d, P(`M186 ${top + 2}L214 ${top + 2}L212 ${cut + 8}L188 ${cut + 8}Z`, shade(c.c1, .1), { w: 2.4 }) + L(`M136 ${top + 24}Q156 ${top + 8} 180 ${top + 6}`, '#ffffff', 6, { op: .35 }), 'r');
    const bd = `M${200 - w - 8} ${cut - 4}Q200 ${cut + 8} ${200 + w + 8} ${cut - 4}L${200 + w + 12} ${cut + 6}Q200 ${cut + 26} ${200 - w - 12} ${cut + 6}Z`;
    s += ha_S(c, bd, c.c1, [200 - w - 12, cut - 4, 2 * w + 24, 28], 'br', { dk: .3, bk: .35 });
    return { front: s };
  } });
HAT({ id: 'chef-hat', name: 'Chef hat', group: 'Brimmed', colors: ['Hat'], def: { c1: '#f4f5f7' }, cut: 124,
  draw(c) {
    const cut = 124, d = smooth([[116, 108], [96, 76], [112, 44], [146, 40], [166, 20], [200, 14], [234, 20], [254, 40], [288, 44], [304, 76], [284, 108]], true, .95);
    let s = ha_S(c, d, c.c1, [96, 14, 208, 96], 'pf', { dk: .3, o: '#8e98a5' }) + ha_clip(c, d, L('M148 44Q158 72 152 104', '#9aa2ad', 2.4, { op: .5 }) + L('M200 22Q206 62 200 104', '#9aa2ad', 2.4, { op: .5 }) + L('M252 44Q244 72 250 104', '#9aa2ad', 2.4, { op: .5 }) + L('M120 60Q130 44 146 42', '#ffffff', 5, { op: .6 }), 'f');
    s += ha_S(c, ha_strip(100, cut, 90, 92, 5), c.c1, [108, 100, 184, 34], 'bd', { dk: .3, o: '#8e98a5' });
    return { front: s };
  } });
HAT({ id: 'grad-cap', name: 'Graduation cap', group: 'Seasonal', season: 'school', colors: ['Cap', 'Tassel'], def: { c1: '#1a1d23', c2: '#ffb020' }, cut: 122,
  draw(c) {
    const cut = 122, top = 74, w = 94, d = ha_dome(cut, top, w, 5);
    let s = ha_S(c, d, c.c1, ha_domeBox(cut, top, w), 'dm', { dk: .3, hl: .2 });
    s += P('M62 74L200 104L338 74L338 82L200 112L62 82Z', shade(c.c1, -.1), { w: 3 });
    s += ha_S(c, 'M200 44L338 74L200 104L62 74Z', c.c1, [62, 44, 276, 60], 'bd', { dk: .25, hl: .28, hy: .3 }) + L('M120 66L200 50', '#ffffff', 3, { op: .2 });
    s += L('M200 74Q262 74 300 82', c.c2, 3) + L('M300 82L302 122', c.c2, 3) + C(200, 74, 5, c.c2, { w: 2.2 });
    s += P('M296 118L308 118L312 150Q302 154 292 150Z', c.c2, { w: 2.4 }) + L('M298 128L297 148M302 128L302 150M306 128L307 148', shade(c.c2, -.3), 1.4) + P('M295 114h14v8h-14z', shade(c.c2, -.15), { w: 2 });
    return { front: s };
  } });

/* ---------- headphones and headsets (sit on the hair) ---------- */
function ha_phones(c, o) {
  const { w, top } = ha_fit(c, o.pad || 10), cupX = 94, cy = 174;
  const arc = ha_band(cupX + 2, cy, w, top);
  let s = '';
  /* band */
  s += limb(arc.d, o.band || c.c1, o.bw || 11, { ow: 6 });
  if (o.pad2) s += L(arc.d, ink(o.pad2), (o.bw || 11) + 9, { a: 'pathLength="100" stroke-dasharray="0 34 32 100"' }) + L(arc.d, o.pad2, (o.bw || 11) + 5, { a: 'pathLength="100" stroke-dasharray="0 34 32 100"' }) + L(arc.d, '#ffffff', 2, { op: .3, a: 'pathLength="100" stroke-dasharray="0 37 26 100"' });
  if (o.glow) s = L(arc.d, o.glow, (o.bw || 11) + 12, { op: .28 }) + s + L(arc.d, '#ffffff', 3, { op: .7 });
  /* cups */
  const cup = sg => {
    const x = 200 + sg * cupX, y = 196, rx = o.rx || 20, ry = o.ry || 30;
    let u = limb(`M${f1(200 + sg * (cupX + 2))} ${cy}L${f1(x + sg * 2)} ${y - ry + 6}`, o.yoke || shade(o.band || c.c1, -.15), 7, { ow: 5 });
    if (o.round) {
      u += C(x - sg * 6, y, ry * .78, o.cush || c.c2, { w: 3 }) + C(x + sg * 2, y, ry * .72, c.c1, { w: 3.2 }) + C(x + sg * 2, y, ry * .4, shade(c.c1, -.15), { w: 2 }) + C(x - 2, y - 6, ry * .14, '#ffffff', { w: 0, op: .5 });
    } else {
      const cd = smooth([[x - rx, y - ry * .6], [x - rx * .4, y - ry], [x + rx * .5, y - ry * .95], [x + rx, y - ry * .3], [x + rx, y + ry * .35], [x + rx * .45, y + ry], [x - rx * .45, y + ry * .98], [x - rx, y + ry * .55]], true, .9);
      const ins = E(x - sg * rx * .62, y, rx * .42, ry * .92, o.cush || shade(c.c1, -.45), { w: 2.6 });
      u += ins + ha_S(c, cd, c.c1, [x - rx, y - ry, 2 * rx, 2 * ry], 'cp' + sg, { dk: .35, hl: .32 }) + E(x + sg * 3, y, rx * .5, ry * .62, shade(c.c1, -.12), { w: 2, op: .9 });
      if (o.light) u += E(x + sg * 3, y, rx * .5, ry * .62, 'none', { w: 3.5, o: o.light }) + E(x + sg * 3, y, rx * .5 + 3, ry * .62 + 3, 'none', { w: 5, o: o.light, op: .3 });
      if (o.accent) u += L(`M${x - rx * .3} ${y - ry * .7}Q${x + rx * .6} ${y - ry * .6} ${x + rx * .7} ${y}`, o.accent, 3, { op: .9 });
    }
    return u;
  };
  s += cup(-1) + cup(1);
  if (o.mic) {
    const x = 200 - cupX - 2;
    s += limb(`M${x + 6} 214Q${x + 10} 248 ${o.mic === 'slim' ? 156 : 150} 250`, o.micCol || shade(c.c1, -.2), o.mic === 'slim' ? 3 : 5, { ow: 4 });
    s += o.mic === 'slim' ? C(158, 250, 4.5, '#363c45', { w: 2 }) : E(158, 250, 10, 7, o.micCol || shade(c.c1, -.2), { w: 3 }) + E(162, 250, 5, 4, o.light || '#5f6873', { w: 0 });
  }
  return s;
}
HAT({ id: 'phones-over', name: 'Over-ear headphones', group: 'Headphones', colors: ['Shell', 'Cushion'], def: { c1: '#f4f5f7', c2: '#363c45' }, draw(c) { return { front: ha_phones(c, { pad2: c.c2, cush: c.c2 }) }; } });
HAT({ id: 'phones-retro', name: 'Retro headphones', group: 'Headphones', colors: ['Ear pads', 'Frame'], pal: 'cloth', def: { c1: '#ff7a2e', c2: '#ffb020' },
  draw(c) { return { front: ha_phones(c, { band: '#9aa2ad', bw: 5, round: 1, cush: c.c2, ry: 24, yoke: '#9aa2ad' }) }; } });
HAT({ id: 'phones-neon', name: 'Neon headphones', group: 'Headphones', colors: ['Shell', 'Glow'], def: { c1: '#1a1d23', c2: '#29e0ff' }, draw(c) { return { front: ha_phones(c, { glow: c.c2, light: c.c2, cush: '#0a0c12' }) }; } });
HAT({ id: 'headset-pro', name: 'Pro gaming headset', group: 'Headphones', colors: ['Shell', 'Accent'], def: { c1: '#363c45', c2: '#c6ff3d' }, draw(c) { return { front: ha_phones(c, { mic: 'big', pad2: '#1a1d23', accent: c.c2, rx: 22, ry: 32, light: null }) }; } });
HAT({ id: 'headset-rgb', name: 'Neon gaming headset', group: 'Headphones', colors: ['Shell', 'Lights'], def: { c1: '#f4f5f7', c2: '#ff2e88' }, unlock: { kind: 'play', label: 'Play 20 games' },
  draw(c) { return { front: ha_phones(c, { mic: 'big', glow: c.c2, light: c.c2, micCol: '#363c45', rx: 21, ry: 31 }) }; } });
HAT({ id: 'headset-slim', name: 'Slim headset', group: 'Headphones', colors: ['Shell', 'Cushion'], def: { c1: '#2459d6', c2: '#1a1d23' }, draw(c) { return { front: ha_phones(c, { mic: 'slim', bw: 7, rx: 16, ry: 24, cush: c.c2, pad: 8 }) }; } });

/* ---------- sports bands (sit on the hair across the forehead) ---------- */
function ha_headband(c, h, o = {}) {
  const w = clamp((c.hairWide ?? 92) * .95, 86, 124), y0 = o.y0 ?? 108, d = ha_strip(y0, y0 + h, w - 4, w, 7);
  let s = ha_S(c, d, c.c1, [200 - w, y0, 2 * w, h + 14], 'hb', { dk: .32, hl: .22 });
  if (o.stripe) s += ha_clip(c, d, L(`M${200 - w} ${y0 + h / 2 + 1}Q200 ${y0 + h / 2 + 15} ${200 + w} ${y0 + h / 2 + 1}`, c.c2, o.stripe), 'st');
  if (o.terry) { let t = ''; for (let x = 200 - w + 4; x < 200 + w; x += 7) for (let y = y0 + 4; y < y0 + h + 10; y += 7) t += C(x + (y % 2 ? 3 : 0), y, 1.3, shade(c.c1, -.22), { w: 0, op: .5 }); s += ha_clip(c, d, t, 'tr'); }
  if (o.lines) s += ha_clip(c, d, L(`M60 ${y0 + 3}Q200 ${y0 + 17} 340 ${y0 + 3}`, c.c2, 3) + L(`M60 ${y0 + h - 2}Q200 ${y0 + h + 12} 340 ${y0 + h - 2}`, c.c2, 3), 'ln');
  return s;
}
HAT({ id: 'sport-headband', name: 'Sport headband', group: 'Sports', colors: ['Band'], def: { c1: '#ff2e88' }, draw(c) { return { front: ha_headband(c, 10, { y0: 110 }) }; } });
HAT({ id: 'wide-headband', name: 'Striped headband', group: 'Sports', colors: ['Band', 'Stripe'], def: { c1: '#f4f5f7', c2: '#2459d6' }, draw(c) { return { front: ha_headband(c, 18, { y0: 104, stripe: 5 }) }; } });
HAT({ id: 'sweatband', name: 'Terry sweatband', group: 'Sports', colors: ['Band', 'Stripes'], def: { c1: '#ffe14d', c2: '#1b2f7a' },
  draw(c) { return { front: ha_headband(c, 20, { y0: 102, terry: 1, lines: 1 }) }; } });

/* ---------- crowns (rest on top of the hair) ---------- */
const ha_crownY = c => clamp((c.hairTop ?? 72) + 20, 74, 102);
function ha_crownBody(c, yb, pts, col, k) {
  /* pts: right-side points [dx, dy] from the band top centre; mirrored */
  const R = pts.map(([dx, dy]) => [200 + dx, yb + dy]), Lp = R.slice().reverse().map(([x, y]) => [mirX(x), y]);
  const w = pts[pts.length - 1][0];
  let d = `M${mirX(200 + w)} ${yb + 2}`;
  Lp.concat(R).forEach(([x, y]) => { d += `L${f1(x)} ${f1(y)}`; });
  d += `L${200 + w} ${yb + 2}Q200 ${yb + 10} ${200 - w} ${yb + 2}Z`;
  const minY = Math.min(...pts.map(p => p[1]));
  return { d, s: ha_S(c, d, col, [200 - w, yb + minY, 2 * w, -minY + 10], k, { dk: .38, hl: .45, hy: .3 }) };
}
HAT({ id: 'crown-gold', name: 'Classic crown', group: 'Crowns', colors: ['Metal', 'Gems'], pal: 'metal', def: { c1: '#f2c94c', c2: '#ff2e88' }, unlock: { kind: 'milestone', label: 'Reach player level 10' },
  draw(c) {
    const yb = ha_crownY(c), m = ha_crownBody(c, yb, [[0, -34], [11, -19], [24, -31], [35, -16], [46, -27], [48, -8]], c.c1, 'cr');
    let s = m.s + P(`M152 ${yb - 8}Q200 ${yb + 1} 248 ${yb - 8}L248 ${yb + 2}Q200 ${yb + 10} 152 ${yb + 2}Z`, shade(c.c1, -.12), { w: 2.6 });
    [[200, -34], [176, -31], [224, -31], [154, -27], [246, -27]].forEach(([x, dy]) => { s += C(x, yb + dy - 3, 4.5, c.c1, { w: 2.4 }); });
    s += C(200, yb - 2, 4.5, c.c2, { w: 2 }) + C(178, yb - 4, 3.2, '#29e0ff', { w: 1.8 }) + C(222, yb - 4, 3.2, '#29e0ff', { w: 1.8 }) + C(198.5, yb - 3.5, 1.2, '#ffffff', { w: 0 });
    return { front: trf(s, `rotate(-4 200 ${yb})`) };
  } });
HAT({ id: 'crown-jewel', name: 'Jewel crown', group: 'Crowns', colors: ['Metal', 'Jewel'], pal: 'metal', def: { c1: '#f2c94c', c2: '#7b5cff' }, unlock: { kind: 'achievement', label: 'Earn 25 achievements' },
  draw(c) {
    const yb = ha_crownY(c) + 2;
    const d = `M150 ${yb + 2}L146 ${yb - 22}C160 ${yb - 30} 172 ${yb - 20} 176 ${yb - 32}C182 ${yb - 44} 194 ${yb - 50} 200 ${yb - 58}C206 ${yb - 50} 218 ${yb - 44} 224 ${yb - 32}C228 ${yb - 20} 240 ${yb - 30} 254 ${yb - 22}L250 ${yb + 2}Q200 ${yb + 10} 150 ${yb + 2}Z`;
    let s = ha_S(c, d, c.c1, [146, yb - 58, 108, 66], 'cr', { dk: .38, hl: .45, hy: .3 });
    s += P(`M150 ${yb - 10}Q200 ${yb - 1} 250 ${yb - 10}L250 ${yb + 2}Q200 ${yb + 10} 150 ${yb + 2}Z`, shade(c.c1, -.12), { w: 2.6 });
    const gem = (x, y, r, col) => P(`M${x} ${y - r}L${x + r * .9} ${y}L${x} ${y + r}L${x - r * .9} ${y}Z`, col, { w: 2 }) + P(`M${x} ${y - r}L${x + r * .9} ${y}L${x} ${y}Z`, shade(col, .35), { w: 0, op: .7 });
    s += gem(200, yb - 30, 10, c.c2) + gem(170, yb - 4, 5, '#29e0ff') + gem(230, yb - 4, 5, '#29e0ff') + gem(200, yb - 3, 5, '#ff2e88') + C(200, yb - 62, 4.5, c.c1, { w: 2.2 }) + C(146, yb - 25, 3.5, c.c1, { w: 2 }) + C(254, yb - 25, 3.5, c.c1, { w: 2 });
    s += ha_twinkle(214, yb - 46, 6, '#ffffff', .9);
    return { front: trf(s, `translate(200 ${yb}) scale(.86) translate(-200 ${-yb})`) };
  } });
HAT({ id: 'crown-pixel', name: 'Pixel crown', group: 'Crowns', colors: ['Metal', 'Gems'], pal: 'metal', def: { c1: '#f2c94c', c2: '#29e0ff' }, unlock: { kind: 'play', label: 'Play 5 pixel-art games' },
  draw(c) {
    const yb = ha_crownY(c), u = 6, x0 = 200 - 8 * u;
    /* a pixel grid: rows from the top, '#' metal, 'g' gem */
    const rows = ['#......##......#', '##....####....##', '###..######..###', '################', '##g####gg####g##', '################'];
    let px = '', ol = '';
    rows.forEach((r, j) => r.split('').forEach((ch, i) => { if (ch === '.') return; const x = x0 + i * u, y = yb - 6 * u + j * u;
      ol += `<rect x="${x - 3}" y="${y - 3}" width="${u + 6}" height="${u + 6}" fill="${ink(c.c1)}"/>`;
      px += `<rect x="${x}" y="${y}" width="${u + .3}" height="${u + .3}" fill="${ch === 'g' ? c.c2 : (j < 2 ? shade(c.c1, .25) : i > 11 || j === 5 ? shade(c.c1, -.2) : c.c1)}"/>`; }));
    return { front: g(ol + px + `<rect x="${x0 + u}" y="${yb - 3 * u}" width="${u}" height="${u / 2}" fill="#ffffff" opacity=".6"/><rect x="${x0 + 7 * u + 1}" y="${yb - 2 * u + 1}" width="${u / 2}" height="${u / 2}" fill="#ffffff" opacity=".7"/>`, 'shape-rendering="crispEdges"') };
  } });

/* ---------- fantasy ---------- */
HAT({ id: 'knight-helm', name: 'Rounded helm', group: 'Fantasy', colors: ['Metal', 'Plume'], pal: 'metal', def: { c1: '#c0c7d0', c2: '#ff2e88' }, cut: 136, unlock: { kind: 'challenge', label: 'Finish 10 optional challenges' },
  draw(c) {
    const cut = 136, top = 62, w = 102;
    const plume = smooth([[194, 70], [186, 40], [196, 18], [220, 10], [244, 20], [232, 26], [222, 44], [210, 68]], true, .9);
    let s = ha_S(c, plume, c.c2, [186, 10, 58, 60], 'pl', { dk: .3 }) + L('M200 60Q204 34 226 20', shade(c.c2, -.25), 2.4, { op: .7 });
    const side = sg => { const x = 200 + sg * 96; return ha_S(c, smooth([[x - sg * 16, 124], [x + sg * 12, 122], [x + sg * 14, 190], [x + sg * 4, 220], [x - sg * 14, 214], [x - sg * 18, 170]], true, .9), c.c1, [x - 18, 122, 36, 100], 'sd' + sg, { dk: .35, hl: .45 }) + C(x - sg * 2, 200, 3, shade(c.c1, .2), { w: 1.8 }) + C(x - sg * 2, 150, 3, shade(c.c1, .2), { w: 1.8 }); };
    s += side(-1) + side(1);
    const d = ha_dome(cut, top, w, 6, .3, .6);
    s += ha_S(c, d, c.c1, ha_domeBox(cut, top, w), 'dm', { dk: .4, hl: .5 }) + ha_clip(c, d, P(`M192 ${top}L208 ${top}L208 ${cut + 10}L192 ${cut + 10}Z`, shade(c.c1, .12), { w: 2.4 }) + L(`M132 ${top + 26}Q150 ${top + 8} 178 ${top + 6}`, '#ffffff', 6, { op: .45 }), 'r');
    s += ha_S(c, ha_strip(cut - 12, cut + 2, w + 2, w + 4, 6), shade(c.c1, -.08), [200 - w - 4, cut - 12, 2 * w + 8, 26], 'bd', { dk: .35, hl: .4 });
    [-80, -54, -27, 0, 27, 54, 80].forEach(dx => { const t = dx / (w + 3); s += C(200 + dx, cut - 4 + 6 * (1 - t * t), 2.6, shade(c.c1, .3), { w: 1.6 }); });
    return { front: s };
  } });
HAT({ id: 'space-helmet', name: 'Space bubble helmet', group: 'Fantasy', colors: ['Collar', 'Glass tint'], def: { c1: '#f4f5f7', c2: '#b8e6ff' }, unlock: { kind: 'discover', label: 'Discover 10 new games' },
  draw(c) {
    const r = clamp(Math.max(124, 196 - (c.hairTop ?? 72) + 6, (c.hairWide ?? 92) + 16), 124, 146), cy = 186;
    const id = c.uid + 'hspace';
    c.def(`<radialGradient id="${id}" cx=".38" cy=".3" r=".7"><stop offset="0" stop-color="${c.c2}" stop-opacity=".06"/><stop offset=".75" stop-color="${c.c2}" stop-opacity=".16"/><stop offset="1" stop-color="${c.c2}" stop-opacity=".42"/></radialGradient>`);
    let s = `<circle cx="200" cy="${cy}" r="${r}" fill="url(#${id})" stroke="${shade(c.c2, -.35)}" stroke-width="3.5"/>`;
    s += L(`M${200 - r * .72} ${cy - r * .36}A${r * .82} ${r * .82} 0 0 1 ${200 - r * .2} ${cy - r * .8}`, '#ffffff', 8, { op: .55 }) + L(`M${200 + r * .5} ${cy + r * .6}A${r * .82} ${r * .82} 0 0 0 ${200 + r * .76} ${cy + r * .2}`, '#ffffff', 4, { op: .35 }) + ha_twinkle(200 - r * .22, cy - r * .58, 7, '#ffffff', .9);
    /* collar ring around the neck, over the shoulders */
    const cd = `M118 296Q200 270 282 296L292 318Q200 296 108 318Z`;
    s += ha_S(c, cd, c.c1, [108, 270, 184, 48], 'co', { dk: .35, hl: .4 }) + [140, 170, 200, 230, 260].map(x => C(x, 297 - 10 * (1 - ((x - 200) / 90) ** 2), 3, '#29e0ff', { w: 1.6 })).join('');
    return { front: s };
  } });
HAT({ id: 'crystal-circlet', name: 'Crystal circlet', group: 'Fantasy', colors: ['Metal', 'Crystal'], pal: 'metal', def: { c1: '#c0c7d0', c2: '#29e0ff' },
  draw(c) {
    const w = clamp((c.hairWide ?? 92) * .92, 84, 118), y = 112, bd = `M${f1(200 - w)} ${y + 26}Q200 ${y - 26} ${f1(200 + w)} ${y + 26}`;
    let s = L(bd, ink(c.c1), 9) + L(bd, c.c1, 4.5) + L(`M${f1(200 - w * .6)} ${y + 4}Q200 ${y - 14} ${f1(200 + w * .6)} ${y + 4}`, '#ffffff', 1.6, { op: .6 });
    const cr = (x, yy, h, wd, k) => ha_S(c, `M${x} ${yy - h}L${x + wd} ${yy - h * .3}L${x + wd * .6} ${yy + h * .4}L${x} ${yy + h * .55}L${x - wd * .6} ${yy + h * .4}L${x - wd} ${yy - h * .3}Z`, c.c2, [x - wd, yy - h, 2 * wd, h * 1.6], k, { dk: .4, hl: .6, w: 2.6 }) + L(`M${x} ${yy - h}L${x} ${yy + h * .55}`, '#ffffff', 1.6, { op: .6 });
    s += cr(200, y - 6, 18, 9, 'a') + cr(176, y - 2, 9, 5, 'b') + cr(224, y - 2, 9, 5, 'c') + ha_twinkle(212, y - 22, 5, '#ffffff', .9);
    return { front: s };
  } });
function ha_pointHat(c, o) {
  const cut = o.cut, tip = o.tip;
  const cd = o.cone;
  let s = ha_wideBrim(c, cut + 4, o.rx || 126, 18, c.c1, 'br');
  s += ha_S(c, cd, c.c1, [126, tip[1], 190, cut - tip[1] + 10], 'cn', { dk: .35, hx: .25 });
  if (o.band) s += ha_clip(c, cd, `<path d="M110 ${cut - 18}Q200 ${cut - 8} 290 ${cut - 18}L290 ${cut + 20}L110 ${cut + 20}Z" fill="${o.band}"/>` + L(`M110 ${cut - 18}Q200 ${cut - 8} 290 ${cut - 18}`, ink(o.band), 2.4), 'bd');
  if (o.extra) s += ha_clip(c, cd, o.extra, 'ex');
  return s;
}
HAT({ id: 'wizard-hat', name: 'Starry wizard hat', group: 'Fantasy', colors: ['Hat', 'Stars'], def: { c1: '#1b2f7a', c2: '#ffe14d' }, cut: 124, unlock: { kind: 'achievement', label: 'Earn 15 achievements' },
  draw(c) {
    const cut = 124;
    const stars = [[170, 92, 8], [222, 70, 7], [236, 104, 5], [196, 50, 5], [158, 112, 4]].map(([x, y, r], i) => P(ha_starD(x, y, r, i * 12), c.c2, { w: 1.8 })).join('') + P('M214 30a10 10 0 1 0 8 16a8 8 0 1 1 -8 -16Z', c.c2, { w: 1.8 });
    const cone = `M126 ${cut + 2}C150 70 176 40 214 24C232 16 252 18 266 28C250 32 238 40 234 54C246 80 262 104 274 ${cut + 2}Q200 ${cut + 12} 126 ${cut + 2}Z`;
    return { front: ha_pointHat(c, { cut, tip: [266, 16], cone, extra: stars }) + P(ha_starD(268, 30, 7, 0), c.c2, { w: 1.8 }) };
  } });
HAT({ id: 'witch-hat', name: 'Friendly witch-style hat', group: 'Seasonal', season: 'halloween', colors: ['Hat', 'Band'], def: { c1: '#a63cf0', c2: '#ff7a2e' }, cut: 124,
  draw(c) {
    const cut = 124, cd = `M128 ${cut + 2}C150 ${cut - 50} 172 ${cut - 80} 186 ${cut - 96}C196 ${cut - 106} 188 ${cut - 112} 162 ${cut - 104}C200 ${cut - 128} 226 ${cut - 104} 226 ${cut - 84}C232 ${cut - 50} 260 ${cut - 30} 272 ${cut + 2}Q200 ${cut + 12} 128 ${cut + 2}Z`;
    let s = ha_wideBrim(c, cut + 4, 128, 18, c.c1, 'br') + ha_S(c, cd, c.c1, [128, cut - 120, 150, 130], 'cn', { dk: .35, hx: .3 });
    s += ha_clip(c, cd, `<path d="M110 ${cut - 20}Q200 ${cut - 10} 290 ${cut - 20}L290 ${cut + 20}L110 ${cut + 20}Z" fill="${c.c2}"/>` + L(`M110 ${cut - 20}Q200 ${cut - 10} 290 ${cut - 20}`, ink(c.c2), 2.4) + L(`M176 ${cut - 70}Q190 ${cut - 90} 196 ${cut - 100}`, '#ffffff', 4, { op: .25 }), 'bd');
    s += P(`M188 ${cut - 18}h24v18h-24z`, '#ffe14d', { w: 2.6, a: 'rx="3"' }) + P(`M194 ${cut - 13}h12v8h-12z`, c.c2, { w: 1.6 });
    s += P(ha_starD(232, cut - 50, 7, 10), '#ffe14d', { w: 1.8 });
    return { front: s };
  } });

/* ---------- respectful head coverings (named neutrally) ---------- */
/* a face-framing wrap: covers the head, ears, neck and drapes over the shoulders, open around the face */
function ha_wrapPath(c) {
  const out = smooth([[200, 60], [272, 70], [312, 116], [322, 186], [314, 250], [322, 296], [336, 334], [288, 352], [200, 360], [112, 352], [64, 334], [78, 296], [86, 250], [78, 186], [88, 116], [128, 70]], true, .95);
  const face = smooth([[200, 112], [258, 126], [278, 186], [266, 246], [234, 280], [200, 286], [166, 280], [134, 246], [122, 186], [142, 126]], true, 1);
  return { out, face, d: out + face };
}
HAT({ id: 'wrap-scarf', name: 'Head wrap scarf', group: 'Wraps', colors: ['Scarf', 'Trim'], def: { c1: '#1f9d55', c2: '#7fe0c9' }, cut: 600, tags: ['hijab', 'head covering'],
  draw(c) {
    const { d, face } = ha_wrapPath(c);
    let s = ha_S(c, d, c.c1, [64, 60, 272, 300], 'wr', { rule: 'evenodd', dk: .34, hl: .3, hy: .12 });
    s += ha_clip(c, d, L(`M90 300Q150 330 214 326Q270 320 318 286`, shade(c.c1, -.25), 3, { op: .6 }) + L('M110 330Q180 350 270 338', shade(c.c1, -.22), 2.6, { op: .5 }) + L('M296 150Q314 210 300 270', shade(c.c1, -.28), 3, { op: .5 }) + L('M120 92Q160 70 206 68', '#ffffff', 6, { op: .22 }), 'f');
    s += `<path d="${face}" fill="none" stroke="${c.c2}" stroke-width="5" opacity=".9"/><path d="${face}" fill="none" stroke="${ink(c.c1)}" stroke-width="2.4"/>`;
    return { front: s };
  } });
HAT({ id: 'wrap-turban', name: 'Wrapped head turban', group: 'Wraps', colors: ['Wrap'], def: { c1: '#ff7a2e' }, cut: 132, tags: ['turban', 'head covering'],
  draw(c) {
    const cut = 132, d = smooth([[96, cut], [92, 100], [112, 62], [160, 44], [200, 42], [240, 44], [288, 62], [308, 100], [304, cut], [200, cut + 10]], true, .95);
    let s = ha_S(c, d, c.c1, [92, 42, 216, cut - 32], 'tb', { dk: .34 });
    const f = shade(c.c1, -.26), hl = shade(c.c1, .3);
    s += ha_clip(c, d, L(`M98 ${cut - 10}Q150 90 206 56`, f, 3.2) + L(`M100 ${cut - 34}Q150 74 196 50`, f, 2.6, { op: .7 }) + L(`M302 ${cut - 10}Q250 90 194 66`, f, 3.2) + L(`M304 ${cut - 34}Q254 74 210 52`, f, 2.6, { op: .7 }) + L(`M108 ${cut - 4}Q200 ${cut + 8} 292 ${cut - 4}`, f, 2.6, { op: .6 }) + L(`M120 ${cut - 26}Q150 86 190 64`, hl, 4, { op: .45 }) + L(`M280 ${cut - 26}Q256 98 226 80`, hl, 3, { op: .25 }), 'f');
    return { front: s };
  } });
HAT({ id: 'kufi-cap', name: 'Rounded knit cap', group: 'Wraps', colors: ['Cap', 'Pattern'], def: { c1: '#f4f5f7', c2: '#c8a77e' }, cut: 108, tags: ['kufi', 'head covering'],
  draw(c) {
    const cut = 108, top = 70, w = 86, d = `M${200 - w} ${cut}C${200 - w} ${top + 6} ${200 - w * .6} ${top} 200 ${top}C${200 + w * .6} ${top} ${200 + w} ${top + 6} ${200 + w} ${cut}Q200 ${cut + 12} ${200 - w} ${cut}Z`;
    let s = ha_S(c, d, c.c1, [200 - w, top, 2 * w, cut - top + 6], 'kf', { dk: .3, o: ink(c.c1 === '#f4f5f7' ? '#9aa2ad' : c.c1) });
    let pat = ''; for (let x = 200 - w + 6; x < 200 + w; x += 12) pat += P(`M${x} ${cut - 6}l6 -7l6 7l-6 7Z`, 'none', { w: 2, o: c.c2 });
    s += ha_clip(c, d, `<path d="M90 ${cut - 18}Q200 ${cut - 6} 310 ${cut - 18}" fill="none" stroke="${c.c2}" stroke-width="2.4"/>` + g(pat, `transform="translate(0 2)"`) + L(`M132 ${top + 14}Q160 ${top + 4} 190 ${top + 4}`, '#ffffff', 5, { op: .35 }) + `<path d="M200 ${top}L200 ${cut - 22}" stroke="${shade(c.c1, -.15)}" stroke-width="2" opacity=".6"/>`, 'p');
    return { front: s };
  } });
HAT({ id: 'wave-cap', name: 'Smooth wave cap', group: 'Wraps', colors: ['Cap'], def: { c1: '#1b2f7a' }, cut: 132, tags: ['durag', 'wave cap'],
  draw(c) {
    const cut = 132, top = 68, w = 96, d = ha_dome(cut, top, w, 6, .3, .6);
    let s = ha_S(c, d, c.c1, ha_domeBox(cut, top, w), 'wc', { dk: .38, hl: .45 });
    s += ha_clip(c, d, L(`M200 ${top}L200 ${cut + 12}`, shade(c.c1, -.3), 2.6) + L(`M140 ${top + 22}Q164 ${top + 6} 190 ${top + 6}`, '#ffffff', 7, { op: .35 }) + L(`M224 ${top + 14}Q262 ${top + 26} 274 ${cut - 22}`, '#ffffff', 3, { op: .2 }), 's');
    s += ha_S(c, ha_strip(cut - 12, cut + 2, w, w + 2, 6), shade(c.c1, -.08), [200 - w - 2, cut - 12, 2 * w + 4, 26], 'bd', { dk: .35, hl: .35 });
    const back = limb(`M${200 + w - 10} ${cut - 4}Q${200 + w + 6} ${cut + 50} ${200 + w - 4} ${cut + 120}`, shade(c.c1, -.1), 16, { ow: 6 });
    return { back, front: s };
  } });

/* ---------- fun headbands and party hats ---------- */
HAT({ id: 'party-hat', name: 'Party hat', group: 'Fun', colors: ['Hat', 'Dots'], def: { c1: '#7b5cff', c2: '#ffe14d' },
  draw(c) {
    const yb = clamp((c.hairTop ?? 72) + 18, 72, 100), d = `M168 ${yb}L200 ${yb - 62}L232 ${yb}Q200 ${yb + 10} 168 ${yb}Z`;
    let s = ha_S(c, d, c.c1, [168, yb - 62, 64, 70], 'ph', { dk: .34 });
    s += ha_clip(c, d, [[198, yb - 42, 4], [212, yb - 22, 4.5], [184, yb - 12, 4.5], [206, yb - 4, 3.5], [190, yb - 28, 3.5]].map(([x, y, r]) => C(x, y, r, c.c2, { w: 0 })).join('') + L(`M164 ${yb - 18}Q200 ${yb - 6} 236 ${yb - 18}`, '#ffffff', 3, { op: .5 }), 'd');
    s += ha_pom(c, 200, yb - 65, 8, c.c2, 'pm');
    return { front: trf(s, `rotate(12 200 ${yb})`) };
  } });
HAT({ id: 'flower-crown', name: 'Flower crown', group: 'Fun', colors: ['Flowers', 'Centres'], def: { c1: '#ff8fc4', c2: '#ffe14d' },
  draw(c) {
    const w = Math.min(Math.max(c.hairWide ?? 92, 90), 128), y = 98, pt = t => { const u = 1 - t; return [u * u * (200 - w) + 2 * u * t * 200 + t * t * (200 + w), u * u * (y + 30) + 2 * u * t * (y - 26) + t * t * (y + 30)]; };
    let s = L(`M${200 - w} ${y + 30}Q200 ${y - 26} ${200 + w} ${y + 30}`, '#1f9d55', 5) + L(`M${200 - w} ${y + 30}Q200 ${y - 26} ${200 + w} ${y + 30}`, '#4cd964', 2);
    const cols = [c.c1, '#ffffff', '#ffc1d9', c.c1, '#b8e6ff', c.c1, '#ffffff', '#ffc1d9', c.c1];
    for (let i = 0; i < 9; i++) { const t = .06 + i * .11, [x, yy] = pt(t), [x2, y2] = pt(t + .055); s += P(`M${f1(x2)} ${f1(y2)}q6 -9 13 -4q-6 9 -13 4Z`, '#4cd964', { w: 1.8 }); }
    for (let i = 0; i < 9; i++) { const t = .06 + i * .11, [x, yy] = pt(t); s += ha_flower(f1(x), f1(yy), i % 2 ? 8 : 11, cols[i], c.c2, i * 20); }
    return { front: s };
  } });
function ha_earBand(c, earFn) {
  const { w, top } = ha_fit(c, 6), arc = ha_band(Math.min(w - 6, 112), 160, w, top + 2);
  let s = limb(arc.d, '#1a1d23', 5, { ow: 4 });
  const ear = t => { const [x, y] = arc.pt(t); return trf(earFn(), `translate(${f1(x)} ${f1(y)}) rotate(${f1(arc.rot(t))})`); };
  return ear(.27) + ear(.73) + s;
}
HAT({ id: 'cat-ears', name: 'Cat-ear headband', group: 'Fun', colors: ['Ears', 'Inner'], def: { c1: '#1a1d23', c2: '#ff8fc4' },
  draw(c) { return { front: ha_earBand(c, () => P('M-20 6C-18 -14 -10 -30 -2 -38C8 -30 18 -14 20 6Z', c.c1, { w: 3.2 }) + P('M-11 2C-10 -10 -5 -20 -1 -26C5 -20 10 -10 11 2Z', c.c2, { w: 0 }) + L('M-14 -6Q-10 -20 -4 -30', '#ffffff', 2, { op: .25 })) }; } });
HAT({ id: 'bear-ears', name: 'Bear-ear headband', group: 'Fun', colors: ['Ears', 'Inner'], def: { c1: '#8a6844', c2: '#e8dcc6' },
  draw(c) { return { front: ha_earBand(c, () => C(0, -14, 19, c.c1, { w: 3.2 }) + C(0, -12, 10, c.c2, { w: 0 }) + L('M-12 -24Q-6 -30 2 -31', '#ffffff', 2.4, { op: .3 })) }; } });

/* ---------- seasonal ---------- */
HAT({ id: 'santa-hat', name: 'Festive Santa hat', group: 'Seasonal', season: 'christmas', colors: ['Hat', 'Trim'], def: { c1: '#ff3b47', c2: '#f4f5f7' }, cut: 132,
  draw(c) {
    const cut = 132, d = `M106 ${cut - 8}C104 84 150 50 206 48C258 46 300 62 322 104C330 120 326 138 314 146C308 128 300 112 288 104C294 ${cut - 20} 296 ${cut - 10} 294 ${cut - 8}Z`;
    let s = ha_S(c, d, c.c1, [104, 46, 226, 100], 'sh', { dk: .34 }) + ha_clip(c, d, L('M136 86Q164 60 208 58', '#ffffff', 6, { op: .22 }) + L('M264 70Q296 92 300 126', shade(c.c1, -.3), 3, { op: .5 }), 'f');
    s += ha_pom(c, 316, 150, 16, c.c2, 'pm');
    const fd = smooth([[96, cut - 20], [130, cut - 26], [170, cut - 20], [200, cut - 24], [230, cut - 20], [270, cut - 26], [304, cut - 20], [308, cut + 2], [270, cut + 8], [230, cut + 12], [200, cut + 14], [170, cut + 12], [130, cut + 8], [92, cut + 2]], true, .9);
    s += ha_S(c, fd, c.c2, [92, cut - 26, 216, 40], 'fd', { dk: .28, o: '#9aa2ad' });
    for (let x = 110; x < 296; x += 16) s += L(`M${x} ${cut - 4}q4 -6 9 0`, '#c0c7d0', 2, { op: .8 });
    return { front: s };
  } });
HAT({ id: 'antler-band', name: 'Reindeer antlers', group: 'Seasonal', season: 'christmas', colors: ['Antlers', 'Band'], def: { c1: '#8a6844', c2: '#ff3b47' },
  draw(c) {
    const { w, top } = ha_fit(c, 6), arc = ha_band(Math.min(w - 6, 112), 160, w, top + 2);
    const ant = sg => {
      const [x, y] = arc.pt(sg < 0 ? .3 : .7), d = `M0 4L0 -28M0 -14L${-sg * 12} -24M0 -28L${sg * 10} -42M0 -28L${-sg * 6} -44`;
      return trf(L(d, ink(c.c1), 11) + L(d, c.c1, 6.5) + L(`M-1 -2L-1 -26`, shade(c.c1, .3), 2, { op: .5 }), `translate(${f1(x)} ${f1(y)}) rotate(${sg * 16})`) + trf(P('M-7 -2q-4 -8 1 -10q6 0 6 8q0 6 -7 2Z', '#4cd964', { w: 1.8 }) + C(5, -2, 3.2, '#ff3b47', { w: 1.6 }), `translate(${f1(x + sg * 10)} ${f1(y + 4)})`);
    };
    return { front: ant(-1) + ant(1) + limb(arc.d, c.c2, 5, { ow: 4 }) };
  } });
HAT({ id: 'snow-beanie', name: 'Snowflake beanie', group: 'Seasonal', season: 'christmas', colors: ['Knit', 'Snow'], def: { c1: '#2459d6', c2: '#f4f5f7' }, cut: 132,
  draw(c) {
    const flake = (x, y, r) => { let f = ''; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r; f += L(`M${x} ${y}L${f1(ex)} ${f1(ey)}`, c.c2, 2.4) + L(`M${f1(x + Math.cos(a) * r * .6 + Math.cos(a + 1) * r * .25)} ${f1(y + Math.sin(a) * r * .6 + Math.sin(a + 1) * r * .25)}L${f1(x + Math.cos(a) * r * .6)} ${f1(y + Math.sin(a) * r * .6)}L${f1(x + Math.cos(a) * r * .6 + Math.cos(a - 1) * r * .25)} ${f1(y + Math.sin(a) * r * .6 + Math.sin(a - 1) * r * .25)}`, c.c2, 2); } return f; };
    const motif = d => ha_clip(c, d, flake(200, 86, 14) + flake(150, 94, 8) + flake(250, 94, 8), 'mo');
    return { front: ha_pom(c, 200, 50, 17, c.c2, 'pm') + ha_beanie(c, { cut: 132, top: 60, w: 100, motif, cuff: c.c2, cuffH: 22 }) };
  } });
HAT({ id: 'pumpkin-hat', name: 'Pumpkin hat', group: 'Seasonal', season: 'halloween', colors: ['Pumpkin', 'Leaf'], def: { c1: '#ff7a2e', c2: '#1f9d55' }, cut: 128,
  draw(c) {
    const cut = 128, d = smooth([[100, cut], [94, 96], [120, 64], [160, 54], [200, 58], [240, 54], [280, 64], [306, 96], [300, cut], [200, cut + 12]], true, .95);
    let s = P('M194 60Q190 40 200 32Q210 34 206 60Z', '#5a3f2a', { w: 2.6 }) + P('M204 44Q224 26 244 36Q226 54 204 44Z', c.c2, { w: 2.4 }) + L('M208 42Q222 38 236 38', shade(c.c2, .3), 1.6);
    s += ha_S(c, d, c.c1, [94, 54, 212, cut - 42], 'pk', { dk: .34 });
    const rib = shade(c.c1, -.25);
    s += ha_clip(c, d, L(`M200 60Q194 96 200 ${cut + 10}`, rib, 3) + L(`M160 56Q138 92 150 ${cut + 8}`, rib, 3) + L(`M240 56Q262 92 250 ${cut + 8}`, rib, 3) + L(`M122 66Q104 96 116 ${cut + 4}`, rib, 2.6, { op: .7 }) + L(`M278 66Q296 96 284 ${cut + 4}`, rib, 2.6, { op: .7 }) + L('M168 70Q156 86 158 108', '#ffffff', 5, { op: .28 }), 'r');
    return { front: s };
  } });
HAT({ id: 'ghost-hood', name: 'Friendly ghost hood', group: 'Seasonal', season: 'halloween', colors: ['Hood', 'Cheeks'], def: { c1: '#b8e6ff', c2: '#ff8fc4' }, cut: 600,
  draw(c) {
    const { d, face } = ha_wrapPath(c);
    const hood = smooth([[200, 44], [270, 56], [316, 110], [326, 186], [318, 252], [328, 300], [344, 340], [300, 344], [270, 330], [240, 346], [200, 334], [160, 346], [130, 330], [100, 344], [56, 340], [72, 300], [82, 252], [74, 186], [84, 110], [130, 56]], true, .95) + face;
    let s = ha_S(c, hood, c.c1, [56, 44, 288, 302], 'gh', { rule: 'evenodd', dk: .3, hl: .35, hy: .1 });
    /* a friendly face on top of the hood */
    s += E(178, 78, 6, 8, '#24172b', { w: 0 }) + E(222, 78, 6, 8, '#24172b', { w: 0 }) + C(176, 75, 2, '#ffffff', { w: 0 }) + C(220, 75, 2, '#ffffff', { w: 0 }) + E(166, 92, 7, 4, c.c2, { w: 0, op: .7 }) + E(234, 92, 7, 4, c.c2, { w: 0, op: .7 }) + L('M192 92Q200 99 208 92', '#24172b', 2.6);
    s += `<path d="${face}" fill="none" stroke="${ink(c.c1)}" stroke-width="2.6"/>`;
    return { front: s };
  } });
