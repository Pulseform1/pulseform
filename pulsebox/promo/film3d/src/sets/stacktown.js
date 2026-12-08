// STACKTOWN: the world of "TO SPACE" (Sky Stack). A little market town at golden hour, built to be cel-shaded
// (celshade.js): a cobbled square ringed by pastel houses, lollipop trees and green hills, with market stalls (the fruit
// stall), the mayor's cart, chickens. In the middle of the square stands the girl's tower: giant candy-coloured slabs,
// one on another. Each new slab slides in over the top and drops; whatever hangs over the edge is chopped off and falls
// into the town. Then the tower climbs: past birds and a hot-air balloon, through a layer of flat cel clouds (y 120),
// into the stratosphere where the sky goes dark (y 200-330) and out into space (stars, a satellite, and the whole
// little round Earth below: in space shots the town is swapped for a planet the tower stands on).
// Ground is y = 0; the tower stands on the origin. +x: the fruit stall, -z: the mayor's cart, -x: the kid who laughed.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paintedSky } from "./celshade.js";
import { canvas, ctex, V, clamp, lerp, rng } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.8, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const colorGeo = (g, col) => { if (g.index) g = g.toNonIndexed(); const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };

// ------------------------------------------------------------------ the tower's story: every slab, in order
// a slab: { x0, x1, z0, z1 } footprint, the axis it slid in along, the overhang chopped off (if any)
export const SLAB_H = 1.4;
export const TOWER = (() => {
  const out = []; let f = { x0: -2.3, x1: 2.3, z0: -2.3, z1: 2.3 };
  for (let i = 0; i < 6; i++) out.push({ ...f, axis: i % 2 ? "z" : "x", off: 0, chunk: null });           // 0-5: already built
  const drop = (axis, off) => {   // a slab the size of the top slides in along `axis` and stops `off` from centre
    const a0 = axis === "x" ? f.x0 : f.z0, a1 = axis === "x" ? f.x1 : f.z1, b0 = a0 + off, b1 = a1 + off;
    const k0 = Math.max(a0, b0), k1 = Math.min(a1, b1); let chunk = null;
    if (off > 0.01) chunk = { axis, sign: 1, c0: a1, c1: b1 }; else if (off < -0.01) chunk = { axis, sign: -1, c0: b0, c1: a0 };
    f = axis === "x" ? { ...f, x0: k0, x1: k1 } : { ...f, z0: k0, z1: k1 };
    out.push({ ...f, axis, off, chunk, full: axis === "x" ? { x0: b0, x1: b1, z0: f.z0, z1: f.z1 } : { x0: f.x0, x1: f.x1, z0: b0, z1: b1 } });
  };
  drop("x", 1.25);    // 6: the fruit stall (+x)
  drop("z", -1.05);   // 7: the mayor's cart (-z)
  drop("x", -1.1);    // 8: the kid who laughed (-x)
  drop("z", 0); drop("x", 0); drop("z", 0);   // 9-11: perfect, perfect, perfect
  // 12+: three in a row grows the block; it keeps growing back while the streak runs, then straight up to space
  const grow = (d) => { f = { x0: f.x0 - d, x1: f.x1 + d, z0: f.z0 - d, z1: f.z1 + d }; };
  for (let i = 12; i < 300; i++) { if (i < 30 && i % 3 === 0) grow(i === 12 ? 0.45 : 0.25); out.push({ ...f, axis: i % 2 ? "z" : "x", off: 0, chunk: null, grew: i < 30 && i % 3 === 0 }); }
  return out;
})();
export const topY = (n) => n * SLAB_H;   // the top of the first n slabs
export const ALT = { clouds: 120, strato: 200, space: 330 };

// candy colours (Sky Stack's first skin runs pink to orange): each slab a little further along
export const slabCol = (i) => new THREE.Color().setHSL(((340 + i * 23) % 360) / 360, 0.86, i % 2 ? 0.56 : 0.52);
// a tower slab drawn like a cel block: flat (unlit) colours, a bright top, a mid sunlit side, darker shade sides,
// a thick ink outline (an inverted hull) and a thin dark band along the bottom so every layer reads
const INK = 0x2a1e18;
function paintBox(geo, col) { const top = col.clone().lerp(new THREE.Color(0xffffff), 0.3), FACE = [col, col.clone().multiplyScalar(0.66), top, col.clone().multiplyScalar(0.45), col.clone().multiplyScalar(0.86), col.clone().multiplyScalar(0.62)];
  const n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let v = 0; v < n; v++) { const c = FACE[Math.floor(v / 4)] || col; a[v * 3] = c.r; a[v * 3 + 1] = c.g; a[v * 3 + 2] = c.b; } geo.setAttribute("color", new THREE.BufferAttribute(a, 3)); }
export function slabMesh(w, h, d, col, ink = 0.09) {
  const g = new THREE.BoxGeometry(w, h, d); paintBox(g, col);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.castShadow = true; m.receiveShadow = false; m.userData.isInk = true;
  const hull = new THREE.Mesh(new THREE.BoxGeometry(w + ink, h + ink, d + ink), new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, fog: false })); hull.userData.isInk = true; hull.castShadow = false; m.add(hull);
  const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.1, d + 0.03), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(0.38), fog: false })); band.position.y = -h / 2 + 0.05; band.userData.isInk = true; band.castShadow = false; m.add(band);
  m.userData.dims = [w, h, d]; return m;
}

