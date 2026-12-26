import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
window.view = async o => {
  const W = o.w || 1600, H = o.h || 1000, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); document.body.appendChild(r.domElement);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = o.exposure || 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const ktx = new KTX2Loader().setTranscoderPath('/node_modules/three/examples/jsm/libs/basis/').detectSupport(r), L = new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  const pm = new THREE.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), .04).texture, M = {}, info = [];
  for (const k in o.models) M[k] = await L.loadAsync(o.models[k]);
  const clips = o.anims ? (await L.loadAsync(o.anims)).animations : [], gear = o.gear ? (await L.loadAsync(o.gear)).scene : null;
  const vs = o.views, cols = o.cols || Math.ceil(Math.sqrt(vs.length * W / H)), rows = Math.ceil(vs.length / cols), vw = W / cols | 0, vh = H / rows | 0;
  r.setScissorTest(true); r.setClearColor(o.bg ?? 0x8fa3b0);
  const label = (t, x, y) => { const l = document.createElement('div'); l.textContent = t; l.style.cssText = `position:absolute;left:${x + 4}px;top:${y + 2}px;font:11px sans-serif;color:#fff;text-shadow:0 0 3px #000`; document.body.appendChild(l); };
  for (let i = 0; i < vs.length; i++) {
    const v = { ...o.def, ...vs[i] }, s = new THREE.Scene(); s.environment = env; s.environmentIntensity = o.env ?? .7;
    const sun = new THREE.DirectionalLight(0xfff2dd, o.sun ?? 3); sun.position.set(3, 5, 4); sun.castShadow = o.shadow !== false; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .01; Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: .1, far: 20 }); s.add(sun, sun.target);
    if (o.ground !== false) { const f = new THREE.Mesh(new THREE.CircleGeometry(12, 48), new THREE.MeshStandardMaterial({ color: 0x9a9488, roughness: 1 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f); if (o.grid) s.add(new THREE.GridHelper(4, 40, 0x444444, 0x777777)); }
    let tris = 0, eye = null, fpHead = null;
    for (const it of Array.isArray(v.m) ? v.m : [{ m: v.m, clip: v.clip, t: v.t, gear: v.gear }]) {
      const g = M[it.m], n = clone(g.scene); n.position.set(it.x || 0, it.y || 0, it.z || 0); n.rotation.y = (it.ry || 0) * Math.PI / 180; s.add(n);
      const lod = it.lod ?? v.lod ?? 0;
      n.traverse(c => { const a = /_LOD(\d)$/.exec(c.name); if (a && +a[1] !== lod) c.visible = false; if (v.hide && new RegExp(v.hide).test(c.name)) c.visible = false; });
      n.updateMatrixWorld(true); const head = n.getObjectByName('head');
      if (it.clip) { const src = [...g.animations, ...clips], a = src.find(a => a.name === it.clip); if (a) { const mx = new THREE.AnimationMixer(n); mx.clipAction(a).play(); mx.setTime(it.t ?? a.duration * .3); } else info.push('no clip ' + it.clip); }
      n.updateMatrixWorld(true);
      if ((it.gear || v.gear) && gear) for (const p of gear.children) { const m = /^gear_\w+?_(head|foot_l|foot_r)$/.exec(p.name); if (m) { const b = n.getObjectByName(m[1]); if (b) b.add(p.clone(true)); } }
      if (it.props || v.props) for (const k of ['grip_l', 'grip_r']) { const a = n.getObjectByName(k); if (a) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(.012, .016, .5, 12).translate(0, .15, 0), new THREE.MeshStandardMaterial({ color: k === 'grip_l' ? 0x3377cc : 0xcc4433 })), z = new THREE.Mesh(new THREE.BoxGeometry(.012, .012, .12).translate(0, 0, .06), new THREE.MeshStandardMaterial({ color: 0xffcc33 })); a.add(rod, z); } }
      if (v.fp && head) { const e = new THREE.Vector3(...(v.eye || o.eye?.[it.m] || [0, .1, .1])); eye = head.localToWorld(e); fpHead = head; }
      n.traverse(c => { if (c.isMesh) { c.castShadow = c.receiveShadow = true; c.frustumCulled = false; let q = c, vis = true; while (q) { if (!q.visible) vis = false; q = q.parent; } if (vis) tris += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3; if (v.wire) c.material = new THREE.MeshNormalMaterial({ wireframe: true, side: 2 }); if (v.clay) c.material = new THREE.MeshStandardMaterial({ color: 0xb0a8a0, roughness: .8, side: 2 }); if (v.flat) c.material = new THREE.MeshNormalMaterial({ flatShading: true, side: 2 }); if (v.albedo) c.material = new THREE.MeshBasicMaterial({ map: c.material.map, alphaTest: c.material.alphaTest, side: c.material.side, transparent: c.material.transparent }); if (v.skel) c.material = new THREE.MeshStandardMaterial({ color: 0x9999aa, transparent: true, opacity: .35, depthWrite: false }); } });
      if (v.skel) { const h = new THREE.SkeletonHelper(n); h.material.depthTest = false; s.add(h); }
    }
    s.updateMatrixWorld(true);
    const cam = new THREE.PerspectiveCamera(v.fov || o.fov || 30, vw / vh, v.near || .02, 100), c = new THREE.Vector3(...(v.look || [0, .9, 0])), D = v.dist || 4, az = (v.az ?? 20) * Math.PI / 180, el = (v.el ?? 6) * Math.PI / 180;
    if (v.fp && eye) { fpHead.scale.setScalar(1e-4); s.updateMatrixWorld(true); cam.fov = v.fov || 75; cam.updateProjectionMatrix(); cam.position.copy(eye); cam.rotation.set((v.pitch ?? -20) * Math.PI / 180, Math.PI + (v.yaw || 0) * Math.PI / 180, 0, 'YXZ'); }
    else { cam.position.set(c.x + D * Math.sin(az) * Math.cos(el), c.y + D * Math.sin(el), c.z + D * Math.cos(az) * Math.cos(el)); cam.lookAt(c); }
    const x = (i % cols) * vw, y = Math.floor(i / cols) * vh;
    r.setViewport(x, H - y - vh, vw, vh); r.setScissor(x, H - y - vh, vw, vh); r.render(s, cam); r.render(s, cam);
    const t = (v.label || (typeof v.m === 'string' ? v.m : '')) + ' ' + (v.clip || '') + ' ' + (v.t ?? '') + ' · ' + Math.round(tris) + ' tris'; label(t, x, y); if (o.verbose) info.push(t);
  }
  return info;
};
