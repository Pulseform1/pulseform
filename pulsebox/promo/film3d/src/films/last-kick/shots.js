// LAST KICK. Penalty Shootout, 2 Players (one shoots, the other taps to dive; five kicks each, then sudden death).
// Cold open on the last kick of sudden death: Lulu (seven, gloves way too big) at the spot, Blaze (number ten, never
// misses) in goal; it freezes on the strike and rewinds. The stadium; Blaze; Lulu; two players, five kicks each.
// Swipe at the goal: where you let go is where it goes (Blaze, top corner). Lulu swipes as fast as she can: faster is
// harder, and wilder: OVER! So she bends her swipe and the ball curls in. Blaze always dives the moment she kicks. Her
// turn in goal: tap where to dive; watch the ball, not the kicker: SAVED! Four all: sudden death. Blaze goes full
// power: off the BAR! Lulu to win it; Blaze is already leaning. A slow little flick: a chip, in slow motion, over the
// diving Blaze and right down the middle. PLAYER 2 WINS, 4 - 5. Blaze dived so early he's still in the net.
// Every kick is the game's own flight (penalty-shootout.js shoot() and ballAt(): the speed from the swipe's power, the
// loft, the curl's bow, the chip under power 0.3) and its after-flight (the net, the bar, the save), in game metres
// scaled to the set; the keeper dives like the game's (0.42 s, eased, hands to where you tapped).
import * as THREE from "three";
import { createCupStadium, SC, HW, GH, SPOT, DEPTH, BR, P1C, P2C } from "../../sets/cupstadium.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const tmap = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1] + (t - ks[0][0]) * ((ks[1][1] - ks[0][1]) / (ks[1][0] - ks[0][0])); for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } const n = ks.length - 1; return ks[n][1] + (t - ks[n][0]) * ((ks[n][1] - ks[n - 1][1]) / (ks[n][0] - ks[n - 1][0])); };

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const LULUS = { ...BIG, h: 0.95, headR: 0.28, bw: 0.4, bh: 0.33, top: P2C, bottom: "#1d2a5c", split: 0.34, pattern: "stripes", patC: "#ffffff", shirt: "#f2f0ea", belt: "#1d2a5c",
  hat: "none", hair: "pigtails", hairC: "#3a2214", freckles: true, brows: "#3a2016" };
const BLAZES = { ...BIG, h: 1.38, headR: 0.3, bw: 0.54, bh: 0.52, top: P1C, bottom: "#1a1a22", split: 0.3, pattern: "tee", patC: "#1a1a22", shirt: "#f2f0ea", belt: "#1a1020",
  hat: "headband", hatC: "#ff4d5a", band: "#ffffff", hair: "spiky", hairC: "#2a1a10", brows: "#141018" };

import { K, SB } from "./kicks.js";

