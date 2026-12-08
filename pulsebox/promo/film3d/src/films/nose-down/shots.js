// NOSE DOWN. Every spring the village races gliders off the big hill, and the miller's son wins every time: pull the
// nose up, climb as high as you can, float down past everyone. The smallest girl in the village flies with her nose
// low, and everyone laughs ("Up is how you fly. Down is how you crash."). Race day: he pulls up, higher, higher...
// his glider just stops, and drops like a stone (into the haystack by his father's mill). She sails right over him,
// all the way down the valley and over the finish. Why: a wing only lifts while the air flows smoothly over its top;
// tip it up too steep and the air tears away, the lift is gone: a stall. The way out: point the nose down. Next
// spring he asks her for one lesson: "Point it at the ground" (the last frame is the first frame: the film loops).
// End card: Sky Derby on Pulsebox, where pulling up too hard stalls you too.
// Drawn people (paperfolk.js) in a cel-shaded 3D valley (gliderhill.js). The why-shots draw the real potential flow
// around a Joukowski wing (the same shape as the big wooden wing on the hilltop), traced live for each angle.
import * as THREE from "three";
import { createGliderHill, makeGlider, LAUNCH, HAY, MILL, FIN, EXPL, JK } from "../../sets/gliderhill.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const ei = (k) => Math.pow(clamp(k), 2.2);

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const SON = { ...BIG, h: 1.3, headR: 0.29, bw: 0.5, bh: 0.5, top: "#f4eee2", bottom: "#4a5a7a", split: 0.3, pattern: "vest", patC: "#c8323a", belt: "#4a3020",
  hat: "cap", hatC: "#ece4d2", hair: "tuft", hairC: "#8a5a2a", brows: "#2a2222" };
const GIRL = { ...BIG, h: 1.02, headR: 0.27, bw: 0.42, bh: 0.38, top: "#f2c43a", bottom: "#3a5a8a", split: 0.36, pattern: "overalls", patC: "#3a5a8a",
  hat: "none", hair: "pigtails", hairC: "#c8642a", freckles: true, brows: "#5a3a22" };
const CLOTH = ["#2f6a4a", "#7a2a4a", "#c8963a", "#4a3a7a", "#a84a2a", "#2a5a7a", "#6a2a2a", "#3a6a6a", "#8a6aa8", "#4a7a3a"];
const VILL = (i) => ({ ...BIG, h: 1.24 + (i % 3) * 0.05, headR: 0.28, bw: 0.5 + (i % 2) * 0.06, bh: 0.6, top: CLOTH[i % CLOTH.length], bottom: i % 2 ? "#4a3a2a" : CLOTH[(i + 3) % CLOTH.length], split: i % 2 ? 0.28 : 0, pattern: ["vest", "buttons", "apron", "stripes", "plaid"][i % 5], patC: "#f2ece0", apron: "#f4efe4", belt: "#4a3020",
  hat: ["farmer", "none", "bonnet", "cap", "none", "boater", "bowler", "none", "farmer", "none"][i % 10], hatC: ["#c9a560", "#000", "#f2e8d8", "#5a2a2a", "#000", "#e6cf8a", "#2a2a30", "#000", "#b89550", "#000"][i % 10], band: "#8a2a2e",
  hair: ["sides", "bun", "long", "tuft", "curly", "none", "none", "ponytail", "sides", "bangs"][i % 10], hairC: ["#2a2222", "#cfcac6", "#6a3a22", "#2a2222", "#3a2a22", "#000", "#000", "#c8a050", "#5a3a22", "#2a2222"][i % 10],
  mustache: [null, null, null, "#3a2a22", null, "#6a6a6a", "#2a2222", null, "#8a8a8a", null][i % 10], brows: "#2a2222", old: i % 4 === 1 });

