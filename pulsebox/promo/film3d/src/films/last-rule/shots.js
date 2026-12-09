// THE LAST RULE (Night Shift). You work the register at the Starlite, 11 PM to 5 AM, ten nights; the clipboard gets two
// new rules every night, break three and the night shift keeps you. Cold open: you are looking down at the counter
// because the customer has no reflection in the glass... and it bends down into your face. Then: pump 4 (something
// standing beyond it in the fog), your reflection moving when you don't (look down; when you look up, something is
// standing behind you in the glass), the camera showing someone you can't see, "Ray" at the door before 5:01. You follow
// every rule for ten nights. At 5:01 Ray walks in smiling too wide: you're perfect for this place, you never have to
// leave; the back door locks itself. One more rule: if something behind you starts whistling, don't turn around.
// The Starlite is src/sets/starlite.js; the things are the Guest (src/guest.js): one at the counter / behind you,
// one wearing Ray, one in the glass wearing you.
import * as THREE from "three";
import { createStarlite, FRONT, CTR, EYE, PUMPS } from "../../sets/starlite.js";
import { makeGuest, makeHand, guestSkin } from "../../guest.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const sm = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920;
const decay = (x, k = 6) => (x < 0 ? 0 : Math.exp(-x * k));
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; }
function shake(cam, amt, t) { if (!amt) return; cam.position.x += Math.sin(t * 71) * amt; cam.position.y += Math.cos(t * 53) * amt; cam.rotateZ(Math.sin(t * 37) * amt * 0.8); }
const setLayer = (g, n) => g.root.traverse((o) => o.layers.set(n));

