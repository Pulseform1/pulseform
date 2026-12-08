// THE FINAL POINT. The village basketball final in Hoopsbury Square, 4-4, and in this final every point changes the
// rules. The champions, the Barrel twins (matching headbands, never lost), against two floppy kids who can't stand up
// straight. A giant beach ball floats over the roofs, a bowling ball goes through the stands, moon gravity lifts the
// whole square, the floor turns to ice and everyone slides into the fountain, a super bouncy ball hits every house in
// town, tiny players do tiny dunks. Last point: GIANT PLAYERS. The twins can't keep their balance; the kids have been
// falling over all game. They don't jump, they just fall, all the way to the hoop: hoop, backboard and half the
// stands, gone. End card: Flop Hoops on Pulsebox.
// Chaos grammar: hard cuts every 1-2 s, impact frames (a white flash with an ink starburst), camera shake, speed
// lines, whip pans, crash zooms, slow motion, comic sound words. Drawn people (paperfolk.js) in a cel-shaded square.
import * as THREE from "three";
import { createCourtSquare } from "../../sets/courtsquare.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 2.2; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };   // overshoot

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const TWIN = { ...BIG, h: 1.62, headR: 0.31, bw: 0.62, bh: 0.78, top: "#d8323a", bottom: "#f4f0e6", split: 0.36, pattern: "plain", patC: "#ffffff",
  hat: "headband", hatC: "#ffffff", band: "#d8323a", hair: "spiky", hairC: "#3a2418", brows: "#2a1a12" };
const KID1 = { ...BIG, h: 1.0, headR: 0.3, bw: 0.44, bh: 0.44, top: "#3aa0e0", bottom: "#ffd23f", split: 0.4, pattern: "stripes", patC: "#ffffff",
  hat: "none", hair: "curly", hairC: "#d8783a", freckles: true, brows: "#7a3a1a" };
const KID2 = { ...BIG, h: 1.08, headR: 0.29, bw: 0.46, bh: 0.46, top: "#4ac07a", bottom: "#6a4aa8", split: 0.42, pattern: "dots", patC: "#ffd23f",
  hat: "cap", hatC: "#ff8a3a", band: "#ffffff", hair: "bangs", hairC: "#3a2418", brows: "#2a1a12" };
const CROWD_C = ["#c8323a", "#3a6ab8", "#2f8a6a", "#e8a03a", "#7a4a8a", "#3a8aa8", "#b85a3a", "#5a7a3a", "#d8b05a", "#4a4a6a"];
const CROWD = (i) => ({ ...BIG, h: 1.26 + (i % 3) * 0.05 - (i % 5 === 4 ? 0.22 : 0), headR: 0.28, bw: 0.5 + (i % 2) * 0.06, bh: i % 5 === 4 ? 0.42 : 0.6,
  top: CROWD_C[i % 10], bottom: ["#2e3346", "#4a4038", "#3a3a46", "#24304a"][i % 4], split: 0.3, pattern: ["stripes", "buttons", "vest", "plain", "stripes", "suspenders", "plaid", "stripes", "apron", "dots"][i % 10],
  patC: i % 3 ? "#f2ece0" : "#24304a", apron: i % 10 === 8 ? "#f2eee4" : null,
  hat: ["cap", "none", "boater", "bonnet", "cap", "none", "bowler", "cap", "none", "boater"][i % 10], hatC: ["#2a3a5a", "#000", "#e6cf8a", "#f2e0c8", "#8a3a2a", "#000", "#3a3436", "#3a5a3a", "#000", "#e6cf8a"][i % 10], band: "#8a2a2e",
  hair: ["tuft", "bun", "none", "bangs", "sides", "pigtails", "none", "tuft", "bun", "sides"][i % 10], hairC: ["#3a2a22", "#2a2222", "#c8a050", "#6a3a22", "#8a8a8a", "#d8783a", "#2a2222", "#3a2a22", "#6a3a22", "#2a2222"][i % 10],
  mustache: [null, null, "#3a2a22", null, "#6a6a6a", null, "#2a2222", null, null, "#4a3226"][i % 10], brows: "#2a2222", freckles: i % 5 === 4, old: i % 4 === 3 });
// where the crowd sits: [tier, x]
const SEATS = [[0, -6], [0, -4], [0, -2], [0, 0.2], [0, 2], [0, 4], [0, 6], [1, -5], [1, -3], [1, -1], [1, 1], [1, 3], [1, 5], [2, -6], [2, -2], [2, 2], [2, 6]];
const RULES = ["BEACH BALL", "BOWLING BALL", "MOON GRAVITY", "ICE FLOOR", "SUPER BOUNCY", "TINY PLAYERS", "GIANT PLAYERS"];

