// Owns the frame: simulate water, draw the world, copy it, draw the sea over the copy, then haze / underwater / glow / tone mapping.
import * as THREE from 'three';
import { SunLight } from 'three/examples/jsm/lights/SunLight.js'; import { SunShadow } from './sunshadow.js';
import { U } from './uniforms.js';
import { pass, draw, rt } from './gpu.js';
import { Atmosphere, SKY_W, SKY_H } from './atmosphere.js';
import { Clouds } from './clouds.js';
import { Sky } from './sky.js';
import { OceanFFT } from './oceanfft.js';
import { Ocean } from './ocean.js';
import { Caustics, Ripples, foamTexture } from './water-fx.js';
import { Post } from './post.js';
import { sunDir, moonDir, moonPhase, moonLit, hourAt } from '../../shared/clock.js';
import { SeaCPU, seaParams } from '../../shared/spectrum.js';
import { smooth, lerp, sat } from '../../shared/rng.js';

export const PRESETS = {
  low: { scale: .62, dpr: 1, fft: 128, grid: 64, base: .5, levels: 10, ssr: 0, clouds: 384, cloudSteps: 18, rays: 0, bloom: 0, shadow: 1024, shadowFar: 45, aa: true, env: 64, caustics: 256, grass: .25, veg: .6 },
  medium: { scale: .8, dpr: 1, fft: 128, grid: 96, base: .35, levels: 10, ssr: 0, clouds: 640, cloudSteps: 26, rays: 7, bloom: 4, shadow: 1024, shadowFar: 80, aa: true, env: 64, caustics: 384, grass: .55, veg: .8 },
  high: { scale: 1, dpr: 1, fft: 256, grid: 128, base: .25, levels: 11, ssr: 14, clouds: 1024, cloudSteps: 34, rays: 12, bloom: 5, shadow: 2048, shadowFar: 130, aa: true, env: 128, caustics: 512, grass: 1, veg: 1 },
  ultra: { scale: 1, dpr: 2, fft: 256, grid: 192, base: .18, levels: 11, ssr: 24, clouds: 1536, cloudSteps: 46, rays: 20, bloom: 6, shadow: 4096, shadowFar: 200, aa: true, env: 128, caustics: 512, grass: 1.6, veg: 1.3 },
};

