// GLIDER HILL: the world of "Nose Down". A big round grassy hill with a wooden launch ramp at the edge of its flat top,
// looking down a long, wide valley: a patchwork of fields, a winding river, a little village of white houses with red
// roofs, the miller's windmill and a haystack at the foot of the hill, lollipop oaks and dark firs, a dirt road down the
// valley to the finish line (two poles, a FINISH banner, bunting) far away, and blue mountains all around.
// Built low-detail on purpose: flat colours (no photo textures), so celShade() turns it into clean toon bands with ink
// outlines, and a painted sky. The gliders are simple wood-and-cloth hang-glider wings (makeGlider), striped or patched.
// Also: the explainer wing, a big cut-through wing (an airfoil rib) on a stand on the hilltop, for the "why" shots.
import * as THREE from "three";
import { V, clamp, lerp, smooth, rng, canvas, ctex } from "./kit.js";
import { grassField } from "./valley.js";
import { paintedSky } from "./celshade.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2;
const NP = new Float32Array(512); { const r = rng(919); for (let i = 0; i < 512; i++) NP[i] = r(); }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const h = (a, b) => NP[((a * 73 + b * 151) & 511 + 512) & 511]; return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); }
function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += vnoise(x * f, y * f) * a; n += a; a *= 0.5; f *= 2.03; } return s / n; }

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const rod = (a, b, r, mat) => { const d = a.distanceTo(b), m = mesh(new THREE.CylinderGeometry(r, r, d, 8), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return m; };

// ------------------------------------------------------------------ the land
export const HILLC = V(0, 0, 12), LAUNCH = V(0, 0, -1.5), HAY = V(-9, 0, -60), MILL = V(-24, 0, -70), FIN = V(2, 0, -330), VILLAGE = V(-58, 0, -128), EXPL = V(-4, 0, 17);
export const riverX = (z) => 62 + 22 * Math.sin(z * 0.011 + 0.6) + 10 * Math.sin(z * 0.027);
export function heightAt(x, z) {
  const d = Math.hypot(x - HILLC.x, (z - HILLC.z) * 0.85), t = clamp((d - 12) / 76);
  let h = 32 * Math.pow(1 - Math.pow(t, 0.75), 1.3) + 0.8 * (1 - smooth(0, 12, d)) * (fbm(x * 0.08, z * 0.08, 2) - 0.5);
  h -= 0.02 * Math.max(0, -z - 40);
  const rx = riverX(z), dr = Math.abs(x - rx);
  h += smooth(95, 250, Math.abs(x - 10)) * (55 + 40 * fbm(x * 0.006, z * 0.006, 3));
  h += (fbm(x * 0.02 + 3, z * 0.02, 3) - 0.5) * 2.4 * smooth(20, 90, d);
  h -= 1.4 * (1 - smooth(3, 9, dr)) * smooth(40, 70, d);
  return h;
}
const FIELDC = ["#e8c25a", "#9cc45a", "#78a848", "#c89a5a", "#d8d070", "#8ab850", "#b88a4a", "#a8c860"];
function landColor(x, z, h, slope) {
  const d = Math.hypot(x - HILLC.x, (z - HILLC.z) * 0.85), n = fbm(x * 0.03, z * 0.03, 3);
  let c = new THREE.Color().setRGB(0.42 + n * 0.12, 0.62 + n * 0.1, 0.26 + n * 0.05);   // meadow
  // fields on the valley floor: a rotated patchwork
  const fl = smooth(70, 100, d) * (1 - smooth(110, 170, Math.abs(x - 10)));
  if (fl > 0) { const a = 0.35, u = x * Math.cos(a) - z * Math.sin(a), v = x * Math.sin(a) + z * Math.cos(a), i = Math.floor(u / 34), j = Math.floor(v / 22);
    const k = Math.abs((i * 7 + j * 13) % FIELDC.length), fc = new THREE.Color(FIELDC[k]), edge = Math.min(Math.abs(u / 34 - Math.round(u / 34)) * 34, Math.abs(v / 22 - Math.round(v / 22)) * 22);
    const hedge = 1 - smooth(0.6, 1.8, edge); fc.lerp(new THREE.Color(0x4a7a34), hedge * 0.85); c.lerp(fc, fl * (Math.abs(x - riverX(z)) < 14 ? 0 : 1)); }
  // the road down the valley from the foot of the hill to the finish
  const roadX = lerp(-6, FIN.x, clamp((-z - 50) / 280)) + 6 * Math.sin(z * 0.02); if (z < -46 && z > -360 && Math.abs(x - roadX) < 2.6) c.lerp(new THREE.Color(0xd8b88a), 1 - smooth(1.6, 2.6, Math.abs(x - roadX)));
  // high slopes darker green, then grey rock, then snow
  c.lerp(new THREE.Color(0x3a6a3a), smooth(20, 60, h) * smooth(90, 140, Math.abs(x - 10)));
  c.lerp(new THREE.Color(0x8a8a8a), smooth(0.5, 0.75, slope) * smooth(30, 60, h));
  return c;
}
function terrain() {
  const geo = new THREE.PlaneGeometry(900, 1100, 225, 275); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -330);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals(); const n = geo.attributes.normal, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const c = landColor(p.getX(i), p.getZ(i), p.getY(i), 1 - n.getY(i)); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = mesh(geo, std(0xffffff, { vertexColors: true, roughness: 1 }), 0, 0, 0, false); m.userData.noInk = true; return m;
}
function mountains() {   // a ring of big soft peaks, blue with snow caps, far beyond the valley
  const g = new THREE.Group(), r = rng(5), blue = std(0x7a8ec0, { roughness: 1 }), snow = std(0xf4f6ff, { roughness: 1 });
  for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU + r() * 0.1, d = 760 + r() * 380, h = (180 + r() * 260) * (Math.sin(a) > 0.2 ? 0.4 : 1), w = h * (1.2 + r() * 0.6);
    const c = new THREE.ConeGeometry(w, h, 9, 3); const cp = c.attributes.position; for (let j = 0; j < cp.count; j++) { const y = cp.getY(j); if (y > -h / 2 + 1 && y < h / 2 - 1) { cp.setX(j, cp.getX(j) * (0.85 + r() * 0.3)); cp.setZ(j, cp.getZ(j) * (0.85 + r() * 0.3)); } } c.computeVertexNormals();
    const x = Math.cos(a) * d, z = -330 + Math.sin(a) * d * 1.1; const m = mesh(c, blue, x, h / 2 - 20, z, false); m.userData.noInk = true; g.add(m);
    const cap = new THREE.ConeGeometry(w * 0.32, h * 0.32, 9, 1); const s = mesh(cap, snow, x, h - 20 - h * 0.16 + 0.5, z, false); s.userData.noInk = true; g.add(s); }
  return g;
}

