// GATE NINE: the low-poly world of ONE SUITCASE (an original early-2000s console-cutscene look: flat-shaded facets,
// small texel-sharp textures, a coloured haze). Baggage Panic (public/games/baggage-panic.html) calls its board
// "DEPARTURES / SUITCASE n" (line 370), so the board IS an airport gate:
//   * the gate lounge (around the origin): a patterned carpet, a window wall with the plane parked outside and its jet
//     bridge, the gate desk with its GATE 9 sign, rows of seats, plants, a luggage trolley;
//   * THE SUITCASE (at the origin, lying open on the carpet): the game's brown case (line 371: '#8a5c3e' with a '#5a3a24'
//     rim, pale corner studs, two latches, a handle) with the game's 8 x 6 grid for suitcase 4 (line 337) on its floor:
//     open squares '#2a2422', crossed-out squares '#443c37' with an X (line 372). Each square has a highlight tile the
//     film can light (red: overlap, gold: the hole, white: still empty);
//   * the belongings (line 332-333): each one a chunky block in the game's own shape and colour, with a few low-poly
//     details so it reads as the thing (a lens on the camera, a cuff on the boots, wheels on the skates, a lid on the
//     laptop, a hook on the umbrella; the teddy is a plush bear lying with its arms out, so its shape is the T);
//   * a closed rolling case (the same case, stood up on its wheels, for running to the gate);
//   * far off at x 200: the plane's cabin (a row of seats, oval windows full of clouds, overhead bins).
import * as THREE from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { canvas, ctex, V, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
const lam = (color, x = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const gcache = new Map();
// a chamfered box (edges and corners cut, so it reads as a handful of flat facets)
function cboxGeo(w, h, d, c = 0.2) {
  const key = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${c}`; if (gcache.has(key)) return gcache.get(key);
  const k = Math.min(w, h, d) * c, x = w / 2, y = h / 2, z = d / 2, pts = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) pts.push(V(sx * (x - k), sy * (y - k), sz * z), V(sx * (x - k), sy * y, sz * (z - k)), V(sx * x, sy * (y - k), sz * (z - k)));
  const g = new ConvexGeometry(pts); gcache.set(key, g); return g;
}
const cb = (w, h, d, mat, x = 0, y = 0, z = 0, c = 0.2) => mesh(cboxGeo(w, h, d, c), mat, x, y + h / 2, z);   // sits on y
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);
const cyl = (r0, r1, h, mat, x = 0, y = 0, z = 0, n = 8) => mesh(new THREE.CylinderGeometry(r0, r1, h, n), mat, x, y + h / 2, z);
const ico = (r, mat, x = 0, y = 0, z = 0) => mesh(new THREE.IcosahedronGeometry(r, 0), mat, x, y, z);
// a small canvas texture with chunky texels
function pix(w, h, draw, rep = null) {
  const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t;
}
// a sign: chunky outlined letters on a board (big text stays smooth so it reads)
function signTex(text, bg, fg, w = 512, h = 160, px = 110, font = "Bungee, sans-serif") {
  const c = canvas(w, h), g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(0, 0, w, h * 0.45);
  g.font = `400 ${px}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.14; g.strokeStyle = "#141a36"; g.strokeText(text, w / 2, h * 0.54); g.fillStyle = fg; g.fillText(text, w / 2, h * 0.54);
  return ctex(c);
}

// ---------------------------------------------------------------- the game's suitcase 4 and its belongings
export const C = 0.3, GW = 8, GH = 6, FLOOR_Y = 0.14, BLOCK = 0.26;
export const X0 = -GW * C / 2, Z0 = -GH * C / 2;   // the grid's top-left corner (row 0 is the far side)
export const cellW = (x, y, h = FLOOR_Y) => V(X0 + (x + 0.5) * C, h, Z0 + (y + 0.5) * C);
// the belongings of this suitcase (luggage[] line 332, packShapes[] line 333), each where it goes in the final pack
// (cells in suitcase squares). The open squares are exactly these 29 cells; the other 19 are crossed out (line 348).
export const ITEMS = {
  camera: { name: "Camera", c: "#e9ae64", cells: [[6, 0], [7, 0], [6, 1], [7, 1]] },
  boots: { name: "Boots", c: "#a3c9bc", cells: [[0, 2], [0, 3], [0, 4], [1, 4]] },
  book: { name: "Book", c: "#a7b5db", cells: [[2, 2], [3, 2], [2, 3]] },
  umbrella: { name: "Umbrella", c: "#b9a3cc", cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },
  skates: { name: "Skates", c: "#9fd38a", cells: [[2, 4], [3, 4], [3, 5], [4, 5]] },
  laptop: { name: "Laptop", c: "#8fc3e8", cells: [[5, 4], [6, 4], [7, 4], [5, 5], [6, 5], [7, 5]] },
  teddy: { name: "Teddy", c: "#e2b48c", cells: [[5, 2], [4, 3], [5, 3], [6, 3]] },
};
export const OPEN = new Set(Object.values(ITEMS).flatMap((it) => it.cells.map(([x, y]) => `${x},${y}`)));
// the centre of a set of cells (grid units, corner origin) and in the world
export const centroid = (cells) => { let x = 0, y = 0; cells.forEach(([a, b]) => { x += a + 0.5; y += b + 0.5; }); return [x / cells.length, y / cells.length]; };
export const gridW = ([gx, gy], h = FLOOR_Y) => V(X0 + gx * C, h, Z0 + gy * C);

function makeItem(key) {
  const it = ITEMS[key], [cx, cy] = centroid(it.cells), g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const base = lam(it.c), dark = lam(new THREE.Color(it.c).lerp(new THREE.Color("#2a2030"), 0.35)), lite = lam(new THREE.Color(it.c).lerp(new THREE.Color("#ffffff"), 0.4));
  const L = (x, y) => V((x + 0.5 - cx) * C, 0, (y + 0.5 - cy) * C);   // a cell's centre in the item's own frame (y = bottom)
  const soft = key === "teddy" ? 0.34 : 0.2;
  it.cells.forEach(([x, y]) => { const p = L(x, y); inner.add(cb(C * 0.96, BLOCK, C * 0.96, base, p.x, 0, p.z, soft)); });
  const T = BLOCK, ink = lam("#2a2a34"), white = lam("#f4f1ea");
  if (key === "camera") { const m = L(6.5, 0.5); inner.add(cb(C * 1.6, 0.08, C * 1.3, dark, m.x, T, m.z + 0.03));
    const lens = mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.16, 8), ink, m.x, T + 0.16, m.z + 0.04); inner.add(lens); inner.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 8), lam("#7ad0ff", { emissive: "#2a6a9a", emissiveIntensity: 0.4 }), m.x, T + 0.25, m.z + 0.04));
    inner.add(cb(0.16, 0.08, 0.1, white, m.x - 0.18, T + 0.04, m.z - 0.17)); inner.add(cyl(0.04, 0.04, 0.06, lam("#ff4d4d"), m.x + 0.2, T + 0.06, m.z - 0.18, 6)); }
  if (key === "boots") { const a = L(0, 2), f = L(1, 4); inner.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 7), dark, a.x, T + 0.05, a.z - 0.02)); inner.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.11, 7), lam("#3a3f52"), a.x, T + 0.06, a.z - 0.02));
    for (let i = 0; i < 3; i++) { const p = L(0, 2.6 + i * 0.45); inner.add(bx(0.2, 0.03, 0.04, white, p.x, T, p.z)); } inner.add(cb(0.26, 0.07, 0.26, dark, f.x, T, f.z, 0.3)); }
  if (key === "book") { const a = L(2.5, 2.25); inner.add(bx(0.42, 0.03, 0.04, white, a.x, T - 0.06, a.z + 0.15)); const r = bx(0.05, 0.02, 0.26, lam("#ff4d6d"), a.x + 0.1, T, a.z + 0.02); inner.add(r);
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), lam("#ffd23f")); s.scale.set(1, 0.4, 1); s.position.set(L(2, 3).x, T + 0.02, L(2, 3).z); inner.add(s); }
  if (key === "umbrella") { for (let i = 0; i < 3; i++) { const p = L(1 + i * 0.75, 0); const r = mesh(new THREE.ConeGeometry(0.13, 0.32, 5), i % 2 ? lite : dark, p.x, T + 0.04, p.z); r.rotation.z = Math.PI / 2; inner.add(r); }
    const tip = mesh(new THREE.ConeGeometry(0.05, 0.16, 5), lam("#d8dee8"), L(3, 0).x + 0.12, T + 0.02, L(3, 0).z); tip.rotation.z = -Math.PI / 2; inner.add(tip);
    const hk = mesh(new THREE.TorusGeometry(0.09, 0.035, 4, 8, Math.PI), lam("#6a4228"), L(0, 0).x - 0.02, T + 0.04, L(0, 0).z); hk.rotation.set(Math.PI / 2, 0, Math.PI / 2); inner.add(hk); }
  if (key === "skates") { for (const [ax, ay] of [[2.5, 4], [3.5, 5]]) { const p = L(ax, ay); inner.add(cb(0.5, 0.1, 0.18, lite, p.x, T, p.z, 0.3));
      for (const dx of [-0.17, -0.06, 0.06, 0.17]) for (const sz of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 6), lam("#ff7ad9"), p.x + dx, T - 0.03, p.z + sz * 0.15); w.rotation.x = Math.PI / 2; inner.add(w); }
      inner.add(cb(0.07, 0.07, 0.07, lam("#ff4d4d"), p.x + 0.27, T - 0.02, p.z)); for (let k = 0; k < 2; k++) inner.add(bx(0.03, 0.02, 0.14, white, p.x - 0.08 + k * 0.1, T + 0.1, p.z)); } }
  if (key === "laptop") { const m = L(6, 4.5); inner.add(cb(C * 2.7, 0.06, C * 1.7, lam("#c8d8e8"), m.x, T, m.z, 0.3));
    const hs = new THREE.Shape(); hs.moveTo(0, -0.06); hs.bezierCurveTo(0.02, 0.0, 0.12, 0.02, 0.1, 0.07); hs.bezierCurveTo(0.08, 0.11, 0.02, 0.1, 0, 0.06); hs.bezierCurveTo(-0.02, 0.1, -0.08, 0.11, -0.1, 0.07); hs.bezierCurveTo(-0.12, 0.02, -0.02, 0, 0, -0.06);
    const hm = mesh(new THREE.ShapeGeometry(hs), lam("#ff6a8a", { side: THREE.DoubleSide }), m.x, T + 0.065, m.z); hm.rotation.x = -Math.PI / 2; hm.scale.setScalar(1.6); hm.userData.noInk = true; inner.add(hm); }
  if (key === "teddy") { const hd = L(5, 2), bd = L(5, 3), skin = lam("#c8925c"), muz = lam("#f6dcc0");
    const head = mesh(new THREE.IcosahedronGeometry(0.21, 1), base, hd.x, T + 0.02, hd.z - 0.02); head.scale.set(1, 0.75, 1); inner.add(head);
    for (const sd of [-1, 1]) { inner.add(mesh(new THREE.IcosahedronGeometry(0.08, 0), skin, hd.x + sd * 0.15, T + 0.08, hd.z - 0.14)); inner.add(mesh(new THREE.IcosahedronGeometry(0.07, 0), skin, L(5 + sd, 3).x + sd * 0.08, T + 0.02, bd.z)); }
    inner.add(mesh(new THREE.IcosahedronGeometry(0.08, 0), muz, hd.x, T + 0.1, hd.z + 0.08)); inner.add(mesh(new THREE.IcosahedronGeometry(0.03, 0), ink, hd.x, T + 0.16, hd.z + 0.11));
    for (const sd of [-1, 1]) inner.add(mesh(new THREE.IcosahedronGeometry(0.028, 0), ink, hd.x + sd * 0.075, T + 0.15, hd.z - 0.0));
    inner.add(mesh(new THREE.IcosahedronGeometry(0.1, 0), muz, bd.x, T, bd.z)); inner.add(mesh(new THREE.TorusGeometry(0.06, 0.02, 4, 8), lam("#ff4d6d"), bd.x, T + 0.03, bd.z - 0.13).rotateX(Math.PI / 2)); }
  inner.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { key, cells: it.cells, cx, cy, base };
  return g;
}

