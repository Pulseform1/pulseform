// NIGHT MARKET: the world of "Why the Longest Line Lost". A present-day street-food market on a long city street, from
// sunset (6 PM) to 2 AM. Two rows of stalls face each other across the street under criss-crossing strings of paper
// lanterns; behind them, three-to-five storey shopfronts with lit windows and glowing signs; a street clock on a post.
// The two stalls of the story face each other in the middle: GUS'S NOODLES (north side, big red canopy, one wok, the
// LONGEST LINE IN TOWN sign) and MEI'S (south side, a small teal cart with all four stations: grill, steamer, wok and
// tea, a menu board with the prices, a tip jar). A crowd of tiny instanced people for the big wide shots.
// Flat colours only, cel-shaded by the film; a painted sky. Moods: dusk, night, late.
// Axes: the street runs along x (z = 0 is its middle), +y up, +z south. Gus's stall is at GUS, Mei's at MEI.
import * as THREE from "three";
import { V, clamp, lerp, rng, canvas, ctex } from "./kit.js";
import { paintedSky } from "./celshade.js";

const TAU = Math.PI * 2;
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 16) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);
const unlit = (color, o = {}) => new THREE.MeshBasicMaterial({ color, fog: true, ...o });

export const HALF = 4.2;            // the street's half width (stall fronts)
export const GUS = V(0, 0, -HALF - 0.9), MEI = V(1.2, 0, HALF + 0.8);
export const CLOCK = V(-7.5, 0, HALF + 0.2);

// ------------------------------------------------------------------ painted signs
export function boardTex(lines, { bg = "#2a3a6a", fg = "#ffd36b", w = 1024, h = 256, border = true, font = "'Luckiest Guy'", sizes = null, cols = null } = {}) {
  const cv = canvas(w, h), g = cv.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (border) { g.strokeStyle = fg; g.lineWidth = h * 0.045; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12); }
  const L = Array.isArray(lines) ? lines : [lines], n = L.length;
  L.forEach((t, i) => { const px = (sizes && sizes[i]) || h * (n > 1 ? 0.62 / n * 1.25 : 0.58); g.font = `400 ${px}px ${font}, 'Lilita One', sans-serif`;
    let s = px; while (g.measureText(t).width > w * 0.88 && s > 10) { s *= 0.94; g.font = `400 ${s}px ${font}, 'Lilita One', sans-serif`; }
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = (cols && cols[i]) || fg; g.fillText(t, w / 2, h * (i + 0.5) / n + h * 0.02); });
  return ctex(cv);
}
// the menu board: chalk on black, the dishes and tonight's prices (Night Market's own menu at fair prices)
function menuTex() {
  const cv = canvas(512, 640), g = cv.getContext("2d"); g.fillStyle = "#1e2a26"; g.fillRect(0, 0, 512, 640); g.strokeStyle = "#c8a46a"; g.lineWidth = 22; g.strokeRect(11, 11, 490, 618);
  g.textBaseline = "middle"; g.font = "400 70px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.fillStyle = "#ffd36b"; g.fillText("MENU", 256, 84);
  const rows = [["Skewers", "$3"], ["Bubble tea", "$2.5"], ["Dumplings", "$4"], ["Noodles", "$6"]];
  rows.forEach(([a, b], i) => { const y = 200 + i * 108; g.font = "400 50px 'Luckiest Guy', sans-serif"; g.textAlign = "left"; g.fillStyle = "#f4f0e2"; g.fillText(a, 44, y); g.textAlign = "right"; g.fillStyle = "#ffd36b"; g.fillText(b, 468, y); });
  return ctex(cv);
}

// ------------------------------------------------------------------ the ground: smooth dark paving, a lighter strip down the middle
function ground() {
  const geo = new THREE.PlaneGeometry(420, 200, 140, 60); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), az = Math.abs(z);
    if (az < HALF + 1.2) c.set(0x6a6478);                          // the market street: slate paving
    else if (az < 8.5) c.set(0x8a8494);                            // the pavements behind the stalls
    else if (az < 30) c.set(0x5a5868);                             // service lanes behind the buildings
    else c.set(0x4a5a4a);
    if (az < 0.5) c.set(0x7a7488);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.computeVertexNormals(); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = mesh(geo, std(0xffffff, { vertexColors: true, roughness: 1 }), 0, 0, 0, false); m.userData.noInk = true; return m;
}

