// Check In: the sets.
//  createBooth(): the night clerk's booth at the Pinewood Motel (Lights Out Motel). A glass partition with a slot at the
//    counter, a green desk lamp, the guest book, a roll-down shutter. Outside: rain, the lot, a cold lamp, lightning.
//  createHome(): Jay's house. The porch (light, doorbell camera), the driveway in the rain, the front door (peephole, mail
//    slot) from inside, the upstairs hallway (four ceiling lights) and the coat closet.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { labelTexture } from "../textures.js";
import { glowSprite } from "./common.js";

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
const box = (w, h, d, m, x, y, z, parent) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; };
function canvasTex(draw, w = 512, h = 512, rep = null) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
const woodTex = (rep, tone = [58, 36, 22]) => canvasTex((g, w, h) => { for (let x = 0; x < w; x += 4) { const k = 0.85 + Math.random() * 0.3; g.fillStyle = `rgb(${tone[0] * k},${tone[1] * k},${tone[2] * k})`; g.fillRect(x, 0, 4, h); }
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(0,0,0,${Math.random() * 0.18})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const x = Math.random() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 8, h * 0.3, x - 8, h * 0.6, x + 4, h); g.stroke(); }
  for (let x = 0; x < w; x += 128) { g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(x, 0, 2, h); } }, 512, 512, rep);
const dropsTex = () => canvasTex((g, w, h) => { g.clearRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const x = Math.random() * w, y = Math.random() * h, r = 0.8 + Math.random() * 2.6; const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,.55)"); gr.addColorStop(0.7, "rgba(200,210,230,.12)"); gr.addColorStop(1, "rgba(0,0,0,.25)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    if (Math.random() < 0.09) { g.fillStyle = "rgba(220,230,255,.13)"; g.fillRect(x - 0.8, y, 1.6, 30 + Math.random() * 120); } } }, 1024, 1024);
// rain: streaks falling through a box
function makeRain(n, [x0, x1], [y0, y1], [z0, z1], color = 0xaab8d0, opacity = 0.35) {
  const p = new Float32Array(n * 6), b = []; for (let i = 0; i < n; i++) b.push([x0 + Math.random() * (x1 - x0), Math.random(), z0 + Math.random() * (z1 - z0)]);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const obj = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity })); obj.frustumCulled = false;
  return { obj, update(t, speed = 9) { const H = y1 - y0; for (let i = 0; i < n; i++) { const q = b[i], y = y0 + (((q[1] * H - t * speed) % H) + H) % H; p.set([q[0], y, q[2], q[0] + 0.01, y + 0.28, q[2]], i * 6); } g.attributes.position.needsUpdate = true; } };
}

