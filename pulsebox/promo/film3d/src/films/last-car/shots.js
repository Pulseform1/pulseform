// LAST CAR STANDING. Mo versus his big brother Dev in Bumper Brawl on Pulsebox, match point, two online players (Bea
// and Kai) in the room with them. From the two screens we dive into the game: a round neon arena floating in space.
// Three, two, one, BRAWL: four bumper cars slam together in the middle. Bea grabs SHOCK and blasts everyone outward;
// Kai sails off the edge into the stars. Dev grabs MEGA and becomes a monster; Bea gets rammed off. The arena shrinks
// again: just little Mo and a giant red car. Dev lines up the dash, Mo is backed up to the edge... a ZOOM spawns right
// beside him. He grabs it and shoots sideways in slow motion; Dev's giant car misses by an inch, keeps going, and goes
// right off the edge. MO WINS THE MATCH! Back in the room, Dev stares at his screen and says one word: "Rematch."
import * as THREE from "three";
import { createKidRoom } from "../../sets/kidroom.js";
import { createBrawlWorld, RINGS, PU } from "../../sets/brawl.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { V, clamp, lerp, ease, aim, canvas, ctex, hand, shake } from "../../sets/kit.js";

const CAST = {
  mo: { h: 1.36, headR: 0.2, bw: 0.29, bh: 0.47, top: "#2f8ae0", bottom: "#2a3040", split: 0.3, pattern: "tee", patC: "#ffffff", hat: "none", hair: "spiky", hairC: "#2a1a10" },
  dev: { h: 1.78, headR: 0.215, bw: 0.34, bh: 0.6, top: "#d83a4a", bottom: "#24242c", split: 0.36, pattern: "hoodie", patC: "#ffffff", hat: "none", hair: "bangs", hairC: "#1a120c" },
  bea: { h: 1.45, headR: 0.2, bw: 0.29, bh: 0.48, top: "#f2b83a", bottom: "#3a3050", split: 0.3, pattern: "dots", patC: "#ffffff", hat: "none", hair: "pigtails", hairC: "#6a3a1a" },
  kai: { h: 1.5, headR: 0.2, bw: 0.3, bh: 0.5, top: "#3aba5a", bottom: "#2a2a34", split: 0.32, pattern: "stripes", patC: "#e8ffe8", hat: "none", hair: "curly", hairC: "#1a1410" },
};
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const NAMES = [["mo", "MO", "#3ec5ff"], ["dev", "DEV", "#ff4d6d"], ["bea", "BEA", "#ffc83a"], ["kai", "KAI", "#4ade6a"]];

