// LAST BLOCK. Sky Stack, two towers side by side: Lance (the Gold skin, seven hundred coins, never misses) and Juno (eight,
// the free Candy blocks). Cold open at floor 49, high above the clouds: Juno's tower a sliver, her 50th block sliding in
// slowly over it; one more and she is in outer space (the game's OUTER SPACE zone starts at 50). It freezes and rewinds.
// Tap and the sliding block drops; overhang is chopped off; three perfect drops in a row and the block grows wider. Lance
// stacks perfect after perfect, into the clouds. The higher you build the faster they slide (380 + 10.5 px/s per floor).
// Wind gusts (the game's, in the clouds and the stratosphere) chop Juno down to a sliver. Then a glowing power block:
// SLOW-MO, six slow drops, exactly enough for 45 to 50. Forty-nine each; Lance, at full speed, misses. Juno waits... now:
// perfect, OUTER SPACE. Results: 50 to 49. Lance paid thirty coins for the second chance (the steel beam) and missed again.
// Both towers are built drop by drop with the game's rules in sim.js.
import * as THREE from "three";
import { LANCE, JUNO, LANCE_MISS_D } from "./sim.js";
import { createSkyDuel, U, BH, DEPTH, TX, DECK, MIN_X, MAX_X, SPD, topY, gx, blockCol } from "../../sets/skyduel.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const UP = (o, k = 1.25) => ({ ...o, h: o.h * k, headR: o.headR * k, bw: o.bw * k, bh: o.bh * k });
const JUNOS = { ...BIG, h: 0.96, headR: 0.29, bw: 0.42, bh: 0.35, top: "#ff6fae", bottom: "#3a4a9a", split: 0.36, pattern: "hoodie", patC: "#ffd23f", belt: "#2a2020",
  hat: "headband", hatC: "#6ee8ff", band: "#ffffff", hair: "curly", hairC: "#3a2216", freckles: true, brows: "#3a2016" };
const LANCES = { ...BIG, h: 1.4, headR: 0.3, bw: 0.56, bh: 0.58, top: "#ffcf2e", bottom: "#2a2a3a", split: 0.3, pattern: "vest", patC: "#1d1b2a", shirt: "#ffffff", belt: "#1a1020",
  hat: "cap", hatC: "#1d1b2a", band: "#ffcf2e", hair: "sides", hairC: "#2a1a14", brows: "#1a1414", shades: "#1d1b2a" };

