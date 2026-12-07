// Rendering: renderer, graphics presets, materials, rounded geometry, a geometry merger, sky, clouds, water and particles.
const PRESETS = {
  low: { name: 'Low', pr: 1, shadow: 0, blob: 1, std: 0, toon: 1, far: 340, fogN: 95, fogF: 320, peds: 18, cars: 10, animals: 8, grass: 0, detail: 80, trees: .55, clouds: 6, parts: .5 },
  medium: { name: 'Medium', pr: 1, shadow: 1024, std: 0, toon: 1, far: 450, fogN: 110, fogF: 430, peds: 26, cars: 16, animals: 14, grass: 900, detail: 120, trees: .75, clouds: 10, parts: .8 },
  high: { name: 'High', pr: 1.5, shadow: 2048, std: 1, toon: 1, far: 650, fogN: 160, fogF: 620, peds: 40, cars: 24, animals: 22, grass: 2600, detail: 190, trees: 1, clouds: 14, parts: 1 },
  ultra: { name: 'Ultra', pr: 2, shadow: 4096, std: 1, toon: 1, far: 900, fogN: 230, fogF: 880, peds: 56, cars: 32, animals: 30, grass: 5200, detail: 320, trees: 1, clouds: 18, parts: 1 }
};
const QORDER = ['low', 'medium', 'high', 'ultra'];
function autoQuality(gl) {
  let gpu = '';
  try { const ext = gl.getExtension('WEBGL_debug_renderer_info'); if (ext) gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)); } catch (e) {}
  const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4, ua = navigator.userAgent;
  if (/swiftshader|llvmpipe|software|mali-4|adreno \(tm\) [34]/i.test(gpu)) return 'low';
  if (/CrOS/.test(ua)) return cores >= 8 && mem >= 8 ? 'medium' : 'low';
  if (/iPad|iPhone|Android/.test(ua) || IS_TOUCH) return mem >= 6 ? 'medium' : 'low';
  if (cores >= 8 && mem >= 8 && !/intel/i.test(gpu)) return 'high';
  return 'medium';
}
const U = { time: { value: 0 }, wind: { value: 1 }, windDir: { value: new T.Vector2(1, .3) } };

function initRenderer() {
  const canvas = $('#gl');
  const r = new T.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2.5, powerPreference: 'high-performance', stencil: false });
  G.renderer = r;
  r.setClearColor(0x9fd8ff);
  r.shadowMap.type = T.PCFSoftShadowMap;
  G.autoQ = autoQuality(r.getContext());
  const scene = G.scene = new T.Scene();
  scene.fog = new T.Fog(0xbfe6ff, 120, 450);
  const cam = G.camera = new T.PerspectiveCamera(62, innerWidth / innerHeight, .3, 900);
  cam.position.set(0, 60, 120);
  const hemi = G.hemi = new T.HemisphereLight(0xe6f4ff, 0x9fc47a, .58); scene.add(hemi);
  const amb = G.amb = new T.AmbientLight(0xffffff, .1); scene.add(amb);
  const sun = G.sun = new T.DirectionalLight(0xfff1d6, .74);
  sun.position.set(60, 100, 40); scene.add(sun); scene.add(sun.target);
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  G.sunDir = V3(.5, .85, .35).normalize();
  addEventListener('resize', onResize);
  applyQuality(S.set.q);
}
function onResize() {
  const r = G.renderer, q = G.quality;
  r.setPixelRatio(Math.min(devicePixelRatio || 1, q.pr) * (G.prScale || 1));
  r.setSize(innerWidth, innerHeight, false);
  G.camera.aspect = innerWidth / innerHeight; G.camera.updateProjectionMatrix();
}
function applyQuality(id) {
  const key = id === 'auto' ? G.autoQ : id;
  const q = G.quality = Object.assign({ id: key }, PRESETS[key] || PRESETS.medium);
  const r = G.renderer, sun = G.sun;
  r.shadowMap.enabled = q.shadow > 0;
  sun.castShadow = q.shadow > 0;
  if (q.shadow) {
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    sun.shadow.mapSize.set(q.shadow, q.shadow);
    const ext = q.shadow >= 4096 ? 70 : q.shadow >= 2048 ? 55 : 40, sc = sun.shadow.camera;
    sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 260; sc.updateProjectionMatrix();
  }
  G.scene.fog.near = q.fogN; G.scene.fog.far = q.fogF;
  PH.step = key === 'low' ? 1 / 30 : 1 / 60; if (PH.world) PH.world.timestep = PH.step;
  G.camera.far = q.far; G.camera.updateProjectionMatrix();
  G.prScale = key === 'low' ? .8 : 1;
  onResize();
  swapMaterials();
  bus.emit('quality', q);
}

