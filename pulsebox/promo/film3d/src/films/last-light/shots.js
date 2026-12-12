// LAST LIGHT. Lantern Keep, in the clean toon look of FINAL LAP and ROOM NINE: Glimmerwood at night (one long trail through
// the old forest), the great Lantern at the end of it, and Milo (ten, afraid of the dark) keeping it lit. Cold open on the
// final wave: one light left, a Shade gliding up the trail, the Flare still recharging; freeze; rewind to the start.
// The game one rule at a time, wave by wave: every shadow that reaches the Lantern dims it (twenty light); wave 1, the
// Gloomlings, and a Spark Spire to zap them; out past the light you only see their eyes (scare); wave 3, Skitters, fast,
// and a Frost Bell to slow them; wave 6, a Hulk breaks through: three light gone; wave 10, the Night Mother (scare);
// wave 11, Shades: half see-through, and in the dark the towers barely hurt them (scare); so a Beacon: in its light they
// can't hide; and the Flare: it stuns and burns a whole crowd. Back to the final wave: the Flare counts down, three, two,
// one (the Shade at the glass); FLARE! Stunned, and this close to the Lantern it can't hide: every tower fires. Dawn
// breaks; the Lantern holds. And the tease: tomorrow night there are two trails (Frostfen, and eyes on both of them).
import * as THREE from "three";
import { createLanternwood } from "../../sets/lanternwood.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const INK = "#1d1b1f";

// ------------------------------------------------------------------ the cast (the round-headed folk, FINAL LAP's big style)
const BIG = { shadeHead: true };
const MILO = { ...BIG, h: 1.0, headR: 0.29, bw: 0.44, bh: 0.38, top: "#ff4d5e", bottom: "#2a3a6a", split: 0.34, pattern: "hoodie", patC: "#ffe2c8", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "none", hair: "bangs", hairC: "#4a2a1a", freckles: true, brows: "#3a2016" };

