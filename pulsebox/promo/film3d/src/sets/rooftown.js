// ROOFTOWN: the world of "Last Parcel". A steep little hillside town at golden hour, built for a courier who never
// touches the street. West of the river: the old town climbing the hill, one long crooked street of tall narrow houses
// (steep roofs, chimneys, little iron weathervane posts ringed in yellow: the anchors), washing lines strung across the
// street, a flock of pigeons' favourite ridge. The river runs north-south through a stone channel with an arched bridge;
// a zip line runs from the tall mast at the top of the old town down across the water. East of the river: a short
// street of shops (one with a big striped awning on the second floor) opening onto the square: cobbles, market
// stalls, bunting, the red post box in the middle, the TETHERPOST depot, and the clock tower with its bell and the
// big weathervane on the spire.
// Flat colours only (no photo textures), so celShade() turns it into toon bands with ink outlines; a painted sky.
// Axes: +x runs east along the route (old town -> river -> square), +y up, +z south. The street runs along z = 0.
import * as THREE from "three";
import { V, clamp, lerp, smooth, rng, canvas, ctex } from "./kit.js";
import { paintedSky } from "./celshade.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
export const rod = (a, b, r, mat, seg = 8) => { const d = a.distanceTo(b), m = mesh(new THREE.CylinderGeometry(r, r, d, seg), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return m; };
// move an existing unit rod (CylinderGeometry height 1) between two points
export const setRod = (m, a, b) => { const d = Math.max(1e-4, a.distanceTo(b)); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); m.scale.set(1, d, 1); return m; };

// ------------------------------------------------------------------ the ground
export const RIVER = 9, STREET = 3.4, SQ = V(60, 0, 0), TOWER = V(60, 0, -24), BRIDGE_Z = 0;
export function groundAt(x, z) {
  if (x < -RIVER) return 1.2 + (-RIVER - x) * 0.16 + Math.max(0, Math.abs(z) - 14) * 0.22;   // the old town climbs west
  if (x > RIVER) return 1.2 + Math.max(0, Math.abs(z) - 34) * 0.3 + Math.max(0, x - 96) * 0.4;
  return -1.6;   // the river bed
}
export const WATER = -0.5;
function ground() {
  const geo = new THREE.PlaneGeometry(420, 320, 210, 160); geo.rotateX(-Math.PI / 2); geo.translate(-10, 0, 0);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); p.setY(i, groundAt(x, z));
    const n = (Math.sin(x * 0.37 + z * 0.21) + Math.sin(x * 0.13 - z * 0.41)) * 0.5;
    c.set(0x8ab85a).offsetHSL(0, 0, n * 0.03);   // grass
    if (Math.abs(z) < 28 && x > -124 && x < 92) c.set(0xb8a888).offsetHSL(0, 0, n * 0.02);   // yards and lanes between the houses
    if (Math.abs(z) < STREET + 0.4 && x < -RIVER) c.set(0xc8b49a);   // the street: cobbles (flat warm stone)
    if (x > RIVER && Math.abs(z) < STREET + 0.4 && x < 40) c.set(0xc8b49a);
    if (x > 38 && x < 84 && Math.abs(z) < 22) c.set(((Math.floor(x / 2) + Math.floor(z / 2)) & 1) ? 0xd8c4a4 : 0xcab696);   // the square
    if (x >= -RIVER - 0.5 && x <= RIVER + 0.5) c.set(0x7a6a5a);
    if (Math.abs(z - BRIDGE_Z) < 2.4 && x > -30 && x < 40) c.set(0xc8b49a);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.computeVertexNormals(); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = mesh(geo, std(0xffffff, { vertexColors: true, roughness: 1 }), 0, 0, 0, false); m.userData.noInk = true; return m;
}