export async function makeShots(renderer, tl) {
  const G = await createGliderHill(renderer);
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { reachA: 1, reachB: 1, ...o });   // (arm reach persists in the rig: reset it unless a pose sets it)
  const at = G.at;
  const son = mk(SON, { res: 1.6 }), girl = mk(GIRL, { res: 1.6 }), sonHi = mk(SON, { res: 3 }), girlHi = mk(GIRL, { res: 3 });
  const folk = Array.from({ length: 10 }, (_, i) => mk(VILL(i), { res: 1.0 }));
  // the gliders: his red-and-white stripes, her small patched blue one, three other racers
  const add = (g) => { G.scene.add(g); g.visible = false; celShade({ scene: g }); return g; };
  const gS = add(makeGlider({ colors: ["#e8323a", "#fff4e0"], span: 3.6, nose: 2.4, scale: 0.62 }));
  const gG = add(makeGlider({ colors: ["#5ab4e8"], span: 2.8, nose: 1.95, patches: [[-1.2, -0.25, 0.5, "#ffd23d"], [0.9, 0.2, 0.42, "#e8607a"], [0.3, -0.45, 0.36, "#8ad06a"], [-0.4, 0.55, 0.3, "#f2f2f2"]], scale: 0.55 }));
  const gO = [["#ff8a2a", "#ffd23d"], ["#8a5ad8"], ["#3ab85a", "#f2f2f2"], ["#f2f2f2", "#3a8ae8"]].map((c) => add(makeGlider({ colors: c, span: 3.2, nose: 2.2 })));
  const allG = [gS, gG, ...gO];
  // hay bits flying out of the haystack, confetti over the finish is drawn
  const hayBits = Array.from({ length: 40 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), new THREE.MeshToonMaterial({ color: 0xf0c850 })); m.visible = false; G.scene.add(m); return m; });
  kit.onReset(() => { G.ramp.visible = true; G.flags.forEach((f) => (f.visible = true)); allG.forEach((g) => (g.visible = false)); hayBits.forEach((m) => (m.visible = false)); G.cup.visible = false; G.hay.scale.set(1, 1, 1); });
  const arrow = (p, up, k, col) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = ease(clamp(k * 2.5)) * 1.0, d = up ? -1 : 1; g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = clamp(k * 4);
    g.beginPath(); g.moveTo(-26, -d * 90); g.lineTo(26, -d * 90); g.lineTo(26, d * 10); g.lineTo(62, d * 10); g.lineTo(0, d * 95); g.lineTo(-62, d * 10); g.lineTo(-26, d * 10); g.closePath();
    g.lineJoin = "round"; g.lineWidth = 16; g.strokeStyle = "#1d1b1f"; g.stroke(); g.fillStyle = col; g.fill(); g.restore(); });
  const POST = (o = {}) => ({ grade: { grain: 0.035, warm: o.warm ?? 0.35, ca: 0.25 }, ...(o.dof ? o.dof : {}) });

  // ---- places: the ramp (+z behind it is the hilltop, the valley is down -z)
  const R0 = G.ramp.position.clone();
  const deck = (x, z) => R0.clone().add(V(x, 0.3 + 0.2 * Math.min(0, z), z));   // a point on the ramp deck (flat top for z > 0)
  const LIP = -6.1, lipY = deck(0, LIP).y;
  // a pilot standing with the glider held up over the head
  const HT = { son: SON.h, girl: GIRL.h }, FEET = { son: 1.25 * 0.62 + SON.h * 0.92, girl: 1.25 * 0.55 + GIRL.h * 0.92 };
  const holdG = (g, feet, who, pitch = 0, yaw = Math.PI, roll = 0) => { g.visible = true; g.userData.pose(feet.clone().add(V(0, 1.25 * g.userData.scale + HT[who] * 0.92 + 0.05, 0)), pitch, yaw, roll); return g; };
  // hanging under a flying glider: the drawn person's feet are straight below the hang point
  // hanging from a flying glider: both hands on the control bar, the pilot fixed to the A-frame so the whole rig pitches together.
  // First placed straight under the bar (so marks drawn this frame land right); once the camera is set (route update) the figure is
  // tipped in the picture plane to match the A-frame as seen on screen, and moved so the hands stay on the bar.
  // arms straight up and long enough that the hands grip the bar just above the head: the pilot hangs wholly below the triangle
  const ARM_A = [2.84, 0.05], ARM_B = [2.88, 0.04], pilots = [];
  const shY = (S) => S.h - S.headR * 1.72 - S.bh - 0.02 + S.bh * 0.82;
  const reachOf = (S) => (S.h + 0.12 - shY(S)) / (-(Math.cos(ARM_A[0]) + Math.cos(ARM_B[0])) / 2 * 0.42 * S.bh - (Math.cos(ARM_A[0] + ARM_A[1]) + Math.cos(ARM_B[0] + ARM_B[1])) / 2 * 0.4 * S.bh);
  const handY = (c) => c.spec.h + 0.12;
  const barOf = (g) => { g.updateMatrixWorld(true); return { bar: g.localToWorld(V(0, -1.25, 0.55)), top: g.localToWorld(V(0, 0.5, 0.25)) }; };
  const hang = (c, g, who, o = {}) => { const { bar } = barOf(g); pilots.push([c, g]); const R = reachOf(c.spec); return P(c, { pos: bar.clone().add(V(0, -handY(c), 0)), dir: o.dir ?? 1, ...o, armA: ARM_A, armB: ARM_B, reachA: R, reachB: R }); };
  kit.onReset(() => (pilots.length = 0));
  const fixPilots = (set) => {
    const cam = set.camera; cam.updateMatrixWorld(true);
    kit.all.forEach((c) => { const b = c.group.children.find((m) => m.geometry && m.geometry.type === "CircleGeometry"); if (b) b.visible = true; });
    pilots.forEach(([c, g]) => {
      const { bar, top } = barOf(g), a = bar.clone().project(cam), b = top.clone().project(cam), asp = cam.aspect || 9 / 16;
      const ux = (b.x - a.x) * asp, uy = b.y - a.y, r = uy > 0.02 ? Math.max(-1.3, Math.min(1.3, Math.atan2(-ux, uy))) : 0, hy = handY(c), th = c.card.rotation.y;
      const xA = V(Math.cos(th), 0, -Math.sin(th));
      c.group.position.copy(bar).add(xA.multiplyScalar(hy * Math.sin(r))).add(V(0, -hy * Math.cos(r), 0)); c.card.rotation.z = r;
      const bl = c.group.children.find((m) => m.geometry && m.geometry.type === "CircleGeometry"); if (bl) bl.visible = false; });
  };
  // flight paths down the valley (z decreasing). Hers: a long flat glide, nose down; it reaches the finish just over the banner.
  const gStart = deck(0, LIP).add(V(0, FEET.girl, 0)), finTop = FIN.clone().add(V(0, 0, 0)); finTop.y = G.heightAt(FIN.x, FIN.z) + 11.2;
  const girlAt = (s) => { const u = clamp(s / (gStart.z - finTop.z)); return V(lerp(gStart.x - 1.5, finTop.x, u) + Math.sin(u * 5) * 6 * Math.sin(u * Math.PI), lerp(gStart.y, finTop.y, 1 - Math.pow(1 - u, 4)), gStart.z - s); };
  const GIRL_PITCH = -0.26;
  // his: up off the lip, climbing steeper and slower, to the point where it stalls
  const sStart = deck(2.2, LIP).add(V(0, FEET.son, 0)), STALL = sStart.clone().add(V(-3, 13, -26));
  const sonClimb = (k) => { const z = lerp(sStart.z, STALL.z, eo(k)), y = sStart.y + (STALL.y - sStart.y) * Math.pow(k, 1.35), x = lerp(sStart.x, STALL.x, k); return V(x, y, z); };
  const HAYTOP = at(HAY.x, HAY.z, 3.3), LEGS = 0.22;

  // ------------------------------------------------------------------ the opening frame (also the last frame: the loop)
  const gPos = () => deck(-0.6, 0.6), sPos = () => deck(-3.6, 2.4);
  const C0 = { pos: () => gPos().add(V(2.3, 1.15, 4.0)), look: () => gPos().add(V(-0.7, 1.25, -1.6)) };
  function launchScene(lt, sh, { last = false } = {}) {
    const cam = use(G); G.setMood("gold"); G.focus(R0, 26);
    const D = sh.dur, k = clamp(lt / D);
    if (!last) {
      // she stands at the top of the ramp, glider tipped nose down at the valley; then runs and goes
      const run0 = D * 0.28, off = D * 0.55, u = clamp((lt - run0) / (off - run0));
      const p0 = gPos(), pLip = deck(-0.8, LIP);
      if (lt < off) { const p = p0.clone().lerp(pLip, ei(u)); p.y = deck(p.x - R0.x, p.z - R0.z).y; P(girlHi, { pos: p, dir: -1, expr: "determined", walk: lt * 3.2, amt: u > 0 ? 0.7 : 0, armA: [2.4, 0.25], armB: [2.45, 0.2] }); holdG(gG, p, "girl", lerp(-0.22, -0.3, u), Math.PI + 0.12); }
      else { const s = (lt - off) * 11, p = girlAt(s); gG.visible = true; gG.userData.pose(p, GIRL_PITCH - 0.06 * Math.sin(clamp(s / 6) * Math.PI), Math.PI + 0.12, Math.sin(lt * 2) * 0.03); hang(girlHi, gG, "girl", { dir: -1, expr: "determined" }); }
      // the son beside her with his striped glider, smirking
      P(son, { pos: sPos(), dir: -1, expr: "smug", armA: [2.4, 0.25], armB: [2.45, 0.2] }); holdG(gS, sPos(), "son", 0.1, Math.PI - 0.1);
      const pos0 = C0.pos(), look0 = C0.look();
      if (lt < off) { const q = ease(clamp(lt / off)), gp = girlHi.group.position, tr = sm(run0, off, lt), lk = look0.clone().lerp(gp.clone().add(V(-0.3, 1.0, -1.8)), tr); aim(cam, pos0.clone().lerp(pos0.clone().add(V(-0.6, 0.2, -1.4)), q).add(gp.clone().sub(p0).multiplyScalar(0.55 * tr)), lk, lerp(38, 40, q)); hand(cam, 0.02, lt); return { post: POST({ dof: dofTo(head(girlHi), 0.0009, 0.009) }) }; }
      // follow her off the lip from behind and above: the whole valley in front, her nose pointed at it
      const q = ease(clamp((lt - off) / (D - off))), gp = gG.position;
      const pL = deck(-0.8, LIP), c1 = pos0.clone().add(V(-0.6, 0.2, -1.4)).add(pL.clone().sub(gPos()).multiplyScalar(0.55)), l1 = pL.clone().add(V(-0.3, 1.0, -1.8));
      aim(cam, c1.lerp(gp.clone().add(V(2.2, 1.6, 5.5)), q), l1.lerp(gp.clone().add(V(-0.4, -2.0, -12)), q), lerp(40, 46, q));
      return { post: POST({ dof: null }) };
    }
    // the loop: next spring, at the top of the ramp; he asks; she points down at the valley; we end on the first frame
    const pt = wordAt(sh, "s12", /^point/i, 0.6);
    P(girlHi, { pos: gPos(), dir: -1, expr: lt > pt ? "smile" : "neutral", armA: [2.4, 0.25], armB: lt > pt - 0.1 && lt < D - 0.35 ? [lerp(2.45, 0.8, sm(pt - 0.1, pt + 0.25, lt)), -0.2] : [2.45, 0.2] }); holdG(gG, gPos(), "girl", -0.22, Math.PI + 0.12);
    P(son, { pos: sPos(), dir: -1, expr: lt < pt ? "worried" : "smile", armA: [2.4, 0.25], armB: lt < pt ? [1.2 + Math.sin(lt * 3) * 0.1, 0.9] : [2.45, 0.2] }); holdG(gS, sPos(), "son", 0.1, Math.PI - 0.1);
    if (lt > pt && lt < D - 0.4) arrow(gPos().add(V(-1.0, 1.0, -1.0)), false, (lt - pt) / 0.6 * clamp((D - 0.4 - lt) / 0.3), "#ffd23d");
    const pos0 = C0.pos(), look0 = C0.look(), q = ease(k), from = V(-9, lipY + 5, 12);
    aim(cam, from.lerp(pos0, q), deck(0.5, 0).add(V(0, 1.2, 0)).lerp(look0, q), lerp(44, 38, q)); hand(cam, 0.02 * q, lt);
    return { post: POST({ dof: dofTo(head(girlHi), 0.0009, 0.009) }) };
  }

  // ------------------------------------------------------------------ the why: the flow around the wing
  const ex = G.ex, EX = ex.position.clone().add(V(0, JK.Y, 0.22));   // the wing's middle, on its front face
  // complex helpers for the Joukowski flow (in the circle plane), traced and mapped to the wing
  const trace = (alpha, y0, sep, lt, above = y0 > -0.05, probe = false) => {
    const a = JK.a, mx = JK.mx, my = JK.my, G0 = 4 * Math.PI * a * Math.sin(alpha + JK.beta), ca = Math.cos(alpha), sa = Math.sin(alpha);
    let zx = -7 * ca - y0 * sa, zy = -7 * sa + y0 * ca; const out = [];
    for (let i = 0; i < 1600; i++) {
      if (probe && zx > mx) return zy > my ? 1 : -1;
      const dx = zx - mx, dy = zy - my, r2 = dx * dx + dy * dy;
      // dW/dz = e^{-ia} - a^2 e^{ia} / (z-m)^2 + i G / (2 pi (z-m))
      const ix = (dx * dx - dy * dy) / (r2 * r2), iy = (-2 * dx * dy) / (r2 * r2);
      let wx = ca - a * a * (ca * ix - sa * iy), wy = -sa - a * a * (ca * iy + sa * ix);
      wx += (G0 / (2 * Math.PI)) * (dy / r2); wy += (G0 / (2 * Math.PI)) * (dx / r2);
      const vx = wx, vy = -wy, sp = Math.hypot(vx, vy) + 1e-6, step = 0.05;
      const q2 = zx * zx + zy * zy, px = (zx + zx / q2) * JK.S - JK.cx, py = (zy - zy / q2) * JK.S;
      // into the display frame: freestream horizontal (rotate by -alpha)
      out.push([px * ca + py * sa, -px * sa + py * ca]);
      if (out[out.length - 1][0] > 4.6) break;
      zx += (vx / sp) * step * Math.min(1, sp * 1.6 + 0.25); zy += (vy / sp) * step * Math.min(1, sp * 1.6 + 0.25);
    }
    // stalled: the lines over the top tear away at the nose and never come back down; they shake in the turbulent wake
    if (sep > 0 && above) { let mxY = -1e9, xm = 0; for (const p of out) { if (p[0] < -1.2 && p[1] > mxY) { mxY = p[1]; xm = p[0]; } }
      for (const p of out) { if (p[0] > xm) { const run = Math.max(p[1], mxY + (p[0] - xm) * 0.05 * (y0 < 0.5 ? 1 : 0.4)); p[1] = lerp(p[1], run + Math.sin(p[0] * 3 + lt * 9 + y0 * 5) * 0.12 * clamp((p[0] - xm) / 2), sep); } } }
    return probe ? (zy > my ? 1 : -1) : out.filter((p) => p[0] > -4.6);
  };
  // the dividing streamline (the one that hits the nose and splits over/under the wing), found by bisection; lines are placed
  // relative to it so the nearest pair hugs the top and bottom surfaces
  const divC = new Map();
  const divide = (alpha) => { const key = Math.round(alpha * 400); if (divC.has(key)) return divC.get(key); let lo = -1.2, hi = 1.2;
    for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (trace(alpha, m, 0, 0, false, true) > 0) hi = m; else lo = m; } const d = (lo + hi) / 2; divC.set(key, d); return d; };
  const W2S = (x, y) => kit.toScreen(EX.clone().add(V(x, y, 0)));
  const LINES = [-1.55, -1.0, -0.55, -0.22, -0.035, 0.035, 0.28, 0.62, 1.05, 1.55];
  function flowDraw(alpha, sep, lt, o = {}) {
    const lift = (o.lift ?? 1) * Math.max(0, Math.sin(alpha + JK.beta)) / Math.sin(0.1 + JK.beta) * (1 - sep);
    kit.draw((g) => {
      g.save(); g.lineCap = "round"; g.lineJoin = "round";
      const d0 = divide(alpha); LINES.forEach((off, li) => { const y0 = d0 + off, pts = trace(alpha, y0, sep, lt, off > 0).map(([x, y]) => W2S(x, y)); if (pts.length < 2) return; const top = off > 0 && off < 0.9;
        const path = () => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
        g.globalAlpha = 0.95; g.setLineDash([]); g.lineWidth = 15; g.strokeStyle = "#1d1b1f"; path(); g.stroke();
        g.lineWidth = 8; g.strokeStyle = top && o.hot ? `rgba(255,236,140,1)` : "#ffffff"; path(); g.stroke();
        // moving dashes: the air flowing left to right
        g.setLineDash([26, 54]); g.lineDashOffset = -lt * 160 - li * 23; g.lineWidth = 8; g.strokeStyle = top && sep > 0.3 ? "#ff8a6a" : "#7ad0ff"; path(); g.stroke(); });
      g.setLineDash([]);
      // the torn-away air: swirls tumbling off the top and down the back of the wing
      if (sep > 0.02) for (let i = 0; i < 7; i++) { const ph = (lt * 0.55 + i / 7) % 1, x = -0.8 + ph * 4.6, y = 0.38 + (i % 3) * 0.22 + Math.sin(i * 2.3) * 0.1 - ph * 0.14, [sx, sy] = W2S(x, y), rr = (22 + (i % 3) * 8) * (0.6 + ph * 0.6);
        g.globalAlpha = sep * Math.sin(ph * Math.PI); for (const [lw, c] of [[13, "#1d1b1f"], [6, "#ff8a6a"]]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); for (let j = 0; j <= 30; j++) { const a = -lt * 7 - j * 0.42 + i, r = rr * (1 - j / 34); j ? g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r) : g.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } g.stroke(); } }
      // the lift: a fat yellow arrow up from the wing, as long as the lift is big
      g.globalAlpha = 1; const L = Math.min(1.25, lift * (o.arrow ?? 1));
      if (L > 0.03) { const [bx0, by0] = W2S(-0.2, 0.14), [, by1] = W2S(-0.2, 0.14 + 1.5 * L), w = 30;
        g.beginPath(); g.moveTo(bx0 - w * 0.5, by0); g.lineTo(bx0 - w * 0.5, by1 + 52); g.lineTo(bx0 - w * 1.2, by1 + 52); g.lineTo(bx0, by1); g.lineTo(bx0 + w * 1.2, by1 + 52); g.lineTo(bx0 + w * 0.5, by1 + 52); g.lineTo(bx0 + w * 0.5, by0); g.closePath();
        g.lineWidth = 12; g.strokeStyle = "#1d1b1f"; g.stroke(); g.fillStyle = "#ffd23d"; g.fill();
        if (o.label) kit.ink(g, "LIFT", bx0 + w * 2.6, (by0 + by1) / 2 + 30, 58, "#ffd23d", -0.05); }
      g.restore(); });
  }
  function whyCam(cam, lt, D, o = {}) {
    G.ramp.visible = false; G.flags.forEach((f) => (f.visible = false));
    const k = ease(clamp(lt / D)), c = EX.clone().add(V(0.45, -0.55, 0));
    aim(cam, c.clone().add(V(lerp(o.x0 ?? 0.5, o.x1 ?? 0.2, k), lerp(-0.3, -0.2, k), lerp(o.z0 ?? 13.6, o.z1 ?? 12.6, k))), c.clone().add(V(0, 0.15, 0)), 44);
  }
  const teacher = (lt, o = {}) => P(girlHi, { pos: EX.clone().add(V(o.x ?? 1.9, -JK.Y, 2.4)), dir: -1, expr: o.expr ?? "smile", armB: o.armB ?? [1.9, -0.3], armA: o.armA ?? [0.3, 0.3], ...o.extra });

  const SH = {
    // 1. To win the glider race, she pointed her glider at the ground.
    hook(lt, sh) { return launchScene(lt, sh); },

    // 2. Every spring, the village raced gliders off the big hill, and the miller's son won every time.
    village(lt, sh) {
      const cam = use(G), D = sh.dur, ms = wordAt(sh, "s1", /^miller/i, 0.55); G.setMood("gold");
      if (lt < ms - 0.1) {   // from down in the fields: gliders streaming off the hill, the mill in front
        G.focus(V(-10, 10, -60), 70);
        allG.forEach((g, i) => { const s = 8 + i * 5 + lt * 9, p = girlAt(s); p.x += (i - 2.5) * 3; p.y += 8 + (i % 3) * 2.5; g.visible = true; g.userData.pose(p, -0.12, Math.PI + 0.2 * Math.sin(i), Math.sin(lt * 1.5 + i) * 0.08); });
        [son, girl, ...folk.slice(0, 4)].forEach((c, i) => hang(c, allG[i], i === 0 ? "son" : "girl", { dir: 1, expr: "happy" }));
        const k = ease(clamp(lt / ms)), c = allG.reduce((a, g) => a.add(g.position), V(0, 0, 0)).multiplyScalar(1 / allG.length); aim(cam, c.clone().add(V(lerp(10, 7, k), lerp(4, 3, k), lerp(-22, -18, k))), c.clone().add(V(0, -2.5, 2)), lerp(50, 46, k));
        return { post: POST({ warm: 0.4 }) };
      }
      // at the finish: the miller's son with the big gold cup over his head, the village cheering
      G.focus(FIN, 22); const f = at(FIN.x, FIN.z), l = lt - ms;
      P(sonHi, { pos: f.clone().add(V(0, 0, 4)), dir: 1, expr: "grin", armA: [2.35, 0.5], armB: [2.35, 0.5], bounce: Math.abs(Math.sin(lt * 7)) * 0.04 });
      G.cup.visible = true; G.cup.position.copy(f.clone().add(V(0, 1.38, 4.05))); G.cup.scale.setScalar(0.4); G.cup.rotation.y = lt;
      folk.forEach((c, i) => P(c, { pos: f.clone().add(V((i % 2 ? 1 : -1) * (1.6 + Math.floor(i / 2) * 0.9), 0, 4.6 + (i % 3) * 0.6)), dir: i % 2 ? -1 : 1, expr: i % 3 ? "happy" : "grin", armA: [2.6, 0.2], armB: i % 2 ? [2.6, 0.2] : [0.6, 0.6], bounce: Math.abs(Math.sin(lt * 8 + i)) * 0.05 }));
      if (G.finish) gS.visible = false;
      kit.confetti(l, clamp(l * 3));
      const k = ease(clamp(l / (D - ms))); aim(cam, f.clone().add(V(lerp(-1.4, -0.6, k), lerp(1.4, 1.6, k), lerp(11, 8.8, k))), f.clone().add(V(0, 2.0, 4)), 44);
      return { post: POST({ warm: 0.4, dof: dofTo(head(sonHi), 0.0007, 0.008) }), capY: H * 0.72 };
    },

    // 3. His trick: pull the nose up, climb as high as you can, and float down past everyone.
    trick(lt, sh) {
      const cam = use(G), D = sh.dur, pu = wordAt(sh, "s2", /^pull/i, 0.15), fl = wordAt(sh, "s2", /^float/i, 0.62); G.setMood("gold", { el: 0.26 });
      const base = V(0, 24, -150); G.focus(base, 60);
      // three other gliders cruising in a line; he pulls up from among them, climbs over, then floats down past them
      const vx = 7; gO.slice(0, 3).forEach((g, i) => { const p = base.clone().add(V(-10 + i * 7 - lt * vx * 0.15, -2 - i * 0.6 - lt * 0.5, -i * 3)); g.visible = true; g.userData.pose(p, -0.06, -Math.PI / 2, Math.sin(lt + i) * 0.05); hang(folk[i], g, "son", { dir: -1, expr: "neutral" }); });
      const up = sm(pu, pu + 0.9, lt) * (1 - sm(fl, fl + 0.6, lt)), climb = sm(pu, fl, lt), down = sm(fl, D, lt);
      const p = base.clone().add(V(-13 + lt * 3, -2 + climb * 9 - down * 12, 4.5)); gS.visible = true; gS.userData.pose(p, up * 0.7 - down * 0.12, -Math.PI / 2, 0);
      hang(son, gS, "son", { dir: -1, expr: lt < fl ? "determined" : "smug" });
      if (lt > pu && lt < fl) kit.lines(p.clone().add(V(-2.2, -2.4, 0)), lt, 0.8);
      const k = ease(clamp(lt / D)), ly = (p.y + base.y - 3.2) / 2, lx = p.x * 0.95 + (base.x - 3 - lt * 1.05) * 0.05; aim(cam, V(lx - lerp(6, 4, k), ly + lerp(6.5, 5.5, k), base.z + 12), V(lx, ly - 0.6, base.z + 2), 48);
      return { post: POST({ dof: dofTo(p, 0.0003, 0.005) }) };
    },

    // 4. So when the smallest girl in the village kept her nose low, they all laughed.
    girl(lt, sh) {
      const cam = use(G), D = sh.dur, la = wordAt(sh, "s3", /^laughed/i, 0.8); G.setMood("gold"); G.focus(R0, 24);
      const gp = deck(-0.8, 1.2);
      P(girlHi, { pos: gp, dir: -1, expr: lt < la ? "determined" : "frown", armA: [2.4, 0.25], armB: [2.45, 0.2] }); holdG(gG, gp, "girl", -0.32 + Math.sin(lt * 2) * 0.03, Math.PI + 0.1);
      const ring = [[2.2, 1.0], [3.4, 2.2], [-2.6, 1.6], [-3.8, 0.6], [1.6, 3.0], [-1.6, 3.2], [4.6, 0.8], [-4.8, 2.4]];
      folk.slice(0, 8).forEach((c, i) => { const lg = lt > la - 0.5; P(c, { pos: deck(ring[i][0], ring[i][1]), dir: ring[i][0] > 0 ? -1 : 1, expr: lg ? "laugh" : "smug", laughTears: lg ? 0.6 : 0, bounce: lg ? Math.abs(Math.sin(lt * 13 + i)) * 0.03 : 0, armA: lg ? [0.9, 1.6] : [0.4, 0.4], armB: lg && i % 2 ? [1.7, 0.1] : [0.5, 0.5], tilt: lg ? Math.sin(lt * 8 + i) * 0.1 : 0 }); });
      P(son, { pos: deck(2.9, -0.2), dir: -1, expr: lt > la - 0.5 ? "laugh" : "smug", laughTears: lt > la ? 0.8 : 0, bounce: lt > la - 0.5 ? Math.abs(Math.sin(lt * 14)) * 0.03 : 0, armA: [0.9, 1.6], armB: [1.6, 0.1] });
      const k = ease(clamp(lt / D)); aim(cam, gp.clone().add(V(lerp(1.0, 0.4, k), lerp(1.5, 1.25, k), lerp(8.6, 6.4, k))), gp.clone().add(V(0.2, 1.15, 0)), lerp(46, 42, k));
      return { post: POST({ dof: dofTo(head(girlHi), 0.0008, 0.009) }), capY: H * 0.74 };
    },

    // 5. Up is how you fly, he said. Down is how you crash.
    mock(lt, sh) {
      const cam = use(G), D = sh.dur, dn = wordAt(sh, "s4", /^down/i, 0.55), cr = wordAt(sh, "s4", /^crash/i, 0.85); G.setMood("gold"); G.focus(R0, 20);
      const sp = deck(2.0, 2.4), gp = deck(-1.4, 1.0);
      const armB = lt < dn - 0.1 ? [lerp(0.5, 2.45, sm(0.1, 0.4, lt)), -0.1] : [lerp(2.45, 0.55, sm(dn - 0.1, dn + 0.2, lt)), 0.1];
      P(sonHi, { pos: sp, dir: -1, expr: lt < dn ? "smug" : "grin", armA: armB, armB: [0.4, 0.4], tilt: lt > cr ? Math.sin((lt - cr) * 12) * 0.08 : 0 });
      P(girl, { pos: gp, dir: 1, expr: "frown", armA: [2.4, 0.25], armB: [2.45, 0.2] }); holdG(gG, gp, "girl", -0.3, Math.PI + 0.1);
      if (lt < dn) arrow(head(sonHi).add(V(0.68, 0.25, 0)), true, (lt - 0.3) / 0.5, "#ffffff");
      else arrow(head(sonHi).add(V(0.68, -0.25, 0)), false, (lt - dn) / 0.5, "#ff6a5a");
      if (lt > cr && lt < cr + 0.5) kit.burst(head(sonHi).add(V(0.62, -0.6, 0)), (lt - cr) / 0.5, 60, "#ff6a5a");
      const k = ease(clamp(lt / D)), hd = head(sonHi); aim(cam, hd.clone().add(V(lerp(0.6, 0.3, k), lerp(-0.2, -0.15, k), lerp(3.6, 3.0, k))), hd.clone().add(V(-0.25, -0.05, 0)), 40); hand(cam, 0.01, lt);
      return { post: POST({ dof: dofTo(hd, 0.0016, 0.014) }), capY: H * 0.76 };
    },

    // 6. On race day, they jumped.
    jump(lt, sh) {
      const cam = use(G), D = sh.dur, jp = wordAt(sh, "s5", /^jumped/i, 0.7); G.setMood("gold", { el: 0.22 }); G.focus(deck(0, -10), 26);
      const racers = [[son, gS, -1.8, "son"], [girl, gG, 2.8, "girl"], [folk[0], gO[0], -4.4, "son"], [folk[1], gO[1], 4.8, "son"]];
      racers.forEach(([c, g, x, who], i) => { const t0 = jp - 0.55 + i * 0.07, u = clamp((lt - t0 + 0.9) / 0.9), fly = lt - t0;
        if (fly < 0) { const p = deck(x, lerp(1.5, LIP, ei(u))); P(c, { pos: p, dir: 1, expr: "determined", walk: lt * 3.4, amt: 0.8, armA: [2.4, 0.25], armB: [2.45, 0.2] }); holdG(g, p, who, 0.05, Math.PI); }
        else { const p = deck(x, LIP).add(V(0, FEET[who] + fly * (who === "son" && c === son ? 1.6 : 0.2), -fly * 11)); g.visible = true; g.userData.pose(p, c === son ? 0.25 : c === girl ? -0.2 : 0, Math.PI, 0); hang(c, g, who, { expr: "determined" }); } });
      // low on the slope under the lip, looking up the ramp as they come off it over our heads
      const k = ease(clamp(lt / D)); aim(cam, deck(-7.5, LIP - 4).add(V(0, lerp(4.2, 4.6, k), 0)), deck(0.5, lerp(-2, LIP - 0.5, k)).add(V(0, lerp(0.8, 2.4, k), 0)).lerp(gG.position.clone().add(V(-0.5, -1.4, -3)), sm(jp - 0.2, jp + 0.4, lt)), lerp(46, 52, k));
      return { post: POST({ warm: 0.4 }) };
    },

    // 7. He pulled up. Higher. Higher.
    climb(lt, sh) {
      const cam = use(G), D = sh.dur, h1 = wordAt(sh, "s6", /^higher/i, 0.45); G.setMood("gold", { el: 0.22 }); G.focus(STALL, 40);
      const k = clamp(lt / D) * 0.92, p = sonClimb(k), pitch = lerp(0.35, 0.95, ease(k)); gS.visible = true; gS.userData.pose(p, pitch, Math.PI, Math.sin(lt * 6) * 0.02 * k);
      hang(sonHi, gS, "son", { dir: 1, expr: k < 0.5 ? "determined" : "grimace", sweat: k > 0.6 ? 1 : 0 });
      // her, far below and ahead, nose down and quick
      const s = 6 + lt * 11, gp = girlAt(s); gG.visible = true; gG.userData.pose(gp, GIRL_PITCH, Math.PI + 0.1, 0); hang(girl, gG, "girl", { dir: 1, expr: "determined" });
      kit.lines(head(sonHi).add(V(0.3, -1.4, 0.6)), lt, 0.7);
      // side on, a little below: the nose rising against the sky
      aim(cam, p.clone().add(V(7.5, lerp(3.2, 2.4, k), lerp(6, 4, k))), p.clone().add(V(0, -1.2, -1)), 46); hand(cam, 0.04, lt);
      return { post: POST({ dof: dofTo(p, 0.0002, 0.004) }) };
    },

    // 8. Then his glider just stopped, and dropped like a stone.
    stall(lt, sh) {
      const cam = use(G), D = sh.dur, st = wordAt(sh, "s7", /^stopped/i, 0.3), dr = wordAt(sh, "s7", /^dropped/i, 0.6); G.setMood("gold", { el: 0.22 }); G.focus(V(-6, 20, -45), 40);
      // creeping up the last bit, then nothing: it hangs there, nose to the sky, wobbles... and goes
      const pre = sonClimb(lerp(0.92, 1, sm(0, st, lt))), hangW = lt > st && lt < dr ? Math.sin((lt - st) * 14) * 0.08 * sm(st, st + 0.3, lt) : 0;
      const fall = clamp((lt - dr) / Math.max(0.6, D - dr - 0.45));
      let p = pre, pitch = lerp(0.95, 1.12, sm(0, st, lt)) + hangW, roll = hangW * 0.6;
      if (lt > dr) { p = STALL.clone().lerp(HAYTOP.clone().add(V(0, 2.2, 0)), ei(fall)); pitch = lerp(1.12, 0.85, fall) + Math.sin(lt * 23) * 0.03; roll = 0; }
      gS.visible = fall < 1; gS.userData.pose(p, pitch, Math.PI, roll);
      if (fall < 1) hang(sonHi, gS, "son", { dir: 1, expr: lt < st ? "grimace" : "shock", sweat: lt > st ? 1 : 0, armA: lt > dr ? [2.9, 0.3] : [2.4, 0.25], armB: lt > dr ? [2.6, 0.4] : [2.45, 0.2] });
      else { P(sonHi, { pos: HAYTOP.clone().add(V(0, LEGS, 0)), dir: 1, roll: Math.PI, expr: "shock", walk: lt * 8, amt: 0.6 }); }
      if (lt > st && lt < dr) kit.mark(head(sonHi).add(V(0.55, 0.55, 0)), "!", (lt - st) / 0.5, "#ffffff", 130);
      if (fall > 0 && fall < 1) kit.lines(head(sonHi).add(V(0, 0.8, 0)), lt * 2, 0.9);
      // the haystack bursts
      const hk = (lt - dr) / Math.max(0.6, D - dr - 0.45) - 1;
      if (hk > 0) { const l = hk * Math.max(0.6, D - dr - 0.45); hayBits.forEach((m, i) => { const a = i * 2.4, sp = 3 + (i % 5); m.visible = true; m.position.copy(HAYTOP).add(V(Math.cos(a) * sp * l, 1 + sp * 1.6 * l - 9 * l * l, Math.sin(a) * sp * l)); m.rotation.set(i + l * 9, i * 0.7, l * 5); });
        G.hay.scale.set(1 + 0.12 * Math.sin(Math.min(1, l * 3) * Math.PI), 1 - 0.15 * Math.sin(Math.min(1, l * 3) * Math.PI), 1 + 0.12 * Math.sin(Math.min(1, l * 3) * Math.PI)); if (l < 0.5) kit.burst(HAYTOP, l / 0.5, 90, "#ffd23d"); }
      // from the foot of the hill by the mill: looking up at him hanging there, then he comes straight down at us
      if (lt < dr + 0.2) { const k = ease(clamp(lt / (dr + 0.2))); aim(cam, STALL.clone().add(V(lerp(7.5, 6.6, k), lerp(1.4, 1.0, k), lerp(-3.0, -3.8, k))), STALL.clone().add(V(0, -0.8, -0.15)), 60); hand(cam, 0.02, lt); }
      else { const k = ease(clamp((lt - dr) / (D - dr))), cpos = HAYTOP.clone().add(V(7.5, 0.8, 12.5)), lk = p.clone().add(V(0, -1, 0)).lerp(HAYTOP.clone().add(V(0, 2.2, 0)), sm(0.7, 1.0, ei(fall))); const ch = sm(0.55, 0.95, ei(fall)); aim(cam, p.clone().add(V(7, -2.5, 10)).lerp(cpos.clone().add(V(-k * 0.8, 0, -k * 1.2)), ch), lk, lerp(44, 56, ch)); if (hk > 0 && hk < 0.25) shake(cam, 0.12, lt); }
      return { post: POST({ dof: null }) };
    },

    // 9. She sailed right over him, all the way down the valley, and over the finish.
    sail(lt, sh) {
      const cam = use(G), D = sh.dur, al = wordAt(sh, "s8", /^all/i, 0.35), ov = wordAt(sh, "s8", /^over$/i, 0.75), fn = wordAt(sh, "s8", /^finish/i, 0.85); G.setMood("gold", { el: 0.22 });
      // his legs sticking up out of the hay the whole time
      P(son, { pos: HAYTOP.clone().add(V(0, LEGS, 0)), dir: 1, roll: Math.PI, expr: "shock", walk: lt * 5, amt: 0.5 });
      // his glider in a heap by the stack
      gS.visible = true; gS.userData.pose(at(HAY.x + 4.2, HAY.z + 1.5, 0.9), -0.45, 2.2, 0.5);
      const ov2 = wordAt(sh, "s8", /^over$/i, 0.75);
      if (lt < al) {   // straight over the haystack
        G.focus(HAY, 30); const s = (HAY.z + 1 - gStart.z) * -1 + (lt - al * 0.5) * 11, gp = girlAt(s); gp.x = HAY.x + 0.6; gG.visible = true; gG.userData.pose(gp, GIRL_PITCH, Math.PI + 0.1, 0); hang(girlHi, gG, "girl", { dir: 1, expr: "smile" });
        aim(cam, HAYTOP.clone().add(V(-1.6, -2.2, 13 - lt * 0.6)), V(lerp(HAY.x, gp.x, 0.5), lerp(HAYTOP.y, gp.y, 0.6), HAY.z), 62);
        return { post: POST({ warm: 0.4 }) };
      }
      if (lt < ov2 - 0.15) {   // all the way down the valley: over the fields and the river
        const u = clamp((lt - al) / (ov2 - 0.15 - al)), s = lerp(140, 250, u), gp = girlAt(s); G.focus(gp.clone().setY(0), 50);
        gG.visible = true; gG.userData.pose(gp, GIRL_PITCH + 0.06, Math.PI + 0.12, Math.sin(lt * 2) * 0.05); hang(girlHi, gG, "girl", { dir: 1, expr: "happy" });
        aim(cam, gp.clone().add(V(lerp(7, 5, u), lerp(5, 4, u), lerp(9, 7, u))), gp.clone().add(V(-1, -2, -6)), 46);
        return { post: POST({ warm: 0.4 }) };
      }
      // and over the finish: the banner, the village cheering, confetti
      G.focus(FIN, 30); const l = lt - (ov2 - 0.15), s = (gStart.z - finTop.z) - 9 + l * 9, gp = girlAt(s); gG.visible = true; gG.userData.pose(gp, GIRL_PITCH + 0.1, Math.PI, 0); hang(girlHi, gG, "girl", { dir: 1, expr: lt > fn ? "laugh" : "happy", laughTears: 0 });
      const f = at(FIN.x, FIN.z); folk.slice(0, 7).forEach((c, i) => P(c, { pos: f.clone().add(V((i % 2 ? 1 : -1) * (1.3 + Math.floor(i / 2) * 0.9), 0, -6 - (i % 3) * 1.1)), dir: i % 2 ? -1 : 1, expr: lt > fn - 0.3 ? "happy" : "surprised", armA: [2.7, 0.2], armB: [2.7, 0.2], bounce: lt > fn - 0.3 ? Math.abs(Math.sin(lt * 8 + i)) * 0.05 : 0 }));
      if (lt > fn - 0.2) kit.confetti(lt - fn, clamp((lt - fn + 0.2) * 3));
      const k = ease(clamp(l / (D - (ov2 - 0.15)))); aim(cam, f.clone().add(V(lerp(-2.5, -1.5, k), lerp(1.7, 2.0, k), lerp(-22, -19, k))), f.clone().add(V(0, lerp(5.6, 4.8, k), lerp(2, -2, k))), 50);
      return { post: POST({ warm: 0.45 }) };
    },

    // 10. Here's why. A wing only lifts while the air flows smoothly over its top.
    why1(lt, sh) {
      const cam = use(G), D = sh.dur, sm1 = wordAt(sh, "s9", /^smoothly/i, 0.7); G.setMood("gold", { az: -1.0, el: 0.3 }); G.focus(EX, 12);
      const a = 0.1; ex.userData.pitch(a);
      flowDraw(a, 0, lt, { hot: lt > sm1 - 0.2, arrow: sm(0.3, 1.2, lt), label: true });
      teacher(lt, { expr: "smile", armB: [1.9, -0.3] });
      whyCam(cam, lt, D);
      return { post: POST({ dof: dofTo(EX, 0.0003, 0.004) }), capY: H * 0.82 };
    },

    // 11. Tip it up too steep, and the air tears away. The lift is just gone. Pilots call it a stall.
    why2(lt, sh) {
      const cam = use(G), D = sh.dur, tp = wordAt(sh, "s10", /^tip/i, 0.05), te = wordAt(sh, "s10", /^tears/i, 0.35), gn = wordAt(sh, "s10", /^gone/i, 0.6), sl = wordAt(sh, "s10", /^stall/i, 0.92);
      G.setMood("gold", { az: -1.0, el: 0.3 }); G.focus(EX, 12);
      const a = lerp(0.1, 0.42, ease(sm(tp, te, lt))); ex.userData.pitch(a);
      const sep = sm(te - 0.25, te + 0.35, lt);
      flowDraw(a, sep, lt, { arrow: 1 - sm(te, gn, lt) * 0.0 });
      if (lt > sl - 0.1) kit.mark(EX.clone().add(V(0.9, 1.9, 0)), "STALL!", (lt - sl + 0.1) / 0.6, "#ff6a5a", 120);
      teacher(lt, { expr: lt > te ? "shock" : "determined", armB: lt < te ? [2.1 + Math.sin(lt * 4) * 0.05, -0.2] : [2.7, 0.2], armA: lt > te ? [2.6, 0.2] : [0.3, 0.3] });
      if (lt > te && lt < te + 0.5) shake(cam, 0.02, lt);
      whyCam(cam, lt, D, { x0: 0.2, x1: 0.0, z0: 12.6, z1: 12.0 });
      return { post: POST({ dof: dofTo(EX, 0.0003, 0.004) }), capY: H * 0.82 };
    },

    // 12. And the way out of a stall? Point the nose down.
    why3(lt, sh) {
      const cam = use(G), D = sh.dur, pt = wordAt(sh, "s11", /^point/i, 0.55), dn = wordAt(sh, "s11", /^down/i, 0.85);
      G.setMood("gold", { az: -1.0, el: 0.3 }); G.focus(EX, 12);
      const u = ease(sm(pt, dn + 0.1, lt)), a = lerp(0.42, 0.06, u); ex.userData.pitch(a);
      flowDraw(a, 1 - sm(pt + 0.1, dn + 0.05, lt), lt, { hot: u > 0.9 });
      teacher(lt, { expr: u > 0.8 ? "happy" : "determined", armB: lt > pt - 0.2 ? [lerp(2.4, 1.2, u), -0.2] : [2.4, -0.2], extra: { x: 1.9 } });
      if (lt > dn + 0.3) kit.sparkle(EX.clone().add(V(0, 0.4, 0)), lt, sm(dn + 0.3, dn + 0.6, lt), 220);
      whyCam(cam, lt, D, { x0: 0.0, x1: -0.2, z0: 12.0, z1: 11.4 });
      return { post: POST({ dof: dofTo(EX, 0.0003, 0.004) }), capY: H * 0.82 };
    },

    // 13. Next spring, the miller's son asked her for one lesson. Point it at the ground, she said. (the first frame again)
    loop(lt, sh) { return launchScene(lt, sh, { last: true }); },
  };
  const XF = { village: 0.4, trick: 0.4, girl: 0.4, jump: 0.35, sail: 0.25, why1: 0.5, loop: 0.5 };
  for (const k of Object.keys(SH)) { const f = SH[k]; SH[k] = (lt, sh, t) => { G.flutter(t); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { update: (set) => fixPilots(set), CAPY: { hook: 0.4, loop: 0.4, trick: 0.7, climb: 0.74, stall: 0.2, sail: 0.7, jump: 0.74 }, cta: { at: (a, b, wt) => ({ freeText: "PULL UP TOO HARD: STALL", chips: [["SKY DERBY", "#5ab4e8"]], tFree: a.t + 0.05, genres: [wt(a, /^sky/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
