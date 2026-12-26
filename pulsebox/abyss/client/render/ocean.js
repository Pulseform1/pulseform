// The sea surface: a grid of nested rings around the camera, displaced by the FFT maps and shaded per pixel.
import * as THREE from 'three';
import { U } from './uniforms.js';
import { HASH } from './gpu.js';
import { SKY_GLSL } from './atmosphere.js';
import { CLOUD_GLSL } from './clouds.js';
import { CASCADES } from '../../shared/spectrum.js';
const [C0, C1, C2] = CASCADES;

export const SEA_GLSL = /* glsl */`
uniform sampler2D uHeight, uFarH; uniform vec4 uHeightWin, uFarWin; uniform sampler2D uDisp0, uDisp1, uDisp2;
const float L0 = ${C0.L.toFixed(2)}, L1 = ${C1.L.toFixed(2)}, L2 = ${C2.L.toFixed(2)};
vec4 seaBed(vec2 p){ vec4 f = texture(uFarH, (p - uFarWin.xy) / uFarWin.z + .5); if (uHeightWin.w < .5) return f; vec2 u = (p - uHeightWin.xy) / uHeightWin.z + .5, e = min(u, 1. - u); float k = smoothstep(.005, .05, min(e.x, e.y)); return k <= 0. ? f : mix(f, texture(uHeight, u), k); }
vec3 seaAtt(float depth){ return vec3(mix(.05, 1., smoothstep(0., 15., depth)), mix(.1, 1., smoothstep(0., 4.5, depth)), mix(.4, 1., smoothstep(0., 1.3, depth))) * smoothstep(-.4, .15, depth); }`;

// breaking wavelets that roll up the beach. sd = metres offshore. returns height, slope along sd, foam, wash (water level at the edge)
const SHORE = /* glsl */`
vec4 shoreWave(vec2 p, float sd, float t){ float n = vnoise(p * .021 + 3.), n2 = vnoise(p * .06 + t * .06); float T = 6.8, lam = 15.; float ph = sd / lam + t / T + n * 1.35; float k = fract(ph), id = floor(ph); float strong = .45 + .75 * hash12(vec2(id, 7.)) ; strong *= .55 + .7 * n2;
  float env = smoothstep(33., 13., sd) * smoothstep(-.5, 6., sd); float c = k - .5; float crest = c < 0. ? exp(-c*c*160.) : exp(-c*c*26.); float h = .3 * strong * env * crest; float dh = .3 * strong * env * crest * (c < 0. ? -320. * c : -52. * c) / lam;
  float front = smoothstep(-.05, .0, c) * (exp(-max(c, 0.) * 17.) * .95 + .34 * smoothstep(.40, .04, c)) * smoothstep(17., 8., sd) * smoothstep(-2., 1.5, sd) * strong * (.45 + .75 * vnoise(p * .31 + id * 3.7));
  float wash = .17 * sin(6.2832 * (t / T + n * 1.35) - 1.1) * smoothstep(9., 0., abs(sd)); return vec4(h, dh, front, wash); }`;

