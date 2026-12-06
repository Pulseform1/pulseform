// BUMBLETON BAY, as seen inside Delivery Disaster (built for "ONE SECOND LEFT"): a bright little seaside town in the
// game's own look, flat friendly colours, chunky shapes, soft shadows. One long beach road (two lanes, a yellow dashed
// centre line, white crosswalks) runs east-west between a row of pastel houses and shops (north) and a wooden
// promenade, sand and the sea (south). A side street comes down from the hills at x = 30. A wooden pier with a ferris
// wheel, a lighthouse on the rocks, round lollipop trees and palms, lamp posts, benches, fences, traffic lights.
// Set pieces: a big orange jump ramp on the road, the delivery zone (a glowing ring on the lawn of the last house) with
// its mailbox, the Boxy Hauler (Sam's little delivery truck; its wheels can come off), the Comet GT (Rico), cardboard
// packages with FRAGILE tape, a flock of pigeons, gulls.
// The road runs along +x (east). Facing east, left is -z: the sea.
import * as THREE from "three";
import { hdri, canvas, ctex, V, clamp, lerp, rng } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, roughness = 0.75, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
function rbox(w, h, d, r = 0.05, s = 3) {   // a rounded box (the game's chunky toy look)
  const sh = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
  sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.001, d - r * 2), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98, bevelSegments: s, curveSegments: s * 2 });
  g.translate(0, 0, -(d - r * 2) / 2); g.computeVertexNormals(); return g;
}

export const ROAD = { z0: -4, z1: 4, x0: -160, x1: 160, side: 30, sideW: 8 };
export const PLACES = { ramp: V(-40, 0, 0), zone: V(44, 0, 9.2), mailbox: V(41.6, 0, 6.6), pier: V(-12, 0, -14), wheel: V(-12, 0, -44), lighthouse: V(80, 0, -34), cross: V(30, 0, 0) };

// ------------------------------------------------------------------ textures drawn on canvas
function asphaltTex() { const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = "#5f6371"; g.fillRect(0, 0, 512, 512); const r = rng(5);
  for (let i = 0; i < 2600; i++) { const v = 80 + r() * 40; g.fillStyle = `rgba(${v},${v + 3},${v + 12},0.35)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function grassTex() { const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = "#86d164"; g.fillRect(0, 0, 512, 512); const r = rng(9);
  for (let i = 0; i < 260; i++) { const x = r() * 512, y = r() * 512, s = 18 + r() * 40; const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, r() < 0.5 ? "rgba(150,222,110,0.5)" : "rgba(110,190,85,0.45)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function sandTex() { const c = canvas(256, 256), g = c.getContext("2d"); g.fillStyle = "#f2dca6"; g.fillRect(0, 0, 256, 256); const r = rng(3);
  for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,240,200,0.5)" : "rgba(220,190,130,0.4)"; g.fillRect(r() * 256, r() * 256, 2, 2); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function boardTex() { const c = canvas(256, 256), g = c.getContext("2d"); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#c8945a" : "#bd8a52"; g.fillRect(0, i * 32, 256, 32); g.fillStyle = "rgba(90,50,20,0.5)"; g.fillRect(0, i * 32 + 30, 256, 2); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
// the cardboard of a package: brown, tape across the top, a FRAGILE stamp
export function boxTex(seed = 1) { const c = canvas(256, 256), g = c.getContext("2d"), r = rng(seed * 7 + 3);
  g.fillStyle = "#c9955a"; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(120,80,40,${r() * 0.12})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1); }
  g.fillStyle = "rgba(240,220,170,0.75)"; g.fillRect(104, 0, 48, 256);
  g.save(); g.translate(128, 170); g.rotate(-0.12); g.strokeStyle = "#d8322a"; g.lineWidth = 6; g.strokeRect(-78, -22, 156, 44); g.fillStyle = "#d8322a"; g.font = "900 34px Nunito, Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("FRAGILE", 0, 2); g.restore();
  g.fillStyle = "#3a2a1a"; g.font = "700 20px Nunito, Arial"; g.fillText("↑ ↑", 30, 40);
  return ctex(c); }
function signTex(text, bg, fg = "#ffffff", w = 512, h = 128) { const c = canvas(w, h), g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `900 ${h * 0.55}px 'Luckiest Guy', Nunito, Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h * 0.56); return ctex(c); }