function skyTex() {
  const Wd = 1024, Hd = 512, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#2e86ff"); gr.addColorStop(0.62, "#7cc6ff"); gr.addColorStop(1, "#ffe2c4"); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
  g.fillStyle = "#ffe2c4"; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  let s = 23; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let k = 0; k < 16; k++) { const cx = r() * Wd, cy = Hd * (0.12 + r() * 0.25), w = 50 + r() * 90, h = 12 + r() * 10;
    for (const ox of [0, -Wd, Wd]) { const x = cx + ox; g.fillStyle = "#cfe6fb"; g.fillRect(x - w / 2, cy + h * 0.6, w, h * 0.7); g.fillStyle = "#ffffff"; g.fillRect(x - w / 2, cy, w, h); g.fillRect(x - w * 0.3, cy - h * 0.7, w * 0.5, h); } }
  const t = ctex(c); t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

export function createGateNine() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 2000);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xdcecff, 0x9a7a6a, 0.85), amb = new THREE.AmbientLight(0xfff4ec, 0.62); scene.add(hemi, amb);
  scene.background = skyTex(); scene.fog = new THREE.Fog(0xffd8c0, 34, 150);
  const sunDir = V(0.4, 0.82, 0.55).normalize();
  const world = new THREE.Group(); scene.add(world);

  // ---------------------------------------------------------------- the gate lounge: carpet, window wall, outside
  { const t = pix(32, 32, (g, w, h) => { g.fillStyle = "#2f7f9a"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a7290"; for (let i = 0; i < w; i += 4) g.fillRect(i, 0, 2, h);
      g.fillStyle = "#ffb84a"; g.fillRect(6, 6, 4, 4); g.fillRect(22, 22, 4, 4); g.fillStyle = "#ff6a5a"; g.fillRect(22, 6, 3, 3); g.fillRect(7, 23, 3, 3); g.fillStyle = "#8ad8e8"; g.fillRect(14, 14, 4, 4); g.fillRect(0, 15, 2, 2); g.fillRect(30, 15, 2, 2); }, [40, 30]);
    const f = mesh(new THREE.BoxGeometry(80, 0.2, 60), lam("#ffffff", { map: t }), 0, -0.1, 4, false); f.userData.noInk = true; world.add(f); }
  const WZ = -7;
  { const frame = lam("#e8ecf4"), dk = lam("#3a4466"), sill = lam("#c8ccd8");
    world.add(bx(60, 0.7, 0.5, sill, 0, 0, WZ)); world.add(bx(60, 0.5, 0.7, dk, 0, 7, WZ)); world.add(bx(60, 3, 0.6, lam("#f2ead8"), 0, 7.5, WZ));
    for (let x = -30; x <= 30; x += 3.2) world.add(bx(0.24, 6.4, 0.3, frame, x, 0.6, WZ)); world.add(bx(60, 0.16, 0.3, frame, 0, 3.6, WZ));
    // a faint glass tint on the panes
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(60, 6.4), new THREE.MeshBasicMaterial({ color: "#bfe6ff", transparent: true, opacity: 0.12, depthWrite: false })); gl.position.set(0, 3.8, WZ + 0.05); gl.userData.noInk = true; world.add(gl);
    // the apron outside: grey concrete with yellow guide lines, grass beyond, low hills and a control tower
    const ap = pix(32, 32, (g, w, h) => { g.fillStyle = "#9aa2b2"; g.fillRect(0, 0, w, h); g.fillStyle = "#a6aebe"; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); g.fillStyle = "#8e96a6"; g.fillRect(9, 13, 2, 2); g.fillRect(24, 5, 2, 1); }, [30, 10]);
    const apron = mesh(new THREE.BoxGeometry(120, 0.2, 40), lam("#ffffff", { map: ap }), 0, -0.12, WZ - 20.5, false); apron.userData.noInk = true; world.add(apron);
    for (let x = -50; x < 50; x += 4) world.add(bx(2.2, 0.03, 0.3, lam("#ffd23f"), x, 0, WZ - 9));
    world.add(bx(0.3, 0.03, 16, lam("#ffd23f"), 8, 0, WZ - 16));
    const grass = mesh(new THREE.BoxGeometry(400, 0.2, 200), lam("#6fcf5a"), 0, -0.2, WZ - 140, false); grass.userData.noInk = true; world.add(grass);
    const r = rng(9), hillM = [lam("#5cc04a"), lam("#4fb043"), lam("#78d466")];
    for (let i = 0; i < 18; i++) { const h = ico(6 + r() * 7, hillM[i % 3], -90 + i * 11 + r() * 6, -3, WZ - 70 - r() * 30); h.scale.set(1.6, 0.6, 1); world.add(h); }
    for (let i = 0; i < 26; i++) { const x = -60 + r() * 120, z = WZ - 46 - r() * 16, g = new THREE.Group(); g.position.set(x, 0, z); g.add(cyl(0.25, 0.35, 1.6, lam("#8a5a32"), 0, 0, 0, 5)); g.add(ico(1.3, r() > 0.5 ? hillM[0] : hillM[2], 0, 2.4, 0)); world.add(g); }
    const tw = new THREE.Group(); tw.position.set(-34, 0, WZ - 52); tw.add(cyl(1.0, 1.4, 14, lam("#e8ecf4"), 0, 0, 0, 6)); tw.add(cyl(2.6, 2.0, 2.2, lam("#3a8acc", { emissive: "#1a4a7a", emissiveIntensity: 0.2 }), 0, 14, 0, 8)); tw.add(cyl(2.8, 2.8, 0.5, lam("#e8ecf4"), 0, 16.2, 0, 8)); tw.add(cyl(0.1, 0.1, 2, lam("#ff4d4d"), 0, 16.7, 0, 4)); world.add(tw);
  }
  // the plane at the gate: a chubby low-poly jet (white, a teal belly stripe, a sunny tail), nose toward the jet bridge
  const plane = new THREE.Group(); plane.position.set(2, 0, WZ - 17); world.add(plane);
  { const wht = lam("#f6f6fa"), teal = lam("#2fc4c4"), sunC = lam("#ffc23a"), win = lam("#2a3a5a"), gry = lam("#9aa2b2");
    const fus = mesh(new THREE.CylinderGeometry(2.3, 2.3, 30, 10), wht, 0, 3.6, 0); fus.rotation.z = Math.PI / 2; plane.add(fus);
    const nose = mesh(new THREE.SphereGeometry(2.3, 10, 6, 0, TAU, 0, Math.PI / 2), wht, 15, 3.6, 0); nose.rotation.z = -Math.PI / 2; nose.scale.set(1, 1.4, 1); plane.add(nose);
    const tail = mesh(new THREE.ConeGeometry(2.3, 7, 10), wht, -18.4, 3.9, 0); tail.rotation.z = Math.PI / 2; tail.scale.set(1, 1, 0.9); plane.add(tail);
    const st = mesh(new THREE.CylinderGeometry(2.33, 2.33, 30, 10, 1, true, Math.PI * 0.62, Math.PI * 0.42), teal, 0, 3.6, 0); st.rotation.z = Math.PI / 2; plane.add(st);
    for (let i = 0; i < 12; i++) plane.add(bx(0.5, 0.6, 0.1, win, -11 + i * 2, 4.2, 2.2));
    plane.add(bx(1.4, 0.9, 0.12, win, 14.6, 4.6, 1.3).rotateY(0.5));
    const fin = new THREE.Mesh(new ConvexGeometry([V(-16, 5, 0.25), V(-16, 5, -0.25), V(-21.5, 5, 0.2), V(-21.5, 5, -0.2), V(-21.5, 11.5, 0.15), V(-21.5, 11.5, -0.15), V(-19, 11.5, 0.15), V(-19, 11.5, -0.15)]), sunC); fin.castShadow = true; plane.add(fin);
    plane.add(mesh(new THREE.CircleGeometry(1.2, 8), lam("#ffffff"), -19.6, 8.6, 0.27));
    for (const sd of [-1, 1]) { const wg = new THREE.Mesh(new ConvexGeometry([V(3, 2.3, 0), V(-3, 2.3, 0), V(-6, 2.0, sd * 14), V(-8, 2.0, sd * 14), V(3, 2.6, 0), V(-3, 2.6, 0), V(-6, 2.2, sd * 14), V(-8, 2.2, sd * 14)]), wht); wg.castShadow = true; plane.add(wg);
      const en = mesh(new THREE.CylinderGeometry(0.9, 0.8, 3, 8), gry, 0, 1.6, sd * 5.5); en.rotation.z = Math.PI / 2; plane.add(en);
      const hs = new THREE.Mesh(new ConvexGeometry([V(-17, 4.2, 0), V(-20.5, 4.2, 0), V(-20.8, 4.2, sd * 5), V(-21.8, 4.2, sd * 5), V(-17, 4.5, 0), V(-20.5, 4.5, 0), V(-20.8, 4.4, sd * 5), V(-21.8, 4.4, sd * 5)]), wht); plane.add(hs); }
    for (const x of [12, -1, 1]) { plane.add(cyl(0.12, 0.12, 1.2, gry, x, 0.5, 0, 6)); const w = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 8), lam("#2a2a34"), x, 0.5, 0); w.rotation.x = Math.PI / 2; plane.add(w); }
    // the jet bridge from the window wall out to the front door
    plane.add(bx(3.2, 3.2, 12, lam("#d8dce6"), 10, 2.4, 8.2)); plane.add(bx(3.4, 0.3, 12.2, lam("#3a4466"), 10, 5.6, 8.2)); plane.add(cyl(0.3, 0.3, 2.4, gry, 10, 0, 6, 6));
    // a baggage tug and two carts
    const tug = new THREE.Group(); tug.position.set(-6, 0, 8); tug.add(cb(2, 1, 1.4, lam("#ffd23f"), 0, 0.3, 0)); tug.add(cb(0.9, 0.9, 1.2, lam("#3a4466"), -0.4, 1.3, 0)); plane.add(tug);
    for (let i = 0; i < 2; i++) { plane.add(cb(2.2, 0.3, 1.5, lam("#7a8498"), -9.4 - i * 2.8, 0.4, 8)); plane.add(cb(0.9, 0.7, 0.8, lam(["#ff6a4a", "#3ec5ff"][i]), -9.0 - i * 2.8, 0.7, 7.8)); plane.add(cb(0.7, 0.5, 0.6, lam(["#5cf28a", "#c77dff"][i]), -10.0 - i * 2.8, 0.7, 8.2)); } }

  // ---------------------------------------------------------------- the gate desk, its signs, the door to the jet bridge
  const signs = new THREE.Group(); world.add(signs);
  { const desk = new THREE.Group(); desk.position.set(6.2, 0, -3.6); world.add(desk);
    desk.add(cb(3.2, 1.25, 1.0, lam("#ff8a3a"), 0, 0, 0)); desk.add(cb(3.4, 0.12, 1.2, lam("#f4f1ea"), 0, 1.25, 0)); desk.add(bx(3.0, 0.3, 0.05, lam("#ffd23f"), 0, 0.45, 0.51));
    desk.add(cb(0.6, 0.45, 0.1, lam("#2a2a34"), -0.6, 1.37, -0.2)); desk.add(cb(0.3, 0.3, 0.3, lam("#5cf28a"), 0.8, 1.37, -0.1));
    // the GATE 9 sign on two poles over the desk, the BOARDING screen beside it
    for (const sx of [-1.6, 1.6]) signs.add(cyl(0.07, 0.07, 3.6, lam("#3a4466"), 6.2 + sx, 0, -4.4, 6));
    const s1 = mesh(new THREE.PlaneGeometry(3.6, 1.12), new THREE.MeshBasicMaterial({ map: signTex("GATE 9", "#1e2a5a", "#ffd23f") }), 6.2, 4.0, -4.36, false); s1.userData.noInk = true; signs.add(s1); signs.add(bx(3.8, 1.3, 0.1, lam("#141a36"), 6.2, 3.35, -4.44));
  }
  const door = new THREE.Group(); door.position.set(12, 0, WZ + 0.35); world.add(door);
  { door.add(bx(3.4, 0.5, 0.5, lam("#3a4466"), 0, 3.6, 0)); for (const sx of [-1.6, 1.6]) door.add(bx(0.3, 3.6, 0.5, lam("#3a4466"), sx, 0, 0));
    door.add(bx(2.9, 3.6, 0.1, lam("#20283e"), 0, 0, -0.2)); const pan = bx(1.45, 3.55, 0.12, lam("#c8d2e4"), -0.72, 0, 0.05), pan2 = bx(1.45, 3.55, 0.12, lam("#c8d2e4"), 0.72, 0, 0.05); door.add(pan, pan2); door.userData.p = [pan, pan2];
    door.add(mesh(new THREE.BoxGeometry(0.3, 0.3, 0.05), new THREE.MeshBasicMaterial({ color: "#5cf28a", toneMapped: false }), 1.4, 3.85, 0.28, false)); }
  const setDoor = (k) => { door.userData.p[0].position.x = -0.72 - k * 1.3; door.userData.p[1].position.x = 0.72 + k * 1.3; };

  // the lounge's far side (behind the camera in most shots): a warm wall of shop fronts with awnings and windows, columns
  { const BZ = 13; world.add(bx(80, 7, 0.6, lam("#f2ead8"), 0, 0, BZ + 0.3)); world.add(bx(80, 0.5, 0.8, lam("#3a4466"), 0, 6.5, BZ + 0.2));
    const shopC = ["#ff6a4a", "#2fc4c4", "#ffc23a", "#c77dff", "#5cc84a", "#3e7cf0"];
    for (let i = 0; i < 10; i++) { const x = -27 + i * 6, c = shopC[i % shopC.length]; world.add(bx(5.2, 3.4, 0.2, lam("#9ad8f0", { emissive: "#2a6a8a", emissiveIntensity: 0.15 }), x, 0.4, BZ - 0.05));
      world.add(bx(5.4, 0.4, 0.3, lam("#3a4466"), x, 0, BZ - 0.1)); for (let k = 0; k < 4; k++) world.add(bx(1.35, 0.5, 0.9, lam(k % 2 ? c : "#ffffff"), x - 2.03 + k * 1.35, 4.0, BZ - 0.5));
      world.add(cb(1.2, 1.0, 0.8, lam(c), x - 1.2, 0.4, BZ - 0.6)); world.add(cb(0.9, 1.4, 0.8, lam(shopC[(i + 2) % 6]), x + 1.1, 0.4, BZ - 0.6)); }
    for (let x = -30; x <= 30; x += 6) world.add(bx(0.6, 7, 0.6, lam("#e8ecf4"), x, 0, BZ - 0.4)); }

  // ---------------------------------------------------------------- seats, plants, bins, a trolley, a floor sign
  const seatRow = (x0, n, z, yaw, col = "#3e7cf0") => { const g = new THREE.Group(); g.position.set(x0, 0, z); g.rotation.y = yaw; world.add(g); const m = lam(col), leg = lam("#c8ccd8"), arm = lam("#3a3f52");
    g.add(bx(n * 1.1, 0.08, 0.5, leg, (n - 1) * 0.55, 0.34, 0)); for (const lx of [0, (n - 1) * 1.1]) g.add(bx(0.1, 0.34, 0.5, leg, lx, 0, 0));
    for (let i = 0; i < n; i++) { g.add(cb(0.96, 0.18, 0.9, m, i * 1.1, 0.42, 0.05)); g.add(cb(0.96, 1.0, 0.18, m, i * 1.1, 0.55, -0.42)); }
    for (let i = 0; i <= n; i++) g.add(bx(0.08, 0.32, 0.8, arm, i * 1.1 - 0.55, 0.6, 0.02)); return g; };
  seatRow(-12.6, 6, -4.3, 0); seatRow(-12.6, 6, -1.9, Math.PI, "#3e7cf0"); seatRow(15.4, 4, 2.6, -Math.PI / 2, "#ff8a3a");
  seatRow(-11.8, 5, 7.2, Math.PI, "#3e7cf0"); seatRow(4.2, 5, 8.4, Math.PI, "#ff8a3a");
  const plant = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.add(cyl(0.45, 0.34, 0.75, lam("#e8643c"), 0, 0, 0, 6)); g.add(ico(0.62, lam("#3fbf4a"), 0, 1.25, 0)); g.add(ico(0.42, lam("#5ad35a"), 0.15, 1.8, 0.05)); g.add(ico(0.36, lam("#2f9e3a"), -0.3, 1.55, 0.2)); world.add(g); return g; };
  plant(-4.6, -5.6, 1.2); plant(3.4, -5.8, 1.1); plant(-14.8, 3.6, 1.0); plant(13.6, -4.8, 1.0); plant(-6.4, 5.4, 0.9); plant(5.2, 5.8, 0.95);
  // a bin, a floor sign (an arrow), bags waiting on the seats
  world.add(cyl(0.38, 0.34, 0.95, lam("#3a4466"), -3.2, 0, -5.2, 8)); world.add(cyl(0.4, 0.4, 0.08, lam("#c8ccd8"), -3.2, 0.95, -5.2, 8));
  { const fs = new THREE.Group(); fs.position.set(-5.4, 0, 2.4); fs.rotation.y = 0.5; world.add(fs); const a = new THREE.Mesh(new ConvexGeometry([V(-0.45, 0, 0.3), V(0.45, 0, 0.3), V(-0.45, 1.3, 0.05), V(0.45, 1.3, 0.05), V(-0.45, 0, 0.36), V(0.45, 0, 0.36), V(-0.45, 1.3, 0.1), V(0.45, 1.3, 0.1)]), lam("#ffd23f")); a.castShadow = true; fs.add(a);
    const ar = new THREE.Shape(); ar.moveTo(-0.25, -0.08); ar.lineTo(0.05, -0.08); ar.lineTo(0.05, -0.2); ar.lineTo(0.28, 0); ar.lineTo(0.05, 0.2); ar.lineTo(0.05, 0.08); ar.lineTo(-0.25, 0.08); ar.closePath();
    const am = mesh(new THREE.ShapeGeometry(ar), lam("#141a36"), 0, 0.7, 0.37); am.rotation.x = -0.19; am.userData.noInk = true; fs.add(am); }
  for (const [x, z, c, s] of [[-11.5, -4.1, "#ff5a6e", 0.7], [-8.2, -4.1, "#5cf28a", 0.6], [-10.4, -1.9, "#ffd23f", 0.65], [-9.3, 7.0, "#c77dff", 0.6], [6.4, 8.2, "#3ec5ff", 0.7]]) { world.add(cb(0.8 * s + 0.3, 0.9 * s + 0.2, 0.45, lam(c), x, 0.6, z, 0.25)); world.add(bx(0.3, 0.06, 0.05, lam("#2a2a34"), x, 0.6 + 0.9 * s + 0.2, z)); }
  // the luggage trolley (a low platform with a tall push frame), the pile of belongings rides on it
  const trolley = new THREE.Group(); world.add(trolley);
  { const m = lam("#c8ccd8"), dk = lam("#3a3f52"); trolley.add(cb(1.6, 0.12, 1.2, lam("#7a8498"), 0, 0.22, 0)); for (const [x, z] of [[-0.65, -0.45], [0.65, -0.45], [-0.65, 0.45], [0.65, 0.45]]) { const w = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 8), dk, x, 0.11, z); w.rotation.x = Math.PI / 2; trolley.add(w); }
    for (const sx of [-0.72, 0.72]) trolley.add(cyl(0.04, 0.04, 1.5, m, sx, 0.3, -0.56, 6)); trolley.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), lam("#ff4d4d"), 0, 1.8, -0.56).rotateZ(Math.PI / 2)); }

  // ---------------------------------------------------------------- the suitcase (open, at the origin)
  const suit = new THREE.Group(); world.add(suit);
  const caseM = lam("#8a5c3e"), rimM = lam("#5a3a24"), studM = lam("#c8c0b0"), latchM = lam("#d8cfa8");
  const IW = GW * C, ID = GH * C, R = 0.2, OW = IW + 2 * R, OD = ID + 2 * R, RH = 0.42;
  { suit.add(cb(OW, FLOOR_Y, OD, caseM, 0, 0, 0, 0.3));
    suit.add(cb(OW, RH, R, caseM, 0, 0, -ID / 2 - R / 2, 0.3)); suit.add(cb(OW, RH, R, caseM, 0, 0, ID / 2 + R / 2, 0.3));
    suit.add(cb(R, RH, ID, caseM, -IW / 2 - R / 2, 0, 0, 0.3)); suit.add(cb(R, RH, ID, caseM, IW / 2 + R / 2, 0, 0, 0.3));
    // a darker rim band, corner studs, two latches on the near side, the handle on the far side
    for (const sz of [-1, 1]) suit.add(bx(OW + 0.02, 0.06, R * 0.5, rimM, 0, 0.16, sz * (OD / 2 - R * 0.2)));
    for (const sx of [-1, 1]) suit.add(bx(R * 0.5, 0.06, OD + 0.02, rimM, sx * (OW / 2 - R * 0.2), 0.16, 0));
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) suit.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 8), studM, sx * (OW / 2 - 0.1), RH + 0.02, sz * (OD / 2 - 0.1)));
    for (const sx of [-0.25, 0.25]) suit.add(cb(0.28, 0.16, 0.06, latchM, sx * IW, 0.18, OD / 2 + 0.03, 0.3));
    // the grid on the case floor: open squares, crossed-out squares with an X (line 372)
    const gt = pix(GW * 16, GH * 16, (g) => { g.fillStyle = "#1e1918"; g.fillRect(0, 0, GW * 16, GH * 16);
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const op = OPEN.has(`${x},${y}`), px = x * 16, py = y * 16; g.fillStyle = op ? "#2a2422" : "#443c37"; g.fillRect(px + 1, py + 1, 14, 14);
        g.fillStyle = op ? "#352d2a" : "#4f4640"; g.fillRect(px + 1, py + 1, 14, 2);
        if (!op) { g.fillStyle = "#7a6656"; for (let i = 0; i < 9; i++) { g.fillRect(px + 3 + i, py + 3 + i, 2, 2); g.fillRect(px + 11 - i, py + 3 + i, 2, 2); } } } });
    const gp = mesh(new THREE.PlaneGeometry(IW, ID), lam("#ffffff", { map: gt }), 0, FLOOR_Y + 0.003, 0, false); gp.rotation.x = -Math.PI / 2; gp.userData.noInk = true; suit.add(gp); }
  // a highlight tile over each square (the film colours them)
  const hl = []; const hlGeo = new THREE.PlaneGeometry(C * 0.9, C * 0.9);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const m = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); const p = new THREE.Mesh(hlGeo, m); p.rotation.x = -Math.PI / 2; p.position.copy(cellW(x, y, FLOOR_Y + 0.01)); p.userData.noInk = true; p.renderOrder = 2; suit.add(p); hl.push(p); }
  const setHL = (fn) => { for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const v = fn ? fn(x, y) : null, p = hl[y * GW + x]; if (!v) { p.visible = false; continue; } p.visible = true; p.material.color.set(v[0]); p.material.opacity = v[1]; } };
  // the lid: hinged on the left edge (so it stands up beside the case and never hides the kid behind it), a shell
  // with a quilted lining and an elastic strap
  const lid = new THREE.Group(); lid.position.set(-OW / 2, RH, 0); suit.add(lid);
  { const sh = new THREE.Group(); lid.add(sh); sh.add(cb(OW, 0.24, OD, caseM, OW / 2, 0, 0, 0.3)); sh.add(bx(OW + 0.02, 0.05, OD + 0.02, rimM, OW / 2, 0.0, 0));
    const lt = pix(32, 24, (g, w, h) => { g.fillStyle = "#e8c89a"; g.fillRect(0, 0, w, h); g.fillStyle = "#d8b484"; for (let i = 0; i < w; i += 4) for (let j = (i / 4) % 2 * 2; j < h; j += 4) g.fillRect(i, j, 2, 2); g.fillStyle = "#ff6a8a"; g.fillRect(0, 10, w, 3); g.fillStyle = "#b8946a"; g.fillRect(1, 1, w - 2, 1); g.fillRect(1, h - 2, w - 2, 1); });
    const ln = mesh(new THREE.PlaneGeometry(IW, ID), lam("#ffffff", { map: lt }), OW / 2, -0.005, 0, false); ln.rotation.x = Math.PI / 2; ln.userData.noInk = true; sh.add(ln);
    sh.add(cb(0.3, 0.08, 0.9, rimM, OW - 0.05, 0.24, 0, 0.3)); }
  const setLid = (k) => { lid.rotation.z = k * 1.78; };   // 0 = shut, 1 = open (standing up on the left, leaning out a little)
  setLid(1);

  // in front of the case: a boarding pass and a water bottle (so the carpet in the near frame isn't bare)
  { const bp = pix(32, 16, (g, w, h) => { g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, w, h); g.fillStyle = "#2fc4c4"; g.fillRect(0, 0, w, 4); g.fillStyle = "#3a4466"; for (let i = 0; i < 4; i++) g.fillRect(3 + i * 5, 7, 3, 2); g.fillRect(3, 11, 14, 1); g.fillStyle = "#ffc23a"; g.fillRect(24, 7, 5, 6); g.fillStyle = "#c8c2b4"; g.fillRect(21, 4, 1, 12); });
    const pass = mesh(new THREE.BoxGeometry(0.62, 0.012, 0.3), [lam("#f4f1ea"), lam("#f4f1ea"), lam("#ffffff", { map: bp }), lam("#f4f1ea"), lam("#f4f1ea"), lam("#f4f1ea")], -1.0, 0.007, 1.75); pass.rotation.y = 0.35; world.add(pass);
    const wb = new THREE.Group(); wb.position.set(1.55, 0, 1.55); world.add(wb); wb.add(cyl(0.1, 0.1, 0.42, lam("#7ad0ff", { transparent: true, opacity: 0.85 }), 0, 0, 0, 7)); wb.add(cyl(0.07, 0.07, 0.08, lam("#ff4d6d"), 0, 0.42, 0, 7)); }
  // the belongings
  const items = {}; for (const k of Object.keys(ITEMS)) { items[k] = makeItem(k); scene.add(items[k]); }
  // put an item: at a world point (its centre, bottom), turned by yaw (0 = as it goes in the final pack)
  const place = (k, p, yaw = 0, tilt = null, s = 1) => { const g = items[k]; g.visible = true; g.rotation.order = "YXZ"; g.position.copy(p); g.rotation.set(tilt ? tilt[0] : 0, yaw, tilt ? tilt[1] : 0); g.scale.setScalar(s); return g; };
  // ...or in the suitcase, its centre on a grid point (grid units, corner origin), lifted by h
  const placeGrid = (k, gc, yaw = 0, h = 0) => { const p = gridW(gc, FLOOR_Y + h); suit.updateMatrixWorld(true); suit.localToWorld(p); const g = place(k, p, yaw + suit.rotation.y); g.scale.setScalar(suit.scale.x); return g; };
  const glowItem = (k, col = null, a = 0) => { const m = items[k].userData.base; m.emissive.set(col || "#000000"); m.emissiveIntensity = col ? a : 0; };

  // the closed rolling case (for the run to the gate): the same case stood up on two wheels, its pull handle up
  const roller = new THREE.Group(); world.add(roller);
  { roller.add(cb(OW * 0.62, OD * 0.62, 0.74, caseM, 0, 0.16, 0, 0.3)); roller.add(bx(OW * 0.62 + 0.02, OD * 0.62 * 0.95, 0.06, rimM, 0, 0.18, 0));
    for (const sx of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 8), lam("#2a2a34"), sx * 0.66, 0.12, -0.3); w.rotation.z = Math.PI / 2; roller.add(w); roller.add(cyl(0.04, 0.04, 0.9, lam("#c8ccd8"), sx * 0.28, OD * 0.62 + 0.16, -0.3, 6)); }
    roller.add(cb(0.72, 0.1, 0.12, lam("#2a2a34"), 0, OD * 0.62 + 1.04, -0.3, 0.3));
    for (const [sx, sy] of [[-1, 1], [1, 1], [-1, 0], [1, 0]]) roller.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8), studM, sx * (OW * 0.31 - 0.08), 0.26 + sy * (OD * 0.62 - 0.2), 0.38).rotateX(Math.PI / 2));
    // a heart sticker on the front (the teddy's inside)
    const hs = new THREE.Shape(); hs.moveTo(0, -0.06); hs.bezierCurveTo(0.02, 0.0, 0.12, 0.02, 0.1, 0.07); hs.bezierCurveTo(0.08, 0.11, 0.02, 0.1, 0, 0.06); hs.bezierCurveTo(-0.02, 0.1, -0.08, 0.11, -0.1, 0.07); hs.bezierCurveTo(-0.12, 0.02, -0.02, 0, 0, -0.06);
    const hm = mesh(new THREE.ShapeGeometry(hs), lam("#ff6a8a"), 0.32, 0.9, 0.38, false); hm.scale.setScalar(2.4); hm.userData.noInk = true; roller.add(hm); }
  roller.visible = false;

  // ---------------------------------------------------------------- the cabin (x 200): seats, windows full of clouds
  const CAB = V(200, 0, 0);
  { const cab = new THREE.Group(); cab.position.copy(CAB); world.add(cab);
    const ct = pix(32, 32, (g, w, h) => { g.fillStyle = "#3a4a9a"; g.fillRect(0, 0, w, h); g.fillStyle = "#4658aa"; for (let i = 0; i < w; i += 8) g.fillRect(i, 0, 4, h); g.fillStyle = "#ffd23f"; g.fillRect(14, 14, 3, 3); }, [6, 10]);
    const fl = mesh(new THREE.BoxGeometry(12, 0.2, 20), lam("#ffffff", { map: ct }), 0, -0.1, 0, false); fl.userData.noInk = true; cab.add(fl);
    const wallM = lam("#f2eee6"), binM = lam("#e6e2da");
    cab.add(bx(0.4, 3.0, 20, wallM, -4.4, 0, 0)); const up = mesh(new THREE.BoxGeometry(0.4, 2.6, 20), wallM, -3.9, 4.0, 0); up.rotation.z = -0.5; cab.add(up);
    cab.add(bx(1.6, 0.8, 20, binM, -3.2, 4.0, 0)); cab.add(bx(1.62, 0.06, 20, lam("#c8c2b4"), -3.2, 4.0, 0));
    for (let z = -9; z <= 9; z += 2.2) cab.add(bx(1.4, 0.04, 0.05, lam("#9a968e"), -3.2, 4.1, z));
    cab.add(bx(12, 0.3, 20, wallM, 2, 5.4, 0));
    // the oval windows: a frame and a sky full of clouds
    const wt = pix(48, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3a8cff"); gr.addColorStop(1, "#bfe6ff"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = "#ffffff"; for (const [x, y, ww] of [[4, 40, 30], [20, 46, 26], [0, 52, 48], [26, 16, 18], [30, 12, 10]]) { g.fillRect(x, y, ww, 6); g.fillRect(x + 4, y - 3, ww - 8, 4); } g.fillStyle = "#e2f0ff"; g.fillRect(0, 58, w, 6); });
    const wm = new THREE.MeshBasicMaterial({ map: wt });
    for (let z = -6.6; z <= 6.6; z += 2.2) { const o = new THREE.Mesh(new THREE.CircleGeometry(0.42, 10), wm); o.scale.set(1, 1.4, 1); o.position.set(-4.17, 1.95, z); o.rotation.y = Math.PI / 2; o.userData.noInk = true; cab.add(o);
      const fr = mesh(new THREE.TorusGeometry(0.46, 0.08, 4, 10), lam("#d8d2c6"), -4.15, 1.95, z); fr.scale.set(1, 1.4, 1); fr.rotation.y = Math.PI / 2; cab.add(fr); }
    // three rows of three seats (window, middle, aisle), all facing +z
    const seat = (x, z, col) => { const g = new THREE.Group(); g.position.set(x, 0, z); cab.add(g); const m = lam(col), cov = lam("#f4f1ea");
      g.add(bx(0.12, 0.45, 0.8, lam("#9a968e"), 0, 0, 0)); g.add(cb(1.1, 0.26, 1.0, m, 0, 0.45, 0.05)); g.add(cb(1.1, 1.5, 0.24, m, 0, 0.6, -0.5)); g.add(cb(0.8, 0.34, 0.26, cov, 0, 1.78, -0.47)); g.add(bx(0.1, 0.12, 0.9, lam("#3a3f52"), 0.6, 0.82, -0.05)); return g; };
    for (const z of [-2.4, 0]) for (const x of [-3.2, -2.0, -0.8]) seat(x, z, "#2f5fd0");
    for (const z of [-2.4, 0, 2.4]) for (const x of [1.6, 2.8, 4.0]) seat(x, z, "#2f5fd0");
    // a bulkhead behind the last row (a curtain in the middle), so the cabin is closed in
    cab.add(bx(12, 5.6, 0.3, wallM, 2, 0, -4.6)); cab.add(bx(2.0, 4.2, 0.1, lam("#2f5fd0"), 0.4, 0, -4.4));
    const lamp = mesh(new THREE.BoxGeometry(1.2, 0.06, 0.3), new THREE.MeshBasicMaterial({ color: "#fff6d8", toneMapped: false }), -2.0, 4.4, 0.6, false); lamp.userData.noInk = true; cab.add(lamp); }

  // ---------------------------------------------------------------- confetti cubes (instanced) the film fills
  const confN = 160, confM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.02, 0.05), new THREE.MeshLambertMaterial({ color: "#ffffff" }), confN); confM.frustumCulled = false; confM.count = 0; scene.add(confM);
  const cols = ["#f6b765", "#ffffff", "#ffd23f", "#ff7ad9", "#5fe08a", "#7cc8ff"].map((c) => new THREE.Color(c)); for (let i = 0; i < confN; i++) confM.setColorAt(i, cols[i % 6]);
  const dummy = new THREE.Object3D();
  const confetti = (c0, age, n = confN, spread = 3) => { if (age < 0) { confM.count = 0; return; } const r = rng(5); confM.count = n;
    for (let i = 0; i < n; i++) { const a = r() * TAU, sp = 0.6 + r(), x = c0.x + Math.cos(a) * spread * r() + Math.sin(age * 2 + i) * 0.2, z = c0.z + Math.sin(a) * spread * r(), y = c0.y + 3.2 - age * (0.9 + sp * 0.8) + (r() - 0.5);
      dummy.position.set(x, Math.max(0.02, y), z); dummy.rotation.set(age * 4 + i, age * 3 + i * 0.5, 0); dummy.updateMatrix(); confM.setMatrixAt(i, dummy.matrix); }
    confM.instanceMatrix.needsUpdate = true; };

  function focus(p, rad = 20) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 150); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 0));
  const glowM = (rgb) => new THREE.SpriteMaterial({ map: glowTex(rgb), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.25, radius: 0.5, threshold: 0.95 }, post: {}, sunDir };
  return { ...set, set, sun, hemi, amb, world, focus, signs, door, setDoor, trolley, suit, lid, setLid, setHL, items, place, placeGrid, glowItem, roller, plane, CAB, confetti, glowM, WZ };
}
