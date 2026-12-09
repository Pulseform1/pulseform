// LAST AXE. Axe Spin at a lumberjack fair: five logs each, top score wins. Cold open on the last axe of the boss log,
// eleven axes already in it, Tilly (ten, the free Woodsman axes) holding FOCUS; it freezes, and rewinds. Magnus (Royal
// axes, never misses) goes first: tap to throw, empty the log and it breaks: next stage. Forty-nine points. Tilly's turn:
// stage three spins faster, then stops and turns back. So she holds for FOCUS: the log slows while the meter drains.
// Land right next to another axe: CLOSE CALL, a bonus point; x2, x3. The boss log: purple, faster, three axes
// already in it. Her focus runs dry; an apple fills it back. One axe left, 43 to 49: she needs seven. She skips the big
// gap and aims for the tiny one: hold, hold, let go. CLOSE CALL x4: stick +1, close call +1, boss clear +5 = 50.
// Magnus is now taking lessons. Every log is run by game.js with the game's own rules.
import * as THREE from "three";
import { makeRun, angDiff, HALF, FL, axesFor, TW } from "./game.js";
import { createTimberFair, LR, LOG, LDEPTH, AXL, THROW_Z, SKINS } from "../../sets/timberfair.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const tmap = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } const n = ks.length - 1; return ks[n][1] + (t - ks[n][0]) * ((ks[n][1] - ks[n - 1][1]) / (ks[n][0] - ks[n - 1][0])); };
const PX = LR / 118;   // one game pixel, in metres (the game's log radius is 118)
const C3 = (h) => new THREE.Color(h);

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const TILLYS = { ...BIG, h: 1.0, headR: 0.29, bw: 0.42, bh: 0.37, top: "#2fae5a", bottom: "#3a4a6a", split: 0.36, pattern: "hoodie", patC: "#ffe36e", belt: "#2a2020",
  hat: "headband", hatC: "#ff5d5d", band: "#ffffff", hair: "pigtails", hairC: "#c8642a", freckles: true, brows: "#7a3a1a" };
const MAGNUSS = { ...BIG, h: 1.42, headR: 0.31, bw: 0.62, bh: 0.6, top: "#d8323a", bottom: "#2a3a5a", split: 0.3, pattern: "plaid", suspenders: "#2a2a34", belt: "#1a1020",
  hat: "cap", hatC: "#2a2a34", band: "#1a1a22", hair: "tuft", hairC: "#6a3a1e", beard: "#7a4422", mustache: "#7a4422", brows: "#4a2a14" };
const FOLK = (i) => ({ ...BIG, h: 1.12 + (i % 3) * 0.08, headR: 0.27, bw: 0.48, bh: 0.56, top: ["#ff8ad8", "#3ec5ff", "#ffd23f", "#7dffb0", "#a05aff", "#ff8a3a", "#ffffff", "#3a8ae8"][i % 8], bottom: ["#2a3a5a", "#3a3a4a", "#5a4a3a"][i % 3], split: 0.3,
  pattern: ["tee", "hoodie", "stripes", "plaid", "tee", "hoodie", "stripes", "plaid"][i % 8], patC: "#f4f0e6", shirt: "#f2f0ea", belt: "#2a2020", hat: ["cap", "none", "farmer", "headband", "none", "cowboy", "none", "cap"][i % 8],
  hatC: ["#3a6ab8", "#000", "#e6cf8a", "#ffd23f", "#000", "#8a5a2e", "#000", "#c8323a"][i % 8], band: "#8a2a2e", hair: ["tuft", "bangs", "curly", "sides", "ponytail", "spiky", "long", "tuft"][i % 8],
  hairC: ["#2a2222", "#5a3a22", "#1a1a2a", "#c8a050", "#6a3a22", "#2a2222", "#d8783a", "#3a2a22"][i % 8], brows: "#2a2222", ...(i === 2 ? { beard: "#d8d6d2", mustache: "#d8d6d2", old: true } : {}) });

