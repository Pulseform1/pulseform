// Volumetric clouds painted into a map of the sky dome, one tile per frame. Clouds are kilometres away, so the map stays valid while the
// player moves; two finished maps are cross-faded while the next one is painted. The sea reflects the same map.
import * as THREE from 'three';
import { pass, draw, rt, HASH, passCam } from './gpu.js';
import { SKY_GLSL } from './atmosphere.js';

const NOISE = /* glsl */`
uniform float uZ; ${HASH}
float worley(vec3 p, float f){ p *= f; vec3 i = floor(p), q = fract(p); float d = 1.; for (int z=-1; z<=1; z++) for (int y=-1; y<=1; y++) for (int x=-1; x<=1; x++) { vec3 o = vec3(x,y,z); vec3 c = mod(i + o, f); vec3 r = o + hash33(c + f * 7.) - q; d = min(d, dot(r, r)); } return 1. - sqrt(d); }
float grad(vec3 c, vec3 r, float f){ vec3 g = hash33(mod(c, f) + 17.) * 2. - 1.; return dot(normalize(g + 1e-4), r); }
float perlin(vec3 p, float f){ p *= f; vec3 i = floor(p), q = fract(p), u = q*q*q*(q*(q*6.-15.)+10.);
  return mix(mix(mix(grad(i, q, f), grad(i+vec3(1,0,0), q-vec3(1,0,0), f), u.x), mix(grad(i+vec3(0,1,0), q-vec3(0,1,0), f), grad(i+vec3(1,1,0), q-vec3(1,1,0), f), u.x), u.y),
             mix(mix(grad(i+vec3(0,0,1), q-vec3(0,0,1), f), grad(i+vec3(1,0,1), q-vec3(1,0,1), f), u.x), mix(grad(i+vec3(0,1,1), q-vec3(0,1,1), f), grad(i+vec3(1,1,1), q-vec3(1,1,1), f), u.x), u.y), u.z); }
void main(){ vec3 p = vec3(vUv, uZ);
  float pf = 0., a = 1., w = 0., f = 4.; for (int i = 0; i < 4; i++) { pf += a * perlin(p, f); w += a; a *= .5; f *= 2.; } pf = clamp(pf / w * .9 + .5, 0., 1.);
  float w1 = worley(p, 4.), w2 = worley(p, 8.), w3 = worley(p, 16.);
  float wf = w1 * .625 + w2 * .25 + w3 * .125, pw = clamp((pf - (wf - 1.)) / (2. - wf), 0., 1.);
  o0 = vec4(pw, wf, w2 * .625 + w3 * .25 + worley(p, 24.) * .125, w3 * .6 + worley(p, 32.) * .4); }`;

export const CLOUD_FIELD = /* glsl */`
uniform sampler3D uN3; uniform vec4 uCloud; /* cover, storm, wind offset xz in km */
float coverAt(vec2 km){ vec2 q = km + uCloud.zw; float a = texture(uN3, vec3(q * .0165, .37)).r, b = texture(uN3, vec3(q * .053 + .4, .81)).r; float n = a * .68 + b * .32; float c = uCloud.x; return smoothstep(1.02 - c * .72, 1.3 - c * .62, n + .20); }`;

