// Shared helpers for the asset pipeline: download with cache, KTX2 encode, simplify into LODs, meshopt pack, manifest.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu } from '@gltf-transform/extensions';
import { weld, simplify, dedup, prune, reorder, quantize, meshopt, flatten, join, transformMesh, getBounds, unpartition } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import { encodeToKTX2 } from 'ktx2-encoder';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '../..');
export const RAW = process.env.ABYSS_RAW || path.join(ROOT, '.raw');           // downloads and intermediates (not committed)
export const OUT = path.join(ROOT, 'assets');                                  // finished assets (committed)
export const MANIFEST = path.join(OUT, 'manifest.json');
fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });

export async function get(url, file, tries = 3) {
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return file;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'asset-pipeline' } }); if (!r.ok) throw new Error(r.status + ' ' + url);
      fs.writeFileSync(file + '.part', Buffer.from(await r.arrayBuffer())); fs.renameSync(file + '.part', file); return file;
    } catch (e) { if (i >= tries) throw e; await new Promise(k => setTimeout(k, 1500 * (i + 1))); }
  }
}
// a Poly Haven model as glTF (all Poly Haven assets are CC0)
export async function polyhaven(id, res = '1k') {
  const dir = path.join(RAW, 'ph', id + '_' + res), meta = path.join(RAW, 'ph', id + '.json');
  await get('https://api.polyhaven.com/files/' + id, meta);
  const g = JSON.parse(fs.readFileSync(meta)).gltf[res].gltf, main = path.join(dir, path.basename(g.url));
  await get(g.url, main);
  await Promise.all(Object.entries(g.include || {}).map(([k, v]) => get(v.url, path.join(dir, k))));
  return main;
}

let ioP;
export async function io() {
  return ioP ||= (async () => {
    await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
    const i = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
      'draco3d.decoder': await draco3d.createDecoderModule(), 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
    return i;
  })();
}

// quiet KTX2 encoder. kind: 'color' (sRGB) | 'data' (linear) | 'normal'
const decode = async b => { const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
export async function ktx2(png, kind, { q = 215, uastc = false, rdo = 1.5 } = {}) {
  const w = process.stdout.write, l = console.log, e = console.error; process.stdout.write = () => true; console.log = console.error = () => {};
  try {
    return Buffer.from(await encodeToKTX2(new Uint8Array(png), {
      isUASTC: uastc, qualityLevel: q, compressionLevel: 2, needSupercompression: uastc, enableRDO: uastc, rdoQualityLevel: rdo, uastcLDRQualityLevel: 1,
      generateMipmap: true, isNormalMap: kind === 'normal', isPerceptual: kind === 'color', isSetKTX2SRGBTransferFunc: kind === 'color', imageDecoder: decode }));
  } finally { process.stdout.write = w; console.log = l; console.error = e; }
}

export const triCount = doc => doc.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0), 0);
export const primTris = p => (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3;

// convert every texture in a document to KTX2, resizing to `size` (per slot: { base, normal, orm, emissive } sizes)
export async function compressTextures(doc, sizes, opt = {}) {
  const ext = doc.createExtension(KHRTextureBasisu).setRequired(true);
  const kinds = new Map();
  for (const m of doc.getRoot().listMaterials()) {
    const set = (t, k) => { if (t && !kinds.has(t)) kinds.set(t, k); };
    if (opt.light && m.getOcclusionTexture() !== m.getMetallicRoughnessTexture()) set(m.getOcclusionTexture(), 'light');          // switch "ktx":{"light":{…}}: the occlusion slot holds baked RGB light, keeps its own size and quality
    set(m.getBaseColorTexture(), 'color'); set(m.getNormalTexture(), 'normal'); set(m.getMetallicRoughnessTexture(), 'data'); set(m.getOcclusionTexture(), 'data'); set(m.getEmissiveTexture(), 'color');
  }
  for (const t of doc.getRoot().listTextures()) {
    const k = kinds.get(t) || 'data', s = typeof sizes === 'number' ? sizes : (sizes[k] || sizes.color || 512);
    const img = sharp(Buffer.from(t.getImage())), md = await img.metadata();
    const w = Math.min(s, 1 << Math.round(Math.log2(md.width))), h = Math.min(s, 1 << Math.round(Math.log2(md.height)));
    let im = img.resize(w, h, { fit: 'fill', kernel: 'lanczos3' }); if (k !== 'color' || !md.hasAlpha) im = im.removeAlpha();
    const png = await im.png().toBuffer();
    t.setImage(new Uint8Array(await ktx2(png, k, opt[k] || opt.all || {}))).setMimeType('image/ktx2').setURI('');
  }
  return ext;
}

export function record(id, info) {
  // one JSON file per asset so parallel jobs never overwrite each other; manifest.json is joined by manifest.mjs
  const d = path.join(OUT, 'meta'); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, id + '.json'), JSON.stringify(info, null, 1) + '\n');
}
export { sharp, NodeIO, Document, weld, simplify, dedup, prune, reorder, quantize, meshopt, flatten, join, transformMesh, getBounds, unpartition, MeshoptSimplifier, MeshoptEncoder, fs, path };
