// CUBE CLASH set: a bright cartoon world. A round game-show platform floating over a toon sea, a candy-striped sweeper
// bar spinning out of a motor pillar with the Pulsebox cube on top, and eight cute cube characters (each one a free
// Pulsebox game, with a hat to match). The cubes move exactly as the physics sim recorded them
// (tools/cubesim.mjs -> public/films/cube-clash/sim.json); faces, squash-and-stretch, splashes and swim rings are
// drawn on top of that motion from what the sim says happened.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { V, clamp, lerp, canvas, ctex } from "./kit.js";
import { gradientSky } from "./common.js";

// the eight: body colour, darker shade (mouth, rim), HUD colour
export const LOOK = {
  "Hyperlane":   { body: 0xff4fd8, dark: "#7a0b62", hud: "#ff4fd8" },
  "Neon Drop":   { body: 0x9dff3a, dark: "#2f6a06", hud: "#b6ff3a" },
  "Block Blast": { body: 0xffd21f, dark: "#7a5600", hud: "#ffd21f" },
  "Orbit Hop":   { body: 0x3d86ff, dark: "#0b2a72", hud: "#4f95ff" },
  "Cart Rush":   { body: 0xff3b30, dark: "#6e0c08", hud: "#ff4b40" },
  "Sky Ace":     { body: 0x8fe3ff, dark: "#145a78", hud: "#9fe8ff" },
  "Pocket Bowl": { body: 0xff8a1e, dark: "#6e3600", hud: "#ff9a3a" },
  "The Hollow":  { body: 0x5b3d8f, dark: "#1c0f33", hud: "#b48cff" },
  // Cube Chaos adds eight more
  "Pizza Empire": { body: 0xffe2a8, dark: "#7a4a10", hud: "#ffd9a0" },
  "Tank Trouble": { body: 0x6f9a3a, dark: "#26380d", hud: "#8fc24a" },
  "Cluck Launch": { body: 0xfdfdfd, dark: "#6a5a4a", hud: "#ffffff" },
  "Fruit Frenzy": { body: 0x3dffc8, dark: "#0a6a50", hud: "#5dffd0" },
  "Heist Crew":   { body: 0x434a63, dark: "#0d0f18", hud: "#a3acd0" },
  "Flop Hoops":   { body: 0xc9a0ff, dark: "#4a2a7a", hud: "#d2b0ff" },
  "Tiny Kingdom": { body: 0x00b3a4, dark: "#004a44", hud: "#21d8c7" },
  "Sea Battle":   { body: 0xa8743f, dark: "#3a2210", hud: "#d39a5e" },
};

// ------------------------------------------------------------------ toon materials + outlines
export const GRAD = (() => { const d = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...o });
const INK = new THREE.Color(0x1a1030);
export function outlineMat(thick, color = INK) {
  return new THREE.ShaderMaterial({ uniforms: { thick: { value: thick }, color: { value: new THREE.Color(color) } }, side: THREE.BackSide,
    vertexShader: "uniform float thick; void main(){ vec3 p = position + normal * thick; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }",
    fragmentShader: "uniform vec3 color; void main(){ gl_FragColor = vec4(color, 1.0); }" });
}
export function inked(geo, mat, thick = 0.035) { const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; g.add(m, new THREE.Mesh(geo, outlineMat(thick))); g.main = m; return g; }

