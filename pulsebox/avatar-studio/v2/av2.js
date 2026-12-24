/* ==========================================================================
   Avatar Studio, new style (test version): the hand-drawn look of the two
   leads on the home page banner, for everyone. Normal proportions, clean ink
   outlines, sleeves that grow out of the shoulders with no exposed joints.
   Everything is drawn in one 300 x 590 frame: head at the top, feet near the
   bottom. av2Svg(cfg, { view }) returns an <svg> string.
   Original art; not copied from any other avatar platform.
   ========================================================================== */
(function () {
  const INK = '#07080a';
  const f = n => Math.round(n * 10) / 10;
  const P = (d, fill, o = {}) => `<path d="${d}" fill="${fill}"${o.s !== 0 ? ` stroke="${o.s || INK}" stroke-width="${o.w || 2.4}" stroke-linejoin="round"` : ''}${o.op ? ` opacity="${o.op}"` : ''}/>`;
  const S = (d, col, w, o = {}) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="${o.cap || 'round'}" stroke-linejoin="round"${o.op ? ` opacity="${o.op}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
  const E = (x, y, rx, ry, fill, o = {}) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}"${o.s !== 0 ? ` stroke="${o.s || INK}" stroke-width="${o.w || 2}"` : ''}${o.op ? ` opacity="${o.op}"` : ''}/>`;
  const C = (x, y, r, fill, o = {}) => E(x, y, r, r, fill, o);
  /* lighten (k > 0, toward white) or darken (k < 0, toward black) a colour */
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, a = Math.abs(k); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (t - v) * a).toString(16).padStart(2, '0')).join(''); };
  const lum = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
  const at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
  const pt = q => `${f(q[0])} ${f(q[1])}`;
  const poly = pts => 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';
  const lobes = (pts, cx, cy, k) => { let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2, my = (y0 + y1) / 2, l = Math.hypot(mx - cx, my - cy) || 1, kk = Array.isArray(k) ? k[(i - 1) % k.length] : k; d += `Q${f(mx + (mx - cx) / l * kk)} ${f(my + (my - cy) / l * kk)} ${x1} ${y1}`; } return d; };
  const star = (x, y, r, fill = '#fff', st = '') => `<path d="M${f(x)} ${f(y - r)}L${f(x + r * .24)} ${f(y - r * .24)}L${f(x + r)} ${f(y)}L${f(x + r * .24)} ${f(y + r * .24)}L${f(x)} ${f(y + r)}L${f(x - r * .24)} ${f(y + r * .24)}L${f(x - r)} ${f(y)}L${f(x - r * .24)} ${f(y - r * .24)}Z" fill="${fill}"${st ? ` stroke="${st}" stroke-width=".9" stroke-linejoin="round"` : ''}/>`;
  const PB_MARK = (x, y, k) => `<g transform="translate(${f(x)} ${f(y)}) rotate(-6) scale(${k}) translate(-12 -12)"><rect width="24" height="24" rx="6" fill="#c6ff3d" stroke="#0a0c12" stroke-width="2.4"/><path d="M7 7h10v4h-4v2h4v4H7v-4h2v-2H7z" fill="#0a0c12"/></g>`;

  /* ---------------- catalog ---------------- */
  const SKIN = ['#fde7d6', '#f9dcc6', '#f6d2b5', '#f3caa5', '#eebf98', '#e8b48a', '#e3a97c', '#dca06f', '#d39466', '#c98a5c', '#bf7f52', '#b47449',
    '#a86a42', '#9c5f3a', '#905634', '#844d2e', '#784528', '#6c3d23', '#61361f', '#562f1b', '#4c2918', '#432415', '#3a1f12', '#321a10'];
  const HAIR_COLORS = ['#141010', '#2e1d14', '#4d2f20', '#5c4229', '#86643f', '#a9804f', '#d2b073', '#ecd8a8', '#9b3f22', '#c2602e', '#8c8f96', '#ededed', '#7b5cff', '#ff6fb1', '#29c9ff', '#2fd17a'];
  const EYE_COLORS = ['#3b2a1e', '#6b4a2e', '#8a6a2e', '#3d6e8f', '#5d8fb8', '#4f7a4a', '#7c8a92', '#1d1d1d'];
  const CLOTH = ['#1c1f26', '#f4f5f7', '#9aa1ad', '#c81e3a', '#ff6b3d', '#ffb020', '#f7e26b', '#2fd17a', '#2f7a4f', '#29c9ff', '#2a6df4', '#1f2f6b', '#7b5cff', '#ff8fc4', '#8a5a3c', '#e8dcc6'];
  const BUILDS = { slim: { name: 'Slim', sh: 56, wa: 40, aw: 25, hip: 42 }, average: { name: 'Average', sh: 61, wa: 44, aw: 28, hip: 45 }, athletic: { name: 'Athletic', sh: 66, wa: 45, aw: 30, hip: 46 }, broad: { name: 'Broad', sh: 72, wa: 54, aw: 34, hip: 54 } };
  const HEIGHTS = { short: { name: 'Short', dh: -22 }, average: { name: 'Average', dh: 0 }, tall: { name: 'Tall', dh: 20 } };

  /* ---------------- body geometry ---------------- */
  function geo(cfg) {
    const b = BUILDS[cfg.build] || BUILDS.average, girl = cfg.gender === 'girl', dh = (HEIGHTS[cfg.height] || HEIGHTS.average).dh;
    const sh = b.sh - (girl ? 7 : 0), wa = b.wa - (girl ? 6 : 0), hip = girl ? b.hip + 4 : b.hip, aw = b.aw - (girl ? 4 : 0);
    const ank = 516 + dh, foot = 548 + dh;
    return { girl, sh, wa, hip, aw, dh, ank, foot, SCx: 150 - sh, L: x => 150 - x, R: x => 150 + x };
  }
  function torsoPath(g, hem) {
    const { L, R } = g, wy = g.girl ? 284 : 296;
    return `M${L(23)} 173L${L(g.sh - 4)} 182Q${L(g.sh + 4)} 192 ${L(g.sh - 2)} 214L${L(g.wa)} ${wy}Q${L(g.wa - 1)} ${wy + 16} ${L(g.hip - 2)} ${hem}Q150 ${hem + 5} ${R(g.hip - 2)} ${hem}Q${R(g.wa - 1)} ${wy + 16} ${R(g.wa)} ${wy}L${R(g.sh - 2)} 214Q${R(g.sh + 4)} 192 ${R(g.sh - 4)} 182L${R(23)} 173Z`;
  }
  /* the legs (trousers outline): hips at y 316 down to the ankles */
  function legsPath(g, toY, wd = 0) {
    const { L, R } = g, hw = g.hip, a = g.ank, yy = toY || a;
    const lerp = (y0, y1, v0, v1, y) => v0 + (v1 - v0) * Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
    const outer = y => lerp(362, a, hw - 1, hw - 7 + wd, y), inner = y => lerp(372, a, 1, Math.max(2, 6 - wd * .4), y);
    return `M${L(hw)} 316L${R(hw)} 316L${R(hw - 1)} 362L${f(R(outer(yy)))} ${yy}L${f(R(inner(yy)))} ${yy}L151 372L149 372L${f(L(inner(yy)))} ${yy}L${f(L(outer(yy)))} ${yy}L${L(hw - 1)} 362Z`;
  }

  /* ---------------- arms ---------------- */
  /* an arm that grows out of the shoulder (no knob on top), rounds over the elbow and ends at the wrist; s = -1 viewer's left, 1 right */
  function armShape(g, s, el, wr, w) {
    const X = x => s < 0 ? x : 300 - x, O0 = [X(g.L(g.sh - 2)), 182], SC = [X(g.SCx), 210], I0 = [X(g.L(g.sh - 22)), 240];
    const nrm = (a2, b2) => { const dx = b2[0] - a2[0], dy = b2[1] - a2[1], l = Math.hypot(dx, dy) || 1; return [s * dy / l, -s * dx / l]; };
    const nu = nrm(SC, el), nv = nrm(el, wr), na = [(nu[0] + nv[0]) / 2, (nu[1] + nv[1]) / 2], la = Math.hypot(...na) || 1, nb = [na[0] / la, na[1] / la];
    const r = w / 2, ch = Math.max(.35, nb[0] * nu[0] + nb[1] * nu[1]);
    const Ea = [el[0] + nu[0] * r, el[1] + nu[1] * r], Eb = [el[0] + nv[0] * r, el[1] + nv[1] * r], Ek = [el[0] + nb[0] * r / ch, el[1] + nb[1] * r / ch];
    const Ei = [el[0] - nb[0] * Math.min(r / ch, r * 1.6), el[1] - nb[1] * Math.min(r / ch, r * 1.6)];
    const Wo = [wr[0] + nv[0] * r * .82, wr[1] + nv[1] * r * .82], Wi = [wr[0] - nv[0] * r * .82, wr[1] - nv[1] * r * .82];
    const Co = [SC[0] + nu[0] * (r + 9), SC[1] + nu[1] * (r + 9)], Ci = [SC[0] - nu[0] * r * .6 + (el[0] - SC[0]) * .35, SC[1] - nu[1] * r * .6 + (el[1] - SC[1]) * .35];
    const tt = .55, bz = (a2, b2, c2, t) => [(1 - t) * (1 - t) * a2[0] + 2 * (1 - t) * t * b2[0] + t * t * c2[0], (1 - t) * (1 - t) * a2[1] + 2 * (1 - t) * t * b2[1] + t * t * c2[1]];
    /* the inner line stops before the armpit, so no hook shows where the arm meets the body */
    const outer = `M${pt(O0)}Q${pt(Co)} ${pt(Ea)}Q${pt(Ek)} ${pt(Eb)}L${pt(Wo)}`, inner = `M${pt(Wi)}L${pt(Ei)}Q${pt(at(Ei, Ci, tt))} ${pt(bz(Ei, Ci, I0, tt))}`;
    return { fill: `${outer}L${pt(Wi)}L${pt(Ei)}Q${pt(Ci)} ${pt(I0)}Z`, outer, inner, O0, Co, Ea, Ei, Wo, Wi, nu, nb, nv, SC, el, wr };
  }
  function armSvg(g, s, el, wr, col, o = {}) {
    const a = armShape(g, s, el, wr, o.w || g.aw);
    let d = o.fill ? P(a.fill, o.fill, { s: o.fill, w: 1.4 }) : P(a.fill, col, { s: 0 });
    d += S(`M${pt([a.O0[0] - a.nu[0] * 8, a.O0[1] - a.nu[1] * 8 + 6])}Q${pt([a.Co[0] - a.nu[0] * 10, a.Co[1] - a.nu[1] * 10])} ${pt([a.Ea[0] - a.nu[0] * 8, a.Ea[1] - a.nu[1] * 8])}`, shade(col, .22), 4, { op: .34 });
    d += S(`M${pt([a.Ei[0] + a.nb[0] * 3, a.Ei[1] + a.nb[1] * 3])}l${f(a.nb[0] * 7 + (wr[0] - el[0]) * .06)} ${f(a.nb[1] * 7 + (wr[1] - el[1]) * .06)}`, shade(col, -.45), 1.6, { op: .6 });
    d += S(a.outer, INK, 2.6) + S(a.inner, INK, 2.6);
    return d;
  }
  /* a band across the forearm near the wrist (shirt cuff, rib cuff) */
  function cuffSvg(g, s, el, wr, col, o = {}) {
    const a = armShape(g, s, el, wr, o.w || g.aw), vx = wr[0] - el[0], vy = wr[1] - el[1], vl = Math.hypot(vx, vy) || 1, ux = vx / vl, uy = vy / vl, len = o.len || 8;
    const c1 = [a.Wo[0] - ux * len, a.Wo[1] - uy * len], c2 = [a.Wi[0] - ux * len, a.Wi[1] - uy * len], e1 = [a.Wo[0] + ux * 2, a.Wo[1] + uy * 2], e2 = [a.Wi[0] + ux * 2, a.Wi[1] + uy * 2];
    let d = P(`M${pt(c1)}L${pt(e1)}L${pt(e2)}L${pt(c2)}Z`, col, { w: 2 });
    if (o.rib) for (let i = 1; i < 4; i++) { const t = i / 4; d += S(`M${pt(at(c1, c2, t))}L${pt(at(e1, e2, t))}`, shade(col, -.25), 1, { op: .7 }); }
    return d;
  }

  /* ---------------- hands ---------------- */
  function handSvg(kind, p, a, s, skin) {
    const sd = shade(skin, -.16);
    const flip = s > 0 ? ' scale(1 -1)' : '';
    const g = inner => `<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(a)})${flip}">${inner}</g>`;
    if (kind === 'grip' || kind === 'fist') return g(P('M-4 -11C6 -13 15 -10 18 -4C20 2 18 9 12 12C4 14 -4 12 -6 6Z', skin) + S('M9 -8C12 -3 12 3 9 8', sd, 1.4, { op: .8 }) + P('M2 -12C8 -17 14 -16 16 -12C14 -9 8 -8 4 -8Z', skin, { w: 1.8 }));
    if (kind === 'open') return g(P('M-3 -10C8 -12 17 -9 24 -5C28 -3 28 1 24 2L16 3C20 5 21 9 17 10L6 10C0 11 -4 7 -4 2Z', skin) + S('M16 3L8 3M17 10L8 7', sd, 1.3, { op: .8 }) + P('M2 -10C6 -15 12 -16 15 -13C12 -10 8 -9 5 -8Z', skin, { w: 1.6 }));
    if (kind === 'wave') return g(P('M-3 -10C6 -12 12 -12 16 -12L28 -12C31 -12 31 -8 28 -8L18 -7L30 -6C33 -6 33 -2 30 -2L18 -1L29 1C32 2 31 6 28 6L17 5L25 8C28 9 27 13 24 12L8 10C0 11 -4 7 -4 2Z', skin) + P('M4 -10C6 -17 11 -20 15 -18C14 -14 11 -11 9 -9Z', skin, { w: 1.6 }));
    /* hanging hand: relaxed, fingers together, thumb forward */
    return g(P('M-3 -9C6 -11 14 -9 20 -6C25 -3 25 3 20 5C13 8 5 9 -1 8C-5 6 -5 -6 -3 -9Z', skin) + S('M12 -3L19 -2M11 2L18 3', sd, 1.2, { op: .7 }) + P('M2 -9C7 -14 13 -14 15 -11C12 -8 8 -7 5 -6Z', skin, { w: 1.6 }));
  }

  /* ---------------- poses (arm points for the viewer's left arm; the right arm is mirrored) ---------------- */
  const POSES = {
    relaxed: { name: 'Relaxed', L: 'hang', R: 'hang' },
    pocket: { name: 'Hand in pocket', L: 'pocket', R: 'hang' },
    pockets: { name: 'Hands in pockets', L: 'pocket', R: 'pocket' },
    hips: { name: 'Hands on hips', L: 'hip', R: 'hip' },
    wave: { name: 'Wave', L: 'hang', R: 'wave', head: 4 },
    tie: { name: 'Fixing the tie', L: 'tie', R: 'tie' },
    watch: { name: 'Checking the watch', L: 'pocket', R: 'watch', head: -8, watch: 'R' },
  };
  function armPose(g, kind) {
    const x = g.SCx;
    switch (kind) {
      case 'pocket': return { el: [x - 24, 270], wr: [g.L(g.hip - 16), 342], hand: 'hidden' };
      case 'hip': return { el: [x - 36, 262], wr: [g.L(g.wa - 2), 302], hand: 'fist' };
      case 'wave': return { el: [x - 40, 232], wr: [x - 44, 166], hand: 'wave' };
      case 'tie': return { el: [x - 34, 262], wr: [128, 206], hand: 'grip', gp: [131, 202] };
      case 'watch': return { el: [x - 30, 286], wr: [122, 252], hand: 'open', gp: [124, 252] };
      default: return { el: [x - 7, 272], wr: [x - 4, 338], hand: 'hang' };
    }
  }

  /* ---------------- tops ---------------- */
  /* each top: sleeve 'long' | 'short', hem y, the colour of the body and sleeves, and its details drawn over the torso */
  const TOPS = {
    tee: { name: 'T-shirt', sleeve: 'short', hem: 330, c1: '#29c9ff', draw: (t, g) => P(`M${g.L(20)} 174Q150 192 ${g.R(20)} 174`, 'none', { w: 0, s: 0 }) + S(`M${g.L(21)} 175Q150 194 ${g.R(21)} 175`, shade(t.c1, -.25), 5) + S(`M${g.L(21)} 175Q150 194 ${g.R(21)} 175`, INK, 2) + S(`M${g.L(g.wa - 6)} 312Q${g.L(g.wa - 10)} 300 ${g.L(g.wa - 4)} 290`, shade(t.c1, -.2), 1.6, { op: .7 }) },
    graphic: { name: 'Pulsebox tee', sleeve: 'short', hem: 330, c1: '#1c1f26', draw: (t, g) => S(`M${g.L(21)} 175Q150 194 ${g.R(21)} 175`, shade(t.c1, .18), 5) + S(`M${g.L(21)} 175Q150 194 ${g.R(21)} 175`, INK, 2) + PB_MARK(150, 250, 1.5) },
    hoodie: { name: 'Hoodie', sleeve: 'long', hem: 340, c1: '#7b5cff', rib: true,
      draw: (t, g) => { const d = shade(t.c1, -.22); return P(`M${g.L(30)} 172Q150 214 ${g.R(30)} 172Q${g.R(36)} 186 ${g.R(26)} 196Q150 222 ${g.L(26)} 196Q${g.L(36)} 186 ${g.L(30)} 172Z`, shade(t.c1, -.08), { w: 2.2 }) +
        S('M143 204L141 238M157 204L159 238', '#f4f5f7', 2.2) + C(141, 240, 2.2, '#f4f5f7', { w: 1 }) + C(159, 240, 2.2, '#f4f5f7', { w: 1 }) +
        P(`M${g.L(30)} 300L${g.R(30)} 300L${g.R(36)} 330L${g.L(36)} 330Z`, shade(t.c1, -.05), { w: 2 }) + S(`M${g.L(g.hip - 4)} 332L${g.R(g.hip - 4)} 332`, d, 6, { op: .8 }); } },
    denim: { name: 'Denim jacket', sleeve: 'long', hem: 326, c1: '#2a6df4', c2: '#f4f5f7', open: true,
      draw: (t, g) => { const d = shade(t.c1, -.25), st = shade(t.c1, .35); let o = P(`M${g.L(20)} 174L${g.R(20)} 174L${g.R(22)} 326L${g.L(22)} 326Z`, t.c2, { w: 2 });
        o += S(`M${g.L(20)} 176Q150 192 ${g.R(20)} 176`, shade(t.c2, -.15), 3);
        for (const s of [-1, 1]) { const X = x => f(150 + s * x); o += P(`M${X(19)} 173L${X(40)} 180L${X(30)} 204L${X(22)} 196Z`, t.c1, { w: 2 }) + P(`M${X(22)} 196L${X(30)} 204L${X(24)} 326L${X(16)} 326Z`, t.c1, { w: 2 });
          o += P(`M${X(30)} 226L${X(50)} 226L${X(50)} 240L${X(40)} 244L${X(30)} 240Z`, d, { w: 1.6 }) + S(`M${X(32)} 236L${X(48)} 236`, st, 1, { dash: '2 2' }) + C(150 + s * 40, 238, 1.8, '#c9a774', { w: .8 }); }
        o += S(`M${g.L(g.sh - 8)} 212L${g.L(g.wa + 2)} 292M${g.R(g.sh - 8)} 212L${g.R(g.wa + 2)} 292`, st, 1.1, { dash: '3 2', op: .8 }) + S(`M${g.L(g.hip - 2)} 316L${g.R(g.hip - 2)} 316`, st, 1.1, { dash: '3 2' });
        return o; } },
    varsity: { name: 'Varsity jacket', sleeve: 'long', hem: 330, c1: '#c81e3a', c2: '#f4f5f7', sleeveC: 'c2', rib: true,
      draw: (t, g) => { const rib = '#1c1f26'; let o = S(`M${g.L(22)} 175Q150 196 ${g.R(22)} 175`, rib, 7) + S(`M${g.L(22)} 179Q150 200 ${g.R(22)} 179`, t.c2, 1.4);
        o += S('M150 190L150 324', INK, 2) + [214, 244, 274, 304].map(y => C(155, y, 2.4, t.c2, { w: 1.2 })).join('');
        o += S(`M${g.L(g.hip - 2)} 324L${g.R(g.hip - 2)} 324`, rib, 8) + S(`M${g.L(g.hip - 2)} 322L${g.R(g.hip - 2)} 322`, t.c2, 1.4);
        o += `<text x="${f(g.L(26))}" y="238" font-family="Georgia,serif" font-weight="700" font-size="28" fill="${t.c2}" stroke="${INK}" stroke-width="1.4" text-anchor="middle">P</text>`;
        return o; } },
    puffer: { name: 'Puffer jacket', sleeve: 'long', hem: 334, c1: '#e8dcc6', puffy: true,
      draw: (t, g) => { const d = shade(t.c1, -.18); let o = '';
        for (let y = 210; y < 330; y += 22) o += S(`M${g.L(g.sh - 6)} ${y}Q150 ${y + 6} ${g.R(g.sh - 6)} ${y}`, d, 1.8, { op: .85 });
        o += P(`M${g.L(26)} 170Q150 160 ${g.R(26)} 170L${g.R(28)} 190Q150 198 ${g.L(28)} 190Z`, shade(t.c1, -.05), { w: 2.2 }) + S('M150 178L150 332', INK, 2.2) + S('M150 180L150 330', '#9aa1ad', 1, { op: .8 });
        return o; } },
    suit: { name: 'Suit', sleeve: 'long', hem: 334, c1: '#2a2e37', c2: '#8a1d2e', shirt: '#f4f5f7', cuff: 'shirt',
      draw: (t, g, cfg) => suitDetails(t, g, false) },
    'suit-black': { name: 'All-black suit (only yours)', sleeve: 'long', hem: 334, c1: '#1c1f26', c2: '#0c0d10', shirt: '#2a2e37', cuff: 'shirt', locked: true,
      draw: (t, g, cfg) => suitDetails(t, g, true, cfg) },
  };
  function suitDetails(t, g, mark, cfg) {
    const SH = t.shirt, lap = shade(t.c1, .06);
    let o = P('M131 175L150 246L169 175Z', SH, { w: 2 });
    o += P('M133 172L150 190L141 200L130 180Z', shade(SH, -.06), { w: 1.8 }) + P('M167 172L150 190L159 200L170 180Z', shade(SH, -.06), { w: 1.8 });
    o += P('M144 186L156 186L154 198L146 198Z', t.c2, { w: 1.8 }) + P('M146 198L154 198L159 238L150 250L141 238Z', t.c2, { w: 1.8 }) + S('M151 204L154 236', shade(t.c2, .3), 1.4, { op: .9 });
    for (const s of [-1, 1]) {
      const X = x => f(150 + s * (x - 150));
      o += P(`M${X(130)} 175L${X(150)} 252L${X(141)} 256L${X(116)} 214L${X(127)} 206L${X(113)} 197L${X(124)} 180Z`, lap, { w: 2 }) + S(`M${X(132)} 180L${X(149)} 246`, shade(t.c1, .3), 1.3, { op: .8 });
    }
    o += S('M150 252L148 334', INK, 2) + E(153, 266, 3.2, 3.2, shade(t.c1, .1), { w: 1.4 }) + E(153, 294, 3.2, 3.2, shade(t.c1, .1), { w: 1.4 });
    o += S(`M${g.L(g.wa - 6)} 302L${g.L(18)} 304M${g.R(18)} 304L${g.R(g.wa - 6)} 302`, INK, 2.2);
    if (mark) o += cfg && cfg.pose === 'tie' ? PB_MARK(186, 254, .78) : PB_MARK(184, 214, .78);   /* lower when both arms are up at the tie */
    return o;
  }

  /* ---------------- bottoms ---------------- */
  const BOTTOMS = {
    jeans: { name: 'Jeans', c1: '#2a6df4', draw: (b, g) => { const st = shade(b.c1, .4), d = shade(b.c1, -.3); return S(`M${g.L(g.hip - 4)} 330Q${g.L(24)} 336 ${g.L(18)} 322M${g.R(g.hip - 4)} 330Q${g.R(24)} 336 ${g.R(18)} 322`, st, 1.2, { dash: '3 2' }) +
      S(`M150 318L150 360`, d, 1.6) + S(`M${g.L(g.hip / 2 + 2)} 400L${g.L(g.hip / 2 + 3)} ${g.ank - 6}M${g.R(g.hip / 2 + 2)} 400L${g.R(g.hip / 2 + 3)} ${g.ank - 6}`, d, 1, { op: .4 }) +
      S(`M${g.L(g.hip - 7)} ${g.ank - 8}L${g.L(6)} ${g.ank - 8}M${g.R(g.hip - 7)} ${g.ank - 8}L${g.R(6)} ${g.ank - 8}`, d, 2, { op: .7 }); } },
    trousers: { name: 'Trousers', c1: '#1c1f26', draw: (b, g) => S(`M${g.L(g.hip / 2 + 2)} 380L${g.L(g.hip / 2 + 3)} ${g.ank - 4}M${g.R(g.hip / 2 + 2)} 380L${g.R(g.hip / 2 + 3)} ${g.ank - 4}`, shade(b.c1, .25), 1.6, { op: .8 }) + S('M151 372L150 330', '#000', 1.4, { op: .6 }) },
    sweats: { name: 'Sweatpants', c1: '#9aa1ad', draw: (b, g) => { const d = shade(b.c1, -.22); return S(`M${g.L(g.hip - 1)} 322L${g.R(g.hip - 1)} 322`, d, 6, { op: .7 }) + S('M146 324L144 352M154 324L156 352', '#f4f5f7', 2) +
      S(`M${g.L(g.hip - 7)} ${g.ank - 7}L${g.L(6)} ${g.ank - 7}M${g.R(g.hip - 7)} ${g.ank - 7}L${g.R(6)} ${g.ank - 7}`, d, 7, { op: .7 }) + S(`M${g.L(g.hip - 8)} 400Q${g.L(g.hip / 2)} 410 ${g.L(10)} 396M${g.R(g.hip - 8)} 400Q${g.R(g.hip / 2)} 410 ${g.R(10)} 396`, d, 1.3, { op: .6 }); } },
    shorts: { name: 'Shorts', c1: '#2f7a4f', to: 420, draw: (b, g) => S(`M150 318L150 372`, shade(b.c1, -.3), 1.4) + S(`M${g.L(g.hip)} 412L${g.L(8)} 412M${g.R(g.hip)} 412L${g.R(8)} 412`, shade(b.c1, -.25), 2, { op: .7 }) },
    skirt: { name: 'Skirt', c1: '#ff8fc4', skirt: true, draw: (b, g) => S(`M150 320L148 404M${g.L(20)} 322L${g.L(28)} 404M${g.R(20)} 322L${g.R(28)} 404`, shade(b.c1, -.18), 1.6, { op: .7 }) },
  };
  /* ---------------- shoes ---------------- */
  const SHOES = {
    sneakers: { name: 'Sneakers', c1: '#f4f5f7', c2: '#ff6b3d' },
    hitops: { name: 'High-tops', c1: '#c81e3a', c2: '#f4f5f7', high: true },
    dress: { name: 'Dress shoes', c1: '#0b0c0f', dress: true },
    boots: { name: 'Boots', c1: '#6b4a2e', high: true, boot: true },
  };
  function shoesSvg(cfg, g) {
    const sh = SHOES[cfg.shoes.id] || SHOES.sneakers, c1 = cfg.shoes.c1 || sh.c1, c2 = cfg.shoes.c2 || sh.c2 || '#f4f5f7';
    let o = '';
    if (sh.draw) { for (const s of [-1, 1]) o += sh.draw({ x: 150 + s * (g.hip / 2 + 3), ank: g.ank, yb: g.foot, s, c1, c2, skin: cfg.skin, g }); return o; }
    for (const s of [-1, 1]) {
      const x = 150 + s * (g.hip / 2 + 3), y0 = g.ank - (sh.high ? 16 : 4), yb = g.foot;
      if (sh.dress) {
        o += P(`M${x - 17} ${y0}L${x + 17} ${y0}L${x + 18} ${yb - 18}C${x + 22} ${yb - 8} ${x + 20} ${yb} ${x + 8} ${yb}L${x - 8} ${yb}C${x - 20} ${yb} ${x - 22} ${yb - 8} ${x - 18} ${yb - 18}Z`, c1);
        o += S(`M${x - 16} ${yb - 5}L${x + 16} ${yb - 5}`, '#000', 2.4) + E(x - 4, yb - 21, 7, 3, shade(c1, .45), { s: 0, op: .6 });
      } else {
        o += P(`M${x - 17} ${y0}L${x + 17} ${y0}L${x + 19} ${yb - 14}C${x + 24} ${yb - 8} ${x + 22} ${yb - 2} ${x + 12} ${yb - 2}L${x - 12} ${yb - 2}C${x - 22} ${yb - 2} ${x - 24} ${yb - 8} ${x - 19} ${yb - 14}Z`, c1);
        o += P(`M${x - 22} ${yb - 9}L${x + 22} ${yb - 9}C${x + 24} ${yb - 4} ${x + 22} ${yb + 1} ${x + 14} ${yb + 1}L${x - 14} ${yb + 1}C${x - 22} ${yb + 1} ${x - 24} ${yb - 4} ${x - 22} ${yb - 9}Z`, sh.boot ? shade(c1, -.45) : '#f4f5f7', { w: 2 });
        if (!sh.boot) o += S(`M${x - 18} ${yb - 12}Q${x} ${yb - 18} ${x + 18} ${yb - 12}`, c2, 2.6) + S(`M${x - 6} ${y0 + 4}L${x + 6} ${y0 + 4}M${x - 6} ${y0 + 9}L${x + 6} ${y0 + 9}`, shade(c1, -.3), 1.6);
        else o += S(`M${x - 17} ${y0 + 6}L${x + 17} ${y0 + 6}`, shade(c1, -.3), 2);
      }
    }
    return o;
  }

  /* ---------------- head, face, hair ---------------- */
  const SHAPES = { oval: 'Oval', angular: 'Angular', round: 'Round', heart: 'Heart' };
  function headPath(shape) {
    switch (shape) {
      case 'angular': return 'M150 50C177 50 191 70 190 98C189 116 186 128 180 137L166 149C160 153 155 154 150 154C145 154 140 153 134 149L120 137C114 128 111 116 110 98C109 70 123 50 150 50Z';
      case 'round': return 'M150 50C178 50 192 72 191 100C190 122 184 136 174 145C166 151 158 154 150 154C142 154 134 151 126 145C116 136 110 122 109 100C108 72 122 50 150 50Z';
      case 'heart': return 'M150 50C178 50 192 70 190 96C188 116 180 132 170 142C163 149 157 153 150 153C143 153 137 149 130 142C120 132 112 116 110 96C108 70 122 50 150 50Z';
      default: return 'M150 50C177 50 191 70 190 98C189 118 185 130 177 139C168 148 160 153 150 153C140 153 132 148 123 139C115 130 111 118 110 98C109 70 123 50 150 50Z';
    }
  }
  const EYES = { almond: 'Almond', round: 'Round', narrow: 'Narrow', sleepy: 'Relaxed' };
  const BROWS = { straight: 'Straight', arched: 'Arched', thick: 'Thick', soft: 'Soft' };
  const MOUTHS = { smile: 'Smile', smirk: 'Smirk (teeth)', grin: 'Big grin', neutral: 'Calm', pout: 'Pout' };
  const GLASSES = { none: 'None', shades: 'Blacked-out shades', aviator: 'Aviators', round: 'Round glasses' };
  function eyesSvg(cfg, skin, girl) {
    const st = cfg.face.eyes, ec = cfg.face.eyeColor, sd = shade(skin, -.3);
    let o = '';
    for (const s of [-1, 1]) {
      const x = 150 + s * (cfg.face.eyeDX || 18), y = 99, w = st === 'narrow' ? 9 : st === 'round' ? 8 : 9.5, hgt = st === 'narrow' ? 4.2 : st === 'round' ? 7 : st === 'sleepy' ? 4.8 : 5.6;
      /* eye size and tilt (the outer corner up or down) */
      const ek = cfg.face.eyeScale || 1, et = cfg.face.eyeTilt || 0; let e = '';
      const sc = `M${x - w} ${y}Q${x} ${y - hgt * 1.25} ${x + w} ${y}Q${x} ${y + hgt * .95} ${x - w} ${y}Z`;
      e += P(sc, '#fbfbf8', { s: 0 });
      e += `<clipPath id="ec${s < 0 ? 'l' : 'r'}${cfg._uid}"><path d="${sc}"/></clipPath><g clip-path="url(#ec${s < 0 ? 'l' : 'r'}${cfg._uid})">` + C(x + s * .5, y - .3, 5, ec, { s: 0 }) + C(x + s * .5, y - .3, 2.4, '#0a0a0a', { s: 0 }) + C(x + s * .5 - 1.6, y - 2, 1.4, '#fff', { s: 0 }) +
        (st === 'sleepy' ? P(`M${x - w - 1} ${y - 8}L${x + w + 1} ${y - 8}L${x + w + 1} ${y - 1.4}Q${x} ${y - 3} ${x - w - 1} ${y - 1.4}Z`, skin, { s: 0 }) : '') + '</g>';
      e += S(`M${x - w - .5} ${y + .3}Q${x} ${y - hgt * 1.3 - (st === 'sleepy' ? -3.2 : 0)} ${x + w + .5} ${y + .3}`, INK, 2.2);
      e += S(`M${x - w + 2} ${y + hgt * .7}Q${x} ${y + hgt * 1.05} ${x + w - 2} ${y + hgt * .7}`, sd, 1, { op: .6 });
      if (girl) e += S(`M${x + s * (w - .5)} ${y - 1}l${s * 3} -2.4M${x + s * (w - 3.5)} ${y - hgt * .85}l${s * 2} -2.4`, INK, 1.3);
      o += ek !== 1 || et ? `<g transform="rotate(${f(-s * et)} ${f(x)} ${y}) translate(${f(x)} ${y}) scale(${ek}) translate(${f(-x)} ${-y})">${e}</g>` : e;
    }
    return o;
  }
  function browsSvg(cfg, y0) {
    const st = cfg.face.brows, col = cfg.face.browColor || shade(cfg.hair.c1 || '#3a281d', -.25);
    if (st === 'arched') return S(`M121 ${y0 + 3}Q132 ${y0 - 5} 144 ${y0 - 1}M156 ${y0 - 1}Q168 ${y0 - 5} 179 ${y0 + 3}`, col, 3.4);
    if (st === 'thick') return S(`M121 ${y0 + 1}L144 ${y0 - 1}M156 ${y0 - 1}L179 ${y0 + 1}`, col, 5.4);
    if (st === 'soft') return S(`M122 ${y0 + 2}Q133 ${y0 - 2} 143 ${y0}M157 ${y0}Q167 ${y0 - 2} 178 ${y0 + 2}`, col, 2.6);
    return S(`M120 ${y0 + 2}L144 ${y0}M156 ${y0}L180 ${y0 + 2}`, col, 4.2);
  }
  function mouthSvg(cfg, skin) {
    const st = cfg.face.mouth, lip = shade(skin, -.28), sd = shade(skin, -.16), dk = shade(skin, -.5);
    if (st === 'smirk') {
      let o = P('M137 131Q150 134 164 126Q162 137 151 140Q141 140 137 131Z', '#fbfbf7', { s: dk, w: 2.2 });
      o += S('M144 133.4L144.3 135.6M150 133.8L150.2 136.2M156 132.4L156.2 134.8', '#d5dae0', .9, { op: .9 }) + S('M142 143Q151 145 158 141', sd, 1.6, { op: .8 });
      if (cfg.face.sparkle) o += `<circle cx="145" cy="134" r="2.6" fill="#bfe6ff" opacity=".5"/>` + star(145, 134, 3.6, '#fff', '#7cc4ff') + star(140.5, 130, 1.8, '#fff', '#7cc4ff');
      return o;
    }
    if (st === 'grin') {
      let o = P('M135 129Q150 132 165 129Q163 144 150 146Q137 144 135 129Z', '#5a2620', { s: dk, w: 2.2 });
      o += P('M137 130Q150 133 163 130L162 135Q150 137 138 135Z', '#fbfbf7', { s: 0 }) + E(150, 141.5, 6, 2.6, '#d4686a', { s: 0 });
      if (cfg.face.sparkle) o += star(142, 132, 3.4, '#fff', '#7cc4ff');
      return o;
    }
    if (st === 'pout') {
      const y = 136, x = 151, L1 = shade(skin, -.2), LD = shade(skin, -.45);
      return P(`M${x - 7} ${y}Q${x - 4.5} ${y - 3.4} ${x - 1.6} ${y - 3}Q${x} ${y - 2} ${x + 1.6} ${y - 3}Q${x + 4.5} ${y - 3.4} ${x + 7} ${y}Q${x} ${y + .8} ${x - 7} ${y}Z`, shade(L1, -.06), { s: LD, w: 1.2 }) +
        P(`M${x - 6.5} ${y + .3}Q${x} ${y + 1.2} ${x + 6.5} ${y + .3}Q${x + 5.5} ${y + 5.2} ${x} ${y + 5.6}Q${x - 5.5} ${y + 5.2} ${x - 6.5} ${y + .3}Z`, L1, { s: LD, w: 1.2 }) + S(`M${x - 7} ${y}Q${x} ${y + 1.4} ${x + 7} ${y}`, shade(LD, -.2), 1.4);
    }
    if (st === 'neutral') return S('M141 135Q150 137 159 135', dk, 2.2) + S('M145 140Q150 141 155 140', sd, 1.4, { op: .7 });
    return S('M139 133Q151 140 162 132', dk, 2.4) + S('M144 140Q151 142 157 139', sd, 1.6, { op: .8 });
  }
  function glassesSvg(cfg) {
    const st = cfg.face.glasses, gy = 89;
    if (st === 'shades') {
      let o = S(`M112 ${gy + 6}L117 ${gy + 3}M188 ${gy + 6}L183 ${gy + 3}`, '#121418', 3.2);
      for (const x of [116, 154]) o += `<rect x="${x}" y="${gy}" width="30" height="18" rx="3.5" fill="#0b0c0f" stroke="#121418" stroke-width="3.4"/>` + S(`M${x + 6} ${gy + 13}L${x + 15} ${gy + 4}M${x + 13} ${gy + 14}L${x + 19} ${gy + 8}`, '#ffffff', 1.6, { op: .45 });
      return o + S(`M146 ${gy + 6}Q150 ${gy + 3} 154 ${gy + 6}`, '#121418', 3);
    }
    if (st === 'aviator') {
      let o = S(`M112 ${gy + 6}L118 ${gy + 3}M188 ${gy + 6}L182 ${gy + 3}`, '#b88a2a', 2.2) + S(`M144 ${gy + 3}Q150 ${gy} 156 ${gy + 3}`, '#b88a2a', 2.2);
      for (const s of [-1, 1]) { const x = 150 + s * 18; o += P(`M${x - 14} ${gy + 2}Q${x} ${gy - 1} ${x + 14} ${gy + 2}Q${x + 13} ${gy + 20} ${x} ${gy + 20}Q${x - 13} ${gy + 20} ${x - 14} ${gy + 2}Z`, '#3d6e8f', { s: '#b88a2a', w: 2.2 }) + S(`M${x - 7} ${gy + 14}L${x + 1} ${gy + 6}`, '#fff', 1.6, { op: .5 }); }
      return o;
    }
    if (st === 'round') {
      let o = S(`M112 ${gy + 8}L120 ${gy + 7}M188 ${gy + 8}L180 ${gy + 7}`, '#2a2e37', 2) + S(`M145 ${gy + 8}Q150 ${gy + 5} 155 ${gy + 8}`, '#2a2e37', 2);
      for (const s of [-1, 1]) o += C(150 + s * 18, gy + 10, 12, '#ffffff', { s: '#2a2e37', w: 2.4, op: 1 }).replace('fill="#ffffff"', 'fill="#ffffff" fill-opacity=".14"');
      return o;
    }
    return '';
  }
  /* hairstyles live in av2-hair.js (it fills this object); hairBack/hairFront draw the chosen one */
  const HAIRS = {};
  /* hats live in av2-hats.js (it fills this object) */
  const HATS = {};
  /* accessories and face details live in av2-acc.js */
  const ACC = {}, DETAILS = {}, BGS = {}, FRAMES = {};
  const SLOTS = ['eyes', 'face', 'ear', 'neck', 'wrist', 'back', 'pet', 'float'];
  /* the accessories an avatar wears; older test configs used face.glasses, watch and neck */
  function accOf(cfg) {
    const a = Object.assign({}, cfg.acc || {});
    if (!cfg.acc) { const gl = { shades: 'shades-black', aviator: 'sun-aviator', round: 'glasses-round' }[cfg.face.glasses]; if (gl) a.eyes = { id: gl };
      const w = { iced: 'watch-iced', gold: 'watch-gold', black: 'watch-black' }[cfg.watch && cfg.watch.id]; if (w) a.wrist = { id: w, side: cfg.watch.side };
      const n = { chain: 'chain', silver: 'silver-chain' }[cfg.neck]; if (n) a.neck = { id: n }; }
    const out = {}; for (const k of SLOTS) { const it = a[k] && a[k].id && ACC[a[k].id]; if (it) out[k] = { it, k: { c1: a[k].c1 || it.c1, c2: a[k].c2 || it.c2, side: a[k].side || 'R' } }; }
    return out;
  }
  function hairBack(cfg) { const H = HAIRS[cfg.hair.id]; return H && H.back ? H.back(cfg) : ''; }
  function hairFront(cfg) { const H = HAIRS[cfg.hair.id] || HAIRS['textured-crop']; return H && H.front ? H.front(cfg) : ''; }
  /* beards, in the hair colour (or their own) */
  const BEARDS = { none: 'None', stubble: 'Stubble', sideburns: 'Sideburns', chinstrap: 'Chin strap', goatee: 'Goatee', short: 'Short beard', boxed: 'Boxed beard', full: 'Full beard' };
  function beardSvg(cfg) {
    const id = cfg.face.beard || (cfg.face.stubble ? 'stubble' : 'none'); if (id === 'none') return '';
    const c = cfg.face.beardColor || cfg.hair.c1 || '#2e1d14', dk = shade(c, -.3), hl = shade(c, lum(c) > .5 ? -.15 : .28), uid = cfg._uid + 'b';
    const must = P('M136 129Q143 123 150 126Q157 123 164 129Q158 132 150 130Q142 132 136 129Z', c, { w: 1.6 });
    const tex = d => { let t = ''; for (let i = 0; i < 40; i++) t += S(`M${f(116 + (i * 37) % 68)} ${f(112 + (i * 23) % 50)}l1 3`, hl, 1, { op: .45 }); return `<clipPath id="${uid}"><path d="${d}"/></clipPath><g clip-path="url(#${uid})">${t}</g>`; };
    if (id === 'stubble') return P('M114 108Q118 140 140 151Q150 155 160 151Q182 140 186 108Q180 132 162 139Q150 143 138 139Q120 132 114 108Z', c, { s: 0, op: .26 }) + P('M137 129Q150 124 163 129Q150 131 137 129Z', c, { s: 0, op: .3 });
    if (id === 'sideburns') return P('M112 92L120 92L121 128Q117 126 114 118Z', c, { w: 1.6 }) + P('M188 92L180 92L179 128Q183 126 186 118Z', c, { w: 1.6 });
    if (id === 'chinstrap') return S('M115 96Q116 130 132 146Q150 158 168 146Q184 130 185 96', INK, 8) + S('M115 96Q116 130 132 146Q150 158 168 146Q184 130 185 96', c, 5.4);
    if (id === 'goatee') return must + P('M141 144Q150 141 159 144Q160 154 150 157Q140 154 141 144Z', c, { w: 1.6 }) + S('M146 147L146 152M154 147L154 152', hl, 1, { op: .6 });
    const d = id === 'full' ? 'M112 96Q110 128 122 152Q136 172 150 174Q164 172 178 152Q190 128 188 96L182 96Q182 116 174 128Q162 136 150 134Q138 136 126 128Q118 116 118 96Z'
      : id === 'boxed' ? 'M113 96Q112 130 124 150L134 160L166 160L176 150Q188 130 187 96L181 96Q181 116 172 128Q160 135 150 133Q140 135 128 128Q119 116 119 96Z'
      : 'M114 100Q114 130 128 148Q140 158 150 158Q160 158 172 148Q186 130 186 100L180 100Q180 118 172 128Q160 134 150 133Q140 134 128 128Q120 118 120 100Z';
    return P(d, c, { w: 2 }) + tex(d) + must + P('M141 136Q150 133 159 136Q156 141 150 141Q144 141 141 136Z', shade(cfg.skin, -.25), { s: 0, op: .9 });
  }

  /* ---------------- accessories ---------------- */
  const WATCHES = { none: 'None', iced: 'Iced out', gold: 'Gold', black: 'Black sport' };
  /* wrist items are drawn with x running down the arm to the hand and y across it. hw is half the wrist's width there, so a
     strap always goes from edge to edge, curving round the arm and tucking in at both sides */
  const onWrist = (p, a, inner) => `<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(a)})">${inner}</g>`;
  const strapPath = (hw, b, x = 0) => { const h = hw + 1.1, c = 3.2; return `M${f(x - b)} ${f(-h + .8)}Q${f(x - b + c)} 0 ${f(x - b)} ${f(h - .8)}Q${f(x)} ${f(h + 1.2)} ${f(x + b)} ${f(h - .8)}Q${f(x + b + c)} 0 ${f(x + b)} ${f(-h + .8)}Q${f(x)} ${f(-h - 1.2)} ${f(x - b)} ${f(-h + .8)}Z`; };
  /* a strap with darker ends, where it turns away round the wrist */
  const strap = (hw, b, col, x = 0, rim = INK) => { const h = hw + .4; return P(strapPath(hw, b, x), col, { s: rim, w: 1.5 }) + [-1, 1].map(q => S(`M${f(x - b + 1.6)} ${f(q * (h - 1.6))}L${f(x + b - .8)} ${f(q * (h - 1.6))}`, shade(col, -.4), 2.4, { op: .45, cap: 'butt' })).join(''); };
  /* the links of a metal bracelet, following the strap's curve */
  const links = (hw, b, col) => { let o = ''; for (let y = -hw + 2.4; y < hw - 1; y += 2.9) { const x = 1.6 * (1 - (y / hw) * (y / hw)); o += S(`M${f(x - b + .9)} ${f(y)}L${f(x + b - .9)} ${f(y)}`, col, .9); } return o; };
  /* the case sits on top, no wider than the wrist */
  const dial = (hw, rim, edge, face, hands) => { const r = Math.min(8.6, hw * .8); return `<rect x="${f(r - .6)}" y="-1.5" width="2.8" height="3" rx="1" transform="rotate(-90)" fill="${rim}" stroke="${edge}" stroke-width=".8"/>` + C(1.6, 0, r, rim, { s: edge, w: 1.5 }) + C(1.6, 0, r * .68, face, { s: edge, w: .8 }) + `<g transform="translate(1.6 0) rotate(-90)">${S(`M0 0L0 ${f(-r * .46)}M0 0L${f(r * .34)} ${f(r * .16)}`, hands, 1.1)}</g>` + S(`M${f(1.6 - r * .4)} ${f(r * .36)}Q${f(1.6 - r * .52)} 0 ${f(1.6 - r * .3)} ${f(-r * .4)}`, '#fff', 1, { op: .6 }); };
  function watchSvg(kind, p, a, hw) {
    if (kind === 'iced') {
      const r = Math.min(8.8, hw * .82), R = (x, y, q) => `<circle cx="${f(x)}" cy="${f(y)}" r="${q}" fill="#fff" stroke="#8fb4d8" stroke-width=".5"/>`; let d = strap(hw, 5, '#dbe7f4', 0, '#56677c');
      for (let y = -hw + 2; y <= hw - 1.6; y += 3) { const x = 1.6 * (1 - (y / hw) * (y / hw)); d += R(x - 2.3, y, 1.25) + R(x + 2.3, y, 1.25); }
      d += C(1.6, 0, r, '#e6eef8', { s: '#56677c', w: 1.5 }); for (let i = 0; i < 14; i++) { const t = i * Math.PI / 7; d += R(1.6 + Math.cos(t) * r * .82, Math.sin(t) * r * .82, 1.2); }
      d += C(1.6, 0, r * .6, '#bfe0ff', { s: '#5d7088', w: .9 }) + `<g transform="translate(1.6 0) rotate(-90)">${S(`M0 0L0 ${f(-r * .42)}M0 0L${f(r * .3)} ${f(r * .14)}`, '#25303d', 1.1)}</g>`;
      return onWrist(p, a, d) + star(p[0] + 10, p[1] - 9, 5) + star(p[0] - 10, p[1] + 8, 3.2);
    }
    return onWrist(p, a, kind === 'gold' ? strap(hw, 4.4, '#d9a93a', 0, '#5f4510') + links(hw, 4.4, '#8a6a1e') + dial(hw, '#e7bd52', '#5f4510', '#f7efd2', '#3a2a10') : strap(hw, 4.6, '#1c1f26') + dial(hw, '#3a404c', INK, '#14171d', '#9be6ff'));
  }
  const NECKS = { none: 'None', chain: 'Gold chain', silver: 'Silver chain' };

  /* ---------------- the whole avatar ---------------- */
  let UID = 0;
  function defaultConfig() {
    return { gender: 'boy', skin: SKIN[6], build: 'athletic', height: 'average', pose: 'relaxed',
      face: { shape: 'oval', eyes: 'almond', eyeColor: EYE_COLORS[1], brows: 'straight', mouth: 'smile', glasses: 'none', sparkle: false, freckles: false, beard: 'none' },
      hair: { id: 'textured-crop', c1: '#86643f', c2: '#ead7a6' }, top: { id: 'tee', c1: TOPS.tee.c1 }, bottom: { id: 'jeans', c1: BOTTOMS.jeans.c1 }, shoes: { id: 'sneakers' },
      watch: { id: 'none', side: 'R' }, neck: 'none', hat: { id: 'none' } };
  }
  function av2Svg(cfg0, o = {}) {
    const cfg = Object.assign({}, cfg0, { _uid: 'v' + (++UID).toString(36) }), uid = cfg._uid, g = geo(cfg), skin = cfg.skin, sd = shade(skin, -.16), sl = shade(skin, .14);
    const top = TOPS[cfg.top.id] || TOPS.tee, tc = { c1: cfg.top.c1 || top.c1, c2: cfg.top.c2 || top.c2 || '#f4f5f7', shirt: top.shirt };
    const bot = BOTTOMS[cfg.bottom.id] || BOTTOMS.jeans, bc = { c1: cfg.bottom.c1 || bot.c1, c2: cfg.bottom.c2 || bot.c2 || '#f4f5f7' };
    const pose = POSES[cfg.pose] || POSES.relaxed, AC = accOf(cfg);
    const backAcc = AC.back ? AC.back.it.draw(AC.back.k) : null, neckAcc = AC.neck ? AC.neck.it.draw(AC.neck.k) : null;
    const defs = `<defs><radialGradient id="${uid}f" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="${sl}"/><stop offset=".6" stop-color="${skin}"/><stop offset="1" stop-color="${sd}"/></radialGradient>` +
      [['j', tc.c1], ['a', top.sleeveC === 'c2' ? tc.c2 : top.sleeveC || tc.c1]].map(([k, c]) => `<linearGradient id="${uid}${k}" gradientUnits="userSpaceOnUse" x1="${150 - g.sh}" y1="0" x2="${150 + g.sh}" y2="0"><stop offset="0" stop-color="${shade(c, .12)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, -.22)}"/></linearGradient>`).join('') +   /* one shading across the body and both sleeves, so they meet without a seam */
      `<linearGradient id="${uid}t" gradientUnits="userSpaceOnUse" x1="${150 - g.hip}" y1="0" x2="${150 + g.hip}" y2="0"><stop offset="0" stop-color="${shade(bc.c1, .1)}"/><stop offset=".5" stop-color="${bc.c1}"/><stop offset="1" stop-color="${shade(bc.c1, -.22)}"/></linearGradient></defs>`;
    const HT = `translate(150 158) scale(1.12) translate(-150 -150)`, hrot = pose.head ? `rotate(${pose.head} 150 160) ` : '';
    let out = `<ellipse cx="150" cy="${g.foot}" rx="72" ry="9" fill="#05060a" opacity=".3"/>`;
    /* hair that hangs behind the body */
    const hat = cfg.hat && HATS[cfg.hat.id], hk = hat ? { c1: cfg.hat.c1 || hat.c1, c2: cfg.hat.c2 || hat.c2, uid } : null;
    /* hair under a hat: hidden above the hat's line, and rounded in where it comes out from under the brim */
    const hcut = s0 => hat && hat.cut != null && s0 ? `<clipPath id="${uid}hcut"><path d="M108 ${hat.cut}L192 ${hat.cut}Q203 ${hat.cut + 5} 208 ${hat.cut + 24}L500 900L-200 900L92 ${hat.cut + 24}Q97 ${hat.cut + 5} 108 ${hat.cut}Z"/></clipPath><g clip-path="url(#${uid}hcut)">${s0}</g>` : s0;
    out += `<g transform="${hrot}${HT}">${hat && hat.back ? hat.back(hk) : ''}${hcut(hairBack(cfg))}</g>`;
    if (backAcc) out += backAcc.back;
    /* legs: skin first (shows under shorts and skirts), then the bottoms, then shoes */
    out += P(legsPath(g), bot.leggings ? bc.c2 : skin) + (bot.leggings ? '' : S(`M${g.L(g.hip / 2)} 440Q${g.L(g.hip / 2 - 4)} 446 ${g.L(g.hip / 2 - 8)} 442M${g.R(g.hip / 2)} 440Q${g.R(g.hip / 2 - 4)} 446 ${g.R(g.hip / 2 - 8)} 442`, sd, 1.4, { op: .5 }));
    if (bot.skirt) out += P(bot.skirtPath ? bot.skirtPath(g) : `M${g.L(g.hip - 2)} 314L${g.R(g.hip - 2)} 314L${g.R(g.hip + 18)} 408Q150 416 ${g.L(g.hip + 18)} 408Z`, `url(#${uid}t)`);
    else out += P(legsPath(g, bot.to, bot.wd || 0), `url(#${uid}t)`);
    out += bot.draw(bc, g, cfg);
    out += shoesSvg(cfg, g);
    /* the torso in the top's colour, then its details */
    out += P(torsoPath(g, top.hem), `url(#${uid}j)`);
    if (top.puffy) out += P(torsoPath(g, top.hem), 'none', { w: 3.2 });
    out += top.draw(tc, g, cfg);
    if (neckAcc) out += neckAcc.body;
    if (backAcc) out += backAcc.front;
    /* neck and head */
    let h = P('M132 132L130 172Q150 180 170 172L168 132Z', skin) + P('M133 150Q150 162 167 150L167 140L133 140Z', sd, { s: 0, op: .7 });
    h += E(111, 104, 7, 12, skin) + E(189, 104, 7, 12, skin) + S('M110 98Q113 104 110 111M190 98Q187 104 190 111', sd, 1.4);
    h += P(headPath(cfg.face.shape), `url(#${uid}f)`) + P('M182 112C181 125 176 136 166 145C172 133 176 122 177 110Z', sd, { s: 0, op: .55 });
    if (!g.girl) h += beardSvg(cfg);
    /* freckles: none, light, medium or lots (true counts as light) */
    const fr = cfg.face.freckles === true ? 1 : +cfg.face.freckles || 0;
    if (fr) { const n = [0, 8, 14, 22][Math.min(3, fr)]; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, j = i >> 1, x = 150 + s * (20 + (j * 7) % 16 + (j % 3) * 1.5), y = 112 + (j * 5) % 13; h += C(x, y, .9, shade(skin, -.35), { s: 0, op: .7 }); } }
    if (g.girl) h += E(128, 120, 7, 4, '#ff7d8a', { s: 0, op: .18 }) + E(172, 120, 7, 4, '#ff7d8a', { s: 0, op: .18 });
    if (cfg.face.detail && DETAILS[cfg.face.detail]) h += DETAILS[cfg.face.detail].draw(skin);
    const seeEyes = !AC.eyes || AC.eyes.it.see;
    if (seeEyes) h += eyesSvg(cfg, skin, g.girl);
    h += browsSvg(cfg, seeEyes ? 84 : 82);
    h += S('M150 106L146 121Q150 125 155 121', sd, 2) + E(152, 117, 4, 2.4, sl, { s: 0, op: .5 });
    const ms = cfg.face.mouthScale || 1; h += ms !== 1 ? `<g transform="translate(150 136) scale(${ms} 1) translate(-150 -136)">${mouthSvg(cfg, skin)}</g>` : mouthSvg(cfg, skin);
    if (AC.face) h += AC.face.it.draw(AC.face.k);
    if (AC.ear) h += AC.ear.it.draw(AC.ear.k);
    if (AC.eyes && AC.eyes.it.arms) h += AC.eyes.it.arms(AC.eyes.k);   /* the arms of the glasses go under the hair */
    const hairF = hairFront(cfg); h += hcut(hairF);
    if (AC.eyes) h += AC.eyes.it.draw(AC.eyes.k);
    if (hat) h += hat.front(hk);
    out += `<g transform="${hrot}${HT}">${h}</g>`;
    /* parts of a top that sit in front of the neck (turtlenecks, scarves, hood strings) */
    if (top.over) out += top.over(tc, g, cfg);
    if (neckAcc && neckAcc.over) out += neckAcc.over;
    /* arms, hands, cuffs and the watch, on top */
    const sleeveCol = top.sleeveC === 'c2' ? tc.c2 : top.sleeveC || tc.c1;
    for (const s of [-1, 1]) {
      const kind = s < 0 ? pose.L : pose.R, ap = armPose(g, kind), m = q => s < 0 ? q : [300 - q[0], q[1]];
      const el = m(ap.el), wr = m(ap.wr), a = ang(el, wr);
      /* a watch or bracelet: on the chosen wrist, or the one the pose shows off. Long sleeves pull back a little for it */
      const wi = AC.wrist && ap.hand !== 'hidden' && (AC.wrist.it.both || ((pose.watch || AC.wrist.k.side || 'R') === 'R') === (s > 0)) ? AC.wrist.it : null;
      const back = wi && top.sleeve !== 'short' && top.sleeve !== 'none' ? 1 - (wi.room || 24) / Math.hypot(wr[0] - el[0], wr[1] - el[1]) : 1, we = back < 1 ? at(el, wr, back) : wr;
      const wEnd = at(el, wr, 1 - 3 / Math.hypot(wr[0] - el[0], wr[1] - el[1])), wa = armShape(g, s, el, wEnd, g.aw);
      let arm = armSvg(g, s, el, wEnd, skin) + S(`M${pt(wa.Wo)}L${pt(wa.Wi)}`, INK, 2.4);
      if (top.sleeve === 'short') { const cid = `${uid}sl${s}`; arm += `<clipPath id="${cid}"><circle cx="${f(s < 0 ? g.SCx : 300 - g.SCx)}" cy="208" r="${f(g.aw * 1.45)}"/></clipPath><g clip-path="url(#${cid})">${armSvg(g, s, el, wr, sleeveCol, { w: g.aw + 4, fill: `url(#${uid}a)` })}</g>`; }
      else if (top.sleeve === 'none') { /* bare arms */ }
      else arm = (back < 1 ? arm : '') + armSvg(g, s, el, we, sleeveCol, { w: g.aw + (top.puffy ? 6 : 2), fill: `url(#${uid}a)` }) + (top.cuff === 'shirt' ? cuffSvg(g, s, el, we, tc.shirt, { w: g.aw + 2 }) : top.rib ? cuffSvg(g, s, el, we, top.ribC ? tc[top.ribC] : shade(sleeveCol, -.08), { w: g.aw + 2, rib: true, len: 10 }) : '') + (top.sleeveDraw ? top.sleeveDraw(tc, g, s, armShape(g, s, el, we, g.aw + 2)) : '') + (back < 1 ? (A => S(`M${pt(A.Wo)}L${pt(A.Wi)}`, INK, 2.2))(armShape(g, s, el, we, g.aw + (top.puffy ? 6 : 2))) : '');
      if (top.layer) { const cid = `${uid}ly${s}`; arm += `<clipPath id="${cid}"><circle cx="${f(s < 0 ? g.SCx : 300 - g.SCx)}" cy="208" r="${f(g.aw * 1.45)}"/></clipPath><g clip-path="url(#${cid})">${armSvg(g, s, el, wr, tc.c1, { w: g.aw + 6, fill: `url(#${uid}j)` })}</g>`; }
      if (top.puffy && top.sleeve === 'long') { const A = armShape(g, s, el, wr, g.aw + 6); arm += S(`M${pt(at(A.Ea, A.Ei, 0))}L${pt(at(A.Ei, A.Ea, 0))}`, shade(sleeveCol, -.18), 1.6, { op: .8 }); }
      out += arm;
      if (wi) { const L = Math.hypot(wr[0] - el[0], wr[1] - el[1]), t = 1 - (wi.at || 14.5) / L, hw = g.aw / 2 * (1 - .18 * t), wp = at(el, wr, t); out += wi.watch ? watchSvg(wi.watch, wp, a, hw) : wi.draw(AC.wrist.k)(wp, a, hw); }
      if (ap.hand === 'hidden') { const coat = top.hem > 345, py = coat ? 336 : Math.max(334, top.hem + 1), xa = s < 0 ? g.L(g.hip - 1) : g.R(g.hip - 26), xb = s < 0 ? g.L(g.hip - 26) : g.R(g.hip - 1), xm = 150 + s * (g.hip - 12);
        out += P(`M${f(xa)} ${py}Q${f(xm)} ${py + 4} ${f(xb)} ${py + 1}L${f(xb)} ${py + 30}L${f(xa)} ${py + 30}Z`, coat ? `url(#${uid}j)` : `url(#${uid}t)`, { s: 0 }) + S(`M${f(xa)} ${py}Q${f(xm)} ${py + 5} ${f(xb)} ${py + 1}`, INK, 2.2) + P(`M${f(150 + s * (g.hip - 28))} ${py - 7}c6 -2 11 2 11 8c-3 3 -8 2 -11 -1z`, skin, { w: 1.8 }); }
      else out += handSvg(ap.hand, ap.gp ? m(ap.gp) : wr, a, s, skin);
    }
    /* long hair rests in front of the shoulders: the part below the chin is drawn again over the sleeves */
    if ((HAIRS[cfg.hair.id] || {}).drape) out += `<clipPath id="${uid}drp"><rect x="-200" y="154" width="700" height="400"/></clipPath><g transform="${hrot}${HT}"><g clip-path="url(#${uid}drp)">${hairF}</g></g>`;
    if (AC.pet) out += AC.pet.it.draw(Object.assign({ foot: g.foot }, AC.pet.k));
    if (AC.float) out += AC.float.it.draw(AC.float.k);
    const vb = o.view === 'head' ? '92 24 116 116' : o.view === 'torso' ? '40 150 220 220' : o.view === 'legs' ? '60 300 180 270' : o.view === 'feet' ? `66 ${g.ank - 46} 168 100` : o.view === 'face' ? '98 62 104 104' : o.view === 'bust' ? '30 -6 240 290' : o.view === 'hat' ? '66 -14 168 168' : o.view === 'pfp' ? '64 0 172 172' : o.view === 'pet' ? `150 ${g.foot - 120} 150 140` : `0 0 300 ${590}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${o.w ? ` width="${o.w}" height="${o.h}"` : ''} role="img" aria-label="Avatar">${defs}${o.bg ? cardBg(cfg, 300, 590) : ''}${out}</svg>`;
  }
  /* the profile picture: a background, the head and shoulders, and a frame, in a circle or rounded square */
  function pfpSvg(cfg, o = {}) {
    const S0 = o.size || 256, shape = o.shape || 'circle', uid = 'p' + (++UID).toString(36);
    const inner = av2Svg(cfg, { view: 'pfp' }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
    const b = cfg.bg && cfg.bg.id && BGS[cfg.bg.id], fr = cfg.frame && cfg.frame.id && FRAMES[cfg.frame.id];
    let bg = `<rect width="${S0}" height="${S0}" fill="#1d2231"/>`, frame = '';
    try { if (b) bg = b.draw({ uid: uid + 'bg', c1: cfg.bg.c1 || b.def.c1, c2: cfg.bg.c2 || b.def.c2, item: b }, 0, 0, S0, S0); } catch (e) { console.error(e); }
    try { if (fr) frame = fr.draw({ uid: uid + 'fr', c1: cfg.frame.c1 || fr.def.c1, c2: cfg.frame.c2 || fr.def.c2, anim: o.anim !== false, item: fr }, shape, S0); } catch (e) { console.error(e); }
    const sd = api.sceneDefs ? api.sceneDefs() : '';
    const clip = shape === 'circle' ? `<circle cx="${S0 / 2}" cy="${S0 / 2}" r="${S0 / 2}"/>` : `<rect width="${S0}" height="${S0}" rx="${S0 * .14}"/>`;
    const [vx, vy, vw] = [64, 0, 172], k = S0 / vw;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S0} ${S0}"${o.w ? ` width="${o.w}" height="${o.w}"` : ''} role="img" aria-label="Profile picture"><defs>${sd}<clipPath id="${uid}c">${clip}</clipPath></defs><g clip-path="url(#${uid}c)">${bg}<g transform="scale(${f(k)}) translate(${-vx} ${-vy})">${inner}</g></g>${frame}</svg>`;
  }
  /* a background behind the full body (the big preview) */
  function cardBg(cfg, w, h) { const b = cfg.bg && cfg.bg.id && BGS[cfg.bg.id]; if (!b) return ''; try { return b.draw({ uid: 'cb' + (++UID).toString(36), c1: cfg.bg.c1 || b.def.c1, c2: cfg.bg.c2 || b.def.c2, item: b }, 0, 0, w, h) + (api.sceneDefs ? `<defs>${api.sceneDefs()}</defs>` : ''); } catch (e) { return ''; } }
  const api = { av2Svg, defaultConfig, SKIN, HAIR_COLORS, EYE_COLORS, CLOTH, BUILDS, HEIGHTS, POSES, TOPS, BOTTOMS, SHOES, HAIRS, SHAPES, EYES, BROWS, MOUTHS, GLASSES, WATCHES, NECKS, BEARDS, HATS, ACC, DETAILS, SLOTS, BGS, FRAMES, pfpSvg, cardBg, shade, _k: { onWrist, strap, links, dial, P, S, E, C, f, shade, lum, poly, lobes, star, INK, torsoPath, legsPath, armShape, PB_MARK, at, pt } };
  if (typeof module !== 'undefined') module.exports = api; else window.AV2 = api;
})();
