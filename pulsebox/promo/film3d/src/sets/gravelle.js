// GRAVELLE: the world of "Core Dive". Planet Gravelle from Dig Deep (dig-deep.html), built as a blocky diorama.
//   world: a cutaway of the ground, like an ant farm. The front face (z = 0, facing the camera) is a wall of blocks, ten
//     layers deep, each layer the game's own colours and character (LAYERS, line 338: Topsoil, Red Clay, Stone, Crystal
//     Caves, Ice Shelf, Fossil Beds, Mushroom Caverns, Lava Rock, Ancient Ruins, The Core), with the game's ores set in the
//     rock (ORES, line 352). Dug blocks go, leaving a tunnel with the layer's darker back wall. At the bottom, the core
//     chamber and the planet's heart (a big glowing gem with a face, asleep). On top (z < 0): the town, frozen: studded
//     snow plates, blocky houses and trees with snow on them, a snowman, the base pad, the red FUEL tower and the SHOP
//     (both drawn at the game's base, lines 1850 and 1878). warm(k) thaws it: snow off, grass and flowers, a blue sky.
//   space: Planet Gravelle as a voxel ball cut in half, its rings the ten layers, the sleeping heart at the middle.
// Block size BS; row r (0 at the top) spans y in [-(r+1) BS, -r BS]; column c is centred on x = c BS. GY: the snow top.
import * as THREE from "three";
import { V, clamp, lerp, rng } from "./kit.js";

const TAU = Math.PI * 2;
export const BS = 2, ROWS = 130, LH = 10, NC = 38, GY = 0.25;
export const cx = (c) => c * BS, ry = (r) => -(r + 0.5) * BS;
// the game's layers (dig-deep.html lines 338-348)
export const LAYERS = [
  { name: "Topsoil", col: "#8a5a36", c2: "#6e4428", bg: "#2e1c10", fx: "dirt", desc: "Soft dirt with coal and copper. Easy digging!" },
  { name: "Red Clay", col: "#b0603c", c2: "#8e4a2c", bg: "#361810", fx: "clay", desc: "Sticky clay. Watch for gas pockets and boulders." },
  { name: "Stone", col: "#6c6e78", c2: "#55575f", bg: "#1c1d22", fx: "stone", desc: "Hard gray stone full of iron and silver." },
  { name: "Crystal Caves", col: "#4c3f82", c2: "#3a2f68", bg: "#140f2a", fx: "crystal", glow: "#c890ff", desc: "Huge glowing caves. Cave worms live here!" },
  { name: "Ice Shelf", col: "#86bcd8", c2: "#6aa0c0", bg: "#10222e", fx: "ice", glow: "#a0e8ff", desc: "Frozen rock with frost gems and platinum." },
  { name: "Fossil Beds", col: "#c0a676", c2: "#a08860", bg: "#2a2014", fx: "fossil", desc: "Old bones everywhere. Great for the museum!" },
  { name: "Mushroom Caverns", col: "#33485c", c2: "#283a4c", bg: "#0c1418", fx: "mush", glow: "#60ffc8", desc: "Giant glowing mushrooms and lots of worms." },
  { name: "Lava Rock", col: "#3e2626", c2: "#2c1a1a", bg: "#1a0806", fx: "lava", glow: "#ff6a20", desc: "Hot! Lava pools burn your hull fast." },
  { name: "Ancient Ruins", col: "#8a7450", c2: "#6e5a3c", bg: "#1e160c", fx: "ruin", glow: "#ffc860", desc: "A lost city. Look for treasure rooms!" },
  { name: "The Core", col: "#5c2654", c2: "#461c40", bg: "#1c0618", fx: "core", glow: "#ff60d0", desc: "The glowing heart of the planet is near!" },
];
// the game's ores (line 352): name, value, colour, highlight, first and last layer
export const ORES = [null, ["Coal", 4, "#2c2c34", "#8a8aa0", 0, 1], ["Copper", 9, "#d9824a", "#ffc090", 0, 2], ["Tin", 15, "#aeb8c2", "#f0f6fa", 1, 2], ["Iron", 24, "#a8644a", "#e8a888", 1, 3],
  ["Silver", 38, "#dfe6ee", "#ffffff", 2, 4], ["Quartz", 55, "#f0d4ff", "#ffffff", 3, 4], ["Amethyst", 80, "#a858ff", "#e8c8ff", 3, 5], ["Frost Gem", 110, "#6ad8ff", "#e0f8ff", 4, 5], ["Platinum", 140, "#d0dce4", "#ffffff", 4, 6],
  ["Amber", 175, "#ffa820", "#fff0a0", 5, 6], ["Gold", 220, "#ffcc30", "#fff6b0", 5, 7], ["Emerald", 290, "#30d868", "#c0ffd0", 6, 7], ["Glow Pearl", 370, "#a0fff0", "#ffffff", 6, 8], ["Ruby", 470, "#ff2848", "#ffb0c0", 7, 8],
  ["Fire Opal", 590, "#ff7a28", "#ffe0a0", 7, 9], ["Star Metal", 740, "#90b0ff", "#ffffff", 8, 9], ["Diamond", 930, "#d8ffff", "#ffffff", 8, 9], ["Core Shard", 1200, "#ff58d0", "#ffd0f4", 9, 9]].map((o) => o && { name: o[0], v: o[1], col: o[2], hi: o[3], from: o[4], to: o[5] });
export const ORE = Object.fromEntries(ORES.filter(Boolean).map((o, i) => [o.name, i + 1]));

const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ctex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const std = (color, rough = 0.75, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const col = (h) => new THREE.Color(h);
const hexMix = (a, b, k) => "#" + col(a).lerp(col(b), k).getHexString();
const lighten = (h, k) => hexMix(h, "#ffffff", k), darken = (h, k) => hexMix(h, "#000000", k);
// a brighter, more saturated version of a game colour (the film's toon world is sunnier than the game's dark mine)
const pop = (h, l = 0.12, s = 0.15) => { const c = col(h), hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, Math.min(1, hsl.s + s), Math.min(0.9, hsl.l + l)); return "#" + c.getHexString(); };