const VERT = /* glsl */`
precision highp sampler2D; uniform float uBase, uHalf, uTime; uniform vec2 uCam; uniform sampler2D uRipple; uniform vec4 uRippleWin, uHull, uHullD; uniform float uTexN; ${SEA_GLSL}${HASH}${SHORE}
out vec3 vW; out vec2 vG; out vec4 vBed; out vec3 vAtt; out vec4 vShore; out float vCrest;
void main(){
  float s = uBase * exp2(position.y); vec2 g = position.xz, center = floor(uCam / (2. * s)) * 2. * s, w = center + g * s;
  float d = max(abs(w.x - uCam.x), abs(w.y - uCam.y)) / (uHalf * s), m = smoothstep(.70, .90, d); w -= m * fract(g * .5) * 2. * s;
  vec4 bed = seaBed(w); vec3 a = seaAtt(-bed.r); float q = s * (1. + m);
  vec3 D = a.x * textureLod(uDisp0, w / L0, max(0., log2(q * uTexN / L0))).xyz + a.y * textureLod(uDisp1, w / L1, max(0., log2(q * uTexN / L1))).xyz; if (position.y < 5.) D += a.z * textureLod(uDisp2, w / L2, max(0., log2(q * uTexN / L2))).xyz;
  vec4 sh = shoreWave(w, bed.g, uTime); D.y += sh.x + sh.w; vCrest = D.y;
  vec2 ru = (w - uRippleWin.xy) / uRippleWin.z + .5; if (min(ru.x, ru.y) > 0. && max(ru.x, ru.y) < 1. && position.y < 4.) { vec2 e = min(ru, 1. - ru); D.y += textureLod(uRipple, ru, 0.).r * smoothstep(0., .08, min(e.x, e.y)); }
  // small waves pile up against a hull, they do not stand inside it
  if (uHull.w > .5) { vec2 r = w + D.xz - uHull.xz; float al = dot(r, uHullD.xy), ac = r.x * uHullD.y - r.y * uHullD.x, k = smoothstep(1.7, 1., length(vec2(al / 2.5, ac / 1.08))); D.y = mix(D.y, min(D.y, uHull.y + .13 + al * uHullD.z + ac * uHullD.w), k); }
  vG = w; vBed = bed; vAtt = a; vShore = sh; vW = vec3(w.x + D.x, D.y, w.y + D.z); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`;