// ------------------------------------------------------------------ houses
const WALLS = [0xf4ead6, 0xf2d8b8, 0xe8c8a0, 0xf0e0c8, 0xd8e4e8, 0xf4c8b0, 0xe8dca0, 0xf6eee0, 0xd0dcc0];
const ROOFS = [0xc8503a, 0xb8442e, 0x8a5a3a, 0xd06a3a, 0x6a7a9a, 0x5a6a8a, 0xa84a3a];
const winMat = std(0x5a8ab8, { emissive: 0x203040, emissiveIntensity: 0.4 }), shutM = [std(0x4a7a5a), std(0x3a5a8a), std(0x8a4a3a)], doorM = std(0x6a3a22), trimM = std(0xf8f2e6), chimM = std(0xa8583a), capM = std(0x4a3a32);
// a tall narrow townhouse; local +z is the front (the street side); the roof ridge runs along x
function townhouse(r, w, d, floors, opts = {}) {
  const g = new THREE.Group(), fh = 2.5, h = floors * fh, wall = std(opts.wall ?? WALLS[Math.floor(r() * WALLS.length)]), roof = std(opts.roof ?? ROOFS[Math.floor(r() * ROOFS.length)]);
  g.add(bx(w, h + 3, d, wall, 0, h / 2 - 1.5, 0));   // (sunk into the slope)
  const rh = opts.rh ?? (2.6 + r() * 1.6), sh = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.45, 0), new THREE.Vector2(d / 2 + 0.45, 0), new THREE.Vector2(0, rh)]);
  const rg = new THREE.ExtrudeGeometry(sh, { depth: w + 0.4, bevelEnabled: false }); rg.rotateY(Math.PI / 2); rg.translate(-(w + 0.4) / 2, 0, 0);
  g.add(mesh(rg, roof, 0, h, 0)); g.add(bx(w + 0.5, 0.22, d + 0.5, trimM, 0, h, 0));
  // windows with shutters on every floor above the ground floor, a door below
  const nw = w > 4.6 ? 3 : 2;
  for (let f = 1; f < floors; f++) for (let i = 0; i < nw; i++) { const x = (i - (nw - 1) / 2) * (w / nw), y = f * fh + 1.1, sm = shutM[(f + i + (opts.k || 0)) % 3];
    g.add(bx(0.8, 1.15, 0.08, winMat, x, y, d / 2 + 0.03)); for (const s of [-1, 1]) g.add(bx(0.32, 1.2, 0.06, sm, x + s * 0.6, y, d / 2 + 0.06)); g.add(bx(1.0, 0.1, 0.25, trimM, x, y - 0.65, d / 2 + 0.1)); }
  g.add(bx(1.0, 1.9, 0.1, doorM, -w * 0.18, 0.95, d / 2 + 0.03)); g.add(bx(1.0, 0.9, 0.08, winMat, w * 0.2, 1.3, d / 2 + 0.03));
  // the chimney on the ridge
  const cx = opts.chimX ?? (r() - 0.5) * w * 0.6, ch = rh + 1.2;
  g.add(bx(0.75, ch, 0.75, chimM, cx, h + ch / 2, 0)); g.add(bx(0.95, 0.2, 0.95, capM, cx, h + ch + 0.1, 0));
  g.userData = { h, rh, w, d, ridge: h + rh, chim: V(cx, h + ch + 0.2, 0) };
  return g;
}

// ------------------------------------------------------------------ a small iron weathervane post with a yellow ring (an anchor)
const ironM = std(0x2a2a30), ringM = std(0xffd23d, { emissive: 0x8a6a00, emissiveIntensity: 0.5 });
function anchorPost(h = 1.6, vane = true, r = null) {
  const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, h, 6), ironM, 0, h / 2, 0));
  const ring = mesh(new THREE.TorusGeometry(0.34, 0.07, 8, 20), ringM, 0, h + 0.1, 0); g.add(ring);
  if (vane) { const v = new THREE.Group(); v.position.y = h * 0.62; g.add(v); v.add(bx(1.3, 0.06, 0.06, ironM, 0, 0, 0));
    const tail = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.34, 0.24), new THREE.Vector2(0.34, -0.24)]); const tg = new THREE.ExtrudeGeometry(tail, { depth: 0.04, bevelEnabled: false }); v.add(mesh(tg, ironM, -0.85, 0, -0.02));
    const head = new THREE.Shape([new THREE.Vector2(0, 0.16), new THREE.Vector2(0.3, 0), new THREE.Vector2(0, -0.16)]); v.add(mesh(new THREE.ExtrudeGeometry(head, { depth: 0.04, bevelEnabled: false }), ironM, 0.62, 0, -0.02));
    v.rotation.y = r ? r() * TAU : 0; g.userData.vane = v; }
  g.userData.ring = ring; g.userData.top = h + 0.1;
  return g;
}

