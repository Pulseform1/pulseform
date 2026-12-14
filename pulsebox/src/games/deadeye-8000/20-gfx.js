/* ---------- three.js: renderer, quality, worlds ---------- */
let THREE = null;
const G = { r: null, scene: null, cam: null, world: null, dyn: [], q: null, env: null, sun: null, hemi: null, wx: null, t: 0, sky: null, viewW: 1, viewH: 1 };
const QUALITY = {
  low: { dpr: 1, shadow: 0, aa: false, props: .45, parts: .35, wx: .4 },
  medium: { dpr: 1.5, shadow: 1024, aa: false, props: .75, parts: .7, wx: .7 },
  high: { dpr: 2, shadow: 2048, aa: true, props: 1, parts: 1, wx: 1 },
  ultra: { dpr: 2.5, shadow: 4096, aa: true, props: 1.3, parts: 1.4, wx: 1.4 },
};
function loadThree(onProg) {
  return new Promise((ok, fail) => {
    if (window.THREE) { THREE = window.THREE; return ok(); }
    const urls = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'];
    let i = 0;
    const next = () => { if (i >= urls.length) return fail(new Error('three.js could not load')); const s = document.createElement('script'); s.src = urls[i++]; s.onload = () => { THREE = window.THREE; ok(); }; s.onerror = next; document.head.appendChild(s); onProg && onProg(.3 + i * .2); };
    next();
  });
}
function initGfx() {
  G.q = QUALITY[S.set.q] || QUALITY.high;
  const cv = $('gl');
  G.r = new THREE.WebGLRenderer({ canvas: cv, antialias: G.q.aa, powerPreference: 'high-performance' });
  G.r.outputEncoding = THREE.sRGBEncoding; G.r.toneMapping = THREE.NoToneMapping;   // cartoon: keep the colours bright and true
  G.r.shadowMap.enabled = !!G.q.shadow; G.r.shadowMap.type = THREE.PCFSoftShadowMap;
  G.scene = new THREE.Scene();
  G.cam = new THREE.PerspectiveCamera(62, 1, .3, 4000); G.scene.add(G.cam);
  G.hemi = new THREE.HemisphereLight(0xffffff, 0x445566, .6); G.scene.add(G.hemi);
  G.sun = new THREE.DirectionalLight(0xffffff, 1.4); G.sun.castShadow = !!G.q.shadow; G.scene.add(G.sun); G.scene.add(G.sun.target);
  if (G.q.shadow) { G.sun.shadow.mapSize.set(G.q.shadow, G.q.shadow); const c = G.sun.shadow.camera; c.left = -90; c.right = 90; c.top = 90; c.bottom = -90; c.near = 10; c.far = 600; G.sun.shadow.bias = -.0006; G.sun.shadow.normalBias = .04; }
  G.pmrem = new THREE.PMREMGenerator(G.r);
  resizeGfx(); addEventListener('resize', resizeGfx);
}
function setQuality(q) { S.set.q = q; save(); G.q = QUALITY[q]; resizeGfx(); G.r.shadowMap.enabled = !!G.q.shadow; G.sun.castShadow = !!G.q.shadow; if (G.q.shadow) { G.sun.shadow.map && G.sun.shadow.map.dispose(); G.sun.shadow.map = null; G.sun.shadow.mapSize.set(G.q.shadow, G.q.shadow); } G.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
function resizeGfx() {
  const w = innerWidth, h = innerHeight; G.viewW = w; G.viewH = h;
  G.r.setPixelRatio(Math.min(devicePixelRatio || 1, G.q.dpr)); G.r.setSize(w, h, false);
  G.cam.aspect = w / h; G.cam.updateProjectionMatrix();
  const fx = $('fx'), dp = Math.min(devicePixelRatio || 1, 2); fx.width = w * dp; fx.height = h * dp; FX2.dpr = dp;
}
/* ---------- shared materials and geometries ---------- */
const MATS = new Map(), GEOS = {};
// cartoon look: everything in the world uses toon shading (three flat bands of light). Colours pass through the level's
// "look" while its world is being built, so the same props come out in a different palette from level to level.
let TOON_GRAD = null;
function toonGrad() {
  if (TOON_GRAD) return TOON_GRAD;
  const d = new Uint8Array([105, 105, 105, 255, 180, 180, 180, 255, 255, 255, 255, 255]);
  TOON_GRAD = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); TOON_GRAD.minFilter = TOON_GRAD.magFilter = THREE.NearestFilter; TOON_GRAD.generateMipmaps = false; TOON_GRAD.needsUpdate = true;
  return TOON_GRAD;
}
const TOON_SKIP = { roughness: 1, metalness: 1, envMapIntensity: 1, clearcoat: 1, clearcoatRoughness: 1, std: 1 };
let MAT_STD = false;   // the dark studio scenes (gear showroom, headquarters) keep shiny realistic materials
function mat(col, o = {}) {
  if (MAT_STD && !o.std) o = Object.assign({ std: true }, o);
  if (LOOK.on && !o.emissive) col = tintCol(col);
  const key = col + JSON.stringify(o); if (MATS.has(key)) return MATS.get(key);
  let m;
  if (o.std) { const p = Object.assign({ color: new THREE.Color(col), roughness: .7, metalness: .05 }, o); delete p.std; m = new THREE.MeshStandardMaterial(p); }
  else { const p = { color: new THREE.Color(col), gradientMap: toonGrad() }; for (const k in o) if (!TOON_SKIP[k]) p[k] = o[k]; m = new THREE.MeshToonMaterial(p); }
  MATS.set(key, m); return m;
}
function glowMat(col, k = 1.6) { return mat(col, { emissive: new THREE.Color(col), emissiveIntensity: k, roughness: .4 }); }
function geo(k) {
  if (GEOS[k]) return GEOS[k];
  const g = { box: () => new THREE.BoxGeometry(1, 1, 1), cyl: () => new THREE.CylinderGeometry(.5, .5, 1, 18), cyl8: () => new THREE.CylinderGeometry(.5, .5, 1, 8), cone: () => new THREE.ConeGeometry(.5, 1, 18), cone6: () => new THREE.ConeGeometry(.5, 1, 6), cone4: () => new THREE.ConeGeometry(.71, 1, 4).rotateY(PI / 4),
    sph: () => new THREE.SphereGeometry(.5, 22, 16), sphLo: () => new THREE.SphereGeometry(.5, 10, 8), sphXs: () => new THREE.SphereGeometry(.5, 7, 5), sphMd: () => new THREE.SphereGeometry(.5, 14, 9), ico: () => new THREE.IcosahedronGeometry(.5, 0), oct: () => new THREE.OctahedronGeometry(.5, 0), tor: () => new THREE.TorusGeometry(.5, .08, 10, 32),
    plane: () => new THREE.PlaneGeometry(1, 1), dod: () => new THREE.DodecahedronGeometry(.5, 0), capsule: () => { const g = new THREE.CylinderGeometry(.5, .5, 1, 14); return g; } }[k];
  return GEOS[k] = g();
}
// one mesh: shape, colour or material, position, scale, rotation
function M(g, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(typeof g === 'string' ? geo(g) : g, typeof m === 'string' ? mat(m) : m);
  o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); return o;
}
// many copies of one shape: list of [x, y, z, sx, sy, sz, ry, colour?]
function inst(g, m, list, shadow = true, ol = true) {
  if (!list.length) return null;
  const im = new THREE.InstancedMesh(geo(g), typeof m === 'string' ? mat(m) : m, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.scale.set(q[3], q[4], q[5]); o.rotation.set(q[8] || 0, q[6] || 0, q[9] || 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(q[7] ? (LOOK.on ? tintCol(q[7]) : q[7]) : '#ffffff')); });   // always coloured (white if none): r128 breaks when a shared material has coloured and uncoloured instanced meshes
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = shadow; im.receiveShadow = true;
  const mt = im.material;
  if (ol && LOOK.on && LOOK.outline && typeof g === 'string' && list.length <= 900 && mt.isMeshToonMaterial && !mt.transparent && mt.fog !== false && !(mt.emissive && mt.emissive.getHex() && mt.emissiveIntensity > .6)) { const grp_ = new THREE.Group(); grp_.add(im); grp_.add(outlineInst(im, list, g)); return grp_; }
  return im;
}
/* ---------- props made of several shapes ----------
   bake() joins primitive shapes into one geometry with vertex colours, so a whole prop (a wrecked car, a barrel, a lamp post)
   is a single instanced draw. parts: [shape, colour, x, y, z, sx, sy, sz, rx, ry, rz]. The outline copy grows every part about
   its own centre, like the outlines on the rest of the scenery. */
