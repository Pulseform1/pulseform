// The sea bed as a pure function: height(x, z) in metres (the surface is 0), what it is made of, and which place it belongs to.
// Runs in the workers, on the page, on the server and in the tests, and always gives the same answer.
import { rand2, sat, smooth, lerp } from './rng.js'; import { makeNoise } from './noise.js'; import { PLACES, PLACE, WORLD_SEED, LIMIT } from './data/places.js';
const smin = (a, b, k) => { const h = sat(.5 + .5 * (b - a) / k); return b + (a - b) * h - k * h * (1 - h); }, smax = (a, b, k) => -smin(-a, -b, k);
export const MIX = [[.22, .62], [.372, .628]];
export function makeWorld(seed = WORLD_SEED) {
  const A = makeNoise(seed), B = makeNoise(seed + 101), P = PLACE, inf = { w: {}, reef: 0, rock: 0, edge: 0, hole: 0 };
  // how much a place shapes the ground at a point: 1 inside, fading out over its rim
  const part = (p, x, z, q) => { const dx = x - p.x, dz = z - p.z, R = p.r * 1.35; if (dx > R || dx < -R || dz > R || dz < -R) return 0; return 1 - smooth(p.r * .70, p.r * 1.22, Math.hypot(dx, dz) + q * p.r * .16); };
  // metres past the edge of the shelf (negative: still on it)
  const edge = (x, z) => x - (724 + 58 * Math.sin(z * .0041 + .7) + 46 * A.fbm(z * .0052, 3.3, 2) + 7 * A.n2(x * .021, z * .021));
  const height = (x, z, o) => {
    const q = A.n2(x * .0125 + 40, z * .0125), big = A.fbm(x * .0042, z * .0042, 3), mid = B.fbm(x * .018, z * .018, 3), fine = B.n2(x * .071, z * .071), e = edge(x, z); let reef = 0, rock = 0, hole = 0, y = -27 + 5.5 * big + 1.7 * mid + .22 * fine - 6 * smooth(-150, -520, z) * smooth(300, 0, x) + 7 * smooth(-160, -420, x) * smooth(-60, 120, z);
    const w = o ? o.w : null; if (w) for (const k in w) w[k] = 0;
    // lone reefs between the places
    if (e < 60) { const c = 46, gx = Math.floor(x / c), gz = Math.floor(z / c); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = gx + i, b = gz + j; if (rand2(a, b, seed + 31) > .30 + .3 * A.n2(a * .23, b * .23)) continue; const px = (a + .2 + .6 * rand2(a, b, seed + 32)) * c, pz = (b + .2 + .6 * rand2(a, b, seed + 33)) * c, r = 6 + 10 * rand2(a, b, seed + 34), d = Math.hypot(x - px, z - pz) / r + .16 * fine; if (d < 1.2) { const k = 1 - smooth(.35, 1.2, d); y += (2 + 4.5 * rand2(a, b, seed + 35)) * k * (.8 + .3 * fine); reef = Math.max(reef, k); } } }
    let k = part(P.garden, x, z, q); if (k > 0) { const u = x * .82 + z * .57, v = -x * .57 + z * .82, n = 1 - Math.abs(A.n2(u * .0235 + .3 * B.n2(v * .012, 7), v * .0085)), g = smooth(.44, .86, n) * (.55 + .45 * smooth(-.6, .3, B.n2(x * .021, z * .021 + 9))), t = -24.6 + 8.6 * g + g * 1.5 * B.n2(x * .11, z * .11) + .5 * mid; y = lerp(y, t, k); reef = lerp(reef, sat(g * 1.35), k); if (w) w.garden = k; }
    k = part(P.meadow, x, z, q); if (k > 0) { const b = smooth(.38, .75, B.n2(x * .023, z * .023)); y = lerp(y, -13.8 + 1.5 * A.fbm(x * .013, z * .013, 2) + .14 * fine - 1.3 * b, k); reef *= 1 - k * .9; if (w) w.meadow = k; }
    k = part(P.kelp, x, z, q); if (k > 0) { const r = A.ridge(x * .0115, z * .0115, 3), s = B.ridge(x * .046, z * .046, 2); y = lerp(y, -35 + 15 * r * r + 2.6 * s * r + .5 * fine, k); rock = Math.max(rock, k * smooth(.18, .5, r)); reef *= 1 - k; if (w) w.kelp = k; }
    k = part(P.marigold, x, z, q * .4); if (k > 0) { y = lerp(y, -38 + .7 * A.fbm(x * .02, z * .02, 2) + .1 * fine, k); reef *= 1 - k; rock *= 1 - k; if (w) w.marigold = k; }
    k = part(P.arches, x, z, q); if (k > 0) { const m = A.fbm(x * .0118 + 7, z * .0118, 3), t = smooth(.02, .30, m), top = -25.5 + 3.5 * B.n2(x * .016, z * .016); y = lerp(y, lerp(-44 + 1.5 * mid, top, t) + 1.6 * B.ridge(x * .05, z * .05, 2) * t, k); rock = Math.max(rock, k * t * (1 - t) * 4); reef = lerp(reef, t * .95, k); if (w) w.arches = k; }
    { const p = P.well, dx = x - p.x, dz = z - p.z; if (Math.abs(dx) < 110 && Math.abs(dz) < 110) { const d = Math.hypot(dx, dz) + 2.4 * A.n2(x * .045, z * .045) + .9 * fine, R = 36; k = part(p, x, z, q); y = lerp(y, -24.6 + .8 * mid + 1.8 * Math.exp(-Math.pow((d - R * 1.12) / 6, 2)), k); reef = Math.max(reef, smooth(R * 1.75, R * 1.1, d) * .95); const a = 1 - smooth(R * .88, R * 1.0, d), b = 1 - smooth(R * .54, R * .68, d); hole = a; if (a > 0) { y = lerp(y, -57 - 5 * smooth(R * .88, R * .66, d) + .9 * Math.sin(d * 1.3), a); y = lerp(y, -112 + 1.2 * mid + 2.5 * smooth(R * .2, R * .54, d), b); rock = Math.max(rock, a); reef *= 1 - a; } if (w) w.well = Math.max(k * .8, a); } }
    if (e > -230) {
      y = lerp(y, -45 + 3.5 * mid + 3 * big, smooth(-230, -30, e)); const but = B.ridge(x * .019, z * .019, 3), g = e + 20 * but - 11 + 9 * A.n2(z * .021, 5.5), a = smooth(0, 58, g), b = smooth(236, 300, g + 14 * but), sh = -146 - 14 * smooth(58, 230, g) + 3 * mid + 2.2 * but;
      y = lerp(y, sh, a); y = lerp(y, -266 - 12 * smooth(300, 640, g) + 4 * big + .8 * mid, b); reef = Math.max(reef * (1 - a), smooth(-46, -14, e) * (1 - a) * .8); rock = Math.max(rock, a * (1 - smooth(58, 74, g)), smooth(236, 246, g) * (1 - smooth(290, 306, g)));
      { const p = P.station, d = Math.hypot(x - p.x, z - p.z) + 3 * fine, t = 1 - smooth(25, 40, d); if (t > 0) { y = lerp(y, -84 + .35 * mid, t); rock *= 1 - t * .8; reef *= 1 - t; } if (w) w.station = 1 - smooth(34, 70, d); }
      { const p = P.chimneys, d = Math.hypot(x - p.x, z - p.z); if (w) w.chimneys = 1 - smooth(p.r * .8, p.r * 1.3, d); if (d < p.r) y += 2.4 * B.ridge(x * .06, z * .06, 2) * (1 - d / p.r); }
      if (w) { w.quiet = smooth(-215, -250, y); w.drop = smooth(-120, 0, e) * (1 - w.quiet) * (1 - (w.chimneys || 0)) * (1 - (w.station || 0)); }
    }
    for (const p of PLACES) { const m = p.moor, d = Math.hypot(x - m[0], z - m[2]); if (d < 24) { const f = smin(y, m[1] - 4.6, 2.4); y = lerp(f, y, smooth(9, 24, d)); if (d < 15) reef *= smooth(9, 15, d); } }     // room under the boat
    if (o) { o.reef = reef; o.rock = rock; o.edge = e; o.hole = hole; o.y = y; } return y;
  };
  const inff = { w: {}, reef: 0, rock: 0 };
  // The ground's picture needs its borders between the grid's corners, so for reef and rock it also gets values that run on past 0 and 1 (mx, my).
  // The shader turns them back into weights with smoothstep over MIX
  const back = (o, m) => m[0] + (m[1] - m[0]) * (.5 - Math.sin(Math.asin(1 - 2 * o) / 3));
  // 0..1 weights: reef (coral grows here), rock, grass (sea grass), silt (soft and dark). What is left is sand
  const ground = (x, z, y, slope, out = {}) => {
    height(x, z, inff); const w = inff.w, n = A.fbm(x * .034, z * .034, 2), n2 = B.n2(x * .13, z * .13), deep = smooth(-62, -40, y);
    const steep = slope + n2 * .2, bare = inff.rock * .9 * smooth(-.5, .3, n + .3), corals = inff.reef + n2 * .12, rock = sat(Math.max(smooth(.80, 1.35, steep), bare)), grown = smooth(.22, .62, corals), reef = sat(grown * deep * (1 - rock * .25) + (w.kelp || 0) * .12), full = sat(grown * deep + (w.kelp || 0) * .12);
    out.mx = sat(Math.abs(full - grown) < .002 ? corals : back(full, MIX[0])); out.my = sat(Math.max(steep / 2.15, back(bare, MIX[1]) - .3 * (1 - smooth(0, .15, bare))));
    out.rock = rock; out.reef = reef; out.grass = sat(((w.meadow || 0) * smooth(-.42, .05, n + .10) + smooth(-24, -18, y) * smooth(.22, .5, n) * .7 * (1 - (w.garden || 0))) * (1 - reef) * (1 - rock)); out.silt = sat((w.marigold || 0) * .85 + smooth(-105, -150, y) + (w.station || 0) * .5) * (1 - rock * .8); out.w = w; out.edge = inff.edge; out.hole = inff.hole; return out;
  };
  const normal = (x, z, e = .5, o = [0, 1, 0]) => { const a = height(x - e, z) - height(x + e, z), b = height(x, z - e) - height(x, z + e), l = 1 / Math.hypot(a, 2 * e, b); o[0] = a * l; o[1] = 2 * e * l; o[2] = b * l; return o; };
  const slope = (x, z, e = .6) => Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e);
  // the place someone is in, or null in open water between places
  const placeAt = (x, z, y = -20) => { let b = null, k = 1; for (const p of PLACES) { const d = Math.hypot(x - p.x, z - p.z) / p.r; if (d < k && (p.id !== 'quiet' || y < -200) && (p.id !== 'chimneys' || y < -110)) { k = d; b = p; } } return b; };
  // the kind of water: weights for render/light.js
  const waters = (x, z, y) => { height(x, z, inff); const w = inff.w, o = {}; let s = 0; for (const k in w) if (w[k] > .01) { let v = w[k]; if (k === 'chimneys') v *= smooth(-95, -125, y); else if (k === 'quiet') v *= smooth(-190, -235, y); else if (k === 'station') v *= smooth(-50, -72, y); if (v > .01) { o[k] = v; s += v; } } if (s < 1) o.garden = (o.garden || 0) + 1 - s; return o; };
  // 0 inside the sea we know, growing past the oval where the current turns you back
  const outside = (x, z) => Math.max(0, Math.hypot((x - LIMIT.x) / LIMIT.rx, (z - LIMIT.z) / LIMIT.rz) - 1);
  return { seed, height, ground, normal, slope, edge, placeAt, waters, outside, noise: A, noiseB: B };
}
