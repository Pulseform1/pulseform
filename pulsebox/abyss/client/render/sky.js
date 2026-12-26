// The visible sky: scattering, sun, moon with phases, stars, Milky Way and the cloud map, drawn behind everything.
import * as THREE from 'three';
import { triangle, HASH } from './gpu.js';
import { U } from './uniforms.js';
import { SKY_GLSL } from './atmosphere.js';
import { CLOUD_GLSL } from './clouds.js';
const BODY = /* glsl */`
${SKY_GLSL}${CLOUD_GLSL}${HASH}
uniform vec3 uSunT, uMoonT, uAmbient; uniform float uTime, uNight, uStarRot, uMoonLit, uLight, uLunar; 
vec3 stars(vec3 d){ float c = cos(uStarRot), s = sin(uStarRot); d = vec3(d.x * c - d.y * s, d.x * s + d.y * c, d.z); vec3 r = vec3(0.); for (int k = 0; k < 2; k++) { float n = k == 0 ? 90. : 210.; vec3 a = abs(d); vec2 q; float f; if (a.x > a.y && a.x > a.z) { q = d.yz / a.x; f = d.x > 0. ? 0. : 1.; } else if (a.y > a.z) { q = d.xz / a.y; f = d.y > 0. ? 2. : 3.; } else { q = d.xy / a.z; f = d.z > 0. ? 4. : 5.; }
    vec2 g = q * n, i = floor(g), u = fract(g) - .5; float h = hash12(i + f * 113. + float(k) * 57.); if (h > (k == 0 ? .972 : .95)) { vec2 o = (hash22(i + f * 17.) - .5) * .7; float l = length(u - o); float m = pow(hash12(i + 3.7 + f), 7.) * 2.2 + (k == 0 ? .16 : .045); float tw = .75 + .25 * sin(uTime * (2. + 5. * hash12(i)) + h * 90.); vec3 tint = mix(vec3(1., .82, .66), vec3(.72, .84, 1.), hash12(i + 9.)); r += tint * m * tw * smoothstep(k == 0 ? .16 : .24, 0., l); } }
  vec3 ax = normalize(vec3(.35, .55, .75)); float b = dot(d, ax); float band = exp(-b * b * 14.); vec3 t = d * 3.; float n1 = fbm2(t.xy * 2. + t.z * 1.7), n2 = fbm2(t.yz * 5. + 4.); r += vec3(.55, .62, .85) * band * smoothstep(.32, .85, n1) * (.35 + .65 * n2) * .05; return r; }
vec3 moon(vec3 d){ vec3 m = uMoonDir; float c = dot(d, m); if (c < .9993) return vec3(0.); vec3 x = normalize(cross(m, vec3(0., 1., .1))), y = cross(x, m); vec2 p = vec2(dot(d, x), dot(d, y)) / .0235; float r2 = dot(p, p); if (r2 > 1.) return vec3(-1.); vec3 n = vec3(p, sqrt(1. - r2)); float ph = uLunar * 6.28318; vec3 l = vec3(sin(ph), 0., -cos(ph)); float lit = smoothstep(-.03, .12, dot(n, l)); float maria = smoothstep(.36, .7, fbm2(p * 1.9 + 7.)) * .45 + .16 * fbm2(p * 9.); vec3 a = vec3(1., .96, .88) * (1. - maria) * (.012 + lit); return a * smoothstep(1., .93, r2); }
vec3 fullSky(vec3 d){ vec3 dd = vec3(d.x, max(d.y, 0.), d.z); vec3 s = skyColor(normalize(dd)); float up = smoothstep(-.02, .12, d.y); vec3 sp = vec3(0.); float hz = smoothstep(0., .22, d.y); if (uNight > .01) sp += stars(d) * uNight * hz * 1.7; vec3 mo = d.y > -.01 ? moon(d) : vec3(0.); float day = 1. - uNight; if (mo.x >= 0.) sp += mo * mix(5., 1.1, day) * smoothstep(-.01, .06, d.y) * step(.0001, mo.x); else sp *= .05;
  float mg = pow(max(dot(d, uMoonDir), 0.), 220.) * .05 + pow(max(dot(d, uMoonDir), 0.), 24.) * .012; sp += uMoonT * uSunE * mg * 14.;
  float c = dot(d, uSunDir); float disc = smoothstep(.99994, .99998, c) + smoothstep(.9999, .99996, c) * .4; float cs = max(c, 0.); sp += uSunT * uSunE * (disc * 260. + pow(cs, 5200.) * 26. + pow(cs, 900.) * 3.2 + pow(cs, 160.) * .34) * smoothstep(-.02, .0, d.y + .012); s += sp; vec4 cl = cloudMap(normalize(dd)); s = s * mix(1., cl.a, up) + cl.rgb * up; return s + uLight * vec3(.75, .82, 1.) * (.35 + cl.rgb * .4) * (1. - cl.a * .85); }`;
