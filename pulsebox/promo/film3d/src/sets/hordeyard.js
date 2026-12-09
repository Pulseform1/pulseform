// THE GRAVEYARD: the world of "The Horde" (Horde Breaker). A haunted graveyard under a big moon, built to be cel-shaded
// (celshade.js): a wide open clearing in the middle (where the hero runs and the horde closes in), rows of tombstones,
// crosses, dead trees, lantern posts with warm light, jack-o'-lanterns, a mausoleum, a chapel whose clock tower counts the
// run time (setClock), an iron fence and purple hills all round, wisps and a painted night sky in purples and teals.
// The moving parts are instanced so thousands of monsters render fast: horde.add(type, x, z, yaw, t, o) between
// begin() and end() (bat, zombie, slime, skeleton, ghost, imp, brute; cartoon, glowing eyes, ink outlines), gems, puffs
// (cartoon poof clouds), knives, axes, fireballs and blasts, lightning bolts, frost rings, the orbit blades, the level-up
// cards (cards.show), a treasure chest, a roast chicken, the Bone Colossus and the crack it rises from.
// Ground is y = 0. Everything moving is reset by reset() and written out by finish() each frame.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvas, ctex, V, clamp, lerp, rng } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.8, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };

// ---- geometry helpers: parts placed, coloured (vertex colours) and merged into one geometry
function part(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
  const g = geo.index ? geo : geo; const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...s)); g.applyMatrix4(m);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g.index ? g.toNonIndexed() : g;
}
const merge = (parts) => { const g = mergeGeometries(parts.map((x) => { const y = x.clone(); ["uv1", "uv2"].forEach((k) => y.deleteAttribute(k)); return y; })); g.computeBoundingSphere(); return g; };
const SPH = (r, w = 12, h = 9) => new THREE.SphereGeometry(r, w, h), CYL = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), CONE = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d), CAP = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);

