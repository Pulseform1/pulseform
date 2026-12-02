// Shared bits for the photoreal sets: loading Poly Haven models / PBR textures / HDRIs (fetched by
// tools/fetch_assets.py into public/assets/), canvas textures, value noise, volumetric light cones.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const easeOut = (k) => 1 - Math.pow(1 - k, 3);
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const A = "./assets/";
const gltfL = new GLTFLoader(), texL = new THREE.TextureLoader();
export const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
export const ctex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// a Poly Haven model (the slimmed .slim.glb from tools/slim_assets.mjs when asked for)
const cache = {};
export async function model(id, { slim = false, shadows = true } = {}) {
  const url = slim ? `${A}ph/${id}/${id}.slim.glb` : `${A}ph/${id}/${id}.gltf`;
  cache[url] ||= gltfL.loadAsync(url);
  const g = await cache[url], s = g.scene.clone(true);
  s.traverse((o) => { if (o.isMesh) { o.castShadow = shadows; o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 8; } });
  return s;
}
// a model kit's separate pieces (e.g. the three saplings in fir_sapling_medium), each moved to the origin (x/z) so
// it can be placed on its own: { name: Object3D }
export async function pieces(id, o = {}) {
  const s = await model(id, o), out = {};
  s.updateMatrixWorld(true);
  for (const c of [...s.children]) {
    const g = new THREE.Group(); const box = new THREE.Box3().setFromObject(c), ctr = box.getCenter(new THREE.Vector3());
    c.position.x -= ctr.x; c.position.z -= ctr.z; g.add(c); out[c.name.replace(/_LOD0$/, "")] = g;
  }
  return out;
}
export function tex(path, srgb = false, rep = [1, 1]) {
  const t = texL.load(`${A}${path}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
// a full PBR material from a Poly Haven texture folder (diff / nor_gl / rough / ao), repeated rep times
export function pbr(id, rep = [1, 1], o = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex(`tex/${id}/diff.jpg`, true, rep), normalMap: tex(`tex/${id}/nor_gl.jpg`, false, rep), roughnessMap: tex(`tex/${id}/rough.jpg`, false, rep), ...o });
  if (o.ao !== false) { m.aoMap = tex(`tex/${id}/ao.jpg`, false, rep); m.aoMapIntensity = o.aoMapIntensity ?? 1; }
  delete m.ao; return m;
}
export async function hdri(renderer, scene, file, { env = 1, bg = 1, blur = 0 } = {}) {
  const h = await new RGBELoader().loadAsync(`${A}hdri/${file}`); h.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer), envT = pm.fromEquirectangular(h).texture; pm.dispose();
  return { hdr: h, env: envT, apply(sc = scene, e = env, b = bg, bl = blur) { sc.environment = envT; sc.environmentIntensity = e; sc.background = b > 0 ? h : null; sc.backgroundIntensity = b; sc.backgroundBlurriness = bl; } };
}

// seeded value-noise canvas (masks, grime, caustics bases)
export function noiseCanvas(size, scale, seed = 1, oct = 4) {
  const c = canvas(size, size), g = c.getContext("2d"), img = g.createImageData(size, size);
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const G = 64, grid = Array.from({ length: G * G }, r);
  const at = (x, y) => grid[((y % G) + G) % G * G + ((x % G) + G) % G];
  const sm = (t) => t * t * (3 - 2 * t);
  const val = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi); return (at(xi, yi) * (1 - xf) + at(xi + 1, yi) * xf) * (1 - yf) + (at(xi, yi + 1) * (1 - xf) + at(xi + 1, yi + 1) * xf) * yf; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0, a = 0.5, f = scale / size; for (let o = 0; o < oct; o++) { v += val(x * f, y * f) * a; a *= 0.5; f *= 2; }
    const i = (y * size + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = v * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}
// a soft round glow sprite texture
export function glowTex(rgb = "255,255,255", size = 128) {
  const c = canvas(size, size), g = c.getContext("2d"), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.25, `rgba(${rgb},.45)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, size, size); return ctex(c);
}
// a fake volumetric cone (bright at the source, fading with length and toward the edges)
export function beam(color, len, r, k = 1) {
  const geo = new THREE.ConeGeometry(r, len, 48, 1, true); geo.translate(0, -len / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color(color) }, k: { value: k } },
    vertexShader: "varying float vy; varying vec3 vN, vV; void main() { vy = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 color; uniform float k; varying float vy; varying vec3 vN, vV; void main() { float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(color * pow(f, 1.6) * pow(vy, 1.5) * k, 1.0); }",
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  m.userData.noAO = true; m.renderOrder = 4; return m;
}
// look a camera at a point
export function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
export function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.3) * amt + Math.sin(t * 3.1) * amt * 0.35; cam.position.y += Math.cos(t * 1.1) * amt * 0.8 + Math.sin(t * 2.7) * amt * 0.25; }
export function shake(cam, amt, t) { cam.position.x += Math.sin(t * 61) * amt; cam.position.y += Math.cos(t * 53) * amt; }
// seeded random for placement
export function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
// two-bone aim: point a bone (and its child) at a world target; Mixamo bones point along +Y toward their child
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
export function aimBone(bone, child, target) {
  bone.updateWorldMatrix(true, false); const p = bone.getWorldPosition(_v.clone()), c = child.getWorldPosition(_v2.clone());
  const cur = c.sub(p).normalize(), want = target.clone().sub(p).normalize();
  const wq = bone.getWorldQuaternion(_q.clone()), d = new THREE.Quaternion().setFromUnitVectors(cur, want);
  const nw = d.multiply(wq), pq = bone.parent.getWorldQuaternion(_q2.clone()).invert(); bone.quaternion.copy(pq.multiply(nw)); bone.updateWorldMatrix(false, true);
}
// rotate a bone by a world-space axis/angle (handy for posing without knowing each bone's local frame)
export function turnBone(bone, axis, ang) {
  bone.updateWorldMatrix(true, false); const wq = bone.getWorldQuaternion(new THREE.Quaternion()), d = new THREE.Quaternion().setFromAxisAngle(axis.clone().normalize(), ang);
  const pq = bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); bone.quaternion.copy(pq.multiply(d.multiply(wq))); bone.updateWorldMatrix(false, true);
}
