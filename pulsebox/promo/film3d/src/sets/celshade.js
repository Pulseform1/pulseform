// Cel shading for a whole 3D set, so the world matches the drawn people: every lit material becomes a three-tone toon
// material, textures are read at a coarse mip (the grain and plank lines melt into soft colour fields: less detail),
// normal maps go, and every solid mesh gets an ink outline (an inverted hull pushed out a few pixels in screen space,
// along smoothed normals so box corners stay closed). The photo sky is swapped for a painted one with flat clouds.
// The drawn people (userData.folk) and anything already unlit (glows, dust, beams, windows) are left alone.
//   celShade(set, { bias, ink, width, skip })   paintedSky(mood, sun) -> texture
import * as THREE from "three";

let ramp = null, sramp = null;
// the clean look's ramp: a smooth, soft terminator and a deeper (coloured by the fill light) shadow side, instead of hard bands
function smoothRamp() {
  if (sramp) return sramp; const N = 64, d = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { const x = i / (N - 1), k = Math.min(1, Math.max(0, (x - 0.4) / 0.26)), s = k * k * (3 - 2 * k), v = Math.round(255 * (0.46 + 0.5 * s + 0.04 * Math.max(0, (x - 0.75) / 0.25))); d.set([v, v, v, 255], i * 4); }
  sramp = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); sramp.minFilter = sramp.magFilter = THREE.LinearFilter; sramp.generateMipmaps = false; sramp.needsUpdate = true; return sramp;
}
function toonRamp() {   // three bands: shadow, mid, lit
  if (ramp) return ramp;
  const d = new Uint8Array([105, 105, 105, 255, 190, 190, 190, 255, 255, 255, 255, 255]);
  ramp = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true; return ramp;
}

// smoothed normals in an extra attribute, so the outline hull doesn't split open at hard edges
const smoothCache = new WeakMap();
function smoothNormals(geo) {
  if (smoothCache.has(geo)) return; smoothCache.set(geo, true);
  const p = geo.attributes.position, n = geo.attributes.normal; if (!p || !n) return;
  const key = (i) => `${Math.round(p.getX(i) * 1e3)},${Math.round(p.getY(i) * 1e3)},${Math.round(p.getZ(i) * 1e3)}`, acc = new Map();
  for (let i = 0; i < p.count; i++) { const k = key(i); let a = acc.get(k); if (!a) acc.set(k, (a = [0, 0, 0])); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); }
  const o = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; o[i * 3] = a[0] / l; o[i * 3 + 1] = a[1] / l; o[i * 3 + 2] = a[2] / l; }
  geo.setAttribute("onormal", new THREE.BufferAttribute(o, 3));
}

function inkMaterial(color, width) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, fog: true });
  m.userData.inkW = { value: width };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.inkW = m.userData.inkW;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 onormal; uniform float inkW;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vec3 vn2 = normalize(normalMatrix * onormal); vec2 n2 = (projectionMatrix * vec4(vn2, 0.0)).xy; n2 = length(n2) > 1e-5 ? normalize(n2) : vec2(0.0);
        float far = clamp(14.0 / gl_Position.w, 0.35, 1.0);   // thinner lines in the distance, so far things don't turn to scribble
        gl_Position.xy += n2 * vec2(1920.0 / 1080.0, 1.0) * inkW * far * gl_Position.w;`);
  };
  return m;
}

export function celShade(set, { bias = (typeof window !== "undefined" && window.LOOK === "clean") ? 2.5 : 4.0, ink = 0x2a1e18, width = 0.0062, skip = () => false, outlines = true } = {}) {
  const scene = set.scene, done = new Map(), inkM = inkMaterial(ink, width), hulls = [];
  const isFolk = (o) => { for (let q = o; q; q = q.parent) if (q.userData && q.userData.folk) return true; return false; };
  const convert = (m) => {
    if (done.has(m)) return done.get(m);
    if (!(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) { done.set(m, m); return m; }
    const t = new THREE.MeshToonMaterial({ color: m.color.clone(), map: m.map, gradientMap: (typeof window !== "undefined" && window.LOOK === "clean") ? smoothRamp() : toonRamp(), vertexColors: m.vertexColors, transparent: m.transparent, opacity: m.opacity,
      alphaTest: m.alphaTest, alphaMap: m.alphaMap, side: m.side, emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0), emissiveIntensity: m.emissiveIntensity ?? 1, emissiveMap: m.emissiveMap, depthWrite: m.depthWrite, fog: m.fog });
    t.name = m.name; t.userData.flat = m.map && m.color.getHex() !== 0xffffff;
    const orig = m.onBeforeCompile && m.onBeforeCompile.toString() !== THREE.Material.prototype.onBeforeCompile.toString() ? m.onBeforeCompile : null;
    t.onBeforeCompile = (sh, r) => {
      if (orig) orig.call(t, sh, r);
      // read every colour texture at a coarse mip: soft painted fields instead of fine grain
      if (m.alphaTest || m.alphaMap) return;   // cut-outs keep their shape
      // a tinted material: flat colour from the tint, the texture only adds a soft light/dark variation
      if (!orig && t.userData.flat) { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#ifdef USE_MAP
        vec4 st = texture2D(map, vMapUv, ${bias.toFixed(1)}); float lu = dot(st.rgb, vec3(0.299, 0.587, 0.114)); diffuseColor.rgb *= mix(1.0, clamp(lu * 2.4, 0.6, 1.3), 0.45);
        #endif`); return; }
      sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", THREE.ShaderChunk.map_fragment)
        .replace(/texture2D\(\s*(map|dirtT)\s*,\s*([^)]+?)\s*\)/g, `texture2D($1, $2, ${bias.toFixed(1)})`);
    };
    // every converted material shares this closure's source text, so three would hand them all the first compiled
    // program: key each variant (flat tint / original hook / cut-out) apart
    const ok = orig ? orig.toString() : "none";
    t.customProgramCacheKey = () => `cel|${t.userData.flat ? 1 : 0}|${!!(m.alphaTest || m.alphaMap)}|${bias}|${ok.length}|${ok}`;
    // keep live links: code that changes the old material's emissive (a glowing beam) still reaches the new one
    Object.defineProperty(m, "emissiveIntensity", { get: () => t.emissiveIntensity, set: (v) => (t.emissiveIntensity = v), configurable: true });
    m.userData.toon = t; done.set(m, t); return t;
  };
  scene.traverse((o) => {
    if (!o.isMesh || isFolk(o) || o.userData.isInk || skip(o)) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const nm = mats.map(convert); o.material = Array.isArray(o.material) ? nm : nm[0];
    // outlines on solid things (not cards with cut-out alpha, not instanced grass, not huge terrain)
    const solid = nm.every((x) => x.isMeshToonMaterial && !x.alphaTest && !x.transparent && !x.alphaMap);
    if (outlines && solid && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry.attributes.normal && !o.userData.noInk) {
      smoothNormals(o.geometry); const h = new THREE.Mesh(o.geometry, inkM); h.userData.isInk = true; h.castShadow = h.receiveShadow = false; h.raycast = () => {}; hulls.push([o, h]);
    }
  });
  hulls.forEach(([o, h]) => { o.add(h); h.matrixAutoUpdate = true; });
  return { ink: inkM, hulls };
}

