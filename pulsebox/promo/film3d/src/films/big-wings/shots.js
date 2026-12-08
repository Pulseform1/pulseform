// BIG WINGS. Sky Derby: build a glider in forty-five seconds, then race it down a mountain. Rex (shades, swagger) bolts on
// eight wings and a balloon: more wings, more lift. June builds a tiny one with a nose cone and two tail fins, and Rex laughs
// his sunglasses off. Off the gate, his huge wings ride an updraft higher than anyone... but high isn't fast. Every wing that
// lifts also drags, the balloon drags like six wings, and drag grows with speed squared: Rex hits his top speed and sticks
// there. June's nose cone cuts the drag, her fins hold her steady, and she keeps speeding up, through the rings, while finless
// Rex wobbles all over the sky. June wins; Rex is eighth out of eight, goes purple and steams.
// Every glider flies a real Sky Derby race: the game's own flight code (sky-derby.js, seed 1) run headless, the eight tracks
// exported to race.json and played back here on the same course (skyderby.js).
import * as THREE from "three";
import RACE from "./race.json";
import { createSkyDerby, makeDerbyGlider, VX } from "../../sets/skyderby.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const ei = (k) => Math.pow(clamp(k), 2.2);

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const JUNES = { ...BIG, h: 1.0, headR: 0.28, bw: 0.42, bh: 0.38, top: "#ff8a3a", bottom: "#2a3a5a", split: 0.36, pattern: "hoodie", patC: "#ffd23f", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "flyhelm", hatC: "#3ec5ff", band: "#ffffff", hair: "pigtails", hairC: "#6a3a22", freckles: true, brows: "#4a2a1a" };
const REXS = { ...BIG, h: 1.42, headR: 0.3, bw: 0.56, bh: 0.6, top: "#2a2440", bottom: "#3a3a4a", split: 0.3, pattern: "tee", patC: "#ffb300", shirt: "#ffb300", belt: "#1a1020",
  hat: "none", hair: "spiky", hairC: "#2a2222", brows: "#1a1414", shades: "#3a3050" };
const COL = ["#ffb300", "#3ec5ff", "#ff4d6d", "#2fd06a", "#a05aff", "#ff8a2a", "#ff7ad9", "#5a6aff"];
const NAMES = ["REX", "JUNE", "MILO", "PRIYA", "OTTO", "KAI", "ZARA", "BEA"];
const CLOTH = ["#3ec5ff", "#ff5a8a", "#5cf28a", "#ffd23f", "#c77dff", "#ff8a3a", "#2a5a9a", "#e8e8f0", "#c8323a", "#2ab8b0", "#8a6aa8", "#4a7a3a"];
const BOT = (i) => ({ ...BIG, h: 1.12 + (i % 3) * 0.08, headR: 0.28, bw: 0.46, bh: 0.5, top: CLOTH[(i * 5 + 2) % 12], bottom: ["#2a3a5a", "#3a3a4a", "#5a4a3a"][i % 3], split: 0.3,
  pattern: ["tee", "hoodie", "stripes", "tee", "hoodie", "stripes"][i % 6], patC: "#f4f0e6", shirt: "#f2f0ea", belt: "#2a2020", hat: "flyhelm", hatC: COL[i + 2], band: "#ffffff",
  hair: ["tuft", "bangs", "ponytail", "curly", "bun", "sides"][i % 6], hairC: ["#2a2222", "#5a3a22", "#c8a050", "#3a2a22", "#1a1a2a", "#6a3a22"][i % 6], brows: "#2a2222" });
const FOLK = (i) => ({ ...BIG, h: 1.16 + (i % 3) * 0.07, headR: 0.27, bw: 0.48 + (i % 2) * 0.06, bh: 0.6, top: CLOTH[i % CLOTH.length], bottom: ["#2a3a5a", "#3a3a4a", "#5a4a3a", "#2a2a30"][i % 4], split: 0.3,
  pattern: ["tee", "hoodie", "tie", "stripes", "plaid", "tee", "cardigan", "hoodie", "tie", "tee", "stripes", "buttons"][i % 12], patC: "#f4f0e6", shirt: "#f2f0ea", belt: "#2a2020",
  hat: ["none", "cap", "none", "boater", "none", "none", "cap", "none", "bowler", "none", "headband", "none"][i % 12], hatC: ["#000", "#3a6ab8", "#000", "#e6cf8a", "#000", "#000", "#c8323a", "#000", "#2a2a30", "#000", "#ffd23f", "#000"][i % 12], band: "#8a2a2e",
  hair: ["tuft", "sides", "bangs", "none", "curly", "ponytail", "sides", "long", "none", "spiky", "bun", "tuft"][i % 12], hairC: ["#2a2222", "#5a3a22", "#1a1a2a", "#000", "#3a2a22", "#c8a050", "#2a2222", "#6a3a22", "#000", "#2a2222", "#1a1a2a", "#c84a2a"][i % 12],
  mustache: [null, null, null, "#3a2a22", null, null, null, null, "#2a2222", null, null, null][i % 12], brows: "#2a2222", glasses: i % 5 === 3 ? "#2a2222" : null });

