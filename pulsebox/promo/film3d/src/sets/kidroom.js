// A teenager's bedroom, for DON'T OPEN THE GAME, ONE SECOND LEFT and THE LAST TIME WE PLAYED. One builder, dressed
// differently per film: a gaming desk on the front wall (a slim monitor whose picture is whatever texture the shots
// give it, an RGB keyboard, a mouse on a desk mat, headphones on a stand, a PC tower with glowing fans, an arm lamp),
// a gaming chair that can roll and turn, a bed along the left wall (duvet, pillows), a nightstand with a digital
// clock, a window in the left wall (curtains; outside: the night sky, or a street with houses across the road), a
// door in the back wall that can stand open onto a dark hallway, posters (canvas: original art), a shelf of books
// and little things, a dresser, a rug, a ceiling light, an LED strip.
//   Room: x X0..X1, z Z0..Z1 (desk on the front wall Z0, door on the back wall Z1), ceiling HH.
//   cfg: { wall, accent, floor, rug, duvet, desks: [x...], second desk etc., window: { outside: "night"|"street" },
//          door: true, hall: true, posters: [...], led, chair, hdri, mood }
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { pbr, model, hdri, canvas, ctex, V } from "./kit.js";

const TAU = Math.PI * 2;
const std = (c, r = 0.7, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const rbox = (w, h, d, r = 0.03) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const safe = async (f) => { try { return await f(); } catch (e) { console.warn(e); return null; } };
const fit = (o, size) => { const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); o.scale.multiplyScalar(size / Math.max(s.x, s.y, s.z)); return o; };
const ground = (o) => { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); o.position.y -= b.min.y; return o; };

// ------------------------------------------------------------------ posters (original art)
export function posterTex(kind, o = {}) {
  const W = 600, H = 840, c = canvas(W, H), g = c.getContext("2d");
  const grad = (a, b) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
  const title = (t, y, px, col = "#ffffff", font = "'Luckiest Guy'") => { g.font = `400 ${px}px ${font}, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.14; g.strokeStyle = "rgba(10,8,20,.9)"; g.strokeText(t, W / 2, y); g.fillStyle = col; g.fillText(t, W / 2, y); };
  if (kind === "space") {   // a ringed planet and stars
    grad("#120a3a", "#3a1060"); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${Math.random()})`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    const pg = g.createRadialGradient(260, 380, 30, 300, 420, 200); pg.addColorStop(0, "#ffd08a"); pg.addColorStop(1, "#c8503a"); g.fillStyle = pg; g.beginPath(); g.arc(300, 420, 170, 0, TAU); g.fill();
    g.strokeStyle = "rgba(255,230,190,.85)"; g.lineWidth = 18; g.beginPath(); g.ellipse(300, 430, 270, 60, -0.25, 0, TAU); g.stroke();
    title("BEYOND", 110, 110, "#ffd23d"); title("THE RINGS", 740, 70);
  } else if (kind === "racer") {   // a race car streaking past
    grad("#ff3d5e", "#ffb03d"); g.fillStyle = "rgba(255,255,255,.25)"; for (let i = 0; i < 14; i++) g.fillRect(0, 300 + i * 26, W, 6);
    g.fillStyle = "#1d1b2a"; g.beginPath(); g.moveTo(60, 520); g.lineTo(130, 430); g.lineTo(380, 410); g.lineTo(520, 470); g.lineTo(550, 530); g.closePath(); g.fill();
    g.fillStyle = "#3de0ff"; g.beginPath(); g.moveTo(200, 440); g.lineTo(240, 420); g.lineTo(350, 418); g.lineTo(370, 445); g.closePath(); g.fill();
    for (const x of [160, 450]) { g.fillStyle = "#0a0a10"; g.beginPath(); g.arc(x, 535, 46, 0, TAU); g.fill(); g.fillStyle = "#c8c8d0"; g.beginPath(); g.arc(x, 535, 18, 0, TAU); g.fill(); }
    title("FULL", 130, 130); title("THROTTLE", 240, 100, "#ffe27a"); title("NO BRAKES. NO REGRETS.", 760, 36);
  } else if (kind === "hoops") {   // a basketball mid-swish
    grad("#1a2a5a", "#0a1230"); g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(300, 900, 200 + i * 90, Math.PI, TAU); g.stroke(); }
    const bg2 = g.createRadialGradient(270, 360, 20, 300, 400, 150); bg2.addColorStop(0, "#ffae5a"); bg2.addColorStop(1, "#d8641a"); g.fillStyle = bg2; g.beginPath(); g.arc(300, 400, 140, 0, TAU); g.fill();
    g.strokeStyle = "#3a1a0a"; g.lineWidth = 7; g.beginPath(); g.arc(300, 400, 140, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(160, 400); g.lineTo(440, 400); g.stroke(); g.beginPath(); g.moveTo(300, 260); g.lineTo(300, 540); g.stroke();
    g.beginPath(); g.ellipse(300, 400, 70, 140, 0, 0, TAU); g.stroke();
    title("NOTHING", 110, 96, "#ffffff"); title("BUT NET", 700, 110, "#ffae5a");
  } else if (kind === "dragon") {   // a fantasy mountain with a winged shape
    grad("#2a5a5a", "#0e2228"); g.fillStyle = "#0a1418"; g.beginPath(); g.moveTo(0, 700); g.lineTo(180, 380); g.lineTo(300, 520); g.lineTo(430, 300); g.lineTo(600, 640); g.lineTo(600, 840); g.lineTo(0, 840); g.fill();
    g.fillStyle = "#ffd88a"; g.beginPath(); g.arc(420, 200, 70, 0, TAU); g.fill();
    g.fillStyle = "#0a1418"; g.beginPath(); g.moveTo(230, 230); g.quadraticCurveTo(300, 150, 340, 210); g.quadraticCurveTo(380, 140, 450, 230); g.quadraticCurveTo(360, 220, 340, 250); g.quadraticCurveTo(300, 220, 230, 230); g.fill();
    title("LEGENDS", 90, 100, "#ffd88a"); title("OF THE PEAK", 770, 60, "#e8f4f0");
  } else if (kind === "band") {   // a gig poster: two-tone halftone sun
    grad("#ffe27a", "#ff9a3d"); g.fillStyle = "#1d1b2a"; for (let y = 0; y < 18; y++) for (let x = 0; x < 13; x++) { const r = 4 + 10 * (1 - Math.hypot(x - 6, y - 9) / 11); if (r > 1) { g.beginPath(); g.arc(25 + x * 46, 20 + y * 46, r, 0, TAU); g.fill(); } }
    title("THE LOUD", 330, 110, "#ffffff"); title("ECHOES", 460, 120, "#ff3d5e"); title("LIVE  •  ONE NIGHT ONLY", 760, 34, "#1d1b2a", "Inter");
  } else if (kind === "map") {   // a treasure-style world map
    grad("#e8d8b0", "#d0bc8a"); g.strokeStyle = "rgba(120,90,50,.35)"; g.lineWidth = 2; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, i * 70); g.lineTo(W, i * 70); g.stroke(); g.beginPath(); g.moveTo(i * 60, 0); g.lineTo(i * 60, H); g.stroke(); }
    g.fillStyle = "#a8c88a"; for (const [x, y, r] of [[180, 300, 110], [420, 420, 140], [250, 620, 90]]) { g.beginPath(); for (let a = 0; a < TAU; a += 0.3) { const rr = r * (0.8 + 0.3 * Math.sin(a * 3 + x)); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }
    g.strokeStyle = "#c8323a"; g.lineWidth = 6; g.setLineDash([14, 12]); g.beginPath(); g.moveTo(150, 280); g.bezierCurveTo(300, 200, 360, 500, 430, 440); g.stroke(); g.setLineDash([]);
    title("X", 440, 80, "#c8323a"); title("THE WORLD", 80, 70, "#5a3a1a");
  } else if (kind === "game") {   // a game key-art poster: o.title, o.c1/o.c2 colours, a big glyph
    grad(o.c1 || "#3a0e5a", o.c2 || "#0a0420"); const gl = g.createRadialGradient(W / 2, 420, 20, W / 2, 420, 300); gl.addColorStop(0, (o.glow || "#ff3df0") + "aa"); gl.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gl; g.fillRect(0, 0, W, H);
    if (o.draw) o.draw(g, W, H);
    const words = (o.title || "GAME").split(" "); words.forEach((w, i) => title(w, 640 + i * 96 - (words.length - 1) * 48, 96, o.tc || "#ffffff"));
    g.font = "700 30px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillStyle = "rgba(255,255,255,.7)"; g.fillText("box.pulseform.org", W / 2, 800);
  }
  // paper: a faint sheen and worn corners
  const sh = g.createLinearGradient(0, 0, W, H); sh.addColorStop(0, "rgba(255,255,255,.10)"); sh.addColorStop(0.5, "rgba(255,255,255,0)"); sh.addColorStop(1, "rgba(0,0,0,.12)"); g.fillStyle = sh; g.fillRect(0, 0, W, H);
  return ctex(c);
}

