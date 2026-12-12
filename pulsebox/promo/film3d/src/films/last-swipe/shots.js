// LAST SWIPE. Fruit Frenzy on a plank stage in a tropical cove: Frenzy mode, sixty seconds, most points wins. Cold open
// on the last three seconds: Zara (eight, the free Steel blade) at 205, Hugo (Frenzy Master, Midnight board, Rainbow
// blade) already done on 216, and the golden melon flying right next to a bomb. It freezes, and rewinds. Hugo goes first:
// a three-fruit combo, a golden orange, 216. Zara: a bomb (-10). The three bananas: blue freeze, red frenzy, gold double.
// The last three seconds again: she cuts the blue banana first (FREEZE: the fruit slows to .4, the clock doesn't), then
// one swipe round the bomb through the gold, the lemon and the kiwi: 1 + 5 + 1 + 1 + a 4-fruit combo (+4) = 12. 217.
// Every fruit on screen is run by game.js with fruit-frenzy.js's own rules (runs.js).
import * as THREE from "three";
import { makeRuns } from "./runs.js";
import { createFruitCove, PX, gw, ZF, DECK, FRUIT, BAN } from "../../sets/fruitcove.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const tmap = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1] - (ks[0][0] - t) * ((ks[1][1] - ks[0][1]) / (ks[1][0] - ks[0][0])); for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } const n = ks.length - 1; return ks[n][1] + (t - ks[n][0]) * ((ks[n][1] - ks[n - 1][1]) / (ks[n][0] - ks[n - 1][0])); };
const C3 = (h) => new THREE.Color(h);

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const ZARAS = { ...BIG, h: 0.98, headR: 0.29, bw: 0.42, bh: 0.36, top: "#ff6a9a", bottom: "#2a3a6a", split: 0.36, pattern: "stripes", patC: "#ffffff", belt: "#2a2020",
  hat: "headband", hatC: "#2ec8c0", band: "#ffffff", hair: "bun", hairC: "#2a1a12", brows: "#2a1a12" };
const HUGOS = { ...BIG, h: 1.45, headR: 0.31, bw: 0.6, bh: 0.58, top: "#4a2a9a", bottom: "#1a1a2a", split: 0.3, pattern: "hoodie", patC: "#ffcf3a", belt: "#1a1020",
  hat: "none", hair: "spiky", hairC: "#f2c23a", brows: "#7a5a1a", shades: "#2a2a44" };
const FOLK = (i) => ({ ...BIG, h: 1.1 + (i % 3) * 0.09, headR: 0.27, bw: 0.48, bh: 0.54, top: ["#ffcf3a", "#3ec5ff", "#ff8a3a", "#7dffb0", "#ff5a5a", "#a05aff", "#ffffff", "#2ec8c0"][i % 8], bottom: ["#2a3a5a", "#3a3a4a", "#5a4a3a"][i % 3], split: 0.3,
  pattern: ["tee", "stripes", "hoodie", "dots", "tee", "stripes", "hoodie", "tee"][i % 8], patC: "#f4f0e6", shirt: "#f2f0ea", belt: "#2a2020", hat: ["cap", "none", "farmer", "none", "headband", "cap", "none", "farmer"][i % 8],
  hatC: ["#ff5a5a", "#000", "#e6cf8a", "#000", "#ffd23f", "#2ec8c0", "#000", "#f4e0a0"][i % 8], band: "#c8323a", hair: ["tuft", "bangs", "curly", "ponytail", "sides", "spiky", "long", "tuft"][i % 8],
  hairC: ["#2a2222", "#5a3a22", "#1a1a2a", "#c8a050", "#6a3a22", "#2a2222", "#d8783a", "#3a2a22"][i % 8], brows: "#2a2222" });
const ZC = "#ff6a9a", HC = "#a98aff";
const SKIN = { steel: { c: ["#ffffff", "#9fd8ff"] }, rainbow: { c: ["#ffffff", "#ff0000"], rainbow: true } };

