// THE DRAFT. Legend Maker. Nate (ten, the Comets' number 7) breaks his leg on day one and spends the whole season on the
// bench, cast propped up, crutches beside him; a stray ball bonks him on the head. At home, on the couch, he opens Legend
// Maker: CREATE YOUR LEGEND (hoops, NATE THE GREAT, number 7, MOHAWK. Obviously.), SPIN the reel, it lands on a pro,
// draft his Shooting 94 into an empty slot, signature trait IRON MAN, a GOLD card, 83 overall. The career: the draft
// night (pick 7, his real number). The game's season mirrors the real one (three straight losses, and his legend gets hurt
// anyway: REHAB, tap as fast as you can; back to full strength, and the real Comets win five straight). Finals night: the
// doorbell, the whole team piles into his living room to watch FINALS · GAME 7. Dead centre: FINALS MVP. A week later the
// cast comes off; the real final, four seconds left, Coach sends Nate in; the pull-up three at the buzzer, dead centre.
// The team lifts him up, his cap flies off: the mohawk is real.
// Game screens: screen.js (ported from the game's drawing code). Sets: sets/draftgym.js (the gym, the living room).
import * as THREE from "three";
import { createDraftGym, createDraftDen, ORANGE, NAVY, HAWK, HOOPX, RIMY } from "../../sets/draftgym.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake } from "../../sets/kit.js";
import { lookScreen, draftScreen, traitScreen, cardScreen, draftNight, reviewScreen, mgScreen, arena, bezel, reelNames, laptopFrame, SLOTS, OVR } from "./screen.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const KID = { ...BIG, h: 1.0, headR: 0.3, bw: 0.44, bh: 0.4, split: 0.3, pattern: "jersey", bottom: NAVY, shirt: "#f2f0ea", belt: "#2a2020", brows: "#2a1a10" };
const NATES = { ...KID, top: ORANGE, patC: NAVY, num: 7, numC: NAVY, numO: "#ffffff", hat: "cap", hatC: NAVY, band: ORANGE, hair: "none", hairC: "#3a2418", freckles: true };
const NATEMO = { ...NATES, hair: "mohawk" };
const MATE = (i) => ({ ...KID, h: 1.04 + (i % 3) * 0.05, top: ORANGE, patC: NAVY, num: [3, 11, 22, 5][i], numC: NAVY, numO: "#ffffff", hat: ["headband", "none", "none", "headband"][i], hatC: ["#ffffff", "#000", "#000", NAVY][i], band: ORANGE,
  hair: ["tuft", "ponytail", "curly", "spiky"][i], hairC: ["#2a2222", "#c8783a", "#1a1a2a", "#5a3a22"][i], tieC: ORANGE });
const HAWKS = (i) => ({ ...KID, h: 1.1 + (i % 2) * 0.06, top: HAWK, patC: "#ffffff", num: [9, 14, 21][i], numC: "#ffffff", hat: "none", hair: ["bangs", "sides", "curly"][i], hairC: ["#3a2a22", "#2a2222", "#6a3a22"][i] });
const COACHS = { ...BIG, h: 1.55, headR: 0.3, bw: 0.56, bh: 0.6, top: NAVY, bottom: "#3a3a46", split: 0.32, pattern: "tee", patC: ORANGE, shirt: "#f2f0ea", belt: "#2a2020", hat: "cap", hatC: ORANGE, band: NAVY, hair: "sides", hairC: "#6a6a6a", brows: "#4a4a4a", mustache: "#5a5a5a" };

