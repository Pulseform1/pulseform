// Owns the frame. On light presets everything is lit, hazed and toned in one go and only smoothed afterwards; the heavier ones keep
// more brightness steps and add a glow around bright things.
import * as THREE from 'three';
import { SEA, WATER, OUT, TONE, F, put } from './sea.js'; import { setQ, depthMat } from './seamat.js'; import { bake } from './bake.js'; import { Shadow } from './shadow.js'; import { Light } from './light.js'; import { pass, draw, rt, triangle, HASH } from './gpu.js';
export const ORDER = ['lowest', 'low', 'medium', 'high', 'ultra'];
export const PRESETS = {
  lowest: { name: 'Lowest', about: 'Very old or very cheap laptops', scale: .62, dpr: 1, hdr: false, vfog: true, lamps: 2, taps: 1, nmap: false, gloss: false, shafts: true, plain: true, shadow: 1024, reach: 24, every: 3, bloom: 0, veg: .5, near: .62, view: 80, tex: 512, snow: 200, crowd: .4 },
  low: { name: 'Low', about: 'School Chromebooks and older laptops', scale: .75, dpr: 1, hdr: false, vfog: true, lamps: 2, taps: 1, nmap: false, gloss: false, shafts: true, shadow: 1024, reach: 24, every: 3, bloom: 0, veg: .72, near: .75, view: 105, tex: 512, snow: 420, crowd: .6 },
  medium: { name: 'Medium', about: 'Newer laptops and phones', scale: .9, dpr: 1, hdr: false, lamps: 3, taps: 1, nmap: true, gloss: true, shafts: true, shadow: 1024, reach: 26, every: 2, bloom: 0, veg: .9, near: 1.3, view: 130, tex: 1024, snow: 800, crowd: .8 },
  high: { name: 'High', about: 'Computers with a graphics card', scale: 1, dpr: 1.25, hdr: true, lamps: 4, taps: 4, nmap: true, gloss: true, shafts: true, shadow: 2048, reach: 32, every: 1, bloom: 4, veg: 1.1, near: 1.55, view: 160, tex: 2048, snow: 1300, crowd: 1 },
  ultra: { name: 'Ultra', about: 'Strong graphics cards', scale: 1, dpr: 2, hdr: true, lamps: 4, taps: 4, nmap: true, gloss: true, shafts: true, shadow: 4096, reach: 40, every: 1, bloom: 5, veg: 1.5, near: 1.9, view: 190, tex: 2048, snow: 1800, crowd: 1.2 },
};
// what is behind everything: open water, and the moving ceiling of the sea with its bright round window
const BACK = `${WATER}${OUT}
in vec3 vR; uniform sampler2D tWave;
void main(){ vec3 ray = normalize(vR), c;
  if (ray.y > .015 && uCam.y > -85.) { float L = max(-uCam.y, .05) / ray.y; vec2 p = uCam.xz + ray.xz * L; vec2 s = texture(tWave, p * .0240 + uTime * vec2(.0065, .0031)).xy + texture(tWave, vec2(p.y, -p.x) * .0093 - uTime * vec2(.0021, .0034)).xy - 1.; s *= 1.5 / (1. + L * .018);
    vec3 n = normalize(vec3(s.x, -1., s.y)); float cs = -dot(ray, n); float win = smoothstep(.60, .73, cs); vec3 r = reflect(ray, n), deep = waterGlow(vec3(r.x, -abs(r.y), r.z)) * 1.15; vec3 sky = F[6].xyz * 2.4 + F[5].xyz * .30; float m = max(dot(normalize(ray + vec3(s.x, 0., s.y) * .35), uSun), 0.); m = pow(m, 26.); sky += F[5].xyz * (m * 2.2 + m * m * m * m * 9.); sky *= .75 + .9 * clamp(.5 + s.x + s.y, 0., 1.);
    c = mix(deep, sky, win); c = waterFog(c, uCam + ray * L); }
  else { c = waterGlow(ray);
  #ifdef SHAFTS
    c *= 1. + shafts(ray);
  #endif
  }
  put(c, 1.); }`;
