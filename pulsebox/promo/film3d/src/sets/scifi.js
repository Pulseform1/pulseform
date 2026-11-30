// Sci-fi props for Player Two: the glowing game controller from the meteor, the meteor itself (core, fire, trail),
// the impact (flash light, shock ring, dirt, smoke) and the crater, a ship the size of a city (a slow-turning disc
// with a ring of lights and an underglow), and a cloud deck that parts.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { glowSprite } from "./common.js";
import { radialGlow } from "../textures.js";

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export function makeController() {
  const g = new THREE.Group(), shell = new THREE.MeshPhysicalMaterial({ color: 0x1a1c24, roughness: 0.35, metalness: 0.3, clearcoat: 0.6 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.045, 0.09, 4, 0.02), shell); g.add(body);
  for (const s of [-1, 1]) { const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.05, 6, 12), shell); grip.rotation.x = Math.PI / 2 + 0.5; grip.position.set(0.065 * s, -0.008, 0.045); g.add(grip); }
  const glowM = new THREE.MeshStandardMaterial({ color: 0x0a2a2a, emissive: 0x3dfff0, emissiveIntensity: 2.2 });
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.004, 0.006), glowM); strip.position.set(0, 0.024, -0.04); g.add(strip);
  const btn = []; [[0.05, -0.012, 0xff3d6a], [0.065, 0.0, 0x3dff7a], [0.035, 0.0, 0x4fa8ff], [0.05, 0.012, 0xffe14a]].forEach(([x, z, c]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.006, 12), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.2 })); b.position.set(x, 0.025, z); g.add(b); btn.push(b); });
  for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.012, 16), std(0x2a2c34)); st.position.set(-0.045 + (s > 0 ? 0.045 : 0), 0.026, s > 0 ? 0.015 : -0.008); g.add(st); }
  const halo = glowSprite(0x3dfff0, 0.16, 0.7); g.add(halo);
  const light = new THREE.PointLight(0x3dfff0, 0.25, 3, 2); light.position.y = 0.35; g.add(light);
  return { group: g, set(t, { glow = 1, buzz = 0, press = -1 } = {}) { glowM.emissiveIntensity = 0.6 + glow * 0.9 * (0.7 + 0.3 * Math.sin(t * 6)); halo.material.opacity = 0.12 * Math.min(1, glow); light.intensity = 0.25 * glow;
    g.position.x += 0; body.position.set(Math.sin(t * 70) * 0.002 * buzz, Math.cos(t * 83) * 0.002 * buzz, 0); btn.forEach((b, i) => (b.position.y = i === 1 && press >= 0 && press < 0.25 ? 0.021 : 0.025)); } };
}

export function makeMeteor() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), new THREE.MeshStandardMaterial({ color: 0x2a1a10, emissive: 0xff6a1a, emissiveIntensity: 1.6, flatShading: true })); g.add(core);
  const fire = glowSprite(0xffa040, 5, 1), white = glowSprite(0xfff2d0, 2.4, 1); g.add(fire, white);
  const trail = []; for (let i = 0; i < 26; i++) { const s = glowSprite(i < 8 ? 0xffb050 : 0xff5a20, 5 - i * 0.12, 0.8 - i * 0.026); g.add(s); trail.push(s); }
  g.traverse((o) => { if (o.material) o.material.fog = false; });
  return { group: g, place(pos, dir, t, cam = null) { g.position.copy(pos); if (cam) g.scale.setScalar(Math.max(1, cam.position.distanceTo(pos) / 45)); core.rotation.set(t * 5, t * 3, 0); trail.forEach((s, i) => { s.position.copy(dir).multiplyScalar(-(i + 1) * 2.2).add(new THREE.Vector3(Math.sin(t * 30 + i) * 0.1, Math.cos(t * 27 + i) * 0.1, 0)); }); } };
}

