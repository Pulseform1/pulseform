// One lean material for everything under water. It takes a model's textures and lights them with what reaches that depth:
// moving light from above, soft light from all sides, up to four lamps, one shadow map. The same code runs on a school Chromebook
// and on a big desktop; the preset only switches parts of it on (see Q).
import * as THREE from 'three';
import { SEA, WATER, OUT } from './sea.js';
export const Q = { lamps: 2, taps: 1, nmap: false, gloss: false, shafts: false, hdr: false, vfog: false };
const ALL = new Set();
const qdef = m => { const D = m.defines, k = m.userData.k; D.LN = Q.lamps; D.TAPS = Q.taps; for (const [n, on] of [['NMAP', k.n && (Q.nmap || k.o.near)], ['GLOSS', Q.gloss && k.o.gloss !== 0], ['SHAFTS', Q.shafts], ['HDR', Q.hdr], ['VFOG', Q.vfog && !k.o.sharp]]) if (on) D[n] = 1; else delete D[n]; };
export const FILL = { value: 0 };
export function setQ(o) { Object.assign(Q, o); for (const r of ALL) { const m = r.deref(); if (!m) { ALL.delete(r); continue; } qdef(m); m.needsUpdate = true; } }

const VERT = /* glsl */`
${WATER}
uniform vec4 uUv; varying highp vec3 vW; varying vec3 vN; varying highp vec2 vU; varying vec3 vE;
#ifdef TINT
varying vec3 vC;
#endif
#ifdef VFOG
varying vec3 vT, vG;
#endif
#ifdef LMAP
attribute vec2 uv1; varying vec2 vL;
#endif
#ifdef PAINT
attribute vec4 paint; varying vec4 vP;
#endif
#include <skinning_pars_vertex>
// plants lean with the current and swing back; w = how far this part may move, in metres
vec3 flow(vec3 b, float w, float ph){ float t = uTime; float a = sin(t * .72 + b.x * .19 + b.z * .13 + ph * .6), c = sin(t * 1.63 + b.z * .31 + ph * 2.1); vec2 d = F[24].xy; float k = w * F[24].z; return vec3(d.x * (.35 + a * .75) + d.y * c * .3, -.18 * abs(a) * w, d.y * (.35 + a * .75) - d.x * c * .3) * k; }
//HEAD
void main(){
  vec3 p = position, n = normal;
  #ifdef USE_SKINNING
    mat4 sk = bindMatrixInverse * (getBoneMatrix(skinIndex.x) * skinWeight.x + getBoneMatrix(skinIndex.y) * skinWeight.y + getBoneMatrix(skinIndex.z) * skinWeight.z + getBoneMatrix(skinIndex.w) * skinWeight.w) * bindMatrix;
    p = (sk * vec4(p, 1.)).xyz; n = mat3(sk) * n;
  #endif
  mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
    M = modelMatrix * instanceMatrix;
  #endif
  //BODY
  vec4 w = M * vec4(p, 1.);
  //WORLD
  gl_Position = projectionMatrix * viewMatrix * w; vW = w.xyz;
  #ifndef DEPTH
    vN = normalize(mat3(M) * n); vU = uv * uUv.xy + uUv.zw; vE = exp(F[2].xyz * min(w.y, 0.));
    #ifdef TINT
      vC = vec3(1.);
      #ifdef USE_INSTANCING_COLOR
        vC = instanceColor;
      #endif
    #endif
    #ifdef LMAP
      vL = uv1;
    #endif
    #ifdef PAINT
      vP = paint;
    #endif
    #ifdef VFOG
      waterParts(vW, vT, vG);
    #endif
    //LAST
  #else
    vU = uv * uUv.xy + uUv.zw;
  #endif
}`;

