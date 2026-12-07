// DRY CREEK: a little wooden farm town in a wide valley under a big sky, built for "One Tear". One dusty main street
// of false-front shops with porches (the general store with its DAYS WITHOUT RAIN board, the bakery, the sheriff, the
// Gazette), a town square with a wooden stage and a stone well, a water tower and a white church; a dry riverbed
// with a little bridge west of town, cornfields to the south, and up the hill to the east Walt's farmhouse with its
// windmill and the cemetery under an old tree. Hazy blue mountains all around. Real CC0 Poly Haven skies, textures and
// props for believable light and materials; the people are flat paper cut-outs (paperfolk.js).
// Moods: "sun" (three dry years), "storm" (dark sky, rain, lightning), "flash" (the funeral, grey rain), "green" (a
// year later, everything grown back, light sun-shower rain).
import * as THREE from "three";
import { pbr, model, hdri, canvas, ctex, V, clamp, lerp } from "./kit.js";

const TAU = Math.PI * 2;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function rnd(seed) { let s = seed % 2147483647 || 7; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
// value noise (2D), deterministic
const NP = new Float32Array(512); { const r = rnd(9001); for (let i = 0; i < 512; i++) NP[i] = r(); }
const hsh = (x, y) => NP[((x * 73 + y * 151) & 511 + 512) & 511];
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = NP[(((xi * 73 + yi * 151) % 512) + 512) % 512], b = NP[((((xi + 1) * 73 + yi * 151) % 512) + 512) % 512], c = NP[(((xi * 73 + (yi + 1) * 151) % 512) + 512) % 512], d = NP[((((xi + 1) * 73 + (yi + 1) * 151) % 512) + 512) % 512];
  return lerp(lerp(a, b, u), lerp(c, d, u), v); }
const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += vnoise(x * f, y * f) * a; f *= 2.03; a *= 0.5; } return s; };

// ------------------------------------------------------------------ the land
export const SITES = {
  store: V(-14, 0, -7.5), bakery: V(-2, 0, 7.5), sheriff: V(12, 0, 7.5), gazette: V(26, 0, -7.5), square: V(9, 0, -16), stage: V(9, 0, -24), well: V(3, 0, -13),
  tower: V(-30, 0, -19), church: V(36, 0, -26), bridge: V(-58, 0, 0), farm: V(118, 0, -40), mill: V(131, 0, -30), grave: V(104, 0, -58), corn: V(0, 0, 50),
};
const RIVER_X = (z) => -58 + Math.sin(z * 0.025) * 7 + Math.sin(z * 0.061) * 2.5;
export function heightAt(x, z) {
  // flat town, gently rolling land outside, Walt's hill to the east, the riverbed cut west of town
  const town = smooth(48, 80, Math.max(Math.abs(x - 5) * 0.8, Math.abs(z) * 1.1));
  let h = (fbm(x * 0.012, z * 0.012) - 0.45) * 14 * town + (fbm(x * 0.05 + 7, z * 0.05) - 0.5) * 0.5 * town;
  const dh = Math.hypot(x - 118, z - 45 + 85) ; h += 9.5 * Math.exp(-(dh * dh) / (2 * 30 * 30));
  // the farm yard and graveyard are terraces on the hill
  const rd = Math.abs(x - RIVER_X(z)), bed = 1 - smooth(4, 9, rd); h -= bed * 2.2;
  // fields stay flat
  if (z > 22 && z < 118 && Math.abs(x) < 70) h = lerp(h, 0.05, smooth(22, 30, z) * (1 - smooth(110, 118, z)) * (1 - smooth(62, 70, Math.abs(x))));
  return h;
}
// the road map: main street, the road to the farm, the path to the graves, little side paths (R); fields (G); riverbed (B)
function landMap() {
  const N = 1024, SZ = 420, c = canvas(N, N), g = c.getContext("2d");
  const P = (x, z) => [((x + SZ / 2) / SZ) * N, ((z + SZ / 2) / SZ) * N], px = N / SZ;
  g.fillStyle = "#000"; g.fillRect(0, 0, N, N);
  g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.lineJoin = "round";
  const road = (pts, w, col = "rgb(255,0,0)") => { g.strokeStyle = col; g.lineWidth = w * px; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(...P(x, z)) : g.moveTo(...P(x, z)))); g.stroke(); };
  g.filter = "blur(3px)";
  road([[-120, 0], [-58, 0], [50, 0], [72, 2], [92, -10], [108, -30], [114, -38]], 10);
  road([[9, -6], [9, -30]], 14); road([[-30, -6], [-30, -20]], 4); road([[36, -6], [36, -24]], 5);
  road([[108, -36], [104, -56]], 2.6); road([[0, 6], [0, 24]], 4); road([[-40, 6], [-40, 120]], 4);
  // the fields (rows of soil)
  g.fillStyle = "rgb(0,255,0)"; for (const [x0, z0, x1, z1] of [[-66, 26, -6, 112], [6, 26, 66, 112]]) { const a = P(x0, z0), b = P(x1, z1); g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
  // the riverbed
  g.strokeStyle = "rgb(0,0,255)"; g.lineWidth = 17 * px; g.beginPath(); for (let z = -210; z <= 210; z += 4) { const p = P(RIVER_X(z), z); z === -210 ? g.moveTo(...p) : g.lineTo(...p); } g.stroke();
  g.filter = "none"; g.globalCompositeOperation = "source-over";
  const t = ctex(c, false); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return { tex: t, size: SZ };
}

