// The isometric view: a canvas, the camera, and the drawing helpers every scene is built from.
// Projection: ix = (x - y) * 32, iy = (x + y) * 16 - z * ZPX, in "iso pixels"; the camera scales those to the screen.
const IW = 32, IH = 16, ZPX = 38;
const cv = $('#cv'), cx = cv.getContext('2d');
const V = { w: 0, h: 0, dpr: 1, k: 1, W: 0, H: 0, ox: 0, oy: 0 };
function resize() {
  const q = G.quality;
  V.dpr = Math.min(window.devicePixelRatio || 1, q === 'low' ? 1 : q === 'medium' ? 1.5 : 2);
  V.W = innerWidth; V.H = innerHeight;
  V.w = cv.width = Math.round(V.W * V.dpr); V.h = cv.height = Math.round(V.H * V.dpr);
  cv.style.width = V.W + 'px'; cv.style.height = V.H + 'px';
  // zoom: about 15 tiles across a phone, 22 across a laptop
  const across = clamp(V.W / 58, 13, 24);
  V.baseZoom = V.W / (across * IW * 2); G.cam.zoom = V.baseZoom * camZoomMul();
}
addEventListener('resize', resize);
// parkour games pull the camera back a little so you can see the next jump
function camZoomMul() { return G.screen === 'game' && G.mg && G.mg.zoom ? G.mg.zoom : 1; }
const isoX = (x, y) => (x - y) * IW;
const isoY = (x, y, z = 0) => (x + y) * IH - z * ZPX;
// apply the camera to the context, so draw code can work in iso pixels
function camApply(c = cx) {
  const k = G.cam.zoom * V.dpr; V.k = k;
  const sh = G.cam.shake * (S.set.shake == null ? 1 : S.set.shake);
  const jx = sh ? (Math.random() - .5) * sh * 14 : 0, jy = sh ? (Math.random() - .5) * sh * 14 : 0;
  V.ox = V.w / 2 - (isoX(G.cam.x, G.cam.y) + jx) * k; V.oy = V.h / 2 - (isoY(G.cam.x, G.cam.y, G.cam.z) + jy) * k;
  c.setTransform(k, 0, 0, k, V.ox, V.oy);
}
// world point -> screen CSS pixels (for HTML labels)
function toScreen(x, y, z = 0) { return [(isoX(x, y) * V.k + V.ox) / V.dpr, (isoY(x, y, z) * V.k + V.oy) / V.dpr]; }
// screen CSS pixels -> floor point (z = 0)
function fromScreen(sx, sy) {
  const ix = (sx * V.dpr - V.ox) / V.k, iy = (sy * V.dpr - V.oy) / V.k;
  return [(ix / IW + iy / IH) / 2, (iy / IH - ix / IW) / 2];
}
// the floor tiles the screen can see, with a margin for tall things
function visibleTiles(margin = 3) {
  const a = fromScreen(0, 0), b = fromScreen(V.W, 0), c = fromScreen(0, V.H + 200), d = fromScreen(V.W, V.H + 200);
  return { x0: Math.floor(Math.min(a[0], b[0], c[0], d[0])) - margin, x1: Math.ceil(Math.max(a[0], b[0], c[0], d[0])) + margin, y0: Math.floor(Math.min(a[1], b[1], c[1], d[1])) - margin, y1: Math.ceil(Math.max(a[1], b[1], c[1], d[1])) + margin };
}