// ================================================================= the booth
export function createBooth() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020205); scene.fog = new THREE.FogExp2(0x05060b, 0.05);
  const camera = new THREE.PerspectiveCamera(45, 1080 / 1920, 0.02, 200);
  const wallT = woodTex([3, 1]), wallM = std(0xffffff, { map: wallT, roughness: 0.7 }), metalM = std(0x3a3c40, { metalness: 0.75, roughness: 0.38 });
  // inside: floor, side walls, ceiling, the wall around the window (x -0.9..0.9, y 1.08..2.25 is glass)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), std(0x2a2220)); floor.rotation.x = -Math.PI / 2; floor.position.z = 1.2; floor.receiveShadow = true; scene.add(floor);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), wallM); w.rotation.y = -s * Math.PI / 2; w.position.set(1.8 * s, 1.5, 1.4); w.receiveShadow = true; scene.add(w); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), std(0x15110e)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 2.75, 1.4); scene.add(ceil);
  box(4, 1.0, 0.12, wallM, 0, 0.5, 0.06, scene); box(4, 0.55, 0.12, wallM, 0, 2.5, 0.06, scene); box(1.1, 1.2, 0.12, wallM, -1.45, 1.65, 0.06, scene); box(1.1, 1.2, 0.12, wallM, 1.45, 1.65, 0.06, scene);
  // the frame and the slot strip under the glass (the slot: x -0.17..0.17, y 1.0..1.075)
  box(1.84, 0.04, 0.08, metalM, 0, 2.27, 0, scene); box(0.04, 1.27, 0.08, metalM, -0.92, 1.64, 0, scene); box(0.04, 1.27, 0.08, metalM, 0.92, 1.64, 0, scene);
  box(0.75, 0.075, 0.06, metalM, -0.545, 1.04, 0, scene); box(0.75, 0.075, 0.06, metalM, 0.545, 1.04, 0, scene); box(0.36, 0.012, 0.06, metalM, 0, 1.081, 0, scene);
  // glass, rain on it, breath fog (where a face is pressed to it)
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xb8c8d8, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, clearcoat: 1, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.17), glassM); glass.position.set(0, 1.665, 0); scene.add(glass);
  const dT = dropsTex(), wet = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 1.17), new THREE.MeshBasicMaterial({ map: dT, transparent: true, opacity: 0.16, depthWrite: false })); wet.position.set(0, 1.665, -0.004); scene.add(wet);
  const fogM = new THREE.SpriteMaterial({ map: canvasTex((g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(220,228,235,.5)"); gr.addColorStop(0.6, "rgba(200,210,220,.22)"); gr.addColorStop(1, "rgba(200,210,220,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 256, 256), transparent: true, opacity: 0, depthWrite: false });
  const breath = new THREE.Sprite(fogM); breath.scale.set(0.34, 0.26, 1); breath.position.set(0, 1.4, 0.006); scene.add(breath);
  // the counter (runs through the slot: outside ledge to inside desk)
  const ctrT = woodTex([2, 1], [70, 44, 26]), ctrM = std(0xffffff, { map: ctrT, roughness: 0.42 });
  const counter = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.05, 1.0, 2, 0.01), ctrM); counter.position.set(0, 0.975, 0.18); counter.receiveShadow = counter.castShadow = true; scene.add(counter);
  // the shutter (rolls down inside the glass)
  const shutT = canvasTex((g, w, h) => { for (let y = 0; y < h; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, "#8a8c92"); gr.addColorStop(0.45, "#5c5e64"); gr.addColorStop(1, "#2a2b30"); g.fillStyle = gr; g.fillRect(0, y, w, 32); } for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(60,30,10,${Math.random() * 0.25})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 20, 1 + Math.random() * 6); } }, 128, 512, [1, 6]);
  const shutter = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.2, 1, 24), std(0xffffff, { map: shutT, metalness: 0.7, roughness: 0.42, side: THREE.DoubleSide })); shutter.castShadow = true; scene.add(shutter);
  const shutBase = shutter.geometry.attributes.position.array.slice();
  box(2.0, 0.2, 0.22, metalM, 0, 2.36, 0.12, scene);
  // on the desk: lamp, guest book, bell, keys
  const lampM = std(0x1f5a36, { metalness: 0.5, roughness: 0.3 }), brass = std(0xc8a050, { metalness: 0.9, roughness: 0.25 });
  box(0.16, 0.025, 0.12, brass, 0.6, 1.012, 0.45, scene);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3), brass); arm.position.set(0.6, 1.16, 0.45); scene.add(arm);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.32, 24, 1, true, 0, Math.PI), lampM); shade.material.side = THREE.DoubleSide; shade.rotation.set(0, 0, Math.PI / 2); shade.rotation.order = "ZYX"; shade.rotation.y = 0.9; shade.position.set(0.6, 1.31, 0.45); scene.add(shade);
  const bulb = glowSprite(0xffcf8a, 0.22, 0.9); bulb.position.set(0.6, 1.27, 0.43); scene.add(bulb);
  const lamp = new THREE.SpotLight(0xffc78a, 4.5, 3.2, 0.95, 0.75, 1.6); lamp.position.set(0.55, 1.28, 0.42); lamp.target.position.set(-0.05, 1.0, 0.1); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0003; lamp.shadow.radius = 3; scene.add(lamp, lamp.target);
  const spill = new THREE.PointLight(0xffb070, 0.35, 3, 1.5); spill.position.set(0.5, 1.5, 0.6); scene.add(spill);
  const pageT = canvasTex((g, w, h) => { g.fillStyle = "#e6dcc2"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(60,40,20,.35)"; for (let y = 40; y < h; y += 30) { g.beginPath(); g.moveTo(20, y); g.lineTo(w / 2 - 14, y); g.moveTo(w / 2 + 14, y); g.lineTo(w - 20, y); g.stroke(); }
    g.fillStyle = "rgba(20,20,70,.85)"; g.font = "italic 22px serif"; ["Wes Pryor  - 2", "D. Haskell - 4", "M. Ortiz  - 1", "R. Haskell - 6", "R. Haskell - 6", "R. Haskell - 6"].forEach((n, i) => g.fillText(n, 28, 64 + i * 30)); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(w / 2 - 3, 0, 6, h); }, 512, 320);
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.02, 0.3), [std(0x3a1010), std(0x3a1010), std(0xffffff, { map: pageT }), std(0x3a1010), std(0x3a1010), std(0x3a1010)]); book.position.set(-0.5, 1.01, 0.38); book.rotation.y = 0.12; book.receiveShadow = true; scene.add(book);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), brass); bell.position.set(0.3, 1.0, 0.25); bell.castShadow = true; scene.add(bell);
  const keys = new THREE.Group(); for (let i = 0; i < 3; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.004, 0.06), brass); k.position.set(i * 0.02, 0, 0); k.rotation.y = i * 0.3; keys.add(k); } const tag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.004, 0.05), std(0x8a1a1a)); tag.position.set(0.02, 0, 0.05); keys.add(tag); keys.position.set(-0.05, 1.003, 0.5); scene.add(keys);
  const idT = canvasTex((g, w, h) => { g.fillStyle = "#cfd8d2"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a4a7a"; g.fillRect(0, 0, w, 40); g.fillStyle = "#fff"; g.font = "700 26px sans-serif"; g.fillText("DRIVER LICENSE", 14, 30); g.fillStyle = "#9aa"; g.fillRect(18, 58, 110, 140);
    g.fillStyle = "#2a2a2a"; g.beginPath(); g.ellipse(73, 118, 32, 44, 0, 0, 7); g.fill(); g.fillStyle = "#111"; g.font = "700 22px sans-serif"; g.fillText("HASKELL, R.", 145, 80); g.font = "18px sans-serif"; g.fillText("DOB 03 07 1921", 145, 110); g.fillText("ROUTE 9", 145, 136); g.fillText("EXP 1951", 145, 162); }, 512, 320);
  const idCard = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.002, 0.054), [std(0xcfd8d2), std(0xcfd8d2), std(0xffffff, { map: idT, roughness: 0.35 }), std(0xcfd8d2), std(0xcfd8d2), std(0xcfd8d2)]); idCard.position.set(0, 1.002, 0.1); scene.add(idCard);
  // outside: the wet lot, the cold lamp behind the guest, the motel wing, neon far away; rain; lightning
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), std(0x0c0d12, { roughness: 0.15, metalness: 0.4 })); lot.rotation.x = -Math.PI / 2; lot.position.set(0, 0, -30); lot.receiveShadow = true; scene.add(lot);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(20, 3.4, 6), std(0x2a2226)); wing.position.set(8, 1.7, -14); wing.rotation.y = -0.4; scene.add(wing);
  for (let i = 0; i < 6; i++) { const d = glowSprite(i === 5 ? 0xff5a7a : 0xffc070, 0.8, i === 5 ? 0.5 : 0.25); d.position.set(2.5 + i * 2.4, 2.2, -10.5 - i * 0.95); scene.add(d); }
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: labelTexture("VACANCY", { w: 1024, h: 256, px: 150, color: "#ffffff", glow: "#ff3d6a" }), transparent: true, color: 0xff7a9a })); neon.position.set(-5, 4.2, -16); scene.add(neon);
  const neonL = new THREE.PointLight(0xff3d6a, 12, 14, 1.6); neonL.position.set(-4.5, 3.5, -14); scene.add(neonL);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.4, 8), metalM); post.position.set(1.2, 2.2, -2.4); scene.add(post);
  const postHead = glowSprite(0xc8d8ff, 0.9, 0.55); postHead.position.set(1.05, 4.35, -2.3); scene.add(postHead);
  const cold = new THREE.SpotLight(0xa8bcff, 26, 9, 0.6, 0.6, 1.5); cold.position.set(1.05, 4.3, -2.3); cold.target.position.set(0, 0.8, -0.4); cold.castShadow = true; cold.shadow.mapSize.set(1024, 1024); scene.add(cold, cold.target);
  const sky = new THREE.HemisphereLight(0x8a9ab8, 0x080808, 0); scene.add(sky);
  const bolt = new THREE.DirectionalLight(0xdfe6ff, 0); bolt.position.set(-3, 8, -10); scene.add(bolt);
  scene.add(new THREE.HemisphereLight(0x4a5060, 0x0a0808, 0.08));
  const rain = makeRain(1600, [-8, 8], [0, 8], [-0.25, -14]); scene.add(rain.obj);
  const sheet = makeRain(300, [-0.9, 0.9], [1.08, 2.26], [-0.015, -0.03], 0xc8d4ea, 0.22); scene.add(sheet.obj);   // water running down the glass
  return {
    scene, camera, glass, counter, idCard, book, lamp, cold, wet, bloom: { strength: 0.35, radius: 0.4, threshold: 0.9 },
    // shut 0..1 (shutter down), dent: the shutter bulging in, lampOn, flash: lightning 0..1, breath: fog on the glass (x, y, a)
    update(t, { shut = 0, dent = 0, lampOn = 1, flash = 0, breath: br = null, rainK = 1 } = {}) {
      const pa = shutter.geometry.attributes.position.array, h = 1.2 * Math.max(0.001, shut);
      for (let i = 0; i < pa.length; i += 3) { const v = (shutBase[i + 1] + 0.6) / 1.2, x = shutBase[i]; pa[i] = x; pa[i + 1] = 2.26 - h + v * h; pa[i + 2] = 0.05 - dent * 0.09 * Math.exp(-((x / 0.35) ** 2 + ((pa[i + 1] - 1.55) / 0.25) ** 2)); }
      shutter.geometry.attributes.position.needsUpdate = true; shutter.geometry.computeVertexNormals(); shutter.visible = shut > 0.002; shutT.repeat.set(1, 6 * Math.max(0.05, shut));
      lamp.intensity = 4.5 * lampOn; spill.intensity = 0.35 * lampOn; bulb.material.opacity = 0.9 * lampOn;
      sky.intensity = flash * 1.1; bolt.intensity = flash * 3; scene.background.setRGB(0.008 + flash * 0.16, 0.008 + flash * 0.17, 0.02 + flash * 0.2); scene.fog.color.setRGB(0.02 + flash * 0.3, 0.024 + flash * 0.32, 0.044 + flash * 0.36);
      neon.material.opacity = Math.sin(t * 13) > 0.92 ? 0.25 : 1;
      rain.update(t); sheet.update(t * 0.12, 1.2); rain.obj.material.opacity = 0.35 * rainK; dT.offset.y = Math.floor(t * 1.5) * 0.071;
      if (br) { breath.position.set(br.x ?? 0, br.y ?? 1.4, 0.006); fogM.opacity = br.a ?? 0; } else fogM.opacity = 0;
    },
  };
}

