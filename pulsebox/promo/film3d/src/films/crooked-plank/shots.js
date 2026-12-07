// THE CROOKED PLANK. A builder nails a crooked plank across every wall of the king's timber castle. The king laughs:
// square walls are the strongest walls in the world. The builder is thrown out, crooked planks and all, and builds his
// own little fort on the hill out of nothing but triangles; the court laughs even harder. Then one morning the
// catapults come. The first boulder hits a square wall and the whole wall racks over and folds flat; then the next,
// and the next. Up on the hill a boulder bounces off the little fort, which doesn't even wobble. Why: push on a square
// and it leans into a diamond; a triangle can't change its shape, not unless a whole side breaks. That night the king
// moves into the little fort. And the builder goes back to work, nailing a crooked plank across every wall (the last
// shot is the first shot: the film loops). End card: Siegeworks on Pulsebox, where unbraced frames fold too.
// Drawn people (paperfolk.js, big heads, the reference look) in a real 3D world (timberkeep.js).
import * as THREE from "three";
import { createKeep, createHall, HILL, GATE, EXPL, FIELD } from "../../sets/timberkeep.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade, paintedSky } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);

// ------------------------------------------------------------------ the cast: big round heads, short legs
const BIG = { shadeHead: true };
const BRAM = { ...BIG, h: 1.22, headR: 0.29, bw: 0.5, bh: 0.48, top: "#efe4cc", bottom: "#6a4a32", split: 0.3, pattern: "vest", patC: "#2f7a78", belt: "#4a3020", kerchief: "#c8323a",
  hat: "cap", hatC: "#8a6a44", hair: "tuft", hairC: "#5a3a22", brows: "#2a2222" };
const KING = { ...BIG, h: 1.46, headR: 0.31, bw: 0.66, bh: 0.86, top: "#25306a", bottom: "#25306a", split: 0, pattern: "chevron", hat: "crown", hair: "sides", hairC: "#2a2222", mustache: "#2a2220", brows: "#2a2222" };
const GUARD = (i, enemy = false) => ({ ...BIG, h: 1.24 + (i % 3) * 0.03, headR: 0.28, bw: 0.5, bh: 0.5, top: "#a0a6b0", pattern: "scales", tabard: enemy ? "#2a4a8a" : "#b8202e", bottom: enemy ? "#3a3a46" : "#5a2a2a", split: 0.22,
  hat: "helmet", plume: enemy ? "#2a6ad8" : "#d8283a", brows: "#2a2222", mustache: i % 3 === 1 ? "#4a3226" : null });
const ROBES = ["#2f6a4a", "#7a2a4a", "#c8963a", "#4a3a7a", "#a84a2a", "#2a5a7a", "#6a2a2a", "#3a6a6a"];
const COURT = (i) => ({ ...BIG, h: 1.3 + (i % 3) * 0.04, headR: 0.28, bw: 0.52 + (i % 2) * 0.06, bh: 0.7, top: ROBES[i % ROBES.length], bottom: ROBES[i % ROBES.length], split: 0, pattern: i % 2 ? "buttons" : "vest", patC: i % 2 ? "#f0e0a0" : "#f2ece0", belt: "#e8c35a",
  hat: ["none", "cap", "none", "boater", "none", "bowler", "none", "cap"][i % 8], hatC: ["#000", "#3a2a4a", "#000", "#e6cf8a", "#000", "#2a2a30", "#000", "#5a2a2a"][i % 8], band: "#8a2a2e",
  hair: ["bun", "tuft", "bun", "none", "sides", "none", "bun", "tuft"][i % 8], hairC: "#2a2222", mustache: [null, "#3a2a22", null, "#6a6a6a", "#3a2a22", null, "#2a2222", null][i % 8], brows: "#2a2222", old: i % 4 === 3 });

