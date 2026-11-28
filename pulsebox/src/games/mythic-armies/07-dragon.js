/* ---------- the dragon painter ----------
   Every card is a different dragon built from its clan, rarity and seed: a body plan (whelp, drake, classic, wyvern,
   behemoth, serpent, sea serpent, wyrm), a pose, wings, horns, crest, spikes, tail tip, scale pattern and breath.
   The rig is laid out in local units (facing right, origin on the ground under the body), mapped to the card, and
   every part is painted as shaded geometry: a dark base, a lit body pass, belly plates, scale texture, highlights,
   a rim light on the side facing away from the key light, and an ink outline. */

const LX = 0.55, LY = 0.83, HEAD_K = 1.12;
function R1(i) { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); }
function spline(ctrl, n) {
  const out = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
    }
  }
  out.push(ctrl[ctrl.length - 1].slice());
  return out;
}
function closedSpline(ctrl, n) { const m = ctrl.length, ext = [ctrl[m - 1]].concat(ctrl, [ctrl[0], ctrl[1]]); const s = spline(ext, n); return s.slice(n, n + m * n); }
function warr(ws, n) { const out = []; for (let i = 0; i < n; i++) { const f = i / Math.max(1, n - 1) * (ws.length - 1), j = Math.min(ws.length - 2, Math.floor(f)); out.push(ws[j] + (ws[j + 1] - ws[j]) * (f - j)); } return out; }
function pathPts(x, pts, close) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); if (close !== false) x.closePath(); }

/* tube outline with round caps: returns the polygon plus per-sample normals */
function tubeOutline(pts, wd) {
  const n = pts.length, L = [], Rr = [], N = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
    N.push([-ty, tx, tx, ty]);
    L.push([pts[i][0] - ty * wd[i], pts[i][1] + tx * wd[i]]); Rr.push([pts[i][0] + ty * wd[i], pts[i][1] - tx * wd[i]]);
  }
  const poly = L.slice(), e = n - 1;
  for (let k = 1; k < 6; k++) { const a = k / 6 * Math.PI, [nx, ny, tx, ty] = N[e]; poly.push([pts[e][0] + (nx * Math.cos(a) + tx * Math.sin(a)) * wd[e], pts[e][1] + (ny * Math.cos(a) + ty * Math.sin(a)) * wd[e]]); }
  for (let i = e; i >= 0; i--) poly.push(Rr[i]);
  for (let k = 1; k < 6; k++) { const a = k / 6 * Math.PI, [nx, ny, tx, ty] = N[0]; poly.push([pts[0][0] - (nx * Math.cos(a) + tx * Math.sin(a)) * wd[0], pts[0][1] - (ny * Math.cos(a) + ty * Math.sin(a)) * wd[0]]); }
  return { poly, N, L, R: Rr };
}
function bboxOf(pts) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; } return [x0, y0, x1, y1]; }

/* scales: one tile, used as a pattern on every body part */
let SCALE_TILE = null;
function scaleTile() {
  if (SCALE_TILE) return SCALE_TILE;
  const c = document.createElement('canvas'); c.width = 40; c.height = 34;
  const x = c.getContext('2d');
  for (let row = -1; row < 3; row++) for (let col = -1; col < 3; col++) {
    const cx = col * 20 + (row % 2 ? 10 : 0), cy = row * 17;
    x.beginPath(); x.arc(cx, cy + 2, 11, 0.12 * Math.PI, 0.88 * Math.PI); x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 2.4; x.stroke();
    x.beginPath(); x.arc(cx, cy - 1, 8.5, 0.18 * Math.PI, 0.82 * Math.PI); x.strokeStyle = 'rgba(255,255,255,0.22)'; x.lineWidth = 1.5; x.stroke();
  }
  return (SCALE_TILE = c);
}
function scalePattern(x, s) { const p = x.createPattern(scaleTile(), 'repeat'); try { p.setTransform(new DOMMatrix([s, 0, 0, s, 0, 0])); } catch (e) {} return p; }

/* light for a round surface: the 3D light comes from the upper left and slightly in front. Across a tube the surface
   normal turns from one edge to the other, which gives a lit side, a soft terminator, a dark core shadow and a band of
   light bounced up from the ground on the far edge. */
const LIGHT3 = (() => { const v = [-LX, -LY, 0.62], l = Math.hypot(v[0], v[1], v[2]); return v.map(a => a / l); })();
const CYL_V = [1, 0.86, 0.6, 0.3, 0, -0.3, -0.6, -0.86, -1];
function cylLight(nx, ny, v) { const z = Math.sqrt(Math.max(0, 1 - v * v)), d = nx * v * LIGHT3[0] + ny * v * LIGHT3[1] + z * LIGHT3[2]; const bounce = Math.max(0, ny * v) * 0.22; return Math.max(0, d) * 1.08 + bounce + 0.06; }
function toneAt(S, b, col, shade, hi) { return b < 1 ? mix(shade, col, Math.min(1, b)) : mix(col, hi, Math.min(0.75, (b - 1) * 1.6)); }
/* ink only where it is needed: a firm line on the shadow side and a faint one where the light falls */
function inkEdge(x, poly, col, lw) {
  let area = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; }
  const sg = area > 0 ? 1 : -1, dark = new Path2D(), soft = new Path2D();
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
    const lit = (dy / d * sg) * -LIGHT3[0] + (-dx / d * sg) * -LIGHT3[1];
    const pth = lit > 0.25 ? soft : dark; pth.moveTo(p[0], p[1]); pth.lineTo(q[0], q[1]);
  }
  x.lineCap = 'round'; x.lineWidth = lw; x.strokeStyle = col; x.stroke(dark);
  x.lineWidth = lw * 0.7; x.strokeStyle = hexA(col.length > 7 ? '#000000' : col, 0.25); x.globalAlpha = 0.6; x.stroke(soft); x.globalAlpha = 1;
}

/* the shaded tube: necks, tails, torsos, legs, horns, fingers */
function drawTube(x, pts, wd, S, o) {
  o = o || {};
  const T = tubeOutline(pts, wd), poly = T.poly, lx = o.lx == null ? LX : o.lx, ly = o.ly == null ? LY : o.ly, u = o.u || 1;
  const col = o.col || S.col, shade = o.shade || S.shade, hi = o.hi || S.hi;
  pathPts(x, poly); x.fillStyle = shade; x.fill();
  x.save(); pathPts(x, poly); x.clip();
  const step = Math.max(1, Math.floor(pts.length / 90));
  for (let i = 0; i < pts.length; i += step) {
    const w = wd[i]; if (w < 0.05 * u) continue;
    const cx = pts[i][0] - lx * w * 0.36, cy = pts[i][1] - ly * w * 0.36, r = w * 1.15;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(0.55, col); g.addColorStop(1, hexA(col, 0));
    x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  if (o.belly) {
    const vs = o.belly, band = [];
    for (let i = 0; i < pts.length; i++) { const [nx, ny] = T.N[i], w = wd[i]; band.push([pts[i][0] + nx * vs * w * 1.05, pts[i][1] + ny * vs * w * 1.05]); }
    for (let i = pts.length - 1; i >= 0; i--) { const [nx, ny] = T.N[i], w = wd[i]; band.push([pts[i][0] + nx * vs * w * (o.bellyIn || 0.22), pts[i][1] + ny * vs * w * (o.bellyIn || 0.22)]); }
    pathPts(x, band); x.fillStyle = hexA(mix(S.belly, S.col, 0.32), 0.55); x.fill();
    x.strokeStyle = hexA(dk(S.belly, 0.6), 0.4); x.lineWidth = 0.24 * u;
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const w = wd[i]; if (acc < Math.max(1.1 * u, w * 0.55)) continue; acc = 0;
      const [nx, ny] = T.N[i]; x.beginPath(); x.moveTo(pts[i][0] + nx * vs * w * 0.22, pts[i][1] + ny * vs * w * 0.22); x.lineTo(pts[i][0] + nx * vs * w * 1.05, pts[i][1] + ny * vs * w * 1.05); x.stroke();
    }
    const gs = []; for (let i = 0; i < pts.length; i++) { const [nx, ny] = T.N[i], w = wd[i]; gs.push([pts[i][0] + nx * vs * w * 0.9, pts[i][1] + ny * vs * w * 0.9]); }
    x.strokeStyle = hexA(dk(S.belly, 0.6), 0.35); x.lineWidth = wd[Math.floor(pts.length / 2)] * 0.35; pathPts(x, gs, false); x.stroke();
  }
  if (o.pattern && S.pattern !== 'plain') paintPattern(x, pts, wd, T, S, o, u);
  /* the turn of the form: a soft core shadow on the side away from the light, then light bounced up from the ground
     along the far edge, so each tube reads as a solid with weight instead of a flat cut-out */
  if (o.core !== false && pts.length > 2) {
    const lx2 = -lx, ly2 = -ly, chunk = Math.max(3, Math.ceil(pts.length / 6));
    for (let c0 = 0; c0 < pts.length - 1; c0 += chunk) {
      const c1 = Math.min(pts.length - 1, c0 + chunk), core = [], bounce = [];
      let face = 0;
      for (let i = c0; i <= c1; i++) {
        const [nx, ny] = T.N[i], dt = nx * lx2 + ny * ly2, sg = dt > 0 ? -1 : 1, w = wd[i];
        face += Math.abs(dt);
        core.push([pts[i][0] + nx * sg * w * 0.5, pts[i][1] + ny * sg * w * 0.5]);
        bounce.push([pts[i][0] + nx * sg * w * 0.9, pts[i][1] + ny * sg * w * 0.9]);
      }
      face /= (c1 - c0 + 1);
      const wm = wd[Math.min(pts.length - 1, Math.round((c0 + c1) / 2))];
      x.lineCap = 'round'; x.lineJoin = 'round';
      x.strokeStyle = hexA(dk(shade, 0.35), 0.16 + face * 0.22); x.lineWidth = wm * 0.75; pathPts(x, core, false); x.stroke();
      x.strokeStyle = hexA(dk(shade, 0.45), 0.12 + face * 0.16); x.lineWidth = wm * 0.32; pathPts(x, core, false); x.stroke();
      x.strokeStyle = hexA(mix(col, S.belly || col, 0.5), 0.1 + face * 0.18); x.lineWidth = Math.max(0.3 * u, wm * 0.14); pathPts(x, bounce, false); x.stroke();
    }
  }
  if (o.scales !== false) scaleRows(x, pts, wd, T, S, u, o.belly || 0, o.scaleA || 1);
  /* a glossy highlight running along the tube where the surface faces the light */
  if (o.gloss !== false) {
    const line = [];
    for (let i = 0; i < pts.length; i++) { const [nx, ny] = T.N[i]; let best = 0, bv = 0; for (let v = -0.9; v <= 0.9; v += 0.15) { const b2 = cylLight(nx, ny, v); if (b2 > best) { best = b2; bv = v; } } line.push([pts[i][0] + nx * bv * wd[i] * 0.85, pts[i][1] + ny * bv * wd[i] * 0.85]); }
    x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; x.lineJoin = 'round';
    for (const [lwk, a2] of [[0.42, 0.07], [0.16, 0.12]]) { x.strokeStyle = hexA(hi, a2); x.lineWidth = Math.max(0.3 * u, wd[Math.floor(pts.length / 2)] * lwk); pathPts(x, line, false); x.stroke(); }
    x.globalCompositeOperation = 'source-over';
  }
  if (o.scales !== false) { x.globalCompositeOperation = 'lighter'; for (let i = 2; i < pts.length; i += step * 3) { const w = wd[i]; if (w < 0.6 * u) continue; const px = pts[i][0] - lx * w * 0.55, py = pts[i][1] - ly * w * 0.55; ell(x, px, py, w * 0.16, w * 0.07, Math.atan2(T.N[i][3], T.N[i][2])); x.fillStyle = 'rgba(255,250,235,0.22)'; x.fill(); } x.globalCompositeOperation = 'source-over'; }
  rimLight(x, poly, S.rim, (o.rimA == null ? 0.85 : o.rimA), 1.5 * u * (o.rimW || 1), lx, ly);
  x.restore();
  x.lineJoin = 'round'; inkEdge(x, poly, S.line, (o.lw || 0.32) * u * 1.15);
  return T;
}
/* scales laid in rows that follow the body: bigger plates along the back, small scales towards the belly and limbs */
function scaleRows(x, pts, wd, T, S, u, belly, amt) {
  const dors = belly ? -belly : 0, n = pts.length;
  let acc = 0;
  const dk2 = hexA(dk(S.col, 0.55), 0.42 * amt), lt2 = hexA(lt(S.col, 0.45), 0.2 * amt);
  const pd = new Path2D(), pl = new Path2D(), pf = new Path2D();
  for (let i = 1; i < n; i++) {
    acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const w = wd[i], sz = Math.max(0.55 * u, w * 0.26);
    if (acc < sz * 0.9) continue; acc = 0;
    const [nx, ny, tx, ty] = T.N[i], cols = Math.max(2, Math.round(w * 2 / sz));
    for (let k = 0; k <= cols; k++) {
      const v = -0.95 + 1.9 * k / cols + ((i % 2) ? 0.95 / cols : 0); if (v > 0.98) continue;
      if (dors && v * dors < -0.25) continue;
      const fo = Math.sqrt(Math.max(0.05, 1 - v * v)), r = sz * (0.55 + 0.35 * (dors ? (v * dors + 1) / 2 : 0.5)) * fo;
      const cx = pts[i][0] + nx * v * w, cy = pts[i][1] + ny * v * w;
      pd.moveTo(cx - nx * r, cy - ny * r); pd.quadraticCurveTo(cx - tx * r * 1.2, cy - ty * r * 1.2, cx + nx * r, cy + ny * r);
      pf.moveTo(cx - nx * r, cy - ny * r); pf.quadraticCurveTo(cx - tx * r * 1.2, cy - ty * r * 1.2, cx + nx * r, cy + ny * r); pf.quadraticCurveTo(cx + tx * r * 0.5, cy + ty * r * 0.5, cx - nx * r, cy - ny * r);
      pl.moveTo(cx - nx * r * 0.6 + tx * r * 0.3, cy - ny * r * 0.6 + ty * r * 0.3); pl.quadraticCurveTo(cx - tx * r * 0.5, cy - ty * r * 0.5, cx + nx * r * 0.6 + tx * r * 0.3, cy + ny * r * 0.6 + ty * r * 0.3);
    }
  }
  /* each scale is a slightly raised plate: a lighter fill under its dark lower edge, which the light pass turns into relief */
  x.fillStyle = hexA(lt(S.col, 0.35), 0.16 * amt); x.fill(pf);
  x.lineCap = 'round'; x.lineWidth = 0.22 * u; x.strokeStyle = dk2; x.stroke(pd); x.lineWidth = 0.16 * u; x.strokeStyle = lt2; x.stroke(pl);
}
function rimLight(x, poly, col, a, lw, lx, ly) {
  if (!a) return;
  let area = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; }
  const sg = area > 0 ? 1 : -1, buckets = [[], [], []];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1;
    const dot = (dy / d * sg) * lx + (-dx / d * sg) * ly;
    if (dot > 0.15) buckets[dot > 0.75 ? 2 : dot > 0.45 ? 1 : 0].push([p, q]);
  }
  x.lineWidth = lw; x.lineCap = 'round';
  buckets.forEach((b, k) => { if (!b.length) return; x.strokeStyle = hexA(col, a * [0.35, 0.65, 1][k]); x.beginPath(); for (const [p, q] of b) { x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); } x.stroke(); });
}
function paintPattern(x, pts, wd, T, S, o, u) {
  const side = -(o.belly || 1), c2 = S.patCol;
  x.save();
  if (S.pattern === 'bands') {
    /* soft saddle bands that wrap over the back and fade out down the flank */
    let acc = 0, on = 0;
    x.lineCap = 'round';
    for (let i = 1; i < pts.length - 1; i++) {
      acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (acc < 3.4 * u) continue; acc = 0; on ^= 1; if (!on) continue;
      const [nx, ny, tx, ty] = T.N[i], w = wd[i], p = pts[i];
      const a = [p[0] + nx * side * w * 1.05, p[1] + ny * side * w * 1.05], b = [p[0] - nx * side * w * 0.15 - tx * w * 0.35, p[1] - ny * side * w * 0.15 - ty * w * 0.35];
      const g = x.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, hexA(c2, 0.6)); g.addColorStop(0.65, hexA(c2, 0.32)); g.addColorStop(1, hexA(c2, 0));
      x.strokeStyle = g; x.lineWidth = Math.max(0.8 * u, w * 0.42);
      x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo(p[0] + nx * side * w * 0.5 - tx * w * 0.25, p[1] + ny * side * w * 0.5 - ty * w * 0.25, b[0], b[1]); x.stroke();
    }
  } else if (S.pattern === 'spots') {
    const R = rng(Math.round(pts[0][0] * 31 + pts[0][1] * 7));
    for (let i = 0; i < pts.length; i += 3) { if (R() > 0.45) continue; const [nx, ny] = T.N[i], w = wd[i], k = 0.2 + R() * 0.6, r = w * (0.12 + R() * 0.16); ell(x, pts[i][0] + nx * side * w * k, pts[i][1] + ny * side * w * k, r, r * 0.8); x.fillStyle = hexA(c2, 0.6); x.fill(); }
  } else if (S.pattern === 'stripe') {
    const line = pts.map((p, i) => [p[0] + T.N[i][0] * side * wd[i] * 0.55, p[1] + T.N[i][1] * side * wd[i] * 0.55]);
    x.strokeStyle = hexA(c2, 0.5); x.lineWidth = wd[Math.floor(pts.length / 2)] * 0.45; x.lineCap = 'round'; pathPts(x, line, false); x.stroke();
  } else if (S.pattern === 'rings' || S.pattern === 'speckle' || S.pattern === 'blotch') {
    const R = rng(Math.round(pts[0][0] * 29 + pts[0][1] * 11)), ring = S.pattern === 'rings', spk = S.pattern === 'speckle';
    for (let i = 1; i < pts.length - 1; i += spk ? 1 : ring ? 3 : 4) { if (R() > (spk ? 0.8 : 0.55)) continue; const [nx, ny] = T.N[i], w = wd[i], k = (R() - 0.2) * 0.9, r = w * (spk ? 0.05 + R() * 0.06 : ring ? 0.16 + R() * 0.08 : 0.28 + R() * 0.25), cx = pts[i][0] + nx * side * w * k, cy = pts[i][1] + ny * side * w * k;
      if (ring) { ell(x, cx, cy, r, r * 0.8); x.strokeStyle = hexA(c2, 0.6); x.lineWidth = r * 0.35; x.stroke(); }
      else { x.beginPath(); for (let q = 0; q < 7; q++) { const a = q / 7 * Math.PI * 2, rr = r * (0.7 + R() * 0.5); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8); } x.closePath(); x.fillStyle = hexA(c2, spk ? 0.55 : 0.42); x.fill(); } }
  } else if (S.pattern === 'tiger') {
    let acc = 0; x.lineCap = 'round';
    for (let i = 1; i < pts.length - 1; i++) { acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc < 1.9 * u) continue; acc = 0; const [nx, ny, tx, ty] = T.N[i], w = wd[i], p = pts[i]; x.strokeStyle = hexA(c2, 0.55); x.lineWidth = Math.max(0.35 * u, w * 0.12); x.beginPath(); x.moveTo(p[0] + nx * side * w * 1.05, p[1] + ny * side * w * 1.05); x.quadraticCurveTo(p[0] + nx * side * w * 0.4 + tx * w * 0.2, p[1] + ny * side * w * 0.4 + ty * w * 0.2, p[0] - nx * side * w * 0.05 - tx * w * 0.15, p[1] - ny * side * w * 0.05 - ty * w * 0.15); x.stroke(); }
  } else if (S.pattern === 'glow') {
    const R = rng(Math.round(pts[0][0] * 13 + pts[0][1] * 17));
    x.globalCompositeOperation = 'lighter'; x.strokeStyle = hexA(S.glow, 0.75); x.lineWidth = 0.45 * u; x.lineCap = 'round';
    for (let i = 2; i < pts.length - 2; i += 4) { if (R() > 0.55) continue; const [nx, ny, tx, ty] = T.N[i], w = wd[i], p = pts[i], k = (R() - 0.5) * 1.2; x.beginPath(); x.moveTo(p[0] + nx * w * k, p[1] + ny * w * k); x.lineTo(p[0] + nx * w * (k + 0.3) + tx * w * 0.5, p[1] + ny * w * (k + 0.3) + ty * w * 0.5); x.lineTo(p[0] + nx * w * (k - 0.1) + tx * w, p[1] + ny * w * (k - 0.1) + ty * w); x.stroke(); }
  }
  x.restore();
}
/* triangle spikes along one side of a tube */
function spikesAlong(x, pts, wd, T, side, S, o) {
  o = o || {};
  const every = o.every || 3.4, hf = o.h || 1, i0 = Math.floor(pts.length * (o.from || 0)), i1 = Math.floor(pts.length * (o.to || 1)) - 1;
  let acc = every;
  const list = [];
  for (let i = Math.max(1, i0); i < i1; i++) {
    acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc < every) continue; acc = 0;
    const kind = S.spikeKind, kh = kind === 'blade' ? 1.6 : kind === 'hooks' ? 1.15 : 1, kb = kind === 'blade' ? 0.28 : 0.42;
    const [nx, ny, tx, ty] = T.N[i], w = wd[i], h = (0.9 + w * 0.32) * hf * kh * (o.u || 1);
    const bx = pts[i][0] + nx * side * w * 0.8, by = pts[i][1] + ny * side * w * 0.8, back = o.back == null ? (kind === 'hooks' ? -1.15 : kind === 'blade' ? -0.3 : -0.55) : o.back;
    list.push([bx - tx * h * kb, by - ty * h * kb, bx + nx * side * h + tx * h * back, by + ny * side * h + ty * h * back, bx + tx * h * kb, by + ty * h * kb]);
  }
  for (const s of list) {
    x.beginPath(); x.moveTo(s[0], s[1]); x.quadraticCurveTo((s[0] + s[2]) / 2 - 0.1, (s[1] + s[3]) / 2, s[2], s[3]); x.quadraticCurveTo((s[4] + s[2]) / 2, (s[5] + s[3]) / 2 + 0.1, s[4], s[5]); x.closePath();
    const g = x.createLinearGradient((s[0] + s[4]) / 2, (s[1] + s[5]) / 2, s[2], s[3]);
    if (o.crystal) { g.addColorStop(0, hexA(S.glow, 0.55)); g.addColorStop(1, hexA('#ffffff', 0.95)); }
    else { g.addColorStop(0, dk(S.spike, 0.35)); g.addColorStop(1, lt(S.spike, 0.45)); }
    x.fillStyle = g; x.fill(); x.lineWidth = 0.4 * (o.u || 1); x.strokeStyle = S.line; x.stroke();
    if (o.crystal) { x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = hexA(S.glow, 0.25); x.fill(); x.restore(); }
  }
}
/* armour plates over the dorsal side */
function platesAlong(x, pts, wd, T, side, S, o) {
  o = o || {};
  const every = o.every || 3.2; let acc = every;
  const i0 = Math.floor(pts.length * (o.from || 0)), i1 = Math.floor(pts.length * (o.to || 1)) - 1;
  for (let i = Math.max(1, i0); i < i1; i++) {
    acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc < every) continue; acc = 0;
    const [nx, ny, tx, ty] = T.N[i], w = wd[i], cx = pts[i][0] + nx * side * w * 0.5, cy = pts[i][1] + ny * side * w * 0.5;
    x.save(); x.translate(cx, cy); x.rotate(Math.atan2(ty, tx));
    x.beginPath(); x.ellipse(0, 0, w * 0.55, w * 0.42, 0, 0, Math.PI * 2);
    const g = x.createLinearGradient(-w * 0.4, -w * 0.5, w * 0.4, w * 0.5); g.addColorStop(0, lt(S.plate, 0.5)); g.addColorStop(0.45, S.plate); g.addColorStop(1, dk(S.plate, 0.5));
    x.fillStyle = g; x.fill(); x.lineWidth = 0.4; x.strokeStyle = S.line; x.stroke();
    x.beginPath(); x.ellipse(-w * 0.12, -w * 0.12 * side, w * 0.22, w * 0.1, 0, 0, Math.PI * 2); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fill();
    x.restore();
  }
}

