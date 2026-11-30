// Tiny: props for a one-inch Jay. A tabby cat (pupils that go from slits to saucers, a paw that swipes, a pounce),
// a full-size keyboard whose keys press down and light up, and desk clutter that becomes a city (a pencil, a coin,
// a stack of books, an eraser, a sticky note).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
function tex(draw, w = 256, h = 256) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export function makeCat() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const fur = new THREE.MeshStandardMaterial({ roughness: 0.95, map: tex((g, w, h) => { g.fillStyle = "#d8823a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(120,50,10,.55)"; g.fillRect(0, i * 30 + 6, w, 12); } for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? "255,200,140" : "90,40,10"},.15)`; g.fillRect(Math.random() * w, Math.random() * h, 1, 4); } }) });
  const cream = std(0xf2dcc0, { roughness: 0.95 });
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 24), fur); torso.scale.set(1.1, 1.0, 2.0); torso.position.set(0, 0.13, 0); torso.castShadow = true; body.add(torso);
  const headG = new THREE.Group(); headG.position.set(0, 0.24, 0.2); body.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 32, 24), fur); head.scale.set(1.15, 1, 1); head.castShadow = true; headG.add(head);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.04, 20, 16), cream); muzzle.scale.set(1.3, 0.8, 0.9); muzzle.position.set(0, -0.025, 0.068); headG.add(muzzle);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 8), std(0xe87a8a)); nose.position.set(0, -0.008, 0.103); headG.add(nose);
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 4), fur); ear.position.set(0.05 * s, 0.075, -0.005); ear.rotation.set(-0.15, 0, -0.35 * s); headG.add(ear); }
  const eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(0.036 * s, 0.015, 0.068); headG.add(e);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.019, 24, 16), new THREE.MeshPhysicalMaterial({ color: 0xc8d83a, emissive: 0x3a4a08, roughness: 0.05, clearcoat: 1 })); e.add(ball);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 20, 14), new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.1 })); pupil.position.z = 0.007; e.add(pupil); eyes.push({ e, pupil }); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0006, 0.0006, 0.09, 4), std(0xffffff)); w.rotation.z = Math.PI / 2 + (k - 1) * 0.15 * s; w.position.set(0.06 * s, -0.02 - k * 0.006, 0.09); headG.add(w); }
  const legs = []; for (const [x, z] of [[-0.05, 0.13], [0.05, 0.13], [-0.055, -0.12], [0.055, -0.12]]) { const lg = new THREE.Group(); lg.position.set(x, 0.12, z); body.add(lg); const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.09, 6, 10), fur); m.position.y = -0.06; m.castShadow = true; lg.add(m); const paw = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), cream); paw.scale.y = 0.6; paw.position.y = -0.115; lg.add(paw); legs.push(lg); }
  const tailPts = []; for (let i = 0; i <= 10; i++) tailPts.push(new THREE.Vector3(0, 0.15 + i * 0.022, -0.2 - Math.sin(i * 0.25) * 0.07));
  const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 20, 0.018, 8), fur); tail.castShadow = true; body.add(tail);
  return { root, headG, legs, tail,
    // pupil 0 = slit, 1 = saucer; swipe 0..1 lifts and swings the front right paw; pounce 0..1 stretches it out
    pose(t, { pupil = 0, swipe = 0, pounce = 0, look = 0, tilt = 0 } = {}) {
      eyes.forEach(({ pupil: p }) => p.scale.set(0.25 + pupil * 0.75, 1, 1));
      headG.rotation.set(look * 0.2, look, tilt); tail.rotation.y = Math.sin(t * 2) * 0.3;
      legs[1].rotation.set(-swipe * 1.6, 0, -swipe * 0.4); legs[0].rotation.x = -pounce * 1.1; legs[1].rotation.x += -pounce * 1.1; legs[2].rotation.x = pounce * 0.9; legs[3].rotation.x = pounce * 0.9;
      body.rotation.x = -pounce * 0.25; body.scale.z = 1 + pounce * 0.2; } };
}

// a keyboard laid out QWERTY on the desk; press(letter, k) pushes a key down, lit(letter) lights it
export function makeKeyboard() {
  const g = new THREE.Group(), base = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.018, 0.155, 2, 0.006), std(0x15151c, { roughness: 0.4, metalness: 0.3 })); base.position.y = 0.009; base.receiveShadow = true; g.add(base);
  const keys = {}, rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"], K = 0.031;
  const capTex = (ch) => tex((c, w, h) => { c.fillStyle = "#2a2a34"; c.fillRect(0, 0, w, h); c.fillStyle = "#e8e8f0"; c.font = `700 ${ch.length > 1 ? 52 : 120}px 'Chakra Petch', sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(ch, w / 2, h / 2 + 6); }, 128, 128);
  const make = (ch, x, z, w = 0.027) => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: capTex(ch), roughness: 0.5, emissive: 0x000000, emissiveMap: null }); const key = new THREE.Mesh(new RoundedBoxGeometry(w, 0.012, 0.027, 2, 0.003), [std(0x2a2a34), std(0x2a2a34), m, std(0x2a2a34), std(0x2a2a34), std(0x2a2a34)]); key.position.set(x, 0.024, z); key.castShadow = key.receiveShadow = true; g.add(key); keys[ch] = { key, m, y: 0.024 }; };
  rows.forEach((r, ri) => [...r].forEach((ch, ci) => make(ch, -0.2 + ri * 0.012 + ci * K + 0.0, -0.045 + ri * K)));
  make("ENTER", 0.2, -0.015, 0.05); make("SPACE", -0.02, 0.05, 0.17);
  const rgb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.004, 0.004), new THREE.MeshBasicMaterial({ color: 0xff3df0 })); rgb.position.set(0, 0.006, 0.078); g.add(rgb);
  return { group: g, keys, keyPos(ch) { return keys[ch].key.getWorldPosition(new THREE.Vector3()); },
    set(state = {}) { Object.entries(keys).forEach(([ch, k]) => { const s = state[ch] ?? 0; k.key.position.y = k.y - 0.006 * Math.min(1, s); k.m.emissive.setHex(s > 0 ? 0x3dfff0 : 0x000000); k.m.emissiveIntensity = s > 0 ? 0.35 : 0; }); } };
}