export async function makeShots(renderer, tl) {
  const C = await createCourtSquare(renderer);
  celShade(C);
  C.scene.updateMatrixWorld(true);
  const kit = makeKit(tl, { C }), { P, use, wordAt, dofTo, head, mk } = kit;
  const twA = mk(TWIN, { res: 1.6 }), twB = mk(TWIN, { res: 1.6 }), kA = mk(KID1, { res: 1.6 }), kB = mk(KID2, { res: 1.6 });
  const twHi = mk(TWIN, { res: 3 }), kAHi = mk(KID1, { res: 3 }), kBHi = mk(KID2, { res: 3 });
  const crowd = SEATS.map((_, i) => mk(CROWD(i), { res: 0.9 }));
  const FL = C.FL;
  let T = 0;   // the film clock, for flicker in the doodles

  kit.onReset(() => { C.reset(); kit.all.forEach((c) => c.group.scale.setScalar(1)); C.setSign("CLASSIC", "CLASSIC", 1); C.setScore(0, 0); C.sign.visible = true; C.ball.rotation.set(0, 0, 0); C.ball.visible = true; });
  const big = (c, s) => { c.group.scale.setScalar(s); return c; };
  const headOf = (c) => c.group.position.clone().add(V(0, (c.spec.h - c.spec.headR * 0.9) * c.group.scale.x, 0));
  const POST = (o = {}) => ({ grade: { grain: 0.03, warm: o.warm ?? 0.32, ca: o.ca ?? 0.3 }, ...(o.dof ? o.dof : {}) });

  // ---- the crowd on the stand. fn(i, base) -> pose overrides; { stand: true } stands them up on the bench; { skip } hides
  const seat = (i) => { const [t, x] = SEATS[i]; return { y: 0.62 + t * 0.55, z: -5.55 - t * 0.7, x }; };
  const crowdAll = (fn = () => ({}), look = V(0, 1, 2)) => crowd.forEach((c, i) => { const s = seat(i), f = fn(i, s) || {}; if (f.skip) return;
    const st = f.stand, base = V(s.x, st ? s.y : s.y - 0.42, s.z + 0.1);
    P(c, { pos: base, dir: look.x >= s.x ? 1 : -1, expr: "neutral", sit: st ? 0 : 0.42, armA: [0.35, 0.3], armB: [0.35, 0.3], ...f }); });
  const laughO = (lt) => (i) => ({ expr: "laugh", laughTears: 0.6, bounce: Math.abs(Math.sin(lt * 11 + i)) * 0.03, armA: [0.6 + 0.2 * Math.sin(lt * 9 + i), 1.0], armB: [0.6, 1.0] });
  const cheerO = (lt) => (i) => ({ stand: true, expr: i % 3 ? "happy" : "laugh", bounce: Math.abs(Math.sin(lt * 10 + i * 1.3)) * 0.08, armA: [2.6 + Math.sin(lt * 11 + i) * 0.25, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.25, 0.2] });
  const gaspO = () => (i) => ({ stand: i % 2 === 0, expr: i % 3 ? "shock" : "surprised", armA: [2.2, 0.3], armB: [2.2, 0.3] });
  // a stand plank or a spectator thrown at time t0 with velocity v (gravity, lands on the cobbles and stops)
  const fly = (home, lt, t0, v, g = 9.8) => { const u = Math.max(0, lt - t0), p = home.clone().addScaledVector(v, u); p.y -= 0.5 * g * u * u; const land = p.y < 0.05; if (land) p.y = 0.05; return { p, u, land }; };
  const throwPiece = (pc, lt, t0, v, seed) => { if (lt < t0) return; const { p, u, land } = fly(pc.home, lt, t0, v); pc.m.position.copy(p); const sp = land ? Math.min(u, (v.y + Math.sqrt(v.y * v.y + 2 * 9.8 * pc.home.y)) / 9.8) : u; pc.m.rotation.set(sp * (5 + seed % 4), sp * (3 + seed % 3), sp * (4 + seed % 5)); };

  // ---- the chaos doodles
  // speed lines streaming in from the edges toward a point on screen (crash zooms, things flying at the lens)
  const speedR = (k, cx = W / 2, cy = H / 2, col = "255,255,255", n = 54) => { if (k <= 0.01) return; kit.draw((g) => { g.save(); const r = rng(1 + Math.floor(T * 24)); g.fillStyle = `rgba(${col},${0.85 * clamp(k)})`;
    for (let i = 0; i < n; i++) { const a = r() * TAU, r0 = 360 + r() * 420, r1 = 1500, w = 0.006 + r() * 0.012; g.beginPath(); g.moveTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1); g.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1); g.fill(); } g.restore(); }); };
  // streaks across the frame for a whip pan (ang: direction of travel, radians on screen)
  const speedH = (k, ang = 0) => { if (k <= 0.01) return; kit.draw((g) => { g.save(); const r = rng(7 + Math.floor(T * 24)); g.translate(W / 2, H / 2); g.rotate(ang); g.globalAlpha = clamp(k);
    for (let i = 0; i < 40; i++) { const y = (r() - 0.5) * H * 1.6, x = (r() - 0.5) * W * 1.6, L = 300 + r() * 700, th = 4 + r() * 14; g.fillStyle = r() < 0.7 ? "rgba(255,255,255,0.8)" : "rgba(29,27,31,0.55)"; g.fillRect(x - L / 2, y, L, th); } g.restore(); }); };
  // an impact frame: for ~0.1 s the frame goes white with a black ink starburst around p, then a ring pops outward
  const hitFrame = (lt, at, p, o = {}) => { const d = lt - at; if (d < 0 || d > 0.5) return 0;
    kit.draw((g) => { const [x, y] = p ? kit.toScreen(p) : [W / 2, H / 2]; g.save();
      if (d < 0.1) { g.fillStyle = d < 0.05 ? "rgba(255,255,255,0.92)" : "rgba(255,240,200,0.55)"; g.fillRect(0, 0, W, H); g.fillStyle = "#1d1b1f"; const r = rng(Math.floor(at * 100));
        for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + r() * 0.2, r0 = 120 + r() * 160, r1 = 1600, w = 0.03 + r() * 0.03; g.beginPath(); g.moveTo(x + Math.cos(a - w) * r1, y + Math.sin(a - w) * r1); g.lineTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); g.lineTo(x + Math.cos(a + w) * r1, y + Math.sin(a + w) * r1); g.fill(); } }
      const k = clamp(d / 0.35); g.globalAlpha = 1 - k; g.strokeStyle = o.col || "#ffffff"; g.lineWidth = 34 * (1 - k) + 4; g.beginPath(); g.arc(x, y, 80 + k * 620, 0, TAU); g.stroke(); g.restore(); });
    return d < 0.1 ? 1 : 0; };
  // a comic sound word that pops onto the screen
  const pow = (text, x, y, lt, at, o = {}) => { const d = lt - at, len = o.len ?? 0.8; if (d < 0 || d > len) return; const s = back(clamp(d / 0.16)), a = clamp((len - d) / 0.15);
    kit.draw((g) => kit.ink(g, text, x + Math.sin(d * 60) * 6 * (1 - clamp(d / 0.3)), y, (o.px ?? 150) * s, o.col || "#ffd23f", o.rot ?? -0.12, a)); };
  // the rule title card: the sign's new rule, slammed on screen in big letters
  const ruleCard = (text, lt, at, o = {}) => { const d = lt - at, len = o.len ?? 0.9; if (d < 0 || d > len) return; const s = back(clamp(d / 0.18)), a = clamp((len - d) / 0.14);
    kit.draw((g) => { g.save(); g.globalAlpha = a * 0.9; g.fillStyle = o.bg || "#ff7a1a"; g.translate(W / 2, o.y ?? H * 0.38); g.rotate(-0.06); g.fillRect(-W * 0.6, -120 * s, W * 1.2, 240 * s); g.restore();
      kit.ink(g, "NEW RULE", W / 2, (o.y ?? H * 0.38) - 70 * s, 64 * s, "#ffffff", -0.06, a); kit.ink(g, text, W / 2, (o.y ?? H * 0.38) + 30 * s, (o.px ?? 128) * s, "#ffd23f", -0.06, a); }); };
  // a stamp (UNDEFEATED)
  const stamp = (text, x, y, lt, at, col = "#e8302a") => { const d = lt - at; if (d < 0) return; const s = lerp(2.4, 1, eo(d / 0.14));
    kit.draw((g) => { g.save(); g.translate(x, y); g.rotate(-0.18); g.scale(s, s); g.globalAlpha = clamp(d / 0.08); g.strokeStyle = col; g.lineWidth = 14; g.strokeRect(-330, -80, 660, 160);
      g.font = `400 112px 'Luckiest Guy', Nunito`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(text, 0, 8); g.restore(); }); };
  // dizzy stars round a head
  const dizzy = (p, lt, k = 1) => { if (k <= 0) return; kit.draw((g) => { const [x, y] = kit.toScreen(p); for (let i = 0; i < 4; i++) { const a = lt * 6 + i * TAU / 4; kit.ink(g, "★", x + Math.cos(a) * 90, y - 40 + Math.sin(a) * 26, 54, "#ffd23f", 0, k); } }); };
  // time in a shot, slowed between a and b by factor f (slow motion)
  const slow = (lt, a, b, f) => (lt < a ? lt : lt < b ? a + (lt - a) * f : a + (b - a) * f + (lt - b));
  // cut points inside a shot: which part are we in, and how far into it
  const part = (lt, cuts) => { let i = 0; while (i < cuts.length && lt >= cuts[i]) i++; const t0 = i ? cuts[i - 1] : 0; return [i, lt - t0]; };
  const cutFx = (lt, cuts, amt = 0.35) => { for (const c of cuts) if (lt >= c && lt < c + 0.06) return amt; return 0; };

  // the default players on court
  const PL = { twA: V(-2.2, FL, 0.6), twB: V(-3.4, FL, -0.6), kA: V(2.4, FL, 0.8), kB: V(3.4, FL, -0.4) };
  // where a drawn hand is (screen-right is +x for a camera looking down -z): side +1 = armB, the same sums as paperfolk
  const handAt = (c, dir, side, [a, bend], walk = 0, amt = 0) => { const S2 = c.spec, legL = S2.h - S2.headR * 1.72 - S2.bh, shY = legL + S2.bh - S2.bh * 0.18, shX = S2.bw * 0.44;
    const ang = a + (amt ? Math.sin(walk * TAU) * 0.38 * amt * side : 0), L1 = S2.bh * 0.42, L2 = S2.bh * 0.4, ex = side * shX + side * Math.sin(ang) * L1, ey = shY - Math.cos(ang) * L1;
    return c.group.position.clone().add(V(dir * (ex + side * Math.sin(ang + bend) * L2) * c.group.scale.x, (ey - Math.cos(ang + bend) * L2) * c.group.scale.x, 0.02)); };

  const SH = {
    // 1. This was the craziest basketball final ever played.
    // A bowling ball bursts out of the stand straight at the lens (impact frame), whip, and the whole square is floating.
    hook(lt, sh) {
      const cam = use(C), D = sh.dur; C.setMood("gold"); C.setScore(2, 3);
      const cuts = [Math.min(1.25, D * 0.4)], [pi, pl] = part(lt, cuts); let fx = { flash: cutFx(lt, cuts, 0.5), black: 0 };
      if (pi === 0) {
        C.focus(V(0, 0, -4), 12); C.setBall("bowling", 1.6); C.setSign("BOWLING BALL", "BOWLING BALL", 1);
        const hit = 0.12, k = clamp(pl / cuts[0]), bp = V(lerp(-1.6, 0.25, k), lerp(1.2, 1.55, k), lerp(-6.2, 3.4, eo(k * 0.9))); C.ball.position.copy(bp); C.ball.rotation.x = -pl * 20;
        // the stand bursts where it came through
        C.stand.pieces.forEach((pc, q) => { const dx = pc.home.x + 1.4; if (Math.abs(dx) < 2.6) throwPiece(pc, pl, hit + Math.abs(dx) * 0.03, V(dx * 2.2, 4 + (q % 3) * 1.5, 4.5 + (q % 4)), q); });
        C.burst("plank", V(-1.5, 1.0, -5.8), pl - hit, 3, { n: 18, speed: 9, up: 0.7, dir: V(0.1, 0, 1), fan: 2.2 });
        C.burst("dust", V(-1.5, 0.8, -6), pl - hit, 4, { n: 14, speed: 4, size: 0.8 });
        crowdAll((i, s) => { if (Math.abs(s.x + 1.4) < 2.4) { const v = V((s.x + 1.4) * 2.5, 5 + (i % 3), 3 + (i % 2) * 2), f = fly(V(s.x, s.y - 0.3, s.z), pl, hit, v); return { pos: f.p, sit: 0, expr: "shock", roll: f.u * (i % 2 ? 7 : -7), armA: [2.8, 0.2], armB: [2.4, 0.4] }; }
          return { ...gaspO()(i), stand: true }; }, V(0, 1, 6));
        P(twA, { pos: V(1.8, FL, -1.6), dir: -1, expr: "shock", armA: [2.4, 0.2], armB: [2.4, 0.2] }); P(kA, { pos: V(-3.6, FL, -1.4), dir: 1, expr: "shock", roll: 0.3, armA: [2.6, 0.2], armB: [2.2, 0.2] });
        aim(cam, V(0.3, 1.5, 5.2), V(-0.6, 1.3, -4), lerp(44, 34, k)); shake(cam, 0.06 * (1 - clamp(pl / 0.4)), T); hand(cam, 0.02, lt);
        fx.flash = Math.max(fx.flash, hitFrame(pl, hit, V(-1.5, 1.0, -5.8)) * 0.5); speedR(sm(0.3, cuts[0], pl), ...kit.toScreen(bp));
        if (pl > cuts[0] - 0.12) speedH(1, 0);
        return { post: POST({ ca: 0.6 }), fx, capY: H * 0.18 };
      }
      // the whole square floats: players, the ball, apples, over the rooftops
      C.focus(V(0, 5, 0), 18); C.setBall("basket", 1.2); C.setSign("MOON GRAVITY", "MOON GRAVITY", 1);
      const u = pl, fl = (c, p, ph, roll, o = {}) => P(c, { pos: p.clone().add(V(Math.sin(u * 0.9 + ph) * 0.3 - p.x * 0.35, -1.2, Math.sin(u * 1.3 + ph) * 0.25 + 3.2)), roll: roll + u * (ph % 2 ? 0.5 : -0.4), armA: [2.7, 0.3], armB: [2.3, 0.6], ...o });
      fl(twA, V(-1.6, 6.2, 0), 1, 0.5, { dir: 1, expr: "shock" }); fl(twB, V(-3.4, 4.6, -1.5), 2, -0.4, { dir: 1, expr: "surprised" });
      fl(kA, V(1.4, 5.4, 0.8), 3, -0.9, { dir: -1, expr: "laugh" }); fl(kB, V(3.2, 7.0, -0.8), 4, 1.4, { dir: -1, expr: "happy" });
      crowdAll((i, s) => i % 3 === 0 ? { pos: V(s.x, s.y + 1.5 + (i % 4) * 0.9 + u * 0.5, s.z), sit: 0, roll: Math.sin(u + i) * 0.8, expr: "shock", armA: [2.6, 0.2], armB: [2.6, 0.2] } : { ...gaspO()(i) });
      C.ball.position.set(0.2, 6.4 + u * 0.3, 0.2); C.ball.rotation.set(u, u * 0.6, 0);
      C.apples.forEach((a, q) => { if (q > 12) return; a.visible = true; a.position.set(-5 + q * 0.9, 3.2 + (q % 4) * 0.8 + u * 0.4, 1.5 + (q % 3)); });
      const k = clamp(pl / Math.max(0.5, D - cuts[0]));
      aim(cam, V(lerp(1.6, 0.6, k), 1.6, lerp(9.6, 9.0, k)), V(0, lerp(5.2, 5.6, k), 2.5), lerp(46, 42, k)); hand(cam, 0.03, lt);
      if (pl < 0.15) speedH(1 - pl / 0.15, 0);
      return { post: POST(), fx, capY: H * 0.8 };
    },

    // 2. The champs: the Barrel twins. Never lost a game.
    champs(lt, sh) {
      const cam = use(C), D = sh.dur; C.setMood("gold"); C.focus(V(0, 0, 0), 10); C.setScore(0, 0);
      const nv = wordAt(sh, "s1", /^never/i, 0.6), bt = wordAt(sh, "s1", /^barrel/i, 0.35), sl = slow(lt, 0, D, 0.35);
      // slow-motion strut toward the lens, one spinning the ball on a finger; the crowd on its feet
      const z = lerp(-1.2, 1.4, sl / D * 2.2), stp = sl * 1.6;
      P(twA, { pos: V(-0.6, FL, z), dir: 1, expr: "smug", walk: stp, amt: 0.8, armA: [0.4, 0.4], armB: [2.3, 0.05] });
      P(twB, { pos: V(0.75, FL, z - 0.5), dir: -1, expr: lt > nv ? "grin" : "smug", walk: stp + 0.5, amt: 0.8, armA: [0.3, 1.6], armB: [0.3, 1.6] });
      C.ball.position.copy(handAt(twA, 1, 1, [2.3, 0.05], stp, 0.8)).add(V(0, 0.24, 0)); C.ball.rotation.set(0, lt * 22, 0.3);
      crowdAll(cheerO(lt), V(0, 1, 4));
      const k = ease(clamp(lt / D));
      aim(cam, V(lerp(0.4, 0.1, k), lerp(0.5, 0.7, k), lerp(7.4, 6.2, k)), V(0, lerp(1.25, 1.2, k), z - 0.5), lerp(40, 38, k)); hand(cam, 0.01, lt);
      kit.sparkle(C.ball.position.clone(), lt, 1, 90);
      if (lt > bt) { const tw = [twA, twB]; tw.forEach((c) => kit.lines(headOf(c), lt, 0.5)); }
      stamp("UNDEFEATED", W / 2, H * 0.66, lt, nv + 0.05);
      return { post: POST({ dof: dofTo(headOf(twA), 0.0012, 0.012) }), fx: { flash: lt > nv && lt < nv + 0.08 ? 0.35 : 0, black: 0 }, capY: H * 0.18 };
    },

    // 3. Their opponents: two kids who can't even stand up straight.
    kids(lt, sh) {
      const cam = use(C), D = sh.dur; C.setMood("gold"); C.focus(V(2, 0, 0), 8);
      const st = wordAt(sh, "s2", /^stand/i, 0.7), bonk = Math.max(0.6, wordAt(sh, "s2", /^two/i, 0.35)), trip = st - 0.15;
      // kid A dribbles... the ball comes up and bonks him; he flops flat. Kid B runs to help, trips on him, lands on top
      const dr = lt < bonk;
      const by = dr ? FL + 0.2 + Math.abs(Math.sin(lt * 9)) * 0.75 : null;
      const fallA = eo(clamp((lt - bonk - 0.05) / 0.35));
      P(kAHi, { pos: V(2.0, FL, 0.4), dir: 1, expr: dr ? "determined" : lt < bonk + 0.5 ? "shock" : "wobble", roll: fallA * 1.52, armA: dr ? [0.6, 0.6] : [2.6, 0.3], armB: dr ? [0.9, 0.4] : [2.8, 0.2], bounce: 0 });
      if (dr) C.ball.position.set(2.32, by, 0.45); else { const u = lt - bonk, f = fly(V(2.3, 1.1, 0.45), lt, bonk, V(1.6, 4.2, 0.4)); C.ball.position.copy(f.p); if (f.land) C.ball.position.y = 0.2 + Math.abs(Math.sin(u * 7)) * 0.4 * Math.exp(-u * 1.6) + FL; }
      const runK = clamp(lt / trip), fallB = eo(clamp((lt - trip) / 0.3));
      P(kB, { pos: V(lerp(4.6, 2.55, runK), FL + fallB * 0.18, 0.5), dir: -1, expr: lt < trip ? "worried" : "shock", walk: lt * 2.6 * (1 - fallB), amt: 1 - fallB, roll: -fallB * 1.5 * (-1), armA: [2.5, 0.3], armB: [2.5, 0.3] });
      P(twA, { pos: V(-1.6, FL, -1.8), dir: 1, expr: lt > bonk ? "laugh" : "smug", laughTears: lt > bonk ? 0.8 : 0, bounce: lt > bonk ? Math.abs(Math.sin(lt * 12)) * 0.03 : 0, armA: [0.8, 1.4], armB: [0.4, 0.5] });
      P(twB, { pos: V(-2.6, FL, -2.2), dir: 1, expr: lt > bonk ? "laugh" : "smug", laughTears: 0.5, armA: [0.4, 0.5], armB: [1.4, 1.2] });
      crowdAll((i) => (lt > bonk + 0.1 ? laughO(lt)(i) : { expr: "smile" }), V(2, 1, 2));
      const k = clamp(lt / D);
      aim(cam, V(lerp(3.2, 2.9, k), lerp(1.0, 0.9, k), lerp(4.2, 3.6, k)), V(2.3, 0.62, 0.2), 40); hand(cam, 0.012, lt);
      if (lt > bonk && lt < bonk + 0.3) shake(cam, 0.03, T);
      pow("BONK!", W * 0.66, H * 0.36, lt, bonk, { col: "#ffffff", rot: 0.15 }); pow("FLOP!", W * 0.36, H * 0.46, lt, trip + 0.3, { col: "#ff7a1a" });
      if (lt > bonk + 0.4) dizzy(headOf(kAHi).add(V(0.4, -0.55, 0)), lt, clamp((lt - bonk - 0.4) * 3));
      return { post: POST({ dof: dofTo(V(2.3, 0.4, 0.4), 0.001, 0.01) }), fx: { flash: hitFrame(lt, bonk, C.ball.position.clone()) * 0.3, black: 0 }, capY: H * 0.18 };
    },

    // 4. But in this final, every point changes the rules.
    rules(lt, sh) {
      const cam = use(C), D = sh.dur; C.setMood("gold"); C.focus(V(0, 3, -2), 12);
      const ev = wordAt(sh, "s3", /^every/i, 0.45), ru = wordAt(sh, "s3", /^rules/i, 0.85);
      // the sign spins faster and faster, the rules flickering past; crash zoom into it on "rules"
      // the board flips over to the next rule, faster and faster (each flip is quick, the text sits flat and readable
      // in between); it lands on "???" well before the crash zoom and stays put
      const sEnd = Math.max(ev + 0.3, ru - 0.75), spin = sm(ev - 0.3, sEnd, lt), x = clamp(lt - (ev - 0.3), 0, sEnd - (ev - 0.3)), ph = 2.2 * x + 2.6 * x * x;
      const idx = Math.floor(ph), f = ph - idx, fk = lt >= sEnd ? clamp((lt - sEnd) / 0.22) : f > 0.72 ? (f - 0.72) / 0.28 : 0;
      if (lt < ev - 0.3) C.setSign("CLASSIC", "CLASSIC", 1, { sub: "THIS RULE" });
      else if (lt < sEnd) C.setSign(RULES[idx % RULES.length], RULES[(idx + 1) % RULES.length], fk, { sub: "NEXT RULE" });
      else C.setSign(RULES[idx % RULES.length], "???", fk >= 1 ? 1 : fk, { sub: "NEXT RULE", col: "#ff7a1a" });
      Object.entries(PL).forEach(([k2, p]) => P({ twA, twB, kA, kB }[k2], { pos: p, dir: p.x < 0 ? 1 : -1, back: true, expr: "look", look: [0, 1] }));
      crowdAll((i) => ({ expr: "surprised", look: [0, 1] }), V(0, 1, 0));
      const z = eo(clamp((lt - ru + 0.1) / 0.25)), k = clamp(lt / D);
      aim(cam, V(lerp(0.6, 0.2, k), lerp(1.4, 2.2, k) + z * 2.5, lerp(7.5, 6.5, k) - z * 3.2), V(0, 6.0, -3.2), lerp(lerp(44, 38, k), 22, z));
      if (lt > ev) shake(cam, 0.012 * spin, T);
      speedR(z * (1 - sm(ru + 0.3, ru + 0.7, lt)), W / 2, H * 0.4);
      return { post: POST(), fx: { flash: lt > ru && lt < ru + 0.07 ? 0.5 : 0, black: 0 }, capY: H * 0.72 };
    },

    // 5. Point one: a giant beach ball. It floated over the roofs.
    beach(lt, sh) {
      const cam = use(C), D = sh.dur; C.setMood("gold"); C.setSign("BEACH BALL", "BEACH BALL", 1); C.setScore(0, 0);
      const fl = wordAt(sh, "s4", /^floated/i, 0.55), cuts = [Math.max(0.9, fl - 0.35)], [pi, pl] = part(lt, cuts); C.setBall("beach", 2.4); const R = C.BALLR.beach * 2.4;
      if (pi === 0) {
        // the beach ball drops onto court, bounces huge, a twin leaps and clings on as it lifts
        C.focus(V(0, 1, 0), 10); const u = lt, drop = clamp(u / 0.35);
        const by = u < 0.35 ? lerp(8, R + FL, drop * drop) : R + FL + Math.abs(Math.sin((u - 0.35) * 3.2)) * 1.2 + Math.max(0, u - 0.6) * 1.4;
        C.ball.position.set(0, by, 0); C.ball.rotation.set(u * 0.8, u * 0.4, 0);
        const grab = u > 0.55;
        P(twA, { pos: grab ? V(0.05, by - R - 1.4, 0.4) : V(-1.4 + u * 1.6, FL + Math.max(0, Math.sin((u - 0.2) * 4)) * 0.6, 0.5), dir: 1, expr: grab ? "worried" : "determined", armA: [3.0, 0.1], armB: [2.9, 0.1], roll: grab ? Math.sin(u * 5) * 0.2 : 0 });
        P(kA, { pos: V(1.6, FL, 0.4), dir: -1, expr: "shock", armA: [2.6, 0.3], armB: [2.6, 0.3], roll: 0.15 }); P(kB, { pos: V(2.6, FL, -0.4), dir: -1, expr: "surprised", armA: [1.8, 0.3], armB: [0.4, 0.4] });
        P(twB, { pos: V(-2.6, FL, -0.6), dir: 1, expr: "shock", armA: [2.4, 0.2], armB: [2.4, 0.2] });
        crowdAll(gaspO(), V(0, 2, 0));
        aim(cam, V(0.5, 1.2, 6.8), V(0, lerp(1.6, by * 0.8, sm(0.4, cuts[0], u)), 0), 42); hand(cam, 0.012, lt);
        if (u > 0.35 && u < 0.5) shake(cam, 0.03, T);
        pow("BOING!", W * 0.7, H * 0.55, lt, 0.36, { col: "#ff4fb0" });
        ruleCard("BEACH BALL", lt, 0.0, { len: 0.7, y: H * 0.36 });
        return { post: POST(), fx: { black: 0 }, capY: H * 0.8 };
      }
      // wide from the square: ball and twin drifting high over the red roofs; the other twin jumping uselessly below
      C.focus(V(-1, 5, -2), 18); const u = pl, bp = V(lerp(0.2, -1.6, u / 3), 6.2 + u * 1.4, lerp(1.5, -1.5, u / 3));
      C.ball.position.copy(bp); C.ball.rotation.set(u * 0.6, u * 0.3, 0);
      P(twA, { pos: bp.clone().add(V(0.1, -R - 1.4, 0.5)), dir: 1, expr: "shock", armA: [3.0, 0.1], armB: [2.9, 0.1], roll: Math.sin(u * 4) * 0.25 });
      P(twB, { pos: V(-1.6, FL + Math.abs(Math.sin(u * 6)) * 0.7, -0.6), dir: -1, expr: "worried", armA: [2.9, 0.1], armB: [2.9, 0.1] });
      P(kA, { pos: V(0.8, FL, 0.6), dir: -1, expr: "laugh", armA: [2.6, 0.3], armB: [0.4, 0.4] }); P(kB, { pos: V(1.8, FL, 0.2), dir: -1, expr: "happy", roll: 0.5, armA: [2.6, 0.3], armB: [2.6, 0.3] });
      crowdAll((i) => ({ ...gaspO()(i), stand: true, armB: [2.8, 0.1] }), V(-3, 3, -6));
      aim(cam, V(2.2, 0.9, 8.2), bp.clone().add(V(0, -1.4, 0)), 50); hand(cam, 0.02, lt);
      return { post: POST(), fx: { flash: cutFx(lt, cuts, 0.35), black: 0 }, capY: H * 0.82 };
    },

    // 6. Then a bowling ball. It went straight through the stands.
    bowling(lt, sh) {
      const cam = use(C), D = sh.dur; C.setMood("gold"); C.setSign("BOWLING BALL", "BOWLING BALL", 1); C.setScore(1, 1); C.setBall("bowling", 1.4);
      const sg = wordAt(sh, "s5", /^straight/i, 0.55), cuts = [Math.max(0.8, sg - 0.3)], [pi, pl] = part(lt, cuts);
      if (pi === 0) {
        // the twin heaves it: crouch, swing, launch; the floor cracks where it lands
        C.focus(V(-2, 0, 0), 8); const sw = sm(0.1, cuts[0] * 0.7, lt), rel = cuts[0] * 0.72;
        P(twHi, { pos: V(-2.6, FL, 0.6), dir: 1, expr: "determined", crouch: 1 - sw * 0.7, sweat: 1, armA: [lerp(-0.6, 2.4, sw), 0.1], armB: [lerp(-0.6, 2.4, sw), 0.1] });
        const bp = lt < rel ? twHi.group.position.clone().add(V(0.62, lerp(0.35, 1.5, sw), 0.1)) : fly(V(-2.1, 1.9, 0.7), lt, rel, V(6, 1, -3.2)).p;
        C.ball.position.copy(bp); C.ball.rotation.z = -lt * 12;
        P(kA, { pos: V(0.8, FL, 0.4), dir: -1, expr: "shock", armA: [2.6, 0.3], armB: [2.6, 0.3] });
        crowdAll(gaspO(), V(-2, 1, 0));
        aim(cam, V(-1.2, 0.7, 3.6), V(-2.4, 1.0, 0.4), 40); hand(cam, 0.012, lt);
        ruleCard("BOWLING BALL", lt, 0.0, { len: 0.6, y: H * 0.34, bg: "#3a3a8a" });
        return { post: POST({ dof: dofTo(headOf(twHi), 0.0012, 0.012) }), fx: { black: 0 }, capY: H * 0.82 };
      }
      // along the stand: the ball ploughs through the benches, planks and people going up like popcorn; slow motion
      C.focus(V(0, 1, -6), 12);
      const u = slow(pl, 0.35, 1.2, 0.3), bx = lerp(-9, 9, u / 1.6), bp = V(bx, 0.9, -6.2); C.ball.position.copy(bp); C.ball.rotation.z = -u * 25;
      C.stand.pieces.forEach((pc, q) => { const t0 = (pc.home.x + 9) / 18 * 1.6 - 0.05; throwPiece(pc, u, t0, V(2.5 + (q % 3), 4 + (q % 4) * 1.2, 2 + (q % 5) * 0.7), q); });
      crowdAll((i, s) => { const t0 = (s.x + 9) / 18 * 1.6; if (u < t0) return { expr: i % 2 ? "shock" : "surprised", armA: [2.2, 0.3], armB: [2.2, 0.3] };
        const f = fly(V(s.x, s.y - 0.3, s.z), u, t0, V(2 + (i % 3), 6 + (i % 4), 2.5 + (i % 3) * 0.6)); return { pos: f.p, sit: 0, expr: "shock", roll: f.land ? (i % 2 ? 1.5 : -1.5) : f.u * (i % 2 ? 8 : -8), armA: [2.8, 0.2], armB: [2.5, 0.5] }; }, V(0, 1, 6));
      C.burst("dust", bp.clone().setY(0.4), 0.3, 6, { n: 10, speed: 2, size: 0.7 });
      const k = clamp(pl / (D - cuts[0]));
      aim(cam, V(lerp(-3, 4, k), 2.0, 1.8), V(bx * 0.8, 1.6, -6), 46); shake(cam, 0.03, T);
      const tHit = 0.15; let fl2 = hitFrame(pl, tHit, bp);
      speedH(0.5 * (1 - sm(0.35, 0.45, pl)), 0);
      pow("CRASH!", W * 0.5, H * 0.3, pl, 0.1, { col: "#ff7a1a", px: 180, len: 1.4 });
      return { post: POST({ ca: 0.5 }), fx: { flash: fl2 * 0.4 + cutFx(lt, cuts, 0.3), black: 0 }, capY: H * 0.8 };
    },

    // 7. Moon gravity! Everybody floated over the market.
    moon(lt, sh) {
      const cam = use(C), D = sh.dur; C.setMood("gold"); C.setSign("MOON GRAVITY", "MOON GRAVITY", 1); C.setScore(2, 1); C.setBall("basket", 1.2); C.focus(V(0, 4, 6), 16);
      const k = clamp(lt / D), up = eo(clamp(lt / 1.2)) * 3 + lt * 0.6;
      // the players and half the crowd drift up and over the market stalls, apples and the ball floating with them
      const fl = (c, x, z, h, ph, o = {}) => P(c, { pos: V(x + Math.sin(lt + ph) * 0.3, FL + h * up + Math.sin(lt * 1.4 + ph) * 0.2, z), roll: Math.sin(lt * 0.8 + ph) * 0.9 + (ph % 2 ? lt * 0.6 : -lt * 0.4), armA: [2.8, 0.2], armB: [2.4, 0.5], ...o });
      fl(twA, -1.8, 5.0, 1.2, 1, { dir: 1, expr: "shock" }); fl(twB, -3.6, 6.2, 0.8, 2, { dir: 1, expr: "worried" }); fl(kA, 1.2, 5.6, 1.4, 3, { dir: -1, expr: "laugh" }); fl(kB, 2.8, 4.6, 1.0, 4, { dir: -1, expr: "happy" });
      crowdAll((i, s) => i % 2 === 0 ? { pos: V(s.x * 0.8, s.y + (0.4 + (i % 3) * 0.3) * up * 1.6, s.z + up * 2.2), sit: 0, roll: Math.sin(lt + i) * 1.2, expr: i % 4 ? "happy" : "shock", armA: [2.8, 0.2], armB: [2.6, 0.2] } : { expr: "shock", armA: [2.2, 0.3], armB: [2.2, 0.3] }, V(0, 3, 6));
      C.ball.position.set(0, FL + 1.5 * up + 0.5, 5); C.ball.rotation.set(lt, lt * 0.5, 0);
      C.apples.forEach((a, q) => { a.visible = true; const s = C.stalls[q % 4]; a.position.copy(s.position).add(V(-1 + (q % 5) * 0.5, 1.1 + up * (0.4 + (q % 4) * 0.35), (q % 3) * 0.3)); a.rotation.set(lt * 2 + q, lt + q, 0); });
      aim(cam, V(lerp(-2.4, -1.4, k), lerp(1.8, 2.4, k), lerp(12.5, 11.8, k)), V(0, lerp(5.0, 6.0, k), 4), lerp(54, 50, k)); hand(cam, 0.03, lt);
      ruleCard("MOON GRAVITY", lt, 0.0, { len: 0.65, y: H * 0.3, bg: "#6a4ab8" });
      return { post: POST(), fx: { black: 0 }, capY: H * 0.82 };
    },

    // 8. Ice floor! Both teams slid right into the fountain.
    ice(lt, sh) {
      const cam = use(C), D = sh.dur; C.setMood("gold"); C.setSign("ICE FLOOR", "ICE FLOOR", 1); C.setScore(2, 2); C.setIce(true); C.setBall("basket", 1.2);
      const fo = wordAt(sh, "s7", /^fountain/i, 0.8), cuts = [Math.max(0.9, fo - 0.75)], [pi, pl] = part(lt, cuts);
      if (pi === 0) {
        // all four skate out of control toward the far end, spinning
        C.focus(V(4, 0, 0), 12); const u = lt, sx = (o) => lerp(-1 + o, 9 + o, eo(u / (cuts[0] + 0.4)));
        [[twA, -1.0, 0.5, 1], [twB, -2.2, -0.6, 2], [kA, 0.4, 0.9, 3], [kB, 1.3, -0.3, 4]].forEach(([c, o, z, ph]) => P(c, { pos: V(sx(o), FL, z), dir: 1, expr: ph > 2 ? "laugh" : "shock", roll: Math.sin(u * 9 + ph) * 0.6 - 0.25, armA: [2.0 + Math.sin(u * 12 + ph) * 0.6, 0.2], armB: [1.4 + Math.cos(u * 11 + ph) * 0.8, 0.2] }));
        C.ball.position.set(sx(2.2), FL + 0.25, 0.2); C.ball.rotation.z = -u * 14;
        crowdAll(gaspO(), V(6, 1, 0));
        const tx = sx(0); aim(cam, V(tx - 1.2, 1.1, 4.6), V(tx + 0.6, 0.6, 0), 44); hand(cam, 0.015, lt);
        speedH(0.55, 0); ruleCard("ICE FLOOR", lt, 0.0, { len: 0.6, y: H * 0.34, bg: "#3aa0e0" });
        if (lt < 0.15) C.burst("drop", V(0, 0.4, 0), lt * 3, 8, { n: 30, speed: 3, size: 0.06 });
        return { post: POST({ warm: 0.2 }), fx: { black: 0 }, capY: H * 0.8 };
      }
      // the fountain: four bodies sail over the rim, a huge splash
      C.focus(V(13, 0, 1), 8); const u = pl, sp = 0.35, F = C.fountain.position;
      const land = (c, o, z, ph) => { const k = clamp(u / sp + o * 0.12); const p = V(lerp(9.5, F.x + (o - 1.5) * 0.6, k), FL + Math.sin(k * Math.PI) * 1.6 + (k >= 1 ? 0.0 : 0), F.z + z);
        if (k >= 1) p.y = 0.2 + Math.sin(u * 4 + ph) * 0.05; P(c, { pos: p, dir: 1, expr: k >= 1 ? (ph > 2 ? "laugh" : "cry") : "shock", roll: k < 1 ? -k * 2 : 0, tears: k >= 1 && ph <= 2 ? 0.7 : 0, armA: [2.6, 0.3], armB: [2.4, 0.3] }); };
      land(twA, 0, -0.8, 1); land(twB, 1, 0.6, 2); land(kA, 2, -0.2, 3); land(kB, 3, 1.0, 4);
      C.ball.position.copy(F).add(V(0.4, 3.2 - u * 1.5, 0)); if (C.ball.position.y < 0.6) C.ball.position.y = 0.62;
      C.burst("drop", F.clone().add(V(0, 0.6, 0)), u - sp, 9, { n: 70, speed: 7, up: 1.15, spread: 0.6, size: 0.12 });
      aim(cam, F.clone().add(V(-3.6, 2.0, 6.8)), F.clone().add(V(-0.4, 1.1, 0)), 42); hand(cam, 0.015, lt);
      if (u > sp && u < sp + 0.4) shake(cam, 0.035, T);
      pow("SPLASH!", W * 0.5, H * 0.32, u, sp, { col: "#6ac8f0", px: 170, len: 1.2 });
      return { post: POST({ warm: 0.25 }), fx: { flash: hitFrame(u, sp, F.clone().add(V(0, 1, 0)), { col: "#bfe8ff" }) * 0.35 + cutFx(lt, cuts, 0.3), black: 0 }, capY: H * 0.78 };
    },

    // 9. Super bouncy! The ball bounced off every house in town.
    bouncy(lt, sh) {
      const cam = use(C), D = sh.dur; C.setMood("gold"); C.setSign("SUPER BOUNCY", "SUPER BOUNCY", 1); C.setScore(3, 2); C.setBall("bouncy", 4.4); C.focus(V(0, 4, 0), 24);
      // a ricochet path between house walls, a roof, the bell tower; the camera whips after it
      const PTS = [V(0, 0.4, 0), V(-6, 5, -10.8), V(8, 3, -10.8), V(17, 6, -1), V(9, 4, 13.3), V(-6, 7, 13.3), V(-18, 4, 2), V(-19, 15.5, -12.5), V(-6, 6.0, -11), V(-2.2, 1.9, 0.4)];
      const N = PTS.length - 1, segT = D / N, q = Math.min(N - 1, Math.floor(lt / segT)), f = clamp((lt - q * segT) / segT);
      const a = PTS[q], b = PTS[q + 1], bp = a.clone().lerp(b, f); bp.y += Math.sin(f * Math.PI) * 2.2; C.ball.position.copy(bp); C.ball.rotation.set(lt * 20, lt * 13, 0);
      // the camera stays near the middle of the square and whips to follow (late, then catching up)
      const look = a.clone().lerp(b, ease(clamp(f * 1.25))).lerp(bp, 0.6); look.y += 0.3;
      { const cp = V(0.3, 1.3, 7.4).lerp(bp, 0.2); cp.y = Math.min(cp.y, 2.6); aim(cam, cp, look, 52); } hand(cam, 0.02, lt);
      // a fading trail behind the ball
      kit.draw((g) => { g.save(); g.lineCap = "round"; for (let i = 1; i < 9; i++) { const t2 = Math.max(0, lt - i * 0.035), q2 = Math.min(N - 1, Math.floor(t2 / segT)), f2 = clamp((t2 - q2 * segT) / segT), p2 = PTS[q2].clone().lerp(PTS[q2 + 1], f2); p2.y += Math.sin(f2 * Math.PI) * 2.2;
        const [x, y] = kit.toScreen(p2); g.globalAlpha = 0.5 * (1 - i / 9); g.fillStyle = "#ff4fb0"; g.beginPath(); g.arc(x, y, 34 * (1 - i / 10), 0, TAU); g.fill(); } g.restore(); });
      const whipK = 1 - clamp(f * 3); speedH(whipK * 0.8, Math.atan2(0, b.x - a.x >= 0 ? 1 : -1));
      // the four players spin round on the spot to follow it, dizzy
      Object.entries(PL).forEach(([k2, p], i) => P({ twA, twB, kA, kB }[k2], { pos: p, dir: Math.sin(lt * 4 + i) > 0 ? 1 : -1, back: Math.cos(lt * 4 + i) > 0.5, expr: "shock", armA: [2.2, 0.3], armB: [2.2, 0.3], roll: Math.sin(lt * 6 + i) * 0.15 }));
      crowdAll((i) => ({ expr: "shock", dir: Math.sin(lt * 4 + i) > 0 ? 1 : -1, armA: [2.4, 0.2], armB: [2.4, 0.2] }), V(0, 1, 0));
      let flash = 0; if (q > 0) { flash = hitFrame(lt, q * segT, a) * 0.25; C.burst("dust", a, lt - q * segT, q, { n: 8, speed: 2.5, size: 0.7 }); }
      const words = ["BOING!", "BOINK!", "BOING!", "BOING!", "BOINK!", "BOING!", "DONG!", "BOING!", "BONK!"];
      if (q > 0) pow(words[q - 1], W * (0.3 + (q % 3) * 0.2), H * (0.3 + (q % 2) * 0.12), lt, q * segT, { col: q === 7 ? "#ffd23f" : "#ff4fb0", len: segT, px: 130 });
      if (q === N - 1 && f > 0.9) { shake(cam, 0.03, T); }
      return { post: POST(), fx: { flash, black: 0 }, capY: H * 0.8 };
    },

    // 10. Tiny players! Tiny dunks.
    tiny(lt, sh) {
      const cam = use(C), D = sh.dur; C.setMood("gold"); C.setSign("TINY PLAYERS", "TINY PLAYERS", 1); C.setScore(3, 3); C.setBall("basket", 0.35); C.focus(V(6, 0, 0), 6);
      // tiny folk under the towering hoop; a tiny twin does a big leap... to about knee height
      const S2 = 0.3, j = Math.max(0, Math.sin(clamp((lt - 0.35) / 0.7) * Math.PI)) * 0.35;
      big(P(twA, { pos: V(6.1, FL + j, 0.2), dir: 1, expr: j > 0 ? "determined" : "smug", armA: [3.0, 0.1], armB: [0.4, 0.4], crouch: lt < 0.35 ? 0.8 : 0 }), S2);
      big(P(kA, { pos: V(5.4, FL, 0.6), dir: 1, expr: "surprised", armA: [2.4, 0.2], armB: [2.4, 0.2] }), S2);
      big(P(kB, { pos: V(5.7, FL, -0.2), dir: 1, expr: "happy", armA: [2.6, 0.2], armB: [0.4, 0.4] }), S2);
      big(P(twB, { pos: V(6.5, FL, -0.4), dir: -1, expr: "determined", armA: [0.4, 0.4], armB: [0.4, 0.4] }), S2);
      C.ball.position.copy(twA.group.position).add(V(0.08, 0.65, 0));
      aim(cam, V(4.9, 0.22, 1.7), V(6.3, lerp(0.45, 1.3, sm(0.5, D, lt)), 0), 50); hand(cam, 0.006, lt);
      speedR(j > 0.2 ? 0.4 : 0, ...kit.toScreen(C.ball.position));
      pow("hup!", W * 0.62, H * 0.5, lt, 0.4, { col: "#ffffff", px: 90 });
      return { post: POST({ dof: dofTo(twA.group.position, 0.0016, 0.012) }), fx: { black: 0 }, capY: H * 0.2 };
    },

    // 11. Four to four. Last point. The rules change one more time...
    tense(lt, sh) {
      const cam = use(C), D = sh.dur; C.setMood("sunset"); C.setSign("???", "???", 1, { sub: "LAST RULE", col: "#ff7a1a" }); C.setBall("basket", 1.2);
      const lp = wordAt(sh, "s10", /^last/i, 0.3), ru = wordAt(sh, "s10", /^rules/i, 0.55), cuts = [lp - 0.1, lp + 0.6, ru - 0.25], [pi, pl] = part(lt, cuts);
      const fx = { flash: cutFx(lt, cuts, 0.25), black: 0, vignette: 0.55 };
      if (pi === 0) {   // the scoreboard flips to 4-4 with a slam
        C.focus(V(-10, 3, -5), 8); const fl = lt > 0.25; C.setScore(fl ? 4 : 3, 4);
        const sbp = C.scoreboard.position.clone().add(V(0, 4.4, 0));
        aim(cam, sbp.clone().add(V(lerp(2.6, 2.2, lt), lerp(-0.8, -0.6, lt), lerp(5.6, 4.8, lt))), sbp.clone().add(V(0, -0.3, 0)), 40); if (fl && lt < 0.5) shake(cam, 0.03, T);
        fx.flash += hitFrame(lt, 0.25, sbp) * 0.3; crowdAll(() => ({ skip: true }));
        return { post: POST({ warm: 0.5 }), fx, capY: H * 0.76 };
      }
      if (pi === 1 || pi === 2) {   // extreme close-ups: a twin sweating, then a kid, eyes narrowed
        const c = pi === 1 ? twHi : kAHi; C.focus(V(0, 0, 0), 6);
        P(c, { pos: V(pi === 1 ? -1.5 : 1.5, FL, 0.5), dir: pi === 1 ? 1 : -1, expr: "determined", sweat: pi === 1 ? 1 : 0.3, armA: [0.4, 0.4], armB: [0.4, 0.4] });
        const hp = headOf(c); aim(cam, hp.clone().add(V((pi === 1 ? 1 : -1) * lerp(0.55, 0.45, pl), -0.06, lerp(1.15, 0.95, pl))), hp.clone().add(V(0, -0.04, 0)), 36);
        kit.sweat(hp.clone().add(V(0.25, 0.15, 0)), lt, pi === 1 ? 1 : 0.6);
        return { post: POST({ warm: 0.5, dof: dofTo(hp, 0.002, 0.016) }), fx, capY: H * 0.8 };
      }
      // the sign starts to turn, slowly; slow push in from below, the crowd holding its breath
      C.focus(V(0, 3, -2), 12); C.setSign("???", "???", 1, { sub: "LAST RULE", col: "#ff7a1a" }); C.signBoard.rotation.x = Math.sin(pl * 9) * 0.06 * sm(0, 0.8, pl);   // trembling on its chains, still readable
      Object.entries(PL).forEach(([k2, p]) => P({ twA, twB, kA, kB }[k2], { pos: p, dir: p.x < 0 ? 1 : -1, back: true, expr: "look" }));
      crowdAll(() => ({ expr: "worried", sweat: 0.6 }), V(0, 1, 0));
      const k = clamp(pl / (D - cuts[2]));
      aim(cam, V(0, lerp(1.0, 2.0, k), lerp(6.2, 4.2, k)), V(0, 6.0, -3.2), lerp(46, 34, k));
      return { post: POST({ warm: 0.5 }), fx, capY: H * 0.76 };
    },

    // 12. Giant players.
    giant(lt, sh) {
      const cam = use(C), D = sh.dur; C.setMood("sunset"); C.setSign("GIANT PLAYERS", "GIANT PLAYERS", 1, { sub: "LAST RULE", col: "#ff7a1a" }); C.setScore(4, 4); C.setBall("basket", 1.2); C.focus(V(0, 2, 0), 14);
      const g = lerp(1, 2.8, back(clamp((lt - 0.1) / 0.4)));
      big(P(twA, { pos: V(-2.2, FL, 0.2), dir: 1, expr: "shock", armA: [2.4, 0.2], armB: [2.4, 0.2], roll: Math.sin(lt * 9) * 0.06 }), g);
      big(P(twB, { pos: V(-4.2, FL, -1.0), dir: 1, expr: "surprised", armA: [2.2, 0.3], armB: [0.4, 0.4] }), g);
      big(P(kA, { pos: V(2.2, FL, 0.4), dir: -1, expr: "happy", armA: [2.6, 0.2], armB: [2.6, 0.2] }), g);
      big(P(kB, { pos: V(4.0, FL, -0.8), dir: -1, expr: "grin", armA: [0.4, 0.4], armB: [2.6, 0.2] }), g);
      crowdAll(gaspO(), V(0, 3, 0));
      aim(cam, V(0, 0.5, lerp(11, 12.5, eo(lt / D))), V(0, 2.8, -1), lerp(34, 50, eo(clamp(lt / 0.5)))); shake(cam, 0.04 * (1 - clamp(lt / D)), T);
      ruleCard("GIANT PLAYERS", lt, 0.0, { len: D, y: H * 0.3, bg: "#d8323a", px: 120 });
      return { post: POST({ warm: 0.5, ca: 0.6 }), fx: { flash: lt < 0.08 ? 0.6 : 0, black: 0 }, capY: H * 0.84 };
    },

    // 13. The twins couldn't keep their balance. But the kids had been falling over all game.
    wobble(lt, sh) {
      const cam = use(C), D = sh.dur; C.sign.visible = false; C.setMood("sunset"); C.setSign("GIANT PLAYERS", "GIANT PLAYERS", 1, { sub: "LAST RULE", col: "#ff7a1a" }); C.setScore(4, 4); C.setBall("basket", 1.2 * 2.8);
      const bu = wordAt(sh, "s12", /^but/i, 0.45), al = wordAt(sh, "s12", /^falling/i, 0.75), cuts = [bu - 0.05, al - 0.2, al + 0.35], [pi, pl] = part(lt, cuts); const G = 2.8;
      if (pi === 0) {
        // the giant twins wobble wider and wider, then topple into each other: THOOM
        C.focus(V(-2, 2, 0), 14); const top = cuts[0] - 0.55, fall = eo(clamp((lt - top) / 0.4)), wob = Math.sin(lt * 7) * lerp(0.05, 0.35, clamp(lt / top));
        big(P(twA, { pos: V(-1.6, FL, 0.3), dir: 1, expr: lt < top ? "worried" : "shock", sweat: 1, armA: [1.8 + Math.sin(lt * 9) * 0.6, 0.2], armB: [1.6 + Math.cos(lt * 8) * 0.6, 0.2], roll: lt < top ? wob : lerp(wob, 1.5, fall) }), G);
        big(P(twB, { pos: V(-3.6, FL, -0.6), dir: 1, expr: lt < top ? "worried" : "shock", sweat: 1, armA: [1.8, 0.4], armB: [2.0 + Math.sin(lt * 10) * 0.5, 0.3], roll: lt < top ? -wob * 0.8 : lerp(-wob, -1.5, fall) }), G);
        big(P(kA, { pos: V(2.4, FL, 0.6), dir: -1, expr: "surprised", armA: [0.4, 0.4], armB: [0.4, 0.4], roll: Math.sin(lt * 3) * 0.1 }), G);
        C.ball.visible = false; crowdAll(gaspO(), V(-2, 3, 0));
        aim(cam, V(-0.4, 1.6, 11), V(-2.2, 2.6, -0.5), 46); hand(cam, 0.02, lt);
        const land = top + 0.4; if (lt > land) { shake(cam, 0.08 * (1 - clamp((lt - land) / 0.5)), T); C.burst("dust", V(-2.6, 0.3, 0), lt - land, 21, { n: 24, speed: 6, size: 1.2 }); }
        pow("THOOM!", W * 0.5, H * 0.42, lt, land, { col: "#ff7a1a", px: 190 });
        return { post: POST({ warm: 0.5 }), fx: { flash: hitFrame(lt, land, V(-2.6, 0.5, 0)) * 0.4, black: 0 }, capY: H * 0.16 };
      }
      if (pi === 1) {
        // the giant kids, floppy and happy, wobbling like jelly and loving it
        C.focus(V(2, 2, 0), 14); const w = Math.sin(lt * 6) * 0.25;
        big(P(kA, { pos: V(1.8, FL, 0.5), dir: -1, expr: "laugh", roll: w, armA: [2.6 + w, 0.4], armB: [2.4 - w, 0.4] }), G);
        big(P(kB, { pos: V(3.8, FL, -0.5), dir: -1, expr: "happy", roll: -w * 1.2, armA: [2.4, 0.4], armB: [2.8, 0.2] }), G);
        big(P(twA, { pos: V(-1.6, FL, 0.3), dir: 1, expr: "wobble", roll: 1.5 }), G); big(P(twB, { pos: V(-3.4, FL, -0.6), dir: 1, expr: "wobble", roll: -1.5 }), G);
        C.ball.visible = false; crowdAll((i) => laughO(lt)(i), V(2, 3, 0));
        aim(cam, V(lerp(3.8, 3.2, pl), 2.0, lerp(10.5, 9.5, pl)), V(2.6, 2.8, -0.2), 44); hand(cam, 0.02, lt);
        return { post: POST({ warm: 0.5 }), fx: { flash: cutFx(lt, cuts, 0.3), black: 0 }, capY: H * 0.16 };
      }
      // "falling over all game": two flashback snaps (the heap from the start, the slide on ice), with a grey wash
      const ice = pi === 2; C.setBall("basket", 1.2);
      if (ice) { C.setIce(true); C.focus(V(4, 0, 0), 10); P(kA, { pos: V(4.2, FL, 0.6), dir: 1, expr: "laugh", roll: -1.4, armA: [2.6, 0.3], armB: [2.6, 0.3] }); P(kB, { pos: V(5.2, FL, -0.2), dir: 1, expr: "laugh", roll: 1.5, armA: [2.6, 0.3], armB: [2.6, 0.3] }); aim(cam, V(4.4, 1.1, 3.4), V(4.6, 0.5, 0), 42); C.ball.position.set(5.6, FL + 0.25, 0.5); }
      else { C.setSign("BEACH BALL", "BEACH BALL", 1); C.focus(V(2, 0, 0), 10); P(kA, { pos: V(2.0, FL, 0.4), dir: 1, expr: "wobble", roll: 1.52 }); P(kB, { pos: V(2.5, FL + 0.18, 0.5), dir: -1, expr: "happy", roll: 1.5 }); aim(cam, V(2.9, 0.9, 3.4), V(2.3, 0.5, 0.2), 40); C.ball.position.set(1.2, FL + 0.2, 0.8); C.setBall("beach", 0.5); }
      crowdAll((i) => laughO(lt)(i), V(2, 1, 0));
      dizzy(V(ice ? 4.6 : 2.3, 0.7, 0.5), lt, 1);
      return { post: POST(), fx: { flash: cutFx(lt, cuts, 0.5), gray: 0.65, black: 0, vignette: 0.6 }, capY: H * 0.18 };
    },

    // 14. They didn't jump. They just fell... all the way to the hoop.
    fall(lt, sh) {
      const cam = use(C), D = sh.dur; C.sign.visible = false; C.setMood("sunset"); C.setSign("GIANT PLAYERS", "GIANT PLAYERS", 1, { sub: "LAST RULE", col: "#ff7a1a" }); C.setScore(4, 4); C.focus(V(5, 2, 0), 14);
      const fe = wordAt(sh, "s13", /^fell/i, 0.5), G = 2.8;
      // kid B tips into kid A, kid A goes over like a tree toward the hoop, ball held high; ultra slow motion near the end
      const st = slow(lt, fe, D, 0.45), tipB = eo(clamp((st - (fe - 0.6)) / 0.5)), fA = clamp((st - (fe - 0.15)) / 1.4), rA = -Math.pow(fA, 1.6) * 0.69;
      big(P(kB, { pos: V(3.3, FL, 0.0), dir: 1, expr: lt < fe - 0.6 ? "determined" : "happy", roll: -tipB * 0.55, armA: [1.6, 0.2], armB: [1.6, 0.2] }), G);
      big(P(kA, { pos: V(5.2, FL, 0.2), dir: 1, expr: fA > 0.1 ? "laugh" : "determined", roll: rA, armA: [3.05, 0.05], armB: [3.05, 0.05] }), G);
      // the ball in kid A's raised hands, following the topple (the card turns about the feet)
      C.setBall("basket", 1.2 * G * 0.75); const R = KID1.h * G + C.ball.userData.r * 0.9, bp = V(5.2 + Math.sin(-rA) * R, FL + Math.cos(-rA) * R, 0.2); C.ball.position.copy(bp); C.ball.rotation.z = -lt;
      big(P(twA, { pos: V(-1.4, FL, 0.6), dir: 1, expr: "wobble", roll: 1.5 }), G); big(P(twB, { pos: V(-3.4, FL, -0.8), dir: 1, expr: "shock", roll: -1.5 }), G);
      crowdAll((i) => ({ ...gaspO()(i), stand: true }), V(5, 3, 0));
      const k = clamp(lt / D);
      if (lt < fe - 0.05) aim(cam, V(lerp(2.4, 2.8, k), 1.0, lerp(12, 11, k)), V(4.4, 2.6, 0), 46);
      else aim(cam, V(lerp(4.6, 6.4, sm(fe, D, lt)), lerp(1.4, 2.2, sm(fe, D, lt)), lerp(9, 6.2, sm(fe, D, lt))), bp.clone().lerp(V(7.3, 2.55, 0), 0.5), lerp(48, 38, sm(fe, D, lt)));
      hand(cam, 0.015, lt);
      if (lt > fe) { speedR(0.45 * sm(fe, fe + 0.3, lt), ...kit.toScreen(bp)); kit.lines(bp, lt, 0.8); }
      pow("TIMBER!", W * 0.36, H * 0.3, lt, fe - 0.05, { col: "#ffd23f", px: 140, len: 1.2 });
      return { post: POST({ warm: 0.55 }), fx: { flash: lt > fe - 0.05 && lt < fe + 0.02 ? 0.3 : 0, black: 0 }, capY: H * 0.8 };
    },

    // 15. Hoop, backboard, and half the stands. Gone.
    slam(lt, sh) {
      const cam = use(C), D = sh.dur; C.sign.visible = false; C.setMood("sunset"); C.setSign("GIANT PLAYERS", "GIANT PLAYERS", 1, { sub: "LAST RULE", col: "#ff7a1a" }); C.setScore(4, 5);
      const hb = wordAt(sh, "s14", /^backboard/i, 0.3), hs = wordAt(sh, "s14", /^half/i, 0.55), gn = wordAt(sh, "s14", /^gone/i, 0.85), cuts = [hb - 0.1, hs - 0.1, gn - 0.12], [pi, pl] = part(lt, cuts);
      const hoop = C.hoops[1], hp = hoop.parts, hm = hoop.home, G = 2.8;
      // the wreck, in hoop-local space: the rim rips off, the board spins away, the post goes over; the stand bursts
      const u = Math.max(0, lt - 0.05);
      { const f = fly(hm.rim.p, u, 0, V(-1.5, 3.2, 2.4)); hp.rim.position.copy(f.p); hp.rim.rotation.set(u * 6, u * 2, u * 4); }
      { const f = fly(hm.board.p, u, 0.06, V(1.8, 5.5, 3.2), 7); hp.board.position.copy(f.p); hp.board.rotation.set(u * 5, u * 3, u * 7); }
      { const k = eo(clamp(u / 0.8)); hp.post.rotation.z = -k * 1.45; hp.post.position.set(hm.post.p.x + Math.sin(k * 1.45) * 1.7, hm.post.p.y * Math.cos(k * 1.45) + 0.1, 0); hp.arm.visible = false; }
      C.stand.pieces.forEach((pc, q) => { if (pc.home.x > -1) throwPiece(pc, u, 0.08 + (7 - pc.home.x) * 0.03, V(1.5 + (q % 3), 5 + (q % 4) * 1.4, 3 + (q % 5) * 0.8), q); });
      crowdAll((i, s) => { if (s.x > -1) { const f = fly(V(s.x, s.y - 0.3, s.z), u, 0.1 + (7 - s.x) * 0.03, V(1 + (i % 3), 6 + (i % 4), 3 + (i % 3))); return { pos: f.p, sit: 0, expr: f.land ? "laugh" : "shock", roll: f.land ? 1.5 * (i % 2 ? 1 : -1) : f.u * 8 * (i % 2 ? 1 : -1), armA: [2.8, 0.2], armB: [2.5, 0.5] }; }
        return { ...cheerO(lt)(i) }; }, V(6, 2, 0));
      C.burst("plank", V(6, 1.2, -6), u - 0.1, 31, { n: 30, speed: 10, up: 0.9, dir: V(0, 0, 1), fan: 3 });
      C.burst("dust", V(7, 0.5, -1), u - 0.02, 32, { n: 30, speed: 6, size: 1.4 });
      C.burst("conf", V(7, 2.5, 0), u - 0.05, 33, { n: 160, speed: 12, up: 1.0, spread: 1.2, floor: 0.1 });
      // the giant kids, flat out under it all, grinning
      big(P(kA, { pos: V(5.2, FL, 0.2), dir: 1, expr: "laugh", roll: -lerp(0.69, 1.5, eo(clamp(lt / 0.4))), armA: [3.0, 0.1], armB: [3.0, 0.1] }), G); big(P(kB, { pos: V(3.3, FL, 0), dir: 1, expr: "happy", roll: -lerp(0.55, 1.2, eo(clamp(lt / 0.5))) }), G);
      C.setBall("basket", 1.2); { const f = fly(V(7.3, 2.6, 0), u, 0, V(1.2, 6, 3)); C.ball.position.copy(f.p); if (f.land) C.ball.position.y = 0.3 + Math.abs(Math.sin(u * 6)) * 0.8 * Math.exp(-u); }
      let fx = { flash: cutFx(lt, cuts, 0.45), black: 0 };
      fx.flash = Math.max(fx.flash, hitFrame(lt, 0.0, V(7.3, 2.55, 0)) * 0.8);
      if (pi === 0) { aim(cam, V(5.6, 2.0, 3.6), V(7.3, 2.4, 0), 40); shake(cam, 0.09 * (1 - clamp(lt / 0.8)), T); pow("SLAM!", W * 0.5, H * 0.38, lt, 0.02, { col: "#ffd23f", px: 220, len: 1 }); }
      else if (pi === 1) { const b = hp.board.getWorldPosition(V(0, 0, 0)); aim(cam, b.clone().add(V(-2.6, 0.6, 3.4)), b, 46); shake(cam, 0.03, T); speedH(0.5, -0.4); }
      else if (pi === 2) { aim(cam, V(lerp(-2, 0, pl), 2.6, 5), V(4, 2.0, -6), 50); shake(cam, 0.05, T); pow("KRAKOOM!", W * 0.5, H * 0.3, pl, 0, { col: "#ff7a1a", px: 150, len: 1 }); }
      else { // Gone: a wide, quiet hold through the settling dust; a net drifts down
        aim(cam, V(1.5, 3.2, 14), V(4, 2.0, -2), 46); hand(cam, 0.01, lt); }
      return { post: POST({ warm: 0.55, ca: pi < 3 ? 0.6 : 0.3 }), fx, capY: H * (pi === 3 ? 0.78 : 0.18) };
    },

    // 16. The kids won the final, by falling over.
    win(lt, sh) {
      const cam = use(C), D = sh.dur; C.setMood("sunset"); C.setSign("FLOPS WIN!", "FLOPS WIN!", 1, { sub: "FINAL SCORE", col: "#ffd23f" }); C.setScore(4, 5); C.focus(V(4, 0, 0), 12);
      const fo = wordAt(sh, "s15", /^falling/i, 0.7);
      // the hoop lies wrecked; the kids hold the trophy up... then topple over again, laughing; the twins dizzy
      const hoop = C.hoops[1]; hoop.parts.post.rotation.z = -1.45; hoop.parts.post.position.set(1.7, 0.2, 0); hoop.parts.arm.visible = false; hoop.parts.board.position.set(-2.2, 0.2, 2.8); hoop.parts.board.rotation.set(0.3, 0.4, 1.57); hoop.parts.rim.position.set(-3.2, 0.1, 1.2); hoop.parts.rim.rotation.set(1.4, 0, 0.2);
      C.stand.pieces.forEach((pc, q) => { if (pc.home.x > -1) { pc.m.position.set(pc.home.x + (q % 3) - 1, 0.08 + (q % 4) * 0.1, pc.home.z + 4 + (q % 5) * 0.5); pc.m.rotation.set(0, q, 0.15 * (q % 3)); } });
      const flop = eo(clamp((lt - fo) / 0.35));
      P(kAHi, { pos: V(4.6, FL, 0.8), dir: -1, expr: "laugh", props: { B: "goblet" }, armB: [2.1, 0.3], armA: [2.6, 0.2], roll: flop * 1.5, bounce: Math.abs(Math.sin(lt * 9)) * 0.05 * (1 - flop) });
      P(kB, { pos: V(5.6, FL, 0.3), dir: -1, expr: "happy", armA: [2.7, 0.2], armB: [2.7, 0.2], roll: flop * 1.4 });
      P(twA, { pos: V(1.8, FL, -0.4), dir: 1, expr: "wobble", roll: 0.2 + Math.sin(lt * 3) * 0.1 }); P(twB, { pos: V(0.9, FL, -1.0), dir: 1, expr: "wobble", roll: -1.5 });
      crowdAll((i, s) => s.x > -1 ? { pos: V(s.x, FL, s.z + 4.6), sit: 0, ...cheerO(lt)(i), stand: false } : cheerO(lt)(i), V(4, 1, 2));
      C.ball.position.set(3.2, FL + 0.2, 1.6);
      const k = ease(clamp(lt / D));
      aim(cam, V(lerp(5.4, 6.2, k), lerp(1.0, 2.6, k), lerp(4.2, 7.2, k)), V(4.8, lerp(0.9, 1.2, k), 0.4), 42); hand(cam, 0.015, lt);
      kit.confetti(lt, 1); dizzy(headOf(twA).add(V(0, 0.1, 0)), lt, 1);
      pow("FLOP!", W * 0.55, H * 0.4, lt, fo + 0.2, { col: "#ff7a1a", px: 160 });
      return { post: POST({ warm: 0.55, dof: dofTo(headOf(kAHi), 0.001, 0.01) }), fx: { black: 0 }, capY: H * 0.2 };
    },
  };
  for (const key of Object.keys(SH)) { const f = SH[key]; SH[key] = (lt, sh, t) => { T = t; C.tick(t); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: { hook: 0.2 }, cta: { at: (a, b, wt) => ({ freeText: "EVERY POINT CHANGES THE RULES", chips: [["FLOP HOOPS", "#ff7a1a"]], tFree: wt(a, /^every/i), genres: [wt(a, /^flop/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = () => 0;
  return route;
}