// the impact and the crater at `at`: call set(k) with k seconds since impact (k < 0: nothing yet)
export function makeImpact(at) {
  const g = new THREE.Group(); g.position.copy(at);
  const pit = new THREE.Mesh(new THREE.CircleGeometry(1.8, 40), new THREE.MeshStandardMaterial({ color: 0x0a0806, roughness: 1 })); pit.rotation.x = -Math.PI / 2; pit.position.y = 0.02; g.add(pit);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.35, 10, 40), new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 1, flatShading: true })); rim.rotation.x = Math.PI / 2; rim.scale.z = 0.5; rim.position.y = 0.05; g.add(rim);
  const embers = new THREE.Mesh(new THREE.RingGeometry(0.3, 1.1, 40), new THREE.MeshBasicMaterial({ color: 0xc83a0a, transparent: true, opacity: 0.3 })); embers.rotation.x = -Math.PI / 2; embers.position.y = 0.03; embers.visible = false; g.add(embers);
  const flash = new THREE.PointLight(0xffb060, 0, 60, 1.4); flash.position.y = 2; g.add(flash);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 60), new THREE.MeshBasicMaterial({ color: 0xffd8a0, transparent: true })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring);
  const dirt = []; for (let i = 0; i < 40; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), std(0x3a2a1a, { flatShading: true })); g.add(d); const a = i * 2.39, sp = 4 + (i % 7); dirt.push({ d, v: new THREE.Vector3(Math.cos(a) * sp * 0.4, 5 + (i % 5) * 1.6, Math.sin(a) * sp * 0.4) }); }
  const smoke = []; for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlow("120,115,110"), transparent: true, depthWrite: false, opacity: 0 })); g.add(s); smoke.push({ s, a: i * 0.9, r: 0.5 + (i % 4) * 0.4, v: 0.6 + (i % 5) * 0.25 }); }
  const fireG = glowSprite(0xffa040, 8, 0); fireG.position.y = 1; g.add(fireG);
  return { group: g, set(k, t = 0) {
    g.visible = k >= 0; if (k < 0) return;
    flash.intensity = k < 1.2 ? 900 * Math.exp(-k * 4) : 0; fireG.material.opacity = Math.exp(-k * 3); fireG.scale.setScalar(8 + k * 10);
    ring.scale.setScalar(1 + k * 22); ring.material.opacity = clamp(1 - k / 0.7);
    dirt.forEach((q) => { const tt = Math.min(k, 1.6); q.d.position.set(q.v.x * tt, Math.max(0.06, q.v.y * tt - 9.8 * tt * tt / 2), q.v.z * tt); q.d.rotation.set(tt * 9, tt * 7, 0); });
    smoke.forEach((q) => { const kk = k * q.v; q.s.position.set(Math.cos(q.a) * (q.r + kk * 0.8), 0.6 + kk * 1.4, Math.sin(q.a) * (q.r + kk * 0.8)); q.s.scale.setScalar(2 + kk * 1.6); q.s.material.opacity = clamp(k * 3) * clamp(1 - kk / 6) * 0.55; });
    embers.material.opacity = (0.18 + 0.08 * Math.sin(t * 5)) * Math.exp(-k * 0.08); } };
}

export function makeShip() {
  const g = new THREE.Group(), hull = new THREE.MeshStandardMaterial({ color: 0x1c2028, metalness: 0.85, roughness: 0.35 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(70, 82, 9, 96, 1), hull); g.add(disc);
  const top = new THREE.Mesh(new THREE.SphereGeometry(34, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), hull); top.position.y = 4.5; top.scale.y = 0.45; g.add(top);
  const under = new THREE.Mesh(new THREE.CylinderGeometry(50, 70, 4, 96, 1), new THREE.MeshStandardMaterial({ color: 0x14161c, metalness: 0.9, roughness: 0.4 })); under.position.y = -6.5; g.add(under);
  const lightsG = new THREE.Group(); g.add(lightsG); const lm = new THREE.MeshBasicMaterial({ color: 0x9afcff });
  for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2, l = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), lm); l.position.set(Math.cos(a) * 81, -1, Math.sin(a) * 81); lightsG.add(l); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, s = glowSprite(0x6af0ff, 18, 0.6); s.position.set(Math.cos(a) * 60, -9, Math.sin(a) * 60); g.add(s); }
  const core = glowSprite(0x9afcff, 90, 0.75); core.position.y = -10; g.add(core);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(6, 26, 120, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x9afcff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); beam.position.y = -68; g.add(beam);
  const light = new THREE.PointLight(0x7ae8ff, 0, 400, 1.2); light.position.y = -20; g.add(light);
  g.traverse((o) => { if (o.material) o.material.fog = false; });
  return { group: g, set(t, { glow = 1, beam: b = 0 } = {}) { lightsG.rotation.y = t * 0.15; lm.color.setHSL(0.5, 1, 0.6 + 0.2 * Math.sin(t * 3)); core.material.opacity = 0.75 * glow; light.intensity = 3000 * glow; beam.material.opacity = 0.18 * b; disc.rotation.y = t * 0.02; } };
}

// a deck of soft clouds at height y; part(k) pushes them out from the center
export function makeClouds(y = 70, n = 70) {
  const g = new THREE.Group(), cl = [];
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlow("70,76,96"), transparent: true, depthWrite: false, opacity: 0.85, fog: false })); const a = i * 2.39996, r = 10 + Math.sqrt(i / n) * 160; s.userData = { a, r, sz: 50 + (i % 5) * 12 }; s.position.set(Math.cos(a) * r, y + (i % 3) * 3, Math.sin(a) * r - 40); s.scale.setScalar(s.userData.sz); g.add(s); cl.push(s); }
  return { group: g, part(k) { cl.forEach((s) => { const { a, r } = s.userData, rr = r + k * (200 - Math.min(r, 150)); s.position.x = Math.cos(a) * rr; s.position.z = Math.sin(a) * rr - 40; s.material.opacity = 0.85 * (1 - k * 0.3); }); } };
}