export async function makeShots(renderer, tl) {
  const R = await createKidRoom(renderer, { wall: 0x4a3a7a, accent: 0x2a2050, duvet: 0x3a6ad0, rug: 0x5a3a8a, curtain: 0xd8d0e8, rgb: 0xff3df0, rgb2: 0x3de0ff, chairC: 0x2f8ae0, chairC2: 0xd83a4a,
    desks: [-0.78, 0.78], deskW: 1.3, door: true, hall: false, window: { outside: "street" }, clock: "7:42",
    posters: ["space", { kind: "game", title: "BUMPER BRAWL", c1: "#ff4d6d", c2: "#3a0a4a", glow: "#ffb0c8", tc: "#ffffff" }, "racer", "hoops"],
    hdri: "qwantani_late_afternoon_puresky_2k.hdr", env: 0.4, sunI: 1.4, sunC: 0xffb890, hemiI: 0.35, hemiSky: 0xb8a8ff, hemiGround: 0x6a4a5a });
  const B = createBrawlWorld();
  const K = makeKit(tl, { B, R });
  const { P, use, wordAt, dofTo, draw } = K;
  const F = { mo: K.mk(CAST.mo, { res: 1.8 }), dev: K.mk(CAST.dev, { res: 1.8 }), bea: K.mk(CAST.bea, { res: 1.6 }), kai: K.mk(CAST.kai, { res: 1.6 }) };
  const C = B.cars, O = B.orbs;
  const [DM, DD] = R.desks, [CM, CD] = R.chairs;
  const dusk = () => R.setMood({ ceil: 1.4, sun: 1.4, hemi: 0.35, lamp: 2.2, led: 1.2, glow: [2.0, 2.0], env: 0.4, houseWin: 0.6 });

  // the two monitors show the game live, from above (the game's own top-down view), or the result card
  const mkScreen = (D, w, h) => { const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: true, type: THREE.HalfFloatType }); D.userData.scr.material = new THREE.MeshBasicMaterial({ map: rt.texture, color: 0xffffff }); return rt; };
  const rtM = mkScreen(DM, 1280, 720), rtD = mkScreen(DD, 640, 360), gcam = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 1500);
  let screens = false;
  const resultCard = (win) => { const c = canvas(1280, 720), g = c.getContext("2d"); const gr = g.createRadialGradient(640, 360, 60, 640, 360, 760); gr.addColorStop(0, "#3a1466"); gr.addColorStop(1, "#090616"); g.fillStyle = gr; g.fillRect(0, 0, 1280, 720);
    g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "#ff4d6d"; g.shadowBlur = 40; g.fillStyle = win ? "#3ec5ff" : "#ff4d6d"; g.font = "400 120px Bungee"; g.fillText("MO", 640, 250);
    g.fillStyle = "#ffffff"; g.font = "400 76px Bungee"; g.fillText("WINS THE MATCH!", 640, 380); g.shadowBlur = 0;
    for (let i = 0; i < 3; i++) { g.fillStyle = "#ffc83a"; g.beginPath(); g.arc(560 + i * 80, 500, 22, 0, TAU); g.fill(); }
    g.fillStyle = "rgba(255,255,255,0.75)"; g.font = "800 36px Nunito"; g.fillText(win ? "3 rounds to 2" : "Dev: 2 rounds", 640, 600); return ctex(c); };
  const cardWin = resultCard(true), cardLose = resultCard(false);

  // per-frame reset
  K.onReset(() => { screens = false; B.reset(); Object.values(F).forEach((f) => f.group.scale.setScalar(1)); DM.userData.scr.material.map = rtM.texture; DD.userData.scr.material.map = rtD.texture; dusk(); });

  // ------------------------------------------------------------------ helpers
  const camB = (p, t, fov = 50) => { const c = use(B); aim(c, p, t, fov); return c; };
  const camR = (p, t, fov = 40) => { const c = use(R); aim(c, p, t, fov); return c; };
  const SIT = 0.47, sHead = (c, pos, sit = SIT) => pos.clone().add(V(0, sit + c.spec.bh + c.spec.headR * 0.62, 0));
  const TYPE = (lt, k = 1) => ({ armA: [1.0 + Math.sin(lt * 15) * 0.07 * k, 1.45], armB: [1.0 + Math.cos(lt * 13) * 0.07 * k, 1.45] });
  const seatOf = (C0) => C0.position.clone().add(V(0, 0, 0.02));
  // a car (x, z, heading) and its driver in it; o: folk pose options
  const car = (who, x, z, a = 0, o = {}, { y = 0, tx = 0, tz = 0, s = 1 } = {}) => { const c = C[who]; c.visible = true; B.placeCar(c, x, y, z, a, tx, tz, s);
    F[who].group.scale.setScalar(s); P(F[who], { pos: B.seatPos(c), sit: 0.42, armA: [1.0, 1.4], armB: [1.0, 1.4], expr: "determined", tint: "#d6cdee", ...o }); return c; };
  const head = (who) => { const c = C[who], s = c.scale.x; return B.seatPos(c).add(V(0, (0.42 + F[who].spec.bh + F[who].spec.headR * 0.6) * s, 0)); };
  const fwd = (who) => V(1, 0, 0).applyQuaternion(C[who].quaternion);
  const off = (who) => { C[who].visible = false; };
  const steer = (lt, k = 1) => ({ armA: [1.0 + Math.sin(lt * 9) * 0.12 * k, 1.4], armB: [1.0 + Math.cos(lt * 8) * 0.12 * k, 1.4] });
  const UP = { armA: [2.8, 0.5], armB: [2.7, 0.5] };

  // ------------------------------------------------------------------ the HUD (the game's look: dark cards, colour bars, round pips, Bungee)
  const hud = (o = {}) => draw((g) => {
    const won = o.won ?? { mo: 2, dev: 2, bea: 0, kai: 0 }, out = o.out ?? {};
    NAMES.forEach(([id, name, col], i) => { const x = 30 + (i % 2) * 525, y = 56 + Math.floor(i / 2) * 84; g.save(); g.globalAlpha = out[id] ? 0.45 : 0.95;
      g.fillStyle = "rgba(16,10,34,0.86)"; g.beginPath(); g.roundRect(x, y, 495, 70, 18); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(x + 16, y + 16, 12, 38, 4); g.fill();
      g.fillStyle = "#ffffff"; g.font = "400 34px Bungee"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText(name, x + 46, y + 37);
      if (out[id]) { g.fillStyle = "#ff4d6d"; g.font = "400 26px Bungee"; g.fillText("OUT", x + 170, y + 38); }
      for (let p = 0; p < 3; p++) { g.fillStyle = p < (won[id] ?? 0) ? "#ffc83a" : "rgba(255,255,255,0.14)"; g.beginPath(); g.arc(x + 390 + p * 36, y + 35, 13, 0, TAU); g.fill(); }
      g.restore(); });
    if (o.round !== false) { g.save(); g.fillStyle = "rgba(16,10,34,0.8)"; g.beginPath(); g.roundRect(W / 2 - 170, 236, 340, 54, 27); g.fill(); g.fillStyle = "#ff4d6d"; g.font = "400 30px Bungee"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("MATCH POINT", W / 2, 264); g.restore(); }
  });
  // big words that slam in (the game's BRAWL! style)
  const big = (txt, k, col = "#ff4d6d", yy = 0.42, px = 300) => draw((g) => { if (k <= 0 || k >= 1) return; const s = k < 0.15 ? lerp(2.4, 1, easeOut(k / 0.15)) : 1 + (k - 0.15) * 0.2, a = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
    g.save(); g.globalAlpha = a; g.translate(W / 2, H * yy); g.scale(s, s); g.rotate(-0.05); g.font = `400 ${px}px Bungee`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.lineWidth = px * 0.12; g.strokeStyle = "#16081f"; g.strokeText(txt, 0, 0); g.shadowColor = col; g.shadowBlur = 50; g.fillStyle = col; g.fillText(txt, 0, 0); g.shadowBlur = 0; g.fillStyle = "rgba(255,255,255,0.25)"; g.fillText(txt, 0, -px * 0.04); g.restore(); });
  // a power-up callout over a car
  const callout = (txt, p3, k, col) => draw((g) => { if (k <= 0 || k >= 1) return; const [x, y] = K.toScreen(p3); const s = k < 0.2 ? easeOut(k / 0.2) : 1, a = k < 0.8 ? 1 : 1 - (k - 0.8) / 0.2;
    g.save(); g.globalAlpha = a; g.translate(clamp(x, 260, W - 260), clamp(y - 60 - k * 60, 340, H - 600)); g.scale(s, s); g.font = "400 110px Bungee"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.lineWidth = 16; g.strokeStyle = "#16081f"; g.strokeText(txt, 0, 0); g.shadowColor = col; g.shadowBlur = 40; g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); });
  const speedLines = (lt, k = 1, col = "#ffffff") => draw((g) => { if (k <= 0) return; g.save(); g.globalAlpha = 0.5 * k; g.strokeStyle = col; g.lineCap = "round";
    for (let i = 0; i < 46; i++) { const a = i * 2.399 + Math.floor(lt * 14 + i) * 0.7, r0 = 560 + ((i * 97 + Math.floor(lt * 30) * 31) % 300), len = 160 + (i % 5) * 60; g.lineWidth = 3 + (i % 3) * 3;
      g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0 * 1.5); g.lineTo(W / 2 + Math.cos(a) * (r0 + len), H / 2 + Math.sin(a) * (r0 + len) * 1.5); g.stroke(); } g.restore(); });
  const winBanner = (k) => draw((g) => { if (k <= 0) return; const s = k < 0.18 ? easeOut(k / 0.18) * 1.06 : 1.06 - Math.min(0.06, (k - 0.18) * 0.3); g.save(); g.fillStyle = `rgba(9,6,22,${0.4 * clamp(k * 4)})`; g.fillRect(0, 0, W, H);
    g.translate(W / 2, H * 0.4); g.scale(s, s); g.rotate(-0.04); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.font = "400 230px Bungee"; g.lineWidth = 28; g.strokeStyle = "#16081f"; g.strokeText("MO", 0, -120); g.shadowColor = "#3ec5ff"; g.shadowBlur = 60; g.fillStyle = "#3ec5ff"; g.fillText("MO", 0, -120);
    g.font = "400 96px Bungee"; g.shadowBlur = 0; g.lineWidth = 16; g.strokeText("WINS THE", 0, 50); g.strokeText("MATCH!", 0, 160); g.shadowColor = "#ff4d6d"; g.shadowBlur = 40; g.fillStyle = "#ffffff"; g.fillText("WINS THE", 0, 50); g.fillStyle = "#ff4d6d"; g.fillText("MATCH!", 0, 160); g.restore(); });

  // ------------------------------------------------------------------ spawn layout: Mo west, Dev east, Bea south (+z), Kai north
  const SP = { mo: [-8.6, 0, 0], dev: [8.6, 0, Math.PI], bea: [0, 8.6, -Math.PI / 2], kai: [0, -8.6, Math.PI / 2] };
  const atSpawn = (who, lt, o = {}) => { const [x, z, a] = SP[who]; return car(who, x, z, a, { expr: "determined", ...steer(lt, 0.5), ...o }); };

  // ------------------------------------------------------------------ the shots
  const SH = {
    hook(lt, s) {   // (a flash-forward) Bea's car sails off the edge right past the lens in slow motion; the whole arena in space; then the outer ring falls away
      const one = wordAt(s, "h1", /^one/i, 0.25), shr = wordAt(s, "h1", /^shrink/i, 0.72) - 0.35;
      if (lt < one) {   // from just below the lip: the yellow car sails out over the void, slow motion, tumbling
        const k = lt / one, u = 0.15 + k * 0.75; B.setArena(lt, { gone: 1 });
        const p = V(-8.4 - u * 6.5, 0.5 + u * 1.8 - u * u * 3.2, 0.6 + u * 0.8);
        car("bea", p.x, p.z, Math.PI + u * 1.2, { expr: "shock", look: [0.3, 0.4], ...UP }, { y: p.y, tx: u * 0.9, tz: -u * 1.3 });
        car("dev", -4.2, -1.0, Math.PI, { expr: "laugh", look: [-0.5, 0] }, { s: 2.3 }); C.dev.userData.glow(1); car("mo", 1.5, 3.5, Math.PI * 0.8, { expr: "shock", look: [-0.6, 0.2] });
        off("kai"); B.setFocus(V(-6, 0, 0));
        camB(V(lerp(-14.8, -15.8, k), lerp(-1.6, -2.0, k), lerp(8.4, 8.8, k)), p.clone().lerp(V(-9.2, 0.6, 0), 0.4), lerp(42, 40, k)); hand(K.cur.camera, 0.03, lt);
        hud({ out: { kai: true } }); return { post: dofTo(p, 0.0004, 0.006), capY: H * 0.74, fx: { chroma: 0.25 } };
      }
      if (lt < shr) {   // the arena alone in space, the cars on it
        const k = ease(clamp((lt - one) / (shr - one))); B.setArena(lt, { gone: 0 });
        ["mo", "dev", "bea", "kai"].forEach((w, i) => { const a = lt * 0.7 + i * TAU / 4; car(w, Math.cos(a) * 5.5, Math.sin(a) * 5.5, -a - Math.PI / 2, { expr: "determined", ...steer(lt + i) }); });
        const a = lerp(-0.9, -0.35, k), r = lerp(46, 34, k); camB(V(Math.cos(a) * r, lerp(14, 9, k), Math.sin(a) * r), V(0, lerp(-6, -2, k), 0), 46); B.setFocus(V(0, 0, 0));
        hud(); return { post: { dof: null }, capY: H * 0.74 };
      }
      // the outer ring blinks... and drops, tiles tumbling past a low lens at the edge
      const ft = lt - shr; B.setArena(lt, { gone: 0, falling: 3, ft: Math.max(0, ft - 0.35), warn: ft < 0.35 ? 1 : 0 });
      ["mo", "dev", "bea", "kai"].forEach((w, i) => { const a = lt * 0.7 + i * TAU / 4; car(w, Math.cos(a) * 5.2, Math.sin(a) * 5.2, -a - Math.PI / 2, { expr: ft > 0.4 ? "shock" : "determined", look: [0.3, -0.3], ...steer(lt + i) }); });
      const kk = ease(clamp(ft / (s.dur - shr))); camB(V(lerp(16.5, 17.5, kk), lerp(5.0, 3.6, kk), lerp(7.0, 6.2, kk)), V(lerp(7.5, 6.5, kk), lerp(-1.5, -3.5, kk), 0.5), lerp(50, 54, kk));
      if (ft > 0.35 && ft < 0.7) shake(K.cur.camera, 0.06, lt); B.setFocus(V(8, 0, 0));
      hud(); return { post: { dof: null }, capY: H * 0.74, fx: { chroma: ft > 0.35 ? 0.2 : 0 } };
    },
    setup(lt, s) {   // the room: two brothers, two desks. Mo, then Dev; push into Mo's screen... and through it
      dusk(); const mo = wordAt(s, "s1", /^mo$/i, 0.3), dev = wordAt(s, "s1", /^dev/i, 0.55), mp = wordAt(s, "s1", /^match/i, 0.78), dive = s.dur - 0.45;
      const pM = seatOf(CM), pD = seatOf(CD);
      screens = true; B.setArena(lt, { gone: 0 });
      if (lt < dive) ["mo", "dev", "bea", "kai"].forEach((w) => { const [x, z, a] = SP[w]; B.placeCar(C[w], x, 0, z, a); }); else ["mo", "dev", "bea", "kai"].forEach((w) => atSpawn(w, lt));
      if (lt < dive) {
        P(F.mo, { pos: pM, sit: SIT, expr: "determined", look: [0.3, 0.25], ...TYPE(lt) }); P(F.dev, { pos: pD, sit: SIT, expr: lt > dev ? "smile" : "determined", look: [-0.3, 0.25], ...TYPE(lt + 1) });
        F.mo.group.scale.setScalar(1); F.dev.group.scale.setScalar(1);
        if (lt < mo) { const k = ease(clamp(lt / mo)); camR(V(lerp(2.2, 2.1, k), lerp(1.75, 1.7, k), lerp(-1.25, -1.3, k)), V(-0.2, 0.95, -1.15), lerp(50, 47, k)); return { post: dofTo(sHead(F.mo, pM), 0.0006, 0.008), capY: H * 0.74 }; }
        if (lt < dev) { const k = ease(clamp((lt - mo) / (dev - mo))), h = sHead(F.mo, pM); camR(h.clone().add(V(lerp(0.72, 0.66, k), 0.04, -lerp(0.8, 0.7, k))), h.clone().add(V(0, -0.06, 0)), lerp(58, 52, k));
          P(F.mo, { pos: pM, sit: SIT, expr: "determined", look: [0.5, 0.1], ...TYPE(lt) }); return { post: dofTo(h, 0.0012, 0.011), capY: H * 0.74 }; }
        if (lt < mp) { const k = ease(clamp((lt - dev) / (mp - dev))), h = sHead(F.dev, pD); camR(h.clone().add(V(-lerp(0.72, 0.66, k), 0.04, -lerp(0.8, 0.7, k))), h.clone().add(V(0, -0.06, 0)), lerp(58, 52, k));
          P(F.dev, { pos: pD, sit: SIT, expr: "smile", look: [-0.55, 0.1], ...TYPE(lt + 1) }); return { post: dofTo(h, 0.0012, 0.011), capY: H * 0.74 }; }
        const k = ease(clamp((lt - mp) / (dive - mp))), sp = DM.userData.screenPos(); camR(sp.clone().add(V(lerp(-0.35, 0.0, k), lerp(0.28, 0.01, k), lerp(1.2, 0.32, k))), sp, lerp(44, 30, k));
        P(F.mo, { pos: pM, sit: SIT, back: true, expr: "determined", ...TYPE(lt) }); return { post: dofTo(sp, 0.0008, 0.008), capY: H * 0.74 };
      }
      // through the screen: the same top-down view, opening up into the arena
      const k = ease(clamp((lt - dive) / (s.dur - dive))); camB(V(lerp(0, -3, k), lerp(44, 30, k), lerp(0.01, 12, k)), V(0, 0, 0), lerp(40, 48, k)); B.setFocus(V(0, 0, 0));
      hud(); return { post: { dof: null }, capY: H * 0.74, fx: { flash: clamp(1 - (lt - dive) / 0.25) * 0.8 } };
    },
    brawl(lt, s) {   // THREE (behind Mo, Dev far across) TWO (Dev) ONE (Mo) BRAWL! all four launch and slam together in the middle
      B.setArena(lt, { gone: 0 }); const t3 = wordAt(s, "s2", /^three/i, 0.05), t2 = wordAt(s, "s2", /^two/i, 0.25), t1 = wordAt(s, "s2", /^one/i, 0.45), go = wordAt(s, "s2", /^brawl/i, 0.65);
      const nb = (txt, a, b2) => big(txt, (lt - a + 0.05) / Math.max(0.3, Math.min(0.9, b2 - a)), "#ffffff", 0.25, 260); nb("3", t3, t2); nb("2", t2, t1); nb("1", t1, go); big("BRAWL!", (lt - go + 0.05) / 1.4, "#ff4d6d", 0.36, 190);
      if (lt < go) {
        ["mo", "dev", "bea", "kai"].forEach((w) => atSpawn(w, lt, { expr: w === "dev" ? "smile" : "determined" })); ["mo", "dev", "bea", "kai"].forEach((w) => C[w].userData.glow(0.5 + 0.5 * Math.sin(lt * 20)));
        if (lt < t2) { const k = ease(clamp(lt / t2)); camB(V(-12.6, lerp(1.6, 1.5, k), lerp(0.9, 0.5, k)), V(8.6, 1.0, 0), lerp(30, 26, k)); P(F.mo, { pos: B.seatPos(C.mo), sit: 0.42, back: true, ...steer(lt) }); }
        else if (lt < t1) { const h = head("dev"), k = ease(clamp((lt - t2) / (t1 - t2))); camB(h.clone().add(V(lerp(-1.7, -1.5, k), 0.05, lerp(-0.8, -0.7, k))), h.clone().add(V(0, -0.15, 0)), 46); P(F.dev, { pos: B.seatPos(C.dev), sit: 0.42, expr: "smile", look: [-0.5, 0], ...steer(lt) }); }
        else { const h = head("mo"), k = ease(clamp((lt - t1) / (go - t1))); camB(h.clone().add(V(lerp(1.7, 1.5, k), 0.05, lerp(0.8, 0.7, k))), h.clone().add(V(0, -0.15, 0)), 46); }
        B.setFocus(V(0, 0, 0)); hud(); return { post: { dof: null }, capY: H * 0.74 };
      }
      // they launch; impact in the middle at go + 0.55
      const u = lt - go, hit = 0.55, ku = clamp(u / hit), e = ku * ku;
      const pos = (w) => { const [x, z, a] = SP[w]; const d = Math.min(1, e) * 7.4 - Math.max(0, u - hit) * 0; const out = u > hit ? Math.min(1.4, (u - hit) * 3) : 0; return [x * (1 - Math.min(1, e) * 0.86) * (1 + 0) + Math.sign(x) * out * 1.5, z * (1 - Math.min(1, e) * 0.86) + Math.sign(z) * out * 1.5, a + (u > hit ? Math.sin(u * 9) * 0.3 * Math.exp(-(u - hit) * 2) : 0)]; };
      ["mo", "dev", "bea", "kai"].forEach((w) => { const [x, z, a] = pos(w); car(w, x, z, a, { expr: u > hit ? "shock" : "angry", look: [0, 0.2], ...(u > hit ? UP : steer(lt, 1.5)) }, { y: u > hit ? Math.abs(Math.sin((u - hit) * 7)) * 0.4 * Math.exp(-(u - hit) * 2.5) : 0 }); C[w].userData.glow(1); });
      if (u < hit) { B.trail("a", C.mo, 4 * ku, 1, PU.zoom); B.trail("b", C.dev, 4 * ku, 1, PU.mega); }
      if (u > hit) { B.sparkAt(V(0, 0.6, 0), u, clamp(1 - (u - hit) / 1.0), 1.5); if (u - hit < 0.3) shake(K.cur.camera, 0.1, lt); }
      const k = ease(clamp(u / (s.dur - go))); camB(V(lerp(-6, -5.2, k), lerp(5.5, 3.2, k), lerp(9.5, 7.2, k)), V(0, 0.6, 0), lerp(54, 50, k)); if (u > hit && u - hit < 0.3) shake(K.cur.camera, 0.12, lt);
      B.setFocus(V(0, 0, 0)); hud(); speedLines(lt, u < hit ? 0.6 : 0.2);
      return { post: { dof: null }, capY: H * 0.74, fx: { flash: u > hit ? clamp(1 - (u - hit) / 0.2) * 0.45 : 0 } };
    },
    shock(lt, s) {   // Bea drives over SHOCK: the blast throws everyone outward; Kai sails off the edge, up and away into the stars
      B.setArena(lt, { gone: 1 }); const kai = wordAt(s, "s3", /^kai/i, 0.45), hit = Math.max(0.35, wordAt(s, "s3", /^shock/i, 0.25) - 0.1);
      const orbP = V(0.6, 1.0, 1.6); O.shock.visible = lt < hit; O.shock.position.copy(orbP);
      const u = Math.max(0, lt - hit), push = (p0, k) => { const d = V(p0[0], 0, p0[1]).sub(V(orbP.x, 0, orbP.z)).normalize(); return [p0[0] + d.x * k, p0[1] + d.z * k]; };
      const shoveK = (m) => Math.min(m, (1 - Math.exp(-u * 3.2)) * m);
      const beaP = V(lerp(-1.8, orbP.x, clamp(lt / hit)), 0, lerp(0.2, orbP.z, clamp(lt / hit)));
      car("bea", beaP.x, beaP.z, 0.55, { expr: u > 0 ? "laugh" : "determined", look: [0.3, 0.2], ...(u > 0 ? UP : steer(lt)) });
      const [mx, mz] = push([-4.2, 3.4], shoveK(3.4)), [dx, dz] = push([4.4, 2.6], shoveK(2.6));
      car("mo", mx, mz, 0.4 + u * 2, { expr: u > 0 ? "shock" : "determined", look: [0.4, 0.3] }, { y: Math.abs(Math.sin(u * 6)) * 0.3 * Math.exp(-u * 2) }); car("dev", dx, dz, Math.PI - 0.3 - u * 1.5, { expr: u > 0 ? "angry" : "smile", look: [-0.3, 0.3] }, { y: Math.abs(Math.sin(u * 6)) * 0.3 * Math.exp(-u * 2) });
      // Kai: out and UP, tumbling, past the rim and away
      const kd = V(1.8, 0, -4.6).sub(V(orbP.x, 0, orbP.z)).normalize(), kp = V(1.8, 0, -4.6).addScaledVector(kd, u * 7.5).add(V(0, Math.max(0, u - 0.3) * 1.4, 0));
      car("kai", kp.x, kp.z, 1.2 + u * 4, { expr: u > 0 ? "shock" : "determined", look: [0.2, 0.5], ...(u > 0 ? UP : steer(lt)) }, { y: kp.y, tx: Math.sin(u * 2.5) * 0.5, tz: u * 0.45 });
      B.shock(V(orbP.x, 0, orbP.z), clamp(u / 0.9)); B.setFocus(V(0, 0, 2));
      callout("SHOCK!", head("bea").add(V(0, 0.6, 0)), clamp(u / 1.2), "#ffd23a");
      if (lt < kai) { const k = ease(clamp(lt / kai)); camB(V(lerp(-2.6, -3.4, k), lerp(4.2, 5.6, k), lerp(9.0, 10.6, k)), V(0.6, 0.4, 0.4), lerp(54, 58, k)); if (u > 0 && u < 0.3) shake(K.cur.camera, 0.1, lt); }
      else { const k = ease(clamp((lt - kai) / (s.dur - kai))); camB(V(lerp(6.0, 6.4, k), lerp(3.0, 3.4, k), lerp(-5.6, -6.2, k)), kp.clone().lerp(V(2, 1, -8), 0.15), lerp(50, 54, k)); }
      hud({ out: { kai: lt > kai } }); speedLines(lt, u > 0 && u < 0.8 ? 0.4 : 0, "#ffe9a0");
      return { post: { dof: null }, capY: H * 0.74, fx: { flash: u > 0 ? clamp(1 - u / 0.2) * 0.6 : 0, chroma: u > 0 && u < 0.6 ? 0.3 : 0 } };
    },
    mega(lt, s) {   // Dev rolls over MEGA: the red car balloons, wobbles... a monster. Low angle, looking up
      B.setArena(lt, { gone: 1 }); const hit = Math.max(0.3, wordAt(s, "s4", /^mega/i, 0.55) - 0.15), u = Math.max(0, lt - hit);
      const orbP = V(2.6, 1.0, -0.6); O.mega.visible = lt < hit - 0.15; O.mega.position.copy(orbP);
      const sc = u > 0 ? 1 + 1.3 * (1 - Math.exp(-u * 7) * Math.cos(u * 18)) : 1;
      const dp = V(lerp(5.4, orbP.x, clamp(lt / hit)), 0, lerp(-1.6, orbP.z, clamp(lt / hit)));
      car("dev", dp.x, dp.z, Math.PI - 0.15, { expr: u > 0 ? "laugh" : "determined", look: [-0.4, 0.2], ...(u > 0.2 ? UP : steer(lt)) }, { s: sc }); C.dev.userData.glow(u > 0 ? 1 : 0.3);
      car("mo", -4.6, -3.4, 0.4, { expr: u > 0 ? "shock" : "determined", look: [0.6, 0.4] }); car("bea", -1.4, 3.4, 0.1, { expr: u > 0 ? "worried" : "laugh", look: [0.6, 0.4] }); off("kai");
      const k = ease(clamp(lt / s.dur)); camB(V(lerp(-3.4, -3.8, k), lerp(0.55, 0.45, k), lerp(2.4, 2.8, k)), V(dp.x, lerp(1.2, 2.2, clamp(u * 2)), dp.z), lerp(50, 58, clamp(u * 2))); if (u > 0 && u < 0.25) shake(K.cur.camera, 0.06, lt);
      callout("MEGA!", head("dev").add(V(0, 0.8 * sc, 0)), clamp(u / 1.1), "#ff4d6d"); B.setFocus(dp); hud({ out: { kai: true } });
      return { post: { dof: null }, capY: H * 0.76, fx: { flash: u > 0 ? clamp(1 - u / 0.2) * 0.5 : 0 } };
    },
    squash(lt, s) {   // the giant car shoves Bea's little car straight off the edge (side-on, the edge right there)
      B.setArena(lt, { gone: 1 }); const hit = Math.max(0.45, wordAt(s, "s5", /^squash/i, 0.55) - 0.1), u = Math.max(0, lt - hit);
      const dz = lerp(-3.8, 1.0, ease(clamp(lt / (hit + 0.4)))) + Math.max(0, u - 0.4) * 0.6;
      car("dev", -1.0, dz, -Math.PI / 2, { expr: "laugh", look: [0.2, 0.2], back: true, ...UP }, { s: 2.3 }); C.dev.userData.glow(1);
      const bz = u > 0 ? 3.6 + u * 6.2 : 3.6, by = u > 0 ? Math.max(-30, u * 2.0 - u * u * 6) : 0, beaOff = bz > 9.8;
      car("bea", -1.0, bz, Math.PI / 2 + u * 3, { expr: u > 0 ? "shock" : "worried", look: [0.0, 0.3], ...(u > 0 ? UP : steer(lt, 2)) }, { y: beaOff ? by - (bz - 9.8) * 0.5 : Math.max(0, by), tx: u * 1.4, tz: u * 0.8 });
      car("mo", -6.0, -3.0, 0.6, { expr: "shock", look: [0.6, 0.3] }); off("kai");
      if (u > 0 && u < 0.5) B.sparkAt(V(-1.0, 0.8, 3.0), u, 1 - u * 2, 1.2);
      const k = ease(clamp(lt / s.dur)); const fu = ease(clamp(u / 0.5)); camB(V(lerp(2.6, 3.0, k), lerp(5.2, 4.6, k) + fu * 2.2, lerp(-8.2, -7.4, k) + dz * 0.5), V(-1.0, 0.6, lerp(4.0, 8.0, k)).lerp(V(-1.0, Math.max(-3, by) - 0.5, Math.min(bz, 13)), fu * 0.85), lerp(48, 52, k)); if (u > 0 && u < 0.3) shake(K.cur.camera, 0.1, lt);
      B.setFocus(V(-1, 0, 4)); hud({ out: { kai: true, bea: u > 0.4 } });
      return { post: { dof: null }, capY: H * 0.76, fx: { flash: u > 0 ? clamp(1 - u / 0.15) * 0.35 : 0 } };
    },
    shrink(lt, s) {   // the arena shrinks again (from above: the ring blinks red and falls away); just Mo... and a monster
      const now = wordAt(s, "s6", /^now/i, 0.42), moT = wordAt(s, "s6", /^mo/i, 0.6), mon = wordAt(s, "s6", /^monster/i, 0.85) - 0.45;
      const ft = lt - 0.35; B.setArena(lt, { gone: 1, falling: 2, ft: Math.max(0, ft), warn: ft < 0 ? 1 : 0 });
      off("bea"); off("kai"); const mp = V(-4.4, 0, 1.2), dp = V(2.6, 0, -0.8);
      car("mo", mp.x, mp.z, -0.2, { expr: lt < moT ? "worried" : "worried", look: [0.5, 0.0], ...steer(lt, 0.4) }); car("dev", dp.x, dp.z, Math.PI + 0.25, { expr: "angry", look: [-0.5, 0.1], ...steer(lt, 0.4) }, { s: 2.3 }); C.dev.userData.glow(0.8);
      if (lt < now) { const k = ease(clamp(lt / now)); camB(V(lerp(-2, -3.5, k), lerp(26, 23, k), lerp(17, 14, k)), V(0, lerp(-3, -1, k), 0), 50); if (ft > 0 && ft < 0.5) shake(K.cur.camera, 0.08, lt); B.setFocus(V(0, 0, 0)); hud({ out: { kai: true, bea: true } }); return { post: { dof: null }, capY: H * 0.74 }; }
      if (lt < mon) { const h = head("mo"), k = ease(clamp((lt - now) / (mon - now))); camB(h.clone().add(V(lerp(1.5, 1.3, k), lerp(0.1, 0.05, k), lerp(-0.9, -0.75, k))), h.clone().add(V(0, -0.12, 0)), 46);
        B.setFocus(mp); hud({ out: { kai: true, bea: true } }); K.sweat(h.clone().add(V(0.12, 0.15, 0)), lt, 1); return { post: dofTo(h, 0.0012, 0.011), capY: H * 0.76 }; }
      // the monster: low, wide, slow push up the front of the giant car into Dev's grin; headlights glaring
      const k = ease(clamp((lt - mon) / (s.dur - mon))); const hd = head("dev"); camB(V(dp.x - lerp(6.6, 5.4, k), lerp(0.3, 0.45, k), dp.z - lerp(1.6, 1.3, k)), V(dp.x, lerp(1.5, hd.y - 0.1, k), dp.z), lerp(50, 44, k));
      P(F.dev, { pos: B.seatPos(C.dev), sit: 0.42, expr: "angry", look: [-0.6, -0.2], ...steer(lt, 0.4) });
      B.setFocus(dp); hud({ out: { kai: true, bea: true } }); return { post: { dof: null }, capY: H * 0.76, fx: { vignette: 0.5 } };
    },
    dash(lt, s) {   // Dev turns, revs, glowing red; Mo backs up until his bumper hangs over the void
      B.setArena(lt, { gone: 2 }); off("bea"); off("kai"); const nw = wordAt(s, "s7", /^mo$/i, 0.5);
      const k0 = ease(clamp(lt / nw)), mx = lerp(-4.6, -6.15, ease(clamp(lt / s.dur))), mp = V(mx, 0, 0), dp = V(3.6, 0, 0);
      car("mo", mp.x, mp.z, 0, { expr: lt < nw ? "worried" : "shock", look: lt < nw ? [0.6, 0.0] : [-0.6, -0.6], ...steer(lt, 0.6) }, { y: lt > nw ? Math.abs(Math.sin(lt * 30)) * 0.02 : 0, tz: lt > nw ? 0.05 + Math.sin(lt * 7) * 0.03 : 0 });
      car("dev", dp.x, dp.z, Math.PI + lerp(0.6, 0, k0), { expr: "angry", look: [-0.6, 0.0], ...steer(lt, 1.2) }, { s: 2.3, y: Math.abs(Math.sin(lt * 26)) * 0.03 }); C.dev.userData.glow(0.5 + 0.5 * Math.sin(lt * 16));
      if (lt < nw) { // over Mo's shoulder: the giant car turning to face him
        const k = ease(clamp(lt / nw)); camB(V(mx - lerp(2.4, 2.0, k), lerp(1.7, 1.6, k), lerp(-0.9, -0.7, k)), V(dp.x, 1.3, dp.z), lerp(40, 36, k)); P(F.mo, { pos: B.seatPos(C.mo), sit: 0.42, back: true, ...steer(lt, 0.6) });
        B.sparkAt(dp.clone().add(V(-1.6, 0.2, 0)), lt, 0.6, 0.6); B.setFocus(V(0, 0, 0)); hud({ out: { kai: true, bea: true } }); return { post: dofTo(dp.clone().setY(1.3), 0.0005, 0.007), capY: H * 0.76 };
      }
      // under the lip of the arena, looking up at Mo's bumper over the drop; tiles crumbling off the edge
      const k = ease(clamp((lt - nw) / (s.dur - nw))); camB(V(lerp(-9.6, -9.9, k), lerp(1.6, 1.2, k), lerp(4.4, 4.0, k)), V(-6.6, lerp(0.2, -0.3, k), 0), lerp(50, 46, k));
      B.sparkAt(V(-7.0, 0.05, 0.4), lt, 0.25, 0.4); B.setFocus(mp); hud({ out: { kai: true, bea: true } }); return { post: dofTo(head("mo"), 0.0007, 0.008), capY: H * 0.76 };
    },
    zoom(lt, s) {   // a ZOOM pops in right beside him: a beam from the sky, the orb, his eyes go to it; he jerks onto it: cyan flash
      B.setArena(lt, { gone: 2 }); off("bea"); off("kai"); const z = wordAt(s, "s8", /^zoom/i, 0.55) - 0.1, u = Math.max(0, lt - z);
      const orbP = V(-6.1, 1.0, 2.1); O.zoom.visible = u < 0.1; O.zoom.position.copy(orbP); O.zoom.userData.k = clamp(lt / 0.3);
      const mp = V(-6.15, 0, u > 0 ? lerp(0, 1.9, easeOut(clamp(u / 0.25))) : 0);
      car("mo", mp.x, mp.z, 0, { expr: u > 0 ? "determined" : "surprised", look: u > 0 ? [0.4, 0] : [0.7, -0.1], ...steer(lt, 1) }); C.mo.userData.glow(u > 0 ? 1 : 0);
      car("dev", 3.6, 0, Math.PI, { expr: "angry", look: [-0.6, 0] }, { s: 2.3 });
      const h = head("mo"), k = ease(clamp(lt / s.dur)); camB(V(lerp(-4.4, -4.7, k), lerp(2.5, 2.3, k), lerp(5.0, 4.6, k)), V(-6.1, 1.0, 1.0), lerp(44, 46, k));
      if (u > 0) callout("ZOOM!", h.clone().add(V(0, 0.6, 0)), clamp(u / 1.0), "#3ec5ff");
      if (lt < 0.5) K.burst(orbP, clamp(lt / 0.5), 80, "#3ec5ff");
      B.setFocus(mp); hud({ out: { kai: true, bea: true } });
      return { post: dofTo(h, 0.0009, 0.009), capY: H * 0.76, fx: { flash: u > 0 ? clamp(1 - u / 0.2) * 0.45 : 0 } };
    },
    dodge(lt, s) {   // slow motion: Dev's dash, Mo shooting sideways in a cyan streak, the giant car missing by an inch... and going, and going
      B.setArena(lt, { gone: 2 }); off("bea"); off("kai"); const gk = wordAt(s, "s9", /^kept/i, 0.5);
      // the near miss: slow (0.3x) until gk, then normal speed for the slide toward the edge
      const tt = lt < gk ? lt * 0.32 : gk * 0.32 + (lt - gk);
      const dx = 3.6 - 9.5 * Math.min(tt, 1.0) - Math.max(0, tt - 1.0) * lerp(6, 2.2, clamp((tt - 1) / 2)), mz = lerp(1.9, 4.2, easeOut(clamp(tt / 0.6)));
      car("dev", dx, 0, Math.PI, { expr: lt < gk ? "angry" : "surprised", look: [-0.7, 0], back: lt >= gk, ...UP }, { s: 2.3, y: Math.abs(Math.sin(tt * 20)) * 0.03 }); C.dev.userData.glow(1);
      B.trail("b", C.dev, lerp(2, 9, clamp(tt * 2)), 1, PU.mega);
      car("mo", -6.15 + Math.min(0, (tt - 0.6)) * 0, mz, 0.4 + tt * 0.6, { expr: lt < gk ? "shock" : "laugh", look: [0.6, -0.3], ...(lt < gk ? steer(lt, 1.5) : UP) }); C.mo.userData.glow(1);
      B.trail("a", C.mo, tt < 0.6 ? 3 : 1, clamp(1 - (tt - 0.6) * 2), PU.zoom);
      if (lt < gk) {   // circling the near miss
        const k = ease(clamp(lt / gk)), a = lerp(2.3, 1.5, k), c0 = V(-4.6, 0.9, 2.0); camB(c0.clone().add(V(Math.cos(a) * 8.0, lerp(3.4, 2.4, k), Math.sin(a) * 8.0)), c0, 46);
        speedLines(lt, 0.5, "#bfefff"); B.setFocus(c0); hud({ out: { kai: true, bea: true } }); return { post: { dof: null }, capY: H * 0.76, fx: { chroma: 0.3, vignette: 0.5 } };
      }
      const k = ease(clamp((lt - gk) / (s.dur - gk))); camB(V(dx + lerp(7.5, 6.5, k), lerp(4.2, 3.4, k), lerp(-3.6, -3.0, k)), V(dx - 2.0, 1.0, 0), lerp(46, 50, k));
      B.setFocus(V(dx, 0, 0)); hud({ out: { kai: true, bea: true } }); return { post: dofTo(head("dev"), 0.0005, 0.006), capY: H * 0.76 };
    },
    fall(lt, s) {   // ...right off the edge: the giant car tips over the lip, Dev's face, and drops toward the glowing clouds
      B.setArena(lt, { gone: 2 }); off("bea"); off("kai");
      const u = lt, x = -6.4 - u * 2.2, tip = clamp((u - 0.1) * 1.8) * 1.3, y = -Math.max(0, u - 0.25) * Math.max(0, u - 0.25) * 6;
      car("dev", x, 0, Math.PI, { expr: "shock", look: [0, -0.6], ...UP }, { s: 2.3, y, tz: tip * -1, tx: Math.sin(u * 2) * 0.2 });
      car("mo", -5.0, 4.4, -0.5, { expr: "laugh", look: [-0.6, -0.3], ...UP });
      const k = ease(clamp(lt / s.dur)); camB(V(lerp(-13.5, -14.5, k), lerp(-3.0, -5.2, k), lerp(9.5, 10.5, k)), V(x - 1, y + 0.6, 0), lerp(46, 52, k)); hand(K.cur.camera, 0.03, lt);
      B.setFocus(V(-6, 0, 2)); hud({ out: { kai: true, bea: true, dev: lt > 0.6 } }); return { post: { dof: null }, capY: H * 0.24, fx: { chroma: 0.2 } };
    },
    win(lt, s) {   // MO WINS THE MATCH! The lone blue car on the little disc in space; confetti
      B.setArena(lt, { gone: 2 }); off("bea"); off("kai"); off("dev");
      car("mo", -2.0, 2.6, 0.6 + lt * 0.4, { expr: "laugh", look: [0.3, 0.3], ...UP, bounce: Math.abs(Math.sin(lt * 9)) * 0.06 }, { y: Math.abs(Math.sin(lt * 9)) * 0.08 }); C.mo.userData.glow(1);
      const k = ease(clamp(lt / s.dur)), a = lerp(0.9, 1.5, k), r = lerp(9, 11, k); camB(V(-2 + Math.cos(a) * r, lerp(3.0, 4.6, k), 2.6 + Math.sin(a) * r), V(-2, 0.6, 2.6), 46);
      B.setFocus(V(-2, 0, 2.6)); hud({ won: { mo: 3, dev: 2, bea: 0, kai: 0 }, out: { kai: true, bea: true, dev: true }, round: false }); winBanner(clamp(lt / s.dur * 1.2)); K.confetti(lt, 1);
      return { post: { dof: null }, capY: H * 0.78 };
    },
    room(lt, s) {   // the room: Dev frozen in front of the result; Mo going nuts behind him. Then Dev, one word: "Rematch."
      dusk(); screens = "results"; DM.userData.scr.material.map = cardWin; DD.userData.scr.material.map = cardLose;
      const re = wordAt(s, "s12", /^rematch/i, 0.7) - 0.25, pD = seatOf(CD), pM = seatOf(CM);
      P(F.mo, { pos: V(-0.6, 0, -0.4), expr: "laugh", look: [0.4, 0.2], armA: [2.9 + Math.sin(lt * 10) * 0.2, 0.5], armB: [2.9 + Math.cos(lt * 10) * 0.2, 0.5], bounce: Math.abs(Math.sin(lt * 8)) * 0.14, tilt: Math.sin(lt * 5) * 0.12 });
      if (lt < re) { const k = ease(clamp(lt / re)), h = sHead(F.dev, pD); camR(h.clone().add(V(lerp(-0.12, -0.06, k), lerp(-0.02, 0.0, k), lerp(-0.98, -0.86, k))), h.clone().add(V(0, -0.08, 0)), lerp(50, 47, k));
        P(F.dev, { pos: pD, sit: SIT, expr: "bored", look: [0, -0.05], armA: [0.95, 1.45], armB: [0.95, 1.45], tint: "#d8c8f0" }); K.confetti(lt, 0.25); return { post: dofTo(h, 0.0012, 0.011), capY: H * 0.76 }; }
      // he turns, slowly, to Mo (and to us): determined
      const k = ease(clamp((lt - re) / (s.dur - re))), h = sHead(F.dev, pD); camR(h.clone().add(V(-lerp(0.78, 0.7, k), 0.05, -lerp(0.62, 0.52, k))), h.clone().add(V(0, -0.06, 0)), lerp(54, 46, k));
      P(F.dev, { pos: pD, sit: SIT, expr: "determined", look: [-0.7, 0.05], armA: [0.95, 1.45], armB: [0.95, 1.45] });
      return { post: dofTo(h, 0.0012, 0.011), capY: H * 0.76 };
    },
  };

  // after the poses: the arena ticks; the monitors get their live top-down pictures
  const update = (cur, t) => {
    B.update(t);
    if (!screens || screens === "results") return;
    for (const [rt, z] of [[rtM, 0.01], [rtD, 0.3]]) { gcam.position.set(0, 40, z + 1); gcam.lookAt(0, 0, 0); gcam.updateProjectionMatrix();
      const vis = K.all.filter((c) => c.group.visible && c.group.parent === B.scene); vis.forEach((c) => c.face(gcam, B.sunDir));
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(B.scene, gcam); renderer.setRenderTarget(null); vis.forEach((c) => c.face(cur.camera, R.sunDir)); }
  };
  return K.makeRoute(SH, { CAPY: {}, update, cta: {
    at: (a, b, wt) => ({ freeText: "RAM YOUR FRIENDS", chips: [["BUMPER BRAWL", "#ff4d6d"]], tFree: a.t + 0.05, genres: [wt(a, /^bumper/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
}