/* ---------- poses: every clan mixes flying, lying, sitting and standing dragons ----------
   Each body plan allows only poses that suit it; poses are dealt per clan so that about a quarter fly, a fifth lie
   down, a fifth sit, a fifth stand on all fours and the rest perch, rear, roar, coil or rise from the water. */
const POSE_OK = { whelp: ['stand', 'sit', 'lie', 'fly', 'perch'], classic: ['stand', 'sit', 'lie', 'fly', 'perch', 'rear', 'roar'], drake: ['stand', 'sit', 'lie', 'fly', 'perch', 'roar'], behemoth: ['stand', 'sit', 'lie', 'fly', 'roar'], wyvern: ['fly', 'perch'], serpent: ['fly', 'coil'], seaserpent: ['water'], wyrm: ['coil'],
  longneck: ['stand', 'lie', 'roar'], tank: ['stand', 'lie', 'roar'], raptor: ['stand', 'run', 'roar'], glider: ['fly', 'perch'], quadwing: ['fly', 'stand', 'perch', 'rear'], frilled: ['stand', 'sit', 'lie', 'roar'], ram: ['stand', 'sit', 'lie', 'roar'], seadragon: ['water'], hexa: ['stand', 'lie', 'roar'] };
const POSE_SHARE = { fly: 0.25, lie: 0.2, sit: 0.2, stand: 0.2, other: 0.15 };
let POSES = null;
function poseOf(c) {
  if (!POSES) {
    POSES = {};
    for (const cat of CATS) {
      const R = rng(hashStr(cat.id + 'poses')), list = CARDS.filter(x => x.cat === cat.id).map(x => [x, R()]);
      list.sort((a, b) => (POSE_OK[a[0].plan] || []).length - (POSE_OK[b[0].plan] || []).length || a[1] - b[1]);
      const quota = {}, got = {};
      for (const k in POSE_SHARE) { quota[k] = POSE_SHARE[k] * list.length; got[k] = 0; }
      for (const [x] of list) {
        const ok = POSE_OK[x.plan] || ['stand'], buckets = [...new Set(ok.map(q => POSE_SHARE[q] != null ? q : 'other'))];
        let best = buckets[0], bestV = -1e9;
        for (const bk of buckets) { const v = quota[bk] - got[bk] + R() * 0.6; if (v > bestV) { bestV = v; best = bk; } }
        got[best]++;
        const pool = best === 'other' ? ok.filter(q => POSE_SHARE[q] == null) : [best];
        POSES[x.id] = pool[Math.floor(R() * pool.length)];
      }
    }
  }
  return POSES[c.id];
}

/* ---------- the dragon's specification, from its card ---------- */
function dragonSpec(c) {
  const cat = CAT[c.cat], R = rng(c.seed + 77), r = c.r, p = c.p;
  const pk = arr => arr[Math.floor(R() * arr.length)];
  const cid = c.cat;
  let col = p.col || pk(cat.pal);
  col = hue(col, (R() - 0.5) * 22);
  col = R() < 0.5 ? lt(col, R() * 0.12) : dk(col, R() * 0.15);
  col = mix(col, '#6e6a66', 0.24);
  const sp = { c, cat, r, R, plan: c.plan, cid, dir: R() < 0.5 ? 1 : -1 };
  sp.heads = r === 5 ? 3 : r === 4 ? 2 : 1;
  const plan = sp.plan;
  const winged = plan === 'classic' || plan === 'wyvern' || plan === 'whelp' || plan === 'glider' || plan === 'quadwing' || (plan === 'hexa' && R() < 0.7) || ((plan === 'frilled' || plan === 'ram') && R() < 0.3) || (plan === 'behemoth' && R() < 0.35) || (plan === 'serpent' && (cid === 'sky' || cid === 'dawn' || cid === 'moon') && R() < 0.6);
  const wingPref = { sky: ['feather', 'feather', 'bat'], dawn: ['feather', 'bat'], moon: ['bat', 'feather'], prism: ['crystal', 'crystal', 'bat'], frost: ['crystal', 'bat', 'bat'], dusk: ['tatter', 'tatter', 'bat'], grave: ['tatter', 'bone'], tide: ['fin', 'bat'], vine: ['bat', 'leaf'], thorn: ['leaf', 'bat', 'bat'] };
  sp.wing = !winged ? 'none' : pk(wingPref[cid] || ['bat']);
  if (sp.wing === 'bat' && R() < 0.5) sp.wing = pk(['bat', 'scythe', 'broad', 'moth', 'tatter']);
  if (plan === 'serpent' && sp.wing !== 'none') sp.wing = 'feather';
  const hornPref = { thorn: ['antler', 'antler', 'swept'], vine: ['antler', 'swept', 'curl'], hoard: ['crown', 'swept', 'curl'], dawn: ['crown', 'swept'], storm: ['swept', 'spike', 'swept'], ember: ['curl', 'swept', 'spike'], frost: ['spike', 'swept'], prism: ['spike', 'crown'], grave: ['curl', 'spike'], dusk: ['swept', 'swept', 'spike'], moon: ['crescent', 'swept'], tide: ['fin', 'swept'], bog: ['nub', 'spike'], sky: ['swept', 'crescent'], dune: ['curl', 'swept'] };
  sp.horn = pk(hornPref[cid] || ['swept']);
  /* a second roll mixes in shapes from every clan so dragons within a clan don't all share one horn */
  if (R() < 0.45) sp.horn = pk(['swept', 'spike', 'curl', 'crescent', 'antler', 'ram', 'twin', 'blade', 'hook', 'crown']);
  if (plan === 'whelp' && R() < 0.5) sp.horn = 'nub';
  sp.hornLen = (0.7 + R() * 0.6) * (plan === 'whelp' ? 0.6 : 1) * (r >= 3 ? 1.2 : 1);
  sp.crest = pk(cid === 'tide' || cid === 'bog' ? ['frill', 'fin'] : cid === 'sky' || cid === 'dawn' ? ['mane', 'frill', 'none'] : plan === 'serpent' ? ['mane', 'mane', 'frill'] : ['none', 'none', 'frill', 'spines']);
  sp.spikes = cid === 'prism' || cid === 'frost' || cid === 'obsid' || cid === 'salt' ? 'crystal' : cid === 'thorn' || cid === 'vine' || cid === 'bamboo' || cid === 'bloom' ? 'leaf' : cid === 'tide' || cid === 'reef' ? 'fin' : cid === 'dune' && R() < 0.5 ? 'sail' : 'spike';
  if (sp.spikes === 'spike' && R() < 0.5) sp.spikes = pk(['blade', 'hooks', 'spike', 'sail', 'fin']);
  sp.spikeH = (0.6 + R() * 0.7) * (r >= 3 ? 1.25 : 1);
  sp.tail = pk({ ember: ['flame', 'spade', 'club'], frost: ['crystal', 'spade'], storm: ['spade', 'bolt'], thorn: ['leaf', 'club'], tide: ['fin', 'fin', 'spade'], dusk: ['spade', 'spikes'], prism: ['crystal', 'crystal'], sky: ['feather', 'spade'], dune: ['club', 'spikes'], bog: ['club', 'spikes'], moon: ['crescent', 'spade'], dawn: ['feather', 'flame'], hoard: ['spade', 'club'], grave: ['spikes', 'club'], vine: ['leaf', 'spade'] }[cid] || ['spade']);
  sp.tail = R() < 0.4 ? pk(['spade', 'club', 'spikes', 'axe', 'fan', 'barb', 'whip', sp.tail]) : sp.tail;
  sp.pattern = pk(cid === 'ember' && r >= 2 ? ['glow', 'glow', 'bands'] : ['plain', 'bands', 'spots', 'stripe', 'plain', 'bands', 'rings', 'tiger', 'blotch', 'speckle']);
  sp.armor = r >= 3 || plan === 'behemoth' || plan === 'tank' || (plan === 'drake' && R() < 0.4);
  if (plan === 'ram') sp.horn = 'ram';
  if (plan === 'frilled') sp.crest = 'bigfrill';
  if (plan === 'seadragon') { sp.spikes = 'fin'; sp.crest = 'frill'; sp.tail = 'fin'; }
  if (plan === 'tank') { sp.tail = 'club'; sp.horn = R() < 0.5 ? 'nub' : 'blade'; }
  if (plan === 'raptor') { sp.spikes = R() < 0.5 ? 'hooks' : sp.spikes; sp.tail = R() < 0.5 ? 'whip' : sp.tail; }
  sp.bony = cid === 'grave';
  sp.breath = r >= 2 ? cat.breath : r === 1 && R() < 0.35 ? 'puff' : null;
  const poses = { classic: r >= 2 ? ['stand', 'rear', 'fly', 'roar', 'perch'] : ['stand', 'perch', 'fly', 'stand'], wyvern: ['fly', 'perch', 'fly'], drake: ['stand', 'roar', 'perch'], behemoth: ['stand', 'roar'], whelp: ['sit', 'sit', 'perch'], serpent: ['fly'], seaserpent: ['water'], wyrm: ['coil'] };
  pk(poses[plan] || ['stand']);
  sp.pose = p.pose || poseOf(c) || 'stand';
  if (sp.heads > 1 && sp.pose === 'rear') sp.pose = 'roar';
  if (sp.pose === 'fly' && sp.wing === 'none' && plan !== 'serpent') { const R2 = rng(c.seed + 41); sp.wing = (wingPref[cid] || ['bat'])[Math.floor(R2() * (wingPref[cid] || ['bat']).length)]; if (sp.wing === 'fin') sp.wing = 'bat'; }
  sp.headUp = sp.pose !== 'lie' || !!sp.breath || sp.heads > 1 || rng(c.seed + 43)() < 0.45;
  sp.jaw = sp.breath && sp.breath !== 'puff' ? 0.45 + R() * 0.2 : sp.pose === 'roar' ? 0.5 : sp.breath === 'puff' ? 0.2 : R() * 0.12;
  sp.size = ({ whelp: 0.9, drake: 0.86, classic: 0.8, wyvern: 0.82, behemoth: 0.78, serpent: 0.86, seaserpent: 0.84, wyrm: 0.84, longneck: 0.72, tank: 0.82, raptor: 0.84, glider: 0.78, quadwing: 0.76, frilled: 0.84, ram: 0.82, seadragon: 0.84, hexa: 0.76 }[plan] || 0.8) * [0.88, 0.93, 0.98, 1.03, 1.06, 1.1, 1.12][r];
  sp.snout = pk(plan === 'whelp' ? ['short'] : plan === 'serpent' || plan === 'raptor' ? ['long', 'long', 'mid'] : plan === 'tank' || plan === 'ram' ? ['short', 'mid'] : ['mid', 'long', 'short', 'mid']);
  const S = {
    col, shade: dk(col, 0.55), hi: lt(col, 0.55), line: hexA(dk(col, 0.72), 0.55), rim: lt(cat.glow, 0.25),
    belly: mix(cat.belly, col, 0.22), mem: mix(lt(col, 0.12), cat.col, 0.35), spike: sp.bony ? '#e8e0c8' : mix(cat.acc, col, 0.25), horn: sp.bony ? '#f0e8d0' : mix(cat.acc, '#e8dcc0', cid === 'dusk' || cid === 'bog' ? 0.1 : 0.55),
    plate: cid === 'hoard' || cid === 'dawn' || cid === 'halo' ? '#e8b83a' : mix(col, cat.acc, 0.35), eye: cat.eye, glow: cat.glow, claw: '#f0e6d0', spikeKind: sp.spikes,
    pattern: sp.pattern, patCol: sp.pattern === 'glow' ? cat.glow : dk(col, 0.45), scaleA: plan === 'whelp' ? 0.35 : 0.6
  };
  if (cid === 'dusk') S.claw = '#c8b8e8';
  if (cid === 'prism') { S.horn = '#ffffff'; S.spike = '#ffe8fa'; }
  sp.S = S;
  if (c.tweak) c.tweak(sp);
  return sp;
}

