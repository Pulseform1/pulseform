// LAST PLAYER: a photoreal back alley at 3 AM in the rain. Built from Poly Haven's CC0 photoscanned "hidden alley"
// kit (facades, fire escapes, lamps, bins, a covered car, a manhole, a security camera, a rat), a real night HDRI for
// the sky and reflections, wet PBR asphalt with mirror puddles, rain lit by the lamps, steam from the manhole, a fire
// in a barrel; the arcade cabinet (built here), Maya (a Mixamo character driven by Mixamo animations) and the tall
// figure. Assets come from tools/fetch_assets.py (public/assets/, not in git).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { radialGlow } from "../textures.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const A = "./assets/";
const gltfL = new GLTFLoader(), texL = new THREE.TextureLoader();
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ctex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

async function model(id) {
  const g = await gltfL.loadAsync(`${A}ph/${id}/${id}.gltf`);
  g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 8; } });
  return g.scene;
}
function tex(path, srgb = false, rep = [1, 1]) {
  const t = texL.load(`${A}${path}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const loaded = (t) => new Promise((res) => { if (t.image) return res(t); const i = setInterval(() => { if (t.image) { clearInterval(i); res(t); } }, 20); });

// a soft noise canvas (puddle masks, steam, grime)
function noiseCanvas(size, scale, seed = 1, oct = 4) {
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

// rain: thin streaks, brighter (and tinted) near each light, so the drops glitter in the lamp cones
function makeRain(n, box) {
  const geo = new THREE.InstancedBufferGeometry(); const base = new THREE.PlaneGeometry(0.0045, 0.32); geo.index = base.index; geo.attributes = base.attributes;
  const off = new Float32Array(n * 4); for (let i = 0; i < n; i++) off.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  geo.setAttribute("seed", new THREE.InstancedBufferAttribute(off, 4)); geo.instanceCount = n;
  const mat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, box0: { value: box[0] }, box1: { value: box[1] }, L: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, -99, 0, 0)) }, LC: { value: Array.from({ length: 4 }, () => new THREE.Color()) }, amount: { value: 1 }, camPos: { value: new THREE.Vector3() } },
    vertexShader: `attribute vec4 seed; uniform float time; uniform vec3 box0, box1; uniform vec4 L[4]; uniform vec3 LC[4]; uniform vec3 camPos; varying vec3 vC; varying float vA; varying vec2 vUv;
      void main() { vUv = uv; vec3 sz = box1 - box0; float speed = 9.0 + seed.w * 3.0; float y = mod(seed.y * sz.y - time * speed, sz.y);
        vec3 p = box0 + vec3(seed.x * sz.x + time * 0.6, y, seed.z * sz.z); p.x = box0.x + mod(p.x - box0.x, sz.x);
        vec3 toCam = normalize(camPos - p); vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
        vec3 wp = p + right * position.x + vec3(0.06, 1.0, 0.0) * position.y;
        vec3 c = vec3(0.035, 0.045, 0.06); for (int i = 0; i < 4; i++) { float d = distance(p, L[i].xyz); c += LC[i] * L[i].w * 0.6 / (1.0 + d * d * 1.2); }
        vC = c; float dc = distance(camPos, p); vA = smoothstep(1.2, 4.0, dc) * (1.0 - smoothstep(14.0, 26.0, dc));
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0); }`,
    fragmentShader: `uniform float amount; varying vec3 vC; varying float vA; varying vec2 vUv; void main() { float a = (1.0 - abs(vUv.x - 0.5) * 2.0) * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.6, vUv.y); gl_FragColor = vec4(vC * a * vA * amount, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.userData.noAO = true; return m;
}

// a volumetric cone under a lamp (fake: bright near the source, fading with length and toward its edges)
function beam(color, len, r) {
  const geo = new THREE.ConeGeometry(r, len, 48, 1, true); geo.translate(0, -len / 2, 0);
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color(color) }, k: { value: 1 } },
    vertexShader: "varying float vy; varying vec3 vN, vV; void main() { vy = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 color; uniform float k; varying float vy; varying vec3 vN, vV; void main() { float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(color * pow(f, 1.6) * pow(vy, 1.5) * k, 1.0); }",
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  m.userData.noAO = true; m.renderOrder = 4; return m;
}

