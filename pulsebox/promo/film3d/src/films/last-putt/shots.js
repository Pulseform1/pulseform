// LAST PUTT. Tiny Tee in Tee Park: twelve holes, as few putts as you can. Cold open on hole 12 (Grand Finale): Poppy (eight, the
// free Classic ball) putts, the ball rolls at the spinner and everything freezes a hair from the bar; rewind. The park;
// Rex (the Gold Rush ball, never misses) and Poppy. Drag back and let go: the further you pull, the harder you hit. Rex
// aces hole 1; Poppy pulls way too hard and the cup spits her ball back out (a fast ball lips out). Bumpers fire it back
// faster, sand slows it right down, on ice it keeps going, water: SPLASH! +1. Nine holes in, Rex leads by one. Portal
// Jump: two islands, one portal: Poppy goes straight through it, hole in one. All square into hole 12. Rex goes full
// power: too fast, lipped out. Poppy: one putt to win; she waits for the spinner, now; soft past the bar, it nearly stops,
// and the cup pulls it in: BIRDIE. 30 to 31. Rex throws his gold ball in the pond: SPLASH! +1.
// Every putt is the game's own physics (golf.js): the starting spot, aim and power were searched so they really do this.
import * as THREE from "three";
import { HOLES, putt, ballAt, spinSeg } from "./golf.js";
import { createTeePark, makeBall, SC, FY, BRM, hw } from "../../sets/teepark.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const tmap = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } return ks[ks.length - 1][1]; };

// ------------------------------------------------------------------ the putts (hole index, from, aim, power, game clock)
const AT = (hi, x, y, da = 0) => Math.atan2(HOLES[hi].cup[1] - y, HOLES[hi].cup[0] - x) + da;
const PU = {
  rexAce: putt(0, 290, 370, 0, 0.76, 0),                     // hole 1 from the tee: rolls the length of it and drops
  popLip: putt(0, 800, 400, AT(0, 800, 400, 0.06), 1, 0),     // hole 1, close in, full pull: clips the cup too fast, lips out
  bump: putt(2, 260, 370, 0, 0.7, 0),                        // Bumper Alley: straight into the middle bumper, back faster
  sand: putt(3, 560, 520, -0.25, 0.6, 0),                    // Sand Trap: into the bunker, dead in 0.6 s
  ice: putt(8, 250, 370, 0, 0.25, 0),                        // Ice Rink: a tap, and it glides for four seconds
  water: putt(6, 250, 370, -0.25, 0.4, 0),                   // Bridge Over Water: SPLASH, +1, back to the spot
  portal: putt(9, 250, 370, 0, 0.55, 0),                     // Portal Jump: in the purple, out the pink, in the cup
  rexLip: putt(11, 850, 420, AT(11, 850, 420, -0.06), 1, 0),  // Grand Finale, full power: lips out, ends by the far wall
  final: putt(11, 720, 450, AT(11, 720, 450, 0.06), 0.36, 0.74),   // Grand Finale: past the spinner arm by a hair, stops dead at the lip, pulled in
};
for (const r of Object.values(PU)) { let d = 0; r.D = [0]; for (let i = 1; i < r.S.length; i++) { d += Math.hypot(r.S[i][1] - r.S[i - 1][1], r.S[i][2] - r.S[i - 1][2]); r.D.push(d); } }
const ev = (r, k) => r.ev.find((e) => e.k === k);
// the scorecards (par 35): Rex 31, Poppy 30
const CARD = { rex: [1, 3, 2, 3, 2, 3, 2, 3, 3, 2, 3, 4], pop: [3, 3, 2, 2, 2, 3, 4, 2, 2, 1, 3, 3] };
const tot = (c, n) => c.slice(0, n).reduce((a, b) => a + b, 0);

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const POPS = { ...BIG, h: 0.98, headR: 0.29, bw: 0.42, bh: 0.36, top: "#ff5a8a", bottom: "#2a3a5a", split: 0.36, pattern: "stripes", patC: "#ffffff", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "cap", hatC: "#3ec5ff", band: "#ffffff", hair: "pigtails", hairC: "#c8642a", freckles: true, brows: "#7a3a16" };
const REXS = { ...BIG, h: 1.36, headR: 0.3, bw: 0.56, bh: 0.58, top: "#1d1b2a", bottom: "#f2f0ea", split: 0.3, pattern: "tee", patC: "#f2c230", shirt: "#f2c230", belt: "#1a1020",
  hat: "crown", hatC: "#f2c230", band: "#1d1b2a", hair: "spiky", hairC: "#2a2222", brows: "#1a1414", shades: "#2a2440" };
const FOLK = (i) => ({ ...BIG, h: 1.12 + (i % 3) * 0.08, headR: 0.27, bw: 0.48, bh: 0.56, top: ["#ffd23f", "#3ec5ff", "#2fd06a", "#a05aff", "#ff8a3a", "#ff4d6d"][i % 6], bottom: ["#2a3a5a", "#3a3a4a", "#5a4a3a"][i % 3], split: 0.3,
  pattern: ["tee", "hoodie", "stripes", "tee", "plaid", "hoodie"][i % 6], patC: "#f4f0e6", shirt: "#f2f0ea", belt: "#2a2020", hat: ["cap", "none", "headband", "none", "cap", "none"][i % 6], hatC: ["#ff4d6d", "#000", "#ffd23f", "#000", "#2fd06a", "#000"][i % 6], band: "#8a2a2e",
  hair: ["tuft", "bangs", "curly", "sides", "ponytail", "spiky"][i % 6], hairC: ["#2a2222", "#5a3a22", "#1a1a2a", "#c8a050", "#6a3a22", "#2a2222"][i % 6], brows: "#2a2222" });

