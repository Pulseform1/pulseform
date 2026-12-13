// LAST DOWN. Pocket Bowl: retro football; ten-game season, the top four play off for the Pocket Bowl, and the final is
// always played at night, under the lights. Cold open on the last play of the final: the Pilots down 17-21, fourth and
// goal on the Sharks' 8, four seconds left; Milo (ten, a one-star running back) has the ball and Tank (the Sharks'
// linebacker, never misses) has just planted his feet, the red ! over his head: he's about to dive. Freeze; rewind. The
// game in a line; Tank; Milo. Call RUN and the back follows his blocking to the hole (the game's white arrow). The red !
// means he's about to dive. Milo jukes too early: the game resets the defender (READ IT) and Tank flattens him (WHAM!).
// Next time he waits for it: ANKLE BREAKER. The last play: fourth and goal, a field goal won't do it (down four), GO FOR
// IT; the hand-off; the clock hits zero but the play is alive (the game only ends it after the whistle); Tank plants;
// Milo waits (slow motion); NOW: Tank eats turf; the safety at the goal line: DIVE! TOUCHDOWN. 24-21, Pocket Bowl
// champions (the game's "Pocket Bowl champions!"). Tank sits in the end zone, still looking for his ankles.
// The plays are plays.js: the game's formation, speeds and timings, choreographed in its own field units.
import * as THREE from "three";
import { createBowlNight, fp, SC, ME, OP } from "../../sets/bowlnight.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";
import { finalPlay, earlyPlay, anklePlay, track, MID } from "./plays.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const tmap = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } const n = ks.length - 1; return ks[n][1] + (t - ks[n][0]) * ((ks[n][1] - ks[n - 1][1]) / (ks[n][0] - ks[n - 1][0])); };

// ------------------------------------------------------------------ the cast (the game's numbers: QB 12, RB 28, WR 81 / 17,
// OL 66, CB 24, S 31, LB 52, DL 90)
const BASE = { shadeHead: true, split: 0.32, shirt: "#f2f0ea", belt: "#1a1a1a", hair: "none", brows: "#2a2222", pattern: "jersey", hat: "gridiron" };
const PIL = (num, o = {}) => ({ ...BASE, h: 1.28, headR: 0.29, bw: 0.52, bh: 0.5, top: ME.c, bottom: "#f2f0ea", patC: "#1a1a2a", num, numC: "#ffffff", numO: "#1a1a2a", hatC: ME.c, band: "#1a1a2a", ...o });
const SHK = (num, o = {}) => ({ ...BASE, h: 1.3, headR: 0.29, bw: 0.54, bh: 0.52, top: OP.c, bottom: "#1d2a44", patC: "#0a1a2a", num, numC: "#0a1a2a", numO: "#ffffff", hatC: OP.c, band: "#0a1a2a", ...o });
const MILOS = PIL(28, { h: 0.94, headR: 0.3, bw: 0.42, bh: 0.34, freckles: true, brows: "#3a2016" });
const TANKS = SHK(52, { h: 1.52, headR: 0.31, bw: 0.7, bh: 0.66, brows: "#141018" });
const LINE = (num, team) => (team === "P" ? PIL : SHK)(num, { h: 1.32, bw: 0.66, bh: 0.6 });
const REFS = { shadeHead: true, h: 1.26, headR: 0.28, bw: 0.48, bh: 0.5, top: "#f4f4f4", bottom: "#1a1a1a", split: 0.32, pattern: "stripes", patC: "#141414", shirt: "#f2f0ea", belt: "#1a1a1a",
  hat: "cap", hatC: "#141414", band: "#141414", hair: "sides", hairC: "#5a4a3a", brows: "#3a3030" };