// ------------------------------------------------------------------ the gaming chair: you sit facing -z; origin at the floor under the seat
export function makeGamingChair(col = 0xd8443a, dark = 0x1c1c22) {
  const g = new THREE.Group(), blk = std(dark, 0.55), acc = std(col, 0.5), met = std(0x2a2a30, 0.35, { metalness: 0.7 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, leg = mesh(rbox(0.05, 0.04, 0.32, 0.015), met, Math.sin(a) * 0.16, 0.06, Math.cos(a) * 0.16); leg.rotation.y = a; g.add(leg);
    g.add(mesh(new THREE.SphereGeometry(0.03, 12, 8), blk, Math.sin(a) * 0.31, 0.03, Math.cos(a) * 0.31)); }
  g.add(mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.3, 14), met, 0, 0.22, 0));
  const top = new THREE.Group(); top.position.y = 0.37; g.add(top);
  top.add(mesh(rbox(0.52, 0.09, 0.5, 0.04), blk, 0, 0.05, 0));                     // seat (top 0.47)
  top.add(mesh(rbox(0.3, 0.02, 0.42, 0.01), acc, 0, 0.1, 0.01));                    // seat stripe
  const back = new THREE.Group(); back.position.set(0, 0.1, 0.24); back.rotation.x = -0.1; top.add(back);
  back.add(mesh(rbox(0.5, 0.82, 0.1, 0.05), blk, 0, 0.42, 0));
  for (const s of [-1, 1]) back.add(mesh(rbox(0.07, 0.78, 0.11, 0.03), acc, s * 0.2, 0.42, -0.005));
  back.add(mesh(rbox(0.28, 0.12, 0.06, 0.03), acc, 0, 0.72, -0.06));                // head pillow
  back.add(mesh(rbox(0.3, 0.14, 0.06, 0.03), blk, 0, 0.18, -0.06));                 // lumbar
  for (const s of [-1, 1]) { top.add(mesh(rbox(0.04, 0.2, 0.04, 0.01), met, s * 0.27, 0.16, 0.04)); top.add(mesh(rbox(0.08, 0.03, 0.26, 0.012), blk, s * 0.27, 0.27, 0.02)); }
  g.userData = { top, seatY: 0.47 };
  return g;
}