// materials: each look has a Lambert (cheap) and a Standard (nicer) version; presets swap between them
const MATS = [];
// cartoon shading: light falls off in a few flat bands instead of a smooth gradient (Medium and up)
let TOON_GRAD = null;
function toonGrad() {
  if (TOON_GRAD) return TOON_GRAD;
  const v = [118, 168, 214, 255], d = new Uint8Array(v.length * 4); v.forEach((x, i) => d.set([x, x, x, 255], i * 4));
  const t = new T.DataTexture(d, v.length, 1, T.RGBAFormat); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return (TOON_GRAD = t);
}
const matKind = () => !G.quality ? 'lam' : G.quality.toon ? 'toon' : G.quality.std ? 'std' : 'lam';
function M(o) {
  const make = kind => { const std = kind === 'std';
    const p = { color: o.color === undefined ? 0xffffff : o.color, vertexColors: !!o.vc, transparent: !!o.transparent, opacity: o.opacity === undefined ? 1 : o.opacity, side: o.side || T.FrontSide, map: o.map || null, depthWrite: o.depthWrite !== false };
    if (o.emissive) p.emissive = new T.Color(o.emissive);
    if (o.emissiveMap) p.emissiveMap = o.emissiveMap;
    if (o.po) Object.assign(p, { polygonOffset: true, polygonOffsetFactor: -o.po, polygonOffsetUnits: -o.po * 2 });
    const m = kind === 'toon' ? new T.MeshToonMaterial(Object.assign(p, { gradientMap: toonGrad() })) : std ? new T.MeshStandardMaterial(Object.assign(p, { roughness: o.rough === undefined ? .62 : o.rough, metalness: o.metal || 0 })) : new T.MeshLambertMaterial(p);
    if (o.hook) { m.onBeforeCompile = o.hook; m.customProgramCacheKey = () => o.key || 'h'; }
    else if (o.rim) { m.onBeforeCompile = rimHook; m.customProgramCacheKey = () => 'rim'; }
    m.userData.pair = rec;
    return m;
  };
  const rec = { o, lam: null, std: null, toon: null, make };
  rec.lam = make('lam');
  MATS.push(rec);
  const k = matKind(); return rec[k] || (rec[k] = make(k));
}
function swapMaterials() {
  if (!G.scene) return;
  const k = matKind();
  const sw = m => { const r = m && m.userData && m.userData.pair; if (!r) return m; return r[k] || (r[k] = r.make(k)); };
  G.scene.traverse(o => { if (o.material) o.material = Array.isArray(o.material) ? o.material.map(sw) : sw(o.material); });
}
function matColor(m, c) { const r = m.userData.pair; if (r) { for (const k of ['lam', 'std', 'toon']) if (r[k]) r[k].color.set(c); r.o.color = c; } else m.color.set(c); }

// shader hooks: foliage sway and window masks
function swayHook(amt, off) {
  return sh => {
    sh.uniforms.uTime = U.time; sh.uniforms.uWind = U.wind;
    sh.vertexShader = 'uniform float uTime;\nuniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
#else
vec3 ip = vec3(modelMatrix[3][0], modelMatrix[3][1], modelMatrix[3][2]);
#endif
float sw = max(position.y + ${off.toFixed(2)}, 0.0);
float ph = uTime * 1.7 + ip.x * 0.21 + ip.z * 0.17;
transformed.x += sin(ph) * sw * ${amt.toFixed(3)} * uWind;
transformed.z += cos(ph * 0.83) * sw * ${(amt * .6).toFixed(3)} * uWind;`);
  };
}
function facadeHook(sh) {
  sh.uniforms.uNight = U.night;
  sh.fragmentShader = 'uniform float uNight;\n' + sh.fragmentShader.replace('#include <map_fragment>', '').replace('#include <color_fragment>', `vec4 tx = texture2D(map, vUv);
diffuseColor.rgb *= mix(vColor, tx.rgb, tx.a);
float wl = step(0.45, fract(sin(dot(floor(vUv), vec2(12.9898, 78.233))) * 43758.5453));
vec3 winGlow = vec3(1.0, 0.8, 0.45) * tx.a * wl * uNight * 0.95;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += winGlow;');
}
// a soft cartoon rim light on characters and vehicles (Standard materials, so High and Ultra)
function rimHook(sh) {
  if (!sh.fragmentShader.includes('vViewPosition')) return;
  sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'float rimF = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.6);\noutgoingLight += rimF * 0.28 * vec3(1.0, 0.96, 0.88);\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );');
}
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; }
  t.anisotropy = G.renderer ? Math.min(8, G.renderer.capabilities.getMaxAnisotropy()) : 4;
  return t;
}

