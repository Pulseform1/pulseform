// SUPERSTORE: the low-poly world of FULL CART (films/aisle-nine). Cart Rush: Security Showdown's fictional two-floor
// superstore (public/games/cart-rush.html line 55: the department list `ph`, the fixtures `Od`/`zd`, the item names,
// the two moving ramps `ir`, the atrium hole on floor 2, the columns, the six checkouts at z 33 and the service desk,
// the entry planters and the floor-2 banners) rebuilt as a bright early-2000s console level: flat-shaded facets
// (MeshLambert, flatShading), small texel-sharp textures (NearestFilter), a warm coloured haze.
// The layout is built in the game's own units inside a group scaled by K, so the film can place people with
// at(x, z, floor). The front (z +40) is left open like a dollhouse, so a camera outside can look into both floors.
// Shared pieces the film drives each frame: the ramps' treads (they scroll), the items (hide one once it's in a cart),
// the department signs (hide one that would sit under the HUD), the roof (hide it for a look from above).
import * as THREE from "three";
import { canvas, ctex, V, rng } from "./kit.js";
import { paintedSky } from "./celshade.js";

export const K = 1.35, FH = 8;
export const at = (x, z, fl = 0, y = 0) => V(x * K, fl * FH * K + y, z * K);
// the height of a ramp's tread at game z (z 14 on floor 1 up to z -14 on floor 2), in world units
export const rampY = (z) => Math.max(0, Math.min(FH, (14 - z) * FH / 28)) * K;
export const RAMPS = { L: -4, R: 4 };

const TAU = Math.PI * 2, INK = "#1d1b1f";
const lam = (color, x = {}) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...x });
const hex = (n) => "#" + n.toString(16).padStart(6, "0");
const boost = (c, s = 1.25, l = 1.0) => { const k = new THREE.Color(c), h = {}; k.getHSL(h); k.setHSL(h.h, Math.min(1, h.s * s), Math.min(0.92, h.l * l)); return k; };
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };

// the game's departments (line 55 `ph`) and their fixtures (`Od`, offsets `zd`) and items (two per fixture)
export const DEPTS = [
  { id: "grocery", name: "Fresh Market", floor: 0, x: -30, z: -22, w: 28, d: 24, color: 8366203 },
  { id: "cleaning", name: "Clean & Care", floor: 0, x: -30, z: 14, w: 28, d: 24, color: 7516867 },
  { id: "toys", name: "Wonder Toys", floor: 0, x: 30, z: -22, w: 28, d: 24, color: 14457527 },
  { id: "electronics", name: "Signal Electronics", floor: 0, x: 30, z: 14, w: 28, d: 24, color: 7904190 },
  { id: "seasonal", name: "Seasonal Finds", floor: 0, x: 0, z: -28, w: 24, d: 12, color: 13281896 },
  { id: "furniture", name: "Living Studio", floor: 1, x: -30, z: -22, w: 28, d: 24, color: 12097143 },
  { id: "clothing", name: "Thread & Form", floor: 1, x: 30, z: -22, w: 28, d: 24, color: 12883111 },
  { id: "homegoods", name: "Everyday Home", floor: 1, x: -30, z: 14, w: 28, d: 24, color: 9089706 },
  { id: "kitchen", name: "Kitchen Works", floor: 1, x: 30, z: 14, w: 28, d: 24, color: 11908e3 },
  { id: "sporting", name: "Outdoor & Sport", floor: 1, x: 0, z: -28, w: 24, d: 12, color: 8823202 },
];
const OD = { grocery: ["shelf", "produce", "shelf", "freezer", "shelf", "produce"], cleaning: ["shelf", "pallet", "shelf", "display", "shelf", "pallet"], toys: ["round-display", "shelf", "display", "shelf", "round-display", "shelf"], electronics: ["counter", "tv-wall", "counter", "counter", "display", "counter"], seasonal: ["display", "round-display", "display", "pallet", "display", "round-display"], furniture: ["sofa", "bed", "armchair", "desk", "bookshelf", "dining-table"], clothing: ["rack", "shoe-rack", "rack", "round-display", "rack", "mannequin"], homegoods: ["display", "shelf", "counter", "shelf", "display", "counter"], kitchen: ["island", "shelf", "island", "counter", "island", "shelf"], sporting: ["rack", "display", "shelf", "display", "rack", "shelf"] };
const ZD = { grocery: [[-10, -7], [0, -7], [10, -7], [-10, 5], [0, 5], [10, 5]], cleaning: [[-10, -7], [0, -5], [10, -8], [-9, 5], [1, 7], [10, 4]], toys: [[-10, -8], [0, -5], [10, -8], [-9, 5], [1, 7], [10, 3]], electronics: [[-10, -7], [0, -8], [10, -6], [-10, 5], [0, 3], [10, 6]], furniture: [[-10, -7], [0, -7], [10, -5], [-10, 5], [0, 7], [10, 5]], clothing: [[-10, -8], [0, -6], [10, -8], [-10, 6], [0, 4], [10, 7]], homegoods: [[-10, -7], [-1, -5], [10, -8], [-10, 4], [0, 7], [10, 5]], kitchen: [[-10, -7], [0, -8], [10, -5], [-9, 6], [1, 5], [10, 7]] };
const ITEMS = {
  grocery: [["Red Apples", "fruit"], ["Golden Bananas", "fruit"], ["Oat Cereal", "box"], ["Pasta Shells", "box"], ["Tomato Soup", "can"], ["Peach Slices", "can"], ["Sparkling Lemon", "bottle"], ["Olive Oil", "bottle"], ["Garden Pears", "fruit"], ["Market Oranges", "fruit"], ["Dark Coffee", "box"], ["Wildflower Honey", "jar"]],
  toys: [["Rocket Plush", "plush"], ["Sleepy Bear", "plush"], ["Rainbow Ball", "ball"], ["Tiny Football", "ball"], ["Block Castle", "box"], ["Puzzle Planet", "box"], ["Yellow Duck", "duck"], ["Wind-up Robot", "robot"], ["Plush Fox", "plush"], ["Mini Racer", "toy-car"], ["Moon Marbles", "jar"], ["Adventure Kite", "kite"]],
  electronics: [["Studio Headphones", "headphones"], ["Pocket Speaker", "speaker"], ["Night Radio", "radio"], ["Compact Camera", "camera"], ["Smart Display", "tv"], ["Game Controller", "controller"], ["USB Battery", "battery"], ["Wireless Mouse", "mouse"], ["Retro Handset", "phone"], ["Mini Projector", "box"], ["Desk Microphone", "microphone"], ["Travel Headphones", "headphones"]],
  clothing: [["Coral Shirt", "shirt"], ["Denim Shirt", "shirt"], ["Classic Sneakers", "shoe"], ["Trail Sneakers", "shoe"], ["Sun Hat", "hat"], ["Winter Scarf", "scarf"], ["Mint Hoodie", "shirt"], ["Striped Top", "shirt"], ["Canvas Shoes", "shoe"], ["Plum Beanie", "hat"], ["Linen Tote", "bag"], ["Leather Belt", "belt"]],
};
const CO = [14652270, 8432785, 14927232, 9088977, 13011893, 11977651, 13675664, 8754609].map(hex);
const fixtureSize = (a) => ({ w: a === "bed" ? 4.7 : a === "sofa" ? 5 : a === "armchair" ? 2.6 : a === "mannequin" ? 2.5 : a === "round-display" || a === "pallet" ? 3.3 : 4.3,
  d: a === "bed" ? 3.5 : a === "sofa" ? 2.5 : a === "dining-table" ? 3 : a === "armchair" ? 2.4 : a === "round-display" ? 2.8 : a === "island" ? 2.1 : a === "mannequin" ? 2 : a === "rack" ? 1.25 : a === "shelf" || a === "bookshelf" || a === "tv-wall" ? 1.2 : 1.8,
  h: a === "shelf" || a === "bookshelf" || a === "rack" || a === "tv-wall" ? 2.2 : a === "bed" ? 0.75 : a === "sofa" ? 0.95 : a === "mannequin" ? 1.7 : 1.05 });