// ---------------------------------------------------------------------------------------------- characters
// Mixamo characters share one skeleton naming, so the robot's walk / idle / sneak clips drive Maya directly.
// Retarget a clip between two T-posed rigs with the same bone names but different rest orientations: for every frame,
// each target bone's world rotation = source world rotation x inverse(source bind world) x target bind world; locals
// follow down the hierarchy. The hips also carry the source's up-down bob, scaled to the target's height.
function retarget(tgtMesh, srcRoot, srcMesh, clip, fps = 30, align = false) {
  const key = (n) => n.replace(/^mixamorig:?/, "");
  const sb = Object.fromEntries(srcMesh.skeleton.bones.map((b) => [key(b.name), b])), tb = tgtMesh.skeleton.bones;
  // the glTF rest transforms are the T-pose (skeleton.pose() would rebuild the hips in world units under a scaled parent)
  const save = (bones) => bones.map((b) => [b, b.position.clone(), b.quaternion.clone(), b.scale.clone()]), restore = (sv) => sv.forEach(([b, p, q, sc]) => { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(sc); });
  const svS = save(srcMesh.skeleton.bones), svT = save(tb);
  const q0s = {}, q0t = {}; srcRoot.updateMatrixWorld(true); for (const n in sb) q0s[n] = sb[n].getWorldQuaternion(new THREE.Quaternion());
  const tk = (b) => key(b.name);
  let tr = tgtMesh; while (tr.parent) tr = tr.parent; tr.updateMatrixWorld(true); tb.forEach((b) => (q0t[b.name] = b.getWorldQuaternion(new THREE.Quaternion())));
  if (align) {   // the target rests in a different pose (an A-pose): line its limbs up with the source's T-pose first
    const wp = (b) => b.getWorldPosition(new THREE.Vector3()); srcRoot.updateMatrixWorld(true);
    tb.forEach((b) => { const n = tk(b); if (!/^(Left|Right)(Shoulder|Arm|ForeArm|Hand|UpLeg|Leg)$/.test(n)) return; const s = sb[n]; const ct = b.children.find((c) => c.isBone), cs = s && s.children.find((c) => c.isBone); if (!s || !ct || !cs) return;
      const dT = wp(ct).sub(wp(b)).normalize(), dS = wp(cs).sub(wp(s)).normalize(); q0t[b.name] = new THREE.Quaternion().setFromUnitVectors(dT, dS).multiply(q0t[b.name]); });
  }
  const hipS = sb.Hips, hipT = tb.find((b) => key(b.name) === "Hips"), hy0 = hipS.getWorldPosition(new THREE.Vector3()).y, ht0 = hipT.getWorldPosition(new THREE.Vector3());
  const ratio = ht0.y / Math.max(0.01, hy0), hipLocal0 = hipT.position.clone();
  const mixer = new THREE.AnimationMixer(srcRoot), act = mixer.clipAction(clip); act.play();
  const n = Math.max(2, Math.round(clip.duration * fps)), times = new Float32Array(n), vals = {}, hipVals = new Float32Array(n * 3);
  tb.forEach((b) => (vals[b.name] = new Float32Array(n * 4)));
  const qw = {}, tmp = new THREE.Quaternion(), pq = new THREE.Quaternion(), pv = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * clip.duration; times[i] = t; mixer.setTime(t); srcRoot.updateMatrixWorld(true);
    tb.forEach((b) => {
      const s = sb[tk(b)]; const w = s ? s.getWorldQuaternion(new THREE.Quaternion()).multiply(tmp.copy(q0s[tk(b)]).invert()).multiply(q0t[b.name]) : null;
      const parentW = b.parent && b.parent.isBone ? qw[b.parent.name] : b.parent.getWorldQuaternion(pq.clone());
      if (!w) { qw[b.name] = parentW.clone().multiply(b.quaternion); vals[b.name].set(b.quaternion.toArray(), i * 4); return; }
      qw[b.name] = w; const local = parentW.clone().invert().multiply(w); vals[b.name].set(local.toArray(), i * 4);
    });
    // the bob: world-space delta height, into the hips' parent space
    const dy = (hipS.getWorldPosition(pv).y - hy0) * ratio; const wpos = ht0.clone(); wpos.y += dy; const lp = hipT.parent.worldToLocal(wpos.clone()); hipVals.set([hipLocal0.x, lp.y, lp.z], i * 3);
  }
  act.stop(); mixer.uncacheRoot(srcRoot); restore(svS); restore(svT); srcRoot.updateMatrixWorld(true);
  const tracks = tb.map((b) => new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, times, vals[b.name]));
  tracks.push(new THREE.VectorKeyframeTrack(`${hipT.name}.position`, times, hipVals));
  return new THREE.AnimationClip(clip.name.toLowerCase(), clip.duration, tracks);
}
const skinnedOf = (root) => { let m = null; root.traverse((o) => { if (o.isSkinnedMesh && (!m || o.skeleton.bones.length > m.skeleton.bones.length)) m = o; }); return m; };
export async function loadCast() {
  const [mi, xb, so, rpm] = await Promise.all(["Michelle.glb", "Xbot.glb", "Soldier.glb", "readyplayer.me.glb"].map((f) => gltfL.loadAsync(`${A}three/${f}`)));
  return { michelle: mi, xbot: xb, soldier: so, rpm, anims: [[xb, xb.animations], [so, so.animations]] };
}
// clips for one character, retargeted from the robot's and the soldier's sets (walk, idle, run, sneak_pose, sad_pose, agree, headShake)
export function clipsFor(cast, gltf, { align = false } = {}) {
  const tgt = skinnedOf(gltf.scene), clips = {};
  for (const [g, list] of cast.anims) { const src = skinnedOf(g.scene); for (const c of list) { const k = c.name.toLowerCase(); if (clips[k] || k === "tpose") continue; clips[k] = retarget(tgt, g.scene, src, c, 30, align); } }
  return clips;
}
// Maya's outfit for a rainy night: the yellow trousers become dark denim, the red lenses smoked (a pass over the
// texture atlas: pixels in a hue band are re-tinted, keeping their shading)
export async function restyleMichelle(gltf) {
  let mat = null; gltf.scene.traverse((o) => { if (o.isSkinnedMesh) mat = o.material; });
  const img = mat.map.image, w = img.width, h = img.height, c = canvas(w, h), g = c.getContext("2d"); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h), px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i] / 255, gg = px[i + 1] / 255, b = px[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = mx, sat = mx ? (mx - mn) / mx : 0;
    let hue = 0; if (mx !== mn) { if (mx === r) hue = ((gg - b) / (mx - mn)) % 6; else if (mx === gg) hue = (b - r) / (mx - mn) + 2; else hue = (r - gg) / (mx - mn) + 4; hue *= 60; if (hue < 0) hue += 360; }
    if (sat > 0.45 && hue > 38 && hue < 70 && l > 0.35) { px[i] = 38 * l + 10; px[i + 1] = 48 * l + 12; px[i + 2] = 72 * l + 18; }   // yellow -> denim
    else if (sat > 0.55 && (hue < 18 || hue > 340) && l > 0.45) { px[i] = 40 * l; px[i + 1] = 36 * l; px[i + 2] = 40 * l; }   // red -> smoked
  }
  g.putImageData(d, 0, 0); const t = ctex(c); t.flipY = mat.map.flipY; t.channel = mat.map.channel; mat.map = t; mat.needsUpdate = true;
}
export function makeActor(src, clips) {
  const root = SkeletonUtils.clone(src.scene); let mesh = null;
  root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } if (o.isSkinnedMesh && !mesh) mesh = o; });
  const mixer = new THREE.AnimationMixer(root), actions = {};
  for (const k in clips) actions[k] = mixer.clipAction(clips[k]);
  const bones = {}; mesh.skeleton.bones.forEach((b) => (bones[b.name.replace(/^mixamorig:?/, "")] = b));
  // weights: { walk: 1, idle: 0 ...}; t: seconds (each clip loops)
  function set(w, t) { for (const k in actions) { const a = actions[k]; const wk = w[k] ?? 0; a.enabled = wk > 0; if (wk > 0) { a.play(); a.setEffectiveWeight(wk); a.time = (t * (w.speed ?? 1)) % clips[k].duration; } } mixer.update(0); }
  return { root, mesh, bones, mixer, actions, set };
}

