// Everything after the sea is drawn: haze, the underwater world (light loss, god rays, torch beam), glow, colour and anti-aliasing.
import * as THREE from 'three';
import { pass, draw, rt, HASH } from './gpu.js';
import { U } from './uniforms.js';
import { SKY_GLSL } from './atmosphere.js';

const COMPOSITE = /* glsl */`
uniform sampler2D uColor, uDepth, uCaustics, uCloudShadow; uniform mat4 uInvProj, uInvView; uniform float uRev, uTime, uNear, uCamUnder, uHaze, uTorch, uStorm, uNight, uCausticK; uniform vec3 uCamPos, uKeyDir, uKeyColor, uAmbient, uWaterK, uScatter, uTorchPos, uTorchDir; uniform vec4 uWater; uniform vec2 uRes, uCloudCenter;
${SKY_GLSL}${HASH}
vec3 wpos(vec2 uv, float d){ vec4 p = uInvProj * vec4(uv * 2. - 1., uRev > .5 ? d : d * 2. - 1., 1.); return (uInvView * vec4(p.xyz / p.w, 1.)).xyz; }
bool isSky(float d){ return uRev > .5 ? d <= 0. : d >= 1.; }
float cloudShade(vec2 xz){ vec2 u = (xz - uCloudCenter) / 9000. + .5; return texture(uCloudShadow, clamp(u, .01, .99)).r; }
void main(){
  vec2 uv = vUv; vec3 far = wpos(uv, uRev > .5 ? 1e-5 : .99999); vec3 ray = normalize(far - uCamPos); vec3 fwd = -vec3(uInvView[2]); vec3 np = uCamPos + ray * (uNear * 1.02 / max(dot(ray, fwd), .2));
  float wl = uWater.x + uWater.y * (np.x - uCamPos.x) + uWater.z * (np.z - uCamPos.z); float side = np.y - wl; bool under = side < 0.; float line = uWater.w > .5 ? smoothstep(uNear * .075, 0., abs(side)) : 0.;
  if (line > 0.) uv += vec2(0., .02) * line * (under ? 1. : -1.); float d = texture(uDepth, uv).r; vec3 c = texture(uColor, uv).rgb; bool sky = isSky(d); vec3 P = wpos(uv, d); float dist = sky ? 9e4 : distance(P, uCamPos);
  if (under) {
    float L = min(dist, 220.), d0 = max(0., -uCamPos.y); vec3 K = uWaterK * 1.02 + .012, Kd = uWaterK * 1.15; vec3 Ed = uKeyColor * max(uKeyDir.y, .04) * cloudShade(uCamPos.xz) + uAmbient * uSunE * 3.1416;
    vec3 q = K - Kd * ray.y; q = mix(q, vec3(1e-3), vec3(lessThan(abs(q), vec3(1e-3)))); vec3 ins = exp(-Kd * d0) * (1. - exp(-q * L)) / q; ins = max(ins, 0.);
    float mu = dot(ray, uKeyDir); float ph = .72 + .9 * pow(max(mu, 0.), 6.) + .28 * max(ray.y, 0.); vec3 S = uScatter * Ed * K * 1.28 * ph; vec3 vol = S * ins;
    #ifdef RAYS
    { vec3 Lr = refract(-normalize(vec3(uKeyDir.x, max(uKeyDir.y, .22), uKeyDir.z)), vec3(0., 1., 0.), .75); float Lm = min(L, 46.); float st = Lm / float(RAYS), t = st * ign(gl_FragCoord.xy); vec3 acc = vec3(0.); vec3 tac = vec3(0.); float shaft = pow(max(dot(ray, -Lr), 0.), 3.) * 1.5 + .28;
      for (int i = 0; i < RAYS; i++) { vec3 p = uCamPos + ray * t; float dep = -p.y; if (dep > 0.) { vec2 g = p.xz - Lr.xz / Lr.y * dep; float a = textureLod(uCaustics, g / 12.7 * .52, 2.6).r * textureLod(uCaustics, vec2(g.y, -g.x) / 12.7 * .19 + uTime * .002, 2.4).r; acc += exp(-K * t - Kd * dep) * (a * 1.25 - .55) * st; 
          if (uTorch > 0.) { vec3 tl = p - uTorchPos; float td = length(tl); float cx = dot(tl / td, uTorchDir) - 1., cone = .62 * exp(cx * 170.) + .30 * exp(cx * 34.) + .04 * smoothstep(-.21, -.08, cx); tac += exp(-K * (t + td)) * cone / (1. + td * td * .09) * st; } } t += st; }
      vol += max(acc, -ins * .5) * S * shaft * 1.9 * uCausticK; vol += tac * vec3(1., .94, .82) * uTorch * .0052 * (1. + 3. * uNight); }
    #endif
    c = c * exp(-K * L) + vol; c = mix(c, c * .35, line);
  } else {
    vec3 hd = normalize(vec3(ray.x, max(ray.y, .012), ray.z)); vec3 hz = skySoft(hd) * mix(1., .82, uStorm); vec3 T = exp(-uHaze * vec3(.82, 1., 1.22) * dist); if (!sky) c = c * T + hz * (1. - T); else { float k = (1. - exp(-uHaze * 9000. / (1. + max(ray.y, 0.) * 26.))) * smoothstep(1.6e-4, 9e-4, uHaze); c = mix(c, hz, k); } c = mix(c, c * .55 + hz * .12, line);
  }
  o0 = vec4(max(c, 0.), 1.); }`;