// a soft toon ramp like the clean look's (a smooth terminator, a deep shadow side)
let ramp = null;
export function toonRamp() { if (ramp) return ramp; const N = 64, d = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { const x = i / (N - 1), k = clamp((x - 0.4) / 0.26), s = k * k * (3 - 2 * k), v = Math.round(255 * (0.5 + 0.46 * s + 0.04 * Math.max(0, (x - 0.75) / 0.25))); d.set([v, v, v, 255], i * 4); }
  ramp = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true; return ramp; }
const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: toonRamp(), ...o });

// ------------------------------------------------------------------ block faces: a bevelled tile with each layer's look
function blockTex(L, glowOnly = false) {
  const S = 128, c = canvas(S, S), g = c.getContext("2d"), ly = LAYERS[L], r = rng(31 + L * 7), base = L >= 6 ? pop(ly.col, 0.05, 0.12) : pop(ly.col), dk = darken(base, 0.3), lt = lighten(base, 0.22), gl = ly.glow || "#ffffff";
  if (glowOnly) { g.fillStyle = "#000000"; g.fillRect(0, 0, S, S); } else {
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    g.fillStyle = lt; g.beginPath(); g.moveTo(0, 0); g.lineTo(S, 0); g.lineTo(S - 12, 12); g.lineTo(12, 12); g.lineTo(12, S - 12); g.lineTo(0, S); g.fill();
    g.fillStyle = dk; g.beginPath(); g.moveTo(S, S); g.lineTo(0, S); g.lineTo(12, S - 12); g.lineTo(S - 12, S - 12); g.lineTo(S - 12, 12); g.lineTo(S, 0); g.fill();
    g.fillStyle = hexMix(base, dk, 0.25); g.fillRect(12, 12, S - 24, S - 24);
    g.fillStyle = base; g.fillRect(16, 16, S - 32, S - 32);
  }
  const G = (fill) => (glowOnly ? (g.fillStyle = "#ffffff") : (g.fillStyle = fill));
  switch (ly.fx) {
    case "dirt": for (let i = 0; i < 9; i++) { G(i % 2 ? dk : lt); g.beginPath(); g.ellipse(20 + r() * 88, 20 + r() * 88, 4 + r() * 6, 3 + r() * 4, r() * 3, 0, TAU); if (!glowOnly) g.fill(); } break;
    case "clay": for (let i = 0; i < 4; i++) { if (glowOnly) break; g.fillStyle = i % 2 ? lt : dk; g.fillRect(18, 26 + i * 22 + r() * 6, 92, 5); } break;
    case "stone": if (!glowOnly) { g.strokeStyle = dk; g.lineWidth = 4; g.beginPath(); g.moveTo(30, 24); g.lineTo(52, 60); g.lineTo(44, 98); g.moveTo(52, 60); g.lineTo(92, 74); g.stroke(); } break;
    case "crystal": for (let i = 0; i < 3; i++) { G("#c890ff"); const x = 26 + i * 34 + r() * 8, y = 96 - r() * 20; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x, y - 30 - r() * 14); g.lineTo(x + 9, y); g.fill(); } break;
    case "ice": if (!glowOnly) { g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 5; g.beginPath(); g.moveTo(28, 40); g.lineTo(58, 28); g.moveTo(60, 90); g.lineTo(96, 70); g.stroke(); } for (let i = 0; i < 3; i++) { G("#ffffff"); g.beginPath(); g.arc(24 + r() * 80, 24 + r() * 80, 3, 0, TAU); g.fill(); } break;
    case "fossil": if (!glowOnly) { g.strokeStyle = "#f6eedc"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(36, 70); g.lineTo(84, 52); g.stroke(); for (const [x, y] of [[36, 70], [84, 52]]) { g.fillStyle = "#f6eedc"; g.beginPath(); g.arc(x - 4, y - 4, 6, 0, TAU); g.arc(x + 4, y + 4, 6, 0, TAU); g.fill(); } } break;
    case "mush": for (let i = 0; i < 5; i++) { G("#60ffc8"); g.beginPath(); g.arc(22 + r() * 84, 22 + r() * 84, 4 + r() * 4, 0, TAU); g.fill(); } break;
    case "lava": { G("#ff7a20"); g.strokeStyle = glowOnly ? "#ffffff" : "#ff8a2a"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(20, 40 + r() * 20); g.lineTo(54, 62); g.lineTo(70, 44); g.lineTo(108, 70 + r() * 20); g.moveTo(54, 62); g.lineTo(60, 104); g.stroke(); } break;
    case "ruin": if (!glowOnly) { g.strokeStyle = dk; g.lineWidth = 5; for (let y = 16; y < 112; y += 32) { g.beginPath(); g.moveTo(16, y); g.lineTo(112, y); g.stroke(); const o = (y / 32) % 2 ? 0 : 24; for (let x = 16 + o; x < 112; x += 48) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } } else { G("#ffc860"); g.fillRect(60, 60, 8, 8); } break;
    case "core": { g.strokeStyle = glowOnly ? "#ffffff" : "#ff60d0"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(24, 30); g.quadraticCurveTo(64, 56, 60, 104); g.moveTo(62, 66); g.quadraticCurveTo(84, 60, 104, 34); g.stroke(); } break;
  }
  if (!glowOnly) { g.strokeStyle = "rgba(20,12,16,.55)"; g.lineWidth = 4; g.strokeRect(2, 2, S - 4, S - 4); }
  return ctex(c, !glowOnly);
}
// studded ground plates (snow or grass: the colour comes from the material, the texture is light/dark only)
function studTex() {
  const S = 128, c = canvas(S, S), g = c.getContext("2d");
  g.fillStyle = "#e6e6e6"; g.fillRect(0, 0, S, S);
  g.strokeStyle = "rgba(0,0,0,.22)"; g.lineWidth = 3; g.strokeRect(1.5, 1.5, S - 3, S - 3);
  for (const [x, y] of [[32, 32], [96, 32], [32, 96], [96, 96]]) { g.fillStyle = "#c4c4c4"; g.beginPath(); g.arc(x + 2, y + 4, 15, 0, TAU); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill(); g.fillStyle = "#f2f2f2"; g.beginPath(); g.arc(x - 3, y - 3, 8, 0, TAU); g.fill(); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ------------------------------------------------------------------ particles (filled every frame by the film)
function pools(scene) {
  const dot = (() => { const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
  const sq = (() => { const c = canvas(32, 32), g = c.getContext("2d"); g.fillStyle = "#1d1b1f"; g.fillRect(0, 0, 32, 32); g.fillStyle = "#ffffff"; g.fillRect(5, 5, 22, 22); return ctex(c); })();
  const pool = (n, mat) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.userData.noInk = true; p.renderOrder = 5; scene.add(p);
    let k = 0; return { p, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v, c, m = 1) { if (k >= n) return; geo.attributes.position.setXYZ(k, v.x, v.y, v.z); geo.attributes.color.setXYZ(k, c.r * m, c.g * m, c.b * m); k++; },
      done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k); } }; };
  return {
    sparks: pool(3000, new THREE.PointsMaterial({ size: 0.22, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })),
    chips: pool(2000, new THREE.PointsMaterial({ size: 0.26, map: sq, vertexColors: true, alphaTest: 0.5 })),
    snow: pool(3000, new THREE.PointsMaterial({ size: 0.16, map: dot, color: "#ffffff", transparent: true, depthWrite: false, opacity: 0.95 })),
  };
}

