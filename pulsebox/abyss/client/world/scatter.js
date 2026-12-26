// Where things grow: a pure function of the world, run in the workers. Each cell returns flat lists per kind:
//   { kind: Float32Array [x, y, z, scale, yaw, tiltX, tiltZ, variant] * n }
import { hash2, rng, sat, smooth, lerp } from '../../shared/rng.js';
export const STRIDE = 8;
const PLATE = { landrock_b: [2.4, 5.2, 1.35], landrock_c: [4.4, 2.8, 1.45], landrock_d: [4.9, 5.6, .8] }, EDGE = [[1, 0], [-1, 0], [0, 1], [0, -1], [.75, .75], [-.75, .75], [.75, -.75], [-.75, -.75], [.5, 0], [-.5, 0], [0, .5], [0, -.5]];   // half width, half depth, height of each group; points along its edge
// layers with different cell sizes: 'big' (trees, rocks), 'small' (bushes, shells), 'reef' (corals), 'grass'
export function scatterCell(W, cx, cz, size, layer) {
  const out = {}, r = rng(hash2(cx, cz, { big: 11, small: 12, reef: 13, grass: 14, bed: 15 }[layer] * 977 + W.seed)), x0 = cx * size, z0 = cz * size, g = {};
  const put = (k, x, y, z, s, yaw, tx = 0, tz = 0, v = 0) => (out[k] ||= []).push(x, y, z, s, yaw, tx, tz, v);
  const at = (x, z) => { const y = W.height(x, z), e = .7, a = (W.height(x + e, z) - W.height(x - e, z)) / (2 * e), b = (W.height(x, z + e) - W.height(x, z - e)) / (2 * e); W.ground(x, z, y, Math.hypot(a, b), g); return { x, y, z, a, b, s: Math.hypot(a, b), g }; };
  const pad = (I, x, z, k) => { for (const P of I?.pads || []) if (Math.hypot(x - I.x - P.x, z - I.z - P.z) < P.r * k) return true; for (const p of I?.clear || []) if (Math.hypot(x - I.x - p[0], z - I.z - p[1]) < p[2]) return true; return false; };
  // The scanned rock groups stand on a flat piece of ground. Lay that on the slope and sink it until no edge hangs in the air; null when the ground there is too uneven
  const lay = (k, x, z, s, yaw) => {
    const [w, d, h] = PLATE[k], c = Math.cos(yaw), n = Math.sin(yaw), y0 = W.height(x, z), P = EDGE.map(([u, v]) => { const a = u * w * s, b = v * d * s; return [a, b, W.height(x + a * c + b * n, z - a * n + b * c)]; });
    const gu = (P[0][2] - P[1][2]) / (2 * w * s), gv = (P[2][2] - P[3][2]) / (2 * d * s); let y = y0 - .10 * s; for (const [a, b, H] of P) y = Math.min(y, H - gu * a - gv * b - .06); return y0 - y > h * s * .6 ? null : [y, Math.atan2(-gv, 1), Math.asin(gu / Math.hypot(gu, 1, gv))];
  };
  const rocks = (k, x, z, s) => { const yaw = r() * 6.28; for (let i = 0; i < 3; i++, s *= .62) { const l = lay(k, x, z, s, yaw); if (l) { put(k, x, l[0], z, s, yaw, l[1], l[2]); return s; } } return 0; };
  if (layer === 'big') {          // 32 m cells
    const n = 74, taken = []; const free = (x, z, d) => { for (const t of taken) if (Math.hypot(t[0] - x, t[1] - z) < d + t[2]) return false; return true; };
    const mid = W.height(x0 + size / 2, z0 + size / 2); let any = mid > -3; if (!any) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1], [.5, 0], [0, .5], [1, .5], [.5, 1]]) if (W.height(x0 + i * size, z0 + j * size) > -2.5) any = true;
    if (any) for (let i = 0; i < n; i++) {
      const x = x0 + r() * size, z = z0 + r() * size, q = r(), q2 = r(), q3 = r(), p = at(x, z), I = p.g.island; if (!I) continue; const y = p.y, sh = p.g.shore;
      if (y > 1.05 && y < 5.5 && p.s < .5 && !pad(I, x, z, 1.15) && q < (I.palms ?? .7) * .34 * smooth(9, 18, sh) * (1 - .55 * smooth(3.6, 5.5, y)) && free(x, z, 2.6)) { const k = q2 < .4 ? 'palm_a' : q2 < .78 ? 'palm_b' : q2 < .92 ? 'palm_c' : 'palm_young'; // palms lean toward the sea
        const lean = Math.atan2(I.z - z, I.x - x) + Math.PI + (q3 - .5) * 1.4; put(k, x, y - .12, z, .82 + r() * .38, -lean + Math.PI / 2, 0, 0, 0); taken.push([x, z, .8]); continue; }
      if (y > 3 && p.g.jungle > .35 && p.s < 1.45 && !pad(I, x, z, 1.7) && q < .85 && free(x, z, 1.25)) { const h = smooth(3, 12, y); const k = q2 < .30 ? 'tree_b' : q2 < .52 ? 'tree_d' : q2 < .62 ? 'tree_a' : q2 < .80 ? 'palm_c' : q2 < .9 ? 'banana' : 'palm_a'; put(k, x, y - .15, z, (k[0] === 't' ? .72 : .85) + r() * .4 * (.6 + h), r() * 6.28, (r() - .5) * .08, (r() - .5) * .08, 0); taken.push([x, z, k[0] === 't' ? 1.5 : .7]); continue; }
      if (y > -1.6 && p.g.cliff > .3 && q < .22 && free(x, z, 1.5)) { const s = rocks(q2 < .5 ? 'landrock_b' : q2 < .8 ? 'landrock_c' : 'landrock_d', x, z, .55 + r() * .75); if (s) taken.push([x, z, 1.6 * s]); continue; }
      // steep hillsides: outcrops pushed into the slope, with bushes rooted between them, so no face is ever bare paint
      if (y > 2.2 && p.g.rock > .42 && !pad(I, x, z, 1.25)) { if (q < .34 && free(x, z, 1.9)) { const s = rocks(q2 < .4 ? 'landrock_b' : q2 < .75 ? 'landrock_c' : 'landrock_d', x, z, .34 + r() * r() * .75); if (s) taken.push([x, z, 1.5 * s]); } else if (q > .80 && free(x, z, 1.1)) { put(q2 < .55 ? 'palm_young' : 'banana', x, y - .25, z, .7 + r() * .4, r() * 6.28, (r() - .5) * .15, (r() - .5) * .15); taken.push([x, z, .6]); } continue; }
      if (y > -.7 && y < 9 && q > .972 && !pad(I, x, z, 1.4) && free(x, z, 1.2)) { put(q2 < .4 ? 'boulder_a' : q2 < .7 ? 'boulder_b' : 'boulder_c', x, y - .12, z, .5 + r() * r() * 1.5, r() * 6.28, (r() - .5) * .3, (r() - .5) * .3); taken.push([x, z, 1]); }
      if (y > .5 && y < 1.5 && q < .004 + .018 * (I.palms ?? .5) * (i % 3 === 0) && p.s < .3) put(q2 < .5 ? 'driftwood_a' : 'driftwood_b', x, y - .05, z, .7 + r() * .5, r() * 6.28);
    }
  } else if (layer === 'small') { // 16 m cells: undergrowth and beachcombing dressing
    const mid = W.height(x0 + size / 2, z0 + size / 2); if (mid < -1.5) return pack(out); const n = 78;
    for (let i = 0; i < n; i++) { const x = x0 + r() * size, z = z0 + r() * size, q = r(), q2 = r(), p = at(x, z), I = p.g.island; if (!I || p.y < .35) continue; const y = p.y;
      if (p.g.jungle > .25 && p.s < 1.55 && !pad(I, x, z, 1.25)) { if (q < p.g.jungle * .9) { const k = q2 < .32 ? 'fern' : q2 < .50 ? 'pachira' : q2 < .66 ? 'anthurium' : q2 < .78 ? 'calathea' : q2 < .92 ? 'shrub_d' : 'shrub_c'; put(k, x, y - .03, z, ({ fern: 1.5, pachira: 1.35, anthurium: 1.9, calathea: 1.9, shrub_d: 1.6, shrub_c: 2.2 })[k] * (.75 + r() * .7), r() * 6.28, p.a * -.0, p.b * 0, Math.floor(r() * 8)); } }
      else if (y > 2 && p.g.rock > .35 && q < .42) put(q2 < .42 ? 'fern' : q2 < .72 ? 'shrub_d' : q2 < .9 ? 'shrub_b' : 'calathea', x, y - .06, z, 1.1 + r() * 1.1, r() * 6.28, p.b * .3, -p.a * .3, Math.floor(r() * 8));
      else if (y > 1.6 && y < 4 && p.s < .5 && q < .12 && !pad(I, x, z, 1.1)) put('shrub_b', x, y - .03, z, .8 + r() * .7, r() * 6.28, 0, 0, Math.floor(r() * 4));
      else if (y > .4 && y < 1.4 && q < .06) put(q2 < .72 ? 'boulder_d' : 'boulder_e', x, y - .01, z, .6 + r() * 1.5, r() * 6.28, (r() - .5) * .6, (r() - .5) * .6);
    }
  } else if (layer === 'grass') { // 8 m cells
    const mid = W.height(x0 + size / 2, z0 + size / 2); if (mid < 1) return pack(out); const n = 300;
    for (let i = 0; i < n; i++) { const x = x0 + r() * size, z = z0 + r() * size, p = at(x, z); if (p.y < 1.35 || p.s > .9) continue; const I = p.g.island; if (pad(I, x, z, 1.02)) continue; const edge = smooth(1.5, 2.6, p.y + W.noiseB.n2(x * .2, z * .2) * .5) * smooth(-.1, .35, W.noise.fbm(x * .07, z * .07, 2) + p.g.jungle * .9), k = Math.max(p.g.jungle * .85, edge * .55) * (1 - p.g.rock); if (r() < k) put('grass', x, p.y - .02, z, (.55 + r() * .75) * (.7 + .5 * p.g.jungle), r() * 6.28, -p.b * .6, p.a * .6, p.g.jungle); }
  } else if (layer === 'reef') {  // 16 m cells
    const mid = W.height(x0 + size / 2, z0 + size / 2); if (mid > 1.5 || mid < -48) return pack(out); const n = 92;
    const KIND = ['coral_brain', 'coral_star', 'coral_elkhorn', 'coral_table', 'coral_staghorn', 'coral_cauliflower', 'coral_finger', 'coral_rice', 'coral_velvet', 'coral_blue', 'coral_bird', 'coral_lettuce', 'coral_lobed', 'coral_daisy', 'coral_fused', 'coral_mushroom', 'sponge_tube', 'sea_fan'], fav = [Math.floor(r() * KIND.length), Math.floor(r() * KIND.length), Math.floor(r() * KIND.length)];
    for (let i = 0; i < n; i++) { const x = x0 + r() * size, z = z0 + r() * size, q = r(), q2 = r(), p = at(x, z), y = p.y; if (y > -1.05 || y < -40) continue; const w = p.g.reef;
      if (w > .3 && q < w * .92) { const k = KIND[q2 < .62 ? fav[Math.floor(r() * 3)] : Math.floor(r() * KIND.length)]; let s = (.7 + r() * r() * 1.9) * ({ coral_brain: 1.5, coral_star: 1.5, coral_elkhorn: 1.5, coral_table: 1.5, coral_cauliflower: 1.25, coral_mushroom: 1, sea_fan: 1.2 }[k] || 1.35); const top = -y - .55; s = Math.min(s, Math.max(.35, top * .9)); put(k, x, y - .1 * s, z, s, r() * 6.28, -p.b * .45 + (r() - .5) * .3, p.a * .45 + (r() - .5) * .3, r()); }
      else if (w > .15 && q > .93) put(q2 < .5 ? 'boulder_b' : 'boulder_c', x, y - .2, z, .6 + r() * 1.4, r() * 6.28, (r() - .5) * .4, (r() - .5) * .4, 1);
      else if (q > .985 && y > -14) put('starfish', x, y + .02, z, .8 + r() * .5, r() * 6.28, -p.b, p.a, r()); }
  } else if (layer === 'bed') {   // 8 m cells of sea grass
    const mid = W.height(x0 + size / 2, z0 + size / 2); if (mid > -.6 || mid < -17) return pack(out);
    for (let i = 0; i < 150; i++) { const x = x0 + r() * size, z = z0 + r() * size, p = at(x, z); if (p.y > -1.15 || p.y < -15) continue; if (r() < p.g.grass * .9 * (1 - p.g.reef)) put('seagrass', x, p.y - .03, z, Math.min(1.35, .6 + r() * .8), r() * 6.28, -p.b * .5, p.a * .5, r()); }
  }
  return pack(out);
}
function pack(o) { const q = {}; for (const k in o) q[k] = new Float32Array(o[k]); return q; }
