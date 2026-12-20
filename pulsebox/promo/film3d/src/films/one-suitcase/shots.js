// ONE SUITCASE. Baggage Panic (public/games/baggage-panic.html) as a low-poly (early-2000s console cutscene) race
// against the boarding clock: a kid at Gate 9, sixty seconds to boarding, one open suitcase and a teetering trolley of
// belongings with her teddy sitting on top. The game's real rules, as the story: every belonging has its own shape
// (line 332-333), pack them all with no overlaps, crossed-out squares stay empty (line 114, 372), a bad spot is refused
// ("That spot overlaps an item or a crossed-out square.", line 368), R rotates (line 356, 360), tapping a packed item
// takes it back out ("Item unpacked. Rotate it or choose a different spot.", line 361), and a pack with nothing taken
// out earns three stars, one or two unpacks two (line 366). The camera, the boots and the book snap in; the umbrella is
// too long until she rotates it; the skates and the laptop go in fast... and the last thing left is her teddy, with no
// teddy-shaped hole. She takes the laptop back out, turns it, slides it over, and there's the hole: ALL PACKED, two
// stars, not three. The gate agent cheers her through the door. And on the plane, the very first thing she does is take
// her teddy right back out.
// The suitcase is the game's suitcase 4 (8 x 6, seven belongings, line 337), whose belongings include the laptop, teddy
// and skates (line 341, 348). The boarding clock is the story's, not the game's (the game has no timer).
// The world: sets/gatenine.js. The low-poly people: lowpoly.js.
import * as THREE from "three";
import { createGateNine, ITEMS, centroid, gridW, cellW, C, FLOOR_Y, OPEN } from "../../sets/gatenine.js";
import { makeLowpoly } from "./lowpoly.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { V, clamp, lerp, ease, aim, shake } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 2.2; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const FONT = "'Luckiest Guy', sans-serif", GF = "Bungee, sans-serif", NAVY = "#141a36", AMBER = "#f6b765";

// the cast (names are this film's own): Pia (8), the gate agent
const PIA = { skin: "#b8794a", hair: "buns", hairC: "#1a1420", shirt: "#ffc63a", decal: "stripes", decC: "#ff6a4a", pants: "#2fb5a8", shoes: "#e8412c", pack: "#ff6fae", brows: "#1a1420" };
const AGENT = { skin: "#ffd9a8", hair: "pony", hairC: "#8a3a1a", shirt: "#2f4fa8", pants: "#24304f", shoes: "#1d1b1f", scarf: "#ffb84a", badge: true, decal: "none" };
const KS = 0.82;   // the kid's scale
const KID = V(-0.15, 0, -1.9);   // where she stands: behind the open case, facing the camera
const TR = V(1.75, 0, -3.05);    // the trolley with the pile
// the pile on the trolley, bottom to top (each lies flat, turned a little); the teddy sits on top
const PILE = [["laptop", 0.15], ["boots", 1.35], ["camera", 0.45], ["skates", -0.35], ["book", 0.95], ["umbrella", -0.55]];
const FIN = Object.fromEntries(Object.entries(ITEMS).map(([k, it]) => [k, centroid(it.cells)]));
const WRONG_LAPTOP = [6.0, 4.5];   // the laptop's first spot: standing the long way, in the teddy's corner

