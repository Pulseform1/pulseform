// Light you can see: beams in the water, soft halos around lamps, the pool in the boat's floor, and glass.
import * as THREE from 'three';
import { SEA, WATER, OUT } from './sea.js';
const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false, glslVersion: THREE.GLSL3 }, MIX = { ...ADD, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const all = new Set(); export function glowQ(hdr) { glowQ.hdr = hdr; for (const m of all) { if (hdr) m.defines.HDR = 1; else delete m.defines.HDR; m.needsUpdate = true; } }
const mk = o => { const m = new THREE.ShaderMaterial({ ...o, defines: glowQ.hdr ? { HDR: 1 } : {} }); all.add(m); return m; };
// in the light presets colours are already toned when they reach the picture, so added light is softened here instead
const SOFT = `\n#ifdef HDR\n#define LIFT(c) (c)\n#else\n#define LIFT(c) (1. - exp(-(c) * F[4].w * .9))\n#endif\n`;
export function beam(color = [1, .93, .8], len = 14, r0 = .09, r1 = 3.4) {
  const g = new THREE.CylinderGeometry(r1, r0, len, 20, 5, true); g.translate(0, len / 2, 0); g.rotateX(Math.PI / 2);
  const m = mk({ ...ADD, side: THREE.DoubleSide, uniforms: { ...SEA, uC: { value: new THREE.Vector3(...color) }, uI: { value: 1 }, uL: { value: len } }, vertexShader: 'varying vec3 vP, vN; varying float vZ; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = mat3(modelMatrix) * normal; vZ = position.z; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${WATER}${SOFT}varying vec3 vP, vN; varying float vZ; uniform vec3 uC; uniform float uI, uL; layout(location = 0) out vec4 o0; void main(){ vec3 d = vP - uCam; float L = length(d); float e = abs(dot(normalize(vN), d / L)); float t = clamp(vZ / uL, 0., 1.); float a = e * e * (1. - t) * (1. - t) * smoothstep(0., .02, t) * uI * smoothstep(.3, 2.5, L); float n = textureLod(tCaus, vP.xz * .05 + vP.y * .04 + uTime * .006, 4.3).r; o0 = vec4(LIFT(uC * a * (.6 + n) * .16 * exp(-uK * L)), 0.); }` });
  const q = new THREE.Mesh(g, m); q.renderOrder = 70; q.frustumCulled = true; return q;
}
// round soft light, always facing the eye. Add places with set(i, x, y, z, size, r, g, b)
export class Halos {
  constructor(scene, n = 48) {
    this.n = n; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.p = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.c = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); this.p.setUsage(THREE.DynamicDrawUsage); this.c.setUsage(THREE.DynamicDrawUsage); g.setAttribute('pt', this.p); g.setAttribute('co', this.c); g.instanceCount = 0; this.g = g;
    this.m = new THREE.Mesh(g, mk({ ...ADD, uniforms: { ...SEA }, vertexShader: `${WATER} attribute vec4 pt; attribute vec3 co; varying vec2 vQ; varying vec3 vC; void main(){ vec4 c = viewMatrix * vec4(pt.xyz, 1.); float L = -c.z; vQ = position.xy; vC = co * exp(-uK * L * .8) * smoothstep(.1, .8, L); float k = 1. - min(.35, L * .3) / max(L, .01); c.xyz *= k; c.xy += position.xy * pt.w * k; gl_Position = projectionMatrix * c; }`, fragmentShader: `uniform vec4 F[28]; ${SOFT} varying vec2 vQ; varying vec3 vC; layout(location = 0) out vec4 o0; void main(){ float r = length(vQ); if (r > 1.) discard; float a = (1. - r); a = a * a * a * .55 + pow(max(1. - r * 5., 0.), 2.) * 1.3; o0 = vec4(LIFT(vC * a), 0.); }` })); this.m.frustumCulled = false; this.m.renderOrder = 72; scene.add(this.m); this.i = 0;
  }
  begin() { this.i = 0; }
  add(x, y, z, s, r, g, b) { if (this.i >= this.n || r + g + b < .004) return; const i = this.i++, p = this.p.array, c = this.c.array; p[i * 4] = x; p[i * 4 + 1] = y; p[i * 4 + 2] = z; p[i * 4 + 3] = s; c[i * 3] = r; c[i * 3 + 1] = g; c[i * 3 + 2] = b; }
  commit() { this.g.instanceCount = this.i; this.m.visible = this.i > 0; if (this.i) { this.p.needsUpdate = true; this.c.needsUpdate = true; } }
}
// the pool in the floor: from above dark water with lamp light running over it, from below a bright wrinkled window
export function poolSurface(w, l) {
  const g = new THREE.PlaneGeometry(w + .05, l + .05, 1, 1); g.rotateX(-Math.PI / 2); const m = mk({ ...MIX, side: THREE.DoubleSide, uniforms: { ...SEA, uStir: { value: 0 }, uBelow: { value: new THREE.Vector3(0, 0, 0) } }, vertexShader: 'varying vec3 vP; varying vec2 vQ; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vQ = position.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `${WATER}${OUT}\nvarying vec3 vP; varying vec2 vQ; uniform sampler2D tWave; uniform float uStir; uniform vec3 uBelow; void main(){ vec3 e = normalize(vP - uCam); vec2 s = texture(tWave, vQ * .23 + uTime * vec2(.021, .013)).xy + texture(tWave, vQ.yx * .31 - uTime * vec2(.017, .024)).xy - 1.; s *= .8 + uStir * 2.; vec3 n = normalize(vec3(s.x, 1., s.y)); vec3 c; float a;
      if (uDry > .5) { float f = pow(1. - max(dot(-e, n), 0.), 4.); vec3 r = reflect(e, n); float hot = smoothstep(.86, .995, r.y) * 1.2 + smoothstep(.55, .8, abs(r.x)) * .08; c = vec3(.012, .085, .10) * .55 + vec3(1., .78, .50) * hot * (.35 + .65 * f) + vec3(.05, .16, .17) * smoothstep(.1, .5, s.x + s.y); a = .30 + .55 * f + hot * .4; if (uBelow.z > 0.) { vec2 q = vQ + s * .35 + e.xz / max(-e.y, .25) * 1.2 - uBelow.xy; float g = exp(-dot(q, q) * 1.5) * uBelow.z; c += vec3(.55, .95, .85) * g; a = min(1., a + g * .8); } }
      else { float up = max(dot(e, n), 0.); c = vec3(1., .80, .55) * (.25 + .9 * smoothstep(.55, .95, up + s.x * .3)) * .8; c = waterFog(c, vP); a = .85; } putSee(c, clamp(a, 0., 1.)); }` });
  const q = new THREE.Mesh(g, m); q.renderOrder = 60; return q;
}
// window glass: clear in the middle, bright at grazing angles, with one long soft reflection
export const glassMat = () => mk({ ...MIX, side: THREE.DoubleSide, uniforms: { ...SEA }, vertexShader: 'varying vec3 vP, vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `${WATER}${OUT}\nvarying vec3 vP, vN; void main(){ vec3 e = normalize(vP - uCam), n = normalize(vN); float d = abs(dot(e, n)), f = pow(1. - d, 3.); vec3 r = reflect(e, n); float s = smoothstep(.80, .98, abs(r.y)) * .25; vec3 c = mix(vec3(.05, .16, .19), F[6].xyz * F[27].xyz * .7, .6) * (uDry > .5 ? .35 : 1.); putSee(c + s * vec3(.5, .46, .38) * uDry * .25, clamp(f * .55 + .035 + s * .12, 0., .8)); }` });
