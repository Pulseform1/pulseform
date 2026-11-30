// Player Two: a meteor slams into Jay's yard, and it's buzzing. In the crater: a glowing game controller. He presses
// one button and every screen on Earth turns on (PLAYER 2 CONNECTED). The clouds open; a ship the size of a city
// comes down: one race, lose and we keep your planet. The only controller connected is in his hand. A kid in pajamas
// races an alien on a screen across the whole sky. Last lap, way behind; a gap in the wall only a human would try.
// He wins by one inch. The ship leaves, the street cheers... and the controller buzzes again: PLAYER THREE FOUND.
import * as THREE from "three";
import { createOutside } from "../../sets/outside.js";
import { createHyperlane } from "../../sets/hyperlane.js";
import { makeController, makeMeteor, makeImpact, makeShip, makeClouds } from "../../sets/scifi.js";
import { makeCrowd } from "../../sets/everyday.js";
import { createCta } from "../../sets/cta.js";
import { makeJay, pose } from "../../jay.js";
import { labelTexture } from "../../textures.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920;
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; }
function shake(cam, amt, t) { cam.position.x += Math.sin(t * 61) * amt; cam.position.y += Math.cos(t * 53) * amt; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LG = (px) => `400 ${px}px 'Luckiest Guy', sans-serif`;
function outlined(g, text, x, y, px, fill, stroke = "#1a1a2a", lw = px * 0.14) { g.font = LG(px); g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y); }