function terrain(L) {
  const SZ = 900, N = 300, geo = new THREE.PlaneGeometry(SZ, SZ, N, N); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  // denser near the middle: pull vertices toward the town (a cheap LOD)
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const r = Math.hypot(x, z), k = r > 1 ? Math.pow(r / (SZ / 2 * 1.42), 1.7) * (SZ / 2 * 1.42) / r : 1; x *= k; z *= k; x += 30; p.setXYZ(i, x, heightAt(x, z), z); }
  geo.computeVertexNormals();
  const T = (id, rep) => ({ d: new THREE.TextureLoader().load(`./assets/tex/${id}/diff.jpg`), id, rep });
  const ld = (id) => { const t = new THREE.TextureLoader().load(`./assets/tex/${id}/diff.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const ln = (id) => { const t = new THREE.TextureLoader().load(`./assets/tex/${id}/nor_gl.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const U = { tGrass: { value: ld("sparse_grass") }, tWith: { value: ld("withered_grass") }, tGreen: { value: ld("leafy_grass") }, tDirt: { value: ld("dirt") }, tRoad: { value: ld("gravel_road") }, tCrack: { value: ld("mud_cracked_dry_03") }, tSoil: { value: ld("farm_soil") },
    tNorm: { value: ln("dry_ground_01") }, tLand: { value: L.tex }, landSize: { value: L.size }, wet: { value: 0 }, green: { value: 0 }, water: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0, map: U.tGrass.value, normalMap: U.tNorm.value, normalScale: new THREE.Vector2(0.8, 0.8) });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vWP; uniform sampler2D tGrass, tWith, tGreen, tDirt, tRoad, tCrack, tSoil, tLand; uniform float landSize, wet, green, water;
      float hn(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hn(i), hn(i + vec2(1, 0)), f.x), mix(hn(i + vec2(0, 1)), hn(i + vec2(1, 1)), f.x), f.y); }
      vec3 tri(sampler2D t, vec2 p, float s) { return mix(texture2D(t, p / s).rgb, texture2D(t, p / (s * 3.7) + 0.37).rgb, 0.35); }`)
      .replace("#include <map_fragment>", `
      vec2 wp = vWP.xz; vec3 land = texture2D(tLand, wp / landSize + 0.5).rgb;
      float n1 = vn(wp * 0.08), n2 = vn(wp * 0.31 + 4.0), n3 = vn(wp * 0.017 + 9.0);
      vec3 grass = mix(tri(tGrass, wp, 3.0) * vec3(1.6, 1.36, 0.74), tri(tWith, wp, 3.4) * vec3(0.92, 0.84, 0.66), 0.25 + 0.35 * n2);
      vec3 greenG = tri(tGreen, wp, 2.6) * vec3(0.9, 1.05, 0.82);
      vec3 dirt = tri(tDirt, wp, 3.5) * vec3(1.35, 1.18, 1.0);
      vec3 road = tri(tRoad, wp, 4.0) * vec3(1.04, 0.98, 0.9);
      vec3 crack = tri(tCrack, wp, 3.0);
      vec3 soil = tri(tSoil, vec2(wp.x, wp.y), 3.0);
      // dry: patchy withered grass and bare dirt; green: thick grass
      float bare = smoothstep(0.45, 0.7, n1 * 0.7 + n2 * 0.3 + (1.0 - n3) * 0.25 - 0.1);
      vec3 col = mix(grass, dirt, bare * (1.0 - green * 0.85));
      col = mix(col, greenG, green * (1.0 - bare * 0.3));
      col = mix(col, mix(crack, soil * vec3(0.8, 0.75, 0.7), green), land.g);
      col = mix(col, mix(crack * vec3(1.02, 0.96, 0.9), dirt * 0.55, water), smoothstep(0.1, 0.6, land.b));
      float rd = smoothstep(0.15, 0.75, land.r + (n2 - 0.5) * 0.25); col = mix(col, road, rd);
      // wet ground goes dark (and shiny: see roughness)
      col *= 1.0 - wet * 0.42 * (0.6 + 0.4 * rd);
      diffuseColor = vec4(col, 1.0);
      float roadMask = rd;`)
      .replace("#include <color_fragment>", "")
      .replace("#include <roughnessmap_fragment>", `float roughnessFactor = mix(0.97, 0.42 - smoothstep(0.55, 0.75, vn(wp * 0.2)) * 0.3 * roadMask, wet * (0.4 + 0.6 * roadMask));`);
  };
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.name = "terrain";
  return { mesh: m, U };
}

// distant mountains: a ring of ridged peaks, coloured green low and rock grey high; the fog makes them blue and hazy
function mountains() {
  // one big height field around the valley: the hills rise past ~400 m into forested mountains with rocky tops
  const g = new THREE.Group(), SZ = 4200, N = 420, geo = new THREE.PlaneGeometry(SZ, SZ, N, N); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), uv = geo.attributes.uv;
  const H = (x, z) => {   // domain-warped fbm with soft ridges
    const wx = x + (fbm(x * 0.0012, z * 0.0012, 3) - 0.5) * 500, wz = z + (fbm(x * 0.0012 + 9, z * 0.0012 + 4, 3) - 0.5) * 500;
    const ridge = 1 - Math.abs(fbm(wx * 0.0021, wz * 0.0021, 5) * 2 - 1);
    return Math.pow(ridge, 1.6) * 0.75 + fbm(wx * 0.0009 + 2, wz * 0.0009, 4) * 0.6;
  };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + 30, z = p.getZ(i), r = Math.hypot(x - 30, z), a = Math.atan2(z, x - 30);
    const mask = smooth(420, 1300, r), big = 0.75 + 0.35 * Math.sin(a * 2 + 1.3) + 0.15 * Math.sin(a * 5 + 0.7);
    let h = (H(x, z) - 0.33) * 760 * mask * big + smooth(250, 600, r) * 18 * fbm(x * 0.006, z * 0.006, 3);
    h = Math.max(h, -20) + (r < 700 ? (heightAt(x, z) - lerp(6, 0.6, smooth(380, 650, r))) * (1 - smooth(300, 700, r)) : 0);   // sunk under the valley floor (its coarse grid would poke up through the riverbed)
    p.setXYZ(i, x, h, z); uv.setXY(i, x / 45, z / 45);
  }
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = p.getY(i), slope = 1 - n.getY(i), nz = vnoise(x * 0.02, z * 0.02);
    const forest = (1 - smooth(160, 300, h + nz * 80)) * smooth(-5, 25, h) * (1 - smooth(0.45, 0.7, slope));
    const rock = smooth(0.35, 0.6, slope + nz * 0.15) * smooth(30, 120, h) + smooth(320, 420, h + nz * 60);
    let c = [0.52, 0.47, 0.3];   // dry grass
    c = c.map((v, k) => lerp(v, [0.17, 0.25, 0.13][k] * (0.8 + nz * 0.4), forest));
    c = c.map((v, k) => lerp(v, [0.4, 0.4, 0.4][k] * (0.8 + nz * 0.3), clamp(rock)));
    col.set(c, i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const t = new THREE.TextureLoader().load("./assets/tex/rocky_terrain/diff.jpg"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: t, roughness: 1, metalness: 0, color: 0xd0d0d0 });
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "vec4 sampledDiffuseColor = texture2D(map, vMapUv); diffuseColor.rgb *= mix(vec3(1.0), sampledDiffuseColor.rgb * 1.6, 0.45);"); };
  const m = new THREE.Mesh(geo, mat); m.name = "mountains"; m.receiveShadow = true; g.add(m);
  return g;
}

// ------------------------------------------------------------------ buildings
function worldUV(geo, size = 2) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v; if (ay >= ax && ay >= az) { u = x; v = z; } else if (ax >= az) { u = z; v = y; } else { u = x; v = y; }
    uv[i * 2] = u / size; uv[i * 2 + 1] = v / size;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return geo;
}
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const box = (w, h, d, mat, x, y, z, uv = 2) => mesh(worldUV(new THREE.BoxGeometry(w, h, d), uv), mat, x, y, z);
const std = (color, rough = 0.85, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });

// an old painted sign: letters with a worn edge, a little grain
export function signTex(text, { bg = "#efe6cf", fg = "#2a2420", w = 1024, h = 256, px = 140, font = "bold", serif = true, border = null, sub = null } = {}) {
  const c = canvas(w, h), g = c.getContext("2d");
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + (i % 3) * 0.015})`; g.fillRect(0, (i * h) / 9, w, 2); }
  if (border) { g.strokeStyle = border; g.lineWidth = h * 0.05; g.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12); }
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; let s = px; const fam = serif ? "'DejaVu Serif', Georgia, serif" : "Nunito, sans-serif";
  g.font = `${font} ${s}px ${fam}`; while (g.measureText(text).width > w * 0.88 && s > 20) { s -= 4; g.font = `${font} ${s}px ${fam}`; }
  g.fillText(text, w / 2, sub ? h * 0.4 : h / 2 + s * 0.04);
  if (sub) { g.font = `bold ${s * 0.42}px ${fam}`; g.fillText(sub, w / 2, h * 0.76); }
  const r = rnd(text.length * 31 + w); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,250,240" : "40,30,20"},${r() * 0.12})`; g.fillRect(r() * w, r() * h, 2 + r() * 4, 1 + r() * 2); }
  return ctex(c);
}

