// THE THIRTEENTH CAMPER: every night at Camp Pinewood the counselor counts twelve kids, and every night he gets to
// thirteen. Milo notices the extra kid on the first day: a yellow raincoat, never eats, never talks, never blinks, and
// he's in a camp photo from 1987, the same age. At 3 a.m. the window bunk is empty; Milo follows the footprints into
// the woods and walks around the kid standing at the trees. The kid doesn't turn: he's a flat sheet of paper, smiling.
// The paper bends toward Milo. Milo runs back and makes the counselor count: twelve. Everyone's here. Except Milo,
// by the door, whose hands are turning to paper. Next summer, the counselor will get to thirteen again.
// Flat, hand-drawn 2D people (src/sets/toon2d.js) in a 3D bunkhouse (src/sets/camp.js) and pine forest (forest.js).
import * as THREE from "three";
import { createCamp } from "../../sets/camp.js";
import { createForest, groundY, CABIN } from "../../sets/forest.js";
import { makeToon, townsperson } from "../../sets/toon2d.js";
import { createCta } from "../../sets/cta.js";
import { V, clamp, lerp, ease, aim, hand, shake, beam, pbr, canvas, ctex } from "../../sets/kit.js";

const W = 1080, H = 1920, TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const headTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
const G = (x, z, y = 0) => V(x, groundY(x, z) + y, z);

// ------------------------------------------------------------------ the people
const MILO = { name: "milo", h: 1.22, headR: 0.25, sw: 0.17, ww: 0.15, hw: 0.17, belly: 0, skin: "#f1c39d", hair: "spiky", hairC: "#4a2e1e", shirt: "#e8823a", stripes: "#cf6a28", pants: "#3a5a8a", shoes: "#e84a5a", cheeks: true, freckles: true, sleeves: "short" };
const COUNSELOR = { name: "counselor", h: 1.86, headR: 0.28, sw: 0.25, ww: 0.22, hw: 0.21, belly: 0.04, skin: "#e9b48e", hair: "short", hairC: "#6a4a2a", shirt: "#2e6a3e", pants: "#bca37a", shoes: "#4a3a2a", jaw: true, stubble: true, brows: "thick", sleeves: "short" };
const THIRTEEN = { name: "thirteen", h: 1.2, headR: 0.26, sw: 0.17, ww: 0.16, hw: 0.17, belly: 0, skin: "#ece6da", hair: "short", hairC: "#2a2a2a", raincoat: "#f2c23a", shirt: "#f2c23a", hat: "hood", pants: "#3a3a48", shoes: "#2a2a2a", creepy: true, noEars: true, sleeves: "long" };
const KHATS = ["cap", null, "beanie", null, "bucket", "cap", null, null, "beanie", null, "cap"];
const kid = (i) => { const s = townsperson(i * 3 + 41), r = ((Math.sin(i * 12.9) * 43758.5) % 1 + 1) % 1;
  return { ...s, name: "kid" + i, h: 1.06 + r * 0.24, headR: 0.235 + r * 0.03, sw: 0.16, ww: 0.15, hw: 0.16, belly: 0, mustache: null, stubble: false, glasses: i % 4 === 1, hat: KHATS[i % KHATS.length], sleeves: "short", lashes: i % 2 === 0 }; };

