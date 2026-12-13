// LAST BITE. Neon Serpent (Classic: the open arena, the edge is the wall) on a giant glowing arena at twilight, riders on
// their serpents' heads. Cold open: Tess (seven, the free Venom skin) tied with the champ on 112, one orb from the win,
// and boxed in by her own coils: it freezes, and rewinds. Eat. Grow. Go faster. Don't bite your own tail. Brock (the
// rainbow Prism skin, never loses): every orb makes you longer and faster, golden stars are worth three points (they
// blink, then vanish); Brock goes first: 112, then he hits the wall (the game's crash: the serpent bursts apart from the
// head down). Tess: quick eats chain into a combo; she catches up: 112, tied. But at that speed she coils up and boxes
// herself in. Then a Ghost power-up appears in the pocket: as a Ghost you slither through your own tail. She grabs it,
// goes straight down through two walls of her own body in slow motion, and eats the orb: 113. The board: TESS 113, BROCK
// 112. Brock goes as green as her serpent.
import * as THREE from "three";
import { createSerpentArena, cw, pathOf, route, SKIN, PWC, T, segCol } from "../../sets/serpentarena.js";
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
const TESS = { ...BIG, h: 0.96, headR: 0.29, bw: 0.42, bh: 0.35, top: "#39ff88", bottom: "#2a3a7a", split: 0.36, pattern: "hoodie", patC: "#00b3ff", belt: "#2a2020",
  hat: "headband", hatC: "#00b3ff", band: "#ffffff", hair: "pigtails", hairC: "#5a3420", freckles: true, brows: "#3a2016" };
const BROCK = { ...BIG, h: 1.42, headR: 0.3, bw: 0.58, bh: 0.6, top: "#ff3df0", bottom: "#2a2a4a", split: 0.3, pattern: "tee", patC: "#ffd23f", shirt: "#ffd23f", belt: "#1a1020",
  hat: "cap", hatC: "#ffd23f", band: "#ff3df0", hair: "spiky", hairC: "#2a2222", brows: "#1a1414", shades: "#2a2440" };
const FOLK = (i) => ({ ...BIG, h: 1.12 + (i % 3) * 0.08, headR: 0.27, bw: 0.48, bh: 0.56, top: ["#ff8ad8", "#3ec5ff", "#ffd23f", "#7dffb0", "#a05aff", "#ff8a3a"][i % 6], bottom: ["#2a3a5a", "#3a3a4a", "#5a4a3a"][i % 3], split: 0.3,
  pattern: ["tee", "hoodie", "stripes", "plaid", "tee", "hoodie"][i % 6], patC: "#f4f0e6", shirt: "#f2f0ea", belt: "#2a2020", hat: ["cap", "none", "none", "headband", "none", "cap"][i % 6],
  hatC: ["#3a6ab8", "#000", "#000", "#ffd23f", "#000", "#c8323a"][i % 6], band: "#8a2a2e", hair: ["tuft", "bangs", "curly", "sides", "ponytail", "spiky"][i % 6],
  hairC: ["#2a2222", "#5a3a22", "#1a1a2a", "#c8a050", "#6a3a22", "#2a2222"][i % 6], brows: "#2a2222" });

// ------------------------------------------------------------------ the runs (grid routes; a serpent is the last L squares behind its head)
// Tess's last moments: along the bottom, once round the outside (ring A), once round inside it (ring B, closed: the box),
// into the pocket (up the left, along the top), then straight down: the Ghost at (17,10), through ring B (17,11), through
// ring A (17,12), and the orb at (17,14)
const RT = route([22, 16], [30, 16], [30, 1], [9, 1], [9, 2], [2, 2], [2, 12], [12, 12], [12, 5], [19, 5], [19, 12], [13, 12], [13, 6], [18, 6], [18, 11], [14, 11], [14, 7], [17, 7], [17, 17]);
const pT = pathOf(RT), LT = 60;
const iP0 = pT.idx(14, 10), iHook = pT.idx(14, 8), iG = pT.idx(17, 10), iCB = pT.idx(17, 11), iCA = pT.idx(17, 12), iO = pT.idx(17, 14), iTop = pT.idx(17, 7), iA0 = pT.idx(12, 12);
const GHOST = [17, 10], ORB = [17, 14];
// Brock's run: up and down the left half, then a dash along row 4 into the right-hand wall
const RB = route([2, 2], [2, 15], [6, 15], [6, 2], [10, 2], [10, 15], [14, 15], [14, 4], [31, 4]);
const pB = pathOf(RB), iBEnd = RB.length - 1;
// Tess's combo: a snaking run, three orbs one after another
const RC = route([2, 17], [2, 9], [9, 9], [9, 14], [20, 14], [20, 6], [27, 6]);
const pC = pathOf(RC);
const C_ORBS = [[9, 11], [13, 14], [19, 14]].map(([x, y]) => [x, y, pC.idx(x, y)]);