const FRAG = /* glsl */`
precision highp sampler2D; precision highp sampler3D; layout(location=0) out vec4 o0; in vec3 vW; in vec2 vG; in vec4 vBed; in vec3 vAtt; in vec4 vShore; in float vCrest;
uniform sampler2D uSlope0, uSlope1, uSlope2, uColor, uDepth, uRipple, uFoamTex, uCloudShadow; uniform vec4 uRippleWin, uWind; uniform vec2 uRes, uCloudCenter; uniform mat4 uInvProj, uInvView; uniform float uRev, uTime, uTexN, uRain, uStorm, uNight, uFarZ;
uniform vec3 uCamPos, uWaterK, uScatter, uSunT, uMoonT, uAmbient, uKeyDir, uKeyColor, uTorchPos, uTorchDir; uniform float uTorch; uniform mat4 projectionMatrix;
${SEA_GLSL}${SKY_GLSL}${CLOUD_GLSL}${HASH}
vec3 vpos(vec2 uv, float d){ vec4 p = uInvProj * vec4(uv * 2. - 1., uRev > .5 ? d : d * 2. - 1., 1.); return p.xyz / p.w; }
vec3 wpos(vec2 uv, float d){ return (uInvView * vec4(vpos(uv, d), 1.)).xyz; }
bool isSky(float d){ return uRev > .5 ? d <= 0. : d >= 1.; }
float cloudShade(vec2 xz){ vec2 u = (xz - uCloudCenter) / 9000. + .5; return texture(uCloudShadow, clamp(u, .01, .99)).r; }
vec3 skyWithClouds(vec3 d, float spread){ vec3 s = skySoft(d); vec4 c = cloudSoft(d, spread); return s * c.a + c.rgb; }
float ggx(float nh, float a2){ float d = nh * nh * (a2 - 1.) + 1.; return a2 / (3.14159265 * d * d + 1e-7); }
vec2 rainRings(vec2 p, float t){ vec2 s = vec2(0.); for (int i = 0; i < 3; i++) { vec2 q = p * (1.6 + float(i) * .9) + float(i) * 11.3, c = floor(q), f = fract(q) - .5; float h = hash12(c + float(i) * 31.), tt = t * (1.1 + h * .5) + h * 7.; vec2 o = (hash22(c + floor(tt)) - .5) * .5; float k = fract(tt); vec2 r = f - o; float l = length(r), w = l - k * .42; s += r / max(l, .01) * sin(w * 62.) * exp(-w * w * 700.) * (1. - k) * 1.1; } return s; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; vec3 toCam = uCamPos - vW; float dist = length(toCam); vec3 V = toCam / dist; bool below = !gl_FrontFacing;
  float f1 = length(dFdx(vG)), f2 = length(dFdy(vG)), fw = max(f1, f2), bias = clamp(log2(fw / max(min(f1, f2), 1e-5) / 5.), 0., 3.);   // at a flat angle a pixel covers a long strip of water: more than the texture filter can see, so step down a level
  vec4 a = texture(uSlope0, vG / L0, bias) * vAtt.x, b = texture(uSlope1, vG / L1, bias) * vAtt.y, c = texture(uSlope2, vG / L2, bias) * vAtt.z; vec4 d = a + b + c; vec2 sl = d.xy / max(1. + d.zw, .35);
  // detail that hides the smallest tile up close
  sl += (texture(uSlope2, vG.yx * vec2(1., -1.) / (L2 * .37) + uTime * .011).xy * vec2(1., -1.)).yx * .16 * vAtt.z * smoothstep(60., 5., dist);
  if (vShore.x > .0005) { float e = .8; vec2 gs = vec2(seaBed(vG + vec2(e, 0.)).g - seaBed(vG - vec2(e, 0.)).g, seaBed(vG + vec2(0., e)).g - seaBed(vG - vec2(0., e)).g) / (2. * e); sl += gs * vShore.y; }
  float rfoam = 0.; vec2 ru = (vG - uRippleWin.xy) / uRippleWin.z + .5; vec2 re = min(ru, 1. - ru); float rk = smoothstep(0., .08, min(re.x, re.y)); if (rk > 0.) { float t = 1. / 256.; float hx = texture(uRipple, ru + vec2(t, 0.)).r - texture(uRipple, ru - vec2(t, 0.)).r, hz = texture(uRipple, ru + vec2(0., t)).r - texture(uRipple, ru - vec2(0., t)).r; sl += vec2(hx, hz) / (2. * uRippleWin.z * t) * rk; rfoam = texture(uRipple, ru).b * rk; }
  if (uRain > .02 && dist < 45.) sl += rainRings(vG, uTime) * uRain * smoothstep(45., 8., dist) * .5;
  float lost = smoothstep(.015, 5., fw); lost = sqrt(lost); float mss = .003 + .00512 * uWind.z; float al2 = .0014 + mss * lost * 1.6; 
  vec3 N = normalize(vec3(-sl.x, 1., -sl.y)); vec3 L = uKeyDir; float shade = cloudShade(vW.xz);
  vec3 Ed = uKeyColor * max(L.y, 0.) * shade + uAmbient * uSunE * 3.1416; // light arriving on the water
  float od = -vBed.r; vec3 scat = mix(uScatter, vec3(.0105, .0290, .0290), clamp(max(uStorm * .8, uRain * .5), 0., .8)) * mix(vec3(1.), vec3(1.9, 1.35, 1.05), smoothstep(16., 2., od)) * mix(1., .8, uStorm);
  float sceneD = texture(uDepth, uv).r; float wz = -(viewMatrix * vec4(vW, 1.)).z;
  vec3 col;
  if (!below) {
    float nv = dot(N, V); if (nv < .02) { N = normalize(N + V * (.02 - nv)); nv = .02; }
    // look into the water
    float away = 1. / max(wz, 1.); vec2 off = (viewMatrix * vec4(N.x, 0., N.z, 0.)).xy * vec2(1., 1.) * .27 * min(1., away * 3.2); 
    float t0 = max(0., -vpos(uv, sceneD).z - wz); off *= smoothstep(0., 1.2, t0); vec2 uv2 = clamp(uv + off, .001, .999); float d2 = texture(uDepth, uv2).r; vec3 P = vpos(uv2, d2), Pw = (uInvView * vec4(P, 1.)).xyz; if (-P.z < wz || (Pw.y > vW.y + .06 && !isSky(d2))) { uv2 = uv; d2 = sceneD; P = vpos(uv, sceneD); Pw = (uInvView * vec4(P, 1.)).xyz; }   // (never bend the view onto something in front of the water or standing above it)
    float path = isSky(d2) ? 1e4 : distance(Pw, vW); vec3 tr = exp(-uWaterK * path); vec3 under = texture(uColor, uv2).rgb;
    float down = isSky(d2) ? 60. : max(0., vW.y - Pw.y); vec3 vol = scat * Ed * (1. - exp(-(uWaterK * (path + down * .7) + .02 * path))) ;
    vec3 refr = under * tr + vol;
    // light shining through the backs of waves
    float back = pow(clamp(dot(-V, normalize(vec3(L.x, .12, L.z))) , 0., 1.), 3.); float crest = clamp(vCrest * .55 + .25, 0., 1.6) * vAtt.x; refr += vec3(.018, .16, .135) * uKeyColor * shade * (back * crest * (.35 + 1.1 * (1. - N.y)) * .55) * smoothstep(.0, .25, L.y + .1);
    float al = sqrt(al2); float nf = sqrt(nv * nv + al2 * 1.3 + .010); float F = .02 + .98 * pow(1. - min(nf, 1.), 5. * exp(-2.69 * al)) / (1. + 22.7 * pow(al, 1.5));   // facets turned away are hidden by the waves in front, so grazing reflection levels off
    vec3 R = reflect(-V, N); float hid = smoothstep(.03, -.22, R.y); R.y = abs(R.y) + al * .35; R = normalize(R); float spr = al * .5 + lost * .16; vec3 sky = mix(skyWithClouds(R, spr), vol + scat * Ed * .5, hid * .85);   // rays that dive meet other waves, not the sky
    #ifdef SSR
    { vec3 vP = (viewMatrix * vec4(vW, 1.)).xyz, vR = normalize((viewMatrix * vec4(reflect(-V, normalize(mix(vec3(0., 1., 0.), N, .55))), 0.)).xyz); float st = max(.25, wz * .05), tt = st * (.4 + ign(gl_FragCoord.xy)); vec3 hit = vec3(-1.); 
      for (int i = 0; i < SSR; i++) { vec3 q = vP + vR * tt; if (q.z > -.1) break; vec4 cp = projectionMatrix * vec4(q, 1.); vec2 suv = cp.xy / cp.w * .5 + .5; if (suv.x < 0. || suv.x > 1. || suv.y < 0. || suv.y > 1.) break; float sd = texture(uDepth, suv).r; if (!isSky(sd)) { float dz = -q.z + vpos(suv, sd).z; if (dz > 0. && dz < st * 2.2 + .4) { hit = vec3(suv, 1.); break; } } tt += st; st *= 1.32; }
      if (hit.z > 0.) { vec2 e = smoothstep(0., .08, min(hit.xy, 1. - hit.xy)); vec3 hw = wpos(hit.xy, texture(uDepth, hit.xy).r); float k = e.x * e.y * step(-.2, hw.y) * smoothstep(170., 50., dist); sky = mix(sky, texture(uColor, hit.xy).rgb, k * .92); } }
    #endif
    vec3 H = normalize(V + L); float nh = max(dot(N, H), 0.), nl = max(dot(N, L), 0.); float spec = ggx(nh, al2 * al2 + 2e-6 + al2 * .02) ; float a4 = max(al2, .0012); spec = ggx(nh, a4); float vis = .25 / max(nl * nv, .05) * min(1., nl * 8.); vec3 sunS = uKeyColor * shade * spec * vis * nl * (.02 + .98 * pow(1. - max(dot(H, V), 0.), 5.));
    col = mix(refr, sky, F) + min(sunS, uKeyColor * 45.);
    if (uTorch > 0.) { vec3 tl = uTorchPos - vW; float td = length(tl); tl /= td; float cx = dot(-tl, uTorchDir) - 1., cone = smoothstep(-.21, -.10, cx) * (.56 * exp(cx * 260.) + .30 * exp(cx * 42.) + .14); vec3 h2 = normalize(tl + V); col += vec3(1., .93, .8) * uTorch * cone / (1. + td * td * .06) * (.02 + ggx(max(dot(N, h2), 0.), .004) * .015); }
    // foam
    float fa = texture(uDisp0, vG / L0).a * vAtt.x, fb = texture(uDisp1, vG / L1).a * vAtt.y, fc = texture(uDisp2, vG / L2).a * vAtt.z; float cap = clamp(fa * .9 + fb * .75 + fc * .16 * smoothstep(5., 13., uWind.z), 0., 1.5) * smoothstep(5., 10.5, uWind.z);
    vec2 gx = dFdx(vG), gy = dFdy(vG);   /* the ripples only nudge the pattern: without the true scale it would be read from its blurriest copy */
    vec4 ft = textureGrad(uFoamTex, vG * .19 + sl * .05, gx * .19, gy * .19), fl = textureGrad(uFoamTex, vG * .047 - uTime * .004 + sl * .12, gx * .047, gy * .047); float lace = mix(ft.r, fl.r, .45), fine = textureGrad(uFoamTex, vG * .71 + sl * .1, gx * .71, gy * .71).g;
    float edge = smoothstep(.20, .0, t0) * smoothstep(-.05, .25, od + .2) * (.45 + .55 * vnoise(vG * 1.7 + uTime * .35)); float swash = smoothstep(4.5, .2, vBed.g) * (.34 + .34 * sin(uTime * .924 + vnoise(vG * .021 + 3.) * 8.48)); float residual = smoothstep(15., 1., vBed.g) * smoothstep(-3., .5, vBed.g) * .30 * (.35 + .9 * vnoise(vG * .12 + uTime * .05));
    float foam = max(max(cap, rfoam * 1.15), max(vShore.z * 1.15, max(residual, max(edge * .60, swash * .62)))); foam = clamp(foam, 0., 1.4); float th = 1.02 - foam * .90; float cover = smoothstep(th, th + .22, lace * .92 + fine * .1) * smoothstep(0., .12, foam) * (.55 + .45 * smoothstep(.3, 1., foam)); float big = texture(uFoamTex, vG * .013 + uTime * .002).r, web = smoothstep(.34, .84, lace * .8 + fine * .3 + (big - .6) * .35); cover *= mix(1., mix(mix(.16, 1., web), 1., .45 * smoothstep(1.05, 1.4, foam)), smoothstep(3.5, .8, fw));   /* strings of bubbles round holes, solid only where a wave is breaking right now */ cover = mix(cover, foam * foam * .5, smoothstep(.3, 5., fw)); 
    vec3 amF = uAmbient * uSunE * 3.1416; amF = mix(amF, vec3(dot(amF, vec3(.25, .6, .15))), .62); vec3 fCol = vec3(.96, .96, .94) * (uKeyColor * shade * max(dot(normalize(mix(N, vec3(0., 1., 0.), .6)), L), 0.) + amF) * .3183; col = mix(col, fCol * (.60 + .34 * web + .16 * fine), clamp(cover, 0., .93));   // bubbles scatter sky light evenly, so foam is whiter than the sky that lights it
  } else {
    N = -N; float nv = max(dot(N, V), .001); vec3 T = refract(-V, N, 1.333); float dn = max(0., -uCamPos.y); vec3 amb = scat * Ed * exp(-uWaterK * dn * .9) * 1.25; vec3 deep = amb * mix(.35, 1.15, clamp(V.y * -1. + .6, 0., 1.));
    vec3 tir = deep + texture(uColor, clamp(uv + N.xz * .08, .002, .998)).rgb * 0.;
    if (dot(T, T) < .01) col = tir; else { float F = .02 + .98 * pow(1. - clamp(dot(T, -N), 0., 1.), 5.); vec3 s = skyWithClouds(normalize(vec3(T.x, abs(T.y), T.z)), .012); s += uKeyColor * smoothstep(.9994 - .012 * al2 * 40., 1., dot(T, L)) * 30. * shade; vec2 uv2 = clamp(uv + (viewMatrix * vec4(N, 0.)).xy * .09, .002, .998); float d2 = texture(uDepth, uv2).r; if (!isSky(d2) && -vpos(uv2, d2).z > wz) s = texture(uColor, uv2).rgb; col = mix(s, tir, F); }
    float f = clamp(rfoam + vShore.z + texture(uDisp1, vG / L1).a * .6 * smoothstep(6., 11., uWind.z), 0., 1.); col = mix(col, amb * 2.4, f * .6 * texture(uFoamTex, vG * .19).r);
  }
  o0 = vec4(col, 1.); }`;

