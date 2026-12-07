// TIMBERKEEP: the world of "The Crooked Plank". A king's timber castle on a green plain under golden-hour skies:
// a square ring of wooden wall panels (each one a square frame of posts and boards that can rack over and fold flat),
// four corner towers with red slate roofs, a gatehouse hung with red-and-gold banners, a great hall inside. East of it a
// round hill, and on top the builder's little fort made of nothing but triangles. Catapults on the far field, real
// Poly Haven boulders, dust bursts, trees, rolling hills and blue mountains all around.
// A second scene is the inside of the great hall: stone walls and pillars, tall arched windows pouring in light, a
// rose window, red velvet curtains, a red-and-gold throne on a dais, a long blue carpet, candelabras, triangle trusses
// holding up the roof (the joke is in the ceiling the whole time).
// The people are flat drawn cut-outs (paperfolk.js) standing in this 3D world, as in the references.
import * as THREE from "three";
import { pbr, model, hdri, canvas, ctex, V, clamp, lerp, glowTex, beam, rng } from "./kit.js";
import { grassField } from "./valley.js";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const NP = new Float32Array(512); { const r = rng(777); for (let i = 0; i < 512; i++) NP[i] = r(); }
const hsh = (x, y) => NP[((x * 73 + y * 151) & 511 + 512) & 511];
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hsh(xi, yi), hsh(xi + 1, yi), u), lerp(hsh(xi, yi + 1), hsh(xi + 1, yi + 1), u), v); }
const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += vnoise(x * f, y * f) * a; f *= 2.03; a *= 0.5; } return s; };
const std = (color, rough = 0.8, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
function boxUV(geo, size = 1.5) {   // world-sized UVs on a box so wood grain is the same scale everywhere
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const [a, b] = ax > 0.5 ? [p.getZ(i), p.getY(i)] : ay > 0.5 ? [p.getX(i), p.getZ(i)] : [p.getX(i), p.getY(i)]; uv.setXY(i, a / size, b / size); }
  return geo;
}
const bx = (w, h, d, mat, x = 0, y = 0, z = 0, uv = 1.5) => mesh(boxUV(new THREE.BoxGeometry(w, h, d), uv), mat, x, y, z);

