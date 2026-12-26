// node tools/assets/inspect.mjs <polyhaven id | path.glb> ...   lists nodes, triangles, materials and size of a source model
import { io, polyhaven, getBounds, primTris, fs, path } from './lib.mjs';
for (const a of process.argv.slice(2)) {
  try {
    const f = fs.existsSync(a) ? a : await polyhaven(a, '1k'), doc = await (await io()).read(f), r = doc.getRoot();
    console.log('#', a, 'mats:', r.listMaterials().map(m => m.getName() + (m.getAlphaMode() !== 'OPAQUE' ? '(' + m.getAlphaMode() + ')' : '')).join(','));
    for (const n of r.listNodes()) { const m = n.getMesh(); if (!m) continue; const b = getBounds(n), s = b.max.map((v, i) => +(v - b.min[i]).toFixed(2)); console.log('  ', n.getName(), Math.round(m.listPrimitives().reduce((k, p) => k + primTris(p), 0)), 'tris', 'size', s.join('x'), 'at', n.getWorldTranslation().map(v => +v.toFixed(1)).join(',')); }
  } catch (e) { console.log('#', a, 'ERR', e.message.slice(0, 200)); }
}
