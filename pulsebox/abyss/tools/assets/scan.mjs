// Turns a downloaded scan or model into a game asset: variants, detail levels (LODs), KTX2 textures, meshopt geometry.
//   node tools/assets/scan.mjs [id ...]      (ids from scans.json; none = all that are missing)      FORCE=1 rebuilds
import { io, polyhaven, get, compressTextures, record, Document, weld, dedup, prune, meshopt, unpartition, MeshoptSimplifier, MeshoptEncoder, OUT, RAW, HERE, fs, path, primTris, sharp } from './lib.mjs';
import { mat4, vec3, mat3 } from './mat.mjs';

const CFG = JSON.parse(fs.readFileSync(path.join(HERE, 'scans.json'), 'utf8'));
const want = process.argv.slice(2);
const list = CFG.filter(c => want.length ? want.includes(c.id) : (process.env.FORCE || !fs.existsSync(path.join(OUT, 'models', c.id + '.glb'))));

// gather every primitive of a node in world space: Float32 arrays
function bake(node) {
  const M = node.getWorldMatrix(), N = mat3.normalFromMat4(M), out = [];
  const flip = mat4.det3(M) < 0;
  for (const p of node.getMesh().listPrimitives()) {
    if (p.getMode() !== 4) continue;
    const P = p.getAttribute('POSITION'), No = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), n = P.getCount();
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), a = [];
    for (let i = 0; i < n; i++) {
      vec3.transform(pos, i * 3, P.getElement(i, a), M);
      if (No) vec3.transformN(nor, i * 3, No.getElement(i, a), N);
      if (U) { U.getElement(i, a); uv[i * 2] = a[0]; uv[i * 2 + 1] = a[1]; }
    }
    const I = p.getIndices(); const idx = I ? new Uint32Array(I.getArray()) : Uint32Array.from({ length: n }, (_, i) => i);
    if (flip) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
    out.push({ pos, nor, uv, idx, mat: p.getMaterial() });
  }
  return out;
}
// merge primitives that share a material
function mergeByMat(prims) {
  const by = new Map(); for (const p of prims) { if (!by.has(p.mat)) by.set(p.mat, []); by.get(p.mat).push(p); }
  return [...by.entries()].map(([mat, ps]) => {
    if (ps.length === 1) return ps[0];
    const nv = ps.reduce((k, p) => k + p.pos.length / 3, 0), ni = ps.reduce((k, p) => k + p.idx.length, 0);
    const r = { pos: new Float32Array(nv * 3), nor: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), idx: new Uint32Array(ni), mat }; let v = 0, i = 0;
    for (const p of ps) { r.pos.set(p.pos, v * 3); r.nor.set(p.nor, v * 3); r.uv.set(p.uv, v * 2); for (let k = 0; k < p.idx.length; k++) r.idx[i + k] = p.idx[k] + v; v += p.pos.length / 3; i += p.idx.length; }
    return r;
  });
}
// museum scans: cut away the near-black display stand and turn the piece so the side that was mounted faces down
async function unmount(prims, c) {
  for (const p of prims) {
    const t = p.mat?.getBaseColorTexture(); if (!t) continue; const S = 1024, { data } = await sharp(Buffer.from(t.getImage())).resize(S, S, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const n = p.idx.length / 3, nv = p.pos.length / 3, dark = new Uint8Array(n), key = new Map(), pid = new Uint32Array(nv); for (let v = 0; v < nv; v++) { const k = Math.round(p.pos[v * 3] * 2e4) + ',' + Math.round(p.pos[v * 3 + 1] * 2e4) + ',' + Math.round(p.pos[v * 3 + 2] * 2e4); let i = key.get(k); if (i === undefined) key.set(k, i = key.size); pid[v] = i; }
    for (let f = 0; f < n; f++) { let u = 0, w = 0; for (let q = 0; q < 3; q++) { u += p.uv[p.idx[f * 3 + q] * 2] / 3; w += p.uv[p.idx[f * 3 + q] * 2 + 1] / 3; } u -= Math.floor(u); w -= Math.floor(w); const o = ((Math.min(S - 1, w * S | 0)) * S + Math.min(S - 1, u * S | 0)) * 3, m = Math.max(data[o], data[o + 1], data[o + 2]), d = m - Math.min(data[o], data[o + 1], data[o + 2]); dark[f] = m < (c.dark || 62) && d < 26 ? 1 : 0; }
    const at = Array.from({ length: key.size }, () => []); for (let f = 0; f < n; f++) for (let q = 0; q < 3; q++) at[pid[p.idx[f * 3 + q]]].push(f);
    for (let pass = 0; pass < 10; pass++) { const nx = dark.slice(); for (let f = 0; f < n; f++) { let a = 0, b = 0; for (let q = 0; q < 3; q++) for (const g of at[pid[p.idx[f * 3 + q]]]) { a += dark[g]; b++; } nx[f] = a / b > .5 ? 1 : 0; } dark.set(nx); }
    // keep the biggest connected piece that is not stand
    const par = new Int32Array(key.size).map((_, i) => i), find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }; for (let f = 0; f < n; f++) if (!dark[f]) { const a = find(pid[p.idx[f * 3]]); par[find(pid[p.idx[f * 3 + 1]])] = a; par[find(pid[p.idx[f * 3 + 2]])] = a; }
    const cnt = new Map(); for (let f = 0; f < n; f++) if (!dark[f]) { const r = find(pid[p.idx[f * 3]]); cnt.set(r, (cnt.get(r) || 0) + 1); } const best = [...cnt.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const keep = [], A = [0, 0, 0, 0], B = [0, 0, 0, 0]; for (let f = 0; f < n; f++) { const ok = !dark[f] && find(pid[p.idx[f * 3]]) === best, T = ok ? A : dark[f] ? B : null; if (ok) keep.push(p.idx[f * 3], p.idx[f * 3 + 1], p.idx[f * 3 + 2]); if (T) { for (let q = 0; q < 3; q++) T[q] += p.pos[p.idx[f * 3] * 3 + q]; T[3]++; } }
    p.idx = Uint32Array.from(keep); if (B[3] > n * .012) { const d = [0, 1, 2].map(q => A[q] / A[3] - B[q] / B[3]), m = d.map(Math.abs), k = m.indexOf(Math.max(...m)), sg = Math.sign(d[k]); // rotate that axis to +Y
      if (k !== 1 || sg < 0) for (const R of [p.pos, p.nor]) for (let i = 0; i < R.length; i += 3) { const [x, y, z] = [R[i], R[i + 1], R[i + 2]]; if (k === 0) { R[i] = -y * sg; R[i + 1] = x * sg; } else if (k === 2) { R[i + 1] = z * sg; R[i + 2] = -y * sg; } else { R[i + 1] = -y; R[i + 2] = -z; } } p.note = 'stand removed ' + (B[3] / n * 100 | 0) + '% axis ' + 'xyz'[k] + (sg > 0 ? '+' : '-'); }
  }
  return prims.map(p => { const q = compact(p, p.idx); if (p.note) console.log('  ', c.id, p.note); return q; });
}
function weldPrim(p) {   // merge identical vertices so the simplifier sees a connected surface
  const n = p.pos.length / 3, st = new Float32Array(n * 8);
  for (let i = 0; i < n; i++) { st.set(p.pos.subarray(i * 3, i * 3 + 3), i * 8); st.set(p.nor.subarray(i * 3, i * 3 + 3), i * 8 + 3); st.set(p.uv.subarray(i * 2, i * 2 + 2), i * 8 + 6); }
  const dv = new Int32Array(st.buffer), map = new Map(), rem = new Uint32Array(n); let m = 0;
  for (let i = 0; i < n; i++) { let h = ''; const o = i * 8; h = dv[o] + ',' + dv[o + 1] + ',' + dv[o + 2] + ',' + dv[o + 6] + ',' + dv[o + 7] + ',' + Math.round(st[o + 3] * 50) + ',' + Math.round(st[o + 4] * 50) + ',' + Math.round(st[o + 5] * 50); const g = map.get(h); if (g === undefined) { map.set(h, m); rem[i] = m++; } else rem[i] = g; }
  const q = { pos: new Float32Array(m * 3), nor: new Float32Array(m * 3), uv: new Float32Array(m * 2), idx: new Uint32Array(p.idx.length), mat: p.mat };
  for (let i = 0; i < n; i++) { const r = rem[i]; q.pos.set(p.pos.subarray(i * 3, i * 3 + 3), r * 3); q.nor.set(p.nor.subarray(i * 3, i * 3 + 3), r * 3); q.uv.set(p.uv.subarray(i * 2, i * 2 + 2), r * 2); }
  for (let i = 0; i < p.idx.length; i++) q.idx[i] = rem[p.idx[i]];
  return q;
}
function compact(p, idx) {
  const used = new Int32Array(p.pos.length / 3).fill(-1); let m = 0; const ni = new Uint32Array(idx.length);
  for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (used[v] < 0) used[v] = m++; ni[i] = used[v]; }
  const q = { pos: new Float32Array(m * 3), nor: new Float32Array(m * 3), uv: new Float32Array(m * 2), idx: ni, mat: p.mat };
  for (let v = 0; v < used.length; v++) { const r = used[v]; if (r < 0) continue; q.pos.set(p.pos.subarray(v * 3, v * 3 + 3), r * 3); q.nor.set(p.nor.subarray(v * 3, v * 3 + 3), r * 3); q.uv.set(p.uv.subarray(v * 2, v * 2 + 2), r * 2); }
  return q;
}
function reduce(p, tris, c) {
  const have = p.idx.length / 3; if (have <= tris) return compact(p, p.idx);
  const n = p.pos.length / 3;
  if (c.leaves) return thin(p, tris, c);                     // foliage: drop whole leaves and grow the rest
  const at = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) at[i] = p.nor[i];
  // several ways to simplify, best match to the target wins ('Prune' drops loose specks but can also drop everything)
  const W = [c.nw ?? .3, c.nw ?? .3, c.nw ?? .3], T = tris * 3, near = i => i.length ? Math.abs(Math.log(i.length / 3 / tris)) : 1e9; let best = new Uint32Array(0), bd = 1e9;
  const tries = [() => MeshoptSimplifier.simplifyWithAttributes(p.idx, p.pos, 3, at, 3, W, null, T, 1, c.flags || ['Prune']), () => MeshoptSimplifier.simplifyWithAttributes(p.idx, p.pos, 3, at, 3, W, null, T, .3, []),
    () => MeshoptSimplifier.simplify(p.idx, p.pos, 3, T, .1, []), () => MeshoptSimplifier.simplifySloppy(p.idx, p.pos, 3, null, T, .1), () => MeshoptSimplifier.simplifySloppy(p.idx, p.pos, 3, null, T, .3), () => MeshoptSimplifier.simplifySloppy(p.idx, p.pos, 3, null, T * 2, .3), () => MeshoptSimplifier.simplifySloppy(p.idx, p.pos, 3, null, T * 4, 1)];
  for (const f of tries) { const [i] = f(); const d = near(i); if (d < bd) { bd = d; best = i; } if (bd < .22) break; }
  const idx = best;
  return compact(p, idx);
}
// connected leaf islands: keep a fraction, scale each kept leaf about its stem so the canopy stays full
function thin(p, tris, c) {
  const n = p.pos.length / 3, par = new Int32Array(n); for (let i = 0; i < n; i++) par[i] = i;
  const f = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  for (let i = 0; i < p.idx.length; i += 3) { const a = f(p.idx[i]), b = f(p.idx[i + 1]), d = f(p.idx[i + 2]); par[b] = a; par[f(d)] = a; }
  const isl = new Map(); for (let i = 0; i < p.idx.length; i += 3) { const r = f(p.idx[i]); if (!isl.has(r)) isl.set(r, []); isl.get(r).push(i); }
  const all = [...isl.values()], per = p.idx.length / 3 / all.length;
  const minT = c.leafTris || 2, keepN = Math.max(1, Math.min(all.length, Math.floor(tris / Math.min(per, Math.max(minT, 2)))));
  const step = all.length / keepN, out = [], grow = Math.min(c.maxGrow || 2.6, Math.sqrt(step)); const pos = p.pos.slice();
  for (let k = 0; k < keepN; k++) {
    const T = all[Math.floor(k * step)], vs = new Set(); for (const t of T) for (let q = 0; q < 3; q++) vs.add(p.idx[t + q]);
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const v of vs) for (let q = 0; q < 3; q++) { lo[q] = Math.min(lo[q], p.pos[v * 3 + q]); hi[q] = Math.max(hi[q], p.pos[v * 3 + q]); }
    const ce = lo.map((v, q) => (v + hi[q]) / 2); for (const v of vs) for (let q = 0; q < 3; q++) pos[v * 3 + q] = ce[q] + (p.pos[v * 3 + q] - ce[q]) * grow;
    for (const t of T) out.push(p.idx[t], p.idx[t + 1], p.idx[t + 2]);
  }
  let q = compact({ ...p, pos }, Uint32Array.from(out));
  if (q.idx.length / 3 > tris * 1.2) { const [i2] = MeshoptSimplifier.simplify(q.idx, q.pos, 3, tris * 3, 1, []); q = compact(q, i2); }
  return q;
}