export async function makeShots(renderer, tl) {
  const G = createLanternwood();
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, mk } = kit;
  const P = (c, o) => kit.P(c, { sweat: 0, ...o });
  const milo = mk(MILO, { res: 1.6 }), miloHi = mk(MILO, { res: 3.2 });
  const C = G.creatures, TL = G.TL, E = (d) => TL - d;   // E(d): d metres from the Lantern, along the trail

  // ------------------------------------------------------------------ positions
  const MP = V(0.95, 0, 0.95), LH = V(0, 1.3, 0);
  const mhead = (p = MP) => p.clone().add(V(0, MILO.h - MILO.headR * 1.0, 0));
  const tint = { warm: "#ffe4c4", night: "#d0d4f8", dawn: "#fff2e6" };
  const miloAt = (o = {}) => P(o.c || milo, { pos: o.pos || MP, dir: -1, expr: "worried", armA: [0.4, 0.5], armB: [0.4, 0.5], tint: tint.warm, ...o });
  const TOW = ["spark", "storm", "beacon", "frost", "ember"];
  const built = (list, ring = 0, t = 0) => { list.forEach((n) => G.setTower(n, 1)); if (ring) G.setBeaconRing(ring, t); };

  // ------------------------------------------------------------------ the frame: overlay helpers (FINAL LAP's banners and labels, the game's HUD)
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.35 ? Math.max(0, (dur - a) / 0.35) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3), hx = clamp(x + dx, 90 + text.length * px * 0.28, W - 90 - text.length * px * 0.28); kit.ink(g, text, hx, y + dy, px * s, col, rot, clamp(k * 4)); });
  const ink2 = (text, x, y, px, col, k, rot = -0.04) => kit.draw((g) => { if (k <= 0) return; kit.ink(g, text, x, y, px * (0.6 + 0.4 * eo(k * 3)), col, rot, clamp(k * 4)); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const black = (k) => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = "#06040c"; g.fillRect(0, 0, W, H); g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  // the game's top bar: the Lantern's flame, LIGHT and its bar, the wave (WAVE n / 25, or FINAL WAVE)
  const hud = (o) => kit.draw((g) => { const a = clamp(o.a ?? 1); if (a <= 0) return; const lk = clamp(o.light / 20), hit = clamp(o.hit || 0);
    g.save(); g.globalAlpha = a; const x0 = 56, y0 = 64, w = W - 112, h = 132;
    g.fillStyle = "rgba(14,12,34,.84)"; g.beginPath(); g.roundRect(x0, y0, w, h, 38); g.fill(); g.strokeStyle = hit > 0 ? `rgba(255,80,110,${0.4 + 0.6 * hit})` : "rgba(255,214,140,.38)"; g.lineWidth = 5; g.stroke();
    // the flame
    const fx = x0 + 72, fy = y0 + h / 2 + 4, fl = 0.85 + 0.15 * Math.sin((o.t || 0) * 9) * Math.sin((o.t || 0) * 5.3), fs = (0.55 + 0.45 * Math.sqrt(lk)) * fl;
    const gg = g.createRadialGradient(fx, fy, 2, fx, fy, 70 * fs); gg.addColorStop(0, "rgba(255,179,71,.75)"); gg.addColorStop(1, "rgba(255,179,71,0)"); g.fillStyle = gg; g.fillRect(fx - 80, fy - 80, 160, 160);
    g.fillStyle = "#ffe08a"; g.beginPath(); g.ellipse(fx, fy, 19 * fs, 31 * fs, 0, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(fx, fy + 8 * fs, 8 * fs, 13 * fs, 0, 0, TAU); g.fill();
    // LIGHT, the bar, the number
    g.font = "900 30px Nunito, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#d8c8a8"; g.fillText("LIGHT", x0 + 136, y0 + 40);
    const bx = x0 + 136, by = y0 + 66, bw = 330, bh = 36; g.fillStyle = "rgba(0,0,0,.55)"; g.beginPath(); g.roundRect(bx, by, bw, bh, 18); g.fill();
    if (lk > 0) { const lg = g.createLinearGradient(bx, 0, bx + bw, 0); lg.addColorStop(0, "#ff8a3a"); lg.addColorStop(1, "#ffe08a"); g.fillStyle = lg; g.beginPath(); g.roundRect(bx + 3, by + 3, Math.max(28, (bw - 6) * lk), bh - 6, 15); g.fill(); }
    if (hit > 0) { g.fillStyle = `rgba(255,60,90,${0.65 * hit})`; g.beginPath(); g.roundRect(bx, by, bw, bh, 18); g.fill(); }
    g.font = "400 64px Bungee, 'Luckiest Guy', sans-serif"; g.lineJoin = "round"; g.lineWidth = 10; g.strokeStyle = "#141018"; const num = String(o.light); g.strokeText(num, bx + bw + 22, y0 + h / 2 + 4); g.fillStyle = hit > 0.3 ? "#ff6a8a" : lk < 0.1 ? "#ff9a6a" : "#ffe08a"; g.fillText(num, bx + bw + 22, y0 + h / 2 + 4);
    // the wave
    const wv = o.wave >= 25 ? "FINAL WAVE" : `WAVE ${o.wave}/25`; g.textAlign = "right"; g.font = `400 ${o.wave >= 25 ? 46 : 50}px Bungee, 'Luckiest Guy', sans-serif`; g.lineWidth = 9; g.strokeStyle = "#141018"; g.strokeText(wv, x0 + w - 40, y0 + h / 2 + 2); g.fillStyle = o.wave >= 25 ? "#ff7a7a" : "#ffe6b0"; g.fillText(wv, x0 + w - 40, y0 + h / 2 + 2);
    g.restore(); });
  // the game's FLARE button: a star, a dark pie while it recharges, the seconds left (or FLARE)
  const flareBtn = (x, y, cd, a = 1, press = 0, t = 0, s = 1) => a > 0 && kit.draw((g) => { const ready = cd <= 0, cdk = clamp(cd / 30); g.save(); g.globalAlpha = clamp(a); g.translate(x, y); g.scale(s * (1 - 0.1 * press), s * (1 - 0.1 * press));
    const R = 96; const fg = g.createLinearGradient(0, -R, 0, R); fg.addColorStop(0, ready ? "rgba(255,226,140,.95)" : "rgba(60,54,90,.92)"); fg.addColorStop(1, ready ? "rgba(255,140,40,.9)" : "rgba(30,26,52,.92)"); g.fillStyle = fg; g.beginPath(); g.roundRect(-R, -R, R * 2, R * 2, 34); g.fill(); g.lineWidth = 7; g.strokeStyle = ready ? "#fff2b0" : "rgba(255,214,140,.55)"; g.stroke();
    if (ready) { const gl = g.createRadialGradient(0, -14, 4, 0, -14, 90); gl.addColorStop(0, "rgba(255,240,170,.9)"); gl.addColorStop(1, "rgba(255,240,170,0)"); g.fillStyle = gl; g.fillRect(-R, -R, R * 2, R * 2); }
    g.fillStyle = ready ? "#fffbe0" : "#8a8070"; g.beginPath(); for (let i = 0; i < 10; i++) { const an = i / 10 * TAU - Math.PI / 2, q = i % 2 ? 16 : 40; g.lineTo(Math.cos(an) * q, -14 + Math.sin(an) * q); } g.closePath(); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    if (!ready) { g.fillStyle = "rgba(0,0,0,.5)"; g.beginPath(); g.moveTo(0, -14); g.arc(0, -14, 52, -Math.PI / 2, -Math.PI / 2 + TAU * cdk); g.closePath(); g.fill(); }
    g.font = "400 34px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 7; g.strokeStyle = "#141018"; if (ready) { g.strokeText("FLARE", 0, 62); g.fillStyle = "#ffffff"; g.fillText("FLARE", 0, 62); } else { const n = String(Math.ceil(cd)); g.font = "400 40px Bungee, 'Luckiest Guy', sans-serif"; const nw = g.measureText(n).width; g.font = "900 30px Nunito, sans-serif"; const sw = g.measureText("s").width; const x0 = -(nw + sw + 4) / 2; g.textAlign = "left";
      g.font = "400 40px Bungee, 'Luckiest Guy', sans-serif"; g.strokeText(n, x0, 62); g.fillStyle = "#ffd8a0"; g.fillText(n, x0, 62); g.font = "900 30px Nunito, sans-serif"; g.lineWidth = 6; g.strokeText("s", x0 + nw + 4, 66); g.fillText("s", x0 + nw + 4, 66); }
    g.restore(); });
  // a creature's health bar (the game's: green, yellow, red), over its head
  const hpBar = (p, f, a = 1) => a > 0 && kit.draw((g) => { const [x, y] = kit.toScreen(p), bw = 130; g.save(); g.globalAlpha = clamp(a); g.fillStyle = "rgba(0,0,0,.7)"; g.beginPath(); g.roundRect(x - bw / 2 - 5, y - 13, bw + 10, 26, 10); g.fill(); g.fillStyle = f > 0.5 ? "#7dff9a" : f > 0.25 ? "#ffd23f" : "#ff5a6a"; g.beginPath(); g.roundRect(x - bw / 2, y - 8, bw * clamp(f), 16, 7); g.fill(); g.restore(); });
  const coin = (p, n, k) => kit.draw((g) => { if (k <= 0 || k >= 1) return; const [x, y0] = kit.toScreen(p), y = y0 - 120 * eo(k); g.save(); g.globalAlpha = clamp((1 - k) * 3); g.fillStyle = "#ffd84a"; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(x - 44, y, 24, 0, TAU); g.fill(); g.stroke(); g.restore(); kit.ink(g, "+" + n, x + 18, y, 64, "#ffd84a", -0.04, clamp((1 - k) * 3)); });

  // ------------------------------------------------------------------ cameras
  const aimC = (cam, pos, look, fov) => { if (pos.y < 0.12) pos.y = 0.12; aim(cam, pos, look, fov); };
  const whip = (cam, lt, dir = 1, d = 0.2) => { if (lt >= d) return 0; const k = 1 - eo(lt / d); cam.rotateY(dir * k * 0.55); return k; };
  const whipDraw = (k) => k > 0.02 && kit.draw((g) => { g.save(); const r = rng(Math.floor(k * 100) + 3); for (let i = 0; i < 40; i++) { g.globalAlpha = k * (0.15 + r() * 0.3); g.fillStyle = r() > 0.5 ? "#ffffff" : "#d8d0ff"; const y = r() * H, w = 200 + r() * 700; g.fillRect(r() * W - w / 2, y, w, 3 + r() * 10); } g.restore(); });
  // over Milo's shoulder, out up the trail
  const ots = (k, o = {}) => aimC(use(G), V(lerp(o.x0 ?? 2.3, o.x1 ?? 2.1, k), lerp(o.y0 ?? 1.35, o.y1 ?? 1.3, k), lerp(o.z0 ?? 3.4, o.z1 ?? 3.0, k)), V(o.lx ?? -0.2, o.ly ?? 0.75, o.lz ?? -6), o.fov ?? 44);

  // ------------------------------------------------------------------ the game on screen: shots, kills, hits on the Lantern
  const cPos = (c) => c.root.position.clone().add(V(0, (c.r * 1.0 + (c.kind === "shade" ? c.r * 0.35 : 0)) * c.root.scale.x, 0));
  // a Spark Spire bolt every 0.5 s (the game's fire rate) at a creature: bolt for 0.14 s
  const sparkAt = (c, lt, t0 = 0, rate = 0.5, from = "spark") => { const ph = ((lt - t0) % rate + rate) % rate; if (lt < t0 || ph > 0.14) return false; const a = G.towerTip(from), b = cPos(c); G.beam(a, b, 0x7fe3ff, 0.05, 1 - ph / 0.14); G.beam(a, b, 0xffffff, 0.018); G.sparkAt(b, 0x7fe3ff, 0.9); G.sparkAt(a, 0x7fe3ff, 0.8); return true; };
  const pop = (id, age, p, eye = "#bff4ff", n = 26, big = 1) => G.burst(id, age, p, n, ["#7a5ad8", eye, "#ffffff", "#a88cff"], 3 * big, 0.7, { up: 1.4, g: 3, size: 0.14 * big });
  const leak = (id, age) => G.burst(id, age, V(0, 1.4, 0), 18, ["#8a6ad8", "#5a4aa8", "#c8a0ff"], 2.2, 0.9, { up: 2.4, g: -1, size: 0.13 });

  const FX = { grain: 0, vignette: 0.2 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  const dofTo = (v, a = 0.0008, m = 0.008) => kit.dofTo(v, a, m);
  const shade0 = C.shade[0];

  const SH = {
    // 1-2. Wave twenty-five. One flicker of light left. / And something is coming up the trail. (close on the Lantern's
    // flame, guttering; back over Milo's shoulder: a Shade gliding out of the dark up the trail; freeze; labels)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, h2 = sh.L("h2"), tr = wordAt(sh, "h2", /^coming/i, 0.9), fz = tr + 0.12, T = Math.min(lt, fz), l = Math.max(0, lt - fz);
      G.setLight(1 / 20, T, 0.35 + 0.3 * Math.max(0, Math.sin(T * 3))); built(TOW, 1, T); G.fireflies(T, 0.6);
      const sd = lerp(E(5.6), E(3.4), sm(0, fz, T)), rev = sm(E(4.0), E(2.7), sd);
      G.onTrail(shade0, sd, T, { reveal: rev, eyesOnly: T < h2 + 0.15 });
      if (T < h2 - 0.05) { const k = ease(clamp(T / h2)); aimC(cam, V(lerp(-1.3, -1.45, k), lerp(1.58, 1.62, k), lerp(2.5, 2.8, k)), V(0, 1.3, 0), 36); hand(cam, 0.006, T);
        miloAt({ c: miloHi, expr: "worried", look: [-0.6, 0.2], sweat: 1 }); }
      else { const k = ease(clamp((T - h2) / (fz - h2))); ots(k, { x0: 1.3, x1: 1.2, z0: 6.2, z1: 5.6, y0: 2.3, y1: 2.2, lx: 0.5, ly: 0.7, lz: -3, fov: 40 }); whipDraw(whip(cam, T - h2 + 0.02, -1));
        if (l > 0) { const kk = ease(clamp(l / (D - fz))); aimC(cam, V(lerp(1.2, 1.15, kk), lerp(2.2, 2.15, kk), lerp(5.6, 5.35, kk)), V(0.5, 0.7, -3), 40); }
        miloAt({ c: miloHi, back: true, armA: [1.2, 0.3], armB: [0.5, 0.5] }); }
      hud({ light: 1, wave: 25, t: T }); flareBtn(W - 150, H * 0.6, 2.95, T > 0.2 ? 1 : T / 0.2, 0, T);
      if (l > 0) { flash(0.55 * (1 - l / 0.25)); ink2("LIGHT: 1", W * 0.3, H * 0.15, 92, "#ffe08a", (l - 0.1) / 0.4, 0.04); label(cPos(shade0).add(V(0, 0.75, 0)), "SHADE", (l - 0.25) / 0.4, "#c79bff", 100); ink2("FLARE: 3 SEC", W - 250, H * 0.6 + 150, 80, "#ffd8a0", (l - 0.45) / 0.4, 0.05); }
      return R0({ capY: H * 0.84, fx: { vignette: 0.3 } });
    },

    // 3. Rewind to the start. (high over the woods, the Lantern bright in its clearing; creatures walking backwards)
    rewind(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setLight(lerp(1 / 20, 1, k), lt); G.fireflies(lt);
      aimC(cam, V(lerp(8, 5, k), lerp(16, 11, k), lerp(10, 8, k)), V(0, 0, -7), 46);
      [0, 1, 2, 3].forEach((i) => G.onTrail(C.gloom[i], E(4 + i * 3 + lt * 6), lt, {}));
      rewindFx(Math.sin(clamp(lt / D) * Math.PI) * 0.9 + 0.1, lt); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, 260, 96, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
      ink2("WAVE 1", W / 2, H * 0.72, 130, "#ffd98a", (lt - D * 0.45) / 0.3);
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.6 });
    },

    // 4. Lantern Keep. Every shadow that reaches the lantern dims its light. (down from the moon over the trail to the great
    // Lantern; a Gloomling walks the last of the trail and reaches it: the flame gutters, LIGHT 20 -> 19)
    keep(lt, sh) {
      const cam = use(G), D = sh.dur, ev = wordAt(sh, "s1", /^every/i, 0.3), re = wordAt(sh, "s1", /^reaches/i, 0.55), di = wordAt(sh, "s1", /^dims/i, 0.8), k = ease(clamp(lt / (ev + 0.4)));
      const hitT = di - 0.12, hk = lt > hitT ? Math.exp(-(lt - hitT) * 3) : 0; G.setLight(lt > hitT ? 19 / 20 : 1, lt, hk); G.fireflies(lt);
      aimC(cam, V(lerp(3, 2.4, k), lerp(7, 2.0, k), lerp(-14, -8.9, k)), V(lerp(0, 0.2, k), lerp(1, 0.9, k), 0), lerp(50, 40, k));
      if (lt > ev - 0.2) { const kk = ease(clamp((lt - ev + 0.2) / (D - ev))); aimC(cam, V(lerp(2.4, 2.3, kk), lerp(2.0, 1.9, kk), lerp(-8.9, -8.5, kk)), V(0.2, 0.9, 0), 40); }
      const w = clamp((lt - ev + 0.6) / (hitT - ev + 0.6)); if (lt < hitT + 0.05) G.onTrail(C.gloom[0], lerp(E(4.2), E(0.3), w), lt, {});
      else leak("lk1", lt - hitT);
      miloAt({ dir: 1, expr: lt > hitT ? "shock" : "worried", look: [0.6, -0.2], bounce: hk * 0.03 });
      if (lt > hitT) shake(cam, 0.03 * hk, lt);
      banner("LANTERN KEEP", "#ffc857", lt - 0.05, H * 0.27, 112, Math.max(1.6, ev - 0.05));
      if (lt > hitT) label(V(0, 2.9, 0), "-1 LIGHT", (lt - hitT) / 0.3, "#ff6a8a", 100, 0, 0, 0.05);
      hud({ light: lt > hitT ? 19 : 20, wave: 1, t: lt, hit: hk, a: (lt - 0.6) / 0.3 });
      return R0({ capY: H * 0.84 });
    },

    // 5. Milo. Ten years old. Afraid of the dark. (close on Milo by the Lantern, eyes darting; on "dark", two eyes behind him blink open)
    milo(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), te = wordAt(sh, "s2", /^ten/i, 0.3), af = wordAt(sh, "s2", /^afraid/i, 0.6), dk = wordAt(sh, "s2", /^dark/i, 0.85);
      G.setLight(19 / 20, lt); G.fireflies(lt); const hp = mhead();
      aimC(cam, V(lerp(1.3, 1.22, k), lerp(1.05, 1.06, k), lerp(-1.5, -1.2, k)), hp.clone().add(V(0, -0.05, 0)), 40);
      miloAt({ c: miloHi, dir: 1, expr: lt > dk ? "shock" : "worried", look: lt > dk ? [0, 0.3] : [Math.sin(lt * 3.2) * 0.9, 0.1], sweat: 1, armA: [0.4, 1.3], armB: [0.4, 1.3] });
      kit.sweat(hp.clone().add(V(-0.22, 0.12, -0.05)), lt, 1);
      // the eyes in the bushes behind him (a Gloomling, only its eyes)
      if (lt > dk - 0.1) { const c = C.gloom[3]; G.poseCreature(c, V(1.3, 0, 4.2), Math.PI, lt, { eyesOnly: true, scale: 1.4, blink: sm(dk - 0.1, dk + 0.15, lt) }); }
      ink2("MILO", W / 2, H * 0.135, 130, "#ff6a7a", (lt - 0.05) / 0.4); if (lt > te - 0.1) ink2("AGE 10", W / 2, H * 0.205, 90, "#ffffff", (lt - te) / 0.4, 0.03);
      if (lt > af - 0.1) ink2("AFRAID OF THE DARK", W / 2, H * 0.27, 76, "#c8d0ff", (lt - af) / 0.4, -0.03);
      hud({ light: 19, wave: 1, t: lt });
      return R0({ post: dofTo(hp), capY: H * 0.84 });
    },

    // 6. Wave one: Gloomlings. A Spark Spire zaps them. (three Gloomlings come down the trail; Milo builds a Spark Spire on
    // the grass; it zaps the first one: it pops, +5 gold)
    spark(lt, sh) {
      const cam = use(G), D = sh.dur, gl = wordAt(sh, "s3", /^gloom/i, 0.3), sp = wordAt(sh, "s3", /^spark/i, 0.55), za = wordAt(sh, "s3", /^zaps/i, 0.85), k = ease(clamp(lt / D));
      G.setLight(19 / 20, lt); G.fireflies(lt);
      aimC(cam, V(lerp(4.5, 4.4, k), lerp(2.15, 2.1, k), lerp(1.8, 1.5, k)), V(0.2, 0.6, -9), 40);
      const bt = sp - 0.1; G.setTower("spark", sm(bt, bt + 0.25, lt), lt - bt);
      const kt = za + 0.25;
      C.gloom.slice(0, 3).forEach((c, i) => { const d = E(12.5 + i * 1.6) + lt * 0.75; if (i === 0 && lt > kt) return; G.onTrail(c, d, lt, { flash: i === 0 && lt > za ? 0.5 * Math.max(0, Math.sin((lt - za) * 30)) : 0 }); if (i === 0) hpBar(cPos(c).add(V(0, 0.55, 0)), lt > za ? lerp(1, 0.3, (lt - za) / 0.25) : 1, lt > za - 0.1 ? 1 : 0); });
      if (lt > za - 0.05 && lt < kt + 0.02) sparkAt(C.gloom[0], lt, za - 0.05, 0.2);
      if (lt > kt) { const p = G.trailPos(E(12.5) + kt * 0.75, 0.35); pop("k1", lt - kt, p); coin(p.clone().add(V(0, 0.6, 0)), 5, (lt - kt) / 0.9); }
      banner("WAVE 1", "#ffd98a", lt - 0.02, H * 0.26, 140, Math.max(1.0, sp - 0.15));
      if (lt > gl) label(cPos(C.gloom[1]).add(V(0, 0.6, 0)), "GLOOMLINGS", (lt - gl) / 0.35 * (lt < sp - 0.1 ? 1 : 0), "#bff4ff", 84);
      if (lt > sp - 0.05) label(G.towerTip("spark").add(V(0, 0.55, 0)), "SPARK SPIRE", (lt - sp) / 0.35, "#7fe3ff", 84, 0, 0, 0.04);
      hud({ light: 19, wave: 1, t: lt });
      return R0({ capY: H * 0.84 });
    },

    // 7. But out past the light, all you see is their eyes. (over Milo's shoulder out into the woods: pairs of eyes open one
    // after another in the dark; the music goes; then every pair at once, and one right at the edge of the light) [scare 1]
    eyes(lt, sh) {
      const cam = use(G), D = sh.dur, E1 = sh.E("s4"), ey = wordAt(sh, "s4", /^eyes/i, 0.85), stT = E1 + 0.55, st = lt > stT;
      G.setLight(19 / 20, lt); G.lanternL.intensity *= 0.45; G.setMood("night", 1); built(["spark"]);
      const k = ease(clamp(lt / E1)); aimC(cam, V(lerp(2.3, 2.1, k), lerp(1.45, 1.4, k), lerp(5.6, 5.0, k)), V(-0.5, lerp(0.98, 0.92, k), -12), 40); hand(cam, 0.004, lt);
      G.setEyes(lt, st ? 1 : sm(0.2, ey + 0.4, lt) * 0.55, st ? { all: 1 } : {});
      if (st) { const l = lt - stT; const c = C.gloom[4]; G.poseCreature(c, V(lerp(-1.1, -0.7, eo(l / 0.25)), 0, lerp(-6.2, -4.6, eo(l / 0.25))), 0.2, lt, { eyesOnly: l < 0.12, scale: 1.1 }); shake(cam, 0.03 * Math.exp(-l * 6), lt); flash(0.4 * Math.exp(-l * 9), "#c8d0ff"); }
      miloAt({ c: miloHi, pos: MP, back: !st, expr: "shock", armA: st ? [2.4, 0.4] : [0.5, 0.9], armB: st ? [2.4, 0.4] : [0.5, 0.9], tint: tint.warm });
      hud({ light: 19, wave: 2, t: lt, a: 0.9 });
      return R0({ capY: H * 0.84, fx: { vignette: 0.42 }, exposure: 0.58 });
    },

    // 8. Wave three: Skitters. Fast! A Frost Bell slows them down. (Skitters rush the trail; the Frost Bell rings out: a ring
    // of frost, and they slow to a crawl)
    frost(lt, sh) {
      const cam = use(G), D = sh.dur, sk = wordAt(sh, "s5", /^skitters/i, 0.3), fa = wordAt(sh, "s5", /^fast/i, 0.45), fb = wordAt(sh, "s5", /^frost/i, 0.6), sl = wordAt(sh, "s5", /^slows/i, 0.8), k = ease(clamp(lt / D));
      G.setLight(19 / 20, lt); G.fireflies(lt); built(["spark"]); const bt = fb - 0.15; G.setTower("frost", sm(bt, bt + 0.25, lt), lt - bt);
      aimC(cam, V(lerp(-0.5, -0.65, k), lerp(1.75, 1.7, k), lerp(-6.8, -7.2, k)), V(-2.6, 0.5, -16), 44);
      const ring = fb + 0.35, slowK = lt > ring ? 1 : 0, rings = [ring, ring + 1.3];
      rings.forEach((r0) => { const a = lt - r0; if (a >= 0 && a < 0.45) { const f = G.towers.frost.position; G.ringAt(V(f.x, 0, f.z), 1.5 + a * 6.5, 0xbfe8ff, 1 - a / 0.45); G.burst("fr" + r0, a, V(f.x, 0.6, f.z), 18, ["#dff4ff", "#bfe8ff"], 3.5, 0.7, { up: 0.6, g: -0.5, size: 0.1, flat: true }); } });
      // distance: fast (98 in the game, against 52 for a Gloomling) until the ring, then half speed
      C.skitter.slice(0, 4).forEach((c, i) => { const v = 4.2, t1 = Math.min(lt, ring), d = E(28 + i * 1.2) + v * t1 + (lt > ring ? v * 0.3 * (lt - ring) : 0); G.onTrail(c, d, lt, { fast: true, slow: slowK * sm(ring, ring + 0.2, lt), side: (i % 2 - 0.5) * 0.3 }); });
      banner("WAVE 3", "#ffd98a", lt - 0.02, H * 0.26, 140, Math.max(1.0, sk - 0.1));
      if (lt > sk - 0.05 && lt < fb - 0.1) label(cPos(C.skitter[0]).add(V(0, 0.6, 0)), "SKITTERS", (lt - sk) / 0.3, "#ffe066", 88);
      if (lt > fa - 0.05 && lt < fb - 0.1) ink2("FAST!", W * 0.7, H * 0.36, 120, "#ffe066", (lt - fa) / 0.25, 0.08);
      if (lt > fb - 0.05) label(G.towerTip("frost").add(V(0, 0.65, 0)), "FROST BELL", (lt - fb) / 0.35, "#a8d8ff", 88, 0, 0, 0.04);
      if (lt > sl - 0.05) ink2("SLOWED", W / 2, H * 0.62, 100, "#bfe8ff", (lt - sl) / 0.3, -0.04);
      hud({ light: 19, wave: 3, t: lt });
      return R0({ capY: H * 0.84 });
    },

    // 9. Wave six: a Hulk broke through. Three light, gone. (the bolts bounce off its hide; it lumbers into the Lantern: the
    // flame gutters, the bar drops, 19 -> 16; Milo falls back)
    hulk(lt, sh) {
      const cam = use(G), D = sh.dur, hu = wordAt(sh, "s6", /^hulk/i, 0.3), br = wordAt(sh, "s6", /^through/i, 0.5), th = wordAt(sh, "s6", /^three/i, 0.7), k = ease(clamp(lt / D));
      built(["spark", "frost"]); const hitT = br, hk = lt > hitT ? Math.exp(-(lt - hitT) * 2.2) : 0; G.setLight(lt > hitT ? 16 / 20 : 19 / 20, lt, hk); G.fireflies(lt);
      aimC(cam, V(lerp(2.4, 2.3, k), lerp(1.95, 1.9, k), lerp(-8.9, -8.5, k)), V(0.2, 0.9, 0), 40); if (lt > hitT) shake(cam, 0.05 * hk, lt);
      const hb = C.hulk[0], d = lerp(E(3.2), E(0.6), sm(-0.2, hitT, lt)) + (lt > hitT ? -Math.sin(clamp((lt - hitT) / 0.4) * Math.PI) * 0.4 : 0);
      if (lt < hitT + 0.45) { G.onTrail(hb, d, lt, { squash: lt > hitT ? 0.4 * hk : 0 }); if (lt < hitT) { if (sparkAt(hb, lt, 0.1, 0.45)) ink2("TINK", ...kit.toScreen(cPos(hb).add(V(0.3, 0.4, 0))), 60, "#bfe8ff", 1, 0.1); hpBar(cPos(hb).add(V(0, 0.95, 0)), lerp(1, 0.82, sm(0, hitT, lt)), 1); } }
      else leak("hk", lt - hitT - 0.45);
      if (lt > hitT) leak("hk0", lt - hitT);
      miloAt({ dir: 1, expr: lt > hitT ? "shock" : "worried", look: [0.6, 0], armA: lt > hitT ? [2.5, 0.5] : [0.5, 0.6], armB: lt > hitT ? [2.5, 0.5] : [0.5, 0.6], bounce: hk * 0.06 });
      banner("WAVE 6", "#ffd98a", lt - 0.02, H * 0.26, 140, Math.max(1.0, hu - 0.1));
      if (lt > hu - 0.05 && lt < hitT) label(cPos(hb).add(V(0, 1.4, 0)), "HULK", (lt - hu) / 0.3, "#ff5a4a", 110);
      if (lt > hitT) ink2("-3", W / 2, H * 0.35, 220, "#ff4a6a", (lt - hitT) / 0.25, 0.06);
      if (lt > th - 0.05) ink2("THREE LIGHT, GONE", W / 2, H * 0.47, 76, "#ffffff", (lt - th) / 0.3, -0.03);
      hud({ light: lt > hitT ? 16 : 19, wave: 6, t: lt, hit: hk });
      flash(0.35 * (lt > hitT ? Math.exp(-(lt - hitT) * 10) : 0), "#ff8aa0");
      return R0({ capY: H * 0.84 });
    },

    // 10-11. Wave ten... The Night Mother. (low on the trail, looking out at the dark treeline; every eye out there shuts; the
    // ground shakes; two huge red eyes open, high between the pines; she steps out, crowned, a red glow round her, and two
    // Gloomlings drop off her as she walks) [scare 2]
    mother(lt, sh) {
      const cam = use(G), D = sh.dur, s8 = sh.L("s8"), mo = wordAt(sh, "s8", /^mother/i, 0.6), E8 = sh.E("s8"), stT = mo - 0.08;
      G.setLight(16 / 20, lt); G.setMood("night", 0.6); built(["spark", "frost"]);
      const mb = C.mother[0], open = sm(s8 - 0.5, s8 + 0.05, lt), step = sm(stT, stT + 0.9, lt), quake = lt > s8 - 0.9 ? 1 : 0;
      const k = ease(clamp(lt / D)); aimC(cam, V(lerp(-5.2, -5.0, k), lerp(0.8, 0.75, k), lerp(-10.5, -10.9, k)), V(lerp(0.8, 0.4, k), lerp(1.8, 2.3, step), -24), 46);
      if (quake) shake(cam, 0.012 + 0.03 * (lt > stT ? Math.exp(-(lt - stT) * 3) : 0) + 0.008 * Math.max(0, Math.sin(lt * 4)), lt);
      // the eyes out there: open at first, then all shut as she comes
      G.setEyes(lt, 0, { all: 0.8 * (1 - sm(0.6, s8 - 0.6, lt)) });
      G.onTrail(mb, lerp(E(25), E(20.8), step), lt, { eyesOnly: lt < stT, blink: open, aura: step, eyeGlow: 0.9 });
      if (lt > stT + 0.4) [0, 1].forEach((i) => { const a = lt - stT - 0.4 - i * 0.3; if (a > 0) G.onTrail(C.gloom[5 + i], lerp(E(20.8), E(19.6 - i * 0.4), eo(a / 0.5)), lt, { side: (i - 0.5) * 0.8, scale: Math.min(1, 0.4 + a * 2) }); });
      if (lt > stT + 0.4 && lt < stT + 1.0) G.ringAt(cPos(mb).setY(0.05), 2.2 + (lt - stT - 0.4) * 4, 0xff3a3a, 1 - (lt - stT - 0.4) / 0.6);
      banner("WAVE 10", "#ff7a7a", lt - 0.02, H * 0.26, 140, Math.max(1.2, s8 - 0.7));
      if (lt > stT) { ink2("THE NIGHT MOTHER", W / 2, H * 0.17, 96, "#ff4a4a", (lt - stT) / 0.3, -0.03); flash(0.35 * Math.exp(-(lt - stT) * 8), "#ff2a3a"); }
      if (lt > E8 + 0.15) label(cPos(mb).add(V(0, -1.6, 0)), "DROPS GLOOMLINGS", (lt - E8 - 0.15) / 0.35, "#bff4ff", 70, 0, 0, 0.03);
      hud({ light: 16, wave: 10, t: lt, a: 0.9 });
      return R0({ capY: H * 0.84, fx: { vignette: 0.36 } });
    },

    // 12. Wave eleven: Shades. In the dark, your towers barely hurt them. (a Shade, half see-through, glides up the trail;
    // bolts hit it and its bar hardly moves; it stops, turns, and looks straight at Milo) [scare 3]
    shades(lt, sh) {
      const cam = use(G), D = sh.dur, sh1 = wordAt(sh, "s9", /^shades/i, 0.25), ba = wordAt(sh, "s9", /^barely/i, 0.7), E9 = sh.E("s9"), tu = E9 - 0.25, k = ease(clamp(lt / D));
      G.setLight(16 / 20, lt); G.fireflies(lt, 0.5); built(["spark", "frost", "storm"]);
      const s = shade0, d = lerp(E(9.8), E(7.6), sm(0, tu, lt)), look = sm(tu, tu + 0.35, lt);
      G.onTrail(s, d, lt, { reveal: 0, still: look > 0.5 });
      if (lt < tu) aimC(cam, V(lerp(4.6, 4.3, k), lerp(1.3, 1.25, k), lerp(-3.4, -3.8, k)), V(1.6, 0.75, -8.4), 44);
      else { const l = lt - tu, q = eo(l / 0.25); const p = cPos(s); aimC(cam, p.clone().add(V(lerp(3.0, 1.4, q), lerp(0.4, 0.1, q), lerp(1.8, 0.9, q))), p.clone().add(V(0, 0.1, 0)), 40); }
      const cp = cam.position.clone();
      if (look > 0) { const p = s.root.position, y0 = s.root.rotation.y, y1 = Math.atan2(cp.x - p.x, cp.z - p.z); let dy = y1 - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); s.root.rotation.y = y0 + dy * look; s.root.updateMatrixWorld(); }
      if (lt < tu) { sparkAt(s, lt, 0.25, 0.5); if (lt > ba - 0.2) { const a = (lt - ba + 0.2) % 0.6; if (a < 0.2) G.zap(G.towerTip("storm"), cPos(s), 0xc58bff, Math.floor(lt * 15), 0.03, 6, 0.3); } hpBar(cPos(s).add(V(0, 0.75, 0)), lerp(1, 0.93, clamp(lt / tu)), 1); }
      if (lt > tu) shake(cam, 0.01 * Math.exp(-(lt - tu) * 6), lt);
      banner("WAVE 11", "#ffd98a", lt - 0.02, H * 0.26, 140, Math.max(1.0, sh1 - 0.1));
      if (lt > sh1 - 0.05 && lt < tu) label(cPos(s).add(V(0, 1.05, 0)), "SHADE", (lt - sh1) / 0.3, "#c79bff", 100);
      if (lt > ba - 0.05 && lt < tu) ink2("BARELY HURT", W / 2, H * 0.73, 96, "#ffffff", (lt - ba) / 0.3, -0.04);
      if (lt < tu) hud({ light: 16, wave: 11, t: lt });
      return R0({ capY: H * 0.84, fx: { vignette: lt > tu ? 0.4 : 0.24 } });
    },

    // 13. So Milo built a Beacon. In its light, they can't hide. (the Beacon rises; its light spreads in a ring; the Shade in
    // it goes solid, and the towers tear it apart)
    beacon(lt, sh) {
      const cam = use(G), D = sh.dur, bc = wordAt(sh, "s10", /^beacon/i, 0.35), li = wordAt(sh, "s10", /^light/i, 0.6), hi = wordAt(sh, "s10", /^hide/i, 0.9), k = ease(clamp(lt / D));
      G.setLight(16 / 20, lt); G.fireflies(lt); built(["spark", "frost", "storm"]); const bt = bc - 0.15; G.setTower("beacon", sm(bt, bt + 0.25, lt), lt - bt);
      const rk = sm(bt + 0.2, li + 0.1, lt); G.setBeaconRing(rk, lt);
      aimC(cam, V(lerp(-4.8, -4.7, k), lerp(5.4, 5.2, k), lerp(0.4, 0.0, k)), V(0.2, 0.3, -9.3), 44);
      const s = shade0, d = lerp(E(10.5), E(8.6), clamp(lt / D)), rev = sm(li - 0.1, li + 0.25, lt), die = hi + 0.35;
      if (lt < die) { G.onTrail(s, d, lt, { reveal: rev, flash: rev > 0.5 && Math.sin(lt * 30) > 0.3 ? 0.4 : 0 }); if (lt > li) { sparkAt(s, lt, li, 0.2); if ((lt - li) % 0.4 < 0.15) G.zap(G.towerTip("storm"), cPos(s), 0xc58bff, Math.floor(lt * 15), 0.035, 6, 0.3); }
        hpBar(cPos(s).add(V(0, 0.75, 0)), lt < li ? 0.9 : lerp(0.9, 0.05, (lt - li) / (die - li)), 1); }
      else pop("sh1", lt - die, G.trailPos(lerp(E(10.5), E(8.6), clamp(die / D)), 0.5), "#c79bff", 34, 1.2);
      if (lt > bc - 0.05) label(G.towerTip("beacon").add(V(0, -1.9, 0)), "BEACON", (lt - bc) / 0.3, "#fff1c4", 92, 0, 0, 0.04);
      if (lt > li && lt < die + 0.1) label(cPos(s).add(V(0, 0.95, 0)), "REVEALED", (lt - li - 0.1) / 0.3, "#c79bff", 92);
      if (lt > hi - 0.05) ink2("NO HIDING", W / 2, H * 0.16, 104, "#fff1c4", (lt - hi) / 0.3, -0.04);
      hud({ light: 16, wave: 11, t: lt });
      return R0({ capY: H * 0.84 });
    },

    // 14. And for emergencies: the Flare. It stuns and burns a whole crowd. (a pack on the trail; Milo hits FLARE; it falls
    // and bursts: they all stop dead, stars round their heads, burning)
    flare(lt, sh) {
      const cam = use(G), D = sh.dur, fl = wordAt(sh, "s11", /^flare/i, 0.4), stn = wordAt(sh, "s11", /^stuns/i, 0.6), bu = wordAt(sh, "s11", /^burns/i, 0.75), k = ease(clamp(lt / D));
      G.setLight(16 / 20, lt); G.fireflies(lt); built(TOW, 1, lt);
      const prs = fl - 0.05, land = prs + 0.7, bk = lt > land ? Math.exp(-(lt - land) * 3) : 0;
      aimC(cam, V(lerp(0.2, 0.1, k), lerp(4.6, 4.4, k), lerp(-6.6, -7.0, k)), V(-3.0, 0.2, -14.6), 46); if (lt > land) shake(cam, 0.04 * bk, lt);
      const cen = G.trailPos(E(15.2), 0);
      const pack = [...C.gloom.slice(0, 5), ...C.skitter.slice(0, 3)];
      pack.forEach((c, i) => { const d0 = E(18 - i * 0.62), d = lt < land ? d0 + lt * 0.6 : d0 + land * 0.6; G.onTrail(c, d, lt, { stun: lt > land ? 1 : 0, burn: lt > land ? clamp(1 - (lt - land) / 2.5) : 0, still: lt > land, side: ((i % 3) - 1) * 0.35, fast: c.kind === "skitter" }); });
      if (lt > prs && lt < land) { const a = (lt - prs) / 0.7, p = cen.clone().add(V(0, lerp(9, 0.6, a * a), 0)); G.sparkAt(p, 0xfff2b0, 1.4); G.beam(p, p.clone().add(V(0, 1.6, 0)), 0xffd36a, 0.08, 0.8); }
      if (lt > land) { const a = lt - land; G.flashL.position.copy(cen).add(V(0, 1.5, 0)); G.flashL.intensity = 28 * Math.exp(-a * 6); G.ringAt(cen, 1 + a * 14, 0xffe08a, Math.max(0, 1 - a / 0.6)); G.burst("flare", a, cen.clone().add(V(0, 0.4, 0)), 90, ["#ffd36a", "#ffffff", "#ff8a3a", "#fff2b0"], 9, 0.9, { up: 3, g: 4, size: 0.18 });
        G.sparkAt(cen.clone().add(V(0, 0.8, 0)), 0xfff2b0, 6 * Math.exp(-a * 3) + 0.5); }
      flareBtn(W - 160, H * 0.6, lt > prs ? 30 - (lt - prs) : 0, 1, lt > prs - 0.1 && lt < prs + 0.15 ? 1 : 0, lt);
      if (lt > prs - 0.2 && lt < prs + 0.4) kit.draw((g) => { const [x, y] = [W - 160 + 30, H * 0.6 + 40]; g.save(); g.globalAlpha = clamp((lt - prs + 0.2) * 5); g.fillStyle = "#f6f4ef"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.ellipse(x, y, 34, 40, -0.4, 0, TAU); g.fill(); g.stroke(); g.restore(); });
      flash(0.45 * Math.exp(-Math.max(0, lt - land) * 9) * (lt > land ? 1 : 0), "#fff6d0");
      if (lt > fl - 0.05) banner("FLARE!", "#ffd36a", lt - land + 0.05, H * 0.27, 150, 1.4);
      if (lt > stn - 0.05) ink2("STUN", W * 0.32, H * 0.55, 110, "#ffe28a", (lt - stn) / 0.25, -0.08);
      if (lt > bu - 0.05) ink2("+ BURN", W * 0.62, H * 0.6, 110, "#ff8a3a", (lt - bu) / 0.25, 0.06);
      hud({ light: 16, wave: 14, t: lt });
      return R0({ capY: H * 0.84 });
    },

    // 15. Back to wave twenty-five. One light left. The Flare is recharging. (the cold open again: the Shade coming; the
    // flame tiny; the button: 5s, 4s)
    back(lt, sh) {
      const cam = use(G), D = sh.dur, re = wordAt(sh, "s12", /^recharging/i, 0.8), k = ease(clamp(lt / D)), on = wordAt(sh, "s12", /^one/i, 0.45);
      G.setLight(1 / 20, lt, 0.35 + 0.3 * Math.max(0, Math.sin(lt * 3))); built(TOW, 1, lt); G.fireflies(lt, 0.6);
      ots(k, { x0: 1.3, x1: 1.2, z0: 6.4, z1: 5.8, y0: 2.35, y1: 2.25, lx: 0.5, ly: 0.7, lz: -3, fov: 40 }); whipDraw(whip(cam, lt, 1));
      const sd = lerp(E(6.2), E(4.4), clamp(lt / D)); G.onTrail(shade0, sd, lt, { reveal: 0 });
      miloAt({ c: miloHi, back: true, armA: [1.2, 0.3], armB: [0.5, 0.5] });
      const cd = 3 + (D - lt) * (2 / D) + 0.2; hud({ light: 1, wave: 25, t: lt }); flareBtn(W - 150, H * 0.6, cd, 1, 0, lt);
      if (lt > on - 0.05) ink2("1 LIGHT", W * 0.3, H * 0.15, 92, "#ffe08a", (lt - on) / 0.3, 0.04);
      if (lt > re - 0.05) ink2("RECHARGING...", W - 300, H * 0.6 - 160, 64, "#ffd8a0", (lt - re) / 0.3, 0.05);
      return R0({ capY: H * 0.84, fx: { vignette: 0.3 } });
    },

    // 16. Three... two... one... (slow motion: the Shade drifting in to the glass, going solid in the Lantern's light; Milo's
    // finger over the button; the numbers on the button; on "one" its eyes swing round to him) [scare 4]
    count(lt, sh) {
      const cam = use(G), D = sh.dur, ws = [/^three/i, /^two/i, /^one/i].map((re, i) => wordAt(sh, "s13", re, 0.15 + i * 0.3)), on = ws[2], k = ease(clamp(lt / D));
      G.setLight(1 / 20, lt * 0.4, 0.55 + 0.4 * Math.max(0, Math.sin(lt * 2))); built(TOW, 1, lt * 0.4); G.fireflies(lt * 0.4, 0.5);
      const s = shade0, sd = lerp(E(2.9), E(1.3), sm(-0.4, D, lt)), rev = sm(E(2.6), E(1.6), sd), turn = sm(on, on + 0.25, lt);
      aimC(cam, V(lerp(1.9, 1.8, k), lerp(1.35, 1.3, k), lerp(-7.0, -6.6, k)), V(0.15, 1.0, -0.8), 40); const cp = cam.position.clone();
      G.onTrail(s, sd, lt * 0.4, { reveal: rev, still: true, blink: 1 }); if (turn > 0) { const q = s.root.position, y0 = s.root.rotation.y; let dy = Math.atan2(cp.x - q.x, cp.z - q.z) - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); s.root.rotation.y = y0 + dy * turn; s.root.updateMatrixWorld(); } s.eyes.scale.multiplyScalar(1 + 0.35 * turn);
      const p = cPos(s);
      if (lt > on) shake(cam, 0.012 * Math.exp(-(lt - on) * 5), lt);
      miloAt({ c: miloHi, back: true, armA: [1.4, 0.25], armB: [0.5, 0.5], t: lt * 0.4 });
      const cd = lt < ws[0] ? 3.2 : lt < ws[1] ? 3 : lt < ws[2] ? 2 : 1; flareBtn(W - 150, H * 0.6, cd, 1, 0, lt);
      ws.forEach((w, i) => { if (lt > w - 0.05 && (i === 2 || lt < ws[i + 1] - 0.05)) ink2(String(3 - i), W * 0.5, H * 0.44, 300, i === 2 ? "#ff6a8a" : "#ffffff", (lt - w + 0.05) / 0.2, 0); });
      hud({ light: 1, wave: 25, t: lt });
      return R0({ capY: H * 0.84, fx: { vignette: 0.4 }, post: dofTo(p) });
    },

    // 17. Flare! (Milo slams the button; the Flare drops on the Shade at the glass: white-gold)
    boom(lt, sh) {
      const cam = use(G), D = sh.dur, fl = wordAt(sh, "s14", /^flare/i, 0.1), land = fl + 0.12, a = Math.max(0, lt - land), bk = lt > land ? Math.exp(-a * 3) : 0;
      G.setLight(1 / 20, lt); built(TOW, 1, lt);
      const s = shade0, sd = E(1.2); G.onTrail(s, sd, lt, { reveal: 1, stun: lt > land ? 1 : 0, still: true, flash: bk * 0.8 });
      aimC(cam, V(1.6, 1.7, -5.8), V(0.1, 1.0, -0.5), 44); shake(cam, 0.05 * bk, lt);
      const cen = G.trailPos(sd, 0);
      if (lt < land) { const q = clamp(lt / land), p = cen.clone().add(V(0, lerp(8, 0.6, q * q), 0)); G.sparkAt(p, 0xfff2b0, 1.6); G.beam(p, p.clone().add(V(0, 2, 0)), 0xffd36a, 0.09, 0.8); }
      else { G.flashL.position.copy(cen).add(V(0, 1.5, 0)); G.flashL.intensity = 30 * Math.exp(-a * 5); G.ringAt(cen, 1 + a * 12, 0xffe08a, Math.max(0, 1 - a / 0.6)); G.burst("flare2", a, cen.clone().add(V(0, 0.5, 0)), 110, ["#ffd36a", "#ffffff", "#ff8a3a", "#fff2b0"], 9, 1, { up: 3, g: 4, size: 0.2 }); }
      miloAt({ dir: 1, expr: "determined", armA: [1.7, 0.1], armB: [0.6, 0.5] });
      flareBtn(W - 150, H * 0.6, lt > fl ? 30 - (lt - fl) : 0, 1, lt < fl + 0.2 ? 1 : 0, lt, 1.15);
      flash(0.6 * Math.exp(-a * 8) * (lt > land ? 1 : 0), "#fff6d0");
      banner("FLARE!", "#ffd36a", lt - land + 0.05, H * 0.3, 190, 2);
      hud({ light: 1, wave: 25, t: lt });
      return R0({ capY: H * 0.84 });
    },

    // 18. Stunned. And this close to the lantern, it can't hide. (the Shade frozen, stars round its head, solid in the
    // Lantern's light; every tower fires at once; it bursts)
    finish(lt, sh) {
      const cam = use(G), D = sh.dur, cl = wordAt(sh, "s15", /^close/i, 0.4), hi = wordAt(sh, "s15", /^hide/i, 0.85), fire0 = hi - 0.4, die = hi + 0.45, k = ease(clamp(lt / D));
      G.setLight(1 / 20, lt); built(TOW, 1, lt); G.fireflies(lt, 0.5);
      const s = shade0, sd = E(1.2), p0 = G.trailPos(sd, 0);
      aimC(cam, V(lerp(0.9, 0.95, k), lerp(3.3, 3.5, k), lerp(-9.0, -9.6, k)), V(0.1, 0.8, -1.4), 44);
      if (lt < die) { G.onTrail(s, sd, lt, { reveal: 1, stun: 1, still: true, flash: lt > fire0 && Math.sin(lt * 40) > 0 ? 0.5 : 0 });
        if (lt > fire0) { const c = cPos(s); sparkAt(s, lt, fire0, 0.16); G.zap(G.towerTip("storm"), c, 0xc58bff, Math.floor(lt * 20), 0.04, 7, 0.35); if ((lt - fire0) % 0.3 < 0.2) G.ringAt(V(p0.x, 0, p0.z), 0.6 + ((lt - fire0) % 0.3) * 6, 0xff8a3a, 0.8); hpBar(c.clone().add(V(0, 0.75, 0)), lerp(1, 0.04, (lt - fire0) / (die - fire0)), 1); }
        else hpBar(cPos(s).add(V(0, 0.75, 0)), 1, 1); }
      else { pop("sh2", lt - die, p0.clone().setY(0.5), "#c79bff", 44, 1.4); coin(p0.clone().setY(0.9), 18, (lt - die) / 0.9); }
      miloAt({ dir: 1, expr: lt > die ? "happy" : "determined", look: [0, 0], armA: lt > die ? [2.6, 0.3] : [0.6, 0.5], armB: lt > die ? [2.6, 0.3] : [0.6, 0.5] });
      if (lt < cl) label(cPos(s).add(V(0, -0.95, 0)), "STUNNED", lt / 0.3, "#ffe28a", 96);
      if (lt > cl - 0.05 && lt < die) label(cPos(s).add(V(0, -0.95, 0)), "REVEALED", (lt - cl) / 0.3, "#c79bff", 96);
      if (lt > die) banner("GOT IT!", "#3dff7a", lt - die, H * 0.27, 140, 1.4);
      hud({ light: 1, wave: 25, t: lt });
      return R0({ capY: H * 0.84 });
    },

    // 19. Dawn breaks. The lantern holds. (the sky goes gold over the pines; Milo, arms up, by the Lantern; the game's own
    // end words: DAWN BREAKS, the Lantern holds!)
    dawn(lt, sh) {
      const cam = use(G), D = sh.dur, ho = wordAt(sh, "s16", /^lantern/i, 0.55), k = ease(clamp(lt / D)); G.setMood("dawn"); G.setLight(1 / 20, lt); built(TOW);
      aimC(cam, V(lerp(2.2, 2.6, k), lerp(0.9, 1.4, k), lerp(4.6, 5.6, k)), V(0, lerp(1.4, 1.8, k), -6), 48);
      miloAt({ pos: MP, dir: -1, expr: "happy", armA: [2.7 + Math.sin(lt * 4) * 0.1, 0.3], armB: [2.7 - Math.sin(lt * 4) * 0.1, 0.3], bounce: Math.abs(Math.sin(lt * 7)) * 0.03, tint: tint.dawn });
      kit.sparkle(mhead().add(V(0, 0.4, 0)), lt, sm(0.3, 0.7, lt), 200);
      kit.draw((g) => { const a = clamp(lt / 0.4); g.save(); g.globalAlpha = a * 0.9; g.fillStyle = "rgba(14,12,34,.82)"; g.beginPath(); g.roundRect(110, H * 0.12, W - 220, 300, 44); g.fill(); g.strokeStyle = "rgba(255,214,140,.6)"; g.lineWidth = 6; g.stroke(); g.restore(); });
      ink2("DAWN BREAKS", W / 2, H * 0.12 + 110, 118, "#ffe08a", (lt - 0.05) / 0.35, 0);
      if (lt > ho - 0.3) ink2("The Lantern holds!", W / 2, H * 0.12 + 220, 70, "#ffffff", (lt - ho + 0.3) / 0.35, 0);
      return R0({ capY: H * 0.84, exposure: 1.0 });
    },

    // 20. Sleep tight, Milo. Tomorrow night, there are two trails. (Milo asleep against the Lantern in the morning; then
    // night again, somewhere colder: Frostfen, two frozen trails that meet; eyes opening on both; one pair, close) [scare 5]
    tease(lt, sh) {
      const cam = use(G), D = sh.dur, to = wordAt(sh, "s17", /^tomorrow/i, 0.4), tw = wordAt(sh, "s17", /^two/i, 0.75), E17 = sh.E("s17"), stT = E17 + 0.1;
      if (lt < to - 0.1) { G.setMood("dawn"); G.setLight(1 / 20, lt); built(TOW); const k = ease(clamp(lt / to));
        aimC(cam, V(lerp(2.7, 2.5, k), lerp(1.05, 1.0, k), lerp(3.5, 3.2, k)), V(0.55, 0.55, 0.4), 44);
        miloAt({ pos: V(0.75, 0, 0.6), dir: -1, expr: "peace", sit: 0.32, blink: false, armA: [0.2, 1.4], armB: [0.2, 1.4], tint: tint.dawn }); kit.zzz(mhead(V(0.75, 0, 0.6)).add(V(0.15, -0.1, 0)), lt);
        return R0({ capY: H * 0.84, exposure: 1.0 }); }
      G.setMood("frost"); G.setLight(0, lt); G.focus(V(G.FX0, 0, -10), 16);
      const l = lt - to + 0.1, k = ease(clamp(l / (D - to))); aimC(cam, V(G.FX0 + lerp(0.0, 0.0, k), lerp(2.3, 1.7, k), lerp(4.5, 2.6, k)), V(G.FX0, lerp(1.2, 0.9, k), -14), 46);
      G.setFrostEyes(lt, sm(tw - 0.4, E17, lt));
      if (lt > stT) { const a = lt - stT; const c = C.gloom[8]; G.poseCreature(c, V(G.FX0 + 0.35, 0, lerp(-1.4, 0.4, eo(a / 0.2))), 0, lt, { eyesOnly: a < 0.15, blink: sm(0, 0.12, a), scale: 1.15 }); shake(cam, 0.03 * Math.exp(-a * 7), lt); flash(0.35 * Math.exp(-a * 9), "#bfe8ff"); }
      ink2("FROSTFEN", W / 2, H * 0.17, 120, "#bfe8ff", (l - 0.1) / 0.35, -0.03);
      if (lt > tw - 0.1) ink2("2 TRAILS", W / 2, H * 0.245, 96, "#ffffff", (lt - tw) / 0.3, 0.03);
      black(sm(D - 0.22, D, lt));
      return R0({ capY: H * 0.84, fx: { vignette: 0.5 }, exposure: 0.68 });
    },
  };

  // the silence after a line runs on into the next shot's lead (the stings land there)
  const CARRY = { frost: "eyes", shades: "mother" }, ORIG = { ...SH };
  for (const kk of Object.keys(SH)) { const f0 = SH[kk]; SH[kk] = (lt, sh, t) => {
    let f = f0; if (CARRY[sh.id] && lt < sh.lead - 0.04) { const pv = tl.shots[tl.shots.indexOf(sh) - 1]; f = ORIG[pv.id]; lt += pv.dur; sh = pv; }
    G.reset(t); G.focus(V(0, 0, -5), 14);
    return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { update: () => G.flush(),
    cta: { at: (a, b, wt) => ({ freeText: "KEEP THE LIGHT ALIVE.", chips: [["LANTERN KEEP", "#ffc857"]], tFree: a.t + 0.05, genres: [wt(a, /^lantern/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = () => 0;
  return route;
}
