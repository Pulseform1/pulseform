/* ---------- three.js setup, shared materials and a small kit for merged low-poly props ---------- */

const GFX = { r: null, w: 1, h: 1, dpr: 1, maxDpr: 1.5, frameMs: 16, slow: 0 };
const LIN = {};
function lin(hex) { let c = LIN[hex]; if (!c) { c = new THREE.Color(hex); c.convertSRGBToLinear(); LIN[hex] = c; } return c; }
const RIM = { uRim: { value: new THREE.Color(0, 0, 0) }, uRimPow: { value: 2.4 } };
const MAT = {};
function initMaterials() {
  MAT.lit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.08, flatShading: true });
  MAT.lit.onBeforeCompile = sh => {
    sh.uniforms.uRim = RIM.uRim; sh.uniforms.uRimPow = RIM.uRimPow;
    sh.fragmentShader = 'uniform vec3 uRim;\nuniform float uRimPow;\n' + sh.fragmentShader.replace('#include <dithering_fragment>',
      '#include <dithering_fragment>\n  float rimF = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));\n  gl_FragColor.rgb += uRim * pow(rimF, uRimPow);');
  };
  MAT.glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  MAT.add = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
}
function setRim(hex, k) { RIM.uRim.value.copy(lin(hex)).multiplyScalar(k == null ? 1 : k); }

/* shared primitive geometry, stripped to positions only (flat shading derives normals in the shader) */
const PRIMS = {};
function prim(n) {
  let g = PRIMS[n];
  if (g) return g;
  const T = THREE;
  switch (n) {
    case 'box': g = new T.BoxGeometry(1, 1, 1); break;
    case 'sph': g = new T.SphereGeometry(0.5, 10, 7); break;
    case 'sphl': g = new T.SphereGeometry(0.5, 7, 5); break;
    case 'hemi': g = new T.SphereGeometry(0.5, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2); break;
    case 'cyl': g = new T.CylinderGeometry(0.5, 0.5, 1, 8); break;
    case 'cylt': g = new T.CylinderGeometry(0.3, 0.5, 1, 8); break;
    case 'cone': g = new T.ConeGeometry(0.5, 1, 7); break;
    case 'cone4': g = new T.ConeGeometry(0.5, 1, 4); break;
    case 'ico': g = new T.IcosahedronGeometry(0.5, 0); break;
    case 'oct': g = new T.OctahedronGeometry(0.5, 0); break;
    case 'dod': g = new T.DodecahedronGeometry(0.5, 0); break;
    case 'tet': g = new T.TetrahedronGeometry(0.5, 0); break;
    case 'tor': g = new T.TorusGeometry(0.5, 0.08, 5, 18); break;
    case 'torh': g = new T.TorusGeometry(0.5, 0.1, 5, 10, Math.PI); break;
    case 'wedge': g = new T.CylinderGeometry(0.5, 0.5, 1, 3); break;
    case 'ring': g = new T.RingGeometry(0.4, 0.5, 28); break;
    case 'disc': g = new T.CircleGeometry(0.5, 20); break;
  }
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  PRIMS[n] = g;
  return g;
}
const UP_V = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
class Kit {
  constructor() { this.parts = { root: { pivot: new THREE.Vector3(), parent: null, items: [] } }; this.order = ['root']; }
  part(name, pivot, parent) {
    if (!this.parts[name]) this.order.push(name);
    this.parts[name] = { pivot: new THREE.Vector3(pivot[0], pivot[1], pivot[2]), parent: parent || 'root', items: [] };
    return name;
  }
  add(part, pr, col, p, s, r, kind) {
    const m = new THREE.Matrix4();
    if (r && r.isQuaternion) _q.copy(r);
    else { _e.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0); _q.setFromEuler(_e); }
    if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
    m.compose(_v.set(p[0], p[1], p[2]), _q, _s);
    (this.parts[part] || this.parts.root).items.push({ g: prim(pr), m, col, kind: kind || 'l' });
  }
}
function mergeItems(items, pivot, bb) {
  let n = 0;
  for (const it of items) n += it.g.attributes.position.count;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const it of items) {
    const pa = it.g.attributes.position, c = lin(it.col);
    for (let i = 0; i < pa.count; i++) {
      _v.fromBufferAttribute(pa, i).applyMatrix4(it.m);
      bb.expandByPoint(_v);
      _v.sub(pivot);
      pos[o] = _v.x; pos[o + 1] = _v.y; pos[o + 2] = _v.z;
      col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
      o += 3;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}
function kitToDef(kit) {
  const def = { parts: [], bb: new THREE.Box3(), verts: 0 };
  for (const name of kit.order) {
    const P = kit.parts[name], by = { l: [], g: [], a: [] }, geos = {};
    for (const it of P.items) by[it.kind].push(it);
    for (const k of ['l', 'g', 'a']) if (by[k].length) { geos[k] = mergeItems(by[k], P.pivot, def.bb); def.verts += geos[k].attributes.position.count; }
    def.parts.push({ name, pivot: P.pivot, parent: P.parent, geos });
  }
  return def;
}
function disposeDef(def) { for (const p of def.parts) for (const k in p.geos) p.geos[k].dispose(); }

let DOT_TEX = null;
function dotTexture() {
  if (DOT_TEX) return DOT_TEX;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  DOT_TEX = new THREE.CanvasTexture(cv);
  return DOT_TEX;
}

