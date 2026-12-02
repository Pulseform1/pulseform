// MARBLE RACE: eight glass marbles, each named after a free Pulsebox game, race down a wall-sized marble run in a
// workshop. Every bounce is real physics (tools/marblesim.mjs, Rapier), recorded once and replayed here; the commentary
// was written from what actually happened in that race (seed 119): Hyperlane leads into plinko and drops into a red
// OUT slot, The Hollow runs dead last for eleven seconds, comes straight down the wall of the plinko board into second,
// and wins on the line by six thousandths of a second.
import * as THREE from "three";
import { createMarbleSet } from "../../sets/marbles.js";
import { FUN, PL, slotX } from "../../sets/marbletrack.js";
import { createCta } from "../../sets/cta.js";
import { V, clamp, lerp, ease, aim, hand } from "../../sets/kit.js";
import { makeClock, FREEZE } from "./clock.js";

const W = 1080, H = 1920;
const easeOut = (k) => 1 - (1 - k) * (1 - k), easeBack = (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const LV = (a, b, k) => a.clone().lerp(b, k);
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

export async function makeShots(renderer, tl) {
  const M = await createMarbleSet(renderer), cta = createCta(), clock = makeClock(tl);
  const cam = M.camera, sim = M.sim, names = sim.names, LOOK = M.LOOK;
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const P = (n, st) => M.posAt(n, st), S = (n, st, w) => M.smoothAt(n, st, w);
  const mean = (list, st, w = 0.4) => list.reduce((a, n) => a.add(S(n, st, w)), V(0, 0, 0)).multiplyScalar(1 / list.length);
  const leaders = (st, k = 3) => M.standings(st).filter((r) => !r.out).slice(0, k).map((r) => r.name);
  const dof = (focus, aperture = 0.00035, maxblur = 0.009) => ({ dof: { focus, aperture, maxblur } });

  // ------------------------------------------------------------------ the shots (each returns a camera + what to show)
  // every shot: f(lt, s, st) -> { labels: [names], post, fx }
  const SH = {
    lineup(lt, s, st) {   // the eight, behind the gate. A slow push along them.
      const k = ease(clamp(lt / s.dur));
      const look = V(0.2, 233.4, -29.2); aim(cam, V(lerp(1.5, 0.8, k), lerp(266, 262, k), lerp(-13, -15.5, k)), look, lerp(36, 33, k)); hand(cam, 0.03, lt);
      return { labels: names, pick: true, post: dof(cam.position.distanceTo(look), 0.0006, 0.01) };
    },
    tower(lt, s, st) {    // crane back from the gate until the whole wall is in frame
      const k = ease(clamp(lt / (s.dur * 0.92)));
      const p0 = V(0.8, 262, -15.5), l0 = V(0.2, 233.4, -29.2), p1 = V(-8, 140, 560), l1 = V(-8, 138, -20);
      const kk = k * k * (3 - 2 * k), p = LV(p0, p1, Math.pow(kk, 1.6)), l = LV(l0, l1, Math.pow(kk, 0.8));
      aim(cam, p, l, lerp(36, 30, kk)); return { labels: [], post: k < 0.3 ? dof(p.distanceTo(l), 0.0004 * (1 - k / 0.3), 0.008) : {} };
    },
    go(lt, s, st) {       // the gate drops; low and close, the pack spills out toward us
      const tO = wordT("r1", /off/i) - s.t0, k = ease(clamp((lt - tO) / (s.dur - tO)));
      const look = LV(V(0, 233.5, -27.5), mean(leaders(st, 4), st, 0.35), clamp(k * 1.3));
      aim(cam, V(lerp(2, 14, k), lerp(258, 252, k), lerp(-19, 10, k)), look, 38); hand(cam, 0.04, lt);
      return { labels: [], fx: { flash: clamp(1 - Math.abs(lt - tO) / 0.12) * 0.25 }, post: dof(cam.position.distanceTo(look)) };
    },
    zig(lt, s, st) {      // down the zigzag, the leaders in frame
      const c = mean(leaders(st, 3), st, 0.55);
      aim(cam, c.clone().add(V(0, 30, 58)), c.clone().add(V(0, -1, 0)), 34); hand(cam, 0.05, lt);
      return { labels: ["Block Blast", "Hyperlane"].filter((n) => leaders(st, 2).includes(n)), post: dof(70) };
    },
    last(lt, s, st) {     // The Hollow, alone at the back
      const c = S("The Hollow", st, 0.45), ahead = S("The Hollow", st + 0.25, 0.1).sub(c).setY(0);
      const look = c.clone().addScaledVector(ahead, 0.6);
      aim(cam, c.clone().add(V(-ahead.x * 0.35, 15, 24)), look, 34); hand(cam, 0.04, lt);
      return { labels: ["The Hollow"], last: true, post: dof(cam.position.distanceTo(c)) };
    },
    vortex(lt, s, st) {   // above the funnel: the pack goes round and round
      const k = ease(clamp(lt / s.dur)), a = lerp(-0.3, 0.3, k), c = FUN.c;
      const look = LV(c.clone().add(V(0, -3, 0)), mean(leaders(st, 4), st, 0.6), 0.6);
      aim(cam, look.clone().add(V(Math.sin(a) * 26, 28, Math.cos(a) * 26)), look, 36); hand(cam, 0.05, lt);
      return { labels: [], post: dof(cam.position.distanceTo(look), 0.0003) };
    },
    spin(lt, s, st) {     // closer: The Hollow, still circling after the others have gone
      const k = ease(clamp(lt / s.dur)), h = S("The Hollow", st, 0.12), c = FUN.c, a = lerp(0.35, -0.15, k);
      const look = LV(c.clone().add(V(0, -4, 0)), S("The Hollow", st, 0.5), 0.8);
      aim(cam, c.clone().add(V(Math.sin(a) * 30, lerp(26, 20, k), Math.cos(a) * 30)), look, 36); hand(cam, 0.04, lt);
      return { labels: ["The Hollow"], post: dof(cam.position.distanceTo(h), 0.0005) };
    },
    plinko(lt, s, st) {   // the plinko board, straight on; the red OUT slots at the bottom
      const k = ease(clamp(lt / s.dur)), hy = S("Hyperlane", st, 0.25);
      const look = V(lerp(0, hy.x * 0.4, k), lerp(140, 130, k), 0);
      aim(cam, look.clone().add(V(0, 3, lerp(96, 84, k))), look, 30); hand(cam, 0.05, lt);
      return { labels: ["Hyperlane"], post: dof(cam.position.distanceTo(hy), 0.0003) };
    },
    out1(lt, s, st) {     // tight on the right-hand OUT slot: Hyperlane drops in
      const x = slotX(PL.out[1]), hy = S("Hyperlane", st, 0.06), k = ease(clamp((st - 10.97) / 0.26));
      const look = LV(V(x, 119, 1), V(x + 1, 101.5, 12), k); aim(cam, LV(V(x - 2.5, 122, 40), V(x + 0.5, 126, 36), k), look, 32); hand(cam, 0.03, lt);
      return { labels: ["Hyperlane"], post: dof(cam.position.distanceTo(hy), 0.0005) };
    },
    out2(lt, s, st) {     // the bottom of the board: Block Blast, then Sky Ace, into the left slot
      const k = ease(clamp(lt / s.dur)), x = slotX(PL.out[0]);
      const look = V(lerp(x + 4, x, k), 121, 0); aim(cam, V(lerp(x + 6, x + 2, k), 125, 60), look, 32); hand(cam, 0.03, lt);
      return { labels: ["Block Blast", "Sky Ace"].filter((n) => P(n, st).y > 96), post: dof(60, 0.0003) };
    },
    wall(lt, s, st) {     // replay: The Hollow skims straight down the right wall of the board
      const h = S("The Hollow", st + 0.05, 0.12), look = V(lerp(h.x, 6, 0.15), h.y - 1, 0);
      aim(cam, V(look.x - 2, look.y + 4, 52), look, 38); hand(cam, 0.03, lt);
      return { labels: ["The Hollow"], replay: true, post: dof(cam.position.distanceTo(h), 0.0005) };
    },
    helix(lt, s, st) {    // the helix: Orbit Hop in front, The Hollow right behind
      const c = mean(["Orbit Hop", "The Hollow"], st, 0.6), k = ease(clamp(lt / s.dur));
      const look = V(22, c.y - 2, -12); aim(cam, V(lerp(34, 14, k), c.y + 14, 64), look, 34); hand(cam, 0.05, lt);
      return { labels: ["Orbit Hop", "The Hollow"], post: dof(cam.position.distanceTo(V(22, c.y, 0)), 0.0003) };
    },
    jump(lt, s, st) {     // side-on to the jump: they fly across the gap
      const k = ease(clamp(lt / s.dur)), look = V(lerp(-11, -13, k), 63, -24);
      aim(cam, V(lerp(-10, -13, k), 70, 52), look, 40); hand(cam, 0.03, lt);
      return { labels: ["Orbit Hop", "The Hollow", "Pocket Bowl"].filter((n) => { const p = P(n, st); return p.x < 6 && p.x > -30 && p.y < 72; }), post: dof(74, 0.0002) };
    },
    final(lt, s, st) {    // the run-in: ahead of them, looking back up the straight
      const c = mean(["Orbit Hop", "The Hollow"], st, 0.35), k = ease(clamp(lt / s.dur));
      const look = c.clone().add(V(0, 0, lerp(2, 6, k)));
      aim(cam, c.clone().add(V(lerp(20, 14, k), lerp(13, 9, k), lerp(32, 26, k))), look, lerp(36, 32, k)); hand(cam, 0.05, lt);
      return { labels: ["Orbit Hop", "The Hollow", "Pocket Bowl"].filter((n) => P(n, st).z > c.z - 14), post: dof(cam.position.distanceTo(c), 0.0004) };
    },
    photo(lt, s, st) {    // on the line, side-on, slowing to a freeze
      M.finish.visible = false; const look = V(-54.2, 50, 60); aim(cam, V(-53.6, 54.5, 76), look, lerp(24, 20, ease(clamp(lt / s.dur))));
      const frz = st >= FREEZE - 1e-4, tF = clock.tWhen("photo", FREEZE - 1e-4) - s.t0;
      return { labels: frz ? ["The Hollow", "Orbit Hop"] : [], freeze: frz, fx: { flash: frz ? clamp(1 - (lt - tF) / 0.25) * 0.9 : 0 }, post: dof(cam.position.distanceTo(look), 0.0006) };
    },
    replay(lt, s, st) {   // the photo: from straight above the line, frozen
      const k = ease(clamp(lt / s.dur)), look = V(-54.3, 50, 60);
      M.finish.visible = false; aim(cam, V(-54.3, lerp(78, 70, k), 60.4), look, 26); cam.up.set(0, 0, -1); cam.lookAt(look);
      return { labels: [], freeze: true, photoLine: true, margin: true, post: {} };
    },
    win(lt, s, st) {      // The Hollow, the winner
      const h = S("The Hollow", st, 0.35), k = ease(clamp(lt / s.dur));
      aim(cam, h.clone().add(V(lerp(14, 9, k), lerp(7, 4.5, k), lerp(-10, -7, k))), h.clone().add(V(0, 0.5, 0)), 32); hand(cam, 0.03, lt);
      return { labels: ["The Hollow"], winner: true, confetti: true, post: dof(cam.position.distanceTo(h), 0.0008) };
    },
    pick(lt, s, st) {     // the whole wall again, softly drifting, under the results
      const k = ease(clamp(lt / s.dur)); aim(cam, V(lerp(-20, 4, k), 140, 560), V(-8, 138, -20), 30);
      return { labels: [], results: true, post: {} };
    },
  };

  // ------------------------------------------------------------------ the HUD
  const hudFont = (w, s) => `${w} ${s}px 'Inter', sans-serif`;
  function marbleDot(g, x, y, r, col) {
    const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); gr.addColorStop(0, "#fff"); gr.addColorStop(0.25, col); gr.addColorStop(1, "rgba(0,0,0,.85)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // smooth rank: averaged over a little race time, so rows slide past each other instead of jumping
  function steady(st) {   // standings, with racing marbles ordered by their progress averaged over 0.35 s of race time
    const rows = M.standings(st), avg = (i) => { let a = 0; for (let j = 0; j < 8; j++) { const k = Math.max(0, Math.round((st - j * 0.05) * sim.fps)); a += sim.frames[Math.min(k, sim.frames.length - 1)][i][9]; } return a / 8; };
    const racing = rows.filter((r) => r.fin === null && !r.out).sort((a, b) => avg(b.i) - avg(a.i));
    return [...rows.filter((r) => r.fin !== null), ...racing, ...rows.filter((r) => r.out)];
  }
  function board(g, t, st, o) {
    const rows = steady(st), x = 36, y = 236, rh = 50, w = 404;
    g.save(); g.globalAlpha = o.alpha ?? 1;
    g.fillStyle = "rgba(8,10,16,.72)"; rr(g, x, y, w, 64 + rh * 8, 22); g.fill();
    g.fillStyle = "#ff2a3d"; rr(g, x + 18, y + 18, 78, 30, 8); g.fill();
    g.font = hudFont(900, 20); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.replay ? "REPLAY" : "LIVE", x + 57, y + 34);
    g.textAlign = "left"; g.font = "700 26px 'Chakra Petch', sans-serif"; g.fillStyle = "rgba(255,255,255,.85)";
    const shown = Math.max(0, st - sim.gateT); g.fillText(`${Math.floor(shown / 60)}:${shown % 60 < 10 ? "0" : ""}${(shown % 60).toFixed(2)}`, x + 112, y + 35);
    if (o.slow) { g.textAlign = "right"; g.fillStyle = "#ffd23d"; g.font = hudFont(900, 20); g.fillText("SLOW-MO", x + w - 18, y + 35); }
    rows.forEach((r) => {
      const yy = y + 64 + rows.indexOf(r) * rh + rh / 2, L = LOOK[r.name], focus = (o.labels || []).includes(r.name);
      if (focus) { g.fillStyle = "rgba(255,255,255,.14)"; rr(g, x + 8, yy - rh / 2 + 3, w - 16, rh - 6, 12); g.fill(); }
      g.globalAlpha = (o.alpha ?? 1) * (r.out ? 0.55 : 1);
      g.font = "700 26px 'Chakra Petch', sans-serif"; g.fillStyle = "rgba(255,255,255,.6)"; g.textAlign = "center"; g.fillText(r.out ? "-" : String(rows.indexOf(r) + 1), x + 32, yy + 1);
      marbleDot(g, x + 70, yy, 14, L.hud);
      g.textAlign = "left"; g.font = hudFont(800, 27); g.fillStyle = "#fff"; g.fillText(r.name.toUpperCase(), x + 96, yy + 1);
      if (r.out) { g.fillStyle = "#ff2a3d"; rr(g, x + w - 82, yy - 15, 64, 30, 8); g.fill(); g.fillStyle = "#fff"; g.font = hudFont(900, 19); g.textAlign = "center"; g.fillText("OUT", x + w - 50, yy + 1); }
      else if (r.fin !== null) { g.fillStyle = rows.indexOf(r) === 0 ? "#ffd23d" : "rgba(255,255,255,.75)"; g.font = "700 22px 'Chakra Petch', sans-serif"; g.textAlign = "right";
        g.fillText(rows.indexOf(r) === 0 ? "WIN" : `+${(r.fin - rows[0].fin).toFixed(3)}`, x + w - 18, yy + 1); }
      g.globalAlpha = o.alpha ?? 1;
    });
    g.restore();
  }
  const pv = new THREE.Vector3();
  function labels(g, t, st, list, o) {   // a name tag over each marble that matters right now
    const size = o.pick ? 30 : 32, bh = size + 22, tags = [];
    list.forEach((n) => {
      const wp = P(n, st); pv.copy(wp).project(cam); if (pv.z > 1 || Math.abs(pv.x) > 1.05 || Math.abs(pv.y) > 1.05) return;
      const x = (pv.x * 0.5 + 0.5) * W, y = (-pv.y * 0.5 + 0.5) * H, txt = n.toUpperCase(); g.font = hudFont(900, size); const tw = g.measureText(txt).width;
      const below = o.pick && wp.z > -29, r = Math.max(14, (H / 2) * cam.projectionMatrix.elements[5] / Math.max(1, cam.position.distanceTo(wp)));
      tags.push({ n, x, y, tw, below, bx: clamp(x - tw / 2 - 18, 16, W - tw - 52), by: below ? y + r + 34 : y - r - 34 - bh });
    });
    for (let it = 0; it < 12; it++) for (const a of tags) for (const b of tags) { if (a === b) continue;
      if (Math.abs(a.bx - b.bx) < Math.max(a.tw, b.tw) + 44 && Math.abs(a.by - b.by) < bh + 8) { const d = (bh + 8 - Math.abs(a.by - b.by)) / 2 + 1, up = a.by < b.by || (a.by === b.by && a.x < b.x) ? -1 : 1; a.by += up * d; } }
    tags.forEach(({ n, x, y, tw, below, bx, by }) => {
      const L = LOOK[n], txt = n.toUpperCase(); g.font = hudFont(900, size);
      g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + (below ? 14 : -14)); g.lineTo(clamp(x, bx + 14, bx + tw + 22), below ? by : by + bh); g.stroke();
      g.fillStyle = "rgba(8,10,16,.8)"; rr(g, bx, by, tw + 36, size + 22, (size + 22) / 2); g.fill();
      g.fillStyle = L.hud; rr(g, bx, by, 10, size + 22, 5); g.fill();
      g.fillStyle = "#fff"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(txt, bx + 20, by + (size + 22) / 2 + 1);
      if (o.last && n === "The Hollow") { g.fillStyle = "#ff2a3d"; rr(g, bx + tw + 44, by + 4, 92, size + 14, 10); g.fill(); g.fillStyle = "#fff"; g.font = hudFont(900, 22); g.fillText("LAST", bx + tw + 62, by + (size + 22) / 2 + 1); }
      if (o.winner && n === "The Hollow") { g.fillStyle = "#ffd23d"; g.font = hudFont(900, 26); g.textAlign = "center"; g.fillText("1ST", bx + (tw + 36) / 2, by - 24); }
    });
  }
  function slam(g, t, t0, text, sub, col) {   // a big stamped word (OUT!), with the marble's name under it
    const k = t - t0; if (k < 0 || k > 1.6) return;
    const a = Math.min(clamp(k / 0.06), clamp((1.6 - k) / 0.3)), sc = 1 + 1.6 * Math.pow(clamp(1 - k / 0.14), 2);
    g.save(); g.globalAlpha = a; g.translate(W / 2 + (k < 0.2 ? Math.sin(k * 150) * 8 : 0), 820); g.scale(sc, sc); g.rotate(-0.06);
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.font = "400 190px 'Luckiest Guy', sans-serif";
    g.lineWidth = 26; g.strokeStyle = "#0b0d1a"; g.strokeText(text, 0, 0); g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 34; g.fillText(text, 0, 0); g.shadowBlur = 0;
    g.font = hudFont(900, 52); g.lineWidth = 12; g.strokeText(sub, 0, 120); g.fillStyle = "#fff"; g.fillText(sub, 0, 120);
    g.restore();
  }
  function pickBanner(g, t, lt) {   // the hook: PICK ONE
    const k = easeBack(clamp(lt / 0.35)), pulse = 1 + 0.04 * Math.sin(lt * 9);
    g.save(); g.translate(W / 2, 360); g.scale(k * pulse, k * pulse); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.font = "400 150px 'Luckiest Guy', sans-serif"; g.lineWidth = 24; g.strokeStyle = "#0b0d1a"; g.strokeText("PICK ONE", 0, 0); g.fillStyle = "#ffd23d"; g.fillText("PICK ONE", 0, 0);
    g.font = hudFont(900, 40); g.lineWidth = 10; g.strokeText("8 MARBLES · 1 WINNER", 0, 104); g.fillStyle = "#fff"; g.fillText("8 MARBLES · 1 WINNER", 0, 104);
    g.restore();
  }
  function marginCard(g, t, lt) {   // the photo-finish margin
    const k = easeBack(clamp((lt - 0.15) / 0.4));
    g.save(); g.translate(W / 2, 430); g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.fillStyle = "rgba(8,10,16,.82)"; rr(g, -330, -120, 660, 240, 30); g.fill(); g.strokeStyle = "#ffd23d"; g.lineWidth = 5; rr(g, -330, -120, 660, 240, 30); g.stroke();
    g.font = hudFont(900, 34); g.fillStyle = "#ffd23d"; g.fillText("WINNING MARGIN", 0, -62);
    g.font = "700 120px 'Chakra Petch', sans-serif"; g.fillStyle = "#fff"; g.fillText("0.006s", 0, 34);
    g.restore();
  }
  function photoLine(g, st) {   // the finish line, marked on the frozen photo
    const a = V(-57.4, 48.95, 60).project(cam), b = V(-46.6, 48.95, 60).project(cam);
    g.save(); g.strokeStyle = "rgba(255,40,60,.9)"; g.lineWidth = 5; g.setLineDash([22, 14]); g.beginPath();
    g.moveTo((a.x * 0.5 + 0.5) * W, (-a.y * 0.5 + 0.5) * H); g.lineTo((b.x * 0.5 + 0.5) * W, (-b.y * 0.5 + 0.5) * H); g.stroke(); g.restore();
  }
  const CONF = Array.from({ length: 140 }, (_, i) => { const r = (k) => (Math.sin(i * 127.1 + k * 311.7) * 43758.5453) % 1; const a = Math.abs(r(1)), b = Math.abs(r(2)), c = Math.abs(r(3)), d = Math.abs(r(4));
    return { x: a * W, v: 380 + b * 520, d: c * 0.6, w: 10 + d * 14, spin: (b - 0.5) * 14, col: ["#ffd23d", "#ff4fd8", "#4f95ff", "#b6ff3a", "#ffffff", "#b48cff"][i % 6], sway: (c - 0.5) * 160 }; });
  function confetti(g, lt) { CONF.forEach((c) => { const k = lt - c.d; if (k < 0) return; const y = -40 + k * c.v; if (y > H + 40) return;
    g.save(); g.translate(c.x + Math.sin(k * 2 + c.spin) * c.sway, y); g.rotate(k * c.spin); g.scale(1, Math.cos(k * c.spin * 0.7)); g.fillStyle = c.col; g.fillRect(-c.w / 2, -c.w * 0.3, c.w, c.w * 0.6); g.restore(); }); }
  function results(g, t, lt) {   // the final results, full card
    const rows = M.standings(30), k = easeOut(clamp(lt / 0.4)), x = 110, y = 480, w = W - 220, rh = 82;
    g.save(); g.globalAlpha = k; g.translate(0, (1 - k) * 60);
    g.fillStyle = "rgba(8,10,16,.84)"; rr(g, x, y, w, 120 + rh * 8, 34); g.fill();
    g.font = "400 76px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd23d"; g.fillText("FINAL RESULTS", W / 2, y + 66);
    rows.forEach((r, i) => { const yy = y + 130 + i * rh + rh / 2, a = clamp((lt - 0.25 - i * 0.07) / 0.25); g.globalAlpha = k * a * (r.out ? 0.6 : 1);
      if (i === 0) { g.fillStyle = "rgba(255,210,61,.16)"; rr(g, x + 14, yy - rh / 2 + 4, w - 28, rh - 8, 18); g.fill(); }
      g.font = "700 40px 'Chakra Petch', sans-serif"; g.fillStyle = i === 0 ? "#ffd23d" : "rgba(255,255,255,.7)"; g.textAlign = "center"; g.fillText(r.out ? "-" : String(i + 1), x + 58, yy + 2);
      marbleDot(g, x + 122, yy, 24, LOOK[r.name].hud);
      g.textAlign = "left"; g.font = hudFont(900, 40); g.fillStyle = "#fff"; g.fillText(r.name.toUpperCase(), x + 166, yy + 2);
      g.textAlign = "right"; g.font = "700 34px 'Chakra Petch', sans-serif";
      if (r.out) { g.fillStyle = "#ff2a3d"; g.fillText("OUT", x + w - 36, yy + 2); } else { g.fillStyle = i === 0 ? "#ffd23d" : "rgba(255,255,255,.8)"; g.fillText(i === 0 ? `${(r.fin - sim.gateT).toFixed(3)}s` : `+${(r.fin - rows[0].fin).toFixed(3)}`, x + w - 36, yy + 2); }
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
  const tOut = {}; ["Hyperlane", "Block Blast", "Sky Ace"].forEach((n) => { const o = sim.out[names.indexOf(n)]; tOut[n] = clock.tWhen(n === "Hyperlane" ? "out1" : "out2", o.t); });

  const route = (sh, lt, t) => {
    if (sh.id === "cta") {
      const L = sh.L("n91"), popK = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
      const k = ease(clamp(lt / sh.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    }
    const st = clock.st(t), hs = clock.hudSt(t), rate = clock.rate(t);
    M.race(st);
    const o = (SH[sh.id] || SH.tower)(lt, sh, st);
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    M.shadowAt(cam.position.clone().lerp(o.post && o.post.dof ? cam.position.clone().add(cam.getWorldDirection(V(0, 0, 0)).multiplyScalar(o.post.dof.focus)) : V(-8, 132, 0), 1), o.post && o.post.dof ? Math.max(30, o.post.dof.focus * 0.9) : 170);
    M.finish.visible = !["photo", "replay"].includes(sh.id);
    const showBoard = !["lineup", "tower", "pick", "replay", "win"].includes(sh.id) && !o.freeze, replay = o.replay || hs > st + 0.05 && !o.freeze;
    const draw = (g) => {
      if (o.labels.length) labels(g, t, st, o.labels, o);
      if (showBoard) board(g, t, o.freeze ? st : hs, { labels: o.labels, replay, slow: !o.freeze && st > sim.gateT && rate > 0 && rate < 0.6, alpha: 1 });
      if (o.pick && !window.thumb) pickBanner(g, t, lt);   // (window.thumb: a clean frame for the thumbnail)
      if (o.photoLine) photoLine(g, st);
      if (o.margin && !window.thumb) marginCard(g, t, lt);
      if (o.freeze && !o.margin) { g.save(); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 10; g.strokeRect(24, 24, W - 48, H - 48); g.restore(); }
      if (o.confetti) confetti(g, lt);
      if (o.results) results(g, t, lt);
      if (sh.id === "out1" && tOut.Hyperlane) slam(g, t, tOut.Hyperlane, "OUT!", "HYPERLANE", "#ff2a3d");
      if (sh.id === "out2") { slam(g, t, tOut["Block Blast"], "OUT!", "BLOCK BLAST", "#ff2a3d"); slam(g, t, tOut["Sky Ace"], "OUT!", "SKY ACE", "#ff2a3d"); }
      if (o.winner) { const k = easeBack(clamp((lt - 0.2) / 0.4)); g.save(); g.translate(W / 2, 560); g.scale(k, k); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        g.font = "400 160px 'Luckiest Guy', sans-serif"; g.lineWidth = 24; g.strokeStyle = "#0b0d1a"; g.strokeText("WINNER!", 0, 0); g.fillStyle = "#ffd23d"; g.shadowColor = "#ffd23d"; g.shadowBlur = 40; g.fillText("WINNER!", 0, 0); g.restore(); }
    };
    const fx = { vignette: 0.42, ...(o.fx || {}) };
    if (sh.id === "out1" && tOut.Hyperlane) fx.red = clamp(1 - Math.abs(t - tOut.Hyperlane) / 0.2) * 0.22;
    return { set: M, post: { grade: { grain: 0.025, warm: 0.04 }, ...(o.post || {}) }, fx, state: { draw } };
  };
  route.sets = { M, cta };
  return route;
}
