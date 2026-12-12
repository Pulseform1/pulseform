// LAST BRICK. Brick Blitz on a giant neon playfield at sunset: three balls each, top score wins. Cold open on Nina (eight,
// the free Neon paddle) with her last ball held on the edge of her paddle, burning, the CYCLOPS down to its last sliver of
// health; she needs 37 to beat Vance (Royal paddle, never loses); it freezes and rewinds. Smash every brick, never drop
// the ball. Red bricks explode and set off their neighbours. Every fifth level a boss: the Cyclops. Vance went first:
// 300. Nina's turn: five red bricks in a row, one chain (the game's Chain Reaction trophy). Then the Cyclops zaps her
// paddle (it shrinks), two balls gone: last ball. But the boss level's two purple bricks always drop a power-up: CATCH and
// FIREBALL. Catch holds the ball where it lands, and the nearer the edge the wider it flies; Fireball goes straight
// through the orbs and hits the boss three times as hard. She catches it on the very edge, lines up, lets go: through an
// orb (+1), into the eye (+1, the last 3 health), the Cyclops (+25), level clear (+10): 301 to 300. Vance goes as purple
// as the power-up bricks. The chain reactions are run by sim.js with the game's own rules.
import * as THREE from "three";
import { run, warmUp, pyramid, stripes, bossRow, bossHp, bossAt, hue0, padW, speedOf, PY as GPY } from "./sim.js";
import { createBlitzArena, gw, S, PU, BPAL, brickCol } from "../../sets/blitzarena.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const tmap = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } const n = ks.length - 1; return ks[n][1] + (t - ks[n][0]) * ((ks[n][1] - ks[n - 1][1]) / (ks[n][0] - ks[n - 1][0])); };

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const UP = (o, k = 1.25) => ({ ...o, h: o.h * k, headR: o.headR * k, bw: o.bw * k, bh: o.bh * k });
const NINAS = { ...BIG, h: 0.96, headR: 0.29, bw: 0.42, bh: 0.35, top: "#3ec5ff", bottom: "#3a2a6a", split: 0.36, pattern: "hoodie", patC: "#ff5fa2", belt: "#2a2020",
  hat: "headband", hatC: "#ff5fa2", band: "#ffffff", hair: "ponytail", hairC: "#3a2418", freckles: true, brows: "#3a2016" };
const VANCES = { ...BIG, h: 1.4, headR: 0.3, bw: 0.56, bh: 0.58, top: "#7a4ae0", bottom: "#2a2a3a", split: 0.3, pattern: "tee", patC: "#ffe36e", shirt: "#ffe36e", belt: "#1a1020",
  hat: "cap", hatC: "#ffe36e", band: "#7a4ae0", hair: "spiky", hairC: "#2a2222", brows: "#1a1414", shades: "#2a2440" };
const FOLK = (i) => ({ ...BIG, h: 1.12 + (i % 3) * 0.08, headR: 0.27, bw: 0.48, bh: 0.56, top: ["#ff8ad8", "#3ec5ff", "#ffd23f", "#7dffb0", "#a05aff", "#ff8a3a", "#ffffff", "#3a8ae8"][i % 8], bottom: ["#2a3a5a", "#3a3a4a", "#5a4a3a"][i % 3], split: 0.3,
  pattern: ["tee", "hoodie", "stripes", "plaid", "tee", "hoodie", "stripes", "plaid"][i % 8], patC: "#f4f0e6", shirt: "#f2f0ea", belt: "#2a2020", hat: ["cap", "none", "none", "headband", "none", "cap", "none", "headband"][i % 8],
  hatC: ["#3a6ab8", "#000", "#000", "#ffd23f", "#000", "#c8323a", "#000", "#5ff3ff"][i % 8], band: "#8a2a2e", hair: ["tuft", "bangs", "curly", "sides", "ponytail", "spiky", "long", "tuft"][i % 8],
  hairC: ["#2a2222", "#5a3a22", "#1a1a2a", "#c8a050", "#6a3a22", "#2a2222", "#d8783a", "#3a2a22"][i % 8], brows: "#2a2222" });

