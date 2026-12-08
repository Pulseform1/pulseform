// THE CLICK (Safecracker). How does a safe tell you its own code? Cold open on the climax: one number left, nine
// seconds on the giant clock, and a kid on a crate with her eyes shut. Rewind to dusk: the biggest bank in the city
// unveils the Impossible Vault in front of the whole city and promises: open it before the alarm fills and keep
// what's inside. The first challenger drills too long and burns the bit; the next guesses at the dial (WRONG! the
// tumblers reset) and the alarm fills. Night: Nell walks up with a stethoscope and the city laughs. The keypad, the
// pins, then the dial: a cutaway inside the lock shows the clicks getting louder as the wheel nears its number, and
// right on it: THUNK. She never needed to see the code. The vault swings open, the boss steams, and in the morning
// she spends the take on a better stethoscope. Every lock and rule here is in the game (safecracker.js).
// Drawn people (paperfolk.js) in a cel-shaded city plaza (vaultplaza.js + celshade.js), in the clean look.
import * as THREE from "three";
import { createVaultPlaza, DOOR, STAGE_Y, COLS } from "../../sets/vaultplaza.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 1.9; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const cutOf = (lt, cuts) => { let i = 0; while (i < cuts.length && lt >= cuts[i]) i++; return i; };
const sinceCut = (lt, cuts) => { const i = cutOf(lt, cuts); return lt - (i ? cuts[i - 1] : 0); };

// ------------------------------------------------------------------ the cast (big-headed, smooth clean cloth)
const BIG = { shadeHead: true, grain: 0.22 };
const NELL = { ...BIG, h: 1.0, headR: 0.28, bw: 0.44, bh: 0.42, top: "#22b8a8", bottom: "#2e3a5a", split: 0.36, pattern: "hoodie", hat: "none", hair: "ponytail", hairC: "#5a2e1e", tieC: "#ff4d6d",
  freckles: true, brows: "#5a2e1e" };
const BOSS = { ...BIG, h: 1.62, headR: 0.33, bw: 0.84, bh: 0.82, top: "#26357a", bottom: "#1d2034", split: 0.28, pattern: "vest", patC: "#e8b83a", hat: "top", hatC: "#1d1b24", band: "#e8b83a",
  hair: "sides", hairC: "#9a9a9a", mustache: "#5a4a3a", brows: "#5a4a3a" };
const DRILLER = { ...BIG, h: 1.72, headR: 0.31, bw: 0.92, bh: 0.84, top: "#ff6a2a", bottom: "#2e3346", split: 0.3, pattern: "tee", patC: "#ffd23a", hat: "cap", hatC: "#2a3a5a", band: "#1a2a4a",
  hair: "none", hairC: "#2a2222", mustache: "#2a2222", brows: "#2a2222" };
const GUESSER = { ...BIG, h: 1.42, headR: 0.29, bw: 0.5, bh: 0.62, top: "#f2f0ea", bottom: "#4a5a8a", split: 0.34, pattern: "tie", shirt: "#f2f0ea", patC: "#e8343a", hat: "none", hair: "bangs", hairC: "#2a2222",
  glasses: "#1d1b1f", brows: "#2a2222" };
const CROWD_C = ["#e8343a", "#2f7fe8", "#ffc81e", "#3ccf4e", "#b45cff", "#ff8a2a", "#2bb3a8", "#e85aa0", "#5a7ad8", "#d8b05a"];
const CROWD = (i) => ({ ...BIG, h: 1.22 + (i % 3) * 0.08 - (i % 5 === 4 ? 0.24 : 0), headR: 0.28, bw: 0.5 + (i % 2) * 0.06, bh: i % 5 === 4 ? 0.42 : 0.6,
  top: CROWD_C[i % 10], bottom: ["#2e3346", "#4a4038", "#3a3a46", "#24304a"][i % 4], split: 0.3, pattern: ["hoodie", "buttons", "tee", "plain", "stripes", "hoodie", "plaid", "tee", "cardigan", "dots"][i % 10],
  patC: i % 3 ? "#f2ece0" : "#24304a", hat: ["cap", "none", "none", "headband", "cap", "none", "bowler", "none", "none", "cap"][i % 10], hatC: ["#2a3a5a", "#000", "#000", "#ff4d6d", "#8a3a2a", "#000", "#3a3436", "#000", "#000", "#3a5a3a"][i % 10],
  band: "#8a2a2e", hair: ["tuft", "bun", "curly", "bangs", "sides", "pigtails", "none", "spiky", "long", "sides"][i % 10],
  hairC: ["#3a2a22", "#2a2222", "#6a3a22", "#6a3a22", "#8a8a8a", "#d8783a", "#2a2222", "#3a2a22", "#c8a050", "#2a2222"][i % 10], mustache: [null, null, null, null, "#6a6a6a", null, "#2a2222", null, null, "#4a3226"][i % 10],
  brows: "#2a2222", freckles: i % 5 === 4, glasses: i % 7 === 2 ? "#1d1b1f" : null, old: i % 6 === 4 });

// the combination for the dial and the moments the narration needs
const LAST = 72;   // the last number of the combination (the hook and the payoff)

