// The Shades (Keep It Lit, from Lantern Keep): living shadow. makeShade() is the Guest's tall, starved body (src/guest.js)
// turned into darkness: a pitch-black velvet surface that only shows its shape at the edges of the light, wisps of black
// smoke coming off it, and two pale eyes that catch any light at all. When the jaw drops, the teeth show.
// makeShadeLite() is a cheap silhouette for crowds (the game, the ring of them at the edge of the light).
//   const s = makeShade(); s.pose({ t, ...guest pose params, smoke }); s.root
import * as THREE from "three";
import { makeGuest } from "./guest.js";

let SMOKE = null;
function smokeTex() {
  if (SMOKE) return SMOKE; const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
  for (let i = 0; i < 26; i++) { const x = 64 + (Math.random() - 0.5) * 50, y = 64 + (Math.random() - 0.5) * 50, r = 14 + Math.random() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(0,0,0,.22)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  SMOKE = new THREE.CanvasTexture(c); return SMOKE;
}
let GLINT = null;
function glintTex() { if (GLINT) return GLINT; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,250,1)"); gr.addColorStop(0.2, "rgba(220,230,240,.55)"); gr.addColorStop(1, "rgba(200,210,230,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); GLINT = new THREE.CanvasTexture(c); return GLINT; }

export function shadowMat() { return new THREE.MeshPhysicalMaterial({ color: 0x030304, roughness: 1, metalness: 0, sheen: 0.7, sheenColor: new THREE.Color(0x1c2230), sheenRoughness: 0.5 }); }

export function makeShade() {
  const g = makeGuest(), dark = shadowMat();
  g.root.traverse((o) => {
    if (!o.isMesh) return; const m = o.material;
    if (m === g.eyes[0].ball.material) { m.color = new THREE.Color(0xb8b8b0); m.emissive = new THREE.Color(0x2a2a28); m.emissiveMap = m.map; return; }   // pale eyes, faintly lit from inside
    if (m === g.toothM) return;   // teeth stay pale
    if (o === g.face) { const fm = dark.clone(); fm.sheenColor = new THREE.Color(0x3a4252); fm.normalMap = g.faceM.normalMap; fm.normalScale = new THREE.Vector2(0.3, 0.3); o.material = fm; return; }
    if (o === g.inside) { o.material = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide }); return; }
    if (o === g.throat) { o.material = new THREE.MeshBasicMaterial({ color: 0x000000 }); return; }
    if (m.isMeshBasicMaterial || m.isSpriteMaterial) return;
    o.material = dark;
  });
  // smoke: soft black wisps that rise off the head, shoulders and arms and fade
  const smoke = new THREE.Group(); g.root.add(smoke); const puffs = [];
  const anchors = () => [g.head, g.neckP, g.hips, g.arms[0].el, g.arms[1].el, g.arms[0].wr, g.arms[1].wr, g.root];
  for (let i = 0; i < 70; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex(), transparent: true, depthWrite: false, opacity: 0, rotation: Math.random() * 6 })); smoke.add(sp);
    puffs.push({ sp, a: i % 8, phase: Math.random(), off: new THREE.Vector3((Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.2), size: 0.25 + Math.random() * 0.35, speed: 0.12 + Math.random() * 0.12 }); }
  // the eyes catch light: a small glint in each
  const glints = g.eyes.map((e) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex(), transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending })); s.scale.setScalar(0.028); s.position.set(0, 0, 0.0135); e.g.add(s); return s; });
  const base = g.pose.bind(g); const tmp = new THREE.Vector3(), inv = new THREE.Matrix4();
  g.pose = (p = {}) => {
    base({ ...p, shine: 0 });
    const t = p.t ?? 0, sk = p.smoke ?? 1, glint = p.glint ?? 0.55; glints.forEach((s) => (s.material.opacity = glint));
    g.root.updateMatrixWorld(true); inv.copy(g.root.matrixWorld).invert(); const an = anchors();
    puffs.forEach((q) => { const life = (t * q.speed + q.phase) % 1, src = an[q.a]; src.getWorldPosition(tmp).add(q.off); tmp.applyMatrix4(inv);
      q.sp.position.set(tmp.x + Math.sin(t * 0.7 + q.phase * 9) * 0.05 * life, tmp.y + life * 0.55, tmp.z); q.sp.scale.setScalar(q.size * (0.6 + life * 0.9));
      q.sp.material.opacity = sk * 0.9 * Math.sin(life * Math.PI); q.sp.material.rotation += 0.002; });
  };
  g.pose(); g.glints = glints; return g;
}

// a cheap Shade for crowds: a tall black figure with a head, hunched shoulders, long arms; two pale eyes; a little smoke
export function makeShadeLite(h = 2.2) {
  const root = new THREE.Group(), m = shadowMat();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, h * 0.45, 6, 12), m); body.position.y = h * 0.5; body.scale.z = 0.6; root.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), m); head.scale.set(0.85, 1.2, 0.95); head.position.set(0, h * 0.86, 0.06); root.add(head);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, h * 0.42, 4, 8), m); arm.position.set(0.22 * s, h * 0.5, 0.02); arm.rotation.z = 0.06 * s; root.add(arm);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, h * 0.32, 4, 8), m); leg.position.set(0.08 * s, h * 0.18, 0); root.add(leg); }
  const eyes = [-1, 1].map((s) => { const e = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xdfe4ea })); e.scale.setScalar(0.05); e.position.set(0.035 * s, h * 0.88, 0.17); root.add(e); return e; });
  const puffs = []; for (let i = 0; i < 10; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex(), transparent: true, depthWrite: false, opacity: 0 })); root.add(sp); puffs.push({ sp, phase: Math.random(), y: h * (0.3 + Math.random() * 0.6), x: (Math.random() - 0.5) * 0.4 }); }
  return { root, head, eyes, update(t, { eye = 1, walk = 0 } = {}) {
    eyes.forEach((e) => (e.material.opacity = eye)); root.children[0].rotation.z = Math.sin(t * 2 + walk) * 0.03 * (walk ? 1 : 0.3); head.rotation.z = Math.sin(t * 0.7 + walk) * 0.12;
    puffs.forEach((q) => { const life = (t * 0.18 + q.phase) % 1; q.sp.position.set(q.x, q.y + life * 0.5, 0); q.sp.scale.setScalar(0.4 + life * 0.5); q.sp.material.opacity = 0.8 * Math.sin(life * Math.PI); }); } };
}