const DOWN = `uniform sampler2D uT; uniform vec2 uPx; uniform float uFirst; vec3 s(vec2 o){ return texture(uT, vUv + o * uPx).rgb; } vec3 kar(vec3 c){ return uFirst > .5 ? c / (1. + max(c.r, max(c.g, c.b)) * .25) : c; }
void main(){ vec3 e = s(vec2(0.)), j = s(vec2(-1, 1)), k = s(vec2(1, 1)), l = s(vec2(-1, -1)), m = s(vec2(1, -1)); vec3 a = s(vec2(-2, 2)), b = s(vec2(0, 2)), c = s(vec2(2, 2)), d = s(vec2(-2, 0)), f = s(vec2(2, 0)), g = s(vec2(-2, -2)), h = s(vec2(0, -2)), i = s(vec2(2, -2)); vec3 r = kar((j + k + l + m) * .25) * .5 + kar((a + b + d + e) * .25) * .125 + kar((b + c + e + f) * .25) * .125 + kar((d + e + g + h) * .25) * .125 + kar((e + f + h + i) * .25) * .125; o0 = vec4(min(r, vec3(400.)), 1.); }`;
const UP = `uniform sampler2D uT, uB; uniform vec2 uPx; uniform float uK; void main(){ vec3 r = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float w = (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); r += texture(uT, vUv + vec2(x, y) * uPx).rgb * w; } o0 = vec4(mix(texture(uB, vUv).rgb, r / 16., uK), 1.); }`;
const TONE = /* glsl */`
uniform sampler2D uT, uBloom; uniform float uExp, uBloomK, uUnder, uSat, uVig, uFlash, uDrops, uTime, uAspect, uDark; uniform vec3 uTint; ${HASH}
vec3 agx(vec3 c){ // Troy Sobotka's AgX, Benjamin Wrensch's fit: bright colours fade to white without shifting hue
  const mat3 M = mat3(.842479062253094, .0423282422610123, .0423756549057051, .0784335999999992, .878468636469772, .0784336, .0792237451477643, .0791661274605434, .879142973793104);
  const mat3 I = mat3(1.19687900512017, -.0528968517574562, -.0529716355144438, -.0980208811401368, 1.15190312990417, -.0980434501171241, -.0990297440797205, -.0989611768448433, 1.15107367264116);
  c = M * max(c, 0.); c = clamp((log2(max(c, 1e-10)) + 12.47393) / (4.026069 + 12.47393), 0., 1.); vec3 x2 = c * c, x4 = x2 * x2; c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232;
  float l = dot(c, vec3(.2126, .7152, .0722)); c = pow(max(c, 0.), vec3(1.30)) * 1.10; l = dot(c, vec3(.2126, .7152, .0722)); c = l + (c - l) * 1.42; return clamp(I * c, 0., 1.); }
void main(){ vec2 uv = vUv; 
  if (uDrops > .01) { vec2 o = vec2(0.); for (int k = 0; k < 2; k++) { float n = k == 0 ? 7. : 15.; vec2 q = vec2(uv.x * uAspect, uv.y + uTime * (k == 0 ? .035 : .012)) * n, i = floor(q), f = fract(q) - .5; float h = hash12(i + float(k) * 9.); vec2 c = (hash22(i) - .5) * .5; vec2 r = f - c; r.y *= .75; float rad = .05 + h * .22; float l = length(r); if (h > .45 && l < rad) o += r / rad * (1. - l / rad) * .05 * smoothstep(1. - h, 1., uDrops + .25); } uv += o; }
  if (uUnder > .5) uv += vec2(sin(uv.y * 9. + uTime * 1.1), cos(uv.x * 8. + uTime * .9)) * .0011;
  vec3 c = texture(uT, uv).rgb; c = mix(c, texture(uBloom, uv).rgb, uBloomK); c *= uExp; c += uFlash * vec3(.8, .88, 1.) * .15; c *= uTint; c = agx(c); float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, uSat), 0.); vec2 v = vUv - .5; c *= 1. - dot(v, v) * uVig; c *= 1. - uDark; o0 = vec4(c, dot(c, vec3(.299, .587, .114))); }`;
