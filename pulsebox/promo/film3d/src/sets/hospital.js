// Still Here: Saint Verity Hospital, Ward B. A long dead corridor seen through a flashlight: grimy two-tone walls,
// lino floor, dead fluorescent tubes (one still flickering), doors left ajar onto black rooms, a gurney with a sheet over
// something, a wheelchair, lockers, the fuse box, fuses on the floor, the note, and Elevator 3 at the end: steel doors,
// a red lamp, and a display that shows a floor number. Shots render it small and blow it up, like the game does.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { labelTexture } from "../textures.js";

const W = 3.2, H = 2.9, Z0 = 4, Z1 = -32.5;
function canvas(w, h, draw, rep = [1, 1]) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
const grime = (g, w, h, n, a = 0.12) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(20,16,10,${Math.random() * a})`; const x = Math.random() * w, y = Math.random() * h, r = 4 + Math.random() * 40; g.beginPath(); g.ellipse(x, y, r, r * (0.4 + Math.random()), Math.random() * 3, 0, 7); g.fill(); } };

export function createHospital() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x010102); scene.fog = new THREE.FogExp2(0x020203, 0.1);
  const camera = new THREE.PerspectiveCamera(62, 1080 / 1920, 0.03, 60);
  const L = Z0 - Z1;
  const floorT = canvas(512, 512, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#3f453a" : "#30352d"; g.fillRect(x * 64, y * 64, 64, 64); } grime(g, w, h, 160, 0.22); g.strokeStyle = "rgba(0,0,0,.35)"; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } }, [W / 1.6, L / 1.6]);
  const wallT = canvas(512, 512, (g, w, h) => { g.fillStyle = "#6a7366"; g.fillRect(0, 0, w, h); g.fillStyle = "#2c3830"; g.fillRect(0, h * 0.55, w, h * 0.45); g.fillStyle = "#2a332c"; g.fillRect(0, h * 0.55 - 8, w, 8);
    grime(g, w, h, 120, 0.14); for (let i = 0; i < 26; i++) { const x = Math.random() * w, y = Math.random() * h * 0.5, len = 40 + Math.random() * 200; const gr = g.createLinearGradient(0, y, 0, y + len); gr.addColorStop(0, "rgba(30,24,14,.35)"); gr.addColorStop(1, "rgba(30,24,14,0)"); g.fillStyle = gr; g.fillRect(x, y, 2 + Math.random() * 4, len); } }, [L / 3.2, 1]);
  const ceilT = canvas(256, 256, (g, w, h) => { g.fillStyle = "#77776f"; g.fillRect(0, 0, w, h); g.strokeStyle = "#3a3a36"; g.lineWidth = 3; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } grime(g, w, h, 40, 0.25); }, [W / 1.2, L / 1.2]);
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), std({ map: floorT, roughness: 0.45 })); floor.rotation.x = -Math.PI / 2; floor.position.z = (Z0 + Z1) / 2; floor.receiveShadow = true; scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, L), std({ map: ceilT })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, (Z0 + Z1) / 2); scene.add(ceil);
  for (const s of [-1, 1]) { const wall = new THREE.Mesh(new THREE.PlaneGeometry(L, H), std({ map: wallT })); wall.rotation.y = -s * Math.PI / 2; wall.position.set(s * W / 2, H / 2, (Z0 + Z1) / 2); wall.receiveShadow = true; scene.add(wall);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, L), std({ color: 0x6a6a62, metalness: 0.4, roughness: 0.5 })); rail.position.set(s * (W / 2 - 0.04), 0.95, (Z0 + Z1) / 2); scene.add(rail); }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), std({ map: wallT })); back.position.set(0, H / 2, Z0); back.rotation.y = Math.PI; scene.add(back);
  // doors, both sides, some open onto black rooms; numbered
  const doorM = std({ color: 0x5a4c3c }), dark = new THREE.MeshBasicMaterial({ color: 0x000000 }), doors = [];
  for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, z = 1 - i * 4.3;
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.1), dark); hole.position.set(s * (W / 2 - 0.005), 1.05, z); hole.rotation.y = -s * Math.PI / 2; scene.add(hole);
    const hinge = new THREE.Group(); hinge.position.set(s * (W / 2 - 0.03), 0, z + 0.5); scene.add(hinge);
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.08, 1.0), doorM); d.position.set(0, 1.04, -0.5); d.castShadow = true; hinge.add(d);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), new THREE.MeshStandardMaterial({ color: 0x0a0d10, roughness: 0.1, metalness: 0.5 })); win.rotation.y = -s * Math.PI / 2; win.position.set(-s * 0.03, 1.5, -0.5); hinge.add(win);
    hinge.rotation.y = [0, 0.55, 0, 0, 1.1, 0, 0.3][i] * -s; doors.push(hinge);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.12), new THREE.MeshBasicMaterial({ map: labelTexture(`B-${11 + i}`, { w: 256, h: 96, px: 70, color: "#d8d0c0" }), transparent: true })); sign.rotation.y = -s * Math.PI / 2; sign.position.set(s * (W / 2 - 0.01), 2.3, z); scene.add(sign); }
  // the lights: dead tubes, one that flickers; a hanging WARD B sign
  const tubes = []; for (let i = 0; i < 8; i++) { const tb = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 1.3), new THREE.MeshStandardMaterial({ color: 0x2a2a28, emissive: 0xdff0e8, emissiveIntensity: 0 })); tb.position.set(0, H - 0.03, 2 - i * 4.6); scene.add(tb); tubes.push(tb); }
  const tubeLight = new THREE.PointLight(0xcfe8dc, 0, 7, 1.6); tubeLight.position.set(0, H - 0.2, 2 - 3 * 4.6); scene.add(tubeLight);
  const ward = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.34), new THREE.MeshStandardMaterial({ map: labelTexture("WARD  B", { w: 512, h: 144, px: 96, color: "#1a1a1a" }), color: 0xd8d4c6, roughness: 0.8, side: THREE.DoubleSide })); ward.position.set(0, H - 0.42, -1.5); scene.add(ward);
  // props
  const metal = std({ color: 0x8a8c88, metalness: 0.6, roughness: 0.45 }), sheet = std({ color: 0xcfcabb, roughness: 0.95 });
  const gurney = new THREE.Group(); gurney.position.set(1.0, 0, -5.5); gurney.rotation.y = 0.08; scene.add(gurney);
  { const top = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 1.9), metal); top.position.y = 0.78; gurney.add(top);
    for (const [x, z] of [[-0.3, -0.85], [0.3, -0.85], [-0.3, 0.85], [0.3, 0.85]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.74), metal); l.position.set(x, 0.39, z); gurney.add(l); }
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.2, 6, 12), sheet); body.rotation.x = Math.PI / 2; body.scale.set(1.25, 1, 0.65); body.position.set(0, 0.92, 0.05); gurney.add(body);   // something under the sheet
    const headB = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), sheet); headB.position.set(0, 0.95, -0.78); gurney.add(headB);
    const drape = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.5, 1.7), sheet); drape.position.set(0, 0.6, 0.05); gurney.add(drape); }
  const chair = new THREE.Group(); chair.position.set(-1.05, 0, -13); chair.rotation.y = 0.9; scene.add(chair);
  { for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 24), metal); w.rotation.y = Math.PI / 2; w.position.set(0.26 * s, 0.32, 0); chair.add(w); }
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.44), std({ color: 0x2a2a2e })); seat.position.y = 0.5; chair.add(seat);
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.05), std({ color: 0x2a2a2e })); bk.position.set(0, 0.78, -0.22); chair.add(bk); }
  const iv = new THREE.Group(); iv.position.set(1.25, 0, -9); scene.add(iv);
  { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.9), metal); pole.position.y = 0.95; iv.add(pole); const bag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.04), std({ color: 0x9a3a3a, transparent: true, opacity: 0.8 })); bag.position.set(0.08, 1.7, 0); iv.add(bag); }
  const lockerM = std({ color: 0x5e666a, metalness: 0.5, roughness: 0.55 });
  for (let i = 0; i < 6; i++) { const lk = new THREE.Mesh(new RoundedBoxGeometry(0.45, 1.9, 0.5, 2, 0.02), lockerM); lk.position.set(1.33, 0.95, -18 - i * 0.48); lk.castShadow = true; scene.add(lk);
    const vent = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.12), dark); vent.rotation.y = -Math.PI / 2; vent.position.set(1.33 - 0.226, 1.6, -18 - i * 0.48); scene.add(vent); }
  const fusebox = new THREE.Group(); fusebox.position.set(-1.55, 1.35, -10); scene.add(fusebox);
  { const bx = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.45), std({ color: 0x3a4038, metalness: 0.4 })); fusebox.add(bx);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.09), new THREE.MeshBasicMaterial({ map: labelTexture("FUSES", { w: 256, h: 80, px: 60, color: "#e8d24a" }), transparent: true })); lab.rotation.y = Math.PI / 2; lab.position.set(0.062, 0.2, 0); fusebox.add(lab); }
  const fuses = []; for (const [x, z] of [[0.6, -3.2], [-0.8, -11.5], [0.4, -21.5]]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0xffd24a, emissive: 0xffb020, emissiveIntensity: 0.6 })); f.rotation.z = Math.PI / 2; f.position.set(x, 0.05, z); scene.add(f); fuses.push(f); }
  // the note
  const noteT = canvas(512, 680, (g, w, h) => { g.fillStyle = "#d9cfb4"; g.fillRect(0, 0, w, h); grime(g, w, h, 30, 0.15); g.fillStyle = "#0a0806"; g.font = "700 46px 'Comic Sans MS', 'Segoe Print', cursive"; g.textBaseline = "top";
    ["If you hear", "your name from", "behind you,", "DO NOT TURN", "AROUND.", "", "It already knows", "what you look", "like."].forEach((s, i) => { g.save(); g.translate(30 + Math.sin(i) * 6, 40 + i * 68); g.rotate(-0.03 + Math.sin(i * 2) * 0.02); g.fillText(s, 0, 0); g.restore(); }); });
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), std({ map: noteT, roughness: 0.95 })); note.rotation.set(-Math.PI / 2, 0, 0.25); note.position.set(-0.35, 0.005, -16.5); scene.add(note);
  for (let i = 0; i < 14; i++) { const pp = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.29), std({ color: 0xc8c0aa })); pp.rotation.set(-Math.PI / 2, 0, Math.random() * 3); pp.position.set((Math.random() - 0.5) * 2.6, 0.004 + i * 0.0002, -2 - Math.random() * 26); scene.add(pp); }
  // Elevator 3: the end wall, steel doors, the red lamp, the floor display; a small lit car behind the doors
  const endM = std({ map: wallT.clone() }); endM.map.repeat.set(1, 1);
  for (const [w, h, x, y] of [[(W - 1.3) / 2, H, -(W + 1.3) / 4, H / 2], [(W - 1.3) / 2, H, (W + 1.3) / 4, H / 2], [1.3, H - 2.2, 0, 2.2 + (H - 2.2) / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), endM); m.position.set(x, y, Z1); scene.add(m); }   // the end wall, with a doorway for the elevator
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, metalness: 0.85, roughness: 0.32 });
  const frameM = std({ color: 0x3a3c3e, metalness: 0.6 });
  for (const [w, h, x, y] of [[0.1, 2.35, -0.7, 1.17], [0.1, 2.35, 0.7, 1.17], [1.5, 0.12, 0, 2.29]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), frameM); m.position.set(x, y, Z1 + 0.03); scene.add(m); }
  const doorway = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.2), dark); doorway.position.set(0, 1.1, Z1 + 0.08); scene.add(doorway);
  const leaves = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.04), steel); m.position.set(0.325 * s, 1.1, Z1 + 0.1); scene.add(m); return m; });
  const car = new THREE.Group(); car.position.set(0, 0, Z1 - 1.0); scene.add(car);
  { const cm = std({ color: 0x6a6258, metalness: 0.3, roughness: 0.6 }); const cb = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.4, 1.8), new THREE.MeshStandardMaterial({ color: 0x6a6258, roughness: 0.6, side: THREE.BackSide })); cb.position.y = 1.2; car.add(cb); void cm; }
  const carLight = new THREE.PointLight(0xffe8c8, 0, 3.2, 1.6); carLight.position.set(0, 2.2, Z1 - 1.0); scene.add(carLight);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); lamp.position.set(0, 2.5, Z1 + 0.08); scene.add(lamp);
  const lampLight = new THREE.PointLight(0xff2a1a, 1.4, 5, 1.6); lampLight.position.set(0, 2.45, Z1 + 0.4); scene.add(lampLight);
  const dispC = document.createElement("canvas"); dispC.width = 128; dispC.height = 96; const dispG = dispC.getContext("2d"); const dispT = new THREE.CanvasTexture(dispC); dispT.colorSpace = THREE.SRGBColorSpace; let dispLast = null;
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.22), new THREE.MeshBasicMaterial({ map: dispT })); disp.position.set(0, 2.72, Z1 + 0.06); scene.add(disp);
  const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.12), new THREE.MeshStandardMaterial({ map: labelTexture("ELEVATOR 3", { w: 512, h: 120, px: 70, color: "#d8d0c0" }), transparent: true, roughness: 0.8 })); tag.position.set(0.95, 2.0, Z1 + 0.02); scene.add(tag);
  // the flashlight (on the camera) and a faint fill so black isn't pure black
  const torch = new THREE.SpotLight(0xfff0d8, 55, 18, 0.36, 0.6, 1.3); torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.bias = -0.0006; scene.add(torch, torch.target);
  const fill = new THREE.HemisphereLight(0x3a4a50, 0x0a0806, 0.025); scene.add(fill);
  const fwd = new THREE.Vector3();
  return {
    scene, camera, fuses, note, doors, car, Z1, exposure: 1.0, bloom: { strength: 0.4, radius: 0.4, threshold: 0.9 },
    // torch: flashlight (0..1, flickers below 1); flicker: the one live tube; display: elevator floor number; open: elevator doors 0..1; carLit
    update(t, { torch: tb = 1, flicker = 0, display = "3", open = 0, carLit = 0, red = 1 } = {}) {
      torch.position.copy(camera.position).add(new THREE.Vector3(0.12, -0.12, 0).applyQuaternion(camera.quaternion));
      camera.getWorldDirection(fwd); torch.target.position.copy(camera.position).addScaledVector(fwd, 6); torch.intensity = 55 * tb;
      const on = flicker > 0 && (Math.sin(t * 37) + Math.sin(t * 11.3) * 0.8 > 0.2) ? flicker : 0; tubes[3].material.emissiveIntensity = on * 1.2; tubeLight.intensity = on * 4;
      leaves.forEach((m, i) => (m.position.x = (i ? 1 : -1) * (0.325 + open * 0.62))); doorway.visible = open <= 0;
      carLight.intensity = carLit * (Math.sin(t * 23) + Math.sin(t * 7.1) > -0.6 ? 0.85 + 0.15 * Math.sin(t * 31) : 0.15) * 1.6; lampLight.intensity = 1.4 * red * (0.7 + 0.3 * Math.sin(t * 3)); lamp.visible = red > 0;
      if (display !== dispLast) { dispLast = display; dispG.fillStyle = "#080202"; dispG.fillRect(0, 0, 128, 96); dispG.font = "700 78px 'Chakra Petch', sans-serif"; dispG.textAlign = "center"; dispG.textBaseline = "middle"; dispG.shadowColor = "#ff2a1a"; dispG.shadowBlur = 12; dispG.fillStyle = "#ff3a2a"; dispG.fillText(display, 64, 52); dispT.needsUpdate = true; }
      fuses.forEach((f, i) => { f.material.emissiveIntensity = 0.4 + 0.3 * Math.sin(t * 4 + i); });
    },
  };
}