// ------------------------------------------------------------------ shopfronts behind the stalls
const WALLS = [0xd0603e, 0x3a64b0, 0xb03e6a, 0x5a48b0, 0x2a8a90, 0xd8923a, 0x7a3aa8, 0x3a8a5a, 0x4a4a8a];
const SIGNS = [["TEA", "#ff5a8a", "#fff4f8"], ["BAO", "#ffd23f", "#3a2a10"], ["RAMEN", "#ff8a3a", "#fff4e8"], ["OPEN", "#3ec5ff", "#f4fbff"], ["DUMPLINGS", "#5cf28a", "#10301a"], ["★ ★ ★", "#c77dff", "#fff"], ["GRILL", "#ff5a4a", "#fff4e8"], ["SWEETS", "#ff7ad9", "#fff"], ["KARAOKE", "#7cf2ff", "#0a2030"], ["CAFE", "#ffd23f", "#2a1a10"]];
function shopfront(r, w, d, floors, side, k) {
  const g = new THREE.Group(), fh = 3, h = floors * fh, wall = std(WALLS[k % WALLS.length]);
  g.add(bx(w, h, d, wall, 0, h / 2, 0)); g.add(bx(w + 0.3, 0.3, d + 0.3, std(0x4a4458), 0, h + 0.15, 0));
  const wins = [];
  const nw = Math.max(2, Math.round(w / 2.2));
  for (let f = 1; f < floors; f++) for (let i = 0; i < nw; i++) { const x = (i - (nw - 1) / 2) * (w / nw), y = f * fh + 1.5;
    const wm = bx(1.1, 1.4, 0.08, null, x, y, d / 2 + 0.04); wm.userData.noInk = true; wm.castShadow = false; wins.push([wm, r()]); g.add(wm); g.add(bx(1.3, 0.12, 0.2, std(0xf4efe4), x, y - 0.76, d / 2 + 0.1)); }
  // the shop at street level: a glowing glass front and an awning in a bright colour
  const glass = bx(w * 0.8, 2.0, 0.08, null, 0, 1.4, d / 2 + 0.04); glass.userData.noInk = true; glass.castShadow = false; g.add(glass); wins.push([glass, 2]);
  const sgn = SIGNS[k % SIGNS.length], sw = Math.min(w * 0.75, 1.2 + sgn[0].length * 0.55);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(sw, 0.9), unlit(0xffffff, { map: boardTex(sgn[0], { bg: sgn[1], fg: sgn[2], w: 512, h: 128, border: false }), toneMapped: false }));
  sign.position.set(0, 3.0, d / 2 + 0.12); sign.userData.noInk = true; sign.userData.sign = true; g.add(sign);
  g.userData = { h, wins, sign };
  return g;
}

// ------------------------------------------------------------------ an ordinary stall along the street
const CAN = ["#e8323a", "#ffd23f", "#3a8ae8", "#3ab85a", "#ff8a2a", "#8a5ad8", "#ff5a8a", "#2ab8b0"];
function stripeTex(c1, c2, n = 8) { const cv = canvas(256, 64), g = cv.getContext("2d"); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? c2 : c1; g.fillRect(i * 256 / n, 0, 256 / n + 1, 64); } return ctex(cv); }
function stall(r, k) {
  const g = new THREE.Group(), wood = std(0x8a5a3a), c1 = CAN[k % CAN.length];
  g.add(bx(2.8, 1.0, 1.2, std(0x6a4a3a), 0, 0.5, 0)); g.add(bx(2.9, 0.08, 1.3, std(0xf4efe4), 0, 1.04, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(bx(0.08, 2.5, 0.08, wood, sx * 1.36, 1.25, sz * 0.56));
  const can = mesh(new THREE.BoxGeometry(3.1, 0.08, 1.8), std(0xffffff, { map: stripeTex(c1, "#fff4e8") }), 0, 2.55, 0.12); can.rotation.x = 0.16; g.add(can);
  const food = [0xe8504a, 0xffd23d, 0xf4e4c0, 0xc87a3a, 0x7ac86a]; for (let i = 0; i < 5; i++) g.add(mesh(new THREE.SphereGeometry(0.13, 8, 6), std(food[(i + k) % 5]), -1 + i * 0.5, 1.18, (r() - 0.5) * 0.4));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.5), unlit(0xffffff, { map: boardTex(["NOODLES", "SKEWERS", "TEA", "BAO", "MANGO", "TAKOYAKI", "CORN", "SODA"][k % 8], { bg: c1, fg: "#ffffff", w: 512, h: 128 }), toneMapped: false }));
  sign.position.set(0, 2.85, 0.95); sign.rotation.x = -0.12; sign.userData.noInk = true; g.add(sign);
  const glow = new THREE.PointLight(0xffb070, 0, 7, 1.6); glow.position.set(0, 2.2, 1.2); // (left off: too many lights; the lanterns carry it)
  return g;
}