// ------------------------------------------------------------------ a gaming desk set: faces +z (you sit at +z); origin at the floor under the middle of the desk's front edge-ish
export function makeDesk({ w = 1.5, d = 0.72, top = 0xf2efe8, rgb = 0x3de0ff, tower = true, lampSide = -1 } = {}) {
  const g = new THREE.Group(), H = 0.74, topM = std(top, 0.45), leg = std(0x26262c, 0.4, { metalness: 0.6 }), blk = std(0x18181c, 0.45);
  g.add(mesh(rbox(w, 0.035, d, 0.012), topM, 0, H - 0.0175, 0));
  for (const s of [-1, 1]) { g.add(mesh(rbox(0.06, H - 0.035, 0.06, 0.01), leg, s * (w / 2 - 0.08), (H - 0.035) / 2, -d / 2 + 0.1)); g.add(mesh(rbox(0.06, H - 0.035, 0.06, 0.01), leg, s * (w / 2 - 0.08), (H - 0.035) / 2, d / 2 - 0.1)); g.add(mesh(rbox(0.05, 0.05, d - 0.15, 0.01), leg, s * (w / 2 - 0.08), 0.1, 0)); }
  // desk mat
  const matC = canvas(512, 256), mg = matC.getContext("2d"); mg.fillStyle = "#1a1a22"; mg.fillRect(0, 0, 512, 256); mg.strokeStyle = "#" + new THREE.Color(rgb).getHexString(); mg.lineWidth = 6; mg.strokeRect(6, 6, 500, 244);
  mg.globalAlpha = 0.25; mg.fillStyle = mg.strokeStyle; mg.font = "700 40px 'Chakra Petch', sans-serif"; mg.fillText("PULSEBOX", 330, 230); mg.globalAlpha = 1;
  const deskMat = mesh(new THREE.PlaneGeometry(0.9, 0.36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ctex(matC), roughness: 0.9 }), 0.05, H + 0.002, 0.16, false); g.add(deskMat);
  // the monitor: slim bezel 16:9 on a stand
  const mon = new THREE.Group(); mon.position.set(0, H, -0.12); g.add(mon);
  mon.add(mesh(rbox(0.26, 0.012, 0.18, 0.006), blk, 0, 0.006, 0)); mon.add(mesh(rbox(0.05, 0.3, 0.03, 0.01), blk, 0, 0.16, -0.04));
  const MW = 0.68, MH = MW * 9 / 16, panel = new THREE.Group(); panel.position.set(0, 0.36, 0); mon.add(panel);
  panel.add(mesh(rbox(MW + 0.02, MH + 0.02, 0.03, 0.008), blk, 0, 0, -0.016));
  const scrMat = new THREE.MeshBasicMaterial({ color: 0x050608, toneMapped: false });
  const scr = mesh(new THREE.PlaneGeometry(MW, MH), scrMat, 0, 0, 0.0005, false); panel.add(scr);
  const gloss = mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.65, metalness: 0, transparent: true, opacity: 0.05, depthWrite: false }), 0, 0, 0.001, false); panel.add(gloss);
  // keyboard: dark board, keys with an RGB underglow
  const kb = new THREE.Group(); kb.position.set(-0.02, H, 0.17); g.add(kb);
  kb.add(mesh(rbox(0.44, 0.025, 0.15, 0.008), blk, 0, 0.0125, 0));
  const kgC = canvas(512, 160), kgg = kgC.getContext("2d"); const kgr = kgg.createLinearGradient(0, 0, 512, 0); ["#ff3d5e", "#ffd23d", "#3dff7a", "#3de0ff", "#b03dff"].forEach((c, i) => kgr.addColorStop(i / 4, c)); kgg.fillStyle = kgr; kgg.fillRect(0, 0, 512, 160);
  const glowM = new THREE.MeshBasicMaterial({ map: ctex(kgC), toneMapped: false, color: 0x999999 });
  kb.add(mesh(new THREE.PlaneGeometry(0.42, 0.13).rotateX(-Math.PI / 2), glowM, 0, 0.026, 0, false));
  const keys = new THREE.InstancedMesh(new RoundedBoxGeometry(0.022, 0.012, 0.022, 2, 0.004), std(0x24242a, 0.5), 90), m4 = new THREE.Matrix4(); let ki = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 17 && ki < 90; c++) { if (r === 4 && c > 9) continue; m4.makeScale(r === 4 && c === 4 ? 6 : 1, 1, 1); m4.setPosition(-0.2 + c * 0.025 + (r === 4 && c === 4 ? 0.06 : 0), 0.034, -0.055 + r * 0.026); if (r === 4 && c > 4 && c < 8) continue; keys.setMatrixAt(ki++, m4); }
  keys.count = ki; keys.castShadow = true; kb.add(keys);
  const mouse = mesh(new THREE.CapsuleGeometry(0.026, 0.035, 4, 12), blk, 0.33, H + 0.016, 0.18); mouse.rotation.x = Math.PI / 2; mouse.scale.set(1, 1, 0.5); g.add(mouse);
  const mled = mesh(new THREE.PlaneGeometry(0.008, 0.03).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: rgb, toneMapped: false }), 0.33, H + 0.031, 0.17, false); g.add(mled);
  // headphones on a stand
  const hs = new THREE.Group(); hs.position.set(-w / 2 + 0.2, H, -0.15); g.add(hs);
  hs.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.015, 20), blk, 0, 0.008, 0)); hs.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 8), leg, 0, 0.15, 0));
  const band = mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 24, Math.PI), blk, 0, 0.23, 0); hs.add(band);
  for (const s of [-1, 1]) { const cup = mesh(rbox(0.035, 0.09, 0.075, 0.017), std(0x2a2a30, 0.5), s * 0.09, 0.22, 0); hs.add(cup); const ring = mesh(new THREE.TorusGeometry(0.03, 0.004, 6, 20), new THREE.MeshBasicMaterial({ color: rgb, toneMapped: false }), s * 0.11, 0.22, 0, false); ring.rotation.y = Math.PI / 2; hs.add(ring); }
  // a can and a mug
  g.add(mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.12, 16), std(0x3dff7a, 0.3, { metalness: 0.5 }), w / 2 - 0.22, H + 0.06, 0.05));
  const mug = mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.09, 18), std(0xf4f0e6, 0.4), w / 2 - 0.12, H + 0.045, -0.12); g.add(mug);
  // the tower: glass side, three fans with glowing rings
  const fans = [];
  if (tower) { const tw = new THREE.Group(); tw.position.set(w / 2 - 0.22, 0, -0.05); g.add(tw);
    tw.add(mesh(rbox(0.22, 0.46, 0.44, 0.012), blk, 0, 0.25, 0));
    const glass = mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshPhysicalMaterial({ color: 0x10141c, roughness: 0.05, transparent: true, opacity: 0.55 }), -0.111, 0.26, 0, false); glass.rotation.y = -Math.PI / 2; tw.add(glass);
    for (let i = 0; i < 3; i++) { const f = mesh(new THREE.TorusGeometry(0.05, 0.007, 8, 28), new THREE.MeshBasicMaterial({ color: rgb, toneMapped: false }), -0.105, 0.38 - i * 0.12, 0.17, false); f.rotation.y = Math.PI / 2; tw.add(f); fans.push(f); } }
  g.traverse((o) => { if (o.isMesh && o !== scr && o !== gloss) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { H, scr, scrMat, panel, mon, MW, MH, glowM, fans, kb, mouse, setScreen(tex) { scrMat.map = tex; scrMat.color.setHex(0xffffff); scrMat.needsUpdate = true; },
    screenPos: () => { panel.updateMatrixWorld(true); return panel.getWorldPosition(new THREE.Vector3()); } };
  return g;
}

// ------------------------------------------------------------------ curtains: a gathered cloth panel, origin at the top middle
function curtain(w, h, col) {
  const geo = new THREE.PlaneGeometry(w, h, 40, 8), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x / w * 9 * Math.PI) * 0.035 + Math.sin(x / w * 23) * 0.006); }
  geo.computeVertexNormals(); geo.translate(0, -h / 2, 0);
  const c = canvas(256, 256), g = c.getContext("2d"); g.fillStyle = "#" + new THREE.Color(col).getHexString(); g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1, 3); }
  return mesh(geo, new THREE.MeshStandardMaterial({ map: ctex(c), roughness: 0.95, side: THREE.DoubleSide }));
}

