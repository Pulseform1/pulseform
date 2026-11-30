// Tiny: Jay is one inch tall, and the cat just saw him (its pupils go from slits to saucers). Rewind ten minutes: a
// game called Shrink Ray, one big red button, DO NOT PRESS. He pressed it. His desk is a city; the only way back is
// to type UNDO, the keyboard is all the way across the desk, and the cat is awake. He runs; the paw slams down behind
// him. U. N. The cat pounces. D. O. He belly-flops on Enter. Flash: he's back. Then a tiny voice from the keyboard:
// Maya, one inch tall, waving from the spacebar.
import * as THREE from "three";
import { createBedroom } from "../../sets/bedroom.js";
import { makeCat, makeKeyboard, makeDeskClutter } from "../../sets/tiny.js";
import { createCta } from "../../sets/cta.js";
import { makeJay, pose } from "../../jay.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920;
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LG = (px) => `400 ${px}px 'Luckiest Guy', sans-serif`;
const DESK = 0.79, TINY = 0.016;

export function makeShots(renderer, tl) {
  const B = createBedroom({ lamp: true }), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  B.phone.visible = false; B.camera.near = 0.002; B.camera.updateProjectionMatrix();
  // swap the plain keyboard for one with keys; desk clutter; the cat; Maya (for the end)
  B.scene.traverse((o) => { if (o.isMesh && Math.abs(o.position.x + 0.05) < 0.01 && Math.abs(o.position.z + 1.38) < 0.02 && o.position.y > 0.79 && o.position.y < 0.82) o.visible = false; if (o.isMesh && Math.abs(o.position.z + 1.275) < 0.01 && o.position.y < 0.81 && o.position.y > 0.8) o.visible = false; });
  const kb = makeKeyboard(); kb.group.position.set(-0.45, DESK, -1.42); B.scene.add(kb.group);
  const clutter = makeDeskClutter(); clutter.position.set(0.2, DESK, -1.55); B.scene.add(clutter);
  const cat = makeCat(); B.scene.add(cat.root);
  const maya = makeJay({ variant: "maya" }); maya.root.scale.setScalar(TINY); maya.root.visible = false; B.scene.add(maya.root);
  const J = B.jay;
  // the screen: SHRINK RAY, the red button, DO NOT PRESS, the cursor; then UNDO being typed
  const scC = document.createElement("canvas"); scC.width = 1024; scC.height = 640; const scT = new THREE.CanvasTexture(scC); scT.colorSpace = THREE.SRGBColorSpace;
  function screen(t, { cursor = null, pressed = false, typed = null } = {}) {
    const g = scC.getContext("2d"); g.fillStyle = "#14081e"; g.fillRect(0, 0, 1024, 640);
    if (typed !== null) { g.fillStyle = "#0a0a14"; g.fillRect(0, 0, 1024, 640); g.font = "700 60px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillStyle = "#8a8aa8"; g.fillText("TYPE TO RESTORE SIZE:", 512, 220); g.font = "700 170px 'Chakra Petch', monospace"; g.fillStyle = "#3dfff0"; g.fillText(typed + (Math.floor(t * 2) % 2 ? "_" : " "), 512, 420); scT.needsUpdate = true; return; }
    g.font = "400 96px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.fillStyle = "#ff3df0"; g.fillText("SHRINK RAY", 512, 130);
    const r = pressed ? 120 : 140; g.fillStyle = "#4a0a0a"; g.beginPath(); g.ellipse(512, 360 + 14, 170, 60, 0, 0, 7); g.fill(); g.fillStyle = pressed ? "#ff8a8a" : "#e81a2a"; g.beginPath(); g.ellipse(512, 340 + (pressed ? 14 : 0), r + 10, r * 0.5, 0, 0, 7); g.fill();
    g.fillStyle = "#ffe14a"; g.font = "700 54px 'Chakra Petch', sans-serif"; g.fillText("DO NOT PRESS", 512, 560);
    if (cursor) { const [x, y] = cursor; g.fillStyle = "#fff"; g.strokeStyle = "#000"; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 60); g.lineTo(x + 16, y + 46); g.lineTo(x + 28, y + 72); g.lineTo(x + 38, y + 66); g.lineTo(x + 26, y + 42); g.lineTo(x + 46, y + 42); g.closePath(); g.fill(); g.stroke(); }
    scT.needsUpdate = true;
  }
  const room = (t, p = {}) => B.update(t, { screenTex: scT, lampOn: 1, led: 1, room: 1, ...p });
  // tiny Jay on the desk, facing heading (radians around y; 0 = +z)
  function tiny(t, at, heading = 0, mode = "stand", ph = 0) {
    J.root.visible = true; J.root.scale.setScalar(TINY); J.root.position.copy(at); J.root.rotation.set(0, heading, 0);
    if (mode === "run") pose(J, "run", t, { phase: ph }); else if (mode === "jump") pose(J, "jump", t); else if (mode === "wave") { pose(J, "stand", t, { pitch: -0.5 }); J.J.shoulder1.rotation.set(-2.6, 0, 0.3); J.J.elbow1.rotation.x = -0.4 + Math.sin(t * 9) * 0.3; } else pose(J, "stand", t, { pitch: mode === "up" ? -0.7 : 0 });
  }
  const normal = (t, mode = "sit") => { J.root.scale.setScalar(1); J.root.position.set(0, 0, -0.45); J.root.rotation.set(0, Math.PI, 0); pose(J, mode, t, { lean: 0.35, click: mode === "sit" ? (t * 0.5) % 1 : 0 }); };
  // the cat: sitting at the back right of the desk, facing left toward the keyboard
  function catAt(t, { x = 0.95, z = -1.6, y = DESK, yaw = -Math.PI / 2, ...p } = {}) { cat.root.position.set(x, y, z); cat.root.rotation.set(0, yaw, 0); cat.pose(t, p); }
  const START = V(0.52, DESK, -1.32);
  // a jump from a to b over d seconds (k 0..1), arc height h
  const hop = (a, b, k, h = 0.035) => a.clone().lerp(b, k).add(V(0, Math.sin(clamp(k) * Math.PI) * h, 0));

  const S = {
    "hook"(lt, s, t) {   // one inch tall, the cat's face leaning in, its pupils going wide
      room(t); screen(t, { typed: null }); tiny(t, START, Math.PI / 2 + 0.25, "up"); const tsaw = wordT("h01", /^saw/i) - s.t0, lean = ease(clamp(lt / 2.2));
      const cx = lerp(0.95, 0.85, lean), cz = -1.5; catAt(t, { x: cx, y: DESK - 0.04 * lean, z: cz, yaw: Math.atan2(START.x - cx, START.z - cz), pupil: lt > tsaw ? ease(clamp((lt - tsaw) / 0.4)) : 0, look: 0.2, tilt: -0.3 * lean });
      const k = ease(clamp(lt / s.dur)); aim(B.camera, V(lerp(0.47, 0.5, k), DESK + lerp(0.02, 0.025, k), lerp(-1.22, -1.25, k)), V(lerp(0.7, 0.68, k), DESK + lerp(0.19, 0.24, k), -1.47), lerp(66, 58, k)); hand(B.camera, 0.0008, t);
      return { set: B, fx: { vignette: 0.5 }, state: { slams: [{ text: "1 INCH TALL", t: s.t0 + 0.2, until: wordT("h01", /^cat/i) - 0.05, color: "#ffe14a", y: 1180, px: 120 }] } };
    },
    "rewind"(lt, s, t) {   // rewind; ten minutes earlier: SHRINK RAY, DO NOT PRESS
      room(t); catAt(t, { pupil: 0, look: 0 }); maya.root.visible = false;
      if (lt < s.lead) { screen(t); tiny(t, START, Math.PI / 2, "up"); aim(B.camera, V(0.47, DESK + 0.012, -1.28), V(0.68, DESK + 0.2, -1.47), 70); return { set: B, fx: { vignette: 0.5, rewind: 1, rewindText: "REWIND" } }; }
      normal(t); screen(t, { cursor: [700 - Math.sin(t) * 30, 420 + Math.cos(t * 0.7) * 20] }); catAt(t, { x: 0.95, z: -1.75, pupil: 0.1, look: 0.4 });
      const k = ease(clamp((lt - s.lead) / (s.dur - s.lead))); aim(B.camera, V(lerp(0.55, 0.42, k), lerp(1.55, 1.48, k), lerp(0.35, -0.05, k)), V(0, 1.2, -1.82), 40); hand(B.camera, 0.003, t);
      return { set: B, fx: { vignette: 0.5 }, state: { slams: [{ text: "10 MINUTES EARLIER", t: s.t0 + s.lead, until: wordT("n02", /^jay/i) + 0.6, color: "#ffffff", y: 520, px: 84 }] } };
    },
    "shrink"(lt, s, t) {   // the cursor creeps to the button; he presses it; a beam; he shrinks onto the desk
      room(t); catAt(t, { x: 0.95, z: -1.75, pupil: 0.1, look: 0.4 }); const tp = s.L("n03") + 0.5, kc = ease(clamp(lt / tp));
      screen(t, { cursor: [lerp(760, 530, kc), lerp(470, 345, kc)], pressed: lt > tp && lt < tp + 0.3 });
      if (lt < tp + 0.15) { normal(t); aim(B.camera, V(0.34, 1.32, -1.05), V(0.05, 1.18, -1.82), 34); hand(B.camera, 0.002, t); return { set: B, fx: { vignette: 0.55 } }; }
      const k = clamp((lt - tp - 0.15) / 0.8), sc = lerp(1, TINY, ease(k)); normal(t, "stand"); J.root.scale.setScalar(sc); J.root.position.copy(V(0, 0, -0.45).lerp(START, ease(k))); J.root.rotation.set(0, lerp(Math.PI, Math.PI / 2, k), 0);
      aim(B.camera, V(1.4, 1.35, 0.4), V(0.25, lerp(1.0, 0.82, k), -1.0), 44); hand(B.camera, 0.004, t);
      return { set: B, fx: { vignette: 0.5, flash: clamp(1 - (lt - tp - 0.15) / 0.35) * 0.9, chroma: clamp(1 - (lt - tp - 0.15) / 0.8) * 0.7 } };
    },
    "giant"(lt, s, t) {   // the desk is a city; UNDO; the keyboard across the desk; the cat is awake
      room(t); screen(t, { typed: "" }); const L5 = s.L("n05"), L6 = s.L("n06"), tAw = wordT("n06", /^awake/i) - s.t0;
      tiny(t, START, Math.PI / 2 + 0.6 + Math.sin(lt * 0.6) * 0.4, "up"); catAt(t, { x: 0.95, z: -1.75, pupil: lt > tAw ? 0.6 : 0, look: lt > tAw ? 0.6 : 0.3 });
      if (lt < L5) { const k = ease(clamp(lt / L5)); aim(B.camera, V(START.x + lerp(0.08, 0.05, k), DESK + lerp(0.01, 0.006, k), START.z + lerp(0.08, 0.06, k)), V(lerp(0.2, 0.0, k), DESK + lerp(0.2, 0.45, k), -1.82), 72); }
      else if (lt < L6) { const k = ease(clamp((lt - L5) / (L6 - L5))); aim(B.camera, V(START.x + 0.09, DESK + 0.025, START.z + 0.04), V(lerp(-0.1, -0.4, k), DESK + 0.02, -1.42), lerp(56, 40, k)); }
      else if (lt < tAw - 0.2) { aim(B.camera, V(START.x + 0.09, DESK + 0.025, START.z + 0.04), V(-0.4, DESK + 0.02, -1.42), 40); }
      else { const k = ease(clamp((lt - tAw + 0.2) / 1.0)); aim(B.camera, V(0.74 - k * 0.02, DESK + 0.24, -1.68), V(0.77, DESK + 0.24, -1.75), 40); }
      hand(B.camera, 0.0008, t);
      return { set: B, fx: { vignette: 0.5 }, state: { slams: [{ text: "THE SIZE OF A CITY", t: wordT("n04", /^city/i) - 0.4, until: s.t0 + L5 - 0.1, color: "#ffffff", y: 520, px: 96 }, { text: "TYPE: UNDO", t: wordT("n05", /^undo/i) - 0.2, until: s.t0 + L6 - 0.1, color: "#3dfff0", y: 520, px: 120 }, { text: "THE CAT IS AWAKE", t: s.t0 + tAw, color: "#ff8a3a", y: 1180, px: 96 }] } };
    },
    "run"(lt, s, t) {   // he runs across the desk; the paw slams down behind him
      room(t); screen(t, { typed: "" }); const L7 = s.L("n07"), T = s.dur, k = clamp(lt / T), to = V(-0.2, DESK, -1.34), p = START.clone().lerp(to, k);
      tiny(t, p, -Math.PI / 2, "run", t * 14); const sw = lt > 0.6 ? clamp((lt - 0.6) / 0.5) : 0, slam = sw >= 1 ? 1 : sw;
      catAt(t, { x: 0.75, z: -1.45, yaw: -Math.PI / 2 - 0.4, pupil: 1, swipe: Math.sin(slam * Math.PI), look: 0.2 });
      aim(B.camera, V(p.x + 0.05, DESK + 0.018, p.z + 0.06), V(p.x - 0.02, DESK + 0.012, p.z - 0.01), 62); hand(B.camera, 0.0012, t);
      return { set: B, fx: { vignette: 0.5, chroma: lt > 1.05 && lt < 1.35 ? 0.3 : 0 }, state: { slams: [{ text: "RUN.", t: s.t0 + L7, color: "#ff6a7a", y: 520, px: 160 }] } };
    },
    "keys"(lt, s, t) {   // U, N; the cat pounces; D, O; Enter with his whole body
      room(t); const T = (re, id) => wordT(id, re) - s.t0, tU = T(/^u\b/i, "n08"), tN = T(/^n\b/i, "n08"), tCat = T(/^jumped/i, "n09"), tD = T(/^d\b/i, "n10"), tO = T(/^o\b/i, "n10"), tE = T(/^enter/i, "n10");
      const seq = [[0, V(-0.2, DESK, -1.34)], [tU, kb.keyPos("U").add(V(0, 0.006, 0))], [tN, kb.keyPos("N").add(V(0, 0.006, 0))], [tD, kb.keyPos("D").add(V(0, 0.006, 0))], [tO, kb.keyPos("O").add(V(0, 0.006, 0))], [tE, kb.keyPos("ENTER").add(V(0, 0.006, 0))]];
      let p = seq[0][1].clone(), jumping = false; for (let i = 0; i < seq.length - 1; i++) { const [ta, a] = seq[i], [tb, b] = seq[i + 1]; if (lt >= ta) { const d = Math.min(0.5, tb - ta), k = clamp((lt - (tb - d)) / d); p = lt < tb - d ? a.clone() : hop(a, b, k, i === 4 ? 0.05 : 0.03); jumping = lt > tb - d && lt < tb; } }
      if (lt >= tE) p = seq[5][1].clone().add(V(0, -0.004, 0));
      tiny(t, p, -Math.PI / 2 + 0.3, jumping ? "jump" : "stand"); if (lt >= tE) { J.root.rotation.set(Math.PI / 2 - 0.2, -Math.PI / 2, 0); J.root.position.y = DESK + 0.03; }
      const typed = (lt > tU ? "U" : "") + (lt > tN ? "N" : "") + (lt > tD ? "D" : "") + (lt > tO ? "O" : ""); screen(t, { typed });
      kb.set({ U: lt > tU ? 1 : 0, N: lt > tN ? 1 : 0, D: lt > tD ? 1 : 0, O: lt > tO ? 1 : 0, ENTER: lt > tE ? 1 : 0 });
      const kp = clamp((lt - tCat + 0.2) / 0.7), catFrom = V(0.75, DESK, -1.45), catTo = V(-0.05, DESK, -1.6);
      catAt(t, { x: lerp(catFrom.x, catTo.x, ease(kp)), z: lerp(catFrom.z, catTo.z, kp), y: DESK + Math.sin(kp * Math.PI) * 0.12, yaw: -Math.PI / 2 - 0.4, pupil: 1, pounce: Math.sin(kp * Math.PI) });
      const c = J.root.position; if (lt > tCat - 0.2 && lt < tCat + 0.6) aim(B.camera, V(c.x + 0.02, DESK + 0.03, c.z + 0.12), V(c.x + 0.25, DESK + 0.12, c.z - 0.2), 64);
      else aim(B.camera, V(c.x + 0.07, DESK + 0.05, c.z + 0.09), V(c.x - 0.01, DESK + 0.012, c.z - 0.01), 52);
      hand(B.camera, 0.001, t);
      return { set: B, fx: { vignette: 0.5, flash: lt > tE ? clamp(1 - (lt - tE) / 0.3) * 0.6 : 0 }, state: { draw: (g) => { if (typed) { g.save(); g.fillStyle = "rgba(10,10,20,.78)"; rr(g, W / 2 - 230, 250, 460, 150, 30); g.fill(); g.font = "700 110px 'Chakra Petch', monospace"; g.textAlign = "center"; g.fillStyle = "#3dfff0"; g.fillText(typed, W / 2, 360); g.restore(); } },
        slams: [{ text: "ENTER!", t: s.t0 + tE, color: "#ffe14a", y: 1180, px: 160 }] } };
    },
    "back"(lt, s, t) {   // flash: normal size, standing by the desk; the cat on the keyboard, baffled
      room(t); screen(t, { typed: "UNDO" }); kb.set({}); J.root.scale.setScalar(1); J.root.position.set(0.7, 0, -0.75); J.root.rotation.set(0, 0.9, 0); pose(J, "stand", t, { pitch: 0.2, yaw: 0.3 });
      catAt(t, { x: -0.05, z: -1.6, yaw: -Math.PI / 2 + 1.2, pupil: 0.9, tilt: 0.4, look: 0.3 });
      const k = ease(clamp(lt / s.dur)); aim(B.camera, V(lerp(2.3, 2.1, k), lerp(1.55, 1.5, k), lerp(1.9, 1.6, k)), V(0.25, 1.05, -1.1), 50); hand(B.camera, 0.003, t);
      return { set: B, fx: { vignette: 0.45, flash: clamp(1 - lt / 0.35) * 0.9 }, state: { slams: [{ text: "SAFE.", t: wordT("n11", /^safe/i), color: "#5ee08a", y: 520, px: 150 }] } };
    },
    "twist"(lt, s, t) {   // a tiny voice from the keyboard: Maya, one inch tall, waving from the spacebar
      room(t); screen(t, { typed: "UNDO" }); J.root.scale.setScalar(1); J.root.position.set(0.35, 0, -0.85); J.root.rotation.set(0, Math.PI + 0.6, 0); pose(J, "stand", t, { pitch: 0.6, yaw: -0.2 });
      catAt(t, { x: 0.95, z: -1.75, pupil: 0.3 }); const sp = kb.keyPos("SPACE"), tm = wordT("n12", /^maya/i) - s.t0;
      maya.root.visible = true; maya.root.position.copy(sp).add(V(0.01, 0.006, 0)); maya.root.rotation.set(0, 0.3, 0); pose(maya, "stand", t, { pitch: -0.4 }); maya.J.shoulder1.rotation.set(-2.6, 0, 0.3); maya.J.elbow1.rotation.x = -0.4 + Math.sin(t * 9) * 0.3; maya.J["shoulder-1"].rotation.set(-2.6, 0, -0.3);
      if (lt < tm - 0.4) { const k = ease(clamp(lt / (tm - 0.4))); aim(B.camera, V(lerp(-1.0, -0.4, k), lerp(1.5, 0.95, k), lerp(-0.1, -1.1, k)), V(lerp(0.2, sp.x, k), lerp(1.2, DESK + 0.03, k), lerp(-0.9, sp.z, k)), lerp(50, 40, k)); }
      else { const k = ease(clamp((lt - tm + 0.4) / 1.5)); aim(B.camera, V(sp.x + lerp(0.12, 0.07, k), DESK + lerp(0.05, 0.03, k), sp.z + lerp(0.16, 0.1, k)), V(sp.x + 0.01, DESK + 0.03, sp.z), 40); }
      hand(B.camera, 0.0008, t);
      return { set: B, fx: { vignette: 0.5 }, state: { slams: [{ text: "MAYA?!", t: s.t0 + tm, until: s.t0 + s.L("e01") - 0.2, color: "#b98aff", y: 520, px: 160 }] } };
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
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["ADVENTURE", "#ffe14a"], ["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/adventure/i, /racing/i, /puzzles/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { B, cta };
  return route;
}