const MARCH = /* glsl */`
${SKY_GLSL}${HASH}${CLOUD_FIELD}
uniform vec3 uSunT, uAmbient, uMoonT; uniform vec2 uRes; uniform float uSteps, uSeed;
const float R = 6360.; 
float shell(vec3 d, float h){ float b = R * d.y; return sqrt(b*b + 2.*R*h + h*h) - b; }
float dens(vec3 p, float h, bool fine){ // p in km, h 0..1 inside the layer
  float c = coverAt(p.xz); if (c <= .01) return 0.; float storm = uCloud.y;
  vec3 q = p + vec3(uCloud.z, 0., uCloud.w); q.xz += h * .35;
  vec4 n = texture(uN3, q * .155); float shape = smoothstep(0., .1, h) * smoothstep(1., mix(.32, .62, max(c * .5, storm)), h);
  float b = n.r * shape; b = clamp((b - (1. - c)) / max(c, .001), 0., 1.); if (b <= 0.) return 0.;
  if (fine) { vec4 m = texture(uN3, q * .62 + n.gba * .04); float e = mix(m.b, 1. - m.b, clamp(h * 4., 0., 1.)) * .55 + (1. - m.a) * .2; b = clamp((b - e * .42) / (1. - e * .42), 0., 1.); }
  return b * mix(1., 1.9, storm); }
float hg(float c, float g){ float k = 1. + g*g - 2.*g*c; return (1. - g*g) / (12.566 * pow(k, 1.5)); }
void main(){
  vec2 p = vUv * 2. - 1.; float r2 = dot(p, p); if (r2 > 1.03) { o0 = vec4(0., 0., 0., 1.); return; }
  vec3 d = normalize(vec3(2.*p.x, max(1. - r2, .004), 2.*p.y)); float storm = uCloud.y;
  float h0 = mix(1.25, .75, storm), h1 = mix(2.9, 4.2, storm); float t0 = shell(d, h0), t1 = shell(d, h1); float far = 75.;
  vec3 L = uSunDir.y > -.06 ? uSunDir : uMoonDir; vec3 Lc = uSunDir.y > -.06 ? uSunT * uSunE : uMoonT * uSunE; float mu = dot(d, L);
  vec3 sum = vec3(0.); float T = 1., depth = 0., wsum = 0.;
  if (t0 < far) { t1 = min(t1, far); float n = floor(mix(uSteps, uSteps * 1.7, pow(1. - d.y, 3.))), dt = (t1 - t0) / n; float t = t0 + dt * (.25 + .5 * hash12(gl_FragCoord.xy + uSeed * 17.)); 
    float ph = mix(hg(mu, .78), hg(mu, -.22), .42) + .06; 
    for (float i = 0.; i < n; i++) { vec3 q = d * t; float alt = length(q + vec3(0., R, 0.)) - R, h = (alt - h0) / (h1 - h0); float s = dens(q, h, true);
      if (s > .002) { float od = 0.; float ls = .09; vec3 lp = q; float ld = max(L.y, .08); vec3 LL = normalize(vec3(L.x, ld, L.z)); for (int k = 0; k < 5; k++) { lp += LL * ls; float lh = (length(lp + vec3(0., R, 0.)) - R - h0) / (h1 - h0); if (lh > 1.) break; od += dens(lp, lh, k < 2) * ls; ls *= 1.75; }
        float ext = 26.; float b1 = exp(-od * ext), b2 = exp(-od * ext * .28) * .5, b3 = exp(-od * ext * .08) * .16; float pow_ = 1. - exp(-s * 5. - od * 14.);
        vec3 S = Lc * (b1 * ph + b2 * (.07 + ph * .3) + b3 * .08) * mix(1., pow_, .45) * 3.4; S += uAmbient * uSunE * mix(.5, 1.25, h) * mix(.95, .5, storm); if (storm > .01) { vec2 u = q.xz + uCloud.zw * 1.3; float m1 = texture(uN3, vec3(u * .042, .63)).r, m2 = texture(uN3, vec3(u * .16 + m1 * .5, .22)).r; S *= mix(1., .28 + 1.75 * smoothstep(.28, .78, m1 * .62 + m2 * .38), storm); }
        float a = exp(-s * ext * dt); vec3 I = S * (1. - a); sum += T * I; wsum += T * (1. - a); depth += T * (1. - a) * t; T *= a; if (T < .015) { T = 0.; break; } }
      t += dt; } }
  if (wsum > 0.) { float D = depth / wsum; float f = 1. - exp(-D * .022 * (1. + storm)); vec3 hz = skySoft(normalize(vec3(d.x, max(d.y, .02), d.z))); sum = mix(sum, hz * (1. - T), f); }
  // high thin cirrus
  float tc = shell(d, 8.5); if (tc < 160.) { vec2 q = d.xz * tc + uCloud.zw * 2.2; float a = fbm2(vec2(q.x * .045 + q.y * .02, q.y * .16 - q.x * .05) + fbm2(q * .06) * 1.5), b = fbm2(q * .5); float c = smoothstep(.5, .82, a) * (.35 + .65 * b) * .5 * (1. - storm) * smoothstep(160., 60., tc);
    vec3 S = Lc * (hg(mu, .6) * .55 + .045) + uAmbient * uSunE * .35; float tr = 1. - c * .7; sum += T * S * (1. - tr) * 1.4; T *= tr; }
  o0 = vec4(sum, T); }`;

