// The ground: a quadtree of tiles around the camera, built by workers, plus the height windows the sea shader reads.
import * as THREE from 'three';
import { U } from '../render/uniforms.js';
import { patch } from '../render/materials.js';
import { tileIndex } from './terrain-build.js';
const N = 32, LEAF = 16, ROOT = 4096;                       // cells per tile, smallest and largest tile in metres

export class Workers {
  constructor(make, n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1))) { this.w = []; this.cb = new Map(); this.id = 0; this.busy = []; for (let i = 0; i < n; i++) { const w = make(); w.onmessage = e => { const f = this.cb.get(e.data.id); this.cb.delete(e.data.id); this.busy[i]--; f && f(e.data); }; w.onerror = e => console.error('worker', e.message); this.w.push(w); this.busy.push(0); } }
  get load() { return this.busy.reduce((a, b) => a + b, 0); }
  run(m) { return new Promise(ok => { const id = ++this.id; this.cb.set(id, ok); let b = 0; for (let i = 1; i < this.w.length; i++) if (this.busy[i] < this.busy[b]) b = i; this.busy[b]++; this.w[b].postMessage({ ...m, id }); }); }
}

export function groundMaterial(tex) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); m.defines = { ...m.defines, USE_UV: '' };
  patch(m, { noHash: false, uniforms: { gC: { value: tex.c }, gN: { value: tex.n }, gO: { value: tex.o }, uTrack: U.uTrack || { value: null } },
    vertHead: 'attribute vec4 mat; varying vec4 vMat; varying vec3 vGn;', vertWorld: 'vMat = mat; vGn = normal;',
    fragHead: `uniform highp sampler2DArray gC, gN, gO; varying vec4 vMat; varying vec3 vGn; vec3 gNorm; float gAO, gRough;
      struct Lay { vec4 c; vec3 n; vec3 o; };
      Lay lay(vec2 p, float i, float s){ Lay l; vec2 u = p * s; l.c = texture(gC, vec3(u, i)); l.n = texture(gN, vec3(u, i)).xyz * 2. - 1.; l.o = texture(gO, vec3(u, i)).xyz; return l; }
      Lay lay2(vec2 p, float i, float s){ Lay a = lay(p, i, s), b = lay(p.yx * vec2(1., -1.) + 7.3, i, s * .27); a.c = mix(a.c, b.c, .42); b.n.xy = vec2(-b.n.y, b.n.x); a.n = normalize(mix(a.n, b.n, .38)); a.o = mix(a.o, b.o, .4); return a; }
      void put(inout vec4 c, inout vec3 n, inout vec3 o, Lay l, float w){ float h = clamp((w * 1.9 - .45 + (l.o.z - .5) * .8 * (1. - abs(w * 2. - 1.) * .6)), 0., 1.); h = mix(h, w, .35) * step(.004, w); h = clamp(h, 0., 1.); c = mix(c, l.c, h); n = normalize(mix(n, l.n, h)); o = mix(o, l.o, h); }`,
    fragColor: `{ vec2 p = vWp.xz; float y = vWp.y, dist = distance(uCamPos, vWp); float n1 = vnoise(p * .11), n2 = vnoise(p * .37 + 5.), n3 = vnoise(p * .021);
      Lay l = lay2(p, 0., .55); vec4 c = l.c; vec3 n = l.n, o = l.o;
      float dune = smoothstep(.55, 1.2, y + n1 * .5) * smoothstep(.25, .7, n3 + n1 * .3); if (dune > .01) put(c, n, o, lay2(p, 1., .22), dune * .8);
      float strand = smoothstep(.12, .0, abs(y - .62 - (n1 - .5) * .32 - n3 * .25)) * smoothstep(.3, .75, n2) + smoothstep(-.1, -.7, y) * smoothstep(-3.4, -1.2, y) * smoothstep(.45, .8, n1) * .7; if (strand > .01) put(c, n, o, lay2(p, 2., .7), clamp(strand, 0., .85));
      float bed = smoothstep(-.5, -1.6, y); if (bed > .01) { Lay b = lay(p, 3., .16); Lay b2 = lay(p.yx, 3., .043); b.c = mix(b.c, b2.c, .5); b.c = mix(b.c, c, .45); b.n = normalize(vec3(b.n.xy * 1.3 + n.xy * .8, b.n.z)); put(c, n, o, b, bed * .9); }
      c.rgb *= .88 + .24 * n3 + .08 * (n1 - .5);
      if (vMat.x > .01) { float g = smoothstep(.35, .7, n1 * .6 + n3 * .5); put(c, n, o, lay2(p, 5., .42), vMat.x); if (g > .01) put(c, n, o, lay2(p, 4., .36), vMat.x * g); }
      if (vMat.z > .01) c.rgb = mix(c.rgb, c.rgb * vec3(.42, .56, .36), vMat.z * .75);
      if (vMat.y > .01) { Lay r = lay2(p, 7., .3); vec3 al = mix(vec3(.62, .55, .42), mix(vec3(.62, .42, .50), vec3(.42, .52, .34), n2), .55); r.c.rgb = r.c.rgb * mix(vec3(1.), al * 1.7, smoothstep(-.6, -2.5, y)); put(c, n, o, r, vMat.y); }
      if (vMat.w > .01) { vec3 bw = pow(abs(normalize(vGn)), vec3(4.)); bw /= bw.x + bw.y + bw.z; float rs = .15; Lay a = lay(vWp.zy, 6., rs), b = lay(vWp.xz, 6., rs), d = lay(vWp.xy, 6., rs); Lay r; r.c = a.c * bw.x + b.c * bw.y + d.c * bw.z; { vec3 q = vWp.yzx * .043 + 3.1; vec4 m = texture(gC, vec3(q.xy, 6.)) * bw.z + texture(gC, vec3(q.yz, 6.)) * bw.y + texture(gC, vec3(q.xz, 6.)) * bw.x; r.c = mix(r.c, m, mix(.35, .8, smoothstep(12., 90., dist))); } r.o = a.o * bw.x + b.o * bw.y + d.o * bw.z; r.n = normalize(a.n * bw.x + b.n * bw.y + d.n * bw.z); r.c.rgb *= .62 + .4 * vnoise(vWp.xz * .3 + vWp.y) + .3 * vnoise(vWp.xz * .05 + vWp.y * .2); float bd = vnoise(vec2(y * .85 + vnoise(vWp.xz * .09) * 4., 3.7)) * .6 + vnoise(vec2(y * 2.9 + vnoise(vWp.xz * .2) * 3., 8.1)) * .4; float rn = vnoise(vec2((vWp.x + vWp.z * .8) * .55, y * .06 + 5.)); r.c.rgb *= (.66 + .62 * bd) * mix(1., .55, smoothstep(.52, .82, rn) * smoothstep(2., 5., y)); float gm = vnoise(vWp.xz * .17 + 9.) * .6 + vnoise(vWp.xz * .9 + y * .4) * .4 + (1. - vMat.w) * .55; r.c.rgb = mix(r.c.rgb, mix(vec3(.10, .13, .055), vec3(.13, .115, .06), n2), smoothstep(.50, .78, gm) * smoothstep(2.2, 5., y) * .85); r.c.rgb = mix(r.c.rgb, r.c.rgb * vec3(.62, .60, .56), smoothstep(1.6, -.2, y + n1)); put(c, n, o, r, vMat.w); }
      float far = smoothstep(180., 900., dist); n = normalize(mix(n, vec3(0., 0., 1.), far * .8));
      diffuseColor.rgb = c.rgb; gNorm = n; gAO = o.x; gRough = o.y; }`,
    fragRough: 'roughnessFactor = clamp(gRough * 1.02, .35, 1.);',
    fragNormal: '{ vec3 wn = normalize(vGn); vec3 t = normalize(cross(vec3(0., 0., 1.), wn)); vec3 bt = cross(wn, t); vec3 w = normalize(t * gNorm.x + bt * -gNorm.y + wn * max(gNorm.z, .05)); normal = normalize((viewMatrix * vec4(w, 0.)).xyz); }',
    fragLight: 'reflectedLight.indirectDiffuse *= gAO; reflectedLight.indirectSpecular *= gAO;' });
  return m;
}