// a painted sky: a soft vertical gradient, a glowing sun disc and flat two-tone clouds (equirectangular)
const SKY = {
  gold: { top: "#5b8fd0", mid: "#a8c8e8", hor: "#ffe0b0", sun: "#fff4d0", glow: "rgba(255,220,150,", cloud: ["#ffffff", "#f6d8c0", "#d8b8b8"] },
  sunset: { top: "#4a5aa8", mid: "#c89ab8", hor: "#ffb070", sun: "#fff0c0", glow: "rgba(255,170,90,", cloud: ["#ffe2c8", "#f0a890", "#b87888"] },
  dawn: { top: "#6a7ab8", mid: "#d8b0c0", hor: "#ffd0a0", sun: "#fff8e0", glow: "rgba(255,210,170,", cloud: ["#fff0e8", "#f0c0b8", "#b8a0b8"] },
  night: { top: "#0a1028", mid: "#1a2448", hor: "#3a4870", sun: "#f0f4ff", glow: "rgba(180,200,255,", cloud: ["#4a5a88", "#303c68", "#202848"] },
};
export function paintedSky(mood, { az = 0, el = 0.3 } = {}) {
  const P = SKY[mood] || SKY.gold, Wd = 2048, Hd = 1024, c = document.createElement("canvas"); c.width = Wd; c.height = Hd; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, P.top); gr.addColorStop(0.55, P.mid); gr.addColorStop(1, P.hor); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
  g.fillStyle = P.hor; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  // the sun: where the light comes from (three's equirect: u = atan(z, x) / 2pi + 0.5)
  const su = (Math.atan2(Math.sin(az), Math.cos(az)) / (Math.PI * 2) + 0.5) * Wd, sv = (0.5 - Math.asin(Math.min(0.95, el)) / Math.PI) * Hd;
  for (const dx of [-Wd, 0, Wd]) { const x = su + dx; const gl = g.createRadialGradient(x, sv, 0, x, sv, 260); gl.addColorStop(0, P.glow + "0.9)"); gl.addColorStop(1, P.glow + "0)"); g.fillStyle = gl; g.fillRect(x - 260, sv - 260, 520, 520);
    g.fillStyle = P.sun; g.beginPath(); g.arc(x, sv, mood === "night" ? 22 : 34, 0, Math.PI * 2); g.fill(); }
  // flat clouds: puffs in three tones, lit from the top
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let k = 0; k < 26; k++) { const cx = r() * Wd, cy = Hd * (0.2 + r() * 0.24), w = 120 + r() * 260, h = w * (0.22 + r() * 0.1);
    for (const [col, dy, sc] of [[P.cloud[2], h * 0.18, 1], [P.cloud[1], h * 0.06, 0.96], [P.cloud[0], -h * 0.04, 0.84]]) { g.fillStyle = col;
      for (let i = 0; i < 6; i++) { const px = cx - w / 2 + (i + 0.5) * w / 6, rr = h * (0.55 + Math.sin(i * 1.7 + k) * 0.25) * sc; for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.arc(px + ox, cy + dy - Math.sin((i + 0.5) / 6 * Math.PI) * h * 0.35, rr, 0, Math.PI * 2); g.fill(); } }
      for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.ellipse(cx + ox, cy + dy + h * 0.1, w / 2, h * 0.35 * sc, 0, 0, Math.PI * 2); g.fill(); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
