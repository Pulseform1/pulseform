// Upside Down: at 3:00 gravity in Jay's school flips: desks, backpacks, the whole class on the ceiling (the camera
// rolls 180 so the ceiling becomes the floor). The teacher is stuck in the light; everyone screams; Jay just stands up,
// on the ceiling. He walks the hallway upside down to the principal's office: the principal is playing Flip Run, and
// every time he dies, gravity flips. Jay takes the controller and beats the level in one try; gravity comes back and
// everyone drops into their seats. Then: "nice. Now do level two." And the whole school tilts sideways.
import * as THREE from "three";
import { createClassroom, makeCrowd } from "../../sets/everyday.js";
import { makeController } from "../../sets/scifi.js";
import { createCta } from "../../sets/cta.js";
import { makeJay, pose } from "../../jay.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920, CEIL = 3.2;
// a camera with a roll (radians) about its view axis: roll PI = the ceiling is the floor
function aim(cam, pos, look, fov, roll = 0) { cam.position.copy(pos); const f = look.clone().sub(pos).normalize(), up = V(0, 1, 0).applyAxisAngle(f, roll); cam.up.copy(up); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LG = (px) => `400 ${px}px 'Luckiest Guy', sans-serif`;
function outlined(g, text, x, y, px, fill, stroke = "#1a1a2a", lw = px * 0.14) { g.font = LG(px); g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y); }

