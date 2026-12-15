// REEL BAY: the world of "The Catch" (Reel Legends, public/games/reel-legends.html), built as a bright toon set.
// One stretch of water that becomes any of the game's eight spots (setSpot): the colours are the game's own (its SPOTS
// table: sky, dusk, night, water, land, bottom), and each spot has its own props: Sunny Pond (a dock, lily pads, reeds,
// round trees), River Rapids (boulders in white foam), Ocean Pier (a pier on posts, sand), Coral Reef (a rowboat, coral
// under bright water), Frozen Lake (an ice sheet with four drilled holes, where the game puts them), Haunted Swamp
// (twisted trees, moss, green haze), Volcano Lagoon (a smoking cone, lava glow) and the Abyss Trench (the Deep Diver
// boat on open water, a sheer trench under it down to the bottom). Day, dusk, night and storm skies (rain and lightning).
// Under the water: the sea bed, fog in the water colour, the underside of the surface.
// Also here: the fish (makeFish: the game's body types and colours), the Void Leviathan (a long glowing serpent rebuilt
// every frame along its spine), rods (the line and the bobber), a campfire clearing by a lake at night (createCamp) and
// a kid's bedroom with a computer (createDen).
// Water surface y = 0; the fisher stands at the origin and casts toward +x.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const rbx = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);
const cyl = (r0, r1, h, mat, x = 0, y = 0, z = 0, seg = 12) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat, x, y, z);
const sph = (r, mat, x = 0, y = 0, z = 0, seg = 16) => mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.75 | 0)), mat, x, y, z);
const glow = (rgb, size, x, y, z, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(rgb), color: 0xffffff, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.set(size, size, 1); s.position.set(x, y, z); s.userData.noInk = true; return s; };

// the game's spots (reel-legends.html SPOTS): name, colours, kind
export const SPOTS = {
  pond: { name: "Sunny Pond", sky: ["#79c8ff", "#cfeeff"], dusk: ["#ff9d6c", "#ffd89a"], night: ["#0b1236", "#23305e"], water: ["#3aa6b8", "#155a6e", "#0b2e3e"], land: "#5fb548", land2: "#3f8a35", bottom: "#6b5a3a" },
  river: { name: "River Rapids", sky: ["#6fb7ef", "#d8f0ff"], dusk: ["#ff8a5c", "#ffcf8a"], night: ["#0a1030", "#1d2a55"], water: ["#4bb3c9", "#1b6a86", "#0c3346"], land: "#6c8a4a", land2: "#4b6436", bottom: "#5e6470" },
  pier: { name: "Ocean Pier", sky: ["#58b4ff", "#bfe6ff"], dusk: ["#ff7a6a", "#ffc48a"], night: ["#08102c", "#1a2650"], water: ["#2e8fd6", "#0f4f8a", "#072650"], land: "#e8d49a", land2: "#c9b377", bottom: "#d8c48a" },
  reef: { name: "Coral Reef", sky: ["#4fc3ff", "#c9f4ff"], dusk: ["#ff7fa0", "#ffd09a"], night: ["#061634", "#153a62"], water: ["#29d0d8", "#0e8fb0", "#064a6e"], land: "#f3e2a8", land2: "#57b35a", bottom: "#f0dca0" },
  ice: { name: "Frozen Lake", sky: ["#9fd0f2", "#eef8ff"], dusk: ["#c89ae0", "#ffd6e6"], night: ["#050c26", "#142452"], water: ["#3d7fa8", "#1a4a70", "#0a2340"], land: "#eef6ff", land2: "#c6d8ea", bottom: "#4a5a6a" },
  swamp: { name: "Haunted Swamp", sky: ["#7d8f7a", "#c4cfae"], dusk: ["#8a5a8a", "#d09a7a"], night: ["#0d0a20", "#2a1d44"], water: ["#4f6b3a", "#263d22", "#101c10"], land: "#4a5a32", land2: "#2f3a20", bottom: "#2e2a1c" },
  volcano: { name: "Volcano Lagoon", sky: ["#e88a5a", "#ffd08a"], dusk: ["#c0405a", "#ff9a5a"], night: ["#1a0610", "#3a1020"], water: ["#e0705a", "#8a2c34", "#3a0c18"], land: "#3a2c2e", land2: "#22181a", bottom: "#2a1a1a" },
  abyss: { name: "Abyss Trench", sky: ["#3a6fa8", "#9ec6e6"], dusk: ["#6a4a9a", "#e08a8a"], night: ["#02040e", "#0c1430"], water: ["#1a4a7a", "#081e3a", "#01040c"], land: "#1a2a3a", land2: "#0e1824", bottom: "#050a12" },
};
export const SPOT_IDS = ["pond", "river", "pier", "reef", "ice", "swamp", "volcano", "abyss"];
const C = (h) => new THREE.Color(h);
const mixHex = (a, b, k) => "#" + C(a).lerp(C(b), k).getHexString();

// ------------------------------------------------------------------ sky (equirectangular painted canvas)
function skyTex(sp, mode) {
  const Wd = 2048, Hd = 1024, c = canvas(Wd, Hd), g = c.getContext("2d");
  const night = mode === "night" || mode === "storm";
  let top = mode === "dusk" ? sp.dusk[0] : night ? sp.night[0] : sp.sky[0], hor = mode === "dusk" ? sp.dusk[1] : night ? sp.night[1] : sp.sky[1];
  if (mode === "storm") { top = "#070a16"; hor = "#2a3450"; }
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, top); gr.addColorStop(0.62, mixHex(top, hor, 0.55)); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
  g.fillStyle = hor; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  if (mode === "night") { for (let i = 0; i < 700; i++) { const y = r() * Hd * 0.46, a = 0.35 + r() * 0.65; g.fillStyle = `rgba(255,255,240,${a * (1 - y / (Hd * 0.5))})`; const z = r() < 0.08 ? 2.6 : 1.3; g.fillRect(r() * Wd, y, z, z); }
    // the moon (behind the fisher's right shoulder, toward -x, +z)
    const mx = Wd * 0.37, my = Hd * 0.2, gl = g.createRadialGradient(mx, my, 0, mx, my, 160); gl.addColorStop(0, "rgba(220,230,255,.55)"); gl.addColorStop(1, "rgba(220,230,255,0)"); g.fillStyle = gl; g.fillRect(mx - 160, my - 160, 320, 320);
    g.fillStyle = "#f4f2e4"; g.beginPath(); g.arc(mx, my, 34, 0, TAU); g.fill(); g.fillStyle = "rgba(200,200,190,.5)"; g.beginPath(); g.arc(mx - 9, my - 6, 8, 0, TAU); g.arc(mx + 12, my + 9, 6, 0, TAU); g.fill(); }
  if (mode === "day" || mode === "dusk") { const sx = Wd * 0.62, sy = Hd * (mode === "dusk" ? 0.44 : 0.17), gl = g.createRadialGradient(sx, sy, 0, sx, sy, 240); gl.addColorStop(0, "rgba(255,244,200,.9)"); gl.addColorStop(1, "rgba(255,244,200,0)"); g.fillStyle = gl; g.fillRect(sx - 240, sy - 240, 480, 480); g.fillStyle = "#fffbe8"; g.beginPath(); g.arc(sx, sy, 36, 0, TAU); g.fill(); }
  // flat toon clouds (three tones, lit from above); in a storm a heavy low deck
  const cl = mode === "storm" ? ["#3a4462", "#262e48", "#161c30"] : night ? [mixHex(hor, "#ffffff", 0.18), mixHex(hor, top, 0.3), mixHex(top, "#000000", 0.2)] : mode === "dusk" ? ["#ffe6cc", "#f4b090", "#c08890"] : ["#ffffff", "#e6f2fb", "#c4d8ea"];
  const N = mode === "storm" ? 60 : 22;
  for (let k = 0; k < N; k++) { const cx = r() * Wd, cy = Hd * (mode === "storm" ? 0.05 + r() * 0.42 : 0.18 + r() * 0.24), w = (mode === "storm" ? 260 : 120) + r() * 280, h = w * (0.22 + r() * 0.1);
    for (const [col, dy, sc] of [[cl[2], h * 0.18, 1], [cl[1], h * 0.06, 0.96], [cl[0], -h * 0.04, 0.84]]) { g.fillStyle = col;
      for (let i = 0; i < 6; i++) { const px = cx - w / 2 + (i + 0.5) * w / 6, rr = h * (0.55 + Math.sin(i * 1.7 + k) * 0.25) * sc; for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.arc(px + ox, cy + dy - Math.sin((i + 0.5) / 6 * Math.PI) * h * 0.35, rr, 0, TAU); g.fill(); } }
      for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.ellipse(cx + ox, cy + dy + h * 0.1, w / 2, h * 0.35 * sc, 0, 0, TAU); g.fill(); } } }
  const t = ctex(c); t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

// ------------------------------------------------------------------ the water surface: toon ripples, a fresnel sky tint, rings
function waterMat() {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uAmp: { value: 0.05 }, uSpd: { value: 1 }, cA: { value: C("#3aa6b8") }, cB: { value: C("#155a6e") }, cSky: { value: C("#cfeeff") }, cFoam: { value: C("#ffffff") },
    cUnder: { value: C("#7fd8e8") }, uFoam: { value: 0.55 }, uOp: { value: 0.86 }, rip: { value: [new THREE.Vector4(0, 0, -99, 0), new THREE.Vector4(0, 0, -99, 0), new THREE.Vector4(0, 0, -99, 0), new THREE.Vector4(0, 0, -99, 0)] }, uDark: { value: 0 } }]);
  return new THREE.ShaderMaterial({ uniforms: u, fog: true, transparent: true, depthWrite: true, side: THREE.DoubleSide,
    vertexShader: `uniform float uT, uAmp; varying vec3 vW; varying float vH;
      #include <fog_pars_vertex>
      float wave(vec2 p) { return (sin(p.x * 0.33 + uT * 1.3) + sin(p.y * 0.47 - uT * 1.05) * 0.7 + sin((p.x + p.y) * 0.9 + uT * 2.1) * 0.25) * uAmp; }
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); w.y += wave(w.xz); vH = wave(w.xz) / max(uAmp, 1e-3); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uT, uFoam, uOp, uSpd, uDark; uniform vec3 cA, cB, cSky, cFoam, cUnder; uniform vec4 rip[4]; varying vec3 vW; varying float vH;
      #include <fog_pars_fragment>
      void main() {
        vec3 Vd = normalize(cameraPosition - vW); float d = length(cameraPosition.xz - vW.xz);
        if (!gl_FrontFacing) {   // seen from under the water: a bright shimmering ceiling
          float sh = sin(vW.x * 1.3 + uT * 1.7 + sin(vW.z * 0.9 + uT)) * sin(vW.z * 1.1 - uT * 1.3); vec3 c = cUnder * (0.85 + 0.25 * smoothstep(0.5, 0.95, sh));
          gl_FragColor = vec4(c, 0.9);
          #include <fog_fragment>
          return; }
        float fres = pow(1.0 - clamp(Vd.y, 0.0, 1.0), 2.6);
        vec3 c = mix(cA, cB, 0.25 + 0.2 * vH); c = mix(c, cSky, fres * 0.55);
        // toon ripple lines drifting with the current
        float t = uT * uSpd; float n = sin(vW.x * 0.85 + sin(vW.z * 0.62 + t * 0.9) * 1.6 + t * 0.7) * sin(vW.z * 1.05 - t * 0.5 + sin(vW.x * 0.37) * 1.4);
        float ln = smoothstep(0.84, 0.88, n) * (1.0 - smoothstep(0.91, 0.95, n)) * smoothstep(2.0, 7.0, d) * (1.0 - smoothstep(25.0, 70.0, d)); c = mix(c, cFoam, ln * uFoam);
        // rings round the bobber / splashes: (x, z, start time, size)
        for (int i = 0; i < 4; i++) { float age = uT - rip[i].z; if (age < 0.0 || age > 2.4) continue; float rr = length(vW.xz - rip[i].xy), R = age * (0.9 + rip[i].w * 0.8);
          float ring = exp(-pow((rr - R) / (0.05 + rip[i].w * 0.04), 2.0)) * (1.0 - age / 2.4); c = mix(c, cFoam, clamp(ring * 0.9, 0.0, 1.0)); }
        c *= 1.0 - uDark;
        gl_FragColor = vec4(c, uOp);
        #include <fog_fragment>
      }` });
}