export async function makeShots(renderer, tl) {
  const G = createBlitzArena();
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, laughTears: 0, ...o });
  const nina = mk(UP(NINAS), { res: 1.6 }), ninaHi = mk(UP(NINAS), { res: 3.2 }), vance = mk(UP(VANCES), { res: 1.6 }), vanceHi = mk(UP(VANCES), { res: 3.2 });
  const folk = Array.from({ length: 9 }, (_, i) => mk(UP(FOLK(i)), { res: 1.1 }));
  const SHt = (id) => tl.shots.find((s) => s.id === id), WA = (shot, line, re, f) => (SHt(shot) ? wordAt(SHt(shot), line, re, f) : 1);

  // ------------------------------------------------------------------ the runs (sim.js: the game's rules)
  // Vance, level 1 (Warm-Up): served from the middle, the bot plays
  const R1 = run({ level: 1, bricks: warmUp(), pad: 640, T: 8, launchAt: 0.2, seed: 11, tLevel0: 4 });
  // Vance, level 2 (Pyramid): the ball on its way up into the middle explosive of three
  const bAim = (x0, y0, tx, ty, sp) => { const dx = tx - x0, dy = ty - y0, d = Math.hypot(dx, dy); return { x: x0, y: y0, vx: dx / d * sp, vy: dy / d * sp }; };
  const R2 = run({ level: 2, bricks: pyramid(), ball: bAim(520, 600, 55 + 5 * 98 + 46, 100 + 4 * 38 + 32, speedOf(2, 60)), pad: 520, T: 3, tLevel0: 60, seed: 3 });
  // Nina, level 3 (Stripes): into the first of five explosives side by side
  const R3 = run({ level: 3, bricks: stripes(), ball: bAim(350, 600, 55 + 4 * 98 + 46, 100 + 4 * 38 + 32, speedOf(3, 60)), pad: 350, T: 3, tLevel0: 60, seed: 5, score0: 118 });
  const blasts2 = R2.ev.filter((e) => e.k === "blast"), blasts3 = R3.ev.filter((e) => e.k === "blast");

  // ------------------------------------------------------------------ the boss level (level 5, the CYCLOPS; 24 health)
  const LV = 5, HPMAX = bossHp(LV), ROW = bossRow();
  const PADW = padW(LV), BSP = speedOf(LV, 60);
  // the climax: the ball held on the right edge of the paddle (off +86: the launch angle .95 rad), the paddle at 267, so the
  // shot goes through the orb ring and into the Cyclops near the right end of its sway
  const CL = { pad: 966, off: -80 }, A = -0.95 * 80 / 83, VX = Math.sin(A), VY = -Math.cos(A), BX0 = CL.pad + CL.off, BY0 = GPY - 11 - 2;
  const BOSS_HIT = { x: 330, y: 222 };
  const dist0 = Math.hypot(BOSS_HIT.x - BX0, BOSS_HIT.y - BY0), gHit = (dist0 - 69) / BSP, gOrb = (dist0 - 112) / BSP;
  const ballAtG = (g) => (g <= 0 ? [BX0, BY0] : [BX0 + VX * BSP * Math.min(g, gHit), BY0 + VY * BSP * Math.min(g, gHit)]);
  // the orb the shot burns through: the one sitting on the path where it crosses the ring
  const orbAng = Math.atan2(ballAtG(gOrb)[1] - BOSS_HIT.y, ballAtG(gOrb)[0] - BOSS_HIT.x), RAGE = 1 - 3 / HPMAX, ROTR = 0.7 + RAGE * 0.8;
  const ORB_I = 3, rotAt = (g) => orbAng - ORB_I / 8 * TAU + (g - gOrb) * ROTR;
  const bossClimax = (g, t) => ({ x: BOSS_HIT.x - (g - gHit) * 8, y: BOSS_HIT.y + Math.sin(t * 1.3) * 3, rot: rotAt(g), t });
  // the boss-level bricks left at the end: steel at both ends, and a few more
  const ROW_END = ROW.filter((b) => b.t === "s" || b.c === 1 || b.c === 10 || b.c === 9);
  const ROW_MID = ROW.filter((b) => b.t !== "p" || true);

  // ------------------------------------------------------------------ drawing helpers
  const C3 = (h) => new THREE.Color(h);
  const resetAll = () => { G.showBricks([]); G.showBalls([]); G.showCaps([]); G.setBoss(null); G.showBolts([]); G.showRings([]); G.showShards([], 0); G.setHp(0, "", false); G.sparks.clear(); G.sparks.done(); G.bigSparks.clear(); G.bigSparks.done(); G.setPaddle(640, { vis: false }); G.sparks.p.material.size = 0.3; G.bigSparks.p.material.size = 0.9; };
  // blast particles (the game's burst: yellow, orange, red, pink; 24 of them, falling) and brick-break sparks
  const burst = (pool, x, y, age, seed, n = 24, sp = 520, cols = ["#fff3a8", "#ffb347", "#ff5a2e", "#ff2e6a"], life = 0.55, grav = 300) => { if (age < 0 || age > life) return;
    for (let j = 0; j < n; j++) { const a = hsh(seed, j) * TAU, v = sp * (0.3 + 0.7 * hsh(seed, j, 2)), d = (1 - Math.exp(-4 * age)) / 4; const gx = x + Math.cos(a) * v * d, gy = y + Math.sin(a) * v * d + grav * age * age;
      pool.add(gw(gx, gy, 0.3 + (hsh(seed, j, 3) - 0.5) * 1.2), C3(cols[j % cols.length]), 1.6 * (1 - age / life)); } };
  // a sim run at game time g: bricks, shards, rings, particles, ball(s), paddle; o: { skin, ball: false, bricks: fn(list) }
  const showRun = (Rr, g, o = {}) => { const s = Rr.at(g); let list = Rr.bricksAt(g); if (o.bricks) list = o.bricks(list); G.showBricks(list, g); G.showShards(Rr.breaks(g), g);
    const bl = Rr.blasts(g); G.showRings(bl.map((e) => ({ x: e.x, y: e.y, R: 150, k: (g - e.t) / 0.45, col: "#ffb347", w: 14 })));
    G.bigSparks.clear(); for (const e of bl) burst(G.bigSparks, e.x, e.y, g - e.t, e.x * 0.13 + e.t); G.bigSparks.done();
    G.sparks.clear(); for (const e of Rr.ev) { if (e.t > g) break; if (e.k === "break") burst(G.sparks, Rr.bricks[e.id].x + 46, Rr.bricks[e.id].y + 16, g - e.t, e.id + 0.5, 7, 240, [brickCol(Rr.bricks[e.id].t, Rr.bricks[e.id].hue), "#ffffff"], 0.45, 500); } G.sparks.done();
    if (o.ball !== false && s.balls[0]) G.showBalls([{ x: s.balls[0][0], y: s.balls[0][1], tr: Rr.trail(g, 12), fire: o.fire }]);
    G.setPaddle(o.padX ?? s.pad, { skin: o.skin || "neon", w: o.w, catch: o.catch }); return s; };
  // a player on the paddle (feet on its deck, a little behind the ball's plane)
  const rider = (c, gx, o = {}) => P(c, { pos: G.deck(gx).add(V(o.dx || 0, 0, 0)), dir: o.dir ?? 1, expr: "determined", armA: [1.0, 0.6], armB: [1.0, 0.6], ...o });
  const hud = (o) => G.hud.set({ skin: "neon", lives: 3, level: 1, score: 0, ...o });
  // the bleacher's front row, in world space (stand-local x along the row)
  const standPt = (x, row = 0, dz = 0.45) => { G.stand.updateMatrixWorld(true); return G.stand.localToWorld(V(x, 0.45 + row * 0.5 - 0.45, -row * 1.2 + dz)); };
  const crowd = (lt, f = () => ({}), dz = 1.3) => folk.forEach((c, i) => { const p = standPt(-6 + i * 1.5, 0, dz); p.y = 0; P(c, { pos: p, dir: i % 2 ? 1 : -1, expr: "happy", armA: [0.4, 0.3], armB: [0.4, 0.3], t: lt, ...f(i, p) }); });
  const cheerO = (lt, i) => ({ expr: "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.07, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });
  const watchO = (lt, i) => ({ expr: i % 3 ? "neutral" : "smile", look: [0, 0.4], armA: [0.5, 0.4], armB: [0.5, 0.4] });

  // ------------------------------------------------------------------ 2D: labels, game-style pops and banners
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); const hw = Math.min(W / 2 - 10, text.length * px * 0.3 + 30); kit.ink(g, text, clamp(x + dx, hw, W - hw), y + dy, px * s, col, rot, clamp(k * 4)); });
  const inkAt = (text, x, y, px, col, a, rot = -0.04) => kit.draw((g) => { if (a <= 0) return; kit.ink(g, text, x, y, px * (0.7 + 0.3 * eo(a * 3)), col, rot, clamp(a * 5)); });
  const gfont = (px) => `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`;
  const gtext = (g, s, x, y, px, col, a = 1, stroke = 0.16) => { g.save(); g.globalAlpha = a; g.font = gfont(px); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * stroke; g.strokeStyle = "rgba(8,4,26,.9)"; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.restore(); };
  // a pop like the game's (K.pop): springs in, drifts up, fades
  const gpop = (p, text, col, px, a, dur = 1.2, dy0 = 0) => kit.draw((g) => { if (a < 0 || a > dur) return; const [x, y] = kit.toScreen(p), s = a < 0.12 ? 0.5 + 0.5 * a / 0.12 : 1 + 0.06 * Math.exp(-a * 6), f = a > dur - 0.3 ? (dur - a) / 0.3 : 1;
    g.save(); g.translate(clamp(x, px * text.length * 0.36 + 30, W - px * text.length * 0.36 - 30), y + dy0 - a * 50); g.scale(s, s); gtext(g, text, 0, 0, px, col, clamp(f)); g.restore(); });
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.35 ? Math.max(0, (dur - a) / 0.35) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = gfont(px); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  // the game's trophy banner (drawBanners): a dark pill with a gold edge, the cup, the trophy and "+30 coins", sliding down
  const trophy = (a, y0 = 250, text = "Trophy: Chain Reaction", sub = "+30 coins", col = "#ffcf3a") => kit.draw((g) => { if (a < 0) return; const k = Math.min(1, a / 0.25), y = y0 + 60 * (1 - Math.pow(1 - k, 3)), w = 1000, h = 150;
    g.save(); g.globalAlpha = k; g.fillStyle = "rgba(12,8,34,.94)"; g.beginPath(); g.roundRect(W / 2 - w / 2, y, w, h, 40); g.fill(); g.strokeStyle = col; g.lineWidth = 6; g.stroke();
    const ix = W / 2 - w / 2 + 74, iy = y + h / 2; g.fillStyle = col; g.globalAlpha = k * 0.18; g.beginPath(); g.arc(ix, iy, 44, 0, TAU); g.fill(); g.globalAlpha = k;
    g.beginPath(); g.moveTo(ix - 20, iy - 20); g.lineTo(ix + 20, iy - 20); g.lineTo(ix + 14, iy + 4); g.quadraticCurveTo(ix, iy + 14, ix - 14, iy + 4); g.closePath(); g.fill(); g.fillRect(ix - 4, iy + 8, 8, 12); g.fillRect(ix - 14, iy + 18, 28, 6);
    g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.font = gfont(50); g.fillText(text, W / 2 - w / 2 + 140, y + 50); g.fillStyle = col; g.font = "800 42px Nunito, sans-serif"; g.fillText(sub, W / 2 - w / 2 + 140, y + 104); g.restore(); });
  // the boss intro (the game's red WARNING band with its chevrons; WARNING slides in from the left, the name from the right)
  const warnBand = (a, name = "CYCLOPS", yc = H * 0.3, dur = 2.6) => kit.draw((g) => { if (a < 0 || a > dur) return; const al = Math.min(1, a / 0.25, (dur - a) / 0.3), sl = (1 - Math.min(1, a / 0.35)) * 600, hb = 250, y0 = yc - hb / 2;
    g.save(); g.globalAlpha = Math.max(0, al); g.fillStyle = "rgba(120,0,30,.6)"; g.fillRect(0, y0, W, hb); g.fillStyle = "#ff3d6b";
    for (let i = -2; i < 30; i++) { const x = i * 80 - (a * 240) % 80; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + 40, y0); g.lineTo(x + 16, y0 + 24); g.lineTo(x - 24, y0 + 24); g.fill(); g.beginPath(); g.moveTo(x, y0 + hb); g.lineTo(x + 40, y0 + hb); g.lineTo(x + 16, y0 + hb - 24); g.lineTo(x - 24, y0 + hb - 24); g.fill(); }
    gtext(g, "WARNING", W / 2 - sl, y0 + 72, 54, "#ff9ab8"); gtext(g, name, W / 2 + sl, y0 + 160, 116, "#ffffff", 1, 0.15); g.restore(); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  // the paddle's ZAPPED look (the game's pink zigzags across it), drawn over the frame
  const zigzag = (gx, w, lt, k = 1) => kit.draw((g) => { if (k <= 0) return; const r = rng(Math.floor(lt * 24) + 9); g.save(); g.lineJoin = "round"; for (let q = 0; q < 3; q++) { g.beginPath(); for (let i = 0; i <= 10; i++) { const [x, y] = kit.toScreen(gw(gx - w / 2 + w * i / 10, GPY + 10 + (r() - 0.5) * 28, 0.62)); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.globalAlpha = k; g.strokeStyle = "#1d1020"; g.lineWidth = 11; g.stroke(); g.strokeStyle = q ? "#ff9ae0" : "#ffffff"; g.lineWidth = 5; g.stroke(); } g.restore(); });
  // a dotted aim line from a game point along a direction (game px)
  const aimLine = (x0, y0, dx, dy, len, k, col = "#ffe36e", z = 0.3) => kit.draw((g) => { if (k <= 0) return; const [ax, ay] = kit.toScreen(gw(x0, y0, z)), [bx, by] = kit.toScreen(gw(x0 + dx * len * k, y0 + dy * len * k, z));
    g.save(); g.lineCap = "round"; g.setLineDash([2, 34]); g.strokeStyle = "#1d1020"; g.lineWidth = 26; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.strokeStyle = col; g.lineWidth = 16; g.stroke(); g.restore(); });

  // ------------------------------------------------------------------ the boss level on screen
  // the Cyclops at boss time bt with health hp (its eye follows the ball; the lid droops under 30%)
  const cyclops = (B, hp, ball, t, o = {}) => { const f = hp / HPMAX, tb = ball || [B.x, 662], a = Math.atan2(tb[1] - B.y, tb[0] - B.x), lid = o.lid ?? (f < 0.3 ? 0.14 + 0.04 * Math.sin(t * 8) : 0);
    G.setBoss({ ...B, ex: Math.cos(a) * 9, ey: Math.sin(a) * 9, lid, t, on: o.on, flash: o.flash, dead: o.dead, sc: o.sc }); if (o.bar !== false) G.setHp(Math.max(0, f), "CYCLOPS", true); };
  const boltsAt = (list) => G.showBolts(list);
  const bossHud = (o) => hud({ level: LV, boss: true, ...o });

  // ------------------------------------------------------------------ cameras
  const aimC = (cam, pos, look, fov) => { if (pos.y < 0.25) pos.y = 0.25; aim(cam, pos, look, fov); };
  const FX = { grain: 0, vignette: 0.2 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  // the climax, at shot game time g (seconds since the launch; < 0: held on the paddle) and film time t
  const climax = (g, t, o = {}) => {
    const lined = o.padX ?? CL.pad, held = g <= 0, bp = held ? [lined + CL.off, BY0 + 2] : ballAtG(g), hpNow = g >= gHit ? 0 : 3;
    const bricks = ROW_END.map((b) => ({ x: b.x, y: b.y, t: b.t, hue: b.hue, hp: 1, max: 1 })); G.showBricks(o.bricks === false ? [] : bricks, t);
    const B = o.boss || bossClimax(Math.max(g, -0.5), t), on = Array.from({ length: 8 }, (_, i) => !(i === ORB_I && g >= gOrb));
    if (!o.noBoss) cyclops(B, hpNow, bp, t, { on, flash: g >= gHit && g < gHit + 0.15 ? 1 : 0, dead: o.dead, bar: o.bar });
    const tr = []; for (let k = 13; k >= 0; k--) tr.push(ballAtG(g - k / 60)); if (o.ball !== false) G.showBalls([{ x: bp[0], y: bp[1], fire: true, tr: held ? [] : tr, glow: o.glow }]);
    G.setPaddle(lined, { skin: "neon", w: PADW, catch: true });
    // fire: flame particles streaming off the ball (the game's Fireball burst, rising)
    G.sparks.clear(); for (let j = 0; j < 40; j++) { const te = Math.floor(t * 40) / 40 - j / 40, age = t - te; const bb = held ? bp : ballAtG(g - age * (o.rate ?? 1)); const h1 = hsh(te * 13, j), h2 = hsh(te * 7, j, 2);
      G.sparks.add(gw(bb[0] + (h1 - 0.5) * 20, bb[1] - age * 250 * (0.5 + h2), (h2 - 0.5) * 0.3), C3(["#ffd27a", "#ff7a2e", "#ff3d1e"][j % 3]), 1.4 * Math.max(0, 1 - age / 0.3)); }
    if (g >= gOrb && g < gOrb + 0.5) { const op = G.orbPos(B, ORB_I); burst(G.sparks, op[0], op[1], (g - gOrb) * 1.2, 77, 16, 300, [BPAL[1], "#ffffff"], 0.5, 200); }
    G.sparks.done();
    // the flame around the Fireball (a few big soft orange points flickering round it)
    if (o.ball !== false) { G.bigSparks.clear(); G.bigSparks.p.material.size = o.flame ?? 0.4; const tf = Math.floor(t * 24);
      for (let j = 0; j < 16; j++) { const a = hsh(tf, j) * TAU, rr = 3 + hsh(tf, j, 1) * 13; G.bigSparks.add(gw(bp[0] + Math.cos(a) * rr, bp[1] + Math.sin(a) * rr * 0.8 - 7, 0.3), C3(["#ff7a2e", "#ff3d1e", "#ffe08a", "#ff9a3a"][j % 4]), 0.45); } G.bigSparks.done(); }
    return { bp, B };
  };
  const climaxHud = (score, chips = ["F", "C"]) => bossHud({ lives: 1, score, chips });

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1-2. Last ball. The Cyclops is down to its last sliver. / And Nina needs thirty-seven points to beat the champ.
    // (low by Nina, the burning ball held on the edge of her paddle; up to the Cyclops and its sliver; then it all stops)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, fz = sh.L("h2") - 0.15, wc = WA("hook", "h1", /^cyclops/i, 0.45) - 0.25, wn = WA("hook", "h2", /^nina/i, 0.15) - 0.1, l = Math.max(0, lt - fz), tt = Math.min(lt, fz);
      const { B } = climax(-0.4, tt, { glow: 0.7 }); climaxHud(264); G.sparks.p.material.size = 0.2;
      const seg = lt < wc ? 0 : lt < wn ? 1 : 2, nx = CL.pad + CL.off * 0.42;
      if (seg === 1) { // the Cyclops and its health bar: the last sliver
        const k = ease(clamp((lt - wc) / (fz - wc + 0.3))); G.focus(gw(380, 200), 10);
        aimC(cam, gw(lerp(420, 380, k), lerp(250, 210, k), lerp(11, 9.5, k)), gw(370, 185, 0), 50); if (lt < fz) hand(cam, 0.02, lt);
        const wsl = WA("hook", "h1", /^sliver/i, 0.85) - 0.35; G.setHp(0, "", false);
        // the boss bar as the game draws it (dark track, pink fill, the name under it), whole across the top of the frame
        kit.draw((g) => { const bw = 860, x0 = (W - bw) / 2, y0 = H * 0.07, a = clamp((lt - wc) * 4); g.save(); g.globalAlpha = a; g.fillStyle = "rgba(10,4,30,.82)"; g.beginPath(); g.roundRect(x0 - 10, y0 - 10, bw + 20, 64, 32); g.fill();
          const gr = g.createLinearGradient(x0, 0, x0 + bw, 0); gr.addColorStop(0, BPAL[0]); gr.addColorStop(1, BPAL[1]); g.fillStyle = gr; g.beginPath(); g.roundRect(x0, y0, Math.max(26, bw * 3 / HPMAX), 44, 22); g.fill(); g.restore(); gtext(g, "CYCLOPS", W / 2, y0 + 100, 60, "#ffffff", a); });
        inkAt("LAST SLIVER!", W * 0.36, H * 0.2, 88, "#ff9ab8", (lt - wsl) / 0.4); if (l > 0) flash(0.6 * (1 - l / 0.25));
        return R0({ capY: H * 0.8 });
      }
      // Nina on her paddle, the burning ball held on its edge (seg 2: frozen, wider)
      const k = seg ? ease(clamp((lt - wn) / 1.2)) : ease(clamp(lt / wc)), p = G.deck(CL.pad); G.focus(gw(nx, 600), 8);
      aimC(cam, seg ? gw(nx + 30, lerp(560, 540, k), lerp(5.8, 6.4, k)) : gw(nx - 20, lerp(600, 590, k), lerp(5.9, 5.4, k)), gw(nx, seg ? 570 : 610, -0.1), 50); if (lt < fz) hand(cam, 0.02, lt);
      rider(ninaHi, CL.pad, { expr: "determined", look: [-0.6, 0.5], armA: [1.3, 0.7], armB: [1.6, 0.8] });
      if (seg === 2) { flash(0.4 * (1 - (lt - wn) / 0.2)); label(head(ninaHi).add(V(0, 0.75, 0)), "NINA", (lt - wn - 0.1) / 0.4, "#5ff3ff", 84, 0, -10);
        const w37 = WA("hook", "h2", /^thirty/i, 0.4); inkAt("NEEDS 37!", W / 2, H * 0.17, 130, "#ffe36e", (lt - w37) / 0.4); }
      return R0({ capY: H * 0.8, post: dofTo(head(ninaHi), 0.0004, 0.006) });
    },

    // 3. Rewind to the start. (the whole field, running backwards: the bricks of level one fly back together)
    rewind(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), g = lerp(5.5, 0.4, Math.pow(clamp(lt / (D - 0.1)), 0.7));
      showRun(R1, g, { skin: "royal" }); hud({ skin: "royal", score: R1.scoreAt(g) }); rider(vance, R1.at(g).pad, { expr: "smug" }); crowd(lt, watchO); G.focus(V(0, 6, 0), 20);
      aimC(cam, V(lerp(3, -2, k), lerp(7.5, 6.5, k), lerp(20, 18.5, k)), V(0, 6.6, 0), 50);
      rewindFx(Math.sin(clamp(lt / D) * Math.PI) * 0.9 + 0.1, lt);
      kit.draw((g2) => { g2.fillStyle = "rgba(29,20,48,.7)"; g2.beginPath(); g2.roundRect(W / 2 - 300, 130, 600, 140, 70); g2.fill(); kit.ink(g2, "◀◀ REWIND", W / 2, 200, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))); });
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.62 });
    },

    // 4. Brick Blitz. Smash every brick. Never let the ball drop. (down from the striped sun onto the field; Vance playing)
    intro(lt, sh) {
      const cam = use(G), D = sh.dur, g = 0.6 + lt * 0.9; const s = showRun(R1, g, { skin: "royal" }); hud({ skin: "royal", score: R1.scoreAt(g) }); G.focus(V(0, 6, 0), 20);
      rider(vance, s.pad, { expr: "grin", look: [0, 0.6] }); crowd(lt, watchO);
      const k = ease(clamp(lt / (D * 0.85))); aimC(cam, V(0, 30, 70).lerp(V(2.5, 4.5, 17), k), V(0, 22, -200).lerp(V(0.5, 6.4, 0), k), lerp(44, 52, k));
      const w0 = WA("intro", "s1", /^brick/i, 0.05), ws = WA("intro", "s1", /^smash/i, 0.4), wn = WA("intro", "s1", /^never/i, 0.7);
      kit.draw((g2) => { const a0 = clamp((lt - w0) * 5) * clamp((ws - 0.1 - lt) / 0.2 + 1);
        g2.save(); const s0 = 0.7 + 0.3 * eo((lt - w0) * 3); g2.translate(W / 2, H * 0.2); g2.scale(s0, s0); gtext(g2, "BRICK", 0, -80, 150, "#ff5fa2", a0, 0.14); gtext(g2, "BLITZ", 0, 70, 170, "#5ff3ff", a0, 0.14); g2.restore();
        kit.ink(g2, "SMASH EVERY BRICK", W / 2, H * 0.15, 96 * (0.7 + 0.3 * eo((lt - ws) * 3)), "#ffe36e", -0.04, clamp((lt - ws) * 5) * clamp((wn - 0.05 - lt) / 0.15 + 1));
        kit.ink(g2, "NEVER LET THE", W / 2, H * 0.15, 92 * (0.7 + 0.3 * eo((lt - wn) * 3)), "#ffffff", -0.04, clamp((lt - wn) * 5));
        kit.ink(g2, "BALL DROP!", W / 2, H * 0.215, 120 * (0.7 + 0.3 * eo((lt - wn - 0.2) * 3)), "#ff5fa2", -0.04, clamp((lt - wn - 0.2) * 5)); });
      return R0({ capY: H * 0.8 });
    },

    // 5. Vance. Royal paddle. Never loses. (on his gold-and-violet paddle, the ball resting on it, the shades)
    vance(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), x = 560; showRun(R1, 0.1, { skin: "royal", padX: x, ball: false }); hud({ skin: "royal" }); crowd(lt, watchO);
      const p = G.deck(x); G.focus(p, 8);
      aimC(cam, p.clone().add(V(lerp(1.3, 1.0, k), lerp(1.3, 1.45, k), lerp(4.4, 3.8, k))), p.clone().add(V(0.1, 1.05, 0)), 40);
      const ro = WA("vance", "s2", /^royal/i, 0.3), nv = WA("vance", "s2", /^never/i, 0.7);
      rider(vanceHi, x, { expr: lt > nv ? "smug" : "grin", dir: -1, armA: lt > nv ? [0.7, 1.5] : [1.0, 0.6], armB: lt > nv ? [0.7, 1.5] : [2.5 + Math.sin(lt * 6) * 0.06, 0.4] });
      kit.sparkle(G.paddle.position.clone().add(V(0, 0, 0.6)), lt, sm(ro - 0.1, ro + 0.3, lt), 260);
      label(G.paddle.position.clone().add(V(0, -0.35, 0.6)), "ROYAL PADDLE", (lt - ro) / 0.5, "#ffe36e", 76, 0, 90);
      label(head(vanceHi).add(V(0, 0.6, 0)), "NEVER LOSES", (lt - nv) / 0.5, "#ffffff", 80, 0, -70);
      return R0({ post: dofTo(head(vanceHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 6. Nina. Eight years old. The free paddle. (on the plain Neon paddle, pink and cyan)
    nina(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), x = 720; showRun(R1, 0.1, { padX: x, ball: false }); hud({}); crowd(lt, watchO);
      const p = G.deck(x); G.focus(p, 8);
      aimC(cam, p.clone().add(V(lerp(-1.2, -0.9, k), lerp(1.1, 1.25, k), lerp(4.0, 3.4, k))), p.clone().add(V(-0.1, 0.85, 0)), 40);
      const ei = WA("nina", "s3", /^eight/i, 0.3), fr = WA("nina", "s3", /^free/i, 0.75);
      rider(ninaHi, x, { expr: lt > fr ? "determined" : "smile", dir: 1, armA: [1.0, 0.6], armB: lt > ei && lt < ei + 0.9 ? [2.6, 0.3] : [1.0, 0.6] });
      if (lt > ei) label(head(ninaHi).add(V(0, 0.55, 0)), "AGE 8", (lt - ei) / 0.5, "#ff8ad8", 80, 0, -50);
      label(G.paddle.position.clone().add(V(0, -0.35, 0.6)), "FREE PADDLE", (lt - fr) / 0.5, "#5ff3ff", 76, 0, 90);
      return R0({ post: dofTo(head(ninaHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 7. Red bricks explode, and one sets off the next! (Vance's level two: into the middle of three explosives)
    chain(lt, sh) {
      const cam = use(G), D = sh.dur, we = WA("chain", "s4", /^explode/i, 0.35), wn = WA("chain", "s4", /^next/i, 0.85);
      const g = tmap([[0, 0.12], [we, blasts2[0].t], [wn, blasts2[1].t + 0.02], [D, blasts2[1].t + 0.02 + (D - wn) * 0.6]])(lt);
      const s = showRun(R2, g, { skin: "royal" }); hud({ skin: "royal", level: 2, score: 64 + R2.scoreAt(g) }); G.focus(gw(600, 300), 12);
      rider(vance, s.pad, { expr: "grin", look: [0, 0.6] });
      const k = ease(clamp(lt / D)); aimC(cam, gw(lerp(500, 560, k), 560, lerp(13.5, 12.0, k)), gw(600, 255, 0), 50); hand(cam, 0.02, lt); if (g > blasts2[0].t) shake(cam, 0.04 * Math.exp(-(g - blasts2[0].t) * 6), lt);
      blasts2.forEach((e, i) => { const a = (lt - (i === 0 ? we : wn)) / 0.4; label(gw(e.x, e.y - 60, 0.5), "BOOM!", a * clamp((D - lt) / 0.2), "#ffb347", 84, 0, 0, i % 2 ? 0.08 : -0.08); });
      return R0({ capY: H * 0.8 });
    },

    // 8. Every fifth level, a boss. The Cyclops. (the game's WARNING band; the Cyclops swells into the field, orbs turning)
    boss(lt, sh) {
      const cam = use(G), D = sh.dur, wb = WA("boss", "s5", /^boss/i, 0.45), wc = WA("boss", "s5", /^cyclops/i, 0.75);
      const ap = eo((lt - wb + 0.15) / 0.5), B = { ...bossAt(lt + 1.2, 0), x: 640, y: 214 + Math.sin(lt * 1.3) * 20 };
      if (lt > wb - 0.15) cyclops({ ...B, rot: lt * 0.7 }, HPMAX, [640, 650], lt, { sc: Math.max(0.01, ap), bar: lt > wc - 0.2 });
      G.showBricks(ROW.map((b) => ({ x: b.x, y: b.y, t: b.t, hue: b.hue, hp: 1, max: 1 })), lt); G.setPaddle(640, { skin: "royal" }); G.showBalls([{ x: 640, y: GPY - 12 }]); bossHud({ skin: "royal", score: 262 });
      rider(vance, 640, { expr: lt > wc ? "grin" : "neutral", look: [0, 0.8], dir: -1 }); G.focus(gw(640, 400), 14);
      const k = ease(clamp(lt / D)); aimC(cam, V(lerp(1.6, 1.1, k), lerp(0.6, 0.9, k), lerp(10.5, 9.4, k)), V(0, lerp(5.6, 6.2, k), 0), 62); if (lt > wb) shake(cam, 0.05 * Math.exp(-(lt - wb) * 4), lt);
      flash(0.5 * (1 - (lt - wb + 0.1) / 0.3) * (lt > wb - 0.1 ? 1 : 0)); warnBand(lt - (wb - 0.5), "CYCLOPS", H * 0.16, D - wb + 0.6);
      inkAt("EVERY 5TH LEVEL", W / 2, H * 0.3, 92, "#ffffff", (lt - 0.05) / 0.4 * clamp((wb - 0.55 - lt) / 0.2 + 1));
      return R0({ capY: H * 0.82 });
    },

    // 9. Vance went first. Three hundred points. (the scoreboard: VANCE 300, the crowd cheering him)
    vrun(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), w3 = WA("vrun", "s6", /^three/i, 0.5);
      const sc = Math.round(300 * eo((lt - w3 + 0.2) / 0.6)); G.board.userData.set([{ name: "VANCE", col: "#ffe36e", score: lt > w3 - 0.2 ? sc : 0, sub: lt > w3 + 0.4 ? "GAME OVER · LEVEL 5" : "" }], { hi: lt > w3 + 0.4 ? 0 : -1 });
      showRun(R1, 0.1, { ball: false }); G.setPaddle(640, { vis: false });
      const b = G.board.position.clone(), n = V(Math.sin(G.board.rotation.y), 0, Math.cos(G.board.rotation.y)), r = V(n.z, 0, -n.x); G.focus(b.clone().addScaledVector(n, 3), 12);
      const vp = b.clone().addScaledVector(n, 17).addScaledVector(r, -0.5); vp.y = 0;
      aimC(cam, b.clone().addScaledVector(n, lerp(21.9, 21.4, k)).add(V(0, 2.4, 0)), b.clone().add(V(0, 3.9, 0)), 54);
      P(vanceHi, { pos: vp, dir: 1, expr: lt > w3 ? "laugh" : "smug", armA: lt > w3 ? [2.7, 0.2] : [0.7, 1.5], armB: [0.7, 1.5] });
      folk.slice(0, 5).forEach((c, i) => { const p = b.clone().addScaledVector(n, 15 + (i % 2) * 0.6).addScaledVector(r, -3.2 + i * 1.6); p.y = 0; P(c, { pos: p, dir: i % 2 ? 1 : -1, ...(lt > w3 ? cheerO(lt, i) : watchO(lt, i)) }); });
      if (lt > w3 + 0.2) kit.confetti(lt - w3, 0.6 * clamp((lt - w3) * 3));
      return R0({ capY: H * 0.6 });
    },

    // 10. Nina's turn. Five red bricks. One chain! (level three: five explosives side by side, a chain of five: the
    // game's Chain Reaction trophy)
    nrun(lt, sh) {
      const cam = use(G), D = sh.dur, wf = WA("nrun", "s7", /^five/i, 0.3), wo = WA("nrun", "s7", /^one/i, 0.7), cut = wf - 0.3;
      if (lt < cut) { const s = showRun(R3, 0, { ball: false, padX: 350 }); G.showBalls([{ x: 330, y: GPY - 12 }]); hud({ level: 3, score: 118 }); const p = G.deck(350); G.focus(p, 8); const k = ease(clamp(lt / cut));
        aimC(cam, p.clone().add(V(lerp(1.0, 0.7, k), lerp(1.3, 1.45, k), lerp(4.6, 4.0, k))), p.clone().add(V(0, 1.1, 0)), 42); rider(ninaHi, 350, { expr: "determined", look: [0.3, 0.7], dir: -1, armA: [1.8, 0.6], armB: [1.2, 0.5] });
        return R0({ post: dofTo(head(ninaHi), 0.0008, 0.007), capY: H * 0.82 }); }
      const l = lt - cut, g = tmap([[0, 0.25], [wf - cut, blasts3[0].t], [wo - cut + 0.15, blasts3[4].t], [D - cut, blasts3[4].t + (D - wo - 0.15) * 0.7]])(l);
      const s = showRun(R3, g); hud({ level: 3, score: R3.scoreAt(g) }); rider(nina, s.pad, { expr: g > blasts3[2].t ? "happy" : "determined", look: [0, 0.8], armB: g > blasts3[4].t ? [2.6, 0.3] : [1.0, 0.6] });
      G.focus(gw(640, 400), 14); const k = ease(clamp(l / (D - cut)));
      aimC(cam, gw(lerp(660, 690, k), 470, lerp(19, 18, k)), gw(690, 330, 0), 50); const fb = blasts3.find((e) => e.t <= g); if (fb) shake(cam, 0.04 * Math.exp(-(g - blasts3[blasts3.length - 1].t > 0 ? g - blasts3[blasts3.length - 1].t : 0) * 5) * (g < blasts3[4].t + 0.5 ? 1 : 0), lt);
      blasts3.forEach((e, i) => { if (g >= e.t) label(gw(e.x, e.y - 70, 0.6), String(i + 1), clamp((g - e.t) / 0.08), "#ffe36e", 110, 0, 0, (i % 2 ? 0.08 : -0.08)); });
      const t5 = blasts3[4].t; if (g >= t5) trophy((lt - (wo - 0.05)) * 1.0, 230);
      return R0({ capY: H * 0.82 });
    },

    // 11. Then the Cyclops zapped her paddle. It shrank! (one of its bolts hits the paddle: ZAPPED! and it shrinks)
    zap(lt, sh) {
      const cam = use(G), D = sh.dur, wz = WA("zap", "s8", /^zapped/i, 0.45), ws = WA("zap", "s8", /^shrank/i, 0.85), hp = 10;
      const B = { ...bossAt(2.0 + lt * 0.5, 1 - hp / HPMAX), x: 690 + Math.sin(lt * 0.8) * 50 }; const pad = lerp(560, 520, ease(clamp(lt / D)));
      const shotT = wz - 1.1, b0 = [B.x, B.y + 40], b1 = [pad + 10, GPY + 6], bk = clamp((lt - shotT) / (wz - shotT)); cyclops(B, hp, [pad, 650], lt);
      if (lt > shotT && lt < wz) boltsAt([{ x: lerp(b0[0], b1[0], bk), y: lerp(b0[1], b1[1], bk) }, { x: lerp(b0[0], b1[0] - 260, bk * 1.05), y: lerp(b0[1], b1[1] + 40, bk * 1.05) }]); else boltsAt([]);
      const zk = lt > wz ? 1 : 0, w = lerp(PADW, PADW * 0.62, eo((lt - wz) / 0.3) * zk);
      G.showBricks(ROW.filter((b) => b.c !== 2 && b.c !== 3).map((b) => ({ x: b.x, y: b.y, t: b.t, hue: b.hue, hp: 1, max: 1 })), lt); G.setPaddle(pad, { w, zap: zk, sq: zk * Math.exp(-(lt - wz) * 8) }); G.showBalls([{ x: 760, y: 470, tr: Array.from({ length: 12 }, (_, i) => [760 - (11 - i) * 7, 470 + (11 - i) * 9]) }]);
      bossHud({ lives: 3, score: 247, zap: !!zk }); G.focus(gw(pad, 600), 10);
      const p = G.deck(pad), k = ease(clamp(lt / D)), kz = sm(wz - 0.3, wz + 0.2, lt); aimC(cam, gw(lerp(600, 560, kz), lerp(400, 600, kz), lerp(13, 6.5, kz)), gw(lerp(610, pad + 20, kz), lerp(410, 600, kz), 0), 52);
      if (lt > wz) shake(cam, 0.06 * Math.exp(-(lt - wz) * 5), lt);
      rider(ninaHi, pad, { expr: lt > wz ? "shock" : "determined", look: lt > wz ? [0, -0.5] : [0.3, 0.8], sweat: lt > ws ? 1 : 0, armA: lt > wz ? [2.2, 0.8] : [1.0, 0.6], armB: lt > wz ? [2.3, 0.8] : [1.0, 0.6], bounce: lt > wz && lt < wz + 0.4 ? 0.05 : 0 });
      if (zk) { zigzag(pad, w, lt, clamp(1 - (lt - wz - 1.2) / 0.5)); gpop(gw(pad, GPY - 60, 0.6), "ZAPPED!", "#ff7ad0", 92, lt - wz, 1.6); flash(0.4 * (1 - (lt - wz) / 0.2), "#ff9ae0"); }
      if (lt > ws - 0.1) label(gw(pad + 150, GPY - 110, 0.7), "TINY!", (lt - ws) / 0.4, "#ff9ae0", 80, 0, 0, 0.06);
      return R0({ capY: H * 0.84, post: dofTo(head(ninaHi), 0.0005, 0.006) });
    },

    // 12. One ball gone. Then another. Last ball! (the ball slips past the shrunken paddle, twice; Vance laughing)
    drop(lt, sh) {
      const cam = use(G), D = sh.dur, wt = WA("drop", "s9", /^then/i, 0.4), wl = WA("drop", "s9", /^last/i, 0.72), hp = 8, w = PADW * 0.62;
      // two balls slip past the shrunken paddle, one each side; the game's pops: "2 BALLS LEFT", then "LAST BALL!"
      const T1 = Math.max(0.05, wt - 0.75), T2 = Math.max(T1 + 0.8, wl - 0.65), pad = lerp(650, 610, ease(clamp(lt / D)));
      const ballK = lt < T2 - 0.1 ? [T1, +1] : [T2, -1], bl = lt - ballK[0], side = ballK[1], gy = lerp(540, 760, clamp(bl / 0.5)), bx = pad + side * (w / 2 + 22) + side * 10 * bl;
      const lostN = (lt > T1 + 0.5 ? 1 : 0) + (lt > T2 + 0.5 ? 1 : 0);
      cyclops(bossAt(4 + lt * 0.5, 1 - hp / HPMAX), hp, [bx, gy], lt); G.setPaddle(pad, { w, zap: 1 });
      if (bl > 0 && gy < 740) G.showBalls([{ x: bx, y: gy, glow: 0.6, tr: Array.from({ length: 8 }, (_, i) => [bx - side * 10 * (7 - i) / 60, Math.max(540, gy - (7 - i) * 9)]) }]);
      bossHud({ lives: 3 - lostN, score: 253, zap: true }); const p = G.deck(pad); G.focus(p, 10);
      aimC(cam, gw(pad + 20, 590, 7.6), gw(pad, 625, 0), 50); hand(cam, 0.02, lt);
      const near = bl > 0.25 && bl < 0.9;
      rider(ninaHi, pad, { expr: lostN === 2 ? "shock" : near ? "shock" : "worried", look: [side * 0.6, -0.7], dir: side, armA: [1.8, 0.7], armB: [1.8, 0.7], sweat: 1, bounce: near ? 0.03 : 0 });
      gpop(gw(pad, 520, 0.6), "2 BALLS LEFT", "#ff8aa8", 72, lt - T1 - 0.5, Math.max(0.4, T2 - T1 - 0.3), -120);
      if (lt > T2 + 0.5) kit.draw((g) => { const a = lt - T2 - 0.5, s2 = a < 0.15 ? 0.5 + 0.5 * a / 0.15 : 1 + 0.04 * Math.sin(a * 18) * Math.exp(-a * 3); g.save(); g.translate(W / 2, H * 0.22); g.scale(s2, s2); g.rotate(-0.04); gtext(g, "LAST BALL!", 0, 0, 140, "#ff8aa8", clamp(a * 6)); g.restore(); });
      return R0({ capY: H * 0.84, post: dofTo(head(ninaHi), 0.0004, 0.006) });
    },

    // 13. But purple bricks always drop a power-up. Catch... and Fireball! (the boss level's two purple bricks: CATCH, then
    // FIREBALL, each caught on the paddle)
    power(lt, sh) {
      const cam = use(G), D = sh.dur, wp = WA("power", "s10", /^purple/i, 0.2), wc = WA("power", "s10", /^catch/i, 0.6), wf = WA("power", "s10", /^fireball/i, 0.85), hp = 3;
      const p4 = ROW.find((b) => b.c === 4), p8 = ROW.find((b) => b.c === 8), c4 = [p4.x + 46, p4.y + 16], c8 = [p8.x + 46, p8.y + 16];
      // the ball: off the purple brick at c4 (at "purple"), down to the paddle, up into c8, back down
      const t1 = wp, t2 = (wp + wc) / 2 + 0.1, t3 = t2 + 0.55;
      const BP = [[0, 330, 640], [t1, c4[0] - 10, c4[1] + 27], [t2, 600, 650], [t3, c8[0] - 8, c8[1] + 27], [D, 760, 640]];
      const bxy = (t) => { for (let i = 1; i < BP.length; i++) if (t <= BP[i][0]) { const [a, x0, y0] = BP[i - 1], [b, x1, y1] = BP[i], u = (t - a) / (b - a); return [lerp(x0, x1, u), lerp(y0, y1, u)]; } return BP[BP.length - 1].slice(1); };
      // the capsules: popped up (-80) then falling (the game: +520/s², capped at 220), caught on the paddle at the words
      const capY = (y0, age) => { const tc = (220 + 80) / 520; return age < tc ? y0 - 80 * age + 260 * age * age : y0 - 80 * tc + 260 * tc * tc + 220 * (age - tc); };
      const padAt = (t) => tmap([[0, 360], [t1 + 0.2, 470], [t2, 600], [wc, 500], [t3 + 0.1, 760], [wf, 890], [D, 870]])(t);
      const pad = padAt(lt), dead4 = lt >= t1, dead8 = lt >= t3, catchOn = lt >= wc, fireOn = lt >= wf;
      const bricks = ROW_END.concat(dead4 ? [] : [p4]).concat(dead8 ? [] : [p8]).map((b) => ({ x: b.x, y: b.y, t: b.t, hue: b.hue, hp: 1, max: 1 }));
      G.showBricks(bricks, lt); G.showShards([...(dead4 ? [{ x: c4[0], y: c4[1], col: "#c08bff", t0: t1, seed: 4.4 }] : []), ...(dead8 ? [{ x: c8[0], y: c8[1], col: "#c08bff", t0: t3, seed: 8.8 }] : [])], lt);
      const caps = []; const fallC = Math.max(0.3, wc - t1), fallF = Math.max(0.3, wf - t3);
      if (dead4 && !catchOn) { const a = (lt - t1) / fallC; caps.push({ t: "C", x: lerp(c4[0], padAt(wc), a * a), y: lerp(c4[1], GPY - 8, clamp(capY(0, a * 1.1) / capY(0, 1.1))) }); }
      if (dead8 && !fireOn) { const a = (lt - t3) / fallF; caps.push({ t: "F", x: lerp(c8[0], padAt(wf), a * a), y: lerp(c8[1], GPY - 8, clamp(capY(0, a * 1.1) / capY(0, 1.1))) }); }
      G.showCaps(caps, lt);
      const B = bossAt(6 + lt * 0.4, 1 - hp / HPMAX), bp = bxy(lt); cyclops(B, hp, bp, lt);
      const tr = []; for (let k = 11; k >= 0; k--) tr.push(bxy(Math.max(0, lt - k / 60)));
      G.showBalls([{ x: bp[0], y: bp[1], tr, fire: fireOn }]); G.setPaddle(pad, { catch: catchOn });
      const chips = [...(fireOn ? ["F"] : []), ...(catchOn ? ["C"] : [])]; bossHud({ lives: 1, score: 262 + (dead4 ? 1 : 0) + (dead8 ? 1 : 0), chips });
      G.sparks.clear(); burst(G.sparks, c4[0], c4[1], lt - t1, 4, 14, 260, ["#c08bff", "#ffffff"], 0.5, 400); burst(G.sparks, c8[0], c8[1], lt - t3, 8, 14, 260, ["#c08bff", "#ffffff"], 0.5, 400); G.sparks.done();
      const cx = lerp(pad, bp[0], 0.35); G.focus(gw(cx, 500), 12);
      aimC(cam, gw(cx - 20, 590, 9), gw(cx, 520, 0), 50);
      rider(nina, pad, { expr: catchOn ? "happy" : "determined", look: [0, 0.7], armB: (lt > wc && lt < wc + 0.6) || lt > wf ? [2.6, 0.3] : [1.0, 0.6] });
      gpop(gw(padAt(wc), GPY - 70, 0.6), "CATCH", PU.C[0], 84, lt - wc, 1.6, -150); gpop(gw(padAt(wf), GPY - 70, 0.6), "FIREBALL", PU.F[0], 84, lt - wf, 1.6, -150);
      if (lt > wp - 0.05 && lt < t2) label(gw(c4[0], c4[1] - 70, 0.5), "POWER-UP!", (lt - wp) / 0.4, "#c08bff", 76);
      return R0({ capY: H * 0.84 });
    },

    // 14. Catch holds the ball. The closer to the edge, the wider the angle. (straight on: the ball lands on the paddle and
    // sticks; then the launch line from the middle, from halfway, and from the edge)
    catch(lt, sh) {
      const cam = use(G), D = sh.dur, wh = WA("catch", "s11", /^holds/i, 0.3), we = WA("catch", "s11", /^edge/i, 0.55), ww = WA("catch", "s11", /^wider/i, 0.8), x = 500;
      const land = wh - 0.05, by = lt < land ? lerp(420, GPY - 13, clamp(lt / land)) : GPY - 13, bx = lt < land ? lerp(x + 120, x + 52, clamp(lt / land)) : x + 52;
      G.showBalls([{ x: bx, y: by, fire: true, tr: lt < land ? Array.from({ length: 10 }, (_, i) => [bx + (9 - i) * 5, by - (9 - i) * 14]) : [] }]); G.setPaddle(x, { catch: true, sq: lt > land ? Math.exp(-(lt - land) * 8) : 0 });
      G.showBricks(ROW_END.map((b) => ({ x: b.x, y: b.y, t: b.t, hue: b.hue, hp: 1, max: 1 })), lt); cyclops(bossAt(8 + lt * 0.4, 1 - 3 / HPMAX), 3, [bx, by], lt); climaxHud(264);
      const p = G.deck(x); G.focus(p, 8); const k = ease(clamp(lt / D)); aimC(cam, gw(x + 60, lerp(540, 550, k), lerp(10, 9.4, k)), gw(x + 60, 560, 0), 52); G.sparks.p.material.size = 0.12;
      rider(ninaHi, x, { expr: lt > land ? "happy" : "determined", look: [0.3, -0.2], dir: 1, armA: [1.0, 0.6], armB: [1.0, 0.6] });
      if (lt > land - 0.02) gpop(gw(x + 52, GPY - 60, 0.6), "HELD!", PU.C[0], 70, lt - land, 1.0);
      // the launch lines (brick-blitz.js launch(): angle = offset / half the paddle x .95)
      const half = PADW / 2; [[0, "#ffffff", we - 0.35], [0.5, "#5ff3ff", we], [1, "#ffe36e", ww]].forEach(([f, col, t0]) => { const a = f * 0.95, sx = x + f * half; const k2 = clamp((lt - t0) / 0.35);
        if (k2 > 0) { aimLine(sx, GPY - 13, Math.sin(a), -Math.cos(a), 380, k2, col); if (f < 1) kit.draw((g) => { const [qx, qy] = kit.toScreen(gw(sx, GPY - 13, 0.3)); g.save(); g.globalAlpha = 0.85 * k2; g.fillStyle = col; g.strokeStyle = "#1d1020"; g.lineWidth = 6; g.beginPath(); g.arc(qx, qy, 22, 0, TAU); g.fill(); g.stroke(); g.restore(); }); } });
      if (lt > ww) label(gw(x + half + 120, GPY - 230, 0.5), "WIDE!", (lt - ww) / 0.4, "#ffe36e", 96, 0, 0, 0.06);
      return R0({ capY: H * 0.84 });
    },

    // 15. Fireball burns through the orbs, and hits three times as hard. (up the line of fire from the burning ball, through
    // the orb ring, to the eye)
    fire(lt, sh) {
      const cam = use(G), D = sh.dur, wo = WA("fire", "s12", /^orbs/i, 0.4), w3 = WA("fire", "s12", /^three/i, 0.75), pad = 935;
      const B = bossClimax(-0.9, lt); climax(-1, lt, { padX: pad, glow: 0.6 }); climaxHud(264); G.sparks.p.material.size = 0.14;
      const ball = [pad + CL.off, BY0 + 2], k = ease(clamp(lt / (D * 0.9)));
      const along = (u) => [ball[0] + (B.x - ball[0]) * u, ball[1] + (B.y - ball[1]) * u];
      const fp = along(lerp(0.0, 0.62, k)); G.focus(gw(fp[0], fp[1]), 14);
      aimC(cam, gw(lerp(ball[0] + 20, B.x + 150, k), lerp(ball[1] - 90, B.y + 170, k), lerp(9, 9.5, k)), gw(lerp(ball[0] + 10, B.x + 40, k), lerp(ball[1] - 90, B.y + 30, k), 0), 50);
      rider(nina, pad, { expr: "determined", look: [-0.6, 0.6] });
      aimLine(ball[0], ball[1], (B.x - ball[0]) / Math.hypot(B.x - ball[0], B.y - ball[1]), (B.y - ball[1]) / Math.hypot(B.x - ball[0], B.y - ball[1]), Math.hypot(B.x - ball[0], B.y - ball[1]) - 70, clamp(lt / 0.8), "#ff9a3a");
      const op = G.orbPos(B, ORB_I); if (lt > wo - 0.05) label(gw(op[0] + 30, op[1] + 70, 0.6), "NO BOUNCE!", (lt - wo) / 0.4, "#ff9a3a", 76, 0, 0, -0.06);
      if (lt > w3 - 0.05) label(gw(B.x, B.y - 120, 0.6), "x3 DAMAGE", (lt - w3) / 0.4, "#ffe36e", 92, 0, 0, 0.05);
      return R0({ capY: H * 0.84 });
    },

    // 16. She caught it on the very edge... lined it up... and let go! (slow motion: the paddle slides to line it up, the ball
    // burning on its very edge; on "go" it's away)
    slowmo(lt, sh) {
      const cam = use(G), D = sh.dur, wl = WA("slowmo", "s13", /^lined/i, 0.45), wg = WA("slowmo", "s13", /^go/i, 0.9);
      const padX = tmap([[0, 925], [wl - 0.1, 925], [wl + 0.6, CL.pad], [D, CL.pad]])(lt), g = lt < wg ? -0.4 : (lt - wg) * 0.35;
      const { bp } = climax(g, lt, { padX, rate: 0.35, glow: 0.6 }); climaxHud(264);
      const p = G.deck(padX); G.focus(p.clone().add(V(1, 1, 0)), 10); const k = ease(clamp(lt / D));
      G.sparks.p.material.size = 0.12;
      if (lt < wg) aimC(cam, p.clone().add(V(lerp(-1.6, -1.3, k), lerp(1.0, 1.05, k), lerp(6.2, 5.4, k))), p.clone().add(V(-0.8, 0.85, 0)), 44);
      else { const b3 = gw(bp[0], bp[1]), bh = gw(BOSS_HIT.x, BOSS_HIT.y); aimC(cam, b3.clone().add(V(1.2, -0.8, 5.0)), b3.clone().add(V(-0.9, 1.1, 0)), 52); }
      hand(cam, 0.015, lt);
      rider(ninaHi, padX, { expr: lt > wg ? "grin" : "determined", look: [-0.7, 0.5], armA: lt > wg ? [2.4, 0.3] : [1.3, 0.7], armB: [1.6, 0.8] });
      const we = WA("slowmo", "s13", /^edge/i, 0.3); if (lt < wl) label(gw(CL.pad + CL.off - 10, BY0 - 60, 0.6), "THE EDGE", (lt - we) / 0.4, "#ffe36e", 80, 0, 0, 0.04);
      if (lt > wl && lt < wg + 0.1) aimLine(padX + CL.off, BY0, VX, VY, 520, clamp((lt - wl) / 0.5), "#ff9a3a");
      return R0({ capY: H * 0.84, post: lt < wg ? dofTo(gw(padX + CL.off, BY0), 0.0006, 0.007) : {}, fx: { vignette: 0.32 } });
    },

    // 17. Orb, one. Hit, one. Cyclops, twenty-five. Level clear, ten! (the flight in slow motion: it burns through an orb,
    // into the eye, the Cyclops blows apart; LEVEL CLEAR)
    tally(lt, sh) {
      const cam = use(G), D = sh.dur, wo = WA("tally", "s14", /^orb/i, 0.05), wh = WA("tally", "s14", /^hit/i, 0.3), wc = WA("tally", "s14", /^cyclops/i, 0.55), wl = WA("tally", "s14", /^level/i, 0.8);
      const sl0 = SHt("slowmo"), g0 = sl0 ? (sl0.dur - wordAt(sl0, "s13", /^go/i, 0.9)) * 0.35 : 0.15;
      const g = tmap([[0, g0], [wo, gOrb], [wh, gHit], [D, gHit + 0.3]])(lt);
      const dk = clamp((lt - wh) / Math.max(0.3, wc - wh)), gone = lt > wc;
      const { B } = climax(g, lt, { dead: lt > wh ? dk : 0, noBoss: gone, ball: lt < wh + 0.05, bar: true, rate: 0.5, bricks: lt > wl ? false : undefined, glow: 0.7 }); G.sparks.p.material.size = 0.16;
      if (gone) G.setHp(0, "CYCLOPS", lt < wc + 0.3);
      const score = 264 + (lt > wo ? 1 : 0) + (lt > wh ? 1 : 0) + (lt > wc ? 25 : 0) + (lt > wl ? 10 : 0); climaxHud(score, lt > wl ? [] : ["F", "C"]);
      // the boss blowing apart: small blasts all over it while it shakes and whitens, then the big flash, the ring and the pieces
      if (lt > wh) { G.bigSparks.clear(); G.bigSparks.p.material.size = 0.9; } if (lt > wh && !gone) for (let i = 0; i < 6; i++) { const te = wh + i * (wc - wh) / 6, a = hsh(i, 3) * TAU, d = hsh(i, 4) * 58; burst(G.bigSparks, B.x + Math.cos(a) * d, B.y + Math.sin(a) * d, lt - te, i + 40, 12, 380, ["#ffffff", "#ffb347", BPAL[0]], 0.5, 200); }
      if (gone) burst(G.bigSparks, B.x, B.y, (lt - wc) * 0.8, 99, 60, 700, ["#ffffff", "#ffe36e", BPAL[0]], 1.0, 300); if (lt > wh) G.bigSparks.done();
      G.showRings([...(lt > wh && !gone ? [{ x: B.x, y: B.y, R: 70, k: ((lt - wh) % 0.35) / 0.35, col: BPAL[0], w: 8 }] : [])]);
      G.showShards([...(gone ? [{ x: B.x, y: B.y, col: "#8a90a8", t0: wc, seed: 31, vy: -300 }, { x: B.x, y: B.y - 20, col: BPAL[0], t0: wc, seed: 32, vy: -200 }] : []), ...(lt > wl ? ROW_END.filter((b) => b.t !== "s").map((b, i) => ({ x: b.x + 46, y: b.y + 16, col: brickCol(b.t, b.hue), t0: wl, seed: 50 + i })) : [])], lt);
      if (lt > wl) G.showBricks(ROW_END.filter((b) => b.t === "s").map((b) => ({ x: b.x, y: b.y, t: b.t, hue: b.hue, hp: 1, max: 1 })), lt);
      // the camera: with the ball up to the orb and the eye, then back to take in the blast and the score in the band
      const bh = gw(BOSS_HIT.x, BOSS_HIT.y), k1 = ease(clamp((lt - wh) / 1.2)), bpos = gw(...ballAtG(Math.min(g, gHit)));
      const cA = bpos.clone().add(V(2.2, -1.0, 4.6)), lA = bpos.clone().lerp(bh, 0.5).add(V(-0.3, 0.2, 0)), cB = bh.clone().add(V(3.5, -1.2, 15.5)), lB = bh.clone().add(V(2.0, 0.6, 0));
      aimC(cam, cA.lerp(cB, k1), lA.lerp(lB, k1), lerp(46, 52, k1)); if (lt > wh) shake(cam, 0.08 * Math.exp(-(lt - wh) * 3) + (gone ? 0.12 * Math.exp(-(lt - wc) * 4) : 0), lt); G.focus(bh, 14);
      rider(nina, CL.pad, { expr: lt > wh ? "happy" : "determined", look: [-0.7, 0.6], armA: lt > wc ? [2.7, 0.2] : [1.3, 0.7], armB: lt > wc ? [2.6, 0.2] : [1.6, 0.8], bounce: lt > wc ? Math.abs(Math.sin(lt * 10)) * 0.06 : 0 });
      const op = G.orbPos(bossClimax(gOrb, lt), ORB_I);
      gpop(gw(op[0], op[1] - 30, 0.6), "+1", "#ffffff", 90, lt - wo, 1.3); gpop(gw(BOSS_HIT.x + 60, BOSS_HIT.y + 20, 0.8), "+1", "#ffffff", 90, lt - wh, 1.3);
      gpop(gw(B.x, B.y - 80, 0.8), "+25", "#ffe36e", 150, lt - wc, Math.min(1.8, wl - wc + 0.1));
      if (gone) flash(0.8 * (1 - (lt - wc) / 0.35));
      if (lt > wl) kit.draw((gg) => { const a = lt - wl, z = 1 + 0.3 * Math.max(0, 1 - a / 0.25); gg.save(); gg.translate(W / 2, H * 0.4); gg.scale(z, z); gtext(gg, "LEVEL CLEAR!", 0, 0, 116, "#ffe36e", clamp(a * 5), 0.15); gtext(gg, "+10 bonus", 0, 100, 64, "#ffffff", clamp(a * 5)); gg.restore(); });
      return R0({ capY: H * 0.84, fx: { vignette: 0.28 } });
    },

    // 18. Three hundred and one. Nina wins, by one point! (the scoreboard: NINA 301 over VANCE 300; confetti)
    win(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), w1 = Math.min(0.8, D * 0.3), ww = WA("win", "s15", /^wins/i, 0.55), wp = WA("win", "s15", /^point/i, 0.9), sw = Math.max(ww - 0.1, w1 + 0.1);
      const sc = Math.round(lerp(264, 301, eo((lt - 0.05) / Math.max(0.4, w1 - 0.05))));
      const rows = lt > sw ? [{ name: "NINA", col: "#5ff3ff", score: 301, sub: "LEVEL 5 · CYCLOPS DOWN" }, { name: "VANCE", col: "#ffe36e", score: 300, sub: "GAME OVER · LEVEL 5" }] : [{ name: "VANCE", col: "#ffe36e", score: 300, sub: "GAME OVER · LEVEL 5" }, { name: "NINA", col: "#5ff3ff", score: sc, sub: "PLAYING · LEVEL 5" }];
      G.board.userData.set(rows, { hi: lt > sw ? 0 : -1 });
      resetAll(); const b = G.board.position.clone(), n = V(Math.sin(G.board.rotation.y), 0, Math.cos(G.board.rotation.y)), r = V(n.z, 0, -n.x); G.focus(b.clone().addScaledVector(n, 3), 12);
      aimC(cam, b.clone().addScaledVector(n, lerp(21.9, 21.4, k)).add(V(0, 2.4, 0)), b.clone().add(V(0, 3.9, 0)), 54);
      const np = b.clone().addScaledVector(n, 16.2).addScaledVector(r, 0.4); np.y = 0;
      P(ninaHi, { pos: np, dir: -1, expr: lt > sw ? "laugh" : "happy", armA: [2.7 + Math.sin(lt * 9) * 0.15, 0.2], armB: [2.6 + Math.sin(lt * 8) * 0.15, 0.2], bounce: Math.abs(Math.sin(lt * 7)) * 0.09 });
      folk.slice(0, 6).forEach((c, i) => { const p = b.clone().addScaledVector(n, 15 + (i % 2) * 0.6).addScaledVector(r, -4 + i * 1.6); p.y = 0; P(c, { pos: p, dir: i % 2 ? 1 : -1, ...cheerO(lt, i) }); });
      if (lt > sw) kit.confetti(lt - sw, clamp((lt - sw) * 3));
      if (lt > wp - 0.1) inkAt("BY 1 POINT!", W / 2, H * 0.1, 118, "#ff5fa2", (lt - wp + 0.05) / 0.4);
      return R0({ capY: H * 0.6 });
    },

    // 19. Vance went the same purple as those power-up bricks. (purple and steaming; Nina dancing behind him)
    fume(lt, sh) {
      const cam = use(G), D = sh.dur, wp = WA("fume", "s16", /^purple/i, 0.45), k = ease(clamp(lt / D));
      resetAll(); const vp = standPt(2.0, 0, 1.4); vp.y = 0; G.focus(vp, 10); crowd(lt, (l, i) => (i % 2 ? cheerO(l, i) : watchO(l, i)), -1.2);
      aimC(cam, vp.clone().add(V(lerp(-1.3, -1.1, k), 1.5, lerp(3.4, 3.0, k))), vp.clone().add(V(0.25, 1.1, 0)), 40);
      P(vanceHi, { pos: vp, dir: -1, expr: "angry", fume: sm(wp - 0.3, wp + 0.4, lt), props: { B: "popcorn" }, armB: [1.4, 1.2], armA: [0.6, 1.2], bounce: lt > wp + 0.4 ? Math.abs(Math.sin(lt * 20)) * 0.015 : 0 });
      const np = vp.clone().add(V(2.3, 0, -2.4)); P(nina, { pos: np, dir: 1, expr: "laugh", armA: [2.7 + Math.sin(lt * 9) * 0.2, 0.2], armB: [2.6 + Math.sin(lt * 8) * 0.2, 0.2], bounce: Math.abs(Math.sin(lt * 7)) * 0.09 });
      if (lt > wp - 0.05) { kit.draw((g) => { const a = clamp((lt - wp) / 0.35), [x, y] = kit.toScreen(head(vanceHi).add(V(0.55, 0.45, 0))); g.save(); g.globalAlpha = a; g.translate(x + 120, y - 40); g.rotate(0.12); g.scale(0.6 + 0.4 * eo(a * 2), 0.6 + 0.4 * eo(a * 2));
        const tex = { w: 280, h: 98 }; g.fillStyle = "#1d1b1f"; g.beginPath(); g.roundRect(-tex.w / 2 - 8, -tex.h / 2 - 8, tex.w + 16, tex.h + 16, 26); g.fill(); g.restore(); });
        kit.draw((g) => { const a = clamp((lt - wp) / 0.35), [x, y] = kit.toScreen(head(vanceHi).add(V(0.55, 0.45, 0))); const img = G.brickImg; if (!img) return; g.save(); g.globalAlpha = a; g.translate(x + 120, y - 40); g.rotate(0.12); g.scale(0.6 + 0.4 * eo(a * 2), 0.6 + 0.4 * eo(a * 2)); g.drawImage(img, -140, -49, 280, 98); g.restore(); });
        label(head(vanceHi).add(V(0.55, 0.45, 0)), "SAME!", (lt - wp - 0.25) / 0.4, "#c08bff", 70, 120, 70, 0.1); }
      return R0({ post: dofTo(head(vanceHi), 0.0009, 0.008), capY: H * 0.8 });
    },
  };
  // the purple brick's face as an image (for the inset next to Vance)
  { const t = (await import("../../sets/blitzarena.js")).brickFace("p", 0, 1, 1); G.brickImg = t.image; }
  // the HUD band and the boss bar show only when they fit the frame whole (never cropped at the edge)
  const _v = new THREE.Vector3(), inFrame = (m) => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); m.updateMatrixWorld(true); const cam = G.camera; cam.updateMatrixWorld(); const bb = m.geometry.boundingBox;
    for (let i = 0; i < 8; i++) { _v.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(m.matrixWorld).project(cam); if (_v.z > 1 || Math.abs(_v.x) > 0.97 || Math.abs(_v.y) > 0.97) return false; } return true; };
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { resetAll(); G.hudParts.forEach((m) => (m.visible = true)); const r = f(lt, sh, t);
    const hv = inFrame(G.hudParts[0]); G.hudParts.forEach((m) => (m.visible = hv)); if (G.hpBar.visible && !inFrame(G.hpBar)) G.hpBar.visible = false; return r; }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "CATCH IT. LET GO.", chips: [["BRICK BLITZ", "#ff5fa2"]], tFree: a.t + 0.05, genres: [wt(a, /^brick/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => ({ intro: 0.3 })[sh.id] || 0;
  return route;
}
