/* ---------- graphics: renderer, quality levels, automatic performance ----------
   QUALITY[q] is read by every part that builds things (12-world uses terrain/clouds/water/shadow, 30-fx uses particles).
   Automatic performance: while flying, the render scale moves between .55 and the level's pixel ratio to hold ~60 fps;
   if even the lowest scale stays under 40 fps the level drops one step (the player is told). */
let THREE = null;
const QUALITY = {
  low: { name: 'Low', dpr: .8, aa: false, shadow: 0, terrain: 112, clouds: 28, parts: 220, draw: 6500, water: 'flat', trees: .35, detail: 0 },
  medium: { name: 'Medium', dpr: 1, aa: false, shadow: 0, terrain: 160, clouds: 60, parts: 450, draw: 9000, water: 'waves', trees: .65, detail: 1 },
  high: { name: 'High', dpr: 1.5, aa: true, shadow: 1024, terrain: 224, clouds: 110, parts: 800, draw: 12000, water: 'waves', trees: 1, detail: 2 },
  ultra: { name: 'Ultra', dpr: 2, aa: true, shadow: 2048, terrain: 288, clouds: 170, parts: 1300, draw: 16000, water: 'waves', trees: 1.4, detail: 3 },
};
const QORDER = ['low', 'medium', 'high', 'ultra'];
const G = { r: null, scene: null, cam: null, q: null, t: 0, scale: 1, viewW: 1, viewH: 1, sun: null, hemi: null, dyn: [], perf: { acc: 0, n: 0, lowT: 0, highT: 0, drops: 0 } };
let V1, V2, V3, V4, QQ, QQ2, M4, EU;   /* scratch objects, made once three.js has loaded */
function loadThree(onProg) {
  return new Promise((ok, fail) => {
    if (window.THREE) { THREE = window.THREE; return ok(); }
    const urls = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'];
    let i = 0;
    const next = () => { if (i >= urls.length) return fail(new Error('three.js could not load. Check your connection.')); const s = document.createElement('script'); s.src = urls[i++]; s.onload = () => { THREE = window.THREE; ok(); }; s.onerror = next; document.head.appendChild(s); onProg && onProg(.2 + i * .15); };
    next();
  });
}
function initGfx() {
  G.q = QUALITY[S.set.q] || QUALITY.medium;
  V1 = new THREE.Vector3(); V2 = new THREE.Vector3(); V3 = new THREE.Vector3(); V4 = new THREE.Vector3(); QQ = new THREE.Quaternion(); QQ2 = new THREE.Quaternion(); M4 = new THREE.Matrix4(); EU = new THREE.Euler();
  G.r = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: G.q.aa, powerPreference: 'high-performance', stencil: false });
  G.r.outputEncoding = THREE.sRGBEncoding; G.r.toneMapping = THREE.ACESFilmicToneMapping; G.r.toneMappingExposure = 1.05;
  G.r.shadowMap.enabled = !!G.q.shadow; G.r.shadowMap.type = THREE.PCFSoftShadowMap;
  G.scene = new THREE.Scene();
  G.cam = new THREE.PerspectiveCamera(S.set.fov, 1, .5, G.q.draw * 1.2); G.scene.add(G.cam);
  G.hemi = new THREE.HemisphereLight(0xdfeaff, 0x55606a, .55); G.scene.add(G.hemi);
  G.sun = new THREE.DirectionalLight(0xffffff, 1.6); G.sun.castShadow = !!G.q.shadow; G.scene.add(G.sun); G.scene.add(G.sun.target);
  if (G.q.shadow) shadowSetup();
  G.scale = G.q.dpr;
  resizeGfx(); addEventListener('resize', resizeGfx);
}
function shadowSetup() { G.sun.shadow.mapSize.set(G.q.shadow, G.q.shadow); const c = G.sun.shadow.camera; c.left = -160; c.right = 160; c.top = 160; c.bottom = -160; c.near = 10; c.far = 2000; G.sun.shadow.bias = -.0005; G.sun.shadow.normalBias = .05; }
// the sun's shadow box follows the camera so nearby jets and buildings get shadows
function sunFollow(p) { if (!G.q.shadow || !G.sunDir) return; G.sun.position.copy(p).addScaledVector(G.sunDir, 900); G.sun.target.position.copy(p); }
function setQuality(q, auto) {
  if (!QUALITY[q]) return; S.set.q = q; saveSoon(); G.q = QUALITY[q]; G.scale = G.q.dpr;
  G.r.shadowMap.enabled = !!G.q.shadow; G.sun.castShadow = !!G.q.shadow;
  if (G.sun.shadow.map) { G.sun.shadow.map.dispose(); G.sun.shadow.map = null; }
  if (G.q.shadow) shadowSetup();
  G.cam.far = G.q.draw * 1.2; G.cam.updateProjectionMatrix();
  G.scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
  resizeGfx();
  if (typeof worldQuality === 'function') worldQuality();
  if (typeof fxQuality === 'function') fxQuality();
  if (auto && typeof toast === 'function') toast('Graphics lowered to ' + G.q.name, 'To keep the game smooth. Change it in Settings.');
}
function resizeGfx() {
  const w = innerWidth, h = innerHeight; G.viewW = w; G.viewH = h;
  G.r.setPixelRatio(Math.min(devicePixelRatio || 1, G.scale)); G.r.setSize(w, h, false);
  G.cam.aspect = w / h; G.cam.updateProjectionMatrix();
  const hc = $('hudc'); if (hc) { const d = Math.min(devicePixelRatio || 1, 2); hc.width = w * d; hc.height = h * d; G.hudDpr = d; }
}
// called once a frame while flying with the frame time; steers G.scale and, as a last resort, the quality level
function perfStep(dt) {
  if (!S.set.auto) return;
  const P = G.perf; P.acc += dt; P.n++;
  if (P.acc < 1) return;
  const fps = P.n / P.acc; P.acc = 0; P.n = 0; G.fpsAvg = fps;
  const maxS = Math.min(devicePixelRatio || 1, G.q.dpr);
  if (fps < 52 && G.scale > .55) { G.scale = Math.max(.55, Math.min(G.scale, maxS) - .1); resizeGfx(); P.lowT = 0; }
  else if (fps < 40) { P.lowT++; if (P.lowT >= 4) { P.lowT = 0; const i = QORDER.indexOf(S.set.q); if (i > 0) { P.drops++; setQuality(QORDER[i - 1], true); G.scale = Math.max(.7, G.q.dpr * .8); resizeGfx(); } } }
  else if (fps > 58 && G.scale < maxS) { P.highT++; if (P.highT >= 4) { P.highT = 0; G.scale = Math.min(maxS, G.scale + .1); resizeGfx(); } }
  else { P.lowT = 0; P.highT = 0; }
}
// shared materials: one per colour/kind, so hundreds of meshes share a handful of programs
const MATS = new Map();
function mat(color, o = {}) {
  const key = color + '|' + JSON.stringify(o);
  let m = MATS.get(key); if (m) return m;
  const kind = o.kind || 'std'; const p = Object.assign({ color: new THREE.Color(color) }, o); delete p.kind;
  m = kind === 'basic' ? new THREE.MeshBasicMaterial(p) : kind === 'lambert' ? new THREE.MeshLambertMaterial(p) : new THREE.MeshStandardMaterial(Object.assign({ roughness: .75, metalness: .05 }, p));
  MATS.set(key, m); return m;
}
// a soft round glow texture, shared by sprites (engine glow, projectiles, sparks, sun)
let GLOW_TEX = null;
function glowTex() {
  if (GLOW_TEX) return GLOW_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.85)'); g.addColorStop(.6, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); GLOW_TEX = new THREE.CanvasTexture(c); return GLOW_TEX;
}
// a soft puff texture for smoke, dust and clouds
let PUFF_TEX = null;
function puffTex() {
  if (PUFF_TEX) return PUFF_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const r = rng(7);
  for (let i = 0; i < 22; i++) { const px = 64 + r.r(-26, 26), py = 64 + r.r(-22, 22), rad = r.r(18, 36), g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  PUFF_TEX = new THREE.CanvasTexture(c); return PUFF_TEX;
}