export function makeDeskClutter() {
  const g = new THREE.Group();
  const pencil = new THREE.Group(); const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.17, 6), std(0xf2c23a)); shaft.rotation.z = Math.PI / 2; pencil.add(shaft); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0045, 0.018, 6), std(0xe8c89a)); tip.rotation.z = -Math.PI / 2; tip.position.x = 0.094; pencil.add(tip); const er = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0046, 0.012, 8), std(0xe87a9a)); er.rotation.z = Math.PI / 2; er.position.x = -0.09; pencil.add(er); pencil.position.set(0.2, 0.0045, 0.06); pencil.rotation.y = 0.5; pencil.traverse((o) => (o.castShadow = true)); g.add(pencil);
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.0018, 28), std(0xc8b06a, { metalness: 0.9, roughness: 0.3 })); coin.position.set(0.05, 0.001, 0.03); coin.castShadow = true; g.add(coin);
  for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.15), std([0x3a6ad8, 0xd83a3a, 0x3ad87a][i])); b.position.set(0.32, 0.015 + i * 0.03, -0.1); b.rotation.y = i * 0.08; b.castShadow = b.receiveShadow = true; g.add(b); }
  const eraser = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.012, 0.02, 2, 0.003), std(0xf2a0b0)); eraser.position.set(-0.06, 0.006, 0.05); eraser.rotation.y = 0.4; eraser.castShadow = true; g.add(eraser);
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.07), std(0xffe14a, { map: tex((c, w, h) => { c.fillStyle = "#ffe14a"; c.fillRect(0, 0, w, h); c.fillStyle = "#2a2a3a"; c.font = "40px 'Comic Sans MS', cursive"; c.fillText("feed", 40, 100); c.fillText("the cat", 40, 150); }) })); note.rotation.x = -Math.PI / 2; note.position.set(-0.02, 0.0005, 0.1); note.rotation.z = 0.2; g.add(note);
  return g;
}