// geometry: rounded boxes, capsules and a merger. Characters, cars and buildings are all built from these soft shapes.
const GEO = { cache: {} };
function roundedBox(w, h, d, r, s = 2) {
  const key = `rb${w},${h},${d},${r},${s}`;
  if (GEO.cache[key]) return GEO.cache[key];
  r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001);
  const n = 2 * (s + 1), g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, nr = g.attributes.normal;
  const half = [w / 2, h / 2, d / 2], m = s / n, v = [0, 0, 0], inner = [0, 0, 0], dir = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i);
    for (let a = 0; a < 3; a++) {
      const c = v[a], sg = Math.sign(c), ac = Math.abs(c), hh = half[a], core = .5 - m;
      const mapped = ac <= core ? (core > 0 ? ac / core * (hh - r) : 0) : (hh - r) + (ac - core) / m * r;
      v[a] = sg * mapped;
      inner[a] = clamp(v[a], -(hh - r), hh - r); dir[a] = v[a] - inner[a];
    }
    const l = Math.hypot(dir[0], dir[1], dir[2]);
    if (l > 1e-6) { for (let a = 0; a < 3; a++) dir[a] /= l; p.setXYZ(i, inner[0] + dir[0] * r, inner[1] + dir[1] * r, inner[2] + dir[2] * r); nr.setXYZ(i, dir[0], dir[1], dir[2]); }
    else p.setXYZ(i, v[0], v[1], v[2]);
  }
  g.computeBoundingSphere();
  return (GEO.cache[key] = g);
}
function lathe(points, seg = 14) { return new T.LatheGeometry(points.map(p => new T.Vector2(p[0], p[1])), seg); }
function capsuleGeo(r, len, seg = 10) {
  const key = `cap${r},${len},${seg}`; if (GEO.cache[key]) return GEO.cache[key];
  const pts = [];
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; pts.push([Math.cos(a) * r + 1e-4, Math.sin(a) * r - len / 2]); }
  for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pts.push([Math.cos(a) * r + 1e-4, Math.sin(a) * r + len / 2]); }
  return (GEO.cache[key] = lathe(pts, seg));
}
function sphereGeo(seg = 12) { const k = 'sph' + seg; return GEO.cache[k] || (GEO.cache[k] = new T.SphereGeometry(1, seg, Math.max(6, seg * .7 | 0))); }
function cylGeo(seg = 12, top = 1) { const k = 'cyl' + seg + ',' + top; return GEO.cache[k] || (GEO.cache[k] = new T.CylinderGeometry(top, 1, 1, seg)); }
function coneGeo(seg = 10) { const k = 'cone' + seg; return GEO.cache[k] || (GEO.cache[k] = new T.ConeGeometry(1, 1, seg)); }
function torusGeo(r, t, a = TAU) { const k = `tor${r},${t},${a}`; return GEO.cache[k] || (GEO.cache[k] = new T.TorusGeometry(r, t, 8, 18, a)); }
const mtx = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => {
  const m = new T.Matrix4(); tmpE.set(rx, ry, rz, 'YXZ'); tmpQ.setFromEuler(tmpE); m.compose(tmpV.set(x, y, z), tmpQ, tmpV2.set(sx, sy, sz)); return m;
};
class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.vc = 0; }
  add(geo, m, color, uv) {
    const pos = geo.attributes.position, nor = geo.attributes.normal, gu = geo.attributes.uv, idx = geo.index, cnt = pos.count, base = this.vc;
    const nm = new T.Matrix3().getNormalMatrix(m), col = tmpC.set(color === undefined ? 0xffffff : color), v = V3(), n = V3();
    const P = this.p, N = this.n, C = this.c, Uv = this.u;
    for (let i = 0; i < cnt; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m); n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
      P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(col.r, col.g, col.b);
      if (uv) {
        if (Math.abs(n.y) > .6) Uv.push(.02, .02);
        else { const l = Math.hypot(n.x, n.z) || 1, tx = n.z / l, tz = -n.x / l; Uv.push((v.x * tx + v.z * tz) / uv.tw, (v.y - (uv.y0 || 0)) / uv.th); }
      } else if (gu) Uv.push(gu.getX(i), gu.getY(i)); else Uv.push(0, 0);
    }
    if (idx) for (let i = 0; i < idx.count; i++) this.i.push(idx.getX(i) + base);
    else for (let i = 0; i < cnt; i++) this.i.push(base + i);
    this.vc += cnt;
    return this;
  }
  get empty() { return this.vc === 0; }
  // baked contact shadow: walls darken where they meet the ground
  ao() {
    const P = this.p, N = this.n, C = this.c;
    for (let i = 0; i < this.vc; i++) {
      if (Math.abs(N[i * 3 + 1]) > .6) continue;
      const h = P[i * 3 + 1] - terrainH(P[i * 3], P[i * 3 + 2]), f = .58 + .42 * smooth(0, 2.4, h);
      C[i * 3] *= f; C[i * 3 + 1] *= f; C[i * 3 + 2] *= f;
    }
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.vc > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    this.p = this.n = this.c = this.u = this.i = null;
    return g;
  }
}
// merge a list of [geo, matrix, color] into one geometry (used for small reusable models: cars, trees, props)
function mergeParts(parts) { const b = new Builder(); for (const [g, m, c] of parts) b.add(g, m, c); return b.build(); }