// colour helpers (cached, because boxes ask for the same shades every frame)
const _shade = new Map();
function shade(hex, f) {
  const key = hex + f; let v = _shade.get(key); if (v) return v;
  let h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join('');
  let r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  if (f > 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; } else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  v = `rgb(${r | 0},${g | 0},${b | 0})`; _shade.set(key, v); return v;
}
function rgba(hex, a) { let h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`; }

// paths in iso space
function pQuad(c, x, y, z, w, d) { c.moveTo(isoX(x, y), isoY(x, y, z)); c.lineTo(isoX(x + w, y), isoY(x + w, y, z)); c.lineTo(isoX(x + w, y + d), isoY(x + w, y + d, z)); c.lineTo(isoX(x, y + d), isoY(x, y + d, z)); c.closePath(); }
// a box: top, the +y face (left on screen) and the +x face (right on screen). faces: bit 1 top, 2 left, 4 right
function isoBox(c, x, y, z, w, d, h, col, faces = 7, topCol, outline = true) {
  const t = z + h;
  if (faces & 2) { c.fillStyle = shade(col, -.18); c.beginPath(); c.moveTo(isoX(x, y + d), isoY(x, y + d, t)); c.lineTo(isoX(x + w, y + d), isoY(x + w, y + d, t)); c.lineTo(isoX(x + w, y + d), isoY(x + w, y + d, z)); c.lineTo(isoX(x, y + d), isoY(x, y + d, z)); c.closePath(); c.fill(); }
  if (faces & 4) { c.fillStyle = shade(col, -.34); c.beginPath(); c.moveTo(isoX(x + w, y), isoY(x + w, y, t)); c.lineTo(isoX(x + w, y + d), isoY(x + w, y + d, t)); c.lineTo(isoX(x + w, y + d), isoY(x + w, y + d, z)); c.lineTo(isoX(x + w, y), isoY(x + w, y, z)); c.closePath(); c.fill(); }
  if (faces & 1) { c.fillStyle = topCol || shade(col, .08); c.beginPath(); pQuad(c, x, y, t, w, d); c.fill(); }
  if (outline) {
    c.strokeStyle = 'rgba(30,23,64,.35)'; c.lineWidth = 1; c.beginPath();
    if (faces & 1) { c.moveTo(isoX(x, y + d), isoY(x, y + d, t)); c.lineTo(isoX(x + w, y + d), isoY(x + w, y + d, t)); c.lineTo(isoX(x + w, y), isoY(x + w, y, t)); }
    if (faces & 2) { c.moveTo(isoX(x, y + d), isoY(x, y + d, t)); c.lineTo(isoX(x, y + d), isoY(x, y + d, z)); }
    if ((faces & 6) === 6 || (faces & 4)) { c.moveTo(isoX(x + w, y + d), isoY(x + w, y + d, t)); c.lineTo(isoX(x + w, y + d), isoY(x + w, y + d, z)); }
    c.stroke();
  }
}
// draw on the +y face (u along x, v up) or the +x face (u along y): a helper for screens, signs and shelves
function faceY(c, x, y, z, u, v) { return [isoX(x + u, y), isoY(x + u, y, z + v)]; }
function faceX(c, x, y, z, u, v) { return [isoX(x, y + u), isoY(x, y + u, z + v)]; }
function faceRect(c, side, x, y, z, u0, v0, u1, v1) {
  const f = side === 'y' ? faceY : faceX;
  const a = f(c, x, y, z, u0, v0), b = f(c, x, y, z, u1, v0), d = f(c, x, y, z, u1, v1), e = f(c, x, y, z, u0, v1);
  c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.closePath();
}
function ellipse(c, x, y, z, rx, ry) { c.beginPath(); c.ellipse(isoX(x, y), isoY(x, y, z), rx * IW * 1.41, (ry == null ? rx : ry) * IH * 1.41, 0, 0, TAU); }
// a soft round shadow on the ground
function shadow(c, x, y, gz, r, a = .28) { c.fillStyle = `rgba(20,10,50,${a})`; ellipse(c, x, y, gz, r, r); c.fill(); }
// an upright cylinder (bins, barrels, pillars, balls' bodies)
function isoCyl(c, x, y, z, r, h, col, topCol) {
  const sx = isoX(x, y), rx = r * IW * 1.41, ry = r * IH * 1.41, y0 = isoY(x, y, z), y1 = isoY(x, y, z + h);
  const g = c.createLinearGradient(sx - rx, 0, sx + rx, 0); g.addColorStop(0, shade(col, -.05)); g.addColorStop(.45, shade(col, .12)); g.addColorStop(1, shade(col, -.38));
  c.fillStyle = g; c.beginPath(); c.ellipse(sx, y0, rx, ry, 0, 0, Math.PI); c.lineTo(sx - rx, y1); c.ellipse(sx, y1, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fill();
  c.fillStyle = topCol || shade(col, .15); c.beginPath(); c.ellipse(sx, y1, rx, ry, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(30,23,64,.3)'; c.lineWidth = 1; c.stroke();
}
// a shaded ball
function isoBall(c, x, y, z, r, col, spin = 0) {
  const sx = isoX(x, y), sy = isoY(x, y, z + r), pr = r * ZPX * 1.05;
  const g = c.createRadialGradient(sx - pr * .35, sy - pr * .4, pr * .1, sx, sy, pr);
  g.addColorStop(0, shade(col, .55)); g.addColorStop(.5, col); g.addColorStop(1, shade(col, -.4));
  c.fillStyle = g; c.beginPath(); c.arc(sx, sy, pr, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(30,23,64,.4)'; c.lineWidth = 1.5; c.stroke();
  return [sx, sy, pr];
}
// rounded rectangle in the current space
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// text on the floor plane or floating at a point
function floatText(c, txt, x, y, z, size = 14, col = '#fff', stroke = PAL.ink) {
  c.font = `800 ${size}px 'Baloo 2', 'Trebuchet MS', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = size / 4; c.strokeStyle = stroke; c.strokeText(txt, isoX(x, y), isoY(x, y, z)); c.fillStyle = col; c.fillText(txt, isoX(x, y), isoY(x, y, z));
}