// the tall figure: the robot's body, stretched and swallowed in black (it only ever stands in the dark)
export function makeFigure(cast) {
  const f = makeActor(cast.xbot, Object.fromEntries(Object.entries(cast.xbot.animations).map(([, c]) => [c.name.toLowerCase(), c])));
  const black = new THREE.MeshPhysicalMaterial({ color: 0x040405, roughness: 0.55, metalness: 0.1, sheen: 0.6, sheenColor: new THREE.Color(0x30303a), sheenRoughness: 0.5 });
  f.root.traverse((o) => { if (o.isMesh) o.material = black; }); f.root.scale.set(1.0, 1.2, 1.0);
  // its face: a long pale mask, deep black sockets with pin-prick lights, a mouth slit far too wide
  const c = canvas(512, 768), g = c.getContext("2d"); const gr = g.createRadialGradient(256, 300, 30, 256, 380, 400); gr.addColorStop(0, "#9c9a90"); gr.addColorStop(0.6, "#5e5d56"); gr.addColorStop(1, "#151513"); g.fillStyle = gr; g.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(20,24,16,${Math.random() * 0.1})`; g.fillRect(Math.random() * 512, Math.random() * 768, 2, 2 + Math.random() * 10); }
  g.strokeStyle = "rgba(20,14,12,.55)"; g.lineWidth = 2; for (let i = 0; i < 26; i++) { let x = Math.random() * 512, y = Math.random() * 768; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.5) * 40; y += Math.random() * 30; g.lineTo(x, y); } g.stroke(); }   // cracks
  for (const x of [168, 344]) {
    const sg = g.createRadialGradient(x, 290, 6, x, 290, 90); sg.addColorStop(0, "#000"); sg.addColorStop(0.7, "#030302"); sg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = sg; g.beginPath(); g.ellipse(x, 290, 78, 104, x < 256 ? 0.15 : -0.15, 0, 7); g.fill();
    g.fillStyle = "rgba(8,6,6,.85)"; for (let k = 0; k < 4; k++) { const dx = x - 30 + k * 18 + Math.random() * 8; g.fillRect(dx, 360, 5 + Math.random() * 4, 80 + Math.random() * 160); }   // black streaks down from the eyes
    g.fillStyle = "#f4f0e8"; g.beginPath(); g.arc(x + (x < 256 ? 8 : -8), 296, 6, 0, 7); g.fill();
  }
  // the mouth: stretched wide open, ragged teeth
  g.fillStyle = "#020101"; g.beginPath(); g.moveTo(70, 520); g.bezierCurveTo(150, 470, 362, 470, 442, 520); g.bezierCurveTo(400, 660, 112, 660, 70, 520); g.fill();
  g.fillStyle = "#b8b0a0"; for (let x = 100; x < 420; x += 20) { const top = 498 + Math.abs(x - 256) * 0.12; g.beginPath(); g.moveTo(x, top); g.lineTo(x + 9, top + 22 + Math.random() * 16); g.lineTo(x + 18, top); g.fill(); const bot = 618 - Math.abs(x - 256) * 0.22; g.beginPath(); g.moveTo(x + 4, bot); g.lineTo(x + 12, bot - 18 - Math.random() * 12); g.lineTo(x + 20, bot); g.fill(); }
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.105, 32, 24, Math.PI * 0.08, Math.PI * 0.84, Math.PI * 0.12, Math.PI * 0.72), new THREE.MeshStandardMaterial({ map: ctex(c), roughness: 0.8 }));
  face.scale.set(0.86, 1.62, 1.05); const head = f.bones.Head; face.position.set(0, 9.0, 6.0); face.scale.multiplyScalar(100); face.rotation.y = 0; head.add(face); f.face = face;
  const rim = new THREE.PointLight(0xff2a3a, 0, 2.2, 2); rim.position.set(0, 20, -40); head.add(rim); f.rim = rim;
  return f;
}
// her phone, face down in the rain, its screen light leaking out around the edges
export function makePhone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.009, 0.155, 3, 0.004), new THREE.MeshPhysicalMaterial({ color: 0x1a1c22, roughness: 0.25, metalness: 0.6, clearcoat: 1 })); body.position.y = 0.0045; g.add(body);
  const leak = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.3), new THREE.MeshBasicMaterial({ map: radialGlow("150,190,255"), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); leak.rotation.x = -Math.PI / 2; leak.position.y = 0.006; leak.userData.noAO = true; g.add(leak);
  const l = new THREE.PointLight(0x9abaff, 0.25, 0.8, 2); l.position.y = 0.02; g.add(l);
  body.castShadow = true; return { group: g, leak, light: l };
}

// ---------------------------------------------------------------------------------------------- the arcade cabinet
export function makeArcade() {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0e, roughness: 0.45, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.22 });
  // side panels with art (a stripe of neon and the title), the body, the marquee, the bezel, the control deck
  const sideC = canvas(512, 1024), sg = sideC.getContext("2d"); sg.fillStyle = "#0b0b10"; sg.fillRect(0, 0, 512, 1024);
  const gr = sg.createLinearGradient(0, 0, 512, 1024); gr.addColorStop(0, "#ff2a6a"); gr.addColorStop(0.5, "#7a2aff"); gr.addColorStop(1, "#2ae0ff");
  sg.fillStyle = gr; sg.beginPath(); sg.moveTo(0, 620); sg.lineTo(512, 380); sg.lineTo(512, 470); sg.lineTo(0, 710); sg.fill();
  sg.font = "900 92px Inter, sans-serif"; sg.save(); sg.translate(300, 880); sg.rotate(-0.43); sg.fillStyle = "#e8e8f0"; sg.fillText("LAST", 0, 0); sg.fillText("PLAYER", 0, 90); sg.restore();
  for (let i = 0; i < 2500; i++) { sg.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; sg.fillRect(Math.random() * 512, Math.random() * 1024, 2, 2); }   // scuffs
  const sideM = new THREE.MeshPhysicalMaterial({ map: ctex(sideC), roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.35, envMapIntensity: 0.22 });
  const W = 0.72, D = 0.82, H = 1.85;
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(D, 0); shape.lineTo(D, 0.95); shape.lineTo(D - 0.3, 1.05); shape.lineTo(D - 0.22, 1.55); shape.lineTo(D - 0.05, H); shape.lineTo(0.05, H); shape.lineTo(0, H - 0.05); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 });
    geo.computeBoundingBox(); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / D, uv.getY(i) / H);
    const side = new THREE.Mesh(geo, [sideM, paint]); side.rotation.y = -Math.PI / 2; side.position.set(s * (W / 2) + (s > 0 ? 0 : 0.03), 0, -D / 2); g.add(side);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.03), paint); back.position.set(0, H / 2, -D / 2 + 0.03); g.add(back);
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, 0.95, D - 0.05), paint); base.position.set(0, 0.475, 0); g.add(base);
  // coin door: two lit coin slots
  const door = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.36, 0.02, 2, 0.01), new THREE.MeshStandardMaterial({ color: 0x1a1a20, metalness: 0.8, roughness: 0.35 })); door.position.set(0, 0.45, D / 2 - 0.02); g.add(door);
  const slotM = new THREE.MeshBasicMaterial({ color: 0xff3a3a }); for (const x of [-0.07, 0.07]) { const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.08), slotM); sl.position.set(x, 0.52, D / 2 - 0.005); g.add(sl); }
  // control deck (sloped) with a stick and six buttons
  const deck = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.05, 0.36), new THREE.MeshPhysicalMaterial({ color: 0x15151c, roughness: 0.5, clearcoat: 0.4 })); deck.position.set(0, 1.0, D / 2 - 0.14); deck.rotation.x = 0.22; g.add(deck);
  const stick = new THREE.Group(); stick.position.set(-0.16, 1.04, D / 2 - 0.12); g.add(stick);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0xcfcfd8, metalness: 1, roughness: 0.2 })); shaft.position.y = 0.04; stick.add(shaft);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.022, 20, 16), new THREE.MeshPhysicalMaterial({ color: 0xd01040, roughness: 0.2, clearcoat: 1 })); ball.position.y = 0.09; stick.add(ball);
  const btnCols = [0xff2a6a, 0x2ae0ff, 0xffd23d, 0x7a2aff, 0x3dff9a, 0xffffff], buttons = [];
  btnCols.forEach((c, i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.014, 20), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.3 })); b.position.set(0.04 + (i % 3) * 0.06, 1.035 + (i < 3 ? 0.012 : -0.006), D / 2 - 0.16 + (i < 3 ? -0.04 : 0.03)); b.rotation.x = 0.22; g.add(b); buttons.push(b); });
  // the screen: a curved CRT behind a bezel, tilted back; it shows a canvas (the game) through a CRT shader
  const screenC = canvas(480, 360), screenT = ctex(screenC); screenT.magFilter = THREE.NearestFilter; screenT.minFilter = THREE.LinearFilter;
  const crt = new THREE.ShaderMaterial({ uniforms: { map: { value: screenT }, time: { value: 0 }, bright: { value: 1 }, off: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D map; uniform float time, bright, off; varying vec2 vUv;
      void main() { vec2 uv = vUv - 0.5; float r2 = dot(uv, uv); uv *= 1.0 + r2 * 0.18; uv += 0.5;
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
        vec3 c = vec3(texture2D(map, uv + vec2(0.0015, 0.0)).r, texture2D(map, uv).g, texture2D(map, uv - vec2(0.0015, 0.0)).b);
        float scan = 0.78 + 0.22 * sin(uv.y * 360.0 * 3.14159); float mask = 0.9 + 0.1 * sin(uv.x * 480.0 * 3.14159 * 2.0);
        float vig = smoothstep(0.75, 0.25, length(vUv - 0.5)); float flick = 0.97 + 0.03 * sin(time * 60.0);
        c = c * scan * mask * vig * flick * bright * 1.6 + vec3(0.012, 0.014, 0.02) * (1.0 - off);
        c = mix(c, vec3(0.004, 0.004, 0.006) + vec3(0.03) * smoothstep(0.5, 0.0, length(vUv - vec2(0.35, 0.65))), off);   // a dead CRT: black glass with a sheen
        gl_FragColor = vec4(c, 1.0); }` });
  const screenG = new THREE.Group(); screenG.position.set(0, 1.33, D / 2 - 0.3); screenG.rotation.x = -0.16; g.add(screenG);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.42, 16, 12), crt); scr.position.z = 0.01; screenG.add(scr);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.46), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.14, envMapIntensity: 1.2, clearcoat: 0.6, clearcoatRoughness: 0.15 })); glass.position.z = 0.03; glass.userData.noAO = true; screenG.add(glass);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, 0.56, 0.04), paint); bezel.position.set(0, 0, -0.02); screenG.add(bezel);
  // marquee: a lit sign at the top
  const mqC = canvas(1024, 256), mg = mqC.getContext("2d"); { const gr2 = mg.createLinearGradient(0, 0, 1024, 0); gr2.addColorStop(0, "#2a0618"); gr2.addColorStop(0.5, "#14052a"); gr2.addColorStop(1, "#06162a"); mg.fillStyle = gr2; mg.fillRect(0, 0, 1024, 256);
    mg.font = "900 150px Inter, sans-serif"; mg.textAlign = "center"; mg.textBaseline = "middle"; mg.shadowColor = "#ff2a6a"; mg.shadowBlur = 40; mg.fillStyle = "#ffd6e6"; mg.fillText("LAST PLAYER", 512, 136); }
  const mqM = new THREE.MeshBasicMaterial({ map: ctex(mqC), color: 0xffffff }); const mq = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.04, 0.18), mqM); mq.position.set(0, 1.72, D / 2 - 0.08); mq.rotation.x = -0.12; g.add(mq);
  const screenLight = new THREE.PointLight(0x9a6aff, 1.6, 4.5, 2); screenLight.position.set(0, 0.95, D / 2 + 0.7); g.add(screenLight);
  const marqueeLight = new THREE.PointLight(0xff3a7a, 0.8, 3, 2); marqueeLight.position.set(0, 2.05, D / 2 + 0.45); g.add(marqueeLight);
  // the power cord, unplugged, lying in the wet
  const cordPts = [V(0.25, 0.05, -D / 2), V(0.48, 0.01, -D / 2 - 0.12), V(0.62, 0.01, 0), V(0.7, 0.01, D / 2 + 0.32), V(0.52, 0.012, D / 2 + 0.78)];
  const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), 64, 0.007, 8), new THREE.MeshPhysicalMaterial({ color: 0x101012, roughness: 0.25, clearcoat: 1 })); g.add(cord);
  const plug = new THREE.Group(); plug.position.copy(cordPts[4]); plug.rotation.y = -0.9; g.add(plug);
  const pb = new THREE.Mesh(new RoundedBoxGeometry(0.035, 0.022, 0.05, 2, 0.006), new THREE.MeshPhysicalMaterial({ color: 0x101012, roughness: 0.3, clearcoat: 1 })); plug.add(pb);
  for (const s of [-1, 1]) { const prong = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, 0.02), new THREE.MeshStandardMaterial({ color: 0xc8b070, metalness: 1, roughness: 0.25 })); prong.position.set(0.007 * s, 0, 0.033); plug.add(prong); }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { group: g, screenC, screenT, crt, stick, buttons, screenLight, marqueeLight, mqM, cordEnd: cordPts[4], screenG, D,
    set(t, { on = 1, bright = 1, stickX = 0, stickY = 0, off = 0 } = {}) {
      crt.uniforms.time.value = t; crt.uniforms.bright.value = bright * on; crt.uniforms.off.value = off; screenT.needsUpdate = true;
      screenLight.intensity = 1.6 * on * bright * (1 - off) * (0.92 + 0.08 * Math.sin(t * 13)); marqueeLight.intensity = 0.8 * on; mqM.color.setScalar(0.25 + 0.75 * on);
      slotM.color.setRGB(on, 0.22 * on, 0.22 * on); stick.rotation.set(stickY * 0.35, 0, -stickX * 0.35); buttons.forEach((b) => (b.material.emissiveIntensity = 0.35 * on));
      g.visible = on > 0.001;
    } };
}