// sky dome and clouds
function makeSky() {
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new T.Color(0x3d9cff) }, mid: { value: new T.Color(0x9fd8ff) }, bot: { value: new T.Color(0xfff2d0) }, sun: { value: G.sunDir } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 sun; varying vec3 vD; void main(){ float y = vD.y; vec3 c = y > 0.0 ? mix(mid, top, pow(clamp(y*1.6,0.0,1.0), 0.8)) : mix(mid, bot, clamp(-y*4.0,0.0,1.0)); float s = max(dot(vD, normalize(sun)), 0.0); c += vec3(1.0,0.9,0.6) * (pow(s, 400.0) * 1.2 + pow(s, 8.0) * 0.18); gl_FragColor = vec4(c,1.0); }'
  });
  const m = new T.Mesh(new T.SphereGeometry(800, 24, 12), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  G.scene.add(m); G.sky = m;
}
function makeClouds() {
  const parts = [];
  const r = rng(7);
  for (let i = 0; i < 6; i++) parts.push([sphereGeo(10), mtx((i - 2.5) * 5 + r() * 2, r() * 2 + (i === 2 || i === 3 ? 2 : 0), r() * 3 - 1.5, 0, 5 + r() * 3, 4 + r() * 2, 5 + r() * 2), 0xffffff]);
  const geo = mergeParts(parts);
  const mesh = new T.InstancedMesh(geo, M({ color: 0xffffff, emissive: 0x9aa8c0 }), 18);
  mesh.frustumCulled = false;
  const cl = [];
  for (let i = 0; i < 18; i++) cl.push({ x: rand(-700, 700), z: rand(-700, 700), y: rand(110, 170), s: rand(.8, 1.8), sp: rand(1.5, 3.5), ph: rand(0, TAU) });
  G.scene.add(mesh);
  G.clouds = { mesh, cl };
}
function updateClouds(dt) {
  const c = G.clouds; if (!c) return;
  const n = G.quality.clouds;
  for (let i = 0; i < n; i++) {
    const k = c.cl[i]; k.x += k.sp * dt * U.wind.value; if (k.x > 800) k.x = -800;
    tmpM.compose(tmpV.set(k.x, k.y + Math.sin(G.clock * .3 + k.ph) * 2, k.z), tmpQ.identity(), tmpV2.set(k.s, k.s * .8, k.s));
    c.mesh.setMatrixAt(i, tmpM);
  }
  c.mesh.count = n; c.mesh.instanceMatrix.needsUpdate = true;
}
function waterMaterial(deep, shallow) {
  const uniforms = T.UniformsUtils.merge([T.UniformsLib.fog, { uDeep: { value: new T.Color(deep) }, uShallow: { value: new T.Color(shallow) } }]);
  uniforms.uTime = U.time; uniforms.uLight = U.light;
  return new T.ShaderMaterial({
    uniforms, fog: true, transparent: true,
    vertexShader: `uniform float uTime; varying vec3 vW; varying float vH;
#include <fog_pars_vertex>
void main(){ vec4 w = modelMatrix * vec4(position,1.0);
float h = sin(w.x*0.13+uTime*1.2)*0.16 + sin(w.z*0.19+uTime*0.9)*0.13 + sin((w.x+w.z)*0.37+uTime*2.1)*0.05;
w.y += h; vH = h; vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform vec3 uDeep; uniform vec3 uShallow; uniform float uTime; uniform float uLight; varying vec3 vW; varying float vH;
#include <common>
#include <fog_pars_fragment>
void main(){ float k = clamp(vH*2.2+0.45,0.0,1.0); vec3 col = mix(uDeep,uShallow,k);
float sp = pow(max(0.0, sin(vW.x*0.7+uTime*2.1)*sin(vW.z*0.6-uTime*1.6)), 28.0);
float rip = smoothstep(0.75, 1.0, sin(vW.x*0.35 + vW.z*0.2 + uTime*1.5 + sin(vW.z*0.3)*2.0));
col += sp*0.7 + rip*0.08;
col *= uLight;
gl_FragColor = vec4(col, 0.9);
#include <fog_fragment>
}`
  });
}