export function makeShots(renderer, tl) {
  const C = createClassroom(), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const plain = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(40, W / H, 0.1, 10), bloom: { strength: 0, radius: 0, threshold: 1 } };
  C.maya.root.visible = false;
  // the room's loose things: desks, chairs, backpacks; each has a floor pose and a ceiling pose
  const things = []; C.desks.forEach((d, i) => things.push({ o: d, floor: d.position.clone(), flip: true, delay: (i % 4) * 0.06, spin: (i % 3 - 1) * 0.4 }));
  for (let i = 0; i < 6; i++) { const bp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.18), new THREE.MeshStandardMaterial({ color: [0xe84a4a, 0x4a8ae8, 0xe8c84a, 0x4ae88a, 0xb47bff, 0xff8a3a][i], roughness: 0.8 })); const d = C.desks[i]; bp.position.set(d.position.x + 0.3, 0.2, d.position.z + 0.9); bp.castShadow = true; C.scene.add(bp); things.push({ o: bp, floor: bp.position.clone(), flip: true, delay: 0.1 + i * 0.05, spin: 1.2 }); }
  // the class: six kids at desks; the teacher at the board
  const kids = makeCrowd(6); kids.forEach((k, i) => { const d = C.desks[[0, 2, 3, 5, 6, 8][i]]; k.g.scale.setScalar(0.85); C.scene.add(k.g); things.push({ o: k.g, floor: V(d.position.x - 0.45, 0, d.position.z + 0.7), flip: true, delay: 0.05 + i * 0.07, spin: 0, kid: k }); });
  const teacher = makeJay({ variant: "gramps" }); C.scene.add(teacher.root);
  const J = C.jay;
  // flip k: 0 = on the floor, 1 = on the ceiling (each thing falls up with its own delay and a little tumble)
  function flipRoom(k, t) {
    things.forEach((q) => { const kk = ease(clamp((k - q.delay) / 0.7)); const ceilY = CEIL - (q.o.userData.h ?? (q.kid ? 0 : q.o === q.floor ? 0 : 0.0)); q.o.position.set(q.floor.x, lerp(q.floor.y, CEIL - q.floor.y - (q.kid ? 0 : 0), kk), q.floor.z); q.o.rotation.set(kk * Math.PI + Math.sin(kk * Math.PI) * q.spin * 0.3, Math.sin(kk * Math.PI) * q.spin, 0);
      if (q.kid) { q.kid.legs.forEach((l, i) => (l.rotation.x = Math.sin(t * 14 + i * 3) * 0.6 * Math.sin(kk * Math.PI) + (kk > 0.95 ? Math.sin(t * 10 + i) * 0.3 : 0))); } });
  }
  function teacherAt(t, k) { const kk = ease(clamp(k / 0.7)); teacher.root.position.set(1.2, lerp(0, CEIL, kk), -4.3); teacher.root.rotation.set(kk * Math.PI, 0, 0); pose(teacher, "stand", t, { pitch: 0.2 }); if (k > 0.3) { for (const s of [-1, 1]) { teacher.J["shoulder" + s].rotation.set(-2.6 + Math.sin(t * 8 + s) * 0.3, 0, 0.6 * s); teacher.J["elbow" + s].rotation.x = -0.4; } teacher.root.rotation.z = Math.sin(t * 3) * 0.15; } }
  // Jay: at his desk (seat 4), then standing on the ceiling (upside down), walking
  function jayCeil(t, at, yaw = 0, walk = false) { J.root.position.set(at.x, CEIL, at.z); J.root.rotation.set(Math.PI, yaw, 0); pose(J, walk ? "walk" : "stand", t, { pitch: 0.1 }); }
  // the principal's office: the desk, the principal with a controller, a monitor with Flip Run
  const principal = makeJay({ variant: "guard" }); C.scene.add(principal.root); const pad = makeController(); C.scene.add(pad.group);
  const monC = document.createElement("canvas"); monC.width = 800; monC.height = 500; const monT = new THREE.CanvasTexture(monC); monT.colorSpace = THREE.SRGBColorSpace;
  const monitor = new THREE.Group(); monitor.position.set(19.45, 0.82, -2.95); C.scene.add(monitor);
  { const bez = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.42, 0.04), new THREE.MeshStandardMaterial({ color: 0x0a0a10 })); bez.position.y = 0.3; monitor.add(bez); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.38), new THREE.MeshBasicMaterial({ map: monT })); scr.position.set(0, 0.3, 0.021); monitor.add(scr); monitor.rotation.y = Math.PI / 2; }
  function flipRun(t, { flipped = false, k = 0, done = false, deaths = 0, level = 1 } = {}) {
    const g = monC.getContext("2d"), w = 800, h = 500; g.save(); if (flipped) { g.translate(0, h); g.scale(1, -1); }
    const sk = g.createLinearGradient(0, 0, 0, h); sk.addColorStop(0, "#1a1440"); sk.addColorStop(1, "#4a2a8a"); g.fillStyle = sk; g.fillRect(0, 0, w, h);
    g.fillStyle = "#2a2a4a"; g.fillRect(0, h - 70, w, 70); g.fillRect(0, 0, w, 50); for (let i = 0; i < 6; i++) { g.fillStyle = "#ff3a6a"; g.beginPath(); g.moveTo(140 + i * 110, h - 70); g.lineTo(160 + i * 110, h - 110); g.lineTo(180 + i * 110, h - 70); g.fill(); }
    const px = lerp(60, 740, k), py = done ? h - 110 : h - 110 - Math.abs(Math.sin(k * 30)) * 90; g.fillStyle = "#3dfff0"; rr(g, px - 20, py - 40, 40, 40, 8); g.fill();
    g.fillStyle = "#ffe14a"; g.fillRect(740, h - 170, 10, 100); g.beginPath(); g.moveTo(750, h - 170); g.lineTo(800, h - 150); g.lineTo(750, h - 130); g.fill(); g.restore();
    g.font = "700 44px 'Chakra Petch', sans-serif"; g.textAlign = "left"; g.fillStyle = "#fff"; g.fillText(`FLIP RUN  LV ${level}`, 30, 50); g.textAlign = "right"; g.fillStyle = "#ff6a7a"; g.fillText(`DEATHS: ${deaths}`, w - 30, 50);
    if (done) { g.font = "700 90px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillStyle = "#5ee08a"; g.fillText("CLEAR!", w / 2, h / 2); } monT.needsUpdate = true;
  }
  function principalAt(t, gaming = true) { principal.root.position.set(20.25, 0, -2.95); principal.root.rotation.set(0, -Math.PI / 2, 0); pose(principal, "sit", t, { lean: 0.15 }); principal.root.position.y = -0.1;
    if (gaming) { for (const s of [-1, 1]) { principal.J["shoulder" + s].rotation.set(-1.15, 0, 0.1 * s); principal.J["elbow" + s].rotation.x = -1.3; } } principal.root.updateMatrixWorld(true); const h = principal.J.hand1.getWorldPosition(V(0, 0, 0)).lerp(principal.J["hand-1"].getWorldPosition(V(0, 0, 0)), 0.5); pad.group.position.copy(h).add(V(0, 0.03, 0)); pad.group.rotation.set(-0.3, -Math.PI / 2, 0); pad.set(t, { glow: 0.5 }); }
  const clockAt = (g, txt) => { g.save(); g.fillStyle = "rgba(0,0,0,.6)"; rr(g, W - 320, 250, 260, 110, 24); g.fill(); g.font = "700 66px 'Chakra Petch', monospace"; g.textAlign = "center"; g.fillStyle = "#ffe14a"; g.fillText(txt, W - 190, 330); g.restore(); };

  const S = {
    "hook"(lt, s, t) {   // 2:59... 3:00: everything falls UP; the camera rolls over
      C.update(t); const tf = 0.7, k = clamp((lt - tf) / 1.4); flipRoom(k, t); teacherAt(t, k);
      J.root.position.set(0.0, lerp(0, CEIL, ease(clamp((k - 0.2) / 0.7))), 0.2 + 0.7); J.root.rotation.set(ease(clamp((k - 0.2) / 0.7)) * Math.PI, 0, 0); pose(J, k > 0.1 && k < 0.9 ? "jump" : "stand", t);
      const roll = ease(clamp((lt - tf - 0.6) / 1.4)) * Math.PI; aim(C.camera, V(lerp(2.6, 2.8, k), 1.6, lerp(4.4, 4.6, k)), V(-0.4, 1.6, -1.5), 54, roll); hand(C.camera, k > 0 && k < 1 ? 0.03 : 0.004, t);
      const t1 = wordT("n01", /^ceiling/i);
      return { set: C, fx: { vignette: 0.4, flash: lt > tf ? clamp(1 - (lt - tf) / 0.25) * 0.4 : 0 }, state: { draw: (g) => clockAt(g, lt < tf ? "2:59" : "3:00"), slams: [{ text: "UPSIDE DOWN", t: wordT("h01", /^upside/i), until: wordT("n01", /^desks/i) - 0.05, color: "#ffe14a", y: 1180, px: 130 }, { text: "ON THE CEILING", t: t1, color: "#ffffff", y: 1180, px: 110 }] } };
    },
    "class"(lt, s, t) {   // the teacher stuck in the light, screaming; Jay just stands up, on the ceiling
      C.update(t); flipRoom(1, t); teacherAt(t, 1); const L3 = s.L("n03"), tu = wordT("n03", /^stood/i) - s.t0;
      if (lt < L3) { J.root.position.set(0, CEIL, 0.9); J.root.rotation.set(Math.PI, 0, 0); pose(J, "slumped", t, { wake: 0 }); aim(C.camera, V(2.6, 1.3, 4.4), V(-0.2, 1.7, -2.0), 56, Math.PI); hand(C.camera, 0.006, t);
        return { set: C, fx: { vignette: 0.4 }, state: { slams: [{ text: "AAAAAH!", t: wordT("n02", /^screaming/i), color: "#ff6a7a", y: 1180, px: 160 }] } }; }
      if (lt < tu) pose(J, "slumped", t, { wake: clamp((lt - L3) / (tu - L3)) }); else { J.root.position.set(0, CEIL, 0.9); J.root.rotation.set(Math.PI, 0, 0); pose(J, "stand", t, { pitch: 0.1 }); for (const sd of [-1, 1]) { J.J["shoulder" + sd].rotation.set(-0.2, 0, 0.15 * sd); } }
      const k = ease(clamp((lt - L3) / (s.dur - L3))); aim(C.camera, V(lerp(1.6, 1.2, k), lerp(1.4, 1.6, k), lerp(3.2, 2.7, k)), V(0, 2.3, 0.9), 44, Math.PI); hand(C.camera, 0.004, t);
      return { set: C, fx: { vignette: 0.4 }, state: { slams: [{ text: "EXCEPT JAY.", t: s.t0 + L3, until: s.t0 + tu - 0.1, color: "#ffe14a", y: 1180, px: 130 }] } };
    },
    "hall"(lt, s, t) {   // walking the hallway on the ceiling, past the lockers, to the office
      C.update(t); flipRoom(1, t); const k = clamp(lt / s.dur), x = lerp(4.6, 17.6, ease(k)); J.root.position.set(x, CEIL, -2.95); J.root.rotation.set(Math.PI, Math.PI / 2, 0); pose(J, "walk", t);
      aim(C.camera, V(x - 2.4, 1.7, -2.4), V(x + 1.2, 2.2, -3.05), 58, Math.PI); hand(C.camera, 0.005, t);
      return { set: C, fx: { vignette: 0.4 }, state: { slams: [{ text: "PRINCIPAL'S OFFICE", t: wordT("n04", /^principal/i), color: "#ffffff", y: 1180, px: 90 }] } };
    },
    "office"(lt, s, t) {   // the principal playing Flip Run; every death flips gravity
      C.update(t); flipRoom(1, t); principalAt(t); const L6 = s.L("n06"), deaths = 47 + Math.floor(lt / 1.1), dying = (lt % 1.1) > 0.85;
      flipRun(t, { flipped: Math.floor(lt / 1.1) % 2 === 1, k: (lt % 1.1) / 1.1 * 0.55, deaths });
      J.root.position.set(18.7, CEIL, -3.75); J.root.rotation.set(Math.PI, Math.PI / 2 + 0.6, 0); pose(J, "stand", t, { pitch: 0.6 });
      if (lt < L6) aim(C.camera, V(17.9, 1.5, -2.0), V(19.9, 1.2, -3.0), 52); else { const k = ease(clamp((lt - L6) / 1.5)); aim(C.camera, V(lerp(20.5, 20.45, k), 1.3, lerp(-2.35, -2.5, k)), V(19.45, 1.12, -2.95), 46); }
      hand(C.camera, 0.003, t);
      return { set: C, fx: { vignette: 0.4, chroma: lt > L6 && dying ? 0.35 : 0 }, state: { slams: [{ text: "FLIP RUN", t: wordT("n05", /^flip/i), until: s.t0 + L6 - 0.1, color: "#3dfff0", y: 520, px: 140 }, { text: "DIE = FLIP", t: s.t0 + L6 + 0.3, color: "#ff6a7a", y: 520, px: 140 }] } };
    },
    "beat"(lt, s, t) {   // Jay takes the controller (standing on the floor now? no: he hangs down, upside down); one try; gravity returns
      const L8 = s.L("n08"), tf = wordT("n08", /^everybody/i) - s.t0, done = lt > L8 - 0.6;
      C.update(t); principalAt(t, false); flipRun(t, { k: done ? 1 : clamp(lt / (L8 - 0.6)), done, deaths: 52, flipped: false });
      J.root.position.set(20.0, CEIL, -3.5); J.root.rotation.set(Math.PI, -Math.PI / 2 + 0.4, 0); pose(J, "stand", t, { pitch: 0.4 }); for (const sd of [-1, 1]) { J.J["shoulder" + sd].rotation.set(-1.0, 0, 0.1 * sd); J.J["elbow" + sd].rotation.x = -1.2; } J.root.updateMatrixWorld(true);
      const h = J.J.hand1.getWorldPosition(V(0, 0, 0)).lerp(J.J["hand-1"].getWorldPosition(V(0, 0, 0)), 0.5); pad.group.position.copy(h); pad.group.rotation.set(Math.PI - 0.4, -Math.PI / 2, 0);
      if (lt < L8) { aim(C.camera, V(18.2, 1.4, -1.95), V(19.8, 1.6, -3.2), 56); hand(C.camera, 0.003, t); return { set: C, fx: { vignette: 0.4 }, state: { slams: [{ text: "ONE TRY", t: wordT("n07", /^one/i), color: "#5ee08a", y: 520, px: 160 }] } }; }
      // the classroom: everyone drops into their seats
      const k = clamp((lt - tf + 0.2) / 0.7); flipRoom(1 - k, t); teacherAt(t, 1 - k); J.root.position.set(20.0, 0, -3.5); J.root.rotation.set(0, -Math.PI / 2, 0);
      aim(C.camera, V(2.4, 1.6, 4.4), V(-0.4, 1.4, -1.5), 54, 0); hand(C.camera, k > 0 && k < 1 ? 0.03 : 0.004, t);
      return { set: C, fx: { vignette: 0.4, flash: lt > L8 ? clamp(1 - (lt - L8) / 0.3) * 0.3 : 0 }, state: { slams: [{ text: "THUD.", t: s.t0 + tf + 0.5, color: "#ffffff", y: 520, px: 150 }] } };
    },
    "twist"(lt, s, t) {   // "nice. Now do level two." The school tilts sideways
      C.update(t); flipRoom(0, t); teacherAt(t, 0); principalAt(t, false); flipRun(t, { level: 2, k: 0, deaths: 0 }); J.root.position.set(18.4, 0, -3.6); J.root.rotation.set(0, Math.PI / 2 + 0.3, 0); pose(J, "stand", t, { pitch: 0.1, yaw: 0.4 });
      principal.J.head.rotation.y = 0.4; const t2 = wordT("n09", /^two/i) - s.t0, tilt = ease(clamp((lt - t2 - 0.2) / 1.2)) * Math.PI / 2;
      aim(C.camera, V(17.4, 1.5, -1.9), V(19.8, 1.15, -2.95), 54, tilt * 0.9); hand(C.camera, tilt > 0 ? 0.02 : 0.003, t);
      return { set: C, fx: { vignette: 0.45 }, state: { slams: [{ text: "LEVEL 2", t: s.t0 + t2, until: s.t0 + s.L("e01") - 0.2, color: "#ff6a7a", y: 520, px: 170 }] } };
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
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["PLATFORMERS", "#3dfff0"], ["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/platformers/i, /racing/i, /puzzles/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { C, cta };
  return route;
}