// ------------------------------------------------------------------ props
export function makePackage(size = 0.55, seed = 1) {
  const s = [size, size * 0.78, size * 0.85], m = std(0xffffff, 0.85, { map: boxTex(seed) });
  const b = mesh(rbox(s[0], s[1], s[2], 0.025, 2), m); const g = new THREE.Group(); g.add(b); g.userData.size = s; return g;
}
export function makeMailbox() {
  const g = new THREE.Group(), post = std(0x7a5a3a, 0.8), red = std(0x3a6ad8, 0.45);
  g.add(mesh(new THREE.BoxGeometry(0.1, 1.05, 0.1), post, 0, 0.52, 0));
  const body = new THREE.Group(); body.position.y = 1.15; g.add(body);
  body.add(mesh(new THREE.BoxGeometry(0.34, 0.26, 0.55), red, 0, 0, 0)); const cyl = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.55, 20, 1, false, 0, Math.PI), red, 0, 0.13, 0); cyl.rotation.set(Math.PI / 2, 0, Math.PI / 2); cyl.rotation.order = "ZXY"; body.add(cyl);
  const flag = new THREE.Group(); flag.position.set(0.19, 0.02, -0.12); body.add(flag); flag.add(mesh(new THREE.BoxGeometry(0.02, 0.3, 0.03), std(0xe83a2a, 0.5), 0, 0.12, 0)); flag.add(mesh(new THREE.BoxGeometry(0.02, 0.1, 0.13), std(0xe83a2a, 0.5), 0, 0.22, 0.06));
  g.userData.body = body; g.userData.flag = flag; return g;
}
// the delivery zone: a glowing ring on the ground, a soft column of light, and a bobbing arrow above it
export function makeZone(r = 1.6) {
  const g = new THREE.Group(), col = 0x5dff8a;
  const disc = mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false }), 0, 0.03, 0, false); g.add(disc);
  const ring = mesh(new THREE.RingGeometry(r - 0.12, r, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xeaffef, transparent: true, opacity: 0.95, toneMapped: false }), 0, 0.04, 0, false); g.add(ring);
  const wc = canvas(4, 128), wg = wc.getContext("2d"), gr = wg.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(255,255,255,1)"); wg.fillStyle = gr; wg.fillRect(0, 0, 4, 128);
  const wall = mesh(new THREE.CylinderGeometry(r, r, 2.4, 48, 1, true), new THREE.MeshBasicMaterial({ color: col, map: ctex(wc), transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 0, 1.2, 0, false); g.add(wall);
  const arrow = new THREE.Group(); arrow.position.y = 3.2; g.add(arrow);
  const sh = new THREE.Shape(); sh.moveTo(-0.22, 0.5); sh.lineTo(0.22, 0.5); sh.lineTo(0.22, 0.1); sh.lineTo(0.48, 0.1); sh.lineTo(0, -0.45); sh.lineTo(-0.48, 0.1); sh.lineTo(-0.22, 0.1); sh.closePath();
  const ag = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }); ag.translate(0, 0, -0.08);
  arrow.add(mesh(ag, new THREE.MeshStandardMaterial({ color: 0x5dff8a, emissive: 0x2acf5a, emissiveIntensity: 0.9, roughness: 0.4 }), 0, 0, 0, false));
  g.userData = { disc, ring, wall, arrow, update(t, k = 1) { arrow.position.y = 3.1 + Math.sin(t * 3) * 0.18; arrow.rotation.y = t * 1.6; ring.material.opacity = 0.7 + 0.25 * Math.sin(t * 6); wall.material.opacity = 0.22 * k + 0.06 * Math.sin(t * 4); } };
  return g;
}
// a pigeon: grey body, darker wings that flap, a little head that bobs
export function makePigeon(seed = 1) {
  const r = rng(seed * 13 + 1), g = new THREE.Group(), body = std(r() < 0.3 ? 0x8a8e9a : 0xa6aab6, 0.8), dark = std(0x6a6e7c, 0.8), neck = std(0x6a8a8a, 0.5, { metalness: 0.2 });
  const b = mesh(new THREE.SphereGeometry(0.17, 14, 10), body); b.scale.set(1.35, 0.9, 0.95); g.add(b);
  const h = new THREE.Group(); h.position.set(0.2, 0.13, 0); g.add(h); h.add(mesh(new THREE.SphereGeometry(0.085, 12, 8), neck)); const bk = mesh(new THREE.ConeGeometry(0.022, 0.07, 8), std(0xe8b04a, 0.5), 0.09, -0.01, 0); bk.rotation.z = -Math.PI / 2; h.add(bk);
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.018, 8, 6), std(0xff7a2a, 0.3), 0.04, 0.025, s * 0.06, false); h.add(e); const p = mesh(new THREE.SphereGeometry(0.009, 6, 4), std(0x111111, 0.3), 0.055, 0.027, s * 0.072, false); h.add(p); }
  const tail = mesh(new THREE.BoxGeometry(0.16, 0.025, 0.12), dark, -0.24, 0.02, 0); g.add(tail);
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.position.set(0, 0.06, s * 0.1); g.add(w); const m = mesh(new THREE.BoxGeometry(0.26, 0.02, 0.32), dark, -0.02, 0, s * 0.16); w.add(m); w.userData.s = s; return w; });
  const ph = r() * TAU, sp = 18 + r() * 6;
  g.userData.flap = (t, k = 1) => { const a = Math.sin(t * sp + ph) * 0.9 * k; wings.forEach((w) => (w.rotation.x = w.userData.s * a)); h.position.y = 0.13 + Math.sin(t * sp * 0.5 + ph) * 0.01; };
  return g;
}
function gull() { const g = new THREE.Group(), w = std(0xffffff, 0.7); const b = mesh(new THREE.SphereGeometry(0.2, 10, 8), w, 0, 0, 0, false); b.scale.set(1.6, 0.8, 0.8); g.add(b);
  const wings = [-1, 1].map((s) => { const p = new THREE.Group(); g.add(p); const m = mesh(new THREE.BoxGeometry(0.3, 0.03, 0.8), w, 0, 0, s * 0.42, false); p.add(m); const tip = mesh(new THREE.BoxGeometry(0.2, 0.03, 0.2), std(0x333333, 0.7), 0, 0, s * 0.78, false); p.add(tip); p.userData.s = s; return p; });
  g.userData.flap = (t, ph) => wings.forEach((p) => (p.rotation.x = p.userData.s * Math.sin(t * 6 + ph) * 0.5)); return g; }

