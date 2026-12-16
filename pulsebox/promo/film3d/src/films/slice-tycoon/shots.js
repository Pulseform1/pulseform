// SLICE TYCOON. Pizza Empire (public/games/pizza-empire.html) as a blocky tycoon story: from zero coins to an empire.
// Cold open on the finished empire from the sky (a trillion coins on the counter), then a smash cut to an empty plot,
// one blocky kid (DoughJo) and one pizza. Tap the pizza for a coin (Space on a computer). Coins build things that earn
// while you rest: a Slice Kid's stand, Pizza Grandma's cottage; an upgrade (Better Sneakers) makes the Slice Kids earn
// double. Brick ovens, scooters, a pizzeria. A golden topping floats by: PIZZA PARTY, everything earns 7x for 60 seconds.
// Factories, a Pizza Tower, the blimp: one trillion coins. Then he opens the Franchise tab and gives it all up: every
// building poofs, the counter drops to zero, the chat (three visiting players) thinks he's lost it. But he leaves with
// four stars, and every star makes everything earn 10% more, forever: the same city goes up again, faster, and bigger,
// to five trillion. And the chat who called him crazy all work at his stands now.
// The world and every building: sets/slicetown.js. The blocky players: blocky.js.
import * as THREE from "three";
import { createSliceTown, popK } from "../../sets/slicetown.js";
import { makeBlocky } from "./blocky.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 2.2; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
// the game's number format (pizza-empire.html big(): 3 significant figures and a suffix)
const SUF = ["", "K", "M", "B", "T"];
const big = (n) => { if (n < 1000) return String(Math.floor(n)); let e = Math.floor(Math.log10(n) / 3), m = n / Math.pow(1000, e); if (m >= 999.95) { e++; m /= 1000; } const s = m < 10 ? (Math.floor(m * 100) / 100).toFixed(2) : m < 100 ? (Math.floor(m * 10) / 10).toFixed(1) : String(Math.floor(m)); return s + " " + SUF[e]; };
// a smooth exponential count from a to b (both > 0) over k in 0..1
const expo = (a, b, k) => Math.exp(lerp(Math.log(a), Math.log(b), clamp(k)));
const FONT = "'Luckiest Guy', sans-serif";

// the cast (usernames are this film's own)
const HERO = { name: "DoughJo", shirt: "#ff8a2a", pants: "#2f5fd0", shoes: "#2a2a34", hair: "short", hairC: "#3a2214", hat: "chef", decal: "star", decC: "#ffd23f", skin: "#ffd2a0" };
const KID = (i) => ({ shirt: "#ffcf4a", pants: ["#3a7ae8", "#2a3a5a", "#5a3ad0"][i % 3], shoes: "#e8412c", hat: "cap", hatC: "#e8412c", hair: "short", hairC: ["#4a2a18", "#1a1a2a", "#c8a050"][i % 3], decal: "num", num: 1, decC: "#e8412c", skin: ["#ffd9a8", "#c98a5a", "#f0c090"][i % 3] });
const GRAN = { shirt: "#f7a8c4", pants: "#8a5aa8", shoes: "#5a3a4a", hair: "long", hairC: "#e4e4ea", decal: "apron", decC: "#ffffff", skin: "#ffe0c0", brows: "#9a9aa6" };
const CHAT = [
  { name: "NoodleNix", shirt: "#2fd06a", pants: "#2a3a5a", shoes: "#ffffff", hair: "short", hairC: "#1a1a2a", phones: true, hatC: "#ff4d6d", decal: "stripes", decC: "#ffffff", skin: "#8a5a3a" },
  { name: "MozzaMoe", shirt: "#a05aff", pants: "#3a3a4a", shoes: "#2a2a34", hat: "cap", hatC: "#3ec5ff", hair: "short", hairC: "#6a3a22", decal: "star", decC: "#ffffff", skin: "#ffd9a8" },
  { name: "Basil_Bea", shirt: "#ff6fae", pants: "#2f5fd0", shoes: "#ffd23f", hair: "pony", hairC: "#c8682a", decal: "num", num: 7, decC: "#ffffff", skin: "#f0c090" },
];
const WORKER = (i) => ({ ...CHAT[i], hat: "chef", phones: false, decal: "apron", decC: "#ffffff" });

