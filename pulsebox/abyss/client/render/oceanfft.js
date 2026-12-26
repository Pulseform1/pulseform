// GPU side of the sea: the spectrum of shared/spectrum.js, turned into displacement and slope maps with an inverse FFT each frame.
import * as THREE from 'three';
import { pass, draw, rt } from './gpu.js';
import { CASCADES, CHOP, LOOP, G, gaussPair } from '../../shared/spectrum.js';
const C = CASCADES.length;
export class OceanFFT {
  constructor(renderer, size = 256) {
    this.r = renderer; const N = this.N = size, gl = renderer.getContext(); this.float = !!renderer.extensions.get('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType;
    // the random numbers of every wave, laid out so texel (i, j) is wave (i or i-N, j or j-N): this is what makes the CPU copy match
    const d = new Float32Array(N * C * N * 4), o = [0, 0];
    for (let c = 0; c < C; c++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const kx = i < N / 2 ? i : i - N, kz = j < N / 2 ? j : j - N, p = (j * N * C + c * N + i) * 4; gaussPair(kx, kz, c, o); d[p] = o[0]; d[p + 1] = o[1]; gaussPair(-kx, -kz, c, o); d[p + 2] = o[0]; d[p + 3] = o[1]; }
    this.noise = new THREE.DataTexture(d, N * C, N, THREE.RGBAFormat, THREE.FloatType); this.noise.needsUpdate = true;
    const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: this.float };
    this.h0 = rt(N * C, N, near); this.a = rt(N * C, N, { ...near, count: 2 }); this.b = rt(N * C, N, { ...near, count: 2 });
    const casc = `const int N = ${N}; const float LS[${C}] = float[](${CASCADES.map(c => c.L.toFixed(2)).join()}); const float K0[${C}] = float[](${CASCADES.map(c => c.k0.toFixed(5)).join()}); const float K1[${C}] = float[](${CASCADES.map(c => c.k1.toFixed(3)).join()}); const float CH[${C}] = float[](${CHOP.map(c => c.toFixed(3)).join()}); const float PI = 3.14159265359;
      void wave(ivec2 q, out int c, out vec2 k){ c = q.x / N; int i = q.x - c * N, j = q.y; k = vec2(i < N/2 ? i : i - N, j < N/2 ? j : j - N) * (2. * PI / LS[c]); }`;
    this.mInit = pass(`uniform sampler2D uNoise; uniform vec4 uW1, uW2, uS1, uS2; ${casc}
      float nrm(float s){ float s2=s*s, s3=s2*s, s4=s3*s; return s < 5. ? -.000564*s4 + .00776*s3 - .044*s2 + .192*s + .163 : -4.8e-8*s4 + 1.07e-5*s3 - 9.53e-4*s2 + 5.9e-2*s + .393; }
      float spec(vec4 a, vec4 b, float w, float th){ float peak = a.y, sg = w <= peak ? .07 : .09, r = exp(-(w-peak)*(w-peak)/(2.*sg*sg*peak*peak)), iw = 1./w, q = peak*iw; float S = a.w * a.x * ${(G * G).toFixed(4)} * iw*iw*iw*iw*iw * exp(-1.25*q*q*q*q) * pow(b.x, r);
        float x = w / peak, sp = (w > peak ? 9.77 * pow(x, -2.5) : 6.97 * pow(x, 5.)) + 16. * tanh(min(peak / w, 20.)) * b.y * b.y; float d = th - a.z; d = atan(sin(d), cos(d));
        float dir = nrm(sp) * pow(abs(cos(d * .5)), 2. * sp), fl = abs(d) < PI*.5 ? 2./PI * cos(d) * cos(d) : 0.; return S * mix(fl, dir, b.z); }
      float amp(vec2 k, int c){ float K = length(k); if (K < K0[c] || K >= K1[c]) return 0.; float w = sqrt(${G} * K), th = atan(k.y, k.x), dw = ${G} / (2. * w), dk = 2. * PI / LS[c]; float E = spec(uW1, uW2, w, th) + spec(uS1, uS2, w, th); return .5 * sqrt(max(E, 0.) * dw / K) * dk * exp(-K * K * 1e-4); }
      void main(){ ivec2 q = ivec2(gl_FragCoord.xy); int c; vec2 k; wave(q, c, k); int i = q.x - c * N; if (i == N/2 || q.y == N/2) { o0 = vec4(0.); return; } vec4 n = texelFetch(uNoise, q, 0); float a = amp(k, c), b = amp(-k, c); o0 = vec4(n.xy * a, n.z * b, -n.w * b); }`,
      { uNoise: { value: this.noise }, uW1: { value: new THREE.Vector4() }, uW2: { value: new THREE.Vector4() }, uS1: { value: new THREE.Vector4() }, uS2: { value: new THREE.Vector4() } });
    this.mTime = pass(`uniform sampler2D uH; uniform float uT; ${casc} vec2 mul(vec2 a, vec2 b){ return vec2(a.x*b.x - a.y*b.y, a.x*b.y + a.y*b.x); }
      void main(){ ivec2 q = ivec2(gl_FragCoord.xy); int c; vec2 k; wave(q, c, k); vec4 h = texelFetch(uH, q, 0); float K = max(length(k), 1e-4); float W0 = 2. * PI / ${LOOP.toFixed(1)}; float n = max(1., floor(sqrt(${G} * K) / W0 + .5)); float ph = 2. * PI * fract(n * uT); vec2 e = vec2(cos(ph), sin(ph));
        vec2 H = mul(h.xy, e) + mul(h.zw, vec2(e.x, -e.y)), iH = vec2(-H.y, H.x); float l = CH[c];
        vec2 Dx = iH * k.x / K * l, Dz = iH * k.y / K * l, Dy = H, Dyx = iH * k.x, Dyz = iH * k.y, Dxx = -H * k.x * k.x / K * l, Dzz = -H * k.y * k.y / K * l, Dxz = -H * k.x * k.y / K * l;
        o0 = vec4(Dx + vec2(-Dz.y, Dz.x), Dy + vec2(-Dxz.y, Dxz.x)); o1 = vec4(Dyx + vec2(-Dyz.y, Dyz.x), Dxx + vec2(-Dzz.y, Dzz.x)); }`, { uH: { value: this.h0.texture }, uT: { value: 0 } }, { out: 2 });
    const fft = axis => pass(`uniform sampler2D uA, uB; uniform float uS; const float N = ${N.toFixed(1)}; vec2 mul(vec2 a, vec2 b){ return vec2(a.x*b.x - a.y*b.y, a.x*b.y + a.y*b.x); }
      void main(){ vec2 f = gl_FragCoord.xy - .5; ${axis ? 'float ix = f.y;' : 'float base = floor(f.x / N) * N; float ix = f.x - base;'} float e = floor(ix / uS) * (uS * .5) + mod(ix, uS * .5); ivec2 a = ${axis ? 'ivec2(f.x, e), b = ivec2(f.x, e + N * .5)' : 'ivec2(base + e, f.y), b = ivec2(base + e + N * .5, f.y)'};
        float w = 6.28318530718 * ix / uS; vec2 t = vec2(cos(w), sin(w)); vec4 x = texelFetch(uA, a, 0), y = texelFetch(uA, b, 0); o0 = x + vec4(mul(t, y.xy), mul(t, y.zw)); x = texelFetch(uB, a, 0); y = texelFetch(uB, b, 0); o1 = x + vec4(mul(t, y.xy), mul(t, y.zw)); }`, { uA: { value: null }, uB: { value: null }, uS: { value: 2 } }, { out: 2 });
    this.mH = fft(0); this.mV = fft(1);
    this.mOut = pass(`uniform sampler2D uA, uB, uPrev; uniform float uC, uDt, uFoam, uGain; const int N = ${N};
      void main(){ ivec2 q = ivec2(gl_FragCoord.xy), p = ivec2(q.x + int(uC) * N, q.y); vec4 a = texelFetch(uA, p, 0), b = texelFetch(uB, p, 0); float J = (1. + b.z) * (1. + b.w) - a.w * a.w; float prev = texelFetch(uPrev, q, 0).a; float f = clamp((uFoam - J) * uGain, 0., 1.4); f = max(f, prev * exp(-uDt * (uC < .5 ? .32 : uC < 1.5 ? .55 : 1.2)) - uDt * .02);
        o0 = vec4(a.x, a.z, a.y, f); o1 = b; }`, { uA: { value: null }, uB: { value: null }, uPrev: { value: null }, uC: { value: 0 }, uDt: { value: .016 }, uFoam: { value: .55 }, uGain: { value: 5 } }, { out: 2 });
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), mk = () => { const t = rt(N, N, { count: 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); t.textures[1].anisotropy = aniso; return t; };
    this.maps = CASCADES.map(() => [mk(), mk()]); this.flip = 0; this.key = '';
  }
  setParams(sp) {
    const key = JSON.stringify(sp); if (key === this.key) return; this.key = key; const u = this.mInit.uniforms, f = (p, a, b) => { a.set(p.alpha, p.peak, p.angle, p.scale); b.set(p.gamma, p.swell, p.spreadBlend, 0); };
    f(sp.wind, u.uW1.value, u.uW2.value); f(sp.swell, u.uS1.value, u.uS2.value); draw(this.r, this.mInit, this.h0);
  }
  // foam: for each size of wave, how far it has to fold over before it breaks (1 = flat water breaks, 0 = never)
  update(t, dt, foam = [.70, .64, .58]) {
    this.mTime.uniforms.uT.value = (t % LOOP) / LOOP; draw(this.r, this.mTime, this.a); let s = this.a, d = this.b;
    for (const m of [this.mH, this.mV]) for (let k = 2; k <= this.N; k *= 2) { m.uniforms.uA.value = s.textures[0]; m.uniforms.uB.value = s.textures[1]; m.uniforms.uS.value = k; draw(this.r, m, d); [s, d] = [d, s]; }
    const u = this.mOut.uniforms; u.uA.value = s.textures[0]; u.uB.value = s.textures[1]; u.uDt.value = dt; const w = 1 - this.flip;
    for (let c = 0; c < C; c++) { u.uC.value = c; u.uFoam.value = foam[c]; u.uPrev.value = this.maps[c][this.flip].textures[0]; draw(this.r, this.mOut, this.maps[c][w]); }
    this.flip = w;
  }
  disp(c) { return this.maps[c][this.flip].textures[0]; } slope(c) { return this.maps[c][this.flip].textures[1]; }
  dispose() { for (const t of [this.h0, this.a, this.b, this.noise, ...this.maps.flat()]) t.dispose(); }
}