// lamps and the flashlight always exist, at zero strength when off: the number of lights never changes, so no shader has to be rebuilt at dusk.
// A light that does not reach a pixel is skipped there
{ const C = THREE.ShaderChunk, k = 'lights_fragment_begin'; for (const f of ['getPointLightInfo( pointLight', 'getSpotLightInfo( spotLight']) { const i = C[k].indexOf(f), j = C[k].indexOf('RE_Direct( directLight', i); if (i > 0 && j > 0) C[k] = C[k].slice(0, j) + 'if ( directLight.visible ) ' + C[k].slice(j); else console.warn('light shortcut not applied'); } }
// a flashlight beam: hot centre, soft corona, wide dim spill, and a fall-off that neither blinds up close nor dies after ten steps
{ const C = THREE.ShaderChunk, k = 'lights_pars_begin', A = 'return smoothstep( coneCosine, penumbraCosine, angleCosine );', B = 'getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay )'; if (C[k].includes(A) && C[k].includes(B)) C[k] = C[k].replace(A, 'float x_ = angleCosine - 1.0; return smoothstep( coneCosine, coneCosine + .11, angleCosine ) * ( .56 * exp( x_ * 260.0 ) + .30 * exp( x_ * 42.0 ) + .14 );').replace(B, 'pow2( saturate( 1.0 - pow4( lightDistance / spotLight.distance ) ) ) / ( 1.0 + lightDistance * lightDistance * .06 )'); else console.warn('beam not applied'); }
// particles are drawn after the haze pass, into a picture without depth: they look the depth up themselves and fade where they touch things
export const FX_GLSL = 'uniform sampler2D uDepth; uniform vec2 uRes; uniform mat4 uInvProj; uniform float uRev; float sceneDist(){ vec2 uv = gl_FragCoord.xy / uRes; float d = texture2D(uDepth, uv).r; if (uRev > .5 ? d <= 0. : d >= 1.) return 1e5; vec4 p = uInvProj * vec4(uv * 2. - 1., uRev > .5 ? d : d * 2. - 1., 1.); return -p.z / p.w; }';
export class Renderer {
  constructor(canvas, preset = 'high', opt = {}) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance', reversedDepthBuffer: opt.reversed !== false, preserveDrawingBuffer: !!opt.preserve }); this.rev = r.capabilities.reversedDepthBuffer;
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false; r.autoClear = false;
    this.scene = new THREE.Scene(); this.water = new THREE.Scene(); this.mask = new THREE.Scene(); this.fx = new THREE.Scene(); this.fx.matrixWorldAutoUpdate = true;
    this.camera = new THREE.PerspectiveCamera(62, 1, .08, 42000); this.camera._reversedDepth = this.rev; this.camera.updateProjectionMatrix();
    this.atm = new Atmosphere(); const tex = d => { const t = new THREE.DataTexture(d, SKY_W, SKY_H, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
    this.hRay = new Uint16Array(SKY_W * SKY_H * 4); this.hMie = new Uint16Array(SKY_W * SKY_H * 4); this.tRay = tex(this.hRay); this.tMie = tex(this.hMie); U.uSkyRay.value = this.tRay; U.uSkyMie.value = this.tMie;
    this.sun = new SunLight(0xffffff, 1); this.sun.shadow = new SunShadow(); this.sun.castShadow = true; this.sun.shadow.bias = 0; this.sun.shadow.normalBias = 1.7; this.sun.shadow.radius = 1.6; this.scene.add(this.sun);
    this.torch = new THREE.SpotLight(0xfff0d8, 0, 60, .66, 1, 2); this.torch.castShadow = false; this.scene.add(this.torch, this.torch.target);
    this.sky = new Sky(); this.scene.add(this.sky.mesh); this.post = new Post(r); this.sea = new SeaCPU(); this.foam = foamTexture(r);
    this.copy = pass('uniform sampler2D uT, uD; void main(){ o0 = texture(uT, vUv); gl_FragDepth = texture(uD, vUv).r; }', { uT: { value: null }, uD: { value: null } }, { depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth });
    this.pm = new THREE.PMREMGenerator(r); this.envT = 1e9; this.exposure = 1; this.wx = { cover: .3, storm: 0, rain: 0, wind: 5, windAngle: 0, swell: .8, swellAngle: 0, haze: .7 }; this.cloudOff = [0, 0]; this.dyn = 1; this.flash = 0;
    this.fxU = { uDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uInvProj: { value: new THREE.Matrix4() }, uRev: { value: this.rev ? 1 : 0 } };
    this.setQuality(typeof preset === 'string' ? PRESETS[preset] : preset);
  }
  setQuality(q) {
    this.q = q; const r = this.r; this.fft?.dispose(); this.fft = new OceanFFT(r, q.fft); if (!this.ocean) { this.ocean = new Ocean({ ...q, texN: q.fft }); this.water.add(this.ocean.group); } else this.ocean.build({ ...q, texN: q.fft });
    if (!this.clouds) this.clouds = new Clouds(r, U, q.clouds, q.cloudSteps); else { this.clouds.steps = q.cloudSteps; if (this.clouds.size !== q.clouds) { this.clouds.alloc(q.clouds); if (this.ready) this.clouds.full(); } }
    this.caustics?.rt.dispose(); this.caustics = new Caustics(r, q.caustics, q.caustics > 300 ? 150 : 90); this.ripples ||= new Ripples(r); const s = this.sun.shadow; s.mapSize.set(q.shadow, q.shadow); s.camera.far = q.shadowFar; s.layers = q.shadowFar < 60 ? 2 : 3; s.splits = q.shadowFar > 100 ? [7.5, 34] : q.shadowFar > 60 ? [6.5, 24] : [9, 9]; s.map?.dispose(); s.map = null; s.needsUpdate = true;
    this.post.quality(q); if (this.cssW) this.resize(this.cssW, this.cssH, true); this.paramKey = '';
  }
  resize(w, h, force) {
    this.cssW = w; this.cssH = h; const ratio = Math.min(this.q.dpr, window.devicePixelRatio || 1) * this.q.scale * this.dyn, W = Math.max(64, Math.round(w * ratio)), H = Math.max(64, Math.round(h * ratio)); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); if (!force && W === this.W && H === this.H) return; this.W = W; this.H = H;
    const pr = Math.min(this.q.dpr, window.devicePixelRatio || 1); this.r.setPixelRatio(pr); this.r.setSize(w, h, false); for (const t of [this.A, this.B]) t?.dispose();
    const mk = () => { const d = new THREE.DepthTexture(W, H, this.rev ? THREE.FloatType : THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; return rt(W, H, { depthBuffer: true, depthTexture: d }); }; this.A = mk(); this.B = mk(); this.post.size(W, H);
  }
  // build every shader an object needs before it is first seen
  async compile(objs) { const r = this.r, list = [].concat(objs), t = r.getRenderTarget(); if (!list.length) return; r.setRenderTarget(this.A); let ps; try { ps = list.map(o => r.compileAsync(o, this.camera, this.scene)); } catch (e) { console.warn('compile', e); } finally { r.setRenderTarget(t); } if (ps) await Promise.race([Promise.all(ps).catch(() => {}), new Promise(k => setTimeout(k, 25000))]); }
  // light, sky, weather for world time t
  environment(t, wx, full) {
    this.t = t; this.wx = wx; this.over = smooth(.70, .97, wx.cover) * (.40 + .60 * Math.max(wx.storm, wx.rain * .7)); const s = sunDir(t), m = moonDir(t), lit = moonLit(t); const mk = .0062 * (.15 + .85 * lit) * smooth(-.05, .12, m[1]) * smooth(.05, -.08, s[1]); this.atm.setLights(s, m, mk);
    if (full) { this.atm.full(); this.uploadSky(); } else if (this.atm.step(this.q.fft > 128 ? 5 : 3)) this.uploadSky();
    U.uSunDir.value.set(...s); U.uMoonDir.value.set(...m); const st = this.atm.sunLight(s), mt = this.atm.sunLight(m); const E = U.uSunE.value; U.uSunT.value.set(...st); const mE = .017 * (.16 + .84 * lit); U.uMoonT.value.set(mt[0] * mE * .82, mt[1] * mE * .95, mt[2] * mE * 1.18);
    const night = smooth(-.02, -.16, s[1]); U.uNight.value = night; const useSun = s[1] > -.045, k = useSun ? smooth(-.045, .02, s[1]) : smooth(-.045, -.10, s[1]); const key = useSun ? U.uSunT.value : U.uMoonT.value; U.uKeyDir.value.copy(useSun ? U.uSunDir.value : U.uMoonDir.value); if (U.uKeyDir.value.y < .02) { U.uKeyDir.value.y = .02; U.uKeyDir.value.normalize(); }
    const dim = 1 - .82 * smooth(.72, .97, wx.cover) - .1 * wx.storm; U.uKeyColor.value.copy(key).multiplyScalar(E * k * Math.max(.05, dim)); const a = this.atm.ambient || [0, 0, 0], cv = wx.cover, wh = (st[0] * .2126 + st[1] * .7152 + st[2] * .0722) * Math.max(0, s[1] + .05) * .055 * cv * (1 - .62 * wx.storm), k0 = 1 - .62 * cv;   // clouds add white light and hide blue sky
    U.uAmbient.value.set(a[0] * k0 + wh * (.55 + .45 * st[0] / Math.max(.02, st[1])) + 5e-5, a[1] * k0 + wh + 8e-5, a[2] * k0 + wh * 1.04 + 1.35e-4); { const A = U.uAmbient.value, g = A.x * .27 + A.y * .56 + A.z * .17, o = this.over * .88; A.x += (g * .95 - A.x) * o; A.y += (g - A.y) * o; A.z += (g * 1.08 - A.z) * o; } { const n = night * (1 - .35 * cv); U.uAmbient.value.x += 2.4e-4 * n; U.uAmbient.value.y += 3.8e-4 * n; U.uAmbient.value.z += 6.4e-4 * n; }   // starlight and airglow: a night you can still find your way in
    this.sun.position.copy(U.uKeyDir.value).multiplyScalar(100); this.sun.color.setRGB(1, 1, 1); this.sun.intensity = 1; const c = U.uKeyColor.value; const mx = Math.max(c.x, c.y, c.z, 1e-6); this.sun.color.setRGB(c.x / mx, c.y / mx, c.z / mx); this.sun.intensity = mx;
    U.uHaze.value = 5.2e-5 * wx.haze + 1.5e-4 * wx.rain * wx.rain + 2.1e-4 * wx.storm; U.uStorm.value = wx.storm; U.uRain.value = wx.rain; U.uWet.value = wx.rain; U.uWind.value.set(Math.cos(wx.windAngle), Math.sin(wx.windAngle), wx.wind, wx.gust || 0); this.sky.u.uStarRot.value = hourAt(t) * Math.PI / 12; this.sky.u.uLunar.value = moonPhase(t); this.sky.u.uMoonLit.value = lit; this.sky.u.uLight.value = this.flash * 1.4;
    this.cloudOff[0] = -t * .0035 * U.uWind.value.x * 3; this.cloudOff[1] = -t * .0035 * U.uWind.value.y * 3; const sh = Math.floor(t / 1440 * 11) * 7.3; this.clouds.setWeather(wx, [((this.cloudOff[0] + sh) % 400), ((this.cloudOff[1]) % 400)]);
    const sp = seaParams(wx), key2 = [wx.wind.toFixed(1), wx.windAngle.toFixed(2), wx.swell.toFixed(2), wx.storm.toFixed(2)].join(); if (key2 !== this.paramKey) { this.paramKey = key2; this.sea.setParams(sp); this.fft.setParams(sp); }
  }
  uploadSky() { const f = THREE.DataUtils.toHalfFloat, a = this.atm.ray, b = this.atm.mie, wx = this.wx, ov = this.over || 0, OV = [.93, 1, 1.07], n = U.uNight.value / U.uSunE.value, G = [.0010 * n, .0019 * n, .0039 * n, 0]; for (let i = 0; i < a.length; i++) { const v = Math.abs((i >> 2) / SKY_W / SKY_H * 2 - 1), j = i & ~3, c = i & 3; let x = a[i]; if (ov > 0 && c < 3) { const g = a[j] * .27 + a[j + 1] * .56 + a[j + 2] * .17; x += (g * OV[c] - x) * ov * .93; x *= 1 - ov * (.40 + .30 * wx.storm - .16 * v); } this.hRay[i] = f(x + G[c] * (1 + .9 * Math.exp(-v * v * 9))); this.hMie[i] = f(b[i] * (1 - .92 * ov)); } this.tRay.needsUpdate = true; this.tMie.needsUpdate = true; }
  envMap() { const old = this.envRT; this.envRT = this.pm.fromScene(this.sky.dome, 0, .1, 100, { size: this.q.env }); this.scene.environment = this.envRT.texture; old?.dispose(); this.envT = 0; }
  prepare(t, wx) { this.environment(t, wx, true); this.clouds.full(); this.fft.update(t, 1); this.maps(); this.fft.update(t, 1); this.maps(); this.caustics.update(wx.wind); this.sea.update(t); this.envMap(); this.ready = true; }
  lightLevel() { const k = U.uKeyColor.value, a = U.uAmbient.value; return k.y * .22 + a.y * U.uSunE.value * .8 + .0015; }
  maps() { for (let c = 0; c < 3; c++) { U['uDisp' + c].value = this.fft.disp(c); U['uSlope' + c].value = this.fft.slope(c); } }
  // world light in rough candela terms, used to set exposure the way an eye would
  expose(dt, under, depth) {
    const k = U.uKeyColor.value, y = Math.max(.12, U.uKeyDir.value.y), a = U.uAmbient.value, E = U.uSunE.value; let L = (k.x * .2 + k.y * .7 + k.z * .1) * (y * .30 + .034 * (1 - y)) + (a.x * .2 + a.y * .7 + a.z * .1) * E * 3.1416 * .55; if (under) L *= .5 * Math.exp(-depth * .035) + .06; L *= 1 - .62 * (this.roof || 0);   // eyes open up under a roof 
    const want = 1.28 / Math.pow(L + .0025, .80) ; const cap = Math.min(want, 5.5 + 1.8 * U.uNight.value); this.exposure += (cap - this.exposure) * (dt > 1 ? 1 : 1 - Math.exp(-Math.max(0, dt) * (cap > this.exposure ? .9 : 2.2))); return this.exposure;
  }
  frame(dt, opt = {}) {
    const r = this.r, cam = this.camera, q = this.q; r.info.reset(); cam.updateMatrixWorld(); U.uTime.value = this.t % 4096; U.uCamPos.value.copy(cam.position);
    const wh = opt.water ?? [this.sea.height(cam.position.x, cam.position.z), 0, 0, 1], under = cam.position.y < wh[0], depth = Math.max(0, wh[0] - cam.position.y); U.uCamUnder.value = under ? 1 : 0; this.under = under;
    if (!opt.freeze) { const w = this.wx.wind, br = lerp(.79, .874, smooth(5.5, 10, w)) - .034 * smooth(13, 18, w); this.fft.update(this.t, dt, [br + .012, br, br - .012]);   /* measured: about 1% of the sea breaks at 10 m/s, 5% at 13, 10 to 15% in a storm */ this.maps(); this.ripples.update(dt, opt.focus?.x ?? cam.position.x, opt.focus?.z ?? cam.position.z); if (under || cam.position.y < 26) this.caustics.update(this.wx.wind); this.clouds.update(1); this.envT += dt; if (this.envT > 5) this.envMap(); }
    this.sky.update(cam, this.rev); this.torch.position.copy(U.uTorchPos.value); this.torch.target.position.copy(U.uTorchPos.value).add(U.uTorchDir.value); this.torch.intensity = U.uTorch.value * (under ? 1.5 : .5);
    // 1. the solid world
    r.setRenderTarget(this.A); r.setClearColor(0, 1); r.clear(true, true, false); r.render(this.scene, cam);
    // 2. a copy with depth, the hull mask, then the sea
    this.copy.uniforms.uT.value = this.A.texture; this.copy.uniforms.uD.value = this.A.depthTexture; draw(r, this.copy, this.B); r.setRenderTarget(this.B); if (this.mask.children.length) r.render(this.mask, cam); this.ocean.update(cam, this.A.texture, this.A.depthTexture, this.W, this.H, this.rev); r.render(this.water, cam);
    // 3. haze or water between the eye and everything, then particles, glow and colour
    this.post.composite(this.B.texture, this.B.depthTexture, cam, this.rev, wh); if (this.fx.children.length) { this.fxU.uDepth.value = this.B.depthTexture; this.fxU.uRes.value.set(this.W, this.H); this.fxU.uInvProj.value.copy(cam.projectionMatrixInverse); r.setRenderTarget(this.post.hdr); r.render(this.fx, cam); }
    const u = this.post.tu; u.uExp.value = this.expose(dt, under, depth); u.uUnder.value = under ? 1 : 0; u.uBloomK.value = under ? .10 : lerp(.045, .085, U.uNight.value); u.uFlash.value = this.flash; const nt = U.uNight.value; u.uSat.value = lerp(1.06, .72, nt); u.uTint.value.set(lerp(1, .80, nt), lerp(1, .93, nt), lerp(1, 1.18, nt)); this.post.finish(opt.target);
  }
}