// ================================================================== the world (the cutaway and the town)
export function createWorld() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 900);
  const sun = new THREE.DirectionalLight(0xfff2e0, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 300; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xd8e8ff, 0x6a5a4a, 0.85), amb = new THREE.AmbientLight(0xffffff, 0.45); scene.add(hemi, amb);
  const sunDir = new THREE.Vector3(0.45, 0.62, 0.64).normalize();
  scene.fog = new THREE.Fog(0xdde6f0, 70, 260);
  const focus = (p, rad = 18) => { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 120); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); };

  // ---- the sky: a dome that goes from a cold grey-blue to a warm bright blue with gold at the horizon
  const skyU = { warm: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float warm; varying vec3 vP; void main() { float h = clamp(vP.y * 2.2, -0.2, 1.0);
      vec3 cT = vec3(0.56, 0.66, 0.80), cH = vec3(0.88, 0.92, 0.97), wT = vec3(0.20, 0.50, 0.94), wH = vec3(1.0, 0.86, 0.60);
      vec3 top = mix(cT, wT, warm), hor = mix(cH, wH, warm); vec3 c = mix(hor, top, smoothstep(0.0, 1.0, h)); gl_FragColor = vec4(c, 1.0); }` }));
  sky.userData.noInk = true; sky.renderOrder = -10; scene.add(sky);

  // ---- the cutaway: instanced blocks, one mesh per layer (+ bedrock)
  const N = ROWS * (2 * NC + 1), cellIdx = new Int32Array(N).fill(-1), cellL = new Uint8Array(N);
  const cid = (c, r) => (r * (2 * NC + 1) + (c + NC));
  const blockMats = [], blockMeshes = [];
  const geo = new THREE.BoxGeometry(BS, BS, BS); geo.translate(0, 0, -BS / 2);
  const warmU = { warmY: { value: 9999 }, warmK: { value: 0 } };   // the light wave rising up the layers (y above which nothing is lit yet)
  const addWarm = (m) => { m.onBeforeCompile = (sh) => { sh.uniforms.warmY = warmU.warmY; sh.uniforms.warmK = warmU.warmK;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vWY;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvec4 wp0 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwp0 = instanceMatrix * wp0;\n#endif\nvWY = (modelMatrix * wp0).y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float warmY, warmK; varying float vWY;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat wf = warmK * smoothstep(warmY + 0.5, warmY - 3.0, vWY); float wb = warmK * exp(-pow((vWY - warmY) / 2.2, 2.0));\ntotalEmissiveRadiance += vec3(1.0, 0.62, 0.3) * (wf * 0.22 + wb * 0.9);"); };
    m.customProgramCacheKey = () => "warm1"; return m; };
  const rowsOf = (L) => (L < 10 ? [L * LH, L * LH + LH] : [100, ROWS]);
  // the core chamber (an oval room in The Core layer, with the heart on its floor)
  const CH = { c: 0, r: 95.5, a: 6.6, b: 3.9 };
  const inChamber = (c, r) => r >= 91 && r < 100 && Math.hypot((c - CH.c) / CH.a, (r + 0.5 - CH.r) / CH.b) < 1 && !(r >= 98 && Math.abs(c) <= 1);
  for (let L = 0; L <= 10; L++) {
    const [r0, r1] = rowsOf(L), cells = [];
    for (let r = r0; r < r1; r++) for (let c = -NC; c <= NC; c++) if (!inChamber(c, r)) cells.push([c, r]);
    const m = L < 10 ? toon({ map: blockTex(L), emissive: LAYERS[L].glow ? col(LAYERS[L].glow) : col("#000000"), emissiveMap: LAYERS[L].glow ? blockTex(L, true) : null, emissiveIntensity: LAYERS[L].glow ? 0.7 : 0 })
      : toon({ color: "#2a2230" });
    addWarm(m); blockMats.push(m);
    const im = new THREE.InstancedMesh(geo, m, cells.length); im.castShadow = false; im.receiveShadow = true; im.userData.noInk = true; im.frustumCulled = false;
    const r = rng(77 + L), mt = new THREE.Matrix4(), cc = new THREE.Color();
    cells.forEach(([c, rr], i) => { mt.makeTranslation(cx(c), ry(rr) , 0); im.setMatrixAt(i, mt); const v = 0.86 + r() * 0.14; im.setColorAt(i, cc.setRGB(v, v, v)); const id = cid(c, rr); cellIdx[id] = i; cellL[id] = L; });
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; scene.add(im); blockMeshes.push(im);
  }
  // back walls: each layer's dark colour behind the blocks (what you see down a tunnel)
  for (let L = 0; L <= 10; L++) { const [r0, r1] = rowsOf(L), h = (r1 - r0) * BS, c0 = L < 10 ? hexMix(LAYERS[L].bg, LAYERS[L].col, 0.2) : "#141018";
    const S = 64, cv = canvas(S, S), g = cv.getContext("2d"); g.fillStyle = c0; g.fillRect(0, 0, S, S); g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 3; g.strokeRect(0, 0, S, S); const t = ctex(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2 * NC + 1, r1 - r0);
    const m = addWarm(toon({ map: t, emissive: L < 10 && LAYERS[L].glow ? col(LAYERS[L].glow) : col("#000"), emissiveIntensity: L < 10 && LAYERS[L].glow ? 0.08 : 0 })); blockMats.push(m);
    const p = new THREE.Mesh(new THREE.PlaneGeometry((2 * NC + 1) * BS, h), m); p.position.set(0, -r0 * BS - h / 2, -BS - 0.01); p.receiveShadow = true; p.userData.noInk = true; scene.add(p); }
  // ores: small gem cubes set into the face of a block (seeded; the film places its own on the tunnel's path)
  const oreAt = new Map(), oreR = rng(911);
  for (let r = 1; r < 100; r++) for (let c = -NC; c <= NC; c++) { if (inChamber(c, r) || c === 0 || Math.abs(c) === 1 && r < 14) continue; const L = Math.floor(r / LH); if (oreR() > 0.1) continue;
    const opts = ORES.map((o, k) => (o && o.from <= L && o.to >= L ? k : 0)).filter(Boolean); oreAt.set(cid(c, r), opts[Math.floor(oreR() * opts.length)]); }
  const oreTex = (() => { const S = 64, c = canvas(S, S), g = c.getContext("2d"); g.fillStyle = "#c8c8c8"; g.fillRect(0, 0, S, S); g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(0, 0); g.lineTo(S, 0); g.lineTo(0, S); g.fill(); g.fillStyle = "#e6e6e6"; g.fillRect(10, 10, 26, 26); g.fillStyle = "#ffffff"; g.fillRect(12, 12, 12, 12); g.fillStyle = "#9a9a9a"; g.beginPath(); g.moveTo(S, S); g.lineTo(S, 20); g.lineTo(20, S); g.fill(); return ctex(c); })();
  const oreMesh = (() => { const g = new THREE.BoxGeometry(0.62, 0.62, 0.34); g.translate(0, 0, 0.08);
    const m = toon({ map: oreTex, emissive: "#ffffff", emissiveIntensity: 0.1 }); const im = new THREE.InstancedMesh(g, m, 6000); im.count = 0; im.userData.noInk = true; im.frustumCulled = false; scene.add(im); return im; })();
  const inkOre = (() => { const g = new THREE.BoxGeometry(0.76, 0.76, 0.34); g.translate(0, 0, 0.06); const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: "#1d1b1f" }), 6000); im.count = 0; im.userData.noInk = true; im.frustumCulled = false; scene.add(im); return im; })();
  const setOre = (c, r, k) => { if (k) oreAt.set(cid(c, r), k); else oreAt.delete(cid(c, r)); };
  // dug(c, r) -> 1 (all there) .. 0 (gone); called by the film every frame
  const stateNow = new Float32Array(N).fill(1), mt = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  function setDug(fn, shake = 0, t = 0) {
    const dirty = new Set();
    for (let r = 0; r < ROWS; r++) for (let c = -NC; c <= NC; c++) { const id = cid(c, r); if (cellIdx[id] < 0) continue; const k = fn(c, r); if (k === stateNow[id] && !(k < 1 && k > 0)) continue; stateNow[id] = k;
      const s = k <= 0 ? 0.0001 : k >= 1 ? 1 : 0.35 + 0.65 * k, jx = k < 1 && k > 0 ? Math.sin(t * 90 + c) * 0.04 * shake : 0;
      pv.set(cx(c) + jx, ry(r), -BS / 2 + BS / 2 * s); mt.compose(pv, q, sv.set(s, s, s)); blockMeshes[cellL[id]].setMatrixAt(cellIdx[id], mt); dirty.add(cellL[id]); }
    dirty.forEach((L) => (blockMeshes[L].instanceMatrix.needsUpdate = true));
    // ores ride on their blocks
    let n = 0; oreAt.forEach((k, id) => { const st = stateNow[id]; if (st <= 0.02 || n >= 5990) return; const r = Math.floor(id / (2 * NC + 1)), c = (id % (2 * NC + 1)) - NC, o = ORES[k];
      const gem = /Gem|Quartz|Amethyst|Emerald|Ruby|Diamond|Shard|Star/.test(o.name), s = st >= 1 ? 1 : 0.35 + 0.65 * st, oc = col(pop(o.col === "#2c2c34" ? "#3a3a48" : o.col, 0.04, 0.12));
      for (const [ox, oy, sc] of [[-0.28, 0.18, 1.15], [0.36, -0.3, 0.8], [-0.1, -0.5, 0.55]]) { q.setFromAxisAngle(V(0, 0, 1), gem ? Math.PI / 4 : 0.15 * Math.sin(id + ox * 9)); pv.set(cx(c) + ox * s, ry(r) + oy * s, (s - 1) * BS * 0.5); mt.compose(pv, q, sv.set(s * sc, s * sc, s));
        oreMesh.setMatrixAt(n, mt); inkOre.setMatrixAt(n, mt); oreMesh.setColorAt(n, oc); n++; } });
    q.identity(); oreMesh.count = inkOre.count = n; oreMesh.instanceMatrix.needsUpdate = inkOre.instanceMatrix.needsUpdate = true; if (oreMesh.instanceColor) oreMesh.instanceColor.needsUpdate = true;
  }

  // ---- the snow crust on top: front strip in per-column pieces (the shaft column can open), and the ground behind
  const stud = studTex();
  const snowC = col("#f2f6ff"), grassC = col("#6ad05a"), crustM = toon({ map: stud, color: snowC.clone() });
  const crustFront = []; for (let c = -NC; c <= NC; c++) { const m = bx(BS, GY, BS, crustM, cx(c), GY / 2, -BS / 2); m.castShadow = false; m.userData.noInk = true; stud.repeat.set(1, 1); scene.add(m); crustFront.push(m); }
  const crustSide = toon({ color: "#dfe8f4" }); crustFront.forEach((m) => { m.material = [crustSide, crustSide, crustM, crustSide, crustSide, crustSide]; });
  const ground = (() => { const t = stud.clone(); t.needsUpdate = true; t.repeat.set(140, 70); const m = toon({ map: t, color: snowC.clone() }); const p = mesh(new THREE.PlaneGeometry(280, 140), m, 0, GY, -BS - 70); p.rotation.x = -Math.PI / 2; p.castShadow = false; p.userData.noInk = true; scene.add(p); return m; })();
  const groundMats = [crustM, ground];

  // ---- the town
  const town = new THREE.Group(); scene.add(town);
  const snowCaps = [], flowers = [], warmLights = [];
  const capM = std("#f8fbff", 0.9);
  const cap = (w, d, x, y, z, parent = town, h = 0.22) => { const m = bx(w, h, d, capM, x, y + h / 2, z); parent.add(m); snowCaps.push(m); return m; };
  // the base pad (game: PAD columns 17-22, the landing pad lights at both ends, line 1897)
  const PADX = -5.2, PADZ = -1.1;
  const pad = new THREE.Group(); pad.position.set(PADX, GY, PADZ); town.add(pad);
  { const c = canvas(256, 128), g = c.getContext("2d"); g.fillStyle = "#3a3a46"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#ffd23f"; for (let k = -2; k < 14; k++) { g.beginPath(); g.moveTo(k * 24, 128); g.lineTo(k * 24 + 12, 112); g.lineTo(k * 24 + 24, 112); g.lineTo(k * 24 + 12, 128); g.fill(); g.beginPath(); g.moveTo(k * 24, 0); g.lineTo(k * 24 + 12, 16); g.lineTo(k * 24 + 24, 16); g.lineTo(k * 24 + 12, 0); g.fill(); }
    g.strokeStyle = "#ffd23f"; g.lineWidth = 8; g.beginPath(); g.arc(128, 64, 30, 0, TAU); g.stroke(); g.font = "400 40px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd23f"; g.fillText("B", 128, 66);
    const top = toon({ map: ctex(c) }), side = std("#2a2a34", 0.6); const p = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 2.1), [side, side, top, side, side, side]); p.position.y = 0.11; p.castShadow = true; p.receiveShadow = true; pad.add(p);
    for (const sx of [-1, 1]) { pad.add(bx(0.14, 0.9, 0.14, std("#50505c"), sx * 2.25, 0.45, 0.85)); const l = bx(0.22, 0.22, 0.22, std("#5aff80", 0.3, { emissive: "#3aff60", emissiveIntensity: 1.2 }), sx * 2.25, 1.0, 0.85); pad.add(l); warmLights.push(l); } }
  // the fuel tower: a striped red tank on braced legs with a hose to a pump (line 1878)
  const tower = new THREE.Group(); tower.position.set(-10.2, GY, -4.2); town.add(tower);
  { const leg = std("#4a5260", 0.6); for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) tower.add(bx(0.22, 3.6, 0.22, leg, x, 1.8, z));
    tower.add(bx(1.9, 0.14, 0.14, leg, 0, 1.2, 0.8)); tower.add(bx(1.9, 0.14, 0.14, leg, 0, 2.4, 0.8));
    const tank = mesh(new THREE.CylinderGeometry(1.45, 1.45, 2.2, 20), std("#e04040", 0.5), 0, 4.7, 0); tower.add(tank); cap(2.4, 2.4, 0, 5.8, 0, tower, 0.26).scale.set(1, 1, 1);
    tower.add(mesh(new THREE.CylinderGeometry(1.47, 1.47, 0.3, 20), std("#ffffff", 0.5), 0, 4.0, 0));
    const c = canvas(256, 96), g = c.getContext("2d"); g.font = "400 76px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("FUEL", 128, 52);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.75), new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true })); s.position.set(0, 4.95, 1.47); s.userData.noInk = true; tower.add(s); tower.userData.sign = s;
    tower.add(bx(0.6, 1.2, 0.5, std("#e8e8ee", 0.5), 1.8, 0.6, 1.2)); tower.add(bx(0.4, 0.26, 0.06, std("#3a9a5a", 0.4, { emissive: "#2a8a4a", emissiveIntensity: 0.5 }), 1.8, 0.85, 1.46)); }
  // the shop (line 1850): a blocky store with an awning and a sign
  const shop = new THREE.Group(); shop.position.set(6.8, GY, -6.5); town.add(shop);
  { shop.add(bx(5.2, 3.2, 3.6, std("#f4e2c0", 0.8), 0, 1.6, 0)); shop.add(bx(5.6, 0.4, 4.0, std("#8a4a2a", 0.7), 0, 3.4, 0)); cap(5.6, 4.0, 0, 3.6, 0, shop, 0.3);
    for (let i = 0; i < 5; i++) shop.add(bx(1.04, 0.22, 1.1, std(i % 2 ? "#ffffff" : "#ff4d6d", 0.7), -2.08 + i * 1.04, 2.55, 2.3));
    shop.add(bx(1.1, 1.8, 0.1, std("#6a3a22", 0.7), 0, 0.9, 1.81)); const win = std("#ffe8a0", 0.3, { emissive: "#ffcc60", emissiveIntensity: 0.9 }); for (const x of [-1.7, 1.7]) { shop.add(bx(1.2, 1.0, 0.1, win, x, 1.4, 1.81)); }
    const c = canvas(512, 160), g = c.getContext("2d"); g.fillStyle = "#2a1a10"; g.beginPath(); g.roundRect(6, 6, 500, 148, 30); g.fill(); g.font = "400 108px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd23f"; g.fillText("SHOP", 256, 86);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.88), new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true })); s.position.set(0, 4.05, 2.02); s.userData.noInk = true; shop.add(s); shop.userData.sign = s; }
  // houses: a box, a stepped blocky roof, a door, lit windows, a chimney; snow on the roof
  const houses = [];
  const house = (x, z, w, h, d, wall, roof, ry = 0) => { const hg = new THREE.Group(); hg.position.set(x, GY, z); hg.rotation.y = ry; town.add(hg); houses.push(hg);
    hg.add(bx(w, h, d, std(wall, 0.8), 0, h / 2, 0)); const rm = std(roof, 0.7);
    for (let i = 0; i < 3; i++) { const ww = w + 0.5 - i * (w / 3.2), y = h + 0.25 + i * 0.5; hg.add(bx(ww, 0.5, d + 0.5, rm, 0, y, 0)); cap(ww + 0.04, d + 0.54, 0, y + 0.25, 0, hg, 0.16); }
    hg.add(bx(0.5, 1.2, 0.5, std("#8a6a5a"), w * 0.28, h + 1.2, -d * 0.15)); hg.add(bx(0.9, 1.5, 0.1, std("#6a3a22"), -w * 0.18, 0.75, d / 2 + 0.03));
    const win = std("#ffe8a0", 0.3, { emissive: "#ffcc60", emissiveIntensity: 0.8 }); hg.add(bx(0.8, 0.8, 0.1, win, w * 0.22, h * 0.58, d / 2 + 0.03)); return hg; };
  house(-15.5, -9, 5, 3.4, 4, "#8ad0ff", "#3a5aa8", 0.25); house(-3.2, -12, 4.6, 3.8, 4, "#ffd0e0", "#c03a5a", 0.05); house(14.5, -12, 5, 3.6, 4, "#d0ffb0", "#4a8a3a", -0.3);
  house(-22, -18, 5, 4, 4, "#fff0a0", "#b06a2a", 0.4); house(4, -20, 5.5, 4.2, 4.4, "#e0c8ff", "#5a3a9a", 0); house(22, -22, 5, 3.4, 4, "#ffc8a0", "#a04a2a", -0.4); house(-10, -24, 4.4, 3.6, 4, "#b0f0f0", "#2a7a8a", 0.2);
  // trees: trunk and stacked leaf cubes (snow on each)
  const trees = [];
  const tree = (x, z, s = 1) => { const tg = new THREE.Group(); tg.position.set(x, GY, z); tg.scale.setScalar(s); town.add(tg); trees.push(tg);
    tg.add(bx(0.5, 1.4, 0.5, std("#7a4a2a", 0.8), 0, 0.7, 0)); const lm = std("#3aa84a", 0.8), lm2 = std("#2f8f40", 0.8);
    tg.add(bx(2.0, 1.2, 2.0, lm2, 0, 1.9, 0)); cap(2.04, 2.04, 0, 2.5, 0, tg, 0.18); tg.add(bx(1.4, 1.0, 1.4, lm, 0, 3.0, 0)); cap(1.44, 1.44, 0, 3.5, 0, tg, 0.18); tg.add(bx(0.8, 0.7, 0.8, lm2, 0, 3.85, 0)); cap(0.84, 0.84, 0, 4.2, 0, tg, 0.16); return tg; };
  [[-13, -3.5, 1], [-18, -6, 1.2], [12, -3, 0.9], [17, -5, 1.1], [-7.5, -8.5, 0.9], [9.5, -15, 1.1], [-26, -10, 1.3], [26, -10, 1.2], [-1, -26, 1.2], [-17, -28, 1.3], [16, -28, 1.2], [30, -18, 1.4], [-32, -20, 1.4]].forEach(([x, z, s]) => tree(x, z, s));
  // a snowman (melts when it warms up: it sinks into a puddle, the carrot and hat left on top)
  const snowman = new THREE.Group(); snowman.position.set(3.6, GY, -3.2); town.add(snowman);
  const smBody = new THREE.Group(); snowman.add(smBody);
  { const sm = std("#ffffff", 0.9); smBody.add(bx(1.3, 1.1, 1.3, sm, 0, 0.55, 0)); smBody.add(bx(1.0, 0.85, 1.0, sm, 0, 1.5, 0)); smBody.add(bx(0.75, 0.7, 0.75, sm, 0, 2.27, 0));
    smBody.add(bx(0.12, 0.12, 0.45, std("#ff8a20", 0.6), 0, 2.25, 0.55)); for (const x of [-0.17, 0.17]) smBody.add(bx(0.1, 0.1, 0.05, std("#1d1b1f"), x, 2.42, 0.39));
    for (let i = 0; i < 3; i++) smBody.add(bx(0.1, 0.1, 0.05, std("#1d1b1f"), 0, 1.3 + i * 0.25, 0.52));
    smBody.add(bx(0.8, 0.08, 0.8, std("#2a2a34"), 0, 2.66, 0)); smBody.add(bx(0.55, 0.45, 0.55, std("#2a2a34"), 0, 2.92, 0));
    smBody.add(bx(1.0, 0.08, 0.08, std("#6a4a2a"), -0.9, 1.6, 0)).rotation.z = 0.4; smBody.add(bx(1.0, 0.08, 0.08, std("#6a4a2a"), 0.9, 1.6, 0)).rotation.z = -0.4; }
  const puddle = mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.04, 20), std("#9ad8ff", 0.15, { transparent: true, opacity: 0.85 }), 0, 0.03, 0); puddle.userData.noInk = true; puddle.scale.set(0.01, 1, 0.01); snowman.add(puddle);
  // lamp posts and a fence along the front
  for (const x of [-14, 10.5]) { const lp = new THREE.Group(); lp.position.set(x, GY, -1.4); town.add(lp); lp.add(bx(0.18, 2.6, 0.18, std("#3a3a46"), 0, 1.3, 0)); lp.add(bx(0.5, 0.5, 0.5, std("#fff2c0", 0.3, { emissive: "#ffd880", emissiveIntensity: 1.0 }), 0, 2.8, 0)); cap(0.56, 0.56, 0, 3.05, 0, lp, 0.12); }
  for (let x = -24; x <= 24; x += 1.6) { if (Math.abs(x - PADX) < 3.2 || Math.abs(x) < 1.6 || Math.abs(x - 3.6) < 1.4) continue; town.add(bx(0.16, 0.8, 0.16, std("#b07a4a", 0.8), x, GY + 0.4, -2.9)); }
  for (const x of [-16, 9]) town.add(bx(14.4, 0.12, 0.1, std("#b07a4a", 0.8), x, GY + 0.6, -2.9));
  // flowers (pop up when it warms)
  { const r = rng(4); for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 60, z = -1.5 - r() * 22; if (Math.abs(x - PADX) < 3 && z > -3) continue; if (Math.abs(x) < 1.4 && z > -2.5) continue;
      const f = new THREE.Group(); f.position.set(x, GY, z); f.add(bx(0.07, 0.4, 0.07, std("#2f8f40"), 0, 0.2, 0)); f.add(bx(0.28, 0.28, 0.28, std(["#ff4d6d", "#ffd23f", "#ff8ad0", "#ffffff", "#8a6aff"][i % 5], 0.6), 0, 0.48, 0)); f.scale.setScalar(0.0001); town.add(f); flowers.push(f); } }
  // far hills (snowy blocky mountains)
  const hills = []; { const r = rng(8); for (let i = 0; i < 16; i++) { const x = -110 + i * 15 + r() * 6, z = -60 - r() * 30, h = 10 + r() * 16, w = 18 + r() * 10; const hm = std(i % 2 ? "#5a8a6a" : "#4a7a5a", 0.9);
      const hg = new THREE.Group(); hg.position.set(x, GY, z); town.add(hg); for (let k = 0; k < 3; k++) { const ww = w * (1 - k * 0.3), hh = h / 3; hg.add(bx(ww, hh, ww * 0.8, hm, 0, hh * (k + 0.5), 0)); cap(ww + 0.1, ww * 0.8 + 0.1, 0, hh * (k + 1), 0, hg, 0.6); }
      hills.push(hg); } }

  // ---- the core chamber's heart: a big faceted gem with a face (asleep: closed eyes; awake: happy eyes, light rays)
  const heart = new THREE.Group(); heart.position.set(0, -98 * BS + 0.2, -BS / 2); scene.add(heart);
  const heartM = std("#f048c0", 0.35, { emissive: "#a0157a", emissiveIntensity: 0.25, flatShading: true });
  const gem = mesh(new THREE.IcosahedronGeometry(2.3, 0), heartM, 0, 2.3, 0); gem.scale.set(1.15, 1.0, 0.7); heart.add(gem);
  const faceC = (awake) => { const S = 256, c = canvas(S, S), g = c.getContext("2d"); g.strokeStyle = "#5a0a50"; g.lineWidth = 16; g.lineCap = "round";
    if (awake) { for (const x of [84, 172]) { g.beginPath(); g.arc(x, 128, 30, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } g.fillStyle = "#5a0a50"; g.beginPath(); g.arc(128, 170, 38, 0.1, Math.PI - 0.1); g.closePath(); g.fill(); g.fillStyle = "#ff8ac8"; g.beginPath(); g.ellipse(128, 194, 18, 9, 0, 0, TAU); g.fill();
      g.fillStyle = "rgba(255,140,200,.6)"; for (const x of [56, 200]) { g.beginPath(); g.ellipse(x, 160, 22, 12, 0, 0, TAU); g.fill(); } }
    else { for (const x of [84, 172]) { g.beginPath(); g.arc(x, 112, 30, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); } g.beginPath(); g.moveTo(112, 178); g.lineTo(144, 178); g.stroke(); }
    return ctex(c); };
  const faceSleep = faceC(false), faceAwake = faceC(true);
  const heartFaceM = new THREE.MeshBasicMaterial({ map: faceSleep, transparent: true, depthWrite: false }), heartFace = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), heartFaceM); heartFace.position.set(0, 2.2, 1.68); heartFace.renderOrder = 3; heart.add(heartFace);
  const rays = new THREE.Group(); rays.position.set(0, 2.3, 0.4); heart.add(rays);
  for (let k = 0; k < 12; k++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 16), new THREE.MeshBasicMaterial({ color: "#ffb0e8", transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }));
    r.geometry.translate(0, 8.5, 0); r.rotation.z = k / 12 * TAU; r.userData.noInk = true; rays.add(r); }
  const heartLight = new THREE.PointLight("#ff70d8", 20, 22, 1.6); heartLight.position.set(0, 3, 2.5); heart.add(heartLight);
  const setHeart = (awake, glow = 0, t = 0) => { heartFaceM.map = awake ? faceAwake : faceSleep; const tm = heartM.userData.toon || heartM; tm.emissiveIntensity = 0.2 + glow * 0.75 + 0.05 * Math.sin(t * 2.2);
    gem.scale.set(1.15 * (1 + 0.03 * Math.sin(t * 2.2)), 1.0 * (1 + 0.03 * Math.sin(t * 2.2)), 0.7); rays.children.forEach((r, i) => (r.material.opacity = awake ? glow * (0.32 + 0.12 * Math.sin(t * 3 + i)) : 0)); rays.rotation.z = t * 0.3; heartLight.intensity = 8 + glow * 36; };

  const P = pools(scene);
  // ---- warm(k): the thaw. 0 = frozen town, 1 = summer
  const capScale = new Map(snowCaps.map((m) => [m, m.scale.y]));
  function warm(k, t = 0) {
    skyU.warm.value = k; scene.fog.color.copy(col("#dde6f0").lerp(col("#ffe8c8"), k));
    groundMats.forEach((m) => m.color.copy(snowC).lerp(grassC, clamp(k * 1.3)));
    crustSide.color.copy(col("#dfe8f4")).lerp(col("#5a3a22"), clamp(k * 1.3));
    snowCaps.forEach((m) => { const s = 1 - clamp(k * 1.6); m.visible = s > 0.02; m.scale.set(1, Math.max(0.01, s), 1); });
    smBody.scale.set(1 + clamp(k * 1.4) * 0.25, Math.max(0.02, 1 - clamp(k * 1.25) * 0.97), 1 + clamp(k * 1.4) * 0.25); puddle.scale.set(0.01 + clamp(k * 1.4) * 1.3, 1, 0.01 + clamp(k * 1.4) * 1.3);
    flowers.forEach((f, i) => f.scale.setScalar(Math.max(0.0001, clamp((k - 0.35 - (i % 10) * 0.03) * 4))));
    sun.color.copy(col("#fff2e0").lerp(col("#ffe0a8"), k)); sun.intensity = 2.3 + k * 0.5; hemi.color.copy(col("#d8e8ff").lerp(col("#ffe8c0"), k));
  }
  // falling snow around a point (stops as it warms)
  function snowfall(center, t, k = 1, n = 900, spread = 26) { P.snow.clear(); if (k <= 0.01) { P.snow.done(); return; } const r = rng(3);
    for (let i = 0; i < n * k; i++) { const x0 = (r() - 0.5) * spread, z0 = (r() - 0.5) * spread, sp = 0.8 + r() * 0.8, h = 16, y = h - ((t * sp + r() * h) % h);
      P.snow.add(V(center.x + x0 + Math.sin(t * 0.9 + i) * 0.3, center.y + y - 2, center.z + z0), col("#ffffff")); } P.snow.done(); }

  warm(0); focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.45, radius: 0.5, threshold: 0.88 }, post: {}, sunDir };
  return { ...set, set, sun, focus, setDug, setOre, oreAt, cid, inChamber, warm, warmU, snowfall, P, town, pad, PADX, PADZ, tower, shop, snowman, houses, trees, heart, setHeart, heartLight, blockMeshes, crustFront, sky, hills };
}

// ================================================================== space: the planet as a voxel ball, cut in half
export function createSpace() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1080 / 1920, 0.1, 2000);
  scene.background = col("#0c1030");
  const sun = new THREE.DirectionalLight(0xfff0e0, 2.4); sun.position.set(30, 40, 60); scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xc8d8ff, 0x3a2a4a, 0.9), new THREE.AmbientLight(0xffffff, 0.35));
  const sunDir = sun.position.clone().normalize();
  const R = 16, planet = new THREE.Group(); scene.add(planet);
  const cells = []; for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= 0; z++) { const d = Math.hypot(x, y, z); if (d > R + 0.3) continue;
    if (Math.abs(x) < 0.6 && y > 3 && z > -1.5) continue;   // the shaft from the town down toward the core
    cells.push([x, y, z, d]); }
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const tex = (() => { const S = 64, c = canvas(S, S), g = c.getContext("2d"); g.fillStyle = "#e8e8e8"; g.fillRect(0, 0, S, S); g.fillStyle = "#ffffff"; g.fillRect(0, 0, S, 6); g.fillRect(0, 0, 6, S); g.fillStyle = "#b8b8b8"; g.fillRect(0, S - 6, S, 6); g.fillRect(S - 6, 0, 6, S); g.strokeStyle = "rgba(0,0,0,.4)"; g.lineWidth = 3; g.strokeRect(1, 1, S - 2, S - 2); return ctex(c); })();
  const im = new THREE.InstancedMesh(geo, toon({ map: tex }), cells.length); const mt = new THREE.Matrix4(), cc = new THREE.Color(), rr = rng(12);
  const coreR = 3.6, band = (R - 0.9 - coreR) / 10;
  cells.forEach(([x, y, z, d], i) => { mt.makeTranslation(x, y, z); im.setMatrixAt(i, mt);
    let h; if (d > R - 0.9) h = y > -4 ? (rr() > 0.3 ? "#f4f8ff" : "#d8ecff") : rr() > 0.5 ? "#a8d0ee" : "#c8e4f8";
    else if (d < coreR) h = "#ff70d8"; else { const L = clamp(Math.floor((R - 0.9 - d) / band), 0, 9); h = pop(rr() > 0.5 ? LAYERS[L].col : LAYERS[L].c2, 0.1, 0.12); }
    im.setColorAt(i, cc.set(h)); });
  im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; planet.add(im);
  // the cut face's ink grid lines come from the texture; a dark rim ring behind the ball for a clean silhouette
  const rim = new THREE.Mesh(new THREE.CircleGeometry(R + 0.75, 96), new THREE.MeshBasicMaterial({ color: "#1d1b1f" })); rim.position.z = -R * 0.2 - 0.6; planet.add(rim);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(R + 4, 96), new THREE.MeshBasicMaterial({ color: "#6a8aff", transparent: true, opacity: 0.16, depthWrite: false })); halo.position.z = -R * 0.2 - 1; planet.add(halo);
  // the heart at the middle (the same gem and sleeping face)
  const hg = new THREE.Group(); hg.position.set(0, 0, 0.4); planet.add(hg);
  const gem = mesh(new THREE.IcosahedronGeometry(2.0, 0), std("#ff58d0", 0.25, { emissive: "#ff40c0", emissiveIntensity: 0.9, flatShading: true })); gem.scale.set(1.1, 1, 0.55); hg.add(gem);
  const fc = canvas(256, 256), fg = fc.getContext("2d"); fg.strokeStyle = "#5a0a50"; fg.lineWidth = 18; fg.lineCap = "round"; for (const x of [84, 172]) { fg.beginPath(); fg.arc(x, 112, 30, Math.PI * 0.15, Math.PI * 0.85); fg.stroke(); } fg.beginPath(); fg.moveTo(112, 178); fg.lineTo(144, 178); fg.stroke();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: ctex(fc), transparent: true, depthWrite: false })); face.position.z = 1.2; face.renderOrder = 3; hg.add(face);
  const glow = new THREE.PointLight("#ff70d8", 30, 12, 1.5); glow.position.set(0, 0, 3); hg.add(glow);
  // the tiny town on top and the tiny pod at the head of the shaft
  const tiny = new THREE.Group(); tiny.position.set(0, R - 0.4, -3); planet.add(tiny);
  [[-3.5, 0, 1.2, "#8ad0ff"], [-1.8, -1.5, 1.0, "#ffd0e0"], [2.4, -0.5, 1.3, "#e0c8ff"], [4.2, -2.2, 1.0, "#fff0a0"]].forEach(([x, z, s, c]) => { const h = new THREE.Group(); h.position.set(x, 0.5, z); h.scale.setScalar(s * 0.7); h.add(bx(1.2, 1, 1.1, std(c), 0, 0.5, 0)); h.add(bx(1.4, 0.35, 1.3, std("#f4f8ff"), 0, 1.15, 0)); tiny.add(h); });
  [[-5.5, -1], [0.8, -2.5], [6, -0.5]].forEach(([x, z]) => { const t = new THREE.Group(); t.position.set(x, 0.5, z); t.add(bx(0.25, 0.7, 0.25, std("#7a4a2a"), 0, 0.35, 0)); t.add(bx(1, 0.8, 1, std("#3aa84a"), 0, 1.1, 0)); t.add(bx(1.04, 0.2, 1.04, std("#f4f8ff"), 0, 1.6, 0)); tiny.add(t); });
  // stars
  { const n = 900, pos = new Float32Array(n * 3), r = rng(2); for (let i = 0; i < n; i++) { const a = r() * TAU, b = (r() - 0.5) * Math.PI, d = 400 + r() * 300; pos.set([Math.cos(a) * Math.cos(b) * d, Math.sin(b) * d, -Math.abs(Math.sin(a) * Math.cos(b) * d) - 50], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: "#ffffff", size: 2.2, sizeAttenuation: false }))); }
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.5, radius: 0.5, threshold: 0.85 }, post: {}, sunDir };
  return { ...set, set, planet, heart: hg, R };
}