// a false-front wooden shop (or a plain house): siding, trim, windows with glass, a door, a porch with posts and a
// little roof, a sign. Faces +z (the street side is the front); origin at the middle of the front wall's foot.
function storefront(M, o) {
  const g = new THREE.Group(), w = o.w ?? 9, d = o.d ?? 11, h = o.h ?? 4.6, ff = o.front ?? h + 1.8;   // ff: height of the false front
  const wall = M.siding(o.color ?? 0xffffff, o.tex), trim = std(o.trim ?? 0xefe8d8, 0.7), dark = std(0x2a2420, 0.9);
  // body
  g.add(box(w, h, d, wall, 0, h / 2, -d / 2, 2.2));
  // gable roof over the body
  const roofM = M.roof(o.roofTex ?? "rusty_corrugated_iron", o.roofColor ?? 0xe0c8b8);
  const rh = o.pitch ?? 2.0, slope = Math.hypot(w / 2 + 0.3, rh), ang = Math.atan2(rh, w / 2 + 0.3), ff0 = o.falseFront !== false;
  const rz0 = -d - 0.3, rz1 = ff0 ? -0.08 : 0.35;   // a false front hides the roof's front edge
  for (const s of [-1, 1]) { const r = box(slope + 0.2, 0.12, rz1 - rz0, roofM, s * (w / 4 + 0.08), h + rh / 2, (rz0 + rz1) / 2, 2.5); r.rotation.z = -s * ang; g.add(r); }
  const gab = new THREE.Shape(); gab.moveTo(-w / 2, 0); gab.lineTo(w / 2, 0); gab.lineTo(0, rh); gab.closePath();
  const gg = worldUV(new THREE.ShapeGeometry(gab), 2.2); for (const z of [-d + 0.01, -0.01]) { const m = mesh(gg, wall, 0, h, z); if (z > -1) m.rotation.y = 0; else m.rotation.y = Math.PI; g.add(m); }
  // the false front: a tall flat facade with a stepped top
  if (o.falseFront !== false) {
    const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, ff - 0.6); sh.lineTo(w / 2 - 0.8, ff - 0.6); sh.lineTo(w / 2 - 0.8, ff); sh.lineTo(-w / 2 + 0.8, ff); sh.lineTo(-w / 2 + 0.8, ff - 0.6); sh.lineTo(-w / 2, ff - 0.6); sh.closePath();
    const fg = worldUV(new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: false }), 2.2); const f = mesh(fg, wall, 0, 0, 0.0); g.add(f);
    g.add(box(w - 1.4, 0.18, 0.4, trim, 0, ff + 0.05, 0.12)); g.add(box(1.0, 0.18, 0.4, trim, w / 2 - 0.4, ff - 0.55, 0.12)); g.add(box(1.0, 0.18, 0.4, trim, -w / 2 + 0.4, ff - 0.55, 0.12));
    g.add(box(w + 0.1, 0.16, 0.36, trim, 0, h + 0.2, 0.15));
  }
  for (const s of [-1, 1]) g.add(box(0.2, ff - 0.5, 0.3, trim, s * (w / 2 - 0.08), (ff - 0.5) / 2, 0.16));
  // the sign
  if (o.sign) { const st = signTex(o.sign, o.signStyle || {}); const sw = Math.min(w - 1.6, 7.2), shh = sw / 4; const s = mesh(new THREE.PlaneGeometry(sw, shh), new THREE.MeshStandardMaterial({ map: st, roughness: 0.85 }), 0, h + (ff - h) * 0.42 + 0.25, 0.25, false); g.add(s);
    g.add(box(sw + 0.2, 0.1, 0.12, trim, 0, s.position.y + shh / 2 + 0.04, 0.27)); g.add(box(sw + 0.2, 0.1, 0.12, trim, 0, s.position.y - shh / 2 - 0.04, 0.27)); }
  // windows and the door
  const glass = M.glass;
  const win = (x, y, ww, wh) => {
    g.add(mesh(new THREE.PlaneGeometry(ww, wh), glass, x, y, 0.24, false));
    g.add(mesh(new THREE.PlaneGeometry(ww, wh), dark, x, y, 0.08, false));
    for (const [bx, by, bw, bh] of [[0, wh / 2 + 0.06, ww + 0.3, 0.14], [0, -wh / 2 - 0.08, ww + 0.36, 0.16], [-ww / 2 - 0.06, 0, 0.12, wh + 0.2], [ww / 2 + 0.06, 0, 0.12, wh + 0.2], [0, 0, 0.06, wh], [0, wh * 0.08, ww, 0.06]]) g.add(box(bw, bh, 0.12, trim, x + bx, y + by, 0.3));
  };
  const doorX = o.doorX ?? 0;
  (o.windows ?? [[-w * 0.3, 1.75, 1.9, 1.9], [w * 0.3, 1.75, 1.9, 1.9]]).forEach((q) => win(...q));
  if (o.upper !== false && (o.front ?? 1) > h) for (const x of [-w * 0.22, w * 0.22]) win(x, h + 0.2 - 0.9, 0.9, 1.2);
  const door = box(1.2, 2.3, 0.1, M.door(o.doorColor ?? 0x5a3a26), doorX, 1.15, 0.24); g.add(door);
  g.add(box(1.5, 0.16, 0.16, trim, doorX, 2.38, 0.28)); g.add(box(0.12, 2.4, 0.16, trim, doorX - 0.68, 1.2, 0.28)); g.add(box(0.12, 2.4, 0.16, trim, doorX + 0.68, 1.2, 0.28));
  const knob = mesh(new THREE.SphereGeometry(0.05, 10, 8), std(0xc8a040, 0.35, { metalness: 0.8 }), doorX + 0.42, 1.1, 0.32); g.add(knob);
  // the porch: a plank deck, posts, a sloped roof
  if (o.porch !== false) {
    const pd = o.porchD ?? 2.8, deckH = 0.42, deck = M.deck;
    g.add(box(w + 0.4, deckH, pd, deck, 0, deckH / 2, pd / 2, 2.0));
    g.add(box(w + 0.4, 0.06, pd, deck, 0, deckH + 0.03, pd / 2, 1.6));
    const steps = o.steps ?? [doorX]; for (const sx of steps) for (let k = 0; k < 2; k++) g.add(box(2.0, 0.14, 0.36, deck, sx, deckH - 0.14 - k * 0.14 + 0.07, pd + 0.18 + k * 0.32, 1.6));
    const postM = M.post; const nP = Math.max(2, Math.round(w / 3.2));
    for (let i = 0; i < nP; i++) { const x = -w / 2 + 0.1 + (i * (w - 0.2)) / (nP - 1); g.add(box(0.2, 2.9, 0.2, postM, x, deckH + 1.45, pd - 0.15, 1.5)); }
    const pr = box(w + 0.8, 0.1, pd + 0.4, roofM, 0, deckH + 3.0, pd / 2 - 0.1, 2.5); pr.rotation.x = 0.12; g.add(pr);
    g.add(box(w + 0.6, 0.22, 0.14, trim, 0, deckH + 2.82, pd - 0.08));
    if (o.rail) for (const s of [-1, 1]) { const rx = s * (w / 4 + 1); g.add(box(w / 2 - 2.6, 0.08, 0.08, postM, rx, deckH + 0.95, pd - 0.15)); g.add(box(w / 2 - 2.6, 0.08, 0.08, postM, rx, deckH + 0.5, pd - 0.15)); }
  }
  return g;
}

// the town's materials (shared)
function materials() {
  const tint = (m, c) => { m.color = new THREE.Color(c); return m; };
  const cache = {};
  const M = {
    // raw weathered boards (silver-brown) or boards painted a colour
    siding: (color, tex = "brown_planks_09") => (cache["s" + color + tex] ||= tint(pbr(tex === "paint" ? "white_planks_clean" : tex, [1, 1], { roughness: 0.9, ao: false }), color)),
    roof: (tex, color) => (cache["r" + tex + color] ||= tint(pbr(tex, [1, 1], { roughness: 0.92, ao: false }), color)),
    door: (color) => (cache["d" + color] ||= tint(pbr("brown_planks_09", [1, 1], { roughness: 0.8, ao: false }), color)),
    deck: tint(pbr("brown_planks_09", [1, 1], { roughness: 0.92, ao: false }), 0xd8ccb8),
    post: tint(pbr("brown_planks_09", [1, 1], { roughness: 0.9, ao: false }), 0xc8b8a0),
    glass: new THREE.MeshStandardMaterial({ color: 0x1a2228, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.72, envMapIntensity: 1.4 }),
    stone: pbr("stone_wall", [1, 1], { roughness: 0.95, ao: false }),
    rust: pbr("rusty_corrugated_iron", [1, 1], { roughness: 0.75, ao: false }),
    white: tint(pbr("white_planks_clean", [1, 1], { roughness: 0.85, ao: false }), 0xf2eee4),
  };
  return M;
}

