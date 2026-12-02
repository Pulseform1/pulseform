// TRAIL CAM: a trail camera took 400 photos in one night. The first is a deer; the last is inside his house. Dale
// straps it to a tree a mile from his cabin and forgets it for a week; then he checks the card. Photo 40: something
// between the trees, too tall for a deer. 90: closer. 150: looking right at the camera. 200: nothing. 201: taken
// from somewhere else: the empty strap on the tree. It took the camera, and kept taking pictures: the trail, the road,
// his cabin from the trees, his window. 400: Dale asleep, from the foot of his bed. In the morning the camera is back
// on its tree, strapped in exactly how he left it. That night the laptop beeps: a new photo, 401: Dale at the laptop,
// right now, taken from inside the room. He turns around. 402.
import * as THREE from "three";
import { createForest, makeCreature, CABIN } from "../../sets/forest.js";
import { loadCast, makeActor, clipsFor } from "../../sets/alley.js";
import { createCta } from "../../sets/cta.js";
import { V, clamp, lerp, ease, easeOut, aim, hand, shake, aimBone, turnBone } from "../../sets/kit.js";

const W = 1080, H = 1920;
const LV = (a, b, k) => a.clone().lerp(b, k);
const UP = V(0, 1, 0);

export async function makeShots(renderer, tl) {
  const F = await createForest(renderer), cast = await loadCast(), cta = createCta();
  const dale = makeActor(cast.rpm, clipsFor(cast, cast.rpm, { align: true })), it = makeCreature(cast, makeActor);   // Dale: a bearded man in a hat
  F.scene.add(dale.root, it.root);
  // Dale's clothes: the avatar's salmon coat and plum trousers become a waxed brown work coat and faded jeans
  // (the texture goes to grey, keeping its weave and folds, then is tinted)
  const retint = (mat, rgb) => { const img = mat.map.image, cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height; const g = cv.getContext("2d"); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, cv.width, cv.height), px = d.data; for (let i = 0; i < px.length; i += 4) { const l = (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) / 255; px[i] = rgb[0] * l * 1.6; px[i + 1] = rgb[1] * l * 1.6; px[i + 2] = rgb[2] * l * 1.6; } g.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = mat.map.flipY; t.channel = mat.map.channel; const m = mat.clone(); m.map = t; m.color.setRGB(1, 1, 1); return m; };
  dale.root.traverse((o) => { if (!o.isMesh || !o.material.map) return; if (/Outfit_Top/.test(o.name)) o.material = retint(o.material, [92, 74, 52]); else if (/Outfit_Bottom/.test(o.name)) o.material = retint(o.material, [70, 82, 100]); });
  const cam = F.camera, sc = F.scene, D = dale.bones, C = it.bones;
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const word = (id, re, s) => wordT(id, re) - s.t0;
  const gY = F.groundY;
  const at = (x, z, y = 0) => V(x, gY(x, z) + y, z);

  // ---------------------------------------------------------------- the trail camera's point of view
  F.scene.updateMatrixWorld(true);
  const LENS = F.lensW(), camDir = F.tcam.localToWorld(V(0, -0.015, 1)).sub(F.tcam.localToWorld(V(0, -0.015, 0))).normalize();
  const along = (d, side = 0, y = 0) => { const p = LENS.clone().addScaledVector(camDir, d), s = new THREE.Vector3().crossVectors(camDir, UP).normalize(); p.addScaledVector(s, side); p.y = gY(p.x, p.z) + y; return p; };
  function trailcamView(zoom = 1, tilt = -0.06) { F.tcam.visible = false; F.strap.visible = true; aim(cam, LENS, LENS.clone().addScaledVector(camDir, 10).add(V(0, tilt * 10, 0)), 64 / zoom); }

  // ---------------------------------------------------------------- the creature's poses
  function itReset() { Object.entries(it.restScale).forEach(([k, s]) => C[k].scale.copy(s)); it.eyes.forEach((e) => (e.material.opacity = 0)); }
  function itStand(pos, yaw, t, { lean = 0, head = 0, eyes = 1 } = {}) {
    it.root.visible = true; it.root.position.copy(pos); it.root.rotation.set(0, yaw, 0); it.set({ idle: 1, speed: 0.25 }, t); it.root.updateMatrixWorld(true);
    const fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), side = new THREE.Vector3().crossVectors(UP, fwd);
    turnBone(C.Spine, side, 0.12); if (lean) turnBone(C.Spine1, fwd, lean);
    turnBone(C.Neck, side, 0.25); turnBone(C.Head, UP, head);
    // long arms hanging, a little away from the body
    turnBone(C.LeftArm, fwd, -0.15); turnBone(C.RightArm, fwd, 0.15);
    it.eyes.forEach((e) => (e.material.opacity = eyes)); it.root.updateMatrixWorld(true);
  }
  function itCrouch(pos, yaw, t, { reach = 0, head = 0, roll = 0, eyes = 1 } = {}) {   // low on its haunches, knees up by its shoulders, face pushed forward
    it.root.visible = true; it.root.position.copy(pos); it.root.rotation.set(0, yaw, 0); it.set({ idle: 1, speed: 0.2 }, t);
    const fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), side = new THREE.Vector3().crossVectors(UP, fwd);
    it.root.position.y -= 0.72; it.root.updateMatrixWorld(true);
    turnBone(C.LeftUpLeg, side, -1.9); turnBone(C.RightUpLeg, side, -1.9); turnBone(C.LeftLeg, side, 2.4); turnBone(C.RightLeg, side, 2.4);
    turnBone(C.LeftFoot, side, -0.5); turnBone(C.RightFoot, side, -0.5);
    turnBone(C.Spine, side, 0.65); turnBone(C.Spine1, side, 0.35); turnBone(C.Neck, side, -0.55); turnBone(C.Head, side, -0.35); turnBone(C.Head, UP, head); if (roll) turnBone(C.Head, fwd, roll);
    // fingers down on the ground in front of it
    const hl = pos.clone().addScaledVector(fwd, 0.45 + reach).addScaledVector(side, 0.32), hr = pos.clone().addScaledVector(fwd, 0.5 + reach * 1.4).addScaledVector(side, -0.3);
    hl.y = gY(hl.x, hl.z) + 0.03; hr.y = gY(hr.x, hr.z) + 0.03 + reach * 0.3;
    aimBone(C.LeftArm, C.LeftForeArm, LV(C.LeftArm.getWorldPosition(V(0, 0, 0)), hl, 0.5).addScaledVector(side, 0.15).add(V(0, 0.1, 0))); aimBone(C.LeftForeArm, C.LeftHand, hl);
    aimBone(C.RightArm, C.RightForeArm, LV(C.RightArm.getWorldPosition(V(0, 0, 0)), hr, 0.5).addScaledVector(side, -0.15).add(V(0, 0.1, 0))); aimBone(C.RightForeArm, C.RightHand, hr);
    it.eyes.forEach((e) => (e.material.opacity = eyes)); it.root.updateMatrixWorld(true);
  }
  const itHead = () => C.Head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.12, 0));

  // ---------------------------------------------------------------- Dale's poses
  function daleWalk(t, pos, yaw, speed = 1) { dale.root.visible = true; dale.root.position.copy(pos); dale.root.rotation.set(0, yaw, 0); dale.set({ walk: 1, speed }, t); dale.root.updateMatrixWorld(true); }
  function daleStand(t, pos, yaw) { dale.root.visible = true; dale.root.position.copy(pos); dale.root.rotation.set(0, yaw, 0); dale.set({ idle: 1 }, t); dale.root.updateMatrixWorld(true); }
  function daleStrap(t, k) {   // hands up on the camera, pulling the strap tight
    const p = at(F.CT.x, F.CT.z).addScaledVector(camDir, 0.62); daleStand(t, p, Math.atan2(-camDir.x, -camDir.z));
    const cw = F.tcam.getWorldPosition(V(0, 0, 0)), side = new THREE.Vector3().crossVectors(camDir, UP).normalize();
    const lh = cw.clone().addScaledVector(side, 0.09 + Math.sin(t * 5) * 0.01 * k).add(V(0, 0.02, 0.0)), rh = cw.clone().addScaledVector(side, -0.11 - Math.abs(Math.sin(t * 3)) * 0.05 * k).add(V(0, -0.03, 0));
    aimBone(D.LeftArm, D.LeftForeArm, LV(D.LeftArm.getWorldPosition(V(0, 0, 0)), lh, 0.5).add(V(0, -0.15, 0)).addScaledVector(camDir, 0.1)); aimBone(D.LeftForeArm, D.LeftHand, lh);
    aimBone(D.RightArm, D.RightForeArm, LV(D.RightArm.getWorldPosition(V(0, 0, 0)), rh, 0.5).add(V(0, -0.15, 0)).addScaledVector(camDir, 0.1)); aimBone(D.RightForeArm, D.RightHand, rh);
    turnBone(D.Head, side, 0.25); dale.root.updateMatrixWorld(true);
  }
  // the room's frame (cab is placed in the world; its local +x is east). The desk is under the west window.
  F.cab.updateMatrixWorld(true);
  const R = (x, y, z) => F.room.localToWorld(V(x, y, z));
  const SEAT = R(-F.CW / 2 + 1.12, 0.02, F.WIN.z), keyW = () => F.laptop.localToWorld(V(0.0, 0.035, 0.1));
  function daleSit(t, { look = 0, turn = 0, typing = 0 } = {}) {   // on the chair, facing the laptop (west)
    const yaw = -Math.PI / 2; dale.root.visible = true; dale.root.position.copy(SEAT); dale.root.rotation.set(0, yaw, 0); dale.set({ idle: 1, speed: 0.6 }, t);
    const fwd = V(-1, 0, 0), side = new THREE.Vector3().crossVectors(UP, fwd);
    dale.root.position.y -= 0.5; dale.root.updateMatrixWorld(true);
    turnBone(D.LeftUpLeg, side, -1.45); turnBone(D.RightUpLeg, side, -1.45); turnBone(D.LeftLeg, side, 1.45); turnBone(D.RightLeg, side, 1.45);
    turnBone(D.Spine, side, 0.18); turnBone(D.Spine1, UP, turn * 0.35); turnBone(D.Spine2, UP, turn * 0.3); turnBone(D.Neck, UP, turn * 0.5);
    const kw = F.laptop.getWorldPosition(V(0, 0, 0)).add(V(0.12, 0.05, 0)), side2 = V(0, 0, 1);
    const lh = kw.clone().addScaledVector(side2, -0.1).add(V(0, Math.abs(Math.sin(t * 7)) * 0.01 * typing, 0)), rh = kw.clone().addScaledVector(side2, 0.12).add(V(0.04, Math.abs(Math.sin(t * 6 + 1)) * 0.012 * typing, 0));
    if (turn < 0.5) { aimBone(D.LeftArm, D.LeftForeArm, LV(D.LeftArm.getWorldPosition(V(0, 0, 0)), lh, 0.5).add(V(0.12, -0.18, 0))); aimBone(D.LeftForeArm, D.LeftHand, lh);
      aimBone(D.RightArm, D.RightForeArm, LV(D.RightArm.getWorldPosition(V(0, 0, 0)), rh, 0.5).add(V(0.12, -0.18, 0))); aimBone(D.RightForeArm, D.RightHand, rh); }
    turnBone(D.Head, side, 0.12 + look); dale.root.updateMatrixWorld(true);
  }
  function daleAsleep(t) {   // on his back in bed, head on the pillow (east), blanket to the chest
    const p = R(0.22, 0.77, -F.CD / 2 + 1.25); dale.root.visible = true; dale.set({ idle: 1, speed: 0.15 }, 0.5); dale.root.position.copy(p);
    dale.root.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -Math.PI / 2).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2))).premultiply(F.room.getWorldQuaternion(new THREE.Quaternion()));
    F.blanket.position.y = 0.86; dale.root.updateMatrixWorld(true);
    // breathe
    const s = 1 + Math.sin(t * 1.4) * 0.012; D.Spine1.scale.set(s, 1, s); dale.root.updateMatrixWorld(true);
  }
  const daleHead = () => D.Head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.08, 0));

  // ---------------------------------------------------------------- the laptop screen (a photo viewer)
  const LG = F.lapC.getContext("2d");
  function laptopUI(mode, t, p = {}) {
    LG.fillStyle = "#16181c"; LG.fillRect(0, 0, 800, 500); LG.fillStyle = "#23262c"; LG.fillRect(0, 0, 800, 40);
    LG.font = "600 20px Inter, sans-serif"; LG.fillStyle = "#c8ccd4"; LG.textBaseline = "middle"; LG.fillText(mode === "grid" ? "SD CARD  ›  DCIM  ›  100TRAIL" : "Photos", 20, 20);
    LG.textAlign = "right"; LG.fillStyle = "#8a909a"; LG.fillText(mode === "grid" ? "400 items" : "401 items", 780, 20); LG.textAlign = "left";
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const x = 20 + c * 128, y = 56 + r * 108, n = 1 + r * 6 + c + (p.scroll || 0);
      const v = 30 + ((n * 37) % 40); LG.fillStyle = `rgb(${v},${v + 2},${v})`; LG.fillRect(x, y, 118, 80);
      LG.fillStyle = `rgba(255,255,255,${0.05 + ((n * 13) % 7) / 60})`; LG.beginPath(); LG.ellipse(x + 59, y + 50, 40, 26, 0, 0, 7); LG.fill();
      LG.font = "500 12px Inter, sans-serif"; LG.fillStyle = "#8a909a"; LG.fillText(`IMG_${String(n).padStart(4, "0")}.JPG`, x, y + 92); }
    if (mode === "new") {
      const k = clamp((t - (p.t0 || 0)) / 0.25); LG.globalAlpha = k; LG.fillStyle = "#2b2f38"; LG.fillRect(230, 170, 340, 150); LG.strokeStyle = "#4a90ff"; LG.lineWidth = 3; LG.strokeRect(230, 170, 340, 150);
      LG.fillStyle = "#ffffff"; LG.font = "700 24px Inter, sans-serif"; LG.textAlign = "center"; LG.fillText("New photo", 400, 210); LG.font = "600 22px Inter, sans-serif"; LG.fillStyle = "#ff5a4a"; LG.fillText("IMG_0401.JPG", 400, 250);
      LG.fillStyle = "#8a909a"; LG.font = "500 17px Inter, sans-serif"; LG.fillText("taken just now", 400, 288); LG.textAlign = "left"; LG.globalAlpha = 1;
    }
    F.lapT.needsUpdate = true;
  }

  // ---------------------------------------------------------------- overlays
  const CP = (px, w = 700) => `${w} ${px}px 'Chakra Petch', sans-serif`;
  const pad2 = (n) => String(n).padStart(2, "0");
  function camHud(g, { n, date, time, temp = "38°F 3°C" }) {   // the trail camera's info strip, burned into the photo
    g.save(); g.fillStyle = "rgba(0,0,0,.86)"; g.fillRect(0, H - 150, W, 150);
    g.font = CP(36); g.fillStyle = "#f2f2ee"; g.textBaseline = "middle";
    g.fillText("TRAIL-CAM 03", 40, H - 108); g.textAlign = "right"; g.fillText(`IMG ${String(n).padStart(4, "0")}`, W - 40, H - 108);
    g.textAlign = "left"; g.font = CP(32, 600); g.fillText(`${date}  ${time}`, 40, H - 58); g.textAlign = "right"; g.fillText(temp, W - 40, H - 58);
    // the moon phase
    g.fillStyle = "#f2f2ee"; g.beginPath(); g.arc(W / 2 + 40, H - 108, 15, 0, 7); g.fill(); g.fillStyle = "#000"; g.beginPath(); g.arc(W / 2 + 48, H - 112, 14, 0, 7); g.fill();
    g.restore();
  }
  const slam = (text, t, until, color = "#ffffff", y = 560, px = 120) => ({ text, t, until, color, y, px });
  const IR = (o = {}) => ({ ao: null, grade: { grain: 0.0, ir: 1 }, ...o });

  // the photos: what each one shows
  const PH = {
    1: { date: "11/24/2026", time: "09:12:05 PM", set(t) { trailcamView(); it.root.visible = false; deer.visible = true; } },
    40: { date: "11/24/2026", time: "11:48:31 PM", set(t) { trailcamView(); const p = along(15.5, 1.4); itStand(p, Math.atan2(LENS.x - p.x, LENS.z - p.z), 0.5, { eyes: 0.9 }); } },
    90: { date: "11/25/2026", time: "01:02:17 AM", set(t) { trailcamView(); const p = along(8.2, 0.75); itStand(p, Math.atan2(LENS.x - p.x, LENS.z - p.z), 0.8, { lean: 0.35, head: -0.3, eyes: 1 }); } },
    150: { flash: 0.05, date: "11/25/2026", time: "02:14:37 AM", set(t) { trailcamView(); const side = new THREE.Vector3().crossVectors(camDir, UP).normalize(), tr = along(2.0, 0.55); peekTrunk.visible = true; peekTrunk.position.set(tr.x, gY(tr.x, tr.z) - 0.05, tr.z);
      const p = tr.clone().addScaledVector(camDir, 0.4).addScaledVector(side, 0.3); p.y = gY(p.x, p.z); itStand(p, Math.atan2(LENS.x - p.x, LENS.z - p.z) - 0.5, 1.2, { lean: -0.5, head: 0.35, eyes: 1 });
      turnBone(C.Head, camDir.clone().negate(), -0.35); const hd = C.RightHand; aimBone(C.RightArm, C.RightForeArm, tr.clone().add(V(0, 1.9, 0)).addScaledVector(side, 0.15)); aimBone(C.RightForeArm, hd, tr.clone().add(V(0, 1.5, 0)).addScaledVector(side, -0.05).addScaledVector(camDir, -0.2));
      it.root.updateMatrixWorld(true); aim(cam, LENS, itHead().addScaledVector(side, 0.22).add(V(0, -0.22, 0)), 50); } },
    200: { date: "11/25/2026", time: "02:59:59 AM", set(t) { trailcamView(); it.root.visible = false; } },
    201: { date: "11/25/2026", time: "03:00:04 AM", set(t) {   // on the ground at the foot of the tree, tilted, looking up at the empty strap
      F.tcam.visible = false; F.strap.visible = true; it.root.visible = false; const base = at(F.CT.x, F.CT.z).addScaledVector(camDir, 1.6).add(V(0, 0.35, 0));
      aim(cam, base, V(F.CT.x, gY(F.CT.x, F.CT.z) + 1.25, F.CT.z), 60); cam.rotateZ(0.32); } },
    222: { date: "11/25/2026", time: "03:06:40 AM", set(t) {   // its finger across the lens
      F.tcam.visible = false; it.root.visible = false; const p = at(F.CT.x - 2, F.CT.z - 4, 2.1); aim(cam, p, p.clone().add(V(-0.4, -0.3, -1)), 64); cam.rotateZ(-0.2); finger.visible = true; finger.position.copy(cam.position); finger.quaternion.copy(cam.quaternion); finger.translateZ(-0.075); finger.translateX(-0.012); finger.translateY(0.01); finger.rotateZ(0.9); } },
    260: { date: "11/25/2026", time: "03:18:22 AM", set(t) { F.tcam.visible = false; it.root.visible = false; const z = -18, p = at(F.trailX(z) + 0.3, z, 2.2); aim(cam, p, at(F.trailX(z - 10), z - 10, 0.6), 62); cam.rotateZ(0.12); } },
    310: { date: "11/25/2026", time: "03:31:09 AM", set(t) { F.tcam.visible = false; it.root.visible = false; const p = at(CABIN.x + 14, CABIN.z + 8, 2.2); aim(cam, p, at(CABIN.x - 4, CABIN.z + 9.5, 0.2), 62); cam.rotateZ(-0.08); } },
    360: { date: "11/25/2026", time: "03:41:51 AM", set(t) { F.tcam.visible = false; it.root.visible = false; const p = at(CABIN.x - 13, CABIN.z + 5, 2.0); aim(cam, p, CABIN.clone().add(V(-2.5, 1.3, 0.4)), 50); cam.rotateZ(0.06); } },
    388: { flash: 0.3, date: "11/25/2026", time: "03:44:13 AM", set(t) { F.tcam.visible = false; it.root.visible = false; const w = F.win.localToWorld(V(0, F.WIN.h / 2, 0)); const p = w.clone().add(V(-1.7, 0.15, -0.35)); aim(cam, p, w.clone().add(V(0, -0.05, 0.05)), 50); } },
    400: { flash: 0.45, date: "11/25/2026", time: "03:47:12 AM", set(t) { F.tcam.visible = false; it.root.visible = false; daleAsleep(t); const foot = R(-0.15, 2.15, -F.CD / 2 + 1.25); aim(cam, foot, daleHead().add(V(0, -0.15, 0)), 64); cam.rotateZ(-0.05); } },
    401: { date: "12/02/2026", time: "09:33:08 PM", set(t) { F.tcam.visible = false; it.root.visible = false; daleSit(t, { typing: 0 }); const p = R(F.CW / 2 - 0.5, 2.25, F.CD / 2 - 0.5); aim(cam, p, R(-F.CW / 2 + 0.6, 0.95, F.WIN.z), 62); } },
  };
  // a deer: just its eyes, shining back between the trees
  const deer = new THREE.Group(); { const tx = new THREE.TextureLoader(); void tx; for (const s of [-1, 1]) { const e = new THREE.Sprite(new THREE.SpriteMaterial({ map: it.eyes[0].material.map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.95 })); e.scale.setScalar(0.2); e.position.set(s * 0.12, 0, 0); e.userData.noAO = true; deer.add(e); } }
  deer.position.copy(along(11, 0.35, 1.1)); sc.add(deer);
  // its finger over the lens (blurred by being far too close)
  const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.16, 6, 12), it.face.material.clone()); finger.material.map = null; finger.material.color.set(0xd8d0c8); sc.add(finger);
  // a trunk right beside the camera for photo 150 (it hides behind it)
  const peekTrunk = F.trunkMeshes[5].clone(); peekTrunk.visible = false; sc.add(peekTrunk);
  function treeNear(p) { let best = null, bd = 1e9; for (const t of F.trees) { const d = Math.hypot(t.x - p.x, t.z - p.z); if (d < bd) { bd = d; best = t; } } return V(best.x, gY(best.x, best.z), best.z); }

  function photo(n, lt, t, { zoom = 0.035, flash = 1 } = {}) {
    deer.visible = false; finger.visible = false; it.root.visible = false;
    F.update(t, { mode: "ir", flash: flash * (PH[n].flash ?? 1) });
    PH[n].set(lt); F.flashAt(); const k = clamp(lt / 3);
    cam.fov /= 1 + zoom * ease(k); cam.updateProjectionMatrix();
    return { set: F, post: IR(), exposure: 1.0, fx: { vignette: 0.2, flash: lt < 0.06 ? 0.55 : 0 }, state: { draw: (g) => camHud(g, { n, date: PH[n].date, time: PH[n].time }) } };
  }

  // ---------------------------------------------------------------- the shots
  const base = (t, o = {}) => { F.update(t, o); deer.visible = false; finger.visible = false; F.tcam.visible = true; F.strap.visible = true; };
  const POST = (o = {}) => ({ ...F.post, ...o });
  const l19 = line("n19"), turnT0 = l19.t + 0.4, scareT = l19.t + l19.edur + 1.35;
  function turnAround(t) {   // live: his face in the screen light; he turns, slowly, to look behind him
    base(t, { mode: "night" }); it.root.visible = false; laptopUI("new", t, { scroll: 376 });
    daleSit(t, { turn: ease(clamp((t - turnT0) / 1.8)) });
    const hp = daleHead(); aim(cam, R(-F.CW / 2 + 1.0, 1.34, F.WIN.z + 0.95), hp.clone().add(V(0, -0.05, 0)), 34); hand(cam, 0.0015, t);
    return { set: F, post: POST({ dof: { focus: cam.position.distanceTo(hp), aperture: 0.008, maxblur: 0.012 } }), exposure: 1.2, fx: { vignette: 0.6 } };
  }
  function scare(u, t) {   // 402: its face, right against the lens
    F.update(t, { mode: "ir" }); F.tcam.visible = false; dale.root.visible = false;
    const p = R(-0.2, 0, 0.5); itStand(p, 0, t, { eyes: 1 }); it.root.updateMatrixWorld(true);
    C.Head.rotation.z += Math.sin(u * 38) * 0.1 * clamp(1 - u / 0.5); it.root.updateMatrixWorld(true);
    const fc = itHead().add(V(0, -0.13, 0)), dir = V(0, 0, 1);
    aim(cam, fc.clone().addScaledVector(dir, lerp(0.75, 0.46, easeOut(clamp(u / 0.2)))), fc, 46); shake(cam, 0.018 * clamp(1 - u / 0.6), t); F.update(t, { mode: "ir", flash: 0.0035 }); F.tcam.visible = false;
    return { set: F, post: IR(), exposure: 0.85, fx: { flash: u < 0.08 ? 0.7 : 0, vignette: 0.3, black: u > 0.82 ? 1 : 0 }, state: { draw: (g) => camHud(g, { n: 402, date: "12/02/2026", time: "09:33:11 PM" }) } };
  }
  const S = {
    "hook"(lt, s, t) {   // 400 photos flick past (too fast to see what's in them); photo 1: a deer; photo 400: inside his house
      const tF = word("h02", /^first/i, s), tL = word("h02", /^last/i, s);
      if (lt < tF - 0.1) {
        const k = clamp(lt / (tF - 0.1)), n = Math.max(1, Math.min(400, Math.round(1 + 399 * k * k))), keys = [1, 40, 90, 150, 200, 201, 260, 310, 360, 388, 400];
        const kn = keys.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a)); const r = photo(kn, 0.2, t, { zoom: 0 }); r.state.draw = (g) => camHud(g, { n, date: PH[kn].date, time: PH[kn].time });
        r.fx.flash = (Math.floor(lt * 10) !== Math.floor((lt - 1 / 30) * 10)) ? 0.25 : 0; return r;
      }
      if (lt < tL - 0.05) return photo(1, lt - tF, t);
      return photo(400, lt - tL, t);
    },
    "strap"(lt, s, t) {   // late afternoon: Dale straps it to a tree; then the camera's own view as he walks away down the trail
      base(t, { mode: "dusk" }); it.root.visible = false;
      const half = s.dur * 0.55;
      if (lt < half) {
        daleStrap(t, 1); const cw = F.tcam.getWorldPosition(V(0, 0, 0)), side = new THREE.Vector3().crossVectors(camDir, UP).normalize();
        const k = ease(clamp(lt / half)); aim(cam, cw.clone().addScaledVector(side, lerp(1.7, 1.2, k)).addScaledVector(camDir, lerp(1.5, 1.1, k)).add(V(0, lerp(0.35, 0.2, k), 0)), cw.clone().add(V(0, 0.15, 0)).addScaledVector(camDir, 0.3), 38); hand(cam, 0.006, t);
        return { set: F, post: POST({ dof: { focus: cam.position.distanceTo(cw), aperture: 0.006, maxblur: 0.012 } }), exposure: 1.05, fx: { vignette: 0.4 } };
      }
      const u = lt - half, p = along(1.2 + u * 1.25, 0.4); daleWalk(t, p, Math.atan2(camDir.x, camDir.z), 1);
      trailcamView(1, -0.05); return { set: F, post: POST({ grade: { grain: 0.035, ca: 0.6, warm: 0.3 } }), exposure: 1.0, fx: { vignette: 0.5 } };
    },
    "laptop"(lt, s, t) {   // night, the cabin: the card goes in; 400 photos
      base(t, { mode: "night" }); it.root.visible = false; laptopUI("grid", t); daleSit(t, { typing: lt < 0.8 ? 0 : 0.6 });
      const hp = daleHead(), k = ease(clamp(lt / s.dur));
      aim(cam, R(-F.CW / 2 + lerp(0.95, 1.0, k), 1.34, F.WIN.z + lerp(1.05, 0.92, k)), hp.clone().add(V(0, -0.06, 0)), 34); hand(cam, 0.003, t);
      return { set: F, post: POST({ dof: { focus: cam.position.distanceTo(hp), aperture: 0.008, maxblur: 0.012 } }), exposure: 1.25, fx: { vignette: 0.55 } };
    },
    "p1"(lt, s, t) { return photo(1, lt, t); },
    "p40"(lt, s, t) { const r = photo(40, lt, t, { zoom: 0.12 }); return r; },
    "p90"(lt, s, t) { return photo(90, lt, t, { zoom: 0.08 }); },
    "p150"(lt, s, t) { const r = photo(150, lt, t, { zoom: 0.05 }); r.exposure = 1.0; return r; },
    "p200"(lt, s, t) { return photo(200, lt, t); },
    "p201"(lt, s, t) { const tT = word("n09", /^taken/i, s); return lt < tT - 0.15 ? photo(201, lt, t) : photo(222, lt - tT, t); },
    "pwalk"(lt, s, t) {   // the trail; the road; his cabin, from the trees
      const tR = word("n11", /^road/i, s), tC = word("n11", /^cabin/i, s), L = s.L("n11");
      if (lt < L - 0.1) return photo(260, lt, t); if (lt < tR - 0.1) return photo(260, lt, t); if (lt < tC - 0.25) return photo(310, lt - tR, t); return photo(360, lt - tC, t);
    },
    "pwindow"(lt, s, t) { return photo(388, lt, t, { zoom: 0.05 }); },
    "p400"(lt, s, t) { return photo(400, lt, t, { zoom: 0.06 }); },
    "tree"(lt, s, t) {   // morning: the camera, back on its tree. A long, muddy handprint on the bark beside it.
      base(t, { mode: "day" }); it.root.visible = false; dale.root.visible = false; handprint.visible = true;
      const cw = F.tcam.getWorldPosition(V(0, 0, 0)), L15 = s.L("n15");
      if (lt < L15 - 0.1) { const k = ease(clamp(lt / (L15 - 0.1))); aim(cam, cw.clone().addScaledVector(camDir, lerp(6, 3.2, k)).add(V(lerp(-1.2, -0.6, k), lerp(0.35, 0.2, k), 0)), cw.clone().add(V(0, -0.1, 0)), 40); hand(cam, 0.01, t);
        return { set: F, post: POST({ dof: { focus: cam.position.distanceTo(cw), aperture: 0.005, maxblur: 0.012 } }), exposure: 1.05, fx: { vignette: 0.45 } }; }
      const k = ease(clamp((lt - L15) / (s.dur - L15))), side = new THREE.Vector3().crossVectors(camDir, UP).normalize();
      aim(cam, cw.clone().addScaledVector(camDir, lerp(0.55, 0.42, k)).addScaledVector(side, lerp(-0.35, -0.28, k)).add(V(0, 0.08, 0)), cw.clone().addScaledVector(side, -0.12).add(V(0, 0.02, 0)), 34); hand(cam, 0.003, t);
      return { set: F, post: POST({ dof: { focus: cam.position.distanceTo(cw), aperture: 0.01, maxblur: 0.014 } }), exposure: 1.05, fx: { vignette: 0.5 } };
    },
    "laptop2"(lt, s, t) {   // that night: the beep; a new photo: IMG_0401, taken just now
      base(t, { mode: "night" }); it.root.visible = false; const tB = word("n16", /^beeped/i, s);
      laptopUI(lt > tB ? "new" : "grid", t, { scroll: 376, t0: s.t0 + tB }); daleSit(t, { look: lt > tB ? 0.08 : 0 });
      const L17 = s.L("n17");
      if (lt < L17 - 0.1) { const hp = daleHead(); aim(cam, R(-F.CW / 2 + 1.0, 1.34, F.WIN.z + 0.95), hp.clone().add(V(0, -0.05, 0)), 30); hand(cam, 0.002, t); return { set: F, post: POST({ dof: { focus: cam.position.distanceTo(hp), aperture: 0.008, maxblur: 0.012 } }), exposure: 1.25, fx: { vignette: 0.55 } }; }
      const sp = F.screenPlane.getWorldPosition(V(0, 0, 0)), k = ease(clamp((lt - L17) / (s.dur - L17)));
      aim(cam, sp.clone().add(V(lerp(0.75, 0.55, k), 0.08, lerp(0.15, 0.05, k))), sp, 30); hand(cam, 0.0015, t);
      return { set: F, post: POST({ dof: { focus: cam.position.distanceTo(sp), aperture: 0.004, maxblur: 0.01 } }), exposure: 1.2, fx: { vignette: 0.6 } };
    },
    "p401"(lt, s, t) {   // 401: him, at the laptop, right now, from the corner behind him. Then he turns around (into the next shot)... 402.
      const L19 = s.L("n19");
      if (lt < L19 - 0.1) return photo(401, lt, t, { zoom: 0.04 });
      return turnAround(t);
    },
    "_unused"(lt, s, t) { const e19 = 0, L19 = 0;
      if (lt < e19 + 1.35) {
        base(t, { mode: "night" }); it.root.visible = false; laptopUI("new", t, { scroll: 376 });
        const turn = ease(clamp((lt - (L19 + 0.4)) / 1.8)); daleSit(t, { turn });
        const hp = daleHead(); aim(cam, R(-F.CW / 2 + 1.0, 1.34, F.WIN.z + 0.95), hp.clone().add(V(0, -0.05, 0)), 34); hand(cam, 0.0015, t);
        return { set: F, post: POST({ dof: { focus: cam.position.distanceTo(hp), aperture: 0.008, maxblur: 0.012 } }), exposure: 1.2, fx: { vignette: 0.6 } };
      }
      return scare(lt - (e19 + 1.35), t);
    },
    "after"(lt, s, t) {   // the scare spills over the cut; then the forest at night: the camera on its tree, its IR flash firing
      const u0 = t - scareT; if (u0 < 0) return turnAround(t); if (u0 < 0.95) return scare(u0, t);
      const fire = (lt * 0.7) % 1 < 0.12; base(t, { mode: "moon", leds: fire ? 3 : 0.25 });
      it.root.visible = false; dale.root.visible = false;
      const cw = F.tcam.getWorldPosition(V(0, 0, 0)), k = ease(clamp((lt - 1) / (s.dur - 1)));
      aim(cam, cw.clone().addScaledVector(camDir, lerp(5, 2.2, k)).add(V(0.4, lerp(0.3, 0.1, k), 0)), cw, 36); hand(cam, 0.004, t);
      return { set: F, post: POST({ dof: { focus: cam.position.distanceTo(cw), aperture: 0.006, maxblur: 0.012 }, grade: { grain: 0.06, ca: 0.6, warm: -0.1 } }), exposure: 1.3, fx: { vignette: 0.65, black: clamp(1 - (lt - 0.95) / 0.6) } };
    },
    "cta"(lt, s, t) {
      const L = s.L("n91"), popK = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
      const k = ease(clamp(lt / s.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    },
  };
  // the muddy handprint by the camera (long fingers)
  const hpC = document.createElement("canvas"); hpC.width = 256; hpC.height = 384; { const g = hpC.getContext("2d"); g.fillStyle = "rgba(40,30,20,.75)"; g.beginPath(); g.ellipse(128, 280, 60, 72, 0, 0, 7); g.fill();
    [[-50, 0.5, 150], [-18, 0.15, 210], [14, -0.05, 220], [46, -0.25, 190], [80, -0.9, 120]].forEach(([dx, a, len]) => { g.save(); g.translate(128 + dx * 0.9, 230); g.rotate(a * 0.4); g.beginPath(); g.ellipse(0, -len / 2, 13, len / 2, 0, 0, 7); g.fill(); g.restore(); });
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(30,20,10,${Math.random() * 0.4})`; g.fillRect(Math.random() * 256, Math.random() * 384, 3, 3); } }
  const hpT = new THREE.CanvasTexture(hpC); hpT.colorSpace = THREE.SRGBColorSpace;
  const handprint = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.26), new THREE.MeshStandardMaterial({ map: hpT, transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  { const side = new THREE.Vector3().crossVectors(camDir, UP).normalize(); const p = V(F.CT.x, gY(F.CT.x, F.CT.z) + 1.12, F.CT.z).addScaledVector(side, -(F.CT.r * 1.55 + 0.02)).addScaledVector(camDir, F.CT.r * 0.9);
    handprint.position.copy(p); handprint.lookAt(p.clone().addScaledVector(camDir, 1).addScaledVector(side, -0.9)); handprint.rotateZ(0.25); sc.add(handprint); }
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"], ["HORROR", "#ff4a4a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/racing/i, /puzzles/i, /sports/i, /horror/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => { peekTrunk.visible = false; F.blanket.position.y = 0.68; dale.root.visible = false; it.root.visible = false; itReset(); handprint.visible = false; return S[sh.id](lt, sh, t); };
  route.sets = { F, cta };
  return route;
}