export async function makeShots(renderer, tl) {
  const Pz = createVaultPlaza(renderer);
  celShade(Pz);
  Pz.scene.updateMatrixWorld(true);
  const kit = makeKit(tl, { Pz }), { P, use, wordAt, dofTo, head, mk } = kit;
  const nell = mk(NELL, { res: 1.0 }), nellHi = mk(NELL, { res: 2.6 });
  const boss = mk(BOSS, { res: 1.0 }), bossHi = mk(BOSS, { res: 2.4 });
  const driller = mk(DRILLER, { res: 1.6 }), guesser = mk(GUESSER, { res: 1.6 });
  const crowd = Array.from({ length: 12 }, (_, i) => mk(CROWD(i), { res: 0.85 }));
  const D0 = DOOR.c, DZ = D0.z + 0.42;   // the door's front, where hands go
  const DIAL = D0.clone().setZ(DZ);
  const doorPt = (x, y) => V(D0.x + x, D0.y + y, DZ);
  const KEYPAD = doorPt(-0.78, -1.0), PINS = doorPt(0.78, -1.0), PLATE = doorPt(-1.12, 0.12);
  const CRATE = V(0.82, STAGE_Y, D0.z + 0.72), NELL_ON = CRATE.clone().add(V(0, 0.6, 0));
  const BOSS_AT = V(-4.2, STAGE_Y, -8.2);
  const sx = (v) => v.clone().project(kit.cur.camera).x;
  const toward = (from, to) => (sx(to) >= sx(from) ? 1 : -1);

  // ------------------------------------------------------------------ 2D effects (drawn over the frame, in ink)
  const pop = (text, x, y, at, lt, px = 210, fill = "#ffffff", dur = 0.9, rot = -0.08) => { const a = lt - at; if (a < 0 || a > dur) return; kit.draw((g) => { const s = back(a / 0.18), fade = 1 - sm(dur - 0.2, dur, a);
    kit.ink(g, text, x + Math.sin(a * 40) * 6 * (1 - clamp(a / 0.3)), y, px * (0.4 + 0.6 * s), fill, rot + Math.sin(a * 7) * 0.03, fade); }); };
  const speedLines = (k, lt, cx = W / 2, cy = H * 0.45, col = "#ffffff") => k > 0.01 && kit.draw((g) => { const r = rng(Math.floor(lt * 30) * 7 + 3); g.save(); g.strokeStyle = col; g.lineCap = "round";
    for (let i = 0; i < 46; i++) { const a = r() * TAU, r1 = 430 + r() * 260, len = 260 + r() * 700; g.globalAlpha = k * (0.35 + r() * 0.55); g.lineWidth = 3 + r() * 9; g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * (r1 + len), cy + Math.sin(a) * (r1 + len)); g.stroke(); } g.restore(); });
  const whip = (k, lt) => k > 0.01 && kit.draw((g) => { const r = rng(Math.floor(lt * 30) * 13 + 1); g.save(); g.fillStyle = "#ffffff";
    for (let i = 0; i < 40; i++) { const y = r() * H, w = 200 + r() * 900, x = (r() * 1.4 - 0.2) * W; g.globalAlpha = k * (0.25 + r() * 0.5); g.fillRect(x, y, w, 2 + r() * 10); } g.restore(); });
  const whipIn = (cam, a, lt, amt = 0.35, d = 0.16) => { if (a >= d) return; const k = 1 - eo(a / d); cam.rotateY(amt * k); whip(k, lt); };
  const crashIn = (cam, a, amt = 14, d = 0.22) => { const k = 1 - eo(a / d); cam.fov += amt * k; cam.updateProjectionMatrix(); return k; };
  const impact = (lt, at) => { const a = lt - at; if (a < 0 || a > 0.7) return { sh: 0, flash: 0 }; return { sh: Math.pow(1 - a / 0.7, 2), flash: a < 0.045 ? 1 : Math.max(0, 0.5 - a) * 0.4 }; };
  // sparks off the drill bit (screen space, from a 3D point)
  const sparks = (p, lt, k = 1, hot = 0) => k > 0 && kit.draw((g) => { const [x, y] = kit.toScreen(p), r = rng(Math.floor(lt * 30) * 3 + 1); g.save(); g.lineCap = "round";
    for (let i = 0; i < 26 * k; i++) { const a = -Math.PI * 0.1 - r() * Math.PI * 0.9, l = 40 + r() * 140, d = r() * 60; g.strokeStyle = r() < 0.5 ? "#fff6b0" : hot > 0.6 ? "#ff5a2a" : "#ffb33a"; g.lineWidth = 4 + r() * 4;
      g.beginPath(); g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); g.lineTo(x + Math.cos(a) * (d + l), y + Math.sin(a) * (d + l) + l * 0.3); g.stroke(); } g.restore(); });
  // a puff of smoke (white, inked) rising from a point
  const smoke = (p, a, k = 1) => a > 0 && a < 2 && kit.draw((g) => { const [x, y] = kit.toScreen(p); g.save(); for (let i = 0; i < 5; i++) { const u = clamp(a * 0.9 - i * 0.12); if (u <= 0) continue; const r = (30 + u * 90) * k, al = Math.sin(clamp(u) * Math.PI) * 0.95;
      g.globalAlpha = al; g.fillStyle = i % 2 ? "#e8e6ee" : "#ffffff"; g.strokeStyle = "#1d1b1f"; g.lineWidth = 6; g.beginPath(); g.arc(x + Math.sin(i * 2.1) * 50 * u, y - u * 260 - i * 20, r, 0, TAU); g.fill(); g.stroke(); } g.restore(); });
  // "click" marks round a point: each one bigger (k 0..1 louder)
  const clicks = (p, lt, n, loud) => kit.draw((g) => { const [x, y] = kit.toScreen(p); for (let i = 0; i < n; i++) { const ph = (lt * 2.2 + i / n) % 1, a = -2.4 + i * 1.6;
    kit.ink(g, "click", x + Math.cos(a) * (190 + ph * 80), y + Math.sin(a) * (150 + ph * 60), (46 + loud * 70) * (0.8 + ph * 0.3), "#ffffff", -0.1 + i * 0.1, Math.sin(ph * Math.PI)); } });
  // sound rings (the stethoscope hearing it)
  const rings = (p, lt, k = 1, col = "#7fe8ff") => k > 0.01 && kit.draw((g) => { const [x, y] = kit.toScreen(p); g.save(); for (let i = 0; i < 3; i++) { const ph = (lt * 1.6 + i / 3) % 1; g.globalAlpha = (1 - ph) * k; g.lineWidth = 10 * (1 - ph) + 3;
    g.strokeStyle = col; g.beginPath(); g.arc(x, y, 60 + ph * 320, 0, TAU); g.stroke(); } g.restore(); });
  // a label card ("3 HOURS EARLIER", "THE NEXT MORNING"): a little ink tag that slides in
  const tag = (text, lt, at = 0.05, y = H * 0.16, col = "#ffd23a") => { const a = lt - at; if (a < 0) return; kit.draw((g) => { const k = eo(a / 0.25); g.save(); g.translate(W / 2 + (1 - k) * -W, y); g.rotate(-0.04);
    g.font = "400 64px 'Luckiest Guy', Nunito"; const w = g.measureText(text).width + 80; g.fillStyle = "#1d1b1f"; g.beginPath(); g.roundRect(-w / 2 - 8, -50, w + 16, 100, 26); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(-w / 2, -42, w, 84, 20); g.fill();
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1d1b1f"; g.fillText(text, 0, 6); g.restore(); }); };
  // the rewind: VCR-ish white streaks and a big ◀◀
  const rewind = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.4); g.fillStyle = "#ffffff"; g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });

  // ------------------------------------------------------------------ the people
  const crowdAt = [[-5.6, -2.4], [-4.1, -2.9], [-2.6, -2.2], [2.5, -2.3], [4.0, -2.8], [5.5, -2.3], [-6.8, -1.2], [-3.4, -1.0], [3.3, -1.1], [6.6, -1.3], [-1.2, -0.6], [1.4, -0.4]];
  const cheerO = (lt, i) => ({ expr: "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.07, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });
  const laughO = (lt, i) => ({ expr: "laugh", laughTears: 0.5, bounce: Math.abs(Math.sin(lt * 11 + i)) * 0.04, armA: [0.6 + 0.2 * Math.sin(lt * 9 + i), 1.0], armB: [0.6, 1.0] });
  const gaspO = () => ({ expr: "shock", armA: [2.2, 0.3], armB: [2.1, 0.3], bounce: 0.03 });
  const crowdAll = (fn = () => ({}), lt = 0, look = V(0, 2, -11)) => crowd.forEach((c, i) => { const [x, z] = crowdAt[i], p = V(x, 0, z); P(c, { pos: p, dir: toward(p, look), expr: "look", look: [0, 0.6], armA: [0.35, 0.3], armB: [0.35, 0.3], t: lt, ...fn(i, p) }); });
  const nellOn = (o = {}, hi = true) => P(hi ? nellHi : nell, { pos: NELL_ON, dir: 1, expr: "peace", steth: "ears", props: { A: "steth" }, armA: [2.45, 0.1], armB: [0.4, 0.3], ...o });
  const bossAt = (o = {}, hi = false) => P(hi ? bossHi : boss, { pos: BOSS_AT, dir: 1, expr: "smug", armA: [0.5, 0.6], armB: [0.5, 0.6], ...o });
  const POST = (o = {}) => ({ ...(o.dof ? o.dof : {}) });
  const FX = (o = {}) => ({ grain: 0, vignette: 0.2, ...o });
  // the challenge clock: 190 s (the Impossible Vault's time in the game); the screen shows time left and the alarm
  const screenClock = (time, alarm, o = {}) => Pz.screen.show({ mode: o.mode || "clock", time, alarm, flash: o.flash ? 1 : 0 });
  const screenAt = V(0, 34, -17.05);

  const SH = {
    // 1. One number left. Nine seconds on the clock. And she's not even looking at the dial.
    hook(lt, sh) {
      const cam = use(Pz), D = sh.dur; Pz.setMood("night"); Pz.focus(V(0, 2, -10), 10);
      const nine = wordAt(sh, "h1", /^nine/i, 0.3), and = wordAt(sh, "h1", /^and$/i, 0.6), cuts = [nine - 0.06, and - 0.06], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      const left = lerp(9.4, 8.05, clamp(lt / D)), dialN = LAST - 9 + Math.sin(lt * 1.3) * 2 + lt * 1.6;
      Pz.vault({ dial: dialN, pinSet: [1, 1, 1, 1, 1], pins: [0.5, 0.5, 0.5, 0.5, 0.5], hole: 1 }); Pz.crateAt(CRATE); Pz.crowd(lt, 0, { clear: [0, -2, 0] });
      screenClock(left, 0.62, { flash: Math.sin(lt * 8) > 0 }); bossAt({ expr: "worried" }); crowdAll(() => ({ expr: "worried", look: [0, 0.6] }), lt);
      if (i === 0) {   // her hand on the dial, turning it a hair at a time
        nellOn({ armA: [2.45, 0.1] }); const k = ease(clamp(lt / cuts[0]));
        aim(cam, DIAL.clone().add(V(lerp(0.75, 0.6, k), lerp(0.35, 0.25, k), lerp(2.3, 1.95, k))), DIAL.clone().add(V(-0.05, -0.12, 0)), 34); hand(cam, 0.004, lt);
        return { post: POST(), fx: FX(), capY: H * 0.74 };
      }
      if (i === 1) {   // the giant clock: nine seconds
        nellOn({}, false); const k = ease(clamp(a / (cuts[1] - cuts[0])));
        aim(cam, V(lerp(-6, -5, k), lerp(4, 6, k), 8), screenAt.clone().add(V(0, lerp(-2, 0, k), 0)), 34); crashIn(cam, a, 10, 0.2);
        return { post: POST(), fx: FX(), capY: H * 0.78 };
      }
      // she's not looking: eyes shut, stethoscope in, chestpiece on the steel
      nellOn({ expr: "peace", armA: [2.45, 0.1] }); const k = ease(clamp(a / (D - cuts[1]))), hd = head(nellHi);
      aim(cam, hd.clone().add(V(lerp(0.0, -0.1, k), lerp(0.05, 0.1, k), lerp(2.9, 2.4, k))), hd.clone().add(V(-0.32, 0.0, 0)), 36); hand(cam, 0.005, lt);
      rings(DIAL.clone().add(V(0.5, 0, 0)), lt, 0.6);
      return { post: POST({ dof: dofTo(hd, 0.0012, 0.012) }), fx: FX(), capY: H * 0.76 };
    },

    // 2. So how does a safe tell you its own code? (rewind to dusk)
    title(lt, sh) {
      const cam = use(Pz), D = sh.dur, rw = 0.55;
      if (lt < rw) {   // rewinding: the night runs backwards to dusk
        const k = lt / rw; Pz.setMood(k < 0.5 ? "night" : "dusk"); Pz.focus(V(0, 2, -10), 30);
        Pz.vault({ dial: LAST - lt * 200 }); Pz.crowd(-lt * 8, 0.4); screenClock(9 + k * 180, 0.62 * (1 - k));
        aim(cam, V(lerp(2, -6, k), lerp(5, 14, k), lerp(4, 20, k)), V(0, 3, -11), 42); crowdAll(() => ({}), lt);
        rewind(Math.sin(k * Math.PI) * 0.9 + 0.1, lt);
        return { post: POST(), fx: FX({ flash: k > 0.9 ? 0.3 : 0 }), capY: H * 0.72 };
      }
      // dusk, earlier: a slow push across the plaza to the covered vault
      Pz.setMood("dusk"); Pz.focus(V(0, 2, -8), 26); const a = lt - rw, k = ease(clamp(a / (D - rw)));
      Pz.vault({ dial: 0 }); Pz.uncover(0); Pz.crowd(lt, 0.15); Pz.screen.show({ mode: "title" }); crowdAll(() => ({ expr: "smile", look: [0, 0.4] }), lt);
      bossAt({ expr: "smug" });
      aim(cam, V(lerp(-3, -1.5, k), lerp(3.8, 3.2, k), lerp(11, 7, k)), V(0, lerp(3.6, 3.2, k), -11), 40);
      tag("3 HOURS EARLIER", lt, rw + 0.05);
      return { post: POST(), fx: FX(), capY: H * 0.72 };
    },

    // 3. Tonight, the biggest bank in the city unveiled the Impossible Vault.
    city(lt, sh) {
      const cam = use(Pz), D = sh.dur; Pz.setMood("dusk"); Pz.focus(V(0, 2, -8), 40);
      const unv = wordAt(sh, "s1", /^unveil/i, 0.6), cuts = [unv - 0.1], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      Pz.vault({ dial: 0 }); Pz.screen.show({ mode: "title" });
      if (i === 0) {   // the huge wide: down out of the sky, over the towers, the whole city packed into the plaza
        Pz.uncover(0); Pz.crowd(lt, 0.15); crowdAll(() => ({}), lt); bossAt();
        const k = ease(clamp(lt / cuts[0]));
        aim(cam, V(lerp(8, 4, k), lerp(140, 30, k), lerp(190, 52, k)), V(0, lerp(0, 4, k), lerp(-14, -8, k)), 42);
        return { post: POST(), fx: FX(), capY: H * 0.72 };
      }
      // the drape whips off the door; the crowd goes up
      const u = eo(a / 0.9); Pz.uncover(u); Pz.crowd(lt, 0.4 + 0.5 * sm(0.2, 0.6, a));
      crowdAll((q) => (a > 0.3 ? cheerO(lt, q) : { expr: "look", look: [0, 0.6] }), lt); bossAt({ expr: "grin", armA: [2.4, 0.3], armB: [0.5, 0.6] });
      const k = ease(clamp(a / (D - cuts[0])));
      aim(cam, V(lerp(1.2, 0.6, k), lerp(2.2, 2.6, k), lerp(4.5, 3.2, k)), V(0, lerp(3.5, 3.1, k), -11.5), 42); whipIn(cam, a, lt, 0.3);
      if (a > 0.35) kit.confetti(a, 0.6);
      return { post: POST(), fx: FX(), capY: H * 0.76 };
    },

    // 4. The boss made one promise. Open it before the alarm fills, and keep whatever's inside.
    promise(lt, sh) {
      const cam = use(Pz), D = sh.dur; Pz.setMood("dusk"); Pz.focus(V(-3, 2, -8), 12);
      const open = wordAt(sh, "s2", /^open/i, 0.35), keep = wordAt(sh, "s2", /^keep/i, 0.7), cuts = [open - 0.08, keep - 0.08], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      Pz.vault({ dial: 0 }); Pz.crowd(lt, 0.2); crowdAll(() => ({ look: [0, 0.6] }), lt, BOSS_AT);
      if (i === 0) {   // the boss, top hat, gold buttons, very pleased with himself
        Pz.screen.show({ mode: "title" }); bossAt({ expr: "smug", armB: [lerp(0.5, 2.0, sm(0.3, 0.8, lt)), 0.25], armA: [0.5, 0.6], talk: 1, t: lt }, true);
        const hd = head(bossHi), k = ease(clamp(lt / cuts[0]));
        aim(cam, hd.clone().add(V(lerp(1.4, 1.1, k), lerp(-0.6, -0.45, k), lerp(2.6, 2.1, k))), hd.clone().add(V(0.2, -0.45, 0)), 38); hand(cam, 0.008, lt);
        return { post: POST({ dof: dofTo(hd, 0.001, 0.01) }), fx: FX(), capY: H * 0.76 };
      }
      // the giant screen spells it out (tilt up from the boss to it)
      Pz.screen.show({ mode: "promise" }); bossAt({ expr: "grin", armB: [2.2, 0.25], armA: [0.5, 0.6] });
      const k = ease(clamp((lt - cuts[0]) / (D - cuts[0])));
      aim(cam, V(lerp(-3, -1, k), lerp(8, 14, k), lerp(30, 26, k)), screenAt.clone().add(V(0, lerp(-10, -2.5, k), 0)), 44);
      if (i === 2) pop("$$$", W * 0.78, H * 0.62, 0.05, a, 150, "#ffd23a", 1.2, 0.12);
      return { post: POST(), fx: FX(), capY: H * 0.8 };
    },

    // 5. First challenger? Drilled too long. Burned the bit.
    drill(lt, sh) {
      const cam = use(Pz), D = sh.dur; Pz.setMood("dusk"); Pz.focus(V(-1, 2, -10), 8);
      const dr = wordAt(sh, "s3", /^drill/i, 0.3), burn = wordAt(sh, "s3", /^burn/i, 0.7), snap = burn + 0.12, cuts = [dr - 0.1], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      Pz.vault({ dial: 0, hole: lt > snap }); Pz.crowd(lt, 0.1); screenClock(190 - lt, sm(dr, snap, lt) * 0.35);
      const heat = clamp((lt - dr) / (snap - dr)), broke = lt > snap ? lt - snap : -1;
      const stand = PLATE.clone().add(V(0.5, 0, 0.95)).setY(STAGE_Y), bitAt = PLATE.clone().add(V(0.05, 0.02, 0.04));
      // he leans on the drill, then reels back when it snaps
      const shock = lt > snap;
      P(driller, { pos: stand.clone().add(V(shock ? 0.2 * sm(0, 0.3, broke) : 0, 0, 0)), dir: -1, expr: shock ? "shock" : i ? "determined" : "grin", armA: [1.6, 0.2], armB: [1.4, 0.3], bounce: shock ? 0 : Math.abs(Math.sin(lt * 30)) * 0.01 * heat, t: lt });
      Pz.drillAt(PLATE.clone().add(V(0.5, 0.02, 0.62)), 2.25, heat, broke);
      if (i === 0) {   // he steps up, flexes, revs it
        crowdAll(() => ({ look: [0, 0.6] }), lt, stand); bossAt({ expr: "smug" });
        const k = ease(clamp(lt / cuts[0])); aim(cam, stand.clone().add(V(lerp(2.4, 2.0, k), 1.5, lerp(3.6, 3.0, k))), stand.clone().add(V(-0.3, 1.2, -0.3)), 40);
        return { post: POST(), fx: FX(), capY: H * 0.76 };
      }
      // close on the bit: sparks, it glows yellow, red, white... SNAP
      crowdAll(() => ({}), lt); bossAt({ expr: "smug" });
      const k = ease(clamp(a / (D - cuts[0])));
      aim(cam, PLATE.clone().add(V(lerp(-0.45, -0.3, k), lerp(0.4, 0.3, k), lerp(2.7, 2.2, k))), PLATE.clone().add(V(0.4, -0.08, 0.35)), 40); if (!shock) shake(cam, 0.006 * heat, lt);
      if (!shock) sparks(bitAt, lt, 0.5 + heat, heat);
      const I = impact(lt, snap); shake(cam, 0.05 * I.sh, lt);
      smoke(bitAt.clone().add(V(0.3, 0.1, 0.3)), broke, 1.2); pop("SNAP!", W * 0.5, H * 0.33, snap + 0.02, lt, 210, "#ff5a3a", 1.1);
      return { post: POST({ dof: dofTo(bitAt, 0.001, 0.01) }), fx: FX({ flash: I.flash * 0.6 }), capY: H * 0.76 };
    },

    // 6. Next one guessed at the dial. Wrong! The tumblers reset.
    guess(lt, sh) {
      const cam = use(Pz), D = sh.dur; Pz.setMood("dusk"); Pz.focus(V(0, 2, -10), 8);
      const wr = wordAt(sh, "s4", /^wrong/i, 0.55), tu = wordAt(sh, "s4", /^tumbl/i, 0.8), cuts = [wr - 0.04, tu - 0.1], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      const spin = lt < wr ? Math.sin(lt * 5) * 30 + lt * 90 : 60; Pz.vault({ dial: spin, hole: 1 }); Pz.crowd(lt, 0.1); Pz.crateAt(CRATE.clone().add(V(-0.2, 0, 0)));
      const stand = CRATE.clone().add(V(-0.2, 0.6, 0));
      P(guesser, { pos: stand, dir: -1, expr: lt < wr ? "grin" : "shock", armA: [2.4 + Math.sin(lt * 14) * 0.15, 0.4], armB: [0.4, 0.4], bounce: lt < wr ? Math.abs(Math.sin(lt * 12)) * 0.02 : 0, t: lt });
      bossAt({ expr: lt < wr ? "smug" : "grin" }); crowdAll(() => ({ look: [0, 0.6] }), lt);
      if (i < 2) {   // spinning it any old way; WRONG!
        screenClock(190 - lt, 0.36 + (lt > wr ? 0.12 : 0));
        const k = ease(clamp(lt / cuts[1])), I = impact(lt, wr);
        aim(cam, DIAL.clone().add(V(lerp(1.6, 1.3, k), lerp(-0.3, -0.2, k), lerp(2.6, 2.2, k))), DIAL.clone().add(V(0.2, -0.3, 0)), 40); shake(cam, 0.04 * I.sh, lt);
        if (i === 0) speedLines(0.35, lt, ...kit.toScreen(DIAL));
        pop("WRONG!", W / 2, H * 0.32, wr, lt, 230, "#ff4a5a", 1.4);
        return { post: POST(), fx: FX({ flash: I.flash * 0.4 }), capY: H * 0.78 };
      }
      // the screen: THE TUMBLERS RESET
      screenClock(190 - lt, 0.48, { mode: "reset" });
      aim(cam, V(-1.5, 13, 24), screenAt.clone().add(V(0, -2.5, 0)), 44); crashIn(cam, a, 10, 0.18);
      return { post: POST(), fx: FX(), capY: H * 0.8 };
    },

    // 7. Every mistake makes noise. And noise fills the alarm.
    alarm(lt, sh) {
      const cam = use(Pz), D = sh.dur; Pz.setMood("dusk"); Pz.focus(V(0, 2, -8), 14);
      const fills = wordAt(sh, "s5", /^fills/i, 0.7), full = fills + 0.35, cuts = [wordAt(sh, "s5", /^and$/i, 0.5) - 0.06], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      const al = lerp(0.48, 1, sm(cuts[0], full, lt)), flash = Math.sin(lt * 14) > 0 && al > 0.7;
      Pz.vault({ dial: 60, hole: 1 }); Pz.crowd(lt, lt > full ? 0.2 : 0.05); screenClock(190 - lt, al, { flash });
      if (i === 0) {   // the two challengers, sheepish, the boss delighted
        P(driller, { pos: V(-1.6, STAGE_Y, -9.4), dir: 1, expr: "sad", armA: [0.3, 0.3], armB: [0.3, 0.3], props: {}, t: lt });
        P(guesser, { pos: V(1.5, STAGE_Y, -9.2), dir: -1, expr: "worried", armA: [0.3, 0.3], armB: [0.3, 0.3], t: lt });
        bossAt({ expr: "laugh", armA: [0.6, 1.0], armB: [0.6, 1.0], bounce: Math.abs(Math.sin(lt * 10)) * 0.03 }); crowdAll(() => ({ look: [0, 0.6] }), lt);
        const k = ease(clamp(lt / cuts[0])); aim(cam, V(lerp(-1.4, -1.1, k), 2.6, lerp(3.4, 2.6, k)), V(-1.2, 1.9, -9), 52);
        kit.sweat(head(guesser).add(V(0.25, 0.2, 0)), lt, 1);
        return { post: POST(), fx: FX(), capY: H * 0.76 };
      }
      // the alarm bar fills: red light everywhere, the two of them bolt
      const run = sm(full - 0.1, full + 0.5, lt);
      P(driller, { pos: V(lerp(-1.6, -6, run), STAGE_Y, -9.4), dir: -1, expr: "shock", walk: lt * 3, amt: run > 0 ? 1 : 0, armA: [2.4, 0.3], armB: [2.4, 0.3], t: lt });
      P(guesser, { pos: V(lerp(1.5, 6, run), STAGE_Y, -9.2), dir: 1, expr: "shock", walk: lt * 3.4, amt: run > 0 ? 1 : 0, armA: [2.4, 0.3], armB: [2.4, 0.3], t: lt });
      bossAt({ expr: "laugh", armA: [0.6, 1.0], armB: [0.6, 1.0], bounce: Math.abs(Math.sin(lt * 10)) * 0.03 }); crowdAll((q) => (lt > full ? gaspO() : {}), lt);
      const k = ease(clamp(a / (D - cuts[0]))); aim(cam, V(0, lerp(9, 11, k), lerp(14, 16, k)), V(0, lerp(10, 20, k), -14), 46); whipIn(cam, a, lt, 0.25);
      if (lt > full) pop("BWAAA!", W / 2, H * 0.3, full, lt, 200, "#ff4a5a", 1.2);
      return { post: POST(), fx: FX({ flash: flash && lt > full ? 0.12 : 0, tint: al > 0.7 ? "rgba(255,30,40,0.12)" : null }), capY: H * 0.8 };
    },

    // 8. Then a kid named Nell walked up, with a stethoscope. The whole city laughed.
    nell(lt, sh) {
      const cam = use(Pz), D = sh.dur; Pz.setMood("night"); Pz.focus(V(0, 2, -6), 14);
      const wi = wordAt(sh, "s6", /^with/i, 0.35), wh = wordAt(sh, "s6", /^whole/i, 0.7), cuts = [wi - 0.05, wh - 0.1], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      Pz.vault({ dial: 0, hole: 1 }); screenClock(190, 0); Pz.crowd(lt, i === 2 ? 0.25 : 0.05, { clear: [0, -1.2, 1.8] });
      if (i === 0) {   // up the steps, a small kid on a long red carpet (seen low from the crowd)
        const k = clamp(lt / cuts[0]), p = V(0, lerp(0, STAGE_Y, sm(0.15, 0.75, k)), lerp(-1.2, -5.6, k));
        P(nell, { pos: p, dir: 1, expr: "determined", walk: lt * 2.2, amt: 1, steth: "neck", props: {}, t: lt }); bossAt({ expr: "surprised" });
        crowdAll(() => ({ look: [0, 0.3] }), lt, p);
        aim(cam, V(lerp(1.4, 1.0, k), 1.1, lerp(3.0, 1.6, k)), p.clone().add(V(0, 1.2, -1.5)), 44);
        return { post: POST(), fx: FX(), capY: H * 0.78 };
      }
      if (i === 1) {   // she holds up the stethoscope
        const p = V(0, STAGE_Y, -6.2); P(nellHi, { pos: p, dir: 1, expr: "determined", steth: "neck", props: { A: "steth" }, armA: [lerp(0.4, 2.5, eo(a / 0.3)), 0.3], armB: [0.3, 0.3], t: lt });
        const hd = head(nellHi), k = ease(clamp(a / (cuts[1] - cuts[0]))); bossAt();
        aim(cam, hd.clone().add(V(lerp(0.6, 0.45, k), lerp(-0.45, -0.35, k), lerp(1.9, 1.5, k))), hd.clone().add(V(-0.1, -0.15, 0)), 38); crashIn(cam, a, 10, 0.18);
        kit.sparkle(hd.clone().add(V(-0.45, -0.05, 0)), lt, 0.8, 90);
        return { post: POST({ dof: dofTo(hd, 0.0012, 0.012) }), fx: FX(), capY: H * 0.78 };
      }
      // the whole city laughs: the crowd, the boss with tears in his eyes
      P(nell, { pos: V(0, STAGE_Y, -6.2), dir: 1, expr: "frown", steth: "neck", props: {}, t: lt });
      bossAt({ expr: "laugh", laughTears: 1, armA: [0.6, 1.0], armB: [0.6, 1.0], bounce: Math.abs(Math.sin(lt * 11)) * 0.05 }, true); crowdAll((q) => laughO(lt, q), lt);
      const hd = head(bossHi), k = ease(clamp(a / (D - cuts[1])));
      aim(cam, V(lerp(-1, -0.4, k), lerp(2.6, 2.4, k), lerp(4.5, 3.6, k)), V(-2.4, 2.0, -7.5), 46); whipIn(cam, a, lt, -0.3);
      for (const [x, y, d] of [[0.22, 0.3, 0], [0.76, 0.42, 0.2], [0.18, 0.55, 0.35], [0.82, 0.24, 0.5]]) pop("HA!", W * x, H * y, d, a, 110, "#ffffff", 1.6, (x - 0.5) * 0.4);
      return { post: POST(), fx: FX(), capY: H * 0.8 };
    },

    // 9. The keypad flashed its colours. She copied them. The pins, one by one.
    locks(lt, sh) {
      const cam = use(Pz), D = sh.dur; Pz.setMood("night"); Pz.focus(V(0, 2, -11), 6);
      const cp = wordAt(sh, "s7", /^copied/i, 0.35), pn = wordAt(sh, "s7", /^pins/i, 0.6), one = wordAt(sh, "s7", /^one/i, 0.75), cuts = [cp - 0.25, pn - 0.08], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      const SEQ = [0, 1, 2, 3], showK = (t0, t1, x) => { const k = (x - t0) / (t1 - t0); if (k < 0 || k >= 1) return -1; const s = Math.floor(k * SEQ.length), f = k * SEQ.length - s; return f < 0.7 ? SEQ[s] : -1; };
      screenClock(186 - lt, 0); Pz.crowd(lt, 0.05, { clear: [0, -1.2, 1.8] });
      if (i < 2) {
        const key = i === 0 ? showK(0.15, cuts[0], lt) : showK(0.02, cuts[1] - cuts[0] - 0.05, a);
        Pz.vault({ dial: 0, key, hole: 1 }); Pz.crateAt(CRATE);
        // her hand on the keypad (copying)
        P(nellHi, { pos: KEYPAD.clone().add(V(0.35, -1.25, 0.55)).setY(STAGE_Y), dir: -1, expr: i ? "determined" : "look", look: [-0.5, 0.4], steth: "neck", props: {}, armA: i ? [1.9 + (key >= 0 ? 0.1 : 0), 0.25] : [0.4, 0.3], armB: [0.3, 0.3], t: lt });
        const k = ease(clamp(i ? a / (cuts[1] - cuts[0]) : lt / cuts[0]));
        aim(cam, KEYPAD.clone().add(V(lerp(-0.75, -0.6, k), lerp(0.2, 0.15, k), lerp(1.5, 1.25, k))), KEYPAD.clone().add(V(0.15, -0.1, 0)), 38); if (i === 1) whipIn(cam, a, lt, 0.2);
        if (key >= 0) kit.burst(KEYPAD.clone().add(V(-0.23 + (key % 3) * 0.23, 0.1 - Math.floor(key / 3) * 0.21, 0.1)), ((i ? a : lt) * 4) % 1, 50, COLS[key]);
        return { post: POST({ dof: dofTo(KEYPAD, 0.0012, 0.012) }), fx: FX(), capY: H * 0.78 };
      }
      // the pins: each rides up and down; she taps as it crosses the gold line, and it locks green
      const n = 5, setT = [0.25, one - cuts[1], one - cuts[1] + 0.32, one - cuts[1] + 0.62, one - cuts[1] + 0.9].map((x) => Math.max(0.15, x)), pins = [], set = [];
      for (let p = 0; p < n; p++) { const done = a >= setT[p]; set.push(done ? 1 : 0); pins.push(done ? 0.5 : 0.5 + 0.48 * Math.sin((a - setT[p]) * 9 + p)); }
      Pz.vault({ dial: 0, key: -1, pins, pinSet: set, hole: 1 }); Pz.crateAt(CRATE);
      const k = ease(clamp(a / (D - cuts[1])));
      aim(cam, PINS.clone().add(V(lerp(-0.25, -0.15, k), lerp(-0.2, -0.1, k), lerp(1.3, 1.05, k))), PINS.clone().add(V(0, -0.02, 0)), 36); whipIn(cam, a, lt, -0.2);
      setT.forEach((t, p) => { if (a > t && a < t + 0.4) kit.burst(PINS.clone().add(V(-0.25 + p * 0.123, 0, 0.1)), (a - t) / 0.4, 30, "#36d46a"); });
      return { post: POST({ dof: dofTo(PINS, 0.0012, 0.012) }), fx: FX(), capY: H * 0.78 };
    },

    // 10. Then the dial. A hundred numbers, and nothing tells you which one.
    dial(lt, sh) {
      const cam = use(Pz), D = sh.dur; Pz.setMood("night"); Pz.focus(V(0, 2, -11), 6);
      const hu = wordAt(sh, "s8", /^hundred/i, 0.3), cuts = [hu - 0.2], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      Pz.vault({ dial: 20 + lt * 6, pinSet: [1, 1, 1, 1, 1], hole: 1 }); Pz.crateAt(CRATE); screenClock(170 - lt, 0.06); Pz.crowd(lt, 0.03, { clear: [0, -1.2, 1.8] });
      nellOn({ expr: i ? "determined" : "determined", armA: [2.45, 0.1] }, true);
      if (i === 0) {   // she climbs onto the crate, the dial towering in front of her
        const k = ease(clamp(lt / cuts[0])); aim(cam, V(lerp(2.6, 2.2, k), lerp(2.2, 2.4, k), lerp(-7.4, -8.2, k)), V(0.1, 2.8, -11.4), 42);
        return { post: POST(), fx: FX(), capY: H * 0.78 };
      }
      // a slow push into the hundred numbers
      const k = ease(clamp(a / (D - cuts[0])));
      aim(cam, DIAL.clone().add(V(lerp(0.5, 0.3, k), lerp(0.3, 0.2, k), lerp(2.4, 1.7, k))), DIAL.clone().add(V(0, 0.05, 0)), 38); hand(cam, 0.004, lt);
      kit.draw((g) => { const [x, y] = kit.toScreen(DIAL); kit.ink(g, "?", x + 300, y - 380, 150, "#ffd23a", 0.2, 0.8); kit.ink(g, "?", x - 310, y - 300, 110, "#ffd23a", -0.2, 0.7); });
      return { post: POST(), fx: FX(), capY: H * 0.8 };
    },

    // 11. But inside, the clicks get louder as you get close...
    inside(lt, sh) {
      const G = Pz.GUTS, cam = use(Pz), D = sh.dur; Pz.setMood("night");
      const k = clamp(lt / D), near = sm(0.2, 1, k), wheelA = lerp(1.1, 0.16, ease(k));
      Pz.guts.set([0, 0, wheelA], 0);
      // the camera drifts round the wheel pack; the dial side cut away
      const az = lerp(0.9, 0.55, ease(k)), r = lerp(10, 8, ease(k));
      aim(cam, G.clone().add(V(Math.sin(az) * r, lerp(2.6, 2.0, k), Math.cos(az) * r)), G.clone().add(V(0, 0.6, 0)), 38);
      clicks(G.clone().add(V(0, 1.3, 1)), lt, 3, near); rings(G.clone().add(V(0, 1.2, 0.7)), lt, 0.3 + near * 0.6);
      if (lt < 0.18) whip(1 - lt / 0.18, lt);
      return { post: POST(), fx: FX({ vignette: 0.35 }), capY: H * 0.8 };
    },

    // 12. and right on the number... thunk.
    thunk(lt, sh) {
      const G = Pz.GUTS, cam = use(Pz), D = sh.dur; Pz.setMood("night");
      const th = wordAt(sh, "s10", /^thunk/i, 0.8), cuts = [th + 0.55], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      if (i === 0) {   // the last wheel creeps the last little way, the gate comes up under the fence... THUNK
        const k = clamp(lt / th), wheelA = lerp(0.16, 0, ease(k)), drop = lt > th ? eo((lt - th) / 0.08) : 0;
        Pz.guts.set([0, 0, wheelA], drop);
        const I = impact(lt, th);
        aim(cam, G.clone().add(V(lerp(3.6, 3.0, ease(k)), lerp(2.5, 2.2, k), lerp(4.2, 3.6, ease(k)))), G.clone().add(V(0, 1.1, 0)), 36); shake(cam, 0.06 * I.sh, lt);
        if (lt < th) clicks(G.clone().add(V(0, 1.3, 1)), lt, 3, 1); else { pop("THUNK!", W / 2, H * 0.3, th, lt, 250, "#7fffa8", 1.2); speedLines(I.sh, lt, W / 2, H * 0.45); }
        return { post: POST(), fx: FX({ flash: I.flash * 0.5, vignette: 0.35 }), capY: H * 0.8 };
      }
      // back on the stage: her eyes snap open
      Pz.vault({ dial: LAST, pinSet: [1, 1, 1, 1, 1], hole: 1 }); Pz.crateAt(CRATE); screenClock(3, 0.62); Pz.crowd(lt, 0, { clear: [0, -1.2, 1.8] });
      nellOn({ expr: "surprised", armA: [2.45, 0.1] }); const hd = head(nellHi);
      aim(cam, hd.clone().add(V(0.9, -0.08, 1.05)), hd.clone().add(V(-0.2, -0.1, 0)), 34); crashIn(cam, a, 14, 0.2);
      kit.burst(hd.clone().add(V(0, 0.05, 0)), a / 0.5, 120, "#ffffff");
      return { post: POST({ dof: dofTo(hd, 0.0012, 0.012) }), fx: FX(), capY: H * 0.78 };
    },

    // 13. She never needed to see the code. She just had to listen.
    listen(lt, sh) {
      const cam = use(Pz), D = sh.dur; Pz.setMood("night"); Pz.focus(V(0, 2, -10), 10);
      const ju = wordAt(sh, "s11", /^just/i, 0.6), cuts = [ju - 0.1], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      Pz.vault({ dial: LAST, pinSet: [1, 1, 1, 1, 1], hole: 1 }); Pz.crateAt(CRATE); Pz.crowd(lt, 0, { clear: [0, -1.2, 1.8] }); screenClock(lerp(3, 1.2, clamp(lt / D)), 0.62, { flash: Math.sin(lt * 8) > 0 });
      bossAt({ expr: "worried" }); crowdAll(() => ({ expr: "worried", look: [0, 0.6] }), lt);
      if (i === 0) {   // wide from behind the crowd: a kid on a crate with her eyes shut, the clock almost out
        nellOn({ expr: "peace" }, false); const k = ease(clamp(lt / cuts[0]));
        aim(cam, V(lerp(-2.4, -1.8, k), lerp(3.4, 3.0, k), lerp(4.5, 2.6, k)), V(0.2, 2.6, -11), 40);
        return { post: POST(), fx: FX(), capY: H * 0.8 };
      }
      // close: she smiles, eyes still shut, and turns it home
      nellOn({ expr: "peace", armA: [2.45, 0.1] }); const hd = head(nellHi), k = ease(clamp(a / (D - cuts[0])));
      aim(cam, hd.clone().add(V(lerp(0.0, -0.1, k), 0.05, lerp(2.7, 2.2, k))), hd.clone().add(V(-0.32, 0.0, 0)), 36);
      rings(DIAL.clone().add(V(0.3, 0, 0)), lt, 0.8, "#7fffa8");
      return { post: POST({ dof: dofTo(hd, 0.0012, 0.012) }), fx: FX(), capY: H * 0.78 };
    },

    // 14. The Impossible Vault swung open. And the boss? Steaming.
    open(lt, sh) {
      const cam = use(Pz), D = sh.dur; Pz.setMood("night"); Pz.focus(V(0, 2, -11), 10);
      const sw = wordAt(sh, "s12", /^swung/i, 0.35), bo = wordAt(sh, "s12", /^and$/i, 0.6), st = wordAt(sh, "s12", /^steam/i, 0.85), cuts = [bo - 0.1], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      const op = eo((lt - sw + 0.25) / 1.6), boom = sw - 0.25;
      Pz.vault({ dial: LAST, pinSet: [1, 1, 1, 1, 1], hole: 1, open: Math.max(0, op) }); Pz.crateAt(CRATE.clone().add(V(0.9, 0, 0.4))); Pz.screen.show({ mode: "opened" });
      Pz.crowd(lt, lt > boom ? 1 : 0, { clear: [0, -1.2, 1.8] });
      if (i === 0) {   // the door swings, gold light floods the stage; the city explodes
        P(nell, { pos: V(1.6, STAGE_Y, -9.6), dir: -1, expr: lt > boom ? "happy" : "surprised", steth: "neck", props: {}, armA: lt > boom ? [2.6, 0.2] : [0.4, 0.3], armB: lt > boom ? [2.6, 0.2] : [0.4, 0.3],
          bounce: lt > boom ? Math.abs(Math.sin(lt * 9)) * 0.08 : 0, t: lt });
        bossAt({ expr: "shock" }); crowdAll((q) => (lt > boom ? cheerO(lt, q) : gaspO()), lt);
        const k = ease(clamp(lt / cuts[0])), I = impact(lt, boom);
        aim(cam, V(lerp(3.4, 2.6, k), lerp(2.6, 3.0, k), lerp(-1.0, -3.0, k)), V(0.1, 2.4, -11.5), 46); shake(cam, 0.05 * I.sh, lt);
        if (lt > boom) kit.confetti(lt - boom, 1);
        return { post: POST(), fx: FX({ flash: I.flash * 0.3 }), capY: H * 0.8, exposure: 1 + 0.15 * clamp(op) };
      }
      // the boss: purple, steam out of his ears, sweating
      const fume = sm(st - cuts[0] - 0.3, st - cuts[0] + 0.1, a);
      bossAt({ expr: fume > 0.5 ? "angry" : "shock", fume, armA: [0.3, 0.3], armB: [0.3, 0.3], wobble: fume, t: lt }, true); crowdAll((q) => cheerO(lt, q), lt);
      P(nell, { pos: V(1.6, STAGE_Y, -9.6), dir: -1, expr: "happy", steth: "neck", props: {}, armA: [2.6, 0.2], armB: [2.6, 0.2], bounce: Math.abs(Math.sin(lt * 9)) * 0.08, t: lt });
      const hd = head(bossHi), k = ease(clamp(a / (D - cuts[0])));
      aim(cam, hd.clone().add(V(lerp(0.9, 0.75, k), lerp(-0.4, -0.35, k), lerp(1.9, 1.6, k))), hd.clone().add(V(0.12, -0.3, 0)), 38); crashIn(cam, a, 12, 0.18);
      if (fume > 0.5) shake(cam, 0.01, lt);
      kit.sweat(hd.clone().add(V(0.4, 0.2, 0)), lt, fume); kit.confetti(lt, 0.5);
      return { post: POST({ dof: dofTo(hd, 0.0011, 0.011) }), fx: FX(), capY: H * 0.8 };
    },

    // 15. She kept what was inside... and bought a better stethoscope.
    coin(lt, sh) {
      const cam = use(Pz), D = sh.dur;
      const an = wordAt(sh, "s13", /^and$/i, 0.5), cuts = [an - 0.15], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      if (i === 0) {   // inside the vault: a kid and a mountain of gold
        Pz.setMood("night"); Pz.focus(V(0, 2, -15), 8);
        Pz.vault({ dial: LAST, pinSet: [1, 1, 1, 1, 1], hole: 1, open: 1 }); Pz.screen.show({ mode: "opened" }); Pz.crowd(lt, 0.6);
        const p = V(0.7, STAGE_Y, -15.4); P(nellHi, { pos: p, dir: 1, expr: "happy", steth: "neck", props: {}, armA: [2.6, 0.2], armB: [2.4, 0.4], bounce: Math.abs(Math.sin(lt * 7)) * 0.05, t: lt });
        const hd = head(nellHi), k = ease(clamp(lt / cuts[0]));
        aim(cam, hd.clone().add(V(lerp(-0.4, -0.6, k), lerp(0.05, 0.1, k), lerp(3.2, 2.7, k))), hd.clone().add(V(-0.3, -0.35, -1.6)), 46);
        kit.sparkle(hd.clone().add(V(0, -0.2, -0.6)), lt, 1, 260);
        return { post: POST(), fx: FX(), capY: H * 0.8 };
      }
      // the next morning: out of the tool shop with a shiny gold stethoscope
      Pz.setMood("dawn"); Pz.focus(V(14, 0, 6), 10); Pz.vault({ dial: 0, open: 0 }); Pz.screen.show({ mode: "title" }); Pz.uncover(1); Pz.crowd(lt, 0, { clear: [0, 0, 400] });
      const shop = V(14.4, 0, 6), p = V(13.2, 0, lerp(6.6, 7.4, clamp(a / 2)));
      P(nellHi, { pos: p, dir: 1, expr: "happy", steth: "neck", stethC: "#ffcc33", props: { A: "steth" }, armA: [1.9, 0.6], armB: [0.4, 0.3], walk: a * 2, amt: 0.6, t: lt });
      const hd = head(nellHi), k = ease(clamp(a / (D - cuts[0])));
      aim(cam, hd.clone().add(V(lerp(-6.4, -5.8, k), lerp(0.4, 0.5, k), lerp(2.0, 1.7, k))), hd.clone().add(V(1.2, 1.1, -0.6)), 40); whipIn(cam, a, lt, 0.3);
      kit.sparkle(hd.clone().add(V(0, -0.45, 0)), lt, 1, 120);
      tag("THE NEXT MORNING", lt, cuts[0] + 0.05, H * 0.34, "#ffffff");
      return { post: POST(), fx: FX(), capY: H * 0.8 };
    },
  };
  const XF = { coin: 0 };
  for (const key of Object.keys(SH)) { const f = SH[key]; SH[key] = (lt, sh, t) => { Pz.tick(t); Pz.uncover(1); const r = f(lt, sh, t); return r; }; }
  const r0 = kit.makeRoute(SH, { CAPY: {},
    cta: { at: (a, b, wt) => ({ freeText: "LISTEN FOR THE CLICK.", chips: [["SAFECRACKER", "#ffd23a"]], tFree: wt(a, /^pulse/i), genres: [wt(a, /^safe/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.fx) { r.fx.grain = 0; } if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
