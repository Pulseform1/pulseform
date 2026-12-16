// CORE DIVE. Dig Deep (pulsebox/public/games/dig-deep.html) in a blocky world. Planet Gravelle is getting cold: its glowing
// heart, at the very core, has gone to sleep (How to play, line 282). Cold open on the planet cut in half like a fruit, the
// sleeping heart at the middle, a tiny drill pod at the top, and a DEPTH counter that rolls to 1,097 m as it dives.
// Gus (Gus_Digs) in his drill pod: Rusty Drill, Tin Hull (the level-0 names, lines 375 and 377). The cutaway: ten layers.
// He drills sideways and down but never up (line 284-285); coal, copper, Red Clay (NEW LAYER 2 OF 10), tin, iron. Cargo
// full (the Tiny Bin holds 8, line 393; "Cargo full! Fly home to sell.", line 2219) and the fuel goes red ("Low fuel! Head
// home soon.", line 2234, under 22% of the 30-litre Jerry Can). No drilling up: thrusters, straight up his own tunnel, the
// fuel 3, 2, 1. The base pad: "Cargo sold!" (8 ores). Base Camp: a better drill, a better hull. Trip after trip, deeper. Layer
// ten, The Core. Only the Star Drill (level 8: drillMax = level + 2 = 10, the core's rock and the heart are hardness 10, lines
// 393 and 524-531) cuts it. He touches the sleeping heart: it flashes, it hums, and wakes up (line 2493); warm light flows up
// through every layer to the frozen town, the snow melts, everyone cheers (line 2493). Twist: Gus is still 1,097 m down.
import * as THREE from "three";
import { createWorld, createSpace, BS, GY, NC, cx, ry, LAYERS, ORES, ORE } from "../../sets/gravelle.js";
import { makeAvatar, makePod, INK } from "./blocky.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, shake, rng } from "../../sets/kit.js";
import * as U from "./hud.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const C3 = (h) => new THREE.Color(h);
const LCOL = (L) => LAYERS[L].glow || "#" + C3(LAYERS[L].col).lerp(C3("#ffffff"), 0.4).getHexString();
// metres on the HUD: the game counts 2 m a row and 55 rows a layer (M_PER_ROW, LR: lines 336, 350), so 110 m a layer.
// The film's layers are 10 rows deep: 11 m a film row; in the core layer the heart's top is the game's 1,097 m.
const metres = (rowC) => (rowC < 90 ? rowC * 11 : 990 + (rowC - 90) * (107 / 8.6));
const layerName = (rowC) => (rowC < 0.3 ? "Surface · Base Camp" : `Layer ${Math.min(10, Math.floor(rowC / 10) + 1)}: ${LAYERS[Math.min(9, Math.floor(rowC / 10))].name}`);

