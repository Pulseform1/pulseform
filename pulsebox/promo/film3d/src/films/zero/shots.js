// ZERO: two million people are watching the Hyperlane World Finals when Jay's controller dies. Three months earlier he
// was ranked 48,000, and every night the same faceless player, ZERO, beat him by exactly one second. He grinds to #2.
// #1 is ZERO. The finals: a masked ZERO, lap for lap, dead even... the controller dies, ten seconds to reconnect. ZERO
// stands up, walks across the stage, hands him a spare controller and takes off the mask: it's his dad, deployed
// overseas for a year, who landed that morning, and who logged in every night from the other side of the world just
// to race his son. "Now race me for real." Jay wins by exactly one second. Did his dad let him win?
import * as THREE from "three";
import { createArena, createBarracks, makeDad, makePad, holdPad } from "../../sets/arena.js";
import { createHyperlane } from "../../sets/hyperlane.js";
import { createBedroom } from "../../sets/bedroom.js";
import { createCta } from "../../sets/cta.js";
import { makeJay, pose } from "../../jay.js";
import { labelTexture } from "../../textures.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920;
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; }
function shake(cam, amt, t) { cam.position.x += Math.sin(t * 61) * amt; cam.position.y += Math.cos(t * 53) * amt; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const CP = (px, w = 700) => `${w} ${px}px 'Chakra Petch', sans-serif`, IN = (px, w = 900) => `${w} ${px}px 'Inter', sans-serif`;
const fmt = (n) => Math.round(n).toLocaleString("en-US");
// the ZERO mark: an oval zero with a slash
function zeroMark(g, x, y, s, col = "#ffffff", lw = 0.16) { g.save(); g.translate(x, y); g.strokeStyle = col; g.lineWidth = s * lw; g.lineCap = "round"; g.beginPath(); g.ellipse(0, 0, s * 0.42, s * 0.62, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(-s * 0.32, s * 0.5); g.lineTo(s * 0.32, -s * 0.5); g.stroke(); g.restore(); }

export function makeShots(renderer, tl) {
  const A = createArena(renderer), hl = createHyperlane(), bed = createBedroom({ headset: true, lamp: true }), bar = createBarracks(), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const SY = A.STAGE_Y;
  bed.phone.visible = false; hl.key.visible = false;

  // ---------------------------------------------------------------- Hyperlane: ZERO's car is black with white light
  hl.rival.traverse((o) => { if (!o.isMesh) return; const m = o.material;
    if (m.isMeshPhysicalMaterial) { o.material = m.clone(); o.material.color.set(0x0b0b0e); o.material.metalness = 0.8; o.material.roughness = 0.2; }
    else if (m.isMeshBasicMaterial && !m.transparent && m.color.getHex() !== 0xffffff && m.color.getHex() !== 0xff2a5a) { o.material = m.clone(); o.material.color.set(0xeef2ff); }
    else if (m.isMeshBasicMaterial && m.color.getHex() === 0xff2a5a && o.parent === hl.rival.userData.headG) { o.material = m.clone(); o.material.color.set(0xffffff); } });
  hl.rival.userData.under.material = hl.rival.userData.under.material.clone(); hl.rival.userData.under.material.color.set(0xdfe6ff);
  hl.rival.traverse((o) => { if (o.isPointLight) o.color.set(0xdfe6ff); });
  const tag = (text, col) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(text, { w: 1024, h: 200, px: 120, color: col }), transparent: true, depthWrite: false })); s.scale.set(3.0, 0.6, 1); s.position.y = 1.9; return s; };
  hl.jayCar.add(tag("JAY", "#ff9a5a")); hl.rival.add(tag("ZERO", "#f2f4ff"));
  const finish = new THREE.Group(); hl.scene.add(finish);
  { const c = document.createElement("canvas"); c.width = 512; c.height = 64; const g = c.getContext("2d"); for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#111" : "#f4f4f4"; g.fillRect(i * 16, j * 16, 16, 16); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const banner = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.1), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); banner.position.y = 4.6; finish.add(banner);
    const line0 = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.6), new THREE.MeshBasicMaterial({ map: tx })); line0.rotation.x = -Math.PI / 2; line0.position.y = 0.03; finish.add(line0);
    for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 5.2, 12), new THREE.MeshStandardMaterial({ color: 0x222228, metalness: 0.6 })); post.position.set(4.6 * s, 2.6, 0); finish.add(post); } }
  // race(t, {dist, jz, rz}): -z is ahead
  function race(t, { dist, jz = 0, rz = 0, jx = -1.5, rx = 1.5, finishAt = null, boost = 0.6 }) {
    hl.update(t, { dist, rainSpeed: 1 });
    hl.jayCar.position.set(jx + Math.sin(t * 1.3) * 0.12, 0.55 + Math.sin(t * 3) * 0.04, jz); hl.rival.position.set(rx + Math.sin(t * 1.1 + 1) * 0.1, 0.55 + Math.sin(t * 3.4) * 0.04, rz);
    hl.jayCar.rotation.set(0, Math.sin(t * 1.3) * 0.04, Math.sin(t * 1.3) * 0.05); hl.rival.rotation.set(0, Math.sin(t * 1.1 + 1) * 0.03, Math.sin(t * 1.1 + 1) * 0.04);
    hl.jayCar.setBoost(boost, t); hl.rival.setBoost(boost, t);
    finish.visible = finishAt !== null; if (finishAt !== null) finish.position.set(0, 0, finishAt + dist);
  }
  // the race, live, for the LED wall, the pod monitors and the laptops
  const raceRT = new THREE.WebGLRenderTarget(1280, 720, { samples: 4 }); raceRT.texture.colorSpace = THREE.SRGBColorSpace;
  const raceCam = new THREE.PerspectiveCamera(58, 16 / 9, 0.1, 900);
  function renderRace(t, opt, view = "chase") {
    race(t, opt); const old = renderer.getRenderTarget(), ex = renderer.toneMappingExposure;
    if (view === "chase") { raceCam.position.set(0, 3.0, 8.5); raceCam.lookAt(0, 0.6, -12); }
    else if (view === "zero") { const r = hl.rival.position; raceCam.position.set(r.x - 0.2, 2.2, r.z + 6.5); raceCam.lookAt(r.x - 0.6, 0.7, r.z - 12); }
    else if (view === "jay") { const j = hl.jayCar.position; raceCam.position.set(j.x + 0.2, 2.2, j.z + 6.5); raceCam.lookAt(j.x + 0.6, 0.7, j.z - 12); }
    renderer.setRenderTarget(raceRT); renderer.toneMappingExposure = 1; renderer.render(hl.scene, raceCam); renderer.setRenderTarget(old); renderer.toneMappingExposure = ex;
  }

  // ---------------------------------------------------------------- the photo: Jay and his dad (on Jay's desk, and taped up overseas)
  const photoRT = new THREE.WebGLRenderTarget(300, 380, { samples: 4 }); photoRT.texture.colorSpace = THREE.SRGBColorSpace;
  { const ps = new THREE.Scene(); const c = document.createElement("canvas"); c.width = 8; c.height = 256; const g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#7ab8ff"); gr.addColorStop(0.7, "#cfe6ff"); gr.addColorStop(0.72, "#5a8a4a"); gr.addColorStop(1, "#3a6a2a"); g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
    const bg = new THREE.CanvasTexture(c); bg.colorSpace = THREE.SRGBColorSpace; ps.background = bg;
    const j = makeJay(), d = makeDad({ outfit: "tee" }); d.mask.visible = false; ps.add(j.root, d.root);
    j.root.position.set(-0.42, 0, 0); j.root.rotation.y = 0.25; pose(j, "stand", 0, { smile: 0.8, noBlink: true }); j.J.shoulder1.rotation.set(-0.3, 0, 1.2);
    d.root.position.set(0.48, 0, -0.2); d.root.rotation.y = -0.2; pose(d, "stand", 0, { smile: 0.6, noBlink: true }); d.J["shoulder-1"].rotation.set(-0.2, 0, -1.3); d.J["elbow-1"].rotation.x = -0.6;
    ps.add(new THREE.HemisphereLight(0xffffff, 0x4a6a3a, 1.6)); const sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.position.set(2, 4, 5); ps.add(sun);
    const pc = new THREE.PerspectiveCamera(30, 300 / 380, 0.1, 50); pc.position.set(0, 1.85, 5.2); pc.lookAt(0, 1.5, 0);
    const old = renderer.getRenderTarget(); renderer.setRenderTarget(photoRT); renderer.render(ps, pc); renderer.setRenderTarget(old); }
  const frameM = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.5 });
  { const fr = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.25, 0.02), frameM); fr.add(b); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.215), new THREE.MeshBasicMaterial({ map: photoRT.texture, color: 0x8a8a8a })); p.position.z = 0.011; fr.add(p);
    fr.position.set(0.82, 0.92, -1.78); fr.rotation.set(-0.12, -0.35, 0); bed.scene.add(fr); }
  bar.photoT.dispose(); bar.scene.traverse((o) => { if (o.isMesh && o.material.map === bar.photoT) { o.material.map = photoRT.texture; o.material.needsUpdate = true; } });

  // ---------------------------------------------------------------- the LED wall: graphics, and the HUD over the race
  const WG = A.wallG, WC = A.wallC;
  const hudC = document.createElement("canvas"); hudC.width = 1280; hudC.height = 720; const HG = hudC.getContext("2d"), hudT = new THREE.CanvasTexture(hudC); hudT.colorSpace = THREE.SRGBColorSpace;
  const hud = new THREE.Mesh(new THREE.PlaneGeometry(25.6, 14.4), new THREE.MeshBasicMaterial({ map: hudT, transparent: true, depthWrite: false, color: 0xc8c8c8 })); hud.position.copy(A.wall.position).add(V(0, 0, 0.06)); hud.userData.noAO = true; A.scene.add(hud);
  function wallHud(lap, lead, extra = "") {   // "LAP 2/3", who leads; drawn over the race
    HG.clearRect(0, 0, 1280, 720); HG.fillStyle = "rgba(4,4,10,.72)"; rr(HG, 40, 30, 1200, 96, 20); HG.fill();
    HG.font = CP(52); HG.textBaseline = "middle"; HG.textAlign = "left"; HG.fillStyle = "#ff9a5a"; HG.fillText("JAY", 80, 80); HG.textAlign = "right"; HG.fillStyle = "#f2f4ff"; HG.fillText("ZERO", 1200, 80);
    HG.textAlign = "center"; HG.fillStyle = "#ffd23d"; HG.fillText(lap, 640, 80);
    if (lead) { HG.font = CP(40); HG.fillStyle = lead === "JAY" ? "#ff9a5a" : lead === "EVEN" ? "#ffd23d" : "#f2f4ff"; HG.fillText(lead === "EVEN" ? "DEAD EVEN" : `${lead} LEADS`, 640, 168); }
    if (extra) { HG.font = CP(120); HG.fillStyle = "#ffffff"; HG.fillText(extra, 640, 560); }
    hudT.needsUpdate = true;
  }
  function wallIntro(t) {
    const g = WG; const gr = g.createLinearGradient(0, 0, 1280, 720); gr.addColorStop(0, "#1a0a06"); gr.addColorStop(0.5, "#06050c"); gr.addColorStop(1, "#0c0e18"); g.fillStyle = gr; g.fillRect(0, 0, 1280, 720);
    const sw = ((t * 0.35) % 1.4) * 1600 - 200; const sg = g.createLinearGradient(sw - 200, 0, sw + 200, 0); sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(255,255,255,.07)"); sg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = sg; g.fillRect(0, 0, 1280, 720);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = CP(40); g.fillStyle = "#ffd23d"; g.fillText("HYPERLANE  ·  WORLD FINALS", 640, 90);
    g.font = "400 190px 'Luckiest Guy', sans-serif"; g.fillStyle = "#ff8a3a"; g.shadowColor = "#ff6a1a"; g.shadowBlur = 40; g.fillText("JAY", 330, 380); g.shadowColor = "#dfe6ff"; g.fillStyle = "#f2f4ff"; g.fillText("ZERO", 950, 380); g.shadowBlur = 0;
    g.font = "400 110px 'Luckiest Guy', sans-serif"; g.fillStyle = "#ffffff"; g.fillText("VS", 640, 385);
    g.font = CP(36); g.fillStyle = "#c9d2e6"; g.fillText("RANK #2", 330, 520); g.fillText("RANK #1", 950, 520);
    g.font = CP(34); g.fillStyle = "#ff3a4a"; g.fillText("● LIVE", 640, 640); A.wallT.needsUpdate = true;
  }
  function wallDC(t, n) {   // CONTROLLER DISCONNECTED, the reconnect countdown
    const g = WG, pulse = 0.5 + 0.5 * Math.sin(t * 9); g.fillStyle = `rgb(${40 + pulse * 30},4,10)`; g.fillRect(0, 0, 1280, 720);
    for (let y = 0; y < 720; y += 6) { g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, y, 1280, 2); }
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = CP(70); g.fillStyle = "#ffffff"; g.fillText("CONTROLLER DISCONNECTED", 640, 140);
    g.font = CP(40); g.fillStyle = "#ffb0b8"; g.fillText("PLAYER 1 · JAY · RECONNECT IN", 640, 230);
    if (n != null) { g.font = "400 380px 'Luckiest Guy', sans-serif"; g.fillStyle = "#ff3a4a"; g.shadowColor = "#ff2a3a"; g.shadowBlur = 50; g.fillText(String(n), 640, 500); g.shadowBlur = 0; }
    A.wallT.needsUpdate = true;
  }
  function wallWin(t) {
    const g = WG; g.fillStyle = "#0c0802"; g.fillRect(0, 0, 1280, 720); const k = 0.5 + 0.5 * Math.sin(t * 5);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "400 230px 'Luckiest Guy', sans-serif"; g.fillStyle = "#ffd23d"; g.shadowColor = "#ffb020"; g.shadowBlur = 30 + k * 30; g.fillText("JAY WINS", 640, 330); g.shadowBlur = 0;
    g.font = CP(70); g.fillStyle = "#ffffff"; g.fillText("BY 1.000 SECONDS", 640, 540); g.font = CP(36); g.fillStyle = "#ff9a5a"; g.fillText("HYPERLANE WORLD CHAMPION", 640, 640); A.wallT.needsUpdate = true;
  }
  // the side screens: JAY (orange) and ZERO (white)
  function sides(revealed = false) {
    A.sideC.forEach((c, i) => { const g = c.getContext("2d"); g.fillStyle = i ? "#08080c" : "#120804"; g.fillRect(0, 0, 512, 900); g.textAlign = "center"; g.textBaseline = "middle";
      if (!i) { g.font = "400 150px 'Luckiest Guy', sans-serif"; g.fillStyle = "#ff8a3a"; g.fillText("JAY", 256, 600); g.font = CP(40); g.fillStyle = "#c9d2e6"; g.fillText("WORLD #2", 256, 720); g.fillStyle = "#ff8a3a"; g.beginPath(); g.arc(256, 300, 150, 0, 7); g.fill(); g.fillStyle = "#120804"; g.font = "400 160px 'Luckiest Guy', sans-serif"; g.fillText("J", 256, 310); }
      else { zeroMark(g, 256, 300, 260, "#f2f4ff"); g.font = "400 150px 'Luckiest Guy', sans-serif"; g.fillStyle = "#f2f4ff"; g.fillText(revealed ? "DAD" : "ZERO", 256, 600); g.font = CP(40); g.fillStyle = "#c9d2e6"; g.fillText("WORLD #1", 256, 720); } });
  }
  sides(false);

  // ---------------------------------------------------------------- the people on stage
  const J = A.jay, D = A.dad, maskProp = D.mask.clone(); A.scene.add(maskProp); maskProp.visible = false; maskProp.scale.setScalar(1.12);
  const jaySit = (lt, p = {}) => { A.pods.jay.seatAt(J); pose(J, "text", lt, { sit: true, pitch: p.pitch ?? 0.12, yaw: p.yaw ?? 0, fear: p.fear ?? 0, smile: p.smile ?? 0 }); J.J.spine.rotation.x = 0.16 + (p.lean ?? 0);
    if (p.mash) { const m = p.mash; J.J.elbow1.rotation.x += Math.sin(lt * 31) * 0.08 * m; J.J["elbow-1"].rotation.x += Math.sin(lt * 27 + 1) * 0.08 * m; }
    if (p.pad !== false) holdPad(J, p.pad ?? A.jayPad, { tilt: 0.55 }); };
  const dadSit = (lt, p = {}) => { A.pods.zero.seatAt(D); pose(D, "text", lt, { sit: true, pitch: p.pitch ?? 0.1, yaw: p.yaw ?? 0, smile: p.smile ?? 0 }); D.J.spine.rotation.x = 0.12 + (p.lean ?? 0); if (p.pad !== false) holdPad(D, A.dadPad, { tilt: 0.55 }); };
  const headOf = (rig) => { rig.root.updateMatrixWorld(true); return rig.J.head.getWorldPosition(V(0, 0, 0)); };
  const handOf = (rig, s = 1) => { rig.root.updateMatrixWorld(true); return rig.J["hand" + s].getWorldPosition(V(0, 0, 0)); };
  const padOn = (pad, on, col = null) => pad.setLed(on, col);
  // a camera with depth of field on what it looks at
  const CU = 1.85;   // the rigs have big heads and hands: close-ups sit this much further back than the offsets say
  let hideMon = false;
  const look = (cam, pos0, at, fov0, ap = 0.0025, maxblur = 0.009) => { hideMon = true; const fov = Math.max(fov0, 44); const pos = at.clone().add(pos0.clone().sub(at).multiplyScalar(CU)); aim(cam, pos, at, fov); return { dof: { focus: pos.distanceTo(at), aperture: ap * 0.8, maxblur } }; };

  // ---------------------------------------------------------------- 2D overlays
  const live = (g, t, viewers = 2000000, a = 1) => { g.save(); g.globalAlpha = a; g.fillStyle = "rgba(10,10,14,.72)"; rr(g, 60, 150, 470, 82, 41); g.fill();
    g.fillStyle = "#ff2a3a"; rr(g, 72, 162, 150, 58, 29); g.fill(); g.fillStyle = "#fff"; g.font = CP(36); g.textBaseline = "middle"; g.textAlign = "left";
    g.beginPath(); g.arc(102, 191, 10 + Math.sin(t * 6) * 1.5, 0, 7); g.fill(); g.fillText("LIVE", 120, 192);
    g.font = CP(40); g.fillText(`👁 ${fmt(viewers)}`, 246, 193); g.restore(); };
  const rankCard = (g, t, t0, rank, { y = 330, label = "RANK", col = "#ffd23d", px = 200 } = {}) => { const k = easeOut(clamp((t - t0) / 0.3)); if (k <= 0) return;
    g.save(); g.globalAlpha = k; g.translate(W / 2, y + (1 - k) * 40); g.textAlign = "center"; g.textBaseline = "middle"; g.font = CP(52); g.fillStyle = "#c9d2e6"; g.fillText(label, 0, -px * 0.62);
    g.font = `400 ${px}px 'Luckiest Guy', sans-serif`; g.lineJoin = "round"; g.lineWidth = px * 0.12; g.strokeStyle = "#0b0d1a"; g.strokeText(rank, 0, 12); g.fillStyle = col; g.fillText(rank, 0, 12); g.restore(); };
  const profile = (g, t, t0, tPic, tVoice) => {   // ZERO's player card: no picture, no voice
    const k = easeOut(clamp((t - t0) / 0.3)); if (k <= 0) return; g.save(); g.globalAlpha = k; g.translate(0, (1 - k) * 40);
    g.fillStyle = "rgba(8,8,12,.86)"; rr(g, 110, 250, W - 220, 400, 34); g.fill(); g.strokeStyle = "rgba(242,244,255,.35)"; g.lineWidth = 3; g.stroke();
    g.fillStyle = "#1c1c24"; g.beginPath(); g.arc(270, 450, 110, 0, 7); g.fill(); g.fillStyle = "#3a3a46"; g.beginPath(); g.arc(270, 420, 42, 0, 7); g.fill(); g.beginPath(); g.ellipse(270, 515, 72, 46, 0, Math.PI, 0); g.fill();
    g.font = "400 120px 'Luckiest Guy', sans-serif"; g.fillStyle = "#6a6a78"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", 270, 455);
    g.textAlign = "left"; g.font = CP(30); g.fillStyle = "#9aa3c7"; g.fillText("PLAYER", 430, 330); zeroMark(g, 470, 410, 70, "#f2f4ff"); g.font = "400 96px 'Luckiest Guy', sans-serif"; g.fillStyle = "#f2f4ff"; g.fillText("ZERO", 530, 418);
    const row = (tt, y, text, icon) => { const a = clamp((t - tt) / 0.2); if (a <= 0) return; g.globalAlpha = k * a; g.font = CP(40); g.fillStyle = "#ff6a7a"; g.fillText(text, 500, y); icon(430, y); g.globalAlpha = k; };
    row(tPic, 520, "NO PICTURE", (x, y) => { g.strokeStyle = "#ff6a7a"; g.lineWidth = 6; g.strokeRect(x, y - 20, 44, 36); g.beginPath(); g.moveTo(x - 6, y + 24); g.lineTo(x + 50, y - 26); g.stroke(); });
    row(tVoice, 590, "NO VOICE", (x, y) => { g.strokeStyle = "#ff6a7a"; g.lineWidth = 6; rr(g, x + 12, y - 26, 20, 34, 10); g.stroke(); g.beginPath(); g.moveTo(x - 4, y + 24); g.lineTo(x + 48, y - 28); g.stroke(); });
    g.restore(); };
  const bigGap = (g, t, t0, text, col, y = 560, px = 200) => { const k = clamp((t - t0) / 0.12); if (k <= 0) return; const s = 1 + (1 - easeOut(clamp((t - t0) / 0.25))) * 0.5;
    g.save(); g.globalAlpha = k; g.translate(W / 2, y); g.scale(s, s); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `400 ${px}px 'Luckiest Guy', sans-serif`; g.lineJoin = "round"; g.lineWidth = px * 0.13; g.strokeStyle = "#0b0d1a"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); };
  const clock = (g, text) => { g.save(); g.fillStyle = "rgba(8,8,12,.7)"; rr(g, W - 360, 160, 300, 90, 20); g.fill(); g.font = CP(56); g.fillStyle = "#ff5a5a"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W - 210, 207); g.restore(); };
  const email = (g, t, t0, tLive, tVs) => {
    const k = easeOut(clamp((t - t0) / 0.35)); if (k <= 0) return; g.save(); g.globalAlpha = k; g.translate(0, (1 - k) * 80);
    g.fillStyle = "rgba(250,250,252,.97)"; rr(g, 80, 260, W - 160, 640, 34); g.fill();
    g.fillStyle = "#ff8a3a"; g.beginPath(); g.arc(170, 350, 44, 0, 7); g.fill(); g.fillStyle = "#fff"; g.font = CP(48); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("H", 170, 352);
    g.textAlign = "left"; g.font = IN(36, 800); g.fillStyle = "#14141c"; g.fillText("Hyperlane World Finals", 240, 336); g.font = IN(28, 600); g.fillStyle = "#6a6a7a"; g.fillText("to: jay · just now", 240, 378);
    g.fillStyle = "#e6e6ee"; g.fillRect(120, 420, W - 240, 3);
    g.font = IN(44, 900); g.fillStyle = "#14141c"; g.fillText("You've been invited", 120, 490); g.fillText("to the World Finals.", 120, 548);
    if (t > tLive) { const a = clamp((t - tLive) / 0.2); g.globalAlpha = k * a; g.fillStyle = "#ff2a3a"; rr(g, 120, 600, 150, 56, 28); g.fill(); g.fillStyle = "#fff"; g.font = CP(34); g.fillText("● LIVE", 140, 630); g.globalAlpha = k; }
    if (t > tVs) { const a = easeOut(clamp((t - tVs) / 0.25)); g.globalAlpha = k * a; g.fillStyle = "#0b0b10"; rr(g, 120, 690, W - 240, 170, 24); g.fill();
      g.textAlign = "center"; g.font = "400 96px 'Luckiest Guy', sans-serif"; g.fillStyle = "#ff8a3a"; g.fillText("JAY", 330, 780); g.fillStyle = "#ffffff"; g.font = "400 60px 'Luckiest Guy', sans-serif"; g.fillText("VS", W / 2, 780); zeroMark(g, 700, 776, 70, "#f2f4ff"); g.font = "400 96px 'Luckiest Guy', sans-serif"; g.fillStyle = "#f2f4ff"; g.fillText("ZERO", 830, 780); }
    g.restore(); };
  const boarding = (g, t, t0) => { const k = easeOut(clamp((t - t0) / 0.35)); if (k <= 0) return; g.save(); g.globalAlpha = k; g.translate(W / 2, 470 + (1 - k) * 60); g.rotate(-0.04);
    g.fillStyle = "#fbfaf6"; rr(g, -420, -150, 840, 300, 26); g.fill(); g.fillStyle = "#1d3a6a"; rr(g, -420, -150, 840, 84, 26); g.fill(); g.fillRect(-420, -100, 840, 34);
    g.fillStyle = "#fff"; g.font = CP(40); g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("BOARDING PASS", -380, -108); g.textAlign = "right"; g.fillText("✈", 380, -108);
    g.fillStyle = "#14141c"; g.textAlign = "left"; g.font = CP(30); g.fillStyle = "#7a7a8a"; g.fillText("PASSENGER", -380, -20); g.fillText("ARRIVES", 120, -20);
    g.font = CP(52); g.fillStyle = "#14141c"; g.fillText("DAD", -380, 32); g.fillText("7:05 AM", 120, 32); g.font = CP(34); g.fillStyle = "#c22a3a"; g.fillText("HOME · FINALS DAY", -380, 100);
    g.setLineDash([10, 10]); g.strokeStyle = "#c0c0c8"; g.lineWidth = 3; g.beginPath(); g.moveTo(80, -60); g.lineTo(80, 140); g.stroke(); g.restore(); };
  const miles = (g, t, t0) => {   // two dots on a dark map and the arc between them
    const k = clamp((t - t0) / 0.6); if (k <= 0) return; g.save(); g.globalAlpha = Math.min(1, k * 2); g.fillStyle = "rgba(6,8,14,.75)"; rr(g, 90, 250, W - 180, 330, 30); g.fill();
    const a = [230, 470], b = [850, 430]; g.strokeStyle = "#ffd23d"; g.lineWidth = 6; g.setLineDash([16, 12]); g.beginPath(); const n = 40;
    for (let i = 0; i <= n * k; i++) { const u = i / n, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * 170; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.setLineDash([]);
    for (const [p, name, col] of [[a, "JAY", "#ff8a3a"], [b, "DAD", "#f2f4ff"]]) { g.fillStyle = col; g.beginPath(); g.arc(p[0], p[1], 16, 0, 7); g.fill(); g.font = CP(40); g.textAlign = "center"; g.fillText(name, p[0], p[1] + 50); }
    g.font = "400 76px 'Luckiest Guy', sans-serif"; g.fillStyle = "#ffd23d"; g.textAlign = "center"; g.globalAlpha = clamp((t - t0 - 0.5) / 0.3); g.fillText("6,000 MILES", W / 2, 330); g.restore(); };
  const slam = (text, t, until, color = "#ffffff", y = 560, px = 120) => ({ text, t, until, color, y, px });

  // ---------------------------------------------------------------- the stage, ready for the final (shared by every arena shot)
  function stage(t, o = {}) {
    if (o.wallMode === "race") { renderRace(t, o.race, o.view || "chase"); hud.visible = true; wallHud(o.lap || "FINAL LAP", o.lead || "", o.hudExtra || ""); }
    else { hud.visible = false; if (o.wallMode === "dc") wallDC(t, o.n); else if (o.wallMode === "win") wallWin(t); else wallIntro(t); }
    const raceTex = o.wallMode === "race" ? raceRT.texture : null;
    A.update(t, { wall: raceTex, wallTint: o.wallMode === "dc" ? 0xff2a3a : o.wallMode === "win" ? 0xffb040 : o.wallMode === "race" ? 0x9a6aff : 0xff7a3a, wallBright: o.wallBright ?? 1, beams: o.beams ?? 0.6, beamMode: o.beamMode || "sweep", crowd: o.crowd ?? 0.4, phones: o.phones ?? 0.7, house: o.house ?? 0.35,
      pyroT: o.pyroT ?? -1, sparkT: o.sparkT ?? -1, confT: o.confT ?? -1, followAt: o.followAt ?? null, podScreens: raceTex ? { jay: raceTex, zero: raceTex } : null, mood: o.mood ?? 1 });
  }
  const scrNow = { jay: null };

  const S = {
    "hook"(lt, s, t) {   // the arena at full roar... the controller dies; ten seconds; the masked player across the stage
      const tC = wordT("h01", /^jay/i) - s.t0, tD = wordT("h01", /^died/i) - s.t0, L2 = s.L("h02"), tOr = wordT("h02", /^or\b/i) - s.t0, dead = lt > tD;
      const n = dead ? Math.max(1, 10 - Math.floor(Math.max(0, lt - tD - 0.4) * 0.9)) : null;
      stage(t, { wallMode: dead ? "dc" : "race", race: { dist: t * 70, jz: 0.3, rz: 0 }, n, lap: "FINAL LAP", lead: "EVEN", crowd: dead ? 0.05 : 0.9, beams: dead ? 0.25 : 0.8, beamMode: dead ? "down" : "frantic", house: dead ? 0.15 : 0.4, phones: 0.9 });
      jaySit(lt, { lean: dead ? 0.2 : 0.12, pitch: dead ? (lt > L2 - 0.05 ? 0.1 : 0.45) : 0.12, fear: dead ? 0.7 : 0, mash: dead ? 1 : 0.3 }); dadSit(lt, { pitch: 0.12 }); padOn(A.jayPad, dead ? (lt - tD < 0.25 ? (Math.sin(lt * 80) > 0 ? 1 : 0) : 0) : 1); padOn(A.dadPad, 1);
      D.mask.visible = true; maskProp.visible = false; A.sparePad.group.visible = false;
      let post = {};
      if (lt < tC - 0.1) {   // the drone push over the crowd toward the stage
        const k = ease(clamp(lt / (tC - 0.1))); aim(A.camera, V(lerp(-5, -2.5, k), lerp(13, 7.5, k), lerp(38, 18, k)), V(-1, lerp(7, 4.5, k), -4), 50); hand(A.camera, 0.03, t);
      } else if (lt < L2 - 0.05) {   // the hands, the pad, the light bar dies
        const h = handOf(J, 1).lerp(handOf(J, -1), 0.5), k = clamp((lt - tC) / 2); post = look(A.camera, h.clone().add(V(0.8 - k * 0.1, 0.42, 0.45)), h.clone().add(V(0, 0.05, 0)), 38, 0.003, 0.012); if (dead) shake(A.camera, 0.004 * clamp(1 - (lt - tD) / 0.6), t);
      } else if (lt < tOr - 0.1) {   // his face, red from the wall
        const hd = headOf(J), k = clamp((lt - L2) / (tOr - L2)); post = look(A.camera, hd.clone().add(V(0.47, 0.08, 1.0 - k * 0.1)), hd.clone().add(V(0, -0.02, 0)), 36, 0.003, 0.01); hand(A.camera, 0.004, t);
      } else {   // past Jay, across the stage: ZERO, perfectly still
        const hd = headOf(J), zd = headOf(D), k = ease(clamp((lt - tOr) / (s.dur - tOr))); const pos = hd.clone().add(V(-0.55, 0.15, 0.7)).lerp(hd.clone().add(V(-0.2, 0.2, 0.4)), k);
        aim(A.camera, pos, zd.clone().lerp(hd, 0.15 * (1 - k)), lerp(30, 24, k)); post = { dof: { focus: pos.distanceTo(zd), aperture: lerp(0.0015, 0.003, k), maxblur: 0.012 } };
      }
      const slams = [slam("10 SECONDS", s.t0 + wordT("h02", /^ten/i) - s.t0, s.t0 + tOr - 0.05, "#ff3a4a", 560, 150), slam("NEVER BEATEN", wordT("h02", /^never/i), s.t1, "#ffffff", 560, 120)];
      return { set: A, post, fx: { vignette: 0.5, flash: dead && lt - tD < 0.08 ? 0.15 : 0 }, state: { slams, draw: (g) => live(g, t, 2000000 + Math.floor(t * 731), clamp(lt / 0.2)) } };
    },
    "room"(lt, s, t) {   // three months ago: his bedroom, rank 48,000
      renderRace(t, { dist: t * 50, jz: 3, rz: -6 }, "jay"); bed.jay.root.position.set(0, 0, -0.45); bed.jay.root.rotation.set(0, Math.PI, 0); pose(bed.jay, "sit", lt, { lean: 0.15, click: lt * 3 });
      bed.update(lt, { screenTex: raceRT.texture, lampOn: 0.7, led: 1 });
      const k = ease(clamp(lt / s.dur)); aim(bed.camera, V(lerp(1.25, 0.9, k), lerp(1.75, 1.6, k), lerp(0.75, 0.25, k)), V(0.15, 1.05, -1.55), 46); hand(bed.camera, 0.003, t);
      const tR = wordT("n01", /^ranked/i), tH = wordT("n01", /^hyperlane/i);
      return { set: bed, post: { ao: { intensity: 0.8, radius: 0.3 }, grade: { grain: 0.03, warm: 0.4 }, dof: { focus: bed.camera.position.distanceTo(V(0.15, 1.05, -1.55)), aperture: 0.002, maxblur: 0.006 } }, fx: { vignette: 0.55, rewind: clamp(1 - lt / 0.75), rewindText: "3 MONTHS EARLIER" },
        state: { world: "Hyperlane", worldColor: "#ff3df0", worldT: tH, draw: (g) => rankCard(g, t, tR, "#48,000", { y: 1170, px: 150 }) } };
    },
    "ghost"(lt, s, t) {   // every night the same player: ZERO. Every single time, by exactly one second
      const L3 = s.L("n03"), tName = wordT("n02", /^name/i) - s.t0, tPic = wordT("n02", /^picture/i) - s.t0 - 0.25, tVoice = wordT("n02", /^voice/i) - s.t0 - 0.2;
      const tBeat = wordT("n03", /^beat/i) - s.t0, tSec = wordT("n03", /^exactly/i) - s.t0;
      if (lt < L3 - 0.1) {   // the black car slides up beside him
        const k = clamp(lt / 1.6); race(t, { dist: t * 60, jz: 0, rz: lerp(9, 0.2, ease(k)) }); const j = hl.jayCar.position;
        aim(hl.camera, V(0.2, 2.1, j.z + 7.0), V(0.4, 0.6, j.z - 4), 50); hand(hl.camera, 0.01, t);
        return { set: hl, post: { grade: { grain: 0.03, ca: 0.5 } }, fx: { vignette: 0.5 }, state: { draw: (g) => profile(g, t, s.t0 + tName - 0.1, s.t0 + tPic, s.t0 + tVoice) } };
      }
      if (lt < tSec - 0.05) {   // night after night: three finishes, ZERO first each time
        const u = lt - (L3 - 0.1), seg = Math.min(2, Math.floor(u / ((tSec - L3) / 3))), su = u - seg * ((tSec - L3) / 3);
        const cross = 0.35, dist = su * 55; race(t + seg * 7, { dist, jz: 0.0, rz: -1.2, finishAt: -cross * 55 - 0.6 }); flip(true);
        const views = [[V(0.4, 1.6, -10), 36], [V(6, 2.4, -3), 40], [V(-0.3, 12, -1), 34]]; const [p, f] = views[seg]; aim(hl.camera, p, V(0, 0.7, -0.8), f);
        const night = ["NIGHT 12", "NIGHT 31", "NIGHT 58"][seg];
        return { set: hl, post: { grade: { grain: 0.04, ca: 0.5 } }, fx: { vignette: 0.55, flash: su > cross && su < cross + 0.05 ? 0.15 : 0 }, state: { draw: (g) => { clock(g, night); if (su > cross) bigGap(g, t, s.t0 + L3 - 0.1 + seg * ((tSec - L3) / 3) + cross, "-1.000", "#ff4a5a", 560, 150); } } };
      }
      // exactly one second: the black car crosses; Jay's comes in a beat later (slow motion, side on)
      const u = lt - tSec, k = clamp(u / (s.dur - tSec)); race(t, { dist: 900 + u * 5, jz: lerp(3.0, 0.4, k), rz: lerp(-0.6, -3.5, k), finishAt: -900 - 1.5 }); flip(false);
      aim(hl.camera, V(0.5, 1.8, -12.5), V(0, 0.75, -1.5), 36); flip(true);
      return { set: hl, post: { grade: { grain: 0.04, ca: 0.6 } }, fx: { vignette: 0.6, gray: 0.35 }, state: { draw: (g) => bigGap(g, t, s.t0 + tSec + 0.05, "-1.000s", "#ff4a5a", 560, 190) } };
    },
    "grind"(lt, s, t) {   // so he grinded: nights blur by; 48,000 → 5,000 → 500 → #2; #1 is ZERO
      const L5 = s.L("n05"), L6 = s.L("n06");
      const r1 = wordT("n05", /^5,?000|^five/i) - s.t0, r2 = wordT("n05", /^500|hundred/i) - s.t0, r3 = wordT("n05", /^two|^2/i) - s.t0;
      if (lt < L5 - 0.1) {   // the nights: the window goes dark → dawn → dark; the clock flips; the camera drifts around him
        const ph = lt * 1.6, dawn = clamp(Math.sin(ph) * 0.7 + 0.2); renderRace(t * 1.8, { dist: t * 140, jz: lerp(4, -3, (lt * 0.7) % 1), rz: 0 }, "jay");
        bed.jay.root.position.set(0, 0, -0.45); bed.jay.root.rotation.set(0, Math.PI, 0); pose(bed.jay, "sit", lt * 3, { lean: 0.35, click: lt * 9 });
        bed.update(lt, { screenTex: raceRT.texture, lampOn: 1 - dawn, dawn, led: 1 });
        const a = 2.0 - lt * 0.22; aim(bed.camera, V(Math.sin(a) * 1.9, 1.7, -0.75 + Math.cos(a) * 1.2), V(0, 1.2, -0.9), 64);
        const clocks = ["11:48 PM", "2:14 AM", "4:51 AM", "1:37 AM", "3:22 AM", "5:09 AM"], c = clocks[Math.floor(lt * 3.2) % clocks.length];
        return { set: bed, post: { ao: { intensity: 0.8, radius: 0.3 }, grade: { grain: 0.035, warm: 0.4 } }, fx: { vignette: 0.55 }, state: { draw: (g) => { clock(g, c); } } };
      }
      if (lt < L6 - 0.1) {   // the rank falls on every word, over his car tearing through the gates
        race(t, { dist: t * 120, jz: 0, rz: 30, jx: Math.sin(t * 1.8) * 2.2 }); aim(hl.camera, V(hl.jayCar.position.x * 0.5, 2.0, 5.5), V(hl.jayCar.position.x, 0.7, -8), 56); hand(hl.camera, 0.012, t);
        const rank = lt < r1 ? "#48,000" : lt < r2 ? "#5,000" : lt < r3 ? "#500" : "#2", t0 = s.t0 + (lt < r1 ? L5 - 0.1 : lt < r2 ? r1 : lt < r3 ? r2 : r3);
        const col = rank === "#2" ? "#ffd23d" : "#ffffff";
        return { set: hl, post: { grade: { grain: 0.03, ca: 0.6 } }, fx: { vignette: 0.5, flash: [r1, r2, r3].some((x) => lt > x && lt < x + 0.05) ? 0.12 : 0 }, state: { draw: (g) => rankCard(g, t, t0, rank, { y: 640, px: rank === "#2" ? 300 : 230, col }) } };
      }
      // the leaderboard: #1 ZERO, #2 JAY; behind it, the black car alone, slow
      const u = lt - L6; race(t, { dist: 400 + u * 18, jz: 40, rz: 0 }); const r = hl.rival.position; aim(hl.camera, V(r.x - 3.2, 0.9, r.z - 4.5 + u * 0.3), V(r.x, 0.7, r.z), 34);
      const tOne = wordT("n06", /zero/i);
      return { set: hl, post: { grade: { grain: 0.04, ca: 0.5 } }, fx: { vignette: 0.6 }, state: { board: { t: s.t0 + L6, title: "HYPERLANE · WORLD", y: 300, rows: [["#1", t > tOne - 0.05 ? "ZERO" : "?????", "1:41.000", true], ["#2", "JAY", "1:42.000", false], ["#3", "NOVA_7", "1:46.218", false]] } } };
    },
    "email"(lt, s, t) {   // the invitation: his face in the monitor light
      renderRace(t, { dist: t * 30, jz: 0, rz: -1 }, "chase"); bed.jay.root.position.set(0, 0, -0.45); bed.jay.root.rotation.set(0, Math.PI, 0);
      const tW = wordT("n07", /^invited/i), tLive = wordT("n07", /^live/i), tVs = wordT("n07", /^versus/i), wow = clamp((t - tW) / 0.4);
      pose(bed.jay, "sit", lt, { lean: 0.25 + wow * 0.1, pitch: 0.02, fear: wow * 0.55 }); bed.update(lt, { screenTex: raceRT.texture, lampOn: 0.4, led: 1 });
      const hd = headOf(bed.jay), k = ease(clamp(lt / s.dur)); aim(bed.camera, hd.clone().add(V(0.5, 0.05, -lerp(1.0, 0.85, k))), hd.clone().add(V(0, -0.08, 0)), 60); hand(bed.camera, 0.003, t);
      return { set: bed, post: { ao: { intensity: 0.8, radius: 0.3 }, grade: { grain: 0.035, warm: 0.4 }, dof: { focus: bed.camera.position.distanceTo(hd), aperture: 0.003, maxblur: 0.01 } }, fx: { vignette: 0.6 },
        state: { draw: (g) => email(g, t, s.t0 + s.lead + 0.2, tLive, tVs) } };
    },
    "arena"(lt, s, t) {   // the World Finals: twenty thousand people; ZERO walks out in a mask and sits without a word
      const L9 = s.L("n09"), tMask = wordT("n09", /^mask/i) - s.t0, tWord = wordT("n09", /^single/i) - s.t0;
      D.mask.visible = true; maskProp.visible = false; A.sparePad.group.visible = false; padOn(A.jayPad, 1); padOn(A.dadPad, 1);
      if (lt < L9 - 0.1) {   // the reveal: a crane over the crowd, sparks and pyro on the first beat
        stage(t, { wallMode: "intro", crowd: 1, beams: 1, beamMode: "sweep", house: 0.55, phones: 1, sparkT: lt, pyroT: lt - 0.1 });
        jaySit(lt, { pitch: -0.05 }); D.root.position.set(30, -50, 0); A.dadPad.group.position.set(0, -50, 0);
        const k = ease(clamp(lt / (L9 - 0.1))); aim(A.camera, V(lerp(14, 4, k), lerp(26, 9, k), lerp(52, 26, k)), V(0, lerp(4, 6, k), -4), lerp(56, 48, k)); hand(A.camera, 0.02, t);
        return { set: A, fx: { vignette: 0.45, flash: lt < 0.12 ? 0.18 : 0 }, state: { slams: [slam("20,000 FANS", wordT("n08", /^people/i) - 0.3, wordT("n08", /^two/i) - 0.05, "#ffffff", 1180, 130), slam("2,000,000 ONLINE", wordT("n08", /^two/i), s.t0 + L9 - 0.1, "#ffd23d", 1180, 110)], draw: (g) => live(g, t, 2000000 + Math.floor(t * 731)) } };
      }
      // ZERO walks out from the right under the follow spot, sits; the camera ends on the mask
      const u = lt - L9, walkEnd = tMask - L9 + 0.9, kw = clamp(u / walkEnd), from = V(11, SY, -1.6), to = V(3.6, SY, -1.2);
      stage(t, { wallMode: "intro", crowd: 0.55, beams: 0.35, beamMode: "stage", house: 0.3, phones: 1, followAt: u < walkEnd + 0.4 ? D.root.position.clone().add(V(0, 1.6, 0)) : null });
      jaySit(lt, { pitch: -0.05, yaw: 0.5 * clamp((u - 0.5) / 0.6) });
      if (u < walkEnd) { D.root.position.copy(from.clone().lerp(to, kw)); D.root.rotation.set(0, -Math.PI / 2 - 0.15, 0); pose(D, "walk", u, { phase: u * 5.2 }); A.dadPad.group.position.set(0, -50, 0); }
      else { const ks = clamp((u - walkEnd) / 0.7); dadSit(lt, { yaw: lerp(0, -0.45, clamp((lt - tWord) / 0.5)), pad: ks < 0.5 ? false : undefined }); if (ks < 0.5) A.dadPad.group.position.set(0, -50, 0); }
      let post = {};
      if (lt < tMask + 0.2) { const p = D.root.position; aim(A.camera, V(p.x - 3.6, SY + 0.9, p.z + 6.5), p.clone().add(V(0, 1.4, 0)), 42); hand(A.camera, 0.006, t); post = { dof: { focus: A.camera.position.distanceTo(p), aperture: 0.0015, maxblur: 0.008 } }; }
      else { const zd = headOf(D), k = ease(clamp((lt - tMask - 0.2) / (s.dur - tMask - 0.2))); post = look(A.camera, zd.clone().add(V(lerp(-0.95, -0.82, k), lerp(0.05, 0.0, k), lerp(1.2, 0.85, k))), zd, 34, 0.003, 0.012); hand(A.camera, 0.003, t); }
      return { set: A, post, fx: { vignette: 0.5 }, state: { draw: (g) => live(g, t, 2000000 + Math.floor(t * 731)) } };
    },
    "race"(lt, s, t) {   // lap one ZERO, lap two Jay, final lap dead even
      const t2 = wordT("n10", /^lap/i) - s.t0, tL2 = (line("n10").words.filter((w) => /^lap/i.test(w.w))[1]?.t ?? (s.t0 + 2)) - s.t0, tF = wordT("n10", /^final/i) - s.t0; void t2;
      D.mask.visible = true; A.sparePad.group.visible = false; padOn(A.jayPad, 1); padOn(A.dadPad, 1);
      if (lt < tF - 0.1) {   // in the game: who leads swaps on the second "lap"
        const second = lt > tL2 - 0.05, gap = second ? lerp(1.2, -2.2, clamp((lt - tL2) / 0.7)) : lerp(-0.5, 2.8, clamp(lt / 0.8));
        race(t, { dist: t * 75, jz: gap, rz: 0, boost: 1 }); const lead = second ? hl.jayCar.position : hl.rival.position;
        const back = Math.max(hl.jayCar.position.z, hl.rival.position.z); aim(hl.camera, V(second ? -0.6 : 0.6, 2.3, back + 6.8), V(0, 0.6, back - 8), 54); hand(hl.camera, 0.01, t);
        return { set: hl, post: { grade: { grain: 0.03, ca: 0.7 } }, fx: { vignette: 0.5, flash: Math.abs(lt - tL2) < 0.04 ? 0.1 : 0 }, state: { draw: (g) => { live(g, t); g.save(); g.fillStyle = "rgba(4,4,10,.75)"; rr(g, 60, 260, W - 120, 110, 26); g.fill(); g.font = CP(56); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd23d"; g.fillText(second ? "LAP 2/3" : "LAP 1/3", W / 2, 315); g.font = CP(44); g.textAlign = "left"; g.fillStyle = "#ff9a5a"; g.fillText("JAY", 100, 315); g.textAlign = "right"; g.fillStyle = "#f2f4ff"; g.fillText("ZERO", W - 100, 315); g.restore(); } } };
      }
      // the arena: the whole place on its feet; the wall shows them side by side
      const u = lt - tF; stage(t, { wallMode: "race", race: { dist: t * 75, jz: Math.sin(t * 2) * 0.25, rz: 0, boost: 1 }, view: "chase", lap: "FINAL LAP", lead: "EVEN", crowd: 1, beams: 0.9, beamMode: "frantic", house: 0.5, phones: 1 });
      jaySit(lt, { lean: 0.22, pitch: 0.1, mash: 0.6 }); dadSit(lt, { lean: 0.15 });
      const k = ease(clamp(u / (s.dur - tF))); aim(A.camera, V(lerp(-8, 6, k), lerp(4.5, 5.5, k), lerp(20, 17, k)), V(0, 6, -5), 54); hand(A.camera, 0.01, t);
      return { set: A, fx: { vignette: 0.45 }, state: { draw: (g) => live(g, t) } };
    },
    "dead"(lt, s, t) {   // half a lap to go... the controller dies (again, but now we know). Ten. Seven. Six. Five.
      const tD = wordT("n11", /^died/i) - s.t0, L12 = s.L("n12"), dead = lt > tD;
      const t7 = wordT("n12", /^seven|^7/i) - s.t0, t6 = wordT("n12", /^six|^6/i) - s.t0, t5 = wordT("n12", /^five|^5/i) - s.t0;
      const n = !dead ? null : lt < L12 ? 10 : lt < t7 ? Math.max(8, 10 - Math.floor((lt - L12) / ((t7 - L12) / 3))) : lt < t6 ? 7 : lt < t5 ? 6 : 5;
      stage(t, { wallMode: dead ? "dc" : "race", race: { dist: t * 75, jz: 0.1, rz: 0, boost: 1 }, n, lap: "FINAL LAP", lead: "EVEN", crowd: dead ? 0 : 1, beams: dead ? 0.2 : 0.9, beamMode: dead ? "down" : "frantic", house: dead ? 0.12 : 0.5, phones: 1 });
      jaySit(lt, { lean: dead ? 0.25 : 0.2, pitch: dead ? (lt > tD + 0.7 ? 0.1 : 0.5) : 0.1, fear: dead ? 0.85 : 0.1, mash: dead ? 1.4 : 0.7 }); dadSit(lt, { lean: 0.1 }); D.mask.visible = true;
      padOn(A.jayPad, dead ? (lt - tD < 0.3 ? (Math.sin(lt * 70) > 0 ? 1 : 0) : 0) : 1); padOn(A.dadPad, 1);
      let post = {};
      if (lt < tD + 0.7) { const h = handOf(J, 1).lerp(handOf(J, -1), 0.5); post = look(A.camera, h.clone().add(V(0.78, 0.4, 0.4)), h.clone().add(V(0, 0.05, 0)), 38, 0.003, 0.012); if (dead) shake(A.camera, 0.004, t); }
      else if (lt < t7 - 0.1) { const hd = headOf(J); post = look(A.camera, hd.clone().add(V(0.47, 0.08, 1.0)), hd, 36, 0.003, 0.01); hand(A.camera, 0.006, t); }
      else { const cd = [[t7, V(-3.6, SY + 2.0, 6.0), V(-3.6, SY + 1.4, 0)], [t6, V(6, SY + 1.8, 7), V(0, SY + 3, -3)], [t5, null, null]], c = lt < t6 ? cd[0] : lt < t5 ? cd[1] : cd[2];
        if (c[1]) { aim(A.camera, c[1], c[2], 40); hand(A.camera, 0.008, t); } else { const hd = headOf(J); post = look(A.camera, hd.clone().add(V(0.45, 0.08, 0.95)), hd, 34, 0.003, 0.012); shake(A.camera, 0.003, t); } }
      const big = (g) => { if (lt > t7 - 0.05) { const v = lt < t6 ? "7" : lt < t5 ? "6" : "5", t0 = lt < t6 ? t7 : lt < t5 ? t6 : t5; bigGap(g, t, s.t0 + t0, v, "#ff3a4a", 620, 330); } };
      return { set: A, post, fx: { vignette: 0.6, red: dead ? 0.05 + 0.04 * Math.max(0, Math.sin(t * 7.5)) : 0 }, state: { draw: (g) => { live(g, t); big(g); } } };
    },
    "walk"(lt, s, t) {   // ZERO stands up, walks across the stage and hands Jay a spare controller
      const tS = wordT("n13", /^stood/i) - s.t0, tW = wordT("n13", /^walked/i) - s.t0, tH = wordT("n13", /^handed/i) - s.t0, tSp = wordT("n13", /^spare/i) - s.t0;
      stage(t, { wallMode: "dc", n: Math.max(1, 5 - Math.floor(lt * 0.25)), crowd: 0, beams: 0.15, beamMode: "down", house: 0.12, phones: 1, followAt: lt > tS ? D.root.position.clone().add(V(0, 1.5, 0)) : null });
      padOn(A.jayPad, 0); padOn(A.dadPad, 1); D.mask.visible = true; padOn(A.sparePad, 1);
      const from = A.pods.zero.group.position.clone().add(V(0, 0, -0.42)), to = V(-2.6, SY, -0.6), kw = ease(clamp((lt - tW + 0.2) / (tH - tW + 0.1)));
      jaySit(lt, { pitch: lt > tW ? 0.0 : 0.45, yaw: lt > tW ? 0.4 * clamp((lt - tW) / 0.5) + 0.3 * kw : 0, fear: 0.6 * (1 - kw), pad: lt > tSp + 0.25 ? A.sparePad : A.jayPad });
      if (lt < tS) { dadSit(lt, { yaw: -0.45 }); A.sparePad.group.position.set(0, -50, 0); }
      else {   // up, the dead pad left on the desk, the spare in his right hand
        A.dadPad.group.position.copy(A.pods.zero.group.position).add(V(-0.2, 0.9, 0.35)); A.dadPad.group.rotation.set(0, Math.PI, 0);
        const p = from.clone().lerp(to, kw); D.root.position.copy(p); D.root.rotation.set(0, lt < tW ? 0 : -Math.PI / 2 + 0.4 * kw, 0);
        if (lt < tW) pose(D, "stand", lt, {}); else if (kw < 1) pose(D, "walk", lt, { phase: lt * 5.2 }); else pose(D, "stand", lt, { yaw: 0.2 });
        const give = clamp((lt - tH) / 0.6); D.J.shoulder1.rotation.x = lerp(-0.45, -1.35, give); D.J.elbow1.rotation.x = lerp(-0.9, -0.15, give);
        if (lt < tSp + 0.25) { D.root.updateMatrixWorld(true); A.sparePad.group.position.copy(handOf(D, 1)).add(V(0, 0.02, 0)); A.sparePad.group.quaternion.copy(D.root.quaternion); }
        A.sparePad.group.visible = true;
      }
      let post = {};
      if (lt < tW + 0.4) { const zd = headOf(D); aim(A.camera, V(5.6, SY + 1.9, 4.2), zd, 38); post = { dof: { focus: A.camera.position.distanceTo(zd), aperture: 0.002, maxblur: 0.008 } }; hand(A.camera, 0.004, t); }
      else if (lt < tH - 0.1) { const p = D.root.position; aim(A.camera, V(p.x + 0.4, SY + 0.7, 5.0), p.clone().add(V(-0.6, 1.3, 0)), 46); hand(A.camera, 0.005, t); }
      else { const hp = handOf(D, 1), hd = headOf(J); post = look(A.camera, hd.clone().add(V(0.9, 0.1, 1.25)), hp.clone().lerp(hd, 0.35), 38, 0.0025, 0.01); hand(A.camera, 0.003, t); }
      return { set: A, post, fx: { vignette: 0.55 }, state: { draw: (g) => live(g, t) } };
    },
    "mask"(lt, s, t) {   // the mask comes off. It was his dad.
      const tOff = wordT("n14", /^off/i) - s.t0, L15 = s.L("n15"), tDad = wordT("n15", /^dad/i) - s.t0;
      const lift = ease(clamp((lt - tOff + 0.4) / 1.0)), revealed = lift > 0.6;
      stage(t, { wallMode: "dc", n: 5, crowd: lt > tDad ? 0.35 : 0, beams: 0.15, beamMode: "down", house: 0.15, phones: 1, mood: 1 });
      sides(lt > tDad); padOn(A.jayPad, 0); padOn(A.sparePad, 1);
      D.root.position.set(-2.6, SY, -0.6); D.root.rotation.set(0, -Math.PI / 2 + 0.4, 0); pose(D, "stand", lt, { smile: revealed ? clamp((lt - tDad + 0.3) / 0.5) * 0.7 : 0, pitch: 0.12, yaw: 0.15 });
      // hands up to the mask, then lifting it away
      for (const sd of [-1, 1]) { D.J["shoulder" + sd].rotation.set(lerp(-0.2, -2.7, clamp((lt - tOff + 1.2) / 0.6)), 0, 0.35 * sd); D.J["elbow" + sd].rotation.x = lerp(-0.2, -1.5, clamp((lt - tOff + 1.2) / 0.6)) + lift * 0.9; }
      D.mask.visible = true; D.mask.position.set(0, lift * 0.55, -lift * 0.25); D.mask.rotation.x = -lift * 0.7; if (lift >= 1) D.mask.visible = lt < tOff + 1.4;
      jaySit(lt, { pitch: -0.05, yaw: 0.85, fear: revealed ? 0.9 : 0.4, pad: A.sparePad });
      let post = {};
      if (lt < L15 - 0.1) { const zd = headOf(D); post = look(A.camera, zd.clone().add(V(-0.35, -0.1, 1.15)), zd.clone().add(V(0, 0.08, 0)), 38, 0.003, 0.012); hand(A.camera, 0.002, t); }
      else if (lt < tDad + 1.2) { const zd = headOf(D), k = ease(clamp((lt - L15) / 2)); post = look(A.camera, zd.clone().add(V(lerp(-0.6, -0.45, k), -0.05, lerp(1.0, 0.8, k))), zd, 28, 0.0035, 0.014); }
      else { const hd = headOf(J); post = look(A.camera, hd.clone().add(V(0.55, 0.05, 0.85)), hd, 30, 0.0035, 0.014); }
      // a warm light comes up on his face when the mask is off
      A.keys.zero.k.position.set(-1, 9, 8); A.keys.zero.k.target.position.copy(D.root.position).add(V(0, 1.8, 0)); A.keys.zero.k.color.setRGB(1, 0.86 + 0.1 * (1 - lift), 0.72 + 0.2 * (1 - lift));
      return { set: A, post, fx: { vignette: 0.55, flash: Math.abs(lt - tDad) < 0.05 ? 0.12 : 0 }, state: { slams: [slam("DAD?!", s.t0 + tDad + 0.05, s.t1, "#ffd23d", 560, 190)] } };
    },
    "story"(lt, s, t) {   // a year overseas; every night he logged in from the other side of the world; "now race me for real"
      const L17 = s.L("n17"), L18 = s.L("n18"), tLand = wordT("n16", /^landed/i) - s.t0, tOther = wordT("n17", /^other/i) - s.t0, tSon = wordT("n17", /^race/i) - s.t0;
      if (lt < L18 - 0.1) {
        // the barracks at night: Dad at the laptop, the photo of Jay taped above it
        renderRace(t, { dist: t * 55, jz: -1.0, rz: 0.4 }, "zero"); bar.update(t, { screen: raceRT.texture });
        bar.dad.root.position.set(0.4, 0, -0.9); bar.dad.root.rotation.set(0, Math.PI, 0); pose(bar.dad, "text", lt, { sit: true, pitch: 0.1, smile: lt > tSon ? 0.5 : 0.15 }); bar.dad.J.spine.rotation.x = 0.15; holdPad(bar.dad, bar.pad, { tilt: 0.55 });
        let post;
        if (lt < tLand - 0.1) { const k = ease(clamp(lt / (tLand - 0.1))); aim(bar.camera, V(lerp(-1.4, -1.15, k), lerp(1.8, 1.7, k), lerp(-1.75, -1.85, k)), V(0.45, 1.5, -1.0), 52); post = { dof: { focus: bar.camera.position.distanceTo(V(0.4, 1.6, -1.0)), aperture: 0.0015, maxblur: 0.006 } }; }
        else if (lt < L17 - 0.1) { aim(bar.camera, V(-2.3, 2.2, 2.3), V(0.0, 1.0, -1.1), 46); post = {}; }
        else if (lt < tSon - 0.1) { const hd = headOf(bar.dad), k = ease(clamp((lt - L17) / (tSon - L17))); aim(bar.camera, V(lerp(-1.0, -0.8, k), hd.y + 0.15, -1.95), hd.clone().add(V(0.05, -0.12, 0)), 56); post = { dof: { focus: bar.camera.position.distanceTo(hd), aperture: 0.002, maxblur: 0.008 } }; }
        else { const k = ease(clamp((lt - tSon) / (L18 - tSon))), ph = V(0.98, 1.3, -1.985); aim(bar.camera, V(lerp(1.35, 1.02, k), lerp(1.4, 1.31, k), lerp(-0.85, -1.62, k)), ph, 40); post = { dof: { focus: bar.camera.position.distanceTo(ph), aperture: 0.003, maxblur: 0.01 } }; }
        hand(bar.camera, 0.003, t);
        return { set: bar, post: { ...bar.post, ...post }, fx: { vignette: 0.6 }, state: { slams: [slam("1 YEAR AWAY", s.t0 + s.lead + 0.3, s.t0 + tLand - 0.15, "#ffffff", 560, 110)], draw: (g) => { if (lt > tLand - 0.1 && lt < L17 - 0.1) boarding(g, t, s.t0 + tLand - 0.1); if (lt > tOther - 0.4 && lt < tSon - 0.1) miles(g, t, s.t0 + tOther - 0.4); } } };
      }
      // back in the arena: he sits down at his pod; "now race me for real"
      const u = lt - L18, tNow = wordT("n18", /^now/i) - s.t0;
      stage(t, { wallMode: "intro", crowd: 0.2, beams: 0.3, beamMode: "stage", house: 0.25, phones: 1, mood: 1 }); sides(true);
      D.mask.visible = false; maskProp.visible = true; maskProp.position.copy(A.pods.zero.group.position).add(V(0.55, 0.98, 0.45)); maskProp.rotation.set(0.2, Math.PI + 0.4, 0);
      padOn(A.sparePad, 1); padOn(A.dadPad, 1);
      jaySit(lt, { pitch: 0.05, yaw: lt > tNow ? 0.0 : 0.6, smile: lt > tNow + 0.8 ? 0.4 : 0, pad: A.sparePad }); if (lt > tNow + 0.6) { for (const sd of [-1, 1]) J.J["brow" + sd].rotation.z += 0.25 * sd; }
      dadSit(lt, { yaw: lt < tNow + 0.9 ? -0.55 : 0, smile: 0.55 });
      let post = {};
      if (lt < tNow + 0.9) { const zd = headOf(D); post = look(A.camera, zd.clone().add(V(-0.8, 0.05, 1.2)), zd, 32, 0.003, 0.012); hand(A.camera, 0.002, t); }
      else { const hd = headOf(J), k = ease(clamp((lt - tNow - 0.9) / (s.dur - tNow - 0.9))); post = look(A.camera, hd.clone().add(V(lerp(0.95, 0.8, k), 0.02, lerp(0.9, 0.62, k))), hd, 32, 0.003, 0.012); }
      return { set: A, post, fx: { vignette: 0.55 }, state: { slams: [slam("\"NOW RACE ME FOR REAL.\"", s.t0 + tNow, s.t1, "#ffffff", 560, 80)] } };
    },
    "win"(lt, s, t) {   // the final lap; Jay by exactly one second; the arena erupts; "did his dad let him win?"
      const tWon = wordT("n19", /^won/i) - s.t0, tSec = wordT("n19", /^second/i) - s.t0, Le = s.L("e01");
      D.mask.visible = false; maskProp.visible = true; padOn(A.sparePad, 1); padOn(A.dadPad, 1);
      if (lt < tWon - 0.05) {   // side by side, then Jay's nose in front; the finish line rushing in
        const k = clamp(lt / (tWon - 0.05)), dist = lt * 70, cross = tWon - 0.05;
        race(t, { dist, jz: lerp(0.3, -0.8, ease(k)), rz: lerp(0, 0.3, k), boost: 1, finishAt: -cross * 70 + 2 });
        const j = hl.jayCar.position; aim(hl.camera, V(j.x - 0.6, 1.05, j.z - 7.5), V(0.2, 0.7, j.z + 0.5), 46); hand(hl.camera, 0.008, t); flip(true);
        return { set: hl, post: { grade: { grain: 0.03, ca: 0.8 } }, fx: { vignette: 0.5 }, state: { draw: (g) => live(g, t) } };
      }
      if (lt < tSec + 1.0) {   // the line: Jay across, ZERO one second behind (slow motion, side on)
        const u = lt - (tWon - 0.05); race(t, { dist: 900 + u * 6, jz: lerp(-0.8, -4.0, clamp(u / 2)), rz: lerp(4.5, 1.6, clamp(u / 2)), finishAt: -900 - 1.2, boost: 1 }); flip(false);
        aim(hl.camera, V(0.5, 1.8, -12.5), V(0, 0.75, -1.5), 36); flip(true);
        return { set: hl, post: { grade: { grain: 0.035, ca: 0.6 } }, fx: { vignette: 0.55, flash: u < 0.06 ? 0.2 : 0 }, state: { draw: (g) => bigGap(g, t, s.t0 + tSec, "+1.000s", "#5ee08a", 560, 190) } };
      }
      // the arena erupts: confetti, pyro, sparks; Jay on his feet; his dad's hand on his shoulder; the knowing smile
      const u = lt - tSec - 1.0; stage(t, { wallMode: "win", crowd: 1, beams: 1, beamMode: "frantic", house: 0.6, phones: 1, confT: u + 2.5, pyroT: u < 3 ? u : -1, sparkT: u < 6 ? u : -1, mood: 1.2 });
      A.sparePad.group.position.set(-3.75, SY + 0.9, 0.35); A.dadPad.group.position.set(3.4, SY + 0.9, 0.35);
      J.root.position.set(-2.4, SY, 0.3); J.root.rotation.set(0, 0.35, 0); pose(J, "stand", lt, { smile: 1, pitch: -0.25 }); for (const sd of [-1, 1]) { J.J["shoulder" + sd].rotation.set(-2.75 + Math.sin(t * 6 + sd) * 0.1, 0, 0.3 * sd); J.J["elbow" + sd].rotation.x = -0.25; }
      J.root.position.y += Math.max(0, Math.sin(lt * 7)) * 0.08;
      D.root.position.set(-1.35, SY, -0.2); D.root.rotation.set(0, -0.55, 0); const ask = lt > Le - 0.1; pose(D, "stand", lt, { smile: ask ? 0.4 : 0.75, pitch: 0.05, yaw: ask ? 0.5 : -0.35 }); D.J.shoulder1.rotation.set(-1.2, 0, -0.55); D.J.elbow1.rotation.x = -0.4;
      let post = {};
      if (!ask) { const k = ease(clamp(u / (Le - tSec - 1.0))); aim(A.camera, V(lerp(-4.2, -3.0, k), lerp(SY + 1.2, SY + 2.2, k), lerp(9, 6.5, k)), V(-1.9, SY + 1.9, -0.5), 44); hand(A.camera, 0.008, t); }
      else {   // "did his dad let him win?": his dad's face, a small smile, a wink
        const zd = headOf(D), k = ease(clamp((lt - Le) / (s.dur - Le))); post = look(A.camera, zd.clone().add(V(lerp(0.15, 0.08, k), 0.04, lerp(1.15, 0.95, k))), zd, 46, 0.003, 0.012);
        const tW = wordT("e01", /^win/i) - s.t0; if (lt > tW && lt < tW + 0.45) { D.J.eye1.scale.y = 0.12; }
      }
      return { set: A, post, fx: { vignette: 0.45 }, state: { draw: (g) => live(g, t, 2000000 + Math.floor(t * 731)) } };
    },
    "cta"(lt, s, t) {
      const L = s.L("n91"), popK = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
      const k = ease(clamp(lt / s.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    },
  };
  // the gate signs read right when we look back down the road
  function flip(on) { hl.gates.forEach((g) => g.children.forEach((c) => { if (c.isMesh && c.geometry.type === "PlaneGeometry" && c.material.map) c.scale.x = on ? -1 : 1; })); }
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["RACING", "#ff3df0"], ["DRIVING", "#ff8a3a"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/racing/i, /driving/i, /puzzles/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  void scrNow; void makePad; void easeOut;
  const route = (sh, lt, t) => { hideMon = false; flip(false); D.mask.position.set(0, 0, 0); D.mask.rotation.set(0, 0, 0); maskProp.visible = false; const r = S[sh.id](lt, sh, t); D.syncMask(); for (const pd of Object.values(A.pods)) { pd.mon.visible = pd.stand.visible = pd.scr.visible = !hideMon; } return r; };
  route.sets = { A, hl, bed, bar, cta };
  return route;
}
