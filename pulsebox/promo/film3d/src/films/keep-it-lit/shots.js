// Keep It Lit: every shot. Lantern Keep: guard one lantern all night while Shades walk the trails toward it; each one that
// reaches it dims the light; if it goes out, the night wins. Hook: a lantern in the dark, ringed by Shades; it goes out...
// and when it flares back, one is at the lens. At 3:07 Jay's power goes out; his phone's flashlight finds one standing in
// the corner of his room. Shades only show up when the light is on them, so he keeps it there, and the battery runs down.
// The flashlight flickers (closer; closer). The run to the kitchen; the phone dies; breathing in the dark; a match (its
// face beside the flame); the old lantern, lit all night, and a ring of them waiting at the edge of its light. Then: how
// dark is your room right now? In the morning his game says the night wins.
import * as THREE from "three";
import { createKeep, makeLantern } from "../../sets/keep.js";
import { createBedroom } from "../../sets/bedroom.js";
import { createHouse } from "../../sets/house.js";
import { createCta } from "../../sets/cta.js";
import { pose } from "../../jay.js";
import { makeShade, makeShadeLite } from "../../shade.js";
import { radialGlow } from "../../textures.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920;
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; cam.rotation.z += Math.sin(t * 1.1) * amt * 0.5; }
function shake(cam, amt, t) { if (!amt) return; cam.position.x += Math.sin(t * 71) * amt; cam.position.y += Math.cos(t * 53) * amt; cam.rotation.z += Math.sin(t * 37) * amt * 0.6; }

