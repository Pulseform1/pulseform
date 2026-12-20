// FULL CART (film id aisle-nine). Cart Rush: Security Showdown (public/games/cart-rush.html) as a low-poly
// (early-2000s console cutscene) action chase through the game's two-floor superstore.
// Cold open: the decisive moment, frozen: Suki's cart is full (13/13), the register is right there, and three guards
// are diving for her (on Hard there are no warnings: one catch and she's out). Rewind. She picks HARD (13-18 items,
// three guards, both floors, "You'll need a clever route"). Walk up, press E, it drops in the cart; the list ticks up.
// A guard spots her ('!'): she sprints (faster than the guards, for about four seconds of stamina), near misses in
// Wonder Toys and at the moving ramp, floor 2. Her sprint runs dry; she ducks behind a sofa and breaks line of sight
// (the guards search). Sprint back, the last item (a Sun Hat): list complete. The clever route: she waits at the top
// of one ramp until all three guards charge up it, then zips down the other one. The register: CHECKOUT COMPLETE.
// A new personal best. And the guards grab carts of their own: rematch.
// The guards are comic and never threatening: empty hands (a light chest radio clipped on, never held), flailing arms,
// belly flops into plush toys. Nothing is taken: every item is paid for at the checkout.
// The world: sets/superstore.js. The low-poly people and the cart: lowpoly.js.
import * as THREE from "three";
import { createSuperstore, at, rampY, RAMPS, K, FH, itemMesh } from "../../sets/superstore.js";
import { makeLowpoly, makeCart } from "./lowpoly.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { V, clamp, lerp, ease, aim, hand, shake, glowTex } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 2.2; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const FONT = "'Luckiest Guy', sans-serif", GF = "Bungee, sans-serif", NAVY = "#141a36", ORANGE = "#ff8a3a", BLUE = "#2443a1";
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const F2 = FH * K;   // floor 2's height in world units
const ramp = (x, z) => V(x * K, rampY(z), z * K);
const mmss = (s, cs = false) => { const m = Math.floor(s / 60), x = Math.floor(s % 60); return String(m).padStart(2, "0") + ":" + String(x).padStart(2, "0") + (cs ? "." + String(Math.floor(s * 100) % 100).padStart(2, "0") : ""); };

// the cast: Suki (a kid with a ponytail) and the three guards on Hard (line 55 `dn.hard.guards: 3`), comic on purpose
const SUKI = { skin: "#f2c49a", shirt: "#ffc93a", pants: "#2fb5a8", shoes: "#ff4d4d", hair: "pony", hairC: "#2a1a14", decal: "stripes", decC: "#ff4d4d", sleeve: "skin" };
const GUARD = [
  { shirt: "#3f62b8", pants: "#24304f", shoes: "#1d1b1f", hat: "guard", hatC: "#283e60", hair: "short", hairC: "#8a8a96", badge: true, radio: true, stache: "big", stacheC: "#9a9aa8", skin: "#ffd9a8" },
  { shirt: "#3f62b8", pants: "#24304f", shoes: "#1d1b1f", hat: "guard", hatC: "#283e60", hair: "short", hairC: "#3a2214", badge: true, radio: true, stache: "big", stacheC: "#c8682a", skin: "#c98a5a", belly: 1.3 },
  { shirt: "#3f62b8", pants: "#24304f", shoes: "#1d1b1f", hat: "guard", hatC: "#283e60", hair: "short", hairC: "#5a3420", badge: true, radio: true, glasses: true, skin: "#f0c090" },
];
const GS = [1.12, 0.94, 1.0], KS = 0.8, CS = 0.8;
// the 13 things on Suki's list (real Cart Rush items, line 55), in the order they go in the cart; the Sun Hat is last
const LIST = [["Red Apples", "fruit", "#ff5a4e"], ["Studio Headphones", "headphones", "#3ec5ff"], ["Oat Cereal", "box", "#ffc93a"], ["Tomato Soup", "can", "#ff5a4e"], ["Rocket Plush", "rocket", "#a86ae8"], ["Rainbow Ball", "ball", "#5ad35a"],
  ["Yellow Duck", "duck", "#ffd23f"], ["Citrus Cleaner", "bottle", "#ffc93a"], ["Pocket Speaker", "speaker", "#ff8fd0"], ["Coral Shirt", "shirt", "#ff7a6a"], ["Wildflower Honey", "jar", "#ff9a3a"], ["Classic Sneakers", "shoe", "#3ec5ff"], ["Sun Hat", "hat", "#ffe08a"]];
// story time on the game's stopwatch (line 47 #stopwatch, mm:ss) at the start of each shot
const CLOCK = { hook: 226.4, collect: 31, montage: 72, spot: 150, sprint: 151.5, miss1: 156, miss2: 163, dry: 178, hide: 181, hat: 192, bait: 204, zip: 213, checkout: 221.6 };
const FINAL = 227.21, PB_OLD = 252.58;