export async function makeShots(renderer, tl) {
  const G = createCupStadium();
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, ...o });
  const lulu = mk(LULUS, { res: 1.6, wm: 1.9 }), luluHi = mk(LULUS, { res: 3.0, wm: 1.9 }), blaze = mk(BLAZES, { res: 1.6, wm: 2.1 }), blazeHi = mk(BLAZES, { res: 2.8, wm: 2.1 });
  const who = { L: { c: lulu, hi: luluHi, glove: 0.1 }, B: { c: blaze, hi: blazeHi, glove: 0.085 } };
  const KZ = 0.35 * SC;   // the keeper stands 0.35 m off the line (keeperDraw)

  // ------------------------------------------------------------------ rig geometry (paperfolk.js: legs, the arm chain)
  const legL = (S) => S.h - S.headR * 1.72 - S.bh;
  // a hand's local point on the card (metres, feet at the origin, +x the way the figure faces) for a pose
  const handLocal = (S, o, side) => { const hr = S.headR, bw = S.bw, bh = S.bh, A = o.amt || 0, ph = (o.walk || 0) * TAU, bob = Math.abs(Math.sin(ph)) * 0.03 * A + (o.bounce || 0);
    const hipY = legL(S) * (1 - (o.crouch || 0) * 0.35) + bob, shY = hipY - 0.02 + bh - bh * 0.18, shX = bw * 0.44, a = (side < 0 ? o.armA : o.armB) || [0.14, 0.12], ang = a[0] + (A ? Math.sin(ph) * 0.38 * A * side : 0), R = 1, L1 = bh * 0.42 * R, L2 = bh * 0.4 * R;
    const ex = side * shX + side * Math.sin(ang) * L1, ey = shY - Math.cos(ang) * L1; return [(ex + side * Math.sin(ang + a[1]) * L2) * (o.dir || 1), ey - Math.cos(ang + a[1]) * L2]; };
  const rightOf = (pos, cam) => { const ry = Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z); return V(Math.cos(ry), 0, -Math.sin(ry)); };
  // a local card point to the world, with the card's roll
  const cardToWorld = (pos, lx, ly, roll, cam) => { const c = Math.cos(roll), s = Math.sin(roll), x = lx * c - ly * s, y = lx * s + ly * c; return pos.clone().addScaledVector(rightOf(pos, cam), x).add(V(0, y, 0)); };
  // which way world +x runs across the screen (+1: to the right)
  const scrX = (p) => kit.toScreen(p)[0];
  const xSign = (p) => (scrX(p.clone().add(V(0.3, 0, 0))) >= scrX(p) ? 1 : -1);
  // the gloves on a keeper's hands (drawn a touch towards the camera)
  const gloves = (wh, pos, o, cam, show = true) => { const S = wh.c.spec; G.gloves.forEach((gl, i) => { gl.visible = show; if (!show) return; const side = i ? 1 : -1, [lx, ly] = handLocal(S, o, side);
      const p = cardToWorld(pos, lx, ly, o.roll || 0, cam), tc = cam.position.clone().sub(p).normalize(); gl.position.copy(p.addScaledVector(tc, 0.03)); gl.scale.setScalar(wh.glove); gl.lookAt(cam.position); gl.rotateZ((o.roll || 0) + side * 0.3); }); };

  // ------------------------------------------------------------------ the keeper (the game's dive: 0.42 s, eased out)
  // u: seconds from the strike (the kick k); returns the pose and where the hands are
  const keeper = (w, k, u, o = {}) => {
    const wh = who[w], c = o.hi ? wh.hi : wh.c, S = c.spec, cam = kit.cur.camera, D = k ? k.dive : null;
    const sway = Math.sin((o.t ?? u) * 1.6) * 0.25 * SC * (o.still ? 0 : 1), x0 = (o.x0 ?? 0) + sway;
    const p = D && u >= D.at ? clamp((u - D.at) / 0.42) : 0, e = 1 - Math.pow(1 - p, 2);
    const hc = legL(S) + S.bh * 0.5, shY = legL(S) - 0.02 + S.bh * 0.82, reach = shY + S.bh * 0.82 - hc;
    const ready = { armA: [1.25, 0.45], armB: [1.25, 0.45], crouch: 0.22 }, up = { armA: [2.95, 0.05], armB: [2.95, 0.05], crouch: 0 };
    let pos = V(x0, 0, o.z ?? KZ), roll = 0, look = o.look || [0, 0];
    if (e > 0) { const Hw = V(D.x * SC, (D.y - 0.11) * SC + BR, 0), S0 = V(x0, hc, 0), d = Hw.clone().sub(S0); d.z = 0; const du = d.clone().normalize();
      const th = Math.atan2(du.x, Math.max(0.05, du.y)) * e, Cf = Hw.clone().addScaledVector(du, -reach), C = S0.clone().lerp(Cf, e);
      const ax = V(Math.sin(th), Math.cos(th), 0); let feet = C.clone().addScaledVector(ax, -hc); if (feet.y < 0) feet.y = 0;
      pos = V(feet.x, feet.y, o.z ?? KZ); const sg = xSign(pos.clone().setY(0.5)); roll = -sg * th; }
    const arm = (a, b) => [lerp(a[0], b[0], e), lerp(a[1], b[1], e)];
    const pose = { pos, dir: o.dir ?? 1, expr: o.expr || (e > 0 ? "determined" : "determined"), armA: o.armA || arm(ready.armA, up.armA), armB: o.armB || arm(ready.armB, up.armB), crouch: lerp(ready.crouch, 0, e) * (o.noCrouch ? 0 : 1),
      roll: (o.roll ?? 0) + roll, look, bounce: o.bounce || 0, back: !!o.back, ...o.extra };
    P(c, pose); if (o.gloves !== false) gloves(wh, pos, pose, cam, true); return { c, pose, pos, e };
  };
  // the kicker: a run-up from behind and to the left of the ball (the game's kicker comes in from x -1.25), the strike at
  // u = 0, the follow-through
  const kicker = (w, u, o = {}) => {
    const wh = who[w], c = o.hi ? wh.hi : wh.c, S = c.spec, cam = kit.cur.camera, ball = V(0, 0, SPOT), ap = V(-0.29, 0, 0.96).normalize();
    const reach = legL(S) * 0.72 + BR * 0.8, run = o.run ?? 0.9, r = clamp((u + run) / run);
    const pos = (o.pos || ball.clone().addScaledVector(ap, lerp(reach + 1.1, reach, eo(r))));
    const dir = o.dir ?? (scrX(ball.clone().setY(0.3)) >= scrX(pos.clone().setY(0.3)) ? 1 : -1);
    const fwd = cam.getWorldDirection(V()).setY(0).normalize(), back = o.back ?? fwd.dot(V(0, 0, -1)) > 0.5;
    let walk = r * 2.6, amt = r < 1 && u < -0.14 ? 0.9 : 0;
    const kp = sm(-0.16, -0.02, u) * (1 - sm(0.3, 0.7, u)); if (kp > 0) { walk = lerp(walk, 0.25, kp); amt = lerp(amt, o.chip ? 1.4 : 2.1, kp); }
    const pose = { pos, dir, back, expr: o.expr || "determined", walk, amt, armA: o.armA || [0.5 + kp * 0.9, 0.3], armB: o.armB || [0.5 + kp * 0.6, 0.3], tilt: o.tilt ?? -kp * 0.15, look: o.look || [0, 0], ...o.extra };
    P(c, pose); return { c, pose, pos };
  };
  // the ball and its trail for kick k at u (white; yellow when it's hit hard, as the game draws it)
  const showBall = (k, u, o = {}) => { const b = k ? k.at(u) : { p: V(0, BR, SPOT), fly: false }, bp = o.pos || b.p; G.ball.visible = o.ball !== false; G.ball.position.copy(bp);
    G.ball.rotation.set(u * (k ? k.speed : 0) * 0.9, u * 2, 0); G.trail.clear();
    if (k && o.trail !== false && u > 0) { const n = o.n || 30, dt = o.dt || 0.012, col = new THREE.Color(k.fast ? "#ffd23f" : "#ffffff"); for (let i = 1; i < n; i++) { const uu = u - i * dt; if (uu <= 0) break; const q = k.at(uu); if (q.after && !o.afterTrail) continue; const f = 1 - i / n; G.trail.add(q.p, col, (o.bright || 1.3) * f * f); } }
    G.trail.done(); return b; };
  const netAt = (k, u) => { if (!k || k.res !== "GOAL" || u < k.T) { G.net.bulge(0, 0, 0); return; } const [x, y] = k.gAt(1), nt = u - k.T; G.net.bulge(x * SC, (y - 0.11) * SC + BR, Math.max(0, 0.9 - nt) / 0.9); };
  // the bar: sparks off it and a shake
  const barSparks = (k, u) => { G.sparks.clear(); const age = u - k.T; if (age > 0 && age < 0.6) { const p = k.g2w(k.gAt(1)); for (let j = 0; j < 40; j++) { const a = hsh(j, 1) * TAU, v = 1.5 + hsh(j, 2) * 2.5, up = hsh(j, 3) * 2.5;
      G.sparks.add(V(p.x + Math.cos(a) * v * age, p.y + up * age - 4.9 * age * age, p.z + Math.sin(a) * v * age * 0.6), new THREE.Color(j % 2 ? "#ffffff" : "#ffd23f"), 2 * (1 - age / 0.6)); } } G.sparks.done(); };

  // ------------------------------------------------------------------ the overlay: banners, labels, the HUD, the swipe
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.35 ? Math.max(0, (dur - a) / 0.35) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  const cxl = (x, text, px) => { const m = text.length * px * 0.3 + 40; return clamp(x, m, W - m); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, cxl(x + dx, text, px), clamp(y + dy, 380, H * 0.72), px * s, col, rot, clamp(k * 4)); });
  const at2 = (text, x, y, k, col = "#ffffff", px = 90, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x, y, px * s, col, rot, clamp(k * 4)); });
  const flash = (k) => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); g.restore(); });
  const speedLines = (k, lt, cx = W / 2, cy = H * 0.5, col = "#ffffff") => k > 0.02 && kit.draw((g) => { g.save(); g.lineCap = "round";
    for (let i = 0; i < 26; i++) { const a = (i * 2.4 + 0.3) % TAU, ph = (lt * 2.6 + hsh(i, 3)) % 1, r0 = 380 + ph * 900, len = 160 + 260 * hsh(i, 5);
      g.globalAlpha = k * 0.55 * Math.sin(ph * Math.PI); g.strokeStyle = col; g.lineWidth = 4 + 6 * hsh(i, 7); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.2); g.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 1.2); g.stroke(); } g.restore(); });
  const whip = (cam, lt, dir = 1, d = 0.2) => { if (lt >= d) return 0; const k = 1 - eo(lt / d); cam.rotateY(dir * k * 0.55); return k; };
  const whipDraw = (k) => k > 0.02 && kit.draw((g) => { g.save(); const r = rng(Math.floor(k * 100) + 3); for (let i = 0; i < 40; i++) { g.globalAlpha = k * (0.15 + r() * 0.3); g.fillStyle = r() > 0.5 ? "#ffffff" : "#ffe6c0"; const y = r() * H, w = 200 + r() * 700; g.fillRect(r() * W - w / 2, y, w, 3 + r() * 10); } g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  // the game's scoreboard, big, at the top: a flag, the name, five (or more) dots: green tick scored, red cross missed;
  // the 2 PLAYERS chip; an optional tag under it (SUDDEN DEATH)
  const hud = (state, a = 1, o = {}) => a > 0 && kit.draw((g) => { const x0 = 70, w = W - 140, y0 = o.y ?? 60, h = 200; g.save(); g.globalAlpha = a;
    g.fillStyle = "rgba(6,10,26,.88)"; g.beginPath(); g.roundRect(x0, y0, w, h, 30); g.fill(); g.lineWidth = 5; g.strokeStyle = "#ffd23f"; g.stroke();
    [["BLAZE", P1C, state[0]], ["LULU", P2C, state[1]]].forEach(([n, c, arr], r) => { const y = y0 + 56 + r * 90; g.fillStyle = c; g.beginPath(); g.roundRect(x0 + 28, y - 26, 62, 52, 9); g.fill(); g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.35)"; g.stroke();
      g.font = "400 50px Bungee, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(n, x0 + 108, y + 3);
      const nd = Math.max(5, arr.length); for (let i = 0; i < nd; i++) { const v = arr[i], x = x0 + 410 + i * 76, pop = o.pop && o.pop[0] === r && o.pop[1] === i ? 1 + 0.35 * Math.sin(clamp(o.pop[2]) * Math.PI) : 1, rr = 27 * pop;
        g.fillStyle = v == null ? "rgba(255,255,255,.16)" : v ? "#3ddc84" : "#ff4d5a"; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); if (v != null) { g.fillStyle = "#ffffff"; g.font = `800 ${Math.round(30 * pop)}px Nunito, sans-serif`; g.textAlign = "center"; g.fillText(v ? "✓" : "✕", x, y + 2); } } });
    if (o.tag) { g.font = "400 40px Bungee, sans-serif"; g.textAlign = "center"; const tw = g.measureText(o.tag).width + 60; g.fillStyle = o.tagC || "#ff4d5a"; g.beginPath(); g.roundRect(W / 2 - tw / 2, y0 + h - 12, tw, 64, 20); g.fill(); g.fillStyle = "#ffffff"; g.fillText(o.tag, W / 2, y0 + h + 22); }
    g.restore(); });
  // the swipe: a thick white stroke from the ball to where it's let go (the game draws the swipe as a white line), bent by
  // bend (px, sideways at the middle); k 0..1 how much is drawn; a pointer at its head; the aim ring where it's let go
  const swipe = (from, to, k, bend = 0, o = {}) => k > 0 && kit.draw((g) => { const [x0, y0] = from, [x1, y1] = to, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    const pt = (t) => [x0 + dx * t + nx * bend * 4 * t * (1 - t), y0 + dy * t + ny * bend * 4 * t * (1 - t)], f = o.fade ?? 1;
    g.save(); g.globalAlpha = f; g.lineCap = "round"; g.lineJoin = "round"; const n = 30, kk = clamp(k), t0 = o.tail ? clamp(kk - o.tail) : 0;
    for (const [w, c] of [[34, "rgba(20,16,24,.55)"], [22, "rgba(255,255,255,.95)"]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); for (let i = 0; i <= n; i++) { const t = lerp(t0, kk, i / n), [x, y] = pt(t); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    if (o.ring) { const [rx, ry] = o.ring; g.lineWidth = 9; g.strokeStyle = "rgba(255,210,63,.95)"; g.beginPath(); g.arc(rx, ry, 46, 0, TAU); g.stroke(); }
    const [hx, hy] = pt(kk); if (o.pointer !== false && kk < 1.0001) pointer(g, hx, hy, o.press ?? 1); g.restore(); });
  const pointer = (g, x, y, press = 0) => { g.save(); g.translate(x - 6, y - 4); g.scale(2.4 - press * 0.2, 2.4 - press * 0.2); g.lineJoin = "round";
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 46); g.lineTo(11, 36); g.lineTo(19, 54); g.lineTo(27, 50); g.lineTo(19, 33); g.lineTo(33, 33); g.closePath(); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#141018"; g.stroke(); g.restore(); };
  // the dive target: the game's green dashed ring, the tap ripple, the pointer
  const diveRing = (p, k, tap = -1) => k > 0 && kit.draw((g) => { const [x, y] = kit.toScreen(p); g.save(); g.globalAlpha = clamp(k * 3); g.lineWidth = 9; g.strokeStyle = "rgba(80,255,150,.95)"; g.setLineDash([18, 16]); g.lineDashOffset = -k * 60; g.beginPath(); g.arc(x, y, 58, 0, TAU); g.stroke(); g.setLineDash([]);
    if (tap >= 0 && tap < 0.6) { g.globalAlpha = 1 - tap / 0.6; g.lineWidth = 7; g.strokeStyle = "#ffffff"; g.beginPath(); g.arc(x, y, 30 + tap * 160, 0, TAU); g.stroke(); }
    g.globalAlpha = clamp(k * 3); pointer(g, x + 10, y + 8, tap >= 0 && tap < 0.15 ? 1 : 0); g.restore(); });
  const FX = { grain: 0, vignette: 0.2 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  const aimC = (cam, pos, look, fov) => { if (pos.y < 0.15) pos.y = 0.15; aim(cam, pos, look, fov); cam.updateMatrixWorld(); };
  const res = (k, u, a = 0) => u - k.T - a;   // time since the ball reached the line
  const RESC = { GOAL: "#ffd23f", SAVED: "#ff4d5a", OVER: "#ff4d5a", BAR: "#ff4d5a" };
  const tick = (t) => { G.scrollAds(t); };
  const gameCam = (cam, k = 0, o = {}) => aimC(cam, V(o.x ?? 0.45, lerp(2.35, 2.2, k), lerp(12.6, 12.2, k)), V(0, 0.75, 0), o.fov ?? 40);
  const goalW = (x, y) => V(x * SC, (y - 0.11) * SC + BR, 0);

  const SH = {
    // 1-2. Sudden death. Last kick. Lulu against the champ. / Score it, and she wins. (behind Lulu, her run-up; it freezes
    // on the strike, the ball just off her foot, Blaze already going; the camera swings round the frozen moment)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, fz = sh.L("h2") - 0.15, k = K.k7, uF = 0.05, u = lt < fz ? lerp(-1.25, uF, clamp(lt / fz)) : uF;
      G.focus(V(0, 0, 3.5), 9); G.cheer(lt, 0.5);
      if (lt < fz) { const kk = ease(clamp(lt / fz)); aimC(cam, V(lerp(0.75, 0.35, kk), lerp(0.95, 0.8, kk), lerp(10.2, 8.9, kk)), V(0, lerp(0.85, 0.75, kk), 0), lerp(44, 40, kk)); hand(cam, 0.012, lt); }
      else { const l = lt - fz, kk = ease(clamp(l / (D - fz))), mid = V(0, 0.6, 4.6), a = lerp(-0.04, -0.16, kk), r = lerp(5.8, 5.3, kk);
        aimC(cam, mid.clone().add(V(Math.sin(a) * r, lerp(0.75, 0.95, kk), Math.cos(a) * r)), V(lerp(-0.25, -0.3, kk), 0.6, lerp(4.3, 3.9, kk)), lerp(50, 52, kk)); }
      showBall(k, u); netAt(null);
      kicker("L", u, { hi: true, chip: true }); keeper("B", k, u, { hi: true, expr: "smug", t: lt * 1.4 });
      hud(SB.k7a, sm(0.15, 0.5, lt));
      if (lt > fz) { const l = lt - fz; flash(0.6 * (1 - l / 0.25)); label(head(blazeHi).add(V(0, 0.5, 0)), "BLAZE", (l - 0.35) / 0.5, P1C, 92, 0, -20); label(head(luluHi).add(V(0, 0.45, 0)), "LULU", (l - 0.6) / 0.5, P2C, 92, 40, 50); }
      return R0({ capY: H * 0.84, post: lt > fz ? dofTo(V(0, 0.5, 5.5), 0.0004, 0.005) : {} });
    },

    // 3. Rewind to the start. (from high over the box: the ball flies back to the spot, Lulu runs backwards)
    rewind(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), u = lerp(0.05, -1.4, clamp(lt / (D * 0.7))); G.focus(V(0, 0, 4), 12);
      aimC(cam, V(lerp(1.5, -3.5, k), lerp(6, 11, k), lerp(12, 15, k)), V(0, 0, lerp(3.5, 2.5, k)), 50);
      showBall(K.k7, u, { trail: false }); kicker("L", u, { chip: true }); keeper("B", K.k7, u, { expr: "smug" }); G.cheer(lt, 0.3);
      hud(SB.k7a, 1 - sm(0, 0.3, lt)); rewindFx(Math.sin(clamp(lt / D) * Math.PI) * 0.9 + 0.1, lt); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, 200, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.62 });
    },

    // 4. Penalty Shootout. Swipe to shoot. Tap to dive. (the stadium from over the far stand, coming down behind the spot)
    title(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.focus(V(0, 0, 3), 14); G.cheer(lt, 0.8);
      const p0 = V(-12, 16, 30), p1 = V(-1.1, 1.6, 12.2); aimC(cam, p0.clone().lerp(p1, k), V(0, lerp(2, 0.9, k), lerp(-6, 0, k)), lerp(55, 46, k));
      showBall(null, 0, { pos: V(0.22, BR, SPOT - 0.1) }); P(blaze, { pos: V(-0.25, 0, SPOT + 0.35), dir: 1, back: true, expr: "smug", armA: [0.4, 0.3], armB: [0.4, 0.3] }); keeper("L", null, 0, { t: lt });
      G.board.userData.set({ rows: [["BLAZE", P1C, []], ["LULU", P2C, []]] });
      const w1 = wordAt(sh, "s1", /^penalty/i, 0.05), ws = wordAt(sh, "s1", /^swipe/i, 0.45), wd = wordAt(sh, "s1", /^tap/i, 0.75);
      kit.draw((g) => { kit.ink(g, "PENALTY", W / 2, H * 0.1, 140 * (0.7 + 0.3 * eo((lt - w1) * 3)), "#ffd23f", -0.05, clamp((lt - w1) * 5));
        kit.ink(g, "SHOOTOUT", W / 2, H * 0.17, 140 * (0.7 + 0.3 * eo((lt - w1 - 0.15) * 3)), "#ffd23f", -0.05, clamp((lt - w1 - 0.15) * 5));
        kit.ink(g, "SWIPE TO SHOOT", W / 2, H * 0.25, 92 * (0.7 + 0.3 * eo((lt - ws) * 3)), "#ffffff", -0.05, clamp((lt - ws) * 5));
        kit.ink(g, "TAP TO DIVE", W / 2, H * 0.322, 92 * (0.7 + 0.3 * eo((lt - wd) * 3)), P2C, -0.05, clamp((lt - wd) * 5)); });
      return R0({ capY: H * 0.8 });
    },

    // 5. Blaze. Number ten. Never misses. (by the spot, keeping the ball up on his foot, the grin)
    blaze(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), p = V(0.35, 0, 7.4); G.focus(p, 5); G.cheer(lt, 0.4, { L: 1, R: 0.2 });
      aimC(cam, V(lerp(1.15, 1.0, k), lerp(0.95, 0.98, k), lerp(10.3, 10.0, k)), V(0.3, lerp(0.8, 0.84, k), 7.2), 40);
      const tn = wordAt(sh, "s2", /^ten/i, 0.4), nv = wordAt(sh, "s2", /^never/i, 0.7);
      // keepy-ups: the ball pops off his foot every 0.5 s
      const ph = (lt % 0.5) / 0.5, hop = 4 * ph * (1 - ph) * 0.55, kickK = ph < 0.18 ? 1 - ph / 0.18 : ph > 0.85 ? (ph - 0.85) / 0.15 : 0;
      P(blazeHi, { pos: p, dir: -1, expr: lt > nv ? "smug" : "grin", walk: 0.25, amt: 0.9 * kickK, armA: [0.9, 1.4], armB: lt > tn ? [2.6 + Math.sin(lt * 7) * 0.08, 0.25] : [0.6, 0.4], look: [-0.2, 0.3] });
      showBall(null, 0, { pos: p.clone().add(V(-0.3, BR + 0.06 + hop, 0.05)) });
      kit.sparkle(head(blazeHi), lt, sm(tn - 0.1, tn + 0.3, lt), 200);
      at2("No.10", W / 2, H * 0.15, (lt - tn) / 0.5, "#ffd23f", 150);
      if (lt > nv - 0.1) at2("NEVER MISSES", W / 2, H * 0.235, (lt - nv) / 0.5, "#ffffff", 96);
      return R0({ post: dofTo(head(blazeHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 6. Lulu. Seven years old. Gloves way too big. (in the middle of the huge goal, low from in front; she claps the gloves)
    lulu(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.focus(V(0, 0, 0), 5); G.cheer(lt, 0.4, { L: 0.2, R: 1 });
      aimC(cam, V(lerp(0.55, 0.35, k), 0.42, lerp(3.4, 3.0, k)), V(0, lerp(0.78, 0.72, k), 0), 52);
      const sv = wordAt(sh, "s3", /^seven/i, 0.3), gl = wordAt(sh, "s3", /^gloves/i, 0.65);
      const clap = lt > gl ? Math.abs(Math.sin((lt - gl) * 9)) : 0;
      keeper("L", null, 0, { hi: true, still: true, expr: lt > gl ? "grin" : "smile", armA: lt > gl ? [lerp(1.0, 1.35, clap), 1.25] : lt > sv && lt < sv + 0.8 ? [2.6, 0.3] : [1.2, 0.5], armB: lt > gl ? [lerp(1.0, 1.35, clap), 1.25] : [1.2, 0.5], extra: { bounce: lt > sv && lt < sv + 0.8 ? Math.abs(Math.sin((lt - sv) * 8)) * 0.04 : 0 } });
      showBall(null, 0, { ball: false });
      if (lt > sv) at2("AGE 7", W / 2, H * 0.16, (lt - sv) / 0.5, P2C, 140);
      if (lt > gl - 0.1) at2("GLOVES: WAY TOO BIG", W / 2, H * 0.24, (lt - gl) / 0.5, "#ffffff", 76);
      return R0({ post: dofTo(head(luluHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 7. Two players. Five kicks each. (face to face at the spot; the scoreboard drops in with five empty dots each)
    rules(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.focus(V(0, 0, SPOT), 5); G.cheer(lt, 0.6);
      aimC(cam, V(lerp(-0.15, 0.1, k), 0.8, lerp(10.0, 9.7, k)), V(0, 0.66, SPOT), 44);
      const w2 = wordAt(sh, "s4", /^two/i, 0.1), w5 = wordAt(sh, "s4", /^five/i, 0.6);
      P(blazeHi, { pos: V(0.42, 0, SPOT), dir: -1, expr: "smug", armA: [0.6, 1.6], armB: [0.6, 1.6], look: [0, -0.4] });
      keeper("L", null, 0, { hi: true, still: true, z: SPOT + 0.02, x0: -0.42, expr: "determined", look: [0.2, 0.5] });
      showBall(null, 0); hud(SB.start, sm(w2 - 0.1, w2 + 0.25, lt), { y: lerp(-200, 60, eo((lt - w2 + 0.1) / 0.35)) });
      if (lt > w2) at2("2 PLAYERS", W / 2, H * 0.21, (lt - w2) / 0.4, "#ffffff", 110);
      if (lt > w5 - 0.1) at2("5 KICKS EACH", W / 2, H * 0.285, (lt - w5) / 0.4, "#ffd23f", 100);
      return R0({ capY: H * 0.82 });
    },

    // 8. Swipe at the goal. Where you let go is where it goes. (Blaze, the game's view from behind the spot: the swipe
    // drawn to the top corner, let go on "go", the ball flies right there: GOAL)
    swipe(lt, sh) {
      const cam = use(G), D = sh.dur, k = K.k1, go = wordAt(sh, "s5", /^go$/i, 0.6) + 0.05, sw0 = wordAt(sh, "s5", /^swipe/i, 0.05), u = tmap([[go, 0], [go + k.T / 0.55, k.T], [go + k.T / 0.55 + 1, k.T + 0.9]])(lt);
      G.focus(V(0, 0, 3), 9); gameCam(cam, ease(clamp(lt / D))); hand(cam, 0.01, lt);
      const b = showBall(k, u); netAt(k, u); kicker("B", u, { run: 0.6 }); keeper("L", k, u, { t: lt });
      const r = res(k, u); G.cheer(lt, r > 0 ? 1 : 0.4, { L: 1, R: r > 0 ? 0 : 0.4 });
      const from = kit.toScreen(V(0, BR, SPOT)), to = kit.toScreen(goalW(k.tx, k.ty));
      swipe(from, to, sm(sw0 + 0.1, go, lt), 0, { ring: lt > go - 0.6 ? to : null, fade: 1 - sm(go + 0.3, go + 0.6, lt) });
      if (lt > go - 0.55) label(goalW(k.tx, k.ty), "LET GO HERE", (lt - go + 0.55) / 0.4 * (1 - sm(go + 0.3, go + 0.5, lt)), "#ffd23f", 62, 120, -110);
      banner("GOAL!", "#ffd23f", r, H * 0.33, 150, 1.8);
      hud(r > 0.05 ? SB.k1 : SB.start, 1, { pop: [0, 0, r * 3] });
      return R0({ capY: H * 0.84 });
    },

    // 9-10. Lulu swiped as fast as she could. / Faster is harder... and wilder. Way over! (her first kick: a long, fast
    // swipe at the bottom corner; the ball rockets off with the game's yellow trail and flies high over into the crowd)
    power(lt, sh) {
      const cam = use(G), D = sh.dur, k = K.k2, rel = sh.L("s7") + 0.02, ww = wordAt(sh, "s7", /^wilder/i, 0.6), wo = wordAt(sh, "s7", /^over/i, 0.9), wh = wordAt(sh, "s7", /^harder/i, 0.4);
      const u = tmap([[rel, 0], [ww, k.T], [ww + 1.2, k.T + 0.55]])(lt); G.focus(V(0, 0, 3), 10);
      const kk = ease(clamp(lt / D)); gameCam(cam, kk); if (u > k.T) { cam.lookAt(V(0, lerp(0.82, 1.5, sm(k.T, k.T + 0.4, u)), 0)); } if (u > 0 && u < 0.2) shake(cam, 0.02, lt);
      showBall(k, u, { n: 40, dt: 0.008, afterTrail: true }); netAt(null); kicker("L", u, { run: 0.7 }); keeper("B", k, u, { t: lt, expr: u > k.T ? "laugh" : "smug" });
      const r = res(k, u); G.cheer(lt, r > 0 ? 0.9 : 0.4, { L: 1, R: 0.3 });
      const from = kit.toScreen(V(0, BR, SPOT)), aimP = goalW(2.4, 1.0), to = kit.toScreen(aimP);
      swipe([from[0], from[1]], [to[0] + 60, to[1] - 40], sm(rel - 0.28, rel, lt), -30, { ring: lt > rel - 0.3 ? to : null, fade: 1 - sm(rel + 0.2, rel + 0.5, lt), tail: 0.6 });
      speedLines(sm(rel, rel + 0.1, lt) * (1 - sm(ww - 0.2, ww + 0.2, lt)), lt, W / 2, H * 0.5);
      if (lt > wh - 0.1) label(G.ball.position.clone(), "HARDER", (lt - wh) / 0.4 * (1 - sm(ww - 0.15, ww, lt)), "#ffd23f", 80, 0, -110);
      if (lt > ww - 0.1) label(G.ball.position.clone(), "WILDER", (lt - ww) / 0.4, "#ff9f43", 84, 0, -120);
      banner("OVER!", "#ff4d5a", lt - wo + 0.05, H * 0.33, 160, 2.0);
      hud(lt > wo - 0.1 ? SB.k2 : SB.k1, 1, { pop: [1, 0, (lt - wo + 0.1) * 3] });
      return R0({ capY: H * 0.84 });
    },

    // 11. So she bent her swipe, and the ball curled in! (from high behind her: the bent swipe, Blaze dives the way it
    // starts, the ball bends the other way into the corner)
    curl(lt, sh) {
      const cam = use(G), D = sh.dur, k = K.k3, bw = wordAt(sh, "s8", /^bent/i, 0.2), rel = wordAt(sh, "s8", /^ball/i, 0.55) - 0.05, wi = wordAt(sh, "s8", /^in/i, 0.9);
      const u = tmap([[rel, 0], [wi, k.T], [wi + 1, k.T + 0.7]])(lt); G.focus(V(0, 0, 3), 9);
      const kk = ease(clamp(lt / D)); aimC(cam, V(lerp(0.9, 0.5, kk), lerp(3.4, 3.1, kk), lerp(11.6, 11.0, kk)), V(0, 0.35, lerp(2.0, 1.6, kk)), 46);
      showBall(k, u, { n: 70, dt: 0.01, bright: 1.6 }); netAt(k, u); kicker("L", u, { run: 0.6 }); keeper("B", k, u, { t: lt, expr: u > k.T ? "shock" : "smug" });
      const r = res(k, u); G.cheer(lt, r > 0 ? 1 : 0.4, { L: r > 0 ? 0 : 0.4, R: 1 });
      const from = kit.toScreen(V(0, BR, SPOT)), to = kit.toScreen(goalW(k.tx, k.ty));
      swipe(from, to, sm(bw - 0.1, rel, lt), 120, { fade: 1 - sm(rel + 0.2, rel + 0.5, lt) });
      if (lt > bw) label(V(0, 0.4, 4.6), "BENT SWIPE", (lt - bw) / 0.4 * (1 - sm(rel + 0.1, rel + 0.3, lt)), "#ffffff", 64, -140, -40);
      const wc = wordAt(sh, "s8", /^curled/i, 0.7); if (lt > wc - 0.1) label(k.g2w(k.gAt(0.55)), "CURL!", (lt - wc) / 0.4, "#ffd23f", 96, -60, -120);
      banner("GOAL!", "#ffd23f", r, H * 0.34, 150, 1.6);
      hud(r > 0.05 ? SB.k3 : SB.k2, 1, { pop: [1, 1, r * 3] });
      return R0({ capY: H * 0.84 });
    },

    // 12. Blaze always dived the moment she kicked. (two kicks side on: the strike and Blaze already flying, each time
    // EARLY!; then Lulu's light goes on)
    early(lt, sh) {
      const cam = use(G), D = sh.dur, half = D * 0.42, seg = lt < half ? 0 : lt < half * 2 ? 1 : 2, l = seg === 0 ? lt : seg === 1 ? lt - half : lt - half * 2;
      G.focus(V(0, 0, 3), 9); G.cheer(lt, 0.4);
      if (seg < 2) { const k = seg ? K.k4 : K.k3, u = lerp(-0.35, 0.22, clamp(l / (half * 0.75)));
        aimC(cam, V(seg ? -3.6 : 3.6, 1.25, 8.6), V(seg ? 0.5 : -0.5, 0.55, 2.4), 48); const wk = whip(cam, l, seg ? -1 : 1); whipDraw(wk);
        showBall(k, u); netAt(null); kicker("L", u, { run: 0.6 }); keeper("B", k, u, { t: lt, expr: "smug", hi: true });
        if (u > 0) label(head(blazeHi).add(V(0, 0.4, 0)), "EARLY!", (u - 0.02) / 0.15, "#ff4d5a", 96, 0, -40);
        if (u > -0.02) label(V(0, 0.3, SPOT), "KICK", (u + 0.02) / 0.15, "#ffffff", 64, 0, 90);
        hud(seg ? SB.k4 : SB.k3, 0.95); }
      else { const p = V(0, 0, SPOT + 0.25); aimC(cam, V(0.4, 0.76, SPOT + 2.5), V(0, 0.66, SPOT + 0.2), 42);
        showBall(null, 0, { pos: V(0.18, BR, SPOT) }); P(luluHi, { pos: p, dir: 1, expr: "grin", look: [-0.3, 0.2], armA: [0.4, 0.3], armB: [2.2, 1.6] });
        kit.bulb(head(luluHi).add(V(0.05, 0.42, 0)), (l - 0.1) / 0.5); hud(SB.k4, 0.95); }
      return R0({ capY: H * 0.84, post: seg === 2 ? dofTo(head(luluHi), 0.0008, 0.007) : {} });
    },

    // 13-14. Her turn in goal. Tap where to dive. / Watch the ball, not the kicker. Saved! (from behind her in the net:
    // Blaze runs up, strikes; she taps on the ball going low right: the green ring; slow motion; the glove gets there)
    save(lt, sh) {
      const cam = use(G), D = sh.dur, k = K.k5, ts = sh.L("s11") + 0.15, sv = wordAt(sh, "s11", /^saved/i, 0.9), u = tmap([[ts - 1, -1], [ts, 0], [sv, k.T], [sv + 1, k.T + 0.5]])(lt);
      G.focus(V(0, 0, 3), 9); const kk = ease(clamp(lt / D)); const pan = sm(k.dive.at - 0.15, k.T + 0.05, u); aimC(cam, V(lerp(0.1, 0.75, pan), lerp(1.2, 1.05, pan), lerp(-3.2, -3.0, kk)), V(lerp(0.2, 1.45, pan), lerp(0.55, 0.5, pan), 5), 50); if (u > k.T && u < k.T + 0.3) shake(cam, 0.015, lt);
      showBall(k, u, { n: 30, dt: 0.01, afterTrail: true }); netAt(null); kicker("B", u, { run: 0.9, back: false }); const kp = keeper("L", k, u, { t: lt, back: true, hi: true });
      const r = res(k, u); G.cheer(lt, r > 0 ? 1 : 0.4, { L: r > 0 ? 0 : 0.5, R: r > 0 ? 1 : 0.4 });
      const tp = goalW(k.dive.x, k.dive.y), tw = wordAt(sh, "s10", /^tap/i, 0.5);
      diveRing(tp, lt > tw - 0.1 && u < k.dive.at + 0.3 ? (lt - tw + 0.1) / 0.4 : 0, u >= k.dive.at ? u - k.dive.at : -1);
      if (lt > tw - 0.1 && u < k.dive.at) label(tp, "TAP TO DIVE", (lt - tw + 0.1) / 0.4, P2C, 64, 0, -120);
      const wb = wordAt(sh, "s11", /^ball/i, 0.3); if (lt > wb - 0.1 && r < 0) label(G.ball.position.clone(), "WATCH THE BALL", (lt - wb + 0.1) / 0.4, "#ffffff", 60, 0, -120);
      if (r > -0.02) { flash(0.35 * (1 - r / 0.25)); kit.burst(G.ball.position.clone(), r / 0.5, 60, "#ffd23f"); }
      banner("SAVED!", "#ffd23f", r, H * 0.33, 150, 1.6);
      hud(r > 0.05 ? SB.k5 : SB.k5a, 1, { pop: [0, 3, r * 3] });
      return R0({ capY: H * 0.84 });
    },

    // 15. Four all. Sudden death! (the big screen: four ticks each, then SUDDEN DEATH and a sixth dot; the stadium roars)
    board(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), sd = wordAt(sh, "s12", /^sudden/i, 0.6), b = G.board.position.clone(); G.focus(V(-4, 0, -6), 18); G.cheer(lt, 1);
      aimC(cam, V(lerp(-3.2, -4.2, k), lerp(2.4, 3.0, k), lerp(8, 6.5, k)), b.clone().add(V(0, lerp(-1.2, -0.6, k), 0)), 44);
      G.board.userData.set({ rows: [["BLAZE", P1C, [1, 1, 1, 0, 1]], ["LULU", P2C, [0, 1, 1, 1, 1]]] });
      showBall(null, 0, { pos: V(0, BR, SPOT) }); keeper("L", null, 0, { t: lt });
      at2("4 - 4", W / 2, H * 0.16, (lt - 0.05) / 0.4, "#ffffff", 170);
      if (lt > sd - 0.1) banner("SUDDEN DEATH!", "#ff4d5a", lt - sd, H * 0.25, 108, 3);
      return R0({ capY: H * 0.84 });
    },

    // 16-17. Blaze went full power... / Off the bar! (the game's view: his biggest swipe; the yellow trail; it smacks the
    // crossbar, sparks, the frame shakes, BAR!)
    sd(lt, sh) {
      const cam = use(G), D = sh.dur, k = K.k6, rel = sh.L("s14") - 0.35, wb = wordAt(sh, "s14", /^bar/i, 0.6), u = tmap([[rel, 0], [wb, k.T], [wb + 1, k.T + 0.6]])(lt);
      G.focus(V(0, 0, 3), 9); gameCam(cam, ease(clamp(lt / D)), { fov: 44 }); const r = res(k, u); if (r > 0 && r < 0.4) shake(cam, 0.05 * (1 - r / 0.4), lt);
      showBall(k, u, { n: 40, dt: 0.008 }); netAt(null); barSparks(k, u); kicker("B", u, { run: 0.8 }); keeper("L", k, u, { t: lt });
      G.cheer(lt, r > 0 ? 1 : 0.5, { L: r > 0 ? 0 : 0.6, R: r > 0 ? 1 : 0.3 });
      const from = kit.toScreen(V(0, BR, SPOT)), to = kit.toScreen(goalW(k.tx, k.ty));
      swipe(from, [to[0] - 40, to[1] - 120], sm(rel - 0.3, rel, lt), 20, { fade: 1 - sm(rel + 0.2, rel + 0.5, lt), tail: 0.55 });
      const fp = wordAt(sh, "s13", /^full/i, 0.5); if (lt > fp - 0.1 && r < 0) at2("FULL POWER", W / 2, H * 0.24, (lt - fp + 0.1) / 0.4, "#ff9f43", 110);
      speedLines(sm(rel, rel + 0.1, lt) * (1 - sm(wb - 0.1, wb + 0.2, lt)), lt);
      if (r > 0) { flash(0.4 * (1 - r / 0.2)); }
      banner("BAR!", "#ff4d5a", r, H * 0.33, 170, 1.8);
      hud(r > 0.05 ? SB.k6 : SB.four, 1, { pop: [0, 5, r * 3] });
      return R0({ capY: H * 0.84 });
    },

    // 18. Lulu, to win it. Blaze is already leaning. (close on her at the spot; then past her to Blaze, leaning way over
    // to one side, grinning: he's going to dive early again)
    setup(lt, sh) {
      const cam = use(G), D = sh.dur, bl = wordAt(sh, "s15", /^blaze/i, 0.45) - 0.1, seg = lt < bl ? 0 : 1, l = seg ? lt - bl : lt; G.focus(V(0, 0, 3), 9); G.cheer(lt, 0.6);
      showBall(null, 0); netAt(null);
      if (!seg) { const kk = ease(clamp(l / bl)); aimC(cam, V(lerp(0.95, 0.85, kk), 0.68, lerp(SPOT + 2.7, SPOT + 2.45, kk)), V(-0.15, 0.58, SPOT + 0.3), 42);
        P(luluHi, { pos: V(-0.32, 0, SPOT + 0.42), dir: 1, expr: "determined", look: [0.3, 0.1], armA: [0.4, 0.3], armB: [0.4, 0.3] }); P(blaze, { pos: V(0, 0, KZ), dir: 1, expr: "smug" });
        banner("PLAYER 2 SHOOTS", "#ffffff", l - 0.1, H * 0.28, 78, 1.5); hud(SB.k7a, 1);
        return R0({ post: dofTo(head(luluHi), 0.0008, 0.007), capY: H * 0.84 }); }
      const kk = ease(clamp(l / (D - bl))); aimC(cam, V(lerp(0.75, 0.6, kk), 0.85, lerp(SPOT + 1.2, SPOT + 0.9, kk)), V(0.0, 0.6, 0), 28); const wk = whip(cam, l, 1); whipDraw(wk);
      const lean = sm(0.1, 0.6, l); P(blazeHi, { pos: V(lerp(0, -0.12, lean), 0, KZ), dir: -1, expr: "grin", roll: 0.34 * lean * xSign(V(0, 0.5, 0)), armA: [1.6, 0.4], armB: [1.1, 0.5], bounce: Math.abs(Math.sin(l * 7)) * 0.03 });
      P(lulu, { pos: V(-0.32, 0, SPOT + 0.42), dir: 1, back: true, expr: "determined" });
      const lw = wordAt(sh, "s15", /^leaning/i, 0.8); if (lt > lw - 0.15) label(head(blazeHi).add(V(0, 0.45, 0)), "LEANING...", (lt - lw + 0.15) / 0.4, "#ff9f43", 76, 0, -30);
      hud(SB.k7a, 1);
      return R0({ post: dofTo(head(blazeHi), 0.0007, 0.007), capY: H * 0.84 });
    },

    // 19. A slow little flick... a chip! (a short, slow swipe; then side on, in slow motion: Blaze flies to his corner as
    // she strikes, the ball floats up and over, right down the middle)
    slowmo(lt, sh) {
      const cam = use(G), D = sh.dur, k = K.k7, fl = wordAt(sh, "s16", /^flick/i, 0.45), rel = fl + 0.12, ch = wordAt(sh, "s16", /^chip/i, 0.85);
      const u = tmap([[rel, 0], [ch, k.T * 0.5], [D, k.T * 0.5 + (D - ch) * 0.22]])(lt); G.focus(V(0, 0, 3), 9); G.cheer(lt, 0.3);
      if (lt < rel) { const kk = ease(clamp(lt / rel)); aimC(cam, V(0.3, lerp(0.95, 0.85, kk), lerp(9.4, 9.0, kk)), V(0, 0.7, 0), 44);
        const from = kit.toScreen(V(0, BR, SPOT)), to = kit.toScreen(goalW(0.12, 1.45)); swipe(from, [lerp(from[0], to[0], 0.4), lerp(from[1], to[1], 0.4)], sm(fl - 0.55, fl + 0.05, lt), 0, {});
        if (lt > fl - 0.5) label(V(0.6, 0.3, SPOT - 0.8), "SLOW LITTLE FLICK", (lt - fl + 0.5) / 0.4, "#ffffff", 64, 0, 0); }
      else { const l = lt - rel, kk = ease(clamp(l / (D - rel))); aimC(cam, V(lerp(1.5, 1.35, kk), lerp(0.75, 0.85, kk), lerp(10.7, 10.3, kk)), V(lerp(-0.4, -0.3, kk), 0.72, 3.4), 50); const wk = whip(cam, l, -1); whipDraw(wk); }
      showBall(k, u, { n: 60, dt: 0.012, bright: 1.6 }); netAt(null); kicker("L", u, { chip: true, run: 0.6 }); keeper("B", k, u, { t: lt, hi: lt >= rel, expr: u > 0.05 ? "shock" : "smug" });
      if (lt > ch - 0.1) label(G.ball.position.clone(), "CHIP!", (lt - ch + 0.1) / 0.4, "#ffd23f", 110, 0, -130);
      hud(SB.k7a, 0.95);
      return R0({ capY: H * 0.84, fx: { vignette: lt > rel ? 0.32 : 0.2 } });
    },

    // 20. Right down the middle! (from behind the net: the ball drops in, the net bulges, Blaze flat in the far corner)
    goal(lt, sh) {
      const cam = use(G), D = sh.dur, k = K.k7, u = lerp(k.T * 0.62, k.T + 0.45, clamp(lt / (D * 0.9))), r = res(k, u); G.focus(V(0, 0, 1), 8);
      const kk = ease(clamp(lt / D)); aimC(cam, V(lerp(0.4, 0.55, kk), lerp(1.05, 1.15, kk), -2.9), V(0, 0.6, 3), 54); if (r > 0 && r < 0.3) shake(cam, 0.02, lt);
      showBall(k, u, { n: 40, dt: 0.012 }); netAt(k, u); kicker("L", 0.6, { expr: r > 0 ? "laugh" : "determined", extra: r > 0 ? { bounce: Math.abs(Math.sin(lt * 8)) * 0.1, armA: [2.7, 0.2], armB: [2.7, 0.2] } : {} }); keeper("B", k, u, { t: lt, expr: "shock" });
      G.cheer(lt, r > 0 ? 1.2 : 0.5, { L: 0.1, R: 1 });
      if (r > 0) { flash(0.5 * (1 - r / 0.25)); kit.confetti(r, sm(0, 0.2, r)); }
      banner("GOAL!", "#ffd23f", r, H * 0.3, 170, 2.5);
      hud(r > 0.05 ? SB.k7 : SB.k7a, 1, { pop: [1, 5, r * 3] });
      return R0({ capY: H * 0.84 });
    },

    // 21. Five, four. Lulu wins! (Lulu jumping, gloves in the air; the big screen behind: PLAYER 2 WINS, 4 - 5)
    results(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wn = wordAt(sh, "s18", /^wins/i, 0.7), p = V(-1.75, 0, 3.75); G.focus(V(-3, 0, -2), 16); G.cheer(lt, 1.2, { L: 0, R: 1 });
      aimC(cam, V(lerp(-1.2, -1.35, k), lerp(0.45, 0.5, k), lerp(6.3, 6.0, k)), V(-4.6, lerp(2.0, 2.15, k), -4), 58);
      G.board.userData.set({ big: "PLAYER 2 WINS", sub: "4 – 5", title: "PENALTY SHOOTOUT" });
      const jump = Math.max(0, Math.sin(lt * 7)) * 0.16;
      keeper("L", null, 0, { hi: true, still: true, x0: p.x, z: p.z, expr: "laugh", armA: [2.75, 0.15], armB: [2.75, 0.15], extra: { bounce: jump } });
      showBall(null, 0, { ball: false });
      kit.confetti(lt + 0.5, 1); if (lt > wn - 0.1) banner("PLAYER 2 WINS", "#ffd23f", lt - wn, H * 0.27, 96, 3);
      hud(SB.k7, 1, { tag: "4 - 5", tagC: "#3ddc84" });
      return R0({ capY: H * 0.86 });
    },

    // 22. Blaze dived so early, he's still in the net. (side on through the net: Blaze tangled in the corner, kicking,
    // purple and steaming)
    fume(lt, sh) {
      const cam = use(G), D = sh.dur, st = wordAt(sh, "s19", /^still/i, 0.5), k = ease(clamp(lt / D)); G.focus(V(-HW, 0, -0.5), 5); G.cheer(lt, 0.6, { L: 0, R: 1 });
      showBall(null, 0, { pos: V(0.2, BR, -DEPTH + 0.25) }); netAt(null);
      aimC(cam, V(-HW + lerp(1.25, 1.15, k), lerp(0.85, 0.8, k), lerp(3.2, 2.9, k)), V(-HW + 0.62, 0.5, -0.6), 40);
      const pos = V(-HW + 1.35, 0.3, -0.85), fum = sm(st - 0.2, st + 0.5, lt);
      P(blazeHi, { pos, dir: 1, roll: 1.2 * xSign(pos), expr: "angry", fume: fum, walk: lt * 2.5, amt: 1.2, armA: [2.4 + Math.sin(lt * 9) * 0.3, 0.6], armB: [2.6 + Math.sin(lt * 11) * 0.3, 0.5], look: [0.4, 0.2] });
      return R0({ post: dofTo(pos.clone().add(V(0, 0.4, 0)), 0.0008, 0.008), capY: H * 0.82 });
    },
  };
  const XF = { title: 0.3 };
  const reset = (t) => { tick(t); G.gloves.forEach((g) => (g.visible = false)); G.sparks.clear(); G.sparks.done(); G.trail.clear(); G.trail.done(); G.ball.visible = true; G.net.bulge(0, 0, 0); G.cheer(t, 0.3); };
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { reset(t); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "SWIPE. CURL. DIVE.", chips: [["PENALTY SHOOTOUT", "#ffd23f"]], tFree: a.t + 0.05, genres: [wt(a, /^penalty/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
