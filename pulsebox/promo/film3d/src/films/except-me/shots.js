// Except Me: Jay, in his own voice, cocky. "In this town, everyone sucks at video games." (the street at night, every
// window a GAME OVER) "Except for me." His neighbor rage-quits Block Blast twice in a minute; his uncle points the
// controller at the TV like a remote; Maya jumps off the couch when her car jumps. "Me? I've been grinding Pulsebox."
// The beat drops: four bars, one per game, every cut on the beat (Hyperlane drift, Block Blast triple, Flop Hoops
// swish, Key Rush 100 WPM). "So if you think you're better than me... prove it."
import * as THREE from "three";
import { createOutside } from "../../sets/outside.js";
import { createBedroom } from "../../sets/bedroom.js";
import { createLivingroom } from "../../sets/livingroom.js";
import { createHyperlane } from "../../sets/hyperlane.js";
import { makeController } from "../../sets/scifi.js";
import { createCta } from "../../sets/cta.js";
import { makeJay, pose } from "../../jay.js";
import { labelTexture } from "../../textures.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const back = (k) => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920, BEAT = 60 / 92;
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LG = (px) => `400 ${px}px 'Luckiest Guy', sans-serif`;
function outlined(g, text, x, y, px, fill, stroke = "#1a1a2a", lw = px * 0.14) { g.font = LG(px); g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y); }
const canvasTex = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { c, g: c.getContext("2d"), t }; };