export const LIGHT = /* glsl */`
#ifdef TAPS
uniform highp sampler2DShadow tShadow;
float shaded(vec3 p, vec3 n){ if (F[5].w < .01) return 1.; vec2 c = p.xz - F[11].yz; float r = dot(c, c) * F[11].w; if (r > 1.) return 1.; vec4 q = vec4(p + n * .10, 1.); vec3 s = vec3(dot(F[8], q), dot(F[9], q), dot(F[10], q)); float k;
  #if TAPS > 1
    vec2 t = vec2(F[11].x, -F[11].x) * 1.1; k = (texture(tShadow, vec3(s.xy + t.xx, s.z)) + texture(tShadow, vec3(s.xy + t.xy, s.z)) + texture(tShadow, vec3(s.xy + t.yx, s.z)) + texture(tShadow, vec3(s.xy + t.yy, s.z))) * .25;
  #else
    k = texture(tShadow, s);
  #endif
  return mix(1., k, F[5].w * (1. - r * r)); }
#else
float shaded(vec3 p, vec3 n){ return 1.; }
#endif
// light bent by the waves above gathers into a moving net
float net(vec3 p){ vec2 q = p.xz - uSun.xz * (p.y / max(uSun.y, .4)); float a = texture(tCaus, q * .083 + uTime * vec2(.0130, .0071)).r, b = texture(tCaus, vec2(q.y, -q.x) * .064 - uTime * vec2(.0083, .0117)).r; return min(a, b) * 3.1 - .70; }
vec3 lampLight(vec3 p, vec3 n, float zone, vec3 v, float gl){ vec3 s = vec3(0.); for (int i = 0; i < LN; i++) { vec4 a = F[12 + i * 3]; if (a.w <= 0.) continue; vec4 c = F[14 + i * 3]; vec3 l = a.xyz - p; float d2 = dot(l, l), at = 1. - d2 * a.w * a.w; if (at > 0. && abs(c.w - zone) < .5) { vec4 b = F[13 + i * 3]; float d = sqrt(d2); l /= max(d, 1e-3); at *= at * min(1.6, .55 + d * .45) / (2.2 + d2 * .06);
    if (b.w > 0.) { float h = clamp((dot(-l, b.xyz) - 1. + b.w) / b.w, 0., 1.); h *= h; at *= h * (.22 + 1.5 * h * h * h); } float nl = dot(n, l) * .85 + .15; vec3 k = c.rgb / (1. + uK * d * 1.6) * at * max(nl, 0.);
    #ifdef GLOSS
      vec3 hv = normalize(l - v); k += k * pow(max(dot(n, hv), 0.), 34.) * gl * 6.;
    #endif
    s += k; } } return s / (1. + max(s.r, max(s.g, s.b)) * .16); }   /* soft at the bright end, so that a pale fish in the lamp keeps its scales */
vec3 bump(vec3 N, vec3 p, vec2 u, vec3 m){ vec3 a = dFdx(p), b = dFdy(p); vec2 s = dFdx(u), t = dFdy(u); vec3 x = cross(b, N), y = cross(N, a), T = x * s.x + y * t.x, B = x * s.y + y * t.y; float k = max(dot(T, T), dot(B, B)); k = k > 0. ? inversesqrt(k) : 0.; return normalize(T * (m.x * k) + B * (m.y * k) + N * m.z); }`;

const FRAG = /* glsl */`
${WATER}
varying highp vec3 vW; varying vec3 vN; varying highp vec2 vU; varying vec3 vE; uniform vec4 uCol, uM, uGlow; uniform float uFill; /* uM: inside the boat, gloss, bump, light through */
#ifdef TINT
varying vec3 vC;
#endif
#ifdef VFOG
varying vec3 vT, vG;
#endif
#ifdef LMAP
varying vec2 vL; uniform sampler2D lmap;
#endif
#ifdef PAINT
varying vec4 vP;
#endif
#ifdef MAP
uniform sampler2D map;
#endif
#ifdef NMAP
uniform sampler2D nmap;
#endif
#ifdef EMAP
uniform sampler2D emap;
#endif
${LIGHT}
${OUT}
//HEAD
void main(){
  vec4 tx = vec4(1.);
  #ifdef MAP
    tx = texture(map, vU);
  #endif
  //FIRST
  #ifdef ATEST
    if (tx.a * uCol.a < ATEST) discard;
  #endif
  vec3 alb = tx.rgb * uCol.rgb, N = normalize(vN), G = N, see = normalize(vW - uCam); float ao = 1., gl = uM.y, alpha = 1.;
  #ifdef TWO
    if (!gl_FrontFacing) { N = -N; G = N; }
  #endif
  #ifdef NMAP
    { vec3 m = texture(nmap, vU).xyz * 2. - 1.; m.xy *= uM.z; N = bump(N, vW, vU, m); }
  #endif
  vec3 glow = uGlow.rgb;
  #ifdef EMAP
    glow *= texture(emap, vU).rgb;
  #endif
  //BODY
  vec3 c;
  #ifdef LMAP
    vec3 lm = texture(lmap, vL).rgb; lm *= lm * 3. * uM.w;
    #ifdef NMAP
      vec3 l0 = normalize(F[12].xyz - vW + vec3(0., .4, 0.)); lm *= clamp((dot(N, l0) + .35) / (dot(G, l0) + .35 + 1e-3), .4, 1.7);
    #endif
    #ifndef INSIDE
      lm += lampLight(vW, N, 0., see, gl) + mix(F[7].xyz, F[6].xyz, N.y * .5 + .5) * vE * .35;
    #endif
    c = alb * lm;
    #ifdef GLOSS
      c += lm * lampLight(vW, N, 1., see, gl) * gl * .10;
    #endif
  #elif defined VLIT
    c = alb * vP.rgb * uM.w;
    #ifndef INSIDE
      c += alb * mix(F[7].xyz, F[6].xyz, N.y * .5 + .5) * vE * .35;
    #endif
  #else
  if (uM.x > .5) c = alb * (mix(vec3(.085, .076, .066), vec3(.21, .18, .14), N.y * .5 + .5) * ao + lampLight(vW, N, 1., see, gl));
  else {
    float dn = max(dot(N, uSun), 0.), k = dn;
    #ifdef THIN
      k = mix(k, .62 + .38 * abs(dn), uM.w);
    #endif
    vec3 key = F[5].xyz * vE * (shaded(vW, G) * max(1. + net(vW) * F[2].w * min(vE.g * 1.6, 1.), 0.)); vec3 soft = mix(F[7].xyz, F[6].xyz, N.y * .5 + .5) * vE * ao; c = alb * (key * k + soft);
    #ifdef GLOSS
      vec3 h = normalize(uSun - see); c += key * pow(max(dot(N, h), 0.), 40.) * gl * .8;
    #endif
    c += alb * lampLight(vW, N, 0., see, gl);
  }
  #endif
  c += glow * uGlow.w;
  #ifdef FILL
    c += alb * uFill;
  #endif
  //END
  #ifdef VFOG
    if (uDry * uM.x < .5) c = c * vT + vG;
  #else
    if (uDry * uM.x < .5) c = waterFog(c, vW);
  #endif
  #ifdef SEETHROUGH
    putSee(c, alpha);
  #else
    put(c, alpha);
  #endif
}`;
const fill = (s, o, keys) => { for (const k of keys) s = s.replace('//' + k, () => o?.[k] || ''); return s; };
const DUMMY = new THREE.Vector4(1, 1, 0, 0);

