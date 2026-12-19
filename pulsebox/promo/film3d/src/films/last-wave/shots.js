// LAST WAVE. Tower Siege (public/games/tower-siege.html) as a blocky tower-defense nail-biter, on Greenvale's boss level.
// Cold open: one heart, the final wave, and the Ogre King Grunk a few tiles from the castle gate; it freezes. Rewind to
// wave one. PebbleWren picked Heroic mode (only 1 heart for the whole level), her friends give her a minute. Goblins:
// archers and a barracks (three soldiers block the road). Giant bats fly over the soldiers, but archers hit flyers. Orc
// brutes: a mage tower, magic ignores armor. She calls every wave early for bonus gold, and saves it. Wave fifteen: the
// Ogre King stomps and stuns her soldiers, nothing stops him: three tiles, two, one. She spends every coin on the elite
// Arcane Sanctum, Frost Nova freezes him on the last tile, the beam gets stronger and stronger: VICTORY, one heart left.
// And MegaMango, who laughed? He tried Heroic too: wave one, one goblin, DEFEATED.
// No guns anywhere: archers, a barracks, mage towers and a frost spell only. The world: sets/siegevale.js; the blocky
// figures (players, monsters, soldiers): blocky.js.
import * as THREE from "three";
import { createSiegeVale, T, tw, popK } from "../../sets/siegevale.js";
import { makeBlocky } from "./blocky.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 2.2; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const FONT = "'Luckiest Guy', sans-serif";
const WEST = -Math.PI / 2;   // facing -x: the players on the castle wall look out over the road

// the cast (usernames are this film's own)
const WREN = { shirt: "#8a5cf6", pants: "#2a3a5a", shoes: "#ffd23f", hair: "pony", hairC: "#c8682a", hat: "wizard", hatC: "#5a3ad0", decal: "star", decC: "#ffd23f", skin: "#f0c090" };
const FRIENDS = [
  { name: "MegaMango", shirt: "#ff9a2a", pants: "#2a3a5a", shoes: "#ffffff", hat: "cap", hatC: "#2fd06a", hair: "short", hairC: "#3a2214", decal: "num", num: 1, decC: "#ffffff", skin: "#c98a5a" },
  { name: "TacoTwist", shirt: "#ffd23f", pants: "#e8412c", shoes: "#2a2a34", hair: "short", hairC: "#1a1a2a", phones: true, hatC: "#3ec5ff", decal: "stripes", decC: "#e8412c", skin: "#ffd9a8" },
  { name: "JellyJet", shirt: "#ff6fae", pants: "#3a3a4a", shoes: "#3ec5ff", hair: "long", hairC: "#2a1a3a", decal: "star", decC: "#ffffff", skin: "#8a5a3a" },
];
const SOLDIER = { shirt: "#ff6b6b", pants: "#3a3a4a", shoes: "#2a2a34", hair: "none", hat: "helmet", plume: "#ffd23f", prop: "sword", decal: "none", skin: "#ffd9a8" };
const ARCHER = { shirt: "#3d9a4a", pants: "#5a3a22", shoes: "#3a2a1a", hair: "short", hairC: "#6a3a22", hat: "cap", hatC: "#2f7a3a", prop: "bow", decal: "none", skin: "#ffd2a0" };
const GOBLIN = { shirt: "#8a5a32", pants: "#5a3a2a", shoes: "#3a2a1a", hair: "none", ears: true, decal: "none", skin: "#6fbf4a", sleeve: "skin" };
const BRUTE = { shirt: "#8a8070", pants: "#4a3a2a", shoes: "#2a2018", hair: "none", ears: true, tusks: true, belly: true, bellyC: "#7d9a46", decal: "none", skin: "#7d9a46", sleeve: "skin", prop: "club", propScale: 0.7, hatC: "#b8c0cc" };
const OGRE = { shirt: "#7a4a2a", pants: "#5a3a2a", shoes: "#3a2a1a", hair: "none", hat: "crown", ears: true, tusks: true, belly: true, bellyC: "#9aa85a", cape: "#b02a3a", decal: "none", skin: "#9aa85a", sleeve: "skin", prop: "club" };