let BAKED = {};
const ZERO_M = new Float32Array(16);
function bake(key, parts, ol) {
  const k = key + (ol ? '|ol' : '') + '|' + (LOOK.on && LOOK.mood ? LOOK.mood.id : '');
  if (BAKED[k]) return BAKED[k];
  const pos = [], nor = [], col = [], o = new THREE.Object3D(), c = new THREE.Color(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  for (const p of parts) {
    const g0 = geo(p[0]), g = g0.index ? g0.toNonIndexed() : g0, f = ol ? 1.07 : 1, pad = ol ? .05 : 0;
    o.position.set(p[2] || 0, p[3] || 0, p[4] || 0); o.scale.set((p[5] == null ? 1 : p[5]) * f + pad, (p[6] == null ? 1 : p[6]) * f + pad, (p[7] == null ? 1 : p[7]) * f + pad); o.rotation.set(p[8] || 0, p[9] || 0, p[10] || 0); o.updateMatrix(); nm.getNormalMatrix(o.matrix);
    const pa = g.attributes.position, na = g.attributes.normal; c.set(LOOK.on ? tintCol(p[1]) : p[1]);
    for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrix); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
    if (g !== g0) g.dispose();
  }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  bg.computeBoundingSphere(); return BAKED[k] = bg;
}
// one instanced mesh (and its outline) per part; every part has one row per object (null = that object has no such part), so when
// the sight-line check removes an object from one part it goes from all of them (no rooftop units left floating in the air)
function setRows(im, list, tint) {
  const d = new THREE.Object3D(), c = new THREE.Color(), anyCol = tint;   // always coloured: a material shared by instanced meshes with and without colours breaks r128
  list.forEach((q, i) => { if (!q) { im.instanceMatrix.array.set(ZERO_M, i * 16); return; } d.position.set(q[0], q[1], q[2]); d.scale.set(q[3], q[4], q[5]); d.rotation.set(q[8] || 0, q[6] || 0, q[9] || 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
    if (anyCol) im.setColorAt(i, c.set(q[7] ? (LOOK.on ? tintCol(q[7]) : q[7]) : '#ffffff')); });
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
}
function olRows(list) { return list.map(q => q && [q[0], q[1], q[2], q[3] * 1.05 + .12, q[4] * 1.05 + .12, q[5] * 1.05 + .12, q[6], null, q[8], q[9]]); }
function outlineMat() { return OUTLINE_MAT || (OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: '#141821', side: THREE.BackSide })); }
// parts: [{ g: shape name or baked key, parts?: bake parts, m: material or colour, list, shadow, ol }]
function instGroup(parts) {
  const n = parts[0].list.length; if (!n) return null; const grp_ = new THREE.Group();
  for (const p of parts) {
    const baked = !!p.parts, gm = baked ? bake(p.g, p.parts) : geo(p.g), m = typeof p.m === 'string' ? mat(p.m, baked ? { vertexColors: true, name: 'ig' } : { name: 'ig' }) : (p.m || mat('#ffffff', { vertexColors: true, name: 'ig' }));
    const im = new THREE.InstancedMesh(gm, m, n); setRows(im, p.list, true); im.castShadow = p.shadow !== false; im.receiveShadow = p.shadow !== false; grp_.add(im); p.im = im;
    const glow = m.emissive && m.emissive.getHex() && m.emissiveIntensity > .6;
    if (p.ol !== false && LOOK.on && LOOK.outline && !m.transparent && !glow) { const o = new THREE.InstancedMesh(baked ? bake(p.g, p.parts, true) : gm, outlineMat(), n); setRows(o, baked ? p.list : olRows(p.list), false); o.castShadow = false; o.userData.ol = 1; o.raycast = () => {}; grp_.add(o); }
  }
  G.world.add(grp_); return grp_;
}
/* ---------- canvas textures ---------- */
const TEX = {};
function canvasTex(key, w, h, draw, rep) {
  if (TEX[key]) return TEX[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return TEX[key] = t;
}
// building walls: light plaster with rounded windows (the instance colour tints the wall); at night the windows glow
const windowTex = (lit, short) => canvasTex('win' + lit + (short ? 's' : ''), 64, short ? 40 : 128, (g, w, h) => {
  g.fillStyle = lit ? '#2a2f44' : '#ffffff'; g.fillRect(0, 0, w, h); const r = rng(lit ? 7 : 3);
  for (let y = 6; y < h - 8; y += 16) for (let x = 6; x < w - 8; x += 14) {
    const on = r() < (lit ? .55 : .25);
    g.fillStyle = lit ? (on ? ['#ffe08a', '#ffd06a', '#fff3c0'][r.i(0, 2)] : '#1a1e30') : (on ? '#bfe6ff' : '#6aa8d8');
    g.beginPath(); g.moveTo(x + 2, y); g.arcTo(x + 8, y, x + 8, y + 10, 2); g.arcTo(x + 8, y + 10, x, y + 10, 2); g.arcTo(x, y + 10, x, y, 2); g.arcTo(x, y, x + 8, y, 2); g.fill();
    if (!lit) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x + 1.5, y + 1.5, 2, 5); }
  }
  g.fillStyle = lit ? 'rgba(0,0,0,.25)' : 'rgba(0,0,0,.08)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2);
});
const panelTex = () => canvasTex('panel', 128, 128, (g, w, h) => { g.fillStyle = '#c8ccd4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,46,60,.35)'; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } g.fillStyle = 'rgba(40,46,60,.3)'; for (const [x, y] of [[8, 8], [56, 8], [8, 56], [56, 56], [72, 8], [120, 8], [72, 56], [120, 56], [8, 72], [56, 72], [8, 120], [56, 120], [72, 72], [120, 72], [72, 120], [120, 120]]) { g.beginPath(); g.arc(x, y, 2.5, 0, TAU); g.fill(); } }, [40, 40]);
const gridTex = (col) => canvasTex('grid' + col, 128, 128, (g, w, h) => { g.fillStyle = '#0b0618'; g.fillRect(0, 0, w, h); g.strokeStyle = col; g.lineWidth = 3; g.shadowColor = col; g.shadowBlur = 8; g.strokeRect(1, 1, w - 2, h - 2); }, [120, 120]);
// ground: no grain, just big soft patches of a lighter and darker shade (cartoon grass, sand, snow, rock)
const noiseTex = (key, base, var_, rep = 60) => canvasTex('n' + key, 256, 256, (g, w, h) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const r = rng(hash32(key));
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, rad = 20 + r() * 50, dark = r() < .55, a = (.08 + r() * .1) * Math.min(1, var_ * 4);
    for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad); gr.addColorStop(0, dark ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 1.6})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2); } }
}, [rep / 4, rep / 4]);
/* ---------- the sky: gradient dome with sun glow, stars at night ---------- */
function makeSky(top, hor, sunDir, night, space) {
  const g = new THREE.SphereGeometry(1800, 32, 16);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, hor: { value: new THREE.Color(hor) }, sd: { value: sunDir.clone().normalize() }, night: { value: night ? 1 : 0 } },
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sd; uniform float night; varying vec3 vp; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }\n' +
      'void main(){ float y = clamp(vp.y, -0.2, 1.0); vec3 c = mix(hor, top, pow(max(y,0.0), 0.6)); float s = max(dot(vp, sd), 0.0); c += vec3(1.0,0.85,0.6) * (pow(s, 280.0) * 1.6 + pow(s, 12.0) * 0.25) * (1.0 - night * 0.7);\n' +
      ' if (night > 0.5) { vec3 q = floor(vp * 420.0); float st = step(0.9975, h(q)); c += vec3(st) * smoothstep(0.0, 0.25, y) * 0.9; }\n gl_FragColor = vec4(c, 1.0); }' });
  const o = new THREE.Mesh(g, m); o.renderOrder = -10; return o;
}
/* ---------- weather particles ---------- */
function makeWeather(kind, col) {
  if (kind === 'clear') return null;
  const n = Math.round({ rain: 2200, snow: 1600, dust: 900, ash: 900, fog: 0, steam: 500, bubbles: 700 }[kind] * G.q.wx); if (!n) return null;
  const pos = new Float32Array(n * 3), r = rng(5);
  for (let i = 0; i < n; i++) { pos[i * 3] = r.r(-60, 60); pos[i * 3 + 1] = r.r(-10, 50); pos[i * 3 + 2] = r.r(-90, 10); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = { rain: '#bcd4ff', snow: '#ffffff', dust: '#e8c890', ash: '#5a4a44', steam: '#e8f4ff', bubbles: '#bff8ff' }[kind];
  const sz = { rain: .12, snow: .3, dust: .25, ash: .22, steam: .9, bubbles: .3 }[kind];
  const m = new THREE.PointsMaterial({ color: c, size: sz, transparent: true, opacity: kind === 'steam' ? .25 : .8, depthWrite: false, sizeAttenuation: true });
  const p = new THREE.Points(g, m); p.userData = { kind, n, sp: { rain: 38, snow: 2.4, dust: 1.2, ash: 1.5, steam: -1.5, bubbles: -2.4 }[kind] }; p.frustumCulled = false;
  return p;
}
function stepWeather(dt) {
  const p = G.wx; if (!p) return; const a = p.geometry.attributes.position.array, u = p.userData, wind = (PLAY && PLAY.L && PLAY.L.mods.wind) || (u.kind === 'dust' ? 6 : .6);
  for (let i = 0; i < u.n; i++) { const k = i * 3; a[k + 1] -= u.sp * dt * (u.kind === 'rain' ? 1 : (.6 + (i % 7) / 7)); a[k] += wind * dt * (u.kind === 'rain' ? .3 : 1) + (u.kind === 'snow' ? Math.sin(G.t + i) * dt * .6 : 0);
    if (a[k + 1] < -10) a[k + 1] += 60; if (a[k + 1] > 50) a[k + 1] -= 60; if (a[k] > 60) a[k] -= 120; if (a[k] < -60) a[k] += 120; }
  p.geometry.attributes.position.needsUpdate = true; p.position.copy(G.cam.position);
}
/* ---------- worlds ----------
   buildWorld(L) clears the old world and builds this level's: sky, light for the time of day, fog for the weather, the ground and
   the scenery set, laid out from the level's seed (the same level always looks the same). */
function clearWorld() {
  if (G.world) { G.scene.remove(G.world); G.world.traverse(o => { if (o.geometry && !Object.values(GEOS).includes(o.geometry)) o.geometry.dispose(); }); }
  if (G.wx) { G.scene.remove(G.wx); G.wx.geometry.dispose(); G.wx = null; }
  G.dyn = []; G.world = new THREE.Group(); G.scene.add(G.world); BAKED = {}; TPIPS.length = 0;
}
const TIME_LIGHT = {
  day: { sun: '#fff4e0', k: 1.55, hemiK: .65, el: .95, exp: 1.05 }, sunset: { sun: '#ffb070', k: 1.25, hemiK: .5, el: .22, exp: 1.0 },
  dawn: { sun: '#ffd0c0', k: 1.1, hemiK: .55, el: .3, exp: 1.0 }, night: { sun: '#9fb8ff', k: .55, hemiK: .32, el: .7, exp: 1.15 },
};
function buildWorld(L) {
  clearWorld(); MAT_STD = false; G.r.toneMapping = THREE.NoToneMapping;
  const W = WBY[L.world], T = TIME_LIGHT[L.time] || TIME_LIGHT.day, r = rng(L.seed ^ 0x9e37), q = G.q.props;
  makeLook(L, W);
  let top = tintSky(W.sky[0]), hor = tintSky(W.sky[1]);
  if (L.time === 'sunset') { top = mixCol(top, '#3a2a6a', .45); hor = mixCol(hor, '#ff9a5a', .6); }
  if (L.time === 'dawn') { top = mixCol(top, '#5a6ab0', .3); hor = mixCol(hor, '#ffc8b0', .5); }
  if (L.time === 'night' && !W.night) { top = mixCol(top, '#0a1430', .78); hor = mixCol(hor, '#2a3a60', .7); }
  const sunDir = new THREE.Vector3(-.5, T.el, .7).normalize();   // behind the shooter, so the field is lit from the front
  if (!W.indoor) { G.sky = makeSky(top, hor, sunDir, L.time === 'night' || W.night, W.space); G.world.add(G.sky); }
  const baseFog = W.indoor ? W.fog : mixCol(tintSky(W.fog), hor, .35);
  G.scene.background = new THREE.Color(W.indoor ? W.fog : hor);
  const fogCol = W.indoor ? W.fog : (L.time === 'night' && !W.night ? mixCol(baseFog, '#1a2440', .7) : L.time === 'sunset' ? mixCol(baseFog, '#ff9a6a', .35) : baseFog);
  const fd = { fog: .008, dust: .0065, steam: .006, ash: .006, rain: .004, snow: .0045, bubbles: .0055 }[L.wx] || (W.indoor ? .004 : .0019);
  G.scene.fog = new THREE.FogExp2(fogCol, fd * (W.space ? .3 : 1) * cl(110 / L.dist[1], .22, 1));   // thinner on long-range levels so the far targets still show
  G.sun.color.set(T.sun); G.sun.intensity = T.k * (W.indoor ? .6 : 1) * .55; G.sun.position.copy(sunDir).multiplyScalar(300).add(new THREE.Vector3(0, 0, -120)); G.sun.target.position.set(0, 0, -110);
  G.hemi.color.set(mixCol(top, '#ffffff', .6)); G.hemi.groundColor.set(mixCol(W.ground, '#ffffff', .3)); G.hemi.intensity = T.hemiK * .75 + .1 + (W.indoor ? .2 : 0);
  G.r.toneMappingExposure = T.exp;
  // reflections for the shiny blasters: an environment map rendered from a small copy of this sky
  makeEnvMap(top, hor, W.a);
  LOOK.on = true;
  try {
    const vf = (VARIANTS[W.props] || [])[LOOK.v], B = vf || WORLD_BUILD[W.props] || WORLD_BUILD.city; B(L, r, q, W);
    decorateWorld(L, LOOK.r, W);
    if (L.champ) buildStadium(L, r, W);
    if (LOOK.outline && G.perch) outlineObj(G.perch, 1.03);
  } finally { LOOK.on = false; }
  G.wx = makeWeather(L.wx); if (G.wx) G.scene.add(G.wx);
}
function mixCol(a, b, k) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(); }
function makeEnvMap(top, hor, acc) {
  const sc = new THREE.Scene(); sc.add(makeSky(top, hor, new THREE.Vector3(-.4, .6, -1), false, false));
  const p = M('box', new THREE.MeshBasicMaterial({ color: acc }), 0, 300, -900, 900, 120, 10); sc.add(p);
  const p2 = M('box', new THREE.MeshBasicMaterial({ color: '#ffffff' }), 900, 200, 0, 10, 200, 600); sc.add(p2);
  if (G.envRT) G.envRT.dispose(); else if (G.env) G.env.dispose();
  G.envRT = G.pmrem.fromScene(sc, .04); G.env = G.envRT.texture; G.scene.environment = G.env;
  sc.traverse(o => { if (o.geometry && !Object.values(GEOS).includes(o.geometry)) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); });
}
// the ground: one big plane, its vertices tinted in broad soft patches (lighter, darker, drier) so it never reads as one flat colour
function vnoise(x, y, seed) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, h = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7 + seed * 74.7) * 43758.5453; return n - Math.floor(n); }, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lp(lp(h(xi, yi), h(xi + 1, yi), u), lp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); }
function groundGeo(size, seed, amt = 1) {
  const n = Math.round(40 + 40 * G.q.props), g = new THREE.PlaneGeometry(size, size, n, n), pa = g.attributes.position, col = new Float32Array(pa.count * 3);
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), b = vnoise(x / 140, y / 140, seed) * .65 + vnoise(x / 45, y / 45, seed + 3) * .35, dry = vnoise(x / 260 + 9, y / 260, seed + 7);
    const k = 1 - amt * (.2 * (1 - b) + .06), w = amt * (dry - .5) * .14; col[i * 3] = cl(k + w, 0, 1); col[i * 3 + 1] = cl(k + w * .4, 0, 1); col[i * 3 + 2] = cl(k - w * .8, 0, 1); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
