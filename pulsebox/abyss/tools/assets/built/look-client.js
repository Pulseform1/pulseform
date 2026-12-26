import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
window.look = async o => {
  const W = o.w, H = o.h, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); document.body.appendChild(r.domElement);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = o.exposure || .8; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const ktx = new KTX2Loader().setTranscoderPath('/node_modules/three/examples/jsm/libs/basis/').detectSupport(r), L = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder), s = new THREE.Scene(), info = [];
  const sky = await new HDRLoader().loadAsync(o.sky); sky.mapping = THREE.EquirectangularReflectionMapping; s.environment = new THREE.PMREMGenerator(r).fromEquirectangular(sky).texture; s.environmentIntensity = o.env ?? 1.1; s.add(new THREE.HemisphereLight(0xbfd4e6, 0xb8a888, o.hemi ?? .7)); s.background = o.bg ? new THREE.Color(o.bg) : sky; s.backgroundIntensity = .8;
  const root = new THREE.Group(); s.add(root);
  for (const m of o.items) {
    const g = await L.loadAsync(m.url), re = new RegExp(m.show || '_LOD0$'), hold = new THREE.Group(); g.scene.updateMatrixWorld(true);
    for (const c of [...g.scene.children]) if (re.test(c.name) || (m.keep && new RegExp(m.keep).test(c.name))) { hold.add(c); if (m.names) info.push(c.name); }
    if (m.pose) for (const [n, e] of Object.entries(m.pose)) hold.getObjectByName(n)?.rotation.set(...e);
    if (m.points) for (const c of g.scene.children) if (!c.isMesh && !c.children.length && !/^(COL|OUT)/.test(c.name)) { const b = new THREE.Mesh(new THREE.SphereGeometry(m.points, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff00ff, depthTest: false })); b.position.copy(c.position); hold.add(b); info.push(c.name + ' ' + c.position.toArray().map(v => v.toFixed(2))); }
    if (m.col) for (const c of [...g.scene.children]) if (new RegExp(m.col === true ? '^COL' : m.col).test(c.name)) { hold.add(c); c.traverse(k => { if (k.isMesh) k.material = new THREE.MeshBasicMaterial({ color: 0xff3020, wireframe: true }); }); }
    let tris = 0; hold.traverse(c => { if (!c.isMesh) return; tris += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3; c.castShadow = c.receiveShadow = !c.material.wireframe;
      if (m.mask === 'palm' && c.geometry.attributes.color) c.material = Object.assign(c.material.clone(), { vertexColors: true, onBeforeCompile(sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.b;'); } });
      if (m.mask === 'data') c.material = new THREE.MeshBasicMaterial({ vertexColors: true, side: 2, map: c.material.map, alphaTest: c.material.alphaTest, onBeforeCompile: undefined }), c.material.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vColor.rgb;'); };
      if (m.mask === 'ao') c.material = new THREE.MeshBasicMaterial({ vertexColors: true, side: 2 });
      if (o.baked && c.material.aoMap?.channel === 1) { const q = c.material; const uv1 = !!c.geometry.attributes.uv1; c.material = new THREE.MeshBasicMaterial({ map: o.baked === 'light' ? null : q.map, aoMap: uv1 ? q.aoMap : null, vertexColors: !uv1 }); if (uv1) c.material.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', 'vec3 lm = texture2D( aoMap, vAoMapUv ).rgb; reflectedLight.indirectDiffuse *= 3. * lm * lm;'); }; }
      if (o.wire) c.material = new THREE.MeshNormalMaterial({ wireframe: true }); if (o.clay) c.material = new THREE.MeshStandardMaterial({ color: 0xbbbbbb, side: c.material.side }); });
    hold.position.set(...(m.at || [0, 0, 0])); hold.rotation.y = (m.ry || 0) * Math.PI / 180; root.add(hold); const b = new THREE.Box3().setFromObject(hold), z = b.getSize(new THREE.Vector3()); info.push((m.id || m.file) + ' ' + Math.round(tris) + ' tris ' + z.toArray().map(v => v.toFixed(2)).join('x'));
    if (m.copies) for (const [x, zz, ry, sc] of m.copies) { const k = hold.clone(); k.position.set(x, 0, zz); k.rotation.y = ry || 0; k.scale.setScalar(sc || 1); root.add(k); }
  }
  s.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(root), ce = bb.getCenter(new THREE.Vector3()), R = bb.getSize(new THREE.Vector3()).length() / 2;
  const sun = new THREE.DirectionalLight(0xfff0d8, o.sunI ?? 3.2); sun.position.copy(ce).addScaledVector(new THREE.Vector3(...(o.sun || [.55, .75, .4])).normalize(), R * 3); sun.target.position.copy(ce); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: .1, far: R * 6 }); sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = .01 * Math.min(1, R / 2); sun.shadow.bias = -.0004; s.add(sun, sun.target);
  for (const [x, y, z, c, i, d] of o.lights || []) { const l = new THREE.PointLight(c || 0xffd9a0, i ?? 6, d || 0, 2); l.position.set(x, y, z); s.add(l); }
  if (o.fog) s.fog = new THREE.FogExp2(o.fog[0], o.fog[1]);
  if (o.ground !== false) { const f = new THREE.Mesh(new THREE.CircleGeometry(Math.max(R * 6, 3), 64), new THREE.MeshStandardMaterial({ color: o.groundColor || 0xb9a98a, roughness: 1 })); f.rotation.x = -Math.PI / 2; f.position.set(ce.x, (o.ground ?? bb.min.y) - .001, ce.z); f.receiveShadow = true; s.add(f); }
  const V = o.views || [{}], cols = o.cols || Math.ceil(Math.sqrt(V.length)), rows = Math.ceil(V.length / cols), vw = W / cols | 0, vh = H / rows | 0; r.setScissorTest(true);
  V.forEach((v, i) => {
    const fov = v.fov || 35, cam = new THREE.PerspectiveCamera(fov, vw / vh, .02, 5000), at = v.at ? new THREE.Vector3(...v.at) : ce, hf = Math.min(fov / 2 * Math.PI / 180, Math.atan(Math.tan(fov / 2 * Math.PI / 180) * vw / vh));
    if (v.cam) cam.position.set(...v.cam); else { const az = (v.az ?? 35) * Math.PI / 180, el = (v.el ?? 18) * Math.PI / 180, d = v.dist || R / Math.sin(hf) * (v.zoom || 1); cam.position.set(at.x + d * Math.sin(az) * Math.cos(el), at.y + d * Math.sin(el), at.z + d * Math.cos(az) * Math.cos(el)); }
    cam.lookAt(at); const x = (i % cols) * vw, y = H - (Math.floor(i / cols) + 1) * vh; r.setViewport(x, y, vw, vh); r.setScissor(x, y, vw, vh); r.render(s, cam);
  });
  return info;
};
