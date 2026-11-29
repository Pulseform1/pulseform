// Keep It Lit: Lantern Keep's clearing in the old forest at night. A lantern on a stone pedestal in the middle; three dirt
// trails coming in out of the trees; the towers (a Spark Spire with a blue crystal, a Frost Bell, an Ember Brazier);
// Shades walking the trails toward the light. Close up, the same clearing is the hook: the lantern, and a ring of Shades
// standing just where its light gives out.
import * as THREE from "three";
import { glowSprite } from "./common.js";
import { makeShadeLite } from "../shade.js";

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
function canvasTex(draw, w = 512, h = 512, rep = null) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } t.anisotropy = 8; return t; }
const grassT = () => canvasTex((g, w, h) => { g.fillStyle = "#1a2214"; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${30 + Math.random() * 40},${40 + Math.random() * 50},${20 + Math.random() * 20},${0.3 + Math.random() * 0.4})`; g.fillRect(Math.random() * w, Math.random() * h, 1, 2 + Math.random() * 5); } }, 512, 512, [24, 24]);
const dirtT = () => canvasTex((g, w, h) => { g.fillStyle = "#3a2e22"; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const k = Math.random(); g.fillStyle = `rgba(${60 + k * 50},${45 + k * 40},${30 + k * 25},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } }, 256, 256, [1, 10]);
const stoneT = () => canvasTex((g, w, h) => { g.fillStyle = "#5a5852"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? 0 : 32; x < w; x += 64) { g.fillStyle = `rgb(${80 + Math.random() * 30},${78 + Math.random() * 28},${72 + Math.random() * 24})`; g.fillRect(x + 2, y + 2, 60, 28); } }, 256, 256, [2, 1]);

// the lantern: an iron frame with glass panes, a candle, a flame; set(t, light 0..1, flicker)
export function makeLantern({ power = 7 } = {}) {
  const group = new THREE.Group();
  const metal = std(0x1c1a18, { metalness: 0.8, roughness: 0.4 }), glassM = new THREE.MeshPhysicalMaterial({ color: 0xffe2b0, roughness: 0.1, transparent: true, opacity: 0.22, depthWrite: false });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.05, 6), metal); base.position.y = 0.025; group.add(base);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, bar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.4, 0.018), metal); bar.position.set(Math.sin(a) * 0.14, 0.25, Math.cos(a) * 0.14); group.add(bar); }
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.38, 6, 1, true), glassM); glass.position.y = 0.25; group.add(glass);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 6), metal); roof.position.y = 0.52; group.add(roof);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 8, 20), metal); ring.position.y = 0.63; group.add(ring);
  const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.12, 12), std(0xe8dcc0)); wick.position.y = 0.11; group.add(wick);
  const flameM = new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: 1 }); const flame = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), flameM); flame.scale.set(0.8, 1.9, 0.8); flame.position.y = 0.22; group.add(flame);
  const glow = glowSprite(0xffb050, 0.7, 0.55); glow.position.y = 0.25; group.add(glow);
  const L = new THREE.PointLight(0xffa850, 7, 9, 1.6); L.position.y = 0.3; L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -0.002; group.add(L);
  return { group, L, metal, set(t, light = 1, flick = 0.12) { const f = light * (1 - flick * (0.5 + 0.5 * Math.sin(t * 23) * Math.sin(t * 7.1))); L.intensity = power * f; flameM.opacity = light > 0.02 ? 1 : 0; flame.scale.set(0.8, 1.9 * (0.6 + 0.4 * light) * (1 + 0.15 * Math.sin(t * 31)), 0.8); glow.material.opacity = 0.55 * f; glow.scale.setScalar(0.3 + 0.4 * light); } };
}