// src: a material from a model, or { map, color, ... }. o: vert/frag pieces { HEAD, BODY, ... }, and
// inside (0/1), gloss, bump, thin (light shines through), fill (a shared { value }: a little light of its own, for what is close to the eye), test (alpha test), two (both sides), tint, lmap, near (always with its normal map), glow (colour), level
export function sea(src = {}, o = {}) {
  const map = src.map || null, nm = o.bump === 0 ? null : src.normalMap || null, em = src.emissiveMap || null, D = {}, c = src.color || new THREE.Color(1, 1, 1);
  if (map) D.MAP = 1; if (em) D.EMAP = 1; if (o.test) D.ATEST = o.test.toFixed(2); if (o.two) D.TWO = 1; if (o.tint) D.TINT = 1; if (o.thin) D.THIN = 1; if (o.lmap) D.LMAP = 1; if (o.inside) D.INSIDE = 1; if (o.fill) D.FILL = 1; if (o.mat?.transparent) D.SEETHROUGH = 1; if (o.paint || o.vlit) D.PAINT = 1; if (o.vlit) D.VLIT = 1; Object.assign(D, o.def || {});
  const e = o.glow ? new THREE.Color(o.glow) : src.emissive || new THREE.Color(0, 0, 0), u = { ...SEA, uUv: { value: map ? new THREE.Vector4(map.repeat.x, map.repeat.y, map.offset.x, map.offset.y) : DUMMY }, uCol: { value: new THREE.Vector4(c.r, c.g, c.b, src.opacity ?? 1) }, uM: { value: new THREE.Vector4(o.inside ? 1 : 0, o.gloss ?? .25, o.bump ?? 1, o.thin ?? (o.lmap || o.vlit ? 1 : 0)) }, uGlow: { value: new THREE.Vector4(e.r, e.g, e.b, o.level ?? src.emissiveIntensity ?? 1) }, map: { value: map }, nmap: { value: nm }, emap: { value: em }, lmap: { value: o.lmap || null }, uFill: o.fill || { value: 0 }, ...(o.uni || {}) };
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, defines: D, side: o.two ? THREE.DoubleSide : THREE.FrontSide, vertexShader: fill(VERT, o.vert, ['HEAD', 'BODY', 'WORLD', 'LAST']), fragmentShader: fill(FRAG, o.frag, ['HEAD', 'FIRST', 'BODY', 'END']), toneMapped: false, fog: false, lights: false, ...(o.mat || {}) });
  m.name = src.name || o.name || ''; m.userData.k = { n: !!nm, o }; qdef(m); ALL.add(new WeakRef(m)); return m;
}
// what a thing looks like to the shadow map: same movement, no colour
export function depthMat(m) {
  if (m.userData.dep) return m.userData.dep; const D = { DEPTH: 1 }; for (const k of ['ATEST', 'PAINT']) if (m.defines[k]) D[k] = m.defines[k]; if (m.defines.ATEST) D.MAP = 1;
  const d = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: m.uniforms, defines: D, side: m.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.BackSide, colorWrite: false, vertexShader: m.vertexShader, fragmentShader: `varying highp vec2 vU; uniform sampler2D map; layout(location = 0) out vec4 o0; void main(){\n#ifdef ATEST\n if (texture(map, vU).a < ATEST) discard;\n#endif\n o0 = vec4(1.); }` });
  Object.defineProperty(m.userData, 'dep', { value: d, enumerable: false }); return d;
}