// ------------------------------------------------------------------ the two stalls of the story
const flameM = () => unlit(0xffa030, { toneMapped: false });
function gusStall() {
  const g = new THREE.Group(), red = std(0xc8282e), wood = std(0x6a3a26), steel = std(0xb8bcc4, { roughness: 0.4, metalness: 0.2 });
  g.add(bx(4.2, 1.1, 1.5, red, 0, 0.55, 0)); g.add(bx(4.3, 0.1, 1.6, std(0xf8f2e6), 0, 1.15, 0));
  g.add(bx(4.0, 0.12, 1.3, std(0xffd23f), 0, 0.3, 0.12));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(bx(0.12, 3.0, 0.12, wood, sx * 2.05, 1.5, sz * 0.7));
  const can = mesh(new THREE.BoxGeometry(4.7, 0.12, 2.3), std(0xffffff, { map: stripeTex("#d8262c", "#fff4e8", 10) }), 0, 3.05, 0.2); can.rotation.x = 0.16; g.add(can);
  // the big pot, the one wok on its burner (and its flame)
  g.add(cyl(0.55, 0.5, 0.8, steel, -1.1, 1.58, -0.05)); g.add(cyl(0.57, 0.57, 0.06, std(0x8a8e94), -1.1, 1.99, -0.05));
  const burner = cyl(0.34, 0.38, 0.22, std(0x2a2a30), 0.8, 1.27, 0.0); g.add(burner);
  const wok = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 10, 0, TAU, Math.PI * 0.55, Math.PI * 0.45), std(0x2a2a30, { side: THREE.DoubleSide })); wok.position.set(0.8, 1.98, 0); wok.castShadow = true; g.add(wok);
  const handle = bx(0.5, 0.06, 0.06, std(0x1a1a1e), 1.45, 1.82, 0); g.add(handle);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 10), flameM()); flame.position.set(0.8, 1.3, 0); flame.userData.noInk = true; g.add(flame);
  // bowls stacked on the counter
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.SphereGeometry(0.17, 12, 6, 0, TAU, Math.PI / 2, Math.PI / 2), std(0xf4f2ec, { side: THREE.DoubleSide }), -1.9 + i * 0.05, 1.4 + i * 0.1, 0.45).rotateX(Math.PI));
  // the name board on top, and the LONGEST LINE sign on a post beside the stall
  const name = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.95), unlit(0xffffff, { map: boardTex("GUS'S NOODLES", { bg: "#c8282e", fg: "#ffd23f" }), toneMapped: false })); name.position.set(0, 3.7, 1.15); name.rotation.x = -0.1; name.userData.noInk = true; g.add(name);
  const brag = new THREE.Group(); brag.position.set(2.85, 0, 1.0); g.add(brag);
  brag.add(bx(0.12, 2.4, 0.12, wood, 0, 1.2, 0));
  const bb = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 0.1), [wood, wood, wood, wood, std(0xffffff, { map: boardTex(["LONGEST LINE", "IN TOWN!"], { bg: "#ffd23f", fg: "#c8282e", w: 1024, h: 600 }) }), wood]);
  bb.position.set(0, 2.55, 0.08); bb.castShadow = true; brag.add(bb); brag.userData.board = bb;
  g.add(bx(1.8, 0.4, 0.7, wood, 0.2, 0.2, -1.1));   // a crate to stand on behind the counter
  g.userData = { wok, flame, brag, burner };
  return g;
}
function meiCart() {
  const g = new THREE.Group(), teal = std(0x2ab8b0), wood = std(0x8a5a3a), dark = std(0x2a2a30), bamboo = std(0xd8b070);
  g.add(bx(3.2, 1.05, 1.3, teal, 0, 0.62, 0)); g.add(bx(3.3, 0.1, 1.4, std(0xf8f2e6), 0, 1.18, 0));
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 8, 20), dark); w.position.set(sx * 1.1, 0.3, 0.68); g.add(w); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(bx(0.09, 2.5, 0.09, wood, sx * 1.55, 1.3, sz * 0.6));
  const can = mesh(new THREE.BoxGeometry(3.6, 0.1, 2.0), std(0xffffff, { map: stripeTex("#2ab8b0", "#fff4e8", 10) }), 0, 2.6, 0.15); can.rotation.x = 0.16; g.add(can);
  // four stations, left to right as the player sees them in the game: grill, steamer, wok, tea
  const grill = new THREE.Group(); grill.position.set(-1.15, 1.23, -0.05); g.add(grill); grill.add(bx(0.7, 0.14, 0.5, dark, 0, 0.07, 0));
  const glowM = unlit(0xff6a2a, { toneMapped: false }); const coals = bx(0.62, 0.02, 0.42, glowM, 0, 0.15, 0); coals.userData.noInk = true; grill.add(coals);
  const sticks = []; for (let i = 0; i < 4; i++) { const s = new THREE.Group(); s.position.set(-0.24 + i * 0.16, 0.2, 0); grill.add(s); s.add(bx(0.02, 0.02, 0.6, std(0xe8d8b0), 0, 0, 0)); for (let j = 0; j < 3; j++) s.add(bx(0.09, 0.08, 0.09, std(0xa8502a), 0, 0.02, -0.15 + j * 0.13)); sticks.push(s); }
  const steam = new THREE.Group(); steam.position.set(-0.35, 1.23, -0.05); g.add(steam); for (let i = 0; i < 2; i++) steam.add(cyl(0.27, 0.27, 0.16, bamboo, 0, 0.1 + i * 0.17, 0, 18)); steam.add(cyl(0.29, 0.22, 0.08, bamboo, 0, 0.43, 0, 18));
  const burner = cyl(0.24, 0.28, 0.18, dark, 0.45, 1.32, -0.05); g.add(burner);
  const wokG = new THREE.Group(); wokG.position.set(0.45, 1.84, -0.05); g.add(wokG);
  const wok = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 10, 0, TAU, Math.PI * 0.55, Math.PI * 0.45), std(0x2a2a30, { side: THREE.DoubleSide })); wok.castShadow = true; wokG.add(wok); wokG.add(bx(0.4, 0.05, 0.05, std(0x1a1a1e), 0.52, -0.1, 0));
  const noodles = new THREE.Group(); wokG.add(noodles); { const nm = std(0xf2d27a); for (let i = 0; i < 9; i++) { const n = mesh(new THREE.TorusGeometry(0.07 + (i % 3) * 0.03, 0.018, 6, 14, Math.PI * 1.3), nm, (Math.sin(i * 2.3)) * 0.12, -0.12 + (i % 2) * 0.03, Math.cos(i * 1.7) * 0.1); n.rotation.set(i, i * 0.7, 0); noodles.add(n); }
    for (let i = 0; i < 5; i++) noodles.add(mesh(new THREE.SphereGeometry(0.035, 6, 5), std([0x4ab84a, 0xe8503a, 0xf4f0e0][i % 3]), Math.sin(i * 3) * 0.12, -0.08, Math.cos(i * 2) * 0.1)); }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.3, 10), flameM()); flame.position.set(0.45, 1.33, -0.05); flame.userData.noInk = true; g.add(flame);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 8, 40), unlit(0xffd23f, { toneMapped: false, transparent: true })); ring.rotation.x = Math.PI / 2; ring.position.set(0.45, 1.86, -0.05); ring.userData.noInk = true; ring.visible = false; g.add(ring);
  const tea = new THREE.Group(); tea.position.set(1.2, 1.23, -0.05); g.add(tea);
  const cups = []; for (let i = 0; i < 3; i++) { const c = new THREE.Group(); c.position.set(-0.18 + i * 0.18, 0, 0.1); tea.add(c); c.add(cyl(0.065, 0.05, 0.2, std(0xf4f0e6, { transparent: true, opacity: 0.95 }), 0, 0.1, 0, 12)); c.add(cyl(0.062, 0.05, 0.12, std(0xc89a6a), 0, 0.07, 0, 12)); for (let j = 0; j < 4; j++) c.add(mesh(new THREE.SphereGeometry(0.016, 6, 4), std(0x2a1a10), Math.sin(j * 2) * 0.03, 0.025, Math.cos(j * 2) * 0.03)); c.add(cyl(0.008, 0.008, 0.16, std(0xff5a8a), 0.02, 0.22, 0, 6)); cups.push(c); }
  tea.add(cyl(0.16, 0.16, 0.5, std(0xe8e4dc), 0.05, 0.25, -0.22, 14));
  // the tip jar (fill 0..1) on the front corner of the counter
  const jar = new THREE.Group(); jar.position.set(1.4, 1.23, 0.5); g.add(jar);
  const glass = cyl(0.17, 0.17, 0.42, std(0xcfeef8, { transparent: true, opacity: 0.4, roughness: 0.1 }), 0, 0.21, 0, 18); glass.userData.noInk = true; jar.add(glass);
  const fill = new THREE.Group(); jar.add(fill); const bill = std(0x7ac86a), coin = std(0xffd23f, { metalness: 0.3, roughness: 0.4 });
  for (let i = 0; i < 26; i++) { const m = i % 3 ? mesh(new THREE.BoxGeometry(0.12, 0.03, 0.06), bill, Math.sin(i * 2.1) * 0.08, 0.02 + i * 0.016, Math.cos(i * 1.3) * 0.07) : mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 10), coin, Math.sin(i * 2.1) * 0.08, 0.02 + i * 0.016, Math.cos(i * 1.3) * 0.07); m.rotation.set(i, i * 0.5, 0.3 * i); m.userData.noInk = true; fill.add(m); }
  const over = new THREE.Group(); jar.add(over); for (let i = 0; i < 14; i++) { const m = mesh(new THREE.BoxGeometry(0.13, 0.03, 0.06), bill, Math.sin(i * 2.7) * 0.22, 0.42 + (i % 4) * 0.03, Math.cos(i * 1.9) * 0.2); m.rotation.set(i, i * 0.8, 0.4); m.userData.noInk = true; over.add(m); }
  const setJar = (k) => { fill.children.forEach((m, i) => (m.visible = i < Math.round(k * 26))); over.visible = k > 1; over.children.forEach((m, i) => (m.visible = i < Math.round((k - 1) * 28))); };
  setJar(0.1);
  // a step crate behind the counter (she is small)
  g.add(bx(1.4, 1.0, 0.7, wood, 0.0, 0.5, -1.05));
  // the menu board and the name board
  const menu = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.12, 0.06), [wood, wood, wood, wood, std(0xffffff, { map: menuTex() }), wood]); menu.position.set(-1.95, 1.75, 0.35); menu.rotation.y = 0.35; menu.castShadow = true; g.add(menu);
  g.add(bx(0.06, 1.2, 0.06, wood, -1.95, 0.6, 0.35));
  const name = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.7), unlit(0xffffff, { map: boardTex("MEI'S", { bg: "#2ab8b0", fg: "#fff4e8", w: 768, h: 224 }), toneMapped: false })); name.position.set(0, 3.15, 1.12); name.rotation.x = -0.1; name.userData.noInk = true; g.add(name);
  g.userData = { wok: wokG, noodles, flame, ring, cups, sticks, steam, setJar, jar, grill };
  return g;
}

