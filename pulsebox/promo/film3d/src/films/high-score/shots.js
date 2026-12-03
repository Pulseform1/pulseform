// THE SCORE NOBODY COULD BEAT: the old NEON SERPENT machine in Gus's diner has had the same top score for forty
// years. Rosie, new in town, plays it all summer. On the last night of summer, in a storm, she is a hundred points
// away when the power goes out. Gus, the cook who never says a word, runs a cable from his truck, hands her a coin,
// and the whole town comes to watch her beat it. The record she broke was his. The next morning there's a new top
// score, one million and ten, and Gus swears it wasn't him.
// Flat, hand-drawn 2D people (src/sets/toon2d.js) in a 3D diner (src/sets/diner.js) and town (src/sets/town.js).
import * as THREE from "three";
import { createTown } from "../../sets/town.js";
import { createDiner, makeRain, makeBolt, makePickup, makeCable } from "../../sets/diner.js";
import { makeToon, PEOPLE, DOG, townsperson, bubble } from "../../sets/toon2d.js";
import { createCta } from "../../sets/cta.js";
import { V, clamp, lerp, ease, aim, hand } from "../../sets/kit.js";

const W = 1080, H = 1920, TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (k) => 1 - (1 - k) * (1 - k);
const headTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

export async function makeShots(renderer, tl) {
  const D = await createDiner(renderer), T = await createTown(renderer), cta = createCta();
  T.folk.forEach((f) => (f.root.visible = false)); Object.values(T.cast).forEach((f) => (f.root.visible = false));
  const line = (id) => tl.lines.find((l) => l.id === id);
  // a word's time inside a shot (falls back to a fraction of the shot)
  const wordAt = (sh, id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t - sh.t0 : sh.dur * frac; };

  // ------------------------------------------------------------------ the people
  const all = [];
  const mk = (spec, scene) => { const c = makeToon(spec); scene.add(c.root); c.root.visible = false; all.push(c); return c; };
  const rosie = mk("rosie", D.scene), gus = mk("gus", D.scene), mayor = mk("mayor", D.scene), sheriff = mk("sheriff", D.scene), dog = mk(DOG, D.scene);
  const rain = (i, s) => ({ ...s, raincoat: ["#f2c23a", "#e84a5a", "#3a8ee8", "#4ac86a"][i % 4], hat: i % 3 === 0 ? "hood" : s.hat });
  const crowd = Array.from({ length: 9 }, (_, i) => mk(i % 2 ? rain(i, townsperson(i + 2)) : townsperson(i + 2), D.scene));
  const rosieT = mk("rosie", T.scene), momT = mk("mom", T.scene), gusR = mk({ ...PEOPLE.gus, raincoat: "#f2c23a", hat: "hood", apron: null }, T.scene);
  const walkers = Array.from({ length: 7 }, (_, i) => mk(rain(i, townsperson(i + 20)), T.scene));
  let cam = D.camera, tint = 0xffffff, tt = 0;
  // pose a character (shown for this frame); tint follows the shot's light
  // (posed after the shot has aimed its camera, so every card turns to the right camera)
  let queue = [], dropBlockers = false;
  const P = (c, o) => { c.root.visible = true; queue.push([c, { t: tt, tint, ...o }]); return c; };
  const walkTo = (a, b, k, stride = 0.55) => { const p = a.clone().lerp(b, clamp(k)); return { pos: p, heading: headTo(a, b), walk: (a.distanceTo(b) * clamp(k)) / stride, amt: k > 0 && k < 1 ? 1 : 0 }; };
  const toScreen = (v) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };

  // ------------------------------------------------------------------ places in the diner
  const CAB = V(4.4, 0, D.Z0 + 0.4), SCR = V(4.42, 1.4, D.Z0 + 0.46), CRATE = V(4.4, 0.34, D.Z0 + 1.17), CRATE2 = V(3.55, 0, D.Z0 + 1.3);
  const GUS_BAR = V(1.9, 0, D.cZ - 0.92);
  const playArms = (t, k = 1) => ({ armA: [0.95 + Math.sin(t * 13) * 0.08 * k, 1, 0.55 + Math.sin(t * 17) * 0.12 * k], armB: [0.95 + Math.sin(t * 11 + 1) * 0.06 * k, 1, 0.6 + (Math.sin(t * 23) > 0.6 ? 0.25 : 0) * k] });
  const crowdSpots = [[3.1, -2.45], [3.8, -1.75], [4.7, -1.9], [5.4, -2.5], [2.5, -1.5], [3.3, -1.05], [4.4, -0.95], [5.2, -1.3], [2.0, -0.7]].map(([x, z]) => V(x, 0, z));
  // the crowd around the machine, all facing it; mood: 'watch' | 'tense' | 'cheer' | 'turn' (to look at Gus)
  const GUS_CROWD = V(2.95, 0, -2.95);
  const crowdPose = (t, mood = "watch", o = {}) => crowd.forEach((c, i) => {
    const p = crowdSpots[i], face = mood === "turn" ? headTo(p, GUS_CROWD) : headTo(p, SCR), j = i * 1.7;
    const cheer = mood === "cheer", tense = mood === "tense";
    P(c, { pos: p, heading: face, t: t + j, expr: cheer ? ["cheer", "laugh", "amazed", "cheer"][i % 4] : tense ? ["worried", "scared", "worried", "shocked"][i % 4] : mood === "turn" ? "surprised" : ["neutral", "worried", "amazed"][i % 3],
      jump: cheer ? Math.abs(Math.sin(t * 7 + j)) * 0.22 : 0, armA: cheer ? [2.8 + Math.sin(t * 9 + j) * 0.2, 0.1, 0.2] : tense ? [1.6, 1, 2.2] : undefined, armB: cheer ? [2.6, 0.1, 0.3] : tense ? [1.5, 1, 2.3] : (i % 2 ? [0.6, 1, 1.2] : undefined),
      drop: true, props: !cheer && i % 3 === 1 ? { B: "flashlight" } : {}, hatOff: cheer && i % 2 ? sm(0, 0.5, o.cheerK ?? 0) : 0, ...o });
  });

  // ------------------------------------------------------------------ the street: rain, lightning, Gus's truck, the cable
  const R = makeRain(T.scene, { n: 7000, size: [24, 12, 24], opacity: 0.6, len: 0.6 });
  const bolt = makeBolt(); bolt.position.set(-9, 26, 70); bolt.rotation.y = Math.PI; bolt.visible = false; T.scene.add(bolt);
  const truck = makePickup(); truck.group.position.set(-8.0, 0, 2.7); T.scene.add(truck.group); truck.group.visible = false;
  const tlight = new THREE.SpotLight(0xfff0c8, 0, 30, 0.45, 0.6, 1.2); tlight.position.set(-5.8, 0.9, 2.7); tlight.target.position.set(4, 0, 2.7); T.scene.add(tlight, tlight.target);
  const outCable = makeCable([V(-6.4, 1.1, 3.05), V(-5.9, 0.04, 3.5), V(-4.9, 0.04, 4.6), V(-3.9, 0.2, 5.9), V(-3.5, 0.05, 6.4), V(-3.4, 0.05, 7.2)]); T.scene.add(outCable.mesh); outCable.set(0);
  const DOOR = V(-3.5, 0, 6.3);
  // strikes: a flash that flickers and fades
  const flashAt = (lt, times) => times.reduce((a, s) => { const k = lt - s; return k < 0 || k > 0.7 ? a : Math.max(a, Math.exp(-k * 7) * (0.6 + 0.4 * Math.sin(k * 90))); }, 0);
  const storm = (lt, bolts = [], o = {}) => {
    T.setMood("night"); const f = flashAt(lt, bolts);
    T.lights({ windows: { diner: o.dinerLit ?? 1, houseS: 0.6, store: 0.5, post: 0.4, bakery: 0.3 }, lampsOn: o.lamps ?? 1, near: o.near || V(-3, 0, 3) });
    T.scene.fog.color.set(0x141a2c); T.scene.fog.near = 14; T.scene.fog.far = 90; T.scene.backgroundIntensity = 0.1 + f * 0.6;
    T.sun.intensity = 0.25 + f * 6; T.sun.color.set(0xb8c8ff); T.scene.environmentIntensity = 0.25 + f * 0.8;
    T.M.cobble.roughness = 0.25; T.M.pave.roughness = 0.3;
    bolt.visible = f > 0.25; bolt.material.opacity = f;
    R.update(lt, cam.position, { k: 1 }); return f;
  };
  const calm = () => { T.scene.backgroundIntensity = 1; T.M.cobble.roughness = 1; T.M.pave.roughness = 1; bolt.visible = false; R.lines.visible = false; };

  // ------------------------------------------------------------------ 2D bits
  const CONF = Array.from({ length: 160 }, (_, i) => ({ x: Math.random() * W, v: 300 + Math.random() * 420, s: 12 + Math.random() * 14, c: ["#ff4fb8", "#3df0ff", "#ffe27a", "#3dff7a", "#ffffff"][i % 5], r: Math.random() * TAU, w: 2 + Math.random() * 5, d: Math.random() * 0.5 }));
  const confetti = (lt) => (g) => CONF.forEach((p) => { const k = lt - p.d; if (k < 0) return; const y = -40 + k * p.v; if (y > H + 40) return; g.save(); g.translate(p.x + Math.sin(k * p.w) * 30, y); g.rotate(p.r + k * p.w); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore(); });
  const tag = (text, a = 1, y = 300, col = "#ffe27a") => (g) => {
    if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = "900 46px Nunito, sans-serif"; const w = g.measureText(text).width + 80;
    g.fillStyle = "rgba(14,10,28,.78)"; rr(g, W / 2 - w / 2, y - 42, w, 84, 42); g.fill(); g.strokeStyle = col; g.lineWidth = 4; rr(g, W / 2 - w / 2, y - 42, w, 84, 42); g.stroke();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W / 2, y + 2); g.restore();
  };
  const both = (...fs) => (g, t) => fs.forEach((f) => f && f(g, t));
  const say = (c, text, a, o = {}) => (g) => { const h = c.headWorld().add(V(0, (o.up ?? 0.38) * (c.spec.h > 1.5 ? 1 : 0.8), 0)), [x, y] = toScreen(h); bubble(g, text, x + (o.dx ?? 0), y, { a, size: o.size ?? 70, tail: o.tail ?? 1 }); };

  // the machine's screen at any moment
  const scr = (o) => D.cab.draw({ hi: 999990, ...o });
  const night = (o = {}) => D.light({ mood: "night", t: tt, ...o });
  const stormIn = (lt, bolts = [], o = {}) => { const f = flashAt(lt, bolts); D.light({ mood: "storm", t: tt, rain: 1, bolt: f, ...o }); return f; };
  const darkTint = (f = 0, k = 0) => new THREE.Color(0x4c5a84).lerp(new THREE.Color(0xdde6ff), f * 0.8).lerp(new THREE.Color(0xc8d8ff), k).getHex();
  const screenTint = (t, k = 1) => new THREE.Color(0x6a78a4).lerp(new THREE.Color(0xa8dcff).lerp(new THREE.Color(0xc8ffd8), (Math.sin(t * 3) + 1) / 2), 0.75 * k).getHex();
  const dof = (focus, aperture = 0.0007, maxblur = 0.008) => ({ dof: { focus, aperture, maxblur } });
  const dofTo = (v, aperture = 0.0007) => dof(cam.position.distanceTo(V(v.x, cam.position.y, v.z)), aperture);
  const reset = () => {
    all.forEach((c) => (c.root.visible = false)); tint = 0xffffff;
    D.crate.visible = true; D.crate2.visible = false; D.cable.set(0); D.coin.visible = false; D.flash.intensity = 0; D.flash2.intensity = 0; D.cab.grp.position.copy(CAB); D.cab.grp.rotation.set(0, 0, 0); D.cab.stick.rotation.set(0, 0, 0);
    D.setCalendar("AUGUST", 31); D.setClock(9, 10);
    truck.group.visible = false; tlight.intensity = 0; outCable.set(0); truck.hood.rotation.z = 0; truck.hl.emissiveIntensity = 0; calm();
  };

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. the hook: creep in on the machine's high-score table, after hours
    hook(lt, s) {
      night({ power: 0.4 }); scr({ mode: "attract", t: lt, hot: lt > 0.6 ? 0 : -1 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(3.9, 4.42, k), lerp(1.8, 1.47, k), lerp(0.4, -2.78, k)), V(4.42, lerp(1.25, 1.4, k), D.Z0 + 0.4), lerp(40, 40, k)); hand(cam, 0.006, lt);
      return { post: dof(lerp(3.4, 0.6, k), 0.0004) };
    },
    // 2-4. the mayor, the sheriff, the dog, all beaten
    mayor(lt, s) {
      night(); const over = lt > s.dur * 0.42, k = clamp((lt - s.dur * 0.42) / 0.25);
      scr({ mode: over ? "over" : "game", t: lt + 40, score: over ? 120450 : 118000 + lt * 4000, k: over ? 1 : 0 });
      P(mayor, { pos: V(4.4, 0, -3.25), heading: Math.PI, expr: over ? "shocked" : "determined", ...(over ? { armA: [2.6, 0.2, 0.4], armB: [2.5, 0.2, 0.4] } : playArms(lt)), hatOff: Math.sin(clamp(k * 0.6) * Math.PI) * 0.55, jump: over ? Math.max(0, Math.sin(k * Math.PI)) * 0.12 : 0 });
      aim(cam, V(2.45, 1.5, -1.2), V(4.2, 1.2, -3.55), 40);
      return {};
    },
    sheriff(lt, s) {
      night(); const kick = clamp((lt - s.dur * 0.3) / 0.18), hop = lt > s.dur * 0.3 + 0.18;
      scr({ mode: "over", t: lt, score: 88700, k: 1 });
      const shake = kick > 0 && kick < 1 ? Math.sin(kick * 40) * 0.03 * (1 - kick) : hop ? Math.sin(lt * 40) * 0.01 * Math.exp(-(lt - s.dur * 0.48) * 6) : 0;
      D.cab.grp.rotation.z = shake;
      P(sheriff, { pos: V(4.35, 0, -3.1), heading: Math.PI + (hop ? Math.sin(lt * 9) * 0.6 : 0), expr: hop ? "angry" : "angry",
        legs: hop ? [[0.35, 2.0], [0, 0.1]] : kick > 0 ? [[lerp(-0.4, 1.2, kick), lerp(0.8, 0.1, kick)], [0, 0]] : undefined,
        jump: hop ? Math.abs(Math.sin(lt * 9)) * 0.16 : 0, armA: hop ? [0.4, 1, 0.3] : [0.5, 0.2, 0.8], armB: hop ? [1.5, -0.4, 0.4] : [0.5, 0.2, 0.8], headTilt: hop ? Math.sin(lt * 9) * 0.3 : 0 });
      aim(cam, V(2.3, 1.45, -1.0), V(4.2, 1.1, -3.4), 42);
      return {};
    },
    dog(lt, s) {
      night(); const over = lt > s.dur * 0.55;
      scr({ mode: over ? "over" : "game", t: lt + 80, score: over ? 40 : 30 + lt * 5, k: 1 });
      P(dog, { pos: V(4.38, 0.34, -3.3), heading: Math.PI, beg: over ? lerp(1, 0, clamp((lt - s.dur * 0.55) / 0.3)) : 1, sit: over ? 1 : 0, expr: over ? "sad" : "happy", wag: over ? 2 : 14, droop: over ? 1 : 0, wagAmt: over ? 0.3 : 1 });
      aim(cam, V(2.85, 1.25, -1.75), V(4.3, 0.95, -3.5), 40);
      return {};
    },
    // 5. Rosie moves to town (a sunny street; the moving truck)
    arrive(lt, s) {
      T.setMood("day"); T.focus(-6, 4, 20); T.lights({ all: 0.35 }); cam = T.camera; T.truck.visible = true;
      const k = clamp(lt / (s.dur * 0.72)), a = V(-12.5, 0.15, 5.0), b = V(-5.0, 0.15, 5.0);
      const r = walkTo(a, b, k); P(rosieT, { ...r, heading: k >= 1 ? lerp(Math.PI / 2, 0, sm(0, 0.4, lt - s.dur * 0.72)) : r.heading, expr: k >= 1 ? "amazed" : "happy", look: k >= 1 ? [0, 0.6] : undefined });
      const m = walkTo(V(-14.0, 0.15, 4.6), V(-7.8, 0.15, 4.6), clamp(lt / s.dur), 0.62); P(momT, { ...m, expr: "happy", armA: [1.0, 1, 1.5], armB: [1.0, 1, 1.5], props: { A: "box" } });
      const c = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-9.0, -3.4, c), 1.5, -3.4), V(lerp(-9.3, -3.7, c), lerp(1.4, 2.2, c), 5.6), 44); hand(cam, 0.02, lt);
      return { set: T };
    },
    // 6. all summer: day, night, day; the calendar, the clock, the score creeping up
    summer(lt, s) {
      const n = 6, i = Math.min(n - 1, Math.floor(lt / s.dur * n)), f = (lt / s.dur * n) % 1, day = i % 2 === 0;
      D.light({ mood: day ? "day" : "night", t: lt }); D.setCalendar(["JUNE", "JUNE", "JULY", "JULY", "AUGUST", "AUGUST"][i], [3, 22, 5, 26, 9, 30][i] + Math.floor(f * 3));
      D.setClock(day ? 14 + f * 3 : 21 + f * 2, (lt * 600) % 60);
      scr({ mode: i === 3 ? "over" : "game", t: lt * 3 + i * 20, score: [126400, 288950, 507300, 611800, 842150, 961020][i] + f * 9000, k: 1 });
      const pose = [{ ...playArms(lt) , expr: "determined" }, { armA: [2.8, 0.1, 0.2], armB: [2.8, 0.1, 0.2], expr: "cheer", jump: Math.abs(Math.sin(f * Math.PI * 2)) * 0.12 }, { ...playArms(lt), expr: "determined" },
        { armA: [0.3, 0.3, 0.2], armB: [0.3, 0.3, 0.2], expr: "sad", nod: -0.6 }, { ...playArms(lt, 1.6), expr: "angry" }, { ...playArms(lt), expr: "sleepy", nod: -0.3 }][i];
      P(rosie, { pos: CRATE, heading: Math.PI + (i === 1 ? 0.3 : 0), ...pose });
      if (i === 4 || i === 5) P(gus, { pos: GUS_BAR, heading: -0.4, look: [1, 0], expr: "neutral", props: { A: "glass", B: "rag" }, armA: [0.9, 1, 1.4 + Math.sin(lt * 6) * 0.2], armB: [0.8, 1, 1.5] });
      aim(cam, V(3.0, 1.72, 0.25), V(4.85, 1.55, -4.2), 36);
      return { fx: { flash: clamp(1 - f / 0.12) * 0.25 }, post: dof(4.2, 0.0004) };
    },
    // 7. Gus watches. Every day.
    gus(lt, s) {
      night(); scr({ mode: "game", t: lt + 200, score: 701200 + lt * 3000 });
      P(gus, { pos: GUS_BAR, heading: -0.45, expr: "neutral", look: [lt > s.dur * 0.25 ? 1 : 0.2, 0.05], headTurn: lt > s.dur * 0.25 ? 0.25 : 0, props: { A: "glass", B: "rag" }, armA: [0.9, 1, 1.5 + Math.sin(lt * 7) * 0.25], armB: [0.85, 1, 1.4 + Math.sin(lt * 7 + 2) * 0.2] });
      P(rosie, { pos: CRATE, heading: Math.PI, ...playArms(lt) });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(0.0, 0.5, k), 1.55, lerp(1.0, 0.2, k)), V(lerp(2.3, 2.5, k), 1.45, -2.9), 40);
      return { post: dofTo(GUS_BAR, 0.0005) };
    },
    // 8. the last night of summer: a storm over the diner
    storm(lt, s) {
      cam = T.camera; T.focus(-3, 4, 22);
      const f = storm(lt, [0.35, s.dur * 0.72]);
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-0.2, -1.6, k), lerp(1.3, 1.6, k), lerp(-3.4, -1.0, k)), V(-3.6, lerp(2.6, 2.2, k), 6.5), 44); hand(cam, 0.02, lt);
      return { set: T, exposure: 0.8, fx: { flash: f * 0.35, vignette: 0.55 } };
    },
    // 9. a hundred points away
    close(lt, s) {
      stormIn(lt, [s.dur * 0.8]); const k = ease(clamp(lt / s.dur));
      scr({ mode: "game", t: lt + 300, score: lerp(999620, 999890, sm(0, 0.7, lt / s.dur)) });
      aim(cam, V(4.42, lerp(1.5, 1.46, k), lerp(-2.55, -2.8, k)), SCR, 40); hand(cam, 0.003, lt);
      return { draw: tag("100 POINTS TO GO", sm(s.dur * 0.35, s.dur * 0.5, lt), 215, "#3dff7a") };
    },
    // 10. the power goes out
    outage(lt, s) {
      const tS = 0.12, f = flashAt(lt, [tS]), dead = lt > tS + 0.45;
      const power = lt < tS ? 1 : dead ? 0 : (Math.sin(lt * 70) > 0.2 ? 0.8 : 0.1);
      D.light({ mood: "storm", t: tt, rain: 1, bolt: f, power, screen: dead ? 0 : power });
      scr(lt < tS + 0.3 ? { mode: "game", t: lt + 330, score: 999890, flicker: lt > tS ? (Math.sin(lt * 90) > 0 ? 0.3 : 0) : 0 } : { mode: "collapse", k: clamp((lt - tS - 0.3) / 0.5) });
      tint = dead ? darkTint(f) : lt < tS ? 0xffffff : darkTint(f, power);
      P(rosie, { pos: CRATE, heading: Math.PI, ...(dead ? { armA: [0.7, 1, 0.5], armB: [0.7, 1, 0.5] } : playArms(lt)), expr: dead ? "shocked" : "determined" });
      aim(cam, V(2.5, 1.7, -0.7), V(4.35, 1.25, -3.75), 40); if (lt > tS && lt < tS + 0.3) cam.position.x += Math.sin(lt * 80) * 0.01;
      return { fx: { flash: f * 0.5, vignette: 0.6 } };
    },
    // 11. her best run ever, gone
    gone(lt, s) {
      const f = flashAt(lt, [s.dur * 0.6]); D.light({ mood: "dark", t: tt, rain: 1, bolt: f, screen: 0 }); scr({ mode: "off" });
      tint = darkTint(f);
      P(rosie, { pos: CRATE.clone().add(V(0, -0.34, 0.12)), heading: 0, sit: 1, seatH: 0.34, expr: "tears", nod: -0.4 - Math.sin(lt * 1.6) * 0.1, armA: [0.35, 1, 1.6], armB: [0.35, 1, 1.6], headTilt: 0.2 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(4.32, lerp(1.05, 0.98, k), lerp(-1.1, -1.5, k)), V(4.4, 0.88, -3.3), 42);
      return { fx: { flash: f * 0.3, vignette: 0.7 }, post: dofTo(CRATE, 0.0008) };
    },
    // 12. in the dark, someone sits down next to her
    sitdown(lt, s) {
      const f = flashAt(lt, []); D.light({ mood: "dark", t: tt, rain: 1, bolt: f, screen: 0 }); scr({ mode: "off" }); D.crate2.visible = true;
      const k = clamp(lt / (s.dur * 0.55)), a = V(1.9, 0, -1.4), b = CRATE2.clone().add(V(0, 0, 0.12)), seat = sm(s.dur * 0.55, s.dur * 0.75, lt);
      const w = walkTo(a, b, k, 0.7);
      // Gus's flashlight: a warm cone ahead of him, then on the floor between them
      const hp = w.pos.clone().add(V(0.2, lerp(1.0, 0.7, seat), 0.15)); D.flash.position.copy(hp); D.flash.intensity = 30; D.flash.target.position.copy(seat > 0.5 ? V(4.0, 0, -2.6) : w.pos.clone().add(V(Math.sin(w.heading) * 2, 0, Math.cos(w.heading) * 2)));
      tint = darkTint(0, 0.35); P(gus, { ...w, heading: seat > 0.5 ? -0.2 : w.heading, sit: seat, seatH: 0.34, expr: "neutral", props: { A: "flashlight" }, armA: [lerp(1.1, 0.7, seat), 1, 0.4] });
      tint = darkTint(0, 0.2); P(rosie, { pos: CRATE.clone().add(V(0, -0.34, 0.12)), heading: 0, sit: 1, seatH: 0.34, expr: lt > s.dur * 0.4 ? "worried" : "tears", look: lt > s.dur * 0.4 ? [-1, 0.2] : [0, -0.3], nod: lt > s.dur * 0.4 ? 0 : -0.4, armA: [0.35, 1, 1.6], armB: [0.35, 1, 1.6] });
      aim(cam, V(lerp(4.7, 4.3, sm(0, s.dur, lt)), 1.25, lerp(0.3, -0.5, sm(0, s.dur, lt))), V(3.75, 0.85, -2.9), 46);
      return { fx: { vignette: 0.7 }, post: dofTo(CRATE, 0.0006) };
    },
    // 13. the cable from his truck, through the rain; one coin
    truck(lt, s) {
      const tH = wordAt(s, "s12", /^handed/i, 0.62) - 0.15;
      if (lt < tH) {
        cam = T.camera; T.focus(-5, 4, 16); truck.group.visible = true; truck.hood.rotation.z = 0.9; truck.hl.emissiveIntensity = 3; tlight.intensity = 40;
        const f = storm(lt, [tH * 0.5], { near: V(-5, 0, 4) }), k = clamp(lt / tH);
        const w = walkTo(V(-6.2, 0.15, 3.4), DOOR, k * 1.05, 0.6); tint = new THREE.Color(0x8a96c0).lerp(new THREE.Color(0xffffff), f).getHex();
        P(gusR, { ...w, expr: "determined", armA: [1.2, 1, 0.6], armB: [0.4, -0.5, 0.4], props: { A: "cable" } }); outCable.set(k);
        aim(cam, V(lerp(-9.0, -6.5, k), 1.35, -0.6), V(lerp(-6.6, -4.0, k), 1.25, 4.6), 42); hand(cam, 0.02, lt);
        return { set: T, fx: { flash: f * 0.3, vignette: 0.55 } };
      }
      const l2 = lt - tH, boot = l2 > 0.55;
      D.light({ mood: "dark", t: tt, rain: 1, screen: boot ? sm(0.55, 0.9, l2) : 0 }); scr(boot ? { mode: "boot", t: l2 - 0.55 } : { mode: "off" });
      D.cable.set(1); D.crate2.visible = true;
      tint = boot ? screenTint(lt, 0.6) : darkTint(0, 0.3);
      D.flash.position.set(3.4, 1.0, -2.2); D.flash.target.position.set(4.2, 0.9, -3.4); D.flash.intensity = 20;
      const give = sm(0, 0.45, l2);
      P(gus, { pos: V(3.6, 0, -2.95), heading: headTo(V(3.6, 0, -2.95), CRATE), expr: "neutral", armB: [lerp(0.3, 1.45, give), 0.55, 0.15], armA: [0.5, 1, 0.5], props: { B: give < 0.9 ? "coin" : null, A: "flashlight" } });
      P(rosie, { pos: CRATE, heading: lerp(Math.PI, -1.13, sm(0, 0.3, l2)), expr: give > 0.9 ? "amazed" : "sad", armA: [lerp(0.3, 1.3, give), 0.6, 0.3], props: { A: give >= 0.9 ? "coin" : null }, look: [-0.6, 0.3] });
      aim(cam, V(3.45, 1.45, -0.55), V(4.05, 1.15, -3.3), 42);
      return { fx: { vignette: 0.6, flash: boot ? clamp(1 - (l2 - 0.55) / 0.15) * 0.25 : 0 } };
    },
    // 14. the whole town comes out in the storm
    crowd(lt, s) {
      const tW = wordAt(s, "s13", /^whole/i, 0.35) - 0.12;
      if (lt < tW + 0.9) {
        cam = T.camera; T.focus(-3, 4, 16); truck.group.visible = true; truck.hl.emissiveIntensity = 3; tlight.intensity = 30; outCable.set(1); truck.hood.rotation.z = 0.9;
        const f = storm(lt, [0.25]); tint = new THREE.Color(0x8a96c0).lerp(new THREE.Color(0xffffff), f).getHex();
        walkers.forEach((c, i) => { const from = i % 2 ? V(-12 - i * 0.8, 0.15, 4.6 + (i % 3) * 0.4) : V(5 + i * 0.8, 0.15, 4.4 + (i % 3) * 0.5), k = clamp((lt + 0.8 + i * 0.25) / (tW + 2.4));
          P(c, { ...walkTo(from, DOOR.clone().add(V((i % 3 - 1) * 0.5, 0.15, -0.6)), k, 0.6), t: lt + i, expr: ["determined", "happy", "amazed"][i % 3], props: { A: "umbrella" }, armA: [1.3, 0.3, 1.5] }); });
        const k = ease(clamp(lt / (tW + 0.9)));
        aim(cam, V(lerp(-1.8, -2.6, k), 1.2, lerp(-1.6, 0.4, k)), V(-3.5, 1.7, 6.4), 46); hand(cam, 0.02, lt);
        return { set: T, fx: { flash: f * 0.3, vignette: 0.5 } };
      }
      D.light({ mood: "dark", t: tt, rain: 1, screen: 1 }); scr({ mode: "game", t: lt + 400, score: 3200 + (lt - tW) * 30000 }); D.cable.set(1);
      D.flash.position.set(3.3, 1.6, -1.0); D.flash.target.position.set(4.4, 1.2, -3.5); D.flash.intensity = 18; D.flash2.position.set(5.2, 1.6, -1.2); D.flash2.target.position.set(4.3, 0.8, -3.6); D.flash2.intensity = 14;
      tint = screenTint(lt, 0.5); crowdPose(lt, "watch"); P(gus, { pos: GUS_CROWD, heading: headTo(GUS_CROWD, SCR), expr: "neutral", props: { A: "flashlight" }, armA: [1.0, 1, 0.4] });
      P(mayor, { pos: V(5.45, 0, -3.15), heading: headTo(V(5.45, 0, -3.15), SCR), expr: "amazed" }); P(sheriff, { pos: V(3.6, 0, -2.0), heading: headTo(V(3.6, 0, -2.0), SCR), expr: "neutral" });
      P(rosie, { pos: CRATE, heading: Math.PI, ...playArms(lt), expr: "determined" });
      const k = ease(clamp((lt - tW - 0.9) / (s.dur - tW - 0.9)));
      aim(cam, V(lerp(5.7, 5.55, k), lerp(1.7, 1.85, k), -4.15), V(3.4, 1.15, lerp(-1.6, -1.2, k)), 46);
      return { fx: { vignette: 0.55 }, post: dof(2.4, 0.0005) };
    },
    // 15. one last run, no mistakes
    run(lt, s) {
      D.light({ mood: "dark", t: tt, rain: 1, screen: 1 }); scr({ mode: "game", t: lt + 500, score: 720000 + lt * 40000 }); D.cable.set(1);
      tint = screenTint(lt * 1.5);
      P(rosie, { pos: CRATE, heading: Math.PI, ...playArms(lt * 1.4, 1.4), expr: "determined", look: [0.6, 0.1] });
      tint = screenTint(lt, 0.4); crowdPose(lt, "watch");
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(3.2, 3.4, k), 1.55, lerp(-4.15, -4.05, k)), V(4.4, 1.42, -3.3), lerp(40, 34, k)); hand(cam, 0.004, lt);
      return { fx: { vignette: 0.6 }, post: dof(lerp(1.45, 1.2, k), 0.0008) };
    },
    // 16. closer... closer...
    closer(lt, s) {
      D.light({ mood: "dark", t: tt, rain: 1, screen: 1 }); D.cable.set(1);
      const part = lt < s.dur * 0.36 ? 0 : lt < s.dur * 0.7 ? 1 : 2;
      scr({ mode: "game", t: lt + 600, score: lerp(999905, 999985, clamp(lt / s.dur)) });
      if (part === 0) { aim(cam, V(4.42, 1.47, -2.78), SCR, 40); hand(cam, 0.003, lt); return { fx: { vignette: 0.6 } }; }
      tint = screenTint(lt, 0.5);
      if (part === 1) { crowdPose(lt, "tense"); P(gus, { pos: GUS_CROWD, heading: headTo(GUS_CROWD, SCR), expr: "worried", armA: [1.5, 1, 2.3], armB: [1.4, 1, 2.4], props: {} });
        aim(cam, V(3.8, 1.6, -1.15), V(2.95, 1.55, -2.95), 38); return { fx: { vignette: 0.6 }, post: dofTo(GUS_CROWD, 0.0008) }; }
      P(dog, { pos: V(3.9, 0, -2.6), heading: headTo(V(3.9, 0, -2.6), V(2.85, 0, -4.25)) - 1.0, sit: 1, coverEyes: sm(s.dur * 0.7, s.dur * 0.8, lt), expr: "worried", wagAmt: 0.1 });
      crowdPose(lt, "tense");
      aim(cam, V(2.85, 0.85, -4.25), V(4.2, 0.6, -2.8), 50);
      return { fx: { vignette: 0.6 }, post: dofTo(V(3.9, 0, -2.6), 0.0009) };
    },
    // 17. ONE MILLION: the lights come back on and the diner explodes
    million(lt, s) {
      const on = sm(0.05, 0.2, lt);
      D.light({ mood: "storm", t: tt, rain: 1, power: on, screen: 1 }); scr({ mode: "newhigh", t: lt, score: 1000000 }); D.cable.set(1);
      tint = new THREE.Color(screenTint(lt, 0.5)).lerp(new THREE.Color(0xffffff), on).getHex();
      crowdPose(lt, "cheer", { cheerK: lt });
      P(gus, { pos: GUS_CROWD, heading: headTo(GUS_CROWD, CRATE), expr: "amazed", armA: [1.6, 1, 2.0], armB: [1.6, 1, 2.0] });
      P(mayor, { pos: V(5.45, 0, -3.15), heading: headTo(V(5.45, 0, -3.15), CRATE), expr: "cheer", hatOff: sm(0.1, 0.6, lt), jump: Math.abs(Math.sin(lt * 8)) * 0.18, armA: [2.8, 0.1, 0.2], armB: [2.7, 0.1, 0.3] });
      P(sheriff, { pos: V(3.6, 0, -2.0), heading: headTo(V(3.6, 0, -2.0), CRATE), expr: "laugh", hatOff: sm(0.2, 0.7, lt), armA: [2.9, 0.1, 0.2], armB: [0.6, 1, 1.0] });
      P(dog, { pos: V(3.9, 0, -2.6), heading: -2.6, beg: 1, jump: Math.abs(Math.sin(lt * 10)) * 0.12, expr: "happy", wag: 22 });
      P(rosie, { pos: CRATE, heading: lerp(Math.PI, 0.3, sm(0.1, 0.4, lt)), expr: "cheer", armA: [2.9, 0.1, 0.15], armB: [2.9, 0.1, 0.15], jump: Math.abs(Math.sin(lt * 8)) * 0.2 });
      aim(cam, V(5.6, 1.8, -4.15), V(3.5, 1.2, -1.6), 48); cam.position.y += Math.sin(lt * 37) * 0.012 * clamp(1 - lt / 1.2);
      return { fx: { flash: clamp(1 - lt / 0.25) * 0.6, vignette: 0.35 }, draw: confetti(lt) };
    },
    // 18. whose record was it?
    table(lt, s) {
      D.light({ mood: "storm", t: tt, rain: 1, screen: 1 }); D.cable.set(1);
      const kR = sm(s.dur * 0.55, s.dur * 0.85, lt); scr({ mode: "champ", t: lt, k: kR });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(4.42, lerp(1.52, 1.47, k), lerp(-2.5, -2.8, k)), SCR, 40);
      return { fx: { vignette: 0.45 } };
    },
    // 19. it was Gus. forty years waiting.
    gusrec(lt, s) {
      D.light({ mood: "storm", t: tt, rain: 1, screen: 1 }); scr({ mode: "champ", t: lt + 9, k: 1 }); D.cable.set(1);
      crowdPose(lt, "turn"); P(rosie, { pos: CRATE, heading: headTo(CRATE, GUS_CROWD), expr: "amazed", look: [-1, 0] });
      const off = sm(s.dur * 0.45, s.dur * 0.75, lt);
      P(gus, { pos: GUS_CROWD, heading: headTo(GUS_CROWD, V(3.3, 0, -1.0)), expr: lt > s.dur * 0.35 ? "happy" : "neutral", hatOff: off, tear: lt > s.dur * 0.6, armA: [lerp(0.4, 2.6, off), 0.4, lerp(0.4, 1.6, off)], props: {} });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(3.7, 3.5, k), 1.6, lerp(-0.6, -1.1, k)), V(2.95, lerp(1.45, 1.55, k), -2.95), 38);
      return { post: dof(lerp(2.5, 2.0, k), 0.0007) };
    },
    // 20. for the first time anyone could remember, Gus spoke
    word(lt, s) {
      D.light({ mood: "storm", t: tt, rain: 1, screen: 1 }); D.cable.set(1);
      crowdPose(lt, "turn"); const tB = s.E("s19") - 0.15, b = sm(tB, tB + 0.18, lt);
      P(gus, { pos: GUS_CROWD, heading: headTo(GUS_CROWD, CRATE), expr: lt > tB ? "happy" : "neutral", hatOff: 1, talk: lt > tB && lt < tB + 0.5 ? (Math.sin((lt - tB) * 22) + 1) / 2 : 0, look: [0.6, 0], armA: [1.2, 0.5, 1.6], props: {} });
      aim(cam, V(3.7, 1.6, -0.55), V(2.95, 1.5, -2.95), 36);
      return { post: dofTo(GUS_CROWD, 0.0008), draw: say(gus, "Finally.", b, { dx: 40 }) };
    },
    // 21. the next morning: a brand new top score
    morning(lt, s) {
      D.light({ mood: "day", t: tt }); D.setClock(8, 5); D.setCalendar("SEPTEMBER", 1);
      const rows = [["???", 1000010], ["ROSIE", 1000000], ["GUS", 999990], ["AAA", 412300], ["JOE", 380150]];
      scr({ mode: "table", t: lt, rows, hot: 0 });
      if (lt < s.dur * 0.3) { P(rosie, { ...walkTo(V(1.6, 0, 0.8), CRATE.clone().setY(0).add(V(-0.5, 0, 0.9)), lt / (s.dur * 0.3), 0.5), expr: "happy" }); P(gus, { pos: GUS_BAR, heading: -0.3, expr: "neutral", props: { A: "glass", B: "rag" }, armA: [0.9, 1, 1.5 + Math.sin(lt * 7) * 0.25], armB: [0.85, 1, 1.4] });
        aim(cam, V(-0.4, 1.6, 2.6), V(2.6, 1.0, -1.6), 44); return { post: dof(4.0, 0.0004) }; }
      if (lt < s.dur * 0.62) { const k = ease(clamp((lt - s.dur * 0.3) / (s.dur * 0.32)));
        aim(cam, V(4.42, lerp(1.52, 1.47, k), lerp(-2.45, -2.8, k)), SCR, 40); return {}; }
      P(rosie, { pos: CRATE, heading: Math.PI, expr: "shocked", jump: sm(s.dur * 0.62, s.dur * 0.7, lt) * 0.1 * (1 - sm(s.dur * 0.7, s.dur * 0.8, lt)), armA: [1.6, 0.4, 0.6], armB: [1.7, 0.4, 0.5] });
      aim(cam, V(3.15, 1.5, -4.3), V(4.4, 1.38, -3.3), 42);
      return { post: dofTo(CRATE, 0.0008) };
    },
    // 22. one million and ten. and Gus swears it wasn't him.
    denial(lt, s) {
      D.light({ mood: "day", t: tt }); D.setClock(8, 6); D.setCalendar("SEPTEMBER", 1);
      const tG = wordAt(s, "s21", /^and$/i, 0.4) - 0.1, tE = s.E("s21");
      scr({ mode: "table", t: lt, rows: [["???", 1000010], ["ROSIE", 1000000], ["GUS", 999990], ["AAA", 412300], ["JOE", 380150]], hot: 0 });
      if (lt < tG) { aim(cam, V(4.42, 1.47, -2.78), SCR, 40); return {}; }
      if (lt < tE + 0.35) {
        P(gus, { pos: GUS_BAR, heading: -0.5, expr: "whistle", look: [-0.5, 0.8], headTilt: Math.sin(lt * 2) * 0.15, props: { A: "glass", B: "rag" }, armA: [0.9, 1, 1.5 + Math.sin(lt * 7) * 0.25], armB: [0.85, 1, 1.4] });
        aim(cam, V(0.85, 1.6, -0.4), V(1.95, 1.5, -2.9), 36);
        return { exposure: 0.85, post: dofTo(GUS_BAR, 0.0007), draw: say(gus, "Wasn't me.", sm(tG + 0.5, tG + 0.7, lt), { dx: -60, tail: -1 }) };
      }
      // ...and the dog, sitting by the machine, licking its lips
      P(dog, { pos: V(4.95, 0, -3.25), heading: -1.4, sit: 1, expr: "suspicious", wag: 4, wagAmt: 0.6, look: [1, 0] });
      aim(cam, V(4.25, 0.75, -2.3), V(4.75, 0.6, -3.4), 40);
      return { post: dof(1.25, 0.0008) };
    },
    // 23. so who beat Rosie?
    lineup(lt, s) {
      D.light({ mood: "day", t: tt }); scr({ mode: "table", t: lt, rows: [["???", 1000010], ["ROSIE", 1000000], ["GUS", 999990], ["AAA", 412300], ["JOE", 380150]], hot: 0 });
      const row = [[gus, 0.2, { expr: "whistle", look: [-0.6, 0.8] }], [mayor, 1.2, { expr: "shy", look: [0.8, 0.3] }], [sheriff, 2.25, { expr: "suspicious", look: [-1, 0] }]];
      row.forEach(([c, x, o], i) => P(c, { pos: V(x, 0, -1.1), heading: 0.15 * (i - 1), t: lt + i, armA: [0.3, -1, 0.6], armB: [0.3, -1, 0.6], ...o }));
      P(dog, { pos: V(3.1, 0, -1.0), heading: -1.4, sit: 1, expr: "happy", wag: 10 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(0.2, 2.5, k), 1.35, 2.6), V(lerp(0.3, 2.3, k), 1.05, -1.1), 42);
      return { post: dof(3.5, 0.0004) };
    },
  };

  // ------------------------------------------------------------------ the ending
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    const g = wt(a, /^free/i);
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["ARCADE", "#3dff7a"], ["PUZZLES", "#4fa8ff"], ["RACING", "#ff3df0"], ["HORROR", "#ff4a4a"]], t17: a.t, tFree: g, genres: [0, 1, 2, 3].map((i) => g + 0.25 + i * 0.22), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }

  const route = (sh, lt, t) => {
    if (sh.id === "cta") {
      const L = sh.L("n91"), popK = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
      const k = ease(clamp(lt / sh.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    }
    reset(); cam = D.camera; tt = t;
    queue = []; dropBlockers = sh.id === "gusrec" || sh.id === "word" || sh.id === "closer";
    const o = (SH[sh.id] || SH.hook)(lt, sh, t) || {};
    const camF = (o.set || D).camera, cp = camF.position;
    const fwd = camF.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
    queue.forEach(([c, a]) => { c.pose(camF, a); const p = c.root.position, dx = p.x - cp.x, dz = p.z - cp.z, d = dx * fwd.x + dz * fwd.z, side = Math.abs(dx * fwd.z - dz * fwd.x);
      if (Math.hypot(dx, dz) < 0.75 || (dropBlockers && a.drop && d > 0 && d < 2.2 && side < 0.45)) c.root.visible = false; });
    const cut = clamp(1 - lt / 0.1);
    const dayIn = (o.set || D) === D && D.mood === "day";
    return { set: o.set || D, exposure: o.exposure ?? (dayIn ? 0.9 : undefined), bloom: o.bloom || (dayIn ? { strength: 0.3 } : undefined), post: o.post || {}, fx: { grain: 0, vignette: 0.32, black: cut * 0.3, ...(o.fx || {}) }, state: { capStyle: "story", capY: o.capY, draw: o.draw } };
  };
  route.sets = { D, T, cta, rosie, gus, dog };
  return route;
}