export class Clouds {
  constructor(renderer, U, size = 1024, steps = 34) {
    this.r = renderer; this.U = U; this.size = size; this.tiles = 8; this.i = 0; this.steps = steps;
    const n = 64, V = this.vol = new THREE.WebGL3DRenderTarget(n, n, n, { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, generateMipmaps: false }); const t = V.texture; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter;
    const m = pass(NOISE, { uZ: { value: 0 } }); for (let z = 0; z < n; z++) { m.uniforms.uZ.value = (z + .5) / n; renderer.setRenderTarget(V, z); drawLayer(renderer, m, V, z); } m.dispose();
    U.uN3.value = t; this.alloc(size);
    this.mat = pass(MARCH, { uSkyRay: U.uSkyRay, uSkyMie: U.uSkyMie, uSunDir: U.uSunDir, uMoonDir: U.uMoonDir, uSunE: U.uSunE, uSunT: U.uSunT, uMoonT: U.uMoonT, uAmbient: U.uAmbient, uN3: U.uN3, uCloud: { value: new THREE.Vector4(.4, 0, 0, 0) }, uRes: { value: new THREE.Vector2(size, size) }, uSteps: { value: steps }, uSeed: { value: 0 } });
    // moving cloud shadows on sea and land
    this.sh = rt(256, 256, { type: THREE.UnsignedByteType, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    this.shMat = pass(`${HASH}${CLOUD_FIELD} uniform vec3 uSunDir; uniform vec2 uCenter; void main(){ vec2 km = ((vUv - .5) * 9000. + uCenter) * .001; vec3 L = normalize(vec3(uSunDir.x, max(uSunDir.y, .12), uSunDir.z)); vec2 o = L.xz / L.y; float a = 0.; for (float i = 0.; i < 4.; i++) { vec2 q = km + o * (1.35 + i * .35); a += coverAt(q) * smoothstep(.35, .85, texture(uN3, vec3((q + uCloud.zw) * .155, .2 + i * .06)).r * 1.25); } o0 = vec4(exp(-a * mix(.75, 1.1, uCloud.y))); }`, { uN3: U.uN3, uCloud: this.mat.uniforms.uCloud, uSunDir: U.uSunDir, uCenter: { value: new THREE.Vector2() } });
    U.uCloudShadow.value = this.sh.texture; this.shTick = 0;
  }
  alloc(size) { for (const m of this.maps || []) m.dispose(); this.size = size; this.maps = [0, 1, 2].map(() => rt(size, size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })); /* the water reflects the blurred levels */ this.raw?.dispose(); this.raw = rt(size, size); this.U.uCloudA.value = this.maps[0].texture; this.U.uCloudB.value = this.maps[1].texture; this.i = 0; }
  setWeather(w, wind) { const c = this.next ||= new THREE.Vector4(); c.set(w.cover, w.storm, wind[0], wind[1]); }
  begin() { this.mat.uniforms.uCloud.value.copy(this.next); this.mat.uniforms.uSeed.value = Math.random(); this.mat.uniforms.uSteps.value = this.steps; }
  full() { this.begin(); for (const m of [this.maps[0], this.maps[1]]) { this.mat.uniforms.uSeed.value = Math.random(); draw(this.r, this.mat, this.raw); this.smooth(m); } this.i = 0; this.U.uCloudMix.value = 1; this.shadow(true); }
  smooth(to) { this.sm ||= pass('uniform sampler2D uT; uniform float uP; void main(){ vec4 c = vec4(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += texture(uT, vUv + vec2(x, y) * uP) * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); o0 = c / 16.; }', { uT: { value: null }, uP: { value: 0 } }); this.sm.uniforms.uT.value = this.raw.texture; this.sm.uniforms.uP.value = 1 / this.size; draw(this.r, this.sm, to); }
  shadow(force) { if (!force && this.shTick++ % 12) return; const c = this.U.uCamPos.value; const u = this.shMat.uniforms.uCenter.value; u.set(Math.round(c.x / 200) * 200, Math.round(c.z / 200) * 200); this.U.uCloudCenter.value.copy(u); draw(this.r, this.shMat, this.sh); }
  update(perFrame = 1) {
    const n = this.tiles, s = this.size / n;
    for (let k = 0; k < perFrame; k++) {
      if (this.i === 0) this.begin();
      const j = (this.i * 27) % (n * n), x = j % n, y = Math.floor(j / n); draw(this.r, this.mat, this.raw, x * s, y * s, s, s);
      if (++this.i >= n * n) { this.i = 0; this.smooth(this.maps[2]); const [a, b, c] = this.maps; this.maps = [b, c, a]; this.U.uCloudA.value = b.texture; this.U.uCloudB.value = c.texture; }
      this.U.uCloudMix.value = (this.i + 1) / (n * n);
    }
    this.shadow();
  }
}
function drawLayer(renderer, mat, target, z) { const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(target, z); layerScene.children[0].material = mat; renderer.render(layerScene, layerCam); renderer.autoClear = ac; }
const layerScene = new THREE.Scene(), layerCam = passCam; { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const m = new THREE.Mesh(g); m.frustumCulled = false; layerScene.add(m); }
export const CLOUD_GLSL = /* glsl */`
uniform sampler2D uCloudA, uCloudB; uniform float uCloudMix;
vec4 cloudMap(vec3 d){ vec2 p = d.xz / (1. + max(d.y, 0.)) * .5 + .5; return mix(textureLod(uCloudA, p, 0.), textureLod(uCloudB, p, 0.), uCloudMix); }
vec4 cloudSoft(vec3 d, float spread){ vec2 p = d.xz / (1. + max(d.y, 0.)) * .5 + .5; float l = max(0., log2(spread * .42 * float(textureSize(uCloudA, 0).x))); return mix(textureLod(uCloudA, p, l), textureLod(uCloudB, p, l), uCloudMix); }`;
