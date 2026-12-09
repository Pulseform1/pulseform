// FINAL LAP. Turbo Laps on Sunset Loop: six karts, three laps. Cold open on the last corner of the last lap, Kiki (nine, the
// free Stock kart) and Duke (Gold Plated, never loses) side by side and drifting; it freezes, and rewinds forty seconds.
// The grid; Duke nails the rocket start, Kiki floors it too early and bogs down, dead last. So she drifts: the sparks go
// blue, orange, purple; let go for a turbo, bigger the longer you held it. The boost pad every lap. Fifth, fourth, third.
// Rocco blocks her, runs wide off the asphalt and the grass slows him right down. Final lap: Duke first, Kiki right behind,
// in his slipstream; Duke sweats. The last corner (a left hairpin into a long right sweeper: one drift can last through
// both): Duke lets go at orange (SUPER TURBO), Kiki holds on, in slow motion, to purple: ULTRA TURBO. Photo finish: the
// same time to the tenth (the game shows finish times to one decimal), Kiki first. Duke goes as purple as her sparks.
// The race itself is race.js + plan.js: every kart's place at any race time, on the game's own track.
import * as THREE from "three";
import { makeRace, makeDecor, KARTS, K, tierCol, HW, LAPS } from "./race.js";
import { PLAN } from "./plan.js";
import { createSunsetLoop, makeKart, SC, wp } from "../../sets/sunsetloop.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
// a piecewise map (film seconds -> race seconds), eased between keys
const tmap = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1] + (t - ks[0][0]) * ((ks[1][1] - ks[0][1]) / (ks[1][0] - ks[0][0])); for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } const n = ks.length - 1; return ks[n][1] + (t - ks[n][0]) * ((ks[n][1] - ks[n - 1][1]) / (ks[n][0] - ks[n - 1][0])); };

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const KIKIS = { ...BIG, h: 0.98, headR: 0.29, bw: 0.42, bh: 0.36, top: "#ffd23f", bottom: "#2a3a5a", split: 0.36, pattern: "hoodie", patC: "#ff8a3a", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "flyhelm", hatC: "#ff4d6d", band: "#ffffff", hair: "pigtails", hairC: "#4a2a1a", freckles: true, brows: "#3a2016" };
const DUKES = { ...BIG, h: 1.32, headR: 0.3, bw: 0.56, bh: 0.56, top: "#1d1b2a", bottom: "#2a2a34", split: 0.3, pattern: "tee", patC: "#f2c230", shirt: "#f2c230", belt: "#1a1020",
  hat: "flyhelm", hatC: "#f2c230", band: "#1d1b2a", hair: "spiky", hairC: "#2a2222", brows: "#1a1414", shades: "#2a2440" };
const ROCCOS = { ...BIG, h: 1.22, headR: 0.29, bw: 0.52, bh: 0.5, top: "#3e7cff", bottom: "#2a2a34", split: 0.3, pattern: "stripes", patC: "#ff9f43", shirt: "#f2f0ea", belt: "#1a1020",
  hat: "flyhelm", hatC: "#ff9f43", band: "#ffffff", hair: "tuft", hairC: "#1a1a2a", brows: "#1a1414" };
const BOT = (i) => ({ ...BIG, h: 1.1 + (i % 2) * 0.08, headR: 0.28, bw: 0.48, bh: 0.48, top: ["#2fd06a", "#a05aff", "#2ac8c8"][i], bottom: "#2a3a5a", split: 0.3, pattern: ["tee", "hoodie", "stripes"][i], patC: "#f4f0e6",
  shirt: "#f2f0ea", belt: "#2a2020", hat: "flyhelm", hatC: ["#ffffff", "#ffd23f", "#ff4d6d"][i], band: "#1d1b1f", hair: ["bangs", "curly", "ponytail"][i], hairC: ["#5a3a22", "#2a2222", "#c8a050"][i], brows: "#2a2222" });
const FOLK = (i) => ({ ...BIG, h: 1.16 + (i % 3) * 0.07, headR: 0.27, bw: 0.48, bh: 0.58, top: ["#ff4d6d", "#3ec5ff", "#ffd23f", "#2fd06a", "#a05aff", "#ff8a3a"][i % 6], bottom: ["#2a3a5a", "#3a3a4a", "#5a4a3a"][i % 3], split: 0.3,
  pattern: ["tee", "hoodie", "stripes", "tee", "plaid", "hoodie"][i % 6], patC: "#f4f0e6", shirt: "#f2f0ea", belt: "#2a2020", hat: ["cap", "none", "none", "headband", "none", "cap"][i % 6], hatC: ["#3a6ab8", "#000", "#000", "#ffd23f", "#000", "#c8323a"][i % 6], band: "#8a2a2e",
  hair: ["tuft", "bangs", "curly", "sides", "ponytail", "spiky"][i % 6], hairC: ["#2a2222", "#5a3a22", "#1a1a2a", "#c8a050", "#6a3a22", "#2a2222"][i % 6], brows: "#2a2222" });

