// Dead Air: every shot. Jay and Maya hunt a ghost in Dead Air. The spirit box answers "where are you?" with one word:
// UNDER. Maya goes upstairs, her mic dies, then her voice calls him up... and the real Maya texts that she's been offline
// for ten minutes. The lights flicker: it's hunting. Jay hides under the bed. Bare feet come in, stop, and leave. Then he
// remembers what the spirit box said, and turns his head.
import * as THREE from "three";
import { createBedroom } from "../../sets/bedroom.js";
import { createDeadHouse, BED_ROOM } from "../../sets/deadhouse.js";
import { createCta } from "../../sets/cta.js";
import { makeJay, pose } from "../../jay.js";
import { makeGhost } from "../../creatures.js";
import { PhoneUI, makePhone } from "../../phoneui.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function place(cam, from, to, k, look, lookTo = look, fov = null) { cam.position.lerpVectors(from, to, k); cam.lookAt(new THREE.Vector3().lerpVectors(look, lookTo, k)); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; cam.rotation.z += Math.sin(t * 1.1) * amt * 0.5; }
function shake(cam, amt, t) { if (!amt) return; cam.position.x += Math.sin(t * 71) * amt; cam.position.y += Math.cos(t * 53) * amt; cam.rotation.z += Math.sin(t * 37) * amt * 0.4; }
const lit = (t, i = 0) => (Math.sin(t * 43 + i * 7) + Math.sin(t * 17.3 + i * 3) * 0.9 + Math.sin(t * 5.1)) > 0.6;   // the same flicker as the bulbs