export async function makeShots(renderer, tl) {
  const G = createSliceTown();
  const hero = makeBlocky(HERO), kids = [0, 1, 2, 3, 4, 5].map((i) => makeBlocky(KID(i))), gran = makeBlocky(GRAN);
  const chat = CHAT.map((s) => makeBlocky(s)), workers = [0, 1, 2].map((i) => makeBlocky(WORKER(i)));
  const cast = [hero, ...kids, gran, ...chat, ...workers]; cast.forEach((c) => { G.scene.add(c.group); c.group.visible = false; });
  // Grandma's rolling pin and the pizza box pile the hero sits on at the end
  { const pin = new THREE.Group(), wd = new THREE.MeshStandardMaterial({ color: "#e0b070", roughness: 0.7 }); const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.9), wd); pin.add(b);
    for (const z of [-0.6, 0.6]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.3), wd); h.position.z = z; pin.add(h); } pin.position.set(0, -0.62, 0.25); gran.arms[1].add(pin); }
  const boxes = new THREE.Group(); { const bm = new THREE.MeshStandardMaterial({ color: "#f2e2c4", roughness: 0.7 }), rm = new THREE.MeshStandardMaterial({ color: "#e8412c", roughness: 0.6 });
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 1.5), bm); b.position.y = 0.11 + i * 0.23; b.rotation.y = (i % 3 - 1) * 0.08; b.castShadow = b.receiveShadow = true; boxes.add(b);
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.3), rm); s.position.set(0, 0.12, 0.62); b.add(s); } boxes.visible = false; G.scene.add(boxes); }
  // the front yard (low props in the lower frame of the early shots): flower beds, a bench, a little box stack, a short fence
  const yard = new THREE.Group(), YP = {}; { const M = (c, r = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), bx = (g, w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
    const soil = M("#7a4a2a"), rim = M("#c9c2b4"), leaf = M("#2f9e3a"), petals = ["#ff5a6e", "#ffd23f", "#ff8fd0", "#ffffff", "#ff9a3c"].map((c) => M(c, 0.5)), wood = M("#b8743a"), wood2 = M("#8a5428"), white = M("#f6f2e8"), card = M("#f2e2c4"), red = M("#e8412c");
    const bed = (n) => { const g = new THREE.Group(), w = n * 0.55 + 0.3; bx(g, w + 0.2, 0.3, 1.1, rim, 0, 0.15, 0); bx(g, w, 0.32, 0.9, soil, 0, 0.17, 0);
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = -w / 2 + 0.42 + i * 0.55 + (j ? 0.2 : 0), z = j ? 0.2 : -0.2, h = 0.3 + hsh(i, j, 7) * 0.2; bx(g, 0.08, h, 0.08, leaf, x, 0.33 + h / 2, z); bx(g, 0.26, 0.22, 0.26, petals[(i * 2 + j) % 5], x, 0.4 + h, z); bx(g, 0.22, 0.1, 0.14, leaf, x + 0.12, 0.38 + h * 0.4, z); }
      return g; };
    const bench = () => { const g = new THREE.Group(); for (const x of [-0.8, 0.8]) { bx(g, 0.14, 0.45, 0.5, wood2, x, 0.22, 0); bx(g, 0.14, 0.6, 0.12, wood2, x, 0.75, -0.22); } bx(g, 2.0, 0.12, 0.6, wood, 0, 0.5, 0); bx(g, 2.0, 0.28, 0.1, wood, 0, 0.88, -0.25); return g; };
    const stack = (n) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const b = bx(g, 1.0, 0.16, 1.0, card, 0, 0.08 + i * 0.17, 0); b.rotation.y = (hsh(i, 9) - 0.5) * 0.4; bx(b, 0.34, 0.03, 0.2, red, 0, 0.09, 0.3); } return g; };
    const fence = (n) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { bx(g, 0.16, 0.7, 0.12, white, i * 0.5, 0.35, 0); bx(g, 0.1, 0.1, 0.1, white, i * 0.5, 0.74, 0); } bx(g, (n - 1) * 0.5 + 0.2, 0.1, 0.08, white, (n - 1) * 0.25, 0.5, 0.06); bx(g, (n - 1) * 0.5 + 0.2, 0.1, 0.08, white, (n - 1) * 0.25, 0.24, 0.06); return g; };
    Object.assign(YP, { bed1: bed(5), bed2: bed(4), bed3: bed(3), bench: bench(), stack1: stack(3), stack2: stack(4), fence1: fence(7), fence2: fence(6) }); Object.values(YP).forEach((o) => yard.add(o)); yard.visible = false; G.scene.add(yard); }
  // where the yard props sit (world x, z, yaw); ground is at y 0.3
  const YARD = { bed1: [-1.4, 7.4, 0], bed2: [0.1, 6.2, 0.35], bed3: [-6.2, 6.0, 0.3], bench: [6.6, 4.6, -0.6], stack1: [7.4, 2.6, 0.2], stack2: [-0.9, 4.9, -0.2], fence1: [-9.8, 9.2, 0], fence2: [6.2, 8.6, -0.3] };
  Object.entries(YARD).forEach(([k, [x, z, r]]) => { YP[k].position.set(x, 0.3, z); YP[k].rotation.y = r; });
  const YARD_SHOTS = new Set(["start", "tap", "build", "upgrade", "grow"]);
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt } = kit;
  const B = G.B;

  // ------------------------------------------------------------------ 2D: the HUD, tags, chat bubbles, banners, labels
  const toS = (p) => kit.toScreen(p);
  const coinIcon = (g, x, y, r) => { g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = "#ffcf2a"; g.fill(); g.lineWidth = r * 0.22; g.strokeStyle = "#7a3b12"; g.stroke(); g.beginPath(); g.arc(x, y, r * 0.58, 0, TAU); g.lineWidth = r * 0.12; g.strokeStyle = "#e09a10"; g.stroke();
    g.fillStyle = "#fff6c0"; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.38, r * 0.18, r * 0.12, -0.6, 0, TAU); g.fill(); g.restore(); };
  const starPath = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 ? 0.42 : 1) * r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); };
  // the coin counter, like the game's (white number with a brown drop, the coin, "per second" in a dark pill under it)
  const hud = (money, cps, o = {}) => kit.draw((g) => { const a = o.a ?? 1; if (a <= 0) return; const y = o.y ?? 210, px = o.px ?? 112, bump = o.bump || 0, txt = big(money);
    g.save(); g.globalAlpha = a; g.font = `400 ${px}px ${FONT}`; g.textBaseline = "middle"; const tw = g.measureText(txt).width, cr = px * 0.42, gap = px * 0.22, tot = cr * 2 + gap + tw, x0 = W / 2 - tot / 2;
    const bw = tot + 90, bh = px * 1.28; g.fillStyle = o.red ? "rgba(120,20,20,.9)" : "rgba(42,24,18,.86)"; g.beginPath(); g.roundRect(W / 2 - bw / 2, y - bh / 2, bw, bh, bh * 0.32); g.fill(); g.lineWidth = 6; g.strokeStyle = o.red ? "#ff6a5a" : "#d98b3a"; g.stroke();
    g.translate(W / 2, y); g.scale(1 + bump * 0.08, 1 + bump * 0.08); g.translate(-W / 2, -y);
    coinIcon(g, x0 + cr, y, cr); g.textAlign = "left"; g.lineJoin = "round"; g.fillStyle = "#7a3b12"; g.fillText(txt, x0 + cr * 2 + gap, y + px * 0.07); g.lineWidth = px * 0.1; g.strokeStyle = "#2a1812"; g.strokeText(txt, x0 + cr * 2 + gap, y); g.fillStyle = o.red ? "#ffb0a0" : "#ffffff"; g.fillText(txt, x0 + cr * 2 + gap, y);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = a;
    if (cps != null) { const ct = `${big(cps)} per second`; g.font = `900 40px Nunito`; const cw = g.measureText(ct).width + 54, cy = y + bh / 2 + 40; g.fillStyle = "rgba(42,24,18,.9)"; g.beginPath(); g.roundRect(W / 2 - cw / 2, cy - 28, cw, 56, 28); g.fill();
      g.textAlign = "center"; g.fillStyle = "#ffd23f"; g.fillText(big(cps), W / 2 - g.measureText(" per second").width / 2, cy + 2); g.fillStyle = "#fff4dc"; g.fillText(" per second", W / 2 + g.measureText(big(cps)).width / 2, cy + 2); }
    if (o.stars != null) { const sx = W / 2 + bw / 2 + 64; starPath(g, sx, y, 40); g.fillStyle = "#ffd23f"; g.fill(); g.lineWidth = 7; g.strokeStyle = "#2a1812"; g.lineJoin = "round"; g.stroke(); g.font = `400 48px ${FONT}`; g.textAlign = "center"; g.lineWidth = 8; g.strokeText(String(o.stars), sx, y + 52); g.fillStyle = "#ffffff"; g.fillText(String(o.stars), sx, y + 52); }
    g.restore(); });
  // an over-head name tag (dark rounded label, white username)
  const tag = (c, name, a, dy = 0) => kit.draw((g) => { if (a <= 0) return; const [x, y] = toS(c.headTop()); g.save(); g.globalAlpha = clamp(a * 3); g.font = "900 40px Nunito"; const w = g.measureText(name).width + 40, s = 0.7 + 0.3 * eo(a * 3);
    g.translate(x, y - 40 + dy); g.scale(s, s); g.fillStyle = "#1c1f2b"; g.beginPath(); g.roundRect(-w / 2, -30, w, 60, 18); g.fill(); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, 0, 2); g.restore(); });
  // a chat bubble above a player (white, rounded, dark text, a tail)
  const bubble = (c, text, a, dx = 0, dy = -110, px = 46) => kit.draw((g) => { if (a <= 0) return; const [x0, y0] = toS(c.headTop()); g.save(); g.font = `900 ${px}px Nunito`; const w = g.measureText(text).width + 56, h = px + 40, s = 0.6 + 0.4 * back(clamp(a * 2.5));
    const x = clamp(x0 + dx, w / 2 + 40, W - w / 2 - 40), y = y0 + dy; g.globalAlpha = clamp(a * 4); g.translate(x, y); g.scale(s, s);
    g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 26); g.moveTo(x0 - x - 18, h / 2 - 2); g.lineTo(x0 - x, h / 2 + 30); g.lineTo(x0 - x + 18, h / 2 - 2); g.fillStyle = "#ffffff"; g.lineWidth = 6; g.strokeStyle = "#1c1f2b"; g.lineJoin = "round"; g.stroke(); g.fill();
    g.fillStyle = "#1c1f2b"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 0, 3); g.restore(); });
  // the game's banner (a big title, a line under it in a dark pill); full opacity while it holds
  const banner = (title, sub, a, y = H * 0.33, col = "#ffd23f", dur = 2.2, px = 104) => kit.draw((g) => { if (a <= 0 || a > dur) return; const k = clamp(a / 0.18), f = a > dur - 0.25 ? clamp((dur - a) / 0.25) : 1, s = a < 0.18 ? 0.6 + 0.4 * back(k) : 1;
    g.save(); g.globalAlpha = Math.min(k * 2, 1) * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.03); g.font = `400 ${px}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    let fp = px; while (g.measureText(title).width > W - 110 && fp > 50) { fp -= 4; g.font = `400 ${fp}px ${FONT}`; }
    g.lineWidth = fp * 0.2; g.strokeStyle = "#2a1812"; g.strokeText(title, 0, 0); g.fillStyle = col; g.fillText(title, 0, 0);
    if (sub) { g.rotate(0.03); g.font = "900 42px Nunito"; let sp = 42; while (g.measureText(sub).width > W - 150 && sp > 28) { sp -= 2; g.font = `900 ${sp}px Nunito`; } const w = g.measureText(sub).width + 60, sy = fp * 0.5 + 46;
      g.fillStyle = "#2a1812"; g.beginPath(); g.roundRect(-w / 2, sy - 34, w, 68, 34); g.fill(); g.lineWidth = 5; g.strokeStyle = "#d98b3a"; g.stroke(); g.fillStyle = "#fff4dc"; g.fillText(sub, 0, sy + 2); }
    g.restore(); });
  // an ink label pinned to a 3D point
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.04) => kit.draw((g) => { if (k <= 0) return; const [x, y] = toS(p), s = 0.6 + 0.4 * eo(k * 3); g.save(); g.font = `400 ${px}px ${FONT}`; const hw = g.measureText(text).width * s / 2 + 30; g.restore();
    kit.ink(g, text, clamp(x + dx, hw, W - hw), y + dy, px * s, col, rot, clamp(k * 4)); });
  // "+1" / "x2!" rising from a point (the game's floating text)
  const floatT = (p, text, age, col = "#ffffff", px = 70, dx = 0, o = {}) => kit.draw((g) => { if (age < 0 || age > 0.9) return; const [x0, y] = toS(p), x = o.x != null ? o.x + dx : x0 + dx; kit.ink(g, text, x, y - age * (o.rise ?? 180), px * (0.8 + 0.2 * eo(age * 6)), col, -0.05, age < 0.6 ? 1 : 1 - (age - 0.6) / 0.3); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const R0 = (o = {}) => ({ fx: { grain: 0, vignette: 0.18, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });

  // ------------------------------------------------------------------ the world over time
  // the empire's build order (first run): id -> the shot-time it appears is set per shot; ALL = everything of the first empire
  const EMPIRE1 = ["stand0", "gran", "stand1", "stand2", "oven0", "oven1", "scoot0", "scoot1", "shop", "stand3", "stand4", "truck", "fact0", "tower0", "blimp", "scoot2", "stand5", "oven2"];
  const EMPIRE2 = [...EMPIRE1, "stand6", "stand7", "stand8", "stand9", "farm", "fact1", "tower1", "tower2", "rocket", "scoot3", "scoot4", "oven3", "stand10", "stand11"];
  const all = (ids, age = 9) => Object.fromEntries(ids.map((id) => [id, age]));
  // scooters and the truck drive round the road; the blimp drifts
  const drive = (t) => { for (let i = 0; i < 6; i++) { const s = B["scoot" + i]; if (!s.visible) continue; const { p, yaw } = G.loop(t * 0.035 + i * 0.17, -0.7); s.position.set(p.x, 0.06, p.z); s.rotation.y = yaw; }
    if (B.truck.visible) { const { p, yaw } = G.loop(t * 0.018 + 0.62, 0.7); B.truck.position.set(p.x, 0.06, p.z); B.truck.rotation.y = yaw; }
    const bl = B.blimp; bl.position.set(-6 + Math.sin(t * 0.15) * 5, 17 + Math.sin(t * 0.7) * 0.3, -10 + Math.cos(t * 0.15) * 2); bl.rotation.y = Math.PI / 2 + 0.25 + Math.cos(t * 0.15) * 0.2;
    const rk = B.rocket.userData; rk.rocket.position.y = 0.6; rk.flame.visible = false; };
  // a Slice Kid behind each built stand (the first six stands), Grandma at her door
  const staff = (t, o = {}) => { for (let i = 0; i < 6; i++) { const st = B["stand" + i], c = kids[i]; if (!st.visible || st.scale.x < 0.5) continue; const p = st.localToWorld(V(0.3, 0, -0.45)); const s = st.scale.x;
      c.pose({ pos: p, face: st.rotation.y, scale: s, t, armL: [0.9 + Math.sin(t * 5 + i) * 0.3, 0.2], armR: [0.5, 0.1], expr: o.kidExpr || "grin", shoes: o.shoes, bob: o.dance ? Math.abs(Math.sin(t * 9 + i)) * 0.25 : Math.abs(Math.sin(t * 3 + i)) * 0.03, ...(o.kid ? o.kid(i) : {}) }); }
    if (B.gran.visible && B.gran.scale.x > 0.5) { const p = B.gran.localToWorld(V(-0.8, 0, 2.5)); gran.pose({ pos: p, face: B.gran.rotation.y + 0.2, scale: B.gran.scale.x, t, armR: [1.2 + Math.sin(t * 4) * 0.35, 0.1], armL: [0.6, 0.1], expr: o.granExpr || "smile", bob: o.dance ? Math.abs(Math.sin(t * 8)) * 0.2 : 0 }); } };
  // coins: raining over an area, or bursting from a point
  const rain = (t, rate, area = 22, h = 26, c0 = V(0, 0, -2)) => { const n = Math.floor(rate); for (let i = 0; i < n; i++) { const ph = (t * 0.55 + hsh(i, 1)) % 1, x = c0.x + (hsh(i, 2) - 0.5) * area * 2, z = c0.z + (hsh(i, 3) - 0.5) * area * 1.6, y = h * (1 - ph);
      G.coinP.add(V(x, Math.max(0.35, y), z), t * 4 + i, t * 3 + i * 2, 0, 1.4); } };
  const burstCoins = (p, age, n = 30, sp = 6, seed = 1) => { if (age < 0 || age > 2.4) return; for (let i = 0; i < n; i++) { const a = hsh(i, seed) * TAU, v = sp * (0.4 + 0.6 * hsh(i, seed, 2)), vy = 5 + 5 * hsh(i, seed, 3);
      const y = p.y + vy * age - 6 * age * age; G.coinP.add(V(p.x + Math.cos(a) * v * age * 0.6, Math.max(0.35, y), p.z + Math.sin(a) * v * age * 0.6), age * 9 + i, i, 0, 1.2); } };
  // a building poofs: smoke puffs and coloured cubes flying out
  const poof = (id, age, seed = 1) => { const g = B[id]; if (!g || age < 0 || age > 1.6) return; const p = g.userData.home.clone(), box = new THREE.Box3().setFromObject(g.children[0] || g); const hgt = id.startsWith("tower") ? 14 : id === "blimp" ? 0 : 2.4;
    const base = id === "blimp" ? g.position.clone() : p.clone().add(V(0, hgt * 0.5, 0)), cols = ["#e8412c", "#ffd23f", "#5ad0c8", "#ff8fb0", "#ffffff", "#9aa7b8"];
    for (let i = 0; i < 14; i++) { const a = hsh(i, seed) * TAU, v = 3 + 5 * hsh(i, seed, 2), vy = 4 + 6 * hsh(i, seed, 3), y = base.y + vy * age - 7 * age * age; if (y < 0.2 && age > 0.4) continue;
      G.debrisP.add(V(base.x + Math.cos(a) * v * age, Math.max(0.25, y), base.z + Math.sin(a) * v * age), age * 6 + i, age * 4, 0, 0.8 + hsh(i, seed, 4), cols[i % cols.length]); }
    if (age < 1.0) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + seed, r = 1.5 + age * 3; G.puffP.add(V(base.x + Math.cos(a) * r, base.y * 0.5 + 0.8 + age * 2 + hsh(i, seed) * 1.5, base.z + Math.sin(a) * r)); } };
  // the pizza squashes / spins when tapped (the game's spring)
  const tapSpring = (lt, taps) => { let sq = 0; for (const t0 of taps) { const a = lt - t0; if (a >= 0 && a < 0.6) sq += Math.exp(-a * 9) * Math.sin(a * 30) * 0.9; } G.pizzaPose(clamp(sq, -0.6, 0.9), lt * 0.4); };
  const hp = V(2.1, 0.3, 4.6);   // where the hero stands to tap
  const heroTap = (lt, taps, o = {}) => { let hit = 0; for (const t0 of taps) { const a = lt - t0; if (a >= -0.12 && a < 0.25) hit = Math.max(hit, a < 0 ? 1 + a / 0.12 : 1 - a / 0.25); }
    return hero.pose({ pos: hp, face: -0.55, t: lt, armL: [lerp(1.9, 1.15, hit), lerp(0.55, 0.35, hit)], armR: [0.25, 0.08], lean: hit * 0.08, expr: "grin", ...o }); };
  const pizzaS = () => G.pizza.localToWorld(V(0, 0.35, 0.3));

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. One trillion coins. A whole pizza city. (the finished empire from the sky, coins raining, the counter at a trillion)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build(all(EMPIRE1, 9 + lt)); drive(lt + 20); staff(lt, { dance: true });
      G.focus(V(0, 0, -4), 40); aim(cam, V(lerp(8, 5, k), lerp(17, 15, k), lerp(52, 47, k)), V(-1, lerp(8.5, 8, k), -7), 50);
      G.coinP.clear(); rain(lt, 120, 24, 30); G.coinP.done();
      hud(expo(0.998e12, 1.006e12, lt / D), 4.2e9, { px: 128, y: 230, bump: Math.max(0, Math.sin(lt * 9)) * 0.3 });
      return R0({ capY: H * 0.64 });
    },
    // 2. And it all started... with one pizza. (smash cut: the empty plot, DoughJo next to the one big pizza, 0 coins)
    start(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build({}); drive(lt);
      G.focus(V(0, 0, 3), 16); G.pizzaPose(0, lt * 0.3);
      const pz = V(0, 2.9, 3.2); aim(cam, V(lerp(4.4, 3.8, k), lerp(4.0, 3.6, k), lerp(14.5, 12.5, k)), pz.clone().lerp(hp.clone().add(V(0, 1.6, 0)), 0.5).add(V(0, -0.3, 0)), 40);
      const op = wordAt(sh, "h2", /^one/i, 0.7); hero.pose({ pos: hp, face: -0.25, t: lt, armL: lt > op ? [1.3, 0.7] : [0.2, 0.1], armR: [0.2, 0.08], expr: lt > op ? "grin" : "smile", look: [-0.4, 0] });
      tag(hero, "DoughJo", (lt - 0.3) / 0.4); hud(0, null, { px: 112 }); flash(1 - lt / 0.18);
      if (lt > op) label(pz.clone(), "ONE PIZZA", (lt - op) / 0.4, "#ffd23f", 104, 0, -330);
      return R0({ capY: H * 0.76 });
    },
    // 3. This is Pizza Empire. Tap the pizza, get a coin. (tap, tap: +1, +1)
    tap(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build({}); drive(lt);
      const t1 = wordAt(sh, "s1", /^tap/i, 0.4), sp = D + 1, s2 = D + 0.3;
      const taps = []; for (let t = t1; t < D - 0.25; t += 0.4) taps.push(t);
      G.focus(V(0, 0, 3), 16); tapSpring(lt, taps); heroTap(lt, taps, { expr: lt > sp ? "laugh" : "grin" });
      aim(cam, V(lerp(4.4, 3.9, k), lerp(4.2, 3.9, k), lerp(12.6, 11.4, k)), V(0.9, 2.3, 3.6), 42);
      const n = taps.filter((t) => t <= lt).length; hud(n, null, { bump: taps.some((t) => lt - t >= 0 && lt - t < 0.12) ? 1 : 0 });
      taps.forEach((t0, i) => floatT(pizzaS(), "+1", lt - t0, "#ffffff", 76, (hsh(i, 4) - 0.5) * 90, { x: 150, rise: 150 }));
      // the title, like the game's logo (PIZZA over EMPIRE)
      const tt = clamp((lt - 0.15) / 0.3), tf = lt < s2 - 0.3 ? 1 : clamp(1 - (lt - s2 + 0.3) / 0.25);
      if (tt > 0 && tf > 0) kit.draw((g) => { g.save(); g.globalAlpha = tf; const s = 0.6 + 0.4 * back(tt); g.translate(W / 2, H * 0.285); g.scale(s, s); g.rotate(-0.05); kit.ink(g, "PIZZA", 0, -70, 150, "#ffd23f", 0, 1); kit.ink(g, "EMPIRE", 0, 70, 130, "#e8412c", 0, 1); g.restore(); });
      return R0({ capY: H * 0.8 });
    },
    // 5-6. Coins build things that earn for you, even when you stop tapping. / A Slice Kid. A Pizza Grandma.
    build(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); drive(lt);
      const st = sh.L("s3") + 0.25, ev = wordAt(sh, "s3", /^even/i, 0.6), sk = wordAt(sh, "s4", /^slice/i, 0.6), gm = wordAt(sh, "s4", /^grandma/i, 0.85);
      G.build({ stand0: lt - st, gran: lt - gm + 0.15 }); staff(lt);
      G.focus(V(-1, 0, 4), 16); G.pizzaPose(0, lt * 0.3);
      const taps = []; for (let t = 0.1; t < ev - 0.2; t += 0.4) taps.push(t); tapSpring(lt, taps);
      if (lt < ev) heroTap(lt, taps); else hero.pose({ pos: hp, face: -0.2, t: lt, armL: [2.8, 1.2], armR: [2.8, 1.2], expr: "smug", nod: -0.08 });   // hands behind his head
      // the camera: front, wide enough for the stand (left) and the cottage (right)
      const pan = ease(sm(gm - 0.9, gm + 0.1, lt)); aim(cam, V(lerp(-2.6, 1.6, pan), lerp(5.6, 5.4, k), lerp(14.6, 13.6, k)), V(lerp(-1.6, 3.4, pan), 1.9, lerp(-0.2, -1.2, pan)), 46);
      const base = 15, cps = lt > gm ? 1.2 : lt > st ? 0.2 : 0, m = base + (lt > st ? (lt - st) * 6 : 0) + (lt > gm ? (lt - gm) * 30 : 0);
      hud(m, cps);
      banner("NEW: SLICE KID!", "Sells slices at a little stand.", lt - st - 0.1, H * 0.28, "#ffd23f", Math.min(2.4, sk - st - 0.2));
      banner("NEW: PIZZA GRANDMA!", "Makes pizza the old way. Slow, but so tasty.", lt - gm, H * 0.28, "#ff8fb0", D - gm + 0.3, 96);
      if (lt > sk - 0.1 && lt < gm - 0.1) label(kids[0].headTop().add(V(0, 0.4, 0)), "SLICE KID", (lt - sk) / 0.35, "#ffd23f", 64);
      const fe = Math.max(ev, st + 0.1 + Math.min(2.4, sk - st - 0.2), gm - 0.05); if (lt > fe) floatT(B.stand0.localToWorld(V(-1.1, 1.6, 0.6)), "+1", (lt - fe) % 0.8, "#ffd23f", 60, 0, { rise: 110 });
      return R0({ capY: H * 0.8 });
    },
    // 7. Upgrades make them earn double. Better Sneakers! (the upgrade card; the Slice Kids' sneakers turn gold; x2!)
    upgrade(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); drive(lt);
      const bs = wordAt(sh, "s5", /^better/i, 0.6), up = sh.L("s5") + 0.2; G.build({ stand0: 9, gran: 9, stand1: lt - (bs - 1.3) }); const gold = lt > bs + 0.25;
      staff(lt, { shoes: gold ? "#ffcf2a" : null, kid: (i) => (i === 0 ? { pos: B.stand0.localToWorld(V(0.7, 0, 1.7)).setY(0.3), face: 0.35, run: gold, phase: lt * 22, armL: gold ? null : [0.3, 0.1], armR: gold ? null : [2.7 + Math.sin(lt * 9) * 0.2, 0.4], expr: gold ? "laugh" : "grin" } : gold ? { expr: "laugh" } : {}) });
      const kp = kids[0].group.position.clone(); G.focus(kp, 10); G.pizzaPose(0, lt * 0.3);
      hero.pose({ pos: hp, face: -0.55, t: lt, armL: [0.3, 0.1], armR: [0.3, 0.1], expr: "grin" });
      aim(cam, kp.clone().add(V(lerp(0.2, 0.4, k), lerp(2.6, 2.4, k), lerp(7.6, 6.8, k))), kp.clone().add(V(-0.3, 1.9, -0.6)), 42);
      hud(lerp(150, 162, k), 1.4);
      // the upgrade row, as in the game's Upgrades tab
      kit.draw((g) => { const a = clamp((lt - up) / 0.25); if (a <= 0) return; const s = 0.7 + 0.3 * back(clamp((lt - up) / 0.25)), x = W / 2, y = H * 0.27, w = 940, h = 200;
        g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s); g.fillStyle = "#3b2419"; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 26); g.fill(); g.lineWidth = 7; g.strokeStyle = "#d98b3a"; g.stroke();
        g.fillStyle = "#ffcf4a"; g.beginPath(); g.roundRect(-w / 2 + 26, -60, 120, 120, 22); g.fill(); g.lineWidth = 6; g.strokeStyle = "#2a1812"; g.stroke(); g.fillStyle = "#e8412c"; g.fillRect(-w / 2 + 50, 4, 72, 26); g.fillStyle = "#2a1812"; g.fillRect(-w / 2 + 50, 26, 72, 10);
        g.textAlign = "left"; g.textBaseline = "middle"; g.font = `400 58px ${FONT}`; g.fillStyle = "#fff4dc"; g.fillText("Better Sneakers", -w / 2 + 176, -32); g.font = "800 38px Nunito"; g.fillStyle = "#d2b394"; g.fillText("Slice Kids earn 2x as much.", -w / 2 + 176, 34);
        const press = lt > bs - 0.1 ? 1 : 0; g.fillStyle = press ? "#3fae49" : "#e8412c"; g.beginPath(); g.roundRect(w / 2 - 170, -42 + press * 4, 140, 84, 20); g.fill(); g.lineWidth = 5; g.strokeStyle = "#2a1812"; g.stroke();
        coinIcon(g, w / 2 - 140, 0 + press * 4, 18); g.fillStyle = "#ffffff"; g.font = `400 44px ${FONT}`; g.fillText("150", w / 2 - 116, 4 + press * 4); g.restore(); });
      if (gold) { label(kids[0].headC(), "x2!", (lt - bs - 0.25) / 0.3, "#ffd23f", 130, 250, -30); kit.sparkle(kids[0].group.position.clone().add(V(0, 0.25, 0)), lt, 1, 90); }
      return R0({ capY: H * 0.8, post: kit.dofTo(kids[0].headC(), 0.0006, 0.006) });
    },
    // 8. Brick ovens. Scooters. A real pizzeria. (the plot from up high: each one pops in; the counter into the thousands)
    grow(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      const wb = wordAt(sh, "s6", /^brick/i, 0.15), ws = wordAt(sh, "s6", /^scoot/i, 0.45), wp = wordAt(sh, "s6", /^pizzeria/i, 0.85);
      G.build({ stand0: 9, gran: 9, stand1: 9, stand2: lt - wb + 0.6, oven0: lt - wb, oven1: lt - wb - 0.35, scoot0: lt - ws, scoot1: lt - ws - 0.25, shop: lt - wp }); drive(lt + 3); staff(lt, { shoes: "#ffcf2a" });
      G.focus(V(0, 0, 2), 26); G.pizzaPose(0, lt * 0.3); hero.pose({ pos: hp, face: -0.3, t: lt, armL: [0.3, 0.1], armR: [0.3, 0.1], expr: "wow", look: [0, -0.4] });
      aim(cam, V(lerp(5.5, 4.5, k), lerp(8.5, 8, k), lerp(19, 18, k)), V(lerp(0.5, -0.5, k), 2.4, -1), 48);
      hud(expo(400, 95000, lt / D), expo(12, 2200, lt / D));
      const L1 = (p, txt, a, fade, col) => label(p, txt, Math.min(a, fade) / 0.35, col, 62);
      label(B.oven0.position.clone().add(V(0, 4.2, 0)), "BRICK OVENS", Math.min((lt - wb) / 0.35, (ws - 0.15 - lt) / 0.2), "#ff9a6a", 62);
      label(B.scoot0.position.clone().add(V(0, 2.4, 0)), "SCOOTERS", Math.min((lt - ws - 0.1) / 0.35, (wp - 0.15 - lt) / 0.2), "#7ad0ff", 62);
      return R0({ capY: H * 0.8 });
    },
    // 9. Then a golden topping floated by. (low, up at the sky: the shiny pepperoni drifting over; DoughJo looks up)
    golden(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build(all(["stand0", "gran", "stand1", "stand2", "oven0", "oven1", "scoot0", "scoot1", "shop"])); drive(lt + 5); staff(lt, { shoes: "#ffcf2a" });
      G.focus(hp, 16); G.pizzaPose(0, lt * 0.3);
      aim(cam, V(lerp(5.4, 5.0, k), 1.7, lerp(11.5, 10.8, k)), V(lerp(0, 1.4, k), 4.6, 3.4), 50);
      const gp = V(lerp(-9, 2.2, eo(lt / D)), 6.2 + Math.sin(lt * 2.2) * 0.3, 2.8); G.golden.visible = true; G.golden.position.copy(gp); G.golden.lookAt(cam.position); G.golden.rotateY(Math.sin(lt * 2.4) * 0.5);
      hero.pose({ pos: hp, face: -0.35, t: lt, armL: [0.2, 0.1], armR: lt > D - 0.6 ? [2.6, 0.2] : [0.2, 0.1], expr: "wow", nod: -0.35, look: [-0.5, -1] });
      kit.sparkle(gp, lt, 1, 120); hud(expo(1.2e5, 1.6e5, k), 2400);
      return R0({ capY: H * 0.8 });
    },
    // 10. Pizza party! Seven times the coins, for sixty seconds! (he jumps and grabs it: the game's banner, coins pour down)
    party(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build(all(["stand0", "gran", "stand1", "stand2", "oven0", "oven1", "scoot0", "scoot1", "shop"])); drive(lt + 7); staff(lt, { shoes: "#ffcf2a", dance: lt > 0.4, kidExpr: "laugh", granExpr: "laugh" });
      G.focus(V(0, 0, 3), 22); G.pizzaPose(0, lt * 0.3);
      const jump = lt < 0.5 ? Math.sin(clamp(lt / 0.5) * Math.PI) * 2.0 : Math.abs(Math.sin((lt - 0.5) * 7)) * 0.35;
      hero.pose({ pos: hp, face: -0.3, t: lt, jump, armL: [2.8, 0.3], armR: [2.9, 0.3], expr: "laugh" });
      G.golden.visible = lt < 0.28; G.golden.position.copy(hp.clone().add(V(-0.2, 5.6 + jump, 0))); G.golden.scale.setScalar(1 - clamp(lt / 0.28) * 0.8);
      aim(cam, V(lerp(0.4, -0.2, k), lerp(4.2, 5.0, k), lerp(15, 17, k)), V(2.0, 2.6, 3.4), 48); hand(cam, 0.05, lt);
      G.coinP.clear(); rain(lt, lt > 0.3 ? 200 : 0, 14, 16, V(0, 0, 4)); burstCoins(hp.clone().add(V(0, 4, 0)), lt - 0.25, 40, 8, 3); G.coinP.done();
      const m = expo(1.6e5, 2.6e7, lt / D); hud(m, lt > 0.3 ? 16800 : 2400, { bump: Math.max(0, Math.sin(lt * 12)) * 0.3 });
      flash(0.7 * (1 - (lt - 0.25) / 0.25)); banner("PIZZA PARTY!", "Everything earns 7x for 60 seconds", lt - 0.3, H * 0.36, "#ffd23f", D - 0.3 + 0.2, 116);
      return R0({ capY: H * 0.8 });
    },
    // 11. Factories. A pizza tower. A blimp. One trillion coins. (they pop in one by one; the camera rises to the hook's view)
    empire(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      const wf = wordAt(sh, "s9", /^factor/i, 0.1), wt = wordAt(sh, "s9", /^tower/i, 0.35), wb = wordAt(sh, "s9", /^blimp/i, 0.55), wo = wordAt(sh, "s9", /^trillion/i, 0.85);
      const ages = all(["stand0", "gran", "stand1", "stand2", "oven0", "oven1", "scoot0", "scoot1", "shop"]); Object.assign(ages, { fact0: lt - wf + 0.1, stand3: lt - wf - 0.3, stand4: lt - wf - 0.5, truck: lt - wt + 0.6, tower0: lt - wt + 0.1, blimp: lt - wb + 0.1, scoot2: lt - wb, stand5: lt - wb - 0.4, oven2: lt - wo + 0.2 });
      G.build(ages); drive(lt + 12); staff(lt, { shoes: "#ffcf2a" }); const bl = B.blimp, bs = popK(lt - wb + 0.1); bl.position.y += (1 - bs) * 12;
      G.focus(V(0, 0, -4), 36); G.pizzaPose(0, lt * 0.3); hero.pose({ pos: hp, face: -0.3, t: lt, armL: [2.7, 0.4], armR: [2.7, 0.4], expr: "joy", bob: Math.abs(Math.sin(lt * 7)) * 0.2 });
      const c0 = V(9, 9, 34), c1 = V(4, 24, 44); aim(cam, c0.clone().lerp(c1, ease(sm(0.15, 1, lt / D))), V(lerp(2, 0, k), lerp(5, 6.5, k), lerp(-2, -5, k)), lerp(48, 46, k));
      const m = lt < wo ? expo(4e7, 6e11, lt / wo) : expo(9.9e11, 1.002e12, (lt - wo) / (D - wo)); hud(m, expo(3e5, 4e9, k), { bump: lt > wo && lt < wo + 0.3 ? 1 - (lt - wo) / 0.3 : 0 });
      label(B.fact0.position.clone().add(V(0, 13.5, 0)), "DOUGH FACTORY", Math.min((lt - wf) / 0.35, (wt - 0.1 - lt) / 0.2), "#dfe6f0", 58);
      label(B.tower0.position.clone().add(V(0, 35, 0)), "PIZZA TOWER", Math.min((lt - wt - 0.1) / 0.35, (wb - 0.1 - lt) / 0.2), "#7af0e8", 62);
      label(bl.position.clone().add(V(0, 3.4, 0)), "PIZZA BLIMP", Math.min((lt - wb) / 0.35, (wo - 0.3 - lt) / 0.2), "#ffb0c8", 62);
      if (lt > wo - 0.05) { flash(0.5 * (1 - (lt - wo) / 0.3)); banner("1 TRILLION COINS!", "Your pizza empire keeps growing!", lt - wo, H * 0.36, "#ffd23f", 2.4, 96); }
      G.coinP.clear(); if (lt > wo) rain(lt, 90, 24, 30); G.coinP.done();
      return R0({ capY: H * 0.8 });
    },
    // 12. Then he opened the Franchise tab... (the game's Franchise tab slides up over the empire; DoughJo considers it)
    tab(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build(all(EMPIRE1)); drive(lt + 30); staff(lt, { shoes: "#ffcf2a" });
      G.focus(hp, 30); G.pizzaPose(0, lt * 0.3);
      hero.pose({ pos: hp, face: -0.1, t: lt, armL: [0.3, 0.1], armR: [1.5, -0.3], expr: lt > D * 0.5 ? "smug" : "determined", nod: 0.05, look: [0.3, 0.5] });
      aim(cam, hp.clone().add(V(lerp(1.0, 0.7, k), lerp(4.4, 4.2, k), lerp(8.4, 7.4, k))), hp.clone().add(V(-0.6, 2.9, -2)), 50);
      hud(1.004e12, 4.2e9, { stars: 0 }); franchise(lt, 0);
      return R0({ capY: H * 0.44, post: kit.dofTo(hero.headC(), 0.0006, 0.006) });
    },
    // 13-14. and gave it all up. / Every building. Every coin. Gone. (the button; then the whole empire poofs, the counter to 0)
    reset(lt, sh) {
      const cam = use(G), D = sh.dur, pr = 0.45, go = 0.75, e2 = sh.L("s12"); const w1 = wordAt(sh, "s12", /^building/i, 0.2), w2 = wordAt(sh, "s12", /^coin/i, 0.5), w3 = wordAt(sh, "s12", /^gone/i, 0.8);
      const order = [...EMPIRE1].sort((a, b) => B[b].userData.home.z - B[a].userData.home.z), gone = {}; order.forEach((id, i) => (gone[id] = lt - go - i * ((w2 - go) / order.length)));
      G.build(all(EMPIRE1, 9), gone); drive(lt + 32); staff(lt, { kidExpr: "shock", granExpr: "shock" }); G.pizzaPose(0, lt * 0.3);
      G.debrisP.clear(); G.puffP.clear(); order.forEach((id, i) => poof(id, gone[id], i + 1)); G.debrisP.done(); G.puffP.done();
      if (lt < go) { const kk = ease(clamp(lt / go)); aim(cam, hp.clone().add(V(0.7, 4.2, 7.4)), hp.clone().add(V(-0.6, 2.9, -2)), 50); hero.pose({ pos: hp, face: -0.1, t: lt, armR: [lerp(1.5, 1.9, kk), -0.2], armL: [0.3, 0.1], expr: "determined" });
        hud(1.004e12, 4.2e9, { stars: 0 }); franchise(9, lt > pr ? 1 : 0); flash(lt > go - 0.08 ? (lt - go + 0.08) / 0.08 : 0); G.focus(hp, 30); return R0({ capY: H * 0.44 }); }
      const l = lt - go, kz = ease(clamp(l / (D - go)));
      G.focus(V(0, 0, -4), 40); aim(cam, V(lerp(4, 2, kz), lerp(24, 26, kz), lerp(44, 46, kz)), V(0, lerp(6, 3, kz), -5), 46); shake(cam, 0.25 * clamp(1 - l / 1.2), lt);
      hero.pose({ pos: hp, face: 0, t: lt, armL: [0.2, 0.1], armR: [0.2, 0.1], expr: "smile" });
      const m = lt < w2 ? 1.004e12 : lt < w2 + 0.5 ? expo(1.004e12, 1, (lt - w2) / 0.5) : 0; hud(m, lt < w2 ? 4.2e9 : 0, { red: lt > w2, stars: 0 });
      flash(0.8 * (1 - l / 0.2));
      if (lt > w3 - 0.05) label(V(0, 2, 2), "GONE.", (lt - w3) / 0.3, "#ffffff", 150, 0, -80);
      return R0({ capY: H * 0.8 });
    },
    // 15. The chat thought he'd lost it. (three visiting players at the edge of the empty plot; the chat goes wild)
    chat(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build({}); drive(lt); G.pizzaPose(0, lt * 0.3);
      G.focus(V(0, 0, 6), 16);
      const ps = [V(-1.55, 0.3, 8.0), V(0.1, 0.3, 9.6), V(1.75, 0.3, 7.8)];
      chat.forEach((c, i) => c.pose({ pos: ps[i], face: [0.2, 0, -0.2][i], t: lt, expr: ["shock", "worried", "shock"][i], armL: i === 0 ? [2.6, 0.6] : i === 2 ? [1.1, 0.25] : [0.3, 0.1], armR: i === 0 ? [2.6, 0.6] : i === 1 ? [2.2, -0.3] : [1.1, -0.25], bob: i === 0 ? Math.abs(Math.sin(lt * 9)) * 0.12 : 0 }));
      aim(cam, V(lerp(0.3, 0.2, k), lerp(4.2, 4.0, k), lerp(19.5, 18.6, k)), V(0.1, 2.3, 7.6), 44);
      hud(0, null, { stars: 0 });
      const T = [0.05, 0.4, 0.75];
      ["wait WHAT", "NOOOO", "he deleted it??"].forEach((tx, i) => { tag(chat[i], CHAT[i].name, (lt - T[i] + 0.15) / 0.3); bubble(chat[i], tx, (lt - T[i]) / 0.4, 0, i === 1 ? -165 : -290); });
      return R0({ capY: H * 0.8 });
    },
    // 16-17. But he walked away with four stars. / Every star: ten percent more coins. Forever. (the stars; NEW FRANCHISE!)
    stars(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.build({}); drive(lt); G.pizzaPose(0, lt * 0.3);
      G.focus(hp, 14); const fs = wordAt(sh, "s14", /^four/i, 0.6), s15 = sh.L("s15"), fo = wordAt(sh, "s15", /^forever/i, 0.85);
      hero.pose({ pos: hp, face: -0.15, t: lt, armL: lt > fs ? [2.7, 0.35] : [0.3, 0.1], armR: lt > fs ? [2.7, 0.35] : [0.3, 0.1], expr: lt > fs ? "joy" : "smile", jump: lt > fs ? Math.abs(Math.sin((lt - fs) * 6)) * 0.25 : 0 });
      const hc = hero.headTop().add(V(0, 0.9, 0));
      G.stars.forEach((s, i) => { const a0 = clamp((lt - fs + 0.5 - i * 0.12) / 0.6); s.visible = a0 > 0; if (!s.visible) return; const ang = lt * 1.6 + i * TAU / 4, inn = sm(s15 - 0.1, s15 + 0.35, lt), r = 1.15 * (1 - inn), up = lerp(-6, 0, eo(a0)) - inn * 1.4;
        s.position.copy(hc.clone().add(V(Math.cos(ang) * r, up + Math.sin(lt * 3 + i) * 0.15, Math.sin(ang) * r * 0.6))); s.rotation.set(0, lt * 2 + i, 0); s.scale.setScalar(0.3 * eo(a0) * (1 - inn)); s.visible = s.visible && inn < 0.98; });
      aim(cam, hp.clone().add(V(lerp(1.0, 0.6, k), lerp(3.2, 3.4, k), lerp(9.6, 10.4, k))), hp.clone().add(V(-0.3, 3.0, 0)), 46);
      hud(0, null, { stars: lt > fs + 0.4 ? 4 : 0, bump: lt > fs + 0.4 && lt < fs + 0.7 ? 1 : 0 });
      banner("NEW FRANCHISE!", "+4 stars. Everything earns 40% more now.", lt - fs + 0.05, H * 0.25, "#ffd23f", Math.max(1.4, s15 - fs - 0.1), 108);
      // every star: +10%, four of them, forever
      if (lt > s15) kit.draw((g) => { for (let i = 0; i < 4; i++) { const a = clamp((lt - s15 - 0.1 - i * 0.22) / 0.25); if (a <= 0) continue; const x = W / 2 + (i - 1.5) * 220, y = H * 0.24, s = 0.5 + 0.5 * back(a);
          g.save(); g.translate(x, y); g.scale(s, s); starPath(g, 0, 0, 78); g.fillStyle = "#ffd23f"; g.fill(); g.lineWidth = 10; g.strokeStyle = "#2a1812"; g.lineJoin = "round"; g.stroke(); g.restore(); kit.ink(g, "+10%", x, y + 118, 58 * s, "#ffffff", 0, a); }
        if (lt > fo - 0.1) kit.ink(g, "FOREVER", W / 2, H * 0.24 + 250, 120 * (0.7 + 0.3 * back(clamp((lt - fo + 0.1) / 0.3))), "#ffd23f", -0.05, clamp((lt - fo + 0.1) / 0.2)); });
      return R0({ capY: H * 0.8, post: kit.dofTo(hero.headC(), 0.0005, 0.005) });
    },
    // 18-19. Same city, built again... but way faster. / One trillion. Two. Five trillion coins! (the timelapse; a bigger city)
    regrow(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), s17 = sh.L("s17");
      const w1 = wordAt(sh, "s17", /^one/i, 0.1), w2 = wordAt(sh, "s17", /^two/i, 0.4), w5 = wordAt(sh, "s17", /^five/i, 0.7);
      const ages = {}; EMPIRE1.forEach((id, i) => (ages[id] = lt - 0.2 - i * (s17 - 0.6) / EMPIRE1.length)); EMPIRE2.slice(EMPIRE1.length).forEach((id, i) => (ages[id] = lt - s17 - 0.1 - i * (w5 - s17) / (EMPIRE2.length - EMPIRE1.length)));
      G.build(ages); drive(lt * 3 + 40); staff(lt * 2, { shoes: "#ffcf2a" }); G.pizzaPose(0, lt * 2);
      const rk = B.rocket.userData; if (lt > w5) { rk.flame.visible = true; rk.flame.scale.setScalar(0.9 + 0.2 * hsh(Math.floor(lt * 30))); rk.rocket.position.y = 0.6 + Math.pow(lt - w5, 2) * 6; }
      G.focus(V(0, 0, -4), 44);
      hero.pose({ pos: hp, face: -0.2, t: lt, armL: [2.7, 0.4], armR: [2.7, 0.4], expr: "joy", bob: Math.abs(Math.sin(lt * 8)) * 0.2 });
      aim(cam, V(lerp(9, 5, k), lerp(10, 17, k), lerp(36, 52, k)), V(lerp(1, -1, k), lerp(3.5, 9, k), lerp(-4, -8, k)), lerp(48, 50, k));
      const m = lt < s17 ? expo(10, 6e11, lt / s17) : lt < w2 ? expo(1.0e12, 1.9e12, (lt - w1) / (w2 - w1)) : lt < w5 ? expo(2.0e12, 4.9e12, (lt - w2) / (w5 - w2)) : expo(5.0e12, 5.02e12, (lt - w5) / (D - w5));
      hud(Math.max(1, m), expo(10, 7e9, k), { stars: 4, bump: [w1, w2, w5].some((w) => lt > w && lt < w + 0.25) ? 1 : 0 });
      // the old record, passed: a little marker pops when the counter passes a trillion
      if (lt > w1 - 0.05 && lt < w2) label(V(0, 2, 0), "OLD RECORD!", (lt - w1) / 0.3, "#7cf2ff", 84, 0, -360);
      if (lt > w5) { kit.confetti(lt - w5, clamp((lt - w5) * 3)); }
      G.coinP.clear(); if (lt > w5) rain(lt, 120, 26, 34); G.coinP.done();
      return R0({ capY: H * 0.8 });
    },
    // 20-21. And the chat who called him crazy? / They all work for him now. (the three, now in aprons and chef hats at his
    // stands; DoughJo on a pile of pizza boxes with a crown)
    end(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), s19 = sh.L("s19"); G.build(all(EMPIRE2)); B.shop.userData.sign.visible = false; B.blimp.visible = false; drive(lt + 50); staff(lt, { shoes: "#ffcf2a" }); G.pizzaPose(0, lt * 0.3);
      if (lt < s19) {   // the three of them again, where they stood before: the whole empire back behind them
        const ps = [V(-1.7, 0.3, 12.6), V(-0.1, 0.3, 13.8), V(1.6, 0.3, 12.8)]; G.focus(V(0, 0, 4), 30);
        chat.forEach((c, i) => c.pose({ pos: ps[i], face: [0.2, 0, -0.2][i], t: lt, expr: ["shock", "worried", "shock"][i], armL: [0.2, 0.1], armR: i === 1 ? [2.3, -0.3] : [0.2, 0.1], look: [0, 0] }));
        aim(cam, V(lerp(-0.2, -0.1, k), lerp(3.6, 3.4, k), lerp(23.5, 22.6, k)), V(-0.1, lerp(3.4, 3.8, k), 9), 46);
        chat.forEach((c, i) => tag(c, CHAT[i].name, 1));
        bubble(chat[1], "...ok he's a genius", (lt - 0.6) / 0.4, 0, -160);
        hud(5.02e12, 7e9, { stars: 4 });
        return R0({ capY: H * 0.8 });
      }
      const l = lt - s19, kz = ease(clamp(l / (D - s19)));
      // the three of them at three stands, in aprons and chef hats; the boss in front with his crown
      const wk = [B.stand9, B.stand10, B.stand11];
      workers.forEach((c, i) => { const s = wk[i], p = s.localToWorld(V(0.2, 0, -0.45)); p.y = 0.3; c.pose({ pos: p, face: s.rotation.y, t: lt, armL: [1.2 + Math.sin(lt * 6 + i * 2) * 0.4, 0.2], armR: [0.9, 0.1], expr: "grin" }); });
      hero.pose({ pos: V(1.3, 0.3, 11.6), face: -0.25, t: lt, armL: [1.4, -0.9], armR: [1.4, -0.9], expr: "smug", crown: true, hat: false, bob: Math.abs(Math.sin(lt * 4)) * 0.04 });
      G.focus(V(0, 0, 8), 16); aim(cam, V(lerp(1.2, 0.9, kz), lerp(5.8, 6.0, kz), lerp(25.5, 24.6, kz)), V(0.3, 2.6, 7.6), 44);
      workers.forEach((c, i) => tag(c, CHAT[i].name, (l - 0.1 - i * 0.12) / 0.3));
      bubble(workers[0], "best job ever", (l - 0.5) / 0.4, 0, -150);
      label(hero.headTop().add(V(0, 0.2, 0)), "BOSS", (l - 0.25) / 0.35, "#ffd23f", 104, -300, 350);
      hud(5.02e12, 7e9, { stars: 4 });
      return R0({ capY: H * 0.8 });
    },
  };

  // the Franchise tab (pizza-empire.html renderFranchise: the stars, the box, the progress bar, the button)
  function franchise(a, press) {
    kit.draw((g) => { const k = clamp(a / 0.35), y0 = lerp(H, H * 0.53, back(k)), w = W - 80, x0 = 40; if (k <= 0) return;
      g.save(); g.fillStyle = "#2a1812"; g.beginPath(); g.roundRect(x0, y0, w, H * 0.44, 34); g.fill(); g.lineWidth = 8; g.strokeStyle = "#d98b3a"; g.stroke();
      const tabs = ["Build", "Upgrades", "Franchise", "Trophies"], tw = (w - 40) / 4; g.font = "900 42px Nunito"; g.textAlign = "center"; g.textBaseline = "middle";
      tabs.forEach((t, i) => { const sel = i === 2; g.fillStyle = sel ? "#3b2419" : "#1d100c"; g.beginPath(); g.roundRect(x0 + 20 + i * tw + 3, y0 + 20, tw - 6, 78, [18, 18, 0, 0]); g.fill(); g.fillStyle = sel ? "#fff4dc" : "#d2b394"; g.fillText(t, x0 + 20 + i * tw + tw / 2, y0 + 60); });
      const cy = y0 + 98, ch = H * 0.44 - 118; g.fillStyle = "#3b2419"; g.fillRect(x0 + 20, cy, w - 40, ch);
      // the stars and the line under them
      starPath(g, W / 2 - 50, cy + 70, 40); g.fillStyle = "#ffd23f"; g.fill(); g.font = `400 72px ${FONT}`; g.fillStyle = "#ffd23f"; g.fillText("0", W / 2 + 20, cy + 76);
      g.font = "800 40px Nunito"; g.fillStyle = "#d2b394"; g.fillText("Your stars give +0% earnings", W / 2, cy + 140);
      // the box
      const bx = x0 + 44, bw = w - 88, by = cy + 180; g.fillStyle = "#24140e"; g.beginPath(); g.roundRect(bx, by, bw, 420, 22); g.fill();
      g.textAlign = "left"; g.font = "800 42px Nunito"; g.fillStyle = "#fff4dc"; ["Open a new franchise to start over", "with a fresh pizza shop. You keep", "your stars, perks and trophies."].forEach((l, i) => g.fillText(l, bx + 30, by + 46 + i * 50));
      g.font = "900 42px Nunito"; g.fillStyle = "#ffd23f"; ["Every star makes everything", "earn 10% more, forever."].forEach((l, i) => g.fillText(l, bx + 30, by + 210 + i * 50));
      // the button
      const pb = by + 290, bt = "New franchise: +4 stars", glow = 0.5 + 0.5 * Math.sin(a * 8); g.fillStyle = press ? "#c8321e" : "#e8412c"; g.beginPath(); g.roundRect(bx + 28, pb + press * 6, bw - 56, 106, 26); g.fill(); g.lineWidth = 6 + glow * 4; g.strokeStyle = press ? "#ffffff" : `rgba(255,${210 + glow * 40},63,1)`; g.stroke();
      g.textAlign = "center"; g.font = `400 62px ${FONT}`; g.fillStyle = "#ffffff"; g.fillText(bt, W / 2, pb + 58 + press * 6); g.restore();
      // a blocky hand pointing at the button (the player's finger)
      const hx = W / 2 + 230, hy = pb + 110 + (press ? 0 : 40 + Math.sin(a * 6) * 10); g.save(); g.translate(hx, hy); g.rotate(-0.35); g.fillStyle = "#ffd2a0"; g.strokeStyle = "#1d1b1f"; g.lineWidth = 7; g.lineJoin = "round";
      g.beginPath(); g.roundRect(-36, 0, 72, 96, 12); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-14, -58, 30, 66, 10); g.fill(); g.stroke(); g.fillStyle = "#ff8a2a"; g.beginPath(); g.roundRect(-44, 86, 88, 60, 10); g.fill(); g.stroke(); g.restore(); });
  }

  const XF = {};
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { cast.forEach((c) => (c.group.visible = false)); boxes.visible = false; yard.visible = YARD_SHOTS.has(kk); if (B.shop.userData.sign) B.shop.userData.sign.visible = true; G.golden.visible = false; G.golden.scale.setScalar(1); G.stars.forEach((s) => (s.visible = false));
      G.coinP.clear(); G.coinP.done(); G.debrisP.clear(); G.debrisP.done(); G.puffP.clear(); G.puffP.done(); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { cta: { at: (a, b, wt) => ({ freeText: "FROM ONE PIZZA TO AN EMPIRE", chips: [["PIZZA EMPIRE", "#ffd23f"]], tFree: a.t + 0.05, genres: [wt(a, /^pizza/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
