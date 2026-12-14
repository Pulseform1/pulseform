// FIRST THING. Christmas morning. Owen (eleven) finds one last present behind the tree, from Mom: the paper tears, a
// laptop lid shows through, and the frame freezes: he already knows the first thing he's opening. Rewind. The box behind
// the tree; lid up; box.pulseform.org; Pulsebox, free games right in the browser; Turbo Laps, Tiny Tee... Flop Hoops.
// Inside the game (flop-hoops.js stood up in 3D in the HOOP GYM): two on two, one button, floppy players. Press to jump
// and swing, touch the ball to grab it, press again to shoot: BUCKET. Then Mom sits down with her coffee: two players,
// one keyboard (W and the Up arrow), one button each. Every point the rules change: Beach Ball, Ice Floor. And Mom is
// suspiciously good: she swings and knocks the ball right out of his hands. 4-4, next point wins, MOON GRAVITY. Mom
// jumps for the win; in slow motion Owen swings and knocks it loose: her own move. Full-court, floating: PLAYER 1 WINS,
// 5-4. Mom wants a rematch: she's been practising since the night she bought it (a moonlit flashback). Merry Christmas.
import * as THREE from "three";
import { createHollyHome, SHELF, paperTex } from "../../sets/owenhome.js";
import { createHoopGym, gw, S as GS, FLOOR, HOOPY, HOOP, COL } from "../../sets/hoopgym.js";
import { bubble } from "../../sets/paperfolk.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 2.0; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const OWEN = { ...BIG, h: 1.08, headR: 0.28, bw: 0.42, bh: 0.38, top: "#d8283a", bottom: "#b81e30", split: 0.34, pattern: "plaid", patC: "#ffffff", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "none", hair: "curly", hairC: "#5a3a22", freckles: true, brows: "#3a2016" };
const MOM = { ...BIG, h: 1.5, headR: 0.27, bw: 0.5, bh: 0.6, top: "#2f9a6a", bottom: "#d8283a", split: 0.26, pattern: "cardigan", patC: "#fbf0dc", shirt: "#fbf0dc", belt: "#2a2020",
  hat: "none", hair: "bun", hairC: "#7a4428", brows: "#4a2a1a" };
const PLAYER = (team, k) => ({ ...BIG, h: 1.52, headR: 0.25, bw: 0.42, bh: 0.56, top: COL[team][0], bottom: COL[team][1], split: 0.34, pattern: "jersey", patC: COL[team][2], num: k ? 7 : 23, numC: "#ffffff",
  shirt: COL[team][0], belt: COL[team][1], hat: "headband", hatC: COL[team][2], band: COL[team][2], hair: ["tuft", "spiky", "sides", "curly"][team * 2 + k], hairC: ["#3a2210", "#1a1a1a", "#e8b84a", "#6a3a1a"][team * 2 + k], brows: "#2a2222" });

