// WHY PILOTS LET GO EARLY (Orbit Hop). Cold open on the final test: Nova lets go a quarter turn "too early" and sails
// straight into the last orbit. Then: the Orbit Academy's rule one ("let go at the closest point"), how the pod really
// works (it circles on its own; a tap sends it straight off along the way it was moving, not outward), rookies letting
// go at the closest point and flying off sideways, burning thrusters (only three) to swing back, Nova letting go early
// with her nose on the next planet, the class laughing and Commander Brask going purple, her clean catch, five clean
// hops, the final test (the longest chain in the system), Brask's best student doing it by the book and drifting off
// into deep space with no thrusters left, Nova's twenty clean planets, and the next morning's new rule one.
// The flights are simulated with orbit-hop.js's rules (sets/orbitspace.js planRun), so every hop and miss is real.
// Clean look: saturated space, smooth toon shading, no grain, no haze.
import * as THREE from "three";
import { createOrbitSpace, createAcademyHall, makePod, setPod, planRun, CHAIN, orbitPos, tangent, releaseAngle, holoSign } from "../../sets/orbitspace.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const flashAt = (lt, t0) => { const d = lt - t0; return d < 0 ? 0 : d < 0.045 ? 1 : d < 0.09 ? 0.55 : d < 0.16 ? 0.15 : 0; };
const decay = (lt, t0, len = 0.5) => (lt < t0 ? 0 : Math.max(0, 1 - (lt - t0) / len));
const cuts = (lt, ts) => { let i = 0; while (i < ts.length && lt >= ts[i]) i++; return [i, lt - (i ? ts[i - 1] : 0)]; };

// ------------------------------------------------------------------ the cast (clean: light cloth grain)
const BIG = { shadeHead: true, grain: 0.22 };
const NOVA = { ...BIG, h: 1.06, headR: 0.29, bw: 0.44, bh: 0.42, top: "#22c8c0", bottom: "#1e3a8a", split: 0.42, pattern: "suspenders", patC: "#ffd23d",
  hat: "cap", hatC: "#ff6a2a", hair: "ponytail", hairC: "#4a2a1a", tieC: "#ffd23d", freckles: true, brows: "#4a2a1a" };
const BRASK = { ...BIG, h: 1.44, headR: 0.3, bw: 0.68, bh: 0.8, top: "#26388a", bottom: "#1a2660", split: 0, pattern: "buttons", patC: "#ffd23d", sash: "#e8323a",
  hat: "pilot", hatC: "#1a2660", band: "#ffd23d", hair: "sides", hairC: "#a8a8b0", mustache: "#9a9aa2", brows: "#7a7a84", old: true };
const REX = { ...BIG, h: 1.16, headR: 0.29, bw: 0.5, bh: 0.48, top: "#e8323a", bottom: "#2a2a44", split: 0.4, pattern: "stripes", patC: "#ffffff",
  hat: "pilot", hatC: "#f4f4fa", band: "#e8323a", hair: "spiky", hairC: "#f0c040", brows: "#c89020" };
const ROOK = { ...BIG, h: 1.1, headR: 0.29, bw: 0.48, bh: 0.44, top: "#5ad86a", bottom: "#2a3a5a", split: 0.4, pattern: "plain", hat: "cap", hatC: "#2a6ad8", hair: "tuft", hairC: "#3a2a22", brows: "#2a2222" };
const CC = ["#ff5a7a", "#3a8aff", "#ffd23d", "#7a5ad8", "#ff8a3a", "#3ac8a8", "#e8323a", "#5ad86a", "#2ab8ff", "#d85ab8"];
const CADET = (i) => ({ ...BIG, h: 1.1 + (i % 3) * 0.05, headR: 0.28, bw: 0.46 + (i % 2) * 0.05, bh: 0.44, top: CC[i % 10], bottom: ["#1e2a5a", "#2a2a3a", "#26346e"][i % 3], split: 0.4,
  pattern: ["plain", "stripes", "suspenders", "buttons", "plain"][i % 5], patC: "#ffffff", hat: ["cap", "none", "cap", "headband", "none", "cap"][i % 6], hatC: CC[(i + 3) % 10],
  hair: ["tuft", "bun", "spiky", "pigtails", "curly", "bangs", "sides", "ponytail"][i % 8], hairC: ["#3a2a22", "#2a2222", "#c8642a", "#f0c040", "#6a3a22", "#1a1a1a"][i % 6], brows: "#2a2222", freckles: i % 4 === 1 });

// ------------------------------------------------------------------ the flights (planRun follows orbit-hop.js)
const A0 = Math.PI * 0.85;
const NOVA_RUN = planRun(0, A0, Array.from({ length: 20 }, () => ({ policy: "early" })));
const REX_RUN = planRun(0, A0 + 0.9, [0, 1, 2, 3].map(() => ({ policy: "closest", thrust: true })), { tail: 6 });
const ROOK_RUN = planRun(0, A0, [{ policy: "closest" }], { tail: 4 });
const BURN_RUN = planRun(0, A0, [{ policy: "closest", thrust: true }]);
const EARLY_RUN = planRun(0, A0, [{ policy: "early" }, { policy: "early" }, { policy: "early" }, { policy: "early" }, { policy: "early" }, { policy: "early" }]);
const ev = (run, type, k = 0, f = () => true) => run.events.filter((e) => e.type === type && f(e))[k];