// ------------------------------------------------------------------ the land
export const HILL = V(48, 0, -44), GATE = V(0, 0, 15), EXPL = V(-46, 0, 34), FIELD = V(10, 0, 92);
export function heightAt(x, z) {
  const r = Math.hypot(x, z * 0.9);
  let h = (fbm(x * 0.012 + 4, z * 0.012, 4) - 0.45) * 3.2 * smooth(26, 60, r);
  const dh = Math.hypot(x - HILL.x, z - HILL.z);
  h += 9 * (1 - smooth(7, 30, dh)) + 1.5 * (1 - smooth(20, 44, dh));
  h += smooth(140, 520, r) * 70 * fbm(x * 0.0035 + 3, z * 0.0035, 4);
  return h;
}
function groundTex() {   // a soft colour map: meadow greens, a dirt road to the gate, a path up the hill
  const N = 1024, c = canvas(N, N), g = c.getContext("2d"), img = g.createImageData(N, N), S = 260, mc = canvas(N, N), mk = mc.getContext("2d").createImageData(N, N);
  const road = (x, z) => { const d1 = Math.abs(x - Math.sin(z * 0.03) * 2.5) * (z > 14 ? 1 : 99); const t = clamp(((x - 6) * 32 + (z + 16) * 22) / (42 * 42 + 28 * 28)), px = 6 + t * 42 - 4 * Math.sin(t * 3), pz = -16 - t * 28 + 3 * Math.sin(t * 4); const d2 = Math.hypot(x - px, z - pz); return Math.min(d1, d2 * 1.15, Math.abs(z - 92) < 18 && Math.abs(x - 10) < 40 ? 99 : 99); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / N - 0.5) * S, z = (j / N - 0.5) * S, n = fbm(x * 0.05, z * 0.05, 4), n2 = vnoise(x * 0.4, z * 0.4);
    let c0 = [0.36 + n * 0.12, 0.5 + n * 0.14, 0.2 + n * 0.06];   // meadow
    const yard = Math.max(Math.abs(x), Math.abs(z)) < 14.5 ? 1 : 0, rd = road(x, z), dirt = Math.max(yard * 0.85, 1 - smooth(1.2, 2.6, rd + n2 * 0.6));
    const flowers = n2 > 0.86 && !dirt ? 1 : 0;
    c0 = c0.map((v, k) => lerp(v, [0.55, 0.45, 0.32][k] * (0.85 + n * 0.3), dirt));
    if (flowers) c0 = [0.9, 0.82, 0.45];
    const o = (j * N + i) * 4; img.data[o] = c0[0] * 255; img.data[o + 1] = c0[1] * 255; img.data[o + 2] = c0[2] * 255; img.data[o + 3] = 255; mk.data[o] = mk.data[o + 1] = mk.data[o + 2] = dirt * 255; mk.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0); mc.getContext("2d").putImageData(mk, 0, 0); const t = ctex(c); t.userData = { S, data: mk.data, N, mask: ctex(mc, false) }; return t;
}
function terrain(colT) {
  const S = colT.userData.S, near = new THREE.PlaneGeometry(S, S, 260, 260); near.rotateX(-Math.PI / 2);
  const p = near.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
  near.computeVertexNormals();
  const grass = pbr("leafy_grass", [S / 3.5, S / 3.5], { roughness: 1, ao: false }), dirtT = pbr("forest_ground_04", [S / 4, S / 4], { ao: false });
  const mat = new THREE.MeshStandardMaterial({ map: grass.map, normalMap: grass.normalMap, roughness: 1, normalScale: new THREE.Vector2(0.6, 0.6) });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.colT = { value: colT }; sh.uniforms.dirtM = { value: colT.userData.mask }; sh.uniforms.dirtT = { value: dirtT.map };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vW; uniform sampler2D colT, dirtT, dirtM;`)
      .replace("#include <map_fragment>", `vec2 cu = vW / ${S.toFixed(1)} + 0.5; vec4 cc = texture2D(colT, cu); vec3 gr = texture2D(map, vMapUv).rgb; vec3 dt = texture2D(dirtT, vW / 4.0).rgb;
        diffuseColor.rgb = mix(gr * 1.5 * cc.rgb / vec3(0.42, 0.56, 0.23), dt * 1.25, texture2D(dirtM, cu).r);`);
  };
  const m = mesh(near, mat, 0, 0, 0, false); m.receiveShadow = true;
  // far land: rolling hills, then forested blue mountains with rocky tops
  const SZ = 5200, N = 360, far = new THREE.PlaneGeometry(SZ, SZ, N, N); far.rotateX(-Math.PI / 2);
  const fp = far.attributes.position, col = new Float32Array(fp.count * 3);
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i), z = fp.getZ(i), r = Math.hypot(x, z);
    const wx = x + (fbm(x * 0.0011, z * 0.0011, 3) - 0.5) * 600, wz = z + (fbm(x * 0.0011 + 9, z * 0.0011 + 4, 3) - 0.5) * 600;
    const ridge = 1 - Math.abs(fbm(wx * 0.0019, wz * 0.0019, 5) * 2 - 1);
    let h = heightAt(x, z) - (r < S * 0.45 ? 1.2 : 0) + smooth(500, 1500, r) * (Math.pow(ridge, 1.7) * 900 + fbm(wx * 0.0008, wz * 0.0008, 4) * 300);
    fp.setY(i, h);
  }
  far.computeVertexNormals(); const fn = far.attributes.normal;
  for (let i = 0; i < fp.count; i++) { const h = fp.getY(i), slope = 1 - fn.getY(i), nz = vnoise(fp.getX(i) * 0.01, fp.getZ(i) * 0.01);
    let c0 = [0.34, 0.47, 0.2]; c0 = c0.map((v, k) => lerp(v, [0.14, 0.24, 0.13][k], smooth(40, 160, h + nz * 60)));
    c0 = c0.map((v, k) => lerp(v, [0.42, 0.4, 0.4][k], clamp(smooth(0.3, 0.55, slope) * smooth(120, 300, h) + smooth(560, 760, h + nz * 120))));
    c0 = c0.map((v) => lerp(v, 0.95, smooth(820, 950, h + nz * 120))); col.set(c0, i * 3); }
  far.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const rt = new THREE.TextureLoader().load("./assets/tex/rocky_terrain/diff.jpg"); rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(SZ / 40, SZ / 40); rt.colorSpace = THREE.SRGBColorSpace;
  const fm = new THREE.MeshStandardMaterial({ vertexColors: true, map: rt, roughness: 1 });
  fm.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "vec4 sampledDiffuseColor = texture2D(map, vMapUv); diffuseColor.rgb *= mix(vec3(1.0), sampledDiffuseColor.rgb * 1.7, 0.4);"); };
  const fmM = mesh(far, fm, 0, 0, 0, false); fmM.receiveShadow = true;
  return { near: m, far: fmM };
}

// ------------------------------------------------------------------ cloth and paint
function bannerTex({ bg = "#b8202e", trim = "#e8c35a", crest = "crown", w = 512, h = 1024 } = {}) {
  const c = canvas(w, h), g = c.getContext("2d");
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const gr = g.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, `rgba(0,0,0,${i % 2 ? 0.18 : 0})`); g.fillStyle = gr; g.fillRect(0, 0, w, h);   // folds
  g.strokeStyle = trim; g.lineWidth = 22; g.strokeRect(26, 26, w - 52, h - 160);
  g.fillStyle = trim; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * w / 8 - 30, h - 110); g.lineTo(i * w / 8, h - 30); g.lineTo(i * w / 8 + 30, h - 110); g.fill(); }
  g.save(); g.translate(w / 2, h * 0.42); g.fillStyle = trim; g.strokeStyle = "#5a3a10"; g.lineWidth = 8;
  if (crest === "crown") { g.beginPath(); g.moveTo(-120, 60); g.lineTo(-140, -80); g.lineTo(-70, -10); g.lineTo(0, -120); g.lineTo(70, -10); g.lineTo(140, -80); g.lineTo(120, 60); g.closePath(); g.fill(); g.stroke(); g.fillRect(-130, 70, 260, 40); g.strokeRect(-130, 70, 260, 40);
    for (const x of [-140, 0, 140]) { g.beginPath(); g.arc(x, x ? -88 : -128, 18, 0, TAU); g.fill(); g.stroke(); } }
  else if (crest === "tri") { g.beginPath(); g.moveTo(0, -130); g.lineTo(130, 100); g.lineTo(-130, 100); g.closePath(); g.lineWidth = 30; g.strokeStyle = trim; g.stroke(); g.lineWidth = 14; g.beginPath(); g.moveTo(0, -130); g.lineTo(0, 100); g.moveTo(-65, -15); g.lineTo(65, 100); g.stroke(); }
  g.restore(); return ctex(c);
}
function makeBanner(tex, w, h, { sway = 0.15 } = {}) {   // a hanging cloth with soft vertical folds
  const geo = new THREE.PlaneGeometry(w, h, 12, 6); geo.translate(0, -h / 2, 0); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * TAU * 2) * 0.04 * w);
  geo.computeVertexNormals();
  const m = mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide }), 0, 0, 0); m.userData.sway = sway; return m;
}

// ------------------------------------------------------------------ timber
function woods() {
  const beam = pbr("medieval_wood", [1, 1], { roughness: 0.85, ao: false }); beam.color = new THREE.Color(0xd8b894);
  const board = pbr("brown_planks_09", [1, 1], { roughness: 0.9, ao: false }); board.color = new THREE.Color(0xe8c8a0);
  const dark = pbr("dark_wooden_planks", [1, 1], { roughness: 0.85, ao: false });
  const iron = std(0x3a3a40, 0.5, { metalness: 0.7 }), brass = std(0xd8a84a, 0.28, { metalness: 1 });
  const slate = pbr("red_slate_roof_tiles_01", [1, 1], { roughness: 0.8, ao: false }); slate.color = new THREE.Color(0xe0a090);
  const fresh = beam.clone(); fresh.color = new THREE.Color(0xf6d8a8);   // the builder's new planks: paler, fresher wood
  return { beam, board, dark, iron, brass, slate, fresh };
}
// one square wall panel: its left-bottom corner at the origin, along +x, the outside facing +z. rack(a) leans the
// whole square over to the right by angle a (posts and boards pivot at their feet; the top beam rides along), so it
// turns into a diamond and at ~1.45 lies folded flat. brace(k) shows the builder's diagonal plank.
function wallPanel(M, w = 3, h = 4.2, { merlons = true } = {}) {
  const g = new THREE.Group(), piv = [], n = 6, bw = w / n;
  g.add(bx(w + 0.3, 0.3, 0.42, M.beam, w / 2, 0.15, 0));   // the sill
  const pivot = (x, child) => { const p = new THREE.Group(); p.position.set(x, 0.3, 0); p.add(child); g.add(p); piv.push(p); return p; };
  pivot(0, bx(0.32, h - 0.3, 0.38, M.beam, 0, (h - 0.3) / 2, 0)); pivot(w, bx(0.32, h - 0.3, 0.38, M.beam, 0, (h - 0.3) / 2, 0));
  for (let i = 0; i < n; i++) { const b = bx(bw - 0.03, h - 0.62, 0.12, M.board, 0, (h - 0.62) / 2 + 0.02, -0.05, 1.2); b.rotation.y = (i % 2 ? 0.01 : -0.01); pivot(bw * (i + 0.5), b); }
  const top = new THREE.Group(); g.add(top);
  top.add(bx(w + 0.36, 0.34, 0.46, M.beam, w / 2, 0, 0));
  if (merlons) for (let i = 0; i < 3; i++) top.add(bx(0.62, 0.62, 0.4, M.beam, w * (i + 0.5) / 3, 0.48, 0));
  const brace = bx(Math.hypot(w - 0.2, h - 0.75), 0.22, 0.1, M.fresh, w / 2, h / 2, 0.26); brace.rotation.z = Math.atan2(h - 0.75, w - 0.2); g.add(brace); brace.visible = false;
  const nails = []; for (const [x, y] of [[0.15, 0.55], [w - 0.15, h - 0.45], [w / 2, h / 2]]) { const nl = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 8), M.iron, x, y, 0.32); nl.rotation.x = Math.PI / 2; g.add(nl); nl.visible = false; nails.push(nl); }
  const H = h - 0.3;
  g.userData = {
    rack(a) { piv.forEach((p) => (p.rotation.z = -a)); top.position.set(Math.sin(a) * H, 0.3 + Math.cos(a) * H, 0); top.rotation.z = 0; },
    brace(k, nailsOn = k >= 1) { brace.visible = k > 0; brace.scale.set(1, 1, 1); brace.position.z = 0.26 + (1 - k) * 0.6; nails.forEach((n) => (n.visible = nailsOn)); },
    w, h,
  };
  g.userData.rack(0); return g;
}
// a truss panel for the builder's fort: posts, top and bottom chords and zig-zag diagonals (all triangles) over boards
function trussPanel(M, w = 3, h = 2.6, n = 3) {
  const g = new THREE.Group(), mat = M.fresh;
  g.add(bx(w, h - 0.2, 0.1, M.board, w / 2, h / 2, -0.12, 1.2));
  g.add(bx(w + 0.24, 0.24, 0.3, mat, w / 2, 0.12, 0)); g.add(bx(w + 0.24, 0.24, 0.3, mat, w / 2, h - 0.12, 0));
  for (let i = 0; i <= n; i++) g.add(bx(0.22, h, 0.3, mat, (i * w) / n, h / 2, 0.02));
  for (let i = 0; i < n; i++) { const x0 = (i * w) / n, x1 = ((i + 1) * w) / n, up = i % 2 === 0; const d = bx(Math.hypot(x1 - x0, h - 0.3), 0.18, 0.16, mat, (x0 + x1) / 2, h / 2, 0.1); d.rotation.z = (up ? 1 : -1) * Math.atan2(h - 0.3, x1 - x0); g.add(d); }
  for (let i = 0; i <= n; i++) for (const y of [0.2, h - 0.2]) { const b = mesh(new THREE.SphereGeometry(0.05, 10, 8), M.iron, (i * w) / n, y, 0.2); g.add(b); }
  for (let i = 0; i < 4; i++) g.add(bx(0.5, 0.42, 0.3, mat, w * (i + 0.5) / 4, h + 0.21, 0));
  return g;
}
function tower(M, s = 4.6, h = 9.5, bannerT = null) {
  const g = new THREE.Group();
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(bx(0.46, h, 0.46, M.beam, (x * s) / 2, h / 2, (z * s) / 2));
  for (let k = 0; k < 4; k++) { const f = new THREE.Group(); f.rotation.y = (k * Math.PI) / 2; g.add(f);
    for (let i = 0; i < 8; i++) f.add(bx(s / 8 - 0.03, h - 0.4, 0.12, M.board, -s / 2 + (i + 0.5) * (s / 8), (h - 0.4) / 2 + 0.2, s / 2 - 0.08, 1.2));
    f.add(bx(s + 0.4, 0.34, 0.4, M.beam, 0, h * 0.5, s / 2)); f.add(bx(s + 0.6, 0.4, 0.5, M.beam, 0, h, s / 2 + 0.05));
    for (let i = 0; i < 4; i++) f.add(bx(0.7, 0.7, 0.4, M.beam, -s / 2 + (i + 0.5) * (s / 4), h + 0.55, s / 2 + 0.05));
    const win = bx(0.5, 0.9, 0.08, std(0x161210, 0.9), 0, h * 0.72, s / 2 - 0.02); f.add(win); }
  const roof = mesh(new THREE.ConeGeometry(s * 0.82, s * 0.95, 4, 1), M.slate, 0, h + 0.9 + s * 0.475, 0); roof.rotation.y = Math.PI / 4; g.add(roof);
  const pole = mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), M.iron, 0, h + 0.9 + s * 0.95 + 1.0, 0); g.add(pole);
  const flag = makeBanner(bannerT, 1.4, 0.7); flag.rotation.z = Math.PI / 2; flag.position.set(0.02, h + 0.9 + s * 0.95 + 1.9, 0); flag.geometry.translate(0, 0, 0); g.add(flag); g.userData.flag = flag;
  return g;
}
function catapult(M) {
  const g = new THREE.Group(), wheels = [];
  for (const s of [-1, 1]) { g.add(bx(0.24, 0.24, 3.6, M.beam, s * 0.8, 0.62, 0)); g.add(bx(0.22, 2.2, 0.22, M.beam, s * 0.8, 1.7, 0.2)); const a = bx(0.18, 2.3, 0.18, M.beam, s * 0.8, 1.6, -0.45); a.rotation.x = 0.45; g.add(a); const b = bx(0.18, 2.3, 0.18, M.beam, s * 0.8, 1.6, 0.85); b.rotation.x = -0.45; g.add(b); }
  for (const z of [-1.5, 1.5]) g.add(bx(1.84, 0.22, 0.24, M.beam, 0, 0.62, z));
  for (const [x, z] of [[-0.95, -1.2], [0.95, -1.2], [-0.95, 1.2], [0.95, 1.2]]) { const w = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.16, 20), M.dark, x, 0.5, z); w.rotation.z = Math.PI / 2; g.add(w); wheels.push(w); }
  g.add(bx(1.84, 0.24, 0.24, M.beam, 0, 1.5, -0.95));   // the stop bar the arm hits
  const axle = mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.9, 10), M.iron, 0, 2.7, 0.2); axle.rotation.z = Math.PI / 2; g.add(axle);
  const arm = new THREE.Group(); arm.position.set(0, 2.7, 0.2); g.add(arm);
  const beamA = bx(0.22, 0.22, 4.6, M.beam, 0, 0, -1.4); arm.add(beamA);
  const cup = mesh(new THREE.CylinderGeometry(0.45, 0.3, 0.3, 14, 1, true), M.dark, 0, 0.12, -3.55); cup.material = M.dark.clone(); cup.material.side = THREE.DoubleSide; arm.add(cup);
  const weight = bx(0.9, 0.8, 0.8, M.dark, 0, -0.5, 0.95); arm.add(weight);
  g.userData = { arm, wheels, cupWorld: () => cup.getWorldPosition(new THREE.Vector3()) };
  return g;
}
function dustTex() { const c = canvas(128, 128), g = c.getContext("2d"), r = rng(31); for (let i = 0; i < 26; i++) { const x = 64 + (r() - 0.5) * 50, y = 64 + (r() - 0.5) * 50, rr = 14 + r() * 26, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } return ctex(c); }

// the sun's direction in an HDR sky: its brightest pixel
function sunOf(h) {
  const img = h.image, w = img.width, hh = img.height, d = img.data, half = d instanceof Uint16Array; let best = -1, bi = 0;
  for (let y = 0; y < hh / 2; y += 2) for (let x = 0; x < w; x += 2) { const o = (y * w + x) * 4, r = half ? THREE.DataUtils.fromHalfFloat(d[o]) : d[o], g = half ? THREE.DataUtils.fromHalfFloat(d[o + 1]) : d[o + 1]; const l = r + g; if (l > best) { best = l; bi = y * w + x; } }
  const u = ((bi % w) + 0.5) / w, v = (Math.floor(bi / w) + 0.5) / hh, az = (u - 0.5) * TAU, el = (0.5 - v) * Math.PI;
  return { az, el };
}

// ------------------------------------------------------------------ the outdoor world
// ------------------------------------------------------------------ stylized trees: a tapered bark trunk under lumpy,
// noise-shaped crowns (broadleaf) or stacked jagged tiers (fir), vertex-coloured so the sun side reads warm and the
// underside deep green. Merged into one geometry per kind and shared by every copy.
function lumpy(geo0, seed, amt, sx = 1, sy = 1, sz = 1) {
  geo0.deleteAttribute("uv"); geo0.deleteAttribute("normal"); const geo = mergeVertices(geo0);   // welded, so the crown shades smooth
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize();
    const d = 1 + (fbm(n.x * 2.2 + seed, n.y * 2.2 + n.z * 1.7 + seed * 0.7, 3) - 0.5) * amt;
    v.multiplyScalar(d); v.set(v.x * sx, v.y * sy, v.z * sz); p.setXYZ(i, v.x, v.y, v.z); }
  return geo;
}
function projUV(geo) { const p = geo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + p.getZ(i) * 0.6) * 0.35; uv[i * 2 + 1] = p.getY(i) * 0.35; } geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); }
function tint(geo, f) { const p = geo.attributes.position, n = geo.attributes.normal, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); c[i * 3] = k[0]; c[i * 3 + 1] = k[1]; c[i * 3 + 2] = k[2]; }
  geo.setAttribute("color", new THREE.BufferAttribute(c, 3)); return geo; }
function stylizedTrees() {
  const bark = pbr("pine_bark", [1, 3], { ao: false }); bark.color = new THREE.Color(0x8a6a50);
  const leafT = pbr("forest_leaves_02", [3, 3], { ao: false });
  const leafM = new THREE.MeshStandardMaterial({ vertexColors: true, map: leafT.map, normalMap: leafT.normalMap, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.9 });
  leafM.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "vec4 lt = texture2D(map, vMapUv); diffuseColor.rgb *= mix(vec3(1.0), lt.rgb * 2.4, 0.45);"); };
  const green = (base, hi) => (x, y, z, nx, ny, nz) => { const up = clamp(ny * 0.5 + 0.5), r = vnoise(x * 2 + 9, z * 2 + y) * 0.25; return base.map((b, k) => lerp(b, hi[k], clamp(up * 0.9 + r))); };
  const broad = (seed, h, R) => {
    const trunk = new THREE.CylinderGeometry(0.16 * R, 0.32 * R, h * 0.7, 9, 4); trunk.translate(0, h * 0.35, 0);
    const limbs = []; for (let i = 0; i < 3; i++) { const l = new THREE.CylinderGeometry(0.06 * R, 0.12 * R, h * 0.3, 6); l.translate(0, h * 0.15, 0); l.rotateZ((i - 1) * 0.6); l.rotateY(i * 2.1 + seed); l.translate(0, h * 0.5, 0); limbs.push(l); }
    const r = rng(seed * 17 + 3), crowns = [];
    for (let i = 0; i < 6; i++) { const a = r() * Math.PI * 2, d = i ? (0.35 + r() * 0.4) * R : 0, s = (i ? 0.75 + r() * 0.35 : 1.15) * R * 1.3;
      const g = lumpy(new THREE.IcosahedronGeometry(s, 3), seed + i * 3.1, 0.55, 1, 0.8, 1); g.translate(Math.cos(a) * d, h * 0.78 + (r() - 0.3) * R * 0.7, Math.sin(a) * d); crowns.push(g); }
    const cm0 = mergeGeometries(crowns); cm0.computeVertexNormals(); projUV(cm0); const cg = tint(cm0, green([0.05, 0.12, 0.035], [0.26, 0.42, 0.12]));
    const t = new THREE.Group(); const tm = new THREE.Mesh(mergeGeometries([trunk, ...limbs]), bark); tm.castShadow = tm.receiveShadow = true; t.add(tm);
    const cm = new THREE.Mesh(cg, leafM); cm.castShadow = true; cm.receiveShadow = true; t.add(cm); return t;
  };
  const firT = (seed, h) => {
    const trunk = new THREE.CylinderGeometry(0.08, 0.26, h * 0.9, 8); trunk.translate(0, h * 0.45, 0);
    const tiers = [], n = 6; for (let i = 0; i < n; i++) { const k = i / (n - 1), rad = lerp(2.0, 0.55, k) * h / 9, th = lerp(2.6, 1.6, k) * h / 9;
      const c = new THREE.ConeGeometry(rad, th, 14, 3); const p = c.attributes.position;
      for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), a = Math.atan2(z, x), jag = 1 + 0.22 * Math.sin(a * 7 + i * 1.7 + seed) * (0.5 - y / th) + (vnoise(a * 3 + i, seed) - 0.5) * 0.25;
        p.setXYZ(j, x * jag, y - (y < -th * 0.3 ? Math.sin(a * 5 + i) * 0.08 * th : 0), z * jag); }
      c.computeVertexNormals(); c.translate(0, h * 0.22 + k * h * 0.66 + th / 2, 0); tiers.push(c); }
    const cg = tint(mergeGeometries(tiers), green([0.03, 0.09, 0.05], [0.13, 0.26, 0.11]));
    const t = new THREE.Group(); const tm = new THREE.Mesh(trunk, bark); tm.castShadow = true; t.add(tm); const cm = new THREE.Mesh(cg, leafM); cm.castShadow = true; cm.receiveShadow = true; t.add(cm); return t;
  };
  return { oak: [broad(1, 7, 1.5), broad(2, 6, 1.3), broad(3, 8, 1.7)], fir: [firT(1, 9), firT(2, 11), firT(3, 8)] };
}
// Poly Haven ships leaf cutouts as a separate alpha map (the glTF's JPEG leaves have none): cut the leaves out with it
function leafy(root, id, key) {
  const a = new THREE.TextureLoader().load(`./assets/ph/${id}/textures/${id}_${key}_alpha.jpg`); a.flipY = false;
  root.traverse((o) => { if (!o.isMesh || !o.material.name.includes(key)) return; const m = o.material; m.alphaMap = a; m.alphaTest = 0.45; m.transparent = false; m.depthWrite = true; m.side = THREE.DoubleSide; m.needsUpdate = true; o.castShadow = true; });
  return root;
}
export async function createKeep(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 9000);
  const skies = {
    gold: await hdri(renderer, scene, "qwantani_sunset_puresky_2k.hdr"),
    sunset: await hdri(renderer, scene, "qwantani_sunset_puresky_2k.hdr"),
    dawn: await hdri(renderer, scene, "qwantani_sunrise_puresky_2k.hdr"),
    night: await hdri(renderer, scene, "qwantani_moonrise_puresky_2k.hdr"),
  };
  for (const k in skies) skies[k].sun = sunOf(skies[k].hdr);
  const M = woods();
  const sun = new THREE.DirectionalLight(0xffe2b8, 3.2); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 600; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x5a6a3a, 0.35); scene.add(hemi);
  scene.fog = new THREE.FogExp2(0xc8b8a8, 0.0011);
  const colT = groundTex(), land = terrain(colT); scene.add(land.near, land.far);
  const world = new THREE.Group(); scene.add(world);
  const at = (x, z, dy = 0) => V(x, heightAt(x, z) + dy, z);

  // ---- the king's castle: a square ring of wall panels, 30 m a side, towers at the corners, a gatehouse in front
  const red = bannerTex(), redFlag = bannerTex({ w: 512, h: 256 }), green = bannerTex({ bg: "#2f6a3a", trim: "#f0e0a0", crest: "tri" });
  const castle = new THREE.Group(); world.add(castle);
  const panels = { front: [], back: [], left: [], right: [] }, all = [];
  const side = (name, ry, origin, skip = []) => { for (let i = 0; i < 10; i++) { if (skip.includes(i)) continue; const p = wallPanel(M); const o = new THREE.Group(); o.position.copy(origin); o.rotation.y = ry; castle.add(o); p.position.x = i * 3; o.add(p); p.userData.i = i; p.userData.side = name; panels[name].push(p); all.push(p); } };
  side("front", 0, V(-15, 0, 15), [4, 5]); side("right", Math.PI / 2, V(15, 0, 15)); side("back", Math.PI, V(15, 0, -15)); side("left", -Math.PI / 2, V(-15, 0, -15));
  const towers = []; for (const [x, z] of [[-15, 15], [15, 15], [15, -15], [-15, -15]]) { const t = tower(M, 4.6, 9.5, redFlag); t.position.set(x, 0, z); castle.add(t); towers.push(t); }
  // the gatehouse: two short towers and a gate with heavy doors, a big banner over the arch
  const gate = new THREE.Group(); gate.position.set(0, 0, 15); castle.add(gate);
  for (const s of [-1, 1]) { const t = tower(M, 3.0, 7.2, redFlag); t.position.set(s * 3.1, 0, 0.4); gate.add(t); towers.push(t); }
  gate.add(bx(3.4, 0.6, 0.7, M.beam, 0, 5.2, 0.6)); for (let i = 0; i < 4; i++) gate.add(bx(0.62, 0.62, 0.5, M.beam, -1.2 + i * 0.8, 5.8, 0.6));
  const doors = []; for (const s of [-1, 1]) { const d = new THREE.Group(); d.position.set(s * 1.6, 0, 0.5); const leaf = bx(1.6, 4.6, 0.22, M.dark, -s * 0.8, 2.3, 0, 1.2); d.add(leaf); for (const y of [0.9, 2.3, 3.7]) d.add(bx(1.5, 0.14, 0.05, M.iron, -s * 0.8, y, 0.13)); gate.add(d); doors.push(d); }
  const gateBanner = makeBanner(red, 2.2, 3.8); gateBanner.position.set(0, 7.4, 1.25); gate.add(gateBanner);
  for (const s of [-1, 1]) { const b = makeBanner(red, 1.5, 3.2); b.position.set(s * 3.1, 6.6, 2.0); gate.add(b); }
  // the great hall inside the yard: a stone base, timber walls, a long red roof
  const hall = new THREE.Group(); hall.position.set(0, 0, -6); castle.add(hall);
  { const stone = pbr("castle_brick_07", [1, 1], { roughness: 0.9, ao: false }); hall.add(bx(14, 2.2, 12, stone, 0, 1.1, 0, 2.5)); hall.add(bx(13.6, 4.4, 11.6, M.board, 0, 4.4, 0, 1.6));
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) hall.add(bx(0.36, 4.4, 0.36, M.beam, -6.6 + i * 3.3, 4.4, s * 5.85));
    const shape = new THREE.Shape([new THREE.Vector2(-7.6, 0), new THREE.Vector2(7.6, 0), new THREE.Vector2(0, 5.2)]); const rg = new THREE.ExtrudeGeometry(shape, { depth: 13, bevelEnabled: false }); rg.translate(0, 0, -6.5);
    const roofM = M.slate.clone(); roofM.map = M.slate.map.clone(); roofM.map.repeat.set(0.25, 0.25); roofM.map.needsUpdate = true; const rf = mesh(rg, roofM, 0, 6.6, 0); rf.rotation.y = Math.PI / 2; hall.add(rf);
    for (const s of [-1, 1]) { const wi = bx(1.0, 1.8, 0.1, std(0xffd58a, 0.6, { emissive: 0xffa040, emissiveIntensity: 0 }), s * 3, 4.6, 5.86); hall.add(wi); } }
  // yard dressing: barrels, crates, a hay cart look-alike, a well of a water trough
  const props = {};
  const place = async (id, p, ry = 0, s = 1, o = {}) => { const m = await model(id, o); m.scale.setScalar(s); m.position.copy(p); m.rotation.y = ry; world.add(m); return m; };
  await Promise.all([place("wooden_barrels_01", V(-11, 0, 11), 0.4), place("wine_barrel_01", V(11.5, 0, 12), 0), place("wooden_crate_01", V(10.6, 0, 11), 0.3), place("wine_barrel_01", V(-12, 0, -11), 1),
    place("wooden_crate_01", V(5.5, 0, 17.5), 0.2), place("wine_barrel_01", V(-5, 0, 17.6), 0.6)]);

  // ---- the hill and the builder's triangle fort
  const fort = new THREE.Group(); const FT = at(HILL.x, HILL.z); fort.position.copy(FT); world.add(fort);
  const fortPanels = []; for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU, p = trussPanel(M, 3.0, 2.6, 3); const o = new THREE.Group(); o.rotation.y = -a + Math.PI / 2; o.position.set(Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6); p.position.set(-1.5, 0, 0); if (k === 1) p.visible = false; o.add(p); fort.add(o); fortPanels.push(p); }
  // the lookout: an A-frame tower of triangles, a little platform, the builder's green flag
  const look = new THREE.Group(); fort.add(look);
  { const legs = [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]], top = 6.2;
    for (const [x, z] of legs) { const l = bx(0.24, Math.hypot(top, Math.hypot(x, z) * 0.6), 0.24, M.fresh); l.position.set(x * 0.7, top / 2, z * 0.7); l.lookAt(V(x * 0.4, top, z * 0.4).add(V(0, 0, 0))); l.rotateX(Math.PI / 2); look.add(l); }
    for (const y of [1.6, 3.4, 5.0]) { const r = 1.3 * (1 - (y / top) * 0.6); for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + Math.PI / 4, b = ((k + 1) / 4) * TAU + Math.PI / 4; const p0 = V(Math.cos(a) * r * 1.414 * 0.7, y, Math.sin(a) * r * 1.414 * 0.7), p1 = V(Math.cos(b) * r * 1.414 * 0.7, y, Math.sin(b) * r * 1.414 * 0.7);
      const e = bx(p0.distanceTo(p1), 0.18, 0.18, M.fresh); e.position.copy(p0).add(p1).multiplyScalar(0.5); e.lookAt(p1); e.rotateY(Math.PI / 2); look.add(e);
      const q0 = V(p0.x, y, p0.z), q1 = V(p1.x * (1 - 0.18 * 0.6), y + 1.6, p1.z * (1 - 0.18 * 0.6)); if (y < 5) { const d = bx(q0.distanceTo(q1), 0.14, 0.14, M.fresh); d.position.copy(q0).add(q1).multiplyScalar(0.5); d.lookAt(q1); d.rotateY(Math.PI / 2); look.add(d); } } }
    look.add(bx(2.0, 0.16, 2.0, M.board, 0, top, 0, 1.2));
    const pole = mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), M.iron, 0, top + 1.3, 0); look.add(pole);
    const fl = makeBanner(green, 1.4, 0.8); fl.rotation.z = Math.PI / 2; fl.position.set(0.02, top + 2.4, 0); look.add(fl); look.userData.flag = fl; }
  // an A-frame hut in the middle: the "little fort" the king squeezes into
  const hut = new THREE.Group(); hut.position.set(0, 0, 0.3); fort.add(hut);
  { const sh = new THREE.Shape([new THREE.Vector2(-1.3, 0), new THREE.Vector2(1.3, 0), new THREE.Vector2(0, 2.4)]), hole = new THREE.Path([new THREE.Vector2(-0.45, 0), new THREE.Vector2(0.45, 0), new THREE.Vector2(0.45, 1.05), new THREE.Vector2(0, 1.4), new THREE.Vector2(-0.45, 1.05)]); sh.holes.push(hole);
    for (const z of [1.2, -1.2]) { const f = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }), M.board, 0, 0, z); hut.add(f); }
    for (const s of [-1, 1]) { const r = bx(0.12, 2.8, 2.6, M.fresh, s * 0.66, 1.2, 0, 1.2); r.rotation.z = s * Math.atan2(1.3, 2.4); hut.add(r); }
    for (const z of [1.3, -1.3]) for (const s of [-1, 1]) { const e = bx(0.16, 2.75, 0.16, M.fresh, s * 0.66, 1.2, z); e.rotation.z = s * Math.atan2(1.3, 2.4); hut.add(e); }
    hut.add(bx(2.7, 0.16, 0.16, M.fresh, 0, 0.08, 1.3)); hut.add(bx(2.7, 0.16, 0.16, M.fresh, 0, 0.08, -1.3)); }
  props.fortChair = await place("wine_barrel_01", FT.clone().add(V(-1.9, 0, 4.5)), 0.3, 1); props.fortChair.updateMatrixWorld(true); props.chairTop = new THREE.Box3().setFromObject(props.fortChair).max.y;

  // ---- the catapults on the far field, and the enemy camp
  const cats = []; for (let i = 0; i < 5; i++) { const c = catapult(M), x = FIELD.x - 26 + i * 13, z = FIELD.z + (i % 2) * 6; c.position.copy(at(x, z)); c.rotation.y = Math.atan2(-x, -z) + Math.PI; world.add(c); cats.push(c); }
  // ---- boulders (Poly Haven), dust, a bigger cloud for the folding walls
  const bm = await model("boulder_01"); { const bb = new THREE.Box3().setFromObject(bm), sz = bb.getSize(V(0, 0, 0)); bm.scale.setScalar(1.3 / Math.max(sz.x, sz.y, sz.z)); }
  const boulders = Array.from({ length: 8 }, () => { const b = bm.clone(); const g = new THREE.Group(); g.add(b); g.visible = false; world.add(g); return g; });
  const dT = dustTex(), puffs = Array.from({ length: 120 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dT, color: 0xd8c0a0, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return s; });
  let pi = 0;
  const fx = {
    reset() { pi = 0; puffs.forEach((p) => (p.visible = false)); boulders.forEach((b) => (b.visible = false)); },
    // a burst of dust at p, age seconds after the hit (deterministic: the same frame always looks the same)
    burst(p, age, { n = 14, size = 2.4, spread = 2.6, rise = 1.6, life = 2.4, color = 0xd8c0a0, seed = 1 } = {}) {
      if (age < 0 || age > life) return; const r = rng(seed * 97 + 13);
      for (let i = 0; i < n && pi < puffs.length; i++) { const a = r() * TAU, sp = (0.4 + r() * 0.8) * spread, k = 1 - Math.exp(-age * 2.2), s = puffs[pi++];
        s.visible = true; s.material.color.set(color); s.position.set(p.x + Math.cos(a) * sp * k, p.y + 0.3 + (r() * rise) * k + age * 0.25, p.z + Math.sin(a) * sp * k);
        const sz = size * (0.5 + r() * 0.7) * (0.5 + k * 0.9); s.scale.set(sz, sz, 1); s.material.rotation = r() * TAU + age * 0.3; s.material.opacity = 0.85 * (1 - age / life) * Math.min(1, age * 8); } },
    boulder(i, p, spin = 0) { const b = boulders[i]; b.visible = true; b.position.copy(p); b.rotation.set(spin, spin * 0.7, spin * 0.3); return b; },
  };
  // ---- trees and bushes around the plain and the hill
  const trees = []; const ST = stylizedTrees();
  { const r = rng(4); const spots = [[-34, -30, 0], [-40, 6, 1], [-30, 40, 0], [30, 36, 1], [36, 6, 0], [70, -20, 1], [64, -70, 0], [24, -66, 1], [-60, -50, 2], [-70, 20, 2], [80, 30, 2], [-20, -70, 2], [96, -48, 2], [-56, 60, 2], [58, 64, 0], [-90, -10, 2], [-26, 22, 0], [-64, 40, 1], [-30, 62, 2], [-58, 18, 0], [22, -36, 0], [66, -52, 1], [30, -80, 2], [80, -36, 2]];
    for (const [x, z, k] of spots) { const t = (k === 2 ? ST.fir : ST.oak)[Math.floor(r() * 3)].clone(); t.scale.setScalar(0.85 + r() * 0.4); t.position.copy(at(x, z, -0.2)); t.rotation.y = r() * TAU; world.add(t); trees.push(t); }
    // forest belts on the far rolling land
    for (let i = 0; i < 260; i++) { const a = r() * TAU, d = 115 + r() * 220, x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > 60 && Math.abs(x - FIELD.x) < 60) continue; const t = (r() < 0.6 ? ST.fir : ST.oak)[Math.floor(r() * 3)].clone(); t.scale.setScalar(1.0 + r() * 0.8); t.position.copy(at(x, z, -0.3)); t.rotation.y = r() * TAU; t.traverse((o) => (o.castShadow = false)); world.add(t); } }
  const shrubs = []; for (const id of ["shrub_01", "shrub_02", "shrub_03"]) shrubs.push(await model(id, { slim: true }).catch(() => model(id)));
  { const r = rng(8); for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 22 + r() * 70, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 4 && z > 14) continue; const s = shrubs[i % 3].clone(); s.scale.setScalar(0.8 + r() * 0.9); s.position.copy(at(x, z, -0.1)); s.rotation.y = r() * TAU; world.add(s); } }
  // grass tufts everywhere except the yard and the roads
  const dat = colT.userData; const dirtAt = (x, z) => { const i = Math.floor((x / dat.S + 0.5) * dat.N), j = Math.floor((z / dat.S + 0.5) * dat.N); if (i < 0 || j < 0 || i >= dat.N || j >= dat.N) return 1; return dat.data[(j * dat.N + i) * 4] / 255; };
  const grass = grassField(20000, (r) => { const x = (r() - 0.5) * 240, z = (r() - 0.5) * 240; if (dirtAt(x, z) > 0.2) return null; if (Math.abs(x) < 16 && Math.abs(z) < 16) return null; if (Math.hypot(x - HILL.x, z - HILL.z) < 5.4) return null; return at(x, z, -0.05); }, { size: 0.7, seed: 7 });
  grass.userData.setGreen(1); world.add(grass);
  // the explainer: two big polished frames on the meadow, a square one and a triangle one, brass bolts at the corners
  const hero = new THREE.Group(); hero.position.copy(at(EXPL.x, EXPL.z)); world.add(hero);
  const polish = M.beam.clone(); polish.roughness = 0.45; polish.color = new THREE.Color(0xf0c890);
  const sq = new THREE.Group(); sq.position.set(-2.1, 0, 0); hero.add(sq);
  const sqP = []; { const w = 2.6, h = 2.6, mk = (x) => { const p = new THREE.Group(); p.position.set(x, 0.2, 0); p.add(bx(0.2, h, 0.2, polish, 0, h / 2, 0)); sq.add(p); sqP.push(p); return p; }; mk(-w / 2); mk(w / 2);
    sq.add(bx(w + 0.4, 0.2, 0.3, polish, 0, 0.1, 0)); const top = new THREE.Group(); sq.add(top); top.add(bx(w + 0.2, 0.2, 0.2, polish, 0, 0, 0)); sq.userData.top = top;
    const bolts = []; for (let i = 0; i < 4; i++) { const b = mesh(new THREE.SphereGeometry(0.075, 14, 10), M.brass); sq.add(b); bolts.push(b); }
    sq.userData.rack = (a) => { sqP.forEach((p) => (p.rotation.z = -a)); top.position.set(Math.sin(a) * h, 0.2 + Math.cos(a) * h, 0); bolts[0].position.set(-w / 2, 0.2, 0.12); bolts[1].position.set(w / 2, 0.2, 0.12); bolts[2].position.set(-w / 2 + Math.sin(a) * h, 0.2 + Math.cos(a) * h, 0.12); bolts[3].position.set(w / 2 + Math.sin(a) * h, 0.2 + Math.cos(a) * h, 0.12); };
    sq.userData.rack(0); }
  const tri = new THREE.Group(); tri.position.set(2.1, 0, 0); hero.add(tri);
  { const w = 2.8, h = 2.6, A = V(-w / 2, 0.2, 0), B = V(w / 2, 0.2, 0), C = V(0, 0.2 + h, 0); const glow = polish.clone(); glow.emissive = new THREE.Color(0xff2a10); glow.emissiveIntensity = 0;
    const edge = (p, q, mat) => { const e = bx(p.distanceTo(q) + 0.12, 0.2, 0.2, mat); e.position.copy(p).add(q).multiplyScalar(0.5); e.rotation.z = Math.atan2(q.y - p.y, q.x - p.x); tri.add(e); return e; };
    edge(A, B, polish); edge(A, C, polish);
    // the right side is two halves, so it can snap in the middle
    const mid = C.clone().add(B).multiplyScalar(0.5), hb = new THREE.Group(), hc = new THREE.Group(); tri.add(hb, hc);
    const L = B.distanceTo(C) / 2, ang = Math.atan2(C.y - B.y, C.x - B.x);
    hb.position.copy(B); const e1 = bx(L + 0.06, 0.2, 0.2, glow); e1.position.set(Math.cos(ang) * L / 2, Math.sin(ang) * L / 2, 0); e1.rotation.z = ang; hb.add(e1);
    hc.position.copy(C); const e2 = bx(L + 0.06, 0.2, 0.2, glow); e2.position.set(-Math.cos(ang) * L / 2, -Math.sin(ang) * L / 2, 0); e2.rotation.z = ang; hc.add(e2);
    for (const p of [A, B, C]) tri.add(mesh(new THREE.SphereGeometry(0.075, 14, 10), M.brass, p.x, p.y, 0.12));
    tri.userData = { glow, snap(k) { hb.rotation.z = -k * 0.9; hc.rotation.z = k * 0.5; hc.position.set(C.x, C.y - k * 0.4, 0); }, mid, w, h }; tri.userData.snap(0); }
  hero.userData = { sq, tri };

  // ---- moods
  let mood = null; const sunDir = new THREE.Vector3();
  function setMood(m, o = {}) {
    mood = m; const s = skies[m], rot = o.rot ?? 0;
    s.apply(scene, o.env ?? (m === "night" ? 0.4 : 0.8), o.bg ?? (m === "night" ? 0.7 : 1), 0); scene.backgroundRotation.set(0, rot, 0); scene.environmentRotation.set(0, rot, 0);
    const { az, el } = s.sun, e = m === "night" ? 0.6 : Math.max(el, m === "gold" ? 0.3 : 0.14);
    sunDir.set(Math.cos(az) * Math.cos(e), Math.sin(e), Math.sin(az) * Math.cos(e)).applyEuler(new THREE.Euler(0, rot, 0));
    const L = { gold: [0xffd8a8, 3.4, 0xcfe0ff, 0.32, 0xc8cede, 0.0009], sunset: [0xffb070, 3.6, 0xb8a8d8, 0.3, 0xe0a888, 0.0014], dawn: [0xffc890, 3.0, 0xc8c8e8, 0.34, 0xe8c0a8, 0.0016], night: [0x9ab4ff, 0.7, 0x5a6aa8, 0.16, 0x1a2440, 0.0016] }[m];
    sun.color.set(L[0]); sun.intensity = o.sunI ?? L[1]; hemi.color.set(L[2]); hemi.intensity = L[3]; hemi.groundColor.set(m === "night" ? 0x101420 : 0x5a5a32); scene.fog.color.set(L[4]); scene.fog.density = o.fog ?? L[5];
  }
  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 300); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  // flags and banners flutter
  const flutter = (t) => { towers.forEach((tw, i) => { const f = tw.userData.flag; f.rotation.y = Math.sin(t * 2.3 + i) * 0.35; f.scale.y = 1 + Math.sin(t * 5 + i) * 0.04; }); look.userData.flag.rotation.y = Math.sin(t * 2.1) * 0.4;
    [gateBanner].forEach((b) => (b.rotation.x = Math.sin(t * 1.3) * 0.03)); };
  setMood("gold"); focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.5, radius: 0.55, threshold: 0.88 }, post: {} };
  return { ...set, set, sun, hemi, setMood, focus, sunDir, heightAt, at, fx, panels, allPanels: all, towers, gate, doors, castle, fort, fortPanels, hut, look, cats, hero, trees, grass, M, flutter, props, get mood() { return mood; } };
}

// ------------------------------------------------------------------ the great hall, inside
function tuftTex() {   // deep red buttoned velvet
  const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = "#8a1422"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const cx = (x + (y % 2) * 0.5) * 64, cy = y * 64 + 32, gr = g.createRadialGradient(cx - 10, cy - 12, 4, cx, cy, 44); gr.addColorStop(0, "#d8384a"); gr.addColorStop(0.7, "#a01c2c"); gr.addColorStop(1, "#5a0a14"); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, 34, 30, 0, 0, TAU); g.fill(); }
  g.fillStyle = "#e8c35a"; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { g.beginPath(); g.arc((x + (y % 2) * 0.5) * 64 - 32, y * 64, 5, 0, TAU); g.fill(); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function carpetTex() {
  const c = canvas(512, 2048), g = c.getContext("2d"); g.fillStyle = "#24346e"; g.fillRect(0, 0, 512, 2048);
  g.fillStyle = "#b8202e"; g.fillRect(0, 0, 70, 2048); g.fillRect(442, 0, 70, 2048); g.fillStyle = "#e8c35a"; g.fillRect(70, 0, 14, 2048); g.fillRect(428, 0, 14, 2048); g.fillRect(20, 0, 8, 2048); g.fillRect(484, 0, 8, 2048);
  for (let y = 0; y < 2048; y += 256) { g.save(); g.translate(256, y + 128); g.fillStyle = "#b8202e"; g.beginPath(); g.moveTo(0, -100); g.lineTo(110, 0); g.lineTo(0, 100); g.lineTo(-110, 0); g.closePath(); g.fill(); g.strokeStyle = "#e8c35a"; g.lineWidth = 10; g.stroke(); g.fillStyle = "#e8c35a"; g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fill(); g.restore(); }
  const n = g.getImageData(0, 0, 512, 2048), d = n.data, r = rng(3); for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * 22; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(n, 0, 0);
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function windowTex(rose = false) {   // a bright arched window (or a round rose window) with lead lines
  const c = canvas(512, rose ? 512 : 1024), g = c.getContext("2d"), W = 512, H = rose ? 512 : 1024;
  if (rose) { g.save(); g.translate(256, 256); for (let k = 0; k < 12; k++) { g.rotate(TAU / 12); g.fillStyle = ["#3a7ad8", "#d8384a", "#e8c35a", "#3aa86a"][k % 4]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 240, -0.2, 0.2); g.closePath(); g.fill(); g.fillStyle = ["#e8c35a", "#3a7ad8"][k % 2]; g.beginPath(); g.arc(150, 0, 40, 0, TAU); g.fill(); }
    g.strokeStyle = "#2a2220"; g.lineWidth = 14; for (const r of [70, 120, 190, 246]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } for (let k = 0; k < 12; k++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(70, 0); g.lineTo(246, 0); g.stroke(); }
    g.fillStyle = "#f6d88a"; g.beginPath(); g.arc(0, 0, 62, 0, TAU); g.fill(); g.restore(); }
  else { g.beginPath(); g.moveTo(0, H); g.lineTo(0, 256); g.arc(256, 256, 256, Math.PI, 0); g.lineTo(512, H); g.closePath(); g.clip();
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#fff6d8"); gr.addColorStop(1, "#ffd890"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = "#3a3028"; g.lineWidth = 16; for (let x = 128; x < 512; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 300; y < H; y += 150) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.lineWidth = 40; g.beginPath(); g.moveTo(0, H); g.lineTo(0, 256); g.arc(256, 256, 256, Math.PI, 0); g.lineTo(512, H); g.stroke(); }
  return ctex(c);
}
function curtain(w, h, color = 0x9a1424) {   // heavy velvet with deep folds
  const geo = new THREE.PlaneGeometry(w, h, 48, 8), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x / w * TAU * 5) * 0.16 + Math.sin(x / w * TAU * 11) * 0.04); }
  geo.computeVertexNormals(); const m = mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.75, sheen: 1, side: THREE.DoubleSide }), 0, 0, 0); return m;
}
export async function createHall(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 400);
  const env = await hdri(renderer, scene, "small_workshop_2k.hdr"); env.apply(scene, 0.35, 0, 0); scene.background = new THREE.Color(0x1a1210);
  const M = woods();
  const stoneW = pbr("castle_wall_slates", [1, 1], { roughness: 0.92, ao: false }); stoneW.color = new THREE.Color(0xe8d0b8);
  const floorM = pbr("monastery_stone_floor", [6, 14], { roughness: 0.6, ao: false }); floorM.color = new THREE.Color(0xd8c4b0);
  const X = 8, Z0 = -16, Z1 = 16, HH = 11;
  scene.add(mesh(new THREE.PlaneGeometry(2 * X, Z1 - Z0).rotateX(-Math.PI / 2), floorM, 0, 0, 0, false));
  const wall = (w, h, x, y, z, ry) => { const g = boxUV(new THREE.BoxGeometry(w, h, 0.6), 3); const m = mesh(g, stoneW, x, y, z, false); m.rotation.y = ry; scene.add(m); return m; };
  // side walls with tall arched windows between piers
  const winT = windowTex(), winM = new THREE.MeshBasicMaterial({ map: winT, transparent: true, alphaTest: 0.1, color: new THREE.Color(2.2, 1.9, 1.5) });
  for (const s of [-1, 1]) { wall(Z1 - Z0, HH, s * X, HH / 2, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) { const z = Z0 + 5 + i * 7.5; const w = mesh(new THREE.PlaneGeometry(2.0, 4.6), winM, s * (X - 0.31), 5.6, z, false); w.rotation.y = -s * Math.PI / 2; scene.add(w);
      const sill = bx(2.4, 0.25, 0.5, stoneW, s * (X - 0.45), 3.2, z, 3); sill.rotation.y = Math.PI / 2; scene.add(sill);
      const b = beam(0xffd8a0, 13, 1.3, 0.11); b.position.set(s * (X - 0.4), 7.2, z); b.rotation.z = s * 0.75; b.rotation.x = 0.1; scene.add(b);
      // the light on the floor: an arched patch
      const lp = mesh(new THREE.PlaneGeometry(2.2, 4.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: winT, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffc888 }), s * (X - 5.0), 0.02, z, false); lp.rotation.y = s * 0.0; lp.userData.noAO = true; scene.add(lp); } }
  wall(2 * X, HH, 0, HH / 2, Z0, 0); wall(2 * X, HH, 0, HH / 2, Z1, 0);
  // pillars along the hall
  const pil = pbr("castle_brick_07", [1, 3], { roughness: 0.9, ao: false }); pil.color = new THREE.Color(0xf0dcc4);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = Z0 + 1.3 + i * 7.5; const c = mesh(new THREE.CylinderGeometry(0.55, 0.6, HH, 20), pil, s * 5.6, HH / 2, z); scene.add(c); scene.add(bx(1.5, 0.5, 1.5, stoneW, s * 5.6, 0.25, z, 3)); scene.add(bx(1.5, 0.6, 1.5, stoneW, s * 5.6, 8.0, z, 3)); }
  // the roof: dark beams held up by triangle trusses
  for (let i = 0; i < 9; i++) { const z = Z0 + 1 + i * 3.8, g = new THREE.Group(); g.position.set(0, HH - 1.4, z); scene.add(g);
    g.add(bx(2 * X, 0.4, 0.4, M.dark, 0, 0, 0)); for (const s of [-1, 1]) { const r = bx(Math.hypot(X, 3.2), 0.36, 0.36, M.dark, s * X / 2, 1.6, 0); r.rotation.z = -s * Math.atan2(3.2, X); g.add(r); const d = bx(Math.hypot(X / 2, 1.6), 0.26, 0.26, M.dark, s * X * 0.5, 0.8, 0); d.rotation.z = s * Math.atan2(1.6, X / 2); g.add(d); } g.add(bx(0.3, 3.2, 0.3, M.dark, 0, 1.6, 0)); }
  scene.add(mesh(new THREE.PlaneGeometry(2 * X, Z1 - Z0).rotateX(Math.PI / 2), std(0x2a1e18, 0.9), 0, HH + 1.8, 0, false));
  // the back: a rose window, a big banner, red velvet curtains, the dais and the throne
  const rose = mesh(new THREE.CircleGeometry(2.0, 48), new THREE.MeshBasicMaterial({ map: windowTex(true), color: new THREE.Color(1.8, 1.6, 1.5) }), 0, 8.6, Z0 + 0.31, false); scene.add(rose);
  const rb = beam(0xffe0b0, 12, 1.6, 0.08); rb.position.set(0, 8.6, Z0 + 0.4); rb.rotation.x = -1.0; scene.add(rb);
  for (const s of [-1, 1]) { const c = curtain(3.2, 8.5); c.position.set(s * 3.4, 4.25, Z0 + 0.5); scene.add(c); const tie = mesh(new THREE.TorusGeometry(0.3, 0.07, 8, 20), M.brass, s * 3.0, 2.6, Z0 + 0.75); scene.add(tie); }
  const ban = makeBanner(bannerTex(), 2.6, 4.4); ban.position.set(0, 6.9, Z0 + 0.45); scene.add(ban);
  const dais = new THREE.Group(); dais.position.set(0, 0, Z0 + 3.2); scene.add(dais);
  const redC = std(0x8a1422, 0.85);
  for (let i = 0; i < 3; i++) { dais.add(bx(7 - i * 1.2, 0.28, 4.4 - i * 0.9, stoneW, 0, 0.14 + i * 0.28, -i * 0.25, 3)); dais.add(bx(2.2, 0.29, 4.4 - i * 0.9 + 0.02, redC, 0, 0.14 + i * 0.28, -i * 0.25)); }
  const throne = new THREE.Group(); throne.position.set(0, 0.84, -0.7); dais.add(throne);
  { const gold = std(0xe8b84a, 0.3, { metalness: 1 }), vel = new THREE.MeshStandardMaterial({ map: tuftTex(), roughness: 0.7 }); vel.map.repeat.set(1.5, 2.5);
    throne.add(bx(1.7, 0.5, 1.2, gold, 0, 0.25, 0)); throne.add(bx(1.4, 0.16, 1.0, vel, 0, 0.55, 0.05));
    const back = new THREE.Shape([new THREE.Vector2(-0.85, 0), new THREE.Vector2(0.85, 0), new THREE.Vector2(0.85, 2.3), new THREE.Vector2(0.55, 2.7), new THREE.Vector2(0, 3.3), new THREE.Vector2(-0.55, 2.7), new THREE.Vector2(-0.85, 2.3)]);
    const bg = new THREE.ExtrudeGeometry(back, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 2 }); throne.add(mesh(bg, gold, 0, 0.5, -0.62));
    const inner = new THREE.Shape([new THREE.Vector2(-0.68, 0.1), new THREE.Vector2(0.68, 0.1), new THREE.Vector2(0.68, 2.2), new THREE.Vector2(0.45, 2.55), new THREE.Vector2(0, 3.05), new THREE.Vector2(-0.45, 2.55), new THREE.Vector2(-0.68, 2.2)]);
    const ig = new THREE.ShapeGeometry(inner); const uvA = ig.attributes.uv, pA = ig.attributes.position; for (let i = 0; i < uvA.count; i++) uvA.setXY(i, pA.getX(i) / 1.4 + 0.5, pA.getY(i) / 3);
    throne.add(mesh(ig, vel, 0, 0.5, -0.33));
    for (const s of [-1, 1]) { throne.add(bx(0.2, 0.55, 1.1, gold, s * 0.86, 0.8, 0)); const k = mesh(new THREE.SphereGeometry(0.12, 16, 12), gold, s * 0.86, 1.12, 0.5); throne.add(k); const pn = mesh(new THREE.ConeGeometry(0.12, 0.5, 12), gold, s * 0.85, 3.05, -0.5); throne.add(pn); }
    const crest = new THREE.Shape([new THREE.Vector2(-0.32, 0.3), new THREE.Vector2(0.32, 0.3), new THREE.Vector2(0.32, -0.05), new THREE.Vector2(0, -0.35), new THREE.Vector2(-0.32, -0.05)]);
    const cc = canvas(256, 256), cg = cc.getContext("2d"); cg.fillStyle = "#2a5ac8"; cg.fillRect(0, 0, 256, 256); cg.fillStyle = "#f0c840"; cg.font = "bold 150px serif"; cg.textAlign = "center"; cg.textBaseline = "middle"; cg.fillText("♛", 128, 118);
    const cgeo = new THREE.ShapeGeometry(crest); const cu = cgeo.attributes.uv, cp = cgeo.attributes.position; for (let i = 0; i < cu.count; i++) cu.setXY(i, cp.getX(i) / 0.64 + 0.5, cp.getY(i) / 0.65 + 0.54);
    throne.add(mesh(cgeo, new THREE.MeshStandardMaterial({ map: ctex(cc), roughness: 0.4, metalness: 0.2 }), 0, 3.0, -0.37)); }
  // the carpet
  const cT = carpetTex(); cT.repeat.set(1, 3); scene.add(mesh(new THREE.PlaneGeometry(2.4, Z1 - Z0 - 4).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cT, roughness: 0.95 }), 0, 0.015, 1.5, false));
  // candelabras along the carpet: brass stands, candles, flames, warm light
  const flames = [], flameT = glowTex("255,190,110"), lights = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = Z0 + 6 + i * 6, x = s * 3.1, g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 2.1, 10), M.brass, 0, 1.05, 0)); g.add(mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.08, 16), M.brass, 0, 0.04, 0));
    g.add(bx(0.9, 0.06, 0.06, M.brass, 0, 2.05, 0));
    for (const dx of [-0.42, 0, 0.42]) { g.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.32, 10), std(0xf4ecd8, 0.6), dx, 2.25 + (dx ? 0 : 0.1), 0)); const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameT, color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.position.set(dx, 2.5 + (dx ? 0 : 0.1), 0); f.scale.set(0.3, 0.45, 1); g.add(f); flames.push(f);
      const core = mesh(new THREE.ConeGeometry(0.03, 0.1, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.2) }), dx, 2.46 + (dx ? 0 : 0.1), 0, false); g.add(core); }
    const pl = new THREE.PointLight(0xffa860, 9, 11, 1.6); pl.position.set(x, 2.6, z); scene.add(pl); lights.push(pl); }
  // wall torches between windows
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = Z0 + 8.8 + i * 7.5; const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameT, color: 0xffa050, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.position.set(s * (X - 0.6), 4.4, z); f.scale.set(0.8, 1.1, 1); scene.add(f); flames.push(f); scene.add(bx(0.18, 0.5, 0.18, M.iron, s * (X - 0.45), 3.9, z)); }
  // hanging chandeliers, shields and side banners on the pillars, a table with goblets, the treasure chest
  const chand = await model("lantern_chandelier_01"); for (const z of [-2, 7]) { const c = chand.clone(); const bb = new THREE.Box3().setFromObject(c), sz = bb.getSize(V(0, 0, 0)); c.scale.setScalar(1.6 / Math.max(sz.x, sz.z)); c.position.set(0, HH - 4.2, z); scene.add(c); const pl = new THREE.PointLight(0xffb070, 6, 12, 1.5); pl.position.set(0, HH - 4.6, z); scene.add(pl); scene.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.6, 6), M.iron, 0, HH - 1.9, z)); }
  const shield = await model("kite_shield"); for (const [x, z] of [[-7.65, -9.5], [7.65, -9.5], [-7.65, 5.5], [7.65, 5.5]]) { const sh = shield.clone(); const bb = new THREE.Box3().setFromObject(sh), sz = bb.getSize(V(0, 0, 0)); sh.scale.setScalar(1.4 / Math.max(sz.x, sz.y, sz.z)); sh.position.set(x, 5.6, z); sh.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(sh); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const b = makeBanner(bannerTex({ bg: i % 2 ? "#24346e" : "#b8202e" }), 1.0, 2.6); b.position.set(s * 5.6, 7.5, Z0 + 1.3 + i * 7.5 + 0.62); scene.add(b); }
  const chest = await model("treasure_chest"); { const bb = new THREE.Box3().setFromObject(chest), sz = bb.getSize(V(0, 0, 0)); chest.scale.setScalar(1.1 / sz.x); chest.position.set(-2.6, 0.84, Z0 + 2.9); chest.rotation.y = 0.4; scene.add(chest); }
  const gob = await model("brass_goblets"); { const tbl = new THREE.Group(); tbl.position.set(4.2, 0, Z0 + 5.4); scene.add(tbl); tbl.add(bx(2.2, 0.1, 0.9, M.dark, 0, 0.95, 0)); for (const [x, z] of [[-1, -0.35], [1, -0.35], [-1, 0.35], [1, 0.35]]) tbl.add(bx(0.1, 0.95, 0.1, M.dark, x, 0.475, z)); const gb = gob.clone(); gb.position.set(0, 1.0, 0); tbl.add(gb); }
  // light: warm key from the windows (no shadows needed from the sky), a soft fill, a little haze
  const key = new THREE.DirectionalLight(0xffd8a8, 1.6); key.position.set(-14, 16, 6); key.target.position.set(0, 0, -6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); const kc = key.shadow.camera; kc.left = -18; kc.right = 18; kc.top = 18; kc.bottom = -18; kc.far = 80; key.shadow.bias = -0.0004; scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xffe0c0, 0x4a2a20, 0.45));
  scene.fog = new THREE.FogExp2(0x3a2418, 0.012);
  const flicker = (t) => { flames.forEach((f, i) => { const k = 1 + Math.sin(t * 13 + i * 1.7) * 0.08 + Math.sin(t * 29 + i) * 0.05; f.scale.set(f.userData.s0 ? f.userData.s0[0] * k : (f.userData.s0 = [f.scale.x, f.scale.y])[0] * k, f.userData.s0[1] * k, 1); }); lights.forEach((l, i) => (l.intensity = 9 * (1 + Math.sin(t * 11 + i * 2) * 0.06))); };
  const set = { scene, camera, exposure: 1.0, bloom: { strength: 0.75, radius: 0.6, threshold: 0.85 }, post: {} };
  return { ...set, set, throne, dais, Z0, Z1, X, flicker, seat: () => throne.localToWorld(V(0, 0.62, 0.05)) };
}