// ------------------------------------------------------------------ washing: things on a line (each one can be flung)
function clothTex(kind, c1, c2) {
  const cv = canvas(128, 128), g = cv.getContext("2d"); g.fillStyle = c1; g.fillRect(0, 0, 128, 128);
  if (kind === 1) { g.fillStyle = c2; for (let i = 0; i < 8; i++) g.fillRect(0, i * 16, 128, 7); }
  if (kind === 2) { g.fillStyle = c2; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.beginPath(); g.arc(14 + i * 25, 14 + j * 25, 6, 0, TAU); g.fill(); } }
  return ctex(cv);
}
function shirtShape() { const s = new THREE.Shape(); s.moveTo(-0.35, 0); s.lineTo(-0.7, -0.25); s.lineTo(-0.55, -0.5); s.lineTo(-0.36, -0.4); s.lineTo(-0.36, -1.05); s.lineTo(0.36, -1.05); s.lineTo(0.36, -0.4); s.lineTo(0.55, -0.5); s.lineTo(0.7, -0.25); s.lineTo(0.35, 0); s.lineTo(0.15, -0.12); s.lineTo(-0.15, -0.12); s.closePath(); return s; }
function bloomShape() { const s = new THREE.Shape(); s.moveTo(-0.6, 0); s.lineTo(0.6, 0); s.lineTo(0.66, -0.7); s.quadraticCurveTo(0.4, -0.86, 0.12, -0.7); s.lineTo(0, -0.4); s.lineTo(-0.12, -0.7); s.quadraticCurveTo(-0.4, -0.86, -0.66, -0.7); s.closePath(); return s; }
function sockShape() { const s = new THREE.Shape(); s.moveTo(-0.12, 0); s.lineTo(0.12, 0); s.lineTo(0.12, -0.5); s.lineTo(0.34, -0.62); s.lineTo(0.3, -0.76); s.lineTo(-0.12, -0.7); s.closePath(); return s; }
const CL = [["#ffffff", "#ffffff", 0], ["#e8504a", "#ffffff", 1], ["#5ab4e8", "#ffffff", 2], ["#ffd23d", "#e8504a", 1], ["#f6a8c0", "#ffffff", 2], ["#7ac86a", "#ffffff", 0], ["#f2f2f2", "#5a8ae8", 1]];
function washing(a, b, r, sag = 0.5) {
  const g = new THREE.Group(), items = [];
  const ln = rod(a, b, 0.025, std(0xe8e0d0)); ln.userData.noInk = true; g.add(ln);
  const len = a.distanceTo(b), n = Math.floor(len / 1.1);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.6) / (n + 0.2), p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag;
    const kind = Math.floor(r() * 5), [c1, c2, pk] = CL[Math.floor(r() * CL.length)];
    let geo; if (kind === 0) geo = new THREE.ShapeGeometry(shirtShape()); else if (kind === 1) geo = new THREE.ShapeGeometry(bloomShape()); else if (kind === 2) geo = new THREE.ShapeGeometry(sockShape());
    else { const w = kind === 3 ? 1.3 : 0.8; geo = new THREE.PlaneGeometry(w, kind === 3 ? 1.5 : 0.7, 4, 4); geo.translate(0, kind === 3 ? -0.75 : -0.35, 0); }
    const tex = clothTex(pk, c1, c2), m = new THREE.Mesh(geo, std(0xffffff, { map: tex, side: THREE.DoubleSide })); m.castShadow = true; m.receiveShadow = true;
    m.position.copy(p); m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) - Math.PI / 2; m.userData.base = { p: p.clone(), ry: m.rotation.y, kind, seed: r() };
    g.add(m); items.push(m);
  }
  g.userData.items = items; g.userData.line = ln; g.userData.a = a; g.userData.b = b;
  return g;
}

// ------------------------------------------------------------------ pigeons (a body, a head, two wings that flap)
const pigBody = std(0xc0c6d4), pigWing = std(0x9aa2b4), pigNeck = std(0x8ab0b0);
export function makePigeon() {
  const g = new THREE.Group(), b = new THREE.SphereGeometry(0.22, 8, 6); b.scale(1.5, 1, 1);
  g.add(mesh(b, pigBody, 0, 0, 0, false)); g.add(mesh(new THREE.SphereGeometry(0.13, 8, 6), pigNeck, 0.3, 0.16, 0, false)); g.add(mesh(new THREE.ConeGeometry(0.04, 0.12, 5), std(0xe8a040), 0.45, 0.14, 0, false)).rotation.z = -Math.PI / 2;
  const tail = new THREE.Shape([new THREE.Vector2(0, 0.06), new THREE.Vector2(-0.38, 0.12), new THREE.Vector2(-0.38, -0.12), new THREE.Vector2(0, -0.06)]); const t = mesh(new THREE.ShapeGeometry(tail), pigWing, -0.25, 0.02, 0, false); t.rotation.x = Math.PI / 2; t.material = pigWing; g.add(t);
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(0, 0.08, s * 0.12); const sh = new THREE.Shape([new THREE.Vector2(0.18, 0), new THREE.Vector2(-0.2, 0), new THREE.Vector2(-0.3, 0.55), new THREE.Vector2(0.0, 0.62)]);
    const geo = new THREE.ShapeGeometry(sh); geo.rotateX(s * Math.PI / 2); const m = mesh(geo, std(0xa8b0c0, { side: THREE.DoubleSide }), 0, 0, 0, false); w.add(m); g.add(w); w.userData.s = s; return w; });
  g.userData.flap = (ph, amt = 1) => wings.forEach((w) => { w.visible = true; w.rotation.x = w.userData.s * (Math.sin(ph) * 1.1 * amt - 0.15); });
  g.userData.fold = () => wings.forEach((w) => (w.visible = false));
  g.scale.setScalar(0.36);
  return g;
}