export function makeShots(renderer, tl) {
  const K = createKeep({ crowd: 18 }), bed = createBedroom({ headset: true, lamp: true }), Ho = createHouse(), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  bed.phone.visible = false; Ho.jay.root.visible = false;
  // the house with the power out: no hood light, no microwave clock; the moon dimmer
  const hoLights = []; Ho.scene.traverse((o) => { if (o.isLight) hoLights.push([o, o.intensity]); if (o.isMesh && o.material?.isMeshBasicMaterial && o.material.color?.getHex() === 0xffd9a0) o.visible = false; });
  function houseLights(k) { hoLights.forEach(([l, i]) => { l.intensity = l.isHemisphereLight ? i * 0.25 * k : (l.color.getHex() === 0xffc27a || l.color.getHex() === 0x3dff7a) ? 0 : i * 0.35 * k; }); }

  // ---- the Shades: one up close in each place, and crowds of cheap ones
  const sK = makeShade(), sB = makeShade(), sH = makeShade(); K.scene.add(sK.root); bed.scene.add(sB.root); Ho.scene.add(sH.root);
  function shadeAt(g, face, { yaw = 0, ...p } = {}) { g.root.position.set(0, 0, 0); g.root.rotation.set(0, yaw, 0); g.pose(p); g.root.updateMatrixWorld(true); g.root.position.add(face.clone().sub(g.facePos())); g.root.updateMatrixWorld(true); if (p.gaze) g.eyes.forEach((e) => e.g.lookAt(p.gaze)); }
  const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
  const kitchenRing = []; for (let i = 0; i < 9; i++) { const s = makeShadeLite(2.1 + (i % 3) * 0.15); Ho.scene.add(s.root); kitchenRing.push(s); }
  const LAN = V(0.1, 0.97, 3.0); const kLan = makeLantern({ power: 4 }); kLan.group.position.copy(LAN); kLan.group.scale.setScalar(0.8); Ho.scene.add(kLan.group);
  function ring(t, on, r = 2.3, eye = 1) { kitchenRing.forEach((s, i) => { s.root.visible = on; if (!on) return; const a = -1.9 + (i / (kitchenRing.length - 1)) * 3.8 + 1.57; const p = V(LAN.x + Math.sin(a) * r * (1 + (i % 2) * 0.12), 0, LAN.z + Math.cos(a) * r * 0.9); p.x = clamp(p.x, -2.2, 2.9); p.z = clamp(p.z, -0.6, 5.6); s.root.position.copy(p); s.root.lookAt(LAN.x, 0, LAN.z); s.update(t, { eye }); }); }
  // ---- the phone's flashlight (in the bedroom and in the house): a hard spot from just below the eye, and a faint beam
  function flashlight(set) { const sp = new THREE.SpotLight(0xf2f4ff, 0, 14, 0.34, 0.45, 1.5); sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0005; set.scene.add(sp, sp.target);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(0.9, 5, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xc8d4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.geometry.translate(0, -2.5, 0); beam.geometry.rotateX(-Math.PI / 2); set.scene.add(beam);
    return (cam, on, lag = null) => { sp.intensity = on ? 34 : 0; beam.material.opacity = on ? 0.007 : 0; const dir = new THREE.Vector3(); cam.getWorldDirection(dir); if (lag) dir.lerp(lag, 0.35).normalize();
      const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(); sp.position.copy(cam.position).addScaledVector(right, 0.12).add(V(0, -0.16, 0)); sp.target.position.copy(sp.position).addScaledVector(dir, 4);
      beam.position.copy(sp.position); beam.lookAt(sp.target.position); }; }
  const torchB = flashlight(bed), torchH = flashlight(Ho);
  // a face fill for the hook (the flare lights its face) and for the lunges in the dark
  const kFill = new THREE.PointLight(0xffb070, 0, 3, 1.6); K.scene.add(kFill); const hFill = new THREE.PointLight(0xc8d0ff, 0, 3, 1.6); Ho.scene.add(hFill);

  // ---- the game on his monitor
  const gameRT = new THREE.WebGLRenderTarget(800, 500, { samples: 4 }); gameRT.texture.colorSpace = THREE.SRGBColorSpace; const gameCam = new THREE.PerspectiveCamera(48, 800 / 500, 0.1, 200);
  function renderGame(t, light = 1) { K.towers.forEach((w) => (w.g.visible = true)); sK.root.visible = false; K.update(t, { mode: "walk", progress: t * 0.035, light, towersOn: 1, ambient: 1 }); gameCam.position.set(Math.sin(t * 0.05) * 9, 8.5, Math.cos(t * 0.05) * 9); gameCam.lookAt(0, 0.5, 0); const old = renderer.getRenderTarget(); renderer.setRenderTarget(gameRT); renderer.render(K.scene, gameCam); renderer.setRenderTarget(old); }
  const overC = document.createElement("canvas"); overC.width = 1024; overC.height = 640; const overT = new THREE.CanvasTexture(overC); overT.colorSpace = THREE.SRGBColorSpace;
  { const g = overC.getContext("2d"); g.fillStyle = "#030204"; g.fillRect(0, 0, 1024, 640); g.textAlign = "center"; g.fillStyle = "#ff3b47"; g.font = "400 112px Creepster, sans-serif"; g.fillText("THE NIGHT WINS", 512, 300); g.fillStyle = "#8a7f72"; g.font = "700 30px 'Chakra Petch', sans-serif"; g.fillText("WAVE 9 · THE LANTERN WENT OUT AT 3:07 AM", 512, 400); g.fillText("PRESS ANY KEY", 512, 520); overT.needsUpdate = true; }
  const morningLan = makeLantern({ power: 0 }); morningLan.group.position.set(-0.75, 0.79, -1.55); morningLan.group.scale.setScalar(0.7); bed.scene.add(morningLan.group); morningLan.set(0, 0, 0);

  // ---- overlays: the game HUD; the phone's battery
  function gameHud(light, title = null) {
    return (g, t) => { g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 10; g.font = "700 40px 'Chakra Petch', sans-serif"; g.fillStyle = "#f2e6c8"; g.fillText("WAVE 9", 60, 150);
      g.fillStyle = "rgba(10,8,6,.7)"; g.fillRect(60, 175, 420, 34); g.fillStyle = light > 0.35 ? "#ffc860" : "#ff5a3a"; g.fillRect(64, 179, 412 * clamp(light), 26); g.strokeStyle = "#f2e6c8"; g.lineWidth = 2; g.strokeRect(60, 175, 420, 34);
      g.font = "700 26px 'Chakra Petch', sans-serif"; g.fillStyle = "#f2e6c8"; g.fillText(`LIGHT ${Math.round(clamp(light) * 100)}%`, 500, 202); g.shadowBlur = 0; };
  }
  function battery(pct) { return (g, t) => { const x = W - 230, y = 70, low = pct <= 5; g.globalAlpha = 0.9; g.fillStyle = "#fff"; g.font = "700 38px 'Chakra Petch', sans-serif"; g.fillText(`${pct}%`, x, y + 32);
    g.strokeStyle = low ? "#ff3b3b" : "#fff"; g.lineWidth = 4; g.strokeRect(x + 98, y, 76, 38); g.fillStyle = low ? "#ff3b3b" : "#fff"; g.fillRect(x + 176, y + 11, 7, 16); if (!low || Math.sin(t * 8) > -0.3) g.fillRect(x + 104, y + 6, Math.max(4, 64 * pct / 100), 26); g.globalAlpha = 1; }; }

  // ================================================================= the hook
  const h1 = line("h01"), T_OUT = Math.min(2.4, wordT("h01", /^out/i) - 0.05), T_BACK = Math.min(2.8, T_OUT + 0.38);
  function hookFrame(tt, t) {
    K.towers.forEach((w) => (w.g.visible = false)); const out = tt >= T_OUT && tt < T_BACK, back = tt >= T_BACK;
    const fl = out ? 0 : back ? 1.25 * Math.max(0.75, Math.exp(-(tt - T_BACK) * 3)) : 1, flick = back ? 0.1 : lerp(0.12, 0.7, clamp((tt - 0.4) / (T_OUT - 0.4)));
    K.update(t, { mode: "ring", r: lerp(3.0, 2.5, clamp(tt / T_OUT)), light: fl, flick, eye: 1, towersOn: 0, ambient: 0.08, rim: out ? 0 : 1.6 });
    sK.root.visible = back; kFill.intensity = back ? 0.4 : 0; kFill.position.set(0, 1.3, 2.7);
    const cam = K.camera, cp = V(0.0, 1.15, 2.5);
    if (back) shadeAt(sK, V(0.02, 1.12, 2.02), { t, stoop: 0.7, level: true, nod: 0.05, tilt: -0.18, jaw: clamp((tt - T_BACK) / 0.18) * 0.85, twitch: 0.7, gaze: cp, glint: 1, smoke: 1 });
    const k = ease(clamp(tt / T_OUT)); aim(cam, V(0, lerp(1.25, 1.15, k), lerp(2.95, 2.5, k)), V(0, 1.0, -1.5), 46); if (back) { cam.position.z += 0.08; shake(cam, 0.02 * Math.exp(-(tt - T_BACK) * 4), t); } else hand(cam, 0.002, t);
    return { set: K, fx: { vignette: 0.8, chroma: back && tt < T_BACK + 0.2 ? 0.35 : 0, black: tt > T_BACK + 0.62 ? 1 : 0 } };
  }

  // ================================================================= the bedroom: blackout, the flashlight, the corner
  const BCAM = V(0.3, 1.58, 0.9), CORNER = V(-2.0, 0, -1.72);
  function lookYaw(cam, pos, yaw, pitch, fov) { aim(cam, pos, pos.clone().add(V(-Math.sin(yaw), pitch, -Math.cos(yaw))), fov); }
  function shadeInCorner(t, offset = 0, p = {}) { const at = CORNER.clone().lerp(BCAM.clone().setY(0), offset); sB.root.visible = true; sB.root.position.copy(at); sB.root.rotation.set(0, yawTo(at, BCAM), 0); sB.pose({ t, stoop: 0.16, level: true, nod: 0.15, tilt: 0.28 + Math.sin(t * 0.5) * 0.03, glint: 0.9, armL: { raise: 0.02 }, armR: { raise: 0.02 }, ...p }); }
  function dark(t, p = {}) { bed.jay.root.visible = false; bed.chair.visible = false; bed.update(t, { screenBright: 0, room: 0.05, lampOn: 0, led: 0, ...p }); }
  const CYAW = Math.atan2(BCAM.x - CORNER.x, BCAM.z - CORNER.z);   // the yaw that looks at the corner

  // ================================================================= the house: the run, the dark, the match, the lantern
  const MATCH = V(0.05, 1.12, 2.45), matchG = new THREE.Group(); Ho.scene.add(matchG);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.09, 6), new THREE.MeshStandardMaterial({ color: 0xd8c098 })); stick.rotation.z = 0.5; stick.position.set(0.02, -0.03, 0); matchG.add(stick);
  const headM = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), new THREE.MeshStandardMaterial({ color: 0x2a0a06 })); headM.position.set(-0.02, 0.008, 0); matchG.add(headM);
  const mFlame = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd080 })); mFlame.scale.set(0.8, 1.8, 0.8); mFlame.position.set(-0.02, 0.022, 0); matchG.add(mFlame);
  const mGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlow("255,170,80"), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); mGlow.scale.setScalar(0.09); mGlow.position.copy(mFlame.position); matchG.add(mGlow);
  const mLight = new THREE.PointLight(0xffa850, 0, 3, 2); mLight.position.set(-0.02, 0.03, 0.02); mLight.castShadow = true; matchG.add(mLight); matchG.position.copy(MATCH); matchG.visible = false;
  function match(t, on, k = 1) { matchG.visible = on; const f = k * (0.85 + 0.15 * Math.sin(t * 37) * Math.sin(t * 13)); mLight.intensity = on ? 0.45 * f : 0; mFlame.visible = on && k > 0.02; mGlow.material.opacity = 0.7 * f; mFlame.scale.set(0.8, 1.8 * (0.7 + 0.3 * k), 0.8); matchG.position.copy(MATCH).add(V(Math.sin(t * 19) * 0.004, Math.sin(t * 23) * 0.004, 0)); }
  function houseReset(t) { sH.root.visible = false; ring(t, false); match(t, false); kLan.set(t, 0, 0); kLan.group.visible = false; hFill.intensity = 0; torchH(Ho.camera, false); houseLights(1); Ho.update(t, {}); }

  const S = {
    "hook"(lt, s, t) { return hookFrame(t, t); },
    "game"(lt, s, t) {   // the payoff, black; Jay playing; the game: shadows on the trails; each one dims it; the night wins
      if (lt < s.lead) return hookFrame(t, t);
      const L = lt - s.lead, lan = wordT("n01", /^lantern/i) - s.t0, you = wordT("n01", /^you/i) - s.t0 - 0.1, reach = wordT("n02", /^reaches/i) - s.t0, goes = wordT("n03", /^out/i) - s.t0, wins = wordT("n03", /^wins/i) - s.t0 - 0.35;
      let light = 1; if (lt > reach) light = Math.max(0.3, 1 - Math.floor((lt - reach) / 0.55 + 1) * 0.17); if (lt > goes) light = 0;
      if (lt < you) {   // Jay at his PC, the game on the monitor
        renderGame(t, light); bed.jay.root.visible = true; bed.jay.root.position.set(0, 0, -0.45); bed.jay.root.rotation.set(0, Math.PI, 0); pose(bed.jay, "sit", t, { lean: 0.3, pitch: 0.05 }); bed.update(t, { screenTex: gameRT.texture, lampOn: 0.2, led: 1, room: 0.45 }); sB.root.visible = false;
        const k = ease(clamp(L / you)); aim(bed.camera, V(lerp(0.75, 0.45, k), lerp(1.5, 1.42, k), lerp(0.1, -0.55, k)), V(0, 1.18, -1.75), 46); hand(bed.camera, 0.002, t);
        return { set: bed, fx: { vignette: 0.75, black: clamp(1 - L / 0.3) }, state: { slams: [{ text: "LANTERN KEEP", t: s.t0 + lan, until: s.t0 + you, color: "#ffc860", y: 420, px: 120, font: "Creepster" }] } };
      }
      K.towers.forEach((w) => (w.g.visible = true)); sK.root.visible = false; kFill.intensity = 0;
      K.update(t, { mode: "walk", progress: t * 0.035 + (lt > reach ? (lt - reach) * 0.05 : 0), light, towersOn: lt > goes ? 0 : 1, flick: 0.12, ambient: lt > goes ? 0.15 : 1 });
      const k = ease(clamp((lt - you) / (s.dur - you))); aim(K.camera, V(Math.sin(0.4 + k * 0.5) * lerp(11, 7.5, k), lerp(9, 5.5, k), Math.cos(0.4 + k * 0.5) * lerp(11, 7.5, k)), V(0, 0.6, 0), 46);
      const st = { draw: gameHud(light) }; if (lt > wins) st.slams = [{ text: "THE NIGHT WINS", t: s.t0 + wins, color: "#ff3b47", y: 900, px: 150, font: "Creepster" }];
      return { set: K, fx: { vignette: 0.75 }, state: st };
    },
    "power"(lt, s, t) {   // 3:07. The power goes out.
      renderGame(t, 0.8); const off = wordT("n04", /^went/i) - s.t0, th = wordT("n04", /^three/i) - s.t0;
      bed.jay.root.visible = true; bed.jay.root.position.set(0, 0, -0.45); bed.jay.root.rotation.set(0, Math.PI, 0); sB.root.visible = false; pose(bed.jay, "sit", t, { lean: 0.3, pitch: 0.05, yaw: lt > off ? 0.4 * clamp((lt - off - 0.5) / 0.4) : 0 });
      if (lt < off) bed.update(t, { screenTex: gameRT.texture, lampOn: 0.2, led: 1, room: 0.45 }); else dark(t, { screenTex: gameRT.texture });
      const k = ease(clamp(lt / s.dur)); aim(bed.camera, V(lerp(-0.85, -0.7, k), lerp(1.45, 1.4, k), lerp(-0.1, -0.3, k)), V(-0.05, 1.2, -1.4), 46); hand(bed.camera, 0.002, t);
      return { set: bed, fx: { vignette: 0.8 }, state: { slams: [{ text: "3:07 AM", t: s.t0 + th, until: s.t0 + off, color: "#f2e6c8", y: 380, px: 120, font: "'Chakra Petch'" }] } };
    },
    "flash"(lt, s, t) {   // the flashlight sweeps the room... the corner
      dark(t); const n6 = s.L("n06"), some = wordT("n06", /^something/i) - s.t0;
      let yaw; if (lt < n6) yaw = lerp(0.05, -1.15, ease(clamp((lt - 0.3) / (n6 - 0.3)))); else yaw = lerp(-1.15, CYAW, ease(clamp((lt - n6) / Math.max(0.5, some - n6))));
      shadeInCorner(t); lookYaw(bed.camera, BCAM, yaw + Math.sin(t * 1.3) * 0.02, (lt > n6 ? lerp(-0.12, 0.08, ease(clamp((lt - n6) / Math.max(0.5, some - n6)))) : -0.12) + Math.sin(t * 0.9) * 0.02, 52); hand(bed.camera, 0.003, t); torchB(bed.camera, true);
      return { set: bed, fx: { vignette: 0.85 }, state: { draw: battery(4) } };
    },
    "rule"(lt, s, t) {   // the light off it: nothing there. Back on it: there (a little closer). He keeps it there.
      dark(t); const n8 = s.L("n08"), off0 = 0.6, off1 = n8 - 0.9;
      const away = lt > off0 && lt < off1, yaw = away ? CYAW + 0.6 * ease(clamp((lt - off0) / 0.5)) - 0.6 * ease(clamp((lt - off1 + 0.5) / 0.5)) : CYAW;
      if (away && lt > off0 + 0.35 && lt < off1 - 0.1) sB.root.visible = false; else shadeInCorner(t, lt > off1 ? 0.12 : 0);
      const push = ease(clamp((lt - n8) / (s.dur - n8))); const pos = BCAM.clone().lerp(V(-0.3, 1.58, 0.2), push * 0.5);
      lookYaw(bed.camera, pos, yaw, 0.08 + push * 0.04, lerp(52, 34, push)); hand(bed.camera, 0.0025, t); torchB(bed.camera, true);
      return { set: bed, fx: { vignette: 0.85 }, state: { draw: battery(lt > n8 ? (lt > n8 + 2.5 ? 2 : 3) : 4) } };
    },
    "flicker"(lt, s, t) { dark(t); shadeInCorner(t, 0.12); const fl = wordT("n09", /^flickered/i) - s.t0; const on = !(lt > fl && (Math.sin(lt * 47) > 0.2 || Math.sin(lt * 13) > 0.6));
      lookYaw(bed.camera, BCAM.clone().lerp(V(-0.3, 1.58, 0.2), 0.5), CYAW, 0.12, 34); hand(bed.camera, 0.003, t); torchB(bed.camera, on); return { set: bed, fx: { vignette: 0.85 }, state: { draw: battery(1) } }; },
    "run"(lt, s, t) {
      if (lt < s.lead) {   // off. On: halfway across the room. Off. On: at his face.
        dark(t); const cam = bed.camera, pos = BCAM.clone().lerp(V(-0.3, 1.58, 0.2), 0.5);
        if (lt < 0.25 || (lt >= 0.6 && lt < 0.95) || lt >= 1.5) { sB.root.visible = false; lookYaw(cam, pos, CYAW, -0.08, 34); torchB(cam, false); return { set: bed, fx: { vignette: 0.9, black: lt >= 1.5 ? 1 : 0 }, state: { draw: battery(1) } }; }
        lookYaw(cam, pos, CYAW, -0.06, 40); torchB(cam, true); cam.updateMatrixWorld(true);
        if (lt < 0.6) { shadeInCorner(t, 0.38, { twitch: 0.5 }); lookYaw(cam, pos, CYAW, 0.16, 40); torchB(cam, true); }
        else { const d = new THREE.Vector3(); cam.getWorldDirection(d); const face = pos.clone().addScaledVector(d, 0.42).add(V(0, -0.02, 0)); sB.root.visible = true; shadeAt(sB, face, { yaw: CYAW, t, stoop: 0.55, level: true, nod: 0.1, tilt: 0.2, jaw: clamp((lt - 0.95) / 0.15) * 0.9, twitch: 0.8, gaze: pos, glint: 1 }); shake(cam, 0.015, t); }
        return { set: bed, fx: { vignette: 0.9, chroma: lt >= 0.95 && lt < 1.15 ? 0.35 : lt >= 0.25 && lt < 0.4 ? 0.2 : 0 }, state: { draw: battery(1) } };
      }
      // down the stairs and into the kitchen, the beam swinging... and his phone dies
      houseReset(t); houseLights(0.6); const L = lt - s.lead, died = wordT("n10", /^died/i) - s.t0, k = clamp(L / (died - s.lead)), st = Ho.stairs, cam = Ho.camera;
      const z = lerp(st.topZ - 0.3, 1.6, ease(k)), y = z < st.bottomZ ? 3 * clamp((z - st.bottomZ) / (st.topZ - st.bottomZ)) : 0, x = lerp(2.75, 1.0, clamp((z - st.bottomZ) / 2.5));
      const pos = V(x, y + 1.55 + Math.abs(Math.sin(lt * 9)) * 0.04, z); aim(cam, pos, pos.clone().add(V(-0.5 * clamp((z - st.bottomZ) / 2), -0.18 - (z < st.bottomZ ? 0.25 : 0), 1)), 58);
      const on = lt < died; torchH(cam, on, V(Math.sin(lt * 5) * 0.4, -0.2, 1).normalize());
      return { set: Ho, fx: { vignette: 0.88, black: lt > died ? 1 : 0 }, state: { draw: battery(lt > died ? 0 : 1) } };
    },
    "dark"(lt, s, t) {   // total darkness... breathing... (two eyes, very close)
      houseReset(t); houseLights(0); const cam = Ho.camera; aim(cam, V(0.05, 1.35, 1.9), V(0.05, 1.15, 3), 52);
      const close = wordT("n11", /^close/i) - s.t0 + 0.4; if (lt > close - 0.2) { sH.root.visible = true; sH.root.traverse((o) => (o.visible = true)); shadeAt(sH, V(0.05, 1.36, 2.55), { yaw: Math.PI, t, stoop: 0.5, level: true, gaze: cam.position, glint: clamp((lt - close + 0.2) / 0.6) * 0.5, smoke: 0 }); }
      return { set: Ho, fx: { vignette: 0.95, black: lt > close - 0.2 ? 0 : 1 } };
    },
    "match"(lt, s, t) { return matchFrame(t); },
    "lantern"(lt, s, t) {
      if (lt < s.lead) return matchFrame(t);
      houseReset(t); houseLights(0.25); kLan.group.visible = true; const L = lt - s.lead, k = ease(clamp(L / (s.dur - s.lead))); kLan.set(t, 1, 0.15);
      ring(t, k > 0.45, 2.3, clamp((k - 0.45) / 0.2)); aim(Ho.camera, V(lerp(0.9, 1.9, k), lerp(1.5, 2.1, k), lerp(1.5, 0.2, k)), V(0.1, 0.9, 3.0), lerp(42, 56, k)); hand(Ho.camera, 0.0015, t);
      return { set: Ho, fx: { vignette: 0.85, black: clamp(1 - L / 0.4) } };
    },
    "viewer"(lt, s, t) {   // only gone while you can see them... the lantern dims, they come closer. Black.
      houseReset(t); houseLights(0.15); kLan.group.visible = true; const nowT = wordT("n15", /^now/i) - s.t0, k = clamp(lt / nowT); kLan.set(t, lerp(1, 0.15, k), 0.3 + 0.4 * k);
      ring(t, true, lerp(2.3, 1.3, ease(k)), 1); aim(Ho.camera, V(1.9, 2.1, 0.2), V(0.1, 0.9, 3.0), lerp(56, 44, k)); hand(Ho.camera, 0.0015, t);
      return { set: Ho, fx: { vignette: 0.9, black: clamp((lt - nowT) / 0.6) } };
    },
    "morning"(lt, s, t) {
      if (lt < s.lead) return lungeFrame(t, lt);
      bed.jay.root.visible = false; sB.root.visible = false; bed.update(t, { screenTex: overT, dawn: 0.6, lampOn: 0, led: 0, room: 0.85 });
      const k = ease(clamp((lt - s.lead) / (s.dur - s.lead))); aim(bed.camera, V(lerp(0.55, 0.2, k), lerp(1.45, 1.32, k), lerp(0.3, -0.7, k)), V(-0.15, 1.1, -1.7), 46); hand(bed.camera, 0.0015, t);
      return { set: bed, fx: { vignette: 0.6, black: clamp(1 - (lt - s.lead) / 0.5) } };
    },
    "cta"(lt, s, t) {
      if (lt > s.dur - 0.55 && lt < s.dur - 0.12) { const r = lungeFrame(t, 1.75); r.fx.black = 0; return r; }   // one of them, once more
      const L = s.L("n18"), pop = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop, show78: 0 });
      const k = ease(clamp(lt / s.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    },
  };
  // the match: struck in the dark... its face right beside the flame... it blows it out
  function matchFrame(t) {
    houseReset(t); houseLights(0); const cam = Ho.camera; aim(cam, V(0.02, 1.33, 2.05), MATCH.clone().add(V(-0.04, 0.0, 0)), 50); hand(cam, 0.0012, t);
    const since = t - (wordT("n12", /^match/i) + 0.05);
    if (since < 0) return { set: Ho, fx: { vignette: 0.95, black: 1 } };
    const blown = since > 1.55, k = blown ? 0 : Math.min(1, since / 0.08) * (since < 0.12 ? 1.25 : 1); match(t, !blown, k);
    if (since > 0.55 && !blown) { sH.root.visible = true; sH.root.traverse((o) => (o.visible = true)); shadeAt(sH, MATCH.clone().add(V(-0.11, 0.05, 0.07)), { yaw: Math.PI + 0.35, t, stoop: 0.55, level: true, nod: 0.05, tilt: 0.25, jaw: since > 1.25 ? 0.25 : 0, twitch: 0.3, gaze: cam.position, glint: 1, smoke: 0.7 }); }
    if (since > 0.55 && since < 0.75) shake(cam, 0.008, t);
    return { set: Ho, fx: { vignette: 0.9, chroma: since > 0.55 && since < 0.72 ? 0.25 : 0, black: blown ? 1 : 0 } };
  }
  // in the dark: two eyes open... it comes out of the dark at you
  function lungeFrame(t, lt) {
    houseReset(t); houseLights(0); const cam = Ho.camera; aim(cam, V(0.05, 1.4, 1.2), V(0.05, 1.4, 3), 46);
    if (lt < 1.0) return { set: Ho, fx: { vignette: 0.95, black: 1 } };
    sH.root.visible = true; sH.root.traverse((o) => (o.visible = true)); const k = clamp((lt - 1.5) / 0.14);
    shadeAt(sH, V(0.05, 1.4, lerp(2.6, 1.55, k)), { yaw: Math.PI, t, stoop: 0.5, level: true, nod: 0.05, tilt: 0.15, jaw: k * 0.95, twitch: k ? 0.8 : 0, gaze: cam.position, glint: 1, smoke: k ? 1 : 0.4 });
    if (lt < 1.5) sH.root.traverse((o) => { if (o.isMesh) o.visible = false; });   // only the eyes, at first
    hFill.position.set(0.05, 1.5, 1.35); hFill.intensity = k ? 1.1 : 0; if (k) shake(cam, 0.015, t);
    return { set: Ho, fx: { vignette: 0.9, chroma: k && lt < 1.75 ? 0.35 : 0, black: lt > 2.15 ? 1 : 0 } };
  }
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n17"), b = line("n18"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/horror/i, /racing/i, /heists/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  function route(sh, lt, t) { bed.jay.root.visible = true; bed.chair.visible = true; sB.root.visible = false; morningLan.group.visible = sh.id === "morning"; return S[sh.id](lt, sh, t); }
  route.sets = { K, bed, Ho, cta };
  return route;
}