// a simple house front across the street (for a window view): walls, roof, windows, door, a porch light
function houseFront(w, col, roofC, seed = 1, lit = 0.5) {
  const g = new THREE.Group(), wall = std(col, 0.85), roof = std(roofC, 0.8), trim = std(0xf4f0e6, 0.6);
  g.add(mesh(new THREE.BoxGeometry(w, 3.2, 4), wall, 0, 1.6, 0));
  const rg = new THREE.CylinderGeometry(0.01, w * 0.62, 1.6, 4, 1); rg.rotateY(Math.PI / 4); const r = mesh(rg, roof, 0, 4.0, 0); r.scale.set(1, 1, 4 / w * 0.9); g.add(r);
  const winM = new THREE.MeshStandardMaterial({ color: 0x1a2030, emissive: 0xffc878, emissiveIntensity: 0 }); g.userData.win = winM;
  for (const [x, y] of [[-w * 0.28, 1.2], [w * 0.28, 1.2], [-w * 0.28, 2.5], [w * 0.28, 2.5]]) { g.add(mesh(new THREE.BoxGeometry(0.9, 0.8, 0.05), trim, x, y, 2.01)); const wi = mesh(new THREE.BoxGeometry(0.78, 0.68, 0.06), winM, x, y, 2.02); g.add(wi); }
  g.add(mesh(new THREE.BoxGeometry(0.8, 1.7, 0.06), std(0x6a3a2a, 0.6), 0, 0.85, 2.02));
  return g;
}