/* ---------- heads ---------- */
const HEAD_BASE = { top: [[0.0, -0.18], [0.16, -0.29], [0.32, -0.33], [0.44, -0.27], [0.58, -0.21], [0.8, -0.17], [0.97, -0.13], [1.05, -0.06]], jaw: [[0.24, 0.05], [0.58, 0.08], [0.96, 0.06], [0.93, 0.13], [0.62, 0.21], [0.32, 0.25], [0.06, 0.2]] };
function headShape(sp) {
  const sl = sp.snout === 'long' ? 1.18 : sp.snout === 'short' ? 0.82 : 1, wh = sp.plan === 'whelp';
  const f = ([u, v]) => { const uu = u > 0.45 ? 0.45 + (u - 0.45) * sl : u; let vv = v; if (wh && u < 0.6) vv = v * 1.16 - 0.01; if (sp.snout === 'short' && u > 0.6) vv *= 1.12; return [uu, vv]; };
  return { top: HEAD_BASE.top.map(f), jaw: HEAD_BASE.jaw.map(f), tipU: 0.45 + 0.6 * sl, eye: f([0.44, -0.19]) };
}
/* draws a head with its horns, crest, eye, teeth and open jaw; returns the mouth point and breath direction in card units */
function drawHead(x, H, sp, o) {
  const S = sp.S, s = H.s, a = H.a, d = sp.dir, hs = headShape(sp), j = o.jaw == null ? sp.jaw : o.jaw;
  const ca = Math.cos(a), sa = Math.sin(a);
  const W = (u, v) => [H.x + d * s * (u * ca - v * sa), H.y + s * (u * sa + v * ca)];
  const lz = [-LX * d, -LY], lh = [lz[0] * ca + lz[1] * sa, -lz[0] * sa + lz[1] * ca];
  x.save(); x.translate(H.x, H.y); x.scale(d * s, s); x.rotate(a);
  const u = 1 / s, hornSt = { col: S.horn, shade: dk(S.horn, 0.5), hi: '#ffffff', line: S.line, rim: S.rim, belly: S.belly, scaleA: 0 };
  const LT = { lx: -lh[0], ly: -lh[1], u };
  const horns = (far) => {
    const hl = sp.hornLen, dx = far ? 0.06 : 0, dy = far ? -0.03 : 0, k = far ? 0.85 : 1;
    const st = far ? Object.assign({}, hornSt, { col: dk(S.horn, 0.25), shade: dk(S.horn, 0.6) }) : hornSt;
    const tube = (ctrl, ws) => {
      const pts = spline(ctrl.map(([px, py]) => [px + dx, py + dy]), 8), wd = warr(ws.map(w => w * k), pts.length);
      const TT = drawTube(x, pts, wd, st, Object.assign({ scales: false, rimA: 0.5, lw: 0.5, core: true }, LT));
      x.save(); pathPts(x, TT.poly); x.clip(); x.lineWidth = 0.012; x.strokeStyle = hexA(dk(S.horn, 0.6), far ? 0.3 : 0.45);
      for (let i = 2; i < pts.length - 3; i += 2) { const [nx, ny] = TT.N[i], w = wd[i] * 1.1, p = pts[i]; x.beginPath(); x.moveTo(p[0] + nx * w, p[1] + ny * w); x.quadraticCurveTo(p[0] + TT.N[i][2] * w * 0.3, p[1] + TT.N[i][3] * w * 0.3, p[0] - nx * w, p[1] - ny * w); x.stroke(); }
      x.restore();
    };
    if (sp.horn === 'swept') tube([[0.14, -0.22], [-0.08, -0.4], [-0.34 * hl - 0.04, -0.5 - 0.05 * hl], [-0.62 * hl, -0.5 - 0.12 * hl]], [0.075, 0.055, 0.03, 0.006]);
    else if (sp.horn === 'spike') tube([[0.16, -0.24], [0.06, -0.48 * hl - 0.04], [-0.02, -0.72 * hl]], [0.07, 0.04, 0.006]);
    else if (sp.horn === 'curl') tube([[0.12, -0.22], [-0.06, -0.36], [-0.2, -0.26], [-0.16, -0.1], [-0.04, -0.12 + 0.04 * hl]], [0.085, 0.07, 0.055, 0.035, 0.008]);
    else if (sp.horn === 'crescent') tube([[0.16, -0.22], [0.02, -0.44], [0.12, -0.66 * hl], [0.3, -0.72 * hl]], [0.07, 0.05, 0.03, 0.006]);
    else if (sp.horn === 'antler') { tube([[0.14, -0.22], [0.0, -0.46], [-0.18, -0.66 * hl], [-0.34, -0.78 * hl]], [0.06, 0.045, 0.03, 0.008]); tube([[0.0, -0.45], [0.14, -0.62 * hl], [0.2, -0.74 * hl]], [0.035, 0.022, 0.006]); tube([[-0.16, -0.64 * hl], [-0.12, -0.84 * hl]], [0.025, 0.006]); }
    else if (sp.horn === 'crown') { for (let i = 0; i < 5; i++) { const bx = 0.04 + i * 0.09, by = -0.24 - Math.sin(i / 4 * Math.PI) * 0.06; tube([[bx, by + 0.02], [bx - 0.05, by - 0.16 * hl - (i === 2 ? 0.08 : 0)]], [0.035, 0.005]); } }
    else if (sp.horn === 'nub') tube([[0.18, -0.24], [0.14, -0.36]], [0.06, 0.02]);
    else if (sp.horn === 'ram') tube([[0.14, -0.22], [-0.06, -0.42], [-0.3, -0.38], [-0.36, -0.14], [-0.2, 0.03], [-0.04, -0.02]], [0.11, 0.1, 0.085, 0.07, 0.05, 0.016]);
    else if (sp.horn === 'twin') { tube([[0.14, -0.22], [-0.08, -0.4], [-0.34 * hl - 0.04, -0.5 - 0.05 * hl], [-0.6 * hl, -0.5 - 0.12 * hl]], [0.07, 0.05, 0.028, 0.006]); tube([[0.26, -0.26], [0.2, -0.42 * hl], [0.12, -0.52 * hl]], [0.05, 0.03, 0.005]); }
    else if (sp.horn === 'blade') tube([[0.12, -0.22], [-0.12, -0.34], [-0.42 * hl, -0.3], [-0.66 * hl, -0.16]], [0.1, 0.075, 0.04, 0.005]);
    else if (sp.horn === 'hook') tube([[0.2, -0.24], [0.24, -0.44 * hl], [0.4, -0.56 * hl], [0.5, -0.46 * hl]], [0.07, 0.05, 0.03, 0.006]);
    else if (sp.horn === 'fin') { const pts = [[0.12, -0.24], [-0.05, -0.52 * hl], [-0.3, -0.42 * hl], [-0.12, -0.2]]; pathPts(x, closedSpline(pts, 6)); const g = x.createLinearGradient(0, -0.2, -0.2, -0.5); g.addColorStop(0, hexA(S.mem, 0.95)); g.addColorStop(1, hexA(lt(S.glow, 0.3), 0.75)); x.fillStyle = g; x.fill(); x.lineWidth = 0.02; x.strokeStyle = S.line; x.stroke(); }
  };
  horns(true);
  if (sp.crest === 'frill' || sp.crest === 'spines' || sp.crest === 'bigfrill') {
    const big = sp.crest === 'bigfrill', n = big ? 8 : 5, pts = [];
    for (let i = 0; i < n; i++) { const an = Math.PI * (big ? 0.5 + i * 0.12 : 0.62 + i * 0.13), L2 = (sp.crest === 'spines' ? 0.42 : big ? 0.62 : 0.36) * (1 + (i % 2) * 0.25); pts.push([0.04 + Math.cos(an) * L2, -0.02 + Math.sin(an) * L2 * 0.9 + 0.12]); }
    if (sp.crest !== 'spines') {
      x.beginPath(); x.moveTo(0.1, -0.2); for (let i = 0; i < n; i++) { const pp = pts[i], q = pts[i + 1] || [0.0, 0.16]; x.lineTo(pp[0], pp[1]); x.quadraticCurveTo((pp[0] + q[0]) / 2 + 0.06, (pp[1] + q[1]) / 2 + 0.02, q[0], q[1]); } x.closePath();
      const g = x.createRadialGradient(0.05, 0, 0.05, 0.05, 0, 0.45); g.addColorStop(0, hexA(S.mem, 0.95)); g.addColorStop(1, hexA(lt(S.glow, 0.2), 0.85)); x.fillStyle = g; x.fill(); x.lineWidth = 0.02; x.strokeStyle = S.line; x.stroke();
    }
    x.strokeStyle = S.spike; x.lineCap = 'round';
    for (const pp of pts) { x.lineWidth = 0.035; x.beginPath(); x.moveTo(0.06, -0.02); x.lineTo(pp[0], pp[1]); x.stroke(); }
  }
  if (sp.crest === 'mane') {
    const R = rng(sp.c.seed + 5);
    for (let i = 0; i < 9; i++) { const bx = 0.3 - i * 0.05, by = -0.26 + i * 0.03, len = 0.3 + R() * 0.25; x.strokeStyle = i % 2 ? lt(S.mem, 0.3) : S.mem; x.lineWidth = 0.05; x.lineCap = 'round'; x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx - len * 0.6, by - 0.12 - R() * 0.1, bx - len, by + 0.04 + R() * 0.12); x.stroke(); }
  }
  /* lower jaw (rotated open) and the mouth */
  const hinge = [0.24, 0.06], jr = j * 0.95;
  const rot = ([pu, pv]) => { const dx = pu - hinge[0], dy = pv - hinge[1], cj = Math.cos(jr), sj = Math.sin(jr); return [hinge[0] + dx * cj - dy * sj, hinge[1] + dx * sj + dy * cj]; };
  const jaw = hs.jaw.map(rot);
  if (j > 0.06) {
    const upperLip = [[hs.tipU - 0.02, -0.01], [0.7, 0.03], [0.4, 0.05], [0.22, 0.06]], lowerLip = [jaw[0], jaw[1], jaw[2]];
    x.beginPath(); x.moveTo(upperLip[0][0], upperLip[0][1]); for (const pp of upperLip.slice(1)) x.lineTo(pp[0], pp[1]); for (let i = 0; i < 3; i++) x.lineTo(lowerLip[i][0], lowerLip[i][1]); x.closePath();
    const g = x.createLinearGradient(0.3, 0, 0.9, 0.1); g.addColorStop(0, '#1a0408'); g.addColorStop(1, sp.breath && sp.breath !== 'puff' ? lt(S.glow, 0.2) : '#7a1a22');
    x.fillStyle = g; x.fill();
    { const tg = x.createLinearGradient(0.3, 0.06, 0.7, 0.1); tg.addColorStop(0, '#6a1424'); tg.addColorStop(1, '#c84a5a'); x.fillStyle = tg; ell(x, 0.5, 0.09 + j * 0.06, 0.2, 0.04 + j * 0.03, jr * 0.6); x.fill(); }
    x.fillStyle = '#f8f2e0';
    for (let i = 0; i < 6; i++) { const t = 0.3 + i * 0.11, ux = hinge[0] + (hs.tipU - 0.06 - hinge[0]) * t / 0.85; x.beginPath(); x.moveTo(ux - 0.022, 0.03); x.lineTo(ux, 0.03 + 0.06 + (i === 4 ? 0.03 : 0)); x.lineTo(ux + 0.022, 0.03); x.fill(); }
    for (let i = 0; i < 5; i++) { const t = 0.25 + i * 0.14, pp = rot([0.3 + t * 0.6, 0.075]); x.save(); x.translate(pp[0], pp[1]); x.rotate(jr); x.beginPath(); x.moveTo(-0.02, 0); x.lineTo(0, -0.05 - (i === 3 ? 0.025 : 0)); x.lineTo(0.02, 0); x.fill(); x.restore(); }
  }
  const jawPts = closedSpline(jaw, 5);
  const headSt = S;
  const shadeShape = (pts) => {
    pathPts(x, pts); x.fillStyle = S.shade; x.fill();
    x.save(); pathPts(x, pts); x.clip();
    const bb = bboxOf(pts), cx = (bb[0] + bb[2]) / 2 + lh[0] * 0.16, cy = (bb[1] + bb[3]) / 2 + lh[1] * 0.12, r = Math.max(bb[2] - bb[0], bb[3] - bb[1]) * 0.62;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, S.col); g.addColorStop(0.62, S.col); g.addColorStop(1, hexA(S.col, 0)); x.fillStyle = g; x.fillRect(bb[0] - 0.2, bb[1] - 0.2, bb[2] - bb[0] + 0.4, bb[3] - bb[1] + 0.4);
    if (S.scalePat) { x.globalAlpha = S.scaleA * 0.8; x.fillStyle = S.headPat; x.fillRect(bb[0] - 0.2, bb[1] - 0.2, bb[2] - bb[0] + 0.4, bb[3] - bb[1] + 0.4); x.globalAlpha = 1; }
    const hx2 = cx + lh[0] * r * 0.45, hy2 = cy + lh[1] * r * 0.45, g2 = x.createRadialGradient(hx2, hy2, 0, hx2, hy2, r * 0.6); g2.addColorStop(0, hexA(S.hi, 0.5)); g2.addColorStop(1, hexA(S.hi, 0)); x.fillStyle = g2; x.fillRect(bb[0] - 0.2, bb[1] - 0.2, bb[2] - bb[0] + 0.4, bb[3] - bb[1] + 0.4);
    rimLight(x, pts, S.rim, 0.85, 0.06, -lh[0], -lh[1]);
    x.restore();
    pathPts(x, pts); x.lineWidth = 0.022; x.strokeStyle = S.line; x.lineJoin = 'round'; x.stroke();
  };
  shadeShape(jawPts);
  const skull = closedSpline(hs.top.concat([[hs.tipU - 0.04, 0.03], [0.66, 0.05], [0.36, 0.08], [0.16, 0.1], [0.0, 0.08], [-0.06, -0.06]]), 5);
  shadeShape(skull);
  /* jaw muscle bulging over the hinge, a cheekbone ridge, the lip line and skin folds at the corner of the mouth */
  x.save(); pathPts(x, skull); x.clip();
  { const mx = 0.2, my = 0.0, g = x.createRadialGradient(mx - lh[0] * 0.04, my - lh[1] * 0.04, 0.01, mx, my, 0.17); g.addColorStop(0, hexA(lt(S.col, 0.28), 0.75)); g.addColorStop(0.55, hexA(S.col, 0.35)); g.addColorStop(1, hexA(S.col, 0)); x.fillStyle = g; ell(x, mx, my, 0.17, 0.13, -0.2); x.fill();
    x.strokeStyle = hexA(dk(S.col, 0.62), 0.45); x.lineWidth = 0.018; x.beginPath(); x.arc(mx + 0.01, my + 0.01, 0.12, 0.25 * Math.PI, 0.95 * Math.PI); x.stroke(); }
  x.lineCap = 'round'; x.strokeStyle = hexA(dk(S.col, 0.6), 0.22); x.lineWidth = 0.012; x.beginPath(); x.moveTo(0.12, -0.05); x.quadraticCurveTo(0.34, -0.08, 0.56, -0.06); x.stroke();
  x.restore();
  if (j <= 0.06) { x.strokeStyle = hexA(dk(S.col, 0.75), 0.75); x.lineWidth = 0.02; x.beginPath(); x.moveTo(0.22, 0.07); x.quadraticCurveTo(0.6, 0.06, hs.tipU - 0.04, 0.025); x.stroke(); }
  /* a closed mouth shows the teeth along the jaw line instead of lips; a single crease at the hinge */
  if (j <= 0.06) { const n = 10, t0 = [0.24, 0.066], t1 = [hs.tipU - 0.05, 0.03];
    for (let k = 0; k < n; k++) { const f = k / (n - 1), tx = lerp(t0[0], t1[0], f), ty = lerp(t0[1], t1[1], f), th = (k % 3 === 1 ? 0.05 : 0.032) * (1 - f * 0.3), tw = 0.013;
      x.beginPath(); x.moveTo(tx - tw, ty - 0.004); x.quadraticCurveTo(tx - tw * 0.2, ty + th * 0.6, tx + tw * 0.15, ty + th); x.quadraticCurveTo(tx + tw * 0.4, ty + th * 0.4, tx + tw, ty - 0.004); x.closePath();
      const tg = x.createLinearGradient(tx, ty, tx, ty + th); tg.addColorStop(0, '#d8ccb4'); tg.addColorStop(1, '#fffaf0'); x.fillStyle = tg; x.fill(); x.lineWidth = 0.006; x.strokeStyle = 'rgba(40,24,16,0.55)'; x.stroke(); } }
  x.strokeStyle = hexA(dk(S.col, 0.7), 0.4); x.lineWidth = 0.012; x.beginPath(); x.arc(0.21, 0.07, 0.04, Math.PI * 0.6, Math.PI * 1.15); x.stroke();
  {
    const brow = [[0.2, -0.3], [0.36, -0.36], [0.54, -0.29], [0.62, -0.2], [0.46, -0.215], [0.3, -0.235]];
    pathPts(x, closedSpline(brow, 4)); const bg2 = x.createLinearGradient(0.3, -0.36, 0.4, -0.2); bg2.addColorStop(0, lt(S.col, 0.25)); bg2.addColorStop(1, dk(S.col, 0.55)); x.fillStyle = bg2; x.fill(); x.lineWidth = 0.035; x.strokeStyle = S.line; x.stroke();
    ell(x, 0.26, 0.02, 0.13, 0.075, -0.2); x.fillStyle = hexA(S.belly, 0.28); x.fill();
    x.strokeStyle = hexA(dk(S.col, 0.7), 0.6); x.lineWidth = 0.02; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0.62 + i * 0.09, -0.17 + i * 0.012); x.lineTo(0.66 + i * 0.09, -0.12 + i * 0.012); x.stroke(); }
  }
  if (sp.bony) { x.fillStyle = 'rgba(20,30,24,0.55)'; ell(x, 0.7, -0.09, 0.1, 0.04, -0.1); x.fill(); }
  /* brow, eye, nostril */
  const [ex, ey] = hs.eye, er = sp.plan === 'whelp' ? 0.056 : 0.048;
  x.beginPath(); x.moveTo(ex - er * 2.4, ey - er * 0.2); x.quadraticCurveTo(ex, ey - er * 2.6, ex + er * 2.2, ey - er * 1.1); x.lineTo(ex + er * 1.6, ey - er * 0.5); x.quadraticCurveTo(ex, ey - er * 1.5, ex - er * 2.4, ey - er * 0.2); x.fillStyle = dk(S.col, 0.55); x.fill();
  ell(x, ex, ey + er * 0.2, er * 2.1, er * 1.3); x.fillStyle = 'rgba(0,0,0,0.4)'; x.fill();
  x.save(); x.translate(ex, ey); x.rotate(-0.3);
  if (sp.bony) { ell(x, 0, 0, er * 1.4, er * 1.1); x.fillStyle = '#0a1210'; x.fill(); }
  /* a narrow almond eye, deep under the brow: a lit iris with a dark rim and a thin slit pupil */
  ell(x, 0, 0, er * 1.3, er * 0.5);
  const eg = x.createRadialGradient(er * 0.1, er * 0.1, 0, 0, 0, er * 1.25); eg.addColorStop(0, lt(S.eye, 0.3)); eg.addColorStop(0.45, S.eye); eg.addColorStop(1, dk(S.eye, 0.65)); x.fillStyle = eg; x.fill();
  x.lineWidth = 0.025; x.strokeStyle = '#140a08'; x.stroke();
  ell(x, 0, 0, er * 1.0, er * 0.46); x.strokeStyle = hexA(dk(S.eye, 0.55), 0.6); x.lineWidth = 0.012; x.stroke();
  ell(x, er * 0.1, 0, er * 0.085, er * 0.5); x.fillStyle = '#0a0606'; x.fill();
  x.beginPath(); x.ellipse(0, -er * 0.1, er * 1.55, er * 0.85, 0, Math.PI * 1.08, Math.PI * 1.92); x.strokeStyle = hexA(dk(S.col, 0.75), 0.9); x.lineWidth = 0.022; x.stroke();
  x.beginPath(); x.ellipse(0, er * 0.05, er * 1.45, er * 0.8, 0, Math.PI * 0.12, Math.PI * 0.88); x.strokeStyle = hexA(lt(S.col, 0.45), 0.55); x.lineWidth = 0.014; x.stroke();
  ell(x, -er * 0.5, -er * 0.22, er * 0.1, er * 0.06); x.fillStyle = 'rgba(255,255,255,0.7)'; x.fill();
  x.beginPath(); x.ellipse(0, -er * 0.32, er * 1.45, er * 0.5, 0, Math.PI * 1.05, Math.PI * 1.95); x.strokeStyle = 'rgba(10,6,8,0.55)'; x.lineWidth = er * 0.35; x.stroke();
  x.restore();
  ell(x, hs.tipU - 0.08, -0.07, 0.03, 0.014, -0.4); x.fillStyle = '#140808'; x.fill();
  if (sp.cid === 'ember' || sp.breath === 'puff') { x.save(); x.globalAlpha = 0.5; for (let i = 0; i < 4; i++) { ell(x, hs.tipU + 0.04 + i * 0.07, -0.12 - i * 0.06, 0.04 + i * 0.025, 0.035 + i * 0.02); x.fillStyle = sp.cid === 'ember' ? 'rgba(90,80,90,0.7)' : 'rgba(230,236,240,0.7)'; x.fill(); } x.restore(); }
  /* cheek and jaw spikes */
  if (sp.r >= 2 || sp.plan === 'behemoth') { x.fillStyle = S.spike; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(0.1 - i * 0.02, 0.0 + i * 0.07); x.lineTo(-0.12 - i * 0.04, 0.04 + i * 0.1); x.lineTo(0.06 - i * 0.02, 0.05 + i * 0.07); x.fill(); } }
  if (sp.serpentWhisk) { x.strokeStyle = lt(S.mem, 0.2); x.lineWidth = 0.025; x.lineCap = 'round'; for (const k of [0, 1]) { x.beginPath(); x.moveTo(hs.tipU - 0.06, -0.02 + k * 0.05); x.bezierCurveTo(hs.tipU + 0.15, 0.1 + k * 0.1, hs.tipU - 0.1, 0.35 + k * 0.05, hs.tipU + 0.2, 0.55 + k * 0.1); x.stroke(); } }
  horns(false);
  x.restore();
  /* eye glow in card space */
  const ep = W(ex, ey);
  if (sp.r >= 2 || sp.bony) glow2(x, ep[0], ep[1], s * 0.28, S.eye, sp.r >= 4 ? 0.8 : 0.5);
  const mouth = W(hs.tipU - 0.06, 0.03 + j * 0.25), ba = a + j * 0.45;
  return { mouth, dir: [d * Math.cos(ba), Math.sin(ba)], eye: ep };
}