// ------------------------------------------------------------------ lantern strings over the street (instanced, unlit, coloured per lantern)
function lanternStrings(r) {
  const spans = []; for (let x = -96; x <= 96; x += 6.5) { spans.push([V(x, 6.6, -HALF - 2.6), V(x + 4, 6.9, HALF + 2.6)]); spans.push([V(x + 3, 6.8, -HALF - 2.6), V(x - 1.5, 6.5, HALF + 2.6)]); }
  const pts = [], cords = [];
  spans.forEach(([a, b]) => { const n = 9; let prev = null; for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 0.9; if (prev) cords.push(prev, p.clone()); prev = p; if (i > 0 && i < n) pts.push(p.clone().add(V(0, -0.28, 0))); } });
  const cg = new THREE.BufferGeometry().setFromPoints(cords); const cl = new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: 0x2a1e18 })); cl.userData.noInk = true;
  const geo = new THREE.SphereGeometry(0.26, 12, 8); geo.scale(1, 1.18, 1);
  const lm = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: true });
  const inst = new THREE.InstancedMesh(geo, lm, pts.length); inst.userData.noInk = true;
  const base = ["#ff3a2a", "#ff8a2a", "#ffc83a", "#ff5a7a", "#ff6a2a"].map((h) => new THREE.Color(h));
  const cols = pts.map((_, i) => base[(i * 7 + Math.floor(r() * 3)) % base.length]), m4 = new THREE.Matrix4();
  pts.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); inst.setMatrixAt(i, m4); inst.setColorAt(i, cols[i]); });
  const tmp = new THREE.Color(), dim = new THREE.Color(0x7a5a6a);
  // k: 0..1 how lit (with an optional wave along the street: on up to x < waveX), level: brightness
  const light = (level = 1, waveX = Infinity, off = 0) => { pts.forEach((p, i) => { const on = p.x < waveX && ((i * 37) % 100) / 100 >= off; tmp.copy(on ? cols[i] : dim).multiplyScalar(on ? level : 1); inst.setColorAt(i, tmp); }); inst.instanceColor.needsUpdate = true; };
  const g = new THREE.Group(); g.add(cl, inst); g.userData = { light, pts }; return g;
}