export async function makeShots(renderer, tl) {
  const C = await createCamp(renderer), F = await createForest(renderer), cta = createCta();
  F.tcam.visible = false; if (F.strap) F.strap.visible = false;
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordAt = (sh, id, re, frac = 0.5, k = 0) => { const l = line(id); const ws = l ? l.words.filter((x) => re.test(x.w)) : []; const w = ws[Math.min(k, ws.length - 1)]; return w ? w.t - sh.t0 : sh.dur * frac; };

  const all = [];
  const mk = (spec, scene, o = {}) => { const c = makeToon(spec, o); scene.add(c.root); c.root.visible = false; all.push(c); return c; };
  // in the bunkhouse
  const kidsC = Array.from({ length: 11 }, (_, i) => mk(kid(i), C.scene));
  const miloC = mk(MILO, C.scene, { paper: true }), miloDayC = mk({ ...MILO, hat: "cap", hatC: "#3a8ee8" }, C.scene), counC = mk(COUNSELOR, C.scene), thirC = mk(THIRTEEN, C.scene);
  // in the woods
  const kidsF = Array.from({ length: 11 }, (_, i) => mk(kid(i), F.scene)), newKidsF = Array.from({ length: 12 }, (_, i) => mk(kid(i + 20), F.scene));
  const miloF = mk(MILO, F.scene), miloDayF = mk({ ...MILO, hat: "cap", hatC: "#3a8ee8" }, F.scene), counF = mk({ ...COUNSELOR, hat: "bucket", hatC: "#bca37a" }, F.scene);
  const thirF = mk(THIRTEEN, F.scene, { paper: true }), ghostMilo = mk({ ...MILO, creepy: true, skin: "#ece6da", cheeks: false, freckles: false }, F.scene, { paper: true });

  let cam = C.camera, tt = 0, baseTint = 0xffffff;
  // the flashlight (whichever set): its cone lights the flat people it falls on
  const fl = { on: 0, p: V(0, 0, 0), d: V(0, 0, -1), ang: 0.3 };
  const tintAt = (pos, h = 1) => { const base = new THREE.Color(baseTint); if (!fl.on || !pos) return base.getHex();
    const v = pos.clone().add(V(0, h * 0.6, 0)).sub(fl.p), dist = v.length(); v.normalize();
    const a = Math.acos(clamp(v.dot(fl.d), -1, 1)), k = fl.on * clamp(1 - (a - fl.ang * 0.5) / (fl.ang * 0.8)) * clamp(1.5 - dist / 9);
    return base.lerp(new THREE.Color(0xfff3e2), clamp(k)).getHex(); };
  let queue = [];
  const P = (c, o) => { c.root.visible = true; queue.push([c, { t: tt, ...o, tint: o.tint ?? tintAt(o.pos, c.spec.h) }]); return c; };
  const walkTo = (a, b, k, stride = 0.5) => { const p = a.clone().lerp(b, clamp(k)); p.y = groundYAt(p); return { pos: p, heading: headTo(a, b), walk: (a.distanceTo(b) * clamp(k)) / stride, amt: k > 0 && k < 1 ? 1 : 0 }; };
  let groundYAt = (p) => p.y;
  const toScreen = (v) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };

  // flashlight beams (a soft visible cone) in both sets
  const fBeamC = beam(0xfff0d8, 7, 1.6, 0.16), fBeamF = beam(0xfff0d8, 9, 2.2, 0.12); C.scene.add(fBeamC); F.scene.add(fBeamF); fBeamC.visible = fBeamF.visible = false;
  const fSpot = new THREE.SpotLight(0xfff2d8, 0, 22, 0.34, 0.45, 1.3); fSpot.castShadow = true; fSpot.shadow.mapSize.set(1024, 1024); fSpot.shadow.bias = -0.002; fSpot.shadow.camera.near = 0.1; F.scene.add(fSpot, fSpot.target);
  const torch = (set, from, to, k = 1, vis = 1) => {
    const spot = set === C ? C.flash : fSpot, bm = set === C ? fBeamC : fBeamF;
    spot.position.copy(from); spot.target.position.copy(to); spot.target.updateMatrixWorld(); spot.intensity = (set === C ? 60 : 140) * k; spot.visible = k > 0;
    const d = to.clone().sub(from).normalize(); bm.position.copy(from); bm.quaternion.setFromUnitVectors(V(0, -1, 0), d); bm.visible = k > 0 && vis > 0; bm.material.uniforms.k.value = (set === C ? 0.16 : 0.12) * k * vis;
    fl.on = k; fl.p.copy(from); fl.d.copy(d); fl.ang = 0.3;
  };
  const torchOff = () => { C.flash.intensity = 0; C.flash.visible = false; fSpot.intensity = 0; fSpot.visible = false; fBeamC.visible = fBeamF.visible = false; fl.on = 0; };

  // ------------------------------------------------------------------ the bunkhouse
  const B = C.beds, WINTOP = B[13], MILOBED = B[2];
  // who sleeps where (12 beds along the walls; Milo's is the north-middle bottom bunk)
  const kidBeds = [0, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const COUNT = [0, 1, 2, 3, 4, 5, 11, 10, 9, 8, 7, 6];   // the counselor's order: down the north wall, back up the south
  const seatPose = (b, t, o = {}) => ({ pos: b.seat.clone(), heading: b.heading, sit: 1, seatH: 0.03, t, legs: [[1.45 + Math.sin(t * 1.3) * 0.08, 1.5], [1.4, 1.55 + Math.sin(t * 1.1 + 1) * 0.08]], armA: [0.35, 1, 0.8], armB: [0.35, 1, 0.8], ...o });
  const sleepers = (except = []) => B.forEach((b, i) => { b.lump.visible = i < 12 && !except.includes(i); });
  // the old camp photo (1987): the kids drawn into a sepia print, the thirteenth at the end of the row, same as today
  const photoCam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); photoCam.position.set(0, 1, 10);
  {
    const g = C.photoC.getContext("2d"), PW = 768, PH = 512; g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, PW, PH);
    const sky = g.createLinearGradient(0, 30, 0, 380); sky.addColorStop(0, "#b8c8c0"); sky.addColorStop(1, "#7a8a6a"); g.fillStyle = sky; g.fillRect(28, 28, PW - 56, 380);
    g.fillStyle = "#3a5a3a"; for (let i = 0; i < 14; i++) { const x = 28 + i * 54; g.beginPath(); g.moveTo(x, 300); g.lineTo(x + 27, 70 + (i % 3) * 30); g.lineTo(x + 54, 300); g.fill(); }
    g.fillStyle = "#8a7a5a"; g.fillRect(28, 300, PW - 56, 108);
    const row = [...Array.from({ length: 6 }, (_, i) => kid(i + 60)), THIRTEEN], tmp = [];
    row.forEach((spec, i) => { const k = makeToon(spec); k.root.position.set(0, 0, 0); photoCam.lookAt(0, 0.7, 0); k.pose(photoCam, { heading: 0, t: i * 1.3, expr: spec.creepy ? "smile" : ["happy", "grin", "happy", "cheer", "grin", "happy"][i], armA: [0.25, 0, 0.3], armB: [0.25, 0, 0.3], blink: false });
      tmp.push(k.tex.image); });
    tmp.forEach((img, i) => { const x = 60 + i * 96, s = 0.33; g.drawImage(img, x - 30, 405 - 1080 * s + 20, 720 * s, 1080 * s); });
    // sepia, fade, a crease, the year written on the border
    const id = g.getImageData(0, 0, PW, PH), d = id.data; for (let i = 0; i < d.length; i += 4) { const y = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; d[i] = Math.min(255, y * 1.07 + 28); d[i + 1] = Math.min(255, y * 0.92 + 18); d[i + 2] = Math.min(255, y * 0.72 + 6); } g.putImageData(id, 0, 0);
    g.fillStyle = "rgba(255,240,210,0.18)"; g.fillRect(0, 0, PW, PH); g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(PW * 0.62, 0); g.lineTo(PW * 0.58, PH); g.stroke();
    g.fillStyle = "#2a2a3a"; g.font = "italic 700 40px Nunito, sans-serif"; g.fillText("Camp Pinewood  '87", 40, 470);
    C.photoT.needsUpdate = true;
  }
  const PHOTO = C.photo.getWorldPosition(V(0, 0, 0)), THIR_IN_PHOTO = C.photo.localToWorld(V(0.54 * (726 / 768 - 0.5), 0.36 * (0.5 - 262 / 512), 0.0));

  // ------------------------------------------------------------------ the woods
  groundYAt = (p) => groundY(p.x, p.z);
  const DOORF = G(-7.6, -42.1), EDGE = G(-18.4, -41.6), FACE_W = -Math.PI / 2;   // where the thirteenth stands at night, facing the trees (west)
  // footprints from the cabin door to the edge of the trees
  { const c = canvas(64, 128), g = c.getContext("2d"); g.fillStyle = "rgba(20,14,10,0.7)"; g.beginPath(); g.ellipse(32, 44, 16, 30, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(32, 100, 13, 18, 0, 0, TAU); g.fill();
    const m = new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true, depthWrite: false, opacity: 0.85 }), n = 30;
    for (let i = 0; i < n; i++) { const k = i / (n - 1), x = lerp(DOORF.x - 0.4, EDGE.x + 0.5, k), z = lerp(DOORF.z, EDGE.z, k) + (i % 2 ? 0.11 : -0.11) + Math.sin(k * 7) * 0.4;
      const fp = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.24), m); fp.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + 0.05 * Math.sin(i)); fp.position.set(x, groundY(x, z) + 0.015, z); fp.renderOrder = 1; F.scene.add(fp); } }
  // a wooden camp sign and a picnic table in the clearing
  const woodM = pbr("weathered_plank_siding", [1, 0.4], { color: 0x9a7a5a, roughness: 0.9 });
  const box = (w, h, d, x, y, z, m = woodM) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; F.scene.add(b); return b; };
  { const sx = -3.9, sz = -30.5, y = groundY(sx, sz); box(0.12, 2.2, 0.12, sx - 1.1, y + 1.1, sz); box(0.12, 2.2, 0.12, sx + 1.1, y + 1.1, sz);
    const c = canvas(768, 256), g = c.getContext("2d"); g.fillStyle = "#6a4a2e"; g.fillRect(0, 0, 768, 256); for (let k = 0; k < 4; k++) { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, k * 64 + 60, 768, 4); }
    g.fillStyle = "#f4ecd0"; g.font = "900 104px Nunito, sans-serif"; g.textAlign = "center"; g.fillText("CAMP PINEWOOD", 384, 120); g.font = "800 50px Nunito, sans-serif"; g.fillText("EST. 1959", 384, 205);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.84, 0.08), [woodM, woodM, woodM, woodM, new THREE.MeshStandardMaterial({ map: ctex(c), roughness: 0.9 }), woodM]); sign.position.set(sx, y + 1.65, sz); sign.castShadow = true; F.scene.add(sign); sign.rotation.y = 0.3; }
  const TABLE = G(-11.6, -38.6);
  { const y = TABLE.y; box(2.2, 0.07, 0.8, TABLE.x, y + 0.76, TABLE.z); for (const s of [-1, 1]) { box(2.2, 0.05, 0.3, TABLE.x, y + 0.45, TABLE.z + s * 0.62); box(0.08, 0.76, 0.08, TABLE.x - 0.9, y + 0.38, TABLE.z + s * 0.3); box(0.08, 0.76, 0.08, TABLE.x + 0.9, y + 0.38, TABLE.z + s * 0.3); }
    const plateM = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.4 }), foodM = new THREE.MeshStandardMaterial({ color: 0xd88a3a, roughness: 0.7 });
    for (let k = 0; k < 5; k++) { const x = TABLE.x - 0.85 + k * 0.42, z = TABLE.z + (k % 2 ? 0.22 : -0.22); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.02, 20), plateM); p.position.set(x, y + 0.805, z); F.scene.add(p);
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), foodM); f.scale.set(1.3, 0.5, 1); f.position.set(x, y + 0.83, z); F.scene.add(f); } }
  const forestMood = (mode, o = {}) => { F.update(tt, { mode, fogD: o.fogD }); baseTint = { day: 0xf6f2ea, moon: 0x5a6a96, dusk: 0xe8c8a8 }[mode] ?? 0xffffff; groundYAt = (p) => groundY(p.x, p.z); };
  const campMood = (mood, o = {}) => { C.light({ mood, t: tt, ...o }); baseTint = mood === "day" ? 0xffffff : mood === "evening" ? (o.lantern ?? 1) > 0.5 ? 0xc8a888 : 0x6a6a8a : 0x7484b4; groundYAt = (p) => p.y; };

  // ------------------------------------------------------------------ 2D bits
  const tagAt = (c, text, a = 1, o = {}) => (g) => { if (a <= 0 || !c.root.visible) return; const h = c.headWorld().add(V(0, (o.up ?? 0.42), 0)), [x, y] = toScreen(h);
    const s = (o.size ?? 64) * (0.7 + 0.3 * easeBack(clamp(a))); g.save(); g.globalAlpha = clamp(a); g.font = `900 ${s}px Nunito, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = s * 0.16; g.strokeStyle = "rgba(10,8,20,0.9)"; g.strokeText(text, x, y); g.fillStyle = o.col || "#ffffff"; g.fillText(text, x, y); g.restore(); };
  const easeBack = (k) => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
  const clock = (text, a = 1) => (g) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = "700 92px 'Chakra Petch', monospace"; g.textAlign = "center"; const w = 380;
    g.fillStyle = "rgba(8,6,12,0.82)"; rr(g, W / 2 - w / 2, 250, w, 130, 22); g.fill(); g.strokeStyle = "rgba(255,60,60,0.6)"; g.lineWidth = 3; rr(g, W / 2 - w / 2, 250, w, 130, 22); g.stroke();
    g.fillStyle = "#ff3b3b"; g.shadowColor = "#ff2a2a"; g.shadowBlur = 24; g.fillText(text, W / 2, 345); g.restore(); };
  const both = (...fs) => (g, t) => fs.forEach((f) => f && f(g, t));
  const dof = (focus, aperture = 0.0007, maxblur = 0.008) => ({ dof: { focus, aperture, maxblur } });
  const dofTo = (v, aperture = 0.0007) => dof(cam.position.distanceTo(v), aperture);
  // count tags: each number pops at its time over its kid
  const counting = (list, lt) => (g) => list.forEach(([c, n, t0, col]) => { const a = clamp((lt - t0) / 0.18); if (a > 0) tagAt(c, String(n), a * clamp(1 - (lt - t0 - 2.2) / 0.4), { col })(g); });

  const reset = () => {
    all.forEach((c) => (c.root.visible = false)); torchOff(); baseTint = 0xffffff;
    sleepers([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); C.setDoor(0); C.setCurtain(0, 0); C.cotBlanket.visible = true;
  };
  // the kids sitting up on their beds at headcount
  const sitUp = (lt, o = {}) => { kidBeds.forEach((bi, i) => P(kidsC[i], seatPose(B[bi], lt + i * 0.7, { expr: ["neutral", "sleepy", "happy", "bored", "neutral", "sleepy"][i % 6], ...(o[i] || {}) }))); };

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. headcount: the flashlight counts down the room... twelve... and thirteen, on the bunk under the window
    hook(lt, s) {
      const t13 = wordAt(s, "h2", /^thirteen/i, 0.9), lamp = lt < t13 ? 1 : Math.sin(lt * 60) > 0.3 && lt < t13 + 0.25 ? 0.6 : 0.15;
      campMood("evening", { lantern: 0.55 * lamp, moon: 0.6 });
      sitUp(lt); P(miloC, seatPose(MILOBED, lt + 3, { expr: lt > t13 ? "scared" : "neutral", look: lt > t13 ? [-1, 0.3] : [0, 0] }));
      P(thirC, seatPose(WINTOP, lt, { expr: "smile", blink: false, look: [0.6, -0.2] }));
      const c0 = s.L("h1") + 0.35, step = Math.min(0.26, (s.E("h1") - c0 - 0.2) / 12);
      const order = COUNT.map((bi, k) => [bi === 2 ? miloC : kidsC[kidBeds.indexOf(bi)], k + 1, c0 + k * step]);
      // the flashlight: from the counselor by the door, sweeping kid to kid, then to the window bunk
      const from = V(3.25, 1.35, 0.25), cur = Math.min(11, Math.floor((lt - c0) / step)), tgt = lt < c0 ? B[0].seat : lt < t13 - 0.4 ? B[COUNT[clamp(cur, 0, 11)]].seat : WINTOP.seat;
      const prevT = lt < t13 - 0.4 ? B[COUNT[clamp(cur - 1, 0, 11)]].seat : B[6].seat, kk = lt < t13 - 0.4 ? sm(0, 0.12, (lt - c0) - cur * step) : sm(t13 - 0.4, t13 - 0.05, lt);
      torch(C, from, prevT.clone().lerp(tgt, kk).add(V(0, 0.45, 0)), 1);
      P(counC, { pos: V(3.6, 0, 0.85), heading: -Math.PI / 2 - 0.15, expr: lt > t13 ? "worried" : "bored", armB: [1.45, 1, 0.15], props: { B: "flashlight" } });
      const k = ease(sm(t13 - 0.2, s.dur, lt)), push = lt < t13 ? ease(clamp(lt / t13)) * 0.25 : 0.25 + k * 0.75;
      aim(cam, V(lerp(4.35, -0.6, push), lerp(2.45, 1.95, push), lerp(-0.25, 0.15, push)), V(lerp(-3.5, -3.55, push), lerp(0.9, 2.2, push), lerp(0, 0.05, push)), lerp(50, 36, push)); hand(cam, 0.006, lt);
      const n13 = tagAt(thirC, "13", clamp((lt - t13) / 0.15), { col: "#ff3b3b", size: 96 });
      return { cull: lt < t13 ? 3.1 : 2.3, draw: both(counting(order, lt), n13), fx: { vignette: 0.55, flash: lt > t13 && lt < t13 + 0.12 ? 0.25 : 0 }, post: lt > t13 ? dofTo(WINTOP.seat.clone().add(V(0, 0.8, 0)), 0.0006) : {} };
    },
    // 2. the first day: everyone arrives; Milo looks over at the trees, and the extra kid is standing there
    arrive(lt, s) {
      forestMood("day"); const half = s.dur * 0.5;
      const T13 = G(-16.6, -38.2);
      if (lt < half) {
        const k = lt / half;
        kidsF.slice(0, 7).forEach((c, i) => { const a = G(-3.6 + (i % 3) * 0.7, -33.5 + i * 0.35), b = G(-7.2 + (i % 3) * 0.8, -40.5 + (i % 2) * 0.6); P(c, { ...walkTo(a, b, k * 0.8 + i * 0.03, 0.42), t: lt + i, expr: ["happy", "grin", "neutral", "happy"][i % 4] }); });
        P(counF, { pos: G(-6.3, -41.3), heading: 0.4, expr: "happy", armA: [2.6 + Math.sin(lt * 8) * 0.25, 0.2, 0.4], t: lt });
        const mp = walkTo(G(-3.4, -34.6), G(-6.0, -37.4), Math.min(1, k * 1.25), 0.42); P(miloDayF, { ...mp, expr: k > 0.7 ? "worried" : "happy", headTurn: k > 0.75 ? -1 : 0, look: k > 0.75 ? [-1, 0] : [0, 0] });
        aim(cam, V(lerp(-1.0, -2.0, k), 1.6, -32.4), V(-6.0, 1.0, -39.5), 44); hand(cam, 0.01, lt);
        return { post: dof(6, 0.0004) };
      }
      const k = ease(clamp((lt - half) / (s.dur - half)));
      P(miloDayF, { pos: G(-6.0, -37.4), heading: headTo(G(-6, -37.4), T13), expr: "worried", t: lt });
      P(thirF, { pos: T13, heading: headTo(T13, G(-6, -37.4)), expr: "smile", blink: false, t: lt });
      aim(cam, V(lerp(-4.9, -5.6, k), 1.55, lerp(-36.4, -36.9, k)), V(-16.6, 0.9 + T13.y, -38.2), lerp(30, 22, k));
      return { post: dofTo(T13, 0.0008), fx: { vignette: 0.45 } };
    },
    // 3. yellow raincoat. never ate. never talked. never blinked.
    never(lt, s) {
      forestMood("day"); const tAte = wordAt(s, "s2", /^ate/i, 0.35) - 0.25, tTalk = wordAt(s, "s2", /^talked/i, 0.6) - 0.25, tBlink = wordAt(s, "s2", /^blinked/i, 0.85) - 0.3;
      const T13 = G(-16.6, -38.2);
      if (lt < tAte) { P(thirF, { pos: T13, heading: headTo(T13, G(-6, -37.4)), expr: "smile", blink: false, t: lt }); const k = ease(clamp(lt / tAte));
        aim(cam, V(lerp(-14.4, -14.8, k), 1.25 + T13.y, lerp(-37.2, -37.5, k)), V(-16.6, 0.85 + T13.y, -38.2), 34); return { post: dofTo(T13, 0.0007) }; }
      if (lt < tTalk) {   // the picnic table: everyone eating, his plate untouched
        const seats = [[-0.6, -1], [0.0, -1], [0.6, -1], [-0.6, 1], [0.0, 1]];
        seats.forEach(([dx, sz], i) => { const p = G(TABLE.x + dx, TABLE.z + sz * 0.62); p.y += 0.03; P(kidsF[i], { pos: p, heading: sz < 0 ? 0 : Math.PI, sit: 1, seatH: 0.45, t: lt + i, expr: ["happy", "grin", "neutral", "laugh", "happy"][i], armB: [1.25 + Math.sin(lt * 9 + i) * 0.35, 1, 1.4], armA: [0.9, 1, 1.0], talk: i % 2 ? (Math.sin(lt * 14 + i) + 1) / 3 : 0 }); });
        const tp = G(TABLE.x + 0.62, TABLE.z + 0.62); tp.y += 0.03; P(thirF, { pos: tp, heading: Math.PI, sit: 1, seatH: 0.45, expr: "smile", blink: false, armA: [0.2, 1, 0.3], armB: [0.2, 1, 0.3], t: lt });
        const k = ease(clamp((lt - tAte) / (tTalk - tAte)));
        aim(cam, V(TABLE.x + lerp(2.9, 2.6, k), TABLE.y + 1.6, TABLE.z - 2.6), V(TABLE.x + 0.2, TABLE.y + 0.75, TABLE.z + 0.2), 44); return { post: dof(3.6, 0.0004) };
      }
      if (lt < tBlink) {   // by the fire pit: everyone talking, him silent
        const PIT = G(-7.5, -39.5);
        [0, 1, 2, 3].forEach((i) => { const a = -0.4 + i * 0.75, p = G(PIT.x + Math.sin(a) * 1.6, PIT.z + Math.cos(a) * 1.6); P(kidsF[i + 5], { pos: p, heading: headTo(p, PIT), t: lt + i, expr: ["laugh", "happy", "grin", "happy"][i], talk: (Math.sin(lt * 13 + i * 2) + 1) / 2.2, armA: i % 2 ? [1.4 + Math.sin(lt * 6) * 0.4, 0.6, 1.0] : undefined }); });
        const p13 = G(PIT.x - 1.5, PIT.z - 0.9); P(thirF, { pos: p13, heading: headTo(p13, PIT) + 0.5, expr: "smile", blink: false, t: lt });
        const k = ease(clamp((lt - tTalk) / (tBlink - tTalk)));
        aim(cam, V(PIT.x + 2.2, PIT.y + 1.5, PIT.z + 4.0), V(lerp(PIT.x - 0.4, PIT.x - 1.3, k), PIT.y + 0.8, PIT.z - 0.6), 36); return { post: dof(4.6, 0.0004) };
      }
      // never blinked: right in on his eyes
      P(thirF, { pos: T13, heading: headTo(T13, G(-6, -37.4)), expr: "smile", blink: false, t: lt });
      const h = T13.clone().add(V(0, 1.0, 0)), d = V(-6, 0, -37.4).sub(T13).setY(0).normalize(), k = ease(clamp((lt - tBlink) / (s.dur - tBlink)));
      aim(cam, h.clone().addScaledVector(d, lerp(1.4, 0.95, k)).add(V(0, 0.02, 0)), h.clone().add(V(0, 0.03, 0)), 32);
      return { fx: { vignette: 0.6 } };
    },
    // 4. nobody knew his name: Milo asks; shrugs
    name(lt, s) {
      forestMood("day"); const M = G(-6.4, -39.6), A = G(-5.4, -40.0), Bp = G(-5.7, -40.9), T13 = G(-16.6, -38.2);
      const shrug = sm(s.dur * 0.3, s.dur * 0.45, lt) * (1 - sm(s.dur * 0.85, s.dur, lt));
      P(miloDayF, { pos: M, heading: headTo(M, A), expr: "worried", talk: lt < s.dur * 0.3 ? (Math.sin(lt * 18) + 1) / 2 : 0, armA: [0.9, 0.2, 1.2], t: lt });
      [[kidsF[0], A], [kidsF[1], Bp]].forEach(([c, p], i) => P(c, { pos: p, heading: headTo(p, M), t: lt + i, expr: shrug > 0.3 ? "worried" : "neutral", armA: [lerp(0.3, 1.2, shrug), 0, lerp(0.6, 2.2, shrug)], armB: [lerp(0.3, 1.2, shrug), 0, lerp(0.6, 2.2, shrug)], headTilt: shrug * (i ? -0.5 : 0.5) }));
      P(thirF, { pos: T13, heading: headTo(T13, M), expr: "smile", blink: false, t: lt });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-2.6, -3.0, k), 1.45 + M.y, lerp(-37.0, -37.4, k)), V(-6.2, 0.85 + M.y, -40.2), 42);
      return { post: dof(4.6, 0.0004) };
    },
    // 5. the old camp photo, on the board by the door
    photo(lt, s) {
      campMood("day"); sleepers([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
      const k = ease(clamp(lt / s.dur)), M = V(3.4, 0, 1.6);
      P(miloDayC, { pos: M, heading: -0.25, expr: lt > s.dur * 0.6 ? "worried" : "neutral", look: [0.4, 0.4], t: lt });
      aim(cam, V(lerp(2.6, 2.75, k), 1.5, lerp(0.35, 0.6, k)), V(lerp(3.1, 3.3, k), 1.4, 2.55), lerp(40, 34, k));
      return { post: dofTo(PHOTO, 0.0005) };
    },
    // 6. same raincoat. same smile. same kid. (in on the photo, a step per word)
    same(lt, s) {
      campMood("day"); const ws = [0, 1, 2].map((i) => wordAt(s, "s5", /^same/i, 0.2 + i * 0.3, i) - 0.1);
      const stage = ws.filter((w) => lt >= w).length, k = ease(clamp((lt - (ws[stage - 1] ?? 0)) / 0.35));
      const dist = [0.75, 0.48, 0.32, 0.22][stage], prev = [0.75, 0.75, 0.48, 0.32][stage], dd = lerp(prev, dist, stage ? k : 0);
      const tgt = PHOTO.clone().lerp(THIR_IN_PHOTO, stage ? clamp(0.4 + stage * 0.3) : 0).add(V(0, stage === 2 ? 0.02 : 0, 0));
      aim(cam, tgt.clone().add(V(0, 0, -dd)), tgt, 36); hand(cam, 0.002, lt);
      return { fx: { vignette: 0.55 } };
    },
    // 7. 3:00 a.m.
    wake(lt, s) {
      campMood("night"); sleepers([2, 13]);
      const up = sm(0.15, 0.7, lt);
      P(miloC, { pos: MILOBED.seat.clone(), heading: MILOBED.heading + 0.5, sit: 1, seatH: 0.03, legs: [[1.4, 1.5], [1.4, 1.55]], lean: lerp(-0.7, 0, up), expr: up > 0.5 ? "scared" : "sleepy", look: [-1, 0.2], armA: [0.4, 1, 0.5], armB: [0.4, 1, 0.5], t: lt });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-2.0, -1.8, k), 1.2, lerp(0.95, 0.8, k)), V(-0.45, 1.3, -0.75), 44);
      return { draw: clock("3:00 AM", sm(0.4, 0.6, lt) * (Math.sin(lt * 5) > -0.6 ? 1 : 0.4)), post: dof(1.9, 0.0004), fx: { vignette: 0.55 } };
    },
    // 8. the bunk by the window: empty, the curtain lifting
    empty(lt, s) {
      campMood("night"); sleepers([2]); WINTOP.lump.visible = false; C.setCurtain(0.6 + 0.4 * Math.sin(lt * 1.7), lt);
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-1.4, -2.3, k), lerp(1.75, 1.85, k), lerp(0.35, 0.2, k)), V(-4.0, 1.55, -0.05), 40);
      return { post: dof(2.0, 0.0006), fx: { vignette: 0.6 } };
    },
    // 9. the flashlight, the footprints, into the woods
    follow(lt, s) {
      forestMood("moon"); const k = clamp(lt / s.dur);
      const mp = walkTo(G(-8.8, -42.2), G(-13.4, -41.9), k, 0.4); const hp = mp.pos.clone().add(V(-0.25, 0.75, 0.15));
      torch(F, hp, hp.clone().add(V(-2.2, -0.85, Math.sin(lt * 1.3) * 0.25)), 1);
      P(miloF, { ...mp, expr: "scared", armB: [1.2, 1, 0.2], props: { B: "flashlight" }, tint: 0x6a78a4, t: lt });
      aim(cam, mp.pos.clone().add(V(1.7, 1.3, 2.3)), mp.pos.clone().add(V(-1.0, 0.5, 0)), 44); hand(cam, 0.01, lt);
      return { fx: { vignette: 0.65 }, post: dof(2.6, 0.0004) };
    },
    // 10. at the edge of the trees, facing away
    edge(lt, s) {
      forestMood("moon"); const k = ease(clamp(lt / s.dur)), M = G(lerp(-14.2, -15.6, k), -41.7), hp = M.clone().add(V(-0.2, 0.78, 0.1));
      torch(F, hp, EDGE.clone().add(V(0, 0.9, 0)), 1);
      P(miloF, { ...walkTo(G(-14.2, -41.7), G(-15.6, -41.7), k, 0.4), expr: "scared", armB: [1.3, 1, 0.15], props: { B: "flashlight" }, tint: 0x6a78a4, t: lt });
      P(thirF, { pos: EDGE, flat: { yaw: FACE_W }, expr: "smile", blink: false, t: lt });
      aim(cam, V(lerp(-12.4, -13.6, k), 1.45 + M.y, lerp(-41.0, -41.2, k)), EDGE.clone().add(V(0, 0.8, 0)), lerp(36, 30, k));
      return { fx: { vignette: 0.65 }, post: dofTo(EDGE, 0.0006) };
    },
    // 11-13. around him: the camera circles with Milo. he doesn't turn. from the side, he's a sheet of paper.
    around(lt, s) { return orbit(lt, s, 0, 0.42); },
    noturn(lt, s) { return orbit(lt, s, 0.42, 0.75); },
    thin(lt, s) {   // dead side-on: a sliver, a line, then barely anything
      forestMood("moon"); const a = lerp(1.48, 1.56, ease(clamp(lt / s.dur))), r = 2.4, c = EDGE.clone().add(V(0, 0.75, 0));
      const M = G(EDGE.x - 1.0, EDGE.z + 0.6);
      torch(F, M.clone().add(V(0, 0.8, 0)), c, 1, 0.4);
      P(thirF, { pos: EDGE, flat: { yaw: FACE_W }, expr: "smile", blink: false, t: lt });
      P(miloF, { pos: M, heading: headTo(M, EDGE), expr: "shocked", armB: [1.2, 1, 0.1], props: { B: "flashlight" }, tint: 0x8a98c4, t: lt });
      aim(cam, V(EDGE.x + Math.cos(a) * r * 0.2 + 0.0, c.y + 0.12, EDGE.z + Math.sin(a) * r), c.clone().add(V(0, 0.05, 0)), 30);
      return { fx: { vignette: 0.65 }, post: dofTo(EDGE, 0.0008) };
    },
    // 14. from the front: smiling
    front(lt, s) {
      forestMood("moon"); const k = ease(clamp(lt / s.dur)), M = G(EDGE.x - 1.5, EDGE.z + 0.55);
      torch(F, M.clone().add(V(0.15, 0.85, 0)), EDGE.clone().add(V(0, 0.85, 0)), 1, 0.5);
      P(thirF, { pos: EDGE, flat: { yaw: FACE_W }, expr: "smile", blink: false, look: [0, 0], t: lt });
      P(miloF, { pos: M, heading: headTo(M, EDGE), expr: "scared", armB: [1.25, 1, 0.1], props: { B: "flashlight" }, tint: 0x6a78a4, t: lt });
      aim(cam, V(EDGE.x - lerp(3.0, 2.2, k), EDGE.y + 1.05, EDGE.z + lerp(0.15, 0.05, k)), EDGE.clone().add(V(0, 0.9, 0)), 34);
      return { fx: { vignette: 0.6 }, post: dofTo(EDGE, 0.0006) };
    },
    // 15. the paper bends toward him ... and comes for the camera
    bend(lt, s) {
      forestMood("moon"); const tS = s.E("s14") + 0.35, k = ease(clamp(lt / tS)), M = G(EDGE.x - 1.5, EDGE.z + 0.55);
      const lunge = clamp((lt - tS) / 0.16), scream = lt > tS;
      torch(F, M.clone().add(V(0.15, 0.85, 0)), EDGE.clone().add(V(0, 0.85, 0)), lt > tS + 0.5 ? (Math.sin(lt * 50) > 0 ? 1 : 0) : 1, 0.5);
      const yaw = FACE_W + Math.atan2(M.z - EDGE.z, -(M.x - EDGE.x)) * 0.0, pos = EDGE.clone().lerp(M, lunge * 0.62);
      P(thirF, { pos, flat: { yaw: FACE_W + 0.25 * k, bend: lerp(0, 0.75, k) + lunge * 0.4 }, expr: scream ? "scream" : "smile", blink: false, t: lt, tint: scream ? 0xffffff : undefined });
      if (!scream) P(miloF, { pos: M, heading: headTo(M, EDGE), expr: "shocked", armB: [1.25, 1, 0.1], armA: [0.9, 1, 1.6], props: { B: "flashlight" }, tint: 0x6a78a4, t: lt });
      if (!scream) aim(cam, V(EDGE.x - lerp(2.4, 1.9, k), EDGE.y + 1.0, EDGE.z + lerp(0.1, -0.35, k)), EDGE.clone().add(V(0, 0.9, 0)), lerp(36, 40, k));
      else { aim(cam, V(EDGE.x - 1.9, EDGE.y + 1.0, EDGE.z - 0.35), pos.clone().add(V(0, 0.98, 0)), 40); shake(cam, 0.03 * clamp(1 - (lt - tS) / 1.0), lt); }
      return { fx: { vignette: 0.7, flash: scream ? clamp(1 - (lt - tS) / 0.3) * 0.7 : 0, black: lt > tS + 0.9 ? 1 : 0 }, post: {} };
    },
    // 16. run
    ran(lt, s) {
      const bs = tl.shots.find((x) => x.id === "bend"); if (lt < s.lead - 0.12) return SH.bend(lt + bs.dur, bs);   // the scare plays out in the pause before "Milo ran."
      lt -= s.lead - 0.12; forestMood("moon"); const k = clamp(lt / s.dur), p0 = G(-15.6, -41.2), p1 = G(-9.6, -42.0), mp = walkTo(p0, p1, k, 0.75);
      const hp = mp.pos.clone().add(V(0.25, 0.75, 0.1)); torch(F, hp, hp.clone().add(V(2.5, -0.7 + Math.sin(lt * 9) * 0.5, Math.sin(lt * 7) * 1.2)), 1);
      P(miloF, { ...mp, run: 1, walk: mp.walk, expr: "scared", props: { B: "flashlight" }, tint: 0x6a78a4, t: lt, look: [-1, 0] });
      aim(cam, V(mp.pos.x + 2.8, mp.pos.y + 1.1, -41.6 + Math.sin(lt * 2) * 0.2), mp.pos.clone().add(V(0, 0.75, 0)), 40); shake(cam, 0.012, lt);
      return { fx: { vignette: 0.7, black: clamp(1 - lt / 0.12) }, post: {} };
    },
    // 17. the door bangs open; the counselor sits up
    burst(lt, s) {
      campMood("night", { door: 1 }); sleepers([2, 13]); C.setDoor(easeBack(clamp(lt / 0.25)) * 1); C.cotBlanket.visible = true;
      const up = sm(0.4, 1.0, lt);
      P(miloC, { pos: V(4.0 - sm(0.1, 0.6, lt) * 0.6, 0, -1.2), heading: -Math.PI / 2, expr: "scared", talk: lt > s.dur * 0.35 ? (Math.sin(lt * 20) + 1) / 2 : 0, armA: [1.3, 1, 0.8], armB: [1.4, 1, 0.6], t: lt, tint: 0x7a88b8 });
      P(counC, { pos: V(3.75, 0.47, 1.15), heading: -Math.PI + 0.6, sit: up, seatH: 0.02, lean: lerp(-1.2, 0, up), legs: [[1.5, 0.05], [1.5, 0.05]], expr: up > 0.5 ? "surprised" : "sleep", t: lt });
      if (lt < s.dur * 0.45) aim(cam, V(2.0, 1.3, 0.9), V(3.8, 1.0, -1.2), 46); else aim(cam, V(1.6, 1.35, -0.3), V(3.75, 0.9, 1.2), 42);
      return { fx: { vignette: 0.6, flash: clamp(1 - lt / 0.15) * 0.2 }, post: {} };
    },
    // 18. one. two. three.
    count(lt, s) { return headcount(lt, s, [0, 1, 2], (k) => wordAt(s, "s17", /^(one|two|three)/i, 0.2 + k * 0.3, k)); },
    // 19. eleven. twelve. (twelve is on the bunk under the window)
    twelve(lt, s) { return headcount(lt, s, [10, 11], (k) => wordAt(s, "s18", /^(eleven|twelve)/i, 0.3 + k * 0.4, k)); },
    // 20. twelve kids. everyone's here. (the light clicks off)
    here(lt, s) {
      campMood("night", { door: 0.6 }); sleepers([2, 13]); C.setDoor(1);
      const off = s.dur * 0.55, down = sm(0.2, 1.2, lt);
      P(counC, { pos: V(3.75, 0.47, 1.15), heading: -Math.PI + 0.6, sit: 1 - down, seatH: 0.02, lean: lerp(0, -1.2, down), legs: [[1.5, 0.05], [1.5, 0.05]], expr: down > 0.6 ? "sleepy" : "bored", armB: [1.0, 1, 0.3], props: { B: "flashlight" }, t: lt });
      if (lt < off) torch(C, V(3.6, 1.05, 1.0), V(1.0, 0.2, 0.2), 0.7);
      P(miloC, { pos: V(3.35, 0, -1.2), heading: headTo(V(3.35, 0, -1.2), V(3.75, 0, 1.15)), expr: "worried", armA: [0.7, 1, 1.0], t: lt, tint: 0x5a6894 });
      aim(cam, V(3.9, 1.3, 2.4), V(3.55, 0.8, -0.6), 46);
      return { post: dof(3.6, 0.0005), fx: { vignette: 0.6 } };
    },
    // 21. but Milo was still standing by the door
    door(lt, s) {
      campMood("night", { door: 1 }); sleepers([2, 13]); C.setDoor(1);
      const k = ease(clamp(lt / s.dur)), M = V(3.45, 0, -1.2);
      P(miloC, { pos: M, heading: -Math.PI / 2 + Math.sin(lt * 0.9) * 0.4, expr: "worried", look: [Math.sin(lt * 1.3), 0], armA: [0.5, 1, 1.2], armB: [0.4, 1, 1.0], t: lt, tint: 0x6a78a8 });
      aim(cam, V(lerp(2.25, 2.45, k), 1.05, lerp(-0.05, -0.25, k)), M.clone().add(V(0, 0.75, 0)), 40);
      return { post: dofTo(M, 0.0007), fx: { vignette: 0.6 } };
    },
    // 22. his hands: paper (from his feet up); and side-on, he's as thin as the other one
    hands(lt, s) {
      campMood("night", { door: 1 }); sleepers([2, 13]); C.setDoor(1);
      const M = V(3.45, 0, -1.2), tP = wordAt(s, "s21", /^they/i, 0.55) - 0.2, pk = sm(tP - 0.5, s.dur - 0.5, lt), tTurn = s.dur - 0.9;
      const flat = lt > tTurn ? { yaw: -Math.PI / 2 } : undefined;
      P(miloC, { pos: M, heading: -Math.PI / 2, expr: pk > 0.3 ? "scared" : "worried", look: [0, -1], nod: -1, armA: [1.0, 1, 1.4], armB: [1.0, 1, 1.4], paperK: pk, flat, t: lt, tint: 0x8a98c8 });
      const a = sm(tTurn, s.dur, lt) * 1.38;
      aim(cam, V(M.x - Math.cos(a) * 1.7, 1.05, M.z - Math.sin(a) * 1.7), M.clone().add(V(0, 0.75, 0)), 38);
      return { post: dofTo(M, 0.0006), fx: { vignette: 0.6 } };
    },
    // 23. next summer: the headcount by the cabin... thirteen. (Milo, flat, smiling)
    next(lt, s) {
      forestMood("day"); const t13 = wordAt(s, "s22", /^thirteen/i, 0.75) - 0.1;
      const spots = Array.from({ length: 13 }, (_, i) => G(-11.2 + i * 0.62, -39.3 + Math.sin(i * 1.7) * 0.15));
      newKidsF.forEach((c, i) => P(c, { pos: spots[i], heading: 0.05, t: lt + i, expr: ["happy", "grin", "neutral", "happy"][i % 4], armA: [0.3, -1, 0.6] }));
      P(ghostMilo, { pos: spots[12], flat: { yaw: 0.0 }, expr: "smile", blink: false, t: lt });
      P(counF, { pos: G(-6.0, -36.2), heading: Math.PI - 0.3, expr: lt > t13 ? "worried" : "neutral", armA: [1.5, 1, 0.1], t: lt });
      const c0 = 0.25, step = Math.min(0.15, (t13 - 0.4) / 12), list = newKidsF.map((c, i) => [c, i + 1, c0 + i * step]);
      const k = ease(clamp(lt / s.dur)), cx = lerp(-9.0, -4.4, sm(0, t13, lt));
      aim(cam, V(cx + lerp(0.6, 0.2, k), 1.35 + spots[6].y, -34.2 + k * 1.4), V(cx, 0.85 + spots[6].y, -39.3), lerp(44, 34, sm(t13 - 0.3, s.dur, lt)));
      return { draw: both(counting(list, lt), tagAt(ghostMilo, "13", clamp((lt - t13) / 0.15), { col: "#ff3b3b", size: 96 })), post: dof(4.5, 0.0004) };
    },
    // 24. would you have followed him? (dusk, at the trees, the new thirteenth)
    ask(lt, s) {
      forestMood("dusk"); const k = ease(clamp(lt / s.dur)), Pp = G(-17.0, -38.6);
      P(ghostMilo, { pos: Pp, flat: { yaw: headTo(Pp, G(-12, -37.2)) }, expr: "smile", blink: false, t: lt });
      aim(cam, V(lerp(-12.6, -14.6, k), 1.3 + Pp.y, lerp(-37.3, -37.8, k)), Pp.clone().add(V(0, 0.85, 0)), lerp(30, 24, k));
      return { post: dofTo(Pp, 0.0007), fx: { vignette: 0.6 } };
    },
  };
  // the camera circles the flat kid together with Milo: from behind (east) round to the south side
  function orbit(lt, s, a0, a1) {
    forestMood("moon"); const k = lerp(a0, a1, ease(clamp(lt / s.dur))), ang = k * Math.PI / 2;   // 0 = due east (behind him), 1 = due south (side-on)
    const c = EDGE.clone(), ring = (r, x = 0) => G(c.x + Math.cos(ang + x) * r, c.z + Math.sin(ang + x) * r);
    const M = ring(1.7, 0.05), hp = M.clone().add(V(0, 0.8, 0));
    torch(F, hp, c.clone().add(V(0, 0.85, 0)), 1, 0.5);
    P(thirF, { pos: EDGE, flat: { yaw: FACE_W }, expr: "smile", blink: false, t: lt });
    P(miloF, { pos: M, heading: headTo(M, c) + 0.9, walk: lt * 1.6, amt: 0.6, expr: "scared", look: [-1, 0], armB: [1.25, 1, 0.1], props: { B: "flashlight" }, t: lt, tint: 0x6a78a4 });
    const cp = ring(3.6, -0.12); aim(cam, V(cp.x, c.y + 1.3, cp.z), c.clone().add(V(0, 0.8, 0)), 40);
    return { fx: { vignette: 0.65 }, post: dofTo(EDGE, 0.0005) };
  }
  // the counselor, sitting up on his cot, counting with the flashlight
  function headcount(lt, s, nums, timeOf) {
    campMood("night", { door: 0.6 }); sleepers([2, 13]); C.setDoor(1);
    const times = nums.map((n, k) => timeOf(k) - 0.12), cur = times.filter((x) => lt >= x).length - 1;
    const beds = COUNT.map((bi) => (bi === 2 ? WINTOP : B[bi]));   // Milo's bed is empty: the light skips it ... and twelve is the window bunk
    const order = [0, 1, 3, 4, 5, 11, 10, 9, 8, 7, 6].map((bi) => B[bi]).concat([WINTOP]);
    const tg = (i) => order[i < 0 ? Math.max(0, nums[0] - 1) : nums[i]].mid.clone().add(V(0, 0.2, 0)), kk = cur < 0 ? 0 : sm(times[cur], times[cur] + 0.15, lt);
    const from = V(3.55, 1.1, 1.0); torch(C, from, tg(cur - 1).lerp(tg(cur), kk), 1);
    const twelve = nums.includes(11), on13 = twelve && cur === nums.length - 1;
    if (twelve) P(thirC, seatPose(WINTOP, lt, { expr: "smile", blink: false, look: [1, -0.2] }));
    P(counC, { pos: V(3.75, 0.47, 1.15), heading: -Math.PI / 2 - 0.4, sit: 1, seatH: 0.02, legs: [[1.5, 0.05], [1.5, 0.05]], expr: "sleepy", armB: [1.3, 1, 0.2], props: { B: "flashlight" }, t: lt });
    const tag = (n, i) => (g) => { const a = clamp((lt - times[i]) / 0.15); if (a <= 0) return; const p = nums[i] === 11 ? thirC.headWorld().add(V(0, 0.42, 0)) : tg(i).add(V(0, 0.55, 0)), [x, y] = toScreen(p); g.save(); g.globalAlpha = a; g.font = `900 ${80 * (0.7 + 0.3 * easeBack(a))}px Nunito, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 12; g.strokeStyle = "rgba(10,8,20,0.9)"; g.strokeText(String(n + 1), x, y); g.fillStyle = "#fff"; g.fillText(String(n + 1), x, y); g.restore(); };
    if (on13) { const k = ease(sm(times[cur], s.dur, lt)); aim(cam, V(lerp(2.6, 0.2, k), lerp(1.6, 1.9, k), lerp(0.3, 0.15, k)), V(-3.55, lerp(1.6, 2.1, k), 0.05), lerp(42, 30, k)); }
    else { const lk = tg(cur - 1).lerp(tg(cur), sm(0, 0.3, cur < 0 ? 0 : lt - times[cur])); aim(cam, twelve ? V(2.6, 1.6, 0.3) : V(3.9, 1.75, 0.75), lk.add(V(0, 0.3, 0)), 40); }
    return { draw: both(...nums.map((n, i) => tag(n, i))), post: on13 ? dofTo(WINTOP.seat, 0.0005) : {}, fx: { vignette: 0.6 } };
  }

  // ------------------------------------------------------------------ the ending
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    const g = wt(a, /^free/i);
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["HORROR", "#ff4a4a"], ["ARCADE", "#3dff7a"], ["PUZZLES", "#4fa8ff"], ["RACING", "#ff3df0"]], t17: a.t, tFree: g, genres: [0, 1, 2, 3].map((i) => g + 0.25 + i * 0.22), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }

  const route = (sh, lt, t) => {
    if (sh.id === "cta") {
      const L = sh.L("n91"), popK = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
      const k = ease(clamp(lt / sh.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    }
    reset(); tt = t; queue = [];
    const forest = ["arrive", "never", "name", "follow", "edge", "around", "noturn", "thin", "front", "bend", "ran", "next", "ask"].includes(sh.id);
    const set = forest ? F : C; cam = set.camera;
    const o = (SH[sh.id] || SH.hook)(lt, sh, t) || {};
    const camF = set.camera, cp = camF.position;
    queue.forEach(([c, a]) => { c.pose(camF, a); const p = c.root.position; if (!a.flat && Math.hypot(p.x - cp.x, p.z - cp.z) < (o.cull ?? 0.45)) c.root.visible = false; });
    const cut = clamp(1 - lt / 0.1);
    const day = forest ? F.scene.userData.mode === "day" : C.mood === "day";
    return { set, exposure: o.exposure, bloom: o.bloom, post: { ...(set.post || {}), ...(forest ? { ao: null } : {}), ...(o.post || {}) }, fx: { grain: 0.04, vignette: 0.4, black: cut * 0.35, ...(o.fx || {}) }, state: { capStyle: "story", capY: o.capY, draw: o.draw } };
  };
  route.sets = { C, F, cta, thirF, thirC, miloC, miloF, ghostMilo, counC };
  return route;
}