export async function makeShots(renderer, tl) {
  renderer.localClippingEnabled = true;
  const Wd = createWorld(), Sp = createSpace();
  // the cast
  const gus = makeAvatar({ shirt: "#3a7cff", pants: "#2a3a5a", skin: "#ffcf9e", hat: "helmet", hatC: "#ffd23f", hat2: "#2a2a34", decal: "star", decalC: "#ffd23f" });
  const pod = makePod(gus); Wd.scene.add(pod.group);
  const pip = makeAvatar({ shirt: "#ff6ad5", pants: "#4a3a6a", skin: "#f2c09a", hair: "bangs", hairC: "#5a3a22", hat: "beanie", hatC: "#7a5aff", hat2: "#ffffff", scarf: "#ff4d4d", decal: "stripe", decalC: "#ffffff" });
  Wd.scene.add(pip.group);
  const FOLK = [
    { shirt: "#2fd06a", pants: "#2a3a5a", skin: "#c88a5a", hat: "beanie", hatC: "#ff8a3a", hat2: "#ffffff", scarf: "#3ec5ff", decal: "num", num: 3, decalC: "#ffffff" },
    { shirt: "#ffd23f", pants: "#5a4a3a", skin: "#ffd8b0", hair: "plain", hairC: "#2a2222", scarf: "#2fd06a", decal: "stripe", decalC: "#ff4d6d" },
    { shirt: "#a05aff", pants: "#2a2a34", skin: "#8a5a3a", hat: "cap", hatC: "#ff4d4d", hat2: "#ffffff", scarf: "#ffd23f", decal: "star", decalC: "#ffffff" },
    { shirt: "#ff8a3a", pants: "#3a3a4a", skin: "#ffcf9e", hat: "beanie", hatC: "#3e7cff", hat2: "#ffd23f", scarf: "#ff4d6d", decal: "none" },
    { shirt: "#3ec5c5", pants: "#4a2a3a", skin: "#e8b088", hair: "bangs", hairC: "#c8a050", scarf: "#a05aff", decal: "num", num: 9, decalC: "#ffd23f" },
    { shirt: "#ff4d6d", pants: "#2a3a5a", skin: "#a8724a", hat: "cap", hatC: "#2fd06a", hat2: "#ffffff", scarf: "#ffffff", decal: "stripe", decalC: "#ffd23f" },
  ].map((s) => { const a = makeAvatar(s); Wd.scene.add(a.group); return a; });
  const FPOS = [[-9.2, -4.0, 0.35], [-6.8, -4.6, 0.15], [-1.6, -4.3, 0.05], [1.6, -4.6, -0.1], [6.6, -3.6, -0.3], [9.0, -4.4, -0.35]];
  // a tiny pod for the planet hook
  const tinyPod = makePod(null); tinyPod.group.scale.setScalar(0.42); Sp.scene.add(tinyPod.group);
  celShade(Wd, { width: 0.0058 }); celShade(Sp, { width: 0.005 });
  const kit = makeKit(tl, { Wd, Sp }), { use, wordAt, draw, toScreen } = kit;
  const drawU = (f) => draw((g) => { g.save(); f(g); g.restore(); });
  const ts = (v) => { kit.cur.camera.updateMatrixWorld(); return toScreen(v); };

  // ------------------------------------------------------------------ cells, the pod in a cell, a trip
  const cellPos = (c, r) => V(cx(c), -(r + 1) * BS, -1);             // the pod standing in a cell (origin: the bottom of its tracks)
  const PADP = V(Wd.PADX, GY + 0.22, -1.05);
  // segs: { t0, t1, a: [c, r], b: [c, r], face, dig, fly } -> where the pod is, how far each dug block has gone
  const trip = (segs, lt) => { let s = segs[0]; for (const x of segs) if (lt >= x.t0) s = x;
    const k = clamp((lt - s.t0) / Math.max(0.001, s.t1 - s.t0)), kk = s.dig ? clamp((k - 0.3) / 0.7) : k, e = kk * kk * (3 - 2 * kk);
    const pa = s.pa || cellPos(...s.a), pb = s.pb || cellPos(...s.b), pos = pa.clone().lerp(pb, e);
    return { pos, face: s.face, k, s, drilling: s.dig && lt >= s.t0 && k < 1, thrust: s.fly && lt >= s.t0 && k < 1 ? 1 : s.hover ? 0.6 : 0,
      dug: (c, r) => { for (const x of segs) if (x.dig && x.b[0] === c && x.b[1] === r) return lt < x.t0 ? 1 : 1 - clamp((lt - x.t0) / ((x.t1 - x.t0) * 0.6)); return null; } }; };
  const DRILL_T = 0.36;
  // debris from a block being drilled (square chips in the layer colours) and the pod's thruster sparks
  const chips = (c, r, k, lt, n = 14, star = false) => { if (k <= 0 || k >= 1) return; const L = Math.min(9, Math.floor(r / 10)), cols = [LAYERS[L].col, LAYERS[L].c2, LAYERS[L].col].map((h) => C3(h).lerp(C3("#ffffff"), 0.08));
    for (let i = 0; i < n; i++) { const ph = (lt * 2.6 + hsh(i, c, r)) % 1, a = hsh(i, r, 3) * TAU, v = 1.2 + hsh(i, 9) * 1.8;
      Wd.P.chips.add(V(cx(c) + Math.cos(a) * v * ph, ry(r) + Math.sin(a) * v * ph * 0.7 + 0.6 * ph - 2.2 * ph * ph, 0.25 + hsh(i, 4) * 0.4), cols[i % 3]); }
    if (star) for (let i = 0; i < 18; i++) { const ph = (lt * 3.1 + hsh(i, 7)) % 1, a = hsh(i, 2) * TAU, v = 2 * ph; Wd.P.sparks.add(V(cx(c) + Math.cos(a) * v, ry(r) + 0.9 + Math.sin(a) * v, 0.5), C3(["#ffd23f", "#fff6b0", "#ff9a30"][i % 3]), 1.6); } };
  const flameSparks = (p, lt, k = 1, down = true) => { for (let i = 0; i < 26 * k; i++) { const ph = (lt * 3.4 + hsh(i, 5)) % 1; for (const z of [-0.26, 0.26]) Wd.P.sparks.add(V(p.x - 0.56 + (hsh(i, z) - 0.5) * 0.5 * ph, p.y - 0.3 - ph * 2.4 * (down ? 1 : -1), p.z + z + (hsh(i, 2) - 0.5) * 0.3), C3(["#ffd23f", "#ff8a20", "#fff4c0", "#80d8ff"][i % 4]), 1.4 * (1 - ph)); } };

  // the ores on trip one (the Tiny Bin holds 8): before the film's dig, (0,2) copper and (0,3) coal are already in the hold
  const T1 = [[1, 4, "Copper"], [0, 5, "Coal"], [0, 7, "Copper"], [0, 10, "Tin"], [0, 11, "Iron"], [0, 12, "Iron"]];
  T1.forEach(([c, r, n]) => Wd.setOre(c, r, ORE[n]));
  [[0, 6], [0, 8], [0, 9], [0, 4]].forEach(([c, r]) => Wd.setOre(c, r, 0));
  [[-2, 1, "Copper"], [-3, 2, "Coal"], [-5, 1, "Coal"], [-4, 3, "Copper"], [-6, 3, "Coal"], [-2, 4, "Coal"], [2, 2, "Copper"], [3, 1, "Coal"]].forEach(([c, r, n]) => Wd.setOre(c, r, ORE[n]));
  // a neutral fill on the pod in the core chamber (the heart's pink light is turned down there) so Gus keeps his own colours
  const podFill = new THREE.PointLight("#fff6ee", 0, 12, 1.4); Wd.scene.add(podFill);
  const coreFill = (k = 1) => { const p = pod.group.position; podFill.position.set(p.x + 1.2, p.y + 2.2, p.z + 4.5); podFill.intensity = 26 * k; Wd.heartLight.intensity *= 0.4; };
  const oreCol = (n) => ORES[ORE[n]].col === "#2c2c34" ? "#c8c8d8" : ORES[ORE[n]].hi;

  // ------------------------------------------------------------------ resets each frame
  const FOLKS = [pip, ...FOLK];
  const hideAll = () => { pod.group.visible = false; FOLKS.forEach((a) => (a.group.visible = false)); tinyPod.group.visible = false; };
  kit.onReset(() => { hideAll(); Wd.warm(0); Wd.setHeart(false, 0, 0); Wd.heart.visible = true; Wd.warmU.warmK.value = 0; Wd.warmU.warmY.value = 9999; Wd.crustFront.forEach((m) => (m.visible = true));
    Wd.scene.fog.near = 70; Wd.scene.fog.far = 260; Wd.P.chips.clear(); Wd.P.sparks.clear(); Wd.P.snow.clear(); Wd.tower.userData.sign.visible = true; Wd.shop.userData.sign.visible = true; podFill.intensity = 0; });
  const done = () => { Wd.P.chips.done(); Wd.P.sparks.done(); };
  const showPod = (o) => { pod.group.visible = true; pod.set(o); return pod; };
  const folk = (lt, f = () => ({})) => FOLK.forEach((a, i) => { const [x, z, r] = FPOS[i]; a.group.visible = true; a.pose({ pos: V(x, GY, z), ry: r, t: lt + i * 0.37, ...f(i) }); });
  const cheerO = (lt, i) => ({ expr: i % 2 ? "cheer" : "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.22, armL: [0.3, 2.6 + Math.sin(lt * 10 + i) * 0.25], armR: [0.3, 2.6 + Math.sin(lt * 9 + i) * 0.25], scarf: false });
  const coldO = (lt, i) => ({ expr: "cold", shiver: 1 });
  // the dug cells: the shaft down column 0 to row `deep`, the trip-one side pocket, and whatever a trip adds
  const dugFn = (deep, extra) => (c, r) => { if (extra) { const v = extra(c, r); if (v != null) return v; } if (c === 0 && r <= deep) return 0; if (c === 1 && r === 4 && deep >= 4) return 0; return 1; };
  const applyDug = (deep, extra, lt = 0) => { Wd.setDug(dugFn(deep, extra), 1, lt); Wd.crustFront[NC].visible = deep < 0 && !(extra && extra(0, 0) === 0); };
  const HUD1 = (o) => ({ fuel: [o.fuel, 30], hull: [30, 30], cargo: [o.cargo, 8], t: o.t, depth: o.depth, layer: o.layer, coins: o.coins });
  const R0 = (o = {}) => ({ fx: { vignette: 0.18, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY ?? H * 0.8, exposure: o.exposure, bloom: o.bloom });
  const flash = (k, col = "#ffffff") => k > 0 && draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });

  const SH = {
    // 1. Planet Gravelle is getting cold. Its glowing heart went to sleep. / About eleven hundred metres down.
    hook(lt, sh) {
      const cam = use(Sp), D = sh.dur, a2 = sh.L("h2"), sl = wordAt(sh, "h1", /^sleep/i, 0.5);
      // the camera: the whole planet, drifting in; on "eleven hundred" it dives down the shaft with the tiny pod to the heart
      const k1 = ease(clamp(lt / a2)), k2 = ease(clamp((lt - a2 + 0.2) / (D - a2 + 0.1)));
      const pos = V(lerp(0, 0, k1), lerp(2, 4.5, k1), lerp(98, 80, k1)).lerp(V(0, 3.6, 17), k2), look = V(0, lerp(1.5, 3, k1), 0).lerp(V(0, 2.4, 0), k2);
      aim(cam, pos, look, 36); Sp.planet.rotation.y = lerp(-0.42, -0.3, k1) * (1 - k2) + 0 * k2;
      const py = lerp(15.3, 2.75, ease(clamp((lt - a2 - 0.05) / (D - a2 - 0.15))));
      tinyPod.group.visible = true; tinyPod.set({ pos: V(0, py - 0.8 * 0.42, 0.0), face: "down", spin: lt * 3, thrust: 0 });
      Sp.planet.updateMatrixWorld(true); tinyPod.group.position.copy(Sp.planet.localToWorld(V(0, py - 0.36, -0.55))); tinyPod.group.rotation.y = Sp.planet.rotation.y;
      const hp = Sp.planet.localToWorld(V(2.2, 2.4, 1.2)); kit.zzz(hp, lt);
      const depth = 1097 * clamp((15.3 - py) / (15.3 - 2.75));
      drawU((g) => {
        if (lt < a2 - 0.05) { U.txt(g, "PLANET", W / 2, 230, 70, "#bfe4ff", { sw: 0.18 }); U.txt(g, "GRAVELLE", W / 2, 330, 140, "#ffffff", { sw: 0.18 });
          const ca = lt - wordAt(sh, "h1", /^cold/i, 0.3) + 0.1; if (ca > 0) { U.bigLabel(g, "BRRR...", W * 0.74, 560, ca, "#9adcff", 72, 0.12); } }
        else { const a = lt - a2 + 0.05; U.txt(g, "DEPTH", W / 2, 210, 56, "#f4e8d0", { font: U.BODY, weight: 900, stroke: U.INK, sw: 0.2 }); g.save(); g.translate(W / 2, 330); const s = U.popS(a, 0.2); g.scale(s, s); U.txt(g, `${U.fmt(depth)} m`, 0, 0, 170, depth > 1090 ? "#ff80e0" : "#ffffff", { sw: 0.18 }); g.restore(); }
      });
      return R0({ capY: H * 0.83, fx: { vignette: 0.3 } });
    },

    // 2. Meet Gus. One drill pod. One rusty drill. (the frozen town; Gus in his pod on the base pad, Pip shivering)
    town(lt, sh) {
      const cam = use(Wd), D = sh.dur, k = ease(clamp(lt / D)); Wd.focus(V(-3, 0, -3), 16); applyDug(-1);
      showPod({ pos: PADP, face: 1, t: lt, hull: 0, drill: 0, pilot: { expr: lt < wordAt(sh, "s1", /^rusty/i) ? "smile" : "grin", armL: [1.25, 0.12], armR: [0.2 + 2.4 * sm(0.0, 0.3, lt - wordAt(sh, "s1", /^one/i, 0.3)), 0.3] } });
      pip.group.visible = true; pip.pose({ pos: V(-1.9, GY, -1.0), ry: -0.45, expr: "cold", shiver: 1, t: lt });
      folk(lt, coldO);
      aim(cam, V(lerp(-2.9, -3.6, k), lerp(3.7, 3.3, k), lerp(16.5, 12.5, k)), V(lerp(-3.2, -3.7, k), lerp(2.7, 2.5, k), -1.4), 40);
      Wd.snowfall(V(-4, 0, -2), lt, 1, 700, 22);
      const g0 = ts(gus.headTop()), p0 = ts(pip.headTop()), ru = wordAt(sh, "s1", /^rusty/i), dt = ts(pod.tip());
      drawU((g) => { U.nameTag(g, g0[0], g0[1] - 10, "Gus_Digs", lt / 0.3); U.nameTag(g, p0[0], p0[1] - 10, "PipSqueak", (lt - 0.35) / 0.3);
        U.chat(g, p0[0] + 40, p0[1] - 130, "brrrrr", lt - 0.5, p0[0], p0[1] - 40, ru - 0.6);
        U.bigLabel(g, "RUSTY DRILL", clamp(dt[0] + 30, 300, 780), dt[1] + 150, lt - ru, "#ffd23f", 84, -0.06); });
      done(); return R0({ capY: H * 0.84 });
    },

    // 3. This is Dig Deep. Ten wild layers, all the way down. (a pull back to the whole cutaway, the ten layers named)
    slab(lt, sh) {
      const cam = use(Wd), D = sh.dur, tn = wordAt(sh, "s2", /^ten/i, 0.4), k = ease(clamp((lt - tn + 0.6) / 1.0)); Wd.focus(V(0, -100, 0), 120); applyDug(-1);
      Wd.scene.fog.near = 600; Wd.scene.fog.far = 1400;
      showPod({ pos: PADP, face: 1, t: lt, hull: 0, drill: 0, pilot: { expr: "grin" } }); pip.group.visible = true; pip.pose({ pos: V(-1.9, GY, -1.0), ry: -0.45, expr: "cold", shiver: 1, t: lt }); folk(lt, coldO);
      const near = [V(-4.2, 2.6, 15), V(-4.6, 1.4, -1.6)], far = [V(0, -123, 350), V(0, -123, 0)];
      aim(cam, near[0].clone().lerp(far[0], k), near[1].clone().lerp(far[1], k), 40);
      const ch = Wd.chatG = ts(gus.headTop());
      drawU((g) => {
        U.chat(g, clamp(ch[0] + 140, 300, 780), ch[1] - 120, "i got this", lt - 0.05, ch[0], ch[1] - 20, Math.max(0.3, tn - 0.55));
        U.logo(g, W / 2, 400, lt - wordAt(sh, "s2", /^dig/i, 0.2) + 0.1, 0.9 * (1 - sm(tn - 0.2, tn + 0.3, lt)) + 0.0001);
        // the ten layers, named as the camera pulls back
        if (k > 0.55) for (let L = 0; L < 10; L++) { const a = lt - (tn + 0.25 + L * 0.13); if (a < 0) continue; const p = ts(V(0, -(L * 10 + 5) * BS, 0));
          g.save(); g.globalAlpha = clamp(a / 0.1); const s = U.popS(a, 0.18); g.translate(W / 2, p[1]); g.scale(s, s); g.font = `400 46px ${U.DISP}`; const tw = g.measureText(LAYERS[L].name).width + 110;
          g.fillStyle = "#140c08"; U.rr(g, -tw / 2, -34, tw, 68, 34); g.fill(); g.lineWidth = 5; g.strokeStyle = LCOL(L); g.stroke();
          U.txt(g, String(L + 1), -tw / 2 + 36, 3, 40, LCOL(L), { stroke: null }); U.txt(g, LAYERS[L].name, 22, 3, 46, "#ffffff", { stroke: null }); g.restore(); }
      });
      done(); return R0({ capY: H * 0.86 });
    },

    // 4. You drill sideways, and down... but never up. (row 4: drill right into the copper, back, then down)
    dig(lt, sh) {
      const cam = use(Wd), D = sh.dur, sw = wordAt(sh, "s3", /^sideways/i, 0.2), dn = wordAt(sh, "s3", /^down/i, 0.45), nv = wordAt(sh, "s3", /^never/i, 0.7);
      const segs = [{ t0: -1, t1: sw - 0.25, a: [0, 4], b: [0, 4], face: 1 }, { t0: sw - 0.25, t1: sw - 0.25 + DRILL_T * 1.3, a: [0, 4], b: [1, 4], face: 1, dig: true },
        { t0: dn - 0.75, t1: dn - 0.35, a: [1, 4], b: [0, 4], face: -1 }, { t0: dn - 0.3, t1: dn - 0.3 + DRILL_T * 1.2, a: [0, 4], b: [0, 5], face: "down", dig: true }, { t0: D + 5, t1: D + 6, a: [0, 5], b: [0, 5], face: "down" }];
      const T = trip(segs, lt); Wd.focus(T.pos, 14);
      Wd.setDug((c, r) => { const v = T.dug(c, r); if (v != null) return v; if (c === 0 && r <= 4) return 0; return 1; }, 1, lt); Wd.crustFront[NC].visible = false;
      showPod({ pos: T.pos, face: T.face, spin: T.drilling ? lt * 6 : 0, t: lt, hull: 0, drill: 0, pilot: { expr: "determined" } });
      if (T.drilling) chips(...T.s.b, T.k, lt);
      const f = T.pos.clone().add(V(0.8, 1.2, 0)); aim(cam, f.clone().add(V(0.6, 1.4, 21)), f.clone().add(V(0.3, -0.9, 0)), 40);
      const cop = segs[1].t1, cargo = lt > cop ? 3 : 2, fuel = lerp(22, 19, clamp(lt / D)), rc = -T.pos.y / BS - 0.5;
      const pp = ts(V(cx(1), ry(4), 0.3));
      drawU((g) => { U.hud(g, HUD1({ fuel, cargo, t: lt, depth: metres(rc), layer: layerName(rc) }));
        U.orePop(g, clamp(pp[0] + 60, 260, 820), Math.max(pp[1] + 30, 700), "+ Copper", oreCol("Copper"), lt - cop);
        U.dpad(g, W / 2, H * 0.67, { r: lt > sw - 0.3 && lt < cop + 0.1, l: lt > dn - 0.75 && lt < dn - 0.35, d: lt > dn - 0.35 && lt < dn + 0.4 }, lt > nv - 0.05 ? lt - nv + 0.05 : 0, clamp(lt / 0.2)); });
      done(); return R0({ capY: H * 0.86 });
    },

    // 5. Coal! Copper! Red Clay! Tin! Iron! (straight down, a block per word; NEW LAYER 2 OF 10 on "Red Clay")
    ores(lt, sh) {
      const cam = use(Wd), D = sh.dur, w = (re, f) => wordAt(sh, "s4", re, f);
      const tCoal = w(/^coal/i, 0.05), tCop = w(/^copper/i, 0.25), tRed = w(/^red/i, 0.45), tTin = w(/^tin/i, 0.65), tIron = w(/^iron/i, 0.85);
      // the blocks: row 5 (coal) done on "Coal", 6 and 7 (copper) by "Copper", 8 and 9 before "Red", 10 (tin) on "Tin", 11 (iron) on "Iron"
      const fin = { 5: tCoal, 6: (tCoal + tCop) / 2, 7: tCop, 8: tCop + (tRed - tCop) * 0.45, 9: tRed - 0.04, 10: tTin, 11: tIron };
      const segs = []; let prev = [0, 4]; for (let r = 5; r <= 11; r++) { const t1 = fin[r], t0 = r === 5 ? Math.min(t1 - 0.3, -0.3) : Math.max(segs[segs.length - 1].t1, t1 - DRILL_T); segs.push({ t0, t1, a: prev, b: [0, r], face: "down", dig: true }); prev = [0, r]; }
      segs.push({ t0: tIron + 0.01, t1: D + 9, a: [0, 11], b: [0, 11], face: "down" });
      const T = trip(segs, lt); Wd.focus(T.pos, 14);
      Wd.setDug((c, r) => { const v = T.dug(c, r); if (v != null) return v; if (c === 0 && r <= 4) return 0; if (c === 1 && r === 4) return 0; return 1; }, 1, lt); Wd.crustFront[NC].visible = false;
      showPod({ pos: T.pos, face: "down", spin: T.drilling ? lt * 6 : 0, t: lt, hull: 0, drill: 0, pilot: { expr: lt > tRed ? "grin" : "determined" } });
      if (T.drilling) chips(...T.s.b, T.k, lt);
      const f = T.pos.clone().add(V(0, 1.0, 0)); aim(cam, f.clone().add(V(1.4, 1.2, 21)), f.clone().add(V(0.4, -1.6, 0)), 40);
      const got = [tCoal, tCop, tTin, tIron].filter((x) => lt >= x).length, cargo = 3 + got, fuel = lerp(19, 9, clamp(lt / D)), rc = -T.pos.y / BS - 0.5;
      const pops = [[tCoal, "+ Coal", "Coal", 5], [tCop, "+ Copper", "Copper", 7], [tTin, "+ Tin", "Tin", 10], [tIron, "+ Iron", "Iron", 11]];
      drawU((g) => { U.hud(g, HUD1({ fuel, cargo, t: lt, depth: metres(rc), layer: layerName(rc) }));
        pops.forEach(([t0, s, n, r], i) => { const p = ts(V(cx(0), ry(r) + 0.6, 0.3)); U.orePop(g, clamp(p[0] + (i % 2 ? 250 : -250), 200, 880), p[1] - 40, s, oreCol(n), lt - t0, 0.9); });
        U.layerBanner(g, 2, LAYERS[1].name, LCOL(1), LAYERS[1].desc, lt - tRed + 0.08, H * 0.68, 1.5); });
      done(); return R0({ capY: H * 0.87 });
    },

    // 6. Then: cargo full. And the fuel is blinking red. (row 12: iron, 8 / 8; the fuel bar red and blinking)
    full(lt, sh) {
      const cam = use(Wd), D = sh.dur, cf = wordAt(sh, "s5", /^cargo/i, 0.2), fu = wordAt(sh, "s5", /^fuel/i, 0.6);
      const segs = [{ t0: cf - 0.45, t1: cf + 0.05, a: [0, 11], b: [0, 12], face: "down", dig: true }, { t0: cf + 0.06, t1: D + 9, a: [0, 12], b: [0, 12], face: "down" }];
      if (lt < cf - 0.45) segs.unshift({ t0: -9, t1: cf - 0.46, a: [0, 11], b: [0, 11], face: "down" });
      const T = trip(segs, lt); Wd.focus(T.pos, 14);
      Wd.setDug((c, r) => { const v = T.dug(c, r); if (v != null) return v; if (c === 0 && r <= 11) return 0; if (c === 1 && r === 4) return 0; return 1; }, 1, lt); Wd.crustFront[NC].visible = false;
      const ex = lt < cf + 0.1 ? "determined" : lt < fu - 0.1 ? "shock" : "worried";
      showPod({ pos: T.pos, face: "down", spin: T.drilling ? lt * 6 : 0, t: lt, hull: 0, drill: 0, crate: lt > cf ? 1 + 0.12 * Math.max(0, Math.sin((lt - cf) * 30)) * Math.exp(-(lt - cf) * 4) : 1, pilot: { expr: ex, headX: lt > fu ? 0.15 : 0 } });
      if (T.drilling) chips(...T.s.b, T.k, lt);
      const kz = ease(clamp((lt - cf) / 1.2)), hc = gus.headC(); aim(cam, hc.clone().add(V(lerp(1.4, 0.9, kz), lerp(0.6, 0.35, kz), lerp(15, 12, kz))), hc.clone().add(V(lerp(0.4, 0.2, kz), lerp(-0.7, -0.8, kz), 0)), 40);
      const cargo = lt >= cf ? 8 : 7, fuel = lt < fu - 0.3 ? lerp(9, 7, clamp(lt / fu)) : 6, rc = -T.pos.y / BS - 0.5, hp = ts(gus.headTop());
      drawU((g) => { U.hud(g, HUD1({ fuel, cargo, t: lt, depth: metres(rc), layer: layerName(rc) }));
        U.orePop(g, 850, H * 0.6, "+ Iron", oreCol("Iron"), lt - cf, 0.8);
        U.toast(g, "Cargo full! Fly home to sell.", "#ff9ae0", lt - cf - 0.05, H * 0.755, fu - cf - 0.1, 54);
        U.toast(g, "Low fuel! Head home soon.", "#ff6a4a", lt - fu + 0.15, H * 0.755, 9, 56);
        U.chat(g, clamp(hp[0] - 330, 170, 800), Math.max(hp[1] + 60, 600), "uh oh", lt - fu - 0.3, hp[0] - 150, hp[1] + 120, 9); });
      done(); return R0({ capY: H * 0.87 });
    },

    // 7. No drilling up. So: thrusters! Up his own tunnel! / Three... two... one... (thrusters, all the way up the shaft)
    fly(lt, sh) {
      const cam = use(Wd), D = sh.dur, th = wordAt(sh, "s6", /^thrusters/i, 0.45), s7 = sh.L("s7");
      const w3 = wordAt(sh, "s7", /^three/i, 0.1), w2 = wordAt(sh, "s7", /^two/i, 0.45), w1 = wordAt(sh, "s7", /^one/i, 0.8);
      const yA = cellPos(0, 12).y, yB = GY + 0.3, kf = clamp((lt - th + 0.25) / (D - th + 0.25)), e = kf < 0.12 ? (kf / 0.12) * (kf / 0.12) * 0.12 * 0.5 : 0.06 + (kf - 0.12) / 0.88 * 0.94;
      const p = V(0, lerp(yA, yB, e), -1), flying = lt > th - 0.25; Wd.focus(p, 16);
      applyDug(12, null, lt); Wd.crustFront[NC].visible = false;
      showPod({ pos: p, face: 1, t: lt, hull: 0, drill: 0, thrust: flying ? 1 : 0, tilt: flying ? Math.sin(lt * 7) * 0.03 : 0, pilot: { expr: lt < th - 0.3 ? "worried" : lt < w3 ? "determined" : "worried", armL: [1.6, 0.12], armR: [1.6, 0.12] } });
      if (flying) flameSparks(p, lt);
      const look = p.clone().add(V(0.3, 1.2, 0)); aim(cam, look.clone().add(V(0.8, lerp(-2.6, -1.2, kf), 13.5)), look.clone().add(V(0.2, 0.6, 0)), 42); if (flying) shake(cam, 0.03, lt);
      const fuel = lt < w3 ? lerp(6, 4, clamp(lt / w3)) : lt < w2 ? 3 : lt < w1 ? 2 : 1, rc = Math.max(0, -p.y / BS - 0.5);
      drawU((g) => { U.hud(g, HUD1({ fuel, cargo: 8, t: lt, depth: metres(rc), layer: layerName(rc) }));
        if (lt < th - 0.1) { const pp = ts(p.clone().add(V(0, 0.2, 0))); }
        U.bigLabel(g, "THRUSTERS!", W / 2, H * 0.745, lt - th, "#ffd23f", 120, -0.05, Math.min(s7 + 0.05, w3 - 0.09) - th);
        [[w3, "3"], [w2, "2"], [w1, "1"]].forEach(([t0, s], i) => { const a = lt - t0 + 0.05, nx = [w2, w1, 99][i]; if (a > 0 && lt < nx - 0.05) U.bigLabel(g, `FUEL ${s}`, W / 2, H * 0.745, a, i === 2 ? "#ff5a4a" : "#ffb020", 140, 0.04 * (i - 1)); }); });
      done(); return R0({ capY: H * 0.86 });
    },

    // 8. Base pad! With one drop of fuel left. (out of the hole, over, down onto the pad; "TOO CLOSE")
    pad(lt, sh) {
      const cam = use(Wd), D = sh.dur, bp = wordAt(sh, "s8", /^base/i, 0.1); Wd.focus(V(-2.5, 0, -1), 14);
      applyDug(12, null, lt); Wd.crustFront[NC].visible = false;
      const k = clamp(lt / 0.9), e = k * k * (3 - 2 * k), x = lerp(0, PADP.x, e), y = (lt < 0.9 ? lerp(GY + 0.3, PADP.y, e) + Math.sin(e * Math.PI) * 1.6 : PADP.y);
      const land = lt > 0.9, bounce = land ? Math.exp(-(lt - 0.9) * 7) * Math.abs(Math.sin((lt - 0.9) * 16)) * 0.12 : 0;
      showPod({ pos: V(x, y + bounce, PADP.z), face: -1, t: lt, hull: 0, drill: 0, thrust: lt < 0.85 ? 0.8 : 0, pilot: { expr: land ? (lt > 1.4 ? "happy" : "shock") : "worried", armL: land && lt > 1.3 ? [0.2, 2.6] : [1.25, 0.12], armR: land && lt > 1.3 ? [0.2, 2.6] : [1.25, 0.12] } });
      if (lt < 0.85) flameSparks(V(x, y, PADP.z), lt, 0.7);
      pip.group.visible = true; pip.pose({ pos: V(-1.9, GY, -1.0), ry: lerp(0.3, -0.5, e), expr: land ? "shock" : "cold", shiver: land ? 0 : 1, t: lt, armL: land ? [0.2, 1.4] : undefined, armR: land ? [0.2, 1.4] : undefined }); folk(lt, coldO);
      Wd.snowfall(V(-4, 0, -2), lt + 3, 1, 700, 22);
      aim(cam, V(-3.0, 3.1, 15.5), V(-3.5, 1.3, -1.2), 40);
      const hp = ts(gus.headTop());
      drawU((g) => { U.hud(g, HUD1({ fuel: 1, cargo: 8, t: lt, depth: 0, layer: layerName(0) }));
        U.bigLabel(g, "BASE PAD!", W / 2, H * 0.69, lt - bp - 0.02, "#5ee07a", 110, -0.05);
        U.chat(g, clamp(hp[0] + 300, 330, 800), Math.max(hp[1] + 20, 660), "TOO CLOSE", lt - 1.15, hp[0] + 60, hp[1] + 60, 9); });
      done(); return R0({ capY: H * 0.85 });
    },

    // 9. Sell your ore. Buy a better drill, and a better hull. (the tally, then Base Camp: Steel Drill, Iron Hull)
    shop(lt, sh) {
      const cam = use(Wd), D = sh.dur, by = wordAt(sh, "s9", /^buy/i, 0.4), dr = wordAt(sh, "s9", /^drill/i, 0.65), hu = wordAt(sh, "s9", /^hull/i, 0.95);
      Wd.focus(V(-3, 0, -1), 14); applyDug(12, null, lt); Wd.crustFront[NC].visible = false;
      const up = (lt > dr ? 1 : 0), uh = lt > hu ? 1 : 0;
      showPod({ pos: PADP, face: -1, t: lt, hull: uh, drill: up, crate: 1, pilot: { expr: lt < by - 0.2 ? "happy" : "grin" } });
      pip.group.visible = true; pip.pose({ pos: V(-1.9, GY, -1.0), ry: -0.5, expr: "smile", shiver: 1, t: lt }); folk(lt, coldO);
      aim(cam, V(-4.9, 3.0, 9.4), V(-5.0, 2.9, -1.1), 40); Wd.snowfall(V(-4, 0, -2), lt + 6, 0.7, 500, 20);
      const rows = [["Coal", 2], ["Copper", 3], ["Tin", 1], ["Iron", 2]].map(([n, c]) => ({ name: n, n: c, v: ORES[ORE[n]].v * c, col: ORES[ORE[n]].col === "#2c2c34" ? "#4a4a58" : ORES[ORE[n]].col, gem: false }));
      drawU((g) => {
        if (lt < by - 0.12) U.sellPanel(g, rows, lt + 0.05, 150, 0.2);
        else U.shopPanel(g, [{ title: "Drill", lv: up ? "Steel Drill" : "Rusty Drill", level: up, max: 8, cost: 120, bought: up }, { title: "Hull", lv: uh ? "Iron Hull" : "Tin Hull", level: uh, max: 8, cost: 150, bought: uh }], lt - by + 0.12, 170);
      });
      done(); return R0({ capY: H * 0.88 });
    },

    // 10. Trip after trip. Deeper. And deeper. (down the long shaft, layer after layer; the pod gets new hulls and drills)
    deeper(lt, sh) {
      const cam = use(Wd), D = sh.dur, k = clamp(lt / D), rc = lerp(22, 88, ease(k) * 0.3 + k * 0.7), L = Math.floor(rc / 10);
      const p = V(0, -(rc + 0.5) * BS, -1); Wd.focus(p, 16); applyDug(Math.ceil(rc) + 0, null, lt); Wd.crustFront[NC].visible = false;
      const lv = Math.min(7, Math.max(1, L - 1));
      showPod({ pos: p, face: "down", spin: lt * 7, t: lt, hull: lv, drill: lv, pilot: { expr: "determined" } });
      Wd.setDug((c, r) => (c === 0 && r <= Math.floor(rc) ? 0 : c === 0 && r === Math.floor(rc) + 1 ? 1 - (rc % 1) : c === 1 && r === 4 ? 0 : 1), 1, lt);
      chips(0, Math.floor(rc) + 1, rc % 1, lt, 10);
      aim(cam, p.clone().add(V(2.2, 3.0, 17)), p.clone().add(V(0.4, 0.2, 0)), 44);
      drawU((g) => { U.hud(g, { depth: metres(rc), layer: layerName(rc), bars: false, t: lt });
        // each layer's name flicks up as the pod enters it
        for (let l = 2; l <= 8; l++) { const tIn = (l * 10 - 22) / 66 * D * 0.93; const a = lt - tIn; if (a >= 0 && (l === 8 || lt < (((l + 1) * 10 - 22) / 66 * D * 0.93))) U.bigLabel(g, LAYERS[l].name.toUpperCase(), W / 2, H * 0.68, a, l === 2 ? "#eef1f8" : LCOL(l), 96, -0.04 + (l % 2) * 0.08); } });
      done(); return R0({ capY: H * 0.86 });
    },

    // 11. Layer ten. The Core. (the pod breaks into the core chamber: the giant sleeping heart)
    corelayer(lt, sh) {
      const cam = use(Wd), D = sh.dur, ch = clamp(lt / D);
      // the pod drills rows 90 and 91 and drops into the chamber (row 92)
      const rc = lt < 0.5 ? lerp(89, 91, lt / 0.5) : lerp(91, 92.4, eo((lt - 0.5) / 0.6));
      const p = V(0, -(rc + 0.5) * BS, -1); Wd.focus(V(0, -190, 0), 20);
      Wd.setDug((c, r) => (c === 0 && r <= Math.floor(Math.min(rc, 91)) ? 0 : c === 0 && r === Math.floor(rc) + 1 && r <= 91 ? 1 - (rc % 1) : 1), 1, lt); Wd.crustFront[NC].visible = false;
      showPod({ pos: p, face: "down", spin: lt * 7, t: lt, hull: 8, drill: 8, pilot: { expr: lt > 0.6 ? "shock" : "determined" } });
      if (rc < 91.9) chips(0, Math.floor(rc) + 1, rc % 1, lt, 12, true);
      Wd.setHeart(false, 0.2, lt); const hc = V(0, -193.5, -1);
      const kk = ease(ch); aim(cam, V(lerp(0.2, 0.6, kk), lerp(-183, -188.4, kk), lerp(20, 27, kk)), V(0, lerp(-184.5, -190.0, kk), -1), 44);
      kit.zzz(hc.clone().add(V(2.6, 2.4, 1)), lt);
      drawU((g) => { U.layerBanner(g, 10, LAYERS[9].name, LCOL(9), LAYERS[9].desc, lt - 0.12, H * 0.17, D + 1); });
      coreFill(0.8); done(); return R0({ capY: H * 0.86, bloom: { strength: 0.6 } });
    },

    // 12. Only a Star Drill can cut rock this deep. (the gold Star Drill, the white Core Hull, Gus set)
    stardrill(lt, sh) {
      const cam = use(Wd), D = sh.dur, sd = wordAt(sh, "s12", /^star/i, 0.3); Wd.focus(V(0, -188, 0), 14);
      Wd.setDug((c, r) => (c === 0 && r <= 91 ? 0 : 1), 1, lt); Wd.crustFront[NC].visible = false; Wd.setHeart(false, 0.2, lt);
      const p = V(0, -191.0 + 0.4 * Math.sin(lt * 2.4) * 0.3 + 1.4 * (1 - eo(lt / 0.6)), -1);
      showPod({ pos: p, face: "down", spin: lt * 5, t: lt, hull: 8, drill: 8, pilot: { expr: lt > sd ? "determined" : "smile" } });
      const tip = pod.tip(), k = ease(clamp(lt / D)); aim(cam, p.clone().add(V(lerp(2.6, 2.0, k), lerp(1.4, 1.6, k), lerp(13.5, 12.0, k))), p.clone().add(V(0.1, lerp(0.5, 0.4, k), 0)), 40);
      for (let i = 0; i < 10; i++) { const ph = (lt * 1.2 + i / 10) % 1, a = i * 2.4; Wd.P.sparks.add(tip.clone().add(V(Math.cos(a) * 0.5 * ph, -0.2 + Math.sin(a) * 0.5 * ph, 0.4)), C3("#fff6b0"), 1.2 * Math.sin(ph * Math.PI)); }
      const tp = ts(tip);
      drawU((g) => { U.bigLabel(g, "STAR DRILL", W / 2, H * 0.17, lt - sd + 0.05, "#ffd23f", 130, -0.05);
        if (lt > sd) U.txt(g, "Drill level 8 of 8", W / 2, H * 0.17 + 112, 50, "#ffffff", { font: U.BODY, weight: 900, sw: 0.2 }); });
      coreFill(1); done(); return R0({ capY: H * 0.84, bloom: { strength: 0.6 } });
    },

    // 13. Gus touched the sleeping heart. (slow motion: the drill comes down onto the gem)
    touch(lt, sh) {
      const cam = use(Wd), D = sh.dur, k = clamp(lt / D); Wd.focus(V(0, -192, 0), 12);
      Wd.setDug((c, r) => (c === 0 && r <= 91 ? 0 : 1), 1, lt); Wd.crustFront[NC].visible = false; Wd.setHeart(false, 0.25 + k * 0.4, lt);
      const p = V(0, lerp(-190.2, -191.05, eo(k)), -1);
      showPod({ pos: p, face: "down", spin: lt * 1.2, t: lt, hull: 8, drill: 8, thrust: 0.25, pilot: { expr: "determined" } });
      aim(cam, V(lerp(2.6, 1.8, k), lerp(-190.6, -191.0, k), lerp(16.5, 14.5, k)), V(0, -191.6, -1), 40);
      if (k > 0.75) for (let i = 0; i < 26; i++) { const ph = (lt * 0.8 + hsh(i)) % 1, a = hsh(i, 2) * TAU; Wd.P.sparks.add(V(Math.cos(a) * 1.4 * ph, -191.2 + Math.abs(Math.sin(a)) * 1.0 * ph, -0.2), C3(["#ffd23f", "#ff9ae0", "#ffffff"][i % 3]), 1.6 * (1 - ph)); }
      kit.zzz(V(2.2, -190.6, 0), lt * 0.5);
      coreFill(1); done(); return R0({ capY: H * 0.84, bloom: { strength: 0.6 }, fx: { vignette: 0.35 } });
    },

    // 14. It flashed. It hummed... (a white flash, the gem shudders and glows)
    hum(lt, sh) {
      const cam = use(Wd), D = sh.dur, fl = wordAt(sh, "s14", /^flashed/i, 0.2), hm = wordAt(sh, "s14", /^hummed/i, 0.6); Wd.focus(V(0, -192, 0), 14);
      Wd.setDug((c, r) => (c === 0 && r <= 91 ? 0 : 1), 1, lt); Wd.crustFront[NC].visible = false;
      const glow = sm(fl - 0.1, fl + 0.2, lt) * (0.6 + 0.4 * Math.abs(Math.sin(lt * 14))); Wd.setHeart(false, glow, lt);
      showPod({ pos: V(0, -191.05, -1), face: "down", spin: 0, t: lt, hull: 8, drill: 8, pilot: { expr: lt > fl ? "shock" : "determined" } });
      aim(cam, V(0.4, -191.3, 16.5), V(0, -192.2, -1), 42); if (lt > hm - 0.1) shake(cam, 0.07 * (0.5 + 0.5 * Math.sin(lt * 30)), lt);
      flash(1 - (lt - fl + 0.05) / 0.35);
      drawU((g) => { U.bigLabel(g, "FLASH!", W * 0.3, H * 0.14, lt - fl, "#ffffff", 104, -0.12, hm - fl - 0.05); U.bigLabel(g, "HMMMMM...", W * 0.6, H * 0.14, lt - hm + 0.05, "#ff9ae0", 104, 0.06); });
      coreFill(1); done(); return R0({ capY: H * 0.84, bloom: { strength: 0.6 } });
    },

    // 15. And woke up! (the face opens: happy eyes, a smile, light rays: "You woke the core!")
    wake(lt, sh) {
      const cam = use(Wd), D = sh.dur, wk = wordAt(sh, "s15", /^woke/i, 0.4) - 0.1; Wd.focus(V(0, -192, 0), 14);
      Wd.setDug((c, r) => (c === 0 && r <= 91 ? 0 : 1), 1, lt); Wd.crustFront[NC].visible = false;
      const aw = lt > wk; Wd.setHeart(aw, aw ? 1 : 0.6, lt);
      showPod({ pos: V(0, -191.05 + (aw ? Math.min(0.5, (lt - wk) * 3) : 0), -1), face: "down", spin: 0, t: lt, hull: 8, drill: 8, pilot: { expr: aw ? "cheer" : "shock", armL: aw ? [0.3, 2.6] : [1.25, 0.12], armR: aw ? [0.3, 2.6] : [1.25, 0.12] } });
      aim(cam, V(0.3, -190.1, 14 - (aw ? Math.min(0.8, (lt - wk) * 2) : 0)), V(0, -191.1, -1), 44);
      flash(aw ? 1 - (lt - wk) / 0.3 : 0, "#ffe0f6");
      drawU((g) => { if (aw) { g.save(); const s = U.popS(lt - wk, 0.22); g.translate(W / 2, H * 0.16); g.scale(s, s); g.rotate(-0.04); U.txt(g, "You woke", 0, -70, 110, "#ff80e0", { stroke: "#6a1a5a", sw: 0.2 }); U.txt(g, "the core!", 0, 60, 120, "#ff80e0", { stroke: "#6a1a5a", sw: 0.2 }); g.restore(); } });
      // confetti everywhere except over Gus (keeps his face clear)
      if (aw) { const gh = ts(gus.headC()); draw((g) => { g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(gh[0] - 190, gh[1] - 190, 380, 400); g.clip("evenodd"); }); kit.confetti(lt - wk, 1); draw((g) => g.restore()); }
      coreFill(1.5); done(); return R0({ capY: H * 0.84, bloom: { strength: 0.4 } });
    },

    // 16. Warm light flowed up through every layer... (up the shaft, a warm wave climbing the layers ahead of the camera)
    rise(lt, sh) {
      const cam = use(Wd), D = sh.dur, k = clamp(lt / D), e = k * k * (3 - 2 * k) * 0.5 + k * 0.5, yw = lerp(-188, 6, e);
      Wd.setDug((c, r) => (c === 0 && r <= 91 ? 0 : c === 1 && r === 4 ? 0 : 1), 1, lt); Wd.crustFront[NC].visible = false; Wd.setHeart(true, 1, lt);
      Wd.warmU.warmK.value = 1; Wd.warmU.warmY.value = yw; Wd.focus(V(0, yw, 0), 26);
      aim(cam, V(3.5, yw - 9, 30), V(0, yw - 3, -1), 46);
      const rc = Math.max(0, -yw / BS);
      // the light itself: a column of warm sparks rising up the shaft
      for (let i = 0; i < 160; i++) { const ph = hsh(i, 3), y = yw - ph * 18 - ((lt * 9 + hsh(i) * 18) % 18) * 0.2; Wd.P.sparks.add(V((hsh(i, 1) - 0.5) * 1.6, y, -1 + (hsh(i, 2) - 0.5) * 1.2), C3(["#ffd23f", "#ff9ae0", "#ffb070", "#ffffff"][i % 4]), 1.8 * (1 - ph)); }
      drawU((g) => { U.hud(g, { depth: metres(rc), layer: layerName(rc), bars: false, t: lt }); });
      done(); return R0({ capY: H * 0.84, bloom: { strength: 0.7 } });
    },

    // 17. all the way to the frozen town. (the light bursts out of the hole; the snow melts away; the snowman too)
    thaw(lt, sh) {
      const cam = use(Wd), D = sh.dur, k = sm(0.25, D, lt); Wd.focus(V(-2, 0, -3), 22);
      applyDug(91, null, lt); Wd.crustFront[NC].visible = false; Wd.warm(k, lt); Wd.warmU.warmK.value = 1 - k * 0.6; Wd.warmU.warmY.value = 8;
      showPod({ pos: V(0, -198, -1), face: 1, t: lt });
      pod.group.visible = false;
      pip.group.visible = true; pip.pose({ pos: V(-1.9, GY, -1.0), ry: 0.5, expr: k > 0.5 ? "shock" : "cold", shiver: k > 0.4 ? 0 : 1, t: lt, armL: k > 0.5 ? [0.3, 1.2] : undefined, armR: k > 0.5 ? [0.3, 1.2] : undefined, scarf: true });
      folk(lt, (i) => (k > 0.45 + i * 0.05 ? { expr: "shock", armL: [0.3, 1.3], armR: [0.3, 1.3] } : coldO(lt, i)));
      Wd.snowfall(V(-1, 0, -3), lt + 9, 1 - k * 1.6, 700, 24);
      const kc = ease(clamp(lt / D)); aim(cam, V(lerp(0.6, 1.6, kc), lerp(5.2, 4.2, kc), lerp(18, 15.5, kc)), V(0.8, 1.8, -5), 42);
      // the light out of the shaft: a burst of warm sparks and a soft beam
      for (let i = 0; i < 220; i++) { const ph = (lt * 0.9 + hsh(i)) % 1, a = hsh(i, 1) * TAU, r = ph * 6 * (0.3 + hsh(i, 2)); Wd.P.sparks.add(V(Math.cos(a) * r * 0.6, GY + ph * 9 * hsh(i, 4) + 0.2, -1 + Math.sin(a) * r * 0.3), C3(["#ffd23f", "#ff9ae0", "#ffb070", "#ffffff"][i % 4]), 1.6 * (1 - ph) * (1 - k * 0.6)); }
      drawU((g) => { U.bigLabel(g, "+ WARM", W * 0.7, H * 0.35, lt - 0.7, "#ffb040", 96, 0.08); });
      done(); return R0({ capY: H * 0.84, bloom: { strength: 0.55 } });
    },

    // 18. And everyone cheered for Gus! (summer: scarves off, flowers, the snowman a puddle; Pip: "IT'S WARM!!")
    cheer(lt, sh) {
      const cam = use(Wd), D = sh.dur; Wd.focus(V(-2, 0, -3), 22);
      applyDug(91, null, lt); Wd.crustFront[NC].visible = false; Wd.warm(1, lt); Wd.warmU.warmK.value = 0.4; Wd.warmU.warmY.value = 8;
      pip.group.visible = true; pip.pose({ pos: V(-1.9, GY, -1.0), ry: 0.2, t: lt, ...cheerO(lt, 1), scarf: lt < 0.3 });
      folk(lt, (i) => cheerO(lt, i));
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(-1.4, -1.8, k), lerp(2.4, 2.2, k), lerp(10.5, 9.4, k)), V(-1.6, 1.6, -2.6), 42);
      kit.confetti(lt + 0.5, 1);
      const p0 = ts(pip.headTop());
      drawU((g) => { U.chat(g, clamp(p0[0] + 150, 320, 760), p0[1] - 120, "IT'S WARM!!", lt - 0.25, p0[0], p0[1] - 30, 9); });
      return R0({ capY: H * 0.84 });
    },

    // 19. Who is still eleven hundred metres down. (back at the bottom: Gus and the smiling heart. "anyone got fuel?")
    twist(lt, sh) {
      const cam = use(Wd), D = sh.dur; Wd.focus(V(0, -192, 0), 14);
      Wd.setDug((c, r) => (c === 0 && r <= 91 ? 0 : 1), 1, lt); Wd.crustFront[NC].visible = false; Wd.setHeart(true, 0.7, lt);
      showPod({ pos: V(0, -191.05, -1), face: 1, t: lt, hull: 8, drill: 8, pilot: { expr: lt > 0.9 ? "worried" : "smile", headX: -0.15, look: 0.2 } });
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(0.5, 0.8, k), lerp(-190.9, -190.8, k), lerp(11.8, 11.0, k)), V(0.7, -191.7, -1), 42);
      const hp = ts(gus.headTop());
      drawU((g) => { U.hud(g, { bars: false, t: lt, depth: 1097 });
        U.chat(g, clamp(hp[0] + 300, 300, 770), hp[1] - 50, "uh... anyone got fuel?", lt - 0.75, hp[0] + 80, hp[1] + 40, 9, 42); });
      coreFill(1); done(); return R0({ capY: H * 0.86, bloom: { strength: 0.6 } });
    },
  };
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => f(lt, sh, t); }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "DIG TO THE CORE.", chips: [["DIG DEEP", "#ffd23f"]], tFree: a.t + 0.05, genres: [wt(a, /^dig/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 96 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => ({ town: 0.25, thaw: 0.2 }[sh.id] || 0);
  return route;
}