// the Boxy Hauler: a mini delivery truck. Rounded cab (orange), a tall cargo box (cream, a big package icon), chunky
// wheels that can come off (userData.wheels), the driver's seat (userData.seat, local), headlights, a roof light bar
function wheel(r = 0.42, w = 0.32) { const g = new THREE.Group(), tire = mesh(new THREE.CylinderGeometry(r, r, w, 28).rotateX(Math.PI / 2), std(0x2a2a30, 0.9)); g.add(tire);
  const hub = mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w + 0.02, 20).rotateX(Math.PI / 2), std(0xe8e8ee, 0.35, { metalness: 0.4 })); g.add(hub);
  for (let i = 0; i < 5; i++) { const n = mesh(new THREE.CylinderGeometry(0.03, 0.03, w + 0.04, 8).rotateX(Math.PI / 2), std(0x9a9aa4, 0.4), Math.cos(i / 5 * TAU) * r * 0.32, Math.sin(i / 5 * TAU) * r * 0.32, 0, false); hub.add(n); }
  return g; }
export function makeHauler() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const orange = std(0xff8a2a, 0.45), cream = std(0xf6ecd8, 0.6), dark = std(0x30323a, 0.6), glass = new THREE.MeshStandardMaterial({ color: 0x9ad8ff, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false });
  body.add(mesh(rbox(1.5, 0.8, 1.95, 0.18), orange, 1.35, 0.93, 0));           // cab: the doors and bonnet...
  body.add(mesh(rbox(1.5, 0.16, 1.95, 0.07), orange, 1.35, 1.9, 0));           // ...the roof...
  for (const [x, z] of [[2.04, 0.9], [2.04, -0.9], [0.66, 0.9], [0.66, -0.9]]) body.add(mesh(new THREE.BoxGeometry(0.1, 0.62, 0.1), orange, x, 1.58, z));   // ...and the pillars
  body.add(mesh(rbox(2.9, 2.0, 2.05, 0.12), cream, -0.85, 1.65, 0));          // cargo box
  body.add(mesh(rbox(4.5, 0.4, 2.0, 0.12), dark, 0.0, 0.62, 0));              // chassis
  const ic = canvas(256, 256), ig = ic.getContext("2d"); ig.fillStyle = "#f6ecd8"; ig.fillRect(0, 0, 256, 256); ig.fillStyle = "#c9955a"; ig.strokeStyle = "#5a3a1a"; ig.lineWidth = 10; ig.beginPath(); ig.moveTo(128, 40); ig.lineTo(220, 86); ig.lineTo(220, 180); ig.lineTo(128, 226); ig.lineTo(36, 180); ig.lineTo(36, 86); ig.closePath(); ig.fill(); ig.stroke();
  ig.beginPath(); ig.moveTo(36, 86); ig.lineTo(128, 132); ig.lineTo(220, 86); ig.moveTo(128, 132); ig.lineTo(128, 226); ig.stroke(); ig.fillStyle = "rgba(240,220,170,0.9)"; ig.beginPath(); ig.moveTo(82, 63); ig.lineTo(174, 109); ig.lineTo(174, 130); ig.lineTo(82, 84); ig.fill();
  const icon = ctex(ic); for (const s of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(1.5, 1.5), std(0xffffff, 0.6, { map: icon }), -0.85, 1.7, s * 1.035, false); if (s < 0) p.rotation.y = Math.PI; body.add(p); }
  const ws = mesh(new THREE.PlaneGeometry(1.75, 0.56), glass, 2.06, 1.58, 0, false); ws.rotation.y = Math.PI / 2; ws.rotation.x = 0; body.add(ws);
  for (const s of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(1.3, 0.56), glass, 1.35, 1.58, s * 0.96, false); if (s < 0) sw.rotation.y = Math.PI; body.add(sw); }
  for (const s of [-1, 1]) { body.add(mesh(new THREE.SphereGeometry(0.12, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfff8d8, emissive: 0xfff0b0, emissiveIntensity: 0.6 }), 2.08, 0.98, s * 0.66, false)); }
  body.add(mesh(rbox(0.15, 0.3, 1.7, 0.06), std(0xd8d8de, 0.35, { metalness: 0.5 }), 2.12, 0.66, 0));     // bumper
  body.add(mesh(rbox(0.8, 0.12, 0.3, 0.05), std(0xffd23a, 0.4, { emissive: 0xffa000, emissiveIntensity: 0.4 }), 1.35, 2.02, 0));   // roof light
  const wheels = [[1.35, 1], [1.35, -1], [-1.35, 1], [-1.35, -1]].map(([x, s]) => { const w = wheel(); w.position.set(x, 0.42, s * 0.92); g.add(w); w.userData.home = w.position.clone(); return w; });
  g.userData = { body, wheels, seat: V(1.25, 0.95, 0.0), cargo: V(-0.85, 2.7, 0), len: 4.6, spin(d) { wheels.forEach((w) => (w.rotation.z = -d / 0.42)); }, reset() { wheels.forEach((w) => { if (w.parent !== g) g.add(w); w.position.copy(w.userData.home); w.rotation.set(0, 0, 0); w.visible = true; }); body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); } };
  return g;
}
// the Comet GT: low, sleek, electric blue, white racing stripes
export function makeComet() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const blue = std(0x2a6aff, 0.3, { metalness: 0.3 }), white = std(0xffffff, 0.35), dark = std(0x1a1c22, 0.4), glass = new THREE.MeshStandardMaterial({ color: 0x223040, roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.3, depthWrite: false });
  body.add(mesh(rbox(4.3, 0.62, 1.95, 0.25), blue, 0, 0.62, 0));
  const cab = mesh(rbox(2.0, 0.72, 1.6, 0.25), glass, -0.25, 1.18, 0); body.add(cab);
  body.add(mesh(new THREE.BoxGeometry(4.32, 0.03, 0.32), white, 0, 0.94, 0));
  body.add(mesh(rbox(0.5, 0.08, 1.9, 0.03), dark, -2.05, 1.12, 0)); for (const s of [-1, 1]) body.add(mesh(new THREE.BoxGeometry(0.08, 0.3, 0.06), dark, -1.95, 0.98, s * 0.7));
  for (const s of [-1, 1]) body.add(mesh(new THREE.BoxGeometry(0.06, 0.12, 0.42), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe8f4ff, emissiveIntensity: 1.2 }), 2.15, 0.7, s * 0.6, false));
  for (const s of [-1, 1]) body.add(mesh(new THREE.BoxGeometry(0.06, 0.1, 0.42), new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff2020, emissiveIntensity: 1.0 }), -2.15, 0.75, s * 0.6, false));
  const wheels = [[1.35, 1], [1.35, -1], [-1.35, 1], [-1.35, -1]].map(([x, s]) => { const w = wheel(0.38, 0.3); w.position.set(x, 0.38, s * 0.93); g.add(w); return w; });
  g.userData = { body, wheels, seat: V(-0.2, 0.6, 0), spin(d) { wheels.forEach((w) => (w.rotation.z = -d / 0.38)); } };
  return g;
}