// ------------------------------------------------------------------ fish (the game's body types; colours [top, belly, fin, pattern])
function fishSkin(c, pat, { stars = false } = {}) {
  const cv = canvas(512, 256), g = cv.getContext("2d");
  // sphere uv: v = 0 at the bottom (belly), 1 at the top; u runs round the body
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, c[0]); gr.addColorStop(0.45, c[0]); gr.addColorStop(0.62, c[1]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  let s = 5; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  g.fillStyle = c[3];
  if (pat === "spots" || stars) for (let i = 0; i < 70; i++) { const x = r() * 512, y = r() * 140 + 10; g.beginPath(); g.arc(x, y, 4 + r() * 7, 0, TAU); g.fill(); }
  if (pat === "stripes") for (let i = 0; i < 12; i++) { g.fillRect(i * 43 + 10, 0, 14, 130); }
  if (pat === "hstripe") { g.fillRect(0, 108, 512, 12); }
  if (pat === "scales") { g.strokeStyle = c[3]; g.lineWidth = 2; for (let y = 10; y < 150; y += 18) for (let x = (y / 18) % 2 * 10; x < 512; x += 20) { g.beginPath(); g.arc(x, y, 9, 0.2, Math.PI - 0.2); g.stroke(); } }
  const t = ctex(cv); t.wrapS = THREE.RepeatWrapping; return t;
}
function eye(r, glow) {
  const g = new THREE.Group(), w = sph(r, std("#ffffff", 0.3), 0, 0, 0, 14), p = sph(r * 0.62, std(glow || "#151020", 0.3, glow ? { emissive: C(glow), emissiveIntensity: 1.2 } : {}), 0, 0, r * 0.5, 12), hl = sph(r * 0.22, new THREE.MeshBasicMaterial({ color: "#ffffff" }), r * 0.25, r * 0.3, r * 0.95, 8);
  hl.userData.noInk = true; g.add(w, p, hl); g.userData.pupil = p; return g;
}
// a fish len metres long, nose toward +x; type: classic | catfish | round | long
export function makeFish(c, { type = "classic", len = 0.4, pat = "none", glow = null, mouth = 1 } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const L = len, Hh = type === "round" ? 0.62 : type === "long" ? 0.26 : type === "catfish" ? 0.36 : 0.42, Wd = type === "catfish" ? 0.3 : 0.24;
  const skin = std("#ffffff", 0.55, { map: fishSkin(c, pat), ...(glow ? { emissive: C(glow), emissiveIntensity: 0.25 } : {}) });
  const b = sph(0.5, skin, 0, 0, 0, 24); b.scale.set(L, L * Hh, L * Wd); b.rotation.x = 0; body.add(b);
  const finM = std(c[2], 0.5, { side: THREE.DoubleSide });
  // tail: a fan (two lobes)
  const tsh = new THREE.Shape(); tsh.moveTo(0, 0); tsh.quadraticCurveTo(-0.2, 0.18, -0.34, 0.32); tsh.quadraticCurveTo(-0.24, 0, -0.34, -0.32); tsh.quadraticCurveTo(-0.2, -0.18, 0, 0);
  const tail = mesh(new THREE.ExtrudeGeometry(tsh, { depth: 0.02, bevelEnabled: false }), finM); tail.geometry.translate(0, 0, -0.01); tail.scale.setScalar(L * (type === "long" ? 0.7 : 1)); tail.position.x = -L * 0.44; body.add(tail); g.userData.tail = tail;
  // dorsal fin
  const dsh = new THREE.Shape(); dsh.moveTo(-0.16, 0); dsh.quadraticCurveTo(-0.02, 0.2, 0.1, 0.02); dsh.lineTo(0.12, 0); dsh.lineTo(-0.16, 0);
  const dor = mesh(new THREE.ExtrudeGeometry(dsh, { depth: 0.015, bevelEnabled: false }), finM); dor.geometry.translate(0, 0, -0.0075); dor.scale.setScalar(L); dor.position.set(-L * 0.04, L * Hh * 0.44, 0); body.add(dor);
  // side fins
  for (const sd of [-1, 1]) { const f = mesh(new THREE.ExtrudeGeometry(dsh, { depth: 0.01, bevelEnabled: false }), finM); f.scale.setScalar(L * 0.55); f.rotation.set(sd * 1.1, 0, Math.PI * 0.85); f.position.set(L * 0.1, -L * Hh * 0.18, sd * L * Wd * 0.45); body.add(f); }
  // eyes
  for (const sd of [-1, 1]) { const e = eye(L * 0.065, glow && type !== "classic" ? null : null); e.position.set(L * 0.3, L * Hh * 0.12, sd * L * Wd * 0.36); e.rotation.y = sd > 0 ? 0 : Math.PI; body.add(e); }
  // mouth
  const m = mesh(new THREE.TorusGeometry(L * 0.035 * mouth, L * 0.008, 6, 14, Math.PI), std("#3a1a22", 0.6)); m.position.set(L * 0.47, -L * Hh * 0.05, 0); m.rotation.set(0, Math.PI / 2, Math.PI); body.add(m);
  if (type === "catfish") for (const sd of [-1, 1]) for (const k of [0, 1]) { const w = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(L * 0.12, -L * 0.04, sd * L * 0.08), V(L * 0.08, -L * 0.16 - k * L * 0.05, sd * L * (0.18 + k * 0.05))), 8, L * 0.008, 5), std("#2a2a22")); w.position.set(L * 0.45, -L * Hh * 0.08, sd * L * 0.04); body.add(w); }
  if (glow) { const gs = glow.replace("#", ""), rgb = [0, 2, 4].map((i) => parseInt(gs.slice(i, i + 2), 16)).join(","); const s = glowSprite(rgb, L * 2.2); body.add(s); }
  g.userData.body = body; g.userData.len = L;
  // swim(t, k): tail beat and a body wiggle
  g.userData.swim = (t, k = 1) => { tail.rotation.y = Math.sin(t * 10) * 0.45 * k; body.rotation.y = Math.sin(t * 10 + 1.2) * 0.08 * k; };
  return g;
}
const glowSprite = (rgb, size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(rgb), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(size, size, 1); s.userData.noInk = true; return s; };