const FXAA = /* glsl */`
uniform sampler2D uT; uniform vec2 uPx; uniform float uSharp, uGrain, uTime; ${HASH}
void main(){ vec2 u = vUv; vec4 m = texture(uT, u); float n = texture(uT, u + vec2(0., uPx.y)).a, s = texture(uT, u - vec2(0., uPx.y)).a, e = texture(uT, u + vec2(uPx.x, 0.)).a, w = texture(uT, u - vec2(uPx.x, 0.)).a; float hi = max(m.a, max(max(n, s), max(e, w))), lo = min(m.a, min(min(n, s), min(e, w))), r = hi - lo; vec3 c = m.rgb;
  #ifdef AA
  if (r > max(.031, hi * .125)) { float nw = texture(uT, u + vec2(-uPx.x, uPx.y)).a, ne = texture(uT, u + uPx).a, sw = texture(uT, u - uPx).a, se = texture(uT, u + vec2(uPx.x, -uPx.y)).a; vec2 d = vec2(-((nw + ne) - (sw + se)), ((nw + sw) - (ne + se))); float red = max((nw + ne + sw + se) * .03125, .0078), rc = 1. / (min(abs(d.x), abs(d.y)) + red); d = clamp(d * rc, -8., 8.) * uPx; vec4 a = .5 * (texture(uT, u + d * (1./3. - .5)) + texture(uT, u + d * (2./3. - .5))), b = a * .5 + .25 * (texture(uT, u - d * .5) + texture(uT, u + d * .5)); float ml = min(lo, min(min(nw, ne), min(sw, se))), mh = max(hi, max(max(nw, ne), max(sw, se))); c = (b.a < ml || b.a > mh) ? a.rgb : b.rgb; }
  else
  #endif
  if (uSharp > 0.) { vec3 bl = (texture(uT, u + vec2(0., uPx.y)).rgb + texture(uT, u - vec2(0., uPx.y)).rgb + texture(uT, u + vec2(uPx.x, 0.)).rgb + texture(uT, u - vec2(uPx.x, 0.)).rgb) * .25; c = clamp(c + (c - bl) * uSharp, min(vec3(lo) * .6, c), vec3(1.)); }
  c += (hash12(gl_FragCoord.xy + fract(uTime) * 91.) - .5) * uGrain; o0 = vec4(c, 1.); }`;