export async function makeShots(renderer, tl) {
  const S = await createStarlite(renderer), cam = S.camera;
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };

  // ---- the three of them
  const G = makeGuest(), R = makeGuest(), D = makeGuest(); [G, R, D].forEach((g) => S.scene.add(g.root));
  G.coatM.color.setHex(0x0b0c0d); G.skin.color.setHex(0x55585c);
  R.coatM.color.setHex(0x1c3328); R.root.scale.setScalar(0.9);   // Ray: the Starlite's green polo... on something too long
  D.coatM.color.setHex(0x4a1214); D.root.scale.setScalar(0.84);   // you: the clerk's maroon, a normal height
  { // Ray's cap, moustache and name tag; your blank name tag
    const capM = new THREE.MeshStandardMaterial({ color: 0x1a2a22, roughness: 0.8 });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.092, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), capM); cap.scale.set(1, 0.72, 1.08); cap.position.set(0, 0.035, -0.004); R.head.add(cap);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.006, 24, 1, false, -Math.PI * 0.5, Math.PI), capM); brim.position.set(0, 0.04, 0.07); brim.rotation.x = 0.12; brim.scale.z = 1.2; R.head.add(brim);
    const mus = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.05, 4, 8), new THREE.MeshStandardMaterial({ color: 0x2a1e16, roughness: 0.9 })); mus.visible = false;
    const tagC = document.createElement("canvas"); tagC.width = 256; tagC.height = 96; const g = tagC.getContext("2d"); g.fillStyle = "#e8e4d8"; g.fillRect(0, 0, 256, 96); g.fillStyle = "#b01e24"; g.fillRect(0, 0, 256, 26); g.fillStyle = "#14161a"; g.font = "700 54px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillText("RAY", 128, 82);
    const tagT = new THREE.CanvasTexture(tagC); tagT.colorSpace = THREE.SRGBColorSpace;
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.034), new THREE.MeshStandardMaterial({ map: tagT, roughness: 0.4 })); tag.position.set(0.075, 0.66, 0.112); R.hips.add(tag);
    const blankC = document.createElement("canvas"); blankC.width = 256; blankC.height = 96; const b = blankC.getContext("2d"); b.fillStyle = "#e8e4d8"; b.fillRect(0, 0, 256, 96); b.fillStyle = "#b01e24"; b.fillRect(0, 0, 256, 26);
    const blankT = new THREE.CanvasTexture(blankC); blankT.colorSpace = THREE.SRGBColorSpace;
    const tag2 = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.034), new THREE.MeshStandardMaterial({ map: blankT, roughness: 0.4 })); tag2.position.set(0.075, 0.66, 0.112); D.hips.add(tag2);
  }
  // its hands on the counter (the hook), with sleeves up to its shoulders
  const hands = [-1, 1].map((sd) => { const h = makeHand({ side: -sd, skin: guestSkin({ repeat: [9, 9], color: 0x6e7276 }) }); S.scene.add(h.root); return h; });
  const sleeves = hands.map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, 1, 16), G.coatM); m.castShadow = true; S.scene.add(m); return m; });
  function between(mesh, a, b) { const d = b.clone().sub(a); mesh.position.copy(a).addScaledVector(d, 0.5); mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); mesh.scale.set(1, d.length(), 1); }
  // the clerk seen from the ceiling camera (a dark shape: shoulders, a head bowed over the clipboard)
  const clerk = new THREE.Group(); S.scene.add(clerk);
  { const shirt = new THREE.MeshStandardMaterial({ color: 0x3a0e10, roughness: 0.85 }), skin = new THREE.MeshStandardMaterial({ color: 0x8a6a58, roughness: 0.7 }), hair = new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 0.8 }), jeans = new THREE.MeshStandardMaterial({ color: 0x1a1e2a, roughness: 0.9 });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.5, 6, 16), shirt); torso.scale.z = 0.62; torso.position.y = 1.28; clerk.add(torso);
    for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.8, 4, 10), jeans); leg.position.set(0.1 * s, 0.48, 0); clerk.add(leg); const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.5, 4, 10), shirt); arm.position.set(0.24 * s, 1.18, -0.12); arm.rotation.x = 0.6; clerk.add(arm); }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 16), skin); head.scale.set(0.95, 1.1, 1); head.position.set(0, 1.72, -0.06); clerk.add(head);
    const hcap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair); hcap.position.copy(head.position); hcap.rotation.x = -0.4; clerk.add(hcap);
    clerk.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }

  // put a Guest so that its face lands on `face`, facing yaw (0 = facing +z, toward the clerk's side)
  function guestAt(g, face, { yaw = 0, ...p } = {}) { g.root.position.set(0, 0, 0); g.root.rotation.set(0, yaw, 0); g.pose(p); g.root.updateMatrixWorld(true); const f = g.facePos(); g.root.position.add(face.clone().sub(f)); g.root.updateMatrixWorld(true); }
  function standAt(g, x, z, yaw, p = {}) { g.root.position.set(x, 0, z); g.root.rotation.set(0, yaw, 0); g.pose(p); }
  // "you": stand the clerk's double right behind the camera (only the glass sees it)
  let pendingYou = null;
  function you(p = {}, at = null, back = 0.32) { pendingYou = [p, at && at.clone(), back]; D.root.visible = true; }
  function placeYou(p = {}, at = cam.position, back = 0.32) { D.root.visible = true; setLayer(D, 0); standAt(D, at.x, at.z + back, Math.PI, { stoop: 0.06, level: true, ...p }); D.root.position.y = at.y - 1.63 - 0.02;
    D.root.updateMatrixWorld(true); const f = D.facePos(); D.root.position.y += at.y + 0.02 - f.y; S.youFill.position.set(at.x, at.y + 0.1, at.z - 0.75); S.youFill.intensity = p.fill ?? 1.6; }
  const hideAll = () => { G.root.visible = R.root.visible = D.root.visible = false; clerk.visible = false; [G, R, D].forEach((g) => setLayer(g, 0)); hands.forEach((h) => (h.root.visible = false)); sleeves.forEach((m) => (m.visible = false)); G.arms.forEach((a) => (a.sh.visible = true)); S.youFill.intensity = 0; };
  const POV = (look, fov = 50, p = EYE) => aim(cam, p.clone(), look, fov);
  const scare = (k) => ({ chroma: k > 0 && k < 0.18 ? 0.4 : 0, flash: k > 0 && k < 0.06 ? 0.35 : 0 });

  // ================================================================= the shots
  const T_STOP = 1.7, T_FIN = 2.5;   // (the cta shot: the whistling stops at T_STOP; it's beside you at T_FIN)
  const SH = {
    // ---- cold open: you are looking down (the rule). Long grey fingers on the counter. It has no reflection. It bends down into your face.
    hook(lt, s, t) { return hookFrame(lt, t, line("h1").t + line("h1").edur + 0.32); },
    station(lt, s, t) {
      const hk = shot("hook"), drop = line("h1").t + line("h1").edur + 0.32; if (lt < 0.25) return hookFrame(hk.dur + lt, t, drop);
      if (lt < 1.15) return { fx: { black: 1 } };
      // the Starlite from across Route 9: the canopy, pumps 1-4, the store glowing in the rain; something by the fence
      const k = ease(clamp((lt - 1.15) / (s.dur - 1.15))); S.update(t, { car: 0.15 + t * 0.012, reflK: 0.1 }); hideAll();
      G.root.visible = true; standAt(G, 9.2, -16.4, -0.5, { t, stoop: 0.14, nod: 0.25, tilt: 0.12 });
      aim(cam, V(lerp(-4.5, -3.6, k), lerp(1.5, 1.65, k), lerp(-29, -26.5, k)), V(lerp(1.2, 1.6, k), 2.4, -6), 50); hand(cam, 0.01, t);
      return { fx: { black: clamp(1 - (lt - 1.15) / 0.6), vignette: 0.7 }, exposure: 1.05 };
    },
    // ---- the clipboard: two new rules every night... break three, and the night shift keeps you (the lights flicker three times)
    clip(lt, s, t) {
      const hk = shot("hook"), drop = line("h1").t + line("h1").edur + 0.32; if (lt < 0.25) return hookFrame(hk.dur + lt, t, drop);
      if (lt < s.lead - 0.35) return { fx: { black: 1 } };
      const k = ease(clamp(lt / s.dur)), kt = wordT("s2", /^keeps/i) - s.t0, fl = [0, 0.22, 0.44].some((d) => lt > kt + d && lt < kt + d + 0.09) ? 0.08 : 1;
      S.update(t, { inside: fl }); hideAll(); you({ t });
      aim(cam, V(lerp(0.2, 0.3, k), lerp(1.5, 1.38, k), lerp(0.62, 0.56, k)), V(0.32, CTR, lerp(0.12, 0.2, k)), 34); hand(cam, 0.002, t);
      return { fx: { vignette: 0.8, black: clamp(1 - (lt - (s.lead - 0.35)) / 0.35) } };
    },
    // ---- pump 4, through the glass. Something stands beyond it, in the fog, at the fence. Nobody mentions it.
    pump(lt, s, t) { return pumpFrame(lt, s.dur, t); },
    // ---- your reflection (and the hold on pump 4 before it)
    glass(lt, s, t) {
      const PH = s.lead - 0.9; if (lt < PH) return pumpFrame(lt, PH, t);
      const k = clamp((lt - PH) / (s.dur - PH)), mv = sm(0.35, 1, k);
      S.update(t, { reflK: 0.85, canopy: 0.45 }); hideAll();
      POV(V(0.47, 1.62, FRONT), lerp(17, 13, ease(k)), V(0.47, 1.64, 0.85)); hand(cam, 0.0005, t);
      you({ t, tilt: -0.5 * mv, turn: 0.12 * mv, nod: 0.15 * mv, jaw: 0.32 * sm(0.6, 1, k), shine: 0.5 * mv, breathe: 0, fill: 2.4 }, V(0.47, 1.64, 0.85), 0.3);
      // the store front at the right: pump 4 outside, glowing; the far figure is gone now
      return { fx: { vignette: 0.75 } };
    },
    down(lt, s, t) { return downFrame(lt, t); },
    // ---- (silence; you look up: something is standing right behind you in the glass) ... then the camera
    cctv(lt, s, t) {
      const T_UP = 2.0;
      if (lt < T_UP) return downFrame(shot("down").dur + lt, t);
      if (lt < s.lead - 0.15) {   // UP: behind you
        const u = lt - T_UP, kk = easeOut(clamp(u / 0.14));
        S.update(t, { reflK: 0.85, canopy: 0.45, inside: u > 0.05 && u < 0.12 ? 0.3 : 1 }); hideAll();
        aim(cam, V(0.47, lerp(1.55, 1.64, kk), 0.85), V(lerp(0.47, 0.55, kk), lerp(0.95, 1.7, kk), lerp(0.2, FRONT, kk)), lerp(46, 9.5, kk)); shake(cam, 0.004 * decay(u - 0.15, 3), t);
        you({ t, breathe: 0, fill: 2.6 }, V(0.47, 1.64, 0.85), 0.3);
        G.root.visible = true; const lean = clamp((u - 0.12) / 0.5);
        guestAt(G, V(0.64 - 0.02 * lean, 1.82 - 0.06 * lean, 1.3 - 0.06 * lean), { yaw: Math.PI - 0.25, t, stoop: 0.5, nod: 0.2, tilt: 0.35 + 0.2 * lean, jaw: clamp((u - 0.18) / 0.3) * 0.95, twitch: 0.5, shine: 0.6, armL: { raise: 0.5, out: 0.3, elbow: 0.9 } });
        return { fx: { vignette: 0.8, ...scare(u - 0.15) } };
      }
      if (lt < s.lead) return { fx: { black: 1 } };
      // the line: CAM 2 shows it at the end of the aisle; you look: nothing; CAM 1 shows it standing behind you
      const L0 = s.lead, u = lt - L0, d = s.dur - L0, a = d * 0.36, b = d * 0.58;
      if (u < a) return camAisle(u, t, true);
      if (u < b) { S.update(t); hideAll(); you({ t }); POV(V(-2.42, 1.05, -3.0), 40, V(-1.25, 1.63, 0.55)); hand(cam, 0.002, t); return { fx: { vignette: 0.75 } }; }
      return camCounter(u - b, t, true);
    },
    // ---- (the alarm) ... "Ray" at the door before 5:01, in the rain
    ray(lt, s, t) {
      if (lt < s.lead) { const ab = camCounter(9, t, false, 1); return ab; }
      return rayFrame(lt - s.lead, t);
    },
    // ---- (he hits the glass) ... dawn. Ten nights. Every rule.
    dawn(lt, s, t) {
      if (lt < 0.85) return rayFrame(shot("ray").dur - shot("ray").lead + lt, t, lt);
      if (lt < 1.2) return { fx: { black: 1 } };
      const k = ease(clamp((lt - 1.2) / (s.dur - 1.2))); S.update(t, { dawn: 0.5, rainK: 0, canopy: 0.6, mist: 0.6, reflK: 0.05 }); hideAll(); S.setClock("4:58"); S.scene.background.setRGB(0.035, 0.05, 0.075); S.scene.fog.color.setRGB(0.05, 0.065, 0.085);
      aim(cam, V(lerp(-2.6, -2.2, k), 1.2, lerp(-24, -22.5, k)), V(0.6, 2.4, -8), 52);
      return { fx: { black: Math.max(0.35, clamp(1 - (lt - 1.2) / 0.8)), vignette: 0.85 }, exposure: 0.62, post: { grade: { grain: 0.08, ca: 0.35, warm: -0.2 } } };
    },
    // ---- 5:01. Ray walks in. Smiling a little too wide.
    five01(lt, s, t) {
      const b = wordT("s11", /^you're|perfect/i) - s.t0, lean = sm(b - 0.2, b + 1.4, lt), walk = clamp(lt / 2.3);
      S.update(t, { dawn: 0.6, rainK: 0, canopy: 0.3, reflK: 0.06, inside: 0.4 }); hideAll(); S.setClock("5:01"); you({ t, fill: 0 });
      const dOpen = clamp(lt / 0.5) * (1 - clamp((lt - 1.4) / 0.7)); S.door.rotation.y = -1.2 * ease(dOpen);
      R.root.visible = true; const x = lerp(2.95, 0.3, ease(walk)), z = lerp(FRONT - 0.5, -0.72, ease(walk));
      standAt(R, x, z, lerp(-0.7, 0, ease(walk)), { t, stoop: lerp(0.06, 0.62, lean), level: true, nod: 0.08 + 0.15 * lean, tilt: 0.08 * Math.sin(t * 0.7) + 0.22 * lean, jaw: 0.02 + 0.05 * walk + 0.8 * sm(0.35, 1, (lt - b) / Math.max(0.5, s.dur - b)), shine: 0.2 + 0.3 * lean, breathe: 0 });
      if (walk < 1) R.root.position.y = Math.abs(Math.sin(lt * 5.5)) * 0.018;
      R.root.updateMatrixWorld(true); const f = R.facePos();
      const p = V(0.05, 1.6, 0.85), look = V(lerp(2.6, f.x, sm(0, 1.0, lt)), lerp(1.45, f.y - 0.08, sm(0, 1.0, lt)), lerp(FRONT, f.z, sm(0, 1.0, lt)));
      aim(cam, p, look, lerp(lerp(30, 22, sm(0.5, 3.2, lt)), 17, lean)); hand(cam, 0.0008, t);
      return { fx: { vignette: 0.75 }, state: { draw: (g) => stamp(g, "5:01 AM", lt) } };
    },
    // ---- behind you, the door locked itself (the back door's deadbolt turns; the bulb dies)
    lock(lt, s, t) {
      const k = clamp(lt / s.dur), turn = sm(0.25, 0.75, k);
      S.update(t, { dawn: 0.5, rainK: 0, backOn: lt > s.dur - 0.25 ? 0 : 1, bulbShadow: true }); hideAll();
      S.thumb.rotation.z = -Math.PI / 2 * turn; S.boltT.position.x = 0.06 + 0.05 * turn;
      aim(cam, V(lerp(-2.05, -2.12, k), 1.42, lerp(4.35, 4.55, k)), V(-2.25, 1.33, 5.1), 30); hand(cam, 0.001, t);
      return { fx: { vignette: 0.85 } };
    },
    // ---- one more rule: night again; you face the glass; something comes out of the back-room doorway behind you, whistling
    rule(lt, s, t) { return ruleFrame(lt, s.dur, t); },
    // ---- (the whistling stops... it is beside you) ... then Pulsebox, over pump 4's meter: 8.0 gallons
    cta(lt, s, t) {
      const L = s.lead, rd = shot("rule").dur;
      if (lt < T_STOP) return ruleFrame(rd + lt, rd + T_STOP, t);
      if (lt < T_FIN) return ruleFrame(rd + T_STOP, rd + T_STOP, t, { still: lt - T_STOP });
      if (lt < T_FIN + 0.62) return finalScare(lt - T_FIN, t);
      if (lt < L) return { fx: { black: 1 } };
      const u = lt - L, k = ease(clamp(u / (s.dur - L)));
      S.update(t, { inside: 0.85 }); hideAll(); S.setMeter(u < 0.9 ? "7.0" : "8.0", 1);
      aim(cam, V(lerp(3.3, 3.5, k), lerp(2.35, 2.25, k), lerp(-6.0, -6.8, k)), V(4.6, 1.95, -9.2), 34);
      return { fx: { black: clamp(1 - u / 0.6) * 0.8, vignette: 0.85 }, state: { cta: ctaTimes() } };
    },
  };

  // ---------------------------------------------------------------- frames used by more than one shot
  function hookFrame(lt, t, end) {
    S.update(t, { reflK: 0.45 }); hideAll(); S.setClock("2:14");
    const drop = lt - end;   // > 0: it bends down into your face
    you({ t });
    G.root.visible = true; setLayer(G, 1); G.arms.forEach((a) => (a.sh.visible = false));   // no reflection
    const k = ease(clamp(lt / 2.6)), u = Math.max(0, drop), kd = easeOut(clamp(u / 0.2));
    // its body, behind its hands, bending lower and lower; on the drop it folds at the waist until its face is under yours, upside down
    if (drop < 0) guestAt(G, V(0.08, 1.6 - 0.04 * k, -0.62), { t, stoop: 0.95 + 0.05 * k, nod: 0.9, tilt: 0.1, breathe: 0.5 });
    else guestAt(G, V(0.07 + 0.01 * Math.sin(t * 2), lerp(1.58, 1.28, kd) + 0.008 * Math.sin(t * 1.3), lerp(-0.62, 0.4, kd)), { yaw: 0, t, stoop: lerp(1.0, 1.52, kd), nod: lerp(0.4, -1.5, kd), tilt: lerp(0.1, 2.85, kd), jaw: clamp((u - 0.08) / 0.2) * (0.85 + 0.15 * Math.sin(t * 3)), twitch: u > 0.6 ? 0.35 : 0.8, shine: 0.7, blink: 0 });
    G.root.updateMatrixWorld(true);
    // the hands: flat on the counter at its front edge, long fingers drumming, one after another
    hands.forEach((h, i) => { h.root.visible = true; h.root.traverse((o) => o.layers.set(1)); const sd = i ? 1 : -1; h.root.position.set(0.08 + sd * 0.2, CTR + 0.019, -0.22); h.root.rotation.set(0.02, -sd * 0.18, 0);
      const ph = t * 7 + i * 1.7, lift = [0, 1, 2, 3, 4, 5].map((d) => (drop < 0 ? Math.max(0, Math.sin(ph - d * 0.9)) ** 8 * 0.5 : 0));
      h.pose({ curl: [0.28, 0.22, 0.24, 0.28, 0.32, 0.1].map((c) => c + (drop >= 0 ? 0.35 * kd : 0)), lift });
      const sh = G.arms[i].sh.getWorldPosition(V(0, 0, 0)); sleeves[i].visible = true; sleeves[i].layers.set(1); between(sleeves[i], V(h.root.position.x, CTR + 0.06, -0.3), sh); });
    if (drop < 0) { aim(cam, V(0.05, 1.63, 0.78), V(0.08, lerp(0.8, 0.9, k), lerp(0.12, -0.02, k)), 50); hand(cam, 0.0012, t); return { fx: { vignette: 0.8 } }; }
    aim(cam, V(0.05, 1.63, 0.78), V(0.08, lerp(0.9, 1.0, kd), lerp(-0.02, 0.1, kd)), 50); shake(cam, 0.014 * decay(u - 0.08, 3), t); hand(cam, 0.001, t);
    return { fx: { vignette: 0.85, ...scare(u - 0.08) } };
  }
  function pumpFrame(lt, dur, t) {
    const k = ease(0.5 + 0.5 * clamp(lt / dur)); S.update(t, { reflK: 0.36, far: 2.2 }); hideAll(); you({ t });
    G.root.visible = true; const twitch = lt > dur - 0.7 ? 1 : 0;
    standAt(G, 9.9, -16.9, -0.5 + twitch * 0.1, { t, stoop: 0.1, nod: 0.35, tilt: 0.1 + (twitch ? 0.6 : 0), breathe: 0 });
    aim(cam, V(lerp(1.75, 1.85, k), 1.58, lerp(-2.55, -2.8, k)), V(lerp(5.6, 7.6, k), lerp(1.4, 1.6, k), lerp(-10, -13.5, k)), lerp(40, 27, k)); hand(cam, 0.0015, t);
    return { fx: { vignette: 0.75 } };
  }
  function downFrame(lt, t) {
    S.update(t, { reflK: 0.42 }); hideAll(); you({ t });
    aim(cam, V(0.47, 1.6, 0.85), V(0.5, 0.95, 0.05), 46); hand(cam, 0.001, t);
    return { fx: { vignette: 0.8 } };
  }
  // security camera views (CCTV grade, timestamp)
  const camHud = (label, clock, alarm) => (g) => { g.save(); g.font = "700 40px 'Chakra Petch', sans-serif"; g.fillStyle = "rgba(235,255,235,.85)"; g.fillText(label, 60, 160); g.textAlign = "right"; g.fillText(clock, W - 60, 160);
    g.fillStyle = "#ff3030"; g.beginPath(); g.arc(78, 214, 12, 0, 7); if (Math.floor(performance.now() / 500) % 2 || true) g.fill(); g.textAlign = "left"; g.fillStyle = "rgba(235,255,235,.85)"; g.fillText("REC", 100, 228);
    if (alarm) { g.textAlign = "center"; g.font = "700 96px 'Chakra Petch', sans-serif"; g.fillStyle = "#ff2a2a"; g.fillText("ALARM", W / 2, 520); } g.restore(); };
  function camAisle(u, t, fig) {
    S.update(t); hideAll(); you({ t });
    if (fig) { G.root.visible = true; standAt(G, -2.42, -2.95, 0.15, { t, stoop: 0.18, nod: 0.7, tilt: 0.2, breathe: 0 }); }
    aim(cam, V(-4.25, 2.78, 0.55), V(-2.3, 0.7, -2.9), 62);
    return { post: { grade: { grain: 0.12, cctv: 1 } }, fx: { vignette: 0.4, grain: 0 }, state: { draw: camHud("CAM 2  AISLE", "02:51:" + String(7 + Math.floor(u)).padStart(2, "0")) } };
  }
  function camCounter(u, t, fig, alarm = 0) {
    S.update(t, { alarm }); hideAll(); clerk.visible = true; clerk.position.set(0.05, 0, 0.82); clerk.rotation.set(0, Math.PI, 0);
    if (fig) { G.root.visible = true; guestAt(G, V(0.1, 2.02 - 0.04 * Math.min(u, 2), 1.18), { yaw: Math.PI - 0.5, t, stoop: 0.35, nod: 0.75, tilt: -0.3, breathe: 0, shine: 0.4 }); }
    aim(cam, V(2.3, 2.8, -2.3), V(0.1, 1.0, 0.7), 56);
    return { post: { grade: { grain: 0.12, cctv: 1 } }, fx: { vignette: 0.4, grain: 0, red: alarm ? (Math.sin(t * 18) > 0 ? 0.18 : 0.04) : 0 }, state: { draw: camHud("CAM 1  REGISTER", "02:51:" + String(12 + Math.floor(u)).padStart(2, "0"), alarm) } };
  }
  function rayFrame(u, t, hit = -1) {
    S.update(t, { reflK: 0.3 }); hideAll(); you({ t }); S.door.rotation.y = 0;
    R.root.visible = true; const grin = clamp(u / 4.6), lunge = hit >= 0 ? easeOut(clamp((hit - 0.25) / 0.08)) : 0;
    const face = V(2.92 + 0.015 * Math.sin(u * 0.5), 1.74 - 0.03 * grin - 0.06 * lunge, FRONT - 0.3 + 0.24 * lunge);
    guestAt(R, face, { yaw: -0.1, t, stoop: 0.12 + 0.12 * grin, level: true, nod: 0.05, tilt: 0.04 + 0.32 * sm(0.3, 1, grin) * (1 - lunge), jaw: 0.04 + 0.3 * sm(0.45, 1, grin) + 0.66 * lunge, shine: 0.3 + 0.4 * grin, twitch: 0.12 * grin, armR: { raise: 0.1 + 0.5 * lunge, out: 0.05 }, armL: { raise: 0.1 + 0.5 * lunge, out: 0.05 } });
    const k = ease(clamp(u / 5)); POV(V(2.92, 1.7, FRONT), lerp(17, 10, k), V(lerp(0.4, 0.6, k), 1.63, 0.85)); hand(cam, 0.0006, t);
    if (hit >= 0) shake(cam, 0.012 * decay(hit - 0.3, 4), t);
    return { fx: { vignette: 0.85, ...(hit >= 0 ? scare(hit - 0.3) : {}) } };
  }
  function ruleFrame(lt, dur, t, { still = -1 } = {}) {
    S.update(t, { inside: 0.6, reflK: 0.9, backOn: 0, canopy: 0.04, p4: 0 }); S.setClock("11:00"); hideAll();
    const k = clamp(lt / dur), z = ease(k);
    POV(V(0.47, 1.6, FRONT), lerp(24, 18, z), V(0.47, 1.64, 0.85)); hand(cam, 0.0005, t);
    you({ t, breathe: 0, fill: 2.2 }, V(0.47, 1.64, 0.85), 0.3);
    // behind you, out of the dark of the back room, something walks up, slowly; it stops when the whistling stops
    const w = still >= 0 ? 1 : clamp(lt / (dur * 0.96)), step = Math.sin(w * 9) * 0.012 * (1 - w);
    G.root.visible = true; const x = lerp(-1.6, 0.78, ease(w)), zz = lerp(2.2, 1.32, ease(w));
    standAt(G, x, zz, Math.PI + 0.6 * (1 - w), { t, stoop: lerp(0.12, 0.32, w), nod: 0.3, tilt: 0.25 + 0.1 * Math.sin(t * 0.8), jaw: 0.12 + 0.2 * w, shine: 0.45, breathe: 0 }); G.root.position.y = step;
    return { fx: { vignette: 0.88 } };
  }
  function finalScare(u, t) {
    S.update(t, { inside: 0.6, reflK: 0.9, backOn: 0, canopy: 0.04, p4: 0 }); hideAll(); you({ t });
    G.root.visible = true; const k = easeOut(clamp(u / 0.1));
    POV(V(0.47, 1.6, FRONT), 50, V(0.47, 1.64, 0.85));
    guestAt(G, V(lerp(1.1, 0.43, k), 1.58, lerp(0.75, 0.38, k)), { yaw: 0.1, t, stoop: 0.3, nod: 0.1, tilt: -0.3, jaw: clamp((u - 0.04) / 0.18), twitch: 0.7, shine: 0.8 });
    shake(cam, 0.015 * decay(u, 3), t);
    return { fx: { vignette: 0.85, ...scare(u) } };
  }
  function stamp(g, text, lt) { g.save(); g.globalAlpha = clamp(lt / 0.3) * clamp((2.6 - lt) / 0.4); g.font = "700 64px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillStyle = "#ff3324"; g.shadowColor = "#ff2a1a"; g.shadowBlur = 20; g.fillText(text, W / 2, 300); g.restore(); }
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("c1"), b = line("c2"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "NIGHT SHIFT IS FREE", chips: [], t17: a.t, tFree: wt(a, /^free/i), genres: [], t18: b.t + 0.1, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }

  const route = (sh, lt, t) => {
    S.door.rotation.y = 0; S.thumb.rotation.z = 0; S.boltT.position.x = 0.06; S.setMeter("7.0", 0.4);
    pendingYou = null; const o = (SH[sh.id] || SH.hook)(lt, sh, t) || {};
    if (pendingYou && D.root.visible) placeYou(pendingYou[0], pendingYou[1] || cam.position.clone(), pendingYou[2]);
    return { set: S, exposure: o.exposure, post: { ...S.post, ...(o.post || {}) }, fx: { grain: 0.05, ...(o.fx || {}) }, state: o.state || {} };
  };
  route.sets = { S };
  return route;
}