// ------------------------------------------------------------------ the town
function house(r, w, d, h, col, roofC) {
  const g = new THREE.Group(), wall = std(col, 0.85), roof = std(roofC, 0.7), trim = std(0xffffff, 0.6), win = new THREE.MeshStandardMaterial({ color: 0x9ad0f0, roughness: 0.15, metalness: 0.1 });
  g.add(mesh(new THREE.BoxGeometry(w, h, d), wall, 0, h / 2, 0));
  const rs = new THREE.Shape(); rs.moveTo(-w / 2 - 0.3, 0); rs.lineTo(w / 2 + 0.3, 0); rs.lineTo(0, h * 0.55); rs.closePath();
  const rg = new THREE.ExtrudeGeometry(rs, { depth: d + 0.5, bevelEnabled: false }); rg.translate(0, 0, -(d + 0.5) / 2); g.add(mesh(rg, roof, 0, h, 0));
  const front = d / 2 + 0.02;
  g.add(mesh(new THREE.BoxGeometry(1.0, 2.0, 0.08), std([0x6a4a3a, 0x3a5a8a, 0xd84a4a, 0x2a8a6a][Math.floor(r() * 4)], 0.6), 0, 1.0, front));
  for (const x of [-w * 0.3, w * 0.3]) for (const y of h > 4.5 ? [1.5, 3.6] : [1.6]) { g.add(mesh(new THREE.BoxGeometry(1.1, 1.0, 0.06), trim, x, y, front)); g.add(mesh(new THREE.BoxGeometry(0.92, 0.82, 0.08), win, x, y, front + 0.01, false)); }
  return g;
}
function tree(r, s = 1) { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 2.0 * s, 8), std(0x8a5a3a, 0.9), 0, 1.0 * s, 0));
  const c = [0x5ab84a, 0x6ac85a, 0x4aa840][Math.floor(r() * 3)]; g.add(mesh(new THREE.SphereGeometry(1.25 * s, 16, 12), std(c, 0.85), 0, 2.6 * s, 0)); g.add(mesh(new THREE.SphereGeometry(0.8 * s, 14, 10), std(c, 0.85), 0.55 * s, 3.2 * s, 0.2 * s)); return g; }
