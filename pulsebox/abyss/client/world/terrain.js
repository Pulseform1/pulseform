// The sea bed: a quadtree of tiles around the camera, built by workers, finest close by.
import * as THREE from 'three';
import { sea } from '../render/seamat.js'; import { tileIndex } from './terrain-build.js';
const N = 32, LEAF = 16, ROOT = 256;                       // cells per tile, smallest and largest tile in metres
export class Workers {
  constructor(make, n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 1))) { this.w = []; this.cb = new Map(); this.id = 0; this.busy = []; for (let i = 0; i < n; i++) { const w = make(); w.onmessage = e => { const f = this.cb.get(e.data.id); this.cb.delete(e.data.id); this.busy[i]--; f && f(e.data); }; w.onerror = e => console.error('worker', e.message); this.w.push(w); this.busy.push(0); } }
  run(m) { return new Promise(ok => { const id = ++this.id; this.cb.set(id, ok); let b = 0; for (let i = 1; i < this.w.length; i++) if (this.busy[i] < this.busy[b]) b = i; this.busy[b]++; this.w[b].postMessage({ ...m, id }); }); }
}
// layers of the texture arrays, in this order
export const GROUND = [[0, 'sand'], [2, 'shell'], [3, 'seabed'], [6, 'rock'], [7, 'reef']];
// rock seen from three sides, with growth on its top faces; shared by the sea bed, the crags and the stone gates
const ROCKS = /* glsl */`uniform highp sampler2DArray gC, gN;
vec3 rock(vec3 px, vec3 py, vec3 G, float nr, out vec3 m){ vec3 n = abs(G); vec2 u, x, y; if (n.y > max(n.x, n.z) * 1.15) { u = vW.xz; x = px.xz; y = py.xz; } else if (n.x > n.z) { u = vW.zy; x = px.zy; y = py.zy; } else { u = vW.xy; x = px.xy; y = py.xy; }
  const float s = .155; vec3 r = textureGrad(gC, vec3(u * s, 3.), x * s, y * s).rgb, b = textureGrad(gC, vec3(u * .031 + .4, 3.), x * .031, y * .031).rgb; r = mix(r, vec3(dot(r, vec3(.33))), .3) * (.35 + b.g * 2.1);
  r = mix(r, r * vec3(.78, .88, .50) * 1.1 + vec3(.012, .016, .004), smoothstep(.35, .85, G.y) * .75); r = mix(r, r * vec3(1.35, .74, .86), smoothstep(.30, .50, b.r) * .55 * smoothstep(-95., -30., vW.y));
  #ifdef GLOSS
    vec3 q = textureGrad(gN, vec3(u * s, 3.), x * s, y * s).xyz * 2. - 1.; m = vec3(q.xy * nr, q.z);
  #else
    m = vec3((r.g - .2) * nr, (b.g - .3) * nr, 1.);
  #endif
  return r; }`;