export async function makeShots(renderer, tl) {
  const G = createSiegeVale();
  const wren = makeBlocky(WREN), friends = FRIENDS.map((s) => makeBlocky(s));
  const soldiers = [0, 1, 2, 3, 4, 5].map(() => makeBlocky(SOLDIER)), archers = [0, 1, 2, 3, 4].map(() => makeBlocky(ARCHER));
  const gobs = Array.from({ length: 9 }, () => makeBlocky(GOBLIN)), brutes = [0, 1].map(() => makeBlocky(BRUTE)), ogre = makeBlocky(OGRE);
  // giant bats: a purple box body, pointy ears, white eyes, two wings on pivots that flap
  const makeBat = () => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#5a4a6e", roughness: 0.6 }), m2 = new THREE.MeshStandardMaterial({ color: "#7a68a0", roughness: 0.6 });
    const bxm = (w, h, d, mat, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); b.castShadow = true; return b; };
    g.add(bxm(0.7, 0.6, 0.6, m, 0, 0, 0)); for (const sd of [-1, 1]) { g.add(bxm(0.16, 0.26, 0.12, m, sd * 0.22, 0.42, 0.05)); g.add(bxm(0.16, 0.16, 0.04, new THREE.MeshBasicMaterial({ color: "#ffffff" }), sd * 0.16, 0.08, 0.31)); g.add(bxm(0.08, 0.08, 0.04, new THREE.MeshBasicMaterial({ color: "#1d1b1f" }), sd * 0.16, 0.06, 0.33)); }
    g.add(bxm(0.06, 0.08, 0.04, new THREE.MeshBasicMaterial({ color: "#ffffff" }), -0.06, -0.14, 0.31)); g.add(bxm(0.06, 0.08, 0.04, new THREE.MeshBasicMaterial({ color: "#ffffff" }), 0.06, -0.14, 0.31));
    const wings = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * 0.35, 0.05, 0); p.add(bxm(0.8, 0.06, 0.55, m2, sd * 0.4, 0, 0)); p.add(bxm(0.5, 0.06, 0.4, m2, sd * 0.95, 0, -0.05)); g.add(p); return p; });
    g.userData.wings = wings; return g; };
  const bats = [0, 1, 2, 3, 4].map(() => { const b = makeBat(); G.scene.add(b); b.visible = false; return b; });
  const cast = [wren, ...friends, ...soldiers, ...archers, ...gobs, ...brutes, ogre]; cast.forEach((c) => { G.scene.add(c.group); c.group.visible = false; });
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt } = kit;

  // ------------------------------------------------------------------ 2D: the HUD, tags, chat bubbles, banners, labels
  const toS = (p) => kit.toScreen(p);
  const heartPath = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y + s * 0.45); g.bezierCurveTo(x - s * 0.9, y - s * 0.15, x - s * 0.45, y - s * 0.8, x, y - s * 0.32); g.bezierCurveTo(x + s * 0.45, y - s * 0.8, x + s * 0.9, y - s * 0.15, x, y + s * 0.45); g.closePath(); };
  const coinIcon = (g, x, y, r) => { g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = "#ffcf2a"; g.fill(); g.lineWidth = r * 0.22; g.strokeStyle = "#7a3b12"; g.stroke(); g.beginPath(); g.arc(x, y, r * 0.58, 0, TAU); g.lineWidth = r * 0.12; g.strokeStyle = "#e09a10"; g.stroke(); g.restore(); };
  // the game's top bar (tower-siege.html .topbar: a heart pill, a gold pill, "Wave n/15"), and the boss bar under it
  const hud = (o = {}) => kit.draw((g) => { const a = o.a ?? 1; if (a <= 0) return; g.save(); g.globalAlpha = a; const y = 150, ph = 100; let x = 56;
    const pill = (w, bump, red, fn) => { g.save(); const s = 1 + (bump || 0) * 0.16; g.translate(x + w / 2, y); g.scale(s, s); const gr = g.createLinearGradient(0, -ph / 2, 0, ph / 2); gr.addColorStop(0, red ? "#6a1f2a" : "#262b40"); gr.addColorStop(1, red ? "#3a0f18" : "#171b29"); g.fillStyle = gr; g.beginPath(); g.roundRect(-w / 2, -ph / 2, w, ph, 30); g.fill(); g.lineWidth = 5; g.strokeStyle = red ? "#ff6a7a" : "#4a4268"; g.stroke(); fn(-w / 2); g.restore(); x += w + 22; };
    g.font = `400 60px ${FONT}`; g.textBaseline = "middle"; g.textAlign = "left"; g.lineJoin = "round";
    const txt = (s, tx, col = "#ffffff") => { g.lineWidth = 9; g.strokeStyle = "#0d0f18"; g.strokeText(s, tx, 4); g.fillStyle = col; g.fillText(s, tx, 4); };
    const lv = String(o.lives ?? 1), gd = String(Math.round(o.gold ?? 320)), wv = `Wave ${o.wave ?? 0}/15`;
    pill(g.measureText(lv).width + 130, o.bumpL, o.redL, (l) => { heartPath(g, l + 50, 0, 46); g.fillStyle = "#ff4d5e"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#0d0f18"; g.stroke(); txt(lv, l + 88); });
    pill(g.measureText(gd).width + 130, o.bumpG, false, (l) => { coinIcon(g, l + 50, 0, 24); txt(gd, l + 88, "#ffe066"); });
    g.font = `400 50px ${FONT}`; pill(g.measureText(wv).width + 60, o.bumpW, false, (l) => txt(wv, l + 30, "#e8dcff"));
    if (o.boss != null) { const bw = 780, by = 300; g.textAlign = "center"; g.font = `400 52px ${FONT}`; g.lineWidth = 10; g.strokeStyle = "#0d0f18"; g.strokeText("OGRE KING GRUNK", W / 2, by - 44); g.fillStyle = "#ffd0d4"; g.fillText("OGRE KING GRUNK", W / 2, by - 44);
      g.fillStyle = "rgba(0,0,0,.75)"; g.beginPath(); g.roundRect(W / 2 - bw / 2, by, bw, 34, 17); g.fill(); g.lineWidth = 5; g.strokeStyle = "#6b1f2a"; g.stroke();
      const f = clamp(o.boss); if (f > 0) { const gr = g.createLinearGradient(0, by, 0, by + 34); gr.addColorStop(0, "#ff7a85"); gr.addColorStop(1, "#d9243a"); g.fillStyle = gr; g.beginPath(); g.roundRect(W / 2 - bw / 2 + 5, by + 5, (bw - 10) * f, 24, 12); g.fill(); } }
    g.restore(); });
  // the game's "+N early bonus" pop under the top bar
  const popHud = (text, age) => kit.draw((g) => { if (age < 0 || age > 1.1) return; const a = age < 0.8 ? 1 : 1 - (age - 0.8) / 0.3; kit.ink(g, text, 330, 250 - eo(age * 3) * 20, 58 * (0.8 + 0.2 * back(clamp(age * 4))), "#ffd23f", -0.03, a); });
  // an over-head name tag (dark rounded label, white username)
  const tag = (c, name, a, dy = 0, dx = 0) => kit.draw((g) => { if (a <= 0) return; const [x0, y] = toS(c.headTop()); g.save(); g.globalAlpha = clamp(a * 3); g.font = "900 40px Nunito"; const w = g.measureText(name).width + 40, s = 0.7 + 0.3 * eo(a * 3), x = clamp(x0 + dx, w / 2 + 30, W - w / 2 - 30);
    g.translate(x, y - 40 + dy); g.scale(s, s); g.fillStyle = "#1c1f2b"; g.beginPath(); g.roundRect(-w / 2, -30, w, 60, 18); g.fill(); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, 0, 2); g.restore(); });
  // a chat bubble above a player (white, rounded, dark text, a tail)
  const bubble = (c, text, a, dx = 0, dy = -110, px = 46) => kit.draw((g) => { if (a <= 0) return; const [x0, y0] = toS(c.headTop()); g.save(); g.font = `900 ${px}px Nunito`; const w = g.measureText(text).width + 56, h = px + 40, s = 0.6 + 0.4 * back(clamp(a * 2.5));
    const x = clamp(x0 + dx, w / 2 + 40, W - w / 2 - 40), y = y0 + dy; g.globalAlpha = clamp(a * 4); g.translate(x, y); g.scale(s, s);
    g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 26); g.moveTo(clamp(x0 - x, -w / 2 + 30, w / 2 - 30) - 18, h / 2 - 2); g.lineTo(clamp(x0 - x, -w / 2 + 20, w / 2 - 20), h / 2 + 30); g.lineTo(clamp(x0 - x, -w / 2 + 30, w / 2 - 30) + 18, h / 2 - 2); g.fillStyle = "#ffffff"; g.lineWidth = 6; g.strokeStyle = "#1c1f2b"; g.lineJoin = "round"; g.stroke(); g.fill();
    g.fillStyle = "#1c1f2b"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 0, 3); g.restore(); });
  // the game's banner (tower-siege.html .banner: a big gold title, a line under it in a dark pill); full opacity while it holds
  const banner = (title, sub, a, y = H * 0.33, col = "#ffd23f", dur = 2.2, px = 110, sc = "#3f3858") => kit.draw((g) => { if (a <= 0 || a > dur) return; const k = clamp(a / 0.18), f = a > dur - 0.2 ? clamp((dur - a) / 0.2) : 1, s = a < 0.18 ? 0.6 + 0.4 * back(k) : 1;
    g.save(); g.globalAlpha = Math.min(k * 2, 1) * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.03); g.font = `400 ${px}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    let fp = px; while (g.measureText(title).width > W - 120 && fp > 50) { fp -= 4; g.font = `400 ${fp}px ${FONT}`; }
    g.lineWidth = fp * 0.2; g.strokeStyle = "#0d0f18"; g.strokeText(title, 0, 0); g.fillStyle = col; g.fillText(title, 0, 0);
    if (sub) { g.rotate(0.03); g.font = "900 44px Nunito"; let sp = 44; while (g.measureText(sub).width > W - 160 && sp > 28) { sp -= 2; g.font = `900 ${sp}px Nunito`; } const w = g.measureText(sub).width + 64, sy = fp * 0.5 + 50;
      g.fillStyle = "#171b29"; g.beginPath(); g.roundRect(-w / 2, sy - 36, w, 72, 36); g.fill(); g.lineWidth = 5; g.strokeStyle = sc; g.stroke(); g.fillStyle = "#ffffff"; g.fillText(sub, 0, sy + 2); }
    g.restore(); });
  // an ink label pinned to a 3D point (or a screen x,y with o.xy)
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.04) => kit.draw((g) => { if (k <= 0) return; const [x, y] = p.isVector3 ? toS(p) : p, s = 0.6 + 0.4 * eo(k * 3); g.save(); g.font = `400 ${px}px ${FONT}`; const hw = g.measureText(text).width * s / 2 + 40; g.restore();
    kit.ink(g, text, clamp(x + dx, hw, W - hw), y + dy, px * s, col, rot, clamp(k * 4)); });
  const floatT = (p, text, age, col = "#ffd23f", px = 64, dx = 0) => kit.draw((g) => { if (age < 0 || age > 0.9) return; const [x, y] = toS(p); kit.ink(g, text, x + dx, y - age * 150, px * (0.8 + 0.2 * eo(age * 6)), col, -0.05, age < 0.6 ? 1 : 1 - (age - 0.6) / 0.3); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const R0 = (o = {}) => ({ fx: { grain: 0, vignette: 0.18, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });

  // ------------------------------------------------------------------ the world over time
  // the towers at each stage of the level (seconds since built; 9 = long built)
  const ALL = { a1: 9, b1: 9, a2: 9, m1: 9, a3: 9, b2: 9, a4: 9, m2: 9, a5: 9 };
  const SPD = { gob: 1.8, brute: 1.32, bat: 2.64, ogre: 0.84 };   // the game's speeds (px/s / 40 px per tile, x 2.4 m)
  const LEN = G.LEN;
  // a walker on the road at distance d (lane: sideways offset), walking
  const walkOn = (c, d, lt, o = {}) => { const q = G.pathAt(d), ln = o.lane || 0; return c.pose({ pos: q.p.clone().add(V(q.dz * ln, 0.1, -q.dx * ln)), face: q.yaw + (o.turn || 0), t: lt, walk: o.stand ? 0 : 1, phase: (o.phase ?? lt * 9) + (o.ph0 || 0), expr: o.expr || "angry", scale: o.scale || 1, ...o.pose }); };
  const roadP = (d, ln = 0, y = 0) => { const q = G.pathAt(d); return q.p.clone().add(V(q.dz * ln, y, -q.dx * ln)); };
  // a monster pops: cube debris in its colours, a puff of dust, "+gold" floats up
  const popFx = (p, age, cols, seed = 1, n = 14, sp = 4, puffs = true) => { if (age < 0 || age > 1.4) return; for (let i = 0; i < n; i++) { const a = hsh(i, seed) * TAU, v = sp * (0.4 + 0.6 * hsh(i, seed, 2)), vy = 3 + 5 * hsh(i, seed, 3), y = p.y + 0.6 + vy * age - 9 * age * age; if (y < 0.15 && age > 0.3) continue;
      G.debrisP.add(V(p.x + Math.cos(a) * v * age, Math.max(0.2, y), p.z + Math.sin(a) * v * age), age * 7 + i, age * 5, 0, 0.6 + 0.6 * hsh(i, seed, 4), cols[i % cols.length]); }
    if (puffs && age < 0.7) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + seed, r = 0.6 + age * 2.4; G.puffP.add(V(p.x + Math.cos(a) * r, 0.5 + age * 1.6 + hsh(i, seed) * 0.6, p.z + Math.sin(a) * r)); } };
  // an arrow from a tower's archer to a moving target: launched at ts, lands 0.42 s later (arcs a little)
  const arrowFly = (from, toFn, lt, ts, fl = 0.42, arc = 1.2) => { const u = (lt - ts) / fl; if (u < 0 || u > 1) return false; const to = toFn(ts + fl), p = from.clone().lerp(to, u); p.y += Math.sin(u * Math.PI) * arc;
    const p2 = from.clone().lerp(to, Math.min(1, u + 0.02)); p2.y += Math.sin(Math.min(1, u + 0.02) * Math.PI) * arc; G.arrowP.add(p, p2.sub(p).normalize()); return true; };
  const boltFly = (from, toFn, lt, ts, fl = 0.36) => { const u = (lt - ts) / fl; if (u < 0 || u > 1) return false; const p = from.clone().lerp(toFn(ts + fl), u); G.boltP.add(p, lt * 6, lt * 5, 0, 1); G.glowP.add(p, 1.8); return true; };
  // the archer on top of tower id, turned toward a point
  const archerOn = (i, id, look, lt, o = {}) => { const tw0 = G.T0[id]; if (!tw0.visible) return null; const top = tw0.localToWorld(tw0.userData.top.clone()); const yaw = look ? Math.atan2(look.x - top.x, look.z - top.z) : 0;
    archers[i].pose({ pos: top, face: yaw, t: lt, armL: [1.55, 0.05], armR: [1.4, -0.3], scale: 0.62 * tw0.scale.x, expr: o.expr || "determined" }); return archers[i].handW(1).add(V(0, 0.15, 0)); };
  const magePt = (id) => G.T0[id].userData.tip();
  const tick = (t) => G.flutter(t);
  const batPose = (b, p, yaw, lt, i = 0) => { b.visible = true; b.position.copy(p); b.rotation.set(0, yaw, 0); const f = Math.sin(lt * 20 + i * 1.3) * 0.75; b.userData.wings[0].rotation.z = f; b.userData.wings[1].rotation.z = -f; b.scale.setScalar(1.1); };
  // players on the wall walk (k across the wall, 0..1)
  const onWall = (c, k, lt, o = {}) => c.pose({ pos: G.wallSpot(k), face: WEST + (o.turn || 0), t: lt, scale: o.scale || 1, ...o });

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. One heart left. The final wave. And the Ogre King is almost at the gate. (low at the gate: the Ogre King comes
    // round the last corner, arrows flying; on "gate" everything stops and the camera keeps drifting)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, fz = wordAt(sh, "h1", /^gate/i, 0.85) - 0.1, wt = Math.min(lt, fz), k = ease(clamp(lt / D));
      G.build(ALL); tick(wt); G.focus(G.GATE, 26);
      const od = LEN - 9.4 + wt * SPD.ogre * 1.6; const op = roadP(od);
      walkOn(ogre, od, wt, { scale: 2.6, phase: wt * 4, expr: lt > fz ? "roar" : "angry" });
      // archers firing at him from the towers near the end
      G.arrowP.clear(); G.boltP.clear(); G.glowP.clear();
      const head = (t) => roadP(LEN - 9.4 + Math.min(t, fz) * SPD.ogre * 1.6).add(V(0, 4.6, 0));
      [["a4", 0], ["a5", 1], ["a3", 2]].forEach(([id, i]) => { const hp = archerOn(i, id, op, wt); if (!hp) return; for (let s = -1; s < 8; s++) arrowFly(hp, head, wt, s * 0.55 + i * 0.18, 0.5, 0.8); });
      for (let s = -1; s < 8; s++) boltFly(magePt("m2"), head, wt, s * 0.7 + 0.3, 0.42);
      G.arrowP.done(); G.boltP.done();
      const c0 = V(19.6, 2.8, 14.6), c1 = V(20.4, 2.6, 13.2); aim(cam, c0.clone().lerp(c1, k), op.clone().lerp(G.GATE, 0.45).add(V(0, 3.2, 0)), 50); if (lt < fz) hand(cam, 0.05, lt); else shake(cam, 0.06 * clamp(1 - (lt - fz) / 0.4), lt);
      const w1 = wordAt(sh, "h1", /^final/i, 0.3);
      hud({ lives: 1, gold: 22, wave: 15, boss: 0.42, bumpL: lt < w1 ? Math.max(0, Math.sin(lt * 9)) * 0.6 : 0, redL: true, bumpW: lt > w1 && lt < w1 + 0.4 ? Math.sin((lt - w1) / 0.4 * Math.PI) : 0 });
      if (lt > fz) flash(0.6 * (1 - (lt - fz) / 0.25));
      return R0({ capY: H * 0.8, fx: lt > fz ? { vignette: 0.32 } : {} });
    },
    // 2. Rewind. Back to wave one. (high over the whole map: everything runs backwards, the towers pop back out)
    rewind(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), u = clamp(lt / (D - 0.2));
      const ages = {}; ["a1", "b1", "a2", "m1", "a3", "b2", "a4", "m2", "a5"].forEach((id, i) => (ages[id] = 0.6 - (u * 10 - (9 - i)) * 0.6)); G.build(ages); tick(lt * -4);
      G.focus(V(0, 0, 2), 70);
      const od = LEN - 9.4 - u * (LEN - 6); if (od > 2) walkOn(ogre, od, -lt * 6, { scale: 2.6, phase: -lt * 14 });
      aim(cam, V(lerp(-6, -2, k), lerp(70, 84, k), lerp(54, 62, k)), V(0, 0, lerp(2, 0, k)), 46);
      rewind(Math.sin(clamp(lt / D) * Math.PI) * 0.9 + 0.1, lt); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, 230, 96, "#ffffff", 0, 0.92 * (0.6 + 0.4 * Math.sin(lt * 18))));
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.8 });
    },
    // 3. This is Tower Siege. Build towers, and stop the monsters before they reach your castle. (a sweep along the
    // road: goblins trot out of the cave, the castle at the end; the logo)
    intro(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build({}); tick(lt);
      G.focus(V(-6, 0, 0), 46);
      gobs.slice(0, 7).forEach((c, i) => { const d = 2 + (lt - i * 0.45) * SPD.gob * 1.5; if (d > 0) walkOn(c, d, lt, { scale: 0.62, ph0: i, lane: (i % 2 ? 0.5 : -0.5) }); });
      onWall(wren, 0.5, lt, { expr: "smile" });
      const kc = ease(sm(0.25, 1, lt / D)); aim(cam, V(lerp(-22, 4, kc), lerp(5, 34, kc), lerp(11, 46, kc)), V(lerp(-30, 18, kc), lerp(1.4, 0, kc), lerp(3, 0, kc)), 48);
      const tt = clamp((lt - 0.15) / 0.3), sb = sh.L("s1") + wordAt(sh, "s1", /^build/i, 0.4) - sh.L("s1"), tf = lt < sb - 0.3 ? 1 : clamp(1 - (lt - sb + 0.3) / 0.25);
      if (tt > 0 && tf > 0) kit.draw((g) => { g.save(); g.globalAlpha = tf; const s = 0.6 + 0.4 * back(tt); g.translate(W / 2, H * 0.27); g.scale(s, s); g.rotate(-0.05); kit.ink(g, "TOWER", 0, -76, 160, "#ffd23f", 0, 1); kit.ink(g, "SIEGE", 0, 76, 170, "#7cc3ff", 0, 1); g.restore(); });
      return R0({ capY: H * 0.8 });
    },
    // 4. PebbleWren picked Heroic mode. One heart, for the whole level. (on the castle wall; the game's level banner)
    heroic(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build({}); tick(lt); G.focus(G.CASTLE, 20);
      const wp = G.wallSpot(0.5), w1 = wordAt(sh, "s2", /^heroic/i, 0.35), w2 = wordAt(sh, "s2", /^one/i, 0.6);
      onWall(wren, 0.5, lt, { expr: lt > w2 ? "determined" : "smile", armR: lt > w1 && lt < w2 ? [2.6, 0.2] : [0.2, 0.08], armL: [0.2, 0.08], turn: 0.35 });
      aim(cam, wp.clone().add(V(lerp(-8.0, -7.0, k), lerp(1.0, 1.2, k), lerp(3.6, 3.0, k))), wp.clone().add(V(0, 3.2, 0)), 42);
      tag(wren, "PebbleWren", (lt - 0.2) / 0.4);
      hud({ lives: 1, gold: 320, wave: 0, a: clamp((lt - 0.1) / 0.3), bumpL: lt > w2 ? Math.max(0, Math.sin((lt - w2) * 9)) * 0.7 : 0, redL: lt > w2 });
      banner("1-5 Greenvale", "Heroic: only 1 heart!", lt - w1 + 0.1, H * 0.31, "#ffd23f", D - w1 + 0.3, 110);
      return R0({ capY: H * 0.8, post: kit.dofTo(wren.headC(), 0.0005, 0.005) });
    },
    // 5. Her friends gave her one minute. (three friends pop onto the wall beside her; the chat)
    chat(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build({}); tick(lt); G.focus(G.CASTLE, 20);
      const ks = [0.25, 0.42, 0.6, 0.78];
      onWall(wren, ks[1], lt, { expr: "determined", turn: 0.25 });
      friends.forEach((c, i) => onWall(c, ks[[0, 2, 3][i]], lt, { expr: ["smug", "laugh", "grin"][i], turn: [0.5, 0.15, 0.1][i], armL: i === 0 ? [1.4, -0.9] : [0.2, 0.08], armR: i === 0 ? [1.4, -0.9] : i === 1 ? [2.4, 0.3] : [0.2, 0.08], bob: i === 1 ? Math.abs(Math.sin(lt * 9)) * 0.1 : 0 }));
      const mid = G.wallSpot(0.5); aim(cam, mid.clone().add(V(lerp(-15.5, -14.6, k), lerp(1.0, 1.2, k), lerp(0.4, 0.3, k))), mid.clone().add(V(0, 2.6, 0.1)), 40);
      hud({ lives: 1, gold: 320, wave: 0 });
      const TT = [0.05, 0.4, 0.75]; friends.forEach((c, i) => tag(c, FRIENDS[i].name, (lt - TT[i] + 0.15) / 0.3));
      ["1 heart?? lol", "gg already", "bye wren"].forEach((tx, i) => bubble(friends[i], tx, (lt - TT[i]) / 0.4, [40, 0, -30][i], [-130, -250, -130][i]));
      return R0({ capY: H * 0.8 });
    },
    // 6. Wave one: goblins. She built archers, and a barracks. Three soldiers block the road. (the first corner from up
    // high: goblins come round, the archer tower pops in and fires, the barracks pops in and its soldiers stop them)
    build(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); tick(lt); G.focus(tw(6, 4), 18);
      const wa = wordAt(sh, "s4", /^archer/i, 0.35), wb = wordAt(sh, "s4", /^barrack/i, 0.6), ws = wordAt(sh, "s4", /^soldier/i, 0.75);
      G.build({ a1: lt - wa + 0.1, b1: lt - wb + 0.1 });
      // goblins: eight, in a line; the first ones fall to arrows, the rest stop at the soldiers
      const rp = G.RALLY.b1, rd = G.distAt(7.5, 2) - 1.2, kills = [wa + 0.6, wa + 1.2], gs = SPD.gob * 1.6, D0 = rd - (wb + 0.8 - 1.0) * gs;
      G.arrowP.clear(); G.debrisP.clear(); G.puffP.clear();
      const gp = (i, t) => Math.min(D0 + (t - i * 0.5) * gs, i >= 2 ? rd - (i - 2) * 0.95 : 1e9);
      for (let i = 0; i < 8; i++) { const kt = kills[i] ?? 1e9, d = gp(i, Math.min(lt, kt)); if (lt > kt) { popFx(roadP(d), lt - kt, ["#6fbf4a", "#8a5a32", "#5a9a3a"], i + 1); floatT(roadP(d, 0, 1.6), "+6", lt - kt - 0.05); continue; } if (d < 0) continue;
        const blocked = i >= 2 && d >= rd - (i - 2) * 0.95 - 0.01; walkOn(gobs[i], d, lt, { scale: 0.62, ph0: i, stand: blocked, pose: blocked && i === 2 ? { armR: [1.6 + Math.sin(lt * 10) * 0.6, 0.1] } : {} }); }
      const ah = archerOn(0, "a1", roadP(gp(0, lt)), lt); if (ah) kills.forEach((kt, i) => arrowFly(ah, (t) => roadP(gp(i, Math.min(t, kt)), 0, 0.7), lt, kt - 0.42));
      // the barracks' three soldiers run out to the rally point and block
      const b1 = G.T0.b1.position, sa = lt - wb - 0.15;
      if (sa > 0) for (let i = 0; i < 3; i++) { const tgt = rp.clone().add(V((i - 1) * 0.9, 0.1, (i - 1) * 0.3 + 0.6)), f = clamp(sa / 0.7), p = b1.clone().lerp(tgt, eo(f)); p.y = 0.1;
        soldiers[i].pose({ pos: p, face: f < 1 ? Math.atan2(tgt.x - b1.x, tgt.z - b1.z) : WEST, t: lt, run: f < 1, phase: lt * 14, scale: 0.68, expr: "determined", armR: f >= 1 ? [1.4 + Math.sin(lt * 11 + i) * 0.7, 0.1] : null }); }
      G.arrowP.done(); G.debrisP.done(); G.puffP.done();
      aim(cam, V(lerp(-22, -20, k), lerp(17, 15.5, k), lerp(5.5, 4.5, k)), V(lerp(-13.5, -12.5, k), 0, lerp(-7.5, -8.5, k)), 46);
      hud({ lives: 1, gold: lt < wa ? 320 : lt < wb ? 250 : 170 + 6 * kills.filter((t) => lt > t).length, wave: 1, bumpG: (lt > wa && lt < wa + 0.2) || (lt > wb && lt < wb + 0.2) ? 1 : 0 });
      banner("WAVE 1 / 15", "", lt - 0.05, H * 0.33, "#ffd23f", Math.min(1.5, wa - 0.15), 120);
      if (lt > ws - 0.05) label(rp.clone().add(V(0, 3.6, 0)), "3 SOLDIERS", (lt - ws) / 0.35, "#ff8a8a", 76);
      return R0({ capY: H * 0.8 });
    },
    // 7. Then giant bats flew right over the soldiers. But archers hit flyers. (low behind the soldiers: the bats pass
    // overhead, out of reach; the archers pick them off)
    bats(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build({ a1: 9, b1: 9, a2: 9 }); tick(lt); G.focus(tw(8, 3), 16);
      const wh = wordAt(sh, "s5", /^archer/i, 0.55), rp = G.RALLY.b1, rd = G.distAt(7.5, 2);
      for (let i = 0; i < 3; i++) soldiers[i].pose({ pos: rp.clone().add(V((i - 1) * 0.6, 0.1, (i - 1) * 0.7)), face: WEST - 0.5, t: lt, scale: 0.68, expr: lt < wh ? "shock" : "worried", nod: -0.45, armR: [2.2 + Math.sin(lt * 12 + i) * 0.5, 0.2], armL: [0.3, 0.1] });
      G.arrowP.clear(); G.debrisP.clear(); G.puffP.clear();
      const kills = [wh - 0.3, wh + 0.15, wh + 0.55, wh + 0.95, wh + 1.3], bp = (i, t) => roadP(rd - 9 + (t - i * 0.45) * SPD.bat * 1.5, (i % 2 ? 0.8 : -0.8), 3.4 + Math.sin(t * 3 + i) * 0.25);
      for (let i = 0; i < 5; i++) { const kt = kills[i]; if (lt > kt) { popFx(bp(i, kt).add(V(0, -0.6, 0)), lt - kt, ["#5a4a6e", "#7a68a0", "#ffffff"], i + 3, 12, 3, false); floatT(bp(i, kt), "+7", lt - kt - 0.05); continue; } const q = G.pathAt(rd - 9 + (lt - i * 0.45) * SPD.bat * 1.5); batPose(bats[i], bp(i, lt), q.yaw, lt, i); }
      const ah = archerOn(0, "a1", bp(1, lt), lt), ah2 = archerOn(1, "a2", bp(2, lt), lt);
      kills.forEach((kt, i) => arrowFly(i % 2 ? (ah2 || ah) : ah, (t) => bp(i, Math.min(t, kt)), lt, kt - 0.42, 0.42, 0.5));
      G.arrowP.done(); G.debrisP.done(); G.puffP.done();
      aim(cam, rp.clone().add(V(lerp(8.6, 8.0, k), lerp(2.2, 2.3, k), lerp(-7.4, -6.8, k))), rp.clone().add(V(-3.2, 2.6, 0.6)), 48);
      hud({ lives: 1, gold: 410 + 7 * kills.filter((t) => lt > t).length, wave: 4 });
      if (lt > wh) label([W / 2, H * 0.31], "ARCHERS HIT FLYERS!", (lt - wh) / 0.35, "#7cc3ff", 86);
      return R0({ capY: H * 0.8 });
    },
    // 8. Big orc brutes? A mage tower. Magic ignores armor. (side-on: the brutes stomp up the road; the mage tower pops in
    // and its purple bolts knock them out)
    mage(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); tick(lt); G.focus(tw(12, 7), 16);
      const wm = wordAt(sh, "s6", /^mage/i, 0.45), wi = wordAt(sh, "s6", /^magic/i, 0.75); G.build({ a1: 9, b1: 9, a2: 9, m1: lt - wm + 0.1 });
      G.boltP.clear(); G.glowP.clear(); G.debrisP.clear(); G.puffP.clear();
      const d0 = G.distAt(11, 4.5), kills = [wi + 0.3, wi + 1.0], bd = (i, t) => d0 + (t - i * 1.1) * SPD.brute;
      for (let i = 0; i < 2; i++) { const kt = kills[i]; if (lt > kt) { popFx(roadP(bd(i, kt)), lt - kt, ["#7d9a46", "#8a8070", "#4a3a2a"], i + 7, 18, 4); floatT(roadP(bd(i, kt), 0, 2.6), "+16", lt - kt - 0.05); continue; }
        let hit = 0; for (let s = 0; s < 6; s++) { const a = lt - (wm + 0.55 + s * 0.45 + i * 0.2 + 0.36); if (a > 0 && a < 0.2) hit = 1 - a / 0.2; }
        walkOn(brutes[i], bd(i, lt), lt, { scale: 1.05, phase: lt * 6, ph0: i * 2, expr: hit > 0 ? "shock" : "angry", lane: i ? 0.4 : -0.3, pose: { squash: hit * 0.1 } }); }
      if (lt > wm + 0.3) for (let s = 0; s < 8; s++) { const i = s % 2, ts = wm + 0.55 + Math.floor(s / 2) * 0.45 + i * 0.2; if (ts + 0.36 < kills[i]) boltFly(magePt("m1"), (t) => roadP(bd(i, t), 0, 1.5), lt, ts); }
      G.boltP.done(); G.debrisP.done(); G.puffP.done();
      aim(cam, V(lerp(6.6, 6.0, k), lerp(3.2, 3.4, k), lerp(12.8, 12.0, k)), V(-1.0, 2.0, lerp(-1.5, -0.5, k)), 48);
      hud({ lives: 1, gold: lt < wm ? 512 : 412 + 16 * kills.filter((t) => lt > t).length, wave: 7, bumpG: lt > wm && lt < wm + 0.2 ? 1 : 0 });
      if (lt > wi) label([W / 2, H * 0.31], "MAGIC IGNORES ARMOR!", (lt - wi) / 0.35, "#d6a8ff", 84);
      return R0({ capY: H * 0.8 });
    },
    // 9. And she called every wave early, for bonus gold. Saving it. For later. (the whole map from high up, waves
    // flashing by: the skull button, "+16 early bonus", new towers; then the gold pill, kept)
    early(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); tick(lt * 2); G.focus(V(0, 0, 0), 60);
      const wsv = sh.L("s7") + wordAt(sh, "s7", /^saving/i, 0.6) - sh.L("s7"), taps = []; for (let t = 0.25; t < wsv - 0.2; t += (wsv - 0.45) / 6) taps.push(t);
      const n = taps.filter((t) => lt > t).length, ages = { a1: 9, b1: 9, a2: 9, m1: 9 }; ["a3", "b2", "a4", "m2", "a5"].forEach((id, i) => { if (taps[i + 1] != null) ages[id] = lt - taps[i + 1] - 0.1; }); G.build(ages);
      // a stream of goblins and brutes, dropping
      G.debrisP.clear(); G.puffP.clear();
      for (let i = 0; i < 9; i++) { const d = ((lt * 7 + i * 13) % (LEN * 0.8)) + 4; walkOn(gobs[i], d, lt, { scale: 0.62, ph0: i, lane: (i % 3 - 1) * 0.6 }); }
      G.debrisP.done(); G.puffP.done();
      aim(cam, V(lerp(2, -2, k), lerp(74, 64, k), lerp(58, 50, k)), V(0, 0, lerp(3, 1, k)), 46);
      const gold = 260 + n * 16 + (lt > wsv ? 0 : 0); hud({ lives: 1, gold: Math.min(312, 40 + n * 45), wave: 8 + n, bumpG: lt > wsv ? Math.max(0, Math.sin((lt - wsv) * 8)) * 0.5 : 0, bumpW: taps.some((t) => lt > t && lt < t + 0.2) ? 1 : 0 });
      // the skull button at the cave (the game's "call wave early"), tapped
      const cp = toS(G.CAVE.clone().add(V(3.2, 2.2, 0))); kit.draw((g) => { if (lt > wsv - 0.1) return; const pr = taps.some((t) => lt > t - 0.06 && lt < t + 0.1) ? 1 : 0, x = clamp(cp[0], 130, W - 130), y = clamp(cp[1], 460, H * 0.62); g.save(); g.translate(x, y); g.scale(1 - pr * 0.12, 1 - pr * 0.12);
        g.beginPath(); g.arc(0, 0, 70, 0, TAU); g.fillStyle = "#2a1f3a"; g.fill(); g.lineWidth = 8; g.strokeStyle = "#ff6b6b"; g.stroke();
        g.fillStyle = "#f4f0e6"; g.beginPath(); g.arc(0, -8, 34, 0, TAU); g.fill(); g.fillRect(-20, 14, 40, 22); g.fillStyle = "#2a1f3a"; g.beginPath(); g.arc(-13, -8, 9, 0, TAU); g.arc(13, -8, 9, 0, TAU); g.fill(); g.fillRect(-3, 6, 6, 10); g.fillRect(-12, 22, 4, 14); g.fillRect(-2, 22, 4, 14); g.fillRect(8, 22, 4, 14); g.restore();
        // a blocky fingertip tapping it
        g.save(); g.translate(x + 60, y + 70 + (pr ? 0 : 30)); g.rotate(-0.4); g.fillStyle = "#f0c090"; g.strokeStyle = "#1d1b1f"; g.lineWidth = 7; g.lineJoin = "round"; g.beginPath(); g.roundRect(-34, 0, 68, 90, 12); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-13, -54, 28, 62, 10); g.fill(); g.stroke(); g.fillStyle = "#8a5cf6"; g.beginPath(); g.roundRect(-42, 82, 84, 56, 10); g.fill(); g.stroke(); g.restore(); });
      taps.forEach((t, i) => popHud("+" + [16, 14, 16, 15, 16, 13][i % 6] + " early bonus", lt - t - 0.05));
      if (lt > wsv - 0.05) label([W / 2, 340], "SAVING IT...", (lt - wsv) / 0.35, "#ffe066", 92);
      return R0({ capY: H * 0.8 });
    },
    // 10. Wave fifteen. Ogre King Grunk. (low at the cave: the ground shakes and the Ogre King stomps out; his banner)
    boss(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build(ALL); tick(lt); G.focus(G.CAVE, 20);
      const wo = wordAt(sh, "s8", /^ogre/i, 0.45), od = -4 + Math.max(0, lt - 0.2) * SPD.ogre * 2.2;
      walkOn(ogre, od, lt, { scale: 2.6, phase: lt * 4, expr: lt > wo ? "roar" : "angry", pose: lt > wo && lt < wo + 0.8 ? { armL: [2.4, 0.5], armR: [2.6, 0.3] } : {} });
      const c = G.CAVE.clone(); aim(cam, c.clone().add(V(lerp(16, 14.5, k), lerp(1.4, 1.6, k), lerp(5.6, 5.0, k))), c.clone().add(V(2.4, 4.0, 0)), 50); shake(cam, 0.05 + (lt > wo ? 0.12 * clamp(1 - (lt - wo) / 0.6) : 0), lt);
      hud({ lives: 1, gold: 312, wave: 15, boss: lt > wo - 0.1 ? 1 : null, bumpW: lt < 0.4 ? Math.sin(lt / 0.4 * Math.PI) : 0 });
      banner("OGRE KING GRUNK", "Stomps the ground to stun your soldiers.", lt - wo + 0.05, H * 0.58, "#ff8a8a", D - wo + 0.4, 104, "#6b1f2a");
      return R0({ capY: H * 0.8 });
    },
    // 11. One stomp, and her soldiers were stunned. Nothing could stop him. (the second barracks' soldiers block him; he
    // stomps: the ring, dizzy soldiers with stars; he walks on through the arrows)
    stomp(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build(ALL); tick(lt);
      const st = wordAt(sh, "s9", /^stomp/i, 0.3), rp = G.RALLY.b2, rd = G.distAt(14.5, 11) - 1.6, ws = wordAt(sh, "s9", /^stun/i, 0.5);
      const od = lt < st + 0.6 ? rd - 1.4 + Math.min(lt, st) * 0.5 : rd - 1.4 + st * 0.5 + (lt - st - 0.6) * SPD.ogre * 1.4; G.focus(roadP(rd), 18);
      const lift = lt < st ? sm(st - 0.5, st - 0.1, lt) : 1 - clamp((lt - st) / 0.12);
      walkOn(ogre, od, lt, { scale: 2.6, stand: lt < st + 0.6, phase: lt * 4, turn: lt < st + 0.6 ? -0.8 : -0.3, expr: lt < st + 0.5 ? "roar" : "smug", pose: lt < st + 0.6 ? { legs: [-lift * 0.9, 0], jump: lift * 0.25, armR: [1.8 + lift, 0.2], squash: lt > st && lt < st + 0.25 ? 0.08 : 0 } : {} });
      G.setRing(roadP(od), 1.5 + clamp((lt - st) / 0.5) * 6, clamp((lt - st) / 0.5));
      const stun = lt > st + 0.05; G.starP.clear();
      for (let i = 0; i < 3; i++) { const sd = soldiers[i + 3], p = rp.clone().add(V((i - 1) * 0.35 + 1.2, 0.1, (i - 1) * 0.9)), kb = stun ? eo(clamp((lt - st) / 0.3)) : 0; p.x += kb * 1.2;
        sd.pose({ pos: p, face: WEST + (stun ? 0.9 + i * 0.3 : 0.4), t: lt, scale: 0.68, expr: stun ? "dizzy" : "determined", armR: stun ? [0.4, 0.5] : [1.4 + Math.sin(lt * 11 + i) * 0.7, 0.1], armL: stun ? [0.4, 0.5] : [0.3, 0.1], tilt: stun ? Math.sin(lt * 5 + i) * 0.2 : 0, lean: stun ? -0.15 : 0 });
        if (stun) { const h = sd.headTop(); for (let s = 0; s < 3; s++) { const a = lt * 5 + s * TAU / 3 + i; G.starP.add(h.clone().add(V(Math.cos(a) * 0.45, 0.25, Math.sin(a) * 0.45)), 0, lt * 4 + s, 0, 1); } } }
      G.starP.done();
      G.arrowP.clear(); const head = (t) => roadP(rd - 1.4 + Math.min(t, st) * 0.5).add(V(0, 4.2, 0)); const ah = archerOn(2, "a3", head(lt), lt), ah2 = archerOn(3, "a4", head(lt), lt);
      for (let s = 0; s < 10; s++) { arrowFly(ah, head, lt, s * 0.5, 0.5, 1); arrowFly(ah2 || ah, head, lt, s * 0.5 + 0.25, 0.5, 1); } G.arrowP.done();
      aim(cam, rp.clone().add(V(lerp(-1.6, -1.0, k), lerp(2.6, 2.8, k), lerp(15.6, 14.6, k))), rp.clone().add(V(-0.4, 4.0, 0)), 50); if (lt > st) shake(cam, 0.16 * clamp(1 - (lt - st) / 0.5), lt);
      hud({ lives: 1, gold: 312, wave: 15, boss: lerp(0.78, 0.66, k) });
      if (lt > ws) label(rp.clone().add(V(1.4, 2.3, 0)), "STUNNED!", (lt - ws) / 0.35, "#ffe066", 84);
      return R0({ capY: H * 0.8 });
    },
    // 12. Three tiles left. Two. One... (slow motion, over PebbleWren's shoulder on the wall: the Ogre King on the last
    // stretch, the tiles under him counting down; her friends lose it)
    gate(lt, sh) {
      const cam = use(G), D = sh.dur; G.build(ALL); tick(lt * 0.4); G.focus(G.GATE, 18);
      const w3 = wordAt(sh, "s10", /^three/i, 0.1), w2 = wordAt(sh, "s10", /^two/i, 0.45), w1 = wordAt(sh, "s10", /^one/i, 0.75);
      const od = lt < w2 ? lerp(LEN - 3.7 * T, LEN - 2.9 * T, clamp(lt / w2)) : lt < w1 ? LEN - 2.5 * T : lerp(LEN - 1.9 * T, LEN - 1.5 * T, clamp((lt - w1) / (D - w1)));
      const cut = lt < w2 ? 0 : lt < w1 ? 1 : 2, l = cut === 0 ? lt : cut === 1 ? lt - w2 : lt - w1, d = cut === 0 ? w2 : cut === 1 ? w1 - w2 : D - w1, k = ease(clamp(l / d));
      walkOn(ogre, od, lt, { scale: 2.6, phase: od * 1.3, expr: "roar" });
      onWall(wren, 0.42, lt, { expr: "worried", armL: [0.6, 0.3], armR: [0.6, -0.3], turn: 0.2 });
      friends.forEach((c, i) => onWall(c, [0.25, 0.6, 0.78][i], lt, { expr: "shock", turn: [0.4, 0.1, 0.05][i], armL: [2.6, 0.5], armR: [2.6, 0.5], bob: Math.abs(Math.sin(lt * 9 + i)) * 0.08 }));
      const op = roadP(od);
      if (cut === 0) aim(cam, V(lerp(29.2, 28.8, k), lerp(1.8, 1.7, k), lerp(5.6, 5.2, k)), op.clone().add(V(0.6, 3.4, 0)), 50);
      else if (cut === 1) { const mid = G.wallSpot(0.5); aim(cam, mid.clone().add(V(lerp(-12.0, -11.4, k), lerp(3.6, 3.5, k), 1.2)), mid.clone().add(V(0, 1.6, 0.1)), 40); }
      else aim(cam, V(lerp(29.6, 29.4, k), lerp(1.0, 0.9, k), lerp(4.4, 4.1, k)), op.clone().add(V(0, 4.0, 0)), 54);
      if (cut !== 1) hand(cam, 0.03, lt);
      hud({ lives: 1, gold: 312, wave: 15, boss: 0.42, redL: true, bumpL: Math.max(0, Math.sin(lt * 7)) * 0.4 });
      // the countdown (one number at a time, the old one gone before the next)
      [[w3, w2, "3"], [w2, w1, "2"], [w1, D + 1, "1"]].forEach(([a, b, s], i) => { if (lt > a && lt < b - 0.07) label([W / 2, H * 0.6], s, (lt - a) / 0.2, i === 2 ? "#ff5a6e" : "#ffd23f", 260, 0, 0, 0); });
      if (cut === 1) bubble(friends[1], "NOOOO", (l - 0.1) / 0.3, 0, -130);
      return R0({ capY: H * 0.8 });
    },
    // 13. So she spent every coin she'd saved. Arcane Sanctum! (the mage tower near the gate: the game's elite choice;
    // she taps it, the gold drops to almost nothing, the tower turns into the Arcane Sanctum)
    save(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); tick(lt * 0.4);
      const tp = wordAt(sh, "s11", /^saved/i, 0.5), wa = wordAt(sh, "s11", /^arcane/i, 0.7), up = Math.min(tp + 0.35, wa - 0.35);
      const ages = { ...ALL }; if (lt > up) { delete ages.m2; ages.m2e = lt - up; } G.build(ages); const m2 = G.T0.m2.position; G.focus(m2, 14);
      if (lt > up && lt < up + 0.6) { G.debrisP.clear(); popFx(m2.clone().add(V(0, 0.6, 0)), (lt - up) * 0.8, ["#ffd23f", "#c07cff", "#ffffff"], 5, 16, 3.5); G.debrisP.done(); }
      aim(cam, m2.clone().add(V(lerp(-8.6, -7.8, k), lerp(3.6, 4.0, k), lerp(11.0, 10.2, k))), m2.clone().add(V(0, lerp(5.0, 5.4, k), 0)), 44);
      hud({ lives: 1, gold: lt < up ? 312 : 22, wave: 15, boss: 0.4, bumpG: lt > up && lt < up + 0.25 ? 1 : 0 });
      if (lt > up && lt < up + 0.9) floatT(m2.clone().add(V(0, 3.5, 0)), "-290", (lt - up) * 0.9, "#ffd23f", 80);
      // the elite choice (the game: at level 3 you pick one of two elite towers)
      kit.draw((g) => { const a = clamp((lt - 0.1) / 0.25); if (a <= 0 || lt > up) return; const s = 0.7 + 0.3 * back(a), y = H * 0.33, cw = 440, chh = 300;
        g.save(); g.translate(W / 2, y); g.scale(s, s); [["Arcane Sanctum", "290", "#c07cff"], ["Void Obelisk", "320", "#7a54b0"]].forEach(([nm, c, col], i) => { const x = (i ? 1 : -1) * (cw / 2 + 16), pr = i === 0 && lt > tp - 0.1;
          g.save(); g.translate(x, pr ? 6 : 0); g.fillStyle = "#1c2030"; g.beginPath(); g.roundRect(-cw / 2, -chh / 2, cw, chh, 30); g.fill(); g.lineWidth = pr ? 12 : 6; g.strokeStyle = pr ? "#ffd23f" : "#4a4268"; g.stroke();
          g.fillStyle = col; g.beginPath(); g.roundRect(-60, -chh / 2 + 28, 120, 110, 20); g.fill(); g.lineWidth = 5; g.strokeStyle = "#0d0f18"; g.stroke(); g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(0, -chh / 2 + 44); g.lineTo(26, -chh / 2 + 82); g.lineTo(0, -chh / 2 + 120); g.lineTo(-26, -chh / 2 + 82); g.closePath(); g.fill();
          g.font = `400 46px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(nm, 0, 30); coinIcon(g, -38, 96, 22); g.fillStyle = "#ffe066"; g.textAlign = "left"; g.font = `400 50px ${FONT}`; g.fillText(c, -8, 100); g.restore(); });
        // her fingertip on the Arcane card
        const pr = lt > tp - 0.1; g.save(); g.translate(-cw / 2 + 40, 150 + (pr ? 0 : 40)); g.rotate(-0.35); g.fillStyle = "#f0c090"; g.strokeStyle = "#1d1b1f"; g.lineWidth = 7; g.lineJoin = "round"; g.beginPath(); g.roundRect(-34, 0, 68, 90, 12); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-13, -54, 28, 62, 10); g.fill(); g.stroke(); g.fillStyle = "#8a5cf6"; g.beginPath(); g.roundRect(-42, 82, 84, 56, 10); g.fill(); g.stroke(); g.restore();
        g.restore(); });
      if (lt > wa - 0.05) { label([W / 2, H * 0.245], "ARCANE SANCTUM!", (lt - wa + 0.05) / 0.3, "#d6a8ff", 90); kit.sparkle(G.T0.m2e.userData.tip(), lt, 1, 160); }
      return R0({ capY: H * 0.8 });
    },
    // 14. Frost Nova froze him on the very last tile. And the beam got stronger... and stronger... (the burst of ice at
    // the gate, the Ogre King in an ice block; the arcane beam locks on and grows; his bar drains)
    freeze(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build({ ...ALL, m2: undefined, m2e: 9 }); tick(lt * 0.4); G.focus(G.GATE, 18);
      const fn = wordAt(sh, "s12", /^nova/i, 0.2) - 0.1, bm = wordAt(sh, "s12", /^beam/i, 0.5) - 0.2, od = LEN - 1.4 * T, op = roadP(od);
      const frozen = lt > fn + 0.1;
      walkOn(ogre, od, lt, { scale: 2.6, stand: true, turn: -1.9, expr: frozen ? "shock" : "roar", pose: frozen ? { legs: [0.4, -0.3], armR: [1.9, 0.2], armL: [1.2, 0.4], tint: "#5cc8ff", tintK: 0.28 * clamp((lt - fn - 0.1) / 0.25) } : { legs: [Math.sin(lt * 3) * 0.4, -Math.sin(lt * 3) * 0.4] } });
      G.setNova(op, 4.2, lt - fn); G.setIce(op.clone().add(V(0, 0.05, 0)), 2.4, 2.6, 2.0, frozen ? clamp((lt - fn - 0.1) / 0.25) : 0);
      const tip = G.T0.m2e.userData.tip(), bt = Math.max(0, lt - bm), bw = 0.25 + Math.min(bt, 2.6) * 0.32; G.setBeam(lt > bm ? tip : null, op.clone().add(V(0, 4.2, 0)), bw);
      const orb = G.T0.m2e.userData.orb; orb.rotation.y = lt * 2; if (orb.userData.ring0) { orb.userData.ring0.rotation.z = lt * 2.4; orb.userData.ring1.rotation.y = lt * 1.8; }
      G.glowP.clear(); if (lt > bm) { G.glowP.add(op.clone().add(V(0, 4.2, 0)), 3 + bw * 4); G.glowP.add(tip, 2.6 + bw * 3); }
      G.puffP.clear(); if (lt > fn && lt < fn + 1.2) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = 1 + (lt - fn) * 7; G.puffP.add(op.clone().add(V(Math.cos(a) * r, 0.4 + hsh(i) * 0.8, Math.sin(a) * r))); } G.puffP.done();
      // camera: from the road side, low, the ogre and the tower both in; pushing in as the beam grows
      const c0 = V(20.5, 3.0, 15.5), c1 = V(21.8, 3.4, 12.6); aim(cam, c0.lerp(c1, ease(sm(bm, D, lt))), op.clone().add(V(-0.9, 3.8, -0.6)), 50); if (lt > bm) shake(cam, 0.02 + 0.05 * clamp(bt / 2.6), lt);
      hud({ lives: 1, gold: 22, wave: 15, boss: lt < bm ? 0.4 : lerp(0.4, 0.02, sm(0, D - bm, bt)), redL: true });
      if (lt > fn && lt < bm - 0.1) label([W / 2, H * 0.31], "FROST NOVA!", (lt - fn) / 0.3, "#9ff0ff", 110);
      return R0({ capY: H * 0.8, exposure: 1 });
    },
    // 15. Victory! With one heart left. (he bursts into cubes and coins right below the wall; the players go wild)
    win(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build({ ...ALL, m2: undefined, m2e: 9 }); tick(lt); G.focus(G.CASTLE, 22);
      const od = LEN - 1.4 * T, op = roadP(od); G.debrisP.clear(); G.coinP.clear(); G.puffP.clear();
      popFx(op.clone().add(V(2.0, 2.4, 0)), lt * 0.7, ["#9aa85a", "#7a4a2a", "#b02a3a", "#ffd23f", "#ffffff"], 11, 40, 2.2);
      for (let i = 0; i < 30; i++) { const a = hsh(i, 2) * TAU, v = 2 + 3 * hsh(i, 3), vy = 6 + 5 * hsh(i, 4), age = lt * 0.8, y = 2 + vy * age - 7 * age * age; G.coinP.add(V(op.x + 2 + Math.abs(Math.cos(a)) * v * age, Math.max(0.3, y), op.z + Math.sin(a) * v * age), age * 8 + i, i, 0, 0.7); }
      G.debrisP.done(); G.coinP.done(); G.puffP.done();
      const ks = [0.16, 0.38, 0.62, 0.84];
      onWall(wren, ks[1], lt, { expr: "joy", armL: [2.8, 0.3], armR: [2.9, 0.3], jump: Math.abs(Math.sin(lt * 7)) * 0.35, turn: 0.35 });
      friends.forEach((c, i) => onWall(c, ks[[0, 2, 3][i]], lt, { expr: ["shock", "laugh", "joy"][i], turn: [0.5, 0.25, 0.15][i], armL: [2.6, 0.5], armR: [2.6, 0.5], jump: i ? Math.abs(Math.sin(lt * 7 + i)) * 0.3 : 0 }));
      const mid = G.wallSpot(0.5); aim(cam, mid.clone().add(V(lerp(-13.5, -12.8, k), lerp(-0.4, 0.2, k), lerp(2.8, 2.4, k))), mid.clone().add(V(0, lerp(0.4, 1.2, k), 0)), 44);
      hud({ lives: 1, gold: 322, wave: 15, bumpL: lt > 0.8 ? Math.max(0, Math.sin((lt - 0.8) * 7)) * 0.5 : 0 });
      flash(0.8 * (1 - lt / 0.25)); banner("VICTORY!", "Hearts left 1/1", lt - 0.1, H * 0.6, "#ffd23f", D + 1, 140);
      kit.confetti(lt, clamp((lt - 0.2) * 3));
      return R0({ capY: H * 0.8 });
    },
    // 16-17. And her friend MegaMango? He tried Heroic too. / Wave one. One goblin. (his own go: nothing built, one goblin
    // trots straight in at the gate; -1 heart; DEFEATED; PebbleWren's reply)
    mango(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), s15 = sh.L("s15"); G.build({}); tick(lt); G.focus(G.CASTLE, 22);
      const wg = wordAt(sh, "s15", /^goblin/i, 0.8), inT = wg + 0.15, mp = G.wallSpot(0.5);
      const done = lt > inT;
      onWall(friends[0], 0.5, lt, { expr: lt < s15 ? "smug" : done ? "shock" : "worried", armL: lt < s15 ? [1.4, -0.9] : done ? [2.6, 0.5] : [0.3, 0.1], armR: lt < s15 ? [1.4, -0.9] : done ? [2.6, 0.5] : [0.3, 0.1], turn: 0.3 });
      if (done) onWall(wren, 0.22, lt, { expr: "smug", turn: 0.4 });
      // one goblin trotting up the last stretch and in at the gate
      const gd = lt < s15 ? -1 : LEN - 3.2 * T + (lt - s15) / (inT - s15) * 3.2 * T; if (gd > 0 && lt < inT + 0.05) walkOn(gobs[0], gd, lt, { scale: 0.62, expr: "grin", phase: lt * 12 });
      aim(cam, V(lerp(13.6, 14.4, k), lerp(5.4, 5.6, k), lerp(12.4, 11.8, k)), V(lerp(25.6, 26.0, k), lerp(4.6, 4.8, k), 1.2), 48);
      hud({ lives: done ? 0 : 1, gold: 320, wave: lt < s15 ? 0 : 1, redL: done, bumpL: done && lt < inT + 0.3 ? 1 : 0 });
      tag(friends[0], "MegaMango", (lt - 0.1) / 0.35);
      if (lt < s15) bubble(friends[0], "easy.", (lt - 0.5) / 0.35, 120, -140);
      if (done) floatT(G.GATE.clone().add(V(-1, 2.2, 0)), "-1 ♥", (lt - inT) * 0.8, "#ff4d5e", 90);
      banner("DEFEATED", "", lt - inT - 0.25, H * 0.56, "#ff9aa2", D, 140, "#6b1f2a");
      if (done) { bubble(wren, "gg already", (lt - inT - 0.7) / 0.35, -40, -140); tag(wren, "PebbleWren", (lt - inT - 0.5) / 0.3); }
      return R0({ capY: H * 0.8 });
    },
  };

  const rewind = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); let s = Math.floor(lt * 30) * 5 + 2; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.42); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });

  const XF = {};
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { cast.forEach((c) => (c.group.visible = false)); bats.forEach((b) => (b.visible = false)); G.clearFx(); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { cta: { at: (a, b, wt) => ({ freeText: "ONE HEART. ONE LAST WAVE.", chips: [["TOWER SIEGE", "#7cc3ff"]], tFree: a.t + 0.05, genres: [wt(a, /^tower/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 96 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
