// LAST HOP. Hue Hop as a tower of giant spinning colour rings above a floating candy island; you ride the game's ball
// (a space hopper) and only get through the part of a ring that matches your colour. Cold open on Mila (seven, the free
// Classic skin), tied with the champ on thirty stars, pink, rising at ring 31 while the last of its pink quarter turns
// away and cyan spins in. It freezes and rewinds. Bruno (the Neon skin, 700 coins) went first: tap to hop, wait for your
// colour, orbs change it, a star is a point, every ten obstacles a new zone; he reached Synth Sunset with thirty stars,
// then hopped into red. Mila's turn: Aurora, Deep Sea, Synth Sunset. Up there everything spins faster; she waits too long
// and nearly drops out of the bottom of the screen; tied on thirty, the pink leaving. The star sits in the middle of the
// ring: she only has to get in. The last sliver of pink... in. Thirty-one. Then she forgets to tap, drops back onto
// purple: game over, 31 to 30. Bruno goes purple. Every hop, pass, star and crash is run by sim.js with the game's rules.
import * as THREE from "three";
import { createHueTower, gw, wy, S, BR, SKIES } from "../../sets/huetower.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";
import { INTRO, SPIN, ORB, ZONE, BCRASH, M0, M10, M20, M30, CLIMAX, CL } from "./runs.js";
import { PAL, ZONES, yOf, GH } from "./sim.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const tmap = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } const n = ks.length - 1; return ks[n][1] + (t - ks[n][0]) * ((ks[n][1] - ks[n - 1][1]) / (ks[n][0] - ks[n - 1][0])); };
const CLS = PAL.classic, NEO = PAL.neon;

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const MILAS = { ...BIG, h: 0.96, headR: 0.29, bw: 0.42, bh: 0.36, top: "#ffffff", bottom: "#3a3a8a", split: 0.36, pattern: "hoodie", patC: "#ff3d8b", belt: "#2a2020",
  hat: "headband", hatC: "#32e0ff", band: "#ffffff", hair: "pigtails", hairC: "#4a2a1a", freckles: true, brows: "#4a2a1a" };
const BRUNOS = { ...BIG, h: 1.38, headR: 0.3, bw: 0.56, bh: 0.56, top: "#22223a", bottom: "#1a1a2a", split: 0.3, pattern: "stripes", patC: "#39ff14", shirt: "#39ff14", belt: "#101018",
  hat: "cap", hatC: "#39ff14", band: "#22223a", hair: "spiky", hairC: "#f0c040", brows: "#c89020", shades: "#1a1a2a" };
const UP = (o, k = 1.25) => ({ ...o, h: o.h * k, headR: o.headR * k, bw: o.bw * k, bh: o.bh * k });