// ------------------------------------------------------------------ the street clock (hours: 18 = 6 PM ... 26 = 2 AM)
function streetClock() {
  const g = new THREE.Group(), iron = std(0x2a3a3a);
  g.add(cyl(0.09, 0.12, 3.8, iron, 0, 1.9, 0, 10)); g.add(cyl(0.22, 0.26, 0.3, iron, 0, 0.15, 0, 10));
  const face = new THREE.Group(); face.position.y = 4.3; g.add(face);
  face.add(cyl(0.62, 0.62, 0.26, iron, 0, 0, 0, 28).rotateX(Math.PI / 2));
  const cv = canvas(512, 512), q = cv.getContext("2d"); q.fillStyle = "#fbf4dc"; q.beginPath(); q.arc(256, 256, 250, 0, TAU); q.fill(); q.fillStyle = "#2a2a30";
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; q.save(); q.translate(256 + Math.sin(a) * 205, 256 - Math.cos(a) * 205); q.rotate(a); q.fillRect(-8, -26, 16, 52); q.restore(); }
  const fm = unlit(0xc8bfa8, { map: ctex(cv), toneMapped: false });   // lit from inside, kept under the bloom threshold
  const hands = [];
  for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.56, 32), fm); f.position.z = s * 0.135; if (s < 0) f.rotation.y = Math.PI; f.userData.noInk = true; face.add(f);
    const hh = new THREE.Group(), mh = new THREE.Group(); hh.position.z = mh.position.z = s * 0.15; face.add(hh, mh);
    const hm = std(0x1d1b1f); const a = bx(0.06, 0.3, 0.02, hm, 0, 0.13, 0), b = bx(0.04, 0.46, 0.02, hm, 0, 0.2, 0); a.userData.noInk = b.userData.noInk = true; hh.add(a); mh.add(b); hands.push([hh, mh, s]); }
  g.userData = { set(h) { const hr = ((h % 12) + 12) % 12, mn = (h % 1) * 60; hands.forEach(([hh, mh, s]) => { hh.rotation.z = -s * (hr / 12) * TAU; mh.rotation.z = -s * (mn / 60) * TAU; }); } };
  return g;
}