for (const c of list) {
  const t0 = Date.now();
  try {
    let file; const [kind, ref] = [c.src.slice(0, c.src.indexOf(':')), c.src.slice(c.src.indexOf(':') + 1)];
    if (kind === 'ph') file = await polyhaven(ref, c.res || '1k');
    else if (kind === 'si') file = await get(ref, path.join(RAW, 'si', c.id + '.glb'));
    else file = path.resolve(RAW, ref);
    const src = await (await io()).read(file), nodes = src.getRoot().listNodes().filter(n => n.getMesh() && (!c.pick || new RegExp(c.pick).test(n.getName())) && (!c.skip || !new RegExp(c.skip).test(n.getName())));
    const groups = c.variants ? nodes.map(n => [n]) : [nodes], doc = new Document(); doc.createBuffer();
    const scene = doc.createScene(c.id), mats = new Map(); const report = [];
    const mat = m => {
      if (mats.has(m)) return mats.get(m); if (!m) return null;
      const tex = t => t ? (texs.get(t) || texs.set(t, doc.createTexture(t.getName()).setImage(t.getImage()).setMimeType(t.getMimeType())).get(t)) : null;
      const n = doc.createMaterial(m.getName()).setBaseColorFactor(m.getBaseColorFactor()).setRoughnessFactor(m.getRoughnessFactor()).setMetallicFactor(m.getMetallicFactor()).setAlphaMode(m.getAlphaMode()).setAlphaCutoff(m.getAlphaCutoff()).setDoubleSided(m.getDoubleSided());
      n.setBaseColorTexture(tex(m.getBaseColorTexture())); if (!c.noNormal) n.setNormalTexture(tex(m.getNormalTexture())); if (!c.noOrm) { n.setMetallicRoughnessTexture(tex(m.getMetallicRoughnessTexture())); n.setOcclusionTexture(tex(m.getOcclusionTexture())); }
      mats.set(m, n); return n;
    }; const texs = new Map();
    for (const [gi, g] of groups.entries()) {
      let prims = mergeByMat(g.flatMap(bake)).map(weldPrim); if (c.unmount) prims = await unmount(prims, c);
      let s = c.scale || 1; if (c.fit) { const l = [1e9, 1e9, 1e9], h = [-1e9, -1e9, -1e9]; for (const p of prims) for (let i = 0; i < p.pos.length; i++) { const q = i % 3; l[q] = Math.min(l[q], p.pos[i]); h[q] = Math.max(h[q], p.pos[i]); } s = c.fit / Math.max(...h.map((v, i) => v - l[i])); }
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (const p of prims) { if (c.rotX) for (let i = 0; i < p.pos.length; i += 3) { for (const A of [p.pos, p.nor]) { const y = A[i + 1], z = A[i + 2]; const a = c.rotX * Math.PI / 180; A[i + 1] = y * Math.cos(a) - z * Math.sin(a); A[i + 2] = y * Math.sin(a) + z * Math.cos(a); } }
        for (let i = 0; i < p.pos.length; i++) { p.pos[i] *= s; const q = i % 3; lo[q] = Math.min(lo[q], p.pos[i]); hi[q] = Math.max(hi[q], p.pos[i]); } }
      const off = c.origin === 'keep' ? [0, 0, 0] : [-(lo[0] + hi[0]) / 2, c.origin === 'center' ? -(lo[1] + hi[1]) / 2 : -lo[1], -(lo[2] + hi[2]) / 2];
      for (const p of prims) for (let i = 0; i < p.pos.length; i++) p.pos[i] += off[i % 3];
      const total = prims.reduce((k, p) => k + p.idx.length / 3, 0), vname = c.variants ? (g[0].getName() || 'v' + gi) : c.id;
      c.lods.forEach((tris, li) => {
        const mesh = doc.createMesh(vname + '_LOD' + li); let cnt = 0;
        for (const p of prims) {
          const isLeaf = c.leaves && (new RegExp(c.leaves).test(p.mat?.getName() || '')), share = Math.max(12, Math.round(tris * (c.leafShare ? (isLeaf ? c.leafShare : 1 - c.leafShare) : p.idx.length / 3 / total)));
          const q = reduce(p, share, { ...c, leaves: isLeaf }); if (!q.idx.length) continue; cnt += q.idx.length / 3;
          const acc = (arr, type) => doc.createAccessor().setArray(arr).setType(type).setBuffer(doc.getRoot().listBuffers()[0]);
          mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION', acc(q.pos, 'VEC3')).setAttribute('NORMAL', acc(q.nor, 'VEC3')).setAttribute('TEXCOORD_0', acc(q.uv, 'VEC2')).setIndices(acc(q.pos.length / 3 < 65536 ? new Uint16Array(q.idx) : q.idx, 'SCALAR')).setMaterial(mat(p.mat)));
        }
        scene.addChild(doc.createNode(vname + '_LOD' + li).setMesh(mesh)); report.push(vname + ':L' + li + '=' + Math.round(cnt));
      });
      report.push('size ' + hi.map((v, i) => +(v - lo[i]).toFixed(2)).join('x'));
    }
    await compressTextures(doc, c.tex || 512, c.ktx ? { all: c.ktx } : {});
    await doc.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }), unpartition());
    const out = path.join(OUT, 'models', c.id + '.glb'); fs.mkdirSync(path.dirname(out), { recursive: true });
    const bin = await (await io()).writeBinary(doc); fs.writeFileSync(out, bin);
    record(c.id, { id: c.id, kind: 'model', file: 'models/' + c.id + '.glb', bytes: bin.length, lods: c.lods.length, variants: c.variants ? groups.map(g => g[0].getName()) : [c.id], source: c.credit || (kind === 'ph' ? 'https://polyhaven.com/a/' + ref : ref), author: c.author || (kind === 'ph' ? 'Poly Haven' : kind === 'si' ? 'Smithsonian Institution' : 'original'), licence: c.licence || 'CC0', tags: c.tags || [] });
    console.log('ok', c.id, (bin.length / 1024 | 0) + 'KB', report.join(' ').slice(0, 260), ((Date.now() - t0) / 1000).toFixed(1) + 's');
  } catch (e) { console.log('FAIL', c.id, (e.stack || e.message).slice(0, 400)); }
}