// ------------------------------------------------------------------ the clock tower: a face with hands, an open belfry with the bell, a spire, the big weathervane
function clockFace() {
  const cv = canvas(512, 512), g = cv.getContext("2d"); g.fillStyle = "#f8f0dc"; g.beginPath(); g.arc(256, 256, 250, 0, TAU); g.fill();
  g.lineWidth = 22; g.strokeStyle = "#2a2a30"; g.stroke(); g.fillStyle = "#2a2a30";
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.save(); g.translate(256 + Math.sin(a) * 200, 256 - Math.cos(a) * 200); g.rotate(a); g.fillRect(-9, -30, 18, i % 3 ? 40 : 60); g.restore(); }
  return ctex(cv);
}
function clockTower() {
  const g = new THREE.Group(), stone = std(0xe0cca8), dark = std(0xb89a78), roof = std(0x5a6a8a), H = 18;
  g.add(bx(6.4, H + 2, 6.4, stone, 0, H / 2 - 1, 0)); for (const y of [5, 10.5]) g.add(bx(6.8, 0.4, 6.8, dark, 0, y, 0));
  g.add(bx(6.8, 0.5, 6.8, dark, 0, H, 0));
  // the clock (on the square side, +z)
  const face = new THREE.Mesh(new THREE.CircleGeometry(2.1, 40), new THREE.MeshStandardMaterial({ map: clockFace(), roughness: 0.8 })); face.position.set(0, 14.2, 3.22); face.userData.noInk = true; g.add(face);
  g.add(mesh(new THREE.TorusGeometry(2.15, 0.16, 8, 40), dark, 0, 14.2, 3.24));
  const hands = new THREE.Group(); hands.position.set(0, 14.2, 3.36); g.add(hands);
  const hh = new THREE.Group(), mh = new THREE.Group(); hands.add(hh, mh);
  hh.add(bx(0.3, 1.0, 0.06, ironM, 0, 0.4, 0)); mh.add(bx(0.12, 1.95, 0.06, std(0xc8323a), 0, 0.85, 0.07)); hands.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 12), ironM, 0, 0, 0.08)).rotation.x = Math.PI / 2;
  // the belfry: four corner posts, the bell hung in the middle
  const B0 = H + 0.25; for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(bx(1.1, 4, 1.1, stone, sx * 2.65, B0 + 2, sz * 2.65));
  g.add(bx(6.8, 0.6, 6.8, dark, 0, B0 + 4.2, 0));
  const bell = new THREE.Group(); bell.position.set(0, B0 + 3.6, 0); g.add(bell);
  const bp = [[0, 0], [0.4, -0.05], [0.6, -0.35], [0.75, -1.0], [1.05, -1.6], [1.12, -1.75], [0, -1.75]].map(([x, y]) => new THREE.Vector2(x, y));
  { const bm = std(0xf0b838, { metalness: 0, roughness: 0.5, emissive: 0xb07818, emissiveIntensity: 0.85 }); bm.side = THREE.DoubleSide; bell.add(mesh(new THREE.LatheGeometry(bp, 24), bm));
    const rim = mesh(new THREE.TorusGeometry(1.1, 0.09, 8, 28), std(0xffe08a, { metalness: 0, roughness: 0.4, emissive: 0xd8a838, emissiveIntensity: 0.9 }), 0, -1.7, 0); rim.rotation.x = Math.PI / 2; bell.add(rim);
    const band = mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 24), std(0xffe08a, { metalness: 0, emissive: 0xd8a838, emissiveIntensity: 0.9 }), 0, -0.4, 0); band.rotation.x = Math.PI / 2; bell.add(band); } bell.add(mesh(new THREE.SphereGeometry(0.22, 10, 8), ironM, 0, -1.7, 0));
  g.add(bx(5.2, 0.3, 0.3, std(0x6a4a2a), 0, B0 + 3.75, 0));
  // the spire and the big vane (the anchor that saves her)
  const sp = mesh(new THREE.ConeGeometry(4.9, 7, 4), roof, 0, B0 + 4.5 + 3.5, 0); sp.rotation.y = Math.PI / 4; g.add(sp);
  const top = B0 + 4.5 + 7;
  const vane = anchorPost(2.6, true); vane.position.y = top - 0.2; vane.scale.setScalar(1.5); g.add(vane);
  // a big rooster on the vane arm
  { const rs = new THREE.Shape(); rs.moveTo(-0.5, 0); rs.quadraticCurveTo(-0.6, 0.5, -0.2, 0.55); rs.quadraticCurveTo(-0.1, 0.9, 0.15, 0.85); rs.lineTo(0.35, 0.7); rs.lineTo(0.2, 0.6); rs.quadraticCurveTo(0.5, 0.3, 0.3, 0); rs.closePath();
    const m = mesh(new THREE.ExtrudeGeometry(rs, { depth: 0.05, bevelEnabled: false }), ironM, 0.1, 0.05, -0.025); vane.userData.vane.add(m); }
  g.userData = { hh, mh, bell, face, vane, top: top - 0.2 + 2.7 * 1.5, belfry: B0 + 3.6 };
  return g;
}