// ------------------------------------------------------------------ the Void Leviathan: colours ['#10002a', '#6a40c0', '#a060ff', '#40ffff'], stars,
// a frill, glowing. A tube along a moving spine, rebuilt every frame: pose(spine(u) -> {p, r}, u = 0 at the head)
export function makeLeviathan({ rings = 150, seg = 18 } = {}) {
  const g = new THREE.Group();
  const cv = canvas(1024, 256), cg = cv.getContext("2d");
  { const gr = cg.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#6a40c0"); gr.addColorStop(0.3, "#6a40c0"); gr.addColorStop(0.42, "#2a0e5a"); gr.addColorStop(0.5, "#1a0640"); gr.addColorStop(0.58, "#2a0e5a"); gr.addColorStop(0.7, "#6a40c0"); gr.addColorStop(1, "#6a40c0"); cg.fillStyle = gr; cg.fillRect(0, 0, 1024, 256); }
  const em = canvas(1024, 256), eg = em.getContext("2d"); eg.fillStyle = "#000"; eg.fillRect(0, 0, 1024, 256);
  { let s = 3; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 160; i++) { const x = r() * 1024, y = 70 + r() * 116, rr = 2.5 + r() * 5; for (const [gg, col] of [[cg, "#40ffff"], [eg, "#40ffff"]]) { gg.fillStyle = col; gg.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, q = j % 2 ? rr * 0.4 : rr; gg.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } gg.fill(); } } }
  const mat = std("#ffffff", 0.45, { map: ctex(cv), emissive: C("#ffffff"), emissiveMap: ctex(em), emissiveIntensity: 1.1 }); mat.map.wrapT = mat.emissiveMap.wrapT = THREE.RepeatWrapping;
  const N = (rings + 1) * (seg + 1), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), uv = new Float32Array(N * 2), idx = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; uv[k * 2] = i / rings * 6; uv[k * 2 + 1] = j / seg + 0.25; if (i < rings && j < seg) { const a = k, b = k + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setAttribute("onormal", new THREE.BufferAttribute(nor, 3)); geo.setIndex(idx);
  const tube = new THREE.Mesh(geo, mat); tube.frustumCulled = false; tube.castShadow = true; g.add(tube);
  // the frill: a ribbon along the back
  const FR = rings, fpos = new Float32Array((FR + 1) * 2 * 3), fidx = [];
  for (let i = 0; i < FR; i++) { const a = i * 2; fidx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute("position", new THREE.BufferAttribute(fpos, 3)); fgeo.setIndex(fidx);
  const frill = new THREE.Mesh(fgeo, new THREE.MeshBasicMaterial({ color: "#b070ff", transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); frill.frustumCulled = false; frill.userData.noInk = true; g.add(frill);
  // the head: a rounded snout, two big friendly glowing eyes, a little chin frill
  const head = new THREE.Group(); g.add(head);
  const hm = std("#7a50d0", 0.45, { map: ctex(cv), emissive: C("#ffffff"), emissiveMap: ctex(em), emissiveIntensity: 1.1 });
  const skull = sph(1, hm, 0, 0, 0, 24); skull.scale.set(1.35, 0.85, 0.95); head.add(skull);
  const eyes = []; for (const sd of [-1, 1]) { const e = new THREE.Group(), w = sph(0.34, std("#e8fbff", 0.25, { emissive: C("#8ffcff"), emissiveIntensity: 0.4 }), 0, 0, 0, 16), p = sph(0.22, std("#06202a", 0.2, { emissive: C("#40ffff"), emissiveIntensity: 0.9 }), 0, 0, 0.16, 14), hl = sph(0.07, new THREE.MeshBasicMaterial({ color: "#ffffff" }), 0.08, 0.1, 0.36, 8);
    const lid = sph(0.36, std("#3a1678", 0.5), 0, 0, 0, 16); lid.scale.set(1, 1, 1); hl.userData.noInk = true; e.add(w, p, hl, lid); e.position.set(0.62, 0.32, sd * 0.62); e.rotation.y = sd > 0 ? -0.5 : Math.PI + 0.5; e.userData = { p, lid, w }; head.add(e); eyes.push(e); }
  const mouth = mesh(new THREE.TorusGeometry(0.42, 0.045, 6, 20, Math.PI * 0.8), std("#120024")); mouth.position.set(1.18, -0.22, 0); mouth.rotation.set(Math.PI / 2, 0, Math.PI * 1.1 + Math.PI / 2); mouth.rotation.set(0, Math.PI / 2, Math.PI + 0.1); head.add(mouth);
  for (const sd of [-1, 1]) { const fin = mesh(new THREE.ConeGeometry(0.28, 1.4, 4), std("#a060ff", 0.4, { emissive: C("#a060ff"), emissiveIntensity: 0.35 })); fin.rotation.set(sd * 1.2, 0, 2.2); fin.position.set(-0.7, 0.2, sd * 0.85); head.add(fin); }
  const halo = glowSprite("160,96,255", 8); head.add(halo);
  const hv = new THREE.Vector3(), nv = new THREE.Vector3(), bv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  // spine(u) -> [x, y, z] for u in 0..1 (head .. tail); R = body radius at the thickest; eyesOpen 0..1
  function pose(spine, { R = 0.9, t = 0, open = 1, scale = 1 } = {}) {
    const P = []; for (let i = 0; i <= rings; i++) { const p = spine(i / rings); P.push(new THREE.Vector3(p[0], p[1], p[2])); }
    for (let i = 0; i <= rings; i++) {
      const u = i / rings, a = P[Math.max(0, i - 1)], b = P[Math.min(rings, i + 1)]; hv.subVectors(a, b).normalize();   // forward (toward the head)
      nv.crossVectors(hv, up); if (nv.lengthSq() < 1e-4) nv.set(0, 0, 1); nv.normalize(); bv.crossVectors(nv, hv).normalize();
      const rad = R * scale * (u < 0.06 ? 0.75 + u / 0.06 * 0.25 : u < 0.3 ? 1 : Math.max(0.05, 1 - (u - 0.3) / 0.7 * 0.95)) * (1 + 0.05 * Math.sin(u * 40 - t * 3));
      for (let j = 0; j <= seg; j++) { const th = j / seg * TAU, cx = Math.cos(th), sy = Math.sin(th), k = (i * (seg + 1) + j) * 3;
        const nx = nv.x * cx + bv.x * sy, ny = nv.y * cx + bv.y * sy * 1.0, nz = nv.z * cx + bv.z * sy; pos[k] = P[i].x + nx * rad; pos[k + 1] = P[i].y + ny * rad * 0.92; pos[k + 2] = P[i].z + nz * rad; nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz; }
      if (i <= FR) { const fh = R * scale * (u < 0.04 ? 0 : 0.45 * (1 - u * 0.6)) * (0.8 + 0.2 * Math.sin(u * 30 - t * 4)), k = i * 6; fpos[k] = P[i].x + bv.x * rad * 0.8; fpos[k + 1] = P[i].y + bv.y * rad * 0.8; fpos[k + 2] = P[i].z + bv.z * rad * 0.8; fpos[k + 3] = P[i].x + bv.x * (rad + fh); fpos[k + 4] = P[i].y + bv.y * (rad + fh); fpos[k + 5] = P[i].z + bv.z * (rad + fh); }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true; geo.attributes.onormal.needsUpdate = true; geo.computeBoundingSphere(); fgeo.attributes.position.needsUpdate = true;
    // the head sits at the front of the spine, looking along it
    const p0 = P[0], p1 = P[3]; head.position.copy(p0).addScaledVector(hv.subVectors(p0, p1).normalize(), R * scale * 0.55); head.scale.setScalar(R * scale * 1.15);
    head.quaternion.setFromUnitVectors(V(1, 0, 0), hv); { const e = new THREE.Euler().setFromQuaternion(head.quaternion); }
    eyes.forEach((e) => { e.userData.lid.scale.set(1, 1, 1); e.userData.lid.position.set(0, (open) * 0.38, 0); e.userData.lid.scale.set(1.02, Math.max(0.05, 1 - open), 1.02); e.userData.p.visible = open > 0.15; });
    return { head: head.position.clone(), P };
  }
  g.userData.pose = pose; g.userData.head = head;
  return g;
}

// ------------------------------------------------------------------ rods, the line, the bobber
const RODC = { twig: ["#8a5a2a", "#6a3a18"], oak: ["#b07a3a", "#7a4a1a"], carbon: ["#2a2e3a", "#ff5a3a"], titan: ["#7a8aa0", "#ffd23f"], star: ["#f4f0ff", "#ffd23f"] };
export function makeRod(kind = "twig") {
  const g = new THREE.Group(), [c0, c1] = RODC[kind] || RODC.twig;
  const N = 10, shaftM = std(c0, 0.5), segs = [];
  for (let i = 0; i < N; i++) { const r0 = lerp(0.028, 0.008, i / N), r1 = lerp(0.028, 0.008, (i + 1) / N); const s = mesh(new THREE.CylinderGeometry(r1, r0, 1, 7), shaftM); s.geometry.translate(0, 0.5, 0); g.add(s); segs.push(s); }
  const grip = mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.34, 10), std(c1, 0.6)); grip.geometry.translate(0, 0.17, 0); g.add(grip);
  const reel = new THREE.Group(), drum = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16), std(kind === "twig" ? "#9aa0a8" : c1, 0.35, { metalness: 0.3 })); drum.rotation.x = Math.PI / 2; reel.add(drum);
  const handle = mesh(new THREE.BoxGeometry(0.012, 0.07, 0.012), std("#3a3a44")); handle.position.set(0, 0.035, 0.035); reel.add(handle); g.add(reel);
  if (kind === "twig") { for (const k of [0.35, 0.6]) { const tw = mesh(new THREE.CylinderGeometry(0.004, 0.009, 0.14, 5), shaftM); tw.userData.k = k; g.add(tw); segs.push(tw); } }
  const lineM = new THREE.MeshBasicMaterial({ color: "#f4f8ff" }); const lineG = new THREE.BufferGeometry(); const LN = 24;
  const linePos = new Float32Array(LN * 2 * 3); lineG.setAttribute("position", new THREE.BufferAttribute(linePos, 3)); const lidx = []; for (let i = 0; i < LN - 1; i++) { const a = i * 2; lidx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } lineG.setIndex(lidx);
  const line = new THREE.Mesh(lineG, lineM); line.frustumCulled = false; line.userData.noInk = true; g.add(line);
  // place(hand, dir, len, bend, tipTarget, sag, cam): the rod from the hand along dir, bent toward `pull` (a world point the line
  // goes to); the line from the tip to `end` with sag; the line is a camera-facing ribbon `w` wide
  const tmp = new THREE.Vector3();
  g.userData.place = ({ hand, dir, len = 1.8, bend = 0, pull = null, end = null, sag = 0.3, cam, w = 0.008, lineCol = null }) => {
    const d = dir.clone().normalize(); const bendDir = pull ? pull.clone().sub(hand).normalize() : V(0, -1, 0);
    let p = hand.clone().addScaledVector(d, -0.12); grip.position.copy(p); grip.quaternion.setFromUnitVectors(V(0, 1, 0), d);
    reel.position.copy(hand.clone().addScaledVector(d, 0.1).add(V(0, -0.06, 0))); reel.quaternion.copy(grip.quaternion);
    const pts = []; for (let i = 0; i <= N; i++) { const u = i / N, k = u * u * bend; const q = hand.clone().addScaledVector(d, u * len * (1 - 0.15 * bend * u)).addScaledVector(bendDir, k * len * 0.45); pts.push(q); }
    for (let i = 0; i < N; i++) { const s = segs[i], a = pts[i], b = pts[i + 1]; s.position.copy(a); tmp.subVectors(b, a); const l = tmp.length(); s.scale.set(1, l, 1); s.quaternion.setFromUnitVectors(V(0, 1, 0), tmp.normalize()); }
    for (let i = N; i < segs.length; i++) { const s = segs[i], j = Math.round(s.userData.k * N); s.position.copy(pts[j]); s.quaternion.setFromUnitVectors(V(0, 1, 0), V(0.4, 1, 0.3).normalize()); }
    const tip = pts[N];
    line.visible = !!end; if (end) { const cp = cam.position; for (let i = 0; i < LN; i++) { const u = i / (LN - 1), q = tip.clone().lerp(end, u); q.y -= Math.sin(u * Math.PI) * sag; const tdir = end.clone().sub(tip).normalize(), vd = cp.clone().sub(q).normalize(), side = tdir.clone().cross(vd).normalize().multiplyScalar(w * (1 + q.distanceTo(cp) * 0.18) * 0.5);
        linePos.set([q.x + side.x, q.y + side.y, q.z + side.z, q.x - side.x, q.y - side.y, q.z - side.z], i * 6); }
      lineG.attributes.position.needsUpdate = true; lineG.computeBoundingSphere(); lineM.color.set(lineCol || "#f4f8ff"); }
    return tip; };
  return g;
}
export function makeBobber() {
  const g = new THREE.Group(), top = mesh(new THREE.SphereGeometry(0.09, 16, 8, 0, TAU, 0, Math.PI / 2), std("#ff3a3a", 0.4)), bot = mesh(new THREE.SphereGeometry(0.09, 16, 8, 0, TAU, Math.PI / 2, Math.PI / 2), std("#ffffff", 0.4));
  const ant = cyl(0.008, 0.012, 0.12, std("#ff3a3a"), 0, 0.12, 0, 6), band = mesh(new THREE.TorusGeometry(0.09, 0.012, 6, 20), std("#2a2a34")); band.rotation.x = Math.PI / 2; g.add(top, bot, ant, band); return g;
}
// the lures: the Wiggly Worm (pink), the Legend Lure ("old, strange and golden"): a little golden fish-shaped spoon with a white glint
export function makeLure(kind = "legend") {
  const g = new THREE.Group();
  if (kind === "worm") { const c = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.03, -0.04, 0), V(0, -0.08, 0.01), V(0.03, -0.12, 0)]); g.add(mesh(new THREE.TubeGeometry(c, 12, 0.012, 6), std("#e0708a", 0.5))); return g; }
  const sh = new THREE.Shape(); sh.moveTo(0.1, 0); sh.quadraticCurveTo(0.02, 0.07, -0.08, 0.02); sh.lineTo(-0.13, 0.06); sh.lineTo(-0.12, -0.06); sh.lineTo(-0.08, -0.02); sh.quadraticCurveTo(0.02, -0.07, 0.1, 0);
  const body = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), std("#ffd24a", 0.25, { metalness: 0.6, emissive: C("#ffb020"), emissiveIntensity: 0.35 })); body.geometry.translate(0, 0, -0.01); g.add(body);
  const e = sph(0.014, std("#ffffff", 0.2, { emissive: C("#ffffff"), emissiveIntensity: 0.8 }), 0.06, 0.012, 0.016, 8); g.add(e);
  const ring = mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 12), std("#c0c0c8", 0.3, { metalness: 0.6 })); ring.position.x = 0.115; g.add(ring);
  const hook = mesh(new THREE.TorusGeometry(0.03, 0.004, 6, 14, Math.PI * 1.3), std("#c0c0c8", 0.3, { metalness: 0.6 })); hook.position.set(-0.15, -0.03, 0); g.add(hook);
  g.add(glowSprite("255,220,120", 0.5));
  return g;
}