// ------------------------------------------------------------------ the faces (a canvas per cube, redrawn each frame)
export function drawFace(g, f, L) {
  const S = 256; g.clearRect(0, 0, S, S); g.lineJoin = "round"; g.lineCap = "round";
  const ink = "#160c26", ey = 104 + (f.squint || 0) * 6, ex = 56, px = (f.lookX || 0) * 9, py = (f.lookY || 0) * 7;
  // cheeks
  g.fillStyle = "rgba(255,120,160,.45)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 84, 160, 22, 13, 0, 0, 7); g.fill(); }
  const eye = (cx) => {
    if (f.mood === "out" || f.mood === "float") {   // X eyes
      g.strokeStyle = ink; g.lineWidth = 13; const r = 20; g.beginPath(); g.moveTo(cx - r, ey - r); g.lineTo(cx + r, ey + r); g.moveTo(cx + r, ey - r); g.lineTo(cx - r, ey + r); g.stroke(); return;
    }
    if (f.mood === "hit") {   // squeezed shut: > <
      const s = cx < 128 ? 1 : -1; g.strokeStyle = ink; g.lineWidth = 12; g.beginPath(); g.moveTo(cx - 20 * s, ey - 18); g.lineTo(cx + 16 * s, ey); g.lineTo(cx - 20 * s, ey + 18); g.stroke(); return;
    }
    if (f.mood === "win") {   // happy arcs ^ ^
      g.strokeStyle = ink; g.lineWidth = 13; g.beginPath(); g.arc(cx, ey + 12, 22, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); return;
    }
    const open = f.blink ? 0.12 : 1, big = f.mood === "scared" ? 1.18 : 1;
    const rw = 30 * big, rh = 36 * big * open;
    g.fillStyle = "#fff"; g.strokeStyle = ink; g.lineWidth = 8; g.beginPath(); g.ellipse(cx, ey, rw, Math.max(4, rh), 0, 0, 7); g.fill(); g.stroke();
    if (open > 0.5) {
      const pr = f.mood === "scared" ? 10 : f.mood === "jump" ? 17 : 15, shake = f.mood === "scared" ? Math.sin(f.t * 70) * 2.5 : 0;
      g.fillStyle = ink; g.beginPath(); g.arc(cx + px + shake, ey + py + 4, pr, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(cx + px + shake - pr * 0.35, ey + py - pr * 0.3 + 4, pr * 0.32, 0, 7); g.fill();
    }
    if (f.mood === "jump" || f.mood === "scared") {   // brows
      g.strokeStyle = ink; g.lineWidth = 10; const s = cx < 128 ? 1 : -1, up = f.mood === "scared" ? -1 : 1;
      g.beginPath(); g.moveTo(cx - 24 * s, ey - 48 - (up < 0 ? 6 : 0)); g.lineTo(cx + 20 * s, ey - 48 + up * 10); g.stroke();
    }
  };
  eye(128 - ex); eye(128 + ex);
  // mouth
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 10; const my = 176;
  if (f.mood === "scared") { g.beginPath(); g.ellipse(128, my + 4, 14, 18, 0, 0, 7); g.fill(); }
  else if (f.mood === "out") { g.beginPath(); g.ellipse(128, my + 6, 24, 30, 0, 0, 7); g.fill(); g.fillStyle = "#ff6b8a"; g.beginPath(); g.ellipse(128, my + 22, 14, 10, 0, 0, 7); g.fill(); }
  else if (f.mood === "hit") { g.beginPath(); for (let k = 0; k <= 8; k++) { const x = 92 + k * 9, y = my + (k % 2 ? -7 : 7); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  else if (f.mood === "float") { g.beginPath(); g.arc(128, my + 22, 22, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  else if (f.mood === "jump" || f.mood === "win") {   // big open grin
    g.beginPath(); g.moveTo(90, my - 8); g.quadraticCurveTo(128, my + 58, 166, my - 8); g.closePath(); g.fill();
    g.fillStyle = "#ff6b8a"; g.beginPath(); g.ellipse(128, my + 18, 16, 9, 0, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.fillRect(104, my - 8, 48, 9);
  } else { g.beginPath(); g.arc(128, my - 14, 26, Math.PI * 0.18, Math.PI * 0.82); g.stroke(); }
}

// ------------------------------------------------------------------ hats, one per game
function hat(name, L) {
  const g = new THREE.Group(), y0 = 0.6;
  const add = (geo, mat, x, y, z, t = 0.025) => { const m = inked(geo, mat, t); m.position.set(x, y, z); g.add(m); return m; };
  if (name === "Hyperlane") {          // hover-racer: a visor band and a rear spoiler
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), toon(0x2a2a3a), -0.3, y0 + 0.14, -0.42).rotation.z = 0;
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), toon(0x2a2a3a), 0.3, y0 + 0.14, -0.42);
    const wing = add(new RoundedBoxGeometry(1.05, 0.08, 0.32, 2, 0.03), toon(0x16e0ff), 0, y0 + 0.4, -0.45); wing.rotation.x = -0.18;
    add(new RoundedBoxGeometry(1.0, 0.16, 0.12, 2, 0.05), toon(0x16e0ff, { emissive: 0x0a6a80 }), 0, 0.42, 0.58);
  } else if (name === "Neon Drop") {   // a glowing antenna
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8), toon(0x2a2a3a), 0, y0 + 0.27, 0);
    const ball = add(new THREE.SphereGeometry(0.16, 18, 12), new THREE.MeshBasicMaterial({ color: 0xe8ff7a }), 0, y0 + 0.6, 0, 0.02); g.glow = ball;
  } else if (name === "Block Blast") { // a little stack of puzzle blocks
    const cols = [0x3d86ff, 0xff3b30, 0x9dff3a, 0x3d86ff]; [[-0.2, 0, 0], [0.2, 0, 0], [0.2, 0.4, 0], [-0.2, 0, -0.4]].forEach(([x, y, z], i) => add(new RoundedBoxGeometry(0.38, 0.38, 0.38, 2, 0.06), toon(cols[i]), x, y0 + 0.2 + y, z + 0.1));
  } else if (name === "Orbit Hop") {   // a tiny planet with a ring, orbiting
    const p = new THREE.Group(); p.position.y = y0 + 0.55; g.add(p); g.spin = p;
    const pl = inked(new THREE.SphereGeometry(0.22, 20, 14), toon(0xffb43d), 0.02); p.add(pl);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 40), toon(0xffffff)); ring.rotation.x = 1.2; p.add(ring);
    const moon = inked(new THREE.SphereGeometry(0.08, 12, 8), toon(0xdddddd), 0.015); moon.position.x = 0.55; p.add(moon);
  } else if (name === "Cart Rush") {   // a traffic cone
    add(new THREE.CylinderGeometry(0.05, 0.34, 0.7, 20), toon(0xff7a1a), 0, y0 + 0.37, 0);
    add(new THREE.CylinderGeometry(0.19, 0.25, 0.12, 20), toon(0xffffff), 0, y0 + 0.36, 0, 0.012);
    add(new RoundedBoxGeometry(0.8, 0.06, 0.8, 2, 0.03), toon(0xff7a1a), 0, y0 + 0.03, 0, 0.015);
  } else if (name === "Sky Ace") {     // aviator cap with a propeller, and goggles
    add(new THREE.SphereGeometry(0.42, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x8a5a2b), 0, y0 - 0.02, 0);
    const prop = new THREE.Group(); prop.position.y = y0 + 0.5; g.add(prop); g.spin = prop;
    prop.add(inked(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8), toon(0x444444), 0.015));
    for (const s of [-1, 1]) { const b = inked(new RoundedBoxGeometry(0.5, 0.03, 0.12, 2, 0.015), toon(s > 0 ? 0xff3b30 : 0xffd21f), 0.012); b.position.set(s * 0.25, 0.08, 0); prop.add(b); }
    for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.13, 0.04, 8, 20), toon(0x5a3a1a), s * 0.2, 0.47, 0.58, 0.012);
  } else if (name === "Pocket Bowl") { // a football helmet: shell, stripe and face mask
    add(new THREE.SphereGeometry(0.66, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), toon(0xffffff), 0, 0.25, -0.05);
    add(new RoundedBoxGeometry(0.16, 0.1, 1.2, 2, 0.04), toon(0x1f4dff), 0, 0.86, -0.05, 0.015);
  } else if (name === "Pizza Empire") {   // a slice of pizza, worn like a flat cap
    const sh = new THREE.Shape(); sh.moveTo(-0.5, -0.42); sh.lineTo(0.5, -0.42); sh.lineTo(0, 0.62); sh.closePath();
    const sl = add(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), toon(0xffc23d), 0, y0 + 0.05, 0.05, 0.02);
    sl.rotation.x = -Math.PI / 2 + 0.12;
    const crust = add(new THREE.CapsuleGeometry(0.09, 0.95, 4, 10), toon(0xc8782a), 0, y0 + 0.12, 0.44, 0.02); crust.rotation.z = Math.PI / 2;
    for (const [x, z] of [[-0.18, 0.2], [0.17, 0.18], [0, -0.15]]) add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 16), toon(0xe0322a), x, y0 + 0.19, z, 0.012);
  } else if (name === "Tank Trouble") {   // a little tank turret with a barrel
    add(new THREE.SphereGeometry(0.4, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x4d6b25), 0, y0 - 0.02, -0.05);
    const gun = add(new THREE.CylinderGeometry(0.07, 0.08, 0.75, 12), toon(0x3a521b), 0, y0 + 0.2, 0.38, 0.02); gun.rotation.x = Math.PI / 2 - 0.15;
    add(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 12), toon(0x2a3a12), 0, y0 + 0.26, 0.76, 0.015).rotation.x = Math.PI / 2 - 0.15;
  } else if (name === "Cluck Launch") {   // a chicken comb and two tiny wings
    for (const [z, r] of [[0.22, 0.16], [0, 0.2], [-0.22, 0.16]]) add(new THREE.SphereGeometry(r, 16, 12), toon(0xff2a2a), 0, y0 + 0.08 + r * 0.6, z, 0.018);
    for (const s of [-1, 1]) { const wg = add(new THREE.SphereGeometry(0.3, 16, 12), toon(0xfdfdfd), s * 0.62, 0.05, -0.05, 0.025); wg.scale.set(0.35, 0.8, 1); wg.rotation.z = s * 0.4; g.wings = (g.wings || []).concat(wg); }
  } else if (name === "Fruit Frenzy") {   // a pair of cherries on a stalk
    for (const s of [-1, 1]) { add(new THREE.SphereGeometry(0.2, 18, 14), toon(0xff1f4a), s * 0.2, y0 + 0.2, 0.05, 0.02); const st = add(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), toon(0x2f8a1a), s * 0.1, y0 + 0.52, 0.02, 0.01); st.rotation.z = -s * 0.42; }
    const leaf = add(new THREE.SphereGeometry(0.16, 12, 8), toon(0x4fd33a), 0.12, y0 + 0.78, 0, 0.012); leaf.scale.set(1.3, 0.35, 0.7);
  } else if (name === "Heist Crew") {     // a black beanie with a rolled brim
    add(new THREE.SphereGeometry(0.58, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x15161f), 0, y0 - 0.12, 0);
    add(new THREE.TorusGeometry(0.58, 0.1, 10, 32), toon(0x22232f), 0, y0 - 0.1, 0, 0.02).rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(0.12, 12, 10), toon(0x22232f), 0, y0 + 0.5, 0, 0.015);
  } else if (name === "Flop Hoops") {     // a basketball balanced on a sweatband
    const bc = canvas(256, 128), bg = bc.getContext("2d"); bg.fillStyle = "#ff7a1a"; bg.fillRect(0, 0, 256, 128); bg.strokeStyle = "#1a1030"; bg.lineWidth = 6;
    for (const x of [64, 192]) { bg.beginPath(); bg.moveTo(x, 0); bg.lineTo(x, 128); bg.stroke(); } bg.beginPath(); bg.moveTo(0, 64); bg.lineTo(256, 64); bg.stroke();
    for (const x of [0, 128]) { bg.beginPath(); bg.ellipse(x + 64, 64, 40, 64, 0, 0, 7); bg.stroke(); }
    const ball = add(new THREE.SphereGeometry(0.34, 24, 16), toon(0xffffff, { map: ctex(bc) }), 0, y0 + 0.36, 0, 0.02); g.spin = ball;
    add(new RoundedBoxGeometry(1.26, 0.16, 1.26, 2, 0.06), toon(0xffffff), 0, 0.42, 0, 0.02);
    add(new RoundedBoxGeometry(1.27, 0.05, 1.27, 2, 0.02), toon(0xff2a3d), 0, 0.42, 0, 0.01);
  } else if (name === "Tiny Kingdom") {   // a gold crown with gems
    add(new THREE.CylinderGeometry(0.4, 0.38, 0.24, 24, 1, true), toon(0xffc61a, { side: THREE.DoubleSide }), 0, y0 + 0.12, 0, 0.02);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; add(new THREE.ConeGeometry(0.1, 0.24, 8), toon(0xffc61a), Math.cos(a) * 0.36, y0 + 0.36, Math.sin(a) * 0.36, 0.012);
      add(new THREE.SphereGeometry(0.05, 8, 6), toon([0xff2a5a, 0x2ad1ff, 0x9dff3a][k % 3]), Math.cos(a) * 0.41, y0 + 0.13, Math.sin(a) * 0.41, 0.008); }
  } else if (name === "Sea Battle") {     // a pirate captain's hat
    const crown = add(new THREE.SphereGeometry(0.42, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x15121c), 0, y0 - 0.02, 0); crown.scale.set(1, 0.85, 0.9);
    const brim = add(new THREE.CylinderGeometry(0.8, 0.44, 0.34, 3, 1, true), toon(0x15121c, { side: THREE.DoubleSide }), 0, y0 + 0.12, 0, 0.02); brim.rotation.y = Math.PI / 2;
    add(new THREE.TorusGeometry(0.44, 0.03, 6, 3), toon(0xffc61a), 0, y0 + 0.02, 0, 0.008).rotation.set(Math.PI / 2, 0, Math.PI / 2);
    const skull = add(new THREE.SphereGeometry(0.09, 12, 10), toon(0xffffff), 0, y0 + 0.2, 0.37, 0.01); skull.scale.z = 0.5;
  } else if (name === "The Hollow") {  // a pointy dark hood
    add(new THREE.ConeGeometry(0.55, 1.1, 24), toon(0x2a1a48), 0, y0 + 0.52, -0.05).rotation.x = -0.12;
    add(new THREE.TorusGeometry(0.55, 0.07, 8, 28), toon(0x2a1a48), 0, y0 + 0.02, -0.02).rotation.x = Math.PI / 2;
  }
  return g;
}

