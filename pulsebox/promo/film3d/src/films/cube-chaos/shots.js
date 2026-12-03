// CUBE CHAOS: sixteen cartoon cubes, each one a free Pulsebox game, on a platform of tiles over the sea, with the hazards
// stacking up round by round: the spinning bar, BALL RAIN, the FLOOR falling away, the MEGA BALL, SUDDEN DEATH. Every hop,
// bonk and splash is real physics (tools/chaossim.mjs, Rapier), recorded once and replayed here; the commentary was
// written from what actually happened in that match (seed 160). It opens cold on the craziest second (four cubes gone at
// once), rewinds, and then plays the whole thing.
import * as THREE from "three";
import { createCubeChaos } from "../../sets/cubechaos.js";
import { createCta } from "../../sets/cta.js";
import { V, clamp, lerp, ease, aim, hand } from "../../sets/kit.js";
import { makeClock, SPANS } from "./clock.js";

const W = 1080, H = 1920;
const easeOut = (k) => 1 - (1 - k) * (1 - k), easeBack = (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LG = (s) => `400 ${s}px 'Luckiest Guy', sans-serif`;

export async function makeShots(renderer, tl) {
  const S = await createCubeChaos(), cta = createCta(), clock = makeClock(tl);
  const cam = S.camera, sim = S.sim, A = sim.arena, names = sim.names, LOOK = S.LOOK, idx = (n) => names.indexOf(n);
  const line = (id) => tl.lines.find((l) => l.id === id);
  const P = (n, st) => S.posAt(n, st), SM = (n, st, w) => S.smoothAt(n, st, w);
  const mean = (list, st, w = 0.4) => list.reduce((a, n) => a.add(SM(n, st, w)), V(0, 0, 0)).multiplyScalar(1 / list.length);
  const dof = (focus, aperture = 0.0004, maxblur = 0.006) => ({ dof: { focus, aperture, maxblur } });
  const mega = S.balls.find((b) => b.mega), MEGA = S.balls.indexOf(mega);
  function near(list, st, { dist = 10, elev = 0.4, azRel = -0.9, lag = 0.35, fov = 36, up = 0.4, lt = 0, amp = 0.04 } = {}) {
    const c = mean(list, st, lag), phi = Math.atan2(c.z, c.x), a = phi + azRel;
    const look = c.clone().add(V(0, up, 0));
    aim(cam, look.clone().add(V(Math.cos(a) * Math.cos(elev) * dist, Math.sin(elev) * dist, Math.sin(a) * Math.cos(elev) * dist)), look, fov); hand(cam, amp, lt);
    return look;
  }
  // a knock-off: framed side-on to the cube's flight, from where it was hit to where it splashed down
  function knock(list, st, { dist = 16, height = 4, lt = 0, fov = 38, lag = 0.15, hit = null } = {}) {
    const ph = V(0, 0, 0), ps = V(0, 0, 0), hitT = [];
    list.forEach((n) => { const i = idx(n), o = sim.out[i], sp = sim.splash[i]; const h = hit ?? (o.by ? o.by.t : o.t - 0.8); hitT.push(h); ph.add(S.poseAt(i, h)); ps.add(V(sp.x, A.water, sp.z)); });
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
  const ML = mega.land, mAz = Math.atan2(ML.z, ML.x);

  // ------------------------------------------------------------------ the shots: f(lt, s, st) -> { labels, ... }
  const SH = {
    coldopen(lt, s, st) {   // the mega ball comes down: four cubes gone in one second
      const k = ease(clamp(lt / s.dur)), a = mAz + lerp(-1.05, -0.8, k), look = V(ML.x * 0.85, lerp(3.2, 0.4, k), ML.z * 0.85);
      aim(cam, V(Math.cos(a) * lerp(29, 25, k), lerp(8, 6.5, k), Math.sin(a) * lerp(29, 25, k)), look, 42); hand(cam, 0.05, lt);
      return { labels: ["Tiny Kingdom", "Sea Battle", "Tank Trouble", "Heist Crew"].filter((n) => !(S.outT[idx(n)] < st)), cold: true, board: true };
    },
    rewind(lt, s, st) {     // tape rewinding: a high orbit spinning backwards
      const k = ease(clamp(lt / s.dur)); wide(mAz - 0.8 - k * 4.2, lerp(26, 44, k), lerp(0.5, 0.92, k), 36);
      return { labels: [], rewind: true };
    },
    lineup(lt, s, st) {     // all sixteen, from above
      const k = ease(clamp(lt / s.dur)), az = lerp(1.05, 1.3, k); wide(az, lerp(48, 45, k), 0.95, 34, V(-Math.cos(az) * 2.4, 0.4, -Math.sin(az) * 2.4));
      return { labels: names, pick: true, small: true };
    },
    champ(lt, s, st) {      // Cart Rush, last time's champion
      const k = ease(clamp(lt / s.dur)); near(["Cart Rush"], st, { dist: lerp(7.5, 6, k), elev: 0.32, azRel: 0.55, lag: 0.2, lt, fov: 36, up: 0.6 });
      return { labels: ["Cart Rush"], champ: true, post: dof(cam.position.distanceTo(P("Cart Rush", st)), 0.0006) };
    },
    bar(lt, s, st) {        // ROUND 1: chasing the arm round, everyone hopping
      const th = S.barAt(st), a = th - 0.5;
      aim(cam, V(Math.cos(a) * 18, 7.6, Math.sin(a) * 18), V(Math.cos(th + 0.45) * 4.5, 0.4, Math.sin(th + 0.45) * 4.5), 42); hand(cam, 0.04, lt);
      return { labels: [], banner: ["ROUND 1", "THE BAR", "#ffd21f"], board: true };
    },
    rain(lt, s, st) {       // ROUND 2: beach balls from the sky, targets on the floor
      const k = ease(clamp(lt / s.dur)); wide(lerp(2.3, 2.75, k), lerp(30, 27, k), lerp(0.75, 0.62, k), 38, V(0, lerp(2.2, 0.6, k), 0)); hand(cam, 0.05, lt);
      return { labels: ["Fruit Frenzy"], banner: ["ROUND 2", "BALL RAIN!", "#2ad1ff"], board: true, bonk: ["Fruit Frenzy"] };
    },
    neon(lt, s, st) {
      knock(["Neon Drop"], st, { dist: 15, height: 4.5, lt, fov: 40 });
      return { labels: ["Neon Drop"], board: true, bonk: ["Neon Drop"] };
    },
    shove(lt, s, st) {      // Heist Crew shoves Hyperlane off (and Pocket Bowl gets bonked off too)
      knock(["Hyperlane"], st, { dist: 17, height: 5, lt, fov: 42, lag: 0.25 });
      return { labels: ["Hyperlane", "Heist Crew", "Pocket Bowl"].filter((n) => n !== "Pocket Bowl" || st > 16.9), board: true, bonk: ["Hyperlane", "Pocket Bowl"], replay: st < 16.6 };
    },
    floor(lt, s, st) {      // ROUND 3: tiles flash and fall
      const k = ease(clamp(lt / s.dur)); wide(lerp(3.6, 4.2, k), lerp(27, 24, k), lerp(0.82, 0.7, k), 38); hand(cam, 0.05, lt);
      return { labels: [], banner: ["ROUND 3", "THE FLOOR!", "#ff3b30"], board: true };
    },
    edge(lt, s, st) {       // Fruit Frenzy, half off the rim: 3 cm from falling. Low, from outside, the sea below
      const pe = Math.atan2(EF.z, EF.x), E = V(Math.cos(pe) * (A.R - 0.4), 0.6, Math.sin(pe) * (A.R - 0.4)), out = V(Math.cos(pe), 0, Math.sin(pe)), tan = V(-Math.sin(pe), 0, Math.cos(pe));
      const k = clamp((st - 21.0) / 0.7), kk = k * k * (3 - 2 * k), c = SM("Fruit Frenzy", st, 0.12);
      const look = c.clone().lerp(E.clone().addScaledVector(out, 1.0), 0.45 * kk).add(V(0, lerp(0.6, -0.6, kk), 0));
      const p0 = E.clone().addScaledVector(out, 15).addScaledVector(tan, 6).add(V(0, 8, 0)), p1 = E.clone().addScaledVector(out, 5.2).addScaledVector(tan, 8.6).add(V(0, 1.6, 0));
      aim(cam, p0.lerp(p1, kk), look, lerp(40, 38, kk)); hand(cam, 0.03, lt);
      return { labels: ["Fruit Frenzy"], board: true, bonk: ["Fruit Frenzy"], edgeCard: true, post: kk > 0.5 ? dof(cam.position.distanceTo(c), 0.0005) : {} };
    },
    hole(lt, s, st) {       // The Hollow drops through a hole in the floor
      const h = S.poseAt("The Hollow", 22.9), a = Math.atan2(h.z, h.x), k = ease(clamp(lt / s.dur));
      aim(cam, V(Math.cos(a + 0.5) * 16, lerp(7, 5, k), Math.sin(a + 0.5) * 16), V(h.x, lerp(0.2, -1.6, k), h.z), 40); hand(cam, 0.04, lt);
      return { labels: ["The Hollow", "Orbit Hop"].filter((n) => !(S.splT[idx(n)] < st)), board: true };
    },
    gap(lt, s, st) {        // Cart Rush leaps a gap: side-on to the jump
      const j = JUMP_CART, a0 = S.poseAt("Cart Rush", j - 0.05), a1 = S.poseAt("Cart Rush", j + 0.7), d = a1.clone().sub(a0).setY(0).normalize(), nrm = V(-d.z, 0, d.x), mid = a0.clone().lerp(a1, 0.5);
      if (mid.clone().add(nrm).length() < mid.length()) nrm.negate();
      const c = SM("Cart Rush", st, 0.15); aim(cam, mid.clone().addScaledVector(nrm, 8.5).add(V(0, 2.2, 0)), c.clone().lerp(mid, 0.5).add(V(0, 0.6, 0)), 38); hand(cam, 0.03, lt);
      return { labels: ["Cart Rush"], board: true, post: dof(cam.position.distanceTo(c), 0.0005) };
    },
    megawarn(lt, s, st) {   // ROUND 4: something huge is coming. Ends looking up at it
      const k = ease(clamp(lt / s.dur)), up = clamp((st - 27.6) / 0.8), uu = up * up * (3 - 2 * up);
      const bpos = st >= mega.t0 ? S.ballAt(MEGA, st) : V(ML.x, 24, ML.z), look = V(ML.x * 0.5, 0.5, ML.z * 0.5).lerp(bpos, uu * 0.92);
      wide(mAz + lerp(-1.6, -1.2, k), lerp(28, 22, k), lerp(0.55, 0.05, uu), lerp(38, 46, uu), look.clone().multiplyScalar(1).setY(lerp(0.3, 2, uu)).add(V(0, 0, 0))); aim(cam, cam.position, look, lerp(38, 46, uu)); hand(cam, 0.06, lt);
      return { labels: aliveNames(st).filter(() => uu < 0.2), banner: ["ROUND 4", "MEGA BALL", "#ff3df0"], board: true };
    },
    mutual(lt, s, st) {     // Tiny Kingdom and Sea Battle bump each other off
      knock(["Tiny Kingdom", "Sea Battle"], st, { dist: 15, height: 5, lt, fov: 40, lag: 0.25 });
      return { labels: ["Tiny Kingdom", "Sea Battle"], board: true };
    },
    mega(lt, s, st) {       // the mega ball lands and launches Heist Crew (and Tank Trouble)
      knock(["Heist Crew", "Tank Trouble"], st, { dist: 24, height: 7, lt, fov: 44, lag: 0.3, hit: 29.14 });
      return { labels: ["Heist Crew", "Tank Trouble"], board: true, replay: true };
    },
    champout(lt, s, st) {   // Cart Rush leaps again, then the bar gets him
      if (st < 31.4) near(["Cart Rush"], st, { dist: 12, elev: 0.45, azRel: -0.7, lag: 0.3, lt });
      else knock(["Cart Rush"], st, { dist: 15, height: 4.5, lt, fov: 40 });
      return { labels: ["Cart Rush", "Block Blast"].filter((n) => !(S.splT[idx(n)] < st - 0.3)), board: true, bonk: ["Cart Rush"] };
    },
    duel(lt, s, st) {       // the final two, on what's left of the floor
      const k = ease(clamp(lt / s.dur)); wide(lerp(0.6, 1.5, k), lerp(28, 23, k), lerp(0.7, 0.55, k), 38); hand(cam, 0.05, lt);
      return { labels: ["Fruit Frenzy", "Flop Hoops"], board: true };
    },
    sudden(lt, s, st) {     // SUDDEN DEATH: the bar flat out, the floor dropping fast
      const th = S.barAt(st), a = th - 0.65; aim(cam, V(Math.cos(a) * 17, 6.2, Math.sin(a) * 17), V(0, 0.3, 0), 44); hand(cam, 0.09, lt);
      return { labels: ["Fruit Frenzy", "Flop Hoops"], banner: ["", "SUDDEN DEATH", "#ff2a3d"], board: true, alarm: true };
    },
    final(lt, s, st) {      // Flop Hoops is hit, and goes
      knock(["Flop Hoops"], st, { dist: 15, height: 4, lt, fov: 40 });
      return { labels: ["Flop Hoops", "Fruit Frenzy"].filter((n) => n === "Flop Hoops" || P(n, st).distanceTo(P("Flop Hoops", st)) < 8), board: true, bonk: ["Flop Hoops"] };
    },
    win(lt, s, st) {        // Fruit Frenzy, the new champion
      const k = ease(clamp(lt / s.dur)); near(["Fruit Frenzy"], st, { dist: lerp(8, 5.8, k), elev: lerp(0.3, 0.2, k), azRel: lerp(-1.2, -1.45, k), lag: 0.3, lt, fov: 36, up: 0.5 });
      return { labels: ["Fruit Frenzy"], winner: true, confetti: true, post: dof(cam.position.distanceTo(P("Fruit Frenzy", st)), 0.0006) };
    },
    pick(lt, s, st) {
      const k = ease(clamp(lt / s.dur)); wide(lerp(2.4, 2.8, k), 50, 0.75, 36, V(0, -1, 0));
      return { labels: [], results: true };
    },
  };
  // a few moments the shots need
  let EF = V(0, 0, 0); { let best = 9; for (let k = Math.round(20.9 * 120); k < Math.round(22.4 * 120); k++) { const p = S.poseAt("Fruit Frenzy", k / 120); const e = A.R - Math.hypot(p.x, p.z); if (p.y > 0.3 && e < best) { best = e; EF = p.clone(); } } }
  const JUMP_CART = (S.ev[idx("Cart Rush")].gaps.find((t) => t > 23.6 && t < 24.9)) ?? 24.3;

  // ------------------------------------------------------------------ OUT slams + BONK bursts, each at the film moment its shot shows it
  const OUTS = [];
  names.forEach((n, i) => { const t = S.outT[i]; if (!isFinite(t)) return;
    for (const cold of [true, false]) { const w = clock.showAt(t, cold); if (w && w.t !== null) OUTS.push({ n, i, t, ft: w.t, end: w.s.t1, cold }); } });
  OUTS.sort((a, b) => a.ft - b.ft); OUTS.forEach((o) => { o.row = OUTS.filter((p) => p.ft < o.ft && o.ft - p.ft < 1.5 && p.end === o.end).length % 3; });
  const BONKS = [];
  names.forEach((n, i) => [...S.ev[i].bar.filter((h) => h.imp > 3.2), ...S.ev[i].ball.filter((h) => h.imp > 2.5).map((h) => ({ ...h, ball: true }))].forEach((h) => { const w = clock.showAt(h.t); if (w && w.t !== null) BONKS.push({ n, i, t: h.t, ft: w.t, imp: h.imp, ball: !!h.ball, mega: !!h.mega }); }));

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
  const HAZ = [[2.45, "THE BAR", "#ffd21f"], [10, "BALL RAIN", "#2ad1ff"], [sim.phase.floor, "FLOOR FALLING", "#ff7a1a"], [sim.phase.mega, "MEGA BALL", "#ff3df0"], [sim.phase.sudden, "SUDDEN DEATH", "#ff2a3d"]];
  function board(g, t, st, o) {   // ALIVE counter, the current hazard, sixteen icons in two rows
    const al = S.alive(st), x = 36, y = 200, w = W - 72, h = 214;
    g.save(); g.fillStyle = "rgba(22,12,38,.8)"; rr(g, x, y, w, h, 28); g.fill();
    g.textAlign = "left"; g.textBaseline = "middle"; g.font = LG(50); g.fillStyle = "#c6ff3d"; g.fillText(`ALIVE ${al.length}`, x + 26, y + 46);
    const hz = HAZ.filter((q) => st >= q[0]).pop();
    if (hz) { g.font = F(900, 26); const txt = `⚠ ${hz[1]}`, tw = g.measureText(txt).width, bx = x + w - tw - 60, flash = st >= sim.phase.sudden ? (Math.sin(t * 16) > 0 ? 1 : 0.55) : 1;
      g.globalAlpha = flash; g.fillStyle = hz[2]; rr(g, bx, y + 22, tw + 36, 48, 24); g.fill(); g.globalAlpha = 1; g.fillStyle = "#160c26"; g.fillText(txt, bx + 18, y + 47); }
    if (o.ff) { g.textAlign = "left"; g.font = F(900, 24); g.fillStyle = "#fff"; g.fillText(o.ff, x + 290, y + 47); }
    const order = names.map((n, i) => i).sort((a, b) => (S.outT[a] <= st) - (S.outT[b] <= st) || (S.outT[b] <= st ? S.outT[b] - S.outT[a] : 0));
    order.forEach((i, k) => { const out = S.outT[i] <= st, pop = out ? clamp((st - S.outT[i]) / 0.25) : 0, row = Math.floor(k / 8), col = k % 8;
      cubeIcon(g, x + 70 + col * 124, y + 112 + row * 66, 54 * (1 + 0.3 * Math.sin(pop * Math.PI)), names[i], out, true); });
    g.restore();
  }
  const pv = new THREE.Vector3();
  function labels(g, t, st, list, o) {   // a name tag over each cube that matters right now
    const size = o.small ? 22 : 32, bh = size + (o.small ? 14 : 22), tags = [];
    list.forEach((n) => {
      const wp = P(n, st).clone(); wp.y += 0.7; pv.copy(wp).project(cam); if (pv.z > 1 || Math.abs(pv.x) > 1.05 || Math.abs(pv.y) > 1.05) return;
      const x = (pv.x * 0.5 + 0.5) * W, y = (-pv.y * 0.5 + 0.5) * H, txt = n.toUpperCase(); g.font = F(900, size); const tw = g.measureText(txt).width;
      const r = Math.max(10, (H / 2) * cam.projectionMatrix.elements[5] * 0.9 / Math.max(1, cam.position.distanceTo(wp)));
      tags.push({ n, x, y, tw, bx: clamp(x - tw / 2 - 18, 16, W - tw - 52), by: Math.max(o.board ? 440 : 120, y - r - (o.small ? 18 : 30) - bh) });
    });
    for (let it = 0; it < 20; it++) for (const a of tags) for (const b of tags) { if (a === b) continue;
      if (Math.abs(a.bx - b.bx) < Math.max(a.tw, b.tw) + 44 && Math.abs(a.by - b.by) < bh + 6) { const d = (bh + 6 - Math.abs(a.by - b.by)) / 2 + 1, up = a.by < b.by || (a.by === b.by && a.x < b.x) ? -1 : 1; a.by += up * d; } }
    tags.forEach(({ n, x, y, tw, bx, by }) => {
      const L = LOOK[n], txt = n.toUpperCase(), out = S.outT[idx(n)] <= st; g.font = F(900, size);
      g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y - 8); g.lineTo(clamp(x, bx + 14, bx + tw + 22), by + bh); g.stroke();
      g.fillStyle = "rgba(22,12,38,.85)"; rr(g, bx, by, tw + 36, bh, bh / 2); g.fill();
      g.fillStyle = out ? "#ff2a3d" : L.hud; rr(g, bx, by, 10, bh, 5); g.fill();
      g.fillStyle = "#fff"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, bx + 20, by + bh / 2 + 1);
      const tag = (o.winner && n === "Fruit Frenzy") ? "NEW CHAMPION" : (o.champ && n === "Cart Rush") ? "\u{1F3C6} LAST TIME'S CHAMP" : null;
      if (tag) { g.font = F(900, 28); const w2 = g.measureText(tag).width + 32, cx = clamp(bx + (tw + 36) / 2, w2 / 2 + 16, W - w2 / 2 - 16); g.fillStyle = "#ffd21f"; rr(g, cx - w2 / 2, by - 50, w2, 42, 21); g.fill(); g.fillStyle = "#160c26"; g.textAlign = "center"; g.fillText(tag, cx, by - 28); }
    });
  }
  function slam(g, t, o, dy = 0) {   // a big stamped OUT!, with the cube's name under it
    const k = t - o.ft; if (k < 0 || k > 1.5 || t >= o.end) return;
    const a = Math.min(clamp(k / 0.06), clamp((1.5 - k) / 0.3), clamp((o.end - t) / 0.1)), sc = 1 + 1.6 * Math.pow(clamp(1 - k / 0.14), 2);
    g.save(); g.globalAlpha = a; g.translate(W / 2 + (k < 0.2 ? Math.sin(k * 150) * 8 : 0) + (o.row === 1 ? 120 : o.row === 2 ? -120 : 0), 770 + dy + o.row * 225); g.scale(sc, sc); g.rotate(o.row % 2 ? 0.06 : -0.06);
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.font = LG(150);
    g.lineWidth = 24; g.strokeStyle = "#160c26"; g.strokeText("OUT!", 0, 0); g.fillStyle = "#ff2a3d"; g.fillText("OUT!", 0, 0);
    g.font = F(900, 44); g.lineWidth = 11; g.strokeText(o.n.toUpperCase(), 0, 98); g.fillStyle = "#fff"; g.fillText(o.n.toUpperCase(), 0, 98);
    g.restore();
  }
  function burst(g, t, b, st) {   // a comic-book burst where something hits
    const k = t - b.ft; if (k < 0 || k > 0.7) return;
    const wp = P(b.n, Math.min(st, b.t + 0.05)).clone(); wp.y += 0.3; pv.copy(wp).project(cam); if (pv.z > 1) return;
    const x = (pv.x * 0.5 + 0.5) * W, y = (-pv.y * 0.5 + 0.5) * H, s = easeBack(clamp(k / 0.12)) * (b.imp > 9 ? 1.25 : 1), a = clamp((0.7 - k) / 0.2);
    const word = b.ball ? (b.imp > 8 ? "BOING!" : "BOP!") : b.imp > 10 ? "POW!" : "BONK!";
    g.save(); g.globalAlpha = a; g.translate(clamp(x + 70, 180, W - 180), clamp(y - 60, 460, H - 500)); g.scale(s, s); g.rotate(-0.12);
    g.beginPath(); for (let i = 0; i < 24; i++) { const r = i % 2 ? 78 : 128, an = (i / 24) * Math.PI * 2; g.lineTo(Math.cos(an) * r * 1.35, Math.sin(an) * r); } g.closePath();
    g.fillStyle = b.ball ? "#2ad1ff" : "#ffd21f"; g.fill(); g.lineWidth = 8; g.strokeStyle = "#160c26"; g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = LG(74); g.lineJoin = "round"; g.lineWidth = 12; g.strokeText(word, 0, 6); g.fillStyle = b.ball ? "#ffffff" : "#ff2a3d"; g.fillText(word, 0, 6);
    g.restore();
  }
  function bigText(g, y, text, size, col, k, sub = null, subCol = "#fff") {
    g.save(); g.translate(W / 2, y); g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.font = LG(size); g.lineWidth = size * 0.16; g.strokeStyle = "#160c26"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0);
    if (sub) { g.font = F(900, 40); g.lineWidth = 10; g.strokeText(sub, 0, size * 0.68); g.fillStyle = subCol; g.fillText(sub, 0, size * 0.68); }
    g.restore();
  }
  function banner(g, t, lt, dur, [r, title, col]) {   // ROUND n: a slam-in title with spinning siren lights
    const k = lt < 0.3 ? easeBack(clamp(lt / 0.3)) : 1, out = clamp((dur - lt) / 0.25), y = 560;
    if (out <= 0) return;
    g.save(); g.globalAlpha = out;
    for (const s of [-1, 1]) { const cx = W / 2 + s * 430, cy = y - 10, a = t * 9 * s; g.save(); g.translate(cx, cy);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, 120); gr.addColorStop(0, "rgba(255,60,60,.85)"); gr.addColorStop(1, "rgba(255,60,60,0)");
      g.rotate(a); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 130, -0.5, 0.5); g.closePath(); g.fill(); g.restore();
      g.fillStyle = "#ff2a3d"; g.strokeStyle = "#160c26"; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, 26, 0, 7); g.fill(); g.stroke(); }
    if (r) bigText(g, y - 80, r, 64, "#ffffff", k);
    bigText(g, y + 10, title, title.length > 10 ? 104 : 124, col, k * (1 + 0.03 * Math.sin(lt * 10)));
    g.restore();
  }
  function pickBanner(g, t, lt) {
    const k = easeBack(clamp(lt / 0.35)), pulse = 1 + 0.04 * Math.sin(lt * 9);
    bigText(g, 330, "PICK ONE", 150, "#ffd21f", k * pulse, "16 CUBES · 1 SURVIVOR");
  }
  function edgeCard(g, t, k0) {   // how close Fruit Frenzy came
    const k = easeBack(clamp((t - k0) / 0.35)); if (k <= 0) return;
    g.save(); g.translate(W / 2, 1215); g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "rgba(22,12,38,.85)"; rr(g, -300, -100, 600, 200, 28); g.fill(); g.strokeStyle = "#ffd21f"; g.lineWidth = 5; rr(g, -300, -100, 600, 200, 28); g.stroke();
    g.font = F(900, 30); g.fillStyle = "#ffd21f"; g.fillText("FROM FALLING OFF", 0, -48); g.font = LG(96); g.fillStyle = "#fff"; g.fillText("3 CM", 0, 30);
    g.restore();
  }
  function replayTag(g, t) { g.save(); g.font = F(900, 30); g.textAlign = "left"; g.textBaseline = "middle"; const on = Math.sin(t * 8) > -0.3;
    g.fillStyle = "rgba(22,12,38,.8)"; rr(g, 46, 440, 232, 56, 16); g.fill(); g.fillStyle = on ? "#ff2a3d" : "#7a1020"; g.beginPath(); g.arc(78, 468, 11, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillText("REPLAY", 100, 469); g.restore(); }
  function vhs(g, t, lt, dur) {   // the rewind: scanlines, tracking noise, a big ◀◀
    g.save();
    g.fillStyle = "rgba(0,0,0,.18)"; for (let y = 0; y < H; y += 6) g.fillRect(0, y, W, 2);
    for (let k = 0; k < 3; k++) { const y = ((t * 900 + k * 640) % (H + 200)) - 100, h = 30 + k * 18; g.fillStyle = `rgba(255,255,255,${0.12 + 0.06 * k})`; g.fillRect(0, y, W, h);
      for (let x = 0; x < W; x += 24) { if (Math.sin(x * 12.9 + t * 77 + k) > 0.3) { g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x, y + ((x * 7) % h), 18, 3); } } }
    g.font = LG(96); g.textAlign = "left"; g.textBaseline = "middle"; g.lineWidth = 14; g.strokeStyle = "#160c26";
    if (Math.sin(lt * 12) > -0.4) { g.strokeText("◀◀ REWIND", 70, 280); g.fillStyle = "#fff"; g.fillText("◀◀ REWIND", 70, 280); }
    g.restore();
  }
  function coldCard(g, t, t4) {   // "4 IN 1 SECOND"
    const k = easeBack(clamp((t - t4) / 0.3)); if (k <= 0) return;
    bigText(g, 1210, "4 OUT", 140, "#ffd21f", k, "IN 1 SECOND", "#fff");
  }
  const CONF = Array.from({ length: 140 }, (_, i) => { const r = (k) => (Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1; const a = Math.abs(r(1)), b = Math.abs(r(2)), c = Math.abs(r(3)), d = Math.abs(r(4));
    return { x: a * W, v: 380 + b * 520, d: c * 0.6, w: 10 + d * 14, spin: (b - 0.5) * 14, col: ["#ffd21f", "#ff4fd8", "#4f95ff", "#c6ff3d", "#ffffff", "#ff4b40"][i % 6], sway: (c - 0.5) * 160 }; });
  function confetti(g, lt) { CONF.forEach((c) => { const k = lt - c.d; if (k < 0) return; const y = -40 + k * c.v; if (y > H + 40) return;
    g.save(); g.translate(c.x + Math.sin(k * 2 + c.spin) * c.sway, y); g.rotate(k * c.spin); g.scale(1, Math.cos(k * c.spin * 0.7)); g.fillStyle = c.col; g.fillRect(-c.w / 2, -c.w * 0.3, c.w, c.w * 0.6); g.restore(); }); }
  const ORDER = [S.winner, ...names.map((n, i) => i).filter((i) => i !== S.winner).sort((a, b) => S.outT[b] - S.outT[a])];
  function results(g, t, lt) {   // two columns of eight
    const k = easeOut(clamp(lt / 0.4)), x = 40, y = 440, w = W - 80, rh = 76, cw = (w - 30) / 2;
    g.save(); g.globalAlpha = k; g.translate(0, (1 - k) * 60);
    g.fillStyle = "rgba(22,12,38,.88)"; rr(g, x, y, w, 120 + rh * 8 + 20, 34); g.fill();
    g.font = LG(72); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd21f"; g.fillText("FINAL RESULTS", W / 2, y + 64);
    ORDER.forEach((i, r) => { const c = Math.floor(r / 8), row = r % 8, xx = x + 15 + c * (cw + 0), yy = y + 130 + row * rh + rh / 2, a = clamp((lt - 0.25 - r * 0.05) / 0.25); g.globalAlpha = k * a * (r ? 0.8 : 1);
      if (!r) { g.fillStyle = "rgba(255,210,31,.18)"; rr(g, xx + 4, yy - rh / 2 + 4, cw - 8, rh - 8, 16); g.fill(); }
      g.font = "700 32px 'Chakra Petch', sans-serif"; g.fillStyle = r ? "rgba(255,255,255,.7)" : "#ffd21f"; g.textAlign = "center"; g.fillText(String(r + 1), xx + 30, yy + 2);
      cubeIcon(g, xx + 82, yy, 44, names[i], r > 0);
      g.textAlign = "left"; g.font = F(900, names[i].length > 11 ? 26 : 29); g.fillStyle = "#fff"; g.fillText(names[i].toUpperCase(), xx + 116, yy - (r ? 9 : 0) + 2);
      if (r) { g.font = "700 22px 'Chakra Petch', sans-serif"; g.fillStyle = "#ff6b5e"; const o = sim.out[i]; g.fillText(`OUT ${(S.outT[i] - 2.5).toFixed(1)}s · ${{ bar: "BAR", ball: "BEACH BALL", mega: "MEGA BALL", hole: "FELL THROUGH", cube: "SHOVED", edge: "SLID OFF" }[o.cause]}`, xx + 116, yy + 20); }
      else { g.font = "700 24px 'Chakra Petch', sans-serif"; g.fillStyle = "#ffd21f"; g.fillText("WINNER", xx + 116, yy + 30); }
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
  const cold = tl.shots.find((s) => s.id === "coldopen"), t4 = OUTS.filter((o) => o.cold).map((o) => o.ft).sort((a, b) => a - b)[3] ?? 1e9;
  const edgeT = clock.tWhen("edge", 21.6) ?? 1e9;
  const shk = new THREE.Vector3();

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
    const o = (SH[sh.id] || SH.duel)(lt, sh, st);
    const shake = S.shakeNow() * (rate > 0 ? 1 : 0) + (o.alarm ? 0.04 : 0);
    if (shake > 0) { shk.set(Math.sin(t * 91), Math.sin(t * 77 + 1), Math.sin(t * 83 + 2)).multiplyScalar(shake); cam.position.add(shk); }
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    S.shadowAt(V(0, 0, 0), 15);
    const ff = rate > 1.7 ? `▶▶ x${Math.round(rate)}` : rate > 0 && rate < 0.6 ? "▶▶ SLOW-MO" : null;
    const draw = (g) => {
      if (window.thumb) return;   // a clean frame, for the thumbnail
      if (o.rewind) { vhs(g, t, lt, sh.dur); return; }
      if (o.labels.length) labels(g, t, st, o.labels, o);
      if (o.board) board(g, t, o.cold ? st : hs, { ff: o.cold ? null : ff });
      if (o.pick) pickBanner(g, t, lt);
      if (o.replay) replayTag(g, t);
      if (o.banner) banner(g, t, lt, Math.min(sh.dur, 1.9), o.banner);
      (o.bonk || []).forEach((n) => BONKS.filter((b) => b.n === n).forEach((b) => burst(g, t, b, st)));
      OUTS.forEach((q) => slam(g, t, q, o.banner && lt < 2.2 ? 150 : 0));
      if (o.cold) coldCard(g, t, t4);
      if (o.edgeCard) edgeCard(g, t, edgeT);
      if (o.alarm) { g.save(); g.globalAlpha = 0.22 + 0.18 * Math.sin(t * 14); const gr = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75); gr.addColorStop(0, "rgba(255,0,0,0)"); gr.addColorStop(1, "rgba(255,20,40,1)"); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); }
      if (o.confetti) confetti(g, lt);
      if (o.results) results(g, t, lt);
      if (o.winner) bigText(g, 520, "WINNER!", 160, "#ffd21f", easeBack(clamp((lt - 0.2) / 0.4)));
    };
    const fx = { vignette: 0.25, ...(o.rewind ? { chroma: 0.55 + 0.3 * Math.sin(t * 20) } : {}) };
    const lastOut = OUTS.find((q) => t >= q.ft && t < q.ft + 0.2); if (lastOut) fx.flash = clamp(1 - (t - lastOut.ft) / 0.2) * 0.18;
    if (o.rewind && lt < 0.12) fx.flash = (1 - lt / 0.12) * 0.6;
    return { set: S, post: { ...(o.post || {}) }, fx, state: { draw } };
  };
  route.sets = { S, cta };
  return route;
}