// ---- the mini games, in 2D (full screen during the bars)
function blockBlast(g, w, h, t, k) {   // a board; three rows clear at k = 0.5
  g.fillStyle = "#1a1438"; g.fillRect(0, 0, w, h); const N = 8, s = Math.min(w, h * 0.9) * 0.1, x0 = w / 2 - s * 4, y0 = h * 0.28, cols = ["#3d7aff", "#ff4a8a", "#ffb23d", "#3dd87a", "#b47bff", "#3dd8e8"];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const full = r >= 3 && r <= 5, filled = full ? k < 0.5 : (r * 7 + c * 3) % 5 > 1; const x = x0 + c * s, y = y0 + r * s; g.fillStyle = "rgba(255,255,255,.06)"; rr(g, x + 3, y + 3, s - 6, s - 6, 8); g.fill(); if (filled) { g.fillStyle = cols[(r + c * 2) % 6]; rr(g, x + 5, y + 5, s - 10, s - 10, 8); g.fill(); } }
  if (k > 0.5 && k < 0.8) { g.fillStyle = `rgba(255,255,255,${(0.8 - k) * 3})`; g.fillRect(x0, y0 + 3 * s, s * 8, s * 3); }
  g.font = LG(s * 0.9); g.textAlign = "center"; g.fillStyle = "#ffe14a"; g.fillText("BLOCK BLAST", w / 2, y0 - s * 0.8); if (k > 0.5) { g.save(); g.translate(w / 2, y0 + s * 9.6); const kk = back(clamp((k - 0.5) / 0.15)); g.scale(kk, kk); outlined(g, "TRIPLE!", 0, 0, s * 1.3, "#5ee08a"); g.restore(); }
}
function flopHoops(g, w, h, t, k) {   // a floppy player at the top of the jump; the ball arcs in
  const sk = g.createLinearGradient(0, 0, 0, h); sk.addColorStop(0, "#3a8aff"); sk.addColorStop(1, "#9ad8ff"); g.fillStyle = sk; g.fillRect(0, 0, w, h); const fl = h * 0.74; g.fillStyle = "#d89a5a"; g.fillRect(0, fl, w, h - fl);
  const hx = w * 0.78, hy = h * 0.36; g.fillStyle = "#fff"; g.fillRect(hx + w * 0.06, hy - h * 0.1, w * 0.014, h * 0.16); g.strokeStyle = "#ff5a1a"; g.lineWidth = w * 0.01; g.beginPath(); g.moveTo(hx - w * 0.06, hy); g.lineTo(hx + w * 0.06, hy); g.stroke();
  const px = w * 0.3, j = Math.sin(clamp(k * 1.6) * Math.PI), py = fl - j * h * 0.18; g.strokeStyle = "#ff3d8a"; g.lineWidth = w * 0.05; g.lineCap = "round"; g.beginPath(); g.moveTo(px, py - h * 0.06); g.lineTo(px, py - h * 0.16); g.stroke();
  g.strokeStyle = "#2a3a8a"; g.lineWidth = w * 0.022; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(px, py - h * 0.06); g.lineTo(px + s * w * 0.04 + Math.sin(t * 9 + s) * 10, py); g.stroke(); }
  g.fillStyle = "#f2c09a"; g.beginPath(); g.arc(px, py - h * 0.19, w * 0.04, 0, 7); g.fill();
  const r = clamp((k - 0.3) / 0.5), bx = lerp(px, hx, r), by = lerp(py - h * 0.24, hy, r) - Math.sin(r * Math.PI) * h * 0.2; g.fillStyle = "#e8742a"; g.beginPath(); g.arc(bx, by + (r >= 1 ? (k - 0.8) * h * 0.4 : 0), w * 0.028, 0, 7); g.fill();
  g.font = LG(w * 0.08); g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText("FLOP HOOPS", w / 2, h * 0.14); if (k > 0.8) outlined(g, "SWISH!", w / 2, h * 0.58, w * 0.13, "#5ee08a");
}
function keyRush(g, w, h, t, k) {   // words exploding against a starfield, WPM climbing to 100
  g.fillStyle = "#07081a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect((i * 263) % w, (i * 131 + t * 300) % h, 3, 6); }
  const words = ["drift", "gift", "swish", "combo", "laser"]; words.forEach((wd, i) => { const age = (k * 5 - i), x = w * (0.2 + (i * 0.37) % 0.6), y = h * 0.3 + i * h * 0.08; if (age < 0) { g.font = "700 64px 'Chakra Petch', monospace"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(wd, x, y); } else if (age < 0.6) { for (let p = 0; p < 12; p++) { const a = p / 12 * 7; g.fillStyle = `rgba(255,${180 + p * 5},60,${1 - age / 0.6})`; g.beginPath(); g.arc(x + Math.cos(a) * age * 200, y + Math.sin(a) * age * 200, 8, 0, 7); g.fill(); } } });
  g.fillStyle = "#6ae0ff"; g.beginPath(); g.moveTo(w / 2, h * 0.8); g.lineTo(w / 2 + 50, h * 0.86); g.lineTo(w / 2 - 50, h * 0.86); g.fill();
  g.font = LG(w * 0.08); g.textAlign = "center"; g.fillStyle = "#6ae0ff"; g.fillText("KEY RUSH", w / 2, h * 0.14); outlined(g, `${Math.round(lerp(40, 100, clamp(k * 1.3)))} WPM`, w / 2, h * 0.66, w * 0.12, "#ffe14a");
}
// a failing screen for the TV / the town's windows
function fail(g, w, h, t, kind) { g.fillStyle = "#14060a"; g.fillRect(0, 0, w, h); g.font = `700 ${Math.round(h * 0.2)}px 'Chakra Petch', sans-serif`; g.textAlign = "center"; g.fillStyle = Math.floor(t * 3) % 2 ? "#ff3a4a" : "#ff8a8a"; g.fillText(kind || "GAME OVER", w / 2, h * 0.58); }

