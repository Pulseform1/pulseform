// THE LAST COOKIE. Christmas Eve, the whole family round one laptop for the yearly Arena Rush final: two players, one
// keyboard, winner gets the last gingerbread cookie. Grandpa Hank (champion three years running, the orange Gecko on the
// arrow keys) against Daisy (seven, her first final, the teal Sparrow on W A S D). Cold open: five seconds left, a gold
// cell on the middle bridge, Grandpa right on top of it; freeze; the room frozen mid-scream. Rewind. The rules (grab
// cells, get hit and you drop some); Grandpa rams her and scoops her cells; her trick: hold a hard turn to drift, let go
// for a boost. Overcharge (cells count double), the gold cell drops, Grandpa goes for it, Daisy grabs a ? pod: Cell
// Magnet. Slow motion: drift, boost, the magnet pulls the gold cell out from under his nose. TIME! P1 wins by five.
// Grandpa wants a recount; Daisy shares the cookie. Every rule shown is the game's (public/games/arena-rush.html).
import * as THREE from "three";
import { createHollyRoom, createFoundry, makeBuggy, ap, S, PAINT } from "../../sets/hollyhome.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";
import { makeScreen } from "./screen.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const tmap = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1] + (t - ks[0][0]) * ((ks[1][1] - ks[0][1]) / (ks[1][0] - ks[0][0])); for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } const n = ks.length - 1; return ks[n][1] + (t - ks[n][0]) * ((ks[n][1] - ks[n - 1][1]) / (ks[n][0] - ks[n - 1][0])); };
// a path through timed points [[u, x, y], ...] (game units), Catmull-Rom; heading from the direction of travel
const track = (K) => { const at = (u) => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(K.length - 1, i + 2)]; const k = (u - p1[0]) / (p2[0] - p1[0]);
    const cr = (a, b, c, d) => { if (k < 0) return b + (c - b) * k; if (k > 1) return c + (c - b) * (k - 1); const t2 = k * k, t3 = t2 * k; return 0.5 * (2 * b + (-a + c) * k + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3); };
    return [cr(p0[1], p1[1], p2[1], p3[1]), cr(p0[2], p1[2], p2[2], p3[2])]; };
  return (u) => { const [x, y] = at(u), [x2, y2] = at(u + 0.02), [x0, y0] = at(u - 0.02); return { x, y, a: Math.atan2(y2 - y0, x2 - x0), sp: Math.hypot(x2 - x0, y2 - y0) / 0.04 }; }; };

// ------------------------------------------------------------------ the family
const BIG = { shadeHead: true };
const DAISY = { ...BIG, h: 0.95, headR: 0.29, bw: 0.4, bh: 0.34, top: "#2f9a5a", bottom: "#d8323a", split: 0.36, pattern: "chevron", patC: "#ffffff", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "headband", hatC: "#d8323a", band: "#ffffff", hair: "pigtails", hairC: "#c8783a", freckles: true, brows: "#8a4a1e" };
const HANK = { ...BIG, h: 1.32, headR: 0.3, bw: 0.58, bh: 0.6, top: "#b8283a", bottom: "#3a3a4a", split: 0.28, pattern: "cardigan", patC: "#f2e6cc", shirt: "#f2e6cc", belt: "#2a2020",
  hat: "none", hair: "sides", hairC: "#e6e6ee", brows: "#bfc0cc", mustache: "#e6e6ee", glasses: "#2a2222", old: true };
const GRAN = { ...BIG, h: 1.24, headR: 0.29, bw: 0.52, bh: 0.56, top: "#7a4ab8", bottom: "#4a3a5a", split: 0.3, pattern: "cardigan", patC: "#f4e8ff", shirt: "#f4e8ff", belt: "#2a2020",
  hat: "none", hair: "bun", hairC: "#dcdce4", brows: "#a8a8b4", glasses: "#7a3a5a", old: true };
const MOM = { ...BIG, h: 1.46, headR: 0.28, bw: 0.48, bh: 0.58, top: "#2f7ad8", bottom: "#3a3a4a", split: 0.3, pattern: "plaid", patC: "#ffffff", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "none", hair: "long", hairC: "#5a3220", brows: "#3a2016" };
const DAD = { ...BIG, h: 1.54, headR: 0.29, bw: 0.56, bh: 0.62, top: "#2f8a4a", bottom: "#2a3a5a", split: 0.3, pattern: "stripes", patC: "#ffd23f", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "none", hair: "tuft", hairC: "#2a2222", brows: "#2a2222" };
const COUS = { ...BIG, h: 1.18, headR: 0.28, bw: 0.46, bh: 0.48, top: "#ff8a2a", bottom: "#2a3a5a", split: 0.32, pattern: "hoodie", patC: "#ffd8b0", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "none", hair: "curly", hairC: "#1a1a2a", brows: "#1a1a2a" };

