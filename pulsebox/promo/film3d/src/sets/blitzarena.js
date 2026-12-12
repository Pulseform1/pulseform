// BLITZ ARENA: the world of "Last Brick". Brick Blitz (brick-blitz.js) stood up in 3D as a giant neon playfield on a
// synthwave plain at sunset: the game's 1280 x 720 field at S metres per game pixel, upright, with its pink side walls,
// the HUD band along the top (balls left, BOSS / LEVEL, the score), the bricks (the game's own brick faces: hue bricks,
// red explosives with hazard ends, riveted steel, green regenerating, gold, purple power-up bricks; cracks when hurt),
// the paddle (its skins drawn the game's way: Neon and Royal), the ball (and the Fireball), the power-up capsules,
// the CYCLOPS boss (its grey body, two horns, red arcs, the big eye that follows the ball, the lid that droops below
// 30% health, its ring of eight hex orbs), its bolts, blast rings and brick shards. Added around it for the film: the
// game's striped sun, purple mountains and the neon grid floor for real, a bleacher with a crowd, and a big scoreboard.
// Game (x, y) maps to world (X, Y) = ((x - 640) * S, (720 - y) * S); the ball plane is z = 0, the camera is at +z.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
export const S = 0.02, GW = 1280, GH = 720, PY = 662, BW = 92, BH = 32, COLS = 12, TOP = 100, ROWH = 38, LEFT = 55, CEIL = 52, WALL = 8;
export const gw = (x, y, z = 0) => V((x - 640) * S, (720 - y) * S, z);
export const SKINS = { neon: ["#5ff3ff", "#ff5fa2"], royal: ["#ffe36e", "#b07cff"] };
export const PU = { M: ["#3ff0ff", "MULTIBALL"], W: ["#b8ff3d", "WIDE PADDLE"], F: ["#ff7a2e", "FIREBALL"], S: ["#b78bff", "SLOW-MO"], L: ["#ff4f7a", "LASERS"], C: ["#3dffa8", "CATCH"], "+": ["#ff5fa2", "EXTRA BALL"] };
export const BPAL = ["#ff4f7a", "#ff9ab8"];
export const hsl = (h, s, l, a = 1) => `hsla(${(h % 360 + 360) % 360},${s}%,${l}%,${a})`;
export const brickCol = (t, hue) => ({ s: "#b8c4d6", x: "#ff6a2e", r: "#3dffa8", g: "#ffcf2e", p: "#c08bff" }[t] || hsl(hue, 88, 60));
const std = (color, rough = 0.6, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const basic = (o) => new THREE.MeshBasicMaterial(o);
const addGlow = (rgb, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(rgb), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(size); s.userData.noInk = true; s.renderOrder = 6; return s; };
const rgbOf = (hex) => { const c = new THREE.Color(hex); return `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function star(g, x, y, r1, r2, n = 5, a0 = -Math.PI / 2) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = a0 + i * Math.PI / n; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }

// ------------------------------------------------------------------ the game's brick face (brick-blitz.js brickSpr, without its drop shadow)
const CRACKS = [[[.3, 0], [.36, .4], [.28, .66], [.34, 1]], [[.7, 0], [.62, .38], [.72, .6], [.66, 1]], [[.36, .4], [.5, .5], [.62, .38]], [[.02, .55], [.28, .66]], [[.72, .6], [.98, .42]]];
const FACES = {};
export function brickFace(t, hue, hp, max) {
  const key = t + hue + "," + hp + "," + max; if (FACES[key]) return FACES[key];
  const K = 4, c = canvas(BW * K, BH * K), g = c.getContext("2d"); g.scale(K, K);
  const C = { s: ["#f6f9ff", "#98a4b8", "#46505f"], x: ["#ffa066", "#d8361e", "#5a0e0a"], r: ["#b0ffd9", "#16c27a", "#05573a"], g: ["#fff6c4", "#ffc21e", "#9a6400"], p: ["#f8ecff", "#a65cff", "#3a0f8a"] }[t] || [hsl(hue, 95, 74), hsl(hue, 88, 55), hsl(hue, 85, 30)];
  const gd = g.createLinearGradient(0, 0, 0, BH); gd.addColorStop(0, C[0]); gd.addColorStop(0.48, C[1]); gd.addColorStop(1, C[2]);
  g.fillStyle = gd; rr(g, 0, 0, BW, BH, 8); g.fill(); g.save(); rr(g, 0, 0, BW, BH, 8); g.clip();
  if (t === "s") {
    g.strokeStyle = "rgba(255,255,255,.1)"; g.lineWidth = 1; for (let y = 3; y < BH; y += 3) { g.beginPath(); g.moveTo(0, y); g.lineTo(BW, y + 1); g.stroke(); }
    g.fillStyle = "rgba(255,255,255,.28)"; g.beginPath(); g.moveTo(BW * 0.55, 0); g.lineTo(BW * 0.7, 0); g.lineTo(BW * 0.5, BH); g.lineTo(BW * 0.35, BH); g.fill();
    for (const [x, y] of [[8, 8], [BW - 8, 8], [8, BH - 8], [BW - 8, BH - 8]]) { const rg = g.createRadialGradient(x - 1, y - 1, 0.5, x, y, 4); rg.addColorStop(0, "#fff"); rg.addColorStop(1, "#5a6475"); g.fillStyle = rg; g.beginPath(); g.arc(x, y, 3.4, 0, TAU); g.fill(); }
  } else if (t === "x") {
    for (const x0 of [0, BW - 20]) { g.save(); g.beginPath(); g.rect(x0, 0, 20, BH); g.clip(); g.fillStyle = "#ffd21e"; g.fillRect(x0, 0, 20, BH); g.fillStyle = "#1a1010"; for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(x0 + i * 10, BH); g.lineTo(x0 + i * 10 + 5, BH); g.lineTo(x0 + i * 10 + 5 + BH * 0.6, 0); g.lineTo(x0 + i * 10 + BH * 0.6, 0); g.fill(); } g.restore(); }
    const cg = g.createRadialGradient(BW / 2, BH / 2, 1, BW / 2, BH / 2, 13); cg.addColorStop(0, "#fffbd0"); cg.addColorStop(0.45, "#ffb21e"); cg.addColorStop(1, "rgba(255,60,0,0)"); g.fillStyle = cg; g.beginPath(); g.arc(BW / 2, BH / 2, 13, 0, TAU); g.fill();
    g.fillStyle = "#3a0a04"; g.fillRect(BW / 2 - 2, BH / 2 - 8, 4, 10); g.fillRect(BW / 2 - 2, BH / 2 + 4, 4, 4);
  } else if (t === "r") {
    g.strokeStyle = "rgba(255,255,255,.16)"; g.lineWidth = 1.2; for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) { const cx = x * 12 + (y % 2) * 6, cy = y * 11 + 4; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(cx + Math.cos(i * Math.PI / 3) * 6, cy + Math.sin(i * Math.PI / 3) * 6); g.closePath(); g.stroke(); }
    g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(BW / 2 - 9, BH / 2 - 2.5, 18, 5); g.fillRect(BW / 2 - 2.5, BH / 2 - 9, 5, 18);
  } else if (t === "g") {
    star(g, BW / 2, BH / 2 + 1, 11, 4.6); g.fillStyle = "rgba(160,96,0,.55)"; g.fill(); star(g, BW / 2, BH / 2, 11, 4.6); g.fillStyle = "rgba(255,255,255,.75)"; g.fill();
  } else if (t === "p") {
    star(g, BW / 2, BH / 2, 13, 3, 4, 0); g.fillStyle = "#fff"; g.fill(); for (const [x, y] of [[20, 10], [BW - 22, 22], [30, 24], [BW - 30, 9]]) { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); }
  } else if (max >= 2) {
    g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 3; rr(g, 3.5, 3.5, BW - 7, BH - 7, 5); g.stroke(); g.strokeStyle = "rgba(0,0,0,.28)"; g.lineWidth = 1.5; rr(g, 6.5, 6.5, BW - 13, BH - 13, 3); g.stroke();
  }
  const gl = g.createLinearGradient(0, 0, 0, BH * 0.5); gl.addColorStop(0, "rgba(255,255,255,.62)"); gl.addColorStop(1, "rgba(255,255,255,.04)");
  g.fillStyle = gl; rr(g, 3, 2, BW - 6, BH * 0.44, [6, 6, 2, 2]); g.fill(); g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(0, BH - 5, BW, 5);
  if (max - hp > 0) { const n = (max - hp) * 2 + 1; g.lineJoin = "round"; for (const [col, w, o] of [["rgba(0,0,0,.6)", 2.2, 0], ["rgba(255,255,255,.35)", 1, 1]]) { g.strokeStyle = col; g.lineWidth = w; for (const cr of CRACKS.slice(0, n)) { g.beginPath(); cr.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x * BW + o, y * BH + o)); g.stroke(); } } }
  g.restore(); g.strokeStyle = "rgba(255,255,255,.4)"; g.lineWidth = 1.2; rr(g, 0.6, 0.6, BW - 1.2, BH - 1.2, 7.5); g.stroke();
  return (FACES[key] = ctex(c));
}
// the paddle's face (brick-blitz.js drawPaddle): the skin gradient, the glossy top, metal end caps, a white grip
const PADF = {};
function paddleFace(skin) {
  if (PADF[skin]) return PADF[skin]; const s = SKINS[skin], w = 176, h = 20, K = 6, c = canvas(w * K, h * K), g = c.getContext("2d"); g.scale(K, K);
  const cap = 16, gd = g.createLinearGradient(0, 0, w, 0); gd.addColorStop(0, s[1]); gd.addColorStop(0.5, s[0]); gd.addColorStop(1, s[1]);
  g.fillStyle = gd; rr(g, 0, 0, w, h, h / 2); g.fill();
  const vs = g.createLinearGradient(0, 0, 0, h); vs.addColorStop(0, "rgba(255,255,255,.55)"); vs.addColorStop(0.3, "rgba(255,255,255,.04)"); vs.addColorStop(0.62, "rgba(0,0,0,0)"); vs.addColorStop(1, "rgba(0,0,0,.4)");
  g.fillStyle = vs; rr(g, 0, 0, w, h, h / 2); g.fill(); g.strokeStyle = s[0]; g.lineWidth = 1.5; g.stroke();
  for (const sd of [0, 1]) { const cx = sd ? w - cap : 0, cg = g.createLinearGradient(0, 0, 0, h); cg.addColorStop(0, "#f4f6ff"); cg.addColorStop(0.45, "#9098b0"); cg.addColorStop(1, "#353a4e");
    g.fillStyle = cg; rr(g, cx, 0, cap, h, sd ? [2, h / 2, h / 2, 2] : [h / 2, 2, 2, h / 2]); g.fill(); g.fillStyle = s[0]; g.fillRect(sd ? cx + 2 : cx + cap - 5, 3, 3, h - 6); }
  g.fillStyle = "rgba(255,255,255,.9)"; rr(g, w / 2 - 15, h * 0.36, 30, 4, 2); g.fill();
  return (PADF[skin] = ctex(c));
}
// a power-up capsule's face (drawCap): the colour pill with a white sheen, diagonal stripes and the letter
const CAPF = {};
function capFace(t) {
  if (CAPF[t]) return CAPF[t]; const col = PU[t][0], K = 8, c = canvas(56 * K, 28 * K), g = c.getContext("2d"); g.scale(K, K); g.translate(28, 14);
  const bg = g.createLinearGradient(0, -14, 0, 14); bg.addColorStop(0, "#fff"); bg.addColorStop(0.3, col); bg.addColorStop(1, "#1a1030"); g.fillStyle = bg; rr(g, -28, -14, 56, 28, 14); g.fill();
  g.save(); rr(g, -28, -14, 56, 28, 14); g.clip(); g.fillStyle = "rgba(255,255,255,.22)"; for (let i = -3; i < 4; i++) { const ox = i * 20; g.beginPath(); g.moveTo(ox - 6, 14); g.lineTo(ox + 2, 14); g.lineTo(ox + 12, -14); g.lineTo(ox + 4, -14); g.fill(); } g.restore();
  g.fillStyle = "rgba(255,255,255,.55)"; rr(g, -22, -11, 44, 8, 4); g.fill(); g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 1.5; rr(g, -28, -14, 56, 28, 14); g.stroke();
  g.font = "400 17px Bungee, 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 4; g.strokeStyle = "rgba(10,6,30,.85)"; g.lineJoin = "round"; g.strokeText(t, 0, 2); g.fillStyle = "#fff"; g.fillText(t, 0, 2);
  return (CAPF[t] = ctex(c));
}

// ------------------------------------------------------------------ the sky: a hot synthwave sunset (the game's sky, brighter)
function skyTex() {
  const Wd = 2048, Hd = 1024, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#3a2fb8"); gr.addColorStop(0.38, "#7a48d8"); gr.addColorStop(0.68, "#ff5fa2"); gr.addColorStop(0.9, "#ff9a6a"); gr.addColorStop(1, "#ffc46a");
  g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2); g.fillStyle = "#ffc46a"; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 260; i++) { const y = r() * Hd * 0.26; g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.6 * (1 - y / (Hd * 0.26))})`; const z = r() < 0.9 ? 2 : 4; g.fillRect(r() * Wd, y, z, z); }
  // long flat clouds in pink and violet bands
  for (let k = 0; k < 20; k++) { const cx = r() * Wd, cy = Hd * (0.24 + r() * 0.2), w = 260 + r() * 420, h = 10 + r() * 14;
    for (const [col, dy] of [["rgba(160,70,190,.55)", h * 0.6], ["rgba(255,150,200,.75)", 0]]) { g.fillStyle = col; for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.ellipse(cx + ox, cy + dy, w / 2, h, 0, 0, TAU); g.fill(); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
function sunTex() {
  const N = 1024, c = canvas(N, N), g = c.getContext("2d");
  const halo = g.createRadialGradient(N / 2, N / 2, N * 0.3, N / 2, N / 2, N / 2); halo.addColorStop(0, "rgba(255,120,170,.5)"); halo.addColorStop(1, "rgba(255,120,170,0)"); g.fillStyle = halo; g.fillRect(0, 0, N, N);
  g.save(); g.beginPath(); g.arc(N / 2, N / 2, N * 0.32, 0, TAU); g.clip();
  const sg = g.createLinearGradient(0, N * 0.18, 0, N * 0.82); sg.addColorStop(0, "#fff27a"); sg.addColorStop(0.45, "#ffb04a"); sg.addColorStop(0.8, "#ff5f8a"); sg.addColorStop(1, "#e0409a"); g.fillStyle = sg; g.fillRect(0, 0, N, N);
  g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 8; i++) g.fillRect(0, N * 0.5 + i * 36, N, 8 + i * 3.2); g.restore();
  return ctex(c);
}
function gridTex() {
  const N = 256, c = canvas(N, N), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, N, N);
  g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.strokeRect(0, 0, N, N); g.globalAlpha = 0.35; g.lineWidth = 16; g.strokeRect(0, 0, N, N);
  const t = ctex(c, true); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ------------------------------------------------------------------ the world
export function createBlitzArena() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 2000);
  const sun = new THREE.DirectionalLight(0xfff0f4, 2.0); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 300; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xd8c8ff, 0x8a3a8a, 0.75), amb = new THREE.AmbientLight(0xfff0f8, 0.55); scene.add(hemi, amb);
  const rim = new THREE.DirectionalLight(0xff8ac0, 0.9); rim.position.set(0, 12, -40); scene.add(rim);
  scene.fog = new THREE.Fog(0xff8fb0, 90, 420);
  const AZ = 1.25, EL = 0.62, sunDir = V(Math.cos(AZ) * Math.cos(EL), Math.sin(EL), Math.sin(AZ) * Math.cos(EL)).normalize();   // the arena lights: high, from in front and a little to the right
  scene.background = skyTex();
  const world = new THREE.Group(); scene.add(world);

  // ---- the neon grid floor (deep magenta, glowing pink lines), the striped sun and purple mountains far behind the field
  { const gt = gridTex(); gt.repeat.set(120, 120);
    const fl = mesh(new THREE.PlaneGeometry(600, 600), std("#5a2490", 0.85, { emissive: "#ff4fb0", emissiveMap: gt, emissiveIntensity: 0.9 }), 0, 0, 0, false); fl.rotation.x = -Math.PI / 2; fl.userData.noInk = true; world.add(fl);
    const sunM = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), basic({ map: sunTex(), transparent: true, depthWrite: false, fog: false, toneMapped: false })); sunM.position.set(0, 26, -330); sunM.userData.noInk = true; sunM.renderOrder = -1; world.add(sunM);
    const r = rng(17); for (const [R, col, hh] of [[300, "#7a3aa8", 46], [250, "#5a2488", 30]]) { const P = [], n = 90;
      for (let i = 0; i < n; i++) { const a0 = Math.PI * (1.08 + 0.84 * i / n), a1 = Math.PI * (1.08 + 0.84 * (i + 1) / n), h0 = hh * (0.35 + 0.65 * Math.abs(Math.sin(i * 0.37 + R))) * (0.6 + 0.4 * r()), x0 = Math.cos(a0) * R, z0 = Math.sin(a0) * R, x1 = Math.cos(a1) * R, z1 = Math.sin(a1) * R;
        P.push(x0, 0, z0, x1, 0, z1, (x0 + x1) / 2, h0, (z0 + z1) / 2); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, basic({ color: col, side: THREE.DoubleSide, fog: true })); m.userData.noInk = true; world.add(m); } }

  // ---- the playfield: pink side walls, the HUD band along the top, a dark glass back so the bricks read
  const field = new THREE.Group(); world.add(field);
  const FW = GW * S, FH = GH * S;
  { const wallM = std("#ff5fa2", 0.4, { emissive: "#ff2f8a", emissiveIntensity: 0.55 }), dark = std("#2a1a5a", 0.5);
    for (const sd of [-1, 1]) { const x = sd * (FW / 2 + 0.25); field.add(mesh(new RoundedBoxGeometry(0.5, FH + 0.6, 1.2, 3, 0.12), dark, x, (FH + 0.6) / 2 - 0.3 + 0.3, 0));
      const strip = mesh(new THREE.BoxGeometry(0.12, FH - CEIL * S, 1.24), wallM, x - sd * 0.25, (GH - CEIL) * S / 2, 0); field.add(strip);
      const gl = addGlow("255,95,162", 3, 0.5); gl.scale.set(2.4, FH, 1); gl.position.set(x - sd * 0.4, FH / 2, 0.7); field.add(gl);
      field.add(mesh(new THREE.CylinderGeometry(0.7, 0.9, 0.5, 24), dark, x, 0.25, 0)); }
    // the back: a deep violet glass panel well behind the bricks (the game's dark sky), the sun still glowing through
    const back = new THREE.Mesh(new THREE.PlaneGeometry(FW, FH - CEIL * S), basic({ color: "#1a0c46", transparent: true, opacity: 0.55, depthWrite: false })); back.position.set(0, (GH - CEIL) * S / 2, -1.6); back.userData.noInk = true; back.renderOrder = -1; field.add(back);
    const lip = mesh(new THREE.BoxGeometry(FW + 1.0, 0.18, 1.6), std("#ff5fa2", 0.4, { emissive: "#ff2f8a", emissiveIntensity: 0.5 }), 0, 0.09, 0, false); field.add(lip); }
  // the HUD band: drawn like the game's (dark band, pink-violet-cyan line under it, balls left, power-ups, level, score)
  const hudC = canvas(2560, 120), hudG = hudC.getContext("2d"), hudT = ctex(hudC);
  const hudParts = [];
  { const hb = mesh(new THREE.BoxGeometry(FW + 1.0, CEIL * S + 0.1, 1.3), std("#140a34", 0.5), 0, FH - CEIL * S / 2, 0); field.add(hb);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(FW, CEIL * S), basic({ map: hudT, toneMapped: false })); face.position.set(0, FH - CEIL * S / 2, 0.66); face.userData.noInk = true; field.add(face); hudParts.push(hb, face); }
  let hudKey = "";
  const drawBallIcon = (g, x, y, r, col) => { const gd = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 1, x, y, r); gd.addColorStop(0, "#fff"); gd.addColorStop(0.55, "#f2f2ff"); gd.addColorStop(1, col); g.fillStyle = gd; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const hud = { set(o) { const key = JSON.stringify(o); if (key === hudKey) return; hudKey = key; const g = hudG, w = 2560, h = 120, k = 2;
    const hg = g.createLinearGradient(0, 0, 0, h); hg.addColorStop(0, "rgba(8,4,24,1)"); hg.addColorStop(1, "rgba(26,12,60,1)"); g.fillStyle = hg; g.fillRect(0, 0, w, h);
    const lg = g.createLinearGradient(0, 0, w, 0); lg.addColorStop(0, "#ff5fa2"); lg.addColorStop(0.5, "#b07cff"); lg.addColorStop(1, "#5ff3ff"); g.fillStyle = lg; g.fillRect(0, h - 8, w, 8);
    const skin = SKINS[o.skin || "neon"]; for (let i = 0; i < (o.lives ?? 3); i++) drawBallIcon(g, (80 + i * 28) * k, 26 * k + 4, 8 * k * 1.3, skin[0]);
    let hx = (80 + 3 * 28 + 8) * k; for (const c of o.chips || []) { const col = PU[c][0]; g.fillStyle = "rgba(0,0,0,.45)"; rr(g, hx, 22, 96, 56, 20); g.fill(); g.strokeStyle = col; g.lineWidth = 4; g.stroke(); g.fillStyle = col; g.font = "400 32px Bungee, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(c, hx + 48, 50); hx += 112; }
    if (o.zap) { g.fillStyle = "#ff7ad0"; g.font = "400 32px Bungee, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("ZAPPED", hx + 8, 54); }
    g.font = "400 36px Bungee, sans-serif"; g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = o.boss ? "#ff8aa8" : "#d8d0ff"; g.fillText(o.boss ? "BOSS · LV " + o.level : "LEVEL " + (o.level ?? 1), w - 256, 54);
    g.font = "400 64px Bungee, sans-serif"; g.textAlign = "center"; g.fillStyle = "#ffffff"; g.fillText(String(o.score ?? 0), w / 2, 56);
    hudT.needsUpdate = true; } };
  hud.set({});
  // the boss health bar under the band (520 x 16 at y 62, the name under it)
  const hpC = canvas(1100, 120), hpG = hpC.getContext("2d"), hpT = ctex(hpC);
  const hpBar = new THREE.Mesh(new THREE.PlaneGeometry(1100 / 2 * S * 1.0, 120 / 2 * S), basic({ map: hpT, transparent: true, depthWrite: false, toneMapped: false })); hpBar.position.copy(gw(640, 88, 0.62)); hpBar.userData.noInk = true; hpBar.renderOrder = 7; field.add(hpBar);
  let hpKey = "";
  const setHp = (f, name = "CYCLOPS", vis = true) => { hpBar.visible = vis; if (!vis) return; const key = f.toFixed(3) + name; if (key === hpKey) return; hpKey = key; const g = hpG; g.clearRect(0, 0, 1100, 120);
    g.fillStyle = "rgba(0,0,0,.6)"; rr(g, 30, 4, 1040, 32, 16); g.fill(); const bg = g.createLinearGradient(30, 0, 1070, 0); bg.addColorStop(0, BPAL[0]); bg.addColorStop(1, BPAL[1]); g.fillStyle = bg; if (f > 0) { rr(g, 34, 8, Math.max(12, 1032 * f), 24, 12); g.fill(); }
    g.font = "400 32px Bungee, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 8; g.strokeStyle = "rgba(8,4,26,.85)"; g.strokeText(name, 550, 78); g.fillStyle = "#fff"; g.fillText(name, 550, 78); hpT.needsUpdate = true; };
  setHp(1, "CYCLOPS", false);

  // ---- bricks: a pool of rounded blocks with the game's face on the front
  const BD = 0.7, brickGeo = new RoundedBoxGeometry(BW * S, BH * S, BD, 3, 0.1), faceGeo = new THREE.PlaneGeometry(BW * S, BH * S);
  const bricks = []; for (let i = 0; i < 90; i++) { const g = new THREE.Group(); const body = mesh(brickGeo, std("#ffffff", 0.45, { emissive: "#000000" })); g.add(body);
    const face = new THREE.Mesh(faceGeo, basic({ map: brickFace("n", 200, 1, 1), transparent: true, toneMapped: true })); face.position.z = BD / 2 + 0.004; face.userData.noInk = true; g.add(face);
    const glow = addGlow("255,122,30", 2.2, 0.0); glow.position.z = BD / 2 + 0.1; g.add(glow); g.visible = false; field.add(g); bricks.push({ g, body, face, glow }); }
  // list: [{ x, y (game top-left), t, hue, hp, max, hit (0..1 white flash), pulse }]
  const showBricks = (list, time = 0) => { bricks.forEach((b, i) => { const o = list[i]; b.g.visible = !!o; if (!o) return; b.g.position.copy(gw(o.x + BW / 2, o.y + BH / 2, 0)); if (o.dz) b.g.position.z += o.dz;
      const m = b.body.material; m.color.set(brickCol(o.t, o.hue)); m.emissive.set(o.hit ? "#ffffff" : "#000000"); m.emissiveIntensity = o.hit ? o.hit * 1.5 : 0;
      b.face.material.map = brickFace(o.t, o.hue, o.hp ?? 1, o.max ?? 1); b.face.material.color.setScalar(1 + (o.hit || 0) * 2);
      b.glow.material.opacity = o.t === "x" ? 0.35 + 0.25 * Math.sin(time * 7 + o.x) : 0; b.g.scale.setScalar(o.sc ?? 1); }); };

  // ---- shards: the game's six triangle pieces per broken brick, flung out and falling (instanced)
  const SHN = 900, shGeo = new THREE.BufferGeometry(); shGeo.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.4, 0, 0.5, -0.4, 0, 0, 0.5, 0, -0.5, -0.4, 0.001, 0, 0.5, 0.001, 0.5, -0.4, 0.001], 3)); shGeo.computeVertexNormals();
  const shards = new THREE.InstancedMesh(shGeo, basic({ color: "#ffffff", side: THREE.DoubleSide }), SHN); shards.count = 0; shards.userData.noInk = true; shards.frustumCulled = false; world.add(shards);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _c = new THREE.Color();
  const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
  // breaks: [{ x, y (game centre), col, t0, seed, vx, vy (game px/s push) }], t: now (game seconds)
  const showShards = (breaks, t) => { let n = 0; for (const br of breaks) { const age = t - br.t0; if (age < 0 || age > 1.5) continue;
      for (let j = 0; j < 12 && n < SHN; j++) { const h1 = hsh(br.seed, j, 1), h2 = hsh(br.seed, j, 2), h3 = hsh(br.seed, j, 3), life = 0.8 + h3 * 0.7; if (age > life) continue;
        const ox = ((j % 6) % 3 - 1) * 30 + (h1 - 0.5) * 10, oy = (Math.floor((j % 6) / 3) - 0.5) * 16, d = Math.hypot(ox, oy + 8) || 1, sp = 140 + h2 * 280;
        const vx = ox / d * sp + (br.vx || 0) * 0.18 + (h1 - 0.5) * 90, vy = (oy + 8) / d * sp + (br.vy || 0) * 0.12 - 160 - h3 * 140;
        const gx = br.x + ox + vx * age, gy = br.y + oy + vy * age + 750 * age * age, p = gw(gx, gy, (h2 - 0.5) * 0.6 + (h3 - 0.5) * 2.5 * age);
        const sz = (0.32 + h1 * 0.2) * Math.min(1, (life - age) * 3); _e.set(h1 * 6 + age * (h2 - 0.5) * 16, h3 * 6 + age * 5, age * (h1 - 0.5) * 16); _q.setFromEuler(_e); _s.set(sz, sz * 0.8, sz);
        _m.compose(p, _q, _s); shards.setMatrixAt(n, _m); _c.set(j % 4 === 3 ? "#ffffff" : br.col); shards.setColorAt(n, _c); n++; } }
    shards.count = n; shards.instanceMatrix.needsUpdate = true; if (shards.instanceColor) shards.instanceColor.needsUpdate = true; };

  // ---- the paddle (a hover board the player stands on): body, the skin face on the front, a glow under it, the catch goo
  const paddle = new THREE.Group(); field.add(paddle);
  const PD = 1.15, padBody = mesh(new RoundedBoxGeometry(1, 20 * S, PD, 4, 0.18), std("#2a2450", 0.4)); paddle.add(padBody);
  const padFace = new THREE.Mesh(new THREE.PlaneGeometry(1, 20 * S), basic({ map: paddleFace("neon"), transparent: true })); padFace.position.z = PD / 2 + 0.005; padFace.userData.noInk = true; paddle.add(padFace);
  const padTop = mesh(new THREE.BoxGeometry(1, 0.02, PD * 0.86), std("#5ff3ff", 0.4, { emissive: "#5ff3ff", emissiveIntensity: 0.4 }), 0, 10 * S + 0.005, 0, false); padTop.userData.noInk = true; paddle.add(padTop);
  const padGlow = addGlow("95,243,255", 1, 0.55); padGlow.position.set(0, -0.15, 0.3); paddle.add(padGlow);
  const goo = mesh(new RoundedBoxGeometry(1, 0.1, PD * 0.9, 2, 0.04), std("#3dffa8", 0.3, { emissive: "#3dffa8", emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }), 0, 10 * S + 0.05, 0, false); goo.userData.noInk = true; paddle.add(goo);
  const thruster = addGlow("255,95,162", 1, 0.7); thruster.position.set(0, -0.35, 0); paddle.add(thruster);
  // gx: centre (game x), w: width (game px), skin, sq (0..1 squash after a hit), catch, zap (0..1 flicker)
  const setPaddle = (gx, o = {}) => { const w = o.w ?? 166, sk = o.skin || "neon", s = SKINS[sk], sq = o.sq || 0; paddle.visible = o.vis ?? true; paddle.position.copy(gw(gx, PY + 10)); paddle.position.y -= sq * 0.04;
    const ww = w * S * (1 + sq * 0.07); padBody.scale.x = ww; padFace.scale.x = ww; padTop.scale.x = ww * 0.95; goo.scale.x = ww * 0.8; padBody.scale.y = 1 - sq * 0.28;
    padFace.material.map = paddleFace(sk); padTop.material.color.set(s[0]); padTop.material.emissive.set(s[0]); padGlow.material.color.set(s[0]); padGlow.scale.set(ww * 1.7, 1.4, 1); thruster.scale.set(ww * 1.3, 0.9, 1); thruster.material.color.set(s[1]);
    goo.visible = !!o.catch; padBody.material.color.set(o.zap ? "#4a2a5a" : "#2a2450"); };
  // the player's feet go here (on top, a little behind the ball plane)
  const deck = (gx) => gw(gx, PY, -0.28);

  // ---- balls (up to 4) with a glow, the fire look and a trail
  const balls = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); const core = mesh(new THREE.SphereGeometry(11 * S, 24, 16), basic({ color: "#f2f2ff" }), 0, 0, 0, false); core.userData.noInk = true; g.add(core);
    const gl = addGlow("95,243,255", 1.6, 0.9); g.add(gl); g.visible = false; field.add(g); balls.push({ g, core, gl }); }
  const trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(400 * 3), 3)); trailGeo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(400 * 3), 3)); trailGeo.setDrawRange(0, 0);
  const dotT = (() => { const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
  const trail = new THREE.Points(trailGeo, new THREE.PointsMaterial({ size: 0.42, map: dotT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); trail.frustumCulled = false; trail.userData.noInk = true; trail.renderOrder = 5; world.add(trail);
  // list: [{ x, y (game), fire, tr: [[x, y], ...] (old to new) }]
  const showBalls = (list) => { let k = 0; const P = trailGeo.attributes.position, C = trailGeo.attributes.color;
    balls.forEach((b, i) => { const o = list[i]; b.g.visible = !!o; if (!o) return; b.g.position.copy(gw(o.x, o.y, o.z || 0)); const fire = !!o.fire; b.core.material.color.set(fire ? "#ffc861" : "#f6f6ff"); b.gl.material.color.set(fire ? "#ff7a2e" : "#5ff3ff"); b.gl.scale.setScalar((fire ? 2.4 : 1.6) * (o.glow ?? 1)); b.g.scale.setScalar(o.sc ?? 1);
      const tr = o.tr || [], n = tr.length; for (let j = 1; j < n; j++) for (let q = 0; q < 3; q++) { if (k >= 400) break; const f = (j - 1 + q / 3) / n, x = lerp(tr[j - 1][0], tr[j][0], q / 3), y = lerp(tr[j - 1][1], tr[j][1], q / 3), p = gw(x, y, 0);
        P.setXYZ(k, p.x, p.y, p.z); const c = new THREE.Color(fire ? "#ff7a2e" : "#5ff3ff").multiplyScalar(f * 0.9); C.setXYZ(k, c.r, c.g, c.b); k++; } });
    trailGeo.setDrawRange(0, k); P.needsUpdate = true; C.needsUpdate = true; };

  // ---- power-up capsules (pills with the letter), up to 4
  const caps = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); const pill = mesh(new THREE.CapsuleGeometry(14 * S, 28 * S, 6, 16), std("#ffffff", 0.35), 0, 0, 0); pill.rotation.z = Math.PI / 2; g.add(pill);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(56 * S, 28 * S), basic({ map: capFace("M"), transparent: true })); f.position.z = 14 * S + 0.01; f.userData.noInk = true; g.add(f); const gl = addGlow("255,255,255", 2.0, 0.6); g.add(gl); g.visible = false; field.add(g); caps.push({ g, pill, f, gl }); }
  const showCaps = (list, time = 0) => caps.forEach((c, i) => { const o = list[i]; c.g.visible = !!o; if (!o) return; c.g.position.copy(gw(o.x, o.y, 0.1)); c.g.rotation.z = Math.sin(time * 3 + o.x) * 0.1; c.g.scale.setScalar(o.sc ?? 1);
    c.pill.material.color.set(PU[o.t][0]); c.f.material.map = capFace(o.t); c.gl.material.color.set(PU[o.t][0]); });

  // ---- the CYCLOPS: grey body, two horns, red arcs, the eye, the lid, the orb ring of eight hex orbs
  const boss = new THREE.Group(); field.add(boss); const BR = 58 * S;
  const bossBody = mesh(new THREE.SphereGeometry(BR, 40, 28), std("#9aa0c0", 0.35, { emissive: "#000000" })); boss.add(bossBody);
  const hornM = std("#3a3f58", 0.5); for (const sd of [-1, 1]) { const h = mesh(new THREE.ConeGeometry(0.32, 1.0, 12), hornM, sd * BR * 0.72, BR * 0.92, -0.1); h.rotation.z = -sd * 0.6; boss.add(h); }
  const arcM = basic({ color: BPAL[0], toneMapped: false }); const arcs = new THREE.Group(); for (let i = 0; i < 6; i++) { const a = mesh(new THREE.TorusGeometry(BR * 0.86, 0.045, 6, 20, 0.7), arcM, 0, 0, 0, false); a.rotation.z = i * TAU / 6; a.userData.noInk = true; arcs.add(a); } arcs.position.z = BR * 0.55; arcs.scale.setScalar(1.02); boss.add(arcs);
  const eye = new THREE.Group(); eye.position.z = BR * 0.78; boss.add(eye); const ER = BR * 0.46;
  const eyeRim = mesh(new THREE.CircleGeometry(ER + 5 * S, 40), basic({ color: "#0c0a18" }), 0, 0, 0.02, false); eyeRim.userData.noInk = true; eye.add(eyeRim);
  const white = mesh(new THREE.SphereGeometry(ER, 32, 20, 0, TAU, 0, Math.PI / 2), std("#ffffff", 0.3), 0, 0, 0.03, false); white.rotation.x = Math.PI / 2; white.scale.set(1, 0.35, 1); white.userData.noInk = true; eye.add(white);
  const irisT = (() => { const c = canvas(256, 256), g = c.getContext("2d"), ig = g.createRadialGradient(128, 128, 8, 128, 128, 128); ig.addColorStop(0, BPAL[1]); ig.addColorStop(1, BPAL[0]); g.fillStyle = ig; g.beginPath(); g.arc(128, 128, 126, 0, TAU); g.fill();
    g.fillStyle = "#05040c"; g.beginPath(); g.arc(128, 128, 60, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(128 - 42, 128 - 46, 24, 0, TAU); g.fill(); return ctex(c); })();
  const iris = mesh(new THREE.CircleGeometry(ER * 0.6, 32), basic({ map: irisT, transparent: true }), 0, 0, ER * 0.36, false); iris.userData.noInk = true; eye.add(iris);
  const lid = mesh(new THREE.SphereGeometry(ER * 1.04, 32, 16, 0, TAU, 0, Math.PI / 2), std("#2a2d44", 0.5, { side: THREE.DoubleSide }), 0, 0, 0.02, false); lid.userData.noInk = true; eye.add(lid);
  const bossGlow = addGlow(rgbOf(BPAL[0]), BR * 5.2, 0.4); bossGlow.position.z = -0.4; boss.add(bossGlow);
  const orbRing = new THREE.Group(); boss.add(orbRing);
  { const pts = []; for (let i = 0; i <= 128; i++) { const a = i / 128 * TAU; pts.push(new THREE.Vector3(Math.cos(a) * 112 * S, Math.sin(a) * 112 * S, 0)); }
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: BPAL[0], dashSize: 0.12, gapSize: 0.2, transparent: true, opacity: 0.5, toneMapped: false })); ln.computeLineDistances(); ln.userData.noInk = true; boss.add(ln); }
  const orbM = std(BPAL[1], 0.3, { emissive: BPAL[0], emissiveIntensity: 0.55 });
  const orbs = Array.from({ length: 8 }, (_, i) => { const g = new THREE.Group(); const hx = mesh(new THREE.CylinderGeometry(16 * S, 16 * S, 0.2, 6), orbM, 0, 0, 0); hx.rotation.x = Math.PI / 2; g.add(hx); const gl = addGlow(rgbOf(BPAL[0]), 1.4, 0.55); g.add(gl); orbRing.add(g); return { g, hx }; });
  // o: { x, y (game), rot, hp (0..1), ex, ey (pupil offset, game px), lid (0..1), on: [8 bools], flash, dead (0..1 shake/whiten), vis }
  const setBoss = (o) => { boss.visible = !!o && o.vis !== false; if (!boss.visible) return; boss.position.copy(gw(o.x, o.y, 0)); const dk = o.dead || 0;
    if (dk) boss.position.add(V((hsh(o.t || 0, 1) - 0.5) * 0.2 * dk, (hsh(o.t || 0, 2) - 0.5) * 0.2 * dk, 0));
    bossBody.material.emissive.set(o.flash || dk ? "#ffffff" : "#000000"); bossBody.material.emissiveIntensity = Math.max(o.flash || 0, dk * 1.2);
    arcs.rotation.z = (o.rot || 0) * 0.5; iris.position.x = (o.ex || 0) * S; iris.position.y = -(o.ey || 0) * S;
    const ld = o.lid || 0; lid.visible = ld > 0.01; lid.rotation.x = Math.PI / 2 - Math.PI * 0.5 * (1 - ld) - 0.1; lid.scale.set(1, 0.6, 1);
    orbRing.visible = !dk; orbs.forEach((b, i) => { const a = i / 8 * TAU + (o.rot || 0); b.g.position.set(Math.cos(a) * 112 * S, -Math.sin(a) * 112 * S, 0); b.g.visible = !o.on || o.on[i] !== false; b.hx.rotation.y = (o.t || 0) * 2 + i; });
    boss.scale.setScalar(o.sc ?? 1); };
  const orbPos = (o, i) => { const a = i / 8 * TAU + (o.rot || 0); return [o.x + Math.cos(a) * 112, o.y + Math.sin(a) * 112]; };
  setBoss(null);

  // ---- bolts (the Cyclops's shots): glowing balls, and blast rings (a torus that grows and fades)
  const bolts = Array.from({ length: 6 }, () => { const g = new THREE.Group(); const c = mesh(new THREE.SphereGeometry(5 * S * 1.6, 12, 8), basic({ color: "#ffffff" }), 0, 0, 0, false); c.userData.noInk = true; g.add(c); g.add(addGlow(rgbOf(BPAL[0]), 1.3, 1)); g.visible = false; field.add(g); return g; });
  const showBolts = (list) => bolts.forEach((b, i) => { const o = list[i]; b.visible = !!o; if (o) b.position.copy(gw(o.x, o.y, 0.05)); });
  const rings = Array.from({ length: 10 }, () => { const m = mesh(new THREE.TorusGeometry(1, 0.06, 8, 64), basic({ color: "#ffb347", transparent: true, depthWrite: false, toneMapped: false }), 0, 0, 0, false); m.userData.noInk = true; m.visible = false; m.renderOrder = 6; field.add(m); return m; });
  // list: [{ x, y, R (game px), k (0..1 age), col, w }]
  const showRings = (list) => rings.forEach((r, i) => { const o = list[i]; r.visible = !!o && o.k >= 0 && o.k < 1; if (!r.visible) return; const k = o.k, rad = o.R * S * (1 - Math.pow(1 - k, 3)); r.position.copy(gw(o.x, o.y, 0.3)); r.scale.set(Math.max(0.01, rad), Math.max(0.01, rad), 1 + (o.w || 14) / 14 * (1 - k) * 3);
    r.material.color.set(o.col || "#ffb347"); r.material.opacity = 1 - k; });
  // sparks / blast particles (additive points), filled by the film each frame
  const pool = (n, size) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dotT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); p.frustumCulled = false; p.userData.noInk = true; p.renderOrder = 7; scene.add(p);
    let k = 0; return { p, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v, c, m = 1) { if (k >= n) return; geo.attributes.position.setXYZ(k, v.x, v.y, v.z); const cc = typeof c === "string" ? new THREE.Color(c) : c; geo.attributes.color.setXYZ(k, cc.r * m, cc.g * m, cc.b * m); k++; },
      done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k); } }; };
  const sparks = pool(5000, 0.3), bigSparks = pool(800, 0.9);

  // ---- the bleacher (front left, angled to the field) with a crowd, and the big scoreboard (front right)
  const stand = new THREE.Group(); stand.position.set(-17.5, 0, 9); stand.rotation.y = 0.75; world.add(stand);
  const crowdSpots = [];
  { const L = 14, rows = 4, seatC = ["#ff5fa2", "#5ff3ff", "#ffe36e", "#b07cff"];
    for (let r = 0; r < rows; r++) { stand.add(mesh(new THREE.BoxGeometry(L, 0.45 + r * 0.5, 1.4), std(r % 2 ? "#3a2a7a" : "#4a3490", 0.7), 0, (0.45 + r * 0.5) / 2, -r * 1.2));
      stand.add(mesh(new THREE.BoxGeometry(L - 0.3, 0.12, 0.3), std(seatC[r % 4], 0.5, { emissive: seatC[r % 4], emissiveIntensity: 0.3 }), 0, 0.45 + r * 0.5 + 0.06, -r * 1.2 + 0.55));
      for (let k = 0; k < 14; k++) crowdSpots.push({ r, k, p: V(-L / 2 + 0.6 + k * (L - 1.2) / 13, 0.45 + r * 0.5, -r * 1.2 - 0.1) }); }
    const r = rng(12), heads = [], bodies = [], cols = ["#ff5fa2", "#5ff3ff", "#ffe36e", "#3dffa8", "#b07cff", "#ff8a2a", "#ffffff", "#3a6ae8"].map((h) => new THREE.Color(h));
    for (const c of crowdSpots) { if (c.r === 0 && c.k % 2 === 0) continue; const p = c.p.clone().add(V(r() * 0.2, 0, r() * 0.3 - 0.15)); const b = new THREE.CapsuleGeometry(0.22, 0.32, 3, 8); b.translate(p.x, p.y + 0.38, p.z);
      const col = cols[Math.floor(r() * cols.length)]; const cc = new Float32Array(b.attributes.position.count * 3); for (let i = 0; i < cc.length; i += 3) cc.set([col.r, col.g, col.b], i); b.setAttribute("color", new THREE.BufferAttribute(cc, 3)); bodies.push(b);
      const h = new THREE.SphereGeometry(0.17, 10, 8); h.translate(p.x, p.y + 0.86, p.z); heads.push(h); }
    stand.add(mesh(mergeGeometries(bodies), std(0xffffff, 0.7, { vertexColors: true })), mesh(mergeGeometries(heads), std("#f6dcc4", 0.7))); }
  const boardC = canvas(1024, 768), boardG = boardC.getContext("2d"), boardT = ctex(boardC);
  const board = new THREE.Group(); board.position.set(17.8, 0, 7.5); board.rotation.y = -0.7; world.add(board);
  { for (const sd of [-1, 1]) board.add(mesh(new THREE.CylinderGeometry(0.22, 0.26, 5, 10), std("#2a2450"), sd * 3.4, 2.5, -0.3));
    board.add(mesh(new RoundedBoxGeometry(9.4, 7.3, 0.5, 3, 0.15), std("#1a1240"), 0, 8.2, -0.3));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 6.6), basic({ map: boardT, toneMapped: false })); f.position.set(0, 8.2, -0.04); f.userData.noInk = true; board.add(f);
    board.add(mesh(new THREE.BoxGeometry(9.6, 0.35, 0.6), std("#ff5fa2", 0.4, { emissive: "#ff2f8a", emissiveIntensity: 0.5 }), 0, 11.95, -0.3)); }
  let boardKey = "";
  // rows: [{ name, col, score, sub }], o: { title, hi (row lit), k (0..1 rows shown), bump: row index whose score pops }
  board.userData.set = (rows, o = {}) => { const key = JSON.stringify([rows, o]); if (key === boardKey) return; boardKey = key; const g = boardG, w = 1024, h = 768;
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#1a0c46"); bg.addColorStop(1, "#0b0820"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const lg = g.createLinearGradient(0, 0, w, 0); lg.addColorStop(0, "#ff5fa2"); lg.addColorStop(0.5, "#b07cff"); lg.addColorStop(1, "#5ff3ff"); g.fillStyle = lg; g.fillRect(0, 150, w, 8);
    g.font = "400 84px Bungee, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(o.title ?? "TOP SCORE", w / 2, 80);
    rows.forEach((r, i) => { const y = 270 + i * 230, show = clamp((o.k ?? 1) * rows.length - i); if (show <= 0) return; g.globalAlpha = show;
      if (i === o.hi) { g.fillStyle = "rgba(255,227,110,.22)"; rr(g, 20, y - 92, w - 40, 184, 24); g.fill(); g.strokeStyle = "#ffe36e"; g.lineWidth = 5; g.stroke(); }
      g.fillStyle = r.col; rr(g, 40, y - 70, 24, 140, 12); g.fill();
      g.textAlign = "left"; g.fillStyle = "#ffffff"; g.font = "400 92px Bungee, sans-serif"; g.fillText(r.name, 96, y - 8);
      if (r.sub) { g.font = "700 38px 'Chakra Petch', monospace"; g.fillStyle = "#c8b8ff"; g.fillText(r.sub, 100, y + 62); }
      g.textAlign = "right"; g.font = "400 112px Bungee, sans-serif"; g.fillStyle = i === o.hi ? "#ffe36e" : "#5ff3ff"; g.fillText(String(r.score), w - 50, y - 4); g.globalAlpha = 1; });
    boardT.needsUpdate = true; };
  board.userData.set([], {});

  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 120); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 6, 0), 20);
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.55, radius: 0.5, threshold: 0.85 }, post: {}, sunDir };
  return { ...set, set, sun, focus, world, field, hud, hudParts, hpBar, setHp, showBricks, showShards, setPaddle, deck, showBalls, showCaps, setBoss, orbPos, showBolts, showRings, sparks, bigSparks, board, stand, paddle };
}