// ------------------------------------------------------------------ the tiny crowd (for the wide shots): instanced bodies and heads
function tinyCrowd(n) {
  const body = new THREE.CapsuleGeometry(0.22, 0.55, 4, 10); body.translate(0, 0.5, 0);
  const head = new THREE.SphereGeometry(0.2, 12, 8); head.translate(0, 1.18, 0);
  const B = new THREE.InstancedMesh(body, std(0xffffff), n), Hh = new THREE.InstancedMesh(head, std(0xf6f4ef), n);
  B.castShadow = Hh.castShadow = true; B.userData.noInk = Hh.userData.noInk = true;
  const pal = ["#3ec5ff", "#ff5a8a", "#5cf28a", "#ffd23f", "#c77dff", "#ff8a3a", "#f2f2f2", "#2a5a9a", "#c8323a", "#2ab8b0"].map((h) => new THREE.Color(h));
  for (let i = 0; i < n; i++) B.setColorAt(i, pal[i % pal.length]);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
  let used = 0;
  const g = new THREE.Group(); g.add(B, Hh);
  g.userData = {
    n, begin() { used = 0; },
    put(x, z, { y = 0, sc = 1, ry = 0, bob = 0, col = -1 } = {}) { if (used >= n) return; e.set(0, ry, 0); q.setFromEuler(e); s.setScalar(sc); m4.compose(V(x, y + Math.abs(Math.sin(bob)) * 0.06, z), q, s); B.setMatrixAt(used, m4); Hh.setMatrixAt(used, m4); if (col >= 0) B.setColorAt(used, pal[col % pal.length]); used++; },
    end() { for (let i = used; i < n; i++) { m4.makeScale(0, 0, 0); B.setMatrixAt(i, m4); Hh.setMatrixAt(i, m4); } B.count = n; B.instanceMatrix.needsUpdate = Hh.instanceMatrix.needsUpdate = true; if (B.instanceColor) B.instanceColor.needsUpdate = true; B.computeBoundingSphere(); Hh.computeBoundingSphere(); },
  };
  return g;
}