// ------------------------------------------------------------------ landmarks
function waterTower(M) {
  const g = new THREE.Group(), leg = M.post, tank = M.siding(0xa89070, "weathered_planks");
  for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { const l = box(0.35, 10, 0.35, leg, x * 0.9, 5, z * 0.9, 1.5); l.rotation.z = -x * 0.025; l.rotation.x = z * 0.025; g.add(l); }
  for (const y of [3, 6.5]) for (const [w, d, x, z] of [[3.9, 0.15, 0, -1.8], [3.9, 0.15, 0, 1.8], [0.15, 3.9, -1.8, 0], [0.15, 3.9, 1.8, 0]]) g.add(box(w, 0.18, d, leg, x, y, z, 1.5));
  for (const [a, s] of [[0.78, 1], [-0.78, 1]]) for (const zz of [-1.8, 1.8]) { const b = box(5.0, 0.14, 0.14, leg, 0, 4.8, zz, 1.5); b.rotation.z = a; g.add(b); }
  g.add(box(4.8, 0.3, 4.8, M.deck, 0, 10.1, 0, 2));
  const tk = mesh(worldUV(new THREE.CylinderGeometry(2.3, 2.4, 4.2, 28, 1, true), 1.6), tank, 0, 12.3, 0); tk.material = tank; g.add(tk);
  for (const y of [10.8, 12.3, 13.8]) g.add(mesh(new THREE.TorusGeometry(2.38, 0.05, 6, 40), std(0x3a3a3a, 0.6, { metalness: 0.6 }), 0, y, 0).rotateX(Math.PI / 2));
  const cap = mesh(new THREE.ConeGeometry(2.7, 1.8, 28), M.roof("roof_planks", 0x6a5a4a), 0, 15.3, 0); g.add(cap);
  const t = mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshStandardMaterial({ map: signTex("DRY CREEK", { bg: "#a89070", fg: "#2a1e16", w: 1024, h: 256, px: 170 }), roughness: 0.9, transparent: false }), 0, 12.6, 2.36, false); g.add(t);
  return g;
}
function windmill(M) {   // a farm windpump: a lattice tower and a many-bladed wheel that turns
  const g = new THREE.Group(), steel = std(0x8a8e92, 0.55, { metalness: 0.6 }), H = 11;
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = mesh(new THREE.CylinderGeometry(0.06, 0.08, H, 6), steel, x * 0.7, H / 2, z * 0.7); l.rotation.z = -x * 0.06; l.rotation.x = z * 0.06; g.add(l); }
  for (let y = 1; y < H; y += 2) { const s = 1.4 - (y / H) * 0.6; for (const [w, d, x, z] of [[s * 2, 0.05, 0, -s], [s * 2, 0.05, 0, s], [0.05, s * 2, -s, 0], [0.05, s * 2, s, 0]]) g.add(box(w, 0.05, d, steel, x * 0.5, y, z * 0.5)); }
  const head = new THREE.Group(); head.position.set(0, H + 0.3, 0); g.add(head);
  head.add(mesh(new THREE.BoxGeometry(0.4, 0.4, 1.4), steel, 0, 0, 0));
  const tail = mesh(new THREE.BoxGeometry(0.04, 1.2, 1.8), std(0xc8b88a, 0.7), 0, 0.3, -1.8); head.add(tail);
  const wheel = new THREE.Group(); wheel.position.z = 0.8; head.add(wheel);
  const bladeM = std(0xd8d0c0, 0.6, { metalness: 0.3, side: THREE.DoubleSide });
  for (let i = 0; i < 18; i++) { const b = mesh(new THREE.PlaneGeometry(0.34, 1.6), bladeM, 0, 0, 0); b.geometry.translate(0, 1.15, 0); b.rotation.z = (i / 18) * TAU; b.rotation.y = 0.35; const p = new THREE.Group(); p.rotation.z = (i / 18) * TAU; const bb = mesh(new THREE.PlaneGeometry(0.34, 1.6), bladeM); bb.position.y = 1.15; bb.rotation.y = 0.4; p.add(bb); wheel.add(p); }
  wheel.add(mesh(new THREE.TorusGeometry(1.95, 0.03, 6, 48), steel)); wheel.add(mesh(new THREE.TorusGeometry(0.4, 0.03, 6, 24), steel));
  g.userData.wheel = wheel; return g;
}
function church(M) {
  const g = new THREE.Group(), w = M.white, roof = M.roof("red_slate_roof_tiles_01", 0x6a6058);
  g.add(box(8, 6, 13, w, 0, 3, -6.5, 2.2));
  const rh = 3.4, slope = Math.hypot(4.3, rh), ang = Math.atan2(rh, 4.3);
  for (const s of [-1, 1]) { const r = box(slope + 0.3, 0.16, 13.6, roof, s * 2.15, 6 + rh / 2, -6.5, 2.5); r.rotation.z = -s * ang; g.add(r); }
  const gab = new THREE.Shape(); gab.moveTo(-4, 0); gab.lineTo(4, 0); gab.lineTo(0, rh); gab.closePath(); const gg = worldUV(new THREE.ShapeGeometry(gab), 2.2); g.add(mesh(gg, w, 0, 6, 0.01)); const back = mesh(gg, w, 0, 6, -13.01); back.rotation.y = Math.PI; g.add(back);
  // the steeple
  g.add(box(3, 5, 3, w, 0, 9.5 + 0.6, -1.0, 2)); g.add(box(3.3, 0.2, 3.3, std(0xefe8d8, 0.7), 0, 12.7, -1.0));
  const sp = mesh(new THREE.ConeGeometry(2.2, 5.5, 4), roof, 0, 15.5, -1.0); sp.rotation.y = Math.PI / 4; g.add(sp);
  g.add(box(0.12, 1.4, 0.12, std(0xd8c070, 0.4, { metalness: 0.7 }), 0, 18.8, -1.0)); g.add(box(0.8, 0.12, 0.12, std(0xd8c070, 0.4, { metalness: 0.7 }), 0, 19.0, -1.0));
  const bell = mesh(new THREE.PlaneGeometry(1.3, 1.6), std(0x14100c, 1), 0, 11, 0.52, false); g.add(bell);
  g.add(box(1.8, 2.8, 0.14, M.door(0x7a3a26), 0, 1.4, 0.06));
  for (const s of [-1, 1]) for (const z of [-4, -8.5]) { const wnd = mesh(new THREE.PlaneGeometry(1.2, 2.4), M.glass, s * 4.02, 3.3, z, false); wnd.rotation.y = s * Math.PI / 2; g.add(wnd); }
  return g;
}
function stage(M) {   // a wooden stage with bunting, for the town square
  const g = new THREE.Group(), deck = M.deck;
  g.add(box(9, 1.1, 5, M.siding(0xb8a07a, "weathered_planks"), 0, 0.55, 0, 2)); g.add(box(9.3, 0.1, 5.3, deck, 0, 1.15, 0, 1.6));
  for (const sx of [-1, 1]) g.add(box(0.22, 4.2, 0.22, M.post, sx * 4.4, 3.2, -2.3, 1.4));
  g.add(box(9.2, 0.25, 0.25, M.post, 0, 5.2, -2.3, 1.4));
  for (let k = 0; k < 3; k++) g.add(box(2.2, 0.22, 0.5, deck, 3.2, 0.95 - k * 0.32, 2.8 + k * 0.45, 1.6));
  // bunting: little flags hung along a sagging line
  const cols = [0xc8323a, 0xf2ece0, 0x3a5a8a, 0xe8c34a], fl = new THREE.Group();
  for (let i = 0; i < 26; i++) { const k = i / 25, x = -4.4 + k * 8.8, y = 5.0 - Math.sin(k * Math.PI) * 0.8; const f = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V(-0.16, 0, 0), V(0.16, 0, 0), V(0, -0.38, 0)]), new THREE.MeshStandardMaterial({ color: cols[i % 4], side: THREE.DoubleSide, roughness: 0.9 })); f.geometry.computeVertexNormals(); f.position.set(x, y, -2.2); fl.add(f); }
  g.add(fl);
  const back = mesh(new THREE.PlaneGeometry(8.6, 3.2), new THREE.MeshStandardMaterial({ map: signTex("DRY CREEK HARVEST FAIR", { bg: "#3a5a8a", fg: "#f6efe0", w: 1600, h: 600, px: 150, border: "#e8c34a" }), roughness: 0.95 }), 0, 3.0, -2.35, false); g.add(back);
  g.userData.top = 1.2; return g;
}
function well(M) {
  const g = new THREE.Group(); const ring = mesh(worldUV(new THREE.CylinderGeometry(1.1, 1.15, 0.95, 24, 1, true), 0.9), M.stone, 0, 0.47, 0); ring.material.side = THREE.DoubleSide; g.add(ring);
  g.add(mesh(new THREE.TorusGeometry(1.1, 0.12, 8, 30), std(0x8a8478, 0.95), 0, 0.95, 0).rotateX(Math.PI / 2));
  g.add(mesh(new THREE.CircleGeometry(1.0, 24), std(0x0a0806, 1), 0, 0.3, 0).rotateX(-Math.PI / 2));
  for (const s of [-1, 1]) g.add(box(0.16, 2.4, 0.16, M.post, s * 1.0, 1.2, 0, 1.2));
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), M.post, 0, 1.9, 0).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) { const r = box(1.5, 0.08, 1.5, M.roof("roof_planks", 0x7a6a58), s * 0.55, 2.6, 0, 1.5); r.rotation.z = -s * 0.75; g.add(r); }
  const rope = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 4), std(0x8a7050, 1), 0, 1.4, 0); g.add(rope); g.userData.rope = rope;
  const bk = mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.26, 12), std(0x7a6a58, 0.8), 0, 1.0, 0); g.add(bk); g.userData.bucket = bk;
  return g;
}
function bridge(M) {
  const g = new THREE.Group(); g.add(box(13, 0.25, 4.2, M.deck, 0, 0.4, 0, 1.6));
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) g.add(box(0.16, 1.1, 0.16, M.post, -6 + i * 2.4, 0.9, s * 2.0, 1.2)); g.add(box(13, 0.12, 0.12, M.post, 0, 1.4, s * 2.0, 1.2)); }
  for (const x of [-3, 0, 3]) for (const s of [-1, 1]) g.add(box(0.3, 3.2, 0.3, M.post, x, -1.2, s * 1.6, 1.2));
  return g;
}
function farmhouse(M) {   // Walt's: a two-storey white farmhouse with a deep porch and a rocking chair
  const g = new THREE.Group(), w = 10, d = 8, h = 6;
  const wall = M.siding(0xe8e2d4, "white_planks_clean"), trim = std(0xf6f2e8, 0.7), roof = M.roof("red_slate_roof_tiles_01", 0x5a5450);
  g.add(box(w, h, d, wall, 0, h / 2, -d / 2, 2.2));
  const rh = 3.2, slope = Math.hypot(w / 2 + 0.4, rh), ang = Math.atan2(rh, w / 2 + 0.4);
  for (const s of [-1, 1]) { const r = box(0.16, slope + 0.3, d + 0.8, roof, 0, 0, 0, 2.5); r.rotation.z = 0; const pv = new THREE.Group(); pv.position.set(0, h + rh, -d / 2); const rr = box(slope + 0.3, 0.16, d + 0.8, roof, s * (slope / 2), 0, 0, 2.5); pv.rotation.z = -s * ang; pv.add(rr); g.add(pv); }
  const gab = new THREE.Shape(); gab.moveTo(-w / 2, 0); gab.lineTo(w / 2, 0); gab.lineTo(0, rh); gab.closePath(); const gg = worldUV(new THREE.ShapeGeometry(gab), 2.2); g.add(mesh(gg, wall, 0, h, 0.01)); const gb = mesh(gg, wall, 0, h, -d - 0.01); gb.rotation.y = Math.PI; g.add(gb);
  g.add(box(0.9, 2.6, 0.9, M.stone, 3, h + 2, -d / 2 - 1, 1.2));   // chimney
  const glass = M.glass, dark = std(0x221c18, 0.9);
  const win = (x, y) => { g.add(mesh(new THREE.PlaneGeometry(1.1, 1.5), dark, x, y, 0.02, false)); g.add(mesh(new THREE.PlaneGeometry(1.1, 1.5), glass, x, y, 0.06, false));
    for (const [bx, by, bw, bh] of [[0, 0.82, 1.4, 0.14], [0, -0.82, 1.45, 0.16], [-0.62, 0, 0.12, 1.7], [0.62, 0, 0.12, 1.7], [0, 0, 0.05, 1.5], [0, 0, 1.1, 0.05]]) g.add(box(bw, bh, 0.1, trim, x + bx, y + by, 0.1));
    for (const s of [-1, 1]) g.add(box(0.5, 1.6, 0.06, std(0x3a5a4a, 0.8), x + s * 0.95, y, 0.08)); };
  for (const x of [-3, 3]) { win(x, 1.9); win(x, 4.4); } win(0, 4.4);
  g.add(box(1.2, 2.3, 0.1, M.door(0x5a6a4a), 0, 1.15 + 0.5, 0.05));
  // porch
  const pd = 3.2, dh = 0.55; g.add(box(w + 1, dh, pd, M.deck, 0, dh / 2, pd / 2, 2)); g.add(box(w + 1, 0.06, pd, M.deck, 0, dh + 0.03, pd / 2, 1.6));
  for (let k = 0; k < 3; k++) g.add(box(2.2, 0.15, 0.36, M.deck, 0, dh - 0.12 - k * 0.15, pd + 0.18 + k * 0.32, 1.6));
  for (const x of [-w / 2 - 0.3, -3.55, -1.85, 1.85, 3.55, w / 2 + 0.3]) g.add(box(0.2, 2.9, 0.2, trim, x, dh + 1.45, pd - 0.15, 1.5));   // posts flank the steps
  const pr = box(w + 1.4, 0.12, pd + 0.4, roof, 0, dh + 3.05, pd / 2 - 0.1, 2.5); pr.rotation.x = 0.16; g.add(pr);
  for (const s of [-1, 1]) { g.add(box(w / 2 - 1.65, 0.08, 0.08, trim, s * 3.525, dh + 0.95, pd - 0.15)); for (let i = 0; i < 9; i++) g.add(box(0.05, 0.9, 0.05, trim, s * (2.07 + i * 0.385), dh + 0.48, pd - 0.15)); }
  return g;
}
function fence(M, pts, { h = 1.1, gap = 2.4, picket = false, color = 0xb8a68a } = {}) {   // split rail or white picket, along a path
  const g = new THREE.Group(), mat = picket ? M.white : M.post;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = a.distanceTo(b), n = Math.max(1, Math.round(L / gap)), dir = b.clone().sub(a).normalize(), ang = Math.atan2(-dir.z, dir.x);
    for (let k = 0; k <= n; k++) { const p = a.clone().lerp(b, k / n); g.add(box(0.14, h + 0.2, 0.14, mat, p.x, p.y + (h + 0.2) / 2 - 0.1, p.z, 1.2)); }
    for (const y of picket ? [h * 0.3, h * 0.75] : [h * 0.45, h * 0.9]) { const r = box(L, 0.09, 0.07, mat, 0, 0, 0, 1.2); r.position.copy(a.clone().lerp(b, 0.5)); r.position.y += y; r.rotation.y = ang; g.add(r); }
    if (picket) for (let k = 0; k < L / 0.22; k++) { const p = a.clone().lerp(b, (k + 0.5) / (L / 0.22)); const pk = box(0.09, h, 0.03, mat, p.x, p.y + h / 2, p.z, 1); pk.rotation.y = ang; g.add(pk); }
  }
  return g;
}
function headstone(M, text, r) {
  const g = new THREE.Group(), sh = new THREE.Shape(); sh.moveTo(-0.38, 0); sh.lineTo(0.38, 0); sh.lineTo(0.38, 0.75); sh.absarc(0, 0.75, 0.38, 0, Math.PI, false); sh.closePath();
  const geo = worldUV(new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }), 0.8); const m = mesh(geo, M.stone, 0, 0, 0); m.material = M.stoneLight; g.add(m);
  if (text) { const c = canvas(256, 256), gg = c.getContext("2d"); gg.fillStyle = "rgba(40,36,32,0.85)"; gg.textAlign = "center"; gg.font = "bold 44px 'DejaVu Serif', serif"; text.split("\n").forEach((l, i) => gg.fillText(l, 128, 90 + i * 54)); const p = mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshStandardMaterial({ map: ctex(c), transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 0.62, 0.17, false); g.add(p); }
  g.rotation.y = (r() - 0.5) * 0.12; g.rotation.z = (r() - 0.5) * 0.06; return g;
}