export function createKeep({ crowd = 18 } = {}) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020306); scene.fog = new THREE.FogExp2(0x03050a, 0.07);
  const camera = new THREE.PerspectiveCamera(45, 1080 / 1920, 0.02, 200);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), std(0xffffff, { map: grassT(), roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // three trails out of the trees to the lantern
  const trails = [0.3, 2.4, 4.3].map((a) => { const pts = []; for (let k = 0; k <= 12; k++) { const r = 24 - k * 2, aa = a + Math.sin(k * 0.6) * 0.2 * (1 - k / 12); pts.push(new THREE.Vector3(Math.sin(aa) * r, 0.01, Math.cos(aa) * r)); } return new THREE.CatmullRomCurve3(pts); });
  const dT = dirtT(); trails.forEach((c) => { const pts = c.getPoints(120), pos = [], uv = [], idx = [];
    pts.forEach((p, i) => { const tan = c.getTangent(i / 120), side = new THREE.Vector3(-tan.z, 0, tan.x).multiplyScalar(0.8 + 0.2 * Math.sin(i * 0.3)); pos.push(p.x + side.x, 0.012, p.z + side.z, p.x - side.x, 0.012, p.z - side.z); uv.push(0, i / 12, 1, i / 12); if (i) { const b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, std(0xffffff, { map: dT, roughness: 0.95 })); m.receiveShadow = true; scene.add(m); });
  // the pedestal and the lantern
  const sT = stoneT(); const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.55, 24), std(0xffffff, { map: sT })); ped.position.y = 0.275; ped.castShadow = ped.receiveShadow = true; scene.add(ped);
  const lan = makeLantern(), lantern = lan.group, L = lan.L, metal = lan.metal; lantern.position.y = 0.55; scene.add(lantern);
  // towers
  const towers = [];
  const spire = new THREE.Group(); spire.position.set(2.6, 0, 1.2); scene.add(spire); { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 1.8, 6), std(0xffffff, { map: sT })); p.position.y = 0.9; p.castShadow = true; spire.add(p);
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), new THREE.MeshStandardMaterial({ color: 0x6ad8ff, emissive: 0x2a9aff, emissiveIntensity: 1.6 })); c.position.y = 2.05; c.scale.y = 1.5; spire.add(c); const l = new THREE.PointLight(0x5ac8ff, 2.5, 5, 1.6); l.position.y = 2; spire.add(l); towers.push({ g: spire, c, l, color: 0x5ac8ff }); }
  const bell = new THREE.Group(); bell.position.set(-2.4, 0, 1.8); scene.add(bell); { for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.5, 0.16), std(0xffffff, { map: sT })); p.position.set(0.4 * s, 0.75, 0); p.castShadow = true; bell.add(p); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.2), std(0xffffff, { map: sT })); top.position.y = 1.55; bell.add(top);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, 0.36, 18, 1, true), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, emissive: 0x4a8ab8, emissiveIntensity: 0.8, metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide })); b.position.y = 1.26; bell.add(b); const l = new THREE.PointLight(0x9ad8ff, 1.5, 4, 1.6); l.position.y = 1.2; bell.add(l); towers.push({ g: bell, c: b, l, color: 0x9ad8ff }); }
  const braz = new THREE.Group(); braz.position.set(0.6, 0, -2.8); scene.add(braz); { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.9, 8), metal); st.position.y = 0.45; braz.add(st);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), metal); bowl.position.y = 1.0; bowl.rotation.x = Math.PI; braz.add(bowl);
    const fire = glowSprite(0xff7a2a, 1.1, 0.8); fire.position.y = 1.15; braz.add(fire); const l = new THREE.PointLight(0xff7a2a, 3, 5, 1.6); l.position.y = 1.3; braz.add(l); towers.push({ g: braz, c: fire, l, color: 0xff7a2a }); }
  // the old forest
  const trunkM = std(0x14100c), leafM = std(0x060a06);
  for (let i = 0; i < 90; i++) { const a = Math.random() * Math.PI * 2, r = 9 + Math.random() * 26; if (trails.some((c) => c.getPoints(30).some((p) => Math.hypot(p.x - Math.sin(a) * r, p.z - Math.cos(a) * r) < 1.6))) continue;
    const h = 5 + Math.random() * 7, tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, h * 0.5, 7), trunkM); tr.position.set(Math.sin(a) * r, h * 0.25, Math.cos(a) * r); scene.add(tr);
    const lf = new THREE.Mesh(new THREE.ConeGeometry(1.4 + Math.random(), h * 0.8, 8), leafM); lf.position.set(tr.position.x, h * 0.6, tr.position.z); scene.add(lf); }
  // fireflies around the clearing
  const flies = []; for (let i = 0; i < 26; i++) { const f = glowSprite(0xd8ff7a, 0.12, 0.8); scene.add(f); flies.push({ f, a: Math.random() * 6.28, r: 3 + Math.random() * 6, h: 0.4 + Math.random() * 2, s: 0.2 + Math.random() * 0.3 }); }
  // the Shades: walking the trails (game), or standing in a ring at the edge of the light (hook)
  const shades = []; for (let i = 0; i < crowd; i++) { const s = makeShadeLite(2.0 + Math.random() * 0.5); scene.add(s.root); shades.push(s); }
  const moon = new THREE.DirectionalLight(0x5a6a9a, 0.25); moon.position.set(-10, 20, -8); scene.add(moon); const hemi = new THREE.HemisphereLight(0x1a2240, 0x050505, 0.12); scene.add(hemi);
  const rimL = new THREE.DirectionalLight(0x6a80c0, 0); rimL.position.set(0, 3, -10); scene.add(rimL);
  const set = {
    scene, camera, lantern, L, trails, shades, towers, bloom: { strength: 0.55, radius: 0.5, threshold: 0.8 },
    // light 0..1 (the lantern), mode "walk" (Shades come up the trails; progress 0..1) or "ring" (standing at radius r)
    update(t, { light = 1, mode = "walk", progress = 0, r = 2.6, towersOn = 1, eye = 1, flick = 0.12, ambient = 0.2, rim = 0 } = {}) {
      moon.intensity = 1.25 * ambient; hemi.intensity = 0.6 * ambient; rimL.intensity = rim; scene.fog.density = mode === "walk" ? 0.035 : 0.07;
      lan.set(t, light, flick);
      towers.forEach((w) => (w.l.intensity = (w.color === 0x5ac8ff ? 2.5 : w.color === 0x9ad8ff ? 1.5 : 3) * towersOn));
      flies.forEach((q) => { q.f.position.set(Math.sin(q.a + t * q.s) * q.r, q.h + Math.sin(t * 1.3 + q.a) * 0.3, Math.cos(q.a + t * q.s) * q.r); q.f.material.opacity = 0.6 * (0.5 + 0.5 * Math.sin(t * 3 + q.a * 5)); });
      shades.forEach((s, i) => {
        if (mode === "ring") { const a = (i / shades.length) * Math.PI * 2 + 0.2, rr = r + (i % 3) * 0.35; s.root.position.set(Math.sin(a) * rr, 0, Math.cos(a) * rr); s.root.lookAt(0, 0, 0); s.update(t, { eye }); }
        else { const c = trails[i % 3], k = Math.min(0.97, ((progress + (i / shades.length) * 0.8) % 1)); const p = c.getPointAt(k), q = c.getPointAt(Math.min(1, k + 0.01)); s.root.position.set(p.x, 0, p.z); s.root.lookAt(q.x, 0, q.z); s.update(t, { eye, walk: i }); }
      });
    },
  };
  return set;
}