export async function makeShots(renderer, tl) {
  const SP = createOrbitSpace(renderer), HL = createAcademyHall(renderer);
  // pods: Nova (Comet skin), Rex (Ember), a rookie (Mint)
  const novaPod = makePod("#7cf2ff", "#2a7bff"), rexPod = makePod("#ffb347", "#ff3d3d"), rookPod = makePod("#9dffb0", "#18b86a");
  [novaPod, rexPod, rookPod].forEach((p) => SP.world.add(p));
  celShade(SP); celShade(HL);
  SP.scene.updateMatrixWorld(true); HL.scene.updateMatrixWorld(true);
  // warm up (upload the painted textures and compile the toon shaders) so the very first frame isn't black
  for (const st of [SP, HL]) { renderer.compile(st.scene, st.camera); renderer.render(st.scene, st.camera); }
  const kit = makeKit(tl, { SP, HL }), { P, use, wordAt, dofTo, head, mk } = kit;
  const nova = mk(NOVA, { res: 1.6 }), novaHi = mk(NOVA, { res: 3 }), brask = mk(BRASK, { res: 1.6 }), braskHi = mk(BRASK, { res: 3 }), rex = mk(REX, { res: 1.6 }), rexHi = mk(REX, { res: 2.6 }), rook = mk(ROOK, { res: 2 });
  const cadets = Array.from({ length: 10 }, (_, i) => mk(CADET(i), { res: 1.1 }));
  // riders don't need their ground blob (they sit in a bowl in space)
  const noBlob = (c) => c.group.children.forEach((m) => { if (m !== c.card && m.material && m.material.colorWrite !== false) m.visible = false; });
  [nova, novaHi, rex, rexHi, rook].forEach(noBlob);
  const POST = (o = {}) => ({ ...(o.dof ? o.dof : {}) });

  // ---------------------------------------------------------------- helpers
  const sx = (v) => v.clone().project(kit.cur.camera).x;
  const faceDir = (p, d) => (sx(p.clone().add(d)) >= sx(p) ? 1 : -1);
  // a pod and its pilot at a run sample
  const ride = (pod, pilot, st, t, o = {}) => { pod.visible = true; pod.position.copy(st.pos); setPod(pod, { burn: o.burn ?? st.burn, tail: o.tail ?? (st.planet < 0 ? 1 : 0.2), dir: st.dir, t });
    if (pilot) P(pilot, { pos: st.pos.clone().add(V(0, -0.62, 0)), sit: 0.34, dir: o.face ?? faceDir(st.pos, st.dir), expr: "determined", armA: [0.5, 0.6], armB: [0.5, 0.6], ...o.pose }); };
  const hidePods = () => [novaPod, rexPod, rookPod].forEach((p) => (p.visible = false));
  kit.onReset(() => { hidePods();  });
  // the sideways direction pointing away from the nearest planet (so a close-up camera never ends up inside one)
  const awayN = (st) => { const n = V(-st.dir.z, 0, st.dir.x); let best = null, bd = 1e9; for (const p of CHAIN) { const d = p.c.distanceTo(st.pos); if (d < bd) { bd = d; best = p; } }
    return n.multiplyScalar(Math.sign(n.dot(st.pos.clone().sub(best.c))) || 1); };
  // a camera behind and above a moving pod, looking ahead
  const chase = (cam, st, { back = 5, up = 2.2, side = 1.4, ahead = 6, fov = 44, lookUp = 0 } = {}) => { const d = st.dir, n = V(-d.z, 0, d.x);
    if (st.planet >= 0) side = Math.abs(side) * (Math.sign(n.dot(st.pos.clone().sub(CHAIN[st.planet].c))) || 1);   // stay outside the orbit
    const cp = st.pos.clone().addScaledVector(d, -back).add(V(0, up, 0)).addScaledVector(n, side);
    for (const P of CHAIN) { const o = cp.clone().sub(P.c), m = P.r + 1.2; if (o.length() < m) cp.copy(P.c).addScaledVector(o.normalize(), m); }   // never inside a planet
    aim(cam, cp, st.pos.clone().addScaledVector(d, ahead).add(V(0, lookUp, 0)), fov); };

  const topCam = (cam, C, up, h, tilt, fov) => aim(cam, C.clone().add(V(0, h, 0)).addScaledVector(up, -tilt), C, fov);
  // planets 0 and 1 seen from above: planet 0 low on screen, planet 1 at the top (the rookie, Nova's release, the diagram)
  const P01 = (() => { const p = CHAIN[0], q = CHAIN[1], up = q.c.clone().sub(p.c).normalize(); return { p, q, up, side: V(-up.z, 0, up.x), C: p.c.clone().lerp(q.c, 0.42) }; })();
  // ---------------------------------------------------------------- 2D ink on top
  const wedge = (g, x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 + nx, y1 + ny); g.lineTo(x1 - nx, y1 - ny); g.closePath(); g.fill(); };
  const radial = (k, { cx = W / 2, cy = H / 2, seed = 1, n = 24, col = "#ffffff", r0 = 420 } = {}) => kit.draw((g) => { if (k <= 0.02) return; const r = rng(seed); g.save();
    for (let i = 0; i < n; i++) { const a = r() * TAU, a0 = r0 + r() * 220, len = (120 + r() * 260) * (0.6 + 0.4 * k); g.globalAlpha = clamp(k * (0.6 + r() * 0.4)); g.fillStyle = i % 4 ? col : "#1d1b1f";
      const R0 = a0 + (1 - k) * 120; wedge(g, cx + Math.cos(a) * R0, cy + Math.sin(a) * R0, cx + Math.cos(a) * (R0 + len), cy + Math.sin(a) * (R0 + len), 8 + r() * 10); } g.restore(); });
  // a dashed ink line between two world points (with a dark outline), optional arrowhead at b
  const dash = (a, b, k, col = "#7cf2ff", { arrow = false, w = 9, seg = [30, 20], flow = 0 } = {}) => kit.draw((g) => { if (k <= 0) return; const [x0, y0] = kit.toScreen(a), [x1b, y1b] = kit.toScreen(b);
    const x1 = lerp(x0, x1b, clamp(k)), y1 = lerp(y0, y1b, clamp(k)); g.save(); g.lineCap = "round"; g.setLineDash(seg); g.lineDashOffset = -flow;
    g.lineWidth = w + 7; g.strokeStyle = "#1d1b1f"; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.lineWidth = w; g.strokeStyle = col; g.stroke(); g.setLineDash([]);
    if (arrow && k > 0.3) { const a2 = Math.atan2(y1 - y0, x1 - x0), L = 46; g.fillStyle = col; g.strokeStyle = "#1d1b1f"; g.lineWidth = 7; g.beginPath(); g.moveTo(x1 + Math.cos(a2) * 18, y1 + Math.sin(a2) * 18);
      g.lineTo(x1 + Math.cos(a2 + 2.5) * L, y1 + Math.sin(a2 + 2.5) * L); g.lineTo(x1 + Math.cos(a2 - 2.5) * L, y1 + Math.sin(a2 - 2.5) * L); g.closePath(); g.stroke(); g.fill(); }
    g.restore(); });
  const xMark = (p, k, col = "#ff3a4a", s = 60) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), q = s * eo(k * 2); g.save(); g.lineCap = "round"; for (const [w, c] of [[30, "#1d1b1f"], [18, col]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x - q, y - q); g.lineTo(x + q, y + q); g.moveTo(x + q, y - q); g.lineTo(x - q, y + q); g.stroke(); } g.restore(); });
  const label = (p, text, k, col = "#ffffff", px = 70, dy = 0, rot = -0.06) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p); const s = eo(clamp(k * 3)); kit.ink(g, text, x, y + dy, px * (0.6 + 0.4 * s), col, rot, clamp(k * 4)); });
  // the game's thruster gauge: three orange chevrons (empty ones dim), floating over a point
  const gauge = (p, fuel, k = 1, { dy = -150, sz = 1, flash = 0 } = {}) => kit.draw((g) => { if (k <= 0) return; const [x0, y0] = kit.toScreen(p); g.save(); g.globalAlpha = clamp(k);
    const n = 3, sp = 64 * sz, y = y0 + dy; g.fillStyle = "rgba(10,14,40,0.72)"; g.beginPath(); g.roundRect(x0 - sp * 1.9, y - 46 * sz, sp * 3.8, 92 * sz, 46 * sz); g.fill();
    for (let i = 0; i < n; i++) { const x = x0 + (i - 1) * sp, on = i < fuel, s = 26 * sz * (on && flash > 0 && i === Math.floor(fuel) - 1 ? 1 + flash * 0.4 : 1);
      g.fillStyle = on ? "#ffb347" : "rgba(255,255,255,0.18)"; g.strokeStyle = "#1d1b1f"; g.lineWidth = 6 * sz; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * 0.72, y + s * 0.72); g.lineTo(x, y + s * 0.3); g.lineTo(x - s * 0.72, y + s * 0.72); g.closePath(); if (on) g.stroke(); g.fill(); }
    g.restore(); });
  // an arc on the orbit plane (from angle a0 to a1 round planet p), drawn as a thick ink stroke
  const arc = (p, a0, a1, k, col = "#ffd23d", R = null) => kit.draw((g) => { if (k <= 0) return; g.save(); g.lineCap = "round"; const n = 40, pts = [];
    for (let i = 0; i <= n * clamp(k); i++) { const a = lerp(a0, a1, i / n), q = V(p.c.x + Math.cos(a) * (R ?? p.R + 0.9), 0, p.c.z + Math.sin(a) * (R ?? p.R + 0.9)); pts.push(kit.toScreen(q)); }
    for (const [w, c] of [[20, "#1d1b1f"], [11, col]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } g.restore(); });
  const pop = (p, text, k, col = "#7cf2ff", px = 96) => label(p, text, k > 0 && k < 1.6 ? k : 0, col, px, -60 * eo(k));
  const titleCard = (k) => kit.draw((g) => { if (k <= 0) return; const s = eo(clamp(k * 2.5)); g.save(); g.globalAlpha = clamp(k * 4);
    kit.ink(g, "WHY PILOTS", W / 2, H * 0.17, 128 * (0.7 + 0.3 * s), "#ffffff", -0.04); kit.ink(g, "LET GO EARLY", W / 2, H * 0.17 + 132, 140 * (0.7 + 0.3 * s), "#ffd23d", -0.04); g.restore(); });

  // ---------------------------------------------------------------- the classroom
  const CADET_AT = [[-4.2, 1.2], [-2.4, 1.6], [-0.6, 1.3], [1.2, 1.6], [3.0, 1.2], [-3.3, 3.2], [-1.5, 3.5], [0.4, 3.3], [2.2, 3.6], [4.0, 3.3]];
  const classAll = (o = {}, lt = 0, skip = []) => cadets.forEach((c, i) => { if (skip.includes(i)) return; const [x, z] = CADET_AT[i], f = typeof o === "function" ? o(i) : o;
    P(c, { pos: V(x, 0, z), dir: x < 0 ? 1 : -1, expr: "neutral", armA: [0.35, 0.3], armB: [0.35, 0.3], ...f }); });
  const laughO = (lt) => (i) => ({ expr: "laugh", laughTears: 0.6, bounce: Math.abs(Math.sin(lt * 11 + i)) * 0.04, armA: [0.6 + 0.2 * Math.sin(lt * 9 + i), 1.0], armB: i % 3 ? [0.6, 1.0] : [2.1, -0.2] });
  const cheerO = (lt) => (i) => ({ expr: "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.07, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });
  const BRASK_P = V(5.2, 0, -3.6), NOVA_P = V(-0.6, 0, 1.3);

  // ---------------------------------------------------------------- the shots
  const nE = (type, k, f) => ev(NOVA_RUN, type, k, f);
  const launchFrom = (run, i) => ev(run, "launch", 0, (e) => e.from === i);
  const SH = {
    // 1. Everyone said she let go too early. She did it on purpose. / So why do the best pilots always let go early?
    hook(lt, sh) {
      const cam = use(SP); SP.setMood("nebula", { az: 0.9, el: 0.1 }); 
      const L19 = launchFrom(NOVA_RUN, 19), C20 = nE("catch", 19), early = wordAt(sh, "h1", /^let$/i, 0.3), purp = wordAt(sh, "h1", /^purpose/i, 0.45), q = wordAt(sh, "h2", /^so$/i, 0.55);
      // time in the run: she lets go right on "early"
      const rt = (x) => L19.t + (x - early);
      const why = wordAt(sh, "h2", /^why/i, 0.1); const [c, u] = cuts(lt, [C20.t - L19.t + early - 0.05, Math.max(q - 0.1, why - 0.05)]);
      if (c === 0) {   // close behind her as she circles the 19th planet, the gold ring ahead off to the side; she lets go
        const st = NOVA_RUN.sample(rt(lt)); ride(novaPod, novaHi, st, lt, { pose: { expr: lt > early ? "grin" : "determined", armB: lt > early - 0.1 && lt < early + 0.25 ? [1.4, -0.2] : [0.5, 0.6] } });
        const p19 = CHAIN[19], k = clamp(lt / (early + 0.8));
        SP.focus(st.pos, 30);
        const nn = V(-st.dir.z, 0, st.dir.x), out = Math.sign(nn.dot(st.pos.clone().sub(p19.c))) || 1, camP = st.pos.clone().addScaledVector(st.dir, -5.5).add(V(0, 2.6, 0)).addScaledVector(nn, 2.4 * out);
        aim(cam, camP, st.pos.clone().addScaledVector(st.dir, 4).add(V(0, 0.6, 0)), lerp(42, 50, eo((lt - early) / 0.5)));
        if (lt > early) { shake(cam, 0.04 * decay(lt, early, 0.4), lt); radial(0.8 * decay(lt, early, 0.35), { seed: 3, cy: H * 0.45 }); }
        // the crowd's verdict, in ink
        label(st.pos.clone().add(V(0, 2.4, 0)), "TOO EARLY!", sm(early - 0.4, early - 0.2, lt) * (1 - sm(early + 0.5, early + 0.7, lt)), "#ff5a6a", 92);
          return { post: POST(), fx: { flash: flashAt(lt, early) * 0.4 } };
      }
      if (c === 1) {   // CAUGHT: the last orbit, gold ring flash, confetti
        const st = NOVA_RUN.sample(C20.t + u); ride(novaPod, novaHi, st, lt, { pose: { expr: "happy", armA: [2.7, 0.2], armB: [2.6, 0.2], bounce: Math.abs(Math.sin(lt * 9)) * 0.05 } });
        const p = CHAIN[20]; SP.focus(p.c, 30);
        const a = Math.atan2(st.pos.z - p.c.z, st.pos.x - p.c.x) + 0.5; aim(cam, p.c.clone().add(V(Math.cos(a) * (p.R + 7), 4.2, Math.sin(a) * (p.R + 7))), st.pos.clone().add(V(0, 0.3, 0)), 46);
        shake(cam, 0.06 * decay(u, 0, 0.4), lt); kit.burst(st.pos, u / 0.5, 130, "#ffd23d"); kit.confetti(u, sm(0.1, 0.3, u));
        return { post: POST(), fx: { flash: flashAt(u, 0) * 0.7 } };
      }
      // the title question: Nova grinning, circling the finish planet, the chain behind her; the title in ink
      const st = NOVA_RUN.sample(C20.t + 1.2 + u); ride(novaPod, novaHi, st, lt, { pose: { expr: "grin", armB: [2.4, 0.1], armA: [0.4, 0.5] } });
      SP.focus(st.pos, 30);
      const d = st.dir, n = V(-d.z, 0, d.x); aim(cam, st.pos.clone().addScaledVector(n, -3.4).addScaledVector(d, 1.6).add(V(0, 0.9, 0)), st.pos.clone().add(V(0, 0.55, 0)).addScaledVector(n, 0.3), 40); hand(cam, 0.02, lt);
      titleCard(u - 0.05); kit.sparkle(st.pos.clone().add(V(0, 1, 0)), lt, 0.8, 200);
      return { post: POST({ dof: dofTo(st.pos, 0.0012, 0.01) }), capY: H * 0.7 };
    },

    // 2. At the Orbit Academy, rule one was painted on the wall. Let go at the closest point. Commander Brask taught it for thirty years.
    rule(lt, sh) {
      const cam = use(HL); HL.setMood("deep"); HL.setRule("old", ["LET GO AT THE", "CLOSEST POINT"]); HL.focus(V(0, 0, 0), 14);
      const lg = wordAt(sh, "s1", /^let$/i, 0.55), cm = wordAt(sh, "s2", /^commander/i, 0.05);
      const [c, u] = cuts(lt, [lg - 0.15, cm - 0.1]);
      const tap = (x) => Math.max(0, Math.sin(x * 9)) * 0.5;
      P(c === 2 ? braskHi : brask, { pos: BRASK_P, dir: 1, expr: c === 2 ? "smug" : "frown", props: { B: "pointer" }, armB: [1.9 + tap(lt) * (c === 1 ? 1 : 0), 0.1], armA: [0.4, 0.4], talk: c === 2 ? 0.4 : 0 });
      classAll((i) => ({ back: true, dir: 1 }), lt);
      if (c === 0) {   // wide from the back of the class: the round window onto the ringed giant, the board, Brask
        const k = eo(lt / Math.max(0.1, lg)); aim(cam, V(lerp(-1.2, 0.2, k), lerp(4.2, 3.6, k), lerp(10.4, 9.2, k)), V(3.0, 3.4, -5), 52); hand(cam, 0.02, lt);
        return { post: POST() };
      }
      if (c === 1) {   // crash in on the board
        const z = eo(u / 0.35); aim(cam, V(lerp(5.0, 7.0, z), lerp(3.6, 4.4, z), lerp(5.0, 1.6, z)), V(7.4, 4.5, -5.95), lerp(48, 44, z)); shake(cam, 0.015 * decay(u, 0, 0.3), lt);
        return { post: POST(), capY: H * 0.86 };
      }
      // Brask: proud, chest out, pointer on the board, thirty years of it
      const hd = head(braskHi); aim(cam, hd.clone().add(V(-1.4, -0.35, 2.2)), hd.clone().add(V(0.35, -0.1, 0)), 38); hand(cam, 0.015, lt);
      label(hd.clone().add(V(-0.9, 0.8, 0)), "30 YEARS", sm(0.2, 0.5, u), "#ffd23d", 84);
      return { post: POST({ dof: dofTo(hd, 0.0012, 0.01) }) };
    },

    // 3. But your pod circles a planet all on its own.
    circle(lt, sh) {
      const cam = use(SP); SP.setMood("deep", { az: 0.5, el: 0.25 });
      const p = CHAIN[0], a = A0 - 1.2 + lt * 1.7, st = { pos: orbitPos(p, a), dir: tangent(p, a), planet: 0, burn: 0 };
      ride(novaPod, nova, st, lt, { pose: { expr: "smug", armA: [2.9, 1.3], armB: [2.9, 1.3] } });   // hands behind her head: it flies itself
      SP.focus(p.c, 16);
      const ca = a - 0.6; aim(cam, p.c.clone().add(V(Math.cos(ca) * (p.R + 8), 5.5, Math.sin(ca) * (p.R + 8))), st.pos.clone().lerp(p.c, 0.45).add(V(0, -0.6, 0)), 50); hand(cam, 0.03, lt);
      return { post: POST() };
    },

    // 4. Tap, and it flies straight off the way it was already moving. Not outward. Sideways. (the cutaway: from above)
    diagram(lt, sh) {
      const cam = use(SP); SP.setMood("deep", { az: 0.5, el: 0.9 }); SP.planets.forEach((pl, i) => (pl.visible = pl.userData.orbit.visible = i === 0));   // a clean cutaway: one planet
      const tp = wordAt(sh, "s4", /^tap/i, 0.1), no = wordAt(sh, "s4", /^not$/i, 0.6), out = wordAt(sh, "s4", /^outward/i, 0.7), sw = wordAt(sh, "s4", /^sideways/i, 0.85);
      const p = CHAIN[0], aRel = A0 + 0.95, aNow = Math.min(aRel, aRel - (tp + 0.15 - lt) * 1.7), P0 = orbitPos(p, aRel), T0 = tangent(p, aRel), Rv = P0.clone().sub(p.c).normalize();
      // before the tap she circles; after it she flies straight along the tangent
      const flying = lt > tp + 0.15, ft = lt - tp - 0.15, pos = flying ? P0.clone().addScaledVector(T0, Math.min(ft, 1.1) * 9) : orbitPos(p, aNow), dir = flying ? T0 : tangent(p, aNow);
      ride(novaPod, nova, { pos, dir, planet: flying ? -1 : 0, burn: 0 }, lt, { tail: flying ? 1 : 0.5, pose: { expr: "surprised", armA: [0.6, 0.8], armB: [0.6, 0.8] } });
      SP.focus(p.c, 20);
      // straight down from above (a slight tilt so the planet reads round)
      topCam(cam, P0.clone().addScaledVector(T0, 5.5).addScaledVector(Rv, -0.5), T0, 46, 5, 40);
      dash(P0, P0.clone().addScaledVector(T0, 13), sm(tp, tp + 0.5, lt), "#5dff8a", { arrow: true, flow: lt * 60 });
      label(P0.clone().addScaledVector(T0, 2.5).addScaledVector(Rv, 2.6), "TAP!", sm(tp - 0.1, tp + 0.1, lt) * (1 - sm(no - 0.3, no, lt)), "#ffffff", 90);
      // NOT outward: a red arrow straight out from the planet, crossed out
      const outK = sm(no - 0.1, no + 0.3, lt); dash(P0, P0.clone().addScaledVector(Rv, 6.5), outK, "#ff4a5a", { arrow: true });
      xMark(P0.clone().addScaledVector(Rv, 4.6), sm(out, out + 0.25, lt));
      label(P0.clone().addScaledVector(Rv, 5.5).addScaledVector(T0, -2.4), "OUTWARD?", outK * (1 - sm(sw - 0.1, sw + 0.1, lt) * 0.4), "#ff7a8a", 74);
      label(P0.clone().addScaledVector(T0, 13.5).addScaledVector(Rv, -1.5), "SIDEWAYS!", sm(sw - 0.1, sw + 0.15, lt), "#5dff8a", 96);
      return { post: POST(), capY: H * 0.88 };
    },

    // 5. So at the closest point, rookies let go... and shot off sideways.
    rookie(lt, sh) {
      const cam = use(SP); SP.setMood("deep", { az: 0.5, el: 0.3 });
      const L = ev(ROOK_RUN, "launch"), cp = wordAt(sh, "s5", /^closest/i, 0.2), lgo = wordAt(sh, "s5", /^go/i, 0.45), sd = wordAt(sh, "s5", /^sideways/i, 0.85);
      const rt = (x) => L.t + (x - lgo - 0.05), st = ROOK_RUN.sample(rt(lt)), flying = st.planet < 0;
      ride(rookPod, rook, st, lt, { pose: flying ? { expr: lt > sd - 0.4 ? "shock" : "surprised", armA: [2.6, 0.3], armB: [2.6, 0.3], hatOff: sm(sd - 0.3, sd, lt) } : { expr: "determined" } });
      const p = CHAIN[0], q = CHAIN[1], toQ = q.c.clone().sub(p.c).normalize(), CP = p.c.clone().addScaledVector(toQ, p.R);
      SP.focus(st.pos, 24);
      // high three-quarter view over planet 0 toward planet 1, following the rookie as they sail off
      const fk = sm(lgo, lgo + 2.2, lt); topCam(cam, P01.C.clone().lerp(st.pos, 0.75 * fk), P01.up, lerp(40, 50, fk), 9, 48); hand(cam, 0.03, lt);
      label(CP.clone().addScaledVector(P01.side, -4.2).addScaledVector(P01.up, 1.0), "CLOSEST POINT", sm(cp - 0.2, cp + 0.1, lt) * (1 - sm(lgo + 0.4, lgo + 0.7, lt)), "#ffd23d", 64);
      dash(CP, q.c.clone().addScaledVector(toQ, -q.R), sm(cp - 0.2, cp + 0.2, lt) * (1 - sm(lgo + 0.4, lgo + 0.7, lt)), "#ffd23d", { seg: [16, 18], w: 7 });
      if (flying) { kit.lines(st.pos.clone().add(V(0, 1.3, 0)), lt, sm(sd - 0.3, sd, lt), "#ffffff"); label(st.pos.clone().add(V(0, 2.2, 0)), "WHOA!", sm(sd - 0.2, sd, lt), "#ffffff", 80); }
      return { post: POST(), capY: H * 0.88 };
    },

    // 6. Then they burned thrusters to swing back. You only get three.
    burn(lt, sh) {
      const cam = use(SP); SP.setMood("deep", { az: 0.5, el: 0.3 });
      const B = ev(BURN_RUN, "burn"), bn = wordAt(sh, "s6", /^burned/i, 0.3), th = wordAt(sh, "s6", /^three/i, 0.85), on = wordAt(sh, "s6", /^only/i, 0.6);
      const rt = (x) => B.t + (x - bn - 0.05), st = BURN_RUN.sample(rt(lt));
      ride(rookPod, rook, st, lt, { pose: { expr: lt > bn ? "grimace" : "shock", sweat: 1, armA: [1.6, 0.4], armB: [1.6, 0.4], tilt: -0.15 * sm(bn, bn + 0.3, lt) } });
      SP.focus(st.pos, 20);
      const fuel = lt > bn + 0.02 ? 2 : 3;
      const [c, u] = cuts(lt, [on - 0.12]);
      if (c === 0) {   // chase cam: the flame kicks, the pod swings round toward the planet
        chase(cam, st, { back: 6, up: 2.4, side: -1.6, ahead: 5, fov: 46 }); shake(cam, 0.05 * sm(bn, bn + 0.05, lt) * decay(lt, bn, 0.8), lt);
        if (lt > bn) kit.burst(st.pos.clone().addScaledVector(st.dir, -1.6), (lt - bn) / 0.4, 90, "#ffb347");
        gauge(st.pos.clone().add(V(0, 1.6, 0)), fuel, sm(bn - 0.3, bn, lt), { dy: -40, flash: decay(lt, bn, 0.3) });
        return { post: POST() };
      }
      // close: the rookie sweating at the gauge; two chevrons left, the burnt one flickers out
      const hd = head(rook); aim(cam, hd.clone().addScaledVector(st.dir, 0.9).add(V(0, 0.7, 0)).addScaledVector(awayN(st), 2.6), hd.clone().add(V(0, 0.35, 0)), 40); hand(cam, 0.02, lt);
      gauge(hd.clone().add(V(0, 0.9, 0)), 2, 1, { dy: -40, sz: 1.5 });
      label(hd.clone().add(V(0, 1.7, 0)), "ONLY 3", sm(th - 0.4, th - 0.1, lt), "#ffb347", 92);
      return { post: POST({ dof: dofTo(hd, 0.0012, 0.01) }), capY: H * 0.72 };
    },

    // 7. Nova let go a quarter turn early, when her nose pointed at the next planet.
    nova(lt, sh) {
      const cam = use(SP); SP.setMood("gold", { az: 0.3, el: 0.12 });
      const L = ev(EARLY_RUN, "launch"), qt = wordAt(sh, "s7", /^quarter/i, 0.3), ns = wordAt(sh, "s7", /^nose/i, 0.65), pl = wordAt(sh, "s7", /^planet/i, 0.95);
      const rt = (x) => L.t + (x - pl - 0.1), st = EARLY_RUN.sample(rt(lt));
      ride(novaPod, novaHi, st, lt, { pose: { expr: lt > pl ? "grin" : "determined", armB: lt > pl - 0.05 && lt < pl + 0.3 ? [1.4, -0.2] : [0.5, 0.6] } });
      const p = CHAIN[0], q = CHAIN[1], toQ = Math.atan2(q.c.z - p.c.z, q.c.x - p.c.x), aRel = releaseAngle(p, q, "early"); SP.focus(p.c, 20);
      const [c, u] = cuts(lt, [qt - 0.2]);
      if (c === 0) {   // close on her, calm, watching ahead
        const hd = head(novaHi), d = st.dir, n = awayN(st); aim(cam, hd.clone().addScaledVector(d, 0.6).addScaledVector(n, 2.8).add(V(0, 0.8, 0)), hd.clone().add(V(0, -0.1, 0)), 40); hand(cam, 0.015, lt);
        return { post: POST({ dof: dofTo(hd, 0.0012, 0.01) }) };
      }
      // from above and behind: the quarter-turn arc from the release point to the closest point; her nose line sweeps onto planet 1
      topCam(cam, P01.C, P01.up, 40, 9, 48); hand(cam, 0.02, lt);
      arc(p, aRel, toQ, sm(qt - 0.1, qt + 0.4, lt), "#ffd23d"); label(orbitPos(p, (aRel + toQ) / 2).add(V(0, 0, 0)).addScaledVector(V(Math.cos((aRel + toQ) / 2), 0, Math.sin((aRel + toQ) / 2)), 3.4), "1/4 TURN EARLY", sm(qt, qt + 0.3, lt), "#ffd23d", 62);
      if (st.planet === 0) { const aim2 = q.c.clone().sub(st.pos), lined = Math.abs(aim2.clone().normalize().dot(V(-st.dir.z, 0, st.dir.x))) < 0.06;
        dash(st.pos, st.pos.clone().addScaledVector(st.dir, aim2.length()), sm(ns - 0.4, ns, lt), lined ? "#5dff8a" : "#ffffff", { arrow: true, seg: [18, 16], w: 7 }); }
      else dash(orbitPos(p, aRel), q.c, 1, "#5dff8a", { arrow: true, seg: [18, 16], w: 7, flow: lt * 60 });
      return { post: POST(), capY: H * 0.88 };
    },

    // 8. The whole class laughed. Brask went purple.
    laugh(lt, sh) {
      const cam = use(HL); HL.setMood("deep"); HL.setRule("old", ["LET GO AT THE", "CLOSEST POINT"]); HL.focus(V(0, 0, 0), 14);
      const bk = wordAt(sh, "s8", /^brask/i, 0.55), pu = wordAt(sh, "s8", /^purple/i, 0.85);
      const [c, u] = cuts(lt, [bk - 0.12]);
      if (c === 0) {   // the class, faces to camera, in stitches (the window behind the camera)
        classAll(laughO(lt), lt); P(brask, { pos: BRASK_P, dir: -1, expr: "angry", props: { B: "pointer" }, armB: [0.8, 0.6], armA: [0.4, 0.4] });
        const k = clamp(u / 1.4); aim(cam, V(lerp(0.5, 0.1, k), 1.9, lerp(-2.0, -2.4, k)), V(-0.3, 1.0, 2.4), 52); hand(cam, 0.03, lt);
        kit.mark(V(-3.2, 2.6, 2), "HA!", u, "#ffffff", 110); kit.mark(V(2.6, 2.8, 2.2), "HAHA!", u - 0.15, "#ffffff", 110);
        return { post: POST() };
      }
      // Brask: fuming purple, steam, pointer snapped
      const f = sm(pu - 0.35, pu + 0.1, lt); P(braskHi, { pos: BRASK_P, dir: -1, expr: "angry", fume: f, props: { B: "pointer" }, armB: [1.2 + Math.sin(lt * 30) * 0.08 * f, 0.4], armA: [0.5, 0.9], bounce: f * Math.abs(Math.sin(lt * 25)) * 0.02 });
      classAll(laughO(lt), lt, [0, 1, 2, 5, 6]);
      const hd = head(braskHi); aim(cam, hd.clone().add(V(0.4, -0.3, 2.7)), hd.clone().add(V(0, 0.05, 0)), lerp(40, 32, eo((lt - pu) / 0.3))); shake(cam, 0.012 * f, lt);
      return { post: POST({ dof: dofTo(hd, 0.0012, 0.01) }), capY: H * 0.74 };
    },

    // 9. But she flew dead straight, right into the next orbit. Caught. No thruster.
    catch(lt, sh) {
      const cam = use(SP); SP.setMood("gold", { az: 0.3, el: 0.12 });
      const L = ev(EARLY_RUN, "launch"), C = ev(EARLY_RUN, "catch"), ca = wordAt(sh, "s9", /^caught/i, 0.6), nt = wordAt(sh, "s9", /^thruster/i, 0.9);
      // she lets go just before the shot starts and lands right on "caught"
      const rt = (x) => (x < ca ? lerp(L.t + 0.15, C.t, clamp(x / ca)) : C.t + (x - ca)), st = EARLY_RUN.sample(rt(lt));
      ride(novaPod, novaHi, st, lt, { pose: { expr: lt > ca ? "happy" : "determined", armA: lt > ca ? [2.6, 0.2] : [0.5, 0.6], armB: lt > ca ? [2.6, 0.2] : [0.5, 0.6] } });
      SP.focus(st.pos, 24);
      const [c, u] = cuts(lt, [ca - 0.05]);
      if (c === 0) {   // low chase cam along a dead-straight line, planet 1 growing ahead
        chase(cam, st, { back: 6.5, up: 2.4, side: 0.7, ahead: 8, fov: 50 }); hand(cam, 0.02, lt);
        dash(st.pos.clone().addScaledVector(st.dir, 1.2), CHAIN[1].c, 1, "#5dff8a", { seg: [14, 18], w: 6, flow: lt * 120 });
        return { post: POST(), capY: H * 0.84 };
      }
      // caught: the ring lights up; the gauge, still full
      const q = CHAIN[1], a = Math.atan2(st.pos.z - q.c.z, st.pos.x - q.c.x) - 0.6;
      aim(cam, q.c.clone().add(V(Math.cos(a) * (q.R + 6.5), 3.4, Math.sin(a) * (q.R + 6.5))), st.pos.clone().add(V(0, 0.4, 0)), 44); shake(cam, 0.05 * decay(u, 0, 0.35), lt);
      kit.burst(st.pos, u / 0.5, 120, "#7cf2ff"); label(st.pos.clone().add(V(0, 2.1, 0)), "CAUGHT!", u, "#7cf2ff", 104);
      gauge(st.pos.clone().add(V(0, 1.0, 0)), 3, sm(nt - 0.5, nt - 0.2, lt), { dy: 120 });
      return { post: POST(), fx: { flash: flashAt(u, 0) * 0.5 }, capY: H * 0.84 };
    },

    // 10. Again. And again. Five clean hops!
    streak(lt, sh) {
      const cam = use(SP); SP.setMood("gold", { az: 0.3, el: 0.12 });
      const ag = wordAt(sh, "s10", /^again/i, 0.2, 0), fv = wordAt(sh, "s10", /^five/i, 0.6);
      const cs = EARLY_RUN.events.filter((e) => e.type === "catch");   // catches 1..6
      const [c, u] = cuts(lt, [fv * 0.45, fv - 0.15]);
      const hit = (j, x) => cs[j].t + x;   // time around the j-th catch
      const st = EARLY_RUN.sample(c === 0 ? hit(1, u - 0.25) : c === 1 ? hit(2, u - 0.25) : hit(4, u - 0.1));
      ride(novaPod, nova, st, lt, { pose: { expr: c === 2 ? "happy" : "grin", armA: c === 2 ? [2.7, 0.2] : [0.5, 0.6], armB: c === 2 ? [2.6, 0.2] : [2.0, 0.1] } });
      SP.focus(st.pos, 24);
      const pl = CHAIN[st.planet >= 0 ? st.planet : 2], sd = c === 1 ? -1 : 1;
      const on = awayN(st); aim(cam, st.pos.clone().addScaledVector(on, 7.5).addScaledVector(st.dir, -3 * sd).add(V(0, 3.5 + c * 0.6, 0)), st.pos.clone().lerp(pl.c, 0.3), 46); void sd; shake(cam, 0.04 * decay(u, 0.25, 0.3), lt);
      kit.burst(st.pos, (u - 0.25) / 0.45, 110, "#7cf2ff");
      if (c === 2) { pop(st.pos.clone().add(V(0, 1.8, 0)), "5 CLEAN HOPS!", u * 1.2, "#7cf2ff", 96); kit.sparkle(st.pos, lt, 1, 220); }
      return { post: POST(), fx: { flash: flashAt(u, c === 2 ? 0.1 : 0.25) * 0.35 }, capY: H * 0.85 };
    },

    // 11. Final test: the longest chain in the system. (the big one: the whole chain winding off into the nebula)
    wide(lt, sh) {
      const cam = use(SP); SP.setMood("nebula", { az: 0.9, el: 0.1 });
      const k = ease(clamp(lt / sh.dur));
      const s0 = NOVA_RUN.sample(0.4 + lt * 0.3), s1 = REX_RUN.sample(0.4 + lt * 0.3);
      SP.board.visible = true; ride(novaPod, nova, s0, lt); ride(rexPod, rex, s1, lt, { pose: { expr: "smug" } });
      SP.focus(V(10, 0, -150), 220);
      const kk = eo(clamp((lt - 0.5) / Math.max(0.5, sh.dur - 0.6)));   // on the board, then a huge crane up and back over the whole chain
      aim(cam, V(lerp(-2.6, -34, kk), lerp(7.2, 95, kk), lerp(21.5, 70, kk)), V(lerp(-3, 8, kk), lerp(6.6, -10, kk), lerp(6, -170, kk)), lerp(58, 56, kk));
      return { post: POST(), exposure: 1.04, capY: H * 0.2 };
    },

    // 12. Brask's best student did it by the book. His thrusters were gone by the fourth planet.
    rex(lt, sh) {
      const cam = use(SP); SP.setMood("nebula", { az: 0.9, el: 0.1 }); 
      const bb = wordAt(sh, "s12", /^did$/i, 0.3) - 0.2, gn = wordAt(sh, "s12", /^out$/i, 0.6);
      const burns = REX_RUN.events.filter((e) => e.type === "burn"), L4 = ev(REX_RUN, "launch", 3);
      const [c, u] = cuts(lt, [bb + 0.1, gn - 0.25]);
      if (c === 0) {   // Rex, smug, the book under his arm... the by-the-book release
        const st = REX_RUN.sample(burns[0].t - 0.35 - Math.max(0, bb + 0.1 - lt) * 0.5); ride(rexPod, rexHi, st, lt, { pose: { expr: "smug", props: { A: "note" }, armA: [0.9, 1.2], armB: [0.5, 0.6] } });
        SP.focus(st.pos, 20); const hd = head(rexHi), d = st.dir, n = awayN(st);
        aim(cam, hd.clone().addScaledVector(d, 0.5).addScaledVector(n, 2.8).add(V(0, 0.8, 0)), hd.clone().add(V(0, -0.1, 0)), 40); hand(cam, 0.015, lt);
        return { post: POST({ dof: dofTo(hd, 0.0012, 0.01) }) };
      }
      if (c === 1) {   // three burns in quick succession: flame, swing, gauge emptying
        const seg = (gn - 0.25 - bb - 0.1) / 3, j = Math.min(2, Math.floor(u / seg)), uu = u - j * seg, st = REX_RUN.sample(burns[j].t - 0.15 + uu * 1.1);
        ride(rexPod, rex, st, lt, { pose: { expr: j < 2 ? "determined" : "worried", sweat: j / 2, armA: [1.4, 0.4], armB: [1.4, 0.4] } }); SP.focus(st.pos, 22);
        chase(cam, st, { back: 6.5, up: 2.6, side: j % 2 ? 2 : -2, ahead: 4, fov: 46 }); shake(cam, 0.05 * decay(uu, 0.15, 0.5), lt);
        gauge(st.pos.clone().add(V(0, 1.6, 0)), uu > 0.15 ? 2 - j : 3 - j, 1, { dy: -30, flash: decay(uu, 0.15, 0.3) });
        return { post: POST() };
      }
      // the fourth planet: he lets go by the book, taps for a thruster... nothing. Empty gauge, sweat.
      const st = REX_RUN.sample(L4.t - 0.2 + u * 0.9); ride(rexPod, rexHi, st, lt, { burn: 0, pose: { expr: u > 0.6 ? "shock" : "worried", sweat: 1, armB: [1.5 + Math.sin(lt * 22) * 0.3 * sm(0.4, 0.6, u), -0.1], armA: [0.5, 0.6] } });
      SP.focus(st.pos, 20); const hd = head(rexHi), d = st.dir, n = awayN(st);
      aim(cam, hd.clone().addScaledVector(d, 0.5).addScaledVector(n, 2.8).add(V(0, 0.9, 0)), hd.clone().add(V(0, 0.1, 0)), 42); hand(cam, 0.02, lt);
      gauge(hd.clone().add(V(0, 0.95, 0)), 0, 1, { dy: -40, sz: 1.4 }); label(hd.clone().add(V(0.9, 0.5, 0)), "click", sm(0.45, 0.55, u) * (1 - sm(0.9, 1.1, u)), "#ffffff", 60);
      return { post: POST({ dof: dofTo(hd, 0.0012, 0.01) }), capY: H * 0.74 };
    },

    // 13. Off he drifted, into deep space.
    drift(lt, sh) {
      const cam = use(SP); SP.setMood("nebula", { az: 0.9, el: 0.1 }); 
      const Lt = ev(REX_RUN, "lost"), st0 = REX_RUN.sample(Lt.t - 2.4 + lt * 1.3), st = { ...st0, dir: st0.dir };
      rexPod.rotation.z = 0; ride(rexPod, rex, st, lt, { tail: 0.25, pose: { expr: "cry", tears: 1, armA: [2.6, 0.3], armB: [2.6 + Math.sin(lt * 8) * 0.3, 0.3] } });
      
      SP.focus(st.pos, 20);
      // the camera stays put while he dwindles away
      const a0 = REX_RUN.sample(Lt.t - 2.4), anchor = a0.pos.clone().addScaledVector(a0.dir, -5).add(V(0, 2.6, 0)).addScaledVector(V(-a0.dir.z, 0, a0.dir.x), 2.2); aim(cam, anchor, st.pos.clone().add(V(0, 0.4, 0)), lerp(44, 34, clamp(lt / sh.dur)));
      label(st.pos.clone().add(V(0, 1.8, 0)), "HEEELP", sm(0.4, 0.7, lt), "#ffffff", 70);
      return { post: POST() };
    },

    // 14. Nova never touched hers. Twenty planets, all clean.
    win(lt, sh) {
      const cam = use(SP); SP.setMood("nebula", { az: 0.9, el: 0.1 }); 
      const tw = wordAt(sh, "s14", /^twenty/i, 0.55), cl = wordAt(sh, "s14", /^clean/i, 0.9);
      const cs = NOVA_RUN.events.filter((e) => e.type === "catch");
      const [c, u] = cuts(lt, [tw - 0.15]);
      if (c === 0) {   // Nova close, gauge full over her head, hop after hop in a rush
        const st = NOVA_RUN.sample(cs[8].t - 1.2 + u * 2.2); ride(novaPod, novaHi, st, lt, { pose: { expr: "grin", armB: [2.1, 0.1] } }); SP.focus(st.pos, 22);
        chase(cam, st, { back: 4.6, up: 1.6, side: 1.4, ahead: 5, fov: 46 }); hand(cam, 0.02, lt);
        gauge(st.pos.clone().add(V(0, 1.7, 0)), 3, 1, { dy: -30 });
        return { post: POST() };
      }
      // a rising crane over the whole chain: her trail of catches lighting up planet by planet to the gold ring; 20
      const k = eo(u / (sh.dur - tw + 0.15)), n = Math.min(20, 9 + Math.floor(k * 11.99)), st = NOVA_RUN.sample(lerp(cs[8].t, cs[19].t + 0.6, k));
      ride(novaPod, nova, st, lt); SP.focus(st.pos, 40);
      for (let i = 1; i <= 20; i++) { const o = SP.planets[i].userData.orbit; o.userData.mat.color.set(i <= n ? 0xffd23d : 0x7cf2ff); }
      chase(cam, st, { back: lerp(7, 12, k), up: lerp(3.5, 7, k), side: lerp(2, 3, k), ahead: lerp(3, 4, k), fov: 52 });
      label(st.pos.clone().add(V(0, 2.6, 0)), String(n), 1, "#ffd23d", 130);
      if (n >= 20) { kit.confetti(lt, sm(cl - 0.2, cl + 0.1, lt)); kit.burst(CHAIN[20].c, (u - 0.3) / 0.6, 200, "#ffd23d"); }
      return { post: POST() };
    },

    // 15. The next morning, rule one had changed.
    morning(lt, sh) {
      const cam = use(HL); HL.setMood("gold", { az: -1.6, el: 0.08 }); HL.focus(V(0, 0, 0), 14);
      const ch = wordAt(sh, "s15", /^changed/i, 0.8);
      HL.setRule("new", ["LET GO", "EARLY"]);
      P(brask, { pos: V(5.4, 0, -3.4), dir: 1, expr: "worried", armB: [1.6, -0.1], armA: [0.4, 0.4], props: { B: "pointer" } });
      P(nova, { pos: V(3.8, 0, -2.6), dir: 1, expr: "grin", armA: [2.4, 0.1], armB: [0.4, 0.4] });
      classAll(cheerO(lt), lt);
      const k = ease(clamp(lt / sh.dur)); aim(cam, V(lerp(2.0, 3.4, k), lerp(2.8, 3.4, k), lerp(8.0, 5.4, k)), V(lerp(5.6, 6.6, k), lerp(2.6, 3.4, k), -5.2), 50); hand(cam, 0.015, lt);
      kit.sparkle(V(7.4, 4.6, -5.8), lt, sm(ch - 0.3, ch, lt), 260);
      return { post: POST() };
    },
  };
  const XF = {};
  for (const key of Object.keys(SH)) { const f = SH[key]; SH[key] = (lt, sh, t) => { SP.tick(t); HL.tick(t); SP.board.visible = false; SP.planets.forEach((pl) => (pl.visible = pl.userData.orbit.visible = true)); SP.planets.forEach((pl) => pl.userData.orbit.userData.mat.color.set(0x7cf2ff)); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "LET GO EARLY", chips: [["ORBIT HOP", "#7cf2ff"]], tFree: wt(a, /^let/i), genres: [wt(a, /^orbit/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  // the clean look: no film grain on these frames, a light vignette
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); r.fx = { ...r.fx, grain: 0, vignette: Math.min(r.fx.vignette ?? 0.28, 0.22) }; if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