// ------------------------------------------------------------------ the low-poly products (also used in the carts)
const PAL = ["#ff5a4e", "#ffc93a", "#3ec5ff", "#5ad35a", "#ff8fd0", "#a86ae8", "#ff9a3a", "#ffffff"];
export function itemMesh(type, color = "#ff5a4e") {
  const g = new THREE.Group(), m = lam(color), dk = lam(new THREE.Color(color).lerp(new THREE.Color(INK), 0.45)), wh = lam("#ffffff"), ink = lam("#2a2a34");
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const o = mesh(geo, mat, x, y, z); g.add(o); return o; };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (r0, r1, h, s = 6) => new THREE.CylinderGeometry(r0, r1, h, s), I = (r) => new THREE.IcosahedronGeometry(r, 0);
  switch (type) {
    case "fruit": for (const [x, z, y] of [[-0.12, 0, 0.12], [0.12, 0.02, 0.12], [0, -0.1, 0.12], [0, 0.04, 0.3]]) { add(I(0.14), m, x, y, z); add(B(0.03, 0.08, 0.03), lam("#6a4228"), x, y + 0.15, z); } break;
    case "box": add(B(0.36, 0.5, 0.14), m, 0, 0.25); add(B(0.3, 0.14, 0.15), wh, 0, 0.3); break;
    case "can": add(C(0.12, 0.12, 0.3, 7), m, 0, 0.15); add(C(0.125, 0.125, 0.12, 7), wh, 0, 0.16); break;
    case "bottle": add(C(0.1, 0.12, 0.36, 6), m, 0, 0.18); add(C(0.05, 0.09, 0.14, 6), m, 0, 0.42); add(C(0.05, 0.05, 0.06, 6), wh, 0, 0.52); break;
    case "jar": add(C(0.14, 0.14, 0.26, 7), m, 0, 0.13); add(C(0.15, 0.15, 0.06, 7), dk, 0, 0.29); break;
    case "plush": { add(I(0.2), m, 0, 0.18); add(I(0.16), m, 0, 0.44); for (const sx of [-1, 1]) add(I(0.07), m, sx * 0.11, 0.58); add(B(0.04, 0.04, 0.02), ink, -0.05, 0.47, 0.15); add(B(0.04, 0.04, 0.02), ink, 0.05, 0.47, 0.15); break; }
    case "rocket": { add(C(0.12, 0.15, 0.5, 6), m, 0, 0.3); add(new THREE.ConeGeometry(0.12, 0.22, 6), wh, 0, 0.66); for (let i = 0; i < 3; i++) { const f = add(B(0.03, 0.16, 0.14), dk, Math.sin(i * TAU / 3) * 0.14, 0.12, Math.cos(i * TAU / 3) * 0.14); f.rotation.y = i * TAU / 3; } add(C(0.06, 0.06, 0.02, 6), lam("#3ec5ff"), 0, 0.4, 0.12).rotation.x = Math.PI / 2; break; }
    case "ball": add(new THREE.IcosahedronGeometry(0.2, 1), m, 0, 0.2); add(C(0.205, 0.205, 0.06, 8), wh, 0, 0.2); break;
    case "duck": add(I(0.2), lam("#ffd23f"), 0, 0.17); add(I(0.13), lam("#ffd23f"), 0.12, 0.4); add(B(0.12, 0.05, 0.1), lam("#ff8a3a"), 0.26, 0.38); add(B(0.03, 0.04, 0.02), ink, 0.17, 0.45, 0.1); break;
    case "robot": add(B(0.26, 0.26, 0.2), lam("#c8ccd8"), 0, 0.2); add(B(0.2, 0.16, 0.16), lam("#c8ccd8"), 0, 0.42); add(B(0.04, 0.04, 0.02), lam("#3ec5ff"), -0.05, 0.44, 0.09); add(B(0.04, 0.04, 0.02), lam("#3ec5ff"), 0.05, 0.44, 0.09); break;
    case "headphones": { const t = add(new THREE.TorusGeometry(0.2, 0.035, 4, 10, Math.PI), m, 0, 0.22); t.rotation.z = 0; for (const sx of [-1, 1]) add(C(0.09, 0.09, 0.08, 7), dk, sx * 0.2, 0.2).rotation.z = Math.PI / 2; break; }
    case "speaker": case "radio": add(B(0.4, 0.26, 0.16), m, 0, 0.13); add(C(0.08, 0.08, 0.02, 7), ink, -0.1, 0.13, 0.08).rotation.x = Math.PI / 2; add(B(0.12, 0.06, 0.02), lam("#bfe8ff"), 0.1, 0.18, 0.08); break;
    case "tv": add(B(0.6, 0.38, 0.05), ink, 0, 0.3); add(B(0.54, 0.32, 0.02), lam("#5ad0ff", { emissive: "#1a6aa8", emissiveIntensity: 0.5 }), 0, 0.3, 0.03); add(B(0.2, 0.1, 0.1), ink, 0, 0.05); break;
    case "shirt": add(B(0.42, 0.36, 0.1), m, 0, 0.18); add(B(0.62, 0.12, 0.1), m, 0, 0.3); break;
    case "shoe": add(B(0.18, 0.12, 0.36), m, 0, 0.06); add(B(0.18, 0.04, 0.38), wh, 0, 0.0); add(B(0.16, 0.12, 0.14), m, 0, 0.16, -0.1); break;
    case "hat": add(C(0.32, 0.32, 0.04, 9), m, 0, 0.04); add(C(0.16, 0.19, 0.18, 9), m, 0, 0.15); add(C(0.195, 0.195, 0.05, 9), dk, 0, 0.1); break;
    case "bag": add(B(0.36, 0.36, 0.1), m, 0, 0.18); add(new THREE.TorusGeometry(0.1, 0.02, 4, 8, Math.PI), dk, 0, 0.36); break;
    default: add(B(0.3, 0.3, 0.3), m, 0, 0.15);
  }
  return g;
}