// ------------------------------------------------------------------ painted textures
function cobbleTex() {
  const N = 1024, c = canvas(N, N), g = c.getContext("2d"), r = rng(12); g.fillStyle = "#7a6650"; g.fillRect(0, 0, N, N);
  const C = ["#d8c8a8", "#c8b494", "#e4d6ba", "#bfae92", "#d2bfa0", "#cdb79a"];
  for (let y = 0; y < N; y += 128) for (let x = -((y / 128) % 2) * 80; x < N; x += 160) { g.fillStyle = C[Math.floor(r() * C.length)]; g.beginPath(); g.roundRect(x + 8, y + 8, 144, 112, 34); g.fill();
    g.fillStyle = "rgba(255,255,255,0.28)"; g.beginPath(); g.roundRect(x + 22, y + 16, 96, 24, 12); g.fill(); g.fillStyle = "rgba(60,40,20,0.18)"; g.beginPath(); g.roundRect(x + 14, y + 92, 130, 22, 11); g.fill(); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 16); return t;
}
function awningTex(a, b) { const c = canvas(256, 64), g = c.getContext("2d"); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 32, 0, 32, 64); } return ctex(c); }
function balloonTex() { const c = canvas(512, 256), g = c.getContext("2d"); const cols = ["#ff5a5a", "#ffd23f", "#3ec5ff", "#ffffff"]; for (let i = 0; i < 16; i++) { g.fillStyle = cols[i % 4]; g.fillRect(i * 32, 0, 32, 256); } return ctex(c); }
// the planet below: sea, green land, sandy edges, a few white cloud swirls
function earthTex() {
  const W = 2048, H = 1024, c = canvas(W, H), g = c.getContext("2d"), r = rng(31); g.fillStyle = "#2f8fd0"; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 14; k++) { const cx = r() * W, cy = H * (0.2 + r() * 0.6), s = 80 + r() * 200; g.fillStyle = "#e8d49a";
    const blob = (sc, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, rr = s * sc * (0.7 + 0.35 * Math.sin(i * 2.3 + k)); g.lineTo(cx + Math.cos(a) * rr * 1.4, cy + Math.sin(a) * rr); } g.closePath(); g.fill(); };
    blob(1.08, "#e8d49a"); blob(1.0, "#5fbf58"); blob(0.55, "#3f9a46"); }
  g.fillStyle = "rgba(255,255,255,0.92)"; for (let k = 0; k < 40; k++) { const x = r() * W, y = H * (0.1 + r() * 0.8), w = 60 + r() * 160; g.beginPath(); g.ellipse(x, y, w, w * 0.18, 0, 0, TAU); g.fill(); }
  return ctex(c);
}
// skies higher up: the stratosphere (deep blue going violet, a pale glowing band at the horizon) and space (black with stars)
function skyTex(kind) {
  const W = 2048, H = 1024, c = canvas(W, H), g = c.getContext("2d"), r = rng(kind === "space" ? 7 : 3);
  const gr = g.createLinearGradient(0, 0, 0, H);
  if (kind === "strato") { gr.addColorStop(0, "#0b1238"); gr.addColorStop(0.32, "#1c2c7a"); gr.addColorStop(0.47, "#4a6ad0"); gr.addColorStop(0.5, "#9ec8ff"); gr.addColorStop(0.53, "#ffd9a8"); gr.addColorStop(1, "#3a5a9a"); }
  else { gr.addColorStop(0, "#020208"); gr.addColorStop(0.45, "#05061a"); gr.addColorStop(0.5, "#0d1440"); gr.addColorStop(1, "#020208"); }
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const n = kind === "space" ? 900 : 160; for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H * (kind === "space" ? 1 : 0.42), s = r() < 0.06 ? 3.2 : 1 + r() * 1.4; g.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
    if (s > 3) { g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.moveTo(x, y - 9); g.lineTo(x, y + 9); g.stroke(); } }
  const t = ctex(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function createStacktown(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 9000);
  const sun = new THREE.DirectionalLight(0xffdcb0, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 800; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x6a5a3a, 0.2), amb = new THREE.AmbientLight(0xfff4e8, 0.62); scene.add(hemi, amb);
  scene.fog = new THREE.FogExp2(0xf0d8bc, 0.0016);
  const town = new THREE.Group(); scene.add(town);
  const vc = std(0xffffff, 0.85, { vertexColors: true }), white = std(0xf4f0e6, 0.7), woodM = std(0xc8884a, 0.8), woodD = std(0x8a5a32, 0.8);

  // ---------------------------------------------------------------- ground, square, hills
  const grass = mesh(new THREE.CircleGeometry(700, 64), std(0x7cc35a, 0.95), 0, -0.02, 0); grass.rotation.x = -Math.PI / 2; grass.userData.noInk = true; town.add(grass);
  const sq = mesh(new THREE.CircleGeometry(23, 64), std(0xffffff, 0.9, { map: cobbleTex() }), 0, 0, 0); sq.rotation.x = -Math.PI / 2; sq.userData.noInk = true; town.add(sq);
  { const r = rng(4), geos = []; for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 160 + r() * 260, s = 40 + r() * 90; const g = new THREE.SphereGeometry(1, 20, 12); g.scale(s * 1.6, s * (0.35 + r() * 0.25), s * 1.2); g.translate(Math.cos(a) * d, -s * 0.1, Math.sin(a) * d); geos.push(colorGeo(g, r() > 0.5 ? "#6fb44e" : "#86c860")); }
    const h = new THREE.Mesh(mergeGeometries(geos), vc); h.receiveShadow = true; h.userData.noInk = true; town.add(h); }

  // ---------------------------------------------------------------- houses round the square (pastel walls, red/teal roofs)
  { const r = rng(9), walls = [], roofs = [], wins = []; const WALL = ["#f6e2b8", "#f2c4b0", "#cfe6d8", "#f8f0dc", "#e8d0f0", "#f6d48a", "#c8dcf0"], ROOF = ["#d8533e", "#3e8a8a", "#c8643a", "#5a6aa8", "#b84a4a"];
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + 0.12, d = 24 + r() * 5, w = 5 + r() * 2.5, h = 5 + r() * 4, dd = 5 + r() * 2, x = Math.cos(a) * d, z = Math.sin(a) * d, ry = -a + Math.PI / 2;
      const wg = new THREE.BoxGeometry(w, h, dd); wg.rotateY(ry); wg.translate(x, h / 2, z); walls.push(colorGeo(wg, WALL[i % WALL.length]));
      const rg = new THREE.CylinderGeometry(0.01, dd * 0.78, w + 0.6, 4, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(Math.PI / 4); rg.scale(1, 0.9, 1); rg.rotateY(ry); rg.translate(x, h + dd * 0.38, z); roofs.push(colorGeo(rg, ROOF[i % ROOF.length]));
      for (const [u, v] of [[-0.25, 0.55], [0.25, 0.55], [-0.25, 0.25], [0.25, 0.25]]) { if (v < 0.4 && u > 0) { const dg = new THREE.BoxGeometry(1.0, 1.9, 0.12); dg.translate(w * 0.22, 0.95, 0); dg.rotateY(ry); const n = V(-Math.cos(a), 0, -Math.sin(a)); dg.translate(x + n.x * dd / 2, 0, z + n.z * dd / 2); wins.push(colorGeo(dg, "#7a4a2a")); continue; }
        const n = V(-Math.cos(a), 0, -Math.sin(a)), put = (bw, bh, bd, ox, oy, col, oz = 0) => { const g = new THREE.BoxGeometry(bw, bh, bd); g.translate(ox, oy, oz); g.rotateY(ry); g.translate(x + n.x * dd / 2, 0, z + n.z * dd / 2); wins.push(colorGeo(g, col)); };
        const SH = ["#3e8a8a", "#d8533e", "#5a6aa8", "#3e9a5a", "#e8a03a"][i % 5], wx = w * u, wy = h * v;
        put(1.15, 1.25, 0.1, wx, wy, "#f8f4ea"); put(0.85, 0.95, 0.16, wx, wy, "#3a4a6a"); put(0.08, 0.95, 0.2, wx, wy, "#f8f4ea"); put(0.85, 0.08, 0.2, wx, wy, "#f8f4ea");
        put(0.42, 1.2, 0.14, wx - 0.85, wy, SH); put(0.42, 1.2, 0.14, wx + 0.85, wy, SH);
        if (v > 0.4) { put(1.2, 0.28, 0.45, wx, wy - 0.72, "#8a5a32"); for (let k = 0; k < 4; k++) { const fg = new THREE.IcosahedronGeometry(0.15, 0); fg.translate(wx - 0.42 + k * 0.28, wy - 0.5, 0.18); fg.rotateY(ry); fg.translate(x + n.x * dd / 2, 0, z + n.z * dd / 2); wins.push(colorGeo(fg, ["#e8302a", "#ff7ab8", "#ffd23f", "#ffffff"][k])); } } }
      { const n = V(-Math.cos(a), 0, -Math.sin(a)), dg = new THREE.BoxGeometry(1.35, 2.25, 0.1); dg.translate(w * 0.22, 1.12, 0); dg.rotateY(ry); dg.translate(x + n.x * dd / 2, 0, z + n.z * dd / 2); wins.push(colorGeo(dg, "#f8f4ea"));
        const ch = new THREE.BoxGeometry(0.7, 2.0, 0.7); ch.translate(w * 0.3, h + dd * 0.45, -dd * 0.15); ch.rotateY(ry); ch.translate(x, 0, z); roofs.push(colorGeo(ch, "#a8584a")); } }
    for (const list of [walls, roofs, wins]) { const m = new THREE.Mesh(mergeGeometries(list), vc); m.castShadow = m.receiveShadow = true; town.add(m); } }
  // lollipop trees between the houses and out on the hills
  { const r = rng(17), tops = [], trunks = []; for (let i = 0; i < 46; i++) { const a = r() * TAU, d = i < 16 ? 21 + r() * 2 : 34 + r() * 60, s = 1.4 + r() * 1.4, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const tg = new THREE.CylinderGeometry(0.22, 0.3, s * 1.4, 7); tg.translate(x, s * 0.7, z); trunks.push(colorGeo(tg, "#8a5a32"));
      const bg = new THREE.IcosahedronGeometry(s, 1); bg.translate(x, s * 1.4 + s * 0.8, z); tops.push(colorGeo(bg, r() > 0.5 ? "#4f9a3e" : "#62b04a")); }
    for (const list of [tops, trunks]) { const m = new THREE.Mesh(mergeGeometries(list), vc); m.castShadow = m.receiveShadow = true; town.add(m); } }
  // a well and bunting
  { const w = mesh(new THREE.CylinderGeometry(1.0, 1.1, 0.9, 14), std(0xb8b0a4, 0.9), 9.5, 0.45, -9.5); town.add(w); }
  // bunting strung across the square between the houses: little flags on sagging lines
  { const r = rng(41), pos = [], col = [], FL = ["#e8302a", "#ffd23f", "#3ec5ff", "#7cd04a", "#ff7ab8", "#ffffff"]; let q = 0;
    for (let k = 0; k < 14; k++) { const a0 = k / 14 * Math.PI * 2 + 0.1, a1 = a0 + Math.PI * 2 / 14 * 1.6, R = 21.5, A = V(Math.cos(a0) * R, 7.6, Math.sin(a0) * R), B = V(Math.cos(a1) * R, 7.6, Math.sin(a1) * R), L = A.distanceTo(B), nf = Math.floor(L / 0.7);
      for (let f = 0; f < nf; f++) { const t0 = f / nf, t1 = (f + 0.6) / nf, p0 = A.clone().lerp(B, t0), p1 = A.clone().lerp(B, t1); p0.y -= Math.sin(t0 * Math.PI) * 1.1; p1.y -= Math.sin(t1 * Math.PI) * 1.1; const tip = p0.clone().lerp(p1, 0.5); tip.y -= 0.45;
        pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, tip.x, tip.y, tip.z); const c = new THREE.Color(FL[q++ % FL.length]); for (let v = 0; v < 3; v++) col.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.userData.isInk = true; town.add(m); }
  // lamp posts round the square
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + 0.3, x = Math.cos(a) * 17.5, z = Math.sin(a) * 17.5, g = new THREE.Group(); g.position.set(x, 0, z); town.add(g);
    g.add(mesh(new THREE.CylinderGeometry(0.09, 0.14, 3.4, 8), std(0x2f4a3a, 0.6), 0, 1.7, 0)); g.add(mesh(new THREE.BoxGeometry(0.44, 0.1, 0.44), std(0x2f4a3a, 0.6), 0, 3.42, 0));
    const lamp = mesh(new THREE.BoxGeometry(0.34, 0.42, 0.34), new THREE.MeshBasicMaterial({ color: 0xffe9a0 }), 0, 3.66, 0, false); lamp.userData.isInk = true; g.add(lamp); g.add(mesh(new THREE.ConeGeometry(0.34, 0.3, 4), std(0x2f4a3a, 0.6), 0, 4.0, 0)); }
  // flower tubs and crates dotted round the edge of the square
  { const r = rng(53); for (let k = 0; k < 14; k++) { const a = r() * TAU, d = 13 + r() * 6, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (k % 2) { town.add(mesh(new THREE.CylinderGeometry(0.45, 0.38, 0.55, 10), std(0xb8643a, 0.8), x, 0.27, z)); for (let f = 0; f < 4; f++) town.add(mesh(new THREE.IcosahedronGeometry(0.2, 0), std([0xe8302a, 0xff7ab8, 0xffd23f, 0x7cd04a][f], 0.7), x + (f % 2 - 0.5) * 0.36, 0.68, z + (f < 2 ? -0.15 : 0.15))); }
      else { const c = mesh(new THREE.BoxGeometry(0.8, 0.6, 0.8), std(0xc8884a, 0.8), x, 0.3, z); c.rotation.y = r() * 2; town.add(c); } } }

  // ---------------------------------------------------------------- the fruit stall (+x), the mayor's cart (-z)
  const fruitCols = [0xff7a1a, 0xe8302a, 0x7cd04a, 0xffd23f, 0xb04ad0];
  const stall = new THREE.Group(); stall.position.set(9.2, 0, 0.6); stall.rotation.y = -Math.PI / 2; town.add(stall);
  const stallTable = bx(3.2, 0.9, 1.4, woodM, 0, 0.45, 0); stall.add(stallTable);
  const awning = new THREE.Group(); awning.position.set(0, 2.5, 0); stall.add(awning);
  awning.add(bx(3.6, 0.12, 1.9, std(0xffffff, 0.8, { map: awningTex("#e8302a", "#ffffff") }), 0, 0, 0.1));
  for (const sx of [-1.5, 1.5]) for (const sz of [-0.6, 0.6]) awning.add(bx(0.12, 2.0, 0.12, woodD, sx, -1.0, sz));
  const fruitPile = new THREE.Group(); stall.add(fruitPile);
  { const r = rng(5); for (let i = 0; i < 30; i++) { const f = mesh(new THREE.IcosahedronGeometry(0.17 + r() * 0.06, 1), std(fruitCols[i % 5], 0.6), (r() - 0.5) * 2.8, 0.98 + r() * 0.15, (r() - 0.5) * 1.1); fruitPile.add(f); } }
  const cart = new THREE.Group(); cart.position.set(-1.0, 0, -9.6); town.add(cart);
  const cartBody = new THREE.Group(); cart.add(cartBody);
  cartBody.add(bx(2.6, 0.7, 1.5, std(0x3e6ab0, 0.8), 0, 1.0, 0)); cartBody.add(bx(2.7, 0.12, 1.6, std(0xffd23f, 0.7), 0, 1.4, 0)); cartBody.add(bx(1.6, 0.1, 0.1, woodD, 2.0, 0.95, 0.5)); cartBody.add(bx(1.6, 0.1, 0.1, woodD, 2.0, 0.95, -0.5));
  const wheels = [-0.85, 0.85].map((z) => { const w = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.16, 16), std(0xffd23f, 0.7), 0, 0.6, z); w.rotation.x = Math.PI / 2; cart.add(w); return w; });
  // other stalls round the square, for crowding
  for (const [x, z, a, c] of [[6, -9, 0.6, "#3e8a8a"], [12.5, -4.5, -0.9, "#7a4ab0"], [-6, 9.5, 2.9, "#e89a2a"], [8.5, 7.5, -0.7, "#3e6ab0"]]) {
    const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = a; town.add(s); s.add(bx(2.8, 0.9, 1.3, woodM, 0, 0.45, 0)); s.add(bx(3.2, 0.12, 1.7, std(0xffffff, 0.8, { map: awningTex(c, "#ffffff") }), 0, 2.4, 0.1));
    for (const sx of [-1.3, 1.3]) s.add(bx(0.12, 2.0, 0.12, woodD, sx, 1.4, -0.5)); }

  // ---------------------------------------------------------------- chickens
  const chickens = Array.from({ length: 6 }, (_, i) => { const c = new THREE.Group(); const body = mesh(new THREE.SphereGeometry(0.28, 14, 10), white, 0, 0.36, 0); body.scale.set(1.15, 0.9, 0.85); c.add(body);
    const head = mesh(new THREE.SphereGeometry(0.15, 12, 8), white, 0.26, 0.66, 0); c.add(head); c.add(mesh(new THREE.BoxGeometry(0.12, 0.08, 0.04), std(0xe8302a, 0.6), 0.26, 0.82, 0));
    const beak = mesh(new THREE.ConeGeometry(0.05, 0.13, 6), std(0xffb020, 0.6), 0.43, 0.64, 0); beak.rotation.z = -Math.PI / 2; c.add(beak);
    c.add(mesh(new THREE.BoxGeometry(0.06, 0.1, 0.03), std(0xe8302a, 0.6), 0.32, 0.54, 0));
    const tail = mesh(new THREE.ConeGeometry(0.1, 0.26, 6), white, -0.32, 0.5, 0); tail.rotation.z = 0.9; c.add(tail);
    const legs = [-0.08, 0.08].map((z) => { const l = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 5), std(0xffb020, 0.6), 0, 0.11, z); c.add(l); return l; });
    const wing = [-1, 1].map((s) => { const w = mesh(new THREE.SphereGeometry(0.16, 10, 6), white, -0.02, 0.4, s * 0.22); w.scale.set(1.3, 0.6, 0.35); c.add(w); return w; });
    c.userData = { legs, wing, head }; c.position.set(-2 + i * 0.7, 0, -7.4 + (i % 2) * 0.5); town.add(c); return c; });
  const chick = (c, run, t, flap = 0) => { const { legs, wing } = c.userData; legs[0].rotation.z = Math.sin(t * 22) * 0.8 * run; legs[1].rotation.z = -Math.sin(t * 22) * 0.8 * run; c.children[0].position.y = 0.36 + Math.abs(Math.sin(t * 22)) * 0.06 * run;
    wing.forEach((w, s) => (w.rotation.x = (s ? 1 : -1) * (Math.sin(t * 30) * 0.9 + 0.5) * flap)); };

  // ---------------------------------------------------------------- the tower
  const tower = new THREE.Group(); scene.add(tower);
  const slabs = TOWER.map((s, i) => { const m = slabMesh(s.x1 - s.x0, SLAB_H, s.z1 - s.z0, slabCol(i)); m.position.set((s.x0 + s.x1) / 2, i * SLAB_H + SLAB_H / 2, (s.z0 + s.z1) / 2); tower.add(m); return m; });
  // the slab in play (slides in, drops) and the three chopped-off chunks
  const liveHolder = new THREE.Group(); scene.add(liveHolder); let live = new THREE.Group(); liveHolder.add(live);
  const chunks = TOWER.map((s, i) => s.chunk ? (() => { const c = s.chunk, f = s.full; const w = c.axis === "x" ? c.c1 - c.c0 : f.x1 - f.x0, d = c.axis === "z" ? c.c1 - c.c0 : f.z1 - f.z0;
    const m = slabMesh(w, SLAB_H, d, slabCol(i)); m.userData = { i, home: V(c.axis === "x" ? (c.c0 + c.c1) / 2 : (f.x0 + f.x1) / 2, i * SLAB_H + SLAB_H / 2, c.axis === "z" ? (c.c0 + c.c1) / 2 : (f.z0 + f.z1) / 2), c }; m.visible = false; scene.add(m); return m; })() : null).filter(Boolean);
  // leftovers falling at the end: lots of little chopped bits
  const bits = Array.from({ length: 14 }, (_, i) => { const m = mesh(new THREE.BoxGeometry(0.8 + (i % 3) * 0.5, 0.7, 1.2 + (i % 2) * 0.6), new THREE.MeshBasicMaterial({ color: slabCol(i * 7 + 3) }), 0, 0, 0, false); m.userData.isInk = true; m.visible = false; scene.add(m); return m; });
  // the aftermath: chopped bits lying all over the square (shown only at the end)
  const rubble = new THREE.Group(); rubble.visible = false; scene.add(rubble);
  { const r = rng(77); for (let k = 0; k < 34; k++) { const a = r() * TAU, d = 4.2 + r() * 11, w = 0.6 + r() * 1.3, dd = 0.6 + r() * 1.6, h = 0.45 + r() * 0.4, m = slabMesh(w, h, dd, slabCol(Math.floor(r() * 40)), 0.06);
      m.position.set(Math.cos(a) * d, h / 2, Math.sin(a) * d); m.rotation.set((r() - 0.5) * 0.3, r() * TAU, (r() - 0.5) * 0.3); rubble.add(m); } }
  // a big tin bucket (somebody hides in it)
  const bucket = new THREE.Group(); bucket.visible = false; scene.add(bucket);
  { const b = mesh(new THREE.CylinderGeometry(0.52, 0.42, 0.78, 20, 1, true), std(0xa8b4c0, 0.5, { side: THREE.DoubleSide }), 0, 0.39, 0); bucket.add(b); bucket.add(mesh(new THREE.TorusGeometry(0.52, 0.04, 6, 24), std(0x8a96a2, 0.5), 0, 0.78, 0)).children.at(-1).rotation.x = Math.PI / 2;
    bucket.add(mesh(new THREE.CircleGeometry(0.42, 20), std(0x7a8692, 0.5), 0, 0.01, 0)).children.at(-1).rotation.x = -Math.PI / 2; }
  let shown = 0, wob = 0, wobT = 0;
  // how many slabs stand (n may be fractional: the last one is still dropping), and the tower's sway
  function setTower(n, { wobble = 0, t = 0 } = {}) {
    shown = n; wob = wobble; wobT = t; const H = Math.max(1, Math.floor(n)) * SLAB_H;
    slabs.forEach((m, i) => { const s = TOWER[i]; m.visible = i < n; if (!m.visible) return; const y = i * SLAB_H + SLAB_H / 2, k = Math.pow(y / Math.max(H, 30), 2);
      m.position.set((s.x0 + s.x1) / 2 + Math.sin(t * 5.5) * wobble * k * 3.2, y, (s.z0 + s.z1) / 2 + Math.cos(t * 4.1) * wobble * k * 1.2); m.rotation.z = -Math.sin(t * 5.5) * wobble * k * 0.05; });
  }
  // where the top of the tower is (after sway), for putting the girl on it
  const topOf = (n) => { const i = Math.max(0, Math.floor(n) - 1), m = slabs[i]; return V(m.position.x, (i + 1) * SLAB_H, m.position.z); };
  // the live slab: u = 0 is where it stops (u = -1 is far out to one side), drop 0..1 lowers it onto the stack
  const center = (f) => V((f.x0 + f.x1) / 2, 0, (f.z0 + f.z1) / 2);
  function setLive(i, { u = 0, drop = 0, visible = true, lift = 1.3 } = {}) {
    liveHolder.visible = visible && i < TOWER.length; if (!liveHolder.visible) return; const s = TOWER[i], f = s.full || s;
    if (live.userData.key !== i) { liveHolder.remove(live); live = slabMesh(f.x1 - f.x0, SLAB_H, f.z1 - f.z0, slabCol(i)); live.userData.key = i; liveHolder.add(live); }
    const c = center(f), travel = 9; live.position.set(c.x + (s.axis === "x" ? u * travel : 0), i * SLAB_H + SLAB_H / 2 + (1 - drop) * lift, c.z + (s.axis === "z" ? u * travel : 0));
  }
  const slabPos = (i) => center(TOWER[i].full || TOWER[i]).setY(i * SLAB_H + SLAB_H / 2);
  // a chopped chunk: at k = 0 it has just been cut; it tips off the edge, tumbles over and lands flat at `to`
  const qa = new THREE.Quaternion();
  function setChunk(n, k, to, { spin = 1, arc = 1.6 } = {}) {
    const m = chunks[n]; m.visible = k >= 0; if (k < 0) return; const { home } = m.userData, T = clamp(k);
    const land = to.clone().setY(SLAB_H / 2), p = home.clone().lerp(land, T); p.y = lerp(home.y, land.y, T * T) + Math.sin(T * Math.PI) * arc;
    m.position.copy(p); const dir = land.clone().sub(home).setY(0).normalize(), ax = V(0, 1, 0).cross(dir).normalize().negate();
    m.quaternion.setFromAxisAngle(ax, -T * Math.PI * spin); if (T >= 1) m.quaternion.setFromAxisAngle(ax, -Math.PI * Math.round(spin));
  }
  const chunkAt = (n) => chunks[n].position.clone();

  // ---------------------------------------------------------------- debris pools: fruit, planks, dust puffs
  const fruitFly = Array.from({ length: 34 }, (_, i) => { const m = mesh(new THREE.IcosahedronGeometry(0.2, 1), std(fruitCols[i % 5], 0.6)); m.visible = false; scene.add(m); return m; });
  const planks = Array.from({ length: 14 }, (_, i) => { const m = bx(0.9 + (i % 3) * 0.3, 0.1, 0.22, i % 4 ? woodM : std(0xe8302a, 0.7)); m.visible = false; scene.add(m); return m; });
  const puffMs = [new THREE.MeshBasicMaterial({ color: 0xfff6e8 }), new THREE.MeshBasicMaterial({ color: 0xeadcc4 })];
  const puffs = Array.from({ length: 60 }, (_, i) => { const m = mesh(new THREE.IcosahedronGeometry(1, 1), puffMs[i % 2], 0, 0, 0, false); m.receiveShadow = false; m.userData.isInk = true; m.visible = false; scene.add(m); return m; });
  // a burst from p at local time k (seconds since impact): pieces fly out on arcs and bounce down; seed varies them
  function burstPool(pool, p, k, { n = pool.length, speed = 7, up = 7, seed = 1, spin = 9 } = {}) {
    const r = rng(seed * 101 + 7); pool.forEach((m, i) => { if (i >= n || k < 0) { m.visible = false; return; } const a = r() * TAU, sp = speed * (0.4 + r() * 0.8), vu = up * (0.5 + r() * 0.8);
      const tLand = (vu + Math.sqrt(vu * vu + 2 * 9.8 * p.y)) / 9.8, tt = Math.min(k, tLand); m.visible = true;
      m.position.set(p.x + Math.cos(a) * sp * tt, Math.max(0.15, p.y + vu * tt - 4.9 * tt * tt), p.z + Math.sin(a) * sp * tt); if (k > tLand) { const b = Math.min(k - tLand, 0.6); m.position.x += Math.cos(a) * sp * 0.25 * b; m.position.z += Math.sin(a) * sp * 0.25 * b; }
      m.rotation.set(tt * spin * (r() - 0.5), tt * spin * r(), 0); });
  }
  // a cartoon dust cloud: puffs swell out from p and shrink away (no fading: they pop like drawn clouds)
  function dust(p, k, { n = 14, size = 1.6, spread = 3.2, seed = 3, base = 0 } = {}) {
    const r = rng(seed); for (let i = 0; i < n; i++) { const m = puffs[base + i]; if (!m) break; const a = r() * TAU, d = spread * (0.35 + r() * 0.65), ph = r() * 0.15, kk = k - ph;
      if (kk < 0 || kk > 1.4) { m.visible = false; continue; } m.visible = true; const grow = 1 - Math.pow(1 - clamp(kk / 0.35), 3), shrink = clamp((kk - 0.6) / 0.8);
      m.position.set(p.x + Math.cos(a) * d * grow, p.y + 0.3 + r() * 1.2 + kk * 0.8, p.z + Math.sin(a) * d * grow); m.scale.setScalar(size * (0.5 + r() * 0.6) * grow * (1 - shrink * shrink)); }
  }
  const clearFx = () => { [...fruitFly, ...planks, ...puffs, ...bits].forEach((m) => (m.visible = false)); };

  // ---------------------------------------------------------------- up high: birds, a balloon, clouds, satellite, the planet
  const birds = Array.from({ length: 7 }, (_, i) => { const b = new THREE.Group(); const m = std(0xf8f4ee, 0.7); const w1 = bx(0.9, 0.06, 0.3, m, -0.45, 0, 0), w2 = bx(0.9, 0.06, 0.3, m, 0.45, 0, 0); const body = mesh(new THREE.SphereGeometry(0.18, 10, 8), m); body.scale.set(1, 0.8, 2);
    const p1 = new THREE.Group(), p2 = new THREE.Group(); p1.add(w1); p2.add(w2); b.add(body, p1, p2); b.userData = { p1, p2 }; scene.add(b); return b; });
  const flapBird = (b, t) => { b.userData.p1.rotation.z = Math.sin(t * 14) * 0.7; b.userData.p2.rotation.z = -Math.sin(t * 14) * 0.7; };
  const balloon = new THREE.Group(); { const env = mesh(new THREE.SphereGeometry(4.2, 28, 20), std(0xffffff, 0.7, { map: balloonTex() }), 0, 5.2, 0); env.scale.set(1, 1.18, 1); balloon.add(env);
    balloon.add(bx(1.7, 1.2, 1.7, std(0xb87a3a, 0.8), 0, 0, 0)); for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) { const r = bx(0.05, 2.6, 0.05, woodD, x, 1.6, z); balloon.add(r); } scene.add(balloon); }
  const cloudM = new THREE.MeshBasicMaterial({ color: 0xffffff }), cloudS = new THREE.MeshBasicMaterial({ color: 0xe6ddf2 });
  const clouds = new THREE.Group(); scene.add(clouds);
  { const r = rng(23); for (let i = 0; i < 34; i++) { const a = r() * TAU, d = 9 + r() * 150, cy = ALT.clouds + (r() - 0.5) * 16, g = new THREE.Group(); g.position.set(Math.cos(a) * d, cy, Math.sin(a) * d);
      const nb = 5 + Math.floor(r() * 5), sz = 4 + r() * 8; for (let k = 0; k < nb; k++) { const b = mesh(new THREE.IcosahedronGeometry(sz * (0.5 + r() * 0.5), 2), k < 2 ? cloudS : cloudM, (k - nb / 2) * sz * 0.55, (r() - 0.3) * sz * 0.4, (r() - 0.5) * sz * 0.6, false); b.scale.y = 0.6; b.userData.isInk = true; b.castShadow = false; b.position.y -= k < 2 ? sz * 0.18 : 0; g.add(b); }
      clouds.add(g); } }
  const sat = new THREE.Group(); { sat.add(bx(1.4, 1.4, 1.8, std(0xe8c35a, 0.4))); for (const s of [-1, 1]) { sat.add(bx(3.4, 0.06, 1.4, std(0x2a4ab0, 0.4), s * 2.5, 0, 0)); sat.add(bx(0.8, 0.1, 0.1, std(0xb0b0b0, 0.5), s * 1.0, 0, 0)); }
    const dish = mesh(new THREE.SphereGeometry(0.7, 16, 8, 0, TAU, 0, Math.PI / 2.6), std(0xf4f0e6, 0.5), 0, 1.0, 0); dish.rotation.x = Math.PI; sat.add(dish); scene.add(sat); }
  const R_E = 2200;
  const earth = mesh(new THREE.SphereGeometry(R_E, 96, 64), std(0xffffff, 0.9, { map: earthTex() }), 0, -R_E, 0, false); earth.rotation.set(0.4, 0, 0.2); earth.userData.noInk = true; scene.add(earth);
  const rimM = new THREE.MeshBasicMaterial({ color: 0x7ab8ff, transparent: true, opacity: 0.35, side: THREE.BackSide, depthWrite: false, fog: false });
  const rim = new THREE.Mesh(new THREE.SphereGeometry(R_E * 1.035, 64, 48), rimM); rim.position.copy(earth.position); rim.userData.isInk = true; scene.add(rim);

  // ---------------------------------------------------------------- sky domes, crossfaded by altitude
  const domes = ["strato", "space"].map((k, i) => { const m = new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false, map: skyTex(k) });
    const d = new THREE.Mesh(new THREE.SphereGeometry(7000 - i * 60, 48, 32), m); d.renderOrder = -10 + i; d.userData.isInk = true; d.frustumCulled = false; scene.add(d); return d; });
  const sunDir = new THREE.Vector3();
  const skies = {}, BLACK = new THREE.Color(0x020208);
  const MOODS = { gold: [0.62, 0.34, 0xffdcb0, 1.5, 0xfff4e8, 0.62, 0xf0d8bc] };
  let space = false;
  // the light and the sky for a camera at height y (and whether the planet replaces the town)
  function setSky(y, o = {}) {
    const [az0, el, sc2, si, ac, ai, fog] = MOODS.gold, az = az0 + (o.rot ?? 0);
    sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const key = az.toFixed(2); scene.background = skies[key] ||= paintedSky("gold", { az: Math.atan2(sunDir.z, sunDir.x), el });
    if (y > ALT.space + 60) scene.background = BLACK;
    const ks = clamp((y - ALT.clouds - 30) / (ALT.strato + 40 - ALT.clouds - 30)), kp = clamp((y - ALT.space + 20) / 80);
    domes[0].material.opacity = ks; domes[1].material.opacity = kp; domes[0].visible = ks > 0.003; domes[1].visible = kp > 0.003; domes.forEach((d) => d.position.set(0, y, 0));
    sun.color.set(sc2).lerp(new THREE.Color(0xffffff), ks); sun.intensity = si * lerp(1, 1.15, ks); amb.color.set(ac).lerp(new THREE.Color(0xd8e0ff), ks); amb.intensity = lerp(ai, 0.5, ks);
    scene.fog.color.set(fog).lerp(new THREE.Color(0x1c2c7a), ks); scene.fog.density = lerp(0.0016, 0.00012, clamp((y - 20) / 100));
    space = o.planet ?? y > ALT.space - 40; town.visible = !space && !o.noTown; earth.visible = rim.visible = space; grass.visible = !space;
  }
  function focus(p, rad = 14) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 300); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  const tick = (t) => { birds.forEach((b, i) => flapBird(b, t + i)); balloon.rotation.y = t * 0.05; sat.rotation.y = t * 0.15; sat.rotation.z = Math.sin(t * 0.3) * 0.2; clouds.rotation.y = t * 0.004; };
  setSky(5); focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.45, radius: 0.55, threshold: 0.9 }, post: {} };
  return { ...set, set, sun, hemi, amb, setSky, focus, sunDir, tick, town, grass, slabs, tower, setTower, topOf, setLive, liveHolder, get live() { return live; }, chunks, setChunk, bits,
    slabPos, chunkAt, rubble, bucket, stall, stallTable, awning, fruitPile, cart, cartBody, wheels, chickens, chick, fruitFly, planks, puffs, burstPool, dust, clearFx, birds, balloon, clouds, sat, earth, R_E, domes };
}