/* ---------- wings ---------- */
function drawWing(x, w, sp, far) {
  const S = sp.S, type = sp.wing, u = w.u || 1;
  const sh = far ? 0.25 : 0, memCol = far ? dk(S.mem, 0.3) : S.mem;
  const pts = [w.root, w.elbow, w.wrist];
  const edge = [];
  const tips = w.tips;
  edge.push(w.wrist);
  for (let i = 0; i < tips.length; i++) {
    const a = i ? tips[i - 1] : w.wrist, b = tips[i];
    if (i) { const deep = type === 'tatter' ? 0.42 : type === 'scythe' ? 0.48 : type === 'broad' || type === 'moth' ? 0.12 : type === 'feather' || type === 'leaf' ? 0.12 : 0.3; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; edge.push([mx + (w.wrist[0] - mx) * deep, my + (w.wrist[1] - my) * deep, 1]); }
    edge.push(b);
  }
  const lastT = tips[tips.length - 1], mx = (lastT[0] + w.trail[0]) / 2, my = (lastT[1] + w.trail[1]) / 2;
  edge.push([mx + (w.wrist[0] - mx) * 0.22, my + (w.wrist[1] - my) * 0.22, 1]);
  edge.push(w.trail);
  const mem = () => {
    x.beginPath(); x.moveTo(w.root[0], w.root[1]); x.lineTo(w.elbow[0], w.elbow[1]); x.lineTo(w.wrist[0], w.wrist[1]);
    for (let i = 1; i < edge.length; i++) { const e = edge[i]; if (e[2]) { const nx = edge[i + 1]; x.quadraticCurveTo(e[0], e[1], nx[0], nx[1]); i++; } else x.lineTo(e[0], e[1]); }
    x.closePath();
  };
  if (type === 'feather' || type === 'leaf') {
    /* real feathers in three layers: long primaries splayed from the hand, secondaries along the forearm, and two rows
       of small rounded coverts over the arm; each feather has a curved shaft, two vanes, a soft shadow and a few splits */
    const leaf = type === 'leaf', fc = leaf ? mix(S.mem, '#4aa83a', 0.55) : lt(S.mem, 0.3), dc = far ? dk(fc, 0.35) : fc;
    const R = rng(sp.c.seed + (far ? 71 : 37));
    const arm = [w.root, w.elbow, w.wrist], edgeP = edge.filter(e => !e[2]);
    const along = (pts, t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i; return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; };
    const feather = (b0, e0, wd2, col2, alpha) => {
      const dx = e0[0] - b0[0], dy = e0[1] - b0[1], L2 = Math.hypot(dx, dy), an = Math.atan2(dy, dx), bend = (R() - 0.5) * 0.12 + (leaf ? 0 : 0.06);
      x.save(); x.translate(b0[0], b0[1]); x.rotate(an);
      const shape = () => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L2 * 0.3, -wd2 * 1.05, L2 * 0.75, -wd2 * (leaf ? 1.1 : 0.95) + bend * L2, L2, bend * L2 * 0.6); x.bezierCurveTo(L2 * 0.78, wd2 * (leaf ? 1.1 : 0.7) + bend * L2, L2 * 0.32, wd2 * 0.8, 0, 0); x.closePath(); };
      x.save(); x.translate(0.5 * u, 0.7 * u); shape(); x.fillStyle = hexA('#0a0614', 0.22 * alpha); x.fill(); x.restore();
      shape(); const g = x.createLinearGradient(0, -wd2, L2 * 0.4, wd2); g.addColorStop(0, hexA(lt(col2, 0.35), alpha)); g.addColorStop(0.5, hexA(col2, alpha)); g.addColorStop(1, hexA(dk(col2, 0.35), alpha));
      x.fillStyle = g; x.fill();
      const g2 = x.createLinearGradient(0, 0, L2, 0); g2.addColorStop(0, hexA(dk(col2, 0.4), 0.45 * alpha)); g2.addColorStop(0.5, hexA(dk(col2, 0.4), 0)); x.fillStyle = g2; x.fill();
      if (S.ftip) { const g3 = x.createLinearGradient(0, 0, L2, 0); g3.addColorStop(0.25, hexA(S.ftip, 0)); g3.addColorStop(0.8, hexA(S.ftip, 0.75 * alpha)); g3.addColorStop(1, hexA('#fff6c8', 0.9 * alpha)); x.fillStyle = g3; x.fill(); }
      x.lineWidth = 0.22 * u; x.strokeStyle = hexA(dk(col2, 0.62), 0.75 * alpha); x.stroke();
      x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L2 * 0.55, bend * L2 * 0.2, L2 * 0.97, bend * L2 * 0.55); x.strokeStyle = hexA(leaf ? lt(col2, 0.4) : '#fff8ee', 0.55 * alpha); x.lineWidth = 0.28 * u; x.stroke();
      x.lineWidth = 0.14 * u; x.strokeStyle = hexA(dk(col2, 0.5), 0.5 * alpha);
      for (let k = 0; k < (leaf ? 4 : 2); k++) { const t = 0.35 + k * (leaf ? 0.15 : 0.25) + R() * 0.08, side = k % 2 ? 1 : -1; x.beginPath(); x.moveTo(L2 * t, bend * L2 * t * 0.4); x.lineTo(L2 * (t + 0.08), side * wd2 * 0.8 + bend * L2 * t); x.stroke(); }
      x.restore();
    };
    /* a soft underside so gaps between feathers read as shadow, not holes */
    mem(); x.fillStyle = hexA(dk(dc, 0.45), 0.55); x.fill();
    const prim = 9, sec = 8;
    for (let i = 0; i < prim; i++) { const t = i / (prim - 1) * 0.55, e0 = along(edgeP, t), b0 = [lerp(w.wrist[0], w.elbow[0], 0.05 + t * 0.4), lerp(w.wrist[1], w.elbow[1], 0.05 + t * 0.4)], ext = 1.06 + R() * 0.1; feather(b0, [b0[0] + (e0[0] - b0[0]) * ext, b0[1] + (e0[1] - b0[1]) * ext], (2.4 + R() * 0.6) * u, mix(dc, '#ffffff', i % 2 ? 0.06 : 0), 1); }
    for (let i = 0; i < sec; i++) { const t = 0.55 + i / (sec - 1) * 0.45, e0 = along(edgeP, t), b0 = along(arm, 1 - (0.15 + i / (sec - 1) * 0.8)), ext = 1.02 + R() * 0.08; feather(b0, [b0[0] + (e0[0] - b0[0]) * ext, b0[1] + (e0[1] - b0[1]) * ext], (2.6 + R() * 0.5) * u, mix(dc, '#000000', 0.06), 1); }
    for (const [row, len, n] of [[0.32, 0.34, 12], [0.14, 0.24, 13]]) for (let i = 0; i < n; i++) { const t = i / (n - 1), a0 = along(arm, 1 - t), e0 = along(edgeP, Math.min(1, t * 0.95 + 0.04)), bx = lerp(a0[0], e0[0], row * 0.3), by = lerp(a0[1], e0[1], row * 0.3), ex2 = lerp(a0[0], e0[0], row + len * 0.5), ey2 = lerp(a0[1], e0[1], row + len * 0.5); feather([bx, by], [ex2, ey2], (1.9 + R() * 0.4) * u, lt(dc, 0.08 + row * 0.2), 1); }
  } else {
    /* membranes: each panel between two fingers billows, so it darkens into the fold at each bone and catches the light
       in the middle; light shines through the thin skin and veins branch out from the bones */
    const memMain = type === 'crystal' ? lt(S.glow, 0.15) : memCol;
    mem(); x.fillStyle = hexA(memMain, type === 'crystal' ? (far ? 0.45 : 0.62) : (far ? 0.9 : 0.86)); x.fill();
    x.save(); mem(); x.clip();
    const fingers = [w.root].concat(tips), R = rng(Math.round(w.wrist[0] * 13 + w.wrist[1] * 7));
    const panelEdges = [];
    for (let i = 0; i < tips.length; i++) panelEdges.push([tips[i], tips[i + 1] || w.trail]);
    for (const [a1, b1] of panelEdges) {
      const ma = [lerp(w.wrist[0], a1[0], 0.55), lerp(w.wrist[1], a1[1], 0.55)], mb = [lerp(w.wrist[0], b1[0], 0.55), lerp(w.wrist[1], b1[1], 0.55)];
      const g = x.createLinearGradient(ma[0], ma[1], mb[0], mb[1]);
      g.addColorStop(0, hexA(dk(memMain, 0.5), far ? 0.4 : 0.55)); g.addColorStop(0.18, hexA(dk(memMain, 0.25), 0.2)); g.addColorStop(0.45, hexA(lt(memMain, 0.25), far ? 0.1 : 0.22)); g.addColorStop(0.8, hexA(memMain, 0)); g.addColorStop(1, hexA(dk(memMain, 0.45), far ? 0.3 : 0.42));
      x.fillStyle = g; x.beginPath(); x.moveTo(w.wrist[0], w.wrist[1]); x.lineTo(a1[0], a1[1]); x.lineTo(b1[0], b1[1]); x.closePath(); x.fill();
      const cx = (w.wrist[0] + a1[0] + b1[0]) / 3, cy = (w.wrist[1] + a1[1] + b1[1]) / 3, rr = Math.hypot(a1[0] - b1[0], a1[1] - b1[1]) * 0.7;
      x.globalCompositeOperation = 'lighter'; const sg = x.createRadialGradient(cx, cy, 0, cx, cy, rr); sg.addColorStop(0, hexA(mix(lt(S.glow, 0.2), '#ffb070', 0.5), far ? 0.06 : 0.16)); sg.addColorStop(1, hexA('#ff9050', 0)); x.fillStyle = sg; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); x.globalCompositeOperation = 'source-over';
    }
    { const ag = x.createLinearGradient(w.elbow[0], w.elbow[1], w.trail[0], w.trail[1]); ag.addColorStop(0, hexA(dk(memMain, 0.5), 0.5)); ag.addColorStop(0.4, hexA(lt(memMain, 0.2), 0.16)); ag.addColorStop(1, hexA(dk(memMain, 0.4), 0.3)); x.fillStyle = ag; x.beginPath(); x.moveTo(w.root[0], w.root[1]); x.lineTo(w.elbow[0], w.elbow[1]); x.lineTo(w.wrist[0], w.wrist[1]); x.lineTo(w.trail[0], w.trail[1]); x.closePath(); x.fill(); }
    /* veins branching from the finger bones */
    x.lineCap = 'round';
    for (const tp of fingers.slice(1)) for (let k = 1; k < 4; k++) {
      const t = k / 4 + (R() - 0.5) * 0.08, bx = lerp(w.wrist[0], tp[0], t), by = lerp(w.wrist[1], tp[1], t), side = R() < 0.5 ? 1 : -1, dx = tp[0] - w.wrist[0], dy = tp[1] - w.wrist[1], dl = Math.hypot(dx, dy) || 1, nx = -dy / dl * side, ny = dx / dl * side, L2 = dl * (0.12 + R() * 0.12);
      const ex2 = bx + nx * L2 + dx / dl * L2 * 0.5, ey2 = by + ny * L2 + dy / dl * L2 * 0.5;
      x.strokeStyle = hexA(dk(memMain, 0.6), far ? 0.25 : 0.45); x.lineWidth = 0.34 * u; x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx + nx * L2 * 0.5, by + ny * L2 * 0.5, ex2, ey2); x.stroke();
      x.strokeStyle = hexA(dk(memMain, 0.6), far ? 0.15 : 0.3); x.lineWidth = 0.2 * u; x.beginPath(); x.moveTo(lerp(bx, ex2, 0.6), lerp(by, ey2, 0.6)); x.lineTo(lerp(bx, ex2, 0.6) + dx / dl * L2 * 0.5 - nx * L2 * 0.2, lerp(by, ey2, 0.6) + dy / dl * L2 * 0.5 - ny * L2 * 0.2); x.stroke();
    }
    if (type === 'crystal') {
      x.strokeStyle = hexA('#ffffff', 0.55); x.lineWidth = 0.35 * u;
      for (let i = 1; i < edge.length; i++) { const e = edge[i]; x.beginPath(); x.moveTo(w.wrist[0], w.wrist[1]); x.lineTo(e[0], e[1]); x.stroke(); }
    }
    if (type === 'moth') for (const [a1, b1] of panelEdges) { const cx = lerp(w.wrist[0], (a1[0] + b1[0]) / 2, 0.62), cy = lerp(w.wrist[1], (a1[1] + b1[1]) / 2, 0.62), rr = Math.hypot(a1[0] - b1[0], a1[1] - b1[1]) * 0.18; for (const [k, c2] of [[1, dk(memMain, 0.55)], [0.68, lt(S.glow, 0.25)], [0.38, '#140a14']]) { ell(x, cx, cy, rr * k, rr * k * 0.8); x.fillStyle = hexA(c2, far ? 0.4 : 0.8); x.fill(); } }
    if (type === 'tatter' || type === 'bone') { const R2 = rng(Math.round(w.wrist[0] * 7)); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 7; i++) { const e = edge[1 + Math.floor(R2() * (edge.length - 2))]; ell(x, lerp(w.wrist[0], e[0], 0.62 + R2() * 0.3), lerp(w.wrist[1], e[1], 0.62 + R2() * 0.3), (1 + R2() * 1.8) * u, (0.6 + R2() * 1.3) * u, R2() * 3); x.fill(); } x.globalCompositeOperation = 'source-over'; }
    x.restore();
    /* the trailing edge is a little thicker and darker */
    mem(); x.lineWidth = 0.5 * u; x.strokeStyle = hexA(dk(memMain, 0.62), far ? 0.5 : 0.75); x.stroke();
  }
  const boneSt = far ? Object.assign({}, S, { col: dk(S.col, 0.3), shade: dk(S.col, 0.65) }) : S;
  const arm = spline(pts, 6);
  drawTube(x, arm, warr([2.3 * u, 1.9 * u, 1.4 * u], arm.length), boneSt, { scales: false, u, rimA: far ? 0 : 0.6 });
  if (type !== 'feather' && type !== 'leaf') for (const tp of tips) {
    const f = spline([w.wrist, [lerp(w.wrist[0], tp[0], 0.5) + 0.8 * u, lerp(w.wrist[1], tp[1], 0.5) - 0.8 * u], tp], 5), bs2 = type === 'crystal' ? Object.assign({}, boneSt, { col: '#ffffff', shade: lt(S.glow, 0.1), hi: '#ffffff' }) : boneSt;
    drawTube(x, f, warr([1.05 * u, 0.62 * u, 0.2 * u], f.length), bs2, { scales: false, u, rimA: 0, lw: 0.4, gloss: false });
    for (const t of [0.33, 0.66]) { const p = f[Math.round(t * (f.length - 1))], r = (1.05 - t * 0.8) * u * 0.85; ell(x, p[0], p[1], r, r * 0.85); const g = x.createRadialGradient(p[0] - r * 0.3, p[1] - r * 0.3, 0, p[0], p[1], r); g.addColorStop(0, lt(bs2.col, 0.3)); g.addColorStop(1, bs2.shade); x.fillStyle = g; x.fill(); }
  }
  const cl = w.wrist;
  x.beginPath(); x.moveTo(cl[0] - 0.6 * u, cl[1]); x.quadraticCurveTo(cl[0] + 1.6 * u * sp.dir, cl[1] - 2.8 * u, cl[0] + 2.6 * u * sp.dir, cl[1] - 1.4 * u); x.lineTo(cl[0] + 0.6 * u, cl[1] + 0.6 * u); x.closePath();
  x.fillStyle = S.claw; x.fill(); x.lineWidth = 0.3 * u; x.strokeStyle = S.line; x.stroke();
  void sh;
}