export async function makeShots(renderer, tl) {
  const G = createTimberFair();
  // a cyan ring round the log while FOCUS slows it (the game draws one at LR + 40)
  const ringM = new THREE.MeshBasicMaterial({ color: "#7cf2ff", transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(LR + 40 * PX, 0.035, 8, 96), ringM); ring.position.z = LDEPTH / 2 + 0.05; ring.userData.noInk = true; G.logG.add(ring);
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, ...o });
  const tilly = mk(TILLYS, { res: 1.6 }), tillyHi = mk(TILLYS, { res: 3.2 }), magnus = mk(MAGNUSS, { res: 1.6 }), magnusHi = mk(MAGNUSS, { res: 3.2 });
  const folk = Array.from({ length: 12 }, (_, i) => mk(FOLK(i), { res: 1.1 }));
  const S = (id) => tl.shots.find((s) => s.id === id), D = (id) => (S(id) ? S(id).dur : 3), WA = (shot, line, re, f) => (S(shot) ? wordAt(S(shot), line, re, f) : 1);

  // ------------------------------------------------------------------ the runs (game.js; times are game seconds)
  // run a log so that throw #idx lands at its target angle at game time Th (by turning the log's starting angle)
  const tuned = (o, idx, Th) => { let r = makeRun(o); for (let k = 0; k < 20; k++) { const e = r.evs[idx]; const da = angDiff(r.local(Th), e.target ?? o.throws[idx].a); if (Math.abs(da) < 0.002 && Math.abs(e.hit - Th) < 0.02) break;
      o = { ...o, rot0: (o.rot0 || 0) + da }; r = makeRun(o); } if (Math.abs(r.evs[idx].hit - Th) > 0.05) console.warn("last-axe: tuning missed", o.stage, r.evs[idx].hit, Th); return r; };
  // Magnus, stage 1 (5 axes, steady spin): five quick throws, the log breaks
  const Dclr = D("clear"), wNext = WA("clear", "s5", /^next/i, 0.75), wTap = WA("clear", "s5", /^tap/i, 0.05);
  const R1 = makeRun({ stage: 1, pattern: 0, dir: -1, T: Dclr + 3, rot0: 0.7, apples: [{ a: 4.2 }], focus0: 1,
    throws: Array.from({ length: 5 }, (_, i) => ({ t: lerp(wTap + 0.45, wNext - 0.2, i / 4) })) });
  const R2 = makeRun({ stage: 2, pattern: 0, dir: 1, T: 4, pre: [1.0], throws: [] });
  // Tilly, stage 3 (6 axes, 1 already in; she has thrown 2): it stops and turns back (pattern 2); then she holds FOCUS
  const Dspin = D("spin"), Dfoc = D("focus"), wBack = WA("spin", "s7", /^backwards/i, 0.8), wDrain = WA("focus", "s8", /^drains/i, 0.85), wHeld = WA("focus", "s8", /^held/i, 0.2);
  const g3rel = Dspin + Math.min(Dfoc - 0.35, wDrain + 0.35);
  const R3 = tuned({ stage: 3, pattern: 2, dir: 1, tt0: 2.2 - (wBack - 0.15), T: Dspin + Dfoc + 2, pre: [0.4, 2.7, 4.6], left0: 4, focus0: 0.9, closeN0: 0, score0: 0,
    hold: [[Dspin + wHeld - 0.1, Dspin + Dfoc + 1]], throws: [{ a: 3.6, after: 0.3 }, { a: 1.55, after: g3rel, release: true }] }, 1, g3rel + FL);
  // Tilly, stage 4 (7 axes, 2 already in): the close calls (the first; then x2, x3)
  const Dcl = D("close"), Dcb = D("combo"), wCC = WA("close", "s9", /^close/i, 0.55);
  const cbW = [/^two/i, /^three/i].map((re, i) => WA("combo", "s10", re, 0.15 + i * 0.3));
  // (2 axes already in, plus the one she threw before: 6 to go). Each close call lands .22 from an axe (HALF .17 < .22 < .27)
  const R4 = tuned({ stage: 4, pattern: 0, dir: 1, T: Dcl + 14, pre: [0.6, 3.5, 2.0], left0: 6, closeN0: 0, focus0: 0.6,
    throws: [{ a: 0.82, after: wCC - 0.3 }, { a: 3.72, after: Dcl + 0.6 }, { a: 1.78, after: 0 }] }, 0, wCC);
  // Tilly, stage 5: the boss log (9 axes, 3 already in). Eleven in it by the end; one big gap, and one tiny one.
  const GAP = [0.55, 0.48, 1.10, 0.60, 0.50, 0.40, 0.58, 0.47, 0.52, 0.56], A = [0.3]; for (const x of GAP) A.push(A[A.length - 1] + x);
  const TINY = (A[5] + A[6]) / 2, BIGG = (A[2] + A[3]) / 2;
  const Dboss = D("boss"), Dap = D("apple"), Dneed = D("need"), Daim = D("aim"), Dslo = D("slowmo"), Dhit = D("hit"), Dtal = D("tally");
  const wSliced = WA("apple", "s12", /^sliced/i, 0.6), wDry = WA("apple", "s12", /^dry/i, 0.3), wGo = WA("slowmo", "s15", /^let/i, 0.8);
  const GA = Dboss + 0.4, GN = GA + Dap + 5.5, GAIM = GN + Dneed + 0.2;
  const AIMR = 0.32, SLOR = 0.26;   // the aim and the slow motion run at a third and a quarter of game speed
  const Grel = GAIM + Daim * AIMR + wGo * SLOR, Ghit = Grel + FL;
  const RB = tuned({ stage: 5, pattern: 3, dir: 1, T: Ghit + 6, pre: [A[0], A[4], A[8]], apples: [{ a: 4.45 }, { a: 2.0, gold: true }], focus0: 0.62, closeN0: 3, score0: 35,
    hold: [[GAIM - 0.3, Ghit + 3]],
    throws: [{ a: A[1], after: 0.8 }, { a: A[3], after: Dboss * 0.55 }, { a: A[7], after: GA + wSliced - 1.2 }, ...[10, 5, 2, 9, 6].map((i, k) => ({ a: A[i], after: GA + Dap + 0.3 + k * 0.85 })),
      { a: TINY, t: Ghit, release: true }] }, 8, Ghit);
  window.lastAxe = { R1, R3, R4, RB, Ghit, Grel, GAIM, GA, GN };   // (for checking)

  // ------------------------------------------------------------------ the log on screen
  const spinnerW = (rot) => -rot;
  const pools = { woodsman: { s: 0, f: 0 }, royal: { s: 0, f: 0 } };
  const freeAxe = (skin) => { const a = G.free[skin][pools[skin].f++]; if (!a) return null; a.visible = true; return a; };
  const hideAll = () => { for (const sk of ["woodsman", "royal"]) { G.stuck[sk].forEach((a) => (a.visible = false)); G.free[sk].forEach((a) => (a.visible = false)); pools[sk].s = pools[sk].f = 0; }
    G.apples.forEach((a) => (a.visible = false)); G.chunks.forEach((c) => (c.g.visible = false)); G.logN.visible = true; G.logB.visible = false; G.spinner.visible = true; ringM.opacity = 0; G.spinner.rotation.z = 0; };
  const HIT = () => LOG.clone().add(V(0, -(LR + 0.04), 0.18));
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
  // an axe with its head at p, its handle pointing along yDir, its blade facing zHint
  const placeAxe = (a, p, yDir, zHint) => { const y = yDir.clone().normalize(), x = new THREE.Vector3().crossVectors(y, zHint).normalize(), z = new THREE.Vector3().crossVectors(x, y); _m.makeBasis(x, y, z); a.quaternion.setFromRotationMatrix(_m); a.position.copy(p); };
  const chipsAt = (p, age, seed, cols, n = 10, sp = 2.2, life = 0.45, up = 1.5) => { if (age < 0 || age > life) return; for (let j = 0; j < n; j++) { const h1 = hsh(seed, j, 1), h2 = hsh(seed, j, 2), h3 = hsh(seed, j, 3), a = h1 * TAU, v = sp * (0.4 + 0.6 * h2);
      G.chips.add(V(p.x + Math.cos(a) * v * age, p.y + Math.sin(a) * v * age * 0.8 + up * age - 4.9 * age * age, p.z + (h3 - 0.3) * v * age), C3(cols[j % cols.length]), 1); } };
  // show a run at game time gt: the log, the axes in it, the apples, the flying axe, chips, and the chunks of a cleared log
  const showRun = (run, gt, o = {}) => {
    const s = run.state(gt), skin = o.skin || "woodsman", boss = run.boss;
    G.logN.visible = !boss && s.cleared < 0; G.logB.visible = boss && s.cleared < 0; G.spinner.rotation.z = spinnerW(s.rot); G.spinner.updateMatrixWorld(true);
    ringM.opacity = clamp((1 - s.slow) / 0.7) * 0.9 * (o.ring ?? 1);
    if (s.cleared < 0) {
      s.stuck.forEach((b, i) => { const a = G.stuck[skin][i]; if (!a) return; const ph = -b.a, age = gt - b.hit; a.visible = true; a.position.set(Math.cos(ph) * (LR + 0.04), Math.sin(ph) * (LR + 0.04), 0.18); a.rotation.set(0, 0, ph - Math.PI / 2 + (age > 0 && age < 0.4 ? Math.sin(age * 70) * 0.09 * Math.exp(-age * 9) : 0)); });
      s.apples.forEach((p, i) => { const g = G.apples[i]; if (!g) return; const ph = -p.a; g.visible = true; g.position.set(Math.cos(ph) * (LR + 0.13), Math.sin(ph) * (LR + 0.13), 0.12); g.rotation.set(0, 0, ph - Math.PI / 2); g.userData.red.visible = !p.gold; g.userData.gold.visible = !!p.gold; });
    } else {
      // the break (the game's chunks: out from the middle at 300-600 px/s, up 300, gravity 1500; the axes out at 500)
      const ct = s.cleared * (o.chunkRate ?? 1), rotC = spinnerW(run.rotAt(run.clearAt)), floor = 0.72;
      G.chunks.filter((c) => c.boss === boss).forEach((c) => { const m = rotC + (c.i + 0.5) * TAU / 8, sp = lerp(300, 600, hsh(c.i, 4)) * PX, vy = Math.sin(m) * sp + 300 * PX, vx = Math.cos(m) * sp, vz = 0.6 + hsh(c.i, 9) * 1.2, g = 1500 * PX;
        let y = LOG.y + 40 * PX * Math.sin(m) + vy * ct - g * ct * ct / 2; const x = 40 * PX * Math.cos(m) + vx * ct, z = vz * ct; c.g.visible = true; c.g.position.set(x, Math.max(floor - 0.6, y), z); c.g.rotation.set(hsh(c.i, 2) * ct * 2, hsh(c.i, 3) * ct, rotC + (hsh(c.i, 5) - 0.5) * 12 * ct); });
      s.stuck.forEach((b, i) => { const a = freeAxe(skin); if (!a) return; const m = rotC - b.a, sp = 500 * PX, vx = Math.cos(m) * sp, vy = Math.sin(m) * sp + 200 * PX, g = 1500 * PX;
        const p = LOG.clone().add(V(Math.cos(m) * (LR + 0.04) + vx * ct, Math.sin(m) * (LR + 0.04) + vy * ct - g * ct * ct / 2, 0.18 + (0.5 + hsh(i, 7)) * ct)); placeAxe(a, p, V(Math.cos(m + (hsh(i, 8) - 0.5) * 16 * ct), Math.sin(m + (hsh(i, 8) - 0.5) * 16 * ct), 0), V(0, 0, 1)); });
    }
    // the flying axe: from the thrower's hand to the bottom of the log, turning over once on the way (head first at the end)
    if (s.fly && o.from) { const a = freeAxe(skin); if (a) { const u = s.flyU, p0 = o.from, p1 = HIT(), p = p0.clone().lerp(p1, u); p.y += Math.sin(u * Math.PI) * 0.35;
        _q.setFromAxisAngle(V(1, 0, 0), -(1 - u) * TAU * 0.85); const y = V(0, -1, 0).applyQuaternion(_q), zz = V(0, 0, 1).applyQuaternion(_q); placeAxe(a, p, y, zz); } }
    // chips off every landing, apple bits off a sliced apple
    for (const e of run.evs) { const age = gt - e.hit; if (age >= 0 && age < 0.6) { chipsAt(HIT(), age, e.hit * 31, ["#c98a4a", "#8a5a2b", "#ffd9a0"], 12, 2.4, 0.45);
        if (e.nApples) chipsAt(HIT().add(V(0, 0, 0.1)), age, e.hit * 17, s.cutApples.some((p) => p.gold) ? ["#ffe36e", "#ffffff"] : ["#ff4d5e", "#fff3cf", "#ff4d5e"], 26, 3.2, 0.6, 2); } }
    if (s.cleared >= 0 && s.cleared < 1.4) chipsAt(LOG, s.cleared * 0.8, 77, boss ? ["#6a46a0", "#ffe36e", "#ffffff"] : ["#c98a4a", "#8a5a2b", "#ffd9a0"], 60, 5, 1.4, 2);
    return s;
  };
  const endFx = () => { G.chips.done(); G.glints.done(); };

  // ------------------------------------------------------------------ the thrower
  const THR = V(-0.42, 0, THROW_Z + 0.25);
  // the hand of a drawn person, in the world (paperfolk's arm rig: shoulder, elbow, hand), for the axe they hold
  const handAt = (c, o, side) => { const S0 = c.spec, hr = S0.headR, bh = S0.bh, bw = S0.bw, legL = S0.h - hr * 1.72 - bh, hipY = legL * (1 - (o.crouch || 0) * 0.35) + (o.bounce || 0), by = hipY - 0.02, shY = by + bh - bh * 0.18, shX = bw * 0.44;
    const a = (side < 0 ? o.armA : o.armB) || [0.14, 0.12], L1 = bh * 0.42, L2 = bh * 0.4, ex = side * shX + side * Math.sin(a[0]) * L1, ey = shY - Math.cos(a[0]) * L1, hx = ex + side * Math.sin(a[0] + a[1]) * L2, hy = ey - Math.cos(a[0] + a[1]) * L2;
    return { hx, hy, dx: side * Math.sin(a[0] + a[1]), dy: -Math.cos(a[0] + a[1]) }; };
  const cardBasis = (pos) => { const cam = kit.cur.camera, th = Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z); return { right: V(Math.cos(th), 0, -Math.sin(th)), toCam: V(Math.sin(th), 0, Math.cos(th)) }; };
  const toWorld = (pos, dir, hx, hy, out = 0.04) => { const b = cardBasis(pos); return pos.clone().addScaledVector(b.right, hx * dir).add(V(0, hy, 0)).addScaledVector(b.toCam, out); };
  // an axe in a hand: the grip in the hand, the head out along the forearm, the blade towards the camera
  const holdAxe = (c, o, side, skin, grip = 0.5) => { const h = handAt(c, o, side), pos = o.pos || c.group.position, dir = o.dir ?? 1, b = cardBasis(pos), hp = toWorld(pos, dir, h.hx, h.hy, side > 0 ? 0.06 : -0.02);
    const d = b.right.clone().multiplyScalar(h.dx * dir).add(V(0, h.dy, 0)).normalize(), a = freeAxe(skin); if (!a) return hp; placeAxe(a, hp.clone().addScaledVector(d, AXL * grip), d.clone().negate(), b.toCam.clone().add(V(0, 0.2, 0))); return hp; };
  // which way a person faces on screen when looking at a point, and whether we only see their back
  const facing = (pos, target, fwdOverride) => { const cam = kit.cur.camera, [ax] = kit.toScreen(pos.clone().add(V(0, 0.8, 0))), [bx] = kit.toScreen(target); const f = (fwdOverride || target.clone().sub(pos)).setY(0).normalize(), v = cam.position.clone().sub(pos).setY(0).normalize();
    return { dir: bx > ax ? 1 : -1, back: v.dot(f) < -0.62 }; };
  const ARMS = { ready: [[0.35, 0.3], [0.95, 1.35]], cock: [[0.55, 0.4], [3.25, 0.55]], rel: [[0.4, 0.3], [1.65, 0.05]] };
  const mixArm = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  // the thrower's pose at game time gt from a run: ready, winding up before each release (or cocked while holding FOCUS),
  // the follow-through after; the axe in hand except while one is in the air
  const thrower = (c, run, gt, o = {}) => { const s = run.state(gt), skin = o.skin || "woodsman"; let A0 = ARMS.ready[0], B0 = ARMS.ready[1], inHand = s.left > 0 && s.cleared < 0;
    const e = run.evs.find((x) => gt >= x.rel - 0.32 && gt < x.rel + 0.3);
    if (s.holding) { A0 = ARMS.cock[0]; B0 = ARMS.cock[1]; }
    if (e) { if (gt < e.rel) { const k = s.holding ? 1 : sm(e.rel - 0.32, e.rel - 0.05, gt); A0 = mixArm(ARMS.ready[0], ARMS.cock[0], k); B0 = mixArm(ARMS.ready[1], ARMS.cock[1], k); }
      else { const k = sm(e.rel, e.rel + 0.06, gt), k2 = sm(e.rel + 0.12, e.rel + 0.3, gt); B0 = mixArm(mixArm(ARMS.cock[1], ARMS.rel[1], k), ARMS.ready[1], k2); A0 = mixArm(ARMS.cock[0], ARMS.ready[0], k2); inHand = inHand && gt > e.rel + 0.26; } }
    if (s.cleared >= 0) { A0 = [2.6 + Math.sin(gt * 9) * 0.15, 0.25]; B0 = [2.7 + Math.sin(gt * 8) * 0.15, 0.25]; }
    const pos = o.pos || THR, f = facing(pos, LOG.clone().add(V(0, -1, 0)), V(0, 0, -1)), po = { pos, dir: o.dir ?? f.dir, back: o.back ?? f.back, armA: A0, armB: B0, expr: o.expr || "determined", ...o.extra };
    P(c, po); const hp = inHand ? holdAxe(c, po, 1, skin) : null;
    const rp = handAt(c, { ...po, armB: ARMS.rel[1] }, 1), from = toWorld(pos, po.dir, rp.hx, rp.hy, 0.1);
    return { s, from, hp, po }; };

  // ------------------------------------------------------------------ the crowd round the ring
  const SPOTS = [[-5.0, 6.0], [-5.8, 5.0], [-6.3, 3.6], [-4.6, 7.4], [-6.9, 6.4], [-5.6, 8.4], [5.0, 6.0], [5.8, 5.0], [6.3, 3.6], [4.6, 7.4], [6.9, 6.4], [5.6, 8.4]];
  const crowd = (lt, f = () => ({}), skip = []) => folk.forEach((c, i) => { if (skip.includes(i)) return; const p = V(SPOTS[i][0], 0, SPOTS[i][1]), fc = facing(p, V(0, 1.6, 3)); P(c, { pos: p, dir: fc.dir, back: fc.back, expr: "happy", armA: [0.4, 0.3], armB: [0.4, 0.3], t: lt + i, ...f(lt, i, p) }); });
  const cheerO = (lt, i) => ({ expr: "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.07, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });
  const watchO = (lt, i) => ({ expr: ["neutral", "smile", "shock", "neutral"][i % 4], armA: [0.3, 0.6], armB: [0.3, 0.6] });

  // ------------------------------------------------------------------ the frame: banners, labels, the game's HUD
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.35 ? Math.max(0, (dur - a) / 0.35) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, clamp(x + dx, 80 + text.length * px * 0.22, W - 80 - text.length * px * 0.22), y + dy, px * s, col, rot, clamp(k * 4)); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const rewind = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  const whip = (cam, lt, dir = 1, d = 0.2) => { if (lt >= d) return 0; const k = 1 - eo(lt / d); cam.rotateY(dir * k * 0.55); return k; };
  const whipDraw = (k) => k > 0.02 && kit.draw((g) => { g.save(); const r = rng(Math.floor(k * 100) + 3); for (let i = 0; i < 40; i++) { g.globalAlpha = k * (0.15 + r() * 0.3); g.fillStyle = r() > 0.5 ? "#ffffff" : "#e0f8ff"; const y = r() * H, w = 200 + r() * 700; g.fillRect(r() * W - w / 2, y, w, 3 + r() * 10); } g.restore(); });
  // the game's axe, in 2D (axe() in axe-spin.js), for the axes-left column
  const axe2d = (g, x, y, sc, skin = "woodsman", rot = 0) => { const s = SKINS[skin]; g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc); g.lineJoin = "round";
    g.fillStyle = s.handle; g.beginPath(); g.roundRect(-6, -10, 12, 120, 5); g.fill(); g.fillStyle = s.blade; g.beginPath(); g.moveTo(-5, -12); g.quadraticCurveTo(-40, -30, -46, -2); g.quadraticCurveTo(-30, 8, -5, 14); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(5, -8); g.lineTo(20, -2); g.lineTo(5, 6); g.fill(); g.restore(); };
  // the HUD: STAGE n (BOSS · STAGE 5) at the top, the axes still to throw down the left, the FOCUS meter on the right; and
  // while FOCUS slows the log, the game's cool blue wash over everything
  const hud = (s, o = {}) => kit.draw((g) => { const a = o.a ?? 1; if (a <= 0) return; g.save(); g.globalAlpha = a;
    if (s.slow < 0.95 && o.wash !== false) { g.fillStyle = `rgba(60,170,255,${(1 - s.slow) * 0.16})`; g.fillRect(0, 0, W, H); }
    if (o.stage !== false) { const txt = s.boss ? `BOSS · STAGE ${s.stage}` : `STAGE ${s.stage}`; g.font = "400 58px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; const tw = g.measureText(txt).width; g.fillStyle = "rgba(29,20,48,.78)"; g.beginPath(); g.roundRect(W / 2 - tw / 2 - 34, (o.top ?? 150) - 50, tw + 68, 100, 50); g.fill(); g.lineWidth = 12; g.strokeStyle = "#1d1430"; g.strokeText(txt, W / 2, o.top ?? 150); g.fillStyle = s.boss ? "#ff8ad8" : "#ffd9a0"; g.fillText(txt, W / 2, o.top ?? 150); }
    if (o.left !== false) for (let i = 0; i < Math.max(0, s.left); i++) { const y = (o.leftY ?? H * 0.6) - i * 62; g.save(); g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 8; axe2d(g, 74, y, 0.5, o.skin, -Math.PI / 2); g.restore(); }
    if (o.meter !== false) { const mx = W - 74, my0 = o.meterY ?? H * 0.6, mh = o.meterH ?? 380, f = clamp(s.focus); g.fillStyle = "rgba(20,16,40,.55)"; g.beginPath(); g.roundRect(mx - 26, my0 - mh - 8, 52, mh + 16, 26); g.fill();
      g.fillStyle = "rgba(255,255,255,.14)"; g.beginPath(); g.roundRect(mx - 18, my0 - mh, 36, mh, 18); g.fill(); if (f > 0.005) { g.fillStyle = f > 0.05 ? "#7cf2ff" : "#ff6b6b"; g.beginPath(); g.roundRect(mx - 18, my0 - mh * f, 36, mh * f, 18); g.fill(); }
      if (f <= 0.05) { g.strokeStyle = "#ff6b6b"; g.lineWidth = 5; g.beginPath(); g.roundRect(mx - 18, my0 - mh, 36, mh, 18); g.stroke(); }
      g.font = "400 34px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.lineWidth = 9; g.strokeStyle = "#1d1430"; g.strokeText("FOCUS", mx - 14, my0 + 44); g.fillStyle = "#bfefff"; g.fillText("FOCUS", mx - 14, my0 + 44); }
    g.restore(); });
  // the game's pops: CLOSE CALL! (cyan, under the log), +1, Stage n clear! (yellow, on the log)
  const pop = (p, text, a, col, px = 84, dur = 1.1) => { if (a < 0 || a > dur) return; kit.draw((g) => { const [x, y] = kit.toScreen(p), k = eo(a / 0.18), f = a > dur - 0.3 ? (dur - a) / 0.3 : 1; kit.ink(g, text, clamp(x, 60 + text.length * px * 0.3, W - 60 - text.length * px * 0.3), y - a * 60, px * (0.55 + 0.45 * k), col, -0.04, f); }); };
  const popAt = (x, y, text, a, col, px = 84, dur = 1.1) => { if (a < 0 || a > dur) return; kit.draw((g) => { const k = eo(a / 0.18), f = a > dur - 0.3 ? (dur - a) / 0.3 : 1; kit.ink(g, text, x, y - a * 50, px * (0.55 + 0.45 * k), col, -0.04, f); }); };
  const closePops = (run, gt, o = {}) => { for (const e of run.evs) { const a = gt - e.hit; if (!e.close) continue; const y = o.y ?? H * 0.64;
    popAt(W / 2, y, e.closeN > 1 ? `CLOSE CALL x${e.closeN}!` : "CLOSE CALL!", a, "#7cf2ff", o.px ?? 84, o.dur ?? 1.2); popAt(W / 2 + 300, y - 110, "+1", a - 0.05, "#7cf2ff", 80, 1.0); } };
  const clearPop = (run, gt, px = 110) => { if (run.clearAt < 1e9) pop(LOG.clone().add(V(0, 0.2, 0.5)), `Stage ${run.stage} clear!`, gt - run.clearAt, "#ffe36e", px, 1.6); };
  // the two gaps on the boss log: an arc along the rim between two angles (game angles), at log time gt
  const rimArc = (run, gt, a0, a1, col, k, rr = LR + 0.32) => k > 0 && kit.draw((g) => { const rot = run.rotAt(gt); g.save(); g.globalAlpha = clamp(k * 3); g.lineCap = "round";
    const pts = []; for (let i = 0; i <= 24; i++) { const a = lerp(a0, a1, i / 24) + rot, ph = -a; pts.push(kit.toScreen(LOG.clone().add(V(Math.cos(ph) * rr, Math.sin(ph) * rr, LDEPTH / 2)))); }
    for (const [w, c] of [[30, "#1d1430"], [16, col]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } g.restore(); });
  const rimPt = (run, gt, a, rr) => { const ph = -(a + run.rotAt(gt)); return LOG.clone().add(V(Math.cos(ph) * rr, Math.sin(ph) * rr, LDEPTH / 2)); };
  // a big score counter in the middle of the frame
  const counter = (n, k, y = H * 0.36, col = "#ffe36e", pulse = 0) => k > 0 && kit.draw((g) => kit.ink(g, String(n), W / 2, y, 230 * (1 + pulse * 0.15), col, -0.03, clamp(k * 3)));
  const FX = { grain: 0, vignette: 0.18 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  const rows = (t, m, hi) => [{ name: "TILLY", col: "#2fae5a", score: t }, { name: "MAGNUS", col: "#d8323a", score: m }];
  // the game-view camera: behind the thrower, the log up ahead (like the game: the log at the top, the axe below)
  const gameCam = (cam, k = 0, o = {}) => aim(cam, V(lerp(0.7, 0.55, k) + (o.dx || 0), lerp(2.5, 2.55, k) + (o.dy || 0), THROW_Z + lerp(6.3, 5.9, k) + (o.dz || 0)), V(-0.15 + (o.lx || 0), lerp(1.5, 1.6, k) + (o.ly || 0), 0.6), o.fov ?? 39);

  // ------------------------------------------------------------------ the shots
  const FREEZE = Grel - 0.36 * SLOR;   // the cold open stops here: holding, the tiny gap coming round
  const SH = {
    // 1-2. Last axe. Boss log. Eleven axes already in it. / Hit any of them, and it's over. (low behind Tilly, the log
    // turning slowly under FOCUS, then everything stops and the camera drifts round her)
    hook(lt, sh) {
      const cam = use(G), D0 = sh.dur, fz = sh.L("h2") - 0.12, gt = lt < fz ? lerp(FREEZE - fz * 0.3, FREEZE, lt / fz) : FREEZE;
      G.focus(V(0, 1.5, 2.5), 9);
      if (lt < fz) { const k = ease(clamp(lt / fz)); gameCam(cam, 0, { dx: lerp(0.1, -0.1, k), dz: lerp(-0.4, -1.0, k) }); hand(cam, 0.02, lt); }
      else { const l = lt - fz, k = ease(clamp(l / (D0 - fz))); gameCam(cam, 0, { dx: lerp(-0.1, -0.3, k), dz: lerp(-1.0, -1.5, k), ly: lerp(0, 0.12, k) }); }
      const T = thrower(tilly, RB, gt, { expr: "determined" }); const s = showRun(RB, gt, { from: T.from }); endFx();
      crowd(lt, watchO); hud(s, { skin: "woodsman", stage: lt < fz });
      if (lt > fz) { const l = lt - fz; flash(0.6 * (1 - l / 0.25)); kit.draw((g) => { kit.ink(g, "11 AXES IN", W / 2, H * 0.075, 104, "#ff8ad8", -0.03, clamp((l - 0.25) / 0.3)); kit.ink(g, "TILLY", W * 0.3, H * 0.6, 104, "#7dffb0", -0.04, clamp((l - 0.6) / 0.3)); kit.ink(g, "1 AXE LEFT", W * 0.3, H * 0.6 + 100, 84, "#ffe36e", -0.04, clamp((l - 0.85) / 0.3)); }); }
      return R0({ capY: H * 0.8 });
    },

    // 3. Rewind to the start. (the boss log runs backwards: the axes jump back out of it, fast)
    rewind(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), gt = lerp(FREEZE, 0.2, Math.pow(clamp(lt / (D0 - 0.1)), 0.7)); G.focus(V(0, 2, 2), 14);
      aim(cam, V(lerp(3.5, -2.5, k), lerp(4.0, 5.5, k), lerp(11, 12.5, k)), V(0, 2.3, 1.5), 50);
      const T = thrower(tilly, RB, gt); showRun(RB, gt, { from: T.from }); endFx(); crowd(lt, watchO);
      rewind(Math.sin(clamp(lt / D0) * Math.PI) * 0.9 + 0.1, lt); kit.draw((g) => { g.fillStyle = "rgba(29,20,48,.7)"; g.beginPath(); g.roundRect(W / 2 - 300, 130, 600, 140, 70); g.fill(); }); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, 200, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.62 });
    },

    // 4-5. Axe Spin. Throw axes into a spinning log. / The lumberjack fair. Five logs. Top score wins. (down from over the
    // forest onto the fair, the empty log turning on the stage)
    fair(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)); G.focus(V(0, 1, 2), 18);
      const far = V(-22, 26, 34), near = V(2.6, 4.4, 15.5); aim(cam, far.clone().lerp(near, ease(clamp(lt / (D0 * 0.8)))), V(0, 0, -4).lerp(V(-0.2, 3.9, 0), ease(clamp(lt / (D0 * 0.8)))), lerp(46, 44, k));
      G.logN.visible = true; G.spinner.rotation.z = -lt * 1.2; crowd(lt, (l, i) => (i % 3 ? watchO(l, i) : cheerO(l, i)));
      P(magnus, { pos: V(1.2, 0, THROW_Z + 0.6), ...facing(V(1.2, 0, THROW_Z + 0.6), V(-1, 1, THROW_Z)), expr: "smug", armA: [0.3, 0.3], armB: [0.3, 0.3] });
      P(tilly, { pos: V(-1.2, 0, THROW_Z + 0.9), ...facing(V(-1.2, 0, THROW_Z + 0.9), V(1, 1, THROW_Z)), expr: "smile", armA: [0.3, 0.3], armB: [0.3, 0.3] });
      endFx();
      const w0 = wordAt(sh, "s1", /^axe/i, 0.05), w1 = w0 + 0.45, out = clamp((D0 * 0.5 - lt) / 0.3);
      kit.draw((g) => { kit.ink(g, "AXE SPIN", W / 2, H * 0.17, 170 * (0.7 + 0.3 * eo((lt - w0) * 3)), "#ffb547", -0.05, clamp((lt - w0) * 5) * out);
        kit.ink(g, "THE LUMBERJACK FAIR", W / 2, H * 0.245, 80 * (0.7 + 0.3 * eo((lt - w1) * 3)), "#ffe36e", -0.05, clamp((lt - w1) * 5) * out); });
      return R0({ capY: H * 0.78 });
    },

    // 6. Magnus. Royal axes. Never misses. (at the line, a glowing Royal axe in each hand)
    magnus(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), p = V(0.1, 0, THROW_Z + 0.5); G.focus(p, 8);
      aim(cam, p.clone().add(V(lerp(1.2, 0.9, k), lerp(1.35, 1.45, k), lerp(4.8, 4.2, k))), p.clone().add(V(0, 1.3, 0)), 40);
      G.logN.visible = true; G.spinner.rotation.z = -lt * 1.2;
      const ro = wordAt(sh, "s3", /^royal/i, 0.3), nv = wordAt(sh, "s3", /^never/i, 0.7);
      const o = { pos: p, dir: -1, expr: lt > nv ? "smug" : "grin", armA: lt > ro ? [2.5 + Math.sin(lt * 6) * 0.06, 0.5] : [0.9, 1.3], armB: lt > ro ? [2.4 + Math.sin(lt * 6 + 1) * 0.06, 0.5] : [0.9, 1.3] };
      P(magnusHi, o); holdAxe(magnusHi, o, -1, "royal", 0.45); holdAxe(magnusHi, o, 1, "royal", 0.45); crowd(lt, watchO); endFx();
      kit.sparkle(head(magnusHi).add(V(0, 0.3, 0)), lt, sm(ro - 0.1, ro + 0.3, lt), 260);
      kit.draw((g) => { kit.ink(g, "ROYAL AXES", W / 2, H * 0.11, 100 * (0.7 + 0.3 * eo((lt - ro) * 3)), "#ffe36e", -0.05, clamp((lt - ro) * 5));
        kit.ink(g, "NEVER MISSES", W / 2, H * 0.185, 92 * (0.7 + 0.3 * eo((lt - nv) * 3)), "#ffffff", -0.05, clamp((lt - nv) * 5)); });
      return R0({ post: dofTo(head(magnusHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 7. Tilly. Ten years old. The free axes. (small, at the line, the plain Woodsman axe nearly as big as she is)
    tilly(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), p = V(-0.2, 0, THROW_Z + 0.5); G.focus(p, 8);
      aim(cam, p.clone().add(V(lerp(-0.9, -0.7, k), lerp(1.05, 1.1, k), lerp(3.7, 3.2, k))), p.clone().add(V(0.05, 0.95, 0)), 40);
      G.logN.visible = true; G.spinner.rotation.z = -lt * 1.2;
      const te = wordAt(sh, "s4", /^ten/i, 0.3), fr = wordAt(sh, "s4", /^free/i, 0.75);
      const o = { pos: p, dir: 1, expr: lt > fr ? "determined" : "smile", armA: lt > te && lt < te + 0.9 ? [2.6, 0.3] : [0.35, 0.3], armB: [0.95, 1.35] };
      P(tillyHi, o); holdAxe(tillyHi, o, 1, "woodsman"); crowd(lt, watchO); endFx();
      kit.draw((g) => { kit.ink(g, "AGE 10", W / 2, H * 0.11, 110 * (0.7 + 0.3 * eo((lt - te) * 3)), "#7dffb0", -0.05, clamp((lt - te) * 5));
        kit.ink(g, "WOODSMAN · FREE", W / 2, H * 0.185, 88 * (0.7 + 0.3 * eo((lt - fr) * 3)), "#ffffff", -0.05, clamp((lt - fr) * 5)); });
      return R0({ post: dofTo(head(tillyHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 8. Tap to throw. Clear the log, and it's the next stage. (Magnus, stage 1: five quick axes; the log breaks apart)
    clear(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), gt = lt; G.focus(V(0, 1.6, 2.5), 9); gameCam(cam, k, { lx: 0.1 });
      const nx = R1.clearAt + 1.2 <= gt, run = nx ? R2 : R1, g2 = nx ? gt - R1.clearAt - 1.2 : gt;
      const T = thrower(magnus, run, g2, { skin: "royal", expr: "grin", pos: V(-0.3, 0, THROW_Z + 0.25) }); const s = showRun(run, g2, { from: T.from, skin: "royal" }); endFx();
      if (nx) banner("STAGE 2", "#ffd9a0", g2, H * 0.27, 120, 1.2);
      crowd(lt, (l, i) => (s.cleared >= 0 || nx ? cheerO(l, i) : watchO(l, i))); hud(s, { skin: "royal" });
      const tp = wordAt(sh, "s5", /^tap/i, 0.05); label(T.from.clone().add(V(0, 0.4, 0)), "TAP!", (lt - tp) / 0.4 * clamp((tp + 1.4 - lt) / 0.3), "#ffffff", 88, -160, 0);
      clearPop(R1, gt, 104);
      return R0({ capY: H * 0.8 });
    },

    // 9. Magnus went first. Forty-nine points. (the board; Magnus flexing beside it, the crowd cheering)
    board1(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), b = G.board.position.clone(); G.focus(b, 10);
      const fi = wordAt(sh, "s6", /^forty/i, 0.6), n = Math.round(49 * sm(0.2, fi + 0.3, lt));
      G.board.userData.set(rows("", String(n)), { title: "AXE SPIN", hi: 1, k: 1, sub: "MAGNUS: STAGE 5 CLEAR" });
      const n0 = V(Math.sin(G.board.rotation.y), 0, Math.cos(G.board.rotation.y)); aim(cam, b.clone().addScaledVector(n0, lerp(10.2, 9.4, k)).add(V(0.4, lerp(2.6, 2.7, k), 0)), b.clone().add(V(0.3, 2.6, 0)), 50);
      const mp = b.clone().addScaledVector(n0, 2.2).add(V(1.0, 0, 0)), o = { pos: mp, ...facing(mp, b.clone().add(V(0, 3, 0))), back: false, expr: "laugh", armA: [2.5 + Math.sin(lt * 5) * 0.1, 1.2], armB: [2.5 + Math.sin(lt * 5 + 1) * 0.1, 1.2] };
      P(magnus, o); G.logN.visible = true; crowd(lt, cheerO); endFx();
      if (lt > fi - 0.1) label(b.clone().add(V(0, 5.9, 0)), "49 POINTS", (lt - fi) / 0.4, "#ffe36e", 110);
      return R0({ capY: H * 0.91 });
    },

    // 10. Tilly's turn. Stage three. Faster... and it spun backwards! (stage 3: the log stops dead and turns the other way)
    spin(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), gt = lt; G.focus(V(0, 1.6, 2.5), 9); gameCam(cam, k, { dx: 0.3, dz: -0.4 });
      const wb = wordAt(sh, "s7", /^backwards/i, 0.8), fa = wordAt(sh, "s7", /^faster/i, 0.5), st = wordAt(sh, "s7", /^stage/i, 0.3);
      const T = thrower(tilly, R3, gt, { expr: lt > wb ? "shock" : "determined" }); const s = showRun(R3, gt, { from: T.from }); endFx(); crowd(lt, watchO, [6]);
      const mp = V(4.2, 0, 6.6); P(magnus, { pos: mp, ...facing(mp, LOG), expr: "smug", armA: [0.6, 1.6], armB: [0.6, 1.6] });
      hud(s, { stage: lt > st - 0.1 });
      if (lt > fa - 0.1) label(LOG.clone().add(V(-LR - 0.1, LR + 0.2, 0)), "FASTER", (lt - fa) / 0.4 * clamp((wb - 0.15 - lt) / 0.15), "#ffb547", 80);
      if (lt > wb - 0.15) { kit.draw((g) => kit.ink(g, "BACKWARDS!", W / 2, H * 0.6, 110, "#ff5d5d", -0.04, clamp((lt - wb) / 0.25))); kit.draw((g) => { const [x, y] = kit.toScreen(LOG), r = 260, a = clamp((lt - wb) * 3); g.save(); g.globalAlpha = a * 0.9; g.lineCap = "round"; for (const [w, c] of [[26, "#1d1430"], [12, "#ff5d5d"]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, -0.4 - lt * 2, -2.2 - lt * 2, true); g.stroke(); } g.restore(); }); }
      return R0({ capY: H * 0.8 });
    },

    // 11. So she held for focus. The log slows, while the meter drains. (the blue wash and ring, the meter going down; she lets go)
    focus(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), gt = Dspin + lt; G.focus(V(0, 1.6, 2.5), 9); gameCam(cam, k, { dx: -0.4, dz: -0.6, fov: 40 });
      const T = thrower(tilly, R3, gt, { expr: "determined" }); const s = showRun(R3, gt, { from: T.from }); endFx(); crowd(lt, watchO);
      hud(s, { meterH: 520, meterY: H * 0.64 });
      const he = wordAt(sh, "s8", /^held/i, 0.2), sl = wordAt(sh, "s8", /^slows/i, 0.5), dr = wordAt(sh, "s8", /^drains/i, 0.8), rel = R3.evs[1].rel - Dspin;
      if (lt > he) kit.draw((g) => kit.ink(g, "HOLD", W * 0.22, H * 0.58, 96, "#7cf2ff", -0.04, clamp((lt - he) / 0.25) * clamp((rel - lt) / 0.15)));
      if (lt > sl - 0.1) label(LOG.clone().add(V(0, LR + 0.55, 0)), "SLOW...", (lt - sl) / 0.4 * clamp((rel - 0.05 - lt) / 0.15), "#7cf2ff", 96);
      if (lt > dr - 0.1) kit.draw((g) => kit.ink(g, "DRAINS ▼", W - 230, H * 0.64 - 600, 60, "#7cf2ff", -0.04, clamp((lt - dr) * 4)));
      if (lt > rel) banner("LET GO: THROW!", "#ffffff", lt - rel, H * 0.6, 84, 1.2);
      return R0({ capY: H * 0.8 });
    },

    // 12. Land right next to another axe? Close call. Bonus point. (close on the rim: one lands right beside another)
    close(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), gt = lt; G.focus(V(0, 2, 1), 7);
      const hp = HIT(); aim(cam, hp.clone().add(V(lerp(0.6, 0.4, k), lerp(0.04, 0.02, k), lerp(7.8, 7.0, k))), hp.clone().add(V(0, lerp(0.16, 0.24, k), 0)), 38);
      const T = thrower(tilly, R4, gt); const s = showRun(R4, gt, { from: T.from }); endFx();
      const e = R4.evs[0], nx = wordAt(sh, "s9", /^next/i, 0.3);
      // before it lands: a marker on the axe it'll land beside
      if (lt > nx - 0.1 && gt < e.hit) { const ph = -(0.6 + R4.rotAt(gt)); label(LOG.clone().add(V(Math.cos(ph) * (LR + 0.5), Math.sin(ph) * (LR + 0.5), 0.3)), "▼", (lt - nx) / 0.3, "#7cf2ff", 70, 0, -10); }
      closePops(R4, gt, { px: 96, dur: 1.6, y: H * 0.5 }); hud(s, { stage: false });
      const bp = wordAt(sh, "s9", /^bonus/i, 0.8); if (lt > bp - 0.1) banner("+1 BONUS", "#7cf2ff", lt - bp + 0.05, H * 0.22, 110, 2);
      return R0({ capY: H * 0.8 });
    },

    // 13. Close call. Times two. Times three! (two quick cuts: two more close calls)
    combo(lt, sh) {
      const cam = use(G), w = cbW.map((x) => x - 0.25), seg = lt < w[1] ? 0 : 1, l = lt - (seg ? w[seg] : 0), e = R4.evs[1 + seg], gt = e.hit + (lt - cbW[seg]) * 0.9;
      G.focus(V(0, 2, 1), 8); const hp = HIT();
      const cps = [[1.1, 0.1, 7.2], [-1.1, 0.16, 6.8], [0.4, 0.04, 6.4]][seg]; aim(cam, hp.clone().add(V(...cps)), hp.clone().add(V(0, 0.26, 0)), 38); const wk = whip(cam, seg ? l : 1, seg % 2 ? -1 : 1); whipDraw(wk);
      const T = thrower(tilly, R4, gt, { expr: "grin" }); const s = showRun(R4, gt, { from: T.from }); endFx();
      closePops(R4, gt, { px: 92, dur: 1.0, y: H * 0.5 }); hud(s, { stage: false, left: false });
      banner("x2!", "#7cf2ff", lt - cbW[0] + 0.08, H * 0.13, 210, cbW[1] - cbW[0] + 0.02); banner("x3!", "#7cf2ff", lt - cbW[1] + 0.08, H * 0.13, 210, 9);
      return R0({ capY: H * 0.8 });
    },

    // 14. Stage five. Boss log. Faster, with three axes already in it. (the purple log, the skull, three axes in it)
    boss(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), gt = lt; G.focus(V(0, 2, 2), 10);
      aim(cam, V(lerp(-0.6, 0.6, k), lerp(2.2, 2.0, k), lerp(9.5, 8.2, k)), V(0, lerp(2.7, 2.5, k), 0), 44); const wk = whip(cam, lt, -1); whipDraw(wk);
      const T = thrower(tilly, RB, gt, { expr: "worried" }); const s = showRun(RB, gt, { from: T.from }); endFx(); crowd(lt, watchO);
      hud(s, { stage: false }); const bl = wordAt(sh, "s11", /^boss/i, 0.3), th = wordAt(sh, "s11", /^three/i, 0.7), fa = wordAt(sh, "s11", /^faster/i, 0.5);
      banner("Boss log!", "#ff8ad8", lt - bl + 0.05, H * 0.27, 130, 1.6);
      if (lt > th - 0.1) RB.o.pre.forEach((a, i) => label(rimPt(RB, gt, a, LR + 0.95), "1 2 3".split(" ")[i], (lt - th - i * 0.12) / 0.3, "#ffe36e", 104));
      if (lt > fa - 0.1) label(LOG.clone().add(V(0, LR + 1.0, 0)), "FASTER", (lt - fa) / 0.4 * clamp((th - 0.1 - lt) / 0.15 + 1), "#ffb547", 84);
      return R0({ capY: H * 0.82 });
    },

    // 15. Her focus ran dry... so she sliced an apple. Focus, back! (the meter empties red; an axe through an apple; it jumps up)
    apple(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), gt = GA + lt; G.focus(V(0, 1.6, 2.5), 9);
      const e = RB.evs[2], sl = e.hit - GA, dr = wordAt(sh, "s12", /^dry/i, 0.3), bk = wordAt(sh, "s12", /^back/i, 0.85);
      if (lt < sl - 0.5) { const p = head(tilly); aim(cam, V(THR.x - 1.3, 1.1, THR.z - 1.5), V(THR.x, 0.75, THR.z), 44); }
      else gameCam(cam, k, { dx: 0.2, dz: -0.5 });
      const T = thrower(tilly, RB, gt, { expr: lt < sl ? "worried" : "grin", extra: lt < sl - 0.5 ? { sweat: 1, armB: [1.6, 0.6] } : {} }); const s = showRun(RB, gt, { from: T.from }); endFx(); crowd(lt, watchO);
      if (lt < sl - 0.5) kit.sweat(head(tilly).add(V(0.3, 0.1, 0)), lt, 1);
      hud(s, { meterH: 520, meterY: H * 0.64 });
      if (lt > dr - 0.1 && lt < sl) kit.draw((g) => kit.ink(g, "EMPTY!", W - 200, H * 0.64 - 600, 64, "#ff6b6b", -0.04, clamp((lt - dr) * 4)));
      if (lt > sl) { pop(HIT().add(V(0, -0.5, 0.3)), "+FOCUS", lt - sl, "#7cf2ff", 96, 1.8); }
      return R0({ capY: H * 0.8 });
    },

    // 16. One axe left. She needs seven points. (the board: Tilly 43, Magnus 49; Tilly looking up at it)
    need(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), b = G.board.position.clone(), gt = GN + lt; G.focus(b.clone().lerp(V(0, 0, 3), 0.5), 12);
      G.board.userData.set(rows("43", "49"), { title: "BOSS LOG", hi: 0, sub: "TILLY: 1 AXE LEFT" });
      const n0 = V(Math.sin(G.board.rotation.y), 0, Math.cos(G.board.rotation.y)); aim(cam, b.clone().addScaledVector(n0, lerp(9.4, 8.8, k)).add(V(1.6, lerp(1.6, 1.8, k), 0)), b.clone().add(V(0.6, 2.05, 0)), 50);
      showRun(RB, gt); endFx();
      const tp = b.clone().addScaledVector(n0, 2.3).add(V(1.3, 0, 0.2)); P(tilly, { pos: tp, ...facing(tp, b.clone().add(V(0, 3, 0))), expr: "determined", armA: [0.3, 0.3], armB: [0.95, 1.35] }); holdAxe(tilly, { pos: tp, ...facing(tp, b.clone().add(V(0, 3, 0))), armB: [0.95, 1.35] }, 1, "woodsman");
      crowd(lt, watchO);
      const ne = wordAt(sh, "s13", /^seven/i, 0.6), on = wordAt(sh, "s13", /^axe/i, 0.2); 
      banner("NEEDS +7", "#ffe36e", lt - ne + 0.05, H * 0.08, 130, 9);
      return R0({ capY: H * 0.88 });
    },

    // 17. She skipped the big gap... and aimed for the tiny one. (the log face-on, turning slowly under FOCUS: the big gap
    // with the gold apple, then the tiny gap between two axes)
    aim(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), gt = GAIM + lt * AIMR; G.focus(V(0, 2, 1), 8);
      aim(cam, V(lerp(0.4, 0.1, k), lerp(2.3, 2.5, k), lerp(8.2, 7.4, k)), V(0, 2.75, 0), 44);
      const T = thrower(tilly, RB, gt); const s = showRun(RB, gt, { from: T.from }); endFx();
      hud(s, { stage: false });
      const bg = wordAt(sh, "s14", /^big/i, 0.3), ti = wordAt(sh, "s14", /^tiny/i, 0.75);
      const bk = clamp((lt - bg) * 3) * clamp((ti - 0.25 - lt) / 0.3 + 1); rimArc(RB, gt, A[2] + 0.12, A[3] - 0.12, "#7dffb0", bk); if (bk > 0) label(rimPt(RB, gt, BIGG, LR + 0.95), "BIG GAP", bk, "#7dffb0", 92);
      if (bk > 0 && lt > bg + 0.4) { const bx = clamp((lt - bg - 0.4) * 4) * clamp((ti - 0.25 - lt) / 0.2 + 1); kit.draw((g) => { const [x, y] = kit.toScreen(rimPt(RB, gt, BIGG, LR + 0.95)); kit.ink(g, "✗", x + 150, y, 110, "#ff5d5d", 0, bx); }); }
      const tk = clamp((lt - ti) * 3); rimArc(RB, gt, A[5] + 0.03, A[6] - 0.03, "#7cf2ff", tk); if (tk > 0) label(rimPt(RB, gt, TINY, LR + 0.95), "TINY ONE", tk, "#7cf2ff", 96);
      return R0({ capY: H * 0.86 });
    },

    // 18. Hold... hold... let go! (slow motion: her face; FOCUS holding the log nearly still; the throw)
    slowmo(lt, sh) {
      const cam = use(G), D0 = sh.dur, gt = GAIM + Daim * AIMR + lt * SLOR, go = wordAt(sh, "s15", /^let/i, 0.8), h1 = wordAt(sh, "s15", /^hold/i, 0.1); G.focus(V(0, 1.5, 3), 8);
      const hd = THR.clone().add(V(0, 0.75, 0)), cut = go - 0.45;
      if (lt < cut) { const k = ease(clamp(lt / cut)); aim(cam, hd.clone().add(V(lerp(0.75, 0.55, k), lerp(0.25, 0.2, k), lerp(-1.9, -1.45, k))), hd.clone().add(V(0, 0.08, 0)), 40); }
      else { const l = lt - cut, k = ease(clamp(l / (D0 - cut))); gameCam(cam, k, { dz: -0.8 }); }
      const T = thrower(tilly, RB, gt, { expr: lt < go ? "determined" : "grin", extra: lt < cut ? { armB: [1.6, 0.6] } : {} }); const s = showRun(RB, gt, { from: T.from }); endFx(); crowd(lt, watchO);
      hud(s, { stage: false, left: false });
      const ws = [h1, wordAt(sh, "s15", /^hold/i, 0.35)]; const sl = sh.lines[0].words.filter((w) => /^hold/i.test(w.w)); if (sl[1]) ws[1] = sl[1].t - sh.t0;
      kit.draw((g) => { ws.forEach((w, i) => { const a = clamp((lt - w) * 4) * clamp((cut + 0.1 - lt) / 0.15); kit.ink(g, "HOLD...", W / 2, H * (0.2 + i * 0.08), 110, "#7cf2ff", -0.04, a); }); });
      banner("LET GO!", "#ffffff", lt - go + 0.05, H * 0.07, 150, 1.4);
      return R0({ post: lt < cut ? dofTo(hd, 0.0008, 0.008) : {}, capY: H * 0.84, fx: { vignette: 0.32 } });
    },

    // 19. (no words: played in the lead of the tally shot) it lands in the tiny gap: CLOSE CALL x4, and the boss log bursts)
    hit(lt, sh) {
      const cam = use(G), D0 = sh.dur, gt = Ghit - 0.06 + lt * 0.45; G.focus(V(0, 2, 1), 10);
      const hp = HIT(); aim(cam, hp.clone().add(V(0.9, -0.1, 4.2)).lerp(V(0.6, 2.4, 8.6), ease(clamp((lt - 0.3) / (D0 - 0.3)))), hp.clone().add(V(0, 0.6, 0)).lerp(LOG, ease(clamp((lt - 0.3) / (D0 - 0.3)))), 50); shake(cam, 0.05 * clamp(1 - lt * 2), lt);
      const T = thrower(tilly, RB, gt, { expr: "grin" }); const s = showRun(RB, gt, { from: T.from, chunkRate: 1 }); endFx();
      flash(0.5 * (1 - lt / 0.2), "#bff8ff"); closePops(RB, gt, { px: 120, dur: 2.5 }); hud(s, { stage: false, left: false, meter: false });
      return R0({ capY: H * 0.84 });
    },

    // 20. Stick, one. Close call, one. Boss clear, five! (the chunks coming down, Tilly with her arms up; the score counts up)
    tally(lt, sh) {
      const ld = sh.lead; if (lt < ld) return SH.hit(lt, { ...sh, dur: ld });   // (the hit itself: no words, just the game's CLOSE CALL)
      const cam = use(G), D0 = sh.dur, k = ease(clamp((lt - ld) / (D0 - ld))), gt = Ghit - 0.06 + ld * 0.45 + (lt - ld) * 0.3; G.focus(V(0, 1.5, 3), 10);
      aim(cam, V(lerp(1.9, 1.6, k), lerp(1.35, 1.45, k), THROW_Z - lerp(3.3, 2.9, k)), V(-0.45, 1.25, THROW_Z + 0.25), 50);
      const T = thrower(tilly, RB, gt, { expr: "laugh", extra: { armA: [2.0 + Math.sin(lt * 9) * 0.15, 0.3], armB: [2.0 + Math.sin(lt * 8) * 0.15, 0.3], bounce: Math.abs(Math.sin(lt * 7)) * 0.08 } }); showRun(RB, gt, { from: T.from }); endFx(); crowd(lt, cheerO);
      const ws = [/^stick/i, /^close/i, /^boss/i].map((re, i) => wordAt(sh, "s17", re, 0.1 + i * 0.3)), pts = [["+1", "STICK", 44], ["+1", "CLOSE CALL", 45], ["+5", "BOSS CLEAR", 50]];
      let n = 43, pulse = 0; pts.forEach(([p, t, v], i) => { if (lt > ws[i]) { n = v; pulse = Math.max(pulse, Math.exp(-(lt - ws[i]) * 8)); } });
      if (lt > ws[2] - 0.1) kit.confetti(lt - ws[2] + 0.1, clamp((lt - ws[2]) * 3));
      counter(n, 1, H * 0.25, n === 50 ? "#ffe36e" : "#ffffff", pulse);
      kit.draw((g) => pts.forEach(([p, t], i) => { const a = clamp((lt - ws[i]) * 4); if (a <= 0) return; kit.ink(g, `${p} ${t}`, W / 2, H * 0.36 + i * 92, 74, i === 2 ? "#ffe36e" : "#7cf2ff", -0.03, a); }));
      return R0({ capY: H * 0.84 });
    },

    // 21. Fifty to forty-nine. Tilly wins! (the board: Tilly on top; confetti; the crowd)
    win(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), b = G.board.position.clone(); G.focus(b.clone().lerp(V(0, 0, 3), 0.5), 12);
      const wi = wordAt(sh, "s18", /^wins/i, 0.8); G.board.userData.set(rows("50", "49"), { title: "WINNER!", hi: 0, flash: Math.sin(lt * 12) > 0 ? 1 : 0 });
      const n0 = V(Math.sin(G.board.rotation.y), 0, Math.cos(G.board.rotation.y)); aim(cam, b.clone().addScaledVector(n0, lerp(9.6, 9.0, k)).add(V(1.6, lerp(1.6, 1.8, k), 0)), b.clone().add(V(0.8, 2.0, 0)), 50);
      G.logN.visible = false; G.logB.visible = false; endFx();
      const tp = b.clone().addScaledVector(n0, 2.3).add(V(1.3, 0, 0.2)), fc = facing(tp, cam.position.clone()); P(tilly, { pos: tp, dir: -fc.dir, expr: "laugh", bounce: Math.abs(Math.sin(lt * 8)) * 0.12, armA: [2.0 + Math.sin(lt * 9) * 0.15, 0.3], armB: [2.0 + Math.sin(lt * 8) * 0.15, 0.3] });
      const mp = tp.clone().add(V(-1.0, 0, 0.3)); P(magnus, { pos: mp, ...facing(mp, tp), expr: "shock", armA: [0.3, 0.4], armB: [0.3, 0.4] });
      crowd(lt, cheerO); if (lt > wi - 0.3) kit.confetti(lt - wi + 0.3, clamp((lt - wi + 0.4) * 3));
      return R0({ capY: H * 0.88 });
    },

    // 22. Magnus is now taking lessons. From a ten-year-old. (on a hay bale with a notepad; Tilly with a pointer)
    lessons(lt, sh) {
      const cam = use(G), D0 = sh.dur, k = ease(clamp(lt / D0)), mp = V(-1.5, 0, THROW_Z + 0.6), tp = V(-0.1, 0, THROW_Z + 0.4); G.focus(mp, 8);
      aim(cam, mp.clone().lerp(tp, 0.5).add(V(lerp(0.4, 0.3, k), lerp(1.2, 1.25, k), lerp(6.0, 5.4, k))), mp.clone().lerp(tp, 0.5).add(V(-0.1, 0.9, 0)), 44);
      G.logN.visible = true; G.spinner.rotation.z = -lt * 1.2;
      const tn = wordAt(sh, "s19", /^ten/i, 0.6);
      P(magnusHi, { pos: mp, dir: 1, expr: "worried", props: { A: "note" }, armA: [1.1, 1.6], armB: [0.9, 1.7], sweat: 1 });
      P(tillyHi, { pos: tp, dir: -1, expr: lt > tn ? "smug" : "happy", props: { B: "pointer" }, pointRot: 0.5 + Math.sin(lt * 4) * 0.1, armA: [0.3, 0.3], armB: [2.0, 0.3] });
      kit.sweat(head(magnusHi).add(V(-0.35, -0.55, 0)), lt, 1); endFx(); crowd(lt, (l, i) => ({ ...watchO(l, i), expr: "happy" }));
      label(head(tillyHi).add(V(0, 0.7, 0)), "LESSON 1", (lt - 0.3) / 0.5, "#ffe36e", 80);
      return R0({ post: dofTo(head(magnusHi), 0.0007, 0.006), capY: H * 0.84 });
    },
  };
  // the game's sounds in the film: every throw, stick, close call, apple and break, at film time (for score.js)
  const GMAP = { hook: [RB, (lt, sh) => { const fz = sh.L("h2") - 0.12; return lt < fz ? lerp(FREEZE - fz * 0.3, FREEZE, lt / fz) : null; }], clear: [R1, (lt) => lt], spin: [R3, (lt) => lt], focus: [R3, (lt) => Dspin + lt],
    close: [R4, (lt) => lt], combo: [R4, (lt) => { const w = cbW.map((x) => x - 0.25), seg = lt < w[1] ? 0 : 1; return R4.evs[1 + seg].hit + (lt - cbW[seg]) * 0.9; }],
    boss: [RB, (lt) => lt], apple: [RB, (lt) => GA + lt], aim: [RB, (lt) => GAIM + lt * AIMR], slowmo: [RB, (lt) => GAIM + Daim * AIMR + lt * SLOR], tally: [RB, (lt, sh) => lt < sh.lead ? Ghit - 0.06 + lt * 0.45 : Ghit - 0.06 + sh.lead * 0.45 + (lt - sh.lead) * 0.3] };
  tl.axeEvents = []; for (const [id, [run, f]] of Object.entries(GMAP)) { const sh = S(id); if (!sh) continue; let prev = null;
    for (let lt = 0; lt < sh.dur; lt += 1 / 120) { const g = f(lt, sh); if (g == null) { prev = null; continue; } if (prev != null && g > prev) { const t = sh.t0 + lt, slow = (g - prev) * 120;
        for (const e of run.evs) { if (prev < e.rel && g >= e.rel) tl.axeEvents.push({ t, k: "throw", slow, shot: id }); if (prev < e.hit && g >= e.hit) tl.axeEvents.push({ t, k: "stick", close: e.close, closeN: e.closeN, apple: e.nApples > 0, slow, shot: id }); }
        if (prev < run.clearAt && g >= run.clearAt) tl.axeEvents.push({ t, k: "clear", boss: run.boss, slow, shot: id }); } prev = g; } }
  const XF = { fair: 0.3 };
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { hideAll(); G.chips.clear(); G.glints.clear(); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "HOLD. AIM. CLOSE CALL!", chips: [["AXE SPIN", "#ffb547"]], tFree: a.t + 0.05, genres: [wt(a, /^axe/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
