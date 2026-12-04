// THE MIDNIGHT PLAYER. Every night at midnight someone plays games on the town library computer, and the library
// is locked. Every morning the librarian finds the computer still warm and another game beaten on Pulsebox (Monday
// Sky Derby, Tuesday Night Market, Wednesday three in one night). The town blames the kids. Pip, who was home in bed,
// sets a trap: tin cans across the door, and she hides under the desk with a flashlight. Midnight. The back window
// creaks open; a dark figure climbs in, sits down, cracks his knuckles. Pip jumps out: it's old Walt. He's been
// practising for a month, because every Saturday Pip plays alone and he wanted to be good enough to play with her.
// She pulls up a second chair. They play until sunrise. Next morning: the computer's warm again, and a note.
// "Saturday. Bring snacks."
import * as THREE from "three";
import { makeWorld, W, H, TAU, sm, std } from "../../sets/drycreek.js";
import { V, clamp, lerp, ease, aim, canvas, ctex } from "../../sets/kit.js";

export async function makeShots(renderer, tl) {
  const Wd = await makeWorld(renderer, tl, { lineN: 10, crowdN: 18 });
  const { T, L, C, crowd, liners, at, P, head, seatHead, dof, dofTo, wordAt, LIB } = Wd;
  const { walt, waltHi, pip, pipHi, baker, sheriff, mayor, mayorHi, librarian } = C;
  T.daysBoard.visible = false;
  const kids = [...crowd, ...liners].filter((c) => c.spec.h < 1.3);
  const NIGHT = "#aebcf0", SIL = "#14161f", WARM = "#fff0d4", DAWN = "#ffe2c8";

  // ------------------------------------------------------------------ silhouettes in the glowing window (the hook and the ending)
  const silTex = (kind) => { const c = canvas(256, 256), g = c.getContext("2d"); g.fillStyle = "#fff";
    if (kind === "walt") { g.beginPath(); g.ellipse(128, 92, 82, 15, 0, 0, TAU); g.fill(); g.fillRect(90, 46, 76, 48); g.beginPath(); g.arc(128, 118, 44, 0, TAU); g.fill(); g.beginPath(); g.moveTo(40, 256); g.quadraticCurveTo(46, 168, 128, 166); g.quadraticCurveTo(210, 168, 216, 256); g.fill(); }
    else { g.beginPath(); g.arc(128, 140, 46, 0, TAU); g.fill(); for (const sx of [-1, 1]) { g.beginPath(); g.arc(128 + sx * 46, 120, 20, 0, TAU); g.fill(); } g.beginPath(); g.moveTo(66, 256); g.quadraticCurveTo(70, 196, 128, 192); g.quadraticCurveTo(186, 196, 190, 256); g.fill(); }
    return ctex(c); };
  const sils = { walt: null, pip: null };
  for (const [k, x, y, s] of [["walt", 2.18, 1.42, 0.9], ["pip", 1.62, 1.22, 0.62]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: silTex(k), color: 0x080a14, transparent: true, depthWrite: false, fog: false })); m.position.set(LIB.x + x, LIB.y + y, LIB.z + 0.17); m.renderOrder = -1; m.visible = false; Wd.dress.add(m); sils[k] = m; }
  // the flashlight: a real spot in the library, carried by Pip
  const torchL = new THREE.SpotLight(0xfff0c8, 0, 8, 0.36, 0.55, 1.3); L.scene.add(torchL, torchL.target);
  const torch = (from, to, k = 1) => { torchL.position.copy(from); torchL.target.position.copy(to); torchL.intensity = 30 * k; };
  Wd.onReset(() => { sils.walt.visible = sils.pip.visible = false; torchL.intensity = 0; L.note.visible = false; L.chair2.visible = false; L.chair2.position.copy(L.CHAIR2); L.cbox.visible = false; L.lamp.visible = true; L.setClock(9, 0, 0); });

  // ------------------------------------------------------------------ shot helpers
  const libIn = (m = "day", o) => { const cam = Wd.scene(L); L.setMood(m, o); return cam; };
  const out = (m = "green") => { const cam = Wd.scene(T); T.setMood(m); return cam; };
  const SCR = () => L.pc.localToWorld(V(0, 0.13 + 0.225, -0.02 + 0.098));
  const MON = () => L.pc.localToWorld(V(0, 0.62, -0.1));
  const sitH = (c) => (c.spec.h < 1.3 ? 0.62 : 0.45);
  const seated = (c, o = {}, where = L.CHAIR) => P(c, { pos: where.clone(), sit: sitH(c), ...o });
  const behind = (cam, c, k = 0, { dx = 0.42, dy = 0.3, dz = -0.75, fov = 32, sit } = {}) => { const hp = seatHead(c, sit ?? sitH(c)), sp = SCR();
    aim(cam, V(sp.x + dx - k * 0.06, hp.y + dy, sp.z + dz + k * 0.12), hp.clone().add(V(0, -0.02, 0)), fov); return hp; };
  const insert = (cam, k = 0, { dx = 0.05, dist = 0.98, fov = 30 } = {}) => { const sp = SCR(); aim(cam, V(sp.x + dx * (1 - k), sp.y + 0.03, sp.z + dist - k * 0.08), sp.clone().add(V(0, 0.005, 0)), fov); return sp; };
  const UNDER = V(0.2, 0, -0.95);   // Pip's hiding place, under the desk
  const hiding = (o = {}) => P(pipHi, { pos: UNDER.clone(), sit: 0.14, expr: "look", look: [0.2, 0.1], props: { A: "flashlight" }, armA: [0.7, 1.6], ...o });
  const label = (text, k, y = H * 0.17) => Wd.draw((g) => { if (k <= 0) return; const s = 0.7 + 0.3 * ease(clamp(k * 2)); g.save(); g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); Wd.ink(g, text, 0, 0, 120, "#ffe27a", 0, clamp(k * 3)); g.restore(); });
  const burst = (p, k) => Wd.draw((g) => { if (k <= 0 || k >= 1) return; const [x, y] = Wd.toScreen(p); g.save(); g.lineCap = "round"; g.globalAlpha = Math.sin(k * Math.PI);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, r0 = 30 + k * 40, r1 = r0 + 34; g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.stroke(); g.strokeStyle = "#fff2a0"; g.lineWidth = 7; g.stroke(); } g.restore(); });
  const flicker = (t) => 0.72 + 0.18 * Math.sin(t * 7.3) + 0.1 * Math.sin(t * 19.1 + 1);
  const nightOut = (k = 0) => { const cam = out("night"); T.focus(LIB.x, LIB.z + 4, 16); Wd.setTint("#8f9cc8"); return cam; };

  const SH = {
    // 1. Every night at midnight, someone plays games on the library computer.
    hook(lt, s, t) {
      const cam = nightOut(), k = ease(clamp(lt / s.dur)); Wd.glow(flicker(t)); sils.walt.visible = true; sils.walt.position.x = LIB.x + 2.18 + Math.sin(t * 2.1) * 0.03;
      aim(cam, V(LIB.x + lerp(4.6, 3.1, k), LIB.y + lerp(1.5, 1.8, k), LIB.z + lerp(11.5, 6.8, k)), V(LIB.x + 1.6, LIB.y + 1.9, LIB.z), 40);
      return { post: dofTo(V(LIB.x + 2, LIB.y + 1.6, LIB.z), 0.0005), exposure: 1.2, fx: { vignette: 0.45 } };
    },
    // 2. And the library is locked.
    locked(lt, s, t) {
      const cam = nightOut(); Wd.glow(flicker(t)); Wd.padlock.visible = true; const k = ease(clamp(lt / s.dur)), pl = Wd.padlock.position.clone().add(V(0, -0.06, 0));
      aim(cam, pl.clone().add(V(lerp(0.6, 0.48, k), 0.22, lerp(1.35, 1.1, k))), pl.clone().add(V(-0.14, 0.1, 0)), 36);
      return { post: dofTo(pl, 0.0012, 0.012), exposure: 1.35, fx: { vignette: 0.5 } };
    },
    // 3. Every morning, the librarian finds the computer still warm.
    warm(lt, s, t) {
      const cam = libIn("morning"), k = ease(clamp(lt / s.dur)), c = wordAt(s, "s1", /^warm/i, 0.75);
      P(librarian, { pos: V(0.62, 0, -0.62), expr: lt > c ? "surprised" : "look", look: [-0.5, -0.2], armA: [1.7, 0.5] });
      Wd.lines(MON().add(V(0, 0.32, 0)), t, clamp((lt - c + 0.4) / 0.4), "#ffb070");
      aim(cam, V(lerp(-1.45, -1.2, k), 1.5, lerp(1.85, 1.5, k)), V(0.45, 1.2, -0.8), 42);
      return { post: dofTo(MON(), 0.0012) };
    },
    // 4. And another game beaten on Pulsebox.
    win(lt, s, t, lib) {
      const cam = libIn("morning"), k = ease(clamp(lt / s.dur)); lib.screenOn = 1; lib.glow = 0.5;
      L.screen.draw({ mode: "turbo", t: 6 + lt * 0.2, win: clamp((lt - 0.25) / 0.6), winText: "YOU WIN!", crt: 0.35 });
      const sp = insert(cam, k, { dist: 1.05 }); return { post: dofTo(sp, 0.002, 0.012), capY: H * 0.8 };
    },
    // 5. Monday, it was Sky Derby. Tuesday, Night Market. Wednesday, three games in one night.
    list(lt, s, t, lib) {
      const cam = libIn("morning"); lib.screenOn = 1; lib.glow = 0.5;
      const tu = wordAt(s, "s3", /^tuesday/i, 0.33), we = wordAt(s, "s3", /^wednesday/i, 0.6);
      let mode, u, name;
      if (lt < tu) { mode = "sky"; u = lt; name = "MONDAY"; } else if (lt < we) { mode = "market"; u = lt - tu; name = "TUESDAY"; }
      else { const r = (lt - we) / Math.max(0.6, (s.dur - we) / 3), i = Math.min(2, Math.floor(r)); mode = ["cubes", "bowl", "stack"][i]; u = (r - i) * 1.2; name = "WEDNESDAY"; }
      L.screen.draw({ mode, t: lt * 1.4, stack: { n: 9, fall: 0 }, win: clamp((u - 0.55) / 0.35), winText: "YOU WIN!", crt: 0.35 });
      label(name, lt < tu ? lt / 0.4 : lt < we ? (lt - tu) / 0.4 : (lt - we) / 0.4, H * 0.16);
      const k = clamp(lt / s.dur), sp = insert(cam, 0.3 + 0.5 * k, { dx: -0.12 + 0.12 * Math.sin(lt * 0.6), dist: 0.9 });
      return { post: dofTo(sp, 0.002, 0.012), capY: H * 0.8 };
    },
    // 6. The whole town blamed the kids.
    blame(lt, s, t) {
      const cam = out("green"); T.focus(LIB.x, LIB.z + 6, 12); const k = ease(clamp(lt / s.dur));
      const ks = [kids[0], pip, kids[1], kids[2]]; ks.forEach((c, i) => P(c, { pos: at(LIB.x - 1.05 + i * 0.72, LIB.z + 5.0 + (i % 2) * 0.15), expr: c === pip ? "angry" : ["worried", "sad", "shock"][i % 3], look: [0, 0.3], armA: c === pip ? [0.5, 2.4] : null, armB: c === pip ? [0.5, 2.4] : null }));
      [[sheriff, -0.44, 8.3], [mayor, 0.47, 8.2]].forEach(([c, dx, dz], i) => P(c, { pos: at(LIB.x + dx, LIB.z + dz), back: true, armA: i ? [1.5 + Math.sin(lt * 8) * 0.08, 0.15] : null, armB: i ? null : [1.5 + Math.sin(lt * 7) * 0.08, 0.15] }));
      [[baker, -1.0, 6.1], [librarian, 1.02, 6.0]].forEach(([c, dx, dz], i) => P(c, { pos: at(LIB.x + dx, LIB.z + dz), expr: "angry", look: [i ? -0.5 : 0.5, 0], armA: i ? [1.5, 0.2] : null, armB: i ? null : [1.5, 0.2] }));
      aim(cam, V(LIB.x + lerp(0.08, 0.0, k), 1.75 + LIB.y, LIB.z + lerp(10.6, 10.1, k)), V(LIB.x + 0.02, LIB.y + 1.0, LIB.z + 5), 42);
      return { post: dofTo(at(LIB.x, LIB.z + 5, 1.0), 0.0008) };
    },
    // 7. But Pip had been home in bed. So she set a trap.
    trap(lt, s, t) {
      const cam = out("gold"); T.focus(LIB.x, LIB.z + 5, 12); const c = wordAt(s, "s5", /^so$/i, 0.5), k = ease(clamp(lt / s.dur));
      const pp = at(LIB.x - 0.4, LIB.z + 5.2);
      if (lt < c) P(pipHi, { pos: pp, expr: "angry", armA: [0.5, 2.4], armB: [0.5, 2.4], look: [0.3, 0.1] });
      else P(pipHi, { pos: pp, expr: "determined", props: { A: "flashlight" }, armA: [1.3, 0.6], look: [-0.3, 0.2] });
      Wd.bulb(head(pipHi).add(V(0, 0.42, 0)), (lt - c - 0.2) / 0.5);
      aim(cam, pp.clone().add(V(0.25, 0.85, lerp(2.3, 1.9, k))), pp.clone().add(V(0, 0.92, 0)), 40);
      return { post: dofTo(head(pipHi), 0.0013) };
    },
    // 8. Tin cans on a string across the door. And she hid under the desk.
    cans(lt, s, t, lib) {
      const cam = libIn("night"); Wd.setTint(NIGHT); lib.cans = true; const c = wordAt(s, "s6", /^and$/i, 0.5);
      if (lt < c) { const k = ease(clamp(lt / c)); lib.canSwing = 0.25 * Math.max(0, 1 - lt * 0.8);
        const pp = V(-1.05, 0, 3.3); P(pipHi, { pos: pp, crouch: 0.55, expr: "determined", look: [-0.4, -0.5], props: { A: "flashlight" }, armA: [1.0, 0.4], armB: [1.1, 0.9], tint: WARM });
        torch(pp.clone().add(V(-0.1, 0.75, 0)), V(-1.7, 0.35, 3.75), 0.8);
        aim(cam, V(lerp(0.35, 0.15, k), 0.95, lerp(1.75, 1.95, k)), V(-1.45, 0.45, 3.55), 40);
        return { post: dofTo(V(-1.7, 0.36, 3.75), 0.0016), exposure: 1.25 };
      }
      const k = ease(clamp((lt - c) / (s.dur - c))); hiding({ expr: "determined", tint: "#c8d0f0" });
      aim(cam, V(lerp(1.15, 0.95, k), 0.62, lerp(1.45, 1.2, k)), V(0.12, 0.62, -0.9), 46);
      return { post: dofTo(V(0.2, 0.5, -0.95), 0.0014), exposure: 1.3 };
    },
    // 9. At midnight, the clock struck twelve.
    midnight(lt, s, t) {
      const cam = libIn("night", { fill: 0.9 }); const c = wordAt(s, "s7", /^twelve/i, 0.7), k = ease(clamp(lt / s.dur));
      const sw = Math.sin(t * 3.3) * 0.12; if (lt < c - 0.35) L.setClock(11, 59, sw); else L.setClock(12, 0, sw);
      const face = L.clock.localToWorld(V(0, 0.42, 0.07));
      aim(cam, face.clone().add(V(lerp(0.42, 0.22, k), lerp(-0.42, -0.3, k), -lerp(1.9, 1.3, k))), face.clone().add(V(0, -0.2, 0)), 38);
      return { post: dofTo(face, 0.0016), exposure: 1.3, fx: { flash: clamp(1 - Math.abs(lt - c) / 0.18) * 0.15, vignette: 0.45 } };
    },
    // 10. Nothing. Then, the back window creaked open.
    window(lt, s, t, lib) {
      const cam = libIn("night"); Wd.setTint(NIGHT); const c = wordAt(s, "s8", /^then/i, 0.3), o = wordAt(s, "s8", /^creaked/i, 0.7);
      if (lt < c) { const k = ease(clamp(lt / c)); hiding({ expr: "look", look: [Math.sin(lt * 2.4) * 0.6, 0.1], tint: "#c8d0f0" });
        aim(cam, V(lerp(1.15, 1.0, k), 0.62, lerp(1.45, 1.3, k)), V(0.12, 0.62, -0.9), 44); return { post: dofTo(V(0.2, 0.6, -0.95), 0.0014), exposure: 1.3 }; }
      lib.win = ease(clamp((lt - o + 0.15) / 1.6)) * 0.85 + Math.sin(lt * 9) * 0.01 * clamp(lt - o);
      const k = ease(clamp((lt - c) / (s.dur - c)));
      aim(cam, V(lerp(1.75, 2.1, k), 1.5, lerp(-0.85, -1.05, k)), V(4.5, 1.6, -1.6), 40);
      return { post: dofTo(L.bwin, 0.0008), exposure: 1.6, fx: { vignette: 0.5 } };
    },
    // 11. Someone climbed in, sat down, and cracked their knuckles.
    climb(lt, s, t, lib) {
      const cam = libIn("night"); Wd.setTint(NIGHT); lib.win = 0.85; const a = wordAt(s, "s9", /^sat/i, 0.4), b = wordAt(s, "s9", /^cracked/i, 0.65);
      if (lt < a) { const k = clamp(lt / a); P(waltHi, { pos: V(lerp(4.35, 3.75, k), 0, -1.6), crouch: lerp(0.7, 0.1, k), tilt: lerp(0.35, 0, k), expr: "neutral", tint: SIL, walk: k * 2, amt: 0.5 });
        aim(cam, V(lerp(1.75, 1.9, k), 1.45, lerp(-0.75, -0.9, k)), V(4.0, 1.2, -1.6), 42); return { post: dofTo(V(4.0, 1.2, -1.6), 0.001), exposure: 1.3, fx: { vignette: 0.5 } }; }
      const on = clamp((lt - a - 0.3) / 0.6); L.screen.draw({ mode: on > 0 ? "site" : "off", t: lt, power: on, crt: 0.3 }); lib.screenOn = on; lib.glow = on;
      hiding({ expr: "shock", look: [0.1, 0.5], tint: "#9aa8e0" });
      if (lt < b) { const k = ease(clamp((lt - a) / (b - a))); seated(waltHi, { back: true, tint: SIL });
        aim(cam, V(lerp(1.15, 1.0, k), 1.85, lerp(3.4, 3.1, k)), V(0.0, 0.95, -0.9), 42); return { post: dofTo(seatHead(waltHi), 0.0008), exposure: 1.2 }; }
      const u = (lt - b) / 0.9; seated(waltHi, { back: true, tint: SIL, armA: [1.55 + Math.sin(lt * 14) * 0.06, 0.5], armB: [1.55 + Math.sin(lt * 14) * 0.06, 0.5] });
      const hp = seatHead(waltHi); [0, 0.3].forEach((d, i) => burst(hp.clone().add(V(i ? 0.18 : -0.18, -0.38, -0.25)), (u - d * 1.2) * 1.6));
      aim(cam, hp.clone().add(V(0.8, 0.3, 2.0)), hp.clone().add(V(-0.05, -0.25, -0.5)), 42);
      return { post: dofTo(hp, 0.001), exposure: 1.2 };
    },
    // 12. Pip jumped out. It was Walt.
    walt(lt, s, t, lib) {
      const cam = libIn("night"); Wd.setTint(NIGHT); lib.screenOn = 1; lib.glow = 1; L.screen.draw({ mode: "site", t: lt, crt: 0.3 }); const c = wordAt(s, "s10", /^it$/i, 0.45);
      if (lt < c) { const k = clamp(lt / 0.35), pp = V(0.85, 0, -0.35);
        P(pipHi, { pos: pp, expr: "angry", props: { A: "flashlight" }, torch: 1, armA: [1.6, 0.2], bounce: Math.max(0, Math.sin(k * Math.PI)) * 0.25, tint: "#c8d0f0" });
        seated(waltHi, { tint: SIL, expr: "shock", armA: [2.5, 0.3], armB: [2.5, 0.3] }); torch(pp.clone().add(V(-0.1, 0.85, 0)), seatHead(waltHi), 1);
        aim(cam, V(lerp(2.1, 2.3, k), 1.4, lerp(0.9, 1.0, k)), V(0.35, 1.0, -0.2), 42); return { post: dofTo(V(0.4, 1.1, -0.1), 0.0009), exposure: 1.2 }; }
      const k = ease(clamp((lt - c) / (s.dur - c))), pp = V(0.85, 0, -0.35);
      P(pipHi, { pos: pp, expr: "shock", props: { A: "flashlight" }, torch: 1, armA: [1.6, 0.2], tint: "#c8d0f0" });
      seated(waltHi, { tint: WARM, expr: "shock", armA: [2.6, 0.3], armB: [2.6, 0.3], hatOff: 0 }); const hp = seatHead(waltHi); torch(pp.clone().add(V(-0.1, 0.85, 0)), hp, 1.2);
      aim(cam, V(lerp(-0.85, -0.7, k), hp.y + 0.05, lerp(1.25, 1.0, k)), hp.clone().add(V(0.05, 0, 0)), 36);
      return { post: dofTo(hp, 0.0014), exposure: 1.15 };
    },
    // 13. He'd been sneaking in to practice for a whole month.
    month(lt, s, t, lib) {
      const cam = libIn("night"); Wd.setTint(NIGHT); const c = wordAt(s, "s11", /^whole/i, 0.68);
      if (lt < c) { const k = clamp(lt / c), g = Math.floor(k * 3); lib.screenOn = 1; lib.glow = 1;
        L.screen.draw({ mode: ["turbo", "sky", "cubes"][g], t: lt * 1.3 + g * 4, win: g === 2 ? clamp((k * 3 - 2.4) / 0.4) : 0, winText: "YOU WIN!", crt: 0.3 });
        seated(waltHi, { tint: "#d6dcf8", expr: ["determined", "worried", "happy"][g], armA: [0.9, 1.5], armB: [0.8, 1.5], tilt: Math.sin(lt * 4) * 0.06, hatOff: 0 });
        behind(cam, waltHi, k, { dx: 0.72, dz: -0.6, dy: 0.24, fov: 40 }); return { post: dofTo(seatHead(waltHi), 0.0012), exposure: 1.15 }; }
      const k = ease(clamp((lt - c) / (s.dur - c))), cp = L.calendar.position.clone(); torch(V(3.2, 1.6, 0.5), cp, 0.5);
      aim(cam, cp.clone().add(V(lerp(-1.15, -0.95, k), 0.02, lerp(0.12, 0.05, k))), cp.clone(), 32);
      return { post: dofTo(cp, 0.0016), exposure: 1.25 };
    },
    // 14. Because every Saturday, Pip played games all by herself, and he wanted to be good enough to play with her.
    why(lt, s, t, lib) {
      const c = wordAt(s, "s12", /^and$/i, 0.5);
      if (lt < c) { const cam = libIn("day"), k = clamp(lt / c); lib.screenOn = 1; lib.glow = 0.5; L.screen.draw({ mode: "market", t: lt, crt: 0.3 });
        seated(pipHi, { expr: "smile", armA: [0.9, 1.5], armB: [0.8, 1.5], bounce: Math.abs(Math.sin(lt * 5)) * 0.02 });
        P(waltHi, { pos: V(-0.75, 0, 3.5), expr: "smile", look: [0.3, -0.2] });
        behind(cam, pipHi, k, { dx: 0.62, dz: -0.6, dy: 0.32, fov: 42 }); return { post: dofTo(seatHead(pipHi, 0.62), 0.0009), fx: { vignette: 0.42, grain: 0.03 }, exposure: 1.05 }; }
      const cam = libIn("night"); Wd.setTint(NIGHT); lib.screenOn = 1; lib.glow = 1; L.screen.draw({ mode: "site", t: lt, crt: 0.3 }); const k = ease(clamp((lt - c) / (s.dur - c)));
      seated(waltHi, { tint: WARM, expr: "sad", look: [0.3, -0.45], armA: [0.4, 1.0], hatOff: 0 }); const hp = seatHead(waltHi), pp = V(0.85, 0, -0.35);
      P(pipHi, { pos: pp, expr: "worried", props: { A: "flashlight" }, armA: [0.9, 0.3], look: [-0.4, 0], tint: "#c8d0f0" }); torch(pp.clone().add(V(-0.1, 0.75, 0)), hp, 0.8);
      aim(cam, V(lerp(-0.75, -0.62, k), hp.y + 0.02, lerp(1.1, 0.9, k)), hp, 36);
      return { post: dofTo(hp, 0.0014), exposure: 1.15 };
    },
    // 15. Pip didn't laugh. She pulled up a second chair.
    chair(lt, s, t, lib) {
      const cam = libIn("night"); Wd.setTint(NIGHT); lib.screenOn = 1; lib.glow = 1; L.screen.draw({ mode: "site", t: lt, crt: 0.3 }); const c = wordAt(s, "s13", /^she$/i, 0.42);
      if (lt < c) { const k = ease(clamp(lt / c)); P(pipHi, { pos: V(1.3, 0, -0.25), expr: lt > c * 0.45 ? "smile" : "neutral", look: [-0.4, 0], tint: "#d6dcf8" });
        seated(waltHi, { tint: "#d6dcf8", expr: "worried", look: [0.4, 0] });
        aim(cam, V(lerp(2.6, 2.4, k), 1.3, lerp(1.5, 1.3, k)), V(1.02, 1.0, -0.25), 40); return { post: dofTo(head(pipHi), 0.0009), exposure: 1.15 }; }
      const k = clamp((lt - c) / (s.dur - c)), m = ease(clamp(k / 0.65)); L.chair2.visible = true; lib.lampOn = ease(clamp((k - 0.7) / 0.2));
      L.chair2.position.copy(L.CHAIR2).add(V(lerp(0.85, 0, m), 0, lerp(-0.2, 0, m)));
      if (k < 0.75) P(pipHi, { pos: L.chair2.position.clone().add(V(0.38, 0, 0.12)), expr: "happy", walk: m * 3, amt: 0.6, armA: [1.2, 0.3], dir: -1, tint: "#d6dcf8" });
      else seated(pipHi, { expr: "happy", tint: "#e6e2f0" }, L.CHAIR2);
      seated(waltHi, { tint: "#e6e2f0", expr: k > 0.6 ? "smile" : "surprised", look: [0.5, 0] });
      aim(cam, V(lerp(3.1, 2.9, k), 1.6, lerp(1.0, 0.85, k)), V(0.6, 0.8, -0.05), 50);
      return { post: dofTo(V(0.35, 1.0, 0.05), 0.0009), exposure: 1.15 };
    },
    // 16. They played until the sun came up.
    sunrise(lt, s, t, lib) {
      const c = wordAt(s, "s14", /^sun/i, 0.55);
      if (lt < c + 0.6) { const cam = libIn(lt < c ? "night" : "dawn"); if (lt < c) Wd.setTint("#d6dcf8"); else Wd.setTint(DAWN); const k = ease(clamp(lt / (c + 0.6)));
        lib.screenOn = 1; lib.glow = 1; lib.lampOn = lt < c ? 1 : 0.4; L.chair2.visible = true; L.screen.draw({ mode: "turbo", t: lt * 1.5, crt: 0.3 });
        seated(waltHi, { back: true, armA: [0.9, 1.5], armB: [0.8, 1.5], bounce: Math.abs(Math.sin(lt * 6)) * 0.02 }); seated(pipHi, { back: true, armA: [0.9, 1.5], armB: [0.8, 1.5], bounce: Math.abs(Math.sin(lt * 7 + 1)) * 0.03 }, L.CHAIR2);
        aim(cam, V(lerp(0.6, 0.45, k), lerp(1.95, 2.1, k), lerp(2.2, 2.8, k)), V(0.3, 1.0, -0.9), 42); return { post: dofTo(V(0.3, 1.0, 0), 0.0008), exposure: lt < c ? 1.15 : 1 }; }
      const cam = out("gold"); T.focus(LIB.x, LIB.z + 4, 16); const k = ease(clamp((lt - c - 0.6) / (s.dur - c - 0.6))); Wd.glow(0.35 * (1 - k));
      aim(cam, V(LIB.x + lerp(5.5, 6.5, k), LIB.y + lerp(1.6, 2.4, k), LIB.z + lerp(9.5, 11.5, k)), V(LIB.x + 0.5, LIB.y + 2.6, LIB.z), 44);
      return { post: dofTo(V(LIB.x, LIB.y + 2, LIB.z), 0.0004) };
    },
    // 17. Next morning, the librarian found the computer warm again, and a note.
    note(lt, s, t, lib) {
      const cam = libIn("morning"); L.note.visible = true; L.chair2.visible = true; const c = wordAt(s, "s15", /^note/i, 0.85), k = ease(clamp(lt / s.dur));
      if (lt < c - 0.1) { P(librarian, { pos: V(0.62, 0, -0.55), expr: lt > s.dur * 0.45 ? "surprised" : "look", look: [-0.5, -0.4], armA: [1.6, 0.5] });
        Wd.lines(MON().add(V(0, 0.32, 0)), t, clamp((lt - 0.5) / 0.4), "#ffb070");
        aim(cam, V(lerp(-1.45, -1.2, k), 1.5, lerp(1.85, 1.5, k)), V(0.45, 1.15, -0.8), 42); return { post: dofTo(MON(), 0.0012) }; }
      const np = L.note.position.clone(), u = ease(clamp((lt - c) / 0.8));
      aim(cam, np.clone().add(V(0.03, lerp(0.62, 0.42, u), lerp(0.42, 0.28, u))), np, 32);
      return { post: dofTo(np, 0.0024, 0.014), capY: H * 0.8 };
    },
    // 18. Saturday. Bring snacks.
    note2(lt, s, t, lib) {
      const c = wordAt(s, "s16", /^bring/i, 0.45);
      if (lt < c) { const cam = libIn("morning"); L.note.visible = true; const np = L.note.position.clone(), k = ease(clamp(lt / c));
        aim(cam, np.clone().add(V(0.02, lerp(0.42, 0.36, k), lerp(0.28, 0.22, k))), np, 30); return { post: dofTo(np, 0.0026, 0.014), capY: H * 0.8 }; }
      const cam = libIn("day"), k = ease(clamp((lt - c) / (s.dur - c))); L.chair2.visible = true; L.lamp.visible = false; lib.screenOn = 1; lib.glow = 0.5;
      L.screen.draw({ mode: "turbo", t: lt * 1.5, crt: 0.3 });
      seated(waltHi, { expr: "laugh", props: { B: "chips" }, armB: [0.6, 1.2], armA: [0.9, 1.5] }); seated(pipHi, { expr: "happy", armA: [0.9, 1.5], armB: [0.8, 1.5], bounce: Math.abs(Math.sin(lt * 7)) * 0.03 }, L.CHAIR2);
      P(librarian, { pos: V(1.45, 0, 0.85), expr: "smile", props: { A: "chips" }, armA: [0.6, 1.1], look: [-0.5, -0.2] });
      aim(cam, V(lerp(-1.25, -1.1, k), 1.5, lerp(-2.0, -1.8, k)), V(0.4, 1.0, 0.15), 46);
      return { post: dofTo(V(0.35, 1.1, 0.05), 0.0008) };
    },
    // 19. Who would you stay up all night playing games with? Comment below.
    ask(lt, s, t) {
      const cam = nightOut(), k = ease(clamp(lt / s.dur)); Wd.glow(flicker(t)); sils.walt.visible = sils.pip.visible = true;
      sils.walt.position.y = LIB.y + 1.42 + Math.abs(Math.sin(t * 5)) * 0.02; sils.pip.position.y = LIB.y + 1.22 + Math.abs(Math.sin(t * 6 + 1)) * 0.03;
      aim(cam, V(LIB.x + lerp(2.9, 4.2, k), LIB.y + lerp(1.75, 2.2, k), LIB.z + lerp(6.0, 10.5, k)), V(LIB.x + 1.4, LIB.y + 2.0, LIB.z), 40);
      return { post: dofTo(V(LIB.x + 2, LIB.y + 1.6, LIB.z), 0.0005), exposure: 1.2, fx: { vignette: 0.45 } };
    },
  };
  const CAPY = { hook: 0.74, locked: 0.74, blame: 0.78, sunrise: 0.8, ask: 0.76, cans: 0.74, window: 0.72, climb: 0.74, midnight: 0.76 };
  return Wd.makeRoute(SH, { CAPY });
}
