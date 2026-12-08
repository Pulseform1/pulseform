// PAINT WAR. The mayor orders the grey town square painted, and forgets to say what colour. Four families, four giant
// paint rollers, 75 seconds: whoever covers the most tiles wins. Granny Blue takes a speed boost through the cabbage
// stall, Big Bruno sets off a paint bomb, Mr Mustard dashes him yellow, and the lead flips all match long, while little
// Pip paints circles in one corner. Ten seconds left: Pip grabs the giant brush and three bombs in a row, floods the
// square and wins by one tile. The mayor gets all four colours. End card: Paint Wars on Pulsebox.
// The match is real data (sim.js): every frame paints the floor exactly as it stands at that moment of the match.
// Drawn people (paperfolk.js) in a cel-shaded 3D square (paintsquare.js + celshade.js).
import * as THREE from "three";
import { createPaintSquare, TEAM } from "../../sets/paintsquare.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";
import * as S from "./sim.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 1.9; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };   // overshoot
// match time from shot time: piecewise linear through [lt, m] keys (slow motion is just keys close in m)
const mm = (lt, K) => { if (lt <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (lt <= K[i][0]) return lerp(K[i - 1][1], K[i][1], (lt - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[K.length - 1][1]; };

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const BRUNO = { ...BIG, h: 1.62, headR: 0.33, bw: 0.78, bh: 0.78, top: "#e8343a", bottom: "#2e3346", split: 0.3, pattern: "stripes", patC: "#f2ece0", hat: "cap", hatC: "#c82a30", band: "#8a1a20",
  hair: "none", hairC: "#2a2222", mustache: "#2a2222", brows: "#2a2222" };
const GRANNY = { ...BIG, h: 1.2, headR: 0.3, bw: 0.52, bh: 0.56, top: "#2f7fe8", bottom: "#24304a", split: 0.36, pattern: "apron", patC: "#f2eee4", apron: "#f2eee4",
  hat: "bonnet", hatC: "#2f6ad8", band: "#f2e0c8", hair: "bun", hairC: "#e8e5dd", brows: "#cfcdc6", old: true };
const MUSTARD = { ...BIG, h: 1.56, headR: 0.29, bw: 0.48, bh: 0.7, top: "#ffc81e", bottom: "#4a4038", split: 0.3, pattern: "vest", patC: "#c89a10", hat: "bowler", hatC: "#e0a810", band: "#6a4a10",
  hair: "sides", hairC: "#3a2a22", mustache: "#3a2a22", brows: "#2a2222" };
const PIP = { ...BIG, h: 0.98, headR: 0.27, bw: 0.42, bh: 0.4, top: "#3ccf4e", bottom: "#3f6fa8", split: 0.42, pattern: "overalls", patC: "#3f6fa8", hat: "cap", hatC: "#2aa83a", band: "#1a6a2a",
  hair: "tuft", hairC: "#c8642a", freckles: true, brows: "#7a3a1a" };
const MAYOR = { ...BIG, h: 1.52, headR: 0.31, bw: 0.74, bh: 0.74, top: "#4a3a6a", bottom: "#2a2a34", split: 0.3, pattern: "buttons", patC: "#e8c35a", belt: "#e8c35a",
  hat: "top", hatC: "#22222c", band: "#c8283a", hair: "sides", hairC: "#bdbab2", mustache: "#cfcdc6", brows: "#bdbab2", old: true };
const RIDERS = { 1: BRUNO, 2: GRANNY, 3: MUSTARD, 4: PIP };
const CROWD_C = ["#c8323a", "#3a6ab8", "#2f8a6a", "#e8a03a", "#7a4a8a", "#3a8aa8", "#b85a3a", "#5a7a3a", "#d8b05a", "#4a4a6a"];
const CROWD = (i, top) => ({ ...BIG, h: 1.22 + (i % 3) * 0.06 - (i % 5 === 4 ? 0.24 : 0), headR: 0.28, bw: 0.5 + (i % 2) * 0.06, bh: i % 5 === 4 ? 0.42 : 0.6,
  top: top || CROWD_C[i % 10], bottom: ["#2e3346", "#4a4038", "#3a3a46", "#24304a"][i % 4], split: 0.3, pattern: ["stripes", "buttons", "vest", "plain", "stripes", "suspenders", "plaid", "stripes", "apron", "dots"][i % 10],
  patC: i % 3 ? "#f2ece0" : "#24304a", apron: i % 10 === 8 ? "#f2eee4" : null,
  hat: ["cap", "none", "boater", "bonnet", "cap", "none", "bowler", "cap", "none", "boater"][i % 10], hatC: ["#2a3a5a", "#000", "#e6cf8a", "#f2e0c8", "#8a3a2a", "#000", "#3a3436", "#3a5a3a", "#000", "#e6cf8a"][i % 10], band: "#8a2a2e",
  hair: ["tuft", "bun", "none", "bangs", "sides", "pigtails", "none", "tuft", "bun", "sides"][i % 10], hairC: ["#3a2a22", "#2a2222", "#c8a050", "#6a3a22", "#8a8a8a", "#d8783a", "#2a2222", "#3a2a22", "#6a3a22", "#2a2222"][i % 10],
  mustache: [null, null, "#3a2a22", null, "#6a6a6a", null, "#2a2222", null, null, "#4a3226"][i % 10], brows: "#2a2222", freckles: i % 5 === 4, old: i % 4 === 3 });

// how far each roller has rolled by match time m (for the drum spin)
const DIST = {}; for (const t of [1, 2, 3, 4]) { const a = [0]; let p = S.pos(t, 0); for (let k = 1; k <= 75 * 30; k++) { const q = S.pos(t, k / 30); a.push(a[k - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; } DIST[t] = a; }
const dist = (t, m) => { const k = clamp(m * 30, 0, 75 * 30), i = Math.floor(k); return lerp(DIST[t][i], DIST[t][Math.min(i + 1, 75 * 30)], k - i); };
const hdg = (t, m) => { for (let d = 0; d < 4; d += 0.2) { const h = S.heading(t, m - d); if (h !== null) return h; } return S.heading(t, 0.5) ?? 0; };
const BOMBS = S.PICKUPS.filter((p) => p[4] === "bomb");

export async function makeShots(renderer, tl) {
  const Sq = await createPaintSquare(renderer, { N: S.N, TS: S.TS, stalls: S.STALLS, fountain: S.FOUNTAIN });
  celShade(Sq);
  Sq.scene.updateMatrixWorld(true);
  const kit = makeKit(tl, { Sq }), { P, use, wordAt, dofTo, head, mk } = kit;
  const rider = {}, riderHi = {}; for (const t of [1, 2, 3, 4]) { rider[t] = mk(RIDERS[t], { res: 1.0 }); riderHi[t] = mk(RIDERS[t], { res: 2.2 }); }
  const mayor = mk(MAYOR, { res: 1.0 }), mayorHi = mk(MAYOR, { res: 2.4 });
  const crowd = Array.from({ length: 14 }, (_, i) => mk(CROWD(i), { res: 0.8 }));
  const fam = Array.from({ length: 8 }, (_, i) => mk(CROWD(i + 3, TEAM[1 + (i >> 1)]), { res: 0.9 }));
  const R = { 1: Sq.roller(1), 2: Sq.roller(2), 3: Sq.roller(3), 4: Sq.roller(4, 0.62) };
  const sx = (v) => v.clone().project(kit.cur.camera).x;
  const toward = (from, to) => (sx(to) >= sx(from) ? 1 : -1);
  const HALF = Sq.HALF, C0 = V(0, 0, 0);
  const POD = V(0, 0.76, HALF + 1.6);
  // the floor and the clock at match time m (cached, so frames in order are cheap)
  let fst = null;
  const floorAt = (m) => { fst = S.paintTo(m, fst); Sq.paintFloor(fst.g); return fst.g; };
  const grey = new Int8Array(S.N * S.N);
  kit.onReset(() => Sq.reset());

  // ------------------------------------------------------------------ effects
  // a paint bomb going off at x,z: a dome of paint, then blobs flying out and landing flat (a = seconds since)
  function boom(x, z, col, a, seed = 1, n = 90, power = 1) {
    if (a < 0 || a > 2.4) return; const r = rng(seed * 97 + 3);
    if (a < 0.35) { const k = a / 0.35; Sq.blobs.add(x, 0.05, z, (0.4 + eo(k) * 1.5) * power * (1 - k * k), col, 0.4); }
    for (let i = 0; i < n; i++) { const az = r() * TAU, el = 0.25 + r() * 1.05, sp = (3.5 + r() * 10) * power, s = (0.05 + r() * 0.12) * power, vx = Math.cos(az) * Math.cos(el) * sp, vz = Math.sin(az) * Math.cos(el) * sp, vy = Math.sin(el) * sp, G = 16;
      const tland = (vy + Math.sqrt(vy * vy + 2 * G * 0.4)) / G, tt = Math.min(a, tland), px = x + vx * tt, pz = z + vz * tt, py = 0.4 + vy * tt - G * tt * tt / 2;
      if (a < tland) Sq.blobs.add(px, py, pz, s, col, 1 + Math.min(1.2, Math.abs(vy - G * a) * 0.06), Math.atan2(vz, vx), 0);
      else if (a < tland + 0.7) Sq.blobs.add(px, 0.02, pz, s * 1.5 * (1 - (a - tland) / 0.7 * 0.6), col, 0.18); } }
  // paint flecks flung off a moving drum
  function spray(t, m, lt, k = 1) { const sp = S.speed(t, m); if (sp < 0.8 || S.stunned(t, m)) return; const h = hdg(t, m), fx = Math.sin(h), fz = Math.cos(h), Rr = R[t], s = Rr.s, [x, z] = S.pos(t, m);
    const wide = 2 * S.radius(t, m) / (1.9 * s);
    for (let i = 0; i < 10 * k; i++) { const u = (lt * 2.4 + i / 10 + t * 0.13) % 1, side = ((i * 0.618) % 1 - 0.5) * 1.8 * s * wide;
      Sq.blobs.add(x + fx * (0.6 + u * 1.6) * s + Math.cos(h) * side, (0.95 + u * 1.3 - u * u * 2.4) * s, z + fz * (0.6 + u * 1.6) * s - Math.sin(h) * side, 0.05 * s * (1 - u * 0.5), TEAM[t]); } }
  // the impact frame: 1-2 frames of white, then 1-2 frames of black ink with white burst lines, then the world shakes
  const IMP = [];
  const impact = (lt, at) => { const a = lt - at; if (a < 0 || a > 0.7) return { sh: 0, flash: 0 }; if (a >= 0.045 && a < 0.1) IMP.push(1); return { sh: Math.pow(1 - a / 0.7, 2), flash: a < 0.045 ? 1 : Math.max(0, 0.6 - a) * 0.5 }; };
  kit.onReset(() => (IMP.length = 0));
  const impactFrame = (cx = W / 2, cy = H * 0.45) => kit.draw((g) => { g.save(); g.fillStyle = "rgba(20,16,22,0.92)"; g.fillRect(0, 0, W, H); const r = rng(5);
    g.fillStyle = "#ffffff"; for (let i = 0; i < 26; i++) { const a = r() * TAU, w = 0.03 + r() * 0.06, r0 = 60 + r() * 120; g.beginPath(); g.moveTo(cx + Math.cos(a - w) * r0, cy + Math.sin(a - w) * r0); g.lineTo(cx + Math.cos(a) * 2400, cy + Math.sin(a) * 2400); g.lineTo(cx + Math.cos(a + w) * r0, cy + Math.sin(a + w) * r0); g.fill(); }
    g.beginPath(); g.arc(cx, cy, 90, 0, TAU); g.fill(); g.restore(); });
  // speed lines round the edge of the frame, rushing at a point
  const speedLines = (k, lt, cx = W / 2, cy = H * 0.45, col = "#ffffff") => k > 0.01 && kit.draw((g) => { const r = rng(Math.floor(lt * 30) * 7 + 3); g.save(); g.strokeStyle = col; g.lineCap = "round";
    for (let i = 0; i < 46; i++) { const a = r() * TAU, r1 = 430 + r() * 260, len = 260 + r() * 700; g.globalAlpha = k * (0.35 + r() * 0.55); g.lineWidth = 3 + r() * 9; g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * (r1 + len), cy + Math.sin(a) * (r1 + len)); g.stroke(); } g.restore(); });
  // a whip pan: streaks across the frame (k: 0..1..0)
  const whip = (k, lt, dir = 1) => k > 0.01 && kit.draw((g) => { const r = rng(Math.floor(lt * 30) * 13 + 1); g.save(); g.fillStyle = "#fff8ea";
    for (let i = 0; i < 40; i++) { const y = r() * H, w = 200 + r() * 900, x = (r() * 1.4 - 0.2) * W; g.globalAlpha = k * (0.25 + r() * 0.5); g.fillRect(x, y, w, 2 + r() * 10); } g.restore(); });
  // a big inked word that slams in (and wobbles)
  const pop = (text, x, y0, at, lt, px = 210, fill = "#ffffff", dur = 0.9) => { const a = lt - at; if (a < 0 || a > dur) return; const y = Math.max(y0, H * 0.34); kit.draw((g) => { const s = back(a / 0.18), fade = 1 - sm(dur - 0.2, dur, a);
    kit.ink(g, text, x + Math.sin(a * 40) * 6 * (1 - clamp(a / 0.3)), y, px * (0.4 + 0.6 * s), fill, -0.08 + Math.sin(a * 7) * 0.03, fade); }); };
  // the HUD: the clock, a tug-of-war bar of the whole floor, and the four tile counts
  // the counts on the bar: from the last green bomb they only ever close in on the final tally, and from the bell's run-in they ARE the final tally
  let FIN = null; const hudCounts = (m) => { const c = S.counts(floorAt(m)); if (m < 71.8) return c; FIN ??= S.counts(S.paintTo(S.END).g);
    return m >= 74.5 ? FIN.slice() : c.map((v, t) => (t ? Math.min(v, FIN[t]) : v)); };
  const hud = (m, k = 1, o = {}) => { if (k <= 0.01) return; const c = hudCounts(m), tot = S.N * S.N, left = Math.max(0, Math.ceil(S.END - m - 1e-6)), lead = [1, 2, 3, 4].reduce((b, t) => (c[t] > c[b] ? t : b), 1);
    kit.draw((g) => { g.save(); g.globalAlpha = k; const y0 = 150 - (1 - k) * 60;
      // the clock
      const hot = left <= 10 && m < S.END, pulse = hot ? 1 + 0.08 * Math.abs(Math.sin(m * Math.PI)) : 1;
      g.save(); g.translate(W / 2, y0); g.scale(pulse, pulse); g.fillStyle = "#1d1b1f"; g.beginPath(); g.arc(0, 0, 84, 0, TAU); g.fill(); g.fillStyle = hot ? "#e83030" : "#3a3458"; g.beginPath(); g.arc(0, 0, 74, 0, TAU); g.fill();
      kit.ink(g, String(left), 0, 8, left >= 10 ? 84 : 100, "#ffffff"); g.restore();
      // the bar
      const bx = 70, bw = W - 140, by = y0 + 104, bh = 46; g.fillStyle = "#1d1b1f"; g.beginPath(); g.roundRect(bx - 8, by - 8, bw + 16, bh + 16, 22); g.fill();
      g.save(); g.beginPath(); g.roundRect(bx, by, bw, bh, 16); g.clip(); g.fillStyle = "#a9a49a"; g.fillRect(bx, by, bw, bh); let x = bx;
      for (const t of [1, 2, 3, 4]) { const w = bw * c[t] / tot; g.fillStyle = TEAM[t]; g.fillRect(x, by, w + 0.5, bh); g.fillStyle = "rgba(255,255,255,0.3)"; g.fillRect(x, by + 6, w, 8); x += w; } g.restore();
      // the counts
      [1, 2, 3, 4].forEach((t, i) => { const cx = bx + bw * (i + 0.5) / 4, cy = by + bh + 64, big = t === lead && c[t] > 0 ? 1.18 : 1;
        g.save(); g.translate(cx, cy); g.scale(big, big); g.fillStyle = "#1d1b1f"; g.beginPath(); g.roundRect(-104, -38, 208, 76, 30); g.fill(); g.fillStyle = TEAM[t]; g.beginPath(); g.roundRect(-96, -30, 192, 60, 24); g.fill();
        kit.ink(g, String(o.override?.[t] ?? c[t]), 0, 4, 52, "#ffffff"); if (big > 1) kit.ink(g, "★", -118, -34, 48, "#ffe36a", -0.3); g.restore(); });
      g.restore(); }); return c; };

  // ------------------------------------------------------------------ the world at match time m
  const ex = {};   // per-team pose overrides for this frame: ex[t] = {...} (shots may set them before or after stage())
  const pend = [];   // riders are posed when the shot is done, so the overrides always apply
  kit.onReset(() => { for (const k in ex) delete ex[k]; pend.length = 0; });
  const flush = () => { for (const [t, f, pose, st] of pend) { P(f, { ...pose, ...(ex[t] || {}) }); if (st) kit.mark(head(f).add(V(0, 0.45, 0)), "@@", 1, "#1d1b1f", 90); } pend.length = 0; };
  function stage(m, lt, o = {}) {
    const cam = kit.cur.camera; const g = o.grey ? (Sq.paintFloor(grey), grey) : floorAt(m);
    Sq.clock.show(Math.max(0, Math.ceil(S.END - m - 1e-6)), S.END - m <= 10 && m < S.END);
    // the cabbage stall
    if (m >= 17.6) { const a = Math.min(m - 17.6, 4); Sq.stallBreak(1, a, V(0, 0, 1)); const r = rng(9);
      for (let i = 0; i < 18; i++) { const vx = (r() - 0.3) * 5, vz = 2 + r() * 6, vy = 3 + r() * 6, tl2 = (vy + Math.sqrt(vy * vy + 2 * 9.8 * 1.1)) / 9.8, tt = Math.min(a, tl2);
        Sq.cabbages.add(10.6 + vx * tt, Math.max(0.17, 1.1 + vy * tt - 4.9 * tt * tt), 1.4 + vz * tt + (a > tl2 ? (a - tl2) * 0.6 : 0), a * 7 + i, 1); } }
    // pickups waiting on the floor
    for (const [pm, t, x, z, kind, ap] of S.PICKUPS) if (m >= ap && m < pm && !o.noPicks) Sq.pickup(kind, x, z, lt * 1.0 + pm);
    // bombs and dash splats going off
    BOMBS.forEach(([pm, t, x, z], i) => boom(x, z, TEAM[t], m - pm, i + 1, o.lite ? 60 : 90, t === 4 ? 1.1 : 1));
    for (const [dm, a, v] of S.DASHES) { const [x, z] = S.pos(v, dm); boom(x, z, TEAM[a], m - dm, 40, 60, 0.6); }
    // the rollers and their riders
    for (const t of [1, 2, 3, 4]) { if (o.hide && o.hide.includes(t)) continue; const [x, z] = S.pos(t, m), Rr = R[t], h = o.heading?.[t] ?? hdg(t, m), wide = 2 * S.radius(t, m) / (1.9 * Rr.s) * (o.wide?.[t] ?? 1);
      Rr.at(x, z, h, (o.rev?.[t] ?? 0) + dist(t, m) / (0.48 * Rr.s), wide, lt); if (!o.noSpray) spray(t, m, lt, o.spray ?? 1);
      if (o.noRiders) continue; const f = (o.hi && o.hi.includes(t)) ? riderHi[t] : rider[t], feet = Rr.feet(), fwd = V(Math.sin(h), 0, Math.cos(h));
      const st = S.stunned(t, m), zm = S.zoomed(t, m), sp = S.speed(t, m);
      const pose = { pos: feet, dir: toward(feet, feet.clone().add(fwd)), expr: st ? "shock" : zm ? "grin" : t === 4 && m < 66 ? "happy" : "determined", armA: [1.25, 0.35], armB: [1.3, 0.3],
        bounce: Math.abs(Math.sin(lt * 17 + t)) * 0.02 * clamp(sp / 4), roll: st ? Math.sin(lt * 9) * 0.12 : zm ? -0.12 * (f.group && toward(feet, feet.clone().add(fwd))) : 0, t: lt };
      if (t === 1 && m >= 28.05) pose.splats = [{ c: TEAM[3], cover: 0.94 * clamp((m - 28.05) / 0.12), seed: 11 }, { c: TEAM[3], k: 1, seed: 11 }, { c: TEAM[3], k: 0.8, seed: 12 }];   // the dash soaks him: a full yellow coat
      pend.push([t, f, pose, st]); }
    return g;
  }
  // where a roller's rider's head is
  const riderHead = (t, m) => { const feet = R[t].feet(); return feet.add(V(0, RIDERS[t].h - RIDERS[t].headR * 0.9, 0)); };
  const rpos = (t, m) => { const [x, z] = S.pos(t, m); return V(x, 0, z); };
  const fwdOf = (t, m) => { const h = hdg(t, m); return V(Math.sin(h), 0, Math.cos(h)); };

  // the crowd round the edges, the families at their corners, the mayor on his podium
  const CROWD_AT = [[-9, HALF + 1.5], [-6.5, HALF + 1.9], [-4, HALF + 1.4], [3.8, HALF + 1.5], [6.4, HALF + 1.9], [9, HALF + 1.4], [-HALF - 1.4, -4], [-HALF - 1.6, 2.2], [-HALF - 1.4, 6.5],
    [HALF + 1.5, -1.8], [HALF + 1.6, 4.6], [-3.5, -HALF - 1.5], [3.2, -HALF - 1.6], [7, -HALF - 1.4]];
  const FAM_AT = [[-HALF - 1.4, HALF - 0.8], [-HALF + 0.6, HALF + 1.5], [HALF + 1.4, HALF - 0.8], [HALF - 0.6, HALF + 1.5], [HALF + 1.4, -HALF + 0.8], [HALF - 0.6, -HALF - 1.5], [-HALF - 1.4, -HALF + 0.8], [-HALF + 0.6, -HALF - 1.5]];
  const cheerO = (lt, i) => ({ expr: "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.07, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });
  const laughO = (lt, i) => ({ expr: "laugh", laughTears: 0.5, bounce: Math.abs(Math.sin(lt * 11 + i)) * 0.03, armA: [0.6 + 0.2 * Math.sin(lt * 9 + i), 1.0], armB: [0.6, 1.0] });
  const gaspO = (lt, i) => ({ expr: "shock", armA: [2.2, 0.3], armB: [2.1, 0.3], bounce: 0.03 });
  const crowdAll = (fn = () => ({}), lt = 0, look = C0) => { crowd.forEach((c, i) => { const [x, z] = CROWD_AT[i], p = V(x, 0, z); P(c, { pos: p, dir: toward(p, look), expr: "look", armA: [0.35, 0.3], armB: [0.35, 0.3], t: lt, ...fn(i, p) }); });
    fam.forEach((c, i) => { const [x, z] = FAM_AT[i], p = V(x, 0, z); P(c, { pos: p, dir: toward(p, look), expr: "determined", t: lt, ...cheerO(lt, i), ...fn(i + 20, p, 1 + (i >> 1)) }); }); };
  const mayorAt = (o = {}, hi = false) => P(hi ? mayorHi : mayor, { pos: POD, dir: 1, expr: "smug", armA: [0.5, 0.5], armB: [0.5, 0.5], ...o });
  const POST = (o = {}) => ({ grade: { grain: 0.035, warm: o.warm ?? 0.28, ca: o.ca ?? 0.25 }, ...(o.dof ? o.dof : {}) });
  // a camera behind/beside a roller: back, up, side offsets in the roller's frame; look ahead
  const chase = (cam, t, m, backD, up, side, ahead = 2, fov = 50, lookUp = 0.8) => { const p = rpos(t, m), f = fwdOf(t, m), r = V(f.z, 0, -f.x);
    aim(cam, p.clone().addScaledVector(f, -backD).addScaledVector(r, side).add(V(0, up, 0)), p.clone().addScaledVector(f, ahead).add(V(0, lookUp, 0)), fov); };
  // cut index from a list of cut times
  const cutOf = (lt, cuts) => { let i = 0; while (i < cuts.length && lt >= cuts[i]) i++; return i; };
  const sinceCut = (lt, cuts) => { const i = cutOf(lt, cuts); return lt - (i ? cuts[i - 1] : 0); };
  // the incoming frame of a cut: a short whip (camera yaw offset that eases out, streaks)
  const whipIn = (cam, a, lt, amt = 0.35, d = 0.16) => { if (a >= d) return; const k = 1 - eo(a / d); cam.rotateY(amt * k); whip(k, lt); };
  const crashIn = (cam, a, amt = 14, d = 0.22) => { const k = 1 - eo(a / d); cam.fov += amt * k; cam.updateProjectionMatrix(); return k; };

  const SH = {
    // 1. The mayor said, paint the town square. He forgot to say what color.
    hook(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("gold"); Sq.focus(V(0, 0, 0), 16);
      const said = wordAt(sh, "h1", /^said/i, 0.18), he = wordAt(sh, "h1", /^he$/i, 0.55), what = wordAt(sh, "h1", /^what/i, 0.82), col = wordAt(sh, "h1", /^colou?r/i, 0.92);
      const cuts = [Math.max(1.15, said + 0.15), he, what - 0.05, what + 0.22, col - 0.02], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      if (i === 0) {   // cold open: Big Bruno's bomb goes off in our face, in slow motion
        const bt = 0.16, m = mm(lt, [[0, 46.93], [bt, 47.02], [bt + 0.12, 47.06], [cuts[0], 47.42]]);
        stage(m, lt, { hi: [1], hide: [2, 3, 4] }); ex[1] = { expr: "grin", armA: [2.6, 0.2], armB: [1.3, 0.3] };
        crowdAll((q) => gaspO(lt, q), lt);
        const RB = BOMBS.find((b) => b[0] === 47), I = impact(lt, bt), bx = RB[2], bz = RB[3];
        aim(cam, V(bx + 4.9 - lt * 0.5, lerp(1.5, 1.8, lt), bz + 4.6 - lt * 0.5), V(bx + 0.4, 1.0, bz), 46 + 6 * I.sh); shake(cam, 0.14 * I.sh, lt);
        if (IMP.length) impactFrame(W * 0.52, H * 0.46);
        pop("BOOM!", W / 2, H * 0.3, bt + 0.08, lt, 250, TEAM[1], 1.1);
        speedLines(0.6 * I.sh, lt, W * 0.52, H * 0.46);
        return { post: POST({ ca: 0.25 + I.sh }), fx: { flash: I.flash, chroma: 0.6 * I.sh } };
      }
      // before the match: the grey square, the four rollers in their corners
      stage(0, lt, { grey: true, noPicks: true, noSpray: true, hi: i >= 3 ? [1, 2, 3, 4] : [] });
      if (i === 1) {   // the mayor on his podium: paint the town square!
        const p = sm(0, 0.5, a);
        mayorAt({ expr: "happy", armB: [lerp(0.5, 1.5, p), lerp(0.5, 0.05, p)], armA: [lerp(0.5, 2.2, p), 0.3], bounce: Math.abs(Math.sin(a * 6)) * 0.02 }, true);
        crowdAll((q) => (q < 20 ? { expr: "smile" } : {}), lt, POD);
        const k = ease(clamp(a / (cuts[1] - cuts[0])));
        aim(cam, V(lerp(3.0, 2.5, k), lerp(1.3, 1.45, k), lerp(9.6, 10.4, k)), POD.clone().add(V(-0.4, 1.1, 0)), 40); whipIn(cam, a, lt, -0.4); hand(cam, 0.01, lt);
        return { post: POST({ dof: dofTo(head(mayorHi), 0.0009, 0.01) }), capY: H * 0.7 };
      }
      if (i === 2) {   // wide: four rollers, four corners, everyone glaring across the square
        mayorAt({ expr: "smile", armA: [2.2, 0.3], armB: [1.5, 0.1] });
        crowdAll((q) => (q < 20 ? { expr: "look" } : { expr: "determined", armA: [0.4, 0.4], armB: [0.4, 0.4], bounce: 0 }), lt);
        for (const t of [1, 2, 3, 4]) ex[t] = { expr: "determined" };
        const k = ease(clamp(a / (cuts[2] - cuts[1])));
        aim(cam, V(lerp(-2, 2, k), lerp(15, 13, k), lerp(22, 19, k)), V(0, 0, lerp(-2, -1, k)), 48); whipIn(cam, a, lt, 0.3);
        return { post: POST(), capY: H * 0.62 };
      }
      // quick crash zooms: red, blue, yellow, green glaring
      const order = [1, 2, 3, 4], q = Math.min(3, Math.floor(Math.max(0, lt - cuts[2]) / ((D - cuts[2]) / 4))), t = order[q], a2 = (lt - cuts[2]) - q * (D - cuts[2]) / 4;
      for (const u of [1, 2, 3, 4]) ex[u] = { expr: "determined", look: [-0.6, 0] };
      ex[t] = { expr: t === 4 ? "smile" : "determined", armA: [1.25, 0.35], armB: [1.3, 0.3] };
      mayorAt(); crowdAll(() => ({}), lt);
      const hd = riderHead(t, 0), f = fwdOf(t, 0.4);
      aim(cam, hd.clone().addScaledVector(f, 2.1).add(V(0.4, -0.25, 0)), hd.clone().add(V(0, -0.05, 0)), 40); crashIn(cam, a2, 18, 0.18); shake(cam, 0.02 * (1 - clamp(a2 / 0.2)), lt);
      return { post: POST({ dof: dofTo(hd, 0.0012, 0.012) }), capY: H * 0.72 };
    },

    // 2. Red. Blue. Yellow. Green. Four families. Four giant paint rollers.
    families(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("gold"); Sq.focus(V(0, 0, 0), 16);
      const w = ["red", "blue", "yellow", "green", "four", "giant"].map((x, k) => wordAt(sh, "s1", new RegExp("^" + x, "i"), [0.02, 0.12, 0.22, 0.33, 0.45, 0.72][k]));
      const cuts = [w[1] - 0.05, w[2] - 0.05, w[3] - 0.05, w[4] - 0.05, w[5] - 0.1], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      stage(0, lt, { grey: true, noPicks: true, noSpray: true, hi: i < 4 ? [i + 1] : [], rev: { 1: lt * 9, 2: lt * 9, 3: lt * 9, 4: lt * 12 } });
      mayorAt({ expr: "smile" });
      if (i < 4) {   // each rider on their roller, the family cheering behind them
        const t = i + 1, hd = riderHead(t, 0), p = rpos(t, 0), f = fwdOf(t, 0.4), r = V(f.z, 0, -f.x);
        ex[t] = { expr: t === 4 ? "happy" : "determined", armA: t === 4 ? [2.6, 0.2] : [1.25, 0.35], armB: [1.3, 0.3], bounce: Math.abs(Math.sin(lt * 14)) * 0.02 };
        crowdAll((q, pp, team) => (team === t ? cheerO(lt, q) : q < 20 ? { expr: "look" } : { expr: "neutral", armA: [0.4, 0.4], armB: [0.4, 0.4], bounce: 0 }), lt, p);
        const k = ease(clamp(a / 1.2));
        aim(cam, p.clone().addScaledVector(f, lerp(2.4, 2.0, k)).addScaledVector(r, 2.2).add(V(0, 1.1, 0)), hd.clone().add(V(0, -0.35, 0)), 44);
        crashIn(cam, a, 16, 0.2); hand(cam, 0.01, lt);
        return { post: POST({ dof: dofTo(hd, 0.0008, 0.01) }), capY: H * 0.78 };
      }
      crowdAll((q) => cheerO(lt, q), lt);
      if (i === 4) {   // high and spinning: the four corners
        const k = ease(clamp(a / (cuts[4] - cuts[3]))), az = lerp(0.6, 1.4, k);
        aim(cam, V(Math.sin(az) * 13, lerp(19, 16, k), Math.cos(az) * 13), V(0, 0, 0), 46); whipIn(cam, a, lt, 0.4);
        return { post: POST(), capY: H * 0.62 };
      }
      // ground level, the red drum huge, revving
      const p = rpos(1, 0), f = fwdOf(1, 0.4), r = V(f.z, 0, -f.x), k = ease(clamp(a / (D - cuts[4])));
      aim(cam, p.clone().addScaledVector(f, lerp(4.0, 3.2, k)).addScaledVector(r, -1.8).add(V(0, 0.4, 0)), p.clone().addScaledVector(f, -0.6).add(V(0, 0.95, 0)), 50); crashIn(cam, a, 20, 0.2); shake(cam, 0.012, lt);
      return { post: POST({ dof: dofTo(p.clone().add(V(0, 0.5, 0)), 0.001, 0.01) }), capY: H * 0.7 };
    },

    // 3. Whoever covers the most tiles in seventy-five seconds wins.
    clock(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("gold"); Sq.focus(V(0, 0, 0), 16);
      const sv = wordAt(sh, "s2", /^seventy/i, 0.55), wn = wordAt(sh, "s2", /^wins/i, 0.92), tiles = wordAt(sh, "s2", /^tiles/i, 0.35);
      const i = cutOf(lt, [sv - 0.08]), a = sinceCut(lt, [sv - 0.08]);
      if (i === 0) {   // over the grey floor: a wave of colour rolls across the tiles to show what "covering" means
        const g = new Int8Array(S.N * S.N), u = sm(tiles - 0.5, sv - 0.1, lt);
        for (let j = 0; j < S.N; j++) for (let q = 0; q < S.N; q++) { const d = Math.hypot(q - 23.5, j - 23.5) / 34, team = 1 + ((q < 24 ? 0 : 1) + (j < 24 ? 0 : 2)); if (d < u) g[j * S.N + q] = team; }
        Sq.paintFloor(g); Sq.reset(); stage(0, lt, { grey: true, noPicks: true, noSpray: true }); Sq.paintFloor(g);
        mayorAt(); crowdAll((q) => (q < 20 ? { expr: "surprised" } : {}), lt);
        const k = ease(clamp(lt / sv));
        aim(cam, V(lerp(3, -1, k), lerp(20, 17, k), lerp(9, 7, k)), V(0, 0, lerp(-1, 0, k)), 46);
        return { post: POST(), capY: H * 0.7 };
      }
      // whip up to the clock tower; crash zoom on 75; on "wins", the bell swings
      stage(0, lt, { grey: true, noPicks: true, noSpray: true });
      Sq.clock.show(75); const bw = sm(wn - 0.1, wn + 0.1, lt); Sq.bell.rotation.z = Math.sin((lt - wn) * 9) * 0.5 * bw * Math.exp(-Math.max(0, lt - wn) * 1.5);
      const fc = V(0, 11.2, -HALF - 1.4), k = ease(clamp(a / (D - (sv - 0.08))));
      aim(cam, V(lerp(1.2, 0.6, k), lerp(6, 9.6, k), lerp(4, -2, k)), fc.clone().add(V(0, lerp(-0.6, 0.2, k), 0)), 40); whipIn(cam, a, lt, 0.5, 0.2); crashIn(cam, a, 22, 0.25);
      if (lt > wn) pop("75", W / 2, H * 0.22, wn, lt, 200, "#ffe36a", 1.2);
      return { post: POST(), capY: H * 0.74 };
    },

    // 4. Three, two, one... go!
    go(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("gold"); Sq.focus(V(0, 0, 0), 16);
      const t3 = wordAt(sh, "s3", /^three/i, 0.02), t2 = wordAt(sh, "s3", /^two/i, 0.25), t1 = wordAt(sh, "s3", /^one/i, 0.5), go = wordAt(sh, "s3", /^go/i, 0.75);
      const cuts = [t2 - 0.04, t1 - 0.04, go - 0.04], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      if (i < 3) {   // each count: a rider tight, gripping the bar, the drum revving
        const t = [1, 2, 3][i]; stage(0, lt, { grey: true, noPicks: true, noSpray: true, hi: [t], rev: { [t]: lt * 14 } });
        ex[t] = { expr: "determined", armA: [1.3, 0.35], armB: [1.3, 0.3], bounce: Math.abs(Math.sin(lt * 30)) * 0.015 };
        mayorAt({ armA: [2.6, 0.2] }); crowdAll(() => ({}), lt);
        const hd = riderHead(t, 0), f = fwdOf(t, 0.4), r = V(f.z, 0, -f.x);
        aim(cam, hd.clone().addScaledVector(f, 1.0).addScaledVector(r, [1.5, -1.5, 1.4][i]).add(V(0, -0.25, 0)), hd.clone().add(V(0, -0.15, 0)), 40); crashIn(cam, a, 12, 0.15); shake(cam, 0.006, lt);
        pop(["3", "2", "1"][i], W / 2, H * 0.3, [t3, t2, t1][i], lt, 300, "#ffffff", 0.8);
        return { post: POST({ dof: dofTo(hd, 0.0012, 0.012) }), capY: H * 0.76 };
      }
      // GO: flash, and everyone launches; the red roller blasts past a camera on the stones
      const m = clamp(a * 1.15, 0, 3);
      stage(m, lt, { noPicks: true, hi: [1] }); mayorAt({ expr: "happy", armA: [2.6, 0.2], armB: [2.6, 0.2] }); crowdAll((q) => cheerO(lt, q), lt);
      const I = impact(lt, go - 0.02), p0 = rpos(1, 0), f = fwdOf(1, 0.5), r = V(f.z, 0, -f.x);
      aim(cam, p0.clone().addScaledVector(f, 4.4).addScaledVector(r, 1.4).add(V(0, 0.35, 0)), rpos(1, m).add(V(0, 0.9, 0)), 54); shake(cam, 0.05 * I.sh, lt);
      speedLines(0.8, lt, W * 0.5, H * 0.45); pop("GO!", W / 2, H * 0.28, go, lt, 280, "#5cf28a", 1.0);
      hud(m, sm(0, 0.25, a));
      return { post: POST({ ca: 0.25 + I.sh }), fx: { flash: I.flash * 0.8 } };
    },

    // 5. Red grabs the fountain. Blue grabs the market. Yellow grabs everything in between.
    split(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("gold");
      const wb = wordAt(sh, "s4", /^blue/i, 0.3), wy = wordAt(sh, "s4", /^yellow/i, 0.6);
      const cuts = [wb - 0.05, wy - 0.05], i = cutOf(lt, cuts), a = sinceCut(lt, cuts), span = [cuts[0], cuts[1] - cuts[0], D - cuts[1]][i], k = clamp(a / span);
      const m = [lerp(4.5, 9, k), lerp(9, 13.5, k), lerp(11.5, 15.2, k)][i];
      stage(m, lt, { hi: [i + 1] }); mayorAt({ expr: "surprised" }); crowdAll((q) => (q % 3 ? cheerO(lt, q) : { expr: "surprised" }), lt);
      if (i === 0) { Sq.focus(V(-5, 0, -2), 9); const F = V(S.FOUNTAIN.x, 0, S.FOUNTAIN.z), az = lerp(2.0, 3.4, ease(k));   // swinging round the fountain with Bruno
        aim(cam, F.clone().add(V(Math.cos(az) * 6.5, 2.6, Math.sin(az) * 6.5)), rpos(1, m).add(V(0, 0.8, 0)), 46); whipIn(cam, a, lt, 0.4); }
      if (i === 1) { Sq.focus(V(9, 0, -3), 9); const p = rpos(2, m), f = fwdOf(2, m), r = V(f.z, 0, -f.x); aim(cam, p.clone().addScaledVector(f, 5.2).addScaledVector(r, 2.6).add(V(0, 1.7, 0)), p.clone().add(V(0, 0.9, 0)), 44); whipIn(cam, a, lt, -0.4); }
      if (i === 2) { Sq.focus(V(2, 0, 2), 12); const p = rpos(3, m); aim(cam, p.clone().add(V(lerp(-3, 2, k), 9, 6)), p.clone().add(V(0, 0.4, 0)), 48); whipIn(cam, a, lt, 0.4); }
      speedLines(0.35, lt); hud(m);
      return { post: POST(), capY: H * 0.7 };
    },

    // 6. Granny Blue hits a speed boost, and goes straight through the cabbage stall.
    granny(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("gold"); Sq.focus(V(9, 0, -1), 10);
      const bo = wordAt(sh, "s5", /^boost/i, 0.38), st = wordAt(sh, "s5", /^straight/i, 0.62), cab = wordAt(sh, "s5", /^cabbage/i, 0.85);
      const cuts = [bo + 0.25], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      if (i === 0) {   // she rolls over the zoom: green flash, she grins, speed lines
        const m = mm(lt, [[0, 14.6], [bo, 16.0], [cuts[0], 16.4]]);
        stage(m, lt, { hi: [2] }); mayorAt(); crowdAll((q) => ({ expr: q % 2 ? "surprised" : "look" }), lt, rpos(2, m));
        if (m >= 16) ex[2] = { expr: "grin", armA: [1.25, 0.35], armB: [2.4, 0.2] };
        const hd = riderHead(2, m), f = fwdOf(2, m);
        aim(cam, hd.clone().addScaledVector(f, 2.0).add(V(-2.6, -0.5, 0)), hd.clone().add(V(0, -0.4, 0)), 44); hand(cam, 0.01, lt);
        const z = clamp((m - 16) / 0.3); speedLines(z, lt); if (m >= 16) pop("ZOOM!", W / 2, H * 0.3, bo, lt, 220, "#5cf28a", 1.0);
        hud(m);
        return { post: POST({ dof: dofTo(hd, 0.0009, 0.01) }), fx: { flash: m >= 16 && m < 16.06 ? 0.5 : 0 }, capY: H * 0.72 };
      }
      // the crash: she bears down on the stall; slow motion as she goes through; cabbages everywhere
      const hit = Math.max(cuts[0] + 0.45, cab - 0.15), m = mm(lt, [[cuts[0], 16.4], [hit, 17.6], [hit + 0.9, 17.85], [D, 18.6]]);
      stage(m, lt, { hi: [2] }); mayorAt({ expr: m > 17.6 ? "shock" : "neutral" });
      crowdAll((q) => (m > 17.6 ? gaspO(lt, q) : { expr: "look" }), lt, V(10.6, 0, 1.4));
      ex[2] = { expr: m > 17.6 ? "laugh" : "grin", armA: [1.25, 0.35], armB: m > 17.6 ? [2.6, 0.2] : [1.3, 0.3] };
      const I = impact(lt, hit), k = ease(clamp(a / (D - cuts[0])));
      aim(cam, V(lerp(7.2, 7.8, k), lerp(0.7, 1.1, k), lerp(4.8, 5.6, k)), V(10.4, 1.0, lerp(0.2, 2.2, k)), 50 + 8 * I.sh); shake(cam, 0.12 * I.sh, lt);
      if (IMP.length) impactFrame(W * 0.6, H * 0.45);
      pop("CRUNCH!", W * 0.5, H * 0.26, hit + 0.1, lt, 200, "#7ac84a", 1.4); speedLines(lt < hit ? 0.6 : 0.2, lt, W * 0.6, H * 0.45);
      hud(m);
      return { post: POST({ ca: 0.25 + I.sh }), fx: { flash: I.flash }, capY: H * 0.72 };
    },

    // 7. Big Bruno finds a paint bomb. Boom! Half the street turns red.
    bomb(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("gold"); Sq.focus(V(1, 0, 5), 10);
      const bm = wordAt(sh, "s6", /^boom/i, 0.45), hf = wordAt(sh, "s6", /^half/i, 0.62);
      const pm = BOMBS[0][0], bx = BOMBS[0][2], bz = BOMBS[0][3];
      const cuts = [bm - 0.06, hf - 0.06], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      if (i === 0) {   // Bruno spots it: the bomb in the foreground, him rolling in, grinning
        const m = mm(lt, [[0, 22.2], [cuts[0], 23.98]]); stage(m, lt, { hi: [1], hide: [2, 3] }); mayorAt(); crowdAll((q) => ({ expr: q % 2 ? "worried" : "look" }), lt, V(bx, 0, bz));
        ex[1] = { expr: lt > cuts[0] * 0.4 ? "grin" : "determined" };
        aim(cam, V(bx + 5.2, 2.0, bz + 3.8), V(bx - 2.2, 0.8, bz - 1.6), 42); hand(cam, 0.008, lt);
        hud(m);
        return { post: POST({ dof: dofTo(V(bx, 0.7, bz), 0.0007, 0.01) }), capY: H * 0.74 };
      }
      if (i === 1) {   // BOOM: impact frame, freeze, slow-motion blast
        const m = mm(lt, [[cuts[0], 23.99], [bm, pm + 0.02], [bm + 0.12, pm + 0.03], [cuts[1], pm + 0.36]]);
        stage(m, lt, { hi: [1] }); mayorAt({ expr: "shock" }); crowdAll((q) => gaspO(lt, q), lt, V(bx, 0, bz));
        ex[1] = { expr: "laugh", armA: [2.6, 0.2], armB: [2.5, 0.2] };
        const I = impact(lt, bm);
        aim(cam, V(bx - 3.6, 1.6, bz + 4.4), V(bx, 0.8, bz), 50 + 10 * I.sh); shake(cam, 0.16 * I.sh, lt);
        if (IMP.length) impactFrame(W * 0.52, H * 0.48);
        pop("BOOM!", W / 2, H * 0.27, bm + 0.06, lt, 260, TEAM[1], 1.2); speedLines(I.sh, lt, W * 0.52, H * 0.48);
        hud(m);
        return { post: POST({ ca: 0.25 + I.sh }), fx: { flash: I.flash, chroma: 0.5 * I.sh }, capY: H * 0.72 };
      }
      // up and over: the red circle where the street used to be grey
      const k = ease(clamp(a / (D - cuts[1]))), m = mm(lt, [[cuts[1], pm + 0.36], [D, pm + 1.4]]);
      stage(m, lt); mayorAt({ expr: "shock" }); crowdAll((q) => (q % 2 ? gaspO(lt, q) : cheerO(lt, q)), lt);
      aim(cam, V(bx + lerp(2.5, 4, k), lerp(6, 16, k), bz - lerp(6, 9, k)), V(bx, 0, bz + lerp(0, 1, k)), 46);
      hud(m);
      return { post: POST(), capY: H * 0.72 };
    },

    // 8. Yellow dashes right into him. Splat! Now Bruno is yellow. Head to toe.
    dash(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("gold"); Sq.focus(V(4, 0, 3), 9);
      const sp = wordAt(sh, "s7", /^splat/i, 0.42), nw = wordAt(sh, "s7", /^now/i, 0.55), hd2 = wordAt(sh, "s7", /^head/i, 0.8);
      const dm = S.DASHES[0][0], cuts = [sp - 0.05, nw - 0.06], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      if (i < 2) {   // Mustard charges in from the side; SPLAT
        const m = mm(lt, [[0, 26.4], [sp, dm + 0.01], [sp + 0.15, dm + 0.03], [cuts[1], dm + 0.4]]);
        stage(m, lt, { hi: [1, 3] }); mayorAt(); crowdAll((q) => (m > dm ? gaspO(lt, q) : { expr: "look" }), lt, V(4, 0, 3));
        ex[3] = { expr: "grin", armA: [1.25, 0.35], armB: [1.3, 0.3] }; if (m < dm) ex[1] = { expr: "neutral" };
        const I = impact(lt, sp), k = ease(clamp(lt / cuts[1]));
        aim(cam, V(lerp(1.4, 1.8, k), lerp(1.0, 1.3, k), lerp(7.2, 6.6, k)), V(4.6, 0.9, 3.2), 46 + 8 * I.sh); shake(cam, 0.14 * I.sh, lt);
        if (m < dm) speedLines(0.7, lt, W * 0.6, H * 0.45, "#fff3c0");
        if (IMP.length) impactFrame(W * 0.55, H * 0.45);
        pop("SPLAT!", W / 2, H * 0.27, sp + 0.06, lt, 240, TEAM[3], 1.3);
        hud(m);
        return { post: POST({ ca: 0.25 + I.sh }), fx: { flash: I.flash, chroma: 0.4 * I.sh }, capY: H * 0.72 };
      }
      // Bruno, stunned and yellow from head to toe; the camera tilts head to toe; everyone laughs
      const m = mm(lt, [[cuts[1], dm + 0.4], [D, dm + 1.25]]); stage(m, lt, { hi: [1], noSpray: true, hide: [3] });
      ex[1] = { expr: "shock", look: [0, 0.4] }; mayorAt({ expr: "laugh" });
      crowdAll((q) => laughO(lt, q), lt, rpos(1, m));
      const hd = riderHead(1, m), feet = R[1].feet(), tilt = ease(sm(hd2 - 0.1, D - 0.1, lt));
      aim(cam, hd.clone().add(V(-0.4, -0.2, 2.3)), hd.clone().lerp(feet.clone().add(V(0, 0.75, 0)), tilt), lerp(38, 46, tilt)); hand(cam, 0.008, lt); whipIn(cam, a, lt, 0.35);
      if (lt > hd2) kit.sparkle(hd.clone().add(V(0, 0.2, 0)), lt, 1, 120);
      return { post: POST({ dof: dofTo(hd, 0.001, 0.012) }), capY: H * 0.78 };
    },

    // 9. Red. Blue. Red. Yellow. Every second, the whole square flips.
    flip(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("gold"); Sq.focus(V(0, 0, 0), 16);
      const L = kit.line("s8"), ws = L ? L.words.map((w) => w.t - sh.t0) : [0, 0.4, 0.8, 1.2, 1.7];
      const ev = wordAt(sh, "s8", /^every/i, 0.45), cuts = [ws[1] - 0.04, ws[2] - 0.04, ws[3] - 0.04, ev - 0.05], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      // one snap per word, each at a moment that colour really led; then a time-lapse through the rest of the match
      const M = [41, 45, 50, 60.5], m = i < 4 ? M[i] + a * 0.6 : mm(lt, [[cuts[3], 54], [D, 64.5]]);
      stage(m, lt, { lite: true }); mayorAt({ expr: "worried", sweat: 1 }); crowdAll((q) => (q % 2 ? cheerO(lt, q) : { expr: "surprised" }), lt);
      const az = i < 4 ? [0.4, 2.0, 3.6, 5.2][i] + a * 0.3 : lerp(0, 1.4, ease(a / (D - cuts[3])));
      aim(cam, V(Math.sin(az) * 7, 27, Math.cos(az) * 7), V(0, 0, 0), 46); if (i < 4) crashIn(cam, a, 10, 0.16); else whipIn(cam, a, lt, 0.4);
      const lead = hud(m, 1); if (i < 4) { const t = [1, 2, 1, 3][i]; kit.draw((g) => { g.save(); g.globalAlpha = 0.28 * (1 - clamp(a / 0.35)); g.fillStyle = TEAM[t]; g.fillRect(0, 0, W, H); g.restore(); }); }
      return { post: POST(), capY: H * 0.72 };
    },

    // 10. And little Pip? Pip has painted one corner.
    pip(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("gold");
      const ph = wordAt(sh, "s9", /^has/i, 0.42), co = wordAt(sh, "s9", /^corner/i, 0.85), m = 61 + lt * 0.8;
      const cuts = [ph - 0.3], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      stage(m, lt, { hi: [4] }); mayorAt({ expr: lt > co ? "laugh" : "look" });
      ex[4] = { expr: "happy", armA: [2.6, 0.2], armB: [1.3, 0.3], bounce: Math.abs(Math.sin(lt * 12)) * 0.03 };
      if (i === 0) {   // close on Pip, tiny, beaming, going round and round
        Sq.focus(V(-10, 0, -10), 6); crowdAll((q) => ({ expr: "look" }), lt, rpos(4, m));
        const hd = riderHead(4, m), f4 = fwdOf(4, m), r4 = V(f4.z, 0, -f4.x); aim(cam, hd.clone().addScaledVector(r4, 2.4).addScaledVector(f4, 1.0).add(V(0, 0.2, 0)), hd.clone().add(V(0, -0.2, 0)), 38); hand(cam, 0.01, lt);
        return { post: POST({ dof: dofTo(hd, 0.0012, 0.012) }), capY: H * 0.74 };
      }
      // pull back, way back: one little green patch in a sea of everyone else's paint; the crowd laughs
      Sq.focus(V(-4, 0, -4), 16); crowdAll((q) => (lt > co - 0.2 ? laughO(lt, q) : { expr: "look" }), lt, rpos(4, m));
      const k = ease(clamp(a / (D - cuts[0])) * 1.4), c = V(-10, 0, -10);
      aim(cam, c.clone().add(V(lerp(2.4, 7, k), lerp(2.0, 17, k), lerp(1.4, 9, k))), c.clone().lerp(V(-7, 0, -7), k), lerp(42, 50, k)); whipIn(cam, a, lt, 0.2);
      hud(m, sm(0.2, 0.6, a));
      return { post: POST(), capY: H * 0.74 };
    },

    // 11. Ten seconds left.
    ten(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("sunset"); Sq.focus(V(0, 0, -6), 16);
      const m = 65 + lt * 0.3; stage(m, lt); mayorAt({ expr: "worried" }); crowdAll((q) => ({ expr: "worried" }), lt);
      const fc = V(0, 11.2, -HALF - 1.4), k = ease(clamp(lt / D));
      aim(cam, fc.clone().add(V(0.3, -lerp(1.6, 0.4, k), lerp(7, 3.4, k))), fc, 40); crashIn(cam, lt, 20, 0.2);
      const beat = Math.exp(-((lt * 1.6) % 1) * 7);
      hud(m);
      return { post: POST({ warm: 0.5 }), fx: { red: 0.18 * beat, vignette: 0.5 + 0.2 * beat }, capY: H * 0.74 };
    },

    // 12. Then Pip grabs a giant brush.
    brush(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("sunset"); Sq.focus(V(-8, 0, -8), 7);
      const gi = wordAt(sh, "s11", /^giant/i, 0.6), m = mm(lt, [[0, 65.3], [gi, 66.0], [D, 66.55]]);
      // the drum springs out wide
      const w = m >= 66 ? back(clamp((m - 66) / 0.35)) : 1;
      ex[4] = m >= 66 ? { expr: "determined", armA: [1.25, 0.35], armB: [1.3, 0.3] } : { expr: "determined", look: [0.5, 0.3] };
      stage(m, lt, { hi: [4], wide: { 4: m >= 66 ? lerp(0.28, 1, w) : 1 } }); mayorAt({ expr: "surprised" }); crowdAll((q) => (m >= 66 ? gaspO(lt, q) : { expr: "look" }), lt, rpos(4, m));
      const hd = riderHead(4, m), k = ease(clamp(lt / D));
      const f4 = fwdOf(4, m), r4 = V(f4.z, 0, -f4.x); aim(cam, hd.clone().addScaledVector(f4, lerp(3.4, 4.6, k)).addScaledVector(r4, 1.2).add(V(0, lerp(0.7, 1.4, k), 0)), hd.clone().add(V(0, -0.3, 0)), 42);
      const z = m >= 66 && m < 66.25; if (m >= 66) { speedLines(1 - clamp((m - 66) / 0.5), lt, W / 2, H * 0.5, "#ffe36a"); pop("SHWING!", W / 2, H * 0.27, gi, lt, 190, "#ffd23f", 1.2); }
      hud(m);
      return { post: POST({ warm: 0.4, dof: dofTo(hd, 0.0009, 0.01) }), fx: { flash: z ? 0.4 : 0 }, capY: H * 0.74 };
    },

    // 13. And three paint bombs in a row.
    chain(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("sunset"); Sq.focus(V(-3, 0, -5), 12);
      const B3 = BOMBS.filter((b) => b[1] === 4), L = kit.line("s12"), th = wordAt(sh, "s12", /^three/i, 0.15), rw = wordAt(sh, "s12", /^row/i, 0.85);
      // the three blasts land on the beat: "three", "bombs", "row"
      const hits = [th, wordAt(sh, "s12", /^bombs/i, 0.5), rw].map((x, q) => Math.max(x, q * 0.4 + 0.1));
      const m = mm(lt, [[0, 67.2], [hits[0], B3[0][0] + 0.02], [hits[0] + 0.15, B3[0][0] + 0.05], [hits[1], B3[1][0] + 0.02], [hits[1] + 0.15, B3[1][0] + 0.05], [hits[2], B3[2][0] + 0.02], [hits[2] + 0.2, B3[2][0] + 0.06], [D, 71.6]]);
      stage(m, lt, { hi: [4], lite: true }); mayorAt({ expr: "shock" }); crowdAll((q) => gaspO(lt, q), lt, rpos(4, m));
      ex[4] = { expr: "grin", armA: [1.25, 0.35], armB: [2.6, 0.2] };
      const q = cutOf(lt, hits.map((h) => h - 0.04)) - 1, I = q >= 0 ? impact(lt, hits[q]) : { sh: 0, flash: 0 };
      const views = [[V(-8.6, 1.3, -3.6), V(-5.4, 0.8, -8.2), 52], [V(2.2, 2.0, -9.4), V(-1.6, 0.6, -5.2), 50], [V(5, 14, 6), V(0.4, 0, -3.8), 46]];
      const [cp, cl, fov] = views[Math.max(0, q)]; aim(cam, cp, cl, fov + 10 * I.sh); shake(cam, 0.14 * I.sh, lt); if (q >= 0) crashIn(cam, lt - hits[q], 12, 0.15);
      if (IMP.length && q >= 0) impactFrame(W * 0.5, H * 0.47);
      if (q >= 0) pop("BOOM!", W / 2 + [-120, 120, 0][q], H * [0.25, 0.3, 0.27][q], hits[q] + 0.06, lt, [190, 230, 280][q], TEAM[4], 0.8);
      speedLines(0.5 * I.sh + 0.2, lt);
      hud(m);
      return { post: POST({ warm: 0.4, ca: 0.25 + I.sh }), fx: { flash: I.flash, chroma: 0.5 * I.sh }, capY: H * 0.72 };
    },

    // 14. Time!
    time(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("sunset"); Sq.focus(V(0, 0, -4), 16);
      const tm = wordAt(sh, "s13", /^time/i, 0.1), m = mm(lt, [[0, 74.6], [tm, 75], [D, 75]]);
      stage(m, lt); mayorAt({ expr: "shock" }); crowdAll((q) => gaspO(lt, q), lt, V(0, 5, -HALF));
      Sq.bell.rotation.z = lt > tm ? Math.sin((lt - tm) * 10) * 0.6 * Math.exp(-(lt - tm) * 1.2) : 0;
      const I = impact(lt, tm), fc = V(0, 13.5, -HALF - 1.4);
      aim(cam, V(0.6, 9.5, -HALF + 6 - clamp(lt / D) * 1.4), fc, 44); shake(cam, 0.1 * I.sh, lt);
      pop("TIME!", W / 2, H * 0.27, tm + 0.04, lt, 270, "#ffffff", 2);
      hud(m);
      return { post: POST({ warm: 0.45 }), fx: { flash: I.flash, gray: lt > tm + 0.05 ? 0.15 : 0 }, capY: H * 0.72 };
    },

    // 15. Green wins. By one tile.
    win(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("sunset"); Sq.focus(V(0, 0, 0), 16);
      const by = wordAt(sh, "s14", /^by/i, 0.5), cuts = [by - 0.08], i = cutOf(lt, cuts), a = sinceCut(lt, cuts);
      stage(S.END, lt, { noSpray: true, hi: [4] });
      for (const t of [1, 2, 3]) ex[t] = { expr: t === 2 ? "sad" : "shock" };
      ex[4] = { expr: "happy", armA: [2.6, 0.2], armB: [2.6, 0.2], bounce: Math.abs(Math.sin(lt * 10)) * 0.08 };
      mayorAt({ expr: "surprised" }); crowdAll((q, p, team) => (team && team !== 4 ? { expr: "sad", armA: [0.3, 0.3], armB: [0.3, 0.3] } : cheerO(lt, q)), lt, rpos(4, S.END));
      if (i === 0) {   // over the whole square: the floor, the counts
        const k = ease(clamp(lt / cuts[0])); aim(cam, V(lerp(1, -1, k), lerp(25, 23, k), lerp(9, 7, k)), V(0, 0, 0), 46);
        hud(S.END, 1); kit.confetti(lt, 0.7);
        return { post: POST({ warm: 0.4 }), capY: H * 0.72 };
      }
      // Pip on the roller, arms up, the one tile that won it glowing under the camera
      const hd = riderHead(4, S.END), k = ease(clamp(a / (D - cuts[0])));
      aim(cam, hd.clone().add(V(lerp(2.2, 1.8, k), lerp(-0.1, 0.2, k), lerp(2.6, 2.0, k))), hd.clone().add(V(0, -0.2, 0)), 40); whipIn(cam, a, lt, 0.4);
      hud(S.END, 1); kit.confetti(lt, 1); kit.sparkle(hd.clone().add(V(0, 0.4, 0)), lt, 1, 150);
      return { post: POST({ warm: 0.4, dof: dofTo(hd, 0.0009, 0.01) }), capY: H * 0.74 };
    },

    // 16. And the mayor? He got all four colors.
    mayor(lt, sh) {
      const cam = use(Sq), D = sh.dur; Sq.setMood("sunset"); Sq.focus(POD, 6);
      const hg = wordAt(sh, "s15", /^he$/i, 0.4), fr = wordAt(sh, "s15", /^four/i, 0.7);
      stage(S.END, lt, { noSpray: true });
      // he turns round slowly: paint in four colours, dripping, a perfectly straight face
      const turned = lt > hg - 0.1;
      mayorAt({ back: !turned, expr: turned ? "neutral" : "smile", armA: [0.3, 0.3], armB: [0.3, 0.3], blink: false,
        splats: turned ? [1, 2, 3, 4].map((t) => ({ c: TEAM[t], k: 0.9, seed: t * 5 + 1 })) : [] }, true);
      crowdAll((q) => (lt > fr + 0.25 ? laughO(lt, q) : { expr: "look" }), lt, POD);
      const hd = head(mayorHi), k = ease(clamp(lt / D));
      aim(cam, hd.clone().add(V(lerp(0.5, 0.2, k), lerp(-0.3, -0.15, k), lerp(-3.0, -2.2, k))), hd.clone().add(V(0, -0.25, 0)), 40);
      if (turned && lt < hg + 0.15) shake(cam, 0.01, lt);
      return { post: POST({ warm: 0.4, dof: dofTo(hd, 0.0012, 0.012) }), capY: H * 0.76 };
    },
  };
  const XF = { families: 0, win: 0.2, mayor: 0.25 };
  for (const key of Object.keys(SH)) { const f = SH[key]; SH[key] = (lt, sh, t) => { Sq.tick(t); const r = f(lt, sh, t); flush(); return r; }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, update: () => Sq.finish(),
    cta: { at: (a, b, wt) => ({ freeText: "MOST FLOOR WINS.", chips: [["PAINT WARS", "#ff4d6d"]], tFree: wt(a, /^whoever/i), genres: [wt(a, /^paint/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