export async function makeShots(renderer, tl) {
  const G = await createSkyDerby(RACE);
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { reachA: 1, reachB: 1, fume: 0, shadesOff: false, sweat: 0, laughTears: 0, ...o });   // (the rig keeps these between shots: reset them)
  const CO = G.CO, L = CO.L, laneX = CO.laneX;
  const june = mk(JUNES, { res: 1.6 }), juneHi = mk(JUNES, { res: 3 }), rex = mk(REXS, { res: 1.6 }), rexHi = mk(REXS, { res: 3.2 });
  const bots = Array.from({ length: 6 }, (_, i) => mk(BOT(i), { res: 1.1 }));
  const folk = Array.from({ length: 12 }, (_, i) => mk(FOLK(i), { res: 1.1 }));
  const pilotOf = (p, hi = false) => (p === 0 ? (hi ? rexHi : rex) : p === 1 ? (hi ? juneHi : june) : bots[p - 2]);

  // the gliders: the eight race designs, plus Rex's and June's build stages for the pit shots
  const add = (g) => { G.scene.add(g); g.visible = false; celShade({ scene: g }); return g; };
  const CELL = 0.85, gl = RACE.designs.map((d, p) => add(makeDerbyGlider(d, { color: COL[p], cell: CELL })));
  const pick = (d, keys) => Object.fromEntries(keys.map((k) => [k, d[k]]));
  const MEGA = RACE.designs[0], SLIM = RACE.designs[1];
  const rexStages = [[], ["4,1", "4,3"], ["4,1", "4,3", "3,1", "3,3"], ["4,1", "4,3", "3,1", "3,3", "5,1", "5,3"], ["4,1", "4,3", "3,1", "3,3", "5,1", "5,3", "4,0", "4,4"], Object.keys(MEGA)]
    .map((ks) => add(makeDerbyGlider(pick(MEGA, ks), { color: COL[0], cell: CELL })));
  const juneStages = [["4,1", "4,3", "3,1", "3,3", "3,2"], ["4,1", "4,3", "3,1", "3,3", "3,2", "5,2"], Object.keys(SLIM)].map((ks) => add(makeDerbyGlider(pick(SLIM, ks), { color: COL[1], cell: CELL })));
  const allG = [...gl, ...rexStages, ...juneStages];
  G.benches.forEach((b) => b.scale.set(1, 0.72, 1)); G.board.scale.setScalar(0.6);   // the results board at people size   // the benches at kid height
  kit.onReset(() => { allG.forEach((g) => { g.visible = false; g.scale.setScalar(1); g.userData.balloons.forEach((b) => b.scale.setScalar(1)); }); G.setClock(45); G.clockBoard.visible = true; });

  // ------------------------------------------------------------------ the race playback
  const N = 8, LANE = [4.5, 0, -5.5, 8.5, -9.5, 12, -13, 15.5], STAB = RACE.results.map((r) => r.stab);
  const SLOT = [[2.2, 0], [-2.2, 0], [-6.4, 0], [6.4, 0], [-6.4, 1], [6.4, 1], [-2.2, 1], [2.2, 1]];
  const deckY = G.gate.position.y + 0.3, gateZ = G.gate.position.z;
  const rs = (p, rt) => { const tr = RACE.tr[p], f = clamp(rt / RACE.dt, 0, tr.length - 1.001), i = Math.floor(f), u = f - i, a = tr[i], b = tr[i + 1];
    return { x: lerp(a[0], b[0], u), y: lerp(a[1], b[1], u), th: lerp(a[2], b[2], u), stall: a[3], boost: a[4], sp: lerp(a[5], b[5], u), crash: a[6] || b[6] }; };
  const slotPos = (p) => V(SLOT[p][0], deckY + 0.45, gateZ + 2.5 - SLOT[p][1] * 4.6);
  const trajPos = (p, rt) => { const s = rs(p, rt), X = laneX(s.x) + LANE[p], Z = CO.Zs(s.x); let Y = CO.alt(s.y);
    const gnd = CO.H(X, Z); Y = lerp(Y, gnd + 3.6, sm(L - 520, L - 40, s.x));   // in through the finish arch, under the banner
    return V(X, Math.max(Y, gnd + 0.55), Z); };
  const racerPos = (p, rt) => { if (rt <= 0) return slotPos(p); const k = sm(0, 2.6, rt), off = slotPos(p).sub(trajPos(p, 0)); return trajPos(p, rt).add(off.multiplyScalar(1 - k)); };
  // pose a racer's glider at race time rt (nose down the valley, -z), the wobble and roll of an unsteady build
  const racer = (p, rt, o = {}) => { const g = gl[p], s = rs(p, Math.max(0, rt)), pos = racerPos(p, rt), th = clamp(s.th, -1.2, 1.2);
    const fly = sm(0.3, 1.4, rt), wob = (1 - STAB[p]) * (o.wob ?? 1);
    const pitch = (-Math.atan(VX * Math.tan(th)) * 0.75) * fly + (o.pitch || 0), roll = (wob * (0.55 * Math.sin(rt * 4.3 + p) + 0.25 * Math.sin(rt * 11.7 + p * 2))) * fly;
    g.visible = !(s.crash && rt > 2 && !o.showCrash); g.userData.pose(pos, pitch, (o.yaw || 0) + wob * 0.2 * Math.sin(rt * 3.1 + p) * fly, roll); return g; };
  // the pilot sitting in a glider's tub: placed after the camera is set (dir from which way the nose points on screen)
  const SIT = 0.26;
  const seat = (c, g, o = {}) => { if (!g.visible) return; const sp = g.userData.seatWorld(), nose = g.localToWorld(V(0, 0.18, -2)), [ax] = kit.toScreen(sp), [bx] = kit.toScreen(nose);
    return P(c, { pos: sp.add(V(0, -SIT + 0.02, 0)), sit: SIT, dir: Math.abs(bx - ax) < 25 ? (o.dir ?? 1) : bx > ax ? 1 : -1, armA: [1.55, 0.5], armB: [1.45, 0.45], expr: "determined", ...o }); };
  const seatAll = (rt, o = {}) => { for (let p = 0; p < N; p++) seat(pilotOf(p, o.hi === p), gl[p], { ...(o.who?.[p] || {}) }); };
  const raceAll = (rt, o = {}) => { for (let p = 0; p < N; p++) racer(p, rt, o.each?.(p) || {}); };

  // ------------------------------------------------------------------ 2D bits
  const fat = (g, x0, y0, x1, y1, w, col, head = 2.2) => { const dx = x1 - x0, dy = y1 - y0, L0 = Math.hypot(dx, dy); if (L0 < 4) return; const ux = dx / L0, uy = dy / L0, nx = -uy, ny = ux, hl = Math.min(L0 * 0.55, w * head);
    const bx = x1 - ux * hl, by = y1 - uy * hl; g.beginPath(); g.moveTo(x0 + nx * w * 0.5, y0 + ny * w * 0.5); g.lineTo(bx + nx * w * 0.5, by + ny * w * 0.5); g.lineTo(bx + nx * w * 1.15, by + ny * w * 1.15); g.lineTo(x1, y1);
    g.lineTo(bx - nx * w * 1.15, by - ny * w * 1.15); g.lineTo(bx - nx * w * 0.5, by - ny * w * 0.5); g.lineTo(x0 - nx * w * 0.5, y0 - ny * w * 0.5); g.closePath(); g.lineJoin = "round"; g.lineWidth = w * 0.42 + 4; g.strokeStyle = "#1d1b1f"; g.stroke(); g.fillStyle = col; g.fill(); };
  const arrow3 = (a, b, k, w, col) => kit.draw((g) => { if (k <= 0) return; const [x0, y0] = kit.toScreen(a), [x1, y1] = kit.toScreen(b), s = eo(k * 2.2); g.save(); g.globalAlpha = clamp(k * 5); fat(g, x0, y0, lerp(x0, x1, s), lerp(y0, y1, s), w, col); g.restore(); });
  const label = (p, text, k, col = "#ffffff", px = 70, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x + dx, y + dy, px * s, col, rot, clamp(k * 4)); });
  const tag = (text, k, y = H * 0.16, col = "#ffd23f") => k > 0 && kit.draw((g) => { const e = eo(k); g.save(); g.translate(W / 2 + (1 - e) * -W, y); g.rotate(-0.04);
    g.font = "400 64px 'Luckiest Guy', Nunito"; const w = g.measureText(text).width + 80; g.fillStyle = "#1d1b1f"; g.beginPath(); g.roundRect(-w / 2 - 8, -50, w + 16, 100, 26); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(-w / 2, -42, w, 84, 20); g.fill();
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1d1b1f"; g.fillText(text, 0, 6); g.restore(); });
  const rewind = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.fillStyle = "#ffffff"; g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  // the speed dial: a big drawn gauge (0..1), with an optional red TOP SPEED mark and a REX tick
  const gauge = (v, o = {}) => kit.draw((g) => { const a = o.a ?? 1; if (a <= 0) return; const cx = W / 2, cy = o.y ?? 430, R = 230; g.save(); g.globalAlpha = a; g.translate(cx, cy); g.scale(o.s ?? 1, o.s ?? 1); g.lineCap = "round";
    const ang = (u) => Math.PI * (1 + clamp(u, -0.02, 1.04));
    g.fillStyle = "#1d1b2a"; g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, R + 34, Math.PI, 0); g.lineTo(R + 34, 60); g.lineTo(-R - 34, 60); g.closePath(); g.fill(); g.stroke();
    g.lineWidth = 26; g.strokeStyle = "#3a3850"; g.beginPath(); g.arc(0, 0, R, Math.PI, 0); g.stroke();
    g.strokeStyle = o.col ?? "#7cf2ff"; g.beginPath(); g.arc(0, 0, R, Math.PI, ang(v)); g.stroke();
    g.lineWidth = 6; g.strokeStyle = "#ffffff"; for (let i = 0; i <= 10; i++) { const t = ang(i / 10); g.beginPath(); g.moveTo(Math.cos(t) * (R - 40), Math.sin(t) * (R - 40)); g.lineTo(Math.cos(t) * (R - 22), Math.sin(t) * (R - 22)); g.stroke(); }
    if (o.rexMark != null) { const t = ang(o.rexMark); g.lineWidth = 12; g.strokeStyle = "#ffb300"; g.beginPath(); g.moveTo(Math.cos(t) * (R - 50), Math.sin(t) * (R - 50)); g.lineTo(Math.cos(t) * (R + 30), Math.sin(t) * (R + 30)); g.stroke();
      kit.ink(g, "REX", Math.cos(t) * (R + 74), Math.sin(t) * (R + 74), 46, "#ffb300", 0, 1); }
    const t = ang(v) + (o.jit ?? 0); g.lineWidth = 22; g.strokeStyle = "#1d1b1f"; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t) * (R - 30), Math.sin(t) * (R - 30)); g.stroke();
    g.lineWidth = 12; g.strokeStyle = o.needle ?? "#ff4d6d"; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t) * (R - 30), Math.sin(t) * (R - 30)); g.stroke();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.fill(); g.lineWidth = 8; g.strokeStyle = "#1d1b1f"; g.stroke();
    kit.ink(g, o.title ?? "SPEED", 0, 10 - 0, 0, "#ffffff", 0, 0);
    g.font = "400 50px 'Luckiest Guy', Nunito"; g.textAlign = "center"; g.fillStyle = "#ffffff"; g.fillText(o.title ?? "SPEED", 0, 52);
    if (o.stamp > 0) kit.ink(g, o.stampText ?? "TOP SPEED!", 0, -R * 0.46, 76 * (0.7 + 0.3 * eo(o.stamp * 3)), "#ff4d6d", -0.08, clamp(o.stamp * 4));
    g.restore(); });
  // shades flying off a laughing face (drawn: two dark lenses on a bar, tumbling)
  const flyingShades = (p, k, side = 1) => kit.draw((g) => { if (k <= 0 || k >= 1) return; const [x0, y0] = kit.toScreen(p), x = x0 + side * k * 260, y = y0 - 420 * k + 900 * k * k;
    g.save(); g.translate(x, y); g.rotate(side * k * 9); g.lineJoin = "round"; g.fillStyle = "#3a3050"; g.strokeStyle = "#1d1b1f"; g.lineWidth = 9;
    for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 38, 0, 32, 23, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.ellipse(sd * 38 - 10, -8, 8, 5, -0.5, 0, TAU); g.fill(); g.fillStyle = "#3a3050"; }
    g.fillRect(-12, -6, 24, 8); g.restore(); });
  // the camera never goes into the hillside
  const aimS = (cam, pos, look, fov) => { const h = CO.H(pos.x, pos.z) + 1.4; if (pos.y < h) pos.y = h; aim(cam, pos, look, fov); };
  const FX = { grain: 0, vignette: 0.22 };
  const BRD = { camY: 3.0, lookY: 4.8 }, FUMEA = 1.75, JSIDE = 1;
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY });

  // ------------------------------------------------------------------ the pits
  const TENT = (i) => G.tents[i], BENCH = (i) => G.benches[i];
  const REXT = 2, JUNET = 1;
  const benchTop = (i, dx = 0, dz = 0) => { const b = BENCH(i); b.updateMatrixWorld(true); return b.localToWorld(V(dx, 0.98 + 0.02, dz)); };
  const benchYaw = (i) => TENT(i).rotation.y - Math.PI / 2;   // glider wingspan along the bench, nose out to the pit lane
  const onBench = (g, i, o = {}) => { g.visible = true; g.scale.setScalar(o.s ?? 0.46); g.userData.pose(benchTop(i, 0, 0).add(V(0, o.lift ?? 0.06, 0)), o.pitch ?? 0, benchYaw(i) + (o.yaw ?? 0), o.roll ?? 0); return g; };
  // where a builder stands: in front of the bench, on the pit-lane side
  const benchFront = (i, along = 0, out = 1.7) => { const t = TENT(i); t.updateMatrixWorld(true); const p = t.localToWorld(V(along, 0, 0.4 + out)); p.y = G.H(p.x, p.z); return p; };
  // a camera on a builder at a bench: in front of the tent (the pit lane), framing the bench top and their head
  const benchCam = (cam, i, c, k, o = {}) => { const bt = benchTop(i), mid = bt.clone().lerp(head(c), o.mix ?? 0.45), side = i < 4 ? 1 : -1, d = lerp(o.d0 ?? 4.6, o.d1 ?? 3.8, k);
    aimS(cam, mid.clone().add(V(side * d * 0.86, lerp(o.h0 ?? 0.9, o.h1 ?? 0.7, k), d * (o.sz ?? 0.5))), mid.clone().add(V(0, o.ly ?? 0, 0)), o.fov ?? 44); return bt; };
  const toward = (from, to) => (to.x - from.x) >= 0 ? 1 : -1;
  const crowdGate = (lt, f = () => ({})) => folk.forEach((c, i) => { const s = i % 2 ? 1 : -1, row = Math.floor(i / 2), p = G.sum(s * (12.5 + (row % 3) * 1.4), gateZ + 3 + row * 1.6 - (row % 2) * 0.8);
    P(c, { pos: p, dir: -s, expr: "happy", look: [0, 0.3], armA: [0.35, 0.3], armB: [0.35, 0.3], t: lt, ...f(i, p) }); });
  const cheerO = (lt, i) => ({ expr: "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.07, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });
  const laughO = (lt, i) => ({ expr: "laugh", laughTears: 0.5, bounce: Math.abs(Math.sin(lt * 11 + i)) * 0.04, armA: [0.6 + 0.2 * Math.sin(lt * 9 + i), 1.0], armB: [0.6, 1.0] });

  // the finish: the arch, the crowd along both sides, the landed racers
  const FINZ = CO.Zs(L), finAt = (x, dz = 0) => G.at(x, FINZ + dz);
  const crowdFinish = (lt, f = () => ({})) => folk.forEach((c, i) => { const s = i % 2 ? 1 : -1, row = Math.floor(i / 2), p = finAt(s * (15.5 + (row % 3) * 1.5), 6 - row * 2.2);
    P(c, { pos: p, dir: -s, expr: "happy", armA: [0.35, 0.3], armB: [0.35, 0.3], t: lt, ...f(i, p) }); });
  // the order they finished in (the real race times)
  const ORDER = RACE.results.map((r, p) => [p, r.time]).sort((a, b) => a[1] - b[1]);
  const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
  const ROWS = ORDER.map(([p, t]) => ({ name: NAMES[p], col: COL[p], time: fmt(t) }));

  const SH = {
    // 1. Eight wings. The biggest glider in the race. (cold open, golden hour: Rex's huge glider sweeping over us)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, rt = 55.2 + lt * 0.9; G.setMood("golden", { az: -2.0, el: 0.28 });
      const g = racer(0, rt, { wob: 0.5 }), p = g.position.clone(); G.focus(p, 40);
      for (const q of [3, 6]) racer(q, rt - 9);
      // low under the wing, the glider crossing the sun; then rising to his face
      const k = ease(clamp(lt / D)), c = p.clone().add(V(lerp(-5.5, -3.6, k), lerp(-4.2, -0.9, k), lerp(-7.5, -4.2, k)));
      aimS(cam, c, p.clone().add(V(0, lerp(1.2, 0.6, k), lerp(0, 0.4, k))), lerp(56, 44, k)); hand(cam, 0.05, lt);
      seat(rexHi, g, { expr: "smug", armA: [2.5, 0.3], armB: [1.45, 0.45] });
      const wc = wordAt(sh, "h1", /^eight/i, 0.05);
      MEGA && Object.keys(MEGA).filter((kk) => MEGA[kk] === "wing").forEach((kk, i) => { const [cx, cy] = kk.split(",").map(Number); const wp = g.localToWorld(V((cy - 2) * CELL, 0.3, -(cx - 4) * CELL));
        label(wp, String(i + 1), (lt - wc - 0.1 - i * 0.07) / 0.5 * clamp((wordAt(sh, "h1", /^the$/i, 0.4) - lt) / 0.2), "#ffd23f", 64); });
      return R0({ post: dofTo(p, 0.0002, 0.004), capY: H * 0.74 });
    },

    // 2. And it came dead last. (the finish: everyone landed long ago; Rex's huge glider wobbling in, the crowd gone quiet)
    hook2(lt, sh) {
      const cam = use(G), D = sh.dur, rt = 79.4 + lt * 0.9; G.setMood("golden", { az: -2.0, el: 0.28 }); G.focus(finAt(0), 40);
      const g = racer(0, rt, { wob: 1.6 }); raceAll(rt, { each: (p) => (p === 0 ? { wob: 1.6 } : {}) }); racer(0, rt, { wob: 1.6 });
      const cl = lt > D * 0.52;
      if (!cl) { const k = ease(clamp(lt / (D * 0.52))); aimS(cam, finAt(-8, -22).add(V(0, lerp(3.4, 3.8, k), 0)), g.position.clone().lerp(finAt(0, 0).add(V(0, 5, 0)), 0.3), 46); }
      else { const hp = g.userData.seatWorld(); aimS(cam, hp.clone().add(V(-1.4, 0.9, -3.4)), hp.clone().add(V(0, 0.75, 0)), 34); hand(cam, 0.02, lt); }
      for (let p = 1; p < N; p++) { const c = pilotOf(p), g2 = gl[p]; if (!g2.visible) continue; const sp = g2.userData.seatWorld(); P(c, { pos: G.at(sp.x + 1.6, sp.z + 0.5), dir: 1, ...(p === 1 ? { expr: "happy", armA: [2.6, 0.2], armB: [2.5, 0.2], bounce: Math.abs(Math.sin(lt * 9)) * 0.06 } : { expr: "smile" }) }); }
      seat(cl ? rexHi : rex, g, { expr: "grimace", sweat: 1, armA: [1.9 + Math.sin(lt * 9) * 0.3, 0.5], armB: [1.7 - Math.sin(lt * 8) * 0.3, 0.5] });
      crowdFinish(lt, (i) => ({ expr: i % 3 ? "surprised" : "grimace", look: [0, 0.5] }));
      if (cl) kit.sweat(head(rexHi).add(V(0.35, 0.15, 0)), lt, 1);
      return R0({ post: cl ? dofTo(head(rexHi), 0.0012, 0.009) : {}, capY: H * 0.72 });
    },

    // 3. So why do big wings lose? (the question; then the whole race rewinds back up the mountain to the morning)
    title(lt, sh) {
      const cam = use(G), D = sh.dur, rw = Math.max(D * 0.5, D - 1.0);
      const k = clamp((lt - rw) / (D - rw)), rt = lt < rw ? 57 : lerp(57, 0, ei(k));
      G.setMood(k < 0.5 ? "golden" : "day", k < 0.5 ? { az: -2.0, el: 0.16 } : {});
      raceAll(rt); const c = racerPos(1, rt).lerp(racerPos(0, rt), 0.5); G.focus(c, 120);
      aimS(cam, c.clone().add(V(70, 46, 60)), c.clone().add(V(0, -6, -12)), 44);
      if (lt < rw) kit.draw((g) => { const a = sm(0, 0.2, lt); g.save(); g.globalAlpha = a * 0.4; g.fillStyle = "#0a0820"; g.fillRect(0, 0, W, H); g.restore();
        kit.ink(g, "WHY DO", W / 2, 420, 120 * (0.8 + 0.2 * eo(lt * 3)), "#ffffff", -0.05, a); kit.ink(g, "BIG WINGS", W / 2, 570, 170 * (0.8 + 0.2 * eo(lt * 3 - 0.2)), "#ffd23f", -0.05, sm(0.1, 0.3, lt)); kit.ink(g, "LOSE?", W / 2, 740, 190 * (0.8 + 0.2 * eo(lt * 3 - 0.4)), "#ff5a8a", -0.05, sm(0.2, 0.4, lt)); });
      else { rewind(Math.sin(k * Math.PI) * 0.9 + 0.1, lt); kit.draw((g) => kit.ink(g, "◀◀ THIS MORNING", W / 2, 260, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18)))); }
      return R0({ fx: lt > rw ? { chroma: 0.35 } : {}, capY: H * 0.8 });
    },

    // 4. Sky Derby. Build a glider in forty-five seconds, then race it down a mountain.
    pits(lt, sh) {
      const cam = use(G), D = sh.dur, th = wordAt(sh, "s1", /^then/i, 0.6) - 0.1; G.setMood("day");
      if (lt < th) {   // the pit lane: eight striped tents, the BUILD TIME clock counting down, kids hammering
        G.focus(G.sum(0, 18), 40); G.setClock(45 - lt * 1.0);
        for (let i = 0; i < 8; i++) { const st = i === REXT ? rexStages[2] : i === JUNET ? juneStages[0] : null; if (st) onBench(st, i); }
        const builders = [[REXT, rex], [JUNET, june], [0, bots[0]], [3, bots[1]], [4, bots[2]], [5, bots[3]], [6, bots[4]], [7, bots[5]]];
        builders.forEach(([i, c], j) => { const p = benchFront(i, 0.9, i === REXT ? 3.4 : 1.7); P(c, { pos: p, dir: toward(p, benchTop(i)), expr: "determined", armA: [1.5 + Math.sin(lt * 10 + j) * 0.3, 0.4], armB: [1.2 + Math.cos(lt * 9 + j) * 0.3, 0.5] }); });
        // from the pit lane: Rex hammering in the foreground, the BUILD clock just beyond him at the end of the lane
        const k = ease(clamp(lt / th)), rf = benchFront(REXT, 0.9, 3.4), ck = G.clockBoard.position;
        aimS(cam, G.sum(lerp(-7.4, -7.9, k), lerp(17.5, 16.2, k)).add(V(0, 2.0, 0)), rf.clone().lerp(ck, 0.5).add(V(0, 2.4, 0)), 56);
        return R0({ capY: H * 0.7 });
      }
      // ...then race it down a mountain: from behind the start gate, the whole course falling away below
      G.focus(G.sum(0, gateZ - 30), 120); const l = lt - th, k = ease(clamp(l / (D - th)));
      for (let p = 0; p < N; p++) racer(p, 0); G.clockBoard.visible = false;
      aimS(cam, G.sum(0, gateZ + 14).add(V(lerp(-2, 1, k), lerp(12, 17, k), lerp(0, 5, k))), G.sum(0, gateZ - 110).add(V(0, lerp(-30, -50, k), 0)), lerp(46, 52, k));
      seatAll(0, { who: { 0: { expr: "smug" }, 1: { expr: "determined" } } });
      return R0({ capY: H * 0.72 });
    },

    // 5. Rex's plan: wings give lift, so more wings, more lift.
    rexbuild(lt, sh) {
      const cam = use(G), D = sh.dur; G.setMood("day"); G.focus(benchTop(REXT), 14); G.setClock(37 - lt);
      const ws = tl.lines.find((l) => l.id === "s2").words.filter((w) => /^(wings|more)/i.test(w.w)).map((w) => w.t - sh.t0);
      const stage = Math.min(4, 1 + ws.filter((t) => lt > t - 0.05).length - 0); onBench(rexStages[Math.max(1, Math.min(4, stage))], REXT);
      const rp = benchFront(REXT, -2.0, 1.2);
      P(rexHi, { pos: rp, dir: toward(rp, benchTop(REXT)), expr: lt < ws[0] ? "smug" : "grin", armA: [lerp(1.4, 2.5, Math.abs(Math.sin(lt * 5))), 0.4], armB: [0.6, 0.5], talk: 1, t: lt });
      ws.forEach((t, i) => { if (i > 0) label(benchTop(REXT, -1.4 + i * 0.7, 0).add(V(0, 0.8, 0)), "+LIFT", (lt - t) / 0.5, "#5cf28a", 62); });
      const k = ease(clamp(lt / D)), bt = benchCam(cam, REXT, rexHi, k, { d0: 5.0, d1: 4.3, mix: 0.4, h0: 1.5, h1: 1.3, ly: -0.2 });
      return R0({ post: dofTo(head(rexHi), 0.0012, 0.008), capY: H * 0.76 });
    },

    // 6. Eight of them. Plus a balloon.
    mega(lt, sh) {
      const cam = use(G), D = sh.dur, pb = wordAt(sh, "s3", /^balloon/i, 0.7) - 0.15; G.setMood("day"); G.focus(benchTop(REXT), 14); G.setClock(34 - lt);
      const full = lt > pb, g = onBench(full ? rexStages[5] : rexStages[4], REXT);
      if (full) g.userData.balloons.forEach((b) => b.scale.setScalar(eo(clamp((lt - pb) / 0.35)) * (1 + 0.12 * Math.sin((lt - pb) * 20) * Math.exp(-(lt - pb) * 4))));
      Object.keys(MEGA).filter((kk) => MEGA[kk] === "wing").forEach((kk, i) => { const [cx, cy] = kk.split(",").map(Number); const wp = g.localToWorld(V((cy - 2) * CELL, 0.4, -(cx - 4) * CELL)); label(wp, String(i + 1), (lt - 0.1 - i * 0.11) / 0.4, "#ffd23f", 58); });
      const rp = benchFront(REXT, -2.0, 1.2); P(rexHi, { pos: rp, dir: toward(rp, benchTop(REXT)), expr: full ? "laugh" : "grin", armA: [2.6, 0.3], armB: full ? [2.6, 0.3] : [0.6, 0.5], bounce: full ? Math.abs(Math.sin(lt * 9)) * 0.05 : 0 });
      const k = ease(clamp(lt / D)), bt = benchCam(cam, REXT, rexHi, k, { d0: 5.4, d1: 6.2, mix: 0.3, h0: 1.8, h1: 2.2, ly: 0.2, fov: 46 });
      if (full) label(g.userData.balloons[0].localToWorld(V(0, 2.2, 0)), "+1 BALLOON", (lt - pb - 0.1) / 0.5, "#ff7ad9", 64);
      return R0({ capY: H * 0.78 });
    },

    // 7. June built a tiny one, with a pointy nose and two tail fins.
    junebuild(lt, sh) {
      const cam = use(G), D = sh.dur, no = wordAt(sh, "s4", /^nose/i, 0.55), fi = wordAt(sh, "s4", /^fins/i, 0.85); G.setMood("day"); G.focus(benchTop(JUNET), 14); G.setClock(30 - lt);
      const g = onBench(lt < no - 0.15 ? juneStages[0] : lt < fi - 0.15 ? juneStages[1] : juneStages[2], JUNET);
      const jp = benchFront(JUNET, -1.9, 1.1); P(juneHi, { pos: jp, dir: toward(jp, benchTop(JUNET)), expr: "determined", armA: [1.6 + Math.sin(lt * 11) * 0.25, 0.4], armB: [1.3 + Math.cos(lt * 10) * 0.25, 0.5] });
      const noseP = g.localToWorld(V(0, 0.15, -CELL * 1.4)), finP = g.localToWorld(V(0, 0.5, CELL * 2.5));
      if (lt > no - 0.15) { kit.sparkle(noseP, lt, sm(no - 0.15, no + 0.2, lt) * (1 - sm(no + 0.8, no + 1.2, lt)), 90); label(noseP, "NOSE CONE", (lt - no) / 0.5, "#ffd23f", 56, 0, -110); }
      if (lt > fi - 0.15) { kit.sparkle(finP, lt, sm(fi - 0.15, fi + 0.2, lt), 90); label(finP, "TAIL FINS", (lt - fi) / 0.5, "#ff6a4a", 56, 0, -110); }
      const k = ease(clamp(lt / D)), bt = benchCam(cam, JUNET, juneHi, k, { d0: 4.0, d1: 3.4, mix: 0.3, h0: 1.4, h1: 1.2, ly: -0.15, fov: 42 });
      return R0({ post: dofTo(bt, 0.001, 0.008), capY: H * 0.78 });
    },

    // 8. Rex laughed so hard his sunglasses fell off.
    laugh(lt, sh) {
      const cam = use(G), D = sh.dur, la = wordAt(sh, "s5", /^laughed/i, 0.3), off = wordAt(sh, "s5", /^sunglasses/i, 0.6); G.setMood("day"); G.focus(benchTop(JUNET), 16); G.setClock(24 - lt);
      onBench(juneStages[2], JUNET); const jp = benchFront(JUNET, -0.9, 1.45), rp = benchFront(JUNET, -2.6, 2.0);
      P(june, { pos: jp, dir: toward(jp, rp), expr: lt > la ? "frown" : "neutral", armA: [0.4, 0.3], armB: [0.4, 0.3] });
      const fell = lt > off; P(rexHi, { pos: rp, dir: toward(rp, jp), expr: lt > la - 0.2 ? "laugh" : "smug", laughTears: lt > la ? 0.8 : 0, shadesOff: fell, bounce: lt > la - 0.2 ? Math.abs(Math.sin(lt * 14)) * 0.05 : 0,
        tilt: lt > la ? Math.sin(lt * 13) * 0.06 - 0.12 : 0, armA: [0.7, 1.3], armB: [1.8 + Math.sin(lt * 14) * 0.2, 0.2] });
      const hp = head(rexHi); flyingShades(hp.clone().add(V(0, 0.05, 0)), (lt - off) / 0.9, -1);
      folk.slice(0, 5).forEach((c, i) => { const p = benchFront(JUNET, -3.2 - i * 0.9, 3.4 + (i % 2) * 1.1); P(c, { pos: p, dir: 1, ...(lt > la ? laughO(lt, i) : { expr: "smile" }) }); });
      const k = ease(clamp(lt / D)); aimS(cam, hp.clone().add(V(lerp(3.2, 2.5, k), lerp(-0.2, -0.3, k), lerp(-2.2, -1.6, k))), hp.clone().add(V(-0.1, -0.35, 0)), 44); hand(cam, 0.012, lt);
      return R0({ post: dofTo(hp, 0.0012, 0.009), capY: H * 0.78 });
    },

    // 9. Three, two, one, go!
    launch(lt, sh) {
      const cam = use(G), D = sh.dur, l = tl.lines.find((x) => x.id === "s6"), ts = [/^three/i, /^two/i, /^one/i, /^go/i].map((re, i) => wordAt(sh, "s6", re, 0.15 + i * 0.22));
      G.setMood("day"); G.focus(G.sum(0, gateZ), 30); const rt = lt - ts[3] - 0.05;
      raceAll(rt);
      const k = ease(clamp(lt / D)); G.clockBoard.visible = false; aimS(cam, V(lerp(-4.5, -3.5, k), deckY + lerp(4.6, 4.0, k), gateZ - lerp(15, 13, k)), V(0, deckY + 1.4, gateZ + 1), lerp(50, 48, k));
      seatAll(rt, { who: { 0: { expr: "smug" }, 1: { expr: "determined" } } });
      crowdGate(lt, (i) => (lt > ts[3] ? cheerO(lt, i) : { expr: "surprised" }));
      ["3", "2", "1", "GO!"].forEach((s, i) => { const a = lt - ts[i]; if (a > 0 && a < (i === 3 ? 0.9 : ts[i + 1] - ts[i])) kit.draw((g) => kit.ink(g, s, W / 2, H * 0.5, (i === 3 ? 260 : 300) * (0.7 + 0.3 * eo(a * 4)), i === 3 ? "#5cf28a" : "#ffffff", -0.05, clamp(a * 6))); });
      if (rt > 0) { const ex = (rt) / 0.3; if (ex < 1) kit.burst(G.sum(0, gateZ - 2, 2), ex, 120, "#ffd23f"); }
      return R0({ capY: H * 0.74 });
    },

    // 10. At first, Rex's huge wings rode an updraft higher than anyone.
    updraft(lt, sh) {
      const cam = use(G), D = sh.dur, hi = wordAt(sh, "s7", /^higher/i, 0.75), rt = 3.4 + lt * (3.4 / D); G.setMood("day"); G.streaks(lt + 2, cam.position);
      raceAll(rt); const g = gl[0], p = g.position.clone(); G.focus(p, 50);
      const mid = racerPos(1, rt).lerp(p, 0.82), k = ease(clamp(lt / D));
      aimS(cam, mid.clone().add(V(lerp(13, 11, k), lerp(3, 6, k), lerp(18, 14, k))), mid.clone().add(V(0, lerp(1, 2.5, k), lerp(-4, -2, k))), 48);
      seatAll(rt, { who: { 0: { expr: lt > hi - 0.3 ? "laugh" : "grin", armA: [2.6, 0.3] } } });
      const dr = G.drafts[0]; label(dr.position.clone().add(V(0, CO.H(0, dr.userData.z) - dr.position.y + 6, dr.userData.z - dr.position.z)), "UPDRAFT", (lt - 0.4) / 0.5, "#ffffff", 64);
      arrow3(p.clone().add(V(0, -3.2, 0)), p.clone().add(V(0, -0.6, 0)), (lt - 0.6) / 0.5, 30, "#5cf28a");
      if (lt > hi - 0.2) label(p.clone().add(V(0, 2.4, 0)), "HIGHEST!", (lt - hi + 0.2) / 0.5, "#ffd23f", 70);
      return R0({ capY: H * 0.76 });
    },

    // 11. But high isn't fast. (behind Rex: way up high, while June is already far ahead and below, and pulling away)
    split(lt, sh) {
      const cam = use(G), D = sh.dur, rt = 8.4 + lt * 1.1; G.setMood("day"); G.streaks(lt + 6, cam.position);
      raceAll(rt); const g = gl[0], p = g.position.clone(), jp = gl[1].position.clone(); G.focus(p.clone().lerp(jp, 0.5), 60);
      const k = ease(clamp(lt / D)); aimS(cam, p.clone().add(V(lerp(-2.4, -2.0, k), 4.2, 9.0)), p.clone().lerp(jp, lerp(0.15, 0.25, k)), 52);
      seatAll(rt, { hi: 0, who: { 0: { expr: lt > D * 0.4 ? "surprised" : "smug" } } });
      label(jp.clone(), "JUNE", (lt - 0.3) / 0.5, "#3ec5ff", 58, 0, -80);
      return R0({ capY: H * 0.76 });
    },

    // 12-13. Every wing that lifts also drags on the air. And a balloon drags like six wings. (the cutaway: Rex's glider on a
    // blueprint sky, a green LIFT arrow up from every wing and a red DRAG arrow back; then the balloon's drag = six wings')
    drag(lt, sh) {
      const cam = use(G), D = sh.dur, l1 = sh.L("s11"), dr = wordAt(sh, "s10", /^drags/i, 0.35), six = wordAt(sh, "s11", /^six/i, 0.85); G.setMood("day", { el: 0.75 });
      const g = gl[0], c = G.sum(0, gateZ - 140).add(V(0, 60, 0)); g.visible = true; g.userData.pose(c, -0.08, 0, 0); G.focus(c, 12);
      const k = ease(clamp(lt / D)); aimS(cam, c.clone().add(V(lerp(4.6, 4.0, k), lerp(3.4, 3.0, k), lerp(-3.6, -2.6, k))), c.clone().add(V(0, 0.55, 0.45)), 46);
      seat(rex, g, { expr: lt > l1 ? "worried" : "smug" });
      kit.draw((g2) => { g2.save(); g2.globalAlpha = 0.5; g2.fillStyle = "#16306a"; g2.fillRect(0, 0, W, H); g2.globalAlpha = 0.25; g2.strokeStyle = "#9ad0ff"; g2.lineWidth = 2;
        for (let x = 0; x < W; x += 90) { g2.beginPath(); g2.moveTo(x, 0); g2.lineTo(x, H); g2.stroke(); } for (let y = 0; y < H; y += 90) { g2.beginPath(); g2.moveTo(0, y); g2.lineTo(W, y); g2.stroke(); } g2.restore(); });
      // the air streaming past (from the nose to the tail)
      kit.draw((g2) => { g2.save(); g2.lineCap = "round"; for (let i = 0; i < 9; i++) { const y = H * (0.28 + i * 0.055), ph = (lt * 1.4 + i * 0.37) % 1; g2.globalAlpha = 0.5; g2.strokeStyle = "#ffffff"; g2.lineWidth = 7;
        g2.setLineDash([60, 90]); g2.lineDashOffset = -lt * 420 - i * 40; g2.beginPath(); g2.moveTo(W * 1.1, y - 30); g2.lineTo(-W * 0.1, y + 120); g2.stroke(); } g2.restore(); });
      const wings = Object.keys(MEGA).filter((kk) => MEGA[kk] === "wing").map((kk) => { const [cx, cy] = kk.split(",").map(Number); return g.localToWorld(V((cy - 2) * CELL, 0.12, -(cx - 4) * CELL)); });
      wings.forEach((w, i) => { const t0 = 0.15 + i * 0.08; arrow3(w, w.clone().add(V(0, 1.15, 0)), (lt - t0) / 0.5, 20, "#5cf28a"); arrow3(w.clone().add(V(0, 0.05, 0.2)), w.clone().add(V(0, 0.05, 1.1)), (lt - dr - i * 0.06) / 0.5, 16, "#ff4d6d"); });
      label(wings[0].clone().add(V(0, 1.6, 0)), "LIFT", (lt - 0.5) / 0.5, "#5cf28a", 70, -40);
      label(wings[4].clone().add(V(0, -0.2, 1.4)), "DRAG", (lt - dr - 0.2) / 0.5, "#ff4d6d", 70, 60, 50);
      if (lt > l1 - 0.1) { const b = g.userData.balloons[0], bp = b.localToWorld(V(0, 1.75, 0)); for (let j = 0; j < 6; j++) { const t0 = l1 + 0.3 + j * Math.max(0.05, (six - l1 - 0.3) / 6); const o = V(0, (j - 2.5) * 0.17, 0.5);
          arrow3(bp.clone().add(o), bp.clone().add(o).add(V(0, 0, 2.2)), (lt - t0) / 0.4, 15, "#ff4d6d"); }
        label(bp.clone().add(V(0, 0.2, 3.6)), "= 6 WINGS", (lt - six) / 0.5, "#ff7ad9", 80, 0, -10); }
      return R0({ capY: H * 0.84 });
    },

    // 14. Drag pulls harder the faster you go. So Rex hit his top speed, and got stuck there.
    speed(lt, sh) {
      const cam = use(G), D = sh.dur, so = wordAt(sh, "s12", /^so$/i, 0.45), st = wordAt(sh, "s12", /^stuck/i, 0.85), rt = 22 + lt * 0.8; G.setMood("day", { el: 0.5 });
      racer(0, rt, { wob: 0.6 }); for (const q of [4, 7]) racer(q, rt); const g = gl[0], p = g.position.clone(); G.focus(p, 40);
      const k = ease(clamp(lt / D)); aimS(cam, p.clone().add(V(lerp(5.0, 4.4, k), lerp(4.0, 3.6, k), lerp(5.4, 5.0, k))), p.clone().add(V(0, 0, 1.4)), 50); hand(cam, 0.03, lt);
      seat(rexHi, g, { expr: lt > st - 0.2 ? "grimace" : lt > so ? "determined" : "smug", sweat: lt > st ? 1 : 0 });
      // the needle climbs and the drag arrow grows with the square of it, until the two balance: stuck
      const v = 0.56 * Math.tanh(Math.max(0, lt - 0.2) / Math.max(0.6, so * 0.55)), jit = lt > st - 0.3 ? Math.sin(lt * 40) * 0.012 : 0;
      gauge(v, { jit, stamp: (lt - st) / 0.6, stampText: "TOP SPEED!", a: sm(0, 0.25, lt), y: 470 });
      const dl = 0.3 + 1.7 * (v / 0.56) * (v / 0.56); arrow3(p.clone().add(V(0, 0.4, 1.3)), p.clone().add(V(0, 0.4, 1.3 + dl)), 1, 26 + 24 * v, "#ff4d6d");
      label(p.clone().add(V(0, 1.2, 1.8 + dl * 0.6)), "DRAG", (lt - 0.4) / 0.5, "#ff4d6d", 62);
      kit.lines(p.clone().add(V(0, 0.6, 1.2)), lt, 0.8);
      return R0({ post: dofTo(p, 0.0003, 0.005), capY: H * 0.8 });
    },

    // 15. June's nose cone sliced the air, and her fins kept her steady. She kept speeding up. (golden hour)
    june(lt, sh) {
      const cam = use(G), D = sh.dur, fi = wordAt(sh, "s13", /^fins/i, 0.4), ke = sh.L("s13") + (wordAt(sh, "s13", /^she$/i, 0.65)), rt = 41 + lt * 0.75; G.setMood("golden");
      racer(1, rt); for (const q of [3, 6]) racer(q, rt); const g = gl[1], p = g.position.clone(); G.focus(p, 40);
      const k = ease(clamp(lt / D)); aimS(cam, p.clone().add(V(lerp(-4.6, -4.2, k), lerp(1.1, 1.3, k), lerp(0.2, 0.6, k))), p.clone().add(V(0, 0.4, 0.5)), 44); hand(cam, 0.03, lt);
      seat(juneHi, g, { expr: lt > ke ? "happy" : "determined" });
      // the air splitting smoothly round the nose cone
      const nose = g.localToWorld(V(0, 0.12, -CELL * 1.55)), [nx, ny] = kit.toScreen(nose), tail = g.localToWorld(V(0, 0.12, CELL * 3.2)), [tx, ty] = kit.toScreen(tail);
      kit.draw((g2) => { g2.save(); g2.lineCap = "round"; const a = sm(0.1, 0.5, lt) * (1 - sm(fi + 0.6, fi + 1.0, lt) * 0.6);
        for (const sd of [-1, 1]) for (let j = 0; j < 3; j++) { const off = (40 + j * 46) * sd, dx = tx - nx, dy = ty - ny, L0 = Math.hypot(dx, dy), ux = dx / L0, uy = dy / L0, px = -uy, py = ux;
          const pts = []; for (let s = -0.6; s <= 1.4; s += 0.05) { const bulge = Math.exp(-Math.pow((s - 0.15) / 0.35, 2)) * (60 - j * 8); pts.push([nx + ux * L0 * s + px * (off + sd * bulge * (s > -0.1 ? 1 : 0.4)), ny + uy * L0 * s + py * (off + sd * bulge * (s > -0.1 ? 1 : 0.4))]); }
          const path = () => { g2.beginPath(); pts.forEach(([x, y], i) => (i ? g2.lineTo(x, y) : g2.moveTo(x, y))); };
          g2.globalAlpha = a; g2.setLineDash([]); g2.lineWidth = 13; g2.strokeStyle = "#1d1b1f"; path(); g2.stroke(); g2.lineWidth = 6; g2.strokeStyle = "#ffffff"; path(); g2.stroke();
          g2.setLineDash([30, 50]); g2.lineDashOffset = -lt * 300 - j * 20; g2.strokeStyle = "#7cf2ff"; path(); g2.stroke(); } g2.restore(); });
      if (lt > fi - 0.2) { const fp = g.localToWorld(V(0, 0.5, CELL * 2.6)); kit.sparkle(fp, lt, sm(fi - 0.2, fi + 0.2, lt) * (1 - sm(fi + 0.9, fi + 1.2, lt)), 80); label(fp, "STEADY", (lt - fi) / 0.5 * clamp((ke - lt) / 0.2), "#ff6a4a", 56, 0, -90); }
      if (lt > ke - 0.2) { const v = lerp(0.3, 0.88, sm(ke - 0.2, D - 0.1, lt)); gauge(v, { rexMark: 0.56, needle: "#3ec5ff", col: "#3ec5ff", a: sm(ke - 0.2, ke + 0.1, lt), y: 470, stamp: (lt - ke - 0.9) / 0.6, stampText: "FASTER!" }); kit.lines(nose.clone().add(V(0, 0, 0.5)), lt, 0.9); }
      return R0({ post: dofTo(p, 0.0004, 0.006), capY: H * 0.8 });
    },

    // 16. She shot through the rings for speed, while Rex, with no tail fins, wobbled all over the sky.
    rings(lt, sh) {
      const cam = use(G), D = sh.dur, wh = wordAt(sh, "s14", /^while/i, 0.5) - 0.1; G.setMood("golden");
      if (lt < wh) {   // through a ring: the gold hoop rushing at us, a burst of speed
        const rt = 49.6 + lt * (2.2 / wh); raceAll(rt); const g = gl[1], p = g.position.clone(); G.focus(p, 40);
        const k = ease(clamp(lt / wh)), pr = racerPos(1, 51.2), ring = G.rings.reduce((a, r) => (r.position.distanceTo(pr) < a.position.distanceTo(pr) ? r : a), G.rings[0]);
        aimS(cam, ring.position.clone().add(V(lerp(4.4, 3.8, k), lerp(1.8, 1.4, k), -20)), p.clone().lerp(ring.position, 0.55), 50);
        seat(juneHi, g, { expr: "happy", armA: [2.5, 0.3] });
        const pass = (51.2 - 49.6) / (2.2 / wh); if (lt > pass - 0.05) { kit.burst(ring.position, (lt - pass + 0.05) / 0.5, 160, "#ffd23f"); label(ring.position.clone().add(V(0, 3.4, 0)), "+SPEED", (lt - pass) / 0.5, "#ffd23f", 72); }
        return R0({ capY: H * 0.78 });
      }
      // Rex, no fins, all over the sky
      const l = lt - wh, rt = 52 + l * 0.8, g = racer(0, rt, { wob: 2.6 }), p = g.position.clone(); G.focus(p, 40);
      const k = ease(clamp(l / (D - wh))); aimS(cam, p.clone().add(V(lerp(4.6, 3.8, k), lerp(1.2, 0.8, k), lerp(-5.4, -4.4, k))), p.clone().add(V(0, 0.4, 0)), 44); shake(cam, 0.03, lt);
      seat(rexHi, g, { expr: "shock", sweat: 1, armA: [2.4 + Math.sin(lt * 11) * 0.3, 0.3], armB: [2.2 + Math.cos(lt * 9) * 0.3, 0.3] });
      const fins = g.localToWorld(V(0, 0.3, CELL * 1.6)); label(fins, "NO FINS!", (l - 0.5) / 0.5, "#ff6a4a", 64, 150, 120);
      kit.lines(p.clone().add(V(0, 1.2, 0)), lt * 2, 0.8);
      return R0({ post: dofTo(p, 0.0005, 0.006), capY: H * 0.78 });
    },

    // 17. Eight gliders. One mountain. The tiny one in front. (the huge wide, golden hour)
    wide(lt, sh) {
      const cam = use(G), D = sh.dur, ti = wordAt(sh, "s16", /^tiny/i, 0.75), rt = 55 + lt * 0.8; G.setMood("golden", { el: 0.14 });
      raceAll(rt); const c = racerPos(1, rt).lerp(racerPos(0, rt), 0.5); G.focus(c, 160);
      const k = ease(clamp(lt / D)); aimS(cam, c.clone().add(V(lerp(250, 220, k), lerp(75, 65, k), lerp(150, 110, k))), c.clone().add(V(0, -12, -70)), 42);
      kit.draw((g) => { for (let p = 0; p < N; p++) { if (!gl[p].visible) continue; const [x, y] = kit.toScreen(gl[p].position), a = sm(0.2 + p * 0.06, 0.5 + p * 0.06, lt), big = p === 1 && lt > ti - 0.2;
        g.save(); g.globalAlpha = a; g.translate(x, y - 34); const s = big ? 1 + 0.25 * eo((lt - ti + 0.2) * 3) : 1; g.scale(s, s); g.beginPath(); g.moveTo(0, 24); g.lineTo(-16, 0); g.arc(0, -8, 18, Math.PI * 0.85, Math.PI * 0.15); g.closePath();
        g.lineWidth = 7; g.strokeStyle = "#1d1b1f"; g.stroke(); g.fillStyle = COL[p]; g.fill(); g.restore(); }
        if (lt > ti - 0.2) { const [x, y] = kit.toScreen(gl[1].position), a = sm(ti - 0.2, ti + 0.1, lt); g.save(); g.globalAlpha = a; g.lineWidth = 16; g.strokeStyle = "#1d1b1f"; g.beginPath(); g.arc(x, y - 30, 70 + 8 * Math.sin(lt * 8), 0, TAU); g.stroke(); g.lineWidth = 8; g.strokeStyle = "#3ec5ff"; g.stroke(); g.restore();
          kit.ink(g, "JUNE", x, y - 140, 64, "#3ec5ff", -0.05, a); } });
      return R0({ capY: H * 0.74 });
    },

    // 18. June won the derby.
    finish(lt, sh) {
      const cam = use(G), D = sh.dur, wo = wordAt(sh, "s17", /^won/i, 0.4), rt = 62.6 + lt * (1.4 / Math.max(1, wo + 0.2)); G.setMood("golden", { az: -2.0, el: 0.28 }); G.focus(finAt(0), 40);
      raceAll(Math.min(rt, 66)); const g = gl[1], p = g.position.clone();
      const k = ease(clamp(lt / D)); aimS(cam, finAt(-6, -14).add(V(0, lerp(2.4, 3.0, k), 0)), p.clone().lerp(finAt(0, 0).add(V(0, 5, 0)), lerp(0.2, 0.6, k)), 50);
      seat(juneHi, g, { expr: lt > wo ? "laugh" : "happy", laughTears: lt > wo ? 0.5 : 0, armA: [2.6, 0.2], armB: lt > wo ? [2.6, 0.2] : [1.45, 0.45] });
      crowdFinish(lt, (i) => (lt > wo - 0.3 ? cheerO(lt, i) : { expr: "surprised", look: [0, 0.6] }));
      if (lt > wo - 0.2) kit.confetti(lt - wo, clamp((lt - wo + 0.2) * 3));
      return R0({ capY: H * 0.72 });
    },

    // 19. Rex? Eighth. Out of eight. (the results board fills in; his row lights up red)
    board(lt, sh) {
      const cam = use(G), D = sh.dur, ei8 = wordAt(sh, "s18", /^eighth/i, 0.45); G.setMood("golden", { az: -2.0, el: 0.28 }); G.focus(G.board.position, 30);
      G.board.userData.set(ROWS, clamp(lt / Math.max(0.3, ei8 - 0.1)), lt > ei8 - 0.1 ? 7 : -1);
      // the WHOLE board (header + all 8 rows) fills the upper frame; Rex stands below it, in front
      const b = G.board.position.clone(), n = V(Math.sin(0.5), 0, Math.cos(0.5)), rt = V(Math.cos(0.5), 0, -Math.sin(0.5)), k = ease(clamp(lt / D));
      aimS(cam, b.clone().add(n.clone().multiplyScalar(lerp(13.6, 12.6, k))).add(V(0, BRD.camY, 0)), b.clone().add(V(0, BRD.lookY, 0)), 44);
      const rp = b.clone().add(n.clone().multiplyScalar(2.2)).add(rt.clone().multiplyScalar(1.3)); rp.y = G.H(rp.x, rp.z); P(rexHi, { pos: rp, dir: -1, expr: lt > ei8 ? "shock" : "worried", sweat: lt > ei8 ? 1 : 0, shadesOff: true, look: [-0.3, 0.6], armA: [0.4, 0.3], armB: [0.4, 0.3] });
      return R0({ capY: H * 0.86 });
    },
    fume(lt, sh) {
      const cam = use(G), D = sh.dur, pu = wordAt(sh, "s19", /^purple/i, 0.35), stm = wordAt(sh, "s19", /^steaming/i, 0.75); G.setMood("golden", { az: -2.0, el: 0.28 }); G.focus(G.board.position, 30);
      G.board.userData.set(ROWS, 1, 7);
      const b = G.board.position.clone(), n = V(Math.sin(0.5), 0, Math.cos(0.5)), rp = b.clone().add(n.clone().multiplyScalar(2.6)).add(V(0.5, 0, -0.3)); rp.y = G.H(rp.x, rp.z);
      P(rexHi, { pos: rp, dir: -1, expr: "angry", fume: sm(pu - 0.3, pu + 0.4, lt) * (lt < stm - 0.2 ? 0.75 : 1), shadesOff: true, armA: [0.2, 0.2], armB: [0.2, 0.2], bounce: lt > stm ? Math.abs(Math.sin(lt * 20)) * 0.02 : 0 });
      const jp = rp.clone().add(V(Math.cos(0.5 + FUMEA), 0, -Math.sin(0.5 + FUMEA)).multiplyScalar(-1.7 * JSIDE)).add(V(Math.sin(0.5 + FUMEA), 0, Math.cos(0.5 + FUMEA)).multiplyScalar(-0.6)); jp.y = G.H(jp.x, jp.z); P(june, { pos: jp, dir: 1, expr: "peace", armA: [2.5, 0.3], armB: [0.4, 0.3] });
      // Rex is the hero; the camera swings off the board so behind him is golden sky and peaks, no half-cut text
      const hp = head(rexHi), k = ease(clamp(lt / D)), m = V(Math.sin(0.5 + FUMEA), 0, Math.cos(0.5 + FUMEA)); aimS(cam, hp.clone().add(m.multiplyScalar(lerp(4.6, 3.9, k))).add(V(0, -0.35, 0)), hp.clone().add(V(0, lerp(0.9, 0.75, k), 0)), 50);
      if (lt > stm) shake(cam, 0.01, lt);
      return R0({ post: dofTo(hp, 0.0012, 0.009), capY: H * 0.8 });
    },
  };
  const XF = { pits: 0.35, rexbuild: 0.3, junebuild: 0.3, drag: 0.35, june: 0.4, wide: 0.4 };
  for (const k of Object.keys(SH)) { const f = SH[k]; SH[k] = (lt, sh, t) => { G.flutter(t); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "MORE WINGS ≠ MORE SPEED", chips: [["SKY DERBY", "#3ec5ff"]], tFree: a.t + 0.05, genres: [wt(a, /^sky/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