export async function makeShots(renderer, tl) {
  try { await Promise.all(["400 100px Bungee", "400 100px 'Luckiest Guy'", "900 100px Nunito"].map((f) => document.fonts.load(f))); } catch (e) { /* fall back */ }
  const G = createBowlNight();
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, ...o });
  const C = {
    milo: mk(MILOS, { res: 1.6 }), miloHi: mk(MILOS, { res: 3.2 }), tank: mk(TANKS, { res: 1.6 }), tankHi: mk(TANKS, { res: 3.0 }),
    qb: mk(PIL(12), { res: 1.2 }), wr1: mk(PIL(81), { res: 1.0 }), wr2: mk(PIL(17), { res: 1.0 }), ol1: mk(LINE(66, "P"), { res: 1.2 }), ol2: mk(LINE(66, "P"), { res: 1.2 }), ol3: mk(LINE(66, "P"), { res: 1.2 }),
    cb1: mk(SHK(24), { res: 1.0 }), cb2: mk(SHK(24), { res: 1.0 }), s: mk(SHK(31), { res: 1.3 }), sHi: mk(SHK(31), { res: 2.4 }), dl1: mk(LINE(90, "S"), { res: 1.2 }), dl2: mk(LINE(90, "S"), { res: 1.2 }),
    ref: mk(REFS, { res: 1.1 }),
  };
  const PL = { final: finalPlay(), early: earlyPlay(), ankle: anklePlay() };
  for (const pl of Object.values(PL)) for (const a of Object.values(pl.A)) { a.tr = track(a.keys);
    // distance run so far (for the stride), sampled
    a.dist = []; let d = 0, prev = a.tr(-3); for (let t = -3; t <= 6; t += 0.02) { const s = a.tr(t); d += Math.hypot(s.x - prev.x, s.y - prev.y); a.dist.push(d); prev = s; } }
  const distAt = (a, t) => a.dist[clamp(Math.round((t + 3) / 0.02), 0, a.dist.length - 1)];

  // ------------------------------------------------------------------ actors on the field
  const cam = () => kit.cur.camera;
  const scrX = (p) => kit.toScreen(p)[0];
  // which way on screen a field velocity points (+1 right), and whether we're looking at the man's back
  const facing = (p, vx, vy, def = 1) => { const q = fp(0, 0); const d = fp(vx, vy).sub(q); const sp = Math.hypot(vx, vy); if (sp < 0.3) return [def, false];
    const a = scrX(p), b = scrX(p.clone().addScaledVector(d.normalize(), 0.6)); const v = cam().position.clone().sub(p); v.y = 0; v.normalize();
    return [Math.abs(b - a) < 6 ? def : b > a ? 1 : -1, v.dot(d) < -0.75]; };
  // a man at play time t: the pose for the moment he's in (stance, running, planted, diving, on the turf, the dive, the party)
  const pose = (who, a, t, o = {}) => {
    const c = o.c || C[who], s = a.tr(t), sp = Math.hypot(s.vx, s.vy), p = fp(s.x, s.y);
    let [dir] = facing(p, s.vx, s.vy, o.dir ?? 1), back = false;   // always the front: a back view is a blank helmet, which reads as no face
    const walk = distAt(a, t) / 1.55, amt = clamp(sp / 5.5) * 1.15;
    let q = { pos: p, dir, back, walk, amt, expr: o.expr || "determined", armA: null, armB: null, crouch: 0, roll: 0 };
    const sg = dir;   // a dive leans the way he's going on screen
    if (a.stance && t < 0) Object.assign(q, { crouch: 0.42, walk: 0, amt: 0, armA: [1.1, 0.25], armB: [0.5, 0.3] });
    else if (a.block && t >= a.block[0] && t < a.block[1] && sp < 1.6) Object.assign(q, { crouch: 0.22, armA: [1.55, 0.15], armB: [1.55, 0.15], walk: t * 3, amt: 0.35 });
    if (a.wind && t >= a.wind[0] && t < a.wind[1]) Object.assign(q, { crouch: 0.38, armA: [1.45, 0.4], armB: [1.3, 0.5], amt: 0.15, expr: o.windExpr || "angry" });
    if (a.lunge && t >= a.lunge[0] && t < a.lunge[1]) { const k = (t - a.lunge[0]) / (a.lunge[1] - a.lunge[0]); Object.assign(q, { roll: -sg * lerp(0.6, 1.35, eo(k * 1.6)), armA: [2.7, 0.1], armB: [2.6, 0.1], amt: 0, crouch: 0 }); q.pos = p.clone().add(V(0, Math.sin(k * Math.PI) * 0.35, 0)); q.expr = o.lungeExpr || "angry"; }
    if (a.down != null && t >= a.down) { const k = clamp((t - a.down) / 0.15); Object.assign(q, { roll: -sg * lerp(1.35, 1.5, k), armA: [2.8, 0.1], armB: [2.7, 0.2], amt: 0, walk: 0, crouch: 0, expr: o.downExpr || "shock" }); q.pos = p.clone().add(V(0, 0.04 + (o.c && o.c === C.tankHi || who === "tank" ? 0.34 : 0.24), 0)); }
    if (a.dive && t >= a.dive[0] && t < a.dive[1] + 0.25) { const k = clamp((t - a.dive[0]) / (a.dive[1] - a.dive[0])); Object.assign(q, { roll: -sg * lerp(0.5, 1.4, eo(k * 1.4)), armA: [2.8, 0.05], armB: [2.75, 0.05], amt: 0, walk: 0, expr: "determined" }); q.pos = p.clone().add(V(0, Math.sin(clamp(k) * Math.PI) * 0.45 + 0.05 + 0.2 * clamp(k * 2), 0)); }
    if (a.cel != null && t >= a.cel) { const l = t - a.cel; Object.assign(q, { roll: 0, amt: 0, walk: 0, expr: "laugh", armA: [2.8 + Math.sin(l * 9) * 0.15, 0.2], armB: [2.7, 0.2], bounce: Math.abs(Math.sin(l * 9)) * 0.22 }); q.pos = p; }
    if (a.td != null && t >= a.td) Object.assign(q, { armA: [3.05, 0.02], armB: [3.05, 0.02], amt: 0, walk: 0, expr: "happy" });
    if (a.juke && t >= a.juke[0] && t < a.juke[1]) q.tilt = -sg * 0.18;
    Object.assign(q, o.extra || {});
    P(c, q); return { c, s, p: q.pos, pose: q };
  };
  // everyone in a play at time t (who: which to show, hi: which use the close-up drawings, o: per-man options)
  const ROLE = { milo: "milo", tank: "tank" };
  const play = (pl, t, o = {}) => { const out = {}; for (const [who, a] of Object.entries(pl.A)) { if (o.only && !o.only.includes(who)) continue; const oo = (o.per && o.per[who]) || {};
      const c = oo.c || (o.hi && o.hi.includes(who) ? C[who + "Hi"] : C[ROLE[who] || who]); out[who] = pose(who, a, t, { ...oo, c }); }
    G.lines(pl.L, pl.L + 10 < 100 ? pl.L + 10 : 100); return out; };
  const at = (pl, who, t, h = 0) => { const s = pl.A[who].tr(t); return fp(s.x, s.y, h); };
  // the ball: in the QB's hands, then the back's (tucked on the side nearest the camera), out in front on a dive
  const ballOn = (pl, t, out) => { const b = G.ball; b.visible = true; const holder = t < (pl.A.qb.hand ?? 0.45) ? "qb" : "milo", r = out[holder]; if (!r) { b.visible = false; return; }
    const c = r.c, S = c.spec, pos = r.p.clone(), tc = cam().position.clone().sub(pos).setY(0).normalize(), rt = V(tc.z, 0, -tc.x);
    const dv = pl.A.milo.dive, diving = holder === "milo" && dv && t >= dv[0] && t < dv[1] + 0.25;
    const hy = diving ? 0.32 : S.h - S.headR * 2 - S.bh * 0.45 + (r.pose.bounce || 0);
    b.position.copy(pos).add(V(0, hy * (diving ? 1 : 1) - (r.pose.crouch || 0) * 0.2, 0)).addScaledVector(tc, 0.16).addScaledVector(rt, (r.pose.dir || 1) * (diving ? S.bw * 1.3 : S.bw * 0.28));
    const s = pl.A[holder].tr(t), d = fp(s.vx, s.vy).sub(fp(0, 0)); b.rotation.set(0, Math.atan2(-d.z, d.x), diving ? 0 : 0.5); };
  const clockAt = (pl, t) => Math.max(0, Math.ceil(pl.clock0 - Math.max(0, t) * 2.5 - 1e-6));
  const clockTxt = (c) => `${Math.floor(c / 60)}:${String(c % 60).padStart(2, "0")}`;

  // ------------------------------------------------------------------ particles: turf on a hard cut, dust when a man hits the deck
  const C3 = (h) => new THREE.Color(h);
  const fx = (pl, t, ev = []) => { G.turf.clear(); G.dust.clear(); G.sparks.clear();
    for (const e of ev) { const age = t - e.t; if (age < 0 || age > (e.life || 0.9)) continue; const p0 = e.p;
      for (let j = 0; j < (e.n || 24); j++) { const h1 = hsh(e.t * 13, j, 1), h2 = hsh(e.t * 7, j, 2), h3 = hsh(e.t * 3, j, 3), lf = (e.life || 0.9) * (0.5 + 0.5 * h3); if (age > lf) continue;
        const a = (e.dir ?? 0) + (h1 - 0.5) * (e.spread ?? TAU), v = (e.speed || 3) * (0.4 + 0.6 * h2), up = (e.up || 3) * (0.4 + 0.8 * h1);
        const q = V(p0.x + Math.cos(a) * v * age, Math.max(0.03, p0.y + up * age - 4.9 * age * age * (e.grav ?? 1)), p0.z + Math.sin(a) * v * age);
        if (e.kind === "dust") G.dust.add(q, C3(j % 3 ? "#e8e0c8" : "#c8d8b8"), 0.9 * (1 - age / lf)); else G.turf.add(q, C3(["#2a7d38", "#5a3a1e", "#3f9a4a", "#ffffff"][j % 4]), 1); } }
    G.turf.done(); G.dust.done(); G.sparks.done(); };
  const evs = (pl, kind) => { const A = pl.A, E = [];
    const pt = (who, t) => at(pl, who, t, 0.1);
    if (A.milo.juke) E.push({ t: A.milo.juke[0], p: pt("milo", A.milo.juke[0]), n: 30, speed: 3.5, up: 3, life: 0.8 });
    for (const [who, a] of Object.entries(A)) if (a.down != null) { E.push({ t: a.down, p: pt(who, a.down), kind: "dust", n: 26, speed: 1.6, up: 1.2, life: 1.1, grav: 0.2 }); E.push({ t: a.down, p: pt(who, a.down), n: 30, speed: 3, up: 3.5, life: 0.8 }); }
    if (A.milo.dive) E.push({ t: A.milo.dive[1], p: pt("milo", A.milo.dive[1]), kind: "dust", n: 30, speed: 1.8, up: 1.2, life: 1.1, grav: 0.2 }), E.push({ t: A.milo.dive[1], p: pt("milo", A.milo.dive[1]), n: 34, speed: 3.5, up: 3.5, life: 0.8 });
    if (A.milo.down != null) E.push({ t: A.milo.down, p: pt("milo", A.milo.down), kind: "dust", n: 26, speed: 1.6, up: 1.2, life: 1.1, grav: 0.2 });
    return E; };
  const EV = { final: evs(PL.final), early: evs(PL.early), ankle: evs(PL.ankle) };

  // ------------------------------------------------------------------ the overlay
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6, o = {}) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.12 ? a / 0.12 : 1, f = a > dur - 0.3 ? Math.max(0, (dur - a) / 0.3) : 1, s = a < 0.12 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = f; g.translate(W / 2, y); g.scale(s, s); g.rotate(o.rot ?? -0.04); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    if (o.under) { g.lineWidth = px * 0.42; g.strokeStyle = o.under; g.strokeText(text, 0, 0); } g.lineWidth = px * 0.2; g.strokeStyle = o.ink || "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  const cxl = (x, text, px) => { const m = text.length * px * 0.3 + 40; return clamp(x, m, W - m); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, cxl(x + dx, text, px), clamp(y + dy, 330, H * 0.72), px * s, col, rot, clamp(k * 12)); });
  const at2 = (text, x, y, k, col = "#ffffff", px = 90, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x, y, px * s, col, rot, clamp(k * 12)); });
  const flash = (k) => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); g.restore(); });
  const speedLines = (k, lt, cx = W / 2, cy = H * 0.5, col = "#ffffff") => k > 0.02 && kit.draw((g) => { g.save(); g.lineCap = "round";
    for (let i = 0; i < 26; i++) { const a = (i * 2.4 + 0.3) % TAU, ph = (lt * 2.6 + hsh(i, 3)) % 1, r0 = 380 + ph * 900, len = 160 + 260 * hsh(i, 5);
      g.globalAlpha = k * 0.55 * Math.sin(ph * Math.PI); g.strokeStyle = col; g.lineWidth = 4 + 6 * hsh(i, 7); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.2); g.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 1.2); g.stroke(); } g.restore(); });
  const whip = (c, lt, dir = 1, d = 0.2) => { if (lt >= d) return 0; const k = 1 - eo(lt / d); c.rotateY(dir * k * 0.55); return k; };
  const whipDraw = (k) => k > 0.02 && kit.draw((g) => { g.save(); const r = rng(Math.floor(k * 100) + 3); for (let i = 0; i < 40; i++) { g.globalAlpha = k * (0.15 + r() * 0.3); g.fillStyle = r() > 0.5 ? "#ffffff" : "#ffe6c0"; const y = r() * H, w = 200 + r() * 700; g.fillRect(r() * W - w / 2, y, w, 3 + r() * 10); } g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  // the game's scoreboard strip (drawHud): your box (orange, PPI) and theirs (cyan, NSH) with the scores, the quarter and
  // the clock (flashing red under 30 s in the fourth), the down and distance, the ball spot
  const hud = (o, a = 1) => a > 0 && kit.draw((g) => { const x0 = 40, w = W - 80, y0 = 64, h = 200; g.save(); g.globalAlpha = a;
    g.fillStyle = "rgba(8,8,12,.92)"; g.beginPath(); g.roundRect(x0, y0, w, h, 26); g.fill(); g.lineWidth = 4; g.strokeStyle = "rgba(255,255,255,.25)"; g.stroke();
    const box = (x, t, n, pop) => { g.save(); g.translate(x + 130, y0 + 72); const s = 1 + 0.25 * pop; g.scale(s, s); g.fillStyle = t.c; g.beginPath(); g.roundRect(-118, -46, 236, 92, 14); g.fill(); if (pop > 0) { g.fillStyle = `rgba(255,255,255,${pop * 0.7})`; g.fill(); }
      g.font = "400 40px Bungee, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = t.c2; g.fillText(t.ab, -48, 3); g.font = "400 50px Bungee, sans-serif"; g.fillText(String(n), 62, 3); g.restore(); };
    box(x0 + 16, ME, o.us, o.popUs || 0); box(x0 + w - 16 - 260, OP, o.them, 0);
    g.textAlign = "center"; g.textBaseline = "middle"; const red = o.hot && Math.floor((o.t ?? 0) * 4) % 2 === 0;
    g.font = "400 50px Bungee, sans-serif"; g.fillStyle = red ? "#ff6a6a" : "#ffd23f"; g.fillText(`${o.q || "Q4"} ${o.clock}`, W / 2, y0 + 50);
    g.font = "400 34px Bungee, sans-serif"; g.fillStyle = "#ffd23f"; g.fillText(o.down || "", W / 2, y0 + 102);
    g.font = "800 30px Nunito, sans-serif"; g.fillStyle = "#cfd8e0"; g.fillText(o.spot || "", W / 2, y0 + 150);
    g.font = "800 28px Nunito, sans-serif"; g.fillStyle = "#cfd8e0"; g.textAlign = "left"; g.fillText("🌙 Under the lights", x0 + 30, y0 + 168); g.textAlign = "right"; g.fillText(o.right || "POCKET BOWL FINAL", x0 + w - 30, y0 + 168);
    g.restore(); });
  const hudFinal = (t, a = 1, o = {}) => { const c = clockAt(PL.final, t); hud({ us: o.us ?? 17, them: 21, q: "Q4", clock: clockTxt(c), hot: true, t: o.lt ?? t, down: "4TH & GOAL", spot: "BALL ON OPP 8", popUs: o.popUs }, a); };
  // the game's call buttons: a dark drop shadow, the rounded button, the word; a press pushes it down 2 px and flashes it
  const btn = (g, x, y, w, h, text, col, press = 0, a = 1, dim = 0) => { g.save(); g.globalAlpha = a; g.fillStyle = "rgba(0,0,0,.5)"; g.beginPath(); g.roundRect(x, y + 12, w, h, 22); g.fill();
    const dy = press > 0 ? 8 : 0; g.fillStyle = dim ? "#555a66" : col; g.beginPath(); g.roundRect(x, y + dy, w, h, 22); g.fill(); if (press > 0) { g.fillStyle = `rgba(255,255,255,${0.6 * press})`; g.fill(); } g.lineWidth = 6; g.strokeStyle = "#141018"; g.stroke();
    g.font = `400 ${Math.min(50, h * 0.42)}px Bungee, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = dim ? "#9a9aa6" : "#141414"; g.fillText(text, x + w / 2, y + dy + h / 2 + 3, w - 20); g.restore(); };
  const pointer = (g, x, y, press = 0) => { g.save(); g.translate(x - 6, y - 4); g.scale(2.4 - press * 0.2, 2.4 - press * 0.2); g.lineJoin = "round";
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 46); g.lineTo(11, 36); g.lineTo(19, 54); g.lineTo(27, 50); g.lineTo(19, 33); g.lineTo(33, 33); g.closePath(); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#141018"; g.stroke(); g.restore(); };
  const tap = (g, x, y, k) => { if (k < 0 || k > 0.6) return; g.save(); g.globalAlpha = 1 - k / 0.6; g.lineWidth = 8; g.strokeStyle = "#ffffff"; g.beginPath(); g.arc(x, y, 30 + k * 170, 0, TAU); g.stroke(); g.restore(); };
  // the red ! over a man about to dive (the game: a rounded square over his head, flashing red and yellow, a black !)
  const alertMark = (p, k, lt, px = 120) => k > 0 && kit.draw((g) => { const [x, y] = kit.toScreen(p), s = (0.5 + 0.5 * eo(k * 4)) * px, bl = Math.floor(lt * 7) % 3 === 2;
    g.save(); g.translate(x, y - s * 0.55); g.rotate(Math.sin(lt * 30) * 0.05); g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.roundRect(-s / 2 + 6, -s / 2 + 10, s, s, s * 0.36); g.fill();
    g.fillStyle = bl ? "#ffd23f" : "#ff3a3a"; g.beginPath(); g.roundRect(-s / 2, -s / 2, s, s, s * 0.36); g.fill(); g.lineWidth = s * 0.08; g.strokeStyle = "#141414"; g.stroke();
    g.font = `400 ${s * 0.78}px Bungee, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#141414"; g.fillText("!", 0, s * 0.06); g.restore(); });
  // the run lane drawn before the snap (the game's white arrow from the back to the hole, RUN beside it)
  const runArrow = (pl, k) => k > 0 && kit.draw((g) => { const rb = pl.A.milo.keys[0], L = pl.L, ly = pl.laneY, pts = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24 * clamp(k), a = [rb[1], rb[2]], c = [L - 1, ly], b = [L + 3, ly]; const x = (1 - u) ** 2 * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], y = (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]; pts.push(kit.toScreen(fp(x, y, 0.05))); }
    g.save(); g.lineCap = "round"; g.lineJoin = "round"; for (const [w, c] of [[30, "rgba(20,16,24,.6)"], [18, "#ffffff"]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
    const [x1, y1] = pts[pts.length - 1], [x0, y0] = pts[pts.length - 3], an = Math.atan2(y1 - y0, x1 - x0); g.translate(x1, y1); g.rotate(an); g.fillStyle = "#ffffff"; g.strokeStyle = "#141018"; g.lineWidth = 6; g.beginPath(); g.moveTo(44, 0); g.lineTo(-6, -34); g.lineTo(-6, 34); g.closePath(); g.stroke(); g.fill(); g.restore();
    if (k > 0.95) kit.ink(g, "RUN", x1 + (x1 > W * 0.7 ? -80 : 90), y1 - 70, 72, "#ffffff", -0.05, clamp((k - 0.95) * 20)); });

  const FX = { grain: 0, vignette: 0.2 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  // facing() reads the camera to pick each man's screen direction and front/back, but a shot poses its players before it
  // aims the camera; so every frame runs a camera-only first pass that stops right after the shot's aimC (nothing is
  // drawn before that in any shot), and the real pass then poses everyone against this frame's camera, not a stale one
  let camPass = false; const CAM_DONE = {};
  const aimC = (c, pos, look, fov) => { if (pos.y < 0.2) pos.y = 0.2; aim(c, pos, look, fov); c.updateMatrixWorld(); if (camPass) throw CAM_DONE; };
  const mid2 = (a, b, k = 0.5) => a.clone().lerp(b, k);
  const SHOT = (pl, t) => fx(pl, t, EV[pl === PL.final ? "final" : pl === PL.early ? "early" : "ankle"]);
  const F = PL.final, E = PL.early, A = PL.ankle;
  const FREEZE = 1.7;

  const SH = {
    // 1-2. The Pocket Bowl final. Down by four. Four seconds left. / One last play. (low behind the line as Milo takes it
    // through the hole; Tank plants, the red ! pops: freeze, and the camera swings round the frozen moment)
    hook(lt, sh) {
      const c = use(G), D = sh.dur, fz = sh.L("h2") - 0.1, t = lt < fz ? tmap([[0, -0.35], [fz, FREEZE]])(lt) : FREEZE;
      const out = play(F, t, { hi: ["milo", "tank"], per: { milo: { expr: "determined" } } }); ballOn(F, t, out); SHOT(F, t); G.crowd(lt, 0.7);
      const m = at(F, "milo", t), k = at(F, "tank", t), mid = mid2(m, k); G.focus(mid, 16);
      if (lt < fz) { const kk = ease(clamp(lt / fz)); aimC(c, mid.clone().add(V(lerp(7.5, 4.4, kk), lerp(1.6, 1.15, kk), lerp(-4.2, -3.4, kk))), mid.clone().add(V(lerp(-1.0, 0, kk), 0.62, 0)), lerp(50, 46, kk)); hand(c, 0.03, lt); }
      else { const l = lt - fz, kk = ease(clamp(l / (D - fz))), a0 = lerp(-0.66, -1.2, kk), r = lerp(5.4, 4.9, kk); aimC(c, mid.clone().add(V(Math.cos(a0) * r, lerp(1.15, 1.35, kk), Math.sin(a0) * r)), mid.clone().add(V(0, 0.85, 0)), lerp(46, 44, kk)); }
      if (t >= 1.62) alertMark(head(C.tankHi).add(V(0, 0.62, 0)), (t - 1.6) * 6 + (lt > fz ? 1 : 0), lt, 120);
      hudFinal(t, 1, { lt });
      if (lt > fz) { const l = lt - fz; flash(0.6 * (1 - l / 0.25)); const tx = scrX(head(C.tankHi)), mx = scrX(head(C.miloHi)), sd = tx > mx ? 1 : -1;
        label(head(C.tankHi).add(V(0, -0.75, 0)), "TANK", (l - 0.3) / 0.5, OP.c, 96, sd * 150, 0); label(head(C.miloHi).add(V(0, -0.45, 0)), "MILO", (l - 0.6) / 0.5, ME.c, 96, -sd * 150, 0); }
      return R0({ capY: H * 0.84, post: lt > fz ? dofTo(mid, 0.0004, 0.005) : {} });
    },

    // 3. Rewind to the start. (from high over the end zone: the play runs backwards to the snap)
    rewind(lt, sh) {
      const c = use(G), D = sh.dur, k = ease(clamp(lt / D)), t = lerp(FREEZE, -0.6, Math.pow(clamp(lt / (D - 0.15)), 0.8));
      const out = play(F, t); ballOn(F, t, out); SHOT(F, t); G.crowd(lt, 0.4); const ctr = fp(95, MID); G.focus(ctr, 26);
      aimC(c, ctr.clone().add(V(lerp(11, 14, k), lerp(22, 28, k), lerp(5, 3, k))), ctr.clone().add(V(lerp(-4, -7, k), 0, 0)), 48);
      rewindFx(Math.sin(clamp(lt / D) * Math.PI) * 0.9 + 0.1, lt);
      kit.draw((g) => { g.save(); g.globalAlpha = 1; g.fillStyle = "#1d1b1f"; g.beginPath(); g.roundRect(W / 2 - 300, 130, 600, 140, 70); g.fill(); g.lineWidth = 6; g.strokeStyle = "#ffffff"; g.stroke(); g.restore();
        kit.ink(g, "◀◀ REWIND", W / 2, 200, 84, "#ffffff", 0, 1); });
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.62 });
    },

    // 4. Pocket Bowl. Ten games, then the top four play off for the Bowl. (the stadium under the lights from the sky,
    // coming down over the end zone to the teams lined up)
    title(lt, sh) {
      const c = use(G), D = sh.dur, k = ease(clamp(lt / D)), t = -1.2; const out = play(E, t); ballOn(E, t, out); SHOT(E, t); G.crowd(lt, 0.6);
      const g0 = fp(30, MID); G.focus(g0, 40);
      aimC(c, V(lerp(-118, -40, k), lerp(70, 9, k), lerp(-36, -6, k)), g0.clone().add(V(lerp(30, 4, k), 0, lerp(8, 0, k))), lerp(52, 46, k));
      const wp = wordAt(sh, "s1", /^pocket/i, 0.05), wt = wordAt(sh, "s1", /^ten/i, 0.3), wf = wordAt(sh, "s1", /^four/i, 0.6), wb = wordAt(sh, "s1", /^off/i, 0.82) + 0.25;
      const pop = (w) => 0.7 + 0.3 * eo((lt - w) * 3);
      kit.draw((g) => { kit.ink(g, "POCKET BOWL", W / 2, H * 0.13, 140 * pop(wp), "#ffd23f", -0.05, clamp((lt - wp) * 5));
        kit.ink(g, "10 GAMES", W / 2, H * 0.215, 100 * pop(wt), "#ffffff", -0.05, clamp((lt - wt) * 5));
        kit.ink(g, "TOP 4", W / 2, H * 0.285, 100 * pop(wf), ME.c, -0.05, clamp((lt - wf) * 5));
        kit.ink(g, "PLAY FOR THE BOWL", W / 2, H * 0.355, 88 * pop(wb), "#3ddc84", -0.05, clamp((lt - wb) * 5)); });
      G.board.visible = false;
      return R0({ capY: H * 0.8 });
    },

    // 5. Tank. Sharks linebacker. Never misses a tackle. (low in front of him on the defense's side, before the snap)
    tank(lt, sh) {
      const c = use(G), D = sh.dur, k = ease(clamp(lt / D)), t = -0.8; const out = play(E, t, { hi: ["tank"], per: { tank: { expr: "smug", dir: -1, extra: { armA: [0.6, 1.5], armB: [0.6, 1.5], look: [-0.3, 0.1] } } } }); ballOn(E, t, out); SHOT(E, t); G.crowd(lt, 0.4);
      const p = at(E, "tank", t); G.focus(p, 10);
      aimC(c, p.clone().add(V(lerp(2.6, 2.2, k), lerp(0.55, 0.62, k), lerp(-1.2, -1.0, k))), p.clone().add(V(0, 0.98, 0)), 44);
      const wl = wordAt(sh, "s2", /^sharks/i, 0.35), nv = wordAt(sh, "s2", /^never/i, 0.7);
      at2("No.52", W / 2, H * 0.15, (lt - wl + 0.1) / 0.5, OP.c, 140); at2("SHARKS LINEBACKER", W / 2, H * 0.215, (lt - wl) / 0.5, "#ffffff", 72);
      if (lt > nv - 0.1) at2("NEVER MISSES", W / 2, H * 0.285, (lt - nv) / 0.5, "#ffd23f", 100);
      return R0({ post: dofTo(head(C.tankHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 6. Milo. Ten years old. A one-star running back. (behind the line, the smallest man on the field; his roster card)
    milo(lt, sh) {
      const c = use(G), D = sh.dur, k = ease(clamp(lt / D)), t = -0.8;
      const ten = wordAt(sh, "s3", /^ten/i, 0.3), one = wordAt(sh, "s3", /^one/i, 0.7);
      const out = play(E, t, { hi: ["milo"], per: { milo: { expr: lt > one ? "grin" : "smile", dir: 1, extra: { armA: lt > ten && lt < ten + 0.9 ? [2.6, 0.3] : [0.5, 0.4], armB: [0.5, 0.4], look: [0.2, 0.2] } } } }); SHOT(E, t); G.crowd(lt, 0.4); G.ball.visible = false;
      const p = at(E, "milo", t); G.focus(p, 10);
      aimC(c, p.clone().add(V(lerp(2.0, 1.7, k), lerp(0.42, 0.48, k), lerp(-1.3, -1.1, k))), p.clone().add(V(0, 0.62, 0)), 44);
      at2("No.28", W / 2, H * 0.15, (lt - 0.1) / 0.5, ME.c, 140);
      if (lt > ten - 0.1) at2("AGE 10", W / 2, H * 0.215, (lt - ten) / 0.5, "#ffffff", 90);
      if (lt > one - 0.1) at2("RB  ★☆☆☆☆", W / 2, H * 0.285, (lt - one) / 0.5, "#ffd23f", 92);
      return R0({ post: dofTo(head(C.miloHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 7. Call RUN, and he follows his blockers to the hole. (the game's view from behind the offense: PASS / RUN; RUN; the
    // white arrow to the hole; the snap, Milo takes it and follows his line)
    call(lt, sh) {
      const c = use(G), D = sh.dur, wr = wordAt(sh, "s4", /^run/i, 0.12), wf = wordAt(sh, "s4", /^follows/i, 0.45), snapT = wf - 0.05;
      const t = lt < snapT ? -1 : (lt - snapT) * 0.85; const out = play(E, t); ballOn(E, t, out); SHOT(E, t); G.crowd(lt, 0.5);
      const ctr = fp(28.5, MID); G.focus(ctr, 16); const kk = ease(clamp(lt / D));
      aimC(c, ctr.clone().add(V(lerp(-10.5, -9.2, kk), lerp(6.8, 6.0, kk), lerp(2.4, 2.0, kk))), ctr.clone().add(V(lerp(3.0, 3.6, kk), 0, 0.4)), 50);
      runArrow(E, lt < snapT + 0.3 ? sm(wr, wr + 0.35, lt) : 0);
      const bA = 1 - sm(snapT - 0.25, snapT, lt), pr = lt > wr ? clamp(1 - (lt - wr) / 0.4) : 0;
      kit.draw((g) => { const y = H * 0.6; btn(g, 90, y, 420, 150, "PASS", "#ffd23f", 0, bA, lt > wr ? 1 : 0); btn(g, 570, y, 420, 150, "RUN", "#3ddc84", pr, bA);
        if (bA > 0) { const px = lerp(W * 0.55, 780, sm(wr - 0.6, wr - 0.05, lt)), py = lerp(y + 380, y + 90, sm(wr - 0.6, wr - 0.05, lt)); g.save(); g.globalAlpha = bA; tap(g, 780, y + 75, lt - wr); pointer(g, px, py, lt > wr && lt < wr + 0.15 ? 1 : 0); g.restore(); } });
      if (lt > snapT && lt < snapT + 0.7) label(at(E, "qb", 0, 1.6), "HUT! HUT!", (lt - snapT) / 0.3 * clamp((snapT + 0.7 - lt) / 0.15), "#ffffff", 64, 0, -40);
      return R0({ capY: H * 0.84 });
    },

    // 8. See the red alert? That defender is about to dive. (Tank closing on Milo; he plants his feet: the red !)
    red(lt, sh) {
      const c = use(G), D = sh.dur, wr = wordAt(sh, "s5", /^red/i, 0.3), t = tmap([[0, 0.95], [wr, 1.25], [D, 1.268]])(lt);
      const out = play(E, t, { hi: ["milo", "tank"], per: { milo: { expr: "determined" } } }); ballOn(E, t, out); SHOT(E, t); G.crowd(lt, 0.8);
      const m = at(E, "milo", t), k = at(E, "tank", t), mid = mid2(m, k); G.focus(mid, 14); const kk = ease(clamp(lt / D));
      aimC(c, k.clone().add(V(lerp(3.6, 3.0, kk), lerp(1.4, 1.3, kk), lerp(1.5, 1.3, kk))), mid2(k, m, 0.5).add(V(0, 0.8, 0)), lerp(44, 40, kk)); hand(c, 0.02, lt);
      if (t >= 1.25) alertMark(head(C.tankHi).add(V(0, 0.38, 0)), (lt - wr) * 5, lt, 130);
      const wd = wordAt(sh, "s5", /^dive/i, 0.85); if (lt > wd - 0.15) at2("ABOUT TO DIVE!", W / 2, H * 0.11, (lt - wd + 0.15) / 0.4, "#ff4d5a", 100);
      return R0({ post: dofTo(mid, 0.0005, 0.006), capY: H * 0.84, fx: { vignette: 0.28 } });
    },

    // 9. Milo juked too early. Tank just adjusted. (the juke comes while Tank is still set: READ IT, and he follows)
    early(lt, sh) {
      const c = use(G), D = sh.dur, t = tmap([[0, 1.265], [D, 1.58]])(lt);
      const out = play(E, t, { hi: ["milo", "tank"], per: { milo: { expr: "grin" }, tank: { windExpr: "smug" } } }); ballOn(E, t, out); SHOT(E, t); G.crowd(lt, 0.8);
      const m = at(E, "milo", t), k = at(E, "tank", t), mid = mid2(m, k); G.focus(mid, 14); const kk = ease(clamp(lt / D));
      aimC(c, mid.clone().add(V(lerp(5.6, 5.0, kk), lerp(1.5, 1.4, kk), lerp(-3.9, -3.7, kk))), mid2(m, k, 0.62).add(V(0, 0.6, 0)), 48);
      const wt = wordAt(sh, "s6", /^too/i, 0.3), wa = wordAt(sh, "s6", /^adjusted/i, 0.75);
      if (lt > wt - 0.1) label(m.clone().add(V(0, 1.2, 0)), "TOO EARLY!", (lt - wt + 0.1) / 0.4 * clamp((wa - 0.2 - lt) / 0.2), "#ff9f43", 84, 0, -60);
      if (t > 1.3) label(head(C.tankHi).add(V(0, 0.55, 0)), "READ IT", (lt - wa + 0.5) / 0.3, "#ff8a8a", 96, 0, -60);
      alertMark(head(C.tankHi).add(V(0, 0.6, 0)), t >= 1.25 && t < 1.27 ? 1 : 0, lt, 120);
      return R0({ capY: H * 0.84 });
    },

    // 10. Flattened. (Tank dives: WHAM! Both in the turf, the dust)
    flat(lt, sh) {
      const c = use(G), D = sh.dur, t = tmap([[0, 1.58], [0.35, 1.7], [D, 2.0]])(lt);
      const out = play(E, t, { hi: ["milo", "tank"], per: { milo: { downExpr: "cry" }, tank: { downExpr: "smug" } } }); ballOn(E, t, out); SHOT(E, t); G.crowd(lt, 0.5);
      const m = at(E, "milo", 1.7), mid = mid2(m, at(E, "tank", 1.72)); G.focus(mid, 12); const kk = ease(clamp(lt / D));
      aimC(c, mid.clone().add(V(lerp(5.4, 5.8, kk), lerp(1.5, 1.65, kk), lerp(-5.0, -5.3, kk))), mid.clone().add(V(0.3, 0.45, 0)), 46); if (t > 1.68 && t < 1.9) shake(c, 0.06 * (1.9 - t) / 0.22, lt);
      if (t >= 1.68) { flash(0.4 * (1 - (t - 1.68) / 0.12)); kit.burst(m.clone().add(V(0, 0.5, 0)), (t - 1.68) / 0.5, 110, "#ffd23f"); }
      banner("WHAM!", "#ffffff", lt - 0.33, H * 0.27, 170, 3);
      return R0({ capY: H * 0.84 });
    },

    // 11. Next time, he waited for it... and juked. Ankle breaker! (another run: the safety plants, the red !; Milo waits; the
    // juke; the safety's feet go and he's down; the game slows it down)
    ankle(lt, sh) {
      const c = use(G), D = sh.dur, wj = wordAt(sh, "s8", /^juked/i, 0.55), wab = wordAt(sh, "s8", /^ankle/i, 0.75), ww = wordAt(sh, "s8", /^waited/i, 0.3);
      const t = tmap([[0, 1.2], [ww, 1.9], [wj - 0.05, 2.11], [wj + 0.6, 2.3], [D, 2.3 + (D - wj - 0.6) * 0.8]])(lt);
      const out = play(A, t, { hi: ["milo"], per: { s: { c: C.sHi, windExpr: "angry", downExpr: "shock" }, milo: { expr: t > 2.12 ? "grin" : "determined" } } }); ballOn(A, t, out); SHOT(A, t); G.crowd(lt, t > 2.15 ? 1 : 0.6);
      const m = at(A, "milo", t), k = at(A, "s", t), mid = mid2(m, k); G.focus(mid, 14); const kk = ease(clamp(lt / D));
      aimC(c, mid.clone().add(V(lerp(6.0, 5.2, kk), lerp(1.35, 1.25, kk), lerp(2.6, 2.3, kk))), mid.clone().add(V(0, 0.6, 0)), 46); const wk = whip(c, lt, -1); whipDraw(wk);
      if (t >= 1.95 && t < 2.13) alertMark(head(C.sHi).add(V(0, 0.6, 0)), (t - 1.95) * 8, lt, 110);
      banner("ANKLE BREAKER!", "#9cff3a", lt - wab + 0.1, H * 0.27, 104, 2.4);
      return R0({ capY: H * 0.84, fx: { vignette: t > 2.12 && t < 2.3 ? 0.3 : 0.2 } });
    },

    // 12. Fourth and goal. Down by four. A field goal won't do it. (the last play, the game's view: the Sharks' end zone, the
    // fourth-down buttons: PUNT, FIELD GOAL, GO FOR IT)
    fourth(lt, sh) {
      const c = use(G), D = sh.dur, t = -1; const out = play(F, t); ballOn(F, t, out); SHOT(F, t); G.crowd(lt, 0.9);
      const ctr = fp(93, MID); G.focus(ctr, 18); const kk = ease(clamp(lt / D));
      aimC(c, ctr.clone().add(V(lerp(-6.8, -6.3, kk), lerp(11.6, 11.2, kk), lerp(2.2, 2.0, kk))), ctr.clone().add(V(lerp(-0.4, 0, kk), 0, 0.3)), 50);
      hudFinal(-1, 1, { lt });
      const wg = wordAt(sh, "s9", /^goal/i, 0.2), wd = wordAt(sh, "s9", /^down/i, 0.45), wf = wordAt(sh, "s9", /^field/i, 0.7);
      const bk = sm(0.1, 0.35, lt), y = H * 0.58;
      kit.draw((g) => { btn(g, 40, y, 300, 140, "PUNT", "#e8e8e8", 0, bk); btn(g, 370, y, 340, 140, "FIELD GOAL", "#3ddc84", 0, bk, lt > wf + 0.2 ? 1 : 0); btn(g, 740, y, 300, 140, "GO FOR IT", "#ffd23f", 0, bk);
        if (lt > wf) { const a = clamp((lt - wf) / 0.2); g.save(); g.globalAlpha = a; g.strokeStyle = "#ff4d5a"; g.lineCap = "round"; g.lineWidth = 22; g.beginPath(); g.moveTo(420, y + 20); g.lineTo(660, y + 130); g.moveTo(660, y + 20); g.lineTo(420, y + 130); g.stroke(); g.restore();
          kit.ink(g, "+3 ISN'T ENOUGH", 540, y - 70, 70, "#ff8a8a", -0.04, a); } });
      if (lt > wd - 0.1 && lt < wf) at2("DOWN BY 4", W / 2, H * 0.24, (lt - wd + 0.1) / 0.4, "#ff8a8a", 100);
      return R0({ capY: H * 0.84 });
    },

    // 13. Go for it! The ball goes to Milo. (GO FOR IT; the snap from low behind the line: the hand-off)
    snap(lt, sh) {
      const c = use(G), D = sh.dur, wb = wordAt(sh, "s10", /^ball/i, 0.4), cut = wb - 0.45;
      if (lt < cut) { const t = -1; const out = play(F, t); ballOn(F, t, out); SHOT(F, t); G.crowd(lt, 1); const ctr = fp(93, MID); G.focus(ctr, 18);
        aimC(c, ctr.clone().add(V(-11, 7.0, 2.2)), ctr.clone().add(V(6, 0, 0.3)), 50); hudFinal(-1, 1, { lt });
        const y = H * 0.58, pr = clamp(1 - (lt - 0.15) / 0.4); kit.draw((g) => { btn(g, 40, y, 300, 140, "PUNT", "#e8e8e8", 0, 1, 1); btn(g, 370, y, 340, 140, "FIELD GOAL", "#3ddc84", 0, 1, 1); btn(g, 740, y, 300, 140, "GO FOR IT", "#ffd23f", lt > 0.15 ? pr : 0, 1);
          tap(g, 890, y + 70, lt - 0.15); pointer(g, lerp(960, 900, sm(0, 0.15, lt)), lerp(y + 220, y + 90, sm(0, 0.15, lt)), lt > 0.15 && lt < 0.3 ? 1 : 0); });
        banner("GO FOR IT!", "#ffd23f", lt - 0.2, H * 0.36, 120, Math.max(0.6, cut - 0.2));
        return R0({ capY: H * 0.84 }); }
      const l = lt - cut, t = tmap([[0, -0.15], [D - cut, 0.75]])(l); const out = play(F, t, { hi: ["milo"] }); ballOn(F, t, out); SHOT(F, t); G.crowd(lt, 1);
      const q = at(F, "qb", t), m = at(F, "milo", t), mid = mid2(q, m); G.focus(mid, 14); const kk = ease(clamp(l / (D - cut)));
      aimC(c, mid.clone().add(V(lerp(-4.2, -3.6, kk), lerp(0.9, 0.85, kk), lerp(3.6, 3.2, kk))), mid.clone().add(V(0.8, 0.6, 0)), 46); const wk = whip(c, l, 1); whipDraw(wk);
      hudFinal(t, 1, { lt });
      if (t > -0.05 && t < 0.5) label(at(F, "qb", 0, 1.6), "HUT! HUT!", (t + 0.05) / 0.2, "#ffffff", 64, 0, -20);
      return R0({ capY: H * 0.84 });
    },

    // 14. The clock hits zero... but the play is still alive! (running with Milo through the hole; the clock runs out)
    zero(lt, sh) {
      const c = use(G), D = sh.dur, wz = wordAt(sh, "s11", /^zero/i, 0.3), t = tmap([[0, 0.75], [wz, 1.58], [D, 1.62]])(lt);
      const out = play(F, t, { hi: ["milo"] }); ballOn(F, t, out); SHOT(F, t); G.crowd(lt, 1);
      const m = at(F, "milo", t); G.focus(m, 14); const s = F.A.milo.tr(t);
      const kz = at(F, "tank", t); aimC(c, m.clone().add(V(-3.2, 1.15, -2.9)), mid2(m, kz, 0.35).add(V(0, 0.62, 0)), 50); hand(c, 0.03, lt);
      hudFinal(t, 1, { lt });
      const wa = wordAt(sh, "s11", /^alive/i, 0.85);
      if (clockAt(F, t) === 0) at2("0:00", W / 2, H * 0.24, (lt - wz) / 0.3, "#ff4d5a", 150);
      if (lt > wa - 0.15) banner("STILL ALIVE!", "#3ddc84", lt - wa + 0.15, H * 0.33, 110, 3);
      speedLines(0.35, lt);
      return R0({ capY: H * 0.84 });
    },

    // 15. Tank plants his feet. Milo waits... waits... (slow motion, close on the two of them: the red ! over Tank)
    slowmo(lt, sh) {
      const c = use(G), D = sh.dur, t = tmap([[0, 1.6], [0.5, 1.64], [D, 1.745]])(lt);
      const wm = wordAt(sh, "s12", /^milo/i, 0.4);
      const out = play(F, t, { hi: ["milo", "tank"], per: { milo: { expr: lt > wm ? "determined" : "worried", extra: { look: lt > wm ? [0.4, 0] : [0.2, 0] } } } }); ballOn(F, t, out); SHOT(F, t); G.crowd(lt, 0.3);
      const m = at(F, "milo", t), k = at(F, "tank", t), mid = mid2(m, k); G.focus(mid, 10); const kk = ease(clamp(lt / D));
      if (lt < wm) aimC(c, k.clone().add(V(lerp(-2.3, -2.0, kk), lerp(0.95, 1.0, kk), lerp(-1.6, -1.4, kk))), k.clone().add(V(0, 1.05, 0)), 42);
      else aimC(c, m.clone().add(V(lerp(0.9, 0.7, kk), lerp(0.78, 0.74, kk), lerp(-2.1, -1.8, kk))), m.clone().add(V(0.15, 0.62, 0)), lerp(46, 40, kk));
      alertMark(head(C.tankHi).add(V(0, 0.62, 0)), (t - 1.6) * 20, lt * 0.5, 140);
      return R0({ post: dofTo(lt < wm ? head(C.tankHi) : head(C.miloHi), 0.0008, 0.008), capY: H * 0.84, fx: { vignette: 0.34 } });
    },

    // 16. Now! Tank eats turf! (the juke at the last moment; Tank dives at nothing and goes face-first into the turf)
    ankle2(lt, sh) {
      const c = use(G), D = sh.dur, t = tmap([[0, 1.745], [0.15, 1.78], [D, 2.12]])(lt);
      const out = play(F, t, { hi: ["milo", "tank"], per: { milo: { expr: "grin" }, tank: { downExpr: "cry" } } }); ballOn(F, t, out); SHOT(F, t); G.crowd(lt, 1.1);
      const k0 = at(F, "tank", Math.min(t, 2.0)), m = at(F, "milo", t), mid = mid2(k0, m, 0.35); G.focus(mid, 12); const kk = ease(clamp(lt / D));
      aimC(c, fp(lerp(100.2, 100.6, kk), lerp(28.4, 28.0, kk), lerp(1.3, 1.4, kk)), mid.clone().add(V(0, 0.55, 0)), 50); if (t > 2.0 && t < 2.2) shake(c, 0.04, lt);
      banner("ANKLE BREAKER!", "#9cff3a", lt - 0.12, H * 0.25, 104, 3);
      return R0({ capY: H * 0.84, fx: { vignette: 0.26 } });
    },

    // 17. One more man at the goal line. Dive! (the safety comes up; Milo flies for the line)
    dive(lt, sh) {
      const c = use(G), D = sh.dur, wd = wordAt(sh, "s14", /^dive/i, 0.8), t = tmap([[0, 1.95], [wd, 2.13], [D, 2.13 + (D - wd) * 0.42]])(lt);
      const out = play(F, t, { hi: ["milo"], per: { s: { c: C.sHi, lungeExpr: "shock", downExpr: "shock" } } }); ballOn(F, t, out); SHOT(F, t); G.crowd(lt, 1.1);
      const gl = fp(100, at(F, "milo", t).z / SC + MID); const m = at(F, "milo", t); G.focus(m, 12);
      const sp = at(F, "s", Math.min(t, 2.5)); aimC(c, mid2(m, sp, 0.5).add(V(lerp(-1.0, -0.4, clamp(lt / D)), 1.2, -8.4)), mid2(m, sp, 0.55).add(V(0, 0.6, 0)), 48);
      if (lt < wd - 0.12) label(head(C.sHi).add(V(0, 0.95, 0)), "ONE MORE!", (lt - 0.3) / 0.4 * clamp((wd - 0.12 - lt) / 0.15), OP.c, 80, 0, -40);
      banner("DIVE!", "#ffd23f", lt - wd + 0.05, H * 0.28, 160, 2.2);
      if (t > 2.13) speedLines(sm(2.13, 2.2, t), lt, W / 2, H * 0.5);
      return R0({ capY: H * 0.84 });
    },

    // 18. Touchdown! (over the line: the banner in the Pilots' colours, confetti, the ref's arms go up)
    td(lt, sh) {
      const c = use(G), D = sh.dur, t = tmap([[0, 2.42], [0.3, 2.5], [D, 2.5 + (D - 0.3) * 1.0]])(lt);
      const out = play(F, t, { hi: ["milo"], per: { s: { c: C.sHi } } }); ballOn(F, t, out); SHOT(F, t); G.crowd(lt, 1.4);
      const m = at(F, "milo", t); G.focus(m, 14); const kk = ease(clamp(lt / D));
      const mh = head(C.miloHi); aimC(c, mh.clone().add(V(lerp(5.0, 4.4, kk), lerp(0.7, 0.9, kk), lerp(-2.6, -2.4, kk))), mh.clone().add(V(0, -0.15, 0)), 48);
      const r = t - 2.47; if (r > 0) { flash(0.35 * (1 - r / 0.25)); kit.confetti(r, sm(0, 0.2, r)); }
      banner("TOUCHDOWN!", ME.c, r, H * 0.3, 118, 4, { ink: ME.c2, under: "#ffffff" });
      hudFinal(t, 1, { lt, us: r > 0.1 ? 23 : 17, popUs: r > 0.1 ? clamp(1 - (r - 0.1) / 0.4) : 0 });
      return R0({ capY: H * 0.84 });
    },

    // 19. Twenty-four, twenty-one. Pocket Bowl champions! (the big screen over the end zone after the extra point; Milo up
    // on his line's shoulders... well, jumping with them)
    results(lt, sh) {
      const c = use(G), D = sh.dur, k = ease(clamp(lt / D)), wc = wordAt(sh, "s16", /^pocket/i, 0.6); G.crowd(lt, 1.4); G.lines(null, null); G.ball.visible = false; fx(F, 0, []);
      G.board.visible = true; G.posts[1].visible = false; G.board.userData.set({ title: "POCKET BOWL", big: "PPI 24 - 21", bigC: "#ffffff", sub: "VICTORY!", sub2: lt > wc ? "POCKET BOWL CHAMPIONS!" : "" });
      const b = G.board.position.clone(), p0 = fp(103, MID - 1); G.focus(p0, 14);
      aimC(c, p0.clone().add(V(lerp(-4.6, -5.1, k), lerp(0.75, 0.85, k), lerp(-0.2, 0.2, k))), b.clone().add(V(0, -7.5, 0)).lerp(p0, 0.1), 58);
      const jump = (i) => Math.max(0, Math.sin(lt * 8 + i * 1.3)) * 0.22;
      P(C.miloHi, { pos: fp(102.2, MID - 0.6), dir: 1, expr: "laugh", armA: [2.85, 0.15], armB: [2.85, 0.15], bounce: jump(0), back: false, look: [0.2, 0.3] });
      [["qb", 103.6, MID - 3.1], ["ol1", 104.2, MID + 2.6], ["ol2", 105.6, MID - 0.6], ["wr2", 104.8, MID + 5.0]].forEach(([w, x, y], i) => P(C[w], { pos: fp(x, y), dir: i % 2 ? -1 : 1, expr: "laugh", armA: [2.7, 0.2], armB: [2.6, 0.3], bounce: jump(i + 1) }));
      kit.confetti(lt + 0.6, 1);
      return R0({ capY: H * 0.86 });
    },

    // 20. Tank is still looking for his ankles. (Tank sat on the turf where he landed, turf on his helmet, looking at his
    // feet; behind him the Pilots celebrate)
    fume(lt, sh) {
      const c = use(G), D = sh.dur, k = ease(clamp(lt / D)), ws = wordAt(sh, "s17", /^looking/i, 0.5); G.crowd(lt, 1.2); G.lines(null, null); G.ball.visible = false;
      const p = at(F, "tank", 4); G.focus(p, 10);
      aimC(c, p.clone().add(V(lerp(3.2, 2.8, k), lerp(0.55, 0.55, k), lerp(-1.5, -1.3, k))), p.clone().add(V(0, 0.5, 0)), 44);
      const look = Math.sin(lt * 2.2);
      P(C.tankHi, { pos: p.clone(), dir: -1, sit: 0.2, expr: lt > ws ? "worried" : "shock", armA: [1.0 + Math.sin(lt * 5) * 0.3, 1.2], armB: [0.9, 1.3], look: [look * 0.5, -0.5], tilt: look * 0.08 });
      P(C.milo, { pos: fp(101.3, 34.0), dir: -1, expr: "laugh", armA: [2.8, 0.2], armB: [2.8, 0.2], bounce: Math.max(0, Math.sin(lt * 8)) * 0.2 });
      P(C.ol3, { pos: fp(102.4, 35.6), dir: -1, expr: "laugh", armA: [2.7, 0.2], armB: [2.6, 0.2], bounce: Math.max(0, Math.sin(lt * 8 + 1)) * 0.2 });
      // turf on his helmet, and question marks over him
      G.turf.clear(); const hp = head(C.tankHi); for (let j = 0; j < 14; j++) G.turf.add(hp.clone().add(V((hsh(j, 1) - 0.5) * 0.4, 0.28 + hsh(j, 2) * 0.08, (hsh(j, 3) - 0.5) * 0.3)), C3(j % 3 ? "#3f9a4a" : "#5a3a1e"), 1); G.turf.done(); G.dust.clear(); G.dust.done();
      if (lt > ws - 0.2) { kit.mark(hp.clone().add(V(-0.38, 0.4, 0)), "?", (lt - ws + 0.2) / 0.5, "#ffd23f", 130); kit.mark(hp.clone().add(V(0.38, 0.52, 0)), "?", (lt - ws) / 0.5, "#ffffff", 110); }
      return R0({ post: dofTo(hp, 0.0008, 0.008), capY: H * 0.82 });
    },
  };
  const XF = { title: 0.3 };
  const reset = (t) => { G.board.visible = false; G.posts[1].visible = true; G.ball.visible = true; G.crowd(t, 0.4); };
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => {
    reset(t); camPass = true; try { f(lt, sh, t); } catch (e) { if (e !== CAM_DONE) { camPass = false; throw e; } } camPass = false;
    reset(t); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "WAIT FOR THE RED. JUKE.", chips: [["POCKET BOWL", "#ffd23f"]], tFree: a.t + 0.05, genres: [wt(a, /^pocket/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
