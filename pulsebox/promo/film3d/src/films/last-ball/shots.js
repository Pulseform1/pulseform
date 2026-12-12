// LAST BALL. Flip Frenzy, the neon pinball table, in an arcade at night. Cold open on the last ball: multiball, three
// balls on the table, Hazel (eight, on a step stool) flips one at the saucer, now lit JACKPOT, twenty-five thousand short
// of Lance's best; it freezes, and rewinds. The arcade; Lance (best score on the machine); Hazel. A soft plunger pull drops
// the ball into the flashing top lane: SKILL SHOT, +10,000. Light all three lanes (lane A, then the orbit over the top
// lights the next one): 2X MULTIPLIER, and LOCK IS LIT. The saucer: BALL 1 LOCKED. Ball two goes straight down the middle.
// Lance laughs. Last ball, multiplier back to 1X, way behind; but the lock stays. Drop all three targets (+750 each): the
// lock lights again; the saucer: MULTIBALL. Now the saucer pays a JACKPOT, 25,000. In slow motion, the ball rolls in:
// JACKPOT, and the score equals the best: a tie. Multiball over, the last ball draining... it clips the slingshot on the
// way down: +10. Game over: 148,510 to 148,500. Lance has been flipping out ever since.
// Every number is the game's (flip-frenzy.js): skill shot 10,000, lanes 500, lanes complete +5,000 and the multiplier up,
// targets 750 each and 5,000 for the bank, the saucer 2,500, two locks for multiball, the first jackpot 25,000, bumpers
// 100, slingshots 10, everything times the multiplier (which goes back to 1X with each new ball).
// The ball paths are keyframed in game units over the real table; what the ball touches (bumpers, slingshots, lanes,
// targets, the saucer) is worked out from the path, so the lights, pops and sounds land where it really touches them.
import * as THREE from "three";
import { createNeonArcade, BUMP, KICK, LANES, DROPS, SAUCER, FL, FLEN, FREST, FUP, BR } from "../../sets/neonarcade.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const tmap = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } return ks[ks.length - 1][1]; };

// ------------------------------------------------------------------ the scores (flip-frenzy.js)
export const BEST = 148500;                 // Lance's best: the machine's BEST
export const B3 = 113750;                   // Hazel's score at the start of ball 3
export const HOOK = B3 + 3 * 750 + 5000 + 2500;   // + three targets, the bank, the saucer (the second lock) = 123,500
export const JACK = HOOK + 25000;           // the first jackpot = 148,500: a tie
export const FINAL = JACK + 10;             // one slingshot at 1X = 148,510

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const HAZELS = { ...BIG, h: 0.98, headR: 0.29, bw: 0.42, bh: 0.36, top: "#ffd23f", bottom: "#2a3a6a", split: 0.36, pattern: "hoodie", patC: "#ff4fd8", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "headband", hatC: "#ff4fd8", band: "#ffffff", hair: "curly", hairC: "#3a2216", freckles: true, brows: "#2a1810" };
const LANCES = { ...BIG, h: 1.38, headR: 0.3, bw: 0.56, bh: 0.56, top: "#1d1b2a", bottom: "#2a2a3a", split: 0.3, pattern: "star", patC: "#ffd23f", shirt: "#f2f0ea", belt: "#1a1020",
  hat: "cap", hatC: "#3de8ff", band: "#1d1b2a", hair: "tuft", hairC: "#1a1414", brows: "#141018", shades: "#ff4fd8" };
const KID = (i) => ({ ...BIG, h: 1.0 + (i % 3) * 0.08, headR: 0.27, bw: 0.44, bh: 0.42, top: ["#3de8ff", "#5fe08a", "#ff8a3a", "#b07aff", "#ff4d6d"][i % 5], bottom: ["#2a3a5a", "#3a3a4a", "#5a4a3a"][i % 3], split: 0.32,
  pattern: ["tee", "hoodie", "stripes", "tee", "plaid"][i % 5], patC: "#f4f0e6", shirt: "#f2f0ea", belt: "#2a2020", hat: ["cap", "none", "none", "headband", "none"][i % 5], hatC: ["#ffd23f", "#000", "#000", "#3de8ff", "#000"][i % 5], band: "#8a2a2e",
  hair: ["tuft", "bangs", "ponytail", "sides", "spiky"][i % 5], hairC: ["#2a2222", "#5a3a22", "#c8a050", "#1a1a2a", "#6a3a22"][i % 5], brows: "#2a2222" });

// ------------------------------------------------------------------ ball paths (game units)
// keys: [[t, x, y], ...] straight between keys; arc(): points round a centre
const path = (keys) => (t) => { if (t <= keys[0][0]) return [keys[0][1], keys[0][2]]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, x0, y0] = keys[i - 1], [t1, x1, y1] = keys[i], k = (t - t0) / (t1 - t0); return [lerp(x0, x1, k), lerp(y0, y1, k)]; } const n = keys[keys.length - 1]; return [n[1], n[2]]; };
const arc = (t0, t1, cx, cy, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => [lerp(t0, t1, i / n), cx + Math.cos(lerp(a0, a1, i / n)) * r, cy + Math.sin(lerp(a0, a1, i / n)) * r]);
const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, k = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)); return Math.hypot(px - ax - dx * k, py - ay - dy * k); };
// everything a path touches, with the time: bumpers, slingshots, lanes (rolling through), drop targets, the saucer, the
// orbit over the top of the dome (which lights the next lane), the drain
function touches(f, t0, t1) {
  const ev = [], dt = 1 / 240, near = (kind, i, t) => ev.some((e) => e.kind === kind && e.i === i && t - e.t < 0.35);
  for (let t = t0; t <= t1; t += dt) { const [x, y] = f(t);
    BUMP.forEach((b, i) => { if (Math.hypot(x - b.x, y - b.y) < b.r + BR + 2 && !near("bump", i, t)) ev.push({ kind: "bump", i, t, x: b.x, y: b.y }); });
    KICK.forEach((k, i) => { if (segD(x, y, k.ax, k.ay, k.bx, k.by) < BR + 3 && !near("sling", i, t)) ev.push({ kind: "sling", i, t, x, y }); });
    LANES.forEach((lx, i) => { if (Math.abs(x - lx) < 22 && y > 58 && y < 112 && !near("lane", i, t)) ev.push({ kind: "lane", i, t, x: lx, y: 85 }); });
    DROPS.forEach((d, i) => { if (Math.abs(x - d.x) < BR + 6 && Math.abs(y - d.y) < 18 && !near("drop", i, t)) ev.push({ kind: "drop", i, t, x: d.x, y: d.y }); });
    if (Math.hypot(x - SAUCER.x, y - SAUCER.y) < 6 && !near("saucer", 0, t)) ev.push({ kind: "saucer", i: 0, t, x: SAUCER.x, y: SAUCER.y });
    if (y < 48 && Math.abs(x - 640) < 50 && !near("orbit", 0, t)) ev.push({ kind: "orbit", i: 0, t, x: 640, y: 40 });
    if (y > 735 && !near("drain", 0, t)) ev.push({ kind: "drain", i: 0, t, x, y }); }
  return ev;
}