// ------------------------------------------------------------------ boats
export function makeBoat(kind = "deep") {
  const g = new THREE.Group();
  if (kind === "row") {
    const hullM = std("#c8643a", 0.6), trim = std("#f4e8d0", 0.6);
    const hull = rbx(3.0, 0.5, 1.3, 0.22, hullM, 0, 0.05, 0); hull.scale.set(1, 1, 1); g.add(hull);
    g.add(rbx(2.7, 0.08, 1.05, 0.04, trim, 0, 0.32, 0)); g.add(bx(0.2, 0.1, 1.1, std("#8a5a2a"), -0.3, 0.36, 0));
    for (const sd of [-1, 1]) { const o = cyl(0.025, 0.025, 1.8, std("#8a5a2a"), 0.2, 0.4, sd * 0.85, 6); o.rotation.set(sd * 1.3, 0, 0.3); g.add(o); }
    g.userData.deck = 0.3; return g;
  }
  // the Deep Diver: a stout sea boat, orange and white, a little cabin with round windows, a big lamp, a tall antenna
  const white = std("#f4f2ec", 0.55), orange = std("#ff7a2a", 0.5), dark = std("#2a3040", 0.6);
  const hs = new THREE.Shape(); hs.moveTo(-2.2, 0.5); hs.lineTo(2.0, 0.5); hs.quadraticCurveTo(2.9, 0.45, 3.1, 0.75); hs.lineTo(2.6, -0.3); hs.quadraticCurveTo(1.6, -0.55, 0, -0.55); hs.lineTo(-2.2, -0.45); hs.closePath();
  const hullG = new THREE.ExtrudeGeometry(hs, { depth: 2.0, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3 }); hullG.translate(0, 0, -1.0);
  const hull = mesh(hullG, orange); g.add(hull);
  const stripe = mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-2.25, 0.18), new THREE.Vector2(2.75, 0.18), new THREE.Vector2(2.9, 0.38), new THREE.Vector2(-2.25, 0.38)]), { depth: 2.28, bevelEnabled: false }), white); stripe.geometry.translate(0, 0, -1.14); g.add(stripe);
  const deck = bx(4.6, 0.08, 1.9, std("#c8a070", 0.7), 0.3, 0.55, 0); g.add(deck);
  const cab = rbx(1.5, 1.1, 1.5, 0.12, white, -1.05, 1.1, 0); g.add(cab); g.add(rbx(1.65, 0.12, 1.65, 0.05, orange, -1.05, 1.7, 0));
  for (const sd of [-1, 1]) { const w = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 16), std("#7fd0ff", 0.2, { emissive: C("#ffd890"), emissiveIntensity: 0 })); w.rotation.x = Math.PI / 2; w.position.set(-1.05, 1.15, sd * 0.76); g.add(w); g.userData["win" + sd] = w; }
  const fw = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), std("#7fd0ff", 0.2)); fw.rotation.z = Math.PI / 2; fw.position.set(-0.28, 1.15, 0); g.add(fw);
  // the rail
  for (const sd of [-1, 1]) { g.add(cyl(0.025, 0.025, 3.4, std("#e8e8ee", 0.4), 1.2, 1.0, sd * 0.92, 6).rotateZ(Math.PI / 2)); for (const x of [-0.4, 0.6, 1.6, 2.6]) g.add(cyl(0.02, 0.02, 0.45, std("#e8e8ee", 0.4), x, 0.78, sd * 0.92, 6)); }
  // the lamp on the cabin roof and the antenna
  const lampG = new THREE.Group(); lampG.position.set(-0.6, 1.9, 0); g.add(lampG);
  const lamp = mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.26, 14), dark); lamp.rotation.z = Math.PI / 2 - 0.25; lampG.add(lamp);
  const lens = mesh(new THREE.CircleGeometry(0.15, 16), new THREE.MeshBasicMaterial({ color: "#fff2c0" })); lens.position.set(0.14, 0.035, 0); lens.rotation.y = Math.PI / 2; lens.rotation.x = 0.25; lens.userData.noInk = true; lampG.add(lens);
  const lampGlow = glowSprite("255,236,180", 1.8); lampGlow.position.set(0.2, 0.05, 0); lampG.add(lampGlow);
  g.add(cyl(0.02, 0.02, 1.4, dark, -1.5, 2.4, 0.4, 5)); g.add(sph(0.05, std("#ff3a3a", 0.3, { emissive: C("#ff3a3a"), emissiveIntensity: 1 }), -1.5, 3.1, 0.4, 8));
  // a life ring on the cabin
  const lr = mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 20), std("#ff3a3a", 0.5)); lr.position.set(-1.05, 1.15, 0.78); lr.position.x = -1.55; lr.rotation.y = 0; g.add(lr);
  g.userData.deck = 0.6; g.userData.lampGlow = lampGlow; g.userData.lens = lens;
  return g;
}

// ------------------------------------------------------------------ little things for the banks
function roundTree(x, z, s, col, trunk = "#7a5232") { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(cyl(0.12 * s, 0.18 * s, 1.6 * s, std(trunk, 0.8), 0, 0.8 * s, 0, 7));
  const m = std(col, 0.8); g.add(sph(1.0 * s, m, 0, 2.2 * s, 0, 14)); g.add(sph(0.7 * s, m, 0.55 * s, 1.8 * s, 0.3 * s, 12)); g.add(sph(0.65 * s, m, -0.5 * s, 1.9 * s, -0.2 * s, 12)); return g; }
function pine(x, z, s, col = "#2f7a4a", snow = false) { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(cyl(0.1 * s, 0.14 * s, 0.8 * s, std("#6a4a2a"), 0, 0.4 * s, 0, 6));
  for (let i = 0; i < 3; i++) { g.add(mesh(new THREE.ConeGeometry((1.2 - i * 0.3) * s, 1.4 * s, 9), std(col, 0.8), 0, (1.2 + i * 0.75) * s, 0)); if (snow) g.add(mesh(new THREE.ConeGeometry((0.55 - i * 0.12) * s, 0.5 * s, 9), std("#ffffff", 0.8), 0, (1.7 + i * 0.75) * s, 0)); } return g; }
function rock(x, y, z, s, col = "#8a8e96", seed = 1) { const geo = new THREE.DodecahedronGeometry(s, 1), p = geo.attributes.position, r = rng(seed * 97 + 3); for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.85 + r() * 0.3), p.getY(i) * (0.6 + r() * 0.2), p.getZ(i) * (0.85 + r() * 0.3)); geo.computeVertexNormals(); return mesh(geo, std(col, 0.85), x, y, z); }

