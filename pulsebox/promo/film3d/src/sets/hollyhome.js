// HOLLY HOME: the world of "The Last Cookie". Two sets, both made to be cel-shaded (celshade.js) in the clean look.
//  * createHollyRoom(): the family living room on Christmas Eve. A big tree in the corner (green tiers, glass baubles,
//    a spiral of twinkling bulbs, a gold star), wrapped presents under it, a brick fireplace with a crackling fire,
//    stockings and a garland on the mantel, a wreath, fairy lights scalloped along the wall, a big window with snow
//    falling on a snowy street of lit houses, a cozy couch, a coffee table with the family laptop (its screen shows
//    whatever texture the shot gives it), a plate with the last gingerbread cookie (in two halves that can come apart),
//    and a mug of cocoa.
//  * createFoundry(): Arena Rush's Slagworks Foundry in 3D, laid out from the game's own map (arena-rush.html, MAPS[0]):
//    the molten river with its three bridges, the two conveyor belts, the four stamping presses, the wall blocks, the two
//    pillars, the ? pods, the energy cells (teal, and the big gold ones), and makeBuggy(): the game's two free
//    hover-buggies, the pointed Sparrow and the rounded Gecko, on four glowing hover pads, with the boost flame and the
//    Cell Magnet's yellow rings.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvas, ctex, V, clamp, lerp } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const rbox = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), mat, x, y, z);
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const glow = (col) => new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
function cTex(w, h, draw, srgb = true) { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c, srgb); t.userData = { c, g }; return t; }
function dotTex() { return cTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.55, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }); }
function rngF(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

// ====================================================================== the living room
// the gingerbread man, as a flat shape (metres), split down the middle: side -1 the left half, +1 the right half, 0 whole
function gingerShape(side = 0) {
  const s = new THREE.Shape(), u = 0.075;
  // the right half of the outline, from the top of the head round to the crotch; mirrored for the left
  const R = [[0, 1.55], [0.32, 1.48], [0.42, 1.2], [0.3, 0.95], [0.2, 0.9], [0.35, 0.86], [0.78, 0.82], [0.86, 0.66], [0.78, 0.52], [0.38, 0.5], [0.36, 0.2], [0.58, -0.38], [0.6, -0.58], [0.42, -0.66], [0.26, -0.56], [0.08, -0.2], [0, -0.18]].map(([x, y]) => [x * u, y * u]);
  let pts;
  if (side === 0) pts = [...R, ...R.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  else { const jag = []; for (let i = 1; i < 10; i++) { const y = lerp(-0.18, 1.55, i / 10) * u; jag.push([(i % 2 ? 0.01 : -0.006), y]); } pts = [...R, ...jag]; if (side < 0) pts = pts.map(([x, y]) => [-x, y]).reverse(); }
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath(); return s;
}
function makeCookie() {
  const grp = new THREE.Group(), halves = [];
  const mat = std("#c27a3a", 0.8), icing = std("#ffffff", 0.4), btn = [std("#e83a4a", 0.4), std("#3ac85a", 0.4)];
  for (const side of [-1, 1]) {
    const h = new THREE.Group(); grp.add(h); halves.push(h);
    const geo = new THREE.ExtrudeGeometry(gingerShape(side), { depth: 0.018, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 6 });
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; h.add(m);
    const z = 0.026, u = 0.075;
    // icing: an eye, half a smile, a button or two, the zigzag on the cuffs
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), std("#2a1a10", 0.5)); eye.position.set(side * 0.026, 1.28 * u, z); h.add(eye);
    const sm = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0035, 6, 12, Math.PI / 2), icing); sm.position.set(0, 1.12 * u, z); sm.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI; h.add(sm);
    for (const [y, k] of [[0.68, 0], [0.4, 1]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), btn[k]); b.position.set(side * 0.012, y * u, z); h.add(b); }
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0035, 6, 10, Math.PI), icing); cuff.position.set(side * 0.05, 0.66 * u, z); cuff.rotation.z = side > 0 ? -Math.PI / 2 : Math.PI / 2; h.add(cuff);
    const leg = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0035, 6, 10, Math.PI), icing); leg.position.set(side * 0.036, -0.45 * u, z); h.add(leg);
  }
  return { grp, halves };
}
function stockingShape() {
  const s = new THREE.Shape(); s.moveTo(-0.09, 0.2); s.lineTo(0.09, 0.2); s.lineTo(0.09, -0.12); s.quadraticCurveTo(0.09, -0.24, 0.2, -0.24); s.quadraticCurveTo(0.27, -0.24, 0.27, -0.3); s.quadraticCurveTo(0.26, -0.37, 0.12, -0.37); s.lineTo(-0.02, -0.37); s.quadraticCurveTo(-0.09, -0.37, -0.09, -0.28); s.closePath(); return s;
}
function starShape(r1, r2) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? r2 : r1; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; }