export async function makeShots(renderer, tl) {
  const G = createHueTower();
  celShade(G);
  G.scene.updateMatrixWorld(true); renderer.compile(G.scene, G.camera); renderer.render(G.scene, G.camera);
  const kit = makeKit(tl, { G }), { use, wordAt, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, ...o });
  const mila = mk(MILAS, { res: 1.8 }), milaHi = mk(UP(MILAS, 1.0), { res: 3.4 }), bruno = mk(BRUNOS, { res: 1.6 }), brunoHi = mk(BRUNOS, { res: 3.2 });
  const noBlob = (c) => c.group.children.forEach((m) => { if (m !== c.card && m.material && m.material.colorWrite !== false) m.visible = false; });
  const blobbed = new Set();
  const SHt = (id) => tl.shots.find((s) => s.id === id), WA = (shot, line, re, f) => (SHt(shot) ? wordAt(SHt(shot), line, re, f) : 1);

  // ------------------------------------------------------------------ riding a run
  const BZ = 0.95;   // the hopper sits a little in front of the rings' plane, so it always reads in front (as in the game)
  const blobs = (c, on) => c.group.children.forEach((m) => { if (m !== c.card && m.material && m.material.colorWrite !== false) m.visible = on; });
  // put a rider on hopper i at game height y in colour col; o: pose extras; returns the seat (world)
  const rider = (c, i, y, col, o = {}) => { const seat = G.setHopper(i, { y, col, sq: o.sq || 0, z: BZ, glow: o.glow, em: o.em }); blobs(c, false);
    const p = gw(640, y, BZ + 0.42); p.y += -BR * S * 0.15 - (o.sq || 0) * 0.08;
    P(c, { pos: p, sit: BR * S * 1.05, dir: o.dir ?? 1, expr: o.expr || "determined", armA: o.armA || [0.55, 1.1], armB: o.armB || [0.55, 1.1], look: o.look || [0, 0.4], bounce: o.bounce || 0, sweat: o.sweat || 0, roll: o.roll || 0 });
    return seat; };
  // the whole run at game time g: obstacles, stars, orbs, the ball, the trail, ripples, the crash; c: the rider (or null)
  const showRun = (R, g, pal, c, o = {}) => { const s = R.at(g), dead = R.dead && g >= R.dead.t;
    G.showObs(R.obs.map((ob) => ({ type: ob.type, y: ob.y, R: ob.R, R2: ob.R2, rot: ob.r0 + ob.w * g, off: ob.r0 + ob.w * g, hit: dead && R.dead.n === ob.n && g - R.dead.t < 0.25 ? R.dead.col : -1 })), pal);
    // stars not yet picked up (a ring's star in its middle, a bar's 110 above it)
    const stars = R.obs.map((ob, i) => ({ ob, y: ob.type === "bar" ? ob.y - 110 : ob.y, ev: R.ev.find((e) => e.k === "star" && e.n === ob.n) })).filter((x) => !(x.ob.gotStar) && !(x.ev && x.ev.t <= g) && !(o.noStar)).filter((x) => !(R === CLIMAX && x.ob.n === 30 && false));
    G.showStars(stars.map((x) => ({ y: x.y })), g);
    G.showOrbs(R.orbs.filter((ob) => { const e = R.ev.find((q) => q.k === "orb" && q.y === ob.y); return !(e && e.t <= g); }).map((ob) => ({ y: ob.y })), pal, g);
    // the trail and the hop ripples (the game's: 14 fading dots; a flat ring that grows for half a second)
    if (!dead) G.showTrail(R.trail(g, 14).map(([y, ci]) => [y, pal[ci]]), BZ); else G.showTrail([]);
    G.showRipples(R.ev.filter((e) => e.k === "hop" && g - e.t >= 0 && g - e.t < 0.5).map((e) => ({ y: e.y, k: (g - e.t) / 0.5, col: pal[e.c] })), BZ);
    // sparks: the orb burst (18 in the palette), the star burst (12 white and gold)
    G.sparks.clear();
    for (const e of R.ev) { const a = g - e.t; if (a < 0 || a > 0.6) continue;
      if (e.k === "orb") for (let j = 0; j < 18; j++) { const an = hsh(j, 3) * TAU, v = 300 * (0.4 + 0.6 * hsh(j, 5)) * (1 - Math.exp(-a * 5)) / 5 * 3; G.sparks.add(gw(640 + Math.cos(an) * v, e.y + Math.sin(an) * v, BZ + 0.3), pal[j % 4], 1.5 * (1 - a / 0.6)); }
      if (e.k === "star") for (let j = 0; j < 12; j++) { const an = hsh(j, 7) * TAU, v = 240 * (0.4 + 0.6 * hsh(j, 9)) * (1 - Math.exp(-a * 5)) / 5 * 3; G.sparks.add(gw(640 + Math.cos(an) * v, e.y + Math.sin(an) * v, BZ + 0.3), j % 2 ? "#ffe36e" : "#ffffff", 1.6 * (1 - a / 0.6)); } }
    G.sparks.done();
    if (dead) { G.showPieces(640, R.dead.y, g - R.dead.t, pal, 3, BZ); G.setHopper(o.hi ?? 0, { vis: false }); }
    else { G.showPieces(0, 0, -1, pal); }
    let seat = null;
    if (c && !dead) seat = rider(c, o.hi ?? 0, s.y, pal[s.c], { sq: s.sq, ...(o.pose ? o.pose(s) : {}) });
    if (c && dead && o.flung !== false) { const a = g - R.dead.t, p = gw(640 + a * 140, R.dead.y - 260 * a + 650 * a * a, BZ + 0.5); P(c, { pos: p, sit: 0.3, expr: "shock", roll: a * 7, armA: [2.6, 0.4], armB: [2.4, 0.4], dir: 1 }); }
    return { s, dead, seat }; };
  const hideRun = () => { G.showObs([], CLS); G.showStars([]); G.showOrbs([], CLS); G.showTrail([]); G.showRipples([]); G.showPieces(0, 0, -1, CLS); G.sparks.clear(); G.sparks.done(); G.setHopper(0, { vis: false }); G.setHopper(1, { vis: false }); };

  // ------------------------------------------------------------------ cameras
  const FX = { grain: 0, vignette: 0.16 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  // look at game point (640, y) from a camera d metres out, raised/shifted (metres); fov
  const gcam = (cam, y, d, o = {}) => { const t = gw(640 + (o.lx || 0) / S, y, 0).add(V(0, o.ly || 0, 0)); aim(cam, t.clone().add(V(o.x || 0, o.y || 0, d)), t, o.fov || 40); G.focus(t, 16); };

  // ------------------------------------------------------------------ 2D: game HUD, labels, banners
  const gfont = (px) => `400 ${px}px 'Luckiest Guy', Nunito, sans-serif`;
  const gtext = (g, s, x, y, px, col, a = 1, stroke = 0.18) => { g.save(); g.globalAlpha = a; g.font = gfont(px); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * stroke; g.strokeStyle = "#1d1430"; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.restore(); };
  const starPath = (g, x, y, r1, r2) => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); };
  // the HUD: the star count (top), Bruno's score to beat beside it, the colour you are (bottom right, the game's pill)
  const hud = (o) => kit.draw((g) => { const a = o.a ?? 1; if (a <= 0) return; g.save(); g.globalAlpha = a;
    const cx = W / 2, y = 132, w = o.best ? 560 : 300, h = 118; g.fillStyle = "#1d1430"; g.beginPath(); g.roundRect(cx - w / 2, y - h / 2, w, h, 59); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.stroke();
    const sx = o.best ? cx - 150 : cx; const bump = o.bump > 0 ? 1 + 0.25 * Math.exp(-o.bump * 6) : 1;
    g.save(); g.translate(sx, y); g.scale(bump, bump); starPath(g, -68, 0, 34, 15); g.fillStyle = "#ffe36e"; g.fill(); g.lineWidth = 5; g.strokeStyle = "#1d1430"; g.stroke(); gtext(g, String(o.stars), 30, 6, 84, "#ffffff", 1, 0.12); g.restore();
    if (o.best) { g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(cx + 10, y - 38, 4, 76); g.font = "900 30px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#c9b8ff"; g.fillText(o.bestName || "TO BEAT", cx + 140, y - 26);
      g.save(); g.translate(cx + 140, y + 18); starPath(g, -52, 0, 22, 10); g.fillStyle = "#ffe36e"; g.fill(); gtext(g, String(o.best), 20, 4, 56, o.tie ? "#ffe36e" : "#ffffff", 1, 0.12); g.restore(); }
    if (o.col !== undefined) { const bx = W - 300, by = H - 168, pal = o.pal; g.fillStyle = "rgba(29,20,48,.82)"; g.beginPath(); g.roundRect(bx, by, 236, 88, 44); g.fill();
      for (let i = 0; i < 4; i++) { g.fillStyle = pal[i]; g.beginPath(); g.arc(bx + 44 + i * 50, by + 44, i === o.col ? 24 : 12, 0, TAU); g.fill(); if (i === o.col) { g.lineWidth = 5; g.strokeStyle = "#ffffff"; g.stroke(); } } }
    g.restore(); });
  // the game's zone banner ("ZONE 2" in the zone's colour, the name big and white), springing in
  const zoneBanner = (z, a, y = H * 0.135, dur = 1.6) => { if (a < 0 || a > dur) return; kit.draw((g) => { const k = clamp(a / 0.15), f = clamp((dur - a) / 0.3), s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 18) * Math.exp(-a * 3);
    g.save(); g.translate(W / 2, y); g.scale(s, s); gtext(g, `ZONE ${z + 1}`, 0, -66, 64, ZONES[z].p, Math.min(k, f), 0.2); gtext(g, ZONES[z].n.toUpperCase(), 0, 34, 132, "#ffffff", Math.min(k, f), 0.16); g.restore(); }); };
  const label = (p, text, k, col = "#ffffff", px = 72, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); const hw = Math.min(W / 2 - 10, text.length * px * 0.3 + 30); kit.ink(g, text, clamp(x + dx, hw, W - hw), y + dy, px * s, col, rot, clamp(k * 4)); });
  const inkAt = (text, x, y, px, col, a, rot = -0.04) => kit.draw((g) => { if (a <= 0) return; kit.ink(g, text, x, y, px * (0.7 + 0.3 * eo(a * 3)), col, rot, clamp(a * 5)); });
  // a pop like the game's (K.add): springs in, drifts up, fades
  const gpop = (p, text, col, px, a, dur = 1.1) => kit.draw((g) => { if (a < 0 || a > dur) return; const [x, y] = kit.toScreen(p), s = a < 0.12 ? 0.5 + 0.5 * a / 0.12 : 1 + 0.06 * Math.exp(-a * 6), f = a > dur - 0.3 ? (dur - a) / 0.3 : 1;
    g.save(); g.translate(clamp(x, px * text.length * 0.36 + 30, W - px * text.length * 0.36 - 30), y - a * 60); g.scale(s, s); gtext(g, text, 0, 0, px, col, clamp(f)); g.restore(); });
  const banner = (text, col, a, y = H * 0.3, px = 130, dur = 99, rot = -0.04) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.3 ? Math.max(0, (dur - a) / 0.3) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.translate(W / 2, y); g.scale(s, s); g.rotate(rot); gtext(g, text, 0, 0, px, col, k * f, 0.2); g.restore(); }); };
  // the game over card (K.over: "Wrong color!" and the line under it), dropping in
  const overCard = (a, passed, zone) => kit.draw((g) => { if (a < 0) return; const k = eo(a / 0.3), y = H * 0.25 - 80 * (1 - k), w = 900, h = 300;
    g.save(); g.globalAlpha = clamp(a / 0.15); g.fillStyle = "#1d1430"; g.beginPath(); g.roundRect(W / 2 - w / 2, y - h / 2, w, h, 44); g.fill(); g.strokeStyle = "#ff3d8b"; g.lineWidth = 8; g.stroke();
    gtext(g, "WRONG COLOR!", W / 2, y - 52, 104, "#ff3d8b", 1, 0.14); g.font = "800 40px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff";
    g.fillText(`You passed ${passed} obstacles`, W / 2, y + 48); g.fillText(`and reached ${zone}.`, W / 2, y + 100); g.restore(); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); } g.restore(); });
  // a curved arrow (ink) from a to b (screen px)
  const arrow = (ax, ay, bx, by, k, col = "#ffffff", bend = 0.25) => kit.draw((g) => { if (k <= 0) return; const mx = (ax + bx) / 2 - (by - ay) * bend, my = (ay + by) / 2 + (bx - ax) * bend, e = clamp(k);
    const q = (u) => [(1 - u) * (1 - u) * ax + 2 * (1 - u) * u * mx + u * u * bx, (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * my + u * u * by];
    g.save(); g.lineCap = "round"; g.lineJoin = "round"; for (const [w, c] of [[22, "#1d1430"], [11, col]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); for (let i = 0; i <= 24; i++) { const [x, y] = q(i / 24 * e); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
    if (e > 0.95) { const [x1, y1] = q(1), [x0, y0] = q(0.9), an = Math.atan2(y1 - y0, x1 - x0); for (const [w, c] of [[22, "#1d1430"], [11, col]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x1 + Math.cos(an + 2.5) * 40, y1 + Math.sin(an + 2.5) * 40); g.lineTo(x1, y1); g.lineTo(x1 + Math.cos(an - 2.5) * 40, y1 + Math.sin(an - 2.5) * 40); g.stroke(); } }
    g.restore(); });
  const sc2 = (v) => kit.toScreen(v);

  // ------------------------------------------------------------------ the shots
  const y31 = yOf(31), RIN = CLIMAX.obs[1];
  const zoneSky = (z0, z1 = z0, k = 0) => G.setSky(z0, z1, clamp(k || 0));
  const milaPose = (o = {}) => (s) => ({ expr: "determined", look: [0, 0.6], ...o });
  const SH = {
    // 1-2. One star from beating the champ. / And the wrong colour is spinning in. (slow motion: Mila rising under ring 31,
    // pink, the star in the middle; then the bottom of the ring: the last of the pink turning away, cyan coming; freeze)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, l2 = sh.L("h2"), fz = l2 + WA("hook", "h2", /^wrong/i, 0.4) - l2 + 0.25, g = lerp(4.5, 4.78, clamp(Math.min(lt, fz) / fz)), still = lt > fz;
      zoneSky(3); const { s } = showRun(CLIMAX, g, CLS, milaHi, { pose: milaPose({ look: [0.2, 0.9] }) });
      if (lt < l2 - 0.05) { // the star she needs, in the middle of the ring above her
        const k = ease(clamp(lt / l2)); gcam(cam, lerp(y31 + 260, y31 + 200, k), lerp(13, 11.5, k), { y: -2.2, x: 1.2, fov: 46 }); hand(cam, 0.03, lt);
        hud({ stars: 30, best: 30, bestName: "CHAMP", tie: true, col: s.c, pal: CLS });
        const wo = WA("hook", "h1", /^one/i, 0.1); label(gw(640, y31 - 40, 0.5), "STAR 31 WINS!", (lt - wo - 0.4) / 0.4, "#ffe36e", 76, 0, -40);
        return R0({ capY: H * 0.8 });
      }
      // the bottom of the ring: pink going, cyan coming
      const k = ease(clamp((lt - l2) / 1.2)); gcam(cam, y31 + 150, lerp(7.6, 6.8, k), { y: -1.0, x: -0.6, lx: 0, ly: 0, fov: 44 }); if (!still) hand(cam, 0.02, lt);
      hud({ stars: 30, best: 30, bestName: "CHAMP", tie: true, col: s.c, pal: CLS });
      const ww = WA("hook", "h2", /^wrong/i, 0.35); const cy = sc2(gw(640 - 95, y31 + 92, 0.6)); arrow(cy[0] - 250, cy[1] - 260, cy[0] - 40, cy[1] - 40, (lt - ww) / 0.35, "#32e0ff", -0.3);
      if (lt > ww) inkAt("WRONG COLOUR!", W * 0.36, cy[1] - 330, 92, "#32e0ff", (lt - ww) / 0.4, -0.06);
      if (still) flash(0.5 * (1 - (lt - fz) / 0.25));
      return R0({ capY: H * 0.82, fx: { vignette: still ? 0.34 : 0.2 } });
    },

    // 3. Rewind to the start. (the climb runs backwards, fast, down the tower)
    rewind(lt, sh) {
      const cam = use(G), D = sh.dur, k = clamp(lt / D), g = lerp(4.78, 0.7, Math.pow(k, 0.8));
      zoneSky(3); const { s } = showRun(CLIMAX, g, CLS, mila); gcam(cam, s.y - 60, 30, { y: 2, fov: 42 });
      rewindFx(Math.sin(k * Math.PI) * 0.9 + 0.1, lt);
      kit.draw((g2) => { g2.fillStyle = "rgba(29,20,48,.78)"; g2.beginPath(); g2.roundRect(W / 2 - 300, 130, 600, 140, 70); g2.fill(); kit.ink(g2, "◀◀ REWIND", W / 2, 200, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))); });
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.62 });
    },

    // 4. Hue Hop. Tap to hop. Only pass through your own colour! (down from the sky onto the island; Bruno's first tap;
    // up with him to the first ring, through its green quarter)
    intro(lt, sh) {
      const cam = use(G), D = sh.dur, wh = WA("intro", "s1", /^hue/i, 0.05), wt = WA("intro", "s1", /^tap/i, 0.3), wo = WA("intro", "s1", /^own/i, 0.75);
      const g = tmap([[0, 0], [wt + 0.15, 0.55], [wo + 0.1, 1.95], [D, 1.95 + (D - wo - 0.1) * 0.9]])(lt);
      zoneSky(0); const { s } = showRun(INTRO, g, NEO, bruno, { pose: () => ({ expr: "grin", look: [0, 0.7] }) });
      const k = ease(clamp(lt / (wt + 0.6))), k2 = ease(clamp((lt - wt - 0.3) / (wo - wt)));
      // from high and wide over the island to beside the rider, then up with him
      const ty = lerp(560, s.y - 30, k2), t = gw(640, ty, 0);
      aim(cam, t.clone().add(V(lerp(14, 3.5, k), lerp(16, 2.2, k) + lerp(0, -1.5, k2), lerp(46, 15, k))), t.clone().add(V(0, lerp(9, 0.6, k) * (1 - k2), 0)), lerp(50, 46, k)); G.focus(t, 22);
      if (lt > wt + 0.2) hud({ stars: s.stars, col: s.c, pal: NEO, a: clamp((lt - wt - 0.2) * 4) });
      kit.draw((g2) => { const a0 = clamp((lt - wh) * 5) * clamp((wt - 0.05 - lt) / 0.15 + 1); if (a0 <= 0) return; const s0 = 0.7 + 0.3 * eo((lt - wh) * 3);
        g2.save(); g2.translate(W / 2, H * 0.2); g2.scale(s0, s0); const L = ["H", "U", "E", " ", "H", "O", "P"]; let x = -330; L.forEach((ch, i) => { if (ch !== " ") gtext(g2, ch, x + 50, 0, 190, CLS[i % 4], a0, 0.12); x += ch === " " ? 70 : 104; }); g2.restore(); });
      if (lt > wt && lt < wo - 0.1) banner("TAP TO HOP", "#ffffff", lt - wt, H * 0.27, 118, wo - 0.1 - wt);
      if (lt > wo - 0.1) { banner("ONLY YOUR", "#ffffff", lt - wo + 0.1, H * 0.25, 104); banner("OWN COLOUR!", NEO[0], lt - wo, H * 0.31, 120); }
      return R0({ capY: H * 0.8 });
    },

    // 5. Bruno. Neon skin. Seven hundred coins. (close on him, riding up inside the first ring, the neon glowing)
    bruno(lt, sh) {
      const cam = use(G), D = sh.dur, g = 2.2 + lt * 0.55; zoneSky(0);
      const { s } = showRun(INTRO, g, NEO, brunoHi, { pose: () => ({ expr: lt > WA("bruno", "s2", /^seven/i, 0.6) ? "smug" : "grin", look: [-0.4, 0.2], armA: [0.55, 1.1], armB: lt > WA("bruno", "s2", /^neon/i, 0.3) ? [2.4, 0.5] : [0.55, 1.1] }) });
      const k = ease(clamp(lt / D)); gcam(cam, s.y - 40, lerp(5.2, 4.4, k), { y: 0.5, x: lerp(1.2, 0.8, k), fov: 40 }); hand(cam, 0.015, lt);
      const wn = WA("bruno", "s2", /^neon/i, 0.3), ws = WA("bruno", "s2", /^seven/i, 0.6), hp = head(brunoHi);
      label(hp.clone().add(V(0, 0.8, 0)), "BRUNO", (lt - 0.05) / 0.4, "#39ff14", 104, 0, -20);
      label(G.hoppers[0].g.position.clone().add(V(0, -0.7, 0)), "NEON SKIN", (lt - wn) / 0.4, "#ffffff", 80, 0, 60, 0.04);
      if (lt > ws) kit.draw((g2) => { const [x, y] = sc2(G.hoppers[0].g.position.clone().add(V(0, -0.7, 0))); const a = clamp((lt - ws) / 0.3), yy = y + 190; g2.save(); g2.globalAlpha = a;
        g2.fillStyle = "#ffd23f"; g2.strokeStyle = "#1d1430"; g2.lineWidth = 8; g2.beginPath(); g2.arc(W / 2 - 170, yy, 40, 0, TAU); g2.fill(); g2.stroke(); g2.fillStyle = "#ffb000"; g2.beginPath(); g2.arc(W / 2 - 170, yy, 24, 0, TAU); g2.fill(); g2.restore();
        gtext(g2, "700 COINS", W / 2 + 50, yy + 4, 88, "#ffd23f", a * 1, 0.16); });
      return R0({ capY: H * 0.84, post: kit.dofTo(hp, 0.0006, 0.006) });
    },

    // 6. Mila. Seven years old. The free skin. (down on the island, on her hopper by the pad, looking up the tower)
    mila(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); zoneSky(0); hideRun();
      const bp = V(3.2, BR * S, 1.6); G.setHopper(1, { pos: bp, col: CLS[0], sq: 0.06 * Math.max(0, Math.sin(lt * 7)) }); const p = bp.clone().add(V(0, -BR * S * 0.15, 0.42)); blobs(milaHi, false);
      const we = WA("mila", "s3", /^seven/i, 0.3), wf = WA("mila", "s3", /^free/i, 0.75);
      P(milaHi, { pos: p, sit: BR * S * 1.05, dir: -1, expr: lt > wf ? "happy" : "smile", look: [-0.2, 0.9], armA: [0.55, 1.1], armB: lt > we && lt < we + 0.9 ? [2.6, 0.3] : [0.55, 1.1], bounce: 0.04 * Math.max(0, Math.sin(lt * 7)) });
      aim(cam, p.clone().add(V(lerp(-1.6, -1.2, k), lerp(0.9, 1.0, k), lerp(4.6, 3.8, k))), p.clone().add(V(-0.15, 0.95, 0)), 42); G.focus(p, 10);
      const hp = head(milaHi); label(hp.clone().add(V(0, 0.6, 0)), "MILA", (lt - 0.05) / 0.4, "#ff3d8b", 104, 0, -30);
      if (lt > we) label(hp.clone().add(V(0.9, 0.2, 0)), "AGE 7", (lt - we) / 0.4, "#ffe36e", 84, 60, -10, 0.06);
      label(bp.clone().add(V(0, -0.5, 0)), "FREE SKIN", (lt - wf) / 0.4, "#32e0ff", 84, 0, 70, 0.04);
      return R0({ capY: H * 0.84, post: kit.dofTo(hp, 0.0007, 0.007) });
    },

    // 7. The rings spin. Wait for your colour... then hop! (ring 2, front on: Bruno red, hovering while green, cyan and
    // yellow go by; the red comes round; in)
    spin(lt, sh) {
      const cam = use(G), D = sh.dur, ww = WA("spin", "s4", /^wait/i, 0.35), wh = WA("spin", "s4", /^hop/i, 0.85);
      const g = tmap([[0, 0.3], [wh, 2.5], [D, 2.5 + (D - wh) * 0.9]])(lt); zoneSky(0);
      const { s } = showRun(SPIN, g, NEO, bruno, { pose: () => ({ expr: lt > wh ? "grin" : "determined", look: [0, 0.9] }) });
      const k = ease(clamp(lt / D)); gcam(cam, yOf(2) + lerp(60, 30, k), lerp(19, 17.5, k), { y: -1, fov: 44 });
      hud({ stars: s.stars, col: s.c, pal: NEO });
      // the spin: little arrows round the ring
      const o = SPIN.obs[0]; kit.draw((g2) => { const a = clamp(lt / 0.4) * clamp((ww + 0.8 - lt) / 0.3); if (a <= 0) return; const [cx, cy] = sc2(gw(640, o.y)); const [ex] = sc2(gw(640 + 165, o.y)); const r = ex - cx; g2.save(); g2.globalAlpha = a; g2.lineCap = "round";
        for (const [a0, a1] of [[-2.6, -1.9], [0.5, 1.2]]) for (const [w, c] of [[20, "#1d1430"], [10, "#ffffff"]]) { g2.lineWidth = w; g2.strokeStyle = c; g2.beginPath(); g2.arc(cx, cy, r, a0 - lt * 0.6, a1 - lt * 0.6, true); g2.stroke(); }
        g2.restore(); });
      if (lt > ww - 0.05 && lt < wh) label(gw(640, s.y + 20, 1.2), "WAIT...", (lt - ww) / 0.3, "#ffffff", 84, 260, 0, -0.06);
      if (lt > wh - 0.05) label(gw(640, s.y, 1.2), "HOP!", (lt - wh + 0.05) / 0.3, NEO[1], 110, 250, 0, 0.06);
      return R0({ capY: H * 0.8 });
    },

    // 8. Touch an orb, and you change colour. (Bruno through the orb over ring 4: red to yellow)
    orb(lt, sh) {
      const cam = use(G), D = sh.dur, wo = WA("orb", "s5", /^orb/i, 0.35), wc = WA("orb", "s5", /^change/i, 0.7), e = ORB.evAt("orb");
      const g = tmap([[0, 0.05], [wc, e.t], [D, e.t + (D - wc) * 0.9]])(lt); zoneSky(0);
      const { s } = showRun(ORB, g, NEO, bruno, { pose: () => ({ expr: g > e.t ? "happy" : "determined", look: [0, 0.7] }) });
      const k = ease(clamp(lt / D)); gcam(cam, e.y + lerp(70, 20, k), lerp(9.5, 8.6, k), { y: -0.6, x: 0.8, fov: 44 }); hand(cam, 0.02, lt);
      hud({ stars: s.stars, col: s.c, pal: NEO });
      if (g < e.t) label(gw(640, e.y, 0.6), "ORB", (lt - wo) / 0.35, "#ffffff", 84, 220, 0, -0.05);
      if (g >= e.t) { gpop(gw(640, e.y - 40, 1), "NEW COLOUR!", NEO[3], 84, g - e.t, 1.6); flash(0.25 * (1 - (g - e.t) / 0.15)); }
      return R0({ capY: H * 0.82 });
    },

    // 9. Every star is a point. Every ten obstacles, a new zone! (inside ring 10: the star, +1; out of the top: ZONE 2,
    // Aurora, the sky washing over)
    zone(lt, sh) {
      const cam = use(G), D = sh.dur, wst = WA("zone", "s6", /^star/i, 0.25), wz = WA("zone", "s6", /^zone/i, 0.9), es = ZONE.evAt("star"), ez = ZONE.evAt("zone");
      const g = tmap([[0, es.t - 0.35], [wst + 0.1, es.t], [wz - 0.35, ez.t], [D, ez.t + (D - wz + 0.35) * 0.8]])(lt);
      const zk = (g - ez.t) / 0.8; zoneSky(0, 1, zk);
      const { s } = showRun(ZONE, g, NEO, bruno, { pose: () => ({ expr: g > ez.t ? "grin" : "determined", look: [0, 0.8] }) });
      const k = ease(clamp(lt / D)); gcam(cam, yOf(10) + lerp(30, -60, k), lerp(17, 16, k), { y: -0.8, fov: 44 });
      const bump = g - es.t; hud({ stars: s.stars, col: s.c, pal: NEO, bump: bump > 0 ? bump : 0, a: g > ez.t ? 0 : 1 });
      gpop(gw(640 + 60, es.y, 1), "+1", "#ffe36e", 110, g - es.t, 1.2);
      if (g > ez.t) zoneBanner(1, g - ez.t, H * 0.15, 9);
      return R0({ capY: H * 0.8 });
    },

    // 10. Bruno went first. Thirty stars... then, wrong colour! (ring 31 in Synth Sunset: he doesn't wait; into the red;
    // the burst of squares; the game's card)
    brun(lt, sh) {
      const cam = use(G), D = sh.dur, w3 = WA("brun", "s7", /^thirty/i, 0.4), ww = WA("brun", "s7", /^wrong/i, 0.8), d = BCRASH.dead;
      const g = tmap([[0, 0.6], [ww, d.t], [D, d.t + (D - ww)]])(lt); zoneSky(3);
      const { s, dead } = showRun(BCRASH, g, NEO, bruno, { pose: () => ({ expr: "smug", look: [0, 0.6], armB: [2.4, 0.5] }) });
      const k = ease(clamp(lt / D)); gcam(cam, y31 + lerp(180, 140, k), lerp(12.5, 11.5, k), { y: -1.4, x: -0.6, fov: 44 }); if (dead) shake(cam, 0.12 * Math.exp(-(g - d.t) * 5), lt);
      hud({ stars: 30, col: dead ? undefined : s.c, pal: NEO, bump: lt - w3 > 0 && lt - w3 < 1 ? lt - w3 : 0, a: dead && g - d.t > 0.45 ? 0 : 1 });
      if (dead) { flash(0.6 * (1 - (g - d.t) / 0.3)); if (g - d.t > 0.45) overCard(g - d.t - 0.45, 30, "Synth Sunset"); }
      return R0({ capY: H * 0.82 });
    },

    // 11. Mila's turn. Aurora. Deep Sea. Synth Sunset! (off the pad; out the top of ring 10, ring 20; over the bar at 30:
    // the zone banners and the skies)
    mrun(lt, sh) {
      const cam = use(G), D = sh.dur, wa = WA("mrun", "s8", /^aurora/i, 0.3), wd = WA("mrun", "s8", /^deep/i, 0.55), wsy = WA("mrun", "s8", /^synth/i, 0.8), c1 = wa - 0.35, c2 = wd - 0.35, c3 = wsy - 0.35;
      const beat = lt < c1 ? 0 : lt < c2 ? 1 : lt < c3 ? 2 : 3, lb = lt - [0, c1, c2, c3][beat];
      if (beat === 0) { const g = 0.05 + lt * 0.9; zoneSky(0); const { s } = showRun(M0, g, CLS, mila, { pose: () => ({ expr: "determined", look: [0, 0.9] }) });
        const k = ease(clamp(lt / c1)); gcam(cam, 520, lerp(9, 8, k), { y: 1.2, x: -1.2, fov: 44 }); label(head(mila).add(V(0, 0.6, 0)), "MILA'S TURN", (lt - 0.1) / 0.35, "#ff3d8b", 92, 0, -30);
        return R0({ capY: H * 0.82 }); }
      const R = [null, M10, M20, M30][beat], e = R.evAt("zone"), g = e.t - 0.3 + lb * 0.85, z = beat; zoneSky(z - 1, z, (g - e.t) / 0.5);
      const { s } = showRun(R, g, CLS, mila, { pose: () => ({ expr: g > e.t ? "happy" : "determined", look: [0, 0.9], armB: g > e.t ? [2.5, 0.4] : [0.55, 1.1] }) });
      const o = R.obs[0]; gcam(cam, (beat === 3 ? o.y - 60 : o.y - 110) + lb * 30, 13 - lb * 0.6, { y: -1.2, x: [0, 1.4, -1.4, 0.6][beat], fov: 44 });
      if (g > e.t) zoneBanner(z, g - e.t + 0.15, H * 0.15, 9);
      return R0({ capY: H * 0.82 });
    },

    // 12. Up here, everything spins faster. (under ring 31: it whips round; she hovers, pink)
    fast(lt, sh) {
      const cam = use(G), D = sh.dur, g = 0.62 + lt * 0.9; zoneSky(3);
      const { s } = showRun(CLIMAX, g, CLS, milaHi, { pose: () => ({ expr: "worried", look: [0, 1], sweat: 0 }) });
      const k = ease(clamp(lt / D)); gcam(cam, y31 + lerp(120, 90, k), lerp(14.5, 13, k), { y: -2.6, x: 0.8, fov: 46 });
      hud({ stars: s.stars, best: 30, bestName: "BRUNO", col: s.c, pal: CLS });
      const wf = WA("fast", "s9", /^faster/i, 0.75); label(gw(640, y31 - 116, 0.6), "FASTER!", (lt - wf) / 0.35, "#ffa94d", 110, 0, -90, -0.06);
      // speed lines round the ring
      kit.draw((g2) => { const [cx, cy] = sc2(gw(640, y31)); const [ex] = sc2(gw(640 + 130, y31)); const r = ex - cx; g2.save(); g2.lineCap = "round";
        for (let i = 0; i < 3; i++) { const a0 = -lt * 4 - i * TAU / 3; for (const [w, c] of [[16, "#1d1430"], [7, "#ffffff"]]) { g2.globalAlpha = 0.9 * sm(0, 0.3, lt); g2.lineWidth = w; g2.strokeStyle = c; g2.beginPath(); g2.arc(cx, cy, r * 1.08, a0, a0 - 0.7, true); g2.stroke(); } } g2.restore(); });
      return R0({ capY: H * 0.84 });
    },

    // 13. She waited too long... and nearly fell off the bottom! (the game's own framing: she drops almost out of the
    // bottom of the screen; three quick taps back up)
    slip(lt, sh) {
      const cam = use(G), D = sh.dur, wl = WA("slip", "s10", /^long/i, 0.3), wb = WA("slip", "s10", /^bottom/i, 0.85);
      const g = tmap([[0, 2.25], [wb, 2.82], [D, 2.82 + (D - wb) * 0.95]])(lt); zoneSky(3);
      const { s } = showRun(CLIMAX, g, CLS, mila, { pose: (q) => ({ expr: q.y - y31 > 300 ? "shock" : "worried", look: [0, -0.6], sweat: 1, armA: q.y - y31 > 300 ? [2.4, 0.6] : [0.55, 1.1] }) });
      // the screen: the game's view (720 tall), cam at its top
      const c = s.cam, mid = c + GH / 2 - 30, hgt = (GH + 120) * S, d = hgt / 2 / Math.tan(22 * Math.PI / 180); gcam(cam, mid, d, { fov: 44 });
      hud({ stars: s.stars, best: 30, bestName: "BRUNO", col: s.c, pal: CLS });
      const low = clamp((s.y - y31 - 260) / 100);
      kit.draw((g2) => { const [, by] = sc2(gw(640, c + GH)); const gr = g2.createLinearGradient(0, by - 260, 0, by); gr.addColorStop(0, "rgba(255,40,80,0)"); gr.addColorStop(1, `rgba(255,40,80,${0.55 * low})`); g2.fillStyle = gr; g2.fillRect(0, by - 260, W, 260);
        g2.fillStyle = `rgba(255,40,80,${0.9 * low})`; g2.fillRect(0, by - 8, W, 8); });
      if (low > 0.05) label(gw(640, c + GH - 40, 1), "FALL OFF = GAME OVER", low, "#ff6a8a", 70, 0, -10, 0);
      return R0({ capY: H * 0.12 });
    },

    // 14. Thirty stars. Tied. And the pink is leaving. (close under the band: the pink quarter at the bottom, sliding off)
    tied(lt, sh) {
      const cam = use(G), D = sh.dur, wt = WA("tied", "s11", /^tied/i, 0.4), wp = WA("tied", "s11", /^pink/i, 0.75);
      const g = tmap([[0, 3.85], [D, 4.5]])(lt); zoneSky(3);
      const { s } = showRun(CLIMAX, g, CLS, milaHi, { pose: () => ({ expr: "determined", look: [0.1, 1] }) });
      const k = ease(clamp(lt / D)); gcam(cam, y31 + 170, lerp(8.4, 7.4, k), { y: -1.6, x: lerp(1.6, 1.0, k), fov: 44 }); hand(cam, 0.02, lt);
      hud({ stars: 30, best: 30, bestName: "BRUNO", tie: true, col: s.c, pal: CLS, bump: lt > wt ? lt - wt : 0 });
      if (lt > wt - 0.05) banner("TIED!", "#ffe36e", lt - wt, H * 0.3, 150);
      if (lt > wp - 0.1) { const [px, py] = sc2(gw(640 - 60, y31 + 104, 0.6)); arrow(px + 260, py - 230, px + 30, py - 30, (lt - wp) / 0.35, CLS[1], 0.3); }
      return R0({ capY: H * 0.82 });
    },

    // 15. But the star is in the middle. She only has to get in! (pull back: the star glowing in the middle of the ring)
    clever(lt, sh) {
      const cam = use(G), D = sh.dur, ws = WA("clever", "s12", /^middle/i, 0.4), wi = WA("clever", "s12", /^in!?$/i, 0.9);
      const g = 4.5 + lt * 0.03; zoneSky(3);
      const { s } = showRun(CLIMAX, g, CLS, mila, { pose: () => ({ expr: lt > wi - 0.3 ? "grin" : "determined", look: [0, 1] }) });
      const k = ease(clamp(lt / D)); gcam(cam, y31 + lerp(110, 60, k), lerp(16, 14.5, k), { y: -1.2, fov: 44 });
      hud({ stars: 30, best: 30, bestName: "BRUNO", tie: true, col: s.c, pal: CLS });
      // the inside of the ring lit, the star ringed
      const [cx, cy] = sc2(gw(640, y31, 0.2)); const [ex] = sc2(gw(640 + 92, y31, 0.2)); const r = ex - cx;
      kit.draw((g2) => { const a = sm(ws - 0.3, ws + 0.1, lt); if (a <= 0) return; g2.save(); g2.globalAlpha = a; g2.setLineDash([18, 22]); g2.lineDashOffset = -lt * 60; g2.lineWidth = 9; g2.strokeStyle = "#ffffff"; g2.beginPath(); g2.arc(cx, cy, r, 0, TAU); g2.stroke(); g2.restore(); });
      if (lt > ws - 0.1) label(gw(640, y31, 0.5), "STAR!", (lt - ws) / 0.35, "#ffe36e", 92, 0, -95, -0.05);
      if (lt > wi - 0.5) { const [bx, by] = sc2(gw(640, s.y - 30, 1.2)); arrow(bx + 170, by + 10, cx + 70, cy + 40, (lt - wi + 0.5) / 0.45, "#ffffff", 0.35); label(gw(640, s.y + 40, 1.2), "JUST GET IN!", (lt - wi + 0.3) / 0.35, "#ffffff", 86, 0, 120, 0.04); }
      return R0({ capY: H * 0.84 });
    },

    // 16. The last sliver of pink... hop! (slow motion at the band: the pink's tail end at the bottom, cyan behind it; on
    // "hop" she goes; she's through the band as the last of the pink turns past)
    slowmo(lt, sh) {
      const cam = use(G), D = sh.dur, wl = WA("slowmo", "s13", /^sliver/i, 0.35), wh = WA("slowmo", "s13", /^hop/i, 0.85);
      const g = tmap([[0, 4.52], [wh, CL.hop], [D, CL.hop + (D - wh) * 0.12]])(lt); zoneSky(3);
      const { s } = showRun(CLIMAX, g, CLS, milaHi, { pose: () => ({ expr: g > CL.hop ? "grin" : "determined", look: [0.1, 1] }) });
      const k = ease(clamp(lt / D)); gcam(cam, y31 + lerp(160, 120, k), lerp(6.4, 5.6, k), { y: -1.3, x: lerp(-1.2, -0.8, k), fov: 44 }); hand(cam, 0.012, lt);
      hud({ stars: 30, best: 30, bestName: "BRUNO", tie: true, col: s.c, pal: CLS, a: 1 });
      if (lt < wh + 0.2) { const [px, py] = sc2(gw(640 - 30, y31 + 108, 0.6)); arrow(px + 300, py - 200, px + 40, py - 20, (lt - wl + 0.1) / 0.35, CLS[1], 0.3); if (lt > wl - 0.1) inkAt("LAST SLIVER!", W * 0.66, py - 290, 84, CLS[1], (lt - wl) / 0.35, 0.05); }
      if (lt > wh - 0.05) gpop(gw(640, s.y + 30, 1.3), "HOP!", "#ffffff", 120, lt - wh + 0.05, 1.4);
      return R0({ capY: H * 0.84, fx: { vignette: 0.32 } });
    },

    // 17. Thirty-one! (inside: the star; 31 on the HUD; a burst)
    star(lt, sh) {
      const cam = use(G), D = sh.dur, es = CLIMAX.evAt("star", 1), g = tmap([[0, 4.93], [Math.min(0.45, D * 0.4), es.t], [D, es.t + (D - Math.min(0.45, D * 0.4)) * 0.6]])(lt); zoneSky(3);
      const { s } = showRun(CLIMAX, g, CLS, milaHi, { pose: () => ({ expr: g > es.t ? "laugh" : "determined", look: [0, 0.8], armA: g > es.t ? [2.6, 0.3] : [0.55, 1.1], armB: g > es.t ? [2.6, 0.3] : [0.55, 1.1] }) });
      const k = ease(clamp(lt / D)); gcam(cam, y31 + 20, lerp(9, 8.2, k), { y: -0.6, x: 0.6, fov: 46 }); if (g > es.t) shake(cam, 0.06 * Math.exp(-(g - es.t) * 6), lt);
      hud({ stars: s.stars, best: 30, bestName: "BRUNO", col: s.c, pal: CLS, bump: g > es.t ? (g - es.t) * 2 : 0 });
      if (g > es.t) { flash(0.45 * (1 - (g - es.t) / 0.12)); banner("31!", "#ffe36e", (g - es.t) * 2.5, H * 0.32, 230, 99, -0.06); kit.confetti(lt, clamp((g - es.t) * 6)); }
      return R0({ capY: H * 0.82 });
    },

    // 18. Then... wrong colour. Game over. (she celebrates, forgets to tap, drops back onto the purple)
    crash(lt, sh) {
      const cam = use(G), D = sh.dur, d = CLIMAX.dead, ww = WA("crash", "s15", /^wrong/i, 0.5), wg = WA("crash", "s15", /^game/i, 0.8);
      const g = tmap([[0, 5.2], [ww, d.t], [D, d.t + (D - ww)]])(lt); zoneSky(3);
      const { s, dead } = showRun(CLIMAX, g, CLS, mila, { pose: () => ({ expr: "laugh", look: [0, 0.8], armA: [2.6 + Math.sin(lt * 9) * 0.15, 0.3], armB: [2.6 + Math.sin(lt * 8) * 0.15, 0.3] }) });
      const k = ease(clamp(lt / D)); gcam(cam, y31 + 40, lerp(12, 12.8, k), { y: -0.8, x: -0.6, fov: 44 }); if (dead) shake(cam, 0.1 * Math.exp(-(g - d.t) * 5), lt);
      hud({ stars: 31, best: 30, bestName: "BRUNO", col: dead ? undefined : s.c, pal: CLS, a: dead && g - d.t > 0.45 ? 0 : 1 });
      if (dead) { flash(0.55 * (1 - (g - d.t) / 0.3)); if (lt > wg - 0.15) overCard(lt - wg + 0.15, 30, "Synth Sunset"); }
      return R0({ capY: H * 0.84 });
    },

    // 19. Mila, thirty-one. Bruno, thirty. (the island: the scoreboard, the crowd, Mila bouncing on her hopper)
    results(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wm = WA("results", "s16", /^mila/i, 0.1); zoneSky(3); hideRun();
      const rows = [{ name: "MILA", col: CLS[1], score: 31, sub: "CLASSIC · FREE" }, { name: "BRUNO", col: NEO[0], score: 30, sub: "NEON · 700 COINS" }];
      G.board.userData.set(rows, { hi: 0 }); G.board.visible = true;
      const b = G.board.getWorldPosition(V(0, 0, 0)), n = V(Math.sin(G.board.rotation.y), 0, Math.cos(G.board.rotation.y));
      aim(cam, b.clone().addScaledVector(n, lerp(16.5, 15.5, k)).add(V(0, 3.4, 0)), b.clone().add(V(0, 5.0, 0)), 46); G.focus(b, 14);
      const mp = b.clone().addScaledVector(n, 8.2).add(V(1.6, 0, 0)); mp.y = BR * S;
      const bo = Math.abs(Math.sin(lt * 7)); G.setHopper(1, { pos: mp.clone().add(V(0, bo * 0.4, 0)), col: CLS[1], sq: bo < 0.15 ? 0.2 : 0 });
      blobs(mila, false); P(mila, { pos: mp.clone().add(V(0, bo * 0.4 - BR * S * 0.15, 0.42)), sit: BR * S * 1.05, dir: -1, expr: "laugh", armA: [2.6 + Math.sin(lt * 9) * 0.15, 0.3], armB: [2.6 + Math.sin(lt * 8) * 0.15, 0.3] });
      kit.confetti(lt, 0.8);
      return R0({ capY: H * 0.82 });
    },

    // 20. Bruno went purple. Wrong colour, Bruno! (close on him: purple; Mila bouncing behind)
    fume(lt, sh) {
      const cam = use(G), D = sh.dur, wp = WA("fume", "s17", /^purple/i, 0.35), ww = WA("fume", "s17", /^wrong/i, 0.6), k = ease(clamp(lt / D)); zoneSky(3); hideRun(); G.board.visible = true;
      const bp = V(-2.2, 0, 3.4); blobs(brunoHi, true); G.setHopper(0, { pos: bp.clone().add(V(0.75, BR * S, -0.4)), col: NEO[0], glow: 0.6 });
      P(brunoHi, { pos: bp, dir: 1, expr: lt > wp ? "angry" : "frown", fume: sm(wp - 0.3, wp + 0.4, lt), armA: [0.35, 1.4], armB: [0.35, 1.4], bounce: lt > wp + 0.4 ? Math.abs(Math.sin(lt * 20)) * 0.015 : 0 });
      const bo = Math.abs(Math.sin(lt * 7)), mp = V(1.2, BR * S + bo * 0.35, -1.2); G.setHopper(1, { pos: mp, col: CLS[1], sq: bo < 0.15 ? 0.2 : 0 }); blobs(mila, false);
      P(mila, { pos: mp.clone().add(V(0, -BR * S * 0.15, 0.42)), sit: BR * S * 1.05, dir: -1, expr: "laugh", armA: [2.6 + Math.sin(lt * 9) * 0.2, 0.3], armB: [2.6 + Math.sin(lt * 8) * 0.2, 0.3] });
      const hp = head(brunoHi); aim(cam, hp.clone().add(V(lerp(1.3, 1.0, k), lerp(-0.1, 0.0, k), lerp(3.6, 3.1, k))), hp.clone().add(V(0.45, -0.25, 0)), 40); G.focus(hp, 10);
      if (lt > ww - 0.1) { const [x, y] = sc2(hp.clone().add(V(0, 0.75, 0))); kit.draw((g2) => { const a = clamp((lt - ww + 0.1) / 0.25), s2 = 0.6 + 0.4 * eo(a * 2); g2.save(); g2.translate(W / 2, Math.max(260, y - 120)); g2.scale(s2, s2); g2.rotate(-0.05); gtext(g2, "WRONG COLOR!", 0, 0, 110, "#c08bff", a, 0.18); g2.restore(); }); }
      return R0({ post: kit.dofTo(hp, 0.0009, 0.008), capY: H * 0.82 });
    },
  };
  // the scoreboard shows only on the island's results shots
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { G.board.visible = false; G.showPieces(0, 0, -1, CLS); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, update: () => G.follow(), cta: { at: (a, b, wt) => ({ freeText: "ONLY YOUR OWN COLOUR", chips: [["HUE HOP", "#ff3d8b"]], tFree: a.t + 0.05, genres: [wt(a, /^hue/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => ({ intro: 0.3, results: 0.25 })[sh.id] || 0;
  return route;
}
