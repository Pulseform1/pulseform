// TO SPACE (Sky Stack). Every time she missed, a piece of the tower fell on the town. A girl swears she'll stack a
// tower all the way to space, and the whole town laughs. The rule: anything hanging over the edge gets chopped off,
// and the chopped-off pieces come down on the town: the fruit stall, the mayor's cart, nearly the kid who laughed the
// loudest. So she slows down, watches the slab slide, and drops it dead on. Perfect, perfect, perfect: three in a row
// and her block grows. Then the tower shoots up, past the birds, through the clouds, into the dark stratosphere; it
// wobbles, the whole town holds its breath, and then... space. Down below, the leftovers are still falling.
// Chibi folk (paperfolk.js) in a cel-shaded market town (stacktown.js + celshade.js). Built for chaos: sub-cuts every
// second or so, impact frames, freezes, shakes, speed lines, crash zooms, a vertigo shot.
import * as THREE from "three";
import { createStacktown, TOWER, SLAB_H, ALT } from "../../sets/stacktown.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const ei = (k) => Math.pow(clamp(k), 2.2);
// time tricks: a freeze-frame of `hold` seconds at t0, and slow motion after t0
const freeze = (lt, t0, hold = 0.1) => (lt < t0 ? lt : lt < t0 + hold ? t0 : lt - hold);
const slow = (lt, t0, rate = 0.3) => (lt < t0 ? lt : t0 + (lt - t0) * rate);
// an impact frame: a white frame, a hot one, then gone
const flashAt = (lt, t0) => { const d = lt - t0; return d < 0 ? 0 : d < 0.045 ? 1 : d < 0.09 ? 0.55 : d < 0.16 ? 0.15 : 0; };
const decay = (lt, t0, len = 0.5) => (lt < t0 ? 0 : Math.max(0, 1 - (lt - t0) / len));
// sub-cuts inside a shot: which one we're in, and the time since it started
const cuts = (lt, ts) => { let i = 0; while (i < ts.length && lt >= ts[i]) i++; return [i, lt - (i ? ts[i - 1] : 0)]; };
// a vertigo / dolly zoom: keep a frame `w` wide at the target while the lens changes
const dolly = (cam, target, dir, w, fov) => { const d = w / (2 * Math.tan((fov * Math.PI) / 360)); aim(cam, target.clone().addScaledVector(dir.clone().normalize(), d), target, fov); };

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const GIRL = { ...BIG, h: 1.06, headR: 0.29, bw: 0.44, bh: 0.42, top: "#ffcf3a", bottom: "#3f6fa8", split: 0.42, pattern: "overalls", patC: "#3f6fa8",
  hat: "pilot", hatC: "#8a5a32", hair: "pigtails", hairC: "#c8642a", freckles: true, brows: "#7a3a1a" };
const MAYOR = { ...BIG, h: 1.42, headR: 0.3, bw: 0.66, bh: 0.78, top: "#3a3a5a", bottom: "#2a2a3a", split: 0, pattern: "buttons", patC: "#e8c35a", sash: "#c8323a",
  hat: "top", hatC: "#22222c", band: "#c8323a", hair: "sides", hairC: "#8a8a8a", mustache: "#6a6a6a", brows: "#5a5a5a", old: true };
const KID = { ...BIG, h: 1.12, headR: 0.29, bw: 0.48, bh: 0.46, top: "#3eb06a", bottom: "#2a3a5a", split: 0.4, pattern: "stripes", patC: "#f2ece0",
  hat: "cap", hatC: "#2a6ab0", hair: "spiky", hairC: "#3a2a22", brows: "#2a2222" };
const SELLER = { ...BIG, h: 1.3, headR: 0.29, bw: 0.62, bh: 0.62, top: "#e8a03a", bottom: "#4a4038", split: 0.3, pattern: "plain", apron: "#f2eee4",
  hat: "boater", hatC: "#e6cf8a", band: "#c8323a", hair: "tuft", hairC: "#3a2a22", mustache: "#3a2a22", brows: "#2a2222" };
const CROWD_C = ["#c8323a", "#3a6ab8", "#2f8a6a", "#e8a03a", "#7a4a8a", "#3a8aa8", "#b85a3a", "#5a7a3a", "#d8b05a", "#4a4a6a"];
const CROWD = (i) => ({ ...BIG, h: 1.26 + (i % 3) * 0.05 - (i % 5 === 4 ? 0.22 : 0), headR: 0.28, bw: 0.5 + (i % 2) * 0.06, bh: i % 5 === 4 ? 0.42 : 0.6,
  top: CROWD_C[i % 10], bottom: ["#2e3346", "#4a4038", "#3a3a46", "#24304a"][i % 4], split: 0.3, pattern: ["stripes", "buttons", "vest", "plain", "stripes", "suspenders", "plaid", "stripes", "apron", "dots"][i % 10],
  patC: i % 3 ? "#f2ece0" : "#24304a", apron: i % 10 === 8 ? "#f2eee4" : null,
  hat: ["cap", "none", "boater", "bonnet", "farmer", "none", "bowler", "cap", "none", "chef"][i % 10], hatC: ["#2a3a5a", "#000", "#e6cf8a", "#f2e0c8", "#d8b05a", "#000", "#3a3436", "#3a5a3a", "#000", "#ffffff"][i % 10], band: "#8a2a2e",
  hair: ["tuft", "bun", "none", "bangs", "sides", "pigtails", "none", "tuft", "bun", "sides"][i % 10], hairC: ["#3a2a22", "#2a2222", "#c8a050", "#6a3a22", "#8a8a8a", "#d8783a", "#2a2222", "#3a2a22", "#6a3a22", "#2a2222"][i % 10],
  mustache: [null, null, "#3a2a22", null, "#6a6a6a", null, "#2a2222", null, null, "#4a3226"][i % 10], brows: "#2a2222", freckles: i % 5 === 4, old: i % 4 === 3 });

// ------------------------------------------------------------------ places in the square
const BTN = V(4.3, 0, 5.2), GP = V(5.05, 0, 5.75);            // the big drop button, and where she stands at it
const STALL = V(9.2, 0, 0.6), STALL_HIT = V(8.7, 0, 0.6), SELLER_P = V(9.0, 0, 3.0);
const CART = V(-1.0, 0, -9.6), CART_HIT = V(-1.0, 0, -9.2), MAYOR_P = V(1.6, 0, -7.6);
const KID_P = V(-8.9, 0, 2.6), KID_HIT = V(-6.9, 0, 1.7);
const HITS = [STALL_HIT, CART_HIT, KID_HIT];
// the crowd: a ring round the square
const CROWD_AT = [[-6.5, 8.0], [-4.2, 9.6], [-1.6, 10.4], [1.4, 10.6], [7.8, 7.6], [10.6, 5.4], [-10.6, -2.6], [-9.2, -5.8], [6.0, -9.6], [9.4, -6.6],
  [-8.4, 5.6], [-2.9, 12.3], [3.4, 12.1], [6.2, 10.4], [12.2, 2.0], [-12.1, 1.2], [0.4, -12.4], [-5.4, -10.6]];

