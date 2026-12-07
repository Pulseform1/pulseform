// Slim a Poly Haven tree without destroying its leaves. Mesh simplification collapses leaf cards (each card is only a
// couple of triangles), so the leaves vanish and trees look bare. Here leaf primitives are thinned by keeping 1 in N
// whole cards (connected pieces), each grown a little about its centre so the crown stays full; trunks and branches
// are simplified as usual. Writes <id>.slim.glb next to the original, replacing the old slim copy.
//   node tools/slim_leafy.mjs <id> <leafKey> <keepOneIn> <grow> [ratio]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, dedup, prune, compactPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [id, key, nStr, gStr, rStr] = process.argv.slice(2), N = +nStr, GROW = +gStr, RATIO = +(rStr || 0.15);
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(path.join(ROOT, 'public/assets/ph', id, id + '.gltf'));
const leafPrims = [];
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) if ((prim.getMaterial()?.getName() || '').includes(key)) leafPrims.push(prim);
let before = 0, after = 0;
for (const prim of leafPrims) {
  const idx = prim.getIndices().getArray(), pos = prim.getAttribute('POSITION'), P = pos.getArray(), nv = pos.getCount();
  // union-find over vertices joined by triangles: each connected piece is one leaf card
  const par = new Int32Array(nv); for (let i = 0; i < nv; i++) par[i] = i;
  const find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let t = 0; t < idx.length; t += 3) { const a = find(idx[t]), b = find(idx[t + 1]), c = find(idx[t + 2]); par[b] = a; par[c] = a; }
  const keep = (r) => ((r * 2654435761) >>> 0) % N === 0;
  // centres of the kept pieces, then grow each about its centre
  const cx = new Float64Array(nv), cy = new Float64Array(nv), cz = new Float64Array(nv), cn = new Int32Array(nv);
  for (let v = 0; v < nv; v++) { const r = find(v); if (!keep(r)) continue; cx[r] += P[v * 3]; cy[r] += P[v * 3 + 1]; cz[r] += P[v * 3 + 2]; cn[r]++; }
  for (let v = 0; v < nv; v++) { const r = find(v); if (!keep(r) || !cn[r]) continue; const mx = cx[r] / cn[r], my = cy[r] / cn[r], mz = cz[r] / cn[r];
    P[v * 3] = mx + (P[v * 3] - mx) * GROW; P[v * 3 + 1] = my + (P[v * 3 + 1] - my) * GROW; P[v * 3 + 2] = mz + (P[v * 3 + 2] - mz) * GROW; }
  pos.setArray(P);
  const out = []; for (let t = 0; t < idx.length; t += 3) if (keep(find(idx[t]))) out.push(idx[t], idx[t + 1], idx[t + 2]);
  before += idx.length / 3; after += out.length / 3;
  prim.getIndices().setArray(new Uint32Array(out));
  compactPrimitive(prim);
}
// simplify everything except the leaves: detach the leaves, simplify, put them back
const held = leafPrims.map((p) => { const m = doc.getRoot().listMeshes().find((mm) => mm.listPrimitives().includes(p)); m.removePrimitive(p); return [m, p]; });
await doc.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: RATIO, error: 0.004, lockBorder: false }));
for (const [m, p] of held) m.addPrimitive(p);
await doc.transform(prune());
const out = path.join(ROOT, 'public/assets/ph', id, id + '.slim.glb');
await io.write(out, doc);
console.log(id, 'leaf tris', before, '->', after, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