// ------------------------------------------------------------------ plants
// a grass tuft card (crossed quads), drawn blades on a canvas; dry gold or green by the instance colour
function grassTex() {   // a tuft of thin blades: darker at the root, light at the tips
  const c = canvas(512, 512), g = c.getContext("2d"), r = rnd(55);
  for (let i = 0; i < 190; i++) { const x = 70 + r() * 372 + (r() - 0.5) * 60, h = 150 + r() * 330 * (1 - Math.abs(x - 256) / 400), lean = (r() - 0.5) * 140, w = 2.2 + r() * 3.6, v = 0.75 + r() * 0.35;
    const gr = g.createLinearGradient(0, 512, 0, 512 - h); gr.addColorStop(0, `rgb(${110 * v | 0},${100 * v | 0},${60 * v | 0})`); gr.addColorStop(0.5, `rgb(${200 * v | 0},${180 * v | 0},${120 * v | 0})`); gr.addColorStop(1, `rgb(${245 * v | 0},${230 * v | 0},${175 * v | 0})`);
    g.strokeStyle = gr; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x + lean * 0.25, 512 - h * 0.55, x + lean, 512 - h); g.stroke(); }
  const t = ctex(c); return t;
}
export function grassField(count, place, { size = 0.9, seed = 1 } = {}) {
  const geo = new THREE.BufferGeometry(), P = [], UVs = [], I = [];
  for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2, cx = Math.cos(a) * size / 2, cz = Math.sin(a) * size / 2, b = P.length / 3;
    P.push(-cx, 0, -cz, cx, 0, cz, cx, size * 0.9, cz, -cx, size * 0.9, -cz); UVs.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(UVs, 2)); geo.setIndex(I); geo.computeVertexNormals();
  const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);   // lit like the ground
  const mat = new THREE.MeshStandardMaterial({ map: grassTex(), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.95, color: 0xffffff });
  const m = new THREE.InstancedMesh(geo, mat, count); const r = rnd(seed), d = new THREE.Object3D(), dry = new THREE.Color(0xf0dca8), grn = new THREE.Color(0x86b45a);
  m.userData.cutDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: 0.35, side: THREE.DoubleSide });
  let n2 = 0; for (let i = 0; i < count * 3 && n2 < count; i++) { const p = place(r); if (!p) continue; d.position.copy(p); d.rotation.y = r() * TAU; const s = 0.6 + r() * 0.9; d.scale.set(s, s * (0.7 + r() * 0.6), s); d.updateMatrix(); m.setMatrixAt(n2, d.matrix); m.setColorAt(n2, dry.clone().offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.12)); n2++; }
  m.count = n2; m.receiveShadow = true; m.castShadow = false; m.userData.noAO = true;
  m.userData.setGreen = (k) => { const r2 = rnd(seed); for (let i = 0; i < n2; i++) { const c = dry.clone().lerp(grn, k).offsetHSL((r2() - 0.5) * 0.03, 0, (r2() - 0.5) * 0.12); m.setColorAt(i, c); } m.instanceColor.needsUpdate = true; };
  return m;
}
// corn: tall stalks with long leaves, dead brown or tall green
function cornTex(green) {
  const c = canvas(256, 512), g = c.getContext("2d"), r = rnd(green ? 7 : 8);
  const stalk = green ? "#6a8a3a" : "#a8885a", leaf = green ? ["#5a8a32", "#77a043", "#4a7a2a"] : ["#b09060", "#c8a874", "#8a6a44"];
  g.strokeStyle = stalk; g.lineWidth = 12; g.beginPath(); g.moveTo(128, 512); g.lineTo(128 + (green ? 0 : 18), green ? 20 : 120); g.stroke();
  for (let i = 0; i < (green ? 12 : 8); i++) { const y = 470 - i * (green ? 36 : 40), s = i % 2 ? 1 : -1, L = 70 + r() * 70; g.strokeStyle = leaf[i % 3]; g.lineWidth = 12 + r() * 6; g.lineCap = "round"; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * L * 0.6, y - 40, 128 + s * L, y + (green ? -10 : 60 + r() * 40)); g.stroke(); }
  if (green) { g.fillStyle = "#e8d070"; g.beginPath(); g.ellipse(146, 230, 12, 34, 0.3, 0, TAU); g.fill(); g.fillStyle = "#c8a050"; g.fillRect(120, 6, 16, 40); }
  return ctex(c);
}
function cornField(x0, z0, x1, z1, { green = false, rows = 1.1, step = 0.6, seed = 3, h = 2.4 } = {}) {
  const geo = new THREE.PlaneGeometry(1.0, 2.0); geo.translate(0, 1.0, 0); const geo2 = geo.clone().rotateY(Math.PI / 2);
  const merged = new THREE.BufferGeometry(); { const a = geo.toNonIndexed(), b = geo2.toNonIndexed(); const pa = [...a.attributes.position.array, ...b.attributes.position.array], ua = [...a.attributes.uv.array, ...b.attributes.uv.array]; merged.setAttribute("position", new THREE.Float32BufferAttribute(pa, 3)); merged.setAttribute("uv", new THREE.Float32BufferAttribute(ua, 2)); merged.computeVertexNormals(); const n = merged.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); }
  const mat = new THREE.MeshStandardMaterial({ map: cornTex(green), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 });
  const pts = []; const r = rnd(seed);
  for (let x = x0; x < x1; x += rows) for (let z = z0; z < z1; z += step) pts.push([x + (r() - 0.5) * 0.2, z + (r() - 0.5) * 0.3]);
  const m = new THREE.InstancedMesh(merged, mat, pts.length); const d = new THREE.Object3D();
  pts.forEach(([x, z], i) => { d.position.set(x, heightAt(x, z), z); d.rotation.y = r() * TAU; const s = (green ? h : h * 0.62) * (0.8 + r() * 0.35) / 2; d.scale.set(s * 1.1, s, s * 1.1); if (!green) d.rotation.z = (r() - 0.5) * 0.4; d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
  m.castShadow = true; m.receiveShadow = true; m.userData.noAO = true;
  m.userData.cutDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: 0.45, side: THREE.DoubleSide });
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: 0.45 });
  return m;
}

