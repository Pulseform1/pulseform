// Gives any three.js standard material the world's lighting: cloud shadows, light fading and caustics under water, wet ground at the
// waterline, wind on plants and light glowing through leaves.
import * as THREE from 'three';
import { U } from './uniforms.js';
import { HASH } from './gpu.js';

export const WATER_LIGHT = /* glsl */`
uniform sampler2D uCloudShadow, uCaustics; uniform vec2 uCloudCenter; uniform vec3 uWaterK, uKeyDir; uniform float uTime, uCausticK, uNight;
float cloudShade(vec2 xz){ vec2 u = (xz - uCloudCenter) / 9000. + .5; return texture(uCloudShadow, clamp(u, .01, .99)).r; }
vec3 waterDim(float depth, float cosS){ return exp(-uWaterK * vec3(.55, .8, .85) * depth * (.45 + .55 / max(cosS, .25))); }   // (eyes adapt to blue light: reds fade a little slower than physics says)
float caustic(vec3 p, float depth){ vec3 L = refract(-normalize(vec3(uKeyDir.x, max(uKeyDir.y, .25), uKeyDir.z)), vec3(0., 1., 0.), .75); vec2 q = p.xz - L.xz / L.y * depth; float lod = log2(1. + depth * .22) * 1.35; float a = textureLod(uCaustics, q / 12.7, lod).r, b = textureLod(uCaustics, vec2(q.y, -q.x) / 17.3 + .37, lod).r; return mix(1., min(a, b) * 1.9 + .1, uCausticK * smoothstep(0., .5, depth) * exp(-depth * .045)); }`;

export const WIND = /* glsl */`
uniform vec4 uWind; /* dir xz, speed, gust */ 
vec3 windBend(vec3 wp, float weight, float phase, float stiff){ float s = uWind.z; float t = uTime; float g = sin(dot(wp.xz, uWind.xy) * .06 - t * (.7 + s * .05)) * .5 + .5; float sway = sin(t * (1.1 + stiff) + phase * 6.28 + wp.x * .13) * .5 + sin(t * 2.7 + phase * 11. + wp.z * .21) * .22; float k = weight * weight * (.016 * s * (.35 + g * .9) + sway * (.018 + .0085 * s)) ; return vec3(uWind.x * k, -abs(k) * .35 * weight, uWind.y * k) ; }`;