export async function makeShots(renderer, tl) {
  const G = createSkyDuel();
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, laughTears: 0, ...o });
  const juno = mk(UP(JUNOS), { res: 1.6 }), junoHi = mk(UP(JUNOS), { res: 3.2 }), lance = mk(UP(LANCES), { res: 1.6 }), lanceHi = mk(UP(LANCES), { res: 3.2 });
  const SIM = [LANCE, JUNO], SKIN = ["gold", "candy"], L = 0, J = 1;
  const B = (ti, n) => SIM[ti].blocks[n];

  // ------------------------------------------------------------------ the game on screen
  // the slide speed (sky-stack.js baseSpeed / speed): 380 + 10.5 px/s per floor, max 1000; SLOW-MO x 0.6
  const speedAt = (n, slow = false) => Math.min(1000, 380 + (n - 1) * 10.5) * (slow ? 0.6 : 1);
  const SPAN = MAX_X - MIN_X, tri = (u) => { const q = (((u - MIN_X) % (2 * SPAN)) + 2 * SPAN) % (2 * SPAN); return MIN_X + (q <= SPAN ? q : 2 * SPAN - q); };
  const dirOf = (n) => (n % 2 ? 1 : -1);   // blocks come in from alternate sides (spawn: n % 2 ? 1 : -1)
  // where the block for floor n is at film-local time lt, when it lands at tD (moving at v px/s): it ran the slide back and forth
  const slideX = (n, tD, lt, v, target) => { const u0 = dirOf(n) > 0 ? target : 2 * MAX_X - target; return tri(u0 - v * (tD - lt)); };
  // a freshly spawned block (enters from off the slide at MIN_X - 90 / MAX_X + 90)
  const spawnX = (n, age, v) => { const d = dirOf(n); if (d > 0) { const x = MIN_X - 90 + v * age; return x < MIN_X ? x : tri(x); } const x = MAX_X + 90 - v * age; return x > MAX_X ? x : tri(2 * MAX_X - x); };
  const C3 = (h) => new THREE.Color(h);

  // a tower: floors up to n0 standing, then drops [{ n, t }] in order (film-local times); landing squash, the perfect flash and
  // ring, chopped pieces falling, a miss falling; the pending block slides. o: { k: film speed (1 = real time), slow: [from, to],
  // next: { n, spawnT } (a block that just spawned), miss: { n, t, d }, noSlide, alt: a function per block, pad }
  const pops = [];
  const tower = (ti, lt, n0, drops = [], o = {}) => {
    const k = o.k ?? 1, sim = SIM[ti], list = [], chunks = [];
    let top = n0; for (const d of drops) if (lt >= d.t) top = d.n;
    for (let i = 0; i <= top; i++) { const b = { ...sim.blocks[i] }; if (o.mod) o.mod(b, i); list.push(b); }
    for (const d of drops) { const age = (lt - d.t) * k; if (age < 0) continue; const b = list[d.n], sb = sim.blocks[d.n];
      if (age < 0.07) b.oy = 12 * (1 - age / 0.07); if (age < 0.5) b.sq = 0.1 * Math.exp(-age * 10) * Math.cos(age * 38);
      if (sb.pf && age < 0.45) b.flash = 1 - age / 0.45;
      if (sb.sp && age < 0.6) b.glow = 1 - age / 0.6;
      if (sb.cut && age < 1.8) { const c = sb.cut, w = c.R - c.L, side = c.side, vx = side * 130, vy = -110, gxp = (c.L + c.R) / 2 + vx * age, up = -(vy * age + 800 * age * age);
        chunks.push({ x: (gxp - 640) * U, y: d.n * BH + BH / 2 + up * U, w, i: d.n, sp: sb.sp, r: -side * 2.5 * age }); } }
    if (o.miss) { const m = o.miss, age = (lt - m.t) * k; if (age >= 0 && age < 2.5) { const prev = sim.blocks[m.n - 1], x = prev.x + m.d, w = prev.tw, dir = dirOf(m.n), gxp = x + dir * 120 * age, up = -(-40 * age + 800 * age * age);
        chunks.push({ x: (gxp - 640) * U, y: m.n * BH + BH / 2 + up * U, w, i: m.n, r: -dir * 2.2 * age, z: 0 }); } }
    G.showTower(ti, list, SKIN[ti]); G.showChunks(ti, chunks, SKIN[ti]);
    // the sliding block
    let s = null; const pend = drops.find((d) => lt < d.t);
    if (!o.noSlide) {
      if (pend && !(o.miss && lt >= o.miss.t)) { const n = pend.n, slow = o.slow && n >= o.slow[0] && n <= o.slow[1], v = speedAt(n, slow) * k, prev = sim.blocks[n - 1], sb = sim.blocks[n];
        const target = prev.x + (pend.d ?? sb.d ?? 0), x = pend.hold !== undefined && lt > pend.hold ? slideX(n, pend.t, pend.hold, v, target) : slideX(n, pend.t, lt, v, target); s = { x, w: prev.tw, n, sp: sb.sp, dir: dirOf(n), v }; }
      else if (o.miss && lt < o.miss.t) { const m = o.miss, prev = sim.blocks[m.n - 1], v = speedAt(m.n) * k; s = { x: slideX(m.n, m.t, lt, v, prev.x + m.d), w: prev.tw, n: m.n, dir: dirOf(m.n), v }; }
      else if (o.next) { const nx = o.next, prev = sim.blocks[nx.n - 1], slow = o.slow && nx.n >= o.slow[0] && nx.n <= o.slow[1], v = speedAt(nx.n, slow) * k, t0 = nx.spawnT ?? (drops.length ? drops[drops.length - 1].t : 0);
        if (lt >= t0) s = { x: nx.x !== undefined ? nx.x : spawnX(nx.n, (lt - t0) * k, v / k), w: prev.tw, n: nx.n, sp: nx.sp ?? sim.blocks[nx.n]?.sp, dir: dirOf(nx.n), v }; }
      if (s) { s.trail = s.v / k > 620 ? 1 : 0; s.speed = s.v / k; }
    }
    G.showSlide(ti, s, SKIN[ti]);
    return { top, slide: s, list };
  };
  // the world point of a tower's top (centre of the top face) and of the sliding block
  const topP = (ti, n, dx = 0) => V(TX[ti] + dx, topY(n), 0);
  const slideP = (ti, s) => (s ? V(gx(ti, s.x), (s.n + 1) * BH + 12 * U - BH / 2 + BH * 0.5, 0) : topP(ti, 0));
  // the pads: the builder rides behind the tower top, the pad rising with each landed floor
  const padRise = (ti, lt, n0, drops) => { let y = n0; for (const d of drops) { if (lt < d.t) continue; const k = clamp((lt - d.t) / 0.25); y = Math.max(y, d.n - 1 + eo(k)); } return y; };
  const rider = (ti, c, y, lt, o = {}) => { const p = G.setPad(ti, y, { t: lt, press: o.press || 0, dx: o.padDx }); const q = { pos: p, dir: o.dir ?? (ti ? -1 : 1), expr: "determined", armA: [0.5, 0.4], armB: [0.5, 0.4], t: lt, ...o }; [q.armA, q.armB] = [q.armB, q.armA]; return P(c, q); };   // armA (the tapping arm) on the console side
  // a tap on the button: the hand goes down onto it for 0.25 s around each drop time
  const pressAt = (lt, times) => { let p = 0; for (const t of times) p = Math.max(p, clamp(1 - Math.abs(lt - t + 0.04) / 0.14)); return p; };
  const tapArm = (p) => (p > 0 ? [lerp(0.9, 0.55, p), lerp(0.5, 0.15, p)] : [0.95, 0.55]);

  // ------------------------------------------------------------------ 2D: labels, the game's pops and banners
  const gfont = (px) => `400 ${px}px 'Luckiest Guy', Bungee, sans-serif`;
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); const hw = Math.min(W / 2 - 10, text.length * px * 0.3 + 30);
    kit.ink(g, text, clamp(x + dx, hw, W - hw), y + dy, px * s, col, rot, clamp(k * 4)); });
  const lab2 = (x, y, text, k, col = "#ffffff", px = 64, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x, y, px * s, col, rot, clamp(k * 4)); });
  // the game's floating text (OT.text): springs in big (0.3 -> 1.25 -> 1), drifts up, fades over its last third
  const gpop = (p, text, col, px, a, life = 1.1, dy = 0) => kit.draw((g) => { if (a < 0 || a > life) return; const [x, y] = kit.toScreen(p), sc = a < 0.1 ? 0.3 + a / 0.1 * 0.95 : a < 0.2 ? 1.25 - (a - 0.1) / 0.1 * 0.25 : 1, k = a / life, al = k > 0.65 ? Math.max(0, 1 - (k - 0.65) / 0.35) : 1;
    const hw = text.length * px * 0.3 + 30; kit.ink(g, text, clamp(x, hw, W - hw), y + dy - a * 70, px * sc, col, 0, al); });
  // the game's banner (OT.banner): a big title with a small line under it on a soft dark band; springs in, holds, fades
  const banner = (text, sub, col, a, y = H * 0.24, dur = 2.0, px = 120) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const x = Math.min(1, a / 0.28) - 1, s = a < 0.28 ? 1 + 2.7 * x * x * x + 1.7 * x * x : 1, al = Math.min(1, a / 0.12, (dur - a) / 0.3);
    g.save(); g.globalAlpha = Math.max(0, al); g.translate(W / 2, y); g.scale(Math.max(0.3, s), Math.max(0.3, s));
    const gr = g.createLinearGradient(-W / 2, 0, W / 2, 0); gr.addColorStop(0, "rgba(10,8,30,0)"); gr.addColorStop(0.5, "rgba(10,8,30,.6)"); gr.addColorStop(1, "rgba(10,8,30,0)"); g.fillStyle = gr; g.fillRect(-W / 2, -px * 0.85, W, sub ? px * 1.95 : px * 1.6);
    g.font = gfont(px); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.shadowColor = col; g.shadowBlur = 24; g.fillStyle = col; g.fillText(text, 0, 0); g.shadowBlur = 0;
    if (sub) { g.font = gfont(46); g.lineWidth = 9; g.strokeText(sub, 0, px * 0.78); g.fillStyle = "#ffffff"; g.fillText(sub, 0, px * 0.78); } g.restore(); }); };
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 14; i++) { g.globalAlpha = k * (0.08 + r() * 0.16); g.fillRect(0, r() * H, W, 3 + r() * 10); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  const speedLines = (k, lt, cx = W / 2, cy = H * 0.5, col = "#ffffff") => k > 0.02 && kit.draw((g) => { g.save(); g.lineCap = "round";
    for (let i = 0; i < 26; i++) { const a = (i * 2.4 + 0.3) % TAU, ph = (lt * 2.6 + hsh(i, 3)) % 1, r0 = 380 + ph * 900, len = 160 + 260 * hsh(i, 5);
      g.globalAlpha = k * 0.5 * Math.sin(ph * Math.PI); g.strokeStyle = col; g.lineWidth = 4 + 6 * hsh(i, 7); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.2); g.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 1.2); g.stroke(); } g.restore(); });
  // the wind (the game's: white streaks blowing across with the block's direction)
  const windFx = (k, lt, dir = 1) => k > 0.02 && kit.draw((g) => { g.save(); g.lineCap = "round"; for (let i = 0; i < 22; i++) { const ph = (lt * 1.6 + hsh(i, 2)) % 1, y = H * (0.12 + 0.7 * hsh(i, 4)), x = dir > 0 ? -300 + ph * (W + 600) : W + 300 - ph * (W + 600), len = 140 + 200 * hsh(i, 6);
      g.globalAlpha = k * 0.55 * Math.sin(ph * Math.PI); g.strokeStyle = "#ffffff"; g.lineWidth = 5 + 5 * hsh(i, 8); g.beginPath(); g.moveTo(x, y); g.lineTo(x - dir * len, y); g.stroke(); } g.restore(); });
  // the game's power counter (bottom left in the game): a dark pill, the clock badge, x N in cyan
  const slowPill = (n, a, x = W / 2, y = H * 0.16) => a > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(a); const w = 300, h = 120; g.fillStyle = "rgba(8,10,24,.82)"; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill();
    g.strokeStyle = "#6ee8ff"; g.lineWidth = 5; g.stroke(); const bx = x - 70; g.fillStyle = "#ffffff"; g.beginPath(); g.arc(bx, y, 40, 0, TAU); g.fill(); g.strokeStyle = "#0d7fa8"; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.arc(bx, y, 25, 0, TAU); g.moveTo(bx, y); g.lineTo(bx, y - 18); g.moveTo(bx, y); g.lineTo(bx + 14, y + 4); g.stroke();
    kit.ink(g, "×" + n, x + 52, y + 4, 78, "#6ee8ff", 0, 1); g.restore(); });
  // a height tag (the game's meter shows the height beside a white arrow): "49" in a pill
  const tag = (p, text, k, col = "#ffffff", px = 70, dx = 0, dy = 0) => kit.draw((g) => { if (k <= 0) return; const [x0, y0] = kit.toScreen(p), s = 0.7 + 0.3 * eo(k * 3); g.save(); g.font = gfont(px); const w = g.measureText(text).width + px * 1.0, h = px * 1.35, x = clamp(x0 + dx, w / 2 + 24, W - w / 2 - 24), y = y0 + dy; g.globalAlpha = clamp(k * 4); g.translate(x, y); g.scale(s, s); g.fillStyle = "rgba(10,8,30,.85)"; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill(); g.strokeStyle = col; g.lineWidth = 6; g.stroke();
    g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 0, px * 0.06); g.restore(); });
  // sparks: the perfect drop's stars from both ends, the power block's burst
  const starsAt = (ti, n, age, w, cols = ["#ffffff", "#fff6b0", "#ffe36e"], seed = 1, nn = 9, life = 0.6, spd = 260) => { if (age < 0 || age > life) return; const y = n * BH + BH / 2, x = TX[ti] + (B(ti, n).x - 640) * U;
    for (const sd of [-1, 1]) for (let j = 0; j < nn; j++) { const a = hsh(seed + sd, j) * TAU, v = spd * (0.25 + 0.75 * hsh(seed, j, 2)) * U, d = (1 - Math.exp(-1.5 * age)) / 1.5;
      G.sparks.add(V(x + sd * w * U / 2 + Math.cos(a) * v * d, y - Math.sin(a) * v * d + 40 * U * age, DEPTH / 2 + 0.05 + (hsh(seed, j, 3) - 0.5) * 0.6), C3(cols[j % cols.length]), 1.6 * (1 - age / life)); } };
  const burstAt = (p, age, cols, seed = 3, n = 30, spd = 3.5, life = 0.8, grav = 2) => { if (age < 0 || age > life) return; for (let j = 0; j < n; j++) { const a = hsh(seed, j) * TAU, b = (hsh(seed, j, 4) - 0.5) * 2, v = spd * (0.3 + 0.7 * hsh(seed, j, 2)), d = (1 - Math.exp(-3 * age)) / 3;
      G.sparks.add(V(p.x + Math.cos(a) * v * d, p.y + Math.sin(a) * v * d * 0.8 - grav * age * age, p.z + b * v * d * 0.5), C3(cols[j % cols.length]), 1.8 * (1 - age / life)); } };
  const fxBegin = () => { G.sparks.clear(); G.puffsFx.clear(); };
  const fxEnd = () => { G.sparks.done(); G.puffsFx.done(); };
  // the drops' own pops: PERFECT! / PERFECT xN (gold from 5), WIDER!, CLOSE ONE!, SLOW-MO x6
  const dropPops = (ti, lt, drops, o = {}) => { for (const [di, d] of drops.entries()) { const age = (lt - d.t) * (o.k ?? 1), life = Math.min(1.1, drops[di + 1] ? (drops[di + 1].t - d.t) * (o.k ?? 1) + 0.05 : 1.1); if (age < 0 || age > 1.3) continue; const ev = SIM[ti].ev.find((e) => e.n === d.n), b = B(ti, d.n), p = V(TX[ti] + (b.x - 640) * U, d.n * BH + BH * 0.5, DEPTH / 2);
      if (!ev) continue; const px = o.px ?? 72;
      if (ev.k === "perfect" && !o.noPerfect) { gpop(p, ev.combo > 1 ? `PERFECT x${ev.combo}` : "PERFECT!", ev.combo >= 5 ? "#ffd23f" : "#fff6b0", px + Math.min(ev.combo, 10) * 2, age, life, -(o.up ?? 120));
        if (ev.wider) gpop(p, "WIDER!", "#7dffb0", px * 0.8, age, 1.1, -(o.up ?? 120) + (o.widerBelow ? px * 1.15 : -px * 1.4)); }
      if (ev.k === "chop" && ev.close) gpop(p, "CLOSE ONE!", "#ff9a9a", px, age, 1.2, -(o.up ?? 120));
      if (b.sp === "slow") gpop(p, "SLOW-MO x6", SPD.slow.col, px, age, 1.4, -(o.up ?? 120) - (o.spUp ?? 90)); } };

  // ------------------------------------------------------------------ cameras
  const aimC = (cam, pos, look, fov) => aim(cam, pos, look, fov);
  // the standard view of a tower top: in front, a little above, the builder behind it and the slide across the frame
  const frameTop = (cam, ti, ny, { dx = 0, up = 1.3, dist = 6.2, lookUp = 0.4, fov = 48, side = 0 } = {}) => { const t = topP(ti, ny); aimC(cam, t.clone().add(V(dx, up, dist)), t.clone().add(V(side, lookUp, -0.5)), fov); return t; };
  const FX = { grain: 0, vignette: 0.18 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  // both towers to a floor (no sliding block): the rival's mirror while the other one plays
  const still = (ti, n, o = {}) => tower(ti, 0, n, [], { noSlide: true, ...o });
  const hideAll = () => { for (const ti of [L, J]) { G.showTower(ti, [], SKIN[ti]); G.showChunks(ti, [], SKIN[ti]); G.showSlide(ti, null, SKIN[ti]); G.setPad(ti, 0, { vis: false }); G.showRing(ti, 0, 0, 1, 2); } };

  const SH = {
    // 1-2. Forty-nine floors. Her tower is a sliver. / One more block... and she's in outer space. (up above the clouds, the
    // 50th block sliding slowly in over the sliver; it freezes a hair from lining up)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, fz = sh.L("h2") - 0.12; G.setAlt(51);
      const tD = 9, v = speedAt(50, true), target = B(J, 49).x - 3, tt = lt < fz ? lt : fz, tg = tD - (fz - tt) - 0.075;   // frozen 40 px short
      fxBegin(); tower(J, tg, 49, [{ n: 50, t: tD, d: -3 }], { slow: [45, 50] }); still(L, 49); fxEnd();
      const top = topP(J, 49); G.focus(top, 10);
      const k = ease(clamp(lt / D)), orb = lt < fz ? lerp(0.16, 0.1, lt / fz) : lerp(0.1, -0.12, ease(clamp((lt - fz) / (D - fz))));
      aimC(cam, top.clone().add(V(Math.sin(orb) * lerp(7.6, 5.6, k), lerp(1.1, 1.5, k), Math.cos(orb) * lerp(7.6, 5.6, k))), top.clone().add(V(-0.1, 0.45, -0.5)), 46); if (lt < fz) hand(cam, 0.02, lt);
      rider(J, junoHi, 49, lt < fz ? lt : fz, { expr: "determined", armA: [1.15, 0.55], armB: [0.6, 0.4], sweat: 1 }); rider(L, lance, 49, fz, { expr: "shock" });
      if (lt > fz) { const l = lt - fz; flash(0.55 * (1 - l / 0.25));
        label(head(junoHi).add(V(0, 0.55, 0)), "JUNO", (l - 0.25) / 0.5, "#ff8ac0", 84);
        tag(top.clone().add(V(0.9, -0.15, DEPTH / 2)), "49 FLOORS", (l - 0.5) / 0.5, "#ffd23f", 62, 120, 0);
        const ws = wordAt(sh, "h2", /^outer/i, 0.2); label(top.clone().add(V(0, 2.1, 0)), "50 = OUTER SPACE", (lt - ws) / 0.3, "#d2b0ff", 76); }
      return R0({ capY: H * 0.8, post: lt > fz ? dofTo(top, 0.0005, 0.005) : {} });
    },

    // 3. Rewind to the start. (both towers un-stacking, floor after floor, down through the clouds to the plaza)
    rewind(lt, sh) {
      const cam = use(G), D = sh.dur, k = clamp(lt / (D - 0.1)), n = Math.max(0, Math.round(lerp(49, 0, Math.pow(k, 0.85)))), ny = lerp(49, 0, Math.pow(k, 0.85));
      const cy = topY(ny) + 2.5; G.setAlt(cy / BH + 2, { city: true, clouds: false, earth: false }); fxBegin(); still(L, n); still(J, n); fxEnd(); G.focus(V(0, cy, 0), 16);
      aimC(cam, V(lerp(1, -2, k), cy + 2.5, 21), V(0, cy - 2.2, 0), 50);
      rider(L, lance, ny, lt, { expr: "neutral" }); rider(J, juno, ny, lt, { expr: "neutral" });
      rewindFx(Math.sin(clamp(lt / D) * Math.PI) * 0.9 + 0.1, lt); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, 200, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.62 });
    },

    // 4. Sky Stack. Tap to drop. Build all the way to space. (the plaza from the sky, coming down to the two pads)
    intro(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setAlt(2);
      fxBegin(); tower(L, lt, 0, [], { next: { n: 1, spawnT: -0.4 } }); tower(J, lt, 0, [], { next: { n: 1, spawnT: 0.2 } }); fxEnd(); G.focus(V(0, 1, 0), 18);
      aimC(cam, V(lerp(-3, 0, k), lerp(22, 4.4, k), lerp(38, 26, k)), V(0, lerp(4, 2.4, k), 0), 46);
      rider(L, lance, 0, lt, { expr: "smug" }); rider(J, juno, 0, lt, { expr: "happy" });
      const w1 = wordAt(sh, "s1", /^sky/i, 0.1), w2 = wordAt(sh, "s1", /^tap/i, 0.4), w3 = wordAt(sh, "s1", /^space/i, 0.85);
      kit.draw((g) => { kit.ink(g, "SKY STACK", W / 2, H * 0.17, 150 * (0.7 + 0.3 * eo((lt - w1) * 3)), "#ffd23f", -0.05, clamp((lt - w1) * 5));
        kit.ink(g, "TAP TO DROP", W / 2, H * 0.25, 96 * (0.7 + 0.3 * eo((lt - w2) * 3)), "#ffffff", -0.05, clamp((lt - w2) * 5));
        kit.ink(g, "BUILD TO SPACE!", W / 2, H * 0.31, 96 * (0.7 + 0.3 * eo((lt - w3) * 3)), "#ff8ac0", -0.05, clamp((lt - w3) * 5)); });
      return R0({ capY: H * 0.8 });
    },

    // 5. Lance. Gold skin. Seven hundred coins. Never misses.
    lance(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setAlt(2);
      fxBegin(); tower(L, lt, 0, [], { next: { n: 1, spawnT: -1.2 } }); still(J, 0); fxEnd(); const pp = G.setPad(L, 0); G.focus(pp, 10);
      aimC(cam, pp.clone().add(V(lerp(1.6, 1.1, k), lerp(1.2, 1.35, k), lerp(5.2, 4.3, k))), pp.clone().add(V(0.15, 0.8, 0.6)), 44);
      const wg = wordAt(sh, "s2", /^gold/i, 0.3), w7 = wordAt(sh, "s2", /^seven/i, 0.5), wn = wordAt(sh, "s2", /^never/i, 0.75);
      rider(L, lanceHi, 0, lt, { expr: lt > wn ? "smug" : "grin", armA: lt > wg ? [2.6 + Math.sin(lt * 7) * 0.08, 0.25] : [0.5, 0.4], armB: [0.5, 0.4] });
      kit.sparkle(topP(L, 0).add(V(0, 0.2, DEPTH / 2)), lt, sm(wg - 0.1, wg + 0.3, lt), 240);
      if (lt < wn - 0.05) { lab2(W / 2, H * 0.075, "GOLD SKIN", (lt - wg) / 0.5, "#ffd23f", 84); lab2(W / 2, H * 0.145, "700 COINS", (lt - w7) / 0.5, "#ffffff", 76); }
      else lab2(W / 2, H * 0.11, "NEVER MISSES", (lt - wn) / 0.5, "#ffffff", 84);
      return R0({ post: dofTo(head(lanceHi), 0.0007, 0.006), capY: H * 0.82 });
    },

    // 6. Juno. Eight years old. The free Candy blocks.
    juno(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setAlt(2);
      fxBegin(); tower(J, lt, 0, [], { next: { n: 1, spawnT: -0.8 } }); still(L, 0); fxEnd(); const pp = G.setPad(J, 0); G.focus(pp, 10);
      aimC(cam, pp.clone().add(V(lerp(-1.5, -1.0, k), lerp(1.0, 1.15, k), lerp(4.8, 4.0, k))), pp.clone().add(V(-0.15, 0.5, 0.6)), 44);
      const we = wordAt(sh, "s3", /^eight/i, 0.3), wc = wordAt(sh, "s3", /^candy/i, 0.75);
      rider(J, junoHi, 0, lt, { expr: lt > wc ? "determined" : "smile", armA: lt > we && lt < we + 0.9 ? [2.5, 0.3] : [0.5, 0.4], armB: [0.5, 0.4] });
      if (lt > we && lt < wc) label(head(junoHi).add(V(0, 0.5, 0)), "AGE 8", (lt - we) / 0.5, "#ff8ac0", 66, 0, -40);
      label(head(junoHi).add(V(0, 0.5, 0)), "CANDY · FREE", (lt - wc) / 0.5, "#ffffff", 66, 0, -40);
      return R0({ post: dofTo(head(junoHi), 0.0007, 0.006), capY: H * 0.82 });
    },

    // 7. Tap, and the sliding block drops. (floor 1: she taps, it lands right on top)
    drop(lt, sh) {
      const cam = use(G), D = sh.dur, tD = wordAt(sh, "s4", /^drops/i, 0.75) + 0.05; G.setAlt(3);
      const drops = [{ n: 1, t: tD }]; fxBegin(); const S = tower(J, lt, 0, drops, { next: { n: 2, spawnT: tD + 0.35 } }); still(L, 2); fxEnd();
      const top = topP(J, 0); G.focus(top, 10); const k = ease(clamp(lt / D));
      frameTop(cam, J, 0, { dx: lerp(-0.6, -0.3, k), up: lerp(1.0, 1.2, k), dist: lerp(6.4, 5.8, k), lookUp: 0.5 });
      const pr = pressAt(lt, [tD]); rider(J, juno, padRise(J, lt, 0, drops), lt, { expr: lt > tD ? "happy" : "determined", armA: tapArm(pr), armB: [0.5, 0.4], press: pr });
      const wt = wordAt(sh, "s4", /^tap/i, 0.1); label(top.clone().add(V(0, 2.6, 0)), "TAP!", (lt - wt) / 0.4 * clamp((tD + 0.6 - lt) / 0.2), "#ffffff", 110);
      dropPops(J, lt, drops, { up: -70 });
      return R0({ capY: H * 0.8 });
    },

    // 8. Anything hanging over the edge? Chopped off. (floor 2 lands way off: the overhang breaks off and tumbles)
    chop(lt, sh) {
      const cam = use(G), D = sh.dur, tD = wordAt(sh, "s5", /^chopped/i, 0.65) - 0.08; G.setAlt(3);
      const drops = [{ n: 2, t: tD }]; fxBegin(); tower(J, lt, 1, drops, { next: { n: 3, spawnT: tD + 0.6 } }); still(L, 3); fxEnd();
      const top = topP(J, 1); G.focus(top, 10); const k = ease(clamp(lt / D));
      frameTop(cam, J, 1, { dx: lerp(0.8, 0.4, k), up: lerp(1.0, 1.1, k), dist: lerp(6.0, 5.6, k), side: -0.5, lookUp: lerp(0.4, 0.0, sm(tD, tD + 1, lt)) });
      const pr = pressAt(lt, [tD]); rider(J, juno, padRise(J, lt, 1, drops), lt, { expr: lt > tD + 0.1 ? "shock" : "determined", armA: tapArm(pr), armB: [0.5, 0.4], press: pr });
      const cut = B(J, 2).cut, cp = V(gx(J, (cut.L + cut.R) / 2), topY(1) + BH / 2, DEPTH / 2);
      if (lt > tD) label(cp, "CHOPPED!", (lt - tD) / 0.4, "#ff9a9a", 92, -40, -170);
      // the overhang outline just before the drop: a dashed edge at the tower's side (the game's guide lines)
      if (lt < tD + 0.05 && lt > tD - 0.9) kit.draw((g) => { const a = sm(tD - 0.9, tD - 0.6, lt); const e = B(J, 1).x - B(J, 1).w / 2, p0 = kit.toScreen(V(gx(J, e), topY(1), DEPTH / 2)), p1 = kit.toScreen(V(gx(J, e), topY(1) + 1.2, DEPTH / 2));
        g.save(); g.globalAlpha = a * 0.9; g.setLineDash([22, 16]); g.strokeStyle = "#ffffff"; g.lineWidth = 8; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke(); g.restore(); });
      return R0({ capY: H * 0.8 });
    },

    // 9. Three perfect drops in a row, and your block grows wider. (floors 3, 4, 5: PERFECT!, PERFECT x2, PERFECT x3, WIDER!)
    perfect(lt, sh) {
      const cam = use(G), D = sh.dur; G.setAlt(4);
      const wr = wordAt(sh, "s6", /^row/i, 0.5), ts = [0.55, Math.max(1.15, wr - 0.45), Math.max(1.75, wr + 0.2)], drops = ts.map((t, i) => ({ n: 3 + i, t }));
      fxBegin(); const S = tower(J, lt, 2, drops, { next: { n: 6, spawnT: ts[2] + 0.4 } }); still(L, 6);
      for (const d of drops) { const age = lt - d.t; starsAt(J, d.n, age, B(J, d.n).w, undefined, d.n * 3); const b = B(J, d.n); G.showRing(J, gx(J, b.x), d.n * BH + BH / 2, b.w * U * 0.55 + clamp(age / 0.5) * 0.9, age / 0.5); }
      fxEnd(); const top = topP(J, padRise(J, lt, 2, drops)); G.focus(top, 10); const k = ease(clamp(lt / D));
      frameTop(cam, J, padRise(J, lt, 2, drops), { dx: lerp(0.4, 0.1, k), up: lerp(2.6, 2.4, k), dist: lerp(8.6, 8.0, k), lookUp: 0.2 });
      const pr = pressAt(lt, ts); rider(J, juno, padRise(J, lt, 2, drops), lt, { expr: lt > ts[2] ? "happy" : "determined", armA: lt > ts[2] + 0.2 ? [2.5, 0.3] : tapArm(pr), armB: [0.5, 0.4], press: pr });
      dropPops(J, lt, drops, { up: -20, widerBelow: true });
      return R0({ capY: H * 0.82 });
    },

    // 10. Lance: perfect, perfect, perfect. Into the clouds! (his gold tower racing up, the camera climbing with it, through
    // the cloud carpet: THE CLOUDS, the game's banner at floor 12)
    streak(lt, sh) {
      const cam = use(G), D = sh.dur, wi = wordAt(sh, "s7", /^into/i, 0.6), w = [/^perfect/i].length;
      const ws = tl.lines.find((l) => l.id === "s7").words.filter((x) => /^perfect/i.test(x.w)).map((x) => x.t - sh.t0);
      const ts = [ws[0] ?? 0.4, ws[1] ?? 0.9, ws[2] ?? 1.4, ...[0, 1, 2, 3, 4, 5, 6].map((i) => (ws[2] ?? 1.4) + 0.3 + i * Math.max(0.12, (wi - (ws[2] ?? 1.4) - 0.2) / 7))];
      const drops = ts.map((t, i) => ({ n: 5 + i, t })); fxBegin(); const S = tower(L, lt, 4, drops, { next: { n: 5 + ts.length, spawnT: ts[ts.length - 1] + 0.3 } }); still(J, 7);
      for (const d of drops) starsAt(L, d.n, lt - d.t, B(L, d.n).w, ["#ffffff", "#ffe36e", "#ffd23f"], d.n * 5, 6); fxEnd();
      const ny = padRise(L, lt, 4, drops), top = topP(L, ny); G.setAlt(Math.max(3, ny + 2), { clouds: true }); G.focus(top, 12);
      { const u = sm(wi - 0.25, wi + 0.7, lt), cy = lerp(Math.min(top.y + 0.2, DECK - 1.0), top.y + 1.6, u);   // below the cloud carpet looking up, then up through it
        aimC(cam, V(top.x + lerp(1.8, 1.2, ease(clamp(lt / D))), cy, 6.8), top.clone().add(V(0, lerp(0.7, 0.2, u), -0.5)), 50); G.clouds.visible = cy > DECK + 0.2; flash(0.9 * clamp(1 - Math.abs(cy - DECK - 0.2) / 0.5), "#ffffff"); }
      const pr = pressAt(lt, ts); rider(L, lance, ny, lt, { expr: "smug", armA: tapArm(pr), armB: [0.5, 0.4], press: pr });
      dropPops(L, lt, drops.slice(0, 3), { up: 150 });
      banner("THE CLOUDS", "Above the rooftops!", "#ffffff", lt - wi - 0.05, H * 0.12, 2.2);
      return R0({ capY: H * 0.82 });
    },

    // 11. But the higher you build, the faster they slide. (Juno at 33 in the deep blue, her block a blur with ghost copies)
    faster(lt, sh) {
      const cam = use(G), D = sh.dur, wf = wordAt(sh, "s8", /^faster/i, 0.7), drops = [{ n: 34, t: 0.75 }, { n: 35, t: wf - 0.1 }, { n: 36, t: D + 0.6 }];
      fxBegin(); const S = tower(J, lt, 33, drops); still(L, 37); for (const d of drops) starsAt(J, d.n, lt - d.t, B(J, d.n).w, undefined, d.n); fxEnd();
      const ny = padRise(J, lt, 33, drops), top = topP(J, ny); G.setAlt(ny + 2); G.focus(top, 12); const k = ease(clamp(lt / D));
      frameTop(cam, J, ny, { dx: lerp(0.6, 0.2, k), up: lerp(1.4, 1.6, k), dist: lerp(10.5, 9.5, k), fov: 50 }); shake(cam, 0.012, lt);
      const pr = pressAt(lt, drops.map((d) => d.t)); rider(J, juno, ny, lt, { expr: "determined", armA: tapArm(pr), armB: [0.5, 0.4], press: pr, sweat: 0 });
      speedLines(sm(wf - 0.6, wf, lt) * 0.8, lt);
      label(top.clone().add(V(0, 2.2, 0)), "FASTER!", (lt - wf + 0.1) / 0.4, "#ff9a7a", 110);
      return R0({ capY: H * 0.82 });
    },

    // 12. Wind gusts! Chop. Chop. Chop. (37, 38, 39: the blocks swaying in the gusts, three big overhangs tumbling away)
    wind(lt, sh) {
      const cam = use(G), D = sh.dur, cw = tl.lines.find((l) => l.id === "s9").words.filter((x) => /^chop/i.test(x.w)).map((x) => x.t - sh.t0);
      const ts = [cw[0] ?? 0.9, cw[1] ?? 1.5, cw[2] ?? 2.1].map((t) => t - 0.06), drops = ts.map((t, i) => ({ n: 37 + i, t }));
      fxBegin(); tower(J, lt, 36, drops, { next: { n: 40, spawnT: ts[2] + 0.25 } }); still(L, 41); fxEnd();
      const ny = padRise(J, lt, 36, drops), top = topP(J, ny); G.setAlt(ny + 2); G.focus(top, 12); const k = ease(clamp(lt / D));
      frameTop(cam, J, ny, { dx: lerp(-0.4, 0.2, k), up: lerp(1.2, 1.4, k), dist: lerp(7.6, 7.2, k), lookUp: 0.2, fov: 52 }); hand(cam, 0.05, lt * 2);
      const pr = pressAt(lt, ts); rider(J, juno, ny, lt, { expr: lt > ts[0] ? "shock" : "worried", armA: tapArm(pr), armB: [0.5, 0.4], press: pr, sweat: lt > ts[1] ? 1 : 0 });
      windFx(sm(0, 0.3, lt), lt, 1); banner("WIND GUSTS!", "Watch the swaying blocks", "#bfe8ff", lt - 0.05, H * 0.2, Math.max(1.4, ts[0] - 0.1));
      ts.forEach((t, i) => { const c = B(J, 37 + i).cut; label(V(gx(J, (c.L + c.R) / 2), topY(36 + i) + BH / 2, DEPTH / 2), "CHOP!", (lt - t) / 0.3 * clamp((t + 0.42 - lt) / 0.08), "#ff9a9a", 100, 0, -150); });
      return R0({ capY: H * 0.82 });
    },

    // 13. Juno's tower, down to a sliver. (43 floors; the top is 39 px wide; Lance cruising next door at full width)
    sliver(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setAlt(45);
      fxBegin(); tower(J, lt, 43, [], { next: { n: 44, spawnT: 99 } }); tower(L, lt, 44, [], { next: { n: 45, spawnT: -0.5 } }); fxEnd();
      const top = topP(J, 43); G.focus(top, 14);
      aimC(cam, top.clone().add(V(lerp(-1.2, -1.6, k), lerp(0.5, 0.7, k), lerp(4.2, 4.8, k))), top.clone().add(V(-0.3, 0.1, -0.6)), 46);
      rider(J, junoHi, 43, lt, { expr: "worried", sweat: 1 }); rider(L, lance, 44, lt, { expr: "smug" });
      const ws = wordAt(sh, "s10", /^sliver/i, 0.75); label(top.clone().add(V(0, -0.4, DEPTH / 2)), "SLIVER", (lt - ws) / 0.4, "#ff9a9a", 92, 150, 40);
      kit.sweat(head(junoHi).add(V(0.3, 0.1, 0)), lt, sm(0.2, 0.5, lt));
      return R0({ post: dofTo(top, 0.0005, 0.005), capY: H * 0.84 });
    },

    // 14. Then, a glowing power block. Slow-mo! (the cyan block with the clock badge and its name over it: she lands it)
    power(lt, sh) {
      const cam = use(G), D = sh.dur, tD = wordAt(sh, "s11", /^slow/i, 0.75) - 0.12; G.setAlt(46);
      const drops = [{ n: 44, t: tD }]; fxBegin(); const S = tower(J, lt, 43, drops, { next: { n: 45, spawnT: tD + 0.5 }, slow: [45, 50] }); still(L, 45);
      const b = B(J, 44), cp = V(gx(J, b.x), topY(43) + BH / 2, 0); burstAt(cp.clone().add(V(0, 0, DEPTH / 2)), lt - tD, [SPD.slow.col, "#ffffff"], 7, 40, 4, 0.8, 1); G.showRing(J, cp.x, cp.y, 0.3 + clamp((lt - tD) / 0.6) * 2.4, (lt - tD) / 0.6, SPD.slow.col); fxEnd();
      const ny = padRise(J, lt, 43, drops), top = topP(J, ny); G.focus(top, 12); const k = ease(clamp(lt / D));
      frameTop(cam, J, ny, { dx: lerp(0.9, 0.5, k), up: lerp(1.3, 1.5, k), dist: lerp(8.4, 7.6, k), lookUp: 0.3 });
      const pr = pressAt(lt, [tD]); rider(J, juno, ny, lt, { expr: lt > tD ? "happy" : "surprised", armA: tapArm(pr), armB: [0.5, 0.4], press: pr });
      if (S.slide && S.slide.sp) { const sp = slideP(J, S.slide).add(V(0, 0.3, 0)), sx = kit.toScreen(sp)[0]; if (sx > 150 && sx < W - 150) label(sp, "SLOW-MO", 1, SPD.slow.col, 64, 0, -70, 0); }   // the game writes the power's name over the sliding block
      dropPops(J, lt, drops, { up: 140, spUp: 0 });
      return R0({ capY: H * 0.82 });
    },

    // 15. Six slow drops. Just enough to reach space. (45 to 49 in a row, the x6 counter running down; 49: CLOSE ONE!)
    six(lt, sh) {
      const cam = use(G), D = sh.dur, ts = [0.35, 0.8, 1.25, 1.7, Math.min(D - 0.45, 2.2)], drops = ts.map((t, i) => ({ n: 45 + i, t }));
      fxBegin(); tower(J, lt, 44, drops, { slow: [45, 50], next: { n: 50, spawnT: ts[4] + 0.3 } }); tower(L, lt, 46, [{ n: 47, t: 0.6 }, { n: 48, t: 1.4 }, { n: 49, t: 2.2 }]);
      for (const d of drops) { const ev = JUNO.ev.find((e) => e.n === d.n); if (ev.k === "perfect") starsAt(J, d.n, lt - d.t, B(J, d.n).w, undefined, d.n); } fxEnd();
      const ny = padRise(J, lt, 44, drops), top = topP(J, ny); G.setAlt(ny + 2); G.focus(top, 12); const k = ease(clamp(lt / D));
      frameTop(cam, J, ny, { dx: lerp(-0.8, -0.4, k), up: lerp(1.3, 1.5, k), dist: lerp(7.4, 7.0, k), lookUp: 0.2, fov: 50 });
      const pr = pressAt(lt, ts); rider(J, juno, ny, lt, { expr: "determined", armA: tapArm(pr), armB: [0.5, 0.4], press: pr });
      rider(L, lance, padRise(L, lt, 46, [{ n: 47, t: 0.6 }, { n: 48, t: 1.4 }, { n: 49, t: 2.2 }]), lt, { expr: "smug", press: pressAt(lt, [0.6, 1.4, 2.2]), armA: tapArm(pressAt(lt, [0.6, 1.4, 2.2])) });
      let left = 6; for (const t of ts) if (lt >= t) left--; slowPill(left, sm(0, 0.2, lt), W / 2, H * 0.14);
      dropPops(J, lt, drops.slice(4), { up: 150, noPerfect: true });
      const w6 = wordAt(sh, "s12", /^six/i, 0.1);
      return R0({ capY: H * 0.84 });
    },

    // 16. Forty-nine each. Lance goes first. (both towers side by side, high in the dark blue, the 49s)
    tie(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setAlt(50);
      fxBegin(); tower(L, lt, 49, [], { next: { n: 50, spawnT: 0.6 } }); tower(J, lt, 49, [], { noSlide: true }); fxEnd();
      const tL = topP(L, 49), tJ = topP(J, 49); G.focus(tL, 14);   // past Lance (near) to Juno (far), both on 49
      { const c = V(lerp(-14.2, -13.6, k), tL.y + lerp(2.1, 2.3, k), lerp(2.8, 2.5, k)); aimC(cam, c, V(c.x + 9.46, tL.y + 0.2, c.z - 3.26), 42); }
      rider(L, lance, 49, lt, { expr: "smug" }); rider(J, juno, 49, lt, { expr: "determined" });
      const w4 = wordAt(sh, "s13", /^each/i, 0.3), wl = wordAt(sh, "s13", /^lance/i, 0.6);
      tag(topP(L, 49).add(V(0.4, -0.1, DEPTH / 2)), "49", (lt - 0.1) / 0.4, "#ffd23f", 90); tag(topP(J, 49).add(V(0, -0.6, DEPTH / 2)), "49", (lt - w4) / 0.4, "#ff8ac0", 76, -40, 0);
      if (lt > wl - 0.1) label(head(lance).add(V(0, 0.6, 0)), "LANCE FIRST", (lt - wl) / 0.4, "#ffd23f", 66, 0, -30);
      return R0({ capY: H * 0.82 });
    },

    // 17. Too fast... missed! (his block a gold blur; he taps a beat late and it sails off the end)
    lmiss(lt, sh) {
      const cam = use(G), D = sh.dur, tM = wordAt(sh, "s14", /^missed/i, 0.7) - 0.12; G.setAlt(51);
      fxBegin(); const S = tower(L, lt, 49, [], { miss: { n: 50, t: tM, d: LANCE_MISS_D } }); still(J, 49); fxEnd();
      const top = topP(L, 49); G.focus(top, 12); const k = ease(clamp(lt / D));
      frameTop(cam, L, 49, { dx: lerp(-0.4, 0.4, k), up: lerp(1.2, 0.8, sm(tM, D, lt)), dist: lerp(6.6, 7.4, sm(tM, D, lt)), side: 0.6, lookUp: lerp(0.4, -0.5, sm(tM, D, lt)) }); if (lt > tM) shake(cam, 0.04 * clamp(1 - (lt - tM) * 2), lt);
      const pr = pressAt(lt, [tM]); rider(L, lanceHi, 49, lt, { expr: lt > tM + 0.1 ? "shock" : "grin", armA: lt > tM + 0.2 ? [2.4, 0.3] : tapArm(pr), armB: lt > tM + 0.2 ? [2.3, 0.3] : [0.5, 0.4], press: pr });
      const wt = wordAt(sh, "s14", /^fast/i, 0.4); if (S.slide) label(slideP(L, S.slide).add(V(0, 0.5, DEPTH / 2)), "TOO FAST", (lt - wt) / 0.3 * clamp((tM - lt) / 0.1), "#ff9a7a", 80, 0, -60);
      if (lt > tM) label(top.clone().add(V(0, 2.4, 0)), "MISSED!", (lt - tM) / 0.3, "#ff5a5a", 120);
      return R0({ capY: H * 0.82 });
    },

    // 18. Juno waits... waits... now! (slow motion: her face, the block crawling over the sliver, the tap)
    slowmo(lt, sh) {
      const cam = use(G), D = sh.dur, tN = wordAt(sh, "s15", /^now/i, 0.85); G.setAlt(51);
      const tD = tN + 0.05, kf = 0.35;   // film slow motion on top of the game's SLOW-MO
      fxBegin(); const S = tower(J, lt, 49, [{ n: 50, t: tD, d: -3 }], { k: kf, slow: [45, 50] }); still(L, 49); fxEnd();
      const top = topP(J, 49); G.focus(top, 10); const k = ease(clamp(lt / D));
      // over her shoulder, looking down at the sliver and the block coming across it
      aimC(cam, top.clone().add(V(lerp(1.6, 0.8, k), lerp(0.75, 0.85, k), lerp(6.0, 3.6, k))), top.clone().add(V(lerp(-0.3, 0.1, k), 0.55, -0.6)), 44);
      const pr = pressAt(lt, [tN]); rider(J, junoHi, 49, lt, { expr: lt > tN ? "grin" : "determined", armA: tapArm(pr), armB: [0.5, 0.4], press: pr, sweat: 1 });
      kit.sweat(head(junoHi).add(V(0.3, 0.12, 0)), lt, 1);
      const w1 = sh.lines[0].words.filter((x) => /^waits/i.test(x.w)).map((x) => x.t - sh.t0);
      return R0({ post: dofTo(top, 0.0006, 0.006), capY: H * 0.84, fx: { vignette: 0.32 } });
    },

    // 19. Perfect! Outer space! (it lands dead on: PERFECT!, 50 FLOORS!, the OUTER SPACE banner, stars bursting; pull back)
    space(lt, sh) {
      const cam = use(G), D = sh.dur, tD = -0.05, wo = wordAt(sh, "s16", /^outer/i, 0.55); G.setAlt(52);
      const drops = [{ n: 50, t: tD }]; fxBegin(); tower(J, lt, 49, drops, { noSlide: true }); still(L, 49);
      const b = B(J, 50), cp = V(gx(J, b.x), topY(49) + BH / 2, DEPTH / 2); starsAt(J, 50, lt - tD, b.w, undefined, 50, 14, 0.8, 360);
      burstAt(topP(J, 50).add(V(0, 0.9, -0.7)), lt - wo + 0.05, ["#ff5a5a", "#ffd23f", "#5dff8a", "#4fc3f7", "#ff8ad8"], 9, 90, 6, 1.4, 2.5); fxEnd();
      const top = topP(J, 50); G.focus(top, 16); const k = ease(clamp((lt - 0.3) / (D - 0.3)));
      aimC(cam, top.clone().add(V(lerp(1.0, 3.5, k), lerp(0.9, 3.0, k), lerp(5.0, 13.5, k))), top.clone().add(V(lerp(0, -1.2, k), lerp(0.4, -1.0, k), 0)), lerp(48, 52, k));
      rider(J, juno, 50, lt, { expr: "laugh", armA: [2.6 + Math.sin(lt * 9) * 0.15, 0.2], armB: [2.5 + Math.sin(lt * 8) * 0.15, 0.2], bounce: Math.abs(Math.sin(lt * 8)) * 0.06 }); rider(L, lance, 49, lt, { expr: "shock" });
      flash(0.5 * (1 - lt / 0.25)); gpop(cp.clone().add(V(0, -0.3, 0)), "PERFECT!", "#fff6b0", 92, lt - tD, 1.0, 0);
      banner("OUTER SPACE", "Zero-gravity construction!", "#d2b0ff", lt - wo + 0.1, H * 0.2, 3.0, 130);
      gpop(cp.clone().add(V(0, -0.9, 0)), "50 FLOORS!", "#7de8ff", 80, lt - wo - 0.4, 1.6, 0);
      return R0({ capY: H * 0.84 });
    },

    // 20. Juno, fifty. Lance, forty-nine. (the results card over the two towers in space)
    results(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setAlt(53);
      fxBegin(); still(J, 50); still(L, 49); fxEnd(); const mid = V(0, topY(49), 0); G.focus(mid, 16);
      aimC(cam, mid.clone().add(V(lerp(-1, 1, k), lerp(-2.6, -2.2, k), 19)), mid.clone().add(V(0, -0.6, 0)), 52);
      rider(J, juno, 50, lt, { expr: "happy", armA: [2.5, 0.3], armB: [2.4, 0.3] }); rider(L, lance, 49, lt, { expr: "sad" });
      const wj = wordAt(sh, "s17", /^fifty/i, 0.3), wl = wordAt(sh, "s17", /^forty/i, 0.75);
      kit.draw((g) => { const a = sm(0, 0.25, lt), x0 = 90, w = W - 180, y0 = 250, h = 560; g.save(); g.globalAlpha = a; g.fillStyle = "rgba(14,10,40,.94)"; g.beginPath(); g.roundRect(x0, y0, w, h, 44); g.fill(); g.strokeStyle = "#ffd23f"; g.lineWidth = 7; g.stroke();
        g.font = gfont(84); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd23f"; g.fillText("HEIGHT", W / 2, y0 + 92); g.restore();
        [["JUNO", "50", "#ff8ac0", wj, "OUTER SPACE"], ["LANCE", "49", "#ffd23f", wl, "STRATOSPHERE"]].forEach(([nm, sc, col, t, z], i) => { const ra = sm(t - 0.1, t + 0.2, lt) * a, y = y0 + 230 + i * 190; if (ra <= 0) return; g.save(); g.globalAlpha = ra;
          if (i === 0) { g.fillStyle = "rgba(255,210,63,.16)"; g.beginPath(); g.roundRect(x0 + 24, y - 82, w - 48, 164, 30); g.fill(); }
          g.fillStyle = col; g.beginPath(); g.roundRect(x0 + 50, y - 60, 20, 120, 10); g.fill(); g.textAlign = "left"; g.textBaseline = "middle"; g.font = gfont(86); g.fillStyle = "#ffffff"; g.fillText(nm, x0 + 100, y - 14);
          g.font = gfont(38); g.fillStyle = i ? "#9fd8ff" : "#d2b0ff"; g.fillText(z, x0 + 104, y + 50); g.textAlign = "right"; g.font = gfont(120); g.fillStyle = i ? "#ffffff" : "#ffd23f"; g.fillText(sc, x0 + w - 60, y + 4); g.restore(); }); });
      if (lt > wj) kit.confetti(lt - wj, clamp((lt - wj + 0.1) * 3));
      return R0({ capY: H * 0.84 });
    },

    // 21. Lance even paid thirty coins for a second chance. Missed again. (the game's second-chance card, the steel beam, and
    // the next block sails straight past; Lance fuming)
    fume(lt, sh) {
      const cam = use(G), D = sh.dur, wm = wordAt(sh, "s18", /^missed/i, 0.7), tM = wm - 0.1, wc = wordAt(sh, "s18", /^second/i, 0.5); G.setAlt(51);
      const card = lt < wc + 0.4;
      fxBegin(); tower(L, lt, 49, [], { miss: { n: 50, t: tM, d: -330 }, mod: (b, i) => { if (i === 49 && !card) b.rescue = 1; } }); still(J, 50); fxEnd();
      const top = topP(L, 49); G.focus(top, 12); const k = ease(clamp(lt / D));
      aimC(cam, top.clone().add(V(lerp(0.9, 0.6, k), lerp(1.4, 1.1, k), lerp(5.4, 4.6, k))), top.clone().add(V(0.1, 1.05, -0.8)), 48);
      const pr = pressAt(lt, [tM]); rider(L, lanceHi, 49, lt, { expr: lt > tM + 0.15 ? "angry" : "grimace", fume: sm(tM + 0.2, tM + 0.8, lt), armA: lt > tM + 0.15 ? [0.6, 1.2] : tapArm(pr), armB: lt > tM + 0.15 ? [0.6, 1.2] : [0.5, 0.4], press: pr, sweat: lt < tM ? 1 : 0 });
      // the steel beam along the bottom of his top floor (the game draws it on the rescued block)
      if (!card) kit.draw((g) => { const b = B(L, 49), a = sm(wc + 0.4, wc + 0.55, lt), p0 = kit.toScreen(V(gx(L, b.x - b.w / 2), topY(48) + 12 * U, DEPTH / 2 + 0.01)), p1 = kit.toScreen(V(gx(L, b.x + b.w / 2), topY(48), DEPTH / 2 + 0.01)); g.save(); g.globalAlpha = a; g.fillStyle = "#8a97ad"; g.fillRect(p0[0], p0[1], p1[0] - p0[0], p1[1] - p0[1]); g.fillStyle = "#c9d3e3"; g.fillRect(p0[0], p0[1], p1[0] - p0[0], 6); g.fillStyle = "#4a5468"; for (let x = p0[0] + 16; x < p1[0] - 8; x += 36) { g.beginPath(); g.arc(x, (p0[1] + p1[1]) / 2 + 2, 5, 0, TAU); g.fill(); } g.restore(); });
      if (!card) banner("RESCUED!", "Steel beam reinforced. Keep stacking!", "#7dffb0", lt - wc - 0.4, H * 0.2, Math.max(0.5, tM - wc - 0.45));
      if (lt > tM) label(top.clone().add(V(0, 2.5, 0)), "MISSED AGAIN!", (lt - tM) / 0.3, "#ff5a5a", 100);
      // the second-chance card (the game's: title, line, countdown, the Continue button with its price)
      if (card) kit.draw((g) => { const a = Math.min(sm(0, 0.2, lt), 1 - sm(wc + 0.3, wc + 0.4, lt)), x0 = 120, w = W - 240, y0 = 140, h = 630, pressT = wc + 0.1; if (a <= 0) return;
        g.save(); g.globalAlpha = a; g.fillStyle = "rgba(10,10,28,.95)"; g.beginPath(); g.roundRect(x0, y0, w, h, 46); g.fill(); g.strokeStyle = "rgba(255,255,255,.25)"; g.lineWidth = 4; g.stroke();
        g.textAlign = "center"; g.textBaseline = "middle"; g.font = gfont(82); g.fillStyle = "#ffffff"; g.fillText("Second chance?", W / 2, y0 + 96);
        g.font = "800 40px Nunito, sans-serif"; g.fillStyle = "#c8d0ee"; g.fillText("A steel beam will reinforce", W / 2, y0 + 180); g.fillText("your tower.", W / 2, y0 + 228);
        g.font = gfont(120); g.fillStyle = "#ffffff"; g.fillText(String(Math.max(1, 5 - Math.floor(lt * 1.2))), W / 2, y0 + 350);
        const bp = lt > pressT ? 0.94 : 1; g.translate(W / 2, y0 + 520); g.scale(bp, bp); g.fillStyle = lt > pressT ? "#ffe36e" : "#ffd23f"; g.beginPath(); g.roundRect(-300, -64, 600, 128, 64); g.fill();
        g.font = gfont(64); g.fillStyle = "#1a1030"; g.fillText("Continue", -40, 4); g.fillStyle = "#c98a00"; g.beginPath(); g.arc(150, 0, 30, 0, TAU); g.fill(); g.fillStyle = "#ffe07a"; g.beginPath(); g.arc(150, 0, 21, 0, TAU); g.fill(); g.fillStyle = "#1a1030"; g.fillText("30", 230, 4); g.restore(); });
      return R0({ post: dofTo(head(lanceHi), 0.0008, 0.007), capY: H * 0.82 });
    },
  };
  const XF = { intro: 0.3 };
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { hideAll(); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "STACK IT TO SPACE.", chips: [["SKY STACK", "#ffd23f"]], tFree: a.t + 0.05, genres: [wt(a, /^sky/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