export async function makeShots(renderer, tl) {
  const R = makeRace(PLAN), tr = R.tr, L = R.L;
  const G = createSunsetLoop(tr, makeDecor(tr));
  const karts = KARTS.map((k) => { const g = makeKart(k.col, k.skin); G.scene.add(g); return g; });
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, shadesOff: false, sweat: 0, laughTears: 0, ...o });
  const kiki = mk(KIKIS, { res: 1.6 }), kikiHi = mk(KIKIS, { res: 3.2 }), duke = mk(DUKES, { res: 1.6 }), dukeHi = mk(DUKES, { res: 3.2 }), rocco = mk(ROCCOS, { res: 1.6 }), roccoHi = mk(ROCCOS, { res: 3 });
  const bots = [0, 1, 2].map((i) => mk(BOT(i), { res: 1.1 }));
  const folk = Array.from({ length: 10 }, (_, i) => mk(FOLK(i), { res: 1.1 }));
  const driver = (k, hi = false) => (k === K.kiki ? (hi ? kikiHi : kiki) : k === K.duke ? (hi ? dukeHi : duke) : k === K.rocco ? (hi ? roccoHi : rocco) : bots[k - 2]);
  const KC = KARTS.map((k) => k.col);

  // ------------------------------------------------------------------ the race on screen
  const st = (k, rt) => R.state(k, rt);
  // pose one kart at race time rt (the body leans out in a drift, the nose lifts on a boost, it shudders on grass / bogged down)
  const poseKart = (k, rt) => { const S = st(k, rt), g = karts[k], turn = tr.at(S.s).turn;
    const steer = clamp(turn * 900, -0.5, 0.5) * (S.dd ? -1 : 1) * (S.dk > 0.3 ? 1 : 0) + clamp(turn * 700, -0.45, 0.45) * (1 - S.dk);
    const bump = S.onGrass ? Math.sin(rt * 47 + k) * 0.03 : S.stalled ? Math.sin(rt * 61) * 0.025 : 0;
    g.visible = true; g.userData.pose(S.x, S.y, S.a, { steer, roll: -Math.sign(turn) * 0.06 * S.dk + bump, pitch: S.boost ? 0.04 : 0, spin: S.s * SC / 0.22, h: Math.abs(bump) * 0.5 });
    const u = g.userData; u.dg.visible = S.drift > 0.8; if (u.dg.visible) { u.dg.material.color.set(tierCol(S.drift)[0]); u.dg.scale.setScalar(1.5 + 0.25 * Math.sin(rt * 40 + k)); }
    u.flame.visible = !!S.boost && !S.fin; if (u.flame.visible) { const big = S.boost.kind === "turbo" ? [1, 1, 1.1, 1.25][S.boost.lv] : 1, f = big * (0.85 + 0.3 * hsh(Math.floor(rt * 30), k)); u.flame.scale.set(f, 1 + (big - 1) * 0.5, 1 + (big - 1) * 0.5); u.fo.position.x = -0.4; u.fi.position.x = -0.25; }
    return S; };
  const poseAll = (rt, only = null) => { if (rt > 2.5) G.setLights(0); if (rt > -5) { const ld = R.state(R.order(rt)[0], rt).lap; G.board.userData.set(rows(rt, false), { lap: Math.min(3, Math.max(1, ld + 1)), final: ld >= 2, flash: ld >= 2 && Math.sin(rt * 12) > 0 ? 1 : 0 }); } karts.forEach((g, k) => { g.visible = false; }); const out = []; for (let k = 0; k < karts.length; k++) if (!only || only.includes(k)) out[k] = poseKart(k, rt); return out; };
  // the particles for every shown kart at race time rt: drift sparks from both rear wheels (the tier colour), the turbo burst on
  // release, the pad burst, the rocket-start burst, smoke when bogged down, dirt and brown skid marks on the grass, black skids
  const C3 = (h) => new THREE.Color(h);
  const fx = (rt, only = null, o = {}) => {
    G.sparks.clear(); G.smoke.clear(); G.dirt.clear(); G.skids.clear();
    const ks = only || karts.map((_, k) => k), gy = (v, age, vy) => Math.max(0.03, v + vy * age - 4.9 * age * age);
    const emit = (p0, dir, n, speed, life, cols, seed, age, up = 2.2, spread = 1.3, bright = 2.4, size = 1) => { for (let j = 0; j < n; j++) { const h1 = hsh(seed, j, 1), h2 = hsh(seed, j, 2), h3 = hsh(seed, j, 3), lf = life * (0.6 + 0.7 * h3); if (age < 0 || age > lf) continue;
        const a = dir + (h1 - 0.5) * spread, v = speed * (0.35 + 0.65 * h2), d = (1 - Math.exp(-3 * age)) / 3, vy = up * (0.4 + h1 * 0.9);
        G.sparks.add(V(p0.x + Math.cos(a) * v * d, gy(p0.y + 0.05, age, vy), p0.z + Math.sin(a) * v * d), C3(cols[j % cols.length]), bright * (1 - age / lf * 0.6)); } };
    for (const k of ks) { const c = R.karts[k], g = karts[k];
      // drift sparks: every 0.03 s while the drift has passed 0.8 s
      for (let j = 0; j < 14; j++) { const te = Math.floor(rt / 0.03) * 0.03 - j * 0.03, age = rt - te; const S = st(k, te); if (S.drift <= 0.8) continue;
        const fa = S.a + Math.PI; for (const sd of [-1, 1]) { const rr = rearAt(k, te, sd); emit(rr, fa + sd * 0.35, 8, 9, 0.42, tierCol(S.drift), te * 100 + k * 7 + sd, age, 2.6, 1.5, 1.5); } }
      // the turbo burst on release
      for (const d of c.drifts) { const age = rt - d.t1; if (d.lv && age >= 0 && age < 0.7) { const S = st(k, d.t1); emit(rearAt(k, d.t1, 0), S.a + Math.PI, 12 + d.lv * 8, 11, 0.55, tierCol([0, 1, 2, 3][d.lv]), d.t1 * 100 + k, age, 3, 1.4, 1.6); } }
      // pads and the rocket start
      for (const tp of c.pads) { const age = rt - tp; if (age >= 0 && age < 0.5) { const S = st(k, tp); emit(rearAt(k, tp, 0), S.a + Math.PI, 20, 9, 0.4, ["#ffd23f", "#ff9f43", "#ffffff"], tp * 50 + k, age, 2.5, 1.6, 1.5); } }
      if (c.P.rocket && rt >= 0 && rt < 0.6) { const S = st(k, 0); emit(rearAt(k, 0, 0), S.a + Math.PI, 26, 8, 0.5, ["#ffd23f", "#ff9f43", "#ffffff"], 9 + k, rt, 2, 1.0, 1.5); }
      // bogged down: grey smoke from the back
      if (c.stall) for (let j = 0; j < 30; j++) { const te = Math.floor(rt / 0.05) * 0.05 - j * 0.05, age = rt - te; if (te < c.stall[0] - 0.1 || te > c.stall[1] + 0.2 || age > 1.4) continue; const p = rearAt(k, te, 0), h1 = hsh(te * 9, k), h2 = hsh(te * 7, k, 2);
        G.smoke.add(V(p.x + (h1 - 0.5) * 0.6 * (1 + age), p.y + 0.3 + age * 1.1, p.z + (h2 - 0.5) * 0.6 * (1 + age)), C3("#9a9aa6"), 1 - age / 1.4); }
      // grass: brown clods flicked up, brown marks
      for (let j = 0; j < 20; j++) { const te = Math.floor(rt / 0.03) * 0.03 - j * 0.03, age = rt - te; const S = st(k, te); if (!S.onGrass || S.sp < 60) continue;
        for (const sd of [-1, 1]) { const p = rearAt(k, te, sd); for (let q = 0; q < 2; q++) { const h1 = hsh(te * 31, k + sd, q), h2 = hsh(te * 17, k, q + 3), vy = 2 + h1 * 3, a = S.a + Math.PI + (h2 - 0.5) * 1.6, v = 2 + h2 * 3;
            if (age < 0.6) G.dirt.add(V(p.x + Math.cos(a) * v * age, Math.max(0.02, 0.1 + vy * age - 4.9 * age * age), p.z + Math.sin(a) * v * age), C3(q ? "#7a5a2a" : "#4f8f2a"), 1); } } }
      // skid marks: the last 3 s of drifting (black) and grass (brown, drawn the same dark here)
      for (const sd of [-1, 1]) { let prev = null; for (let te = rt - 3; te <= rt; te += 0.05) { const S = st(k, te); const on = (S.dk > 0.4 && S.sp > 80) || S.onGrass; const p = on ? rearAt(k, te, sd, 16) : null; if (p && prev) G.skids.seg(prev, p, 0.14); prev = p; } } }
    if (o.extra) o.extra();
    G.sparks.done(); G.smoke.done(); G.dirt.done(); G.skids.done(); };
  // a rear wheel's ground point (game frame: 16 back, 12 to the side) at race time te
  const rearAt = (k, te, sd = 0, back = 20) => { const S = st(k, te), ca = Math.cos(S.a), sa = Math.sin(S.a), x = S.x - ca * back - sa * sd * 12, y = S.y - sa * back + ca * sd * 12; return wp(x, y, 0.08); };

  // a driver in their seat: placed after the camera is set (faces left or right by where the nose points on screen; from
  // behind, the back of the helmet)
  const SIT = 0.3;
  const seat = (k, o = {}) => { const g = karts[k]; if (!g.visible) return; const c = o.c || driver(k, o.hi), sp = g.userData.seatWorld(), nose = g.localToWorld(V(1.2, 0.3, 0)), [ax] = kit.toScreen(sp), [bx] = kit.toScreen(nose);
    const cam = kit.cur.camera, f = g.userData.fwd(), v = cam.position.clone().sub(sp); v.y = 0; const back = v.normalize().dot(f) < -0.62;
    return P(c, { pos: sp.add(V(0, -SIT + 0.04, 0)), sit: SIT, dir: Math.abs(bx - ax) < 25 ? (o.dir ?? 1) : bx > ax ? 1 : -1, armA: [1.5, 0.55], armB: [1.4, 0.5], expr: "determined", back: o.back ?? back, ...o }); };
  const seatAll = (rt, who = {}) => karts.forEach((g, k) => g.visible && seat(k, who[k] || {}));
  // the crowd in the front of the stand (drawn folk) and two marshals by the gantry
  const crowd = (lt, f = () => ({})) => folk.forEach((c, i) => { const sp = G.stand.position, p = V(sp.x + 1.2 + (i % 2) * 0.5, 0, sp.z - 9 + i * 2.0); P(c, { pos: p, dir: 1, expr: "happy", armA: [0.4, 0.3], armB: [0.4, 0.3], t: lt, ...f(i, p) }); });
  const cheerO = (lt, i) => ({ expr: "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.07, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });

  // ------------------------------------------------------------------ cameras
  const kpos = (k) => karts[k].position.clone();
  const kfwd = (k) => karts[k].userData.fwd();
  // a camera in a kart's frame: back (+ behind), side (+ the driver's right), up; looking at a point ahead in the same frame
  const kframe = (k, rt, back, side, up, ahead = 4, lookUp = 0.5, lookSide = 0) => { const S = st(k, rt), tg = tr.at(S.s), a = tg.a, f = V(Math.cos(a), 0, Math.sin(a)), r = V(-Math.sin(a), 0, Math.cos(a)), p = kpos(k);
    return [p.clone().addScaledVector(f, -back).addScaledVector(r, side).add(V(0, up, 0)), p.clone().addScaledVector(f, ahead).addScaledVector(r, lookSide).add(V(0, lookUp, 0))]; };
  const onTrack = (s, ahead, lat = 0, up = 0.6) => { const p = tr.at(s + ahead / SC, lat); return wp(p.x, p.y, up); };
  const aimC = (cam, pos, look, fov) => { if (pos.y < 0.25) pos.y = 0.25; aim(cam, pos, look, fov); };
  // a whip pan into the shot: the camera swings in from the side over the first 0.22 s
  const whip = (cam, lt, dir = 1, d = 0.2) => { if (lt >= d) return 0; const k = 1 - eo(lt / d); cam.rotateY(dir * k * 0.55); return k; };
  const whipDraw = (k, dir = 1) => k > 0.02 && kit.draw((g) => { g.save(); const r = rng(Math.floor(k * 100) + 3); for (let i = 0; i < 40; i++) { g.globalAlpha = k * (0.15 + r() * 0.3); g.fillStyle = r() > 0.5 ? "#ffffff" : "#ffe6c0"; const y = r() * H, w = 200 + r() * 700; g.fillRect(r() * W - w / 2, y, w, 3 + r() * 10); } g.restore(); });
  // speed lines (like the game's boost lines): long streaks rushing out from the middle of the frame
  const speedLines = (k, lt, cx = W / 2, cy = H * 0.5, col = "#ffffff") => k > 0.02 && kit.draw((g) => { g.save(); g.lineCap = "round";
    for (let i = 0; i < 26; i++) { const a = (i * 2.4 + 0.3) % TAU, ph = (lt * 2.6 + hsh(i, 3)) % 1, r0 = 380 + ph * 900, len = 160 + 260 * hsh(i, 5);
      g.globalAlpha = k * 0.55 * Math.sin(ph * Math.PI); g.strokeStyle = col; g.lineWidth = 4 + 6 * hsh(i, 7); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.2); g.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 1.2); g.stroke(); } g.restore(); });
  // a game-style banner (ROCKET START!, ULTRA TURBO!, SLIPSTREAM!, 4TH!): pops in, holds, fades
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.35 ? Math.max(0, (dur - a) / 0.35) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x + dx, y + dy, px * s, col, rot, clamp(k * 4)); });
  // the game's drift meter (blue / orange / purple marks at 0.8 and 1.6, full at 2.6), drawn big
  const meter = (d, a, y = H * 0.2) => a > 0 && kit.draw((g) => { const w = 720, x0 = (W - w) / 2, f = clamp(d / 2.6); g.save(); g.globalAlpha = a; g.fillStyle = "rgba(10,10,24,.72)"; g.beginPath(); g.roundRect(x0 - 30, y - 70, w + 60, 140, 34); g.fill();
    g.font = "400 40px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("DRIFT", x0, y - 32);
    g.fillStyle = "rgba(255,255,255,.15)"; g.fillRect(x0, y, w, 34); g.fillStyle = d > 2.6 ? "#d18cff" : d > 1.6 ? "#ff9f43" : d > 0.8 ? "#3ec5ff" : "rgba(255,255,255,.55)"; g.fillRect(x0, y, f * w, 34);
    g.fillStyle = "#0a0a18"; for (const lv of [0.8, 1.6]) g.fillRect(x0 + lv / 2.6 * w - 4, y - 6, 8, 46); g.restore(); });
  const rewind = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  const flash = (k) => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); g.restore(); });
  // the standings at race time rt (finish times once over the line, like the game's list)
  const rows = (rt, showT = true) => R.order(rt).map((k) => ({ name: KARTS[k].name, col: KC[k], time: showT && R.karts[k].fin && rt >= R.karts[k].fin ? R.karts[k].fin.toFixed(1) : "" }));
  const FX = { grain: 0, vignette: 0.2 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  const tick = (t) => { G.flutter(t); G.padFlash(t); };

  // race-time anchors (from the plan)
  const KK = R.karts[K.kiki], DK = R.karts[K.duke], RK = R.karts[K.rocco];
  const D3 = KK.drifts[3], DD3 = DK.drifts[2];   // the last corner: Kiki 39.2-43.2, Duke 39.0-40.9
  const FREEZE = 40.75;

  const SH = {
    // 1-2. Last lap. Last corner. Two karts, side by side. / And only one of them is going to win. (into the hairpin, then
    // everything stops: the sparks hang in the air and the camera keeps moving round them)
    hook(lt, sh, t) {
      const cam = use(G), D = sh.dur, fz = sh.L("h2") - 0.15, rt = lt < fz ? lerp(FREEZE - fz * 0.5, FREEZE, lt / fz) : FREEZE;
      const S = poseAll(rt), mid = kpos(K.kiki).lerp(kpos(K.duke), 0.5); G.focus(mid, 24); fx(rt);
      if (lt < fz) { const k = ease(clamp(lt / fz)), sm0 = (S[K.kiki].s + S[K.duke].s) / 2;
        aimC(cam, onTrack(sm0, lerp(5.2, 4.0, k), lerp(-130, -95, k), lerp(0.32, 0.45, k)), mid.clone().add(V(0, 0.75, 0)).lerp(kpos(K.kiki).add(V(0, 0.6, 0)), 0.25), 56); hand(cam, 0.04, lt); }
      else { const l = lt - fz, k = ease(clamp(l / (D - fz))), a0 = Math.atan2(cam.position.z - mid.z, cam.position.x - mid.x); const f = kfwd(K.kiki), ang = Math.atan2(f.z, f.x) - lerp(0.25, 0.95, k);
        aimC(cam, mid.clone().add(V(Math.cos(ang) * lerp(7.2, 6.2, k), lerp(1.1, 1.9, k), Math.sin(ang) * lerp(7.2, 6.2, k))), mid.clone().add(V(0, 0.55, 0)), lerp(48, 44, k)); }
      seatAll(rt, { [K.kiki]: { hi: true, expr: "determined" }, [K.duke]: { hi: true, expr: lt > fz ? "smug" : "grin" } });
      if (lt > fz) { const l = lt - fz; flash(0.6 * (1 - l / 0.25)); label(kpos(K.duke).add(V(0, 1.75, 0)), "DUKE", (l - 0.3) / 0.5, "#f2c230", 70); label(kpos(K.kiki).add(V(0, 1.5, 0)), "KIKI", (l - 0.6) / 0.5, "#ff6d8a", 70); }
      return R0({ capY: H * 0.8, post: lt > fz ? dofTo(mid, 0.0006, 0.006) : {} });
    },

    // 3. Rewind to the start. (the whole race runs backwards round the loop, from high up)
    rewind(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), rt = lerp(FREEZE, -1.5, Math.pow(clamp(lt / (D - 0.15)), 0.8));
      poseAll(rt); fx(rt); G.setLights(0); G.focus(V(0, 0, 0), 60);
      aimC(cam, V(lerp(-6, 8, k), lerp(40, 70, k), lerp(52, 60, k)), V(0, 0, lerp(4, 0, k)), 52); seatAll(rt);
      rewind(Math.sin(clamp(lt / D) * Math.PI) * 0.9 + 0.1, lt); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, 200, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.62 });
    },

    // 4. Turbo Laps. Six karts. Three laps. Sunset Loop. (the whole track from the sky at sunset, coming down to the grid)
    grid(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), rt = -3; poseAll(rt); fx(rt); G.setLights(0);
      const g0 = kpos(K.duke).lerp(kpos(K.kiki), 0.5); G.focus(lerp(0, 1, k) > 0.5 ? g0 : V(0, 0, 0), lerp(70, 22, k));
      const far = V(-62, 58, 42), near = g0.clone().add(V(-9, 4.2, 8.5)); aimC(cam, far.clone().lerp(near, ease(clamp((lt - D * 0.45) / (D * 0.55)))), V(0, 0, 0).lerp(g0.clone().add(V(0, 0.3, -2)), ease(clamp((lt - D * 0.4) / (D * 0.6)))), lerp(50, 44, k));
      seatAll(rt, { [K.duke]: { expr: "smug" } });
      const w6 = wordAt(sh, "s1", /^six/i, 0.3), w3 = wordAt(sh, "s1", /^three/i, 0.55), ws = wordAt(sh, "s1", /^sunset/i, 0.8);
      kit.draw((g) => { kit.ink(g, "6 KARTS", W / 2, H * 0.2, 110 * (0.7 + 0.3 * eo((lt - w6) * 3)), "#ffd23f", -0.05, clamp((lt - w6) * 5));
        kit.ink(g, "3 LAPS", W / 2, H * 0.27, 110 * (0.7 + 0.3 * eo((lt - w3) * 3)), "#ffffff", -0.05, clamp((lt - w3) * 5));
        kit.ink(g, "SUNSET LOOP", W / 2, H * 0.35, 120 * (0.7 + 0.3 * eo((lt - ws) * 3)), "#ff8ab0", -0.05, clamp((lt - ws) * 5)); });
      return R0({ capY: H * 0.76 });
    },

    // 5. Duke. Gold-plated kart. Never loses. (pole position, the gold shining, the shades)
    duke(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), rt = -2.6; poseAll(rt); fx(rt); G.setLights(0);
      const p = kpos(K.duke), f = kfwd(K.duke), r = V(-f.z, 0, f.x); G.focus(p, 12);
      aimC(cam, p.clone().addScaledVector(f, lerp(3.6, 2.9, k)).addScaledVector(r, lerp(-1.9, -1.4, k)).add(V(0, lerp(0.7, 0.95, k), 0)), p.clone().add(V(0, 0.65, 0)).addScaledVector(f, 0.2), 40);
      const go = wordAt(sh, "s2", /^gold/i, 0.3), nv = wordAt(sh, "s2", /^never/i, 0.7);
      seat(K.duke, { hi: true, expr: lt > nv ? "smug" : "grin", armA: [1.5, 0.55], armB: lt > go ? [2.6 + Math.sin(lt * 7) * 0.08, 0.25] : [1.4, 0.5] });
      kit.sparkle(p.clone().add(V(0, 0.5, 0)), lt, sm(go - 0.1, go + 0.3, lt), 220);
      label(p.clone().add(V(0, -0.1, 0)).addScaledVector(f, 0.6), "GOLD PLATED", (lt - go) / 0.5, "#ffd23f", 64, 0, 120);
      if (lt > nv - 0.1) label(head(dukeHi).add(V(0, 0.55, 0)), "NEVER LOSES", (lt - nv) / 0.5, "#ffffff", 60, 0, -60);
      return R0({ post: dofTo(head(dukeHi), 0.0008, 0.007), capY: H * 0.8 });
    },

    // 6. Kiki. Nine years old. The free kart. (last on the grid; the plain red kart, nothing on it)
    kiki(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), rt = -2.3; poseAll(rt); fx(rt); G.setLights(0);
      const p = kpos(K.kiki), f = kfwd(K.kiki), r = V(-f.z, 0, f.x); G.focus(p, 12);
      aimC(cam, p.clone().addScaledVector(f, lerp(3.2, 2.6, k)).addScaledVector(r, lerp(1.6, 1.2, k)).add(V(0, lerp(0.55, 0.75, k), 0)), p.clone().add(V(0, 0.55, 0)).addScaledVector(f, 0.2), 42);
      const ni = wordAt(sh, "s3", /^nine/i, 0.3), fr = wordAt(sh, "s3", /^free/i, 0.75);
      seat(K.kiki, { hi: true, expr: lt > fr ? "determined" : "smile", armA: [1.5, 0.55], armB: lt > ni && lt < ni + 0.8 ? [2.5, 0.3] : [1.4, 0.5] });
      label(p.clone().add(V(0, -0.1, 0)).addScaledVector(f, 0.6), "STOCK · FREE", (lt - fr) / 0.5, "#ffffff", 60, 0, 120);
      if (lt > ni) label(head(kikiHi).add(V(0, 0.5, 0)), "AGE 9", (lt - ni) / 0.5, "#ff8ab0", 58, 0, -50);
      return R0({ post: dofTo(head(kikiHi), 0.0008, 0.007), capY: H * 0.8 });
    },

    // 7. Hit the gas just before GO, and you get a rocket start. (the gantry: one, two, three red)
    count(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), rt = -1.2; const n = Math.min(3, 1 + Math.floor(lt / (D / 3)));
      poseAll(rt); fx(rt); G.setLights(n); const gp = G.gantry.position.clone(); G.focus(gp, 30);
      // low on the grid, looking up past the front row at the lights
      const f = kfwd(K.duke), r = V(-f.z, 0, f.x), p0 = kpos(K.duke).lerp(kpos(K.rocco), 0.5);
      aimC(cam, p0.clone().addScaledVector(f, lerp(13.5, 12.2, k)).add(V(0, lerp(0.8, 0.65, k), 0)).addScaledVector(r, lerp(-1.4, -0.8, k)), p0.clone().add(V(0, 1.9, 0)).addScaledVector(f, -2.5), 50);
      karts.forEach((g) => (g.position.y += Math.sin(lt * 70 + g.id) * 0.008));   // engines revving
      seatAll(rt, { [K.duke]: { expr: "grin" } });
      const gw = wordAt(sh, "s4", /^go/i, 0.4), rk = wordAt(sh, "s4", /^rocket/i, 0.8);
      const gs = wordAt(sh, "s4", /^gas/i, 0.2);   // a tip, not the start: the lights are still red here
      if (lt > gs - 0.1) { label(gp.clone().add(V(0, 2.4, 0)), "TIP:", (lt - gs) / 0.4, "#ffd23f", 60, 0, -150); label(gp.clone().add(V(0, 2.4, 0)), "HIT GAS JUST", (lt - gs) / 0.4, "#ffffff", 78, 0, -80); }
      if (lt > gw - 0.1) label(gp.clone().add(V(0, 2.4, 0)), "BEFORE GO", (lt - gw) / 0.4, "#3dff7a", 78, 0, -5);
      return R0({ capY: H * 0.78 });
    },

    // 8. Duke nailed it. (GO: the lights go green, his rocket start: yellow sparks and the flame)
    go(lt, sh) {
      const cam = use(G), D = sh.dur, rt = -0.25 + lt * 0.8; poseAll(rt); fx(rt); G.setLights(3, rt >= 0); const p = kpos(K.duke); G.focus(p, 18);
      const f = kfwd(K.duke), r = V(-f.z, 0, f.x), base = st(K.duke, -1); const p0 = wp(base.x, base.y);
      aimC(cam, p0.clone().addScaledVector(f, 9.5).addScaledVector(r, -2.6).add(V(0, 0.55, 0)), p.clone().add(V(0, 0.6, 0)), 40); if (rt > 0) shake(cam, 0.03 * clamp(1 - rt), lt);
      seatAll(rt, { [K.duke]: { hi: true, expr: rt > 0 ? "laugh" : "grin" } });
      banner("ROCKET START!", "#3dff7a", rt - 0.05, H * 0.3, 104);
      return R0({ capY: H * 0.78 });
    },

    // 9. Kiki went too early. Bogged down. Dead last. (smoke out of her kart, the pack gone)
    stall(lt, sh) {
      const cam = use(G), D = sh.dur, rt = -0.1 + lt * 0.75; poseAll(rt); fx(rt); G.setLights(3, rt >= 0); const p = kpos(K.kiki); G.focus(p, 20);
      const f = kfwd(K.kiki), r = V(-f.z, 0, f.x), base = wp(st(K.kiki, -1).x, st(K.kiki, -1).y);
      aimC(cam, base.clone().addScaledVector(f, 4.3).addScaledVector(r, 2.3).add(V(0, 0.85, 0)), p.clone().add(V(0, 0.55, 0)).addScaledVector(f, -0.6), 44);
      const bg = wordAt(sh, "s6", /^bogged/i, 0.4), dl = wordAt(sh, "s6", /^dead/i, 0.75);
      seatAll(rt, { [K.kiki]: { hi: true, expr: lt > bg ? "shock" : "determined", sweat: lt > bg ? 1 : 0 } });
      if (lt > bg) kit.sweat(head(kikiHi).add(V(0.3, 0.1, 0)), lt, 1);
      banner("Too early! Bogged down", "#ff9f43", rt - 0.02, H * 0.27, 76, Math.min(2.2, Math.max(1.2, -0.12 + (dl - 0.05) * 0.75)));
      if (lt > dl - 0.05) label(head(kikiHi).add(V(0, 0.6, 0)), "6TH", (lt - dl) / 0.4, "#ff4d6d", 110);
      return R0({ post: dofTo(head(kikiHi), 0.0005, 0.006), capY: H * 0.8 });
    },

    // 10. So she drifted. Hold the handbrake, and the sparks go blue... orange... purple! (lap 1, the last corner: low beside
    // her, the sparks changing colour with each word; the game's drift meter fills)
    drift(lt, sh) {
      const cam = use(G), D = sh.dur, d0 = KK.drifts[0].t0;
      const wb = wordAt(sh, "s7", /^blue/i, 0.55), wo = wordAt(sh, "s7", /^orange/i, 0.7), wpu = wordAt(sh, "s7", /^purple/i, 0.88);
      const rt = tmap([[0, d0 - 0.9], [wb, d0 + 0.84], [wo, d0 + 1.64], [wpu, d0 + 2.64], [D, d0 + 2.64 + (D - wpu) * 0.6]])(lt);
      const S = poseAll(rt); fx(rt); const p = kpos(K.kiki); G.focus(p, 18);
      const k = ease(clamp(lt / D)), [cp] = kframe(K.kiki, rt, lerp(0.6, 1.6, k), lerp(-3.4, -2.9, k), lerp(0.55, 0.7, k));
      aimC(cam, cp, p.clone().add(V(0, 0.35, 0)).addScaledVector(kfwd(K.kiki), -0.6), 52); hand(cam, 0.03, lt); const wk = whip(cam, lt, -1); whipDraw(wk);
      seatAll(rt, { [K.kiki]: { hi: true, back: false, expr: "determined", armA: [1.7, 0.6], armB: [1.2, 0.5] } });
      meter(S[K.kiki].drift, sm(wb - 1.0, wb - 0.6, lt), H * 0.12);
      const rr = rearAt(K.kiki, rt, 0);
      if (lt > wb - 0.1) label(rr.clone().add(V(0, 0.5, 0)), "BLUE", (lt - wb) / 0.4 * clamp((wo - 0.1 - lt) / 0.1), "#3ec5ff", 80, -40, -60);
      if (lt > wo - 0.1) label(rr.clone().add(V(0, 0.5, 0)), "ORANGE", (lt - wo) / 0.4 * clamp((wpu - 0.1 - lt) / 0.1), "#ff9f43", 80, -40, -60);
      if (lt > wpu - 0.1) label(rr.clone().add(V(0, 0.5, 0)), "PURPLE!", (lt - wpu) / 0.4, "#d18cff", 92, -40, -60);
      return R0({ capY: H * 0.8 });
    },

    // 11. Let go, and you get a turbo. The longer the drift, the bigger the boost. (ULTRA TURBO out of the corner, past a
    // kart; then the three turbos side by side: 0.7 s, 1.1 s, 1.6 s)
    turbo(lt, sh) {
      const cam = use(G), D = sh.dur, d1 = KK.drifts[0].t1, lg = wordAt(sh, "s8", /^longer/i, 0.45) - 0.25, rt = d1 - 0.25 + Math.min(lt, lg) * 0.85;
      const S = poseAll(rt); fx(rt); const p = kpos(K.kiki); G.focus(p, 20);
      const k = ease(clamp(lt / lg)), [cp, lk] = kframe(K.kiki, rt, lerp(2.7, 3.6, k), lerp(0.8, 0.45, k), lerp(0.8, 0.95, k), 5, 0.5);
      aimC(cam, cp, lk, lerp(52, 62, sm(0.2, 0.6, lt))); shake(cam, 0.02, lt);
      seatAll(rt, { [K.kiki]: { hi: true, expr: "happy" } });
      speedLines(sm(0.2, 0.4, lt) * (lt < lg ? 1 : 0), lt); banner("ULTRA TURBO!", "#d18cff", rt - d1, H * 0.25, 110);
      if (lt > lg) { const l = lt - lg; kit.draw((g) => { g.save(); g.globalAlpha = sm(0, 0.2, l) * 0.8; g.fillStyle = "#120c24"; g.fillRect(0, 0, W, H); g.restore();
          [["BLUE", "#3ec5ff", 0.7], ["ORANGE", "#ff9f43", 1.1], ["PURPLE", "#d18cff", 1.6]].forEach(([n, c, s], i) => { const a = sm(i * 0.25, i * 0.25 + 0.25, l), y = H * 0.24 + i * 190, w = 720 * (s / 1.6) * eo((l - i * 0.25) * 2.5);
            g.save(); g.globalAlpha = a; g.fillStyle = "#141018"; g.beginPath(); g.roundRect(150 - 8, y - 8, w + 16, 106, 26); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(150, y, w, 90, 20); g.fill(); g.restore();
            kit.ink(g, n, 150 + 30 + 150, y - 34, 56, c, 0, a); kit.ink(g, `${s}s`, 150 + w + 90, y + 45, 64, "#ffffff", 0, a); }); kit.ink(g, "TURBO", W / 2, H * 0.16, 90, "#ffffff", -0.04, sm(0, 0.2, l)); }); }
      return R0({ capY: H * 0.8 });
    },

    // 12. Boost pad. Every single lap. (the yellow arrows, three times: lap 2 big, then laps 1 and 3 in quick cuts)
    pad(lt, sh) {
      const cam = use(G), D = sh.dur, ev = wordAt(sh, "s9", /^every/i, 0.45) - 0.1, seg = lt < ev ? 0 : lt < ev + (D - ev) / 2 ? 1 : 2;
      const tp = [KK.pads[1], KK.pads[0], KK.pads[2]][seg], l = seg === 0 ? lt : seg === 1 ? lt - ev : lt - ev - (D - ev) / 2, rt = tp - (seg === 0 ? 0.7 : 0.35) + l * (seg === 0 ? 0.9 : 0.9);
      const S = poseAll(rt); fx(rt); const pad = G.pads[0].grp.position.clone(); G.focus(pad, 20);
      const a = tr.at(G.pads[0].s), f = V(Math.cos(a.a), 0, Math.sin(a.a)), r = V(-Math.sin(a.a), 0, Math.cos(a.a));
      if (seg === 0) aimC(cam, pad.clone().addScaledVector(f, 5.5).addScaledVector(r, -3.4).add(V(0, 0.5, 0)), kpos(K.kiki).lerp(pad, 0.4).add(V(0, 0.35, 0)), 50);
      else { aimC(cam, pad.clone().addScaledVector(f, seg === 1 ? -3 : 4).addScaledVector(r, seg === 1 ? 4.2 : -3.6).add(V(0, seg === 1 ? 2.6 : 0.6, 0)), kpos(K.kiki).add(V(0, 0.3, 0)), 50); const wk = whip(cam, l, seg === 1 ? 1 : -1); whipDraw(wk); }
      seatAll(rt, { [K.kiki]: { expr: "happy" } });
      if (S[K.kiki].boost) speedLines(0.7, lt);
      banner(`LAP ${[2, 1, 3][seg]}`, "#ffffff", l, H * 0.2, 90, 1.2);
      return R0({ capY: H * 0.8 });
    },

    // 13. Fifth. Fourth. Third! (three overtakes in quick cuts, the place popping up on each word)
    pass(lt, sh) {
      const cam = use(G), D = sh.dur, w = [/^fifth/i, /^fourth/i, /^third/i].map((re, i) => wordAt(sh, "s10", re, 0.15 + i * 0.3) - 0.2), seg = lt < w[1] ? 0 : lt < w[2] ? 1 : 2;
      const T = [15.85, 18.55, 26.9], vs = [K.bo, K.lux, K.zip], l = lt - (seg ? w[seg] : 0), rt = T[seg] - 0.45 + l * 0.7;
      poseAll(rt); fx(rt); const p = kpos(K.kiki), q = kpos(vs[seg]); G.focus(p, 18);
      const sd = [1, -1, 1][seg], [cp] = kframe(K.kiki, rt, [-3.2, 4.0, -2.6][seg], sd * [2.6, 2.2, 3.0][seg], [0.55, 0.9, 0.5][seg]);
      aimC(cam, cp, p.clone().lerp(q, 0.4).add(V(0, 0.4, 0)), 50); const wk = whip(cam, seg ? l : 1, sd); whipDraw(wk);
      seatAll(rt, { [K.kiki]: { expr: "happy" }, [vs[seg]]: { expr: "shock" } });
      ["5TH!", "4TH!", "3RD!"].forEach((s, i) => { if (seg === i) banner(s, "#3dff7a", lt - w[i] - 0.15, H * 0.28, 150, 2); });
      return R0({ capY: H * 0.8 });
    },

    // 14. Rocco tried to block her, went wide, and left the asphalt. (lap 2, the last corner, from just behind Kiki)
    rocco(lt, sh) {
      const cam = use(G), D = sh.dur, rt = 27.55 + lt * (1.85 / D); poseAll(rt); fx(rt); const p = kpos(K.kiki), q = kpos(K.rocco); G.focus(p.clone().lerp(q, 0.5), 22);
      const k = ease(clamp(lt / D)), sK = st(K.kiki, rt), sR = st(K.rocco, rt), sm0 = (sK.s + sR.s) / 2, cp = onTrack(sm0, lerp(5.5, 7.0, k), lerp(-150, -140, k), lerp(3.6, 4.4, k));
      aimC(cam, cp, p.clone().lerp(q, lerp(0.55, 0.95, k)).add(V(0, 0.3, 0)), lerp(46, 54, k)); hand(cam, 0.03, lt);
      const bl = wordAt(sh, "s11", /^block/i, 0.3), wd = wordAt(sh, "s11", /^wide/i, 0.6);
      seatAll(rt, { [K.rocco]: { hi: true, c: roccoHi, expr: lt > wd ? "shock" : "smug" }, [K.kiki]: { expr: "determined" } });
      if (lt > bl) label(q.clone().add(V(0, 1.5, 0)), "ROCCO", (lt - bl) / 0.4 * clamp((wd - lt) / 0.2 + 1), "#3e7cff", 64);
      return R0({ capY: H * 0.8 });
    },

    // 15. The grass slows you right down. Bye, Rocco. (Rocco ploughing the grass at half speed, Kiki gone by on the inside)
    grass(lt, sh) {
      const cam = use(G), D = sh.dur, rt = 29.75 + lt * 0.65; poseAll(rt); fx(rt); const q = kpos(K.rocco), p = kpos(K.kiki); G.focus(q, 20);
      const S0 = st(K.rocco, rt), k = ease(clamp(lt / D)), cp = onTrack(S0.s, lerp(5.2, 4.4, k), lerp(-95, -110, k), lerp(1.5, 1.3, k)), f = kfwd(K.rocco), r = V(-f.z, 0, f.x);
      aimC(cam, cp, q.clone().add(V(0, 0.45, 0)), 46); shake(cam, 0.012, lt);
      const by = wordAt(sh, "s12", /^bye/i, 0.7);
      seatAll(rt, { [K.rocco]: { hi: true, c: roccoHi, expr: "grimace", sweat: 1, armA: [2.0 + Math.sin(lt * 12) * 0.3, 0.4], armB: [1.8, 0.5] }, [K.kiki]: { expr: "happy", armB: lt > by ? [2.6, 0.3] : [1.4, 0.5] } });
      label(q.clone().add(V(0, 0.2, 0)).addScaledVector(r, 1.0), "½ SPEED", (lt - 0.3) / 0.5, "#ff9f43", 70, 0, 70);
      if (lt > by - 0.1) kit.sweat(head(roccoHi).add(V(0.3, 0.1, 0)), lt, 1);
      return R0({ post: dofTo(q, 0.0005, 0.006), capY: H * 0.8 });
    },

    // 16. Final lap. Duke first. Kiki, right behind him. (the big screen: FINAL LAP flashing, the standings; the two cross the line)
    board(lt, sh) {
      const cam = use(G), D = sh.dur, rt = 29.6 + lt * 0.42; poseAll(rt); fx(rt);
      G.board.userData.set(rows(rt, false).slice(0, 6), { final: true, flash: Math.sin(lt * 12) > 0 ? 1 : 0, hi: 1 });
      const b = G.board.position.clone(), n = V(Math.sin(G.board.rotation.y), 0, Math.cos(G.board.rotation.y)); G.focus(b.clone().lerp(kpos(K.duke), 0.5), 30);
      const k = ease(clamp(lt / D)), line = wp(tr.at(0, 0).x, tr.at(0, 0).y);
      aimC(cam, onTrack(lerp(36, 40, k) * tr.step, 0, HW + 25, lerp(1.0, 1.3, k)), b.clone().add(V(0, 4.6, 0)), 54);
      seatAll(rt, { [K.duke]: { expr: "smug" }, [K.kiki]: { expr: "determined" } }); crowd(lt, (i) => cheerO(lt, i));
      return R0({ capY: H * 0.86 });
    },

    // 17. She tucked into his slipstream. (right behind Duke on the long top straight; the air lines, then SLIPSTREAM!)
    slip(lt, sh) {
      const cam = use(G), D = sh.dur, rt = 32.2 + lt * (1.35 / D); const S = poseAll(rt); fx(rt); const p = kpos(K.kiki), q = kpos(K.duke); G.focus(p, 18);
      const k = ease(clamp(lt / D)), [cp, lk] = kframe(K.kiki, rt, lerp(4.6, 4.0, k), lerp(-0.9, -0.5, k), lerp(2.0, 1.8, k), 6, 0.0);
      aimC(cam, cp, lk, lerp(48, 54, k)); hand(cam, 0.02, lt);
      seatAll(rt, { [K.kiki]: { expr: "determined" }, [K.duke]: { expr: "worried", sweat: 1 } });
      // the game's slipstream lines: pale cyan streaks streaming back past her
      kit.draw((g) => { const [x, y] = kit.toScreen(p.clone().add(V(0, 0.5, 0))); g.save(); g.lineCap = "round"; for (let i = 0; i < 14; i++) { const ph = (lt * 2.2 + hsh(i, 1)) % 1, xx = x + (hsh(i, 2) - 0.5) * 700, yy = y - 300 + hsh(i, 3) * 500 + ph * 300;
        g.globalAlpha = 0.6 * Math.sin(ph * Math.PI) * sm(0.1, 0.4, lt); g.strokeStyle = "#c8faff"; g.lineWidth = 7; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + (xx - W / 2) * 0.1, yy + 170); g.stroke(); } g.restore(); });
      banner("SLIPSTREAM!", "#7df9ff", rt - 33.2, H * 0.26, 110);
      if (S[K.kiki].boost) speedLines(0.6, lt);
      return R0({ capY: H * 0.8 });
    },

    // 18. Duke started to sweat. (close on Duke, looking back over his shoulder at her)
    sweat(lt, sh) {
      const cam = use(G), D = sh.dur, rt = 34.3 + lt * 0.6; poseAll(rt); fx(rt); const q = kpos(K.duke); G.focus(q, 14);
      const f = kfwd(K.duke), r = V(-f.z, 0, f.x), k = ease(clamp(lt / D));
      aimC(cam, q.clone().addScaledVector(f, lerp(2.6, 2.2, k)).addScaledVector(r, lerp(-1.4, -1.0, k)).add(V(0, 0.85, 0)), q.clone().add(V(0, 0.75, 0)), 40); hand(cam, 0.02, lt);
      seatAll(rt, { [K.duke]: { hi: true, expr: "grimace", sweat: 1, look: [-0.8, 0.1] } });
      kit.sweat(head(dukeHi).add(V(0.32, 0.12, 0)), lt, 1); kit.sweat(head(dukeHi).add(V(-0.3, 0.05, 0)), lt + 0.45, 1);
      return R0({ post: dofTo(head(dukeHi), 0.0009, 0.008), capY: H * 0.8 });
    },

    // 19. Last corner. Both drifting. (the hairpin again, from above and behind: both sliding, two colours of sparks)
    corner(lt, sh) {
      const cam = use(G), D = sh.dur, rt = 39.05 + lt * (1.3 / D); poseAll(rt); fx(rt); const mid = kpos(K.kiki).lerp(kpos(K.duke), 0.5); G.focus(mid, 20);
      const k = ease(clamp(lt / D)), [cp] = kframe(K.kiki, rt, lerp(7, 5, k), lerp(0.6, 1.0, k), lerp(4.2, 2.6, k));
      aimC(cam, cp, mid.clone().add(V(0, 0.3, 0)), 48); const wk = whip(cam, lt, 1); whipDraw(wk);
      seatAll(rt, { [K.kiki]: { expr: "determined" }, [K.duke]: { expr: "grimace", sweat: 1 } });
      return R0({ capY: H * 0.8 });
    },

    // 20. Duke let go at orange. (SUPER TURBO: his flame, and he's away)
    orange(lt, sh) {
      const cam = use(G), D = sh.dur, rel = DD3.t1, rt = rel - 0.45 + lt * (1.2 / D); poseAll(rt); fx(rt); const q = kpos(K.duke), p = kpos(K.kiki); G.focus(q, 18);
      const k = ease(clamp(lt / D)), [cp] = kframe(K.duke, rt, lerp(-2.6, -1.0, k), lerp(2.4, 2.8, k), 0.6);
      aimC(cam, cp, q.clone().add(V(0, 0.45, 0)), 50); shake(cam, rt > rel ? 0.02 : 0, lt);
      seatAll(rt, { [K.duke]: { hi: true, expr: rt > rel ? "laugh" : "grin" }, [K.kiki]: { expr: "determined" } });
      banner("SUPER TURBO!", "#ff9f43", rt - rel, H * 0.25, 110);
      return R0({ capY: H * 0.8 });
    },

    // 21. Kiki held on... and held on... purple! (slow motion: her face, the sparks turning purple, Duke ahead)
    slowmo(lt, sh) {
      const cam = use(G), D = sh.dur, pu = wordAt(sh, "s18", /^purple/i, 0.85), rt = tmap([[0, D3.t0 + 2.0], [pu, D3.t0 + 2.62], [D, D3.t0 + 2.62 + (D - pu) * 0.3]])(lt);
      const S = poseAll(rt); fx(rt); const p = kpos(K.kiki); G.focus(p, 16);
      const k = ease(clamp(lt / D)), f = kfwd(K.kiki), r = V(-f.z, 0, f.x);
      aimC(cam, p.clone().addScaledVector(f, lerp(2.2, 1.7, k)).addScaledVector(r, lerp(-1.6, -1.15, k)).add(V(0, lerp(0.7, 0.8, k), 0)), p.clone().add(V(0, 0.62, 0)).addScaledVector(f, -0.5), lerp(44, 36, k));
      seatAll(rt, { [K.kiki]: { hi: true, expr: lt > pu ? "grin" : "determined", armA: [1.8, 0.6], armB: [1.2, 0.5] } });
      meter(S[K.kiki].drift, sm(0, 0.3, lt), H * 0.14);
      if (lt > pu - 0.05) { flash(0.35 * (1 - (lt - pu) / 0.3)); label(rearAt(K.kiki, rt, 0).add(V(0, 0.6, 0)), "PURPLE!", (lt - pu) / 0.4, "#d18cff", 110, 0, -40); }
      return R0({ post: dofTo(head(kikiHi), 0.0007, 0.007), capY: H * 0.82, fx: { vignette: 0.3 } });
    },

    // 22. Ultra turbo! (she lets go: the purple burst, the big flame, everything rushing)
    ultra(lt, sh) {
      const cam = use(G), D = sh.dur, rel = D3.t1, rt = rel - 0.12 + lt * 0.55; const S = poseAll(rt); fx(rt); const p = kpos(K.kiki), q = kpos(K.duke); G.focus(p, 20);
      const k = ease(clamp(lt / D)), [cp, lk] = kframe(K.kiki, rt, lerp(3.0, 4.6, k), lerp(-0.8, -0.4, k), lerp(0.42, 0.55, k), 6, 0.45);
      aimC(cam, cp, lk, lerp(50, 66, sm(0.1, 0.5, lt))); shake(cam, 0.04 * clamp(rt - rel + 0.5), lt);
      seatAll(rt, { [K.kiki]: { expr: "happy" }, [K.duke]: { expr: "shock" } });
      speedLines(sm(0.05, 0.25, lt), lt, W / 2, H * 0.48, "#f0d8ff"); banner("ULTRA TURBO!", "#d18cff", rt - rel, H * 0.27, 120);
      return R0({ capY: H * 0.82 });
    },

    // 23. Photo finish! (side-on at the line, low: both noses, and the flash)
    photo(lt, sh) {
      const cam = use(G), D = sh.dur, fin = KK.fin - 0.022, ph = Math.min(D * 0.55, 0.6), rt = lt < ph ? fin - 0.32 + (lt / ph) * 0.32 : fin; poseAll(rt); fx(rt);
      const line = wp(tr.at(0).x, tr.at(0).y), a = tr.at(0).a, f = V(Math.cos(a), 0, Math.sin(a)), r = V(-Math.sin(a), 0, Math.cos(a)); G.focus(line, 16);
      if (lt < ph) { const mid = kpos(K.kiki).lerp(kpos(K.duke), 0.5); aimC(cam, mid.clone().addScaledVector(f, 2.2).addScaledVector(r, 4.6).add(V(0, 0.6, 0)), mid.clone().add(V(0, 0.4, 0)), 50); shake(cam, 0.03, lt);
        seatAll(rt, { [K.kiki]: { expr: "determined" }, [K.duke]: { expr: "grimace" } }); speedLines(0.6, lt); return R0({ capY: H * 0.84 }); }
      // the photo-finish camera: straight down on the line, the two noses either side of it
      const l = lt - ph, kz = ease(clamp(l / (D - ph))); cam.position.copy(line.clone().addScaledVector(r, 0.6).addScaledVector(f, 4.2).add(V(0, lerp(6.4, 6.0, kz), 0))); cam.up.set(0, 1, 0); cam.lookAt(line.clone().addScaledVector(r, 0.2).addScaledVector(f, -0.6)); cam.fov = 44; cam.updateProjectionMatrix();
      seatAll(rt, { [K.kiki]: { expr: "happy" }, [K.duke]: { expr: "shock" } });
      flash(1 - l / 0.3); kit.draw((g) => { g.save(); g.globalAlpha = sm(0.1, 0.3, l); g.strokeStyle = "#ffffff"; g.lineWidth = 18; g.strokeRect(46, 300, W - 92, H - 760); g.restore();
        const [x0, y0] = kit.toScreen(line.clone().addScaledVector(r, -4)), [x1, y1] = kit.toScreen(line.clone().addScaledVector(r, 4)); g.save(); g.globalAlpha = sm(0.15, 0.35, l); g.strokeStyle = "#ff4d6d"; g.lineWidth = 8; g.setLineDash([30, 20]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore();
        kit.ink(g, "PHOTO FINISH", W / 2, 250, 84, "#ffffff", -0.03, sm(0.1, 0.3, l)); });
      label(kpos(K.kiki).add(V(0, 0.2, 0)).addScaledVector(f, 1.3), "KIKI", (l - 0.35) / 0.4, "#ff6d8a", 64);
      label(kpos(K.duke).add(V(0, 0.2, 0)).addScaledVector(f, 1.3), "DUKE", (l - 0.5) / 0.4, "#f2c230", 64);
      return R0({ capY: H * 0.86, fx: { vignette: 0.35 } });
    },

    // 24. Same time, to the tenth. But Kiki crossed first. (the big screen: 43.6 and 43.6; Kiki on top)
    results(lt, sh) {
      const cam = use(G), D = sh.dur, rt = 45.2 + lt * 0.5; poseAll(rt); fx(rt);
      const fi = wordAt(sh, "s21", /^first/i, 0.8), ct = wordAt(sh, "s21", /^crossed/i, 0.65);
      G.board.userData.set(rows(rt, true).slice(0, 6), { title: "RESULTS", hi: lt > ct ? 0 : -1, k: clamp(lt / 0.8) });
      const b = G.board.position.clone(), n = V(Math.sin(G.board.rotation.y), 0, Math.cos(G.board.rotation.y)); G.focus(b, 26);
      const k = ease(clamp(lt / D)); aimC(cam, b.clone().addScaledVector(n, lerp(18, 16.5, k)).add(V(0, lerp(3.2, 3.8, k), 0)), b.clone().add(V(0, 6.4, 0)), 56);
      crowd(lt, (i) => cheerO(lt, i)); seatAll(rt);
      if (lt > fi - 0.1) kit.confetti(lt - fi, clamp((lt - fi + 0.1) * 3));
      return R0({ capY: H * 0.86 });
    },

    // 25. Duke's face went the same colour as her sparks. (Duke parked, purple and steaming; behind him Kiki spins a purple
    // victory drift)
    fume(lt, sh) {
      const cam = use(G), D = sh.dur, pu = wordAt(sh, "s22", /^same/i, 0.35), rt = 46.5;
      karts.forEach((g) => (g.visible = false));
      const fin0 = st(K.duke, 47), dg = karts[K.duke]; dg.visible = true; dg.userData.pose(fin0.x, fin0.y, fin0.a); dg.userData.dg.visible = false; dg.userData.flame.visible = false;
      // Kiki's victory donut: round and round behind him, purple sparks
      const kg = karts[K.kiki], c0 = tr.at(fin0.s - 150, -20), ang = lt * 3.2, cx = c0.x + Math.cos(ang) * 70, cy = c0.y + Math.sin(ang) * 70; kg.visible = true; kg.userData.pose(cx, cy, ang + Math.PI / 2 + 0.7, { roll: 0.06 });
      kg.userData.dg.visible = true; kg.userData.dg.material.color.set("#d18cff"); kg.userData.flame.visible = false;
      G.sparks.clear(); G.smoke.clear(); G.dirt.clear(); G.skids.clear();
      for (let j = 0; j < 16; j++) { const te = lt - j * 0.03, aa = te * 3.2, x = c0.x + Math.cos(aa) * 70, y = c0.y + Math.sin(aa) * 70, hd = aa + Math.PI / 2 + 0.7, age = lt - te;
        for (const sd of [-1, 1]) { const rx = x - Math.cos(hd) * 18 + -Math.sin(hd) * sd * 12, ry = y - Math.sin(hd) * 18 + Math.cos(hd) * sd * 12, p0 = wp(rx, ry, 0.08); for (let q = 0; q < 3; q++) { const h1 = hsh(te * 100, sd, q), h2 = hsh(te * 50, q, sd), a = hd + Math.PI + (h1 - 0.5) * 1.4, v = 7 * (0.35 + 0.65 * h2), d = (1 - Math.exp(-3 * age)) / 3;
            G.sparks.add(V(p0.x + Math.cos(a) * v * d, Math.max(0.03, 0.13 + 2.4 * h1 * age - 4.9 * age * age), p0.z + Math.sin(a) * v * d), C3(["#d18cff", "#ffffff", "#a64dff"][q]), 1.5); } } }
      G.sparks.done(); G.smoke.done(); G.dirt.done(); G.skids.done();
      const q = kpos(K.duke), f = kfwd(K.duke), r = V(-f.z, 0, f.x); G.focus(q, 16);
      const hp = dg.userData.seatWorld().add(V(0, 0.78, 0)), k = ease(clamp(lt / D)); aimC(cam, hp.clone().addScaledVector(f, lerp(3.4, 3.0, k)).addScaledVector(r, lerp(-0.9, -0.6, k)).add(V(0, -0.1, 0)), hp.clone().add(V(0, -0.15, 0)).addScaledVector(f, -1.2).addScaledVector(r, 0.35), 46);
      // camera placed: now face the drivers to it
      seat(K.duke, { hi: true, expr: "angry", fume: sm(pu - 0.2, pu + 0.6, lt), armA: [0.6, 1.2], armB: [0.6, 1.2], bounce: lt > pu + 0.6 ? Math.abs(Math.sin(lt * 20)) * 0.015 : 0 });
      seat(K.kiki, { expr: "laugh" });
      return R0({ post: dofTo(hp, 0.001, 0.009), capY: H * 0.8 });
    },
  };
  const XF = { grid: 0.3 };
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { tick(t); karts.forEach((g) => (g.visible = false)); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "HOLD THE DRIFT. GO PURPLE.", chips: [["TURBO LAPS", "#ffd23f"]], tFree: a.t + 0.05, genres: [wt(a, /^turbo/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