const TURN = 'vec3 t = normalize(cross(vec3(0., .01, 1.), G)), bt = cross(G, t); N = normalize(t * m.x - bt * m.y + G * max(m.z, .25));';
export const stoneMaterial = tex => sea({}, { name: 'stone', tint: 1, paint: 1, gloss: .12, uni: { gC: { value: tex.c }, gN: { value: tex.n } }, frag: { HEAD: ROCKS, BODY: `{ float nr = 1. - smoothstep(9., 34., length(vW - uCam)); vec3 m; alb = rock(dFdx(vW), dFdy(vW), G, nr, m) * vP.rgb * vC; ao = vP.r; ${TURN} }` } });
export function groundMaterial(tex) {
  return sea({}, { name: 'ground', gloss: .12, uni: { gC: { value: tex.c }, gN: { value: tex.n } }, vert: { HEAD: 'attribute vec4 mat; varying vec4 vM;', LAST: 'vM = mat;' }, frag: {
    HEAD: ROCKS + ' varying vec4 vM;',
    BODY: /* glsl */`{ vec2 p = vW.xz; vec3 px = dFdx(vW), py = dFdy(vW); float dist = length(vW - uCam), nr = 1. - smoothstep(7. * F[24].w, 26. * F[24].w, dist);
      vec3 a = texture(gC, vec3(p * .43, 0.)).rgb, b = texture(gC, vec3(p.yx * .057 + .3, 2.)).rgb; float lb = b.g * 1.7; alb = mix(a, a.ggg * vec3(1.02, 1., .93), .35) * (.52 + lb * .78);
      vec2 mx = smoothstep(vec2(.22, .372), vec2(.62, .628), vM.xy); float sand = 1. - max(mx.x, mx.y); vec3 m = vec3(0., 0., 1.);
      if (nr > .01) { m = texture(gN, vec3(p * .43, 0.)).xyz * 2. - 1.; m.xy *= .55 * nr; float f = dot(p, vec2(.83, .56)), w = f * 27. + sin(dot(p, vec2(-.9, 1.3))) * 1.6 + sin(dot(p, vec2(-3.1, 1.1)) + 2.) * .7 + b.r * 9., s = cos(w), k = nr * sand * (1. - vM.w * .92) * (1. - vM.z) * smoothstep(.24, .74, lb + (a.r - .4) * .5); m.xy += vec2(.83, .56) * s * .33 * k; alb *= 1. - .13 * k * (sin(w) * .5 + .5); }
      alb = mix(alb, alb * vec3(.42, .50, .30), vM.z * .8); alb = mix(alb, vec3(.215, .195, .165) * (.55 + lb * .8), vM.w * .85);
      if (mx.x > .02) { vec3 r = texture(gC, vec3(p * .19, 4.)).rgb, t = texture(gC, vec3(p.yx * .017 + .2, 1.)).rgb, f = texture(gC, vec3(p.yx * .62, 4.)).rgb; float l = dot(r, vec3(.33)) * .62 + dot(f, vec3(.33)) * .38, v = smoothstep(.30, .62, t.g), h = smoothstep(.12, .62, mx.x + (l - .3) * .9); vec3 c = mix(vec3(.105, .098, .070), vec3(.44, .40, .30), smoothstep(.10, .55, l)); c = mix(c, c * vec3(1.42, .80, .92), smoothstep(.45, .72, fract(l * 2.7 + t.r * 3.)) * .55); c = mix(c, c * vec3(.72, .92, .48), v * .7); alb = mix(alb, c, h); m = mix(m, vec3((l - .32) * 1.6, (f.r - .4) * 1.1, 1.), h * nr); }
      if (mx.y > .02) { vec3 q, r = rock(px, py, G, nr, q); float h = smoothstep(.18, .66, mx.y + (dot(r, vec3(.6)) - .22) * .8); alb = mix(alb, r, h); m = mix(m, q, h); }
      ${TURN} }` } });
}
export class Terrain {
  constructor(scene, workers, material, world) { this.world = world; this.w = workers; this.mat = material; this.tiles = new Map(); this.index = new THREE.BufferAttribute(tileIndex(N), 1); this.group = new THREE.Group(); scene.add(this.group); this.near = 1.5; this.range = 170; this.budget = 5; this.tick = 0; this.pend = 0; this.want = []; this.missing = 0; }
  node(x, z, s) { const k = s + ':' + x + ':' + z; let t = this.tiles.get(k); if (!t) { t = { k, x, z, s, seen: 0 }; this.tiles.set(k, t); } return t; }
  dist(t, c) { const y = t.hi === undefined ? 0 : Math.max(t.lo - c.y, 0, c.y - t.hi); return Math.hypot(Math.max(t.x - c.x, 0, c.x - t.x - t.s), Math.max(t.z - c.z, 0, c.z - t.z - t.s), y * .8); }
  visit(t, c) {
    t.seen = this.tick; const d = this.dist(t, c); if (d > this.range) return;
    if (t.s > LEAF && d < t.s * this.near) { const q = t.s / 2, l = [this.node(t.x, t.z, q), this.node(t.x + q, t.z, q), this.node(t.x, t.z + q, q), this.node(t.x + q, t.z + q, q)]; let ready = true; for (const n of l) { n.seen = this.tick; if (!n.mesh && this.dist(n, c) <= this.range) { ready = false; this.want.push(n); } } if (ready) { for (const n of l) this.visit(n, c); return; } }
    if (t.mesh) t.show = this.tick; else this.want.push(t);
  }
  update(c, all) {
    this.tick++; if (!all && this.tick % 6) return; this.want = []; const R = Math.ceil(this.range / ROOT), a = Math.floor(c.x / ROOT), b = Math.floor(c.z / ROOT); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) this.visit(this.node((a + i) * ROOT, (b + j) * ROOT, ROOT), c);
    for (const [k, t] of this.tiles) { if (t.mesh) t.mesh.visible = t.show === this.tick; if (this.tick - t.seen > 500 && !t.wait) { if (t.mesh) { this.group.remove(t.mesh); t.mesh.geometry.dispose(); } this.tiles.delete(k); } }
    const mid = t => Math.hypot(t.x + t.s / 2 - c.x, t.z + t.s / 2 - c.z), w = this.want.filter(t => !t.wait).sort((p, q) => q.s - p.s || mid(p) - mid(q)); this.missing = this.want.length; for (const t of w) { if (this.pend >= (all ? 64 : this.budget)) break; this.request(t); }
  }
  async request(t) {
    t.wait = true; this.pend++; const { x, z, s } = t, r = await this.w.run({ k: 'tile', x, z, size: s, n: N }); this.pend--; t.wait = false; t.lo = r.lo; t.hi = r.hi; if (this.tiles.get(t.k) !== t) return;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(r.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(r.N, 4, true)); g.setAttribute('mat', new THREE.BufferAttribute(r.G, 4, true)); g.setIndex(this.index); g.boundingBox = new THREE.Box3(new THREE.Vector3(-s / 2, r.lo - 3, -s / 2), new THREE.Vector3(s / 2, r.hi + 1, s / 2)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, this.mat); m.position.set(r.cx, 0, r.cz); m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = 10; t.mesh = m; this.group.add(m);
  }
  async fill(c) { for (let i = 0; i < 600; i++) { this.update(c, true); if (!this.missing && !this.pend) break; await new Promise(k => setTimeout(k, 12)); } }
}