export class Post {
  constructor(renderer) {
    this.r = renderer; const p = {}; for (const k of ['uTime', 'uCamPos', 'uSkyRay', 'uSkyMie', 'uSunDir', 'uMoonDir', 'uSunE', 'uKeyDir', 'uKeyColor', 'uAmbient', 'uWaterK', 'uScatter', 'uCaustics', 'uCausticK', 'uCloudShadow', 'uCloudCenter', 'uHaze', 'uTorch', 'uTorchPos', 'uTorchDir', 'uStorm', 'uNight', 'uCamUnder']) p[k] = U[k];
    this.cu = { ...p, uColor: { value: null }, uDepth: { value: null }, uInvProj: { value: new THREE.Matrix4() }, uInvView: { value: new THREE.Matrix4() }, uRev: { value: 0 }, uNear: { value: .1 }, uWater: { value: new THREE.Vector4() }, uRes: { value: new THREE.Vector2() } };
    this.comp = pass(COMPOSITE, this.cu); this.down = pass(DOWN, { uT: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } }); this.up = pass(UP, { uT: { value: null }, uB: { value: null }, uPx: { value: new THREE.Vector2() }, uK: { value: .6 } });
    this.tu = { uT: { value: null }, uBloom: { value: null }, uExp: { value: 1 }, uBloomK: { value: .05 }, uUnder: { value: 0 }, uSat: { value: 1.08 }, uVig: { value: .55 }, uFlash: { value: 0 }, uDrops: { value: 0 }, uTime: U.uTime, uAspect: { value: 1.6 }, uDark: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) } };
    this.tone = pass(TONE, this.tu); this.fu = { uT: { value: null }, uPx: { value: new THREE.Vector2() }, uSharp: { value: .25 }, uGrain: { value: .018 }, uTime: U.uTime }; this.fxaa = pass(FXAA, this.fu); this.fxaa.defines = { AA: 1 };
  }
  quality(q) { this.comp.defines = q.rays ? { RAYS: q.rays } : {}; this.comp.needsUpdate = true; this.levels = q.bloom || 0; this.fxaa.defines = q.aa === false ? {} : { AA: 1 }; this.fxaa.needsUpdate = true; }
  size(w, h) {
    for (const t of [this.hdr, this.ldr, ...(this.bl || []), ...(this.bu || [])]) t?.dispose(); this.w = w; this.h = h; this.hdr = rt(w, h); this.ldr = rt(w, h, { type: THREE.UnsignedByteType }); this.bl = []; this.bu = []; let a = w, b = h;
    for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.bl.push(rt(a, b)); this.bu.push(rt(a, b)); }
  }
  composite(color, depth, camera, rev, water) { const u = this.cu; u.uColor.value = color; u.uDepth.value = depth; u.uInvProj.value.copy(camera.projectionMatrixInverse); u.uInvView.value.copy(camera.matrixWorld); u.uRev.value = rev ? 1 : 0; u.uNear.value = camera.near; u.uWater.value.set(...water); u.uRes.value.set(this.w, this.h); draw(this.r, this.comp, this.hdr); }
  finish(target) {
    const r = this.r, n = Math.min(this.levels, this.bl.length); let src = this.hdr.texture, sw = this.w, sh = this.h;
    for (let i = 0; i < n; i++) { const u = this.down.uniforms; u.uT.value = src; u.uPx.value.set(1 / sw, 1 / sh); u.uFirst.value = i === 0 ? 1 : 0; draw(r, this.down, this.bl[i]); src = this.bl[i].texture; sw = this.bl[i].width; sh = this.bl[i].height; }
    for (let i = n - 2; i >= 0; i--) { const u = this.up.uniforms, from = i === n - 2 ? this.bl[n - 1] : this.bu[i + 1]; u.uT.value = from.texture; u.uB.value = this.bl[i].texture; u.uPx.value.set(1 / from.width, 1 / from.height); draw(r, this.up, this.bu[i]); }
    this.tu.uT.value = this.hdr.texture; this.tu.uBloom.value = n > 1 ? this.bu[0].texture : this.hdr.texture; this.tu.uAspect.value = this.w / this.h; draw(r, this.tone, this.ldr);
    this.fu.uT.value = this.ldr.texture; this.fu.uPx.value.set(1 / this.w, 1 / this.h); draw(r, this.fxaa, target || null);
  }
}
