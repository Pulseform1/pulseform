// Snack Machine: a vending machine that gives you anything you type in. It wasn't there yesterday. Jay types ONE
// DOLLAR and a hundred dollars blast out; PIZZA, and a whole pizza slides out, still hot; then INFINITE SNACKS. Big
// mistake: chips, cookies, soda fill the hallway like a swimming pool; kids swim to class. He pushes through and
// types STOP. The screen says OUT OF SNACKS... and the machine stands up and walks away.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createClassroom, makeCrowd } from "../../sets/everyday.js";
import { createCta } from "../../sets/cta.js";
import { pose } from "../../jay.js";
import { glowSprite } from "../../sets/common.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const back = (k) => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920;
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LG = (px) => `400 ${px}px 'Luckiest Guy', sans-serif`;
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
function tex(draw, w = 256, h = 256) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export function makeShots(renderer, tl) {
  const C = createClassroom(), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  C.maya.root.visible = false; C.mug.visible = false;
  const HZ = -2.95, MX = 15.55;
  // the machine: a red cabinet, a glass front full of snacks, a keypad screen, the slot; legs for the end
  const M = new THREE.Group(); M.position.set(MX, 0, -3.7); C.scene.add(M); const body = new THREE.Group(); M.add(body);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(1.0, 1.9, 0.75, 3, 0.05), std(0xc81e2a, { metalness: 0.4, roughness: 0.35 })); cab.position.y = 0.95; cab.castShadow = true; body.add(cab);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.3), new THREE.MeshStandardMaterial({ map: tex((g, w, h) => { g.fillStyle = "#14141c"; g.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) { g.fillStyle = ["#ffcf2a", "#ff5a3a", "#3a8aff", "#5ee08a", "#b47bff", "#ff8ad8"][(r + c * 2) % 6]; rr(g, 12 + c * 60, 12 + r * 82, 48, 64, 8); g.fill(); g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(16 + c * 60, 16 + r * 82, 10, 50); } g.fillStyle = "#888"; for (let r = 0; r < 6; r++) g.fillRect(0, 80 + r * 82, w, 4); }, 256, 512), emissive: 0x222222, emissiveIntensity: 0.6, roughness: 0.1 }));
  glass.position.set(-0.12, 1.15, 0.38); body.add(glass);
  const scrC = document.createElement("canvas"); scrC.width = 256; scrC.height = 160; const scrT = new THREE.CanvasTexture(scrC); scrT.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), new THREE.MeshBasicMaterial({ map: scrT })); scr.position.set(0.33, 1.32, 0.38); body.add(scr);
  for (let i = 0; i < 12; i++) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.02), std(0xd8d8e0)); k.position.set(0.27 + (i % 3) * 0.06, 1.17 - Math.floor(i / 3) * 0.05, 0.38); body.add(k); }
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.06), std(0x0a0a0e)); slot.position.set(-0.12, 0.28, 0.37); body.add(slot);
  const glow = glowSprite(0xff5a5a, 2.6, 0.25); glow.position.set(0, 1.0, 0.6); body.add(glow); const ml = new THREE.PointLight(0xff8a8a, 3, 4, 1.6); ml.position.set(0, 1.2, 0.8); body.add(ml);
  const legs = []; for (const s of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(0.25 * s, 0, 0); M.add(hip); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 10), std(0x2a2a30, { metalness: 0.7 })); leg.position.y = -0.4; hip.add(leg); const foot = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.08, 0.3, 2, 0.03), std(0x1a1a1e)); foot.position.set(0, -0.8, 0.06); hip.add(foot); hip.visible = false; legs.push(hip); }
  function screen(t, text, sub = "") { const g = scrC.getContext("2d"); g.fillStyle = "#06140a"; g.fillRect(0, 0, 256, 160); g.fillStyle = "#3dff7a"; g.font = "700 30px 'Chakra Petch', monospace"; g.textAlign = "center"; g.fillText(sub, 128, 50); g.font = `700 ${text.length > 9 ? 30 : 44}px 'Chakra Petch', monospace`; g.fillText(text + (Math.floor(t * 2) % 2 ? "_" : ""), 128, 110); scrT.needsUpdate = true; }
  // things that come out: bills, the pizza box, and the flood (instanced snacks)
  const billM = std(0xffffff, { map: tex((g, w, h) => { g.fillStyle = "#8ac88a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a6a3a"; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = "#2a6a3a"; g.beginPath(); g.arc(w / 2, h / 2, h * 0.28, 0, 7); g.fill(); }, 256, 110), side: THREE.DoubleSide });
  const bills = []; for (let i = 0; i < 70; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.07), billM); b.visible = false; C.scene.add(b); bills.push({ b, a: i * 2.39, v: 1.2 + (i % 7) * 0.25, u: 1.5 + (i % 5) * 0.4, d: (i % 10) * 0.04 }); }
  const pizza = new THREE.Group(); C.scene.add(pizza); { const boxM = std(0xe8d8b8), lid = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), boxM); pizza.add(lid); const top = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), std(0xffffff, { map: tex((g, w, h) => { g.fillStyle = "#e8d8b8"; g.fillRect(0, 0, w, h); g.fillStyle = "#c82a2a"; g.font = "bold 46px Georgia"; g.textAlign = "center"; g.fillText("PIZZA", w / 2, h / 2 + 14); }) })); top.rotation.x = -Math.PI / 2; top.position.y = 0.026; pizza.add(top); }
  const steam = []; for (let i = 0; i < 6; i++) { const s = glowSprite(0xffffff, 0.15, 0.3); pizza.add(s); steam.push(s); }
  const N = 2400, snackGeo = new RoundedBoxGeometry(0.16, 0.2, 0.06, 2, 0.02), snacks = new THREE.InstancedMesh(snackGeo, std(0xffffff, { roughness: 0.45 }), N); snacks.castShadow = false; snacks.frustumCulled = false; C.scene.add(snacks);
  const cols = [0xffcf2a, 0xff5a3a, 0x3a8aff, 0x5ee08a, 0xb47bff, 0xff8ad8, 0xe8e8e8, 0x8a5a2a].map((c) => new THREE.Color(c)); const seeds = []; for (let i = 0; i < N; i++) { snacks.setColorAt(i, cols[i % cols.length]); seeds.push([Math.random(), Math.random(), Math.random(), Math.random()]); }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(0, 0, 0), sc = V(1, 1, 1);
  // flood level 0..1.3 m along the hallway (x 4..16), plus a fountain out of the slot while it's pouring
  function flood(level, t, pour = 0) { let n = 0; for (let i = 0; i < N; i++) { const [a, b, c2, d] = seeds[i]; const inF = i < N * 0.12;
      if (inF) { if (pour <= 0) { m4.makeScale(0, 0, 0); snacks.setMatrixAt(i, m4); continue; } const k = (t * 1.4 + a) % 1; p.set(MX - 0.12 + (b - 0.5) * 0.4 + k * (c2 - 0.5) * 2.2, 0.3 + k * 2.4 - k * k * 2.6, -3.3 + k * 1.6 * d); }
      else { const y = b * level; if (level <= 0.01) { m4.makeScale(0, 0, 0); snacks.setMatrixAt(i, m4); continue; } p.set(4.2 + a * 11.6, y + Math.sin(t * 2 + i) * 0.02 * (level > 0.3 ? 1 : 0), -4.05 + c2 * 2.2); }
      e.set(a * 6 + t * (inF ? 5 : 0.2), b * 6, d * 6); q.setFromEuler(e); m4.compose(p, q, sc); snacks.setMatrixAt(i, m4); n++; } snacks.instanceMatrix.needsUpdate = true; void n; }
  const kids = makeCrowd(8); kids.forEach((k, i) => { C.scene.add(k.g); k.g.visible = false; });
  function swimmers(t, level) { kids.forEach((k, i) => { k.g.visible = level > 0.6; const x = 5 + ((i * 1.6 + t * (0.4 + (i % 3) * 0.15)) % 10), z = -3.5 + (i % 3) * 0.7; k.g.position.set(x, level - k.h * 0.75, z); k.g.rotation.set(0.5, Math.PI / 2, 0); k.legs.forEach((l, j) => (l.rotation.x = Math.sin(t * 8 + j * 3 + i) * 0.7)); }); }
  const J = C.jay;
  const jayAt = (t, at, yaw, mode = "stand", ph = 0) => { J.root.position.copy(at); J.root.rotation.set(0, yaw, 0); if (mode === "walk") pose(J, "walk", t, { phase: ph }); else if (mode === "type") { pose(J, "stand", t, { pitch: 0.1 }); J.J.shoulder1.rotation.set(-1.4, 0, -0.2); J.J.elbow1.rotation.x = -0.6 + Math.sin(t * 14) * 0.1; } else pose(J, "stand", t, { pitch: mode === "up" ? -0.3 : 0 }); };
  const TYPE_AT = V(MX + 0.62, 0, -3.05), TYPE_YAW = -Math.PI / 2 - 0.5;
  const machineCam = (k, t) => { aim(C.camera, V(lerp(MX - 1.2, MX - 0.8, k), 1.5, lerp(-1.9, -2.0, k)), V(MX + 0.15, 1.15, -3.45), 50); hand(C.camera, 0.003, t); };
  // the big readable keypad readout (2D)
  const readout = (g, text, sub, k = 1) => { g.save(); g.globalAlpha = clamp(k * 3); g.fillStyle = "rgba(4,18,8,.9)"; rr(g, 110, 230, W - 220, 230, 30); g.fill(); g.strokeStyle = "#3dff7a"; g.lineWidth = 5; g.stroke(); g.font = "700 46px 'Chakra Petch', monospace"; g.textAlign = "center"; g.fillStyle = "#3dff7a"; g.fillText(sub, W / 2, 300); g.font = `700 ${text.length > 12 ? 70 : 96}px 'Chakra Petch', monospace`; g.fillText(text, W / 2, 410); g.restore(); };
  const typed = (full, t0, lt, speed = 0.09) => full.slice(0, Math.max(0, Math.floor((lt - t0) / speed)));
  const reset = () => { bills.forEach((q2) => (q2.b.visible = false)); pizza.visible = false; legs.forEach((l) => (l.visible = false)); body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); M.position.set(MX, 0, -3.7); M.rotation.set(0, 0, 0); };

  const S = {
    "hook"(lt, s, t) {   // the glowing machine at the end of a dark hallway: TYPE ANYTHING
      C.update(t); reset(); flood(0, t); swimmers(t, 0); J.root.visible = false; screen(t, "", "TYPE ANYTHING"); const k = ease(clamp(lt / s.dur));
      aim(C.camera, V(lerp(10.5, 13.6, k), lerp(1.5, 1.4, k), lerp(-2.2, -2.4, k)), V(MX, 1.15, -3.6), lerp(46, 38, k)); hand(C.camera, 0.004, t);
      return { set: C, fx: { vignette: 0.55 }, state: { slams: [{ text: "ANYTHING.", t: wordT("h01", /^anything/i), color: "#3dff7a", y: 520, px: 150 }] } };
    },
    "find"(lt, s, t) {   // Jay walks up the hallway; it was not there yesterday
      C.update(t); reset(); flood(0, t); swimmers(t, 0); J.root.visible = true; screen(t, "", "TYPE ANYTHING"); const k = clamp(lt / (s.dur - 0.5));
      jayAt(t, V(lerp(8, TYPE_AT.x - 0.8, ease(k)), 0, HZ + 0.2), Math.PI / 2, k < 1 ? "walk" : "up", t * 5); aim(C.camera, V(MX - 0.8, 1.4, -1.95), V(J.root.position.x, 1.2, HZ), 50); hand(C.camera, 0.004, t);
      return { set: C, fx: { vignette: 0.45 }, state: { slams: [{ text: "NOT THERE YESTERDAY", t: wordT("n01", /^not$/i), color: "#ffe14a", y: 520, px: 90 }] } };
    },
    "wish"(lt, s, t) {   // ONE DOLLAR -> a hundred; PIZZA -> a pizza; INFINITE SNACKS
      C.update(t); reset(); flood(0, t); swimmers(t, 0); J.root.visible = true; jayAt(t, TYPE_AT, TYPE_YAW, "type");
      const L3 = s.L("n03"), L4 = s.L("n04"), tH = wordT("n02", /^hundred/i) - s.t0, tP = wordT("n03", /^fell/i) - s.t0;
      let text = "", sub = "TYPE ANYTHING";
      if (lt < L3) { text = typed("ONE DOLLAR", 0.1, lt); if (lt > tH - 0.4) { sub = "x100"; const k = lt - tH + 0.4; bills.forEach((q2) => { const kk = k - q2.d; q2.b.visible = kk > 0; if (!q2.b.visible) return; q2.b.position.set(MX - 0.12 + Math.cos(q2.a) * kk * 0.6, 0.3 + kk * q2.u - kk * kk * 1.6 + (kk > 1.2 ? Math.sin(t * 3 + q2.a) * 0.1 : 0), -3.3 + Math.abs(Math.sin(q2.a)) * kk * q2.v * 0.8); if (q2.b.position.y < 0.01) q2.b.position.y = 0.01; q2.b.rotation.set(kk * 5 + q2.a, kk * 3, q2.a); }); } }
      else if (lt < L4) { text = typed("PIZZA", L3 + 0.1, lt); if (lt > tP - 0.3) { sub = "STILL HOT"; const k = clamp((lt - tP + 0.3) / 0.5); pizza.visible = true; pizza.position.set(MX - 0.12, 0.3 + Math.sin(k * Math.PI) * 0.15, lerp(-3.3, -2.9, k)); steam.forEach((st, i) => { st.position.set((i % 3 - 1) * 0.1, 0.1 + ((t * 0.5 + i * 0.17) % 1) * 0.4, (i % 2) * 0.1); st.material.opacity = 0.25 * (1 - ((t * 0.5 + i * 0.17) % 1)); }); } }
      else { text = typed("INFINITE SNACKS", L4 + 0.1, lt, 0.07); sub = "ARE YOU SURE?"; }
      screen(t, text, sub);
      if (lt < L3) aim(C.camera, V(MX - 1.5, 1.1, -1.85), V(MX, 0.75, -3.2), 54); else if (lt < L4) aim(C.camera, V(MX - 1.0, 0.8, -1.9), V(MX - 0.05, 0.4, -3.0), 48); else machineCam(clamp((lt - L4) / 2), t);
      hand(C.camera, 0.003, t);
      return { set: C, fx: { vignette: 0.45 }, state: { draw: (g) => readout(g, text || " ", sub) } };
    },
    "flood"(lt, s, t) {   // big mistake: the fountain, the hallway fills like a pool; kids swim to class
      C.update(t); reset(); const tm = s.L("n06"), level = lerp(0, 1.35, ease(clamp((lt - 0.4) / (s.dur * 0.75)))); flood(level, t, 1); swimmers(t, level); screen(t, "INFINITE SNACKS", "DISPENSING");
      J.root.visible = true; jayAt(t, V(MX + 0.62, Math.max(0, level - 1.2), -2.7), -Math.PI / 2 - 0.9, "up"); for (const sd of [-1, 1]) { J.J["shoulder" + sd].rotation.set(-2.4 + Math.sin(t * 6 + sd) * 0.3, 0, 0.5 * sd); }
      if (lt < tm) { aim(C.camera, V(MX - 1.6, 1.4, -1.9), V(MX - 0.1, 0.9, -3.2), 56); hand(C.camera, 0.012, t); return { set: C, fx: { vignette: 0.45 }, state: { slams: [{ text: "BIG MISTAKE.", t: s.t0 + s.lead, color: "#ff6a7a", y: 520, px: 140 }] } }; }
      const k = ease(clamp((lt - tm) / (s.dur - tm))); aim(C.camera, V(lerp(5.0, 6.5, k), lerp(2.4, 2.2, k), -2.0), V(lerp(12, 13, k), 0.8, -3.0), 58); hand(C.camera, 0.006, t);
      return { set: C, fx: { vignette: 0.45 }, state: { slams: [{ text: "SWIMMING TO CLASS", t: wordT("n07", /^swimming/i), color: "#3dd8ff", y: 520, px: 90 }] } };
    },
    "stop"(lt, s, t) {   // he wades through the chips and types STOP
      C.update(t); reset(); flood(1.35, t, 0); swimmers(t, 1.35); const tS = wordT("n08", /^stop/i) - s.t0; screen(t, lt > tS - 0.5 ? typed("STOP", tS - 0.5, lt, 0.12) : "", "TYPE ANYTHING");
      const k = clamp(lt / (tS - 0.6)); J.root.visible = true; const wp = V(lerp(MX - 2.6, TYPE_AT.x, ease(k)), 0, lerp(-2.3, TYPE_AT.z, ease(k))); jayAt(t, wp, k < 1 ? Math.PI / 2 : TYPE_YAW, k < 1 ? "walk" : "type", t * 3);
      aim(C.camera, V(MX - 2.0, 1.6, -1.85), V(MX + 0.1, 1.1, -3.2), 54); hand(C.camera, 0.004, t);
      return { set: C, fx: { vignette: 0.45 }, state: { draw: (g) => { if (lt > tS - 0.5) readout(g, typed("STOP", tS - 0.5, lt, 0.12), "TYPE ANYTHING"); } } };
    },
    "twist"(lt, s, t) {   // OUT OF SNACKS; the machine stands up and walks away down the hall
      C.update(t); reset(); flood(1.35, t, 0); swimmers(t, 1.35); screen(t, "OUT OF SNACKS", ":("); J.root.visible = true; jayAt(t, V(MX + 0.7, 0, -2.4), -Math.PI / 2 - 0.6, "up");
      const tu = wordT("n09", /^stood/i) - s.t0, tw = wordT("n09", /^walked/i) - s.t0, up = ease(clamp((lt - tu) / 0.8)), walk = clamp((lt - tw) / 3.5);
      legs.forEach((l, i) => { l.visible = up > 0; l.position.y = up * 0.8; l.rotation.x = walk > 0 ? Math.sin(t * 6 + i * Math.PI) * 0.5 : 0; }); body.position.y = up * 0.8 + (walk > 0 ? Math.abs(Math.sin(t * 6)) * 0.05 : 0);
      M.rotation.y = lerp(0, -Math.PI / 2, ease(clamp((lt - tw) / 0.6))); M.position.set(MX - walk * 9, 0, lerp(-3.7, HZ, ease(clamp((lt - tw) / 0.6)))); body.rotation.z = walk > 0 ? Math.sin(t * 6) * 0.06 : 0;
      if (lt < tw) aim(C.camera, V(MX - 1.8, 1.5, -1.85), V(MX, lerp(1.1, 1.6, up), -3.6), 56); else aim(C.camera, V(MX + 0.3, 2.5, -2.1), V(M.position.x, 1.5, HZ), 52);
      hand(C.camera, 0.004, t);
      return { set: C, fx: { vignette: 0.45 }, state: { draw: (g) => { if (lt < tu) readout(g, "OUT OF SNACKS", ":("); }, slams: [{ text: "IT WALKED AWAY.", t: s.t0 + tw + 0.3, until: s.t0 + s.L("e01") - 0.2, color: "#ffe14a", y: 520, px: 110 }] } };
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
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["ARCADE", "#ffe14a"], ["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/arcade/i, /racing/i, /puzzles/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { C, cta };
  return route;
}