export async function makeShots(renderer, tl) {
  const R = createHollyHome(), G = createHoopGym();
  celShade(R); celShade(G);
  const kit = makeKit(tl, { R, G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, ...o });
  const owen = mk(OWEN, { res: 2.6 }), mom = mk(MOM, { res: 2.4 });
  const pl = [mk(PLAYER(0, 0), { res: 2.0 }), mk(PLAYER(0, 1), { res: 2.0 }), mk(PLAYER(1, 0), { res: 2.0 }), mk(PLAYER(1, 1), { res: 2.0 })];
  const SCR = R.lapScreen, LAP = R.laptop;

  // ------------------------------------------------------------------ overlay pieces
  const ink = kit.ink, draw = kit.draw;
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); ink(g, text, clamp(x + dx, 60 + text.length * px * 0.24, W - 60 - text.length * px * 0.24), y + dy, px * s, col, rot, clamp(k * 4)); });
  const title = (text, k, y, col = "#ffffff", px = 96) => draw((g) => { if (k <= 0) return; ink(g, text, W / 2, y, px * (0.7 + 0.3 * eo(k * 3)), col, -0.04, 1); });
  // a game-style banner: pops in, holds at full opacity, then snaps away (never caught half-faded at a key moment)
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, out = a > dur - 0.12 ? (dur - a) / 0.12 : 1, s = (a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3)) * (0.4 + 0.6 * out);
    g.save(); g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  // the game's scoreboard (flop-hoops.js scoreboard()), drawn big at the top of the frame
  const hudScore = (sc, two, a = 1, y = 150, bump = -1, bk = 0) => a > 0 && draw((g) => { const s = 2.3; g.save(); g.translate(W / 2, y); g.scale(s, s); g.translate(-640, -38);
    const rr2 = (x, yy, w, h, r, f) => { g.beginPath(); g.roundRect(x, yy, w, h, r); g.fillStyle = f; g.fill(); };
    rr2(496 - 140, 4, 288 + 280, 66, 14, "#0a0c18"); rr2(500, 8, 280, 58, 12, "#1a1e34"); rr2(510, 16, 110, 42, 8, COL[0][0]); rr2(660, 16, 110, 42, 8, COL[1][0]); rr2(510, 16, 110, 16, [8, 8, 0, 0], "rgba(255,255,255,.18)"); rr2(660, 16, 110, 16, [8, 8, 0, 0], "rgba(255,255,255,.18)");
    g.textAlign = "center"; g.textBaseline = "middle"; for (const tm of [0, 1]) { const bs = tm === bump ? 1 + 0.5 * Math.sin(clamp(bk) * Math.PI) : 1; g.save(); g.translate(tm ? 715 : 565, 39); g.scale(bs, bs); g.font = "34px 'Luckiest Guy'"; g.fillStyle = "#fff"; g.fillText(String(sc[tm]), 0, 0); g.restore(); }
    g.font = "16px 'Luckiest Guy'"; g.fillStyle = "#9fb0d0"; g.fillText("to 5", 640, 40);
    g.font = "20px 'Luckiest Guy'"; g.textAlign = "right"; g.fillStyle = COL[0][0]; g.fillText(two ? "P1 (W)" : "YOU", 500 - 12, 40); g.textAlign = "left"; g.fillStyle = COL[1][0]; g.fillText(two ? "P2 (↑)" : "CPU", 780 + 12, 40); g.restore(); });
  // the game's rule banner (a new rule every point): the name in yellow, the line under it in white
  const ruleCard = (name, sub, a, y = H * 0.3, dur = 2.2) => { if (a <= 0 || a > dur) return; draw((g) => { const k = a < 0.14 ? a / 0.14 : 1, out = a > dur - 0.12 ? (dur - a) / 0.12 : 1, s = (0.7 + 0.3 * eo(k)) * (0.5 + 0.5 * out) * 1.75;
    g.save(); g.translate(W / 2, y); g.scale(s, s); g.fillStyle = "rgba(10,14,30,.96)"; g.beginPath(); g.roundRect(-250, -60, 500, 120, 18); g.fill(); g.strokeStyle = "#ffd23f"; g.lineWidth = 4; g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "48px 'Luckiest Guy'"; g.fillStyle = "#ffd23f"; g.fillText(name.toUpperCase(), 0, -16); g.font = "800 22px Nunito"; g.fillStyle = "#fff"; g.fillText(sub, 0, 30); g.restore(); }); };
  // the game's big words (BUCKET!, PLAYER 1 WINS!, READY, GO!)
  const gameWord = (text, col, a, y = H * 0.27, px = 150, dur = 1.4) => { if (a <= 0 || a > dur) return; draw((g) => { const k = a < 0.12 ? a / 0.12 : 1, out = a > dur - 0.1 ? (dur - a) / 0.1 : 1, s = (0.55 + 0.45 * back(k)) * (0.5 + 0.5 * out);
    g.save(); g.translate(W / 2, y); g.scale(s, s); g.font = `${px}px 'Luckiest Guy'`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.14; g.strokeStyle = "#141420"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  // a big keycap (W / ▲) with a press
  const keycap = (lab, col, x, y, press, a = 1, size = 150) => a > 0 && draw((g) => { const d = press * 12, s = (0.6 + 0.4 * eo(a * 2)); g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = 1;
    g.fillStyle = "#141420"; g.beginPath(); g.roundRect(-size / 2, -size / 2 + 14, size, size, 26); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(-size / 2 + 6, -size / 2 + d, size - 12, size - 18, 22); g.fill();
    g.fillStyle = "rgba(255,255,255,.3)"; g.beginPath(); g.roundRect(-size / 2 + 16, -size / 2 + 8 + d, size - 32, 22, 11); g.fill(); g.fillStyle = "#fff"; g.font = `${size * 0.5}px 'Luckiest Guy'`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 10; g.lineJoin = "round"; g.strokeStyle = "#141420"; g.strokeText(lab, 0, d + 2); g.fillText(lab, 0, d + 2); g.restore(); });
  // the game's end screen (K.over with flop-hoops.js's title and text), drawn as a big card
  const results = (a, y = H * 0.36) => a > 0 && draw((g) => { const s = 0.85 + 0.15 * eo(a * 3); g.save(); g.translate(W / 2, y); g.scale(s, s);
    g.fillStyle = "#161a2e"; g.beginPath(); g.roundRect(-450, -300, 900, 600, 40); g.fill(); g.strokeStyle = "#ff7a1a"; g.lineWidth = 10; g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "96px 'Luckiest Guy'"; g.lineJoin = "round"; g.lineWidth = 14; g.strokeStyle = "#0a0c18"; g.strokeText("Player 1 wins!", 0, -190); g.fillStyle = "#ffd23f"; g.fillText("Player 1 wins!", 0, -190);
    // the final score, big: orange 5, blue 4
    for (const [tm, x, n] of [[0, -150, "5"], [1, 150, "4"]]) { g.fillStyle = COL[tm][0]; g.beginPath(); g.roundRect(x - 110, -110, 220, 170, 26); g.fill(); g.fillStyle = "#fff"; g.font = "130px 'Luckiest Guy'"; g.fillText(n, x, -18); g.font = "34px 'Luckiest Guy'"; g.fillStyle = COL[tm][0]; g.fillText(tm ? "P2 (↑) · MOM" : "P1 (W) · OWEN", x, 100); }
    g.fillStyle = "#ffffff"; g.font = "800 36px Nunito"; g.fillText("Final score 5 - 4. Every point played", 0, 170); g.fillText("under different rules.", 0, 214); g.restore(); });
  const flash = (k, col = "#ffffff") => k > 0 && draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 10; i++) { g.globalAlpha = k * (0.12 + r() * 0.2); g.fillRect(0, r() * H, W, 3 + r() * 8); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round"; g.fillStyle = "#ffffff";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  const speedLines = (k, lt, cx = W / 2, cy = H * 0.5, col = "#ffffff") => k > 0.02 && draw((g) => { g.save(); g.lineCap = "round";
    for (let i = 0; i < 26; i++) { const a = (i * 2.4 + 0.3) % TAU, ph = (lt * 2.6 + hsh(i, 3)) % 1, r0 = 380 + ph * 900, len = 160 + 260 * hsh(i, 5);
      g.globalAlpha = k * 0.55 * Math.sin(ph * Math.PI); g.strokeStyle = col; g.lineWidth = 4 + 6 * hsh(i, 7); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.2); g.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 1.2); g.stroke(); } g.restore(); });
  // falling snow in front of the lens (the Christmas shots)
  const snowFx = (lt, k = 1) => k > 0 && draw((g) => { g.save(); g.fillStyle = "#ffffff"; for (let i = 0; i < 70; i++) { const sp = 0.4 + hsh(i, 1) * 0.8, x = (hsh(i, 2) * W + Math.sin(lt * 1.1 + i) * 30) % W, y = ((hsh(i, 3) * H + lt * 140 * sp) % (H + 40)) - 20, r = 3 + hsh(i, 4) * 6;
    g.globalAlpha = k * (0.5 + 0.4 * hsh(i, 5)); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.restore(); });
  const say = (c, text, a, o = {}) => a > 0 && draw((g) => { const h = head(c).add(V(0, (o.up ?? 0.42), 0)), [x, y] = kit.toScreen(h); g.save(); g.globalAlpha = clamp(a * 2); bubble(g, text, x + (o.dx ?? 0), y - 30 * (1 - eo(a)), { size: o.size ?? 74 }); g.restore(); });

  // ------------------------------------------------------------------ the gym: players and the ball, posed after the camera
  const R3 = (c) => { const cam = kit.cur.camera, dx = cam.position.x - c.group.position.x, dz = cam.position.z - c.group.position.z, ry = Math.atan2(dx, dz); return V(Math.cos(ry), 0, -Math.sin(ry)); };
  // where a folk's hand is (side +1: armB, -1: armA), given its pose: the same arm maths as paperfolk.js
  const handW = (c, pos, dir, roll, arm, side = 1) => { const Sx = c.spec, hr = Sx.headR, bh = Sx.bh, bw = Sx.bw, legL = Sx.h - hr * 1.72 - bh, by = legL - 0.02, top = by + bh, shY = top - bh * 0.18, shX = bw * 0.44;
    const [ang, bend] = arm, L1 = bh * 0.42, L2 = bh * 0.4, ex = side * shX + side * Math.sin(ang) * L1, ey = shY - Math.cos(ang) * L1, hx = (ex + side * Math.sin(ang + bend) * L2) * dir, hy = ey - Math.cos(ang + bend) * L2;
    const x = hx * Math.cos(roll) - hy * Math.sin(roll), y = hx * Math.sin(roll) + hy * Math.cos(roll); const r = (() => { const cam = kit.cur.camera, dx = cam.position.x - pos.x, dz = cam.position.z - pos.z, ry = Math.atan2(dx, dz); return V(Math.cos(ry), 0, -Math.sin(ry)); })();
    return pos.clone().addScaledVector(r, x).add(V(0, y, 0)); };
  const sxOf = (p) => { const [a] = kit.toScreen(p), [b] = kit.toScreen(p.clone().add(V(1, 0, 0))); return b >= a ? 1 : -1; };
  // a player in game terms: x (game px), h (feet height above the floor, game px), a (lean: + toward +x), arm (0..1 the
  // swing: 0 down, 1 straight up past the head), face (+1 toward +x), z (depth, metres)
  const gp = (i, o) => { kit.cur.camera.updateMatrixWorld(); const c = pl[i], team = i >> 1, pos = gw(o.x, 0, o.z ?? [0.35, -0.35, -0.2, 0.45][i]); pos.y = (o.h || 0) * GS; const face = o.face ?? (team ? -1 : 1), sx = sxOf(pos), dir = face * sx, roll = -(o.a || 0) * sx;
    const armB = [0.35 + (o.arm || 0) * 2.55, 0.1 - (o.arm || 0) * 0.05], armA = [0.25 + 0.4 * Math.sin((o.t ?? 0) * 3 + i), 0.2];
    if (o.reach !== undefined) { pos.y = 0; const h0 = handW(c, pos, dir, roll, armB, 1).y / GS; pos.y = Math.max(0, o.reach - h0) * GS; }
    if (o.reachX !== undefined) { const hx = handW(c, pos, dir, roll, armB, 1).x; pos.x += lerp(0, (o.reachX - 640) * GS - hx, o.rk ?? 1); }
    P(c, { pos, dir, roll, armB, armA, expr: o.expr || "determined", look: [face * sx * 0.6, 0.2], t: o.t });
    const bl = c.group.children[2]; if (bl) { bl.position.y = -pos.y + 0.012; const k = clamp(1 - pos.y / 1.6, 0.3, 1); bl.scale.set(k, 0.55 * k, k); }
    return handW(c, pos, dir, roll, armB, 1); };
  const gball = (o) => o;   // (the ball is set through G.update)
  // jump height (game px) for a press at t0: the game's jump (vy 560-680, gravity 1700, or 700 on the moon)
  const jumpH = (t, t0, v0 = 620, g = 1700) => { const d = t - t0; if (d < 0) return 0; const h = v0 * d - 0.5 * g * d * d; return Math.max(0, h); };
  const armK = (t, t0, hold = 0.25) => { const d = t - t0; if (d < 0) return 0; if (d < hold) return Math.sin(clamp(d / hold) * Math.PI / 2); return Math.max(0, 1 - (d - hold) * 1.8); };
  // a ball's flight from (x0, h0) at t0 to (x1, h1) at t1 under gravity g (game px / s^2)
  const arc = (t, t0, t1, x0, h0, x1, h1, g = 1700) => { const T = t1 - t0, d = clamp(t - t0, 0, T * 1.6), vy = (h1 - h0) / T + 0.5 * g * T; return { x: x0 + (x1 - x0) * d / T, h: h0 + vy * d - 0.5 * g * d * d }; };
  const RIMH = FLOOR - HOOPY;   // 310 px: the rim's height above the floor

  // ------------------------------------------------------------------ cameras and per-frame
  const R0 = (o = {}) => ({ fx: { grain: 0, vignette: 0.2, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY ?? H * 0.8, exposure: o.exposure });
  const room = (t, o = {}) => { R.update(t, o); const g = R.gift; g.visible = !!o.gift; LAP.visible = !o.gift; DESK.visible = !!o.desk; };
  // the near edge of the coffee table, for the shots over Owen's shoulder at the screen: a cocoa mug with marshmallows,
  // a plate of gingerbread, torn red-and-green wrapping paper and a curl of ribbon, and a string of fairy lights
  const DESK = new THREE.Group(); R.scene.add(DESK); DESK.visible = false;
  { const M = (c, o = {}) => new THREE.MeshToonMaterial({ color: new THREE.Color(c).multiplyScalar(0.5), ...o }), Y = 0.435;
    const mug = new THREE.Group(); mug.add(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.058, 0.13, 20), M("#d41c30"))); mug.children[0].position.y = 0.065;
    const hd = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.013, 8, 16), M("#d41c30")); hd.position.set(0.07, 0.07, 0); hd.rotation.y = 0.3; mug.add(hd);
    const coc = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.01, 20), M("#6a3a1a")); coc.position.y = 0.122; mug.add(coc);
    for (let i = 0; i < 5; i++) { const mm = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.022), M("#ffffff")); mm.position.set(Math.cos(i * 1.3) * 0.03, 0.13, Math.sin(i * 1.3) * 0.03); mm.rotation.y = i; mug.add(mm); }
    mug.position.set(0.26, Y, -0.56); mug.scale.setScalar(0.6); DESK.add(mug);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.018, 28), M("#ffffff")); plate.position.set(-0.04, Y + 0.006, -0.6); plate.scale.setScalar(0.7); DESK.add(plate);
    const gShape = new THREE.Shape(); { const r = 0.04; gShape.absarc(0, 0.055, 0.028, 0, Math.PI * 2); }
    for (let i = 0; i < 3; i++) { const ck = new THREE.Group(), bd = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.016, 16), M("#c87a3a")); ck.add(bd);
      const ic = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 6, 18), M("#ffffff")); ic.rotation.x = Math.PI / 2; ic.position.y = 0.009; ck.add(ic);
      ck.scale.setScalar(0.7); ck.position.set(-0.04 + [-0.025, 0.03, 0.0][i], Y + 0.016 + i * 0.006, -0.6 + [0.018, 0.015, -0.025][i]); ck.rotation.z = [0.1, -0.15, 0.05][i]; DESK.add(ck); }
    const pt = paperTex(true), pm = new THREE.MeshToonMaterial({ map: pt, color: 0x909090, side: THREE.DoubleSide });
    for (const [x, z, w, d, ry, rz] of [[0.02, -0.64, 0.2, 0.08, 0.25, 0.06], [-0.1, -0.6, 0.1, 0.06, -0.5, -0.1], [0.16, -0.62, 0.1, 0.05, 0.9, 0.12]]) {
      const g = new THREE.PlaneGeometry(w, d, 6, 2), pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 30 + x * 9) * 0.006 + (Math.random() - 0.5) * 0.003);
      g.computeVertexNormals(); const m = new THREE.Mesh(g, pm); m.rotation.set(-Math.PI / 2 + rz, ry, 0); m.position.set(x, Y + 0.012, z); DESK.add(m); }
    const curve = new THREE.CatmullRomCurve3([V(-0.12, Y + 0.006, -0.68), V(-0.06, Y + 0.025, -0.65), V(0.0, Y + 0.008, -0.69), V(0.05, Y + 0.03, -0.66), V(0.11, Y + 0.008, -0.68)]);
    DESK.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.0035, 6), M("#2aa84a")));
    const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.014, 0.004, 40, 6, 2, 3), M("#2aa84a")); bow.position.set(0.12, Y + 0.012, -0.67); DESK.add(bow);
    const wire = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => V(-0.45 + i * 0.11, Y + 0.006, -0.72 + Math.sin(i * 1.7) * 0.008)));
    DESK.add(new THREE.Mesh(new THREE.TubeGeometry(wire, 80, 0.0015, 4), M("#2a4a2a")));
    DESK.userData.bulbs = []; for (let i = 0; i < 16; i++) { const p = wire.getPoint(i / 15), c = ["#ff4d5e", "#ffd23f", "#3dff7a", "#3de0ff"][i % 4], b = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
      b.scale.set(1, 1.4, 1); b.position.copy(p).add(V(0, 0.006, 0)); b.userData.noInk = true; DESK.add(b); DESK.userData.bulbs.push(b); } }
  // Owen's arms coming in from the bottom of the frame, a hand by the W key and a hand on the trackpad (screen-space, with ink)
  const deskHands = (lt) => draw((g) => { const kb = (x, z) => { LAP.updateWorldMatrix(true, false); return kit.toScreen(V(x, 0.032, z).applyMatrix4(LAP.matrixWorld)); };
    const tw = (lt * 3) % 1 < 0.5, [wx, wy] = kb(-0.19, -0.08), [px, py] = kb(0.06, 0.1);
    for (const [hx, hy, bx, tap] of [[wx, wy + (tw ? 6 : 0), -W * 0.06, tw], [px, py, W * 0.98, false]]) { g.save(); g.lineCap = "round";
      const ang = Math.atan2(hy - H, hx - bx), nx = -Math.sin(ang), ny = Math.cos(ang), wx2 = hx - Math.cos(ang) * 44, wy2 = hy - Math.sin(ang) * 44;
      g.lineJoin = "round"; g.beginPath(); g.moveTo(bx + nx * 85, H + 20 + ny * 85); g.lineTo(wx2 + nx * 38, wy2 + ny * 38); g.lineTo(wx2 - nx * 38, wy2 - ny * 38); g.lineTo(bx - nx * 85, H + 20 - ny * 85); g.closePath();
      g.fillStyle = "#d8283a"; g.fill(); g.save(); g.clip(); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 6; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(bx + nx * k * 24, H + 20 + ny * k * 38); g.lineTo(wx2 + nx * k * 11, wy2 + ny * k * 16); g.stroke(); }
      g.strokeStyle = "rgba(120,10,20,.35)"; g.lineWidth = 10; for (let q = 0.2; q < 1; q += 0.2) { const ax = lerp(bx, wx2, q), ay = lerp(H + 20, wy2, q), wd = lerp(85, 38, q); g.beginPath(); g.moveTo(ax + nx * wd, ay + ny * wd); g.lineTo(ax - nx * wd, ay - ny * wd); g.stroke(); } g.restore();
      g.strokeStyle = "#1d1b1f"; g.lineWidth = 8; g.stroke();
      g.fillStyle = "#f2f0ea"; g.save(); g.translate(wx2, wy2); g.rotate(ang + Math.PI / 2); g.beginPath(); g.roundRect(-42, -13, 84, 28, 12); g.fill(); g.stroke(); g.restore();
      g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(hx, hy, 38, 34, ang + Math.PI / 2, 0, TAU); g.fill(); g.stroke();
      const tx = hx + (bx < W / 2 ? 32 : -32), ty = hy + 12; g.beginPath(); g.ellipse(tx, ty, 13, 19, bx < W / 2 ? 0.5 : -0.5, 0, TAU); g.fill(); g.stroke(); g.restore(); } });
  const scrW = (u, v) => { const m = LAP.userData.scr; m.updateWorldMatrix(true, false); return V((u / 1280 - 0.5) * 0.558, (0.5 - v / 800) * 0.349, 0).applyMatrix4(m.matrixWorld); };
  const scrN = () => { const m = LAP.userData.scr; m.updateWorldMatrix(true, false); return V(0, 0, 1).transformDirection(m.matrixWorld); };
  const lookScreen = (cam, u, v, dist, fov = 32, du = 0, dv = 0) => { const p = scrW(u, v), n = scrN(); aim(cam, p.clone().addScaledVector(n, dist).add(V(du, dv, 0)), p, fov); };
  // where people sit on the couch (feet on the floor, hips on the cushion)
  const GIFT0 = V(-2.3, 0.006, -1.95), GIFT1 = V(-1.5, 0.006, -0.72), OWK = V(-1.48, -0.24, -1.12);
  const TCAM0 = V(-0.2, 1.6, 2.8), TLOOK0 = V(-1.8, 1.0, -1.7), TCAM1 = V(-0.75, 1.3, 1.6), TLOOK1 = V(-1.7, 0.75, -1.3);
  const SEAT = { owen: V(-0.32, 0, -1.42), mom: V(0.62, 0, -1.4) };
  const seatO = (c, x, o = {}) => P(c, { pos: x, sit: 0.5, dir: 1, ...o });

  const SH = {
    // 1-2. Mom saved the best present for last... / And Owen knows EXACTLY what he's opening first. (the paper rips, the
    // silver lid shows through, and everything stops: the scraps hang in the air while the camera drifts round)
    hook(lt, sh, t) {
      const cam = use(R), D = sh.dur, fz = sh.L("h2") - 0.12, tf = lt < fz ? lt : fz, tear = lerp(0.04, 0.9, eo(clamp((tf - 0.35) / (fz - 0.35))));
      room(t - lt + tf, { gift: true }); const G0 = GIFT1; R.gift.position.copy(G0); R.gift.rotation.y = 0.12; R.gift.userData.set(tear, { bitsT: tf - 0.6 });
      const ow = OWK, hd = ow.clone().add(V(0, OWEN.h - 0.25, 0)), C = V(-1.5, 0.3, -0.9);
      if (lt < fz) { const k = ease(clamp(lt / fz)); aim(cam, C.clone().add(V(lerp(0.35, 0.15, k), lerp(1.35, 1.15, k), lerp(2.2, 1.85, k))), C, 40); hand(cam, 0.01, lt); }
      else { const l = lt - fz, k = ease(clamp(l / (D - fz))), a = lerp(0.12, -0.1, k), r = lerp(2.55, 2.35, k); aim(cam, C.clone().add(V(Math.sin(a) * r, lerp(1.0, 0.92, k), Math.cos(a) * r)), C.clone().add(V(0, 0.1, 0)), 40); }
      P(owen, { pos: ow, dir: 1, expr: lt < fz ? (tf > 0.5 ? "laugh" : "happy") : "grin", armA: [lerp(0.9, 2.1, clamp(tear * 1.6)), 0.5], armB: [0.7, 0.6], look: [-0.4, -0.5] });
      if (lt > fz) { const l = lt - fz; flash(0.6 * (1 - l / 0.25)); label(hd.clone().add(V(0, 0.32, 0)), "OWEN, 11", (l - 0.25) / 0.45, "#ffd23f", 84, 0, -40); label(G0.clone(), "FROM MOM", (l - 0.55) / 0.45, "#ff8ab0", 72, 0, 150); }
      return R0({ capY: H * 0.88, post: lt > fz ? dofTo(G0.clone().add(V(0, 0.3, -0.2)), 0.0006, 0.006) : {} });
    },
    // 3. Rewind to the start. (the paper closes back up and the present slides back behind the tree)
    rewind(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / (D - 0.1))); room(t, { gift: true });
      R.gift.position.copy(GIFT1.clone().lerp(GIFT0, k)); R.gift.rotation.y = lerp(0.12, 0.5, k); R.gift.userData.set(lerp(0.9, 0, clamp(k * 1.6)));
      const C = V(-1.5, 0.38, -0.95); aim(cam, C.clone().add(V(-0.12, 1.2, 1.75)).lerp(TCAM0, k), C.clone().lerp(TLOOK0, k), lerp(42, 44, k));
      P(owen, { pos: OWK, dir: -1, expr: "surprised", armA: [lerp(2.1, 1.4, k), 0.4], armB: [lerp(0.7, 1.0, k), 0.4], look: [-0.4, -0.3] });
      rewindFx(0.6 * Math.sin(clamp(lt / D) * Math.PI) + 0.1, lt); draw((g) => ink(g, "◀◀ REWIND", W / 2, 230, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
      return R0({ capY: H * 0.8 });
    },
    // 4. Christmas morning. One box left, hiding behind the tree. (the whole room: snow outside, the tree twinkling, opened
    // paper everywhere; Owen on his knees pulling one flat box out from behind the tree)
    tree(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); room(t, { gift: true });
      const ob = wordAt(sh, "s1", /^one/i, 0.45), bh = wordAt(sh, "s1", /^behind/i, 0.75), pull = sm(ob - 0.2, bh + 0.3, lt);
      R.gift.position.copy(GIFT0.clone().lerp(GIFT1, eo(pull))); R.gift.rotation.y = lerp(0.5, 0.12, eo(pull)); R.gift.userData.set(0);
      aim(cam, TCAM0.clone().lerp(TCAM1, k), TLOOK0.clone().lerp(TLOOK1, k), 44);
      P(owen, { pos: OWK, dir: -1, expr: pull > 0.8 ? "grin" : "smile", armB: [lerp(1.3, 1.0, pull), 0.3], armA: [lerp(1.4, 0.8, pull), 0.3], look: [-0.6, -0.3] });
      title("CHRISTMAS MORNING", clamp((lt - 0.1) * 4), 250, "#ffffff", 92);
      if (lt > ob) title("ONE LEFT!", clamp((lt - ob) * 3), 380, "#ffd23f", 96);
      snowFx(lt, 0.0);
      return R0({ capY: H * 0.8 });
    },
    // 5. A laptop! Lid up. Box dot pulseform dot org. (the lid swings open, his face lights up; then the address typed in)
    open(lt, sh, t) {
      const cam = use(R), D = sh.dur, bx = wordAt(sh, "s2", /^box/i, 0.55) - 0.1, lu = wordAt(sh, "s2", /^open/i, 0.25); room(t);
      const open = sm(lu - 0.15, lu + 0.55, lt); LAP.userData.set(open, open);
      if (lt < bx) { SCR.draw({ mode: open > 0.5 ? "boot" : "off", k: sm(lu + 0.2, lu + 0.6, lt), t: lt });
        const k = ease(clamp(lt / bx)); aim(cam, V(lerp(1.55, 1.3, k), lerp(0.98, 0.95, k), lerp(0.75, 0.5, k)), V(-0.1, 0.7, -0.95), 40); hand(cam, 0.008, lt);
        seatO(owen, SEAT.owen, { expr: open > 0.3 ? "surprised" : "grin", armA: [0.9, 0.5], armB: [lerp(0.9, 1.4, open), 0.5], look: [0.4, -0.4] });
        title("A LAPTOP!", clamp((lt - 0.05) * 3), 300, "#3de0ff", 110);
        return R0({ capY: H * 0.82, post: dofTo(head(owen), 0.0005, 0.005) }); }
      const l = lt - bx; room(t, { desk: true }); deskHands(lt); SCR.draw({ mode: "browser", type: clamp(l / (D - bx - 0.3)), load: clamp((l - (D - bx - 0.3)) / 0.3), t: lt });
      lookScreen(cam, 640, lerp(1010, 990, ease(clamp(l / 1.5))), lerp(1.06, 1.0, ease(clamp(l / 1.5))), 52, 0, 0.3);
      label(scrW(640, 400), "BOX.PULSEFORM.ORG", (l - (D - bx - 0.45)) / 0.3, "#c6ff3d", 104, 0, 430);
      return R0({ capY: H * 0.78, post: dofTo(scrW(640, 400), 0.00001, 0.0001) });
    },
    // 6. Pulsebox. Free games, right in the browser. (the site: the logo, WHAT DO YOU WANT TO PLAY?, the shelf below)
    site(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); room(t, { desk: true }); LAP.userData.set(1, 1); deskHands(lt);
      const fr = wordAt(sh, "s3", /^free/i, 0.4), br = wordAt(sh, "s3", /^browser/i, 0.85);
      SCR.draw({ mode: "site", t: lt, cursor: [lerp(0.62, 0.5, k), lerp(0.3, 0.42, k)] });
      lookScreen(cam, 640, 1000, lerp(1.06, 1.0, k), 52, 0, 0.3);
      if (lt > fr) label(scrW(640, 800), "FREE GAMES", (lt - fr) / 0.35, "#c6ff3d", 120, 0, 170);
            return R0({ capY: H * 0.82, post: dofTo(scrW(640, 400), 0.00001, 0.0001) });
    },
    // 7. Turbo Laps. Tiny Tee. Flop Hoops! (the cursor along the shelf, a card lighting up on each name; click)
    shelf(lt, sh, t) {
      const cam = use(R), D = sh.dur; room(t); LAP.userData.set(1, 1);
      const w = [/^turbo/i, /^tiny/i, /^flop/i].map((re, i) => wordAt(sh, "s4", re, 0.2 + i * 0.3)), seg = lt < w[1] - 0.1 ? 0 : lt < w[2] - 0.1 ? 1 : 2;
      const cx = (i) => 34 + i * 326 + 150, pos = lt < w[0] ? 0 : lt < w[1] ? 0 : lt < w[2] ? sm(w[1] - 0.25, w[1], lt) : 1 + sm(w[2] - 0.25, w[2], lt), cxNow = lerp(cx(0), cx(1), clamp(pos)) + (pos > 1 ? (cx(2) - cx(1)) * (pos - 1) : 0);
      const click = lt > w[2] + 0.35, ck = clamp((lt - w[2] - 0.35) / 0.25);
      SCR.draw({ mode: "site", t: lt, hover: seg, cursor: [(cxNow + 40) / 1280, 0.62], click });
      room(t, { desk: true }); { if (lt < w[2] + 0.12) { lookScreen(cam, 640, 1000, 1.0, 52, 0, 0.3); deskHands(lt); } else lookScreen(cam, cxNow - 18, 560, 0.3 - ck * 0.02, 40); }
      ["TURBO LAPS", "TINY TEE", "FLOP HOOPS!"].forEach((s, i) => { if (seg === i) label(i === 2 && lt > w[2] + 0.12 ? scrW(cx(i), 450) : scrW(cx(i), 900), s, (lt - w[i] + 0.05) / 0.3, ["#ff8a3d", "#5adf6a", "#ffd23f"][i], i === 2 ? 110 : 96, 0, 0); });
      flash(sm(D - 0.22, D, lt) * 0.9);
      return R0({ capY: H * 0.82, post: dofTo(scrW(640, 400), 0.00001, 0.0001) });
    },
    // 8. Two on two. One button. Floppy players. (into the game: the gym, READY... GO!, four wobbly players)
    intro(lt, sh, t) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), tw = wordAt(sh, "s5", /^two/i, 0.1), ob = wordAt(sh, "s5", /^one/i, 0.4), fl = wordAt(sh, "s5", /^floppy/i, 0.75);
      const bH = Math.max(0, 450 - Math.max(0, lt - fl + 0.2) * 0) ; G.update(t, { ball: { x: 640, h: 440 + Math.sin(lt * 2) * 6, r: 20 } }); G.focus(gw(640, 100), 9);
      aim(cam, V(lerp(0.5, 0.2, k), lerp(1.1, 1.2, k), lerp(7.0, 6.4, k)), V(0, lerp(2.0, 1.9, k), 0), 52); flash(0.8 * (1 - lt / 0.25));
      const wob = (i) => (lt > fl - 0.1 ? 0.45 : 0.12) * Math.sin(lt * (lt > fl - 0.1 ? 7 : 3) + i * 1.7);
      [470, 565, 810, 715].forEach((x, i) => gp(i, { x, a: wob(i), t: lt, expr: lt > fl ? "grin" : "determined" }));
      hudScore([0, 0], false, 1);
      if (lt < fl) gameWord("READY", "#ffffff", lt + 0.2, H * 0.36, 120, fl);
      else gameWord("GO!", "#ffffff", lt - fl, H * 0.36, 140, 1.2);
      if (lt > tw && lt < ob) { label(gw(517, 250), "2", (lt - tw) / 0.3, COL[0][0], 150); label(gw(762, 250), "2", (lt - tw - 0.1) / 0.3, COL[1][0], 150); }
      keycap("W", COL[0][0], W / 2, H * 0.48, lt > ob + 0.2 && lt < ob + 0.5 ? 1 : 0, lt > ob - 0.05 && lt < fl ? (lt - ob + 0.05) * 4 : 0, 170);
      if (lt > fl) title("FLOPPY!", clamp((lt - fl) * 3), H * 0.5, "#ffd23f", 120);
      return R0({ capY: H * 0.8 });
    },
    // 9. Press to jump and swing. Touch the ball to grab it. (the jump ball: both orange players jump, #23's hand finds it)
    grab(lt, sh, t) {
      const cam = use(G), D = sh.dur, pr = wordAt(sh, "s6", /^press/i, 0.1), tc = wordAt(sh, "s6", /^touch/i, 0.55), gb = wordAt(sh, "s6", /^grab/i, 0.85);
      const tj = pr + 0.15, slow = (x) => x < tc - 0.4 ? x : tc - 0.4 + (x - tc + 0.4) * 0.55;   // a little slow motion round the touch
      const tt = slow(lt), tP = slow(tc - 0.15) - 0.42;   // the second press, so the hand is at the top when the words land
      const h0 = jumpH(tt, tj, 620), h1 = jumpH(tt, tP, 640), a0 = armK(tt, tj), a1 = armK(tt, tP, 0.3);
      const x0 = 520 + clamp((tt - tj) * 160, 0, 90), x1 = 560 + clamp((tt - tP) * 170, 0, 80);
      G.focus(gw(620, 200), 8);
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(-0.45, -0.15, k), lerp(1.5, 1.8, k), lerp(7.2, 6.6, k)), V(lerp(-0.45, -0.2, k), lerp(2.0, 2.3, k), 0), 46); hand(cam, 0.02, lt);
      const hA = gp(0, { x: x1, h: h1, a: 0.25 + 0.1 * Math.sin(lt * 4), arm: lt > tc ? Math.max(0.5, a1) : Math.max(a0 * 0.4, a1), t: lt, expr: lt > tc ? "grin" : "determined" });
      gp(1, { x: 400 + clamp((tt - tj) * 160, 0, 80), h: h0, a: 0.2, arm: a0, t: lt });
      gp(2, { x: 840, h: jumpH(tt, tj + 0.25, 560), a: -0.3 + 0.1 * Math.sin(lt * 3), arm: armK(tt, tj + 0.25), t: lt }); gp(3, { x: 1000, h: 0, a: -0.15, arm: 0, t: lt });
      // the ball: dropping in from the top at the middle until the hand gets it, then in the hand
      const got = lt > tc + 0.05; const fall = { x: 640 - (tt - tj) * 60, h: Math.max(250, 450 - 0.5 * 1700 * Math.pow(Math.max(0, tt - tj + 0.1) * 0.55, 2) - 40) };
      const bw = got ? { x: (hA.x / GS) + 640 + 14, h: hA.y / GS - 20, r: 20 } : { ...fall, r: 20 };
      G.update(t, { ball: bw });
      keycap("W", COL[0][0], 150, 680, lt > pr && lt < pr + 0.3 ? 1 : (lt > tP && lt < tP + 0.3 ? 1 : 0), lt > pr - 0.1 ? (lt - pr + 0.1) * 4 : 0, 130);
      if (lt > pr + 0.25 && lt < tc - 0.05) title("JUMP + SWING", clamp((lt - pr - 0.25) * 3), 400, "#ffffff", 90);
      if (lt > tc) { label(gw(640, 360), "GRAB!", (lt - tc) / 0.3, "#3dff7a", 110, 0, -60); kit.burst(G.ball.position.clone(), clamp((lt - tc) / 0.4), 70, "#ffd23f"); }
      hudScore([0, 0], false, 1);
      return R0({ capY: H * 0.82 });
    },
    // 10. Press again to shoot. Bucket! (the swing passes the top and lets go: a long arc into the right-hand hoop, swish)
    shoot(lt, sh, t) {
      const cam = use(G), D = sh.dur, bk = wordAt(sh, "s7", /^bucket/i, 0.7), tP = 0.1, tr = tP + 0.2, ts = bk - 0.05;   // the release, the swish
      const h = jumpH(lt, tP, 620), arm = armK(lt, tP, 0.24), x = 700 + clamp((lt - tP) * 170, 0, 100), held = lt < tr;
      G.focus(gw(950, 200), 9);
      // the camera: beside the shooter, then it pans with the ball to the rim
      const k = sm(tr + 0.05, ts, lt), look = V(lerp(gw(760, 0).x, gw(1150, 0).x, k), lerp(1.9, 3.0, k), 0); aim(cam, V(lerp(gw(700, 0).x, gw(1000, 0).x, k), lerp(1.6, 2.6, k), lerp(5.6, 7.2, k)), look, 48);
      const hA = gp(0, { x, h, a: 0.35, arm, t: lt, expr: lt > ts ? "laugh" : "determined" }); gp(1, { x: 520, a: 0.2, t: lt });
      gp(2, { x: 950, h: jumpH(lt, tP + 0.12, 540), a: -0.2, arm: armK(lt, tP + 0.12), t: lt, expr: lt > ts ? "shock" : "determined" }); gp(3, { x: 1060, a: -0.1, t: lt });
      const rel = held ? { x: hA.x / GS + 640 + 14, h: hA.y / GS - 20 } : null; if (held) SH._rel = rel;
      const r0 = SH._rel || { x: 820, h: 300 }; const b = held ? rel : arc(lt, tr, ts, r0.x, r0.h, 1150, RIMH + 2, 1700);
      const dropped = lt > ts; const bb = dropped ? { x: 1150, h: Math.max(0, RIMH - (lt - ts) * 500 - 0.5 * 1700 * (lt - ts) ** 2), r: 20 } : { ...b, r: 20 };
      G.update(t, { ball: bb, cheer: dropped ? 1 : 0, net: [dropped ? Math.max(0, 1 - (lt - ts) * 1.4) : 0, 0] });
      hudScore([dropped ? 1 : 0, 0], false, 1, 150, 0, clamp((lt - ts) / 0.4));
      keycap("W", COL[0][0], 150, 680, lt > tP && lt < tP + 0.3 ? 1 : 0, clamp(lt * 5) * (lt < ts ? 1 : 0), 130);
      gameWord("BUCKET!", COL[0][0], lt - ts, H * 0.3, 160, 1.5);
      if (dropped) kit.confetti(lt - ts, 0.9);
      return R0({ capY: H * 0.8 });
    },
    // 11. Then Mom sat down with her coffee. (Mom in her robe, mug in hand, drops onto the couch next to him)
    mom(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); room(t); LAP.userData.set(1, 1); SCR.draw({ mode: "menu", t: lt });
      aim(cam, V(lerp(0.6, 0.45, k), lerp(1.15, 1.1, k), lerp(1.75, 1.5, k)), V(0.15, 0.82, -1.4), 46);
      const sd = wordAt(sh, "s8", /^sat/i, 0.3), cf = wordAt(sh, "s8", /^coffee/i, 0.8), walkK = clamp(lt / (sd + 0.1)), sit = lt > sd + 0.1;
      seatO(owen, SEAT.owen, { expr: sit ? "smile" : "neutral", look: [sit ? 0.8 : 0.2, 0], armA: [0.9, 0.5], armB: [1.2, 0.5] });
      if (!sit) P(mom, { pos: V(lerp(1.9, SEAT.mom.x + 0.05, eo(walkK)), 0, -1.25), dir: -1, walk: lt * 1.8, amt: 0.9, expr: "smile", props: { A: "cup" }, steamCup: true, armA: [0.9, 1.0] });
      else P(mom, { pos: SEAT.mom, sit: 0.5, dir: -1, expr: "smile", props: { A: "cup" }, steamCup: true, armA: [0.9, 1.0], armB: [0.6, 0.5], bounce: Math.max(0, 0.05 * Math.sin((lt - sd - 0.1) * 14) * Math.exp(-(lt - sd) * 4)) });
      if (lt > sd) label(head(mom).add(V(0, 0.36, 0)), "MOM", (lt - sd) / 0.35, "#3de0ff", 84, 0, -20);
            return R0({ capY: H * 0.82, post: dofTo(head(owen).lerp(head(mom), 0.5), 0.0004, 0.004) });
    },
    // 12. Two players. One keyboard. One button each. (down on the keyboard: his finger on W, hers on the Up arrow; the
    // menu's 2 PLAYERS · ONE DEVICE)
    keys(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); room(t); LAP.userData.set(1, 1);
      const tw = wordAt(sh, "s9", /^two/i, 0.1), ok = wordAt(sh, "s9", /^keyboard/i, 0.4), ea = wordAt(sh, "s9", /^each/i, 0.85);
      SCR.draw({ mode: "menu", hover: lt > tw ? "two" : null, t: lt, cursor: [lerp(0.74, 0.69, k), lerp(0.86, 0.79, k)], click: lt > ok + 0.4 && lt < ok + 0.6 });
      R.setKeys({ W: lt > ok - 0.1 ? 1 : 0, UP: lt > ok + 0.25 ? 1 : 0 });
      const kb = LAP.getWorldPosition(V()); aim(cam, kb.clone().add(V(lerp(0.12, 0.05, k), lerp(0.62, 0.55, k), lerp(-0.62, -0.55, k))), kb.clone().add(V(0, 0.18, 0.04)), 46);
      // the two of them leaning in, seen from behind over the lid (backs to us is no good: they're out of frame here)
      if (lt > ok - 0.1) { keycap("W", COL[0][0], W * 0.3, H * 0.62, lt > ea - 0.1 && lt < ea + 0.2 ? 1 : 0, (lt - ok + 0.1) * 4, 170); label(V(0, 0, 0), "", 0); }
      if (lt > ok + 0.25) keycap("▲", COL[1][0], W * 0.7, H * 0.62, lt > ea && lt < ea + 0.3 ? 1 : 0, (lt - ok - 0.25) * 4, 170);
      draw((g) => { if (lt > ok) { ink(g, "OWEN", W * 0.3, H * 0.62 + 150, 64, COL[0][0], -0.04, clamp((lt - ok) * 4)); } if (lt > ok + 0.35) ink(g, "MOM", W * 0.7, H * 0.62 + 150, 64, COL[1][0], -0.04, clamp((lt - ok - 0.35) * 4)); });
      return R0({ capY: H * 0.84 });
    },
    // 13. Every point, the rules change. Beach ball! Ice floor! (the new rule card each point; the giant beach ball;
    // the floor turns to ice and everyone slides)
    rules(lt, sh, t) {
      const cam = use(G), D = sh.dur, bb = wordAt(sh, "s10", /^beach/i, 0.55) - 0.1, ic = wordAt(sh, "s10", /^ice/i, 0.8) - 0.1, seg = lt < bb ? 0 : lt < ic ? 1 : 2, l = seg === 0 ? lt : seg === 1 ? lt - bb : lt - ic;
      G.focus(gw(640, 150), 9);
      if (seg === 0) {   // the score goes up, a new rule card each point (the camera high and wide)
        const k = ease(clamp(lt / bb)); aim(cam, V(0, lerp(2.6, 2.3, k), lerp(8.6, 8.0, k)), V(0, 1.9, 0), 50);
        [450, 550, 830, 730].forEach((x, i) => gp(i, { x, a: 0.15 * Math.sin(lt * 3 + i), t: lt })); G.update(t, { ball: { x: 640, h: 430, r: 20 } });
        hudScore([1, 1], true, 1, 150, 1, clamp(lt / 0.4));
        ruleCard("New rule", "Every point, the rules change", lt - 0.15, H * 0.3, bb - 0.1);
      } else if (seg === 1) {   // BEACH BALL: huge and floaty; it bounces off #7's head
        const k = ease(clamp(l / (ic - bb))); aim(cam, V(lerp(-0.9, -1.4, k), lerp(1.7, 1.9, k), lerp(7.4, 7.0, k)), V(lerp(-0.9, -1.4, k), 2.3, 0), 48); hand(cam, 0.015, lt);
        const b = arc(l, -0.2, 0.75, 760, 380, 470, 140, 1700 * 0.75), b2 = arc(l, 0.75, 1.6, 470, 140, 330, 420, 1700 * 0.75), bp = l < 0.75 ? b : b2;
        gp(0, { x: 420, h: jumpH(l, 0.25, 560), a: 0.3, arm: armK(l, 0.25), t: lt, expr: l > 0.75 ? "shock" : "determined" }); gp(1, { x: 300, a: 0.2, t: lt });
        gp(2, { x: 560, h: jumpH(l, 0.35, 560), a: -0.35, arm: armK(l, 0.35), t: lt }); gp(3, { x: 760, a: -0.1, t: lt });
        G.update(t, { ball: { x: bp.x, h: Math.max(0, bp.h), r: 36, kind: "beach", spin: l * 2 } });
        hudScore([2, 1], true, 1, 150, 0, clamp(l / 0.4)); ruleCard("Beach Ball", "Huge and floaty", l, H * 0.3, ic - bb + 0.05);
      } else {   // ICE FLOOR: no grip anywhere; they slide past each other and topple
        const k = ease(clamp(l / (D - ic))); aim(cam, V(lerp(0.8, 0.2, k), lerp(1.2, 1.0, k), lerp(6.2, 5.6, k)), V(0.1, 1.2, 0), 48);
        const slide = (x0, v, i) => x0 + v * (1 - Math.exp(-l * 1.2)) / 1.2;
        gp(0, { x: slide(420, 520), a: clamp(0.4 + l * 0.6, 0, 0.95), arm: 0.3, t: lt, expr: "shock" }); gp(1, { x: slide(300, 380), a: 0.7, arm: 0.6, t: lt, expr: "laugh" });
        gp(2, { x: slide(900, -560), a: -clamp(0.5 + l * 0.5, 0, 0.95), arm: 0.5, t: lt, expr: "shock" }); gp(3, { x: slide(760, -300), a: -0.6, t: lt, expr: "grin" });
        G.update(t, { ice: true, ball: { x: 640 + l * 260, h: 0, r: 20, spin: l * 5 } });
        hudScore([2, 2], true, 1, 150, 1, clamp(l / 0.4)); ruleCard("Ice Floor", "No grip anywhere", l, H * 0.3, D - ic + 0.3);
      }
      return R0({ capY: H * 0.8 });
    },
    // 14. And Mom... was suspiciously good. (Mom sipping her coffee with one hand, Up arrow with the other, not even
    // looking worried; Owen staring at her)
    twist(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)), sg = wordAt(sh, "s11", /^suspicious/i, 0.6); room(t); LAP.userData.set(1, 1);
      SCR.draw({ mode: "game", two: true, score: [2, 3], t: lt, players: [{ team: 0, x: 420, y: 610, a: 0.3 }, { team: 0, x: 300, y: 610, a: 0.2 }, { team: 1, x: 300, y: 500, a: -0.2, arm: 0.9 }, { team: 1, x: 700, y: 610, a: -0.1 }], ball: { x: 140, y: 330, r: 20 }, big: ["BUCKET!", "#29a8ff"] });
      aim(cam, V(lerp(0.2, 0.15, k), lerp(1.15, 1.1, k), lerp(2.0, 1.7, k)), V(0.1, 0.85, -1.4), 44);
      seatO(owen, SEAT.owen, { expr: lt > sg ? "shock" : "worried", look: [1, 0], armA: [0.9, 0.5], armB: [1.2, 0.6] });
      seatO(mom, SEAT.mom, { dir: -1, expr: lt > sg - 0.3 ? "smug" : "smile", props: { A: "cup" }, steamCup: true, armA: [lerp(0.9, 2.3, sm(0.2, 0.7, lt)), lerp(1.0, 1.4, sm(0.2, 0.7, lt))], armB: [0.9, 0.5], look: [-0.3, -0.3] });
      if (lt > sg) { kit.sweat(head(owen).add(V(0.28, 0.12, 0)), lt, 1); kit.sparkle(head(mom), lt, sm(sg - 0.1, sg + 0.3, lt), 170); title("3 IN A ROW", clamp((lt - sg) * 3), H * 0.62, "#ffd23f", 110); }
      return R0({ capY: H * 0.82, post: dofTo(head(mom), 0.0004, 0.004) });
    },
    // 15. She swung, and knocked the ball right out of his hands. (#23 orange going up to shoot; #7 blue's swinging arm
    // hits the ball: it pops loose)
    steal(lt, sh, t) {
      const cam = use(G), D = sh.dur, kn = wordAt(sh, "s12", /^knocked/i, 0.45), tP = kn - 0.6, hit = kn - 0.04;
      const sl = (x) => x < hit - 0.15 ? x : hit - 0.15 + (x - hit + 0.15) * 0.5, tt = sl(lt);
      const O = 860 + clamp((tt - tP) * 100, 0, 40), hO = jumpH(tt, tP, 600), hit0 = jumpH(sl(hit), tP, 600);
      { const k = ease(clamp(lt / D)), C = gw(O + 45, Math.max(160, (lt < hit ? hO : hit0) * 0.8 + 90)); aim(cam, C.clone().add(V(lerp(0.4, 0.1, k), lerp(-0.5, -0.4, k), lerp(5.6, 5.0, k))), C, 46); hand(cam, 0.015, lt); }
      const hOw = gp(0, { x: O, z: 0.1, h: hO, a: 0.15, arm: 0.5, t: lt, expr: lt > hit ? "shock" : "determined" }), hb = { x: hOw.x / GS + 640 + 16, h: hOw.y / GS - 6 };
      const held = lt < hit; if (held) SH._hb = hb; const h0 = SH._hb || hb, d = tt - sl(hit);
      const aM = sm(hit - 0.4, hit, lt), tgt = held ? hb : h0;
      gp(2, { x: O + 150, reachX: tgt.x + 10, rk: clamp(aM * 1.2), z: -0.1, reach: lerp(tgt.h - 140, tgt.h, aM), a: -0.15, arm: lerp(0.2, 0.85, aM), face: -1, t: lt, expr: lt > hit ? "smug" : "determined" });
      gp(1, { x: 640, a: 0.2, t: lt }); gp(3, { x: 1150, a: -0.1, t: lt });
      const loose = { x: h0.x - d * 220, h: Math.max(0, h0.h + d * 300 - 0.5 * 1700 * d * d) };
      G.focus(gw(O + 40, 200), 8);
      G.update(t, { ball: { ...(held ? hb : loose), r: 20, spin: lt * 4, z: 0.12 } });
      hudScore([3, 3], true, 1);
      if (lt > hit) { kit.burst(G.ball.position.clone(), clamp((lt - hit) / 0.45), 80, "#ffd23f"); banner("KNOCKED LOOSE!", "#29a8ff", lt - hit, H * 0.27, 100, D - hit + 0.4); }
      if (lt < hit + 0.1) { label(head(pl[2]).add(V(0, 0.5, 0)), "MOM", (lt - 0.1) / 0.3, COL[1][0], 72); label(head(pl[0]).add(V(0, 0.5, 0)), "OWEN", (lt - 0.1) / 0.3, COL[0][0], 72); }
      return R0({ capY: H * 0.84 });
    },
    // 16. Four all. Next point wins. Moon gravity! (the scoreboard at 4-4; the last rule card: MOON GRAVITY)
    last(lt, sh, t) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), nx = wordAt(sh, "s13", /^next/i, 0.35), mo = wordAt(sh, "s13", /^moon/i, 0.75);
      G.focus(gw(640, 150), 9); aim(cam, V(lerp(0, 0.3, k), lerp(3.2, 2.4, k), lerp(9.0, 8.0, k)), V(0, lerp(1.7, 1.9, k), 0), 50);
      const fl = lt > mo; [420, 540, 860, 740].forEach((x, i) => gp(i, { x, h: fl ? 30 + 30 * Math.sin(lt * 1.6 + i) : 0, a: 0.15 * Math.sin(lt * 2 + i), arm: fl ? 0.3 : 0, t: lt, expr: lt > nx ? "determined" : "neutral" }));
      G.update(t, { ball: { x: 640, h: 440 + (fl ? Math.sin(lt * 1.5) * 20 : 0), r: 20 } });
      hudScore([4, 4], true, 1, lerp(H * 0.4, 150, sm(nx - 0.1, nx + 0.4, lt)) * 0 + 150, -1, 0);
      if (lt < mo) { draw((g) => { const a = clamp(lt * 4); ink(g, "4 - 4", W / 2, H * 0.36, 200 * (0.7 + 0.3 * eo(a)), "#ffffff", -0.04, a); }); if (lt > nx) title("NEXT POINT WINS", clamp((lt - nx) * 4), H * 0.46, "#ffd23f", 84); }
      ruleCard("Moon Gravity", "Everything floats", lt - mo + 0.02, H * 0.32, D - mo + 1);
      return R0({ capY: H * 0.8 });
    },
    // 17. Mom jumps for the win... (blue #23 floating up with the ball toward the left-hand hoop; Owen's #23 under her)
    momjump(lt, sh, t) {
      const cam = use(G), D = sh.dur, tt = lt * 0.3, M = 470 - tt * 100;
      { const k = ease(clamp(lt / D)), C = gw(M - 40, lerp(160, 210, k)); aim(cam, C.clone().add(V(lerp(0.5, 0.25, k), lerp(-1.0, -0.8, k), lerp(5.8, 5.2, k))), C, 48); }
      const hM = gp(2, { x: M, z: -0.1, h: jumpH(tt + 0.1, 0, 400, 700), a: -0.35, arm: 0.45, face: -1, t: lt, expr: "determined" });
      gp(0, { x: M - 85, z: 0.1, h: jumpH(tt, 0.3, 400, 700), a: 0.2, arm: armK(tt, 0.3, 0.6) * 0.35, face: 1, t: lt, expr: "worried" }); gp(1, { x: 170, a: 0.1, t: lt }); gp(3, { x: 820, a: -0.1, t: lt });
      const bh = { x: hM.x / GS + 640 - 16, h: hM.y / GS - 6 };
      G.update(t, { ball: { ...bh, r: 20, z: 0.12 } }); G.focus(gw(M - 40, 200), 8);
      hudScore([4, 4], true, 1);
      label(head(pl[2]).add(V(0, 0.5, 0)), "MOM", (lt - 0.15) / 0.3, COL[1][0], 76); label(head(pl[0]), "OWEN", (lt - 0.3) / 0.3, COL[0][0], 80, -230, 190);
      return R0({ capY: H * 0.84, fx: { vignette: 0.3 } });
    },
    // 18. Owen swings... and steals it. Her own move! (slow motion: his arm comes round, his hand hits the ball and it
    // pops out of hers, up and away from his hand (the game's strip), floating on the moon)
    slowmo(lt, sh, t) {
      const cam = use(G), D = sh.dur, sw = wordAt(sh, "s15", /^swings/i, 0.3), st = wordAt(sh, "s15", /^steals/i, 0.55), hit = st - 0.05;
      const tt = 0.63 + lt * 0.06, M = 470 - tt * 100, hM0 = jumpH(0.73, 0, 400, 700) + 130;
      { const k = ease(clamp(lt / D)), C = gw(M - 95, hM0 - 40); aim(cam, C.clone().add(V(lerp(0.3, 0.1, k), lerp(-0.5, -0.4, k), lerp(5.4, 4.8, k))), C, 46); }
      const hM = gp(2, { x: M, z: -0.1, h: jumpH(tt + 0.1, 0, 400, 700), a: -0.35, arm: lt > hit ? 0.7 : 0.45, face: -1, t: lt, expr: lt > hit ? "shock" : "determined" });
      const hb = { x: hM.x / GS + 640 - 16, h: hM.y / GS - 6 }, held = lt < hit; if (held) SH._sb = hb; const b0 = SH._sb || hb, d = Math.max(0, lt - hit) * 0.35;
      const aO = sm(sw - 0.2, hit, lt);
      gp(0, { x: M - 130, reachX: b0.x - 10, rk: clamp(aO * 1.2), z: 0.1, reach: lerp(b0.h - 150, b0.h, aO), a: 0.25, arm: lerp(0.25, 0.88, aO), face: 1, t: lt, expr: lt > hit ? "grin" : "determined" });
      gp(1, { x: 170, a: 0.15, t: lt }); gp(3, { x: 820, a: -0.1, t: lt });
      const loose = { x: b0.x + d * 220, h: b0.h + d * 300 - 0.5 * 700 * d * d };
      G.update(t, { ball: { ...(held ? hb : loose), r: 20, spin: lt * 1.5, z: 0.12 } }); G.focus(gw(b0.x - 30, b0.h), 6);
      hudScore([4, 4], true, 1);
      if (lt > hit) { flash(0.4 * (1 - (lt - hit) / 0.25)); kit.burst(G.ball.position.clone(), clamp((lt - hit) / 0.6), 90, "#ffd23f"); banner("STOLEN!", "#ff7a1a", lt - hit, H * 0.27, 130, D - hit + 0.3); }
      return R0({ capY: H * 0.84, fx: { vignette: 0.32 }, post: dofTo(G.ball.position.clone(), 0.0005, 0.005) });
    },
    // 19. Bucket! Owen wins! (from the far end, the whole court long, floating on the moon: into the right-hand hoop;
    // PLAYER 1 WINS!)
    bucket(lt, sh, t) {
      const cam = use(G), D = sh.dur, ts = 0.42;   // the swish
      G.focus(gw(1000, 200), 9);
      const k = sm(0, ts, lt); aim(cam, V(lerp(gw(950, 0).x, gw(1060, 0).x, k), lerp(2.2, 2.6, k), lerp(3.6, 3.2, k)), V(gw(1150, 0).x, lerp(3.4, 3.0, k), 0), 46);
      const b = arc(lt, -0.9, ts, 560, 500, 1150, RIMH + 2, 700), dropped = lt > ts;
      const bb = dropped ? { x: 1150, h: Math.max(0, RIMH - (lt - ts) * 260 - 0.5 * 700 * (lt - ts) ** 2), r: 20 } : { ...b, r: 20 };
      [[0, 700, 1], [1, 560, 1], [2, 980, -1], [3, 1060, -1]].forEach(([i, x, f]) => gp(i, { x, h: i < 2 && dropped ? jumpH(lt, ts + 0.05 * i, 400, 700) : 0, a: 0.15 * f, arm: i < 2 && dropped ? 1 : 0, face: f, t: lt, expr: i < 2 ? (dropped ? "laugh" : "determined") : (dropped ? "shock" : "worried") }));
      G.update(t, { ball: bb, cheer: dropped ? 1 : 0, net: [dropped ? Math.max(0, 1 - (lt - ts) * 1.2) : 0, 0] });
      hudScore([dropped ? 5 : 4, 4], true, 1, 150, 0, clamp((lt - ts) / 0.4));
      if (dropped) { gameWord("PLAYER 1 WINS!", COL[0][0], lt - ts, H * 0.3, 118, 9); kit.confetti(lt - ts, 1); }
      return R0({ capY: H * 0.82 });
    },
    // 20. Mom wants a rematch. (back on the couch: the game's end card on the screen; Mom pointing at it, REMATCH!)
    rematch(lt, sh, t) {
      const RB = sh.L("s17") - 0.05;   // the game's end card first (K.over: flop-hoops.js's title and text), then the couch
      if (lt < RB) { const cam = use(G), l = lt + 1.63, k = clamp(lt / RB);
        G.focus(gw(1000, 200), 9); aim(cam, V(gw(1060, 0).x - k * 0.1, 2.6, 3.2 + k * 0.2), V(gw(1150, 0).x, 3.0, 0), 46);
        [[0, 700, 1], [1, 560, 1], [2, 980, -1], [3, 1060, -1]].forEach(([i, x, f]) => gp(i, { x, h: i < 2 ? jumpH(l, 1.25 + 0.05 * i, 400, 700) : 0, a: 0.15 * f, arm: i < 2 ? 1 : 0, face: f, t: l, expr: i < 2 ? "laugh" : "shock" }));
        G.update(t, { ball: { x: 1150, h: 0, r: 20, visible: false }, cheer: 1 }); hudScore([5, 4], true, 1);
        kit.confetti(l, 1); draw((g) => { g.save(); g.globalAlpha = 0.55 * clamp(lt * 6); g.fillStyle = "#0a0c18"; g.fillRect(0, 0, W, H); g.restore(); }); results(clamp(lt * 6), H * 0.4);
        return R0({ capY: H * 0.84 }); }
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); room(t); LAP.userData.set(1, 1);
      SCR.draw({ mode: "game", two: true, score: [5, 4], t: lt, players: [{ team: 0, x: 980, y: 610, a: 0.2, arm: 1 }, { team: 0, x: 820, y: 610, a: 0.1, arm: 1 }, { team: 1, x: 300, y: 610, a: -0.6 }, { team: 1, x: 200, y: 610, a: -0.4 }], over: ["Player 1 wins!", "Final score 5 - 4. Every point", "played under different rules."] });
      aim(cam, V(lerp(0.5, 0.4, k), 1.15, lerp(1.9, 1.6, k)), V(0.25, 0.95, -1.4), 46);
      const rm = wordAt(sh, "s17", /^rematch/i, 0.6);
      seatO(owen, SEAT.owen, { expr: "laugh", armA: [2.6, 0.2], armB: [2.5, 0.2], bounce: Math.abs(Math.sin(lt * 9)) * 0.03 });
      seatO(mom, SEAT.mom, { dir: -1, expr: "determined", props: { A: "cup" }, armA: [0.9, 1.0], armB: [lerp(0.6, 1.7, sm(0.1, 0.4, lt)), 0.1], look: [-0.5, 0] });
      if (lt > rm - 0.35) say(mom, "REMATCH!", clamp((lt - rm + 0.35) * 4), { size: 96, dx: 0, up: 0.5 });
      return R0({ capY: H * 0.84 });
    },
    // 21. Turns out, she's been practicing since she bought it. (a moonlit night weeks ago: Mom alone on the couch, the
    // laptop glowing, the wrapping paper still on the table, playing both sides)
    flash(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); room(t, { night: 1 }); LAP.userData.set(1, 1.2);
      const pr = wordAt(sh, "s18", /^practicing/i, 0.5);
      SCR.draw({ mode: "game", two: true, score: [0, 4], t: lt, players: [{ team: 0, x: 500, y: 610, a: 0.4 }, { team: 0, x: 380, y: 610, a: 0.6 }, { team: 1, x: 320, y: 470, a: -0.3, arm: 0.9 }, { team: 1, x: 700, y: 610, a: -0.1 }], ball: { x: 180, y: 300, r: 20 } });
      aim(cam, V(lerp(0.75, 0.6, k), lerp(1.3, 1.25, k), lerp(2.1, 1.85, k)), V(0.2, 0.95, -1.4), 46);
      // night: the room in deep moonlight blue, lit only by the laptop's glow on her face
      draw((g) => { g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = "#4a5a9a"; g.fillRect(0, 0, W, H);
        g.globalCompositeOperation = "lighter"; for (const [p, r, a] of [[scrW(640, 400), 420, 0.38], [head(mom), 380, 0.3]]) { const [x, y] = kit.toScreen(p), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(150,190,255,${a})`); gr.addColorStop(1, "rgba(150,190,255,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } g.restore(); });
      P(mom, { pos: V(0.2, 0, -1.42), sit: 0.5, dir: 1, expr: "determined", armA: [1.3, 0.6], armB: [1.4, 0.6], bounce: Math.abs(Math.sin(lt * 7)) * 0.01, look: [0.2, -0.5] });
      draw((g) => { const a = clamp(lt * 4); ink(g, "THREE WEEKS AGO", W / 2, 200, 84, "#bcd4ff", -0.03, a); ink(g, "11:48 PM", W / 2, 300, 64, "#ffffff", -0.03, a); });
      if (lt > pr) title("PRACTICING", clamp((lt - pr) * 3), 470, "#ffd23f", 100);
      return R0({ capY: H * 0.82, fx: { vignette: 0.4 } });
    },
    // 22. Merry Christmas, Owen. (Christmas morning again: the two of them on the couch, a hug, the tree and the snow)
    xmas(lt, sh, t) {
      const cam = use(R), D = sh.dur, k = ease(clamp(lt / D)); room(t); LAP.userData.set(1, 1);
      SCR.draw({ mode: "menu", t: lt, hover: "two" });
      aim(cam, V(lerp(0.2, -0.2, k), lerp(1.2, 1.5, k), lerp(1.4, 2.8, k)), V(lerp(0.1, -0.15, k), lerp(0.9, 1.0, k), -1.5), 44);
      seatO(owen, V(-0.05, 0, -1.42), { expr: "happy", armA: [0.9, 0.5], armB: [1.9, 0.9] });
      seatO(mom, V(0.42, 0, -1.4), { dir: -1, expr: "happy", armA: [1.9, 0.9], armB: [0.6, 0.5], props: {} });
      kit.heart(head(owen).lerp(head(mom), 0.5).add(V(0, 0.3, 0)), lt, sm(0.2, 0.6, lt));
      banner("MERRY CHRISTMAS!", "#ff4d5e", lt - 0.1, H * 0.25, 96, 9);
      snowFx(lt, 0.0);
      return R0({ capY: H * 0.8 });
    },
  };
  const tick = (t) => {};
  for (const kk of Object.keys(SH)) { if (kk.startsWith("_")) continue; const f = SH[kk]; SH[kk] = (lt, sh, t) => { tick(t); R.setKeys({}); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "TWO PLAYERS. ONE KEYBOARD.", chips: [["FLOP HOOPS", "#ff7a1a"]], tFree: a.t + 0.05, genres: [wt(a, /^flop/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 });
    if (sh.id === "cta" && r.state) r.state.draw = (g) => { g.save(); g.fillStyle = "#ffffff"; for (let i = 0; i < 60; i++) { const sp = 0.4 + hsh(i, 1) * 0.8, x = (hsh(i, 2) * W + Math.sin(lt * 1.1 + i) * 30) % W, y = ((hsh(i, 3) * H + lt * 120 * sp) % (H + 40)) - 20; g.globalAlpha = 0.35 + 0.35 * hsh(i, 5); g.beginPath(); g.arc(x, y, 3 + hsh(i, 4) * 5, 0, TAU); g.fill(); } g.restore(); };
    return r; };
  route.sets = r0.sets; route.xfade = (sh) => ({ intro: 0.25, xmas: 0.3 }[sh.id] || 0);
  return route;
}
