// SERPENT ARENA: the world of "Last Bite". Neon Serpent (neon-serpent.js) laid out in 3D as a giant glowing arena on a
// twilight plaza: the game's 32 x 18 grid (its Neon theme: deep indigo checker, blue-violet grid lines, the violet edge),
// T metres a square, with a glowing rail round the edge (in Classic the edge is the wall). The serpents are built the way
// the game draws them: a smooth tube through the squares (rounded at every turn), widest at the head and tapering to the
// tail, the skin's two colours blended head to tail (Venom: green to blue; Prism: a rainbow that runs down the body),
// a glossy stripe along the top, a big round head with two big eyes, a flicking forked tongue, lumps that travel down
// after a meal, see-through while a Ghost. Also the game's pickups: the glowing orb (the skin's second colour, a pulsing
// ring and two sparks orbiting it), the spinning golden star, the power-up hexagons (Slow-mo, Ghost, Magnet), the ripples
// on the floor. Added round it for the film: a twilight sky, a neon skyline, two stands with a crowd, a scoreboard.
// Game square (x, y) maps to world (X, Z) = ((x - 15.5) * T, (y - 8.5) * T); the floor is y = 0.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
export const T = 1.5, GW = 32, GH = 18;
export const cw = (x, y, h = 0) => V((x - 15.5) * T, h, (y - 8.5) * T);
// the game's skins (GAME.skins) and power-ups (PW)
export const SKIN = { venom: { name: "Venom", c: ["#39ff88", "#00b3ff"] }, prism: { name: "Prism", c: ["#ff0000", "#0000ff"], rainbow: true } };
export const PWC = { slow: ["#5ff3ff", "SLOW-MO"], ghost: ["#dfe6ff", "GHOST"], magnet: ["#ff5f7a", "MAGNET"] };
const std = (color, rough = 0.6, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const basic = (o) => new THREE.MeshBasicMaterial(o);
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const addGlow = (rgb, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(rgb), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(size); s.userData.noInk = true; s.renderOrder = 6; return s; };
const rgbOf = (hex) => { const c = new THREE.Color(hex); return `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const _c = new THREE.Color(), _c2 = new THREE.Color(), WHITE = new THREE.Color("#ffffff");
// the colour of body point i of n (the game's segColor)
export function segCol(s, i, n, t, out = new THREE.Color()) {
  if (s.rainbow) return out.setHSL((((i * 14 + t * 120) % 360) + 360) % 360 / 360, 1, 0.6);
  return out.set(s.c[0]).lerp(_c2.set(s.c[1]), n > 1 ? Math.min(1, i / (n - 1)) : 0);
}
// a toon ramp like the clean look's: a soft terminator, a light shadow side
let RAMP = null;
function ramp() { if (RAMP) return RAMP; const N = 64, d = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { const x = i / (N - 1), k = clamp((x - 0.35) / 0.3), s = k * k * (3 - 2 * k), v = Math.round(255 * (0.55 + 0.45 * s)); d.set([v, v, v, 255], i * 4); }
  RAMP = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); RAMP.minFilter = RAMP.magFilter = THREE.LinearFilter; RAMP.generateMipmaps = false; RAMP.needsUpdate = true; return RAMP; }
// a toon material lit by its own vertex colours as well (the neon glow), emk: how much
function glowToon(emk = 0.35, o = {}) {
  const m = new THREE.MeshToonMaterial({ color: "#ffffff", vertexColors: true, gradientMap: ramp(), ...o }); m.userData.emk = { value: emk };
  m.onBeforeCompile = (sh) => { sh.uniforms.emk = m.userData.emk; sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float emk;")
    .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance += vColor.rgb * emk;\n#endif"); };
  m.customProgramCacheKey = () => "glowToon"; return m; }
const INK = "#1a1030";

// ------------------------------------------------------------------ a route through the grid, smoothed like the game draws it
// R: [[x, y], ...] neighbouring squares. at(u): grid point at route position u (u = i is square i's centre; between
// squares the turns are rounded with a quadratic through the midpoints, as the game's piecePath does).
export function pathOf(R) {
  const N = R.length, P = (i) => { if (i < 0) return [R[0][0] + (R[0][0] - R[1][0]) * -i, R[0][1] + (R[0][1] - R[1][1]) * -i]; if (i > N - 1) { const k = i - N + 1; return [R[N - 1][0] + (R[N - 1][0] - R[N - 2][0]) * k, R[N - 1][1] + (R[N - 1][1] - R[N - 2][1]) * k]; } return R[i]; };
  const at = (u, out = [0, 0]) => { const i = Math.round(u), t = u - i + 0.5, a = P(i - 1), c = P(i), b = P(i + 1);
    const ax = (a[0] + c[0]) / 2, ay = (a[1] + c[1]) / 2, bx = (c[0] + b[0]) / 2, by = (c[1] + b[1]) / 2, s = 1 - t;
    out[0] = s * s * ax + 2 * s * t * c[0] + t * t * bx; out[1] = s * s * ay + 2 * s * t * c[1] + t * t * by;
    out[2] = 2 * s * (c[0] - ax) + 2 * t * (bx - c[0]); out[3] = 2 * s * (c[1] - ay) + 2 * t * (by - c[1]); return out; };
  const idx = (x, y) => { for (let i = N - 1; i >= 0; i--) if (R[i][0] === x && R[i][1] === y) return i; return -1; };
  return { R, N, at, P, idx };
}
// a route from waypoints (straight runs between them, each a row or a column)
export function route(...wp) { const out = [wp[0].slice()]; for (let k = 1; k < wp.length; k++) { let [x, y] = out[out.length - 1]; const [tx, ty] = wp[k];
  while (x !== tx || y !== ty) { if (x !== tx) x += Math.sign(tx - x); else y += Math.sign(ty - y); out.push([x, y]); } } return out; }

// ------------------------------------------------------------------ the sky: twilight (violet to hot pink), stars, a big moon
function skyTex() {
  const Wd = 2048, Hd = 1024, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#1e1a78"); gr.addColorStop(0.35, "#4a2ab8"); gr.addColorStop(0.65, "#a23ad0"); gr.addColorStop(0.86, "#ff5fae"); gr.addColorStop(1, "#ff9ac0");
  g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2); g.fillStyle = "#ff9ac0"; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  let s = 23; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 420; i++) { const y = r() * Hd * 0.3; g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7 * (1 - y / (Hd * 0.3))})`; const z = r() < 0.88 ? 2 : 4; g.fillRect(r() * Wd, y, z, z); }
  // soft flat cloud bands in violet and pink near the horizon
  for (let k = 0; k < 16; k++) { const cx = r() * Wd, cy = Hd * (0.32 + r() * 0.13), w = 240 + r() * 380, h = 8 + r() * 12;
    for (const [col, dy] of [["rgba(120,50,170,.5)", h * 0.6], ["rgba(255,150,210,.6)", 0]]) { g.fillStyle = col; for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.ellipse(cx + ox, cy + dy, w / 2, h, 0, 0, TAU); g.fill(); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
function moonTex() {
  const N = 512, c = canvas(N, N), g = c.getContext("2d");
  const halo = g.createRadialGradient(N / 2, N / 2, N * 0.28, N / 2, N / 2, N / 2); halo.addColorStop(0, "rgba(190,240,255,.45)"); halo.addColorStop(1, "rgba(190,240,255,0)"); g.fillStyle = halo; g.fillRect(0, 0, N, N);
  const mg = g.createLinearGradient(0, N * 0.2, 0, N * 0.8); mg.addColorStop(0, "#f4fbff"); mg.addColorStop(1, "#b8e8ff"); g.fillStyle = mg; g.beginPath(); g.arc(N / 2, N / 2, N * 0.3, 0, TAU); g.fill();
  g.fillStyle = "rgba(120,170,230,.35)"; for (const [x, y, rad] of [[0.42, 0.42, 0.06], [0.58, 0.56, 0.045], [0.47, 0.62, 0.03], [0.6, 0.38, 0.025]]) { g.beginPath(); g.arc(N * x, N * y, N * rad, 0, TAU); g.fill(); }
  return ctex(c);
}
// the arena floor: the game's Neon theme (a checker of faint squares, grid lines, dots at the crossings), brighter
function floorTex() {
  const P = 64, c = canvas(GW * P, GH * P), g = c.getContext("2d");
  const gd = g.createRadialGradient(GW * P / 2, GH * P / 2, 50, GW * P / 2, GH * P / 2, GW * P * 0.62); gd.addColorStop(0, "#2a2f8c"); gd.addColorStop(1, "#141a5a"); g.fillStyle = gd; g.fillRect(0, 0, GW * P, GH * P);
  for (let x = 0; x < GW; x++) for (let y = 0; y < GH; y++) if ((x + y) % 2) { g.fillStyle = "rgba(90,140,255,.1)"; g.fillRect(x * P, y * P, P, P); }
  g.strokeStyle = "rgba(120,170,255,.55)"; g.lineWidth = 2.5; for (let x = 0; x <= GW; x++) { g.beginPath(); g.moveTo(x * P, 0); g.lineTo(x * P, GH * P); g.stroke(); } for (let y = 0; y <= GH; y++) { g.beginPath(); g.moveTo(0, y * P); g.lineTo(GW * P, y * P); g.stroke(); }
  g.fillStyle = "rgba(170,200,255,.9)"; for (let x = 0; x <= GW; x++) for (let y = 0; y <= GH; y++) g.fillRect(x * P - 3, y * P - 3, 6, 6);
  return ctex(c);
}
function plazaTex() {
  const N = 256, c = canvas(N, N), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, N, N);
  g.strokeStyle = "#ffffff"; g.lineWidth = 5; g.strokeRect(0, 0, N, N); g.globalAlpha = 0.3; g.lineWidth = 14; g.strokeRect(0, 0, N, N);
  const t = ctex(c, true); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function windowsTex(seed) {
  const c = canvas(128, 256), g = c.getContext("2d"), r = rng(seed); g.fillStyle = "#000"; g.fillRect(0, 0, 128, 256);
  const cols = ["#5ff3ff", "#ff5fd0", "#ffd23f", "#9a7bff"]; for (let y = 10; y < 250; y += 16) for (let x = 10; x < 120; x += 18) if (r() < 0.45) { g.fillStyle = cols[Math.floor(r() * 4)]; g.fillRect(x, y, 10, 7); }
  const t = ctex(c); return t;
}
// the power-up hexagon's face (pwIcon): dark, the colour's edge, its icon
const PWF = {};
function pwFace(k) {
  if (PWF[k]) return PWF[k]; const c = canvas(256, 256), g = c.getContext("2d"), col = PWC[k][0]; g.translate(128, 128); g.scale(5.6, 5.6);
  g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(Math.cos(i * Math.PI / 3 + Math.PI / 6) * 18, Math.sin(i * Math.PI / 3 + Math.PI / 6) * 18); g.closePath(); g.fillStyle = "rgba(8,10,28,1)"; g.fill(); g.strokeStyle = col; g.lineWidth = 2.5; g.stroke();
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2.5; g.lineCap = "round";
  if (k === "slow") { g.beginPath(); g.arc(0, 1, 9, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(0, 1); g.lineTo(0, -5); g.moveTo(0, 1); g.lineTo(4, 3); g.stroke(); }
  else if (k === "ghost") { g.beginPath(); g.arc(0, -2, 9, Math.PI, 0); g.lineTo(9, 9); for (let i = 0; i < 3; i++) g.lineTo(9 - (i + 0.5) * 6, i % 2 ? 9 : 5), g.lineTo(9 - (i + 1) * 6, 9); g.closePath(); g.fill(); g.fillStyle = "#0a0a20"; g.beginPath(); g.arc(-3.5, -2, 2, 0, TAU); g.arc(3.5, -2, 2, 0, TAU); g.fill(); }
  else { g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 7, Math.PI, 0, true); g.stroke(); g.fillStyle = "#e8ecff"; g.fillRect(-9.5, -7, 5, 5); g.fillRect(4.5, -7, 5, 5); }
  return (PWF[k] = ctex(c));
}

// ------------------------------------------------------------------ the world
export function createSerpentArena() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 2000);
  const sun = new THREE.DirectionalLight(0xfff2fa, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 300; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xd8d0ff, 0x6a3aa0, 0.8), amb = new THREE.AmbientLight(0xf4eaff, 0.5); scene.add(hemi, amb);
  const rim = new THREE.DirectionalLight(0xff8ad0, 0.8); rim.position.set(-20, 14, -40); scene.add(rim);
  scene.fog = new THREE.Fog(0xd070c8, 110, 460);
  const AZ = 1.1, EL = 0.78, sunDir = V(Math.cos(AZ) * Math.cos(EL), Math.sin(EL), Math.sin(AZ) * Math.cos(EL)).normalize();
  scene.background = skyTex();
  const world = new THREE.Group(); scene.add(world);
  const FW = GW * T, FD = GH * T;

  // ---- the plaza (a violet grid that glows pink), the moon, a neon skyline all round
  { const pt = plazaTex(); pt.repeat.set(110, 110);
    const fl = mesh(new THREE.PlaneGeometry(700, 700), std("#3a1c7a", 0.85, { emissive: "#ff5fd0", emissiveMap: pt, emissiveIntensity: 0.75 }), 0, -0.45, 0, false); fl.rotation.x = -Math.PI / 2; fl.userData.noInk = true; world.add(fl);
    const moon = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), basic({ map: moonTex(), transparent: true, depthWrite: false, fog: false, toneMapped: false })); moon.position.set(-110, 95, -330); moon.lookAt(0, 20, 0); moon.userData.noInk = true; moon.renderOrder = -1; world.add(moon);
    const r = rng(31), boxes = [[], [], []], wins = [windowsTex(3), windowsTex(5), windowsTex(9)];
    for (let i = 0; i < 120; i++) { const a = r() * TAU, R = 170 + r() * 120, w = 10 + r() * 18, h = 14 + r() * 60, d = 10 + r() * 14; const b = new THREE.BoxGeometry(w, h, d); b.rotateY(-a); b.translate(Math.cos(a) * R, h / 2 - 0.5, Math.sin(a) * R); boxes[i % 3].push(b); }
    boxes.forEach((bs, k) => { const m = new THREE.Mesh(mergeGeometries(bs), std(["#3a2a8a", "#4a2a9a", "#2e2a78"][k], 0.8, { emissive: "#ffffff", emissiveMap: wins[k], emissiveIntensity: 0.9 })); m.userData.noInk = true; world.add(m); });
    // a few tall pylons with glowing tips round the plaza
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.2, R = 62 + (i % 2) * 14, x = Math.cos(a) * R, z = Math.sin(a) * R, col = ["#5ff3ff", "#ff5fd0", "#ffd23f", "#39ff88"][i % 4];
      world.add(mesh(new THREE.CylinderGeometry(0.5, 0.8, 16, 10), std("#3a2a7a", 0.5), x, 7.6, z)); const tip = mesh(new THREE.SphereGeometry(1.1, 18, 12), std(col, 0.3, { emissive: col, emissiveIntensity: 1.2 }), x, 16, z, false); tip.userData.noInk = true; world.add(tip); const gl = addGlow(rgbOf(col), 9, 0.6); gl.position.set(x, 16, z); world.add(gl); } }

  // ---- the arena: a slab with the game's floor on top, its glowing edge rail (the wall), posts at the corners
  const arena = new THREE.Group(); world.add(arena);
  { arena.add(mesh(new RoundedBoxGeometry(FW + 3.2, 0.9, FD + 3.2, 3, 0.25), std("#2a1e6a", 0.6), 0, -0.45, 0, false));
    const top = new THREE.Mesh(new THREE.PlaneGeometry(FW, FD), std("#ffffff", 0.7, { map: floorTex(), emissive: "#ffffff", emissiveMap: null, emissiveIntensity: 0 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.002; top.receiveShadow = true; top.userData.noInk = true; arena.add(top);
    const glowLines = new THREE.Mesh(new THREE.PlaneGeometry(FW, FD), basic({ map: (() => { const P = 32, c = canvas(GW * P, GH * P), g = c.getContext("2d"); g.strokeStyle = "rgba(110,150,255,.55)"; g.lineWidth = 1.6; for (let x = 0; x <= GW; x++) { g.beginPath(); g.moveTo(x * P, 0); g.lineTo(x * P, GH * P); g.stroke(); } for (let y = 0; y <= GH; y++) { g.beginPath(); g.moveTo(0, y * P); g.lineTo(GW * P, y * P); g.stroke(); } return ctex(c); })(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    glowLines.rotation.x = -Math.PI / 2; glowLines.position.y = 0.01; glowLines.userData.noInk = true; arena.add(glowLines);
    const railM = std("#8a7bff", 0.35, { emissive: "#8a7bff", emissiveIntensity: 0.9 }), baseM = std("#2a2070", 0.5);
    for (const [w, d, x, z] of [[FW + 1.2, 0.6, 0, -(FD / 2 + 0.3)], [FW + 1.2, 0.6, 0, FD / 2 + 0.3], [0.6, FD + 1.2, -(FW / 2 + 0.3), 0], [0.6, FD + 1.2, FW / 2 + 0.3, 0]]) {
      arena.add(mesh(new RoundedBoxGeometry(w, 0.55, d, 2, 0.12), baseM, x, 0.27, z)); const rl = mesh(new THREE.BoxGeometry(w + 0.02, 0.12, d + 0.02), railM, x, 0.6, z, false); rl.userData.noInk = true; arena.add(rl); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * (FW / 2 + 0.3), z = sz * (FD / 2 + 0.3); arena.add(mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.6, 16), baseM, x, 0.8, z));
      const b = mesh(new THREE.SphereGeometry(0.5, 18, 12), std("#c8bcff", 0.3, { emissive: "#8a7bff", emissiveIntensity: 1.3 }), x, 1.8, z, false); b.userData.noInk = true; arena.add(b); const gl = addGlow("138,123,255", 5, 0.7); gl.position.set(x, 1.8, z); arena.add(gl); } }

  // ---- serpents
  const MAXR = 1100, SIDES = 16;
  function tubeGeo() { const geo = new THREE.BufferGeometry(), n = MAXR * SIDES; geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const idx = new Uint32Array((MAXR - 1) * SIDES * 6); let k = 0; for (let r = 0; r < MAXR - 1; r++) for (let s = 0; s < SIDES; s++) { const a = r * SIDES + s, b = r * SIDES + (s + 1) % SIDES, c = a + SIDES, d = b + SIDES; idx.set([a, c, b, b, c, d], k); k += 6; }
    geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.setDrawRange(0, 0); geo.boundingSphere = new THREE.Sphere(V(0, 0, 0), 1e4); return geo; }
  const eyeWhiteM = basic({ color: "#fbfbff" }), pupilM = basic({ color: "#0a0a14" }), inkM = basic({ color: INK, side: THREE.BackSide });
  function makeSerpent() {
    const g = new THREE.Group(); world.add(g);
    const bodyGeo = tubeGeo(), hullGeo = tubeGeo(), bodyM = glowToon(0.1), body = new THREE.Mesh(bodyGeo, bodyM); body.castShadow = true; body.receiveShadow = true; body.frustumCulled = false; body.userData.noInk = true; g.add(body);
    const hull = new THREE.Mesh(hullGeo, basic({ color: INK, side: THREE.BackSide })); hull.frustumCulled = false; hull.userData.noInk = true; g.add(hull);
    // the head (local +x forward): a round head, two big eyes on top, nostrils, the forked tongue
    const head = new THREE.Group(); g.add(head);
    const hg = new THREE.SphereGeometry(1, 40, 28); { const p = hg.attributes.position, cc = new Float32Array(p.count * 3); hg.setAttribute("color", new THREE.BufferAttribute(cc, 3)); }
    const headM = glowToon(0.1), headMesh = mesh(hg, headM); headMesh.scale.set(0.56 * T, 0.38 * T, 0.5 * T); headMesh.userData.noInk = true; head.add(headMesh);
    const headHull = new THREE.Mesh(hg, inkM); headHull.scale.copy(headMesh.scale).multiplyScalar(1.05); headHull.scale.x += 0.02; headHull.userData.noInk = true; head.add(headHull);
    const eyes = []; for (const sd of [-1, 1]) { const e = new THREE.Group(); e.position.set(0.22 * T, 0.25 * T, sd * 0.2 * T); head.add(e);
      const w = mesh(new THREE.SphereGeometry(0.17 * T, 24, 16), eyeWhiteM, 0, 0, 0, false); w.scale.set(1, 1.05, 0.95); w.userData.noInk = true; e.add(w);
      const wh = new THREE.Mesh(new THREE.SphereGeometry(0.17 * T, 24, 16), inkM); wh.scale.set(1.09, 1.13, 1.04); wh.userData.noInk = true; e.add(wh);
      const pu = mesh(new THREE.SphereGeometry(0.075 * T, 16, 12), pupilM, 0.1 * T, 0.02 * T, 0, false); pu.scale.set(0.7, 1.4, 1.1); pu.userData.noInk = true; e.add(pu);
      const gl = mesh(new THREE.SphereGeometry(0.03 * T, 10, 8), basic({ color: "#ffffff" }), 0.15 * T, 0.07 * T, -0.02 * T, false); gl.userData.noInk = true; e.add(gl); eyes.push({ e, pu, gl, sd }); }
    for (const sd of [-1, 1]) { const n = mesh(new THREE.SphereGeometry(0.03 * T, 8, 6), pupilM, 0.52 * T, 0.12 * T, sd * 0.09 * T, false); n.userData.noInk = true; head.add(n); }
    const tongue = new THREE.Group(); tongue.position.set(0.5 * T, -0.02 * T, 0); head.add(tongue);
    { const tm = basic({ color: "#ff3d6b" }); const st = mesh(new THREE.BoxGeometry(1, 0.03, 0.05), tm, 0.5, 0, 0, false); tongue.add(st); for (const sd of [-1, 1]) { const f = mesh(new THREE.BoxGeometry(0.22, 0.03, 0.045), tm, 1.06, 0, sd * 0.05, false); f.rotation.y = -sd * 0.6; tongue.add(f); } tongue.traverse((o) => (o.userData.noInk = true)); }
    const headGlow = addGlow("255,255,255", 4 * T, 0.35); headGlow.position.set(0.1, 0, 0); head.add(headGlow);
    const P = [0, 0, 0, 0];
    // o: { path (pathOf), h (head's route position), L (length in squares), skin, t, ghost (0..1), cut (squares burst off the
    // head end), chomp (0..1), tongue (0..1), lumps: [squares from the head], look: [dx, dz] world, vis, emk }
    const set = (o) => {
      g.visible = o.vis !== false; if (!g.visible) return; const s = o.skin, Lr = o.L, n = Math.max(2, Math.round(Lr)), t = o.t || 0, cut = o.cut || 0, gh = o.ghost || 0;
      const step = 0.125, nR = Math.min(MAXR, Math.max(2, Math.ceil((Lr - cut) / step) + 1)), pa = o.path;
      const BP = bodyGeo.attributes.position.array, BN = bodyGeo.attributes.normal.array, BC = bodyGeo.attributes.color.array, HP = hullGeo.attributes.position.array, HN = hullGeo.attributes.normal.array;
      const rad = (i) => { let r = T * (28 - 12 * Math.pow(Math.min(1, i / Math.max(1, Lr - 1)), 1.4)) / 80; for (const l of o.lumps || []) r *= 1 + 0.32 * Math.exp(-Math.pow((i - l) / 0.45, 2)) * (1 - l / Lr * 0.3);
        const tc = 0.45; if (i > Lr - tc) r *= Math.sqrt(Math.max(0.02, 1 - Math.pow((i - (Lr - tc)) / tc, 2))); return r; };
      for (let k = 0; k < nR; k++) { const i = Math.min(Lr, cut + k * step), u = o.h - i; pa.at(u, P); let dx = P[2], dz = P[3]; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
        const r = rad(i), cx = (P[0] - 15.5) * T, cz = (P[1] - 8.5) * T, cy = Math.max(r, 0.02) + (o.lift || 0); segCol(s, i, n, t, _c);
        const f = u - Math.floor(u), band = 1 - 0.2 * Math.exp(-Math.pow((f - 0.5) / 0.09, 2));
        for (let q = 0; q < SIDES; q++) { const a = q / SIDES * TAU, ca = Math.cos(a), sa = Math.sin(a), nx = dz * ca, ny = sa, nz = -dx * ca, v = (k * SIDES + q) * 3;
          BP[v] = cx + nx * r; BP[v + 1] = cy + ny * r; BP[v + 2] = cz + nz * r; BN[v] = nx; BN[v + 1] = ny; BN[v + 2] = nz;
          const rh = r + 0.05 * T * (0.6 + 0.4 * Math.min(1, r / (0.2 * T))); HP[v] = cx + nx * rh; HP[v + 1] = cy + ny * rh; HP[v + 2] = cz + nz * rh; HN[v] = nx; HN[v + 1] = ny; HN[v + 2] = nz;
          const hl = clamp((sa * 0.9 + ca * 0.25 - 0.55) / 0.35), dk = sa < -0.2 ? 0.78 : 1; _c2.copy(_c).multiplyScalar(band * dk).lerp(WHITE, hl * 0.42); BC[v] = _c2.r; BC[v + 1] = _c2.g; BC[v + 2] = _c2.b; } }
      for (const a of [bodyGeo.attributes.position, bodyGeo.attributes.normal, bodyGeo.attributes.color, hullGeo.attributes.position, hullGeo.attributes.normal]) a.needsUpdate = true;
      bodyGeo.setDrawRange(0, (nR - 1) * SIDES * 6); hullGeo.setDrawRange(0, (nR - 1) * SIDES * 6);
      // ghost: see-through and flickering (the game: alpha .35-.5), no ink
      const al = gh > 0 ? lerp(1, 0.42 + 0.12 * Math.sin(t * 20), gh) : 1; bodyM.transparent = headM.transparent = al < 1; bodyM.opacity = headM.opacity = al; bodyM.depthWrite = headM.depthWrite = al >= 1; hull.visible = al >= 0.99 && o.ink !== false;
      bodyM.userData.emk.value = o.emk ?? 0.1; headM.userData.emk.value = (o.emk ?? 0.1) * 0.95;
      // the head at the front of what is left
      head.visible = o.head !== false && cut < Lr - 0.5; pa.at(o.h - cut, P); let dx = P[2], dz = P[3]; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl; if (o.dir) { dx = o.dir[0]; dz = o.dir[1]; }
      const ch = o.chomp || 0, hs = 1 + ch * 0.12; head.position.set((P[0] - 15.5) * T, 0.38 * T * hs + (o.lift || 0), (P[1] - 8.5) * T); head.rotation.set(0, Math.atan2(-dz, dx), 0); head.scale.setScalar(hs);
      segCol(s, 0, 2, t, _c); const hc = hg.attributes.color, hp = hg.attributes.position; for (let v = 0; v < hp.count; v++) { const y = hp.getY(v), x = hp.getX(v), k = clamp((y * 0.85 + x * 0.2 - 0.35) / 0.5); _c2.copy(_c).multiplyScalar(y < -0.3 ? 0.8 : 1).lerp(WHITE, k * 0.55); hc.setXYZ(v, _c2.r, _c2.g, _c2.b); } hc.needsUpdate = true;
      headHull.visible = hull.visible; eyes.forEach((e) => (e.e.children[1].visible = hull.visible));
      const lk = o.look ? Math.atan2(-o.look[1], o.look[0]) - head.rotation.y : 0, la = Math.atan2(Math.sin(lk), Math.cos(lk)), lx = Math.cos(la) * 0.06 * T, lz = -Math.sin(la) * 0.06 * T;
      eyes.forEach(({ pu, gl, sd }) => { pu.position.set(lx + 0.1 * T, 0.03 * T, lz + sd * 0.06 * T); gl.position.set(lx + 0.15 * T, 0.09 * T, lz + sd * 0.05 * T); });
      const tg = o.tongue || 0; tongue.visible = tg > 0.01; tongue.scale.set(0.32 * T * Math.sin(tg * Math.PI) + 0.001, 1, 1);
      segCol(s, 0, 2, t, _c); headGlow.material.color.copy(_c); headGlow.material.opacity = 0.14 * al;
    };
    const headTop = () => head.localToWorld(V(-0.24 * T, 0.34 * T, 0));
    return { g, set, head, headTop, body };
  }

  // ---- pickups: the orb, the golden star, power-up hexagons; ripples on the floor
  const orbs = Array.from({ length: 3 }, () => { const g = new THREE.Group(); const core = mesh(new THREE.SphereGeometry(0.33 * T, 32, 20), std("#00b3ff", 0.3, { emissive: "#00b3ff", emissiveIntensity: 1.3 }), 0, 0, 0, false); core.userData.noInk = true; g.add(core);
    const hl = mesh(new THREE.SphereGeometry(0.12 * T, 16, 10), basic({ color: "#ffffff" }), -0.08 * T, 0.1 * T, 0.12 * T, false); hl.userData.noInk = true; g.add(hl);
    const gl = addGlow("0,179,255", 2.6 * T, 0.9); g.add(gl); const ring = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), basic({ color: "#00b3ff", transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.userData.noInk = true; g.add(ring);
    const sp = [0, 1].map(() => { const s = addGlow("255,255,255", 0.5 * T, 1); g.add(s); return s; }); g.visible = false; world.add(g); return { g, core, gl, ring, sp, hl }; });
  // list: [{ x, y (grid), col, t, sc }]
  const showOrbs = (list) => orbs.forEach((b, i) => { const o = list[i]; b.g.visible = !!o; if (!o) return; const t = o.t || 0, col = o.col || "#00b3ff", sc = o.sc ?? 1;
    b.g.position.copy(cw(o.x, o.y, (0.42 + 0.05 * Math.sin(t * 3)) * T)); b.core.scale.setScalar(sc * (1 + 0.08 * Math.sin(t * 6))); b.hl.scale.setScalar(sc); b.core.material.color.set(col).lerp(WHITE, 0.15); b.core.material.emissive.set(col); b.gl.material.color.set(col); b.gl.scale.setScalar(2.6 * T * sc);
    const rk = ((t * 18) % 14) / 14, rad = (20 + rk * 14) / 40 * T * sc; b.ring.scale.set(rad, rad, 1); b.ring.position.y = -0.4 * T; b.ring.material.color.set(col); b.ring.material.opacity = (0.9 - rk * 0.6) * sc;
    b.sp.forEach((s, k) => { const a = t * 4 + k * Math.PI; s.position.set(Math.cos(a) * 0.45 * T * sc, 0.05 * Math.sin(a * 2), Math.sin(a) * 0.45 * T * sc); s.scale.setScalar(0.55 * T * sc); }); });
  const starGeo = (() => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.19 : 0.43, a = -Math.PI / 2 + i * Math.PI / 5; const x = Math.cos(a) * r * T, y = -Math.sin(a) * r * T; i ? sh.lineTo(x, y) : sh.moveTo(x, y); } sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.14 * T, bevelEnabled: true, bevelThickness: 0.05 * T, bevelSize: 0.04 * T, bevelSegments: 3 }); g.center(); return g; })();
  const stars = Array.from({ length: 2 }, () => { const g = new THREE.Group(); const m = mesh(starGeo, std("#ffc21e", 0.3, { emissive: "#ffb800", emissiveIntensity: 0.55 }), 0, 0, 0); g.add(m); const gl = addGlow("255,210,63", 2.4 * T, 0.75); g.add(gl); g.visible = false; world.add(g); return { g, m, gl }; });
  const showStars = (list) => stars.forEach((b, i) => { const o = list[i]; b.g.visible = !!o; if (!o) return; const t = o.t || 0; b.g.position.copy(cw(o.x, o.y, (0.5 + 0.05 * Math.sin(t * 3)) * T)); b.m.rotation.y = t * 2; b.g.scale.setScalar(o.sc ?? 1); b.g.visible = !o.blink; });
  const pws = Array.from({ length: 2 }, () => { const g = new THREE.Group(); const hex = mesh(new THREE.CylinderGeometry(0.45 * T, 0.45 * T, 0.16 * T, 6), std("#14183a", 0.4), 0, 0, 0); hex.rotation.x = Math.PI / 2; hex.rotation.y = Math.PI / 2; g.add(hex);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.98 * T, 0.98 * T), basic({ map: pwFace("ghost"), alphaTest: 0.5, toneMapped: false })); face.position.z = 0.081 * T + 0.004; face.userData.noInk = true; g.add(face);
    const back = face.clone(); back.rotation.y = Math.PI; back.position.z = -face.position.z; g.add(back); const gl = addGlow("223,230,255", 3 * T, 0.6); gl.position.z = -0.1; g.add(gl); g.visible = false; world.add(g); return { g, face, back, gl }; });
  // list: [{ x, y, k (slow|ghost|magnet), t, sc, face: camera to turn to }]
  const showPws = (list) => pws.forEach((b, i) => { const o = list[i]; b.g.visible = !!o; if (!o) return; const t = o.t || 0; b.g.position.copy(cw(o.x, o.y, (0.62 + 0.06 * Math.sin(t * 3)) * T)); b.g.scale.setScalar((o.sc ?? 1) * (1 + 0.06 * Math.sin(t * 5)));
    b.face.material.map = b.back.material.map = pwFace(o.k); b.gl.material.color.set(PWC[o.k][0]); b.gl.material.opacity = 0.55 + 0.2 * Math.sin(t * 6); if (o.face) b.g.rotation.y = Math.atan2(o.face.x - b.g.position.x, o.face.z - b.g.position.z); });
  const rips = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), basic({ color: "#ffffff", transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.userData.noInk = true; m.visible = false; m.renderOrder = 5; world.add(m); return m; });
  // list: [{ x, y, k (0..1 age), col, s }] (the game's ripple: grows to 20 + 520 s px, fades)
  const showRips = (list) => rips.forEach((m, i) => { const o = list[i]; m.visible = !!o && o.k >= 0 && o.k < 1; if (!m.visible) return; const r = (20 + o.k * 520 * (o.s ?? 1)) / 40 * T; m.position.copy(cw(o.x, o.y, 0.03)); m.scale.set(r, r, 1); m.material.color.set(o.col); m.material.opacity = (1 - o.k) * 0.7; });

  // ---- particles (additive points), filled by the film each frame
  const dotT = (() => { const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
  const pool = (n, size) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dotT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); p.frustumCulled = false; p.userData.noInk = true; p.renderOrder = 7; scene.add(p);
    let k = 0; return { p, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v, c, m = 1) { if (k >= n) return; geo.attributes.position.setXYZ(k, v.x, v.y, v.z); const cc = typeof c === "string" ? _c.set(c) : c; geo.attributes.color.setXYZ(k, cc.r * m, cc.g * m, cc.b * m); k++; },
      done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k); } }; };
  const sparks = pool(6000, 0.6);

  // ---- two stands along the long sides with a crowd, and the scoreboard beyond the far end
  const stands = [];
  for (const sd of [-1, 1]) { const stand = new THREE.Group(); stand.position.set(0, 0, sd * (FD / 2 + 6)); stand.rotation.y = sd > 0 ? Math.PI : 0; world.add(stand); stands.push(stand);
    const L = 40, rows = 4, seatC = ["#ff5fd0", "#5ff3ff", "#ffd23f", "#39ff88"], spots = [];
    for (let r = 0; r < rows; r++) { stand.add(mesh(new THREE.BoxGeometry(L, 0.45 + r * 0.6, 1.4), std(r % 2 ? "#3a2a8a" : "#4a3aa0", 0.7), 0, (0.45 + r * 0.6) / 2, -r * 1.3));
      stand.add(mesh(new THREE.BoxGeometry(L - 0.3, 0.12, 0.3), std(seatC[r % 4], 0.5, { emissive: seatC[r % 4], emissiveIntensity: 0.35 }), 0, 0.45 + r * 0.6 + 0.06, -r * 1.3 + 0.55));
      for (let k = 0; k < 36; k++) spots.push({ r, p: V(-L / 2 + 0.7 + k * (L - 1.4) / 35, 0.45 + r * 0.6, -r * 1.3 - 0.1) }); }
    const r = rng(sd > 0 ? 12 : 44), heads = [], bodies = [], cols = ["#ff5fd0", "#5ff3ff", "#ffd23f", "#39ff88", "#b07cff", "#ff8a2a", "#ffffff", "#3a6ae8"].map((h) => new THREE.Color(h));
    for (const c of spots) { if (r() < 0.25) continue; const p = c.p.clone().add(V(r() * 0.3 - 0.15, 0, r() * 0.3 - 0.15)); const b = new THREE.CapsuleGeometry(0.24, 0.34, 3, 8); b.translate(p.x, p.y + 0.4, p.z);
      const col = cols[Math.floor(r() * cols.length)]; const cc = new Float32Array(b.attributes.position.count * 3); for (let i = 0; i < cc.length; i += 3) cc.set([col.r, col.g, col.b], i); b.setAttribute("color", new THREE.BufferAttribute(cc, 3)); bodies.push(b);
      const h = new THREE.SphereGeometry(0.19, 10, 8); h.translate(p.x, p.y + 0.92, p.z); heads.push(h); }
    stand.add(mesh(mergeGeometries(bodies), std(0xffffff, 0.7, { vertexColors: true })), mesh(mergeGeometries(heads), std("#f6dcc4", 0.7)));
    // a glowing strip along the stand's front
    const st = mesh(new THREE.BoxGeometry(L, 0.1, 0.1), std("#ff5fd0", 0.4, { emissive: "#ff5fd0", emissiveIntensity: 1 }), 0, 0.2, 0.75, false); st.userData.noInk = true; stand.add(st); }
  const boardC = canvas(1024, 768), boardG = boardC.getContext("2d"), boardT = ctex(boardC);
  const board = new THREE.Group(); board.position.set(-(FW / 2 + 9), 0, 0); board.rotation.y = Math.PI / 2; world.add(board);
  { for (const sd of [-1, 1]) board.add(mesh(new THREE.CylinderGeometry(0.3, 0.36, 7, 10), std("#2a2470"), sd * 4.6, 3.5, -0.3));
    board.add(mesh(new RoundedBoxGeometry(12.4, 9.6, 0.6, 3, 0.2), std("#1a1450"), 0, 11.2, -0.35));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(11.7, 8.8), basic({ map: boardT, toneMapped: false })); f.position.set(0, 11.2, -0.03); f.userData.noInk = true; board.add(f);
    const tr = mesh(new THREE.BoxGeometry(12.6, 0.4, 0.7), std("#39ff88", 0.4, { emissive: "#39ff88", emissiveIntensity: 0.6 }), 0, 16.15, -0.35, false); tr.userData.noInk = true; board.add(tr); }
  let boardKey = "";
  // rows: [{ name, col, score, sub }], o: { title, hi (row lit) }
  board.userData.set = (rows, o = {}) => { const key = JSON.stringify([rows, o]); if (key === boardKey) return; boardKey = key; const g = boardG, w = 1024, h = 768;
    const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#141a5a"); bg.addColorStop(1, "#070a24"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const lg = g.createLinearGradient(0, 0, w, 0); lg.addColorStop(0, "#39ff88"); lg.addColorStop(0.5, "#8a7bff"); lg.addColorStop(1, "#ff3df0"); g.fillStyle = lg; g.fillRect(0, 150, w, 8);
    g.font = "400 80px Bungee, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(o.title ?? "CLASSIC · TOP SCORE", w / 2, 80);
    rows.forEach((r, i) => { const y = 270 + i * 230;
      if (i === o.hi) { g.fillStyle = "rgba(57,255,136,.2)"; rr(g, 20, y - 92, w - 40, 184, 24); g.fill(); g.strokeStyle = "#39ff88"; g.lineWidth = 5; g.stroke(); }
      g.fillStyle = r.col; rr(g, 40, y - 70, 24, 140, 12); g.fill();
      g.textAlign = "left"; g.fillStyle = "#ffffff"; g.font = "400 92px Bungee, sans-serif"; g.fillText(r.name, 96, y - 8);
      if (r.sub) { g.font = "700 38px 'Chakra Petch', monospace"; g.fillStyle = "#b8c8ff"; g.fillText(r.sub, 100, y + 62); }
      g.textAlign = "right"; g.font = "400 112px Bungee, sans-serif"; g.fillStyle = i === o.hi ? "#39ff88" : "#ffffff"; g.fillText(String(r.score), w - 50, y - 4); });
    boardT.needsUpdate = true; };
  board.userData.set([], {});

  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 120); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 0), 30);
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.6, radius: 0.5, threshold: 0.82 }, post: {}, sunDir };
  return { ...set, set, sun, focus, world, arena, makeSerpent, showOrbs, showStars, showPws, showRips, sparks, board, stands, FW, FD };
}