// ================================================================= Jay's house
export function createHome() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020206); scene.fog = new THREE.FogExp2(0x04050a, 0.06);
  const camera = new THREE.PerspectiveCamera(45, 1080 / 1920, 0.01, 200);
  const sideM = std(0x5a5450, { map: canvasTex((g, w, h) => { for (let y = 0; y < h; y += 32) { const k = 0.9 + Math.random() * 0.15; g.fillStyle = `rgb(${92 * k},${86 * k},${80 * k})`; g.fillRect(0, y, w, 32); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, y + 29, w, 3); } }, 256, 256, [4, 6]) });
  const trimM = std(0xd8d4cc, { roughness: 0.6 }), doorM = std(0x3a1a14, { roughness: 0.45 }), brass = std(0xc8a050, { metalness: 0.9, roughness: 0.25 }), concrete = std(0x5a5a5e, { roughness: 0.9 });
  // ---- outside: the porch, the wall, the front door (z = 0 plane, outside is -z)
  const porch = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 2.2), concrete); porch.position.set(0, -0.1, -1.1); porch.receiveShadow = true; scene.add(porch);
  box(1.6, 3.2, 0.2, sideM, -1.25, 1.6, 0.1, scene); box(1.6, 3.2, 0.2, sideM, 1.25, 1.6, 0.1, scene); box(0.9, 1.1, 0.2, sideM, 0, 2.65, 0.1, scene);
  box(0.06, 2.1, 0.24, trimM, -0.48, 1.05, 0.06, scene); box(0.06, 2.1, 0.24, trimM, 0.48, 1.05, 0.06, scene); box(1.02, 0.08, 0.24, trimM, 0, 2.12, 0.06, scene);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 2.4), std(0x1e1c1c)); roof.position.set(0, 2.7, -1.1); roof.castShadow = true; scene.add(roof);
  for (const x of [-1.8, 1.8]) box(0.14, 2.7, 0.14, trimM, x, 1.35, -2.05, scene);
  const door = new THREE.Group(); door.position.set(-0.45, 0, 0.05); scene.add(door);   // hinged on the left
  const slab = new THREE.Mesh(new RoundedBoxGeometry(0.9, 2.05, 0.05, 2, 0.008), doorM); slab.position.set(0.45, 1.025, 0); slab.castShadow = slab.receiveShadow = true; door.add(slab);
  for (const [y, h] of [[1.55, 0.7], [0.55, 0.7]]) for (const x of [0.25, 0.65]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, 0.012), doorM); p.position.set(x, y, -0.03); door.add(p); const p2 = p.clone(); p2.position.z = 0.03; door.add(p2); }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), brass); knob.position.set(0.8, 1.0, -0.05); door.add(knob); const knob2 = knob.clone(); knob2.position.z = 0.05; door.add(knob2);
  const peep = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 16), brass); peep.rotation.x = Math.PI / 2; peep.position.set(0.45, 1.55, 0); door.add(peep);
  const slotFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.07), brass); slotFrame.position.set(0.45, 0.8, 0); door.add(slotFrame);
  const slotHole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.08), new THREE.MeshBasicMaterial({ color: 0x000000 })); slotHole.position.set(0.45, 0.8, 0); door.add(slotHole);
  const flapIn = new THREE.Group(); flapIn.position.set(0.45, 0.8175, 0.04); door.add(flapIn); const flapM = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.04, 0.004), brass); flapM.position.y = -0.02; flapIn.add(flapM);
  const flapOut = new THREE.Group(); flapOut.position.set(0.45, 0.8175, -0.04); door.add(flapOut); const flapM2 = flapM.clone(); flapOut.add(flapM2);
  const num = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.1), new THREE.MeshBasicMaterial({ map: labelTexture("1407", { w: 512, h: 220, px: 160, color: "#c8a050" }), transparent: true })); num.position.set(0.85, 1.75, -0.005); num.rotation.y = Math.PI; scene.add(num);
  // the porch light (a lantern by the door) and the doorbell camera
  const lant = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.14), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffc27a, emissiveIntensity: 1.2, roughness: 0.4 })); lant.position.set(0.72, 2.0, -0.1); scene.add(lant);
  const porchLight = new THREE.SpotLight(0xffc27a, 7, 6, 1.1, 0.7, 1.6); porchLight.position.set(0.72, 1.95, -0.2); porchLight.target.position.set(0.1, 0, -1.1); porchLight.castShadow = true; porchLight.shadow.mapSize.set(1024, 1024); porchLight.shadow.bias = -0.0004; scene.add(porchLight, porchLight.target);
  const bellCam = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.13, 0.03, 2, 0.01), std(0x1a1a1e, { metalness: 0.4 })); bellCam.position.set(0.62, 1.3, -0.015); scene.add(bellCam);
  const bellRing = glowSprite(0x4ab8ff, 0.05, 0.8); bellRing.position.set(0.62, 1.27, -0.035); scene.add(bellRing);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.32, 20), std(0x6a3a28)); pot.position.set(-0.95, 0.16, -0.45); pot.castShadow = true; scene.add(pot);
  const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), std(0x1a2a14)); plant.position.set(-0.95, 0.48, -0.45); plant.castShadow = true; scene.add(plant);
  const mat = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.012, 0.5), std(0x3a2e22)); mat.position.set(0, 0.006, -0.4); mat.receiveShadow = true; scene.add(mat);
  // the driveway, lawn, car, the street at the end with a sodium lamp, trees; rain
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), std(0x0d140c, { roughness: 0.95 })); lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, -0.19, -20); lawn.receiveShadow = true; scene.add(lawn);
  const drive = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 16), std(0x1a1a1e, { roughness: 0.2, metalness: 0.35 })); drive.rotation.x = -Math.PI / 2; drive.position.set(2.6, -0.18, -9.5); drive.receiveShadow = true; scene.add(drive);
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 12), std(0x2a2a2e, { roughness: 0.3, metalness: 0.2 })); walk.rotation.x = -Math.PI / 2; walk.position.set(0, -0.185, -8); walk.receiveShadow = true; scene.add(walk);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(80, 7), std(0x141418, { roughness: 0.2, metalness: 0.4 })); street.rotation.x = -Math.PI / 2; street.position.set(0, -0.18, -18); scene.add(street);
  const car = new THREE.Group(); car.position.set(2.7, -0.18, -5.5); scene.add(car);
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.75, 4.3, 4, 0.18), std(0x2a2e36, { metalness: 0.6, roughness: 0.3 })); body.position.y = 0.6; body.castShadow = true; car.add(body);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.55, 2.2, 4, 0.2), std(0x0a0c10, { metalness: 0.8, roughness: 0.1 })); cab.position.set(0, 1.18, 0.2); car.add(cab);
  const sodium = new THREE.PointLight(0xffa24a, 30, 26, 1.7); sodium.position.set(-4, 5.5, -19); scene.add(sodium); const sodG = glowSprite(0xffa24a, 1.6, 0.6); sodG.position.copy(sodium.position); scene.add(sodG);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.6), std(0x222226)); pole.position.set(-4, 2.6, -19.2); scene.add(pole);
  for (let i = 0; i < 9; i++) { const tr = new THREE.Mesh(new THREE.ConeGeometry(1.4 + Math.random(), 6 + Math.random() * 3, 7), std(0x060806)); tr.position.set((i - 4) * 4.5 + Math.random() * 2, 3, -24 - Math.random() * 6); scene.add(tr); }
  const rain = makeRain(2200, [-7, 7], [-0.2, 7], [-2.4, -20]); scene.add(rain.obj);
  const drip = makeRain(160, [-1.9, 1.9], [0.2, 2.62], [-2.15, -2.3], 0xc8d4ea, 0.5); scene.add(drip.obj);   // runoff off the porch roof
  // ---- inside the front door: the entry hall (z 0..3), a wall light, the stairs going up on the right
  const inM = std(0x4a443e, { roughness: 0.9 }), floorT = woodTex([4, 4], [62, 44, 30]);
  const hallF = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.2), std(0xffffff, { map: floorT, roughness: 0.5 })); hallF.rotation.x = -Math.PI / 2; hallF.position.set(0.2, 0.001, 1.6); hallF.receiveShadow = true; scene.add(hallF);
  box(0.1, 3, 3.2, inM, -1.5, 1.5, 1.6, scene); box(0.1, 3, 3.2, inM, 1.9, 1.5, 1.6, scene); box(3.4, 0.1, 3.2, std(0x2a2622), 0.2, 3.0, 1.6, scene); box(3.4, 3, 0.1, inM, 0.2, 1.5, 3.25, scene);
  const coatRack = new THREE.Group(); coatRack.position.set(-1.38, 0, 1.0); scene.add(coatRack); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.7, 4, 10), std([0x2a3a4a, 0x4a2a22, 0x1e1e22][i])); c.position.set(0.1, 1.3, i * 0.32); c.scale.z = 0.5; coatRack.add(c); }
  const hallLamp = new THREE.PointLight(0xffd2a0, 0, 5, 1.6); hallLamp.position.set(0.2, 2.8, 1.6); scene.add(hallLamp);
  const nightL = new THREE.PointLight(0x6a80c8, 0.15, 4, 1.6); nightL.position.set(1.2, 0.4, 2.4); scene.add(nightL);
  // ---- the upstairs hallway (x = 20): runs from z = 0 (Jay's end) to z = -7; four ceiling lights
  const H = new THREE.Group(); H.position.set(20, 0, 0); scene.add(H);
  const wallP = std(0x5a5248, { roughness: 0.92 });
  const hF = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 8), std(0xffffff, { map: woodTex([2, 8], [52, 38, 28]), roughness: 0.55 })); hF.rotation.x = -Math.PI / 2; hF.position.set(0, 0, -3.5); hF.receiveShadow = true; H.add(hF);
  box(0.08, 2.5, 8, wallP, -0.8, 1.25, -3.5, H); box(0.08, 2.5, 8, wallP, 0.8, 1.25, -3.5, H); box(1.6, 0.06, 8, std(0x3a3632), 0, 2.5, -3.5, H); box(1.6, 2.5, 0.08, wallP, 0, 1.25, -7.5, H); box(1.6, 2.5, 0.08, wallP, 0, 1.25, 0.5, H);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.0, 0.8), std(0xcfc8bc, { roughness: 0.6 })); d.position.set(0.77 * s, 1.0, -1.6 - i * 2.0 - (s > 0 ? 0.6 : 0)); H.add(d); }
  const frames = []; for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.36, 0.28), std(0x1a1410)); f.position.set(-0.77, 1.5, -0.8 - i * 1.7); H.add(f); frames.push(f); }
  const ceilL = [], fixtures = []; for (let i = 0; i < 4; i++) { const z = -0.6 - i * 1.9; const L = new THREE.PointLight(0xffdcb0, 1.6, 3.4, 1.6); L.position.set(0, 2.32, z); L.castShadow = i < 2; if (L.castShadow) { L.shadow.mapSize.set(512, 512); L.shadow.bias = -0.002; } H.add(L); ceilL.push(L);
    const fx = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe0b8, emissiveIntensity: 1.1, side: THREE.DoubleSide })); fx.rotation.x = Math.PI; fx.position.set(0, 2.47, z); H.add(fx); fixtures.push(fx); }
  // ---- the closet (x = 40): coats on a rail, a shoe rack; Jay crouches at z = 0 facing -z
  const C = new THREE.Group(); C.position.set(40, 0, 0); scene.add(C);
  box(0.06, 2.4, 1.4, inM, -0.7, 1.2, -0.3, C); box(0.06, 2.4, 1.4, inM, 0.75, 1.2, -0.3, C); box(1.5, 2.4, 0.06, inM, 0, 1.2, -0.95, C); box(1.5, 0.06, 1.4, inM, 0, 2.4, -0.3, C);
  const cF = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.4), std(0x2a2420)); cF.rotation.x = -Math.PI / 2; cF.position.set(0, 0.001, -0.3); C.add(cF);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.4), std(0x888888, { metalness: 0.8 })); rail.rotation.z = Math.PI / 2; rail.position.set(0, 1.85, -0.55); C.add(rail);
  const coats = []; [-0.55, -0.38, -0.2, 0.12, 0.3, 0.48, 0.62].forEach((x, i) => { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.13 + (i % 3) * 0.02, 0.9 + (i % 2) * 0.25, 4, 12), std([0x23272e, 0x3a2620, 0x1c1c20, 0x2e3428, 0x3a3a40, 0x201a18, 0x2a2232][i], { roughness: 0.95 }));
    c.position.set(x, 1.2 - (i % 2) * 0.12, -0.58); c.scale.set(0.6, 1, 0.42); c.rotation.z = (Math.random() - 0.5) * 0.08; c.castShadow = c.receiveShadow = true; C.add(c); coats.push(c); });
  const doorGap = new THREE.Mesh(new THREE.PlaneGeometry(0.016, 1.9), new THREE.MeshBasicMaterial({ color: 0x7a8ab8 })); doorGap.position.set(0.03, 1.0, 0.36);
  for (const x of [-0.37, 0.43]) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.1, 0.03), std(0x2a2018, { roughness: 0.7 })); d.position.set(x, 1.05, 0.38); C.add(d); }
  const gapSpill = new THREE.PointLight(0x5a70a8, 0.18, 1.6, 1.6); gapSpill.position.set(0.03, 1.0, 0.3); C.add(gapSpill); doorGap.rotation.y = Math.PI; C.add(doorGap);
  const phoneL = new THREE.PointLight(0xbcd0ff, 0, 2.2, 1.7); phoneL.castShadow = true; phoneL.shadow.mapSize.set(512, 512); phoneL.shadow.bias = -0.003; C.add(phoneL);
  const amb = new THREE.HemisphereLight(0x3a4258, 0x0a0808, 0.05); scene.add(amb);
  const slotLeak = new THREE.PointLight(0xffd0a0, 0, 2.2, 1.6); slotLeak.position.set(0, 0.78, 0.22); scene.add(slotLeak);
  const camFill = new THREE.PointLight(0xd8dce8, 0, 3, 1.8); scene.add(camFill);
  const set = {
    scene, camera, door, slab, flapIn, flapOut, porchLight, bellCam, pot, H, C, ceilL, coats, phoneL, car, amb, slotLeak, camFill,
    HALL: new THREE.Vector3(20, 0, 0), CLOSET: new THREE.Vector3(40, 0, 0), bloom: { strength: 0.35, radius: 0.4, threshold: 0.9 },
    // porch 0..1; hallLights: [4 values 0..1]; hallOn: the entry hall light; flap: the mail slot flap (inside) 0..1 open;
    // phone: the phone's glow in the closet (0..1) at phonePos (in closet space); fog density
    update(t, { porch = 1, hallLights = [1, 1, 1, 1], hallOn = 0, flap = 0, flapOut: fo = 0, phone = 0, phonePos = null, fog = 0.06, rainK = 1, doorbell = 0 } = {}) {
      porchLight.intensity = 7 * porch; lant.material.emissiveIntensity = 1.2 * porch;
      hallLights.forEach((v, i) => { ceilL[i].intensity = 1.6 * v; fixtures[i].material.emissiveIntensity = 1.1 * v; fixtures[i].material.color.setScalar(0.2 + 0.8 * v); });
      hallLamp.intensity = 2.2 * hallOn; flapIn.rotation.x = -flap * 1.3; flapOut.rotation.x = fo * 1.3; slotLeak.intensity = 0.3 * Math.max(flap, 0.05) * porch;
      phoneL.intensity = phone * 0.9; if (phonePos) phoneL.position.copy(phonePos);
      scene.fog.density = fog; rain.update(t); drip.update(t, 3); rain.obj.material.opacity = 0.35 * rainK; bellRing.material.opacity = 0.5 + 0.5 * doorbell;
    },
  };
  return set;
}
