// Still Here: every shot. Jay plays Still Here alone at night, headphones on. The game's note says: if you hear your name
// from behind you, do not turn around. Then he hears it... in his headphones, then from the dark corner of his real
// room. He doesn't turn around; he holds his phone over his shoulder and takes a picture. Every flash, it's closer.
// In the morning his room is empty, and on floor nine of the game a new player is standing in the elevator: Jay.
import * as THREE from "three";
import { createBedroom } from "../../sets/bedroom.js";
import { createHospital } from "../../sets/hospital.js";
import { createCta } from "../../sets/cta.js";
import { makeJay, pose } from "../../jay.js";
import { makeHollow, makeDoll } from "../../creatures.js";
import { labelTexture } from "../../textures.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function place(cam, from, to, k, look, lookTo = look, fov = null) { cam.position.lerpVectors(from, to, k); cam.lookAt(new THREE.Vector3().lerpVectors(look, lookTo, k)); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; cam.rotation.z += Math.sin(t * 1.1) * amt * 0.5; }
function shake(cam, amt, t) { if (!amt) return; cam.position.x += Math.sin(t * 71) * amt; cam.position.y += Math.cos(t * 53) * amt; cam.rotation.z += Math.sin(t * 37) * amt * 0.4; }

export function makeShots(renderer, tl) {
  const bed = createBedroom({ headset: true }), hs = createHospital(), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const at = (id, lt = 0) => shot(id).t0 + lt, wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  bed.phone.visible = false;
  // ---- Jay's room at night: a fourth wall (so there's a corner behind him), the Hollow, his phone, the camera flash
  const wallM = new THREE.MeshStandardMaterial({ color: 0x2b2446, roughness: 0.95 });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.2), wallM); front.position.set(0, 1.6, 2.6); front.rotation.y = Math.PI; front.receiveShadow = true; bed.scene.add(front);
  const H = makeHollow(); bed.scene.add(H.root);
  const CORNER = V(-1.85, 0, 2.05);
  const J = bed.jay, phone = new THREE.Group(); J.J.elbow1.add(phone); phone.position.set(0, -0.42, 0.02); phone.visible = false;
  { const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.17, 0.012), new THREE.MeshStandardMaterial({ color: 0x111116, roughness: 0.3 })); phone.add(body);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); lens.position.set(0.025, 0.06, -0.008); phone.add(lens); phone.userData.lens = lens; }
  const flashL = new THREE.PointLight(0xf2f4ff, 0, 14, 1.4); bed.scene.add(flashL);
  const cornerL = new THREE.PointLight(0x7a88b8, 0, 2.6, 1.6); cornerL.position.set(-0.9, 2.4, 1.1); bed.scene.add(cornerL);   // just enough to catch it
  const phoneLight = new THREE.PointLight(0xffffff, 0, 2.5, 2); bed.scene.add(phoneLight);   // the phone left on the floor, torch on
  const floorPhone = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.17), new THREE.MeshStandardMaterial({ color: 0x111116, roughness: 0.3 })); floorPhone.position.set(0.6, 0.006, 0.55); floorPhone.rotation.y = 0.7; floorPhone.visible = false; bed.scene.add(floorPhone);
  const floorSet = new THREE.Group(); floorSet.visible = false; bed.scene.add(floorSet);   // his headphones on the floor
  { const band = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0x15151c, roughness: 0.35 })); band.rotation.x = -Math.PI / 2 + 0.2; floorSet.add(band);
    for (const s of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 16), band.material); cup.position.set(0.11 * s, 0.03, 0); cup.rotation.z = Math.PI / 2; floorSet.add(cup); } }
  floorSet.position.set(-0.35, 0.02, 0.15); floorSet.rotation.y = 0.5;
  // put the Hollow so its head ends up at `head`, facing `look`
  function hollowAt(head, look, p = {}) {
    const r = H.root; r.position.set(0, 0, 0); r.rotation.set(0, Math.atan2(look.x - head.x, look.z - head.z), 0); H.pose(p); r.updateMatrixWorld(true);
    const h = H.J.head.getWorldPosition(V(0, 0, 0)); r.position.add(head.clone().sub(h)); }
  function hollowStand(pos, look, p = {}) { const r = H.root; r.position.copy(pos); r.rotation.set(0, Math.atan2(look.x - pos.x, look.z - pos.z), 0); H.pose(p); }
  const seat = (lt, p = {}) => { J.root.position.set(0, 0, -0.45); J.root.rotation.set(0, Math.PI, 0); pose(J, "sit", lt, p); };
  const headJ = () => J.J.head.getWorldPosition(V(0, 0, 0));
  // ---- the game, small and blown up (like Still Here's own renderer): on his monitor, and full screen
  const gameRT = new THREE.WebGLRenderTarget(320, 200, { samples: 0 }); gameRT.texture.colorSpace = THREE.SRGBColorSpace; gameRT.texture.magFilter = gameRT.texture.minFilter = THREE.NearestFilter;
  const gameCam = new THREE.PerspectiveCamera(62, 320 / 200, 0.03, 60);
  const pixRT = new THREE.WebGLRenderTarget(270, 480, { samples: 0, type: THREE.HalfFloatType }); pixRT.texture.magFilter = pixRT.texture.minFilter = THREE.NearestFilter;
  const pix = { scene: new THREE.Scene(), camera: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), bloom: { strength: 0.35, radius: 0.3, threshold: 0.92 } };
  pix.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: pixRT.texture, toneMapped: false })));
  function renderTo(rt, cam) { const old = renderer.getRenderTarget(), ex = renderer.toneMappingExposure; renderer.setRenderTarget(rt); renderer.toneMappingExposure = 1; renderer.render(hs.scene, cam); renderer.setRenderTarget(old); renderer.toneMappingExposure = ex; }
  function inGame(t, camSet, opt = {}) { camSet(hs.camera); hs.update(t, opt); renderTo(pixRT, hs.camera); return pix; }   // full screen
  function onMonitor(t, camSet, opt = {}) { camSet(gameCam); const c = hs.camera; c.position.copy(gameCam.position); c.quaternion.copy(gameCam.quaternion); hs.update(t, opt); renderTo(gameRT, gameCam); }
  const walk = (cam, z, t, look = null, x = 0) => { aim(cam, V(x + Math.sin(t * 4.4) * 0.03, 1.55 + Math.abs(Math.sin(t * 4.4)) * 0.03, z), look || V(x * 0.5, 1.35, z - 6)); };
  const doll = makeDoll(); hs.scene.add(doll.root);
  // the player in the elevator on floor nine: Jay, head down, a name tag; his eyes go black
  const ghost = makeJay(); ghost.root.scale.setScalar(0.78); hs.car.add(ghost.root); ghost.root.position.set(0, 0, 0.1);
  const gtag = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture("JAY", { w: 512, h: 128, px: 90, color: "#ffffff" }), transparent: true, depthWrite: false, fog: false })); gtag.scale.set(0.9, 0.22, 1); gtag.position.y = 2.25; ghost.root.add(gtag);
  const voidM = new THREE.MeshBasicMaterial({ color: 0x000000 });
  ghost.root.visible = false;
  const hud = (text, t0, t1, y = 250) => ({ text, t: t0, until: t1, color: "#e8e0d0", y, px: 64 });

  // ---- the flashes: the room, black, lit only by the phone's flash (and the faint glow of his monitor behind him)
  const POV = V(0.22, 1.52, -0.28), POVLOOK = V(-1.25, 1.45, 2.2);
  function flashScene(lt, flashes, where, t) {   // flashes: times; where(i): the Hollow for flash i (null = not there), or for the dark between
    const last = flashes.filter((f) => lt >= f).length - 1, since = last >= 0 ? lt - flashes[last] : 99, k = last >= 0 ? Math.exp(-since / 0.11) : 0;
    seat(lt, { lean: 0.1 }); J.root.visible = false; bed.update(lt, { screenTex: gameRT.texture, screenBright: 0.18, lampOn: 0, led: 0, room: 0.04 });
    aim(bed.camera, POV, POVLOOK, 58); flashL.position.copy(bed.camera.position); bed.chair.visible = false;
    const w = where(last, since); H.root.visible = !!w; if (w) w();
    const d = w ? H.J.head.getWorldPosition(V(0, 0, 0)).distanceTo(POV) : 3; flashL.intensity = 9 * Math.pow(Math.max(0.35, d), 1.45) * k * (d < 1 ? 0.55 : 1);   // a real flash: falls off with distance
    return { k, last, since };
  }

  const hk = shot("hook"), hF = [0.12, Math.max(0.7, wordT("h01", /^flashed/i) - hk.t0 + 0.05), Math.max(1.4, wordT("h01", /^closer/i) - hk.t0 - 0.12)];
  const af = shot("after"), aL = af.lead, aF = [0.35, 1.55, 2.75], SCARE = aF[2];
  const faceAt = (since = 1) => { const d = POVLOOK.clone().sub(POV).normalize(); return POV.clone().addScaledVector(d, lerp(0.8, 0.5, clamp(since / 0.22))).add(V(0, -0.05, 0)); };   // it lunges at the lens
  const S = {
    "hook"(lt, s, t) {   // flash: it's by the door. flash: halfway. flash: its face.
      const r = flashScene(lt, hF, (i, since) => {
        if (i <= 0) return () => hollowStand(CORNER, CORNER.clone().add(V(-1, 0, 1)), { shine: 0, mouth: 0.6, tilt: 0.4, lean: 0.25, t });   // facing the corner
        if (i === 1) return () => hollowAt(V(-0.75, 1.95, 1.05), POV, { shine: 1, lean: 0.55, crane: 0.35, reach: 0.25, mouth: 0.9, tilt: 0.45, t });
        return () => hollowAt(faceAt(since), POV, { shine: 1, crane: -0.3, lean: 0.05, reach: 0.6, mouth: 1, tilt: 0.12 + Math.sin(since * 40) * 0.05 * clamp(since / 0.1), t });
      }, t);
      const scare = r.last === 2; if (scare) shake(bed.camera, 0.035 * Math.exp(-r.since / 0.4), lt);
      return { set: bed, exposure: 0.9, fx: { vignette: 0.85, gray: 0.5, flash: r.k > 0.8 && !scare ? 0.3 : 0, chroma: scare && r.since < 0.5 ? 0.8 * (1 - r.since / 0.5) : 0, red: scare ? 0.05 : 0, black: !scare && r.k < 0.05 ? 0.4 : 0 } };
    },
    "room"(lt, s, t) {   // the title; then Jay from the dark corner (something is watching him); then his face... and the corner behind him
      onMonitor(t, (c) => walk(c, 2 - lt * 0.6, t));
      const mid = wordT("n01", /^horror/i) - s.t0 - 0.2; seat(lt, { lean: 0.42, pitch: 0.05, click: lt * 3 }); bed.update(lt, { screenTex: gameRT.texture, screenBright: 1.0, lampOn: 0, led: 1, room: 0.25 });
      hollowStand(CORNER, headJ(), { shine: 0.45, mouth: 0.6, t, tilt: 0.3 });
      if (lt < s.lead) return { set: bed, fx: { black: 1, vignette: 0.9, chroma: lt < 0.15 ? 0.8 : 0 }, state: { slams: [{ text: "STILL HERE", t: s.t0 + 0.04, until: s.t0 + s.lead, color: "#ff2a2a", y: 900, px: 190, font: "Creepster", rot: Math.sin(lt * 50) * 0.01 }] } };
      if (lt < mid) { const k = ease(clamp((lt - s.lead) / (mid - s.lead))), br = Math.sin(lt * 1.6);   // its point of view: watching him, breathing; its fingers come into frame
        hollowStand(V(-1.75, 0, 1.75), headJ(), { shine: 0, reach: lerp(0.35, 0.62, k), lean: 0.2, mouth: 0.6, t }); H.J.head.visible = false; H.root.position.y -= 0.35;
        place(bed.camera, V(-1.72, 2.05, 1.72), V(-1.55, 1.98, 1.5), k, V(0, 1.0, -0.6), V(0, 1.05, -0.7), 52); bed.camera.position.y += br * 0.012; bed.camera.rotation.z += Math.sin(lt * 0.7) * 0.01;
        return { set: bed, fx: { vignette: 0.95 } }; }
      const h = headJ(), k = ease(clamp((lt - mid) / (s.dur - mid))); place(bed.camera, V(0.62, 1.32, -1.6), V(0.55, 1.3, -1.5), k, V(-0.55, 1.35, 0.6), V(-0.6, 1.38, 0.7), 50); hand(bed.camera, 0.002, t);   // his face, the corner over his shoulder
      return { set: bed, fx: { vignette: 0.85 } };
    },
    "game"(lt, s, t) {   // find the fuses. power the elevator. go down.
      const wp = wordT("n02", /^power/i) - s.t0 - 0.1, wg = wordT("n02", /^go/i) - s.t0 - 0.1, wt = wordT("n02", /^that/i) - s.t0 - 0.1; doll.root.visible = true; doll.root.position.set(0.2, 0, -26); doll.root.rotation.set(0, 0, 0);
      let st = {};
      if (lt < wp) { const k = clamp(lt / wp); hs.fuses[0].visible = k < 0.75; st = { slams: [hud(k < 0.75 ? "FUSES  0/3" : "FUSES  1/3", at("game", 0), at("game", wp))] };
        return { set: inGame(t, (c) => aim(c, V(0.35, lerp(1.5, 1.2, ease(k)), lerp(-0.6, -2.2, k)), V(0.6, 0.05, -3.2), 60), { torch: 1, display: "3" }), fx: { vignette: 0.8 }, state: st }; }
      if (lt < wg) { const k = clamp((lt - wp) / (wg - wp));   // the fuse box
        return { set: inGame(t, (c) => aim(c, V(-0.4, 1.5, lerp(-8.2, -9.2, k)), V(-1.55, 1.35, -10), 60), { torch: 1, display: "3" }), fx: { vignette: 0.8 }, state: { slams: [hud("FUSES  3/3", at("game", wp), at("game", wg))] } }; }
      if (lt < wt) { const k = clamp((lt - wg) / (wt - wg));   // the elevator, the red lamp
        return { set: inGame(t, (c) => aim(c, V(0, 1.55, lerp(-26.5, -28.5, k)), V(0, 1.5, -32.5), 60), { torch: 1, display: "3" }), fx: { vignette: 0.8 }, state: { slams: [hud("ELEVATOR  POWERED", at("game", wg), at("game", wt))] } }; }
      const k = clamp((lt - wt) / (s.dur - wt));   // the long corridor... and a doll sitting at the end of it
      return { set: inGame(t, (c) => walk(c, lerp(-16, -18.5, k), t, V(0.15, 0.6, -26)), { torch: 1, display: "3" }), fx: { vignette: 0.8 } };
    },
    "note"(lt, s, t) {   // floor three: the note on the floor (and the doll, right next to it now)
      const n4 = s.L("n04") - 0.3, k = ease(clamp(lt / s.dur)); doll.root.visible = true; doll.root.position.set(0.15, 0, -17.0); doll.root.rotation.set(0, 0.5, 0);
      const off = lt > s.dur - 0.55, near = clamp((lt - n4) / 1.2), tb = off ? (Math.sin(lt * 60) > 0.6 ? 0.25 : 0) : lerp(1, 0.4, near);
      const r = inGame(t, (c) => { if (lt < n4) walk(c, lerp(-13.5, -15.0, clamp(lt / n4)), t, V(-0.3, 0, -16.6)); else place(c, V(-0.28, 1.25, -15.7), V(-0.33, 0.62, -16.15), clamp((lt - n4) / (s.dur - n4 - 0.5)), V(-0.35, 0, -16.5), V(-0.35, 0, -16.5), 60); }, { torch: tb, display: "3" });
      void k; return { set: r, fx: { vignette: 0.85 }, state: { slams: [hud("FLOOR 3", at("note", 0.05), at("note", 1.2))] } };
    },
    "whisper"(lt, s, t) {   // his face: he hears it, in his headphones. His eyes go to the side.
      onMonitor(t, (c) => aim(c, V(-0.3, 0.6, -16.0), V(-0.35, 0, -16.5)), { torch: 0.6, display: "3" });
      const e = s.E("n05"), heard = lt > s.L("n05") + 0.6, side = clamp((lt - e - 0.3) / 0.25);
      seat(lt, { lean: 0.35, pitch: 0.05, fear: heard ? 0.45 + side * 0.4 : 0, noBlink: heard, pupil: heard ? 0.75 : 1 });
      for (const sd of [-1, 1]) J.J["pupil" + sd].position.x = 0.105 * sd + side * 0.035;   // eyes to the side, head still
      bed.update(lt, { screenTex: gameRT.texture, screenBright: 1.0, lampOn: 0, led: 1, room: 0.2 }); H.root.visible = false;
      const h = headJ(), k = ease(clamp(lt / s.dur)); place(bed.camera, V(h.x + 0.12, h.y - 0.02, h.z - 0.95), V(h.x + 0.05, h.y - 0.02, h.z - 0.62), k, V(h.x, h.y - 0.05, h.z), V(h.x, h.y - 0.04, h.z), 44);
      return { set: bed, fx: { vignette: 0.9 } };
    },
    "off"(lt, s, t) {   // slowly, the headphones come off. Silence.
      onMonitor(t, (c) => aim(c, V(-0.3, 0.6, -16.0), V(-0.35, 0, -16.5)), { torch: 0.6, display: "3" });
      const k = ease(clamp((lt - s.L("n06") - 0.2) / 2.2)); seat(lt, { lean: 0.2, fear: 0.75, noBlink: true, pupil: 0.7 });
      for (const sd of [-1, 1]) { J.J["shoulder" + sd].rotation.set(lerp(-0.95, -2.75, Math.min(1, k * 1.6)), 0, 0.35 * sd); J.J["elbow" + sd].rotation.x = lerp(-0.75, -1.9, Math.min(1, k * 1.6)); }
      J.J.headset.position.y = 0.5 * clamp((k - 0.45) / 0.55) * 0.4; J.J.headset.position.z = -0.1 * clamp((k - 0.45) / 0.55);
      bed.update(lt, { screenTex: gameRT.texture, screenBright: 1.0, lampOn: 0, led: 1, room: 0.2 }); H.root.visible = false;
      const h = headJ(); aim(bed.camera, V(h.x + 0.85, h.y + 0.05, h.z - 0.55), V(h.x, h.y - 0.02, h.z), 42); hand(bed.camera, 0.002, t);
      return { set: bed, fx: { vignette: 0.9 } };
    },
    "corner"(lt, s, t) {   // the dark corner behind him... the monitor flickers, and for a moment it's right behind his chair
      onMonitor(t, (c) => aim(c, V(-0.3, 0.6, -16.0), V(-0.35, 0, -16.5)), { torch: 0.6, display: "3" });
      const dc = wordT("n07", /^dark/i) - s.t0, e1 = s.L("e01") - 0.3; J.J.headset.visible = false;
      seat(lt, { lean: 0.15, fear: 0.9, noBlink: true, pupil: 0.6 }); J.J.spine.rotation.x -= 0.1;
      const flick = lt > e1 + 0.9 && lt < e1 + 1.5, on = flick ? (Math.sin(lt * 47) > 0.2 ? 1 : 0.05) : 1;
      bed.update(lt, { screenTex: gameRT.texture, screenBright: on, lampOn: 0, led: 0, room: 0.18 }); cornerL.intensity = lt > dc ? 0.9 : 0.35;
      if (flick && on < 0.5) hollowAt(V(-0.15, 1.75, 0.15), headJ(), { shine: 1, crane: 0.35, lean: 0.45, mouth: 1, reach: 0.15, t });   // in the dark frames: right behind him
      else hollowStand(CORNER, headJ(), { shine: lt > dc ? 0.8 : 0.4, mouth: 0.8, tilt: 0.35, t });
      const h = headJ();
      if (lt < dc) { aim(bed.camera, V(h.x + 0.12, h.y - 0.02, h.z - 0.9), V(h.x, h.y - 0.05, h.z), 44); }
      else if (lt < e1) { const k = ease(clamp((lt - dc) / (e1 - dc))); place(bed.camera, V(0.3, 1.3, -1.5), V(0.15, 1.45, -1.1), k, V(h.x, h.y, h.z), V(CORNER.x, 2.0, CORNER.z), lerp(44, 30, k)); }   // past him, into the corner
      else { const k = ease(clamp((lt - e1) / (s.dur - e1))); place(bed.camera, V(0.22, 1.22, -1.5), V(0.18, 1.22, -1.38), k, V(h.x - 0.05, h.y - 0.02, h.z + 0.4), V(h.x - 0.05, h.y - 0.02, h.z + 0.5), 46); }   // his face; the dark behind him
      hand(bed.camera, 0.002, t);
      return { set: bed, fx: { vignette: 0.9, chroma: flick && on < 0.5 ? 0.25 : 0 } };
    },
    "camera"(lt, s, t) {   // he doesn't turn around. The phone goes up over his shoulder.
      onMonitor(t, (c) => aim(c, V(-0.3, 0.6, -16.0), V(-0.35, 0, -16.5)), { torch: 0.6, display: "3" });
      const k = ease(clamp((lt - s.L("n08") - 0.9) / 2.0)); J.J.headset.visible = false; phone.visible = true;
      seat(lt, { lean: 0.1, fear: 0.95, noBlink: true, pupil: 0.55 }); J.J.shoulder1.rotation.set(lerp(-0.95, -2.9, k), 0, lerp(0.12, -0.25, k)); J.J.elbow1.rotation.x = lerp(-0.75, -0.9, k); phone.rotation.set(lerp(0, -1.2, k), 0, 0);
      const shut = lt > s.E("n08") - 0.6; J.J.eye1.scale.y = J.J["eye-1"].scale.y = shut ? 0.12 : J.J.eye1.scale.y; J.J.pupil1.visible = J.J["pupil-1"].visible = !shut;   // eyes squeezed shut
      bed.update(lt, { screenTex: gameRT.texture, screenBright: 1.0, lampOn: 0, led: 0, room: 0.18 }); hollowStand(CORNER, headJ(), { shine: 0.6, mouth: 0.8, t }); H.root.visible = false;
      const h = headJ(), c = ease(clamp(lt / s.dur)); place(bed.camera, V(h.x - 0.85, h.y + 0.05, h.z - 0.95), V(h.x - 0.72, h.y + 0.08, h.z - 0.8), c, V(h.x - 0.05, h.y + 0.2, h.z + 0.1), V(h.x - 0.05, h.y + 0.25, h.z + 0.1), 52);
      const fl = lt > s.dur - 0.12 ? 0.9 : 0; return { set: bed, fx: { vignette: 0.9, flash: fl } };
    },
    "after"(lt, s, t) {
      if (lt < aL) {   // flash: the corner is empty. flash: it's halfway across the room. flash: its face.
        const r = flashScene(lt, aF, (i, since) => {
          if (i === 0) return null;
          if (i === 1) return () => hollowAt(V(-0.4, 1.85, 0.75), POV, { shine: 1, lean: 0.6, crane: 0.4, reach: 0.45, mouth: 1, tilt: 0.5, t });
          if (i < 0) return null;
          return () => hollowAt(faceAt(since), POV, { shine: 1, crane: -0.3, lean: 0.05, reach: 0.7, mouth: 1, tilt: 0.12 + Math.sin(since * 40) * 0.05 * clamp(since / 0.1), t });
        }, t);
        if (r.last === 1 && r.since > 0.5) { const q = clamp((r.since - 0.5) / 0.6); hollowAt(V(lerp(-0.4, -0.05, q), lerp(1.85, 1.6, q), lerp(0.75, 0.3, q)), POV, { shine: 0.8, lean: 0.6, crane: 0.4, reach: 0.6, mouth: 1, t }); H.root.visible = true; }   // in the dark: only its eyes, coming
        const scare = r.last === 2, gone = scare && r.since > 0.75;
        if (scare && !gone) shake(bed.camera, 0.04 * Math.exp(-r.since / 0.5), lt);
        return { set: bed, exposure: 0.9, fx: { vignette: 0.85, gray: 0.5, flash: r.k > 0.8 && !scare ? 0.3 : 0, chroma: scare && !gone ? 0.9 * (1 - r.since / 0.75) : 0, red: scare && !gone ? 0.06 : 0, black: gone ? 1 : (r.k < 0.05 ? 0.45 : 0) } };
      }
      const n10 = s.L("n10") - 0.3, nm = wordT("n10", /^jay/i) - s.t0 - 0.12;
      if (lt < n10) {   // the next morning: his chair empty, headphones and phone on the floor, the game still on
        onMonitor(t, (c) => aim(c, V(0, 1.55, -29), V(0, 1.5, -32.5)), { torch: 0.8, display: "9", red: 1 });
        J.root.visible = false; H.root.visible = false; floorSet.visible = true; floorPhone.visible = true; phoneLight.position.set(0.6, 0.1, 0.55); phoneLight.intensity = 0.3;
        bed.update(lt, { screenTex: gameRT.texture, screenBright: 0.9, lampOn: 0, led: 0, dawn: 1, room: 1 }); bed.chair.rotation.y = 0.4 + Math.sin(lt * 0.4) * 0.05;
        const k = ease(clamp((lt - aL) / (n10 - aL))); place(bed.camera, V(1.55, 1.55, 1.0), V(1.0, 1.4, 0.3), k, V(-0.1, 0.6, -0.9), V(0, 1.1, -1.7), 50);
        return { set: bed, fx: { vignette: 0.7, flash: clamp(1 - (lt - aL) / 0.6) * 0.15 } };
      }
      // floor nine: the doors open... a player in the elevator, head down. JAY. His head comes up: black eyes
      ghost.root.visible = true; const up = clamp((lt - nm) / 0.12), op = clamp((lt - n10) / 1.4);
      pose(ghost, "stand", t, { pitch: lerp(0.75, -0.05, up), tilt: up * 0.38, noBlink: true }); ghost.J.mouth.visible = false; ghost.J.smile.visible = false;
      for (const sd of [-1, 1]) { ghost.J["eye" + sd].material = voidM; ghost.J["pupil" + sd].visible = false; }
      const k = ease(clamp((lt - n10) / (s.dur - n10)));
      const r = inGame(t, (c) => place(c, V(0, 1.5, -28.0), V(0, 1.48, -30.4), k, V(0, 1.3, -33.4), V(0, 1.45, -33.4), lerp(60, 44, k)), { torch: lerp(0.8, 0.25, op), display: "9", open: ease(op), carLit: op > 0 ? 1 : 0 });
      return { set: r, fx: { vignette: 0.85, chroma: lt > nm && lt < nm + 0.25 ? 0.5 : 0 }, state: { slams: [hud("FLOOR 9", at("after", n10), at("after", n10 + 1.6), 250)] } };
    },
    "cta"(lt, s, t) {   // Pulsebox... and one last look at it
      if (lt > s.dur - 0.5 && lt < s.dur - 0.12) {
        const r = flashScene(0.5, [0], () => () => hollowAt(faceAt(0.5), POV, { shine: 1, crane: -0.3, lean: 0.05, reach: 0.7, mouth: 1, t }), t); shake(bed.camera, 0.03, lt); void r;
        return { set: bed, exposure: 0.9, fx: { vignette: 0.85, chroma: 0.8, red: 0.06, flash: 0.1 } };
      }
      const L = s.L("n12"), pop = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop, show78: 0 });
      const k = ease(clamp(lt / s.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.25, vignette: 0.5 }, state: { cta: ctaTimes() } };
    },
  };
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n11"), b = line("n12"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/horror/i, /racing/i, /heists/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => {
    J.root.visible = true; H.root.visible = true; H.J.head.visible = true; cornerL.intensity = 0; J.J.headset.visible = true; J.J.headset.position.set(0, 0, 0); phone.visible = false; flashL.intensity = 0; phoneLight.intensity = 0;
    floorSet.visible = false; floorPhone.visible = false; ghost.root.visible = false; doll.root.visible = false; hs.fuses.forEach((f) => (f.visible = true)); bed.chair.rotation.set(0, 0, 0); bed.chair.visible = true;
    J.J.pupil1.visible = J.J["pupil-1"].visible = true; for (const sd of [-1, 1]) J.J["pupil" + sd].position.x = 0.105 * sd;
    return (S[sh.id] || S["room"])(lt, sh, t);
  };
  route.sets = { bed, hs, cta };
  return route;
}