function palm(r) { const g = new THREE.Group(), h = 4.5 + r() * 1.5, lean = (r() - 0.5) * 0.4; let p = V(0, 0, 0);
  for (let i = 0; i < 6; i++) { const seg = mesh(new THREE.CylinderGeometry(0.16 - i * 0.012, 0.19 - i * 0.012, h / 6 + 0.05, 8), std(0xa8804a, 0.9), p.x, p.y + h / 12, p.z); seg.rotation.z = -lean; g.add(seg); p = p.clone().add(V(Math.sin(lean) * h / 6, h / 6, 0)); }
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, l = mesh(new THREE.BoxGeometry(2.0, 0.05, 0.42), std(0x4aa84a, 0.8), p.x + Math.cos(a) * 0.9, p.y - 0.2, p.z + Math.sin(a) * 0.9); l.rotation.y = -a; l.rotation.z = -0.35; l.rotation.order = "YZX"; g.add(l); }
  return g; }
function lamp() { const g = new THREE.Group(), m = std(0x3a3e48, 0.5, { metalness: 0.4 }); g.add(mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.2, 8), m, 0, 2.1, 0)); g.add(mesh(new THREE.BoxGeometry(0.7, 0.08, 0.1), m, 0.3, 4.2, 0));
  g.add(mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff8e0, emissive: 0xfff0c0, emissiveIntensity: 0.3 }), 0.62, 4.1, 0, false)); return g; }
function bench() { const g = new THREE.Group(), w = std(0xc88a4a, 0.8), m = std(0x3a3e48, 0.5); g.add(mesh(new THREE.BoxGeometry(1.8, 0.08, 0.5), w, 0, 0.48, 0)); g.add(mesh(new THREE.BoxGeometry(1.8, 0.4, 0.06), w, 0, 0.78, -0.24));
  for (const x of [-0.8, 0.8]) g.add(mesh(new THREE.BoxGeometry(0.06, 0.48, 0.5), m, x, 0.24, 0)); return g; }
function trafficLight() { const g = new THREE.Group(), m = std(0x2a2c34, 0.5); g.add(mesh(new THREE.CylinderGeometry(0.07, 0.08, 3.4, 8), m, 0, 1.7, 0)); g.add(mesh(rbox(0.36, 0.95, 0.3, 0.06), m, 0, 3.6, 0));
  [[0xff3a2a, 3.88], [0xffc02a, 3.6], [0x3aff6a, 3.32]].forEach(([c, y], i) => g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i === 2 ? 1.2 : 0.05 }), 0, y, 0.16, false))); return g; }

