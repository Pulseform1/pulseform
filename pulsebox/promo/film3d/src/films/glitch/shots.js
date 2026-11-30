// Glitch: half of Jay's house just disappeared, not broken, not burned, deleted (a cut sweeps through it; behind the
// cut, a black void with a green grid). The mailman walks by, then again, and again (same step, same wave, same
// smile). The wall says LOADING. A save point spins over the garage; he touches it; everything freezes; words in the
// sky: PLAYER ONE HAS LEFT THE GAME. The sky is a screen, and on the other side a kid holds a controller: the kid is
// Jay. Which one is the real one?
import * as THREE from "three";
import { createDriveway } from "../../sets/driveway.js";
import { createBedroom } from "../../sets/bedroom.js";
import { makeController } from "../../sets/scifi.js";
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
function outlined(g, text, x, y, px, fill, stroke = "#1a1a2a", lw = px * 0.14) { g.font = LG(px); g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y); }
// tear the finished frame: shift a few horizontal bands sideways, with an RGB fringe
function tear(g, amt, seed) { if (amt <= 0) return; for (let i = 0; i < 7; i++) { const r = Math.abs(Math.sin(seed * 12.9 + i * 78.2)), y = Math.floor(r * H), h = 20 + Math.floor(Math.abs(Math.sin(seed * 3.1 + i)) * 90), dx = (Math.sin(seed * 7 + i * 3) * 120) * amt; g.drawImage(g.canvas, 0, y, W, h, dx, y, W, h); g.fillStyle = `rgba(${i % 2 ? "0,255,120" : "255,0,200"},${0.12 * amt})`; g.fillRect(0, y, W, h); } }