export function makeCube(name) {
  const L = LOOK[name], root = new THREE.Group(), body = new THREE.Group(); root.add(body);   // root: position + squash (world up); body: rotation
  const box = inked(new RoundedBoxGeometry(1.2, 1.2, 1.2, 5, 0.17), toon(L.body), 0.045); body.add(box);
  const c = canvas(256, 256), g = c.getContext("2d"), tex = ctex(c);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), toon(0xffffff, { map: tex, transparent: true, alphaTest: 0.02, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  face.position.z = 0.602; body.add(face);
  const h = hat(name, L); body.add(h);
  // swim ring, for after the splash
  const ringC = canvas(256, 16), rg = ringC.getContext("2d"); for (let i = 0; i < 8; i++) { rg.fillStyle = i % 2 ? "#ffffff" : "#ff3b30"; rg.fillRect(i * 32, 0, 32, 16); }
  const swim = inked(new THREE.TorusGeometry(0.95, 0.28, 14, 36), toon(0xffffff, { map: ctex(ringC) }), 0.04); swim.rotation.x = Math.PI / 2; swim.visible = false; root.add(swim);
  return { name, L, root, body, face, g, tex, hat: h, swim, last: "" };
}

// a little fan-shaped smear behind each arm of the sweeper (shows its speed)
function smearGeo(r0, r1, ang, n = 24) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) { const a = -(i / n) * ang; for (const [r, v] of [[r0, 0], [r1, 1]]) { pos.push(Math.cos(a) * r, 0, -Math.sin(a) * r); uv.push(i / n, v); } }
  for (let i = 0; i < n; i++) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); return geo;
}