export class Terrain {
  constructor(scene, workers, material, world) {
    this.scene = scene; this.world = world; this.range = 7000; this.islandRange = 7000; this.want = []; this.w = workers; this.mat = material; this.tiles = new Map(); this.index = new THREE.BufferAttribute(tileIndex(N), 1); this.group = new THREE.Group(); scene.add(this.group); this.near = 1.7; this.budget = 6; this.tick = 0; this.pend = 0;
    const T = n => { const t = new THREE.DataTexture(new Uint16Array(n * n * 4), n, n, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }; this.hNear = T(512); this.hFar = T(512); U.uHeight.value = this.hNear; U.uFarH.value = this.hFar; U.uHeightWin.value.set(0, 0, 1024, 0); U.uFarWin.value.set(0, 0, 16384, 0); this.hBusy = false;
  }
  async windows(x, z, force) {
    const n = U.uHeightWin.value, f = U.uFarWin.value; if (this.hBusy) return; const a = Math.round(x / 64) * 64, b = Math.round(z / 64) * 64;
    if (force || n.w < .5 || Math.max(Math.abs(x - n.x), Math.abs(z - n.y)) > 190) { this.hBusy = true; const r = await this.w.run({ k: 'window', x: a, z: b, size: 1024, n: 512 }); this.hNear.image.data = r.d; this.hNear.needsUpdate = true; n.set(a, b, 1024, 1); this.hBusy = false; }
    else if (f.w < .5 || Math.max(Math.abs(x - f.x), Math.abs(z - f.y)) > 3000) { this.hBusy = true; const c = Math.round(x / 1024) * 1024, d = Math.round(z / 1024) * 1024; const r = await this.w.run({ k: 'window', x: c, z: d, size: 16384, n: 512 }); this.hFar.image.data = r.d; this.hFar.needsUpdate = true; f.set(c, d, 16384, 1); this.hBusy = false; }
  }
  key(x, z, s) { return s + ':' + x + ':' + z; }
  node(x, z, s) { const k = this.key(x, z, s); let t = this.tiles.get(k); if (!t) { t = { k, x, z, s, seen: 0 }; this.tiles.set(k, t); } return t; }
  // under the visible part of the sea: known only for small tiles, whose samples cannot miss an island
  hidden(t, cam) { if (t.hi === undefined || t.s > 256) return false; const d = Math.hypot(Math.max(t.x - cam.x, 0, cam.x - t.x - t.s), Math.max(t.z - cam.z, 0, cam.z - t.z - t.s)); return t.hi < -30 && d > 110 + Math.max(0, -cam.y) * .5 || t.hi < -70 && cam.y > t.hi + 90; }
  split(t, cam) {
    if (t.s <= LEAF) return false; const d = Math.hypot(Math.max(t.x - cam.x, 0, cam.x - t.x - t.s), Math.max(t.z - cam.z, 0, cam.z - t.z - t.s), Math.max(0, cam.y) * .5); if (d < t.s * this.near) return true;
    if (t.s > 256 && d < this.islandRange) { const lim = d < 2600 ? 256 : 512; if (t.s > lim) for (const I of this.isl) { const e = I.r * 1.25, dx = Math.max(t.x - I.x, 0, I.x - t.x - t.s), dz = Math.max(t.z - I.z, 0, I.z - t.z - t.s); if (dx * dx + dz * dz < e * e) return true; } } return false;
  }
  visit(t, cam) {
    t.seen = this.tick;
    if (this.split(t, cam)) {
      const q = t.s / 2, c = [this.node(t.x, t.z, q), this.node(t.x + q, t.z, q), this.node(t.x, t.z + q, q), this.node(t.x + q, t.z + q, q)]; let ready = true;
      for (const n of c) { n.seen = this.tick; if (n.hi === undefined || (!n.mesh && !this.hidden(n, cam))) { ready = false; this.want.push(n); } }
      if (ready) { for (const n of c) this.visit(n, cam); return; }
    }
    if (this.hidden(t, cam)) return; if (t.mesh) t.show = this.tick; else this.want.push(t);
  }
  update(cam, all) {
    this.windows(cam.x, cam.z); this.tick++; if (!all && this.tick % 5) return; this.want = []; if (!this.isl || Math.hypot(cam.x - this.ix, cam.z - this.iz) > 500) { this.isl = this.world.islands(cam.x, cam.z, 9000); this.ix = cam.x; this.iz = cam.z; }
    const R = Math.ceil(this.range / ROOT), a = Math.floor(cam.x / ROOT), b = Math.floor(cam.z / ROOT); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) this.visit(this.node((a + i) * ROOT, (b + j) * ROOT, ROOT), cam);
    for (const [k, t] of this.tiles) { if (t.mesh) t.mesh.visible = t.show === this.tick; if (this.tick - t.seen > 400 && !t.wait) { if (t.mesh) { this.group.remove(t.mesh); t.mesh.geometry.dispose(); } this.tiles.delete(k); } }
    const w = this.want.filter(t => !t.wait).sort((p, q) => q.s - p.s || Math.hypot(p.x + p.s / 2 - cam.x, p.z + p.s / 2 - cam.z) - Math.hypot(q.x + q.s / 2 - cam.x, q.z + q.s / 2 - cam.z)); this.missing = this.want.length;
    for (const t of w) { if (this.pend >= (all ? 64 : this.budget)) break; this.request(t); }
  }
  async request(t) {
    t.wait = true; this.pend++; const { x, z, s } = t, r = await this.w.run({ k: 'tile', x, z, size: s, n: N }); this.pend--; t.wait = false; t.lo = r.lo; t.hi = r.hi; if (this.tiles.get(t.k) !== t) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(r.N, 4, true)); g.setAttribute('mat', new THREE.BufferAttribute(r.G, 4, true)); g.setIndex(this.index); g.boundingBox = new THREE.Box3(new THREE.Vector3(-s / 2, r.lo - 3, -s / 2), new THREE.Vector3(s / 2, r.hi + 1, s / 2)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, this.mat); m.position.set(r.cx, 0, r.cz); m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = s <= 128 && r.hi > 1; m.visible = false; t.mesh = m; this.group.add(m);
  }
  async fill(cam) { await Promise.all([this.windows(cam.x, cam.z, true)]); await this.windows(cam.x, cam.z); for (let i = 0; i < 600; i++) { this.update(cam, true); if (!this.missing && !this.pend) break; await new Promise(k => setTimeout(k, 12)); } }
}