export async function makeShots(renderer, tl) {
  const K = await createKeep(renderer), Hl = await createHall(renderer);
  Hl.sunDir = V(-14, 16, 6).normalize();
  // cel-shaded world: toon bands, ink outlines, soft low-detail colour, a painted sky
  celShade(K); celShade(Hl, { bias: 6.0 });
  // the wood textures are weathered grey and got their warmth from the sky light, which toon shading doesn't use: warm them
  for (const [k, c] of [["beam", 0xf0b070], ["board", 0xe8a868], ["fresh", 0xffd8a0], ["dark", 0xb07850], ["slate", 0xe07858]]) { const t = K.M[k].userData.toon; if (t) t.color.set(c); }
  const amb = new THREE.AmbientLight(0xffffff, 1.0); K.scene.add(amb); Hl.scene.add(new THREE.AmbientLight(0xffe8d0, 1.1));
  const skyCache = {}, setMood0 = K.setMood;
  K.setMood = (m, o = {}) => { setMood0(m, o); const d = K.sunDir.clone().applyEuler(new THREE.Euler(0, -(o.rot ?? 0), 0)), az = Math.atan2(d.z, d.x), el = Math.asin(d.y);
    const key = m + az.toFixed(2); K.scene.background = skyCache[key] ||= paintedSky(m, { az, el }); K.scene.backgroundIntensity = 1;
    amb.color.set(m === "night" ? 0x6a7ab0 : 0xfff4e8); amb.intensity = m === "night" ? 0.45 : 0.62; K.sun.intensity *= 0.42; K.hemi.intensity *= 0.6; };
  const kit = makeKit(tl, { K, Hl }), { P, use, wordAt, dofTo, head, mk } = kit;
  const at = K.at;
  const bram = mk(BRAM, { res: 1.6 }), king = mk(KING, { res: 1.6 }), bramHi = mk(BRAM, { res: 3 }), kingHi = mk(KING, { res: 3 });
  const guards = Array.from({ length: 4 }, (_, i) => mk(GUARD(i), { res: 1.0 })), enemies = Array.from({ length: 10 }, (_, i) => mk(GUARD(i, true), { res: 0.6 }));
  const court = Array.from({ length: 8 }, (_, i) => mk(COURT(i), { res: 1.0 }));
  // screen-facing: which way a drawn person should face to look at a point (their picture is always turned to us)
  const sx = (v) => v.clone().project(kit.cur.camera).x;
  const toward = (from, to) => (sx(to) >= sx(from) ? 1 : -1);
  const hammer = (lt, rate = 2.3, ph = 0) => { const u = (lt * rate + ph) % 1, k = u < 0.7 ? eo(u / 0.7) : 1 - sm(0.7, 1, u); return { armB: [lerp(1.15, 2.7, k), lerp(-0.2, 0.3, k)], props: { B: "hammer" }, hammerRot: lerp(-0.7, 0.1, k), hit: u > 0.97 || u < 0.03 }; };
  // flying planks (thrown out after the builder) and loose boards from the folded walls
  const plankM = K.M.fresh, flying = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 0.08), plankM); m.castShadow = true; m.visible = false; K.scene.add(m); return m; });
  kit.onReset(() => { flying.forEach((m) => (m.visible = false)); K.fx.reset(); K.allPanels.forEach((p) => { p.userData.rack(0); p.userData.brace(0); p.visible = true; }); K.fortPanels.forEach((p, i) => (p.visible = i !== 1)); K.look.scale.set(1, 1, 1); K.look.visible = true; K.hut.visible = true;
    K.towers.forEach((t) => { t.rotation.set(0, 0, 0); t.visible = true; }); K.doors.forEach((d, i) => (d.rotation.y = 0)); K.hero.userData.sq.userData.rack(0); K.hero.userData.tri.userData.snap(0); K.hero.userData.tri.userData.glow.emissiveIntensity = 0; K.cats.forEach((c) => (c.userData.arm.rotation.x = 0.85)); lamp.intensity = 0; });
  const lamp = new THREE.PointLight(0xffb060, 0, 14, 1.4); K.scene.add(lamp);
  const braceAll = (k = 1) => K.allPanels.forEach((p) => p.userData.brace(k));
  const panelWorld = (p, x = 1.5, y = 2.1, z = 0.3) => p.localToWorld(V(x, y, z));
  const front = K.panels.front;   // 8 panels, the gate in the middle: indices 0-3 left of it, 4-7 right of it
  const W2 = front[2];   // the panel the builder works on in the first and last shot
  const BW = () => panelWorld(W2, 0, 0, 0).add(V(1.1, 0, 1.25));   // where he stands, out in front of it
  // the gold grade on everything outside, a warmer one in the hall
  const POST = (o = {}) => ({ grade: { grain: 0.035, warm: o.warm ?? 0.35, ca: 0.25 }, ...(o.dof ? o.dof : {}) });
  const flick = (t) => { K.flutter(t); Hl.flicker(t); };

  // ------------------------------------------------------------------ the builder's shot (first and last: the loop)
  function workShot(lt, sh, s, { last = false } = {}) {
    const cam = use(K); K.setMood("gold", { rot: 0.0 }); K.focus(V(-7, 0, 14), 24); braceAll(last ? 0 : 1);
    if (last) { K.allPanels.forEach((p, i) => p.userData.brace(i < 12 ? 1 : 0)); W2.userData.brace(1); }
    const D = sh.dur, k = clamp(lt / D), b = BW(), hm = hammer(lt, 2.4);
    P(bram, { pos: b, dir: -1, expr: "determined", ...hm, armA: [1.25, -0.3], props: { B: "hammer" } });
    if (last) { P(guards[0], { pos: b.clone().add(V(2.4, 0, 0.6)), dir: -1, expr: "smug", props: { A: "plank" }, plankRot: 0.4, armA: [0.9, 0.3] }); P(king, { pos: b.clone().add(V(3.8, 0, 1.4)), dir: -1, expr: "smile", armA: [0.4, 0.4] }); }
    const nail = panelWorld(W2, 0.9, 1.4, 0.4);
    // close on the hammer and the plank, then a fast crane up and back to the whole castle, braced all round
    const out = ease(sm(0.32, 1, k));
    const p0 = nail.clone().add(V(-1.9, -0.35, 4.6)), l0 = nail.clone().add(V(0.55, -0.25, 0.6));
    const p1 = V(-40, 22, 52), l1 = V(-2, 2, 2);
    const pos = p0.clone().lerp(p1, out), look = l0.clone().lerp(l1, out);
    aim(cam, pos, look, lerp(36, 42, out)); hand(cam, 0.03 * (1 - out), lt);
    if (hm.hit && out < 0.5) { kit.burst(nail, 0.5, 40); shake(cam, 0.02, lt); }
    return { post: POST({ dof: out < 0.4 ? dofTo(nail, 0.0012, 0.012) : null }) };
  }

  const SH = {
    // 1. He nailed a crooked plank across every wall of the king's castle.
    hook(lt, sh) { return workShot(lt, sh); },

    // 2. The king laughed. Square walls, he said, are the strongest walls in the world.
    throne(lt, sh) {
      const cam = use(Hl), D = sh.dur, sq = wordAt(sh, "s1", /^square/i, 0.3), st = wordAt(sh, "s1", /^strongest/i, 0.7);
      const seat = Hl.seat(), Z0 = Hl.Z0;
      P(kingHi, { pos: Hl.throne.localToWorld(V(0, 0.08, 0.15)), sit: 0.42, dir: 1, expr: lt < sq - 0.15 ? "laugh" : "smug", laughTears: lt < sq ? 0.8 : 0, bounce: lt < sq ? Math.abs(Math.sin(lt * 14)) * 0.02 : 0,
        armB: lt > sq - 0.1 ? [2.6 + Math.sin(lt * 3) * 0.08, -0.6] : [0.6, 0.8], armA: lt < sq ? [0.8, 1.6] : [0.3, 0.5] });
      // the builder at the foot of the steps with a plank under his arm; the court along the carpet
      P(bram, { pos: V(0.35, 0, Z0 + 6.6), back: true, dir: 1, props: { A: "plank" }, plankRot: 0.2, armA: [0.4, 0.3] });
      court.slice(0, 6).forEach((c, i) => P(c, { pos: V((i % 2 ? 1 : -1) * (1.7 + (i % 3) * 0.12), 0, Z0 + 6.4 + Math.floor(i / 2) * 1.8), dir: i % 2 ? -1 : 1, expr: lt < sq ? "laugh" : "smug", laughTears: lt < sq ? 0.5 : 0, bounce: lt < sq ? Math.abs(Math.sin(lt * 12 + i)) * 0.015 : 0, armA: [0.5, 0.9], armB: [0.5, 0.9] }));
      guards.slice(0, 2).forEach((g, i) => P(g, { pos: V(i ? 2.6 : -2.6, 0.84, Z0 + 3.4), dir: i ? -1 : 1, expr: "neutral", props: { B: "spear" }, armB: [0.25, 0.1] }));
      let o;
      if (lt < sq) { const k = ease(clamp(lt / sq)); aim(cam, V(lerp(-1.2, -0.4, k), lerp(2.6, 2.2, k), lerp(Z0 + 15, Z0 + 10.5, k)), V(0, 2.0, Z0 + 3.5), 44); o = dofTo(head(kingHi).add(V(0, 0.8, 0)), 0.0006, 0.008); }
      else { const k = ease(clamp((lt - sq) / (D - sq))), hd = Hl.throne.localToWorld(V(0, 1.5, 0.15)); aim(cam, hd.clone().add(V(lerp(-1.1, -0.7, k), lerp(-0.25, -0.15, k), lerp(2.6, 2.0, k))), hd.clone().add(V(0.05, 0.0, 0)), lerp(40, 36, k)); hand(cam, 0.01, lt); o = dofTo(hd, 0.0016, 0.014);
        if (lt > st && lt < st + 0.6) kit.burst(hd.clone().add(V(0.6, 0.5, 0)), (lt - st) / 0.6, 50, "#ffd23d"); }
      return { post: POST({ warm: 0.45, dof: o }), capY: H * 0.7 };
    },

    // 3. So he threw the builder out, crooked planks and all.
    thrown(lt, sh) {
      const cam = use(K), D = sh.dur; K.setMood("gold"); K.focus(V(0, 0, 18), 22);
      const thr = wordAt(sh, "s2", /^threw/i, 0.15) + 0.05, pl = wordAt(sh, "s2", /^crooked/i, 0.55);
      const g0 = V(0, 0, 14.2), land = V(1.2, heightAt(1.2, 23) , 23);
      const u = clamp((lt - thr) / 0.9), arc = g0.clone().lerp(land, u); arc.y += Math.sin(u * Math.PI) * 2.4;
      if (lt < thr) P(bram, { pos: g0.clone().add(V(0, 0.3, 0)), dir: 1, expr: "shock", sweat: 1, armA: [2.6, 0.2], armB: [2.6, 0.2], bounce: 0.1 });
      else if (u < 1) P(bram, { pos: arc, dir: 1, expr: "shock", roll: -u * TAU * 1.0, armA: [2.4, 0.3], armB: [2.8, 0.2] });
      else P(bram, { pos: land, dir: -1, expr: lt < thr + 1.6 ? "grimace" : "frown", sit: 0.12, armA: [1.0, 0.6], armB: [1.1, 0.5], sweat: 0.8 });
      guards.slice(0, 2).forEach((g, i) => P(g, { pos: V(i ? 0.9 : -0.9, 0, 13.6), dir: i ? -1 : 1, expr: "angry", armA: lt < thr + 0.2 ? [2.0, 0.1] : [1.4, 0.2], armB: lt < thr + 0.2 ? [2.0, 0.1] : [1.4, 0.2] }));
      // the planks come sailing after him
      flying.forEach((m, i) => { const t0 = pl - 0.3 + i * 0.16, v = clamp((lt - t0) / 0.8); if (lt < t0) return; m.visible = true; const a = V(-0.6 + i * 0.3, 2.2, 14.4), b = V(-1.6 + i * 1.1, heightAt(0, 22) + 0.1, 21.4 + (i % 3) * 0.8);
        m.position.copy(a.lerp(b, v)); m.position.y += Math.sin(v * Math.PI) * 2; m.rotation.set(v < 1 ? v * 5 + i : 0, i * 0.7, v < 1 ? v * 3 : 0.04 * i); });
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(1.6, 1.1, k), lerp(1.2, 1.4, k), lerp(31, 29.5, k)), V(0.6, lerp(2.6, 2.0, k), 18.5), 46);
      if (u >= 1 && lt < thr + 1.3) { kit.burst(land.clone().add(V(0, 0.6, 0)), (lt - thr - 0.9) / 0.5, 70); K.fx.burst(land, lt - thr - 0.9, { n: 8, size: 1.2, spread: 1.2, seed: 2 }); if (lt < thr + 1.15) shake(cam, 0.04, lt); }
      // the doors swing shut at the end
      const sh2 = sm(D - 0.9, D - 0.2, lt); K.doors[0].rotation.y = lerp(-1.3, 0, sh2); K.doors[1].rotation.y = lerp(1.3, 0, sh2);
      return { post: POST({ dof: dofTo(land.clone().add(V(0, 0.6, 0)), 0.0005, 0.006) }) };
    },

    // 4. So the builder made his own little fort on the hill, out of nothing but triangles.
    hillfort(lt, sh) {
      const cam = use(K), D = sh.dur; K.setMood("sunset", { rot: 0.9 }); const F = at(HILL.x, HILL.z); K.focus(F, 18);
      const tr = wordAt(sh, "s3", /^triangles/i, 0.8), prog = sm(0.0, tr - 0.2, lt);
      // the fort goes up piece by piece while he works
      K.fortPanels.forEach((p, i) => { p.visible = i !== 1 && prog > i / 7; });
      K.look.scale.set(1, clamp((prog - 0.5) * 2) + 0.001, 1); K.look.visible = prog > 0.5; K.hut.visible = prog > 0.3;
      const hm = hammer(lt, 2.6);
      const bp = at(F.x - 2.4, F.z + 4.4); P(bram, { pos: bp, dir: 1, expr: "determined", ...hm, armA: [1.0, -0.2], props: { A: "plank", B: "hammer" }, plankRot: 0.6 });
      if (hm.hit) kit.burst(bp.clone().add(V(0.6, 1.0, 0)), 0.5, 30);
      const k = ease(clamp(lt / D)), a = lerp(2.4, 1.55, k), r = lerp(13, 10.5, k);
      aim(cam, F.clone().add(V(Math.cos(a) * r, lerp(2.0, 3.4, k), Math.sin(a) * r)), F.clone().add(V(-1.2, 2.0, 2.2)), 46);
      return { post: POST({ warm: 0.45, dof: dofTo(bp.clone().add(V(0, 0.8, 0)), 0.0004, 0.006) }) };
    },

    // 5. And the whole court laughed even harder.
    laugh(lt, sh) {
      const cam = use(Hl), D = sh.dur, Z0 = Hl.Z0;
      P(king, { pos: Hl.throne.localToWorld(V(0, 0.08, 0.15)), sit: 0.42, dir: 1, expr: "laugh", laughTears: 1, bounce: Math.abs(Math.sin(lt * 15)) * 0.03, armA: [0.9, 1.7], armB: [0.9, 1.7], tilt: Math.sin(lt * 7) * 0.08 });
      court.forEach((c, i) => { const fell = i === 2 && lt > D * 0.45;
        P(c, { pos: V((i % 2 ? 1 : -1) * (1.6 + (i % 3) * 0.3), 0, Z0 + 6.2 + Math.floor(i / 2) * 1.5), dir: i % 2 ? -1 : 1, expr: "laugh", laughTears: 1, bounce: Math.abs(Math.sin(lt * 13 + i * 1.3)) * 0.03,
          armA: [0.9, 1.6], armB: i % 3 ? [2.5, 0.4] : [0.9, 1.6], tilt: Math.sin(lt * 9 + i) * 0.12, roll: fell ? -1.45 : 0, ...(fell ? { pos: V(-1.2, 0.25, Z0 + 8.4) } : {}) }); });
      guards.slice(0, 2).forEach((g, i) => P(g, { pos: V(i ? 2.6 : -2.6, 0.84, Z0 + 3.4), dir: i ? -1 : 1, expr: "grin", bounce: Math.abs(Math.sin(lt * 11 + i)) * 0.02, props: { B: "spear" }, armB: [0.25, 0.1], armA: [0.9, 1.5] }));
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(-3.2, 2.6, k), lerp(1.4, 1.9, k), Z0 + lerp(12.5, 11.2, k)), V(lerp(-0.6, 0.4, k), 1.5, Z0 + 5.5), 46);
      cam.rotateZ(lerp(-0.08, 0.06, k));
      return { post: POST({ warm: 0.5, dof: dofTo(V(0, 1.5, Z0 + 7.5), 0.0006, 0.008) }) };
    },

    // 6. Then, one morning, the catapults came.
    catapults(lt, sh) {
      const cam = use(K), D = sh.dur; K.setMood("dawn", { rot: 2.6 }); K.focus(FIELD, 40);
      K.cats.forEach((c, i) => (c.userData.arm.rotation.x = 0.85));
      enemies.forEach((e, i) => { const c = K.cats[i % 5], p = c.position.clone().add(V((i < 5 ? 1.6 : -1.6), 0, (i < 5 ? 1.2 : 2.0))); P(e, { pos: at(p.x, p.z), dir: i % 2 ? 1 : -1, expr: "angry", props: i < 5 ? { B: "spear" } : {}, walk: lt * 1.2 + i * 0.3, amt: 0.4 }); });
      const k = ease(clamp(lt / D));
      // low behind the war machines, the castle on the horizon; the sun coming up behind it
      const c0 = K.cats[2].position;
      const back = c0.clone().normalize(); back.y = 0; aim(cam, c0.clone().add(back.clone().multiplyScalar(lerp(7.5, 5.2, k))).add(V(lerp(0.9, 0.5, k), lerp(1.3, 2.2, k), 0)), V(0, lerp(4.5, 5.5, k), 6), lerp(46, 40, k));
      return { post: POST({ warm: 0.3, dof: dofTo(V(0, 3, 6), 0.0003, 0.006) }), fx: { black: clamp(1 - lt / 0.25) * 0.6 } };
    },

    // 7. The first boulder hit the king's square wall, and the whole wall folded flat.
    fold(lt, sh) {
      const cam = use(K), D = sh.dur; K.setMood("dawn", { rot: 2.6 }); K.focus(V(6, 0, 15), 22);
      const hit = wordAt(sh, "s6", /^hit/i, 0.3), fl = wordAt(sh, "s6", /^flat/i, 0.85), launch = Math.max(0.05, hit - 1.1);
      const cat = K.cats[2]; cat.userData.arm.rotation.x = lerp(0.85, -0.6, eo(clamp((lt - launch) / 0.25)));
      const target = panelWorld(front[5], 1.5, 3.2, 0.4), start = cat.position.clone().add(V(0, 4.5, -2));
      const u = clamp((lt - launch) / (hit - launch));
      if (lt > launch && u < 1) { const p = start.clone().lerp(target, u); p.y += Math.sin(u * Math.PI) * 16; K.fx.boulder(0, p, lt * 6); }
      // the wall racks over from where it was hit, one panel after the next, and lies flat on "flat"
      const rk = (i) => { const d = Math.abs(i - 5.2), t0 = hit + d * 0.12; return 1.42 * ease(clamp((lt - t0) / Math.max(0.4, fl - hit - 0.2))); };
      front.forEach((p, i) => { if (i >= 4) p.userData.rack(rk(i)); });
      for (let i = 4; i < 8; i++) K.fx.burst(panelWorld(front[i], 1.5, 0.4, 0.6), lt - hit - Math.abs(i - 5.2) * 0.12 - 0.3, { n: 10, size: 3.2, spread: 3, seed: i, life: 2.6 });
      K.fx.burst(target, lt - hit, { n: 12, size: 2.6, spread: 2.2, seed: 9 });
      // behind the wall: the king, who now has a very good view
      const kp = V(7.5, 0, 13.4); P(kingHi, { pos: kp, dir: -1, expr: lt < fl ? "grimace" : "shock", sweat: lt > hit ? 1 : 0, armA: [0.5, 0.4], props: { B: "goblet" }, armB: [1.2, 1.4] });
      guards.slice(2).forEach((g, i) => P(g, { pos: V(10.1 + i * 1.0, 0, 13.6), dir: -1, expr: "shock", props: { B: "spear" }, armB: [0.3, 0.1] }));
      let o;
      if (lt < hit - 0.05) { const p = start.clone().lerp(target, u); p.y += Math.sin(u * Math.PI) * 16; const k = clamp((lt - launch) / (hit - launch));
        aim(cam, lt < launch + 0.3 ? cat.position.clone().add(V(-4, 2.2, 4)) : p.clone().add(V(-3.5, 1.2, 6)), lt < launch + 0.3 ? cat.position.clone().add(V(0, 3.5, -2)) : p.clone().add(V(0, 0, -3)), 50); o = null; }
      else { const k = ease(clamp((lt - hit) / (D - hit))); aim(cam, V(lerp(12, 9.0, k), lerp(5.0, 5.6, k), lerp(26, 19.6, k)), V(lerp(7.2, 7.8, k), lerp(2.0, 1.1, k), 13.4), lerp(44, 40, k)); if (lt < hit + 0.5) shake(cam, 0.12 * (1 - (lt - hit) / 0.5), lt);
        if (lt > hit && lt < hit + 0.5) kit.burst(target, (lt - hit) / 0.5, 80, "#ffb23f"); o = dofTo(kp.clone().add(V(0, 1.2, 0)), 0.0003, 0.005); }
      return { post: POST({ warm: 0.3, dof: o }) };
    },

    // 8. Then the next one. And the next.
    fold2(lt, sh) {
      const cam = use(K), D = sh.dur; K.setMood("dawn", { rot: 2.6 });
      front.forEach((p, i) => { if (i >= 4) p.userData.rack(1.42); });
      const n2 = wordAt(sh, "s7", /^and/i, 0.5);
      if (lt < n2) {   // the right side wall goes
        K.focus(V(15, 0, 4), 22); const hit = Math.min(0.45, n2 * 0.4), side = K.panels.right;
        side.forEach((p, i) => p.userData.rack(1.42 * ease(clamp((lt - hit - Math.abs(i - 2) * 0.1) / 0.8))));
        for (let i = 0; i < 6; i++) K.fx.burst(panelWorld(side[i], 1.5, 0.4, 0.6), lt - hit - Math.abs(i - 2) * 0.1 - 0.25, { n: 8, size: 3, spread: 2.8, seed: 20 + i });
        const tg = panelWorld(side[2], 1.5, 3, 0.5); if (lt < hit) { const p = tg.clone().add(V(20 * (1 - lt / hit), 8 * (1 - lt / hit), 6 * (1 - lt / hit))); K.fx.boulder(1, p, lt * 7); }
        aim(cam, V(32, 2.0, 10 + lt * 0.8), V(15, 2.4, 6), 40); if (lt > hit && lt < hit + 0.4) shake(cam, 0.1, lt);
      } else {   // a corner tower leans... and goes over
        K.focus(V(15, 0, 15), 22); K.panels.right.forEach((p) => p.userData.rack(1.42)); const l = lt - n2, tw = K.towers[1];
        const hit = 0.3; tw.rotation.x = 1.45 * Math.pow(clamp((l - hit) / 1.3), 2.2); tw.rotation.z = -tw.rotation.x * 0.25;
        K.fx.burst(V(15, 9, 15), l - hit, { n: 10, size: 2.6, spread: 2, seed: 33 }); K.fx.burst(V(15, 0.5, 21), l - hit - 1.2, { n: 14, size: 4, spread: 4, seed: 34 });
        if (l < hit) K.fx.boulder(2, V(15, 9, 15).add(V(-6 * (1 - l / hit), 4 * (1 - l / hit), 14 * (1 - l / hit))), l * 7);
        aim(cam, V(lerp(2, 0, clamp(l / 1.5)), 2.2, 34), V(14, 5.2, 16), 42); if (l > hit && l < hit + 0.4) shake(cam, 0.1, l);
      }
      return { post: POST({ warm: 0.3 }) };
    },

    // 9. Up on the hill, the little fort didn't even wobble.
    hold(lt, sh) {
      const cam = use(K), D = sh.dur; K.setMood("dawn", { rot: 2.6 }); const F = at(HILL.x, HILL.z); K.focus(F, 16);
      const hit = Math.min(0.75, D * 0.3), wb = wordAt(sh, "s8", /^wobble/i, 0.8);
      const tgt = F.clone().add(V(1.6, 1.7, 2.0)), from = F.clone().add(V(-30, 12, 40));
      if (lt < hit) { const u = lt / hit, p = from.clone().lerp(tgt, u); p.y += Math.sin(u * Math.PI) * 5; K.fx.boulder(3, p, lt * 7); }
      else { const u = clamp((lt - hit) / 1.4), p = tgt.clone().add(V(-3 * u, Math.sin(u * Math.PI) * 2.2 - u * u * 6, 5 * u)); K.fx.boulder(3, p, lt * 5); }
      K.fx.burst(tgt, lt - hit, { n: 8, size: 1.6, spread: 1.4, seed: 41 });
      const ch = K.props.fortChair.position; P(bramHi, { pos: V(ch.x, K.props.chairTop - 0.42, ch.z), sit: 0.42, dir: 1, expr: lt > wb ? "smug" : "neutral", props: { B: "cup" }, steamCup: true, armB: [1.7, 1.6], armA: [0.4, 0.4] });
      const k = ease(clamp(lt / D)); aim(cam, F.clone().add(V(lerp(-3.4, -2.8, k), lerp(1.5, 1.4, k), lerp(11.5, 9.6, k))), F.clone().add(V(-0.7, 1.5, 3.0)), 40);
      if (lt > hit && lt < hit + 0.45) kit.burst(tgt, (lt - hit) / 0.45, 60, "#ffffff");
      return { post: POST({ warm: 0.35, dof: dofTo(head(bramHi), 0.0008, 0.009) }) };
    },

    // 10. Here's why. Push on a square, and it leans over into a diamond.
    why1(lt, sh) {
      const cam = use(K), D = sh.dur; K.setMood("gold", { rot: -0.6 }); const E = at(EXPL.x, EXPL.z); K.focus(E, 10);
      const pu = wordAt(sh, "s9", /^push/i, 0.3), dm = wordAt(sh, "s9", /^diamond/i, 0.85);
      const rk = 0.62 * ease(clamp((lt - pu - 0.25) / Math.max(0.5, dm - pu - 0.2))); K.hero.userData.sq.userData.rack(rk);
      const sqC = E.clone().add(V(-2.1, 0, 0)), top = sqC.clone().add(V(-1.3 + Math.sin(rk) * 2.6, 0.2 + Math.cos(rk) * 2.6, 0));
      const pushing = lt > pu - 0.1;
      P(bramHi, { pos: pushing ? sqC.clone().add(V(-1.85 + Math.sin(rk) * 1.4, 0, 0.35)) : E.clone().add(V(0, 0, 0.8)), dir: 1, expr: pushing ? "determined" : "smile", armA: pushing ? [1.95, -0.1] : [0.3, 0.3], armB: pushing ? [2.05, -0.1] : [2.6, -0.5], tilt: pushing ? -0.15 : 0, walk: pushing ? lt * 1.5 : 0, amt: pushing && lt < dm ? 0.4 : 0 });
      let o;
      if (lt < pu) { const k = ease(clamp(lt / pu)); aim(cam, E.clone().add(V(lerp(-1.5, -2.6, k), 1.7, lerp(10.5, 9.0, k))), E.clone().add(V(-1.2, 1.4, 0)), 46); o = dofTo(E.clone().add(V(-1.2, 1.4, 0)), 0.0005, 0.006); }
      else { const k = ease(clamp((lt - pu) / (D - pu))); aim(cam, sqC.clone().add(V(lerp(-4.4, -3.8, k), lerp(1.6, 1.5, k), lerp(6.6, 5.6, k))), sqC.clone().add(V(-0.6, 1.3, 0)), 44); o = dofTo(sqC.clone().add(V(-0.6, 1.3, 0)), 0.001, 0.01); }
      // the diamond: a chalky dashed outline once it has leaned over
      if (lt > dm - 0.3) kit.draw((g) => { const a = clamp((lt - dm + 0.3) / 0.3); const pts = [sqC.clone().add(V(-1.3, 0.2, 0.15)), sqC.clone().add(V(1.3, 0.2, 0.15)), sqC.clone().add(V(1.3 + Math.sin(rk) * 2.6, 0.2 + Math.cos(rk) * 2.6, 0.15)), top.clone().add(V(0, 0, 0.15))].map(kit.toScreen);
        g.save(); g.globalAlpha = a; g.setLineDash([26, 18]); g.lineWidth = 12; g.strokeStyle = "#1d1b1f"; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.stroke(); g.lineWidth = 6; g.strokeStyle = "#fff2a0"; g.stroke(); g.restore(); });
      return { post: POST({ warm: 0.35, dof: o }), capY: H * 0.76 };
    },

    // 11. But a triangle can't change its shape. Not unless a whole side breaks.
    why2(lt, sh) {
      const cam = use(K), D = sh.dur; K.setMood("gold", { rot: -0.6 }); const E = at(EXPL.x, EXPL.z); K.focus(E, 10);
      K.hero.userData.sq.userData.rack(0.62);
      const un = wordAt(sh, "s10", /^unless/i, 0.6), br = wordAt(sh, "s10", /^breaks/i, 0.85), T = K.hero.userData.tri.userData;
      T.glow.emissiveIntensity = lt > un - 0.2 ? sm(un - 0.2, br, lt) * (2.2 + Math.sin(lt * 30) * 0.6) : 0;
      const sn = eo(clamp((lt - br) / 0.35)); T.snap(sn); if (sn > 0) T.glow.emissiveIntensity *= 1 - sn;
      const triC = E.clone().add(V(2.1, 0, 0));
      const strain = lt < br, fall = clamp((lt - br) / 0.4);
      P(bramHi, { pos: triC.clone().add(V(-1.95 - fall * 0.25, 0, 0.35)), dir: 1, expr: strain ? (lt < un ? "grimace" : "grimace") : "shock", sweat: strain ? 1 : 0.5, armA: strain ? [1.75, -0.05] : [2.6, 0.2], armB: strain ? [1.85, -0.05] : [2.7, 0.2],
        tilt: strain ? -0.32 + Math.sin(lt * 40) * 0.02 : 0, walk: strain ? lt * 4 : 0, amt: strain ? 0.35 : 0, sit: fall >= 1 ? 0.12 : 0 });
      if (strain && lt > 0.3) kit.lines(triC.clone().add(V(-2.1, 1.6, 0.3)), lt, 0.6);
      if (lt > br && lt < br + 0.5) { kit.burst(T.mid.clone().add(triC).add(V(0, 0, 0.2)), (lt - br) / 0.5, 60, "#ff6a3a"); shake(cam, 0.03, lt); }
      const k = ease(clamp(lt / D)); aim(cam, triC.clone().add(V(lerp(-4.4, -3.8, k), lerp(1.6, 1.5, k), lerp(6.6, 5.6, k))), triC.clone().add(V(-0.8, 1.3, 0)), 44);
      return { post: POST({ warm: 0.35, dof: dofTo(triC.clone().add(V(-0.8, 1.3, 0)), 0.001, 0.01) }), capY: H * 0.76 };
    },

    // 12. That night, the king moved into the little fort.
    moved(lt, sh) {
      const cam = use(K), D = sh.dur; K.setMood("night", { rot: 1.4 }); const F = at(HILL.x, HILL.z); K.focus(F, 14);
      front.forEach((p, i) => { if (i >= 4) p.userData.rack(1.42); }); K.fortPanels[1].visible = K.fortPanels[2].visible = false;
      const door = F.clone().add(V(0, 0, 1.45));
      // the king squeezed in the hut's little door, crown first; the builder outside with a lantern
      const peek = eo(clamp((lt - 0.4) / 0.5));
      P(kingHi, { pos: door.clone().add(V(0, -0.55 + peek * 0.05, -0.05)), dir: 1, expr: lt < D * 0.55 ? "frown" : "smug", armA: [0.3, 0.2], armB: [0.3, 0.2] });
      P(bramHi, { pos: F.clone().add(V(1.6, 0, 2.3)), dir: -1, expr: "neutral", props: { A: "cup" }, armA: [1.6, 1.5] });
      lamp.intensity = 6; lamp.position.copy(F.clone().add(V(0.8, 1.4, 2.6)));
      const k = ease(clamp(lt / D)); aim(cam, door.clone().add(V(lerp(-0.6, -0.2, k), lerp(0.7, 0.8, k), lerp(8.0, 6.2, k))), door.clone().add(V(0.4, 1.6, 0)), 44);
      kit.zzz(head(kingHi).add(V(0.2, 0.2, 0)), lt * (lt > D * 0.6 ? 1 : 0));
      return { post: POST({ warm: 0.1, dof: dofTo(door.clone().add(V(0, 0.8, 0)), 0.0009, 0.01) }), exposure: 0.95 };
    },

    // 13. And the builder went back to work, nailing a crooked plank across every wall. (the first shot again)
    loop(lt, sh) {
      // the first half shows the work going on, the last second lands on the opening frame so the video loops
      const D = sh.dur, cam = use(K); K.setMood("gold"); K.focus(V(-7, 0, 14), 24);
      K.allPanels.forEach((p, i) => p.userData.brace(p.userData.side === "front" && p.userData.i > 2 ? 1 : 0)); W2.userData.brace(sm(0, 0.6, lt) > 0.5 ? 1 : 0, lt > 1.0);
      const b = BW(), hm = hammer(lt, 2.4); P(bram, { pos: b, dir: -1, expr: "determined", ...hm, armA: [1.25, -0.3] });
      P(guards[0], { pos: b.clone().add(V(2.6, 0, 0.9)), dir: -1, expr: "neutral", props: { A: "plank" }, plankRot: 0.35, armA: [0.9, 0.3] });
      P(king, { pos: b.clone().add(V(4.2, 0, 1.9)), dir: -1, expr: "smile", armA: [0.4, 0.4], props: { B: "goblet" }, armB: [1.2, 1.4] });
      const nail = panelWorld(W2, 0.9, 1.4, 0.4), k = ease(clamp(lt / D));
      const pEnd = nail.clone().add(V(-1.9, -0.35, 4.6)), lEnd = nail.clone().add(V(0.55, -0.25, 0.6));
      aim(cam, V(-30, 8, 40).lerp(pEnd, k), V(-4, 2, 12).lerp(lEnd, k), lerp(44, 36, k)); hand(cam, 0.03 * k, lt);
      if (hm.hit && k > 0.6) kit.burst(nail, 0.5, 40);
      return { post: POST({ dof: k > 0.6 ? dofTo(nail, 0.0012, 0.012) : null }) };
    },
  };
  const heightAt = K.heightAt;
  // dissolves between scenes, as the references do (no hard cuts)
  const XF = { throne: 0.35, thrown: 0.3, hillfort: 0.45, laugh: 0.35, catapults: 0.6, hold: 0.3, why1: 0.5, moved: 0.5, loop: 0.5 };
  for (const k of Object.keys(SH)) { const f = SH[k]; SH[k] = (lt, sh, t) => { flick(t); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: { hook: 0.42, loop: 0.42, moved: 0.74, hold: 0.74 }, cta: { at: (a, b, wt) => ({ freeText: "UNBRACED FRAMES FOLD", chips: [["SIEGEWORKS", "#ffb23f"]], tFree: a.t + 0.05, genres: [wt(a, /^siegeworks/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