export async function makeShots(renderer, tl) {
  const G = createGateNine();
  const pia = makeLowpoly(PIA), agent = makeLowpoly(AGENT);
  const cast = [pia, agent]; cast.forEach((c) => { G.scene.add(c.group); c.group.visible = false; });
  const kit = makeKit(tl, { G }), { use, wordAt } = kit;
  const L0 = (id) => tl.lines.find((l) => l.id === id);
  const wAbs = (id, re, frac = 0.5) => { const l = L0(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t : l.t + l.edur * frac; };
  const S0 = (id) => tl.shots.find((x) => x.id === id);

  // ------------------------------------------------------------------ the boarding clock (the story's, not the game's)
  const CLK = [[0, 60], [wAbs("h1", /^boarding/i, 0.3) + 0.4, 59], [wAbs("s6", /^twenty/i, 0.6), 20], [wAbs("s9", /^ten/i, 0.1), 10], [wAbs("s11", /^fits/i, 0.3), 3], [wAbs("s13", /^made/i, 0.8), 1]];
  const clockAt = (t) => { if (t <= CLK[0][0]) return 60; for (let i = 0; i < CLK.length - 1; i++) { const [a, va] = CLK[i], [b, vb] = CLK[i + 1]; if (t < b) return lerp(va, vb, (t - a) / (b - a)); } return 1; };

  // ------------------------------------------------------------------ 2D: HUD, panels, labels
  const toS = (p) => kit.toScreen(p);
  // a chunky bevelled 2000s menu panel: gradient fill, a gloss on the top half, a thick outline and an inner highlight line
  const GRAD = { dark: ["#3a4686", "#161c48", "#090c24"], navy: ["#2c3670", "#141a3e", "#0a0e28"], green: ["#2a4a40", "#192e29", "#0f1e1a"], red: ["#d8283a", "#a8141f", "#700a14"] };
  const pill = (g, x, y, w, h, r, key, edge, lw = 6) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r);
    if (GRAD[key]) { const gr = g.createLinearGradient(0, y, 0, y + h); GRAD[key].forEach((c, i) => gr.addColorStop(i / 2, c)); g.fillStyle = gr; } else g.fillStyle = key;
    g.fill(); g.clip(); g.fillStyle = "rgba(255,255,255,.1)"; g.fillRect(x, y, w, h * 0.44); g.restore();
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.lineWidth = lw; g.strokeStyle = edge || "#7f8cc8"; g.stroke();
    const i = lw / 2 + 3; g.beginPath(); g.roundRect(x + i, y + i, w - 2 * i, h - 2 * i, Math.max(2, r - i)); g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,.3)"; g.stroke(); g.restore(); };
  // the boarding clock: BOARDING IN 0:42 (amber; red from 0:20; big and pulsing when the story calls it out)
  const clockHUD = (t, o = {}) => kit.draw((g) => { const v = Math.max(0, Math.ceil(clockAt(t) - 1e-6)), red = v <= 20 && !o.done, big = o.big || 0;
    const s = (o.corner ? 0.78 + 0.22 * big : 1 + 0.32 * big) + (big > 0 ? 0.05 * Math.max(0, Math.sin(t * 9)) * big : 0), y = o.corner ? 112 + 14 * big : 150 + 16 * big;
    g.save(); g.translate(o.corner ? 40 + 220 * s : W / 2, y); g.scale(s, s); const w = 440, h = 132; pill(g, -w / 2, -h / 2, w, h, 30, o.done ? "green" : red ? "red" : "dark", o.done ? "#5cf28a" : red ? "#ffffff" : AMBER, 6);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 28px Nunito"; g.fillStyle = "#ffffff"; g.fillText(o.done ? "BOARDED!" : "BOARDING IN", 0, -38);
    g.font = `400 70px ${GF}`; g.fillStyle = o.done ? "#5cf28a" : red ? "#ffffff" : "#ffd23f"; g.fillText(v >= 60 ? "1:00" : `0:${String(v).padStart(2, "0")}`, 0, 20); g.restore(); });
  // the game's heading (line 370: DEPARTURES / SUITCASE 4 · 8×6) with its metric (line 354: "n / 7 packed")
  const gameBar = (n, o = {}) => kit.draw((g) => { const y = o.y ?? 1838, w = 1000, h = 84; g.save(); pill(g, W / 2 - w / 2, y - h / 2, w, h, 22, "dark", "#4a5580", 5);
    g.fillStyle = AMBER; g.beginPath(); g.arc(W / 2 - w / 2 + 34, y, 8, 0, TAU); g.fill();
    g.textAlign = "left"; g.textBaseline = "middle"; g.font = "900 32px Nunito"; g.fillStyle = AMBER; g.fillText("DEPARTURES / SUITCASE 4 · 8×6", W / 2 - w / 2 + 56, y + 1);
    const m = `${n} / 7 packed`, bump = o.bump != null && o.bump >= 0 && o.bump < 0.35 ? Math.sin(o.bump / 0.35 * Math.PI) : 0; g.font = "900 32px Nunito"; const mw = g.measureText(m).width + 40, mx = W / 2 + w / 2 - mw - 14;
    g.save(); g.translate(mx + mw / 2, y); g.scale(1 + 0.15 * bump, 1 + 0.15 * bump); pill(g, -mw / 2, -28, mw, 56, 28, "#1d2230", bump > 0.1 ? AMBER : "#2c3242", 3); g.textAlign = "center"; g.fillStyle = bump > 0.1 ? AMBER : "#f4f1e9"; g.fillText(m, 0, 2); g.restore();
    g.restore(); });
  // the game's status line (line 40: a dark box with an amber left edge), under the captions, as in the game (bottom)
  const toast = (text, a, o = {}) => kit.draw((g) => { if (a <= 0) return; const y = o.y ?? 1712; g.save(); g.globalAlpha = clamp(a / 0.12); g.font = "800 34px Nunito"; let px = 34; while (g.measureText(text).width > 900 && px > 24) { px -= 2; g.font = `800 ${px}px Nunito`; }
    const w = g.measureText(text).width + 70, h = 78, x = W / 2 - w / 2; pill(g, x, y - h / 2, w, h, 16, "rgba(14,17,24,.96)", o.edge || "#2c3242", 3); g.fillStyle = o.edge || AMBER; g.fillRect(x + 4, y - h / 2 + 8, 8, h - 16);
    g.fillStyle = "#f4f1e9"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W / 2 + 6, y + 1); g.restore(); });
  // a big ink label (screen point, or a 3D point), solid while it shows; k < 0 or k > 1e9: gone
  const label = (p, text, k, col = "#ffffff", px = 84, dx = 0, dy = 0, rot = -0.04) => kit.draw((g) => { if (k <= 0) return; const [x, y] = p.isVector3 ? toS(p) : p, s = 0.6 + 0.4 * back(clamp(k * 3)); g.save(); g.font = `400 ${px}px ${FONT}`; const hw = g.measureText(text).width * s / 2 + 44; g.restore();
    kit.ink(g, text, clamp(x + dx, hw, W - hw), y + dy, px * s, col, rot, 1); });
  // the game's title card: BAGGAGE / PANIC, and its genre (line 84: Packing puzzle)
  const title = (a) => kit.draw((g) => { if (a <= 0) return; const s = 0.6 + 0.4 * back(clamp(a / 0.3)); g.save(); g.translate(W / 2, 470); g.scale(s, s); g.rotate(-0.04); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.font = `400 132px ${GF}`; g.lineWidth = 30; g.strokeStyle = NAVY; g.strokeText("BAGGAGE", 0, -78); g.strokeText("PANIC", 0, 62); g.fillStyle = AMBER; g.fillText("BAGGAGE", 0, -78); g.fillStyle = "#ffffff"; g.fillText("PANIC", 0, 62); g.restore();
    const tg = clamp((a - 0.45) / 0.2); if (tg > 0) { g.save(); g.globalAlpha = clamp(tg * 3); g.font = "900 40px Nunito"; const t2 = "PACKING PUZZLE", w = g.measureText(t2).width + 70; pill(g, W / 2 - w / 2, 640, w, 70, 35, "navy", AMBER, 5); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t2, W / 2, 676); g.restore(); } });
  // the game's ALL PACKED card (line 379: dark green, ALL PACKED, the stars won)
  const doneCard = (a, stars, st = 1, y = 880) => kit.draw((g) => { if (a <= 0) return; const s = 0.7 + 0.3 * back(clamp(a / 0.25)); g.save(); g.translate(W / 2, y); g.scale(s, s); g.globalAlpha = clamp(a * 4);
    const w = 720, h = 330; pill(g, -w / 2, -h / 2, w, h, 32, "green", "#a3cf99", 7); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.font = `400 92px ${GF}`; g.lineWidth = 14; g.strokeStyle = "#0a1410"; g.strokeText("ALL PACKED", 0, -74); g.fillStyle = "#c6e9ad"; g.fillText("ALL PACKED", 0, -74);
    for (let i = 0; i < 3; i++) { const lit = i < stars, sa = clamp((st - i * 0.2) / 0.25), x = (i - 1) * 150, r = 62 * (lit ? 0.6 + 0.4 * back(sa) : 1); star(g, x, 62, lit && sa > 0 ? r : 62, lit && sa > 0 ? "#ffd23f" : "#3a4a44"); }
    g.restore(); });
  function star(g, x, y, r, col) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 ? 0.42 : 1) * r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 9; g.strokeStyle = "#0a1410"; g.lineJoin = "round"; g.stroke(); }
  // the game's key chip: R · ROTATE (line 114, 360)
  const keyChip = (p, txt, k, dy = -80) => kit.draw((g) => { if (k <= 0) return; const [x0, y0] = p.isVector3 ? toS(p) : p; g.save(); g.font = `400 46px ${GF}`; const w = g.measureText(txt).width + 60, h = 84, s = 0.6 + 0.4 * back(clamp(k * 3));
    const x = clamp(x0, w / 2 + 44, W - w / 2 - 44), y = y0 + dy; g.translate(x, y); g.scale(s, s); pill(g, -w / 2, -h / 2, w, h, 22, "dark", AMBER, 6); g.fillStyle = AMBER; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 0, 4); g.restore(); });
  // the game's "+1" pop when the packed count goes up (line 251: popText in the accent colour, rising)
  const plus = (p, age) => kit.draw((g) => { if (age < 0 || age > 0.8) return; const [x, y] = toS(p), k = age / 0.8; g.save(); g.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3; g.font = `900 ${64 + 16 * Math.min(1, age * 8)}px Nunito`; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 12; g.lineJoin = "round"; g.strokeStyle = "rgba(10,12,18,.85)"; g.strokeText("+1", x, y - 60 - k * 70); g.fillStyle = AMBER; g.fillText("+1", x, y - 60 - k * 70); g.restore(); });
  // a quick ring of sparks where something lands (the game's burst, line 241)
  const pop = (p, age, col = AMBER) => kit.draw((g) => { if (age < 0 || age > 0.4) return; const [x, y] = toS(p), k = age / 0.4; g.save(); g.globalAlpha = 1 - k; g.lineCap = "round"; g.lineWidth = 10; g.strokeStyle = col;
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r0 = 40 + 90 * eo(k), r1 = r0 + 34 * (1 - k); g.beginPath(); g.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0 * 0.6); g.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1 * 0.6); g.stroke(); } g.restore(); });
  const hearts = (p, lt, k = 1) => kit.heart(p, lt, k);
  const R0 = (o = {}) => ({ fx: { grain: 0, vignette: 0.16, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY ?? H * 0.82, exposure: o.exposure });

  // ------------------------------------------------------------------ poses, the pile, the pack
  const P = (c, o) => c.pose({ expr: "smile", ...o });
  // kneel: legs folded back flat along the floor (hidden behind her from the front), so she kneels at the case
  const KNEEL = V(KID.x, 0.2 - 0.8 * KS, KID.z + 0.38);
  const kid = (o = {}) => P(pia, o.kneel ? { pos: KNEEL, face: 0, scale: KS, legs: [1.5, 1.5], ...o } : { pos: KID, face: 0, scale: KS, ...o });
  const tapArm = (k) => ({ armR: [lerp(0.25, 1.15, k), lerp(0.05, -0.15, k)] });
  const hugArms = { armL: [1.25, -0.55], armR: [1.25, -0.55] };
  // the teddy upright in someone's arms: in front of the chest, facing out
  const teddyHug = (c, face, s = 1, lift = 0) => { const p = c.handW(0).add(c.handW(1)).multiplyScalar(0.5); p.y += 0.02 + lift; p.x += Math.sin(face) * 0.02; p.z += Math.cos(face) * 0.02; G.place("teddy", p, face, [Math.PI / 2, 0], s); };
  const pilePos = (i, t = 0, wob = 0) => { const h = 0.36 + i * 0.3; return V(TR.x + Math.sin(t * 2.3) * wob * h * 0.06, h, TR.z + 0.05 * Math.sin(i * 2.1)); };
  const showPile = (keys, t = 0, wob = 0, teddy = true) => { PILE.forEach(([k, yaw], i) => { if (keys.includes(k)) { G.place(k, pilePos(i, t, wob), yaw, [Math.sin(t * 2.3) * wob * 0.04, 0]); } });
    if (teddy) G.place("teddy", pilePos(PILE.length, t, wob).add(V(0, 0.02, 0.05)), -0.25, [Math.PI / 2 + Math.sin(t * 2.3) * wob * 0.05, 0]); };
  const pileHome = (k) => { const i = PILE.findIndex((x) => x[0] === k); return { p: pilePos(i), yaw: PILE[i][1] }; };
  const packed = (keys) => keys.forEach((k) => G.placeGrid(k, FIN[k], 0));
  // an item flying from a point to a grid spot (u 0..1), turning to yaw on the way, then a little bounce on landing (age)
  const fly = (k, from, fromYaw, to, toYaw, u, age = -1, fromTilt = null) => { const e = ease(clamp(u)), dst = gridW(to, FLOOR_Y), p = from.clone().lerp(dst, e); p.y += Math.sin(Math.PI * clamp(u)) * 1.4;
    if (age >= 0) p.y = FLOOR_Y + Math.abs(Math.sin(age * 14)) * Math.exp(-age * 9) * 0.12;
    G.place(k, p, lerp(fromYaw, toYaw, e), fromTilt ? [fromTilt[0] * (1 - e), fromTilt[1] * (1 - e)] : null); };
  const landAt = (k, wt, dur = 0.45) => ({ t0: wt - dur + 0.12, t1: wt + 0.12 });
  // the empty open squares for a set of packed cells
  const cellsOf = (keys, laptopWrong = false) => { const s = new Set(); keys.forEach((k) => { if (k === "laptop" && laptopWrong) { for (let x = 5; x <= 6; x++) for (let y = 3; y <= 5; y++) s.add(`${x},${y}`); } else ITEMS[k].cells.forEach(([x, y]) => s.add(`${x},${y}`)); }); return s; };
  const TOP = (cam, k = 0, dx = 0) => { const o = [6.0, 5.6, -0.82, 33]; aim(cam, V(dx * 0.6, o[0] - k * 0.2, o[1] - k * 0.1), V(dx, 0, o[2]), o[3]); };

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. Sixty seconds to boarding. One suitcase. And all of this. (the clock; the open case; up the teetering pile)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, w1 = wordAt(sh, "h1", /^one/i, 0.45) - 0.05, w2 = wordAt(sh, "h1", /^all/i, 0.7) - 0.1;
      G.focus(V(0.5, 0, -1.5), 12);
      showPile(PILE.map((x) => x[0]), lt, 1);
      const up = sm(w2, D, lt);
      kid({ t: lt, expr: lt < w1 ? "worried" : lt < w2 ? "shock" : "shock", look: lt < w2 ? [0, 0] : [0.8, -0.7], turn: up * 0.35, nod: -up * 0.25, armL: [0.3 + up * 0.5, 0.3], armR: [0.3 + up * 0.5, 0.3], bob: Math.abs(Math.sin(lt * 7)) * 0.02 });
      P(agent, { pos: V(6.2, 0, -4.6), face: -0.2, t: lt, expr: "smile" });
      if (lt < w1) { const k = ease(clamp(lt / w1)); aim(cam, V(lerp(0.15, 0.05, k), 1.5, lerp(1.0, 0.6, k)), V(-0.12, 1.42, -1.9), 40); }   // her face, the clock
      else if (lt < w2) { const k = ease(clamp((lt - w1) / (w2 - w1))); aim(cam, V(lerp(-0.4, -0.2, k), lerp(2.1, 2.3, k), lerp(4.0, 3.7, k)), V(0, 0.85, -0.6), 44); }   // the open, empty case
      else { const k = ease(clamp((lt - w2) / (D - w2))); aim(cam, V(lerp(0.4, 1.0, k), lerp(1.6, 1.9, k), lerp(5.4, 6.6, k)), V(lerp(0.5, 0.9, k), lerp(1.4, 1.75, k), -1.8), 46); }   // up the teetering pile
      clockHUD(sh.t0 + lt, { big: lt < w1 ? 1 : 0 });
      if (lt > w1 && lt < w2 - 0.02) label([W / 2, 1400], "ONE SUITCASE", (lt - w1) / 0.3, "#ffffff", 104);
      if (lt > w2) label([W / 2, 1400], "ALL OF THIS?!", (lt - w2) / 0.3, AMBER, 116);
      return R0({ capY: H * 0.82 });
    },
    // 2. This is Baggage Panic. Every belonging has its own shape. (the belongings float round the open case)
    intro(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.focus(V(0, 0, -1), 10);
      const keys = ["camera", "boots", "book", "umbrella", "skates", "laptop", "teddy"];
      keys.forEach((kk, i) => { const a = i / keys.length * TAU + lt * 0.5 + 0.3, r = 1.75, p = V(Math.cos(a) * r, 1.55 + Math.sin(a) * 0.55 + Math.sin(lt * 2 + i) * 0.06, Math.sin(a) * r * 0.45 - 0.6);
        const g = G.place(kk, p, a * 0.6 + i, [0.85, 0]); g.scale.setScalar(0.92 + 0.08 * Math.sin(lt * 3 + i)); });
      kid({ t: lt, expr: "wow", look: [Math.sin(lt * 1.4) * 0.6, -0.8], nod: -0.25, armL: [0.5, 0.4], armR: [0.5, 0.4] });
      G.trolley.visible = true;
      aim(cam, V(lerp(-0.3, 0.3, k), 2.6, lerp(6.6, 6.2, k)), V(0, 1.45, -0.9), 46);
      clockHUD(sh.t0 + lt); title(lt - 0.05);
      return R0({ capY: H * 0.82 });
    },
    // 3. Pack them all. No overlaps. Crossed-out squares stay empty. (the empty grid; the crossed-out squares glow)
    rules(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wn = wordAt(sh, "s2", /^no/i, 0.3) - 0.05, wc = wordAt(sh, "s2", /^crossed/i, 0.55) - 0.1; G.focus(V(0, 0, -1), 10);
      showPile(PILE.map((x) => x[0]), lt, 0.3);
      kid({ t: lt, kneel: true, expr: lt > wc ? "determined" : "smile", nod: -0.35, look: [0, 0.6] });
      TOP(cam, k);
      if (lt > wc) { const pu = 0.45 + 0.25 * Math.sin((lt - wc) * 9); G.setHL((x, y) => OPEN.has(`${x},${y}`) ? null : [AMBER, pu]); }
      clockHUD(sh.t0 + lt, { corner: true }); gameBar(0);
      if (lt > wn && lt < wc - 0.04) label([W / 2, 1450], "NO OVERLAPS", (lt - wn) / 0.3, "#ffffff", 92);
      if (lt > wc) label([W / 2, 1450], "✕ STAYS EMPTY", (lt - wc) / 0.3, AMBER, 92);
      return R0({ capY: H * 0.82 });
    },
    // 4. Camera. Boots. Book. Snap, snap, snap! (each one flies off the pile and drops into its spot)
    snap(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.focus(V(0, 0, -1), 10);
      const ws = [["camera", /^camera/i, 0.1], ["boots", /^boots/i, 0.25], ["book", /^book/i, 0.4]].map(([kk, re, f]) => [kk, wordAt(sh, "s3", re, f) + 0.1]);
      let n = 0, lastLand = -9, tapK = 0;
      showPile(PILE.map((x) => x[0]).filter((kk) => !ws.some(([w, t]) => w === kk && lt > t - 0.45)), lt, 0.2);
      ws.forEach(([kk, wt]) => { const { p, yaw } = pileHome(kk), u = (lt - (wt - 0.45)) / 0.45;
        if (u > 0) { fly(kk, p, yaw, FIN[kk], 0, u, lt > wt ? lt - wt : -1); if (lt > wt) { n++; lastLand = Math.max(lastLand, wt); plus(gridW(FIN[kk], 0.4), lt - wt); pop(gridW(FIN[kk], 0.3), lt - wt); } }
        tapK = Math.max(tapK, clamp(1 - Math.abs(lt - (wt - 0.35)) / 0.3)); });
      kid({ t: lt, kneel: true, expr: "grin", nod: -0.3, look: [0.2, 0.6], ...tapArm(tapK), bob: Math.abs(Math.sin(lt * 9)) * 0.03 });
      TOP(cam, k);
      clockHUD(sh.t0 + lt, { corner: true }); gameBar(n, { bump: lt - lastLand });
      if (n > 0) toast("Nice fit. Choose the next item.", lt - ws[0][1]);
      return R0({ capY: H * 0.82 });
    },
    // 5. Then the umbrella. Way too long! (stood the long way over column 1, it hits the crossed-out square and the boots)
    umbrella(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wl = wordAt(sh, "s4", /^way/i, 0.5) - 0.05; G.focus(V(0, 0, -1), 10);
      packed(["camera", "boots", "book"]); showPile(["laptop", "skates"], lt, 0.1, true);
      const tryAt = [0.5, 2.0], hit = lt > wl, h = hit ? 0.3 + Math.abs(Math.sin((lt - wl) * 16)) * Math.exp(-(lt - wl) * 6) * 0.25 : lerp(1.2, 0.55, eo(lt / Math.max(0.3, wl)));
      const from = pileHome("umbrella"), u = clamp(lt / 0.5);
      if (u < 1) fly("umbrella", from.p, from.yaw, tryAt, Math.PI / 2, u * 0.98); else G.placeGrid("umbrella", tryAt, Math.PI / 2, h);
      G.glowItem("umbrella", hit ? "#ff2a3a" : AMBER, hit ? 0.55 : 0.25);
      if (hit) { const pu = 0.55 + 0.2 * Math.sin((lt - wl) * 20); G.setHL((x, y) => x === 0 && y <= 3 ? ["#ff2a3a", pu] : null); }
      kid({ t: lt, kneel: true, expr: hit ? "shock" : "determined", nod: -0.3, look: [-0.5, 0.6], ...tapArm(hit ? 0.2 : 1), jump: hit && lt - wl < 0.25 ? Math.sin((lt - wl) / 0.25 * Math.PI) * 0.12 : 0 });
      TOP(cam, k * 0.3, -0.2); if (hit && lt - wl < 0.3) shake(cam, 0.06, lt);
      clockHUD(sh.t0 + lt, { corner: true }); gameBar(3);
      if (hit) toast("That spot overlaps an item or a crossed-out square.", lt - wl, { edge: "#ff5a6e" });
      return R0({ capY: H * 0.82 });
    },
    // 6. So she rotates it. It fits! (R · ROTATE: the umbrella swings flat across the top row and drops in)
    rotate(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wr = wordAt(sh, "s5", /^rotates/i, 0.3) - 0.1, wf = wordAt(sh, "s5", /^fits/i, 0.8) - 0.15; G.focus(V(0, 0, -1), 10);
      packed(["camera", "boots", "book"]); showPile(["laptop", "skates"], lt, 0.1, true);
      const rk = eo((lt - wr) / 0.35), mv = ease(clamp((lt - wr - 0.3) / Math.max(0.2, wf - wr - 0.35))), c = [lerp(0.5, FIN.umbrella[0], mv), lerp(2.0, FIN.umbrella[1], mv)];
      if (lt < wf) { G.placeGrid("umbrella", c, Math.PI / 2 * (1 - rk), 0.55 + Math.sin(rk * Math.PI) * 0.25); G.glowItem("umbrella", AMBER, 0.3); }
      else G.placeGrid("umbrella", FIN.umbrella, 0, Math.abs(Math.sin((lt - wf) * 14)) * Math.exp(-(lt - wf) * 9) * 0.12);
      kid({ t: lt, kneel: true, expr: lt > wf ? "joy" : "determined", nod: -0.3, look: [-0.3, 0.6], ...tapArm(lt > wr - 0.2 && lt < wr + 0.3 ? 1 : 0.2), ...(lt > wf + 0.1 ? { armL: [2.6, 0.3], armR: [2.6, 0.3] } : {}) });
      TOP(cam, 0.3 + k * 0.4, -0.2);
      clockHUD(sh.t0 + lt, { corner: true }); gameBar(lt > wf ? 4 : 3, { bump: lt - wf });
      if (lt > wr - 0.15 && lt < wf) keyChip(G.items.umbrella.position.clone().add(V(0, 0.6, 0)), "R · ROTATE", (lt - wr + 0.15) / 0.3, -70);
      if (lt > wf) { plus(gridW(FIN.umbrella, 0.4), lt - wf); pop(gridW(FIN.umbrella, 0.3), lt - wf); label([W / 2, 1450], "IT FITS!", (lt - wf) / 0.3, "#5cf28a", 110); toast("Nice fit. Choose the next item.", lt - wf); }
      return R0({ capY: H * 0.82 });
    },
    // 7. Skates. Laptop. Twenty seconds left! (a lower, faster angle; the skates and the laptop drop in; the clock goes red)
    rush(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wt = wordAt(sh, "s6", /^twenty/i, 0.6) - 0.1; G.focus(V(0, 0, -1), 10);
      packed(["camera", "boots", "book", "umbrella"]);
      const ws = [["skates", wordAt(sh, "s6", /^skates/i, 0.1) + 0.15], ["laptop", wordAt(sh, "s6", /^laptop/i, 0.3) + 0.15]];
      let n = 4, lastLand = -9, tapK = 0;
      showPile(ws.filter(([w, t]) => lt < t - 0.45).map(([w]) => w), lt, 0.6);
      ws.forEach(([kk, t]) => { const { p, yaw } = pileHome(kk), u = (lt - (t - 0.45)) / 0.45, to = kk === "laptop" ? WRONG_LAPTOP : FIN[kk], ty = kk === "laptop" ? Math.PI / 2 : 0;
        if (u > 0) { fly(kk, p, yaw, to, ty, u, lt > t ? lt - t : -1); if (lt > t) { n++; lastLand = t; pop(gridW(to, 0.3), lt - t); } } tapK = Math.max(tapK, clamp(1 - Math.abs(lt - (t - 0.35)) / 0.3)); });
      kid({ t: lt, expr: lt > wt ? "shock" : "determined", nod: -0.12, look: [0.3, 0.3], ...tapArm(tapK), bob: Math.abs(Math.sin(lt * 11)) * 0.04 });
      aim(cam, V(lerp(2.4, 2.1, k), lerp(2.3, 2.2, k), lerp(4.4, 4.0, k)), V(0.15, 0.85, -0.85), 44);
      if (lt > wt) kit.sweat(pia.headTop().add(V(0.25, -0.1, 0)), lt, 1);
      clockHUD(sh.t0 + lt, { big: lt > wt ? eo((lt - wt) / 0.25) : 0 }); gameBar(n, { bump: lt - lastLand });
      return R0({ capY: H * 0.82 });
    },
    // 8-9. One thing left: her teddy. She's had him since she was a baby. / But there's no teddy-shaped hole.
    teddy(lt, sh) {
      const cam = use(G), D = sh.dur, s8 = sh.L("s8"), G0 = ["camera", "boots", "book", "umbrella", "skates", "laptop"]; G.focus(V(0, 0, -1), 10);
      packed(["camera", "boots", "book", "umbrella", "skates"]); G.placeGrid("laptop", WRONG_LAPTOP, Math.PI / 2);
      if (lt < s8 - 0.05) {   // close: she lifts him off the trolley and hugs him
        const pk = eo(clamp((lt - 0.15) / 0.5)), k = ease(clamp(lt / s8));
        kid({ t: lt, face: lerp(0.5, 0, pk), expr: lt > 1.2 ? "joy" : "smile", ...hugArms, tilt: Math.sin(lt * 1.6) * 0.1, look: [0, 0] });
        if (pk < 1) { const a = pilePos(PILE.length).add(V(0, 0.02, 0.05)); pia.group.updateMatrixWorld(true); const b = pia.handW(0).add(pia.handW(1)).multiplyScalar(0.5); G.place("teddy", a.lerp(b, pk), lerp(-0.25, 0, pk), [Math.PI / 2, 0]); }
        else teddyHug(pia, 0);
        aim(cam, V(lerp(0.5, 0.35, k), lerp(1.5, 1.45, k), lerp(1.5, 1.1, k)), V(-0.1, 1.3, -1.9), 38);
        if (lt > 1.0) hearts(pia.headTop().add(V(0.55, 0.0, 0)), lt - 1.0, clamp((lt - 1.0) / 0.4));
        clockHUD(sh.t0 + lt); return R0({ capY: H * 0.82 });
      }
      const l = lt - s8, k = ease(clamp(l / (D - s8)));
      kid({ t: lt, kneel: true, expr: "sad", nod: -0.3, look: [0.3, 0.6], ...hugArms }); teddyHug(pia, 0);
      // the leftover squares: four, scattered (no T among them)
      const used = cellsOf(G0, true), pu = 0.5 + 0.25 * Math.sin(l * 8); G.setHL((x, y) => OPEN.has(`${x},${y}`) && !used.has(`${x},${y}`) ? ["#ffffff", pu] : null);
      TOP(cam, 0.4 + k * 0.4, 0.15);
      clockHUD(sh.t0 + lt, { corner: true }); gameBar(6);
      label([W / 2, 1450], "NO TEDDY-SHAPED HOLE", l / 0.3, "#ff5a6e", 80);
      return R0({ capY: H * 0.82 });
    },
    // 10. Ten seconds! She takes the laptop back out... (a tap on the packed laptop: out it comes, line 361)
    unpack(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wt = wordAt(sh, "s9", /^ten/i, 0.05) - 0.05, wk = wordAt(sh, "s9", /^takes/i, 0.45) - 0.1; G.focus(V(0, 0, -1), 10);
      packed(["camera", "boots", "book", "umbrella", "skates"]);
      const out = lt > wk, lk = eo((lt - wk) / 0.3); G.placeGrid("laptop", WRONG_LAPTOP, Math.PI / 2, out ? lk * 0.75 + Math.sin(lt * 4) * 0.03 * lk : 0); G.glowItem("laptop", out ? AMBER : null, 0.3);
      kid({ t: lt, kneel: true, expr: out ? "determined" : "worried", nod: -0.3, look: [0.4, 0.6], armL: [1.2, -0.5], ...(lt > wk - 0.35 && lt < wk + 0.25 ? tapArm(1) : { armR: [1.2, -0.5] }) }); if (!(lt > wk - 0.35 && lt < wk + 0.25)) teddyHug(pia, 0); else teddyHug(pia, 0);
      if (out) { const used = cellsOf(["camera", "boots", "book", "umbrella", "skates"]); G.setHL((x, y) => OPEN.has(`${x},${y}`) && !used.has(`${x},${y}`) ? ["#ffffff", 0.35] : null); }
      TOP(cam, 0.8 - k * 0.2, 0.15);
      clockHUD(sh.t0 + lt, { corner: true, big: lt > wt ? eo((lt - wt) / 0.25) * (1 - sm(D - 0.5, D, lt)) : 0 }); gameBar(out ? 5 : 6, { bump: lt - wk });
      if (out) toast("Item unpacked. Rotate it or choose a different spot.", lt - wk);
      return R0({ capY: H * 0.82 });
    },
    // 11. Turns it, slides it over... and there's the hole! (R: the laptop lies flat, slides into the corner; the T glows)
    slide(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wt = wordAt(sh, "s10", /^turns/i, 0.1) - 0.05, ws = wordAt(sh, "s10", /^slides/i, 0.35) - 0.05, wh = wordAt(sh, "s10", /^hole/i, 0.9) - 0.1; G.focus(V(0, 0, -1), 10);
      packed(["camera", "boots", "book", "umbrella", "skates"]);
      const rk = eo((lt - wt) / 0.35), mv = ease(clamp((lt - ws) / 0.5)), land = ws + 0.5, c = [lerp(WRONG_LAPTOP[0], FIN.laptop[0], mv), lerp(WRONG_LAPTOP[1], FIN.laptop[1], mv)];
      if (lt < land) { G.placeGrid("laptop", c, Math.PI / 2 * (1 - rk), 0.75 - 0.75 * mv + Math.sin(rk * Math.PI) * 0.15); G.glowItem("laptop", AMBER, 0.3); }
      else G.placeGrid("laptop", FIN.laptop, 0, Math.abs(Math.sin((lt - land) * 14)) * Math.exp(-(lt - land) * 9) * 0.1);
      kid({ t: lt, kneel: true, expr: lt > wh ? "joy" : "determined", nod: -0.3, look: [0.4, 0.6], armL: [1.2, -0.5], ...(lt < land ? tapArm(1) : { armR: [1.2, -0.5] }) }); teddyHug(pia, 0);
      if (lt > land) { const pu = 0.55 + 0.3 * Math.sin((lt - land) * 7); G.setHL((x, y) => ITEMS.teddy.cells.some(([a, b]) => a === x && b === y) ? ["#ffd23f", lt > wh ? pu : 0.3] : null); }
      TOP(cam, 0.6 + k * 0.3, 0.2);
      clockHUD(sh.t0 + lt, { corner: true }); gameBar(lt > land ? 6 : 5, { bump: lt - land });
      if (lt > wt - 0.15 && lt < land) keyChip(G.items.laptop.position.clone().add(V(0, 0.5, 0)), "R · ROTATE", (lt - wt + 0.15) / 0.3, -70);
      if (lt > wh) label([W / 2, 1450], "TEDDY-SHAPED!", (lt - wh) / 0.3, "#ffd23f", 104);
      return R0({ capY: H * 0.82 });
    },
    // 12. The teddy fits. All packed! (she lays him in, the last square fills: ALL PACKED, confetti)
    fits(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wf = wordAt(sh, "s11", /^fits/i, 0.4) - 0.1, wa = wordAt(sh, "s11", /^all/i, 0.7) - 0.1; G.focus(V(0, 0, -1), 10);
      packed(["camera", "boots", "book", "umbrella", "skates", "laptop"]);
      const u = clamp(lt / Math.max(0.3, wf)); pia.group.visible = true;
      kid({ t: lt, kneel: true, expr: lt > wf ? "joy" : "smile", nod: -0.3, look: [0.4, 0.6], ...(lt > wf ? { armL: [2.6, 0.3], armR: [2.6, 0.3], jump: Math.abs(Math.sin((lt - wf) * 8)) * 0.12 } : { armL: [lerp(1.25, 0.9, u), -0.4], armR: [lerp(1.25, 0.9, u), -0.4] }) });
      if (lt < wf) { pia.group.updateMatrixWorld(true); const a = pia.handW(0).add(pia.handW(1)).multiplyScalar(0.5), dst = gridW(FIN.teddy, FLOOR_Y + 0.02), e = ease(u), p = a.lerp(dst, e); p.y += Math.sin(e * Math.PI) * 0.5;
        G.place("teddy", p, lerp(0, TAU, e), [Math.PI / 2 * (1 - e), 0]); }
      else G.placeGrid("teddy", FIN.teddy, 0, Math.abs(Math.sin((lt - wf) * 14)) * Math.exp(-(lt - wf) * 9) * 0.1);
      TOP(cam, 0.9 - k * 0.3, 0.1);
      if (lt > wf) { G.confetti(V(0, 1.2, -0.4), lt - wf); plus(gridW(FIN.teddy, 0.4), lt - wf); }
      clockHUD(sh.t0 + lt, { corner: true }); gameBar(lt > wf ? 7 : 6, { bump: lt - wf });
      if (lt > wa) doneCard(lt - wa, 2, 0, 1000);
      return R0({ capY: H * 0.82 });
    },
    // 13. Two stars, not three, because she took something out. (line 366: no unpacks = 3, one or two = 2)
    stars(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wt = wordAt(sh, "s12", /^two/i, 0.05), wn = wordAt(sh, "s12", /^three/i, 0.45) - 0.05; G.focus(V(0, 0, -1), 10);
      packed(["camera", "boots", "book", "umbrella", "skates", "laptop", "teddy"]);
      kid({ t: lt, kneel: true, expr: lt > wn + 0.6 ? "grin" : "joy", nod: -0.3, look: [0, 0.6], armL: [0.5, 0.3], armR: [lt > wn + 0.6 ? 2.6 : 0.5, 0.3] });
      TOP(cam, 0.6 - k * 0.2, 0.1); G.confetti(V(0, 1.2, -0.4), lt + 1.0);
      clockHUD(sh.t0 + lt, { corner: true }); gameBar(7);
      doneCard(1, 2, (lt - wt + 0.1) / 0.6, 1000);
      if (lt > wn) toast("Everything fits. Pack it without taking anything out for three stars.", lt - wn);
      return R0({ capY: H * 0.82 });
    },
    // 14. The gate agent cheers her on board. Made it! (lid shut, the case on its wheels, the door, the agent's cheer)
    board(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wm = wordAt(sh, "s13", /^made/i, 0.75) - 0.08; G.focus(V(9, 0, -3), 14);
      G.suit.visible = false; G.trolley.visible = false; G.setDoor(1);
      const run = clamp(lt / (wm + 0.1)), a = V(8.66, 0, 1.6), b = V(9.75, 0, -0.9), kp = a.clone().lerp(b, ease(run)), face = Math.atan2(b.x - a.x, b.z - a.z);
      P(pia, { pos: kp, face: run < 1 ? face : face + 0.9, t: lt, scale: KS, run: run < 1, phase: lt * 11, armL: [0.9, 0.3], armR: run < 1 ? [-0.5, 0.2] : [2.6, 0.3], expr: lt > wm ? "joy" : "grin" });
      // the closed case rolls behind her, tipped back on its wheels
      G.roller.visible = true; G.roller.position.copy(kp.clone().add(V(-Math.sin(face) * 0.9, 0, -Math.cos(face) * 0.9))); G.roller.rotation.set(0, face, 0); G.roller.rotateX(-0.45); G.roller.scale.setScalar(0.62);
      P(agent, { pos: V(11.0, 0, -1.9), face: -2.5, t: lt, expr: lt > wm - 0.4 ? "joy" : "grin", armL: [lt > 0.4 ? 2.7 : 0.4, 0.4], armR: [lt > 0.4 ? 2.7 : 0.6, 0.4], jump: lt > 0.4 ? Math.abs(Math.sin(lt * 6)) * 0.12 : 0 });
      G.signs.visible = false; aim(cam, V(lerp(12.2, 12.0, k), 1.75, -6.75), V(lerp(10.25, 10.45, k), 1.15, -2.0), 50);
      clockHUD(sh.t0 + lt, { done: lt > wm });
      if (lt > wm) label([W / 2, 1385], "MADE IT!", (lt - wm) / 0.3, "#5cf28a", 150);
      return R0({ capY: H * 0.82 });
    },
    // 15-16. And the very first thing she did on the plane? / Took her teddy right back out. (the cabin; out he comes)
    plane(lt, sh) {
      const cam = use(G), D = sh.dur + HOLD, s15 = sh.L("s15"), wt = wordAt(sh, "s15", /^took/i, 0.1), k = ease(clamp(lt / D)), CB = G.CAB; G.focus(CB.clone().add(V(-2, 0, 0)), 8);
      G.trolley.visible = false; G.signs.visible = false;
      const seatY = 0.71, kp = V(CB.x - 3.2, seatY - 0.8 * KS + 0.02, 0.18);
      // the case on the middle seat, open, lid against the seat back
      G.suit.position.set(CB.x - 2.0, seatY, 0.12); G.suit.rotation.set(0, -Math.PI / 2, 0); G.suit.scale.setScalar(0.4);
      packed(["camera", "boots", "book", "umbrella", "skates", "laptop"]);
      const out = clamp((lt - wt) / 0.6);
      P(pia, { pos: kp, face: lt < wt ? 0.55 : lerp(0.55, 0.3, eo(out)), t: lt, scale: KS, legs: [-1.45, -1.45], expr: lt < wt ? "smug" : lt > wt + 0.5 ? "joy" : "grin", look: lt < wt ? [0.7, 0.5] : [0, 0],
        armL: lt < wt ? [0.5, 0.2] : [lerp(0.9, 1.25, out), -0.5], armR: lt < wt - 0.3 ? [0.4, 0.2] : lt < wt ? [1.2, -0.1] : [lerp(1.3, 1.25, out), -0.55], tilt: lt > wt + 0.6 ? Math.sin(lt * 1.8) * 0.12 : 0 });
      if (out <= 0) G.placeGrid("teddy", FIN.teddy, 0);
      else { pia.group.updateMatrixWorld(true); G.placeGrid("teddy", FIN.teddy, 0); const a = G.items.teddy.position.clone(), ay = G.items.teddy.rotation.y, b = pia.handW(0).add(pia.handW(1)).multiplyScalar(0.5).add(V(0.02, 0.02, 0.02)), e = eo(out), p = a.lerp(b, e); p.y += Math.sin(e * Math.PI) * 0.25;
        G.place("teddy", p, lerp(ay, 0.3, e), [Math.PI / 2 * e, 0], lerp(0.4, 0.72, e)); }
      if (lt > wt + 0.3) { const pu = 0.4 + 0.2 * Math.sin(lt * 6); G.setHL((x, y) => ITEMS.teddy.cells.some(([a2, b2]) => a2 === x && b2 === y) ? ["#ffd23f", pu] : null); }
      aim(cam, V(CB.x + lerp(-1.3, -1.45, k), lerp(2.7, 2.6, k), lerp(4.2, 3.8, k)), V(CB.x - 2.85, 1.08, 0.1), 42);
      if (lt > wt + 0.5) hearts(pia.headTop().add(V(0.45, -0.1, 0.1)), lt - wt - 0.5, clamp((lt - wt - 0.5) / 0.4));
      if (lt > wt + 0.9) label([W / 2, 175], "WORTH IT.", (lt - wt - 0.9) / 0.3, "#ff7ad9", 130);
      return R0({ capY: H * 0.82, exposure: 1.02 });
    },
  };
  const HOLD = 0.85;   // the plane shot holds this long into the end card's lead, so the last line is read before the card

  // the retro touch: faint 2 px scanlines under every label and caption (drawn first, so text stays sharp on top)
  let scanPat = null; const scan = () => kit.draw((g) => { if (!scanPat) { const c = document.createElement("canvas"); c.width = 4; c.height = 4; const q = c.getContext("2d"); q.fillStyle = "rgba(0,0,20,0.06)"; q.fillRect(0, 2, 4, 2); scanPat = g.createPattern(c, "repeat"); }
    g.save(); g.fillStyle = scanPat; g.fillRect(0, 0, W, H); g.restore(); });
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { scan(); cast.forEach((c) => (c.group.visible = false)); Object.keys(G.items).forEach((k) => { G.items[k].visible = false; G.glowItem(k, null); });
      G.suit.visible = true; G.suit.position.set(0, 0, 0); G.suit.rotation.set(0, 0, 0); G.suit.scale.setScalar(1); G.setLid(1); G.setHL(null); G.roller.visible = false; G.signs.visible = true; G.setDoor(0);
      G.trolley.visible = true; G.trolley.position.copy(TR); G.trolley.rotation.set(0, -0.2, 0); G.confetti(V(0, 0, 0), -1); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { cta: { at: (a, b, wt) => ({ freeText: "ONE SUITCASE. NO SPARE ROOM.", chips: [["BAGGAGE PANIC", AMBER]], tFree: a.t + 0.05, genres: [wt(a, /^baggage/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => {
    if (sh.id === "cta" && lt < HOLD) { const e = tl.shots.find((x) => x.id === "plane"); const r = r0(e, e.dur + lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; }
    const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = () => 0;
  return route;
}