/* ---------- legs, feet, tail tips ---------- */
function drawLeg(x, ctrl, ws, sp, far, u) {
  const S = far ? Object.assign({}, sp.S, { col: dk(sp.S.col, 0.28), shade: dk(sp.S.col, 0.66), hi: sp.S.col }) : sp.S;
  ws = ws.map((w, i) => i === 1 ? w * 0.9 : i === 2 ? w * 0.86 : w);
  const pts = spline(ctrl, 6), wd = warr(ws, pts.length);
  const knob = (p, r, a) => { const g = x.createRadialGradient(p[0] - LX * r * 0.4, p[1] - LY * r * 0.4, 0, p[0], p[1], r); g.addColorStop(0, hexA(lt(S.col, 0.35), a)); g.addColorStop(0.6, hexA(S.col, a * 0.5)); g.addColorStop(1, hexA(S.col, 0)); x.fillStyle = g; x.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); };
  if (!far) {
    /* the big muscle where the leg meets the body, shaded as a rounded mass with a soft edge and a shadow beneath */
    const h = ctrl[0], k1 = ctrl[1], an = Math.atan2(k1[1] - h[1], k1[0] - h[0]), mr = ws[0] * 1.3;
    x.save(); x.translate(h[0], h[1]); x.rotate(an);
    ell(x, mr * 0.3, 0, mr * 1.05, mr * 0.82); x.fillStyle = S.shade; x.fill();
    const g = x.createRadialGradient(-mr * 0.1 - LX * mr * 0.3, -LY * mr * 0.3, mr * 0.05, mr * 0.2, 0, mr * 1.05); g.addColorStop(0, lt(S.col, 0.18)); g.addColorStop(0.55, S.col); g.addColorStop(0.85, dk(S.col, 0.25)); g.addColorStop(1, hexA(S.shade, 0));
    x.fillStyle = g; ell(x, mr * 0.3, 0, mr * 1.05, mr * 0.82); x.fill();
    x.globalAlpha = S.scaleA * 0.6; x.fillStyle = S.scalePat || 'rgba(0,0,0,0)'; ell(x, mr * 0.3, 0, mr * 1.0, mr * 0.78); x.fill(); x.globalAlpha = 1;
    x.beginPath(); x.ellipse(mr * 0.3, 0, mr * 1.05, mr * 0.82, 0, 0.1 * Math.PI, 0.9 * Math.PI); x.lineWidth = 0.3 * u; x.strokeStyle = S.line; x.stroke();
    x.restore();
  }
  drawTube(x, pts, wd, S, { u, rimA: far ? 0.2 : 0.75, scaleA: 0.8 });
  if (!far) {
    knob(ctrl[1], ws[1] * 1.05, 0.55); if (ctrl[2]) knob(ctrl[2], ws[2] * 1.0, 0.45);
    const tA = pts[Math.round(pts.length * 0.4)], tB = pts[Math.round(pts.length * 0.8)];
    x.lineCap = 'round'; x.strokeStyle = hexA(lt(S.col, 0.4), 0.35); x.lineWidth = 0.3 * u; x.beginPath(); x.moveTo(tA[0] - sp.dir * ws[2] * 0.45, tA[1]); x.quadraticCurveTo((tA[0] + tB[0]) / 2 - sp.dir * ws[2] * 0.7, (tA[1] + tB[1]) / 2, tB[0] - sp.dir * ws[3 > ws.length - 1 ? ws.length - 1 : 3] * 0.4, tB[1]); x.stroke();
  }
  const t = pts[pts.length - 1], d = sp.dir;
  const tw = ws[ws.length - 1];
  for (let k = 0; k < 3; k++) {
    const sx = t[0] + d * (k - 1) * tw * 0.35, sy = t[1] - tw * 0.2, ex2 = t[0] + d * (tw * (0.9 + k * 0.35) + 0.6 * u), ey2 = t[1] + tw * 0.35 - (1 - k) * 0.3 * u;
    const toe = [[sx, sy], [(sx + ex2) / 2, sy - tw * 0.15], [ex2, ey2]];
    drawTube(x, spline(toe, 4), warr([tw * 0.42, tw * 0.32, tw * 0.24], 9), S, { u, rimA: far ? 0 : 0.5, scales: false, lw: 0.22 });
    const bx = ex2, by = ey2;
    x.beginPath(); x.moveTo(bx - d * 0.2 * u, by - tw * 0.22); x.quadraticCurveTo(bx + d * tw * 0.7, by - tw * 0.25, bx + d * tw * 0.75, by + tw * 0.45); x.quadraticCurveTo(bx + d * tw * 0.3, by + tw * 0.05, bx - d * 0.1 * u, by + tw * 0.2); x.closePath();
    const g = x.createLinearGradient(bx, by - u, bx + d * tw, by + u); g.addColorStop(0, far ? dk(S.claw, 0.4) : lt(S.claw, 0.2)); g.addColorStop(1, '#2a2420');
    x.fillStyle = g; x.fill();
  }
}
function drawTailTip(x, p, t, sp, u) {
  const S = sp.S, type = sp.tail, an = Math.atan2(t[1], t[0]);
  x.save(); x.translate(p[0], p[1]); x.rotate(an); x.scale(u, u);
  const fillG = (c1, c2) => { const g = x.createLinearGradient(0, -4, 4, 4); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fill(); x.lineWidth = 0.4; x.strokeStyle = S.line; x.stroke(); };
  if (type === 'spade' || type === 'crescent') { x.beginPath(); x.moveTo(-1, 0); x.quadraticCurveTo(1, -4.5, 5.5, 0); x.quadraticCurveTo(1, 4.5, -1, 0); fillG(lt(S.spike, 0.3), dk(S.spike, 0.3)); }
  else if (type === 'club') { ell(x, 2, 0, 3, 2.6); fillG(lt(S.plate, 0.3), dk(S.plate, 0.4)); x.fillStyle = S.spike; for (let i = 0; i < 4; i++) { const a2 = i / 4 * Math.PI * 2 + 0.4; x.beginPath(); x.moveTo(2 + Math.cos(a2) * 2.2, Math.sin(a2) * 2); x.lineTo(2 + Math.cos(a2) * 4.4, Math.sin(a2) * 4); x.lineTo(2 + Math.cos(a2 + 0.5) * 2.2, Math.sin(a2 + 0.5) * 2); x.fill(); } }
  else if (type === 'spikes' || type === 'bolt') { for (const a2 of [-0.7, 0, 0.7]) { x.save(); x.rotate(a2); x.beginPath(); x.moveTo(0, -0.8); x.lineTo(5, 0); x.lineTo(0, 0.8); fillG(lt(S.spike, 0.4), dk(S.spike, 0.3)); x.restore(); } if (type === 'bolt') { x.globalCompositeOperation = 'lighter'; glow2(x, 3, 0, 5, S.glow, 0.6); } }
  else if (type === 'flame') { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, -1.4 + i * 0.4); x.quadraticCurveTo(3 + i, -3 - i * 0.5, 6.5 - i, 0); x.quadraticCurveTo(3, 2.4, 0, 1.2); const g = x.createLinearGradient(0, 0, 6, 0); g.addColorStop(0, hexA('#fff2a0', 0.9)); g.addColorStop(0.5, hexA(S.glow, 0.7)); g.addColorStop(1, hexA(S.glow, 0)); x.fillStyle = g; x.fill(); } }
  else if (type === 'crystal') { for (const [a2, l] of [[-0.5, 4], [0, 6], [0.5, 4]]) { x.save(); x.rotate(a2); x.beginPath(); x.moveTo(0, -1); x.lineTo(l * 0.7, -1.2); x.lineTo(l, 0); x.lineTo(l * 0.7, 1.2); x.lineTo(0, 1); fillG(hexA('#ffffff', 0.95), hexA(S.glow, 0.8)); x.restore(); } }
  else if (type === 'axe') { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(4, -6, 7, -5.5); x.quadraticCurveTo(5, 0, 7, 5.5); x.quadraticCurveTo(4, 6, 0, 0); fillG(lt(S.spike, 0.4), dk(S.spike, 0.35)); }
  else if (type === 'fan') { for (let i = -2; i <= 2; i++) { x.save(); x.rotate(i * 0.32); x.beginPath(); x.moveTo(0, -0.7); x.quadraticCurveTo(3.5, -1.5, 6.5, 0); x.quadraticCurveTo(3.5, 1.5, 0, 0.7); fillG(lt(S.mem, 0.3), dk(S.mem, 0.3)); x.restore(); } }
  else if (type === 'barb') { x.beginPath(); x.moveTo(-0.5, -1.4); x.quadraticCurveTo(5, -2.5, 7, 1.5); x.quadraticCurveTo(4, 0.2, 1.5, 1.6); x.lineTo(-0.5, 1.2); fillG(lt(S.spike, 0.45), dk(S.spike, 0.35)); }
  else if (type === 'whip') { x.beginPath(); x.moveTo(0, -0.6); x.quadraticCurveTo(3, -0.4, 5.5, -1.6); x.lineTo(5, 0.2); x.quadraticCurveTo(2.5, 0.6, 0, 0.6); fillG(lt(S.spike, 0.3), dk(S.spike, 0.3)); }
  else if (type === 'fin' || type === 'feather' || type === 'leaf') { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(3, -5, 7, -4); x.quadraticCurveTo(4.5, 0, 7, 4); x.quadraticCurveTo(3, 5, 0, 0); fillG(type === 'leaf' ? '#8ad86a' : lt(S.mem, 0.3), type === 'leaf' ? '#2a7a2a' : dk(S.mem, 0.3)); x.strokeStyle = hexA('#ffffff', 0.4); x.lineWidth = 0.25; for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(0.5, 0); x.lineTo(6, k * 3); x.stroke(); } }
  x.restore();
}

/* ---------- breath: every element bursts out of the mouth along the head's direction ---------- */
const BREATH_ALIAS = { bio: 'water', bubble: 'water', aurora: 'prism', star: 'moon', arcane: 'prism', holy: 'solar', void: 'shadow', lantern: 'fire', magnet: 'lightning' };
const BREATH_PAL = { spark: ['#ffffff', '#fff0a0', '#ffb84a', '#ff7a1a', '#a04a10'], rock: ['#fff0d8', '#e0b880', '#a07850', '#6a4a30'], mist: ['#ffffff', '#eef8f4', '#c8e0dc', '#90b0a8'], smoke: ['#ffffff', '#d8d0cc', '#9a9290', '#5a5454'], steam: ['#ffffff', '#f0f4f8', '#c8d4e0', '#98a8b8'], crimson: ['#ffffff', '#ffd0c0', '#ff6a7a', '#a01a2a', '#4a0a14'],
  petal: ['#ffffff', '#ffe0f0', '#ff9ac8', '#e86a9a', '#a8e08a'], shard: ['#ffffff', '#e0d0ff', '#a88aff', '#5a3a9a', '#1a1028'], honey: ['#fff8d0', '#ffe08a', '#ffb83a', '#c87a10', '#6a3a08'],
  mycel: ['#ffffff', '#e8d8ff', '#c0a0ff', '#7a5aaa', '#3a2a5a'], sonic: ['#ffffff', '#e8fff8', '#b0f0e0', '#6aa8a0', '#2a5a5a'], brine: ['#ffffff', '#f4fbff', '#d0e8f0', '#a0c0d0', '#6a8aa0'],
  ink: ['#f0e8d8', '#5a5a60', '#2a2a30', '#141418', '#000000'], gale: ['#ffffff', '#f0fff8', '#d8f0e8', '#a8c8c0', '#7a9a90'], heat: ['#fffcf0', '#fff0c0', '#ffc880', '#ff9a4a', '#c86a2a'],
  leafstorm: ['#f0ffe0', '#c8f0a0', '#8ad86a', '#4a9a3a', '#2a5a1a'] };
