/* ---------- procedural card paintings: shading helpers, backdrops, the scene painter, compositing and the cache ----------
   Every card is painted on a 100 x 140 unit canvas: the clan's world, then the dragon on its own layer (so it can lift
   off the card, get a rarity glow and finishing light), its breath on another, then sparkles and a vignette. */


const FONT_D = "'Cinzel', 'Palatino Linotype', Georgia, serif", FONT_U = "'Nunito', 'Segoe UI', system-ui, sans-serif", FONT_L = "'Lilita One', 'Nunito', 'Segoe UI', system-ui, sans-serif";
const HEXC = {};
function hx(h) {
  let v = HEXC[h];
  if (v) return v;
  let s = h.replace('#', '');
  if (s.length === 3) s = s.split('').map(ch => ch + ch).join('');
  v = [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  HEXC[h] = v;
  return v;
}
function toHex(c) { return '#' + c.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
function mix(a, b, t) { const A = hx(a), B = hx(b); return toHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); }
function lt(h, k) { return mix(h, '#ffffff', k); }
function dk(h, k) { return mix(h, '#000000', k); }
function hexA(h, a) { const c = hx(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
function hue(h, deg) {
  const [r, g, b] = hx(h).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let H = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); H = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; H *= 60; }
  return hsl(H + deg, s * 100, l * 100);
}
function hsl(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return toHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}

/* path + shading helpers */
function ell(x, cx, cy, rx, ry, rot) { x.beginPath(); x.ellipse(cx, cy, Math.abs(rx), Math.abs(ry), rot || 0, 0, Math.PI * 2); }
function rrp(x, X, Y, W, H, r) { r = Math.min(r, W / 2, H / 2); x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
function poly(x, pts, open) { x.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? x.lineTo(pts[i], pts[i + 1]) : x.moveTo(pts[i], pts[i + 1]); if (!open) x.closePath(); }
function shd(x, col, cx, cy, r, o) {
  o = o || {};
  const g = x.createRadialGradient(cx - r * 0.42, cy - r * 0.5, r * 0.04, cx, cy, r * 1.25);
  g.addColorStop(0, lt(col, o.hl == null ? 0.5 : o.hl)); g.addColorStop(0.42, col); g.addColorStop(1, dk(col, o.dk == null ? 0.5 : o.dk));
  x.fillStyle = g; x.fill();
  if (o.line !== false) { x.lineWidth = o.lw || 0.9; x.strokeStyle = hexA(dk(col, 0.7), 0.85); x.stroke(); }
}
function vfill(x, col, Y, H, o) {
  o = o || {};
  const g = x.createLinearGradient(0, Y, 0, Y + H);
  g.addColorStop(0, lt(col, o.hl == null ? 0.35 : o.hl)); g.addColorStop(0.5, col); g.addColorStop(1, dk(col, o.dk == null ? 0.4 : o.dk));
  x.fillStyle = g; x.fill();
  if (o.line !== false) { x.lineWidth = o.lw || 0.9; x.strokeStyle = hexA(dk(col, 0.7), 0.85); x.stroke(); }
}
function hfill(x, col, X, W, o) {
  o = o || {};
  const g = x.createLinearGradient(X, 0, X + W, 0);
  g.addColorStop(0, lt(col, 0.3)); g.addColorStop(0.45, col); g.addColorStop(1, dk(col, 0.45));
  x.fillStyle = g; x.fill();
  if (o.line !== false) { x.lineWidth = o.lw || 0.9; x.strokeStyle = hexA(dk(col, 0.7), 0.85); x.stroke(); }
}
function blob(x, cx, cy, rx, ry, col, rot, o) { ell(x, cx, cy, rx, ry, rot); shd(x, col, cx, cy, Math.max(rx, ry), o); }
function boxs(x, X, Y, W, H, r, col, o) { rrp(x, X, Y, W, H, r); vfill(x, col, Y, H, o); }
function shine(x, cx, cy, rx, ry, a, rot) { x.save(); ell(x, cx, cy, rx, ry, rot); const g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry)); g.addColorStop(0, `rgba(255,255,255,${a == null ? 0.7 : a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fill(); x.restore(); }
function gshadow(x, cx, cy, rx, ry, a) { x.save(); x.translate(cx, cy); x.scale(1, ry / rx); const g = x.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(0,0,0,${a == null ? 0.45 : a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, rx, 0, 7); x.fill(); x.restore(); }
function glow2(x, cx, cy, r, col, a) { x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, hexA(col, a == null ? 0.7 : a)); g.addColorStop(1, hexA(col, 0)); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore(); }
function spark(x, cx, cy, s, col, a) { x.save(); x.globalAlpha = a == null ? 1 : a; x.fillStyle = col || '#fff'; x.beginPath(); x.moveTo(cx, cy - s); x.quadraticCurveTo(cx, cy, cx + s * 0.28, cy); x.quadraticCurveTo(cx, cy, cx, cy + s); x.quadraticCurveTo(cx, cy, cx - s * 0.28, cy); x.quadraticCurveTo(cx, cy, cx, cy - s); x.moveTo(cx - s * 0.7, cy); x.quadraticCurveTo(cx, cy, cx, cy - s * 0.2); x.quadraticCurveTo(cx, cy, cx + s * 0.7, cy); x.quadraticCurveTo(cx, cy, cx, cy + s * 0.2); x.closePath(); x.fill(); x.restore(); }
function strokeL(x, pts, col, w, cap) { poly(x, pts, true); x.lineWidth = w; x.strokeStyle = col; x.lineCap = cap || 'round'; x.lineJoin = 'round'; x.stroke(); }
function eye(x, cx, cy, r, o) {
  o = o || {};
  ell(x, cx, cy, r, r * (o.tall || 1.1)); x.fillStyle = o.white || '#ffffff'; x.fill(); x.lineWidth = 0.6; x.strokeStyle = 'rgba(0,0,0,0.5)'; x.stroke();
  const px = cx + (o.lx || 0.15) * r, py = cy + (o.ly || 0.1) * r;
  ell(x, px, py, r * 0.62, r * 0.68); x.fillStyle = o.iris || '#2a1a14'; x.fill();
  ell(x, px - r * 0.22, py - r * 0.28, r * 0.24, r * 0.24); x.fillStyle = '#ffffff'; x.fill();
}
function smile(x, cx, cy, w, col) { x.beginPath(); x.arc(cx, cy - w * 0.4, w, 0.25 * Math.PI, 0.75 * Math.PI); x.lineWidth = 0.9; x.strokeStyle = col || '#2a1a14'; x.lineCap = 'round'; x.stroke(); }
function cheeks(x, cx, cy, sep, r) { for (const s of [-1, 1]) { ell(x, cx + s * sep, cy, r, r * 0.6); x.fillStyle = 'rgba(255,110,130,0.4)'; x.fill(); } }

/* ---------- backdrops ---------- */
function skyGrad(x, top, mid, bot, h) { const g = x.createLinearGradient(0, 0, 0, h || 140); g.addColorStop(0, top); g.addColorStop(0.6, mid); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, 100, 140); }
function ridge(x, R, y0, amp, col, step, jag) {
  x.beginPath(); x.moveTo(0, 140);
  for (let px = -5; px <= 105; px += step || 6) x.lineTo(px, y0 + Math.sin(px * 0.07 + R() * 0.4) * amp + (R() - 0.5) * (jag || 2));
  x.lineTo(100, 140); x.closePath(); x.fillStyle = col; x.fill();
}
function hills(x, R, y0, col) {
  x.beginPath(); x.moveTo(0, 140); x.lineTo(0, y0);
  let px = 0;
  while (px < 100) { const w = 25 + R() * 30, h = 5 + R() * 8; x.quadraticCurveTo(px + w / 2, y0 - h * 2, px + w, y0 + (R() - 0.5) * 4); px += w; }
  x.lineTo(100, 140); x.closePath();
  const g = x.createLinearGradient(0, y0 - 15, 0, 140); g.addColorStop(0, lt(col, 0.15)); g.addColorStop(1, dk(col, 0.35)); x.fillStyle = g; x.fill();
}
function cloud(x, cx, cy, s, col, a) {
  x.save(); x.globalAlpha = a == null ? 0.95 : a;
  const parts = [[0, 0, 1], [-0.9, 0.25, 0.7], [0.9, 0.25, 0.75], [-0.4, -0.35, 0.75], [0.45, -0.3, 0.7]];
  for (const [ox, oy, r] of parts) { ell(x, cx + ox * s, cy + oy * s, r * s, r * s * 0.85); const g = x.createRadialGradient(cx + ox * s - r * s * 0.3, cy + oy * s - r * s * 0.4, 0, cx + ox * s, cy + oy * s, r * s); g.addColorStop(0, '#ffffff'); g.addColorStop(1, col || '#d8e0ee'); x.fillStyle = g; x.fill(); }
  x.restore();
}
function pine(x, cx, by, h, col) { x.fillStyle = dk(col, 0.4); x.fillRect(cx - h * 0.04, by - h * 0.2, h * 0.08, h * 0.2); for (let k = 0; k < 3; k++) { poly(x, [cx, by - h + k * h * 0.22, cx - h * 0.26, by - h * 0.32 + k * h * 0.12, cx + h * 0.26, by - h * 0.32 + k * h * 0.12]); x.fillStyle = k % 2 ? col : dk(col, 0.12); x.fill(); } }
function roundTree(x, cx, by, h, col) { x.fillStyle = '#5a3a22'; x.fillRect(cx - h * 0.05, by - h * 0.45, h * 0.1, h * 0.45); blob(x, cx, by - h * 0.62, h * 0.32, h * 0.3, col, 0, { line: false }); }
function palm(x, cx, by, h) {
  x.strokeStyle = '#8a5a2a'; x.lineWidth = h * 0.06; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, by); x.quadraticCurveTo(cx + h * 0.15, by - h * 0.5, cx + h * 0.05, by - h); x.stroke();
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.55; x.strokeStyle = k % 2 ? '#2a8a3a' : '#3aa84a'; x.lineWidth = h * 0.05; x.beginPath(); x.moveTo(cx + h * 0.05, by - h); x.quadraticCurveTo(cx + h * 0.05 + Math.cos(a) * h * 0.35, by - h + Math.sin(a) * h * 0.2 - h * 0.1, cx + h * 0.05 + Math.cos(a) * h * 0.5, by - h + h * 0.15 + Math.abs(Math.cos(a)) * h * 0.1); x.stroke(); }
}
function stars(x, R, n, maxY, col) { for (let i = 0; i < n; i++) { const s = R(); x.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; const px = R() * 100, py = R() * (maxY || 140); if (s > 0.94) spark(x, px, py, 1.6 + R() * 1.6, col || '#ffffff', 0.9); else x.fillRect(px, py, s > 0.7 ? 0.7 : 0.4, s > 0.7 ? 0.7 : 0.4); } }
function nebula(x, R, cols, n) { x.save(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) glow2(x, R() * 100, R() * 140, 20 + R() * 35, cols[i % cols.length], 0.22 + R() * 0.2); x.restore(); }
function bokeh(x, R, n, cols, a) { x.save(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const r = 2 + R() * 7; ell(x, R() * 100, R() * 140, r, r); x.fillStyle = hexA(cols[i % cols.length], (a || 0.18) * (0.5 + R())); x.fill(); } x.restore(); }
function rays(x, cx, cy, n, col, a, spread) { x.save(); x.globalCompositeOperation = 'lighter'; x.translate(cx, cy); for (let i = 0; i < n; i++) { x.rotate(Math.PI * 2 / n); const g = x.createLinearGradient(0, 0, 120, 0); g.addColorStop(0, hexA(col, a)); g.addColorStop(1, hexA(col, 0)); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(130, -(spread || 6)); x.lineTo(130, spread || 6); x.fill(); } x.restore(); }
function floorPlane(x, y, col) { const g = x.createLinearGradient(0, y, 0, 140); g.addColorStop(0, lt(col, 0.1)); g.addColorStop(1, dk(col, 0.45)); x.fillStyle = g; x.fillRect(0, y, 100, 140 - y); }

/* ---------- compositing, caching ----------
   Each card paints as two images: the background scene (a JPEG) and the subject on its own transparent layer (WebP, or PNG),
   so the card can lift the subject off the art and let it break out over the frame. Landscape scenes stay a single image. */
const ART = { img: new Map(), wait: new Map(), queue: [], busy: false, W: 512 };
const POP_S = 1.12;
function popBox(lay) {
  const W = lay.width, H = lay.height, d = lay.getContext('2d').getImageData(0, 0, W, H).data;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x0, y0, x1, y1 };
}
let BRUSH = null;
function brushTile() {
  if (BRUSH) return BRUSH;
  const c = document.createElement('canvas'); c.width = c.height = 96;
  const x = c.getContext('2d'), R = rng(4242);
  for (let i = 0; i < 140; i++) { const px = R() * 96, py = R() * 96, L = 4 + R() * 9, a = -0.7 + (R() - 0.5) * 0.5; x.strokeStyle = R() < 0.5 ? `rgba(255,255,255,${0.04 + R() * 0.05})` : `rgba(0,0,0,${0.05 + R() * 0.06})`; x.lineWidth = 0.6 + R() * 1.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke(); }
  return (BRUSH = c);
}
/* art is painted as a generator that pauses between its heavy stages (the world, the dragon's layers, each lighting
   pass, the final composite), so the art queue can spread one card over several frames; paintArt runs it straight through */
function paintArt(c, W) { const g = paintArtGen(c, W); let st; while (!(st = g.next()).done); return st.value; }
function* paintArtGen(c, W) {
  const H = Math.round(W * 1.4), k = W / 100;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  x.scale(k, k);
  const R = rng(c.seed), cat = CAT[c.cat], top = c.r === TOP, prime = c.r === PRIME, pdef = prime ? PRIME_DEF[c.p.k] : null;
  /* a Primeval card is painted as a bespoke dragon over its own world */
  const pc = prime ? primeCard(c) : isHi(c.r) ? hiCard(c) : c;
  const spec = top ? null : dragonSpec(pc);
  const world = { perch: !!spec && spec.pose === 'perch' && spec.plan !== 'seaserpent' && spec.plan !== 'serpent', ground: 123 };
  if (pdef) pdef.bg(x, R, world); else (WORLDS[cat.bg] || WORLDS.volcano)(x, R, world);
  const env = envFor(cat, cat.bg);
  if (!top) worldDepth(x, cv, W, H, env);
  if (prime) { glow2(x, 50, 78, 54, pdef.col, 0.32); rays(x, 50, 74, 22, pdef.col, 0.08, 6); }
  else if (!top && c.r >= 2) glow2(x, 50, 80, 30 + c.r * 6, RAR[c.r].col, 0.18 + c.r * 0.05);
  if (!top && !prime && c.r >= 4) rays(x, 50, 78, 12 + c.r * 2, RAR[c.r].col, 0.1, 5);
  yield;
  const lay = document.createElement('canvas'); lay.width = W; lay.height = H;
  const l = lay.getContext('2d'); l.scale(k, k);
  const brc = document.createElement('canvas'); brc.width = W; brc.height = H;
  const b = brc.getContext('2d'); b.scale(k, k);
  if (top) { paintUltimate(l, b, x, c); litLayer(l, 'body', env, { amount: 0.5, spec: 1.3 }); }
  else {
    const res = paintDragon(l, pc, world, { defer: true }), sp = res.sp;
    yield;
    if (res.lay) { yield* composeLitGen(l, res.lay, pc, world); if (res.after) res.after(); yield; }
    if (pdef) pdef.over(l, b, x, res, rng(c.seed + 5));
    if (pc.hi) hiOverlay(l, x, res, pc.hi, cat, rng(c.seed + 6));
    /* grain and the world's light settle onto the hide; the dragon gets a contact shadow on the ground */
    l.save(); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-atop';
    l.fillStyle = l.createPattern(noiseTile(), 'repeat'); l.fillRect(0, 0, W, H);
    const wt = l.createLinearGradient(0, 0, 0, H); wt.addColorStop(0, hexA(cat.glow, 0.1)); wt.addColorStop(0.6, 'rgba(0,0,0,0)'); wt.addColorStop(1, 'rgba(0,0,0,0.18)'); l.fillStyle = wt; l.fillRect(0, 0, W, H);
    /* the key light falls off across the whole creature, warm top left to cool shadow bottom right, and a fine brush
       texture breaks up the clean digital edges */
    const kl = l.createLinearGradient(0, 0, W, H); kl.addColorStop(0, 'rgba(255,236,210,0.10)'); kl.addColorStop(0.5, 'rgba(0,0,0,0)'); kl.addColorStop(1, 'rgba(14,6,30,0.24)'); l.fillStyle = kl; l.fillRect(0, 0, W, H);
    l.globalAlpha = 0.5; l.fillStyle = l.createPattern(brushTile(), 'repeat'); l.fillRect(0, 0, W, H); l.globalAlpha = 1;
    l.restore();
    if (['stand', 'sit', 'lie', 'perch', 'roar', 'rear', 'coil'].includes(sp.pose) && sp.plan !== 'seaserpent') { gshadow(x, res.pl.cx, res.pl.gy + 0.6, (sp.pose === 'lie' ? 36 : sp.pose === 'coil' ? 34 : 26) * res.pl.s, 4.2 * res.pl.s, 0.6); gshadow(x, res.pl.cx, res.pl.gy + 0.3, (sp.pose === 'lie' ? 24 : 16) * res.pl.s, 1.5 * res.pl.s, 0.55); groundFx(x, cat.bg, res.pl.cx, res.pl.gy, res.pl.s, rng(c.seed + 31)); }
    yield;
    if (sp.breath) {
      const rr = prime || isHi(c.r) ? 5 : c.r, BR = rng(c.seed + 99), len = sp.breath === 'puff' ? 9 : [0, 0, 36, 42, 44, 46, 50][rr], pw = sp.breath === 'puff' ? 0.45 : [0, 0, 0.95, 1.1, 1.2, 1.3, 1.4][rr];
      for (const o of res.outs) breathFX(b, sp.breath, o.mouth, o.dir, len * (res.pl.s / 0.9), pw / Math.sqrt(res.outs.length), BR, sp.S);
    }
  }
  yield;
  let pop = null, ax = 50, ay = 84, ps = POP_S;
  const bx = popBox(lay);
  if (bx) {
    ax = (bx.x0 + bx.x1) / 2 / W * 100; ay = Math.min(bx.y1 / H * 100 + 0.5, 97);
    /* grow the subject until its top breaks out past the frame, without spilling far off the sides */
    const yt = bx.y0 / H * 100, xl = bx.x0 / W * 100, xr = bx.x1 / W * 100;
    ps = Math.min((ay + 9) / Math.max(1, ay - yt), (ax + 10) / Math.max(1, ax - xl), (110 - ax) / Math.max(1, xr - ax), 1.4);
    ps = top ? 1.07 : Math.max(1.08, ps);
  }
  yield;
  /* the subject gets its own canvas with room around it for the glow, a clear-coat shine and a lit rim */
  pop = document.createElement('canvas'); pop.width = W; pop.height = H;
  const q = pop.getContext('2d');
  if (top) { q.shadowColor = 'rgba(40,0,0,0.9)'; q.shadowBlur = W * 0.035; q.drawImage(lay, 0, 0); q.shadowColor = TOP_COL; q.shadowBlur = W * 0.03; q.globalAlpha = 0.75; q.drawImage(lay, 0, 0); q.globalAlpha = 1; }
  else if (c.r >= 3) { q.shadowColor = RAR[c.r].col; q.shadowBlur = W * 0.045; q.globalAlpha = 0.85; q.drawImage(lay, 0, 0); q.globalAlpha = 1; }
  else if (c.r >= 1) { q.shadowColor = hexA(RAR[c.r].col, 0.7); q.shadowBlur = W * 0.02; q.drawImage(lay, 0, 0); }
  q.shadowColor = 'transparent'; q.shadowBlur = 0;
  q.filter = 'saturate(1.15) contrast(1.06)';
  q.drawImage(lay, 0, 0);
  q.filter = 'none';
  yield;
  const sh = document.createElement('canvas'); sh.width = W; sh.height = H;
  const s2 = sh.getContext('2d');
  s2.drawImage(lay, 0, 0);
  s2.globalCompositeOperation = 'source-in';
  const lg2 = s2.createLinearGradient(0, 0, W * 0.55, H * 0.75);
  lg2.addColorStop(0, 'rgba(255,255,255,0.3)'); lg2.addColorStop(0.45, 'rgba(255,255,255,0.06)'); lg2.addColorStop(1, 'rgba(255,255,255,0)');
  s2.fillStyle = lg2; s2.fillRect(0, 0, W, H);
  q.globalCompositeOperation = 'source-atop';
  q.drawImage(sh, 0, 0);
  /* breath fades out before the edge of its layer, so it never shows a hard cut when it bursts past the frame */
  b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'destination-in';
  const fx2 = b.createLinearGradient(0, 0, W, 0); fx2.addColorStop(0, 'rgba(0,0,0,0)'); fx2.addColorStop(0.07, '#000'); fx2.addColorStop(0.93, '#000'); fx2.addColorStop(1, 'rgba(0,0,0,0)');
  b.fillStyle = fx2; b.fillRect(0, 0, W, H);
  const fy2 = b.createLinearGradient(0, 0, 0, H); fy2.addColorStop(0, 'rgba(0,0,0,0)'); fy2.addColorStop(0.06, '#000'); fy2.addColorStop(1, '#000');
  b.fillStyle = fy2; b.fillRect(0, 0, W, H);
  q.globalCompositeOperation = 'lighter';
  q.drawImage(brc, 0, 0);
  q.globalCompositeOperation = 'source-over';
  yield;
  /* the subject's shadow falls on the card under where the lifted subject sits */
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
  const AX = ax / 100 * W, AY = ay / 100 * H, sc = ps;
  x.filter = `blur(${Math.round(W * 0.018)}px)`;
  x.globalAlpha = 0.5;
  x.translate(AX + W * 0.025, AY + W * 0.035); x.scale(sc, sc); x.translate(-AX, -AY);
  const blk = document.createElement('canvas'); blk.width = W; blk.height = H;
  const b2 = blk.getContext('2d'); b2.drawImage(lay, 0, 0); b2.globalCompositeOperation = 'source-in'; b2.fillStyle = 'rgb(6,4,16)'; b2.fillRect(0, 0, W, H);
  x.drawImage(blk, 0, 0);
  x.restore();
  yield;
  const FR = rng(c.seed + 9);
  if (c.r >= 3) for (let i = 0; i < 4 + c.r * 2; i++) spark(x, FR() * 100, FR() * 140, 0.8 + FR() * 2, top ? hsl(FR() * 360, 90, 80) : '#ffffff', 0.4 + FR() * 0.5);
  const vg = x.createRadialGradient(50, 70, 40, 50, 70, 95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, top ? 'rgba(20,0,0,0.6)' : 'rgba(0,0,0,0.4)');
  x.fillStyle = vg; x.fillRect(0, 0, 100, 140);
  const lg = x.createLinearGradient(0, 0, 100, 140);
  lg.addColorStop(0, 'rgba(255,255,255,0.1)'); lg.addColorStop(0.4, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(0,0,30,0.12)');
  x.fillStyle = lg; x.fillRect(0, 0, 100, 140);
  yield;
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const o = out.getContext('2d');
  o.filter = 'saturate(1.08) contrast(1.07) brightness(1.02)';
  o.drawImage(cv, 0, 0);
  o.filter = 'none';
  /* a light grade toward the world's key light, and fine film grain */
  o.globalCompositeOperation = 'soft-light'; o.fillStyle = `rgba(${env.key.map(v => Math.round(v * 255)).join(',')},0.22)`; o.fillRect(0, 0, W, H);
  o.globalCompositeOperation = 'overlay'; o.globalAlpha = 0.08; o.fillStyle = o.createPattern(noiseTile(), 'repeat'); o.fillRect(0, 0, W, H);
  o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
  return { bg: out, pop, ax, ay, ps };
}
function canvasURL(cv, q, type) {
  type = type || 'image/jpeg';
  return new Promise(res => {
    if (cv.toBlob) cv.toBlob(b => res(b ? URL.createObjectURL(b) : cv.toDataURL(type, q)), type, q);
    else res(cv.toDataURL(type, q));
  });
}
/* art is painted lazily, one card per tick, and cached as compressed image URLs: { bg, pop, ax, ay } */
function artURL(id) {
  if (ART.img.has(id)) return Promise.resolve(ART.img.get(id));
  if (ART.wait.has(id)) return ART.wait.get(id).p;
  let res; const p = new Promise(r => { res = r; });
  ART.wait.set(id, { p, res });
  ART.queue.push(id);
  pumpArt();
  return p;
}
function artNow(id) { return ART.img.get(id); }
function pumpArt() {
  if (ART.busy || !ART.queue.length) return;
  ART.busy = true;
  const run = async () => {
    /* while the collection is being scrolled, painting waits so the scroll stays smooth */
    const hold = ART.hold ? ART.hold - performance.now() : 0;
    if (hold > 0) { setTimeout(run, hold + 10); return; }
    const id = ART.queue.shift();
    if (!id) { ART.busy = false; return; }
    let a = { bg: '', pop: '', ax: 50, ay: 84, ps: POP_S };
    try {
      /* one stage per frame: the browser gets to draw between stages, so a card never blocks the screen for long, and a
         scroll or a flip pauses the card between stages as well as between cards */
      const g = paintArtGen(CARD[id], ART.W); let st;
      while (!(st = g.next()).done) await new Promise(res => { let ok = false; const go = () => { if (ok) return; const h = ART.hold ? ART.hold - performance.now() : 0; if (h > 0) { setTimeout(go, h + 10); return; } ok = true; res(); }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 60); });
      const r = st.value;
      a = { bg: await canvasURL(r.bg, 0.9), pop: r.pop ? await canvasURL(r.pop, 0.9, 'image/webp') : '', ax: r.ax, ay: r.ay, ps: r.ps };
    } catch (e) { console.warn('art', id, e); }
    ART.img.set(id, a);
    const w = ART.wait.get(id); ART.wait.delete(id);
    if (w) w.res(a);
    ART.busy = false;
    pumpArt();
  };
  setTimeout(run, 0);
}
function prioritiseArt(ids) { for (const id of ids.slice().reverse()) { const i = ART.queue.indexOf(id); if (i > 0) { ART.queue.splice(i, 1); ART.queue.unshift(id); } } pumpArt(); }
/* the far world goes soft and hazy behind the dragon; the near ground stays sharp */
function worldDepth(x, cv, W, H, env) {
  const t = document.createElement('canvas'); t.width = W; t.height = H;
  const q = t.getContext('2d');
  q.filter = `blur(${Math.max(1, Math.round(W * 0.006))}px)`; q.drawImage(cv, 0, 0); q.filter = 'none';
  q.globalCompositeOperation = 'destination-in';
  const g = q.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#000'); g.addColorStop(0.6, '#000'); g.addColorStop(0.8, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, W, H);
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(t, 0, 0);
  const sky = env.sky.map(v => Math.round(v * 255)).join(','), hz = x.createLinearGradient(0, H * 0.42, 0, H * 0.9);
  hz.addColorStop(0, `rgba(${sky},0)`); hz.addColorStop(0.62, `rgba(${sky},0.18)`); hz.addColorStop(1, `rgba(${sky},0)`); x.fillStyle = hz; x.fillRect(0, 0, W, H);
  x.restore();
}
/* a little of the ground reacts where the dragon stands: dust, snow, coins, leaves or splashes */
function groundFx(x, bg, cx, gy, s, R) {
  const kind = /desert|canyon|savanna|volcano|ashland|forge|obsidian|apocalypse|bones|ruins/.test(bg) ? 'dust' : /glacier|alpine|saltflat|aurora/.test(bg) ? 'snow' : bg === 'hoard' ? 'coin' : /forest|jungle|meadow|bamboo|fungal/.test(bg) ? 'leaf' : /ocean|reef|swamp|fogmarsh/.test(bg) ? 'splash' : 'dust';
  for (let i = 0; i < 16; i++) {
    const a = R() * Math.PI, px = cx + Math.cos(a) * (12 + R() * 20) * s * (R() < 0.5 ? -1 : 1), py = gy + 0.5 + R() * 3.2 * s, r = (0.35 + R() * 0.7) * s;
    if (kind === 'dust') { glow2(x, px, py - r * 1.5, r * 3.2, '#d8c0a0', 0.12); ell(x, px, py, r * 0.7, r * 0.45); x.fillStyle = 'rgba(40,28,20,0.7)'; x.fill(); }
    else if (kind === 'snow') { ell(x, px, py, r * 1.1, r * 0.55); x.fillStyle = 'rgba(244,250,255,0.9)'; x.fill(); ell(x, px + r * 0.2, py + r * 0.2, r * 0.9, r * 0.3); x.fillStyle = 'rgba(150,180,210,0.5)'; x.fill(); }
    else if (kind === 'coin') { ell(x, px, py, r * 0.9, r * 0.4); x.fillStyle = '#e8b030'; x.fill(); ell(x, px - r * 0.2, py - r * 0.1, r * 0.4, r * 0.15); x.fillStyle = '#fff0b0'; x.fill(); }
    else if (kind === 'leaf') { x.save(); x.translate(px, py); x.rotate(R() * 3); ell(x, 0, 0, r, r * 0.4); x.fillStyle = R() < 0.5 ? '#5a7a2a' : '#8a6a2a'; x.fill(); x.restore(); }
    else { x.strokeStyle = 'rgba(220,240,255,0.55)'; x.lineWidth = 0.25; x.beginPath(); x.ellipse(px, py, r * 1.6, r * 0.45, 0, Math.PI, 0); x.stroke(); }
  }
}
