// 11:11: every shot. In Afterhours the mirrors open at 11:11. Jay brushes his teeth; the clock flips to 11:11. He blinks; his
// reflection doesn't. It moves a second late, then stops copying altogether and smiles. In the mirror, someone in a white
// mask stands in the doorway behind him; the real doorway is empty. Then the screen goes black and asks you to look at
// your own reflection in it. In the morning the mirror is cracked from the inside... and Jay is on the wrong side of it.
import * as THREE from "three";
import { createBedroom } from "../../sets/bedroom.js";
import { createBathroom } from "../../sets/bathroom.js";
import { createCta } from "../../sets/cta.js";
import { pose } from "../../jay.js";
import { makeMasked } from "../../creatures.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function place(cam, from, to, k, look, lookTo = look, fov = null) { cam.position.lerpVectors(from, to, k); cam.lookAt(new THREE.Vector3().lerpVectors(look, lookTo, k)); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; cam.rotation.z += Math.sin(t * 1.1) * amt * 0.5; }
function shake(cam, amt, t) { if (!amt) return; cam.position.x += Math.sin(t * 71) * amt; cam.position.y += Math.cos(t * 53) * amt; cam.rotation.z += Math.sin(t * 37) * amt * 0.4; }

export function makeShots(renderer, tl) {
  const B = createBathroom(), bed = createBedroom({ headset: true, lamp: true }), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const at = (id, lt = 0) => shot(id).t0 + lt, wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  bed.phone.visible = false;
  const J = B.jay, R = B.mirrorJay, MZ = B.MZ, voidM = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const X = makeMasked(); B.mirror.add(X.root); X.root.position.set(B.DOORX, 0, B.Z1 + 0.35); X.root.rotation.y = Math.PI;   // in the mirror's doorway only
  const X2 = makeMasked(); B.scene.add(X2.root); X2.root.visible = false;   // for the lunge at the camera
  const STAND = V(0.05, 0, -0.62);
  // brushing teeth (arm up, the hand going side to side); `go` 0..1 how hard
  function brushPose(rig, t, { go = 1, raise = 1, p = {} } = {}) {
    pose(rig, "stand", t, p); const j = rig.J; j.shoulder1.rotation.set(lerp(0, -2.25, raise), 0, lerp(0.12, -0.35, raise)); j.elbow1.rotation.x = lerp(-0.15, -2.05, raise);
    j.shoulder1.rotation.z += Math.sin(t * 22) * 0.12 * go * raise; j.shoulder1.rotation.x += Math.sin(t * 22 + 1) * 0.05 * go * raise; }
  function put(rig) { rig.root.position.copy(STAND); rig.root.rotation.set(0, Math.PI, 0); }
  const mirrorFace = () => R.J.head.getWorldPosition(V(0, 0, 0)), realFace = () => J.J.head.getWorldPosition(V(0, 0, 0));
  const OS = (k = 0) => [V(lerp(0.62, 0.5, k), lerp(1.78, 1.72, k), lerp(0.4, 0.05, k)), V(0.0, 1.45, 2 * MZ + 0.62)];   // over his right shoulder, at the face in the glass
  function eyes(rig, { closed = false, black = false } = {}) { const j = rig.J; for (const s of [-1, 1]) { if (closed) j["eye" + s].scale.y = 0.1; j["pupil" + s].visible = !closed && !black; j["eye" + s].material = black ? voidM : rig.eyeMat || (rig.eyeMat = j["eye" + s].material); } }
  // the game (Afterhours) on his monitor: the town at night and a mirror in red that opens at 11:11
  const gc = document.createElement("canvas"); gc.width = 1024; gc.height = 640; const gg = gc.getContext("2d"), gtex = new THREE.CanvasTexture(gc); gtex.colorSpace = THREE.SRGBColorSpace;
  function drawGame(t, mask) { const g = gg; const gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, "#07070f"); gr.addColorStop(1, "#160612"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 640);
    g.fillStyle = "#0d0d18"; for (let i = 0; i < 9; i++) g.fillRect(i * 120 - 20, 400 - (i % 3) * 60, 100, 300); g.textAlign = "center"; g.textBaseline = "middle";
    g.save(); g.translate(512, 300); g.strokeStyle = "#ff2e4d"; g.lineWidth = 14; g.shadowColor = "#ff2e4d"; g.shadowBlur = 30; g.beginPath(); g.ellipse(0, 0, 130, 190, 0, 0, 7); g.stroke(); g.shadowBlur = 0;
    const mg = g.createRadialGradient(0, 0, 10, 0, 0, 190); mg.addColorStop(0, `rgba(53,224,255,${0.35 + 0.15 * Math.sin(t * 4)})`); mg.addColorStop(1, "rgba(10,10,30,.9)"); g.fillStyle = mg; g.beginPath(); g.ellipse(0, 0, 124, 184, 0, 0, 7); g.fill();
    if (mask) { g.globalAlpha = mask; g.fillStyle = "#efe9df"; g.beginPath(); g.ellipse(0, -10, 60, 82, 0, 0, 7); g.fill(); g.fillStyle = "#050404"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 24, -26, 16, 5, s * -0.3, 0, 7); g.fill(); } g.strokeStyle = "#8a0f14"; g.lineWidth = 4; g.beginPath(); g.moveTo(-44, 22); g.quadraticCurveTo(0, 58, 44, 22); g.stroke(); g.globalAlpha = 1; }
    g.restore(); g.font = "700 60px 'Chakra Petch', sans-serif"; g.fillStyle = "#f6f1ea"; g.fillText("AFTERHOURS", 512, 70); g.font = "700 96px 'Chakra Petch', sans-serif"; g.fillStyle = "#ff2e4d"; g.fillText("11:11", 512, 560);
    g.font = "700 28px 'Chakra Petch', sans-serif"; g.fillStyle = "#35e0ff"; g.fillText("THE MIRRORS ARE OPEN", 512, 610); gtex.needsUpdate = true; }

  const hk = shot("hook"), st = Math.max(0.9, wordT("h01", /^stopped/i) - hk.t0 - 0.1);
  const S = {
    "hook"(lt, s, t) {   // brushing; his reflection brushing... then it stops, and stares, while he keeps going
      B.update(t, { clock: "11:11" }); put(J); put(R); brushPose(J, t); const stop = lt > st;
      brushPose(R, stop ? st + hk.t0 : t, { go: stop ? 0 : 1, p: { tilt: stop ? 0.12 * clamp((lt - st) / 0.6) : 0, noBlink: true, smile: lt > s.dur - 0.5 ? 0.35 : 0 } });
      const k = ease(clamp(lt / s.dur)), [p, l] = OS(k); aim(B.camera, p, l, 42); hand(B.camera, 0.002, t);
      return { set: B, fx: { vignette: 0.75 } };
    },
    "game"(lt, s, t) {   // Afterhours on his monitor; at 11:11 the mirrors open... and things come out
      const co = wordT("n01", /^come/i) - s.t0 - 0.15; drawGame(t, lt > co ? clamp((lt - co) / 0.25) : 0);
      bed.jay.root.position.set(0, 0, -0.45); bed.jay.root.rotation.set(0, Math.PI, 0); pose(bed.jay, "sit", lt, { lean: 0.35, fear: lt > co ? 0.5 : 0 }); bed.update(lt, { screenTex: gtex, lampOn: 0.4, led: 1, room: 0.5 });
      if (lt < s.lead) return { set: bed, fx: { black: 1, vignette: 0.9 }, state: { slams: [{ text: "11:11", t: s.t0 + 0.04, until: s.t0 + s.lead, color: "#ff2e4d", y: 900, px: 230, font: "Creepster" }] } };
      const k = ease(clamp((lt - s.lead) / (s.dur - s.lead))); place(bed.camera, V(0.7, 1.5, 0.0), V(0.3, 1.32, -0.75), k, V(0, 1.15, -1.75), V(0, 1.2, -1.8), 46); hand(bed.camera, 0.002, t);
      return { set: bed, fx: { vignette: 0.75, chroma: lt > co && lt < co + 0.2 ? 0.4 : 0 } };
    },
    "bath"(lt, s, t) {   // 11:10, brushing (from the doorway); the clock flips to 11:11; he looks up at the mirror (normal)
      const flip = wordT("n03", /^hit/i) - s.t0, up = wordT("n03", /^looked/i) - s.t0 - 0.1; const ck = lt < flip ? "11:10" : "11:11"; B.update(t, { clock: ck });
      put(J); put(R); brushPose(J, t, { p: { pitch: lt < up ? 0.35 : 0 } }); brushPose(R, t, { p: { pitch: lt < up ? 0.35 : 0 } });
      if (lt < flip - 0.3) { const k = ease(clamp(lt / (flip - 0.3))); place(B.camera, V(-0.45, 1.6, 1.45), V(-0.3, 1.55, 1.1), k, V(0.05, 1.2, -0.9), V(0.05, 1.25, -1.0), 50); }   // from the doorway
      else if (lt < up) { aim(B.camera, V(-0.32, 1.03, -0.98), V(-0.45, 0.94, -1.15), 38); }   // the clock
      else { const k = ease(clamp((lt - up) / (s.dur - up))), [p, l] = OS(k); aim(B.camera, p, l, 42); }
      hand(B.camera, 0.002, t);
      return { set: B, fx: { vignette: 0.75 } };
    },
    "blink"(lt, s, t) {   // he blinks (from the mirror's side: his eyes shut)... his reflection's don't. It stares. (What would you do?)
      B.update(t, { clock: "11:11" }); put(J); put(R); const bl = wordT("n04", /^blinked/i) - s.t0, cut = wordT("n04", /^reflection/i) - s.t0 - 0.15;
      pose(J, "stand", t, { noBlink: true }); pose(R, "stand", t, { noBlink: true, pupil: lt > cut ? 0.75 : 1 }); const shut = lt > bl && lt < bl + 0.35; eyes(J, { closed: shut });
      if (lt < cut) { const f = realFace(); aim(B.camera, V(f.x + 0.12, f.y + 0.02, MZ + 0.12), V(f.x, f.y - 0.03, f.z), 40); }   // his face (from the glass)
      else { const k = ease(clamp((lt - cut) / (s.dur - cut))), f = mirrorFace(); place(B.camera, V(0.3, 1.52, -0.88), V(0.18, 1.5, -1.12), k, f, f, lerp(40, 26, k)); }   // the reflection: eyes open, staring
      return { set: B, fx: { vignette: 0.8 } };
    },
    "lag"(lt, s, t) {   // he lifts his hand; the reflection lifts its hand... a second later
      B.update(t, { clock: "11:11" }); put(J); put(R); const h0 = s.L("n05") + 0.3, lag = 1.0;
      const lift = (u) => ease(clamp((u - h0) / 1.1)); pose(J, "stand", t, { noBlink: false }); pose(R, "stand", t - lag, { noBlink: true });
      J.J["shoulder-1"].rotation.set(-1.9 * lift(lt), 0, -0.2 * lift(lt)); J.J["elbow-1"].rotation.x = -0.5 * lift(lt);
      R.J["shoulder-1"].rotation.set(-1.9 * lift(lt - lag), 0, -0.2 * lift(lt - lag)); R.J["elbow-1"].rotation.x = -0.5 * lift(lt - lag);
      const [p, l] = OS(0); aim(B.camera, V(0.78, 1.72, 0.5), V(-0.05, 1.4, MZ), 48); void p; void l; hand(B.camera, 0.002, t);
      return { set: B, fx: { vignette: 0.8 } };
    },
    "smile"(lt, s, t) {   // he stops. It doesn't. It smiles, too wide; its eyes go black
      B.update(t, { clock: "11:11", flicker: lt > s.dur - 1.0 ? 1 : 0, mirrorLight: lerp(1, 0.55, clamp(lt / s.dur)) }); put(J); put(R); const sm = wordT("n06", /^smiled/i) - s.t0 - 0.5, g = ease(clamp((lt - sm) / 0.9));
      pose(J, "stand", t, { fear: 0.5, noBlink: true }); J.J["shoulder-1"].rotation.set(-1.9, 0, -0.2); J.J["elbow-1"].rotation.x = -0.5;
      pose(R, "stand", t, { noBlink: true, smile: 0.2 + g * 1.4, tilt: 0.25 * g }); R.J["shoulder-1"].rotation.set(-1.9, 0, -0.2); R.J["elbow-1"].rotation.x = -0.5; R.J.smile.scale.x *= 1 + g * 0.8;
      eyes(R, { black: lt > sm + 0.9 });
      const f = mirrorFace(), k = ease(clamp(lt / s.dur)); place(B.camera, V(0.3, 1.52, -0.9), V(0.16, 1.5, -1.15), k, f, f, lerp(36, 22, k));
      return { set: B, fx: { vignette: 0.85 } };
    },
    "mask"(lt, s, t) {   // in the reflection, behind him: the white mask in the doorway
      B.update(t, { clock: "11:11", mirrorLight: 0.5 }); put(J); put(R); pose(J, "stand", t, { fear: 0.8, noBlink: true }); pose(R, "stand", t, { noBlink: true, smile: 1.6 }); eyes(R, { black: true });
      X.root.visible = true; X.pose({ tilt: 0.3, t }); const wd = wordT("n07", /^white/i) - s.t0 - 0.3;
      const k = ease(clamp((lt - wd) / (s.dur - wd))), door = V(B.DOORX, 1.9, 2 * MZ - (B.Z1 + 0.35));   // where the mask looks to be, through the glass
      if (lt < wd) { const [p, l] = OS(0.3); aim(B.camera, p, l, 42); } else place(B.camera, V(0.62, 1.76, 0.25), V(0.5, 1.72, -0.2), k, V(-0.1, 1.55, MZ), door, lerp(42, 20, k));
      return { set: B, fx: { vignette: 0.85 } };
    },
    "turn"(lt, s, t) {   // he turns around: the doorway is empty
      B.update(t, { clock: "11:11", flicker: 0, mirrorLight: 0.5 }); put(R); X.root.visible = true; X.pose({ tilt: 0.3, t }); const tr = ease(clamp((lt - s.L("n08") - 0.1) / 0.6));
      J.root.position.copy(STAND); J.root.rotation.set(0, lerp(Math.PI, 0.25, tr), 0); pose(J, "stand", t, { fear: 0.9, noBlink: true }); pose(R, "stand", t, { noBlink: true, smile: 1.6 }); eyes(R, { black: true });
      const k = ease(clamp((lt - s.L("n08") - 0.6) / 1.8)); place(B.camera, V(0.62, 1.62, -1.25), V(0.5, 1.55, -1.05), k, V(-0.2, 1.3, 0.8), V(B.DOORX, 1.2, B.Z1), lerp(52, 40, k));   // from by the mirror: past him, at the real doorway   // the real doorway: nothing
      return { set: B, fx: { vignette: 0.85 } };
    },
    "viewer"(lt, s, t) {   // black. Look at your own reflection in your screen.
      B.update(t); return { set: B, fx: { black: 1, vignette: 0 } };
    },
    "after"(lt, s, t) {
      const lunge = 1.7, gone = lunge + 0.75;
      if (lt < s.lead) {   // ...silence... then it's in your screen
        if (lt < lunge || lt > gone) { B.update(t); return { set: B, fx: { black: 1, vignette: 0 } }; }
        const d = lt - lunge; B.update(t, { light: 0.45, clock: "11:11" }); J.root.visible = false; R.root.visible = false; X2.root.visible = true;
        aim(B.camera, V(0.0, 1.55, -0.95), V(0.0, 1.55, 1.0), 50); const fwd = V(0, 0, 1), head = B.camera.position.clone().addScaledVector(fwd, lerp(1.0, 0.6, clamp(d / 0.12)));
        X2.root.position.set(0, 0, 0); X2.root.rotation.set(0, Math.PI, 0); X2.pose({ tilt: 0.35 - d * 0.3, lean: 0.3, reach: 0.6, t }); X2.root.updateMatrixWorld(true); X2.root.position.add(head.clone().sub(X2.J.head.getWorldPosition(V(0, 0, 0))));
        shake(B.camera, 0.035 * Math.exp(-d / 0.5), lt);
        return { set: B, fx: { vignette: 0.85, chroma: 0.35, red: 0.05 } };
      }
      // the morning: the mirror cracked; the bathroom empty... and in the glass, Jay, hands on it from the inside
      B.update(t, { clock: "7:42", crack: 1, morning: 1, light: 0.4 }); J.root.visible = false; X.root.visible = false;
      put(R); pose(R, "stand", t, { fear: 1, noBlink: true }); for (const sd of [-1, 1]) { R.J["shoulder" + sd].rotation.set(-1.75, 0, -0.35 * sd); R.J["elbow" + sd].rotation.x = -1.2; }
      R.root.position.set(STAND.x, 0, -1.15); eyes(R, {});
      const k = ease(clamp((lt - s.lead) / (s.dur - s.lead))); place(B.camera, V(0.3, 1.55, 0.9), V(0.12, 1.5, -0.35), k, V(0, 1.45, MZ), V(0, 1.5, MZ), lerp(48, 34, k)); hand(B.camera, 0.002, t);
      return { set: B, fx: { vignette: 0.75, flash: clamp(1 - (lt - s.lead) / 0.5) * 0.12 } };
    },
    "cta"(lt, s, t) {   // Pulsebox... and the mask, once more
      if (lt > s.dur - 0.5 && lt < s.dur - 0.12) { B.update(t, { light: 0.45 }); J.root.visible = false; R.root.visible = false; X2.root.visible = true; aim(B.camera, V(0, 1.55, -0.95), V(0, 1.55, 1), 50);
        const head = V(0, 1.55, -0.33); X2.root.position.set(0, 0, 0); X2.root.rotation.set(0, Math.PI, 0); X2.pose({ tilt: 0.2, lean: 0.3, t }); X2.root.updateMatrixWorld(true); X2.root.position.add(head.clone().sub(X2.J.head.getWorldPosition(V(0, 0, 0)))); shake(B.camera, 0.03, lt);
        return { set: B, fx: { vignette: 0.85, chroma: 0.35, red: 0.05 } }; }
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
  const route = (sh, lt, t) => { J.root.visible = true; R.root.visible = true; X.root.visible = false; X2.root.visible = false; eyes(J, {}); eyes(R, {}); B.brushes.forEach((b) => (b.visible = true)); return (S[sh.id] || S["bath"])(lt, sh, t); };
  route.sets = { B, bed, cta };
  return route;
}