function breathFX(x, kind, m, dv, len, pw, R, S) {
  kind = BREATH_ALIAS[kind] || kind;
  const [dx, dy] = dv, nx = -dy, ny = dx, P = (t, o) => [m[0] + dx * len * t + nx * o, m[1] + dy * len * t + ny * o];
  x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; x.lineJoin = 'round';
  const cone = (cols, spread, n, dark) => {
    const layers = [[1, 0.3, cols[Math.min(3, cols.length - 1)]], [0.66, 0.42, cols[Math.min(2, cols.length - 1)]], [0.36, 0.6, cols[1]], [0.16, 0.85, cols[0]]];
    for (const [rk, al, col] of layers) {
      for (let i = 0; i < n; i++) {
        const t = Math.pow(i / n, 0.8), w = (1.6 + t * spread * len) * pw, wob = Math.sin(t * 11 + i * 0.7) * w * 0.3;
        if (rk < 0.3 && t > 0.7) continue;
        const [px, py] = P(t, wob + (R() - 0.5) * w * 0.5 * rk), r = w * rk * (0.8 + R() * 0.45);
        const fade = 1 - t * (rk > 0.5 ? 0.55 : 0.75);
        const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, hexA(col, al * fade)); g.addColorStop(0.55, hexA(col, al * fade * 0.5)); g.addColorStop(1, hexA(col, 0));
        x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r);
      }
    }
    if (!dark) for (let i = 0; i < n * 0.4; i++) {
      const t = 0.15 + R() * 0.8, w = (1.6 + t * spread * len) * pw, side = R() < 0.5 ? -1 : 1, [px, py] = P(t, side * w * (0.6 + R() * 0.5)), L2 = w * (0.6 + R() * 0.8);
      const an = Math.atan2(dy, dx) + side * 0.25 + (R() - 0.5) * 0.5;
      x.save(); x.translate(px, py); x.rotate(an);
      x.beginPath(); x.moveTo(-L2 * 0.3, -L2 * 0.18); x.quadraticCurveTo(L2 * 0.4, -L2 * 0.25, L2, 0); x.quadraticCurveTo(L2 * 0.4, L2 * 0.25, -L2 * 0.3, L2 * 0.18); x.closePath();
      const g = x.createLinearGradient(-L2 * 0.3, 0, L2, 0); g.addColorStop(0, hexA(cols[1], 0)); g.addColorStop(0.3, hexA(cols[1], 0.4)); g.addColorStop(0.7, hexA(cols[Math.min(2, cols.length - 1)], 0.25)); g.addColorStop(1, hexA(cols[Math.min(3, cols.length - 1)], 0));
      x.fillStyle = g; x.fill(); x.restore();
    }
    const g0 = x.createRadialGradient(m[0], m[1], 0, m[0], m[1], 6 * pw); g0.addColorStop(0, hexA('#ffffff', 0.95)); g0.addColorStop(1, hexA(cols[1], 0)); x.fillStyle = g0; x.fillRect(m[0] - 6 * pw, m[1] - 6 * pw, 12 * pw, 12 * pw);
  };
  const motes = (col, n, spread, sz) => { for (let i = 0; i < n; i++) { const t = R(), w = (1 + t * spread * len) * pw, [px, py] = P(t * 1.05, (R() - 0.5) * w * 2.2); dot2(x, px, py, (0.3 + R() * 0.7) * (sz || 1), col); } };
  if (BREATH_PAL[kind]) { cone(BREATH_PAL[kind], kind === 'mist' || kind === 'smoke' || kind === 'steam' ? 0.42 : 0.36, Math.round(22 * pw + 10)); motes(BREATH_PAL[kind][2], Math.round(18 * pw), 0.4, kind === 'rock' ? 1.5 : 1); }
  else if (kind === 'fire' || kind === 'goldfire' || kind === 'ghost' || kind === 'puff') {
    const cols = kind === 'goldfire' ? ['#ffffff', '#fff6b0', '#ffd23a', '#e8901a', '#a04a0a'] : kind === 'ghost' ? ['#ffffff', '#c8fff0', '#5affc0', '#1ab888', '#0a4a4a'] : kind === 'puff' ? ['#ffffff', '#f0f0f0', '#c8c8d0'] : ['#ffffff', '#fff2a0', '#ffb030', '#ff5a10', '#a8200a'];
    if (kind === 'puff') cone(cols, 0.14, 8, true);
    else { cone(cols, 0.42, Math.round(22 * pw + 10)); motes(kind === 'ghost' ? '#aaffe0' : '#ffd070', Math.round(22 * pw), 0.45); }
  } else if (kind === 'frost') { cone(['#ffffff', '#e8faff', '#9ae8ff', '#4ab0f0', '#2a5ab0'], 0.36, Math.round(22 * pw + 8)); x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 14 * pw; i++) { const t = R(), [px, py] = P(t, (R() - 0.5) * (2 + t * 0.4 * len)); const s2 = 0.8 + R() * 1.4; x.fillStyle = hexA('#ffffff', 0.85); x.beginPath(); x.moveTo(px, py - s2); x.lineTo(px + s2 * 0.4, py); x.lineTo(px, py + s2); x.lineTo(px - s2 * 0.4, py); x.fill(); } }
  else if (kind === 'sand' || kind === 'spore' || kind === 'acid' || kind === 'venom') {
    const cols = kind === 'sand' ? ['#fff6d8', '#f8d898', '#e0a860', '#b87838'] : kind === 'spore' ? ['#ffffff', '#e8ffb0', '#9aff6a', '#3ab83a'] : kind === 'acid' ? ['#ffffff', '#f0ffa0', '#b8ff3a', '#5ab81a'] : ['#ffffff', '#fff0a0', '#9aff5a', '#1ab86a'];
    cone(cols, kind === 'acid' || kind === 'venom' ? 0.2 : 0.36, Math.round(22 * pw + 8)); motes(cols[2], Math.round(26 * pw), 0.3, kind === 'spore' ? 1.4 : 1);
    if (kind === 'acid' || kind === 'venom') { x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 10 * pw; i++) { const t = 0.3 + R() * 0.8, [px, py] = P(t, (R() - 0.5) * 6); ell(x, px, py + R() * 4, 0.6 + R() * 0.8, 0.9 + R()); x.fillStyle = hexA(cols[2], 0.85); x.fill(); } }
  } else if (kind === 'shadow') {
    cone(['#ffffff', '#f0c8ff', '#b060ff', '#5a1aa8'], 0.4, Math.round(22 * pw + 8));
    motes('#d89aff', Math.round(22 * pw), 0.4, 1.2);
  } else if (kind === 'lightning') {
    for (let b = 0; b < 2 + Math.round(pw * 2); b++) {
      const pts = [m.slice()]; let t = 0, off = 0;
      while (t < 1) { t += 0.08 + R() * 0.1; off += (R() - 0.5) * 7 * pw; pts.push(P(Math.min(1, t), off)); }
      for (const [lw, a, col] of [[3.6 * pw, 0.25, S.glow], [1.6 * pw, 0.7, lt(S.glow, 0.4)], [0.6 * pw, 1, '#ffffff']]) { x.strokeStyle = hexA(col, a); x.lineWidth = lw; pathPts(x, pts, false); x.stroke(); }
      if (R() < 0.8) { const k = 1 + Math.floor(R() * (pts.length - 2)), br = [pts[k].slice()]; let q = pts[k].slice(); for (let i = 0; i < 4; i++) { q = [q[0] + dx * 5 + (R() - 0.5) * 8 + nx * (R() - 0.3) * 6, q[1] + dy * 5 + (R() - 0.5) * 8 + ny * (R() - 0.3) * 6]; br.push(q); } x.strokeStyle = hexA('#ffffff', 0.8); x.lineWidth = 0.5 * pw; pathPts(x, br, false); x.stroke(); }
    }
    glow2(x, m[0], m[1], 9 * pw, S.glow, 0.8); const e = P(1, 0); glow2(x, e[0], e[1], 12 * pw, S.glow, 0.5);
  } else if (kind === 'laser' || kind === 'prism' || kind === 'moon' || kind === 'solar') {
    const e = P(1, 0), bw = (kind === 'laser' ? 3.2 : 2.2) * pw;
    const beam = (col, w2, a, off) => { const s0 = [m[0] + nx * off, m[1] + ny * off], s1 = [e[0] + nx * off * 2.2, e[1] + ny * off * 2.2]; x.strokeStyle = hexA(col, a); x.lineWidth = w2; x.beginPath(); x.moveTo(s0[0], s0[1]); x.lineTo(s1[0], s1[1]); x.stroke(); };
    if (kind === 'prism') { ['#ff5a8a', '#ffd23a', '#5aff8a', '#3ad8ff', '#a85aff'].forEach((col, i) => { beam(col, bw * 1.6, 0.35, (i - 2) * bw * 0.6); beam(col, bw * 0.6, 0.8, (i - 2) * bw * 0.6); }); beam('#ffffff', bw * 0.5, 0.9, 0); }
    else { const col = kind === 'laser' ? S.glow : kind === 'moon' ? '#c8d8ff' : '#ffe070'; beam(col, bw * 4, 0.16, 0); beam(col, bw * 2.2, 0.45, 0); beam(lt(col, 0.5), bw, 0.9, 0); beam('#ffffff', bw * 0.4, 1, 0); }
    for (let i = 1; i < 6; i++) { const [px, py] = P(i / 6, 0); x.strokeStyle = hexA(kind === 'prism' ? '#ffffff' : S.glow, 0.35); x.lineWidth = 0.5; x.beginPath(); x.ellipse(px, py, bw * 0.9, bw * 2.4, Math.atan2(dy, dx), 0, Math.PI * 2); x.stroke(); }
    glow2(x, m[0], m[1], 10 * pw, kind === 'solar' ? '#fff0a0' : S.glow, 0.85);
    if (kind === 'solar' || kind === 'moon') motes(kind === 'solar' ? '#fff6c0' : '#e8f0ff', Math.round(18 * pw), 0.18, 1.2);
    else motes('#ffffff', Math.round(12 * pw), 0.1);
  } else if (kind === 'water') {
    for (const [w2, a, col] of [[5 * pw, 0.2, '#3ab8ff'], [3 * pw, 0.5, '#7ae8ff'], [1.2 * pw, 0.9, '#ffffff']]) { x.strokeStyle = hexA(col, a); x.lineWidth = w2; x.beginPath(); for (let i = 0; i <= 20; i++) { const [px, py] = P(i / 20, Math.sin(i * 0.9) * (0.5 + i * 0.08) * pw); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
    x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 18 * pw; i++) { const t = 0.4 + R() * 0.7, [px, py] = P(t, (R() - 0.5) * 9 * pw); ell(x, px, py, 0.5 + R() * 0.8, 0.5 + R() * 0.8); x.fillStyle = hexA('#e8fcff', 0.8); x.fill(); }
  } else if (kind === 'wind') {
    for (let i = 0; i < 7 * pw + 3; i++) { const o0 = (R() - 0.5) * 6 * pw; x.strokeStyle = hexA('#ffffff', 0.45 + R() * 0.3); x.lineWidth = 0.6 + R() * 0.6; x.beginPath(); for (let k = 0; k <= 14; k++) { const t = k / 14, [px, py] = P(t, o0 + Math.sin(t * 9 + i) * (1 + t * 6) * pw); k ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
    cone(['#ffffff', '#e8f8ff', '#b8e0ff'], 0.18, 10);
  }
  x.restore();
}
function dot2(x, px, py, r, col) { const g = x.createRadialGradient(px, py, 0, px, py, r * 2.2); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, col); g.addColorStop(1, hexA(col, 0)); x.fillStyle = g; x.fillRect(px - r * 2.2, py - r * 2.2, r * 4.4, r * 4.4); }

/* ---------- rigs: every body plan and pose laid out in local units ---------- */
function rigFor(sp) {
  const plan = sp.plan, pose = sp.pose, R = rng(sp.c.seed + 3), j = () => (R() - 0.5) * 4;
  const rg = { torso: null, neckBase: null, heads: [], tail: null, legs: [], wings: [], extras: [] };
  const tailCurl = R() < 0.5 ? -1 : 1;
  if (plan === 'serpent' && pose !== 'coil') {
    const v = R() < 0.5 ? 1 : 0, jx = () => (R() - 0.5) * 6;
    const ctrl = v ? [[-42, -4], [-22, -12], [8, -8], [30, -22], [22, -44], [-8, -46], [-24, -62], [-12, -80], [10, -86]] : [[-40, -30], [-30, -10], [-6, -4], [20, -12], [28, -34], [6, -48], [-14, -56], [-10, -76], [10, -84]];
    rg.body = { ctrl: ctrl.map(([a, b], i) => i && i < 8 ? [a + jx(), b + jx() * 0.6] : [a, b]), ws: [0.8, 3.4, 5.4, 6.6, 7, 7, 6.6, 6.2, 5.8] };
    const top = rg.body.ctrl[8];
    rg.heads = sp.heads === 1 ? [{ x: top[0] + 2, y: top[1] - 2, a: 0.05, s: 18 }] : sp.heads === 2 ? [{ x: top[0] - 10, y: top[1] - 8, a: -0.5, s: 16, nb: true }, { x: top[0] + 8, y: top[1] + 6, a: 0.25, s: 16, nb: true }] : [{ x: top[0] - 16, y: top[1] - 6, a: -0.7, s: 15, nb: true }, { x: top[0] + 2, y: top[1] - 10, a: -0.1, s: 16, nb: true }, { x: top[0] + 12, y: top[1] + 12, a: 0.4, s: 15, nb: true }];
    rg.legs = [[0.3, 1], [0.6, 1]];
    if (sp.wing !== 'none') rg.wings.push({ at: 0.68, span: 0.6 });
    sp.serpentWhisk = true;
    if (sp.c.rigTweak) sp.c.rigTweak(rg, sp);
    return rg;
  }
  if (plan === 'seaserpent' || plan === 'seadragon') {
    rg.water = -6;
    if (plan === 'seadragon') rg.flippers = [0.12, 0.42];
    rg.arches = [[[-46, -2], [-42, -22 - R() * 6], [-30, -26], [-24, -4]], [[-18, -2], [-12, -30 - R() * 8], [2, -34], [8, -2]]];
    rg.body = { ctrl: [[12, 0], [18, -24], [14, -48], [20, -66], [28, -76]], ws: [5.6, 5.4, 5, 4.6, 4.2] };
    const top = [28, -76];
    rg.heads = sp.heads === 1 ? [{ x: top[0] + 1, y: top[1] - 2, a: 0.05, s: 19 }] : sp.heads === 2 ? [{ x: top[0] - 12, y: top[1] - 6, a: -0.45, s: 17, nb: true }, { x: top[0] + 8, y: top[1] + 8, a: 0.3, s: 17, nb: true }] : [{ x: top[0] - 18, y: top[1] - 4, a: -0.65, s: 16, nb: true }, { x: top[0] + 0, y: top[1] - 10, a: -0.05, s: 17, nb: true }, { x: top[0] + 10, y: top[1] + 12, a: 0.42, s: 16, nb: true }];
    if (sp.c.rigTweak) sp.c.rigTweak(rg, sp);
    return rg;
  }
  if (plan === 'wyrm' || plan === 'serpent') {
    const thin = plan === 'serpent' ? 0.78 : 1;
    rg.coil = { cx: -4, cy: -16, rx: 30, ry: 11, w: thin };
    rg.body = { ctrl: [[16, -24], [20, -42], [12, -58], [18, -72], [24, -80]], ws: [7.5, 6.8, 6, 5.2, 4.6].map(v => v * thin) };
    if (plan === 'serpent') { sp.serpentWhisk = true; rg.legs = [[0.2, 1], [0.55, 1]]; }
    const top = [24, -80];
    rg.heads = sp.heads === 1 ? [{ x: top[0] + 2, y: top[1], a: 0.1, s: 19 }] : sp.heads === 2 ? [{ x: top[0] - 12, y: top[1] - 6, a: -0.4, s: 17, nb: true }, { x: top[0] + 10, y: top[1] + 6, a: 0.25, s: 17, nb: true }] : [{ x: top[0] - 18, y: top[1] - 4, a: -0.6, s: 16, nb: true }, { x: top[0] + 0, y: top[1] - 10, a: -0.05, s: 17, nb: true }, { x: top[0] + 12, y: top[1] + 10, a: 0.38, s: 16, nb: true }];
    if (sp.c.rigTweak) sp.c.rigTweak(rg, sp);
    return rg;
  }
  /* quadrupeds, wyverns and whelps */
  const whelp = plan === 'whelp', beh = plan === 'behemoth', drake = plan === 'drake', wyv = plan === 'wyvern' || plan === 'glider';
  const bulk = { behemoth: 1.45, drake: 1.18, whelp: 1.05, tank: 1.5, longneck: 1.3, ram: 1.15, hexa: 1.08, raptor: 0.85, glider: 0.75, quadwing: 0.95, frilled: 1.08 }[plan] || 1;
  if (whelp && pose === 'sit') {
    rg.torso = { ctrl: [[-8, -12], [-4, -22], [2, -30]], ws: [10, 11, 8.5] };
    rg.neck = { ctrl: [[2, -30], [5, -36], [8, -40]], ws: [7, 6, 5.5] };
    rg.heads = [{ x: 8, y: -42, a: -0.05 + j() * 0.02, s: 22 }];
    rg.tail = { ctrl: [[-12, -8], [-22, -3], [-28, -8], [-24, -16 * tailCurl - 4]], ws: [5, 3.5, 2, 0.5] };
    rg.legs = [{ ctrl: [[-6, -10], [2, -6], [6, -1]], ws: [5.5, 3.6, 3], far: true, off: [3, -1] }, { ctrl: [[-6, -10], [2, -6], [6, -1]], ws: [6.5, 4, 3.2] }, { ctrl: [[2, -24], [7, -17], [8, -11]], ws: [3.2, 2.5, 2.2] }];
    if (sp.wing !== 'none') rg.wings.push({ root: [-4, -26], elbow: [-12, -34], wrist: [-8, -46], tips: [[-20, -48], [-26, -38], [-22, -28]], trail: [-10, -22] });
    if (pose === 'perch') rg.perch = true;
    return rg;
  }
  let torso, neck, head, tail, wings = [], legs = [];
  const hip = [-14, -30], sh = [12, -36], heavy = drake || beh || plan === 'tank' || plan === 'ram' || plan === 'frilled', lw = bulk;
  if (pose === 'lie') {
    torso = { ctrl: [[-24, -9], [-12, -10.5 - bulk], [2, -11.5 - bulk], [14, -13]], ws: [7.2 * bulk, 11 * bulk, 12 * bulk, 9.5 * bulk] };
    if (sp.headUp) { neck = heavy ? { ctrl: [[14, -14], [22, -20], [28, -26], [31, -29]], ws: [8.6 * bulk * 0.85, 7.8, 7, 6.6] } : { ctrl: [[14, -14], [20, -22], [24, -30], [28, -35]], ws: [8.6, 7.4, 6.6, 6.2] }; head = heavy ? { x: 32, y: -30, a: 0.08, s: beh ? 20 : 19 } : { x: 29, y: -36, a: 0.02 + j() * 0.03, s: 19 }; }
    else { neck = { ctrl: [[14, -13], [22, -12], [28, -9], [33, -7]], ws: [8.6 * (heavy ? bulk * 0.85 : 1), 7.4, 6.6, 6.2] }; head = { x: 34, y: -8, a: 0.1, s: heavy ? 19.5 : 19 }; }
    tail = { ctrl: [[-22, -8], [-34, -5], [-38, 1], [-24, 4], [-6, 4.5], [10, 3.5]], ws: [7 * bulk, 5 * bulk, 3.6, 2.6, 1.6, 0.5] };
    rg.tailFront = true;
    legs = [{ ctrl: [[12, -9], [18, -4], [30, -2], [35, -1]], ws: [4.6 * lw, 3.2 * lw, 2.5 * lw, 2.3 * lw], far: true, off: [4, -2.5] }, { ctrl: [[-12, -10], [-1, -6], [-10, -2], [0, 0]], ws: [8 * lw, 5 * lw, 3.4 * lw, 3 * lw] }];
    if (!wyv) legs.push({ ctrl: [[10, -10], [16, -4], [27, -1.5], [32, 0]], ws: [5.4 * lw, 3.8 * lw, 2.8 * lw, 2.6 * lw] });
    if (sp.wing !== 'none') {
      wings.push({ root: [6, -21], elbow: [0, -33], wrist: [-12, -31], tips: [[-26, -26], [-26, -20]], trail: [-2, -18], far: true, shift: [5, -2] });
      wings.push({ root: [2, -20], elbow: [-8, -31], wrist: [-22, -27], tips: [[-36, -21], [-32, -14], [-22, -12]], trail: [-6, -15] });
    }
  } else if (pose === 'sit') {
    torso = { ctrl: [[-10, -9], [-5, -19], [1, -29], [6, -37]], ws: [10 * bulk, 12 * bulk, 11.5 * bulk, 9 * bulk] };
    neck = heavy ? { ctrl: [[6, -37], [12, -44], [17, -49], [21, -52]], ws: [8.6 * bulk * 0.85, 7.8, 7, 6.6] } : { ctrl: [[6, -37], [10, -47], [13, -55], [17, -61]], ws: [8.6, 7.4, 6.6, 6.2] };
    head = heavy ? { x: 22, y: -53, a: 0.12, s: beh ? 20 : 19 } : { x: 18, y: -62, a: 0.06 + j() * 0.03, s: 19 };
    tail = { ctrl: [[-12, -6], [-24, -2], [-29, 3], [-17, 4.5], [-2, 4.5], [8, 3.5]], ws: [7 * bulk, 5 * bulk, 3.4, 2.4, 1.4, 0.5] };
    rg.tailFront = true;
    legs = [{ ctrl: [[8, -30], [10, -18], [10, -6], [14, 0]], ws: [4.8 * lw, 3.4 * lw, 2.6 * lw, 2.4 * lw], far: true, off: [5, -1.5] }, { ctrl: [[-8, -11], [3, -7], [-2, -2], [8, 0]], ws: [8.6 * lw, 5 * lw, 3.4 * lw, 3 * lw] }];
    if (!wyv) legs.push({ ctrl: [[6, -30], [8, -18], [8, -6], [12, 0]], ws: [5.4 * lw, 3.8 * lw, 2.8 * lw, 2.6 * lw] });
    if (sp.wing !== 'none') {
      const big = beh ? 0.7 : whelp ? 0.75 : 1, W3 = pts => pts.map(([px, py]) => [px * big, -32 + (py + 32) * big]);
      wings.push({ root: [2, -34], elbow: W3([[-4, -52]])[0], wrist: W3([[4, -66]])[0], tips: W3([[-8, -66], [-18, -56], [-18, -36]]), trail: [-2, -26], far: true, shift: [6, -2] });
      wings.push({ root: [-2, -32], elbow: W3([[-12, -48]])[0], wrist: W3([[-6, -62]])[0], tips: W3([[-20, -60], [-30, -46], [-28, -28], [-18, -16]]), trail: [-8, -18] });
    }
  } else if (pose === 'fly') {
    torso = { ctrl: [[-24, -50], [-10, -52], [4, -56], [14, -60]], ws: [7, 10.5, 11, 8.5] };
    neck = { ctrl: [[14, -60], [22, -64], [28, -70], [32, -72]], ws: [8.4, 7.2, 6.4, 6] };
    head = { x: 33, y: -73, a: 0.12, s: 18 };
    tail = { ctrl: [[-22, -50], [-36, -44], [-46, -30], [-54, -22], [-60, -26]], ws: [6.5, 5, 3.4, 2, 0.5] };
    legs = [{ ctrl: [[-12, -46], [-10, -36], [-20, -32], [-26, -30]], ws: [6, 4, 3, 2.6], far: true, off: [4, -1] }, { ctrl: [[-12, -46], [-8, -36], [-18, -30], [-24, -28]], ws: [7, 4.4, 3.2, 2.8] }];
    if (!wyv) legs.push({ ctrl: [[10, -54], [16, -48], [12, -43], [17, -41]], ws: [4, 3, 2.4, 2.2] });
    wings.push({ root: [4, -62], elbow: [-4, -80], wrist: [8, -104], tips: [[-14, -108], [-34, -100], [-50, -82], [-48, -62]], trail: [-14, -58], far: true, shift: [9, -3] });
    wings.push({ root: [0, -60], elbow: [-8, -80], wrist: [2, -102], tips: [[-20, -106], [-42, -96], [-58, -76], [-54, -54]], trail: [-18, -54] });
  } else if (pose === 'rear') {
    torso = { ctrl: [[-24, -28], [-12, -34], [0, -46], [8, -58]], ws: [7, 11, 11.5, 9] };
    neck = { ctrl: [[8, -58], [13, -68], [17, -76], [22, -82]], ws: [8.6, 7.4, 6.6, 6.2] };
    head = { x: 23, y: -83, a: -0.55, s: 19 };
    tail = { ctrl: [[-22, -28], [-34, -22], [-44, -12], [-52, -14], [-56, -26]], ws: [7, 5, 3.4, 2, 0.5] };
    legs = [{ ctrl: [[-12, -26], [-4, -16], [-10, -6], [-4, 0]], ws: [7, 4.6, 3.2, 2.8], far: true, off: [6, -1] }, { ctrl: [[-12, -26], [-4, -16], [-10, -6], [-4, 0]], ws: [8, 5, 3.4, 3] }];
    if (!wyv) { legs.push({ ctrl: [[8, -50], [18, -50], [24, -58], [28, -62]], ws: [4.4, 3.2, 2.6, 2.3], far: true, off: [3, 3] }); legs.push({ ctrl: [[6, -48], [16, -46], [22, -52], [26, -56]], ws: [4.6, 3.4, 2.6, 2.4] }); }
    wings.push({ root: [0, -56], elbow: [-8, -76], wrist: [0, -100], tips: [[-18, -104], [-36, -94], [-48, -74], [-42, -50]], trail: [-14, -40], far: true, shift: [10, -2] });
    wings.push({ root: [-4, -54], elbow: [-14, -74], wrist: [-8, -98], tips: [[-28, -100], [-46, -88], [-56, -66], [-48, -42]], trail: [-18, -36] });
  } else {
    const up = pose === 'roar' ? 1 : 0;
    torso = { ctrl: [[-24, -28], [-12, -30 - bulk], [2, -33 - bulk * 1.5], [14, -37]], ws: [7.5 * bulk, 12 * bulk, 13 * bulk, 10 * bulk] };
    neck = drake || beh ? { ctrl: [[14, -38], [22, -42], [28, -46 - up * 5], [31, -48 - up * 8]], ws: [9 * bulk * 0.85, 8, 7.2, 6.8] } : { ctrl: [[14, -38], [20, -48], [24, -56 - up * 4], [28, -62 - up * 6]], ws: [8.6, 7.4, 6.6, 6.2] };
    head = drake || beh ? { x: 32, y: -49 - up * 8, a: up ? -0.45 : 0.16, s: beh ? 20 : 19 } : { x: 29, y: -63 - up * 6, a: up ? -0.5 : 0.08 + j() * 0.03, s: 19 };
    tail = { ctrl: [[-22, -30], [-34, -26], [-44, -18], [-50, -22 - (tailCurl > 0 ? 0 : 6)], [-54, -34 + (tailCurl > 0 ? 0 : 20)]], ws: [7 * bulk, 5 * bulk, 3.4, 2.1, 0.5] };
    if (beh || drake) tail.ctrl = [[-22, -30], [-36, -24], [-46, -14], [-54, -8], [-60, -8]];
    legs = [{ ctrl: [[-12, -26], [-1, -17], [-12, -7], [-5, 0]], ws: [6.4 * lw, 4.2 * lw, 3 * lw, 2.6 * lw], far: true, off: [6, -1] }, { ctrl: [[10, -30], [7, -18], [13, -8], [18, 0]], ws: [4.8 * lw, 3.4 * lw, 2.6 * lw, 2.4 * lw], far: true, off: [5, -1] }, { ctrl: [[-12, -26], [-1, -17], [-12, -7], [-5, 0]], ws: [7.6 * lw, 4.8 * lw, 3.3 * lw, 2.9 * lw] }];
    if (!wyv) legs.push({ ctrl: [[10, -30], [7, -18], [13, -8], [18, 0]], ws: [5.4 * lw, 3.8 * lw, 2.8 * lw, 2.6 * lw] });
    else legs.splice(1, 1);
    if (sp.wing !== 'none') {
      const big = wyv ? 1.15 : beh ? 0.6 : whelp ? 0.75 : 1;
      const W2 = (pts) => pts.map(([px, py]) => [px * big, -42 + (py + 42) * big]);
      wings.push({ root: [6, -42], elbow: W2([[2, -60]])[0], wrist: W2([[12, -84]])[0], tips: W2([[-6, -94], [-22, -92], [-34, -76], [-30, -52]]), trail: [-6, -40], far: true, shift: [0, 0] });
      wings.push({ root: [2, -42], elbow: W2([[-6, -60]])[0], wrist: W2([[4, -84]])[0], tips: W2([[-20, -92], [-38, -80], [-46, -58], [-40, -40]]), trail: [-14, -36] });
    }
    if (pose === 'perch') rg.perch = true;
  }
  /* the newer body plans reshape the standard rig */
  if (plan === 'raptor') {
    const run = pose === 'run', up = pose === 'roar' ? 1 : 0, lean = run ? 6 : 0;
    torso = { ctrl: [[-20, -44 - lean * 0.3], [-8, -47], [4, -49 + lean * 0.4], [13, -50 + lean]], ws: [6.2, 8.6, 8.2, 6.6] };
    neck = { ctrl: [[13, -50 + lean], [19, -56 + lean], [23, -63 - up * 4 + lean], [27, -66 - up * 6 + lean]], ws: [6, 5, 4.6, 4.4] };
    head = { x: 28, y: -67 - up * 6 + lean, a: up ? -0.45 : 0.16 + (run ? 0.12 : 0), s: 17 };
    tail = { ctrl: [[-18, -45], [-32, -46 - lean * 0.6], [-46, -46 - lean], [-60, -43 - lean * 1.2], [-70, -38 - lean]], ws: [6.2, 4.6, 3, 1.8, 0.4] };
    legs = run ? [{ ctrl: [[-6, -43], [-4, -29], [-16, -16], [-22, -6]], ws: [7.6, 4.8, 3, 2.6], far: true, off: [3, -1] }, { ctrl: [[-6, -43], [6, -30], [7, -14], [14, -2]], ws: [8.4, 5.2, 3.2, 2.8] }]
      : [{ ctrl: [[-6, -43], [3, -30], [-5, -14], [1, 0]], ws: [7.6, 4.8, 3, 2.6], far: true, off: [4, -1] }, { ctrl: [[-6, -43], [3, -30], [-5, -14], [1, 0]], ws: [8.4, 5.2, 3.2, 2.8] }];
    legs.push({ ctrl: [[10, -47 + lean], [15, -41 + lean], [19, -43 + lean], [22, -41 + lean]], ws: [2.6, 2, 1.6, 1.4], far: true, off: [2, -1] }, { ctrl: [[10, -47 + lean], [15, -40 + lean], [19, -42 + lean], [22, -40 + lean]], ws: [2.8, 2.1, 1.7, 1.5] });
    if (wings.length) wings = wings.map(w => { const f = p => [p[0] - 2, p[1] - 6]; return Object.assign({}, w, { root: f(w.root), elbow: f(w.elbow), wrist: f(w.wrist), tips: w.tips.map(f), trail: f(w.trail) }); });
  }
  if (plan === 'longneck') {
    if (pose === 'lie') { neck = { ctrl: [[14, -14], [24, -26], [32, -42], [38, -54]], ws: [10, 7.4, 5.6, 4.8] }; head = { x: 39, y: -56, a: 0.3, s: 15 }; }
    else {
      const up = pose === 'roar' ? 1 : 0;
      torso = { ctrl: [[-24, -32], [-12, -36], [2, -38], [14, -40]], ws: [9, 14, 14.5, 11] };
      neck = { ctrl: [[14, -40], [20, -58], [24, -78 - up * 4], [30, -94 - up * 6]], ws: [10.5, 7.6, 5.8, 5] };
      head = { x: 31, y: -96 - up * 6, a: up ? -0.35 : 0.3, s: 15 };
      tail = { ctrl: [[-22, -32], [-36, -28], [-48, -20], [-58, -14], [-66, -12]], ws: [8, 6, 4, 2.4, 0.6] };
      legs = [{ ctrl: [[-12, -30], [-11, -17], [-13, -7], [-9, 0]], ws: [8.4, 6, 4.8, 4.4], far: true, off: [6, -1] }, { ctrl: [[10, -32], [10, -19], [11, -7], [14, 0]], ws: [7.4, 5.4, 4.4, 4], far: true, off: [5, -1] }, { ctrl: [[-12, -30], [-11, -17], [-13, -7], [-9, 0]], ws: [9.4, 6.6, 5.2, 4.8] }, { ctrl: [[10, -32], [10, -19], [11, -7], [14, 0]], ws: [8.2, 6, 4.8, 4.4] }];
    }
  }
  if (plan === 'tank' && pose !== 'lie') {
    const up = pose === 'roar' ? 1 : 0;
    torso = { ctrl: [[-26, -20], [-12, -24], [4, -25], [16, -22]], ws: [9.5, 15, 15.5, 11.5] };
    neck = { ctrl: [[16, -23], [22, -26 - up * 3], [27, -27 - up * 6], [30, -27 - up * 8]], ws: [10, 9, 8, 7.5] };
    head = { x: 31, y: -27 - up * 8, a: up ? -0.4 : 0.22, s: 19 };
    tail = { ctrl: [[-24, -20], [-36, -17], [-46, -12], [-54, -10], [-60, -10]], ws: [8.5, 6.4, 4.6, 3, 1.6] };
    legs = [{ ctrl: [[-14, -14], [-11, -8], [-13, -3], [-9, 0]], ws: [8, 6.4, 5.4, 4.8], far: true, off: [6, -1] }, { ctrl: [[10, -14], [12, -8], [12, -3], [15, 0]], ws: [7.4, 6, 5, 4.4], far: true, off: [5, -1] }, { ctrl: [[-14, -14], [-11, -8], [-13, -3], [-9, 0]], ws: [9, 7, 5.8, 5.2] }, { ctrl: [[10, -14], [12, -8], [12, -3], [15, 0]], ws: [8.2, 6.4, 5.4, 4.8] }];
    wings = [];
  }
  if (plan === 'hexa') {
    if (pose === 'lie') legs.push({ ctrl: [[-2, -9], [6, -4], [-2, -1], [6, 0]], ws: [6 * lw, 4 * lw, 3 * lw, 2.6 * lw] });
    else {
      torso = { ctrl: [[-30, -30], [-16, -33], [0, -35], [14, -37]], ws: torso.ws };
      tail = Object.assign({}, tail, { ctrl: tail.ctrl.map(([a, b]) => [a - 6, b]) });
      legs.forEach(L => { if (L.ctrl && L.ctrl[0][0] < -8) L.ctrl = L.ctrl.map(([a, b]) => [a - 7, b]); });
      const mid = { ctrl: [[-2, -28], [3, -17], [-3, -7], [2, 0]], ws: [6.6 * lw, 4.4 * lw, 3.1 * lw, 2.7 * lw] };
      legs.splice(1, 0, Object.assign({}, mid, { far: true, off: [5, -1] }));
      legs.push(mid);
    }
  }
  if (plan === 'quadwing' && wings.length) {
    const hind = wings.map(w => { const k = 0.72, o = w.root, f = p => [o[0] - 12 + (p[0] - o[0]) * k, o[1] + 4 + (p[1] - o[1]) * k]; return { root: [o[0] - 12, o[1] + 4], elbow: f(w.elbow), wrist: f(w.wrist), tips: w.tips.map(f), trail: f(w.trail), far: w.far, shift: w.shift }; });
    wings = hind.concat(wings);
  }
  if (plan === 'glider' && wings.length) wings = wings.map(w => { const k = 1.25, o = w.root, f = p => [o[0] + (p[0] - o[0]) * k, o[1] + (p[1] - o[1]) * k]; return Object.assign({}, w, { elbow: f(w.elbow), wrist: f(w.wrist), tips: w.tips.map(f), trail: f(w.trail) }); });
  if (plan === 'ram') head = Object.assign({}, head, { s: head.s * 1.06 });
  rg.torso = torso; rg.neck = neck; rg.tail = tail; rg.legs = legs; rg.wings = wings;
  if (sp.c.rigTweak) sp.c.rigTweak(rg, sp);
  if (whelp) head = Object.assign({}, head, { s: head.s * 1.22 });
  const h0 = head;
  if (sp.heads === 1) rg.heads = [h0];
  else {
    const nb = neck.ctrl[0];
    const hs2 = sp.heads === 2 ? [[-16, -4, -0.5], [10, 12, 0.3]] : [[-24, -4, -0.8], [-2, -12, -0.2], [14, 14, 0.42]];
    rg.heads = hs2.map(([dx, dy, da]) => ({ x: h0.x + dx, y: h0.y + dy, a: h0.a + da, s: h0.s * 0.9, nb, neck: true }));
  }
  return rg;
}

/* map local rig units to the card: facing, scale and ground line */
function placeDragon(sp, world) {
  const gy = world.ground != null ? world.ground : 123;
  const plan = sp.plan;
  let cx = 52, s = sp.size;
  if (plan === 'seaserpent') cx = 54;
  if (sp.pose === 'fly' || (plan === 'serpent' && sp.pose !== 'coil')) return { cx: 50 + sp.dir * 4, gy: gy + (plan === 'serpent' ? 4 : 18), s: s * (plan === 'serpent' ? 0.95 : 0.88) };
  if (sp.pose === 'lie') return { cx: 50 - sp.dir * 2, gy: world.perch ? gy - 16 : gy - 2, s: s * 1.12 };
  if (sp.pose === 'sit') return { cx: 50 + sp.dir * 2, gy: world.perch ? gy - 16 : gy, s: s * 1.04 };
  return { cx: cx + sp.dir * (plan === 'whelp' ? 0 : -2), gy: world.perch ? gy - 16 : gy, s };
}

function paintDragon(x, c, world, opt) {
  const X0 = x, LAY = opt && opt.flat ? null : dragonLayers(x);
  const sp = dragonSpec(c), S = sp.S, rg = rigFor(sp), pl = placeDragon(sp, world), d = sp.dir, s = pl.s, plan = sp.plan;
  const T = ([lx, ly]) => [pl.cx + d * lx * s, pl.gy + ly * s];
  const Tw = w => w * s;
  S.scalePat = scalePattern(x, 0.075 * s); S.headPat = scalePattern(x, 0.004);
  const u = s;
  const tubeL = (part, o) => { const pts = spline(part.ctrl.map(T), 10), wd = warr(part.ws.map(Tw), pts.length); if (o.belly === 'auto') o.belly = bellySide(tubeOutline(pts, wd), pts); return { pts, wd, T: drawTube(x, pts, wd, S, Object.assign({ u }, o)) }; };
  /* far wing and far legs first */
  for (const w of rg.wings.filter(w => w.far)) { const mw = mapWing(w, T, u, [w.shift ? w.shift[0] : 0, w.shift ? w.shift[1] : 0], d, s); if (LAY && mw.root) LAY.farRoot = mw.root; drawWing(LAY ? LAY.fw : x, mw, sp, true); }
  if (LAY) x = LAY.back;
  if (rg.arches) {
    for (const a of rg.arches) { const pts = spline(a.map(T), 10), wd = warr([5.4, 5.8, 5.6, 5.2].map(Tw), pts.length); const tt = drawTube(x, pts, wd, S, { u, belly: bellySide(tubeOutline(pts, wd), pts), pattern: true }); if (sp.archFins === false) spikesAlong(x, pts, wd, tt, -bellySide(tt, pts), S, { u, h: sp.spikeH * 0.8, from: 0.1, to: 0.9 }); else fins(x, pts, wd, tt, -bellySide(tt, pts), S, u); }
  }
  if (rg.coil) {
    const { cx, cy, rx, ry } = rg.coil, back = [], front = [];
    for (let i = 0; i <= 20; i++) { const a = Math.PI + i / 20 * Math.PI; back.push(T([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry * 0.6 - 4])); }
    const tailTip = T([cx - rx - 4, cy + 6]);
    const cw = rg.coil.w || 1, bw = warr([2, 6.5, 7.2, 7.2].map(v => Tw(v * cw)), back.length);
    drawTube(x, [tailTip].concat(back), [Tw(0.8)].concat(bw), S, { u, belly: 1, pattern: true });
    for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI; front.push(T([cx + Math.cos(a) * rx * 1.05, cy + Math.sin(a) * ry + 2])); }
    const fr = front.reverse();
    const wdf = warr([7.2, 7.6, 7.6, 7.6].map(v => Tw(v * cw)), fr.length);
    const tt = drawTube(x, fr, wdf, S, { u, belly: bellySide(tubeOutline(fr, wdf), fr), pattern: true });
    if (sp.armor) platesAlong(x, fr, wdf, tt, -bellySide(tt, fr), S, { every: 3.4 * s });
    else spikesAlong(x, fr, wdf, tt, -bellySide(tt, fr), S, { u, h: sp.spikeH * 0.8, crystal: sp.spikes === 'crystal' });
  }
  for (const L of rg.legs.filter(l => l.far)) drawLeg(x, L.ctrl.map(([a, b]) => T([a + L.off[0], b + L.off[1]])), L.ws.map(Tw), sp, true, u);
  /* tail */
  const drawTail = () => {
    const t = tubeL(rg.tail, { belly: 'auto', pattern: true });
    if (sp.spikes !== 'fin' && sp.spikes !== 'sail') spikesAlong(x, t.pts, t.wd, t.T, -bellySide(t.T, t.pts), S, { u, h: sp.spikeH * 0.8, from: 0.08, to: 0.88, crystal: sp.spikes === 'crystal' });
    else fins(x, t.pts, t.wd, t.T, -bellySide(t.T, t.pts), S, u, 0.1, 0.85);
    const n = t.pts.length, tp = t.pts[n - 1], pv = t.pts[n - 3];
    drawTailTip(x, tp, [tp[0] - pv[0], tp[1] - pv[1]], sp, u * (plan === 'whelp' ? 0.7 : 1));
  };
  if (rg.tail2) { const keep = rg.tail; rg.tail = rg.tail2; drawTail(); rg.tail = keep; }
  if (rg.tail && !rg.tailFront) drawTail();
  /* serpent body */
  if (rg.body) {
    const pts = spline(rg.body.ctrl.map(T), 12), wd = warr(rg.body.ws.map(Tw), pts.length);
    const legAt = (f) => { const i = Math.floor(f * (pts.length - 1)), p = pts[i]; return p; };
    if (rg.legs && rg.legs.length && typeof rg.legs[0][0] === 'number') for (const [f] of rg.legs) { const p = legAt(f); drawLeg(x, [[p[0] + d * 1, p[1]], [p[0] + d * 3 * s, p[1] + 5 * s], [p[0] + d * 6 * s, p[1] + 6 * s]], [2.6 * s, 2 * s, 1.8 * s], sp, true, u); }
    for (const w of rg.wings) { const p = legAt(w.at), q = legAt(w.at + 0.04); const ww = { root: p, elbow: [p[0] - d * 6 * s, p[1] - 10 * s], wrist: [p[0] + d * 2 * s, p[1] - 22 * s], tips: [[p[0] - d * 10 * s, p[1] - 26 * s], [p[0] - d * 20 * s, p[1] - 18 * s], [p[0] - d * 18 * s, p[1] - 6 * s]], trail: q, u }; drawWing(LAY ? LAY.fw : x, ww, sp, false); }
    const tt = drawTube(x, pts, wd, S, { u, belly: bellySide(tubeOutline(pts, wd), pts), pattern: true });
    const dside = -bellySide(tt, pts);
    if (sp.crest === 'mane' || plan === 'serpent') mane(x, pts, wd, tt, dside, S, u, sp);
    else if (sp.spikes === 'fin' || plan === 'seaserpent') fins(x, pts, wd, tt, dside, S, u, 0.05, 0.85);
    else spikesAlong(x, pts, wd, tt, dside, S, { u, h: sp.spikeH, crystal: sp.spikes === 'crystal' });
    if (rg.legs && rg.legs.length && typeof rg.legs[0][0] === 'number') for (const [f] of rg.legs) { const p = legAt(f + 0.03); drawLeg(x, [[p[0] - d * 1, p[1] + 1], [p[0] + d * 2 * s, p[1] + 6 * s], [p[0] + d * 6 * s, p[1] + 8 * s]], [2.8 * s, 2.1 * s, 1.9 * s], sp, false, u); }
    if (rg.flippers) for (const f of rg.flippers) {
      const p = legAt(f), q = legAt(f + 0.06), an = Math.atan2(q[1] - p[1], q[0] - p[0]);
      x.save(); x.translate(p[0], p[1]); x.rotate(an + Math.PI / 2 * -d * 0.6); x.scale(s, s);
      x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(d * 5, 9, d * 14, 10); x.quadraticCurveTo(d * 9, 4, d * 3, -1.5); x.closePath();
      const g = x.createLinearGradient(0, 0, d * 14, 10); g.addColorStop(0, S.col); g.addColorStop(0.5, lt(S.mem, 0.2)); g.addColorStop(1, hexA(lt(S.mem, 0.35), 0.85)); x.fillStyle = g; x.fill();
      x.lineWidth = 0.4; x.strokeStyle = S.line; x.stroke(); x.strokeStyle = hexA(dk(S.mem, 0.4), 0.6); x.lineWidth = 0.3; for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(d * 1, 0); x.lineTo(d * (5 + k * 2.5), 3 + k * 2); x.stroke(); }
      x.restore();
    }
    if (rg.water != null) foam(x, rg, T, s);
  }
  /* torso */
  let torsoPts = null;
  if (rg.torso) {
    const t = tubeL(rg.torso, { belly: 'auto', pattern: true, bellyIn: 0.3 });
    torsoPts = t;
    if (sp.bony) ribs(x, t.pts, t.wd, t.T, S, u);
    else { /* the ribcage and the shoulder blade show through the hide */
      x.save(); pathPts(x, t.T.poly); x.clip(); x.lineCap = 'round';
      const n = t.pts.length, bs = -bellySide(t.T, t.pts);
      for (let k = 0; k < 5; k++) { const i = Math.round(n * (0.38 + k * 0.08)), [nx, ny, tx, ty] = t.T.N[i], w = t.wd[i], p = t.pts[i];
        const a = [p[0] + nx * bs * w * 0.55, p[1] + ny * bs * w * 0.55], b = [p[0] - nx * bs * w * 0.55 - tx * w * 0.3, p[1] - ny * bs * w * 0.55 - ty * w * 0.3], c2 = [p[0] - tx * w * 0.32, p[1] - ty * w * 0.32];
        x.strokeStyle = hexA(dk(S.col, 0.5), 0.14); x.lineWidth = w * 0.11; x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo(c2[0], c2[1], b[0], b[1]); x.stroke();
        x.strokeStyle = hexA(lt(S.col, 0.4), 0.1); x.lineWidth = w * 0.06; x.beginPath(); x.moveTo(a[0] + tx * w * 0.12, a[1] + ty * w * 0.12); x.quadraticCurveTo(c2[0] + tx * w * 0.12, c2[1] + ty * w * 0.12, b[0] + tx * w * 0.12, b[1] + ty * w * 0.12); x.stroke(); }
      { const i = Math.round(n * 0.82), [nx, ny, tx, ty] = t.T.N[i], w = t.wd[i], p = t.pts[i]; x.strokeStyle = hexA(lt(S.col, 0.45), 0.28); x.lineWidth = w * 0.09; x.beginPath(); x.moveTo(p[0] + nx * bs * w * 0.75, p[1] + ny * bs * w * 0.75); x.quadraticCurveTo(p[0] - tx * w * 0.5 + nx * bs * w * 0.2, p[1] - ty * w * 0.5 + ny * bs * w * 0.2, p[0] - tx * w * 0.2 - nx * bs * w * 0.2, p[1] - ty * w * 0.2 - ny * bs * w * 0.2); x.stroke(); }
      x.restore();
    }
    if (sp.armor) platesAlong(x, t.pts, t.wd, t.T, -bellySide(t.T, t.pts), S, { every: 3.6 * s });
    if (sp.spikes === 'sail') sail(x, t.pts, t.wd, t.T, -bellySide(t.T, t.pts), S, u);
    else if (sp.spikes === 'fin') fins(x, t.pts, t.wd, t.T, -bellySide(t.T, t.pts), S, u, 0.1, 0.9);
    else spikesAlong(x, t.pts, t.wd, t.T, -bellySide(t.T, t.pts), S, { u, h: sp.spikeH * (plan === 'behemoth' ? 1.4 : 1), crystal: sp.spikes === 'crystal', every: 3.8 * s });
  }
  if (rg.tail && rg.tailFront) drawTail();
  /* near wing over the back */
  if (LAY) x = LAY.nw;
  for (const w of rg.wings.filter(w => !w.far && w.root)) drawWing(x, mapWing(w, T, u, [0, 0], d, s), sp, false);
  if (LAY) x = LAY.back;
  const ao = (p, r) => { x.save(); if (LAY) x.globalCompositeOperation = 'source-atop'; const g = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); g.addColorStop(0, 'rgba(8,4,12,0.4)'); g.addColorStop(1, 'rgba(8,4,12,0)'); x.fillStyle = g; x.fillRect(p[0] - r, p[1] - r, r * 2, r * 2); x.restore(); };
  for (const L of rg.legs.filter(l => !l.far && l.ctrl)) ao(T(L.ctrl[0]), Tw(L.ws[0]) * 1.9);
  if (rg.neck) ao(T(rg.neck.ctrl[0]), Tw(rg.neck.ws[0]) * 1.7);
  if (LAY) x = LAY.front;
  for (const L of rg.legs.filter(l => !l.far && l.ctrl)) drawLeg(x, L.ctrl.map(T), L.ws.map(Tw), sp, false, u);
  /* necks and heads, back to front */
  const heads = rg.heads.slice().sort((a, b) => a.y - b.y);
  const outs = [];
  for (const h of heads) {
    if (rg.neck) {
      const nb = rg.neck.ctrl[0], hp = [h.x, h.y];
      const ctrl = rg.heads.length === 1 ? rg.neck.ctrl.slice(0, -1).concat([[h.x - 1, h.y + 1]]) : [nb, [lerp(nb[0], hp[0], 0.4) + 2, lerp(nb[1], hp[1], 0.4) + 4], [lerp(nb[0], hp[0], 0.75), lerp(nb[1], hp[1], 0.75) + 1], [h.x - 1, h.y + 1]];
      const pts = spline(ctrl.map(T), 10), wd = warr((rg.heads.length > 1 ? [7.6, 6.6, 6, 5.6] : rg.neck.ws).map(Tw), pts.length);
      const tt = drawTube(x, pts, wd, S, { u, belly: bellySide(tubeOutline(pts, wd), pts), pattern: true });
      if (sp.bony) ribs(x, pts, wd, tt, S, u, true);
      if (sp.crest === 'mane') mane(x, pts, wd, tt, -bellySide(tt, pts), S, u, sp);
      else if (sp.spikes === 'fin' || sp.spikes === 'sail') fins(x, pts, wd, tt, -bellySide(tt, pts), S, u, 0.05, 0.9);
      else spikesAlong(x, pts, wd, tt, -bellySide(tt, pts), S, { u, h: sp.spikeH * 0.85, crystal: sp.spikes === 'crystal', every: 3 * s });
    } else if (h.nb && rg.body) {
      const top = rg.body.ctrl[rg.body.ctrl.length - 1], mid = rg.body.ctrl[rg.body.ctrl.length - 2];
      const ctrl = [mid, [lerp(top[0], h.x, 0.3), lerp(top[1], h.y, 0.3) + 3], [h.x - 1, h.y + 1]];
      const pts = spline(ctrl.map(T), 10), wd = warr([4.6, 4.3, 4].map(Tw), pts.length);
      const tt = drawTube(x, pts, wd, S, { u, belly: bellySide(tubeOutline(pts, wd), pts), pattern: true });
      if (plan === 'serpent') mane(x, pts, wd, tt, -bellySide(tt, pts), S, u, sp);
      else fins(x, pts, wd, tt, -bellySide(tt, pts), S, u, 0.1, 0.9);
    }
    const hp = T([h.x, h.y]);
    const out = drawHead(x, { x: hp[0], y: hp[1], a: h.a, s: h.s * s * HEAD_K }, sp, {});
    outs.push(out);
  }
  if (LAY && opt && opt.defer) return { sp, outs, pl, lay: LAY, after: () => { if (sp.r >= 5 || sp.pattern === 'glow') runes(X0, torsoPts, S, sp, u); } };
  if (LAY) { x = X0; composeLit(X0, LAY, c, world); }
  if (sp.r >= 5 || sp.pattern === 'glow') runes(x, torsoPts, S, sp, u);
  return { sp, outs, pl };
}
let NOISE = null;
function noiseTile() { if (NOISE) return NOISE; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), im = x.createImageData(64, 64); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 26; } x.putImageData(im, 0, 0); return (NOISE = c); }
function bellySide(T, pts) { const m = Math.floor(pts.length / 2), [nx, ny] = T.N[m]; return ny >= 0 ? 1 : -1; }
function mapWing(w, T, u, sh, d, s) { const m = p => { const q = T(p); return [q[0] + d * sh[0] * s, q[1] + sh[1] * s]; }; return { root: m(w.root), elbow: m(w.elbow), wrist: m(w.wrist), tips: w.tips.map(m), trail: m(w.trail), u }; }
function fins(x, pts, wd, T, side, S, u, f0, f1) {
  const i0 = Math.floor(pts.length * (f0 || 0)), i1 = Math.floor(pts.length * (f1 || 1)) - 1, top = [], base = [];
  for (let i = i0; i <= i1; i += 2) { const [nx, ny] = T.N[i], w = wd[i], k = (i - i0) / Math.max(1, i1 - i0), h = w * (0.9 + Math.sin(k * Math.PI * 6) * 0.35) * 1.1; base.push([pts[i][0] + nx * side * w * 0.8, pts[i][1] + ny * side * w * 0.8]); top.push([pts[i][0] + nx * side * (w + h), pts[i][1] + ny * side * (w + h)]); }
  if (top.length < 2) return;
  pathPts(x, base.concat(top.reverse()));
  const g = x.createLinearGradient(base[0][0], base[0][1], top[0][0], top[0][1]); g.addColorStop(0, hexA(S.mem, 0.95)); g.addColorStop(1, hexA(lt(S.glow, 0.25), 0.8));
  x.fillStyle = g; x.fill(); x.lineWidth = 0.4 * u; x.strokeStyle = S.line; x.stroke();
  x.strokeStyle = hexA(dk(S.mem, 0.5), 0.6); x.lineWidth = 0.25 * u; for (let i = 0; i < base.length; i += 2) { const tp = top[top.length - 1 - i]; x.beginPath(); x.moveTo(base[i][0], base[i][1]); x.lineTo(tp[0], tp[1]); x.stroke(); }
}
function sail(x, pts, wd, T, side, S, u) { const sv = Object.assign({}, S, { mem: mix(S.mem, '#ff9a5a', 0.3) }); fins(x, pts, wd.map(w => w * 1.6), T, side, sv, u, 0.15, 0.85); }
function mane(x, pts, wd, T, side, S, u, sp) {
  const R = rng(sp.c.seed + 11);
  for (let i = 2; i < pts.length - 2; i += 3) {
    const [nx, ny, tx, ty] = T.N[i], w = wd[i], b = [pts[i][0] + nx * side * w * 0.7, pts[i][1] + ny * side * w * 0.7], L2 = w * (1.2 + R() * 0.9);
    x.strokeStyle = i % 2 ? lt(S.mem, 0.35) : S.mem; x.lineWidth = w * 0.32; x.lineCap = 'round';
    x.beginPath(); x.moveTo(b[0], b[1]); x.quadraticCurveTo(b[0] + nx * side * L2 * 0.6 - tx * L2 * 0.4, b[1] + ny * side * L2 * 0.6 - ty * L2 * 0.4, b[0] + nx * side * L2 * 0.5 - tx * L2 * 1.1, b[1] + ny * side * L2 * 0.5 - ty * L2 * 1.1); x.stroke();
  }
}
function ribs(x, pts, wd, T, S, u, neck) {
  x.save(); x.strokeStyle = 'rgba(14,22,18,0.6)'; x.lineWidth = (neck ? 0.5 : 0.9) * u; x.lineCap = 'round';
  for (let i = 4; i < pts.length - 4; i += neck ? 3 : 4) { const [nx, ny] = T.N[i], w = wd[i]; x.beginPath(); x.moveTo(pts[i][0] + nx * w * 0.75, pts[i][1] + ny * w * 0.75); x.quadraticCurveTo(pts[i][0] + T.N[i][2] * w * 0.3, pts[i][1] + T.N[i][3] * w * 0.3, pts[i][0] - nx * w * 0.75, pts[i][1] - ny * w * 0.75); x.stroke(); }
  x.globalCompositeOperation = 'lighter'; x.strokeStyle = hexA(S.glow, 0.25); x.lineWidth = 0.4 * u;
  for (let i = 6; i < pts.length - 6; i += 8) { const w = wd[i]; ell(x, pts[i][0], pts[i][1], w * 0.3, w * 0.3); x.stroke(); }
  x.restore();
}
function runes(x, t, S, sp, u) {
  if (!t) return;
  const R = rng(sp.c.seed + 23), pts = t.pts, wd = t.wd, n = pts.length;
  x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; x.lineJoin = 'round';
  const crack = (p, an, len, w) => {
    const seg = [[p[0], p[1]]]; let px = p[0], py = p[1], a = an;
    for (let k = 0; k < 6; k++) { a += (R() - 0.5) * 1.1; px += Math.cos(a) * len / 6; py += Math.sin(a) * len / 6; seg.push([px, py]); }
    for (const [lw, al, col] of [[w * 3, 0.18, S.glow], [w * 1.4, 0.55, S.glow], [w * 0.5, 0.95, lt(S.glow, 0.6)]]) { x.strokeStyle = hexA(col, al); x.lineWidth = lw; pathPts(x, seg, false); x.stroke(); }
    return seg;
  };
  for (let i = 3; i < n - 3; i += 5) {
    const w = wd[i], [nx, ny, tx, ty] = t.T.N[i], k = (R() - 0.5) * 1.1, p = [pts[i][0] + nx * w * k, pts[i][1] + ny * w * k];
    const seg = crack(p, Math.atan2(ty, tx) + (R() - 0.5) * 1.4, w * (0.9 + R() * 0.8), 0.32 * u);
    if (R() < 0.5) crack(seg[3], Math.atan2(ny, nx) * (R() < 0.5 ? 1 : -1), w * 0.5, 0.22 * u);
  }
  x.restore();
}
function foam(x, rg, T, s) {
  const pts = [];
  for (const a of rg.arches) { pts.push(T(a[0]), T(a[a.length - 1])); }
  pts.push(T(rg.body.ctrl[0]));
  for (const p of pts) for (let k = 0; k < 6; k++) { ell(x, p[0] + (k - 2.5) * 2.2 * s, p[1] + (k % 2) * 0.8, 3 * s, 1.4 * s); x.fillStyle = k % 2 ? 'rgba(220,250,255,0.85)' : 'rgba(255,255,255,0.95)'; x.fill(); }
}