export async function makeShots(renderer, tl) {
  const G = createNeonArcade();
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, shadesOff: false, sweat: 0, laughTears: 0, ...o });
  const hazel = mk(HAZELS, { res: 1.6 }), hazelHi = mk(HAZELS, { res: 3.2 }), lance = mk(LANCES, { res: 1.6 }), lanceHi = mk(LANCES, { res: 3.0 });
  const kids = Array.from({ length: 5 }, (_, i) => mk(KID(i), { res: 1.1 }));
  const gw = G.gw;

  // ------------------------------------------------------------------ where everyone stands
  const HZ = V(-0.02, 0.5, 0.5), LN = V(1.12, 0, -0.05);
  const handsOn = { armA: [0.9, 0.5], armB: [0.9, 0.5] };   // reaching out to the flipper buttons
  const putHazel = (o = {}) => P(o.c || hazel, { pos: HZ.clone(), dir: 1, expr: "determined", ...handsOn, back: kit.cur.camera.position.z > HZ.z + 0.15, ...o });
  const putLance = (o = {}) => P(o.c || lance, { pos: (o.at || LN).clone(), dir: -1, expr: "smug", armA: [0.5, 1.2], armB: [0.5, 1.2], ...o });
  const KIDP = [V(-1.15, 0, 0.6), V(-1.45, 0, 0.05), V(1.45, 0, 0.85), V(-1.7, 0, 1.35), V(1.9, 0, 1.45)];
  const putKids = (lt, f = () => ({})) => kids.forEach((c, i) => P(c, { pos: KIDP[i].clone(), dir: KIDP[i].x > 0 ? -1 : 1, expr: "happy", armA: [0.3, 0.3], armB: [0.3, 0.3], t: lt, ...f(i) }));
  const cheerO = (lt, i) => ({ expr: "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.07, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });

  // ------------------------------------------------------------------ the table, every frame
  // base: the lit state at the start of the shot; balls: [{ f: path, t0, t1 }] (a ball shows between t0 and t1);
  // flip: (lt) => [left on?, right on?] (flippers swing up at the game's 26 rad/s and fall back at 14)
  const flipAng = (on, lt, dt = 1 / 60) => { const out = [FREST, FREST]; for (let i = 0; i < 2; i++) { let a = FREST; for (let t = Math.max(0, lt - 0.6); t <= lt; t += dt) { const tg = on(t)[i] ? FUP : FREST, sp = on(t)[i] ? 26 : 14; a += Math.sign(tg - a) * Math.min(Math.abs(tg - a), sp * dt); } out[i] = a; } return out; };
  function table(lt, o) {
    const st = { t: lt + (o.tOff || 0), lanes: [...(o.lanes || [0, 0, 0])], skill: o.skill ?? -1, drops: [...(o.drops || [0, 0, 0])], locks: o.locks || 0, lockLit: !!o.lockLit, multiball: !!o.multiball, save: !!o.save,
      bump: [0, 0, 0], sling: [0, 0], flip: o.flip ? flipAng(o.flip, lt) : [FREST, FREST], plunger: o.plunger ? o.plunger(lt) : 0, balls: [] };
    const evs = []; (o.balls || []).forEach((b) => { (b.ev ||= touches(b.f, b.t0 ?? 0, b.t1 ?? 30)).forEach((e) => evs.push(e)); });
    for (const e of evs) { const a = lt - e.t; if (a < 0) continue;
      if (e.kind === "bump") st.bump[e.i] = Math.max(st.bump[e.i], 1 - a / 0.18);
      if (e.kind === "sling") st.sling[e.i] = Math.max(st.sling[e.i], 1 - a / 0.15);
      if (e.kind === "lane" && !(o.noLanes)) { st.lanes[e.i] = 1; st.skill = -1; }
      if (e.kind === "drop") st.drops[e.i] = Math.max(st.drops[e.i], clamp(a / 0.08)); }
    if (o.after) o.after(st, evs, lt);
    (o.balls || []).forEach((b) => { if (lt < (b.t0 ?? 0) || lt > (b.t1 ?? 99)) return; const tt = b.hold != null ? Math.min(lt, b.hold) : lt, [x, y] = b.f(tt);
      const trail = []; if (b.trail !== false && b.hold == null) for (let j = 7; j >= 1; j--) { const q = b.f(Math.max(b.t0 ?? 0, tt - j * 0.012 * (b.tr || 1))); trail.push(q); }
      st.balls.push({ x, y, trail, glow: b.glow }); });
    G.setTable(st); return { st, evs };
  }
  const evAt = (evs, kind, i = 0) => evs.filter((e) => e.kind === kind && (i == null || e.i === i)).map((e) => e.t);

  // ------------------------------------------------------------------ the overlay
  // a game-style message (the game's dark pill with the glowing words), big: pops in, holds, fades
  const msg = (text, col, a, y = H * 0.3, px = 84, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.3 ? Math.max(0, (dur - a) / 0.3) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    const lines = text.split("\n"), w = Math.max(...lines.map((l) => g.measureText(l).width)) + px * 0.9, h = px * 1.35 * lines.length + px * 0.3;
    g.fillStyle = "rgba(7,6,22,.86)"; g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, px * 0.4); g.fill(); g.stroke();
    lines.forEach((l, i) => { const yy = (i - (lines.length - 1) / 2) * px * 1.35; g.shadowColor = col; g.shadowBlur = 30; g.fillStyle = col; g.fillText(l, 0, yy); g.shadowBlur = 0; g.fillStyle = "rgba(255,255,255,.35)"; g.fillText(l, 0, yy); });
    g.restore(); }); };
  // a big comic word (like FINAL LAP's banners)
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.35 ? Math.max(0, (dur - a) / 0.35) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x + dx, y + dy, px * s, col, rot, clamp(k * 4)); });
  // a score pop rising off what was hit (the game's K.pop)
  const pop = (p, text, a, col = "#ffffff", px = 56) => { if (a < 0 || a > 0.9) return; kit.draw((g) => { const [x, y] = kit.toScreen(p); kit.ink(g, text, x, y - 30 - a * 90, px * (0.7 + 0.3 * eo(a * 6)), col, 0, clamp((0.9 - a) * 4)); }); };
  const pops = (evs, lt, mult = 1, skip = {}) => evs.forEach((e) => { const a = lt - e.t; if (a < 0 || a > 0.9 || skip[e.kind]) return;
    if (e.kind === "bump") pop(gw(e.x, e.y - 30, 0.04), "+" + (100 * mult), a, "#3de8ff"); if (e.kind === "sling") pop(gw(e.x, e.y, 0.04), "+" + (10 * mult), a, "#ff4fd8");
    if (e.kind === "drop") pop(gw(e.x + 40, e.y, 0.04), "+" + (750 * mult), a, "#ff9a3a"); if (e.kind === "lane") pop(gw(e.x, 135, 0.04), "+" + (500 * mult), a, "#ffd23f"); });
  const rewind = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  // the plunger meter: how hard it is pulled
  const pullMeter = (p, a, y) => a > 0 && kit.draw((g) => { const w = 560, x0 = (W - w) / 2; g.save(); g.globalAlpha = a; g.fillStyle = "rgba(7,6,22,.8)"; g.beginPath(); g.roundRect(x0 - 30, y - 64, w + 60, 128, 30); g.fill();
    g.font = "400 36px Bungee, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#3de8ff"; g.fillText("PULL", x0, y - 30); g.textAlign = "right"; g.fillStyle = "#ffffff"; g.fillText(p < 0.45 ? "SOFT" : "HARD", x0 + w, y - 30);
    g.fillStyle = "rgba(255,255,255,.15)"; g.fillRect(x0, y + 2, w, 30); g.fillStyle = "#3de8ff"; g.shadowColor = "#3de8ff"; g.shadowBlur = 20; g.fillRect(x0, y + 2, w * p, 30); g.restore(); });
  const FX = { grain: 0, vignette: 0.22 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  const aimC = (cam, pos, look, fov) => aim(cam, pos, look, fov);
  // a camera over the playfield: from game point (x, y) at height h (metres above the playfield), looking at (lx, ly, lh)
  const over = (cam, x, y, h, lx, ly, lh = 0, fov = 40) => aimC(cam, gw(x, y, h), gw(lx, ly, lh), fov);
  const whip = (cam, lt, dir = 1, d = 0.2) => { if (lt >= d) return 0; const k = 1 - eo(lt / d); cam.rotateY(dir * k * 0.5); return k; };
  const whipDraw = (k) => k > 0.02 && kit.draw((g) => { g.save(); const r = rng(Math.floor(k * 100) + 3); for (let i = 0; i < 40; i++) { g.globalAlpha = k * (0.15 + r() * 0.3); g.fillStyle = r() > 0.5 ? "#ffffff" : "#ffc8f0"; const y = r() * H, w = 200 + r() * 700; g.fillRect(r() * W - w / 2, y, w, 3 + r() * 10); } g.restore(); });
  const box = (o) => G.setBox({ score: B3, ball: 3, mult: 1, best: BEST, ...o });
  const tick = () => {};

  // ------------------------------------------------------------------ the balls of each moment
  // the hook / climax shot: the left flipper sends the ball up the right side into the saucer
  const SHOT = path([[0, 598, 626], [0.62, 690, 500], [1.1, 762, 392], [1.5, 794, 348], [1.62, 800, 340]]);
  const FREEZE = 1.18;   // the cold open stops here: the ball a hand's width from the saucer
  // two more balls in play during multiball
  const MB2 = path([[0, 600, 300], [0.3, 615, 252], [0.55, 650, 180], [0.8, 682, 140], [1.0, 700, 168], [1.3, 732, 260], [1.55, 680, 330], [1.8, 612, 302], [2.1, 560, 360], [2.6, 520, 470], [3.0, 560, 520]]);
  const MB3 = path([[0, 700, 470], [0.3, 676, 420], [0.6, 660, 345], [0.75, 668, 330], [1.0, 720, 250], [1.2, 742, 216], [1.45, 700, 170], [1.7, 640, 210], [2.0, 600, 240], [2.3, 548, 210], [2.7, 520, 300]]);

  const SH = {
    // 1-2. Last ball. Multiball. Twenty-five thousand short. / One shot at the jackpot. (multiball: Hazel flips a ball at the
    // saucer, lit JACKPOT; it freezes a hand's width away, and the camera keeps moving round it)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, fz = sh.L("h2") - 0.2, bt = lt < fz ? lerp(FREEZE - fz * 0.42, FREEZE, lt / fz) : FREEZE;
      const { evs } = table(bt, { tOff: 0, lanes: [0, 0, 0], drops: [1, 1, 1], multiball: true, locks: 0, balls: [{ f: SHOT, t0: -2, t1: 9 }, { f: (t) => MB2(t + 1.2), t0: -2, t1: 9 }, { f: (t) => MB3(t + 0.4), t0: -2, t1: 9 }], flip: (t) => [t > -0.2 && t < 0.3, false] });
      box({ score: HOOK, multiball: Math.floor(lt * 5) % 2 });
      G.focus(gw(700, 400), 2.2);
      if (lt < fz) { const k = ease(clamp(lt / fz)); over(cam, lerp(895, 880, k), lerp(150, 180, k), lerp(0.11, 0.1, k), lerp(675, 662, k), lerp(620, 640, k), 0.1, lerp(44, 42, k)); hand(cam, 0.003, lt); }
      else { const l = lt - fz, k = ease(clamp(l / (D - fz))); over(cam, lerp(880, 862, k), lerp(180, 215, k), lerp(0.1, 0.095, k), lerp(662, 668, k), lerp(640, 620, k), 0.1, lerp(42, 38, k)); }
      putHazel({ c: hazelHi, expr: "determined", armA: [0.9, 0.5], armB: [1.1, 0.4] });
      putLance({ c: lanceHi, at: V(-0.55, 0, 1.0), dir: 1, expr: lt > fz ? "grimace" : "smug", sweat: lt > fz ? 1 : 0 });
      putKids(lt);
      if (lt > fz) { const l = lt - fz; flash(0.6 * (1 - l / 0.25)); const b = SHOT(FREEZE);
        label(gw(SAUCER.x, SAUCER.y - 30, 0.06), "JACKPOT", (l - 0.25) / 0.5, "#ff4fd8", 74, 0, -40);
        label(gw(b[0], b[1], 0.03), "25,000", (l - 0.5) / 0.5, "#ffd23f", 70, 0, 90);
        label(head(hazelHi).add(V(0, 0.45, 0)), "HAZEL", (l - 0.75) / 0.5, "#ffd23f", 62);
        label(head(lanceHi).add(V(0, 0.45, 0)), "LANCE", (l - 0.95) / 0.5, "#3de8ff", 62); }
      else { const wl = wordAt(sh, "h1", /^twenty/i, 0.7); if (lt > wl - 0.1) kit.draw((g) => kit.ink(g, "25,000 SHORT", W / 2, H * 0.17, 96 * (0.7 + 0.3 * eo((lt - wl) * 3)), "#ff4d6d", -0.05, clamp((lt - wl) * 5))); }
      msg("MULTIBALL!", "#ff4fd8", lt + 0.4, H * 0.1, 70, fz + 0.4);
      return R0({ capY: H * 0.8, post: lt > fz ? dofTo(gw(SHOT(FREEZE)[0], SHOT(FREEZE)[1]), 0.0006, 0.006) : {} });
    },

    // 3. Rewind to the start. (the balls run backwards over the whole table, from high above the player's end)
    rewind(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), bt = FREEZE - lt * 2.2;
      table(lt * 3, { multiball: true, drops: [1, 1, 1], balls: [{ f: SHOT, t0: -9, t1: 9, hold: null }, { f: (t) => MB2(1.2 + FREEZE - t), t0: -9, t1: 99 }, { f: (t) => MB3(0.4 + FREEZE - t), t0: -9, t1: 99 }].map((b, i) => i ? b : { ...b, f: (t) => SHOT(FREEZE - t) }) });
      box({ score: Math.round(lerp(HOOK, 0, k) / 10) * 10, ball: lt < D * 0.5 ? 3 : 1 });
      over(cam, 640, lerp(980, 1060, k), lerp(0.9, 1.35, k), 640, lerp(360, 330, k), 0, 46); G.focus(gw(640, 380), 2.5);
      putHazel({ back: true, expr: "determined" }); putLance({ at: V(0.85, 0, 0.3) });
      rewind(Math.sin(clamp(lt / D) * Math.PI) * 0.9 + 0.1, lt); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, H * 0.5, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.62 });
    },

    // 4. Flip Frenzy. Neon pinball. Three balls a game. (the arcade: in past the cabinets to the glowing machine)
    intro(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      table(lt, { skill: 2, save: false, balls: [{ f: () => [856, 700], t0: 0, t1: 99, trail: false }] }); box({ score: 0, ball: 1, mult: 1 });
      aimC(cam, V(lerp(-0.9, -0.5, k), lerp(2.25, 2.0, k), lerp(5.2, 4.1, k)), V(0, lerp(1.45, 1.25, k), -1.2), 46); G.signMat.opacity = 1; G.focus(V(0, 0.8, -0.5), 3.5);
      putHazel({ expr: "happy" }); putLance({ expr: "smug" }); putKids(lt, (i) => ({ expr: "happy" }));
      const wn = wordAt(sh, "s1", /^neon/i, 0.4), w3 = wordAt(sh, "s1", /^three/i, 0.7), wf = wordAt(sh, "s1", /^flip/i, 0.05);
      { const on = lt > wf - 0.05 ? (lt < wf + 0.35 ? (Math.floor(lt * 22) % 3 ? 1 : 0.2) : 1) : 0.12; G.signMat.color.setScalar(1.7 * on); G.signMat.opacity = 0.35 + 0.65 * on; }
      kit.draw((g) => { kit.ink(g, "NEON PINBALL", W / 2, H * 0.475, 96 * (0.7 + 0.3 * eo((lt - wn) * 3)), "#3de8ff", -0.04, clamp((lt - wn) * 5));
        kit.ink(g, "3 BALLS A GAME", W / 2, H * 0.54, 92 * (0.7 + 0.3 * eo((lt - w3) * 3)), "#ffd23f", -0.04, clamp((lt - w3) * 5)); });
      return R0({ capY: H * 0.82 });
    },

    // 5. Lance. Best score on the machine. Never beaten. (leaning on the backbox, the BEST line glowing)
    lance(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), at = LN.clone();
      table(lt, { skill: 2, balls: [{ f: () => [856, 700], t0: 0, t1: 99, trail: false }] });
      const wb = wordAt(sh, "s2", /^best/i, 0.3), wn = wordAt(sh, "s2", /^never/i, 0.7); box({ score: 0, ball: 1, mult: 1, bestHi: lt > wb });
      aimC(cam, V(lerp(2.05, 1.9, k), lerp(1.55, 1.5, k), lerp(2.6, 2.35, k)), V(lerp(0.72, 0.78, k), 1.45, -1.3), 48); G.focus(at, 2.5);
      putLance({ c: lanceHi, at, expr: lt > wn ? "smug" : "grin", armA: [0.5, 1.2], armB: [0.5, 1.2], tilt: -0.04 });
      if (lt > wn - 0.1) label(G.boxAt(0.5, 1.0), "NEVER BEATEN", (lt - wn) / 0.4, "#ffd23f", 64, 0, 18);
      return R0({ post: dofTo(head(lanceHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 6. Hazel. Eight years old. Needs a stool. (she steps up onto the yellow stool at the front of the machine)
    hazel(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      table(lt, { skill: 2, balls: [{ f: () => [856, 700], t0: 0, t1: 99, trail: false }] }); box({ score: 0, ball: 1, mult: 1 });
      const ws = wordAt(sh, "s3", /^stool/i, 0.8), we = wordAt(sh, "s3", /^eight/i, 0.35), up = sm(ws - 0.6, ws - 0.1, lt);
      const pos = V(-0.02, 0.5 * up + Math.sin(up * Math.PI) * 0.1, lerp(0.85, 0.5, up));
      aimC(cam, V(lerp(-1.0, -0.85, k), lerp(1.05, 1.12, k), lerp(2.45, 2.25, k)), V(-0.05, lerp(0.72, 0.8, k), 0.45), 44); G.focus(V(0, 0.5, 0.4), 2);
      P(hazelHi, { pos, dir: 1, expr: lt > ws ? "grin" : "smile", armA: up > 0 && up < 1 ? [1.8, 0.3] : [0.4, 0.4], armB: lt > we && lt < we + 0.8 ? [2.6, 0.3] : [0.4, 0.4], walk: up > 0 && up < 1 ? lt * 2 : 0, amt: up > 0 && up < 1 ? 1 : 0 });
      if (lt > we - 0.1) label(head(hazelHi).add(V(0, 0.48, 0)), "AGE 8", (lt - we) / 0.4, "#ffd23f", 66);
      if (lt > ws - 0.1) label(G.stool.position.clone().add(V(-0.25, 0.35, 0.15)), "STOOL", (lt - ws) / 0.4, "#ff4fd8", 76, -120, -230);
      return R0({ post: dofTo(head(hazelHi), 0.0008, 0.007), capY: H * 0.84 });
    },

    // 7. Pull the plunger soft, into the flashing lane... (a soft pull; up the shooter lane, round the dome, and it drops
    // into lane C, the one flashing pink)
    plunge(lt, sh) {
      const cam = use(G), D = sh.dur, rel = Math.min(1.25, D * 0.4), p = (t) => (t < rel ? 0.3 * sm(0.15, 0.9, t) : 0);
      const B = path([[rel, 856, 700], [rel + 0.42, 856, 260], ...arc(rel + 0.42, rel + 0.78, 640, 250, 216, 0, -1.33, 8), [rel + 1.0, 690, 70], [rel + 1.6, 690, 102]]);
      table(lt, { skill: 2, save: lt > rel, plunger: p, noLanes: true, balls: [{ f: B, t0: 0, t1: 99 }] }); box({ score: 0, ball: 1, mult: 1 });
      const k = ease(clamp(lt / D)), k2 = ease(clamp((lt - rel + 0.1) / 0.9));
      if (lt < rel) { over(cam, lerp(820, 815, k), lerp(840, 810, k), lerp(0.3, 0.26, k), 845, 560, 0, 44); }
      else { over(cam, lerp(815, 700, k2), lerp(810, 330, k2), lerp(0.26, 0.5, k2), lerp(845, 690, k2), lerp(560, 120, k2), 0, 44); }
      G.focus(gw(760, 400), 2.2);
      pullMeter(p(lt) / 1, sm(0.05, 0.3, lt) * (1 - sm(rel + 0.1, rel + 0.3, lt)), H * 0.14);
      if (lt > rel + 0.85) label(gw(690, 128, 0.02), "FLASHING", (lt - rel - 0.85) / 0.4, "#ff4fd8", 60, 0, -150);
      return R0({ capY: H * 0.82 });
    },

    // 8. Skill shot! Ten thousand! (through lane C: it lights; the game's SKILL SHOT! +10,000)
    skill(lt, sh) {
      const cam = use(G), D = sh.dur, B = path([[-0.2, 690, 92], [0.25, 690, 128], [0.7, 693, 168], [1.4, 700, 186]]);
      const { evs } = table(lt, { skill: 2, save: true, balls: [{ f: B, t0: -1, t1: 99 }] }); box({ score: lt > 0.05 ? 10500 : 0, ball: 1, mult: 1 });
      const k = ease(clamp(lt / D)); over(cam, lerp(690, 680, k), lerp(250, 270, k), lerp(0.33, 0.37, k), 660, 95, 0, 42); shake(cam, 0.004 * clamp(1 - lt * 2), lt); G.focus(gw(640, 120), 1.5);
      msg("SKILL SHOT! +10,000", "#ffd23f", lt + 0.15, H * 0.22, 66, 2.2);
      return R0({ capY: H * 0.8 });
    },

    // 9. Light all three top lanes: two X, and the lock is lit. (off the bumpers, through lane A, over the top on the orbit
    // (which lights B): LANES COMPLETE, 2X; then the saucer flashes LOCK)
    lanes(lt, sh) {
      const cam = use(G), D = sh.dur, wl = wordAt(sh, "s6", /^lock/i, 0.8);
      const B = path([[0, 700, 186], [0.18, 694, 180], [0.42, 627, 266], [0.75, 586, 150], [0.92, 590, 92], [1.02, 592, 60], ...arc(1.02, 1.42, 640, 250, 216, -1.8, -1.26, 6), [1.62, 715, 140], [1.85, 710, 180], [2.1, 668, 290], [2.6, 700, 360], [3.2, 760, 300], [4, 700, 200]]);
      const { st, evs } = table(lt, { lanes: [0, 0, 1], save: true, balls: [{ f: B, t0: 0, t1: 99 }],
        after: (st, evs, l) => { const ob = evAt(evs, "orbit")[0]; if (l > ob) st.lanes[1] = 1; const done = ob + 0.05; if (l > done) { st.lanes = l < done + 0.35 && Math.floor(l * 8) % 2 ? [1, 1, 1] : l < done + 0.35 ? [0, 0, 0] : [0, 0, 0]; st.lockLit = l > done + 0.9; } } });
      const ob = evAt(evs, "orbit")[0], done = ob + 0.05; box({ score: lt < done ? 11600 : 22100, ball: 1, mult: lt > done ? 2 : 1 });
      const k = ease(clamp(lt / D)), toS = sm(wl - 0.7, wl - 0.05, lt);
      const c0 = [lerp(640, 645, k), lerp(380, 400, k), 0.62], c1 = [700, 470, 0.36];
      aimC(cam, gw(lerp(c0[0], c1[0], toS), lerp(c0[1], c1[1], toS), lerp(c0[2], c1[2], toS)), gw(lerp(640, SAUCER.x, toS), lerp(170, SAUCER.y - 10, toS), 0), 44); G.focus(gw(660, 250), 2);
      pops(evs, lt, 1, { lane: true });
      if (lt > ob) pop(gw(640, 60, 0.04), "+1,000", lt - ob, "#3de8ff");
      msg("LANES COMPLETE · 2X MULTIPLIER", "#ffd23f", lt - done, H * 0.2, 50, Math.max(1.2, wl - done - 0.4));
      msg("LOCK IS LIT!\nSHOOT THE SAUCER", "#3de8ff", lt - wl + 0.05, H * 0.2, 60, 2.2);
      return R0({ capY: H * 0.82 });
    },

    // 10. Saucer! Ball one, locked! (from the left flipper into the saucer; it holds, the first lock light comes on)
    lock(lt, sh) {
      const cam = use(G), D = sh.dur, B = path([[-0.3, 600, 616], [0.18, 735, 432], [0.32, 790, 354], [0.38, 800, 340]]);
      const cap = 0.38, { evs } = table(lt, { lockLit: lt < cap, locks: lt > cap + 0.05 ? 1 : 0, balls: [{ f: B, t0: -1, t1: 99 }], flip: (t) => [t < 0.0, false] });
      box({ score: lt > cap ? 24600 + 2500 : 22100 + 2500, ball: 1, mult: 2 });
      const k = ease(clamp(lt / D)); aimC(cam, gw(lerp(705, 690, k), lerp(270, 255, k), lerp(0.19, 0.21, k)), gw(780, 400, 0), 42); shake(cam, lt > cap && lt < cap + 0.3 ? 0.003 : 0, lt); G.focus(gw(780, 380), 1.2);
      msg("BALL 1 LOCKED!", "#3de8ff", lt - cap, H * 0.22, 72, 2);
      if (lt > cap) pop(gw(SAUCER.x - 50, SAUCER.y - 30, 0.04), "+5,000", lt - cap, "#3de8ff");
      if (lt > cap + 0.1) label(gw(SAUCER.x - 8, SAUCER.y + 30, 0.01), "1 OF 2", (lt - cap - 0.1) / 0.4, "#3de8ff", 56, 0, 70);
      return R0({ capY: H * 0.8 });
    },

    // 11. Then ball two went straight down the middle. (between the flippers; they flap a moment too late)
    drain(lt, sh) {
      const cam = use(G), D = sh.dur, dr = D * 0.62, B = path([[0, 644, 330], [dr * 0.5, 641, 560], [dr, 640, 742], [dr + 0.4, 640, 790]]);
      table(lt, { locks: 1, balls: [{ f: B, t0: 0, t1: dr + 0.05 }], flip: (t) => [t > dr + 0.05 && t < dr + 0.35, t > dr + 0.1 && t < dr + 0.4] }); box({ score: lt < dr ? 52300 : 52300, ball: 2, mult: 1 });
      const k = ease(clamp(lt / D)); aimC(cam, V(lerp(0.2, 0.15, k), lerp(2.45, 2.35, k), lerp(1.55, 1.4, k)), gw(640, lerp(500, 560, k), 0), 46); G.focus(gw(640, 640), 1.6);
      putHazel({ c: hazelHi, back: true, expr: lt > dr ? "shock" : "worried", armA: lt > dr ? [2.6, 0.3] : [0.9, 0.5], armB: lt > dr ? [2.6, 0.3] : [0.9, 0.5] });
      if (lt > dr) label(gw(640, 690, 0.06), "DRAINED", (lt - dr) / 0.35, "#ff4d6d", 92, 0, -40);
      return R0({ capY: H * 0.85, post: lt > dr ? {} : {} });
    },

    // 12. Lance laughed so hard he cried.
    laugh(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); table(lt, { locks: 1 }); box({ score: 52300, ball: 2 });
      aimC(cam, V(lerp(0.35, 0.45, k), 1.3, lerp(1.75, 1.55, k)), V(1.0, 1.05, -0.05), 42); G.focus(LN, 2);
      putLance({ c: lanceHi, expr: "laugh", laughTears: 1, armA: [0.3, 1.6], armB: [0.6, 1.5], bounce: Math.abs(Math.sin(lt * 14)) * 0.02, tilt: Math.sin(lt * 7) * 0.04 });
      putHazel({ c: hazel, expr: "frown" });
      return R0({ post: dofTo(head(lanceHi), 0.0008, 0.007), capY: H * 0.84 });
    },

    // 13. Last ball. Way behind. But ball one is still locked. (the backbox: BALL 3 / 3, 1X, the score 34,750 under the
    // best; then down to the saucer: the first lock light still on)
    board(lt, sh) {
      const cam = use(G), D = sh.dur, wb = wordAt(sh, "s10", /^but/i, 0.5), wl = wordAt(sh, "s10", /^locked/i, 0.85), ww = wordAt(sh, "s10", /^way/i, 0.3);
      table(lt, { locks: 1, save: true, balls: [{ f: () => [856, 700], t0: 0, t1: 99, trail: false }] }); box({ score: B3, ball: 3, mult: 1 });
      const toS = sm(wb - 0.35, wb + 0.35, lt), k = ease(clamp(lt / D));
      const b0 = G.boxAt(0.5, 0.55), c0 = V(lerp(0.12, 0.05, k), 1.95, lerp(0.45, 0.25, k)), c1 = gw(800, 560, 0.3), l1 = gw(800, 360, 0);
      aimC(cam, c0.clone().lerp(c1, toS), b0.clone().lerp(l1, toS), lerp(52, 46, toS)); G.focus(gw(700, 200), 2.2);
      if (lt < wb + 0.2 && lt > ww - 0.1) label(G.boxAt(0.5, 0.45), "34,750 BEHIND", (lt - ww) / 0.4 * (1 - sm(wb - 0.4, wb - 0.1, lt)), "#ff4d6d", 84, 0, 500);
      if (lt > wl - 0.3) label(gw(SAUCER.x - 8, SAUCER.y + 30, 0.01), "STILL LOCKED", (lt - wl + 0.3) / 0.4, "#3de8ff", 64, 0, 110);
      return R0({ capY: H * 0.84 });
    },

    // 14. Drop all three targets: lock lit. Saucer... (three hits on the bank, +750 each; LOCK IS LIT!; then the left
    // flipper sends it at the saucer)
    relock(lt, sh) {
      const cam = use(G), D = sh.dur, wl = wordAt(sh, "s11", /^lock/i, 0.6), ws = wordAt(sh, "s11", /^saucer/i, 0.85);
      const T = [0.15, 0.55, 0.95].map((x) => x * Math.min(1, (wl - 0.2) / 1.0));
      const B = path([[T[0] - 0.3, 600, 520], [T[0], 466, 460], [T[0] + 0.15, 520, 450], [T[1], 466, 420], [T[1] + 0.15, 520, 408], [T[2], 466, 380], [T[2] + 0.3, 540, 430], [ws - 0.5, 590, 600], [ws - 0.25, 600, 618], [ws + 0.3, 700, 490], [ws + 0.8, 772, 380]]);
      const { evs } = table(lt, { locks: 1, balls: [{ f: B, t0: -1, t1: 99 }], flip: (t) => [t > ws - 0.3 && t < ws + 0.05, false], after: (st, evs, l) => { st.lockLit = l > T[2] + 0.05; } });
      const nd = evs.filter((e) => e.kind === "drop" && e.t < lt).length; box({ score: B3 + nd * 750 + (lt > T[2] ? 5000 : 0), ball: 3, mult: 1 });
      const k = ease(clamp(lt / D)), toS = sm(ws - 0.6, ws - 0.1, lt);
      aimC(cam, gw(lerp(lerp(600, 610, k), 650, toS), lerp(560, 660, toS), lerp(0.42, 0.42, toS)), gw(lerp(470, 760, toS), lerp(420, 400, toS), 0), 44); G.focus(gw(560, 450), 1.8);
      pops(evs, lt);
      if (lt > T[2]) pop(gw(520, 420, 0.05), "+5,000", lt - T[2] - 0.1, "#ff9a3a", 64);
      msg("LOCK IS LIT!", "#3de8ff", lt - wl + 0.1, H * 0.2, 76, Math.max(1, ws - wl - 0.3));
      return R0({ capY: H * 0.84 });
    },

    // 15. Multiball! (into the saucer: the second lock; two new balls drop in at the top, and the saucer lets the first go)
    multi(lt, sh) {
      const cam = use(G), D = sh.dur, cap = 0.12, rel = cap + 0.45;
      const B = path([[-0.6, 772, 380], [cap, 800, 340]]), N1 = path([[rel, 580, 120], [rel + 1, 380 + 200, 220]]), N2 = path([[rel, 700, 120], [rel + 1, 900 - 200, 220]]);
      table(lt, { locks: lt > cap ? 2 : 1, multiball: lt > cap, drops: [1, 1, 1], balls: [{ f: B, t0: -1, t1: 99 }, { f: N1, t0: rel, t1: 99 }, { f: N2, t0: rel, t1: 99 }] });
      box({ score: lt > cap ? HOOK : HOOK - 2500, ball: 3, mult: 1, multiball: lt > cap ? Math.floor(lt * 5) % 2 : undefined });
      const k = ease(clamp(lt / D)); over(cam, 680, lerp(560, 600, k), lerp(0.62, 0.7, k), 680, 260, 0, 46); shake(cam, lt > cap ? 0.012 * clamp(1 - (lt - cap) * 2) : 0, lt); G.focus(gw(680, 300), 2);
      if (lt > cap) flash(0.45 * (1 - (lt - cap) / 0.3), "#ff4fd8");
      banner("MULTIBALL!", "#ff4fd8", lt - cap, H * 0.24, 140, 2);
      return R0({ capY: H * 0.82 });
    },

    // 16. Now the saucer pays a jackpot: twenty-five thousand. (three balls flying; the saucer flashes JACKPOT)
    jack(lt, sh) {
      const cam = use(G), D = sh.dur, wj = wordAt(sh, "s13", /^jackpot/i, 0.5), wt = wordAt(sh, "s13", /^twenty/i, 0.7);
      const { evs } = table(lt, { multiball: true, locks: 0, drops: [1, 1, 1], balls: [{ f: MB2, t0: -1, t1: 99 }, { f: MB3, t0: -1, t1: 99 }, { f: path([[0, 640, 520], [0.6, 600, 400], [1.2, 560, 300], [1.6, 520, 360], [2.2, 470, 520], [3, 520, 600]]), t0: -1, t1: 99 }] });
      box({ score: HOOK, multiball: Math.floor(lt * 5) % 2 });
      const k = ease(clamp(lt / D)); over(cam, lerp(735, 745, k), lerp(650, 610, k), lerp(0.42, 0.38, k), lerp(745, 765, k), lerp(310, 320, k), 0, 46); hand(cam, 0.003, lt); G.focus(gw(700, 300), 1.8);
      if (lt > wj - 0.1) label(gw(SAUCER.x, SAUCER.y - 30, 0.05), "JACKPOT", (lt - wj) / 0.4, "#ff4fd8", 78, 0, -70);
      if (lt > wt - 0.1) label(gw(SAUCER.x, SAUCER.y, 0.03), "25,000", (lt - wt) / 0.4, "#ffd23f", 92, 0, 120);
      return R0({ capY: H * 0.84 });
    },

    // 17. Three balls. One saucer... (slow motion: the left flipper's shot rolls at the saucer, as in the cold open;
    // Hazel behind it, Lance sweating at her shoulder)
    slowmo(lt, sh) {
      const cam = use(G), D = sh.dur, bt = lerp(FREEZE - 0.5, 1.5, clamp(lt / D));
      table(bt, { multiball: true, drops: [1, 1, 1], balls: [{ f: SHOT, t0: -2, t1: 9, tr: 0.5 }, { f: (t) => MB2(t + 1.2), t0: -2, t1: 9, tr: 0.5 }, { f: (t) => MB3(t + 0.4), t0: -2, t1: 9, tr: 0.5 }], flip: (t) => [t > -0.2 && t < 0.3, false] });
      box({ score: HOOK, multiball: Math.floor(lt * 2) % 2 });
      const k = ease(clamp(lt / D)), b = SHOT(bt); over(cam, lerp(885, 865, k), lerp(170, 210, k), 0.1, lerp(670, 672, k), lerp(630, 620, k), 0.1, lerp(42, 37, k)); G.focus(gw(760, 400), 1.6);
      putHazel({ c: hazelHi, expr: "determined", armA: [0.9, 0.5], armB: [1.1, 0.4] });
      putLance({ c: lanceHi, at: V(-0.55, 0, 1.0), dir: 1, expr: "grimace", sweat: 1 }); kit.sweat(head(lanceHi).add(V(0.3, 0.1, 0)), lt, 1);
      return R0({ post: dofTo(gw(b[0], b[1]), 0.0006, 0.006), capY: H * 0.84, fx: { vignette: 0.34 } });
    },

    // 18. Jackpot! (it drops in: the game's burst of pink, white and cyan, the shake, JACKPOT! 25,000)
    jackpot(lt, sh) {
      const cam = use(G), D = sh.dur, cap = 0.08, bt = 1.5 + lt;
      table(bt, { multiball: true, drops: [1, 1, 1], balls: [{ f: SHOT, t0: -2, t1: 9, hold: 1.62 }, { f: (t) => MB2(t + 1.2), t0: -2, t1: 9 }, { f: (t) => MB3(t + 0.4), t0: -2, t1: 9 }] });
      box({ score: lt > cap ? JACK : HOOK, multiball: Math.floor(lt * 5) % 2 });
      const k = ease(clamp(lt / D)); aimC(cam, gw(lerp(720, 700, k), lerp(300, 290, k), lerp(0.2, 0.24, k)), gw(SAUCER.x, SAUCER.y, 0), 44); shake(cam, 0.01 * clamp(1 - (lt - cap) * 1.5), lt); G.focus(gw(780, 340), 1.2);
      // the burst: 40 sparks out of the saucer (the game's K.burst)
      const a = lt - cap; G.sparks.clear(); if (a > 0 && a < 1.2) for (let j = 0; j < 40; j++) { const an = hsh(j, 1) * TAU, sp = 420 * (0.4 + 0.6 * hsh(j, 2)), d = sp * (1 - Math.exp(-3 * a)) / 3;
        G.sparks.add(G.L(SAUCER.x + Math.cos(an) * d, SAUCER.y + Math.sin(an) * d, 0.012 + 0.03 * Math.sin(Math.min(1, a * 2) * Math.PI)), new THREE.Color(["#ff4fd8", "#ffffff", "#3de8ff"][j % 3]), 2.2 * (1 - a / 1.2)); } G.sparks.done();
      if (a > 0) flash(0.5 * (1 - a / 0.25), "#ffffff");
      msg("JACKPOT! 25,000", "#ff4fd8", a, H * 0.22, 84, 2);
      return R0({ capY: H * 0.84 });
    },

    // 19. It's a tie! (the backbox: the score and the best, the same number)
    tie(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.sparks.clear(); G.sparks.done();
      table(lt, { multiball: true, drops: [1, 1, 1], balls: [{ f: (t) => MB2(t + 2.5), t0: -2, t1: 9 }, { f: (t) => MB3(t + 2.2), t0: -2, t1: 9 }, { f: (t) => path([[0, 760, 380], [2, 700, 520]])(t), t0: -2, t1: 9 }] });
      box({ score: JACK, multiball: Math.floor(lt * 5) % 2, bestHi: true });
      const b0 = G.boxAt(0.5, 0.55); aimC(cam, V(lerp(-0.06, 0.0, k), 1.95, lerp(0.35, 0.15, k)), b0, 52); G.focus(b0, 1.5);
      banner("TIE!", "#ffd23f", lt - 0.15, H * 0.2, 180, 2);
      return R0({ capY: H * 0.84 });
    },

    // 20. Multiball over. Last ball... draining. (two balls go down; MULTIBALL OVER; the last one rolls down the right side)
    over(lt, sh) {
      const cam = use(G), D = sh.dur, wl = wordAt(sh, "s17", /^last/i, 0.5);
      const A = path([[0, 560, 560], [0.5, 610, 700], [0.7, 625, 760]]), Bp = path([[0, 470, 520], [0.4, 480, 560], [0.75, 520, 600], [wl - 0.3, 615, 690], [wl - 0.1, 630, 760]]);
      const C = path([[0, 700, 300], [wl, 712, 380], [D, 726, 455], [D + 2, 760, 520]]);
      table(lt, { multiball: lt < wl - 0.1, drops: [1, 1, 1], balls: [{ f: A, t0: -1, t1: 0.68 }, { f: Bp, t0: -1, t1: wl - 0.12 }, { f: C, t0: -1, t1: 99 }] });
      box({ score: JACK, multiball: lt < wl - 0.1 ? Math.floor(lt * 5) % 2 : undefined, msg: lt > wl - 0.1 ? ["MULTIBALL OVER", "#ffffff"] : undefined });
      const k = ease(clamp(lt / D)); over(cam, lerp(640, 690, k), lerp(840, 820, k), lerp(0.7, 0.55, k), lerp(620, 700, k), lerp(520, 470, k), 0, 46); G.focus(gw(640, 560), 1.8);
      putHazel({ back: true, expr: "worried" });
      msg("MULTIBALL OVER", "#ffffff", lt - wl + 0.1, H * 0.2, 70, 1.6);
      return R0({ capY: H * 0.84 });
    },

    // 21. It clipped the slingshot. Ten points! (slow motion: down past the right slingshot, it kicks, +10; then it drains)
    sling(lt, sh) {
      const cam = use(G), D = sh.dur, wt = wordAt(sh, "s18", /^ten/i, 0.65), wc = wordAt(sh, "s18", /^clipped/i, 0.3);
      const hit = wc + 0.25, B = path([[0, 726, 455], [hit, 772, 520], [hit + 0.5, 715, 535], [hit + 1.4, 668, 640], [D + 0.4, 650, 760]]);
      const { evs } = table(lt, { drops: [1, 1, 1], balls: [{ f: B, t0: -1, t1: 99, tr: 0.6 }] });
      const sl = evAt(evs, "sling", 1)[0] ?? hit; box({ score: lt > sl ? FINAL : JACK });
      const k = ease(clamp(lt / D)); over(cam, lerp(600, 590, k), lerp(700, 730, k), lerp(0.28, 0.32, k), lerp(760, 730, k), lerp(500, 560, k), 0, lerp(42, 46, k)); G.focus(gw(760, 520), 1.2);
      if (lt > sl) { pop(gw(785, 505, 0.05), "+10", (lt - sl) * 0.5, "#ff4fd8", 110); flash(0.25 * (1 - (lt - sl) / 0.2), "#ff4fd8"); }
      if (lt > wt - 0.1) label(gw(SAUCER.x, SAUCER.y + 40, 0.03), "148,510", (lt - wt) / 0.4, "#ffd23f", 96, 0, -40);
      return R0({ capY: H * 0.84, fx: { vignette: 0.32 } });
    },

    // 22. Hazel wins. By ten. (game over: the backbox shows 148,510, and the BEST line now says 148,510 too)
    results(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wb = wordAt(sh, "s19", /^wins/i, 0.5);
      table(lt, { drops: [0, 0, 0] }); box({ score: FINAL, best: FINAL, over: true, bestHi: true });
      const b0 = G.boxAt(0.5, 0.55); aimC(cam, V(lerp(0.1, 0.05, k), lerp(2.0, 1.95, k), lerp(0.75, 0.55, k)), b0.clone().add(V(0, -0.25, 0)), 54); G.focus(b0, 2);
      putHazel({ c: hazelHi, expr: "laugh", armA: [2.7, 0.2], armB: [2.6, 0.2], bounce: Math.abs(Math.sin(lt * 9)) * 0.05, back: false });
      kit.confetti(lt, clamp(lt * 3));
      kit.draw((g) => { const a = sm(wb - 0.1, wb + 0.2, lt); if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = "rgba(7,6,22,.86)"; g.beginPath(); g.roundRect(120, H * 0.6, W - 240, 300, 40); g.fill(); g.strokeStyle = "#ffd23f"; g.lineWidth = 8; g.stroke(); g.restore();
        kit.ink(g, "HAZEL  148,510", W / 2, H * 0.6 + 95, 80, "#ffd23f", 0, a); kit.ink(g, "LANCE  148,500", W / 2, H * 0.6 + 205, 70, "#9aa0c8", 0, a); });
      return R0({ capY: H * 0.86 });
    },

    // 23. Lance has been flipping out ever since. (purple and steaming, flapping his arms like flippers)
    fume(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wf = wordAt(sh, "s20", /^flipping/i, 0.5);
      table(lt, {}); box({ score: FINAL, best: FINAL, over: true });
      const at = V(1.05, 0, 0.35); aimC(cam, V(lerp(1.6, 1.5, k), 1.35, lerp(2.45, 2.2, k)), V(0.85, 1.08, 0.3), 44); G.focus(at, 2.2);
      const fl = lt > wf - 0.2 ? Math.sin(lt * 16) : 0;
      putLance({ c: lanceHi, at, expr: "angry", fume: sm(0, 0.8, lt), armA: [1.6 + fl * 0.7, 0.2], armB: [1.6 - fl * 0.7, 0.2], bounce: lt > wf ? Math.abs(Math.sin(lt * 16)) * 0.03 : 0, dir: -1 });
      putHazel({ expr: "laugh", armA: [2.6, 0.2], armB: [2.7, 0.2], bounce: Math.abs(Math.sin(lt * 9)) * 0.05 });
      putKids(lt, (i) => ({ ...cheerO(lt, i), ...(i === 2 ? { pos: V(1.95, 0, -0.7) } : i === 4 ? { pos: V(-1.2, 0, 1.2) } : {}) }));
      if (lt > wf - 0.1) kit.draw((g) => kit.ink(g, "FLIPPING OUT", W / 2, H * 0.68, 96 * (0.7 + 0.3 * eo((lt - wf) * 3)), "#ff4fd8", -0.05, clamp((lt - wf) * 5)));
      return R0({ post: dofTo(head(lanceHi), 0.0008, 0.007), capY: H * 0.84 });
    },
  };
  const XF = { intro: 0.3 };
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "LIGHT THE LANES. HIT THE JACKPOT.", chips: [["FLIP FRENZY", "#ff4fd8"]], tFree: a.t + 0.05, genres: [wt(a, /^flip/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { G.sparks.clear(); G.sparks.done(); G.signMat.color.setScalar(1.7); G.signMat.opacity = 1; const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
