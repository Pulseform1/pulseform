// The world as a pure function: height(x, z) in metres (sea level 0), what the ground is made of, and where things grow.
// Handcrafted islands are listed in places.js; further out, islets are generated from the seed. Runs in workers, on the page and on the server.
import { hash2, rand2, rng, sat, smooth, lerp } from './rng.js';
import { makeNoise } from './noise.js';
import { ISLANDS, HOLES, WORLD_SEED } from './data/places.js';

const smax = (a, b, k) => { const h = sat(.5 + .5 * (a - b) / k); return b + (a - b) * h + k * h * (1 - h); };
const smin = (a, b, k) => -smax(-a, -b, k);
const TAU = Math.PI * 2;
export const REGIONS = [   // by distance from the start; later phases add more (see docs/ARCHITECTURE.md)
  { id: 'tropical', name: 'Tropical Coast', r: 5200 }, { id: 'open', name: 'Open Ocean', r: 1e9 }];
export const regionAt = (x, z) => { const d = Math.hypot(x, z); return REGIONS.find(r => d < r.r); };
const CELL = 1000, WILD_FROM = 2300, WILD_TO = 6200;

export function makeWorld(seed = WORLD_SEED) {
  const nA = makeNoise(seed), nB = makeNoise(seed + 101), nC = makeNoise(seed + 202);
  // each island's outline: radius as a sum of a few waves around the compass, sampled into a table
  const prep = I => {
    const r = rng(seed ^ (I.seed || 1) * 7919), waves = I.lobes || Array.from({ length: 5 }, (_, i) => [i + 2, r.range(-.13, .13) / Math.sqrt(i + 1), r() * TAU]);
    const n = 256, R = new Float32Array(n), C = new Float32Array(n), F = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU; let v = 1; for (const [k, amp, ph] of waves) v += amp * Math.cos(k * a + ph); R[i] = I.r * v;
      for (const [at, wide, deep] of I.bays || []) { const d = Math.abs(((a - at + Math.PI * 5) % TAU) - Math.PI) / wide; R[i] += -deep * Math.exp(-d * d) + deep * .3 * Math.exp(-Math.pow((d - 1.55) / .42, 2)); }
      let c = I.cliffAll || 0; for (const [from, to, amt] of I.cliffs || []) { let d = Math.abs(((a - (from + to) / 2 + Math.PI * 3) % TAU) - Math.PI); c = Math.max(c, amt * (1 - smooth((to - from) / 2 - .18, (to - from) / 2 + .18, d))); } for (const [from, to] of I.coves || []) { let d = Math.abs(((a - (from + to) / 2 + Math.PI * 3) % TAU) - Math.PI); c *= smooth((to - from) / 2 - .15, (to - from) / 2 + .2, d); } C[i] = c;
      F[i] = I.reef ? smooth(-.35, .12, nC.n2(Math.cos(a) * 1.7 + I.seed * 3.1, Math.sin(a) * 1.7 - I.seed)) : 0;      // where the reef ring is broken by passes
    }
    return { ...I, R, C, F, n, mean: R.reduce((p, q) => p + q, 0) / n, far: I.r * 1.35 + (I.reef ? I.reef.d + 120 : 170), beach: I.beach || 24 };
  };
  const fixed = ISLANDS.map(I => prep({ ...I, pads: (I.pads || []).map(P => ({ ...P })) })), wildCache = new Map();
  const wild = (cx, cz) => {                      // at most one islet per 1 km cell in the ring around the handcrafted islands
    const key = cx * 4096 + cz; let I = wildCache.get(key); if (I !== undefined) return I; I = null;
    const x = (cx + .5) * CELL, z = (cz + .5) * CELL, d = Math.hypot(x, z);
    if (d > WILD_FROM && d < WILD_TO && rand2(cx, cz, seed + 5) < .62) {
      const r = rng(hash2(cx, cz, seed + 6)), big = r() < .3, rad = big ? r.range(70, 140) : r.range(18, 60), rocky = r() < .3;
      I = prep({ id: `w${cx}_${cz}`, wild: true, x: x + r.range(-280, 280), z: z + r.range(-280, 280), r: rad, h: rocky ? r.range(8, 26) : big ? r.range(9, 38) : r.range(1.6, 4.5), seed: r.int(1, 1e6), beach: r.range(16, 26), cliffAll: rocky ? r.range(.6, 1) : 0,
        cliffs: r() < .5 ? [[r() * 3, r() * 3 + 3.5, .9]] : [], reef: r() < .7 ? { d: r.range(60, 130), w: r.range(20, 40) } : null, jungle: rocky ? .25 : big ? .8 : .35, palms: r.range(.4, 1) });
    }
    wildCache.set(key, I); return I;
  };
  const near = (x, z) => {
    const out = []; for (const I of fixed) if (Math.abs(x - I.x) < I.far && Math.abs(z - I.z) < I.far) out.push(I);
    const d = Math.hypot(x, z); if (d > WILD_FROM - 1500 && d < WILD_TO + 1500) { const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const I = wild(cx + i, cz + j); if (I && Math.abs(x - I.x) < I.far && Math.abs(z - I.z) < I.far) out.push(I); } }
    return out;
  };
  // cache of nearby islands per 128 m block, because terrain asks for thousands of neighbouring points
  let bk = null, bl = null; const nearC = (x, z) => { const k = Math.floor(x / 128) * 65536 + Math.floor(z / 128); if (k !== bk) { bk = k; const cx = (Math.floor(x / 128) + .5) * 128, cz = (Math.floor(z / 128) + .5) * 128; bl = []; for (const I of fixed) if (Math.hypot(cx - I.x, cz - I.z) < I.far + 91) bl.push(I); const d = Math.hypot(cx, cz); if (d > WILD_FROM - 1500 && d < WILD_TO + 1500) { const a = Math.floor(cx / CELL), b = Math.floor(cz / CELL); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const I = wild(a + i, b + j); if (I && Math.hypot(cx - I.x, cz - I.z) < I.far + 91) bl.push(I); } } } return bl; };

  const seafloor = (x, z) => {
    const d = Math.hypot(x, z) + 260 * nA.fbm(x * .0006, z * .0006, 3);
    let y = -12.5 - 7 * smooth(500, 1700, d) - 26 * smooth(1700, 3600, d) - 150 * smooth(3400, 6200, d) - 2900 * smooth(6200, 14000, d) - 1100 * smooth(14000, 30000, d);
    const rel = 1 + smooth(3000, 9000, d) * 14;
    y += (3.4 * nA.fbm(x * .0065, z * .0065, 4) + 1.1 * nB.n2(x * .03, z * .03)) * rel;
    y += .16 * Math.sin((x * .8 + z * .45) * .55 + 3 * nB.n2(x * .02, z * .02));                              // sand waves
    if (d < 4200) {                                                                                          // coral heads rising from the shelf
      const c = 58, gx = Math.floor(x / c), gz = Math.floor(z / c);
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = gx + i, b = gz + j; if (rand2(a, b, seed + 31) > .16 + .42 * nA.n2(a * .23, b * .23)) continue; const px = (a + .2 + .6 * rand2(a, b, seed + 32)) * c, pz = (b + .2 + .6 * rand2(a, b, seed + 33)) * c, r = 7 + 11 * rand2(a, b, seed + 34), q = Math.hypot(x - px, z - pz) / r; if (q < 1.25) y += (2.2 + 5.2 * rand2(a, b, seed + 35)) * (1 - smooth(.35, 1.25, q)) * (.8 + .4 * nB.n2(x * .16, z * .16)); }
    }
    return y;
  };
  const S = { shore: 0, cliff: 0, reef: 0, isl: null, inland: 0 };       // side results of the last island evaluation
  const islandH = (I, x, z) => {
    const dx = x - I.x, dz = z - I.z, dist = Math.hypot(dx, dz); if (dist > I.far) return -1e4;
    let a = Math.atan2(dz, dx) / TAU; if (a < 0) a += 1; a *= I.n; const i0 = Math.floor(a), f = a - i0, i1 = (i0 + 1) % I.n, ii = i0 % I.n;
    const edge = smooth(.1, .75, dist / I.mean), R = lerp(I.mean, I.R[ii] + (I.R[i1] - I.R[ii]) * f, edge), c = (I.C[ii] + (I.C[i1] - I.C[ii]) * f) * edge, w = nB.fbm(x * .013 + I.seed, z * .013, 2);
    const s = R + w * Math.min(13, I.r * .11) + nB.n2(x * .07, z * .07) * (.5 + 3 * c) - dist;                 // metres inside the shoreline
    S.shore = s; S.cliff = c; S.reef = 0; let h;
    if (s >= 0) {
      const b = I.beach, bh = s < b ? .092 * s * (1 - .28 * s / b) : .092 * b * .72 + .35 * smooth(b, b * 2, s);
      const t = sat((s - b * .75) / Math.max(12, R * .62)), dome = t * t * (3 - 2 * t);
      const hill = I.h * dome * (.74 + .34 * nA.fbm(x * .0105 + I.seed, z * .0105, 3, .42) + .1 * nB.ridge(x * .013, z * .013, 2, .4)) + smooth(b * .55, b * 1.3, s) * (.3 + .3 * nB.fbm(x * .045, z * .045, 2)) + dome * .5 * nB.fbm(x * .09, z * .09, 2);
      h = bh + Math.max(0, hill);
      if (c > 0) { const top = (I.cliffH || 7) * (.72 + .5 * nA.fbm(x * .02, z * .02, 2)); const ch = top * (1 - Math.exp(-s / 2.6)) + .12 * s * smooth(4, 30, s) + hill * .82 + .9 * nB.ridge(x * .06, z * .06, 3) * smooth(0, 4, s) * smooth(40, 8, s); h = lerp(h, ch, c); }
    } else {
      const o = -s; let l = o < 26 ? -.088 * o : -2.29 - (o - 26) * .017;
      if (I.reef) {
        const F = I.F[ii] + (I.F[i1] - I.F[ii]) * f, q = (o - I.reef.d) / I.reef.w, top = -1.15 + .55 * nB.fbm(x * .06, z * .06, 3);
        const rim = Math.exp(-q * q * 2.2) * F; S.reef = rim; l = lerp(l, top, sat(rim * 1.15)); if (q > 0) l -= smooth(.1, 2.4, q) * 13;
        l += (nB.fbm(x * .11, z * .11, 3) * .9) * smooth(20, 40, o) * (.35 + rim);
      } else l -= smooth(24, 95, o) * 10;
      const cl = -1.4 - .55 * o + 1.6 * nB.ridge(x * .06, z * .06, 3); l = lerp(l, Math.max(cl, -15), c * (I.reef ? smooth(70, 30, o) : 1)); h = l - 45 * smooth(I.far * .62, I.far, dist);
    }
    return h;
  };
  const height = (x, z, info) => {
    let y = seafloor(x, z), best = null, bs = -1e9, reef = 0, cliff = 0;
    for (const I of nearC(x, z)) { const h = islandH(I, x, z); if (h < -900) continue; const s = S.shore; if (s > bs) { bs = s; best = I; cliff = S.cliff; } reef = Math.max(reef, S.reef); y = smax(y, h, s > 0 ? .4 : 3); }
    for (const H of HOLES) { const d = Math.hypot(x - H.x, z - H.z) + 3 * nB.n2(x * .05, z * .05); if (d < H.r * 2.2) { y += 2.2 * Math.exp(-Math.pow((d - H.r * 1.15) / (H.r * .22), 2)); const t = 1 - smooth(H.r * .8, H.r * 1.02, d), ledge = 1.6 * Math.sin(d * 1.1 + nB.n2(x * .04, z * .04) * 4); y = lerp(y, H.depth + ledge + smooth(H.r * .3, H.r, d) * 9, t); } }
    if (best) for (const P of best.pads || []) { const d = Math.hypot(x - best.x - P.x, z - best.z - P.z); if (d < P.r * 1.9) y = lerp(y, P.h, 1 - smooth(P.r, P.r * 1.9, d)); }
    if (info) { info.island = best; info.shore = bs; info.reef = reef; info.cliff = cliff; }
    return y;
  };
  // building pads without a set height sit at the natural ground level under them
  for (const I of fixed) { const pads = I.pads || []; I.pads = []; for (const P of pads) if (P.h === undefined) P.h = Math.max(1.6, height(I.x + P.x, I.z + P.z)); I.pads = pads; }
  // surface make-up at a point: 0..1 weights (sand is what remains)
  const info = {};
  const ground = (x, z, y, slope, out = {}) => {
    height(x, z, info); const I = info.island, n = nA.fbm(x * .03, z * .03, 3), n2 = nB.n2(x * .11, z * .11);
    const rock = Math.max(smooth(1.38, 1.95, slope + n2 * .22), info.cliff * smooth(-7, -.5, y) * smooth(.28, .55, slope + n2 * .1)); let jungle = 0, reef = 0, grass = 0;
    if (y > 1.4 && I) { const k = I.jungle ?? .7; jungle = smooth(2.1, 3.6, y + n * 1.1) * smooth(-.55, .1, n * .8 + k - .35) * (1 - .92 * smooth(.62, 1, rock)); for (const P of I.pads || []) { const d = Math.hypot(x - I.x - P.x, z - I.z - P.z); jungle *= smooth(P.r * (P.clear || .9), P.r * 1.7, d + n2 * 1.5); } }
    if (y < -.5) { const heads = smooth(-.1, .5, nA.fbm(x * .035 + 9, z * .035, 3) + info.reef * 1.3 - .12) * smooth(-34, -14, y); reef = Math.max(smooth(.25, .6, info.reef + n2 * .15), heads * .85, smooth(.34, .7, slope) * smooth(-40, -10, y)) * smooth(-.4, -1.1, y) * (1 - rock * .5); grass = smooth(.02, .4, nB.fbm(x * .021 - 4, z * .021, 3) - reef) * smooth(-1.2, -2, y) * smooth(-15, -9, y); }
    out.rock = rock; out.jungle = jungle; out.reef = reef; out.grass = grass; out.island = I; out.shore = info.shore; out.ring = info.reef; out.cliff = info.cliff; return out;
  };
  const normal = (x, z, e = .5, o = [0, 1, 0]) => { const a = height(x - e, z) - height(x + e, z), b = height(x, z - e) - height(x, z + e), l = 1 / Math.hypot(a, 2 * e, b); o[0] = a * l; o[1] = 2 * e * l; o[2] = b * l; return o; };
  const slope = (x, z, e = .6) => Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e);
  // walk from (x, z) in a direction until the shoreline
  const shoreline = (x, z, a, max = 400) => { const s = height(x, z) > 0, dx = Math.cos(a), dz = Math.sin(a); for (let d = 0; d < max; d += .5) if ((height(x + dx * d, z + dz * d) > 0) !== s) return { x: x + dx * d, z: z + dz * d, d }; return null; };
  const islands = (x, z, r) => { const l = fixed.filter(I => Math.hypot(I.x - x, I.z - z) < r); const a = Math.ceil(r / CELL) + 1, cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); for (let j = -a; j <= a; j++) for (let i = -a; i <= a; i++) { const I = wild(cx + i, cz + j); if (I && Math.hypot(I.x - x, I.z - z) < r) l.push(I); } return l; };
  return { seed, height, ground, normal, slope, shoreline, near, islands, fixed, noise: nA, noiseB: nB };
}
