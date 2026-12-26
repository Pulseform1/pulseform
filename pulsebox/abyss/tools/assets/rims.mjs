// Measures the lower edge of every loose stone, so that scatter.js can seat it on the ground without a gap:  node tools/assets/rims.mjs
// For each stone: the tilt that levels its edge [x, z], its height, and twelve points of that edge [x, y, z] all the way round.
import { io, fs, path } from './lib.mjs'; const HERE = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..'), I = await io(), N = 12, out = {};
for (const id of ['boulder_a', 'boulder_b', 'boulder_c', 'boulder_e', 'landrock_b', 'landrock_c', 'landrock_d']) {
  const doc = await I.read(path.join(HERE, 'assets/models', id + '.glb')), n = doc.getRoot().listNodes().find(q => /LOD1$/.test(q.getName())), M = n.getWorldMatrix(), P = [];
  for (const p of n.getMesh().listPrimitives()) { const a = p.getAttribute('POSITION'), e = [0, 0, 0]; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); P.push([0, 1, 2].map(k => M[k] * e[0] + M[4 + k] * e[1] + M[8 + k] * e[2] + M[12 + k])); } }
  const side = q => Math.floor((Math.atan2(q[0], q[2]) / (2 * Math.PI) + 1) * N) % N, far = q => Math.hypot(q[0], q[2]), R = Array(N).fill(0); for (const q of P) R[side(q)] = Math.max(R[side(q)], far(q));
  const L = Array(N).fill(null); for (const q of P) { const s = side(q); if (far(q) > R[s] * .62 && (!L[s] || q[1] < L[s][1])) L[s] = q; } const E = L.filter(Boolean);
  // the plane through the edge: y = c + gx x + gz z
  let a = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0]; for (const [x, y, z] of E) { const v = [1, x, z]; for (let i = 0; i < 3; i++) { b[i] += v[i] * y; for (let j = 0; j < 3; j++) a[i][j] += v[i] * v[j]; } } const det = m => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]), D = det(a), g = [0, 1, 2].map(k => det(a.map((r, i) => r.map((v, j) => j === k ? b[i] : v))) / D);
  const f = v => +v.toFixed(2); out[id] = { tilt: [f(Math.atan(g[2])), f(-Math.atan(g[1]))], top: f(Math.max(...P.map(q => q[1]))), rim: E.map(q => q.map(f)) }; console.log(id, 'tilt', out[id].tilt.join(' '), 'edge', E.map(q => f(q[1])).join(' '), 'after', E.map(q => f(q[1] - g[1] * q[0] - g[2] * q[2])).join(' '));
}
fs.writeFileSync(path.join(HERE, 'client/world/rims.js'), '// Made by tools/assets/rims.mjs: the lower edge of every loose stone. Do not edit.\nexport default ' + JSON.stringify(out).replace(/"(\w+)":/g, '$1: ').replace(/\}\},?/g, m => m).replace(/, *(boulder|landrock)/g, ',\n  $1') + ';\n');