// particles: pooled instanced puffs, confetti and coins
const FX = { list: [], cap: 260 };
function initFX() {
  const mk = (geo, mat, cap) => { const m = new T.InstancedMesh(geo, mat, cap); m.frustumCulled = false; for (let i = 0; i < cap; i++) m.setColorAt(i, tmpC.set(0xffffff)); m.count = 0; G.scene.add(m); return { m, cap, live: [] }; };
  FX.puff = mk(mergeParts([[new T.IcosahedronGeometry(1, 1), new T.Matrix4(), 0xffffff]]), M({ color: 0xffffff, vc: true }), 220);
  FX.conf = mk(mergeParts([[new T.PlaneGeometry(.22, .14), new T.Matrix4(), 0xffffff]]), new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, side: T.DoubleSide }), 200);
  FX.coin = mk(new T.CylinderGeometry(.28, .28, .07, 14).rotateX(Math.PI / 2), M({ color: 0xffd23f, emissive: 0x6b4a00, rough: .3, metal: .6 }), 40);
  FX.pools = [FX.puff, FX.conf, FX.coin];
}
function spawnFX(pool, o) {
  if (pool.live.length >= pool.cap) pool.live.shift();
  pool.live.push(Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 1, t: 0, s: 1, g: 0, drag: 1, rot: rand(0, TAU), spin: rand(-8, 8), col: 0xffffff, grow: 0 }, o));
}
function puff(p, n, col, o = {}) {
  n = Math.max(1, Math.round(n * G.quality.parts));
  for (let i = 0; i < n; i++) spawnFX(FX.puff, { x: p.x + rand(-.3, .3), y: p.y + rand(0, .3), z: p.z + rand(-.3, .3), vx: rand(-1, 1) * (o.sp || 1.5), vy: rand(.5, 1.5) * (o.up || 1.5), vz: rand(-1, 1) * (o.sp || 1.5), life: rand(.5, 1) * (o.life || 1), s: rand(.6, 1) * (o.s || .5), g: o.g || 0, drag: 2.5, col: Array.isArray(col) ? pick(col) : col, grow: o.grow === undefined ? 1.2 : o.grow });
}
const CONFETTI = [0xff8a1f, 0xffd23f, 0x22c3b4, 0x7b5cff, 0xff6fae, 0x3aa0ff, 0x4cc95a];
function confetti(p, n) {
  n = Math.max(4, Math.round(n * G.quality.parts));
  for (let i = 0; i < n; i++) spawnFX(FX.conf, { x: p.x, y: p.y, z: p.z, vx: rand(-5, 5), vy: rand(5, 11), vz: rand(-5, 5), life: rand(1.4, 2.4), s: 1, g: -12, drag: 1.4, col: pick(CONFETTI) });
}
function coinBurst(p, n) { for (let i = 0; i < n; i++) spawnFX(FX.coin, { x: p.x, y: p.y + 1, z: p.z, vx: rand(-3, 3), vy: rand(6, 10), vz: rand(-3, 3), life: 1.1, s: 1, g: -20, drag: .5, spin: 12 }); }
function updateFX(dt) {
  for (const pool of FX.pools) {
    const L = pool.live; let w = 0;
    for (let i = 0; i < L.length; i++) {
      const q = L[i]; q.t += dt; if (q.t >= q.life) continue;
      const k = Math.exp(-q.drag * dt); q.vx *= k; q.vz *= k; q.vy = q.vy * k + q.g * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rot += q.spin * dt;
      const f = q.t / q.life, s = q.s * (pool === FX.puff ? (1 + q.grow * f) * (1 - f * f) : pool === FX.coin ? 1 - f * f * f : 1);
      tmpE.set(q.rot * .7, q.rot, q.rot * .3); tmpQ.setFromEuler(tmpE);
      tmpM.compose(tmpV.set(q.x, q.y, q.z), tmpQ, tmpV2.set(s, s, s));
      pool.m.setMatrixAt(w, tmpM); pool.m.setColorAt(w, tmpC.set(q.col));
      L[w++] = q;
    }
    L.length = w; pool.m.count = w;
    pool.m.instanceMatrix.needsUpdate = true; if (pool.m.instanceColor) pool.m.instanceColor.needsUpdate = true;
  }
}