// ------------------------------------------------------------------ the world
export function createReelWorld() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 2500);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x4a6a3a, 0.7), amb = new THREE.AmbientLight(0xffffff, 0.45); scene.add(hemi, amb);
  const sunDir = new THREE.Vector3(-0.35, 0.75, 0.55).normalize();
  const fogAbove = new THREE.Fog(0xcfeeff, 80, 600), fogUnder = new THREE.FogExp2(0x155a6e, 0.05); scene.fog = fogAbove;

  // water
  const wm = waterMat(); const water = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200, 220, 220), wm); water.rotation.x = -Math.PI / 2; water.userData.raw = true; water.userData.noInk = true; water.renderOrder = 3; scene.add(water);
  // the bed: a heightfield along x (the fisher at 0, deeper toward +x); per spot the depth profile changes (bed.setDepth)
  const BW = 260, BD = 160, bedGeo = new THREE.PlaneGeometry(BW, BD, 260, 80); bedGeo.rotateX(-Math.PI / 2); bedGeo.translate(BW / 2 - 40, 0, 0);
  bedGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(bedGeo.attributes.position.count * 3), 3));
  const bed = mesh(bedGeo, std(0xffffff, 0.95, { vertexColors: true }), 0, 0, 0, false); bed.userData.noInk = true; scene.add(bed);
  const bedBase = bedGeo.attributes.position.array.slice();
  function shapeBed(depth, col) { const p = bedGeo.attributes.position, cc = bedGeo.attributes.color, r = rng(7), c0 = C(col), c1 = C(col).multiplyScalar(0.8);
    for (let i = 0; i < p.count; i++) { const x = bedBase[i * 3], z = bedBase[i * 3 + 2], n = Math.sin(x * 0.4) * Math.cos(z * 0.33) * 0.3 + Math.sin(x * 1.3 + z) * 0.08; p.setY(i, depth(x, z) + n); const k = r(); const cl = c0.clone().lerp(c1, k * 0.6); cc.setXYZ(i, cl.r, cl.g, cl.b); }
    p.needsUpdate = true; cc.needsUpdate = true; bedGeo.computeVertexNormals(); }

  // ---- the spots' props
  const groups = {}; for (const id of SPOT_IDS) { groups[id] = new THREE.Group(); groups[id].visible = false; scene.add(groups[id]); }
  const land = (grp, col, col2, x0 = -4) => { const l = mesh(new THREE.CylinderGeometry(120, 122, 2, 48), std(col, 0.9), x0 - 120, -0.75, 0, false); l.userData.noInk = true; grp.add(l);
    const b = mesh(new THREE.TorusGeometry(120, 0.6, 8, 64, 0.9), std(col2, 0.9), x0 - 120, 0.15, 0, false); b.rotation.x = -Math.PI / 2; b.rotation.z = -0.45; b.userData.noInk = true; grp.add(b); return l; };
  const farShore = (grp, col, R = 90, trees = null) => { const l = mesh(new THREE.TorusGeometry(R + 60, 60, 6, 64), std(col, 0.9), 0, -58.5, 0, false); l.rotation.x = Math.PI / 2; l.scale.set(1, 1, 1); l.userData.noInk = true; grp.add(l); if (trees) for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU, rr = R + 4 + (i % 3) * 5; if (Math.cos(a) < -0.3) continue; grp.add(trees(Math.cos(a) * rr, Math.sin(a) * rr, 2.6 + (i % 4) * 0.7, i)); } };
  // Sunny Pond: a grassy bank, a wooden dock out to the fisher, lily pads with pink flowers, reeds and cattails, round trees
  { const G = groups.pond; land(G, "#5fb548", "#3f8a35"); farShore(G, "#5fb548", 70, (x, z, s, i) => roundTree(x, z, s, ["#4fae3f", "#62c04a", "#3f9a3a"][i % 3]));
    const wood = std("#b07a4a", 0.75), wood2 = std("#8a5a32", 0.8);
    for (let i = 0; i < 9; i++) G.add(bx(0.8, 0.08, 1.7, i % 2 ? wood : std("#bc8656", 0.75), -6.4 + i * 0.82, 0.46, 0));
    for (const x of [-6, -3.6, -1.2, 0.3]) for (const sd of [-1, 1]) G.add(cyl(0.09, 0.09, 1.4, wood2, x, -0.2, sd * 0.78, 8));
    const r = rng(21); for (let i = 0; i < 26; i++) { const x = 2 + r() * 22, z = (r() - 0.5) * 26; if (Math.abs(z) < 1.6 && x < 14) continue; const s = 0.35 + r() * 0.45, pad = mesh(new THREE.CircleGeometry(s, 20, 0.3, TAU - 0.6), std(r() > 0.5 ? "#4fbf4a" : "#3fa83f", 0.7), x, 0.04, z, false); pad.rotation.x = -Math.PI / 2; pad.rotation.z = r() * TAU; pad.userData.pad = true; G.add(pad);
      if (r() > 0.68) { const f = new THREE.Group(); f.position.set(x, 0.09, z); for (let k = 0; k < 6; k++) { const pe = mesh(new THREE.SphereGeometry(0.09, 8, 6), std(k % 2 ? "#ff8ab8" : "#ffb0d0", 0.5)); pe.scale.set(0.6, 0.5, 1.3); pe.position.set(Math.cos(k) * 0.07, 0.03, Math.sin(k) * 0.07); pe.rotation.y = -k; f.add(pe); } f.add(sph(0.05, std("#ffd23f"), 0, 0.07, 0, 8)); G.add(f); } }
    for (let i = 0; i < 40; i++) { const z = -9 + r() * 18, x = -3.6 - r() * 2.2; if (Math.abs(z) < 1.4) continue; const h = 0.8 + r() * 0.9, rd = cyl(0.02, 0.03, h, std("#3f8a35"), x, h / 2, z, 5); rd.rotation.z = (r() - 0.5) * 0.25; G.add(rd); if (r() > 0.5) G.add(cyl(0.05, 0.05, 0.22, std("#7a4a2a"), x + Math.sin(rd.rotation.z) * -h * 0.5, h * 0.95, z, 8)); }
    for (let i = 0; i < 9; i++) G.add(roundTree(-9 - r() * 14, -16 + i * 4 + r() * 2, 1.2 + r() * 0.8, ["#4fae3f", "#62c04a", "#3f9a3a"][i % 3]));
    for (let i = 0; i < 30; i++) { const f = sph(0.06, std(["#ffffff", "#ffd23f", "#ff8ab8"][i % 3], 0.6), -4.5 - r() * 8, 0.32, -9 + r() * 18, 6); G.add(f); }
    // a frog on a pad
    const frog = new THREE.Group(); frog.position.set(5.2, 0.06, 3.4); const fm = std("#6ad04a", 0.6); const fb = sph(0.16, fm, 0, 0.1, 0, 12); fb.scale.set(1.1, 0.75, 1); frog.add(fb);
    for (const sd of [-1, 1]) { frog.add(sph(0.06, std("#ffffff", 0.3), 0.08, 0.22, sd * 0.07, 8)); frog.add(sph(0.032, std("#141018"), 0.12, 0.23, sd * 0.075, 6)); }
    const fpad = mesh(new THREE.CircleGeometry(0.45, 20, 0.3, TAU - 0.6), std("#4fbf4a", 0.7), 0, -0.02, 0, false); fpad.rotation.x = -Math.PI / 2; frog.add(fpad); G.add(frog); G.userData.frog = frog; }
  // River Rapids: rocky banks, boulders in white foam, pines
  { const G = groups.river; land(G, "#6c8a4a", "#4b6436"); farShore(G, "#6c8a4a", 46, (x, z, s, i) => pine(x, z, s * 0.9, i % 2 ? "#2f6a3a" : "#3a7a42"));
    const r = rng(33); for (let i = 0; i < 16; i++) { const x = 3 + r() * 30, z = (r() - 0.5) * 40, s = 0.5 + r() * 1.2; if (Math.abs(z) < 2 && x < 16) continue; G.add(rock(x, 0.1, z, s, "#8a8e96", i)); const f = mesh(new THREE.RingGeometry(s * 0.9, s * 1.5, 20), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.75, depthWrite: false }), x, 0.08, z, false); f.rotation.x = -Math.PI / 2; f.userData.noInk = true; G.add(f); }
    for (let i = 0; i < 10; i++) G.add(rock(-3.5 - r() * 3, 0.2, -10 + i * 2.2, 0.6 + r() * 0.5, "#7a7e86", 40 + i));
    for (let i = 0; i < 8; i++) G.add(pine(-9 - r() * 10, -14 + i * 4, 1.4 + r() * 0.6)); }
  // Ocean Pier: sand, a long pier on posts out to the fisher (deck at 1.2 m), lamp posts, open sea
  { const G = groups.pier; land(G, "#e8d49a", "#c9b377", -18); const wood = std("#a07850", 0.75), post = std("#6a4a30", 0.8);
    for (let i = 0; i < 24; i++) G.add(bx(0.8, 0.1, 2.4, i % 2 ? wood : std("#b08860", 0.75), -18.6 + i * 0.82, 1.15, 0));
    for (let x = -18; x <= 0.5; x += 2.4) for (const sd of [-1, 1]) G.add(cyl(0.12, 0.12, 4, post, x, -0.8, sd * 1.1, 8));
    for (const sd of [-1, 1]) G.add(bx(19.5, 0.08, 0.08, wood, -8.6, 2.05, sd * 1.15));
    for (const x of [-14, -7, -1.2]) { G.add(cyl(0.05, 0.05, 2.4, std("#2a3a5a"), x, 2.4, -1.15, 8)); G.add(sph(0.16, std("#fff2c0", 0.3, { emissive: C("#fff2c0"), emissiveIntensity: 0.6 }), x, 3.7, -1.15, 10)); }
    for (let i = 0; i < 3; i++) { const gl = new THREE.Group(); gl.position.set(6 + i * 7, 6 + i, -6 + i * 5); for (const sd of [-1, 1]) { const w = mesh(new THREE.ConeGeometry(0.06, 0.6, 4), std("#ffffff")); w.rotation.set(0, 0, sd * 1.3); w.position.x = sd * 0.25; gl.add(w); } G.add(gl); } }
  // Coral Reef: a rowboat, bright water, coral under it, a palm island
  { const G = groups.reef; const boat = makeBoat("row"); boat.position.set(0.2, 0, 0); G.add(boat); G.userData.boat = boat;
    const isl = mesh(new THREE.SphereGeometry(9, 20, 10, 0, TAU, 0, Math.PI / 2), std("#f3e2a8", 0.9), 60, -6.5, -40, false); isl.userData.noInk = true; G.add(isl);
    for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.position.set(58 + i * 2.5, 2, -40 + i * 1.5); const tr = mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(0.8, 2.5, 0), V(1.6, 5, 0.3)), 10, 0.18, 6), std("#9a6a3a")); p.add(tr); for (let k = 0; k < 6; k++) { const lf = mesh(new THREE.ConeGeometry(0.4, 3, 4), std("#3fa84a")); lf.position.set(1.6, 5, 0.3); lf.rotation.set(Math.cos(k) * 1.2, k, Math.sin(k) * 1.2 + 1.5); lf.geometry.translate(0, 1.4, 0); p.add(lf); } G.add(p); }
    const r = rng(41); for (let i = 0; i < 40; i++) { const x = 2 + r() * 30, z = (r() - 0.5) * 30, col = ["#ff6a8a", "#ffb03a", "#a060ff", "#ff8a5a", "#40e0c0"][i % 5]; G.add(sph(0.4 + r() * 0.6, std(col, 0.6), x, -3.2 + r() * 0.8, z, 10)); } }
  // Frozen Lake: an ice sheet with the game's four holes (0.2 / 0.42 / 0.64 / 0.86 of the way out), snowy pines
  { const G = groups.ice; const s = new THREE.Shape(); s.moveTo(-200, -200); s.lineTo(200, -200); s.lineTo(200, 200); s.lineTo(-200, 200); s.closePath(); const holes = [0.2, 0.42, 0.64, 0.86].map((k) => 1.2 + k * 20);
    holes.forEach((x) => { const h = new THREE.Path(); h.absarc(x, 0, 0.7, 0, TAU, true); s.holes.push(h); });
    const ice = mesh(new THREE.ShapeGeometry(s, 32), std("#e8f4ff", 0.35), 0, 0.12, 0, false); ice.rotation.x = -Math.PI / 2; ice.userData.noInk = true; G.add(ice);
    holes.forEach((x) => { const rim = mesh(new THREE.TorusGeometry(0.72, 0.08, 6, 24), std("#ffffff", 0.4), x, 0.12, 0, false); rim.rotation.x = Math.PI / 2; G.add(rim); });
    farShore(G, "#eef6ff", 60, (x, z, s2, i) => pine(x, z, s2 * 0.9, "#2f6a4a", true)); const r = rng(51); for (let i = 0; i < 10; i++) G.add(pine(-6 - r() * 12, -14 + i * 3, 1.3 + r() * 0.6, "#2f6a4a", true)); G.userData.holes = holes; }
  // Haunted Swamp: twisted dark trees with hanging moss, wisps, a green haze
  { const G = groups.swamp; land(G, "#4a5a32", "#2f3a20"); const r = rng(61);
    const tw = (x, z, s) => { const t = new THREE.Group(); t.position.set(x, 0, z); const c = new THREE.CatmullRomCurve3([V(0, -0.5, 0), V(0.3 * s, 1.5 * s, 0.2), V(-0.4 * s, 3 * s, -0.2), V(0.2 * s, 4.2 * s, 0.3)]); t.add(mesh(new THREE.TubeGeometry(c, 16, 0.22 * s, 6), std("#3a3024", 0.9)));
      for (let k = 0; k < 3; k++) { const b = new THREE.CatmullRomCurve3([V(0.2 * s, (3 + k * 0.4) * s, 0), V((1 + k * 0.3) * s * (k % 2 ? -1 : 1), (3.6 + k * 0.3) * s, 0.4), V((1.8) * s * (k % 2 ? -1 : 1), (3.2 + k * 0.4) * s, 0.6)]); t.add(mesh(new THREE.TubeGeometry(b, 8, 0.08 * s, 5), std("#3a3024", 0.9)));
        for (let m = 0; m < 3; m++) t.add(mesh(new THREE.ConeGeometry(0.12 * s, 0.9 * s, 5), std("#6a8a4a", 0.9), (0.8 + m * 0.4) * s * (k % 2 ? -1 : 1), (2.8 + k * 0.4) * s, 0.5).rotateX(Math.PI)); }
      return t; };
    for (let i = 0; i < 14; i++) { const x = i < 6 ? -5 - r() * 10 : 14 + r() * 40, z = (r() - 0.5) * 50; if (Math.abs(z) < 4 && x > 0 && x < 30) continue; G.add(tw(x, z, 1 + r() * 0.8)); }
    for (let i = 0; i < 12; i++) G.add(glow("140,255,200", 0.6, 3 + r() * 20, 0.6 + r() * 1.6, (r() - 0.5) * 16, 0.8));
    for (let i = 0; i < 14; i++) { const x = 3 + r() * 18, z = (r() - 0.5) * 20, pad = mesh(new THREE.CircleGeometry(0.4 + r() * 0.3, 16, 0.3, TAU - 0.6), std("#4a7a3a", 0.8), x, 0.04, z, false); pad.rotation.x = -Math.PI / 2; G.add(pad); } }
  // Volcano Lagoon: dark rock banks, a volcano with a glowing crater and lava runs, warm haze
  { const G = groups.volcano; land(G, "#3a2c2e", "#22181a"); const cone = mesh(new THREE.ConeGeometry(50, 46, 24, 1, true), std("#3a2c2e", 0.9), 150, 21, -90, false); cone.userData.noInk = true; G.add(cone);
    const crater = mesh(new THREE.CircleGeometry(9, 20), new THREE.MeshBasicMaterial({ color: "#ffb040" }), 150, 41.5, -90, false); crater.rotation.x = -Math.PI / 2; crater.userData.noInk = true; G.add(crater); G.add(glow("255,140,60", 60, 150, 46, -90, 0.9));
    for (let k = 0; k < 4; k++) { const lava = mesh(new THREE.PlaneGeometry(2.2, 36), new THREE.MeshBasicMaterial({ color: "#ff7a2a", side: THREE.DoubleSide }), 150 + Math.sin(k * 1.7) * 14, 22, -90 + 22 + k, false); lava.rotation.set(-0.85, k * 0.5 - 0.7, 0); lava.userData.noInk = true; G.add(lava); }
    const r = rng(71); for (let i = 0; i < 12; i++) G.add(rock(4 + r() * 30, 0.1, (r() - 0.5) * 36, 0.6 + r() * 1.4, "#2a2224", 80 + i)); for (let i = 0; i < 8; i++) G.add(rock(-4 - r() * 6, 0.3, -12 + i * 3, 0.8 + r() * 0.8, "#3a2c2e", 90 + i)); }
  // the Abyss Trench: the Deep Diver, dark open water, black rock spires far off
  { const G = groups.abyss; const boat = makeBoat("deep"); G.add(boat); G.userData.boat = boat; const r = rng(81);
    for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.22, d = 150 + r() * 80; const sp = mesh(new THREE.ConeGeometry(6 + r() * 8, 30 + r() * 40, 6), std("#16202e", 0.9), Math.cos(a) * d, 8, Math.sin(a) * d, false); sp.userData.noInk = true; G.add(sp); }
    // glowing lantern fish deep down (small cyan dots), drifting
    const lf = []; for (let i = 0; i < 60; i++) { const s = glow(["96,224,255", "128,192,255", "64,255,128"][i % 3], 0.5 + r() * 0.6, 4 + r() * 60, -8 - r() * 70, (r() - 0.5) * 50, 0.9); G.add(s); lf.push([s, s.position.clone(), r() * 9]); } G.userData.lanterns = lf;
    // the floor of the trench round the sleeper: rocks, glowing sea-plants, a soft purple light
    for (let i = 0; i < 16; i++) { const a = r() * TAU, d = 5 + r() * 9; G.add(rock(30 + Math.cos(a) * d, -88 + 0.2, Math.sin(a) * d, 0.6 + r() * 1.4, ["#2a2a4a", "#1e2a40"][i % 2], 300 + i)); }
    for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 4.2 + r() * 8, h = 0.8 + r() * 1.6, col = ["#40ffff", "#a060ff", "#ff58b0"][i % 3];
      const pl = mesh(new THREE.ConeGeometry(0.09, h, 6), new THREE.MeshBasicMaterial({ color: col }), 30 + Math.cos(a) * d, -88 + h / 2, Math.sin(a) * d, false); pl.rotation.z = (r() - 0.5) * 0.5; pl.userData.noInk = true; G.add(pl);
      G.add(sph(0.12, new THREE.MeshBasicMaterial({ color: "#ffffff" }), 30 + Math.cos(a) * d - Math.sin(pl.rotation.z) * h / 2, -88 + h, Math.sin(a) * d, 8)); }
    for (let i = 0; i < 22; i++) { const x = 32.5 + r() * 6, z = 1.5 + r() * 6.5, h = 0.5 + r() * 1.1, col = ["#40ffff", "#a060ff", "#ff58b0", "#5dff8f"][i % 4];
      if (i % 3 === 0) { G.add(rock(x, -88 + 0.1, z, 0.3 + r() * 0.5, "#3a3a62", 400 + i)); continue; }
      const pl = mesh(new THREE.ConeGeometry(0.07, h, 6), new THREE.MeshBasicMaterial({ color: col }), x, -88 + h / 2, z, false); pl.rotation.z = (r() - 0.5) * 0.4; pl.userData.noInk = true; G.add(pl);
      G.add(sph(0.1, new THREE.MeshBasicMaterial({ color: "#ffffff" }), x - Math.sin(pl.rotation.z) * h / 2, -88 + h, z, 8)); }
    const deepL = new THREE.PointLight(0x9a70ff, 16, 16, 1.0); deepL.position.set(30, -85.5, 1); G.add(deepL); }

  // ---- rain (streaks round a centre) and lightning (a jagged bolt + flash)
  const RN = 2600, rainPos = new Float32Array(RN * 6), rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: "#b8cce8", transparent: true, opacity: 0.55, depthWrite: false })); rain.frustumCulled = false; rain.userData.noInk = true; rain.visible = false; scene.add(rain);
  const rainSeed = Array.from({ length: RN }, (_, i) => [Math.sin(i * 12.9898) * 0.5 + 0.5, Math.sin(i * 78.233) * 0.5 + 0.5, Math.sin(i * 39.425) * 0.5 + 0.5, Math.sin(i * 3.17)].map((v) => v - Math.floor(v)));
  function setRain(on, center, t, box = 26) { rain.visible = !!on; if (!on) return; for (let i = 0; i < RN; i++) { const [a, b, c, d] = rainSeed[i], y = ((c - t * (0.9 + d * 0.3) * 0.9) % 1 + 1) % 1, x = center.x + (a - 0.5) * box, z = center.z + (b - 0.5) * box, yy = center.y - 6 + y * 18;
    rainPos.set([x, yy, z, x - 0.12, yy + 0.7, z + 0.05], i * 6); } rainGeo.attributes.position.needsUpdate = true; }
  const boltM = new THREE.MeshBasicMaterial({ color: "#eef4ff", transparent: true, opacity: 1, depthWrite: false, fog: false }); const bolt = new THREE.Group(); bolt.userData.noInk = true; scene.add(bolt); bolt.visible = false;
  function setBolt(k, from, seed = 1) { bolt.visible = k > 0.01; bolt.clear(); if (!bolt.visible) return; const r = rng(seed * 31 + 7); let p = from.clone(); const pts = [p.clone()]; while (p.y > 0) { p = p.clone().add(V((r() - 0.5) * 6, -4 - r() * 5, (r() - 0.5) * 3)); pts.push(p); }
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = b.clone().sub(a), l = d.length(); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, l, 5), boltM); s.position.copy(a).addScaledVector(d, 0.5); s.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); s.userData.noInk = true; bolt.add(s); }
    const gl = glow("200,220,255", 60, pts[0].x, pts[0].y - 10, pts[0].z, 0.8); bolt.add(gl); boltM.opacity = k; }

  // ---- state
  const skies = {}; let cur = { spot: "pond", mode: "day", under: false };
  const MODES = { day: { sun: 2.2, sunC: 0xfff0d8, hemi: 0.7, amb: 0.45 }, dusk: { sun: 1.7, sunC: 0xffb890, hemi: 0.55, amb: 0.42 }, night: { sun: 0.55, sunC: 0x9ab0ff, hemi: 0.35, amb: 0.38 }, storm: { sun: 0.4, sunC: 0x8a9ac8, hemi: 0.3, amb: 0.36 } };
  function setSpot(id, mode = "day", o = {}) {
    cur.spot = id; cur.mode = mode; const sp = SPOTS[id];
    for (const k of SPOT_IDS) groups[k].visible = k === id;
    const key = id + mode; skies[key] ||= skyTex(sp, mode); scene.background = skies[key];
    const M = MODES[mode]; sun.intensity = M.sun; sun.color.set(M.sunC); hemi.intensity = M.hemi; amb.intensity = M.amb;
    const night = mode === "night" || mode === "storm";
    hemi.color.set(night ? 0x6a7ab8 : 0xcfe6ff); hemi.groundColor.set(night ? 0x1a2030 : 0x4a6a3a); amb.color.set(night ? 0x8a98d0 : 0xffffff);
    const u = wm.uniforms; u.cA.value.set(mode === "storm" ? mixHex(sp.water[0], "#0a1020", 0.45) : night ? mixHex(sp.water[0], sp.night[0], 0.45) : sp.water[0]); u.cB.value.set(night ? mixHex(sp.water[1], "#000000", 0.3) : sp.water[1]);
    u.cSky.value.set(mode === "dusk" ? sp.dusk[1] : night ? sp.night[1] : sp.sky[1]); u.cUnder.value.set(mixHex(sp.water[0], "#ffffff", night ? 0.1 : 0.35));
    u.uAmp.value = o.amp ?? (mode === "storm" ? 0.38 : id === "river" ? 0.08 : id === "abyss" || id === "pier" || id === "reef" ? 0.12 : 0.04); u.uSpd.value = id === "river" ? 3 : 1; u.uFoam.value = mode === "storm" ? 0.7 : 0.5;
    water.visible = true;
    const hor = mode === "dusk" ? sp.dusk[1] : night ? sp.night[1] : sp.sky[1]; fogAbove.color.set(mode === "storm" ? "#1e2638" : hor); fogAbove.near = mode === "storm" ? 30 : 90; fogAbove.far = mode === "storm" ? 260 : 700;
    fogUnder.color.set(sp.water[1]);
    // the bed
    const prof = id === "abyss" ? (x, z) => (x < 9 ? -9 - x * 0.1 : x < 22 ? lerp(-10, -88, (x - 9) / 13) : -88 + Math.sin(z * 0.2) * 2 * Math.min(1, Math.max(0, (Math.abs(z) - 10) / 6))) * (1 + 0 * z) - (Math.abs(z) > 30 ? 0 : 0)
      : id === "ice" ? (x) => -1.5 - Math.min(x, 30) * 0.2 : (x) => (x < -2 ? 0.2 : -0.6 - Math.min(Math.max(x, 0), 26) * 0.24);
    shapeBed(prof, sp.bottom === "#050a12" ? "#34406a" : sp.bottom);
    rain.visible = false; bolt.visible = false;
  }
  function view(under, depthFog = 0.05) { cur.under = under; scene.fog = under ? fogUnder : fogAbove; if (under) { fogUnder.density = depthFog; scene.background = C(SPOTS[cur.spot].water[2]); } else { const key = cur.spot + cur.mode; scene.background = skies[key]; } }
  const waveY = (x, z, t) => { const a = wm.uniforms.uAmp.value; return (Math.sin(x * 0.33 + t * 1.3) + Math.sin(z * 0.47 - t * 1.05) * 0.7 + Math.sin((x + z) * 0.9 + t * 2.1) * 0.25) * a; };
  function tick(t) { wm.uniforms.uT.value = t; const ab = groups.abyss.userData; if (ab.lanterns) ab.lanterns.forEach(([s, p0, ph]) => { s.position.set(p0.x + Math.sin(t * 0.4 + ph) * 1.2, p0.y + Math.sin(t * 0.6 + ph) * 0.6, p0.z); });
    groups.pond.traverse((o) => { if (o.userData.pad) o.position.y = 0.04 + waveY(o.position.x, o.position.z, t); }); }
  // ripples: up to 4 rings at once
  const rings = wm.uniforms.rip.value; function ring(i, x, z, t0, size = 0) { rings[i].set(x, z, t0, size); } function clearRings() { rings.forEach((r) => r.set(0, 0, -99, 0)); }
  function focus(p, rad = 20) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 120); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 0)); setSpot("pond");
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.45, radius: 0.5, threshold: 0.85 }, post: {}, sunDir };
  return { ...set, set, sun, hemi, amb, water, wm, bed, groups, setSpot, view, waveY, tick, ring, clearRings, focus, setRain, setBolt, cur };
}

