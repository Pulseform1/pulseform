// SKY DUEL: the world of "Last Block". Sky Stack (sky-stack.js) stood up in 3D: two towers side by side in a sunny toon
// plaza, built out of the game's own slabs (44 px floors, 320 px start width, the skin colours of Candy and Gold, the rows
// of little windows that light up yellow once the sky goes dark), each with the sliding block and a hover pad with a big
// drop button for its builder. Altitude is staged like the game's sky: the Metro day sky, the cloud carpet (the game's
// THE CLOUDS zone starts at floor 12), the stratosphere's deep blue and outer space (floor 50): stars, the moon, the ringed
// planet and the blue curve of the planet below a sea of cloud. Game x maps to world x = TX[i] + (x - 640) * U.
import * as THREE from "three";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
export const U = 0.008, BH = 44 * U, START_W = 320, DEPTH = 1.3, MIN_X = 170, MAX_X = 1110;
export const TX = [-5.4, 5.4];            // 0: the rival's tower (left), 1: the kid's (right)
export const DECK = 12.6 * BH;            // the cloud carpet (the game's clouds zone: floor 12)
export const topY = (n) => (n + 1) * BH;  // the top of a tower whose highest floor is n (block 0 is the base slab)
export const gx = (i, x) => TX[i] + (x - 640) * U;
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const col3 = (c) => new THREE.Color(c[0] / 255, c[1] / 255, c[2] / 255).convertSRGBToLinear();

// ------------------------------------------------------------------ the game's palettes
export const SKINS = { candy: { h: [330, 30] }, gold: { h: [38, 52], gold: true } };
export const SPD = {
  gold: { f0: "#ffe68a", col: "#ffd23f", name: "GOLD" }, grow: { f0: "#7dffa0", col: "#5dff8a", name: "GROW" },
  slow: { f0: "#2ec4f0", f1: "#1aa6d6", col: "#6ee8ff", name: "SLOW-MO" }, mag: { f0: "#d6a8ff", col: "#c58cff", name: "MAGNET" }, turbo: { f0: "#ff9a7a", col: "#ff6a5a", name: "TURBO" },
};
const hueOf = (s, i) => s.h[0] + (s.h[1] - s.h[0]) * (0.5 + 0.5 * Math.sin(i * 0.35));
export function blockCol(skin, i, sp) {
  if (sp) return SPD[sp].f0; const s = SKINS[skin], h = hueOf(s, i);
  return s.gold ? `hsl(${h},92%,62%)` : `hsl(${(h + 360) % 360},80%,64%)`;
}
// the game's sky keys (altitude in floors -> palette), Metro first
const WD0 = [[74, 156, 238], [196, 232, 255]];
const SKY = [[[66, 146, 234], [178, 224, 255]], [[22, 38, 108], [84, 102, 196]], [[5, 6, 22], [24, 18, 60]], [[10, 2, 26], [52, 12, 66]]];
const KEYS = [[0, 0], [9, 0], [15, 1], [27, 1], [34, 2], [46, 2], [54, 3], [82, 3], [94, 4]];
export function skyAt(a) {
  const Pq = (i) => (i === 0 ? WD0 : SKY[i - 1]); let i = 0; while (i < KEYS.length - 1 && a >= KEYS[i + 1][0]) i++;
  if (i === KEYS.length - 1) return Pq(KEYS[i][1]);
  const [a0, p0] = KEYS[i], [a1, p1] = KEYS[i + 1], k = smooth((a - a0) / (a1 - a0)), A = Pq(p0), B = Pq(p1);
  return [mix3(A[0], B[0], k), mix3(A[1], B[1], k)];
}

