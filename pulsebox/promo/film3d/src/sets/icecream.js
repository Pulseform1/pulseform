// 200 MPH: an ice cream truck (a boxy white van with pink and sky-blue stripes, a giant cone on the roof, a serving
// window on the right side that slides up, a back bumper with a grab rail and a ladder), and Grandma (Maya's rig in a
// pink cardigan, silver hair in a bun, glasses). The truck's front is at local -z.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { makeJay } from "../jay.js";
import { glowSprite } from "./common.js";

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
function tex(draw, w = 512, h = 256) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export function makeIceCreamTruck() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const side = tex((c, w, h) => { c.fillStyle = "#fbf8f2"; c.fillRect(0, 0, w, h); c.fillStyle = "#ff7ab8"; c.fillRect(0, h * 0.7, w, h * 0.12); c.fillStyle = "#6ad0ff"; c.fillRect(0, h * 0.84, w, h * 0.07); c.font = "400 64px 'Luckiest Guy', sans-serif"; c.textAlign = "center"; c.fillStyle = "#ff4a9a"; c.fillText("ICE CREAM", w * 0.62, h * 0.32); c.font = "400 34px 'Luckiest Guy', sans-serif"; c.fillStyle = "#3a9ad8"; c.fillText("SOFT SERVE · ROCKET POPS", w * 0.62, h * 0.52); }, 1024, 512);
  const white = std(0xfbf8f2, { roughness: 0.35, metalness: 0.2 }), sideM = new THREE.MeshStandardMaterial({ map: side, roughness: 0.35, metalness: 0.2 });
  const box = new THREE.Mesh(new RoundedBoxGeometry(2.3, 2.3, 4.2, 3, 0.12), [sideM, sideM, white, white, white, white]); box.position.set(0, 1.55, 0.5); box.castShadow = true; body.add(box);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(2.25, 1.6, 1.6, 3, 0.2), white); cab.position.set(0, 1.2, -2.2); cab.castShadow = true; body.add(cab);
  const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.6), new THREE.MeshPhysicalMaterial({ color: 0x1a2a3a, roughness: 0.05, metalness: 0.4 })); wind.position.set(0, 1.62, -3.0); wind.rotation.x = -0.25; wind.rotation.y = Math.PI; body.add(wind);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.4, 0.06), std(0xb8b8c0, { metalness: 0.9, roughness: 0.25 })); grille.position.set(0, 0.7, -3.02); body.add(grille);
  for (const s of [-1, 1]) { const hl = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), new THREE.MeshBasicMaterial({ color: 0xfff2d0 })); hl.position.set(0.75 * s, 0.95, -3.03); hl.rotation.y = Math.PI; body.add(hl); const tl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.04), new THREE.MeshBasicMaterial({ color: 0xff2a3a })); tl.position.set(0.95 * s, 1.0, 2.62); body.add(tl); }
  const wheels = []; for (const [x, z] of [[-1.05, -2.1], [1.05, -2.1], [-1.05, 1.7], [1.05, 1.7]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.32, 24), std(0x0b0b0e, { roughness: 0.7 })); w.rotation.z = Math.PI / 2; w.position.set(x, 0.45, z); body.add(w); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.34, 12), std(0xd8d8e0, { metalness: 0.9, roughness: 0.25 })); hub.rotation.z = Math.PI / 2; hub.position.copy(w.position); body.add(hub); wheels.push(w, hub); }
  // the giant cone on the roof
  const cone = new THREE.Group(); cone.position.set(0, 2.75, 0.4); body.add(cone);
  const waffle = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 20), std(0xd8a05a, { roughness: 0.8 })); waffle.rotation.x = Math.PI; waffle.position.y = 0.45; cone.add(waffle);
  for (const [y, c, r] of [[1.0, 0xff9ac8, 0.42], [1.38, 0xfff2e8, 0.36], [1.68, 0x8a5a3a, 0.26]]) { const sc = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), std(c, { roughness: 0.6 })); sc.position.y = y; cone.add(sc); }
  // the serving window on the right side (+x) and its sliding panel
  const winFrame = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.8), std(0x2a2030, { roughness: 0.8 })); winFrame.position.set(1.16, 1.85, 0.3); winFrame.rotation.y = Math.PI / 2; body.add(winFrame);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.82, 1.42), std(0xff7ab8, { roughness: 0.4 })); panel.position.set(1.18, 1.85, 0.3); body.add(panel);
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 1.5), std(0xd8d8e0, { metalness: 0.8, roughness: 0.3 })); ledge.position.set(1.3, 1.43, 0.3); body.add(ledge);
  const inside = new THREE.PointLight(0xfff2d8, 2.5, 3, 1.5); inside.position.set(0.4, 2.1, 0.3); body.add(inside);
  // the back: bumper, grab rail, ladder
  const steel = std(0xc8c8d0, { metalness: 0.9, roughness: 0.25 });
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 0.35), steel); bumper.position.set(0, 0.55, 2.75); body.add(bumper);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 10), steel); rail.rotation.z = Math.PI / 2; rail.position.set(0, 2.05, 2.68); body.add(rail);
  for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8), steel); post.rotation.x = Math.PI / 2; post.position.set(0.75 * s, 2.05, 2.63); body.add(post); }
  // tunes: a speaker horn on the cab roof
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 14, 1, true), steel); horn.rotation.x = -Math.PI / 2; horn.position.set(0, 2.1, -2.3); body.add(horn);
  const exhaust = []; for (let i = 0; i < 10; i++) { const s = glowSprite(0xaab0c0, 0.6, 0); g.add(s); exhaust.push(s); }
  const flames = []; for (let i = 0; i < 6; i++) { const s = glowSprite(0xff8a3a, 0.5, 0); g.add(s); flames.push(s); }
  return { group: g, body, panel, rail,
    set(t, { speed = 0, window = 0, nitro = 0 } = {}) { wheels.forEach((w) => (w.rotation.x = -t * speed * 2.2)); body.position.y = speed > 0 ? Math.sin(t * 23) * 0.015 * Math.min(1, speed / 20) : 0; body.rotation.x = speed > 0 ? -0.01 : 0;
      panel.position.y = 1.85 + window * 0.82; cone.rotation.y = t * 0.6;
      exhaust.forEach((s, i) => { const k = ((t * 2 + i / 10) % 1); s.position.set(-0.7 + Math.sin(i) * 0.1, 0.4 + k * 0.5, 2.8 + k * (1 + speed * 0.05)); s.material.opacity = speed > 0 ? 0.25 * (1 - k) : 0; s.scale.setScalar(0.4 + k * 1.2); });
      flames.forEach((s, i) => { s.position.set((i % 2 ? 0.7 : -0.7), 0.45, 2.9 + i * 0.15); s.material.opacity = nitro * (0.8 - i * 0.1) * (0.7 + 0.3 * Math.sin(t * 40 + i)); s.scale.setScalar(0.5 + i * 0.12); }); } };
}

export function makeGrandma() {
  const r = makeJay({ variant: "maya" }), card = new THREE.MeshPhysicalMaterial({ color: 0xd85a8a, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0xffa8c8) }), silver = std(0xd8d8e0, { roughness: 0.6 });
  r.root.traverse((o) => { if (!o.isMesh) return; const hx = o.material?.color?.getHex(); if (hx === 0x7a4dff) o.material = card; else if (hx === 0x2b1a12) o.material = silver; });
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), silver); bun.position.set(0, 0.28, -0.12); r.J.head.add(bun);
  const glasses = new THREE.Group(); r.J.head.add(glasses); for (const s of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.01, 6, 20), std(0xc8a24a, { metalness: 0.9 })); ring.position.set(0.1 * s, 0.03, 0.27); glasses.add(ring); }
  return r;
}