// an ink outline for instanced things: the back faces pushed out a few pixels in screen space (like celshade.js's hulls)
function inkInst(geo, count, width = 0.0055, color = 0x1a1020) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: true }); const u = { value: width };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.inkW = u;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float inkW;").replace("#include <project_vertex>", `#include <project_vertex>
      vec3 nrm = normal;
      #ifdef USE_INSTANCING
        nrm = mat3(instanceMatrix) * nrm;
      #endif
      vec3 vn2 = normalize(normalMatrix * nrm); vec2 n2 = (projectionMatrix * vec4(vn2, 0.0)).xy; n2 = length(n2) > 1e-5 ? normalize(n2) : vec2(0.0);
      float far = clamp(14.0 / gl_Position.w, 0.3, 1.0);
      gl_Position.xy += n2 * vec2(1920.0 / 1080.0, 1.0) * inkW * far * gl_Position.w;`);
  };
  m.customProgramCacheKey = () => "inkInst";
  const im = new THREE.InstancedMesh(geo, m, count); im.userData.isInk = true; im.userData.noAO = true; im.frustumCulled = false; im.count = 0; im.castShadow = false; im.receiveShadow = false;
  return im;
}

// ------------------------------------------------------------------ the monsters (fun-spooky cartoon, no gore)
// each type: body (vertex-coloured, merged), optional wings (flapping, left and right), eyes (glowing, unlit), eye spacing
function monsterDefs() {
  const D = {};
  // BAT: a round purple puff with pointy ears, flapping wings, a little fang smile
  D.bat = { body: merge([part(SPH(0.17), "#7a5aaa", { s: [1, 0.92, 1] }), part(SPH(0.11), "#a68ad8", { p: [0, -0.03, 0.08] }),
    part(CONE(0.06, 0.14, 6), "#5a3a8a", { p: [-0.09, 0.17, 0], r: [0, 0, 0.35] }), part(CONE(0.06, 0.14, 6), "#5a3a8a", { p: [0.09, 0.17, 0], r: [0, 0, -0.35] }),
    part(CONE(0.018, 0.05, 4), "#ffffff", { p: [-0.03, -0.05, 0.16], r: [Math.PI, 0, 0] }), part(CONE(0.018, 0.05, 4), "#ffffff", { p: [0.03, -0.05, 0.16], r: [Math.PI, 0, 0] })]),
    wing: (() => { const s = new THREE.Shape(); s.moveTo(0, 0.04); s.quadraticCurveTo(0.22, 0.22, 0.46, 0.12); s.lineTo(0.4, 0.0); s.quadraticCurveTo(0.34, -0.06, 0.29, 0.0); s.quadraticCurveTo(0.22, -0.08, 0.16, -0.01); s.quadraticCurveTo(0.08, -0.07, 0, -0.04); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -0.01); g.rotateX(-Math.PI / 2); return part(g, "#3a2a5a"); })(),
    wingAt: [0.12, 0.02, -0.02], eyes: [0.065, 0.03, 0.15, 0.038], eyeC: "#ffdf3a", fly: 1.15, h: 0.4 };
  // ZOMBIE: green, arms out in front, torn purple shirt, blue trousers, a wonky grin
  const arm = (sd) => part(CYL(0.05, 0.045, 0.38, 8), "#7ab05a", { p: [sd * 0.2, 0.68, 0.17], r: [Math.PI / 2 - 0.1, 0, 0] });
  D.zombie = { body: merge([part(CYL(0.06, 0.06, 0.36, 8), "#34385a", { p: [-0.08, 0.18, 0] }), part(CYL(0.06, 0.06, 0.36, 8), "#34385a", { p: [0.08, 0.18, 0] }),
    part(BOX(0.12, 0.07, 0.18), "#3a2a22", { p: [-0.08, 0.035, 0.03] }), part(BOX(0.12, 0.07, 0.18), "#3a2a22", { p: [0.08, 0.035, 0.03] }),
    part(CAP(0.17, 0.22), "#6a4a9a", { p: [0, 0.6, 0] }), part(BOX(0.3, 0.06, 0.3), "#34385a", { p: [0, 0.38, 0] }), arm(-1), arm(1),
    part(SPH(0.055, 8, 6), "#7ab05a", { p: [-0.2, 0.69, 0.37] }), part(SPH(0.055, 8, 6), "#7ab05a", { p: [0.2, 0.69, 0.37] }),
    part(SPH(0.2), "#86c264", { p: [0, 0.98, 0.02], s: [1, 1.05, 1] }), part(BOX(0.16, 0.035, 0.04), "#2a1a2a", { p: [0.01, 0.9, 0.19], r: [0, 0, -0.12] }),
    part(BOX(0.04, 0.04, 0.03), "#ffffff", { p: [-0.03, 0.915, 0.2] }), part(SPH(0.07, 8, 6), "#5a8a44", { p: [-0.12, 1.12, 0.03], s: [1, 0.5, 1] })]),
    eyes: [0.075, 1.0, 0.18, 0.045], eyeC: "#fff27a", h: 1.15, wob: 0.16 };
  // SLIME: a wobbly teal jelly blob with a shine and two big cute eyes
  D.slime = { body: merge([part(SPH(0.32, 16, 12), "#4ad8a0", { p: [0, 0.22, 0], s: [1, 0.72, 1] }), part(SPH(0.09, 8, 6), "#c8fff0", { p: [-0.13, 0.36, 0.12], s: [1, 0.6, 1] }),
    part(SPH(0.05, 8, 6), "#2aa878", { p: [0.15, 0.1, 0.22] })]), eyes: [0.09, 0.3, 0.27, 0.06], eyeC: "#1a1030", eyeW: true, h: 0.5, squash: 1 };
  // SKELETON: bone white, a big round skull with red eye-glows, ribs, a little bow-legged walk
  const rib = (y, w) => part(new THREE.TorusGeometry(w, 0.022, 5, 14, Math.PI * 1.4), "#e6e0d0", { p: [0, y, 0.0], r: [Math.PI / 2, 0, Math.PI * 0.8] });
  D.skeleton = { body: merge([part(CYL(0.03, 0.03, 0.4, 6), "#e6e0d0", { p: [-0.08, 0.2, 0] }), part(CYL(0.03, 0.03, 0.4, 6), "#e6e0d0", { p: [0.08, 0.2, 0] }),
    part(SPH(0.06, 8, 6), "#e6e0d0", { p: [-0.08, 0.03, 0.04], s: [1, 0.5, 1.6] }), part(SPH(0.06, 8, 6), "#e6e0d0", { p: [0.08, 0.03, 0.04], s: [1, 0.5, 1.6] }),
    part(BOX(0.24, 0.08, 0.12), "#d8d0bc", { p: [0, 0.42, 0] }), part(CYL(0.025, 0.025, 0.36, 6), "#d8d0bc", { p: [0, 0.6, -0.02] }), rib(0.56, 0.12), rib(0.64, 0.13), rib(0.72, 0.12),
    part(CYL(0.025, 0.025, 0.36, 6), "#e6e0d0", { p: [-0.19, 0.62, 0.12], r: [Math.PI / 2 - 0.4, 0, 0.2] }), part(CYL(0.025, 0.025, 0.36, 6), "#e6e0d0", { p: [0.19, 0.62, 0.12], r: [Math.PI / 2 - 0.4, 0, -0.2] }),
    part(SPH(0.21, 14, 10), "#f2ecdc", { p: [0, 0.98, 0] }), part(BOX(0.2, 0.08, 0.14), "#e6e0d0", { p: [0, 0.83, 0.05] }),
    part(SPH(0.065, 8, 6), "#2a1a2a", { p: [-0.075, 0.99, 0.16] }), part(SPH(0.065, 8, 6), "#2a1a2a", { p: [0.075, 0.99, 0.16] }),
    part(BOX(0.13, 0.018, 0.02), "#2a1a2a", { p: [0, 0.86, 0.125] })]), eyes: [0.075, 0.99, 0.205, 0.032], eyeC: "#ff4a4a", h: 1.2, wob: 0.1 };
  // GHOST: a soft pale-blue sheet with a wavy hem, little nub arms, big dark eyes and an "oooh" mouth
  const prof = []; for (let i = 0; i <= 14; i++) { const k = i / 14; prof.push(new THREE.Vector2(Math.sin(k * Math.PI * 0.5) ** 0.7 * 0.27 * (k < 0.98 ? 1 : 0.2) + (1 - k) * 0.04, 0.95 - k * 0.75)); }
  prof.reverse(); const gl = new THREE.LatheGeometry(prof.map((p, i) => new THREE.Vector2(i === 0 ? p.x : p.x, p.y)), 18);
  { const pa = gl.attributes.position; for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); if (y < 0.3) { const a = Math.atan2(pa.getZ(i), pa.getX(i)); pa.setY(i, y + Math.sin(a * 6) * 0.04); } } gl.computeVertexNormals(); }
  D.ghost = { body: merge([part(gl, "#d8eeff"), part(SPH(0.24, 14, 10), "#e8f6ff", { p: [0, 0.9, 0], s: [1, 0.85, 1] }),
    part(SPH(0.06, 8, 6), "#d0e8ff", { p: [-0.27, 0.55, 0.05] }), part(SPH(0.06, 8, 6), "#d0e8ff", { p: [0.27, 0.55, 0.05] }),
    part(SPH(0.045, 8, 6), "#2a2440", { p: [0, 0.74, 0.25], s: [1, 1.3, 0.5] })]), eyes: [0.085, 0.88, 0.23, 0.055], eyeC: "#1a1430", eyeW: true, h: 1.0, fly: 0.25, emis: 0.18 };
  // IMP: a small red devil with horns, a pointy tail and tiny wings, yellow eyes and a toothy grin
  D.imp = { body: merge([part(SPH(0.2, 12, 9), "#ff5a3a", { p: [0, 0.38, 0], s: [1, 1.1, 0.95] }), part(SPH(0.17, 12, 9), "#ff6a4a", { p: [0, 0.66, 0.02] }),
    part(CONE(0.05, 0.16, 6), "#5a1a1a", { p: [-0.1, 0.84, 0], r: [0, 0, 0.4] }), part(CONE(0.05, 0.16, 6), "#5a1a1a", { p: [0.1, 0.84, 0], r: [0, 0, -0.4] }),
    part(CYL(0.04, 0.04, 0.22, 6), "#c83a2a", { p: [-0.08, 0.12, 0] }), part(CYL(0.04, 0.04, 0.22, 6), "#c83a2a", { p: [0.08, 0.12, 0] }),
    part(CYL(0.018, 0.012, 0.36, 5), "#c83a2a", { p: [0, 0.32, -0.26], r: [-1.0, 0, 0] }), part(CONE(0.05, 0.08, 4), "#5a1a1a", { p: [0, 0.47, -0.4], r: [-1.0, 0, 0] }),
    part(BOX(0.12, 0.03, 0.03), "#ffffff", { p: [0, 0.6, 0.17] })]), eyes: [0.065, 0.7, 0.15, 0.04], eyeC: "#ffe23a", h: 0.92, hop: 1 };
  // BRUTE: a big lumpy ogre with tusks, a belt and huge fists
  D.brute = { body: merge([part(CYL(0.12, 0.13, 0.4, 8), "#4a3a2a", { p: [-0.16, 0.2, 0] }), part(CYL(0.12, 0.13, 0.4, 8), "#4a3a2a", { p: [0.16, 0.2, 0] }),
    part(SPH(0.42, 14, 10), "#b85a44", { p: [0, 0.72, 0], s: [1, 0.95, 0.85] }), part(BOX(0.7, 0.1, 0.62), "#3a2a1a", { p: [0, 0.48, 0] }), part(BOX(0.12, 0.12, 0.1), "#e8c35a", { p: [0, 0.48, 0.3] }),
    part(SPH(0.22, 12, 9), "#c86a50", { p: [0, 1.18, 0.08] }), part(CONE(0.03, 0.1, 5), "#fff6e0", { p: [-0.07, 1.08, 0.27], r: [0.2, 0, 0] }), part(CONE(0.03, 0.1, 5), "#fff6e0", { p: [0.07, 1.08, 0.27], r: [0.2, 0, 0] }),
    part(CYL(0.08, 0.1, 0.5, 8), "#b85a44", { p: [-0.48, 0.66, 0.1], r: [0.3, 0, 0.25] }), part(CYL(0.08, 0.1, 0.5, 8), "#b85a44", { p: [0.48, 0.66, 0.1], r: [0.3, 0, -0.25] }),
    part(SPH(0.15, 10, 8), "#a24a3a", { p: [-0.55, 0.38, 0.2] }), part(SPH(0.15, 10, 8), "#a24a3a", { p: [0.55, 0.38, 0.2] })]), eyes: [0.08, 1.24, 0.27, 0.045], eyeC: "#ffd23f", h: 1.45, wob: 0.08 };
  return D;
}

// ------------------------------------------------------------------ textures
function skyTex() {
  const Wd = 2048, Hd = 1024, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#0c0726"); gr.addColorStop(0.45, "#2a1658"); gr.addColorStop(0.8, "#5a2c86"); gr.addColorStop(1, "#2a7a8a");
  g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2); g.fillStyle = "#1c2c48"; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  const r = rng(11); for (let i = 0; i < 900; i++) { const y = r() * Hd * 0.42; g.globalAlpha = 0.3 + r() * 0.7 * (1 - y / (Hd * 0.42)); g.fillStyle = r() < 0.2 ? "#bff3ff" : "#ffffff"; g.fillRect(r() * Wd, y, 1 + r() * 2, 1 + r() * 2); } g.globalAlpha = 1;
  // the moon, behind the chapel (north = -z: three's equirect puts -z at u = 0.25)
  for (const [u, v, R] of [[0.25, 0.2, 70]]) for (const dx of [-Wd, 0, Wd]) { const x = u * Wd + dx, y = v * Hd;
    const gl = g.createRadialGradient(x, y, 0, x, y, R * 5); gl.addColorStop(0, "rgba(220,230,255,0.55)"); gl.addColorStop(0.3, "rgba(170,150,255,0.18)"); gl.addColorStop(1, "rgba(120,90,220,0)"); g.fillStyle = gl; g.fillRect(x - R * 5, y - R * 5, R * 10, R * 10);
    g.fillStyle = "#f4f2ff"; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.fillStyle = "rgba(190,180,230,0.5)"; for (const [a, b, rr] of [[-20, -14, 16], [18, 10, 12], [-6, 26, 9], [26, -24, 7]]) { g.beginPath(); g.arc(x + a, y + b, rr, 0, TAU); g.fill(); } }
  // flat purple cloud wisps
  for (let k = 0; k < 22; k++) { const cx = r() * Wd, cy = Hd * (0.18 + r() * 0.26), w = 160 + r() * 300, h = w * 0.12;
    for (const [col, dy] of [["#3a2468", h * 0.4], ["#54348a", 0], ["#7a52a8", -h * 0.3]]) { g.fillStyle = col; for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.ellipse(cx + ox, cy + dy, w / 2, h, 0, 0, TAU); g.fill(); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
function groundTex() {
  const S = 2048, c = canvas(S, S), g = c.getContext("2d"), r = rng(5);
  g.fillStyle = "#2f7868"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, R = 30 + r() * 120; g.fillStyle = ["rgba(58,130,112,0.5)", "rgba(36,86,90,0.5)", "rgba(74,62,120,0.35)", "rgba(66,140,110,0.4)"][i % 4]; g.beginPath(); g.ellipse(x, y, R, R * (0.5 + r() * 0.5), r() * 3, 0, TAU); g.fill(); }
  for (let i = 0; i < 5000; i++) { const x = r() * S, y = r() * S; g.fillStyle = r() < 0.5 ? "rgba(90,170,140,0.35)" : "rgba(20,50,56,0.35)"; g.fillRect(x, y, 3, 8 + r() * 8); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 8); t.anisotropy = 16; return t;
}
// the clock face on the chapel tower: the run clock, M:SS in a ring, lit from inside
function clockFace() {
  const S = 512, c = canvas(S, S), g = c.getContext("2d"), t = ctex(c); let last = null;
  const show = (sec, hot = 0) => { const s = Math.max(0, Math.floor(sec)), key = s + "|" + (hot > 0.5); if (key === last) return; last = key; g.clearRect(0, 0, S, S);
    g.fillStyle = "#2a1a30"; g.beginPath(); g.arc(S / 2, S / 2, S * 0.49, 0, TAU); g.fill();
    const fg = g.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S * 0.44); fg.addColorStop(0, hot > 0.5 ? "#fff0e0" : "#fff8dc"); fg.addColorStop(1, hot > 0.5 ? "#ffb08a" : "#ffd98a"); g.fillStyle = fg; g.beginPath(); g.arc(S / 2, S / 2, S * 0.43, 0, TAU); g.fill();
    g.strokeStyle = "#2a1a30"; g.lineWidth = 10; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.beginPath(); g.moveTo(S / 2 + Math.cos(a) * S * 0.36, S / 2 + Math.sin(a) * S * 0.36); g.lineTo(S / 2 + Math.cos(a) * S * 0.41, S / 2 + Math.sin(a) * S * 0.41); g.stroke(); }
    g.font = "400 168px 'Luckiest Guy', Nunito"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = hot > 0.5 ? "#d81a3a" : "#2a1a30";
    g.fillText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, S / 2, S / 2 + 14); t.needsUpdate = true; };
  show(0); return { tex: t, show };
}

// the level-up card: like the game's (a dark card, a coloured border, the icon in a glow, the name, what it does, NEW!)
const UPS = {
  orbit: { n: "Orbit Blades", d: "Blades circle around you.", c: "#9ad8ff", w: 1 }, knife: { n: "Throwing Knives", d: "Fly at the nearest monster.", c: "#d8e2f0", w: 1 },
  fire: { n: "Fireball", d: "Explodes on impact.", c: "#ff8a2a", w: 1 }, axe: { n: "Battle Axe", d: "Thrown high, falls through crowds.", c: "#c8a070", w: 1 },
  zap: { n: "Lightning", d: "Strikes random monsters.", c: "#bff3ff", w: 1 }, nova: { n: "Frost Nova", d: "A freezing ring bursts out.", c: "#7cf2ff", w: 1 },
  spd: { n: "Swift Boots", d: "+12% move speed", c: "#7dffb0" }, might: { n: "Might", d: "+15% damage", c: "#ff8a5a" }, hp: { n: "Big Heart", d: "+25 max health, full heal", c: "#ff5d7a" },
};
export function icon(g, k, x, y, s) {
  const c = (UPS[k] || { c: "#fff" }).c; g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 4; g.lineCap = "round"; g.lineJoin = "round"; g.shadowColor = c; g.shadowBlur = 12;
  switch (k) {
    case "knife": g.rotate(-0.7); g.fillRect(-3, -18, 6, 26); g.fillStyle = "#6a4a2a"; g.fillRect(-4, 8, 8, 10); break;
    case "orbit": for (let i = 0; i < 3; i++) { g.rotate(2.09); g.beginPath(); g.moveTo(10, -4); g.lineTo(22, 0); g.lineTo(10, 4); g.fill(); } g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill(); g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.lineWidth = 2; g.stroke(); break;
    case "zap": g.beginPath(); g.moveTo(4, -20); g.lineTo(-8, 2); g.lineTo(2, 2); g.lineTo(-4, 20); g.lineTo(10, -4); g.lineTo(0, -4); g.closePath(); g.fill(); break;
    case "fire": g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(16, -2, 10, 14); g.quadraticCurveTo(0, 22, -10, 14); g.quadraticCurveTo(-16, -2, 0, -20); g.fill(); g.fillStyle = "#ffe08a"; g.beginPath(); g.arc(0, 8, 6, 0, TAU); g.fill(); break;
    case "axe": g.strokeStyle = "#6a4a2a"; g.beginPath(); g.moveTo(-10, 18); g.lineTo(8, -14); g.stroke(); g.fillStyle = "#c8ccd4"; g.beginPath(); g.moveTo(4, -16); g.quadraticCurveTo(22, -14, 18, 4); g.lineTo(6, -6); g.closePath(); g.fill(); break;
    case "nova": for (let i = 0; i < 6; i++) { g.rotate(1.047); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -20); g.moveTo(0, -12); g.lineTo(-5, -17); g.moveTo(0, -12); g.lineTo(5, -17); g.stroke(); } break;
    case "spd": g.beginPath(); g.moveTo(-10, -14); g.lineTo(2, -14); g.lineTo(4, 6); g.lineTo(16, 10); g.lineTo(16, 16); g.lineTo(-10, 16); g.fill(); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-24, -8 + i * 8); g.lineTo(-14, -8 + i * 8); g.lineWidth = 3; g.stroke(); } break;
    case "might": g.beginPath(); g.moveTo(-14, 14); g.lineTo(10, -10); g.stroke(); g.beginPath(); g.moveTo(4, -16); g.lineTo(16, -16); g.lineTo(16, -4); g.fill(); break;
    case "hp": g.beginPath(); g.moveTo(0, 16); g.bezierCurveTo(-22, 0, -14, -18, 0, -8); g.bezierCurveTo(14, -18, 22, 0, 0, 16); g.fill(); break;
  }
  g.restore();
}
function cardTex() {
  const Wc = 400, Hc = 560, c = canvas(Wc, Hc), g = c.getContext("2d"), t = ctex(c); let last = null;
  const show = (k, lv = 0, sel = 0) => { const key = k + lv + (sel > 0.5); if (key === last) return; last = key; const u = UPS[k], isNew = u.w && !lv; g.clearRect(0, 0, Wc, Hc);
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    const bg = g.createLinearGradient(0, 0, 0, Hc); bg.addColorStop(0, u.w ? "#3a2a62" : "#22443a"); bg.addColorStop(1, "#140e24"); g.fillStyle = bg; rr(8, 8, Wc - 16, Hc - 16, 34); g.fill();
    g.lineWidth = sel > 0.5 ? 14 : isNew ? 10 : 7; g.strokeStyle = sel > 0.5 ? "#ffffff" : isNew ? "#ffd23f" : u.c; g.stroke();
    const rg = g.createRadialGradient(Wc / 2, 170, 6, Wc / 2, 170, 140); rg.addColorStop(0, u.c + "99"); rg.addColorStop(1, u.c + "00"); g.fillStyle = rg; g.fillRect(0, 30, Wc, 300);
    icon(g, k, Wc / 2, 170, 4.2);
    if (isNew) { g.fillStyle = "#ffd23f"; rr(Wc - 140, 30, 104, 48, 24); g.fill(); g.fillStyle = "#2a1a0a"; g.font = "400 34px 'Luckiest Guy', Nunito"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("NEW!", Wc - 88, 57); }
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; const fs = u.n.length > 12 ? 44 : 54; g.font = `400 ${fs}px 'Luckiest Guy', Nunito`; g.fillText(u.n, Wc / 2, 350);
    g.font = "800 27px Nunito"; g.fillStyle = "#e0d8f0"; const words = u.d.split(" "); let l1 = "", l2 = ""; for (const w of words) { if ((l1 + " " + w).length < 22 && !l2) l1 = (l1 + " " + w).trim(); else l2 = (l2 + " " + w).trim(); }
    g.fillText(l1, Wc / 2, 410); if (l2) g.fillText(l2, Wc / 2, 444);
    if (u.w) for (let j = 0; j < 6; j++) { g.fillStyle = j < lv ? "#ffd23f" : j === lv ? "#7dffb0" : "rgba(255,255,255,.2)"; rr(Wc / 2 - 132 + j * 46, 486, 38, 16, 6); g.fill(); }
    t.needsUpdate = true; };
  return { tex: t, show };
}
function crackTex() {
  const S = 1024, c = canvas(S, S), g = c.getContext("2d"), r = rng(31); g.clearRect(0, 0, S, S);
  const gr = g.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S * 0.48); gr.addColorStop(0, "rgba(255,120,60,0.9)"); gr.addColorStop(0.25, "rgba(255,60,90,0.35)"); gr.addColorStop(1, "rgba(120,20,80,0)"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.lineCap = "round"; g.lineJoin = "round";
  for (let k = 0; k < 16; k++) { let x = S / 2, y = S / 2, a = k / 16 * TAU + r() * 0.3; const pts = [[x, y]]; for (let i = 0; i < 9; i++) { a += (r() - 0.5) * 0.9; const l = 22 + r() * 30; x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); }
    for (const [w, col] of [[18, "rgba(255,80,60,0.55)"], [8, "#ffb04a"], [3, "#fff4c0"]]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke(); } }
  return ctex(c);
}
function glowTexture(rgb = "255,255,255") { const c = canvas(128, 128), g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.3, `rgba(${rgb},0.5)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return ctex(c); }