export async function makeShots(renderer, tl) {
  const G = createFruitCove();
  for (const b of G.blades) for (const m of [b.glow, b.mid, b.core]) m.material.depthTest = false;
  G.blades.forEach((b) => (b.tip.material.depthTest = false));
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, ...o });
  const zara = mk(ZARAS, { res: 1.6 }), zaraHi = mk(ZARAS, { res: 3.2 }), hugo = mk(HUGOS, { res: 1.6 }), hugoHi = mk(HUGOS, { res: 3.2 });
  const folk = Array.from({ length: 10 }, (_, i) => mk(FOLK(i), { res: 1.1 }));
  const S = (id) => tl.shots.find((s) => s.id === id), D = (id) => (S(id) ? S(id).dur : 3), WA = (shot, line, re, f) => (S(shot) ? wordAt(S(shot), line, re, f) : 1);
  const { RC, RH, RZ, RF, RR, RD, RI, RZEN } = makeRuns();
  const FZ = 0.64, TEND = RC.o.timeL0;
  const goldT = (sh) => Math.min(wordAt(sh, "s6", /^fruit/i, 0.35) + 0.3, wordAt(sh, "s6", /^five/i, 0.6) - 0.15);   // the golden fruit is cut just after "fruit?"   // the cold open stops here: the blue banana, the bomb and the golden melon all up, nothing cut yet
  window.lastSwipe = { RC, RH, RZ, RF, RR, RD, RI, RZEN };

  // ------------------------------------------------------------------ the game on the board
  const P2 = (x, y, z) => gw(x, y, z);
  const _e = new THREE.Euler();
  const SIGN = G.world.children.find((m) => m.isMesh && m.geometry.parameters && m.geometry.parameters.width === 6.4 && m.geometry.parameters.height === 1.33);
  const hideAll = () => { if (SIGN) SIGN.visible = true; G.things.forEach((o) => (o.visible = false)); G.shock.visible = false; for (const b of G.blades) { for (const m of [b.glow, b.mid, b.core]) m.geometry.setDrawRange(0, 0); b.tip.visible = false; }
    G.juice.clear(); G.smoke.clear(); G.glints.clear(); stainDraw(null, 0); };
  const pick = (arr, used, key) => { const i = used[key] = (used[key] || 0); used[key] = i + 1; return arr[i] || null; };
  // the juice stains (splat(): blobs, drops and runs at .42 / .65 / .38, fading by 10% every .4 s)
  let stainKey = "";
  function stainDraw(run, gt) { const key = run ? run.slices.filter((s) => s.t <= gt).length + ":" + Math.floor((gt + 10) / 0.4) + ":" + run.o.T : ""; if (key === stainKey) return; stainKey = key;
    const g = G.stain.userData.g; g.clearRect(0, 0, 700, 390); if (run) for (const s of run.slices) { if (s.t > gt) continue; const f = Math.pow(0.9, Math.floor((gt - s.t) / 0.4)), r = (FRUIT[s.n] ? FRUIT[s.n].r : 50) * 0.5, x = (s.x + 60) * 0.5, y = (s.y + 60) * 0.5;
      const col = s.gold ? "#ffd84a" : FRUIT[s.n] ? FRUIT[s.n].j : BAN[s.n][0], rr = rng(Math.floor(s.t * 977) + s.i); g.fillStyle = col;
      g.globalAlpha = 0.42 * f; for (let i = 0; i < 7; i++) { const a = rr() * TAU, d = rr() * r * 0.5; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.35 + rr() * 0.35), 0, TAU); g.fill(); }
      g.globalAlpha = 0.65 * f; for (let i = 0; i < 16; i++) { const a = s.ang + (rr() - 0.5) * 1.4 + (i % 2 ? Math.PI : 0), d = r * (0.7 + rr() * 1.6), z = (2 + rr() * 6) * 0.5; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, z, 0, TAU); g.fill(); } }
    g.globalAlpha = 1; G.stain.needsUpdate = true; }
  // a blade trail (drawBlade: three tapering layers, 26 / 12 / 5.5 px, and a glow at the tip)
  const _c = new THREE.Color();
  const ribbon = (m, pts, hw, colF, z) => { const pos = m.geometry.attributes.position, col = m.geometry.attributes.color, n = Math.min(pts.length, 200);
    if (n < 2) { m.geometry.setDrawRange(0, 0); return; }
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, k = Math.pow(i / (n - 1), 0.8) * hw, p = pts[i];
      const A = gw(p[0] + nx * k, p[1] + ny * k, z), B = gw(p[0] - nx * k, p[1] - ny * k, z); pos.setXYZ(i * 2, A.x, A.y, A.z); pos.setXYZ(i * 2 + 1, B.x, B.y, B.z);
      colF(i / (n - 1), _c); col.setXYZ(i * 2, _c.r, _c.g, _c.b); col.setXYZ(i * 2 + 1, _c.r, _c.g, _c.b); }
    pos.needsUpdate = true; col.needsUpdate = true; m.geometry.setDrawRange(0, (n - 1) * 6); };
  const drawBlade = (bi, pts, skin, lt) => { const b = G.blades[bi], s = SKIN[skin], z = ZF + 0.6;
    const hue = (u) => (lt * 300 + u * 300) % 360, c1 = C3(s.c[1]), c0 = C3(s.c[0]);
    ribbon(b.glow, pts, 26, (u, c) => (s.rainbow ? c.setHSL(hue(u) / 360, 1, 0.62) : c.copy(c1)).multiplyScalar(0.4 * u), z);
    ribbon(b.mid, pts, 12, (u, c) => (s.rainbow ? c.setHSL(hue(u) / 360, 1, 0.62) : c.copy(c1)).multiplyScalar(0.9 * u), z + 0.01);
    ribbon(b.core, pts, 5.5, (u, c) => c.copy(C3("#ffffff")).lerp(c0, u).multiplyScalar(0.4 + 0.6 * u), z + 0.02);
    const tp = pts[pts.length - 1]; b.tip.visible = true; b.tip.position.copy(gw(tp[0], tp[1], z + 0.03)); b.tip.scale.setScalar(52 * PX * 2.2); b.tip.material.color.copy(s.rainbow ? C3(`hsl(${Math.round(hue(1))},100%,60%)`) : c1); b.tip.material.opacity = 0.8 * clamp(1 - tp[2] / 0.19); };
  // particles: juice (20 drops per slice, gravity 900), gold glints, the bomb's fire and smoke
  const burstP = (pool, x, y, age, seed, cols, n, sp, life, grav = 900, up = 0, z = ZF + 0.2) => { if (age < 0 || age > life) return; for (let j = 0; j < n; j++) { const a = hsh(seed, j, 1) * TAU, v = sp * (0.3 + 0.7 * hsh(seed, j, 2)), vz = (hsh(seed, j, 3) - 0.3) * 1.5;
      pool.add(gw(x + Math.cos(a) * v * age, y + Math.sin(a) * v * age - up * age + grav * age * age / 2, z + vz * age), C3(cols[j % cols.length]), 1); } };
  // show a run at game time gt
  const showRun = (run, gt, o = {}) => {
    const s0 = run.state(gt), used = {}, lt = o.lt ?? gt, ok = (i) => !o.only || o.only.includes(i);
    const s = o.only ? { ...s0, items: s0.items.filter((x) => ok(x.i)), halves: s0.halves.filter((x) => ok(x.i)), swipe: s0.swipe.filter((sw) => sw.some((p) => Math.hypot(p[0] - o.near[0], p[1] - o.near[1]) < 200)) } : s0;
    for (const it of s.items) { let obj = null, r = it.r;
      if (it.kind === "fruit") obj = it.gold ? pick(G.pools.gold[it.n], used, "g" + it.n) : pick(G.pools.whole[it.n], used, "w" + it.n);
      else if (it.kind === "ban") obj = pick(G.pools.ban[it.n], used, "b" + it.n); else obj = pick(G.pools.bomb, used, "bomb");
      if (!obj) continue; obj.visible = true; obj.position.copy(gw(it.x, it.y, ZF)); obj.scale.setScalar(r * PX * (it.kind === "ban" ? 0.95 : 1));
      obj.rotation.set(0.25, it.kind === "ban" ? 0.3 : it.a * 0.4, -it.a);
      if (it.kind === "bomb") { obj.rotation.set(0.1, Math.PI, Math.sin(gt * 3 + it.i) * 0.25); obj.userData.spark.scale.setScalar(1.1 + 0.5 * Math.abs(Math.sin(lt * 37 + it.i))); obj.userData.glow.material.opacity = 0.35 + 0.25 * Math.abs(Math.sin(lt * 6)); }
      if (it.kind === "ban") obj.userData.glow.material.opacity = 0.45 + 0.2 * Math.sin(lt * 8); }
    for (const h of s.halves) { const arr = BAN[h.n] ? G.pools.banHalf[h.n] : h.gold ? G.pools.ghalf[h.n] : G.pools.half[h.n], obj = pick(arr, used, "h" + h.n + h.gold); if (!obj) continue;
      const pa = h.ang + Math.PI / 2, cx = Math.cos(pa) * h.side, cy = -Math.sin(pa) * h.side, beta = Math.atan2(-cx, cy), spin = -(h.a - (h.ang + (h.side < 0 ? Math.PI : 0)));
      obj.visible = true; obj.position.copy(gw(h.x, h.y, ZF)); obj.scale.setScalar((FRUIT[h.n] ? FRUIT[h.n].r : 50) * PX);
      _e.set(h.side * (0.55 + h.age * 1.2), 0, beta + spin, "ZXY"); obj.rotation.copy(_e); }
    for (const sl of run.slices) { if (!ok(sl.i)) continue; const age = gt - sl.t; const cols = sl.gold ? ["#ffe36e", "#ffc000", "#ffffff"] : FRUIT[sl.n] ? [FRUIT[sl.n].j, FRUIT[sl.n].j, "#ffffff"] : [BAN[sl.n][0], BAN[sl.n][2][0]];
      burstP(G.juice, sl.x, sl.y, age, sl.t * 31 + sl.i, cols, 20, 420, 0.6);
      if (sl.gold || sl.kind === "ban") burstP(G.glints, sl.x, sl.y, age, sl.t * 17, sl.gold ? ["#ffe36e", "#ffffff"] : [BAN[sl.n][0], "#ffffff"], 30, 520, 0.8, 300); }
    for (const b of run.bombs) { const age = gt - b.t; if (age < 0 || age > 1.4) continue; const k = age / 0.7;
      if (k < 1) { G.shock.visible = true; G.shock.position.copy(gw(b.x, b.y, ZF + 0.3)); G.shock.scale.setScalar((40 + 520 * k) * PX); G.shock.material.opacity = 1 - k; }
      burstP(G.glints, b.x, b.y, age, 7 + b.t, ["#ffcf3a", "#ff6a2a", "#ffffff"], 60, 700, 0.5, 300);
      burstP(G.smoke, b.x, b.y, age, 9 + b.t, ["#4a4a52", "#6a6a72", "#2a2a30"], 40, 260, 1.4, -60, 40); }
    for (const [i, sw] of s.swipe.entries()) drawBlade(Math.min(i, 1), sw, o.blade || "steel", lt);
    stainDraw(o.only ? null : run, gt); G.juice.done(); G.smoke.done(); G.glints.done();
    return s;
  };

  // ------------------------------------------------------------------ the players
  const cardBasis = (pos) => { const cam = kit.cur.camera, th = Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z); return { right: V(Math.cos(th), 0, -Math.sin(th)), toCam: V(Math.sin(th), 0, Math.cos(th)) }; };
  const shoulder = (c, pos, dir, side) => { const S0 = c.spec, hr = S0.headR, bh = S0.bh, legL = S0.h - hr * 1.72 - bh, shY = legL - 0.02 + bh - bh * 0.18, b = cardBasis(pos); return pos.clone().addScaledVector(b.right, side * dir * S0.bw * 0.44).add(V(0, shY, 0)); };
  const pointArm = (c, pos, dir, side, T) => { const sh = shoulder(c, pos, dir, side), b = cardBasis(pos), d = T.clone().sub(sh); return [Math.atan2(side * dir * d.dot(b.right), -d.y), 0.12]; };
  // the player at the stage, back to us, the right arm following the blade's tip
  const PLAY = V(-0.95, DECK, 2.55);
  const player = (c, s, lt, o = {}) => { const pos = o.pos || PLAY, dir = 1; let armB = [0.5 + Math.sin(lt * 2) * 0.05, 0.6];
    const sw = s.swipe[s.swipe.length - 1]; if (sw) { const tp = sw[sw.length - 1]; armB = pointArm(c, pos, dir, 1, gw(tp[0], tp[1], ZF)); }
    else if (o.rest) armB = o.rest;
    P(c, { pos, dir, back: true, armA: [0.35, 0.4], armB, expr: "determined", bounce: o.bounce || 0, ...o.extra }); };

  // ------------------------------------------------------------------ the crowd at the sides of the stage
  const SPOTS = [[-4.6, 4.2], [-5.4, 5.4], [-6.2, 3.6], [-4.9, 6.8], [-6.6, 6.0], [4.6, 4.2], [5.4, 5.4], [6.2, 3.6], [4.9, 6.8], [6.6, 6.0]];
  const facing = (pos, target) => { const cam = kit.cur.camera, [ax] = kit.toScreen(pos.clone().add(V(0, 0.8, 0))), [bx] = kit.toScreen(target); const f = target.clone().sub(pos).setY(0).normalize(), v = cam.position.clone().sub(pos).setY(0).normalize(); return { dir: bx > ax ? 1 : -1, back: v.dot(f) < -0.62 }; };
  const crowd = (lt, f = () => ({}), skip = []) => folk.forEach((c, i) => { if (skip.includes(i)) return; const p = V(SPOTS[i][0], 0, SPOTS[i][1]), fc = facing(p, V(0, 3.5, 0.6)); P(c, { pos: p, dir: fc.dir, back: fc.back, expr: "happy", armA: [0.4, 0.3], armB: [0.4, 0.3], t: lt + i, ...f(lt, i, p) }); });
  const cheerO = (lt, i) => ({ expr: "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.07, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });
  const watchO = (lt, i) => ({ expr: ["neutral", "smile", "shock", "neutral", "smile"][i % 5], armA: [0.3, 0.6], armB: [0.3, 0.6] });

  // ------------------------------------------------------------------ the frame: banners, labels, the game's HUD
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.35 ? Math.max(0, (dur - a) / 0.35) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = `400 ${px}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; const tw = g.measureText(text).width; if (tw > W - 80) g.scale((W - 80) / tw, (W - 80) / tw); g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, clamp(x + dx, 70 + text.length * px * 0.24, W - 70 - text.length * px * 0.24), y + dy, px * s, col, rot, clamp(k * 4)); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); } g.restore(); });
  const whip = (cam, lt, dir = 1, d = 0.2) => { if (lt >= d) return 0; const k = 1 - eo(lt / d); cam.rotateY(dir * k * 0.55); return k; };
  const whipDraw = (k) => k > 0.02 && kit.draw((g) => { g.save(); const r = rng(Math.floor(k * 100) + 3); for (let i = 0; i < 40; i++) { g.globalAlpha = k * (0.15 + r() * 0.3); g.fillStyle = r() > 0.5 ? "#ffffff" : "#e0f8ff"; const y = r() * H, w = 200 + r() * 700; g.fillRect(r() * W - w / 2, y, w, 3 + r() * 10); } g.restore(); });
  const txt = (g, s, x, y, px, col, al = "center", a = 1, lw = 0.18) => { if (a <= 0) return; g.save(); g.globalAlpha = clamp(a); g.font = `400 ${px}px 'Luckiest Guy', sans-serif`; g.textAlign = al; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * lw; g.strokeStyle = "#1d1b1f"; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.restore(); };
  const ring = (p, k, col, rad = 90, lt = 0) => k > 0 && kit.draw((g) => { const [x, y] = kit.toScreen(p); g.save(); g.globalAlpha = clamp(k * 3); for (const [w, c] of [[18, "#1d1b1f"], [9, col]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, rad * (0.8 + 0.2 * eo(k * 3)) + 5 * Math.sin(lt * 10), 0, TAU); g.stroke(); } g.restore(); });
  const cross = (p, k, rad = 70) => k > 0 && kit.draw((g) => { const [x, y] = kit.toScreen(p); g.save(); g.globalAlpha = clamp(k * 3); g.lineCap = "round"; const r = rad * eo(k * 3); for (const [w, c] of [[30, "#1d1b1f"], [16, "#ff3a3a"]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); } g.restore(); });
  const snow = (g, cx, cy, r) => { g.beginPath(); for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); } g.stroke(); };
  // the HUD (the game's, laid out for a tall frame): the clock top left (red under ten seconds), the score in the middle,
  // the mode top right; the power-up pills; N FRUIT COMBO! +N; the freeze and frenzy washes; the game's pops
  const hud = (s, o = {}) => { if (SIGN && o.a !== 0) SIGN.visible = false; hudDraw(s, o); };
  const hudDraw = (s, o = {}) => kit.draw((g) => { const a = o.a ?? 1; if (a <= 0) return; g.save(); g.globalAlpha = a; const lt = o.lt ?? s.t;
    if (s.eff.freeze > 0) { const k = Math.min(1, s.eff.freeze, (5 - s.eff.freeze) * 4) * 0.55, fg = g.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 1150); fg.addColorStop(0, "rgba(160,230,255,0)"); fg.addColorStop(1, `rgba(170,235,255,${k})`); g.fillStyle = fg; g.fillRect(0, 0, W, H);
      g.strokeStyle = `rgba(255,255,255,${k * 1.6})`; g.lineWidth = 7; g.lineCap = "round"; for (const [cx, cy] of [[90, 330], [W - 90, 330], [90, H - 120], [W - 90, H - 120]]) snow(g, cx, cy, 60); }
    if (s.eff.frenzy > 0) { const k = (0.25 + 0.15 * Math.sin(lt * 14)) * Math.min(1, s.eff.frenzy), fg = g.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1150); fg.addColorStop(0, "rgba(255,90,30,0)"); fg.addColorStop(1, `rgba(255,90,30,${k})`); g.fillStyle = fg; g.fillRect(0, 0, W, H); }
    const top = o.top ?? 150;
    if (o.band !== false) { const gr = g.createLinearGradient(0, 0, 0, top + 170); gr.addColorStop(0, "rgb(34,16,6)"); gr.addColorStop(0.72, "rgb(34,16,6)"); gr.addColorStop(1, "rgba(34,16,6,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, top + 170); }
    if (s.timeL != null && o.clock !== false) { const t = Math.ceil(s.timeL - 1e-6), low = s.timeL < 10, px = low ? 84 + 8 * Math.sin(lt * 10) : 80; txt(g, `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`, 56, top, px * (o.clockZ || 1), low ? "#ff5a4a" : "#ffffff", "left"); }
    if (o.score !== false) txt(g, String(s.score), W / 2, top, 120 * (o.scoreZ || 1), o.scoreC || "#ffffff");
    txt(g, o.mode || "FRENZY", W - 56, top, 50, "rgba(255,240,210,.95)", "right");
    let by = top + 96; for (const [k2, c, lab, tot] of [["double", "#ffd23a", "x2", 7], ["freeze", "#7fe0ff", "FREEZE", 5], ["frenzy", "#ff7a3a", "FRENZY", 5]]) if (s.eff[k2] > 0) { g.fillStyle = "rgba(40,18,4,.75)"; g.beginPath(); g.roundRect(48, by - 34, 200, 76, 22); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(60, by + 28, 176 * s.eff[k2] / tot, 8, 4); g.fill(); txt(g, lab, 148, by - 2, 40, c, "center", 1, 0.12); by += 92; }
    if (o.rival) { g.fillStyle = "rgba(40,18,4,.75)"; g.beginPath(); g.roundRect(W - 300, top + 62, 252, 76, 22); g.fill(); txt(g, o.rival, W - 174, top + 100, 46, HC, "center", 1, 0.12); }
    if (s.combo && o.combo !== false) { const age = s.t - s.combo.t, ct = 1.3 - age, k = ct / 1.3, z = 1 + Math.max(0, k - 0.8) * 2; g.save(); g.globalAlpha = Math.min(1, ct * 3) * a; g.translate(W / 2, o.comboY ?? H * 0.27); g.scale(z, z); txt(g, `${s.combo.n} FRUIT COMBO!`, 0, 0, 96, "#ffe36e"); txt(g, `+${s.combo.bonus}`, 0, 92, 70, "#ffffff"); g.restore(); }
    g.restore(); });
  const pops = (run, gt) => kit.draw((g) => { for (const p of run.pops) { const a = gt - p.t; if (a < 0 || a > 0.9) continue; if (p.text.startsWith("+") && run.combos.some((c) => Math.abs(c.t - p.t) < 1e-6)) continue; const [x, y] = kit.toScreen(gw(p.x, p.y, ZF)); txt(g, p.text, clamp(x, 120, W - 120), y - a * 90, (p.c === "#ff4a4a" ? 110 : 96) * (0.6 + 0.4 * eo(a / 0.15)), p.c, "center", Math.min(1, (0.9 - a) * 4)); } });
  // the game's power-up banner (FREEZE! / FRENZY! / DOUBLE POINTS!) when a banana is cut
  const banBanner = (run, gt, y = H * 0.36, px = 130) => { for (const b of run.bans) banner(BAN[b.bt][1], BAN[b.bt][0], gt - b.t + 0.02, y, px, 1.4); };
  const FX = { grain: 0, vignette: 0.18 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  const rows = (z, h, zFirst = false) => { const a = { name: "HUGO", col: HC, score: h }, b = { name: "ZARA", col: ZC, score: z }; return zFirst ? [b, a] : [a, b]; };
  // the game-view camera: in front of the stage, the board filling the frame, the player at the bottom
  const gameCam = (cam, o = {}) => aim(cam, V(0.15 + (o.dx || 0), 2.55 + (o.dy || 0), 11.2 + (o.dz || 0)), V(0.15 + (o.lx || 0), 3.95 + (o.ly || 0), 0.6), o.fov ?? 46);
  const BN = G.board.position.clone(), N0 = V(Math.sin(G.board.rotation.y), 0, Math.cos(G.board.rotation.y));
  const R0B = V(Math.cos(G.board.rotation.y), 0, -Math.sin(G.board.rotation.y)), BP = (r, n, y = 0) => BN.clone().addScaledVector(R0B, r).addScaledVector(N0, n).add(V(0, y, 0));
  const boardCam = (cam, k, o = {}) => aim(cam, BP(o.x ?? 0.2, lerp(o.d0 ?? 11.6, o.d1 ?? 10.8, k), lerp(2.2, 2.4, k)), BP(o.lx ?? 0, 0, o.ly ?? 3.1), 46);
  const BCROWD = [[-1.95, 1.1], [1.95, 1.1], [-2.3, 2.0], [2.35, 2.1], [-1.5, 2.9], [1.6, 3.0]];
  const crowdB = (lt, f) => BCROWD.forEach(([r, n], i) => { const c = folk[i], p = BP(r, n); P(c, { pos: p, dir: r < 0 ? 1 : -1, expr: "happy", armA: [0.4, 0.3], armB: [0.4, 0.3], t: lt + i, ...f(lt, i, p) }); });

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1-2. Three seconds left. Eleven points behind. / And the golden fruit is right next to a bomb. (the game view: the
    // fruit coming up in slow motion; at "And" it all stops; the gold and the bomb marked)
    hook(lt, sh) {
      const cam = use(G), D0 = sh.dur, fz = sh.L("h2") - 0.08, gt = lt < fz ? FZ - (fz - lt) * 0.25 : FZ; G.focus(V(0, 3, 1.5), 9); G.setBoard(0);
      if (lt < fz) { const k = ease(clamp(lt / fz)); gameCam(cam, { dz: lerp(0.6, -0.4, k), dy: lerp(-0.3, 0, k) }); hand(cam, 0.02, lt); }
      else { const l = lt - fz, k = ease(clamp(l / (D0 - fz))); gameCam(cam, { dz: lerp(-0.4, -1.4, k), dx: lerp(0, -0.3, k), lx: lerp(0, -0.25, k), ly: lerp(0, 0.2, k) }); }
      const s = showRun(RC, gt, { lt }); player(zara, s, lt);
      const th = wordAt(sh, "h1", /^three/i, 0.1), el = wordAt(sh, "h1", /^eleven/i, 0.5);
      hud(s, { rival: "HUGO 216", lt, clockZ: lt > th && lt < th + 0.6 ? 1.3 : 1, scoreC: lt > el - 0.1 ? "#ff8a8a" : "#ffffff" });
      if (lt > el - 0.05) kit.draw((g) => txt(g, "-11", W / 2 + 170, 210, 70, "#ff5a4a", "center", clamp((lt - el) * 4)));
      if (lt > fz) { const l = lt - fz; flash(0.6 * (1 - l / 0.25));
        const go = wordAt(sh, "h2", /^golden/i, 0.3), bo = wordAt(sh, "h2", /^bomb/i, 0.85), it = RC.state(FZ).items, M = it.find((x) => x.gold), B = it.find((x) => x.kind === "bomb");
        ring(gw(M.x, M.y), (lt - go) / 0.4, "#ffe36e", 90, lt); label(gw(M.x, M.y - 110), "GOLD", (lt - go) / 0.4, "#ffe36e", 92);
        ring(gw(B.x, B.y), (lt - bo) / 0.4, "#ff3a3a", 80, lt); label(gw(B.x + 30, B.y + 110), "BOMB", (lt - bo) / 0.4, "#ff5a4a", 92); }
      return R0({ capY: H * 0.84 });
    },

    // 3. Rewind to the start. (the cove from above and in front, everything running backwards)
    rewind(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), gt = lerp(FZ, -2.3, Math.pow(clamp(lt / (D0 - 0.1)), 0.7)); G.focus(V(0, 2, 2), 14); G.setBoard(0);
      aim(cam, V(lerp(3.5, -3.0, k), lerp(5.5, 7.0, k), lerp(18, 20, k)), V(0, 4.6, 0.6), 50);
      const s = showRun(RC, gt, { lt: -lt }); player(zara, s, lt); crowd(lt, watchO);
      rewindFx(Math.sin(clamp(lt / D0) * Math.PI) * 0.5 + 0.1, lt); kit.draw((g) => { g.fillStyle = "rgba(29,20,48,.7)"; g.beginPath(); g.roundRect(W / 2 - 300, 130, 600, 140, 70); g.fill(); }); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, 200, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
      return R0({ capY: H * 0.7 });
    },

    // 4. Fruit Frenzy. Swipe to slice. Never touch a bomb. (down onto the cove and the stage; a wave of fruit, sliced; a bomb
    // goes up untouched)
    intro(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / (D0 * 0.75))); G.focus(V(0, 2, 2), 16); G.setBoard(0);
      aim(cam, V(lerp(-9, 0.4, k), lerp(14, 3.4, k), lerp(34, 17.5, k)), V(lerp(0, 0.1, k), lerp(1.5, 4.6, k), 0.6), lerp(48, 46, k));
      const ff = wordAt(sh, "s1", /^fruit/i, 0.02), sw = wordAt(sh, "s1", /^swipe/i, 0.35), nv = wordAt(sh, "s1", /^never/i, 0.7), bo = wordAt(sh, "s1", /^bomb/i, 0.9);
      const B = RI.items.find((x) => x.kind === "bomb"), bt = B.t + 0.95, gt = tmap([[0, 0.6], [bo, bt], [bo + 1, bt + 0.8]])(lt);
      const s = showRun(RI, gt, { lt }); crowd(lt, (l, i) => (i % 3 ? watchO(l, i) : cheerO(l, i)));
      P(hugo, { pos: V(-2.2, DECK, 2.9), dir: 1, expr: "smug", armA: [0.3, 0.3], armB: [0.3, 0.3] }); P(zara, { pos: V(2.3, DECK, 2.9), dir: -1, expr: "smile", armA: [0.3, 0.3], armB: [0.3, 0.3] });
      const out = clamp((D0 - 0.15 - lt) / 0.25);
      kit.draw((g) => { kit.ink(g, "FRUIT FRENZY", W / 2, H * 0.14, 150 * (0.7 + 0.3 * eo((lt - ff) * 3)), "#ffcf3a", -0.05, clamp((lt - ff) * 5) * out);
        kit.ink(g, "SWIPE TO SLICE", W / 2, H * 0.215, 84 * (0.7 + 0.3 * eo((lt - sw) * 3)), "#ffffff", -0.05, clamp((lt - sw) * 5) * out); });
      const bi = s.items.find((x) => x.kind === "bomb"); if (bi && lt > nv - 0.1) { ring(gw(bi.x, bi.y), (lt - nv) / 0.4, "#ff3a3a", 60, lt); label(gw(bi.x, bi.y - 120), "NEVER!", (lt - nv) / 0.4, "#ff5a4a", 90); }
      return R0({ capY: H * 0.84 });
    },

    // 5. Hugo. Frenzy Master. Never loses. (on the stage, arms folded, shades)
    hugo(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), p = V(0.3, DECK, 2.8); G.focus(p, 8); G.setBoard(3);
      aim(cam, p.clone().add(V(lerp(1.1, 0.8, k), lerp(1.55, 1.6, k), lerp(4.6, 4.0, k))), p.clone().add(V(0, 1.35, 0)), 40);
      const fm = wordAt(sh, "s2", /^frenzy/i, 0.35), nv = wordAt(sh, "s2", /^never/i, 0.7);
      P(hugoHi, { pos: p, dir: -1, expr: lt > nv ? "smug" : "grin", armA: lt > fm ? [2.5 + Math.sin(lt * 6) * 0.06, 0.5] : [0.9, 1.4], armB: lt > fm ? [2.4 + Math.sin(lt * 6 + 1) * 0.06, 0.5] : [0.9, 1.4] }); crowd(lt, watchO);
      kit.sparkle(head(hugoHi).add(V(0, 0.3, 0)), lt, sm(fm - 0.1, fm + 0.3, lt), 260);
      kit.draw((g) => { kit.ink(g, "FRENZY MASTER", W / 2, H * 0.11, 110 * (0.7 + 0.3 * eo((lt - fm) * 3)), "#ffcf3a", -0.05, clamp((lt - fm) * 5));
        kit.ink(g, "NEVER LOSES", W / 2, H * 0.185, 92 * (0.7 + 0.3 * eo((lt - nv) * 3)), "#ffffff", -0.05, clamp((lt - nv) * 5)); });
      return R0({ post: dofTo(head(hugoHi), 0.0008, 0.007), capY: H * 0.84 });
    },

    // 6. Zara. Eight years old. The free blade. (small, on the stage; a Steel swipe flashes past)
    zara(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), p = V(-0.2, DECK, 2.8); G.focus(p, 8); G.setBoard(0);
      aim(cam, p.clone().add(V(lerp(-0.9, -0.7, k), lerp(1.05, 1.1, k), lerp(3.6, 3.1, k))), p.clone().add(V(0.05, 0.95, 0)), 40);
      const ei = wordAt(sh, "s3", /^eight/i, 0.3), fr = wordAt(sh, "s3", /^free/i, 0.75);
      P(zaraHi, { pos: p, dir: 1, expr: lt > fr ? "determined" : "smile", armA: lt > ei && lt < ei + 0.9 ? [2.6, 0.3] : [0.35, 0.3], armB: lt > fr ? [2.3, 0.2] : [0.4, 0.3] }); crowd(lt, watchO);
      kit.draw((g) => { kit.ink(g, "AGE 8", W / 2, H * 0.11, 120 * (0.7 + 0.3 * eo((lt - ei) * 3)), ZC, -0.05, clamp((lt - ei) * 5));
        kit.ink(g, "STEEL BLADE · FREE", W / 2, H * 0.185, 84 * (0.7 + 0.3 * eo((lt - fr) * 3)), "#9fd8ff", -0.05, clamp((lt - fr) * 5)); });
      // the Steel blade: one swish across the frame at "free"
      const a = lt - fr; if (a > 0 && a < 0.5) kit.draw((g) => { g.save(); g.globalCompositeOperation = "lighter"; const x1 = lerp(-100, W + 200, eo(a / 0.3)), x0 = x1 - 500, y = H * 0.3; const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, "rgba(159,216,255,0)"); gr.addColorStop(1, "rgba(220,240,255,.95)");
        g.fillStyle = gr; g.globalAlpha = clamp((0.5 - a) * 4); g.beginPath(); g.moveTo(x0, y + 60); g.quadraticCurveTo((x0 + x1) / 2, y - 40, x1, y - 60); g.lineTo(x1, y - 40); g.quadraticCurveTo((x0 + x1) / 2, y, x0, y + 62); g.fill(); g.restore(); });
      return R0({ post: dofTo(head(zaraHi), 0.0008, 0.007), capY: H * 0.84 });
    },

    // 7. Frenzy mode. Sixty seconds. Most points wins. (both on the stage; the game's three modes, Frenzy picked)
    mode(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)); G.focus(V(0, 2, 2), 10); G.setBoard(0);
      aim(cam, V(lerp(0.6, 0.2, k), lerp(2.2, 2.3, k), lerp(9.0, 8.2, k)), V(0, 2.6, 1.5), 46);
      P(hugo, { pos: V(0.85, DECK, 2.9), dir: -1, expr: "smug", armA: [0.9, 1.4], armB: [0.9, 1.4] }); P(zara, { pos: V(-0.8, DECK, 2.9), dir: 1, expr: "determined", armA: [0.3, 0.3], armB: [0.4, 0.3] }); crowd(lt, watchO);
      const fr = wordAt(sh, "s4", /^frenzy/i, 0.05), sx = wordAt(sh, "s4", /^sixty/i, 0.4), mo = wordAt(sh, "s4", /^most/i, 0.7);
      kit.draw((g) => { const a = clamp(lt * 5); const M = [["CLASSIC", "3 misses · bombs", "#7dffb0"], ["FRENZY", "60 s rush", "#ff8a3a"], ["ZEN", "90 s · no bombs", "#7fe0ff"]];
        M.forEach(([n, d, c], i) => { const on = i === 1 && lt > fr, y = 220 + i * 150, z = on ? 1 + 0.06 * eo((lt - fr) * 4) : 1, w = 720; g.save(); g.globalAlpha = a * (on || lt < fr ? 1 : 0.55); g.translate(W / 2, y); g.scale(z, z);
          g.fillStyle = on ? "rgba(255,138,58,.95)" : "rgba(40,18,4,.82)"; g.beginPath(); g.roundRect(-w / 2, -58, w, 116, 40); g.fill(); g.lineWidth = 8; g.strokeStyle = on ? "#ffe36e" : "rgba(255,240,210,.5)"; g.stroke();
          txt(g, n, -w / 2 + 44, -2, 64, on ? "#ffffff" : c, "left", 1, 0.14); g.font = "800 38px Nunito, sans-serif"; g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = on ? "#2a1004" : "rgba(255,240,210,.9)"; g.fillText(d, w / 2 - 40, 2); g.restore(); }); });
      if (lt > sx - 0.1) banner("60 SECONDS", "#ffe36e", lt - sx + 0.1, H * 0.43, 120, 9);
      if (lt > mo - 0.1) banner("MOST POINTS WINS", "#ffffff", lt - mo + 0.1, H * 0.5, 92, 9);
      return R0({ capY: H * 0.91 });
    },

    // 8. Hugo went first. Three in one swipe: combo bonus! (the game view, Midnight board, Rainbow blade)
    combo(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), wc = wordAt(sh, "s5", /^combo/i, 0.8), gt = RH.combos[0].t + (lt - wc) - 0.05; G.focus(V(0, 3, 1.5), 9); G.setBoard(3);
      gameCam(cam, { dz: lerp(0.4, -0.4, k), dx: lerp(0.3, 0, k) });
      const s = showRun(RH, gt, { lt, blade: "rainbow" }); player(hugo, s, lt, { pos: V(-1.05, DECK, 2.6) }); pops(RH, gt);
      hud(s, { lt, mode: "FRENZY" });
      const th = wordAt(sh, "s5", /^three/i, 0.5), sl = RH.slices.filter((x) => x.hits <= 3 && x.t > RH.combos[0].t - 0.5);
      sl.forEach((x, i) => { const a = gt - x.t; if (a > 0) label(gw(x.x, x.y - 90), String(i + 1), clamp(a * 3) * clamp((RH.combos[0].t - gt) * 6), "#ffffff", 100); });
      if (lt > th - 0.2 && lt < wc) banner("3 IN ONE SWIPE", "#ffffff", lt - th + 0.2, H * 0.5, 84, wc - th + 0.2);
      return R0({ capY: H * 0.84 });
    },

    // 9. Golden fruit? Five points. (a golden orange: +1, and the game's +4)
    gold(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), G5 = RH.slices.find((x) => x.gold), tS = goldT(sh), gt = G5.t + (lt - tS) * 0.6; G.focus(V(0, 3, 1.5), 9); G.setBoard(3);
      const gp = gw(G5.x, G5.y); aim(cam, V(gp.x + lerp(0.25, 0.1, k), gp.y - 0.35, lerp(6.6, 6.0, k)), V(gp.x, gp.y - 0.15, ZF), 46);
      const s = showRun(RH, gt, { lt, blade: "rainbow", only: [G5.i], near: [G5.x, G5.y] }); pops(RH, gt);
      const gi = s.items.find((x) => x.gold), go = wordAt(sh, "s6", /^golden/i, 0.1), fv = wordAt(sh, "s6", /^five/i, 0.6);
      if (gi) { const p = gw(gi.x, gi.y); kit.draw((g) => { const [x, y] = kit.toScreen(p); g.save(); g.globalCompositeOperation = "lighter"; const gr = g.createRadialGradient(x, y, 60, x, y, 260); gr.addColorStop(0, "rgba(255,200,40,.45)"); gr.addColorStop(1, "rgba(255,200,40,0)"); g.fillStyle = gr; g.fillRect(x - 260, y - 260, 520, 520); g.restore(); });
        kit.sparkle(p, lt, 1, 230); if (lt > go) { ring(p, (lt - go) / 0.4, "#ffe36e", 170, lt); label(gw(gi.x, gi.y - 150), "GOLDEN!", (lt - go) / 0.4, "#ffe36e", 110); } }
      const a = gt - G5.t; if (a > 0) { kit.sparkle(gw(G5.x, G5.y), lt, clamp(1 - a), 260); banner("GOLD = +5", "#ffe36e", lt - fv + 0.1, H * 0.25, 150, 9); }
      return R0({ capY: H * 0.84, exposure: 1.2 });
    },

    // 10. He finished on two hundred and sixteen. (the scoreboard counts up; Hugo points at it)
    board1(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)); G.focus(BN, 10); G.setBoard(3);
      const fi = wordAt(sh, "s7", /^(216|two)/i, 0.6), n = Math.round(216 * sm(0.1, fi + 0.4, lt));
      G.board.userData.set(rows("", String(n)), { title: "FRENZY · 60 S", hi: 0, k: 1 });
      boardCam(cam, k);
      const mp = BP(0.75, 2.2); P(hugo, { pos: mp, dir: -1, back: false, expr: lt > fi ? "laugh" : "smug", armA: [0.3, 0.4], armB: lt > fi ? [2.4 + Math.sin(lt * 5) * 0.1, 0.4] : [0.9, 1.4] });
      crowdB(lt, (l, i) => (lt > fi ? cheerO(l, i) : watchO(l, i)));
      if (lt > fi - 0.1) label(BP(0, 0, 6.5), "216", (lt - fi) / 0.4, "#ffe36e", 150);
      return R0({ capY: H * 0.645 });
    },

    // 11. Zara's turn. Ten seconds in... a bomb. (the game view: Oak board, Steel blade; a lemon, a kiwi, and the bomb)
    bomb(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), wb = wordAt(sh, "s8", /^bomb/i, 0.9), b0 = RZ.bombs[0], gt = Math.max(-1.15, b0.t + (lt - wb) * 0.9 - 0.06); G.focus(V(0, 3, 1.5), 9); G.setBoard(0);
      gameCam(cam, { dz: lerp(0.3, -0.6, k), dx: lerp(-0.2, 0.1, k) }); const ab = gt - b0.t; if (ab > 0) shake(cam, 0.08 * Math.exp(-ab * 5), lt);
      const s = showRun(RZ, gt, { lt }); player(zara, s, lt, { extra: ab > 0 ? { expr: "shock" } : {} }); pops(RZ, gt); hud(s, { lt, rival: "HUGO 216" });
      const bi = s.items.find((x) => x.kind === "bomb"); if (bi && ab < 0 && lt > wb - 0.6) ring(gw(bi.x, bi.y), (lt - wb + 0.6) / 0.3, "#ff3a3a", 70, lt);
      if (ab > 0) flash(0.7 * (1 - ab / 0.18), "#fff3c0");
      return R0({ capY: H * 0.84 });
    },

    // 12. Bombs cost ten points. Hugo laughed. (the score drops 17 -> 7; the game's hint; Hugo laughing at the side)
    minus(lt, sh) {
      const cam = use(G), D0 = sh.dur, b0 = RZ.bombs[0], gb = b0.t + (D("bomb") - WA("bomb", "s8", /^bomb/i, 0.9)) * 0.9 - 0.06, gt = gb + lt * 0.7, hl = D0 + 1; G.focus(V(0, 3, 1.5), 9); G.setBoard(0);
      if (lt < hl - 0.1) { const k = ease(clamp(lt / hl)); gameCam(cam, { dz: lerp(-0.6, -1.4, k), ly: lerp(0, 0.4, k) });
        const s = showRun(RZ, gt, { lt }); player(zara, s, lt, { extra: { expr: "worried" } }); pops(RZ, gt); hud(s, { lt, rival: "HUGO 216", scoreC: "#ff8a8a" });
        kit.draw((g) => { const a = clamp(lt * 4); g.save(); g.globalAlpha = a; g.fillStyle = "rgba(40,18,4,.8)"; g.beginPath(); g.roundRect(W / 2 - 440, H * 0.56 - 70, 880, 140, 50); g.fill(); g.restore(); txt(g, "BOMBS COST 10 POINTS", W / 2, H * 0.56, 70, "#ff6a5a", "center", a); txt(g, "17 → 7", W / 2, H * 0.65, 110, "#ffffff", "center", clamp((lt - 0.3) * 4)); });
        return R0({ capY: H * 0.84 }); }
      const l = lt - hl + 0.1, k = ease(clamp(l / (D0 - hl))), p = V(4.4, 0, 4.0); G.focus(p, 8);
      aim(cam, p.clone().add(V(lerp(-1.6, -1.3, k), lerp(1.6, 1.65, k), lerp(4.2, 3.6, k))), p.clone().add(V(0, 1.4, 0)), 40);
      P(hugoHi, { pos: p, dir: -1, expr: "laugh", bounce: Math.abs(Math.sin(l * 9)) * 0.05, armA: [1.0, 1.9], armB: [0.6 + Math.sin(l * 9) * 0.1, 1.2] }); crowd(lt, watchO, [5, 6, 7]);
      kit.draw((g) => { for (let i = 0; i < 3; i++) txt(g, "HA", W * (0.25 + i * 0.25), H * (0.16 + (i % 2) * 0.05), 120, HC, "center", clamp((l - i * 0.18) * 5)); });
      return R0({ post: dofTo(head(hugoHi), 0.0008, 0.007), capY: H * 0.86 });
    },

    // 13. But bananas help. Blue, freeze. Red, frenzy. Gold, double points. (three quick cuts: each banana sliced)
    bananas(lt, sh) {
      const cam = use(G), ws = [/^blue/i, /^red/i, /^gold/i].map((re, i) => wordAt(sh, "s10", re, 0.3 + i * 0.25)), cuts = [0, ws[1] - 0.35, ws[2] - 0.35], seg = lt < cuts[1] ? 0 : lt < cuts[2] ? 1 : 2, l = lt - cuts[seg];
      const run = [RF, RR, RD][seg], b = run.bans[0], gt = b.t + (lt - ws[seg]) * (seg === 1 ? 1 : 0.9) - 0.03; G.focus(V(0, 3, 1.5), 9); G.setBoard(0);
      const bp = gw(b.x, b.y); aim(cam, V(bp.x * 0.5 + [0.4, -0.4, 0.3][seg], bp.y - 1.3, [9.8, 10.6, 9.6][seg] - l * 0.2), V(bp.x * 0.5, bp.y - 0.6, ZF), 46);
      if (seg) whipDraw(whip(cam, l, seg % 2 ? -1 : 1));
      const s = showRun(run, gt, { lt }); player(zara, s, lt, { pos: V(-0.6, DECK, 3.2) }); pops(run, gt); hud(s, { lt, clock: true, combo: seg === 1 ? false : true });
      banBanner(run, gt, H * 0.4, 140);
      const bh = wordAt(sh, "s10", /^help/i, 0.15); if (seg === 0 && lt < ws[0] && lt > bh - 0.4) { const bi = s.items.find((x) => x.kind === "ban"); if (bi && kit.toScreen(gw(bi.x, bi.y))[1] < H * 0.68) ring(gw(bi.x, bi.y), (lt - bh + 0.4) / 0.3, BAN.freeze[0], 90, lt); }
      return R0({ capY: H * 0.84 });
    },

    // 14. Three seconds left. Two hundred and five. She needs twelve. (back to the frozen moment: the numbers)
    need(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)); G.focus(V(0, 3, 1.5), 9); G.setBoard(0);
      gameCam(cam, { dz: lerp(0.2, -0.6, k), dx: lerp(0.2, 0, k) }); const wk = whip(cam, lt, -1); whipDraw(wk);
      const s = showRun(RC, FZ, { lt }); player(zara, s, lt, { extra: { expr: "determined" } }); kit.draw((g) => { g.save(); g.fillStyle = "rgba(20,30,60,.18)"; g.fillRect(0, 0, W, H); g.restore(); });
      const th = wordAt(sh, "s11", /^three/i, 0.1), tw = wordAt(sh, "s11", /^(205|two)/i, 0.45), ne = wordAt(sh, "s11", /^(12|twelve)/i, 0.85);
      hud(s, { rival: "HUGO 216", lt, clockZ: lt > th && lt < tw ? 1.3 : 1, scoreZ: lt > tw - 0.05 && lt < ne ? 1.25 : 1, scoreC: lt > tw - 0.05 ? "#ffe36e" : "#ffffff" });
      banner("NEEDS 12", "#ffe36e", lt - ne + 0.1, H * 0.45, 150, 9);
      return R0({ capY: H * 0.84 });
    },

    // 15. Not the gold. First, the blue banana. (the gold crossed out; the blue banana ringed)
    blue(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)); G.focus(V(0, 3, 1.5), 9); G.setBoard(0);
      gameCam(cam, { dz: lerp(-1.6, -2.4, k), lx: lerp(-0.2, -0.45, k), dx: -0.3, ly: 0.05 });
      const s = showRun(RC, FZ, { lt }); player(zara, s, lt, { rest: pointArm(zara, PLAY, 1, 1, gw(437, 389)) }); kit.draw((g) => { g.save(); g.fillStyle = "rgba(20,30,60,.18)"; g.fillRect(0, 0, W, H); g.restore(); });
      hud(s, { rival: "HUGO 216", lt });
      const it = s.items, M = it.find((x) => x.gold), B = it.find((x) => x.kind === "ban"), no = wordAt(sh, "s12", /^not/i, 0.1), bl = wordAt(sh, "s12", /^blue/i, 0.7), fi = wordAt(sh, "s12", /^first/i, 0.45);
      cross(gw(M.x, M.y), (lt - no - 0.2) / 0.4 * clamp((fi + 0.2 - lt) / 0.2 + 1), 70); label(gw(M.x, M.y - 115), "NOT YET", (lt - no - 0.2) / 0.4, "#ffe36e", 80);
      ring(gw(B.x, B.y), (lt - bl + 0.15) / 0.4, BAN.freeze[0], 95, lt); label(gw(B.x, B.y + 125), "FIRST!", (lt - bl + 0.15) / 0.4, BAN.freeze[0], 96);
      return R0({ capY: H * 0.84 });
    },

    // 16. Freeze! The fruit slows down. The clock doesn't. (she cuts the banana: FREEZE!, the blue wash; the fruit at .4)
    freeze(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), wf = wordAt(sh, "s13", /^freeze/i, 0.05), ban = RC.bans[0], gt = tmap([[0, 0.612], [wf + 0.05, ban.t], [D0, 0.745]])(lt); G.focus(V(0, 3, 1.5), 9); G.setBoard(0);
      gameCam(cam, { dz: lerp(-0.6, -1.0, k), lx: -0.1 }); const ab = gt - ban.t; if (ab > 0) shake(cam, 0.05 * Math.exp(-ab * 30), lt);
      const s = showRun(RC, gt, { lt }); player(zara, s, lt); pops(RC, gt); hud(s, { rival: "HUGO 216", lt, clockZ: lt > wordAt(sh, "s13", /^clock/i, 0.8) - 0.1 ? 1.35 : 1 });
      banner("FREEZE!", BAN.freeze[0], lt - wf - 0.05, H * 0.44, 150, 1.5); if (ab > 0) flash(0.5 * (1 - (lt - wf - 0.05) / 0.2), "#bff8ff");
      const sl = wordAt(sh, "s13", /^slows/i, 0.5), cl = wordAt(sh, "s13", /^clock/i, 0.8);
      if (lt > sl - 0.1) kit.draw((g) => txt(g, "FRUIT x0.4 SPEED", W / 2, H * 0.62, 74, "#bff8ff", "center", clamp((lt - sl) * 4) * clamp((cl - 0.1 - lt) * 5 + 1)));
      if (lt > cl - 0.1) kit.draw((g) => { txt(g, "▲ CLOCK: FULL SPEED", 56, 350, 56, "#ff5a4a", "left", clamp((lt - cl) * 4)); });
      return R0({ capY: H * 0.84 });
    },

    // 17-18. Now one swipe, all the way around the bomb... / Gold. Lemon. Kiwi! (slow motion: under the bomb, round it,
    // up through the gold, the lemon, the kiwi)
    slowmo(lt, sh) {
      const cam = use(G), D0 = sh.dur, gS = RC.slices.find((x) => x.gold), lS = RC.slices.find((x) => x.n === "lemon"), kS = RC.slices.find((x) => x.n === "kiwi");
      const wg = wordAt(sh, "s15", /^gold/i, 0.6), wl = wordAt(sh, "s15", /^lemon/i, 0.75), wk = wordAt(sh, "s15", /^kiwi/i, 0.9), ar = wordAt(sh, "s14", /^around/i, 0.4);
      const gt = tmap([[0, 0.745], [ar, 0.80], [wg + 0.04, gS.t], [wl + 0.04, lS.t], [wk + 0.04, kS.t], [wk + 1, kS.t + 0.18]])(lt); G.focus(V(0, 3, 1.5), 9); G.setBoard(0);
      const s = showRun(RC, gt, { lt }); const sw = s.swipe[0], tp = sw ? sw[sw.length - 1] : [600, 360], tw = gw(tp[0], tp[1]);
      const cut = sh.L("s15") - 0.1;
      if (lt < cut) { const k = ease(clamp(lt / cut)), B = RC.state(0.8).items.find((x) => x.kind === "bomb"), bw = gw(B.x, B.y); aim(cam, V(bw.x + lerp(-0.4, 0.3, k), bw.y - 0.5, lerp(5.2, 4.6, k)), V(bw.x + lerp(-0.2, 0.3, k), bw.y - 0.1, ZF), 44); }
      else { const l = lt - cut, k = ease(clamp(l / (D0 - cut))); aim(cam, V(lerp(0.2, 0.5, k), lerp(3.4, 3.3, k), lerp(6.6, 7.2, k)), V(lerp(0.3, 0.55, k), 4.2, ZF), 46); }
      player(zara, s, lt); pops(RC, gt); hud(s, { rival: "HUGO 216", lt });
      const bi = s.items.find((x) => x.kind === "bomb"); if (bi && lt < cut + 0.3) ring(gw(bi.x, bi.y), clamp((lt - ar + 0.3) / 0.3) * clamp((cut + 0.3 - lt) / 0.2), "#ff3a3a", 70, lt);
      [[gS, "GOLD +5", "#ffe36e", wg], [lS, "LEMON +1", "#fff06a", wl], [kS, "KIWI +1", "#9be05a", wk]].forEach(([x, t, c, w], i) => { const a = gt - x.t; if (a > 0) label(gw(x.x, x.y + (i === 2 ? 115 : -115)), t, clamp(a * 6) * clamp((wk + 1.2 - lt) * 3), c, 76); });
      return R0({ capY: H * 0.86, fx: { vignette: 0.3 } });
    },

    // 19. Four fruit combo! (the swipe ends: the game's 4 FRUIT COMBO! +4)
    combo4(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), C = RC.combos[0], wc = wordAt(sh, "s16", /^combo/i, 0.6), gt = tmap([[0, C.t - 0.22], [wc, C.t], [wc + 1, C.t + 0.7]])(lt); G.focus(V(0, 3, 1.5), 9); G.setBoard(0);
      gameCam(cam, { dz: lerp(-1.0, -1.6, k), ly: 0.25 }); const ac = gt - C.t; if (ac > 0) shake(cam, 0.05 * Math.exp(-ac * 8), lt);
      const s = showRun(RC, gt, { lt }); player(zara, s, lt, { extra: ac > 0 ? { expr: "grin", armA: [2.6, 0.2] } : {} }); pops(RC, gt);
      hud(s, { rival: "HUGO 216", lt, comboY: H * 0.33, scoreC: s.score > 216 ? "#ffe36e" : "#ffffff", scoreZ: ac > 0 && ac < 0.4 ? 1.3 : 1 });
      if (ac > 0) flash(0.4 * (1 - ac / 0.2), "#fff6c0");
      return R0({ capY: H * 0.86 });
    },

    // 20. One, five, one, one, plus four. Twelve! (the run plays out to Time's up!; the sum, item by item)
    tally(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), gt = 1.62 + lt * (TEND - 1.62) / Math.max(1, D0 - 0.7); G.focus(V(0, 3, 1.5), 9); G.setBoard(0);
      gameCam(cam, { dz: lerp(0.2, -0.3, k), dy: lerp(0, 0.2, k) });
      const s = showRun(RC, gt, { lt }); player(zara, s, lt, { extra: { expr: "laugh", armA: [2.2 + Math.sin(lt * 9) * 0.15, 0.3], armB: [2.2 + Math.sin(lt * 8) * 0.15, 0.3], bounce: Math.abs(Math.sin(lt * 7)) * 0.08 } });
      hud(s, { rival: "HUGO 216", lt, combo: false, scoreC: "#ffe36e" });
      const L17 = tl.lines.find((x) => x.id === "s17"), wl = L17 ? L17.words : [], ones = wl.filter((w) => /^1/.test(w.w)), w5 = wl.find((w) => /^5/.test(w.w)), w4 = wl.find((w) => /^4/.test(w.w));
      const ws = [ones[0], w5, ones[1], ones[2], w4].map((w, i) => (w ? w.t - sh.t0 : 0.3 + i * 0.4));
      const tw = wordAt(sh, "s17", /^twelve/i, 0.9), items = [["+1", "BANANA", "#7fe0ff"], ["+5", "GOLD", "#ffe36e"], ["+1", "LEMON", "#fff06a"], ["+1", "KIWI", "#9be05a"], ["+4", "COMBO", "#ff8ad8"]];
      kit.draw((g) => { const a0 = clamp(lt * 4); g.save(); g.globalAlpha = a0 * 0.85; g.fillStyle = "rgba(40,18,4,.8)"; g.beginPath(); g.roundRect(W / 2 - 330, H * 0.27 - 70, 660, 5 * 88 + 150 + 30, 40); g.fill(); g.restore();
        items.forEach(([p, t, c], i) => { const a = clamp((lt - ws[i] + 0.05) * 5); txt(g, p, W / 2 - 170, H * 0.27 + i * 88, 76, c, "center", a); txt(g, t, W / 2 - 80, H * 0.27 + i * 88, 66, "#ffffff", "left", a, 0.14); });
        const a = clamp((lt - tw + 0.05) * 5); g.save(); g.globalAlpha = a; g.fillStyle = "#ffe36e"; g.fillRect(W / 2 - 280, H * 0.27 + 5 * 88 - 40, 560, 8); g.restore(); txt(g, "= 12", W / 2, H * 0.27 + 5 * 88 + 30, 110 * (0.7 + 0.3 * eo((lt - tw) * 3)), "#ffe36e", "center", a); });
      if (lt > tw) kit.confetti(lt - tw, clamp((lt - tw) * 3));
      const te = (TEND - 1.62) / ((TEND - 1.62) / Math.max(1, D0 - 0.7)); if (lt > te - 0.02) banner("TIME'S UP!", "#ffffff", lt - te + 0.05, H * 0.63, 110, 9);
      return R0({ capY: H * 0.86 });
    },

    // 21. Two seventeen to two sixteen. Zara wins by one! (the scoreboard: Zara on top; Hugo's face)
    win(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)); G.focus(BN.clone().lerp(V(0, 0, 3), 0.5), 12); G.setBoard(0);
      const wi = wordAt(sh, "s18", /^wins/i, 0.8), by = wordAt(sh, "s18", /^one/i, 0.95); G.board.userData.set(rows("217", "216", true), { title: "WINNER!", hi: 0, flash: Math.sin(lt * 12) > 0 ? 1 : 0, sub: lt > by - 0.1 ? "BY ONE POINT" : "" });
      boardCam(cam, k);
      const tp = BP(-0.6, 2.3); P(zara, { pos: tp, dir: 1, expr: "laugh", bounce: Math.abs(Math.sin(lt * 8)) * 0.12, armA: [2.0 + Math.sin(lt * 9) * 0.15, 0.3], armB: [2.0 + Math.sin(lt * 8) * 0.15, 0.3] });
      const mp = BP(0.75, 2.0); P(hugo, { pos: mp, dir: -1, expr: lt > wi ? "cry" : "shock", armA: [0.3, 0.4], armB: [0.3, 0.4], shadesOff: lt > wi });
      crowdB(lt, cheerO); if (lt > wi - 0.3) kit.confetti(lt - wi + 0.3, clamp((lt - wi + 0.4) * 3));
      kit.burst(head(hugo), (lt - 0.2) / 0.5, 80, HC);
      return R0({ capY: H * 0.645 });
    },

    // 22. Hugo now plays Zen mode. No bombs. No Zara. (Hugo alone at the board, sulking; Zen's 90 seconds, no bombs)
    fume(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), p = V(-0.4, DECK, 2.7); G.focus(V(0, 3, 1.5), 9); G.setBoard(3);
      aim(cam, V(lerp(3.4, 3.0, k), lerp(2.6, 2.5, k), lerp(7.6, 7.0, k)), V(-0.3, 2.5, 1.5), 46);
      const gt = 0.2 + lt * 0.9, s = showRun(RZEN, gt, { lt, blade: "rainbow" });
      P(hugo, { pos: p, dir: -1, expr: "sad", armA: [0.15, 0.2], armB: [0.15, 0.2], sweat: 1 });
      const ze = wordAt(sh, "s19", /^zen/i, 0.4), nb = wordAt(sh, "s19", /^bombs/i, 0.65), nz = wordAt(sh, "s19", /^zara/i, 0.92);
      const t = Math.ceil(s.timeL);
      kit.draw((g) => { const a = clamp((lt - ze + 0.1) * 5); g.save(); g.globalAlpha = a; g.fillStyle = "rgba(40,18,4,.82)"; g.beginPath(); g.roundRect(W / 2 - 300, 90, 600, 150, 50); g.fill(); g.restore();
        txt(g, "ZEN", W / 2 - 120, 165, 90, "#7fe0ff", "center", a); txt(g, `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`, W / 2 + 140, 165, 84, "#ffffff", "center", a);
        txt(g, "NO BOMBS", W / 2, H * 0.24, 100, "#7dffb0", "center", clamp((lt - nb + 0.05) * 5)); txt(g, "NO ZARA", W / 2, H * 0.31, 110, ZC, "center", clamp((lt - nz + 0.05) * 5)); });
      kit.sweat(head(hugo).add(V(0.3, 0.1, 0)), lt, 1);
      return R0({ capY: H * 0.86 });
    },
  };

  // the game's sounds in the film, at film time (for score.js): swipes, slices, gold, bananas, bombs, combos, clock ticks
  const GMAP = {
    hook: [RC, (lt, sh) => { const fz = sh.L("h2") - 0.08; return lt < fz ? FZ - (fz - lt) * 0.25 : null; }],
    intro: [RI, (lt, sh) => { const bo = wordAt(sh, "s1", /^bomb/i, 0.9), B = RI.items.find((x) => x.kind === "bomb"), bt = B.t + 0.95; return tmap([[0, 0.6], [bo, bt], [bo + 1, bt + 0.8]])(lt); }],
    combo: [RH, (lt, sh) => RH.combos[0].t + (lt - wordAt(sh, "s5", /^combo/i, 0.8)) - 0.05],
    gold: [RH, (lt, sh) => RH.slices.find((x) => x.gold).t + (lt - goldT(sh)) * 0.6],
    bomb: [RZ, (lt, sh) => Math.max(-1.15, RZ.bombs[0].t + (lt - wordAt(sh, "s8", /^bomb/i, 0.9)) * 0.9 - 0.06)],
    minus: [RZ, (lt, sh) => true ? RZ.bombs[0].t + (D("bomb") - WA("bomb", "s8", /^bomb/i, 0.9)) * 0.9 - 0.06 + lt * 0.7 : null],
    freeze: [RC, (lt, sh) => tmap([[0, 0.612], [wordAt(sh, "s13", /^freeze/i, 0.05) + 0.05, RC.bans[0].t], [sh.dur, 0.745]])(lt)],
    combo4: [RC, (lt, sh) => { const C = RC.combos[0], wc = wordAt(sh, "s16", /^combo/i, 0.6); return tmap([[0, C.t - 0.22], [wc, C.t], [wc + 1, C.t + 0.7]])(lt); }],
    tally: [RC, (lt, sh) => 1.62 + lt * (TEND - 1.62) / Math.max(1, sh.dur - 0.7)],
    fume: [RZEN, (lt) => 0.2 + lt * 0.9],
  };
  GMAP.slowmo = [RC, (lt, sh) => { const gS = RC.slices.find((x) => x.gold), lS = RC.slices.find((x) => x.n === "lemon"), kS = RC.slices.find((x) => x.n === "kiwi");
    const wg = wordAt(sh, "s15", /^gold/i, 0.6), wl = wordAt(sh, "s15", /^lemon/i, 0.75), wk = wordAt(sh, "s15", /^kiwi/i, 0.9), ar = wordAt(sh, "s14", /^around/i, 0.4);
    return tmap([[0, 0.745], [ar, 0.80], [wg + 0.04, gS.t], [wl + 0.04, lS.t], [wk + 0.04, kS.t], [wk + 1, kS.t + 0.18]])(lt); }];
  GMAP.bananas = null;
  tl.swipeEvents = [];
  const scan = (id, run, f) => { const sh = S(id); if (!sh) return; let prev = null;
    for (let lt = 0; lt < sh.dur; lt += 1 / 120) { const g = f(lt, sh); if (g == null) { prev = null; continue; } if (prev != null && g > prev) { const t = sh.t0 + lt, slow = (g - prev) * 120, E = (k, o = {}) => tl.swipeEvents.push({ t, k, slow, shot: id, ...o });
        for (const p of run.paths) if (prev < p.a && g >= p.a) E("swish");
        for (const e of run.slices) if (prev < e.t && g >= e.t) E(e.kind === "ban" ? "ban" : "slice", { n: e.n, gold: e.gold, hits: e.hits });
        for (const e of run.bombs) if (prev < e.t && g >= e.t) E("bomb");
        for (const e of run.combos) if (prev < e.t && g >= e.t) E("combo", { n: e.n });
        if (run.o.timeL0 != null) { const ta = run.o.timeL0 - prev, tb = run.o.timeL0 - g; if (Math.ceil(ta) !== Math.ceil(tb) && tb < 10 && tb > 0) E("tick"); if (ta > 0 && tb <= 0) E("timeup"); } } prev = g; } };
  for (const [id, v] of Object.entries(GMAP)) if (v) scan(id, v[0], v[1]);
  { const sh = S("bananas"); if (sh) { const ws = [/^blue/i, /^red/i, /^gold/i].map((re, i) => wordAt(sh, "s10", re, 0.3 + i * 0.25)), cuts = [0, ws[1] - 0.35, ws[2] - 0.35];
    [RF, RR, RD].forEach((run, seg) => scan("bananas", run, (lt) => { const s2 = lt < cuts[1] ? 0 : lt < cuts[2] ? 1 : 2; return s2 === seg ? run.bans[0].t + (lt - ws[seg]) * (seg === 1 ? 1 : 0.9) - 0.03 : null; })); } }
  tl.swipeEvents.sort((a, b) => a.t - b.t);

  const XF = { intro: 0.25 };
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { hideAll(); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "FREEZE. SWIPE. WIN!", chips: [["FRUIT FRENZY", "#ffcf3a"]], tFree: a.t + 0.05, genres: [wt(a, /^fruit/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