export async function makeShots(renderer, tl) {
  const room = createHollyRoom(), F = createFoundry();
  const dz = makeBuggy("sparrow", ...PAINT.teal), hk = makeBuggy("gecko", ...PAINT.tangerine); F.scene.add(dz); F.scene.add(hk);
  celShade(room.set); celShade(F.set);
  const R = room.set, G = F.set;
  const kit = makeKit(tl, { R, G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, laughTears: 0, ...o });
  const daisy = mk(DAISY, { res: 1.6 }), daisyHi = mk(DAISY, { res: 3.2 }), hank = mk(HANK, { res: 1.6 }), hankHi = mk(HANK, { res: 3.2 });
  const gran = mk(GRAN, { res: 1.4 }), mom = mk(MOM, { res: 1.4 }), dad = mk(DAD, { res: 1.4 }), cous = mk(COUS, { res: 1.4 });
  const scr = makeScreen();
  const hh = (c) => kit.seatHead(c, 0.55);
  const FX = { grain: 0, vignette: 0.2 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });

  // ================================================================== drawing over the frame
  const NUN = (w, px) => `${w} ${px}px Nunito, 'Luckiest Guy', sans-serif`;
  const strokeText = (g, text, x, y, px, fill, font, lw = 0.18, a = 1, align = "center") => { g.save(); g.globalAlpha = a; g.font = font; g.textAlign = align; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * lw; g.strokeStyle = "#140c22"; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y); g.restore(); };
  // the game's banner: a big word and a line under it; pops in, holds, then goes in one quick fade
  const banner = (title, sub, col, a, y = H * 0.27, px = 128, dur = 1.8) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.14 ? a / 0.14 : 1, f = a > dur - 0.2 ? Math.max(0, (dur - a) / 0.2) : 1, s = a < 0.14 ? 0.55 + 0.45 * k : 1 + 0.03 * Math.sin(a * 18) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = Math.min(k, f); g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.03);
    g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.22; g.strokeStyle = "#140c22"; g.strokeText(title, 0, 0); g.fillStyle = col; g.fillText(title, 0, 0);
    if (sub) { g.font = NUN(900, 54); g.lineWidth = 12; g.strokeText(sub, 0, px * 0.78); g.fillStyle = "#ffffff"; g.fillText(sub, 0, px * 0.78); } g.restore(); }); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x + dx, y + dy, px * s, col, rot, clamp(k * 4)); });
  // the game's floating texts (+10, HIT +15, -4 cells, SUPER DRIFT!): rise and fade, drawn big enough to read on a phone
  const ftext = (p, text, col, px, age, life = 1.1) => { if (age < 0 || age > life) return; kit.draw((g) => { const [x, y] = kit.toScreen(p), k = age / life, s = age < 0.1 ? 0.6 + 4 * age : 1;
    g.font = NUN(900, px * s); const hw = g.measureText(text).width / 2 + 40;
    strokeText(g, text, clamp(x, hw, W - hw), Math.max(400, y - 30 - k * 90), px * s, col, NUN(900, px * s), 0.2, k > 0.75 ? (1 - k) / 0.25 : 1); }); };
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  const speedLines = (k, lt, cx = W / 2, cy = H * 0.5, col = "#ffffff") => k > 0.02 && kit.draw((g) => { g.save(); g.lineCap = "round";
    for (let i = 0; i < 26; i++) { const a = (i * 2.4 + 0.3) % TAU, ph = (lt * 2.6 + hsh(i, 3)) % 1, r0 = 380 + ph * 900, len = 160 + 260 * hsh(i, 5);
      g.globalAlpha = k * 0.55 * Math.sin(ph * Math.PI); g.strokeStyle = col; g.lineWidth = 4 + 6 * hsh(i, 7); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.2); g.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 1.2); g.stroke(); } g.restore(); });
  const whip = (cam, lt, dir = 1, d = 0.2) => { if (lt >= d) return 0; const k = 1 - eo(lt / d); cam.rotateY(dir * k * 0.5); return k; };

  // the duel HUD, like the game's: P1's card on the left (portrait, name, health, score, cells, gadget slot), P2's on the
  // right (mirrored), the timer under them in the middle (orange in the last 15 seconds)
  const face = (g, x, y, r, who) => { g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = who ? "#ffe2c8" : "#ffd9b8"; g.fill(); g.clip();
    g.fillStyle = who ? "#e6e6ee" : "#c8783a"; if (who) { g.beginPath(); g.arc(x - r * 0.95, y - r * 0.1, r * 0.4, 0, TAU); g.arc(x + r * 0.95, y - r * 0.1, r * 0.4, 0, TAU); g.fill(); } else { g.beginPath(); g.arc(x, y - r * 0.85, r * 0.75, 0, TAU); g.fill(); g.fillStyle = "#d8323a"; g.fillRect(x - r, y - r * 0.42, r * 2, r * 0.18); }
    g.restore(); g.save(); g.fillStyle = "#1d1b1f"; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * 0.34, y + r * 0.05, r * 0.1, 0, TAU); g.fill(); }
    if (who) { g.strokeStyle = "#2a2222"; g.lineWidth = r * 0.07; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * 0.34, y + r * 0.05, r * 0.24, 0, TAU); g.stroke(); } g.fillStyle = "#e6e6ee"; g.beginPath(); g.ellipse(x, y + r * 0.45, r * 0.38, r * 0.13, 0, 0, TAU); g.fill(); }
    else { g.strokeStyle = "#1d1b1f"; g.lineWidth = r * 0.07; g.beginPath(); g.arc(x, y + r * 0.35, r * 0.2, 0.2, Math.PI - 0.2); g.stroke(); } g.restore(); };
  const gadIcon = (g, x, y, r, gad) => { g.save(); g.translate(x, y); g.fillStyle = "rgba(255,255,255,.08)"; g.strokeStyle = gad === "magnet" ? "#ffe14a" : "#7a6ab8"; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
    if (gad === "magnet") { g.strokeStyle = "#ffe14a"; g.lineWidth = r * 0.22; g.lineCap = "butt"; g.beginPath(); g.arc(0, -r * 0.05, r * 0.38, Math.PI, 0); g.lineTo(r * 0.38, r * 0.45); g.moveTo(-r * 0.38, -r * 0.05); g.lineTo(-r * 0.38, r * 0.45); g.stroke(); g.strokeStyle = "#ffffff"; g.beginPath(); g.moveTo(r * 0.38, r * 0.3); g.lineTo(r * 0.38, r * 0.45); g.moveTo(-r * 0.38, r * 0.3); g.lineTo(-r * 0.38, r * 0.45); g.stroke(); }
    else if (gad === "roll") { g.font = NUN(900, r); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffe14a"; g.fillText("?", 0, 4); }
    else { g.font = NUN(900, r); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(255,255,255,.35)"; g.fillText("?", 0, 4); } g.restore(); };
  const hud = (o = {}) => kit.draw((g) => { const { timer = "1:30", sc = [0, 0], cells = [0, 0], hot = false, gad = [null, null], hp = [1, 1], a = 1, pulse = [0, 0] } = o; g.save(); g.globalAlpha = a;
    const card = (i) => { const x = i ? W - 30 - 470 : 30, y = 70, w = 470, h = 150, col = i ? PAINT.tangerine[0] : PAINT.teal[0], m = i ? -1 : 1, px0 = i ? x + w - 75 : x + 75, gx = i ? x + 62 : x + w - 62, tx = i ? x + w - 145 : x + 145;
      g.fillStyle = "rgba(16,10,34,.94)"; g.beginPath(); g.roundRect(x, y, w, h, 26); g.fill(); g.lineWidth = 6; g.strokeStyle = col; g.stroke();
      face(g, px0, y + h / 2, 50, i); g.lineWidth = 5; g.strokeStyle = col; g.beginPath(); g.arc(px0, y + h / 2, 50, 0, TAU); g.stroke();
      g.textAlign = i ? "right" : "left"; g.textBaseline = "middle"; g.font = NUN(900, 28); g.fillStyle = col; g.fillText(i ? "P2 · GECKO" : "P1 · SPARROW", tx, y + 32);
      const bw = 200, bx = i ? tx - bw : tx; g.fillStyle = "rgba(255,255,255,.14)"; g.beginPath(); g.roundRect(bx, y + 54, bw, 14, 7); g.fill(); g.fillStyle = hp[i] < 0.35 ? "#ff4a6a" : "#3dff9a"; g.beginPath(); g.roundRect(i ? bx + bw * (1 - hp[i]) : bx, y + 54, bw * hp[i], 14, 7); g.fill();
      const s = 1 + 0.25 * pulse[i]; g.save(); g.translate(tx, y + 106); g.scale(s, s); g.font = NUN(900, 58); g.fillStyle = pulse[i] > 0.05 ? "#ffe14a" : "#ffffff"; g.fillText(String(sc[i]), 0, 0); g.restore();
      const cw = g.measureText ? (g.font = NUN(900, 58), g.measureText(String(sc[i])).width) : 100, cx = i ? tx - cw - 70 : tx + cw + 30;
      g.save(); g.translate(cx + (i ? 0 : 0), y + 108); g.fillStyle = PAINT.teal[0]; g.beginPath(); for (let k = 0; k < 6; k++) { const aa = k / 6 * TAU + Math.PI / 6; g.lineTo(Math.cos(aa) * 13, Math.sin(aa) * 15); } g.closePath(); g.fill(); g.font = NUN(800, 32); g.textAlign = "left"; g.fillStyle = "#bff8ff"; g.fillText(String(cells[i]), 20, 2); g.restore();
      gadIcon(g, gx, y + h / 2, 42, gad[i]); };
    card(0); card(1);
    const tw = 210, tx0 = W / 2 - tw / 2, ty = 236; g.fillStyle = "rgba(16,10,34,.94)"; g.beginPath(); g.roundRect(tx0, ty, tw, 96, 24); g.fill(); g.lineWidth = 6; g.strokeStyle = hot ? "#ff7a18" : "#6a5ab8"; g.stroke();
    g.font = NUN(900, 64); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = hot ? "#ff9a3a" : "#ffffff"; g.fillText(timer, W / 2, ty + 50); g.restore(); });
  const tStr = (s) => { const n = Math.max(0, Math.ceil(s)); return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0"); };

  // ================================================================== the arena
  const C3 = (h) => new THREE.Color(h);
  const DRC = [["#ffffff", "#c8d2ff"], ["#5ee8ff", "#ffffff"], ["#ff2fb3", "#ffb21f"]];   // the game's drift spark colours by level
  const dLvl = (d) => (d > 1.35 ? 2 : d > 0.6 ? 1 : 0);
  // place a buggy from a track at u, with its own drift window [d0, d1] (the body slides out), boost window, magnet window
  const place = (bug, T, u, o = {}) => { const s = T(u); let a = s.a; const dr = o.drift && u >= o.drift[0] && u <= o.drift[1]; if (dr) a += (o.drift[2] ?? -1) * 0.55 * sm(o.drift[0], o.drift[0] + 0.25, u);
    const boost = o.boost && u >= o.boost[0] && u <= o.boost[1] ? 1.2 * (1 - sm(o.boost[1] - 0.3, o.boost[1], u)) : 0, magnet = o.magnet && u >= o.magnet[0] && u <= o.magnet[1] ? 1 : 0;
    bug.visible = true; bug.userData.pose(s.x, s.y, a, { tilt: dr ? (o.drift[2] ?? -1) * 1.2 : 0, t: u, boost, magnet }); bug.userData.ang = a; return { ...s, a, drifting: dr, d: dr ? u - o.drift[0] : 0 }; };
  const rear = (T, u, sd, back = 22) => { const s = T(u), ca = Math.cos(s.a), sa = Math.sin(s.a); return ap(s.x - ca * back - sa * sd * 14, s.y - sa * back + ca * sd * 14, 0.15); };
  // the drift sparks of one buggy over its drift window, and the ring and burst on release
  const sparkFx = (T, u, d0, d1, seed = 1) => { for (let j = 0; j < 16; j++) { const te = Math.floor(u / 0.03) * 0.03 - j * 0.03, age = u - te; if (te < d0 || te > d1 || age < 0) continue; const cols = DRC[dLvl(te - d0)], s = T(te);
      for (const sd of [-1, 1]) { const p0 = rear(T, te, sd); for (let q = 0; q < 5; q++) { const h1 = hsh(te * 100 + seed, sd, q), h2 = hsh(te * 50 + seed, q, sd), lf = 0.3 * (0.6 + 0.7 * h2); if (age > lf) continue; const a = s.a + Math.PI + (h1 - 0.5) * 1.6, v = 9 * (0.35 + 0.65 * h2), d = (1 - Math.exp(-3 * age)) / 3;
          F.sparks.add(V(p0.x + Math.cos(a) * v * d, Math.max(0.05, 0.15 + 2.4 * h1 * age - 4.9 * age * age), p0.z + Math.sin(a) * v * d), C3(cols[q % 2]), 1.8 * (1 - age / lf * 0.5)); } } }
    const age = u - d1; if (age >= 0 && age < 0.5 && d1 - d0 > 0.6) { const s = T(d1), lv = dLvl(d1 - d0), p0 = rear(T, d1, 0); for (let q = 0; q < 26; q++) { const a = s.a + Math.PI + (hsh(q, seed) - 0.5) * 1.8, v = 10 * (0.4 + 0.6 * hsh(q, seed, 2)), d = (1 - Math.exp(-3 * age)) / 3;
        F.sparks.add(V(p0.x + Math.cos(a) * v * d, Math.max(0.05, 0.2 + 3 * hsh(q, 5) * age - 4.9 * age * age), p0.z + Math.sin(a) * v * d), C3(DRC[lv][q % 2]), 2); } } };
  // a cell burst (collect): teal (or gold) sparks flying out of where it was
  const burstFx = (x, y, age, gold = false) => { if (age < 0 || age > 0.45) return; const n = gold ? 22 : 10, c = C3(gold ? "#ffd23f" : "#18f0d0"); for (let q = 0; q < n; q++) { const a = q / n * TAU + hsh(q, x) * 0.5, v = (gold ? 7 : 5) * (0.5 + 0.5 * hsh(q, y)), d = (1 - Math.exp(-4 * age)) / 4;
      F.sparks.add(V(ap(x, y).x + Math.cos(a) * v * d, 0.6 + 2.5 * hsh(q, 3) * age, ap(x, y).z + Math.sin(a) * v * d), c, 2 * (1 - age / 0.45)); } };
  // cells waiting on the floor, each picked up at time tc (or never): [{ x, y, tc, gold }]
  const cellsAt = (list, u) => list.filter((c) => !(c.tc != null && u >= c.tc)).map((c) => ({ x: c.x, y: c.y, gold: c.gold, h: c.h, s: c.s }));
  const SCAT = [[200, 420], [330, 160], [470, 330], [720, 420], [760, 160], [1060, 120], [1180, 300], [1390, 430], [1600, 330], [1700, 620], [1560, 1010], [1250, 1000], [980, 700], [700, 980], [430, 960], [150, 700], [300, 860], [1050, 840 - 120]];
  const loose = (skip = []) => SCAT.filter((_, i) => !skip.includes(i)).map(([x, y]) => ({ x, y }));
  // drivers in their seats: placed after the camera (faces left or right by where the nose points on screen)
  const SIT = 0.3;
  const seat = (bug, c, o = {}) => { if (!bug.visible) return; const sp = bug.userData.seatWorld(), nose = bug.localToWorld(V(1.2, 0.5, 0)), [ax0] = kit.toScreen(sp), [bx0] = kit.toScreen(nose);
    const cam = kit.cur.camera, f = bug.userData.fwd(), v = cam.position.clone().sub(sp); v.y = 0; const back = v.normalize().dot(f) < -0.62;
    return P(c, { pos: sp.add(V(0, -SIT + 0.04, 0)), sit: SIT, dir: Math.abs(bx0 - ax0) < 25 ? (o.dir ?? 1) : bx0 > ax0 ? 1 : -1, armA: [1.4, 0.5], armB: [1.3, 0.5], expr: "determined", back: o.back ?? back, ...o }); };
  const bpos = (bug) => bug.position.clone();
  const chase = (bug, back, side, up, ahead = 3, lookUp = 0.5) => { const f = bug.userData.fwd(), r = V(-f.z, 0, f.x), p = bpos(bug); return [p.clone().addScaledVector(f, -back).addScaledVector(r, side).add(V(0, up, 0)), p.clone().addScaledVector(f, ahead).add(V(0, lookUp, 0))]; };
  const overHank = (cam, back = 4.4, side = -1.6, up = 4.2, fov = 46) => { const f = hk.userData.fwd(), r = V(-f.z, 0, f.x), p = bpos(hk); aim(cam, p.clone().addScaledVector(f, -back).addScaledVector(r, side).add(V(0, up, 0)), p.clone().addScaledVector(f, 3.8).addScaledVector(r, 0.6), fov); };
  const arena = (t, o = {}) => { F.sparks.clear(); F.update(t, o); };
  const done = () => F.sparks.done();
  const hide = () => { dz.visible = false; hk.visible = false; };

  // ================================================================== the room
  // the couch seats (feet on the floor, sitting at cushion height), the family behind and beside
  const SEAT = { daisy: V(-0.15, 0, -1.38), hank: V(0.62, 0, -1.38), gran: V(1.22, 0, -1.45) };
  const STAND = { mom: V(-0.75, 0, -2.2), dad: V(1.55, 0, -2.25), cous: V(-1.25, 0, -1.4) };
  const roomT = (t, st = {}) => { room.update(t, { screen: scr.draw(st) }); };
  // everybody in the room; f(who) gives each one's pose on top of the defaults
  const family = (lt, f = () => ({}), only = null) => {
    const one = (k, c, o) => { if (only && !only.includes(k)) return; P(c, { ...o, ...f(k) }); };
    one("daisy", daisy, { pos: SEAT.daisy, sit: 0.55, dir: 1, expr: "determined", armA: [1.0, 0.7], armB: [1.1, 0.6] });
    one("hank", hank, { pos: SEAT.hank, sit: 0.55, dir: -1, expr: "smug", armA: [1.0, 0.7], armB: [1.1, 0.6] });
    one("gran", gran, { pos: SEAT.gran, sit: 0.55, dir: -1, expr: "happy", armA: [0.5, 0.9], armB: [0.5, 0.9] });
    one("mom", mom, { pos: STAND.mom, dir: 1, expr: "happy", armA: [0.4, 0.4], armB: [0.4, 0.4] });
    one("dad", dad, { pos: STAND.dad, dir: -1, expr: "happy", armA: [0.4, 0.4], armB: [0.4, 0.4] });
    one("cous", cous, { pos: STAND.cous, dir: 1, expr: "happy", armA: [0.4, 0.4], armB: [0.4, 0.4] }); };
  const cheer = (lt, i) => ({ expr: "laugh", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.06, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });
  // half a gingerbread man, drawn in the same ink as the family (side -1 the left half, +1 the right), centred at x, y
  const GB = [[0, 1.55], [0.32, 1.48], [0.42, 1.2], [0.3, 0.95], [0.2, 0.9], [0.35, 0.86], [0.78, 0.82], [0.86, 0.66], [0.78, 0.52], [0.38, 0.5], [0.36, 0.2], [0.58, -0.38], [0.6, -0.58], [0.42, -0.66], [0.26, -0.56], [0.08, -0.2], [0, -0.18]];
  const cookieHalf = (g, x, y, s, side, rot = 0) => { const u = 52 * s; g.save(); g.translate(x, y); g.rotate(rot); g.scale(side * u, -u); g.translate(side * 0.04, -0.45);
    g.beginPath(); GB.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); for (let i = 9; i >= 1; i--) g.lineTo(i % 2 ? 0.03 : -0.02, lerp(-0.18, 1.55, i / 10)); g.closePath();
    g.fillStyle = "#c97f3e"; g.fill(); g.lineWidth = 0.07; g.strokeStyle = "#1d1b1f"; g.lineJoin = "round"; g.stroke();
    g.fillStyle = "#1d1b1f"; g.beginPath(); g.arc(0.17, 1.25, 0.07, 0, TAU); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 0.05; g.beginPath(); g.arc(0.02, 1.1, 0.2, -Math.PI / 2 + 0.3, 0.2, true); g.stroke();
    g.fillStyle = "#e83a4a"; g.beginPath(); g.arc(0.14, 0.68, 0.07, 0, TAU); g.fill(); g.fillStyle = "#3ac85a"; g.beginPath(); g.arc(0.14, 0.38, 0.07, 0, TAU); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = 0.045; g.beginPath(); g.moveTo(0.62, 0.78); g.lineTo(0.68, 0.6); g.lineTo(0.74, 0.76); g.moveTo(0.4, -0.45); g.lineTo(0.47, -0.3); g.lineTo(0.55, -0.47); g.stroke(); g.restore(); };
  const plateP = () => room.plate.localToWorld(V(0, 0.05, 0));
  const lapP = () => room.lap.localToWorld(V(0, 0.2, 0));
  // the laptop keyboard: W A S D lit teal on the left, the arrows lit orange on the right (the duel controls)
  const keysMesh = room.lap.children.find((m) => m.isMesh && m.geometry.type === "PlaneGeometry");
  const keyTex = keysMesh.material.map, KC = keyTex.userData.c, KG = keyTex.userData.g;
  const drawKeys = (lit = 1, press = {}) => { const g = KG; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#2a2c34"; g.fillRect(0, 0, 512, 340);
    const key = (x, y, w, h, txt, col, on) => { g.fillStyle = on ? col : "#14161c"; g.beginPath(); g.roundRect(x, y, w, h, 5); g.fill(); if (txt) { g.font = NUN(900, 18); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = on ? "#10121a" : "#8a8e9a"; g.fillText(txt, x + w / 2, y + h / 2 + 1); } };
    const rows = ["1234567890-=", "QWERTYUIOP[]", "ASDFGHJKL;'", "ZXCVBNM,./"]; rows.forEach((r, ri) => { for (let i = 0; i < r.length; i++) { const ch = r[i], on = lit > 0 && "WASD".includes(ch); key(18 + ri * 10 + i * 37.5, 14 + ri * 38, 33, 32, ch, PAINT.teal[0], on && !(press[ch])); } });
    key(150, 166, 200, 30, "", "#000", false); key(18, 166, 60, 30, "SHIFT", PAINT.teal[0], false);
    const ar = [[420, 204, "▲"], [382, 240, "◀"], [420, 240, "▼"], [458, 240, "▶"]]; ar.forEach(([x, y, s]) => key(x, y, 34, 32, s, PAINT.tangerine[0], lit > 0)); g.fillStyle = "#c8ccd4"; g.fillRect(170, 250, 170, 80); g.restore(); keyTex.needsUpdate = true; };
  drawKeys(0);

  // ================================================================== the match (game units, u = match seconds from the decisive moment)
  // the finish: timer = 5.25 - u. Hank comes down from the top towards the gold cell on the middle bridge; Daisy drifts
  // round the bottom-left press (u -1.3 .. 0.2, long enough for the game's purple-and-orange sparks), lets go and boosts
  // up at it; her Cell Magnet (on since u -0.4) reaches it at u 0.25 and pulls it to her; she has it at u 0.7.
  const timerAt = (u) => 5.25 - u;
  const DZF = track([[-2.6, 300, 860], [-1.9, 420, 880], [-1.3, 500, 845], [-0.9, 560, 880], [-0.5, 640, 905], [-0.1, 735, 885], [0.2, 800, 830], [0.45, 840, 745], [0.7, 868, 660], [1.0, 940, 690], [1.4, 1040, 700]]);
  const HKF = track([[-2.0, 1180, 215], [-1.3, 1060, 240], [-0.6, 975, 330], [0.0, 935, 420], [0.25, 922, 470], [0.7, 905, 555], [1.2, 898, 680], [1.6, 905, 780]]);
  const DZFo = { drift: [-1.3, 0.2, -1], boost: [0.2, 1.15], magnet: [-0.4, 4.6] };
  const goldAt = (u) => { if (u < 0.25) return { x: 900, y: 550 }; const k = clamp((u - 0.25) / 0.45), s = DZF(0.7), e = Math.pow(k, 1.6); return { x: lerp(900, s.x, e), y: lerp(550, s.y + 0, e), h: lerp(0.55, 0.12, Math.min(1, k * 1.6)) }; };
  const finalScene = (t, u, o = {}) => { const g = goldAt(u), cl = [...(u < 0.7 ? [{ x: g.x, y: g.y, gold: true, h: g.h }] : []), ...cellsAt(loose([2, 3, 12, 13]).map((c) => ({ ...c })), u)];
    arena(t, { cellList: cl, hot: 1 }); F.pods[0].visible = false; const D = place(dz, DZF, u, DZFo), K = place(hk, HKF, u, {}); sparkFx(DZF, u, -1.3, 0.2, 3); burstFx(g.x, g.y, u - 0.7, true); done(); return { D, K, g }; };
  const finalHud = (u, o = {}) => hud({ timer: tStr(timerAt(u)), sc: [u >= 0.7 ? 390 : 330, 385], cells: [u >= 0.7 ? 39 : 33, 34], hot: true, gad: [u < -0.4 ? "magnet" : null, null], pulse: [u >= 0.7 ? Math.exp(-(u - 0.7) * 4) : 0, 0], ...o });

  const SH = {
    // 1. Five seconds left. One gold cell. And the last gingerbread cookie on the line. (the gold cell on the bridge, Grandpa
    // bearing down on it, Daisy boosting in with the magnet on; it all freezes)
    hook(lt, sh, t) {
      const cam = use(G), D = sh.dur, fz = Math.max(1.4, wordAt(sh, "h1", /^cookie/i, 0.85) - 0.1), u = lt < fz ? lerp(-0.65, 0.3, lt / fz) : 0.3;
      const { g } = finalScene(lt < fz ? t : fz + sh.t0, u);
      const mid = ap(870, 600, 0), k = ease(clamp(lt / D));
      if (lt < fz) { const dp = bpos(dz), gp0 = ap(900, 550, 0.4), dir = gp0.clone().sub(dp).setY(0).normalize(), rt = V(-dir.z, 0, dir.x); aim(cam, dp.clone().addScaledVector(dir, -lerp(5.5, 4.8, k)).addScaledVector(rt, -1.2).add(V(0, lerp(4.2, 3.8, k), 0)), dp.clone().lerp(gp0, 0.36).add(V(0, 0.2, 0)), 52); }
      else { const l = lt - fz, kk = ease(clamp(l / (D - fz))); overHank(cam, lerp(4.8, 4.3, kk), lerp(-2.0, -1.5, kk), lerp(4.6, 4.2, kk), 48); }
      seat(dz, daisyHi, { expr: "determined" }); seat(hk, hankHi, { expr: "grin" });
      finalHud(u);
      const gp = ap(g.x, g.y, 1.4), w5 = wordAt(sh, "h1", /^five/i, 0.1), wg = wordAt(sh, "h1", /^gold/i, 0.35);
      if (lt > wg - 0.1 && lt < fz) label(gp, "GOLD CELL", (lt - wg) / 0.4, "#ffd23f", 66, 0, -40);
      if (lt > fz) { const l = lt - fz; flash(0.6 * (1 - l / 0.25)); label(bpos(hk).add(V(0, 1.9, 0)), "GRANDPA", (l - 0.15) / 0.4, PAINT.tangerine[0], 70, 0, -30); label(ap(g.x, g.y, 1.0), "GOLD CELL", (l - 0.1) / 0.4, "#ffd23f", 56, -190, 0); label(bpos(dz), "DAISY", (l - 0.3) / 0.4, PAINT.teal[0], 66, 0, 90); }
      return R0({ capY: H * 0.8, post: lt > fz ? dofTo(ap(900, 550, 0.5), 0.0004, 0.005) : {} });
    },
    // 2. Grandpa versus a seven-year-old. (the living room, frozen mid-scream: everyone leaning at the laptop, the cookie)
    hookroom(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); roomT(sh.t0, { t: 40, cars: [], timer: "0:05", sc: [330, 385], hot: true });
      const c = SEAT.daisy.clone().lerp(SEAT.hank, 0.5); aim(cam, c.clone().add(V(lerp(-0.45, -0.3, k), lerp(1.3, 1.25, k), lerp(3.1, 2.8, k))), c.clone().add(V(0.1, 0.95, 0)), 46);
      family(0, (w) => ({ daisy: { expr: "determined", armA: [1.3, 0.5], armB: [1.4, 0.4], tilt: 0.12 }, hank: { expr: "grin", armA: [1.3, 0.4], armB: [1.4, 0.5], tilt: -0.1 }, gran: { expr: "shock", armA: [2.2, 0.8], armB: [2.1, 0.8] },
        mom: { expr: "shock", armA: [2.4, 0.5], armB: [2.5, 0.4] }, dad: { expr: "worried", armA: [2.0, 1.2], armB: [2.0, 1.2] }, cous: { expr: "surprised", armA: [2.6, 0.3], armB: [0.5, 0.4] } }[w]));
      flash(0.5 * (1 - lt / 0.2));
      label(hh(hank).add(V(0, 0.42, 0)), "GRANDPA", (lt - 0.1) / 0.4, PAINT.tangerine[0], 62, 0, -10);
      const sv = wordAt(sh, "h2", /^seven/i, 0.6); label(hh(daisy).add(V(0, 0.42, 0)), "AGE 7", (lt - sv + 0.1) / 0.4, PAINT.teal[0], 62, 0, -10);
      return R0({ capY: H * 0.8, post: dofTo(hh(daisy), 0.0006, 0.006) });
    },
    // 3. Rewind to the start. (the match runs backwards, high over the arena)
    rewind(lt, sh, t) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), u = lerp(0.3, -2.6, Math.pow(clamp(lt / (D - 0.1)), 0.8));
      const { g } = finalScene(t, u); aim(cam, ap(lerp(880, 900, k), lerp(1500, 1650, k), lerp(24, 30, k)), ap(890, 560, 0), 52);
      seat(dz, daisy); seat(hk, hank); hud({ timer: tStr(lerp(5, 90, sm(0, D, lt))), sc: [Math.round(lerp(330, 0, sm(0, D, lt)) / 10) * 10, Math.round(lerp(385, 0, sm(0, D, lt)) / 5) * 5], cells: [Math.round(lerp(33, 0, sm(0, D, lt))), Math.round(lerp(34, 0, sm(0, D, lt)))] });
      rewindFx(Math.sin(clamp(lt / D) * Math.PI) * 0.9 + 0.1, lt); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, H * 0.47, 90, "#ffffff", 0, 1));
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.7 });
    },
    // 4. Christmas Eve. The whole family, one computer, and the big Arena Rush final. (the room, the tree, the snow)
    room(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); roomT(t, { t, timer: "1:30", sc: [0, 0], banner: "ARENA RUSH" });
      aim(cam, V(lerp(1.6, 1.1, k), lerp(1.75, 1.55, k), lerp(3.6, 2.9, k)), V(lerp(0.0, 0.25, k), 1.1, -1.8), 50);
      family(lt, (w) => ({ daisy: { look: [0, -0.4] }, hank: { look: [0, -0.4] }, mom: { expr: "smile" }, dad: { expr: "smile", armA: [1.6, 1.4] }, cous: { expr: "happy", bounce: Math.abs(Math.sin(lt * 6)) * 0.03 } }[w]));
      const ce = wordAt(sh, "s1", /^christmas/i, 0.05), ar = wordAt(sh, "s1", /^arena/i, 0.75);
      kit.draw((g) => { kit.ink(g, "CHRISTMAS EVE", W / 2, H * 0.2, 110 * (0.7 + 0.3 * eo((lt - ce) * 3)), "#ffffff", -0.04, clamp((lt - ce) * 5) * clamp((ar - 0.15 - lt) * 5)); });
      if (lt > ar - 0.1) kit.draw((g) => { const a = clamp((lt - ar) * 5), s = 0.7 + 0.3 * eo((lt - ar) * 3); kit.ink(g, "ARENA RUSH", W / 2, H * 0.17, 130 * s, "#18f0d0", -0.05, a); kit.ink(g, "FAMILY FINAL", W / 2, H * 0.24, 96 * s, "#ff9a3a", -0.05, a); });
      return R0({ capY: H * 0.8 });
    },
    // 5. Winner gets the last gingerbread cookie. (close on the plate)
    cookie(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); roomT(t, { t, timer: "1:30" });
      const p = plateP(); aim(cam, p.clone().add(V(lerp(0.15, 0.08, k), lerp(0.42, 0.34, k), lerp(0.75, 0.6, k))), p.clone().add(V(0, 0.0, 0)), 40);
      family(lt, (w) => ({ daisy: { expr: "happy", look: [0.3, -0.6] }, hank: { expr: "grin", look: [-0.3, -0.6] } }[w] || {}), ["daisy", "hank", "gran"]);
      const la = wordAt(sh, "s2", /^last/i, 0.4); kit.sparkle(p.clone().add(V(0, 0.06, 0)), lt, sm(la - 0.1, la + 0.3, lt), 170);
      label(p.clone().add(V(0, 0.2, 0)), "THE LAST COOKIE", (lt - la) / 0.5, "#ffd23f", 78, 0, 40);
      return R0({ capY: H * 0.8, post: dofTo(p, 0.0012, 0.012) });
    },
    // 6. Grandpa Hank. Champion three years running. (smug, polishing his glasses on his cardigan)
    hank(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); roomT(t, { t, timer: "1:30" });
      family(lt, (w) => ({ hank: { expr: "smug", armA: [1.0, 0.7], armB: lt > 0.6 ? [2.6 + Math.sin(lt * 7) * 0.08, 0.3] : [1.1, 0.6] } }[w] || {}), ["hank", "gran", "daisy"]);
      const hp = hh(hank); aim(cam, hp.clone().add(V(lerp(0.35, 0.25, k), lerp(-0.05, 0.0, k), lerp(3.0, 2.7, k))), hp.clone().add(V(0, -0.3, 0)), 40);
      const ch = wordAt(sh, "s3", /^champion/i, 0.4), th = wordAt(sh, "s3", /^three/i, 0.6);
      label(hh(hank).add(V(0, 0.45, 0)), "GRANDPA HANK", (lt - 0.05) / 0.4, PAINT.tangerine[0], 70, 0, -10);
      if (lt > th - 0.1) { kit.draw((g) => { const x = W / 2, y = 1200; for (let i = 0; i < 3; i++) { const a = clamp((lt - th - i * 0.12) * 5), s = 0.6 + 0.4 * eo((lt - th - i * 0.12) * 4); if (a <= 0) continue; g.save(); g.globalAlpha = a; g.translate(x + (i - 1) * 150, y); g.scale(s * 1.3, s * 1.3);
          g.fillStyle = "#ffd23f"; g.strokeStyle = "#1d1b1f"; g.lineWidth = 7; g.beginPath(); g.moveTo(-38, -50); g.lineTo(38, -50); g.quadraticCurveTo(36, 10, 0, 18); g.quadraticCurveTo(-36, 10, -38, -50); g.fill(); g.stroke(); g.fillRect(-8, 18, 16, 22); g.strokeRect(-8, 18, 16, 22); g.beginPath(); g.roundRect(-28, 40, 56, 16, 4); g.fill(); g.stroke(); g.restore(); } });
        kit.draw((g) => { const a = clamp((lt - th - 0.3) / 0.4); kit.ink(g, "3 YEARS RUNNING", W / 2, 1360, 70 * (0.6 + 0.4 * eo(a * 3)), "#ffffff", -0.04, clamp(a * 4)); }); }
      kit.sparkle(hh(hank).add(V(0.1, 0.05, 0)), lt, sm(ch - 0.1, ch + 0.3, lt) * 0.8, 200);
      return R0({ capY: H * 0.82, post: dofTo(hh(hank), 0.0008, 0.008) });
    },
    // 7. Daisy. Age seven. Her very first final. (determined, cracking her knuckles)
    daisy(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); roomT(t, { t, timer: "1:30" });
      const sv = wordAt(sh, "s4", /^seven/i, 0.35), fi = wordAt(sh, "s4", /^first/i, 0.75);
      family(lt, (w) => ({ daisy: { expr: lt > fi ? "determined" : "smile", armA: [1.9, 1.6 + Math.sin(lt * 12) * 0.1], armB: [1.9, 1.6 - Math.sin(lt * 12) * 0.1] } }[w] || {}), ["daisy", "hank", "cous"]);
      const hp = hh(daisy); aim(cam, hp.clone().add(V(lerp(-0.6, -0.5, k), lerp(-0.02, 0.0, k), lerp(2.3, 2.05, k))), hp.clone().add(V(0, -0.2, 0)), 40);
      label(hh(daisy).add(V(0, 0.42, 0)), "DAISY", (lt - 0.05) / 0.4, PAINT.teal[0], 72, 0, -10);
      if (lt > sv - 0.1) kit.draw((g) => { const a = clamp((lt - sv) / 0.4); kit.ink(g, "AGE 7", 215, 980, 84 * (0.6 + 0.4 * eo(a * 3)), "#ffffff", -0.12, clamp(a * 4)); });
      if (lt > fi - 0.1) label(hh(daisy).add(V(0, -0.6, 0)), "FIRST FINAL", (lt - fi) / 0.4, "#ffd23f", 70, 0, 0);
      return R0({ capY: H * 0.84, post: dofTo(hh(daisy), 0.0008, 0.008) });
    },
    // 8. Two players. One keyboard. (over their shoulders: the game on the screen, W A S D and the arrows lighting up)
    keys(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); const ok = wordAt(sh, "s5", /^one/i, 0.5);
      roomT(t, { t, cars: [{ x: 300 + lt * 60, y: 860, a: 0, paint: "teal", kind: "sparrow", tag: "P1" }, { x: 1500 - lt * 60, y: 240, a: Math.PI, paint: "tangerine", kind: "gecko", tag: "P2" }], cells: SCAT.map(([x, y]) => ({ x, y })), timer: "1:30", sc: [0, 0], banner: lt < ok ? "" : "GO!" });
      drawKeys(lt > ok - 0.05 ? 1 : 0, { W: Math.sin(lt * 9) > 0.3, D: Math.sin(lt * 7) > 0.6 });
      const L = lapP(); aim(cam, L.clone().add(V(lerp(0.1, 0.04, k), lerp(0.55, 0.45, k), lerp(-0.95, -0.78, k))), L.clone().add(V(0, -0.08, 0.05)), 46);
      family(lt, (w) => ({ daisy: { back: true, armA: [1.5, 0.3], armB: [1.6, 0.3] }, hank: { back: true, armA: [1.6, 0.3], armB: [1.5, 0.3] } }[w]), ["daisy", "hank"]);
      const tw = wordAt(sh, "s5", /^two/i, 0.1);
      const kp = (x, y) => room.lap.localToWorld(V(x, 0.03, y));
      kit.draw((g) => { const a1 = clamp((lt - ok) / 0.35), a2 = clamp((lt - ok - 0.15) / 0.35); kit.ink(g, "P1: W A S D", 300, 1005, 66 * (0.6 + 0.4 * eo(a1 * 3)), PAINT.teal[0], -0.04, clamp(a1 * 4)); kit.ink(g, "P2: ARROWS", 790, 1470, 66 * (0.6 + 0.4 * eo(a2 * 3)), PAINT.tangerine[0], -0.04, clamp(a2 * 4)); });
      return R0({ capY: H * 0.84 });
    },
    // 9. Hover buggies. Grab energy cells for points. Get hit, and you drop some. (the arena; Daisy scoops a row of cells;
    // Grandpa bumps her and two of hers pop out)
    rules(lt, sh, t) {
      const cam = use(G), D = sh.dur, gh = wordAt(sh, "s6", /^hit/i, 0.7), u = lt;
      const DZT = track([[-1, 130, 1000], [0, 230, 995], [1, 380, 1000], [2, 530, 1002], [3, 680, 990], [4, 790, 960], [5, 810, 900]]);
      const bumpU = gh + 0.05, bx = DZT(bumpU).x, HKT = track([[-1, bx + 250, 760], [bumpU - 1.2, bx + 160, 820], [bumpU - 0.4, bx + 60, 930], [bumpU, bx + 10, 975], [bumpU + 0.5, bx + 40, 900], [bumpU + 1.5, bx + 160, 780]]);
      const row = [310, 380, 450, 520].map((x, i) => { const tc = (x - 230) / 150; return { x, y: 998, tc }; });
      const pop = [0, 1].map((i) => { const a = 0.9 + i * 1.3, age = u - bumpU; return age < 0 ? null : { x: DZT(bumpU).x + Math.cos(a) * 110 * (1 - Math.exp(-3 * age)), y: DZT(bumpU).y + Math.sin(a) * 110 * (1 - Math.exp(-3 * age)) }; }).filter(Boolean);
      arena(t, { cellList: [...cellsAt(row, u), ...pop, ...loose([13, 14])] }); F.pods[4].visible = false; place(dz, DZT, u); place(hk, HKT, u, { boost: [bumpU - 0.6, bumpU] }); row.forEach((c) => burstFx(c.x, c.y, u - c.tc)); done();
      const k = ease(clamp(lt / D)), dx = DZT(u).x; aim(cam, ap(dx + 260, 1060, 4.6), ap(dx - 40, 985, 0.2), 48);
      seat(dz, daisy, { expr: u > bumpU ? "shock" : "happy" }); seat(hk, hank, { expr: u > bumpU ? "laugh" : "grin" });
      hud({ timer: tStr(78 - lt), sc: [40 + 10 * row.filter((c) => u >= c.tc).length - (u > bumpU ? 20 : 0), 60 + (u > bumpU ? 15 : 0)], cells: [4 + row.filter((c) => u >= c.tc).length - (u > bumpU ? 2 : 0), 6] });
      row.forEach((c) => ftext(ap(c.x, c.y, 1.2), "+10", "#7ffff0", 58, u - c.tc, 0.8));
      ftext(bpos(dz).add(V(0, 1.5, 0)), "-2 cells", "#ff8a9a", 54, u - bumpU, 1.1); ftext(bpos(hk).add(V(0, 1.6, 0)), "HIT +15", "#ffe14a", 60, u - bumpU - 0.05, 1.1);
      const hv = wordAt(sh, "s6", /^hover/i, 0.05); label(bpos(dz).add(V(0, 1.6, 0)), "HOVER-BUGGIES", (lt - hv) / 0.4 * clamp((1.6 - lt) / 0.2), "#ffffff", 70, 0, -230);
      return R0({ capY: H * 0.8 });
    },
    // 10. Grandpa rams Daisy. Her cells go flying, and he scoops them right up. (his boost, the hit, four cells flying, him
    // sweeping through them)
    ram(lt, sh, t) {
      const cam = use(G), D = sh.dur, hitU = wordAt(sh, "s8", /^rams/i, 0.2) + 0.15, u = lt;
      const DZT = track([[0, 1650, 1010], [hitU, 1440, 1005], [hitU + 0.3, 1395, 1040], [hitU + 1.0, 1330, 1030], [hitU + 2.5, 1180, 1000]]);
      const HKT = track([[0, 1250, 900], [hitU - 0.6, 1330, 935], [hitU, 1415, 990], [hitU + 0.45, 1460, 1035], [hitU + 1.05, 1520, 1045], [hitU + 1.7, 1585, 1010], [hitU + 2.4, 1600, 950], [hitU + 3.6, 1540, 900]]);
      const land = [[1475, 1042, hitU + 0.5], [1525, 1046, hitU + 1.07], [1588, 1006, hitU + 1.72], [1380, 945, null]];
      const hp = DZT(hitU), flying = land.map(([x, y, tc], i) => { const age = u - hitU; if (age < 0) return null; if (tc != null && u >= tc) return null; const e = 1 - Math.exp(-4.5 * age); return { x: lerp(hp.x, x, e), y: lerp(hp.y, y, e), h: 0.55 + Math.max(0, 2.2 * Math.sin(Math.min(1, age / 0.5) * Math.PI)) }; }).filter(Boolean);
      arena(t, { cellList: [...flying, ...loose([10, 11])] }); place(dz, DZT, u); place(hk, HKT, u, { boost: [hitU - 0.8, hitU + 0.1] });
      land.forEach(([x, y, tc]) => tc != null && burstFx(x, y, u - tc)); if (u > hitU && u < hitU + 0.4) for (let q = 0; q < 20; q++) { const a = q / 20 * TAU, age = u - hitU, d = age * 8; F.sparks.add(V(ap(hp.x, hp.y).x + Math.cos(a) * d, 0.5 + hsh(q) * 0.8, ap(hp.x, hp.y).z + Math.sin(a) * d), C3("#ffffff"), 2 * (1 - age / 0.4)); } done();
      const k = ease(clamp(lt / D)), c0 = bpos(dz).lerp(bpos(hk), u < hitU ? 0.5 : lerp(0.5, 0.92, sm(hitU + 0.1, hitU + 1.2, u))).setY(0); aim(cam, c0.clone().add(V(-1.0, 9.5, 6.0)), c0.clone().add(V(0, 0, -0.9)), 50); if (u > hitU && u < hitU + 0.3) shake(cam, 0.06, lt);
      seat(dz, daisyHi, { expr: u > hitU ? "shock" : "determined", sweat: u > hitU ? 1 : 0 }); seat(hk, hankHi, { expr: u > hitU ? "laugh" : "grin", laughTears: u > hitU + 0.6 ? 1 : 0 });
      const got = land.filter(([, , tc]) => tc != null && u >= tc).length;
      hud({ timer: tStr(52 - lt), sc: [u > hitU ? 230 : 270, (u > hitU ? 235 : 220) + got * 10], cells: [u > hitU ? 23 : 27, 19 + got], hp: [u > hitU ? 0.45 : 1, 1] });
      ftext(bpos(dz).add(V(0, 1.6, 0)), "-4 cells", "#ff8a9a", 58, u - hitU, 1.2); ftext(bpos(hk).add(V(0, 1.7, 0)), "HIT +15", "#ffe14a", 64, u - hitU - 0.05, 1.1);
      land.forEach(([x, y, tc]) => tc != null && ftext(ap(x, y, 1.0), "+10", "#7ffff0", 58, u - tc, 0.8));
      return R0({ capY: H * 0.8 });
    },
    // 11. But Daisy knows a trick. Hold a hard turn to drift, then let go for a mini boost. (beside her round a corner, the
    // sparks white, blue, then pink and orange; she lets go: SUPER DRIFT!, the flame)
    drift(lt, sh, t) {
      const cam = use(G), D = sh.dur, ho = wordAt(sh, "s10", /^hold/i, 0.35), lg = wordAt(sh, "s10", /^go/i, 0.75);
      const u = tmap([[0, -2.2], [ho, -1.45], [lg, 0.15], [D, 0.15 + (D - lg) * 0.8]])(lt);
      const DZT = DZF; arena(t, { cellList: loose([13, 14, 16]) }); const S0 = place(dz, DZT, u, { drift: [-1.3, 0.2, -1], boost: [0.2, 1.15] }); hk.visible = false; sparkFx(DZT, u, -1.3, 0.2, 7); done();
      const k = ease(clamp(lt / D)), [cp] = chase(dz, lerp(3.2, 3.4, k), lerp(-4.2, -4.0, k), lerp(2.4, 2.5, k)); aim(cam, cp, bpos(dz).add(V(0, 0.3, 0)).addScaledVector(dz.userData.fwd(), lerp(0.4, 1.2, k)), 50); hand(cam, 0.03, lt);
      seat(dz, daisyHi, { expr: lt < ho ? "smug" : u > 0.2 ? "laugh" : "determined", armA: [1.7, 0.6], armB: [1.2, 0.5] });
      hud({ timer: tStr(31 - lt), sc: [260, 335], cells: [26, 31] });
      // the key she holds (D, a hard right... here A: a hard left on W A S D), drawn big, then let go
      const held = u > -1.4 && u < 0.2, ka = sm(ho - 0.3, ho, lt) * (1 - sm(lg + 0.6, lg + 0.9, lt));
      if (ka > 0) kit.draw((g) => { const x = W / 2, y = H * 0.66, s = 120, dn = held ? 10 : 0; g.save(); g.globalAlpha = ka; g.fillStyle = "#0e0a1e"; g.beginPath(); g.roundRect(x - s / 2, y - s / 2 + 14, s, s, 20); g.fill(); g.fillStyle = held ? PAINT.teal[0] : "#f4f6ff"; g.beginPath(); g.roundRect(x - s / 2, y - s / 2 + dn, s, s, 20); g.fill(); g.lineWidth = 7; g.strokeStyle = "#0e0a1e"; g.stroke();
        g.font = NUN(900, 72); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#0e0a1e"; g.fillText("A", x, y + dn + 4); g.restore(); strokeText(g, u < 0.2 ? "HOLD" : "LET GO!", x, y + 120, 60, u < 0.2 ? "#ffffff" : "#ffe14a", NUN(900, 60), 0.2, ka); });
      const lv = held ? dLvl(u + 1.3) : -1; if (held && lv > 0) label(rear(DZT, u, 0).add(V(0, 0.2, 0)), lv === 2 ? "PINK!" : "BLUE", 1, lv === 2 ? "#ff6ad0" : "#5ee8ff", 70, 0, 70);
      ftext(bpos(dz).add(V(0, 1.7, 0)), "SUPER DRIFT!", "#ff8ad8", 70, u - 0.2, 1.1); if (u > 0.2) speedLines(sm(0.2, 0.4, u) * (1 - sm(0.9, 1.1, u)), lt);
      return R0({ capY: H * 0.84 });
    },
    // 12. Last fifteen seconds. Overcharge! Every cell counts double. (high over the arena; the timer goes orange)
    overcharge(lt, sh, t) {
      const cam = use(G), D = sh.dur, oc = wordAt(sh, "s11", /^overcharge/i, 0.4), u = -11 + lt;
      const DZT = track([[-13, 300, 820], [-11, 560, 860], [-9, 760, 760]]), HKT = track([[-13, 1500, 300], [-11, 1260, 240], [-9, 1000, 300]]);
      arena(t, { cellList: loose([]), hot: lt > oc ? 1 : 0 }); place(dz, DZT, u); place(hk, HKT, u); done();
      const k = ease(clamp(lt / D)); aim(cam, ap(lerp(-350, -250, k), lerp(600, 580, k), lerp(16, 14.5, k)), ap(700, 550, 0), 52);
      seat(dz, daisy); seat(hk, hank, { expr: "smug" });
      hud({ timer: tStr(lt < oc ? 15.9 - lt * 0.3 : 15), sc: [300, 365], cells: [30, 32], hot: lt > oc });
      banner("OVERCHARGE!", "Cells count double", "#ff9a3a", lt - oc, H * 0.3, 112, D - oc + 0.3);
      if (lt > oc) flash(0.35 * (1 - (lt - oc) / 0.25), "#ffb060");
      return R0({ capY: H * 0.8 });
    },
    // 13. A gold cell drops in the middle, and Grandpa goes straight for it. (it lands on the middle bridge; his Gecko turns
    // at it and boosts)
    gold(lt, sh, t) {
      const cam = use(G), D = sh.dur, dr = wordAt(sh, "s12", /^drops/i, 0.25), gr = wordAt(sh, "s12", /^grandpa/i, 0.6), u = lt;
      const HKT = track([[0, 1250, 250], [gr - 0.6, 1130, 230], [gr, 1020, 270], [gr + 0.8, 975, 360], [gr + 1.6, 935, 440], [gr + 2.6, 905, 520]]);
      const land = Math.max(0, u - dr), h = land < 0.35 ? lerp(6, 0.55, Math.pow(land / 0.35, 2)) : 0.55;
      arena(t, { cellList: [...(u > dr ? [{ x: 900, y: 550, gold: true, h }] : []), ...loose([2, 3, 4])], hot: 1 }); F.pods[0].visible = false; place(hk, HKT, u, { boost: [gr + 0.1, gr + 1.2] }); dz.visible = false; burstFx(900, 550, land - 0.35, true); done();
      const k = ease(clamp(lt / D)), lk = ap(900, 550, 0.5).lerp(bpos(hk), sm(gr - 0.5, gr + 1.0, lt) * 0.45);
      aim(cam, ap(lerp(820, 800, k), lerp(690, 700, k), lerp(2.5, 2.9, k)), lk, 50);
      seat(hk, hankHi, { expr: lt > gr ? "grin" : "smug" });
      hud({ timer: tStr(12 - lt * 0.8), sc: [310, 385], cells: [31, 34], hot: true });
      if (lt > dr + 0.3 && lt < gr) label(ap(900, 550, 1.2), "GOLD CELL", (lt - dr - 0.3) / 0.4, "#ffd23f", 74, 0, 230);
      if (lt > gr) label(bpos(hk).add(V(0, 1.9, 0)), "GRANDPA", (lt - gr) / 0.4 * clamp((D - 0.1 - lt) / 0.2 + 1), PAINT.tangerine[0], 62, 0, -20);
      if (lt > gr + 0.1) speedLines(0.4 * sm(gr, gr + 0.3, lt), lt);
      return R0({ capY: H * 0.8 });
    },
    // 14. Daisy grabs a gadget pod. Cell Magnet! (she drives through the ? pod on the left bridge; the slot rolls; CELL MAGNET)
    pod(lt, sh, t) {
      const cam = use(G), D = sh.dur, gp = wordAt(sh, "s14", /^pod/i, 0.45), cm = wordAt(sh, "s14", /^cell/i, 0.6), u = lt - gp;
      const DZT = track([[-1.2, 380, 300], [0, 375, 550], [0.6, 400, 720], [1.4, 480, 840]]);
      arena(t, { cellList: loose([0, 1, 2]), hot: 1 }); F.pods[1].visible = u < 0; place(dz, DZT, u); hk.visible = false;
      if (u > 0 && u < 0.5) for (let q = 0; q < 24; q++) { const a = q / 24 * TAU, d = u * 9; F.sparks.add(V(ap(375, 550).x + Math.cos(a) * d, 0.75 + (hsh(q) - 0.5) * u * 4, ap(375, 550).z + Math.sin(a) * d), C3(["#a77bff", "#ffe14a", "#ffffff"][q % 3]), 2 * (1 - u / 0.5)); }
      done(); const k = ease(clamp(lt / D)); const dzy = DZT(u).y; aim(cam, ap(lerp(420, 470, k), Math.max(lerp(800, 830, k), dzy + 300), lerp(4.0, 4.6, k)), bpos(dz).lerp(ap(375, 550, 0), 0.4 * (1 - sm(0, 0.8, u))).add(V(0, 0.4, 0)), 50);
      seat(dz, daisyHi, { expr: lt > cm ? "laugh" : "determined" });
      const roll = u > 0 && lt < cm; hud({ timer: tStr(9 - lt * 0.5), sc: [320, 385], cells: [32, 34], hot: true, gad: [roll ? (Math.floor(lt * 12) % 2 ? "roll" : null) : lt > cm ? "magnet" : null, null], pulse: [0, 0] });
      banner("CELL MAGNET", "Pulls nearby cells to you", "#ffe14a", lt - cm, H * 0.235, 110, D - cm + 0.3);
      return R0({ capY: H * 0.8 });
    },
    // 15. Drift. Boost. And the magnet pulls the gold cell right out from under his nose. (slow motion: the end of her drift,
    // the flame, the yellow rings reaching the cell, the cell sliding away from his nose to her; +60)
    slowmo(lt, sh, t) {
      const cam = use(G), D = sh.dur, wb = wordAt(sh, "s15", /^boost/i, 0.2), wm = wordAt(sh, "s15", /^magnet/i, 0.4), wn = wordAt(sh, "s15", /^nose/i, 0.9);
      const u = tmap([[0, -0.6], [wb, 0.2], [wm, 0.3], [wn, 0.62], [wn + 0.4, 0.72], [D, 0.72 + (D - wn - 0.4) * 0.4]])(lt);
      const { g } = finalScene(sh.t0 + u, u);
      const k = ease(clamp(lt / D)), mid = ap(lerp(800, 870, k), lerp(760, 640, sm(wb, wn, lt)), 0);
      if (lt < wm - 0.15) { const [cp] = chase(dz, 4.2, -2.6, 3.0); aim(cam, cp, bpos(dz).addScaledVector(dz.userData.fwd(), 1.2).add(V(0, 0.3, 0)), 50); }
      else if (lt < wn + 0.3) { const kk = ease(clamp((lt - wm) / (wn + 0.3 - wm))); overHank(cam, lerp(4.6, 4.0, kk), lerp(-1.8, -2.2, kk), lerp(4.4, 4.9, kk), lerp(48, 45, kk)); }
      else { const f = hk.userData.fwd(), r = V(-f.z, 0, f.x), p = bpos(hk), kk = ease(clamp((lt - wn - 0.3) / (D - wn - 0.3))); aim(cam, p.clone().addScaledVector(f, lerp(3.4, 3.0, kk)).addScaledVector(r, lerp(-1.6, -1.3, kk)).add(V(0, lerp(1.7, 1.6, kk), 0)), p.clone().add(V(0, 0.9, 0)).addScaledVector(r, 0.15), 44); }
      seat(dz, daisyHi, { expr: u > 0.7 ? "laugh" : "determined" }); seat(hk, hankHi, { expr: u > 0.45 ? "shock" : "grin", sweat: u > 0.45 ? 1 : 0 });
      finalHud(u);
      ftext(bpos(dz).add(V(0, 1.7, 0)), "SUPER DRIFT!", "#ff8ad8", 70, (lt - wb) * 1.0, 1.0);
      
      ftext(bpos(dz).add(V(0, 1.6, 0)), "+60", "#ffd23f", 92, (lt - (wn + 0.25)) * 0.8, 1.2);
      if (lt > wn + 0.25) flash(0.3 * (1 - (lt - wn - 0.25) / 0.25), "#fff2b0");
      return R0({ capY: H * 0.82, fx: { vignette: 0.35 }, post: dofTo(ap(g.x, g.y, 0.5), 0.0004, 0.005) });
    },
    // 16. Time! (the timer hits 0:00, TIME!)
    time(lt, sh, t) {
      const cam = use(G), D = sh.dur, u = 5.25 - 0.2 + lt * 0.4; finalScene(t, u);
      aim(cam, ap(560, 640, 6.5), ap(930, 620, 0), 50); seat(dz, daisy, { expr: "laugh" }); seat(hk, hank, { expr: "shock" });
      finalHud(5.25); banner("TIME!", "", "#ffffff", lt + 0.15, H * 0.36, 170, D + 0.5); flash(0.4 * (1 - lt / 0.2));
      return R0({ capY: H * 0.8 });
    },
    // 17. Daisy wins, by five points! (the game's results: P1 wins!, the table, 390 to 385)
    results(lt, sh, t) {
      const cam = use(G), D = sh.dur; finalScene(t, 6 + lt * 0.3); aim(cam, ap(890, 1000, 10), ap(900, 560, 0), 52); seat(dz, daisy, { expr: "laugh" }); seat(hk, hank, { expr: "shock" });
      const fv = wordAt(sh, "s20", /^five/i, 0.6), a = sm(0, 0.25, lt);
      kit.draw((g) => { g.save(); g.globalAlpha = 0.6 * a; g.fillStyle = "#0a0618"; g.fillRect(0, 0, W, H); g.restore(); g.save(); g.globalAlpha = a; const x0 = 70, w = W - 140, y0 = 470, h = 860, sc = 0.9 + 0.1 * eo(lt * 4); g.translate(W / 2, y0 + h / 2); g.scale(sc, sc); g.translate(-W / 2, -(y0 + h / 2));
        g.fillStyle = "#1a1236"; g.beginPath(); g.roundRect(x0, y0, w, h, 40); g.fill(); g.lineWidth = 8; g.strokeStyle = "#6a5ab8"; g.stroke();
        strokeText(g, "P1 wins!", W / 2, y0 + 110, 110, "#ffe14a", `400 110px Bungee, 'Luckiest Guy', sans-serif`, 0.16); g.font = NUN(800, 40); g.textAlign = "center"; g.fillStyle = "#b8b0e0"; g.fillText("2 players · Slagworks Foundry", W / 2, y0 + 205);
        g.font = NUN(800, 34); g.fillStyle = "#8a80c0"; g.textAlign = "left"; g.fillText("Driver", x0 + 170, y0 + 290); g.textAlign = "center"; g.fillText("Cells", x0 + 560, y0 + 290); g.fillText("Hits", x0 + 680, y0 + 290); g.textAlign = "right"; g.fillText("Score", x0 + w - 50, y0 + 290);
        [[0, "P1", "DAISY", PAINT.teal[0], 39, 0, 390], [1, "P2", "GRANDPA", PAINT.tangerine[0], 34, 3, 385]].forEach(([i, tag, nm, col, ce, hi, scv]) => { const y = y0 + 400 + i * 190, ra = clamp((lt - 0.2 - i * 0.15) * 4);
          g.save(); g.globalAlpha = a * ra; g.fillStyle = i === 0 ? "rgba(255,225,74,.13)" : "rgba(255,255,255,.05)"; g.beginPath(); g.roundRect(x0 + 24, y - 75, w - 48, 150, 26); g.fill();
          g.font = NUN(900, 66); g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = i === 0 ? "#ffe14a" : "#d9d3f5"; g.fillText(String(i + 1), x0 + 50, y); face(g, x0 + 150, y, 50, i); g.lineWidth = 5; g.strokeStyle = col; g.beginPath(); g.arc(x0 + 150, y, 50, 0, TAU); g.stroke();
          g.font = NUN(900, 50); g.fillStyle = col; g.fillText(tag, x0 + 220, y - 24); g.font = NUN(900, 38); g.fillStyle = "#ffffff"; g.fillText(nm, x0 + 220, y + 26);
          g.textAlign = "center"; g.font = NUN(800, 44); g.fillStyle = "#d9d3f5"; g.fillText(String(ce), x0 + 560, y); g.fillText(String(hi), x0 + 680, y); g.textAlign = "right"; g.font = NUN(900, 66); g.fillStyle = "#ffffff"; g.fillText(String(scv), x0 + w - 50, y); g.restore(); });
        g.restore(); });
      if (lt > fv - 0.1) kit.draw((g) => kit.ink(g, "BY 5 POINTS!", W / 2, 1270, 96 * (0.7 + 0.3 * eo((lt - fv) * 3)), "#ffe14a", -0.05, clamp((lt - fv) * 5)));
      const wi = wordAt(sh, "s20", /^wins/i, 0.3); if (lt > wi - 0.1) kit.confetti(lt - wi, clamp((lt - wi + 0.1) * 3));
      return R0({ capY: H * 0.84 });
    },
    // 18. Grandpa wants a recount. (the room: Grandpa jabbing at the screen, steaming; everyone else laughing)
    recount(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); roomT(t, { t: 60, timer: "0:00", sc: [390, 385], banner: "P1 wins!" });
      const c = SEAT.daisy.clone().lerp(SEAT.hank, 0.6); aim(cam, c.clone().add(V(lerp(0.4, 0.3, k), lerp(1.3, 1.25, k), lerp(2.9, 2.65, k))), c.clone().add(V(0, 0.95, 0)), 46);
      const rc = wordAt(sh, "s21", /^recount/i, 0.5);
      family(lt, (w, i) => ({ daisy: { expr: "laugh", ...cheer(lt, 0) }, hank: { expr: "angry", fume: 0.55 * sm(rc - 0.3, rc + 0.3, lt), armA: [1.6 + Math.sin(lt * 14) * 0.15, 0.2], armB: [0.6, 1.1], tilt: -0.12 },
        gran: { expr: "laugh", laughTears: 1, armA: [1.2, 1.4], armB: [0.6, 0.8] }, mom: { expr: "laugh", ...cheer(lt, 2) }, dad: { expr: "laugh", laughTears: 1, armA: [1.0, 1.5], armB: [1.0, 1.5] }, cous: { expr: "laugh", ...cheer(lt, 3) } }[w]));
      label(hh(hank).add(V(0, 0.45, 0)), "RECOUNT?!", (lt - rc) / 0.35, "#ff6a5a", 84, -60, 10);
      return R0({ capY: H * 0.82 });
    },
    // 19. So Daisy shares the cookie. Merry Christmas. (she breaks it in two and hands Grandpa half; the snow outside)
    share(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); roomT(t, { t: 60, timer: "0:00", sc: [390, 385], banner: "P1 wins!" });
      const sa = wordAt(sh, "s22", /^shares/i, 0.35), mc = wordAt(sh, "s22", /^merry/i, 0.6);
      const c = SEAT.daisy.clone().lerp(SEAT.hank, 0.5); aim(cam, c.clone().add(V(lerp(-0.1, 0.0, k), lerp(1.15, 1.3, k), lerp(1.9, 2.7, k))), c.clone().add(V(0, lerp(0.85, 1.0, k), lerp(0, -0.3, k))), 46);
      family(lt, (w) => ({ daisy: { expr: "happy", dir: 1, armA: [1.2, 1.2], armB: [1.3, 0.9] }, hank: { expr: lt > sa + 0.4 ? "happy" : "sad", dir: -1, armA: [lerp(0.6, 1.4, sm(sa + 0.1, sa + 0.6, lt)), lerp(0.6, 0.3, sm(sa + 0.1, sa + 0.6, lt))], armB: [0.5, 0.8] },
        gran: { expr: "happy" }, mom: { expr: "happy", armA: [2.2, 1.6], armB: [2.2, 1.6] }, dad: { expr: "happy" }, cous: { expr: "happy" } }[w]));
      // the two halves of the cookie: off the plate and into their hands
      const cg = room.cookie.grp, hv = room.cookie.halves, hdP = hh(daisy), hhP = hh(hank);
      const kk = sm(sa - 0.3, sa + 0.5, lt);
      // the cookie is in Daisy's hands (drawn, like their hands): she snaps it in two and passes Grandpa half
      cg.visible = false; const brk = sm(sa - 0.35, sa - 0.05, lt), pass = sm(sa, sa + 0.6, lt);
      const c0 = hdP.clone().add(V(0.36, -0.5, 0.25)), pA = c0.clone().add(V(-0.05 * brk, 0.05 * pass, 0)), pB = c0.clone().add(V(0.05 * brk, 0, 0)).lerp(hhP.clone().add(V(-0.36, -0.46, 0.25)), pass);
      kit.draw((g) => { const [ax, ay] = kit.toScreen(pA), [bx, by] = kit.toScreen(pB); cookieHalf(g, ax, ay, 2.4, -1, -0.15 * brk); cookieHalf(g, bx, by, 2.4, 1, 0.15 * brk - 0.2 * pass); });
      if (lt > sa + 0.4) kit.heart(hhP.clone().add(V(0, 0.4, 0)), lt, sm(sa + 0.4, sa + 0.8, lt));
      if (lt > mc - 0.1) kit.draw((g) => { const a = clamp((lt - mc) * 4), s = 0.7 + 0.3 * eo((lt - mc) * 3); kit.ink(g, "MERRY", W / 2, H * 0.16, 130 * s, "#ff4a5a", -0.05, a); kit.ink(g, "CHRISTMAS!", W / 2, H * 0.23, 130 * s, "#3ad06a", -0.05, a); });
      return R0({ capY: H * 0.84 });
    },
  };
  // reset per frame: buggies hidden, the cookie back on the plate in one piece
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { hide(); F.pods.forEach((p) => (p.visible = true)); const cg = room.cookie.grp; room.cookie.halves.forEach((h) => { h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); h.scale.setScalar(1); }); return f(lt, sh, t); }; }
  const XF = {};
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "2 PLAYERS. 1 KEYBOARD.", chips: [["ARENA RUSH", "#18f0d0"]], tFree: a.t + 0.05, genres: [wt(a, /^arena/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
