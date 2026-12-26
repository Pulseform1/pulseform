// Packs a GLB made in Blender into a game asset: KTX2 textures, meshopt geometry and animation, licence record.
//   node tools/assets/pack.mjs in.glb <id> '{"tex":1024 | {"color":1024,"normal":1024,"data":512}, "source":"...", "author":"original", "licence":"CC0", "tags":["boat"]}'
import { io, compressTextures, record, dedup, prune, meshopt, unpartition, weld, MeshoptEncoder, triCount, OUT, fs, path } from './lib.mjs';
import { resample } from '@gltf-transform/functions';
const [, , inp, id, opt = '{}'] = process.argv, o = JSON.parse(opt);
const doc = await (await io()).read(inp), root = doc.getRoot();
if (o.anim !== false && root.listAnimations().length) await doc.transform(resample({ tolerance: 1e-4 }));
await doc.transform(dedup(), prune({ keepAttributes: !!o.keepAttributes, keepLeaves: true, keepExtras: true }), weld());
await compressTextures(doc, o.tex || 1024, o.ktx || {});
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: o.qp || 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeWeight: 8 }), unpartition());
const out = path.join(OUT, o.dir || 'models', id + '.glb'); fs.mkdirSync(path.dirname(out), { recursive: true });
const bin = await (await io()).writeBinary(doc); fs.writeFileSync(out, bin);
record(id, { id, kind: o.kind || 'model', file: (o.dir || 'models') + '/' + id + '.glb', bytes: bin.length, source: o.source || 'original (Blender)', author: o.author || 'original', licence: o.licence || 'CC0', tags: o.tags || [], ...(o.extra || {}) });
console.log('packed', id, (bin.length / 1024 | 0) + 'KB', root.listNodes().filter(n => n.getMesh()).map(n => n.getName() + '=' + Math.round(n.getMesh().listPrimitives().reduce((k, p) => k + (p.getIndices()?.getCount() || 0) / 3, 0))).join(' ').slice(0, 900), root.listAnimations().length ? 'anims: ' + root.listAnimations().map(a => a.getName()).join(',') : '');