export async function createKidRoom(renderer, cfg = {}) {
  const C = { wall: 0x5a6a8a, accent: 0x3a4a6a, floor: "laminate_floor_02", rug: 0x8a3a4a, duvet: 0x3a5a8a, pillow: 0xe8e4dc, deskTop: 0xf2efe8, rgb: 0x3de0ff,
    posters: ["space", "racer", "hoops", "dragon"], window: { outside: "night" }, door: true, hall: true, chairC: 0xd8443a, hdri: "qwantani_night_puresky_2k.hdr", desks: [0.25], ...cfg };
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.03, 300);
  const sky = await hdri(renderer, scene, C.hdri); sky.apply(scene, C.env ?? 0.25, 1, 0);
  const X0 = -2.4, X1 = 2.4, Z0 = -2.4, Z1 = 2.4, HH = 2.6, TH = 0.12;

  // floor, walls, ceiling, skirting
  const floorM = pbr(C.floor, [1, 1], { color: C.floorTint ?? 0xd8c8b0 }); for (const k of ["map", "normalMap", "roughnessMap", "aoMap"]) if (floorM[k]) floorM[k].repeat.set(3, 3);
  scene.add(mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), floorM, 0, 0, 0, false));
  const plaster = pbr("white_plaster_02", [2, 2], { color: C.wall }), plaster2 = pbr("white_plaster_02", [2, 2], { color: C.accent });
  const ceilM = std(0xf0ece4, 0.95); scene.add(mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(Math.PI / 2), ceilM, 0, HH, 0, false));
  const skirt = std(0xf4f0e8, 0.5);
  // the window (left wall) and the door (back wall)
  const WZ = C.windowZ ?? -0.9, WW = 1.3, WY = 1.55, WHt = 1.2, DX = C.doorX ?? 1.25, DW = 0.9, DH = 2.05;
  const wall = (L, holes, mat) => { const g = new THREE.Group(), xs = new Set([-L / 2, L / 2]); holes.forEach((h) => { xs.add(h.x - h.w / 2); xs.add(h.x + h.w / 2); });
    const X = [...xs].sort((a, b) => a - b);
    for (let i = 0; i < X.length - 1; i++) { const a = X[i], b = X[i + 1], mx = (a + b) / 2; if (b - a < 1e-4) continue;
      const cuts = holes.filter((h) => mx > h.x - h.w / 2 && mx < h.x + h.w / 2).map((h) => [Math.max(0, h.y - h.h / 2), Math.min(HH, h.y + h.h / 2)]);
      let y = 0; for (const [p, q] of [...cuts, [HH, HH]]) { if (p - y > 1e-4) g.add(mesh(new THREE.BoxGeometry(b - a, p - y, TH), mat, mx, (y + p) / 2, 0)); y = Math.max(y, q); } }
    return g; };
  const front = wall(X1 - X0, [], plaster2); front.position.z = Z0 - TH / 2; scene.add(front);
  const backW = wall(X1 - X0, C.door ? [{ x: DX, y: DH / 2, w: DW, h: DH }] : [], plaster); backW.position.z = Z1 + TH / 2; scene.add(backW);
  const left = wall(Z1 - Z0, C.window ? [{ x: -WZ, y: WY, w: WW, h: WHt }] : [], plaster); left.rotation.y = Math.PI / 2; left.position.x = X0 - TH / 2; scene.add(left);
  const right = wall(Z1 - Z0, [], plaster); right.rotation.y = Math.PI / 2; right.position.x = X1 + TH / 2; scene.add(right);
  for (const [w, x, z, ry] of [[X1 - X0, 0, Z0 + 0.01, 0], [Z1 - Z0, X0 + 0.01, 0, Math.PI / 2], [Z1 - Z0, X1 - 0.01, 0, Math.PI / 2]]) { const s = mesh(new THREE.BoxGeometry(w, 0.09, 0.02), skirt, x, 0.045, z); s.rotation.y = ry; scene.add(s); }
  // LED strip along the top of the front wall
  const ledM = new THREE.MeshBasicMaterial({ color: C.led ?? C.rgb, toneMapped: false }); const led = mesh(new THREE.BoxGeometry(X1 - X0 - 0.1, 0.015, 0.015), ledM, 0, HH - 0.06, Z0 + 0.03, false); scene.add(led);
  const ledLight = new THREE.PointLight(C.led ?? C.rgb, 0, 4, 1.6); ledLight.position.set(0, HH - 0.2, Z0 + 0.3); scene.add(ledLight);

  // window: frame, glass, sill, curtains; outside: sky (the HDRI) or a street
  let glass = null, win = null;
  if (C.window) {
    win = new THREE.Group(); win.position.set(X0, WY, WZ); scene.add(win);
    const fr = std(0xf4f0e8, 0.5);
    for (const [h, d, y, z] of [[WHt + 0.08, 0.06, 0, -WW / 2], [WHt + 0.08, 0.06, 0, WW / 2], [0.06, WW + 0.08, WHt / 2, 0], [0.06, WW + 0.08, -WHt / 2, 0], [WHt, 0.04, 0, 0], [0.04, WW, 0.05, 0]]) win.add(mesh(new THREE.BoxGeometry(0.1, h, d), fr, 0, y, z));
    glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transmission: 0, transparent: true, opacity: 0.12, depthWrite: false });
    const gl = mesh(new THREE.PlaneGeometry(WW, WHt), glass, 0.0, 0, 0, false); gl.rotation.y = Math.PI / 2; win.add(gl);
    win.add(mesh(rbox(0.22, 0.04, WW + 0.2, 0.01), fr, 0.08, -WHt / 2 - 0.04, 0));
    for (const s of [-1, 1]) { const cu = curtain(0.55, 2.1, C.curtain ?? 0x2a3a5a); cu.position.set(X0 + 0.12, HH - 0.25, WZ + s * (WW / 2 + 0.18)); cu.rotation.y = Math.PI / 2; scene.add(cu); }
    scene.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, WW + 1.1, 8).rotateX(Math.PI / 2), std(0x2a2a2a, 0.4, { metalness: 0.6 }), X0 + 0.12, HH - 0.24, WZ));
  }
  // the street outside the window: a road along z at x = -10, a pavement, a lawn, three houses across the road
  const out = new THREE.Group(); scene.add(out); let houses = [], streetLamps = [];
  if (C.window && C.window.outside === "street") {
    const grass = pbr("leafy_grass", [1, 1], { color: 0xa8c088 }); for (const k of ["map", "normalMap", "roughnessMap", "aoMap"]) if (grass[k]) grass[k].repeat.set(20, 20);
    out.add(mesh(new THREE.PlaneGeometry(40, 60).rotateX(-Math.PI / 2), grass, -24, -1.0, 0, false));
    const road = pbr("clean_asphalt", [1, 1], { color: 0x9a9a9a }); for (const k of ["map", "normalMap", "roughnessMap", "aoMap"]) if (road[k]) road[k].repeat.set(2, 16);
    out.add(mesh(new THREE.PlaneGeometry(7, 60).rotateX(-Math.PI / 2), road, -11, -0.98, 0, false));
    for (let z = -28; z < 28; z += 3) out.add(mesh(new THREE.PlaneGeometry(0.15, 1.4).rotateX(-Math.PI / 2), std(0xf4f0d8, 0.6), -11, -0.97, z, false));
    for (const x of [-7.2, -14.8]) out.add(mesh(new THREE.BoxGeometry(1.4, 0.15, 60), std(0xc8c4bc, 0.8), x, -0.93, 0));
    const cols = [[0xd8c8a8, 0x7a3a2a], [0xa8c0d8, 0x3a3a4a], [0xe8d8c0, 0x5a4a3a], [0xc8a888, 0x4a3a3a]];
    for (let i = 0; i < 4; i++) { const h = houseFront(7, cols[i][0], cols[i][1], i); h.position.set(-20, -1, -12 + i * 8.5); h.rotation.y = Math.PI / 2; out.add(h); houses.push(h); }
    const tr = await safe(() => model("jacaranda_tree")); if (tr) for (const [x, z, s] of [[-16, -6, 0.6], [-16, 9, 0.55], [-5.5, -9, 0.5]]) { const t = tr.clone(true); t.position.set(x, -1, z); t.scale.setScalar(s); out.add(t); }
    const lp = await safe(() => model("street_lamp_01")); if (lp) for (const z of [-8, 6]) { const l = lp.clone(true); l.position.set(-7.5, -1, z); fit(l, 4.5); out.add(l); streetLamps.push(l); }
  }
  // the hallway behind the door: a dark corridor with a faint light at the far end
  let door = null, hallLight = null;
  if (C.door) {
    door = new THREE.Group(); door.position.set(DX - DW / 2, 0, Z1); scene.add(door);
    const leaf = mesh(rbox(DW - 0.02, DH - 0.02, 0.045, 0.01), std(C.doorC ?? 0xf0ece4, 0.5), (DW - 0.02) / 2, DH / 2, 0); door.add(leaf);
    door.add(mesh(new THREE.SphereGeometry(0.03, 12, 8), std(0xc8c0a8, 0.3, { metalness: 0.8 }), DW - 0.1, 1.0, 0.04));
    const trim = std(0xf4f0e8, 0.5); for (const [w, h, x, y] of [[0.07, DH + 0.07, DX - DW / 2 - 0.035, DH / 2], [0.07, DH + 0.07, DX + DW / 2 + 0.035, DH / 2], [DW + 0.14, 0.07, DX, DH + 0.035]]) scene.add(mesh(new THREE.BoxGeometry(w, h, TH + 0.03), trim, x, y, Z1 + TH / 2));
    if (C.hall) {
      const hl = new THREE.Group(); scene.add(hl); const hw = 1.3, hz0 = Z1 + TH, hz1 = Z1 + 6;
      const hm = pbr("white_plaster_02", [2, 2], { color: C.hallWall ?? 0x8a8478 });
      hl.add(mesh(new THREE.PlaneGeometry(hw + 2.5, hz1 - hz0).rotateX(-Math.PI / 2), floorM, DX, 0, (hz0 + hz1) / 2, false));
      hl.add(mesh(new THREE.PlaneGeometry(hw + 2.5, hz1 - hz0).rotateX(Math.PI / 2), ceilM, DX, HH, (hz0 + hz1) / 2, false));
      for (const s of [-1, 1]) { const w2 = mesh(new THREE.BoxGeometry(0.1, HH, hz1 - hz0), hm, DX + s * (hw / 2 + 0.05) + (s > 0 ? 0 : 0), HH / 2, (hz0 + hz1) / 2); hl.add(w2); }
      hl.add(mesh(new THREE.BoxGeometry(hw, HH, 0.1), hm, DX, HH / 2, hz1));
      // a side opening (another room's doorway) on the right, and a picture frame
      { const fr2 = mesh(new THREE.PlaneGeometry(0.5, 0.4), std(0x3a3430, 0.6), DX - hw / 2 + 0.01, 1.5, hz0 + 2.5, false); fr2.rotation.y = Math.PI / 2; hl.add(fr2); }
      hallLight = new THREE.PointLight(C.hallC ?? 0x8aa0d8, C.hallI ?? 0.6, 6, 1.6); hallLight.position.set(DX, 0.4, hz1 - 0.4); scene.add(hallLight);
      const nl = mesh(new THREE.BoxGeometry(0.06, 0.04, 0.02), new THREE.MeshBasicMaterial({ color: 0xb8c8ff, toneMapped: false }), DX + 0.3, 0.35, hz1 - 0.06, false); hl.add(nl);
    }
  }

  // ------------------------------------------------------------------ furniture
  const desks = (C.desks || []).map((x, i) => { const d = makeDesk({ w: C.deskW ?? 1.5, top: C.deskTop, rgb: i ? (C.rgb2 ?? 0xff3df0) : C.rgb, tower: C.tower ?? true }); d.position.set(x, 0, Z0 + 0.38); scene.add(d); return d; });
  const chairs = desks.map((d, i) => { const ch = makeGamingChair(i ? (C.chairC2 ?? 0x3d8aff) : C.chairC); ch.position.set(d.position.x, 0, Z0 + 1.2); scene.add(ch); return ch; });
  // the bed along the left wall, head at the back
  const BED = V(X0 + 0.55, 0, C.bedZ ?? 1.25), bed = new THREE.Group(); bed.position.copy(BED); scene.add(bed);
  { const wood = std(C.bedWood ?? 0x8a6a4a, 0.55), L = 2.05, Wd = 1.0;
    bed.add(mesh(rbox(Wd + 0.06, 0.28, L + 0.06, 0.03), wood, 0, 0.2, 0));
    bed.add(mesh(rbox(Wd + 0.06, 0.9, 0.07, 0.03), wood, 0, 0.5, L / 2 + 0.02));
    bed.add(mesh(rbox(Wd, 0.2, L, 0.06), std(0xf4f2ec, 0.9), 0, 0.42, 0));
    const dg = new RoundedBoxGeometry(Wd + 0.08, 0.12, L * 0.72, 6, 0.06), dp = dg.attributes.position; for (let i = 0; i < dp.count; i++) { const x = dp.getX(i), z = dp.getZ(i); dp.setY(i, dp.getY(i) + Math.sin(x * 9 + z * 4) * 0.012 + Math.sin(z * 13) * 0.008); } dg.computeVertexNormals();
    const fab = pbr("fabric_pattern_05", [2, 2], { color: C.duvet }); bed.add(mesh(dg, fab, 0, 0.56, -L * 0.13));
    bed.add(mesh(rbox(Wd + 0.1, 0.05, 0.3, 0.025), std(0xf4f2ec, 0.85), 0, 0.59, L * 0.22)); // folded sheet edge
    for (const s of [-1, 1]) { const pl = mesh(rbox(0.42, 0.13, 0.28, 0.06), std(C.pillow, 0.9), s * 0.24, 0.6, L / 2 - 0.22); pl.rotation.x = -0.25; bed.add(pl); }
  }
  // nightstand + digital clock (canvas: any time), a dresser, a shelf with books and things, a rug, a ceiling light
  const ns = await safe(() => model("side_table_01")); const NS = V(X0 + 0.3, 0, (C.bedZ ?? 1.25) - 1.35); if (ns) { fit(ns, 0.55); ground(ns); ns.position.add(NS); scene.add(ns); }
  const clockC = canvas(256, 96), clockG = clockC.getContext("2d"), clockT = ctex(clockC); let clockText = "";
  const setClock = (txt, col = "#ff3d3d") => { if (txt === clockText) return; clockText = txt; clockG.fillStyle = "#050505"; clockG.fillRect(0, 0, 256, 96); clockG.font = "700 72px 'Chakra Petch', monospace"; clockG.textAlign = "center"; clockG.textBaseline = "middle"; clockG.shadowColor = col; clockG.shadowBlur = 16; clockG.fillStyle = col; clockG.fillText(txt, 128, 52); clockT.needsUpdate = true; };
  const clock = new THREE.Group(); clock.position.copy(NS).add(V(0, 0.56, 0)); clock.rotation.y = Math.PI / 2 - 0.4; scene.add(clock);
  clock.add(mesh(rbox(0.2, 0.08, 0.07, 0.02), std(0x1a1a1e, 0.4), 0, 0.04, 0)); clock.add(mesh(new THREE.PlaneGeometry(0.17, 0.06), new THREE.MeshBasicMaterial({ map: clockT, toneMapped: false }), 0, 0.042, 0.0355, false));
  setClock(C.clock ?? "3:00");
  const dr = await safe(() => model("drawer_cabinet")); if (dr) { fit(dr, 1.0); ground(dr); dr.position.set(X1 - 0.35, 0, 1.2); dr.rotation.y = -Math.PI / 2; scene.add(dr); }
  // a wall shelf over the desk: books, a plant, the boombox, a duck, a football
  const SH = new THREE.Group(); SH.position.set(C.shelfX ?? -1.2, 1.55, Z0 + 0.14); scene.add(SH);
  SH.add(mesh(rbox(1.1, 0.03, 0.24, 0.008), std(0x8a6a4a, 0.55), 0, 0, 0));
  { let x = -0.5; const cols = [0xc8323a, 0x2a5a8a, 0xe8c34a, 0x3a7a4a, 0x6a3a7a, 0xe86a2a, 0x2a2a3a, 0xd8d0c0]; for (let i = 0; i < 9; i++) { const w = 0.03 + (i % 3) * 0.008, h = 0.17 + (i * 37 % 7) * 0.012; SH.add(mesh(new THREE.BoxGeometry(w, h, 0.15), std(cols[i % 8], 0.75), x + w / 2, 0.015 + h / 2, 0)); x += w + 0.004; } }
  const pp = await safe(() => model("potted_plant_04")); if (pp) { fit(pp, 0.28); ground(pp); pp.position.add(V(0.38, 0.015, 0)); SH.add(pp); }
  const duck = await safe(() => model("rubber_duck_toy")); if (duck) { fit(duck, 0.1); ground(duck); duck.position.add(V(0.12, 0.015, 0.02)); duck.rotation.y = 0.6; SH.add(duck); }
  const bb = await safe(() => model("boombox")); if (bb) { fit(bb, 0.32); ground(bb); bb.position.set(X1 - 0.35, 1.0, 1.0); bb.rotation.y = -Math.PI / 2; scene.add(bb); }
  const fb = await safe(() => model("football")); if (fb) { fit(fb, 0.22); ground(fb); fb.position.set(X1 - 0.5, 0, -0.3); scene.add(fb); }
  const box = await safe(() => model("cardboard_box_01")); if (box) { fit(box, 0.45); ground(box); box.position.set(X0 + 0.35, 0, Z0 + 0.4); box.rotation.y = 0.3; scene.add(box); }
  const bsk = await safe(() => model("wicker_basket_02")); if (bsk) { fit(bsk, 0.45); ground(bsk); bsk.position.set(X1 - 0.4, 0, Z1 - 0.45); scene.add(bsk); }
  const lamp = await safe(() => model("desk_lamp_arm_01")); let lampLight = null;
  if (lamp && desks[0]) { fit(lamp, 0.55); ground(lamp); lamp.position.set(desks[0].position.x - (C.deskW ?? 1.5) / 2 + 0.12, 0.74, Z0 + 0.2); lamp.rotation.y = 0.6; scene.add(lamp); }
  lampLight = new THREE.SpotLight(0xffd8a8, 0, 3, 0.9, 0.6, 1.5); lampLight.position.set((desks[0]?.position.x ?? 0) - 0.4, 1.25, Z0 + 0.35); lampLight.target.position.set((desks[0]?.position.x ?? 0) - 0.2, 0.74, Z0 + 0.6); lampLight.castShadow = true; lampLight.shadow.mapSize.set(1024, 1024); scene.add(lampLight, lampLight.target);
  const pad = await safe(() => model("gamepad")); if (pad && desks[0]) { fit(pad, 0.15); ground(pad); pad.position.add(V(desks[0].position.x - 0.45, 0.74, Z0 + 0.62)); pad.rotation.y = 0.4; scene.add(pad); }
  // the rug
  const rugC = canvas(512, 384), rg2 = rugC.getContext("2d"); rg2.fillStyle = "#" + new THREE.Color(C.rug).getHexString(); rg2.fillRect(0, 0, 512, 384); rg2.strokeStyle = "rgba(255,255,255,.35)"; rg2.lineWidth = 14; rg2.strokeRect(24, 24, 464, 336); rg2.lineWidth = 6; rg2.strokeRect(50, 50, 412, 284);
  for (let i = 0; i < 8000; i++) { rg2.fillStyle = `rgba(${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},0.04)`; rg2.fillRect(Math.random() * 512, Math.random() * 384, 2, 2); }
  scene.add(mesh(new THREE.BoxGeometry(2.2, 0.012, 1.6), new THREE.MeshStandardMaterial({ map: ctex(rugC), roughness: 1 }), C.rugX ?? 0.3, 0.006, C.rugZ ?? 0.2));
  // posters
  const PP = C.posterSpots || [[X1 - 0.005, 1.55, -1.2, -Math.PI / 2], [X1 - 0.005, 1.55, -0.3, -Math.PI / 2], [Z0, 1.75, 1.15, 0], [Z1, 1.6, -0.6, Math.PI]];
  const posters = [];
  C.posters.forEach((k, i) => { const s = PP[i]; if (!s) return; const t = typeof k === "string" ? posterTex(k) : posterTex(k.kind, k); const p = mesh(new THREE.PlaneGeometry(0.5, 0.7), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, 0, 0, false);
    if (s[3] === 0) p.position.set(s[2], s[1], Z0 + 0.005); else if (s[3] === Math.PI) { p.position.set(s[2], s[1], Z1 - 0.005); p.rotation.y = Math.PI; } else { p.position.set(s[0], s[1], s[2]); p.rotation.y = s[3]; }
    p.rotation.z = (i % 2 ? 1 : -1) * 0.015; scene.add(p); posters.push(p); });
  // ceiling light: a flush dome
  const CL = V(C.ceilX ?? 0, HH, C.ceilZ ?? 0.2), domeM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d8, emissiveIntensity: 1 });
  scene.add(mesh(new THREE.SphereGeometry(0.22, 24, 12, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI), domeM, CL.x, HH - 0.005, CL.z, false));
  const ceil = new THREE.PointLight(0xffe8c8, 10, 9, 1.4); ceil.position.copy(CL).add(V(0, -0.3, 0)); ceil.castShadow = true; ceil.shadow.mapSize.set(1024, 1024); ceil.shadow.bias = -0.002; scene.add(ceil);

  // ------------------------------------------------------------------ light: moon (or daylight) through the window, a sky fill, the screens' glow
  const moon = new THREE.DirectionalLight(C.sunC ?? 0x8aa8ff, C.sunI ?? 1.2); moon.position.set(-8, 5, WZ - 2); moon.target.position.set(0, 0.5, WZ + 1); moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.03; Object.assign(moon.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 }); scene.add(moon, moon.target);
  const hemi = new THREE.HemisphereLight(C.hemiSky ?? 0x8a9ac8, C.hemiGround ?? 0x3a3040, C.hemiI ?? 0.25); scene.add(hemi);
  const glows = desks.map((d, i) => { const l = new THREE.PointLight(C.glowC ?? 0x9ab8ff, 0, 3.2, 1.4); l.position.copy(d.position).add(V(0, 1.15, 0.25)); scene.add(l); return l; });

  const setMood = (m = {}) => {
    ceil.intensity = m.ceil ?? 10; domeM.emissiveIntensity = (m.ceil ?? 10) > 0.2 ? Math.min(1.4, (m.ceil ?? 10) / 8) : 0.0;
    moon.intensity = m.sun ?? (C.sunI ?? 1.2); hemi.intensity = m.hemi ?? (C.hemiI ?? 0.25); lampLight.intensity = m.lamp ?? 0;
    ledLight.intensity = m.led ?? 0; ledM.color.setHex(m.ledOff ? 0x111111 : (C.led ?? C.rgb));
    glows.forEach((l, i) => (l.intensity = Array.isArray(m.glow) ? m.glow[i] ?? 0 : m.glow ?? 0));
    desks.forEach((d) => { d.userData.glowM.color.setScalar(m.rgbOff ? 0.02 : 0.6); d.userData.fans.forEach((f) => f.material.color.setHex(m.rgbOff ? 0x111111 : f.userData.c ?? (f.userData.c = f.material.color.getHex()))); });
    if (hallLight) hallLight.intensity = m.hall ?? (C.hallI ?? 0.6);
    scene.environmentIntensity = m.env ?? (C.env ?? 0.25); scene.backgroundIntensity = m.bg ?? 1;
    houses.forEach((h) => (h.userData.win.emissiveIntensity = m.houseWin ?? 0));
  };
  setMood({});
  return { scene, camera, sky, X0, X1, Z0, Z1, HH, WZ, WY, WW, WHt, DX, DW, DH, door, desks, chairs, bed, BED, NS, clock, setClock, ceil, domeM, moon, hemi, glows, lampLight, ledLight, hallLight, glass, win, out, houses, posters, SH,
    setMood, sunDir: moon.position.clone().sub(moon.target.position).normalize(), bloom: { strength: 0.45, radius: 0.5, threshold: 0.85 }, exposure: 1, post: {} };
}
