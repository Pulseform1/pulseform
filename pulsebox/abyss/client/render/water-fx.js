// Small simulations that feed the sea shader: light caustics, ripples and wakes around the player, and the foam pattern.
import * as THREE from 'three';
import { pass, draw, rt, HASH, passCam } from './gpu.js';
import { U } from './uniforms.js';
import { CASCADES } from '../../shared/spectrum.js';

export class Caustics {   // bend a sheet of light rays through the smallest wave tile and see where they bunch up
  constructor(renderer, size = 512, grid = 150) {
    this.r = renderer; this.rt = rt(size, size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); this.rt.texture.anisotropy = 4; U.uCaustics.value = this.rt.texture;
    const L = CASCADES[2].L, g = new THREE.InstancedBufferGeometry(), p = [], ix = []; for (let j = 0; j <= grid; j++) for (let i = 0; i <= grid; i++) p.push(i / grid, j / grid, 0); for (let j = 0; j < grid; j++) for (let i = 0; i < grid; i++) { const a = j * (grid + 1) + i; ix.push(a, a + 1, a + grid + 1, a + 1, a + grid + 2, a + grid + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.instanceCount = 9;
    this.scene = new THREE.Scene(); this.cam = passCam; this.mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uSlope2: U.uSlope2, uSlope1: U.uSlope1, uGain: { value: 1 } }, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: `uniform sampler2D uSlope2; uniform float uGain; out vec2 vO; void main(){ vec2 q = position.xy; vec2 s = textureLod(uSlope2, q, 1.).xy * uGain; vec3 N = normalize(vec3(-s.x, 1., -s.y)), R = refract(vec3(0., -1., 0.), N, .75); vec2 o = R.xz / -R.y * 2.6 / ${L.toFixed(2)}; vO = q * ${size.toFixed(1)}; vec2 c = vec2(float(gl_InstanceID % 3) - 1., float(gl_InstanceID / 3) - 1.); gl_Position = vec4((q + o + c) * 2. - 1., 0., 1.); }`,
      fragmentShader: 'precision highp float; in vec2 vO; out vec4 o0; void main(){ vec2 a = dFdx(vO), b = dFdy(vO); float k = abs(a.x * b.y - a.y * b.x); o0 = vec4(min(k, 9.), 0., 0., 1.); }' });
    const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; this.scene.add(m);
  }
  update(wind) { this.mat.uniforms.uGain.value = 2.1 - Math.min(1.1, wind * .09); const r = this.r, c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(), ac = r.autoClear; r.setClearColor(0, 0); r.autoClear = true; r.setRenderTarget(this.rt); r.render(this.scene, this.cam); r.setClearColor(c, a); r.autoClear = ac; }
}