export function makeShots(renderer, tl) {
  const O = createOutside(), hl = createHyperlane(), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const plain = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(40, W / H, 0.1, 10), bloom: { strength: 0, radius: 0, threshold: 1 } };
  const S0 = O.scene;
  // Jay in his pajamas (blue), the controller, the meteor and its crater on the front lawn
  const jay = makeJay(); S0.add(jay.root); const pj = new THREE.MeshPhysicalMaterial({ color: 0x3a5ad8, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0x8aa8ff) });
  jay.root.traverse((o) => { if (o.isMesh && o.material?.color?.getHex() === 0xff8a3d) o.material = pj; });
  const ctrl = makeController(); S0.add(ctrl.group);
  const CRATER = V(5, 0, -1), met = makeMeteor(), imp = makeImpact(CRATER), met2 = makeMeteor(); S0.add(met.group, imp.group, met2.group); met2.group.scale.setScalar(0.6);
  const ship = makeShip(), clouds = makeClouds(95); S0.add(ship.group, clouds.group); ship.group.position.set(0, 240, -60);
  // the neighbors who come out to watch
  const crowd = makeCrowd(14); crowd.forEach((c, i) => { c.g.position.set(-14 + i * 2.3 + (i % 2) * 0.6, 0, i % 2 ? 2.4 : 11.5); c.g.rotation.y = i % 2 ? Math.PI : 0; S0.add(c.g); });
  const cheer = (t, k) => crowd.forEach((c, i) => { c.g.position.y = k * Math.abs(Math.sin(t * 7 + i)) * 0.3; c.g.visible = true; });
  const showCrowd = (v) => crowd.forEach((c) => (c.g.visible = v));
  // every window on the street: a screen that says PLAYER 2 CONNECTED
  const scrC = document.createElement("canvas"); scrC.width = 256; scrC.height = 256; { const g = scrC.getContext("2d"); g.fillStyle = "#04121a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#3dfff0"; g.font = "700 40px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillText("PLAYER 2", 128, 110); g.fillText("CONNECTED", 128, 160); g.strokeStyle = "#3dfff0"; g.lineWidth = 6; g.strokeRect(14, 14, 228, 228); }
  const scrT = new THREE.CanvasTexture(scrC); scrT.colorSpace = THREE.SRGBColorSpace; const scrM = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: scrT, emissiveIntensity: 1.6 });
  const wins = []; S0.traverse((o) => { if (o.isMesh && o.geometry.type === "PlaneGeometry" && o.material?.emissive && Math.abs(o.geometry.parameters.width - 1.35) < 0.1) wins.push({ m: o, orig: o.material, d: o.getWorldPosition(V(0, 0, 0)).distanceTo(V(0, 0, -11)) }); });
  const screensOn = (k) => wins.forEach((w) => { w.m.material = k * 70 > w.d ? scrM : w.orig; });
  // the sky screen (the race, live) hanging under the ship
  const raceRT = new THREE.WebGLRenderTarget(1024, 640, { samples: 0 }); raceRT.texture.colorSpace = THREE.SRGBColorSpace;
  const raceCam = new THREE.PerspectiveCamera(60, 1024 / 640, 0.1, 900);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(96, 60), new THREE.MeshBasicMaterial({ map: raceRT.texture, fog: false, transparent: true, opacity: 0 })); sky.position.set(0, 62, -70); S0.add(sky);
  const skyFrame = new THREE.Mesh(new THREE.PlaneGeometry(100, 64), new THREE.MeshBasicMaterial({ color: 0x3dfff0, fog: false, transparent: true, opacity: 0 })); skyFrame.position.set(0, 62, -70.2); S0.add(skyFrame);
  // the race: Jay's car vs the alien's (the rival, recolored a glowing green)
  hl.key.visible = false;
  hl.rival.traverse((o) => { if (o.isMesh && o.material?.isMeshPhysicalMaterial) { o.material = o.material.clone(); o.material.color.set(0x1a3a1a); o.material.emissive = new THREE.Color(0x3dff6a); o.material.emissiveIntensity = 0.5; } });
  const tag = (text, col) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(text, { w: 1024, h: 200, px: 120, color: col }), transparent: true, depthWrite: false })); s.scale.set(3.2, 0.62, 1); s.position.y = 1.9; return s; };
  hl.jayCar.add(tag("JAY", "#ffb07a")); hl.rival.add(tag("ALIEN", "#7aff9a"));
  const finish = new THREE.Group(); hl.scene.add(finish);
  { const c = document.createElement("canvas"); c.width = 512; c.height = 64; const g = c.getContext("2d"); for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#111" : "#f4f4f4"; g.fillRect(i * 16, j * 16, 16, 16); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const banner = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.1), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); banner.position.y = 4.6; finish.add(banner);
    const line0 = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.6), new THREE.MeshBasicMaterial({ map: tx })); line0.rotation.x = -Math.PI / 2; line0.position.y = 0.03; finish.add(line0);
    for (const s of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 5.2, 12), new THREE.MeshStandardMaterial({ color: 0x222228, metalness: 0.6 })); post.position.set(4.6 * s, 2.6, 0); finish.add(post); } }
  function race(t, { dist, jz = 0, rz = 0, jx = -1.5, rx = 1.5, jy = 0, finishAt = null }) {
    hl.update(t, { dist, rainSpeed: 1 }); hl.jayCar.position.set(jx + Math.sin(t * 1.3) * 0.15, 0.55 + jy + Math.sin(t * 3) * 0.04, jz); hl.rival.position.set(rx + Math.sin(t * 1.1 + 1) * 0.12, 0.55 + Math.sin(t * 3.4) * 0.04, rz);
    hl.jayCar.rotation.set(jy > 0 ? -0.15 : 0, Math.sin(t * 1.3) * 0.04, Math.sin(t * 1.3) * 0.05); hl.rival.rotation.set(0, Math.sin(t * 1.1 + 1) * 0.04, Math.sin(t * 1.1 + 1) * 0.05);
    hl.jayCar.setBoost?.(jy > 0 ? 1 : 0.6, t); hl.rival.setBoost?.(0.6, t); finish.visible = finishAt !== null; if (finishAt !== null) finish.position.set(0, 0, finishAt + dist);
  }
  function renderRace(t, opt) { race(t, opt); const old = renderer.getRenderTarget(), ex = renderer.toneMappingExposure; raceCam.position.set(0, 3.2, 9); raceCam.lookAt(0, 0.5, -12); renderer.setRenderTarget(raceRT); renderer.toneMappingExposure = 1; renderer.render(hl.scene, raceCam); renderer.setRenderTarget(old); renderer.toneMappingExposure = ex; }
  const hud = (g, lap, pos, gap) => { g.save(); g.fillStyle = "rgba(4,18,26,.8)"; rr(g, 40, 140, W - 80, 130, 30); g.fill(); g.strokeStyle = "#3dfff0"; g.lineWidth = 4; g.stroke(); g.font = "700 60px 'Chakra Petch', sans-serif"; g.textAlign = "left"; g.fillStyle = "#3dfff0"; g.fillText(`LAP ${lap}/3`, 80, 228); g.textAlign = "right"; g.fillStyle = pos === 1 ? "#5ee08a" : "#ff6a7a"; g.fillText(pos === 1 ? "1ST" : "2ND", W - 80, 228); if (gap) { g.textAlign = "center"; g.fillStyle = "#fff"; g.font = "700 46px 'Chakra Petch', sans-serif"; g.fillText(gap, W / 2, 226); } g.restore(); };

  // Jay on the lawn: standing by the crater, holding the controller up in both hands
  function jayAt(t, mode = "stand", at = V(3.6, 0, 0.6)) {
    jay.root.visible = true; jay.root.position.copy(at); jay.root.rotation.set(0, mode === "crater" ? 2.2 : Math.PI * 0.95, 0);
    if (mode === "crouch") { pose(jay, "crouch", t); } else pose(jay, "hold", t, {}); if (mode === "up") { jay.J.head.rotation.x = -0.6; }
    jay.root.updateMatrixWorld(true); const h = jay.J.hand1.getWorldPosition(V(0, 0, 0)).lerp(jay.J["hand-1"].getWorldPosition(V(0, 0, 0)), 0.5);
    ctrl.group.position.copy(h).add(V(0, 0.04, 0)); ctrl.group.rotation.set(-0.5, jay.root.rotation.y, 0); return h;
  }
  const inCrater = () => { ctrl.group.position.copy(CRATER).add(V(0, 0.08, 0)); ctrl.group.rotation.set(0, 0.6, 0.15); };
  const METEOR_T = 0.95, mFrom = V(130, 95, -50);
  const S = {
    "hook"(lt, s, t) {   // the meteor streaks in and slams the lawn; the glow; buzzing
      O.update(t, { flicker: false }); jay.root.visible = false; showCrowd(false); ship.group.visible = false; clouds.group.visible = false; sky.material.opacity = 0; screensOn(0); met2.group.visible = false;
      const k = clamp(lt / METEOR_T), p = mFrom.clone().lerp(CRATER, k * k), dir = CRATER.clone().sub(mFrom).normalize(); met.group.visible = lt < METEOR_T; met.place(p, dir, t, O.camera);
      imp.set(lt - METEOR_T, t); inCrater(); ctrl.set(t, { glow: lt > METEOR_T + 0.6 ? 1 : 0, buzz: lt > wordT("h01", /^buzzing/i) - s.t0 - 0.3 ? 1 : 0 });
      const after = lt - METEOR_T;
      if (after < 0) { aim(O.camera, V(-6, 1.6, 9), V(lerp(30, 6, k), lerp(28, 2, k), lerp(-25, -2, k)), 62); met.place(p, dir, t, O.camera); }
      else { const kk = ease(clamp((after - 0.8) / (s.dur - METEOR_T - 0.8))); aim(O.camera, V(lerp(-3, 2.4, kk), lerp(1.4, 1.1, kk), lerp(7, 1.6, kk)), CRATER.clone().add(V(0, lerp(1.2, 0.1, kk), 0)), lerp(54, 40, kk)); shake(O.camera, 0.35 * Math.exp(-after * 3), t); }
      return { set: O, fx: { vignette: 0.45, flash: after > 0 ? clamp(1 - after / 0.25) * 0.9 : 0 }, state: { slams: [{ text: "BZZZT", t: wordT("h01", /^buzzing/i), color: "#3dfff0", y: 560, px: 150 }] } };
    },
    "crater"(lt, s, t) {   // Jay walks up; the controller, still warm; he presses one button
      O.update(t, { flicker: false }); imp.set(5 + lt, t); showCrowd(false); ship.group.visible = false; met.group.visible = false;
      const tp = wordT("n02", /^pressed/i) - s.t0, held = lt > s.L("n02") - 0.4;
      if (!held) { inCrater(); ctrl.set(t, { glow: 1, buzz: 1 }); const k = clamp(lt / 1.8); jayAt(t, "crouch", V(lerp(1.0, 3.9, ease(k)), 0, lerp(2.8, 0.2, ease(k)))); if (k < 1) { pose(jay, "walk", t); jay.root.rotation.y = 2.4; }
        const kk = ease(clamp(lt / s.L("n02"))); aim(O.camera, V(lerp(8.0, 7.2, kk), lerp(1.7, 1.4, kk), lerp(4.2, 3.4, kk)), V(lerp(3.2, 4.4, kk), lerp(0.7, 0.4, kk), lerp(0.2, -0.6, kk)), lerp(48, 40, kk)); }
      else { jayAt(t, "stand", V(3.9, 0, 0.2)); ctrl.set(t, { glow: 1.3, buzz: 0.4, press: lt - tp }); const c = ctrl.group.position; aim(O.camera, c.clone().add(V(0.55, 0.12, -0.45)), c.clone().add(V(0, 0.02, 0)), 34); }
      hand(O.camera, 0.004, t);
      return { set: O, fx: { vignette: 0.5, flash: lt > tp ? clamp(1 - (lt - tp) / 0.3) * 0.5 : 0, chroma: lt > tp ? clamp(1 - (lt - tp) / 0.4) * 0.6 : 0 }, state: { slams: [{ text: "STILL WARM", t: wordT("n01", /^warm/i), until: s.t0 + s.L("n02") - 0.2, color: "#ffb060", y: 560, px: 120 }] } };
    },
    "screens"(lt, s, t) {   // every screen turns on, a wave down the street
      O.update(t, { flicker: false }); imp.set(9, t); showCrowd(false); ship.group.visible = false; jayAt(t, "up", V(3.9, 0, 0.2)); ctrl.set(t, { glow: 1.5 });
      const k = clamp(lt / 2.2); screensOn(k); const kk = ease(clamp(lt / s.dur)); aim(O.camera, V(lerp(-24, -20, kk), lerp(9, 11, kk), lerp(16, 18, kk)), V(4, 3, -8), 50);
      return { set: O, fx: { vignette: 0.45 }, state: { draw: (g) => { if (lt > 1.6) { const n = Math.min(6, Math.floor((lt - 1.6) / 0.18) + 1); for (let i = 0; i < n; i++) { const x = 90 + (i % 3) * 320, y = 1030 + Math.floor(i / 3) * 190; g.save(); g.translate(x + 150, y + 80); g.rotate((i % 2 ? 1 : -1) * 0.04); g.fillStyle = "#0a0c10"; rr(g, -150, -85, 300, 170, 16); g.fill(); g.fillStyle = "#04121a"; rr(g, -138, -74, 276, 148, 10); g.fill(); g.font = "700 34px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillStyle = "#3dfff0"; g.fillText("PLAYER 2", 0, -6); g.fillText("CONNECTED", 0, 34); g.restore(); } } },
        slams: [{ text: "EVERY SCREEN ON EARTH", t: wordT("n03", /^every/i), color: "#3dfff0", y: 520, px: 84 }] } };
    },
    "ship"(lt, s, t) {   // the clouds open; the ship comes down; one race; the only controller connected
      O.update(t, { flicker: true }); imp.set(9, t); screensOn(1); showCrowd(true); cheer(t, 0); ship.group.visible = true; clouds.group.visible = true;
      const L5 = s.L("n05"), L6 = s.L("n06"), kd = ease(clamp(lt / (L5 + 0.5))); clouds.part(kd); ship.group.position.set(0, lerp(240, 105, kd), -60); ship.set(t, { glow: kd });
      if (lt < L6) { jayAt(t, "up", V(3.9, 0, 0.2)); ctrl.set(t, { glow: 1.5 }); const k = ease(clamp(lt / L6)); aim(O.camera, V(lerp(9, 10, k), 1.3, lerp(10, 11, k)), V(lerp(1, 0, k), lerp(18, 30, k), lerp(-30, -45, k)), lerp(66, 70, k)); hand(O.camera, 0.004, t);
        crowd.forEach((c) => (c.g.rotation.y = Math.PI));
        const t1 = wordT("n05", /^race/i), tl2 = wordT("n05", /^lose/i);
        return { set: O, fx: { vignette: 0.5 }, state: { slams: [{ text: "ONE RACE.", t: t1 - 0.3, until: tl2 - 0.1, color: "#9afcff", y: 1080, px: 130 }, { text: "LOSE = WE KEEP YOUR PLANET", t: tl2, until: s.t0 + L6 - 0.1, color: "#ff6a7a", y: 1080, px: 72 }] } }; }
      const h = jayAt(t, "stand", V(3.9, 0, 0.2)); ctrl.set(t, { glow: 2, buzz: 0.6 }); const k = ease(clamp((lt - L6) / (s.dur - L6))); aim(O.camera, h.clone().add(V(lerp(0.9, 0.6, k), lerp(0.25, 0.15, k), lerp(-0.6, -0.45, k))), h.clone().add(V(0, 0.15, 0)), 40);
      return { set: O, fx: { vignette: 0.55 }, state: { slams: [{ text: "P2", t: wordT("n06", /^jay/i), color: "#3dfff0", y: 560, px: 200 }] } };
    },
    "race"(lt, s, t) {   // the sky screen; then the race: last lap, behind, the gap
      ship.group.visible = true; ship.set(t, { glow: 1, beam: 0.6 }); clouds.part(1); showCrowd(true);
      const L8 = s.L("n08"), L9 = s.L("n09"), tg = wordT("n09", /^gap/i) - s.t0;
      if (lt < L8) {   // the street, everyone looking up at the race on the sky
        renderRace(t, { dist: t * 70, jz: 0, rz: -1.5 + Math.sin(t) * 2, jx: -1.5, rx: 1.5 }); O.update(t, { flicker: false }); imp.set(9, t); screensOn(1); jayAt(t, "up", V(3.9, 0, 0.2)); ctrl.set(t, { glow: 1.5 }); cheer(t, 0.2);
        sky.material.opacity = clamp(lt / 0.6); skyFrame.material.opacity = 0.5 * clamp(lt / 0.6); const k = ease(clamp(lt / L8)); aim(O.camera, V(lerp(9, 10, k), lerp(1.4, 1.6, k), lerp(10, 12, k)), V(0, lerp(40, 55, k), -70), 66);
        return { set: O, fx: { vignette: 0.45 }, state: { slams: [{ text: "IN PAJAMAS", t: wordT("n07", /^pajamas/i), until: wordT("n07", /^alien/i) - 0.05, color: "#9ab8ff", y: 1150, px: 110 }, { text: "VS", t: wordT("n07", /^alien/i), until: s.t0 + L8 - 0.1, color: "#7aff9a", y: 1150, px: 150 }] } };
      }
      // on the track: last lap, Jay way behind; the gap: he jumps the wall, lands ahead
      const jump = lt > tg ? clamp((lt - tg) / 1.4) : 0, behind = lt < tg ? lerp(-18, -22, (lt - L8) / (tg - L8)) : lerp(-22, 2, ease(jump));
      race(t, { dist: t * 80, jz: 0, rz: behind, jx: lt > tg ? lerp(-1.5, -5, Math.sin(jump * Math.PI)) : -1.5, jy: Math.sin(jump * Math.PI) * 3.5 });
      if (lt < tg) aim(hl.camera, V(hl.jayCar.position.x * 0.6 + 0.4, 2.2, 6.0), V(hl.jayCar.position.x, 0.8, -12), 52);
      else { const j = hl.jayCar.position; aim(hl.camera, V(j.x + 5.5, j.y + 1.5, j.z + 3.5), V(j.x, j.y, j.z - 2), 54); }
      hand(hl.camera, 0.01, t);
      return { set: hl, fx: { vignette: 0.45, chroma: jump > 0 && jump < 0.4 ? 0.4 : 0 }, state: { draw: (g) => hud(g, 3, jump > 0.7 ? 1 : 2, jump > 0.7 ? "" : `-${Math.round(-behind * 0.11 * 10) / 10}s`), slams: lt > tg ? [{ text: "THE GAP", t: s.t0 + tg, color: "#ffe14a", y: 560, px: 140 }] : [] } };
    },
    "win"(lt, s, t) {   // the photo finish: one inch; the ship leaves; the street cheers
      const L10 = s.L("n10"), L11 = s.L("n11"), tq = wordT("n11", /^quiet/i) - s.t0;
      if (lt < L10 + 1.2) {   // the finish line, side on, in slow motion
        const k = clamp(lt / (L10 + 0.2)); race(t, { dist: 900 + lt * 12, jz: lerp(4, -0.8, k), rz: lerp(4.2, -0.7, k) + 0.0, jx: -0.7, rx: 0.7, finishAt: -900 }); finish.position.z = 0;
        aim(hl.camera, V(5.5, 2.4, -4.5), V(0, 0.7, 0.4), 40);
        return { set: hl, fx: { vignette: 0.5, gray: lt < L10 ? 0.3 : 0, flash: lt > L10 ? clamp(1 - (lt - L10) / 0.3) * 0.25 : 0 }, state: { draw: (g) => { if (lt > L10) { g.save(); g.strokeStyle = "#ffe14a"; g.lineWidth = 8; g.beginPath(); g.moveTo(W / 2, 700); g.lineTo(W / 2, 1150); g.stroke(); g.restore(); } }, slams: [{ text: "BY 1 INCH", t: s.t0 + L10 + 0.1, color: "#5ee08a", y: 560, px: 150 }] } };
      }
      O.update(t, { flicker: false }); imp.set(9, t); screensOn(1); showCrowd(true); cheer(t, 1); jayAt(t, "up", V(3.9, 0, 0.2)); for (const sd of [-1, 1]) { jay.J["shoulder" + sd].rotation.set(-2.8, 0, 0.3 * sd); jay.J["elbow" + sd].rotation.x = -0.2; } jay.root.updateMatrixWorld(true);
      const kl = ease(clamp((lt - L11 + 0.3) / 2.5)); ship.group.position.set(0, 105 + kl * 300, -60); ship.set(t, { glow: 1 - kl * 0.5 }); sky.material.opacity = 1 - kl; skyFrame.material.opacity = 0.5 * (1 - kl); clouds.part(1 - kl * 0.4);
      const k = ease(clamp((lt - L10) / (s.dur - L10))); aim(O.camera, V(lerp(10, 8, k), lerp(1.3, 1.6, k), lerp(9, 8, k)), V(2, lerp(8, 20, k), -20), 60); hand(O.camera, 0.005, t);
      return { set: O, fx: { vignette: 0.45 }, state: { slams: lt > tq ? [{ text: "EARTH WINS", t: s.t0 + tq + 0.5, color: "#5ee08a", y: 520, px: 140 }] : [] } };
    },
    "twist"(lt, s, t) {   // the controller buzzes again: PLAYER THREE FOUND; another meteor, toward Maya's house
      O.update(t, { flicker: false }); imp.set(9, t); screensOn(1); showCrowd(true); cheer(t, 0); ship.group.visible = false; clouds.group.visible = false; sky.material.opacity = 0; skyFrame.material.opacity = 0;
      const tb = wordT("n12", /^buzzed/i) - s.t0, tf = wordT("n12", /^three/i) - s.t0, h = jayAt(t, "stand", V(3.9, 0, 0.2)); ctrl.set(t, { glow: 2, buzz: lt > tb ? 1.5 : 0 });
      if (lt < tf + 0.6) { aim(O.camera, h.clone().add(V(0.5, 0.2, -0.4)), h.clone().add(V(0, 0.03, 0)), 36); hand(O.camera, 0.003, t); if (lt > tb) shake(O.camera, 0.003, t); met2.group.visible = false; }
      else { const k = clamp((lt - tf - 0.6) / 2.2), from = V(60, 90, -150), to = V(26, 0, -11), p = from.clone().lerp(to, k * k); met2.group.visible = k < 1; met2.place(p, to.clone().sub(from).normalize(), t, O.camera);
        aim(O.camera, V(1.5, 1.6, 5.5), V(lerp(30, 24, k), lerp(40, 3, k * k), lerp(-90, -11, k)), 58); hand(O.camera, 0.004, t); }
      return { set: O, fx: { vignette: 0.5 }, state: { draw: (g) => { if (lt > tf - 0.1) { const k = clamp((lt - tf + 0.1) / 0.25); g.save(); g.globalAlpha = k; g.fillStyle = "rgba(4,18,26,.88)"; rr(g, 110, 470, W - 220, 220, 30); g.fill(); g.strokeStyle = "#3dfff0"; g.lineWidth = 6; g.stroke(); g.font = "700 92px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillStyle = "#3dfff0"; g.fillText("PLAYER 3", W / 2, 570); g.fillText("FOUND", W / 2, 660); g.restore(); } } } };
    },
    "cta"(lt, s, t) {
      const L = s.L("n91"), pop = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop, show78: 0 });
      const k = ease(clamp(lt / s.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    },
  };
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["RACING", "#ff3df0"], ["SPACE", "#3dfff0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/racing/i, /space/i, /puzzles/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { O, hl, cta };
  return route;
}
