import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
// a plain outdoor sky to reflect: pale horizon, blue top, bright sun patch, sea-green ground
function sky() {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(50, 48, 32), m = new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(vec3(.86,.92,.97),vec3(.20,.42,.80),pow(clamp(y,0.,1.),.55));
      c=mix(c,vec3(.10,.20,.22)+.10*smoothstep(-.5,0.,y),smoothstep(.02,-.06,y));float cl=smoothstep(.45,.8,sin(n.x*7.+n.z*3.)*.5+.5)*smoothstep(.05,.3,y)*smoothstep(.9,.4,y);c+=.5*cl;
      c+=vec3(26.,23.,18.)*smoothstep(.985,.997,dot(n,normalize(vec3(.5,.78,.38))));gl_FragColor=vec4(c*1.15,1.);}` });
  s.add(new THREE.Mesh(g, m)); return s;
}
window.view = async o => {
  const W = o.w || 1500, H = o.h || 900, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); document.body.appendChild(r.domElement);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = o.exposure || .95;
  const ktx = new KTX2Loader().setTranscoderPath('/node_modules/three/examples/jsm/libs/basis/').detectSupport(r), L = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  const env = new THREE.PMREMGenerator(r).fromScene(sky(), 0, .1, 100).texture, views = o.views || [[90, 0], [40, 14]], jobs = [], info = [], re = new RegExp(o.pick || '_LOD' + (o.lod ?? 0) + '$');
  for (const it of o.items) {
    const g = await L.loadAsync(it.url); g.scene.updateMatrixWorld(true);
    const nodes = []; g.scene.traverse(n => { if (n.isMesh && (re.test(n.name) || re.test(n.parent?.name || ''))) nodes.push(n); });
    let tris = 0, mats = new Set(); for (const n of nodes) { tris += n.geometry.index.count / 3; const m = n.material = n.material.clone(); mats.add(m); m.vertexColors = false; 
      if (o.show) n.material = new THREE.ShaderMaterial({ side: 2, vertexShader: 'attribute vec3 color;varying vec3 c;void main(){c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(vec3(c.' + o.show + '),1.);}' });
      if (o.wire) n.material = new THREE.MeshNormalMaterial({ wireframe: true });
      if (o.bend) { const p = n.geometry.attributes.position, c = n.geometry.attributes.color, q = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { q[i * 3] = p.getX(i) + o.bend * c.getX(i) * Math.sin(p.getZ(i) * 5 + 1.2); q[i * 3 + 1] = p.getY(i); q[i * 3 + 2] = p.getZ(i); } n.geometry = n.geometry.clone(); n.geometry.setAttribute('position', new THREE.BufferAttribute(q, 3)); } }
    const b = new THREE.Box3(); for (const n of nodes) b.expandByObject(n);
    info.push(it.name + ': ' + nodes.map(n => n.name).join(',') + ' ' + tris + ' tris, size ' + b.getSize(new THREE.Vector3()).toArray().map(v => v.toFixed(3)).join(' x '));
    for (const v of views) jobs.push({ nodes, v, b, name: it.name, tris });
  }
  const cols = o.cols || views.length, rows = Math.ceil(jobs.length / cols), vw = W / cols | 0, vh = H / rows | 0; r.setScissorTest(true);
  const bg = new THREE.Color(o.bg ?? 0x5d8796);
  jobs.forEach((j, i) => {
    const s = new THREE.Scene(); s.background = bg; s.environment = env; s.environmentIntensity = o.env ?? 1; const sun = new THREE.DirectionalLight(0xfff0dc, o.sun ?? 2.6); sun.position.set(.5, .78, .38); s.add(sun, sun.target);
    for (const n of j.nodes) { const c = n.clone(); n.updateWorldMatrix(true, false); c.matrixAutoUpdate = false; c.matrix.copy(n.matrixWorld); c.frustumCulled = false; s.add(c); }
    const [az, el, zoom = 1, look, dx = 0] = j.v, c = j.b.getCenter(new THREE.Vector3()), sz = j.b.getSize(new THREE.Vector3()), a = az * Math.PI / 180, e = el * Math.PI / 180, fov = 24, asp = vw / vh;
    const right = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), wd = Math.abs(right.x) * sz.x + Math.abs(right.z) * sz.z, hg = Math.abs(Math.cos(e)) * sz.y + Math.abs(Math.sin(e)) * Math.max(sz.x, sz.z) * .7;
    const need = Math.max(hg, wd / asp) * 1.12 / zoom, d = need / 2 / Math.tan(fov / 2 * Math.PI / 180) + Math.max(sz.x, sz.z) * (look ? .1 : .2); if (look) { c.z = look[0]; c.y = look[1]; c.x = look[2] ?? c.x; }
    const cam = new THREE.PerspectiveCamera(fov, asp, .01, 100); cam.position.set(c.x + d * Math.sin(a) * Math.cos(e), c.y + d * Math.sin(e), c.z + d * Math.cos(a) * Math.cos(e)); cam.lookAt(c);
    const x = (i % cols) * vw, y = H - (Math.floor(i / cols) + 1) * vh; r.setViewport(x, y, vw, vh); r.setScissor(x, y, vw, vh); r.render(s, cam);
    if (i % views.length === 0 || o.labels) { const l = document.createElement('div'); l.textContent = j.name + ' ' + j.tris; l.style.cssText = `position:absolute;left:${x + 4}px;top:${H - y - vh + 2}px;font:12px sans-serif;color:#fff;text-shadow:0 0 3px #000`; document.body.appendChild(l); }
  });
  return info;
};