// ------------------------------------------------------------------ trees, houses, the mill, the hay, the finish
function treeKinds() {
  const r = rng(77), leaf = [std(0x5a9a3a), std(0x4a8a34), std(0x6aaa44)], fir = std(0x2f6a3a), bark = std(0x7a5232);
  const oak = (k) => { const t = new THREE.Group(); t.add(mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.6, 7), bark, 0, 1.3, 0));
    const blobs = []; for (let i = 0; i < 4; i++) { const g = new THREE.IcosahedronGeometry(1.5 + r() * 0.6, 1); g.translate((r() - 0.5) * 1.8, 3.4 + r() * 1.2, (r() - 0.5) * 1.8); blobs.push(g); }
    t.add(mesh(mergeGeometries(blobs), leaf[k % 3], 0, 0, 0)); return t; };
  const pine = () => { const t = new THREE.Group(); t.add(mesh(new THREE.CylinderGeometry(0.16, 0.26, 2, 7), bark, 0, 1, 0)); const cs = [];
    for (let i = 0; i < 3; i++) { const c = new THREE.ConeGeometry(2.0 - i * 0.5, 2.6, 8); c.translate(0, 2.4 + i * 1.5, 0); cs.push(c); } t.add(mesh(mergeGeometries(cs), fir, 0, 0, 0)); return t; };
  return { oak: [oak(0), oak(1), oak(2)], pine: [pine(), pine()] };
}
function house(r, roofC) {
  const g = new THREE.Group(), w = 4 + r() * 2.5, d = 3.5 + r() * 2, h = 2.6 + r() * 1.2, wall = std(r() < 0.5 ? 0xf4ead6 : 0xf0dcc0), roof = std(roofC);
  g.add(bx(w, h, d, wall, 0, h / 2, 0));
  const sh = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.35, 0), new THREE.Vector2(w / 2 + 0.35, 0), new THREE.Vector2(0, 2.2)]); const rg = new THREE.ExtrudeGeometry(sh, { depth: d + 0.6, bevelEnabled: false }); rg.translate(0, 0, -(d + 0.6) / 2);
  g.add(mesh(rg, roof, 0, h, 0)); g.add(bx(0.9, 1.6, 0.1, std(0x7a4a2a), 0, 0.8, d / 2 + 0.03));
  for (const s of [-1, 1]) g.add(bx(0.7, 0.7, 0.08, std(0x6a9ac8, { emissive: 0x203040, emissiveIntensity: 0.4 }), s * w * 0.28, h * 0.62, d / 2 + 0.04));
  if (r() < 0.6) g.add(bx(0.5, 1.4, 0.5, std(0xb05a3a), w * 0.25, h + 1.4, 0)); return g;
}
function windmill() {
  const g = new THREE.Group(), wall = std(0xf0e2c8), roof = std(0x8a4a32), wood = std(0x8a6038), sail = std(0xf6f0e0);
  g.add(mesh(new THREE.CylinderGeometry(2.6, 3.6, 10, 12), wall, 0, 5, 0)); g.add(mesh(new THREE.ConeGeometry(3.2, 3.2, 12), roof, 0, 11.6, 0));
  g.add(bx(1.2, 2.0, 0.2, std(0x6a3a22), 0, 1.0, 3.5)); g.add(bx(0.9, 0.9, 0.1, std(0x5a8ab8), 0, 6.5, 3.0));
  const hub = new THREE.Group(); hub.position.set(0, 9.6, 3.3); g.add(hub); hub.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.8, 10), wood, 0, 0, 0)).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) { const a = new THREE.Group(); a.rotation.z = i * Math.PI / 2; hub.add(a); a.add(bx(0.25, 7.5, 0.2, wood, 0, 3.9, 0.3)); a.add(bx(1.6, 6.0, 0.06, sail, 0.95, 4.3, 0.3)); }
  g.userData.hub = hub; return g;
}
function haystack() {
  const g = new THREE.Group(), hay = std(0xf0c850), dark = std(0xc8a038);
  const sp = new THREE.SphereGeometry(3.2, 14, 9, 0, TAU, 0, Math.PI / 2); const p = sp.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y * 1.15); } sp.computeVertexNormals();
  g.add(mesh(sp, hay, 0, 0, 0)); g.add(mesh(new THREE.TorusGeometry(2.9, 0.18, 6, 20), dark, 0, 1.4, 0)).rotation.x = Math.PI / 2;
  g.userData.top = 3.6; return g;
}
function bannerTex(text, bg = "#c8323a", fg = "#fff6e0", w = 1024, h = 256) {
  const c = canvas(w, h), g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#1d1b1f" : "#fff6e0"; g.fillRect(i * w / 16, 0, w / 16, 20); g.fillRect(i * w / 16, h - 20, w / 16, 20); }
  g.font = `400 ${h * 0.56}px 'Luckiest Guy', 'Lilita One', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 18; g.strokeStyle = "#1d1b1f"; g.strokeText(text, w / 2, h / 2 + 8); g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + 8);
  return ctex(c);
}
function bunting(a, b, n, sag = 0.8, size = 0.55) {   // a string of little triangle flags (one merged, vertex-coloured mesh)
  const cols = ["#e8323a", "#ffd23d", "#3a8ae8", "#f2f2f2", "#3ab85a", "#ff8a2a"].map((h) => new THREE.Color(h)), P = [], C = [];
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 0.7) / n, p0 = a.clone().lerp(b, t0), p1 = a.clone().lerp(b, t1); p0.y -= Math.sin(t0 * Math.PI) * sag; p1.y -= Math.sin(t1 * Math.PI) * sag;
    const m = p0.clone().add(p1).multiplyScalar(0.5); m.y -= size; [p0, p1, m].forEach((p) => P.push(p.x, p.y, p.z)); const c = cols[i % cols.length]; for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
  const m = mesh(geo, std(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0, false); m.userData.noInk = true; return m;
}

// ------------------------------------------------------------------ the gliders
// A hang-glider wing: a swept delta of cloth (cut into gores from the nose, so it can be striped), a wooden leading edge
// and keel, and an A-frame control bar under it. Local +z is the nose, the origin is the hang point. The pilot hangs
// straight down from the hang point (gravity), so hang a drawn person at hangPilot().
export function makeGlider({ colors = ["#ffd23d"], span = 3.4, nose = 2.3, patches = null, frame = 0x9a6a3a, scale = 0.6 } = {}) {
  const g = new THREE.Group(), wing = new THREE.Group(); g.add(wing); g.scale.setScalar(scale); wing.position.y = 0.55; g.rotation.order = "YXZ";
  const N = 12, tips = [V(-span, -0.12, -0.9), V(0, 0.05, -0.55), V(span, -0.12, -0.9)], noseP = V(0, 0, nose);
  const te = []; for (let i = 0; i <= N; i++) { const t = i / N, a = t < 0.5 ? tips[0].clone().lerp(tips[1], t * 2) : tips[1].clone().lerp(tips[2], t * 2 - 1); a.z -= Math.sin(t * Math.PI * 2) * 0.12 * (t < 0.5 ? 1 : -1) * 0; a.z += Math.sin(t * Math.PI) * 0.08; te.push(a); }
  const mats = colors.map((c) => std(c, { side: THREE.DoubleSide, roughness: 0.9, emissive: new THREE.Color(c).multiplyScalar(0.32) }));
  const byMat = colors.map(() => []);
  for (let i = 0; i < N; i++) { const a = te[i], b = te[i + 1], m = noseP.clone().lerp(a.clone().add(b).multiplyScalar(0.5), 0.55); m.y += 0.12;   // a little billow
    const tri = (p, q, r) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute([p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z], 3)); geo.computeVertexNormals(); return geo; };
    byMat[i % colors.length].push(tri(noseP, m, a), tri(m, b, a), tri(noseP, b, m)); }
  byMat.forEach((list, k) => { if (list.length) { const s = mesh(mergeGeometries(list), mats[k], 0, 0, 0); s.userData.noInk = true; wing.add(s); } });
  // the outline of the sail: a thin dark rim along the trailing edge reads like ink
  const fr = std(frame); wing.add(rod(noseP, tips[0], 0.07, fr)); wing.add(rod(noseP, tips[2], 0.07, fr)); wing.add(rod(noseP.clone().add(V(0, 0.05, 0.1)), V(0, 0.08, -1.0), 0.07, fr));
  for (let i = 0; i < N; i++) { const s = rod(te[i], te[i + 1], 0.035, std(0x2a1e18)); s.userData.noInk = true; wing.add(s); }
  if (patches) patches.forEach(([x, z, w, c]) => { const pz = mesh(new THREE.PlaneGeometry(w, w * 0.8), std(c, { side: THREE.DoubleSide, emissive: new THREE.Color(c).multiplyScalar(0.32) }), x, 0.04 + 0.12 * (1 - Math.abs(x) / span), z); pz.rotation.x = -Math.PI / 2; pz.rotation.z = 0.3; pz.userData.noInk = true; wing.add(pz); });
  // the A-frame and bar
  const bar = [V(-0.75, -1.25, 0.55), V(0.75, -1.25, 0.55)], top = V(0, 0.5, 0.25);
  g.add(rod(top, bar[0], 0.04, fr)); g.add(rod(top, bar[1], 0.04, fr)); g.add(rod(bar[0], bar[1], 0.045, fr));
  g.userData.scale = scale; g.userData.hangPilot = (h = 1.2) => g.localToWorld(V(0, 0, 0)).add(V(0, -(1.25 * scale + h * 0.92), 0));
  g.userData.bar = () => g.localToWorld(V(0, -1.25, 0.55));
  g.userData.pose = (pos, pitch = 0, yaw = 0, roll = 0) => { g.position.copy(pos); g.rotation.set(-pitch, yaw, roll); g.updateMatrixWorld(true); return g; };
  return g;
}

// the explainer wing: a big cut-through wing (an airfoil) on a stand; it pitches about its middle (pitch())
function airfoilShape(c = 5.2, th = 0.13, cam = 0.05) {   // NACA-style 4-digit outline, chord c, leading edge at x = -c/2
  const up = [], lo = []; for (let i = 0; i <= 40; i++) { const b = (i / 40) * Math.PI, x = (1 - Math.cos(b)) / 2;
    const yt = 5 * th * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4), yc = x < 0.4 ? cam / 0.16 * (0.8 * x - x * x) : cam / 0.36 * (0.2 + 0.8 * x - x * x);
    up.push(new THREE.Vector2((x - 0.5) * c, (yc + yt) * c)); lo.push(new THREE.Vector2((x - 0.5) * c, (yc - yt) * c)); }
  return { up, lo, shape: new THREE.Shape([...up, ...lo.slice(1, -1).reverse()]) };
}
// a Joukowski wing: the exact potential flow around it is known, so the streamlines drawn over it are the real ones
export const JK = { mx: -0.09, my: 0.075, S: 0.82, Y: 2.5 };
JK.a = Math.hypot(1 - JK.mx, JK.my); JK.beta = Math.atan2(JK.my, 1 - JK.mx);
export function joukowskiOutline(n = 120) {   // airfoil-frame points, chord centred on x = 0, scaled
  const pts = []; for (let i = 0; i < n; i++) { const th = -JK.beta + (i / n) * TAU, zx = JK.mx + JK.a * Math.cos(th), zy = JK.my + JK.a * Math.sin(th), r2 = zx * zx + zy * zy;
    pts.push(new THREE.Vector2((zx + zx / r2) * JK.S, (zy - zy / r2) * JK.S)); }
  const xs = pts.map((p) => p.x), cx = (Math.min(...xs) + Math.max(...xs)) / 2; JK.cx = cx; pts.forEach((p) => (p.x -= cx)); return pts;
}
function explainer() {
  const g = new THREE.Group(), A = { shape: new THREE.Shape(joukowskiOutline()), up: [], lo: [] }, piv = new THREE.Group(); piv.position.y = JK.Y; g.add(piv);
  { const o = joukowskiOutline(); const xs = o.map((p) => p.x); for (let x = Math.min(...xs) + 0.2; x < Math.max(...xs) - 0.2; x += 0.1) { const near = o.filter((p) => Math.abs(p.x - x) < 0.12).map((p) => p.y); if (near.length > 1) { A.up.push(new THREE.Vector2(x, Math.max(...near))); A.lo.push(new THREE.Vector2(x, Math.min(...near))); } } }
  const geo = new THREE.ExtrudeGeometry(A.shape, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 4 }); geo.translate(0, 0, -0.15);
  piv.add(mesh(geo, std(0xffd23d)));
  // a wooden rib pattern on the face (spars), so it reads as a real wing cut through
  const wood = std(0x9a6a3a); for (const x of [-0.75, 0.35]) { const t = A.up.reduce((a, p) => (Math.abs(p.x - x) < Math.abs(a.x - x) ? p : a)), b = A.lo.reduce((a, p) => (Math.abs(p.x - x) < Math.abs(a.x - x) ? p : a)); piv.add(bx(0.12, t.y - b.y - 0.05, 0.36, wood, x, (t.y + b.y) / 2, 0)); }
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.14, JK.Y, 8), wood, 0, JK.Y / 2, -0.4)); g.add(bx(1.4, 0.2, 1.0, wood, 0, 0.1, -0.4)); g.add(rod(V(0, JK.Y, -0.4), V(0, JK.Y, -0.15), 0.12, std(0x5a4a3a)));
  g.userData = { piv, A, pitch(a) { piv.rotation.z = -a; } };   // a > 0: nose (the leading edge, on the left) up
  return g;
}

// ------------------------------------------------------------------ the set
export async function createGliderHill() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.2, 9000);
  const sun = new THREE.DirectionalLight(0xffe2b8, 1.6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.05;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 900; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x5a6a3a, 0.25), amb = new THREE.AmbientLight(0xfff4e8, 0.62); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xe8d8c8, 260, 1500);
  const at = (x, z, dy = 0) => V(x, heightAt(x, z) + dy, z);
  scene.add(terrain()); scene.add(mountains());
  const world = new THREE.Group(); scene.add(world);
  // the river: a flat ribbon on the water line
  { const P = [], I = []; let k = 0; for (let z = -40; z > -900; z -= 4) { const x = riverX(z), w = 5 + 1.5 * Math.sin(z * 0.05), y = Math.min(heightAt(x, z), heightAt(x - w, z), heightAt(x + w, z)) + 0.35; P.push(x - w, y, z, x + w, y, z); if (k) I.push(k * 2 - 2, k * 2, k * 2 - 1, k * 2 - 1, k * 2, k * 2 + 1); k++; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals();
    const m = mesh(geo, std(0x5ab0e0, { roughness: 0.3, emissive: 0x2a5a80, emissiveIntensity: 0.35 }), 0, 0, 0, false); m.userData.noInk = true; world.add(m); }
  // trees: a few big ones on the hill, belts along the valley sides, some by the river
  const TK = treeKinds(), r = rng(31), trees = [];
  const plant = (x, z, s, kind) => { const t = (kind === "pine" ? TK.pine : TK.oak)[Math.floor(r() * (kind === "pine" ? 2 : 3))].clone(); t.position.copy(at(x, z, -0.2)); t.scale.setScalar(s); t.rotation.y = r() * TAU; world.add(t); trees.push(t); return t; };
  for (const [x, z, s] of [[-26, 14, 1.5], [22, 22, 1.3], [-30, -4, 1.2], [34, 4, 1.6], [16, 36, 1.4], [-20, 34, 1.3]]) plant(x, z, s, "oak");
  for (let i = 0; i < 340; i++) { const z = 30 - r() * 700, side = r() < 0.5 ? -1 : 1, x = 10 + side * (95 + r() * 120); if (Math.hypot(x - HILLC.x, z - HILLC.z) < 60) continue; plant(x, z, 1.4 + r() * 1.6, r() < 0.55 ? "pine" : "oak"); }
  for (let i = 0; i < 70; i++) { const z = -80 - r() * 520, x = riverX(z) + (r() < 0.5 ? -1 : 1) * (9 + r() * 8); plant(x, z, 1.1 + r() * 0.8, "oak"); }
  for (let i = 0; i < 40; i++) { const a = r() * TAU, d = 40 + r() * 35, x = HILLC.x + Math.cos(a) * d, z = HILLC.z + Math.sin(a) * d / 0.85; if (z < -10 && Math.abs(x) < 26) continue; plant(x, z, 1 + r() * 0.8, "oak"); }
  // the village: white houses with red roofs along the road, by the river
  const roofs = [0xc8503a, 0xb8442e, 0x8a5a3a, 0xd06a3a, 0x6a7a9a];
  for (let i = 0; i < 18; i++) { const h = house(r, roofs[i % roofs.length]); const z = VILLAGE.z + (r() - 0.5) * 70, x = VILLAGE.x + (r() - 0.5) * 40 + (i % 2 ? 10 : -10); h.position.copy(at(x, z, -0.1)); h.rotation.y = r() * 0.6 - 0.3 + (i % 2 ? Math.PI : 0); world.add(h); }
  { const ch = new THREE.Group(); ch.add(bx(5, 6, 8, std(0xf4ead6), 0, 3, 0)); ch.add(bx(2.6, 9, 2.6, std(0xf4ead6), 0, 4.5, 4.8)); ch.add(mesh(new THREE.ConeGeometry(2.1, 4, 4), std(0x6a7a9a), 0, 11, 4.8)).rotation.y = Math.PI / 4;
    const sh = new THREE.Shape([new THREE.Vector2(-3, 0), new THREE.Vector2(3, 0), new THREE.Vector2(0, 2.6)]); const rg = new THREE.ExtrudeGeometry(sh, { depth: 8.4, bevelEnabled: false }); rg.translate(0, 0, -4.2); ch.add(mesh(rg, std(0xc8503a), 0, 6, 0));
    ch.position.copy(at(VILLAGE.x + 6, VILLAGE.z - 8, -0.1)); ch.rotation.y = 0.3; world.add(ch); }
  // the mill and the haystack at the foot of the hill
  const mill = windmill(); mill.position.copy(at(MILL.x, MILL.z, -0.3)); mill.rotation.y = 0.5; world.add(mill);
  const hay = haystack(); hay.position.copy(at(HAY.x, HAY.z, -0.3)); world.add(hay);
  const hay2 = haystack(); hay2.scale.setScalar(0.7); hay2.position.copy(at(HAY.x - 9, HAY.z - 6, -0.3)); world.add(hay2);
  // fences along the road
  { const wood = std(0xa07848); for (let z = -50; z > -170; z -= 3.2) { const x = lerp(-6, FIN.x, clamp((-z - 50) / 280)) + 6 * Math.sin(z * 0.02) + 4; const p = at(x, z); world.add(bx(0.18, 1.1, 0.18, wood, p.x, p.y + 0.55, p.z)); world.add(bx(0.1, 0.14, 3.2, wood, p.x, p.y + 0.85, p.z + 1.6)); } }
  // the finish: two tall poles, the FINISH banner, bunting off to both sides, a little crowd stand
  const finish = new THREE.Group(); finish.position.copy(at(FIN.x, FIN.z)); world.add(finish);
  { const pole = std(0xf2ece0); for (const s of [-1, 1]) { finish.add(mesh(new THREE.CylinderGeometry(0.25, 0.3, 9, 10), pole, s * 9, 4.5, 0)); finish.add(mesh(new THREE.SphereGeometry(0.45, 10, 8), std(0xffd23d), s * 9, 9.2, 0)); }
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.4), new THREE.MeshBasicMaterial({ map: bannerTex("FINISH"), side: THREE.DoubleSide, toneMapped: true })); ban.position.set(0, 7.0, 0); finish.add(ban);
    const ban2 = ban.clone(); ban2.rotation.y = Math.PI; ban2.position.z = -0.02; finish.add(ban2);
    finish.add(bunting(V(-9, 8.6, 0), V(-28, 2.4, 6), 14)); finish.add(bunting(V(9, 8.6, 0), V(28, 2.4, 6), 14));
    finish.userData.banner = ban; }
  // the launch: a wooden ramp out over the edge of the hilltop, a row of flags, bunting between poles
  const ramp = new THREE.Group(); ramp.position.copy(at(LAUNCH.x, LAUNCH.z)); world.add(ramp);
  { const wood = std(0xc8945a), dark = std(0x8a5a32); const deck = new THREE.Group(); deck.rotation.x = -0.2; ramp.add(deck);
    for (let i = 0; i < 9; i++) deck.add(bx(10, 0.16, 0.62, i % 2 ? wood : std(0xd8a468), 0, 0.3, -i * 0.66 - 0.3));
    for (const s of [-1, 1]) { deck.add(bx(0.3, 0.3, 6.2, dark, s * 4.9, 0.12, -3.0)); }
    for (const x of [-4.6, 4.6]) for (const z of [-2.4, -4.2, -5.8]) { const top = 0.2 + z * 0.2, g0 = heightAt(LAUNCH.x + x, LAUNCH.z + z) - ramp.position.y - 0.3, h = top - g0; ramp.add(bx(0.3, h, 0.3, dark, x, g0 + h / 2, z)); }
    for (const z of [-4.2, -5.8]) { const top = 0.2 + z * 0.2, g0 = heightAt(LAUNCH.x, LAUNCH.z + z) - ramp.position.y; ramp.add(rod(V(-4.6, g0, z), V(4.6, top - 0.2, z), 0.1, dark)); }
    for (const s of [-1, 1]) { ramp.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 5, 8), dark, s * 6, 2.5, 1.5)); }
    ramp.add(bunting(V(-6, 4.9, 1.5), V(6, 4.9, 1.5), 16, 0.9, 0.5)); }
  const flags = []; for (let i = 0; i < 6; i++) { const f = new THREE.Group(), x = (i % 2 ? 1 : -1) * (8 + Math.floor(i / 2) * 4.5), p = at(x, 0.5 + Math.floor(i / 2) * 1.6); f.position.copy(p); f.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 6), std(0x8a5a32), 0, 2.1, 0));
    const cl = mesh(new THREE.PlaneGeometry(1.4, 0.9), std(["#e8323a", "#ffd23d", "#3a8ae8", "#3ab85a", "#ff8a2a", "#f2f2f2"][i], { side: THREE.DoubleSide }), 0.72, 3.7, 0); cl.userData.noInk = true; f.add(cl); f.userData.cl = cl; world.add(f); flags.push(f); }
  // the trophy table and the spare gliders resting on the hilltop
  const cup = new THREE.Group(); { const pts = [[0, 0], [0.42, 0], [0.42, 0.08], [0.12, 0.2], [0.1, 0.62], [0.42, 0.92], [0.5, 1.4], [0.46, 1.44], [0.36, 1.0], [0, 0.86]].map(([x, y]) => new THREE.Vector2(x, y));
    cup.add(mesh(new THREE.LatheGeometry(pts, 18), std(0xffc83a, { metalness: 0.3, roughness: 0.35, emissive: 0x4a3000, emissiveIntensity: 0.3 })));
    for (const s of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(0.22, 0.05, 6, 14, Math.PI), std(0xffc83a), s * 0.5, 1.12, 0); h.rotation.z = s * -Math.PI / 2; cup.add(h); } }
  world.add(cup);
  // grass tufts on the hilltop and the slope under the ramp (the close shots), plus a few far ones
  const grass = grassField(3500, (r2) => { const a = r2() * TAU, d = Math.sqrt(r2()) * 22, x = HILLC.x + Math.cos(a) * d, z = HILLC.z + Math.sin(a) * d; if (Math.abs(x) < 12 && z < 14) return null; if (Math.hypot(x - EXPL.x, z - EXPL.z) < 26 && z > 6) return null; return at(x, z, -0.05); }, { size: 1.0, seed: 5 });
  grass.userData.setGreen(1); world.add(grass);
  const ex = explainer(); ex.position.copy(at(EXPL.x, EXPL.z)); ex.rotation.y = 0; world.add(ex);

  // ---- moods: the sky is painted, the light follows it
  let mood = null; const sunDir = new THREE.Vector3(), skyCache = {};
  const L = { gold: [0xffd8a8, 1.45, 0xcfe0ff, 0.22, 0xf0dcc8, 0.64], sunset: [0xffb070, 1.5, 0xb8a8d8, 0.2, 0xf0c0a0, 0.58], dawn: [0xffd0a0, 1.3, 0xc8c8e8, 0.24, 0xf0d8c8, 0.6] };
  function setMood(m, o = {}) {
    mood = m; const az = o.az ?? -2.2, el = o.el ?? (m === "gold" ? 0.32 : 0.16);
    sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const key = m + az.toFixed(2) + el.toFixed(2); scene.background = skyCache[key] ||= paintedSky(m, { az, el }); scene.backgroundIntensity = 1;
    const l = L[m]; sun.color.set(l[0]); sun.intensity = o.sunI ?? l[1]; hemi.color.set(l[2]); hemi.intensity = l[3]; scene.fog.color.set(l[4]); amb.intensity = l[5];
  }
  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 400); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  const flutter = (t) => { flags.forEach((f, i) => { f.userData.cl.rotation.y = Math.sin(t * 3 + i) * 0.4; }); mill.userData.hub.rotation.z = -t * 0.7; };
  setMood("gold"); focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.45, radius: 0.55, threshold: 0.9 }, post: {} };
  return { ...set, set, sun, hemi, amb, setMood, focus, sunDir, heightAt, at, ramp, finish, mill, hay, cup, ex, flags, trees, flutter, get mood() { return mood; } };
}
