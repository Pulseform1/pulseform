// Where things grow and lie: a pure function of the sea bed, run in the workers. Each cell returns flat lists per kind:
//   { kind: Float32Array [x, y, z, scale, yaw, tiltX, tiltZ, variant] * n }
import { hash2, rand2, rng, sat, smooth, lerp } from '../../shared/rng.js'; import { PLACES } from '../../shared/data/places.js'; import RIMS from './rims.js';
export const STRIDE = 8;
export const CORALS = ['coral_brain', 'coral_star', 'coral_elkhorn', 'coral_table', 'coral_staghorn', 'coral_cauliflower', 'coral_finger', 'coral_rice', 'coral_velvet', 'coral_blue', 'coral_bird', 'coral_lettuce', 'coral_lobed', 'coral_daisy', 'coral_fused', 'coral_mushroom'];
const SIZE = { coral_brain: 1.7, coral_star: 1.6, coral_elkhorn: 1.9, coral_table: 2.1, coral_staghorn: 1.6, coral_cauliflower: 1.3, coral_mushroom: 1 };
const PLATE = { landrock_b: [2.4, 5.2, 1.35], landrock_c: [4.4, 2.8, 1.45], landrock_d: [4.9, 5.6, .8] }, EDGE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// a stretch of reef is ruled by a handful of kinds, and its neighbours by others
const rulers = (x, z, seed) => { const a = Math.floor(x / 52), b = Math.floor(z / 52), r = rng(hash2(a, b, seed + 41)); return [0, 1, 2, 3].map(() => CORALS[Math.floor(r() * CORALS.length)]); };
export function scatterCell(W, cx, cz, size, layer) {
  const out = {}, r = rng(hash2(cx, cz, { big: 11, reef: 13, bed: 15 }[layer] * 977 + W.seed)), x0 = cx * size, z0 = cz * size, g = {};
  const put = (k, x, y, z, s, yaw, tx = 0, tz = 0, v = 0) => (out[k] ||= []).push(x, y, z, s, yaw, tx, tz, v);
  // stand on the slope: the tilt is given along the world's axes and turned into the plant's own
  const lean = (k, x, y, z, s, yaw, tx, tz, v) => { const c = Math.cos(yaw), n = Math.sin(yaw); put(k, x, y, z, s, yaw, tx * c - tz * n, tx * n + tz * c, v); };
  const at = (x, z) => { const y = W.height(x, z), e = .7, a = (W.height(x + e, z) - W.height(x - e, z)) / (2 * e), b = (W.height(x, z + e) - W.height(x, z - e)) / (2 * e); W.ground(x, z, y, Math.hypot(a, b), g); return { x, y, z, a, b, s: Math.hypot(a, b), g }; };
  const moor = (x, z, d) => { for (const p of PLACES) if (Math.hypot(x - p.moor[0], z - p.moor[2]) < d) return true; return false; };
  // the height at which no part of a stone's lower edge hangs free, for a stone turned like this
  const seat = (k, x, z, s, yaw, tx, tz, every = 1) => { const q = RIMS[k].rim, cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(tx), sx = Math.sin(tx), cz = Math.cos(tz), sz = Math.sin(tz); let y = 1e9; for (let i = 0; i < q.length; i += every) { const p = q[i], a = p[0] * cz - p[1] * sz, b = p[0] * sz + p[1] * cz, c = b * sx + p[2] * cx; y = Math.min(y, W.height(x + (a * cy + c * sy) * s, z + (c * cy - a * sy) * s) - (b * cx - p[2] * sx) * s); } return y - .02 - .03 * s; };
  // a stone follows the slope a little, leans as it likes, and gets smaller until it fits its place
  const stone = (k, p, s, yaw, wild, v, every) => { const R = RIMS[k], c = Math.cos(yaw), n = Math.sin(yaw), u = -Math.atan(p.b) * .8, w = Math.atan(p.a) * .8, tx = u * c - w * n + R.tilt[0] + (r() - .5) * wild, tz = u * n + w * c + R.tilt[1] + (r() - .5) * wild; for (let i = 0; i < 3; i++, s *= .68) { const y = seat(k, p.x, p.z, s, yaw, tx, tz, every); if (p.y - y < R.top * s * .55) { put(k, p.x, y, p.z, s, yaw, tx, tz, v); return s; } } return 0; };
  // rock groups stand on a flat piece of ground: lay that on the slope and sink it until no edge hangs free
  const lay = (k, x, z, s, yaw) => { const [w, d, h] = PLATE[k], c = Math.cos(yaw), n = Math.sin(yaw), y0 = W.height(x, z), P = EDGE.map(([u, v]) => { const a = u * w * s, b = v * d * s; return W.height(x + a * c + b * n, z - a * n + b * c); }), gu = (P[0] - P[1]) / (2 * w * s), gv = (P[2] - P[3]) / (2 * d * s), tx = Math.atan2(-gv, 1) + RIMS[k].tilt[0], tz = Math.asin(gu / Math.hypot(gu, 1, gv)) + RIMS[k].tilt[1], y = seat(k, x, z, s, yaw, tx, tz); return y0 - y > h * s * .7 ? null : [y, tx, tz]; };
  const rocks = (k, x, z, s) => { const yaw = r() * 6.28; for (let i = 0; i < 3; i++, s *= .62) { const l = lay(k, x, z, s, yaw); if (l) { put(k, x, l[0], z, s, yaw, l[1], l[2]); return s; } } return 0; };
  const taken = [], free = (x, z, d) => { for (const t of taken) if (Math.hypot(t[0] - x, t[1] - z) < d + t[2]) return false; return true; };
  if (layer === 'big') {          // 32 m: kelp, boulders, rock faces
    for (let i = 0; i < 74; i++) {
      const x = x0 + r() * size, z = z0 + r() * size, q = r(), q2 = r(), q3 = r(), p = at(x, z), y = p.y, w = p.g.w, k = w.kelp || 0; if (moor(x, z, 11)) continue;
      if (k > .3 && y > -38 && y < -15 && p.s < 1.1) { const den = smooth(-.45, .25, W.noise.n2(x * .021 + 3, z * .021)) + .16; if (q < den * k && free(x, z, .75)) { const top = 3 + 5 * q3; put(q2 < .5 ? 'kelp_a' : 'kelp_b', x, y - .1, z, Math.max(.45, Math.min(1.5, (-y - top) / 20)), r() * 6.28, 0, 0, r()); taken.push([x, z, .7]); continue; } }
      if (p.g.rock > .5 && p.s > .9 && q < .42) { const wall = p.s > 1.6 ? 1.5 : 1, s = (.42 + r() * r() * 1.1) * wall; if (free(x, z, 1.5 * s)) { put(q2 < .34 ? 'crag_a' : q2 < .67 ? 'crag_b' : 'crag_c', x + p.a / p.s * .55 * s, y - .3 * s, z + p.b / p.s * .55 * s, s, Math.atan2(-p.a, -p.b) + (r() - .5) * .7, -.10 - r() * .2, (r() - .5) * .5, r()); taken.push([x, z, 1.5 * s]); } continue; }
      if (p.g.rock > .3 && p.s < 1.2 && q < .22 && free(x, z, 1.8)) { const s = rocks(q2 < .4 ? 'landrock_b' : q2 < .75 ? 'landrock_c' : 'landrock_d', x, z, .4 + r() * r() * .8); if (s) taken.push([x, z, 1.7 * s]); continue; }
      if (q > .955 - .05 * (p.g.rock + p.g.reef) - .03 * k && p.s < 1.3 && !(w.marigold > .5) && free(x, z, 1.2)) { const b = stone(q2 < .4 ? 'boulder_a' : q2 < .7 ? 'boulder_b' : 'boulder_c', p, .55 + r() * r() * 2.2, r() * 6.28, .25, r()); if (b) taken.push([x, z, .6 + .7 * b]); }
    }
  } else if (layer === 'reef') {  // 16 m: corals, sponges, fans, stars
    const ru = rulers(x0 + 8, z0 + 8, W.seed);
    for (let i = 0; i < 128; i++) {
      const x = x0 + r() * size, z = z0 + r() * size, q = r(), q2 = r(), p = at(x, z), y = p.y, w = p.g.reef, W_ = p.g.w; if (moor(x, z, 7)) continue; const shade = smooth(-30, -52, y);
      if (w > .25 && y > -66 && q < w * (.86 + .5 * smooth(.6, 1.2, p.s))) {
        if (q2 < .10 + .30 * shade + .34 * smooth(.6, 1.3, p.s)) { const b = r() * (p.s > .7 ? .62 : 1); const k = b < .32 ? 'sea_fan' : b < .55 ? 'sea_whip' : b < .85 ? 'sponge_tube' : 'sponge_barrel', a = p.s > .5 ? Math.atan2(-p.a, -p.b) + (r() - .5) * .8 : r() * 6.28; lean(k, x, y - .05, z, (.75 + r() * .8) * (k === 'sea_fan' ? 1.35 : 1), a, -Math.atan(p.b) * .5, Math.atan(p.a) * .5, r()); continue; }
        if (shade > .5 && r() < .55) continue; const k = r() < .88 ? ru[Math.floor(Math.pow(r(), 1.5) * 4)] : CORALS[Math.floor(r() * CORALS.length)], s = (.65 + r() * r() * 1.8) * (SIZE[k] || 1.35); const sink = /brain|star|lobed|daisy|fused/.test(k) ? .20 : .10; lean(k, x, y - sink * s, z, s, r() * 6.28, -Math.atan(p.b) * .8 + (r() - .5) * .2, Math.atan(p.a) * .8 + (r() - .5) * .2, r());
      } else if (W_.kelp > .4 && q < .30) lean(q2 < .35 ? 'sponge_tube' : q2 < .62 ? 'urchin' : q2 < .8 ? 'starfish' : 'sea_whip', x, y - .02, z, .7 + r() * .8, r() * 6.28, -Math.atan(p.b), Math.atan(p.a), r());
      else if (p.g.rock > .4 && y < -40 && y > -230 && q < .30 * smooth(-240, -60, y) + .05) put(q2 < .45 ? 'sea_fan' : q2 < .85 || p.s > .7 ? 'sea_whip' : 'sponge_barrel', x, y - .1, z, .9 + r() * 1.3, Math.atan2(-p.a, -p.b) + (r() - .5), .5, 0, r());
      else if (y < -130 && p.g.silt > .5 && q < .05) put('sea_pen', x, y - .03, z, .8 + r() * .9, r() * 6.28, 0, 0, r());
      else if (q > .982 && y > -60) lean(q2 < .6 ? 'starfish' : 'urchin', x, y + .02, z, .8 + r() * .5, r() * 6.28, -Math.atan(p.b), Math.atan(p.a), r());
      else if (q > .955 && p.g.rock + w > .1) stone('boulder_e', p, .6 + r() * 1.4, r() * 6.28, .4, r(), 2);
    }
  } else if (layer === 'bed') {   // 8 m: sea grass
    const p0 = at(x0 + 4, z0 + 4); if (p0.y < -30) return pack(out); const m = p0.g.w.meadow || 0, n = 70 + 120 * m;
    for (let i = 0; i < n; i++) { const x = x0 + r() * size, z = z0 + r() * size, p = at(x, z); if (p.y < -28 || moor(x, z, 5)) continue; if (r() < p.g.grass * .95) lean('seagrass', x, p.y - .03, z, (.65 + r() * .85) * (1 + .5 * m), r() * 6.28, -p.b * .5, p.a * .5, r()); }
  }
  return pack(out);
}
function pack(o) { const q = {}; for (const k in o) q[k] = new Float32Array(o[k]); return q; }