export function makeShots(renderer, tl) {
  const O = createOutside(), B = createBedroom({ lamp: true }), R = createLivingroom(), hl = createHyperlane(), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const plain = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(40, W / H, 0.1, 10), bloom: { strength: 0, radius: 0, threshold: 1 } };
  B.phone.visible = false; hl.key.visible = false;
  const fill = new THREE.PointLight(0xffe2c4, 0, 5, 1.4); fill.position.set(1.3, 1.9, 1.1); B.scene.add(fill); O.scene.add(new THREE.HemisphereLight(0x8090c8, 0x202030, 0.9));
  // the town: every window shows GAME OVER
  const go = canvasTex(256, 256); fail(go.g, 256, 256, 0, "GAME OVER"); go.t.needsUpdate = true; const goM = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: go.t, emissiveIntensity: 2.2 });
  O.scene.traverse((o) => { if (o.isMesh && o.geometry.type === "PlaneGeometry" && o.material?.emissive && Math.abs(o.geometry.parameters.width - 1.35) < 0.1) o.material = goM; });
  // the living room TV: a screen in front of the set's TV (it faces -x)
  const tvC = canvasTex(640, 384); const tvScr = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.7), new THREE.MeshBasicMaterial({ map: tvC.t })); tvScr.position.set(2.91, 0.95, 0.9); tvScr.rotation.y = -Math.PI / 2; R.scene.add(tvScr);
  const tvLight = new THREE.PointLight(0x9ab8ff, 2.5, 5, 1.5); tvLight.position.set(2.4, 1.0, 0.9); R.scene.add(tvLight);
  const neighbor = makeJay({ variant: "guard" }), maya = R.scene.children.includes ? makeJay({ variant: "maya" }) : null; R.scene.add(neighbor.root, maya.root); const G = R.gramps;
  const pad = makeController(); R.scene.add(pad.group); const flying = makeController(); R.scene.add(flying.group);
  // Jay's room: the monitor shows whatever the beat is on
  const mon = canvasTex(1024, 640); const jayPad = makeController(); B.scene.add(jayPad.group);
  // the race (Hyperlane) for the first bar
  hl.rival.traverse((o) => { if (o.isMesh && o.material?.isMeshPhysicalMaterial) { o.material = o.material.clone(); o.material.color.set(0x4a4a58); } });
  const tag = (text, col) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(text, { w: 1024, h: 200, px: 120, color: col }), transparent: true, depthWrite: false })); s.scale.set(3.2, 0.62, 1); s.position.y = 1.9; return s; }; hl.jayCar.add(tag("JAY", "#ffb07a"));
  function holdPad(rig, p, t) { rig.root.updateMatrixWorld(true); const h = rig.J.hand1.getWorldPosition(V(0, 0, 0)).lerp(rig.J["hand-1"].getWorldPosition(V(0, 0, 0)), 0.5); p.group.position.copy(h).add(V(0, 0.03, 0)); p.group.rotation.set(-0.4, rig.root.rotation.y, 0); p.set(t, { glow: 0.4 }); }
  const armsOut = (rig) => { for (const s of [-1, 1]) { rig.J["shoulder" + s].rotation.set(-1.15, 0, 0.1 * s); rig.J["elbow" + s].rotation.x = -1.25; } };
  const hide = () => { neighbor.root.visible = false; maya.root.visible = false; G.root.visible = false; R.jay.root.visible = false; pad.group.visible = false; flying.group.visible = false; };
  function smug(t, mode = "cross") {   // Jay in his room: arms crossed, or pointing at you
    const J = B.jay; J.root.position.set(0.4, 0, -0.2); J.root.rotation.set(0, 0.35, 0); pose(J, "stand", t, { pitch: 0.05, yaw: -0.2 }); jayPad.group.visible = false;
    if (mode === "cross") for (const s of [-1, 1]) { J.J["shoulder" + s].rotation.set(-1.35, 0, -0.55 * s); J.J["elbow" + s].rotation.x = -2.1; }
    if (mode === "point") { J.J.shoulder1.rotation.set(-1.55, 0, 0.05); J.J.elbow1.rotation.x = -0.05; J.J["shoulder-1"].rotation.set(0, 0, -0.2); }
    if (mode === "shrug") for (const s of [-1, 1]) { J.J["shoulder" + s].rotation.set(-0.4, 0, 0.9 * s); J.J["elbow" + s].rotation.x = -1.6; }
    J.root.position.y = Math.abs(Math.sin(t * Math.PI / BEAT)) * 0.02;
  }
  const beatPulse = (t) => 1 + Math.pow(Math.max(0, Math.cos((t % BEAT) / BEAT * Math.PI)), 8) * 0.04;

  const S = {
    "town"(lt, s, t) {   // the street at night: every window GAME OVER
      O.update(t, { flicker: false }); const k = ease(clamp(lt / s.dur)); aim(O.camera, V(lerp(-6, -2, k), lerp(4.5, 3.6, k), lerp(9, 6.5, k)), V(lerp(-8, 1, k), 3.4, -11), 56); hand(O.camera, 0.01, t);
      return { set: O, fx: { vignette: 0.45 }, state: { slams: [{ text: "EVERYONE", t: wordT("j01", /^everyone/i), until: wordT("j01", /^sucks/i) - 0.05, color: "#ffffff", y: 520, px: 140 }, { text: "SUCKS.", t: wordT("j01", /^sucks/i), color: "#ff4a5a", y: 520, px: 170 }] } };
    },
    "me"(lt, s, t) {   // "Except for me." Jay, arms crossed, lit by his monitor
      B.update(t, { lampOn: 1, led: 1, room: 1 }); fill.intensity = 7; smug(t, "cross"); const k = ease(clamp(lt / s.dur)); aim(B.camera, V(lerp(1.3, 1.05, k), lerp(1.35, 1.4, k), lerp(1.2, 0.9, k)), V(0.4, 1.4, -0.2), 40); hand(B.camera, 0.003, t);
      return { set: B, fx: { vignette: 0.5 }, state: { slams: [{ text: "EXCEPT ME.", t: s.t0 + s.lead + 0.1, color: "#ffe14a", y: 520, px: 150 }] } };
    },
    "fails"(lt, s, t) {   // the neighbor rage-quits; the uncle and the remote; Maya jumps
      R.update(t, { lampOn: 1, glow: 0.5 }); hide(); const L4 = s.L("j04"), L5 = s.L("j05");
      if (lt < L4) {   // the neighbor: GAME OVER, again, the controller flies
        const n = lt < L4 * 0.5 ? 1 : 2, thr = (lt % (L4 * 0.5)) / (L4 * 0.5); fail(tvC.g, 640, 384, t, "GAME OVER"); tvC.t.needsUpdate = true;
        neighbor.root.visible = true; neighbor.root.position.set(1.3, 0, 0.9); neighbor.root.rotation.set(0, Math.PI / 2, 0); pose(neighbor, "stand", t, { pitch: 0.1 }); armsOut(neighbor);
        if (thr > 0.55) { neighbor.J.shoulder1.rotation.set(-2.8, 0, 0.3); neighbor.J.elbow1.rotation.x = -0.2; const q = (thr - 0.55) / 0.45; flying.group.visible = true; flying.group.position.set(lerp(1.6, 2.7, q), 1.3 + Math.sin(q * Math.PI) * 0.6, 0.9 + q * 0.3); flying.group.rotation.set(q * 9, q * 7, 0); flying.set(t, { glow: 0.3 }); }
        else { pad.group.visible = true; holdPad(neighbor, pad, t); }
        aim(R.camera, V(2.8, 1.5, 3.0), V(1.2, 1.15, 0.8), 52); hand(R.camera, 0.004, t);
        return { set: R, fx: { vignette: 0.45, red: thr > 0.55 ? 0.12 : 0 }, state: { draw: (g) => { g.save(); g.fillStyle = "rgba(0,0,0,.6)"; rr(g, 60, 250, 360, 120, 24); g.fill(); g.font = "700 60px 'Chakra Petch', monospace"; g.textAlign = "left"; g.fillStyle = "#ff6a7a"; g.fillText(`RAGE x${n}`, 90, 330); g.textAlign = "right"; g.fillStyle = "#fff"; g.fillText(`0:${String(Math.min(59, Math.round(lt / L4 * 58))).padStart(2, "0")}`, W - 90, 330); g.restore(); } } };
      }
      if (lt < L5) {   // the uncle: pointing the controller at the TV like a remote
        const ch = 3 + Math.floor((lt - L4) / 0.6); tvC.g.fillStyle = "#0a1018"; tvC.g.fillRect(0, 0, 640, 384); tvC.g.font = "700 90px 'Chakra Petch', monospace"; tvC.g.fillStyle = "#3dff7a"; tvC.g.textAlign = "right"; tvC.g.fillText(`CH ${ch}`, 600, 110); tvC.t.needsUpdate = true;
        G.root.visible = true; G.root.position.set(1.0, 0, 0.9); G.root.rotation.set(0, Math.PI / 2, 0); pose(G, "stand", t, { pitch: 0 }); G.J.shoulder1.rotation.set(-1.55, 0, 0.1); G.J.elbow1.rotation.x = -0.05; G.root.updateMatrixWorld(true);
        pad.group.visible = true; pad.group.position.copy(G.J.hand1.getWorldPosition(V(0, 0, 0))).add(V(0.06, 0.02, 0)); pad.group.rotation.set(0, Math.PI / 2, Math.PI / 2); pad.set(t, { glow: 0.3, press: (lt % 0.6) });
        aim(R.camera, V(2.8, 1.5, 3.0), V(1.1, 1.2, 0.8), 52); hand(R.camera, 0.004, t);
        return { set: R, fx: { vignette: 0.45 }, state: { slams: [{ text: "IT'S NOT A REMOTE", t: wordT("j04", /^remote/i), color: "#ffe14a", y: 520, px: 96 }] } };
      }
      // Maya: her car jumps, she jumps off the floor
      const hj = clamp((lt - L5 - wordT("j05", /^jumps$/i) + s.t0 + L5) / 0.7); tvC.g.fillStyle = "#3a2a6a"; tvC.g.fillRect(0, 0, 640, 384); tvC.g.fillStyle = "#ff3df0"; tvC.g.fillRect(0, 300, 640, 84); tvC.g.fillStyle = "#ff7a1a"; const cy = 260 - Math.sin(clamp((lt - L5) / 1.5) * Math.PI) * 120; tvC.g.fillRect(260, cy, 120, 40); tvC.t.needsUpdate = true;
      maya.root.visible = true; maya.root.position.set(1.2, Math.sin(clamp((lt - L5 - 0.6) / 0.6) * Math.PI) * 0.45, 0.9); maya.root.rotation.set(0, Math.PI / 2, 0); pose(maya, lt > L5 + 0.6 && lt < L5 + 1.2 ? "jump" : "stand", t, { pitch: 0 }); if (!(lt > L5 + 0.6 && lt < L5 + 1.2)) armsOut(maya); pad.group.visible = true; holdPad(maya, pad, t); void hj;
      aim(R.camera, V(2.8, 1.45, 3.1), V(1.2, 1.2, 0.8), 54); hand(R.camera, 0.004, t);
      return { set: R, fx: { vignette: 0.45 }, state: { slams: [{ text: "IRL JUMP", t: s.t0 + L5 + 0.6, color: "#b98aff", y: 520, px: 140 }] } };
    },
    "grind"(lt, s, t) {   // "Me? I've been grinding Pulsebox." 3 AM at the desk; the beat drops on Pulsebox
      B.update(t, { lampOn: 0.3, led: 1, room: 0.5, screen: { t } }); fill.intensity = 0; const J = B.jay; J.root.position.set(0, 0, -0.45); J.root.rotation.set(0, Math.PI, 0); pose(J, "sit", t, { lean: 0.35, click: (t * 3) % 1 }); jayPad.group.visible = false;
      const tp = wordT("j06", /^pulsebox/i) - s.t0, k = ease(clamp(lt / s.dur)); aim(B.camera, V(lerp(0.9, 0.55, k), lerp(1.55, 1.48, k), lerp(0.5, 0.05, k)), V(0, 1.2, -1.8), 42); hand(B.camera, 0.004, t);
      return { set: B, fx: { vignette: 0.5, flash: lt > tp ? clamp(1 - (lt - tp) / 0.3) * 0.3 : 0 }, state: { draw: (g) => { g.save(); g.fillStyle = "rgba(0,0,0,.6)"; rr(g, W - 330, 250, 270, 110, 24); g.fill(); g.font = "700 64px 'Chakra Petch', monospace"; g.textAlign = "center"; g.fillStyle = "#ff8a8a"; g.fillText("3:12 AM", W - 195, 328); g.restore(); }, slams: [{ text: "GRINDING", t: s.t0 + tp, color: "#c6ff3d", y: 560, px: 160 }] } };
    },
    "bars"(lt, s, t) {   // four bars, four games, every cut on the beat
      const b = [s.L("j07"), s.L("j08"), s.L("j09"), s.L("j10")], i = lt < b[1] ? 0 : lt < b[2] ? 1 : lt < b[3] ? 2 : 3, t0 = i === 0 ? 0 : b[i], t1 = i < 3 ? b[i + 1] : s.dur, k = clamp((lt - t0) / (t1 - t0)), pulse = beatPulse(t);
      if (i === 0) {   // Hyperlane: drifting past everyone
        hl.update(t, { dist: t * 90, rainSpeed: 1 }); const drift = Math.sin(lt * 2.2) * 0.5; hl.jayCar.position.set(Math.sin(lt * 2.2) * 2.2, 0.55, 0); hl.jayCar.rotation.set(0, drift, -drift * 0.3); hl.jayCar.setBoost?.(1, t); hl.rival.position.set(1.5, 0.55, 14 + lt * 6);
        aim(hl.camera, V(hl.jayCar.position.x * 0.5 + 2.5, 2.4, 6.5), V(hl.jayCar.position.x, 0.6, -6), 56 / pulse); hand(hl.camera, 0.02, t);
        return { set: hl, fx: { vignette: 0.45 }, state: { draw: (g) => { outlined(g, "DRIFT x" + (1 + Math.floor(lt / BEAT)), W / 2, 380, 110 * pulse, "#ff3df0"); } } };
      }
      const fn = [null, blockBlast, flopHoops, keyRush][i];
      return { set: plain, state: { draw: (g) => { g.save(); g.translate(W / 2, H / 2); g.scale(pulse, pulse); g.translate(-W / 2, -H / 2); fn(g, W, H, t, k); g.restore(); } } };
    },
    "prove"(lt, s, t) {   // he leans in and points at you: prove it
      B.update(t, { lampOn: 1, led: 1, room: 1 }); fill.intensity = 7; const tp = wordT("j11", /^prove/i) - s.t0; smug(t, lt > tp - 0.3 ? "point" : "shrug");
      const k = ease(clamp(lt / (tp + 0.4))); aim(B.camera, V(lerp(1.3, 0.85, k), lerp(1.45, 1.42, k), lerp(1.3, 0.55, k)), V(0.4, 1.38, -0.2), lerp(40, 36, k)); hand(B.camera, 0.003, t);
      return { set: B, fx: { vignette: 0.5 }, state: { slams: [{ text: "PROVE IT.", t: s.t0 + tp, until: s.t0 + s.L("e01") - 0.2, color: "#ffe14a", y: 520, px: 160 }] } };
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
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"], ["HORROR", "#ff2a5a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/racing/i, /puzzles/i, /sports/i, /horror/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { O, B, R, hl, cta };
  return route;
}