export async function createBayWorld(renderer, cfg = {}) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.1, 1200);
  const sky = await hdri(renderer, scene, cfg.hdri ?? "kloofendal_48d_partly_cloudy_puresky_4k.hdr"); sky.apply(scene, 0.55, 1, 0);
  scene.fog = new THREE.Fog(0xa8d4f4, 260, 1000);
  const r = rng(21);

  // ground: grass everywhere, the road and side street, sidewalks, the promenade, the beach, the sea
  const grass = std(0xffffff, 0.95, { map: grassTex() }); grass.map.repeat.set(60, 30);
  scene.add(mesh(new THREE.PlaneGeometry(400, 220).rotateX(-Math.PI / 2), grass, 0, 0, 104, false));
  const asM = std(0xffffff, 0.92, { map: asphaltTex() }); asM.map.repeat.set(40, 2);
  const road = mesh(new THREE.PlaneGeometry(ROAD.x1 - ROAD.x0, ROAD.z1 - ROAD.z0).rotateX(-Math.PI / 2), asM, 0, 0.02, 0, false); scene.add(road);
  const asM2 = asM.clone(); asM2.map = asM.map.clone(); asM2.map.repeat.set(2, 30); asM2.map.needsUpdate = true;
  scene.add(mesh(new THREE.PlaneGeometry(ROAD.sideW, 120).rotateX(-Math.PI / 2), asM2, ROAD.side, 0.021, 64, false));
  const walk = std(0xeadfc8, 0.85);
  scene.add(mesh(new THREE.BoxGeometry(ROAD.x1 - ROAD.x0, 0.14, 2.6), walk, 0, 0.07, 5.3)); scene.add(mesh(new THREE.BoxGeometry(ROAD.x1 - ROAD.x0, 0.14, 2.6), walk, 0, 0.07, -5.3));
  for (const s of [-1, 1]) scene.add(mesh(new THREE.BoxGeometry(2.4, 0.14, 120), walk, ROAD.side + s * (ROAD.sideW / 2 + 1.2), 0.07, 66.6));
  // markings: the yellow dashed centre line, white edges, crosswalks
  const yel = new THREE.MeshBasicMaterial({ color: 0xffd23a }), wht = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let x = ROAD.x0; x < ROAD.x1; x += 4) if (Math.abs(x - ROAD.side) > 6) scene.add(mesh(new THREE.PlaneGeometry(2.0, 0.18).rotateX(-Math.PI / 2), yel, x + 1, 0.03, 0, false));
  for (const z of [-3.7, 3.7]) scene.add(mesh(new THREE.PlaneGeometry(ROAD.x1 - ROAD.x0, 0.14).rotateX(-Math.PI / 2), wht, 0, 0.03, z, false));
  for (let z = 6; z < 126; z += 4) scene.add(mesh(new THREE.PlaneGeometry(0.18, 2.0).rotateX(-Math.PI / 2), yel, ROAD.side, 0.031, z + 1, false));
  for (const cx of [ROAD.side - 6.5, ROAD.side + 6.5, -70]) for (let i = 0; i < 7; i++) scene.add(mesh(new THREE.PlaneGeometry(2.2, 0.6).rotateX(-Math.PI / 2), wht, cx, 0.032, -3.3 + i * 1.1, false));
  // promenade, sand, sea
  const bt = boardTex(); bt.repeat.set(60, 2); scene.add(mesh(new THREE.BoxGeometry(320, 0.3, 5), std(0xffffff, 0.8, { map: bt }), 0, 0.1, -9.1));
  for (let x = -150; x < 150; x += 2.5) scene.add(mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), std(0xffffff, 0.6), x, 0.7, -11.5, false));
  scene.add(mesh(new THREE.BoxGeometry(320, 0.06, 0.08), std(0xffffff, 0.6), 0, 1.1, -11.5, false));
  const st = sandTex(); st.repeat.set(80, 6); const sand = mesh(new THREE.PlaneGeometry(400, 22).rotateX(-Math.PI / 2), std(0xffffff, 0.95, { map: st }), 0, -0.25, -22.5, false); scene.add(sand);
  const seaU = { time: { value: 0 } };
  const seaM = new THREE.MeshStandardMaterial({ color: 0x1f94d0, roughness: 0.4, metalness: 0.0 });
  seaM.onBeforeCompile = (sh) => { sh.uniforms.time = seaU.time; sh.vertexShader = "uniform float time;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      float w = sin(position.x * 0.18 + time * 1.3) * 0.18 + sin(position.y * 0.23 - time * 1.1) * 0.14 + sin((position.x + position.y) * 0.5 + time * 2.0) * 0.05; transformed.z += w;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", "#include <dithering_fragment>\n"); };
  const sea = mesh(new THREE.PlaneGeometry(900, 500, 180, 100).rotateX(-Math.PI / 2), seaM, 0, -0.55, -280, false); sea.receiveShadow = false; scene.add(sea);
  const foamM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }); const foam = mesh(new THREE.PlaneGeometry(400, 1.6).rotateX(-Math.PI / 2), foamM, 0, -0.18, -31.6, false); scene.add(foam);

  // the pier and the ferris wheel
  { const p = PLACES.pier, wood = std(0xb07a48, 0.85); scene.add(mesh(new THREE.BoxGeometry(5, 0.3, 40), std(0xffffff, 0.8, { map: bt.clone() }), p.x, 0.15, -32));
    for (let z = -13; z > -52; z -= 4) for (const s of [-1, 1]) scene.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, 3, 8), wood, p.x + s * 2.3, -1.2, z));
    const fw = new THREE.Group(); fw.position.copy(PLACES.wheel).add(V(0, 11, 0)); scene.add(fw); const rim = std(0xffffff, 0.4, { metalness: 0.3 });
    for (const zz of [-0.8, 0.8]) { const tor = mesh(new THREE.TorusGeometry(9, 0.16, 8, 64), rim, 0, 0, zz); tor.rotation.y = Math.PI / 2; fw.add(tor); }
    const spokes = new THREE.Group(); fw.add(spokes); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, s = mesh(new THREE.BoxGeometry(0.08, 18, 0.08), rim, 0, 0, 0, false); s.rotation.x = a; spokes.add(s);
      const cab = mesh(rbox(1.1, 1.0, 1.1, 0.2), std([0xff5a5a, 0xffd23a, 0x5ab8ff, 0x7ae05a][i % 4], 0.5), 0, Math.cos(a) * 9 - 0.6, Math.sin(a) * 9); cab.userData.a = a; spokes.add(cab); }
    for (const s of [-1, 1]) { const leg = mesh(new THREE.BoxGeometry(0.3, 12.5, 0.3), rim, s * 1.5, -5.5, 0); leg.rotation.z = s * 0.12; fw.add(leg); }
    fw.userData.spokes = spokes; scene.userData.fw = fw; }
  // the lighthouse on its rocks
  { const p = PLACES.lighthouse, g = new THREE.Group(); g.position.copy(p); scene.add(g);
    for (let i = 0; i < 9; i++) { const rk = mesh(new THREE.DodecahedronGeometry(2 + r() * 2), std(0x8a8a90, 0.9), (r() - 0.5) * 8, -0.8, (r() - 0.5) * 8); g.add(rk); }
    for (let i = 0; i < 5; i++) g.add(mesh(new THREE.CylinderGeometry(1.7 - i * 0.12, 1.8 - i * 0.12, 2.6, 24), std(i % 2 ? 0xe83a3a : 0xffffff, 0.6), 0, 1.3 + i * 2.6, 0));
    g.add(mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.6, 16), new THREE.MeshStandardMaterial({ color: 0xfff6c0, emissive: 0xffe680, emissiveIntensity: 0.6, roughness: 0.2 }), 0, 14.6, 0)); g.add(mesh(new THREE.ConeGeometry(1.6, 1.6, 16), std(0xe83a3a, 0.6), 0, 16.2, 0)); }
  // the houses and shops along the north side; hills behind
  const houses = [];
  for (let x = -150, i = 0; x < 150; x += 11 + r() * 3, i++) { if (Math.abs(x - ROAD.side) < 9) continue;
    const w = 7 + r() * 2.5, d = 7 + r() * 2, h = 3.6 + (r() < 0.45 ? 2.6 : 0), cols = [0xffc8d8, 0xfff0b0, 0xb8e8ff, 0xc8f0c0, 0xffd8a8, 0xe0d0ff, 0xffffff], roofs = [0xd84a4a, 0x4a6ad8, 0x3a9a6a, 0xe8883a, 0x6a5a8a];
    const hs = house(r, w, d, h, cols[i % cols.length], roofs[Math.floor(r() * roofs.length)]); hs.position.set(x, 0, 14 + r() * 3); scene.add(hs); houses.push(hs);
    // a fence along the front lawn, a tree or two
    if (r() < 0.7) { const f = std(0xffffff, 0.7); for (let k = -w / 2; k <= w / 2; k += 0.7) scene.add(mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), f, x + k, 0.35, 8.9, false)); scene.add(mesh(new THREE.BoxGeometry(w, 0.08, 0.06), f, x, 0.55, 8.9, false)); }
    const t = tree(r, 0.85 + r() * 0.4); t.position.set(x + w / 2 + 1.6, 0, 9.5 + r() * 2); scene.add(t); }
  for (let i = 0; i < 26; i++) { const hl = mesh(new THREE.SphereGeometry(30 + r() * 30, 20, 12), std([0x7ac85a, 0x6ab84e, 0x8ad46a][i % 3], 0.95), -300 + i * 24, -12, 120 + r() * 70, false); hl.scale.y = 0.5; scene.add(hl); }
  for (let x = -150; x < 150; x += 16) { if (Math.abs(x - PLACES.zone.x) < 7) continue; const l = lamp(); l.position.set(x, 0, 6.3); l.rotation.y = Math.PI; scene.add(l); if (r() < 0.5) { const b = bench(); b.position.set(x + 5, 0.2, -8.2); b.rotation.y = Math.PI; scene.add(b); } }
  for (let x = -148; x < 150; x += 9 + r() * 5) { const p = palm(r); p.position.set(x, -0.1, -15 - r() * 4); scene.add(p); }
  { const tlL = trafficLight(); tlL.position.set(ROAD.side + 5.2, 0, 6.6); tlL.rotation.y = Math.PI; scene.add(tlL); }
  // umbrellas on the beach
  for (let i = 0; i < 14; i++) { const x = -140 + i * 21 + r() * 6, z = -20 - r() * 6, u = new THREE.Group(); u.position.set(x, -0.2, z); scene.add(u);
    u.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), std(0xffffff, 0.6), 0, 1.2, 0)); u.add(mesh(new THREE.ConeGeometry(1.6, 0.6, 12), std([0xff5a5a, 0x5ab8ff, 0xffd23a][i % 3], 0.6), 0, 2.4, 0)); }

  // the set pieces
  const ramp = new THREE.Group(); ramp.position.copy(PLACES.ramp); scene.add(ramp);
  { const sh = new THREE.Shape(); sh.moveTo(-4, 0); sh.lineTo(3.2, 0); sh.lineTo(3.2, 2.4); sh.quadraticCurveTo(0, 0.6, -4, 0); const rg = new THREE.ExtrudeGeometry(sh, { depth: 5.2, bevelEnabled: false }); rg.translate(0, 0, -2.6);
    const rc = canvas(256, 64), rx = rc.getContext("2d"); for (let i = 0; i < 8; i++) { rx.fillStyle = i % 2 ? "#ff8a2a" : "#ffd23a"; rx.fillRect(i * 32, 0, 32, 64); }
    const rt = ctex(rc); rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(0.15, 0.2);
    ramp.add(mesh(rg, std(0xffffff, 0.6, { map: rt }))); ramp.add(mesh(new THREE.BoxGeometry(0.2, 2.4, 5.2), std(0x8a5a3a, 0.8), 3.1, 1.2, 0)); }
  const mailbox = makeMailbox(); mailbox.position.copy(PLACES.mailbox); scene.add(mailbox);
  const zone = makeZone(1.7); zone.position.copy(PLACES.zone); scene.add(zone);
  // the customer's house behind the zone, its own little path
  { const hs = house(r, 8, 7, 3.8, 0xfff0b0, 0x3a9a6a); hs.position.set(PLACES.zone.x, 0, 17); scene.add(hs); scene.add(mesh(new THREE.BoxGeometry(1.4, 0.05, 6), std(0xeadfc8, 0.8), PLACES.zone.x, 0.03, 10.5, false)); }
  const hauler = makeHauler(); scene.add(hauler); const comet = makeComet(); scene.add(comet); comet.position.set(ROAD.side + 2, 0, 40); comet.rotation.y = Math.PI / 2;
  const packages = Array.from({ length: 9 }, (_, i) => { const p = makePackage(0.5 + (i % 3) * 0.1, i + 1); scene.add(p); p.visible = false; return p; });
  const pigeons = Array.from({ length: 34 }, (_, i) => { const p = makePigeon(i + 1); scene.add(p); p.visible = false; return p; });
  const gulls = Array.from({ length: 6 }, (_, i) => { const gg = gull(); scene.add(gg); gg.userData.ph = i * 1.7; return gg; });

  // light: a warm sun high to the south-west, a sky fill. The sun's shadow box follows the action (setFocus)
  const sun = new THREE.DirectionalLight(0xfff2dc, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 160 }); scene.add(sun, sun.target);
  const sunOff = V(-30, 55, -24); const setFocus = (p) => { sun.target.position.copy(p); sun.position.copy(p).add(sunOff); sun.target.updateMatrixWorld(); };
  setFocus(V(0, 0, 0));
  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x8ac06a, 0.7); scene.add(hemi);

  const update = (t) => { seaU.time.value = t; foamM.opacity = 0.55 + 0.25 * Math.sin(t * 1.4); foam.position.z = -31.6 + Math.sin(t * 0.9) * 0.4; zone.userData.update(t, zone.userData.k ?? 1);
    const fw = scene.userData.fw; fw.userData.spokes.rotation.x = t * 0.08; fw.userData.spokes.children.forEach((c) => { if (c.userData.a !== undefined) { const a = c.userData.a + t * 0.08; c.rotation.x = -t * 0.08; } });
    gulls.forEach((gg, i) => { const a = t * 0.25 + i * 1.1; gg.position.set(-20 + Math.cos(a) * (30 + i * 4), 16 + Math.sin(t * 0.7 + i) * 2, -30 + Math.sin(a) * 12); gg.rotation.y = -a; gg.userData.flap(t, gg.userData.ph); }); };

  return { scene, camera, sky, sun, hemi, setFocus, update, ramp, mailbox, zone, hauler, comet, packages, pigeons, houses, sea, sunDir: sunOff.clone().normalize(),
    bloom: { strength: 0.3, radius: 0.5, threshold: 0.92 }, exposure: 1.0, post: {} };
}