export async function makeShots(renderer, tl) {
  const G = createSuperstore();
  const suki = makeLowpoly(SUKI), guards = GUARD.map((s) => makeLowpoly(s)), cart = makeCart("#ff4d4d"), gCarts = [0, 1, 2].map(() => makeCart("#3a7ad8"));
  const cast = [suki, ...guards]; cast.forEach((c) => { G.scene.add(c.group); c.group.visible = false; });
  [cart, ...gCarts].forEach((c) => { c.group.scale.setScalar(CS); G.scene.add(c.group); c.group.visible = false; });
  const goods = LIST.map(([, ty, c]) => itemMesh(ty, c)); cart.setItems(goods, 0);
  gCarts.forEach((c, i) => c.setItems([itemMesh(["box", "can", "ball"][i], ["#ff8fd0", "#5ad35a", "#ffc93a"][i])], 1));
  // the game's alert '!' over a chasing guard (line 3894: a bar and a ball, colour 0xe66f55, 2.15 up, spinning), bigger
  // and with a dark outline so it reads on a phone
  const exM = new THREE.MeshLambertMaterial({ color: "#ff6a4e", emissive: "#a8301a", emissiveIntensity: 0.35, flatShading: true }), exInk = new THREE.MeshBasicMaterial({ color: "#1d1b1f", side: THREE.BackSide });
  const marks = guards.map(() => { const g = new THREE.Group(); const bar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.18), exM), ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 0), exM); bar.position.y = 0.55; g.add(bar, ball);
    for (const m of [bar, ball]) { const o = new THREE.Mesh(m.geometry, exInk); o.position.copy(m.position); o.scale.setScalar(1.28); g.add(o); } g.visible = false; G.scene.add(g); return g; });
  // flying plush toys (the belly flop in Wonder Toys)
  const plush = [0, 1, 2, 3, 4, 5, 6].map((i) => { const p = itemMesh("plush", ["#ff8fd0", "#ffc93a", "#3ec5ff", "#a86ae8", "#5ad35a", "#ff9a3a", "#ffffff"][i]); p.scale.setScalar(1.6 * K); p.visible = false; G.scene.add(p); return p; });
  // the collect glow (the game highlights an item when you're close and can see it, line 50)
  const glowM = new THREE.SpriteMaterial({ map: glowTex("255,236,150"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const halo = new THREE.Sprite(glowM); halo.visible = false; G.scene.add(halo);
  const flyer = new THREE.Group(); G.scene.add(flyer); flyer.visible = false;
  const kit = makeKit(tl, { G }), { use, wordAt } = kit;
  const S0 = (id) => { const s = tl.shots.find((x) => x.id === id); return s ? s.t0 : 0; };

  // ------------------------------------------------------------------ 2D: the game's HUD as chunky 2000s panels, labels, banners
  const toS = (p) => kit.toScreen(p);
  const GRAD = { dark: ["#3a4686", "#161c48", "#090c24"], navy: ["#2c3670", "#141a3e", "#0a0e28"], white: ["#ffffff", "#f4f7ff", "#d8e0f4"] };
  const pill = (g, x, y, w, h, r, fill, edge, lw = 6) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r);
    const key = fill === "dark" || fill === "navy" || fill === "white" ? fill : null;
    if (key) { const gr = g.createLinearGradient(0, y, 0, y + h); GRAD[key].forEach((c, i) => gr.addColorStop(i / 2, c)); g.fillStyle = gr; } else g.fillStyle = fill;
    g.fill(); g.clip(); g.fillStyle = key === "white" ? "rgba(255,255,255,.5)" : "rgba(255,255,255,.12)"; g.fillRect(x, y, w, h * 0.44); g.restore();
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.lineWidth = edge ? lw + 2 : 5; g.strokeStyle = edge || "#7f8cc8"; g.stroke();
    const i = (edge ? lw + 2 : 5) / 2 + 3; g.beginPath(); g.roundRect(x + i, y + i, w - 2 * i, h - 2 * i, Math.max(2, r - i)); g.lineWidth = 2; g.strokeStyle = key === "white" ? "rgba(120,140,200,.5)" : "rgba(255,255,255,.32)"; g.stroke(); g.restore(); };
  const fitFont = (g, s, maxW, px, weight = "900", fam = "Nunito") => { g.font = `${weight} ${px}px ${fam}`; while (g.measureText(s).width > maxW && px > 18) { px -= 2; g.font = `${weight} ${px}px ${fam}`; } return px; };
  // the timer card (line 47: YOUR TIME, the difficulty badge, the stopwatch, the PB hint) and the shopping list counter
  // (line 47: SHOPPING LIST, ITEMS COLLECTED n/total), top left and top right
  const hud = (o = {}) => kit.draw((g) => { const y = 34, h = 168; g.save(); g.textBaseline = "middle";
    { const x = 34, w = 404; pill(g, x, y, w, h, 26, "white", NAVY, 5);
      g.textAlign = "left"; g.font = "900 26px Nunito"; g.fillStyle = "#6a84a5"; g.fillText("YOUR TIME", x + 26, y + 34);
      pill(g, x + w - 132, y + 14, 110, 42, 14, ORANGE, NAVY, 3); g.textAlign = "center"; g.font = `400 24px ${GF}`; g.fillStyle = "#ffffff"; g.fillText("HARD", x + w - 77, y + 37);
      g.textAlign = "left"; g.font = `400 70px ${GF}`; g.fillStyle = BLUE; g.fillText(mmss(o.time ?? 0, o.cs), x + 22, y + 98);
      g.font = "800 24px Nunito"; g.fillStyle = "#8a98b0"; g.fillText("PB " + mmss(PB_OLD, true), x + 26, y + 146); }
    { const w = 430, x = W - 34 - w, n = o.items ?? 0, pop = o.pop ?? 0, s = 1 + 0.12 * Math.sin(clamp(pop) * Math.PI); pill(g, x, y, w, h, 26, "white", NAVY, 5);
      g.textAlign = "left"; g.font = `400 30px ${GF}`; g.fillStyle = ORANGE; g.fillText("▤ SHOPPING LIST", x + 24, y + 36);
      g.font = "900 24px Nunito"; g.fillStyle = "#6a84a5"; g.fillText("ITEMS COLLECTED", x + 26, y + 74);
      g.save(); g.translate(x + w - 30, y + 116); g.scale(s, s); g.textAlign = "right"; g.font = `400 50px ${GF}`; g.fillStyle = n >= 13 ? "#2fa860" : BLUE; g.fillText(`${n}/13`, 0, 0); g.restore();
      const bw = 200; g.fillStyle = "#dde7f5"; g.beginPath(); g.roundRect(x + 26, y + 128, bw, 16, 8); g.fill(); g.fillStyle = n >= 13 ? "#3ed27a" : ORANGE; g.beginPath(); g.roundRect(x + 26, y + 128, Math.max(16, bw * n / 13), 16, 8); g.fill(); }
    g.restore(); });
  // the security notice (line 3894: SECURITY IS CHASING! Break line of sight. / SECURITY IS SEARCHING. Keep moving quietly.)
  const notice = (kind, a, y = 262) => kit.draw((g) => { if (a <= 0) return; const chase = kind === "chase", s = chase ? "SECURITY IS CHASING! Break line of sight." : "SECURITY IS SEARCHING. Keep moving quietly.";
    g.save(); g.globalAlpha = clamp(a * 4); const sc = 0.8 + 0.2 * back(clamp(a * 3)); g.translate(W / 2, y); g.scale(sc, sc); const px = fitFont(g, s, 800, 36), w = g.measureText(s).width + 130, h = 78;
    pill(g, -w / 2, -h / 2, w, h, 24, chase ? "#ff7a3a" : "#ffe58a", NAVY, 5); g.fillStyle = chase ? "#ffffff" : ORANGE; g.beginPath(); g.arc(-w / 2 + 50, 0, 24, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = NAVY; g.stroke();
    g.fillStyle = chase ? ORANGE : "#ffffff"; g.font = `400 34px ${GF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("!", -w / 2 + 50, 2);
    g.font = `900 ${px}px Nunito`; g.fillStyle = chase ? "#ffffff" : "#6a5a10"; g.textAlign = "left"; g.fillText(s, -w / 2 + 88, 2); g.restore(); });
  // the sprint panel (line 47: SPRINT, the percentage, the stamina bar, the hint: HOLD SHIFT TO RUN / SPRINTING / CATCH YOUR BREATH)
  const sprint = (st, hint, y = 316, a = 1, pulse = 0) => kit.draw((g) => { if (a <= 0) return; const x = 40, w = 470, h = 124, low = hint === "CATCH YOUR BREATH", s = 1 + 0.08 * Math.sin(clamp(pulse) * Math.PI);
    g.save(); g.globalAlpha = clamp(a * 4); g.translate(x + w / 2, y + h / 2); g.scale(s, s); g.translate(-(x + w / 2), -(y + h / 2)); pill(g, x, y, w, h, 24, "white", NAVY, 5); g.textBaseline = "middle";
    g.textAlign = "left"; g.font = `400 32px ${GF}`; g.fillStyle = "#4a6fd0"; g.fillText("SPRINT", x + 24, y + 32); g.textAlign = "right"; g.fillStyle = low ? "#e8742a" : "#4a6fd0"; g.fillText(`${Math.round(st)}%`, x + w - 24, y + 32);
    g.fillStyle = "#dde7f5"; g.beginPath(); g.roundRect(x + 24, y + 58, w - 48, 20, 10); g.fill(); g.fillStyle = low || st < 20 ? "#eda36b" : "#7395ee"; if (st > 0.5) { g.beginPath(); g.roundRect(x + 24, y + 58, Math.max(20, (w - 48) * st / 100), 20, 10); g.fill(); }
    g.textAlign = "left"; g.font = "900 24px Nunito"; g.fillStyle = low ? "#e8742a" : "#8a98b0"; g.fillText(hint, x + 26, y + 102); g.restore(); });
  // the interaction prompt (line 47 / 3894: the E keycap, COLLECT or COMPLETE CHECKOUT, the item's name)
  const prompt = (action, name, a, y = H * 0.6) => kit.draw((g) => { if (a <= 0) return; g.save(); g.globalAlpha = clamp(a * 4); const s = 0.8 + 0.2 * back(clamp(a * 3)); g.translate(W / 2, y); g.scale(s, s);
    g.font = "900 46px Nunito"; const nw = g.measureText(name).width; g.font = `400 26px ${GF}`; const aw = g.measureText(action).width; const w = Math.max(nw, aw) + 170, h = 116;
    pill(g, -w / 2, -h / 2, w, h, 26, "white", NAVY, 5); pill(g, -w / 2 + 22, -36, 76, 72, 14, ORANGE, NAVY, 4); g.fillStyle = "#ffffff"; g.font = `400 44px ${GF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("E", -w / 2 + 60, 3);
    g.textAlign = "left"; g.font = `400 26px ${GF}`; g.fillStyle = ORANGE; g.fillText(action, -w / 2 + 122, -22); g.font = "900 46px Nunito"; g.fillStyle = NAVY; g.fillText(name, -w / 2 + 120, 22); g.restore(); });
  // a toast (line 3894 $n: "<item> added to your cart.", "FLOOR 2 — your map followed you.") and the objective banner
  const toast = (text, a, y = H * 0.7, col = "navy", fg = "#ffffff", edge = "#ffc93a") => kit.draw((g) => { if (a <= 0) return; g.save(); g.globalAlpha = clamp(a * 4); const px = fitFont(g, text, W - 200, 40), w = g.measureText(text).width + 70, h = 80;
    pill(g, W / 2 - w / 2, y - h / 2, w, h, 26, col, edge, 5); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W / 2, y + 2); g.restore(); });
  // a big title with a line under it in a dark pill; full opacity while it holds, gone by dur
  const banner = (title, sub, a, y = H * 0.33, col = "#ffd23f", dur = 2.2, px = 104, font = FONT) => kit.draw((g) => { if (a <= 0 || a > dur) return; const k = clamp(a / 0.16), f = a > dur - 0.1 ? clamp((dur - a) / 0.1) : 1, s = a < 0.16 ? 0.6 + 0.4 * back(k) : 1;
    g.save(); g.globalAlpha = Math.min(k * 2, 1) * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.03); g.font = `400 ${px}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    let fp = px; while (g.measureText(title).width > W - 120 && fp > 40) { fp -= 4; g.font = `400 ${fp}px ${font}`; }
    g.lineWidth = fp * 0.22; g.strokeStyle = NAVY; g.strokeText(title, 0, 0); g.fillStyle = col; g.fillText(title, 0, 0);
    if (sub) { g.rotate(0.03); g.font = "900 42px Nunito"; let sp = 42; while (g.measureText(sub).width > W - 160 && sp > 26) { sp -= 2; g.font = `900 ${sp}px Nunito`; } const w = g.measureText(sub).width + 64, sy = fp * 0.5 + 50;
      pill(g, -w / 2, sy - 36, w, 72, 36, "navy", col, 5); g.fillStyle = "#ffffff"; g.fillText(sub, 0, sy + 2); }
    g.restore(); });
  // an ink label pinned to a 3D point (or a screen point [x, y]), clamped clear of the frame edges
  const label = (p, text, k, col = "#ffffff", px = 72, dx = 0, dy = 0, rot = -0.04) => kit.draw((g) => { if (k <= 0) return; const [x, y] = p.isVector3 ? toS(p) : p, s = 0.6 + 0.4 * eo(k * 3); g.save(); g.font = `400 ${px}px ${FONT}`; const hw = g.measureText(text).width * s / 2 + 44; g.restore();
    kit.ink(g, text, clamp(x + dx, hw, W - hw), y + dy, px * s, col, rot, 1); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  // speed lines streaming past (the sprint)
  const speed = (lt, k = 1, cx = W / 2, cy = H * 0.5) => kit.draw((g) => { if (k <= 0) return; g.save(); g.lineCap = "round"; for (let i = 0; i < 22; i++) { const a = hsh(i) * TAU, u = (lt * 2.2 + hsh(i, 2)) % 1, r0 = 380 + u * 700, r1 = r0 + 120 + 80 * hsh(i, 3);
      g.globalAlpha = Math.sin(u * Math.PI) * 0.55 * k; g.lineWidth = 6 + 6 * hsh(i, 4); g.strokeStyle = "#ffffff"; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); } g.restore(); });
  const R0 = (o = {}) => ({ fx: { grain: 0, vignette: 0.16, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY ?? H * 0.84, exposure: o.exposure });

  // ------------------------------------------------------------------ poses
  const P = (c, o) => c.pose({ expr: "smile", ...o });
  const fwd = (f) => V(Math.sin(f), 0, Math.cos(f));
  // Suki behind her cart (hands on the handle); ride: standing on the cart's back rack, coasting
  const push = (pos, face, t, o = {}) => { const run = !!o.run, ride = !!o.ride, d = ride ? 0.34 : 0.48;
    P(suki, { pos, face, t, scale: KS, run: run && !ride, walk: !run && !ride ? o.walk || 0 : 0, phase: t * (run ? 13 : 8), lockArms: true, armL: [1.35, 0.1], armR: [1.35, 0.1], lean: ride ? 0.1 : run ? 0.26 : 0.1, jump: ride ? 0.2 : 0, legs: ride ? [0.25, -0.2] : undefined, expr: "determined", ...(o.k || {}) });
    cart.pose({ pos: pos.clone().addScaledVector(fwd(face), d), face, t, spin: run || ride ? 16 : o.walk ? 8 : 0, roll: o.roll || 0, tilt: o.tilt || 0 }); };
  const cartAt = (pos, face, o = {}) => cart.pose({ pos, face, t: 0, ...o });
  // the guards: a comic run (arms up, flailing), a dive (flat out, arms forward), a search (head turning)
  const gRun = (i, pos, face, t, o = {}) => P(guards[i], { pos, face, t, scale: GS[i], run: true, phase: t * 12 + i * 2, lockArms: true, armL: [2.3 + Math.sin(t * 15 + i) * 0.45, 0.5], armR: [2.3 + Math.cos(t * 15 + i) * 0.45, 0.5], lean: 0.16, expr: "determined", ...o });
  const gWalk = (i, pos, face, t, o = {}) => P(guards[i], { pos, face, t, scale: GS[i], walk: 0.8, phase: t * 6 + i, expr: "neutral", ...o });
  const gDive = (i, pos, face, t, k, o = {}) => P(guards[i], { pos, face, t, scale: GS[i], lean: lerp(0.3, 1.35, eo(k)), jump: Math.sin(clamp(k) * Math.PI) * 0.6 + 0.1, lockArms: true, armL: [3.05, 0.2], armR: [3.05, 0.2], legs: [0.5, 0.2], expr: "shock", ...o });
  const gStand = (i, pos, face, t, o = {}) => P(guards[i], { pos, face, t, scale: GS[i], expr: "neutral", ...o });
  const mark = (i, k, t) => { if (k <= 0) return; const m = marks[i], s = (0.4 + 0.6 * back(clamp(k * 3))) * 0.9; m.visible = true; m.position.copy(guards[i].headTop()).add(V(0, 0.45, 0)); m.rotation.set(0, t * 2.4, 0); m.scale.setScalar(s); };
  // an item flying from the shelf into the cart (u 0..1)
  const fly = (name, u) => { const it = G.item(name); if (!it || u <= 0 || u >= 1) return; const a = G.itemW(name), b = cart.group.localToWorld(V(0, 1.0, 0.9)); flyer.clear(); const m = itemMesh(it.type, it.color); m.scale.setScalar(1.0 * K); flyer.add(m); flyer.visible = true;
    flyer.position.copy(a.clone().lerp(b, eo(u)).add(V(0, Math.sin(u * Math.PI) * 0.7, 0))); flyer.rotation.set(u * 3, u * 6, 0); G.hideItem(name); };
  const glowAt = (name, lt, k = 1) => { if (k <= 0) return; halo.visible = true; halo.position.copy(G.itemW(name)).add(V(0, 0.3, 0.25)); halo.scale.setScalar((1.8 + 0.25 * Math.sin(lt * 9)) * k); };
  // the full cart's contents shown so far
  const fill = (n) => cart.setItems(goods, n);
  // an item beat: Suki stands beside the shelf, turned three-quarters to the camera, cart in front; the item on the shelf
  // behind her shoulder; sd = which side of the item she stands on (+1: +x). walk: how far she still has to roll in (0..1)
  const beat = (name, sd, t, o = {}) => { const it = G.item(name), b0 = at(it.x, it.z, it.floor), sp = b0.clone().add(V(sd * (1.7 + (o.walk || 0) * 4), 0, 2.1)), face = -sd * (Math.PI / 2 - 0.4);
    push(sp, face, t, { walk: o.walk > 0 ? 1 : 0, k: { look: [-sd * 0.5, -0.2], ...(o.k || {}) } });
    return { b0, sp, cam: (cam, k = 0, fov = 44) => aim(cam, b0.clone().add(V(-sd * lerp(1.0, 0.7, k), 3.0, lerp(8.6, 8.0, k))), b0.clone().add(V(sd * 1.25, 1.35, 1.9)), fov) }; };

  // ------------------------------------------------------------------ the checkout run (used by the hook, frozen, and by the climax)
  // Suki comes off ramp-right and runs for lane 5 (x 20, one of the six checkouts, line 55); the guards chase; the tall one dives.
  const SA = V(6 * K, 0, 16 * K), SB = V(19.4 * K, 0, 29.6 * K), runF = yawTo(SA, SB), DIR = SB.clone().sub(SA).normalize();
  const chkCam = (cam, k, o = {}) => aim(cam, SB.clone().addScaledVector(DIR, (o.d ?? 5.4) * K).add(V(0, o.y ?? 2.3, 0)), SB.clone().addScaledVector(DIR, (o.l ?? -3.2) * K).add(V(0, o.ly ?? 1.5, 0)), o.fov ?? 42);
  const chk = (u, t, o = {}) => {
    const p = SA.clone().lerp(SB, clamp(u)); push(p, runF + (o.turn || 0), t, { run: u < 1, k: { expr: o.sexpr || "determined", look: [0, 0] } }); fill(13);
    const gp = (d, side) => SA.clone().lerp(SB, clamp(u - d)).add(V(Math.cos(runF) * side, 0, -Math.sin(runF) * side));
    const dk = clamp((u - 0.72) / 0.3);
    if (dk > 0) gDive(0, gp(o.gd ?? (0.17 - dk * 0.11), o.gs ?? -0.25).add(V(0, o.gy || 0, 0)), runF + (o.gf || 0), t, dk, o.gl ? { lean: o.gl, expr: "shock" } : {}); else gRun(0, gp(0.17, -0.25), runF, t);
    gRun(1, gp(0.27, 1.6), runF + 0.1, t, { expr: "shock" }); gRun(2, gp(0.34, -1.9), runF - 0.1, t, { expr: "determined" });
    [0, 1, 2].forEach((i) => mark(i, 1, t));
  };

  // the hook's frozen frame: low, just in front of Suki and to her right, the diver flying in behind her
  const HU = 0.965, PERP = V(DIR.z, 0, -DIR.x);
  const hookCam = (cam, k, u = HU) => { const p = SA.clone().lerp(SB, u); aim(cam, p.clone().addScaledVector(DIR, lerp(6.4, 5.9, k)).addScaledVector(PERP, lerp(5.2, 4.8, k)).add(V(0, 1.5, 0)), p.clone().addScaledVector(DIR, -0.9).addScaledVector(PERP, 0.5).add(V(0, 2.3, 0)), 48); };

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. Thirteen items. Three guards. One catch, and she's out. (the frozen climax: the full cart, the register, the dive)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), w3 = wordAt(sh, "h1", /^three/i, 0.3) - 0.1, w1 = wordAt(sh, "h1", /^one/i, 0.6) - 0.1;
      G.focus(SB, 22); chk(HU, 0.6, { sexpr: "determined", gd: 0.2, gy: 0.7, gf: -0.45, gl: 0.9 }); hookCam(cam, k);
      hud({ time: CLOCK.hook, items: 13 }); notice("chase", 1);
      if (lt < w3) label([W / 2, H * 0.29], "13/13 ITEMS", (lt - 0.05) / 0.25, "#5cf28a", 104);
      if (lt > w3 && lt < w1 - 0.05) label([W / 2, H * 0.29], "3 GUARDS", (lt - w3) / 0.25, "#ff8a5a", 110);
      if (lt > w1) banner("ONE CATCH = OUT", "Hard mode. No warnings.", lt - w1, H * 0.29, "#ffd23f", D - w1 + 0.3, 96);
      flash(0.4 * (1 - lt / 0.18));
      return R0({ capY: H * 0.84 });
    },
    // 2. Let's back up. This is Cart Rush: Security Showdown. (a quick rewind; the entrance; the title)
    intro(lt, sh) {
      const cam = use(G), D = sh.dur, REW = Math.min(0.75, wordAt(sh, "s1", /^this/i, 0.3) - 0.1);
      if (lt < REW) { const u = lt / REW, uu = lerp(HU, 0.3, eo(u)); G.focus(SB, 26); chk(uu, 0.6 - lt * 3);
        hookCam(cam, 1, lerp(HU, 0.5, eo(u))); hud({ time: lerp(CLOCK.hook, 2, eo(u)), items: Math.round(lerp(13, 0, eo(u))) });
        kit.draw((g) => { g.save(); g.fillStyle = "rgba(20,24,60,.18)"; g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { const y = ((lt * 2400 + i * 330) % (H + 200)) - 100; g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(0, y, W, 10 + (i % 3) * 6); } g.restore(); });
        kit.draw((g) => { g.save(); g.translate(W / 2, H * 0.4); g.fillStyle = "#ffffff"; g.strokeStyle = NAVY; g.lineWidth = 14; g.lineJoin = "round"; for (const dx of [-60, 30]) { g.beginPath(); g.moveTo(dx + 60, -60); g.lineTo(dx - 20, 0); g.lineTo(dx + 60, 60); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
        return R0({ capY: H * 0.84 }); }
      const l = lt - REW, k = ease(clamp(l / (D - REW))); G.focus(at(0, 28), 20);
      // the entrance: Suki and her empty cart, facing into the store; the car park and the sky behind her
      push(at(0, 31.2), Math.PI, lt, { k: { expr: "grin", look: [0, 0.2] } }); fill(0);
      aim(cam, at(lerp(0.9, 0.5, k), lerp(25.6, 26.4, k), 0, 2.2), at(0, 31, 0, 1.9), 44);
      const tt = clamp(l / 0.3); if (tt > 0) kit.draw((g) => { const s = 0.6 + 0.4 * back(tt); g.save(); g.translate(W / 2, H * 0.2); g.scale(s, s); g.rotate(-0.04); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        g.font = `400 168px ${GF}`; g.lineWidth = 36; g.strokeStyle = NAVY; g.strokeText("CART", 0, -96); g.strokeText("RUSH", 0, 72); g.fillStyle = "#ffffff"; g.fillText("CART", 0, -96); g.fillStyle = ORANGE; g.fillText("RUSH", 0, 72); g.restore(); });
      const tg = clamp((l - 0.35) / 0.25); if (tg > 0) kit.draw((g) => { g.save(); g.globalAlpha = clamp(tg * 3); g.font = `400 46px ${GF}`; const s = "SECURITY SHOWDOWN", w = g.measureText(s).width + 70; pill(g, W / 2 - w / 2, H * 0.2 + 178, w, 84, 30, "navy", ORANGE, 6); g.fillStyle = "#ffd23f"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, W / 2, H * 0.2 + 222); g.restore(); });
      return R0({ capY: H * 0.84 });
    },
    // 3. A giant two-floor superstore. Find your list, dodge security, then race to checkout. (four quick cuts)
    store(lt, sh) {
      const cam = use(G), D = sh.dur, wf = wordAt(sh, "s2", /^find/i, 0.35) - 0.08, wd = wordAt(sh, "s2", /^dodge/i, 0.6) - 0.08, wc = wordAt(sh, "s2", /^race/i, 0.8) - 0.08;
      if (lt < wf) { const k = ease(clamp(lt / wf)); G.focus(V(0, 6, 0), 70);
        // the dollhouse: the whole store from outside the open front, both floors, the two ramps in the middle
        gWalk(0, at(-22, -4), Math.PI / 2, lt); gWalk(1, at(26, 4, 1), -Math.PI / 2, lt); gWalk(2, at(30, -4), -Math.PI / 2, lt);
        push(at(lerp(-1, -2.5, k), 22), Math.PI + 0.3, lt, { walk: 1 }); fill(0);
        // a crane: from Suki at the front, up and back over the open front to the whole store
        const c = ease(clamp(lt / (wf * 0.85))), sp = at(lerp(-1, -2.5, k), 22), t1 = wf * 0.62;
        G.roof.visible = c < 0.25; aim(cam, sp.clone().add(V(1.2, 2.0, 5.5)).lerp(V(4, 48, 114), c), sp.clone().add(V(0, 1.3, 0)).lerp(V(0, 2, 4), c), lerp(46, 40, c));
        label([W * 0.3, H * 0.6], "FLOOR 2", (lt - t1) / 0.2, "#3ec5ff", 76); label([W * 0.5, H * 0.4], "FLOOR 1", (lt - t1 - 0.12) / 0.2, "#ffc93a", 76);
        banner("2 FLOORS · 120+ ITEMS", null, lt - 0.05, H * 0.24, "#ffffff", wf + 0.5, 84, GF);
        return R0({ capY: H * 0.84 }); }
      if (lt < wd) { const l = lt - wf, k = ease(clamp(l / (wd - wf))); G.focus(at(-34, -22), 16);
        // the list: Suki reads it in Fresh Market (the game's shopping panel, a fresh list every run)
        push(at(-34, -17), Math.PI, lt, { k: { expr: "smile", look: [0.3, -0.4] } }); fill(0);
        aim(cam, at(lerp(-31.5, -32, k), -13.2, 0, 2.3), at(-34, -18, 0, 1.4), 44);
        kit.draw((g) => { const a = clamp(l / 0.2), s = 0.7 + 0.3 * back(a); if (a <= 0) return; const w = 620, h = 600, x0 = W / 2, y0 = H * 0.33; g.save(); g.translate(x0, y0); g.scale(s, s); g.globalAlpha = clamp(a * 3);
          pill(g, -w / 2, -h / 2, w, h, 30, "white", NAVY, 6); g.textBaseline = "middle"; g.textAlign = "left"; g.font = `400 38px ${GF}`; g.fillStyle = ORANGE; g.fillText("▤ SHOPPING LIST", -w / 2 + 34, -h / 2 + 50);
          g.font = "900 26px Nunito"; g.fillStyle = "#6a84a5"; g.fillText("ITEMS COLLECTED: 0/13", -w / 2 + 36, -h / 2 + 96);
          LIST.slice(0, 7).forEach(([n], i) => { const yy = -h / 2 + 150 + i * 58; g.strokeStyle = "#9aa8c4"; g.lineWidth = 4; g.strokeRect(-w / 2 + 38, yy - 16, 32, 32); g.font = "900 38px Nunito"; g.fillStyle = NAVY; g.fillText(n, -w / 2 + 90, yy + 2); });
          g.font = "900 30px Nunito"; g.fillStyle = "#8a98b0"; g.fillText("+ 6 more...", -w / 2 + 90, -h / 2 + 150 + 7 * 58); g.restore(); });
        return R0({ capY: H * 0.84 }); }
      if (lt < wc) { const l = lt - wd, k = ease(clamp(l / (wc - wd))); G.focus(at(0, -4), 16);
        // security: three guards on patrol down the main aisle, in step (one very impatient security team)
        for (let i = 0; i < 3; i++) gWalk(i, at(lerp(17, 15, k) + i * 2.2, -4 + (i - 1) * 1.5), -Math.PI / 2 + 0.25, lt, { expr: ["determined", "smug", "neutral"][i], look: [0.4, 0] });
        aim(cam, at(lerp(9.6, 10.2, k), -1.6, 0, 2.5), at(17.5, -4.5, 0, 1.9), 46);
        label([W / 2, H * 0.3], "SECURITY", l / 0.25, "#ff8a5a", 128);
        return R0({ capY: H * 0.84 }); }
      { const l = lt - wc, k = ease(clamp(l / (D - wc))); G.focus(SB, 14);
        // the registers: six lanes at the front (line 55); Suki rolls up to lane 5
        push(SA.clone().lerp(SB, lerp(0.55, 0.8, k)), runF, lt, { walk: 1, k: { expr: "grin" } }); fill(0);
        chkCam(cam, k, { d: 5.4, l: lerp(-2, -1, k), y: 2.6, fov: 46 });
        label([W / 2, H * 0.3], "CHECKOUT", l / 0.25, "#5cf28a", 128);
        return R0({ capY: H * 0.84 }); }
    },
    // 4. Suki picks Hard. Thirteen items. Three guards. Both floors. (the game's difficulty cards, line 46)
    hard(lt, sh) {
      const cam = use(G), D = sh.dur, wh = wordAt(sh, "s3", /^hard/i, 0.25) - 0.05, wt = [wordAt(sh, "s3", /^thirteen/i, 0.45), wordAt(sh, "s3", /^three/i, 0.65), wordAt(sh, "s3", /^both/i, 0.85)].map((x) => x - 0.08);
      G.focus(at(0, 28), 18); push(at(0, 30.4), Math.PI - 0.15, lt, { k: { expr: lt > wh ? "determined" : "smile", look: [0.2, 0.5] } }); fill(0);
      aim(cam, at(-1.4, 25.2, 0, 3.4), at(0, 30.5, 0, 2.0), 44);
      const CARDS = [["01 / THE QUICK TRIP", "EASY", "5–7", "One guard. Ground floor only.", "#5ad35a"], ["02 / A PROPER SHOP", "MEDIUM", "8–12", "Two guards. More departments.", "#3ec5ff"],
        ["03 / THE BIG HAUL", "HARD", "13–18", "Three guards. Both floors. You'll need a clever route.", ORANGE], ["04 / ABSOLUTE CHAOS", "INSANE", "19–25", "Three highly alert guards.", "#ff4d6d"]];
      const pick = clamp((lt - wh) / 0.35);
      kit.draw((g) => { const a = clamp(lt / 0.2); if (a <= 0) return; g.save(); g.globalAlpha = clamp(a * 3); g.textBaseline = "middle";
        g.textAlign = "center"; g.font = `400 54px ${GF}`; g.lineWidth = 14; g.strokeStyle = NAVY; g.lineJoin = "round"; g.strokeText("HOW BIG IS YOUR LIST?", W / 2, 170); g.fillStyle = "#ffffff"; g.fillText("HOW BIG IS YOUR LIST?", W / 2, 170);
        CARDS.forEach(([eb, nm, n, txt, col], i) => { const hard = i === 2, cw = 470, ch = 300, gx = 50 + (i % 2) * (cw + 40), gy = 250 + Math.floor(i / 2) * (ch + 30);
          let x = gx, y = gy, w = cw, h = ch, al = 1;
          if (hard) { const e = eo(pick); x = lerp(gx, 70, e); y = lerp(gy, 260, e); w = lerp(cw, W - 140, e); h = lerp(ch, 610, e); } else al = 1 - eo(pick);
          if (al <= 0.01) return; g.save(); g.globalAlpha = clamp(a * 3) * al; pill(g, x, y, w, h, 28, "white", hard && pick > 0 ? col : NAVY, hard && pick > 0 ? 9 : 5);
          const sc = Math.min(w / cw, h / ch, 1.75); g.translate(x, y); g.scale(sc, sc); g.textAlign = "left";
          g.font = "900 24px Nunito"; g.fillStyle = "#8a98b0"; g.fillText(eb, 26, 40); g.font = `400 60px ${GF}`; g.fillStyle = col; g.fillText(nm, 24, 100);
          g.font = `400 52px ${GF}`; g.fillStyle = NAVY; g.fillText(n, 26, 172); const nw = g.measureText(n).width; g.font = "900 26px Nunito"; g.fillStyle = "#6a84a5"; g.fillText("ITEMS", 42 + nw, 178);
          g.font = "800 24px Nunito"; g.fillStyle = "#4c6287"; const words = txt.split(" "); let line = "", ly = 226; for (const wd of words) { const tst = line ? line + " " + wd : wd; if (g.measureText(tst).width > 420) { g.fillText(line, 26, ly); line = wd; ly += 30; } else line = tst; } g.fillText(line, 26, ly); g.restore(); });
        g.restore(); });
      // a chip per fact, in a row along the bottom of the HARD card
      const CH = [["13 ITEMS", "#ffd23f"], ["3 GUARDS", "#ff8a5a"], ["BOTH FLOORS", "#3ec5ff"]];
      kit.draw((g) => { CH.forEach(([s, c], i) => { const a = clamp((lt - wt[i]) / 0.2); if (a <= 0) return; g.save(); g.font = `400 34px ${GF}`; const w = g.measureText(s).width + 44, x = [235, 520, 820][i], y = 810, sc = 0.6 + 0.4 * back(a);
        g.translate(x, y); g.scale(sc, sc); g.globalAlpha = clamp(a * 3); pill(g, -w / 2, -34, w, 68, 22, "navy", c, 5); g.fillStyle = c; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, 0, 3); g.restore(); }); });
      return R0({ capY: H * 0.86 });
    },
    // 5. Get close, press E, and it drops into your cart. (Fresh Market: the highlight, the prompt, the toss, the toast)
    collect(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), we = wordAt(sh, "s4", /^press/i, 0.35) - 0.1, wd = wordAt(sh, "s4", /^drops/i, 0.7) - 0.15;
      const go = clamp(lt / Math.max(0.3, we - 0.15)), u = clamp((lt - wd) / 0.55);
      const bt = beat("Red Apples", 1, lt, { walk: 1 - eo(go), k: { expr: u >= 1 ? "grin" : "smile", ...(lt > we && lt < wd + 0.3 ? { armL: [2.3, 0.5] } : {}) } }); G.focus(bt.b0, 12);
      fill(u >= 1 ? 1 : 0); if (u <= 0) glowAt("Red Apples", lt, clamp((lt - 0.2) / 0.3)); fly("Red Apples", u); if (u >= 1) G.hideItem("Red Apples");
      bt.cam(cam, k);
      hud({ time: CLOCK.collect + lt, items: u >= 1 ? 1 : 0, pop: (lt - wd - 0.55) / 0.3 });
      if (lt > we - 0.15 && u < 1) prompt("COLLECT", "Red Apples", (lt - we + 0.15) / 0.25, H * 0.64);
      if (u >= 1) toast("Red Apples added to your cart.", (lt - wd - 0.55) / 0.25, H * 0.64);
      return R0({ capY: H * 0.84 });
    },
    // 6. Headphones. A rocket plush. A yellow duck. Nine down! (fast cuts, the counter ticks up)
    montage(lt, sh) {
      const cam = use(G), D = sh.dur, cuts = [0, wordAt(sh, "s5", /^rocket/i, 0.25) - 0.18, wordAt(sh, "s5", /^yellow/i, 0.5) - 0.18, wordAt(sh, "s5", /^nine/i, 0.75) - 0.12], ci = cuts.filter((c) => lt >= c).length - 1, l = lt - cuts[ci], dl = (cuts[ci + 1] ?? D) - cuts[ci];
      const time = CLOCK.montage + [0, 26, 47, 64][ci] + l;
      if (ci < 3) {
        const [nm, cnt, cols] = [["Studio Headphones", 4, 3], ["Rocket Plush", 6, 5], ["Yellow Duck", 8, 7]][ci], sd = ci === 1 ? -1 : 1;
        const bt = beat(nm, sd, lt, { k: { expr: "grin", ...(l < 0.3 ? { armL: [2.3, 0.5], armR: [2.3, 0.5] } : {}) } }); G.focus(bt.b0, 12); fill(cols);
        const u = clamp((l - 0.05) / 0.4); fly(nm, u); if (u >= 1) G.hideItem(nm); else if (u <= 0) glowAt(nm, lt, 1);
        bt.cam(cam, l / dl, 42);
        hud({ time, items: u >= 1 ? cnt : cnt - 1, pop: (l - 0.45) / 0.3 });
        label([W / 2, H * 0.32], ["HEADPHONES!", "ROCKET PLUSH!", "YELLOW DUCK!"][ci], (l - 0.02) / 0.2, ["#3ec5ff", "#c77dff", "#ffd23f"][ci], 96);
        return R0({ capY: H * 0.84 }); }
      // nine down: Suki pushes the cart, piled up, down the main aisle
      { const k = ease(clamp(l / dl)), p = at(lerp(-18, -22, k), -4); G.focus(p, 14); push(p, -Math.PI / 2 + 0.15, lt, { walk: 1, k: { expr: "laugh" } }); fill(9);
        aim(cam, p.clone().add(V(lerp(-6.2, -5.6, k), 2.0, 3.4)), p.clone().add(V(0.6, 1.0, 0)), 44);
        hud({ time, items: 9, pop: l / 0.3 }); label([W / 2, H * 0.32], "9/13!", l / 0.2, "#5cf28a", 150);
        return R0({ capY: H * 0.84 }); }
    },
    // 7. Then a guard spots her. (the tall guard turns: the game's '!' pops; Suki's face; SECURITY IS CHASING!)
    spot(lt, sh) {
      const cam = use(G), D = sh.dur, cut = D * 0.52; G.focus(at(24, -14), 14);
      const gp = at(26, -12), sp = at(20.5, -11.4);
      if (lt < cut) { const turn = sm(0.05, 0.3, lt);
        gStand(0, gp, lerp(Math.PI * 0.85, -Math.PI / 2 - 0.25, turn), lt, { expr: turn > 0.6 ? "shock" : "neutral", jump: lt > 0.3 && lt < 0.5 ? Math.sin((lt - 0.3) / 0.2 * Math.PI) * 0.25 : 0, armL: turn > 0.6 ? [0.6, 0.7] : [0.1, 0.05], armR: turn > 0.6 ? [0.6, 0.7] : [0.1, 0.05] });
        mark(0, (lt - 0.32) / 0.3, lt); push(sp, Math.PI / 2 + 0.6, lt, { k: { expr: "smile" } }); fill(9);
        aim(cam, gp.clone().add(V(-3.8, 2.6, 5.4)), gp.clone().add(V(0, 2.6, 0)), 40); shake(cam, 0.05 * clamp(1 - Math.abs(lt - 0.45) / 0.2), lt);
        hud({ time: CLOCK.spot + lt, items: 9 });
        return R0({ capY: H * 0.84 }); }
      { const l = lt - cut; push(sp, Math.PI / 2 + 0.6 - sm(0, 0.25, l) * 0.9, lt, { k: { expr: "shock", look: [0.5, 0], jump: l < 0.18 ? Math.sin(l / 0.18 * Math.PI) * 0.2 : 0 } }); fill(9);
        gStand(0, gp, -Math.PI / 2 - 0.25, lt, { expr: "determined", armL: [0.6, 0.7], armR: [0.6, 0.7] }); mark(0, 1, lt);
        aim(cam, sp.clone().add(V(3.6, 1.9, 2.6)), sp.clone().add(V(-0.2, 1.4, 0)), 40);
        hud({ time: CLOCK.spot + lt, items: 9 }); notice("chase", l / 0.2);
        label(suki.headTop(), "UH-OH", (l - 0.1) / 0.2, "#ffd23f", 92, -180, -60);
        return R0({ capY: H * 0.84 }); }
    },
    // 8. Hold Shift to sprint! Faster than security... for about four seconds. (the main aisle; the stamina drains)
    sprint(lt, sh) {
      const cam = use(G), D = sh.dur, k = lt / D, wf = wordAt(sh, "s7", /^faster/i, 0.4) - 0.08, w4 = wordAt(sh, "s7", /^four/i, 0.8) - 0.08;
      const x = lerp(38, 20, k), p = at(x, -4); G.focus(p, 18);
      push(p, -Math.PI / 2, lt, { run: true, k: { expr: lt > wf ? "grin" : "determined" } }); fill(9);
      const gap = lerp(4.5, 8.5, sm(0.1, 1, k)); gRun(0, at(x + gap, -4.4), -Math.PI / 2, lt); gRun(1, at(x + gap + 3.2, -2.6), -Math.PI / 2, lt, { expr: "shock" }); gRun(2, at(x + gap + 5.5, -5.6), -Math.PI / 2, lt);
      [0, 1, 2].forEach((i) => mark(i, 1, lt));
      aim(cam, p.clone().add(V(-7.4, 2.4, 2.2)), p.clone().add(V(2.4, 2.25, -0.2)), 44); hand(cam, 0.05, lt * 3);
      const st = lerp(100, 62, clamp(lt / D));
      hud({ time: CLOCK.sprint + lt, items: 9 }); notice("chase", 1); speed(lt, 0.8, W * 0.55, H * 0.48);
      sprint(st, "SPRINTING", 316, 1, (lt - w4) / 0.35);
      if (lt > wf - 0.05 && lt < w4 - 0.1) label([W / 2, H * 0.262], "FASTER THAN SECURITY", (lt - wf + 0.05) / 0.25, "#5cf28a", 78);
      if (lt > w4) label([W / 2, H * 0.262], "...FOR ABOUT 4 SECONDS", (lt - w4) / 0.25, "#ffd23f", 74);
      return R0({ capY: H * 0.84 });
    },
    // 9. Near miss in Wonder Toys! (the round guard jumps out, she swerves, he belly flops into the plush display)
    miss1(lt, sh) {
      const cam = use(G), D = sh.dur, k = lt / D; G.focus(at(30, -12), 14);
      const rd = at(31, -15), dk = clamp((k - 0.18) / 0.42), brake = Math.sin(clamp((k - 0.2) / 0.45) * Math.PI);
      // Suki runs at the camera (-x), brakes hard as the round guard flies across in front of her, then goes again
      const sx = lerp(35, 29.9, k - brake * 0.1), sp = at(sx, -10.4);
      push(sp, -Math.PI / 2 + brake * 0.25, lt, { run: true, k: { expr: brake > 0.3 ? "shock" : "determined", lean: 0.26 - brake * 0.45 } }); fill(9);
      // he launches from the aisle side (+z), sails over her path and belly flops onto the plush display
      const g0 = at(lerp(30.6, 30.0, eo(dk)), lerp(-8.8, -12.0, eo(dk)));
      if (dk <= 0) gRun(1, at(30.6, -8.8 + Math.sin(lt * 3) * 0.15), Math.PI - 0.1, lt, { run: false, expr: "determined", armL: [1.2, 0.5], armR: [1.2, 0.5], lean: 0.3 });
      else gDive(1, g0, Math.PI - 0.1, lt, dk, { expr: dk > 0.8 ? "sad" : "shock" });
      mark(1, 1, lt);
      const pk = clamp((dk - 0.85) / 0.15 + (k - 0.6 - 0.42 * 0.85 + 0.42 * 0.85) * 0) * 0 + clamp((k - (0.18 + 0.42 * 0.88)) / 0.4);
      if (pk > 0) plush.forEach((p, i) => { const a = i / 7 * TAU + 0.4, v = 1.0 + hsh(i) * 1.2; p.visible = true; p.position.copy(rd).add(V(Math.cos(a) * v * pk * K, 2.0 + 5.0 * pk - 6.5 * pk * pk + hsh(i, 1), Math.sin(a) * v * pk * K)); p.rotation.set(pk * 6 + i, pk * 4, 0); });
      aim(cam, at(lerp(23.4, 23.8, k), -11.9, 0, 1.0), at(31, lerp(-12.4, -11.5, sm(0.55, 1, k)), 0, 2.0), 60);
      hud({ time: CLOCK.miss1 + lt, items: 9 }); sprint(lerp(62, 40, k), "SPRINTING");
      if (k > 0.45) label([W / 2, H * 0.33], "NEAR MISS!", (k - 0.45) * D / 0.2, "#ffd23f", 132);
      return R0({ capY: H * 0.84 });
    },
    // 10. Up the moving ramp! Floor two! (a guard grabs at thin air at the bottom; the top; the game's floor toast)
    miss2(lt, sh) {
      const cam = use(G), D = sh.dur, wf = wordAt(sh, "s9", /^floor/i, 0.55) - 0.1, rx = RAMPS.L;
      if (lt < wf) { const k = lt / wf, z = lerp(18.5, 12.5, k), p = ramp(rx, z); G.focus(ramp(rx, 12), 14);
        push(p, Math.PI, lt, { run: true, k: { expr: "determined" } }); fill(9);
        const gk = clamp(k / 0.75), gp = at(lerp(-10.5, -6.8, eo(gk)), lerp(17.5, 16.2, gk));
        P(guards[2], { pos: gp, face: Math.PI / 2 - 0.3 + gk * 0.6, t: lt, scale: GS[2], lean: lerp(0.2, 0.7, gk), lockArms: true, armL: [lerp(1.6, 2.6, gk), 0.3], armR: [lerp(1.6, 2.4, gk), -0.2], run: gk < 1, expr: gk > 0.7 ? "shock" : "determined", roll: gk > 0.8 ? (gk - 0.8) * 1.5 : 0 });
        mark(2, 1, lt);
        aim(cam, at(-0.6, 24.5, 0, 1.4), at(-5.0, 15.4, 0, 2.7), 50);
        hud({ time: CLOCK.miss2 + lt, items: 9 }); sprint(lerp(40, 22, k), "SPRINTING");
        if (k > 0.55) label([W / 2, H * 0.32], "MISSED!", (lt - wf * 0.55) / 0.2, "#ff8a5a", 120);
        return R0({ capY: H * 0.84 }); }
      { const l = lt - wf, k = ease(clamp(l / (D - wf))), p = at(rx, lerp(-15, -18.5, k), 1); G.focus(p, 14);
        push(p, Math.PI + 0.25, lt, { run: true, k: { expr: "grin" } }); fill(9);
        aim(cam, at(rx - 1.6, -25.0, 1, 1.6), at(rx - 0.2, -16.0, 1, 2.3), 46);
        hud({ time: CLOCK.miss2 + lt + 3, items: 9 }); sprint(lerp(22, 14, k), "SPRINTING");
        toast("FLOOR 2 — your map followed you.", l / 0.2, H * 0.415); label([W / 2, H * 0.31], "FLOOR 2!", l / 0.2, "#3ec5ff", 130);
        return R0({ capY: H * 0.84 }); }
    },
    // 11. Then her sprint runs out. (Living Studio: 0%, CATCH YOUR BREATH; the guards come up behind)
    dry(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), p = at(-24.5, -18.5, 1); G.focus(p, 14);
      const st = Math.max(0, lerp(14, -10, clamp(lt / 0.5)));
      push(p, -Math.PI / 2 - 0.4, lt, { walk: lt < 0.4 ? 0.6 : 0, k: { expr: st > 0 ? "determined" : "worried", lean: 0.3, nod: 0.2, bob: Math.abs(Math.sin(lt * 9)) * 0.03 } }); fill(9);
      gRun(0, at(lerp(-13.5, -15.5, k), -17.0, 1), -Math.PI / 2, lt); gRun(1, at(lerp(-11.5, -13.5, k), -20.5, 1), -Math.PI / 2 - 0.2, lt, { expr: "shock" });
      [0, 1].forEach((i) => mark(i, 1, lt));
      aim(cam, p.clone().add(V(-5.6, 1.4, 3.4)), p.clone().add(V(1.8, 1.9, -0.6)), 44);
      kit.sweat(suki.headTop().add(V(0.25, -0.2, 0)), lt, 1);
      hud({ time: CLOCK.dry + lt, items: 9 }); sprint(st, st > 0 ? "SPRINTING" : "CATCH YOUR BREATH", 316, 1, (lt - 0.5) / 0.35);
      if (lt > 0.5) label([W / 2, H * 0.32], "OUT OF BREATH!", (lt - 0.5) / 0.2, "#ff8a5a", 104);
      return R0({ capY: H * 0.84 });
    },
    // 12. So she ducks behind a sofa and breaks line of sight. (Living Studio's sofa; the guards walk by, searching)
    hide(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wb = wordAt(sh, "s11", /^breaks/i, 0.6) - 0.1, wd = wordAt(sh, "s11", /^ducks/i, 0.2) - 0.05;
      const sofa = G.fixtures.find((f) => f.kind === "sofa"), so = at(sofa.x, sofa.z, 1), hp = at(sofa.x + 0.8, sofa.z - sofa.d / 2 - 0.75, 1); G.focus(so, 14);
      const duck = sm(wd, wd + 0.3, lt), run = clamp(lt / (wd + 0.05)), p = at(sofa.x + 7, sofa.z - sofa.d / 2 - 0.75, 1).lerp(hp, eo(run));
      P(suki, { pos: p, face: run < 1 ? -Math.PI / 2 : Math.PI * 0.9, t: lt, scale: KS, run: run < 1, phase: lt * 13, squash: duck * 0.36, lean: duck * 0.15, expr: lt > wb ? "smug" : "worried", look: [0, 0], armL: [0.6, 0.2], armR: [0.6, 0.2] });
      cartAt(at(sofa.x - 1.6, sofa.z - sofa.d / 2 - 0.75, 1), Math.PI / 2 + 0.2);
      // the guards cross in front of the sofa, heads turning (the game's search: the head sweeps side to side)
      const gx = (o) => at(lerp(sofa.x + 5.5, sofa.x - 3.5, clamp((lt + o) / (D + 0.8))), sofa.z + 3.4, 1);
      gWalk(0, gx(0), -Math.PI / 2, lt, { turn: Math.sin(lt * 3.2) * 0.8, expr: "worried" }); gWalk(1, gx(-0.9).add(V(0, 0, 1.6)), -Math.PI / 2, lt, { turn: Math.sin(lt * 3.2 + 1.5) * 0.8, expr: "neutral" });
      aim(cam, at(sofa.x + 3.6, sofa.z - 7.6, 1, 4.6), at(sofa.x + 0.4, sofa.z + 1.2, 1, 0.9), 48);
      hud({ time: CLOCK.hide + lt, items: 9 }); notice(lt > wb ? "search" : "chase", 1);
      sprint(lerp(0, 72, clamp((lt - wb) / (D - wb))), lt > wb ? "HOLD SHIFT TO RUN" : "CATCH YOUR BREATH");
      if (lt > wb) label([W / 2, H * 0.253], "LINE OF SIGHT: BROKEN", (lt - wb) / 0.25, "#5cf28a", 70);
      return R0({ capY: H * 0.84 });
    },
    // 13. Sprint refills. Last item: a sun hat. List complete! (100%; Thread & Form; 13/13; the objective turns green)
    hat(lt, sh) {
      const cam = use(G), D = sh.dur, wl = wordAt(sh, "s12", /^last/i, 0.3) - 0.12, wc = wordAt(sh, "s12", /^list/i, 0.75) - 0.1;
      if (lt < wl) { const sofa = G.fixtures.find((f) => f.kind === "sofa"), p = at(sofa.x + 0.8, sofa.z - sofa.d / 2 - 0.75, 1), up = sm(0, 0.3, lt); G.focus(p, 12);
        P(suki, { pos: p, face: Math.PI * 0.9 - up * 0.6, t: lt, scale: KS, squash: (1 - up) * 0.36, expr: "grin", armL: up > 0.5 ? [2.6, 0.3] : [0.6, 0.2], armR: up > 0.5 ? [0.3, 0.1] : [0.6, 0.2] });
        cartAt(at(sofa.x - 1.6, sofa.z - sofa.d / 2 - 0.75, 1), Math.PI / 2 + 0.2); fill(9);
        aim(cam, p.clone().add(V(3.4, 1.7, -4.6)), p.clone().add(V(0, 1.6, 0)), 42);
        hud({ time: CLOCK.hat + lt, items: 12 }); sprint(lerp(72, 100, clamp(lt / 0.4)), "HOLD SHIFT TO RUN", 316, 1, (lt - 0.35) / 0.35);
        if (lt > 0.35) label([W / 2, H * 0.27], "SPRINT 100%", (lt - 0.35) / 0.2, "#7ab0ff", 110);
        return R0({ capY: H * 0.84 }); }
      { const l = lt - wl, u = clamp((l - 0.05) / 0.45);
        const bt = beat("Sun Hat", -1, lt, { k: { expr: lt > wc ? "joy" : "grin", ...(l < 0.3 ? { armL: [2.3, 0.5], armR: [2.3, 0.5] } : {}), ...(lt > wc ? { armL: [2.7, 0.3], armR: [2.7, 0.3] } : {}) } }); G.focus(bt.b0, 12);
        fill(u >= 1 ? 13 : 12); fly("Sun Hat", u); if (u >= 1) G.hideItem("Sun Hat"); else if (u <= 0) glowAt("Sun Hat", lt, 1);
        if (lt > wc) cart.pose({ pos: bt.sp.clone().addScaledVector(fwd(Math.PI / 2 - 0.4), 0.8), face: Math.PI / 2 - 0.4, t: lt });
        bt.cam(cam, l / (D - wl), 42);
        hud({ time: CLOCK.hat + lt + 4, items: u >= 1 ? 13 : 12, pop: (l - 0.5) / 0.3 });
        if (lt < wc) label([W / 2, H * 0.27], "SUN HAT!", l / 0.2, "#ffd23f", 120);
        else { toast("Shopping complete! Return to Checkout!", (lt - wc) / 0.2, H * 0.31, "#e7fff1", "#2f7a52", "#3ed27a"); label([W / 2, H * 0.22], "LIST COMPLETE!", (lt - wc) / 0.2, "#5cf28a", 116); kit.sparkle(cart.group.position.clone().add(V(0, 1.2, 0)), lt, 1, 150); }
        return R0({ capY: H * 0.84 }); }
    },
    // 14. Now the clever part. She waits at the top of one ramp, until all three guards charge up it.
    bait(lt, sh) {
      const cam = use(G), D = sh.dur, wu = wordAt(sh, "s13", /^until/i, 0.55) - 0.1, rx = RAMPS.L, top = at(rx, -16.4, 1);
      const gz = (i, l) => lerp(15 + i * 1.6, 3.5 + i * 1.6, clamp(l / 2.6));
      G.focus(ramp(rx, -4), 20);
      if (lt < wu) { const k = ease(clamp(lt / wu));
        // over Suki's shoulder: down the ramp, the guards come running across floor 1 to its foot
        push(top, 0, lt, { k: { expr: "smug", look: [0, -0.3], armR: lt > 0.8 ? [2.5 + Math.sin(lt * 10) * 0.35, -0.5] : [1.35, 0.1] } }); fill(13);
        for (let i = 0; i < 3; i++) gRun(i, at(lerp(-12 - i * 3, -6 + i * 1.6, clamp(lt / wu)), 19 + i * 1.5), Math.PI * 0.8, lt); [0, 1, 2].forEach((i) => mark(i, 1, lt));
        aim(cam, top.clone().add(V(lerp(1.3, 1.1, k), 3.4, -6.4)), ramp(rx, 6).add(V(0, 0.6, 0)), 46);
        hud({ time: CLOCK.bait + lt, items: 13 }); notice("chase", 1);
        banner("THE CLEVER PART", "\"You'll need a clever route.\"", lt - 0.05, H * 0.27, "#ffd23f", wu - 0.05, 100);
        return R0({ capY: H * 0.84 }); }
      { const l = lt - wu, k = ease(clamp(l / (D - wu)));
        // low on the ramp: the three guards charge up it, flat out, straight at the camera; she's waiting at the top
        for (let i = 0; i < 3; i++) { const z = gz(i, l + 0.4), p = ramp(rx + (i - 1) * 1.05, z); gRun(i, p, Math.PI, lt, { expr: ["determined", "shock", "determined"][i], lean: 0.32 }); }
        [0, 1, 2].forEach((i) => mark(i, 1, lt));
        push(top, 0, lt, { k: { expr: "smug", armR: [2.5 + Math.sin(lt * 10) * 0.35, -0.5] } }); fill(13);
        aim(cam, ramp(rx, lerp(-1.5, -3.5, k)).add(V(lerp(0.6, 0.4, k), 1.3, 0)), ramp(rx, 9).add(V(0, 2.6, 0)), 46);
        hud({ time: CLOCK.bait + lt + 3, items: 13 }); notice("chase", 1);
        label([W / 2, H * 0.212], "ALL THREE!", l / 0.2, "#ff8a5a", 112);
        return R0({ capY: H * 0.84 }); }
    },
    // 15. Then she zips down the other one! (side on to both ramps: she rides her cart down ramp-right past them)
    zip(lt, sh) {
      const cam = use(G), D = sh.dur, k = lt / D; G.focus(V(0, F2 / 2, 0), 22);
      const run = 1, z = lerp(-14, 12, eo(clamp((lt - 0.1) / (D - 0.1))));
      const sp = run < 1 ? at(lerp(RAMPS.L + 1.5, RAMPS.R, run), -15.6, 1) : ramp(RAMPS.R, z);
      push(sp, run < 1 ? Math.PI / 2 : 0, lt, run < 1 ? { run: true, k: { expr: "grin" } } : { ride: true, k: { expr: "joy", look: [-0.6, 0] } }); fill(13);
      if (run >= 1) cart.pose({ pos: sp.clone().add(V(0, 0, 0.34)), face: 0, t: lt, spin: 16, tilt: -Math.atan2(FH, 28) });
      // the guards near the top of ramp-left, still going up; their heads turn as she passes; a bump and a pile-up
      for (let i = 0; i < 3; i++) { const gz = lerp(-3 - i * 2.2, -9.5 - i * 1.6, sm(0, 0.6, k)), bump = i > 0 && k > 0.55, p = ramp(RAMPS.L + (i - 1) * 0.9, gz + (bump ? (k - 0.55) * 2 : 0));
        gRun(i, p, Math.PI + (k > 0.3 ? (i - 1) * 0.3 : 0), lt, { turn: k > 0.25 ? clamp((k - 0.25) * 3) * 0.75 : 0, expr: k > 0.35 ? "shock" : "determined", ...(bump ? { roll: (i === 1 ? 1 : -1) * 0.3 * clamp((k - 0.55) * 4), run: false } : {}) }); }
      if (k < 0.55) [0, 1, 2].forEach((i) => mark(i, 1, lt));
      const cz = run < 1 ? -12 : lerp(-11, 4, eo((lt - 0.35) / (D - 0.35)));
      const zc = run < 1 ? -14.6 : z; if (k < 0.55) aim(cam, ramp(RAMPS.R + 0.4, Math.min(zc + 4.2, 16)).add(V(0, 1.9, 0)), ramp(RAMPS.R, zc - 1).add(V(0, 1.5, 0)), 48); else aim(cam, at(RAMPS.L - 0.4, -18.6, 1, 1.9), ramp(RAMPS.L + 0.3, -9.5).add(V(0, 3.4, 0)), 48);
      hud({ time: CLOCK.zip + lt, items: 13 }); speed(lt, run >= 1 ? 0.6 : 0, W * 0.5, H * 0.5);
      if (k > 0.42) label([W / 2, H * 0.205], "WRONG RAMP!", (k - 0.42) * D / 0.2, "#ff8a5a", 118);
      return R0({ capY: H * 0.84 });
    },
    // 16. Sprint to the register... Checkout complete! (slow motion: the dive misses; E; the win)
    checkout(lt, sh) {
      const cam = use(G), D = sh.dur, wc = wordAt(sh, "s15", /^checkout/i, 0.65) - 0.1, slow = sm(0.4, 1.0, lt) * (1 - sm(wc - 0.5, wc - 0.15, lt));
      // progress along the run: fast, then slow motion through the dive, then she's there
      const u = lt < wc - 0.15 ? lerp(0.55, 0.99, clamp(lt / (wc - 0.15)) ** (1 + slow * 0.8)) : 1;
      G.focus(SB, 20);
      if (lt < wc - 0.15) chk(u, lt * (1 - slow * 0.75), { gs: -2.2 });
      else { const l = lt - wc + 0.15; push(SB, runF + 0.1, lt, { k: { expr: l > 0.25 ? "joy" : "determined", armL: l > 0.25 ? [2.7, 0.3] : [1.35, 0.1], armR: l > 0.25 ? [2.7, 0.3] : [1.35, 0.1], lockArms: true, jump: l > 0.25 && l < 0.6 ? Math.sin((l - 0.25) / 0.35 * Math.PI) * 0.3 : 0 } }); fill(13);
        // the guards land in a heap behind her, dizzy
        const hp = SA.clone().lerp(SB, 0.84); gDive(0, hp, runF, lt, 1, { jump: 0, lean: 1.45, expr: "sad" }); gStand(1, hp.clone().add(V(1.6, 0, -1.2)), runF + 0.6, lt, { expr: "shock", lean: 0.3, armL: [1.5, 0.6], armR: [1.5, 0.6] }); gStand(2, hp.clone().add(V(-1.6, 0, -1.6)), runF - 0.5, lt, { expr: "worried", tilt: 0.2 });
        kit.sparkle(guards[0].headTop(), lt, 0.8, 70); }
      const k = ease(clamp(lt / D));
      chkCam(cam, k, { d: lerp(5.4, 5.0, k), l: lerp(-3.6, -1.5, k), y: 2.7, ly: 2.0, fov: lerp(44, 46, k) });
      hud({ time: lt < wc ? CLOCK.checkout + lt * 0.8 : FINAL, cs: lt >= wc, items: 13 });
      if (lt < wc) notice("chase", 1);
      if (lt > wc - 0.7 && lt < wc) prompt("COMPLETE CHECKOUT", "All items secured.", (lt - wc + 0.7) / 0.2, H * 0.74);
      if (lt > wc) banner("CHECKOUT COMPLETE!", "Every item secured.", lt - wc, H * 0.27, "#5cf28a", D - wc + 0.5, 96);
      flash(0.35 * clamp(1 - Math.abs(lt - wc) / 0.12), "#fff8d8");
      return R0({ capY: H * 0.84 });
    },
    // 17. Thirteen items. Zero catches. A new personal best. (the game's results screen, line 54 / 3894)
    result(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wz = wordAt(sh, "s16", /^zero/i, 0.35) - 0.1, wn = wordAt(sh, "s16", /^new/i, 0.7) - 0.1; G.focus(SB, 14);
      push(SB, runF + Math.PI * 0.85, lt, { k: { expr: "laugh", armL: [2.7, 0.35], armR: [2.7, 0.35], lockArms: true, jump: Math.abs(Math.sin(lt * 6)) * 0.25 } }); fill(13);
      cart.pose({ pos: SB.clone().add(V(-0.9, 0, 0.7)), face: runF - 0.4, t: 0 });
      aim(cam, SB.clone().addScaledVector(DIR, -lerp(6.4, 5.8, k) * K).add(V(0, 1.7, 0)), SB.clone().add(V(0, 2.45, 0)), 40);
      kit.confetti(lt, 0.9);
      kit.draw((g) => { const a = clamp(lt / 0.25), s = 0.7 + 0.3 * back(a); if (a <= 0) return; g.save(); g.translate(W / 2, H * 0.25); g.scale(s * 0.86, s * 0.86); g.globalAlpha = clamp(a * 3);
        const w = 920, h = 780; pill(g, -w / 2, -h / 2, w, h, 40, "white", NAVY, 7); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        g.font = "900 28px Nunito"; g.fillStyle = "#2fa860"; g.fillText("CHECKOUT COMPLETE / EVERY ITEM SECURED", 0, -h / 2 + 54);
        g.font = `400 84px ${GF}`; g.fillStyle = NAVY; g.fillText("That's a wrap.", 0, -h / 2 + 140);
        g.font = `400 120px ${GF}`; g.fillStyle = BLUE; g.fillText(mmss(FINAL, true), 0, -60); g.font = "900 30px Nunito"; g.fillStyle = "#8a98b0"; g.fillText("SHOPPING TIME", 0, 18);
        const nb = clamp((lt - wn) / 0.2); if (nb > 0) { g.save(); g.translate(0, 82); g.scale(0.6 + 0.4 * back(nb), 0.6 + 0.4 * back(nb)); pill(g, -270, -38, 540, 76, 30, ORANGE, NAVY, 5); g.font = `400 38px ${GF}`; g.fillStyle = "#ffffff"; g.fillText("↗ NEW PERSONAL BEST", 0, 3); g.restore(); }
        const cols = [["CHALLENGE", "Hard"], ["CART CONTENTS", "13 / 13 ITEMS"], ["PERSONAL BEST", mmss(FINAL, true)]];
        cols.forEach(([a2, b2], i) => { const x = (i - 1) * 290, y = 220; g.font = "900 24px Nunito"; g.fillStyle = "#8a98b0"; g.fillText(a2, x, y); g.font = `400 36px ${GF}`; g.fillStyle = NAVY; g.fillText(b2, x, y + 52); });
        g.restore(); });
      if (lt > wz) label([W / 2, H * 0.49], "ZERO CATCHES", (lt - wz) / 0.2, "#5cf28a", 96);
      return R0({ capY: H * 0.84 });
    },
    // 18. And the guards? They grabbed carts. Rematch! (the entrance: three guards, three carts, game faces on)
    end(lt, sh) {
      const cam = use(G), D = sh.dur + HOLD, k = ease(clamp(lt / D)), wg = wordAt(sh, "s17", /^they/i, 0.4) - 0.1, wr = wordAt(sh, "s17", /^rematch/i, 0.8) - 0.1; G.focus(at(0, 30), 16);
      const carts = lt > wg;
      for (let i = 0; i < 3; i++) { const p = at(-2.6 + i * 2.1, carts ? lerp(33.5, 32.2, clamp((lt - wg) / 1.2)) : 33.5), f = Math.PI + (i - 1) * 0.12;
        if (carts) { P(guards[i], { pos: p, face: f, t: lt, scale: GS[i], lockArms: true, armL: [1.35, 0.1], armR: [1.35, 0.1], lean: 0.12, walk: lt - wg < 1.2 ? 0.7 : 0, phase: lt * 7 + i, expr: lt > wr ? ["determined", "grin", "smug"][i] : "smile" });
          gCarts[i].pose({ pos: p.clone().addScaledVector(fwd(f), 0.62), face: f, t: lt }); gCarts[i].group.scale.setScalar(CS * 1.1); }
        else gStand(i, p, f + (i - 1) * 0.3, lt, { expr: "sad", tilt: (i - 1) * 0.15, nod: 0.15 }); }
      push(at(-0.9, 24.6), Math.PI + 0.35, lt, { k: { expr: lt > wr ? "laugh" : "grin", look: [-0.4, 0], armR: [2.5 + Math.sin(lt * 8) * 0.3, -0.4] } }); fill(13);
      aim(cam, at(lerp(-0.2, -0.4, k), lerp(20.4, 21.0, k), 0, 2.0), at(-0.5, 31.5, 0, 2.0), 46);
      if (lt > wr) label([W / 2, H * 0.32], "REMATCH!", (lt - wr) / 0.2, "#ffd23f", 140);
      return R0({ capY: H * 0.84 });
    },
  };
  const HOLD = 0.85;   // the end shot holds this long into the end card's lead, so "Rematch!" lands before the card

  // the retro touch: faint 2 px scanlines under every label and caption (drawn first, so text stays sharp on top)
  let scanPat = null; const scan = () => kit.draw((g) => { if (!scanPat) { const c = document.createElement("canvas"); c.width = 4; c.height = 4; const q = c.getContext("2d"); q.fillStyle = "rgba(0,0,20,0.06)"; q.fillRect(0, 2, 4, 2); scanPat = g.createPattern(c, "repeat"); }
    g.save(); g.fillStyle = scanPat; g.fillRect(0, 0, W, H); g.restore(); });
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { scan(); cast.forEach((c) => (c.group.visible = false)); [cart, ...gCarts].forEach((c) => (c.group.visible = false)); marks.forEach((m) => (m.visible = false));
      plush.forEach((p) => (p.visible = false)); halo.visible = false; flyer.visible = false; gCarts.forEach((c) => c.group.scale.setScalar(CS)); G.items.forEach((i) => (i.mesh.visible = true));
      // items already in Suki's cart are gone from their shelves from that shot on
      const sid = tl.shots.findIndex((s) => s.id === kk), past = (id) => sid > tl.shots.findIndex((s) => s.id === id);
      if (past("collect") || kk === "hook") G.hideItem("Red Apples"); if (past("montage") || kk === "hook") ["Studio Headphones", "Rocket Plush", "Yellow Duck"].forEach((n) => G.hideItem(n)); if (past("hat") || kk === "hook") G.hideItem("Sun Hat");
      G.setRamps(t); G.roof.visible = true; Object.values(G.signs).forEach((g) => (g.visible = false)); G.banners.forEach((b) => (b.visible = false)); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { cta: { at: (a, b, wt) => ({ freeText: "13 ITEMS. 0 CATCHES.", chips: [["CART RUSH", ORANGE]], tFree: a.t + 0.05, genres: [wt(a, /^cart/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => {
    if (sh.id === "cta" && lt < HOLD) { const e = tl.shots.find((x) => x.id === "end"); const r = r0(e, e.dur + lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; }
    const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = () => 0;
  return route;
}
