// The water every shader looks through. One block of numbers (F) is filled once per frame and shared by all materials,
// so the haze, the light from above and the lamps are the same for a grain of sand and for the boat.
import * as THREE from 'three';
export const LAMPS = 4, NF = 28;
export const F = new Float32Array(NF * 4);
export const SEA = { F: { value: F }, tCaus: { value: null }, tWave: { value: null }, tShadow: { value: null } };
export const put = (i, a, b, c, d) => { const o = i * 4; F[o] = a; F[o + 1] = b; F[o + 2] = c; if (d !== undefined) F[o + 3] = d; };
export const putW = (i, w) => { F[i * 4 + 3] = w; };
put(0, .001, -20, 0, 0);
// 0 camera, time | 1 loss along the view, camera inside the boat | 2 loss from above, strength of the moving light | 3 glow of the water, night
// 4 way to the light, exposure | 5 light at the surface, shadow strength | 6 soft light from above, sparkle at night | 7 soft light from below, glow towards the sun
// 8-10 world to shadow map | 11 shadow texel, middle x, middle z, radius | 12-23 lamps: place + 1/range, way + kind, colour + zone | 24 current x, z, strength, how far the fine grain of the ground reaches
// 25 shaft pattern: two axes across the light | 26 second axis, shaft strength | 27 light level at the camera (three colours), camera height
export const WATER = /* glsl */`
uniform vec4 F[${NF}]; uniform sampler2D tCaus;
#define uCam F[0].xyz
#define uTime F[0].w
#define uK F[1].xyz
#define uDry F[1].w
#define uKd F[2].xyz
#define uBG F[3].xyz
#define uNight F[3].w
#define uSun F[4].xyz
vec3 waterGlow(vec3 ray){ float m = max(dot(ray, uSun), 0.); m *= m; m *= m; vec3 g = uBG / (uK - uKd * ray.y * .96); return g * (1. + F[7].w * m); }
#ifdef SHAFTS
float shafts(vec3 ray){ if (F[26].w < .002) return 0.; vec2 q = vec2(dot(ray, F[25].xyz), dot(ray, F[26].xyz)); float l = length(q); q /= max(l, 1e-3); vec2 o = vec2(F[25].w, F[25].w * .37); float a = textureLod(tCaus, q * .13 + o + uTime * .0011, 4.2).r, b = textureLod(tCaus, vec2(-q.y, q.x) * .34 - o * 1.7 + uTime * .0019, 3.).r; float up = smoothstep(-.45, .80, dot(ray, uSun)); return clamp(a * b * 11. - .56, -.35, 1.15) * up * smoothstep(.0, .30, l) * F[26].w; }
#endif
// T: what the water between a point and the eye lets through. g: the water's own light on the way
void waterParts(vec3 p, out vec3 T, out vec3 g){ vec3 d = p - uCam; float L = length(d); vec3 ray = d / max(L, 1e-4); T = exp(-uK * L); g = waterGlow(ray) * max(1. - T * exp(uKd * d.y), 0.);
#ifdef SHAFTS
  g *= 1. + shafts(ray) * (1. - T.y);
#endif
}
vec3 waterFog(vec3 c, vec3 p){ vec3 T, g; waterParts(p, T, g); return c * T + g; }`;
// sharp at the bright end, soft in the shadows; the same curve in both pipelines
export const TONE = /* glsl */`
vec3 tone(vec3 c){ c *= F[4].w; float l = dot(c, vec3(.25, .6, .15)); c = mix(c, vec3(l), smoothstep(1.2, 6., l) * .75); c = c * (c * 2.35 + .06) / (c * (c * 2.2 + .72) + .16); return sqrt(clamp(c, 0., 1.)); }`;
export const OUT = `layout(location = 0) out vec4 o0; ${TONE}
#ifdef HDR
void put(vec3 c, float a){ o0 = vec4(c, a); }
void putSee(vec3 c, float a){ o0 = vec4(c, a); }
#else
void put(vec3 c, float a){ c = tone(c) + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) * .0055; o0 = vec4(c, dot(c, vec3(.3, .59, .11))); }
void putSee(vec3 c, float a){ o0 = vec4(tone(c), a); }
#endif
// put: solid things (in the light presets the alpha carries the brightness for the edge smoothing). putSee: things one can see through`;