export class Sky {
  constructor() {
    const pickU = {}; for (const k of ['uSkyRay', 'uSkyMie', 'uSunDir', 'uMoonDir', 'uSunE', 'uCloudA', 'uCloudB', 'uCloudMix', 'uSunT', 'uMoonT', 'uAmbient', 'uTime', 'uNight']) pickU[k] = U[k];
    this.u = { ...pickU, uStarRot: { value: 0 }, uMoonLit: { value: 1 }, uLunar: { value: .5 }, uLight: { value: 0 }, uInvVP: { value: new THREE.Matrix4() }, uFarD: { value: 1 } };
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: this.u, depthWrite: false, depthTest: true, toneMapped: false, vertexShader: 'uniform mat4 uInvVP; uniform float uFarD; out vec3 vD; void main(){ vec4 a = uInvVP * vec4(position.xy, uFarD, 1.); vD = a.xyz / a.w; gl_Position = vec4(position.xy, uFarD, 1.); }', fragmentShader: `precision highp float; precision highp sampler3D; in vec3 vD; out vec4 o0; ${BODY} void main(){ o0 = vec4(fullSky(normalize(vD)), 1.); }` });
    this.mesh = new THREE.Mesh(triangle, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 900;
    // a plain dome with sea below the horizon, used to light materials
    const e = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...this.u, uScatter: U.uScatter, uKeyColor: U.uKeyColor, uKeyDir: U.uKeyDir }, side: THREE.BackSide, depthWrite: false, toneMapped: false, vertexShader: 'out vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `precision highp float; precision highp sampler3D; in vec3 vD; out vec4 o0; uniform vec3 uScatter, uKeyColor, uKeyDir; uniform vec3 uAmbient; ${SKY_GLSL}${CLOUD_GLSL} void main(){ vec3 d = normalize(vD); vec3 u = normalize(vec3(d.x, abs(d.y) + .02, d.z)); vec4 c = cloudMap(u); vec3 s = skySoft(u) * c.a + min(c.rgb, vec3(uSunE * .5)); if (d.y < 0.) { vec3 sea = uScatter * 2.2 * (uKeyColor * max(uKeyDir.y, 0.) + uAmbient * uSunE * 3.14) ; vec3 ground = vec3(.3, .27, .2) * (uKeyColor * max(uKeyDir.y, 0.) + uAmbient * uSunE * 3.14) * .3183 * .55; s = mix(mix(s * .35, sea, .6), mix(sea, ground, .55), smoothstep(0., -.6, d.y)); } o0 = vec4(s, 1.); }` });
    this.dome = new THREE.Scene(); const s = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), e); s.frustumCulled = false; this.dome.add(s);
  }
  update(camera, rev) { this.u.uFarD.value = rev ? 1e-7 : .9999999; const m = this.u.uInvVP.value; const v = new THREE.Matrix4().extractRotation(camera.matrixWorld); m.copy(v).multiply(camera.projectionMatrixInverse); }
}
export { BODY as SKY_BODY };