const ground = (col, mapTex, size = 3000, amt = 1) => { const g = M(groundGeo(size, hash32(col) % 97, amt), mapTex ? mat(col, { map: mapTex, roughness: .9, vertexColors: true }) : mat(col, { roughness: .95, vertexColors: true }), 0, 0, -400, 1, 1, 1, -PI / 2); g.receiveShadow = true; return g; };
// spots for scenery: anywhere in front of the perch except the firing lanes near targets
function propSpots(L, r, n, minR = 40, maxR = 700, avoid = 9) {
  const out = []; let guard = 0;
  while (out.length < n && guard++ < n * 6) { const a = r.r(-1.35, 1.35), d = r.r(minR, maxR), x = Math.sin(a) * d, z = -Math.cos(a) * d;
    if (L.targets.some(t => Math.hypot(t.x - x, t.z - z) < avoid) || L.gens.some(t => Math.hypot(t.x - x, t.z - z) < 14) || L.walls.some(t => Math.hypot(t.x - x, t.z - z) < 12) || L.mirrors.some(t => Math.hypot(t.x - x, t.z - z) < 10)) continue;
    out.push([x, z, d]); }
  return out;
}
const anim = (o, f) => { o.userData.step = f; G.dyn.push(o); return o; };
const WORLD_BUILD = {
  city(L, r, q, W) {
    const night = L.time === 'night'; G.world.add(ground('#4a515c', noiseTex('asph', '#4d5560', .25, 80)));
    // streets: dark asphalt with pale kerbs and dashed centre lines leading away
    const dash = [], kerb = [];
    for (let i = -2; i <= 2; i++) { G.world.add(M('box', '#2c3138', i * 60, .05, -500, 14, .1, 1000)); for (const s of [-1, 1]) kerb.push([i * 60 + s * 7.6, .12, -500, 1.2, .24, 1000]);
      for (let z = -14; z > -720; z -= 12) dash.push([i * 60, .11, z, .35, .02, 5]); }
    G.world.add(inst('box', '#e8e4d8', dash, false, false)); G.world.add(inst('box', '#8a909a', kerb, false, false));
    // close to the perch the blocks are low (you look down on their roofs); the towers stand further out, so they never crowd the view
    const tall = [], low = []; propSpots(L, r, Math.round(160 * q), 50, 900, 14).forEach(([x, z, d]) => { if (Math.abs(x - Math.round(x / 60) * 60) < 15 && Math.abs(x) < 150) return;   // keep the streets open
      const ry = r.r(0, 3), c = r.pick(['#8a9bb0', '#a8b4c4', '#6a7a90', '#c8ccd4', '#5a6878', '#b8a898', '#c8b8a8']);
      if (d < 150) { const h = r.r(4, Math.max(6, L.perchH - 3)), w = r.r(10, 18); low.push([x, h / 2, z, w, h, r.r(10, 18), r.pick([0, PI / 2]) + r.r(-.08, .08), c]); }
      else { const h = r.r(20, 70 + d * .12), w = r.r(10, 24); tall.push([x, h / 2, z, w, h, r.r(10, 24), ry, c]); } });
    const bm = (short) => mat('#ffffff', { map: windowTex(night, short), emissiveMap: night ? windowTex(true, short) : null, emissive: new THREE.Color(night ? '#ffffff' : '#000000'), emissiveIntensity: night ? .9 : 0, roughness: .35, metalness: .4 });
    const beacons = tall.map((b, i) => i % 7 === 0 ? [b[0], b[4] + 5, b[2], 1.2, 1.2, 1.2] : null);
    const tp = [{ g: 'box', m: bm(false), list: tall }, { g: 'box', m: '#3a4250', list: tall.map((b, i) => i % 3 === 0 ? [b[0], b[4] + 2, b[2], b[3] * .6, 4, b[5] * .6, b[6]] : null) },
      { g: 'sphLo', m: glowMat('#ff3b3b', 3), list: beacons, shadow: false }];
    if (instGroup(tp)) anim(tp[2].im, (o, t) => o.visible = Math.sin(t * 3) > 0);
    // rooftops seen from above: a parapet, air-con boxes and the odd water tank
    instGroup([{ g: 'box', m: bm(true), list: low }, { g: 'box', m: '#6a707a', list: low.map(b => [b[0], b[4] + .3, b[2], b[3] + .4, .6, b[5] + .4, b[6]]) },
      { g: 'box', m: '#9aa2ac', list: low.map((b, i) => [b[0] + Math.cos(b[6]) * b[3] * .2, b[4] + 1.2, b[2] - Math.sin(b[6]) * b[3] * .2, 2.4, 1.6, 2, b[6]]) },
      { g: 'cyl8', m: '#8a5a3a', list: low.map((b, i) => i % 3 === 0 ? [b[0] - Math.cos(b[6]) * b[3] * .25, b[4] + 2.6, b[2] + Math.sin(b[6]) * b[3] * .25, 2.6, 3.6, 2.6] : null) }]);
    const tr = []; for (let z = -40; z > -700; z -= 26) for (const s of [-1, 1]) if (r.chance(.8 * q + .2)) tr.push([s * r.r(30, 34), 0, z]);
    instGroup([{ g: 'cyl8', m: '#5a4030', list: tr.map(t => [t[0], 2, t[2], .6, 4, .6]) }, { g: 'sphLo', m: '#3f7a3a', list: tr.map(t => [t[0], 6, t[2], 5, 5.5, 5]) }]);
    addPerch(L, '#5a6270', 'roof');
  },
  snow(L, r, q, W) {
    G.world.add(ground('#dfe8f2', noiseTex('snow', '#eef4fb', .2, 50), 3000, 1.3));
    const mt = []; for (let i = 0; i < 26; i++) { const a = r.r(-1.5, 1.5), d = r.r(600, 1100); mt.push([Math.sin(a) * d, 0, -Math.cos(a) * d, r.r(200, 420), r.r(180, 380), r.r(200, 420), r.r(0, 3)]); }
    G.world.add(inst('cone6', '#9eaec6', mt.map(m => [m[0], m[4] / 2, m[2], m[3], m[4], m[5], m[6]]), false));
    G.world.add(inst('cone6', '#ffffff', mt.map(m => [m[0], m[4] * .82, m[2], m[3] * .38, m[4] * .36, m[5] * .38, m[6]]), false));
    const pines = propSpots(L, r, Math.round(260 * q), 30, 600, 7);
    const ps = pines.map(() => r.r(.8, 1.5));
    instGroup([{ g: 'cyl8', m: '#4a3424', list: pines.map(([x, z], i) => [x, 1.5 * ps[i], z, .7 * ps[i], 3 * ps[i], .7 * ps[i]]) }, { g: 'cone', m: '#2f5a44', list: pines.map(([x, z], i) => [x, 7.5 * ps[i], z, 6 * ps[i], 11 * ps[i], 6 * ps[i]]) },
      { g: 'cone', m: '#f4f8ff', list: pines.map(([x, z], i) => [x, 11.6 * ps[i], z, 3.3 * ps[i], 3.6 * ps[i], 3.3 * ps[i]]) }]);
    // wind turbines turning on the ridges
    for (let i = 0; i < Math.round(5 * q) + 1; i++) { const x = r.r(-300, 300), z = -r.r(300, 600), g = new THREE.Group(); g.position.set(x, 0, z);
      g.add(M('cyl', '#e8eef5', 0, 30, 0, 2.2, 60, 2.2)); const rot = new THREE.Group(); rot.position.set(0, 60, 1.6); for (let k = 0; k < 3; k++) rot.add(M('box', '#ffffff', 0, 0, 0, 1.6, 26, .4, 0, 0, k * TAU / 3).translateY(13)); g.add(rot); anim(rot, (o, t, dt) => o.rotation.z += dt * .8); G.world.add(g); }
    addPerch(L, '#6a7a8c', 'ledge');
  },
  desert(L, r, q, W) {
    G.world.add(ground('#e0b77a', noiseTex('sand', '#e0b77a', .15, 70)));
    const dunes = []; for (let i = 0; i < Math.round(60 * q) + 10; i++) { const a = r.r(-1.4, 1.4), d = r.r(120, 900); dunes.push([Math.sin(a) * d, -8, -Math.cos(a) * d, r.r(60, 160), r.r(20, 46), r.r(40, 110), r.r(0, 3), r.pick(['#e8c088', '#d8a868', '#f0cc90'])]); }
    G.world.add(inst('sphMd', '#e0b77a', dunes, false));
    // research site: domes, radar dishes, solar panels
    propSpots(L, r, Math.round(14 * q) + 4, 60, 500, 16).forEach(([x, z]) => { const s = r.r(6, 14); G.world.add(M('sph', mat('#f4f0e8', { metalness: .3, roughness: .3 }), x, 0, z, s * 2, s * 1.4, s * 2)); G.world.add(M('box', '#c8c0b0', x + s, 1.5, z, 4, 3, 3)); });
    for (let i = 0; i < Math.round(4 * q) + 1; i++) { const x = r.r(-200, 200), z = -r.r(150, 450), g = new THREE.Group(); g.position.set(x, 0, z); g.add(M('cyl', '#9a9488', 0, 6, 0, 1.4, 12, 1.4));
      const dish = new THREE.Group(); dish.position.y = 13; dish.add(M('sph', mat('#e8e8e0', { metalness: .5, roughness: .3, side: THREE.DoubleSide }), 0, 0, 0, 12, 5, 12, PI / 2.5)); g.add(dish); anim(dish, (o, t) => o.rotation.y = t * .25 + x); G.world.add(g); }
    const sp = propSpots(L, r, Math.round(40 * q), 40, 400, 8); G.world.add(inst('box', mat('#203a6a', { metalness: .8, roughness: .2 }), sp.map(([x, z]) => [x, 1.4, z, 6, .25, 3.4, r.r(0, 1), null, -.5])));
    G.world.add(inst('dod', '#b8865a', propSpots(L, r, Math.round(70 * q), 30, 600, 6).map(([x, z]) => { const s = r.r(2, 7); return [x, s * .3, z, s, s * .7, s, r.r(0, 3)]; })));
    addPerch(L, '#a88a60', 'tower');
  },
  tropic(L, r, q, W) {
    G.world.add(waterPlane('#1fa0c8', '#7fe8f0'));
    const isl = []; G.world.add(M('cyl', mat('#f3dfa6', { roughness: .95 }), 0, -1.95, -L.dist[1] * .6, L.dist[1] * 2.2, 4, L.dist[1] * 1.7));   // the main island: flat sand the whole field stands on
    for (let i = 0; i < 9; i++) { const a = r.r(-1.3, 1.3), d = r.r(L.dist[1] + 150, L.dist[1] + 700); isl.push([Math.sin(a) * d, -2, -Math.cos(a) * d, r.r(60, 180), 5, r.r(60, 160)]); }
    G.world.add(inst('sph', '#f3dfa6', isl.map(i => [i[0], i[1], i[2], i[3], i[4] * 2, i[5]]), false));
    G.world.add(inst('sph', '#4aa04a', isl.slice(1).map(i => [i[0], i[1] + 3, i[2], i[3] * .7, i[4] * 6, i[5] * .7]), false));
    const palms = propSpots(L, r, Math.round(90 * q), 30, 300, 7).filter(([x, z]) => Math.abs(x) < L.dist[1] * .55);
    palms.forEach(([x, z]) => { const h = r.r(8, 14), lean = r.r(-.25, .25); const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.z = lean; g.add(M('cyl8', '#8a6a44', 0, h / 2, 0, .7, h, .7));
      for (let k = 0; k < 6; k++) g.add(M('box', '#3a9a44', 0, h, 0, 7, .25, 1.6, 0, k * TAU / 6, -.35).translateX(3)); G.world.add(g); });
    addPerch(L, '#9a7a54', 'hut');
  },
  factory(L, r, q, W) {
    G.world.add(ground('#8a8278', noiseTex('conc', '#5a524a', .25, 70)));
    const bl = propSpots(L, r, Math.round(50 * q) + 8, 70, 600, 16).map(([x, z]) => { const h = r.r(10, 26); return [x, h / 2, z, r.r(20, 40), h, r.r(18, 34), r.r(-.2, .2), r.pick(['#c8704a', '#d8a050', '#7a94b8', '#b8b0a0', '#9a5a48'])]; });
    G.world.add(inst('box', mat('#ffffff', { map: panelTex(), roughness: .8, metalness: .3 }), bl));
    // smokestacks with drifting smoke, a crane that swings
    for (let i = 0; i < Math.round(6 * q) + 2; i++) { const x = r.r(-260, 260), z = -r.r(160, 520), h = r.r(40, 70); G.world.add(M('cyl', '#7a5a4a', x, h / 2, z, 5, h, 5)); G.world.add(M('cyl', '#c8b040', x, h - 4, z, 5.3, 2, 5.3));
      for (let k = 0; k < 4; k++) G.world.add(anim(M('sphLo', mat('#9a948c', { transparent: true, opacity: .45, depthWrite: false }), x, h, z, 8, 8, 8), (o, t) => { const u = (t * .15 + k / 4) % 1; o.position.set(x + u * 30, h + u * 40, z); o.scale.setScalar(6 + u * 18); o.material.opacity = .45 * (1 - u); })); }
    const crane = new THREE.Group(); crane.position.set(r.r(-120, 120), 0, -r.r(180, 300)); crane.add(M('box', '#e8b923', 0, 30, 0, 3, 60, 3)); const arm = new THREE.Group(); arm.position.y = 60; arm.add(M('box', '#e8b923', 18, 0, 0, 44, 2.5, 2.5)); crane.add(arm); anim(arm, (o, t) => o.rotation.y = Math.sin(t * .2) * .9); G.world.add(crane);
    G.world.add(inst('cyl', mat('#8a4a2a', { metalness: .6, roughness: .5 }), propSpots(L, r, Math.round(40 * q), 30, 300, 6).map(([x, z]) => [x, 1.2, z, 2, 2.4, 2, 0])));
    addPerch(L, '#6a5a4a', 'catwalk');
  },
  neon(L, r, q, W) {
    G.world.add(ground('#ffffff', gridTex('#ff3df0')));
    const cols = ['#ff3df0', '#37f0ff', '#ffe14a', '#7a5aff'].map(tintCol);
    // towers with three glowing bands: one instanced mesh for the towers and one per band colour (was four meshes per tower)
    const tw = propSpots(L, r, Math.round(70 * q) + 10, 60, 800, 14).map(([x, z]) => { const h = r.r(25, 90), w = r.r(8, 18); return [x, h / 2, z, w, h, w, 0, null, 0, 0, r.i(0, 3)]; });
    const BP = [1, 2, 3].map(k => ['box', '#ffffff', 0, k / 4 - .5, 0, 1.03, .008, 1.03]), parts = [{ g: 'box', m: mat('#1a1238', { emissive: '#000000' }), list: tw }];
    cols.forEach((c, ci) => parts.push({ g: 'neonBands', parts: BP, m: glowMat(c, 2.2), list: tw.map(t => t[10] === ci ? t : null), shadow: false, ol: false }));
    if (instGroup(parts)) anim(parts[1].im, (o, t) => cols.forEach((c, ci) => { parts[ci + 1].m.emissiveIntensity = 1.6 + Math.sin(t * 4 + ci * 1.7) * .8; }));
    // a ring arena with spotlights sweeping
    G.world.add(M('tor', glowMat('#37f0ff', 1.8), 0, .3, -L.dist[1] * .6, L.dist[1] * 1.3, L.dist[1] * 1.3, 30, PI / 2));
    for (let i = 0; i < 4; i++) { const sl = new THREE.SpotLight(cols[i], .7, 400, .25, .6); sl.position.set((i - 1.5) * 60, 50, -20); sl.target.position.set(0, 0, -150); G.world.add(sl); G.world.add(sl.target); anim(sl, (o, t) => o.target.position.set(Math.sin(t * .7 + i) * 90, 0, -150 + Math.cos(t * .5 + i) * 60)); }
    addPerch(L, '#2a1a40', 'neon');
  },
  forest(L, r, q, W) {
    G.world.add(ground('#4f7a3f', noiseTex('grass', '#4f7a3f', .2, 60)));
    const tr = propSpots(L, r, Math.round(380 * q), 25, 700, 6);
    instGroup([{ g: 'cyl8', m: '#5a4030', list: tr.map(([x, z]) => [x, 2.5, z, .9, 5, .9]) }, { g: 'cone', m: '#2f5a2a', list: tr.map(([x, z], i) => { const s = r.r(.9, 1.7); return [x, 9 * s, z, 7 * s, 14 * s, 7 * s, 0, ['#2f5a2a', '#3a6a30', '#28502a'][i % 3]]; }) }]);
    // research cabins and a lookout tower
    propSpots(L, r, Math.round(8 * q) + 2, 60, 300, 14).forEach(([x, z]) => { G.world.add(M('box', '#8a6040', x, 3, z, 10, 6, 8)); G.world.add(M('cone6', '#6a3a2a', x, 8, z, 13, 4, 11, 0, PI / 4)); G.world.add(M('cyl', mat('#c8c8c8', { metalness: .7, roughness: .3 }), x + 4, 8, z, .3, 6, .3)); });
    addPerch(L, '#6a4a30', 'treehouse');
  },
  lab(L, r, q, W) {
    const lr = rng(L.seed ^ 0x1ab), fc = lr.pick(['#c8d4e0', '#9ad0c0', '#e8d0a8', '#b8b0e0', '#e0b0b0', '#a8c8e8', '#d0e0a0']), wc = lr.pick(['#2a3642', '#3a2a48', '#203a38', '#40302a', '#2a3a58']);
    G.world.add(ground(fc, panelTex()));
    // a long hall: walls, ceiling beams, glowing strips, tanks with bubbling liquid
    const len = L.dist[1] + 120, wid = L.dist[1] * 1.2 + 40;
    G.world.add(M('box', wc, -wid / 2, 30, -len / 2, 2, 60, len)); G.world.add(M('box', wc, wid / 2, 30, -len / 2, 2, 60, len));
    G.world.add(M('box', mixCol(wc, '#000000', .3), 0, 60, -len / 2, wid, 2, len)); G.world.add(M('box', wc, 0, 30, -len, wid, 60, 2));
    for (let z = -20; z > -len; z -= 30) { G.world.add(M('box', '#3a4a5a', 0, 58, z, wid, 3, 3)); G.world.add(M('box', glowMat('#37f0ff', 1.6), 0, 56, z, wid * .8, .4, .8)); }
    propSpots(L, r, Math.round(16 * q) + 4, 30, len * .9, 10).filter(([x]) => Math.abs(x) < wid / 2 - 8).forEach(([x, z]) => { G.world.add(M('cyl', mat('#7affd8', { transparent: true, opacity: .45, emissive: new THREE.Color('#2affb0'), emissiveIntensity: .6 }), x, 5, z, 4, 8, 4)); G.world.add(M('cyl', '#3a4a5a', x, .5, z, 4.6, 1, 4.6)); G.world.add(M('cyl', '#3a4a5a', x, 9.5, z, 4.6, 1, 4.6)); });
    const pl = new THREE.PointLight('#37f0ff', .6, 200); pl.position.set(0, 40, -len / 3); G.world.add(pl);
    addPerch(L, '#3a4a5a', 'lab');
  },
  space(L, r, q, W) {
    G.world.add(ground('#ffffff', panelTex(), 1400));
    G.world.add(M('sph', mat('#3a6ab0', { roughness: .8, emissive: new THREE.Color('#0a2040'), emissiveIntensity: .5 }), -500, 260, -1300, 700, 700, 700));
    G.world.add(M('tor', mat('#8a9ab8', { metalness: .6, roughness: .4 }), 0, 140, -900, 900, 900, 160, PI / 2.3));
    propSpots(L, r, Math.round(40 * q) + 6, 60, 600, 14).forEach(([x, z]) => { const h = r.r(8, 30); G.world.add(M('box', mat('#5a6478', { metalness: .7, roughness: .35 }), x, h / 2, z, r.r(8, 18), h, r.r(8, 18))); G.world.add(M('box', glowMat('#8ab4ff', 1.6), x, h + .3, z, 4, .4, 4)); });
    for (let i = 0; i < 6; i++) G.world.add(anim(M('box', mat('#9aa4b8', { metalness: .8, roughness: .3 }), 0, 0, 0, 6, 2, 12), (o, t) => { const a = t * .05 + i; o.position.set(Math.cos(a) * 400, 120 + i * 20, -600 + Math.sin(a) * 200); o.rotation.y = -a; }));
    addPerch(L, '#4a5468', 'deck');
  },
  volcano(L, r, q, W) {
    G.world.add(ground('#2a1c1a', noiseTex('rock', '#2a1c1a', .3, 60)));
    const lava = mat('#ff5a1f', { emissive: new THREE.Color('#ff4a10'), emissiveIntensity: 1.6, roughness: .6 });
    for (let i = 0; i < 5; i++) { const x = r.r(-150, 150); G.world.add(anim(M('box', lava, x, .1, -400, r.r(6, 14), .2, 900, 0, r.r(-.3, .3)), (o, t) => o.material.emissiveIntensity = 1.4 + Math.sin(t * 1.5 + x) * .4)); }
    G.world.add(M('cone6', '#3a2420', 0, 220, -1100, 900, 440, 700)); G.world.add(anim(M('sph', glowMat('#ff7a2a', 2.4), 0, 440, -1100, 160, 40, 120), (o, t) => o.scale.y = 40 + Math.sin(t) * 6));
    G.world.add(inst('dod', '#3a2a28', propSpots(L, r, Math.round(110 * q), 30, 700, 7).map(([x, z]) => { const s = r.r(3, 12); return [x, s * .3, z, s, s * .8, s, r.r(0, 3)]; })));
    const pl = new THREE.PointLight('#ff6a20', .7, 600); pl.position.set(0, 30, -200); G.world.add(pl);
    addPerch(L, '#3a2a28', 'rock');
  },
  sky(L, r, q, W) {
    // floating islands over a sea of clouds
    G.world.add(M('plane', mat('#ffffff', { roughness: 1, transparent: true, opacity: .9 }), 0, -60, -500, 4000, 4000, 1, -PI / 2));
    const cl_ = []; for (let i = 0; i < Math.round(90 * q) + 20; i++) cl_.push([r.r(-900, 900), -50 + r.r(-6, 10), -r.r(0, 1400), r.r(40, 120), r.r(14, 30), r.r(30, 90)]); G.world.add(inst('sph', mat('#ffffff', { roughness: 1 }), cl_, false));
    const main = M('cyl8', '#7ac86a', 0, -3, -L.dist[1] * .55, L.dist[1] * 1.3, 6, L.dist[1] * 1.0); G.world.add(main); G.world.add(M('cone6', '#8a6a4a', 0, -30, -L.dist[1] * .55, L.dist[1] * 1.2, 50, L.dist[1] * .9, PI));
    for (let i = 0; i < 8; i++) { const x = r.r(-500, 500), z = -r.r(300, 1000), y = r.r(10, 120), s = r.r(30, 80), g = new THREE.Group(); g.position.set(x, y, z); g.add(M('cyl8', '#7ac86a', 0, 0, 0, s, 4, s)); g.add(M('cone6', '#8a6a4a', 0, -s * .4, 0, s * .9, s * .8, s * .9, PI)); G.world.add(anim(g, (o, t) => o.position.y = y + Math.sin(t * .3 + i) * 3)); }
    G.world.add(inst('sph', '#ffd0e8', propSpots(L, r, Math.round(50 * q), 30, 250, 7).filter(([x]) => Math.abs(x) < L.dist[1] * .6).map(([x, z]) => [x, 4, z, 6, 6, 6])));
    addPerch(L, '#c8b8a0', 'cloud');
  },
  ocean(L, r, q, W) {
    G.world.add(ground('#1a4a5a', noiseTex('seabed', '#2a5a6a', .25, 50)));
    G.world.add(M('sph', mat('#8affe8', { transparent: true, opacity: .12, side: THREE.BackSide, roughness: .1, metalness: .2 }), 0, 0, -200, 1100, 600, 1100));
    const kelp = propSpots(L, r, Math.round(160 * q), 20, 500, 5); kelp.forEach(([x, z], i) => { const h = r.r(6, 18); G.world.add(anim(M('box', '#2a8a5a', x, h / 2, z, .6, h, .6), (o, t) => o.rotation.z = Math.sin(t + i) * .15)); });
    G.world.add(inst('dod', '#ff7a8a', propSpots(L, r, Math.round(70 * q), 20, 400, 5).map(([x, z], i) => [x, 1, z, 3, 2, 3, i, ['#ff7a8a', '#ffb050', '#c87aff'][i % 3]])));
    for (let i = 0; i < 12; i++) G.world.add(anim(M('box', '#ffd23f', 0, 0, 0, 1.6, .7, .4), (o, t) => { const a = t * .4 + i; o.position.set(Math.cos(a) * (60 + i * 8), 12 + i * 2, -150 + Math.sin(a) * 40); o.rotation.y = -a; }));
    const pl = new THREE.PointLight('#3affd2', .5, 400); pl.position.set(0, 50, -150); G.world.add(pl);
    addPerch(L, '#2a5a6a', 'dome');
  },
};
function waterPlane(c1, c2) {
  const m = new THREE.ShaderMaterial({ fog: true, uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { t: { value: 0 }, a: { value: new THREE.Color(c1) }, b: { value: new THREE.Color(c2) } }),
    vertexShader: 'varying vec2 vu;\n' + THREE.ShaderChunk.fog_pars_vertex + '\nvoid main(){ vu = position.xy; vec4 mvPosition = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mvPosition;\n' + THREE.ShaderChunk.fog_vertex + '\n}',
    fragmentShader: 'uniform float t; uniform vec3 a; uniform vec3 b; varying vec2 vu;\n' + THREE.ShaderChunk.fog_pars_fragment + '\nvoid main(){ float w = sin(vu.x*.05+t)*.5+sin(vu.y*.07-t*1.3)*.5; vec3 c = mix(a, b, .35+.25*w); c += vec3(.9)*smoothstep(.85,1.0,sin(vu.x*.21+vu.y*.17+t*2.0))*.25; gl_FragColor = vec4(c,1.0);\n' + THREE.ShaderChunk.fog_fragment + '\n}' });
  const o = M(new THREE.PlaneGeometry(4000, 4000), m, 0, 0, -500, 1, 1, 1, -PI / 2); anim(o, (o, t) => m.uniforms.t.value = t); return o;
}
// the perch: what the player stands on, seen at the bottom of the screen when zoomed out
function addPerch(L, col, kind) {
  const h = L.perchH, g = new THREE.Group();
  const top = M('box', mat(mixCol(col, '#20242c', .35), { roughness: .75, metalness: .25, map: panelTex() }), 0, h - 2.1, -.6, 6, 1, 3.2); top.receiveShadow = true; g.add(top);
  g.add(M('box', mat('#2a2e36', { metalness: .6, roughness: .4 }), 0, h - 1.3, -2.15, 6, .12, .12));
  for (const s of [-1, 0, 1]) g.add(M('box', mat('#2a2e36', { metalness: .6, roughness: .4 }), s * 2.9, h - 1.45, -2.15, .12, .3, .12));
  g.add(M('box', mat(col, { roughness: .8 }), 0, (h - 2) / 2, -1, 5, h - 2, 3.6));
  G.world.add(g); G.perch = g;
}
// championship levels: a stadium ring with flags, floodlights and a giant screen
function buildStadium(L, r, W) {
  const z = -L.dist[1] * .6, rad = L.dist[1] * .9;
  for (let i = 0; i < 24; i++) { const a = -PI * .45 + i / 23 * PI * .9, x = Math.sin(a) * rad, zz = z - Math.cos(a) * rad * .6; G.world.add(M('box', mat('#2a2e3a', { metalness: .5, roughness: .4 }), x, 6, zz, 14, 12, 8, 0, a));
    G.world.add(anim(M('box', glowMat(i % 2 ? W.a : '#ffd23f', 1.8), x, 12.4, zz, 14, .5, 8.2, 0, a), (o, t) => o.material.emissiveIntensity = 1.2 + Math.sin(t * 6 + i) * .6)); }
  for (const s of [-1, 1]) { G.world.add(M('cyl', '#3a3e48', s * rad * .7, 25, z - rad * .3, 1.4, 50, 1.4)); G.world.add(M('box', glowMat('#ffffff', 3), s * rad * .7, 50, z - rad * .3, 8, 3, 2)); }
  G.world.add(M('box', glowMat('#14223a', .4), 0, 34, z - rad * .65, 50, 22, 2));
}