export class Ocean {
  constructor(quality) { this.group = new THREE.Group(); this.build(quality); }
  build({ grid = 128, base = .25, levels = 11, ssr = 0, texN = 256 }) {
    if (this.mesh) { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.group.remove(this.mesh); }
    const H = grid / 2, pos = [], idx = [], hole = H / 2 - 2; let n = 0;
    for (let l = 0; l < levels; l++) { const id = new Map(); const v = (x, z) => { const k = x * 4096 + z; let i = id.get(k); if (i === undefined) { i = n++; id.set(k, i); pos.push(x, l, z); } return i; };
      for (let z = -H; z < H; z++) for (let x = -H; x < H; x++) { if (l && x >= -hole && x < hole && z >= -hole && z < hole) continue; const a = v(x, z), b = v(x + 1, z), c = v(x, z + 1), d = v(x + 1, z + 1); if ((x + z) & 1) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
    const u = this.uniforms = { uBase: { value: base }, uHalf: { value: H }, uCam: { value: new THREE.Vector2() }, uTexN: { value: texN }, uColor: { value: null }, uDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uInvProj: { value: new THREE.Matrix4() }, uInvView: { value: new THREE.Matrix4() }, uRev: { value: 0 }, uFarZ: { value: 1 } };
    for (const k of ['uTime', 'uCamPos', 'uHull', 'uHullD', 'uHeight', 'uHeightWin', 'uFarH', 'uFarWin', 'uDisp0', 'uDisp1', 'uDisp2', 'uSlope0', 'uSlope1', 'uSlope2', 'uRipple', 'uRippleWin', 'uSkyRay', 'uSkyMie', 'uSunDir', 'uMoonDir', 'uSunE', 'uSunT', 'uMoonT', 'uAmbient', 'uNight', 'uKeyDir', 'uKeyColor', 'uCloudA', 'uCloudB', 'uCloudMix', 'uCloudShadow', 'uCloudCenter', 'uWaterK', 'uScatter', 'uWind', 'uRain', 'uStorm', 'uFoamTex', 'uTorchPos', 'uTorchDir', 'uTorch']) u[k] = U[k];
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: THREE.DoubleSide, toneMapped: false, defines: ssr ? { SSR: ssr } : {} });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.group.add(this.mesh); this.tris = idx.length / 3;
  }
  update(camera, color, depth, w, h, rev) { const u = this.uniforms; u.uCam.value.set(camera.position.x, camera.position.z); u.uColor.value = color; u.uDepth.value = depth; u.uRes.value.set(w, h); u.uInvProj.value.copy(camera.projectionMatrixInverse); u.uInvView.value.copy(camera.matrixWorld); u.uRev.value = rev ? 1 : 0; }
}