export async function createCubeClash() {
  const sim = await (await fetch("./films/cube-clash/sim.json")).json(), A = sim.arena;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1080 / 1920, 0.2, 3000);
  scene.fog = new THREE.Fog(0xbfe9ff, 120, 900);
  scene.add(gradientSky([[0, "#2f8cff"], [0.32, "#6cc0ff"], [0.49, "#c9efff"], [0.5, "#bfe9ff"], [1, "#bfe9ff"]], { radius: 1500 }));

  // ---------------------------------------------------------------- lights
  scene.add(new THREE.HemisphereLight(0xd8f0ff, 0x8a7ab0, 1.25));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.4); sun.position.set(30, 60, 25); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.left = sc.bottom = -16; sc.right = sc.top = 16; sc.near = 20; sc.far = 140; scene.add(sun, sun.target);

  // ---------------------------------------------------------------- the sea (toon shader: bands, glints, foam round the pillar)
  const seaU = { time: { value: 0 }, fogCol: { value: new THREE.Color(0xbfe9ff) } };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000, 1, 1), new THREE.ShaderMaterial({ uniforms: seaU, fog: false,
    vertexShader: "varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position,1.); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float time; uniform vec3 fogCol; varying vec3 wp;
      float h(vec2 p){ return sin(p.x*0.21+time*0.9)*sin(p.y*0.17-time*0.7) + 0.6*sin((p.x+p.y)*0.37+time*1.4) + 0.35*sin((p.x-p.y)*0.61-time*1.9); }
      void main(){
        float d = length(wp.xz), w = h(wp.xz);
        vec3 deep = vec3(0.06,0.50,0.88), mid = vec3(0.10,0.58,0.93);
        float w2 = h(wp.xz * 2.3 + 7.0);
        vec3 c = mix(deep, mid, step(0.2, w));
        float line = 1.0 - smoothstep(0.0, 0.07, abs(w2 - 1.05));
        c = mix(c, vec3(0.75,0.93,1.0), line * 0.85);
        float foam = smoothstep(4.2, 2.4, d + 0.5*sin(atan(wp.z,wp.x)*9. + time*2.));
        c = mix(c, vec3(1.0), step(0.5, foam));
        float f = smoothstep(150., 900., length(wp.xz - cameraPosition.xz));
        gl_FragColor = vec4(mix(c, fogCol, f), 1.0);
        #include <colorspace_fragment>
      }` }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = A.water; scene.add(sea);

  // ---------------------------------------------------------------- the platform
  const top = (() => {   // the floor graphic: soft checker field, lime ring, hot-pink rim band with the name on it
    const N = 2048, c = canvas(N, N), g = c.getContext("2d"), m = N / 2, s = m / A.R;
    g.fillStyle = "#f4efff"; g.fillRect(0, 0, N, N);
    g.save(); g.beginPath(); g.arc(m, m, 8.15 * s, 0, 7); g.clip();
    const cell = 1.2 * s; for (let y = 0; y < N / cell; y++) for (let x = 0; x < N / cell; x++) if ((x + y) % 2) { g.fillStyle = "#e3d8ff"; g.fillRect(x * cell, y * cell, cell, cell); }
    g.restore();
    for (const [r, col, w] of [[8.15, "#c6ff3d", 0.22], [5.6, "rgba(160,120,255,.35)", 0.08], [3.4, "rgba(160,120,255,.35)", 0.08]]) { g.strokeStyle = col; g.lineWidth = w * s; g.beginPath(); g.arc(m, m, r * s, 0, 7); g.stroke(); }
    g.fillStyle = "#ff3df0"; g.beginPath(); g.arc(m, m, A.R * s, 0, 7); g.arc(m, m, 8.26 * s, 0, 7, true); g.fill();
    g.font = `400 ${0.52 * s}px 'Luckiest Guy', sans-serif`; g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    const txt = "PULSEBOX • CUBE CLASH • ", r = 8.62 * s; let a = 0;
    for (let rep = 0; rep < 3; rep++) for (const ch of txt) { const w = g.measureText(ch).width; a += w / 2 / r; g.save(); g.translate(m + Math.cos(a) * r, m + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.fillText(ch, 0, 0); g.restore(); a += w / 2 / r + 0.004; }
    return ctex(c);
  })();
  const platform = new THREE.Group(); scene.add(platform);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(A.R, A.R, 1.2, 96), [toon(0x3a1d6e), toon(0xffffff, { map: top }), toon(0x3a1d6e)]);
  disc.position.y = -0.6; disc.receiveShadow = true; disc.castShadow = true; platform.add(disc);
  const discO = new THREE.Mesh(new THREE.CylinderGeometry(A.R, A.R, 1.2, 96), outlineMat(0.06)); discO.position.y = -0.6; platform.add(discO);
  const under = inked(new THREE.CylinderGeometry(A.R - 0.2, 2.3, 4.2, 64), toon(0x6a3fc0), 0.06); under.position.y = -1.2 - 2.1; platform.add(under);
  const stem = inked(new THREE.CylinderGeometry(2.3, 2.6, 6, 40), toon(0x6a3fc0), 0.05); stem.position.y = -5.4 - 3 + 0.2; platform.add(stem);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3a0 }), 72);
  const mtx = new THREE.Matrix4(); for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; mtx.makeTranslation(Math.cos(a) * (A.R + 0.04), -0.6, Math.sin(a) * (A.R + 0.04)); bulbs.setMatrixAt(i, mtx); } platform.add(bulbs);

  // ---------------------------------------------------------------- the motor pillar + the Pulsebox cube on top
  const stripes = (() => { const c = canvas(512, 256), g = c.getContext("2d"); g.fillStyle = "#2a1450"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#c6ff3d"; for (let i = -4; i < 12; i++) { g.beginPath(); g.moveTo(i * 64, 256); g.lineTo(i * 64 + 32, 256); g.lineTo(i * 64 + 96, 0); g.lineTo(i * 64 + 64, 0); g.fill(); } const t = ctex(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); return t; })();
  const hub = inked(new THREE.CylinderGeometry(A.hub, A.hub, A.hubH, 48), toon(0xffffff, { map: stripes }), 0.05); hub.position.y = A.hubH / 2; scene.add(hub);
  const cap = inked(new THREE.CylinderGeometry(A.hub + 0.15, A.hub + 0.15, 0.35, 48), toon(0xff3df0), 0.04); cap.position.y = A.hubH + 0.17; scene.add(cap);
  const logo = (() => { const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = "#120a26"; g.fillRect(0, 0, 512, 512);
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    g.strokeStyle = "#c6ff3d"; g.lineWidth = 30; rr(116, 96, 280, 280, 64); g.stroke(); g.fillStyle = "#c6ff3d"; rr(176, 190, 160, 32, 16); g.fill(); rr(176, 258, 160, 32, 16); g.fill();
    g.font = "700 74px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText("PULSEBOX", 256, 462); return ctex(c); })();
  const pcube = inked(new RoundedBoxGeometry(1.6, 1.6, 1.6, 5, 0.22), new THREE.MeshToonMaterial({ color: 0xffffff, map: logo, gradientMap: GRAD, emissive: 0xffffff, emissiveMap: logo, emissiveIntensity: 0.35 }), 0.06);
  pcube.position.y = A.hubH + 0.35 + 0.9; scene.add(pcube);

  // ---------------------------------------------------------------- the sweeper
  const barTex = (() => { const c = canvas(512, 64), g = c.getContext("2d"); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#ff2a3d"; g.beginPath(); g.moveTo(i * 32, 64); g.lineTo(i * 32 + 32, 64); g.lineTo(i * 32 + 64, 0); g.lineTo(i * 32 + 32, 0); g.fill(); } const t = ctex(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(1, 6); return t; })();
  const sweeper = new THREE.Group(); sweeper.position.y = A.barY; scene.add(sweeper);
  const pole = inked(new THREE.CylinderGeometry(A.barH + 0.02, A.barH + 0.02, A.barL * 2, 28), toon(0xffffff, { map: barTex }), 0.045); pole.rotation.z = Math.PI / 2; sweeper.add(pole);
  for (const s of [-1, 1]) { const end = inked(new THREE.SphereGeometry(0.46, 22, 14), toon(0xffd21f), 0.04); end.position.x = s * A.barL; sweeper.add(end); }
  const smearTex = (() => { const c = canvas(256, 8), g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgba(255,255,255,.75)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 8); return ctex(c); })();
  const smearM = new THREE.MeshBasicMaterial({ map: smearTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 });
  for (const s of [0, Math.PI]) { const sm = new THREE.Mesh(smearGeo(A.hub, A.barL + 0.4, 0.55), smearM); sm.rotation.y = s; sweeper.add(sm); }

  // ---------------------------------------------------------------- far away: clouds, islands, a Pulsebox blimp
  const cloudM = toon(0xffffff, { emissive: 0x6080a0, emissiveIntensity: 0.25 });
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const c = new THREE.Group(), a = rnd() * Math.PI * 2, d = 160 + rnd() * 380, n = 5 + Math.floor(rnd() * 5), sz = 6 + rnd() * 12;
    for (let k = 0; k < n; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(sz * (0.5 + rnd() * 0.6), 16, 12), cloudM); b.position.set((k - n / 2) * sz * 0.7, rnd() * sz * 0.4, (rnd() - 0.5) * sz); c.add(b); }
    c.position.set(Math.cos(a) * d, 10 + rnd() * 70, Math.sin(a) * d); c.lookAt(0, c.position.y, 0); scene.add(c);
  }
  for (const [x, z, r] of [[-180, -260, 40], [240, -320, 55], [320, 160, 34], [-300, 220, 46]]) {
    const isl = new THREE.Group(); isl.add(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.15, r * 1.2, 2, 40), toon(0xffe3a0)));
    const hill = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x4fd36a)); hill.scale.y = 0.45; hill.position.y = 0.8; isl.add(hill);
    isl.position.set(x, A.water, z); scene.add(isl);
  }
  const blimp = new THREE.Group(); scene.add(blimp);
  const env = inked(new THREE.SphereGeometry(6, 32, 18), toon(0x2a1450), 0.18); env.scale.set(2.4, 1, 1); blimp.add(env);
  for (const [y, z] of [[3.8, 0], [-3.8, 0], [0, 3.8], [0, -3.8]]) { const fin = inked(new RoundedBoxGeometry(4, y ? 3 : 0.4, z ? 3 : 0.4, 2, 0.15), toon(0xc6ff3d), 0.1); fin.position.set(-13, y * 0.6, z * 0.6); blimp.add(fin); }
  const ban = (() => { const c = canvas(1024, 256), g = c.getContext("2d"); g.fillStyle = "#c6ff3d"; g.fillRect(0, 0, 1024, 256); g.fillStyle = "#120a26"; g.font = "400 120px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("PULSEBOX", 512, 138); return ctex(c); })();
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(13, 3.2), toon(0xffffff, { map: ban })); b.position.set(0, 0, s * 6.05); if (s < 0) b.rotation.y = Math.PI; blimp.add(b); }

  // ---------------------------------------------------------------- the cubes
  const cubes = sim.names.map((n) => { const c = makeCube(n); scene.add(c.root); return c; });
  const N = cubes.length, PF = sim.poseFps;
  // what happened to each cube, from the sim: big hits (bar / another cube), jumps, landings
  const ev = sim.names.map(() => ({ bar: [], bump: [], jumps: [], lands: [] }));
  for (const h of sim.hits) {
    const [t, i, j, imp, mat] = h;
    if (mat === "bar" && imp > 1.5) { const e = ev[i].bar; if (!e.length || t - e[e.length - 1].t > 0.4) e.push({ t, imp }); else e[e.length - 1].imp = Math.max(e[e.length - 1].imp, imp); }
    if (mat === "cube" && imp > 2) for (const [a, b] of [[i, j], [j, i]]) { const e = ev[a].bump; if (!e.length || t - e[e.length - 1].t > 0.4) e.push({ t, imp, by: b }); }
  }
  sim.jumps.forEach(([t, i]) => ev[i].jumps.push(t));
  for (let i = 0; i < N; i++) for (let k = 2; k < sim.pose.length; k++) { const y0 = sim.pose[k - 2][i * 7 + 1], y1 = sim.pose[k][i * 7 + 1]; if (y0 > 0.66 && y1 <= 0.66 && y0 - y1 > 0.04 && y1 > 0.3) ev[i].lands.push(k / PF); }
  const outT = sim.out.map((o) => (o ? o.t : Infinity)), splT = sim.splash.map((s) => (s ? s.t : Infinity));
  const winner = sim.names.findIndex((_, i) => !sim.out[i]), endT = Math.max(...outT.filter(isFinite));

  // ---------------------------------------------------------------- splashes: a crown of drops + a ring, per cube
  const dropM = toon(0xffffff, { emissive: 0x5ab8ff, emissiveIntensity: 0.4 }), ringM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const splashes = cubes.map((_, i) => {
    const g = new THREE.Group(); g.visible = false; scene.add(g); const drops = [];
    for (let k = 0; k < 16; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.22 + (k % 3) * 0.08, 10, 8), dropM); const a = (k / 16) * Math.PI * 2 + (k % 2) * 0.2; drops.push({ m: d, vx: Math.cos(a) * (2.5 + (k % 4)), vz: Math.sin(a) * (2.5 + (k % 4)), vy: 7 + (k % 5) * 1.6 }); g.add(d); }
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.1, 1, 20, 1, true), dropM); g.add(col);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.2, 40), ringM.clone()); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
    return { g, drops, col, ring };
  });

  // ---------------------------------------------------------------- driving everything from sim time st
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), qa = new THREE.Quaternion();
  function poseAt(i, st, out = new THREE.Vector3(), q = null) {
    if (typeof i === "string") i = sim.names.indexOf(i);
    const f = clamp(st * PF, 0, sim.pose.length - 1.001), j = Math.floor(f), k = f - j, P = sim.pose[j], Q = sim.pose[j + 1], o = i * 7;
    out.set(lerp(P[o], Q[o], k), lerp(P[o + 1], Q[o + 1], k), lerp(P[o + 2], Q[o + 2], k));
    if (q) { q0.set(P[o + 3], P[o + 4], P[o + 5], P[o + 6]); q1.set(Q[o + 3], Q[o + 4], Q[o + 5], Q[o + 6]); q.slerpQuaternions(q0, q1, k); }
    return out;
  }
  // where a cube is (floating in the sea after its splash)
  function posAt(i, st, out = new THREE.Vector3()) {
    if (typeof i === "string") i = sim.names.indexOf(i);
    if (st > splT[i]) { const s = sim.splash[i], d = st - splT[i], k = 1 - Math.exp(-d * 1.2), dir = V(s.x, 0, s.z).normalize();
      return out.set(s.x + dir.x * k * 3, A.water + 0.25 - 1.6 * Math.exp(-d * 3) * Math.sin(Math.min(d * 5, Math.PI)) + Math.sin(st * 2.4 + i) * 0.12, s.z + dir.z * k * 3); }
    return poseAt(i, st, out);
  }
  function smoothAt(i, st, w = 0.3, n = 9) { const s = new THREE.Vector3(), v = new THREE.Vector3(); for (let j = 0; j < n; j++) s.add(posAt(i, st - (w * j) / (n - 1), v)); return s.multiplyScalar(1 / n); }
  function barAt(st) { const f = clamp(st * PF, 0, sim.bar.length - 1.001), j = Math.floor(f); return lerp(sim.bar[j], sim.bar[j + 1], f - j); }
  const omegaAt = (st) => (barAt(st + 0.05) - barAt(st - 0.05)) / 0.1;
  const recent = (list, st, w) => { for (let k = list.length - 1; k >= 0; k--) { const t = list[k].t ?? list[k]; if (t <= st) return st - t < w ? st - t : null; } return null; };
  const alive = (st) => sim.names.map((n, i) => i).filter((i) => !(outT[i] <= st));

  const p = new THREE.Vector3(), pv = new THREE.Vector3();
  function play(st, t = st) {
    const th = barAt(st), w = omegaAt(st);
    sweeper.rotation.y = -th; pcube.rotation.y = -th * 0.25 + 0.6; smearM.opacity = clamp((w - 0.9) / 2.2) * 0.35;
    seaU.time.value = t;
    blimp.position.set(Math.cos(t * 0.03 + 2.2) * 95, 34, Math.sin(t * 0.03 + 2.2) * 95 - 20); blimp.rotation.y = -(t * 0.03 + 2.2) - Math.PI / 2 + Math.PI;
    for (let i = 0; i < N; i++) {
      const c = cubes[i];
      if (st > splT[i] + 0.15) {   // floating in the sea, swim ring on
        posAt(i, st, p); c.root.position.copy(p); c.root.scale.set(1, 1, 1);
        const d = st - splT[i]; c.body.quaternion.setFromEuler(new THREE.Euler(Math.sin(st * 1.9 + i) * 0.12, d * 0.3 + i, Math.cos(st * 1.6 + i) * 0.12));
        c.swim.visible = true; const k = clamp((d - 0.15) / 0.35); c.swim.scale.setScalar(k < 1 ? 1.25 - 0.25 * Math.cos(k * 9) * (1 - k) : 1); c.swim.position.y = -0.25;
      } else {
        c.swim.visible = false;
        poseAt(i, st, p, qa); c.body.quaternion.copy(qa);
        // squash & stretch: stretch with vertical speed in the air, squash on landing and just before a jump
        const vy = (poseAt(i, st + 1 / PF, pv).y - poseAt(i, st - 1 / PF, pv).y) * PF / 2;
        let s = 1; const air = p.y > 0.72;
        if (air) s = 1 + clamp(Math.abs(vy) / 12) * 0.14;
        const ld = recent(ev[i].lands, st, 0.4); if (ld !== null) s *= 1 - 0.24 * Math.exp(-ld / 0.07) * Math.cos(ld * 22);
        const nj = ev[i].jumps.find((x) => x > st); if (nj !== undefined && nj - st < 0.1) s *= 1 - 0.18 * (1 - (nj - st) / 0.1);
        c.root.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); c.root.position.set(p.x, p.y - (air ? 0 : 0.6 * (1 - s)), p.z);
      }
      // the face
      const f = { t: st, mood: "idle", blink: (st * 0.9 + i * 0.37) % 3.1 < 0.12, lookX: Math.sin(st * 0.7 + i * 2) * 0.6, lookY: 0 };
      const r = Math.hypot(p.x, p.z), phi = Math.atan2(p.z, p.x), hw = 0.6 / Math.max(r, 1);
      const dF = (((phi - th - hw) % Math.PI) + Math.PI) % Math.PI, tF = w > 0.05 ? dF / w : 99;
      if (st >= outT[i] || r > A.R + 0.15) f.mood = st > splT[i] + 0.15 ? "float" : "out";
      else if (recent(ev[i].bar, st, 0.55) !== null || recent(ev[i].bump, st, 0.45) !== null) f.mood = "hit";
      else if (i === winner && st > endT + 0.4) f.mood = "win";
      else if (p.y > 0.8) f.mood = "jump";
      else if (tF < 0.45) { f.mood = "scared"; f.lookX = -0.9; }
      if (window.thumbFace && window.thumbFace[c.name]) f.mood = window.thumbFace[c.name];
      const key = `${f.mood}${f.blink}${Math.round(f.lookX * 8)}${f.mood === "scared" ? Math.round(st * 70) % 6 : ""}`;
      if (key !== c.last) { drawFace(c.g, f, c.L); c.tex.needsUpdate = true; c.last = key; }
      if (c.hat.spin) c.hat.spin.rotation.y = st * (c.name === "Sky Ace" ? 22 : 2.2);
      // splash
      const sp = splashes[i], d = st - splT[i];
      sp.g.visible = d >= 0 && d < 1.6;
      if (sp.g.visible) { const s = sim.splash[i]; sp.g.position.set(s.x, A.water, s.z);
        sp.drops.forEach((q) => { q.m.position.set(q.vx * d, Math.max(-1, q.vy * d - 0.5 * 22 * d * d), q.vz * d); q.m.scale.setScalar(clamp(1.3 - d * 0.8)); });
        const ck = clamp(d / 0.18), cd = clamp((d - 0.25) / 0.5); sp.col.scale.set(1 + d * 1.2, Math.max(0.01, 3.4 * ck * (1 - cd)), 1 + d * 1.2); sp.col.position.y = sp.col.scale.y / 2; sp.col.visible = cd < 1;
        sp.ring.scale.setScalar(1 + d * 3.2); sp.ring.material.opacity = clamp(1 - d / 1.6) * 0.9; }
    }
  }
  function shadowAt(c, size = 16) { sun.target.position.copy(c); sun.position.copy(c).add(V(30, 60, 25)); const s = sun.shadow.camera; s.left = s.bottom = -size; s.right = s.top = size; s.updateProjectionMatrix(); sun.target.updateMatrixWorld(); }
  play(0);
  return { scene, camera, sim, A, cubes, ev, outT, splT, winner, endT, play, posAt, poseAt, smoothAt, barAt, omegaAt, alive, shadowAt, LOOK, sweeper, pcube, blimp, sun,
    bloom: { strength: 0.18, radius: 0.35, threshold: 0.95 }, exposure: 1.0 };
}