// ------------------------------------------------------------------ textures
// a row of the game's windows (13 x 18 every 26 px, 13 px down from the top), eight to a tile; day (pale glass) and night
// (warm yellow, about six in ten lit)
function winTex(night) {
  const K = 4, c = canvas(208 * K, 44 * K), g = c.getContext("2d"); g.scale(K, K); const r = rng(night ? 7 : 3);
  for (let i = 0; i < 8; i++) { const x = i * 26 + 7; const lit = night && r() < 0.62;
    if (lit) { g.fillStyle = "#ffe08a"; g.fillRect(x, 13, 13, 18); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(x, 13, 13, 4); }
    else { g.fillStyle = night ? "rgba(20,14,50,.55)" : "rgba(255,255,255,.5)"; g.fillRect(x, 13, 13, 18); g.fillStyle = "rgba(255,255,255,.35)"; if (!night) g.fillRect(x, 13, 4, 18); } }
  g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(0, 0, 208, 2.5); g.fillStyle = "rgba(0,0,0,.16)"; g.fillRect(0, 38, 208, 6);
  const t = ctex(c); t.wrapS = THREE.RepeatWrapping; return t;
}
// the power block's face: diagonal light stripes and the badge (the clock for SLOW-MO)
function powerFace(sp) {
  const K = 4, c = canvas(320 * K, 44 * K), g = c.getContext("2d"); g.scale(K, K);
  g.fillStyle = "rgba(255,255,255,.18)"; for (let k = 6; k < 314; k += 16) g.fillRect(k, 6, 2, 30);
  g.fillStyle = "rgba(255,255,255,.95)"; g.beginPath(); g.arc(160, 22, 15, 0, TAU); g.fill(); g.lineCap = "round";
  if (sp === "slow") { g.strokeStyle = "#0d7fa8"; g.lineWidth = 3.3; g.beginPath(); g.arc(160, 22, 9.3, 0, TAU); g.moveTo(160, 22); g.lineTo(160, 15.2); g.moveTo(160, 22); g.lineTo(165.2, 23.5); g.stroke(); }
  return ctex(c);
}
function skyDomeMat() {
  return new THREE.ShaderMaterial({ uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, low: { value: new THREE.Color() } }, depthWrite: false, side: THREE.BackSide, fog: false,
    vertexShader: "varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 top, bot, low; varying vec3 vP; void main() { float y = vP.y; vec3 c = y > 0.0 ? mix(bot, top, pow(smoothstep(0.0, 0.85, y), 0.8)) : mix(bot, low, smoothstep(0.0, -0.25, y)); gl_FragColor = vec4(c, 1.0); }" });
}
function planetTex() {   // the game's ringed planet (orange bands, a pale ring) and the moon, drawn as sprites
  const N = 512, c = canvas(N, N), g = c.getContext("2d"), x = N / 2, y = N / 2, r = 120;
  g.lineCap = "round"; g.strokeStyle = "rgba(255,214,160,.75)"; g.lineWidth = 16; g.beginPath(); g.ellipse(x, y, r * 1.9, r * 0.45, -0.25, Math.PI, TAU); g.stroke();
  const pg = g.createRadialGradient(x - 40, y - 44, 12, x, y, r); pg.addColorStop(0, "#ffd6a0"); pg.addColorStop(0.6, "#d9844a"); pg.addColorStop(1, "#7a3a2a"); g.fillStyle = pg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.fillStyle = "rgba(120,50,30,.25)"; for (let k = -3; k < 4; k++) g.fillRect(x - r, y + k * 34, r * 2, 12); g.restore();
  g.strokeStyle = "rgba(255,214,160,.9)"; g.beginPath(); g.ellipse(x, y, r * 1.9, r * 0.45, -0.25, 0, Math.PI); g.stroke();
  return ctex(c);
}
function moonTex() {
  const N = 256, c = canvas(N, N), g = c.getContext("2d"), x = N / 2, y = N / 2, r = 110;
  const mg = g.createRadialGradient(x - 30, y - 30, 8, x, y, r); mg.addColorStop(0, "#f4f2ea"); mg.addColorStop(1, "#a8a49a"); g.fillStyle = mg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.fillStyle = "rgba(120,115,105,.45)"; [[-30, 20, 22], [34, -24, 15], [20, 40, 12], [-44, -34, 10]].forEach(([dx, dy, rr]) => { g.beginPath(); g.arc(x + dx, y + dy, rr, 0, TAU); g.fill(); });
  return ctex(c);
}
function earthTex() {   // the planet below: deep blue ocean with soft cloud bands
  const N = 1024, c = canvas(N, N), g = c.getContext("2d"); g.fillStyle = "#2a74c8"; g.fillRect(0, 0, N, N); const r = rng(5);
  g.fillStyle = "#3f9a5a"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(r() * N, r() * N, 60 + r() * 120, 30 + r() * 70, r() * 3, 0, TAU); g.fill(); }
  g.fillStyle = "rgba(255,255,255,.75)"; for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(r() * N, r() * N, 30 + r() * 90, 6 + r() * 10, r() * 0.4, 0, TAU); g.fill(); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function cityWinTex() {
  const c = canvas(128, 128), g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#cfe6ff"; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) g.fillRect(8 + x * 30, 10 + y * 30, 16, 18);
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ------------------------------------------------------------------ the world
export function createSkyDuel() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1080 / 1920, 0.1, 3000);
  const AZ = 0.9, EL = 0.78, sunDir = V(Math.cos(AZ) * Math.cos(EL), Math.sin(EL), Math.sin(AZ) * Math.cos(EL)).normalize();
  const sun = new THREE.DirectionalLight(0xfff4e4, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xd8ecff, 0x6a9a5a, 0.7), amb = new THREE.AmbientLight(0xffffff, 0.5); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xc4e8ff, 120, 700);
  const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
  const mesh = (geo, mat, x = 0, y = 0, z = 0, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; return m; };

  // ---- the sky: a gradient dome, stars, the moon and the ringed planet (the game draws them as the sky darkens)
  const domeM = skyDomeMat(), dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), domeM); dome.renderOrder = -10; dome.userData.noInk = true; scene.add(dome);
  const starGeo = new THREE.BufferGeometry(), sp = [], scl = []; { const r = rng(21); for (let i = 0; i < 2200; i++) { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u); const y = Math.abs(u) * 0.9 + 0.05;
      sp.push(Math.cos(a) * s * 1300, (y - 0.12) * 1300, Math.sin(a) * s * 1300); const c = r() < 0.15 ? [1, 0.85, 0.66] : r() < 0.2 ? [0.72, 0.85, 1] : [1, 1, 1]; const b = 0.5 + r() * 0.5; scl.push(c[0] * b, c[1] * b, c[2] * b); } }
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3)); starGeo.setAttribute("color", new THREE.Float32BufferAttribute(scl, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false }));
  stars.renderOrder = -9; stars.userData.noInk = true; scene.add(stars);
  const spr = (tex, size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0 })); s.scale.setScalar(size); s.renderOrder = -8; s.userData.noInk = true; scene.add(s); return s; };
  const planet = spr(planetTex(), 260), moon = spr(moonTex(), 70);
  planet.position.set(-420, 520, -900); moon.position.set(520, 430, -820);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,250,215", 256), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, toneMapped: false })); sunGlow.scale.setScalar(420); sunGlow.renderOrder = -8; scene.add(sunGlow);
  sunGlow.position.copy(sunDir.clone().multiplyScalar(1200));

  // ---- the city (Metro): green park, grey plaza, roads, pastel blocks with windows, round trees, a far skyline
  const city = new THREE.Group(); scene.add(city);
  { const grass = mesh(new THREE.PlaneGeometry(900, 900), std("#5cbf62", 0.95), 0, 0, 0, false); grass.rotation.x = -Math.PI / 2; grass.userData.noInk = true; city.add(grass);
    const plaza = mesh(new THREE.CircleGeometry(15, 64), std("#c9ced8", 0.9), 0, 0.01, 0, false); plaza.rotation.x = -Math.PI / 2; plaza.userData.noInk = true; city.add(plaza);
    const ring = mesh(new THREE.RingGeometry(15, 15.8, 64), std("#ffffff", 0.9), 0, 0.012, 0, false); ring.rotation.x = -Math.PI / 2; ring.userData.noInk = true; city.add(ring);
    for (const [w, h, x, z] of [[900, 7, 0, -26], [7, 900, -30, 0], [7, 900, 30, 0]]) { const rd = mesh(new THREE.PlaneGeometry(w, h), std("#7a8090", 0.95), x, 0.008, z, false); rd.rotation.x = -Math.PI / 2; rd.userData.noInk = true; city.add(rd); }
    const wt = cityWinTex(), r = rng(9), cols = ["#ffb3c8", "#9fd8ff", "#ffe08a", "#b8f0b0", "#d8c0ff", "#ffcfa0", "#a8e8e0", "#f4f4f4"];
    const box = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 120; i++) { const a = r() * TAU, d = 36 + r() * 120; const x = Math.cos(a) * d, z = Math.sin(a) * d - 10; if (z > 18 && Math.abs(x) < 50) continue;
      const w = 5 + r() * 8, dd = 5 + r() * 8, h = 4 + r() * (d > 80 ? 22 : 14); const t2 = wt.clone(); t2.repeat.set(Math.max(1, Math.round(w / 3)), Math.max(1, Math.round(h / 3))); t2.needsUpdate = true;
      const b = mesh(box, std(cols[i % cols.length], 0.8, { map: t2 }), x, h / 2, z); b.scale.set(w, h, dd); b.rotation.y = Math.round(r() * 4) * Math.PI / 2 + (r() - 0.5) * 0.1; city.add(b);
      const roof = mesh(box, std("#6a7088", 0.8), x, h + 0.15, z); roof.scale.set(w * 0.96, 0.3, dd * 0.96); roof.rotation.y = b.rotation.y; city.add(roof); }
    const trunk = std("#7a5232", 0.9), leaf = std("#3fae55", 0.8), leaf2 = std("#62c86a", 0.8), cyl = new THREE.CylinderGeometry(0.18, 0.24, 1.6, 8), ball = new THREE.SphereGeometry(1, 16, 12);
    for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + r() * 0.05, d = 17.5 + (i % 3) * 3 + r() * 2; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > 14 && Math.abs(x) < 9) continue; const s = 0.8 + r() * 0.5;
      city.add(mesh(cyl, trunk, x, 0.8 * s, z)); const b1 = mesh(ball, i % 2 ? leaf : leaf2, x, 2.2 * s, z); b1.scale.setScalar(1.3 * s); city.add(b1); }
    // plinths the towers stand on
    for (const x of TX) { const pl = mesh(new THREE.CircleGeometry(2.4, 40), std("#9aa2b6", 0.9), x, 0.016, 0, false); pl.rotation.x = -Math.PI / 2; pl.userData.noInk = true; city.add(pl); } }

  // ---- the cloud carpet: soft white puffs (flattened balls) in a wide ring around the towers, at the clouds zone
  const clouds = new THREE.Group(); scene.add(clouds);
  const cloudM = std("#ffffff", 1.0, { emissive: "#dfe8ff", emissiveIntensity: 0.25 });
  const puffs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 12), cloudM, 900); puffs.userData.noInk = true; puffs.castShadow = false; puffs.receiveShadow = false; clouds.add(puffs);
  { const r = rng(33), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(); let n = 0;
    for (let i = 0; i < 900; i++) { const a = r() * TAU, d = 5 + Math.pow(r(), 0.7) * 160; let x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.hypot(x - TX[0], z) < 3.6 || Math.hypot(x - TX[1], z) < 3.6) continue; const R = 1.6 + r() * 3.8 * (0.5 + d / 160);
      s.set(R * 1.4, R * 0.34, R); m.compose(V(x, (r() - 0.5) * 0.5, z), q, s); puffs.setMatrixAt(n++, m); }
    puffs.count = n; }
  clouds.position.y = DECK;
  // a thin flat underlayer so no gaps show the city from high up
  const deckSheet = mesh(new THREE.CircleGeometry(170, 64), std("#eef3ff", 1.0, { emissive: "#dfe8ff", emissiveIntensity: 0.3 }), 0, -0.6, 0, false); deckSheet.rotation.x = -Math.PI / 2; deckSheet.userData.noInk = true; clouds.add(deckSheet);
  // the planet far below (out past the cloud sea), with a blue rim of atmosphere
  const earthR = 420, earth = mesh(new THREE.SphereGeometry(earthR, 96, 64), new THREE.MeshBasicMaterial({ map: earthTex(), fog: false }), 0, DECK - earthR - 1.2, 0, false); earth.userData.noInk = true; scene.add(earth);
  earth.material.map.repeat.set(6, 3);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(earthR * 1.035, 96, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vN, vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vN, vV; void main() { float f = 1.0 - abs(dot(vN, vV)); gl_FragColor = vec4(vec3(0.45, 0.75, 1.0) * pow(f, 3.0) * 1.6, 1.0); }" }));
  atmo.position.copy(earth.position); atmo.userData.noInk = true; scene.add(atmo);

  // ---- a tower: a pool of slabs, each with its window strips front and back
  const boxG = new THREE.BoxGeometry(1, 1, 1), winG = new THREE.PlaneGeometry(1, 1), WT = [winTex(false), winTex(true)];
  const PF = powerFace("slow");
  const mkSlab = (parent) => { const g = new THREE.Group(); const body = mesh(boxG, std("#ffffff", 0.55, { emissive: "#000000" })); g.add(body);
    const wins = [1, -1].map((sd) => { const t = WT[0].clone(); t.needsUpdate = true; const w = new THREE.Mesh(winG, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: true })); w.position.z = sd * (DEPTH / 2 + 0.004); if (sd < 0) w.rotation.y = Math.PI; w.userData.noInk = true; w.renderOrder = 2; g.add(w); return w; });
    const face = new THREE.Mesh(winG, new THREE.MeshBasicMaterial({ map: PF, transparent: true, depthWrite: false })); face.position.z = DEPTH / 2 + 0.006; face.userData.noInk = true; face.renderOrder = 3; g.add(face);
    g.visible = false; parent.add(g); return { g, body, wins, face }; };
  let night = 0;
  // o: { w (game px), i (floor index for the colour), sp, flash (0..1), ghost (opacity < 1) }
  const poseSlab = (s, skin, o) => { s.g.visible = true; const w = Math.max(0.5, o.w) * U; s.body.scale.set(w, BH, DEPTH);
    const m = s.body.material; m.color.set(o.col || blockCol(skin, o.i, o.sp)); m.emissive.set(o.sp ? SPD[o.sp].col : o.flash ? "#ffffff" : "#000000"); m.emissiveIntensity = o.sp ? 0.12 + 0.4 * (o.glow ?? 0) : (o.flash || 0) * 0.9;
    const ghost = o.alpha ?? 1; m.transparent = ghost < 1; m.opacity = ghost; m.depthWrite = ghost >= 1; s.body.children.forEach((c) => (c.visible = ghost >= 1));
    const showWin = !o.sp && o.w > 24;
    s.wins.forEach((wm, k) => { wm.visible = showWin && ghost >= 1; if (!wm.visible) return; wm.scale.set(w, BH, 1); const t = wm.material.map; const nt = night > 0.5 ? WT[1] : WT[0]; if (t.image !== nt.image) { t.image = nt.image; t.needsUpdate = true; }
      t.repeat.x = o.w / 208; t.offset.x = ((o.i * 0.37 + k * 0.5) % 1); wm.material.opacity = night > 0.5 ? 1 : 1 - night * 0.6; });
    s.face.visible = !!o.sp && ghost >= 1 && o.w > 36; if (s.face.visible) s.face.scale.set(w, BH, 1); };
  const towers = TX.map((x, ti) => { const grp = new THREE.Group(); grp.position.x = x; scene.add(grp); const slabs = Array.from({ length: 56 }, () => mkSlab(grp));
    const slide = mkSlab(grp), ghosts = [mkSlab(grp), mkSlab(grp)], chunks = Array.from({ length: 8 }, () => mkSlab(grp));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("110,232,255"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0 })); glow.renderOrder = 6; glow.userData.noInk = true; grp.add(glow);
    return { ti, grp, slabs, slide, ghosts, chunks, glow }; });
  // blocks: [{ x (game), w, sp, pf, flash, oy (game px up) }] from the base slab; skin; o.from: lowest index drawn
  const showTower = (ti, blocks, skin, o = {}) => { const T = towers[ti]; T.slabs.forEach((s, i) => { const b = blocks[i]; if (!b || i < (o.from || 0)) { s.g.visible = false; return; }
      poseSlab(s, skin, { w: b.w, i, sp: b.sp, flash: b.flash, glow: b.glow }); s.g.position.set((b.x - 640) * U, i * BH + BH / 2 + (b.oy || 0) * U, 0); s.g.scale.y = 1 - (b.sq || 0); s.g.position.y -= (b.sq || 0) * BH / 2; }); };
  // the sliding block: x (game), w, n (its floor), sp, ghosts behind it when fast (the game draws two when speed > 620)
  const showSlide = (ti, s, skin) => { const T = towers[ti]; T.ghosts.forEach((g) => (g.g.visible = false)); T.glow.material.opacity = 0;
    if (!s) { T.slide.g.visible = false; return; }
    const y = s.n * BH + BH / 2 + (s.lift ?? 12) * U;
    poseSlab(T.slide, skin, { w: s.w, i: s.n, sp: s.sp, glow: s.glow ?? 0.5 }); T.slide.g.position.set((s.x - 640) * U + (s.jx || 0) * U, y, 0);
    if (s.trail) T.ghosts.forEach((g, k) => { poseSlab(g, skin, { w: s.w, i: s.n, sp: s.sp, alpha: 0.12 * (2 - k) * (s.trail || 1) }); g.g.position.set((s.x - 640 - s.dir * s.trail * 0.018 * 900 * (k + 1)) * U, y, 0); });
    if (s.sp) { T.glow.material.color.set(SPD[s.sp].col); T.glow.material.opacity = 0.5; T.glow.position.set((s.x - 640) * U, y, DEPTH / 2 + 0.3); T.glow.scale.set(s.w * U * 2.2, 2.2, 1); } };
  // chunks: [{ x, y (world, local to the tower), w (game), i, sp, r (roll), alpha }]
  const showChunks = (ti, list, skin) => towers[ti].chunks.forEach((s, k) => { const c = list[k]; if (!c) { s.g.visible = false; return; } poseSlab(s, skin, { w: c.w, i: c.i, sp: c.sp }); s.g.position.set(c.x, c.y, c.z || 0); s.g.rotation.set(c.rx || 0, 0, c.r || 0); });

  // ---- a hover pad per tower (behind it): a white disc with a glowing rim and a big drop button on a little stand
  const pads = TX.map((x, ti) => { const g = new THREE.Group(); scene.add(g); const col = ti ? "#ff6fae" : "#ffd23f";
    g.add(mesh(new THREE.CylinderGeometry(0.62, 0.5, 0.14, 40), std("#f6f4fa", 0.4), 0, -0.07, 0));
    const rim = mesh(new THREE.TorusGeometry(0.6, 0.045, 10, 48), std(col, 0.4, { emissive: col, emissiveIntensity: 0.6 }), 0, -0.02, 0, false); rim.rotation.x = Math.PI / 2; g.add(rim);
    const under = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(ti ? "255,111,174" : "255,210,63"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.7 })); under.scale.set(1.6, 0.7, 1); under.position.y = -0.22; under.userData.noInk = true; g.add(under);
    const cx = ti ? -0.5 : 0.5, cz = 0.12;   // the button stands at the builder's side, toward the other tower
    const post = mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.46, 12), std("#3a3a5a", 0.5), cx, 0.23, cz); g.add(post);
    const head = mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.09, 24), std("#3a3a5a", 0.5), cx, 0.48, cz); g.add(head);
    const btn = mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.07, 24), std(ti ? "#ff3d7f" : "#ffcf2e", 0.35, { emissive: ti ? "#ff3d7f" : "#ffcf2e", emissiveIntensity: 0.35 }), cx, 0.55, cz); g.add(btn);
    return { g, btn, rim, under }; });
  // the pad hovers behind the tower top: n = the tower's top floor; press 0..1 pushes the button down
  const setPad = (ti, n, o = {}) => { const p = pads[ti]; p.g.visible = o.vis ?? true; const bob = Math.sin((o.t || 0) * 2.2 + ti) * 0.03; p.g.position.set(TX[ti] + (o.dx || 0), topY(n) + 0.06 + bob, -(DEPTH / 2 + 0.72)); p.btn.position.y = 0.55 - (o.press || 0) * 0.045; p.btn.material.emissiveIntensity = 0.35 + (o.press || 0) * 0.8; return p.g.position.clone(); };

  // ---- sparks / stars (additive points), filled by the film each frame
  const dotT = glowTex("255,255,255", 64);
  const pool = (n, size) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dotT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); p.frustumCulled = false; p.userData.noInk = true; p.renderOrder = 7; scene.add(p);
    let k = 0; return { p, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v, c, m = 1) { if (k >= n) return; geo.attributes.position.setXYZ(k, v.x, v.y, v.z); const cc = typeof c === "string" ? new THREE.Color(c) : c; geo.attributes.color.setXYZ(k, cc.r * m, cc.g * m, cc.b * m); k++; },
      done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k); } }; };
  const sparks = pool(3000, 0.22), puffsFx = pool(600, 0.9);
  // a white ring (the game's perfect-drop ring) per tower
  const rings = TX.map(() => { const m = mesh(new THREE.TorusGeometry(1, 0.035, 8, 64), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false, toneMapped: false }), 0, 0, 0, false); m.rotation.x = Math.PI / 2; m.userData.noInk = true; m.visible = false; m.renderOrder = 6; scene.add(m); return m; });
  const showRing = (ti, x, y, r, k, col = "#ffffff") => { const m = rings[ti]; m.visible = k >= 0 && k < 1; if (!m.visible) return; m.position.set(x, y, 0); m.scale.set(r, r * 0.6, 1); m.material.color.set(col); m.material.opacity = 1 - k; };

  // ---- altitude: a = floors (the game's A); sets the sky, stars, sun, fog, the city / cloud carpet / planet
  const setAlt = (a, o = {}) => { const [tp, bt] = skyAt(a); domeM.uniforms.top.value.copy(col3(tp)); domeM.uniforms.bot.value.copy(col3(bt));
    const space = smooth((a - 30) / 20); domeM.uniforms.low.value.copy(col3(mix3(bt, [120, 170, 230], 0.3 * (1 - space))));
    night = clamp((175 - (bt[0] * 0.3 + bt[1] * 0.59 + bt[2] * 0.11)) / 110);
    const sa = smooth((a - 22) / 22); stars.material.opacity = sa;
    const pa = smooth((a - 26) / 16); planet.material.opacity = pa; moon.material.opacity = pa;
    sunGlow.material.opacity = 1 - smooth((a - 30) / 20) * 0.7;
    const low = a < (o.cityTo ?? 26); city.visible = o.city ?? low; clouds.visible = o.clouds ?? (a > 8); earth.visible = atmo.visible = o.earth ?? (a > 30);
    cloudM.color.set(night > 0.5 ? "#dfe4ff" : "#ffffff"); cloudM.emissive.set(night > 0.4 ? "#7f8ad8" : "#dfe8ff"); cloudM.emissiveIntensity = night > 0.4 ? 0.18 : 0.25;
    scene.fog.color.copy(col3(bt)); scene.fog.near = lerp(140, 400, space); scene.fog.far = lerp(700, 2400, space);
    hemi.intensity = lerp(0.7, 0.5, space); hemi.color.copy(col3(mix3([216, 236, 255], [150, 140, 255], space))); hemi.groundColor.copy(col3(mix3([106, 154, 90], [90, 120, 200], smooth((a - 10) / 20))));
    amb.intensity = lerp(0.5, 0.42, space); sun.intensity = lerp(2.1, 2.3, space); sun.color.set(space > 0.5 ? "#fff8ee" : "#fff4e4"); };
  setAlt(2);

  function focus(p, rad = 20) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 150); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 3, 0), 20);
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.45, radius: 0.5, threshold: 0.88 }, post: {}, sunDir };
  return { ...set, set, sun, hemi, amb, focus, setAlt, showTower, showSlide, showChunks, setPad, pads, towers, sparks, puffsFx, showRing, clouds, city, earth, stars, planet, moon, get night() { return night; } };
}
