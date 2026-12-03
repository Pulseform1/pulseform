// LIGHTS OUT AT NINE: a storybook town where every light goes off at nine and nobody will say why. Milo, new in
// town, sneaks out to find out: the whole town is in the town hall, racing each other at Hyperlane (a free Pulsebox
// game), and the unbeaten champion is his own grandma. He beats her by a tenth of a second; now she goes to bed at
// 8:45 to practise. Round-headed townsfolk (src/sets/folk.js) in a little mountain town (src/sets/town.js).
import * as THREE from "three";
import { createTown, createHall } from "../../sets/town.js";
import { createCta } from "../../sets/cta.js";
import { V, clamp, lerp, ease, aim, hand } from "../../sets/kit.js";

const W = 1080, H = 1920, TAU = Math.PI * 2;
const easeOut = (k) => 1 - (1 - k) * (1 - k), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const angTo = (from, to) => { let d = to - from; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

export async function makeShots(renderer, tl) {
  const T = await createTown(renderer), HL = await createHall(renderer), cta = createCta();
  T.truck.position.x = -20; T.scene.updateMatrixWorld(true);
  const C = T.cast, HC = HL.cast, line = (id) => tl.lines.find((l) => l.id === id);
  const G = (x, y, z) => T.gma.group.localToWorld(V(x, y, z));
  const tc = T.camera, hc = HL.camera;
  const hide = (list) => list.forEach((f) => (f.root.visible = false)), show = (f) => (f.root.visible = true);
  const townPeople = [...Object.values(C), ...T.folk];
  const dof = (focus, aperture = 0.0006, maxblur = 0.007) => ({ dof: { focus, aperture, maxblur } });
  // walk from a to b over k in [0,1]; returns pose args (position, facing, walk phase)
  const walk = (a, b, k, stride = 0.62) => { const p = a.clone().lerp(b, k), d = b.clone().sub(a); return { pos: p, yaw: Math.atan2(d.x, d.z), walk: (a.distanceTo(b) * k) / stride, amt: k > 0 && k < 1 ? 1 : 0 }; };
  // a cardboard box for Milo to carry
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.38), new THREE.MeshStandardMaterial({ color: 0xc8a070, roughness: 0.9 })); box.castShadow = true; T.scene.add(box);
  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.37, 0.39), new THREE.MeshStandardMaterial({ color: 0xe8d8b0, roughness: 0.6 })); box.add(tape);
  // screens: Milo's and Grandma's monitors get their own pictures
  HL.miloSeat.face.material = new THREE.MeshBasicMaterial({ map: HL.mScr.tex });
  // the hall's townsfolk at their desks
  const seated = [...HL.seatOf.entries()];
  const typing = (t, i) => ({ armL: [-1.25 + Math.sin(t * 19 + i) * 0.06, 0.28], armR: [-1.25 + Math.sin(t * 23 + i * 2) * 0.06, 0.28] });
  // the race (a = Grandma's distance, b = Milo's; lap) at film time t, from "race" to "finish"
  const raceT0 = () => tl.shots.find((s) => s.id === "race")?.t0 ?? 0;
  function raceAt(t) {
    const fin = tl.shots.find((s) => s.id === "finish"), lapS = tl.shots.find((s) => s.id === "lap");
    const t0 = raceT0(), tF = fin ? fin.t0 + fin.dur * 0.32 : t0 + 9, k = clamp((t - t0) / (tF - t0));
    const lap = t < (lapS ? lapS.t0 : 1e9) ? 2 : 3;
    // Grandma leads; Milo closes and passes her right at the line
    const gap = lerp(1.6, 0.9, sm(0, 0.6, k)) - sm(0.7, 1, k) * 1.0;
    return { a: k * 30 + gap, b: k * 30, lap, finish: clamp((t - tF) / 0.25), t };
  }
  const drawScreens = (t, which = "all") => {
    const r = raceAt(t), base = { t: t * 0.9, a: r.a, b: r.b, lap: r.lap, finish: r.finish };
    if (which === "all" || which === "big") HL.big.draw({ ...base, view: "both" });
    if (which === "all" || which === "crowd") HL.crowd.draw({ ...base, view: "both", palette: 1 });
    if (which === "all" || which === "g") HL.gScr.draw({ ...base, view: "a" });
    if (which === "all" || which === "m") HL.mScr.draw({ ...base, view: "b" });
  };

  // ------------------------------------------------------------------ 2D: time stamps, game badge, confetti
  const tag = (text, a = 1, y = 250) => (g) => {
    if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = "900 44px Nunito, sans-serif"; const w = g.measureText(text).width + 120;
    g.fillStyle = "rgba(20,16,30,.72)"; rr(g, W / 2 - w / 2, y - 40, w, 80, 40); g.fill();
    g.strokeStyle = "#ffe27a"; g.lineWidth = 5; g.beginPath(); g.arc(W / 2 - w / 2 + 52, y, 20, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(W / 2 - w / 2 + 52, y - 11); g.lineTo(W / 2 - w / 2 + 52, y); g.lineTo(W / 2 - w / 2 + 61, y + 6); g.stroke();
    g.fillStyle = "#fff"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(text, W / 2 - w / 2 + 86, y + 2); g.restore();
  };
  const badge = (a) => (g) => {
    if (a <= 0) return; g.save(); g.globalAlpha = a; const y = 330; g.font = "900 46px Nunito, sans-serif"; const t1 = "HYPERLANE", t2 = "FREE ON PULSEBOX", w1 = g.measureText(t1).width; g.font = "800 34px Nunito, sans-serif"; const w2 = g.measureText(t2).width, w = Math.max(w1, w2) + 90;
    g.fillStyle = "rgba(12,8,24,.86)"; rr(g, W / 2 - w / 2, y - 70, w, 140, 30); g.fill(); g.strokeStyle = "#c6ff3d"; g.lineWidth = 4; rr(g, W / 2 - w / 2, y - 70, w, 140, 30); g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 46px Nunito, sans-serif"; g.fillStyle = "#3df0ff"; g.fillText(t1, W / 2, y - 22); g.font = "800 34px Nunito, sans-serif"; g.fillStyle = "#c6ff3d"; g.fillText(t2, W / 2, y + 28); g.restore();
  };
  const CONF = Array.from({ length: 140 }, (_, i) => ({ x: Math.random() * W, v: 260 + Math.random() * 420, s: 10 + Math.random() * 14, c: ["#ff4fa3", "#3df0ff", "#ffe27a", "#c6ff3d", "#ffffff"][i % 5], r: Math.random() * TAU, w: 2 + Math.random() * 5, d: Math.random() * 0.4 }));
  const confetti = (lt) => (g) => { CONF.forEach((p) => { const k = lt - p.d; if (k < 0) return; const y = -40 + k * p.v; if (y > H + 40) return; g.save(); g.translate(p.x + Math.sin(k * p.w) * 30, y); g.rotate(p.r + k * p.w); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); }); };
  const both = (...fs) => (g, t) => fs.forEach((f) => f && f(g, t));

  // ------------------------------------------------------------------ the shots
  const night = (o = {}) => { T.setMood("night"); T.lights({ all: 0, lampsOn: 0, hall: 1, clockGlow: 0.7, ...o }); };
  const hallBase = (t, o = {}) => {
    drawScreens(t);
    seated.forEach(([f, s], i) => f.set({ pos: s.pos, yaw: s.yaw, sit: 1, ...typing(t, i), expr: "focused", t: t + i * 0.7, headPitch: 0.05 }));
    HL.seats.forEach((s) => (s.chair.rotation.y = 0));
    HC.grandma.set({ pos: V(0, 0.15, -9.62), yaw: Math.PI, sit: 1, ...typing(t, 99), expr: "smug", t }); HL.chairT.rotation.y = 0;
    HC.milo.root.visible = false; HL.hallDoors.forEach((d) => (d.rotation.y = 0));
    HL.blueFill.position.set(0, 3.5, HL.Z0 + 3); HL.blueFill.intensity = 10;
  };
  const SH = {
    // 1. the hook: a lit-up town at night, the clock strikes nine, and every light goes out
    nine(lt, s, t) {
      T.setMood("night"); T.focus(6, 0, 34);
      const t9 = Math.min(s.dur * 0.32, 1.25), off = (x) => t9 + 0.15 + clamp((24 - x) / 50) * 1.3;   // far end first, rolling towards us
      T.lights({ windows: (n, b) => (lt < off(b.group.position.x) ? 1 : 0), lampsOn: (i, p) => (lt < off(p.x) + 0.05 ? 1 : 0), near: V(-2, 0, 0), hall: 1, clockGlow: 0.8 });
      T.setClock(lt < t9 ? 8 : 9, lt < t9 ? 59 + lt / t9 * 0.9 : 0);
      T.bell.rotation.z = lt > t9 ? Math.sin((lt - t9) * 7) * 0.35 * Math.exp(-(lt - t9) * 0.6) : 0;
      hide(townPeople);
      // three townsfolk hurrying down the street towards the town hall
      T.folk.slice(0, 3).forEach((f, i) => { show(f); const a = V(-4 + i * 1.3, 0.02, -1.6 + i * 1.5), b = a.clone().add(V(9, 0, 0)); f.set({ ...walk(a, b, clamp(lt / 6)), expr: "deadpan", t: lt, amt: 1 }); });
      const k = ease(clamp(lt / s.dur));
      aim(tc, V(lerp(-16, -11, k), lerp(1.4, 2.4, k), 1.2), V(30, lerp(8, 9.5, k), 0), lerp(40, 36, k)); hand(tc, 0.03, lt);
      return { set: T, post: {} };
    },
    // 2. Milo arrives with a box; two townsfolk stop and stare
    arrive(lt, s, t) {
      T.setMood("day"); T.focus(-14, 3, 16); T.lights({ hall: 0 }); hide(townPeople);
      const k = clamp(lt / s.dur), m = C.milo; show(m);
      const p = walk(V(-12.6, 0.15, 3.3), V(-13.6, 0.15, 4.6), sm(0, 0.7, k));
      m.set({ ...p, armL: [-1.15, 0.42], armR: [-1.15, 0.42], expr: k > 0.65 ? "curious" : "neutral", headYaw: k > 0.7 ? -0.5 * sm(0.7, 0.85, k) : 0, t });
      const fw = new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)); box.visible = true; box.position.copy(p.pos).addScaledVector(fw, 0.32).add(V(0, 0.74 + (p.amt ? Math.abs(Math.sin(p.walk * TAU)) * 0.03 : 0), 0)); box.rotation.y = p.yaw;
      [T.folk[3], T.folk[4]].forEach((f, i) => { show(f); f.set({ pos: V(-17.2 - i * 0.8, 0.15, 4.5 + i * 0.5), yaw: Math.PI / 2 + 0.1, expr: "deadpan", t: t + i * 1.7, headYaw: i ? -0.2 : 0.15 }); });
      const kk = ease(k);
      T.lamps.forEach((l) => (l.visible = Math.abs(l.position.x + 13) > 4 || l.position.z < 0));
      aim(tc, V(lerp(-11.4, -11.9, kk), 1.3, lerp(0.6, 1.0, kk)), p.pos.clone().add(V(-0.6, 0.9, 0.2)), 44); hand(tc, 0.02, lt);
      return { set: T, post: dof(6.2) };
    },
    // 3. he asks the baker: she flips the sign to CLOSED
    baker(lt, s, t) {
      T.setMood("day"); T.focus(-16, -4, 14); T.lights({}); hide(townPeople); box.visible = false;
      const m = C.milo, b = C.baker, L2 = s.L("s2"), flipT = L2 + s.E("s2") * 0.48;
      show(m); show(b);
      m.set({ pos: V(-16.0, 0.15, -5.0), yaw: -2.3, expr: lt > flipT + 0.3 ? "surprised" : "curious", t, armR: lt < flipT ? [-0.5, 0.3] : undefined });
      const back = sm(flipT + 0.25, flipT + 0.9, lt);
      b.set({ pos: V(-17.0, 0.15, lerp(-5.9, -6.2, back)), yaw: lerp(0.45, 0.1, back), expr: "deadpan", t: t + 1, armR: lt > flipT - 0.4 && lt < flipT + 0.3 ? [-1.9, 0.6] : undefined });
      T.bs.rotation.y = sm(flipT, flipT + 0.35, lt) * Math.PI;
      const k = ease(clamp(lt / s.dur));
      aim(tc, V(lerp(-16.6, -16.75, k), 1.35, lerp(-0.4, -1.0, k)), V(-16.8, 1.35, -5.6), 40); hand(tc, 0.02, lt);
      return { set: T, post: dof(5.0) };
    },
    // 4. he asks the sheriff: down come the blinds
    sheriff(lt, s, t) {
      T.setMood("day"); T.focus(1, -4, 14); T.lights({}); hide(townPeople);
      const m = C.milo, sh = C.sheriff, pullT = s.E("s3") * 0.55 + 0.2;
      show(m); show(sh);
      const lit = T.B.sheriff.lit; lit.transparent = true; lit.opacity = 0.18; lit.emissiveIntensity = 0; T.officeLight.intensity = 9;
      sh.set({ pos: V(-0.25, 0.15, -7.4), yaw: 0.05, expr: "stern", t, armR: lt > pullT - 0.5 ? [-2.7 + sm(pullT, pullT + 0.5, lt) * 1.2, 0.2] : undefined });
      m.set({ pos: V(1.0, 0.15, -5.3), yaw: -2.6, expr: lt > pullT + 0.4 ? "sad" : "curious", t });
      T.blinds.forEach((b) => (b.scale.y = lerp(0.05, 1, sm(pullT, pullT + 0.55, lt))));
      const k = ease(clamp(lt / s.dur));
      aim(tc, V(0.4, 1.45, lerp(-0.7, -1.3, k)), V(0.35, 1.45, -6.6), 40); hand(tc, 0.02, lt);
      return { set: T, post: dof(5.0) };
    },
    // 5. he asks Grandma: "Bedtime." At 8:45.
    grandma(lt, s, t) {
      T.setMood("dusk"); T.focus(-14, 5, 14); T.lights({ all: 0.8, lampsOn: 1, near: V(-14, 0, 4), hall: 0.3 }); hide(townPeople);
      const lit = T.B.sheriff.lit; lit.transparent = false; lit.opacity = 1; T.officeLight.intensity = 0; T.blinds.forEach((b) => (b.scale.y = 0.05));
      const g = C.grandma, m = C.milo, L = s.L("s4"), bedT = L + s.E("s4") * 0.45;
      show(g); show(m);
      const pd = V(-14.3, 0.3, 5.5), mp = V(-13.4, 0.15, 4.4);
      g.set({ pos: pd, yaw: 2.6, expr: lt > bedT - 0.2 ? "stern" : "neutral", t, armR: lt > bedT - 0.3 ? [-2.6, 0.25] : undefined, headPitch: lt > bedT ? -0.05 : 0.05 });
      m.set({ pos: mp, yaw: -0.69, expr: lt > bedT + 0.3 ? "sad" : "curious", t: t + 1, headPitch: -0.12 });
      const k = ease(clamp(lt / s.dur));
      T.lamps.forEach((l) => (l.visible = Math.abs(l.position.x + 13.5) > 4 || l.position.z < 0));
      aim(tc, V(lerp(-13.0, -13.1, k), lerp(1.15, 1.25, k), lerp(1.0, 1.6, k)), V(-13.9, 1.4, 5.0), 44); hand(tc, 0.02, lt);
      return { set: T, post: dof(3.9), draw: tag("8:45 PM", sm(bedT + 0.1, bedT + 0.4, lt)) };
    },
    // 6. 8:59: out of the window, along the porch roof, down the drainpipe
    window(lt, s, t) {
      T.setMood("night"); T.focus(-12, 5, 14); T.lights({ all: 1, windows: { grandma: 0 }, lampsOn: 1, near: V(-12, 0, 4), hall: 1 }); hide(townPeople);
      const m = C.milo; show(m); const k = clamp(lt / s.dur);
      let o;
      if (k < 0.35) { const q = sm(0, 0.35, k); o = { pos: G(-3, lerp(3.4, 3.45, q), lerp(-0.4, 0.7, q)), yaw: Math.PI * 0 + Math.PI, crouch: 1 - q * 0.4, walk: q * 2, amt: 0.6, lean: 0.2 }; o.yaw = Math.atan2(G(-3, 0, 1).x - G(-3, 0, 0).x, G(-3, 0, 1).z - G(-3, 0, 0).z); }
      else if (k < 0.7) { const q = sm(0.35, 0.7, k), a = G(-3, 3.45, 0.7), b = G(-2.85 - 1.35, 3.3, 1.2); o = { ...walk(a, b, q), crouch: 0.6, amt: 0.9 }; o.pos.y = lerp(a.y, b.y, q) - 0.05; }
      else { const q = sm(0.7, 1, k), p = G(-4.3, lerp(3.2, 0.15, q), 0.6); o = { pos: p, yaw: Math.atan2(G(-4.3, 0, -1).x - p.x, G(-4.3, 0, -1).z - p.z), armL: [-2.8, 0.2], armR: [-2.8, -0.1], sway: Math.sin(q * 20) * 0.05 }; }
      m.set({ ...o, expr: "determined", t });
      const kk = ease(k), look = m.root.position.clone().add(V(0, 0.8, 0));
      aim(tc, V(lerp(-12.5, -10.6, kk), lerp(3.2, 1.8, kk), -0.4), look, 40); hand(tc, 0.02, lt);
      return { set: T, post: {}, draw: tag("8:59 PM", sm(0.1, 0.4, lt) * sm(s.dur, s.dur - 0.3, lt)) };
    },
    // 7. nine o'clock: every light in town goes out (Milo in the middle of the street)
    dark(lt, s, t) {
      T.setMood("night"); T.focus(-8, 0, 24);
      const t9 = s.L("s6") + 0.2, off = (x) => t9 + 0.3 + clamp((x + 30) / 55) * 1.1;   // near to far, away from Milo
      T.lights({ windows: (n, b) => (lt < off(b.group.position.x) ? 1 : 0), lampsOn: (i, p) => (lt < off(p.x) ? 1 : 0), near: V(-8, 0, 0), hall: 1, clockGlow: 0.7 });
      T.setClock(9, 0); T.bell.rotation.z = Math.sin(lt * 7) * 0.3;
      hide(townPeople); const m = C.milo; show(m);
      m.set({ pos: V(-10.5, 0.02, 0.8), yaw: Math.PI / 2 + 0.3, expr: lt > off(-10) ? "scared" : "curious", t, headYaw: Math.sin(lt * 2) * 0.3 });
      const k = ease(clamp(lt / s.dur));
      aim(tc, V(lerp(-16, -15, k), lerp(1.3, 1.6, k), lerp(2.4, 2.0, k)), V(-4, 2.4, -0.4), 46); hand(tc, 0.02, lt);
      return { set: T, post: {}, draw: tag("9:00 PM", sm(0.0, 0.3, lt)) };
    },
    // 8. except one: the town hall, every window glowing
    glow(lt, s, t) {
      night({ near: V(26, 0, 0) }); T.focus(26, 0, 22); T.setClock(9, 0); T.bell.rotation.z = Math.sin(lt * 7) * 0.15;
      hide(townPeople); const m = C.milo; show(m); m.set({ pos: V(26.6, 0.02, 0.5), yaw: Math.PI / 2, expr: "curious", t });
      const k = ease(clamp(lt / s.dur));
      aim(tc, V(lerp(18.0, 19.2, k), 0.8, lerp(1.4, 1.1, k)), V(31, 6.2, 0), lerp(62, 58, k));
      return { set: T, post: {} };
    },
    // 9. the door is open a crack; Milo creeps up and peeks in
    door(lt, s, t) {
      night({ near: V(30, 0, 0) }); T.focus(30, 0, 12);
      T.door.rotation.y = 0; T.door2.rotation.y = -0.22;
      hide(townPeople); const m = C.milo; show(m); const k = clamp(lt / s.dur);
      const a = V(27.6, 0.02, 0.9), b = V(30.95, 0.6, -0.55), q = sm(0, 0.65, k);
      const p = walk(a, b, q); p.pos.y = q < 0.45 ? 0.02 : lerp(0.02, 0.6, sm(0.45, 0.9, q));
      m.set({ ...p, crouch: 0.7, lean: 0.15, expr: k > 0.7 ? "surprised" : "curious", t, headYaw: k > 0.7 ? 0.25 : 0, headPitch: k > 0.75 ? 0.08 : 0 });
      { const kk = ease(k); aim(tc, V(lerp(24.2, 26.6, kk), lerp(1.2, 1.3, kk), lerp(0.6, 0.3, kk)), V(30.8, 1.45, 0.1), lerp(38, 34, kk)); return { set: T, post: {} }; }
      const kk = ease((k - 0.55) / 0.45), mh = m.root.position.clone().add(V(0, 1.15, 0));
      aim(tc, V(lerp(27.6, 28.4, kk), 1.45, 0.35), V(31.4, 1.35, -0.1), 34);
      return { set: T, post: dof(2.8, 0.0006) };
    },
    // 10. inside: the entire town
    reveal(lt, s, t) {
      hallBase(t); const m = HC.milo; m.root.visible = true; HL.hallDoors[0].rotation.y = -0.9; HL.hallDoors[1].rotation.y = 0.9;
      m.set({ pos: V(0.35, 0, 6.7), yaw: Math.PI, expr: "shocked", t });
      const k = ease(clamp(lt / s.dur));
      aim(hc, V(lerp(-0.15, 0.0, k), lerp(1.75, 1.95, k), lerp(7.6, 7.0, k)), V(0, lerp(1.3, 1.5, k), -6), lerp(54, 48, k));
      return { set: HL, post: {} };
    },
    // 11. the baker, the sheriff, the mayor: three close-ups, faces lit by their screens
    who(lt, s, t) {
      hallBase(t); const L = s.L("s10"), E = s.E("s10"), part = lt < L + (E - L) * 0.33 ? 0 : lt < L + (E - L) * 0.66 ? 1 : 2;
      const f = [HC.baker, HC.sheriff, HC.mayor][part], seat = HL.seatOf.get(f), face = seat.pos.clone().add(V(0, 1.28, 0));
      f.set({ pos: seat.pos, yaw: seat.yaw, sit: 1, ...typing(t * 1.6, 3), expr: ["focused", "determined", "focused"][part], t: t + 0.4, headPitch: 0.02 });
      HL.blueFill.position.copy(face).add(V(0, 0.15, -0.55)); HL.blueFill.intensity = 1.3;
      const sub = lt - [L - 0.3, L + (E - L) * 0.33, L + (E - L) * 0.66][part];
      aim(hc, face.clone().add(V((part === 1 ? -1 : 1) * (1.25 - sub * 0.05), 0.2, -1.7 + sub * 0.08)), face.clone().add(V(0, -0.12, 0)), 34);
      return { set: HL, post: dof(2.1, 0.0008) };
    },
    // 12. all racing the same free game: Hyperlane, on Pulsebox
    screens(lt, s, t) {
      hallBase(t); const k = ease(clamp(lt / s.dur));
      const L = s.L("s11"), hyT = L + s.E("s11") * 0.55;
      aim(hc, V(0, lerp(2.0, 2.5, k), lerp(4.5, -2.5, k)), V(0, lerp(2.3, 3.7, k), -13.8), lerp(48, 46, k));
      return { set: HL, post: {}, draw: badge(sm(hyT, hyT + 0.35, lt)) };
    },
    // 13. the champion's chair, back to us, the trophy
    champ(lt, s, t) {
      hallBase(t); HL.key.intensity = 80; const k = ease(clamp(lt / s.dur));
      aim(hc, V(lerp(0.7, 0.4, k), lerp(1.8, 1.65, k), lerp(-3.0, -4.6, k)), V(0.5, 1.6, -9.7), 42); hand(hc, 0.01, lt);
      return { set: HL, post: dof(lerp(6.2, 4.3, k), 0.0005) };
    },
    // 14. ...was his grandma (the chair spins round)
    spin(lt, s, t) {
      hallBase(t); const k = sm(0.05, 0.55, lt / s.dur), g = HC.grandma;
      HL.chairT.rotation.y = k * Math.PI;
      g.set({ pos: V(0, 0.15, -9.62), yaw: Math.PI + k * Math.PI, sit: 1, expr: k > 0.8 ? "smug" : "focused", t, armL: [-0.4, 0.5], armR: [-0.4, 0.5], faceX: { glassesGlow: 1 } });
      HL.blueFill.position.set(0, 1.6, -8.3); HL.blueFill.intensity = 4;
      aim(hc, V(0.15, 1.42, lerp(-7.2, -7.6, ease(clamp(lt / s.dur)))), V(0, 1.28, -9.6), 34);
      return { set: HL, post: dof(2.2, 0.001) };
    },
    // 15. every head turns towards the door; silence
    stare(lt, s, t) {
      hallBase(t); const k = sm(0.05, 0.6, lt / s.dur), cam = V(0, 1.55, 6.9);
      seated.forEach(([f, st], i) => { const want = Math.atan2(cam.x - st.pos.x, cam.z - st.pos.z), d = angTo(Math.PI, want), kk = sm(i * 0.03, 0.5 + i * 0.03, k); const yaw = Math.PI + d * 0.55 * kk;
        st.chair.rotation.y = yaw - Math.PI; f.set({ pos: st.pos, yaw, sit: 1, expr: "deadpan", t: t + i, headYaw: d * 0.45 * kk, armL: [-0.3, 0.2], armR: [-0.3, 0.2] }); });
      HL.chairT.rotation.y = Math.PI; HC.grandma.set({ pos: V(0, 0.15, -9.62), yaw: 0, sit: 1, expr: "stern", t, armL: [-0.4, 0.5], armR: [-0.4, 0.5] });
      aim(hc, V(cam.x, cam.y, lerp(cam.z, cam.z - 0.8, ease(clamp(lt / s.dur)))), V(0, 1.2, -4), 44);
      return { set: HL, post: {} };
    },
    // 16. Milo walks to the last empty computer and sits down
    sit(lt, s, t) {
      hallBase(t); const m = HC.milo; m.root.visible = true; const k = clamp(lt / s.dur), seat = HL.miloSeat;
      const p1 = V(0.2, 0, 6.6), p2 = V(seat.pos.x, 0, 5.55), p3 = V(seat.pos.x, 0, seat.pos.z + 0.02);
      let o;
      if (k < 0.6) o = walk(p1, p2, sm(0, 0.6, k)); else if (k < 0.75) { o = walk(p2, p3, sm(0.6, 0.75, k)); } else { o = { pos: seat.pos.clone(), yaw: Math.PI, sit: sm(0.75, 0.9, k) }; o.pos.y = lerp(0, 0.06, o.sit); }
      if (k >= 0.6 && k < 0.75) o.yaw = lerp(o.yaw, Math.PI, sm(0.6, 0.75, k));
      m.set({ ...o, expr: "determined", t, armL: k > 0.85 ? [-1.25, 0.28] : undefined, armR: k > 0.85 ? [-1.25, 0.28] : undefined });
      // everyone's eyes follow him
      seated.forEach(([f, st], i) => { const want = Math.atan2(m.root.position.x - st.pos.x, m.root.position.z - st.pos.z), d = angTo(Math.PI, want); const yaw = Math.PI + d * 0.5; st.chair.rotation.y = yaw - Math.PI; f.set({ pos: st.pos, yaw, sit: 1, expr: "deadpan", t: t + i, headYaw: d * 0.4, armL: [-0.3, 0.2], armR: [-0.3, 0.2] }); });
      HL.chairT.rotation.y = Math.PI; HC.grandma.set({ pos: V(0, 0.15, -9.62), yaw: 0, sit: 1, expr: "smug", t, armL: [-0.4, 0.5], armR: [-0.4, 0.5] });
      const mp = m.root.position; aim(hc, V(lerp(-1.6, -0.8, ease(k)), 1.9, 7.5), V(mp.x, 1.0, mp.z - 0.8), 46);
      return { set: HL, post: {} };
    },
    // 17. one race: Grandma vs Milo (two close-ups)
    race(lt, s, t) {
      hallBase(t); const m = HC.milo; m.root.visible = true; const seat = HL.miloSeat;
      m.set({ pos: seat.pos, yaw: Math.PI, sit: 1, ...typing(t * 1.4, 5), expr: "determined", t });
      HC.grandma.set({ pos: V(0, 0.15, -9.62), yaw: Math.PI, sit: 1, ...typing(t * 1.4, 7), expr: "determined", t, faceX: { glassesGlow: 1 } });
      const L = s.L("s16"), cutT = L + s.E("s16") * 0.45, gFace = V(0, 1.43, -9.62), mFace = seat.pos.clone().add(V(0, 1.28, 0));
      if (lt < cutT) { HL.blueFill.position.copy(gFace).add(V(0, 0.2, -0.6)); HL.blueFill.intensity = 1.3; aim(hc, gFace.clone().add(V(-1.25 + lt * 0.05, 0.2, -1.7)), gFace.clone().add(V(0, -0.12, 0)), 34); return { set: HL, post: dof(2.1, 0.0008) }; }
      HL.blueFill.position.copy(mFace).add(V(0, 0.2, -0.6)); HL.blueFill.intensity = 1.3; aim(hc, mFace.clone().add(V(1.25 - (lt - cutT) * 0.05, 0.2, -1.7)), mFace.clone().add(V(0, -0.12, 0)), 34);
      return { set: HL, post: dof(2.1, 0.0008) };
    },
    // 18. final lap: the big screen, then over Milo's shoulder
    lap(lt, s, t) {
      hallBase(t); const m = HC.milo; m.root.visible = true; const seat = HL.miloSeat;
      m.set({ pos: seat.pos, yaw: Math.PI, sit: 1, ...typing(t * 2, 5), expr: "determined", t });
      seated.forEach(([f, st], i) => f.set({ pos: st.pos, yaw: st.yaw, sit: 1, ...typing(t * 2, i), expr: i % 3 ? "focused" : "scared", t: t + i, headPitch: -0.12 }));
      const cutT = s.L("s17") + s.E("s17") * 0.5;
      if (lt < cutT) { const k = ease(clamp(lt / cutT)); aim(hc, V(0.3, lerp(1.5, 1.7, k), lerp(-1.6, -3.0, k)), V(0, 3.8, -13.8), 44); return { set: HL, post: {} }; }
      const k = ease(clamp((lt - cutT) / (s.dur - cutT)));
      aim(hc, seat.pos.clone().add(V(0.9, 2.1, 1.7 - k * 0.25)), HL.miloSeat.mon.getWorldPosition(V(0, 0, 0)).add(V(0, 0.55, 0)), 40);
      return { set: HL, post: dof(1.9, 0.0008) };
    },
    // 19. Milo wins by a tenth of a second
    finish(lt, s, t) {
      hallBase(t); const m = HC.milo; m.root.visible = true; const seat = HL.miloSeat, k = lt / s.dur;
      const tF = s.dur * 0.32, cheer = lt > tF + 0.1;
      if (lt < tF + 0.55) { aim(hc, V(0, 3.4, -6.4), V(0, 3.8, -13.8), lerp(38, 34, ease(clamp(lt / (tF + 0.55))))); return { set: HL, post: {}, fx: { flash: clamp(1 - (lt - tF) / 0.25) * (lt > tF ? 0.6 : 0) } }; }
      seated.forEach(([f, st], i) => { const hop = Math.abs(Math.sin(t * 9 + i)) * 0.12; f.set({ pos: st.pos, yaw: st.yaw, sit: 1 - sm(0, 0.3, lt - tF - 0.5), hop, armL: [-2.9 + Math.sin(t * 10 + i) * 0.2, 0.3], armR: [-2.9 + Math.cos(t * 9 + i) * 0.2, 0.3], expr: "cheer", t: t + i }); st.chair.rotation.y = 0; });
      m.set({ pos: seat.pos.clone().add(V(0, Math.abs(Math.sin(t * 8)) * 0.25, 0.4)), yaw: 0, sit: 0, armL: [-3.0, 0.4], armR: [-3.0, 0.4], expr: "cheer", t });
      HL.chairT.rotation.y = 0; HC.grandma.set({ pos: V(0, 0.15, -9.62), yaw: Math.PI, sit: 1, expr: "shocked", t, armL: [-1.6, 0.6], armR: [-1.6, 0.6], faceX: { glassesGlow: 1 } });
      const part2 = lt > tF + 0.55 + (s.dur - tF - 0.55) * 0.62;
      if (!part2) { const kk = ease(clamp((lt - tF - 0.55) / 1.4)); aim(hc, V(lerp(1.2, 0.6, kk), 3.1, -7.4), V(0.6, 1.0, 1.5), 52); return { set: HL, post: {}, draw: confetti(lt - tF) }; }
      // Grandma: stunned
      HL.chairT.rotation.y = Math.PI; HC.grandma.set({ pos: V(0, 0.15, -9.62), yaw: 0, sit: 1, expr: "shocked", t, armL: [-1.4, 0.6], armR: [-1.4, 0.6], faceX: { glassesGlow: 0.6 } });
      aim(hc, V(0.1, 1.45, -8.15), V(0, 1.3, -9.6), 34);
      return { set: HL, post: dof(1.5, 0.001), draw: confetti(lt - tF) };
    },
    // 20. now Grandma goes to bed at 8:45... to practise
    twist(lt, s, t) {
      T.setMood("night"); T.focus(-14, 6, 12); T.lights({ all: 0.7, windows: { grandma: 0 }, lampsOn: 1, near: V(-14, 0, 5), hall: 0.6 }); hide(townPeople);
      const g = C.grandma; show(g); g.legs.forEach((L) => (L.hip.visible = false));
      const bedTop = 3.25 + 0.67, p = G(0, bedTop - 0.43 + 0.02, -1.9 - 0.62);
      g.set({ pos: p, yaw: Math.atan2(G(0, 0, 1).x - G(0, 0, 0).x, G(0, 0, 1).z - G(0, 0, 0).z), sit: 1, ...typing(t * 1.8, 2), expr: "determined", t, faceX: { glassesGlow: 1 }, lean: -0.08 });
      T.lamps.forEach((l) => (l.visible = Math.abs(l.position.x + 14) > 3 || l.position.z < 0));
      g.headset.visible = true; T.lapScr.draw({ t: t * 0.9, a: 2, b: 1, lap: 1, view: "a" }); T.lapLight.intensity = 6;
      const k = ease(clamp(lt / s.dur));
      aim(tc, G(lerp(0.6, 0.25, k), lerp(4.6, 4.75, k), lerp(4.6, 2.1, k)), G(0, 4.55, -2.2), lerp(38, 34, k));
      return { set: T, post: {}, draw: tag("THE NEXT NIGHT · 8:45 PM", sm(0.2, 0.5, lt), 250) };
    },
    // 21. who wins the rematch? (Grandma and Milo glare at each other over the trophy)
    pick(lt, s, t) {
      hallBase(t); const m = HC.milo, g = HC.grandma; m.root.visible = true;
      HL.chairT.rotation.y = Math.PI;
      m.set({ pos: V(0.42, 0, -7.4), yaw: -Math.PI / 2, expr: "determined", t, armL: [-0.2, 0.6], armR: [-0.2, 0.6] });
      g.set({ pos: V(-0.42, 0, -7.4), yaw: Math.PI / 2, expr: "determined", t: t + 1, faceX: { glassesGlow: 0 }, armL: [-0.2, 0.6], armR: [-0.2, 0.6] });
      HL.blueFill.position.set(0, 1.8, -6.4); HL.blueFill.intensity = 3;
      const k = ease(clamp(lt / s.dur));
      aim(hc, V(0, 1.5, lerp(-2.2, -2.6, k)), V(0, 1.1, -7.4), 40);
      return { set: HL, post: dof(2.2, 0.0007) };
    },
  };

  // ------------------------------------------------------------------ the ending
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    const g = wt(a, /^free/i);
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"], ["HORROR", "#ff4a4a"]], t17: a.t, tFree: g, genres: [0, 1, 2, 3].map((i) => g + 0.25 + i * 0.22), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }

  const route = (sh, lt, t) => {
    if (sh.id === "cta") {
      const L = sh.L("n91"), popK = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
      const k = ease(clamp(lt / sh.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    }
    // defaults that a shot may have changed
    C.grandma.legs.forEach((L) => (L.hip.visible = true)); C.grandma.headset.visible = false; T.lapLight.intensity = 0; box.visible = false; T.truck.visible = sh.id === "arrive"; T.lamps.forEach((l) => (l.visible = true));
    T.door.rotation.y = 0; T.door2.rotation.y = 0; T.bs.rotation.y = 0; T.bell.rotation.z = 0; HL.key.intensity = 60;
    if (sh.id !== "sheriff") { const lit = T.B.sheriff.lit; lit.transparent = false; lit.opacity = 1; T.officeLight.intensity = 0; T.blinds.forEach((b) => (b.scale.y = sh.id === "nine" || sh.id === "dark" || sh.id === "window" || sh.id === "twist" ? 1 : 0.05)); }
    const o = (SH[sh.id] || SH.reveal)(lt, sh, t);
    const cut = clamp(1 - lt / 0.12);   // a soft dip between shots
    return { set: o.set, post: o.post, fx: { grain: 0, vignette: 0.32, black: cut * 0.35, ...(o.fx || {}) }, state: { capStyle: "story", capY: o.capY, draw: o.draw } };
  };
  route.sets = { T, HL, cta };
  return route;
}