export async function makeShots(renderer, tl) {
  const St = await createStacktown(renderer);
  // the drop button: a yellow post with a big red mushroom top
  const btn = new THREE.Group(); btn.position.copy(BTN); St.town.add(btn);
  { const m = (g, c, y) => { const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); o.position.y = y; o.castShadow = o.receiveShadow = true; btn.add(o); return o; };
    m(new THREE.CylinderGeometry(0.3, 0.38, 0.95, 16), 0xffd23f, 0.47); m(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 20), 0x2a2a36, 0.98); btn.userData.cap = m(new THREE.SphereGeometry(0.36, 20, 10, 0, TAU, 0, Math.PI / 2), 0xff3030, 1.02); btn.userData.cap.material = new THREE.MeshBasicMaterial({ color: 0xff4038 }); btn.userData.cap.userData.isInk = true; }
  celShade(St);
  const mini = btn.clone(); mini.scale.setScalar(0.5); mini.visible = false; St.scene.add(mini);
  St.scene.updateMatrixWorld(true);
  const kit = makeKit(tl, { St }), { P, use, wordAt, dofTo, head, mk } = kit;
  const girl = mk(GIRL, { res: 1.6 }), girlHi = mk(GIRL, { res: 3 }), mayor = mk(MAYOR, { res: 1.6 }), kid = mk(KID, { res: 1.6 }), kidHi = mk(KID, { res: 3 }), seller = mk(SELLER, { res: 1.4 });
  const crowd = Array.from({ length: 18 }, (_, i) => mk(CROWD(i), { res: 1.0 }));
  const sx = (v) => v.clone().project(kit.cur.camera).x;
  const toward = (from, to) => (sx(to) >= sx(from) ? 1 : -1);
  const POST = (o = {}) => ({ grade: { grain: 0.035, warm: o.warm ?? 0.3, ca: o.ca ?? 0.25 }, ...(o.dof ? o.dof : {}) });
  // where she stands up top: near the front corner of the top slab (so a camera just outside can see her and the drop)
  const edge = (n, top) => { const s = TOWER[n - 1]; return V(s.x1 - 0.6 + (top.x - (TOWER[n - 1].x0 + TOWER[n - 1].x1) / 2), top.y, s.z1 - 0.6 + (top.z - (s.z0 + s.z1) / 2)); };
  // the rider camera: up and outside the top corner, looking down past her, so the slab's top and both edges are in frame and the tower drops away below
  const riderCam = (cam, g, k = 1, fov = 40) => aim(cam, g.clone().add(V(2.5 * k, 2.6 * k, 3.3 * k)), g.clone().add(V(-0.7, -0.55 * k, -0.7)), fov);
  const press = (k) => { btn.userData.cap.position.y = 1.02 - 0.12 * k; };

  // ---------------------------------------------------------------- what the town looks like after n chunks have landed
  const stallP = STALL.clone().add(V(0, 1.0, 0)), cartP = CART.clone().add(V(0, 1.0, 0));
  function wreck(n, { skip = -1 } = {}) {
    if (n >= 1 && skip !== 0) { St.setChunk(0, 1, STALL_HIT); St.stall.scale.set(1, 0.35, 1); St.fruitPile.visible = false; St.burstPool(St.fruitFly, stallP, 9, { seed: 1, speed: 6, up: 6 }); }
    if (n >= 2 && skip !== 1) { St.setChunk(1, 1, CART_HIT); St.cartBody.visible = false; St.wheels[0].position.set(2.6, 0.6, 1.8); St.wheels[0].rotation.set(Math.PI / 2, 0, 0.3); St.wheels[1].position.set(-2.2, 0.16, -0.8); St.wheels[1].rotation.set(0, 0, 0);
      St.burstPool(St.planks, cartP, 9, { seed: 2, speed: 5, up: 5 }); }
    if (n >= 3 && skip !== 2) St.setChunk(2, 1, KID_HIT);
  }
  kit.onReset(() => { St.clearFx(); St.chunks.forEach((m) => (m.visible = false)); St.liveHolder.visible = false; St.stall.scale.set(1, 1, 1); St.fruitPile.visible = true; St.cartBody.visible = true;
    St.wheels.forEach((w, i) => { w.position.set(0, 0.6, i ? 0.85 : -0.85); w.rotation.set(Math.PI / 2, 0, 0); }); St.cart.position.copy(CART); St.cart.rotation.set(0, 0, 0);
    St.chickens.forEach((c, i) => { c.position.set(-4 + i * 0.6, 0, -11.6 + (i % 2) * 0.5); c.rotation.set(0, 0, 0); }); St.birds.forEach((b) => (b.visible = false)); St.balloon.visible = false; St.sat.visible = false;
    St.setTower(6); press(0); mini.visible = false; St.slabs[12].scale.set(1, 1, 1); St.rubble.visible = false; St.bucket.visible = false; });

  // ---------------------------------------------------------------- 2D ink on top: speed lines, the chop line, a perfect ring
  // speed lines: short tapered wedges (thin at the inner end), few of them, only while something moves fast;
  // callers fade them out within 0.3 s. radial: around a point (crash zooms, impacts); streaks: along the motion
  const wedge = (g, x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 + nx, y1 + ny); g.lineTo(x1 - nx, y1 - ny); g.closePath(); g.fill(); };
  const radial = (k, { cx = W / 2, cy = H / 2, seed = 1, n = 24, col = "#ffffff", r0 = 420 } = {}) => kit.draw((g) => { if (k <= 0.02) return; const r = rng(seed); g.save();
    for (let i = 0; i < n; i++) { const a = r() * TAU, a0 = r0 + r() * 220, len = (120 + r() * 260) * (0.6 + 0.4 * k); g.globalAlpha = clamp(k * (0.6 + r() * 0.4)); g.fillStyle = i % 4 ? col : "#1d1b1f";
      const R0 = a0 + (1 - k) * 120; wedge(g, cx + Math.cos(a) * R0, cy + Math.sin(a) * R0, cx + Math.cos(a) * (R0 + len), cy + Math.sin(a) * (R0 + len), 8 + r() * 10); } g.restore(); });
  const streaks = (k, lt, { dir = 1, horiz = false, seed = 3, n = 16, speed = 2600 } = {}) => kit.draw((g) => { if (k <= 0.02) return; const r = rng(seed); g.save();
    for (let i = 0; i < n; i++) { const L = horiz ? W : H, x = (0.08 + r() * 0.84) * (horiz ? H : W), len = 80 + r() * 200, y = (((r() * (L + 400) + dir * lt * speed * (0.6 + r())) % (L + 400)) + (L + 400)) % (L + 400) - 200;
      g.globalAlpha = clamp(k * (0.55 + r() * 0.45)); g.fillStyle = i % 5 ? "#ffffff" : "#1d1b1f"; const w = 5 + r() * 7, t = -dir * len;   // thin end trails behind the motion
      if (horiz) wedge(g, y + t, x, y, x, w); else wedge(g, x, y - t, x, y, w); } g.restore(); });
  const ring = (p, k, col = "#fff4a8", sz = 1) => kit.draw((g) => { if (k <= 0 || k >= 1) return; const [x, y] = kit.toScreen(p); g.save(); g.globalAlpha = 1 - k; g.lineWidth = (34 * (1 - k) + 4) * Math.max(0.6, sz); g.strokeStyle = col;
    g.beginPath(); g.ellipse(x, y, (120 + 620 * eo(k)) * sz, (120 + 620 * eo(k)) * 0.42 * sz, 0, 0, TAU); g.stroke(); g.restore(); });
  // a dashed red line where the overhang will be cut
  const chopLine = (a, b, k, slash = 0) => kit.draw((g) => { if (k <= 0) return; const [x0, y0] = kit.toScreen(a), [x1, y1] = kit.toScreen(b); g.save(); g.lineCap = "round"; g.globalAlpha = clamp(k * 2);
    g.setLineDash([28, 20]); g.lineDashOffset = -k * 200; g.lineWidth = 12; g.strokeStyle = "#1d1b1f"; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.lineWidth = 7; g.strokeStyle = "#ff3a3a"; g.stroke();
    if (slash > 0 && slash < 1) { g.setLineDash([]); g.globalAlpha = 1 - slash; const ex = lerp(x0, x1, eo(slash * 1.4)), ey = lerp(y0, y1, eo(slash * 1.4)); g.lineWidth = 26; g.strokeStyle = "#ffffff"; g.beginPath(); g.moveTo(x0 - (x1 - x0) * 0.15, y0 - (y1 - y0) * 0.15); g.lineTo(ex, ey); g.stroke(); }
    g.restore(); });

  // ---------------------------------------------------------------- people
  const crowdAll = (o = {}, lt = 0, skip = []) => crowd.forEach((c, i) => { if (skip.includes(i)) return; const [x, z] = CROWD_AT[i], p = V(x, 0, z);
    const f = typeof o === "function" ? o(i, p) : o; P(c, { pos: p, dir: toward(p, V(0, 0, 0)), expr: "neutral", armA: [0.35, 0.3], armB: [0.35, 0.3], ...f }); });
  const laughO = (lt) => (i) => ({ expr: "laugh", laughTears: 0.5, bounce: Math.abs(Math.sin(lt * 11 + i)) * 0.04, armA: [0.6 + 0.2 * Math.sin(lt * 9 + i), 1.0], armB: [0.6, 1.0] });
  const cheerO = (lt) => (i) => ({ expr: "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.07, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });
  const panicO = (lt, from) => (i, p) => { const away = p.clone().sub(from).setY(0).normalize(); const q = p.clone().addScaledVector(away, lt * 2.4); return { pos: q, dir: toward(p, p.clone().add(away)), expr: i % 2 ? "shock" : "worried", walk: lt * 2.6 + i, amt: 1, armA: [2.4, 0.4], armB: [2.4, 0.4], bounce: Math.abs(Math.sin(lt * 13 + i)) * 0.05 }; };
  // a crowd reacting to a hit at `from`: a third point at it, a third duck with arms over their heads, a third run
  const reactO = (lt, from) => (i, p) => { const m = i % 3; if (m === 2) return panicO(lt, from)(i, p);
    if (m === 0) return { dir: toward(p, from), expr: i % 2 ? "shock" : "surprised", armB: [2.2, -0.2], armA: [0.5, 0.6], bounce: Math.abs(Math.sin(lt * 10 + i)) * 0.03 };
    return { expr: "worried", crouch: clamp(lt * 4), armA: [2.9, 1.2], armB: [2.9, 1.2], sweat: 1 }; };
  const lookUpO = (lt) => (i) => (i % 4 === 1 ? { expr: "surprised", look: [0, 0.6], armB: [2.6, -0.1], armA: [0.4, 0.5] } : { expr: i % 3 ? "surprised" : "worried", look: [0, 0.6], armA: [1.2, 1.5], armB: [1.2, 1.5] });
  // she taps the button
  const tapAt = (lt, at) => Math.exp(-Math.pow((lt - at) / 0.12, 2));
  const girlBtn = (lt, at, o = {}) => { const k = tapAt(lt, at); press(k); P(o.hi ? girlHi : girl, { pos: GP, dir: -1, expr: "determined", armB: [lerp(0.9, 1.5, k), lerp(0.5, -0.1, k)], armA: [0.4, 0.4], ...o }); };
  const chickensRun = (lt, from, k = 1) => St.chickens.forEach((c, i) => { const a = i * 1.1 + 0.3, d = lt * 3.2 * k; c.position.set(-4 + i * 0.6 + Math.cos(a) * d * 0.6 - d * 0.5, Math.abs(Math.sin(lt * 9 + i)) * 0.4 * k, -11.6 + Math.sin(a) * d * 0.5); c.rotation.y = -a; St.chick(c, k, lt + i, k); });

  // ---------------------------------------------------------------- a chunk coming down on the town (the big set piece)
  // q: which chunk (0 stall, 1 cart, 2 kid), k: 0..1 the fall (1 = impact), after: seconds since impact
  function smash(q, k, after, lt) {
    St.setChunk(q, k, HITS[q], { spin: 1 });
    if (after < 0) return;
    const at = HITS[q].clone().add(q === 2 ? V(0.8, 0, -0.6) : V(0, 0, 0));
    St.dust(at, after, { n: 18, size: q === 2 ? 0.75 : 0.95, spread: 3.8, seed: 3 + q, base: 0 });
    if (q === 0) { St.stall.scale.set(1, lerp(1, 0.35, eo(after / 0.12)), 1); St.fruitPile.visible = after < 0.02; St.burstPool(St.fruitFly, stallP, after, { seed: 1, speed: 6, up: 6 }); St.burstPool(St.planks, stallP, after, { n: 6, seed: 5, speed: 4, up: 4 }); }
    if (q === 1) { St.cartBody.visible = after < 0.02; St.burstPool(St.planks, cartP, after, { seed: 2, speed: 5, up: 5 }); const w = St.wheels[0], u = Math.min(after, 1.4); w.position.set(u * 2.2, 0.6, 0.85 + u * 1.4); w.rotation.set(Math.PI / 2, 0, -u * 6);
      St.wheels[1].position.set(-u * 1.6, Math.max(0.16, 0.6 + u * 2.2 - 6 * u * u), -0.85 - u * 0.4); St.wheels[1].rotation.set(Math.PI / 2 - u * 4, 0, 0); }
    if (q === 2) St.burstPool(St.bits, at.clone().add(V(0, 0.8, 0)), after, { n: 6, seed: 9, speed: 4, up: 4 });
  }

  // ---------------------------------------------------------------- the shots
  const SH = {
    // 1. Every time she missed, a piece of the tower fell on the town. (open mid-chaos)
    hook(lt, sh) {
      const D = sh.dur, cam = use(St); St.setSky(5); St.focus(V(0, 0, 0), 16); St.setTower(8);
      const [c, u] = cuts(lt, [1.25, 2.35]);
      if (c === 0) {   // the cart: a huge pink slab tumbles at the lens, the mayor dives, BANG
        const ti = 0.62, tt = freeze(u, ti, 0.08), k = clamp(0.35 + tt / ti * 0.65), af = tt - ti;
        St.setTower(9); wreck(1); smash(1, k, af, lt);
        const dive = clamp(af / 0.35); P(mayor, { pos: MAYOR_P.clone().add(V(1.4 * eo(dive), 0.45 * Math.sin(dive * Math.PI), 0.4 * dive)), dir: 1, roll: -dive * 1.2, expr: "shock", hatOff: clamp(af * 3), armA: [2.8, 0.3], armB: [2.8, 0.3] });
        chickensRun(Math.max(0, u - 0.2), CART);
        const cp = CART.clone().add(V(5.2, 1.1, -6.8)), look = St.chunkAt(1).lerp(CART.clone().add(V(0, 1.4, 0)), clamp(eo(u / ti) * 0.8 + (af > 0 ? 0.2 : 0)));
        aim(cam, cp, look, lerp(34, 44, eo(u / 0.4))); if (af > 0) shake(cam, 0.3 * decay(af, 0, 0.5), lt);
        if (af > 0) kit.burst(CART_HIT.clone().add(V(0, 1, 0)), af / 0.4, 260, "#ffffff");
        radial(0.8 * decay(u, 0, 0.3), { seed: 2, cy: H * 0.35 });
        return { post: POST(), fx: { flash: flashAt(u, ti) } };
      }
      if (c === 1) {   // wide: the square in chaos, the next piece coming down on the kid
        const k = clamp(0.2 + u / 1.3);
        St.setTower(9); wreck(2); St.setChunk(2, k, KID_HIT);
        chickensRun(u + 1, CART); crowdAll(reactO(u + 0.3, KID_HIT), u);
        P(kid, { pos: KID_P.clone().add(V(-u * 1.5, 0, 0)), dir: -1, expr: "shock", walk: u * 3, amt: 1, armA: [2.6, 0.3], armB: [2.6, 0.3] });
        P(seller, { pos: SELLER_P, dir: -1, expr: "shock", armA: [2.2, 1.2], armB: [2.2, 1.2] });
        const a = lerp(0.95, 0.7, u / 1.1);
        aim(cam, V(Math.sin(a) * 23, lerp(14, 11, u), Math.cos(a) * 23), V(-1.5, 5.5, 0), 42); hand(cam, 0.08, lt);
        St.dust(STALL_HIT, 0.5 + u * 0.4, { n: 8, size: 1.6, seed: 5, base: 16 });
        return { post: POST(), fx: { flash: flashAt(u, 0) * 0.4 } };
      }
      // her: at the button, sweating, as the dust rolls past; crash zoom
      St.setTower(9); wreck(2); St.setChunk(2, 1, KID_HIT); St.dust(KID_HIT, 0.25 + u * 0.4, { n: 12, seed: 7 });
      girlBtn(lt, -1, { hi: true, expr: "grimace", sweat: 1 });
      const hd = head(girlHi), z = eo(u / 0.18);
      aim(cam, hd.clone().add(V(lerp(3.2, 1.35, z), lerp(-0.1, -0.2, z), lerp(2.4, 1.0, z))), hd.clone().add(V(-0.1, -0.05, 0)), lerp(40, 34, z)); shake(cam, 0.03 * decay(u, 0, 0.4), lt);
      kit.sweat(hd.clone().add(V(0.25, 0.25, 0)), lt, 1); radial(0.9 * decay(u, 0, 0.3), { seed: 4 });
      return { post: POST({ dof: dofTo(hd, 0.0016, 0.012) }) };
    },

    // 2. She swore she'd stack a tower all the way to space. The whole town laughed.
    vow(lt, sh) {
      const D = sh.dur, cam = use(St); St.setSky(5); St.focus(V(0, 0, 0), 16); St.setTower(6);
      const sp = wordAt(sh, "s1", /^space/i, 0.4), lg = wordAt(sh, "s2", /^laughed/i, 0.85), tw = wordAt(sh, "s2", /^whole/i, 0.72);
      const [c, u] = cuts(lt, [sp - 0.35, tw - 0.15, tw + (lg - tw) * 0.55]);
      if (c === 0) {   // low under her chin; she points straight up past the tower to the sky
        P(girlHi, { pos: GP, dir: -1, expr: "determined", armB: [lerp(1.2, 3.0, sm(0.1, 0.5, u)), 0.1], armA: [0.4, 0.4], talk: 0.5 });
        const hd = head(girlHi);
        aim(cam, hd.clone().add(V(0.9, -0.95, 1.5)), hd.clone().add(V(-0.6, 0.35, -0.6)), 40); hand(cam, 0.01, lt);
        return { post: POST({ dof: dofTo(hd, 0.0012, 0.011) }) };
      }
      if (c === 1) {   // whip up the tower to the sky ("space"): a vertigo tilt
        P(girl, { pos: GP, dir: -1, expr: "determined", armB: [3.0, 0.1], armA: [0.4, 0.4] }); crowdAll({ expr: "look", look: [0, 0.4] }, lt);
        const k = eo(u / 1.0);
        aim(cam, V(4.2, 0.6, 7.6), V(lerp(0, -0.2, k), lerp(4, 40, k), lerp(0, -3, k)), lerp(30, 70, k));
        streaks(0.8 * decay(u, 0.05, 0.3), lt, { dir: 1 });
        return { post: POST() };
      }
      // the whole town laughs: faces, quick
      const laughing = c === 3 || u > 0.15;
      P(girl, { pos: GP, dir: -1, expr: c === 3 ? "grimace" : "determined", armA: [0.4, 0.4], armB: [0.4, 0.4] });
      P(mayor, { pos: V(5.8, 0, 8.6), dir: -1, expr: laughing ? "laugh" : "smug", laughTears: 0.8, bounce: laughing ? Math.abs(Math.sin(lt * 12)) * 0.04 : 0, armA: [0.8, 1.4], armB: [0.4, 0.5] });
      P(kidHi, { pos: V(2.2, 0, 8.4), dir: 1, expr: laughing ? "laugh" : "grin", laughTears: 1, bounce: Math.abs(Math.sin(lt * 14)) * 0.06, armB: [1.6, 0.0], armA: [0.8, 1.2], roll: c === 3 ? Math.sin(lt * 10) * 0.08 : 0 });
      crowdAll(c === 3 ? (i) => ({ ...laughO(lt)(i), pos: V(-3.6 + (i % 6) * 1.45 + (Math.floor(i / 6) % 2) * 0.7, 0, 10.0 + Math.floor(i / 6) * 1.25) }) : laughO(lt), lt);
      if (c === 3) { mayor.group.position.set(3.4, 0, 9.0); kidHi.group.position.set(0.9, 0, 8.6); }
      if (c === 2) { const hd = head(kidHi), k = clamp(u / 0.9); aim(cam, hd.clone().add(V(lerp(-1.15, -0.95, k), -0.2, lerp(1.15, 0.9, k))), hd.clone().add(V(0.2, -0.05, 0)), 38); hand(cam, 0.02, lt);
        kit.mark(hd.clone().add(V(0.5, 0.5, 0)), "HA!", u, "#ffffff", 120); return { post: POST({ dof: dofTo(hd, 0.0014, 0.012) }) }; }
      // wide: the square laughing; the girl small in front of her short little tower
      const k = clamp(u / 1.4); aim(cam, V(lerp(1.6, 1.2, k), lerp(1.9, 2.2, k), lerp(19.5, 21, k)), V(1.2, 2.3, 8), 46); hand(cam, 0.03, lt);
      kit.mark(V(-5, 3.2, 8), "HA!", u, "#ffffff", 100); kit.mark(V(6.5, 3.4, 7), "HAHA!", u - 0.1, "#ffffff", 100);
      return { post: POST() };
    },

    // 3. But the rule is simple: anything hanging over the edge gets chopped off.
    rule(lt, sh) {
      const D = sh.dur, cam = use(St); St.setSky(5); St.focus(V(0, 8, 0), 12); St.setTower(6);
      const ov = wordAt(sh, "s3", /^over/i, 0.55), ch = wordAt(sh, "s3", /^chopped/i, 0.85), an = wordAt(sh, "s3", /^anything/i, 0.35);
      const s = TOWER[6], f = s.full;
      // it slides in fast, she taps, it drops (hanging off the side); on "chopped" the overhang is sliced and tips off
      const tap = an + 0.1, slide = lt < tap ? -1 + 2 * ((lt * 0.9) % 1) * 0 + lerp(-1, 0, eo(lt / tap)) : 0, drop = eo(clamp((lt - tap) / 0.18));
      const cut = lt > ch;
      if (!cut) St.setLive(6, { u: slide, drop }); else { St.liveHolder.visible = false; St.setTower(7); St.setChunk(0, clamp((lt - ch) / 1.4) * 0.12, STALL_HIT); }
      if (cut) St.slabs[6].visible = true;
      const [c, u] = cuts(lt, [tap - 0.05, ov - 0.1]);
      if (c === 0) {   // looking down at her button hand
        girlBtn(lt, tap, { hi: true });
        const hd = head(girlHi); aim(cam, hd.clone().add(V(0.4, 1.4, 1.6)), BTN.clone().add(V(0, 1.0, 0)), 36);
        return { post: POST({ dof: dofTo(BTN, 0.0012, 0.01) }) };
      }
      // the top of the tower, close: the slab lands hanging off the edge; a red dashed line marks the cut; slash
      const edgeY = 6 * SLAB_H, e0 = V(s.x1, edgeY + SLAB_H + 0.02, s.z0 - 0.1), e1 = V(s.x1, edgeY + SLAB_H + 0.02, s.z1 + 0.1);
      const kk = clamp(lt / D), ang = lerp(0.55, 0.75, kk);
      const top = V(1.2, edgeY + 0.8, 0);
      aim(cam, top.clone().add(V(Math.sin(ang) * 13, lerp(4.2, 3.4, kk), Math.cos(ang) * 13)), top.clone().add(V(0, -1.2, 0)), 40); hand(cam, 0.02, lt);
      if (lt > tap + 0.18 && lt < tap + 0.4) shake(cam, 0.06, lt);
      chopLine(e0, e1, sm(ov - 0.1, ov + 0.2, lt) * (cut ? 1 - sm(ch, ch + 0.3, lt) : 1), cut ? (lt - ch) / 0.25 : 0);
      if (cut) kit.burst(V(s.x1, edgeY + SLAB_H * 0.5, 0), (lt - ch) / 0.35, 160, "#ffffff");
      kit.burst(V(0, edgeY, 0), (lt - tap - 0.18) / 0.3, 120, "#ffd23d");
      return { post: POST({ dof: dofTo(top, 0.0008, 0.01) }), fx: { flash: flashAt(lt, ch) * 0.8 }, capY: H * 0.76 };
    },

    // 4. Chop! Right through the fruit stall.
    fruit(lt, sh) {
      const D = sh.dur, cam = use(St); St.setSky(5); St.focus(STALL, 14); St.setTower(7);
      const ti = wordAt(sh, "s4", /^stall/i, 0.6) - 0.1, tt = freeze(lt, ti, 0.1), sl = slow(tt, ti + 0.06, 0.32), k = clamp(0.12 + (tt / ti) * 0.88), af = sl - ti;
      smash(0, k, af, lt);
      const [c, u] = cuts(lt, [ti * 0.52]);
      P(seller, { pos: SELLER_P.clone().add(V(af > 0 ? eo(af / 0.5) * 1.6 : 0, af > 0 ? Math.sin(clamp(af / 0.5) * Math.PI) * 0.6 : 0, af > 0 ? eo(af / 0.5) * 1.2 : 0)), dir: 1, expr: af > 0 ? "shock" : lt > ti * 0.4 ? "worried" : "smile",
        roll: af > 0 ? -eo(af / 0.5) * 1.3 : 0, hatOff: af > 0 ? clamp(af * 2.5) : 0, armA: [af > 0 ? 2.8 : 0.4, 0.3], armB: [af > 0 ? 2.8 : 0.4, 0.3], look: [0, lt < ti ? 0.6 : 0] });
      crowdAll(af > 0 ? reactO(af, STALL_HIT) : lookUpO(lt), lt, [0, 1, 2, 3]);
      if (c === 0) {   // from the stall looking up: the slab tumbling down at us
        aim(cam, STALL.clone().add(V(1.6, 0.9, 2.9)), St.chunkAt(0).clone().add(V(0, 0.5, 0)), 44); hand(cam, 0.03, lt);
        radial(0.7 * decay(u, 0, 0.3), { seed: 6, cy: H * 0.4 });
        return { post: POST() };
      }
      // side, low: the slab lands, the stall folds, fruit EVERYWHERE in slow motion
      const kk = clamp(lt / D);
      aim(cam, STALL.clone().add(V(lerp(-5.0, -5.8, kk), lerp(2.6, 2.3, kk), lerp(8.0, 9.0, kk))), STALL.clone().add(V(0.2, lerp(2.4, 1.2, clamp(af)), 1.0)), 42);
      if (af > 0) { shake(cam, 0.25 * decay(af, 0, 0.35), lt); kit.burst(STALL_HIT.clone().add(V(0, 1.2, 0)), af / 0.35, 300, "#ffffff"); }
      return { post: POST({ dof: dofTo(STALL, 0.0008, 0.01) }), fx: { flash: flashAt(lt, ti) }, capY: H * 0.22 };
    },

    // 5. Chop! The mayor's cart.
    cart(lt, sh) {
      const D = sh.dur, cam = use(St); St.setSky(5); St.focus(CART, 14); wreck(1);
      const tap = 0.05, drop = eo(clamp((lt - tap) / 0.15)), ti = wordAt(sh, "s5", /^cart/i, 0.6) - 0.05;
      St.setTower(drop >= 1 ? 8 : 7); if (drop < 1) St.setLive(7, { u: 0, drop });
      const tt = freeze(lt, ti, 0.1), k = clamp((tt - 0.15) / (ti - 0.15)), af = tt - ti; if (lt > 0.15) smash(1, k, af, lt);
      const [c, u] = cuts(lt, [ti * 0.55]);
      const dive = clamp(af / 0.4);
      P(mayor, { pos: MAYOR_P.clone().add(V(1.6 * eo(dive), 0.5 * Math.sin(dive * Math.PI), 0.6 * dive)), dir: 1, roll: -dive * 1.25, expr: af > 0 ? "shock" : "worried", look: [0, af > 0 ? 0 : 0.6], hatOff: clamp(af * 2.2), armA: [af > 0 ? 2.8 : 1.4, 0.3], armB: [af > 0 ? 2.8 : 0.4, 0.3], sweat: 1 });
      chickensRun(Math.max(0, af + 0.3), CART, af > -0.3 ? 1 : 0); crowdAll(af > 0 ? reactO(af, CART_HIT) : lookUpO(lt), lt, [8, 16, 17]);
      if (c === 0) {   // the mayor looks up, the shadow grows over him (crash zoom on his face)
        const hd = head(mayor), z = eo(u / 0.3);
        aim(cam, hd.clone().add(V(lerp(2.2, 1.0, z), lerp(-0.4, -0.5, z), lerp(2.4, 1.1, z))), hd.clone().add(V(0, 0.2, 0)), lerp(42, 36, z)); radial(0.7 * decay(u, 0, 0.3), { seed: 9 });
        return { post: POST({ dof: dofTo(hd, 0.0014, 0.012) }), capY: H * 0.24 };
      }
      const kk = clamp(lt / D);
      aim(cam, CART.clone().add(V(lerp(6.5, 7.2, kk), lerp(2.4, 2.0, kk), lerp(5.6, 6.4, kk))), CART.clone().add(V(0.4, 1.4, 0)), 40);
      if (af > 0) { shake(cam, 0.28 * decay(af, 0, 0.4), lt); kit.burst(CART_HIT.clone().add(V(0, 1.2, 0)), af / 0.35, 300, "#ffffff"); }
      return { post: POST({ dof: dofTo(CART, 0.0008, 0.01) }), fx: { flash: flashAt(lt, ti) }, capY: H * 0.22 };
    },

    // 6. Chop! It nearly flattened the kid who laughed the loudest.
    bully(lt, sh) {
      const D = sh.dur, cam = use(St); St.setSky(5); St.focus(KID_P, 14); wreck(2);
      const drop = eo(clamp((lt - 0.05) / 0.15)); St.setTower(drop >= 1 ? 9 : 8); if (drop < 1) St.setLive(8, { u: 0, drop });
      const fl = wordAt(sh, "s6", /^flattened/i, 0.45) + 0.15, kd = wordAt(sh, "s6", /^kid/i, 0.62);
      const tt = freeze(lt, fl, 0.12), k = clamp((tt - 0.15) / (fl - 0.15)), af = tt - fl; if (lt > 0.15) smash(2, k, af, lt);
      const [c, u] = cuts(lt, [fl - 0.9, fl + 0.03]);
      // he is laughing, then sees it; after it lands a hand's width from his nose, he sits down hard, cap blown off
      const sees = lt > fl - 0.9;
      P(kidHi, { pos: KID_P, dir: 1, expr: af > 0.15 ? "cry" : sees ? "shock" : "laugh", laughTears: sees ? 0 : 1, tears: af > 0.4 ? 1 : 0, sit: af > 0.15 ? 0.22 : 0, hatOff: clamp(af * 3),
        bounce: sees ? 0 : Math.abs(Math.sin(lt * 14)) * 0.05, armA: sees ? [2.5, 0.4] : [0.8, 1.2], armB: sees ? [2.5, 0.4] : [1.6, 0.0], look: [0, sees && af < 0 ? 0.6 : 0] });
      crowdAll(af > 0 ? reactO(af, KID_HIT) : lookUpO(lt), lt, [10]);
      const hd = head(kidHi);
      if (c === 0) {   // he's still laughing; behind him the slab is already falling (wide, a little low)
        aim(cam, KID_P.clone().add(V(3.6, 1.3, 5.2)), KID_P.clone().add(V(1.8, 2.6, -0.5)), 42); hand(cam, 0.02, lt);
        return { post: POST() };
      }
      if (c === 1) {   // VERTIGO: the world stretches behind his face as the shadow comes down
        const kk = clamp(u / 0.9), fov = lerp(22, 62, ei(kk));
        dolly(cam, hd.clone().add(V(0.4, 0.6, 0)), V(0.35, 0.06, 1), 3.6, fov);
        return { post: POST({ ca: 0.6 }), capY: H * 0.24 };
      }
      // BANG: the slab lands right in front of him; low and wide, then hold on him sitting in the dust
      const kk = clamp(u / 1.4);
      aim(cam, KID_P.clone().add(V(lerp(-0.4, -0.1, kk), 0.7, lerp(6.0, 6.6, kk))), KID_P.clone().add(V(0.7, 1.0, -0.4)), 40);
      shake(cam, 0.3 * decay(af, 0, 0.45), lt); kit.burst(KID_HIT.clone().add(V(0, 1.2, 0)), af / 0.35, 300, "#ffffff");
      if (af > 0.6) kit.mark(hd.clone().add(V(0.35, 0.55, 0)), "!!", af - 0.6, "#ffffff", 110);
      return { post: POST({ dof: dofTo(hd, 0.0008, 0.01) }), fx: { flash: flashAt(lt, fl) } };
    },

    // 7. So she stopped rushing. She watched it slide... and dropped it dead on.
    focus(lt, sh) {
      const D = sh.dur, cam = use(St); St.setSky(5); St.focus(V(0, 12, 0), 12); wreck(3); St.setTower(9);
      const sl = wordAt(sh, "s7", /^slide/i, 0.55), dd = wordAt(sh, "s7", /^dead/i, 0.82), wt = wordAt(sh, "s7", /^watched/i, 0.35);
      // slow motion: the slab glides across (back and forth), she taps on "dead", it lands exactly on top
      const swing = Math.sin((lt - dd) * 1.6), u = lt < dd - 0.25 ? swing * 0.9 * (1 - sm(dd - 1.4, dd - 0.25, lt)) : 0, drop = eo(clamp((lt - dd) / 0.2));
      if (drop < 1) St.setLive(9, { u, drop }); else St.setTower(10);
      const [c, uu] = cuts(lt, [wt - 0.1, sl + 0.25, dd - 0.35]); crowdAll(lookUpO(lt), lt);
      if (c === 0 || c === 2) {   // her eyes: calm now, then locked on
        girlBtn(lt, dd, { hi: true, expr: c === 2 ? "determined" : "neutral", look: [0, 0.4] });
        const hd = head(girlHi), z = clamp(uu / 1.4);
        aim(cam, hd.clone().add(V(lerp(1.15, 0.85, z), -0.08, lerp(0.95, 0.7, z))), hd.clone().add(V(0, 0.04, 0)), 36);
        return { post: POST({ dof: dofTo(hd, 0.0016, 0.013), warm: 0.4 }), capY: H * 0.76 };
      }
      if (c === 1) {   // the slab sliding in slow motion past the edge, the camera gliding with it
        girlBtn(lt, dd);
        const p = St.live.position.clone(); aim(cam, p.clone().add(V(4.5, 2.2, 11)), p.clone().lerp(V(0, p.y - 1.5, 0), 0.5), 40);
        return { post: POST({ dof: dofTo(p, 0.0012, 0.01) }), capY: H * 0.22 };
      }
      // dead on: straight down from above, edges lined up, a gold ring and a punch
      girlBtn(lt, dd);
      const top = V(0, 9 * SLAB_H, 0), lnd = lt - dd - 0.2;
      aim(cam, top.clone().add(V(1.2, 11, 6)), top, 40); if (lnd > 0) shake(cam, 0.08 * decay(lnd, 0, 0.3), lt);
      ring(top.clone().add(V(0, SLAB_H, 0)), lnd / 0.5); kit.burst(top.clone().add(V(0, SLAB_H, 0)), lnd / 0.35, 240, "#fff4a8");
      return { post: POST(), fx: { flash: flashAt(lt, dd + 0.2) * 0.7 }, capY: H * 0.22 };
    },

    // 8. Perfect. Perfect. Perfect! Three in a row, and her block grew.
    perfect(lt, sh) {
      const D = sh.dur, cam = use(St); St.setSky(5); wreck(3); St.focus(V(0, 12 * SLAB_H, 0), 14);
      const L = kit.line("s8"), ps = L ? L.words.filter((w) => /^perfect/i.test(w.w)).map((w) => w.t - sh.t0) : [];
      const p1 = ps[0] ?? 0.1, p2 = ps[1] ?? D * 0.18, p3 = ps[2] ?? D * 0.34, gr = wordAt(sh, "s8", /^grew/i, 0.85);
      // side-on to each slide: the slab shoots in from the side with her riding on top, she slams her little drop button,
      // it stops dead flush with the stack and a gold ring pops; on "grew" the slab under her feet pumps out wider
      const land = [Math.max(0.24, p1 - 0.1), p2 - 0.1, p3 - 0.1, gr - 0.3], SLIDE = 0.34;
      const [c, u] = cuts(lt, [land[1] - SLIDE - 0.06, land[2] - SLIDE - 0.06, land[3] - SLIDE - 0.06]);
      const i = 9 + c, t0 = land[c], s0 = Math.max(0, t0 - SLIDE), hit = lt - t0, landed = hit >= 0, sgn = c % 2 ? 1 : -1;
      St.setTower(landed ? i + 1 : i);
      const slideU = landed ? 0 : sgn * 0.6 * (1 - clamp((lt - s0) / (t0 - s0)));
      St.setLive(i, { u: slideU, drop: 1 }); if (landed) St.liveHolder.visible = false;
      // the grow: slab 12 starts as wide as the one below it and pumps out, with an overshoot
      const S = TOWER[i], F = S.full || S, P11 = TOWER[11], gk = c === 3 ? clamp((lt - (gr - 0.05)) / 0.4) : 1, bo = (k) => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);
      const gx = c === 3 ? lerp((P11.x1 - P11.x0) / (F.x1 - F.x0), 1, bo(gk)) : 1, gz = c === 3 ? lerp((P11.z1 - P11.z0) / (F.z1 - F.z0), 1, bo(gk)) : 1;
      (landed ? St.slabs[i] : St.live).scale.set(gx, 1, gz); if (c === 3 && landed) St.live.scale.set(1, 1, 1);
      const body = landed ? St.slabs[i] : St.live, cx = body.position.x, cz = body.position.z, topY = (i + 1) * SLAB_H;
      const ax = S.axis === "x" ? V(1, 0, 0) : V(0, 0, 1), pp = S.axis === "x" ? V(0, 0, 1) : V(1, 0, 0);
      // her, on top, a little back from the camera edge; the button by her feet on the lead side
      const gp = V(cx, topY, cz).addScaledVector(pp, -0.45).addScaledVector(ax, sgn * 0.35), slam = clamp((lt - (t0 - 0.08)) / 0.08) * (1 - clamp((lt - t0 - 0.25) / 0.15));
      mini.visible = true; mini.position.copy(V(cx, topY, cz).addScaledVector(pp, -0.4).addScaledVector(ax, -sgn * 0.45)); mini.rotation.set(0, 0, 0);
      const cap = mini.userData.capRef || (mini.userData.capRef = mini.children.find((m) => m.material && m.material.color && m.material.color.getHex() === 0xff4038)); if (cap) cap.position.y = 1.02 - 0.12 * slam;
      const cheer = c === 3 && lt > gr;
      P(girlHi, { pos: gp, dir: -sgn, expr: cheer ? "happy" : landed ? "grin" : "determined", armB: landed && !cheer ? [lerp(1.2, 2.9, clamp(hit / 0.2)), 0.1] : cheer ? [3.0, 0.1] : [lerp(1.6, 0.5, slam), 0.4], armA: cheer ? [2.8, 0.2] : [0.5, 0.5],
        bounce: cheer ? Math.abs(Math.sin(lt * 9)) * 0.08 : landed ? 0 : 0.02 * Math.abs(Math.sin(lt * 30)), tilt: landed ? 0 : -sgn * 0.12 });
      crowdAll(cheer ? cheerO(lt) : lookUpO(lt), lt);
      // camera: square-on to the slide, far enough back to see it come in from the frame edge; a punch-in on the stop
      const stop = V((F.x0 + F.x1) / 2, topY - 0.9, (F.z0 + F.z1) / 2), dist = [15, 14, 15, 12.5][c], side = [1, -1, 1, 1][c];
      const fz = landed ? lerp(42, 36, eo(clamp(hit / 0.12))) : 42, push = c === 2 && landed ? eo(clamp((hit - 0.35) / 1.3)) : 0;
      stop.lerp(gp.clone().add(V(0, 0.5, 0)), push * 0.85);
      aim(cam, stop.clone().addScaledVector(pp, dist * lerp(1, 0.42, push) * side).add(V(0, [3.2, 2.4, 3.6, 2.6][c], 0)).addScaledVector(ax, sgn * 1.2), stop.clone().add(V(0, 0.2, 0)), c === 3 && cheer ? lerp(36, 40, eo((lt - gr) / 0.6)) : fz);
      if (landed) shake(cam, 0.07 * decay(hit, 0, 0.25), lt);
      const ringP = V((F.x0 + F.x1) / 2, topY - SLAB_H * 0.5, (F.z0 + F.z1) / 2), col = c === 3 ? "#8affc8" : "#ffd23f";
      ring(ringP, hit / 0.5, col, 0.55); kit.burst(ringP, hit / 0.35, 200, col);
      if (c === 3) { ring(ringP, (lt - gr) / 0.6, "#ffd23f", 0.8); kit.sparkle(V(cx, topY + 0.5, cz), lt, sm(gr - 0.1, gr + 0.2, lt), 220); if (cheer) kit.confetti(lt, 0.6); }
      streaks(landed ? 0.8 * decay(hit, 0, 0.25) : 0.8, lt, { horiz: true, dir: -sgn * side, seed: 13 + c, n: 10 });
      return { post: POST(), fx: { flash: flashAt(lt, t0) * 0.6 }, capY: H * 0.2 };
    },

    // 9. Now the tower shot up. Past the birds. Through the clouds.
    rocket(lt, sh) {
      const D = sh.dur, cam = use(St), sh1 = wordAt(sh, "s9", /^shot/i, 0.2), bd = wordAt(sh, "s9", /^birds/i, 0.55), cl = wordAt(sh, "s9", /^through/i, 0.7);
      // the tower goes up a whole floor a beat; she rides the top like a rocket
      const [c, u] = cuts(lt, [sh1 + 0.5, bd + 0.25, cl - 0.1]);
      const n = Math.floor(c < 3 ? lerp(13, 52, Math.pow(sm(sh1 - 0.2, cl - 0.1, lt), 1.2)) : lerp(84, 112, clamp(u / Math.max(0.3, D - cl + 0.1)))), topY = n * SLAB_H; St.setSky(topY); St.setTower(n);
      const top = St.topOf(n); St.focus(top, 14);
      P(girlHi, { pos: edge(n, top), dir: -1, expr: "happy", armA: [2.7, 0.3], armB: [2.4, 0.2], bounce: Math.abs(Math.sin(lt * 18)) * 0.03, tilt: -0.1 });
      // the next slab always just landing under her feet
      if (c === 0 || c === 3) St.setLive(n, { u: 0, drop: (lt * 9) % 1, lift: 0.6 });
      if (c === 0) {   // from the square, looking up: WHOOSH
        const k0 = clamp(u / (sh1 + 0.5));
        aim(cam, V(6.5, 1.0, 9.5), V(0, lerp(10, 40, eo(k0)), 0), lerp(46, 34, k0)); shake(cam, 0.05, lt); crowdAll(lookUpO(lt), lt); wreck(3);
        streaks(0.85 * decay(lt, sh1 - 0.05, 0.3), lt, { dir: 1, seed: 21 });
        return { post: POST(), fx: { flash: flashAt(lt, sh1) * 0.5 } };
      }
      if (c === 1) {   // riding up with her, the birds whipping down past
        St.birds.forEach((b, i) => { b.visible = true; const a = i * 0.9; b.position.set(top.x - 3.5 + Math.cos(a) * (1 + i * 0.5), top.y + 4 - ((u * 14 + i * 2.2) % 16), top.z - 4.5 + Math.sin(a) * (1 + i * 0.5)); b.rotation.set(0.2, -a, 0); });
        riderCam(cam, edge(n, top), 2.2); shake(cam, 0.03, lt);
        return { post: POST({ dof: dofTo(top, 0.0008, 0.01) }), capY: H * 0.24 };
      }
      if (c === 2) {   // the hot-air balloon: the passengers' faces as she shoots past
        St.balloon.visible = true; St.balloon.position.set(top.x + 7.5, top.y - 4 - u * 22, top.z + 1.5);
        aim(cam, top.clone().add(V(16, 1, 14)), top.clone().add(V(4, -2, 0)), 42);
        streaks(0.8 * decay(u, 0, 0.3), lt, { dir: 1, seed: 23 });
        return { post: POST() };
      }
      // through the clouds: from above the cloud deck, the tower punches up through it
      const pc = V(0, ALT.clouds + 14, 0);
      aim(cam, V(34, 178, 50), V(0, 128, 0), 44); shake(cam, 0.06, lt);
      St.dust(V(0, ALT.clouds, 0), clamp((topY - ALT.clouds) / 20) * 1.1, { n: 22, size: 4, spread: 8, seed: 31 });
      streaks(0.8 * decay(u, 0, 0.3), lt, { dir: 1, seed: 24 });
      return { post: POST() };
    },

    // 10. Into the stratosphere, where the sky goes dark.
    strato(lt, sh) {
      const D = sh.dur, cam = use(St), dk = wordAt(sh, "s10", /^dark/i, 0.8);
      const k = clamp(lt / D), n = Math.floor(lerp(112, 225, k)), topY = n * SLAB_H; St.setSky(topY); St.setTower(n);
      const top = St.topOf(n); St.focus(top, 14);
      P(girlHi, { pos: edge(n, top), dir: -1, expr: lt > dk ? "surprised" : "happy", look: [0, 0.5], armA: [1.2, 1.2], armB: [1.2, 1.2] });
      const [c, u] = cuts(lt, [D * 0.48]);
      if (c === 0) {   // VERTIGO looking straight down the tower: the town shrinks to a dot
        const kk = clamp(u / (D * 0.48)), fov = lerp(26, 70, ei(kk));
        const t0 = top.clone().add(V(0, -40, 0)); dolly(cam, t0, V(0.25, 1, 0.3), 30, fov);
        return { post: POST({ ca: 0.5 }), capY: H * 0.76 };
      }
      // the sky going dark round her; the curve of the land below
      riderCam(cam, edge(n, top), 2.4, 42); hand(cam, 0.03, lt);
      return { post: POST({ warm: 0.1, dof: dofTo(top, 0.0008, 0.01) }), capY: H * 0.24 };
    },

    // 11. It wobbled. The whole town held its breath.
    wobble(lt, sh) {
      const D = sh.dur, cam = use(St), wb = wordAt(sh, "s11", /^wobbled/i, 0.15), br = wordAt(sh, "s11", /^breath/i, 0.85);
      const n = 238, w = sm(wb - 0.2, wb + 0.1, lt) * (1 - sm(br - 0.2, br + 0.6, lt) * 0.85);
      const [c, u] = cuts(lt, [wb + 0.65, br - 0.4]);
      if (c === 1) {   // the town below: everyone frozen, hands over their mouths, looking straight up
        St.setSky(5, { planet: false }); St.focus(V(0, 0, 0), 16); St.setTower(14, { wobble: 0 }); wreck(3);
        crowdAll((i) => ({ pos: V(0.1 + (i % 6) * 0.95 + (Math.floor(i / 6) % 2) * 0.45, 0, 6.4 - Math.floor(i / 6) * 1.0), expr: "worried", look: [0, 0.8], armA: [1.7, 1.9], armB: [1.7, 1.9], sweat: 1 }), lt);
        P(mayor, { pos: V(2.95, 0, 8.3), dir: -1, expr: "worried", look: [0, 0.8], armA: [1.7, 1.9], armB: [1.7, 1.9], hatOff: 1 });
        P(kid, { pos: V(1.95, 0, 8.6), dir: 1, expr: "worried", look: [0, 0.8], armA: [1.7, 1.9], armB: [1.7, 1.9], hatOff: 1 });
        aim(cam, V(2.45, 1.05, 11.6), V(2.45, 1.3, 7.8), 40);
        return { post: POST({ dof: dofTo(V(2.4, 1.2, 8), 0.001, 0.01) }), capY: H * 0.24 };
      }
      St.setSky(n * SLAB_H); St.setTower(n, { wobble: w * 0.9, t: lt }); const top = St.topOf(n); St.focus(top, 14);
      P(girlHi, { pos: edge(n, top), dir: -1, expr: "worried", sweat: 1, armA: [1.6 + Math.sin(lt * 9) * 0.5, 0.2], armB: [1.6 - Math.sin(lt * 9) * 0.5, 0.2], tilt: Math.sin(lt * 5.5) * 0.25 * w });
      if (c === 0) {   // wide on the swaying top against the dark
        aim(cam, top.clone().add(V(26, -14, 36)), top.clone().add(V(0, -6, 0)), 32); hand(cam, 0.08, lt);
        return { post: POST({ warm: 0.1 }), capY: H * 0.2 };
      }
      // close on her, still swaying... then still
      riderCam(cam, edge(n, top), 2.0, 38); hand(cam, 0.02 + 0.04 * w, lt);
      return { post: POST({ warm: 0.1, dof: dofTo(top, 0.001, 0.01) }), capY: H * 0.22 };
    },

    // 12. And then... space.
    space(lt, sh) {
      const D = sh.dur, cam = use(St), sp = wordAt(sh, "s12", /^space/i, 0.65);
      const n = lt < sp - 0.1 ? 238 : 300; St.setTower(n); const top = St.topOf(n); St.setSky(Math.max(ALT.space + 120, n * SLAB_H), { planet: true }); St.focus(top, 16);
      St.sat.visible = true; St.sat.position.copy(top).add(V(-14 + lt * 1.2, 6, -10)); St.sat.scale.setScalar(1.6);
      const cheer = lt > sp;
      P(girlHi, { pos: edge(n, top), dir: -1, expr: cheer ? "happy" : "surprised", armA: cheer ? [2.8, 0.2] : [0.8, 0.8], armB: cheer ? [2.7, 0.2] : [0.8, 0.8], bounce: cheer ? Math.abs(Math.sin(lt * 9)) * 0.08 : 0 });
      const [c, u] = cuts(lt, [sp - 0.05]);
      if (c === 0) {   // a breath: close on her face in the hush, stars behind
        riderCam(cam, edge(n, top), 1.7, 36);
        return { post: POST({ warm: 0.05, dof: dofTo(top, 0.0012, 0.012) }) };
      }
      // SPACE: the crash zoom OUT to the whole little planet with her tower poking out of the top of it
      const z = eo(u / 1.4), far = top.clone().add(V(0, -220, 0)).add(V(lerp(5, 1250, z), lerp(1, 520, z), lerp(8, 1800, z)));
      aim(cam, far, top.clone().add(V(0, lerp(0, -520, z), 0)), lerp(40, 44, z));
      kit.sparkle(top, lt, 1 - z, 200);
      return { post: POST({ warm: 0.05 }), fx: { flash: flashAt(lt, sp) * 0.8 }, exposure: 1.05 };
    },

    // 13. Down below, the leftovers were still falling.
    leftovers(lt, sh) {
      const D = sh.dur, cam = use(St); St.setSky(5); St.focus(V(2.5, 0, 6), 16); St.setTower(80); wreck(3);
      St.rubble.visible = true; St.bucket.visible = true; St.bucket.position.set(2.2, 0, 10.8); St.rubble.children.forEach((m) => (m.visible = m.position.distanceTo(V(2.2, m.position.y, 10.8)) > 1.8));
      // a rain of little chopped bits plonking down into the square, on top of all the wreckage
      St.bits.forEach((m, i) => { const r = rng(i * 13 + 5), t0 = r() * D * 0.9, fall = lt - t0, x = -3 + r() * 11, z = 2.5 + r() * 8; m.visible = true;
        const y = Math.max(0.25, 22 - fall * fall * 9.8 * 0.5); m.position.set(x, fall < 0 ? 40 : y, z); m.rotation.set(fall * 3 + i, fall * 2, i);
        if (fall > 0 && y <= 0.25) { const af = fall - Math.sqrt(22 * 2 / 9.8); if (af < 0.8 && i < 6) St.dust(m.position, af, { n: 4, size: 0.8, spread: 1, seed: i, base: i * 4 }); } });
      // everyone in the square: umbrellas up, ducking under their arms, or running for it
      const UMB = ["#e8302a", "#3a8ee8", "#ffd23f", "#7cd04a", "#ff7ab8", "#7a4a8a"];
      crowdAll((i, p) => { const q = V(-3.6 + (i % 6) * 1.75 + (Math.floor(i / 6) % 2) * 0.8, 0, 3.4 + Math.floor(i / 6) * 2.4 + (i % 2) * 0.4), m = i % 3;
        if (m === 0) return { pos: q, expr: i % 2 ? "grimace" : "worried", look: [0, 0.5], props: { B: "umbrella" }, umbrella: 1, umbrellaC: UMB[(i / 3) % 6 | 0], armB: [2.0, 0.6], armA: [0.4, 0.4], bounce: Math.abs(Math.sin(lt * 7 + i)) * 0.02 };
        if (m === 1) return { pos: q, expr: "worried", crouch: 1, armA: [2.9, 1.2], armB: [2.9, 1.2], sweat: 1 };
        return { ...panicO(lt + 0.4, V(1, 0, 0))(i, q), pos: q.clone().add(V(Math.sin(lt * 2 + i) * 0.6, 0, 0)), dir: Math.sin(lt * 2 + i) > 0 ? 1 : -1 }; }, lt);
      P(mayor, { pos: V(4.6, 0, 9.2), dir: -1, expr: "grimace", props: { B: "umbrella" }, umbrella: 1, umbrellaC: "#22222c", armB: [2.0, 0.6], armA: [0.4, 0.4], look: [0, 0.5] });
      // the kid who laughed the loudest: hiding in a tin bucket, just his eyes over the rim
      const peek = sm(D * 0.35, D * 0.5, lt);
      P(kid, { pos: V(2.2, lerp(-0.5, -0.24, peek), 10.8), dir: 1, expr: "worried", look: [0.4, 0.5], crouch: 1, armA: [0.2, 0.2], armB: [0.2, 0.2], hatOff: 1 });
      P(seller, { pos: V(6.6, 0, 6.2), dir: -1, expr: "shock", crouch: 1, armA: [2.9, 1.2], armB: [2.9, 1.2] });
      chickensRun(lt * 0.7, V(2, 0, 4));
      const k = ease(clamp(lt / D));
      aim(cam, V(lerp(5.4, 4.8, k), lerp(6.4, 5.6, k), lerp(17.0, 15.6, k)), V(1.8, lerp(0.3, 0.6, k), 6.4), 46); hand(cam, 0.02, lt);
      return { post: POST() };
    },
  };
  const XF = {};
  for (const key of Object.keys(SH)) { const f = SH[key]; SH[key] = (lt, sh, t) => { St.tick(t); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: { hook: 0.62 }, cta: { at: (a, b, wt) => ({ freeText: "STACK IT TO SPACE", chips: [["SKY STACK", "#ff7ab8"]], tFree: wt(a, /^build/i), genres: [wt(a, /^sky/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