// ------------------------------------------------------------------ weather
function rainLayer() {   // streaks around the camera (moved with it), and splashes on the ground
  const N = 9000, pos = new Float32Array(N * 6), r = rnd(77), base = [];
  for (let i = 0; i < N; i++) { const x = (r() - 0.5) * 60, y = r() * 30, z = (r() - 0.5) * 60; base.push([x, y, z, 0.6 + r() * 0.5]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0xc8d4e0, transparent: true, opacity: 0.35, depthWrite: false, fog: true });
  const lines = new THREE.LineSegments(geo, mat); lines.frustumCulled = false; lines.renderOrder = 5;
  return { obj: lines, update(t, cam, amt, wind = 0.15) {
    lines.visible = amt > 0.01; if (!lines.visible) return; mat.opacity = 0.42 * Math.min(1, amt * 1.5);
    const n = Math.floor(N * clamp(amt)), cx = cam.position.x, cz = cam.position.z, gy = heightAt(cx, cz);
    for (let i = 0; i < N; i++) { const o = i * 6; if (i >= n) { pos.fill(0, o, o + 6); continue; }
      const [bx, by, bz, sp] = base[i]; const y = ((by - t * 22 * sp) % 30 + 30) % 30 - 6 + gy, x = ((bx + y * wind - cx) % 60 + 90) % 60 - 30 + cx, z = ((bz - cz) % 60 + 90) % 60 - 30 + cz;
      pos[o] = x; pos[o + 1] = y + heightAt(x, z) * 0.0; pos[o + 2] = z; pos[o + 3] = x - wind * 0.55; pos[o + 4] = y + 0.55 * sp; pos[o + 5] = z; }
    geo.attributes.position.needsUpdate = true; } };
}
function motes() {   // dust in the sunbeams
  const N = 600, pos = new Float32Array(N * 3), r = rnd(31), base = []; for (let i = 0; i < N; i++) base.push([(r() - 0.5) * 30, r() * 6, (r() - 0.5) * 30, r() * 10]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,240,210,0.9)"); gr.addColorStop(1, "rgba(255,240,210,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: ctex(c), size: 0.06, transparent: true, depthWrite: false, opacity: 0.6, blending: THREE.AdditiveBlending })); pts.frustumCulled = false;
  return { obj: pts, update(t, cam, amt) { pts.visible = amt > 0; for (let i = 0; i < N; i++) { const [x, y, z, ph] = base[i]; pos[i * 3] = cam.position.x + ((x + Math.sin(t * 0.3 + ph) * 0.6) % 30); pos[i * 3 + 1] = cam.position.y - 2 + ((y + t * 0.05 + Math.sin(t * 0.5 + ph)) % 6); pos[i * 3 + 2] = cam.position.z + z; } geo.attributes.position.needsUpdate = true; pts.material.opacity = 0.5 * amt; } };
}