// ------------------------------------------------------------------ the campfire: a clearing by a lake at night
export function createCamp() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 1500);
  const moon = new THREE.DirectionalLight(0x9ab0ff, 0.5); moon.position.set(-20, 30, -20); scene.add(moon);
  const hemi = new THREE.HemisphereLight(0x5a6aa8, 0x1a2a1a, 0.55), amb = new THREE.AmbientLight(0x8a90c0, 0.35); scene.add(hemi, amb);
  const fireL = new THREE.PointLight(0xff9a40, 26, 14, 1.6); fireL.position.set(0, 0.8, 0); fireL.castShadow = true; fireL.shadow.mapSize.set(1024, 1024); fireL.shadow.bias = -0.002; scene.add(fireL);
  scene.fog = new THREE.Fog(0x141a34, 18, 90);
  scene.background = skyTex(SPOTS.pond, "night");
  const sunDir = new THREE.Vector3(0.3, 0.6, 0.7).normalize();
  const ground = mesh(new THREE.CircleGeometry(60, 48), std("#2f5a32", 0.95), 0, 0, 0, false); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.userData.noInk = true; scene.add(ground);
  const dirt = mesh(new THREE.CircleGeometry(2.6, 32), std("#6a5038", 0.95), 0, 0.01, 0, false); dirt.rotation.x = -Math.PI / 2; dirt.receiveShadow = true; dirt.userData.noInk = true; scene.add(dirt);
  // the stones round the fire, the wood, the flames (bobbing cones), a glow, embers
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; scene.add(rock(Math.cos(a) * 0.62, 0.06, Math.sin(a) * 0.62, 0.14, "#7a7a84", i + 200)); }
  for (let i = 0; i < 4; i++) { const l = cyl(0.06, 0.07, 0.9, std("#6a4228", 0.8), 0, 0.12, 0, 8); l.rotation.set(Math.PI / 2 - 0.4, i * 0.8, 0); scene.add(l); }
  const flames = []; const fcol = ["#ffd23f", "#ff9a2a", "#ff5a2a"];
  for (let i = 0; i < 7; i++) { const f = mesh(new THREE.ConeGeometry(0.16 + (i % 3) * 0.05, 0.7, 10), new THREE.MeshBasicMaterial({ color: fcol[i % 3] }), Math.cos(i * 2.1) * 0.14, 0.35, Math.sin(i * 2.1) * 0.14, false); f.userData.noInk = true; f.castShadow = false; scene.add(f); flames.push(f); }
  const core = mesh(new THREE.ConeGeometry(0.2, 0.9, 10), new THREE.MeshBasicMaterial({ color: "#fff2a0" }), 0, 0.42, 0, false); core.userData.noInk = true; scene.add(core); flames.push(core);
  const fglow = glow("255,160,60", 4.5, 0, 0.7, 0, 0.75); scene.add(fglow);
  // log benches round the fire
  const benches = []; for (const [a, l] of [[Math.PI * 0.5, 2.2], [Math.PI * 0.12, 1.6], [Math.PI * 0.88, 1.6], [Math.PI * 1.35, 1.8]]) { const x = Math.cos(a) * 1.75, z = Math.sin(a) * 1.75; const b = cyl(0.2, 0.22, l, std("#7a4a2a", 0.8), x, 0.2, z, 12); b.rotation.set(0, -a, Math.PI / 2); scene.add(b); benches.push({ a, x, z }); }
  // trees, a tent, the lake behind with the moon on it
  const r = rng(301); for (let i = 0; i < 40; i++) { const a = r() * TAU, d = 9 + r() * 22; if (Math.sin(a) < -0.55 && d < 26) continue; scene.add(pine(Math.cos(a) * d, Math.sin(a) * d, 1.6 + r() * 1.4, ["#1f4a34", "#255a3a", "#1a3e2e"][i % 3])); }
  const tent = new THREE.Group(); tent.position.set(-3.6, 0, 2.4); tent.rotation.y = 0.7; const ts = new THREE.Shape([new THREE.Vector2(-1.1, 0), new THREE.Vector2(1.1, 0), new THREE.Vector2(0, 1.5)]);
  const tg = new THREE.ExtrudeGeometry(ts, { depth: 2.2, bevelEnabled: false }); tg.translate(0, 0, -1.1); tent.add(mesh(tg, std("#ff8a3a", 0.8))); tent.add(mesh(new THREE.PlaneGeometry(0.8, 1.0), std("#2a1a10"), 0, 0.5, 1.12, false)); scene.add(tent);
  const lake = mesh(new THREE.CircleGeometry(40, 48), std("#1a2a58", 0.3), 0, 0.02, -36, false); lake.rotation.x = -Math.PI / 2; lake.userData.noInk = true; scene.add(lake);
  const shine = mesh(new THREE.PlaneGeometry(2, 18), new THREE.MeshBasicMaterial({ color: "#c8d4ff", transparent: true, opacity: 0.35, depthWrite: false }), 4, 0.05, -24, false); shine.rotation.x = -Math.PI / 2; shine.userData.noInk = true; scene.add(shine);
  // fireflies
  const flies = []; for (let i = 0; i < 24; i++) { const s = glow("220,255,120", 0.25, (r() - 0.5) * 14, 0.5 + r() * 2, (r() - 0.5) * 14, 0.9); scene.add(s); flies.push([s, s.position.clone(), r() * 9]); }
  // marshmallow sticks (posed by the film) and the laptop
  const stick = () => { const g = new THREE.Group(); const s = cyl(0.008, 0.01, 1.0, std("#8a5a2a"), 0, 0.5, 0, 5); g.add(s); const m = cyl(0.035, 0.035, 0.06, std("#fff8f0", 0.6), 0, 0.98, 0, 10); g.add(m); g.userData.m = m; scene.add(g); return g; };
  const laptop = new THREE.Group(); scene.add(laptop);
  const lb = rbx(0.42, 0.025, 0.3, 0.01, std("#c8ccd8", 0.4, { metalness: 0.2 }), 0, 0.0125, 0); laptop.add(lb); laptop.add(bx(0.36, 0.004, 0.14, std("#2a2e3a", 0.5), 0, 0.027, -0.05));
  const lid = new THREE.Group(); lid.position.set(0, 0.025, -0.15); laptop.add(lid); lid.add(rbx(0.42, 0.28, 0.016, 0.01, std("#c8ccd8", 0.4, { metalness: 0.2 }), 0, 0.14, 0));
  const scrM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); const scr = mesh(new THREE.PlaneGeometry(0.39, 0.245), scrM, 0, 0.14, 0.009, false); scr.userData.noInk = true; lid.add(scr); lid.rotation.x = -0.25;
  const scrGlow = new THREE.PointLight(0x9ad8ff, 0, 2.5, 1.5); scrGlow.position.set(0, 0.2, 0.25); laptop.add(scrGlow);
  function tick(t) { flames.forEach((f, i) => { const k = 0.8 + 0.3 * Math.sin(t * (9 + i) + i * 2) + 0.12 * Math.sin(t * 23 + i); f.scale.set(1, k, 1); f.position.y = 0.35 * k + (f === core ? 0.05 : 0); f.rotation.y = t * 0.5 + i; });
    fireL.intensity = 24 + 5 * Math.sin(t * 13) + 3 * Math.sin(t * 29); fglow.material.opacity = 0.65 + 0.1 * Math.sin(t * 11); flies.forEach(([s, p, ph]) => s.position.set(p.x + Math.sin(t * 0.5 + ph) * 0.8, p.y + Math.sin(t * 0.9 + ph) * 0.3, p.z + Math.cos(t * 0.4 + ph) * 0.8)); flies.forEach(([s], i) => (s.material.opacity = 0.5 + 0.5 * Math.sin(t * 3 + i))); }
  const set = { scene, camera, exposure: 1.05, bloom: { strength: 0.55, radius: 0.5, threshold: 0.8 }, post: {}, sunDir };
  return { ...set, set, tick, benches, stick, laptop, lid, scrM, scrGlow, fireL };
}