// ------------------------------------------------------------------ textures (64-128 px, texel sharp)
const tex = (w, h, draw, rx = 1, rz = 1, nearest = true) => { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, rz); if (nearest) { t.magFilter = THREE.NearestFilter; } return t; };
const tileTex = (a, b, line, rx, rz) => tex(64, 64, (g) => { g.fillStyle = a; g.fillRect(0, 0, 64, 64); g.fillStyle = b; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32); g.fillStyle = line; g.fillRect(0, 0, 64, 1); g.fillRect(0, 0, 1, 64); g.fillRect(0, 32, 64, 1); g.fillRect(32, 0, 1, 64);
  g.fillStyle = "rgba(255,255,255,.35)"; for (let i = 0; i < 6; i++) g.fillRect((i * 23) % 60, (i * 37) % 60, 3, 1); }, rx, rz);
const treadTex = () => tex(32, 64, (g) => { g.fillStyle = "#4a4f63"; g.fillRect(0, 0, 32, 64); g.fillStyle = "#6a7088"; for (let x = 1; x < 32; x += 4) g.fillRect(x, 0, 2, 64); g.fillStyle = "#3a3e50"; g.fillRect(0, 0, 32, 2); g.fillStyle = "#ffd23f"; g.fillRect(0, 0, 2, 64); g.fillRect(30, 0, 2, 64); }, 1, 10);
function signTex(text, bg, fg = "#ffffff", w = 1024, h = 192) {
  const c = canvas(w, h), g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(0, 0, w, h * 0.45); g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(0, h * 0.86, w, h * 0.14);
  let px = 120; g.font = `400 ${px}px Bungee, sans-serif`; while (g.measureText(text).width > w * 0.88 && px > 40) { px -= 4; g.font = `400 ${px}px Bungee, sans-serif`; }
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = INK; g.strokeText(text, w / 2, h * 0.53); g.fillStyle = fg; g.fillText(text, w / 2, h * 0.53);
  const t = ctex(c); return t;
}