const MAXS = 12;
export class Ripples {   // a small patch of real wave equation that follows the player: strokes, footsteps, hull and wake
  constructor(renderer, size = 256, span = 56) {
    this.r = renderer; this.size = size; this.span = span; const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.a = rt(size, size, o); this.b = rt(size, size, o); this.src = []; this.acc = 0; this.cx = this.cz = 0;
    this.mat = pass(`uniform sampler2D uPrev; uniform vec2 uShift; uniform vec4 uSrc[${MAXS}]; uniform vec4 uSrd[${MAXS}]; uniform int uN; uniform float uTexel; void main(){ vec2 u = vUv + uShift; if (min(u.x, u.y) < 0. || max(u.x, u.y) > 1.) { o0 = vec4(0.); return; } vec4 c = texture(uPrev, u); float t = uTexel; float l = texture(uPrev, u + vec2(t, 0.)).r + texture(uPrev, u - vec2(t, 0.)).r + texture(uPrev, u + vec2(0., t)).r + texture(uPrev, u - vec2(0., t)).r; float d = texture(uPrev, u + vec2(t, t)).r + texture(uPrev, u + vec2(-t, t)).r + texture(uPrev, u + vec2(t, -t)).r + texture(uPrev, u - vec2(t, t)).r; float lap = (l * 4. + d - 20. * c.r) / 6.;
      float n = 2. * c.r - c.g + lap * .16; n *= .9955; n = mix(n, c.r, .012); float f = c.b * .9905 - .0006; for (int i = 0; i < uN; i++) { vec2 e = vUv - uSrc[i].xy; float an = uSrd[i].x; e = vec2(e.x * cos(an) + e.y * sin(an), -e.x * sin(an) + e.y * cos(an)); e.y /= uSrd[i].y; float q = dot(e, e) / (uSrc[i].z * uSrc[i].z); if (q < 6.) { float g = exp(-q * 2.2); n += uSrc[i].w * g; f += uSrd[i].z * g; } }
      vec2 e = min(vUv, 1. - vUv); float k = smoothstep(0., .05, min(e.x, e.y)); o0 = vec4(clamp(n, -.6, .6) * k, c.r * k, clamp(f, 0., 1.3), 1.); }`, { uPrev: { value: null }, uShift: { value: new THREE.Vector2() }, uSrc: { value: Array.from({ length: MAXS }, () => new THREE.Vector4()) }, uSrd: { value: Array.from({ length: MAXS }, () => new THREE.Vector4()) }, uN: { value: 0 }, uTexel: { value: 1 / size } });
    U.uRipple.value = this.a.texture; U.uRippleWin.value.set(0, 0, span, 1);
  }
  // strength in metres of push per step; foam 0..1; stretch > 1 makes an oval along the heading
  add(x, z, radius, strength, foam = 0, heading = 0, stretch = 1) { if (this.src.length < MAXS) this.src.push([x, z, radius, strength, foam, heading, stretch]); }
  update(dt, x, z) {
    this.acc = Math.min(this.acc + dt, .05); const st = 1 / 60; let done = 0; const u = this.mat.uniforms, t = this.span / this.size;
    while (this.acc >= st && done < 3) {
      this.acc -= st; done++; const nx = Math.round(x / t) * t, nz = Math.round(z / t) * t; u.uShift.value.set((nx - this.cx) / this.span, (nz - this.cz) / this.span); this.cx = nx; this.cz = nz;
      u.uN.value = this.src.length; this.src.forEach((s, i) => { u.uSrc.value[i].set((s[0] - nx) / this.span + .5, (s[1] - nz) / this.span + .5, s[2] / this.span, s[3]); u.uSrd.value[i].set(s[5], s[6], s[4], 0); });
      u.uPrev.value = this.a.texture; draw(this.r, this.mat, this.b); [this.a, this.b] = [this.b, this.a]; U.uRipple.value = this.a.texture; U.uRippleWin.value.set(nx, nz, this.span, 1);
    }
    if (done) this.src.length = 0;
  }
}

export function foamTexture(renderer, size = 512) {   // R: lace of foam strings around holes, G: fine bubbles, B: soft noise
  const t = rt(size, size, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); t.texture.anisotropy = 4;
  const m = pass(`${HASH}
    vec2 cell(vec2 p, float n){ vec2 i = floor(p * n), f = fract(p * n); float a = 9., b = 9.; for (int y=-1; y<=1; y++) for (int x=-1; x<=1; x++) { vec2 o = vec2(x, y); vec2 r = o + hash22(mod(i + o, n) + n * 3.) * .9 - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(vec2(a, b)); }
    float pn(vec2 p, float n){ vec2 i = floor(p * n), f = fract(p * n); f = f*f*(3.-2.*f); return mix(mix(hash12(mod(i, n)), hash12(mod(i+vec2(1,0), n)), f.x), mix(hash12(mod(i+vec2(0,1), n)), hash12(mod(i+vec2(1,1), n)), f.x), f.y); }
    void main(){ vec2 p = vUv; vec2 w = vec2(pn(p, 6.) + .5 * pn(p, 13.), pn(p + .37, 6.) + .5 * pn(p + .37, 13.)) - .75; vec2 q = p + w * .045; vec2 a = cell(q, 7.), b = cell(q + .13, 15.), c = cell(q, 31.), d = cell(p, 64.);
      float l = pow(1. - smoothstep(0., .55, a.y - a.x), 1.6) * .6 + pow(1. - smoothstep(0., .6, b.y - b.x), 1.6) * .42 + (1. - smoothstep(0., .7, c.y - c.x)) * .2; l *= .55 + .8 * pn(p, 9.); float n = pn(p, 5.) * .5 + pn(p, 11.) * .3 + pn(p, 23.) * .2;
      float fine = .55 * (1. - smoothstep(.1, .6, d.x)) + .45 * (1. - smoothstep(0., .5, c.y - c.x)); o0 = vec4(clamp(l, 0., 1.), clamp(fine, 0., 1.), n, 1.); }`);
  draw(renderer, m, t); m.dispose(); U.uFoamTex.value = t.texture; return t;
}