// ---------------------------------------------------------------------------------------------- the alley
export async function createAlley(renderer) {
  RectAreaLightUniformsLib.init();
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0x060a12, 0.022);
  const camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.03, 300);
  // the sky and every reflection: a real night street (HDRI)
  const hdr = await new RGBELoader().loadAsync(`${A}hdri/cobblestone_street_night_2k.hdr`); hdr.mapping = THREE.EquirectangularReflectionMapping;
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(hdr).texture; pm.dispose(); }
  scene.environmentIntensity = 0.28; scene.background = hdr; scene.backgroundIntensity = 0.07; scene.backgroundBlurriness = 0.04;

  // ground: wet asphalt (darker, glossier), and mirror puddles over it (a reflection masked by noise, rippled by rain)
  const AL = 70, AW = 9;
  const aD = tex("tex/asphalt_02/diff.jpg", true, [3, 3 * AL / AW]), aN = tex("tex/asphalt_02/nor_gl.jpg", false, [3, 3 * AL / AW]), aR = tex("tex/asphalt_02/rough.jpg", false, [3, 3 * AL / AW]);
  const groundM = new THREE.MeshStandardMaterial({ map: aD, normalMap: aN, roughnessMap: aR, roughness: 0.55, color: 0x8a8a90, envMapIntensity: 1.3 });
  groundM.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = roughnessFactor * 0.55 + 0.02;"); };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(AW, AL), groundM); ground.rotation.x = -Math.PI / 2; ground.position.z = -AL / 2 + 10; ground.receiveShadow = true; scene.add(ground);
  const puddleMask = ctex(noiseCanvas(512, 9, 7, 5)); puddleMask.colorSpace = THREE.NoColorSpace; puddleMask.wrapS = puddleMask.wrapT = THREE.RepeatWrapping;
  const ripple = ctex(noiseCanvas(256, 24, 3, 3)); ripple.colorSpace = THREE.NoColorSpace; ripple.wrapS = ripple.wrapT = THREE.RepeatWrapping;
  const puddles = new Reflector(new THREE.PlaneGeometry(AW, AL), { textureWidth: 540, textureHeight: 960, clipBias: 0.003, color: 0x888888,
    shader: { name: "Puddles", uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, mask: { value: puddleMask }, ripple: { value: ripple }, time: { value: 0 }, wet: { value: 1 }, rep: { value: new THREE.Vector2(AW / 7, AL / 7) } },
      vertexShader: "uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 vMap; varying vec3 vW; void main() { vUv = textureMatrix * vec4(position, 1.0); vMap = uv; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse, mask, ripple; uniform float time, wet; uniform vec2 rep; varying vec4 vUv; varying vec2 vMap; varying vec3 vW;
        void main() { float m = texture2D(mask, vMap * rep).r; float p = smoothstep(0.52, 0.6, m);
          vec2 rp = vec2(texture2D(ripple, vMap * rep * 6.0 + vec2(time * 0.05, 0.0)).r, texture2D(ripple, vMap * rep * 6.0 + vec2(0.0, time * 0.07)).r) - 0.5;
          vec4 uv = vUv; uv.xy += rp * 0.02 * uv.w; vec3 refl = texture2DProj(tDiffuse, uv).rgb;
          vec3 V = normalize(cameraPosition - vW); float fres = 0.25 + 0.75 * pow(1.0 - max(V.y, 0.0), 4.0);
          float a = mix(0.18, 0.92, p) * fres * wet; gl_FragColor = vec4(refl * color, a); }` } });
  puddles.material.transparent = true; puddles.material.depthWrite = false; puddles.rotation.x = -Math.PI / 2; puddles.position.set(0, 0.004, ground.position.z); puddles.userData.noAO = true; scene.add(puddles);

  // the buildings: brick apartments on the left, a factory wall on the right (both CC0 photoscans)
  const [apt, fac, esc, lamp1, lamp2, bin, barrel, car, manhole, ubox, ubox2, ac, cam, slight, rat, fence, shutter, hydrant, sock, barrier] = await Promise.all(
    ["modular_urban_apartments_facade", "modular_factory_facade", "modular_fire_escape", "street_lamp_01", "street_lamp_02", "metal_trash_can", "barrel_stove", "covered_car", "water_manhole_cover", "utility_box_01", "utility_box_02",
      "exterior_aircon_unit", "security_camera_01", "security_light", "street_rat", "modular_chainlink_fence", "rollershutter_door", "fire_hydrant", "pull_chain_light_socket", "concrete_road_barrier"].map(model));
  apt.rotation.y = Math.PI / 2; apt.position.set(-AW / 2 - 0.6, 0, -12); scene.add(apt);
  fac.rotation.y = -Math.PI / 2; fac.position.set(AW / 2 + 0.6, 0, -14); scene.add(fac);
  esc.rotation.y = Math.PI / 2; esc.position.set(-AW / 2 + 0.2, 0, -6); scene.add(esc);
  const props = { apt, fac, esc, lamp1, lamp2, bin, barrel, car, manhole, ubox, ubox2, ac, cam, slight, rat, fence, shutter, hydrant, sock, barrier };
  bin.position.set(-3.3, 0, -9.5); bin.rotation.y = Math.PI / 2; scene.add(bin);
  barrel.position.set(2.9, 0, -7.2); scene.add(barrel);
  car.position.set(2.6, 0, -16); car.rotation.y = 0.05; scene.add(car);
  manhole.position.set(0.6, 0.001, -4.5); scene.add(manhole);
  ubox.position.set(3.95, 0, -2.5); ubox.rotation.y = -Math.PI / 2; scene.add(ubox);
  ubox2.position.set(3.95, 0, -3.3); ubox2.rotation.y = -Math.PI / 2; scene.add(ubox2);
  ac.position.set(-4.0, 3.2, -3.5); ac.rotation.y = Math.PI / 2; scene.add(ac);
  cam.position.set(4.0, 3.4, -1.0); cam.rotation.y = -Math.PI / 2 - 0.6; scene.add(cam);
  const camLed = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlow("255,40,40"), color: 0xff3030, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); camLed.scale.setScalar(0.06); camLed.position.set(0.06, 0.13, 0.12); camLed.userData.noAO = true; cam.add(camLed);
  const camKey = new THREE.SpotLight(0xd6e4ff, 6, 3, 0.5, 0.6, 1.5); camKey.position.set(3.2, 3.9, 0.2); camKey.target = cam; scene.add(camKey);
  slight.position.set(4.0, 3.0, -10.5); slight.rotation.y = -Math.PI / 2; scene.add(slight);
  fence.position.set(0, 0, -26); scene.add(fence);
  shutter.position.set(4.05, 0, -12.5); shutter.rotation.y = -Math.PI / 2; scene.add(shutter);
  hydrant.position.set(-3.8, 0, 1.5); hydrant.rotation.y = Math.PI / 2; scene.add(hydrant);
  barrier.position.set(-1.8, 0, -22); barrier.rotation.y = 0.3; scene.add(barrier);
  rat.scale.setScalar(1.3); scene.add(rat);
  // three streetlights down the left side (they go out one by one behind her)
  const lamps = [2, -7, -16].map((z, i) => { const l = lamp1.clone(true); l.position.set(-3.6, 0, z); l.rotation.y = Math.PI / 2; scene.add(l);
    const sp = new THREE.SpotLight(0xd6e4ff, 34, 16, 0.75, 0.6, 1.7); sp.position.set(-3.0, 3.75, z); sp.target.position.set(-1.6, 0, z); sp.castShadow = i === 1; if (sp.castShadow) { sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0005; } scene.add(sp, sp.target);
    const bm = beam(0xb8ccff, 4.2, 1.7); bm.position.set(-3.0, 3.72, z); bm.quaternion.setFromUnitVectors(V(0, -1, 0), V(1.4, -3.75, 0).normalize()); scene.add(bm);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlow("215,228,255"), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); glow.scale.setScalar(1.1); glow.position.set(-3.05, 3.7, z); glow.userData.noAO = true; scene.add(glow);
    return { sp, bm, glow, z, on: 1 }; });
  // the security light over the shutter (cold), the barrel fire (warm, flickering), the moon (blue)
  const sec = new THREE.SpotLight(0xd8e6ff, 45, 14, 0.9, 0.7, 1.6); sec.position.set(3.7, 2.95, -10.5); sec.target.position.set(1.5, 0, -10.5); sec.castShadow = true; sec.shadow.mapSize.set(1024, 1024); scene.add(sec, sec.target);
  const fire = new THREE.PointLight(0xff7a2a, 4, 7, 1.8); fire.position.set(2.9, 1.05, -7.2); scene.add(fire);
  const flameT = (() => { const c = canvas(128, 256), g = c.getContext("2d"); const gr = g.createRadialGradient(64, 190, 4, 64, 160, 120); gr.addColorStop(0, "rgba(255,245,210,1)"); gr.addColorStop(0.25, "rgba(255,190,80,.9)"); gr.addColorStop(0.6, "rgba(255,90,20,.35)"); gr.addColorStop(1, "rgba(120,20,0,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(64, 6); g.bezierCurveTo(100, 90, 124, 150, 112, 200); g.bezierCurveTo(100, 248, 28, 248, 16, 200); g.bezierCurveTo(4, 150, 28, 90, 64, 6); g.fill(); return ctex(c); })();
  const flames = []; for (let i = 0; i < 12; i++) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); f.userData.noAO = true; f.userData.seed = Math.random(); scene.add(f); flames.push(f); }
  const EN = 60, ep = new Float32Array(EN * 3), eSeed = Array.from({ length: EN }, () => [Math.random(), Math.random(), Math.random()]);
  const eGeo = new THREE.BufferGeometry(); eGeo.setAttribute("position", new THREE.BufferAttribute(ep, 3));
  const embers = new THREE.Points(eGeo, new THREE.PointsMaterial({ size: 0.025, map: radialGlow("255,170,90"), color: 0xffa050, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); embers.frustumCulled = false; scene.add(embers);
  const moon = new THREE.DirectionalLight(0x7a90c8, 0.5); moon.position.set(-6, 20, 4); scene.add(moon);
  scene.add(new THREE.HemisphereLight(0x2a3450, 0x0a0806, 0.25));
  // rain, splashes, steam from the manhole
  const rain = makeRain(9000, [V(-AW / 2, 0, -24), V(AW / 2, 9, 8)]); scene.add(rain);
  const steamT = ctex(noiseCanvas(128, 6, 11, 3)); steamT.colorSpace = THREE.NoColorSpace;
  const steam = []; for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlow("200,210,225"), alphaMap: steamT, transparent: true, depthWrite: false, opacity: 0.0, color: 0x8a96a8 })); s.userData.noAO = true; s.userData.seed = Math.random(); scene.add(s); steam.push(s); }

  // splashes: little rings blooming on the wet ground around wherever the camera is looking
  const ringT = (() => { const c = canvas(64, 64), g = c.getContext("2d"); g.strokeStyle = "rgba(255,255,255,1)"; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.stroke(); return ctex(c); })();
  const SPL = 260, spl = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringT, color: 0x9aa8c0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 }), SPL);
  spl.frustumCulled = false; spl.userData.noAO = true; scene.add(spl); const splSeed = Array.from({ length: SPL }, () => [Math.random(), Math.random(), Math.random()]);
  const m4 = new THREE.Matrix4(), qf = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), focus = V(0, 0, 0), dir = V(0, 0, 0);
  return {
    scene, camera, lamps, sec, fire, puddles, rain, props, ground,
    bloom: { strength: 0.55, radius: 0.6, threshold: 0.8 },
    post: { ao: { intensity: 1, radius: 0.5 }, grade: { grain: 0.03, ca: 0.6, warm: 0.25 } },
    exposure: 1.0,
    update(t, { rainAmt = 1, lampOn = [1, 1, 1], secOn = 1, fireOn = 1 } = {}) {
      rain.material.uniforms.time.value = t; rain.material.uniforms.amount.value = rainAmt; rain.material.uniforms.camPos.value.copy(camera.position);
      const L = rain.material.uniforms.L.value, LC = rain.material.uniforms.LC.value;
      lamps.forEach((l, i) => { const on = lampOn[i] ?? 1; l.sp.intensity = 38 * on; l.bm.material.uniforms.k.value = 0.3 * on; l.glow.material.opacity = 0.6 * on; L[i].set(-2.4, 2.2, l.z, 2.2 * on); LC[i].setRGB(0.75, 0.85, 1.0); });
      const fl = fireOn * (0.75 + 0.25 * Math.sin(t * 13) * Math.sin(t * 7.3 + 1) + 0.1 * Math.sin(t * 31)); fire.intensity = 4 * fl; L[3].set(2.9, 1.4, -7.2, 1.2 * fl); LC[3].setRGB(1, 0.5, 0.2);
      flames.forEach((f, i) => { const k = (t * 1.9 + f.userData.seed) % 1; f.position.set(2.9 + Math.sin(t * 9 + i * 2.1) * 0.06 * k, 0.86 + k * 0.42, -7.2 + Math.cos(t * 7 + i) * 0.06 * k); f.scale.set((0.34 - k * 0.2) * fireOn, (0.55 - k * 0.25) * fireOn, 1); f.material.opacity = Math.sin(Math.PI * Math.min(1, k * 1.4)) * 0.75 * fireOn; f.material.rotation = Math.sin(t * 5 + i) * 0.15; });
      eSeed.forEach((e, i) => { const k = (t * (0.25 + e[2] * 0.3) + e[0]) % 1; ep.set([2.9 + Math.sin(t * 2 + i) * 0.15 * k + (e[1] - 0.5) * 0.3, 0.95 + k * 2.4, -7.2 + Math.cos(t * 1.7 + i) * 0.15 * k], i * 3); }); eGeo.attributes.position.needsUpdate = true; embers.material.opacity = fireOn;
      sec.intensity = 45 * secOn;
      puddles.material.uniforms.time.value = t;
      camera.getWorldDirection(dir); const d = dir.y < -0.05 ? Math.min(6, -camera.position.y / dir.y) : 3; focus.copy(camera.position).addScaledVector(dir, d).setY(0.006);
      const R = 0.35 + camera.position.y * 0.9;
      splSeed.forEach((e, i) => { const k = (t * (1.6 + e[2]) + e[0] * 7) % 1, x = focus.x + (e[0] - 0.5) * 2 * R + Math.sin(Math.floor(t * (1.6 + e[2]) + e[0] * 7) * 12.9 + i) * R * 0.5, z = focus.z + (e[1] - 0.5) * 2 * R + Math.cos(Math.floor(t * (1.6 + e[2]) + e[0] * 7) * 7.3 + i) * R * 0.5;
        const sz = (0.01 + k * 0.07) * (0.6 + e[2]) * rainAmt; m4.compose(V(x, 0.006, z), qf, V(sz, sz, sz)); spl.setMatrixAt(i, m4); });
      spl.instanceMatrix.needsUpdate = true; spl.material.opacity = 0.35 * rainAmt;
      steam.forEach((s, i) => { const k = ((t * 0.18 + s.userData.seed) % 1); s.position.set(0.6 + Math.sin(t * 0.7 + i) * 0.25 * k + k * 0.4, 0.1 + k * 2.6, -4.5 + Math.cos(t * 0.5 + i) * 0.2 * k); s.scale.setScalar(0.6 + k * 2.4); s.material.opacity = Math.sin(k * Math.PI) * 0.22; s.material.rotation = t * 0.1 + i; });
    },
  };
}
