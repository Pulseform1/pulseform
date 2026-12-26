// How each model bends. Written next to the models (assets/meta/<id>.json, "move"); this file is put together by tools/assets/moves.mjs.
//   p: the point, sway: painted weights, t: the animal's own clock, k: how hard it is working
export default {
  eagle_ray: "float f = sway.r; p.y += sin(t * 2.3 - f * 1.4) * f * .24 * k; p.x *= 1. - .05 * f * (1. + sin(t * 2.3));",
  jelly: "float c = pow(.5 + .5 * sin(t * 1.8), 2.); p.xz *= 1. - sway.r * c * .24; p.y += sway.r * c * .035; p.x += sin(t * 1.1 + p.y * 14.) * sway.g * .03; p.z += cos(t * .9 + p.y * 11.) * sway.g * .03;",
  manta: "float r = sway.r, a = t * 1.9, H = .55 + .55 * k, w = r * r * (1.6 - .6 * r); p.y += H * (sin(a - r * 1.35) * w - .09 * sin(a)); p.y += (p.z - .3) * cos(a - r * 1.2) * w * .16 * H; p.x *= 1. - .055 * w * H * H * (1. + .5 * sin(a - 1.)); p.y += sin(a - 1.6 - sway.g * 1.8) * sway.g * .16 * H; p.x += sin(t * .8 - sway.g * 2.2) * sway.g * .16 + sin(t * .9 + p.z) * sway.b * .02 * sign(p.x); p.y += sin(t * 1.1) * sway.b * .025;",
  reef_shark: "float s = .5 - p.z / 1.90, f = t * 4.20 - s * 5.6, a = 1.90 * mix(.55, 1.25, k), A = a * (.016 - .078 * s + .150 * s * s), m = (5.6 * cos(f) * A - sin(f) * a * (.300 * s - .078)) / 1.90, q = inversesqrt(1. + m * m); p.z -= p.x * m * q; p.x = sin(f) * A + p.x * q; p.y += sin(t * 2.10 + 1.) * sway.g * 0.030;",
  turtle: "float f = sway.r, g = sway.g > .75 ? 1. : .35; p.y += sin(t * 1.7 - f * 1.1) * f * .24 * g * k; p.z += (cos(t * 1.7) * .5 - .2) * f * .20 * g * k;",
};
