// CUBE CLASH: eight cartoon cubes, each one a free Pulsebox game, on a round platform over the sea. A giant bar spins
// faster and faster; jump it or get knocked off. Every hop, bonk and splash is real physics (tools/cubesim.mjs, Rapier),
// recorded once and replayed here; the commentary was written from what actually happened in that match (seed 181):
// Orbit Hop survives a monster hit, the bar smashes Block Blast into Pocket Bowl and both go over, Cart Rush gets
// smacked to the very edge (14 cm from falling), hangs on, and wins the final duel against Orbit Hop.
import * as THREE from "three";
import { createCubeClash } from "../../sets/cubeclash.js";
import { createCta } from "../../sets/cta.js";
import { V, clamp, lerp, ease, aim, hand } from "../../sets/kit.js";
import { makeClock } from "./clock.js";

const W = 1080, H = 1920;
const easeOut = (k) => 1 - (1 - k) * (1 - k), easeBack = (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

export async function makeShots(renderer, tl) {
  const S = await createCubeClash(), cta = createCta(), clock = makeClock(tl);
  const cam = S.camera, sim = S.sim, names = sim.names, LOOK = S.LOOK, idx = (n) => names.indexOf(n);
  const line = (id) => tl.lines.find((l) => l.id === id);
  const P = (n, st) => S.posAt(n, st), SM = (n, st, w) => S.smoothAt(n, st, w);
  const mean = (list, st, w = 0.4) => list.reduce((a, n) => a.add(SM(n, st, w)), V(0, 0, 0)).multiplyScalar(1 / list.length);
  const dof = (focus, aperture = 0.0004, maxblur = 0.006) => ({ dof: { focus, aperture, maxblur } });
  // a camera near a cube (or a group): azRel 0 = straight out from the middle of the platform, negative = round towards
  // the side the bar comes from (where the cubes look)
  function near(list, st, { dist = 10, elev = 0.4, azRel = -0.9, lag = 0.35, fov = 36, up = 0.4, lt = 0, amp = 0.04 } = {}) {
    const c = mean(list, st, lag), phi = Math.atan2(c.z, c.x), a = phi + azRel;
    const look = c.clone().add(V(0, up, 0));
    aim(cam, look.clone().add(V(Math.cos(a) * Math.cos(elev) * dist, Math.sin(elev) * dist, Math.sin(a) * Math.cos(elev) * dist)), look, fov); hand(cam, amp, lt);
    return look;
  }
  // a knock-off: framed side-on to the cube's flight, from where it was hit to where it splashed down
  function knock(list, st, { dist = 16, height = 4, lt = 0, fov = 38, lag = 0.15 } = {}) {
    const ph = V(0, 0, 0), ps = V(0, 0, 0), hitT = [];
    list.forEach((n) => { const i = idx(n), o = sim.out[i], sp = sim.splash[i]; hitT.push(o.by ? o.by.t : o.t - 0.8); ph.add(S.poseAt(i, hitT[hitT.length - 1])); ps.add(V(sp.x, sim.arena.water, sp.z)); });
    ph.multiplyScalar(1 / list.length); ps.multiplyScalar(1 / list.length);
    const mid = ph.clone().lerp(ps, 0.45), d = ps.clone().sub(ph).setY(0).normalize(), nrm = V(-d.z, 0, d.x);
    if (mid.clone().add(nrm).length() < mid.clone().sub(nrm).length()) nrm.negate();
    const k = clamp((st - Math.min(...hitT) + 0.3) / 1.1), kk = k * k * (3 - 2 * k);
    const cur = mean(list, st, lag), look = cur.clone().lerp(mid, 0.45 * kk); look.y = Math.max(look.y, -4.5);
    const pos = mid.clone().addScaledVector(nrm, dist).addScaledVector(d, -dist * 0.25); pos.y = height;
    aim(cam, pos, look, fov); hand(cam, 0.04, lt); return look;
  }
  const wide = (az, dist, elev, fov = 34, look = V(0, 0.3, 0)) => { aim(cam, look.clone().add(V(Math.cos(az) * Math.cos(elev) * dist, Math.sin(elev) * dist, Math.sin(az) * Math.cos(elev) * dist)), look, fov); return look; };
  const aliveNames = (st) => S.alive(st).map((i) => names[i]);

  // ------------------------------------------------------------------ the shots: f(lt, s, st) -> { labels, post, ... }
  const SH = {
    lineup(lt, s, st) {   // all eight, from above, turning slowly
      const k = ease(clamp(lt / s.dur)), az = lerp(1.05, 1.3, k); wide(az, lerp(44, 41, k), 0.92, 34, V(-Math.cos(az) * 2.2, 0.4, -Math.sin(az) * 2.2));
      return { labels: names, pick: true };
    },
    arena(lt, s, st) {    // pull out: the platform floating over the sea
      const k = ease(clamp(lt / (s.dur * 0.95))), kk = k * k * (3 - 2 * k);
      wide(lerp(1.3, 2.2, kk), lerp(37, 78, kk), lerp(1.08, 0.22, Math.pow(kk, 0.8)), lerp(34, 38, kk), V(0, lerp(0.4, -1.5, kk), 0));
      return { labels: [] };
    },
    go(lt, s, st) {       // low behind one arm as it starts to turn
      const th = S.barAt(st), a = th - 0.42;
      aim(cam, V(Math.cos(a) * 15.5, 3.2, Math.sin(a) * 15.5), V(Math.cos(th + 0.55) * 4.5, 0.6, Math.sin(th + 0.55) * 4.5), 40); hand(cam, 0.03, lt);
      return { labels: [], post: dof(12, 0.0003) };
    },
    jumps(lt, s, st) {    // chasing the arm round: each cube hops as it comes
      const th = S.barAt(st), a = th - 0.5;
      aim(cam, V(Math.cos(a) * 17, 7.2, Math.sin(a) * 17), V(Math.cos(th + 0.45) * 4, 0.4, Math.sin(th + 0.45) * 4), 40); hand(cam, 0.04, lt);
      return { labels: [] };
    },
    orbit(lt, s, st) {    // Orbit Hop takes a monster hit, and stays on
      near(["Orbit Hop"], st, { dist: 9.5, elev: 0.38, azRel: -1.1, lag: 0.2, lt, fov: 38 });
      return { labels: ["Orbit Hop"], bonk: ["Orbit Hop"] };
    },
    pocket(lt, s, st) {
      near(["Pocket Bowl", "Block Blast"], st, { dist: 12, elev: 0.45, azRel: -0.75, lag: 0.35, lt });
      return { labels: ["Pocket Bowl", "Block Blast"], bonk: ["Pocket Bowl"] };
    },
    smash(lt, s, st) {    // the bar smashes Block Blast straight into Pocket Bowl
      knock(["Pocket Bowl", "Block Blast"], st, { dist: 13, height: 3.6, lt, fov: 38 });
      return { labels: ["Pocket Bowl", "Block Blast"], bonk: ["Block Blast", "Pocket Bowl"] };
    },
    twofer(lt, s, st) {   // both of them over the side and into the sea
      knock(["Pocket Bowl", "Block Blast"], st, { dist: 24, height: 8, lt, fov: 42, lag: 0.3 });
      return { labels: ["Pocket Bowl", "Block Blast"], bonk: ["Block Blast"] };
    },
    neon(lt, s, st) {
      knock(["Neon Drop"], st, { dist: 15, height: 4, lt });
      return { labels: ["Neon Drop"], bonk: ["Neon Drop"] };
    },
    double(lt, s, st) {
      knock(["Hyperlane", "Sky Ace"], st, { dist: 20, height: 5, lt, fov: 40, lag: 0.3 });
      return { labels: ["Hyperlane", "Sky Ace"], bonk: ["Hyperlane", "Sky Ace"] };
    },
    three(lt, s, st) {    // three left, wide, the bar getting faster
      const k = ease(clamp(lt / s.dur)); wide(lerp(0.2, 1.1, k), lerp(30, 27, k), lerp(0.62, 0.55, k), 36); hand(cam, 0.05, lt);
      return { labels: aliveNames(st) };
    },
    edge(lt, s, st) {     // Cart Rush, smacked right to the rim. Low, from outside, the sea below
      const pe = -3.07, E = V(Math.cos(pe) * 8.85, 0.6, Math.sin(pe) * 8.85), out = V(Math.cos(pe), 0, Math.sin(pe)), tan = V(-Math.sin(pe), 0, Math.cos(pe));
      const k = clamp((st - 22.9) / 0.75), kk = k * k * (3 - 2 * k), c = SM("Cart Rush", st, 0.12);
      const look = c.clone().lerp(E.clone().addScaledVector(out, 1.2), 0.5 * kk).add(V(0, lerp(0.6, -0.9, kk), 0));
      const p0 = E.clone().addScaledVector(out, 15).addScaledVector(tan, 6).add(V(0, 8, 0)), p1 = E.clone().addScaledVector(out, 3.4).addScaledVector(tan, -7.2).add(V(0, 1.5, 0));
      aim(cam, p0.lerp(p1, kk), look, lerp(40, 38, kk)); hand(cam, 0.03, lt);
      return { labels: ["Cart Rush"], bonk: ["Cart Rush"], post: kk > 0.5 ? dof(cam.position.distanceTo(c), 0.0005) : {} };
    },
    hollow(lt, s, st) {
      knock(["The Hollow"], st, { dist: 15, height: 4, lt });
      return { labels: ["The Hollow"], bonk: ["The Hollow"] };
    },
    duel(lt, s, st) {     // the final two, round and round
      const k = ease(clamp(lt / s.dur)); wide(lerp(2.2, 3.6, k), lerp(26, 21, k), lerp(0.62, 0.5, k), 36); hand(cam, 0.05, lt);
      return { labels: ["Cart Rush", "Orbit Hop"] };
    },
    final(lt, s, st) {    // Orbit Hop is hit, and goes
      knock(["Orbit Hop"], st, { dist: 14, height: 3.6, lt, fov: 38 });
      return { labels: ["Orbit Hop", "Cart Rush"].filter((n) => n === "Orbit Hop" || P(n, st).distanceTo(P("Orbit Hop", st)) < 7), bonk: ["Orbit Hop"] };
    },
    win(lt, s, st) {      // Cart Rush, champion
      const k = ease(clamp(lt / s.dur)); near(["Cart Rush"], st, { dist: lerp(8, 5.8, k), elev: lerp(0.3, 0.2, k), azRel: lerp(-1.2, -1.45, k), lag: 0.3, lt, fov: 36, up: 0.5 });
      return { labels: ["Cart Rush"], winner: true, confetti: true, post: dof(cam.position.distanceTo(P("Cart Rush", st)), 0.0006) };
    },
    pick(lt, s, st) {
      const k = ease(clamp(lt / s.dur)); wide(lerp(2.4, 2.8, k), 46, 0.75, 36, V(0, -1, 0));
      return { labels: [], results: true };
    },
  };

  // ------------------------------------------------------------------ the film moment at which match time x is shown (first shot that shows it)
  const showAt = (x, onlyIn = null) => { for (const s of tl.shots) { if (onlyIn && !onlyIn.includes(s.id)) continue; const f = clock.M[s.id]; if (!f) continue; if (f(0, s) <= x && f(s.dur, s) >= x) return clock.tWhen(s.id, x); } return null; };
  const OUTS = names.map((n, i) => ({ n, i, t: S.outT[i] })).filter((o) => isFinite(o.t)).map((o) => ({ ...o, ft: showAt(o.t) })).filter((o) => o.ft !== null)
    .map((o) => { const s = tl.shots.find((s) => s.t0 <= o.ft && o.ft < s.t0 + s.dur); return { ...o, end: s ? s.t0 + s.dur : Infinity }; });   // a slam never carries across a cut
  OUTS.forEach((o) => { o.row = OUTS.filter((p) => p.ft < o.ft && o.ft - p.ft < 1.4).length; });
  const BONKS = []; names.forEach((n, i) => S.ev[i].bar.filter((h) => h.imp > 3.2).forEach((h) => { const ft = showAt(h.t); if (ft !== null) BONKS.push({ n, i, t: h.t, ft, imp: h.imp }); }));

  // ------------------------------------------------------------------ the HUD
  const F = (w, s) => `${w} ${s}px 'Inter', sans-serif`;
  function cubeIcon(g, x, y, s, n, out, face = true) {
    g.save(); g.translate(x, y);
    g.fillStyle = out ? "#4a4458" : LOOK[n].hud; rr(g, -s / 2, -s / 2, s, s, s * 0.22); g.fill(); g.lineWidth = s * 0.07; g.strokeStyle = "#160c26"; g.stroke();
    if (face) { g.fillStyle = "#160c26"; g.strokeStyle = "#160c26"; g.lineCap = "round";
      if (out) { g.lineWidth = s * 0.07; for (const sx of [-1, 1]) { const ex = sx * s * 0.18, r = s * 0.08; g.beginPath(); g.moveTo(ex - r, -s * 0.08 - r); g.lineTo(ex + r, -s * 0.08 + r); g.moveTo(ex + r, -s * 0.08 - r); g.lineTo(ex - r, -s * 0.08 + r); g.stroke(); } }
      else for (const sx of [-1, 1]) { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(sx * s * 0.18, -s * 0.08, s * 0.11, s * 0.13, 0, 0, 7); g.fill(); g.fillStyle = "#160c26"; g.beginPath(); g.arc(sx * s * 0.18, -s * 0.06, s * 0.055, 0, 7); g.fill(); }
      g.lineWidth = s * 0.06; g.beginPath(); if (out) g.arc(0, s * 0.26, s * 0.1, Math.PI * 1.1, Math.PI * 1.9); else g.arc(0, s * 0.08, s * 0.12, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
    g.restore();
  }
  function board(g, t, st, o) {   // ALIVE counter + the eight icons + the bar speed
    const al = S.alive(st), x = 36, y = 214, w = W - 72, h = 150;
    g.save(); g.fillStyle = "rgba(22,12,38,.78)"; rr(g, x, y, w, h, 28); g.fill();
    g.textAlign = "left"; g.textBaseline = "middle"; g.font = "400 46px 'Luckiest Guy', sans-serif"; g.fillStyle = "#c6ff3d"; g.fillText(`ALIVE ${al.length}`, x + 26, y + 46);
    const order = names.map((n, i) => i).sort((a, b) => (S.outT[a] <= st) - (S.outT[b] <= st) || (S.outT[b] <= st ? S.outT[b] - S.outT[a] : 0));
    order.forEach((i, k) => { const out = S.outT[i] <= st, cx = x + 64 + k * 118, cy = y + 112 - 6; const pop = out ? clamp((st - S.outT[i]) / 0.25) : 0;
      g.globalAlpha = 1; cubeIcon(g, x + 300 + k * 78, y + 46, 58 * (1 + 0.25 * Math.sin(pop * Math.PI)), names[i], out, true); });
    // bar speed
    const w0 = sim.spin.W0, sp = Math.max(0, S.omegaAt(st)) / w0, bx = x + 26, by = y + 98, bw = w - 52;
    g.fillStyle = "rgba(255,255,255,.14)"; rr(g, bx, by, bw, 30, 15); g.fill();
    const fk = clamp(sp / (sim.spin.WMAX / w0)), gr = g.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, "#c6ff3d"); gr.addColorStop(0.6, "#ffd21f"); gr.addColorStop(1, "#ff2a3d");
    g.fillStyle = gr; rr(g, bx, by, Math.max(30, bw * fk), 30, 15); g.fill();
    g.font = F(900, 22); g.fillStyle = "#160c26"; g.fillText(`BAR SPEED x${sp.toFixed(1)}`, bx + 16, by + 16);
    if (o.slow) { g.textAlign = "right"; g.fillStyle = "#fff"; g.font = F(900, 22); g.fillText("\u25B6\u25B6 SLOW-MO", bx + bw - 16, by + 16); }
    g.restore();
  }
  const pv = new THREE.Vector3();
  function labels(g, t, st, list, o) {   // a name tag over each cube that matters right now
    const size = o.pick ? 28 : 32, bh = size + 22, tags = [];
    list.forEach((n) => {
      const wp = P(n, st).clone(); wp.y += 0.7; pv.copy(wp).project(cam); if (pv.z > 1 || Math.abs(pv.x) > 1.05 || Math.abs(pv.y) > 1.05) return;
      const x = (pv.x * 0.5 + 0.5) * W, y = (-pv.y * 0.5 + 0.5) * H, txt = n.toUpperCase(); g.font = F(900, size); const tw = g.measureText(txt).width;
      const r = Math.max(10, (H / 2) * cam.projectionMatrix.elements[5] * 0.9 / Math.max(1, cam.position.distanceTo(wp)));
      tags.push({ n, x, y, tw, bx: clamp(x - tw / 2 - 18, 16, W - tw - 52), by: y - r - 30 - bh });
    });
    for (let it = 0; it < 14; it++) for (const a of tags) for (const b of tags) { if (a === b) continue;
      if (Math.abs(a.bx - b.bx) < Math.max(a.tw, b.tw) + 44 && Math.abs(a.by - b.by) < bh + 8) { const d = (bh + 8 - Math.abs(a.by - b.by)) / 2 + 1, up = a.by < b.by || (a.by === b.by && a.x < b.x) ? -1 : 1; a.by += up * d; } }
    tags.forEach(({ n, x, y, tw, bx, by }) => {
      const L = LOOK[n], txt = n.toUpperCase(), out = S.outT[idx(n)] <= st; g.font = F(900, size);
      g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(clamp(x, bx + 14, bx + tw + 22), by + bh); g.stroke();
      g.fillStyle = "rgba(22,12,38,.85)"; rr(g, bx, by, tw + 36, bh, bh / 2); g.fill();
      g.fillStyle = out ? "#ff2a3d" : L.hud; rr(g, bx, by, 10, bh, 5); g.fill();
      g.fillStyle = "#fff"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, bx + 20, by + bh / 2 + 1);
      if (o.winner && n === "Cart Rush") { g.fillStyle = "#ffd21f"; g.font = F(900, 26); g.textAlign = "center"; g.fillText("CHAMPION", bx + (tw + 36) / 2, by - 24); }
    });
  }
  function slam(g, t, t0, text, sub, col, row = 0, end = Infinity) {   // a big stamped OUT!, with the cube's name under it
    const k = t - t0; if (k < 0 || k > 1.6 || t >= end) return;
    const a = Math.min(clamp(k / 0.06), clamp((1.6 - k) / 0.3), clamp((end - t) / 0.1)), sc = 1 + 1.6 * Math.pow(clamp(1 - k / 0.14), 2);
    g.save(); g.globalAlpha = a; g.translate(W / 2 + (k < 0.2 ? Math.sin(k * 150) * 8 : 0), 700 + row * 300); g.scale(sc, sc); g.rotate(row ? 0.05 : -0.06);
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.font = "400 180px 'Luckiest Guy', sans-serif";
    g.lineWidth = 26; g.strokeStyle = "#160c26"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0);
    g.font = F(900, 52); g.lineWidth = 12; g.strokeText(sub, 0, 115); g.fillStyle = "#fff"; g.fillText(sub, 0, 115);
    g.restore();
  }
  function bonk(g, t, b, st) {   // a comic-book burst where the bar hits
    const k = t - b.ft; if (k < 0 || k > 0.7) return;
    const wp = P(b.n, Math.min(st, b.t + 0.05)).clone(); wp.y += 0.3; pv.copy(wp).project(cam); if (pv.z > 1) return;
    const x = (pv.x * 0.5 + 0.5) * W, y = (-pv.y * 0.5 + 0.5) * H, s = easeBack(clamp(k / 0.12)) * (b.imp > 9 ? 1.25 : 1), a = clamp((0.7 - k) / 0.2);
    const word = b.imp > 10 ? "POW!" : "BONK!";
    g.save(); g.globalAlpha = a; g.translate(clamp(x + 70, 180, W - 180), clamp(y - 60, 420, H - 500)); g.scale(s, s); g.rotate(-0.12);
    g.beginPath(); for (let i = 0; i < 24; i++) { const r = i % 2 ? 78 : 128, an = (i / 24) * Math.PI * 2; g.lineTo(Math.cos(an) * r * 1.35, Math.sin(an) * r); } g.closePath();
    g.fillStyle = "#ffd21f"; g.fill(); g.lineWidth = 8; g.strokeStyle = "#160c26"; g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "400 78px 'Luckiest Guy', sans-serif"; g.lineJoin = "round"; g.lineWidth = 12; g.strokeText(word, 0, 6); g.fillStyle = "#ff2a3d"; g.fillText(word, 0, 6);
    g.restore();
  }
  function pickBanner(g, t, lt) {
    const k = easeBack(clamp(lt / 0.35)), pulse = 1 + 0.04 * Math.sin(lt * 9);
    g.save(); g.translate(W / 2, 400); g.scale(k * pulse, k * pulse); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.font = "400 150px 'Luckiest Guy', sans-serif"; g.lineWidth = 24; g.strokeStyle = "#160c26"; g.strokeText("PICK ONE", 0, 0); g.fillStyle = "#ffd21f"; g.fillText("PICK ONE", 0, 0);
    g.font = F(900, 40); g.lineWidth = 10; g.strokeText("8 CUBES · 1 SURVIVOR", 0, 104); g.fillStyle = "#fff"; g.fillText("8 CUBES · 1 SURVIVOR", 0, 104);
    g.restore();
  }
  function edgeCard(g, t, lt, k0) {   // how close Cart Rush came
    const k = easeBack(clamp((lt - k0) / 0.35)); if (k <= 0) return;
    g.save(); g.translate(W / 2, 1210); g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "rgba(22,12,38,.85)"; rr(g, -300, -100, 600, 200, 28); g.fill(); g.strokeStyle = "#ffd21f"; g.lineWidth = 5; rr(g, -300, -100, 600, 200, 28); g.stroke();
    g.font = F(900, 30); g.fillStyle = "#ffd21f"; g.fillText("FROM FALLING OFF", 0, -48); g.font = "400 96px 'Luckiest Guy', sans-serif"; g.fillStyle = "#fff"; g.fillText("14 CM", 0, 30);
    g.restore();
  }
  const CONF = Array.from({ length: 140 }, (_, i) => { const r = (k) => (Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1; const a = Math.abs(r(1)), b = Math.abs(r(2)), c = Math.abs(r(3)), d = Math.abs(r(4));
    return { x: a * W, v: 380 + b * 520, d: c * 0.6, w: 10 + d * 14, spin: (b - 0.5) * 14, col: ["#ffd21f", "#ff4fd8", "#4f95ff", "#c6ff3d", "#ffffff", "#ff4b40"][i % 6], sway: (c - 0.5) * 160 }; });
  function confetti(g, lt) { CONF.forEach((c) => { const k = lt - c.d; if (k < 0) return; const y = -40 + k * c.v; if (y > H + 40) return;
    g.save(); g.translate(c.x + Math.sin(k * 2 + c.spin) * c.sway, y); g.rotate(k * c.spin); g.scale(1, Math.cos(k * c.spin * 0.7)); g.fillStyle = c.col; g.fillRect(-c.w / 2, -c.w * 0.3, c.w, c.w * 0.6); g.restore(); }); }
  const ORDER = [S.winner, ...names.map((n, i) => i).filter((i) => i !== S.winner).sort((a, b) => S.outT[b] - S.outT[a])];
  function results(g, t, lt) {
    const k = easeOut(clamp(lt / 0.4)), x = 110, y = 470, w = W - 220, rh = 82;
    g.save(); g.globalAlpha = k; g.translate(0, (1 - k) * 60);
    g.fillStyle = "rgba(22,12,38,.86)"; rr(g, x, y, w, 120 + rh * 8, 34); g.fill();
    g.font = "400 76px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd21f"; g.fillText("FINAL RESULTS", W / 2, y + 66);
    ORDER.forEach((i, r) => { const yy = y + 130 + r * rh + rh / 2, a = clamp((lt - 0.25 - r * 0.07) / 0.25); g.globalAlpha = k * a * (r ? 0.75 : 1);
      if (!r) { g.fillStyle = "rgba(255,210,31,.16)"; rr(g, x + 14, yy - rh / 2 + 4, w - 28, rh - 8, 18); g.fill(); }
      g.font = "700 40px 'Chakra Petch', sans-serif"; g.fillStyle = r ? "rgba(255,255,255,.7)" : "#ffd21f"; g.textAlign = "center"; g.fillText(String(r + 1), x + 58, yy + 2);
      cubeIcon(g, x + 122, yy, 52, names[i], r > 0);
      g.textAlign = "left"; g.font = F(900, 40); g.fillStyle = "#fff"; g.fillText(names[i].toUpperCase(), x + 166, yy + 2);
      g.textAlign = "right"; g.font = "700 34px 'Chakra Petch', sans-serif";
      if (!r) { g.fillStyle = "#ffd21f"; g.fillText("WINNER", x + w - 36, yy + 2); } else { g.fillStyle = "#ff4b40"; g.fillText(`OUT ${(S.outT[i] - sim.spin.T0).toFixed(1)}s`, x + w - 36, yy + 2); }
    });
    g.restore();
  }

  // ------------------------------------------------------------------ the router
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"], ["HORROR", "#ff4a4a"]], t17: a.t, tFree: wt(a, /^free/i), genres: [/racing/i, /puzzles/i, /sports/i, /horror/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }

  const route = (sh, lt, t) => {
    if (sh.id === "cta") {
      const L = sh.L("n91"), popK = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
      const k = ease(clamp(lt / sh.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    }
    const st = clock.st(t), hs = clock.hudSt(t), rate = clock.rate(t);
    S.play(st, t);
    const o = (SH[sh.id] || SH.three)(lt, sh, st);
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    S.shadowAt(V(0, 0, 0), 14);
    const showBoard = !["lineup", "arena", "pick", "win"].includes(sh.id);
    const draw = (g) => {
      if (window.thumb) return;   // a clean frame, for the thumbnail
      if (o.labels.length) labels(g, t, st, o.labels, o);
      if (showBoard) board(g, t, hs, { slow: st > 2.5 && rate > 0 && rate < 0.6 });
      if (o.pick && !window.thumb) pickBanner(g, t, lt);
      (o.bonk || []).forEach((n) => BONKS.filter((b) => b.n === n).forEach((b) => bonk(g, t, b, st)));
      OUTS.forEach((q) => slam(g, t, q.ft, "OUT!", q.n.toUpperCase(), "#ff2a3d", q.row, q.end));
      if (sh.id === "edge" && !window.thumb) edgeCard(g, t, lt, clock.tWhen("edge", 23.8) - sh.t0);
      if (o.confetti) confetti(g, lt);
      if (o.results) results(g, t, lt);
      if (o.winner) { const k = easeBack(clamp((lt - 0.2) / 0.4)); g.save(); g.translate(W / 2, 520); g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        g.font = "400 160px 'Luckiest Guy', sans-serif"; g.lineWidth = 24; g.strokeStyle = "#160c26"; g.strokeText("WINNER!", 0, 0); g.fillStyle = "#ffd21f"; g.fillText("WINNER!", 0, 0); g.restore(); }
    };
    const fx = { vignette: 0.25, ...(o.fx || {}) };
    const lastOut = OUTS.find((q) => t >= q.ft && t < q.ft + 0.2); if (lastOut) fx.flash = clamp(1 - (t - lastOut.ft) / 0.2) * 0.18;
    return { set: S, post: { ...(o.post || {}) }, fx, state: { draw } };
  };
  route.sets = { S, cta };
  return route;
}