export function createSuperstore() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 2000);
  const sun = new THREE.DirectionalLight(0xfff0dc, 1.9); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 500; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xeaf2ff, 0xc8a890, 1.0), amb = new THREE.AmbientLight(0xfff4ec, 0.55); scene.add(hemi, amb);
  scene.background = paintedSky("gold", { az: 1.2, el: 0.35 }); scene.fog = new THREE.Fog(0xffd8c4, 95, 330);
  const sunDir = V(0.3, 0.9, 0.5).normalize();
  const store = new THREE.Group(); store.scale.setScalar(K); scene.add(store);
  const add = (o) => (store.add(o), o);
  const bx = (w, h, d, mat, x = 0, y = 0, z = 0, shadow = true) => add(mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, shadow));   // sits on y
  const keep = [];

  // ---------------------------------------------------------------- instanced product blocks and fruit (one draw each)
  const instB = [], instI = [];
  const pb = (x, y, z, w, h, d, c) => instB.push([x, y, z, w, h, d, c]), pi = (x, y, z, r, c) => instI.push([x, y, z, r, c]);

  // ---------------------------------------------------------------- floors, walls, the floor-2 slab with the atrium, the roof
  const F1 = lam("#ffffff", { map: tileTex("#f4ead8", "#e6dcc8", "#cfc2a8", 24, 20) });
  { const f = mesh(new THREE.BoxGeometry(96, 0.4, 80), F1, 0, -0.2, 0, false); f.userData.noInk = true; add(f); }
  const slabSide = lam("#f2ead8"), under = lam("#f8f4ee"), trimO = lam("#ff8a3a"), trimB = lam("#3a7ad8");
  for (const [x0, x1, z0, z1] of [[-48, -12, -40, 40], [12, 48, -40, 40], [-12, 12, -40, -14], [-12, 12, 14, 40]]) {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const top = lam("#ffffff", { map: tileTex("#eef0f6", "#dfe3ee", "#c4cada", w / 4, d / 4) });
    const s = mesh(new THREE.BoxGeometry(w, 0.6, d), [slabSide, slabSide, top, under, slabSide, slabSide], cx, FH - 0.3, cz, false); s.userData.noInk = true; add(s);
  }
  // the slab's edge round the atrium and at the open front: an orange band
  for (const [w, d, x, z] of [[24.2, 0.3, 0, -14], [24.2, 0.3, 0, 14], [0.3, 28, -12, 0], [0.3, 28, 12, 0], [96, 0.3, 0, 40]]) bx(w, 0.5, d, trimO, x, FH - 0.62, z, false);
  // the roof (no shadow: the sun lights the store as if through skylights) with light panels underneath
  const roof = new THREE.Group(); add(roof);
  { const r = mesh(new THREE.BoxGeometry(96, 0.6, 80), [slabSide, slabSide, lam("#c8ccd8"), under, slabSide, slabSide], 0, 2 * FH + 0.3, 0, false); roof.add(r);
    roof.add(mesh(new THREE.BoxGeometry(96, 0.5, 0.3), trimB, 0, 2 * FH - 0.25, 40, false)); }
  // ceiling light panels on both floors (pale, glowing): a grid, not over the atrium on floor 1
  const panelM = new THREE.MeshBasicMaterial({ color: "#fffbe8", toneMapped: false }), panelG = new THREE.BoxGeometry(3.2, 0.08, 1.2);
  const panels = []; for (let x = -40; x <= 40; x += 10) for (let z = -34; z <= 34; z += 9) { panels.push([x, FH - 0.64, z, Math.abs(x) < 13 && Math.abs(z) < 15]); panels.push([x, 2 * FH - 0.05, z, false]); }
  { const pm = new THREE.InstancedMesh(panelG, panelM, panels.length); const o = new THREE.Object3D(); let n = 0; for (const [x, y, z, skip] of panels) { if (skip) continue; o.position.set(x, y, z); o.updateMatrix(); pm.setMatrixAt(n++, o.matrix); } pm.count = n; pm.userData.noInk = true; roof.add(pm); }
  // walls: the back and the two sides, two floors tall; a coloured band and a skirting per floor
  const wallM = lam("#ffffff", { map: tex(64, 64, (g) => { g.fillStyle = "#fff6ea"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#f2e6d4"; g.fillRect(0, 0, 2, 64); g.fillStyle = "#efe2cc"; g.fillRect(0, 48, 64, 16); g.fillStyle = "#e2d2b8"; g.fillRect(0, 46, 64, 2); }, 16, 4) });
  bx(96.6, 2 * FH, 0.6, wallM, 0, 0, -40.3, false); for (const sx of [-1, 1]) bx(0.6, 2 * FH, 80, wallM, sx * 48.3, 0, 0, false);
  for (const fl of [0, 1]) { const y = fl * FH; bx(96, 0.5, 0.2, lam("#6a7088"), 0, y, -39.95, false); for (const sx of [-1, 1]) bx(0.2, 0.5, 80, lam("#6a7088"), sx * 47.95, y, 0, false);
    bx(96, 0.6, 0.2, fl ? trimB : trimO, 0, y + 5.6, -39.95, false); for (const sx of [-1, 1]) bx(0.2, 0.6, 80, fl ? trimB : trimO, sx * 47.95, y + 5.6, 0, false); }
  // columns (line 55: x 12 and 36 on both sides, z -28 / 0 / 28; none at x 12, z 0, where the atrium is)
  const colM = lam("#fbf6ee"), colBand = lam("#ffc93a");
  for (const x of [-36, -12, 12, 36]) for (const z of [-28, 0, 28]) { if (Math.abs(x) === 12 && z === 0) continue; bx(0.9, 2 * FH, 0.9, colM, x, 0, z); bx(1.1, 0.5, 1.1, colBand, x, 1.4, z); bx(1.1, 0.5, 1.1, colBand, x, FH + 1.4, z); }

  // ---------------------------------------------------------------- the two moving ramps (line 55 `ir`): x -4 and 4, 4 wide, z 14 (floor 1) up to z -14 (floor 2)
  const treads = [], rampLen = Math.hypot(28, FH), tilt = Math.atan2(FH, 28);
  const railM = lam("#2a2a34"), skirtM = lam("#d6dcea"), glassM = lam("#9fe0ff", { transparent: true, opacity: 0.35, depthWrite: false }), sideM = lam("#ff8a3a"), combM = lam("#c8ccd8");
  for (const [key, rx] of Object.entries(RAMPS)) {
    const t = treadTex(); keep.push(t); treads.push({ t, dir: key === "L" ? 1 : -1 });
    const tread = mesh(new THREE.BoxGeometry(4, 0.3, rampLen), [skirtM, skirtM, lam("#ffffff", { map: t }), skirtM, skirtM, skirtM], rx, FH / 2 - 0.15, 0); tread.rotation.x = tilt; tread.userData.noInk = true; add(tread);
    // the truss under it: a wedge from the floor up to the top landing (chunky, light grey with an orange stripe)
    const sh = new THREE.Shape(); sh.moveTo(14, 0); sh.lineTo(-14, FH - 0.3); sh.lineTo(-14, 0); sh.closePath();
    const wg = new THREE.ExtrudeGeometry(sh, { depth: 3.6, bevelEnabled: false }); wg.rotateY(-Math.PI / 2); const w = mesh(wg, skirtM, rx + 1.8, 0, 0); add(w);
    // the side balustrades: an orange skirt, a glass panel, a black handrail, each side
    for (const sd of [-1, 1]) { const x = rx + sd * 2.08;
      const sk = mesh(new THREE.BoxGeometry(0.16, 0.5, rampLen), sideM, x, FH / 2 + 0.1, 0); sk.rotation.x = tilt; add(sk);
      const gl = mesh(new THREE.BoxGeometry(0.06, 0.7, rampLen), glassM, x, FH / 2 + 0.7, 0, false); gl.rotation.x = tilt; gl.userData.noInk = true; add(gl);
      const hr = mesh(new THREE.BoxGeometry(0.2, 0.14, rampLen + 0.6), railM, x, FH / 2 + 1.1, 0); hr.rotation.x = tilt; add(hr);
      for (const [zz, yy] of [[14.6, 0], [-14.6, FH]]) { add(mesh(new THREE.BoxGeometry(0.3, 1.25, 1.2), sideM, x, yy + 0.62, zz)); add(mesh(new THREE.BoxGeometry(0.22, 0.14, 1.3), railM, x, yy + 1.2, zz)); } }
    // comb plates at both ends
    bx(4, 0.06, 1.2, combM, rx, 0, 14.6); bx(4, 0.06, 1.2, combM, rx, FH, -14.6);
  }
  // the atrium railings on floor 2 (posts, a top rail and a mid rail, so people behind them still read)
  const postM = lam("#ffffff"), topM = lam("#3a7ad8");
  const railing = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(len / 2) + 1), yaw = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i < n; i++) { const k = i / (n - 1); bx(0.18, 1.2, 0.18, postM, x0 + (x1 - x0) * k, FH, z0 + (z1 - z0) * k); }
    for (const [y, h, m] of [[FH + 1.15, 0.16, topM], [FH + 0.55, 0.08, postM]]) { const r = mesh(new THREE.BoxGeometry(0.22, h, len), m, (x0 + x1) / 2, y, (z0 + z1) / 2); r.rotation.y = yaw; add(r); } };
  railing(-12, -14, -12, 14); railing(12, -14, 12, 14); railing(-12, 14, 12, 14);
  for (const [cx, w] of [[-9, 6], [0, 4], [9, 6]]) railing(cx - w / 2, -14, cx + w / 2, -14);
  // the open front of floor 2: a glass balustrade with a blue rail
  { const g = mesh(new THREE.BoxGeometry(96, 1.0, 0.08), glassM, 0, FH + 0.5, 39.8, false); g.userData.noInk = true; add(g); bx(96, 0.16, 0.24, topM, 0, FH + 1.0, 39.8); for (let x = -46; x <= 46; x += 4) bx(0.14, 1.0, 0.14, postM, x, FH, 39.8); }
  // the hanging banners over the atrium (line 55: STYLE / LIVING and PLAY / EXPLORE, floor 2, x -13 and 13)
  const banners = [];
  for (const [sx, text, col] of [[-1, "STYLE / LIVING", 13607067], [1, "PLAY / EXPLORE", 9087684]]) {
    const t = signTex(text, "#" + boost(hex(col), 1.4, 0.9).getHexString(), "#ffffff", 1024, 256); const b = mesh(new THREE.PlaneGeometry(1.8, 7.2), lam("#ffffff", { map: t, side: THREE.DoubleSide }), sx * 13, FH + 5.4, 0, false);
    t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; b.rotation.y = -sx * Math.PI / 2; b.userData.noInk = true; add(b); banners.push(b); }

  // ---------------------------------------------------------------- departments: a coloured floor, a hanging sign, six fixtures with two items each
  const items = [], signs = {}, fixtures = [];
  const rr = rng(7);
  for (const [di, e] of DEPTS.entries()) {
    const y0 = e.floor * FH, col = "#" + boost(hex(e.color), 1.35, 1.0).getHexString(), colD = "#" + new THREE.Color(col).lerp(new THREE.Color("#1d1b1f"), 0.25).getHexString();
    const rugT = tileTex(col, "#" + new THREE.Color(col).lerp(new THREE.Color("#ffffff"), 0.18).getHexString(), colD, e.w / 4, e.d / 4);
    const rug = mesh(new THREE.BoxGeometry(e.w - 1, 0.04, e.d - 1), lam("#ffffff", { map: rugT }), e.x, y0 + 0.02, e.z, false); rug.userData.noInk = true; add(rug);
    // the sign (line 55: kind "department-sign" at the department's back, 3.7 up, min(w - 2, 16) wide)
    { const sw = Math.min(e.w - 2, 16) * 0.8, sh2 = sw * 192 / 1024 * 1.35, g = new THREE.Group(); g.position.set(e.x, y0 + 4.6, e.z - e.d / 2 + 1); add(g);
      const p = mesh(new THREE.BoxGeometry(sw + 0.3, sh2 + 0.3, 0.2), lam(colD), 0, 0, -0.06, false); g.add(p);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh2), lam("#ffffff", { map: signTex(e.name.toUpperCase(), col) })); f.position.z = 0.06; f.userData.noInk = true; g.add(f);
      for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.08, FH - 4.6 - sh2 / 2, 0.08), railM, sx * sw * 0.4, (FH - 4.6) / 2 + sh2 / 4, 0, false));
      signs[e.id] = g; }
    const list = ITEMS[e.id] || [];
    for (let r = 0; r < 6; r++) {
      const big = e.w === 24, n = big ? [-8, 0, 8] : [-10, 0, 10], s = big ? [-3, 4] : [-7, 5];
      const o = (ZD[e.id] && ZD[e.id][r]) || [n[r % 3], s[Math.floor(r / 3)]], a = OD[e.id][r], { w, d, h } = fixtureSize(a), x = e.x + o[0], z = e.z + o[1];
      const fc = r % 2 ? col : "#" + boost(CO[(di + r) % CO.length], 1.3).getHexString();
      fixtures.push({ dept: e.id, kind: a, x, z, w, d, h, floor: e.floor });
      buildFixture(a, x, y0, z, w, d, h, fc, e.id);
      for (let m = 0; m < 2; m++) { const ix = x + (m ? 1 : -1) * Math.min(0.75, w * 0.23), iz = z + d / 2 - 0.12, iy = y0 + Math.min(h, 1.4) + 0.22;
        const [name, type] = list[r * 2 + m] || ["", ["box", "can", "bottle", "jar"][(r + m) % 4]];
        const c = PAL[(di * 3 + r * 2 + m) % PAL.length], ty = name === "Rocket Plush" ? "rocket" : type;
        const im = itemMesh(ty, c); im.position.set(ix, iy, iz + 0.15); im.scale.setScalar(1.25); add(im);
        items.push({ name, type: ty, dept: e.id, floor: e.floor, x: ix, z: iz + 0.15, y: iy, mesh: im, color: c }); }
    }
  }
  function buildFixture(a, x, y0, z, w, d, h, c, dept) {
    const m = lam(c), wood = lam("#c88a52"), metal = lam("#c8ccd8"), dark = lam("#4a4f63"), white = lam("#fbf8f2");
    const shelves = (nS, top) => { for (let i = 0; i < nS; i++) { const yy = y0 + 0.25 + i * (top / nS); bx(w, 0.08, d * 0.9, white, x, yy, z);
        for (let k = 0; k < Math.floor(w / 0.42); k++) { const px = x - w / 2 + 0.25 + k * 0.42, ph = 0.25 + rr() * 0.22; pb(px, yy + 0.08, z + d * 0.2, 0.34, ph, 0.3, PAL[Math.floor(rr() * PAL.length)]); } } };
    if (a === "shelf" || a === "bookshelf" || a === "shoe-rack") { bx(w, 0.22, d, m, x, y0, z); bx(w, h, 0.14, m, x, y0, z - d / 2 + 0.07); bx(w, 0.14, d, m, x, y0 + h - 0.14, z); for (const sx of [-1, 1]) bx(0.12, h, d, m, x + sx * (w / 2 - 0.06), y0, z); shelves(a === "shoe-rack" ? 3 : 4, h - 0.3); }
    else if (a === "produce") { bx(w, 0.6, d, wood, x, y0, z); bx(w + 0.1, 0.12, d + 0.1, m, x, y0 + 0.6, z); for (let k = 0; k < 26; k++) pi(x - w / 2 + 0.3 + rr() * (w - 0.6), y0 + 0.82 + rr() * 0.12, z - d / 2 + 0.3 + rr() * (d - 0.6), 0.16, ["#ff5a4e", "#ffc93a", "#ff9a3a", "#5ad35a"][k % 4]); }
    else if (a === "freezer") { bx(w, h - 0.1, d, white, x, y0, z); bx(w - 0.2, 0.08, d - 0.2, lam("#9fe0ff"), x, y0 + h - 0.1, z); bx(w, 0.12, 0.1, m, x, y0 + h - 0.5, z + d / 2); }
    else if (a === "pallet") { bx(w, 0.18, d, wood, x, y0, z); for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) bx(w / 2 - 0.08, 0.42, d - 0.1, k ? m : lam(PAL[(i + 2) % PAL.length]), x + (i - 0.5) * w / 2, y0 + 0.18 + k * 0.42, z); }
    else if (a === "display" || a === "counter" || a === "island" || a === "desk") { bx(w, h - 0.12, d, a === "counter" ? white : m, x, y0, z); bx(w + 0.12, 0.12, d + 0.12, a === "counter" ? m : white, x, y0 + h - 0.12, z);
      if (a === "counter") bx(w - 0.3, 0.5, d - 0.3, lam("#bfeaff", { transparent: true, opacity: 0.45, depthWrite: false }), x, y0 + h, z, false);
      else for (let k = 0; k < 5; k++) pb(x - w / 2 + 0.5 + k * (w - 1) / 4, y0 + h, z - 0.2, 0.5, 0.3 + (k % 2) * 0.2, 0.5, PAL[(k * 3) % PAL.length]); }
    else if (a === "round-display") { add(mesh(new THREE.CylinderGeometry(w / 2, w / 2 + 0.1, 0.7, 8), m, x, y0 + 0.35, z)); add(mesh(new THREE.CylinderGeometry(w / 2 - 0.6, w / 2 - 0.5, 0.35, 8), white, x, y0 + 0.87, z));
      if (dept === "toys") { for (let k = 0; k < 9; k++) { const a2 = k / 9 * TAU, rad = k % 3 === 0 ? 0.5 : 1.2; const p = itemMesh("plush", PAL[k % PAL.length]); p.position.set(x + Math.cos(a2) * rad, y0 + 0.72, z + Math.sin(a2) * rad); p.rotation.y = -a2 + Math.PI / 2; p.scale.setScalar(1.5); add(p); } }
      else for (let k = 0; k < 7; k++) pb(x + Math.cos(k) * 0.9, y0 + 1.05, z + Math.sin(k) * 0.7, 0.4, 0.35, 0.4, PAL[k % PAL.length]); }
    else if (a === "tv-wall") { bx(w, h, d, dark, x, y0, z); for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const sm = mesh(new THREE.BoxGeometry(1.2, 0.72, 0.06), lam(["#5ad0ff", "#ff8fd0", "#ffd23f"][(i + k) % 3], { emissive: ["#1a6aa8", "#a83a7a", "#a8861a"][(i + k) % 3], emissiveIntensity: 0.6 }), x + (i - 1) * 1.35, y0 + 0.75 + k * 0.85, z + d / 2 + 0.02); sm.userData.noInk = true; add(sm); } }
    else if (a === "sofa") { bx(w, 0.45, d, m, x, y0, z); bx(w, 0.95, 0.5, m, x, y0, z - d / 2 + 0.25); for (const sx of [-1, 1]) bx(0.5, 0.7, d, m, x + sx * (w / 2 - 0.25), y0, z); for (const sx of [-1, 1]) bx(w / 2 - 0.55, 0.2, d - 0.6, lam(new THREE.Color(c).lerp(new THREE.Color("#ffffff"), 0.25)), x + sx * (w / 4 - 0.12), y0 + 0.45, z + 0.2); for (const sx of [-1, 1]) bx(0.8, 0.5, 0.25, lam("#ffd23f"), x + sx * 1.1, y0 + 0.6, z - d / 2 + 0.6); }
    else if (a === "bed") { bx(w, 0.4, d, wood, x, y0, z); bx(w - 0.2, 0.35, d - 0.2, white, x, y0 + 0.4, z); bx(w - 0.2, 0.08, d * 0.6, m, x, y0 + 0.75, z + d * 0.18); bx(w, 1.4, 0.25, wood, x, y0, z - d / 2 + 0.12); for (const sx of [-1, 1]) bx(1.4, 0.25, 0.7, white, x + sx * 1.0, y0 + 0.75, z - d / 2 + 0.6); }
    else if (a === "armchair") { bx(w, 0.45, d, m, x, y0, z); bx(w, 1.0, 0.45, m, x, y0, z - d / 2 + 0.22); for (const sx of [-1, 1]) bx(0.45, 0.7, d, m, x + sx * (w / 2 - 0.22), y0, z); }
    else if (a === "dining-table") { bx(w, 0.12, d, wood, x, y0 + 0.75, z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(0.14, 0.75, 0.14, wood, x + sx * (w / 2 - 0.2), y0, z + sz * (d / 2 - 0.2)); }
    else if (a === "rack") { for (const sx of [-1, 1]) bx(0.1, h, 0.1, metal, x + sx * (w / 2 - 0.1), y0, z); bx(w, 0.08, 0.08, metal, x, y0 + h - 0.2, z); bx(w, 0.12, d, metal, x, y0, z);
      for (let k = 0; k < Math.floor(w / 0.32); k++) { const sw = mesh(new THREE.BoxGeometry(0.14, 1.1, 0.85), lam(PAL[(k * 5 + 1) % PAL.length]), x - w / 2 + 0.3 + k * 0.32, y0 + h - 0.85, z); add(sw); } }
    else if (a === "mannequin") { bx(w * 0.5, 0.2, d * 0.5, white, x, y0, z); bx(0.08, 0.8, 0.08, metal, x, y0 + 0.2, z); bx(0.5, 0.7, 0.3, m, x, y0 + 1.0, z); add(mesh(new THREE.IcosahedronGeometry(0.2, 0), white, x, y0 + 1.95, z)); }
    else bx(w, h, d, m, x, y0, z);
  }
  // build the instanced blocks
  { const o = new THREE.Object3D(), col = new THREE.Color();
    const ib = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), lam("#ffffff"), instB.length); instB.forEach(([x, y, z, w, h, d, c], i) => { o.position.set(x, y, z); o.scale.set(w, h, d); o.updateMatrix(); ib.setMatrixAt(i, o.matrix); ib.setColorAt(i, col.set(c)); }); ib.castShadow = true; ib.receiveShadow = true; add(ib);
    const ii = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), lam("#ffffff"), instI.length); instI.forEach(([x, y, z, r, c], i) => { o.position.set(x, y, z); o.scale.setScalar(r); o.rotation.set(i, i * 2, 0); o.updateMatrix(); ii.setMatrixAt(i, o.matrix); ii.setColorAt(i, col.set(c)); }); o.rotation.set(0, 0, 0); ii.castShadow = true; add(ii); }

  // ---------------------------------------------------------------- the checkouts (line 55: six at x ±13 / ±20 / ±27, z 33; the service desk at x 40, z 35)
  const lanes = [];
  { const ctr = lam("#3a7ad8"), top = lam("#fbf8f2"), belt = lam("#2a2a34"), scr = lam("#5ad0ff", { emissive: "#1a6aa8", emissiveIntensity: 0.6 }), pole = lam("#c8ccd8");
    [-27, -20, -13, 13, 20, 27].forEach((x, i) => { bx(4.5, 1.0, 3, ctr, x, 0, 33); bx(4.6, 0.1, 3.1, top, x, 1.0, 33); bx(1.2, 0.06, 2.6, belt, x - 1.3, 1.1, 33);
      bx(0.7, 0.5, 0.5, lam("#e8ecf4"), x + 1.0, 1.1, 32.4); bx(0.6, 0.4, 0.06, scr, x + 1.0, 1.55, 32.2);
      bx(0.14, 3.4, 0.14, pole, x + 2.0, 1.1, 34.2);
      const c = canvas(128, 128), g = c.getContext("2d"); g.fillStyle = "#ffc93a"; g.beginPath(); g.arc(64, 64, 60, 0, TAU); g.fill(); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); g.font = "400 84px Bungee, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = INK; g.fillText(String(i + 1), 64, 70);
      const b = new THREE.Mesh(new THREE.CircleGeometry(0.55, 12), lam("#ffffff", { map: ctex(c), side: THREE.DoubleSide })); b.position.set(x + 2.0, 4.9, 34.2); b.userData.noInk = true; add(b); lanes.push({ x, z: 33, badge: b }); });
    bx(8, 1.1, 3, lam("#ff8a3a"), 40, 0, 35); bx(8.1, 0.1, 3.1, top, 40, 1.1, 35); }
  // the entry planters (line 55: x ±7, z 37) and a few more by the front, so the bottom of front shots isn't bare floor
  const plant = (x, z, s = 1, y0 = 0) => { const g = new THREE.Group(); g.position.set(x, y0, z); g.scale.setScalar(s); g.add(mesh(new THREE.CylinderGeometry(0.8, 0.6, 1.0, 6), lam("#ff8a3a"), 0, 0.5, 0)); g.add(mesh(new THREE.IcosahedronGeometry(1.0, 0), lam("#3fbf4a"), 0, 1.6, 0)); g.add(mesh(new THREE.IcosahedronGeometry(0.7, 0), lam("#5ad35a"), 0.3, 2.3, 0.1)); add(g); return g; };
  for (const sx of [-1, 1]) plant(sx * 7, 37, 1.0); for (const x of [-44, -34, 34, 44]) plant(x, 38.5, 0.8); for (const x of [-30, -18, 18, 30]) plant(x, 38.6, 0.7, FH);
  // a few parked carts by the entrance
  const cartRow = new THREE.Group(); add(cartRow);

  // ---------------------------------------------------------------- outside: a car park and trees in front, grass beyond (in the dollhouse shots)
  { const asphalt = lam("#ffffff", { map: tex(64, 64, (g) => { g.fillStyle = "#6a6e82"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#74788c"; for (let i = 0; i < 30; i++) g.fillRect((i * 37) % 64, (i * 23) % 64, 2, 2); }, 40, 20) });
    const lot = mesh(new THREE.BoxGeometry(220, 0.3, 90), asphalt, 0, -0.35, 86, false); lot.userData.noInk = true; add(lot);
    const walk = mesh(new THREE.BoxGeometry(110, 0.32, 7), lam("#ffffff", { map: tileTex("#dfe2ea", "#cfd2dc", "#a8acba", 28, 2) }), 0, -0.2, 43.5, false); walk.userData.noInk = true; add(walk);
    for (let x = -60; x <= 60; x += 5) bx(0.25, 0.04, 6, lam("#ffffff"), x, -0.2, 55);
    const grass = mesh(new THREE.BoxGeometry(600, 0.3, 600), lam("#5cc84a"), 0, -0.6, 0, false); grass.userData.noInk = true; add(grass);
    const lA = lam("#3fbf4a"), lB = lam("#5ad35a"), tr = lam("#8a5a32"), r2 = rng(31);
    for (let i = 0; i < 40; i++) { const x = -110 + r2() * 220, z = 75 + r2() * 60; const s = 1.2 + r2(), g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.add(mesh(new THREE.CylinderGeometry(0.3, 0.4, 2.4, 5), tr, 0, 1.2, 0)); g.add(mesh(new THREE.IcosahedronGeometry(1.8, 0), r2() > 0.5 ? lA : lB, 0, 3.4, 0)); add(g); }
    const carCols = ["#ff5a4e", "#3ec5ff", "#ffc93a", "#ffffff", "#a86ae8", "#5ad35a"];
    for (let i = 0; i < 9; i++) { const x = -52 + i * 13 + (i % 2) * 2.5, z = 60 + (i % 3) * 1.2, g = new THREE.Group(); g.position.set(x, 0, z); const m = lam(carCols[i % 6]);
      g.add(mesh(new THREE.BoxGeometry(2.2, 0.8, 4.2), m, 0, 0.7, 0)); g.add(mesh(new THREE.BoxGeometry(1.9, 0.7, 2.2), lam("#bfe8ff"), 0, 1.45, -0.2)); g.add(mesh(new THREE.BoxGeometry(2.0, 0.12, 2.3), m, 0, 1.85, -0.2));
      for (const sx of [-1, 1]) for (const sz of [-1.3, 1.3]) g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 8), lam("#2a2a34"), sx * 1.05, 0.4, sz).rotateZ(Math.PI / 2)); add(g); }
    // the store's outside: the roof edge and the side walls' outer faces in a warm cream with a blue stripe
    bx(97, 0.8, 0.8, lam("#3a7ad8"), 0, 2 * FH + 0.6, 40.1); }

  // ---------------------------------------------------------------- the film's shared moving bits
  const setRamps = (t) => treads.forEach(({ t: tx, dir }) => { tx.offset.y = (t * 0.35 * dir) % 1; });
  const hideItem = (name, hidden = true) => items.filter((i) => i.name === name).forEach((i) => (i.mesh.visible = !hidden));
  const item = (name) => items.find((i) => i.name === name);
  const itemW = (name) => { const i = item(name); return V(i.x * K, i.y * K, i.z * K); };

  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 200); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.25, radius: 0.45, threshold: 0.95 }, post: {}, sunDir };
  return { ...set, set, sun, hemi, amb, focus, store, roof, keep, setRamps, items, item, itemW, hideItem, signs, banners, lanes, fixtures, cartRow, plant };
}