// ------------------------------------------------------------------ the post box, the depot, market stalls, bunting, the awning
function postBox() {
  const g = new THREE.Group(), red = std(0xd8302a, { roughness: 0.5 }), blk = std(0x1d1b1f);
  g.add(mesh(new THREE.CylinderGeometry(0.62, 0.7, 2.0, 20), red, 0, 1.0, 0)); g.add(mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.18, 20), red, 0, 2.05, 0));
  const dome = new THREE.SphereGeometry(0.66, 20, 10, 0, TAU, 0, Math.PI / 2); g.add(mesh(dome, red, 0, 2.12, 0)); g.add(mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.2, 20), blk, 0, 0.1, 0));
  g.add(bx(0.8, 0.14, 0.2, blk, 0, 1.62, 0.6)); g.add(bx(0.5, 0.4, 0.06, std(0xf2ece0), 0, 1.15, 0.66));
  g.userData.slot = V(0, 1.62, 0.66); return g;
}
export function signTex(text, bg = "#2a3a6a", fg = "#ffd36b", w = 1024, h = 192) {
  const cv = canvas(w, h), g = cv.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
  g.font = `400 ${h * 0.56}px 'Luckiest Guy', 'Lilita One', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + 6); return ctex(cv);
}
function stripeTex(c1, c2, n = 8) { const cv = canvas(256, 64), g = cv.getContext("2d"); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * 256 / n, 0, 256 / n + 1, 64); } return ctex(cv); }
function bunting(a, b, n, sag = 0.8, size = 0.5) {
  const cols = ["#e8323a", "#ffd23d", "#3a8ae8", "#f2f2f2", "#3ab85a", "#ff8a2a"].map((h) => new THREE.Color(h)), P = [], C = [];
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 0.7) / n, p0 = a.clone().lerp(b, t0), p1 = a.clone().lerp(b, t1); p0.y -= Math.sin(t0 * Math.PI) * sag; p1.y -= Math.sin(t1 * Math.PI) * sag;
    const m = p0.clone().add(p1).multiplyScalar(0.5); m.y -= size; [p0, p1, m].forEach((p) => P.push(p.x, p.y, p.z)); const c = cols[i % cols.length]; for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
  const m = mesh(geo, std(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0, false); m.userData.noInk = true; return m;
}
function stall(r, c1, c2) {
  const g = new THREE.Group(), wood = std(0x9a6a3a);
  g.add(bx(2.6, 0.9, 1.3, wood, 0, 0.45, 0)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(bx(0.1, 2.3, 0.1, wood, sx * 1.25, 1.15, sz * 0.6));
  const can = mesh(new THREE.BoxGeometry(2.9, 0.08, 1.7), std(0xffffff, { map: stripeTex(c1, c2) }), 0, 2.35, 0.1); can.rotation.x = 0.18; g.add(can);
  const fr = [0xe8504a, 0xffd23d, 0x7ac86a, 0xff8a2a]; for (let i = 0; i < 6; i++) g.add(mesh(new THREE.SphereGeometry(0.16, 8, 6), std(fr[(i + Math.floor(r() * 4)) % 4]), -1 + i * 0.4, 1.0, (r() - 0.5) * 0.6));
  return g;
}
// the striped awning over the second-floor café window: hinged at the wall, it can sag, rip and fold down
function awning() {
  const g = new THREE.Group(), tex = stripeTex("#e8504a", "#fff4e0", 10), mat = std(0xffffff, { map: tex, side: THREE.DoubleSide });
  const halves = [-1, 1].map((s) => { const h = new THREE.Group(); h.position.set(s * 1.7, 0, 0); g.add(h);
    const cloth = mesh(new THREE.BoxGeometry(3.4, 0.06, 2.6), mat, 0, 0, 1.3); h.add(cloth);
    cloth.add(mesh(new THREE.BoxGeometry(3.4, 0.4, 0.05), mat, 0, -0.2, 1.3));
    h.userData.cloth = cloth; return h; });
  const iron = std(0x2a2a30), sup = []; for (const sx of [-3.3, 0, 3.3]) sup.push(g.add(rod(V(sx, 0.9, 0), V(sx, 0.05, 2.5), 0.04, iron)).children.at(-1));
  g.userData = { halves, set(k, lt = 0) { sup.forEach((m) => (m.visible = k < 0.32)); // k: 0 = taut, 0.3 = sagging under her, 1 = ripped and hanging down
    halves.forEach((h, i) => { const s = i ? 1 : -1; h.rotation.x = 0.32 + 0.12 * clamp(k / 0.3) + 1.05 * clamp((k - 0.3) / 0.7); h.rotation.z = s * 0.25 * clamp((k - 0.3) / 0.7) + Math.sin(lt * 9 + i) * 0.04 * clamp((k - 0.3) * 3); }); } };
  g.userData.set(0); return g;
}

// ------------------------------------------------------------------ trees for the hills around
function lollipop(r) { const t = new THREE.Group(); t.add(mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.4, 6), std(0x7a5232), 0, 1.2, 0)); t.add(mesh(new THREE.IcosahedronGeometry(1.5 + r() * 0.5, 1), std([0x5a9a3a, 0x4a8a34, 0x6aaa44][Math.floor(r() * 3)]), 0, 3.3, 0)); return t; }

// ------------------------------------------------------------------ the set
export async function createRooftown() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 3000);
  const sun = new THREE.DirectionalLight(0xffe2b8, 1.6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.05;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 700; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x6a5a3a, 0.25), amb = new THREE.AmbientLight(0xfff4e8, 0.62); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xf0d8c0, 160, 900);
  const world = new THREE.Group(); scene.add(world); world.add(ground());
  const r = rng(4242);
  // ---- the old town street (west of the river): two rows of houses facing each other across z = 0
  const spans = [];   // [x0, x1, side, house] for finding roofs
  const row = (x0, x1, side, back = 0, minF = 3, maxF = 5) => {
    let x = x0; while (x < x1) { const w = 3.6 + r() * 2.4, d = 5 + r() * 2, f = minF + Math.floor(r() * (maxF - minF + 1)), hz = side * (STREET + back + d / 2);
      const h = townhouse(r, w, d, f, { k: spans.length }); const cx = x + w / 2, gy = Math.min(groundAt(cx - w / 2, hz), groundAt(cx + w / 2, hz)); h.position.set(cx, gy, hz); h.rotation.y = side > 0 ? Math.PI : 0;
      world.add(h); if (!back) spans.push([x, x + w, side, h]); x += w + (back ? 0.6 + r() * 2 : 0.05); } };
  row(-118, -RIVER - 1.5, -1); row(-118, -RIVER - 1.5, 1);
  row(-118, -RIVER - 1, -1, 9, 3, 4); row(-118, -RIVER - 1, 1, 9, 3, 4); row(-120, -14, -1, 19, 3, 4); row(-120, -14, 1, 19, 2, 4);
  // east of the river: the shop street into the square
  row(RIVER + 1.5, 38.5, -1, 0, 3, 4); row(RIVER + 1.5, 38.5, 1, 0, 3, 4); row(RIVER + 1, 38, -1, 9, 3, 4); row(RIVER + 1, 38, 1, 9, 3, 4);
  // round the square
  const sq = (x, z, ry, w, d, f, o = {}) => { const h = townhouse(r, w, d, f, o); h.position.set(x, groundAt(x, z), z); h.rotation.y = ry; world.add(h); return h; };
  for (let x = 40; x < 84; x += 5.2) { if (Math.abs(x + 2.6 - TOWER.x) < 6) continue; sq(x + 2.6, -25.5, 0, 5, 6, 3 + Math.floor(r() * 2)); sq(x + 2.6, 25.5, Math.PI, 5, 6, 3 + Math.floor(r() * 2)); }
  const depot = sq(88, 0, -Math.PI / 2, 14, 8, 4, { wall: 0xf4e4c0, roof: 0x2a3a6a, chimX: 4 });
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.7), new THREE.MeshBasicMaterial({ map: signTex("TETHERPOST"), toneMapped: true })); s.position.set(83.9, 7.6, 0); s.rotation.y = -Math.PI / 2; world.add(s); }
  // ---- the river: water, stone walls, the arched bridge
  { const w = mesh(new THREE.PlaneGeometry(RIVER * 2, 320), std(0x5ab0e0, { roughness: 0.25, emissive: 0x2a5a80, emissiveIntensity: 0.35 }), 0, WATER, 0, false); w.rotation.x = -Math.PI / 2; w.userData.noInk = true; world.add(w);
    for (const s of [-1, 1]) world.add(bx(0.8, 3, 320, std(0xb8a888), s * (RIVER + 0.2), -0.3, 0)); }
  const bridge = new THREE.Group(); bridge.position.set(0, 0, BRIDGE_Z); world.add(bridge);
  { const st = std(0xd0bc98); bridge.add(bx(RIVER * 2 + 4, 1.0, 4.4, st, 0, 0.7, 0));
    for (const x of [-4, 4]) bridge.add(bx(1.4, 2.6, 4.0, st, x, -1.0, 0));
    const arch = mesh(new THREE.TorusGeometry(3.4, 0.35, 6, 16, Math.PI), std(0xb8a480), 0, -1.6, 2.25); bridge.add(arch); const a2 = arch.clone(); a2.position.z = -2.25; bridge.add(a2);
    for (const s of [-1, 1]) bridge.add(bx(RIVER * 2 + 4, 0.7, 0.4, std(0xc0ac88), 0, 1.55, s * 2.0)); }
  // ---- the zip line: a tall wooden mast on the last old-town roof, the cable down across the river to a post by the shops
  const wood = std(0x8a6038);
  const ZIP_A = V(-13.5, 0, -1.2), ZIP_B = V(25, 0, -1.2);
  { const top = groundAt(ZIP_A.x, -6) + 13.5; ZIP_A.y = top; const m = new THREE.Group(); world.add(m);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.add(rod(V(ZIP_A.x + sx * 1.2, groundAt(ZIP_A.x, -5), -5.5 + sz * 1.2), V(ZIP_A.x + sx * 0.4, top + 0.4, ZIP_A.z + sz * 0.4), 0.14, wood));
    m.add(bx(2.2, 0.25, 2.2, wood, ZIP_A.x, top - 0.4, ZIP_A.z)); m.add(bunting(V(ZIP_A.x, top + 0.4, ZIP_A.z), V(ZIP_A.x - 8, top - 4, -3), 8, 0.4));
    ZIP_B.y = groundAt(ZIP_B.x, ZIP_B.z) + 9.0; m.add(rod(V(ZIP_B.x, groundAt(ZIP_B.x, 0), ZIP_B.z - 0.2), V(ZIP_B.x, ZIP_B.y + 0.8, ZIP_B.z - 0.2), 0.18, wood));
    const cab = rod(ZIP_A, ZIP_B, 0.045, std(0x2a2a30)); cab.userData.noInk = true; m.add(cab); }
  // ---- the awning (on the shop at the end of the zip, north side, second floor)
  const AWN = V(31.5, 0, -STREET); AWN.y = groundAt(31.5, 0) + 6.4;
  const awn = awning(); awn.position.copy(AWN); world.add(awn);
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.9), new THREE.MeshBasicMaterial({ map: signTex("CAFE", "#f4efe2", "#c8323a", 512, 128), toneMapped: true })); s.position.set(AWN.x, AWN.y + 1.0, AWN.z + 0.06); world.add(s); }
  // ---- the square: the clock tower, the post box, stalls, bunting
  const tower = clockTower(); tower.position.set(TOWER.x, groundAt(TOWER.x, TOWER.z), TOWER.z); world.add(tower);
  const box = postBox(); box.position.set(SQ.x, groundAt(SQ.x, SQ.z), SQ.z + 4); world.add(box);
  const stalls = [[47, -12, 0.2, "#e8504a", "#fff4e0"], [52, -15, -0.1, "#3a8ae8", "#fff4e0"], [70, -13, 0.15, "#3ab85a", "#fff4e0"], [46, 12, 3.0, "#ffd23d", "#e8504a"], [74, 13, 3.3, "#8a5ad8", "#fff4e0"], [68, 16, 2.9, "#ff8a2a", "#fff4e0"]];
  for (const [x, z, ry, a, b] of stalls) { const s = stall(r, a, b); s.position.set(x, groundAt(x, z), z); s.rotation.y = ry; world.add(s); }
  for (const [a, b] of [[V(41, 8, -22), V(84, 8, 22)], [V(41, 8, 22), V(84, 8, -22)], [V(TOWER.x - 3, 15, TOWER.z + 3.3), V(41, 9, 21)], [V(TOWER.x + 3, 15, TOWER.z + 3.3), V(84, 9, 21)]]) world.add(bunting(a, b, 34, 1.2));
  for (const [x, z] of [[40, -21], [83, -21], [40, 21], [83, 21]]) world.add(bx(0.3, 9, 0.3, wood, x, 4.5, z));
  // ---- bunting and washing across the old-town street
  const lines = [];
  const roofAt = (x, side) => { const s = spans.find(([a, b, sd]) => sd === side && x >= a && x < b); return s ? s[3] : null; };
  for (const [x, hgt] of [[-66, 6.6], [-63.5, 7.2], [-61, 6.4], [-58.5, 7.0]]) { const ga = groundAt(x, 0); const l = washing(V(x, ga + hgt, -STREET), V(x + 0.8, ga + hgt + 0.3, STREET), r, 0.55); world.add(l); lines.push(l); }
  for (const x of [-100, -84, -36, -24]) { const ga = groundAt(x, 0); world.add(bunting(V(x, ga + 8, -STREET), V(x + 1, ga + 8.4, STREET), 10, 0.6, 0.4)); }
  // ---- anchors: iron weathervane posts ringed in yellow on the ridges along the street (the route), and a few decoys
  const anchors = [];
  const plant = (x, side, h = 1.6) => { const hs = roofAt(x, side); if (!hs) return null; const u = hs.userData, a = anchorPost(h, true, r);
    const p = V(x, hs.position.y + u.ridge, hs.position.z); a.position.copy(p); world.add(a); const top = p.clone().add(V(0, a.userData.top, 0)); anchors.push(top); a.userData.at = top; return a; };
  const ROUTE = [[-110, -1], [-86, 1], [-62, -1], [-38, 1]], route = [];
  for (const [x, s] of ROUTE) { const a = plant(x, s); route.push(a ? a.userData.at : null); }
  for (const [x, s] of [[-102, 1], [-96, -1], [-74, 1], [-70, -1], [-50, 1], [-46, -1], [-26, -1], [-20, 1], [16, 1], [34, 1]]) plant(x, s);
  // ---- the ridge where the pigeons sit (they are added by the film)
  const PIGEON_RIDGE = null;
  // ---- the hills beyond: trees and a ring of far houses
  for (let i = 0; i < 160; i++) { const a = r() * TAU, d = 70 + r() * 110, x = -10 + Math.cos(a) * d * 1.3, z = Math.sin(a) * d; if (Math.abs(z) < 30 && x > -125 && x < 92) continue; const t = lollipop(r); t.position.set(x, groundAt(x, z) - 0.2, z); t.scale.setScalar(1.2 + r()); world.add(t); }
  { const hills = new THREE.Group(); world.add(hills); const hm = std(0x7aa860, { roughness: 1 }), hm2 = std(0x6a9a58, { roughness: 1 });
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, d = 330 + r() * 120, rad = 90 + r() * 80; const s = mesh(new THREE.SphereGeometry(rad, 18, 10), i % 2 ? hm : hm2, -10 + Math.cos(a) * d, -rad * 0.62, Math.sin(a) * d * 0.9, false); s.userData.noInk = true; hills.add(s); }
    const fm = std(0x8a9ac0, { roughness: 1 }); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + 0.2, d = 640 + r() * 200, h = 120 + r() * 140; const m = mesh(new THREE.ConeGeometry(h * 1.4, h, 7), fm, -10 + Math.cos(a) * d, h / 2 - 30, Math.sin(a) * d, false); m.userData.noInk = true; hills.add(m); } }

  // ---- moods
  let mood = null; const sunDir = new THREE.Vector3(), skyCache = {};
  const L = { gold: [0xffd8a8, 1.45, 0xcfe0ff, 0.22, 0xf0dcc8, 0.64], sunset: [0xffb070, 1.5, 0xb8a8d8, 0.2, 0xf0c0a0, 0.58] };
  function setMood(m, o = {}) {
    mood = m; const az = o.az ?? 2.0, el = o.el ?? (m === "gold" ? 0.4 : 0.16);
    sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const key = m + az.toFixed(2) + el.toFixed(2); scene.background = skyCache[key] ||= paintedSky(m, { az, el }); scene.backgroundIntensity = 1;
    const l = L[m]; sun.color.set(l[0]); sun.intensity = o.sunI ?? l[1]; hemi.color.set(l[2]); hemi.intensity = l[3]; scene.fog.color.set(l[4]); amb.intensity = l[5];
  }
  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 300); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  // the clock: minutes past eleven (60 = noon)
  const clock = (min) => { const tu = tower.userData; tu.mh.rotation.z = -(min / 60) * TAU; tu.hh.rotation.z = -((11 + min / 60) / 12) * TAU; };
  setMood("gold"); focus(V(0, 0, 0)); clock(59);
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.45, radius: 0.55, threshold: 0.9 }, post: {} };
  return { ...set, set, sun, hemi, amb, setMood, focus, sunDir, groundAt, at: (x, z, dy = 0) => V(x, groundAt(x, z) + dy, z),
    anchors, route, lines, spans, tower, box, awn, AWN, ZIP_A, ZIP_B, bridge, depot, PIGEON_RIDGE, clock, roofAt, get mood() { return mood; } };
}