// the ground darkens where a sole touches it
const FEET = /* glsl */`if (uFeet[0].w + uFeet[2].w > 0. && distance(vWp, uFeet[0].xyz) < 1.6) { float fo = 0.; for (int i = 0; i < 4; i += 2) { vec3 fa = uFeet[i].xyz, fb = uFeet[i + 1].xyz - fa, fd = vWp - fa; fd -= fb * clamp(dot(fd, fb) / max(dot(fb, fb), 1e-4), 0., 1.); fo = max(fo, uFeet[i].w * (.72 * exp(-dot(fd, fd) * 330.) + .28 * exp(-dot(fd, fd) * 45.))); } abAmb *= 1. - fo * .85; abSun *= 1. - fo * .62; }`;
export function patch(mat, o = {}) {
  if (mat.userData.patched) return mat; Object.defineProperty(mat.userData, 'patched', { value: true, enumerable: false });   // hidden, so a clone starts unpatched
  const key = JSON.stringify({ ...o, uniforms: Object.keys(o.uniforms || {}) }, (k, v) => typeof v === 'function' ? v.toString().length : v);
  mat.onBeforeCompile = s => {
    for (const k of ['uCloudShadow', 'uCaustics', 'uCloudCenter', 'uWaterK', 'uKeyDir', 'uTime', 'uCausticK', 'uNight', 'uWind', 'uRain', 'uWet', 'uSwash', 'uCamPos', 'uRoom', 'uRoomK', 'uFeet']) s.uniforms[k] = U[k];
    Object.assign(s.uniforms, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp; uniform float uTime; ${o.wind ? WIND + (o.windAttr === false ? '' : ' attribute vec4 sway; varying vec4 vSway;') : ''}\n${o.vertHead || ''}`)
      .replace('#include <project_vertex>', `
        vec4 mvPosition = vec4(transformed, 1.); mat4 abM = modelMatrix;
        #ifdef USE_INSTANCING
          abM = modelMatrix * instanceMatrix;
        #endif
        vec4 abW = abM * mvPosition;
        ${o.wind ? `{ float sc = length(abM[1].xyz); ${o.windAttr === false ? 'float w_ = clamp(transformed.y / ' + (o.windHeight || 1).toFixed(2) + ', 0., 1.), ph_ = fract(abM[3].x * .37 + abM[3].z * .71);' : 'vSway = sway; float w_ = sway.r, ph_ = sway.g + fract(abM[3].x * .37 + abM[3].z * .71);'} abW.xyz += windBend(abM[3].xyz, w_, ph_, ${(o.stiff || .4).toFixed(2)}) * sc * ${(o.windScale || 10).toFixed(2)}; }` : ''}
        ${o.vertWorld || ''}
        vWp = abW.xyz; mvPosition = viewMatrix * abW; gl_Position = projectionMatrix * mvPosition;`)
      .replace('#include <worldpos_vertex>', `#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0\n vec4 worldPosition = abW;\n#endif`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp; uniform float uRain, uWet, uSwash; uniform vec3 uCamPos; uniform mat4 uRoom; uniform vec4 uRoomK; uniform vec4 uFeet[4]; ${o.wind && o.windAttr !== false ? 'varying vec4 vSway;' : ''}\n${WATER_LIGHT}\n${o.noHash ? '' : HASH}\nvec3 abSun = vec3(1.), abAmb = vec3(1.); float abWet = 0.;\n${o.fragHead || ''}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        { float dep = -vWp.y; abSun = vec3(cloudShade(vWp.xz)); if (dep > 0.) { vec3 k = waterDim(dep, uKeyDir.y); abSun *= k * caustic(vWp, dep); abAmb = exp(-uWaterK * vec3(.6, .9, .95) * dep); }
          { vec3 rq = (uRoom * vec4(vWp, 1.)).xyz; float rm = max(abs(rq.x), max(abs(rq.y), abs(rq.z))); if (rm < 1.12) {   // inside a room little sky light arrives; the outer faces of its walls are left alone
            #ifndef FLAT_SHADED
              vec3 rn = normalize(mat3(uRoom) * (vec4(vNormal * (gl_FrontFacing ? 1. : -1.), 0.) * viewMatrix).xyz);
            #else
              vec3 rn = -rq;
            #endif
            float rk = max(smoothstep(1., .72, rm), smoothstep(1.12, 1.06, rm) * step(.2, dot(rn, -rq / rm))); rk *= mix(1., smoothstep(1., -.3, rq.z), uRoomK.y); abAmb *= mix(vec3(1.), uRoomK.x * vec3(uRoomK.z, 1., uRoomK.w) * mix(vec3(1.), vec3(1.75, 1.04, .60), max(rn.y, 0.)), rk); } } ${o.wet === false ? '' : FEET} ${o.wet === false ? '' : 'abWet = max(smoothstep(.32 + uSwash, .02, vWp.y), uRain * .75);'} }`);
    if (o.fragColor) f = f.replace('#include <alphatest_fragment>', `${o.fragColor}\n#include <alphatest_fragment>`);
    f = f.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.fragRough || ''}\n${o.wet === false ? '' : 'diffuseColor.rgb *= mix(1., .58, abWet); roughnessFactor = mix(roughnessFactor, min(roughnessFactor, vWp.y < 0. ? .75 : .32), abWet);'}`);
    if (o.fragNormal) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.fragNormal}`);
    // light: let the sun fade by cloud and depth, sky light by depth
    f = f.replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replaceAll('getSunLightInfo( sunLight, directLight );', `getSunLightInfo( sunLight, directLight ); directLight.color *= abSun; ${o.translucent ? `float abBack = pow(saturate(dot(geometryViewDir, -normalize(directLight.direction + geometryNormal * .35))), 3.) * .9 + saturate(dot(-geometryNormal, directLight.direction)) * .55; reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3(1.25, 1.15, .45) * abBack * ${(+o.translucent).toFixed(2)} * ${o.transMask || '1.'} * .3183;` : ''}`))
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= abAmb; reflectedLight.indirectSpecular *= abAmb * ${o.specOcc || '1.'}; ${o.fragLight || ''}`);
    if (o.fragEnd) f = f.replace('#include <opaque_fragment>', `${o.fragEnd}\n#include <opaque_fragment>`);
    s.fragmentShader = f; Object.defineProperty(mat.userData, 'shader', { value: s, enumerable: false, configurable: true });
  };
  mat.customProgramCacheKey = () => 'ab' + key; return mat;
}
// depth material that follows the same wind, so shadows move with the leaves
export function depthFor(mat, o = {}) {
  const d = new THREE.MeshDepthMaterial({ alphaTest: mat.alphaTest || 0, map: mat.alphaTest ? mat.map : null, side: mat.side });
  d.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.uniforms.uWind = U.uWind;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime; ${o.wind ? WIND + (o.windAttr === false ? '' : ' attribute vec4 sway;') : ''}`).replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.); mat4 abM = modelMatrix;
      #ifdef USE_INSTANCING
        abM = modelMatrix * instanceMatrix;
      #endif
      vec4 abW = abM * mvPosition; ${o.wind ? `{ float sc = length(abM[1].xyz); ${o.windAttr === false ? 'float w_ = clamp(transformed.y / ' + (o.windHeight || 1).toFixed(2) + ', 0., 1.), ph_ = fract(abM[3].x * .37 + abM[3].z * .71);' : 'float w_ = sway.r, ph_ = sway.g + fract(abM[3].x * .37 + abM[3].z * .71);'} abW.xyz += windBend(abM[3].xyz, w_, ph_, ${(o.stiff || .4).toFixed(2)}) * sc * ${(o.windScale || 10).toFixed(2)}; }` : ''} mvPosition = viewMatrix * abW; gl_Position = projectionMatrix * mvPosition;`); };
  d.customProgramCacheKey = () => 'abd' + JSON.stringify(o); return d;
}