export async function makeShots(renderer, tl) {
  try { const ff = new FontFace("Bebas Neue", "url(./films/the-draft/BebasNeue.ttf)"); await ff.load(); document.fonts.add(ff); } catch (e) { console.warn("Bebas Neue", e); }
  try { await document.fonts.load('60px "Noto Color Emoji"'); } catch (e) { /* the trait icons fall back to the system's emoji */ }
  const G = createDraftGym(), D = createDraftDen();
  celShade(G); celShade(D);
  const kit = makeKit(tl, { G, D }), { use, wordAt, dofTo, head, seatHead, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, laughTears: 0, ...o });
  const nate = mk(NATES, { res: 1.8 }), nateHi = mk(NATES, { res: 3.4 }), nateMo = mk(NATEMO, { res: 3.4 });
  const mates = [0, 1, 2, 3].map((i) => mk(MATE(i), { res: 1.5 })), hawks = [0, 1, 2].map((i) => mk(HAWKS(i), { res: 1.3 })), coach = mk(COACHS, { res: 1.8 });
  const reel = reelNames(5);

  // ------------------------------------------------------------------ helpers
  const FX = { grain: 0, vignette: 0.2 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  // a game-style banner (pops in, holds, fades)
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.35 ? Math.max(0, (dur - a) / 0.35) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x + dx, y + dy, px * s, col, rot, clamp(k * 4)); });
  const stamp = (text, x, y, k, col = "#ffffff", px = 110, rot = -0.06) => kit.draw((g) => { if (k <= 0) return; const s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x, y, px * s, col, rot, clamp(k * 4)); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  // a full-frame game screen (the laptop's screen, close), with the screen's edge round it
  const insert = (fn) => kit.draw((g) => { g.save(); fn(g); bezel(g); g.restore(); });
  const lap = (fn) => laptopFrame(D.scrC, fn);
  const IN = (o = {}) => ({ fx: { grain: 0, vignette: 0, ...(o.fx || {}) }, post: {}, capY: o.capY ?? H * 0.87 });
  const speed = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.strokeStyle = col; g.lineCap = "round"; for (let i = 0; i < 22; i++) { const a = i * 2.39, r0 = 420 + hsh(i, 3) * 200; g.globalAlpha = k * 0.5; g.lineWidth = 6 + 8 * hsh(i, 5); g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r0, H * 0.45 + Math.sin(a) * r0 * 1.4); g.lineTo(W / 2 + Math.cos(a) * (r0 + 300), H * 0.45 + Math.sin(a) * (r0 + 300) * 1.4); g.stroke(); } g.restore(); });

  // the gym: the bench (seat top 0.49 at z 6.1), Nate sits at x -0.8 with the cast out along the bench
  const BX = -0.8, BZ = 6.02, SIT = 0.49;
  const BHEAD = V(BX, SIT + NATES.bh + NATES.headR * 0.62, BZ);
  const benchNate = (o = {}) => P(o.hi ? nateHi : nate, { pos: V(BX, 0, BZ), sit: SIT, cast: true, castOut: true, dir: 1, armA: [0.5, 0.6], armB: [0.4, 0.5], expr: "bored", ...o });
  const crutchesAt = (x = -1.55, z = 6.38, rz = 0.16) => { G.crutches.visible = true; G.crutches.position.set(x, 0, z); G.crutches.rotation.set(0, 0, rz); };
  // a bit of game on the court behind: two Comets, two Hawks, the ball moving between them
  const courtPlay = (lt, o = {}) => {
    const n = o.n ?? 4, cx = o.cx ?? 0, z0 = o.z ?? 1.5;
    for (let i = 0; i < n; i++) { const c = i % 2 ? hawks[i >> 1] : mates[i >> 1], ph = lt * 0.9 + i * 1.7, x = cx + Math.sin(ph) * 3 + (i - n / 2) * 1.1, z = z0 + Math.cos(ph * 0.7 + i) * 1.2 - (i % 2) * 0.6;
      P(c, { pos: V(x, 0, z), walk: lt * 1.6 + i, amt: 0.9, dir: Math.cos(ph) > 0 ? 1 : -1, expr: o.expr ? o.expr(i) : i % 2 ? "determined" : "talk", armA: [0.6, 0.6], armB: i === 0 ? [1.2, 0.6] : [0.6, 0.6] }); }
  };
  const gymBall = (p, spin) => ({ p, spin });

  // the living room: the couch seat top ~0.51; Nate sits at x -0.4, z -1.95, cast out along the couch; the lap desk on his lap
  const NX = -0.45, NZ = -1.95, NSIT = 0.5;
  const NHEAD = V(NX, NSIT + NATES.bh + NATES.headR * 0.62, NZ);
  const couchNate = (o = {}) => P(o.hi ? nateHi : nate, { pos: V(NX, 0, NZ), sit: NSIT, cast: true, castOut: true, dir: 1, armA: [0.9, 1.0], armB: [0.9, 1.0], expr: "neutral", ...o });
  const deskOn = (on = true, open = 1) => { D.desk.visible = on; D.desk.position.set(NX + 0.02, 0.62, NZ + 0.32); D.laptop.scale.setScalar(0.72); D.laptop.userData.set(open, 1); D.stool.visible = false; };

  // finals night: the team round Nate on the couch (one on the couch, one standing at each side, Coach on the right)
  const watchers = (lt, ex, o) => [[mates[0], V(0.55, 0, -2.0), 0.5, -1], [mates[1], V(-0.95, 0, -1.6), 0, 1], [coach, V(1.05, 0, -1.4), 0, -1]].forEach(([c, p, sit, dir], i) => P(c, { pos: p, sit, dir, expr: ex[i], ...o(i) }));
  // the game's seasons, for the review screen (three straight losses to start, the real team's start too)
  const S1 = { n: 1, club: "Harbor City", step: 0.28, games: [{ w: 0, a: 98, b: 104, vs: "Port Royal" }, { w: 0, a: 101, b: 112, vs: "Bayside" }, { w: 0, a: 95, b: 99, vs: "Ironwood" }, { w: 1, a: 114, b: 93, vs: "Summit" }, { w: 0, a: 102, b: 108, vs: "Capital" }, { w: 1, a: 109, b: 96, vs: "Redwood" }] };
  const BAR = { type: "bar", title: "FINALS · GAME 7", sub: "Stop the bar in the zone to win the title. Dead centre is Finals MVP.", how: "Stop the bar in the green. Dead centre is perfect.", zc: 0.5, zw: 0.17, words: { perfect: "FINALS MVP!", hit: "CHAMPIONS!", miss: "SO CLOSE. RUNNER-UP." }, jb: { a: 98, b: 99, c: "Q4", k: "0:02" } };
  const MASH = { type: "mash", title: "REHAB", sub: "You got hurt. Grind through rehab to come back at full strength.", how: "Tap as fast as you can. Fill the bar before they push you back.", jb: { a: 61, b: 61, c: "Q2", k: "4:12" } };
  const barPos = (tt, sp = 3.4) => (1 - Math.cos(tt * sp)) / 2;

  const SH = {
    // 1. Nate broke his leg on day one of the season. (the bench, the cast with everybody's names on it, the crutches, the
    // game going on without him; the camera pulls back off the cast to his glum face)
    hook(lt, sh, t) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)); G.focus(V(0, 0, 4), 14);
      G.setBoard({ h: 2, g: 4, per: 1, clock: "6:41", home: "COMETS", guest: "HAWKS" });
      const p0 = V(BX, SIT + 0.3, BZ);
      aim(cam, V(lerp(-0.1, -0.25, k), lerp(1.25, 1.12, k), lerp(11.3, 9.6, k)), V(-0.5, lerp(0.95, 0.9, k), 5.6), 36); hand(cam, 0.02, lt);
      benchNate({ hi: true, expr: lt < 1.4 ? "sad" : "bored", look: [-0.4, 0.1], armA: [0.35, 1.6], armB: [0.3, 0.5] });
      crutchesAt();
      courtPlay(lt, { z: 0.6 });
      G.update(t, { cheer: 0.2, ball: gymBall(V(Math.sin(lt * 0.9) * 3 - 1, 0.35 + Math.abs(Math.sin(lt * 7)) * 0.6, 0.6), lt * 8), net: [0, 0] });
      const wD = wordAt(sh, "h1", /^day/i, 0.6);
      label(BHEAD.clone().add(V(0, 0.55, 0)), "NATE", (lt - 0.35) / 0.5, "#ffb02e", 84);
      stamp("DAY 1", W * 0.5, H * 0.2, (lt - wD) / 0.4, "#ffffff", 150);
      return R0({ capY: H * 0.8, post: dofTo(p0, 0.0007, 0.006) });
    },

    // 2. So he watched every single game from the bench. (game after game: the scoreboard's clock runs, he sinks lower, gets
    // sleepier; then a loose ball bonks him on the head)
    bonk(lt, sh, t) {
      const cam = use(G), D0 = sh.dur, cut = [0, D0 * 0.28, D0 * 0.52], i = lt < cut[1] ? 0 : lt < cut[2] ? 1 : 2, l = lt - cut[i];
      G.focus(V(0, 0, 4), 14); crutchesAt();
      const games = ["GAME 2", "GAME 6", "GAME 11"], ex = ["bored", "sleepy", "bored"];
      G.setBoard({ h: [18, 33, 27][i], g: [22, 30, 41][i], per: [2, 3, 4][i], clock: ["3:12", "5:50", "1:20"][i] });
      aim(cam, V(-0.15 + i * 0.12, 1.15, 10.2 - i * 0.3), V(-0.5, 0.92, 5.6), 36); hand(cam, 0.02, lt);
      courtPlay(lt + i * 5, { z: 0.6 });
      let bp = V(Math.sin(lt * 0.9) * 3 - 1, 0.35 + Math.abs(Math.sin(lt * 7)) * 0.6, 0.6), hitK = 0;
      if (i === 2) { const hb = D0 * 0.78, hp = BHEAD.clone().add(V(0.02, 0.18, 0)), a = clamp((lt - (hb - 0.55)) / 0.55), b = lt - hb;
        if (b < 0) { const s0 = V(2.5, 1.6, 1.4); bp = s0.clone().lerp(hp, a); bp.y += Math.sin(a * Math.PI) * 0.8; }
        else { bp = hp.clone().add(V(0.9 * b, 1.6 * b - 4.9 * b * b, 0.8 * b)); hitK = 1; } }
      const hb = D0 * 0.78, hitA = lt - (cut[2] + 0) >= 0 && i === 2 ? lt - hb : -1;
      benchNate({ expr: hitA >= 0 ? "shock" : ex[i], look: i === 1 ? [0, -0.3] : [-0.3, 0], armA: i === 0 ? [0.2, 2.2] : [0.35, 0.5], armB: [0.3, 0.5], tilt: hitA >= 0 ? -0.15 * Math.exp(-hitA * 4) * Math.sin(hitA * 30) : 0, wobble: hitA >= 0 ? 1 : 0 });
      G.update(t, { cheer: 0.25, ball: gymBall(bp, lt * 10) });
      if (!(i === 2 && hitA >= -0.1)) stamp(games[i], W * 0.5, H * 0.17, l / 0.3, "#ffffff", 120);
      if (i === 1) kit.zzz && kit.zzz(BHEAD.clone().add(V(0.45, 0.15, 0)), lt);
      if (hitA >= 0) { kit.mark(BHEAD.clone().add(V(0.25, 0.4, 0)), "BONK!", hitA / 0.6, "#ffd23f", 150); kit.burst(BHEAD.clone().add(V(0, 0.25, 0)), hitA / 0.5); if (hitA < 0.25) shake(cam, 0.04 * (1 - hitA / 0.25), lt); }
      return R0({ capY: H * 0.8 });
    },

    // 3. But at home, he opened Legend Maker, on Pulsebox. (the living room at dusk: the couch, the cast up on the cushions,
    // the lap desk; he opens the laptop and the screen lights his face)
    couch(lt, sh, t) {
      const cam = use(D), D0 = sh.dur, k = ease(clamp(lt / D0)); D.focus(V(0, 0, -1.5), 4);
      const wL = wordAt(sh, "s1", /^legend/i, 0.5), wP = wordAt(sh, "s1", /^pulsebox/i, 0.85), op = sm(wL - 0.9, wL - 0.2, lt);
      deskOn(true, op); D.update(t, { door: 0, glow: op });
      lap((g) => lookScreen(g, t, { chars: 0 }));
      aim(cam, V(lerp(0.75, 0.35, k), lerp(1.75, 1.6, k), lerp(1.9, 1.0, k)), V(lerp(-0.05, -0.2, k), lerp(0.85, 0.9, k), -1.9), 40); hand(cam, 0.015, lt);
      couchNate({ hi: true, expr: lt > wL - 0.2 ? "grin" : "determined", look: [0, -0.15], armA: [0.95, 0.9], armB: [0.95, 0.9] });
      label(V(NX + 0.3, 1.55, NZ + 0.3), "LEGEND MAKER", (lt - wL) / 0.5, "#ffd23f", 96);
      label(V(NX + 0.3, 1.4, NZ + 0.3), "ON PULSEBOX", (lt - wP) / 0.5, "#ffffff", 64);
      return R0({ capY: H * 0.82, post: dofTo(NHEAD.clone(), 0.0008, 0.007), exposure: 0.95 });
    },

    // 4. Create a legend. Hoops. Nate the Great. Number seven. (CREATE YOUR LEGEND: the HOOPS tab, the name typed in, the
    // number clicked down to #7)
    look(lt, sh, t) {
      use(D); D.update(t, {});
      const wH = 0.12, wN = wordAt(sh, "s2", /^nate/i, 0.45), wG = wordAt(sh, "s2", /^great/i, 0.6), wNum = wordAt(sh, "s2", /^number/i, 0.75), w7 = wordAt(sh, "s2", /^seven/i, 0.9);
      const chars = Math.floor(clamp((lt - wN + 0.05) / (wG + 0.25 - wN)) * 14), num = Math.round(lerp(23, 7, eo(clamp((lt - wNum) / Math.max(0.3, w7 - wNum)))));
      insert((g) => lookScreen(g, t, { chars, cursor: true, num, hoopsPop: lt > wH ? (lt - wH) / 0.35 : 0, numPop: lt > w7 ? (lt - w7) / 0.35 : 0 }));
      return IN();
    },

    // 5. Mohawk. Obviously. (HAIR: MOHAWK, the athlete gets it; then Nate, very pleased with himself, cap on)
    mohawk(lt, sh, t) {
      const D0 = sh.dur, wM = wordAt(sh, "s3", /^mohawk/i, 0.1), wO = wordAt(sh, "s3", /^obviously/i, 0.5), cutT = wO - 0.08;
      if (lt < cutT) { use(D); D.update(t, {}); insert((g) => lookScreen(g, t, { chars: 14, num: 7, hair: lt > wM + 0.1 ? 6 : 1, hairPop: lt > wM + 0.1 ? (lt - wM - 0.1) / 0.35 : 0 })); return IN(); }
      const cam = use(D), l = lt - cutT; D.focus(V(0, 0, -1.5), 4); deskOn(true, 1); D.update(t, { glow: 1 }); lap((g) => lookScreen(g, t, { chars: 14, num: 7, hair: 6 }));
      const hp = NHEAD.clone();
      aim(cam, hp.clone().add(V(lerp(0.4, 0.3, ease(clamp(l / 1.2))), 0.15, lerp(2.3, 2.1, ease(clamp(l / 1.2))))), hp.clone().add(V(0.05, -0.12, 0)), 34);
      couchNate({ hi: true, expr: "smug", look: [0.5, 0.1], armA: [2.75, 1.05], armB: [0.95, 0.9], tilt: 0.06 });
      kit.sparkle(hp.clone().add(V(0, 0.2, 0)), lt, sm(0, 0.3, l), 170);
      return R0({ capY: H * 0.8, post: dofTo(hp, 0.0009, 0.008), exposure: 0.95 });
    },

    // 6. Hit spin, and the reel lands on a pro. (DRAFT NATE THE GREAT'S RATINGS: PICK 1 OF 6, SPIN; the reel races, slows,
    // LOCKED IN on DANTE OKAFOR)
    spin(lt, sh, t) {
      use(D); D.update(t, {});
      const wS = wordAt(sh, "s4", /^spin/i, 0.15), go = wS + 0.22;
      if (lt < go) insert((g) => draftScreen(g, t, { mode: "spin", press: lt > wS - 0.05 }));
      else insert((g) => draftScreen(g, t, { mode: "reel", e: (lt - go) * 1.32, names: reel }));
      return IN();
    },

    // 7. Draft one of his ratings into an empty slot. (THIS PRO'S RATINGS: Shooting 94 lights up; the empty slots glow)
    slot(lt, sh, t) {
      use(D); D.update(t, {});
      const wR = wordAt(sh, "s5", /^ratings/i, 0.45);
      insert((g) => draftScreen(g, t, { mode: "pro", pick: lt > wR - 0.1 ? 0 : null }));
      return IN();
    },

    // 8. Shooting: ninety four! (into the Shooting slot it goes; then the other five fill, pick by pick)
    shoot(lt, sh, t) {
      use(D); D.update(t, {});
      const w94 = wordAt(sh, "s6", /^ninety/i, 0.4), fill = [w94 - 0.05], slots = [null, null, null, null, null, null], end = sh.dur;
      for (let i = 1; i < 6; i++) fill.push(1e9);
      let fl = null; fill.forEach((ft, i) => { if (lt >= ft) { slots[i] = SLOTS[i]; fl = { i, k: (lt - ft) / 0.5 }; } });
      insert((g) => draftScreen(g, t, { mode: lt < fill[0] ? "pro" : slots.every((x) => x != null) ? "done" : "spin", pick: lt < fill[0] ? 0 : null, slots, flash: fl }));
      if (lt > w94) stamp("94!", W * 0.28, H * 0.49, (lt - w94) / 0.35, "#ffd23f", 120, -0.08);
      return IN();
    },

    // 9. Signature trait: Iron Man. Half the injuries. (CHOOSE A SIGNATURE TRAIT: IRON MAN; REVEAL YOUR CARD)
    trait(lt, sh, t) {
      use(D); D.update(t, {});
      const wI = wordAt(sh, "s7", /^iron/i, 0.45), D0 = sh.dur;
      if (lt < 0.6) { const slots = SLOTS.map((v, i) => (i === 0 || lt >= (i - 1) * 0.1 ? v : null)), last = slots.filter((x) => x != null).length - 1;
        insert((g) => draftScreen(g, t, { mode: last === 5 ? "done" : "spin", slots, flash: last > 0 ? { i: last, k: (lt - (last - 1) * 0.1) / 0.3 } : null })); return IN(); }
      if (lt > D0 - 0.5) { insert((g) => cardScreen(g, t, 0.6 + (lt - (D0 - 0.5)))); return IN(); }
      insert((g) => traitScreen(g, t, { pick: lt > wI ? "iron" : null, pickK: (lt - wI) / 0.4, press: lt > D0 - 0.75 }));
      return IN();
    },

    // 10. Gold card. Eighty three overall. (OPENING YOUR CARD... the flip and flash; MEET YOUR LEGEND: the overall counts up
    // to 83, GOLD CARD slams down, IRON MAN, START CAREER)
    card(lt, sh, t) {
      use(D); D.update(t, {});
      const wG = wordAt(sh, "s8", /^gold/i, 0.6), hold = Math.max(0.8, wG - 0.1), e = lt < 0.8 ? 1.1 + lt : lt < hold ? 1.9 : 1.9 + (lt - hold);
      insert((g) => cardScreen(g, t, e));
      return IN();
    },

    // 11. Then the career. Picked seventh... his real number! (draft night: WITH THE #7 PICK IN THE DRAFT... THE HARBOR CITY
    // SELECT... NATE THE GREAT; then Nate, stunned, holding out the 7 on his own jersey)
    draft(lt, sh, t) {
      const wHis = wordAt(sh, "s9", /^his/i, 0.7), cutT = wHis - 0.1;
      if (lt < cutT) { use(D); D.update(t, {}); const e = lt * 1.25; insert((g) => draftNight(g, t, e, { pick: 7, nameAt: Math.min(2.2, cutT * 1.25 - 0.6) })); return IN(); }
      const cam = use(D), l = lt - cutT; D.focus(V(0, 0, -1.5), 4); deskOn(false); D.update(t, { glow: 0.4 });
      const hp = NHEAD.clone();
      aim(cam, hp.clone().add(V(0.25, -0.1, lerp(2.5, 2.2, ease(clamp(l / 1))))), hp.clone().add(V(0.12, -0.3, 0)), 38);
      couchNate({ hi: true, expr: "shock", look: [0.2, -0.5], armA: [0.5, 2.2], armB: [0.55, 2.1] });
      label(hp.clone().add(V(0.0, -0.5, 0.2)), "#7", l / 0.35, "#ffd23f", 150, 0, -10);
      kit.burst(hp.clone().add(V(0, -0.4, 0)), l / 0.5);
      return R0({ capY: H * 0.82, post: dofTo(hp, 0.0009, 0.008), exposure: 0.95 });
    },

    // 12. The game's season matched the real one: three straight losses. (split: the game's SEASON 1 IN REVIEW on top, the
    // real bench below; three Ls in both)
    mirror(lt, sh, t) { return split(lt, sh, t); },
    // 13. His legend? Hurt anyway. (Nate's long, flat look)
    hurt(lt, sh, t) {
      const cutT = 0;
      const cam = use(D), l = lt - cutT; D.focus(V(0, 0, -1.5), 4); deskOn(true, 1); D.update(t, { glow: 1 });
      lap((g) => mgScreen(g, t, { ...MASH, m: 0.45 }));
      const hp = NHEAD.clone(); aim(cam, hp.clone().add(V(0.1, 0.45, lerp(2.3, 2.0, ease(clamp(l / 1.5))))), hp.clone().add(V(0.05, -0.05, 0)), 34);
      const wHu = wordAt(sh, "s11", /^hurt/i, 0.8);
      couchNate({ hi: true, expr: lt > wHu ? "frown" : "neutral", look: lt > wHu ? [0, 0] : [0.3, -0.3], armA: [0.9, 1.0], armB: [0.9, 1.0] });
      if (lt > wHu) stamp("SERIOUSLY?!", W * 0.5, H * 0.13, (lt - wHu - 0.15) / 0.4, "#ff8a8a", 110);
      return R0({ capY: H * 0.82, post: dofTo(hp, 0.0009, 0.008), exposure: 0.95 });
    },

    // 14. Rehab! Tap as fast as you can! (REHAB: YOU / THEM, TAP! TAP! TAP!; Nate's fingers a blur, the cast bouncing)
    rehab(lt, sh, t) {
      const D0 = sh.dur, cut = D0 * 0.5;
      if (lt < cut) { use(D); D.update(t, {}); insert((g) => mgScreen(g, t, { ...MASH, m: 0.45 + lt * 0.12 + Math.sin(lt * 30) * 0.01, tt: lt })); return IN(); }
      const cam = use(D), l = lt - cut; D.focus(V(0, 0, -1.5), 4); deskOn(true, 1); D.update(t, { glow: 1 }); lap((g) => mgScreen(g, t, { ...MASH, m: 0.6 + l * 0.15, tt: cut + l }));
      const hp = NHEAD.clone(); aim(cam, V(NX + 0.35, 1.0, NZ + 2.05), V(NX + 0.25, 0.78, NZ), 40); shake(cam, 0.006, lt);
      couchNate({ expr: "determined", look: [0, -0.4], armA: [1.05 + Math.sin(lt * 40) * 0.25, 0.8], armB: [1.05 + Math.cos(lt * 43) * 0.25, 0.8], bounce: Math.abs(Math.sin(lt * 20)) * 0.4, sweat: 1 });
      kit.sweat(hp.clone().add(V(0.25, 0.1, 0)), lt, 1);
      label(V(NX + 0.05, 1.5, NZ + 0.3), "TAP! TAP! TAP!", l / 0.3, "#ffffff", 84);
      speed(0.6);
      return R0({ capY: H * 0.84, exposure: 0.95 });
    },

    // 15. Back to full strength... and the real team won five straight. (PERFECT!, 'Back to full strength!'; then the gym:
    // the Comets win, the whole bench jumps, Nate waves a crutch; five Ws)
    rise(lt, sh, t) {
      const wAnd = wordAt(sh, "s13", /^and/i, 0.45), cutT = wAnd - 0.05;
      if (lt < cutT) { use(D); D.update(t, {}); insert((g) => mgScreen(g, t, { ...MASH, noReplay: true, m: 1, res: "perfect", rt: lt + 0.1, toast: { t: "Back to full strength!", k: (lt - 0.35) } })); return IN(); }
      const cam = use(G), l = lt - cutT, D0 = sh.dur - cutT, k = ease(clamp(l / D0)); G.focus(V(0, 0, 4), 14);
      G.setBoard({ h: 58, g: 41, per: 4, clock: "0:00", hotH: true });
      aim(cam, V(lerp(-0.4, -0.1, k), 1.45, 11.3), V(-0.3, 1.05, 5.6), 40); hand(cam, 0.02, lt); crutchesAt(-1.55, 6.38, 0.16);
      [0, 1, 2, 3].forEach((i) => P(mates[i], { pos: V([-2.6, 0.6, 1.4, 2.3][i], 0, 5.55 - (i % 2) * 0.35), bounce: Math.abs(Math.sin(t * 9 + i)) * 1, armA: [2.6, 0.3], armB: [2.7, 0.2], expr: i % 2 ? "laugh" : "grin", dir: i < 1 ? 1 : -1 }));
      benchNate({ expr: "laugh", armA: [2.5 + Math.sin(t * 8) * 0.2, 0.2], armB: [0.4, 0.5], look: [0, 0.2] });
      G.update(t, { cheer: 1, ball: null });
      for (let i = 0; i < 5; i++) stamp("W", W * (0.18 + i * 0.16), H * 0.3, (l - 0.15 - i * 0.16) / 0.3, "#3ddc84", 140, -0.04 + (i % 2) * 0.08);
      return R0({ capY: H * 0.82 });
    },

    // 16. Then, on finals night, the doorbell rang. (the living room at night, FINALS · GAME 7 on the laptop; ding-dong)
    door(lt, sh, t) {
      const cam = use(D), D0 = sh.dur, k = ease(clamp(lt / D0)); D.focus(V(1, 0, -1.5), 5); deskOn(true, 1); D.update(t, { door: 0, glow: 1 });
      lap((g) => mgScreen(g, t, { ...BAR, pos: barPos(t) }));
      const wB = wordAt(sh, "s14", /^doorbell/i, 0.7), pn = ease(clamp((lt - wB + 0.35) / 0.5));
      aim(cam, V(lerp(-0.1, 2.0, pn), 1.4, lerp(1.6, 1.9, pn)), V(lerp(-0.25, 2.9, pn), lerp(0.95, 1.4, pn), lerp(-1.9, -2.6, pn)), 42); hand(cam, 0.015, lt);
      couchNate({ expr: lt > wB ? "surprised" : "determined", look: lt > wB ? [0.9, 0.1] : [0, -0.3] });
      banner("FINALS NIGHT", "#ffd23f", lt - 0.2, H * 0.17, 110, wB);
      if (lt > wB) { label(V(2.75, 2.35, -2.6), "DING DONG!", (lt - wB) / 0.35, "#ffd23f", 96); kit.lines && kit.lines(V(3.05, 1.6, -2.7), lt, 1); }
      return R0({ capY: H * 0.82, exposure: 0.95 });
    },

    // 17. The whole team came to watch. (the door swings open: the Comets and Coach, popcorn, a GO NATE sign; they crowd
    // round behind the couch)
    team(lt, sh, t) {
      const cam = use(D), D0 = sh.dur, k = ease(clamp(lt / D0)); D.focus(V(1, 0, -1.5), 5); deskOn(true, 1);
      const op = sm(0, 0.35, lt); D.update(t, { door: op, glow: 1 });
      lap((g) => mgScreen(g, t, { ...BAR, pos: barPos(t) }));
      aim(cam, V(lerp(1.4, 1.1, k), 1.3, lerp(2.4, 2.6, k)), V(lerp(1.3, 0.9, k), 0.95, -2.1), 44);
      couchNate({ expr: "laugh", look: [0.9, 0.2], armA: [2.4, 0.3], armB: [0.9, 1.0] });
      const who = [mates[0], mates[1], coach, mates[2], mates[3]];
      who.forEach((c, i) => { const a = clamp((lt - 0.15 - i * 0.2) / 0.9), from = V(3.05, 0, -2.75), to = V(0.35 + i * 0.42, 0, -1.55 + (i % 2) * 0.25);
        P(c, { pos: from.clone().lerp(to, eo(a)), walk: lt * 1.8 + i, amt: a < 1 ? 1 : 0, dir: -1, expr: i === 2 ? "grin" : "laugh", armA: [0.8, 0.6], armB: i === 1 ? [2.2, 0.3] : i === 0 ? [0.9, 1.2] : [0.6, 0.5],
          props: i === 1 && a >= 1 ? { B: "placard" } : i === 0 ? { B: "popcorn" } : {}, placard: "GO NATE!", placardC: ORANGE, bounce: a >= 1 ? Math.abs(Math.sin(t * 6 + i)) * 0.3 : 0, ...(i === 1 && a >= 1 ? { dir: 1 } : {}) }); });
      label(V(1.25, 2.1, -1.4), "THE COMETS", (lt - 0.8) / 0.5, ORANGE, 84);
      return R0({ capY: H * 0.84, exposure: 0.95 });
    },

    // 18. Game seven. Stop the bar dead center for Finals MVP... (FINALS · GAME 7: the needle sweeping across the green and
    // the gold; everybody leaning in; the needle slows)
    bar(lt, sh, t) {
      const D0 = sh.dur, c1 = D0 * 0.42, c2 = D0 * 0.66;
      const slow = (tt) => { const ts = D0 - 0.9; return tt < ts ? tt : ts + (tt - ts) * 0.35; }, pos = barPos(slow(lt) + 0.4);
      if (lt < c1 || lt >= c2) { use(D); D.update(t, {}); insert((g) => mgScreen(g, t, { ...BAR, pos })); if (lt >= c2) speed(0.35 * sm(c2, D0, lt), "#ffd23f"); return IN(); }
      const cam = use(D), l = lt - c1; D.focus(V(0.3, 0, -1.6), 4); deskOn(true, 1); D.update(t, { glow: 1, door: 1 }); lap((g) => mgScreen(g, t, { ...BAR, pos }));
      aim(cam, V(lerp(0.2, 0.1, l), 1.85, lerp(1.9, 1.6, l)), V(0.05, 0.9, -1.75), 54);
      couchNate({ hi: true, expr: "worried", look: [0, -0.4], sweat: 1 });
      watchers(lt, ["worried", "grimace", "worried"], (i) => ({ armA: [0.4, 1.8], armB: [0.4, 1.8], sweat: 1, look: [i === 1 ? 0.6 : -0.6, -0.4] }));
      return R0({ capY: H * 0.84, exposure: 0.95 });
    },

    // 19. Finals MVP! (dead centre: FINALS MVP!, the replay; the living room goes up, popcorn everywhere)
    mvp(lt, sh, t) {
      const D0 = sh.dur, cut = Math.min(0.7, D0 * 0.45);
      if (lt < cut) { use(D); D.update(t, {}); insert((g) => mgScreen(g, t, { ...BAR, pos: 0.5, res: "perfect", rt: lt + 0.15 })); return IN(); }
      const cam = use(D), l = lt - cut; D.focus(V(0.3, 0, -1.6), 4); deskOn(true, 1); D.update(t, { glow: 1, door: 1 }); lap((g) => mgScreen(g, t, { ...BAR, pos: 0.5, res: "perfect", rt: 1 }));
      aim(cam, V(0.15, 1.85, 1.75), V(0.05, 0.95, -1.75), 54); shake(cam, 0.02 * Math.exp(-l * 3), lt);
      couchNate({ hi: true, expr: "laugh", armA: [2.7, 0.2], armB: [2.6, 0.2], bounce: Math.abs(Math.sin(t * 9)) * 0.3, look: [0, 0.3] });
      watchers(lt, ["laugh", "grin", "laugh"], (i) => ({ armA: [2.7, 0.2], armB: [2.6, 0.2], bounce: Math.abs(Math.sin(t * 10 + i)) * 0.9 }));
      kit.confetti(l, 1);
      return R0({ capY: H * 0.84, exposure: 0.95 });
    },

    // 20. A week later, the cast came off. (the gym again; the cast, then no cast: Nate hops, both feet, on the court)
    castoff(lt, sh, t) {
      const cam = use(G), D0 = sh.dur, cut = D0 * 0.45, l = lt - cut; G.focus(V(0, 0, 4), 14); G.setBoard({ h: 0, g: 0, per: 1, clock: "8:00" });
      G.update(t, { cheer: 0.1, ball: null });
      if (lt < cut) { aim(cam, V(-0.3, 1.1, 9.8), V(-0.5, 0.85, 5.8), 36); crutchesAt(); benchNate({ expr: "determined", look: [0.4, -0.3] }); banner("A WEEK LATER", "#ffffff", lt - 0.05, H * 0.2, 100, cut + 0.2); return R0({ capY: H * 0.8 }); }
      G.crutches.visible = false;
      const p = V(-0.2, 0, 4.6);
      aim(cam, V(-0.1, 1.05, 9.2), V(-0.2, 0.85, 4.6), 36);
      P(nate, { pos: p.clone().add(V(0, Math.abs(Math.sin(l * 7)) * 0.18, 0)), expr: "laugh", armA: [2.5, 0.3], armB: [2.6, 0.2], walk: l * 2, amt: 0.6, dir: 1 });
      label(p.clone().add(V(0, 1.4, 0)), "CAST: OFF!", l / 0.4, "#3ddc84", 104);
      kit.sparkle(p.clone().add(V(0.15, 0.25, 0)), lt, 1, 150);
      return R0({ capY: H * 0.82 });
    },

    // 21. Real final. Four seconds left. Coach sent in Nate. (the scoreboard: COMETS 40, HAWKS 42, 0:04; Coach points at
    // the bench: Nate's in)
    final(lt, sh, t) {
      const cam = use(G), D0 = sh.dur, wC = wordAt(sh, "s19", /^coach/i, 0.6), cutT = wC - 0.1; G.focus(V(0, 0, 4), 14);
      G.setBoard({ h: 40, g: 42, per: 4, clock: "0:04", clockC: "#ff3a2a" }); G.crutches.visible = false;
      G.update(t, { cheer: 0.5, ball: null });
      if (lt < cutT) { const k = ease(clamp(lt / cutT)); aim(cam, V(0, lerp(4.9, 5.2, k), lerp(0.5, -1.2, k)), V(0, 6.0, -11), 36); banner("REAL FINAL", "#ffd23f", lt - 0.05, H * 0.74, 120, cutT); return R0({ capY: H * 0.85 }); }
      const l = lt - cutT, k = ease(clamp(l / (D0 - cutT)));
      aim(cam, V(lerp(-0.1, -0.3, k), 1.35, lerp(11.0, 10.4, k)), V(-0.3, 1.0, 5.4), 40);
      P(coach, { pos: V(0.55, 0, 5.0), dir: -1, expr: "determined", armA: [0.4, 0.4], armB: [1.6, 0.1], look: [-0.6, -0.1] });
      const up = sm(0.35, 0.8, l);
      if (up < 0.5) benchNate({ expr: "surprised", look: [0.6, 0] }); else P(nate, { pos: V(BX, 0, BZ), expr: "determined", armA: [0.3, 0.3], armB: [0.3, 0.3], dir: 1 });
      P(mates[0], { pos: V(-1.75, 0, 6.02), sit: SIT, expr: "grin", armA: [2.4, 0.4], armB: [0.4, 0.5], dir: 1 });
      label(V(0.3, 1.95, 5.0), "YOU'RE IN, NATE!", (l - 0.1) / 0.4, "#ffffff", 72, -150, 0, 0.04);
      return R0({ capY: H * 0.84 });
    },

    // 22. Pull-up three at the buzzer... (the game's timing bar hangs over the court, the needle swinging; Nate rises)
    shot(lt, sh, t) {
      const cam = use(G), D0 = sh.dur; G.focus(V(5, 0, 1), 12); G.setBoard({ h: 40, g: 42, per: 4, clock: "0:01", clockC: "#ff3a2a" }); G.crutches.visible = false;
      const np = V(3.6, 0, 1.0), rise = sm(D0 * 0.35, D0 * 0.75, lt), k = ease(clamp(lt / D0));
      aim(cam, V(lerp(4.3, 4.5, k), lerp(1.2, 1.4, k), lerp(6.0, 5.4, k)), V(lerp(3.85, 3.95, k), lerp(1.35, 1.6, k), 1.0), 40);
      P(nateHi, { pos: np.clone().add(V(0, rise * 0.35, 0)), expr: "determined", dir: 1, armA: [lerp(0.6, 2.75, rise), lerp(1.4, 0.6, rise)], armB: [lerp(0.7, 2.85, rise), lerp(1.4, 0.5, rise)], look: [0.6, 0.4] });
      P(hawks[0], { pos: V(4.6, 0, 0.6), dir: -1, expr: "worried", armA: [2.8, 0.2], armB: [2.7, 0.2], bounce: rise * 0.5 });
      P(hawks[1], { pos: V(6.5, 0, -0.6), dir: -1, expr: "shock", armA: [1.4, 0.4], armB: [1.2, 0.4], walk: lt, amt: 0.4 });
      const hp = np.clone().add(V(0.12, rise * 0.35 + 1.05 + rise * 0.45, 0.02));
      G.update(t, { cheer: 0.3, ball: gymBall(hp, 0) });
      // the game's bar over the court (the needle swinging, then slowing towards the gold)
      const pos = barPos(lt * lerp(1, 0.4, k) + 0.6);
      kit.draw((g) => { g.save(); g.translate(0, -60); g.globalAlpha = 0.97; const x0 = 90, w = 900, y = 360, h = 110;
        g.beginPath(); g.roundRect(40, 150, 1000, 380, 40); g.fillStyle = "rgba(8,12,28,.88)"; g.fill(); g.strokeStyle = "rgba(255,210,63,.6)"; g.lineWidth = 4; g.stroke();
        g.font = `96px "Bebas Neue", Impact`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 16; g.strokeStyle = "rgba(4,8,18,.9)"; g.strokeText("PULL-UP THREE AT THE BUZZER", 540, 230); g.fillStyle = "#ffd23f"; g.fillText("PULL-UP THREE AT THE BUZZER", 540, 230);
        g.beginPath(); g.roundRect(x0, y, w, h, 55); g.fillStyle = "#121a2e"; g.fill(); g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 4; g.stroke();
        g.beginPath(); g.roundRect(x0 + (0.5 - 0.085) * w, y + 10, 0.17 * w, h - 20, 40); g.fillStyle = "#3ddc84"; g.fill(); g.beginPath(); g.roundRect(x0 + (0.5 - 0.17 / 6) * w, y + 10, 0.17 / 3 * w, h - 20, 32); g.fillStyle = "#ffd23f"; g.fill();
        const nx = x0 + pos * w; g.fillStyle = "#fff"; g.fillRect(nx - 7, y - 26, 14, h + 52); g.beginPath(); g.moveTo(nx - 22, y - 40); g.lineTo(nx + 22, y - 40); g.lineTo(nx, y - 14); g.fill(); g.restore(); });
      return R0({ capY: H * 0.85, post: dofTo(hp, 0.0005, 0.005) });
    },

    // 23. Dead center! (the needle stops in the gold; the ball drops through, the net snaps, 43-42, the buzzer, the place erupts)
    swish(lt, sh, t) {
      const cam = use(G), D0 = sh.dur; G.focus(V(5, 0, 1), 12); G.crutches.visible = false;
      const a = clamp(lt / 0.55), rim = V(HOOPX, RIMY, 0), s0 = V(3.75, 2.2, 1.0);
      let bp = s0.clone().lerp(rim.clone().add(V(0, 0.05, 0)), a); bp.y += Math.sin(a * Math.PI) * 1.4; if (a >= 1) { const b = lt - 0.55; bp = rim.clone().add(V(0, -0.15 - 3 * b - 4.9 * b * b, 0)); if (bp.y < 0.12) bp.y = 0.12 + Math.abs(Math.sin(b * 9)) * 0.3 * Math.exp(-b * 2); }
      const in_ = lt > 0.55; G.setBoard({ h: in_ ? 43 : 40, g: 42, per: 4, clock: "0:00", hotH: in_, clockC: "#ff3a2a" });
      aim(cam, V(7.2, 2.4, 3.2), V(8.6, 2.6, 0), 42); if (in_) shake(cam, 0.02 * Math.exp(-(lt - 0.55) * 4), lt);
      P(nate, { pos: V(4.2, 0, 1.0), dir: 1, expr: in_ ? "laugh" : "determined", armA: [2.6, 0.3], armB: [2.7, 0.2] });
      G.update(t, { cheer: in_ ? 1 : 0.4, ball: gymBall(bp, lt * 9), net: [0, in_ ? Math.exp(-(lt - 0.55) * 3) : 0] });
      kit.draw((g) => { g.save(); g.translate(0, -60); const x0 = 90, w = 900, y = 360, h = 110, al = clamp(1 - (lt - 0.6) / 0.3); if (al <= 0) { g.restore(); return; } g.globalAlpha = al;
        g.beginPath(); g.roundRect(40, 150, 1000, 380, 40); g.fillStyle = "rgba(8,12,28,.88)"; g.fill(); g.strokeStyle = "rgba(255,210,63,.6)"; g.lineWidth = 4; g.stroke();
        g.font = `96px "Bebas Neue", Impact`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd23f"; g.fillText(lt > 0.05 ? "PERFECT!" : "PULL-UP THREE AT THE BUZZER", 540, 230);
        g.beginPath(); g.roundRect(x0, y, w, h, 55); g.fillStyle = "#121a2e"; g.fill(); g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 4; g.stroke();
        g.beginPath(); g.roundRect(x0 + (0.5 - 0.085) * w, y + 10, 0.17 * w, h - 20, 40); g.fillStyle = "#3ddc84"; g.fill(); g.beginPath(); g.roundRect(x0 + (0.5 - 0.17 / 6) * w, y + 10, 0.17 / 3 * w, h - 20, 32); g.fillStyle = "#ffd23f"; g.fill();
        const nx = x0 + 0.5 * w; g.fillStyle = "#fff"; g.fillRect(nx - 7, y - 26, 14, h + 52); g.restore(); });
      if (in_) { kit.burst(rim, (lt - 0.55) / 0.5, 140); banner("COMETS WIN!", ORANGE, lt - 0.85, H * 0.22, 120, 3); }
      return R0({ capY: H * 0.84 });
    },

    // 24. Oh, and the mohawk? Real. (the team lifts Nate up, the cap flies off: a real mohawk)
    reveal(lt, sh, t) {
      const cam = use(G), D0 = sh.dur; G.focus(V(4, 0, 1), 12); G.crutches.visible = false; G.setBoard({ h: 43, g: 42, per: 4, clock: "0:00", hotH: true });
      G.update(t, { cheer: 1, ball: null });
      const wM = wordAt(sh, "s22", /^mohawk/i, 0.35), wR = wordAt(sh, "s22", /^real/i, 0.8), off = clamp((lt - wM + 0.1) / 0.6), up = 0.55 + Math.sin(t * 5) * 0.04;
      const np = V(4.4, up, 1.6);
      aim(cam, V(4.5, 1.65, 5.7), V(4.4, 1.5, 1.4), 40); hand(cam, 0.02, lt);
      P(off > 0.25 ? nateMo : nateHi, { pos: np, expr: lt > wR ? "smug" : "laugh", armA: [2.6, 0.3], armB: [2.7, 0.2], hatOff: off, look: [0, 0.2] });
      [0, 1, 2, 3].forEach((i) => P(mates[i], { pos: V(4.4 + [-0.8, -0.35, 0.35, 0.8][i], 0, 1.15 + (i % 2) * 0.12), expr: ["laugh", "grin", "laugh", "grin"][i], armA: [2.5, 0.4], armB: [2.6, 0.3], bounce: Math.abs(Math.sin(t * 8 + i)) * 0.5, dir: i < 2 ? 1 : -1 }));
      P(coach, { pos: V(5.6, 0, 0.6), dir: -1, expr: "laugh", armA: [2.5, 0.3], armB: [0.4, 0.4] });
      kit.confetti(lt + 2, 0.7);
      if (lt > wR) label(np.clone().add(V(0, 1.95, 0)), "REAL.", (lt - wR) / 0.35, "#ffd23f", 130);
      return R0({ capY: H * 0.84 });
    },
  };

  // the split screen (shots 12 and 13): the game's SEASON 1 IN REVIEW on top, the real gym below; L stamps both sides
  function split(lt, sh, t) {
    const cam = use(G); G.focus(V(0, 0, 4), 14); crutchesAt();
    const wL = wordAt(sh, "s10", /^three/i, 0.6), part = lt > wL ? 1 : 0, e = Math.max(0, lt - wL + 0.28);
    const losses = [Math.floor(e / 0.28) >= 1, Math.floor(e / 0.28) >= 2, Math.floor(e / 0.28) >= 3];
    G.setBoard({ h: [31, 28, 35][part], g: [44, 39, 47][part], per: 4, clock: "0:00", home: "COMETS", guest: ["HAWKS", "TIGERS"][part] });
    aim(cam, V(-0.5, 1.75, 11.2), V(-0.6, 1.95, 5.5), 40);
    benchNate({ expr: part ? "sad" : "worried", look: [-0.3, 0.2], armA: part ? [0.25, 2.3] : [0.35, 0.5] });
    [0, 2].forEach((i, j) => P(mates[i], { pos: V([-2.4, 0.4][j], 0, 6.02), sit: SIT, expr: "sad", armA: [0.3, 2.1], armB: [0.3, 0.5], dir: 1, tilt: 0.1 }));
    G.update(t, { cheer: 0, ball: null });
    kit.draw((g) => { g.save(); g.beginPath(); g.rect(0, 0, W, H * 0.47); g.clip(); g.translate(0, -40); reviewScreen(g, t, e, { ...S1, games: S1.games.slice(0, 4), hot: part ? [0, 1, 2] : null }); g.restore();
      g.fillStyle = "#0b0b10"; g.fillRect(0, H * 0.47 - 6, W, 12);
      kit.ink(g, "IN THE GAME", W * 0.5, H * 0.47 - 52, 60, "#ffd23f", -0.03, 1); kit.ink(g, "FOR REAL", W * 0.24, H * 0.47 + 70, 60, "#ffffff", -0.03, 1); });
    losses.forEach((on, i) => on && stamp("L", W * (0.55 + i * 0.15), H * 0.535, (e - (i + 1) * 0.28) / 0.25, "#ff5f6a", 130, -0.08 + i * 0.06));
    return R0({ capY: H * 0.91 });
  }

  const XF = {};
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { G.crutches.visible = false; D.desk.visible = false; D.stool.visible = false; G.ball.visible = false; G.bShadow.visible = false; return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "DRAFT YOUR OWN LEGEND", chips: [["LEGEND MAKER", "#ffb02e"]], tFree: a.t + 0.05, genres: [wt(a, /^legend/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
