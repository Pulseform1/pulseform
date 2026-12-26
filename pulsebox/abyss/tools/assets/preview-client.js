import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
window.preview = async o => {
  const W = o.w || 1400, H = o.h || 900, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); document.body.appendChild(r.domElement);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = o.exposure || 1; r.shadowMap.enabled = true;
  const ktx = new KTX2Loader().setTranscoderPath('/node_modules/three/examples/jsm/libs/basis/').detectSupport(r), L = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  const pm = new THREE.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), .04).texture, items = [];
  for (const m of o.models) {
    const g = await L.loadAsync(m.url), nodes = [];
    if (m.whole || g.animations.length) nodes.push(g.scene);
    else { g.scene.updateMatrixWorld(true); const re = new RegExp(m.pick || '_LOD0$'); let k = g.scene.children.filter(c => re.test(c.name)); if (!k.length) k = g.scene.children; nodes.push(...k); }
    for (const n of nodes) items.push({ n, name: (m.name || '') + ' ' + n.name, g, m });
  }
  const cols = o.cols || Math.ceil(Math.sqrt(items.length * W / H)), rows = Math.ceil(items.length / cols), info = [];
  r.setScissorTest(true); r.setClearColor(o.bg ?? 0x8fa3b0);
  items.forEach((it, i) => {
    const s = new THREE.Scene(); s.environment = env; s.environmentIntensity = .7; const sun = new THREE.DirectionalLight(0xfff2dd, 3); sun.position.set(3, 5, 4); s.add(sun);
    const holder = new THREE.Group(); holder.add(it.n); s.add(holder); it.n.visible = true;
    if (it.m.anim) { const mx = new THREE.AnimationMixer(it.g.scene), a = it.g.animations.find(a => a.name === it.m.anim); if (a) { mx.clipAction(a).play(); mx.setTime(it.m.time ?? a.duration * .3); } else info.push('no anim ' + it.m.anim); }
    if (it.m.hide) it.n.traverse(c => { if (new RegExp(it.m.hide).test(c.name)) c.visible = false; });
    let tris = 0; it.n.traverse(c => { if (c.isMesh) { tris += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3; c.frustumCulled = false; if (o.wire) c.material = new THREE.MeshNormalMaterial({ wireframe: true }); } });
    holder.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(it.n, !!it.m.anim), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
    if (o.ground !== false) { const f = new THREE.Mesh(new THREE.CircleGeometry(sz.length() * .8, 48), new THREE.MeshStandardMaterial({ color: 0x9a9488, roughness: 1 })); f.rotation.x = -Math.PI / 2; f.position.set(c.x, b.min.y - .001 * sz.length(), c.z); s.add(f); }
    const vw = W / cols | 0, vh = H / rows | 0, x = (i % cols) * vw, y = H - (Math.floor(i / cols) + 1) * vh;
    const cam = new THREE.PerspectiveCamera(o.fov || 30, vw / vh, .001, 5000), R = sz.length() / 2 * (o.zoom || 1), hf = Math.min((o.fov || 30) / 2 * Math.PI / 180, Math.atan(Math.tan((o.fov || 30) / 2 * Math.PI / 180) * vw / vh)), d = R / Math.sin(hf), az = (it.m.az ?? o.az ?? 35) * Math.PI / 180, el = (it.m.el ?? o.el ?? 18) * Math.PI / 180;
    if (it.m.look) c.set(...it.m.look); const D = it.m.dist || d;
    cam.position.set(c.x + D * Math.sin(az) * Math.cos(el), c.y + D * Math.sin(el), c.z + D * Math.cos(az) * Math.cos(el)); cam.lookAt(c);
    r.setViewport(x, y, vw, vh); r.setScissor(x, y, vw, vh); r.render(s, cam);
    const l = document.createElement('div'); l.textContent = it.name.trim() + ' · ' + Math.round(tris) + ' tris · ' + sz.toArray().map(v => v.toFixed(2)).join('x'); l.style.cssText = `position:absolute;left:${x + 4}px;top:${H - y - vh + 2}px;font:11px sans-serif;color:#fff;text-shadow:0 0 3px #000`; document.body.appendChild(l);
    info.push(l.textContent);
  });
  return info;
};