// ------------------------------------------------------------------ the set
export async function createHordeYard(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 4000);
  const moon = new THREE.DirectionalLight(0xc8c8ff, 1.35); moon.castShadow = true; moon.shadow.mapSize.set(4096, 4096); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.03;
  const sc = moon.shadow.camera; sc.near = 1; sc.far = 600; scene.add(moon, moon.target);
  const hemi = new THREE.HemisphereLight(0x7ae0e8, 0x4a2a6a, 0.5), amb = new THREE.AmbientLight(0x9a80e0, 0.6); scene.add(hemi, amb);
  scene.fog = new THREE.FogExp2(0x3a2470, 0.011);
  scene.background = skyTex();
  const world = new THREE.Group(); scene.add(world);
  const glowW = glowTexture(), glowWarm = glowTexture("255,190,110");
  const sprite = (map, color, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op, fog: false })); s.scale.setScalar(size); return s; };

  // ---- ground: a painted teal-green meadow with purple moss, a lavender dirt path ring round the clearing
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), std(0xffffff, 1, { map: groundTex() })); ground.material.map.repeat.set(30, 30);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.userData.noInk = true; world.add(ground);
  const ringPath = new THREE.Mesh(new THREE.RingGeometry(17.5, 19.5, 96), std(0x6a5a7a, 1)); ringPath.rotation.x = -Math.PI / 2; ringPath.position.y = 0.01; ringPath.receiveShadow = true; ringPath.userData.noInk = true; world.add(ringPath);
  // grass tufts (instanced, no outline): little dark-teal cones
  { const n = 5000, tg = merge([part(CONE(0.05, 0.22, 4), "#3c8a72", { p: [0, 0.11, 0] }), part(CONE(0.04, 0.16, 4), "#2c6a62", { p: [0.06, 0.08, 0.02], r: [0, 0, -0.3] }), part(CONE(0.04, 0.18, 4), "#4a9a7a", { p: [-0.05, 0.09, -0.02], r: [0, 0, 0.3] })]);
    const tm = new THREE.InstancedMesh(tg, std(0xffffff, 1, { vertexColors: true }), n), r = rng(9), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 90; q.setFromAxisAngle(V(0, 1, 0), r() * TAU); const s = 0.8 + r() * 1.4; m4.compose(V(Math.cos(a) * d, 0, Math.sin(a) * d), q, V(s, s, s)); tm.setMatrixAt(i, m4); }
    tm.receiveShadow = true; tm.userData.noInk = true; world.add(tm); }

  // ---- tombstones: four shapes, in rows round the clearing (radius 21..70), merged per material so each gets one outline
  const stoneParts = [], stoneDark = [], moundParts = [], r = rng(21), ROWS = [];
  const tomb = (x, z, yaw, kind, s, lean) => {
    const P = (geo, col, o) => { const g = part(geo, col, o); const m = new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(lean, yaw, lean * 0.6, "YXZ")), V(s, s, s)); g.applyMatrix4(m); return g; };
    const col = ["#9a94b8", "#8a86aa", "#a8a2c2", "#7e7aa0"][kind % 4];
    if (kind === 0) { stoneParts.push(P(BOX(0.6, 0.62, 0.16), col, { p: [0, 0.31, 0] }), P(CYL(0.3, 0.3, 0.16, 16), col, { p: [0, 0.62, 0], r: [Math.PI / 2, 0, 0] })); }
    else if (kind === 1) { stoneParts.push(P(BOX(0.14, 1.05, 0.14), col, { p: [0, 0.52, 0] }), P(BOX(0.56, 0.14, 0.14), col, { p: [0, 0.72, 0] })); }
    else if (kind === 2) { stoneParts.push(P(BOX(0.5, 0.18, 0.5), col, { p: [0, 0.09, 0] }), P(CYL(0.12, 0.2, 1.2, 4), col, { p: [0, 0.78, 0], r: [0, Math.PI / 4, 0] }), P(CONE(0.15, 0.25, 4), col, { p: [0, 1.5, 0], r: [0, Math.PI / 4, 0] })); }
    else { stoneParts.push(P(BOX(0.7, 0.45, 0.2), col, { p: [0, 0.225, 0] }), P(BOX(0.5, 0.12, 0.22), col, { p: [0, 0.5, 0] })); }
    stoneDark.push(P(BOX(0.66, 0.08, 0.22), "#5a5678", { p: [0, 0.04, 0] }));
    if (r() < 0.7) moundParts.push(P(SPH(0.5, 10, 6), "#4a3a52", { p: [0, -0.18, 0.75], s: [0.7, 0.45, 1.3] }));
  };
  for (let ring = 0; ring < 9; ring++) { const R = 22 + ring * 5.4, n = Math.round(R * 1.05);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + ring * 0.37 + (r() - 0.5) * 0.04; if (r() < 0.22) continue; const x = Math.cos(a) * R, z = Math.sin(a) * R;
      if (Math.abs(x) < 3 && z < -20 && z > -50) continue;   // the path up to the chapel
      tomb(x, z, Math.atan2(-x, -z) + (r() - 0.5) * 0.2, Math.floor(r() * 4), 0.95 + r() * 0.45, (r() - 0.5) * (r() < 0.25 ? 0.4 : 0.08)); ROWS.push([x, z]); } }
  // a few lonely graves inside the clearing's edge (beyond the run circle) for foreground
  for (const [x, z, k] of [[-13, 9, 0], [14, -6, 1], [11, 12, 3], [-15, -8, 2], [4, 15.5, 0], [-6, -15, 3]]) tomb(x, z, Math.atan2(-x, -z), k, 1.1, 0.06);
  const stones = mesh(merge(stoneParts), std(0xffffff, 0.9, { vertexColors: true })); world.add(stones);
  const stonesD = mesh(merge(stoneDark), std(0xffffff, 0.9, { vertexColors: true })); world.add(stonesD);
  const mounds = mesh(merge(moundParts), std(0xffffff, 1, { vertexColors: true })); mounds.userData.noInk = true; world.add(mounds);

  // ---- dead trees: crooked trunks with branches (merged), purple-black bark
  const treeParts = []; const tree = (x, z, s, seed) => { const rr = rng(seed), T = (geo, o) => { const g = part(geo, "#3a2638", o); g.applyMatrix4(new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rr() * TAU, 0)), V(s, s, s))); treeParts.push(g); };
    T(CYL(0.16, 0.32, 3.2, 7), { p: [0, 1.6, 0], r: [0, 0, 0.08] });
    for (let i = 0; i < 6; i++) { const y = 1.6 + i * 0.32, a = rr() * TAU, l = 1.4 - i * 0.12, tilt = 0.7 + rr() * 0.5; T(CYL(0.035, 0.1, l, 5), { p: [Math.cos(a) * l * 0.35, y + l * 0.3, Math.sin(a) * l * 0.35], r: [Math.sin(a) * tilt, 0, -Math.cos(a) * tilt] }); }
    T(CYL(0.05, 0.12, 1.2, 5), { p: [0.1, 3.6, 0], r: [0, 0, -0.3] }); };
  const TREES = [[-26, -14], [28, 6], [-20, 24], [24, -26], [-38, -4], [36, 30], [-30, -36], [6, 34], [-46, 30], [44, -10], [16, -44], [-12, 44], [52, 22], [-54, -22]];
  TREES.forEach(([x, z], i) => tree(x, z, 1.4 + (i % 3) * 0.35, 100 + i));
  const trees = mesh(merge(treeParts), std(0xffffff, 0.9, { vertexColors: true })); world.add(trees);

  // ---- lantern posts with warm light, and glowing jack-o'-lanterns
  const lanternParts = [], LAN = [], lightsAt = [];
  const LP = [[-12, -12], [12, -12], [-12, 12], [12, 12], [0, -19], [-19, 0], [19, 0], [0, 19], [-4, -30], [4, -30], [-26, 22], [27, -18]];
  LP.forEach(([x, z]) => { const P = (geo, col, o) => { const g = part(geo, col, o); g.translate(x, 0, z); lanternParts.push(g); };
    P(CYL(0.06, 0.09, 2.2, 8), "#2a2230", { p: [0, 1.1, 0] }); P(BOX(0.36, 0.06, 0.36), "#2a2230", { p: [0, 2.25, 0] }); P(CONE(0.28, 0.25, 4), "#2a2230", { p: [0, 2.62, 0], r: [0, Math.PI / 4, 0] });
    for (const [dx, dz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) P(BOX(0.035, 0.36, 0.035), "#2a2230", { p: [dx, 2.44, dz] });
    LAN.push(V(x, 2.44, z)); });
  const lanterns = mesh(merge(lanternParts), std(0xffffff, 0.7, { vertexColors: true })); world.add(lanterns);
  const flameM = new THREE.MeshBasicMaterial({ color: 0xffc070 }); const flames = new THREE.InstancedMesh(BOX(0.24, 0.3, 0.24), flameM, LAN.length);
  LAN.forEach((p, i) => { flames.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)); const s = sprite(glowWarm, 0xffb060, 2.6, 0.9); s.position.copy(p); world.add(s); }); flames.userData.isInk = true; world.add(flames);
  // a few real warm lights near the clearing (the rest just glow)
  const warmL = LP.slice(0, 8).map(([x, z]) => { const l = new THREE.PointLight(0xffa860, 7, 14, 1.6); l.position.set(x, 2.3, z); world.add(l); return l; });
  const pumpkinParts = [], PUMP = [[-9, 14], [9.5, -14], [15, 9], [-15.5, -10], [-3, -20.5], [3, -20.5], [-21, 6], [20, -4]];
  PUMP.forEach(([x, z]) => { const P = (geo, col, o) => { const g = part(geo, col, o); g.translate(x, 0, z); pumpkinParts.push(g); };
    for (let k = 0; k < 6; k++) P(SPH(0.24, 10, 8), "#ff8a1a", { p: [Math.cos(k) * 0.12, 0.26, Math.sin(k) * 0.12], s: [0.8, 1, 0.8] }); P(CYL(0.04, 0.05, 0.16, 6), "#3a6a2a", { p: [0, 0.54, 0] }); });
  const pumpkins = mesh(merge(pumpkinParts), std(0xffffff, 0.7, { vertexColors: true, emissive: 0x6a2000, emissiveIntensity: 0.6 })); world.add(pumpkins);
  PUMP.forEach(([x, z]) => { const s = sprite(glowWarm, 0xff8a30, 1.6, 0.7); s.position.set(x, 0.35, z); world.add(s); });
  // pumpkin faces: little glowing triangles on the side facing the clearing
  { const fp = []; PUMP.forEach(([x, z]) => { const yaw = Math.atan2(-x, -z), Fp = (geo, o) => { const g = part(geo, "#fff0a0", o); g.applyMatrix4(new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), V(1, 1, 1))); fp.push(g); };
      Fp(CONE(0.05, 0.07, 3), { p: [-0.08, 0.32, 0.27], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.3] }); Fp(CONE(0.05, 0.07, 3), { p: [0.08, 0.32, 0.27], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.3] }); Fp(BOX(0.2, 0.05, 0.02), { p: [0, 0.2, 0.28] }); });
    const pf = new THREE.Mesh(merge(fp), new THREE.MeshBasicMaterial({ vertexColors: true })); pf.userData.isInk = true; world.add(pf); }

  // ---- the chapel (north) with its clock tower; the mausoleum (east); the iron fence; hills
  const stoneM = std(0x8a80aa, 0.9), stoneD = std(0x5e5680, 0.9), roofM = std(0x3a2a5a, 0.8), doorM = std(0x4a2a2a, 0.8);
  const chapel = new THREE.Group(); chapel.position.set(0, 0, -44); world.add(chapel);
  chapel.add(mesh(BOX(9, 6, 12), stoneM, 0, 3, -2));
  { const roof = mesh(new THREE.CylinderGeometry(0.01, 7.2, 4.2, 4, 1), roofM, 0, 8.1, -2); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 1.75); chapel.add(roof); }
  chapel.add(mesh(BOX(4.4, 15, 4.4), stoneM, 0, 7.5, 5.2)); chapel.add(mesh(BOX(5, 0.6, 5), stoneD, 0, 15.2, 5.2));
  { const sp = mesh(CONE(3.4, 7, 4), roofM, 0, 19, 5.2); sp.rotation.y = Math.PI / 4; chapel.add(sp); }
  chapel.add(mesh(BOX(1.8, 3.2, 0.3), doorM, 0, 1.6, 7.45));
  const CLOCK = clockFace(); const clockMesh = new THREE.Mesh(new THREE.CircleGeometry(1.75, 48), new THREE.MeshBasicMaterial({ map: CLOCK.tex, color: 0xe8e0d8 })); clockMesh.position.set(0, 11.6, 7.43); clockMesh.userData.isInk = true; chapel.add(clockMesh);
  chapel.add(mesh(new THREE.TorusGeometry(1.85, 0.16, 8, 40), stoneD, 0, 11.6, 7.42));
  { const cg = sprite(glowWarm, 0xffd080, 6, 0.3); cg.position.set(0, 11.6, 7.8); chapel.add(cg); }
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(BOX(1.2, 2.4, 0.1), new THREE.MeshBasicMaterial({ color: 0xffb86a })); w.position.set(sx * 4.51, 3.2, 1); w.rotation.y = Math.PI / 2; w.userData.isInk = true; chapel.add(w); }
  const maus = new THREE.Group(); maus.position.set(34, 0, -6); maus.rotation.y = -Math.PI / 2; world.add(maus);
  maus.add(mesh(BOX(6, 0.6, 5), stoneD, 0, 0.3, 0)); maus.add(mesh(BOX(5, 3.8, 4), stoneM, 0, 2.5, -0.2));
  for (const sx of [-2, -0.7, 0.7, 2]) maus.add(mesh(CYL(0.22, 0.25, 3.6, 10), std(0xb0a8c8, 0.9), sx, 2.4, 2.1));
  { const pd = mesh(new THREE.CylinderGeometry(0.01, 3.4, 1.6, 3, 1), stoneM, 0, 5.1, 1); pd.rotation.set(0, 0, 0); pd.scale.set(1, 1, 0.9); maus.add(pd); }
  maus.add(mesh(BOX(1.6, 2.4, 0.2), new THREE.MeshBasicMaterial({ color: 0x7af0ff }), 0, 1.8, 1.82, false));
  { const g2 = sprite(glowW, 0x5ae0ff, 4, 0.5); g2.position.set(0, 1.8, 2.2); maus.add(g2); }
  // the fence: posts and spiky rails round the whole yard, a gate in front of the chapel
  { const fp = []; const FR = 76, n = 220; for (let i = 0; i < n; i++) { const a = i / n * TAU, x = Math.cos(a) * FR, z = Math.sin(a) * FR; fp.push(part(CYL(0.05, 0.05, 2.2, 6), "#241c2c", { p: [x, 1.1, z] }), part(CONE(0.08, 0.22, 4), "#241c2c", { p: [x, 2.3, z] })); }
    for (const y of [0.5, 1.8]) { const t = new THREE.TorusGeometry(FR, 0.04, 4, 220); t.rotateX(Math.PI / 2); fp.push(part(t, "#241c2c", { p: [0, y, 0] })); }
    world.add(mesh(merge(fp), std(0xffffff, 0.6, { vertexColors: true }))); }
  // hills: soft purple domes all round, and far dead trees on them
  { const hp = [], rr = rng(77); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rr() * 0.2, d = 150 + rr() * 60, s = 30 + rr() * 40; hp.push(part(SPH(1, 16, 8), i % 2 ? "#3a2a62" : "#2e3a64", { p: [Math.cos(a) * d, -s * 0.55, Math.sin(a) * d], s: [s * 1.6, s, s * 1.2] })); }
    const hills = mesh(merge(hp), std(0xffffff, 1, { vertexColors: true })); hills.castShadow = false; world.add(hills); }
  // wisps: drifting teal and violet motes
  const WN = 500, wp = new Float32Array(WN * 3), wr = rng(4); for (let i = 0; i < WN; i++) { const a = wr() * TAU, d = 4 + wr() * 60; wp.set([Math.cos(a) * d, 0.3 + wr() * 4, Math.sin(a) * d], i * 3); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.BufferAttribute(wp, 3));
  const wisps = new THREE.Points(wg, new THREE.PointsMaterial({ size: 0.14, map: glowW, color: 0x9af0ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); world.add(wisps);
  const wisp0 = wp.slice();

  // ------------------------------------------------------------------ the horde (instanced)
  const DEF = monsterDefs(), CAPN = { bat: 3600, zombie: 2600, slime: 1400, skeleton: 2000, ghost: 1400, imp: 1200, brute: 260 };
  // eyes: per type, two balls at the right spacing (glowing, unlit; ovals for the spooky ones), and big round whites behind
  // the dark pupils of the cute ones (slime, ghost)
  const H = {}, eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ASP = { bat: 1.35, zombie: 1.45, skeleton: 1.0, imp: 1.3, brute: 1.3, slime: 0.85, ghost: 0.8 };
  for (const [k, d] of Object.entries(DEF)) {
    const mat = std(0xffffff, 0.75, { vertexColors: true, ...(d.emis ? { emissive: 0x9ad0ff, emissiveIntensity: d.emis } : {}) });
    const body = new THREE.InstancedMesh(d.body, mat, CAPN[k]); body.count = 0; body.frustumCulled = false; body.castShadow = true; body.receiveShadow = true; body.setColorAt(0, new THREE.Color(1, 1, 1)); world.add(body);
    const ink = inkInst(d.body, CAPN[k]); world.add(ink);
    const [ex, , , er] = d.eyes, sp = ex / er, asp = ASP[k] || 1;
    const eg = merge([part(SPH(1, 10, 8), "#ffffff", { p: [-sp, 0, 0], s: [asp, 1, 1] }), part(SPH(1, 10, 8), "#ffffff", { p: [sp, 0, 0], s: [asp, 1, 1] })]);
    const eyes = new THREE.InstancedMesh(eg, eyeMat, CAPN[k]); eyes.count = 0; eyes.frustumCulled = false; eyes.userData.isInk = true; eyes.setColorAt(0, new THREE.Color(1, 1, 1)); world.add(eyes);
    let whites = null; if (d.eyeW) { const wg2 = merge([part(SPH(1.55, 12, 9), "#ffffff", { p: [-sp, 0.1, 0], s: [1, 1.1, 1] }), part(SPH(1.55, 12, 9), "#ffffff", { p: [sp, 0.1, 0], s: [1, 1.1, 1] })]);
      whites = new THREE.InstancedMesh(wg2, whiteMat, CAPN[k]); whites.count = 0; whites.frustumCulled = false; whites.userData.isInk = true; world.add(whites); }
    const o = { d, body, ink, n: 0, eyes, whites };
    if (d.wing) { o.wing = new THREE.InstancedMesh(d.wing, std(0xffffff, 0.8, { vertexColors: true, side: THREE.DoubleSide }), CAPN[k] * 2); o.wing.count = 0; o.wing.frustumCulled = false; o.wing.castShadow = true; world.add(o.wing);
      o.wink = inkInst(d.wing, CAPN[k] * 2, 0.004); world.add(o.wink); }
    H[k] = o;
  }
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, "YXZ"), _c = new THREE.Color(), _v = V(0, 0, 0), _s = V(1, 1, 1), ONE = V(1, 1, 1);
  let ne = 0, nw = 0; const Q = [], CL = [];
  // is p (size sz) right on the lens, or between the lens and something a shot wants clear (horde.clear)?
  const _bd = V(0, 0, 0), _bq = V(0, 0, 0);
  function blocked(p, sz, near) { const cp = camera.position; if (p.distanceTo(cp) < near) return true;
    for (const [c, r] of CL) { if (Math.hypot(p.x - c.x, p.z - c.z) < 0.7 + sz * 0.25 && sz > 0.3) return true; _bd.copy(c).sub(cp); const L = _bd.length(); _bd.divideScalar(L); _bq.copy(p).sub(cp); const u = _bq.dot(_bd); if (u <= 0 || u > L - 0.25) continue;
      if (_bq.addScaledVector(_bd, -u).length() < r + sz * 0.45) return true; } return false; }
  // add one monster: type, ground position, facing (yaw: 0 = +z), its own time t (for the walk/flap cycle), options:
  // s (scale), y (lift), tint (colour multiply, e.g. frozen blue), flash (0..1 white-ish), lean, eyeC, spin
  const horde = {
    begin() { for (const o of Object.values(H)) o.n = 0; ne = 0; nw = 0; Q.length = 0; CL.length = 0; },
    // shots add monsters before or after placing the camera: they are kept and written out in end(), skipping any that
    // would sit right on the lens or between the lens and what the shot is about (clear(p): the hero)
    add(type, x, z, yaw, t, o = {}) { if (Q.length < 30000) Q.push([type, x, z, yaw, t, o]); },
    clear(p, r = 0.85) { CL.push([p.clone(), r]); },
    put(type, x, z, yaw, t, o = {}) {
      const h = H[type]; if (!h || h.n >= h.body.instanceMatrix.count) return; const d = h.d, s = o.s ?? 1, ph = t * (o.rate ?? 1);
      let y = o.y ?? 0, sx = s, sy = s, sz = s, rx = o.lean ?? 0, rz = 0;
      if (d.fly) y += d.fly * s + Math.sin(ph * 5) * 0.08 * s;
      if (d.wob) { rz = Math.sin(ph * 6) * d.wob; y += Math.abs(Math.sin(ph * 6)) * 0.04 * s; }
      if (d.squash) { const q = Math.abs(Math.sin(ph * 4)); sy = s * (0.8 + q * 0.35); sx = sz = s * (1.12 - q * 0.15); y += q * 0.12 * s; }
      if (d.hop) y += Math.abs(Math.sin(ph * 9)) * 0.14 * s;
      if (o.spin) { rx += o.spin; }
      _e.set(rx, yaw, rz + (o.roll || 0)); _q.setFromEuler(_e); _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz));
      const i = h.n++; h.body.setMatrixAt(i, _m); h.ink.setMatrixAt(i, _m);
      _c.set(o.tint ?? 0xffffff); if (o.flash) _c.lerp(new THREE.Color(0xffffff), o.flash).multiplyScalar(1 + o.flash * 1.5); h.body.setColorAt(i, _c);
      if (h.wing) { const fl = Math.sin(ph * 22) * 0.75; for (const sd of [-1, 1]) { const [wx, wy, wz] = d.wingAt; _m2.compose(V(sd * wx, wy, wz), _q.setFromEuler(_e.set(0, 0, sd * fl)), V(sd, 1, 1)); const mm = _m.clone().multiply(_m2); h.wing.setMatrixAt(h.n * 2 - (sd < 0 ? 2 : 1), mm); h.wink.setMatrixAt(h.n * 2 - (sd < 0 ? 2 : 1), mm); } }
      const [, ey, ez, er] = d.eyes, em = _m.clone().multiply(_m2.compose(V(0, ey - (h.whites ? er * 0.25 : 0), ez + (h.whites ? er * 0.55 : 0)), _q.identity(), V(er, er, er * 0.6)));
      if (h.whites) h.whites.setMatrixAt(i, _m.clone().multiply(_m2.compose(V(0, ey, ez - er * 0.35), _q.identity(), V(er, er, er * 0.55))));
      h.eyes.setMatrixAt(i, em); h.eyes.setColorAt(i, _c.set(o.eyeC || d.eyeC));
    },
    end() { const _p = V(0, 0, 0);
      for (const [type, x, z, yaw, t, o] of Q) { const sz = (o.s ?? 1) * (H[type] ? H[type].d.h : 1); _p.set(x, (o.y ?? 0) + sz * 0.5 + (H[type]?.d.fly ?? 0) * (o.s ?? 1), z);
        if (!blocked(_p, sz, 1.6 + sz * 0.8)) horde.put(type, x, z, yaw, t, o); }
      Q.length = 0;
      for (const o of Object.values(H)) { o.body.count = o.ink.count = o.n; o.body.instanceMatrix.needsUpdate = o.ink.instanceMatrix.needsUpdate = true; if (o.body.instanceColor) o.body.instanceColor.needsUpdate = true;
        if (o.wing) { o.wing.count = o.wink.count = o.n * 2; o.wing.instanceMatrix.needsUpdate = o.wink.instanceMatrix.needsUpdate = true; } }
      for (const o of Object.values(H)) { o.eyes.count = o.n; o.eyes.instanceMatrix.needsUpdate = true; if (o.eyes.instanceColor) o.eyes.instanceColor.needsUpdate = true; if (o.whites) { o.whites.count = o.n; o.whites.instanceMatrix.needsUpdate = true; } } },
    count: () => Object.values(H).reduce((a, o) => a + o.n, 0), DEF,
  };

  // ------------------------------------------------------------------ pickups and weapons (instanced)
  const inst = (geo, mat, n, shadow = false) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = shadow; m.userData.isInk = true; m.setColorAt(0, new THREE.Color(1, 1, 1)); world.add(m); return m; };
  // a pool of instances: added any time in a frame, written out at the end (when the camera is placed): bill = turned to the
  // camera; near = skipped if that close to the lens
  const pool = (m, near = 0, bill = false) => { const L = []; return { m, begin: () => (L.length = 0), add: (p, q, s, col) => { if (L.length < m.instanceMatrix.count) L.push([p.clone(), q ? q.clone() : null, typeof s === "number" ? V(s, s, s) : s.clone(), col]); },
    end: () => { let n = 0; for (const [p, q, s, col] of L) { if (near && blocked(p, s.x * 0.6, near + s.x * 0.8)) continue; _m.compose(p, bill ? camera.quaternion : q || _q.identity(), s); m.setMatrixAt(n, _m); m.setColorAt(n, _c.set(col ?? 0xffffff)); n++; }
      m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }; };
  // gems (game colours: small green, blue, big pink), each with a soft glow card turned to the camera
  const gemGeo = new THREE.OctahedronGeometry(0.13, 0); gemGeo.scale(0.8, 1.25, 0.8);
  const gems = pool(inst(gemGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 4000), 2.2);
  const glowGeo = new THREE.PlaneGeometry(1, 1), glowMat = new THREE.MeshBasicMaterial({ map: glowW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const glows = pool(inst(glowGeo, glowMat, 5000), 1.5, true);
  // puffs: cartoon poof clouds (five lavender-white balls)
  const puffGeo = merge([part(SPH(0.32, 10, 7), "#ffffff"), part(SPH(0.24, 10, 7), "#ffffff", { p: [0.3, 0.05, 0.05] }), part(SPH(0.24, 10, 7), "#ffffff", { p: [-0.28, 0.08, -0.04] }), part(SPH(0.2, 10, 7), "#ffffff", { p: [0.05, 0.28, 0.1] }), part(SPH(0.2, 10, 7), "#ffffff", { p: [0, -0.05, 0.28] })]);
  const puffI = new THREE.InstancedMesh(puffGeo, std(0xffffff, 1, { vertexColors: true }), 2600); puffI.count = 0; puffI.frustumCulled = false; puffI.setColorAt(0, new THREE.Color(1, 1, 1)); world.add(puffI);
  const puffInk = inkInst(puffGeo, 2600, 0.0045, 0x2a1a40); world.add(puffInk);
  let np = 0; const PQ = []; const puffs = { begin: () => { np = 0; PQ.length = 0; }, add: (p, s, col = 0xe8dcff) => { if (PQ.length < 2600 && s > 0.01) PQ.push([p.clone(), s, col]); },
    end: () => { for (const [p, s, col] of PQ) { if (blocked(p, s, 2.2 + s * 2)) continue; _m.compose(p, _q.setFromEuler(_e.set(0, p.x * 3.1 + p.z, 0)), _s.set(s, s, s)); puffI.setMatrixAt(np, _m); puffInk.setMatrixAt(np, _m); puffI.setColorAt(np, _c.set(col)); np++; }
      puffI.count = puffInk.count = np; puffI.instanceMatrix.needsUpdate = puffInk.instanceMatrix.needsUpdate = true; if (puffI.instanceColor) puffI.instanceColor.needsUpdate = true; } };
  // throwing knives: a silver blade and a little wooden handle
  const knifeGeo = merge([part(BOX(0.05, 0.012, 0.36), "#eef4ff", { p: [0, 0, 0.12] }), part(CONE(0.025, 0.08, 4), "#eef4ff", { p: [0, 0, 0.34], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.3] }), part(BOX(0.07, 0.03, 0.03), "#c8a040", { p: [0, 0, -0.06] }), part(BOX(0.035, 0.035, 0.14), "#6a4a2a", { p: [0, 0, -0.14] })]);
  const knives = pool(inst(knifeGeo, new THREE.MeshBasicMaterial({ vertexColors: true }), 400), 1.2); const knInk = pool(inkInst(knifeGeo, 400, 0.003), 1.2); world.add(knInk.m);
  // trails: additive streak planes (knives, axes, the boss's dust)
  const trailMat = new THREE.MeshBasicMaterial({ map: glowW, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
  const trails = pool(inst(new THREE.PlaneGeometry(1, 1), trailMat, 1200));
  // battle axes: a wooden haft and a broad steel head
  const axeGeo = merge([part(CYL(0.03, 0.03, 0.7, 6), "#8a5a32", { p: [0, 0, 0] }), part(BOX(0.06, 0.26, 0.3), "#cfd4dc", { p: [0, 0.24, 0.13] }), part(CYL(0.13, 0.13, 0.06, 12, 1), "#e8eef6", { p: [0, 0.24, 0.28], r: [0, 0, Math.PI / 2], s: [1, 1, 1] })]);
  const axes = pool(inst(axeGeo, std(0xffffff, 0.5, { vertexColors: true }), 300, true), 2.2); const axInk = pool(inkInst(axeGeo, 300, 0.004), 2.2); world.add(axInk.m);
  // fireballs and blasts: a hot core and additive glow
  const fireCore = pool(inst(SPH(0.22, 12, 9), new THREE.MeshBasicMaterial({ color: 0xffe0a0, toneMapped: false }), 200), 2);
  const blastMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const blasts = pool(inst(SPH(1, 18, 12), blastMat, 200), 3.5);
  // frost rings: an icy ring on the ground (additive), and ice shards
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x9af6ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const ringGeo = new THREE.RingGeometry(0.86, 1, 96); ringGeo.rotateX(-Math.PI / 2);
  const rings = pool(inst(ringGeo, ringMat, 40));
  const shardGeo = new THREE.ConeGeometry(0.08, 0.5, 4); const shards = pool(inst(shardGeo, std(0xbff8ff, 0.3, { emissive: 0x4ad8ff, emissiveIntensity: 0.6 }), 600));
  // lightning: up to 24 bolts, each a jagged ribbon from the sky to a monster (rebuilt every frame)
  const BOLTS = 24, SEG = 14, boltPos = new Float32Array(BOLTS * SEG * 2 * 3), boltIdx = [];
  for (let b = 0; b < BOLTS; b++) for (let i = 0; i < SEG - 1; i++) { const a = (b * SEG + i) * 2; boltIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const boltGeo = new THREE.BufferGeometry(); boltGeo.setAttribute("position", new THREE.BufferAttribute(boltPos, 3)); boltGeo.setIndex(boltIdx);
  const boltMesh = new THREE.Mesh(boltGeo, new THREE.MeshBasicMaterial({ color: 0xdffaff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }));
  boltMesh.frustumCulled = false; boltMesh.userData.isInk = true; world.add(boltMesh); let nb = 0;
  const BQ = [];
  const bolts = { begin: () => { nb = 0; boltPos.fill(0); BQ.length = 0; }, add: (p, seed, k = 1, w = 0.09) => { if (BQ.length < BOLTS && k > 0) BQ.push([p.clone(), seed, k, w]); },
    put: (p, seed, k = 1, w = 0.09) => { if (nb >= BOLTS || p.distanceTo(camera.position) < 4) return; const rr = rng(seed * 7 + 3), cp = camera.position, top = V(p.x + (rr() - 0.5) * 3, p.y + 16, p.z + (rr() - 0.5) * 3);
      const side = V(0, 0, 0); for (let i = 0; i < SEG; i++) { const u = i / (SEG - 1), q = top.clone().lerp(p, u); if (i && i < SEG - 1) { q.x += (rr() - 0.5) * 1.1; q.z += (rr() - 0.5) * 1.1; }
        const toC = cp.clone().sub(q); side.set(toC.z, 0, -toC.x).normalize().multiplyScalar(w * k * (1.2 - u * 0.5));
        const a = (nb * SEG + i) * 2 * 3; boltPos.set([q.x - side.x, q.y, q.z - side.z, q.x + side.x, q.y, q.z + side.z], a); }
      nb++; }, end: () => { for (const b of BQ) bolts.put(...b); boltGeo.attributes.position.needsUpdate = true; boltGeo.computeBoundingSphere(); } };
  // the orbit blades: up to 8 curved glowing blades round the hero, with a soft spinning trail ring
  const bladeShape = new THREE.Shape(); bladeShape.moveTo(0, 0); bladeShape.quadraticCurveTo(0.34, 0.1, 0.6, 0.0); bladeShape.quadraticCurveTo(0.32, -0.04, 0.06, -0.12); bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 6 }); bladeGeo.translate(-0.3, 0.03, -0.015); bladeGeo.rotateX(-Math.PI / 2);
  const bladeM = std(0xd8f4ff, 0.25, { emissive: 0x6ac8ff, emissiveIntensity: 0.9, metalness: 0.2 });
  const blades = Array.from({ length: 8 }, () => { const b = mesh(bladeGeo, bladeM); b.visible = false; world.add(b); return b; });
  const trailRingTex = (() => { const c = canvas(512, 32), g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, "rgba(154,216,255,0)"); gr.addColorStop(1, "rgba(200,240,255,0.9)"); g.fillStyle = gr; g.fillRect(0, 4, 512, 24); return ctex(c); })();
  const orbitRing = new THREE.Mesh(new THREE.RingGeometry(1, 1.0, 64, 1), new THREE.MeshBasicMaterial({ map: trailRingTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  { const g = new THREE.RingGeometry(0.9, 1.1, 96, 1), uv = g.attributes.uv, pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { const a = Math.atan2(pa.getY(i), pa.getX(i)); uv.setXY(i, ((a / TAU) + 1) % 1, 0.5); } g.rotateX(-Math.PI / 2); orbitRing.geometry = g; }
  orbitRing.visible = false; orbitRing.userData.isInk = true; world.add(orbitRing);
  function orbit(center, n, R, ang, y = 0.75, s = 1) { for (let i = 0; i < 8; i++) { const b = blades[i]; b.visible = i < n; if (!b.visible) continue; const a = ang + i / n * TAU; b.position.set(center.x + Math.cos(a) * R, y, center.z + Math.sin(a) * R); b.rotation.set(0, -a - Math.PI / 2 + 0.3, 0); b.scale.setScalar(s); }
    orbitRing.visible = n > 0; orbitRing.position.set(center.x, y, center.z); orbitRing.scale.setScalar(R); orbitRing.rotation.y = -ang; orbitRing.material.opacity = 0.75; }

  // ---- the level-up cards: three glowing cards that float up round the hero (the game pauses while you pick)
  const cards = Array.from({ length: 3 }, () => { const T = cardTex(); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.12), new THREE.MeshBasicMaterial({ map: T.tex, transparent: true, side: THREE.DoubleSide, toneMapped: false, fog: false }));
    m.userData.isInk = true; m.visible = false; world.add(m); const gl = sprite(glowW, 0xbfa8ff, 2.2, 0.45); m.add(gl); gl.position.z = -0.05; return { m, T, gl }; });

  // ---- the treasure chest (lid opens) and the roast chicken
  const chest = new THREE.Group(); world.add(chest); chest.visible = false;
  const woodM = std(0x8a5428, 0.8), goldM = std(0xffcf3a, 0.35, { metalness: 0.4, emissive: 0x6a4a00, emissiveIntensity: 0.4 });
  chest.add(mesh(BOX(0.9, 0.5, 0.6), woodM, 0, 0.25, 0)); for (const x of [-0.36, 0.36]) chest.add(mesh(BOX(0.07, 0.52, 0.62), goldM, x, 0.26, 0)); chest.add(mesh(BOX(0.92, 0.06, 0.62), goldM, 0, 0.47, 0));
  const lid = new THREE.Group(); lid.position.set(0, 0.5, -0.3); chest.add(lid);
  { const lg = new THREE.CylinderGeometry(0.3, 0.3, 0.9, 16, 1, false, 0, Math.PI); lg.rotateZ(Math.PI / 2); const l = mesh(lg, woodM, 0, 0, 0.3); l.rotation.x = 0; lid.add(l); for (const x of [-0.36, 0.36]) { const b = mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.07, 16, 1, false, 0, Math.PI), goldM, x, 0, 0.3); b.rotation.z = Math.PI / 2; lid.add(b); } lid.add(mesh(BOX(0.14, 0.18, 0.06), goldM, 0, -0.02, 0.62)); }
  const chestGlow = sprite(glowWarm, 0xffd23f, 4, 0.8); chestGlow.position.y = 0.6; chest.add(chestGlow);
  const beamM = new THREE.MeshBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.25, 9, 24, 1, true), beamM); beam.position.y = 5; beam.userData.isInk = true; chest.add(beam);
  const chicken = new THREE.Group(); world.add(chicken); chicken.visible = false;
  // a whole roast chicken: a plump golden-brown body, two drumsticks with white bone tips, on a little plate
  { const brown = std(0xd88a3a, 0.5), dk = std(0xb8642a, 0.55), boneW = std(0xf6eedc, 0.6);
    chicken.add(mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.06, 24), std(0xf0f0f6, 0.4), 0, 0.03, 0));
    const body = mesh(SPH(0.3, 16, 12), brown, 0, 0.3, 0); body.scale.set(1.2, 0.85, 0.95); chicken.add(body);
    chicken.add(mesh(SPH(0.14, 10, 8), std(0xf0b060, 0.4), -0.1, 0.45, 0.08));
    for (const sz of [-1, 1]) { const leg = mesh(SPH(0.13, 12, 9), dk, 0.24, 0.3, sz * 0.18); leg.scale.set(1.4, 1, 1); chicken.add(leg);
      const bn = mesh(CYL(0.035, 0.035, 0.22, 8), boneW, 0.42, 0.42, sz * 0.2); bn.rotation.z = -0.9; chicken.add(bn);
      for (const dz of [-0.04, 0.04]) chicken.add(mesh(SPH(0.05, 8, 6), boneW, 0.51, 0.49, sz * 0.2 + dz)); } }
  const chickGlow = sprite(glowWarm, 0x9affb0, 2.6, 0.7); chickGlow.position.y = 0.3; chicken.add(chickGlow);

  // ---- the Bone Colossus: a giant skeleton (skull with yellow eye-glows, jaw, ribs, spine, shoulders, arms, claws) that
  // rises out of a glowing crack in the ground. boss.rise(k): 0 = under the ground, 1 = standing to the waist.
  const bone = std(0xd6ccb4, 0.85), boneD = std(0xa89c86, 0.85), dark = std(0x2a1a2a, 0.9);
  const boss = new THREE.Group(); world.add(boss); boss.visible = false;
  const torso = new THREE.Group(); boss.add(torso);
  torso.add(mesh(CYL(0.35, 0.45, 5.5, 10), boneD, 0, 2.75, -0.6));
  for (let i = 0; i < 5; i++) { const rb = mesh(new THREE.TorusGeometry(1.45 - Math.abs(i - 1.5) * 0.16, 0.17, 8, 26), bone, 0, 2.2 + i * 0.72, -0.35); rb.rotation.set(Math.PI / 2 - 0.12, 0, 0); rb.scale.set(1, 0.72, 1); torso.add(rb); }
  torso.add(mesh(BOX(0.3, 3.2, 0.3), boneD, 0, 3.6, 0.72));
  torso.add(mesh(BOX(3.6, 0.6, 1.3), bone, 0, 5.9, -0.4));
  const skull = new THREE.Group(); skull.position.set(0, 7.5, 0); torso.add(skull);
  skull.add(mesh(SPH(1.45, 24, 18), bone, 0, 0, 0)); skull.children[0].scale.set(1, 0.95, 0.95);
  skull.add(mesh(BOX(1.7, 0.6, 1.3), bone, 0, -1.05, 0.3));
  const jaw = mesh(BOX(1.6, 0.42, 1.2), boneD, 0, -1.55, 0.35); skull.add(jaw);
  for (const sx of [-1, 1]) { skull.add(mesh(SPH(0.42, 14, 10), dark, sx * 0.55, 0.05, 1.18)); }
  skull.add(mesh(CONE(0.16, 0.32, 3), dark, 0, -0.45, 1.3)); skull.children[skull.children.length - 1].rotation.x = Math.PI;
  for (let i = -3; i <= 3; i++) skull.add(mesh(BOX(0.16, 0.22, 0.1), std(0xfff8e8, 0.6), i * 0.2, -1.32, 0.93));
  for (const sx of [-1, 1]) { const hn = mesh(CONE(0.28, 1.4, 8), boneD, sx * 1.1, 1.1, 0); hn.rotation.z = -sx * 0.6; skull.add(hn); }
  const bossEyes = []; for (const sx of [-1, 1]) { const e = new THREE.Mesh(SPH(0.2, 12, 9), new THREE.MeshBasicMaterial({ color: 0xffe23a, toneMapped: false })); e.position.set(sx * 0.55, 0.02, 1.58); e.userData.isInk = true; skull.add(e);
    const g = sprite(glowW, 0xffd23f, 1.1, 0.8); g.position.copy(e.position).add(V(0, 0, 0.1)); skull.add(g); bossEyes.push(e, g); }
  const arms = [];
  for (const sx of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(sx * 2.0, 5.9, -0.3); torso.add(sh); sh.add(mesh(SPH(0.6, 14, 10), bone, 0, 0, 0));
    const up = new THREE.Group(); sh.add(up); up.add(mesh(CYL(0.24, 0.2, 3.2, 8), bone, 0, -1.6, 0));
    const el = new THREE.Group(); el.position.y = -3.2; up.add(el); el.add(mesh(SPH(0.32, 10, 8), boneD, 0, 0, 0)); el.add(mesh(CYL(0.18, 0.15, 2.8, 8), bone, 0, -1.4, 0));
    const hand = new THREE.Group(); hand.position.y = -2.9; el.add(hand); hand.add(mesh(BOX(0.7, 0.5, 0.4), bone, 0, 0, 0));
    for (let f = 0; f < 4; f++) { const fg = mesh(CONE(0.09, 0.8, 6), boneD, (f - 1.5) * 0.17, -0.55, 0.05); fg.rotation.x = 0.3; hand.add(fg); }
    arms.push({ sh, up, el, hand, sx }); }
  const bossGlow = sprite(glowW, 0x8a5aff, 16, 0.0); bossGlow.position.y = 2; boss.add(bossGlow);
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  crack.rotation.x = -Math.PI / 2; crack.position.y = 0.03; crack.userData.isInk = true; world.add(crack); crack.visible = false;
  const crackLight = new THREE.PointLight(0xffa04a, 0, 30, 1.4); world.add(crackLight);
  const rubble = (() => { const rg = new THREE.DodecahedronGeometry(0.22, 0); return pool(inst(rg, std(0x8a7a9a, 0.9), 120, true), 2.5); })();
  // rise k: 0 under ground, 1 risen (waist at the ground); lunge: arms reaching; t: time (breathing, jaw)
  function bossPose(at, k, t, { yaw = 0, reach = 0, roar = 0, glow = 1 } = {}) {
    boss.visible = k > 0; if (!boss.visible) return; boss.position.set(at.x, lerp(-9.5, -1.2, k) + Math.sin(t * 1.4) * 0.08, at.z); boss.rotation.y = yaw;
    torso.rotation.x = lerp(0.35, -0.05, k) + Math.sin(t * 1.4) * 0.02; skull.rotation.x = lerp(0.3, -0.12, k) - roar * 0.25; jaw.position.y = -1.55 - roar * 0.55 - Math.abs(Math.sin(t * 3)) * 0.05; jaw.rotation.x = roar * 0.35;
    arms.forEach(({ up, el, hand, sx }, i) => { up.rotation.set(lerp(-0.55, -1.25, reach) + Math.sin(t * 1.3 + i) * 0.06, 0, sx * lerp(0.5, 0.3, reach)); el.rotation.set(lerp(-0.9, -0.35, reach), 0, 0); hand.rotation.set(-0.3, 0, 0); });
    bossEyes.forEach((e) => { if (e.isSprite) e.material.opacity = glow; else e.scale.setScalar(0.6 + glow * 0.4); });
    bossGlow.material.opacity = 0.25 * glow * k;
  }

  // ------------------------------------------------------------------ moods, light focus, reset
  const sunDir = V(-0.35, 0.82, -0.45).normalize();
  function focus(p, rad = 16) { moon.target.position.copy(p); moon.position.copy(p).addScaledVector(sunDir, 250); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  function tick(t) { const pa = wg.attributes.position; for (let i = 0; i < WN; i++) { pa.setY(i, wisp0[i * 3 + 1] + Math.sin(t * 0.7 + i) * 0.3); pa.setX(i, wisp0[i * 3] + Math.sin(t * 0.3 + i * 2.1) * 0.6); } pa.needsUpdate = true;
    warmL.forEach((l, i) => (l.intensity = 7 * (0.9 + 0.1 * Math.sin(t * 9 + i * 3)))); }
  function reset() { horde.begin(); gems.begin(); glows.begin(); puffs.begin(); knives.begin(); knInk.begin(); trails.begin(); axes.begin(); axInk.begin(); fireCore.begin(); blasts.begin(); rings.begin(); shards.begin(); bolts.begin(); rubble.begin();
    blades.forEach((b) => (b.visible = false)); orbitRing.visible = false; cards.forEach((c) => (c.m.visible = false)); chest.visible = false; chicken.visible = false; boss.visible = false; crack.visible = false; crackLight.intensity = 0; }
  function finish() { horde.end(); gems.end(); glows.end(); puffs.end(); knives.end(); knInk.end(); trails.end(); axes.end(); axInk.end(); fireCore.end(); blasts.end(); rings.end(); shards.end(); bolts.end(); rubble.end(); }
  focus(V(0, 0, 0));
  const set = { scene, camera, sunDir, exposure: 1.05, bloom: { strength: 0.6, radius: 0.5, threshold: 0.85 }, post: {} };
  return Object.assign(set, { set, moon, amb, hemi, focus, tick, reset, finish, horde, gems, glows, puffs, knives, knInk, trails, axes, axInk, fireCore, blasts, rings, shards, bolts, orbit, blades, orbitRing,
    cards, chest, lid, beam, chicken, boss, bossPose, crack, crackLight, rubble, clock: CLOCK, clockMesh, chapel, LAN, UPS, icon });
}