// ------------------------------------------------------------------ the den: a kid's room at night, a computer under a window
export function createDen() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.03, 200);
  const hemi = new THREE.HemisphereLight(0xb8c0ff, 0x4a3a3a, 0.5), amb = new THREE.AmbientLight(0xc8c0e0, 0.3); scene.add(hemi, amb);
  const lampL = new THREE.PointLight(0xffc880, 7, 6, 1.4); lampL.position.set(-0.75, 1.35, -1.1); lampL.castShadow = true; lampL.shadow.mapSize.set(1024, 1024); lampL.shadow.bias = -0.002; scene.add(lampL);
  const screenL = new THREE.PointLight(0x8ad0ff, 3.2, 3.5, 1.4); screenL.position.set(0, 1.05, -0.95); scene.add(screenL);
  const flashL = new THREE.DirectionalLight(0xdfe8ff, 0); flashL.position.set(0, 2, -4); scene.add(flashL);
  const sunDir = new THREE.Vector3(0.2, 0.5, 0.8).normalize();
  const wall = std("#5a7ac8", 0.9), wall2 = std("#4a68b0", 0.9), floor = std("#b08458", 0.8);
  const room = new THREE.Group(); scene.add(room);
  room.add(bx(7, 0.1, 7, floor, 0, -0.05, 0)); room.add(bx(7, 3.2, 0.1, wall, 0, 1.6, -1.65)); room.add(bx(0.1, 3.2, 7, wall2, -2.4, 1.6, 0)); room.add(bx(0.1, 3.2, 7, wall2, 2.4, 1.6, 0)); room.add(bx(7, 0.1, 7, std("#e8e4f0", 0.9), 0, 3.2, 0));
  const rug = mesh(new THREE.CircleGeometry(1.3, 32), std("#ff8a5a", 0.9), 0.4, 0.005, 0.4, false); rug.rotation.x = -Math.PI / 2; rug.userData.noInk = true; room.add(rug);
  // the window over the desk: the night outside (a canvas the film redraws: rain, a flash)
  const winC = canvas(512, 384), winT = ctex(winC); const win = mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ map: winT, toneMapped: false }), 0, 2.05, -1.59, false); win.userData.noInk = true; room.add(win);
  const frameM = std("#f4f0e8", 0.6); for (const [w, h, x, y] of [[1.66, 0.08, 0, 2.6], [1.66, 0.1, 0, 1.5], [0.08, 1.2, -0.79, 2.05], [0.08, 1.2, 0.79, 2.05], [0.05, 1.1, 0, 2.05], [1.5, 0.05, 0, 2.05]]) room.add(bx(w, h, 0.08, frameM, x, y, -1.57));
  for (const sd of [-1, 1]) { const cu = mesh(new THREE.PlaneGeometry(0.45, 1.5, 8, 1), std("#ffd23f", 0.9, { side: THREE.DoubleSide }), sd * 1.0, 2.0, -1.5, false); const p = cu.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 18) * 0.04); cu.geometry.computeVertexNormals(); room.add(cu); }
  // the desk, the computer (monitor, keyboard, mouse), a lamp, a mug of pencils, a fish plush, books
  const deskM = std("#e8d8b8", 0.7); room.add(bx(1.8, 0.06, 0.75, deskM, 0, 0.74, -1.22)); for (const x of [-0.85, 0.85]) room.add(bx(0.05, 0.74, 0.7, deskM, x, 0.37, -1.22));
  room.add(bx(0.5, 0.6, 0.65, std("#d8c8a8", 0.7), 0.6, 0.42, -1.22));
  const mon = new THREE.Group(); mon.position.set(0, 0.77, -1.38); room.add(mon); mon.add(bx(0.24, 0.015, 0.16, std("#2a2e3a"), 0, 0.008, 0)); mon.add(bx(0.05, 0.2, 0.03, std("#2a2e3a"), 0, 0.11, -0.02));
  mon.add(rbx(0.74, 0.44, 0.04, 0.015, std("#1e222c", 0.5), 0, 0.42, 0));
  const scrM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); const scr = mesh(new THREE.PlaneGeometry(0.7, 0.394), scrM, 0, 0.42, 0.021, false); scr.userData.noInk = true; mon.add(scr);
  const kb = rbx(0.46, 0.025, 0.15, 0.008, std("#e8eaf0", 0.5), -0.02, 0.79, -1.06); room.add(kb); for (let i = 0; i < 4; i++) for (let j = 0; j < 12; j++) room.add(bx(0.03, 0.008, 0.026, std("#ffffff", 0.5), -0.2 + j * 0.034, 0.805, -1.11 + i * 0.03));
  const space = bx(0.17, 0.01, 0.026, std("#ffffff", 0.5), -0.02, 0.805, -1.0); room.add(space);
  const mouse = rbx(0.06, 0.03, 0.1, 0.014, std("#e8eaf0", 0.5), 0.3, 0.79, -1.05); room.add(mouse);
  const lamp = new THREE.Group(); lamp.position.set(-0.72, 0.77, -1.35); room.add(lamp); lamp.add(cyl(0.1, 0.12, 0.03, std("#ff5a6a"), 0, 0.015, 0, 14)); lamp.add(cyl(0.015, 0.015, 0.45, std("#ff5a6a"), 0, 0.24, 0, 6));
  const shade = mesh(new THREE.ConeGeometry(0.14, 0.18, 16, 1, true), std("#ff5a6a", 0.6, { side: THREE.DoubleSide }), 0.04, 0.52, 0.04); shade.rotation.z = 0.5; lamp.add(shade); lamp.add(glow("255,210,140", 0.7, 0.06, 0.47, 0.06, 0.8));
  const mug = cyl(0.045, 0.04, 0.1, std("#3ec5ff", 0.5), 0.55, 0.82, -1.3, 12); room.add(mug); for (let i = 0; i < 3; i++) { const p = cyl(0.006, 0.006, 0.18, std(["#ffd23f", "#ff4d6d", "#2fd06a"][i]), 0.55 + (i - 1) * 0.015, 0.9, -1.3, 5); p.rotation.z = (i - 1) * 0.2; room.add(p); }
  const plush = makeFish(["#ffb03a", "#fff0c8", "#ff7a2a", "#ffd23f"], { type: "round", len: 0.26, pat: "stripes" }); plush.position.set(0.62, 0.86, -1.08); plush.rotation.y = -0.7; room.add(plush);
  for (let i = 0; i < 4; i++) room.add(bx(0.05, 0.22, 0.17, std(["#ff4d6d", "#3ec5ff", "#ffd23f", "#2fd06a"][i], 0.7), -0.52 + i * 0.055, 0.88, -1.48));
  // the chair
  const chair = new THREE.Group(); chair.position.set(0, 0, -0.35); room.add(chair); const cm = std("#ff4d6d", 0.6); chair.add(rbx(0.5, 0.08, 0.48, 0.03, cm, 0, 0.47, 0)); chair.add(rbx(0.5, 0.55, 0.06, 0.03, cm, 0, 0.8, 0.24)); chair.add(cyl(0.03, 0.03, 0.4, std("#3a3a44"), 0, 0.24, 0, 6)); chair.add(cyl(0.25, 0.25, 0.03, std("#3a3a44"), 0, 0.03, 0, 10));
  // the bed, a poster, a shelf with a trophy and a little fishing rod
  const bed = new THREE.Group(); bed.position.set(1.7, 0, 0.4); room.add(bed); bed.add(bx(1.2, 0.35, 2.1, std("#8a5a3a"), 0, 0.18, 0)); bed.add(rbx(1.15, 0.2, 2.0, 0.08, std("#3ec5ff", 0.8), 0, 0.45, 0)); bed.add(rbx(0.7, 0.14, 0.4, 0.06, std("#ffffff", 0.8), 0, 0.6, -0.75));
  const pc = canvas(256, 360), pg = pc.getContext("2d"); { const gr = pg.createLinearGradient(0, 0, 0, 360); gr.addColorStop(0, "#29d0d8"); gr.addColorStop(1, "#0e5f9a"); pg.fillStyle = gr; pg.fillRect(0, 0, 256, 360); pg.fillStyle = "#ffd23f"; pg.beginPath(); pg.ellipse(128, 190, 80, 44, 0, 0, TAU); pg.fill(); pg.beginPath(); pg.moveTo(48, 190); pg.lineTo(10, 150); pg.lineTo(10, 230); pg.fill(); pg.fillStyle = "#1a1a2a"; pg.beginPath(); pg.arc(170, 180, 9, 0, TAU); pg.fill(); pg.strokeStyle = "#ffffff"; pg.lineWidth = 8; pg.strokeRect(10, 10, 236, 340); }
  room.add(mesh(new THREE.PlaneGeometry(0.5, 0.7), new THREE.MeshStandardMaterial({ map: ctex(pc), roughness: 0.8 }), -2.34, 1.8, -0.6, false).rotateY(Math.PI / 2));
  room.add(bx(0.3, 0.04, 1.0, std("#e8d8b8"), -2.22, 1.25, -0.5)); room.add(cyl(0.05, 0.07, 0.16, std("#ffd23f", 0.3, { metalness: 0.5 }), -2.2, 1.35, -0.3, 12)); room.add(sph(0.07, std("#ffd23f", 0.3, { metalness: 0.5 }), -2.2, 1.48, -0.3, 12));
  room.add(bx(0.18, 0.24, 0.2, std("#ff8a5a"), -2.2, 1.39, -0.7)); room.add(bx(0.18, 0.2, 0.06, std("#3ec5ff"), -2.2, 1.37, -0.88));
  // draw the window: night sky, rain streaks, an optional lightning flash
  const wg = winC.getContext("2d");
  function drawWindow(t, { storm = false, flash = 0 } = {}) {
    const gr = wg.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, storm ? "#0c1226" : "#1a2a5a"); gr.addColorStop(1, storm ? "#2a3452" : "#3a4a80"); wg.fillStyle = gr; wg.fillRect(0, 0, 512, 384);
    if (!storm) { wg.fillStyle = "#fff8e0"; for (let i = 0; i < 40; i++) wg.fillRect((i * 97) % 512, (i * 53) % 220, 2, 2); wg.beginPath(); wg.arc(380, 90, 30, 0, TAU); wg.fill(); }
    // tree tops and roofs in silhouette
    wg.fillStyle = storm ? "#0a0e1a" : "#14204a"; wg.beginPath(); wg.moveTo(0, 384); for (let x = 0; x <= 512; x += 32) wg.lineTo(x, 300 - Math.abs(Math.sin(x * 0.05)) * 50 - (x > 300 && x < 420 ? 40 : 0)); wg.lineTo(512, 384); wg.fill();
    if (storm) { wg.strokeStyle = "rgba(190,210,240,.55)"; wg.lineWidth = 2; for (let i = 0; i < 90; i++) { const x = ((i * 53 + t * 260) % 560) - 30, y = ((i * 97 + t * 900) % 420) - 30; wg.beginPath(); wg.moveTo(x, y); wg.lineTo(x - 8, y + 30); wg.stroke(); } }
    if (flash > 0) { wg.fillStyle = `rgba(230,240,255,${flash * 0.85})`; wg.fillRect(0, 0, 512, 384); wg.strokeStyle = `rgba(255,255,255,${flash})`; wg.lineWidth = 5; wg.beginPath(); let x = 300, y = 0; wg.moveTo(x, y); while (y < 280) { x += (Math.sin(y * 7) * 30); y += 40; wg.lineTo(x, y); } wg.stroke(); }
    winT.needsUpdate = true; flashL.intensity = flash * 2.5;
  }
  drawWindow(0);
  const set = { scene, camera, exposure: 1.05, bloom: { strength: 0.45, radius: 0.5, threshold: 0.85 }, post: {}, sunDir };
  return { ...set, set, scrM, drawWindow, chair, mon, kb, space, mouse, lampL, screenL, room };
}