const DOWN = 'uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst; vec3 s(vec2 o){ return texture(uT, vUv + o * uPx).rgb; } void main(){ vec3 c = s(vec2(0.)) * 4. + s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.)); c /= 8.; if (uFirst > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.55, 2.2, l * 1.) ; c = min(c, vec3(60.)); } o0 = vec4(c, 1.); }';
const UP = 'uniform sampler2D uT, uB; uniform vec2 uPx; void main(){ vec3 r = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1. : 1., i % 2 == 0 ? -1. : 1.); r += texture(uT, vUv + o * uPx).rgb * 2. + texture(uT, vUv + vec2(o.x * 2., 0.) * uPx * step(0., o.y)).rgb * .5 + texture(uT, vUv + vec2(0., o.y * 2.) * uPx * step(0., o.x)).rgb * .5; } o0 = vec4(texture(uB, vUv).rgb + r / 10., 1.); }';
const COMB = `uniform sampler2D uT, uBloom; uniform float uK; uniform vec4 F[28]; ${TONE} void main(){ vec3 c = texture(uT, vUv).rgb; c += texture(uBloom, vUv).rgb * uK; c = tone(c); o0 = vec4(c, dot(c, vec3(.3, .59, .11))); }`;
const FXAA = `uniform sampler2D uT; uniform vec2 uPx; uniform float uTime, uSharp, uVig, uGrain; uniform vec4 uTint; ${HASH}
void main(){ vec2 u = vUv; vec4 m = texture(uT, u); float n = texture(uT, u + vec2(0., uPx.y)).a, s = texture(uT, u - vec2(0., uPx.y)).a, e = texture(uT, u + vec2(uPx.x, 0.)).a, w = texture(uT, u - vec2(uPx.x, 0.)).a, hi = max(m.a, max(max(n, s), max(e, w))), lo = min(m.a, min(min(n, s), min(e, w))), r = hi - lo; vec3 c = m.rgb;
  if (r > max(.035, hi * .13)) { float nw = texture(uT, u + vec2(-uPx.x, uPx.y)).a, ne = texture(uT, u + uPx).a, sw = texture(uT, u - uPx).a, se = texture(uT, u + vec2(uPx.x, -uPx.y)).a; vec2 d = vec2(-((nw + ne) - (sw + se)), ((nw + sw) - (ne + se))); float k = max((nw + ne + sw + se) * .03125, .0078); d = clamp(d / (min(abs(d.x), abs(d.y)) + k), -8., 8.) * uPx; vec4 a = .5 * (texture(uT, u + d * (1./3. - .5)) + texture(uT, u + d * (2./3. - .5))), b = a * .5 + .25 * (texture(uT, u - d * .5) + texture(uT, u + d * .5)); c = (b.a < lo || b.a > hi) ? a.rgb : b.rgb; }
  else c = clamp(c * (1. + (m.a * 4. - n - s - e - w) * uSharp / max(m.a, .06)), 0., 1.);
  vec2 v = u - .5; c *= 1. - dot(v, v) * uVig; c = mix(c, uTint.rgb, uTint.a); c += (hash12(gl_FragCoord.xy + fract(uTime) * 91.) - .5) * uGrain; o0 = vec4(c, 1.); }`;