export function makeShots(renderer, tl) {
  renderer.localClippingEnabled = true;
  const D = createDriveway({ day: true }), B = createBedroom({ lamp: true }), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  D.maya.root.visible = false; D.ball.visible = false; B.phone.visible = false;
  // the deletion: a plane that keeps x < cut on everything that belongs to the house; behind it, the void
  const keep = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 99), gone = new THREE.Plane(new THREE.Vector3(1, 0, 0), -99);
  D.scene.updateMatrixWorld(true);
  D.scene.traverse((o) => { if (!o.isMesh || !o.material) return; const p = o.getWorldPosition(V(0, 0, 0)); if (p.z < -4.6 && p.z > -14 && Math.abs(p.x - 2.5) < 8 && p.y > 0.05) { o.material = o.material.clone(); o.material.clippingPlanes = [keep]; o.material.clipShadows = true; } });
  const gridT = (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d"); g.fillStyle = "#020406"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#1aff7a"; g.lineWidth = 3; for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 3); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const voidBox = new THREE.Mesh(new THREE.BoxGeometry(14.4, 8.2, 8.4), new THREE.MeshBasicMaterial({ map: gridT, clippingPlanes: [gone], side: THREE.DoubleSide })); voidBox.position.set(2.5, 4.05, -9.05); D.scene.add(voidBox);
  const bits = []; for (let i = 0; i < 70; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: [0x1aff7a, 0xff2ad0, 0x2ad0ff, 0xffffff][i % 4] })); D.scene.add(b); bits.push({ b, y: (i * 0.137) % 1, z: (i * 0.291) % 1 }); }
  function cut(c, t) { keep.constant = c; gone.constant = -c; const on = c < 9.6; bits.forEach((q, i) => { q.b.visible = on && Math.sin(t * 20 + i * 3) > -0.2; q.b.position.set(c + Math.sin(t * 13 + i) * 0.3, 0.2 + q.y * 7.6, -13 + q.z * 8); }); voidBox.visible = c < 9.6; }
  // Jay on the driveway; the mailman on the loop
  const J = D.jay, mail = makeJay({ variant: "guard" }); D.scene.add(mail.root);
  mail.root.traverse((o) => { if (o.isMesh && o.material?.color?.getHex() === 0x1f2b48) { o.material = o.material.clone(); o.material.color.set(0x5a7aa8); } });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.14), new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 0.8 })); bag.position.set(0.3, 0.95, 0); mail.root.add(bag);
  const LOOP = 2.6;
  function mailman(t, lt, { frozen = null } = {}) { const tt = frozen ?? lt, k = (tt % LOOP) / LOOP, x = lerp(-4.5, 4.5, k); mail.root.visible = true; mail.root.position.set(x, 0, 11.2); mail.root.rotation.set(0, Math.PI / 2, 0); pose(mail, "walk", t, { phase: k * 18, yaw: -1.2, pitch: 0 });
    if (k > 0.42 && k < 0.62) { const w = Math.sin((k - 0.42) / 0.2 * Math.PI); mail.J["shoulder-1"].rotation.set(-2.6 * w, 0, -0.4 * w); mail.J["elbow-1"].rotation.x = -0.6; } return k; }
  function jayAt(t, mode = "stand", at = V(-1.2, 0, 4.5), yaw = Math.PI) { J.root.visible = true; J.root.position.copy(at); J.root.rotation.set(0, yaw, 0); if (mode === "jump") pose(J, "jump", t); else if (mode === "reach") { pose(J, "stand", t, { pitch: -0.3 }); J.J.shoulder1.rotation.set(-1.6, 0, 0.2); J.J.elbow1.rotation.x = -0.1; } else pose(J, "stand", t, { pitch: mode === "up" ? -0.75 : 0, yaw: mode === "street" ? -0.6 : 0 }); }
  // the LOADING sign on the wall
  const loadC = document.createElement("canvas"); loadC.width = 512; loadC.height = 256; const loadT = new THREE.CanvasTexture(loadC); loadT.colorSpace = THREE.SRGBColorSpace;
  const loadSign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshBasicMaterial({ map: loadT, transparent: true })); loadSign.position.set(-2.9, 1.6, -4.98); D.scene.add(loadSign);
  function loading(t, a) { const g = loadC.getContext("2d"); g.clearRect(0, 0, 512, 256); g.globalAlpha = a; g.fillStyle = "rgba(0,0,0,.8)"; rr(g, 8, 8, 496, 240, 24); g.fill(); g.fillStyle = "#1aff7a"; g.font = "700 64px 'Chakra Petch', monospace"; g.textAlign = "center"; g.fillText("LOADING", 256, 110); g.strokeStyle = "#1aff7a"; g.lineWidth = 6; g.strokeRect(60, 150, 392, 46); g.fillRect(66, 156, 380 * ((t * 0.37) % 1), 34); loadT.needsUpdate = true; loadSign.visible = a > 0; }
  // the save point: a spinning crystal over the garage
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshStandardMaterial({ color: 0x1aff7a, emissive: 0x1aff7a, emissiveIntensity: 1.2, metalness: 0.3, roughness: 0.2, transparent: true, opacity: 0.9 })); crystal.position.set(-0.2, 5.0, -4.6); D.scene.add(crystal);
  const crystalL = new THREE.PointLight(0x1aff7a, 4, 8, 1.6); crystal.add(crystalL);
  // the twist: the driveway on a monitor in a bedroom; a kid with a controller, and the kid is Jay
  const monRT = new THREE.WebGLRenderTarget(1100, 688, { samples: 0 }); monRT.texture.colorSpace = THREE.SRGBColorSpace;
  const monCam = new THREE.PerspectiveCamera(50, 1100 / 688, 0.05, 300);
  function renderMonitor() { const old = renderer.getRenderTarget(), ex = renderer.toneMappingExposure; aim(monCam, V(-1.2, 2.2, 9.5), V(-0.6, 2.2, -2), 50); monCam.aspect = 1100 / 688; monCam.updateProjectionMatrix(); renderer.setRenderTarget(monRT); renderer.toneMappingExposure = 1; renderer.render(D.scene, monCam); renderer.setRenderTarget(old); renderer.toneMappingExposure = ex; }
  const pad = makeController(); B.scene.add(pad.group);
  function kid(t, turn = 0) { const K = B.jay; K.root.position.set(0, 0, -0.45); K.root.rotation.set(0, Math.PI, 0); pose(K, "sit", t, { lean: 0.15 }); for (const sd of [-1, 1]) { K.J["shoulder" + sd].rotation.set(-1.15, 0, 0.1 * sd); K.J["elbow" + sd].rotation.x = -1.3; }
    K.J.head.rotation.y = -turn * 0.6; K.J.neck.rotation.y = -turn * 0.25; K.root.updateMatrixWorld(true); const h = K.J.hand1.getWorldPosition(V(0, 0, 0)).lerp(K.J["hand-1"].getWorldPosition(V(0, 0, 0)), 0.5); pad.group.position.copy(h).add(V(0, 0.03, 0)); pad.group.rotation.set(-0.3, Math.PI, 0); pad.set(t, { glow: 0.6 }); }
  const street = (k, t) => { aim(D.camera, V(lerp(5.5, 4.5, k), lerp(1.7, 1.8, k), lerp(14, 12.5, k)), V(1.5, 3.0, -8), 50); hand(D.camera, 0.006, t); };

  const S = {
    "hook"(lt, s, t) {   // the cut sweeps through the house: deleted
      D.update(t, {}); mail.root.visible = false; loading(t, 0); crystal.visible = false; jayAt(t, "stand", V(-1.2, 0, 4.5)); J.J.head.rotation.x = -0.2;
      const k = ease(clamp((lt - 0.25) / 1.1)), c = lerp(10, 2.6, k) + (lt > 1.35 ? Math.sin(t * 40) * 0.05 : 0); cut(c, t);
      const kk = ease(clamp(lt / s.dur)); street(kk, t); if (lt < 1.6) D.camera.position.x += Math.sin(t * 50) * 0.04 * clamp(lt - 0.2);
      const tg = wordT("n01", /^gone/i);
      return { set: D, fx: { vignette: 0.35 }, state: { draw: (g) => tear(g, lt < 1.5 ? 1 : (Math.sin(t * 5) > 0.92 ? 0.6 : 0), Math.floor(t * 12)), slams: [{ text: "DELETED", t: wordT("n01", /^deleted/i), color: "#1aff7a", y: 520, px: 150 }, { text: "GONE.", t: tg, until: wordT("n01", /^like/i) - 0.05, color: "#ffffff", y: 520, px: 160 }] } };
    },
    "loop"(lt, s, t) {   // the mailman walks by... again... again; same wave, same smile
      D.update(t, {}); cut(2.6 + Math.sin(t * 40) * 0.03, t); loading(t, 0); crystal.visible = false; const k = mailman(t, lt + 0.4); const n = Math.floor((lt + 0.4) / LOOP) + 1;
      jayAt(t, "street", V(-2.6, 0, 4.2), 0.35); const L3 = s.L("n03");
      if (lt < L3) { aim(D.camera, V(-0.8, 1.7, 0.5), V(0, 1.2, 11.2), 62); }
      else { const m = mail.root.position; aim(D.camera, V(m.x + 0.4, 1.75, m.z - 1.5), V(m.x, 1.75, m.z), 34); }
      hand(D.camera, 0.004, t); const snap = (lt + 0.4) % LOOP < 0.12;
      return { set: D, fx: { vignette: 0.35 }, state: { draw: (g) => { tear(g, snap ? 1 : 0, Math.floor(t * 12)); if (lt > 0.5) { g.save(); g.fillStyle = "rgba(0,0,0,.6)"; rr(g, W - 330, 250, 270, 120, 26); g.fill(); g.font = "700 72px 'Chakra Petch', monospace"; g.textAlign = "center"; g.fillStyle = "#1aff7a"; g.fillText(`x${n}`, W - 195, 335); g.restore(); } } } };
    },
    "wall"(lt, s, t) {   // he touches the wall: LOADING
      D.update(t, {}); cut(2.6, t); mail.root.visible = false; crystal.visible = false; const tl2 = wordT("n04", /^loading/i) - s.t0; loading(t, lt > tl2 - 0.4 ? 1 : 0);
      jayAt(t, "reach", V(-3.75, 0, -4.25), Math.PI + 0.5); const k = ease(clamp(lt / s.dur)); aim(D.camera, V(lerp(-0.9, -1.3, k), lerp(1.75, 1.7, k), lerp(-1.6, -2.1, k)), V(-3.1, 1.45, -4.9), 48); hand(D.camera, 0.003, t);
      return { set: D, fx: { vignette: 0.4 }, state: { draw: (g) => tear(g, lt > tl2 - 0.4 && lt < tl2 - 0.1 ? 0.8 : 0, Math.floor(t * 12)) } };
    },
    "save"(lt, s, t) {   // he looks for a save point; there it is, spinning over the garage; he touches it; freeze
      const L6 = s.L("n06"), L7 = s.L("n07"), tTouch = wordT("n07", /^touched/i) - s.t0, frozen = lt > tTouch + 0.2;
      D.update(frozen ? 0 : t, {}); cut(2.6, t); loading(t, 0); mail.root.visible = false; crystal.visible = lt > L6 - 0.3; crystal.rotation.y = (frozen ? tTouch : lt) * 2.2; crystal.position.y = 5.0 + Math.sin((frozen ? tTouch : lt) * 2) * 0.12;
      if (lt < L6) { jayAt(t, "stand", V(-0.5, 0, 2), Math.PI + Math.sin(lt * 1.2) * 0.8); aim(D.camera, V(2.8, 1.6, 6.5), V(-0.5, 1.4, 1), 48); }
      else if (lt < tTouch - 0.6) { jayAt(t, "up", V(-0.4, 0, -2.6), Math.PI); const k = ease(clamp((lt - L6) / 1.5)); aim(D.camera, V(lerp(2.5, 1.5, k), lerp(1.4, 1.2, k), lerp(3.5, 2.5, k)), V(-0.2, lerp(3, 4.8, k), -4.6), 50); }
      else { const kj = clamp((lt - tTouch + 0.6) / 0.6); jayAt(t, "jump", V(-0.25, Math.sin(kj * Math.PI * 0.5) * 3.4, -4.1), Math.PI); if (frozen) J.root.position.y = 3.4; aim(D.camera, V(2.4, 2.8, 1.2), V(-0.2, 4.3, -4.4), 50); }
      hand(D.camera, frozen ? 0 : 0.004, t);
      return { set: D, fx: { vignette: 0.4, gray: frozen ? 0.7 : 0, flash: lt > tTouch + 0.2 ? clamp(1 - (lt - tTouch - 0.2) / 0.3) * 0.5 : 0 }, state: { slams: [{ text: "SAVE POINT", t: s.t0 + L6 + 0.3, until: s.t0 + L7 - 0.1, color: "#1aff7a", y: 1180, px: 120 }, ...(frozen ? [{ text: "FROZEN", t: s.t0 + tTouch + 0.2, color: "#ffffff", y: 520, px: 130 }] : [])] } };
    },
    "sky"(lt, s, t) {   // PLAYER ONE HAS LEFT THE GAME, across the sky
      D.update(0, {}); cut(2.6, 0); loading(0, 0); crystal.visible = true; jayAt(0, "up", V(-0.4, 0, 1.5), Math.PI); J.J.head.rotation.x = -0.75;
      const k = ease(clamp(lt / s.dur)); aim(D.camera, V(lerp(0.8, 0.6, k), lerp(0.7, 0.5, k), lerp(4.6, 4.2, k)), V(-0.3, lerp(6, 14, k), -12), 58);
      const L = s.L("n08"), words = ["PLAYER", "ONE", "HAS", "LEFT", "THE", "GAME."];
      return { set: D, fx: { vignette: 0.45, gray: 0.7 }, state: { draw: (g) => { const n = Math.min(6, Math.floor((lt - L + 0.1) / 0.28) + 1); if (lt > L - 0.1) { g.save(); g.font = "700 104px 'Chakra Petch', monospace"; g.textAlign = "center"; g.shadowColor = "#1aff7a"; g.shadowBlur = 30; g.fillStyle = "#e8fff0"; const lines = [words.slice(0, 2).join(" "), words.slice(2, 4).join(" "), words.slice(4).join(" ")]; let shown = 0; lines.forEach((ln, i) => { const ws = ln.split(" "), vis = ws.slice(0, Math.max(0, n - shown)).join(" "); shown += ws.length; if (vis) g.fillText(vis, W / 2, 400 + i * 140); }); g.restore(); } tear(g, Math.sin(t * 9) > 0.85 ? 0.5 : 0, Math.floor(t * 12)); } } };
    },
    "outside"(lt, s, t) {   // the sky is a screen; behind it a kid with a controller; the kid is Jay; which one is real?
      D.update(0, {}); cut(2.6, 0); crystal.visible = true; jayAt(0, "up", V(-0.4, 0, 1.5), Math.PI); renderMonitor();
      B.update(t, { screenTex: monRT.texture, lampOn: 0.6, led: 1, room: 0.7 }); const L10 = s.L("n10"), L11 = s.L("n11"), tk = wordT("n09", /^kid/i) - s.t0;
      const turn = lt > L11 + 0.3 ? ease(clamp((lt - L11 - 0.3) / 1.0)) : 0; kid(t, turn);
      if (lt < tk) { const k = ease(clamp(lt / tk)); aim(B.camera, V(0, 1.2, lerp(-1.62, -0.75, k)), V(0, 1.2, -1.82), lerp(28, 46, k)); }
      else if (lt < L10) { const k = ease(clamp((lt - tk) / (L10 - tk))); aim(B.camera, V(lerp(0, 1.4, k), lerp(1.2, 1.5, k), lerp(-0.75, 0.9, k)), V(0, lerp(1.2, 1.05, k), lerp(-1.82, -0.9, k)), lerp(46, 44, k)); }
      else { const k = ease(clamp((lt - L10) / 1.4)); aim(B.camera, V(lerp(1.1, 0.85, k), lerp(1.45, 1.4, k), lerp(-1.45, -1.55, k)), V(0, 1.25, -0.6), lerp(46, 40, k)); }
      hand(B.camera, 0.003, t);
      return { set: B, fx: { vignette: 0.5, chroma: lt < 0.4 ? 0.25 : 0 }, state: { draw: (g) => tear(g, lt < 0.35 ? 1 : 0, Math.floor(t * 12)), slams: [{ text: "THE KID WAS JAY.", t: s.t0 + L10, until: s.t0 + L11 - 0.1, color: "#ffffff", y: 520, px: 100 }, { text: "WHICH ONE IS REAL?", t: s.t0 + L11, until: s.t0 + s.L("e01") - 0.2, color: "#1aff7a", y: 520, px: 90 }] } };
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
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["MYSTERY", "#1aff7a"], ["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/mystery/i, /racing/i, /puzzles/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { D, B, cta };
  return route;
}