export async function makeShots(renderer, tl) {
  const G = createSerpentArena();
  const tess = G.makeSerpent(), brock = G.makeSerpent();
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, ...o });
  const tessC = mk(UP(TESS), { res: 1.6 }), tessHi = mk(UP(TESS), { res: 3.2 }), brockC = mk(UP(BROCK), { res: 1.6 }), brockHi = mk(UP(BROCK), { res: 3.2 });
  const folk = Array.from({ length: 6 }, (_, i) => mk(UP(FOLK(i)), { res: 1.1 }));
  const SHt = (id) => tl.shots.find((s) => s.id === id), WA = (shot, line, re, f) => (SHt(shot) ? wordAt(SHt(shot), line, re, f) : 1);

  // ------------------------------------------------------------------ drawing helpers
  const resetAll = () => { tess.set({ vis: false }); brock.set({ vis: false }); G.showOrbs([]); G.showStars([]); G.showPws([]); G.showRips([]); G.sparks.clear(); G.sparks.done(); G.board.visible = false; };
  const serp = (S, path, h, L, skin, o = {}) => S.set({ path, h, L, skin, t: o.t ?? 0, ...o });
  // a player riding on the head (the card's feet on the top of the head)
  const ride = (c, S, o = {}) => { const p = S.headTop(); const f = S.head.localToWorld(V(1, 0.37 * T, 0)); const [ax] = kit.toScreen(p), [bx] = kit.toScreen(f);
    return P(c, { pos: p, dir: o.dir ?? (bx >= ax ? 1 : -1), expr: "determined", armA: [1.2, 0.6], armB: [1.2, 0.6], ...o }); };
  const burst = (x, y, h, age, seed, n = 14, sp = 6, cols = ["#ffffff"], life = 0.5) => { if (age < 0 || age > life) return;
    for (let j = 0; j < n; j++) { const a = hsh(seed, j) * TAU, v = sp * (0.3 + 0.7 * hsh(seed, j, 2)), d = (1 - Math.exp(-4 * age)) / 4, up = (hsh(seed, j, 3) - 0.3) * sp * 0.6;
      G.sparks.add(cw(x, y, h).add(V(Math.cos(a) * v * d, up * d, Math.sin(a) * v * d)), cols[j % cols.length], 1.5 * (1 - age / life)); } };

  // ------------------------------------------------------------------ 2D: the HUD, labels, game-style pops and banners
  const gfont = (px) => `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`;
  const gtext = (g, s, x, y, px, col, a = 1, stroke = 0.16, align = "center") => { g.save(); g.globalAlpha = a; g.font = gfont(px); g.textAlign = align; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * stroke; g.strokeStyle = "rgba(4,6,22,.95)"; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.restore(); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); const hw = Math.min(W / 2 - 10, text.length * px * 0.32 + 30); kit.ink(g, text, clamp(x + dx, hw, W - hw), clamp(y + dy, 330, H * 0.74), px * s, col, rot, clamp(k * 4)); });
  const inkAt = (text, x, y, px, col, a, rot = -0.04) => kit.draw((g) => { if (a <= 0) return; kit.ink(g, text, x, y, px * (0.7 + 0.3 * eo(a * 3)), col, rot, clamp(a * 5)); });
  // a pop like the game's (K.pop): springs in, drifts up, fades
  const gpop = (p, text, col, px, a, dur = 1.2, dy0 = 0) => kit.draw((g) => { if (a < 0 || a > dur) return; const [x, y] = kit.toScreen(p), s = a < 0.12 ? 0.5 + 0.5 * a / 0.12 : 1 + 0.06 * Math.exp(-a * 6), f = a > dur - 0.3 ? (dur - a) / 0.3 : 1;
    const hw = px * text.length * 0.36 + 30; g.save(); g.translate(clamp(x, hw, W - hw), clamp(y + dy0 - a * 50, 330, H * 0.74)); g.scale(s, s); gtext(g, text, 0, 0, px, col, clamp(f)); g.restore(); });
  // a big game banner (solid, springs in, holds; fades only at its very end)
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6, sub = null) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.25 ? Math.max(0, (dur - a) / 0.25) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); gtext(g, text, 0, 0, px, col, k * f, 0.2); if (sub) gtext(g, sub, 0, px * 0.85, px * 0.48, "#ffffff", k * f, 0.2); g.restore(); }); };
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  // the HUD (the game's: LENGTH on the left, the kit's score in the middle, the mode on the right, the power-up chip with
  // its draining bar), on a solid band across the top, always whole in the frame. o.rival: the score to beat (a film tag)
  const HUD = (o) => kit.draw((g) => { const y0 = 54, hh = 150, x0 = 30, w = W - 60, skin = SKIN[o.skin || "venom"];
    g.save(); g.fillStyle = "rgba(6,10,34,1)"; g.beginPath(); g.roundRect(x0, y0, w, hh, 40); g.fill();
    const lg = g.createLinearGradient(x0, 0, x0 + w, 0); lg.addColorStop(0, skin.rainbow ? "#ff3d3d" : skin.c[0]); lg.addColorStop(0.5, skin.rainbow ? "#3dff7a" : "#8a7bff"); lg.addColorStop(1, skin.rainbow ? "#6b3dff" : skin.c[1]); g.strokeStyle = lg; g.lineWidth = 6; g.stroke();
    gtext(g, "LENGTH", x0 + 40, y0 + 46, 30, "#b8c8ff", 1, 0.1, "left"); gtext(g, String(o.len ?? 4), x0 + 40, y0 + 104, 56, "#ffffff", 1, 0.12, "left");
    const sb = o.bump ? 1 + 0.25 * Math.exp(-o.bump * 8) * (o.bump > 0 ? 1 : 0) : 1; g.save(); g.translate(W / 2, y0 + hh / 2 + 4); g.scale(sb, sb); gtext(g, String(o.score ?? 0), 0, 0, 96, o.scoreCol || "#ffffff", 1, 0.12); g.restore();
    if (o.ghost != null && o.ghost > 0) { const bx = W - x0 - 290, by = y0 + 30, c = PWC.ghost[0]; g.fillStyle = "rgba(4,6,20,1)"; g.beginPath(); g.roundRect(bx, by, 250, 90, 26); g.fill(); g.strokeStyle = c; g.lineWidth = 4; g.stroke();
      gtext(g, "GHOST", bx + 125, by + 40, 40, c, 1, 0.1); g.fillStyle = c; g.beginPath(); g.roundRect(bx + 18, by + 70, 214 * clamp(o.ghost), 8, 4); g.fill(); }
    else { gtext(g, "CLASSIC", W - x0 - 40, y0 + 46, 30, "#b8c8ff", 1, 0.1, "right");
      gtext(g, o.rival != null ? "BROCK " + o.rival : (skin.name || "").toUpperCase(), W - x0 - 40, y0 + 104, 44, o.rival != null ? "#ffd23f" : "#ffffff", 1, 0.12, "right"); }
    g.restore(); });

  // ------------------------------------------------------------------ cameras
  const aimC = (cam, pos, look, fov) => { if (pos.y < 0.4) pos.y = 0.4; aim(cam, pos, look, fov); };
  const R0 = (o = {}) => ({ fx: { grain: 0, vignette: 0.2, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY ?? H * 0.84, exposure: o.exposure });
  // a point on the grid in world space
  const gp = (x, y, h = 0) => cw(x, y, h);
  const rel = (S, f, u, sd) => { const a = S.head.rotation.y, p = S.head.position; return V(p.x + Math.cos(a) * f + Math.sin(a) * sd, u, p.z - Math.sin(a) * f + Math.cos(a) * sd); };
  const bodyPt = (pa, u, hh = 0) => { const q = pa.at(u); return cw(q[0], q[1], hh); };
  const crowd = (lt, f = () => ({}), side = 1, x0 = -6) => folk.forEach((c, i) => { const p = V(x0 + i * 2.2, 0, side * (G.FD / 2 + 3.4)); P(c, { pos: p, dir: i % 2 ? 1 : -1, expr: "happy", armA: [0.4, 0.3], armB: [0.4, 0.3], t: lt, ...f(i, p) }); });
  const cheerO = (lt, i) => ({ expr: "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.07, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });

  // the climax state: Tess at route position h (body LT), the orb at ORB (until eaten), the Ghost (k: spawned 0..1, until eaten)
  const tessAt = (h, t, o = {}) => { const ate = h >= iO, L = LT + (ate ? clamp(h - iO) : 0), lumps = ate ? [h - iO] : [];
    const gh = o.ghost ?? (h >= iG ? 1 : 0); serp(tess, pT, h, L, SKIN.venom, { t, ghost: gh, lumps, chomp: o.chomp || 0, tongue: o.tongue || 0, look: o.look });
    G.showOrbs(ate ? [] : [{ x: ORB[0], y: ORB[1], t, col: SKIN.venom.c[1] }]);
    const pw = o.pw ?? 0; G.showPws(pw > 0 && h < iG ? [{ x: GHOST[0], y: GHOST[1], k: "ghost", t, sc: eo(pw * 1.5), face: G.camera.position }] : []); };

  const SH = {
    // 1-2. Tess is tied with the champ. One more orb wins it. / But she's boxed in by her own tail! (inside the coil, on her
    // head; up and back to the whole coil and the orb outside it; on "boxed" it all stops)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, fz = sh.L("h2") + 0.15, l = Math.max(0, lt - fz), tt = Math.min(lt, fz);
      const wt = WA("hook", "h1", /^tied/i, 0.25), wo = WA("hook", "h1", /^orb/i, 0.6), wb = WA("hook", "h2", /^boxed/i, 0.5);
      const h = lerp(iHook - 1.6, iHook - 0.2, clamp(tt / fz)); tessAt(h, tt, { tongue: (tt % 1.6) < 0.3 ? (tt % 1.6) / 0.3 : 0, look: [1, 0.2] });
      const hp = tess.head.position.clone(), k = ease(clamp(lt / (fz + 0.4)));
      // from close behind her shoulder, up and back over the coil (the orb outside in the bottom of the frame)
      const c0 = rel(tess, 2.2, 1.9, 3.6), l0 = hp.clone().add(V(0, 1.0, 0)), c1 = gp(15.5, 19.6, 17), l1 = gp(15.6, 9.6, 0);
      G.focus(gp(15.5, 9, 0), 16); aimC(cam, c0.lerp(c1, k), l0.lerp(l1, k), lerp(46, 50, k)); if (lt < fz) hand(cam, 0.02, lt);
      ride(tessHi, tess, { expr: lt > wb - 0.2 ? "worried" : "determined", look: [0.4, 0.2], sweat: lt > wb ? 1 : 0, armA: [1.5, 0.7], armB: [1.4, 0.7], t: tt });
      HUD({ len: LT, score: 112, rival: 112 });
      label(gp(ORB[0], ORB[1], 1.6), "ONE MORE ORB!", (lt - wo) / 0.4, "#5ff3ff", 82, 0, -40, 0.04);
      if (lt > wt - 0.1) inkAt("TIED: 112", W / 2, 300, 100, "#ffd23f", (lt - wt) / 0.4 * clamp((wo - 0.1 - lt) / 0.2 + 1));
      if (lt > wb - 0.1) banner("BOXED IN!", "#ff5f7a", lt - wb + 0.2, H * 0.25, 140, 99);
      if (l > 0) flash(0.5 * (1 - l / 0.25));
      return R0({ capY: H * 0.84, fx: { vignette: 0.25 + 0.15 * clamp(l * 3) } });
    },

    // 3. Rewind to the start. (from above: the coil unwinds backwards and the serpent shrinks)
    rewind(lt, sh) {
      const cam = use(G), D = sh.dur, k = clamp(lt / D), h = lerp(iHook, iA0 - 14, Math.pow(k, 0.85)), L = lerp(LT, 34, k);
      serp(tess, pT, h, L, SKIN.venom, { t: lt, look: [-1, 0] }); G.showOrbs([{ x: ORB[0], y: ORB[1], t: lt }]); ride(tessC, tess, { expr: "surprised", t: lt });
      G.focus(gp(14, 8.5), 18); aimC(cam, gp(lerp(15.5, 14, k), lerp(19.6, 21, k), lerp(17, 21, k)), gp(lerp(15.6, 13.5, k), lerp(9.6, 8.6, k), 0), 50);
      rewindFx(Math.sin(k * Math.PI) * 0.9 + 0.1, lt);
      kit.draw((g2) => { g2.fillStyle = "rgba(10,12,40,1)"; g2.beginPath(); g2.roundRect(W / 2 - 300, 130, 600, 140, 70); g2.fill(); kit.ink(g2, "◀◀ REWIND", W / 2, 200, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))); });
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.62 });
    },

    // 4. Neon Serpent. Eat. Grow. Go faster. And don't bite your own tail! (down from the moon onto the arena; Brock's
    // serpent racing along, eating an orb)
    intro(lt, sh) {
      const cam = use(G), D = sh.dur, h = 6 + lt * 5.5, L = 9 + (lt > 1.6 ? 1 : 0);
      serp(brock, pB, h, L, SKIN.prism, { t: lt, tongue: (lt % 1.3) < 0.3 ? (lt % 1.3) / 0.3 : 0 }); ride(brockC, brock, { expr: "grin" });
      const orbI = Math.round(6 + 1.6 * 5.5); if (lt < 1.6) G.showOrbs([{ x: RB[orbI][0], y: RB[orbI][1], t: lt, col: "#4a5aff" }]);
      const k = ease(clamp(lt / (D * 0.8))), hp = brock.head.position.clone(); G.focus(hp, 14);
      aimC(cam, V(-30, 80, 160).lerp(hp.clone().add(V(9, 6.5, 10)), k), V(-40, 60, -300).lerp(hp.clone().add(V(0, 0.8, 0)), k), lerp(44, 48, k));
      const w0 = WA("intro", "s1", /^neon/i, 0.05), we = WA("intro", "s1", /^eat/i, 0.3), wf = WA("intro", "s1", /^faster/i, 0.5), wd = WA("intro", "s1", /^don/i, 0.7);
      kit.draw((g2) => { const a0 = clamp((lt - w0) * 5) * clamp((we - 0.1 - lt) / 0.2 + 1);
        g2.save(); const s0 = 0.7 + 0.3 * eo((lt - w0) * 3); g2.translate(W / 2, H * 0.22); g2.scale(s0, s0); gtext(g2, "NEON", 0, -90, 170, "#39ff88", a0, 0.14); gtext(g2, "SERPENT", 0, 70, 150, "#ff3df0", a0, 0.14); g2.restore();
        const words = [["EAT.", /^eat/i, "#5ff3ff"], ["GROW.", /^grow/i, "#39ff88"], ["GO FASTER.", /^go$/i, "#ffd23f"]];
        words.forEach(([w, re, col], i) => { const tw = WA("intro", "s1", re, 0.3 + i * 0.1); kit.ink(g2, w, W / 2, H * 0.12 + i * 105, 100 * (0.7 + 0.3 * eo((lt - tw) * 3)), col, -0.04, clamp((lt - tw) * 5) * clamp((wd - 0.1 - lt) / 0.15 + 1)); });
        kit.ink(g2, "DON'T BITE", W / 2, H * 0.14, 110 * (0.7 + 0.3 * eo((lt - wd) * 3)), "#ffffff", -0.04, clamp((lt - wd) * 5));
        kit.ink(g2, "YOUR OWN TAIL!", W / 2, H * 0.215, 110 * (0.7 + 0.3 * eo((lt - wd - 0.25) * 3)), "#ff5f7a", -0.04, clamp((lt - wd - 0.25) * 5)); });
      void wf; return R0({ capY: H * 0.84 });
    },

    // 5. Brock. The rainbow Prism skin. Never loses. (alongside him on the head of his rainbow serpent)
    brock(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), h = 30 + lt * 1.6, L = 14;
      serp(brock, pB, h, L, SKIN.prism, { t: lt }); const hp = brock.head.position.clone(); G.focus(hp, 10);
      const wp = WA("brock", "s2", /^rainbow/i, 0.3), wn = WA("brock", "s2", /^never/i, 0.7);
      ride(brockHi, brock, { expr: lt > wn ? "smug" : "grin", armA: lt > wn ? [0.7, 1.5] : [1.0, 0.6], armB: lt > wn ? [0.7, 1.5] : [2.5 + Math.sin(lt * 6) * 0.06, 0.4] });
      aimC(cam, rel(brock, lerp(6.0, 5.4, k), lerp(2.3, 2.4, k), lerp(3.2, 2.8, k)), hp.clone().add(V(0, 0.95, 0)), 44);
      kit.sparkle(hp.clone().add(V(0, 0.2, 0)), lt, sm(wp - 0.1, wp + 0.3, lt), 240);
      inkAt("PRISM SKIN", W / 2, H * 0.72, 92, "#ffd23f", (lt - wp) / 0.5, 0.03);
      label(head(brockHi).add(V(0, 0.6, 0)), "NEVER LOSES", (lt - wn) / 0.5, "#ffffff", 84, 0, -70);
      return R0({ post: dofTo(head(brockHi), 0.0008, 0.007), capY: H * 0.84 });
    },

    // 6. Tess. Seven years old. The free skin. (on her little green Venom serpent, four squares long)
    tess(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), h = 3 + lt * 1.2;
      serp(tess, pC, h, 4, SKIN.venom, { t: lt, tongue: (lt % 1.5) < 0.3 ? (lt % 1.5) / 0.3 : 0 }); const hp = tess.head.position.clone(); G.focus(hp, 10);
      const ws = WA("tess", "s3", /^seven/i, 0.3), wf = WA("tess", "s3", /^free/i, 0.75);
      ride(tessHi, tess, { expr: lt > wf ? "determined" : "smile", armA: [1.0, 0.6], armB: lt > ws && lt < ws + 0.9 ? [2.6, 0.3] : [1.0, 0.6] });
      aimC(cam, rel(tess, lerp(5.4, 4.8, k), lerp(2.0, 2.1, k), lerp(-3.0, -2.6, k)), hp.clone().add(V(0, 0.8, 0)), 44);
      if (lt > ws) label(head(tessHi).add(V(0, 0.55, 0)), "AGE 7", (lt - ws) / 0.5, "#39ff88", 84, 0, -60);
      inkAt("FREE SKIN", W / 2, H * 0.72, 92, "#5ff3ff", (lt - wf) / 0.5, 0.03);
      return R0({ post: dofTo(head(tessHi), 0.0008, 0.007), capY: H * 0.84 });
    },

    // 7. Every orb you eat makes you longer... and faster. (Brock eats one: +1, the lump runs down his body, a square
    // longer; then the next, and he speeds up)
    grow(lt, sh) {
      const cam = use(G), D = sh.dur, we = WA("grow", "s4", /^eat/i, 0.35), wl = WA("grow", "s4", /^longer/i, 0.55), wf = WA("grow", "s4", /^faster/i, 0.85);
      // two orbs on the route along row 15 (x 6 -> 10): eaten on "eat" and on "faster"; the pace picks up after each
      const i1 = pB.idx(6, 13), i2 = pB.idx(6, 7);
      const h = tmap([[0, i1 - 3.5], [we, i1], [wf, i2], [D, i2 + (D - wf) * 7.5]])(lt), L = 14 + (h >= i1 ? clamp(h - i1) : 0) + (h >= i2 ? clamp(h - i2) : 0);
      const lumps = [h - i1, h - i2].filter((l) => l >= 0 && l < L);
      serp(brock, pB, h, L, SKIN.prism, { t: lt, lumps, chomp: Math.max(Math.exp(-(lt - we) * 6) * (lt > we ? 1 : 0), Math.exp(-(lt - wf) * 6) * (lt > wf ? 1 : 0)) });
      G.showOrbs([...(h < i1 ? [{ x: RB[i1][0], y: RB[i1][1], t: lt, col: "#4a5aff" }] : []), ...(h < i2 ? [{ x: RB[i2][0], y: RB[i2][1], t: lt, col: "#4a5aff" }] : [])]);
      G.showRips([{ x: RB[i1][0], y: RB[i1][1], k: (lt - we) / 1.1, col: "#4a5aff", s: 0.25 }, { x: RB[i2][0], y: RB[i2][1], k: (lt - wf) / 1.1, col: "#4a5aff", s: 0.25 }]);
      G.sparks.clear(); burst(RB[i1][0], RB[i1][1], 0.5, lt - we, 3, 16, 7, ["#ff3d3d", "#3dff7a", "#4a5aff", "#ffffff"]); burst(RB[i2][0], RB[i2][1], 0.5, lt - wf, 5, 16, 7, ["#ffd23f", "#3dd8ff", "#ff3df0", "#ffffff"]); G.sparks.done();
      const hp = brock.head.position.clone(), k = ease(clamp(lt / D)); G.focus(hp, 14);
      aimC(cam, rel(brock, lerp(6.5, 6.0, k), lerp(4.6, 4.8, k), lerp(5.6, 5.8, k)), rel(brock, 1.6, 0.4, 0), 48);
      if (lt > wf) shake(cam, 0.03, lt);
      ride(brockC, brock, { expr: "grin", look: [0, 0.6] });
      HUD({ skin: "prism", len: Math.round(L), score: 31 + (lt > we ? 1 : 0) + (lt > wf ? 1 : 0), bump: lt > wf ? lt - wf : lt > we ? lt - we : 0 });
      gpop(gp(RB[i1][0], RB[i1][1], 1.5), "+1", "#ffffff", 90, lt - we, 1.1);
      if (lt > wl - 0.1 && lt < wf - 0.05) label(bodyPt(pB, h - 4, 0.6), "LONGER!", (lt - wl) / 0.4, "#39ff88", 96, 0, 90, -0.06);
      if (lt > wf - 0.05) { label(hp.clone().add(V(0, 1.5, 0)), "FASTER!", (lt - wf) / 0.4, "#ffd23f", 110, 0, -80, 0.05); kit.lines(hp.clone().add(V(0, 0.4, 2.4)), lt * 3, clamp((lt - wf) * 4)); }
      return R0({ capY: H * 0.84 });
    },

    // 8. Golden stars are worth three points. Grab them before they vanish! (a star turning ahead of him; it starts to blink
    // (the game: its last two seconds); he grabs it: +3, and two squares longer)
    star(lt, sh) {
      const cam = use(G), D = sh.dur, w3 = WA("star", "s5", /^three/i, 0.35), wv = WA("star", "s5", /^vanish/i, 0.92);
      const iS = pB.idx(10, 9), tg = Math.max(w3 + 0.6, wv - 0.05), h = tmap([[0, iS - 9], [tg, iS], [D, iS + (D - tg) * 6]])(lt), ate = lt >= tg, L = 18 + (ate ? clamp((h - iS) / 2) * 2 : 0);
      serp(brock, pB, h, L, SKIN.prism, { t: lt, lumps: ate ? [h - iS] : [], chomp: ate ? Math.exp(-(lt - tg) * 6) : 0 });
      const blink = lt > w3 + 0.3 && !ate && Math.floor(lt * 8) % 2 === 1; if (!ate) G.showStars([{ x: 10, y: 9, t: lt, blink, sc: 1.25 }]);
      G.showRips([{ x: 10, y: 9, k: (lt - tg) / 1.1, col: "#ffd23f", s: 1.4 }]); G.sparks.clear(); burst(10, 9, 0.7, lt - tg, 9, 26, 9, ["#ffd23f", "#fff6c0", "#ffffff"], 0.6); G.sparks.done();
      const hp = brock.head.position.clone(), sp = gp(10, 9, 0.8), k = ease(clamp(lt / D)); G.focus(sp, 12);
      aimC(cam, sp.clone().add(V(lerp(5.5, 4.6, k), lerp(4.2, 4.6, k), lerp(5.5, 4.8, k))), sp.clone().lerp(hp, 0.3).add(V(0, 0.4, 0)), 48);
      ride(brockC, brock, { expr: ate ? "laugh" : "determined", look: [0, 0.6], armB: ate ? [2.6, 0.3] : [1.0, 0.6] });
      HUD({ skin: "prism", len: Math.round(L), score: 58 + (ate ? 3 : 0), bump: ate ? lt - tg : 0 });
      if (!ate) label(sp.clone().add(V(0, 0.9, 0)), "3 POINTS", (lt - w3) / 0.4, "#ffd23f", 92, 0, -60, 0.04);
      gpop(sp.clone().add(V(0, 1.2, 0)), "+3", "#ffe36e", 130, lt - tg, 1.2);
      return R0({ capY: H * 0.84 });
    },

    // 9. Brock went first. One hundred and twelve... then he hit the wall. (racing along row 4 at full speed, the score on
    // 112; into the right-hand edge: CRASHED!, and the serpent bursts apart from the head down, Brock tumbling off)
    crash(lt, sh) {
      const cam = use(G), D = sh.dur, w1 = WA("crash", "s6", /^one/i, 0.35), ww = WA("crash", "s6", /^wall/i, 0.92), tc = ww - 0.05;
      const h = Math.min(iBEnd, tmap([[0, iBEnd - 14], [tc, iBEnd]])(lt)), L = 60, dk = Math.max(0, (lt - tc) * 50);
      const sk = SKIN.prism; serp(brock, pB, h, L, sk, { t: Math.min(lt, tc), cut: Math.min(L, dk) });
      // the game's death: every square bursts in turn from the head down (head: a big burst)
      G.sparks.clear(); for (let i = 0; i < Math.min(L, dk + 1); i++) { const [x, y] = RB[Math.max(0, iBEnd - i)], age = lt - tc - i / 50, c = segCol(sk, i, L, tc).getStyle(); burst(x, y, 0.5, age, i + 0.5, i === 0 ? 30 : 6, i === 0 ? 11 : 6, [c, "#ffffff"], 0.6); } G.sparks.done();
      const hp = gp(31, 4, 0), k = ease(clamp(lt / D)); G.focus(gp(26, 4), 14);
      const crashCam = gp(23, 9.6, 6.5), crashLook = gp(29.5, 4.2, 0.3);
      if (lt < tc) { const b = brock.head.position.clone(); aimC(cam, b.clone().add(V(-6.5, 5.2, 7.5)).lerp(crashCam, sm(tc - 1.2, tc, lt)), b.clone().add(V(2, 0.2, 0)).lerp(crashLook, sm(tc - 1.2, tc, lt)), 50); }
      else aimC(cam, crashCam, crashLook, 50);
      if (lt > tc) shake(cam, 0.12 * Math.exp(-(lt - tc) * 5), lt);
      // Brock: riding, then flung off the front, tumbling onto the floor
      const fl = clamp((lt - tc) / 0.7), fp = lt < tc ? null : hp.clone().add(V(lerp(0, -2.6, fl), 1.15 + 2.4 * Math.sin(fl * Math.PI) * (1 - fl * 0.3) - (fl >= 1 ? 1.15 : fl * 1.15), lerp(0, 1.6, fl)));
      if (lt < tc) ride(brockC, brock, { expr: lt > w1 ? "smug" : "grin", armA: [2.6, 0.3], armB: [1.0, 0.6] });
      else P(brockC, { pos: fp, dir: -1, expr: "shock", roll: fl < 1 ? -fl * 5 : -1.4, armA: [2.8, 0.2], armB: [2.8, 0.2], t: lt });
      HUD({ skin: "prism", len: lt < tc ? L : Math.max(0, Math.round(L - dk)), score: Math.round(lerp(104, 112, clamp((lt - 0.2) / Math.max(0.3, w1 - 0.2)))) });
      if (lt > w1 - 0.1 && lt < tc) inkAt("112!", W / 2, 330, 120, "#ffd23f", (lt - w1) / 0.4);
      if (lt > tc) { banner("CRASHED!", "#ff5f7a", lt - tc, H * 0.6, 140, 99); flash(0.5 * (1 - (lt - tc) / 0.2)); }
      return R0({ capY: H * 0.84 });
    },

    // 10. Tess went next. Eat them quick, for a combo! (three orbs one after another: COMBO x2, COMBO x3)
    combo(lt, sh) {
      const cam = use(G), D = sh.dur, wq = WA("combo", "s7", /^quick/i, 0.45), wc = WA("combo", "s7", /^combo/i, 0.85);
      const [o1, o2, o3] = C_ORBS, t1 = Math.max(0.5, wq - 0.35), t2 = Math.max(t1 + 0.6, (wq + wc) / 2 - 0.1), t3 = Math.max(t2 + 0.5, wc);
      const h = tmap([[0, o1[2] - 5], [t1, o1[2]], [t2, o2[2]], [t3, o3[2]], [D, o3[2] + (D - t3) * 6]])(lt), ts = [t1, t2, t3], n = ts.filter((x) => lt >= x).length, L = 11 + C_ORBS.reduce((a, o) => a + (h >= o[2] ? clamp(h - o[2]) : 0), 0);
      serp(tess, pC, h, L, SKIN.venom, { t: lt, lumps: C_ORBS.map((o) => h - o[2]).filter((l) => l >= 0), chomp: ts.reduce((a, x) => Math.max(a, lt > x ? Math.exp(-(lt - x) * 6) : 0), 0) });
      // one orb at a time: the next one appears as the last is eaten
      const cur = C_ORBS[n]; G.showOrbs(cur ? [{ x: cur[0], y: cur[1], t: lt, sc: n ? eo((lt - ts[n - 1]) * 4) : 1 }] : []);
      G.showRips(C_ORBS.map((o, i) => ({ x: o[0], y: o[1], k: (lt - ts[i]) / 1.1, col: "#00b3ff", s: 0.3 })));
      G.sparks.clear(); C_ORBS.forEach((o, i) => burst(o[0], o[1], 0.5, lt - ts[i], 20 + i, 18, 7, ["#39ff88", "#00b3ff", "#ffffff"])); G.sparks.done();
      const hp = tess.head.position.clone(), mid = gp(13, 12.5, 0), k = ease(clamp(lt / D)); G.focus(mid, 14);
      aimC(cam, gp(lerp(11.5, 16.5, k), 19.2, 5.2), hp.clone().lerp(gp(lerp(11, 17, k), 12.5, 0), 0.5).add(V(0, 0.6, 0)), 50);
      ride(tessC, tess, { expr: n >= 2 ? "laugh" : "determined", armB: n >= 2 ? [2.6, 0.3] : [1.0, 0.6] });
      HUD({ len: Math.round(L), score: 40 + (n >= 1 ? 1 : 0) + (n >= 2 ? 2 : 0) + (n >= 3 ? 3 : 0), bump: n ? lt - ts[n - 1] : 0 });
      // the game's pops: +1 at each, then COMBO x2 (white), COMBO x3 (white)
      gpop(gp(o1[0], o1[1], 1.4), "+1", "#ffffff", 80, lt - t1, 0.9);
      gpop(gp(o2[0], o2[1], 1.4), "COMBO x2", "#ffffff", 84, lt - t2, 1.3, -170);
      gpop(gp(o3[0], o3[1], 1.4), "COMBO x3", "#ffffff", 96, lt - t3, 1.4, -170);
      if (n >= 2) shake(cam, 0.03 * Math.exp(-(lt - ts[n - 1]) * 6), lt);
      void hp; return R0({ capY: H * 0.84 });
    },

    // 11. She caught up fast. One hundred and twelve. Tied! (racing along the top of ring A at full speed, an orb: 111 ->
    // 112; the score turns gold: TIED!)
    tied(lt, sh) {
      const cam = use(G), D = sh.dur, wt = WA("tied", "s8", /^tied/i, 0.85), w1 = WA("tied", "s8", /^one/i, 0.45), iE = pT.idx(16, 5);
      const h = tmap([[0, iE - 10], [w1, iE], [D, iE + (D - w1) * 7]])(lt), ate = lt >= w1, L = LT - 1 + (ate ? clamp(h - iE) : 0);
      serp(tess, pT, h, L, SKIN.venom, { t: lt, lumps: ate ? [h - iE] : [], chomp: ate ? Math.exp(-(lt - w1) * 6) : 0 });
      if (!ate) G.showOrbs([{ x: 16, y: 5, t: lt }]); G.showRips([{ x: 16, y: 5, k: (lt - w1) / 1.1, col: "#00b3ff", s: 0.5 }]); G.sparks.clear(); burst(16, 5, 0.5, lt - w1, 31, 18, 7, ["#39ff88", "#00b3ff", "#ffffff"]); G.sparks.done();
      const hp = tess.head.position.clone(), k = ease(clamp(lt / D)); G.focus(hp, 16);
      aimC(cam, rel(tess, lerp(7.5, 6.6, k), lerp(3.6, 3.4, k), lerp(4.6, 4.0, k)), rel(tess, -1.0, 0.9, 0), 50); hand(cam, 0.03, lt);
      ride(tessC, tess, { expr: lt > wt ? "laugh" : "determined", armA: lt > wt ? [2.6, 0.3] : [1.2, 0.6], armB: lt > wt ? [2.6, 0.3] : [1.2, 0.6] });
      kit.lines(hp.clone().add(V(-2.4, 0.5, 0)), lt * 3, 0.9);
      const sc = Math.round(lerp(98, 111, clamp(lt / Math.max(0.4, w1 - 0.1)))) + (ate ? 1 : 0);
      HUD({ len: Math.round(L), score: sc, scoreCol: lt > wt - 0.05 ? "#ffd23f" : "#ffffff", rival: 112, bump: ate ? lt - w1 : 0 });
      if (lt > wt - 0.1) banner("TIED!", "#ffd23f", lt - wt + 0.1, H * 0.2, 170, 99, "112 - 112");
      return R0({ capY: H * 0.84 });
    },

    // 12. But at that speed, she coiled up... and boxed herself in! (from above: round the outside, round again inside it,
    // into the middle: shut in by her own body)
    coil(lt, sh) {
      const cam = use(G), D = sh.dur, wc = WA("coil", "s9", /^coiled/i, 0.45), wb = WA("coil", "s9", /^boxed/i, 0.8);
      const h = tmap([[0, iA0 - 4], [wb, iP0 + 0.5], [D, iP0 + 1.2]])(lt);
      tessAt(h, lt, {}); G.focus(gp(15.5, 8.5), 14);
      const k = ease(clamp(lt / D)); aimC(cam, gp(15.5, lerp(20.5, 18.5, k), lerp(24, 21, k)), gp(15.5, 8.6, 0), 50);
      ride(tessC, tess, { expr: lt > wb ? "shock" : "determined", t: lt, sweat: lt > wb ? 1 : 0 });
      HUD({ len: LT, score: 112, rival: 112 });
      if (lt > wb - 0.05) { banner("BOXED IN!", "#ff5f7a", lt - wb + 0.05, H * 0.3, 130, 99); }
      // the box: the closed inner ring lights up once she is inside it
      if (lt > wb) kit.draw((g) => { g.save(); g.globalAlpha = 0.85 * clamp((lt - wb) * 4); g.strokeStyle = "#ff5f7a"; g.lineWidth = 10; g.setLineDash([26, 18]); g.lineDashOffset = -lt * 60; g.lineJoin = "round"; g.beginPath();
        [[12.6, 5.6], [18.4, 5.6], [18.4, 11.4], [12.6, 11.4]].forEach(([x, y], i) => { const [sx, sy] = kit.toScreen(gp(x, y, 0.6)); i ? g.lineTo(sx, sy) : g.moveTo(sx, sy); }); g.closePath(); g.stroke(); g.restore(); });
      void wc; return R0({ capY: H * 0.84 });
    },

    // 13. Then she spotted it. A Ghost power-up! (in the pocket, the hexagon pops up; her eyes on it)
    spot(lt, sh) {
      const cam = use(G), D = sh.dur, wg = WA("spot", "s10", /^ghost/i, 0.6), ws = WA("spot", "s10", /^spotted/i, 0.3);
      const h = tmap([[0, iP0 + 1.2], [D, iTop - 0.4]])(lt); const pk = clamp((lt - (ws - 0.2)) / 0.3);
      tessAt(h, lt, { pw: pk, look: [1, 0.6] });
      const gpos = gp(GHOST[0], GHOST[1], 0.9), hp = tess.head.position.clone(), k = ease(clamp(lt / D)); G.focus(gpos, 10);
      aimC(cam, gpos.clone().lerp(hp, 0.4).add(V(lerp(1.2, 0.8, k), lerp(4.6, 4.0, k), lerp(8.5, 7.4, k))), gpos.clone().lerp(hp, 0.45).add(V(0, 0.8, 0)), 46);
      ride(tessHi, tess, { expr: lt > wg ? "happy" : "surprised", look: [0.6, -0.2], armB: lt > wg ? [2.6, 0.3] : [1.2, 0.6] });
      HUD({ len: LT, score: 112, rival: 112 });
      label(gpos.clone().add(V(0, 1.1, 0)), "GHOST!", (lt - wg) / 0.4, "#dfe6ff", 110, 0, -70, 0.05);
      return R0({ capY: H * 0.84 });
    },

    // 14. As a ghost, you slither right through your own tail. (she eats it: GHOST, and she goes see-through; down she turns,
    // straight at her own body)
    ghost(lt, sh) {
      const cam = use(G), D = sh.dur, ws = WA("ghost", "s11", /^slither/i, 0.4), wt = WA("ghost", "s11", /^tail/i, 0.9), te = 0.35;
      const h = tmap([[0, iTop - 0.4], [te, iG], [D, iG + 0.55]])(lt), ghostK = lt > te ? 1 : 0;
      tessAt(h, lt, { pw: 1, ghost: ghostK, chomp: lt > te ? Math.exp(-(lt - te) * 6) : 0, look: [0, 1] });
      G.showRips([{ x: GHOST[0], y: GHOST[1], k: (lt - te) / 1.1, col: "#dfe6ff", s: 1.6 }]); G.sparks.clear(); burst(GHOST[0], GHOST[1], 0.8, lt - te, 41, 24, 8, ["#dfe6ff", "#ffffff", "#8a9aff"], 0.6); G.sparks.done();
      const gpos = gp(GHOST[0], GHOST[1], 0.5), k = ease(clamp(lt / D)); G.focus(gpos, 10);
      aimC(cam, gp(lerp(21.5, 21, k), lerp(15.5, 15, k), lerp(6.5, 6.2, k)), gp(lerp(17.3, 17.2, k), lerp(10.6, 11.2, k), 0.6), 48);
      ride(tessHi, tess, { expr: "happy", look: [0, -0.6], armA: [2.5, 0.3], armB: [1.2, 0.6] });
      HUD({ len: LT, score: 112, rival: 112, ghost: lt > te ? 1 - (lt - te) / 6 * 0.15 : null });
      if (lt > te && lt < ws - 0.1) inkAt("GHOST!", W * 0.5, H * 0.2, 120, "#dfe6ff", (lt - te) / 0.25, 0.04);
      if (lt > ws - 0.1) label(gp(17, 11.6, 0.8), "THROUGH YOUR OWN TAIL!", (lt - ws) / 0.4, "#dfe6ff", 70, 0, 40, -0.04);
      if (lt > te) flash(0.35 * (1 - (lt - te) / 0.2), "#dfe6ff");
      void wt; return R0({ capY: H * 0.84 });
    },

    // 15. She went for the orb. Through her tail... and through again... (slow motion, low beside her: the see-through head
    // goes into the inner wall of her body and out, into the outer wall and out; the orb ahead)
    slowmo(lt, sh) {
      const cam = use(G), D = sh.dur, wt = WA("slowmo", "s12", /^through/i, 0.45), wa = WA("slowmo", "s12", /^again/i, 0.92);
      const h = tmap([[0, iG + 0.55], [wt, iCB], [wa, iCA], [D, iCA + 0.75]])(lt);
      tessAt(h, lt * 0.3, { look: [0, 1], tongue: 0 });
      const hp = tess.head.position.clone(), k = ease(clamp(lt / D)); G.focus(hp, 8);
      aimC(cam, hp.clone().add(V(lerp(4.4, 4.0, k), lerp(2.7, 2.5, k), lerp(5.2, 4.6, k))), hp.clone().add(V(0, 0.9, 0.4)), 46); hand(cam, 0.012, lt);
      ride(tessHi, tess, { expr: "determined", look: [0, 0.4], armA: [1.6, 0.7], armB: [1.6, 0.7], t: lt * 0.3 });
      HUD({ len: LT, score: 112, rival: 112, ghost: 0.85 - lt / D * 0.04 });
      inkAt("THROUGH!", W * 0.5, H * 0.66, 120, "#dfe6ff", (lt - wt) / 0.35 * clamp((wa - 0.15 - lt) / 0.2 + 1), -0.05);
      inkAt("AND AGAIN!", W * 0.5, H * 0.66, 120, "#dfe6ff", (lt - wa) / 0.35, 0.05);
      return R0({ capY: H * 0.84, fx: { vignette: 0.34 } });
    },

    // 16. Got it! One hundred and thirteen! (the orb: CHOMP, the ripple, the lump; the score ticks to 113)
    gotit(lt, sh) {
      const cam = use(G), D = sh.dur, wg = Math.max(0.05, WA("gotit", "s13", /^got/i, 0.1) - 0.05), w1 = WA("gotit", "s13", /^hundred/i, 0.45);
      const h = tmap([[0, iCA + 0.75], [wg, iO], [D, iO + Math.min(1.8, (D - wg) * 1.2)]])(lt), ate = lt >= wg;
      tessAt(h, lt, { chomp: ate ? Math.exp(-(lt - wg) * 6) : 0, look: [0, 1] });
      G.showRips([{ x: ORB[0], y: ORB[1], k: (lt - wg) / 1.1, col: "#00b3ff", s: 1 }]); G.sparks.clear(); burst(ORB[0], ORB[1], 0.5, lt - wg, 51, 40, 10, ["#39ff88", "#00b3ff", "#ffffff"], 0.7); G.sparks.done();
      const op = gp(ORB[0], ORB[1], 0.6), k = ease(clamp(lt / D)); G.focus(op, 10);
      aimC(cam, op.clone().add(V(lerp(3.0, 4.2, k), lerp(2.6, 3.6, k), lerp(5.6, 7.4, k))), op.clone().add(V(0, 0.9, -0.6)), 50); if (ate) shake(cam, 0.06 * Math.exp(-(lt - wg) * 5), lt);
      ride(tessHi, tess, { expr: ate ? "laugh" : "determined", armA: ate ? [2.7, 0.2] : [1.4, 0.7], armB: ate ? [2.6, 0.2] : [1.4, 0.7], bounce: ate ? Math.abs(Math.sin(lt * 10)) * 0.05 : 0, look: [0, 0.3] });
      HUD({ len: LT + (ate ? 1 : 0), score: ate ? 113 : 112, scoreCol: ate ? "#39ff88" : "#ffffff", rival: 112, ghost: 0.8, bump: ate ? lt - wg : 0 });
      gpop(op.clone().add(V(1.6, 1.0, 0)), "+1", "#ffffff", 110, lt - wg, 1.0);
      if (lt > w1 - 0.1) banner("113!", "#39ff88", lt - w1 + 0.1, H * 0.32, 220, 99);
      if (ate) flash(0.45 * (1 - (lt - wg) / 0.2));
      return R0({ capY: H * 0.84 });
    },

    // 17. Tess wins, by one single orb! (the scoreboard: TESS 113 over BROCK 112; Tess on her serpent's head, confetti)
    win(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), sw = 0.25, wo = WA("win", "s14", /^single/i, 0.7);
      G.board.visible = true; G.board.userData.set(lt > sw ? [{ name: "TESS", col: "#39ff88", score: 113, sub: "VENOM · LENGTH 61" }, { name: "BROCK", col: "#ff3df0", score: 112, sub: "PRISM · CRASHED" }] : [{ name: "BROCK", col: "#ff3df0", score: 112, sub: "PRISM · CRASHED" }, { name: "TESS", col: "#39ff88", score: 112, sub: "VENOM · PLAYING" }], { hi: lt > sw ? 0 : -1 });
      // her serpent curled in front of the board
      const RW = route([6, 13], [6, 9], [1, 9], [1, 7]); const pw = pathOf(RW); serp(tess, pw, RW.length - 1.2, 12, SKIN.venom, { t: lt });
      const b = G.board.position.clone(); G.focus(b.clone().add(V(4, 0, 0)), 16);
      aimC(cam, b.clone().add(V(lerp(25.5, 24.8, k), 3.0, lerp(-1.0, -0.6, k))), b.clone().add(V(0, 6.2, 0)), 54);
      ride(tessHi, tess, { expr: lt > sw ? "laugh" : "happy", armA: [2.7 + Math.sin(lt * 9) * 0.15, 0.2], armB: [2.6 + Math.sin(lt * 8) * 0.15, 0.2], bounce: Math.abs(Math.sin(lt * 7)) * 0.08 });
      if (lt > sw) kit.confetti(lt - sw, clamp((lt - sw) * 3));
      if (lt > wo - 0.1) inkAt("BY 1 ORB!", W / 2, H * 0.1, 120, "#39ff88", (lt - wo + 0.05) / 0.4);
      return R0({ capY: H * 0.84 });
    },

    // 18. Brock went as green as her serpent. (by the rail, his face green; Tess laughing on her serpent behind him)
    fume(lt, sh) {
      const cam = use(G), D = sh.dur, wg = WA("fume", "s15", /^green/i, 0.45), k = ease(clamp(lt / D));
      const bp = gp(8, 18.25, 0); bp.y = 0; G.focus(bp, 10);
      const RW = route([2, 10], [2, 15], [11, 15]); const pw = pathOf(RW); serp(tess, pw, RW.length - 1 - 0.6 + lt * 0.3, 11, SKIN.venom, { t: lt, tongue: (lt % 1.2) < 0.3 ? (lt % 1.2) / 0.3 : 0 });
      aimC(cam, bp.clone().add(V(lerp(-1.6, -1.3, k), 1.55, lerp(3.6, 3.1, k))), bp.clone().add(V(0.9, 1.2, -0.4)), 40);
      const gk = sm(wg - 0.3, wg + 0.3, lt);
      P(brockHi, { pos: bp, dir: 1, expr: gk > 0.5 ? "grimace" : "shock", tint: gk > 0 ? "#" + new THREE.Color("#ffffff").lerp(new THREE.Color("#7dff9a"), gk).getHexString() : undefined, armA: [0.6, 1.2], armB: [0.6, 1.2], bounce: lt > wg + 0.4 ? Math.abs(Math.sin(lt * 20)) * 0.012 : 0 });
      ride(tessC, tess, { expr: "laugh", armA: [2.7 + Math.sin(lt * 9) * 0.2, 0.2], armB: [2.6 + Math.sin(lt * 8) * 0.2, 0.2], bounce: Math.abs(Math.sin(lt * 7)) * 0.08 });
      if (lt > wg - 0.05) inkAt("SO GREEN!", W * 0.5, H * 0.17, 110, "#39ff88", (lt - wg - 0.15) / 0.4, 0.06);
      return R0({ post: dofTo(head(brockHi), 0.0009, 0.008), capY: H * 0.84 });
    },
  };
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { resetAll(); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "EAT. GROW. GO FASTER.", chips: [["NEON SERPENT", "#39ff88"]], tFree: a.t + 0.05, genres: [wt(a, /^neon/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route2 = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route2.sets = r0.sets; route2.xfade = (sh) => ({ intro: 0.3 })[sh.id] || 0;
  return route2;
}