export function makeShots(renderer, tl) {
  const H = createDeadHouse(), bed = createBedroom({ headset: true }), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const at = (id, lt = 0) => shot(id).t0 + lt, wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  bed.phone.visible = false;
  const G = makeGhost(); H.scene.add(G.root);
  const M = makeJay({ variant: "maya" }); M.root.scale.setScalar(0.78); H.scene.add(M.root);   // Maya's character in the game
  const mTorch = new THREE.SpotLight(0xe6ecff, 0, 8, 0.45, 0.5, 1.4); H.scene.add(mTorch, mTorch.target);
  // the game, rendered small and blown up (Dead Air draws itself at 400 x 225)
  const pixRT = new THREE.WebGLRenderTarget(270, 480, { samples: 0, type: THREE.HalfFloatType }); pixRT.texture.magFilter = pixRT.texture.minFilter = THREE.NearestFilter;
  const pix = { scene: new THREE.Scene(), camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), bloom: { strength: 0.3, radius: 0.3, threshold: 0.92 } };
  pix.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: pixRT.texture, toneMapped: false })));
  const gameRT = new THREE.WebGLRenderTarget(400, 225, { samples: 0 }); gameRT.texture.colorSpace = THREE.SRGBColorSpace; gameRT.texture.magFilter = gameRT.texture.minFilter = THREE.NearestFilter;
  const gameCam = new THREE.PerspectiveCamera(62, 400 / 225, 0.02, 80);
  function renderTo(rt, cam) { const old = renderer.getRenderTarget(), ex = renderer.toneMappingExposure; renderer.setRenderTarget(rt); renderer.toneMappingExposure = 1; renderer.render(H.scene, cam); renderer.setRenderTarget(old); renderer.toneMappingExposure = ex; }
  function inGame(t, camSet, opt = {}) { camSet(H.camera); H.update(t, opt); renderTo(pixRT, H.camera); return pix; }
  function onMonitor(t, camSet, opt = {}) { camSet(gameCam); H.camera.position.copy(gameCam.position); H.camera.quaternion.copy(gameCam.quaternion); H.update(t, opt); renderTo(gameRT, gameCam); }
  // the tool in your hand, in front of the camera
  function holding(tool, cam, x = 0.11, y = -0.13, z = -0.32, tilt = 0.25) { tool.visible = true; tool.position.copy(cam.position).add(V(x, y, z).applyQuaternion(cam.quaternion)); tool.quaternion.copy(cam.quaternion); tool.rotateX(tilt); }
  // put the ghost so its head ends up at `head`, facing `look`
  function ghostAt(name, head, look, p = {}, flip = false) {
    const r = G.root; r.position.set(0, 0, 0); r.rotation.set(0, Math.atan2(look.x - head.x, look.z - head.z), flip ? Math.PI : 0); G.pose(name, p);
    const h = G.J.head.getWorldPosition(V(0, 0, 0)); r.position.add(head.clone().sub(h)); G.pose(name, p); }
  const seat = (lt, p = {}) => { bed.jay.root.position.set(0, 0, -0.45); bed.jay.root.rotation.set(0, Math.PI, 0); pose(bed.jay, "sit", lt, p); };
  const ui = new PhoneUI(), phone = makePhone(ui); phone.scale.setScalar(1.25); bed.scene.add(phone);
  const hud = (text, t0, t1, y = 250, color = "#d8e8dc") => ({ text, t: t0, until: t1, color, y, px: 58 });

  const hk = shot("hook"), hunt = Math.max(1.3, wordT("h01", /^hunting/i) - hk.t0 - 0.05);
  const BR = BED_ROOM, bedC = BR.clone().add(V(0.6, 0, -0.9));   // the bed's centre
  const UNDER = BR.clone().add(V(0.95, 0.17, -0.35)), UNDER_LOOK = BR.clone().add(V(0.2, 0.12, 2.25));   // under the bed, looking at the door
  const S = {
    "hook"(lt, s, t) {   // the bulbs flicker; on the ceiling, coming down the hall, closer every time the light comes on; then she drops
      const k = clamp(lt / hunt), z = lerp(-8.5, 1.4, Math.pow(k, 1.6)), on = lt < hunt ? lit(t, 0) : true;
      let r;
      M.root.visible = false; H.emf.visible = H.thermo.visible = H.sbox.visible = false;
      if (lt < hunt) r = inGame(t, (c) => { aim(c, V(0.05, 1.55, 3.2), V(0, 0.7, -5), 62); G.root.position.set(Math.sin(lt * 2) * 0.15, 0, Math.min(z, 1.6)); G.root.rotation.set(0, 0, 0); G.pose("crawl", { t, phase: lt * 11, veil: 1, mouth: 0.3 }); }, { torch: on ? 0.35 : 0.03, bulbs: 1, flicker: 1 });
      else { const d = lt - hunt; r = inGame(t, (c) => { aim(c, V(0.05, 1.55, 3.2), V(0, 1.5, 2), 64); shake(c, 0.035 * Math.exp(-d / 0.5), lt);   // she rears up into your face
        ghostAt("stand", V(0.02, lerp(0.9, 1.48, clamp(d / 0.1)), lerp(2.2, 2.58, clamp(d / 0.18))), V(0.05, 1.55, 3.2), { t, veil: lerp(0.8, 0.0, clamp(d / 0.12)), mouth: clamp((d - 0.04) / 0.14), tilt: 0.15, reach: 0.9 }); }, { torch: 0.07 + 0.05 * clamp(d / 0.2), bulbs: 1, flicker: 0 }); }
      return { set: r, fx: { vignette: 0.9, gray: 0.55, black: on ? 0 : 0.55, chroma: lt > hunt && lt < hunt + 0.4 ? 0.35 : 0, red: lt > hunt ? 0.04 : 0 } };
    },
    "van"(lt, s, t) {   // the title; the house in the fog from the back of the van, one window lit upstairs
      G.root.visible = false; M.root.visible = false; const k = ease(clamp(lt / s.dur));
      const r = inGame(t, (c) => { place(c, V(-30, 1.55, 2.6), V(-30, 1.5, 1.4), k, V(-30, 2.6, -14), V(-30, 3.6, -14), 58); hand(c, 0.006, t); holding(H.sbox, c, -0.3, -0.25, -0.6, 0.3); H.sbox.position.set(-30.7, 1.2, 2.1); H.sbox.rotation.set(0, 0.6, 0); H.emf.visible = H.thermo.visible = false; }, { torch: 0.4, moonK: 0, fog: 0.035 });
      return { set: r, fx: { vignette: 0.85, gray: 0.5, black: lt < s.lead ? 1 : 0 }, state: lt < s.lead ? { slams: [{ text: "DEAD AIR", t: s.t0 + 0.04, until: s.t0 + s.lead, color: "#d8e8dc", y: 900, px: 180, font: "Creepster" }] } : {} };
    },
    "tools"(lt, s, t) {   // the EMF reader climbs to five; the thermometer drops below zero; the spirit box crackles
      G.root.visible = false; M.root.visible = false; const w5 = wordT("n02", /^five/i) - s.t0, wf = wordT("n02", /^freezing/i) - s.t0 - 0.3, wb = wordT("n02", /^spirit/i) - s.t0 - 0.3;
      const tool = lt < wf ? "emf" : lt < wb ? "thermo" : "box", lvl = Math.min(5, Math.max(1, Math.floor(1 + 4 * clamp((lt - 0.2) / Math.max(0.4, w5 - 0.2)))));
      const temp = lerp(9.4, -2.3, clamp((lt - wf - 0.3) / 1.0)), scan = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[Math.floor(t * 18) % 26] + "...";
      const r = inGame(t, (c) => { aim(c, V(0.1, 1.55, lerp(-1.0, -2.0, clamp(lt / s.dur))), V(-0.3, 1.2, -6), 60); hand(c, 0.006, t);
        H.emf.visible = H.thermo.visible = H.sbox.visible = false; holding(tool === "emf" ? H.emf : tool === "thermo" ? H.thermo : H.sbox, c, 0.06, -0.13, -0.36, 0.35); }, { torch: 0.45, bulbs: 0.25, emfLevel: lvl, temp, boxText: tool === "box" ? scan : "", boxK: 0.8 });
      return { set: r, fx: { vignette: 0.85, gray: 0.5 }, state: { slams: [hud(tool === "emf" ? `EMF ${lvl}` : tool === "thermo" ? `${temp.toFixed(1)}°C` : "SPIRIT BOX", at("tools", 0.05), at("tools", s.dur), 250, lvl === 5 && tool === "emf" ? "#ff5a4a" : "#d8e8dc")] } };
    },
    "box"(lt, s, t) {   // "where are you?" ... scanning ... UNDER
      G.root.visible = false; M.root.visible = false; const u = wordT("n04", /^under/i) - s.t0 - 0.25, ans = lt > u;
      const scan = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[Math.floor(t * 22) % 26] + "...", k = ease(clamp(lt / s.dur));
      const r = inGame(t, (c) => { aim(c, V(0.1, 1.5, -1.6), V(-0.3, 1.1, -6), 60); H.emf.visible = H.thermo.visible = false; holding(H.sbox, c, 0, lerp(-0.1, -0.055, k), lerp(-0.34, -0.24, k), 0.1); }, { torch: 0.12, bulbs: 0.2, boxText: ans ? "UNDER" : scan, boxK: ans ? 1 : 0.7, temp: -2.3 });
      return { set: r, fx: { vignette: 0.9, gray: 0.45, chroma: ans && lt < u + 0.25 ? 0.4 : 0 } };
    },
    "stairs"(lt, s, t) {   // Maya climbs the stairs with her light; it turns the corner; her mic goes silent; then her voice
      G.root.visible = false; H.emf.visible = H.thermo.visible = H.sbox.visible = false; const n6 = s.L("n06") - 0.2, up = clamp(lt / (n6 - 1.2));
      const st = Math.min(12, up * 13), y = 0.1 + st * 0.205 + 0.05, z = -6.6 - st * 0.3; M.root.visible = up < 1; M.root.position.set(-0.7, y, z); M.root.rotation.set(0, Math.PI, 0); pose(M, "torch", t, { walk: lt * 5 });
      mTorch.position.copy(M.root.position).add(V(0, 1.3, -0.3)); mTorch.target.position.copy(M.root.position).add(V(0, 2.3, -3)); mTorch.intensity = up < 1 ? 14 : 0;
      const glow = up < 1 ? 0 : lt < n6 ? clamp(1 - (lt - (n6 - 1.2)) / 0.8) : 0.25 + 0.2 * Math.sin(lt * 3);
      const k = ease(clamp(lt / s.dur)); const r = inGame(t, (c) => { place(c, V(-0.2, 1.55, -2.8), V(-0.35, 1.6, -4.4), k, V(-0.7, 2.6, -10), V(-0.7, 3.0, -10.4), 58); hand(c, 0.005, t); }, { torch: 0.55, bulbs: 0.15, mayaGlow: glow });
      const mic = lt < n6 - 1.2 ? "MAYA  🎤" : lt < n6 ? "MAYA  🔇" : "MAYA  🔊";
      return { set: r, fx: { vignette: 0.9, gray: 0.45 }, state: { slams: [hud(mic, at("stairs", 0.05), at("stairs", s.dur), 250, lt > n6 ? "#ff8a7a" : "#d8e8dc")] } };
    },
    "phone"(lt, s, t) {   // his phone buzzes: the real Maya. Then his face: so who was that?
      onMonitor(t, (c) => aim(c, V(-0.35, 1.6, -4.4), V(-0.7, 3.0, -10.4)), { torch: 0.5, bulbs: 0.1, mayaGlow: 0.3 });
      const n8 = s.L("n08") - 0.2, buzz = lt > 0.3; seat(lt, { lean: 0.3, fear: lt > n8 ? 0.8 : 0.2, noBlink: lt > n8 }); bed.update(lt, { screenTex: gameRT.texture, lampOn: 0, led: 1, room: 0.3 });
      phone.visible = true; const MSG = { me: false, text: "sorry my internet died 😭 i've been gone like 10 min", time: "2:14" };
      ui.draw({ mode: "lock", clock: "2:14", notif: { title: "Maya", body: MSG.text, sub: "now", k: clamp((lt - 0.4) / 0.3) }, t }); phone.userData.set({ bright: buzz ? 1 : 0.05 });
      if (lt < n8) { phone.position.set(-0.55, 0.81, -1.3); phone.rotation.set(-Math.PI / 2 + 0.25, 0, Math.sin(t * 60) * (lt < 1.2 ? 0.03 : 0)); const k = ease(clamp(lt / n8));
        place(bed.camera, V(-0.53, 1.12, -1.03), V(-0.54, 1.02, -1.13), k, V(-0.55, 0.8, -1.3), V(-0.55, 0.81, -1.3), 36); }   // the phone on the desk
      else { phone.position.set(-0.55, 0.81, -1.3); const h = bed.jay.J.head.getWorldPosition(V(0, 0, 0)), k = ease(clamp((lt - n8) / (s.dur - n8))); place(bed.camera, V(h.x + 0.1, h.y, h.z - 1.2), V(h.x + 0.06, h.y, h.z - 0.95), k, V(h.x, h.y - 0.05, h.z), V(h.x, h.y - 0.04, h.z), 46); }   // his face
      hand(bed.camera, 0.002, t);
      return { set: bed, fx: { vignette: 0.85 }, state: { chat: { title: "MESSAGES  ·  2:14 AM", y: 300, items: [{ name: "Maya", text: "sorry my internet died 😭", t: s.t0 + 0.5, color: "#c9a2ff" }, { name: "Maya", text: "been gone like 10 min", t: s.t0 + 0.9, color: "#c9a2ff" }] } } };
    },
    "hunt"(lt, s, t) {   // the lights go: it's hunting. Run: up the stairs, into the bedroom
      G.root.visible = false; M.root.visible = false; H.emf.visible = H.thermo.visible = H.sbox.visible = false; const k = clamp(lt / s.dur), half = 0.5;
      const r = inGame(t, (c) => { if (k < half) { const q = k / half, st = q * 12; aim(c, V(-0.6, 1.55 + st * 0.205, -5.6 - st * 0.3), V(-0.6, 2.9 + st * 0.2, -10 - st * 0.1), 66); }
        else { const q = (k - half) / (1 - half); aim(c, BR.clone().add(V(-0.2, 1.55, lerp(3.2, 1.2, q))), BR.clone().add(V(lerp(-0.2, 0.6, q), lerp(1.3, 0.4, q), -0.9)), 66); }
        shake(c, 0.025, lt); }, { torch: lit(t, 1) ? 0.9 : 0.12, bulbs: 1.3, flicker: 1, moonK: lit(t, 2) ? 2 : 0.6 });
      return { set: r, fx: { vignette: 0.9, gray: 0.4, red: lit(t, 0) ? 0 : 0.06 } };
    },
    "bed"(lt, s, t) {   // under the bed: bare feet come in, stop right by him, and go. He breathes out.
      M.root.visible = false; H.emf.visible = H.thermo.visible = H.sbox.visible = false; const n11 = s.L("n11");
      const fk = clamp((lt - 0.4) / (n11 - 0.6)), fz = fk < 0.35 ? lerp(2.4, 0.9, fk / 0.35) : fk < 0.65 ? 0.9 : lerp(0.9, 2.6, (fk - 0.65) / 0.35), walking = fk < 0.35 || fk > 0.65;
      G.root.position.copy(BR).add(V(0.0, 0, fz)); G.root.rotation.set(0, fk > 0.65 ? 0 : Math.PI, 0); G.pose(walking ? "walk" : "stand", { t, phase: lt * 5, veil: 1 }); G.root.visible = fk < 1;
      const r = inGame(t, (c) => aim(c, UNDER, UNDER_LOOK, 70), { torch: 0, bulbs: 0, moonK: 2.6 });
      return { set: r, fx: { vignette: 0.95, gray: 0.5 } };
    },
    "end"(lt, s, t) {   // ...he turns his head. She's lying right next to him. Then black; then the box on the floor, still saying it
      M.root.visible = false; H.emf.visible = H.thermo.visible = false; const turn0 = 0.5, scare = turn0 + 1.7, out = scare + 0.8, boxAt = s.lead - 0.6;
      if (lt < out) { H.sbox.visible = false; const q = ease(clamp((lt - turn0) / 1.6)), look = BR.clone().add(V(lerp(0.2, -1.4, q), 0.12, lerp(2.25, -0.4, q))), d = lt - scare;
        ghostAt("prone", BR.clone().add(V(lerp(0.42, 0.56, clamp(d / 0.2)), 0.13, -0.33)), UNDER, { t, veil: d > 0 ? lerp(0.5, 0.05, clamp(d / 0.18)) : 0.5, mouth: d > 0 ? clamp(d / 0.14) : 0, tilt: 0, turn: 0 }); G.root.visible = lt > turn0;
        const glowK = lt < turn0 ? 0 : d < 0 ? 0.012 * clamp((lt - turn0) / 0.6) : 0.016;   // his phone's screen, in his hand
        const r = inGame(t, (c) => { aim(c, UNDER, look, 70); if (d > 0) shake(c, 0.02 * Math.exp(-d / 0.5), lt); }, { torch: glowK, bulbs: 0, moonK: 2.6 });
        return { set: r, fx: { vignette: 0.95, gray: 0.5, chroma: d > 0 ? 0.35 : 0, red: d > 0 ? 0.05 : 0 } }; }
      G.root.visible = false;
      const r = inGame(t, (c) => { aim(c, BR.clone().add(V(-0.6, 0.45, 1.6)), BR.clone().add(V(-0.3, 0.02, 1.0)), 50); H.sbox.visible = true; H.sbox.position.copy(BR).add(V(-0.3, 0.02, 1.0)); H.sbox.rotation.set(-Math.PI / 2, 0, 0.4); }, { torch: 0, bulbs: 0, boxText: "UNDER", boxK: 0.6 + 0.4 * Math.sin(t * 7), moonK: 0.8 });
      return { set: r, fx: { vignette: 0.95, gray: 0.4, black: clamp(1 - (lt - boxAt) / 0.8) } };
    },
    "cta"(lt, s, t) {   // Pulsebox... and her, one last time
      if (lt > s.dur - 0.5 && lt < s.dur - 0.12) { const r = inGame(t, (c) => { aim(c, UNDER, BR.clone().add(V(0.4, 0.13, -0.33)), 70); ghostAt("prone", BR.clone().add(V(0.55, 0.13, -0.33)), UNDER, { t, veil: 0.1, mouth: 1 }); G.root.visible = true; shake(c, 0.03, lt); }, { torch: 0, moonK: 1.2 });
        return { set: r, fx: { vignette: 0.9, gray: 0.5, chroma: 0.8, red: 0.05 } }; }
      const L = s.L("n13"), pop = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop, show78: 0 });
      const k = ease(clamp(lt / s.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    },
  };
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n12"), b = line("n13"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/horror/i, /racing/i, /heists/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => { G.root.visible = true; M.root.visible = true; mTorch.intensity = 0; phone.visible = false; H.emf.visible = H.thermo.visible = H.sbox.visible = true; return (S[sh.id] || S["van"])(lt, sh, t); };
  route.sets = { H, bed, cta };
  return route;
}
