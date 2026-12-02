// Make the heavy Poly Haven plants light enough for the browser: weld + simplify (meshoptimizer), written next to the
// original as <id>.slim.glb. A manifest's "slim" entry gives the share of triangles to keep, e.g. {"fir_sapling_medium": 0.1}.
//   node tools/slim_assets.mjs <film>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, dedup, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/assets', process.argv[2] + '.json'), 'utf8'));
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const [id, ratio] of Object.entries(man.slim || {})) {
  const src = path.join(ROOT, 'public/assets/ph', id, id + '.gltf'), out = path.join(ROOT, 'public/assets/ph', id, id + '.slim.glb');
  if (fs.existsSync(out)) continue;
  const doc = await io.read(src);
  await doc.transform(dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.004, lockBorder: false }), prune());
  await io.write(out, doc);
  console.log(id, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
}
