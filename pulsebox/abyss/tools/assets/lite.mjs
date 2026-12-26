// Lighter copies of the models for the lowest quality setting: the same shapes and colours, without the fine relief and gloss pictures
// that setting never uses. Light maps (the inside of the boat) stay.   lite(from, to): writes a file only when the original changed
import fs from 'node:fs'; import path from 'node:path'; import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { prune } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
const KEEP_RELIEF = /^(lantern|char_|dive_camera|leviathan)/;
let io = null; const ready = async () => io ||= (await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]), new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }));
export async function lite(from, to) {
  if (fs.existsSync(to) && fs.statSync(to).mtimeMs >= fs.statSync(from).mtimeMs) return 0; const id = path.basename(from, '.glb'), doc = await (await ready()).read(from), root = doc.getRoot();
  for (const m of root.listMaterials()) { const baked = m.getOcclusionTexture() && m.getOcclusionTextureInfo().getTexCoord() === 1; if (!KEEP_RELIEF.test(id) || baked || /hair/.test(m.getName())) m.setNormalTexture(null); m.setMetallicRoughnessTexture(null); if (!baked) m.setOcclusionTexture(null); }
  await doc.transform(prune({ keepAttributes: true, keepLeaves: true, keepExtras: true, keepSolidTextures: true })); const bin = await (await ready()).writeBinary(doc); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, bin); return bin.length;
}
if (import.meta.url === 'file://' + process.argv[1]) { const [, , a, b] = process.argv; let n = 0, m = 0; for (const f of fs.readdirSync(a)) if (f.endsWith('.glb')) { await lite(path.join(a, f), path.join(b, f)); n += fs.statSync(path.join(a, f)).size; m += fs.statSync(path.join(b, f)).size; } console.log((n / 1e6).toFixed(1), 'MB to', (m / 1e6).toFixed(1), 'MB'); }
