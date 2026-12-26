// Attribute-aware simplification of skinned groups: node lod.mjs in.json in.bin out.bin   (positions are pre-warped by the caller to give faces and hands priority)
import fs from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready; const [, , hj, inb, outb] = process.argv, h = JSON.parse(fs.readFileSync(hj)), raw = fs.readFileSync(inb), ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), out = [], info = [];
for (const g of h.groups) {
  const pos = new Float32Array(ab, g.pos, g.nv * 3), att = new Float32Array(ab, g.att, g.nv * g.na), idx = new Uint32Array(ab, g.idx, g.ni), lock = g.lock == null ? null : new Uint8Array(ab, g.lock, g.nv); let cur = idx;
  for (const t of g.targets) {
    const [r, e] = t * 3 >= cur.length ? [cur, 0] : S.simplifyWithAttributes(cur, pos, 3, att, g.na, g.w, lock, t * 3, 1, g.flags || ['RegularizeLight']);
    cur = Uint32Array.from(r); out.push(Buffer.from(cur.buffer)); info.push({ name: g.name, tris: cur.length / 3, err: e });
  }
}
fs.writeFileSync(outb, Buffer.concat(out)); console.log(JSON.stringify(info));
