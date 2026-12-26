// Loading: models (glTF, meshopt, KTX2), ground texture arrays, sounds. Everything is cached and can be loaded in the background.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
export class Assets {
  constructor(renderer, base, max = 2048, lite = false) {
    this.lite = lite;
    this.base = base; this.max = max; this.cache = new Map(); this.done = 0; this.total = 0; this.onProgress = null; this.ktx = new KTX2Loader().setTranscoderPath(base + 'lib/basis/').setWorkerLimit(Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1))).detectSupport(renderer);
    this.gltf = new GLTFLoader().setKTX2Loader(this.ktx).setMeshoptDecoder(MeshoptDecoder); this.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  // small devices keep smaller textures: the top detail level is thrown away before it reaches the graphics card
  shrink(t) { const m = t?.mipmaps; if (!m || t.isCompressedArrayTexture) return t; while (m.length > 2 && m[0].width > this.max) m.shift(); t.image = { width: m[0].width, height: m[0].height }; return t; }
  track(p) { this.total++; return p.finally(() => { this.done++; this.onProgress?.(this.done, this.total); }); }
  model(id) { let p = this.cache.get(id); if (!p) { p = this.track(this.gltf.loadAsync(this.base + (this.lite ? 'lite/' : 'models/') + id + '.glb')).then(g => { g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) { for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = k === 'map' ? this.aniso : 2; if (this.max < 2048) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap']) if (m[k]) this.shrink(m[k]); } }); return g; }); this.cache.set(id, p); } return p; }
  async tex(path) { return this.track(this.ktx.loadAsync(this.base + path)); }
  // same-size compressed textures joined into one array texture
  async array(files, srgb) {
    const t = (await Promise.all(files.map(f => this.tex(f)))).map(x => this.shrink(x)), a = t[0], n = t.length, mips = a.mipmaps.map((m, i) => { const len = m.data.byteLength, d = new Uint8Array(len * n); t.forEach((x, k) => d.set(new Uint8Array(x.mipmaps[i].data.buffer, x.mipmaps[i].data.byteOffset, len), k * len)); return { data: d, width: m.width, height: m.height }; });
    const isC = a.isCompressedTexture; const r = isC ? new THREE.CompressedArrayTexture(mips, a.image.width, a.image.height, n, a.format, a.type) : new THREE.DataArrayTexture(mips[0].data, a.image.width, a.image.height, n); if (!isC) { r.format = a.format; r.type = a.type; r.generateMipmaps = true; }
    r.wrapS = r.wrapT = THREE.RepeatWrapping; r.minFilter = THREE.LinearMipmapLinearFilter; r.magFilter = THREE.LinearFilter; r.anisotropy = this.aniso; r.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; r.needsUpdate = true; t.forEach(x => x.dispose()); return r;
  }
  // layers: [number in the file name, name]
  async ground(list) { const f = (k, l) => l.map(([i, n]) => `ground/${i}_${n}_${k}.ktx2`); const [c, n] = await Promise.all([this.array(f('c', list), true), this.array(f('n', this.lite ? list.slice(0, 1) : list))]); return { c, n }; }
}