// the lowest setting leaves the edges as they are and only copies the picture
const COPY = `uniform sampler2D uT; uniform float uTime, uVig, uGrain; uniform vec4 uTint; ${HASH} void main(){ vec3 c = texture(uT, vUv).rgb; vec2 v = vUv - .5; c *= 1. - dot(v, v) * uVig; c = mix(c, uTint.rgb, uTint.a); c += (hash12(gl_FragCoord.xy + fract(uTime) * 91.) - .5) * uGrain; o0 = vec4(c, 1.); }`;
export class Renderer {
  constructor(canvas, preset, opt = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.preserve }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = false; r.info.autoReset = false; r.autoClear = false; r.setClearColor(0, 0);
    this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false; /* whoever moves something updates it */ this.farK = 1; this.camera = new THREE.PerspectiveCamera(68, 1, .06, 420); this.light = new Light(); this.casters = []; this.dyn = 1; this.baked = bake(r); this.shadow = new Shadow(r);
    this.back = new THREE.Mesh(triangle, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...SEA }, vertexShader: 'out vec3 vR; void main(){ gl_Position = vec4(position.xy, 1., 1.); vR = transpose(mat3(viewMatrix)) * vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.); }', fragmentShader: BACK, depthWrite: false, depthFunc: THREE.LessEqualDepth, toneMapped: false })); this.back.material.name = 'open_water'; this.back.frustumCulled = false; this.back.renderOrder = 50; this.scene.add(this.back);
    const px = () => ({ value: new THREE.Vector2() }); this.fu = { uT: { value: null }, uPx: px(), uTime: { value: 0 }, uSharp: { value: .22 }, uVig: { value: .55 }, uGrain: { value: .012 }, uTint: { value: new THREE.Vector4(0, 0, 0, 0) } }; this.fxaa = pass(FXAA, this.fu); this.copy = pass(COPY, this.fu); this.setQuality(typeof preset === 'string' ? PRESETS[preset] : preset);
  }
  setQuality(q) {
    const o = this.q; this.q = q; const same = o && ['lamps', 'taps', 'nmap', 'gloss', 'shafts', 'hdr', 'vfog'].every(k => !!o[k] === !!q[k] && (typeof o[k] !== 'number' || o[k] === q[k])); if (!same) { setQ({ lamps: q.lamps, taps: q.taps, nmap: q.nmap, gloss: q.gloss, shafts: q.shafts, hdr: q.hdr, vfog: !!q.vfog }); const D = this.back.material.defines = {}; if (q.hdr) D.HDR = 1; if (q.shafts) D.SHAFTS = 1; this.back.material.needsUpdate = true; } this.shadow.quality(q.shadow, q.reach, q.every);
    if (q.hdr && !this.comb) { const px = () => ({ value: new THREE.Vector2() }); this.down = pass(DOWN, { uT: { value: null }, uPx: px(), uFirst: { value: 0 } }); this.up = pass(UP, { uT: { value: null }, uB: { value: null }, uPx: px() }); this.comb = pass(COMB, { uT: { value: null }, uBloom: { value: null }, uK: { value: .10 }, F: SEA.F }); } if (this.cssW) this.resize(this.cssW, this.cssH, true);
  }
  resize(w, h, force) {
    this.cssW = w; this.cssH = h; const k = Math.min(this.q.dpr, window.devicePixelRatio || 1) * this.q.scale * this.dyn, W = Math.max(64, Math.round(w * k)), H = Math.max(64, Math.round(h * k)); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); if (!force && W === this.W && H === this.H) return; this.W = W; this.H = H; this.r.setPixelRatio(1); this.r.setSize(W, H, false);
    for (const t of [this.A, this.ldr, ...(this.bl || []), ...(this.bu || [])]) t?.dispose(); const q = this.q; this.A = rt(W, H, { type: q.hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: true }); this.ldr = q.hdr ? rt(W, H, { type: THREE.UnsignedByteType }) : null; this.bl = []; this.bu = []; if (q.hdr) for (let i = 0, a = W, b = H; i < q.bloom; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.bl.push(rt(a, b)); this.bu.push(rt(a, b)); }
  }
  // build every shader before it is first needed
  async compile(objs) { const r = this.r, l = [].concat(objs), t = r.getRenderTarget(); if (!l.length) return; r.setRenderTarget(this.A); let ps; try { ps = l.map(o => r.compileAsync(o, this.camera, this.scene)); } catch (e) { console.warn('compile', e); } finally { r.setRenderTarget(t); } if (ps) await Promise.race([Promise.all(ps).catch(() => {}), new Promise(k => setTimeout(k, 25000))]); }
  // Draw every new thing once, alone, into a picture nobody sees. Its shape and its textures reach the graphics chip in a quiet moment
  // instead of in the middle of a swim. pace: milliseconds to leave between two of them
  async warm(objs, pace = 0) {
    const r = this.r, L = [], t = this.tiny ||= rt(8, 8, { depthBuffer: true }), s = this.alone ||= new THREE.Scene(); s.matrixWorldAutoUpdate = false; for (const o of [].concat(objs)) o.traverse?.(m => { if (m.isMesh && m.geometry && !m.userData.warm) L.push(m); }); if (this.shadow.rt !== this.shadowReady) r.initRenderTarget(this.shadowReady = this.shadow.rt);   /* every material reads the shadow picture, so it has to exist */
    const one = (m, mat) => { const was = [m.visible, m.count, m.frustumCulled, m.material, r.getRenderTarget()]; m.visible = true; m.frustumCulled = false; if (m.isInstancedMesh) m.count = 1; if (mat) m.material = mat; s.children = [m]; try { r.setRenderTarget(t); r.render(s, this.camera); } catch (e) { console.warn('warm', e); } r.setRenderTarget(was[4]); m.visible = was[0]; if (m.isInstancedMesh) m.count = was[1]; m.frustumCulled = was[2]; m.material = was[3]; s.children = []; };
    for (const m of L) { if (m.userData.warm) continue; m.userData.warm = 1; one(m); const d = m.userData.shade || (m.userData.caster ? m : null); if (d) one(d, d.userData.dep ||= depthMat(d.material)); if (pace) await new Promise(k => setTimeout(k, pace)); }
  }
  world(target = this.A) { const r = this.r; r.setRenderTarget(target); r.clear(true, true, false); r.render(this.scene, this.camera); }
  frame() {
    const r = this.r, cam = this.camera, q = this.q; r.info.reset(); cam.updateMatrixWorld(); this.shadow.update(this.casters, cam.position, this.light.sun, this.shadowK ?? 0); this.world();
    let src = this.A; if (q.hdr) { const n = this.bl.length; let s = this.A.texture, w = this.W, h = this.H; for (let i = 0; i < n; i++) { const u = this.down.uniforms; u.uT.value = s; u.uPx.value.set(1 / w, 1 / h); u.uFirst.value = i ? 0 : 1; draw(r, this.down, this.bl[i]); s = this.bl[i].texture; w = this.bl[i].width; h = this.bl[i].height; } for (let i = n - 2; i >= 0; i--) { const u = this.up.uniforms, f = i === n - 2 ? this.bl[n - 1] : this.bu[i + 1]; u.uT.value = f.texture; u.uB.value = this.bl[i].texture; u.uPx.value.set(.5 / f.width, .5 / f.height); draw(r, this.up, this.bu[i]); }
      const u = this.comb.uniforms; u.uT.value = this.A.texture; u.uBloom.value = this.bu[0].texture; draw(r, this.comb, this.ldr); src = this.ldr; }
    this.fu.uT.value = src.texture; this.fu.uPx.value.set(1 / this.W, 1 / this.H); this.fu.uTime.value = F[3]; draw(r, q.plain ? this.copy : this.fxaa, null);
  }
}