// ------------------------------------------------------------------ the whole valley
export async function createValley(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 4000);
  const skies = {
    sun: await hdri(renderer, scene, "kloofendal_48d_partly_cloudy_puresky_4k.hdr"),
    storm: await hdri(renderer, scene, "kloofendal_overcast_puresky_2k.hdr"),
    gold: await hdri(renderer, scene, "qwantani_late_afternoon_puresky_2k.hdr"),
    night: await hdri(renderer, scene, "qwantani_night_puresky_2k.hdr"),
  };
  const M = materials(); M.stoneLight = new THREE.MeshStandardMaterial({ color: 0xbab6ae, roughness: 0.92, normalMap: new THREE.TextureLoader().load("./assets/tex/concrete_wall_008/nor_gl.jpg"), normalScale: new THREE.Vector2(0.4, 0.4) });   // smooth grey headstones
  // light: the sun (shadows follow the action) and a sky fill
  const sun = new THREE.DirectionalLight(0xfff1dc, 3.2); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.left = -35; sc.right = 35; sc.top = 35; sc.bottom = -35; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x8a7a5a, 0.35); scene.add(hemi);
  scene.fog = new THREE.FogExp2(0xa8bcd2, 0.00062);
  const L = landMap(), T = terrain(L); scene.add(T.mesh);
  const mts = mountains(); scene.add(mts);
  // ---- the town
  const town = new THREE.Group(); scene.add(town);
  const put = (o, p, ry = 0) => { o.position.set(p.x, heightAt(p.x, p.z) + (p.y || 0), p.z); o.rotation.y = ry; town.add(o); return o; };
  const north = Math.PI, south = 0;   // buildings on the north side face +z (the street), south side face -z
  const shops = {};
  shops.store = put(storefront(M, { w: 11, d: 12, h: 4.8, front: 7.4, color: 0xf4eee4, sign: "GENERAL STORE", signStyle: { bg: "#2f4a3a", fg: "#efe3c4", border: "#d8b04a" }, rail: true, windows: [[-3.2, 1.75, 2.4, 2.0], [3.2, 1.75, 2.4, 2.0]] }), V(-14, 0, -7.5));
  shops.bakery = put(storefront(M, { w: 9, d: 10, h: 4.6, front: 7.0, color: 0xf0d4c8, tex: "paint", sign: "BAKERY", signStyle: { bg: "#f2e6d0", fg: "#8a3a2a", border: "#8a3a2a" } }), V(-26, 0, -7.5));
  put(storefront(M, { w: 7.5, d: 10, h: 4.2, front: 4.2, falseFront: false, color: 0xe8e0d0, roofTex: "roof_planks", roofColor: 0xa89a90, porch: true, upper: false, windows: [[-2, 1.7, 1.4, 1.6], [2, 1.7, 1.4, 1.6]] }), V(-36.5, 0, -7.5));
  shops.gazette = put(storefront(M, { w: 8.5, d: 10, h: 4.6, front: 6.8, color: 0xa8c0cc, tex: "paint", sign: "THE GAZETTE", signStyle: { bg: "#1e1e22", fg: "#efe6cf" } }), V(26, 0, -7.5));
  put(storefront(M, { w: 7, d: 10, h: 4.2, front: 5.8, color: 0xe8dcc0, tex: "paint", sign: "BANK", signStyle: { bg: "#efe6cf", fg: "#2a3a5a" } }), V(36, 0, -7.5));
  put(storefront(M, { w: 8, d: 10, h: 4.4, front: 6.2, color: 0xc8584a, tex: "paint", roofColor: 0xffffff, sign: "FEED & SEED", signStyle: { bg: "#e8dcc0", fg: "#6a2a20" } }), V(-2, 0, 7.5), Math.PI);
  shops.sheriff = put(storefront(M, { w: 8.5, d: 10, h: 4.6, front: 6.6, color: 0xe6ddd0, sign: "SHERIFF", signStyle: { bg: "#3a2a20", fg: "#e8c34a" }, rail: true }), V(12, 0, 7.5), Math.PI);
  put(storefront(M, { w: 10, d: 12, h: 5.0, front: 7.6, color: 0xb05a40, tex: "paint", roofColor: 0xffffff, sign: "SALOON", signStyle: { bg: "#efe6cf", fg: "#3a1e14" } }), V(-14, 0, 7.5), Math.PI);
  put(storefront(M, { w: 7.5, d: 10, h: 4.2, front: 4.2, falseFront: false, color: 0xf0ead8, roofTex: "roof_planks", roofColor: 0xa89a90, upper: false, windows: [[-2, 1.7, 1.4, 1.6], [2, 1.7, 1.4, 1.6]] }), V(-26, 0, 7.5), Math.PI);
  put(storefront(M, { w: 8, d: 10, h: 4.4, front: 6.2, color: 0xb8ccb0, tex: "paint", sign: "BARBER", signStyle: { bg: "#efe6cf", fg: "#2a4a6a" } }), V(24, 0, 7.5), Math.PI);
  put(storefront(M, { w: 7.5, d: 10, h: 4.2, front: 4.2, falseFront: false, color: 0xe8d8b8, tex: "paint", upper: false, windows: [[-2, 1.7, 1.4, 1.6], [2, 1.7, 1.4, 1.6]] }), V(35, 0, 7.5), Math.PI);
  // the DAYS WITHOUT RAIN board on the store's porch
  const daysC = canvas(1024, 640), daysT = ctex(daysC);
  const drawDays = (n) => { const g = daysC.getContext("2d"); g.fillStyle = "#1e2a22"; g.fillRect(0, 0, 1024, 640); g.strokeStyle = "#c8b48a"; g.lineWidth = 26; g.strokeRect(13, 13, 998, 614);
    g.fillStyle = "#efe6cf"; g.textAlign = "center"; g.font = "bold 92px 'DejaVu Serif', serif"; g.fillText("DAYS WITHOUT", 512, 150); g.fillText("RAIN", 512, 250);
    g.fillStyle = "#f2efe6"; g.font = "bold 250px 'DejaVu Sans Mono', monospace"; g.fillText(String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","), 512, 530); daysT.needsUpdate = true; };
  let daysN = null; const setDays = (n) => { if (n !== daysN) { daysN = n; drawDays(n); } }; setDays(1095);
  const board = new THREE.Group(); board.add(mesh(new THREE.PlaneGeometry(2.4, 1.5), new THREE.MeshStandardMaterial({ map: daysT, roughness: 0.85 }), 0, 0, 0.04, false)); board.add(box(2.6, 1.7, 0.08, M.post, 0, 0, -0.02, 1)); for (const s of [-1, 1]) board.add(box(0.12, 1.5, 0.12, M.post, s * 1.0, -1.4, -0.05, 1));
  put(board, V(-17.6, 2.25, -4.3), 0.0);
  // square: stage, well, benches
  const stg = put(stage(M), SITES.stage); const wl = put(well(M), SITES.well);
  put(waterTower(M), SITES.tower, 0.3); put(church(M), SITES.church, 0.0);
  const brg = put(bridge(M), V(SITES.bridge.x, -0.2, 0)); brg.position.y = 0.05;
  const mill = put(windmill(M), SITES.mill, -0.5);
  const farm = put(farmhouse(M), SITES.farm, -0.25);
  // the graveyard on the hill: a white picket fence, stones, June's under the old tree
  const gy = new THREE.Group(); put(gy, SITES.grave, 0.15);
  const gr = rnd(12); const stones = [];
  for (let i = 0; i < 9; i++) { const x = -5 + (i % 5) * 2.4 + (gr() - 0.5) * 0.4, z = -2 + Math.floor(i / 5) * 3.2; const s = headstone(M, i === 6 ? "JUNE\n1931" : null, gr); s.position.set(x, heightAt(SITES.grave.x + x, SITES.grave.z + z) - heightAt(SITES.grave.x, SITES.grave.z), z); gy.add(s); stones.push(s); }
  gy.add(fence(M, [V(-7, 0, -4.5), V(7, 0, -4.5), V(7, 0, 4.5), V(1.4, 0, 4.5)], { picket: true, h: 0.9 })); gy.add(fence(M, [V(-1.4, 0, 4.5), V(-7, 0, 4.5), V(-7, 0, -4.5)], { picket: true, h: 0.9 }));
  const juneStone = stones[6];
  // fences along the road and the farm
  const roadFence = []; for (let x = 52; x < 100; x += 6) roadFence.push(V(x, heightAt(x, 6), 6 + (x - 52) * -0.1));
  town.add(fence(M, roadFence.map((p) => V(p.x, heightAt(p.x, p.z), p.z))));
  // ---- props (Poly Haven)
  const props = {};
  const P = async (id, p, ry = 0, s = 1, o = {}) => { const m = await model(id, o); m.scale.setScalar(s); return put(m, p, ry); };
  await Promise.all([
    P("wooden_barrels_01", V(-20.5, 0.45, -5.6), 0.4), P("Barrel_01", V(-8.6, 0.45, -5.4), 0), P("wooden_crate_01", V(-9.4, 0.45, -6.2), 0.3), P("wooden_crate_02", V(-19.5, 0.0, -2.7), 0.8),
    P("wooden_bucket_01", V(-10.2, 0.45, -5.6), 0), P("painted_wooden_bench", V(-12.6, 0.45, -6.0), Math.PI), P("wooden_barrels_01", V(14.8, 0.45, 5.4), 1.2), P("Barrel_01", V(-4.6, 0.45, 5.8), 0),
    P("wooden_picnic_table", V(15, 0, -12), 0.3), P("wooden_crate_01", V(4.4, 1.2, -24.5), 0.2),
    P("dead_tree_trunk", V(-44, 0, -16), 1.2, 1.4, { slim: true }), P("dead_tree_trunk_02", V(50, 0, 18), 0.5, 1.3, { slim: true }), P("dead_tree_trunk", V(-64, -1.5, 22), 2.4, 1.5, { slim: true }),
    P("watering_can_metal_01", V(-8.2, 0.45, -6.4), 0.8), P("wooden_ladder", V(-31, 0, -17), 0.3),
  ]);
  props.chair = await P("Rockingchair_01", V(SITES.farm.x - 2.5, 0.58, SITES.farm.z + 2.2 + 0.0), Math.PI - 0.25 + 0.3, 1.0);
  const tree = await model("tree_small_02", { slim: true }); { const t = tree; t.scale.setScalar(1.6); const p = SITES.grave.clone().add(V(-3, 0, -6)); t.position.set(p.x, heightAt(p.x, p.z) - 0.2, p.z); town.add(t); props.graveTree = t; }
  for (const [x, z, s, id] of [[-48, 28, 1.3, "tree_small_02"], [62, -30, 1.4, "tree_small_02"], [-70, -40, 1.6, "fir_tree_01"], [150, -10, 1.5, "fir_tree_01"], [135, -60, 1.3, "tree_small_02"], [-75, 10, 1.2, "tree_small_02"]]) { const t = await model(id, { slim: true }); t.scale.setScalar(s); t.position.set(x, heightAt(x, z) - 0.2, z); t.rotation.y = x; town.add(t); }
  const shrubs = []; for (const id of ["shrub_01", "shrub_02", "shrub_03", "shrub_04"]) shrubs.push(await model(id, { slim: true }));
  { const r = rnd(5); for (let i = 0; i < 70; i++) { const a = r() * TAU, d = 45 + r() * 120, x = Math.cos(a) * d + 20, z = Math.sin(a) * d * 0.8; if (z > 20 && z < 118 && Math.abs(x) < 70) continue; const s = shrubs[i % 4].clone(); s.scale.setScalar(0.7 + r() * 1.2); s.position.set(x, heightAt(x, z) - 0.1, z); s.rotation.y = r() * TAU; s.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color = new THREE.Color(0xc8b88a); } }); town.add(s); } }
  // electricity poles along main street
  { const pole = await model("modular_electricity_poles", { slim: true }); const bb = new THREE.Box3().setFromObject(pole); props.poleSize = bb.getSize(new THREE.Vector3()); }
  // grass everywhere that isn't road or field, denser near town
  const L2 = L.tex.image.getContext("2d").getImageData(0, 0, 1024, 1024).data;
  const landAt = (x, z) => { const i = Math.floor(((z + 210) / 420) * 1024), j = Math.floor(((x + 210) / 420) * 1024); if (i < 0 || j < 0 || i >= 1024 || j >= 1024) return [0, 0, 0]; const o = (i * 1024 + j) * 4; return [L2[o] / 255, L2[o + 1] / 255, L2[o + 2] / 255]; };
  const CLEAR = [[118, -38, 14], [104, -58, 9], [-12.5, -22, 7], [3, -13, 4], [9, -20, 7], [33.5, -16.5, 6]];   // yards kept clear of tall grass
  const free = (x, z) => { if (CLEAR.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r)) return false; const l = landAt(x, z); if (l[0] > 0.12 || l[1] > 0.3 || l[2] > 0.3) return false; if (Math.abs(z) < 22 && Math.abs(x) < 46) return Math.abs(z) > 19 || (Math.abs(z) > 13 && Math.abs(z) < 20 && false); return true; };
  const grass = grassField(26000, (r) => { const a = r() * TAU, d = Math.pow(r(), 0.7) * 170, x = Math.cos(a) * d + 10, z = Math.sin(a) * d; if (!free(x, z)) return null; if (r() < smooth(60, 170, d) * 0.6) return null; return V(x, heightAt(x, z) - 0.05, z); }, { size: 0.9, seed: 3 });
  town.add(grass);
  const grassTown = grassField(5000, (r) => { const x = -50 + r() * 100, z = (r() > 0.5 ? 1 : -1) * (5.2 + r() * 1.2); if (Math.abs(x) < 50 && landAt(x, z)[0] > 0.6) return null; return V(x, -0.03, z); }, { size: 0.55, seed: 9 });
  // fields: dead corn now, tall green corn later
  const cornDead = [cornField(-64, 28, -8, 110, { seed: 3 }), cornField(8, 28, 64, 110, { seed: 4 })];
  const cornGreen = [cornField(-64, 28, -8, 110, { green: true, seed: 5, h: 2.6 }), cornField(8, 28, 64, 110, { green: true, seed: 6, h: 2.6 })];
  cornDead.forEach((m) => town.add(m)); cornGreen.forEach((m) => { m.visible = false; town.add(m); });
  // the river (water that comes back)
  const riverGeo = new THREE.PlaneGeometry(20, 420, 8, 200); riverGeo.rotateX(-Math.PI / 2); { const p = riverGeo.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i) * 0.5; p.setXYZ(i, RIVER_X(z) + x * 0.6, -1.9, z); } }
  const river = mesh(riverGeo, new THREE.MeshStandardMaterial({ color: 0x3a4a48, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.85 }), 0, 0, 0, false); river.visible = false; scene.add(river);
  // weather
  const rain = rainLayer(); scene.add(rain.obj); const dust = motes(); scene.add(dust.obj);
  // lightning flash light
  const flash = new THREE.DirectionalLight(0xdfe8ff, 0); flash.position.set(-50, 120, -80); scene.add(flash);

  // ---- moods
  let mood = null;
  const sunDir = new THREE.Vector3();
  const skyRot = { sun: -0.45, storm: -0.45, gold: -0.6 };   // the sun in the south-east: the shop fronts on the north side are lit
  function setSky(which, rotY, { bg = 1, env = 1 } = {}) {
    const s = skies[which]; s.apply(scene, env, bg, 0); scene.backgroundRotation.set(0, rotY, 0); scene.environmentRotation.set(0, rotY, 0);
  }
  function setMood(m, o = {}) {
    mood = m; const rot = o.rot ?? skyRot[m === "flash" ? "storm" : m === "green" ? "sun" : m] ?? -0.45;
    // the sun's direction in the sky picture (u, elevation), turned with the sky
    const [u, el] = m === "gold" ? [0.6, 19.2] : [0.595, 47.9];
    const az = (u - 0.5) * TAU, d = new THREE.Vector3(Math.cos(az) * Math.cos(el * Math.PI / 180), Math.sin(el * Math.PI / 180), Math.sin(az) * Math.cos(el * Math.PI / 180));
    d.applyEuler(new THREE.Euler(0, rot, 0)); sunDir.copy(d);
    if (m === "sun" || m === "green") {
      setSky("sun", rot, { env: 0.75, bg: 1 }); sun.intensity = o.sunI ?? 3.4; sun.color.set(0xfff0d8); hemi.intensity = 0.3; scene.fog.color.set(0xa8bcd2); scene.fog.density = o.fog ?? 0.00062;
    } else if (m === "gold") {
      setSky("gold", rot, { env: 0.7, bg: 1 }); sun.intensity = 3.0; sun.color.set(0xffd2a0); hemi.intensity = 0.25; scene.fog.color.set(0xd8c8b4); scene.fog.density = 0.0012;
    } else if (m === "storm" || m === "flash") {
      setSky("storm", rot, { env: o.env ?? 0.42, bg: o.bg ?? 0.32 }); sun.intensity = o.sunI ?? 0.25; sun.color.set(0xc8d0dc); hemi.intensity = 0.55; hemi.color.set(0x9aa8b8); scene.fog.color.set(0x56606a); scene.fog.density = o.fog ?? 0.0032;
    }
    if (m === "night") {   // moonlight: a cool, dim key from high in the south-east, a deep blue fill
      setSky("night", rot, { env: o.env ?? 0.35, bg: o.bg ?? 0.55 }); sun.intensity = o.sunI ?? 0.55; sun.color.set(0x9ab0e0); hemi.intensity = 0.14; hemi.color.set(0x5a6a9a); hemi.groundColor.set(0x1a1a24); scene.fog.color.set(0x0c1424); scene.fog.density = o.fog ?? 0.0022;
    } else hemi.groundColor.set(0x8a7a5a);
    if (m !== "storm" && m !== "flash" && m !== "night") hemi.color.set(0xcfe0ff);
    T.U.wet.value = o.wet ?? (m === "storm" || m === "flash" ? 1 : m === "green" ? 0.25 : 0);
    T.U.green.value = o.green ?? (m === "green" ? 1 : 0);
    T.U.water.value = o.water ?? (m === "green" ? 1 : 0);
    const gk = T.U.green.value; if (grass.userData._g !== gk) { grass.userData.setGreen(gk); grassTown.userData.setGreen(gk); grass.userData._g = gk; }
    cornDead.forEach((c) => (c.visible = gk < 0.5)); cornGreen.forEach((c) => (c.visible = gk >= 0.5));
    river.visible = (o.water ?? T.U.water.value) > 0.01; river.position.y = lerp(-0.6, 0.2, clamp(o.water ?? T.U.water.value));
    shrubs.length;
  }
  // where the sun's shadows are sharp: around the action
  function focus(x, z, rad = 35) {
    const c = V(x, heightAt(x, z), z); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(sunDir, 180);
    sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix();
  }
  setMood("sun"); focus(0, 0);
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.25, radius: 0.4, threshold: 0.9 }, post: {} };
  return { ...set, set, daysBoard: board, sun, hemi, flash, setMood, focus, sunDir, heightAt, rain, dust, drawDays: setDays, shops, props, mill, farm, stage: stg, well: wl, juneStone, river, terrain: T, M, sites: SITES, town, grass,
    get mood() { return mood; }, signTex, mesh, box, std };
}
