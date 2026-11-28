// Dead Air: the haunted house on the job. Outside: a dead two-story house in fog, seen from the back of the van (three
// tools on the shelf). Downstairs: a long hallway with peeling wallpaper and three bare bulbs that flicker when it hunts.
// The stairs going up into the dark. Upstairs (off to one side of the scene): the bedroom, with a bed high enough to hide
// under, a wardrobe, a window of moonlight and the open door. Plus the tools: EMF reader, thermometer, spirit box.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { labelTexture } from "../textures.js";

function canvas(w, h, draw, rep = [1, 1]) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
const grime = (g, w, h, n, a = 0.15) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(16,12,8,${Math.random() * a})`; const x = Math.random() * w, y = Math.random() * h, r = 4 + Math.random() * 46; g.beginPath(); g.ellipse(x, y, r, r * (0.3 + Math.random()), Math.random() * 3, 0, 7); g.fill(); } };
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
export const BED_ROOM = new THREE.Vector3(20, 0, 0);   // where the upstairs bedroom is

export function createDeadHouse() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x010101); scene.fog = new THREE.FogExp2(0x020203, 0.14);
  const camera = new THREE.PerspectiveCamera(62, 1080 / 1920, 0.02, 80);
  const paper = canvas(512, 512, (g, w, h) => { g.fillStyle = "#5a5446"; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { g.fillStyle = "rgba(120,96,70,.35)"; g.fillRect(x + 20, 0, 6, h); g.fillStyle = "rgba(40,30,20,.3)"; for (let y = 10; y < h; y += 48) { g.beginPath(); g.ellipse(x + 44, y, 7, 11, 0, 0, 7); g.fill(); } }
    grime(g, w, h, 140, 0.22); for (let i = 0; i < 14; i++) { g.fillStyle = "#3a3226"; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x + (Math.random() - 0.5) * 70, y + (Math.random() - 0.2) * 70); g.fill(); }   // torn patches
    for (let i = 0; i < 30; i++) { const x = Math.random() * w, y = Math.random() * h * 0.3, len = 60 + Math.random() * 300; const gr = g.createLinearGradient(0, y, 0, y + len); gr.addColorStop(0, "rgba(30,20,10,.35)"); gr.addColorStop(1, "rgba(30,20,10,0)"); g.fillStyle = gr; g.fillRect(x, y, 3 + Math.random() * 5, len); } }, [3, 1]);
  const planks = canvas(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = ["#2e2218", "#271c14", "#33261b", "#2a1f16"][i % 4]; g.fillRect(0, i * 64, w, 64); g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(0, i * 64, w, 3); } grime(g, w, h, 80, 0.3); }, [2, 6]);
  const ceilM = std({ color: 0x3a3630 }), paperM = std({ map: paper }), floorM = std({ map: planks, roughness: 0.6 }), dark = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const box = (w, h, d, m, x, y, z, parent = scene) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; };
  const plane = (w, h, m, x, y, z, ry = 0, rx = 0, parent = scene) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); p.receiveShadow = true; parent.add(p); return p; };
  // ===== downstairs hallway: x in [-1.2, 1.2], z from 4 to -11, ceiling 2.7
  const HW = 2.4, HH = 2.7, Z0 = 4, Z1 = -11, L = Z0 - Z1, ZC = (Z0 + Z1) / 2;
  plane(HW, L, floorM, 0, 0, ZC, 0, -Math.PI / 2); plane(HW, L, ceilM, 0, HH, ZC, 0, Math.PI / 2);
  for (const s of [-1, 1]) plane(L, HH, paperM, s * HW / 2, HH / 2, ZC, -s * Math.PI / 2);
  plane(HW, HH, paperM, 0, HH / 2, Z0, Math.PI); plane(HW, HH, paperM, 0, HH / 2, Z1);
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, z = 1.5 - i * 3.2; plane(0.95, 2.05, dark, s * (HW / 2 - 0.004), 1.03, z, -s * Math.PI / 2);   // doorways onto black rooms
    for (const [w, h, dz, y] of [[0.07, 2.1, -0.5, 1.05], [0.07, 2.1, 0.5, 1.05], [1.07, 0.07, 0, 2.1]]) box(0.04, h, w, std({ color: 0x241a12 }), s * (HW / 2 - 0.02), y, z + dz); }
  const frames = []; for (let i = 0; i < 5; i++) { const s = i % 2 ? -1 : 1, z = 0.2 - i * 2.4; const f = box(0.03, 0.5, 0.38, std({ color: 0x1a140e }), s * (HW / 2 - 0.02), 1.6, z); f.rotation.x = (i % 3 - 1) * 0.06; frames.push(f); }   // picture frames, crooked
  // three bare bulbs that flicker
  const bulbs = []; for (let i = 0; i < 3; i++) { const z = 1.2 - i * 4.6, cord = box(0.008, 0.5, 0.008, std({ color: 0x111111 }), 0, HH - 0.25, z);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshStandardMaterial({ color: 0x332a20, emissive: 0xffc070, emissiveIntensity: 0 })); b.position.set(0, HH - 0.55, z); scene.add(b);
    const l = new THREE.PointLight(0xffb868, 0, 6, 1.7); l.position.copy(b.position); l.castShadow = i === 0; scene.add(l); bulbs.push({ b, l, cord }); }
  // the stairs at the end, going up to the left into the dark
  const stairM = std({ color: 0x2a1e15 }); for (let k = 0; k < 13; k++) box(1.0, 0.2, 0.3, stairM, -0.7, 0.1 + k * 0.205, -6.6 - k * 0.3);
  box(0.06, 0.9, 4.0, std({ color: 0x1e150e }), -0.18, 2.0, -8.5).rotation.x = -0.6;
  const upGlow = new THREE.SpotLight(0xdfe6ff, 0, 7, 0.5, 0.6, 1.4); upGlow.position.set(-0.7, 3.4, -10.4); upGlow.target.position.set(0.2, 2.6, -10.4); scene.add(upGlow, upGlow.target);   // Maya's flashlight, turning the corner
  // ===== the bedroom upstairs (centred on BED_ROOM): 4 x 4.5, ceiling 2.6, door in the +z wall, window in the -x wall
  const R = new THREE.Group(); R.position.copy(BED_ROOM); scene.add(R);
  const RW = 4, RD = 4.5, RH = 2.6;
  plane(RW, RD, floorM, 0, 0, 0, 0, -Math.PI / 2, R); plane(RW, RD, ceilM, 0, RH, 0, 0, Math.PI / 2, R);
  plane(RD, RH, paperM, -RW / 2, RH / 2, 0, Math.PI / 2, 0, R); plane(RD, RH, paperM, RW / 2, RH / 2, 0, -Math.PI / 2, 0, R); plane(RW, RH, paperM, 0, RH / 2, -RD / 2, 0, 0, R);
  for (const [w, x] of [[1.2, -1.4], [1.6, 1.2]]) plane(w, RH, paperM, x, RH / 2, RD / 2, Math.PI, 0, R);
  plane(1.2, RH - 2.1, paperM, -0.2, 2.1 + (RH - 2.1) / 2, RD / 2, Math.PI, 0, R);
  plane(1.2, 2.1, dark, -0.2, 1.05, RD / 2 + 0.2, Math.PI, 0, R);   // the doorway: black hall beyond
  const win = plane(0.9, 1.1, new THREE.MeshBasicMaterial({ color: 0x1c2a44 }), -RW / 2 + 0.01, 1.5, -0.8, Math.PI / 2, 0, R);
  const moon = new THREE.SpotLight(0x8ea8e0, 22, 9, 0.5, 0.5, 1.3); moon.position.set(-RW / 2 - 1.5, 2.2, -0.8); moon.target.position.set(0.3, 0, 0.2); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); R.add(moon, moon.target);
  // the bed: a frame on legs (0.42 m of dark underneath), mattress, a blanket hanging down one side
  const bed = new THREE.Group(); bed.position.set(0.6, 0, -0.9); R.add(bed); const BL = 2.0, BW = 1.4, BH = 0.42;
  const woodM = std({ color: 0x2a1c12 }); box(BW, 0.06, BL, woodM, 0, BH, 0, bed); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.07, BH, 0.07, woodM, x * (BW / 2 - 0.04), BH / 2, z * (BL / 2 - 0.04), bed);
  for (let k = 0; k < 7; k++) box(BW - 0.1, 0.025, 0.08, woodM, 0, BH - 0.03, -BL / 2 + 0.15 + k * 0.28, bed);   // slats (seen from underneath)
  box(BW - 0.04, 0.18, BL - 0.04, std({ color: 0x6a665c }), 0, BH + 0.12, 0, bed);
  const blanket = box(BW + 0.06, 0.03, BL * 0.7, std({ color: 0x4a3a3a, roughness: 1 }), 0, BH + 0.23, 0.25, bed); const hang = box(0.03, 0.32, BL * 0.7, blanket.material, BW / 2 + 0.03, BH + 0.08, 0.25, bed); void hang;
  box(0.55, 0.12, 0.35, std({ color: 0x8a867a }), 0, BH + 0.26, -BL / 2 + 0.3, bed);
  box(1.0, 2.0, 0.55, std({ color: 0x241810 }), RW / 2 - 0.35, 1.0, -RD / 2 + 0.6, R).rotation.y = -Math.PI / 2;   // wardrobe
  // ===== outside: the house in fog, from the back of the van (centred at x = -30)
  const O = new THREE.Group(); O.position.set(-30, 0, 0); scene.add(O);
  const grass = plane(60, 60, std({ color: 0x0c100a }), 0, 0, -10, 0, -Math.PI / 2, O); void grass;
  const sidingT = canvas(256, 256, (g, w, h) => { g.fillStyle = "#3a3832"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, y, w, 2); } grime(g, w, h, 60, 0.3); }, [4, 3]);
  const houseM = std({ map: sidingT }); box(9, 6.2, 7, houseM, 0, 3.1, -16, O); const roof = new THREE.Mesh(new THREE.ConeGeometry(6.6, 2.6, 4), std({ color: 0x1a1816 })); roof.position.set(0, 7.5, -16); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.8); O.add(roof);
  const winM = new THREE.MeshBasicMaterial({ color: 0x050505 }), litM = new THREE.MeshBasicMaterial({ color: 0x9a7a40 });
  for (const [x, y, lit] of [[-2.8, 1.8, 0], [2.8, 1.8, 0], [-2.8, 4.6, 0], [2.8, 4.6, 1]]) plane(1.2, 1.4, lit ? litM : winM, x, y, -12.49, 0, 0, O);
  const upWin = O.children[O.children.length - 1];
  plane(1.2, 2.2, winM, 0, 1.1, -12.49, 0, 0, O); box(10, 0.15, 2, std({ color: 0x241e18 }), 0, 0.6, -11.6, O);
  const tree = new THREE.Group(); tree.position.set(-6.5, 0, -10); O.add(tree); { const tm = std({ color: 0x121010 }); box(0.35, 6, 0.35, tm, 0, 3, 0, tree); for (let i = 0; i < 6; i++) { const br = box(0.1, 2.4, 0.1, tm, 0, 4 + i * 0.35, 0, tree); br.rotation.z = (i % 2 ? 1 : -1) * (0.7 + i * 0.1); br.position.x += (i % 2 ? 1 : -1) * 0.8; } }
  const moonO = new THREE.DirectionalLight(0x7088c0, 1.1); moonO.position.set(10, 20, 10); moonO.target.position.set(-30, 0, -14); scene.add(moonO, moonO.target);
  const van = new THREE.Group(); van.position.set(-30, 0, 2); scene.add(van);   // the van's back doors and shelf around the camera
  { const vm = std({ color: 0x1a1c20, metalness: 0.4, roughness: 0.5 }); box(0.08, 2.0, 1.8, vm, -1.0, 1.4, 0, van); box(0.08, 2.0, 1.8, vm, 1.0, 1.4, 0, van); box(2.1, 0.08, 1.8, vm, 0, 2.4, 0, van); box(2.1, 0.08, 1.8, vm, 0, 0.42, 0, van);
    const shelf = box(0.5, 0.04, 1.4, std({ color: 0x2a2a2a }), -0.72, 1.1, 0.1, van); void shelf;
    const vl = new THREE.PointLight(0xd8e8ff, 0.5, 3, 2); vl.position.set(0, 2.2, 0.5); van.add(vl); }
  // ===== the tools: EMF reader (5 lights), thermometer (a number), spirit box (red letters)
  const mkLabel = (draw, w = 256, h = 96) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; let last = null; return { t, draw: (...a) => { const k = JSON.stringify(a); if (k === last) return; last = k; draw(c.getContext("2d"), ...a); t.needsUpdate = true; } }; };
  const emf = new THREE.Group(); { const b = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.16, 0.025, 2, 0.008), std({ color: 0x20262a, roughness: 0.4 })); emf.add(b);
    emf.userData.leds = [0x3dff6a, 0x9dff3d, 0xffe23d, 0xff9a3d, 0xff3d3d].map((c, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: 0x151515 })); m.position.set(-0.022 + i * 0.011, 0.05, 0.014); m.userData.on = c; emf.add(m); return m; }); }
  const thermoD = mkLabel((g, v) => { g.fillStyle = "#0a1210"; g.fillRect(0, 0, 256, 96); g.font = "700 64px 'Chakra Petch', monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = v < 0 ? "#7ad8ff" : "#c8ffd8"; g.fillText(`${v.toFixed(1)}°`, 128, 50); });
  const thermo = new THREE.Group(); { const b = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.14, 0.03, 2, 0.008), std({ color: 0xc8c4b8, roughness: 0.5 })); thermo.add(b); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.02), new THREE.MeshBasicMaterial({ map: thermoD.t })); s.position.set(0, 0.035, 0.016); thermo.add(s); }
  const boxD = mkLabel((g, text, k) => { g.fillStyle = "#120404"; g.fillRect(0, 0, 512, 128); g.font = "700 92px 'Chakra Petch', monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "#ff2a1a"; g.shadowBlur = 16; g.fillStyle = `rgba(255,58,40,${k})`; g.fillText(text, 256, 68); }, 512, 128);
  const sbox = new THREE.Group(); { const b = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.17, 0.04, 2, 0.01), std({ color: 0x15151a, roughness: 0.4 })); sbox.add(b); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.0225), new THREE.MeshBasicMaterial({ map: boxD.t })); s.position.set(0, 0.05, 0.021); sbox.add(s);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.22), std({ color: 0x888888, metalness: 0.8 })); ant.position.set(0.04, 0.19, 0); ant.rotation.z = -0.2; sbox.add(ant);
    const grill = new THREE.Mesh(new THREE.CircleGeometry(0.028, 20), std({ color: 0x050505 })); grill.position.set(0, -0.03, 0.021); sbox.add(grill); }
  [emf, thermo, sbox].forEach((g) => { g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(g); });
  // the flashlight on the camera, a faint fill
  const torch = new THREE.SpotLight(0xfff2dc, 40, 14, 0.4, 0.6, 1.4); torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.bias = -0.0005; scene.add(torch, torch.target);
  const fill = new THREE.HemisphereLight(0x2a3038, 0x060504, 0.04); scene.add(fill);
  const fwd = new THREE.Vector3();
  return {
    scene, camera, R, bed, emf, thermo, sbox, upGlow, upWin, bloom: { strength: 0.4, radius: 0.4, threshold: 0.9 }, HH, BH,
    // torch: flashlight 0..1; bulbs: 0 off .. 1 on, flicker: 0..1 (it's hunting); emfLevel 0..5; temp; boxText/boxK; mayaGlow: her light at the top of the stairs
    update(t, { torch: tb = 1, bulbs: bon = 0, flicker = 0, emfLevel = 0, temp = 12, boxText = "", boxK = 0, mayaGlow = 0, moonK = 1, fog = 0.14 } = {}) {
      scene.fog.density = fog;
      torch.position.copy(camera.position).add(new THREE.Vector3(-0.14, -0.02, 0.05).applyQuaternion(camera.quaternion)); camera.getWorldDirection(fwd); torch.target.position.copy(camera.position).addScaledVector(fwd, 5); torch.intensity = 40 * tb;
      bulbs.forEach((B, i) => { const fl = flicker > 0 ? ((Math.sin(t * 43 + i * 7) + Math.sin(t * 17.3 + i * 3) * 0.9 + Math.sin(t * 5.1)) > 0.6 ? 1 : 0.02) : 1; const k = bon * fl; B.b.material.emissiveIntensity = k * 2.2; B.l.intensity = k * 3.2; B.b.position.x = Math.sin(t * 1.3 + i) * 0.02; });
      emf.userData.leds.forEach((m, i) => m.material.color.set(i < emfLevel ? m.userData.on : 0x151515)); thermoD.draw(temp); boxD.draw(boxText, boxK);
      upGlow.intensity = mayaGlow * 18; moon.intensity = 22 * moonK;
      fill.intensity = window.dbgFill ?? 0.04;
      frames.forEach((f, i) => (f.rotation.x = (i % 3 - 1) * 0.06 + (flicker ? Math.sin(t * 30 + i) * 0.01 * flicker : 0)));
    },
  };
}