// ------------------------------------------------------------------ the set
export async function createNightMarket() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 3000);
  const sun = new THREE.DirectionalLight(0xffd0a0, 1.4); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.05;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 700; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x4a3a4a, 0.25), amb = new THREE.AmbientLight(0xfff4e8, 0.6); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0x2a2a50, 140, 600);
  // warm light from the two stalls of the story and down the street (fixed count, so the shaders never recompile)
  const warm = [[GUS.clone().add(V(0, 3.6, 2.4)), 0xffb060, 18], [MEI.clone().add(V(0, 3.6, -2.4)), 0xffc070, 16], [V(-14, 5.5, 0), 0xff9a50, 26], [V(14, 5.5, 0), 0xff9a50, 26]].map(([p, c, d]) => { const l = new THREE.PointLight(c, 0, d, 1.4); l.position.copy(p); scene.add(l); return l; });
  const world = new THREE.Group(); scene.add(world); world.add(ground());
  const r = rng(808);
  // ---- shopfronts on both sides
  const shops = []; let k = 0;
  for (const side of [-1, 1]) { let x = -110; while (x < 110) { const w = 5 + r() * 4, d = 8, f = 2 + Math.floor(r() * 3); const s = shopfront(r, w, d, f, side, k++); s.position.set(x + w / 2, 0, side * (9.2 + d / 2)); s.rotation.y = side > 0 ? Math.PI : 0; world.add(s); shops.push(s); x += w + 0.15; } }
  // and a far skyline of taller blocks beyond
  for (let i = 0; i < 70; i++) { const side = i % 2 ? 1 : -1, x = -150 + (i / 70) * 300 + r() * 6, h = 14 + r() * 26, w = 8 + r() * 8; const b = bx(w, h, 10, std([0x4a4a6a, 0x5a5070, 0x3a4a6a, 0x6a5a7a][i % 4]), x, h / 2, side * (32 + r() * 30)); b.userData.noInk = true; b.castShadow = false; world.add(b); }
  // ---- the stalls along both sides of the street (leaving room for the two of the story)
  const stalls = [];
  for (const side of [-1, 1]) for (let x = -96; x <= 96; x += 6.2) { if (Math.abs(x - (side < 0 ? GUS.x : MEI.x)) < 5) continue; const s = stall(r, stalls.length); s.position.set(x + (r() - 0.5) * 0.6, 0, side * (HALF + 0.9)); s.rotation.y = side > 0 ? Math.PI : 0; world.add(s); stalls.push(s); }
  const gus = gusStall(); gus.position.copy(GUS); world.add(gus);
  const mei = meiCart(); mei.position.copy(MEI); mei.rotation.y = Math.PI; world.add(mei);
  // ---- lanterns, the street clock, poles at the ends of the strings
  const lan = lanternStrings(r); world.add(lan);
  for (let x = -96; x <= 100; x += 6.5) for (const s of [-1, 1]) { const p = bx(0.12, 7.2, 0.12, std(0x3a2a2a), x + (s < 0 ? 0 : 4), 3.6, s * (HALF + 2.6)); p.castShadow = false; world.add(p); }
  const clock = streetClock(); clock.position.copy(CLOCK); world.add(clock);
  const tiny = tinyCrowd(520); scene.add(tiny);
  // a few planters and benches for scale
  for (let x = -90; x <= 90; x += 13) for (const s of [-1, 1]) { const b = bx(1.8, 0.42, 0.5, std(0x8a5a3a), x + 3, 0.42, s * (HALF + 3.4)); world.add(b); world.add(bx(0.1, 0.42, 0.4, std(0x2a2a30), x + 2.3, 0.21, s * (HALF + 3.4)), bx(0.1, 0.42, 0.4, std(0x2a2a30), x + 3.7, 0.21, s * (HALF + 3.4))); }

  // ---- moods: dusk (6 PM, the sun going down), night (deep blue, every lantern lit), late (2 AM: cooler, fewer lanterns)
  let mood = null; const sunDir = new THREE.Vector3(), skyCache = {};
  const M = {
    dusk: { sky: "sunset", az: 0.2, el: 0.12, sun: [0xffb070, 1.35], hemi: [0xc8a8d8, 0.25], amb: 0.52, fog: 0xd8a0a0, lan: 0.65, warm: 0.35, win: [0xffe2a0, 0.55], signs: 0.75 },
    night: { sky: "night", az: 2.3, el: 0.6, sun: [0x9ab0ff, 0.55], hemi: [0x5a6ab8, 0.42], amb: 0.3, fog: 0x1a2048, lan: 1.0, warm: 1.0, win: [0xffd890, 1.0], signs: 1.0 },
    late: { sky: "night", az: 2.6, el: 0.5, sun: [0x8aa0ff, 0.5], hemi: [0x4a5aa8, 0.38], amb: 0.26, fog: 0x141a3c, lan: 0.85, warm: 0.8, win: [0xffd890, 0.7], signs: 0.8, off: 0.25 },
  };
  const winOn = new THREE.Color(), winOff = new THREE.Color(0x3a4a6a), winMats = [];
  shops.forEach((s) => s.userData.wins.forEach(([m, rr]) => { const mm = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: true }); m.material = mm; winMats.push([mm, rr]); }));
  function setMood(m, o = {}) {
    mood = m; const c = M[m], az = o.az ?? c.az, el = o.el ?? c.el;
    sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const key = c.sky + az.toFixed(2) + el.toFixed(2); scene.background = skyCache[key] ||= paintedSky(c.sky, { az, el }); scene.backgroundIntensity = 1;
    sun.color.set(c.sun[0]); sun.intensity = o.sunI ?? c.sun[1]; hemi.color.set(c.hemi[0]); hemi.intensity = c.hemi[1]; amb.intensity = c.amb; scene.fog.color.set(c.fog);
    const lanK = o.lan ?? c.lan; lan.userData.light(lanK, o.waveX ?? Infinity, o.off ?? c.off ?? 0);
    warm.forEach((l, i) => (l.intensity = (o.warm ?? c.warm) * [10, 8, 50, 50][i]));
    winOn.set(c.win[0]); winMats.forEach(([mm, rr]) => { const lit = rr > (m === "dusk" ? 0.55 : m === "late" ? 0.6 : 0.25) || rr === 2; mm.color.copy(lit ? winOn : winOff).multiplyScalar(lit ? c.win[1] : 1); });
    shops.forEach((s) => s.userData.sign.material.color.setScalar(c.signs));
  }
  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 300); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  setMood("night"); focus(V(0, 0, 0)); clock.userData.set(18);
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.55, radius: 0.5, threshold: 0.88 }, post: {} };
  return { ...set, set, sun, hemi, amb, setMood, focus, sunDir, gus, mei, lan, clock, tiny, stalls, shops, warm, get mood() { return mood; } };
}
