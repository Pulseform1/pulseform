// The renderer: WebGL setup, quality presets, venue loading/unloading, and drawing the match state every frame.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { COURT } from '../data/rulesets.js';
import { buildCourt } from './court.js';
import { buildArena } from './arena.js';
import { buildPlayer, animatePlayer, disposePlayer } from './player-model.js';
import { basketballTexture } from './textures.js';
import { CameraRig } from './camera.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

// a light broadcast look: a touch more contrast and colour, and a soft vignette
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uVig: { value: 0.32 }, uSat: { value: 1.08 }, uCon: { value: 1.05 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uVig, uSat, uCon; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(vec3(l), col, uSat);
      col = (col - 0.5) * uCon + 0.5;
      vec2 d = vUv - 0.5; col *= 1.0 - uVig * smoothstep(0.35, 0.85, length(d * vec2(1.0, 0.85)) * 1.25);
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a); }`,
};

export const QUALITY = {
  low:    { id: 'low', label: 'Low', pixelRatio: 1, shadows: false, shadowSize: 512, crowd: 0.35, texSize: 512, lights: 1, detail: 0, antialias: false, bloom: false },
  medium: { id: 'medium', label: 'Medium', pixelRatio: 1.25, shadows: true, shadowSize: 1024, crowd: 0.6, texSize: 1024, lights: 1, detail: 1, antialias: true, bloom: true },
  high:   { id: 'high', label: 'High', pixelRatio: 1.6, shadows: true, shadowSize: 2048, crowd: 0.85, texSize: 1024, lights: 2, detail: 2, antialias: true, bloom: true },
  ultra:  { id: 'ultra', label: 'Ultra', pixelRatio: 2, shadows: true, shadowSize: 4096, crowd: 1, texSize: 2048, lights: 2, detail: 2, antialias: true, bloom: true },
};

export class GameRenderer {
  constructor(canvas, settings) {
    this.canvas = canvas;
    this.q = QUALITY[settings.quality] || QUALITY.medium;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: this.q.antialias, powerPreference: 'high-performance', stencil: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 400);
    this.rig = new CameraRig(this.camera);
    this.models = new Map();
    this.dynScale = 1; this.dynamic = settings.dynamicResolution !== false;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();
    this.scene.environment = this.envTex;
    // ball
    const bm = new THREE.MeshStandardMaterial({ map: basketballTexture(), roughness: 0.72 });
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(COURT.ballRadius, 24, 16), bm); this.ball.castShadow = true;
    this.scene.add(this.ball);
    // blob shadows (used when real shadows are off)
    const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
    this.blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    this.blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.ballBlob = new THREE.Mesh(this.blobGeo, this.blobMat); this.scene.add(this.ballBlob);
    // user marker ring and teammate "open" markers
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false }));
    this.scene.add(this.ring);
    // the opponent you're guarding on defense
    this.manRing = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.5, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff4d5e', transparent: true, opacity: 0.75, depthWrite: false }));
    this.scene.add(this.manRing);
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffd23f' }));
    this.scene.add(this.arrow);
    this.openMarks = [];
    // drill markers: glowing floor spots and training cones
    this.markers = []; this.markerGroup = new THREE.Group(); this.scene.add(this.markerGroup);
    this.markerGeo = { spot: new THREE.RingGeometry(0.45, 0.62, 40).rotateX(-Math.PI / 2), cone: new THREE.ConeGeometry(0.2, 0.5, 16).translate(0, 0.25, 0), base: new THREE.CylinderGeometry(0.26, 0.26, 0.03, 16) };
    this.blobSoft = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    // post-processing: bloom makes lights, LED boards and scoreboards glow (Medium and up)
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.45, 1.65);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.composer.addPass(new ShaderPass(GradeShader));
    this.applyQuality();
    this.resize();
    this.fps = 60;
  }
  applyQuality() {
    const q = this.q;
    this.renderer.shadowMap.enabled = q.shadows;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatio) * this.dynScale);
  }
  setQuality(id, dynamic) {
    const needVenue = this.q.id !== id;
    this.q = QUALITY[id] || this.q; if (dynamic !== undefined) this.dynamic = dynamic;
    this.dynScale = 1; this.applyQuality(); this.resize();
    return needVenue; // caller reloads the venue so crowd size / shadows match
  }
  resize() {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    if (this.composer) { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); }
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  loadVenue(courtDef, rules, home, away, opts = {}) {
    this.unloadVenue();
    this.court = buildCourt(rules, courtDef, this.q);
    this.arena = buildArena(courtDef, home, away, opts.practice ? { ...this.q, crowd: this.q.crowd * 0.12 } : this.q);
    this.scene.add(this.court.group, this.arena.group);
    this.scene.background = new THREE.Color(courtDef.sky || courtDef.walls?.color || '#111');
    this.scene.fog = courtDef.outdoor ? new THREE.Fog(courtDef.sky, 60, 180) : null;
    this.renderer.toneMappingExposure = courtDef.light.exposure || 1;
    this.scene.environmentIntensity = courtDef.outdoor ? 0.25 : 0.7;
    this.venue = courtDef;
  }
  unloadVenue() {
    if (this.court) { this.scene.remove(this.court.group); this.court.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && !o.material.map.userData.cached) o.material.map.dispose(); o.material.dispose(); } }); this.court = null; }
    if (this.arena) { this.scene.remove(this.arena.group); this.arena.dispose(); this.arena = null; }
    for (const [id, md] of this.models) { this.scene.remove(md.root); if (md.blob) this.scene.remove(md.blob); disposePlayer(md); }
    this.models.clear();
    for (const r of this.refs || []) { this.scene.remove(r.md.root, r.md.blob); disposePlayer(r.md); }
    this.refs = null;
    for (const o of this.openMarks) { this.scene.remove(o); o.geometry.dispose(); o.material.dispose(); } this.openMarks = [];
  }
  syncPlayers(m) {
    const ids = new Set(m.players.map(p => p.id));
    for (const [id, md] of this.models) if (!ids.has(id)) { this.scene.remove(md.root); if (md.blob) this.scene.remove(md.blob); disposePlayer(md); this.models.delete(id); }
    for (const p of m.players) if (!this.models.has(p.id)) {
      const team = m.teams[p.team].info;
      const md = buildPlayer(p.info, team, this.q.detail);
      md.root.traverse(o => { if (o.isMesh) o.castShadow = this.q.shadows; });
      // a soft contact shadow under every player grounds them (on top of real shadows when those are on)
      md.blob = new THREE.Mesh(this.blobGeo, this.q.shadows ? this.blobSoft : this.blobMat); md.blob.scale.setScalar(0.9); this.scene.add(md.blob);
      this.scene.add(md.root); this.models.set(p.id, md);
    }
  }
  render(m, dt, hud) {
    const t = m.time;
    this.syncPlayers(m);
    for (const p of m.players) {
      const md = this.models.get(p.id);
      md.root.position.set(p.x, p.y, p.z);
      md.root.rotation.y = p.facing;
      animatePlayer(md, p, m.ball, dt, t);
      if (md.blob) { md.blob.position.set(p.x, 0.01, p.z); md.blob.scale.setScalar(Math.max(0.4, 1 - p.y * 0.5)); }
    }
    this.updateRefs(m, dt, t);
    // ball
    const b = m.ball;
    this.ball.position.set(b.pos.x, b.pos.y, b.pos.z);
    const sp = Math.hypot(b.vel.x, b.vel.z);
    if (sp > 0.05) { const ax = new THREE.Vector3(b.vel.z, 0, -b.vel.x).normalize(); this.ball.rotateOnWorldAxis(ax, sp * dt / COURT.ballRadius); }
    else if (b.inFlight) this.ball.rotateX(-dt * 8);
    this.ballBlob.visible = !this.q.shadows; this.ballBlob.position.set(b.pos.x, 0.012, b.pos.z); this.ballBlob.scale.setScalar(Math.max(0.15, 0.4 - b.pos.y * 0.04));
    // user marker
    const u = m.players.find(p => p.id === m.userId);
    this.ring.visible = !!u && m.phase !== 'final';
    if (u) {
      this.ring.position.set(u.x, 0.015, u.z);
      const pulse = 1 + Math.sin(t * 6) * 0.06; this.ring.scale.setScalar(pulse);
      this.ring.material.color.set(m.ball.holder === u.id ? '#ffd23f' : '#5ee0ff');
      this.arrow.visible = true; this.arrow.position.set(u.x, u.info.height + 0.45 + u.y + Math.sin(t * 4) * 0.05, u.z); this.arrow.rotation.y += dt * 2;
    } else this.arrow.visible = false;
    let man = null;
    if (u && m.tai && m.possession >= 0 && m.possession !== u.team && m.phase === 'live') { const id = m.tai[u.team]?.guard?.[u.id]; man = id && m.players.find(p => p.id === id); }
    this.manRing.visible = !!man;
    if (man) { this.manRing.position.set(man.x, 0.014, man.z); this.manRing.scale.setScalar(1 + Math.sin(t * 4) * 0.05); }
    // teammates who are open / calling for the ball (contextual indicators)
    const mates = m.players.filter(p => p.team === m.userTeam && p.id !== m.userId && m.ball.holder === m.userId && p.ai.open);
    while (this.openMarks.length < mates.length) { const mk = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), new THREE.MeshBasicMaterial({ color: '#36f28a' })); this.scene.add(mk); this.openMarks.push(mk); }
    this.openMarks.forEach((mk, i) => { const p = mates[i]; mk.visible = !!p; if (p) { mk.position.set(p.x, p.info.height + 0.5 + Math.sin(t * 5 + i) * 0.05, p.z); mk.rotation.y += dt * 3; } });
    if (this.court) this.court.update(dt, b);
    if (this.arena) this.arena.update(dt, hud);
    const side = hud?.side ?? 1;
    this.rig.update(dt, m, u, side);
    if (this.q.bloom && this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
    // dynamic resolution: keep the frame rate up on weaker machines
    this.fps += ((1 / Math.max(dt, 1e-3)) - this.fps) * 0.05;
    if (this.dynamic) {
      this._dynT = (this._dynT || 0) + dt;
      if (this._dynT > 1.5) {
        this._dynT = 0;
        if (this.fps < 48 && this.dynScale > 0.6) { this.dynScale -= 0.1; this.applyQuality(); this.resize(); }
        else if (this.fps > 58 && this.dynScale < 1) { this.dynScale = Math.min(1, this.dynScale + 0.05); this.applyQuality(); this.resize(); }
      }
    }
  }
  // Three referees in striped shirts: lead on the baseline, trail and center on the sidelines, following the play.
  updateRefs(m, dt, t) {
    if (!m.players?.length || m.mode === 'practice' || !this.venue) return;
    if (!this.refs) {
      const skins = ['#e0ac7e', '#7d4e2d', '#c68a5d'], hair = ['bald', 'buzz', 'short'];
      this.refs = [0, 1, 2].map(i => {
        const md = buildPlayer({ name: '', number: '', height: 1.84 + i * 0.03, look: { skin: skins[i], hair: hair[i], hairColor: i === 2 ? '#8a8a8a' : '#1a1410', shoe: '#111' } }, { primary: '#111', secondary: '#ffffff', stripes: true }, this.q.detail);
        md.root.traverse(o => { if (o.isMesh) o.castShadow = this.q.shadows; });
        md.blob = new THREE.Mesh(this.blobGeo, this.q.shadows ? this.blobSoft : this.blobMat); md.blob.scale.setScalar(0.8);
        this.scene.add(md.root, md.blob);
        const ref = { md, x: [12, -6, 2][i], z: [0, 9.3, -9.3][i], facing: 0, p: { id: 'ref' + i, moveSpeed: 0, action: null, stance: false, y: 0, dribbleU: 0, dribbleHand: 1 } };
        return ref;
      });
    }
    const b = m.ball.pos, side = Math.sign(b.x) || 1;
    const targets = [
      { x: side * (COURT.halfL + 0.7), z: Math.max(-5, Math.min(5, -b.z * 0.4 + 2.5 * side)) },
      { x: Math.max(-COURT.halfL + 1, Math.min(COURT.halfL - 1, b.x - side * 5)), z: COURT.halfW + 0.75 },
      { x: Math.max(-COURT.halfL + 1, Math.min(COURT.halfL - 1, b.x * 0.85 + side * 1.5)), z: -COURT.halfW - 0.75 },
    ];
    this.refs.forEach((r, i) => {
      const tg = targets[i], dx = tg.x - r.x, dz = tg.z - r.z, d = Math.hypot(dx, dz);
      const sp = Math.min(5.5, d * 2.2), step = Math.min(d, sp * dt);
      if (d > 0.01) { r.x += dx / d * step; r.z += dz / d * step; }
      r.p.moveSpeed = dt > 0 ? (d > 0.15 ? sp : 0) : 0;
      const face = Math.atan2(b.x - r.x, b.z - r.z);
      r.facing += Math.atan2(Math.sin(face - r.facing), Math.cos(face - r.facing)) * Math.min(1, dt * 6);
      r.md.root.position.set(r.x, 0, r.z); r.md.root.rotation.y = r.facing;
      r.md.blob.position.set(r.x, 0.01, r.z);
      animatePlayer(r.md, r.p, m.ball, dt, t);
    });
  }
  // list: [{x, z, type: 'spot'|'cone', active, done}] (null clears)
  setMarkers(list) {
    list = list || [];
    while (this.markers.length < list.length) {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(this.markerGeo.spot, new THREE.MeshBasicMaterial({ color: '#36f28a', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
      const cone = new THREE.Mesh(this.markerGeo.cone, new THREE.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.5 }));
      const base = new THREE.Mesh(this.markerGeo.base, cone.material); cone.castShadow = true;
      g.add(ring, cone, base); this.markerGroup.add(g); this.markers.push({ g, ring, cone, base });
    }
    const t = performance.now() / 1000;
    this.markers.forEach((mk, i) => {
      const d = list[i]; mk.g.visible = !!d; if (!d) return;
      mk.g.position.set(d.x, 0.02, d.z);
      const isCone = d.type === 'cone';
      mk.cone.visible = mk.base.visible = isCone;
      mk.ring.visible = !isCone || d.active;
      mk.ring.material.color.set(d.active ? (isCone ? '#ffd23f' : '#36f28a') : '#ffffff');
      mk.ring.material.opacity = d.active ? 0.95 : 0.25;
      mk.ring.scale.setScalar(d.active ? 1 + Math.sin(t * 5) * 0.08 : 0.85);
      if (isCone) mk.cone.material.color.set(d.done ? '#3a3f45' : d.active ? '#ffb020' : '#ff7a1a');
    });
  }
  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: (v.x + 1) / 2 * this.canvas.clientWidth, y: (1 - v.y) / 2 * this.canvas.clientHeight, visible: v.z < 1 };
  }
}