function outsideTex() {   // the street outside: night sky, snowy roofs, lit windows, string lights, a snowman
  return cTex(1024, 768, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#1a2a6a"); sky.addColorStop(0.6, "#3a5aa8"); sky.addColorStop(1, "#7aa0d8"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff8d8"; g.beginPath(); g.arc(820, 130, 54, 0, TAU); g.fill(); g.fillStyle = "rgba(255,248,216,.18)"; g.beginPath(); g.arc(820, 130, 100, 0, TAU); g.fill();
    const r = rngF(9); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.5})`; g.fillRect(r() * w, r() * 320, 2, 2); }
    // far hills of snow
    g.fillStyle = "#c8d8f4"; g.beginPath(); g.moveTo(0, 520); for (let x = 0; x <= w; x += 32) g.lineTo(x, 500 - Math.sin(x / 140) * 26 - Math.sin(x / 57) * 8); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    // houses
    const house = (x, y, ww, hh, wall, roof) => {
      g.fillStyle = wall; g.fillRect(x, y - hh, ww, hh); g.fillStyle = roof; g.beginPath(); g.moveTo(x - 16, y - hh); g.lineTo(x + ww / 2, y - hh - ww * 0.42); g.lineTo(x + ww + 16, y - hh); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(x - 18, y - hh + 2); g.lineTo(x + ww / 2, y - hh - ww * 0.42 - 6); g.lineTo(x + ww + 18, y - hh + 2); g.lineTo(x + ww + 10, y - hh + 12); g.lineTo(x + ww / 2, y - hh - ww * 0.42 + 8); g.lineTo(x - 10, y - hh + 12); g.fill();
      for (const k of [0.22, 0.62]) { g.fillStyle = "#ffcc5a"; g.fillRect(x + ww * k, y - hh * 0.72, ww * 0.18, hh * 0.3); g.fillStyle = "rgba(255,210,120,.35)"; g.fillRect(x + ww * k - 6, y - hh * 0.72 - 6, ww * 0.18 + 12, hh * 0.3 + 12); }
      const cols = ["#ff4a5a", "#ffd23f", "#3ad06a", "#3ab0ff"]; for (let i = 0; i < 9; i++) { const px = x - 10 + i * (ww + 20) / 8, py = y - hh + 4 + Math.sin(i / 8 * Math.PI) * 10; g.fillStyle = cols[i % 4]; g.beginPath(); g.arc(px, py, 5, 0, TAU); g.fill(); }
    };
    house(40, 610, 220, 150, "#b85a4a", "#5a2a2a"); house(330, 600, 180, 130, "#4a7ab8", "#2a3a5a"); house(600, 615, 250, 170, "#d8a84a", "#6a3a2a"); house(900, 600, 160, 120, "#6a9a5a", "#2a4a2a");
    // pines with snow
    for (const [x, s] of [[300, 1], [560, 1.2], [880, 0.9], [20, 1.1]]) { g.fillStyle = "#2a5a4a"; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x - 50 * s + k * 10, 600 - k * 50 * s); g.lineTo(x, 520 - k * 50 * s - 30 * s); g.lineTo(x + 50 * s - k * 10, 600 - k * 50 * s); g.fill(); } g.fillStyle = "#eef4ff"; g.beginPath(); g.arc(x, 440 - 30 * s, 8, 0, TAU); g.fill(); }
    // the snowy front yard and a snowman
    g.fillStyle = "#eef4ff"; g.fillRect(0, 600, w, h - 600); g.fillStyle = "#d8e4f8"; for (let x = 0; x < w; x += 80) { g.beginPath(); g.ellipse(x + 40, 640 + (x % 160 ? 10 : 0), 70, 14, 0, 0, TAU); g.fill(); }
    g.fillStyle = "#ffffff"; g.strokeStyle = "#9ab0d8"; g.lineWidth = 3; for (const [y, rr] of [[690, 46], [628, 34], [580, 24]]) { g.beginPath(); g.arc(160, y, rr, 0, TAU); g.fill(); g.stroke(); }
    g.fillStyle = "#ff8a2a"; g.beginPath(); g.moveTo(160, 580); g.lineTo(190, 584); g.lineTo(160, 588); g.fill(); g.fillStyle = "#1a1a2a"; g.fillRect(150, 572, 5, 5); g.fillRect(166, 572, 5, 5); g.fillStyle = "#d8323a"; g.fillRect(134, 598, 52, 10);
  });
}
function wallTex() { return cTex(512, 512, (g, w, h) => { g.fillStyle = "#e8c89a"; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(x, 0, 24, h); g.fillStyle = "rgba(180,120,70,.10)"; g.fillRect(x + 40, 0, 6, h); } }); }
function floorTex() { const t = cTex(512, 512, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = ["#a8683a", "#9a5e34", "#b0703e", "#a26236"][i % 4]; g.fillRect(0, i * 64, 512, 64); g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(0, i * 64, 512, 3); g.fillRect((i * 173) % 512, i * 64, 3, 64); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; }
function rugTex() { return cTex(512, 512, (g) => { g.fillStyle = "#b83a3a"; g.fillRect(0, 0, 512, 512); for (let r = 240; r > 20; r -= 34) { g.strokeStyle = r % 68 ? "#f2d08a" : "#2a7a4a"; g.lineWidth = 12; g.beginPath(); g.ellipse(256, 256, r, r * 0.66, 0, 0, TAU); g.stroke(); } }); }
function brickTex() { const t = cTex(256, 256, (g) => { g.fillStyle = "#e8dcc8"; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { g.fillStyle = ["#b8503a", "#a8462f", "#c45a40"][(r + c + 9) % 3]; g.fillRect(c * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function sweaterTex(col) { return cTex(256, 128, (g) => { g.fillStyle = col; g.fillRect(0, 0, 256, 128); g.fillStyle = "#ffffff"; for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 16, 48); g.lineTo(x + 32, 64); g.lineTo(x + 16, 80); g.fill(); } }); }
function paperTex(base, stripe) { return cTex(256, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.fillStyle = stripe; for (let i = -4; i < 12; i++) { g.save(); g.translate(i * 40, 0); g.rotate(0.5); g.fillRect(0, -40, 14, 400); g.restore(); } for (let i = 0; i < 30; i++) { g.beginPath(); g.arc((i * 71) % 256, (i * 113) % 256, 5, 0, TAU); g.fill(); } }); }

export function createHollyRoom() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#2a1a14");
  const camera = new THREE.PerspectiveCamera(44, 1080 / 1920, 0.05, 80);
  const add = (m) => (scene.add(m), m);
  // ---- the room shell: wood floor, warm striped wallpaper, a white skirting board, a beam ceiling
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(10, 10), std("#ffffff", 0.6, { map: floorTex() }))); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const wallM = std("#ffffff", 0.95, { map: wallTex() });
  // the back wall (z = -3) with a window hole from x -0.3..1.5, y 0.85..2.35
  const WX0 = -0.35, WX1 = 1.45, WY0 = 0.85, WY1 = 2.35, BZ = -3;
  for (const [w, h, x, y] of [[WX0 + 5, 3.2, (-5 + WX0) / 2, 1.6], [5 - WX1, 3.2, (WX1 + 5) / 2, 1.6], [WX1 - WX0, WY0, (WX0 + WX1) / 2, WY0 / 2], [WX1 - WX0, 3.2 - WY1, (WX0 + WX1) / 2, (WY1 + 3.2) / 2]]) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallM)); m.position.set(x, y, BZ); m.receiveShadow = true; }
  const lw = add(new THREE.Mesh(new THREE.PlaneGeometry(10, 3.2), wallM)); lw.rotation.y = Math.PI / 2; lw.position.set(-3.6, 1.6, 2); lw.receiveShadow = true;
  const rw = add(new THREE.Mesh(new THREE.PlaneGeometry(10, 3.2), wallM)); rw.rotation.y = -Math.PI / 2; rw.position.set(3.8, 1.6, 2); rw.receiveShadow = true;
  const ceil = add(new THREE.Mesh(new THREE.PlaneGeometry(10, 10), std("#f4e6d0"))); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.2;
  const trimM = std("#fff6ea", 0.5); add(box(10, 0.14, 0.04, trimM, 0, 0.07, BZ + 0.02)); add(box(10, 0.08, 0.04, trimM, 0, 2.98, BZ + 0.02));
  // ---- the window: a frame, a sill with snow, the street, the snow falling in front of it, a wreath, curtains
  const outside = mesh(new THREE.PlaneGeometry(2.6, 2.0), new THREE.MeshBasicMaterial({ map: outsideTex(), toneMapped: false, fog: false }), (WX0 + WX1) / 2, (WY0 + WY1) / 2 + 0.05, BZ - 0.7, false); outside.material.color.setScalar(0.92); add(outside);
  const frM = std("#ffffff", 0.45);
  for (const [w, h, x, y] of [[WX1 - WX0 + 0.12, 0.08, (WX0 + WX1) / 2, WY1], [WX1 - WX0 + 0.12, 0.08, (WX0 + WX1) / 2, WY0], [0.08, WY1 - WY0, WX0, (WY0 + WY1) / 2], [0.08, WY1 - WY0, WX1, (WY0 + WY1) / 2], [0.05, WY1 - WY0, (WX0 + WX1) / 2, (WY0 + WY1) / 2], [WX1 - WX0, 0.05, (WX0 + WX1) / 2, (WY0 + WY1) / 2]]) add(box(w, h, 0.08, frM, x, y, BZ + 0.02));
  for (const [w, h, x, y, z, d] of [[WX1 - WX0, 0.08, (WX0 + WX1) / 2, WY0 - 0.04, BZ + 0.1, 0.2]]) add(box(w + 0.2, h, d, frM, x, y, z));
  // the window's depth: reveal walls
  for (const sx of [WX0, WX1]) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(0.7, WY1 - WY0), wallM)); m.rotation.y = sx === WX0 ? Math.PI / 2 : -Math.PI / 2; m.position.set(sx, (WY0 + WY1) / 2, BZ - 0.35); }
  { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(WX1 - WX0, 0.7), std("#f4f4f8"))); m.rotation.x = -Math.PI / 2; m.position.set((WX0 + WX1) / 2, WY0, BZ - 0.35); }
  { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(WX1 - WX0, 0.7), wallM)); m.rotation.x = Math.PI / 2; m.position.set((WX0 + WX1) / 2, WY1, BZ - 0.35); }
  const snowSill = add(rbox(WX1 - WX0 - 0.1, 0.06, 0.3, 0.03, std("#ffffff", 0.9), (WX0 + WX1) / 2, WY0 + 0.03, BZ - 0.45));
  const NS = 260, snowGeo = new THREE.BufferGeometry(), snowP = new Float32Array(NS * 3), snowSeed = []; const sr = rngF(77);
  for (let i = 0; i < NS; i++) snowSeed.push([sr(), sr(), sr(), 0.3 + sr() * 0.7]);
  snowGeo.setAttribute("position", new THREE.BufferAttribute(snowP, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ map: dotTex(), size: 0.05, transparent: true, depthWrite: false, color: "#ffffff", toneMapped: false, alphaTest: 0.2 })); snow.frustumCulled = false; snow.userData.noInk = true; add(snow);
  const curtM = std("#b8323a", 0.95);
  for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(s < 0 ? WX0 - 0.28 : WX1 + 0.28, 1.6, BZ + 0.12); add(c); for (let i = 0; i < 4; i++) { const m = mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.6, 10), curtM, (i - 1.5) * 0.11, 0, Math.sin(i * 2) * 0.03); c.add(m); } }
  add(mesh(new THREE.CylinderGeometry(0.025, 0.025, WX1 - WX0 + 1.1, 8), std("#c8a050", 0.4, { metalness: 0.5 }), (WX0 + WX1) / 2, 2.92, BZ + 0.16)).rotation.z = Math.PI / 2;
  const wreath = new THREE.Group(); wreath.position.set((WX0 + WX1) / 2, (WY0 + WY1) / 2 + 0.02, BZ + 0.08); add(wreath);
  wreath.add(mesh(new THREE.TorusGeometry(0.2, 0.06, 10, 28), std("#2f8a4a", 0.8)));
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; wreath.add(mesh(new THREE.SphereGeometry(0.028, 10, 8), std(i % 2 ? "#e8323a" : "#ffd23f", 0.3), Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.05)); }
  for (const s of [-1, 1]) { const b = mesh(new THREE.TorusGeometry(0.06, 0.022, 8, 16), std("#e8323a", 0.5), s * 0.06, -0.2, 0.06); b.scale.set(1, 0.6, 1); wreath.add(b); }
  // ---- fairy lights, scalloped along the top of the back and left walls
  const bulbs = [], bulbCols = ["#ff4a5a", "#ffd23f", "#3ad06a", "#3ab0ff", "#ff8a2a", "#ff6ad8"];
  const bulbGeo = new THREE.SphereGeometry(0.032, 10, 8);
  const addBulb = (p, i, list = bulbs) => { const m = new THREE.Mesh(bulbGeo, glow(bulbCols[i % bulbCols.length])); m.position.copy(p); m.userData.base = new THREE.Color(bulbCols[i % bulbCols.length]); m.userData.ph = i * 1.37; m.userData.noInk = true; scene.add(m); list.push(m); };
  { let i = 0; for (let x = -3.5; x <= 3.7; x += 0.22, i++) { const sag = Math.abs(Math.sin(((x + 3.5) / 1.1) * Math.PI)) * 0.16; addBulb(V(x, 2.86 - sag, BZ + 0.06), i); }
    for (let z = BZ + 0.2; z <= 3; z += 0.22, i++) { const sag = Math.abs(Math.sin(((z - BZ) / 1.1) * Math.PI)) * 0.16; addBulb(V(-3.56, 2.86 - sag, z), i); } }
  // ---- the fireplace (right of the window), the fire, the mantel with a garland, stockings and candles
  const FX = 2.65, fire = new THREE.Group(); fire.position.set(FX, 0, BZ + 0.3); add(fire);
  const brick = std("#ffffff", 0.9, { map: brickTex() }); brick.map.repeat.set(2, 2);
  fire.add(box(1.6, 1.15, 0.5, brick, 0, 0.575, 0)); fire.add(box(0.9, 0.7, 0.05, std("#1a1010"), 0, 0.42, 0.24));
  fire.add(rbox(1.9, 0.1, 0.62, 0.03, std("#6a3a22", 0.6), 0, 1.2, 0.04));
  fire.add(box(1.8, 0.05, 0.4, std("#d8c8b0"), 0, 0.03, 0.42));
  const flames = []; for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.08 + (i % 2) * 0.03, 0.34, 10), glow(i % 2 ? "#ffd23f" : "#ff7a1a")); f.position.set((i - 2) * 0.12, 0.27, 0.2); f.userData.noInk = true; fire.add(f); flames.push(f); }
  for (let i = 0; i < 3; i++) fire.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), std("#5a3a22"), (i - 1) * 0.1, 0.12, 0.2)).rotation.z = Math.PI / 2 + (i - 1) * 0.3;
  const fireLight = new THREE.PointLight("#ff9a4a", 3.5, 5, 1.5); fireLight.position.set(FX, 0.5, BZ + 0.9); add(fireLight);
  const garM = std("#2f8a4a", 0.8); for (let i = 0; i < 26; i++) { const x = -0.95 + i * 0.076, y = 1.24 - Math.abs(Math.sin(i / 25 * Math.PI * 3)) * 0.1; fire.add(mesh(new THREE.SphereGeometry(0.055, 8, 6), garM, x, y, 0.33)); if (i % 3 === 1) fire.add(mesh(new THREE.SphereGeometry(0.025, 8, 6), std(i % 2 ? "#e8323a" : "#ffd23f", 0.3), x, y - 0.04, 0.38)); }
  const stockCols = ["#d8323a", "#2f8a4a", "#d8323a", "#3a6ad8"];
  for (let i = 0; i < 4; i++) { const sg = new THREE.Group(); sg.position.set(-0.6 + i * 0.4, 0.98, 0.37); fire.add(sg); sg.add(mesh(new THREE.ExtrudeGeometry(stockingShape(), { depth: 0.04, bevelEnabled: false }), std(stockCols[i], 0.8))); sg.add(rbox(0.22, 0.08, 0.06, 0.02, std("#ffffff", 0.9), 0, 0.2, 0.02)); }
  for (const x of [-0.8, 0.8]) { fire.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 10), std("#f4f0e6"), x, 1.35, 0.1)); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), glow("#ffd27a")); fl.scale.y = 1.6; fl.position.set(x, 1.48, 0.1); fl.userData.noInk = true; fire.add(fl); }
  // ---- the tree (left corner): four tiers, baubles, a spiral of bulbs, a gold star; presents underneath
  const TX = -2.25, TZ = BZ + 0.85, tree = new THREE.Group(); tree.position.set(TX, 0, TZ); add(tree);
  tree.add(mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.3, 14), std("#c8323a", 0.6), 0, 0.15, 0));
  tree.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.4, 8), std("#6a3a22"), 0, 0.4, 0));
  const tiers = [[0.95, 1.0, 0.45], [0.78, 0.9, 1.0], [0.6, 0.8, 1.5], [0.4, 0.7, 1.95]], needle = std("#2f9a4a", 0.85);
  tiers.forEach(([r, h, y]) => tree.add(mesh(new THREE.ConeGeometry(r, h, 18), needle, 0, y + h / 2, 0)));
  const treeBulbs = [], tr2 = rngF(31), baubleCols = ["#e8323a", "#ffd23f", "#3a8aff", "#ffffff", "#ff6ad8", "#e8323a"];
  for (let i = 0; i < 46; i++) { const k = tr2(), tier = tiers[Math.min(3, Math.floor(k * 4))], yy = tier[2] + tr2() * tier[1] * 0.75, rr = tier[0] * (1 - (yy - tier[2]) / tier[1]) + 0.03, a = tr2() * TAU;
    tree.add(mesh(new THREE.SphereGeometry(0.05 + tr2() * 0.02, 12, 10), std(baubleCols[i % 6], 0.25, { metalness: 0.2 }), Math.cos(a) * rr, yy, Math.sin(a) * rr)); }
  for (let i = 0; i < 70; i++) { const k = i / 70, yy = 0.5 + k * 2.1, tier = tiers.find(([r, h, y]) => yy >= y && yy <= y + h) || tiers[3], rr = Math.max(0.05, tier[0] * (1 - (yy - tier[2]) / tier[1])) + 0.02, a = k * TAU * 5;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), glow(bulbCols[i % 6])); m.position.set(Math.cos(a) * rr, yy, Math.sin(a) * rr); m.userData.base = new THREE.Color(bulbCols[i % 6]); m.userData.ph = i * 0.9; m.userData.noInk = true; tree.add(m); treeBulbs.push(m); }
  const star = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.17, 0.075), { depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 }), std("#ffd23f", 0.3, { emissive: "#ffb020", emissiveIntensity: 0.6, metalness: 0.3 })); star.position.set(0, 2.78, -0.02); tree.add(star);
  const treeLight = new THREE.PointLight("#ffd8a0", 2.2, 4, 1.4); treeLight.position.set(TX + 0.6, 1.4, TZ + 0.8); add(treeLight);
  const presents = new THREE.Group(); add(presents);
  [[-1.75, BZ + 1.55, 0.42, 0.3, 0.36, "#d8323a", "#ffd23f", 0.3], [-2.25, BZ + 1.75, 0.34, 0.26, 0.34, "#3a8aff", "#ffffff", -0.2], [-2.75, BZ + 1.45, 0.5, 0.36, 0.4, "#2f9a4a", "#e8323a", 0.5], [-1.45, BZ + 2.0, 0.3, 0.22, 0.3, "#ffd23f", "#d8323a", -0.4], [-2.6, BZ + 1.95, 0.28, 0.4, 0.28, "#ff6ad8", "#ffffff", 0.1], [-2.0, BZ + 2.25, 0.36, 0.2, 0.32, "#ffffff", "#2f9a4a", 0.7]].forEach(([x, z, w, h, d, c, rc, ry]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; presents.add(g);
    g.add(rbox(w, h, d, 0.02, std("#ffffff", 0.7, { map: paperTex(c, "rgba(255,255,255,.28)") }), 0, h / 2, 0));
    const rm = std(rc, 0.4); g.add(box(w + 0.01, h + 0.01, 0.05, rm, 0, h / 2, 0)); g.add(box(0.05, h + 0.01, d + 0.01, rm, 0, h / 2, 0));
    for (const s of [-1, 1]) { const b = mesh(new THREE.TorusGeometry(0.05, 0.018, 8, 14), rm, s * 0.05, h + 0.03, 0); b.rotation.y = Math.PI / 2; b.rotation.x = s * 0.5; g.add(b); }
  });
  // ---- the couch (facing the camera), the coffee table, the laptop, the plate of cookies, cocoa, a side lamp, a rug
  const rug = add(new THREE.Mesh(new THREE.CircleGeometry(1.7, 48), std("#ffffff", 1, { map: rugTex() }))); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.35, 1, 1); rug.position.set(0.2, 0.004, -0.4); rug.receiveShadow = true;
  const couch = new THREE.Group(); couch.position.set(0.2, 0, -1.55); add(couch); const couchM = std("#2f6a8a", 0.95), cushM = std("#3a7a9a", 0.95);
  couch.add(rbox(2.5, 0.36, 0.95, 0.08, couchM, 0, 0.25, 0)); couch.add(rbox(2.5, 0.72, 0.26, 0.1, couchM, 0, 0.7, -0.36));
  for (const s of [-1, 1]) couch.add(rbox(0.26, 0.58, 0.95, 0.1, couchM, s * 1.25, 0.42, 0));
  for (const s of [-1, 1]) couch.add(rbox(1.1, 0.16, 0.78, 0.06, cushM, s * 0.57, 0.48, 0.06));
  couch.add(rbox(0.42, 0.36, 0.13, 0.06, std("#ffffff", 0.9, { map: sweaterTex("#d8323a") }), -1.0, 0.72, -0.18)).rotation.z = 0.15;
  couch.add(rbox(0.42, 0.36, 0.13, 0.06, std("#ffffff", 0.9, { map: sweaterTex("#2f8a4a") }), 1.0, 0.72, -0.18)).rotation.z = -0.15;
  const table = new THREE.Group(); table.position.set(0.2, 0, -0.45); add(table); const wood = std("#8a5530", 0.55);
  table.add(rbox(1.5, 0.07, 0.62, 0.02, wood, 0, 0.42, 0)); for (const [x, z] of [[-0.65, -0.24], [0.65, -0.24], [-0.65, 0.24], [0.65, 0.24]]) table.add(mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.4, 8), wood, x, 0.2, z));
  // the laptop sits on the table, its screen facing the couch
  const lap = new THREE.Group(); lap.position.set(0, 0.455, 0.05); lap.rotation.y = Math.PI; table.add(lap);
  const alu = std("#c8ccd4", 0.35, { metalness: 0.5 });
  lap.add(rbox(0.5, 0.02, 0.34, 0.008, alu, 0, 0.01, 0));
  const keysT = cTex(512, 340, (g, w, h) => { g.fillStyle = "#2a2c34"; g.fillRect(0, 0, w, h); const kw = 34, kh = 30; for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++) { g.fillStyle = "#14161c"; g.fillRect(14 + c * 37.5, 14 + r * 36, kw, kh); }
    g.fillStyle = "#14161c"; g.fillRect(140, 200, 230, 30); g.fillStyle = "#c8ccd4"; g.fillRect(170, 250, 170, 80); });
  const keys = mesh(new THREE.PlaneGeometry(0.46, 0.3), new THREE.MeshStandardMaterial({ map: keysT, roughness: 0.6 }), 0, 0.021, 0, false); keys.rotation.x = -Math.PI / 2; lap.add(keys);
  const lid = new THREE.Group(); lid.position.set(0, 0.02, -0.17); lid.rotation.x = -0.28; lap.add(lid);
  lid.add(rbox(0.5, 0.33, 0.012, 0.006, alu, 0, 0.165, 0));
  const scrM = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }); const scr = mesh(new THREE.PlaneGeometry(0.46, 0.2588), scrM, 0, 0.172, 0.0065, false); scr.userData.noInk = true; lid.add(scr);
  const lapLogo = mesh(new THREE.CircleGeometry(0.025, 16), std("#ffffff", 0.3), 0, 0.17, -0.007, false); lapLogo.rotation.y = Math.PI; lid.add(lapLogo);
  const lapGlow = new THREE.PointLight("#bcd8ff", 1.2, 2.2, 1.6); lapGlow.position.set(0.2, 0.75, -0.75); add(lapGlow);
  const plate = new THREE.Group(); plate.position.set(0.58, 0.455, 0.08); table.add(plate);
  plate.add(mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.02, 28), std("#ffffff", 0.3), 0, 0.01, 0)); plate.add(mesh(new THREE.TorusGeometry(0.15, 0.008, 6, 28), std("#d8323a", 0.4), 0, 0.02, 0)).rotation.x = Math.PI / 2;
  const cookie = makeCookie(); cookie.grp.position.set(0, 0.04, 0); cookie.grp.rotation.x = -Math.PI / 2; cookie.grp.scale.setScalar(1); plate.add(cookie.grp);
  const crumbs = []; for (let i = 0; i < 6; i++) { const c = mesh(new THREE.SphereGeometry(0.008, 6, 5), std("#c27a3a"), Math.cos(i * 2.1) * 0.1, 0.025, Math.sin(i * 2.1) * 0.08, false); plate.add(c); crumbs.push(c); }
  const mug = new THREE.Group(); mug.position.set(-0.6, 0.455, 0.12); table.add(mug);
  mug.add(mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.11, 16), std("#d8323a", 0.4), 0, 0.055, 0)); mug.add(mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 12), std("#d8323a", 0.4), 0.06, 0.06, 0));
  mug.add(mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.005, 16), std("#6a3a22", 0.4), 0, 0.105, 0, false)); for (let i = 0; i < 3; i++) mug.add(mesh(new THREE.SphereGeometry(0.014, 8, 6), std("#ffffff", 0.6), (i - 1) * 0.018, 0.112, (i % 2) * 0.01, false));
  const lampG = new THREE.Group(); lampG.position.set(1.85, 0, -2.2); add(lampG);
  lampG.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.55, 16), wood, 0, 0.275, 0)); lampG.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.4, 10), std("#d8b068"), 0, 0.75, 0));
  lampG.add(mesh(new THREE.CylinderGeometry(0.15, 0.24, 0.3, 20, 1, true), std("#f6e0b0", 0.9, { side: THREE.DoubleSide, emissive: "#ffc070", emissiveIntensity: 0.55 }), 0, 1.06, 0));
  const lampL = new THREE.PointLight("#ffc888", 3.5, 6, 1.4); lampL.position.set(1.85, 1.1, -2.0); add(lampL);
  // photos on the wall left of the window
  [[-1.2, 1.85, "#8ac6ff"], [-0.85, 2.15, "#ffb07a"], [-1.0, 1.5, "#9ad89a"]].forEach(([x, y, c]) => { add(box(0.26, 0.3, 0.03, std("#4a2a1a"), x, y, BZ + 0.02)); add(mesh(new THREE.PlaneGeometry(0.2, 0.24), std(c, 0.8), x, y, BZ + 0.04, false)); });
  // ---- light: warm and bright, a soft key from the front right with shadows
  add(new THREE.HemisphereLight("#fff0dc", "#6a4030", 1.15));
  const key = new THREE.DirectionalLight("#fff0d8", 1.7); key.position.set(2.5, 4.5, 4.5); key.target.position.set(0, 0.6, -1.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -2, near: 0.5, far: 20 }); add(key); add(key.target);
  add(new THREE.AmbientLight("#ffe8d8", 0.35));
  const sunDir = key.position.clone().sub(key.target.position).normalize();
  const set = { scene, camera, exposure: 1.02, bloom: { strength: 0.5, radius: 0.5, threshold: 0.82 }, post: {}, sunDir };
  return {
    ...set, set, couch, table, lap, lid, scr, scrM, plate, cookie, crumbs, mug, tree, star, presents, fire, wreath, BZ, TX, TZ, FX,
    window: { x: (WX0 + WX1) / 2, y: (WY0 + WY1) / 2, z: BZ },
    // screen: a texture for the laptop; t: film time (twinkle, fire, snow)
    update(t, { screen = null, twinkle = 1 } = {}) {
      if (screen && scrM.map !== screen) { scrM.map = screen; scrM.needsUpdate = true; }
      const tw = (m, f) => { const k = 0.55 + 0.45 * Math.max(0, Math.sin(t * f + m.userData.ph * 2.3)) * twinkle + (1 - twinkle) * 0.45; m.material.color.copy(m.userData.base).multiplyScalar(0.5 + 0.9 * k); };
      bulbs.forEach((m) => tw(m, 2.2)); treeBulbs.forEach((m) => tw(m, 3.1));
      flames.forEach((f, i) => { const k = 0.8 + 0.25 * Math.sin(t * 13 + i * 2) + 0.12 * Math.sin(t * 29 + i); f.scale.set(1, k, 1); f.position.y = 0.2 + 0.17 * k; });
      fireLight.intensity = 3.2 + 0.6 * Math.sin(t * 11) + 0.3 * Math.sin(t * 23);
      star.rotation.y = Math.sin(t * 0.8) * 0.25;
      for (let i = 0; i < NS; i++) { const [a, b, c, sp] = snowSeed[i], y = WY1 + 0.1 - (((b + t * 0.16 * sp) % 1) * (WY1 - WY0 + 0.3)), x = WX0 + 0.05 + a * (WX1 - WX0 - 0.1) + Math.sin(t * 1.3 + i) * 0.03;
        snowP[i * 3] = x; snowP[i * 3 + 1] = y; snowP[i * 3 + 2] = BZ - 0.62 + c * 0.5; }
      snowGeo.attributes.position.needsUpdate = true;
    },
  };
}


// ====================================================================== the arena: Arena Rush's Slagworks Foundry in 3D
// Laid out like the game (public/games/arena-rush.html, MAPS[0]): the world is 1800 x 1100 game units, S metres a unit,
// game x -> X and game y -> Z, centred on (900, 550). The molten river across the middle with its three bridges, the two
// conveyor belts (top one pushes right, bottom one pushes left), the four stamping presses, the wall blocks, the two
// pillars, the ? pods on their seven spots. Buggies are drawn a little bigger than their hit circle so the drivers fit.
export const S = 0.03, AW = 1800, AH = 1100;
export const ax = (x) => (x - 900) * S, az = (y) => (y - 550) * S;
export const ap = (x, y, h = 0) => V(ax(x), h, az(y));
export const FOUNDRY = {
  walls: [[200, 220, 120, 110], [1480, 220, 120, 110], [200, 770, 120, 110], [1480, 770, 120, 110], [640, 60, 60, 120], [1100, 920, 60, 120]],
  pillars: [[900, 330, 42], [900, 770, 42]],
  molten: [[0, 505, 300, 90], [450, 505, 375, 90], [975, 505, 375, 90], [1500, 505, 300, 90]],
  conveyors: [[450, 180, 900, 80, 1], [450, 840, 900, 80, -1]],
  presses: [[560, 380, 78, 4.6, 0], [1240, 720, 78, 4.6, 2.3], [1240, 380, 66, 5.2, 1.1], [560, 720, 66, 5.2, 3.6]],
  crates: [[900, 550], [375, 550], [1425, 550], [900, 120], [900, 980], [120, 120], [1680, 980]],
};
export const PAINT = { teal: ["#18f0d0", "#0a6a7a"], tangerine: ["#ff7a18", "#7a2a06"] };

function plateTex() { const t = cTex(512, 512, (g, w, h) => { g.fillStyle = "#56608a"; g.fillRect(0, 0, w, h);
  for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) { g.fillStyle = (x + y) % 512 ? "#5a6590" : "#525c86"; g.fillRect(x + 4, y + 4, 248, 248); g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(x + 4, y + 4, 248, 10);
    g.fillStyle = "#3e4568"; for (const [a, b] of [[18, 18], [238, 18], [18, 238], [238, 238]]) { g.beginPath(); g.arc(x + a, y + b, 7, 0, TAU); g.fill(); } }
  g.fillStyle = "#3a4062"; g.fillRect(0, 0, w, 4); g.fillRect(0, 254, w, 4); g.fillRect(0, 0, 4, h); g.fillRect(254, 0, 4, h); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(AW * S / 3, AH * S / 3); t.anisotropy = 8; return t; }
function stripeTex(a = "#ffd23f", b = "#1d1b2a") { const t = cTex(256, 64, (g) => { g.fillStyle = b; g.fillRect(0, 0, 256, 64); g.fillStyle = a; for (let x = -64; x < 320; x += 64) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 32, 0); g.lineTo(x + 64, 0); g.lineTo(x + 32, 64); g.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function lavaTex() { const t = cTex(256, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#ff5a10"); gr.addColorStop(0.5, "#ffb020"); gr.addColorStop(1, "#ff5a10"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const r = rngF(5); for (let i = 0; i < 40; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,240,140,.75)" : "rgba(200,40,10,.5)"; g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 30, 4 + r() * 8, 0, 0, TAU); g.fill(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function beltTex() { const t = cTex(256, 128, (g) => { g.fillStyle = "#2a2e44"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#ffd23f"; g.lineWidth = 14; g.lineJoin = "round";
  for (const x of [40, 168]) { g.beginPath(); g.moveTo(x, 24); g.lineTo(x + 40, 64); g.lineTo(x, 104); g.stroke(); } g.fillStyle = "#1a1d2e"; g.fillRect(0, 0, 256, 6); g.fillRect(0, 122, 256, 6); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function ringTex(c1 = "#ff3a4a", c2 = "#ffd23f") { return cTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.fillStyle = "#3a3f60"; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill();
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? c1 : c2; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 126, i / 16 * TAU, (i + 1) / 16 * TAU); g.fill(); }
  g.fillStyle = "#454b70"; g.beginPath(); g.arc(128, 128, 100, 0, TAU); g.fill(); g.strokeStyle = "#2e3352"; g.lineWidth = 6; for (const r of [70, 40]) { g.beginPath(); g.arc(128, 128, r, 0, TAU); g.stroke(); } }); }
function podTex(col) { return cTex(256, 256, (g) => { g.fillStyle = "#1c1838"; g.fillRect(0, 0, 256, 256); g.strokeStyle = col; g.lineWidth = 18; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; g.lineTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); } g.closePath(); g.stroke();
  g.font = "900 150px Nunito, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("?", 128, 138); }); }

// one hover-buggy (the game's two free ones: the Sparrow, a pointed arrow; the Gecko, a rounded slab), K metres a unit
export function makeBuggy(kind, a, b, K = 0.04) {
  const grp = new THREE.Group(), body = new THREE.Group(); grp.add(body);
  const paint = std(a, 0.35, { metalness: 0.1 }), trim = std(b, 0.5), dark = std("#1d1b2a", 0.6), white = std("#f4f6ff", 0.4);
  const shp = new THREE.Shape();
  if (kind === "sparrow") { const P = [27, 0, 10, -9, -12, -14, -21, -8, -21, 8, -12, 14, 10, 9]; for (let i = 0; i < P.length; i += 2) i ? shp.lineTo(P[i] * K, -P[i + 1] * K) : shp.moveTo(P[i] * K, -P[i + 1] * K); shp.closePath(); }
  else { const x = -20 * K, y = -13 * K, w = 42 * K, h = 26 * K, r = 11 * K; shp.moveTo(x + r, y); shp.lineTo(x + w - r, y); shp.quadraticCurveTo(x + w, y, x + w, y + r); shp.lineTo(x + w, y + h - r); shp.quadraticCurveTo(x + w, y + h, x + w - r, y + h); shp.lineTo(x + r, y + h); shp.quadraticCurveTo(x, y + h, x, y + h - r); shp.lineTo(x, y + r); shp.quadraticCurveTo(x, y, x + r, y); }
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 3, curveSegments: 10 }), paint);
  hull.rotation.x = -Math.PI / 2; hull.position.y = 0.32; hull.castShadow = true; body.add(hull);
  const skirt = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.12, bevelSegments: 2, curveSegments: 10 }), trim);
  skirt.rotation.x = -Math.PI / 2; skirt.position.y = 0.24; skirt.castShadow = true; body.add(skirt);
  // a racing stripe, the open cockpit (a dark tub with a padded rim), a nose light, two tail fins
  const cx = (kind === "sparrow" ? 2 : 5) * K - 0.12;
  body.add(rbox(kind === "sparrow" ? 0.7 : 0.6, 0.04, 0.16, 0.02, white, (kind === "sparrow" ? 0.55 : 0.5), 0.71, 0));
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.2, 20), dark); tub.position.set(cx - 0.1, 0.7, 0); tub.scale.set(1.2, 1, 1); body.add(tub);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.06, 8, 24), trim); rim.rotation.x = Math.PI / 2; rim.scale.set(1.2, 1, 1); rim.position.set(cx - 0.1, 0.8, 0); body.add(rim);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), glow("#ffffff")); nose.position.set((kind === "sparrow" ? 25 : 19) * K, 0.48, 0); nose.userData.noInk = true; body.add(nose);
  for (const sd of [-1, 1]) { const f = rbox(0.32, 0.26, 0.06, 0.02, trim, -18 * K, 0.78, sd * (kind === "sparrow" ? 7 : 10) * K); f.rotation.z = 0.35; body.add(f); }
  // hover pads (the game's PADS), each a glowing disc under the hull
  const PADS = { sparrow: [[-14, -12], [-14, 12], [12, -6], [12, 6]], gecko: [[-12, -16], [-12, 16], [12, -16], [12, 16]] }[kind];
  const padM = glow("#7ff8ff"), pads = [];
  for (const [px, py] of PADS) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.08, 16), padM); m.position.set(px * K, 0.17, py * K); m.userData.noInk = true; body.add(m); pads.push(m);
    const rr = mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.1, 16), dark, px * K, 0.22, py * K); body.add(rr); }
  const under = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: a, transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false })); under.rotation.x = -Math.PI / 2; under.scale.set(1.25, 0.8, 1); under.position.y = 0.02; under.userData.noInk = true; grp.add(under);
  // the boost flame out of the back, and the magnet's rings (yellow, pulsing outwards, like the game draws them)
  const flame = new THREE.Group(); flame.position.set(-21 * K - 0.05, 0.45, 0); body.add(flame);
  const fo = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.9, 12), glow("#ff9a2a")); fo.rotation.z = Math.PI / 2; fo.position.x = -0.42; fo.userData.noInk = true; flame.add(fo);
  const fi = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 10), glow("#fff2b0")); fi.rotation.z = Math.PI / 2; fi.position.x = -0.26; fi.userData.noInk = true; flame.add(fi); flame.visible = false;
  const mag = new THREE.Group(); grp.add(mag); mag.visible = false; const magR = [];
  for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 48), new THREE.MeshBasicMaterial({ color: "#ffe14a", transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; r.position.y = 0.06; r.userData.noInk = true; mag.add(r); magR.push(r); }
  const seat = V(cx - 0.12, 0.6, 0);
  grp.userData = { body, flame, mag, under, pads, kind,
    // x, y game units, ang the game's heading (0 = +x, y down), tilt the game's steer lean, t for the hover bob
    pose(x, y, ang, { tilt = 0, t = 0, boost = 0, magnet = 0, magRad = 100 } = {}) {
      grp.position.set(ax(x), 0, az(y)); grp.rotation.y = -ang; body.rotation.x = tilt * 0.18; body.position.y = 0.06 * Math.sin(t * 5.3 + x * 0.01);
      flame.visible = boost > 0; if (boost > 0) { const f = boost * (0.85 + 0.3 * Math.abs(Math.sin(t * 37))); flame.scale.set(f, 1, 1); }
      mag.visible = magnet > 0; if (magnet > 0) magR.forEach((r, i) => { const k = (t * 0.75 + i / 3) % 1, rad = lerp(0.9, (magRad + 20) * S * 1.4, k); r.scale.setScalar(rad); r.material.opacity = magnet * 0.85 * (1 - k); });
    },
    seatWorld: () => grp.localToWorld(seat.clone()), fwd: () => V(Math.cos(-grp.rotation.y), 0, Math.sin(-grp.rotation.y)) };
  return grp;
}

export function createFoundry() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#241a3a"); scene.fog = new THREE.Fog("#241a3a", 40, 90);
  const camera = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.1, 200);
  const add = (m) => (scene.add(m), m);
  const W0 = AW * S, H0 = AH * S;
  // the floor: riveted blue-grey plates; a darker apron outside the arena wall
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(W0, H0), std("#ffffff", 0.75, { map: plateTex() }))); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const apron = add(new THREE.Mesh(new THREE.PlaneGeometry(W0 + 60, H0 + 60), std("#2e2846", 0.9))); apron.rotation.x = -Math.PI / 2; apron.position.y = -0.02; apron.receiveShadow = true;
  // the outer wall: dark steel, a hazard stripe along the top, a glowing orange strip (the map's colour) on the inside face
  const wallM = std("#3a3456", 0.6), hz = stripeTex(); const hzM = std("#ffffff", 0.5, { map: hz });
  const outer = (w, d, x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; add(g); g.add(box(w, 1.3, d, wallM, 0, 0.65, 0)); const s = box(w, 0.14, d + 0.02, std("#ffffff", 0.5, { map: stripeTex() }), 0, 1.36, 0); s.material.map.repeat.set(w / 1.2, 1); g.add(s);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.04), glow("#ff8a2a")); strip.position.set(0, 0.95, d / 2 + 0.02); strip.userData.noInk = true; g.add(strip); };
  outer(W0 + 1.6, 0.8, 0, -H0 / 2 - 0.4, 0); outer(W0 + 1.6, 0.8, 0, H0 / 2 + 0.4, Math.PI); outer(H0, 0.8, -W0 / 2 - 0.4, 0, Math.PI / 2); outer(H0, 0.8, W0 / 2 + 0.4, 0, -Math.PI / 2);
  // wall blocks: steel crates with a hazard band
  for (const [x, y, w, h] of FOUNDRY.walls) { const m = add(rbox(w * S, 1.1, h * S, 0.06, std("#4a4470", 0.55), ax(x + w / 2), 0.55, az(y + h / 2))); const band = add(box(w * S + 0.02, 0.18, h * S + 0.02, std("#ffffff", 0.5, { map: stripeTex() }), ax(x + w / 2), 0.92, az(y + h / 2))); band.material.map.repeat.set(2, 1); }
  // pillars: round columns with two glowing rings
  for (const [x, y, r] of FOUNDRY.pillars) { const g = new THREE.Group(); g.position.set(ax(x), 0, az(y)); add(g); g.add(mesh(new THREE.CylinderGeometry(r * S, r * S * 1.08, 3.2, 28), std("#5a5482", 0.5), 0, 1.6, 0));
    for (const yy of [0.6, 2.4]) { const rg = new THREE.Mesh(new THREE.TorusGeometry(r * S + 0.02, 0.06, 8, 32), glow("#ffd23f")); rg.rotation.x = Math.PI / 2; rg.position.y = yy; rg.userData.noInk = true; g.add(rg); }
    g.add(mesh(new THREE.CylinderGeometry(r * S * 1.25, r * S * 1.25, 0.25, 28), std("#2e2a48", 0.6), 0, 3.25, 0)); }
  // the molten river: a sunken channel of glowing metal with a striped kerb either side
  const lava = lavaTex(), lavaM = new THREE.MeshBasicMaterial({ map: lava, toneMapped: false, color: "#ffffff" });
  for (const [x, y, w, h] of FOUNDRY.molten) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), lavaM)); m.rotation.x = -Math.PI / 2; m.position.set(ax(x + w / 2), 0.015, az(y + h / 2)); m.userData.noInk = true; lava.repeat.set(1, 0.6);
    for (const yy of [y, y + h]) { const k = add(box(w * S, 0.12, 0.14, std("#ffffff", 0.5, { map: stripeTex() }), ax(x + w / 2), 0.06, az(yy))); k.material.map.repeat.set(w * S / 1.2, 1); } }
  const lavaLight = []; for (const x of [150, 640, 1160, 1650]) { const l = new THREE.PointLight("#ff8a2a", 6, 10, 1.6); l.position.set(ax(x), 0.8, 0); add(l); lavaLight.push(l); }
  // conveyors: scrolling chevrons between two rails
  const belts = [];
  for (const [x, y, w, h, dx] of FOUNDRY.conveyors) { const t = beltTex(); t.repeat.set(w * S / 2.4, 1); const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), std("#ffffff", 0.6, { map: t }))); m.rotation.x = -Math.PI / 2; if (dx < 0) m.rotation.z = Math.PI; m.position.set(ax(x + w / 2), 0.012, az(y + h / 2)); m.receiveShadow = true; belts.push(t);
    for (const yy of [y, y + h]) add(rbox(w * S, 0.1, 0.12, 0.03, std("#7a7aa0", 0.4, { metalness: 0.3 }), ax(x + w / 2), 0.05, az(yy))); }
  // the presses: a striped warning plate, two posts and a beam, and the heavy stamping head
  const presses = [];
  for (const [x, y, r] of FOUNDRY.presses) { const g = new THREE.Group(); g.position.set(ax(x), 0, az(y)); add(g); const R = r * S;
    const plate = new THREE.Mesh(new THREE.CircleGeometry(R, 40), std("#ffffff", 0.6, { map: ringTex() })); plate.rotation.x = -Math.PI / 2; plate.position.y = 0.01; plate.receiveShadow = true; g.add(plate);
    for (const sd of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.3, 4.2, 0.3), std("#4a4470", 0.5), sd * (R + 0.3), 2.1, 0)); g.add(rbox(2 * R + 1.0, 0.4, 0.5, 0.05, std("#4a4470", 0.5), 0, 4.3, 0));
    const head = new THREE.Group(); g.add(head); head.add(mesh(new THREE.CylinderGeometry(R * 0.92, R * 0.92, 0.5, 32), std("#6a6494", 0.45, { metalness: 0.3 }), 0, 0.25, 0)); head.add(mesh(new THREE.CylinderGeometry(R * 0.94, R * 0.94, 0.12, 32), std("#ffffff", 0.5, { map: stripeTex("#ff3a4a", "#ffd23f") }), 0, 0.55, 0)); head.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 3, 10), std("#8a88aa", 0.4), 0, 2.0, 0));
    head.position.y = 2.6; presses.push({ g, head, period: 5, phase: 0, p: [x, y, r] }); }
  FOUNDRY.presses.forEach((p, i) => { presses[i].period = p[3]; presses[i].phase = p[4]; });
  // ? pods: hexagonal tokens floating over their spots, spinning slowly
  const podCols = ["#a77bff", "#ffe14a", "#3dff9a"], pods = FOUNDRY.crates.map(([x, y], i) => { const g = new THREE.Group(); g.position.set(ax(x), 0.75, az(y)); add(g);
    const tex = podTex(podCols[i % 3]), m = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.18, 6), [std("#2a2450", 0.4), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })]);
    m.rotation.x = Math.PI / 2; m.rotation.y = Math.PI / 6; m.castShadow = true; g.add(m); const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 6), new THREE.MeshBasicMaterial({ color: podCols[i % 3], toneMapped: false, transparent: true, opacity: 0.8, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = -0.73; ring.userData.noInk = true; g.add(ring); return g; });
  // energy cells: a pool of teal hex crystals (and gold ones); each frame the shot says where they are
  const crystal = new THREE.LatheGeometry([V(0, -0.3, 0), V(0.17, -0.1, 0), V(0.17, 0.1, 0), V(0, 0.3, 0)].map((v) => new THREE.Vector2(v.x, v.y)), 6);
  const cellM = std("#5ff8e4", 0.25, { emissive: "#10c0a8", emissiveIntensity: 0.75, flatShading: true }), goldM = std("#ffe06a", 0.25, { emissive: "#ffa800", emissiveIntensity: 0.7, flatShading: true }), cellEdge = std("#0a6a7a", 0.4), goldEdge = std("#b8860b", 0.4);
  const cells = []; for (let i = 0; i < 60; i++) { const g = new THREE.Group(); const m = new THREE.Mesh(crystal, cellM), mg = new THREE.Mesh(crystal, goldM); g.add(m); g.add(mg); const halo = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshBasicMaterial({ color: "#18f0d0", transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = -0.55; halo.userData.noInk = true; g.add(halo); g.visible = false; add(g); cells.push({ g, m, mg, halo }); }
  // particles: sparks and cell bursts (points with their own colour and size)
  const NP = 2400, pgeo = new THREE.BufferGeometry(), pp = new Float32Array(NP * 3), pc = new Float32Array(NP * 3); pgeo.setAttribute("position", new THREE.BufferAttribute(pp, 3)); pgeo.setAttribute("color", new THREE.BufferAttribute(pc, 3));
  const parts = new THREE.Points(pgeo, new THREE.PointsMaterial({ size: 0.16, map: dotTex(), vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, alphaTest: 0.05, blending: THREE.AdditiveBlending })); parts.frustumCulled = false; parts.userData.noInk = true; add(parts);
  let np = 0; const sparks = { clear() { np = 0; }, add(p, c, k = 1) { if (np >= NP) return; pp.set([p.x, p.y, p.z], np * 3); pc.set([c.r * k, c.g * k, c.b * k], np * 3); np++; }, done() { pgeo.setDrawRange(0, np); pgeo.attributes.position.needsUpdate = true; pgeo.attributes.color.needsUpdate = true; } };
  // machinery round the outside (tanks, pipes, chimneys) so the edges of a wide shot are not empty
  const r = rngF(12);
  for (let i = 0; i < 26; i++) { const side = i % 4, k = r(); let x, z; if (side === 0) { x = lerp(-W0 / 2, W0 / 2, k); z = -H0 / 2 - 3 - r() * 4; } else if (side === 1) { x = lerp(-W0 / 2, W0 / 2, k); z = H0 / 2 + 3 + r() * 4; } else { x = (side === 2 ? -1 : 1) * (W0 / 2 + 3 + r() * 4); z = lerp(-H0 / 2, H0 / 2, k); }
    const h = 2 + r() * 5, rr = 0.8 + r() * 1.4; add(mesh(new THREE.CylinderGeometry(rr, rr, h, 18), std(["#4a4470", "#5a4a7a", "#3e5a7a"][i % 3], 0.5), x, h / 2, z)); add(mesh(new THREE.CylinderGeometry(rr * 1.05, rr * 1.05, 0.2, 18), std("#ffd23f", 0.5), x, h * 0.7, z)); }
  // light: a bright, even key from high front-right with shadows, a cool fill, warm bounce from the river
  add(new THREE.HemisphereLight("#e8ecff", "#5a4060", 1.25));
  const key = new THREE.DirectionalLight("#fff4e8", 2.0); key.position.set(12, 30, 18); key.target.position.set(0, 0, 0); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -30, right: 30, top: 20, bottom: -20, near: 1, far: 80 }); add(key); add(key.target);
  add(new THREE.AmbientLight("#ffffff", 0.3));
  const sunDir = key.position.clone().sub(key.target.position).normalize();
  const set = { scene, camera, exposure: 1.0, bloom: { strength: 0.55, radius: 0.45, threshold: 0.8 }, post: {}, sunDir };
  return { ...set, set, pods, cells, sparks, presses, belts, lavaLight,
    // t: arena time in seconds (belts, lava, presses, pods); cellList: [{ x, y, gold, h, s }] in game units
    update(t, { cellList = [], hot = 0 } = {}) {
      lava.offset.set(t * 0.05, t * 0.08); belts.forEach((b) => (b.offset.x = -t * 125 / (2.4 / S)));
      lavaLight.forEach((l, i) => (l.intensity = 5.5 + Math.sin(t * 3 + i) * 0.8));
      presses.forEach((p) => { const P = p.period, ph = ((t + p.phase) % P + P) % P; p.head.position.y = ph < 0.25 ? lerp(0.05, 2.6, ph / 0.25) : ph > P - 1.2 ? lerp(2.6, 3.0, (ph - (P - 1.2)) / 1.2) : 2.6; if (ph > P - 0.12) p.head.position.y = lerp(3.0, 0.05, (ph - (P - 0.12)) / 0.12); });
      pods.forEach((g, i) => { g.rotation.y = t * 1.4 + i; g.children[0].position.y = 0.08 * Math.sin(t * 2.5 + i); });
      cells.forEach((c, i) => { const d = cellList[i]; c.g.visible = !!d && d.s !== 0; if (!c.g.visible) return; const s = (d.s ?? 1) * (d.gold ? 2.1 : 1.6); c.g.position.set(ax(d.x), (d.h ?? 0.55) * (d.gold ? 1.9 : 1.5) + 0.08 * Math.sin(t * 4 + i), az(d.y)); c.g.scale.setScalar(s); c.halo.position.y = (0.03 - c.g.position.y) / s; c.m.rotation.y = t * 2 + i;
        c.mg.rotation.y = c.m.rotation.y; c.m.visible = !d.gold; c.mg.visible = !!d.gold; c.halo.material.color.set(d.gold ? "#ffd23f" : "#18f0d0"); c.halo.material.opacity = (0.3 + 0.1 * Math.sin(t * 5 + i)) * (1 + hot); });
    },
  };
}