/* ---------- the one Cataclysm card: Thrennax the Three-Crowned ----------
   A giant obsidian dragon with magma veins and three crowned heads: the high head looks to the sky and calls down
   lightning, the middle head fires a laser beam straight out of the card, the low head pours fire onto the ground. */
function ultSpec(c) {
  const sp = { c, cat: CAT.apex, r: TOP, plan: 'ultimate', cid: 'apex', dir: 1, heads: 3, wing: 'bat', horn: 'swept', hornLen: 1.35, crest: 'spines', spikes: 'spike', spikeH: 1.7, tail: 'spikes', pattern: 'glow', armor: true, pose: 'roar', jaw: 0.62, size: 1, snout: 'long' };
  sp.S = { col: '#2c2036', shade: '#0b0710', hi: '#9a88b8', line: 'rgba(6,2,10,0.95)', rim: '#ff9a4a', belly: '#4a3644', mem: '#3a1626', spike: '#e0d2b8', horn: '#efe4d0', plate: '#4a3a5e', eye: '#ffffff', glow: '#ff8a2a', claw: '#f2e8d4', pattern: 'glow', patCol: '#ff8a2a', scaleA: 0.7 };
  return sp;
}
function paintUltimate(l, b, bg, c) {
  const sp = ultSpec(c), S = sp.S, R = rng(c.seed + 5), K = 0.84;
  for (const g of [l, b, bg]) { g.save(); g.translate(50, 128); g.scale(K, K); g.translate(-50, -128); }
  S.scalePat = scalePattern(l, 0.08); S.headPat = scalePattern(l, 0.004);
  /* the ground burns where the fire lands */
  const hit = [86, 121];
  bg.save(); bg.globalCompositeOperation = 'lighter';
  glow2(bg, hit[0], hit[1], 30, '#ff6a1a', 0.75); glow2(bg, hit[0], hit[1], 12, '#ffd23a', 0.9);
  bg.strokeStyle = 'rgba(255,170,60,0.85)'; bg.lineWidth = 0.9;
  for (let i = 0; i < 9; i++) { let px = hit[0], py = hit[1]; bg.beginPath(); bg.moveTo(px, py); const a = Math.PI * (0.9 + R() * 1.2); for (let k = 0; k < 5; k++) { px += Math.cos(a) * (3 + R() * 3) + (R() - 0.5) * 2; py += Math.abs(Math.sin(a)) * (1 + R()) + (R() - 0.5); bg.lineTo(px, py); } bg.stroke(); }
  bg.restore();
  /* wings, far side first */
  sp.wing = 'bat';
  const S2 = Object.assign({}, S, { mem: '#2a0e1c', glow: '#ff6a2a' });
  const spW = Object.assign({}, sp, { S: S2 });
  drawWing(l, { root: [50, 76], elbow: [64, 46], wrist: [82, 16], tips: [[98, 8], [108, 28], [104, 52], [92, 70]], trail: [64, 80], u: 1.25 }, spW, true);
  drawLeg(l, [[26, 98], [36, 108], [30, 118], [36, 124]], [9, 6, 4.2, 3.6], sp, true, 1.2);
  drawLeg(l, [[58, 88], [66, 104], [62, 116], [68, 124]], [7, 5, 3.6, 3.2], sp, true, 1.2);
  /* tail sweeping round the front */
  const tail = spline([[18, 100], [8, 108], [4, 120], [14, 128], [30, 130], [44, 128]], 10), tw = warr([10, 8, 6, 4.4, 2.6, 0.6], tail.length);
  const tt = drawTube(l, tail, tw, S, { u: 1.2, belly: bellySide(tubeOutline(tail, tw), tail), pattern: true });
  spikesAlong(l, tail, tw, tt, -bellySide(tt, tail), S, { u: 1.2, h: 1.4, from: 0.05, to: 0.9 });
  drawTailTip(l, tail[tail.length - 1], [1, 0], sp, 1.4);
  /* torso */
  const body = spline([[16, 100], [30, 94], [46, 88], [60, 82]], 12), bw = warr([12, 17, 18, 14], body.length);
  const bt = drawTube(l, body, bw, S, { u: 1.3, belly: bellySide(tubeOutline(body, bw), body), pattern: true, bellyIn: 0.3 });
  platesAlong(l, body, bw, bt, -bellySide(bt, body), S, { every: 4.2 });
  spikesAlong(l, body, bw, bt, -bellySide(bt, body), S, { u: 1.3, h: 1.1, every: 4.4 });
  runes(l, { pts: body, wd: bw, T: bt }, S, sp, 1.4);
  drawWing(l, { root: [40, 80], elbow: [26, 50], wrist: [12, 18], tips: [[-4, 10], [-8, 34], [-4, 58], [8, 76]], trail: [28, 88], u: 1.3 }, spW, false);
  drawLeg(l, [[24, 100], [34, 110], [27, 119], [33, 125]], [11, 7, 4.8, 4], sp, false, 1.3);
  drawLeg(l, [[56, 90], [64, 106], [60, 117], [66, 125]], [8, 5.6, 4, 3.4], sp, false, 1.3);
  /* three necks and heads: lightning (high, looking up), laser (middle), fire (low) */
  const heads = [
    { end: [34, 40], ctrl: [[56, 84], [46, 70], [36, 56], [34, 41]], a: -1.38, s: 19, el: 'lightning', glow: '#9ad4ff', eye: '#e8f6ff', horn: 'swept' },
    { end: [70, 46], ctrl: [[60, 82], [62, 68], [64, 56], [69, 47]], a: -0.12, s: 20, el: 'laser', glow: '#ff5ae0', eye: '#ffe8ff', horn: 'crown' },
    { end: [76, 70], ctrl: [[60, 86], [68, 84], [74, 78], [76, 71]], a: 0.9, s: 19, el: 'fire', glow: '#ff8a2a', eye: '#fff0a0', horn: 'curl' }
  ];
  const outs = [];
  for (const h of heads) {
    const hs = Object.assign({}, sp, { horn: h.horn, S: Object.assign({}, S, { rim: h.glow, glow: h.glow, eye: h.eye, mem: dk(h.glow, 0.5) }) });
    const pts = spline(h.ctrl, 10), wd = warr([9.6, 8.4, 7.4, 6.8], pts.length);
    const nt = drawTube(l, pts, wd, hs.S, { u: 1.2, belly: bellySide(tubeOutline(pts, wd), pts), pattern: true });
    spikesAlong(l, pts, wd, nt, -bellySide(nt, pts), hs.S, { u: 1.2, h: 1.2, every: 3.4 });
    platesAlong(l, pts, wd, nt, -bellySide(nt, pts), hs.S, { every: 3.4, to: 0.8 });
    const o = drawHead(l, { x: h.end[0], y: h.end[1], a: h.a, s: h.s }, hs, { jaw: 0.62 });
    l.save(); l.translate(h.end[0], h.end[1]); l.rotate(h.a); l.scale(h.s, h.s);
    l.globalCompositeOperation = 'lighter'; l.fillStyle = hexA(h.glow, 0.85);
    for (let i = 0; i < 5; i++) { const bx = 0.04 + i * 0.09, by = -0.26 - Math.sin(i / 4 * Math.PI) * 0.08; l.beginPath(); l.arc(bx, by, 0.022, 0, 7); l.fill(); }
    l.restore();
    glow2(l, o.eye[0], o.eye[1], 7, h.glow, 0.9);
    outs.push([o, h]);
  }
  /* breath on its own layer so it bursts out past the frame */
  const BR = rng(c.seed + 99);
  for (const [o, h] of outs) {
    if (h.el === 'lightning') {
      for (let k = 0; k < 3; k++) breathFX(b, 'lightning', o.mouth, [o.dir[0] + (k - 1) * 0.26, o.dir[1]], 62 + k * 5, 0.7, BR, { glow: '#9ad4ff' });
    } else if (h.el === 'laser') {
      breathFX(b, 'laser', o.mouth, o.dir, 80, 1.8, BR, { glow: '#ff5ae0' });
      breathFX(b, 'laser', o.mouth, o.dir, 80, 0.5, BR, { glow: '#7af0ff' });
    } else {
      const dx = hit[0] - o.mouth[0], dy = hit[1] - o.mouth[1], d = Math.hypot(dx, dy);
      breathFX(b, 'fire', o.mouth, [dx / d, dy / d], d, 1.15, BR, { glow: '#ff8a2a' });
      b.save(); b.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 22; i++) { const px = hit[0] + (BR() - 0.5) * 26, py = hit[1] + (BR() - 0.5) * 4, h2 = 4 + BR() * 10; const g = b.createLinearGradient(px, py, px, py - h2); g.addColorStop(0, hexA('#ffd23a', 0.75)); g.addColorStop(0.5, hexA('#ff6a1a', 0.45)); g.addColorStop(1, hexA('#ff3a10', 0)); b.fillStyle = g; b.beginPath(); b.moveTo(px - 2, py); b.quadraticCurveTo(px - 1, py - h2 * 0.6, px + (BR() - 0.5) * 2, py - h2); b.quadraticCurveTo(px + 1.5, py - h2 * 0.5, px + 2, py); b.fill(); }
      b.restore();
    }
  }
  for (const g of [l, b, bg]) g.restore();
}