export async function makeShots(renderer, tl) {
  const G = createTeePark();
  const popBall = makeBall("classic"), rexBall = makeBall("gold"), spare = makeBall("classic"); G.scene.add(popBall, rexBall, spare);
  // putters (a shaft, a grip, a blade): silver for Poppy, gold for Rex
  const makePutter = (gold) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: gold ? "#f2c230" : "#c8ccd4", roughness: 0.3, metalness: 0.4 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 8), m); shaft.geometry.translate(0, 0.5, 0); g.add(shaft);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.017, 0.2, 8), new THREE.MeshStandardMaterial({ color: gold ? "#1d1b2a" : "#ff4d6d", roughness: 0.7 })); g.add(grip);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.04), m); g.add(blade); [shaft, grip, blade].forEach((o) => { o.castShadow = true; }); G.scene.add(g); return { g, shaft, grip, blade }; };
  const putters = { pop: makePutter(false), rex: makePutter(true) };
  // a ripple ring (water) and a sand puff
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false })); ripple.rotation.x = -Math.PI / 2; ripple.userData.noInk = true; G.scene.add(ripple);
  celShade(G, { skip: (o) => !!o.userData.raw });
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, shadesOff: false, sweat: 0, laughTears: 0, ...o });
  const pop = mk(POPS, { res: 1.6 }), popHi = mk(POPS, { res: 3.2 }), rex = mk(REXS, { res: 1.6 }), rexHi = mk(REXS, { res: 3.2 });
  const folk = Array.from({ length: 9 }, (_, i) => mk(FOLK(i), { res: 1.1 }));

  // ------------------------------------------------------------------ helpers
  const C3 = (h) => new THREE.Color(h);
  const aimC = (cam, pos, look, fov) => { if (pos.y < FY + 0.12) pos.y = FY + 0.12; aim(cam, pos, look, fov); };
  // the ball of a putt r at game clock gt: placed, rolled, sinking into the cup at the end, gone in the water
  const placeBall = (b, r, gt, o = {}) => { const s = ballAt(r, gt), p = hw(r.hi, s.x, s.y), d = s.k < 0 ? 0 : r.D[Math.min(r.D.length - 1, Math.max(0, s.k))], dir = Math.atan2(r.S[Math.min(r.S.length - 1, Math.max(0, s.k + 1))][2] - r.S[Math.max(0, s.k)][2], r.S[Math.min(r.S.length - 1, Math.max(0, s.k + 1))][1] - r.S[Math.max(0, s.k)][1]);
    b.visible = true; b.userData.put(p, d * SC, dir); b.scale.setScalar(1);
    { const fl = G.holes[r.hi].flag, [cx, cy] = HOLES[r.hi].cup, near = Math.hypot(s.x - cx, s.y - cy) < 60 && !(r.done === "sunk" && gt > r.t1); if (near) fl.position.y = fl.userData.y0 + 0.3; }
    if (r.done === "sunk" && gt > r.t1) { const k = clamp((gt - r.t1) / 0.3); b.position.y -= k * BRM * 2.2; b.scale.setScalar(1 - k * 0.5); if (k >= 1) b.visible = false; }
    if (r.done === "splash" && gt > r.t1) b.visible = false;
    if (o.trail !== false && gt > r.t0 && gt < r.t1 + 0.4) { const pts = []; for (let t = Math.max(r.t0, gt - 0.43); t <= Math.min(gt, r.t1); t += 1 / 60) { const q = ballAt(r, t); pts.push(hw(r.hi, q.x, q.y)); } if (pts.length > 1) G.trail(pts, o.gold ? [1, 0.82, 0.25] : [1, 1, 1], o.gold ? 0.7 : 0.45); }
    return { ...s, p }; };
  const noTrail = () => G.trail([]);
  // a golfer standing at a ball (game point bx,by on hole hi), putting along aim a: side = which side of the line they stand.
  // swing: 0 address, + backswing (fraction of a full one), - follow-through. Placed after the camera is set.
  const handsAt = (c, armA, armB) => { const S = c.spec, hr = S.headR, bw = S.bw, bh = S.bh, legL = S.h - hr * 1.72 - bh, by = legL - 0.02, top = by + bh, shY = top - bh * 0.18, shX = bw * 0.44;
    const arm = (side, a) => { const L1 = bh * 0.42, L2 = bh * 0.4, sx = side * shX, ex = sx + side * Math.sin(a[0]) * L1, ey = shY - Math.cos(a[0]) * L1; return [ex + side * Math.sin(a[0] + a[1]) * L2, ey - Math.cos(a[0] + a[1]) * L2]; };
    const A = arm(-1, armA), B = arm(1, armB); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; };
  const golfer = (c, who, hi, bx, by, a, swing = 0, o = {}) => {
    const cam = kit.cur.camera, f = V(Math.cos(a), 0, Math.sin(a)), side = o.side ?? 1, n = V(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(side), bp = hw(hi, bx, by);
    const feet = bp.clone().addScaledVector(n, o.stand ?? 0.36).addScaledVector(f, o.fwd ?? -0.04); feet.y = FY;
    const [ax] = kit.toScreen(bp), [tx] = kit.toScreen(bp.clone().addScaledVector(f, 1)), dir = o.dir ?? (tx >= ax ? 1 : -1);
    const armA = o.armA || [-0.75, -0.25], armB = o.armB || [0.35, 0.15];
    P(c, { pos: feet, dir, expr: o.expr || "determined", armA, armB, look: o.look || [0.6, -0.5], ...o.p });
    // the putter: from the hands to a blade just behind the ball, swinging along the line
    const pt = putters[who], th = Math.atan2(cam.position.x - feet.x, cam.position.z - feet.z), R = V(Math.cos(th), 0, -Math.sin(th)), [hx, hy] = handsAt(c, armA, armB);
    const handW = feet.clone().addScaledVector(R, hx * dir).add(V(0, hy, 0));
    const headW = bp.clone().addScaledVector(f, -(BRM + 0.06) - swing * 0.32).add(V(0, 0.028 + Math.max(0, Math.abs(swing) - 0.15) * 0.12, 0));
    if (o.putter === false) { pt.g.visible = false; return { feet, dir }; }
    pt.g.visible = true; const d = handW.clone().sub(headW), L = d.length(); pt.shaft.position.copy(headW); pt.shaft.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); pt.shaft.scale.set(1, L, 1);
    pt.grip.position.copy(headW.clone().addScaledVector(d, 0.88)); pt.grip.quaternion.copy(pt.shaft.quaternion);
    pt.blade.position.copy(headW); pt.blade.rotation.set(0, -Math.atan2(n.z, n.x), 0);
    return { feet, dir, handW, headW }; };
  const hidePutters = () => Object.values(putters).forEach((p) => (p.g.visible = false));
  // a spectator row: drawn folk at points, facing the camera
  const crowd = (pts, lt, f = () => ({})) => pts.forEach((p, i) => i < folk.length && P(folk[i], { pos: p, dir: i % 2 ? 1 : -1, expr: "happy", armA: [0.3, 0.3], armB: [0.3, 0.3], t: lt + i, ...f(i, p) }));
  const cheerO = (lt, i) => ({ expr: "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.07, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });
  // the crowd round hole 12: along the path beyond it and by the leaderboard
  const H12 = [...Array.from({ length: 6 }, (_, i) => V(7.4 + i * 1.15, 0, 12.85 + (i % 2) * 0.35)), V(15.6, 0, 8.4), V(16.1, 0, 11.6), V(15.9, 0, 7.2)];
  // overlay: labels, banners (game words), the game's aim guide and power bar
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x + dx, y + dy, px * s, col, rot, clamp(k * 4)); });
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.35 ? Math.max(0, (dur - a) / 0.35) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  // the game's hole card: a dark green box, HOLE n in yellow, "name · Par n" under it
  const holeCard = (hi, a, y = 250, dur = 2.2) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = Math.min(1, a * 5, (dur - a) * 3); g.save(); g.globalAlpha = Math.max(0, k); g.fillStyle = "rgba(8,24,14,.88)"; g.beginPath(); g.roundRect(W / 2 - 330, y - 95, 660, 190, 40); g.fill();
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd23f"; g.font = "400 96px 'Luckiest Guy', sans-serif"; g.fillText(`HOLE ${hi + 1}`, W / 2, y - 22); g.fillStyle = "#ffffff"; g.font = "400 46px 'Luckiest Guy', sans-serif"; g.fillText(`${HOLES[hi].name} · Par ${HOLES[hi].par}`, W / 2, y + 52); g.restore(); }); };
  // the aim guide (white dots along the aim, 50 + p * 230 long) and the pull line behind the ball (green / yellow / red)
  // with the power bar under the ball, as the game draws them, on the ground
  const aimGuide = (hi, bx, by, a, p, k = 1) => k > 0 && kit.draw((g) => { const ca = Math.cos(a), sa = Math.sin(a), L = 50 + p * 230, S = (x, y) => kit.toScreen(hw(hi, x, y, FY + 0.01)); g.save();
    for (let d = 24; d < L; d += 16) { const [x, y] = S(bx + ca * d, by + sa * d), [x2] = S(bx + ca * d + 3.5, by + sa * d), r = Math.max(3, Math.abs(x2 - x) * 1.0 + 4); g.globalAlpha = k * 0.9 * (1 - d / (L + 20)); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    if (p > 0) { const col = p < 0.5 ? "#5fe08a" : p < 0.8 ? "#ffd23f" : "#ff5a5a", [x0, y0] = S(bx - ca * 18, by - sa * 18), [x1, y1] = S(bx - ca * (18 + p * 70), by - sa * (18 + p * 70)); g.globalAlpha = k; g.strokeStyle = "#141018"; g.lineCap = "round"; g.lineWidth = 22; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = col; g.lineWidth = 13; g.stroke();
      const [px, py] = S(bx, by); const bw = 260, bh = 34, yb = py + 90; g.fillStyle = "rgba(0,0,0,.6)"; g.beginPath(); g.roundRect(px - bw / 2, yb, bw, bh, 17); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(px - bw / 2 + 6, yb + 6, (bw - 12) * p, bh - 12, 11); g.fill(); }
    g.restore(); });
  // a drawn finger dragging back (the "drag back and let go")
  const finger = (x, y, k, press = 1) => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = k; g.translate(x, y); g.rotate(-0.5); g.lineJoin = "round"; g.lineWidth = 9; g.strokeStyle = "#1d1b1f"; g.fillStyle = "#ffffff";
    g.beginPath(); g.roundRect(-22, -10, 44, 120, 22); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-40, 70, 80, 100, 30); g.fill(); g.stroke(); if (press) { g.globalAlpha = k * 0.6 * press; g.strokeStyle = "#ffd23f"; g.lineWidth = 8; g.beginPath(); g.arc(0, -16, 34, 0, TAU); g.stroke(); } g.restore(); });
  const popup = (p, text, a, col = "#7ad8ff", px = 80) => a > 0 && a < 1.6 && kit.draw((g) => { const [x, y] = kit.toScreen(p); const k = Math.min(1, a * 6), f = a > 1.2 ? (1.6 - a) / 0.4 : 1; kit.ink(g, text, x, y - 40 - a * 60, px * (0.7 + 0.3 * k), col, -0.04, k * f); });
  const flash = (k) => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  const speedLines = (k, lt, cx = W / 2, cy = H * 0.5, col = "#ffffff") => k > 0.02 && kit.draw((g) => { g.save(); g.lineCap = "round";
    for (let i = 0; i < 26; i++) { const a = (i * 2.4 + 0.3) % TAU, ph = (lt * 2.6 + hsh(i, 3)) % 1, r0 = 380 + ph * 900, len = 160 + 260 * hsh(i, 5);
      g.globalAlpha = k * 0.55 * Math.sin(ph * Math.PI); g.strokeStyle = col; g.lineWidth = 4 + 6 * hsh(i, 7); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.2); g.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 1.2); g.stroke(); } g.restore(); });
  // particles
  const parts = (f) => { G.sparks.clear(); G.drops.clear(); if (f) f(); G.sparks.done(); G.drops.done(); };
  const burstAt = (pool, p0, age, n, speed, life, cols, seed, up = 2, spread = TAU, dir = 0, size = 1) => { for (let j = 0; j < n; j++) { const h1 = hsh(seed, j, 1), h2 = hsh(seed, j, 2), h3 = hsh(seed, j, 3), lf = life * (0.6 + 0.7 * h3); if (age < 0 || age > lf) continue;
      const a = dir + (h1 - 0.5) * spread, v = speed * (0.35 + 0.65 * h2), d = (1 - Math.exp(-3 * age)) / 3, vy = up * (0.4 + h3 * 0.9);
      pool.add(V(p0.x + Math.cos(a) * v * d, Math.max(FY, p0.y + vy * age - 4.9 * age * age), p0.z + Math.sin(a) * v * d), C3(cols[j % cols.length]), size * (1 - age / lf * 0.5)); } };
  const splashFx = (p, age, seed = 3) => { burstAt(G.drops, p, age, 70, 1.6, 0.9, ["#ffffff", "#bfeaff", "#7ad8ff"], seed, 3.2); if (age >= 0 && age < 1.1) { ripple.visible = true; ripple.position.set(p.x, FY + 0.008, p.z); ripple.scale.setScalar(0.06 + age * 0.55); ripple.material.opacity = 0.8 * (1 - age / 1.1); } };
  const bumpSquash = (h, r, gt) => { for (const b of h.bumpers) { const e = r.ev.filter((x) => x.k === "bump" && x.b[0] === b.x && x.b[1] === b.y).map((x) => gt - x.t).filter((x) => x >= 0 && x < 0.6)[0]; const k = e != null ? 1 + Math.sin(e * 20) * 0.12 * (1 - e / 0.6) : 1; b.g.scale.set(k, 1, k); } };
  // the leaderboard rows after n holes (and Rex's extra stroke)
  const rows = (n, o = {}) => [{ name: "REX", col: "#f2c230", cards: CARD.rex.map((c, i) => (i < n ? c : null)), total: n ? tot(CARD.rex, n) + (o.rexPlus || 0) : null, extra: o.rexExtra },
    { name: "POPPY", col: "#ff5a8a", cards: CARD.pop.map((c, i) => (i < (o.popN ?? n) ? c : null)), total: (o.popN ?? n) ? tot(CARD.pop, o.popN ?? n) : null }];
  const FX = { grain: 0, vignette: 0.2 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  const H12P = (x, y, h) => hw(11, x, y, h);
  const FIN = PU.final, FA = FIN.a, FT0 = FIN.t0, BAR = FIN.t0 + 0.62;   // the moment her ball slips past the bar
  const setBoardDefault = () => G.board.userData.set(rows(11, { popN: 11 }), { title: "LEADERBOARD", cur: 11 });

  // the last putt (the hook and the climax share it): Poppy at her ball on 12, Rex watching by the board side
  const lastPutt = (gt, o = {}) => {
    G.animate(o.t ?? gt, { 11: gt }); const b = placeBall(popBall, FIN, gt);
    return b; };

  const SH = {
    // 1-2. Last hole. One putt left. And a spinner in the way. / Sink it, and she beats the champ.
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, fz = sh.L("h2") - 0.15, hit = Math.min(1.0, fz * 0.35);
      const gt = lt < hit ? FT0 : lt < fz ? lerp(FT0, BAR, (lt - hit) / (fz - hit)) : BAR;
      lastPutt(gt, { t: lt < fz ? gt : BAR }); setBoardDefault();
      const bp = H12P(720, 450), sp = H12P(900, 380), mid = bp.clone().lerp(sp, 0.5); G.focus(mid, 8);
      const bb = H12P(ballAt(FIN, BAR).x, ballAt(FIN, BAR).y, FY + BRM);
      if (lt < fz) { const k = ease(clamp(lt / fz)); aimC(cam, bp.clone().add(V(lerp(-2.5, -2.2, k), lerp(1.35, 1.2, k), lerp(-0.45, -0.3, k))), bp.clone().add(V(1.0, 0.3, 0.55)), 46); hand(cam, 0.01, lt); }
      else { const l = lt - fz, k = ease(clamp(l / (D - fz))), ang = lerp(-0.05, -0.07, k), R = lerp(2.3, 2.15, k); aimC(cam, bb.clone().add(V(Math.cos(ang) * R, 0.6, Math.sin(ang) * R)), bb.clone().add(V(-0.85, 0.22, 0.22)), 46); }
      const sw = lt < hit ? Math.sin(clamp(lt / hit) * Math.PI) * 0.45 * (lt < hit * 0.7 ? 1 : -1) : -0.35;
      golfer(lt > fz ? popHi : popHi, "pop", 11, 720, 450, FA, lt < hit ? (lt < hit * 0.75 ? sm(0, hit * 0.75, lt) * 0.45 : lerp(0.45, -0.4, sm(hit * 0.75, hit, lt))) : -0.4, { expr: lt > hit ? "determined" : "determined" });
      P(rexHi, { pos: H12P(1045, 380, 0).add(V(0.9, 0, 1.6)), dir: -1, expr: lt > fz ? "smug" : "smug", armA: [0.9, 1.9], armB: [0.9, 1.9] }); putters.rex.g.visible = false;
      crowd(H12, lt);
      parts();
      if (lt > fz) { const l = lt - fz; flash(0.6 * (1 - l / 0.25)); kit.draw((g) => kit.ink(g, "1 PUTT TO WIN", W / 2, H * 0.17, 100 * (0.7 + 0.3 * eo((l - 0.3) * 3)), "#ffd23f", -0.04, clamp((l - 0.3) * 5))); }
      return R0({ capY: H * 0.8, post: lt > fz ? dofTo(H12P(880, 390), 0.0006, 0.006) : {} });
    },

    // 3. Rewind to the start. (up and away over the whole park, everything spinning backwards)
    rewind(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.animate(-lt * 6); noTrail(); hidePutters(); parts();
      popBall.visible = rexBall.visible = spare.visible = false; G.focus(V(0, 0, 0), 30);
      const c = H12P(860, 390); aimC(cam, c.clone().lerp(V(-4, 34, 40), Math.pow(k, 0.8)).add(V(0, 1.5, -2)), c.clone().lerp(V(0, 0, 0), k), lerp(46, 52, k));
      rewindFx(Math.sin(clamp(lt / D) * Math.PI) * 0.9 + 0.1, lt); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, 200, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.62 });
    },

    // 4. Tiny Tee. Twelve holes of mini golf. Fewest putts wins. (the park from the sky, coming down to hole 1)
    park(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.animate(lt + 3); noTrail(); hidePutters(); parts(); popBall.visible = rexBall.visible = spare.visible = false;
      G.focus(V(0, 0, 0), 26);
      const t1 = hw(0, 290, 370); aimC(cam, V(lerp(-14, -16.5, k), lerp(30, 5.5, k), lerp(34, -2.5, k)), V(lerp(0, t1.x + 2, k), 0, lerp(0, t1.z, k)), lerp(54, 46, k));
      // a few people about: Rex and Poppy by hole 1
      P(rex, { pos: hw(0, 250, 330, FY), dir: 1, expr: "smug", armA: [0.9, 1.9], armB: [0.9, 1.9] }); P(pop, { pos: hw(0, 250, 420, FY), dir: 1, expr: "happy" });
      crowd(H12, lt);
      const wt = wordAt(sh, "s1", /^tiny/i, 0.05), w12 = wordAt(sh, "s1", /^twelve/i, 0.3), wf = wordAt(sh, "s1", /^few$/i, 0.7);
      kit.draw((g) => { const a0 = clamp((lt - wt) * 5); g.save(); g.globalAlpha = a0; g.translate(W / 2, H * 0.17); const s = 0.7 + 0.3 * eo((lt - wt) * 3); g.scale(s, s); g.rotate(-0.05); g.font = "400 170px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 34; g.strokeStyle = "#1d1b1f"; g.strokeText("TINY TEE", 0, 0); g.fillStyle = "#ffd23f"; g.fillText("TINY TEE", 0, 0); g.restore();
        kit.ink(g, "12 HOLES", W / 2, H * 0.27, 100 * (0.7 + 0.3 * eo((lt - w12) * 3)), "#ffffff", -0.05, clamp((lt - w12) * 5));
        kit.ink(g, "AS FEW PUTTS AS YOU CAN", W / 2, H * 0.345, 72 * (0.7 + 0.3 * eo((lt - wf) * 3)), "#5fe08a", -0.05, clamp((lt - wf) * 5)); });
      return R0({ capY: H * 0.8 });
    },

    // 5. Rex. Gold Rush ball. Never misses. (hole 1 tee: the gold ball shining, the crown, the shades)
    rex(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.animate(lt + 6); noTrail(); parts(); popBall.visible = spare.visible = false; hidePutters();
      const r = PU.rexAce; placeBall(rexBall, r, 0, { trail: false }); const bp = hw(0, 290, 370); G.focus(bp, 6);
      aimC(cam, bp.clone().add(V(lerp(-0.7, -0.5, k), lerp(0.75, 0.8, k), lerp(-3.7, -3.4, k))), bp.clone().add(V(0, 0.68, 0.3)), 40);
      const go = wordAt(sh, "s2", /^gold/i, 0.3), nv = wordAt(sh, "s2", /^never/i, 0.7);
      golfer(rexHi, "rex", 0, 290, 370, 0, 0, { expr: lt > nv ? "smug" : "grin", armA: lt > go && lt < nv ? [-0.75, -0.25] : [-0.75, -0.25], look: [0.2, 0.1] });
      kit.sparkle(bp.clone().add(V(0, 0.1, 0)), lt, sm(go - 0.1, go + 0.3, lt), 120);
      label(bp.clone().add(V(0, 0.05, 0)), "GOLD RUSH", (lt - go) / 0.5, "#ffd23f", 70, -170, -40);
      if (lt > nv - 0.1) label(head(rexHi).add(V(0, 0.5, 0)), "NEVER MISSES", (lt - nv) / 0.5, "#ffffff", 66, 0, -30);
      return R0({ post: dofTo(head(rexHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 6. Poppy. Eight years old. The free white ball. (beside him, small, the plain white ball)
    poppy(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.animate(lt + 9); noTrail(); parts(); rexBall.visible = spare.visible = false; hidePutters();
      const bp = hw(0, 290, 400); popBall.visible = true; popBall.userData.put(bp); G.focus(bp, 6);
      aimC(cam, bp.clone().add(V(lerp(-0.55, -0.4, k), lerp(0.5, 0.55, k), lerp(-2.5, -2.25, k))), bp.clone().add(V(0, 0.42, 0.3)), 40);
      const ei = wordAt(sh, "s3", /^eight/i, 0.3), fr = wordAt(sh, "s3", /^free/i, 0.75);
      golfer(popHi, "pop", 0, 290, 400, 0, 0, { expr: lt > fr ? "determined" : "smile", look: [0.2, 0.1], armB: lt > ei && lt < ei + 0.8 ? [2.5, 0.3] : [0.35, 0.15], armA: [-0.75, -0.25] });
      label(bp.clone().add(V(0, 0.05, 0)), "CLASSIC · FREE", (lt - fr) / 0.5, "#ffffff", 60, -150, -60);
      if (lt > ei) label(head(popHi).add(V(0, 0.42, 0)), "AGE 8", (lt - ei) / 0.5, "#ff8ab0", 72, 0, 0);
      return R0({ post: dofTo(head(popHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 7. Drag back and let go. The further you pull, the harder you hit. (Rex on the tee of 1, the game's aim guide and power
    // bar on the green, a finger dragging back; let go on the last word)
    drag(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.animate(lt + 12); parts(); popBall.visible = spare.visible = false; noTrail();
      const r = PU.rexAce; placeBall(rexBall, r, 0, { trail: false }); const bp = hw(0, 290, 370); G.focus(bp, 8);
      const lg = wordAt(sh, "s4", /^go/i, 0.3), fu = wordAt(sh, "s4", /^further/i, 0.5), hd = wordAt(sh, "s4", /^hit/i, 0.85);
      const p = lt < fu ? 0.32 * sm(0.2, lg, lt) : lerp(0.32, 0.76, sm(fu, hd, lt));
      aimC(cam, bp.clone().add(V(lerp(-1.3, -1.15, k), lerp(1.65, 1.55, k), lerp(-2.3, -2.1, k))), bp.clone().add(V(0.55, 0.2, 0.3)), 50);
      golfer(rexHi, "rex", 0, 290, 370, 0, p * 0.6, { expr: "grin", look: [0.6, -0.4] });
      aimGuide(0, 290, 370, 0, p, sm(0.05, 0.3, lt));
      const [x0, y0] = kit.toScreen(hw(0, 290 - 40 - p * 70, 370, FY)); finger(x0, y0 + 40, sm(0.1, 0.35, lt) * (1 - sm(D - 0.3, D - 0.1, lt)), 1);
      if (lt > lg - 0.1) label(hw(0, 290 - 120, 370, FY), "PULL BACK", (lt - lg) / 0.4, "#ffd23f", 64, 0, 170);
      if (lt > hd) label(hw(0, 520, 370, FY + 0.3), "HARDER!", (lt - hd) / 0.4, "#ff9a5a", 72, 0, -80);
      return R0({ capY: H * 0.84 });
    },

    // 8. Rex: hole in one. (following the gold ball down hole 1 and in; HOLE IN ONE!)
    ace(lt, sh) {
      const cam = use(G), D = sh.dur, r = PU.rexAce, gt = tmap([[0, 0], [D * 0.85, r.t1 + 0.1], [D, r.t1 + 0.4]])(lt); G.animate(lt + 15); parts(); popBall.visible = spare.visible = false;
      const b = placeBall(rexBall, r, gt, { gold: true }), cup = hw(0, 990, 370); G.focus(cup, 8);
      const k = ease(clamp(lt / D)), q = b.p.clone().lerp(cup, 0.2); q.x = Math.min(q.x, cup.x - 0.9);
      { const rx = hw(0, 290, 420, 0.75), tg = b.p.clone(); tg.x = Math.min(tg.x, cup.x); aimC(cam, hw(0, lerp(150, 700, sm(D * 0.15, D * 0.95, lt)), 160, 1.2), rx.lerp(tg, sm(D * 0.22, D * 0.65, lt)), 46); }
      golfer(rexHi, "rex", 0, 290, 370, 0, -0.45, { expr: "grin", putter: true });
      if (gt > r.t1) { const a = gt - r.t1; banner("HOLE IN ONE!", "#ffd23f", a * 1.2 + 0.05, H * 0.28, 116, 2.4); kit.confetti(a, clamp(a * 3)); }
      return R0({ capY: H * 0.82 });
    },

    // 9. Poppy pulled way too hard. (hole 1, close to the cup: the pull line red and full, then the swing)
    lip(lt, sh) {
      const cam = use(G), D = sh.dur, r = PU.popLip, hit = D - 0.25, gt = lt < hit ? 0 : (lt - hit) * 0.7; G.animate(lt + 18); parts(); rexBall.visible = spare.visible = false;
      const b = placeBall(popBall, r, gt), bp = hw(0, 800, 400), cup = hw(0, 990, 370); G.focus(bp, 6);
      const k = ease(clamp(lt / D)); aimC(cam, bp.clone().add(V(lerp(-0.9, -0.8, k), lerp(0.95, 0.85, k), lerp(-2.4, -2.15, k))), bp.clone().lerp(cup, 0.3).add(V(0, 0.32, 0.5)), 48);
      const p = sm(0.1, hit * 0.8, lt); golfer(popHi, "pop", 0, 800, 400, r.a, lt < hit ? p * 0.95 : -0.4, { expr: lt > hit * 0.5 ? "grimace" : "determined", look: [0.5, -0.4] });
      if (lt < hit + 0.05) aimGuide(0, 800, 400, r.a, p, sm(0, 0.15, lt));
      if (lt > hit * 0.55) kit.draw((g) => kit.ink(g, "MAX POWER", W / 2, H * 0.2, 80 * (0.7 + 0.3 * eo((lt - hit * 0.55) * 3)), "#ff5a5a", -0.04, clamp((lt - hit * 0.55) * 4)));
      if (lt > hit) shake(cam, 0.02, lt);
      return R0({ capY: H * 0.84 });
    },

    // 10. Too fast, and the cup spits it right back out. (slow motion at the cup: the ball clips the hole and flies on)
    spit(lt, sh) {
      const cam = use(G), D = sh.dur, r = PU.popLip, lp = ev(r, "lip").t, gt = tmap([[0, lp - 0.12], [D * 0.55, lp + 0.05], [D, r.t1]])(lt); G.animate(lt + 21); parts(); spare.visible = false;
      const b = placeBall(popBall, r, gt), cup = hw(0, 990, 370); G.focus(cup, 6);
      const k = ease(clamp(lt / D)); aimC(cam, cup.clone().add(V(lerp(-0.25, -0.45, k), lerp(0.55, 0.85, k), lerp(-1.25, -1.9, k))), cup.clone().add(V(0.3, 0.2, 0.2)), 44);
      // Rex, behind the cup, laughing at it
      P(rexHi, { pos: cup.clone().add(V(1.0, -FY, 0.9)), dir: -1, expr: lt > D * 0.5 ? "laugh" : "smug", armA: [0.9, 1.9], armB: lt > D * 0.5 ? [2.4, 0.4] : [0.9, 1.9], laughTears: lt > D * 0.6 ? 1 : 0, bounce: lt > D * 0.5 ? Math.abs(Math.sin(lt * 14)) * 0.03 : 0 });
      hidePutters();
      if (gt > lp) label(cup.clone().add(V(0, 0.12, 0)), "TOO FAST!", (gt - lp) * 3, "#ff5a5a", 84, 0, -120);
      return R0({ capY: H * 0.84, post: dofTo(cup, 0.0006, 0.006) });
    },

    // 11. Bumpers fire it back even faster. (Bumper Alley: straight into the middle bumper and straight back at her)
    bump(lt, sh) {
      const cam = use(G), D = sh.dur, r = PU.bump, be = ev(r, "bump").t, gt = tmap([[0, 0], [D * 0.35, be], [D, be + 0.62]])(lt); G.animate(lt + 24); rexBall.visible = spare.visible = false;
      const b = placeBall(popBall, r, gt); bumpSquash(G.holes[2], r, gt); const bm = hw(2, 700, 370); G.focus(bm, 8); parts();
      const k = ease(clamp(lt / D)); aimC(cam, hw(2, lerp(470, 440, k), 820, 2.3), hw(2, 470, 360, 0.15), 50);
      const back = gt > be + 0.2; golfer(popHi, "pop", 2, 260, 370, 0, back ? -0.1 : -0.4, { expr: back ? "shock" : "happy", side: -1, p: back ? { bounce: Math.abs(Math.sin(lt * 18)) * 0.04 } : {} });
      if (gt > be) { label(bm.clone().add(V(0, 0.3, 0)), "BOING!", (gt - be) * 3, "#ff5a8a", 80, 0, -60); }
      if (gt > be + 0.15) label(b.p.clone().add(V(0, 0.15, 0)), "FASTER!", (gt - be - 0.15) * 3, "#ffd23f", 70, 0, -70);
      if (gt > be) speedLines(0.6 * (1 - clamp((gt - be) / 0.6)), lt);
      return R0({ capY: H * 0.84 });
    },

    // 12. Sand slows it right down. Ice? It just keeps going. (Sand Trap: it dies in the bunker; Ice Rink: it glides on)
    sandice(lt, sh) {
      const cam = use(G), D = sh.dur, ic = wordAt(sh, "s9", /^ice/i, 0.5) - 0.15, seg = lt < ic ? 0 : 1; G.animate(lt + 27); rexBall.visible = spare.visible = false; hidePutters();
      if (!seg) { const r = PU.sand, gt = tmap([[0, 0], [ic, r.t1 + 0.3]])(lt), b = placeBall(popBall, r, gt), sp = hw(3, 780, 470); G.focus(sp, 6);
        aimC(cam, sp.clone().add(V(-1.8, 1.0, 1.4)), sp.clone().add(V(-0.3, 0, -0.1)), 48);
        parts(() => { for (let j = 0; j < 12; j++) { const te = gt - j * 0.04; if (te < r.t0 + 0.12 || te > r.t1) continue; const q = ballAt(r, te); burstAt(G.drops, hw(3, q.x, q.y, FY + 0.02), gt - te, 4, 0.8, 0.5, ["#e8c878", "#f4dea0", "#c8a050"], te * 100, 1.6); } });
        if (gt > r.t1 - 0.1) label(b.p.clone().add(V(0, 0.15, 0)), "STUCK!", (gt - r.t1 + 0.1) * 3, "#efd48a", 76, 0, -80);
        return R0({ capY: H * 0.84 }); }
      const l = lt - ic, r = PU.ice, gt = 0.05 + l * 0.95, b = placeBall(popBall, r, gt); parts(); G.focus(b.p, 8);
      aimC(cam, b.p.clone().add(V(-1.3, 0.55, 1.25)), b.p.clone().add(V(0.5, 0.05, 0)), 50);
      label(b.p.clone().add(V(0, 0.12, 0)), "WHEEE!", (l - 0.25) * 2.5, "#bfeeff", 76, 0, -90);
      return R0({ capY: H * 0.84 });
    },

    // 13. Water? Splash. Plus one stroke. (Bridge Over Water: into the pond; SPLASH! +1, the game's words)
    water(lt, sh) {
      const cam = use(G), D = sh.dur, r = PU.water, sp = wordAt(sh, "s10", /^splash/i, 0.4), gt = tmap([[0, 0], [sp, r.t1], [D, r.t1 + (D - sp)]])(lt); G.animate(lt + 30); rexBall.visible = spare.visible = false;
      const b = placeBall(popBall, r, gt), at = hw(6, ...r.splashAt); G.focus(at, 8); ripple.visible = false;
      parts(() => splashFx(at, gt - r.t1, 5));
      aimC(cam, hw(6, 20, 500, 2.3), hw(6, 340, 338, 0.0), 50);
      golfer(popHi, "pop", 6, 250, 370, r.a, gt > 0.1 ? -0.4 : 0, { expr: gt > r.t1 + 0.1 ? "shock" : "determined", side: -1 });
      popup(at.clone().add(V(0, 0.2, 0)), "SPLASH! +1", gt - r.t1, "#7ad8ff", 84);
      // back to the spot it was hit from (the game puts it back)
      if (gt > r.t1 + 0.6) { spare.visible = true; spare.userData.put(hw(6, 250, 370)); spare.scale.setScalar(clamp((gt - r.t1 - 0.6) * 4)); }
      return R0({ capY: H * 0.84 });
    },

    // 14. Nine holes in. Rex leads by one. (the leaderboard: 22 to 23)
    board(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.animate(lt + 33); noTrail(); hidePutters(); parts(); popBall.visible = rexBall.visible = spare.visible = false; ripple.visible = false;
      const lb = wordAt(sh, "s11", /^leads/i, 0.6); G.board.userData.set(rows(9), { title: "LEADERBOARD", hi: lt > lb ? 0 : -1, k: clamp(lt / 0.7) });
      const b = G.board.position.clone(); G.focus(b, 10);
      aimC(cam, b.clone().add(V(lerp(-11.6, -10.8, k), lerp(2.4, 2.6, k), lerp(0.3, 0.1, k))), b.clone().add(V(0, 3.4, 0)), 46);
      P(rex, { pos: b.clone().add(V(-2.4, 0, -1.25)), dir: 1, expr: "smug", armA: [0.9, 1.9], armB: lt > lb ? [2.6, 0.3] : [0.9, 1.9] }); P(pop, { pos: b.clone().add(V(-2.4, 0, 1.25)), dir: -1, expr: "worried" });
      return R0({ capY: H * 0.68 });
    },

    // 15. Portal Jump. Two islands, one portal. (hole 10 from above: two greens and the gap between, the purple and pink portals)
    portal(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.animate(lt + 36); noTrail(); parts(); rexBall.visible = spare.visible = false;
      placeBall(popBall, PU.portal, 0, { trail: false }); const c = hw(9, 640, 370); G.focus(c, 8);
      aimC(cam, hw(9, lerp(-120, -60, k), 370, lerp(5.2, 4.8, k)), hw(9, 660, 370, 0), 52);
      golfer(pop, "pop", 9, 250, 370, 0, 0, { expr: "determined", side: -1 });
      holeCard(9, lt, 250, D + 0.4);
      const w2 = wordAt(sh, "s12", /^two/i, 0.4), w1 = wordAt(sh, "s12", /^one/i, 0.75);
      if (lt > w2) { label(hw(9, 330, 370, FY), "ISLAND 1", (lt - w2) * 2.5, "#ffffff", 60, 0, 60); label(hw(9, 960, 370, FY), "ISLAND 2", (lt - w2 - 0.15) * 2.5, "#ffffff", 60, 0, -50); }
      if (lt > w1) { label(hw(9, 470, 370, FY + 0.1), "IN", (lt - w1) * 2.5, "#b07aff", 60, 0, -50); label(hw(9, 800, 370, FY + 0.1), "OUT", (lt - w1 - 0.1) * 2.5, "#ff7ad9", 60, 0, -50); }
      return R0({ capY: H * 0.76 });
    },

    // 16. Poppy went straight through it... hole in one! (in the purple portal, out of the pink, rolling into the cup)
    warp(lt, sh) {
      const cam = use(G), D = sh.dur, r = PU.portal, pe = ev(r, "portal").t, ho = wordAt(sh, "s13", /^hole/i, 0.6) - 0.15, gt = tmap([[0, 0], [ho - 0.25, r.t1 - 0.02], [ho, r.t1 + 0.05], [D, r.t1 + 0.6]])(lt); G.animate(lt + 39); rexBall.visible = spare.visible = false;
      const b = placeBall(popBall, r, gt), c = hw(9, 640, 370); G.focus(c, 8); G.board.userData.set(rows(gt > r.t1 ? 10 : 9), { title: "LEADERBOARD", cur: gt > r.t1 ? 9 : -1 });
      const k = ease(clamp(lt / D)); aimC(cam, hw(9, lerp(60, 180, k), 480, lerp(1.7, 1.5, k)), hw(9, lerp(700, 860, k), 370, -1.1), 50);
      golfer(pop, "pop", 9, 250, 370, 0, gt > 0.05 ? -0.4 : 0, { expr: gt > r.t1 ? "happy" : "determined", side: -1, p: gt > r.t1 ? { bounce: Math.abs(Math.sin(lt * 12)) * 0.06 } : {}, ...(gt > r.t1 ? { armB: [2.7, 0.2] } : {}) });
      parts(() => { for (const [x, y, s] of [[470, 370, 0], [800, 370, 1]]) burstAt(G.sparks, hw(9, x, y, FY + 0.05), gt - pe, 30, 1.6, 0.45, ["#b07aff", "#ffffff", "#ff7ad9"], 7 + s, 1.5); });
      if (gt > r.t1) { const a = gt - r.t1; banner("HOLE IN ONE!", "#ffd23f", Math.max(0.16, lt - ho + 0.34), H * 0.17, 124, 2.6); kit.confetti(a, clamp(a * 3)); }
      return R0({ capY: H * 0.84 });
    },

    // 17. All square, going into the last hole. (hole 12's card; the two of them at the tee, face to face)
    square(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.animate(lt + 42); noTrail(); hidePutters(); parts(); popBall.visible = rexBall.visible = spare.visible = false;
      G.board.userData.set(rows(11), { title: "ALL SQUARE", cur: 11 }); const t = H12P(230, 520); G.focus(t, 8);
      aimC(cam, t.clone().add(V(lerp(-1.3, -1.1, k), lerp(0.9, 0.85, k), lerp(-3.3, -3.0, k))), t.clone().add(V(0.12, 0.6, 0.2)), 44);
      P(rexHi, { pos: t.clone().add(V(0.45, 0, -0.05)), dir: -1, expr: "smug", armA: [0.9, 1.9], armB: [0.9, 1.9] }); P(popHi, { pos: t.clone().add(V(-0.25, 0, 0.35)), dir: 1, expr: "determined", look: [0.6, 0.3] });
      holeCard(11, lt - 0.1, 250, D + 0.4);
      const sq = wordAt(sh, "s14", /^square/i, 0.3); if (lt > sq) kit.draw((g) => kit.ink(g, "27 – 27", W / 2, H * 0.66, 120 * (0.7 + 0.3 * eo((lt - sq) * 3)), "#ffffff", -0.04, clamp((lt - sq) * 5)));
      return R0({ post: dofTo(t.clone().add(V(0.1, 0.6, 0.15)), 0.0008, 0.007), capY: H * 0.84 });
    },

    // 18. Rex went for glory. Full power. (his ball on 12, the pull line red to the end)
    glory(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), r = PU.rexLip; G.animate(lt + 45, { 11: 0 }); parts(); popBall.visible = spare.visible = false; noTrail();
      placeBall(rexBall, r, 0, { trail: false }); const bp = H12P(850, 420); G.focus(bp, 6); popBall.visible = true; popBall.userData.put(H12P(720, 450));
      aimC(cam, bp.clone().add(V(lerp(-1.4, -1.25, k), lerp(1.15, 1.05, k), lerp(-2.6, -2.4, k))), bp.clone().add(V(0.3, 0.38, 0.35)), 46);
      const fp = wordAt(sh, "s15", /^full/i, 0.5), p = lerp(0.3, 1, sm(fp - 0.3, fp + 0.3, lt));
      golfer(rexHi, "rex", 11, 850, 420, r.a, p * 0.9, { expr: lt > fp ? "grin" : "smug", look: [0.6, -0.2] });
      aimGuide(11, 850, 420, r.a, p, sm(0, 0.2, lt));
      if (lt > fp) label(head(rexHi).add(V(0, 0.45, 0)), "FULL POWER", (lt - fp) / 0.3, "#ff5a5a", 80, 0, -20);
      return R0({ capY: H * 0.84 });
    },

    // 19. Too fast. Lipped out! (the gold ball rockets at the cup, clips it and flies on to the wall)
    rexlip(lt, sh) {
      const cam = use(G), D = sh.dur, r = PU.rexLip, lp = ev(r, "lip").t, gt = tmap([[0, 0], [D * 0.3, lp - 0.04], [D * 0.6, lp + 0.05], [D, r.t1]])(lt); G.animate(lt + 48, { 11: gt });
      const b = placeBall(rexBall, r, gt, { gold: true }), cup = H12P(1045, 380); G.focus(cup, 6); parts(); spare.visible = false; popBall.visible = true; popBall.userData.put(H12P(720, 450));
      const k = ease(clamp(lt / D)); aimC(cam, cup.clone().add(V(lerp(1.25, 1.15, k), lerp(0.95, 1.0, k), lerp(-1.35, -1.25, k))), cup.clone().add(V(-0.7, 0.62, 0.35)), 48);
      golfer(rexHi, "rex", 11, 850, 420, r.a, -0.45, { expr: gt > lp + 0.05 ? "shock" : "grin" });
      banner("LIPPED OUT!", "#ff5a5a", lt - D * 0.433, H * 0.13, 110, 3);
      return R0({ capY: H * 0.84 });
    },

    // 20. Poppy. One putt to win. (low behind her ball: the spinner sweeping, the cup, the leaderboard beyond)
    setup(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.animate(FT0 - D + lt, { 11: FT0 - 1.6 - D + lt }); noTrail(); parts(); spare.visible = false;
      placeBall(popBall, FIN, FT0 - 1); rexBall.visible = true; rexBall.userData.put(H12P(1045, 380).add(V(0, -BRM * 3, 0))); rexBall.visible = false;
      const bp = H12P(720, 450), sp = H12P(900, 380); G.focus(bp.clone().lerp(sp, 0.5), 8);
      aimC(cam, H12P(lerp(990, 960, k), lerp(530, 515, k), lerp(0.8, 0.72, k)), H12P(712, 492, 0.5), 46);
      golfer(popHi, "pop", 11, 720, 450, FA, 0, { expr: "determined", look: [0.7, 0.0] });
      setBoardDefault(); crowd(H12, lt);
      const wn = wordAt(sh, "s17", /^win/i, 0.7); if (lt > wn - 0.2) { const l = lt - wn + 0.2; kit.draw((g) => kit.ink(g, "1 PUTT TO WIN", W / 2, H * 0.12, 96 * (0.7 + 0.3 * eo(l * 3)), "#ffd23f", -0.04, clamp(l * 5))); }
      return R0({ capY: H * 0.84 });
    },

    // 21. She waited... and waited... now! (her eyes on the bar going round; on "now" the swing)
    slowmo(lt, sh) {
      const cam = use(G), D = sh.dur, nw = wordAt(sh, "s18", /^now/i, 0.8), gt0 = FT0 - (nw + 0.1) + lt; G.animate(lt + 50, { 11: Math.min(gt0, FT0) }); noTrail(); parts(); spare.visible = rexBall.visible = false;
      placeBall(popBall, FIN, FT0); const bp = H12P(720, 450), sp = H12P(900, 380); G.focus(bp, 6);
      const k = ease(clamp(lt / D)); aimC(cam, bp.clone().add(V(lerp(0.15, 0.2, k), lerp(0.75, 0.7, k), lerp(-1.25, -1.0, k))), bp.clone().add(V(0.2, 0.5, 0.36)), lerp(40, 34, k));
      const sw = lt < nw - 0.35 ? 0 : lt < nw ? sm(nw - 0.35, nw - 0.05, lt) * 0.3 : lerp(0.3, -0.35, sm(nw, nw + 0.15, lt));
      golfer(popHi, "pop", 11, 720, 450, FA, sw, { expr: "determined", look: [0.9 * Math.sin(lt * 4), -0.1], p: { sweat: 1 } });
      kit.sweat(head(popHi).add(V(0.28, 0.1, 0)), lt, sm(0.3, 0.8, lt));
      if (lt > nw - 0.05) label(head(popHi).add(V(0, 0.55, 0)), "NOW!", (lt - nw) / 0.3, "#5fe08a", 110, 0, -30);
      return R0({ post: dofTo(head(popHi), 0.0008, 0.007), capY: H * 0.84, fx: { vignette: 0.3 } });
    },

    // 22. Soft, past the spinner, and the cup pulls it in! (slow motion: the ball slips past the bar by a hair, nearly stops
    // at the lip, and the cup pulls it in)
    drop(lt, sh) {
      const cam = use(G), D = sh.dur, gt = tmap([[0, FT0 + 0.05], [D * 0.4, BAR + 0.05], [D * 0.85, FIN.t1 - 0.05], [D, FIN.t1 + 0.25]])(lt);
      lastPutt(gt); parts(); spare.visible = rexBall.visible = false; hidePutters();
      const b = ballAt(FIN, gt), bp = H12P(b.x, b.y), cup = H12P(1045, 380); G.focus(cup, 6);
      const k = ease(clamp(lt / D)), c0 = H12P(1180, 520, 0.7), c1 = H12P(1150, 490, 0.55);
      aimC(cam, c0.lerp(c1, k), H12P(950, 405, 0.1).lerp(H12P(1030, 385, 0), k), 40);
      P(popHi, { pos: H12P(720, 450).add(V(0, 0, 0.4)), dir: 1, expr: "worried" });
      if (gt > BAR - 0.05 && gt < BAR + 0.3) label(bp.clone().add(V(0, 0.18, 0)), "A HAIR!", (gt - BAR + 0.05) * 4, "#ffffff", 64, 0, -70);
      return R0({ capY: H * 0.84, post: dofTo(bp, 0.0007, 0.006), fx: { vignette: 0.32 } });
    },

    // 23. Birdie! (the game's word for one under par; the crowd, confetti)
    birdie(lt, sh) {
      const cam = use(G), D = sh.dur; G.animate(lt + 55, { 11: FIN.t1 + lt }); noTrail(); parts(); spare.visible = rexBall.visible = popBall.visible = false;
      const cup = H12P(1045, 380); G.focus(cup, 8); const pp = H12P(720, 450).add(V(0, 0, 0.4)); aimC(cam, pp.clone().add(V(2.3, 1.15, 1.0)), pp.clone().add(V(0, 0.75, 0.1)), 50);
      P(popHi, { pos: H12P(720, 450).add(V(0.1, 0, 0.4)), dir: 1, expr: "laugh", armA: [2.7, 0.2], armB: [2.7, 0.2], bounce: Math.abs(Math.sin(lt * 10)) * 0.1 });
      golfer(popHi, "pop", 11, 720, 450, FA, 0, { putter: false, expr: "laugh", armA: [2.7, 0.2], armB: [2.7, 0.2], p: { bounce: Math.abs(Math.sin(lt * 10)) * 0.1 } });
      crowd(H12, lt, (i) => cheerO(lt, i)); setBoardDefault();
      banner("BIRDIE!", "#ffd23f", lt + 0.05, H * 0.27, 150, D + 1); kit.confetti(lt, clamp(lt * 4));
      return R0({ capY: H * 0.84 });
    },

    // 24. Thirty to thirty-one. One stroke. The one Rex lipped out. (the leaderboard: Poppy on top; Rex's 4 on 12)
    results(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.animate(lt + 58); noTrail(); hidePutters(); parts(); popBall.visible = rexBall.visible = spare.visible = false;
      const on = wordAt(sh, "s21", /^one$/i, 0.45), lo = wordAt(sh, "s21", /^lipped/i, 0.8);
      const rr = rows(12); G.board.userData.set([rr[1], rr[0]], { title: "RESULTS", hi: lt > on ? 0 : -1, cur: lt > lo - 0.3 && Math.sin(lt * 14) > 0 ? 11 : -1, k: clamp(lt / 0.7) });
      const b = G.board.position.clone(); G.focus(b, 10);
      aimC(cam, b.clone().add(V(lerp(-11.6, -10.8, k), lerp(2.4, 2.6, k), lerp(-0.3, 0.0, k))), b.clone().add(V(0, 3.4, 0)), 46);
      P(pop, { pos: b.clone().add(V(-2.4, 0, 1.25)), dir: -1, expr: "laugh", armA: [2.7, 0.2], armB: [2.7, 0.2], bounce: Math.abs(Math.sin(lt * 9)) * 0.08 });
      P(rex, { pos: b.clone().add(V(-2.4, 0, -1.25)), dir: 1, expr: lt > lo ? "grimace" : "shock" });
      if (lt > on) kit.confetti(lt - on, clamp((lt - on) * 3));
      return R0({ capY: H * 0.68 });
    },

    // 25. So Rex threw his gold ball in the pond. Splash. Plus one. (by hole 12's water: the throw, the splash, SPLASH! +1;
    // his face goes purple)
    fume(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.animate(lt + 61); noTrail(); hidePutters(); popBall.visible = spare.visible = false; ripple.visible = false;
      const sp = wordAt(sh, "s22", /^splash/i, 0.6), th = wordAt(sh, "s22", /^threw/i, 0.25), pond = H12P(565, 235), from = H12P(465, 365, FY);
      G.board.userData.set(rows(12, { rexPlus: lt > sp + 0.4 ? 1 : 0, rexExtra: lt > sp + 0.4 ? "+1" : null }), { title: "RESULTS" });
      // the throw: an arc from his hand up and down into the pond, landing on "splash"
      const ft = clamp((lt - th) / (sp - th)), hand0 = from.clone().add(V(0.2, 1.3, -0.1)); G.focus(pond.clone().lerp(from, 0.5), 8);
      if (lt < sp) { const p = hand0.clone().lerp(pond, ft); p.y = lerp(hand0.y, FY + BRM, ft) + Math.sin(ft * Math.PI) * 1.6; rexBall.visible = true; rexBall.position.copy(p); rexBall.rotation.x = lt * 9; } else rexBall.visible = false;
      parts(() => splashFx(pond, lt - sp, 9)); kit.sparkle(rexBall.position.clone(), lt, rexBall.visible && lt > th ? 1 : 0, 60);
      aimC(cam, H12P(lerp(485, 490, k), lerp(930, 900, k), lerp(1.55, 1.6, k)), H12P(462, 300, 0.6), 48);
      const thrown = lt > th; P(rexHi, { pos: from, dir: -1, expr: lt > sp ? "angry" : "grimace", fume: sm(sp - 0.1, sp + 0.6, lt), armA: [0.6, 1.2], armB: !thrown ? [0.5, 0.3] : lt < th + 0.35 ? [3.0, 0.1] : [1.2, 0.5], bounce: lt > sp + 0.6 ? Math.abs(Math.sin(lt * 20)) * 0.015 : 0 });
      P(pop, { pos: H12P(405, 455, FY), dir: -1, expr: "laugh", props: { A: "goblet" }, armA: [2.4, 0.3], armB: [0.4, 0.3], laughTears: lt > sp ? 1 : 0 });
      popup(pond.clone().add(V(-0.12, 0.32, 0)), "SPLASH! +1", lt - sp, "#7ad8ff", 84);
      return R0({ post: dofTo(head(rexHi), 0.0008, 0.008), capY: H * 0.84 });
    },
  };
  const XF = { park: 0.3 };
  // the leaderboard as it stood while each early shot was being played (later shots set their own)
  const BN = { rewind: 0, park: 0, rex: 0, poppy: 0, drag: 0, ace: 0, lip: 0, spit: 0, bump: 2, sandice: 3, water: 6, portal: 9 };
  G.holes.forEach((h) => (h.flag.userData.y0 = h.flag.position.y));
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { ripple.visible = false; if (BN[kk] != null) G.board.userData.set(rows(BN[kk]), { title: "LEADERBOARD" }); G.holes.forEach((h) => (h.flag.position.y = h.flag.userData.y0)); G.holes.forEach((h) => h.bumpers.forEach((b) => b.g.scale.set(1, 1, 1))); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "BEAT PAR. SINK THE LAST PUTT.", chips: [["TINY TEE", "#ffd23f"]], tFree: a.t + 0.05, genres: [wt(a, /^tiny/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
