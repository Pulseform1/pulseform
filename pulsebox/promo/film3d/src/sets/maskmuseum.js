// MASK MUSEUM: the low-poly world of FOUR KEYS (flat-shaded facets and small texel-sharp textures, see
// films/four-keys/lowlook.js). Heist Crew's Night Museum
// (public/games/heist-crew.html MAPS[2]: galleries, a hall with blinking laser grids, cameras, guards and the treasury
// vault with THE GOLDEN MASK) rebuilt as a bright low-poly dollhouse: four rooms in a row, open at the front, no ceiling,
// so the camera can look in like the game's top-down view. Left to right:
//   GALLERY 2 (x -40..-24, pressure switch 2), GALLERY 1 (x -24..-8, pressure switch 1), the LASER HALL (x -8..8, laser
//   posts, a wall camera) and the TREASURY (x 8..24, the vault door in the back wall, the golden mask behind it).
// Outside, far to the left (x around -100): a dusk street with the museum's front steps and columns and the crew's
// van (the game's van says PLUMBING on the side). Shared pieces the film fills each frame: smoke puffs, laser beams,
// camera cones, the switch pads, the vault door, the mask, a noisemaker.
import * as THREE from "three";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";
import { paintedSky } from "./celshade.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.65, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);   // sits on y
const cyl = (r, h, mat, x = 0, y = 0, z = 0, seg = 8) => mesh(new THREE.CylinderGeometry(r, r, h, seg), mat, x, y + h / 2, z);
let ramp = null;
const softRamp = () => { if (ramp) return ramp; const N = 64, d = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { const x = i / (N - 1), k = Math.min(1, Math.max(0, (x - 0.4) / 0.26)), s = k * k * (3 - 2 * k), v = Math.round(255 * (0.46 + 0.5 * s + 0.04 * Math.max(0, (x - 0.75) / 0.25))); d.set([v, v, v, 255], i * 4); }
  ramp = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true; return ramp; };
const toonTex = (t, o = {}) => new THREE.MeshToonMaterial({ map: t, gradientMap: softRamp(), ...o });
const glowM = (rgb) => new THREE.SpriteMaterial({ map: glowTex(rgb), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });

// a sign: outlined letters on a board (canvas, kept sharp)
export function signMat(text, bg, fg = "#ffffff", w = 1024, h = 256, px = 150, font = "'Luckiest Guy', sans-serif", stroke = "#1d1b1f", lw = 0.16) {
  const c = canvas(w, h), g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, h * 0.86, w, h * 0.14);
  g.font = `400 ${px}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * lw; g.strokeStyle = stroke; g.strokeText(text, w / 2, h * 0.5); g.fillStyle = fg; g.fillText(text, w / 2, h * 0.5);
  return toonTex(ctex(c));
}
// floor textures: planks, tiles, checker
function floorTex(kind) {
  const c = canvas(128, 128), g = c.getContext("2d"); g.scale(0.25, 0.25);
  if (kind === "wood") { const cols = ["#c8844a", "#bb7a42", "#d08e52"]; for (let r = 0; r < 8; r++) { const off = (r % 2) * 128; for (let k = -1; k < 3; k++) { g.fillStyle = cols[(r + k + 3) % 3]; g.fillRect(off + k * 256, r * 64, 256, 64); g.fillStyle = "#9a5e30"; g.fillRect(off + k * 256, r * 64, 4, 64); } g.fillStyle = "#9a5e30"; g.fillRect(0, r * 64, 512, 4); } }
  else if (kind === "tile") { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#b9c0d2" : "#cdd3e2"; g.fillRect(i * 128, j * 128, 128, 128); } g.strokeStyle = "#8f97ab"; g.lineWidth = 5; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); } }
  else if (kind === "vault") { g.fillStyle = "#5a4a78"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = "#6a5a8c"; g.fillRect(i * 256 + 14, j * 256 + 14, 228, 228); g.fillStyle = "#ffd23f"; for (const [u, v] of [[30, 30], [210, 30], [30, 210], [210, 210]]) g.fillRect(i * 256 + u, j * 256 + v, 16, 16); } }
  else if (kind === "checker") { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#2f8a8a" : "#e8e2d0"; g.fillRect(i * 128, j * 128, 128, 128); } }
  else if (kind === "street") { g.fillStyle = "#4a4e62"; g.fillRect(0, 0, 512, 512); g.fillStyle = "#555a70"; for (let i = 0; i < 40; i++) g.fillRect((i * 97) % 512, (i * 211) % 512, 10, 6); }
  else if (kind === "walk") { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#cfd2dc" : "#dfe2ea"; g.fillRect(i * 128, j * 128, 128, 128); } g.strokeStyle = "#a8acba"; g.lineWidth = 6; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); } }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; return t;
}
// a wall texture (64 px, texel sharp, tinted by the wall colour): panels, a dado rail, a darker lower half
function wallTex() {
  const c = canvas(64, 64), g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#e6e6e6"; g.fillRect(0, 44, 64, 20);
  g.fillStyle = "#cfcfcf"; g.fillRect(0, 42, 64, 3); g.fillStyle = "#f4f4f4"; g.fillRect(0, 41, 64, 1); g.fillStyle = "#d8d8d8"; g.fillRect(0, 0, 2, 41); g.fillRect(31, 46, 2, 18);
  g.fillStyle = "#f0f0f0"; for (let i = 0; i < 6; i++) g.fillRect(8 + (i * 23) % 50, 6 + (i * 13) % 30, 6, 2);
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; return t;
}
// a painting: a little blocky picture on a canvas
function paintTex(kind) {
  const c = canvas(64, 48), g = c.getContext("2d"); g.scale(0.25, 0.25);
  if (kind === 0) { g.fillStyle = "#7ac8ff"; g.fillRect(0, 0, 256, 192); g.fillStyle = "#4fb846"; g.fillRect(0, 120, 256, 72); g.fillStyle = "#3a9a3a"; g.fillRect(40, 70, 60, 60); g.fillRect(150, 50, 80, 80); g.fillStyle = "#ffd23f"; g.fillRect(190, 18, 40, 40); }
  else if (kind === 1) { g.fillStyle = "#ffcf9a"; g.fillRect(0, 0, 256, 192); g.fillStyle = "#e85a3a"; g.fillRect(80, 40, 96, 96); g.fillStyle = "#1d1b1f"; g.fillRect(100, 70, 16, 16); g.fillRect(140, 70, 16, 16); g.fillRect(108, 106, 40, 8); g.fillStyle = "#6a3a22"; g.fillRect(76, 30, 104, 22); }
  else if (kind === 2) { g.fillStyle = "#2a3a78"; g.fillRect(0, 0, 256, 192); g.fillStyle = "#ffd23f"; for (let i = 0; i < 12; i++) g.fillRect((i * 53) % 240, (i * 37) % 120, 8, 8); g.fillStyle = "#fff4c0"; g.fillRect(170, 30, 44, 44); g.fillStyle = "#1a2450"; g.fillRect(0, 140, 256, 52); }
  else { g.fillStyle = "#ffe8f0"; g.fillRect(0, 0, 256, 192); g.fillStyle = "#ff6fae"; g.fillRect(40, 40, 70, 110); g.fillStyle = "#3ec5ff"; g.fillRect(120, 70, 50, 80); g.fillStyle = "#ffd23f"; g.fillRect(180, 30, 40, 120); }
  return toonTex(ctex(c));
}

export const ROOMS = { g2: [-40, -24], g1: [-24, -8], hall: [-8, 8], vault: [8, 24] };
export const BACK = -7, FRONT = 7, WALLH = 5.2;

export function createMaskMuseum() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 2000);
  const sun = new THREE.DirectionalLight(0xfff2e0, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x8a6a5a, 0.85), amb = new THREE.AmbientLight(0xfff4ec, 0.6); scene.add(hemi, amb);
  // the alarm light: a red wash that pulses (0 = off)
  const red = new THREE.PointLight(0xff2a3a, 0, 60, 1.2); red.position.set(0, 9, 4); scene.add(red);
  const skyDusk = paintedSky("sunset", { az: -2.2, el: 0.12 }); scene.background = skyDusk; scene.fog = new THREE.Fog(0xe8a0b0, 30, 150);
  const sunDir = V(0.35, 0.85, 0.45).normalize();
  const world = new THREE.Group(); scene.add(world);
  const keep = [];
  const tm = (kind, rx, rz) => { const t = floorTex(kind); t.repeat.set(rx, rz); const m = toonTex(t); keep.push(m); return m; };

  // ---------------------------------------------------------------- the museum: floors, walls, doorways, trim
  const wallC = { g2: "#2f8a8a", g1: "#b8323e", hall: "#4a5a9a", vault: "#5a3a8a" }, floorK = { g2: "checker", g1: "wood", hall: "tile", vault: "vault" };
  const trim = std("#ffd23f", 0.5), base = std("#f2ead8"), wallTop = std("#2a2f48");
  for (const [k, [x0, x1]] of Object.entries(ROOMS)) {
    const w = x1 - x0, d = FRONT - BACK, cx = (x0 + x1) / 2;
    const fl = mesh(new THREE.BoxGeometry(w, 0.3, d), [std("#8a7a6a"), std("#8a7a6a"), tm(floorK[k], w / 4, d / 4), std("#8a7a6a"), std("#8a7a6a"), std("#8a7a6a")], cx, -0.15, (BACK + FRONT) / 2, false); fl.userData.noInk = true; world.add(fl);
    const wt = wallTex(); wt.repeat.set(w / 2.6, 1); const wm = std(wallC[k], 0.8, { map: wt });
    world.add(bx(w, WALLH, 0.6, wm, cx, 0, BACK - 0.3)); world.add(bx(w, 0.35, 0.7, wallTop, cx, WALLH, BACK - 0.3));
    world.add(bx(w, 0.5, 0.1, base, cx, 0, BACK + 0.05)); world.add(bx(w, 0.14, 0.12, trim, cx, WALLH - 0.6, BACK + 0.05));
  }
  // the grounds round the museum: a stone plaza and a lawn (so nothing looks into the empty sky below the horizon)
  { const pl = mesh(new THREE.BoxGeometry(90, 0.3, 40), tm("walk", 22, 10), -8, -0.45, 0, false); pl.userData.noInk = true; world.add(pl);
    const lawn = mesh(new THREE.BoxGeometry(400, 0.3, 400), std("#5cc84a"), -8, -0.62, 0, false); lawn.userData.noInk = true; world.add(lawn);
    // the outer walls' tops and the building's back block, so the dollhouse reads as one building
    world.add(bx(66, WALLH + 0.6, 1.2, std("#2a2f48"), -8, 0, BACK - 3.4));
    // a low-poly park behind the museum: trees, bushes and paths, so the lawn seen from above isn't flat green
    const lA = std("#3fbf4a"), lB = std("#5ad35a"), lC = std("#2f9e3a"), tr = std("#8a5a32"), path = std("#e8dcc0"), rr = rng(41);
    world.add(bx(70, 0.04, 2.2, path, -8, -0.47, BACK - 6.4)); for (const x of [-30, -8, 14]) world.add(bx(2.2, 0.04, 30, path, x, -0.47, BACK - 22));
    for (let i = 0; i < 70; i++) { const x = -48 + rr() * 80, z = BACK - 8.5 - rr() * 40; if ([-30, -8, 14].some((px) => Math.abs(x - px) < 2.4)) continue; const s = 0.8 + rr() * 0.9, g = new THREE.Group(); g.position.set(x, -0.45, z); g.scale.setScalar(s);
      if (rr() > 0.35) { g.add(mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.0, 5), tr, 0, 1.0, 0)); g.add(mesh(new THREE.IcosahedronGeometry(1.5, 0), rr() > 0.5 ? lA : lC, 0, 2.9, 0)); g.add(mesh(new THREE.IcosahedronGeometry(1.0, 0), lB, 0.4, 3.9, 0.2)); }
      else g.add(mesh(new THREE.IcosahedronGeometry(0.9, 0), rr() > 0.5 ? lC : lA, 0, 0.5, 0)); world.add(g); } }
  // side walls (with a doorway in the middle) at each room boundary
  const sideW = (x, mA, mB) => { const gap = 1.7, dd = FRONT - BACK;
    for (const [z0, z1] of [[BACK, -gap], [gap, FRONT - 2.2]]) { const len = z1 - z0; world.add(bx(0.6, WALLH, len, mA, x, 0, (z0 + z1) / 2)); world.add(bx(0.7, 0.35, len, wallTop, x, WALLH, (z0 + z1) / 2)); }
    world.add(bx(0.6, WALLH - 3.4, gap * 2, mA, x, 3.4, 0)); world.add(bx(0.7, 0.35, gap * 2, wallTop, x, WALLH, 0)); world.add(bx(0.8, 0.2, gap * 2 + 0.4, trim, x, 3.3, 0)); };
  sideW(-40, std(wallC.g2, 0.8)); sideW(-24, std("#7a5a6a", 0.8)); sideW(-8, std("#7a5a6a", 0.8)); sideW(8, std("#6a4a7a", 0.8)); sideW(24, std(wallC.vault, 0.8));

  // ---------------------------------------------------------------- props: paintings, pedestals, ropes, benches, plants
  const frameM = std("#e0a83a", 0.45);
  const painting = (x, z, w, h, kind, y = 2.1, yaw = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; g.add(bx(w + 0.36, h + 0.36, 0.14, frameM, 0, -(h + 0.36) / 2, 0));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paintTex(kind)); p.position.set(0, 0, 0.08); p.userData.noInk = true; g.add(p); world.add(g); return g; };
  painting(-35, BACK + 0.12, 3.0, 2.2, 0, 2.6); painting(-29, BACK + 0.12, 2.2, 2.8, 1, 2.6);
  painting(-20, BACK + 0.12, 2.4, 1.8, 2, 2.6); painting(-12.2, BACK + 0.12, 2.6, 2.0, 3, 2.6);
  const pedM = std("#f2ead8"), pedTop = std("#d8cdb4");
  const pedestal = (x, z, h = 1.2, w = 1.1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(bx(w + 0.2, 0.18, w + 0.2, pedTop)); g.add(bx(w, h, w, pedM, 0, 0.18, 0)); g.add(bx(w + 0.2, 0.14, w + 0.2, pedTop, 0, h + 0.18, 0)); world.add(g); g.userData.top = h + 0.32; return g; };
  // exhibits: a blocky vase, a stone head, a blue gem in a case, a little dino
  const vase = (p, c1, c2) => { const g = new THREE.Group(); g.position.y = p.userData.top; const pts = [[0.0, 0], [0.24, 0], [0.3, 0.08], [0.42, 0.4], [0.36, 0.66], [0.18, 0.82], [0.17, 1.0], [0.27, 1.14], [0.0, 1.14]].map(([r, y]) => new THREE.Vector2(r, y));
    g.add(mesh(new THREE.LatheGeometry(pts, 7), std(c1))); g.add(mesh(new THREE.CylinderGeometry(0.385, 0.42, 0.14, 7), std(c2), 0, 0.5, 0)); g.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 7), std(c2), 0, 1.12, 0)); p.add(g); };
  const bust = (p) => { const g = new THREE.Group(); g.position.y = p.userData.top; const s = std("#cfd4dc"); g.add(bx(0.8, 0.4, 0.5, s)); g.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 6), s, 0, 0.5, 0)); { const hd = mesh(new THREE.IcosahedronGeometry(0.4, 0), s, 0, 0.88, 0); hd.scale.set(0.9, 1.1, 0.95); g.add(hd); } g.add(mesh(new THREE.DodecahedronGeometry(0.3, 0), std("#aab0bc"), 0, 1.18, -0.05)); g.add(bx(0.14, 0.1, 0.05, std("#7a808c"), -0.13, 0.75, 0.31)); g.add(bx(0.14, 0.1, 0.05, std("#7a808c"), 0.13, 0.75, 0.31)); p.add(g); };
  const gemCase = (p) => { const g = new THREE.Group(); g.position.y = p.userData.top; const gm = mesh(new THREE.OctahedronGeometry(0.34), std("#3ec5ff", 0.2, { emissive: "#1a6aa8", emissiveIntensity: 0.3 }), 0, 0.5, 0); g.add(gm);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.0, 0.95), new THREE.MeshBasicMaterial({ color: "#cfefff", transparent: true, opacity: 0.18, depthWrite: false })); glass.position.y = 0.5; glass.userData.noInk = true; g.add(glass); g.add(bx(1.0, 0.06, 1.0, trim, 0, 1.0, 0)); p.add(g); };
  const dino = (x, z, s = 1, yaw = 0.5) => { const g = new THREE.Group(), m = std("#7ad05a"), m2 = std("#5ab84a"); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = yaw; g.add(bx(2.6, 0.3, 1.4, std("#d8cdb4")));
    g.add(bx(0.4, 1.0, 0.4, m2, -0.5, 0.3, 0.35)); g.add(bx(0.4, 1.0, 0.4, m2, 0.4, 0.3, 0.35)); g.add(bx(0.4, 1.0, 0.4, m2, -0.5, 0.3, -0.35)); g.add(bx(0.4, 1.0, 0.4, m2, 0.4, 0.3, -0.35));
    g.add(bx(1.8, 0.9, 1.0, m, 0, 1.3, 0)); g.add(bx(1.2, 0.4, 0.4, m, -1.4, 1.5, 0)); g.add(bx(0.6, 0.3, 0.3, m, -2.2, 1.6, 0)); g.add(bx(0.5, 1.2, 0.5, m, 0.9, 1.8, 0)); g.add(bx(0.9, 0.6, 0.6, m, 1.2, 2.9, 0));
    g.add(bx(0.1, 0.12, 0.62, std("#1d1b1f"), 1.45, 3.2, 0)); g.add(bx(0.4, 0.1, 0.5, std("#ffffff"), 1.5, 2.95, 0)); world.add(g); return g; };
  const ropeM = std("#d8283a", 0.6), postM = std("#e0a83a", 0.35, { metalness: 0.3 });
  const ropes = (x0, x1, z) => { const n = Math.max(2, Math.round((x1 - x0) / 2.2) + 1); for (let i = 0; i < n; i++) { const x = lerp(x0, x1, i / (n - 1)); world.add(bx(0.4, 0.08, 0.4, postM, x, 0, z)); world.add(cyl(0.07, 0.95, postM, x, 0.08, z, 6)); world.add(bx(0.18, 0.18, 0.18, postM, x, 1.02, z)); }
    for (let i = 0; i < n - 1; i++) { const a = lerp(x0, x1, i / (n - 1)), b = lerp(x0, x1, (i + 1) / (n - 1)); for (let k = 0; k < 6; k++) { const x = lerp(a, b, (k + 0.5) / 6), sag = Math.sin((k + 0.5) / 6 * Math.PI) * 0.2; world.add(bx((b - a) / 6 + 0.02, 0.09, 0.09, ropeM, x, 0.98 - sag, z)); } } };
  const bench = (x, z, yaw = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; const w = std("#6a4228"); for (const sx of [-0.9, 0.9]) g.add(bx(0.16, 0.5, 0.6, std("#2a2a34"), sx, 0, 0)); g.add(bx(2.2, 0.16, 0.7, w, 0, 0.5, 0)); world.add(g); return g; };
  const plant = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.add(mesh(new THREE.CylinderGeometry(0.45, 0.34, 0.7, 6), std("#e8643c"), 0, 0.35, 0)); g.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 6), std("#c8502c"), 0, 0.76, 0));
    g.add(mesh(new THREE.IcosahedronGeometry(0.62, 0), std("#3fbf4a"), 0, 1.25, 0)); g.add(mesh(new THREE.IcosahedronGeometry(0.42, 0), std("#5ad35a"), 0.12, 1.8, 0.05)); world.add(g); return g; };
  // gallery 2 (switch 2): the dino, a bust, a vase, a bench, ropes and plants at the front
  dino(-35.5, -3.6, 1.0, 0.35); { const p = pedestal(-28.5, -4.6); bust(p); } { const p = pedestal(-26, -1.2, 1.0, 0.9); vase(p, "#ff8a3a", "#2a3a78"); }
  ropes(-38.4, -35.4, -0.6); bench(-37.2, 5.0, 0.1); plant(-38.5, 5.6, 1.0); plant(-25.6, 5.8, 0.9);
  // gallery 1 (switch 1): pedestals with a gem case and vases, a bench, ropes
  { const p = pedestal(-21, -4.6); gemCase(p); } { const p = pedestal(-11, -4.6); vase(p, "#3ec5ff", "#ffd23f"); } { const p = pedestal(-18.5, 4.6, 0.9, 0.9); vase(p, "#ff6fae", "#ffffff"); }
  bench(-22.0, 5.2, -0.1); ropes(-23, -19.5, -2.2); plant(-9.4, 5.9, 0.9); plant(-22.8, 6.0, 0.8);
  // the laser hall: posts at the front and boxes on the back wall, the beams between (the film switches them)
  const lzX = [-4, 0, 4], emM = std("#3a3f52"), lensM = std("#ff3048", 0.3, { emissive: "#ff2a3a", emissiveIntensity: 0.6 });
  const beams = [];
  for (const x of lzX) { world.add(bx(0.7, 2.4, 0.7, emM, x, 0, 4.6)); world.add(bx(0.8, 0.2, 0.8, std("#ffd23f"), x, 2.4, 4.6)); world.add(bx(0.7, 2.4, 0.4, emM, x, 0.2, BACK + 0.2));
    for (const y of [0.7, 1.6]) { world.add(bx(0.2, 0.2, 0.1, lensM, x, y - 0.1, 4.22)); world.add(bx(0.2, 0.2, 0.1, lensM, x, y - 0.1, BACK + 0.42));
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 4.6 - BACK - 0.6), new THREE.MeshBasicMaterial({ color: "#ff3a4a", toneMapped: false })); b.position.set(x, y, (4.6 + BACK) / 2 + 0.05); b.userData.noInk = true; world.add(b);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 4.6 - BACK - 0.6), new THREE.MeshBasicMaterial({ color: "#ff3a4a", transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false })); gl.position.copy(b.position); gl.userData.noInk = true; world.add(gl);
      beams.push({ x, b, gl }); } }
  const setLasers = (on) => beams.forEach((l, i) => { const v = typeof on === "function" ? on(l.x, i) : on; l.b.visible = l.gl.visible = !!v; });
  plant(-7.0, 6.0, 0.8); plant(7.0, 6.0, 0.8); bench(-1.0, 6.2, 0);
  // cameras: a blocky wall camera with a translucent sight cone (the film sweeps / jams them)
  const camsL = [];
  const mkCam = (x, y, z, yaw) => { const g = new THREE.Group(); g.position.set(x, y, z); world.add(g); g.add(bx(0.3, 0.5, 0.3, std("#2a2f48"), 0, -0.25, 0));
    const head = new THREE.Group(); head.position.set(0, -0.3, 0.25); g.add(head); head.add(mesh(new THREE.BoxGeometry(0.55, 0.45, 0.9), std("#e8ecf4"), 0, 0, 0.3)); head.add(mesh(new THREE.BoxGeometry(0.4, 0.34, 0.12), std("#1d1b1f"), 0, 0, 0.78));
    const led = mesh(new THREE.BoxGeometry(0.1, 0.1, 0.05), new THREE.MeshBasicMaterial({ color: "#ff3048", toneMapped: false }), 0.16, 0.14, 0.76); led.userData.noInk = true; head.add(led);
    const len = 9, cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, len, 10, 1, true), new THREE.MeshBasicMaterial({ color: "#ffe066", transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    cone.geometry.translate(0, -len / 2, 0); cone.rotation.x = -Math.PI / 2; cone.position.z = 0.8; cone.userData.noInk = true; head.add(cone);
    head.rotation.set(0.55, yaw, 0); const c = { g, head, led, cone, yaw0: yaw }; camsL.push(c); return c; };
  mkCam(0, WALLH - 0.4, BACK + 0.3, 0); mkCam(-16, WALLH - 0.4, BACK + 0.3, 0.3); mkCam(16, WALLH - 0.4, BACK + 0.3, -0.5);
  const setCams = (t, off = 0) => camsL.forEach((c, i) => { c.head.rotation.y = c.yaw0 + Math.sin(t * 0.7 + i * 1.7) * 0.6; const o = typeof off === "function" ? off(i) : off; c.cone.visible = !o; c.led.material.color.set(o ? "#555a66" : "#ff3048"); });

  // the dollhouse's front edge: a low cream ledge with gold trim and flower boxes (fills the bottom of the room shots)
  { const ledge = std("#efe6d2", 0.8), petals = ["#ff5a6e", "#ffd23f", "#ff8fd0", "#ffffff", "#3ec5ff"].map((c) => std(c, 0.5)), soil = std("#5a3a20"), leaf = std("#2f9e3a");
    world.add(bx(64.6, 0.55, 0.7, ledge, -8, 0, FRONT + 0.35)); world.add(bx(64.8, 0.1, 0.8, trim, -8, 0.55, FRONT + 0.35));
    for (let x = -38.5, i = 0; x < 24; x += 3.1, i++) { world.add(bx(1.6, 0.36, 0.56, std("#8a5a32"), x, 0.65, FRONT + 0.35)); world.add(bx(1.44, 0.06, 0.44, soil, x, 1.0, FRONT + 0.35));
      for (let k = 0; k < 3; k++) { world.add(bx(0.07, 0.24, 0.07, leaf, x - 0.48 + k * 0.48, 1.04, FRONT + 0.35)); world.add(mesh(new THREE.IcosahedronGeometry(0.15, 0), petals[(i + k) % 5], x - 0.48 + k * 0.48, 1.36, FRONT + 0.35)); } } }
  // ---------------------------------------------------------------- the switch pads (1 and 2, green when held)
  const pads = [V(-20.4, 0, 1.2), V(-27.6, 0, 1.2)].map((p, i) => { const g = new THREE.Group(); g.position.copy(p); world.add(g);
    g.add(bx(1.9, 0.08, 1.9, std("#2a2f48"))); const top = mesh(new THREE.BoxGeometry(1.6, 0.1, 1.6), std("#3a4460", 0.5), 0, 0.12, 0); g.add(top);
    const cv = canvas(256, 256), gg = cv.getContext("2d"); gg.font = "400 190px Bungee, sans-serif"; gg.textAlign = "center"; gg.textBaseline = "middle"; gg.lineWidth = 16; gg.strokeStyle = "#1d1b1f"; gg.lineJoin = "round"; gg.strokeText(String(i + 1), 128, 140); gg.fillStyle = "#ffffff"; gg.fillText(String(i + 1), 128, 140);
    const num = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: ctex(cv), transparent: true, depthWrite: false })); num.rotation.x = -Math.PI / 2; num.position.y = 0.18; num.userData.noInk = true; g.add(num);
    const gl = new THREE.Sprite(glowM("92,242,138")); gl.scale.setScalar(4.5); gl.position.y = 0.5; gl.visible = false; g.add(gl);
    return { g, top, gl, p }; });
  const setPads = (a, b) => [a, b].forEach((on, i) => { const pd = pads[i], m = pd.top.material.userData.toon || pd.top.material; m.color.set(on ? "#5cf28a" : "#3a4460"); m.emissive && m.emissive.set(on ? "#1a8a3a" : "#000000"); pd.gl.visible = !!on; });

  // ---------------------------------------------------------------- the treasury: the vault door, the alcove, the mask
  const VD = V(16, 0, BACK);
  { const vm = std("#4a3a6a", 0.8); world.add(bx(5.4, WALLH, 0.4, vm, 16, 0, BACK - 3.0)); for (const sx of [-1, 1]) world.add(bx(0.4, WALLH, 2.6, vm, 16 + sx * 2.5, 0, BACK - 1.8)); world.add(bx(5.4, 0.3, 3.0, vm, 16, WALLH - 0.3, BACK - 1.6)); }   // the alcove behind the back wall
  const alcove = new THREE.Group(); alcove.position.set(16, 0, BACK - 1.4); world.add(alcove);
  { alcove.add(bx(4.2, 0.1, 2.0, std("#ffd23f", 0.4))); for (const sx of [-1.4, 1.4]) for (let k = 0; k < 3; k++) alcove.add(bx(0.7, 0.3, 0.35, std("#ffcf2a", 0.3, { metalness: 0.35, emissive: "#a86a00", emissiveIntensity: 0.2 }), sx, 0.1 + k * 0.3, -0.4 + (k % 2) * 0.3)); }
  // the vault door: a thick steel slab with a gold rim and a wheel, hinged on its left edge
  const door = new THREE.Group(); door.position.set(16 - 1.7, 0, BACK + 0.1); world.add(door);
  { const steel = std("#aab4c8", 0.35, { metalness: 0.35 }), dk = std("#7a8498", 0.4, { metalness: 0.3 });
    door.add(bx(3.4, 3.6, 0.5, steel, 1.7, 0.05, 0)); door.add(bx(3.0, 3.2, 0.12, dk, 1.7, 0.25, 0.28));
    for (const [w, h, x, y] of [[3.5, 0.16, 1.7, 3.62], [3.5, 0.16, 1.7, 0.0], [0.16, 3.6, 0.0, 0.05], [0.16, 3.6, 3.4, 0.05]]) door.add(bx(w, h, 0.56, trim, x, y, 0));
    const wheel = new THREE.Group(); wheel.position.set(1.7, 1.9, 0.42); door.add(wheel); const t2 = mesh(new THREE.TorusGeometry(0.62, 0.09, 4, 12), trim); wheel.add(t2);
    for (let i = 0; i < 4; i++) { const s = mesh(new THREE.BoxGeometry(1.3, 0.12, 0.12), trim); s.rotation.z = i * Math.PI / 4; wheel.add(s); } wheel.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 6), trim).rotateX(Math.PI / 2)); door.userData.wheel = wheel;
    for (const y of [0.8, 2.9]) door.add(bx(0.24, 0.5, 0.5, dk, -0.12, y, 0)); }
  // the frame around the door hole in the back wall (painted on: the wall itself is cut by covering with the door)
  world.add(bx(4.2, 0.4, 0.8, trim, 16, 3.75, BACK)); for (const sx of [-1, 1]) world.add(bx(0.4, 3.8, 0.8, trim, 16 + sx * 1.9, 0, BACK));
  const setDoor = (k, wh = 0) => { door.rotation.y = -k * 1.9; door.userData.wheel.rotation.z = wh; };
  // cut the back wall behind the door: rebuild the treasury back wall in three pieces (the room loop made a solid one)
  { const vb = world.children.find((o) => o.isMesh && Math.abs(o.position.x - 16) < 0.01 && Math.abs(o.position.z - (BACK - 0.3)) < 0.01 && o.geometry.parameters.height === WALLH);
    if (vb) { world.remove(vb); const wm = std(wallC.vault, 0.8); world.add(bx(6.3, WALLH, 0.6, wm, 8 + 3.15, 0, BACK - 0.3)); world.add(bx(6.3, WALLH, 0.6, wm, 24 - 3.15, 0, BACK - 0.3)); world.add(bx(3.4, WALLH - 3.6, 0.6, wm, 16, 3.6, BACK - 0.3)); } }
  // the golden mask (THE GOLDEN MASK, the Night Museum's grand prize) on its pedestal in the alcove
  const mask = new THREE.Group(); { const gm = std("#ffcf2a", 0.25, { metalness: 0.5, emissive: "#c88a00", emissiveIntensity: 0.35 }), dk = std("#3a2410");
    { const pl = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.24, 6), gm, 0, -0.02, 0); pl.rotation.x = Math.PI / 2; pl.scale.set(0.95, 1, 1.0); mask.add(pl); } { const br = mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.12, 6), gm, 0, 0.36, 0.02); br.rotation.z = Math.PI / 2; mask.add(br); }
    for (const sx of [-1, 1]) { mask.add(mesh(new THREE.BoxGeometry(0.24, 0.13, 0.05), dk, sx * 0.22, 0.12, 0.13)); mask.add(mesh(new THREE.BoxGeometry(0.16, 0.36, 0.08), std("#ff5a7a", 0.3), sx * 0.58, 0.36, 0)); }
    mask.add(mesh(new THREE.BoxGeometry(0.12, 0.26, 0.1), gm, 0, -0.04, 0.16)); mask.add(mesh(new THREE.BoxGeometry(0.34, 0.07, 0.05), dk, 0, -0.32, 0.13)); mask.add(mesh(new THREE.BoxGeometry(0.2, 0.2, 0.06), std("#3ec5ff", 0.2, { emissive: "#1a6aa8", emissiveIntensity: 0.4 }), 0, 0.38, 0.14));
    const gl = new THREE.Sprite(glowM("255,200,90")); gl.scale.setScalar(3.4); gl.position.z = -0.2; mask.add(gl); mask.userData.glow = gl; }
  scene.add(mask);
  const maskPed = new THREE.Group(); maskPed.position.set(16, 0, BACK - 1.6); world.add(maskPed); maskPed.add(bx(1.2, 1.3, 1.0, std("#f2ead8"))); maskPed.add(bx(1.4, 0.14, 1.2, trim, 0, 1.3, 0));
  const MASK_HOME = V(16, 2.15, BACK - 1.55);
  // treasury props at the front: ropes, plants, a gold bar stack
  ropes(10, 14, 3.6); ropes(18, 22, 3.6); plant(9.4, 6.0, 0.9); plant(22.6, 6.0, 0.9);
  { const p = pedestal(22, -4.2, 1.0, 1.0); vase(p, "#ffd23f", "#5a3a8a"); }

  // ---------------------------------------------------------------- outside: the dusk street, the museum's front, the van
  const OUT = V(-100, 0, 0);
  const out = new THREE.Group(); out.position.copy(OUT); world.add(out);
  { const st = mesh(new THREE.BoxGeometry(80, 0.2, 14), tm("street", 20, 3.5), 0, -0.1, 6, false); st.userData.noInk = true; out.add(st);
    const wk = mesh(new THREE.BoxGeometry(80, 0.4, 8), tm("walk", 20, 2), 0, 0, -5, false); wk.userData.noInk = true; out.add(wk);
    out.add(bx(80, 0.42, 0.4, std("#b8bcc8"), 0, -0.2, -1.0));
    // the near side of the street: a kerb, a pavement, low hedges and planters (fills the bottom of the street shots)
    { const wk2 = mesh(new THREE.BoxGeometry(80, 0.4, 6), tm("walk", 20, 1.5), 0, 0, 16, false); wk2.userData.noInk = true; out.add(wk2); out.add(bx(80, 0.42, 0.4, std("#b8bcc8"), 0, -0.2, 13.1));
      for (let x = -38; x < 40; x += 3.2) { out.add(bx(2.6, 0.9, 1.0, std(x % 2 ? "#3fbf4a" : "#5ad35a"), x, 0.2, 17.6)); } }
    for (let x = -38; x < 40; x += 4) if (Math.abs(x) > 6) out.add(bx(2.2, 0.04, 0.3, std("#ffd23f"), x, 0, 6));
    // a zebra crossing from the museum steps across the street (fills the bottom of the street shots)
    { const zm = std("#f4f1ea"); for (let x = -4.9; x < 5; x += 1.4) out.add(bx(0.8, 0.05, 11.4, zm, x, 0, 6)); }
    const grass = mesh(new THREE.BoxGeometry(160, 0.2, 160), std("#5cc84a"), 0, -0.3, -60, false); grass.userData.noInk = true; out.add(grass);
    // the museum front: steps, columns, a stepped roof, the big doors, a banner on each side
    const stone = std("#efe6d2", 0.8), stone2 = std("#d8ccb2", 0.8);
    for (let k = 0; k < 3; k++) out.add(bx(22 - k * 1.2, 0.35, 3 - k * 0.7, k % 2 ? stone2 : stone, 0, 0.2 + k * 0.35, -9.3 - k * 0.35));
    out.add(bx(26, 9, 10, std("#f6efe0", 0.8), 0, 0, -16)); out.add(bx(27, 0.8, 11, stone2, 0, 9, -16));
    for (let k = 0; k < 4; k++) out.add(bx(24 - k * 5.4, 1.0, 10, k % 2 ? stone2 : stone, 0, 9.8 + k, -16));
    for (let i = 0; i < 6; i++) { const x = -10 + i * 4; out.add(bx(1.4, 0.4, 1.4, stone2, x, 1.25, -9.8)); out.add(bx(1.0, 6.9, 1.0, stone, x, 1.65, -9.8)); out.add(bx(1.4, 0.4, 1.4, stone2, x, 8.55, -9.8)); }
    out.add(bx(4.4, 5, 0.3, std("#6a4228"), 0, 1.25, -10.9)); out.add(bx(0.2, 5, 0.34, std("#4a2e1a"), 0, 1.25, -10.88)); for (const sx of [-0.6, 0.6]) out.add(bx(0.3, 0.3, 0.4, trim, sx, 3.4, -10.7));
    for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 5.6), signMat("", "#5a3a8a")); b.position.set(sx * 8, 5.0, -10.3); b.userData.noInk = true; out.add(b); out.add(bx(2.7, 0.2, 0.3, trim, sx * 8, 7.8, -10.3));
      const m = mask.clone(); m.userData.glow = null; m.children.forEach((c) => { if (c.isSprite) c.visible = false; }); m.scale.setScalar(1.2); m.position.set(sx * 8, 5.2, -10.1); out.add(m); }
    // lamps, trees, hedges, a hydrant, a bin
    const lampM = std("#2a2f48"), bulbM = new THREE.MeshBasicMaterial({ color: "#fff2b0", toneMapped: false });
    for (const x of [-26, -14, 14, 26]) { out.add(bx(0.35, 5.5, 0.35, lampM, x, 0.2, -1.8)); out.add(bx(1.2, 0.25, 0.4, lampM, x + 0.4, 5.6, -1.8)); const b = mesh(new THREE.BoxGeometry(0.6, 0.4, 0.6), bulbM, x + 0.8, 5.35, -1.8); b.userData.noInk = true; out.add(b); const g = new THREE.Sprite(glowM("255,230,150")); g.scale.setScalar(3.2); g.position.set(x + 0.8, 5.2, -1.8); out.add(g); }
    const leafA = std("#3fbf4a"), leafB = std("#5ad35a"), trunk = std("#8a5a32"), r = rng(17);
    const tree = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.add(mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.0, 5), trunk, 0, 1.0, 0));
      if (r() > 0.45) { const a = mesh(new THREE.IcosahedronGeometry(1.5, 0), r() > 0.5 ? leafA : leafB, 0, 2.9, 0); a.rotation.y = r() * 3; g.add(a); const b = mesh(new THREE.IcosahedronGeometry(1.0, 0), r() > 0.5 ? leafB : leafA, 0.4, 3.9, 0.2); g.add(b); }
      else { g.add(mesh(new THREE.ConeGeometry(1.6, 2.4, 6), leafA, 0, 2.6, 0)); g.add(mesh(new THREE.ConeGeometry(1.15, 2.0, 6), leafB, 0, 3.8, 0)); } out.add(g); };
    for (const x of [-34, -20, 20, 34]) tree(x, -7, 1.2); for (let i = 0; i < 26; i++) tree(-60 + r() * 120, -24 - r() * 30, 1 + r() * 0.8);
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) out.add(bx(1.4, 1.0, 1.4, i % 2 ? leafA : leafB, sx * (14.5 + i * 1.45), 0.2, -8.2));
    out.add(cyl(0.3, 0.8, std("#e8412c"), 5.2, 0.2, -1.8, 7)); out.add(cyl(0.36, 0.2, std("#e8412c"), 5.2, 1.0, -1.8, 7));
    // planters with flowers along the kerb, a bin
    const petals = ["#ff5a6e", "#ffd23f", "#ff8fd0", "#ffffff"].map((c) => std(c, 0.5));
    for (const [x, z] of [[-5.2, -1.7], [-8.6, -1.7], [8.4, -1.7], [-12, -1.7]]) { out.add(bx(2.2, 0.7, 1.0, std("#8a5a32"), x, 0.2, z)); out.add(bx(2.0, 0.12, 0.8, std("#5a3a20"), x, 0.9, z)); for (let i = 0; i < 4; i++) { out.add(bx(0.08, 0.35, 0.08, std("#2f9e3a"), x - 0.75 + i * 0.5, 0.95, z)); out.add(mesh(new THREE.IcosahedronGeometry(0.17, 0), petals[i % 4], x - 0.75 + i * 0.5, 1.4, z)); } }
    out.add(bx(0.8, 1.1, 0.8, std("#3a8a5a"), 6.6, 0.2, -1.8)); out.add(bx(0.9, 0.12, 0.9, std("#2a6a42"), 6.6, 1.3, -1.8));
  }
  // the van (the game's: an off-white van with a red stripe and PLUMBING on the side), parked on the street
  const van = new THREE.Group(); van.position.set(-100 + 2, 0, 4.6); world.add(van);
  { const body = std("#ece6d8", 0.6), stripe = std("#ff4d6d"), glassM = std("#2a3048", 0.3), tyre = std("#1d1b1f");
    van.add(bx(7.2, 3.0, 3.2, body, 0, 0.6, 0)); van.add(bx(2.0, 2.0, 3.2, body, 4.4, 0.6, 0)); van.add(bx(0.1, 1.0, 2.8, glassM, 5.42, 1.8, 0)); van.add(bx(1.5, 0.9, 0.1, glassM, 4.4, 1.9, 1.62));
    van.add(bx(9.3, 0.4, 3.26, stripe, 1.05, 1.6, 0)); van.add(bx(0.5, 0.3, 3.0, std("#c8c2b4"), 5.6, 0.7, 0)); van.add(bx(0.3, 0.3, 0.3, new THREE.MeshBasicMaterial({ color: "#fff2b0", toneMapped: false }), 5.5, 1.3, 1.2));
    for (const [x, z] of [[-2.4, 1.6], [2.0, 1.6], [4.4, 1.6], [-2.4, -1.6], [2.0, -1.6], [4.4, -1.6]]) { if (x === 2.0) continue; const w = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 8), tyre, x, 0.62, z); w.rotation.x = Math.PI / 2; van.add(w); van.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.52, 6), std("#c8ccd8"), x, 0.62, z).rotateX(Math.PI / 2)); }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.71), signMat("PLUMBING", "#ece6d8", "#2a3048", 1024, 228, 150, "Bungee, sans-serif", "#ffffff", 0.1)); sign.position.set(-0.5, 2.65, 1.62); sign.userData.noInk = true; van.add(sign);
    // the back doors (they swing open for the getaway)
    const dl = new THREE.Group(), dr = new THREE.Group(); dl.position.set(-3.62, 0.6, 1.6); dr.position.set(-3.62, 0.6, -1.6); van.add(dl, dr);
    dl.add(bx(0.12, 2.9, 1.58, body, 0, 0, -0.79)); dr.add(bx(0.12, 2.9, 1.58, body, 0, 0, 0.79)); dl.add(bx(0.14, 0.8, 1.0, glassM, 0, 1.6, -0.79)); dr.add(bx(0.14, 0.8, 1.0, glassM, 0, 1.6, 0.79));
    van.add(bx(0.1, 2.9, 3.0, std("#3a3f52"), -3.5, 0.6, 0)); van.userData.doors = [dl, dr]; }
  const setVanDoors = (k) => { van.userData.doors[0].rotation.y = -k * 1.6; van.userData.doors[1].rotation.y = k * 1.6; };

  // ---------------------------------------------------------------- smoke puffs, the noisemaker
  const puffT = (() => { const c = canvas(128, 128), g = c.getContext("2d"), hex = (r, a0 = 0) => { const P = []; for (let i = 0; i < 6; i++) { const a = a0 + i * TAU / 6; P.push([64 + Math.cos(a) * r, 64 + Math.sin(a) * r]); } return P; };
    const H = hex(58, Math.PI / 6), tone = ["#ffffff", "#f2f4fa", "#dfe3ee", "#c9cfdf", "#d6dbe8", "#eceff7"];   // six facets, lit from the top left
    for (let i = 0; i < 6; i++) { const a = H[i], b = H[(i + 1) % 6]; g.beginPath(); g.moveTo(64, 64); g.lineTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.closePath(); g.fillStyle = tone[(i + 3) % 6]; g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 1.5; g.stroke(); }
    g.beginPath(); H.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.lineWidth = 4; g.strokeStyle = "#a8b0c4"; g.stroke(); return ctex(c); })();
  const puffGeo = new THREE.BufferGeometry(); puffGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(600 * 3), 3)); puffGeo.setDrawRange(0, 0);
  const puffs = new THREE.Points(puffGeo, new THREE.PointsMaterial({ size: 2.6, map: puffT, alphaTest: 0.5, sizeAttenuation: true, color: "#ffffff" })); puffs.frustumCulled = false; puffs.userData.noInk = true; scene.add(puffs);
  let pk = 0; const puffP = { clear() { pk = 0; puffGeo.setDrawRange(0, 0); }, add(p) { if (pk >= 600) return; puffGeo.attributes.position.setXYZ(pk++, p.x, p.y, p.z); }, done() { puffGeo.attributes.position.needsUpdate = true; puffGeo.setDrawRange(0, pk); }, size(s) { puffs.material.size = s; } };
  const buzzer = new THREE.Group(); { buzzer.add(mesh(new THREE.BoxGeometry(0.5, 0.36, 0.5), std("#c77dff"), 0, 0.18, 0)); buzzer.add(mesh(new THREE.BoxGeometry(0.06, 0.4, 0.06), std("#2a2f48"), 0.14, 0.56, 0.1));
    const l = mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: "#ffe066", toneMapped: false }), 0.14, 0.8, 0.1); l.userData.noInk = true; buzzer.add(l); buzzer.visible = false; scene.add(buzzer); }

  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 150); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.3, radius: 0.5, threshold: 0.93 }, post: {}, sunDir };
  return { ...set, set, sun, hemi, amb, red, focus, world, keep, setLasers, beams, setCams, camsL, pads, setPads, door, setDoor, VD, mask, MASK_HOME, alcove, van, setVanDoors, OUT, puffP, buzzer };
}
