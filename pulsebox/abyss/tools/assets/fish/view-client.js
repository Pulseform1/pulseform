import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
// a plain sky to reflect: pale horizon, blue top, bright sun patch, sea-green ground; under water: a bright ceiling over deep blue
function sky(sea) {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(50, 48, 32), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: sea ? `varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(vec3(.02,.09,.14),vec3(.10,.36,.46),smoothstep(-1.,.35,y));c=mix(c,vec3(.75,1.15,1.15),smoothstep(.45,1.,y));gl_FragColor=vec4(c,1.);}`
      : `varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(vec3(.86,.92,.97),vec3(.20,.42,.80),pow(clamp(y,0.,1.),.55));
      c=mix(c,vec3(.10,.20,.22)+.10*smoothstep(-.5,0.,y),smoothstep(.02,-.06,y));float cl=smoothstep(.45,.8,sin(n.x*7.+n.z*3.)*.5+.5)*smoothstep(.05,.3,y)*smoothstep(.9,.4,y);c+=.5*cl;
      c+=vec3(26.,23.,18.)*smoothstep(.985,.997,dot(n,normalize(vec3(.5,.78,.38))));gl_FragColor=vec4(c*1.15,1.);}` });
  s.add(new THREE.Mesh(g, m)); return s;
}
// geometry in metres with plain attributes, the way the game loads it: position, normal, uv, sway (four weights)
function plain(n) {
  const g = n.geometry, M = n.matrixWorld, N3 = new THREE.Matrix3().getNormalMatrix(M), out = new THREE.BufferGeometry(), v = new THREE.Vector3(), get = (a, k, f) => { const q = new Float32Array(a.count * k); for (let i = 0; i < a.count; i++) f(a, i, q); return new THREE.BufferAttribute(q, k); };
  out.setAttribute('position', get(g.attributes.position, 3, (a, i, q) => { v.fromBufferAttribute(a, i).applyMatrix4(M); q[i * 3] = v.x; q[i * 3 + 1] = v.y; q[i * 3 + 2] = v.z; }));
  out.setAttribute('normal', get(g.attributes.normal, 3, (a, i, q) => { v.fromBufferAttribute(a, i).applyMatrix3(N3).normalize(); q[i * 3] = v.x; q[i * 3 + 1] = v.y; q[i * 3 + 2] = v.z; }));
  out.setAttribute('uv', get(g.attributes.uv, 2, (a, i, q) => { q[i * 2] = a.getX(i); q[i * 2 + 1] = a.getY(i); }));
  if (g.attributes.color) out.setAttribute('sway', get(g.attributes.color, 4, (a, i, q) => { q[i * 4] = a.getX(i); q[i * 4 + 1] = a.getY(i); q[i * 4 + 2] = a.getZ(i); q[i * 4 + 3] = a.itemSize > 3 ? a.getW(i) : 1; }));
  out.setIndex(g.index); return out;
}
window.view = async o => {
  const W = o.w || 1500, H = o.h || 900, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); document.body.appendChild(r.domElement);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = o.exposure || (o.sea ? 1.25 : .95);
  const ktx = new KTX2Loader().setTranscoderPath('/node_modules/three/examples/jsm/libs/basis/').detectSupport(r), L = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  const env = new THREE.PMREMGenerator(r).fromScene(sky(o.sea), 0, .1, 100).texture, views = o.views || [[90, 0], [40, 14]], times = o.times || [null], jobs = [], info = [], re = new RegExp(o.pick || '_LOD' + (o.lod ?? 0) + '$');
  for (const it of o.items) {
    const g = await L.loadAsync(it.url); g.scene.updateMatrixWorld(true);
    const nodes = []; g.scene.traverse(n => { if (n.isMesh && (re.test(n.name) || re.test(n.parent?.name || ''))) nodes.push(n); });
    let tris = 0; const parts = [];
    for (const n of nodes) {
      tris += n.geometry.index.count / 3; const m = n.material.clone(), u = { t: { value: 0 }, k: { value: o.k ?? 1 } }; m.vertexColors = false; if (o.side !== undefined) m.side = o.side; if (o.plain) { m.map = null; m.color.set(0x9a9a9a); } if (o.nonormal) m.normalMap = null;
      if (o.wire) { m.map = m.normalMap = null; m.wireframe = true; m.color.set(0xffffff); }
      if (o.show || (it.move && o.times)) { m.customProgramCacheKey = () => it.name + (o.show || '');          // every model keeps its own movement
        m.onBeforeCompile = s => { s.uniforms.uT = u.t; s.uniforms.uK = u.k;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 sway; varying vec4 vSw; uniform float uT, uK;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvSw = sway; { vec3 p = transformed; float t = uT, k = uK; ${o.times && it.move ? it.move : ''} transformed = p; }`);
        if (o.show) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vSw;').replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb = vec3(vSw.${o.show});`); }; }
      const M = new THREE.Mesh(plain(n), m); M.frustumCulled = false; parts.push({ M, u });
    }
    const b = new THREE.Box3(); for (const p of parts) b.expandByObject(p.M);
    info.push(it.name + ': ' + nodes.map(n => n.name).join(',') + ' ' + tris + ' tris, size ' + b.getSize(new THREE.Vector3()).toArray().map(v => v.toFixed(3)).join(' x ') + (o.times && !it.move ? '  (no move)' : ''));
    for (const t of times) for (const v of views) jobs.push({ parts, v, b, t, name: it.name, tris });
  }
  const cols = o.cols || views.length, rows = Math.ceil(jobs.length / cols), vw = W / cols | 0, vh = H / rows | 0; r.setScissorTest(true);
  const bg = new THREE.Color(o.bg ?? (o.sea ? 0x1d6276 : 0x5d8796));
  jobs.forEach((j, i) => {
    const s = new THREE.Scene(); s.background = bg; s.environment = env; s.environmentIntensity = o.env ?? 1; const sun = new THREE.DirectionalLight(o.sea ? 0xd8fff6 : 0xfff0dc, o.sun ?? (o.sea ? 2.2 : 2.6)); if (o.sea) sun.position.set(.25, .95, .2); else sun.position.set(.5, .78, .38); s.add(sun, sun.target);
    for (const p of j.parts) { if (j.t !== null) p.u.t.value = j.t; s.add(p.M); }
    const [az, el, zoom = 1, look] = j.v, c = j.b.getCenter(new THREE.Vector3()), sz = j.b.getSize(new THREE.Vector3()), a = az * Math.PI / 180, e = el * Math.PI / 180, fov = o.fov || 24, asp = vw / vh;
    const right = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), to = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), up = to.clone().cross(right), ext = v => Math.abs(v.x) * sz.x + Math.abs(v.y) * sz.y + Math.abs(v.z) * sz.z;
    const need = Math.max(ext(up), ext(right) / asp) * 1.10 / zoom, d = need / 2 / Math.tan(fov / 2 * Math.PI / 180) + ext(to) * (look ? .12 : .3); if (look) { c.z = look[0]; c.y = look[1]; c.x = look[2] ?? c.x; }
    const cam = new THREE.PerspectiveCamera(fov, asp, Math.max(.001, d * .02), d * 8 + sz.length() * 2); cam.position.set(c.x + d * Math.sin(a) * Math.cos(e), c.y + d * Math.sin(e), c.z + d * Math.cos(a) * Math.cos(e)); if (Math.abs(el) > 80) cam.up.set(-Math.sin(a), 0, -Math.cos(a)).multiplyScalar(Math.sign(el)); cam.lookAt(c);
    const x = (i % cols) * vw, y = H - (Math.floor(i / cols) + 1) * vh; r.setViewport(x, y, vw, vh); r.setScissor(x, y, vw, vh); r.render(s, cam);
    if (i % (views.length * times.length) === 0 || o.labels) { const l = document.createElement('div'); l.textContent = j.name + ' ' + j.tris + (j.t !== null ? ' t=' + j.t : ''); l.style.cssText = `position:absolute;left:${x + 4}px;top:${H - y - vh + 2}px;font:12px sans-serif;color:#fff;text-shadow:0 0 3px #000`; document.body.appendChild(l); }
  });
  return info;
};
