// The lab: renderer, camera, lights, physics world, room, decorations, lab features, liquid tank,
// pooled particles and the list of dynamic objects (with a hard cap so the lab can never fill up and freeze).
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { LABS } from './data/labs.js';

export const ROOM = { x: 8, z: 4.6, h: 9 };          // half width, half depth, height (metres)
export const TANK = { x0: 3.6, x1: 7.7, z0: -2.6, z1: 2.6, h: 2.1, fill: 1.8 };
export const GROUP = { WORLD: 1, BOLT: 2, PROP: 4, CREATURE: 8 };
const QUALITY = {
  low: { dpr: 0.75, shadows: false, particles: 160, maxObjects: 40, antialias: false },
  medium: { dpr: 1, shadows: true, shadowSize: 1024, particles: 360, maxObjects: 65, antialias: true },
  high: { dpr: 2, shadows: true, shadowSize: 2048, particles: 700, maxObjects: 90, antialias: true },
};
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.55, metalness: o.metal ?? 0.05, emissive: o.emissive || 0x000000, emissiveIntensity: o.ei ?? 1, transparent: o.opacity != null, opacity: o.opacity ?? 1, flatShading: !!o.flat, side: o.side || THREE.FrontSide });
function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 4; return t;
}

export class World {
  constructor(canvas, quality) {
    this.canvas = canvas; this.events = [];
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 200);
    this.camPos = new THREE.Vector3(0, 4.3, 13); this.camLook = new THREE.Vector3(0, 3, 0); this.camera.position.copy(this.camPos);
    this.shake = 0; this.flip = 0; this.distort = 0;
    this.physics = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
    this.physics.broadphase = new CANNON.SAPBroadphase(this.physics);
    this.physics.solver.iterations = 12; this.physics.allowSleep = false;
    this.physics.defaultContactMaterial.friction = 0.4; this.physics.defaultContactMaterial.restitution = 0.25;
    this.baseGravity = new CANNON.Vec3(0, -9.82, 0); this.labGravity = 1;
    this.floorMat = new CANNON.Material({ friction: 0.9, restitution: 0.9 });
    this.wallMat = new CANNON.Material({ friction: 0.4, restitution: 0.9 });
    this.matCache = new Map();
    this.objects = []; this.timeScale = 1; this.time = 0;
    this.setQuality(quality, true);
    this.buildLights(); this.buildRoom(); this.buildParticles(); this.buildTank();
  }
  material(fric = 0.4, rest = 0.3) { const k = fric + ':' + rest; if (!this.matCache.has(k)) this.matCache.set(k, new CANNON.Material({ friction: fric, restitution: rest })); return this.matCache.get(k); }
  emit(type, data) { this.events.push({ type, ...data }); }

  setQuality(name, first) {
    this.qname = QUALITY[name] ? name : 'medium'; this.q = QUALITY[this.qname];
    if (!first) { this.renderer.dispose(); }
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: this.q.antialias, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = this.q.shadows; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (this.sun) { this.sun.castShadow = this.q.shadows; this.sun.shadow.mapSize.set(this.q.shadowSize || 512, this.q.shadowSize || 512); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } }
    this.pixel = 1; this.resize();
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.q.dpr) * this.pixel);
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    // keep the whole room in view on tall phone screens
    const portrait = this.portrait = h > w; this.camera.fov = portrait ? 62 : 48; this.camPos.set(0, portrait ? 4.6 : 4.3, portrait ? 13.5 : 13);
    this.camera.updateProjectionMatrix();
  }
  buildLights() {
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.9); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.2); this.sun.position.set(-5, 12, 8);
    this.sun.castShadow = this.q.shadows; this.sun.shadow.mapSize.set(this.q.shadowSize || 512, this.q.shadowSize || 512);
    Object.assign(this.sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -3, near: 1, far: 40 }); this.sun.shadow.bias = -0.0008; this.sun.shadow.radius = 3;
    this.scene.add(this.sun); this.scene.add(this.sun.target);
    this.fill = new THREE.PointLight(0xffffff, 18, 30); this.fill.position.set(4, 7, 3); this.scene.add(this.fill);
  }
  // static physics walls + floor; the visible room is rebuilt for each lab
  buildRoom() {
    const W = ROOM, add = (shape, pos, quat, m) => { const b = new CANNON.Body({ mass: 0, material: m, collisionFilterGroup: GROUP.WORLD }); b.addShape(shape); b.position.set(...pos); if (quat) b.quaternion.setFromEuler(...quat); this.physics.addBody(b); return b; };
    this.floorBody = add(new CANNON.Plane(), [0, 0, 0], [-Math.PI / 2, 0, 0], this.floorMat);
    add(new CANNON.Plane(), [0, W.h, 0], [Math.PI / 2, 0, 0], this.wallMat);
    add(new CANNON.Plane(), [-W.x, 0, 0], [0, Math.PI / 2, 0], this.wallMat);
    add(new CANNON.Plane(), [W.x, 0, 0], [0, -Math.PI / 2, 0], this.wallMat);
    add(new CANNON.Plane(), [0, 0, -W.z], [0, 0, 0], this.wallMat);
    add(new CANNON.Plane(), [0, 0, W.z], [0, Math.PI, 0], this.wallMat);   // invisible front glass
    this.roomGroup = new THREE.Group(); this.scene.add(this.roomGroup);
  }
  setLab(id, opts = {}) {
    const L = LABS.find(l => l.id === id) || LABS[0]; this.lab = L;
    for (const f of this.features || []) f.dispose && f.dispose();
    this.features = [];
    this.roomGroup.clear();
    const g = this.roomGroup, W = ROOM;
    const floorTex = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = L.floor; c.fillRect(0, 0, w, h);
      if (L.checker) { c.fillStyle = L.floor2; c.fillRect(0, 0, w / 2, h / 2); c.fillRect(w / 2, h / 2, w / 2, h / 2); }
      else { c.strokeStyle = L.floor2; c.lineWidth = 6; c.strokeRect(0, 0, w, h); c.fillStyle = L.floor2; for (let i = 0; i < 40; i++) c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    }, [8, 4.6]);
    const wallTex = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = L.wall; c.fillRect(0, 0, w, h); c.fillStyle = L.wall2; c.fillRect(0, h * 0.72, w, h * 0.28);
      c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4);
      c.fillStyle = 'rgba(0,0,0,0.2)'; for (const [x, y] of [[14, 14], [w - 14, 14], [14, h - 14], [w - 14, h - 14]]) { c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); }
      c.fillStyle = L.accent; c.fillRect(0, h * 0.7, w, 6);
    }, [5, 2]);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W.x * 2, W.z * 2 + 6), new THREE.MeshStandardMaterial({ map: floorTex, roughness: L.neon ? 0.25 : 0.75, metalness: 0.05 }));
    floor.rotation.x = -Math.PI / 2; floor.position.z = 3; floor.receiveShadow = true; g.add(floor); this.floorMesh = floor;
    const wallM = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8 });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(W.x * 2, W.h), wallM); back.position.set(0, W.h / 2, -W.z); back.receiveShadow = true; g.add(back);
    for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.PlaneGeometry(W.z * 2 + 6, W.h), wallM); side.position.set(s * W.x, W.h / 2, 3); side.rotation.y = -s * Math.PI / 2; side.receiveShadow = true; g.add(side); }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W.x * 2, W.z * 2 + 6), mat(L.wall2)); ceil.position.set(0, W.h, 3); ceil.rotation.x = Math.PI / 2; g.add(ceil);
    // trim and ceiling lamps
    const trim = new THREE.Mesh(new THREE.BoxGeometry(W.x * 2, 0.18, 0.2), mat(L.accent, { emissive: L.neon ? L.accent : 0, ei: 0.8 })); trim.position.set(0, 0.09, -W.z + 0.1); g.add(trim);
    for (const x of [-4.5, 0, 4.5]) { const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.7), mat('#ffffff', { emissive: L.light, ei: 1.4 })); lamp.position.set(x, W.h - 0.08, -1); g.add(lamp); }
    this.decorate(L);
    // lighting and fog
    this.hemi.color.set(L.light); this.hemi.groundColor.set(L.floor2); this.hemi.intensity = 0.55 + L.amb;
    this.sun.color.set(L.light); this.fill.color.set(L.accent); this.fill.intensity = L.neon ? 40 : 14;
    this.scene.background = new THREE.Color(L.fog); this.scene.fog = new THREE.Fog(L.fog, 22, 48);
    this.floorBase = { fric: (L.fric ?? 0.9), rest: 0.9 };
    this.floorMat.friction = this.floorBase.fric; this.floorMat.restitution = this.floorBase.rest;
    this.labGravity = L.gravity ?? 1;
    this.buildFeature(L.feature);
    this.tankGroup && (this.tankGroup.visible = !!opts.tank);
  }
  // decorations: built from simple shapes so every lab looks different without any image files
  decorate(L) {
    const g = this.roomGroup, W = ROOM, M = (geo, color, pos, o = {}) => { const m = new THREE.Mesh(geo, mat(color, o)); m.position.set(...pos); if (o.rot) m.rotation.set(...o.rot); m.castShadow = !o.noShadow; m.receiveShadow = true; g.add(m); return m; };
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (r, h, s = 16) => new THREE.CylinderGeometry(r, r, h, s);
    const shelf = (x, y, n, colors) => { M(B(2.4, 0.1, 0.6), '#5a4632', [x, y, -W.z + 0.32]); for (let i = 0; i < n; i++) { const c = colors[i % colors.length]; M(C(0.12, 0.35 + (i % 3) * 0.1), c, [x - 1 + i * 0.5, y + 0.25, -W.z + 0.32], { opacity: 0.8, emissive: c, ei: 0.25 }); } };
    const screen = (x, y, w, h, color) => { M(B(w + 0.15, h + 0.15, 0.12), '#263238', [x, y, -W.z + 0.07]); M(B(w, h, 0.04), color, [x, y, -W.z + 0.15], { emissive: color, ei: 0.9 }); };
    const pipe = (y, color) => M(C(0.14, W.x * 2, 12), color, [0, y, -W.z + 0.25], { rot: [0, 0, Math.PI / 2], metal: 0.6, rough: 0.35 });
    const crate = (x, z, s, color) => M(B(s, s, s), color, [x, s / 2, z]);
    const win = (x, y, kind) => {
      const tex = canvasTex(256, 160, (c, w, h) => {
        if (kind === 'stars' || kind === 'earth') { c.fillStyle = '#05060f'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
          if (kind === 'earth') { const gr = c.createRadialGradient(170, 70, 5, 170, 80, 40); gr.addColorStop(0, '#6ab0ff'); gr.addColorStop(1, '#1a4aa0'); c.fillStyle = gr; c.beginPath(); c.arc(170, 80, 38, 0, 7); c.fill(); c.fillStyle = '#3fae5a'; c.beginPath(); c.arc(160, 70, 12, 0, 7); c.fill(); } }
        else { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a8ac8'); gr.addColorStop(1, '#063a5a'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
          for (let i = 0; i < 6; i++) { c.fillStyle = ['#ff8c1a', '#ffe02e', '#ff4f8b'][i % 3]; const fx = Math.random() * w, fy = 20 + Math.random() * (h - 40); c.beginPath(); c.ellipse(fx, fy, 12, 6, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(fx + 10, fy); c.lineTo(fx + 20, fy - 6); c.lineTo(fx + 20, fy + 6); c.fill(); }
          c.fillStyle = 'rgba(255,255,255,0.4)'; for (let i = 0; i < 25; i++) { c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 3, 0, 7); c.fill(); } }
      });
      M(B(4.2, 2.7, 0.2), '#455a64', [x, y, -W.z + 0.06], { metal: 0.6 });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.4), new THREE.MeshBasicMaterial({ map: tex })); p.position.set(x, y, -W.z + 0.17); g.add(p);
    };
    const neonLine = (y, color) => M(B(W.x * 2, 0.06, 0.06), color, [0, y, -W.z + 0.12], { emissive: color, ei: 2, noShadow: true });
    switch (L.decor) {
      case 'abandoned': shelf(-5, 3, 4, ['#7cff6b', '#ff8c1a', '#3ec7ff']); screen(-1, 5.4, 2, 1.2, '#2a6b4a'); pipe(7.6, '#7a6a5a'); crate(-6.6, -3.4, 1, '#7a5a3a'); crate(-5.5, -3.6, 0.7, '#6a4a2a');
        for (let i = 0; i < 6; i++) M(C(0.05, 2 + Math.random() * 2, 6), '#3a6a2a', [-7.8, 6 - i * 0.5, -4.3 + i * 0.6], { rot: [0.3, 0, 0.2] }); break;
      case 'bunker': for (let i = 0; i < 5; i++) M(new THREE.CapsuleGeometry(0.3, 0.7, 4, 8), '#8a7a5a', [-7 + i * 0.75, 0.3, -3.6], { rot: [0, 0, Math.PI / 2] }); M(new THREE.SphereGeometry(0.25, 12, 8), '#ff3d3d', [0, 8.2, -W.z + 0.3], { emissive: '#ff3d3d', ei: 2 }); screen(-3, 5, 2.4, 1.3, '#3aff6a'); pipe(6.8, '#5a5446'); break;
      case 'toys': for (let i = 0; i < 8; i++) crate(-7 + (i % 4) * 0.8, -3.8 + Math.floor(i / 4) * 0.8, 0.6, ['#ff4f4f', '#3ec7ff', '#ffe02e', '#5fd38d'][i % 4]); shelf(-1.5, 4, 5, ['#ff4f8b', '#3ec7ff', '#ffe02e']); M(new THREE.TorusGeometry(0.6, 0.15, 10, 24), '#ff8c1a', [-4.5, 6, -W.z + 0.3]); break;
      case 'space': win(-2, 5.2, L.window); win(3.2, 5.2, L.window); neonLine(2.4, L.accent); M(C(0.6, 1.2), '#cfd8dc', [-6.8, 0.6, -3.5], { metal: 0.6 }); break;
      case 'frozen': for (let i = 0; i < 14; i++) M(new THREE.ConeGeometry(0.12, 0.6 + Math.random() * 0.6, 6), '#e0f6ff', [-7.5 + i * 1.1, ROOM.h - 0.4, -W.z + 0.3], { rot: [Math.PI, 0, 0], opacity: 0.85 });
        for (let i = 0; i < 4; i++) M(B(0.9, 0.9, 0.9), '#bfe8ff', [-6.8 + i * 0.4, 0.45 + (i % 2) * 0.9, -3.8], { opacity: 0.7, rough: 0.1 }); screen(0, 5.2, 2.2, 1.2, '#2979ff'); break;
      case 'underwater': win(-3, 5, 'ocean'); win(2, 5, 'ocean'); for (let i = 0; i < 6; i++) M(new THREE.SphereGeometry(0.15 + Math.random() * 0.2, 10, 8), '#ffffff', [-7 + Math.random() * 3, 0.2 + i * 1.3, -4.2], { opacity: 0.4, noShadow: true }); M(C(0.4, 1.5, 6), '#ff8a65', [-6.8, 0.75, -3.6]); break;
      case 'medieval': for (const x of [-6.5, -5.6]) M(C(0.45, 1, 14), '#7a5030', [x, 0.5, -3.6]); M(B(1.4, 1.2, 0.8), '#5a5a5a', [-3.5, 0.6, -3.9]); M(new THREE.ConeGeometry(0.25, 0.6, 8), '#ff8c1a', [-3.5, 1.5, -3.9], { emissive: '#ff6a00', ei: 2 });
        for (const x of [-4, 4]) { M(C(0.06, 0.6, 6), '#5a3a20', [x, 5.2, -W.z + 0.3]); M(new THREE.SphereGeometry(0.16, 8, 6), '#ffb02e', [x, 5.6, -W.z + 0.3], { emissive: '#ff8c1a', ei: 2 }); } break;
      case 'kitchen': M(B(5, 1.6, 1), '#ffffff', [-5.4, 0.8, -4]); M(B(5, 0.12, 1.1), '#e53935', [-5.4, 1.66, -4]); M(B(1.2, 1.4, 0.2), '#263238', [-5.4, 0.8, -3.45]); shelf(-1, 4.5, 4, ['#e53935', '#ffe02e', '#5fd38d']); M(C(0.5, 0.5), '#cfd8dc', [-6.3, 1.95, -4], { metal: 0.7 }); break;
      case 'arena': for (let r = 0; r < 4; r++) M(B(W.x * 2, 0.4, 0.8), r % 2 ? '#1e3a8a' : '#2a4aa0', [0, 0.2 + r * 0.6, -W.z + 0.4 - r * 0.01], { noShadow: true }); neonLine(3.2, '#ff7a1a'); screen(0, 7, 3, 1.4, '#ff7a1a'); break;
      case 'warehouse': for (let i = 0; i < 3; i++) { M(B(0.12, 4, 0.8), '#ff8c1a', [-7 + i * 2.2, 2, -3.9]); for (let j = 0; j < 3; j++) M(B(2, 0.1, 0.8), '#455a64', [-6 + i * 2.2 - 0.1, 0.4 + j * 1.6, -3.9]); }
        for (let i = 0; i < 5; i++) crate(-6.5 + i * 0.9, -3.9, 0.7, '#c9925a'); pipe(7.8, '#ffd23f'); break;
      case 'arcade': for (let i = 0; i < 4; i++) { const x = -7 + i * 1.3, col = ['#ff4ad0', '#4af0ff', '#ffe02e', '#7cff6b'][i]; M(B(1, 2.2, 0.8), '#1a1030', [x, 1.1, -3.9]); M(B(0.8, 0.6, 0.05), col, [x, 1.6, -3.48], { emissive: col, ei: 1.6 }); }
        neonLine(4.5, '#ff4ad0'); neonLine(5.2, '#4af0ff'); break;
      case 'moon': win(-2, 5.2, 'earth'); M(new THREE.SphereGeometry(1.2, 16, 10, 0, 7, 0, 1.6), '#cfd8dc', [-6.2, 0, -3.4], { metal: 0.5 }); neonLine(2.2, '#ff3d3d'); break;
      case 'secret': screen(-4, 5, 2.4, 1.4, '#7cff6b'); screen(0, 5.6, 2.4, 1.4, '#7cff6b'); screen(4, 5, 2.4, 1.4, '#3ec7ff'); neonLine(2.5, '#7cff6b'); M(C(0.5, 2.6), '#7cff6b', [-6.8, 1.3, -3.6], { opacity: 0.5, emissive: '#7cff6b', ei: 0.8 }); break;
      case 'future': neonLine(1.5, '#ff4f8b'); neonLine(6.5, '#3ec7ff'); for (let i = 0; i < 3; i++) M(new THREE.TorusGeometry(0.7, 0.06, 8, 32), '#3ec7ff', [-5 + i * 5, 4.2, -W.z + 0.2], { emissive: '#3ec7ff', ei: 1.5 }); break;
    }
  }
  // each lab has one interactive feature
  buildFeature(kind) {
    const g = this.roomGroup, add = f => { this.features.push(f); return f; };
    const staticBody = (shape, pos, m = this.wallMat, quat) => { const b = new CANNON.Body({ mass: 0, material: m, collisionFilterGroup: GROUP.WORLD }); b.addShape(shape); b.position.set(...pos); if (quat) b.quaternion.setFromEuler(...quat); this.physics.addBody(b); return b; };
    const M = (geo, color, pos, o) => { const m = new THREE.Mesh(geo, mat(color, o)); m.position.set(...pos); m.castShadow = true; g.add(m); return m; };
    switch (kind) {
      case 'hoop': { const y = 5.4, x = -4.2, z = -ROOM.z + 1.1;
        M(new THREE.BoxGeometry(2, 1.3, 0.1), '#ffffff', [x, y + 0.7, -ROOM.z + 0.3]); const ring = M(new THREE.TorusGeometry(0.55, 0.05, 8, 24), '#ff5722', [x, y, z]); ring.rotation.x = Math.PI / 2;
        const bodies = [staticBody(new CANNON.Box(new CANNON.Vec3(1, 0.65, 0.05)), [x, y + 0.7, -ROOM.z + 0.3])];
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; bodies.push(staticBody(new CANNON.Sphere(0.06), [x + Math.cos(a) * 0.55, y, z + Math.sin(a) * 0.55])); }
        const net = M(new THREE.CylinderGeometry(0.55, 0.35, 0.6, 12, 1, true), '#ffffff', [x, y - 0.3, z], { opacity: 0.5, side: THREE.DoubleSide });
        add({ type: 'hoop', x, y, z, r: 0.5, bodies, cool: 0, update: (dt, w, bolt) => { },
          dispose: () => bodies.forEach(b => this.physics.removeBody(b)) }); break; }
      case 'bell': { const m = M(new THREE.CylinderGeometry(0.25, 0.6, 0.8, 16), '#d4af37', [5.5, 6.5, -ROOM.z + 0.7], { metal: 0.9, rough: 0.2 }); const b = staticBody(new CANNON.Sphere(0.55), [5.5, 6.5, -ROOM.z + 0.7]);
        add({ type: 'bell', body: b, mesh: m, dispose: () => this.physics.removeBody(b) }); break; }
      case 'bumperwall': { const bodies = [], meshes = [];
        for (const [x, y] of [[-7.6, 2.5], [-7.6, 5.5], [7.6, 4]]) { meshes.push(M(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 20), '#ff4f8b', [x, y, -1], { emissive: '#ff4f8b', ei: 0.4 })); meshes.at(-1).rotation.z = Math.PI / 2; bodies.push(staticBody(new CANNON.Sphere(0.5), [x, y, -1])); }
        add({ type: 'bumper', bodies, meshes, power: 9, dispose: () => bodies.forEach(b => this.physics.removeBody(b)) }); break; }
      case 'lowg': { const m = M(new THREE.CylinderGeometry(1.2, 1.2, ROOM.h, 24, 1, true), '#00e5ff', [-5.5, ROOM.h / 2, -1.5], { opacity: 0.12, side: THREE.DoubleSide, emissive: '#00e5ff', ei: 0.6 }); m.castShadow = false;
        add({ type: 'zone', x: -5.5, z: -1.5, r: 1.2, lift: 0.85, mesh: m }); break; }
      case 'slide': { const q = [0, 0, -0.45]; const m = M(new THREE.BoxGeometry(4.5, 0.3, 2.4), '#bfe8ff', [-5.6, 1.6, -2.6], { opacity: 0.85, rough: 0.05 }); m.rotation.z = -0.45;
        const b = staticBody(new CANNON.Box(new CANNON.Vec3(2.25, 0.15, 1.2)), [-5.6, 1.6, -2.6], this.material(0.01, 0.1), q); add({ type: 'static', body: b, dispose: () => this.physics.removeBody(b) }); break; }
      case 'bubblevent': { const m = M(new THREE.CylinderGeometry(0.7, 0.8, 0.2, 20), '#455a64', [-5.5, 0.1, 0]); add({ type: 'vent', x: -5.5, z: 0, r: 0.8, lift: 1.6, mesh: m }); break; }
      case 'anvil': { const m = M(new THREE.BoxGeometry(1.1, 0.6, 0.6), '#37474f', [-6, 0.6, -3.2], { metal: 0.8 }); M(new THREE.BoxGeometry(0.6, 0.6, 0.5), '#455a64', [-6, 0.3, -3.2]);
        const b = staticBody(new CANNON.Box(new CANNON.Vec3(0.55, 0.45, 0.3)), [-6, 0.45, -3.2]); add({ type: 'target', body: b, mesh: m, sound: 'clank', dispose: () => this.physics.removeBody(b) }); break; }
      case 'toaster': { const m = M(new THREE.BoxGeometry(1.6, 0.9, 1), '#cfd8dc', [-5.6, 0.45, -2.5], { metal: 0.8, rough: 0.2 }); const b = staticBody(new CANNON.Box(new CANNON.Vec3(0.8, 0.45, 0.5)), [-5.6, 0.45, -2.5]);
        add({ type: 'pad', body: b, mesh: m, power: 13, sound: 'spring', dispose: () => this.physics.removeBody(b) }); break; }
      case 'conveyorfloor': { const m = M(new THREE.BoxGeometry(6, 0.06, 2), '#263238', [-3.5, 0.03, -2.8]); add({ type: 'belt', x0: -6.5, x1: -0.5, z0: -3.8, z1: -1.8, speed: -3, mesh: m }); break; }
      case 'teleporter': { const a = M(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 24), '#7cff6b', [-6.2, 0.04, -2], { emissive: '#7cff6b', ei: 1 }), b = M(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 24), '#7cff6b', [-2.2, 0.04, -3], { emissive: '#7cff6b', ei: 1 });
        add({ type: 'tele', a: [-6.2, -2], b: [-2.2, -3], meshes: [a, b], cool: 0 }); break; }
      case 'bounceplate': { const m = M(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 24), '#ff4f8b', [-5.4, 0.06, -1.5], { emissive: '#ff4f8b', ei: 0.6 }); const b = staticBody(new CANNON.Cylinder(0.9, 0.9, 0.12, 16), [-5.4, 0.06, -1.5]);
        add({ type: 'pad', body: b, mesh: m, power: 12, sound: 'boing', dispose: () => this.physics.removeBody(b) }); break; }
    }
  }
  // liquid tank: glass walls are always solid only while a liquid is switched on
  buildTank() {
    const T = TANK, g = this.tankGroup = new THREE.Group(); g.visible = false; this.scene.add(g);
    const glass = new THREE.MeshPhysicalMaterial({ color: '#dff6ff', roughness: 0.05, transmission: 0, transparent: true, opacity: 0.18, side: THREE.DoubleSide });
    const w = T.x1 - T.x0, d = T.z1 - T.z0, cx = (T.x0 + T.x1) / 2, cz = (T.z0 + T.z1) / 2;
    for (const [sx, sz, px, pz] of [[w, 0.08, cx, T.z0], [w, 0.08, cx, T.z1], [0.08, d, T.x0, cz], [0.08, d, T.x1, cz]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, T.h, sz), glass); m.position.set(px, T.h / 2, pz); g.add(m); }
    const rimMat = mat('#455a64', { metal: 0.6 }); // an open metal frame around the top edge
    for (const [sx, sz, px, pz] of [[w + 0.2, 0.2, cx, T.z0], [w + 0.2, 0.2, cx, T.z1], [0.2, d + 0.2, T.x0, cz], [0.2, d + 0.2, T.x1, cz]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.12, sz), rimMat); r.position.set(px, T.h, pz); r.castShadow = true; g.add(r); }
    this.liquidMat = new THREE.MeshStandardMaterial({ color: '#3ec7ff', transparent: true, opacity: 0.55, roughness: 0.15, metalness: 0.1 });
    this.liquid = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 1, d - 0.1, 24, 1, 12), this.liquidMat); this.liquid.position.set(cx, T.fill / 2, cz); this.liquid.scale.y = T.fill; g.add(this.liquid);
    this.liquidBase = this.liquid.geometry.attributes.position.array.slice();
    this.tankBodies = [];
    for (const [sx, sz, px, pz] of [[w, 0.08, cx, T.z0], [w, 0.08, cx, T.z1], [0.08, d, T.x0, cz], [0.08, d, T.x1, cz]]) {
      const b = new CANNON.Body({ mass: 0, material: this.wallMat, collisionFilterGroup: GROUP.WORLD }); b.addShape(new CANNON.Box(new CANNON.Vec3(sx / 2, T.h / 2, sz / 2))); b.position.set(px, T.h / 2, pz); this.tankBodies.push(b);
    }
  }
  showTank(on) {
    if (this.tankGroup.visible === on) return; this.tankGroup.visible = on;
    for (const b of this.tankBodies) on ? this.physics.addBody(b) : this.physics.removeBody(b);
  }
  inTank(p) { const T = TANK; return this.tankGroup.visible && p.x > T.x0 && p.x < T.x1 && p.z > T.z0 && p.z < T.z1 && p.y < T.fill; }

  // ---------- particles: one instanced mesh of little boxes and one of spheres ----------
  buildParticles() {
    const N = 900; this.parts = [];
    const mk = geo => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true, opacity: 0.95 }), N); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.castShadow = false; this.scene.add(m);
      m.setColorAt(0, new THREE.Color()); return m; };
    this.pBox = mk(new THREE.BoxGeometry(1, 1, 0.3)); this.pBall = mk(new THREE.IcosahedronGeometry(0.6, 1));
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(); this._c = new THREE.Color();
  }
  particle(o) {
    if (this.parts.length >= this.q.particles) this.parts.shift();
    this.parts.push({ x: o.x, y: o.y, z: o.z ?? 0, vx: o.vx ?? 0, vy: o.vy ?? 0, vz: o.vz ?? 0, life: o.life ?? 1, max: o.life ?? 1, size: o.size ?? 0.1, color: o.color || '#ffffff', g: o.g ?? 1, drag: o.drag ?? 0.5, ball: !!o.ball, spin: (Math.random() - 0.5) * 12, rx: Math.random() * 6, ry: Math.random() * 6, grow: o.grow ?? 0, world: o.world !== false });
  }
  burst(x, y, z, colors, n = 16, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = Math.random() * Math.PI - Math.PI / 2, s = (o.speed ?? 5) * (0.4 + Math.random() * 0.8); this.particle({ x, y, z, vx: Math.cos(a) * Math.cos(e) * s, vy: Math.sin(e) * s + (o.up ?? 2), vz: Math.sin(a) * Math.cos(e) * s, life: (o.life ?? 0.9) * (0.6 + Math.random() * 0.6), size: o.size ?? 0.12, color: colors[i % colors.length], g: o.g ?? 1, ball: o.ball, drag: o.drag ?? 0.8 }); } }
  updateParticles(dt) {
    const gv = this.physics.gravity, out = [this.pBox, this.pBall], counts = [0, 0];
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.life -= dt; if (p.life <= 0) { this.parts.splice(i, 1); continue; }
      p.vx += gv.x * p.g * dt; p.vy += gv.y * p.g * dt; p.vz += gv.z * p.g * dt;
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.spin * dt; p.ry += p.spin * 0.7 * dt;
      if (p.y < 0.03 && p.vy < 0) { p.y = 0.03; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; }
    }
    for (const p of this.parts) {
      const im = out[p.ball ? 1 : 0], n = counts[p.ball ? 1 : 0]++;
      const s = p.size * (p.grow ? 1 + p.grow * (1 - p.life / p.max) : Math.min(1, p.life / p.max * 3));
      this._q.setFromEuler(this._e.set(p.rx, p.ry, 0)); this._s.set(s, s, s); this._m.compose(new THREE.Vector3(p.x, p.y, p.z), this._q, this._s);
      im.setMatrixAt(n, this._m); im.setColorAt(n, this._c.set(p.color));
    }
    out.forEach((im, i) => { im.count = counts[i]; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });
  }

  // ---------- dynamic objects ----------
  addObject(obj) {
    // the oldest temporary object goes first when the lab is full
    while (this.objects.length >= this.q.maxObjects) { const old = this.objects.find(o => !o.keep) || this.objects[0]; this.removeObject(old); }
    this.objects.push(obj); this.physics.addBody(obj.body); this.scene.add(obj.mesh); obj.mesh.userData.obj = obj;
    obj.mesh.traverse(m => { if (m.isMesh) { m.castShadow = this.q.shadows; m.userData.obj = obj; } });
    return obj;
  }
  removeObject(obj) {
    const i = this.objects.indexOf(obj); if (i < 0) return; this.objects.splice(i, 1);
    this.physics.removeBody(obj.body); this.scene.remove(obj.mesh); obj.onRemove && obj.onRemove();
  }
  clearObjects(filter = () => true) { for (const o of [...this.objects]) if (filter(o)) this.removeObject(o); }
  syncObjects(dt) {
    for (const o of [...this.objects]) {
      if (o.life != null) { o.life -= dt; if (o.life <= 0) { o.pop && o.pop(); this.removeObject(o); continue; } }
      const b = o.body; o.mesh.position.copy(b.position); o.mesh.quaternion.copy(b.quaternion);
      if (Math.abs(b.position.x) > 30 || Math.abs(b.position.y) > 40 || Math.abs(b.position.z) > 30) { b.position.set(0, 6, 0); b.velocity.set(0, 0, 0); }
    }
  }
  // ---------- camera ----------
  updateCamera(dt, target) {
    const t = 1 - Math.exp(-dt * 2.2);
    const want = this.camPos.clone(), fx = this.portrait ? 0.75 : 0.35, cx = this.portrait ? 5 : 2.5; if (target) { want.x += THREE.MathUtils.clamp(target.x * fx, -cx, cx); }
    this.camera.position.lerp(want, t);
    const look = this.camLook.clone(); if (target) { look.x += THREE.MathUtils.clamp(target.x * (this.portrait ? 0.8 : 0.4), -(cx + 0.5), cx + 0.5); look.y += THREE.MathUtils.clamp((target.y - 2) * 0.25, -0.5, 1.5); }
    this._look = this._look ? this._look.lerp(look, t) : look; this.camera.lookAt(this._look);
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 3); this.camera.position.x += (Math.random() - 0.5) * this.shake * 0.4; this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.4; }
    this.camera.up.set(0, 1, 0); if (this.flip) { this.camera.rotation.z += Math.PI * this.flip; }
    if (this.distort) { this.camera.fov = (this.portrait ? 62 : 48) + Math.sin(this.time * 2) * 8 * this.distort; this.camera.updateProjectionMatrix(); this.camera.rotation.z += Math.sin(this.time * 1.3) * 0.06 * this.distort; }
  }
  render() { this.renderer.render(this.scene, this.camera); }
}
