// MATCH POINT. Spin Rally at the Spin Rally Open: the cup final, Ruby (eight, the free Classic Red paddle) against Kenji
// (The Legend, the game's fifth and last rival, the one who smashes the most). Cold open on match point, ball in the
// air over the net, Kenji lunging; it freezes and rewinds. The hall; Kenji; Ruby. The paddle follows your mouse, swing
// forward to hit harder. Four rivals beaten (the Rookie, the Club Champ, the Wall, the Spin Doctor). The final: first to
// seven, win by two. Kenji smashes every high ball: five-one. So Ruby uses spin: swing up for topspin (the ball dips,
// an orange trail, as the game draws it), down for backspin (it floats and slows after the bounce: a blue trail). Spin
// is hard to return: into the net. Three-five, five-all, six-all. Seven-six: cup winner? Nope, win by two. Match
// point: Kenji waits for a high ball to smash; Ruby chops it short instead, and in slow motion it bounces once, twice:
// DOUBLE BOUNCE. Eight-six, CUP WINNER. Kenji drops his paddle; it bounces twice too.
// Every rally is built from the characters' own paddles: the ball flies in parabolas between hit points and bounces,
// each with its apex height (rally()), so it always meets the drawn paddle wherever the camera is.
import * as THREE from "three";
import { createSpinArena, TOP, TLEN, TWID, NETH, BALLR } from "../../sets/spinarena.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const tmap = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1] + (t - ks[0][0]) * ((ks[1][1] - ks[0][1]) / (ks[1][0] - ks[0][0])); for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } const n = ks.length - 1; return ks[n][1] + (t - ks[n][0]) * ((ks[n][1] - ks[n - 1][1]) / (ks[n][0] - ks[n - 1][0])); };

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const RUBYS = { ...BIG, h: 0.98, headR: 0.29, bw: 0.42, bh: 0.36, top: "#ff7a2e", bottom: "#2a3a5a", split: 0.34, pattern: "tee", patC: "#ffffff", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "headband", hatC: "#3dd6ff", band: "#ffffff", hair: "ponytail", hairC: "#7a3a1a", tieC: "#3dd6ff", freckles: true, brows: "#4a2416" };
const KENJIS = { ...BIG, h: 1.36, headR: 0.3, bw: 0.56, bh: 0.56, top: "#ff4a5a", bottom: "#1d1b2a", split: 0.3, pattern: "chevron", patC: "#ffd23f", shirt: "#f2f0ea", belt: "#1a1020",
  hat: "headband", hatC: "#1d1b2a", band: "#ffd23f", hair: "spiky", hairC: "#1a1a22", brows: "#141018" };
// the four rivals before him (spin-rally.js RIVALS: name, title, colour)
const RIVS = [["BENNY", "THE ROOKIE", "#3dd6ff", "bangs", "#5a3a22"], ["MEI", "CLUB CHAMP", "#5fe08a", "bun", "#1a1a2a"], ["DIEGO", "THE WALL", "#ffd23f", "curly", "#2a2222"], ["ANYA", "SPIN DOCTOR", "#c47cff", "ponytail", "#c8a050"]];
const RIV = (i) => ({ ...BIG, h: [1.12, 1.18, 1.3, 1.2][i], headR: 0.28, bw: [0.46, 0.46, 0.6, 0.46][i], bh: [0.46, 0.5, 0.56, 0.5][i], top: RIVS[i][2], bottom: "#2a3a5a", split: 0.3, pattern: ["tee", "stripes", "hoodie", "tee"][i], patC: "#ffffff",
  shirt: "#f2f0ea", belt: "#2a2020", hat: "none", hair: RIVS[i][3], hairC: RIVS[i][4], brows: "#2a2222" });
const FOLK = (i) => ({ ...BIG, h: 1.12 + (i % 3) * 0.07, headR: 0.27, bw: 0.48, bh: 0.5, top: ["#ff4d6d", "#3ec5ff", "#ffd23f", "#2fd06a", "#a05aff", "#ff8a3a"][i % 6], bottom: ["#2a3a5a", "#3a3a4a", "#5a4a3a"][i % 3], split: 0.3,
  pattern: ["tee", "hoodie", "stripes", "tee", "plaid", "hoodie"][i % 6], patC: "#f4f0e6", shirt: "#f2f0ea", belt: "#2a2020", hat: ["cap", "none", "none", "headband", "none", "cap"][i % 6], hatC: ["#3a6ab8", "#000", "#000", "#ffd23f", "#000", "#c8323a"][i % 6], band: "#8a2a2e",
  hair: ["tuft", "bangs", "curly", "sides", "ponytail", "spiky"][i % 6], hairC: ["#2a2222", "#5a3a22", "#1a1a2a", "#c8a050", "#6a3a22", "#2a2222"][i % 6], brows: "#2a2222" });

// the score, point by point (0 = Ruby, 1 = Kenji): 1-5, 3-5, 5-5, 6-6, 7-6, 8-6. The server follows the game's rule
// (spin-rally.js point(): the serve switches every two points, and every point from six-all); Ruby serves first.
const POINTS = [1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0];
const scoreAfter = (n) => { const s = [0, 0]; let server = 0, serves = 0; for (let i = 0; i < n; i++) { s[POINTS[i]]++; if (++serves >= 2 || (s[0] >= 6 && s[1] >= 6)) { serves = 0; server = 1 - server; } } return { a: s[0], b: s[1], server }; };
const AT = { "1-5": 6, "3-5": 8, "5-5": 10, "5-6": 11, "6-6": 12, "7-6": 13, "8-6": 14 };

export async function makeShots(renderer, tl) {
  const G = createSpinArena();
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, ...o });
  const ruby = mk(RUBYS, { res: 1.6, wm: 1.9 }), rubyHi = mk(RUBYS, { res: 3.0, wm: 1.9 }), kenji = mk(KENJIS, { res: 1.6, wm: 2.0 }), kenjiHi = mk(KENJIS, { res: 2.8, wm: 2.0 });
  const rivals = [0, 1, 2, 3].map((i) => mk(RIV(i), { res: 1.4, wm: 1.9 }));
  const folk = Array.from({ length: 8 }, (_, i) => mk(FOLK(i), { res: 1.0 }));

  // ------------------------------------------------------------------ the players and their swings
  // a stance: where the player stands (x, z) and a swing: the playing arm (armB [angle out from straight down, elbow
  // bend]) and the paddle's tip (paddleRot), keyed by the time from the moment the paddle meets the ball
  const RX = -1.45, KX = 1.68;
  const SW = {
    drive: [[-0.32, [0.8, 0.75], 0.0], [0, [1.45, 0.15], 0.6], [0.26, [2.35, 0.1], 1.3]],
    top: [[-0.32, [0.5, 0.35], 1.05], [0, [1.25, 0.2], 0.45], [0.26, [2.75, 0.05], 0.0]],
    back: [[-0.32, [2.5, 0.15], -0.3], [0, [1.45, 0.25], 0.95], [0.26, [0.7, 0.45], 1.45]],
    smash: [[-0.36, [2.95, 0.2], -0.55], [0, [2.05, 0.1], 0.75], [0.26, [0.75, 0.25], 1.55]],
    block: [[-0.25, [1.3, 0.3], 0.3], [0, [1.5, 0.2], 0.55], [0.2, [1.6, 0.2], 0.65]],
  };
  const READY = [[1.2, 0.35], 0.35];
  const lerpA = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  // the swing pose at phase ph (seconds from contact); outside the swing it eases back to the ready pose
  const swingPose = (kind, ph) => { const K = SW[kind] || SW.drive, f = K[0], l = K[K.length - 1];
    if (ph <= f[0]) { const k = sm(f[0] - 0.22, f[0], ph); return { armB: lerpA(READY[0], f[1], k), rot: lerp(READY[1], f[2], k) }; }
    if (ph >= l[0]) { const k = sm(l[0] + 0.05, l[0] + 0.4, ph); return { armB: lerpA(l[1], READY[0], k), rot: lerp(l[2], READY[1], k) }; }
    for (let i = 1; i < K.length; i++) if (ph <= K[i][0]) { const a = K[i - 1], b = K[i], k = sm(a[0], b[0], ph); return { armB: lerpA(a[1], b[1], k), rot: lerp(a[2], b[2], k) }; } };
  // the card's right-hand direction for this camera (the drawn people turn to face it)
  const rightOf = (pos, cam) => { const ry = Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z); return V(Math.cos(ry), 0, -Math.sin(ry)); };
  // which way a player faces on screen: towards the net (o.dir overrides)
  const scr = (v, cam) => { cam.updateMatrixWorld(); const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  const dirOf = (pos, cam, pref = 1) => { const [ax] = scr(pos.clone().setY(0.6), cam), [bx] = scr(V(0, 0.6, pos.z), cam); return Math.abs(bx - ax) < 40 ? pref : bx > ax ? 1 : -1; };
  // a fixed side-on camera, for timing rallies before the shot's own camera is placed
  const refCam = new THREE.PerspectiveCamera(50, W / H, 0.05, 100); refCam.position.set(0, 0.8, 3.2); refCam.lookAt(0, 0.5, 0); refCam.updateMatrixWorld();
  // the paddle blade's centre in the world for a player standing at pos with this pose (paperfolk.js armPose + the
  // "paddle" prop: the blade 0.17 m out from the hand)
  const bladeAt = (c, pos, o, cam) => { const S = c.spec, hr = S.headR, bw = S.bw, bh = S.bh, legL = S.h - hr * 1.72 - bh, hipY = legL * (1 - (o.crouch || 0) * 0.35) + (o.bounce || 0);
    const shY = hipY - 0.02 + bh - bh * 0.18, shX = bw * 0.44, a = o.armB || [0.14, 0.12], Rr = o.reachB || 1, L1 = bh * 0.42 * Rr, L2 = bh * 0.4 * Rr;
    const ex = shX + Math.sin(a[0]) * L1, ey = shY - Math.cos(a[0]) * L1, hx = ex + Math.sin(a[0] + a[1]) * L2, hy = ey - Math.cos(a[0] + a[1]) * L2, r = o.paddleRot ?? 0.35;
    const px = hx + Math.sin(r) * 0.17, py = hy + Math.cos(r) * 0.17, rt = rightOf(pos, cam);
    return pos.clone().addScaledVector(rt, px * (o.dir || 1)).add(V(0, py, 0)); };
  const who = { R: ruby, K: kenji };

  // ------------------------------------------------------------------ rallies
  // steps: [{ hit: "R" | "K", kind, z, x?, spin, a }, { b: [x, z], a }, { p: [x, y, z], a }, ...]; a = the height of the
  // arc's top on the way to that step. Spin changes the drop like the game (gravity + spin * 420 of 1350: topspin
  // dives, backspin floats) and halves at each bounce (x 0.45). Arcs that start at a paddle are raised until they clear
  // the net. Times come out of the arcs; the first step is at t0.
  const GR = 5.4, gOf = (s) => GR * (1 + s * 0.31), BY = TOP + BALLR;
  const seg = (p0, p1, apex, g) => { const ya = Math.max(apex, p0.y + 0.004, p1.y + 0.004), tu = Math.sqrt(2 * (ya - p0.y) / g), td = Math.sqrt(2 * (ya - p1.y) / g), T = tu + td, vy = g * tu;
    return { T, p0, p1, at: (t) => V(lerp(p0.x, p1.x, t / T), p0.y + vy * t - 0.5 * g * t * t, lerp(p0.z, p1.z, t / T)) }; };
  const rally = (spec, cam, o = {}) => {
    const st = spec.steps, pts = [], hits = [];
    const baseOf = (s) => V(s.x ?? (s.hit === "R" ? RX : KX), s.y ?? 0, s.z ?? 0);
    st.forEach((s, i) => { if (s.hit) { const base = baseOf(s), sp = swingPose(s.kind, 0), c = (o.cast && o.cast[s.hit]) || who[s.hit], dir = dirOf(base, cam, s.hit === "R" ? 1 : -1);
        const pose = { armB: sp.armB, paddleRot: sp.rot, crouch: s.crouch ?? 0.12, dir, reachB: s.reach || 1 }; pts.push(bladeAt(c, base, pose, cam)); hits.push({ i, s, base, c }); }
      else if (s.b) pts.push(V(s.b[0], s.b[2] ?? BY, s.b[1])); else pts.push(V(...s.p)); });
    let spin = 0; const segs = [], times = [spec.t0 || 0], spins = [];
    for (let i = 1; i < st.length; i++) { if (st[i - 1].hit) spin = st[i - 1].spin || 0; if (st[i - 1].b) spin *= 0.45;
      let a = st[i].a ?? Math.max(pts[i - 1].y, pts[i].y) + 0.15, sg = seg(pts[i - 1], pts[i], a, gOf(spin));
      if (st[i - 1].hit && Math.sign(pts[i - 1].x) !== Math.sign(pts[i].x) && !st[i].net) for (let k = 0; k < 40; k++) { const f = (0 - pts[i - 1].x) / (pts[i].x - pts[i - 1].x), y = sg.at(f * sg.T).y; if (y > TOP + NETH + BALLR + 0.02) break; a += 0.02; sg = seg(pts[i - 1], pts[i], a, gOf(spin)); }
      segs.push(sg); spins.push(spin); times.push(times[i - 1] + sg.T); }
    const at = (t) => { if (t <= times[0]) return { p: pts[0].clone(), spin: 0, i: -1 }; for (let i = 0; i < segs.length; i++) if (t <= times[i + 1]) return { p: segs[i].at(t - times[i]), spin: spins[i], i };
      return { p: pts[pts.length - 1].clone(), spin: 0, i: segs.length, done: true }; };
    hits.forEach((h) => (h.t = times[h.i]));
    // a player's pose at rally time t: the nearest of their swings, else ready; standing where the next hit is
    const player = (w, t) => { const hs = hits.filter((h) => h.s.hit === w); if (!hs.length) return null;
      let base = hs[0].base.clone(); for (let j = 0; j < hs.length - 1; j++) { const a = hs[j], b = hs[j + 1]; if (t > a.t) base = a.base.clone().lerp(b.base, sm(a.t + 0.2, b.t - 0.25, t)); }
      let best = null; for (const h of hs) { const ph = t - h.t; if (ph > -0.6 && ph < 0.7 && (!best || Math.abs(ph) < Math.abs(t - best.t))) best = h; }
      const sp = best ? swingPose(best.s.kind, t - best.t) : { armB: READY[0], rot: READY[1] };
      const jump = best && best.s.kind === "smash" ? Math.max(0, Math.sin(clamp((t - best.t + 0.4) / 0.75) * Math.PI)) * 0.16 : 0;
      return { base, armB: sp.armB, paddleRot: sp.rot, crouch: best ? best.s.crouch ?? 0.12 : 0.12, jump, reachB: best ? best.s.reach || 1 : 1, hit: best }; };
    return { kinds: st.map((s) => (s.hit ? s.hit + ":" + s.kind : s.b ? "b" : s.net ? "net" : "p")), pts, segs, times, at, hits, player, end: times[times.length - 1], tHit: (n) => hits[n] && hits[n].t, tStep: (n) => times[n] };
  };
  // draw the rally at time t: the ball, its trail (spin-coloured), its players
  const TRC = (s) => (s > 0.25 ? new THREE.Color("#ff7a2e") : s < -0.25 ? new THREE.Color("#3dd6ff") : new THREE.Color("#ffffff"));
  const showBall = (R, t, o = {}) => { const b = R.at(t); if (globalThis.__mpDbg && globalThis.__mpDbg.on) globalThis.__mpDbg.log.push([globalThis.__mpDbg.sh, globalThis.__mpDbg.lt, b.i, R.kinds[b.i] || "end", o.ball !== false]); G.ball.visible = o.ball !== false; G.ball.position.copy(b.p); G.trail.clear();
    if (o.trail !== false && t > R.times[0]) { const n = o.n || 26, dt = o.dt || 0.011; for (let k = 1; k < n; k++) { const tt = t - k * dt; if (tt < R.times[0]) break; const q = R.at(tt), c = TRC(q.spin), f = 1 - k / n; G.trail.add(q.p, c, (o.bright || 1.6) * f * f); } }
    G.trail.done(); return b; };
  const hideBall = () => { G.ball.visible = false; G.trail.clear(); G.trail.done(); };
  // pose a player from the rally (or a plain stance), facing the net on screen
  const play = (w, R, t, o = {}) => { const st = R ? R.player(w, t) : null, c = o.c || (w === "R" ? (o.hi ? rubyHi : ruby) : (o.hi ? kenjiHi : kenji)), cam = kit.cur.camera;
    const base = (o.pos || (st ? st.base : V(w === "R" ? RX : KX, 0, 0))).clone(); if (st && st.jump) base.y += st.jump; if (o.dy) base.y += o.dy;
    const dir = o.dir ?? dirOf(base, cam, w === "R" ? 1 : -1);
    const paddle = { paddleC: w === "R" ? "#e8303a" : "#ff4a5a", paddleB: "#1a1a1a" };
    const pz = { pos: base, dir, expr: o.expr || "determined", armA: o.armA || [0.55, 0.5], armB: st ? st.armB : READY[0], paddleRot: st ? st.paddleRot : READY[1], crouch: st ? st.crouch : 0.12, reachB: st ? st.reachB : 1,
      props: o.noPaddle ? {} : { B: "paddle" }, ...paddle, look: o.look || [0, 0], ...o.extra };
    P(c, pz); return { c, base, pose: pz }; };

  // ------------------------------------------------------------------ the overlay: banners, labels, the HUD
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.35 ? Math.max(0, (dur - a) / 0.35) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  const cx = (x, text, px) => { const m = text.length * px * 0.3 + 40; return clamp(x, m, W - m); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, cx(x + dx, text, px), clamp(y + dy, 330, H * 0.72), px * s, col, rot, clamp(k * 4)); });
  // a camera framing: round the point c at azimuth az (0 = from +z, the side; -pi/2 = from behind Ruby), elevation el, far
  // enough back that halfW metres either side of c fit across the (narrow, upright) frame
  const frameCam = (cam, c, az, el, halfW, fov = 45, look = null) => { const th = Math.tan(fov * Math.PI / 360), d = halfW / (th * W / H), dir = V(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)); aimC(cam, c.clone().addScaledVector(dir, d), look || c, fov); return d; };
  const at2 = (text, x, y, k, col = "#ffffff", px = 90, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x, y, px * s, col, rot, clamp(k * 4)); });
  const flash = (k) => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); g.restore(); });
  const speedLines = (k, lt, cx = W / 2, cy = H * 0.5, col = "#ffffff") => k > 0.02 && kit.draw((g) => { g.save(); g.lineCap = "round";
    for (let i = 0; i < 26; i++) { const a = (i * 2.4 + 0.3) % TAU, ph = (lt * 2.6 + hsh(i, 3)) % 1, r0 = 380 + ph * 900, len = 160 + 260 * hsh(i, 5);
      g.globalAlpha = k * 0.55 * Math.sin(ph * Math.PI); g.strokeStyle = col; g.lineWidth = 4 + 6 * hsh(i, 7); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.2); g.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 1.2); g.stroke(); } g.restore(); });
  const whip = (cam, lt, dir = 1, d = 0.2) => { if (lt >= d) return 0; const k = 1 - eo(lt / d); cam.rotateY(dir * k * 0.55); return k; };
  const whipDraw = (k) => k > 0.02 && kit.draw((g) => { g.save(); const r = rng(Math.floor(k * 100) + 3); for (let i = 0; i < 40; i++) { g.globalAlpha = k * (0.15 + r() * 0.3); g.fillStyle = r() > 0.5 ? "#ffffff" : "#ffe6c0"; const y = r() * H, w = 200 + r() * 700; g.fillRect(r() * W - w / 2, y, w, 3 + r() * 10); } g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  // the game's scoreboard, big, at the top of the frame: names, the score, the server's dot, MATCH 5/5 · FIRST TO 7, and
  // the cup ladder (five rivals: done ones gold with a tick). pop: 0..1 just after the score changed
  const hud = (o, a = 1) => a > 0 && kit.draw((g) => { const x0 = 110, w = W - 220, y0 = o.y ?? 64, h = 168; g.save(); g.globalAlpha = a;
    g.fillStyle = "rgba(8,12,24,.9)"; g.beginPath(); g.roundRect(x0, y0, w, h, 34); g.fill(); g.lineWidth = 5; g.strokeStyle = "#ff7a2e"; g.stroke();
    g.textBaseline = "middle"; g.font = "400 28px Bungee, sans-serif"; g.textAlign = "center"; g.fillStyle = "rgba(255,255,255,.6)"; g.fillText(o.sub ?? "MATCH 5/5 · FIRST TO 7", W / 2, y0 + 34);
    g.font = "400 46px Bungee, sans-serif"; g.textAlign = "left"; g.fillStyle = "#ffffff"; g.fillText(o.n0 || "RUBY", x0 + 34, y0 + 108); g.textAlign = "right"; g.fillStyle = o.c1 || "#ff4a5a"; g.fillText(o.n1 || "KENJI", x0 + w - 34, y0 + 108);
    const pop = 1 + 0.25 * Math.sin(clamp(o.pop ?? 0) * Math.PI); g.save(); g.translate(W / 2, y0 + 106); g.scale(pop, pop); g.textAlign = "center"; g.font = "400 82px Bungee, sans-serif"; g.fillStyle = o.hot ? "#ffd23f" : "#ffffff"; g.fillText(`${o.a}  -  ${o.b}`, 0, 0); g.restore();
    if (o.server === 0 || o.server === 1) { g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(o.server ? x0 + w - 50 : x0 + 50, y0 + 66, 11, 0, TAU); g.fill(); }
    if (o.ladder != null) { const n = o.ladder; for (let i = 0; i < 5; i++) { const x = W / 2 + (i - 2) * 74, y = y0 + h + 44, done = i < n, cur = i === n, r = cur ? 26 : 21; g.fillStyle = "rgba(8,12,24,.85)"; g.beginPath(); g.arc(x, y, r + 7, 0, TAU); g.fill();
        g.fillStyle = done ? "#ffd23f" : cur ? (i === 4 ? "#ff4a5a" : RIVS[i] ? RIVS[i][2] : "#fff") : "rgba(255,255,255,.2)"; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); if (done) { g.fillStyle = "#141414"; g.font = "400 26px Bungee, sans-serif"; g.textAlign = "center"; g.fillText("✓", x, y + 2); } } }
    if (o.tag) { g.font = "400 38px Bungee, sans-serif"; g.textAlign = "center"; const tw = g.measureText(o.tag).width + 56; g.fillStyle = o.tagC || "#ff4a5a"; g.beginPath(); g.roundRect(W / 2 - tw / 2, y0 + h - 10, tw, 60, 18); g.fill(); g.fillStyle = "#ffffff"; g.fillText(o.tag, W / 2, y0 + h + 21); }
    g.restore(); });
  const score = (key, o = {}) => ({ ...scoreAfter(AT[key]), ...o });
  // a big mouse pointer (the game is played with the mouse)
  const pointer = (x, y, a = 1, press = 0) => a > 0 && kit.draw((g) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(2.4 - press * 0.2, 2.4 - press * 0.2); g.lineJoin = "round";
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 46); g.lineTo(11, 36); g.lineTo(19, 54); g.lineTo(27, 50); g.lineTo(19, 33); g.lineTo(33, 33); g.closePath(); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 4; g.strokeStyle = "#141018"; g.stroke(); g.restore(); });

  // ------------------------------------------------------------------ the hall
  const fans = (lt, cheer = 0, list = [0, 1, 2, 3, 4, 5, 6, 7]) => list.forEach((i) => { const p = V(-4.6 + i * 1.3 + (i > 3 ? 0.6 : 0), 0, -3.75 + (i % 2) * 0.12);
    const ch = cheer * (0.6 + 0.4 * hsh(i, 2)); P(folk[i], { pos: p, dir: 1, expr: ch > 0.3 ? "happy" : "smile", bounce: ch * Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.07, armA: ch > 0.3 ? [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2] : [0.3, 0.3], armB: ch > 0.3 ? [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] : [0.3, 0.3] }); });
  const FX = { grain: 0, vignette: 0.2 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  const aimC = (cam, pos, look, fov) => { if (pos.y < 0.12) pos.y = 0.12; aim(cam, pos, look, fov); };
  const board = (o) => G.board.userData.set(o);

  // ------------------------------------------------------------------ the rallies
  // the final point (7-6, match point): Kenji drives deep to Ruby; she chops it short with backspin; it bounces once
  // near the net on his side, checks up, and bounces again before he gets there
  const FINAL = { t0: 0, steps: [{ hit: "K", kind: "drive", z: -0.12, spin: 0.2 }, { b: [-0.62, 0.12], a: TOP + 0.38 }, { hit: "R", kind: "back", z: -0.1, spin: -1, crouch: 0.2, a: TOP + 0.3 },
    { b: [0.26, -0.02], a: TOP + 0.26 }, { b: [0.52, -0.07], a: TOP + 0.11 }, { b: [0.66, -0.1], a: TOP + 0.05 }, { b: [0.78, -0.12], a: TOP + 0.02 }] };
  const finalCast = (R, t) => { const s1 = R.tStep(3); const lunge = sm(s1 - 0.25, s1 + 0.6, t); return { x: lerp(KX, 1.12, lunge), dive: lunge }; };

  const SH = {
    // 1-2. Cup final. Match point. Ball in the air. / One shot wins the cup. (low by the net, the chop rising over it,
    // Kenji already moving; then it all stops and the camera keeps turning round the frozen ball)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, fz = sh.L("h2") - 0.1, Rr = rally(FINAL, refCam);
      const tf = lerp(Rr.tStep(2), Rr.tStep(3), 0.48), t = lt < fz ? lerp(tf - 1.05, tf, eo(lt / fz) * 0.7 + (lt / fz) * 0.3) : tf;
      const ballP = Rr.at(t).p; G.focus(V(0, 0, 0), 4);
      if (lt < fz) { const k = ease(clamp(lt / fz)); frameCam(cam, V(-0.2, 0.75, 0), lerp(-1.3, -1.25, k), 0.36, lerp(1.0, 0.95, k), 24); hand(cam, 0.006, lt); }
      else { const l = lt - fz, k = ease(clamp(l / (D - fz))); frameCam(cam, V(lerp(-0.2, -0.1, k), lerp(0.75, 0.78, k), 0), lerp(-1.25, -1.12, k), lerp(0.36, 0.3, k), lerp(0.95, 0.85, k), 24); }
      const R2 = rally(FINAL, cam); showBall(R2, t, { n: lt < fz ? 26 : 30 }); const fc = finalCast(R2, t);
      play("R", R2, t, { hi: true, expr: "determined", extra: { back: true } }); play("K", R2, t, { hi: true, expr: "shock", pos: V(fc.x, 0, -0.12), extra: { roll: -0.3 * fc.dive, armB: [lerp(1.2, 1.9, fc.dive), 0.1], reachB: 1 + fc.dive * 0.3, paddleRot: lerp(0.35, 1.2, fc.dive) } });
      fans(lt, 0.3);
      hud(score("7-6", { tag: "MATCH POINT" }), sm(0.2, 0.6, lt));
      if (lt > fz) { const l = lt - fz; flash(0.6 * (1 - l / 0.25)); label(head(rubyHi).add(V(0, 0.32, 0)), "RUBY", (l - 0.3) / 0.5, "#ff9a5a", 70); label(head(kenjiHi).add(V(0, 0.6, 0)), "KENJI", (l - 0.55) / 0.5, "#ff4a5a", 70); }
      return R0({ capY: H * 0.82, post: lt > fz ? dofTo(ballP, 0.0005, 0.005) : {} });
    },

    // 3. Rewind to the start. (from high above the table: the point runs backwards, then the whole match)
    rewind(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.focus(V(0, 0, 0), 6);
      aimC(cam, V(lerp(-0.6, -2.5, k), lerp(4.2, 7.5, k), lerp(2.6, 4.5, k)), V(0, 0.4, 0), 50);
      const R = rally(FINAL, cam), tf = lerp(R.tStep(2), R.tStep(3), 0.48), t = lerp(tf, R.times[0] - 0.2, clamp(lt / (D * 0.6)));
      showBall(R, t, { trail: false }); play("R", R, t, { expr: "determined" }); play("K", R, t, { expr: "smug" }); fans(lt, 0);
      hud(score("7-6"), 1 - sm(0, 0.3, lt)); rewindFx(Math.sin(clamp(lt / D) * Math.PI) * 0.9 + 0.1, lt); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, 200, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.62 });
    },

    // 4. Spin Rally. Table tennis. Five rivals. One cup. (the hall from the roof, coming down past the scoreboard to the cup)
    arena(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.focus(V(1.5, 0, 0), 9); hideBall();
      const p0 = V(-9, 9.5, 9), p1 = V(1.2, 2.3, 2.6); aimC(cam, p0.clone().lerp(p1, k), V(0, lerp(4.5, 1.0, k), 0).lerp(V(4.6, 1.2, 0), sm(0.5, 1, k)), lerp(55, 46, k));
      board({ a: 0, b: 0, server: -1, sub: "SPIN RALLY OPEN", names: ["RUBY", "KENJI"] });
      play("R", null, 0, { expr: "smile", pos: V(RX - 0.2, 0, 0.3) }); play("K", null, 0, { expr: "smug", pos: V(KX + 0.2, 0, -0.2) }); fans(lt, 0.5); G.cheer(lt, 0.4);
      const w1 = wordAt(sh, "s1", /^spin/i, 0.05), w5 = wordAt(sh, "s1", /^five/i, 0.5), wc = wordAt(sh, "s1", /^cup/i, 0.85);
      kit.draw((g) => { kit.ink(g, "SPIN RALLY", W / 2, H * 0.09, 130 * (0.7 + 0.3 * eo((lt - w1) * 3)), "#ff7a2e", -0.05, clamp((lt - w1) * 5));
        kit.ink(g, "5 RIVALS", W / 2, H * 0.165, 110 * (0.7 + 0.3 * eo((lt - w5) * 3)), "#ffffff", -0.05, clamp((lt - w5) * 5));
        kit.ink(g, "1 CUP", W / 2, H * 0.24, 120 * (0.7 + 0.3 * eo((lt - wc) * 3)), "#ffd23f", -0.05, clamp((lt - wc) * 5)); });
      if (lt > wc - 0.2) kit.sparkle(G.cup.position.clone().add(V(0, 1.4, 0)), lt, sm(wc - 0.2, wc + 0.2, lt), 180);
      return R0({ capY: H * 0.78 });
    },

    // 5. Kenji. The Legend. Never loses. (at his end, twirling the paddle, bouncing a ball on it)
    kenji(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), p = V(KX, 0, -0.1); G.focus(p, 4);
      frameCam(cam, V(KX - 0.25, lerp(0.88, 0.92, k), -0.1), lerp(-0.85, -0.7, k), 0.12, lerp(0.8, 0.68, k), 45);
      const lg = wordAt(sh, "s2", /^legend/i, 0.4), nv = wordAt(sh, "s2", /^never/i, 0.7);
      const { pose } = play("K", null, 0, { hi: true, pos: p, dir: -1, expr: lt > nv ? "smug" : "grin", extra: { armB: [0.75 + Math.sin(lt * 10.4) * 0.05, 1.15], paddleRot: 0.15 }, armA: lt > lg ? [0.9, 1.9] : [0.4, 0.4] });
      // a ball bouncing on the paddle face
      const bp = bladeAt(kenjiHi, p, pose, cam), hop = Math.abs(Math.sin(lt * 5.2)) * 0.26; G.ball.visible = true; G.ball.position.copy(bp.add(V(0, 0.13 + hop, 0))); G.trail.clear(); G.trail.done();
      G.board.userData.set({ a: 0, b: 0, server: -1, sub: "SPIN RALLY OPEN" });
      at2("THE LEGEND", W / 2, H * 0.15, (lt - lg) / 0.5, "#ffd23f", 96);
      if (lt > nv - 0.1) at2("NEVER LOSES", W / 2, H * 0.225, (lt - nv) / 0.5, "#ffffff", 80);
      if (lt > lg) kit.sparkle(head(kenjiHi), lt, sm(lg, lg + 0.3, lt), 200);
      return R0({ post: dofTo(head(kenjiHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 6. Ruby. Eight years old. The free paddle. (the table comes up to her chest; the plain Classic Red paddle)
    ruby(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), p = V(RX, 0, 0.1); G.focus(p, 4); hideBall();
      frameCam(cam, V(RX + 0.1, 0.62, 0.1), lerp(0.95, 0.8, k), 0.1, lerp(0.72, 0.62, k), 45);
      const ei = wordAt(sh, "s3", /^eight/i, 0.3), fr = wordAt(sh, "s3", /^free/i, 0.75);
      const tip = sm(ei, ei + 0.25, lt) * (1 - sm(ei + 0.9, ei + 1.2, lt));
      play("R", null, 0, { hi: true, pos: p, dir: 1, expr: lt > fr ? "determined" : "smile", extra: { bounce: tip * 0.06, armB: lt > fr - 0.2 ? [1.55, 0.55] : READY[0], reachB: lt > fr - 0.2 ? 1.45 : 1, paddleRot: lt > fr - 0.2 ? 0.15 : READY[1] }, armA: lt > ei && lt < ei + 0.9 ? [2.5, 0.3] : [0.5, 0.5] });
      play("K", null, 0, { pos: V(KX, 0, -0.1), expr: "smug" });
      if (lt > ei) at2("AGE 8", W * 0.5, H * 0.19, (lt - ei) / 0.5, "#ff9a5a", 96);
      if (lt > fr - 0.1) at2("CLASSIC RED · FREE", W * 0.5, H * 0.265, (lt - fr) / 0.5, "#ffffff", 64);
      return R0({ post: dofTo(head(rubyHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 7. Your paddle follows your mouse. Swing forward to hit harder. (her first match, against Benny: a big pointer
    // and the paddle following it; then the forward swing, and the ball shoots off)
    mouse(lt, sh) {
      const cam = use(G), D = sh.dur, sw = wordAt(sh, "s4", /^swing/i, 0.55), hd = wordAt(sh, "s4", /^harder/i, 0.85); G.focus(V(0, 0, 0), 4);
      frameCam(cam, V(-0.3, 0.62, 0.0), -1.12, 0.2, 1.05, 44);
      const fol = 1 - sm(sw - 0.3, sw, lt), zz = Math.sin(lt * 2.4) * 0.22 * fol;
      const spec = { t0: sw + 0.45, steps: [{ hit: "R", kind: "drive", z: zz, spin: 0 }, { b: [0.78, -0.1], a: TOP + 0.2 }, { p: [3.2, 0.55, -0.3], a: TOP + 0.32 }] };
      const Rr = rally(spec, cam); const rubyAt = V(RX + 0.08 * Math.sin(lt * 1.7) * fol, 0, zz);
      // before the swing the ball comes in from Benny (a gentle push)
      const inc = { t0: sw - 0.75, steps: [{ hit: "K", kind: "block", z: -0.05, spin: 0 }, { b: [-0.5, zz * 0.5], a: TOP + 0.26 }, { hit: "R", kind: "drive", z: zz, spin: 0, a: TOP + 0.2 }] };
      const Ri = rally(inc, cam, { cast: { K: rivals[0] } }); const t = lt;
      if (t < Ri.end) { showBall(Ri, t); } else showBall(Rr, t);
      const pr = t < Ri.end ? Ri.player("R", t) : Rr.player("R", t);
      P(ruby, { pos: rubyAt, dir: 1, expr: lt > sw ? "grin" : "determined", armA: [0.55, 0.5], armB: pr.armB, paddleRot: pr.paddleRot, crouch: 0.12, props: { B: "paddle" }, paddleC: "#e8303a", paddleB: "#1a1a1a" });
      const bp = Ri.player("K", t); P(rivals[0], { pos: V(KX, 0, -0.05), dir: -1, expr: t > Rr.end - 0.5 ? "shock" : "neutral", armA: [0.5, 0.5], armB: bp.armB, paddleRot: bp.paddleRot, crouch: 0.12, props: { B: "paddle" }, paddleC: "#3dd6ff", paddleB: "#1a1a1a" });
      hud({ a: 3, b: 1, server: 1, n1: "BENNY", c1: "#3dd6ff", sub: "MATCH 1/5 · FIRST TO 7", ladder: 0 }, sm(0, 0.3, lt) * 0.95);
      // the pointer: rides on the paddle while it follows the mouse
      const blade = bladeAt(ruby, rubyAt, { armB: pr.armB, paddleRot: pr.paddleRot, crouch: 0.12, dir: 1 }, cam); const [bx, by] = kit.toScreen(blade);
      pointer(bx + 30, by + 30, sm(0.1, 0.4, lt) * (1 - sm(hd + 0.3, hd + 0.6, lt)), sm(sw - 0.1, sw, lt));
      if (lt > sw - 0.05) banner("HARDER!", "#ff7a2e", lt - hd + 0.1, H * 0.3, 130, 1.4);
      speedLines(sm(spec.t0, spec.t0 + 0.15, lt) * (1 - sm(spec.t0 + 0.6, spec.t0 + 1.0, lt)), lt, W / 2, H * 0.45);
      return R0({ capY: H * 0.8 });
    },

    // 8. The Rookie. The Club Champ. The Wall. The Spin Doctor. Beaten! (four rivals in quick cuts, the ladder filling)
    bracket(lt, sh) {
      const cam = use(G), D = sh.dur, ws = [/^rookie/i, /^club/i, /^wall/i, /^spin/i].map((re, i) => wordAt(sh, "s5", re, 0.1 + i * 0.2) - 0.25), wb = wordAt(sh, "s5", /^beaten/i, 0.9) - 0.1;
      const seg = lt < ws[1] ? 0 : lt < ws[2] ? 1 : lt < ws[3] ? 2 : 3, l = lt - (seg ? ws[seg] : 0); G.focus(V(0, 0, 0), 4);
      const angles = [-1.4, -1.85, -1.45, -1.8], a = angles[seg];
      frameCam(cam, V(0.1, 0.75, 0.05), a + (seg % 2 ? 1 : -1) * 0.04 * clamp(l), 0.34, 0.95, 22); const wk = whip(cam, seg ? l : 1, seg % 2 ? 1 : -1); whipDraw(wk);
      const kinds = ["drive", "top", "back", "smash"], sp = [0, 1, -1, 0.6][seg];
      const spec = { t0: 0.25, steps: [{ hit: "R", kind: kinds[seg], z: 0.08, spin: sp }, { b: [0.62, -0.18], a: TOP + (seg === 3 ? 0.18 : 0.3) }, { p: [3.1, 0.35, -0.45], a: TOP + 0.3 }] };
      const R = rally(spec, cam, { cast: { K: rivals[seg] } }); showBall(R, l);
      play("R", R, l, { expr: l > 0.4 ? "happy" : "determined", extra: { back: true } });
      P(rivals[seg], { pos: V(KX, 0, -0.05), dir: dirOf(V(KX, 0, 0), cam, -1), expr: l > 0.55 ? "shock" : "determined", armA: [0.5, 0.5], armB: [1.0 + sm(0.45, 0.7, l) * 0.9, 0.4], paddleRot: 0.4, crouch: 0.12, props: { B: "paddle" }, paddleC: RIVS[seg][2], paddleB: "#1a1a1a" });
     
      const lad = lt > wb ? 4 : seg + (l > 0.6 ? 1 : 0);
      hud({ a: 7, b: [2, 4, 5, 5][seg], n1: RIVS[seg][0], c1: RIVS[seg][2], sub: `MATCH ${seg + 1}/5 · FIRST TO 7`, server: -1, ladder: lad }, 1);
      banner(`${RIVS[seg][1]} ✓`, RIVS[seg][2], l - 0.45, H * 0.215, 92, 1.0);
      if (lt > wb) banner("BEATEN!", "#ffd23f", lt - wb, H * 0.215, 140, 2.0);
      return R0({ capY: H * 0.8 });
    },

    // 9. The final. First to seven, win by two. (under the scoreboard: Kenji walks out, Ruby waiting)
    final(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.focus(V(0, 0, 0), 6); hideBall();
      frameCam(cam, V(0.3, 0.9, 0), lerp(-1.36, -1.28, k), lerp(0.36, 0.3, k), lerp(1.2, 1.1, k), 34);
      const s7 = wordAt(sh, "s6", /^seven/i, 0.5), s2 = wordAt(sh, "s6", /^two/i, 0.85);
      board({ a: 0, b: 0, server: 0, sub: "MATCH 5/5 · FIRST TO 7", flash: lt > s2 ? "WIN BY 2" : lt > s7 ? "FIRST TO 7" : "THE FINAL" });
      play("R", null, 0, { expr: "determined", pos: V(RX, 0, 0.1), extra: { back: true } }); play("K", null, 0, { expr: "smug", pos: V(lerp(KX + 1.2, KX, sm(0, D * 0.6, lt)), 0, lerp(-0.6, -0.1, sm(0, D * 0.6, lt))), extra: { walk: lt * 1.6, amt: 1 - sm(D * 0.5, D * 0.65, lt) } });
      fans(lt, 0.6); G.cheer(lt, 0.5);
      hud(score("6-6", { a: 0, b: 0, server: 0, ladder: 4 }), sm(0.2, 0.5, lt), 0);
      if (lt > s7 - 0.1) at2("FIRST TO 7", W / 2, H * 0.21, (lt - s7) / 0.4, "#ffffff", 100);
      if (lt > s2 - 0.1) at2("WIN BY 2", W / 2, H * 0.285, (lt - s2) / 0.4, "#ffd23f", 110);
      return R0({ capY: H * 0.8 });
    },

    // 10. Kenji smashed every high ball. Five-one. (Ruby's high return, Kenji jumps: SMASH!, the ball rockets past her)
    smash(lt, sh) {
      const cam = use(G), D = sh.dur, fo = wordAt(sh, "s7", /^five/i, 0.75); G.focus(V(0, 0, 0), 4);
      const k = ease(clamp(lt / D)); frameCam(cam, V(0.1, 0.75, 0.05), lerp(-1.62, -1.7, k), 0.24, lerp(0.95, 0.9, k), 22);
      const spec = { t0: 0.05, steps: [{ hit: "R", kind: "top", z: 0.1, spin: 0.1 }, { b: [0.55, 0.05], a: TOP + 0.55 }, { hit: "K", kind: "smash", z: -0.05, spin: 0.6, a: TOP + 0.95 }, { b: [-0.45, 0.2], a: 0 }, { p: [-3.4, 1.2, 0.45], a: TOP + 0.2 }] };
      const R = rally(spec, cam), th = R.tHit(1); showBall(R, lt, { n: 30 });
      if (lt > th) shake(cam, 0.03 * clamp(1 - (lt - th) * 2), lt);
      play("R", R, lt, { expr: "determined", extra: { back: true } }); play("K", R, lt, { hi: true, expr: lt > th - 0.4 ? "angry" : "smug" });
      banner("SMASH!", "#ffd23f", lt - th, H * 0.2, 150, 1.3);
      speedLines(sm(th, th + 0.08, lt) * (1 - sm(th + 0.5, th + 0.8, lt)), lt, W / 2, H * 0.45);
      const sc = lt > fo - 0.1 ? score("1-5") : { a: 1, b: 4, server: 1 }; hud({ ...sc, pop: sm(fo - 0.1, fo + 0.3, lt) - sm(fo + 0.3, fo + 0.5, lt) }, 1);
      return R0({ capY: H * 0.8 });
    },

    // 11. So Ruby used spin. (close on her: the light goes on)
    think(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), p = V(RX, 0, 0.1); G.focus(p, 4); hideBall();
      frameCam(cam, V(RX + 0.1, 0.82, 0.1), lerp(0.85, 0.7, k), 0.05, lerp(0.6, 0.52, k), 45);
      const sp = wordAt(sh, "s8", /^spin/i, 0.7);
      play("R", null, 0, { hi: true, pos: p, dir: 1, expr: lt > sp ? "grin" : "determined", look: [0.4, 0.3], extra: { armB: [2.0, 1.2], paddleRot: -0.2 + Math.sin(lt * 9) * 0.4 * sm(sp, sp + 0.3, lt) } });
      kit.bulb(head(rubyHi).add(V(0.05, 0.45, 0)), (lt - sp + 0.25) / 0.6);
      hud(score("1-5"), 0.95);
      return R0({ post: dofTo(head(rubyHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 12. Swing up: topspin. The ball dips. (side on: she brushes up, the orange trail, the ball diving onto his side)
    topspin(lt, sh) {
      const cam = use(G), D = sh.dur, wu = wordAt(sh, "s9", /^up/i, 0.15), wt = wordAt(sh, "s9", /^topspin/i, 0.4), wd = wordAt(sh, "s9", /^dips/i, 0.85); G.focus(V(0, 0, 0), 4);
      const k = ease(clamp(lt / D)); frameCam(cam, V(-0.05, 0.7, 0), lerp(-1.34, -1.26, k), 0.3, lerp(1.02, 0.96, k), 26);
      const spec = { t0: wt - 0.05, steps: [{ hit: "R", kind: "top", z: 0.0, spin: 1 }, { b: [0.62, 0.0], a: TOP + 0.36 }, { hit: "K", kind: "block", z: -0.02, spin: 0, a: TOP + 0.2, reach: 1.1 }] };
      // slowed: the dip has to land on "dips"
      const R = rally(spec, cam), tb = R.tStep(1), rt = tmap([[0, spec.t0 - 0.6], [wt - 0.05, spec.t0], [wd, tb], [D, tb + (D - wd) * 0.7]])(lt);
      showBall(R, Math.min(rt, tb + 0.35), { n: 60, dt: 0.016, bright: 2.4 });
      play("R", R, rt, { expr: "determined" }); play("K", R, Math.min(rt, tb + 0.1), { expr: rt > tb ? "shock" : "neutral" });
      const bp = G.ball.position.clone();
      if (lt > wu - 0.1) { label(R.pts[0].clone().add(V(0, -0.05, 0)), "SWING UP ↑", (lt - wu) / 0.4 * (1 - sm(wd - 0.2, wd, lt)), "#ffffff", 64, 0, 110); }
      if (lt > wt - 0.1) at2("TOPSPIN", W * 0.3, H * 0.21, (lt - wt) / 0.4, "#ff7a2e", 100);
      if (lt > wd - 0.1) label(R.pts[1].clone(), "DIPS!", (lt - wd) / 0.4, "#ffd23f", 80, 40, 90);
      hud(score("1-5"), 0.95);
      return R0({ capY: H * 0.8 });
    },

    // 13. Swing down: backspin. It floats, and slows after the bounce. (the blue trail floating over, then checking up)
    backspin(lt, sh) {
      const cam = use(G), D = sh.dur, wd = wordAt(sh, "s10", /^down/i, 0.15), wb = wordAt(sh, "s10", /^backspin/i, 0.3), wf = wordAt(sh, "s10", /^floats/i, 0.5), wsl = wordAt(sh, "s10", /^slows/i, 0.7), wbo = wordAt(sh, "s10", /^bounce/i, 0.9);
      G.focus(V(0, 0, 0), 4); const k = ease(clamp(lt / D)); frameCam(cam, V(lerp(-0.12, 0.05, k), 0.7, 0), lerp(-1.2, -1.12, k), 0.3, lerp(1.02, 0.96, k), 26);
      const spec = { t0: 0, steps: [{ hit: "R", kind: "back", z: 0.0, spin: -1 }, { b: [0.5, 0.0], a: TOP + 0.3 }, { b: [0.84, 0.0], a: TOP + 0.09 }, { hit: "K", kind: "block", z: 0.0, x: KX - 0.12, spin: 0, a: TOP + 0.09, reach: 1.15, crouch: 0.3 }] };
      const R = rally(spec, cam), tb = R.tStep(1), t2 = R.tStep(2), rt = tmap([[0, -0.75], [wb, 0], [wsl, tb], [wbo + 0.25, t2], [D, t2 + 0.25]])(lt);
      showBall(R, rt, { n: 60, dt: 0.016, bright: 2.4 });
      play("R", R, rt, { expr: "determined" }); play("K", R, rt, { expr: rt > tb ? "worried" : "neutral" });
      if (lt > wd - 0.1) label(R.pts[0].clone().add(V(0, 0.1, 0)), "SWING DOWN ↓", (lt - wd) / 0.4 * (1 - sm(wf - 0.2, wf, lt)), "#ffffff", 64, 0, -170);
      if (lt > wb - 0.1) at2("BACKSPIN", W * 0.32, H * 0.21, (lt - wb) / 0.4, "#3dd6ff", 96);
      if (lt > wf - 0.1) label(V(0.1, TOP + 0.3, 0), "FLOATS", (lt - wf) / 0.4 * (1 - sm(wsl - 0.1, wsl + 0.1, lt)), "#ffffff", 64, 0, -40);
      if (lt > wsl - 0.1) label(R.pts[1].clone(), "SLOWS", (lt - wsl) / 0.4, "#ffd23f", 70, 60, 100);
      hud(score("1-5"), 0.95);
      return R0({ capY: H * 0.8 });
    },

    // 14. Spin is hard to return. (Kenji's return off the spin goes into the net: the game's INTO THE NET)
    net(lt, sh) {
      const cam = use(G), D = sh.dur; G.focus(V(0, 0, 0), 4); const k = ease(clamp(lt / D));
      frameCam(cam, V(0.15, 0.78, 0), lerp(-1.48, -1.4, k), 0.36, lerp(0.92, 0.85, k), 24);
      const spec = { t0: 0.0, steps: [{ hit: "R", kind: "top", z: 0.05, spin: 1 }, { b: [0.6, -0.05], a: TOP + 0.34 }, { hit: "K", kind: "drive", z: -0.05, spin: 0, a: TOP + 0.2 }, { p: [0.03, TOP + NETH * 0.55, -0.02], a: TOP + 0.24, net: true }, { b: [0.14, -0.03], a: TOP + NETH * 0.6 }, { b: [0.3, -0.05], a: TOP + 0.06 }] };
      const R = rally(spec, cam), tn = R.tStep(3), rt = lt * 0.9 - 0.15; showBall(R, rt, { n: 28 });
      if (rt > tn) G.table.userData.net.position.x = Math.sin(rt * 60) * 0.01 * clamp(1 - (rt - tn) * 3);
      play("R", R, rt, { expr: rt > tn ? "happy" : "determined", extra: { back: true } }); play("K", R, rt, { hi: true, expr: rt > tn ? "grimace" : "determined", extra: { sweat: 1 } });
      if (rt > tn) kit.sweat(head(kenjiHi).add(V(-0.25, 0.1, 0)), lt, 1);
      banner("INTO THE NET", "#ffffff", rt - tn, H * 0.55, 104, 1.6);
      const sc = rt > tn + 0.2 ? { a: 2, b: 5, server: scoreAfter(7).server } : score("1-5"); hud({ ...sc, pop: sm(tn + 0.2, tn + 0.45, rt) - sm(tn + 0.45, tn + 0.7, rt) }, 0.95);
      return R0({ capY: H * 0.8 });
    },

    // 15. Three-five. Five-all. Six-all! (the scoreboard and the crowd: three quick cuts, the score flipping on each word)
    comeback(lt, sh) {
      const cam = use(G), D = sh.dur, w = [/^three/i, /^five/i, /^six/i].map((re, i) => wordAt(sh, "s12", re, 0.1 + i * 0.3) - 0.2), seg = lt < w[1] ? 0 : lt < w[2] ? 1 : 2, l = lt - (seg ? w[seg] : 0);
      G.focus(V(0, 0, 0), 7); hideBall(); const keys = ["3-5", "5-5", "6-6"], s = score(keys[seg]);
      if (seg === 0) frameCam(cam, V(RX + 0.1, 0.72, 0.1), 0.9 - l * 0.05, 0.1, 0.72, 40);
      else if (seg === 1) frameCam(cam, V(KX - 0.1, 0.95, -0.1), -0.8 + l * 0.05, 0.05, 0.75, 40);
      else frameCam(cam, V(0, 0.75, 0), -1.25 + l * 0.04, 0.34, 1.05, 26);
      const wk = whip(cam, seg ? l : 1, seg % 2 ? 1 : -1); whipDraw(wk);
      board({ a: s.a, b: s.b, server: s.server });
      play("R", null, 0, { hi: seg === 0, dir: seg === 2 ? undefined : 1, expr: "happy", pos: V(RX, 0, 0.1), armA: [2.6 + Math.sin(lt * 10) * 0.2, 0.25], extra: { bounce: Math.abs(Math.sin(lt * 8)) * 0.05 } }); play("K", null, 0, { hi: seg === 1, dir: seg === 2 ? undefined : -1, expr: seg === 2 ? "grimace" : "worried", pos: V(KX, 0, -0.1), extra: { sweat: 1 } });
      if (seg === 1) kit.sweat(head(kenjiHi).add(V(-0.25, 0.1, 0)), lt, 1);
      fans(lt, 1); G.cheer(lt, 1);
      hud({ ...s, pop: sm(0, 0.15, l) - sm(0.15, 0.35, l), hot: seg === 2 }, 1);
      banner(["3-5", "5-5", "6-6!"][seg], "#ffd23f", l - 0.05, H * 0.22, 170, 1.2);
      return R0({ capY: H * 0.8 });
    },

    // 16. Seven-six, Ruby! Cup winner? (she wins the point and starts to celebrate; confetti)
    seven(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), p = V(RX, 0, 0.1), cw = wordAt(sh, "s13", /^cup/i, 0.7); G.focus(p, 4); hideBall();
      frameCam(cam, V(RX + 0.1, 0.8, 0.1), lerp(0.85, 0.72, k), 0.08, lerp(0.75, 0.65, k), 46);
      const jump = Math.max(0, Math.sin(lt * 7)) * 0.12;
      play("R", null, 0, { hi: true, pos: p, dir: 1, dy: jump, expr: "laugh", armA: [2.7, 0.2], extra: { armB: [2.6, 0.2], paddleRot: 0.1 } }); play("K", null, 0, { pos: V(KX, 0, -0.1), expr: "smug" }); fans(lt, 1); G.cheer(lt, 1);
      hud(score("7-6", { pop: sm(0, 0.2, lt) - sm(0.2, 0.4, lt), hot: true }), 1);
      kit.confetti(lt, sm(0.1, 0.4, lt));
      if (lt > cw - 0.1) banner("CUP WINNER?", "#ffd23f", lt - cw, H * 0.27, 120, 3);
      return R0({ post: dofTo(head(rubyHi), 0.0006, 0.006), capY: H * 0.82 });
    },

    // 17. Nope. Win by two. (everything stops; Kenji wags a finger; the rule on the big board)
    nope(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), p = V(KX, 0, -0.1), w2 = wordAt(sh, "s14", /^two/i, 0.8); G.focus(p, 4); hideBall();
      frameCam(cam, V(KX - 0.1, 1.15, -0.1), lerp(-0.8, -0.7, k), 0.0, lerp(0.75, 0.68, k), 45);
      play("K", null, 0, { hi: true, pos: p, dir: -1, expr: "smug", armA: [2.1, 1.0 + Math.sin(lt * 14) * 0.25], extra: { armB: READY[0], paddleRot: READY[1] } });
      hud(score("7-6"), 1);
      kit.confetti(0.4, 1 - sm(0, 0.25, lt));
      at2("NOPE.", W / 2, H * 0.19, (lt - 0.05) / 0.4, "#ffffff", 140);
      if (lt > w2 - 0.15) banner("WIN BY 2", "#ff4a5a", lt - w2 + 0.15, H * 0.29, 130, 3);
      return R0({ post: dofTo(head(kenjiHi), 0.0008, 0.007), capY: H * 0.82 });
    },

    // 18. Match point. Kenji wants a high ball to smash. (low behind Ruby, Kenji crouched at the far end, waiting)
    waiting(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), hb = wordAt(sh, "s15", /^high/i, 0.6); G.focus(V(0.5, 0, 0), 4);
      frameCam(cam, V(lerp(0.15, 0.35, k), lerp(0.75, 0.82, k), 0.0), lerp(-1.5, -1.44, k), 0.24, lerp(0.95, 0.8, k), 22);
      // a slow rally of pushes: nobody gives him the high ball
      const spec = { t0: 0.3, steps: [{ hit: "R", kind: "block", z: 0.15, spin: -0.3 }, { b: [0.55, -0.05], a: TOP + 0.22 }, { hit: "K", kind: "block", z: -0.1, spin: 0, a: TOP + 0.2 }, { b: [-0.6, 0.15], a: TOP + 0.25 }, { hit: "R", kind: "block", z: 0.15, spin: -0.3, a: TOP + 0.2 }, { b: [0.6, -0.08], a: TOP + 0.22 }, { hit: "K", kind: "block", z: -0.1, spin: 0, a: TOP + 0.2 }, { b: [-0.6, 0.1], a: TOP + 0.25 }, { hit: "R", kind: "block", z: 0.12, spin: 0, a: TOP + 0.2 }] };
      const R = rally(spec, cam); showBall(R, Math.min(lt, R.end - 0.01));
      play("R", R, lt, { dir: 1, expr: "determined", extra: { back: true } }); play("K", R, lt, { hi: true, expr: "smug", look: [0.2, 0.3] });
      hud(score("7-6", { tag: "MATCH POINT" }), 1);
      return R0({ post: dofTo(head(kenjiHi), 0.0005, 0.006), capY: H * 0.82 });
    },

    // 19. Ruby swung down. Backspin. Short. (the chop: the paddle comes down, the blue trail, the ball dropping just over)
    chop(lt, sh) {
      const cam = use(G), D = sh.dur, ws = wordAt(sh, "s16", /^swung/i, 0.2), wb = wordAt(sh, "s16", /^backspin/i, 0.5), wsh = wordAt(sh, "s16", /^short/i, 0.8); G.focus(V(0, 0, 0), 4);
      frameCam(cam, V(-0.05, 0.7, 0), -1.24, 0.3, 1.0, 26);
      const R = rally(FINAL, cam), th = R.tHit(1), rt = tmap([[0, th - 0.75], [ws + 0.05, th], [wsh, R.tStep(3) - 0.05], [D, R.tStep(3) + (D - wsh) * 0.25]])(lt);
      showBall(R, rt, { n: 34 }); play("R", R, rt, { hi: true, expr: "determined" }); play("K", R, rt, { expr: "smug", pos: V(finalCast(R, rt).x, 0, -0.12) });
      hud(score("7-6", { tag: "MATCH POINT" }), 0.95);
      if (lt > wb - 0.1) at2("BACKSPIN", W * 0.32, H * 0.21, (lt - wb) / 0.4, "#3dd6ff", 96);
      if (lt > wsh - 0.1) label(R.pts[3].clone(), "SHORT!", (lt - wsh) / 0.4, "#ffd23f", 84, 0, -90);
      return R0({ capY: H * 0.8 });
    },

    // 20. Over the net... one bounce... two! (slow motion at table height: the ball over the net, Kenji diving in, the
    // first bounce, the ball checking up, the second bounce)
    slowmo(lt, sh) {
      const cam = use(G), D = sh.dur, w1 = wordAt(sh, "s17", /^one/i, 0.45), w2 = wordAt(sh, "s17", /^two/i, 0.85); G.focus(V(0.4, 0, 0), 4);
      const R = rally(FINAL, refCam), b1 = R.tStep(3), b2 = R.tStep(4), rt = tmap([[0, R.tStep(2) + 0.12], [w1, b1], [w2, b2], [D, b2 + (D - w2) * 0.45]])(lt);
      const k = ease(clamp(lt / D)); frameCam(cam, V(lerp(0.75, 0.85, k), 0.72, -0.05), lerp(-1.12, -1.02, k), 0.2, lerp(0.9, 0.8, k), 28);
      const R2 = rally(FINAL, cam); showBall(R2, rt, { n: 36, dt: 0.008 }); const fc = finalCast(R2, rt);
      play("K", R2, rt, { hi: true, expr: "shock", pos: V(fc.x, 0, -0.12), extra: { roll: -0.35 * fc.dive, armB: [lerp(1.2, 1.9, fc.dive), 0.1], reachB: 1 + fc.dive * 0.35, paddleRot: lerp(0.35, 1.2, fc.dive) } }); play("R", R2, rt, { expr: "determined" });
      const bp = (n) => R2.pts[n].clone();
      if (lt > w1 - 0.05) label(bp(3), "1", (lt - w1) / 0.3, "#ffffff", 120, -70, -80);
      if (lt > w2 - 0.05) { label(bp(4), "2!", (lt - w2) / 0.3, "#ffd23f", 140, 70, -110); flash(0.3 * (1 - (lt - w2) / 0.3)); }
      hud(score("7-6", { tag: "MATCH POINT" }), 0.9);
      return R0({ post: dofTo(bp(3), 0.0005, 0.006), capY: H * 0.82, fx: { vignette: 0.32 } });
    },

    // 21. Double bounce! (the game's own message, Kenji sprawled on the table end)
    double(lt, sh) {
      const cam = use(G), D = sh.dur; G.focus(V(0.6, 0, 0), 4);
      const R = rally(FINAL, refCam), rt = R.tStep(4) + 0.1 + lt * 0.6; frameCam(cam, V(0.8, 0.72, -0.05), -1.0, 0.24, 0.85, 28); shake(cam, 0.02 * clamp(1 - lt * 2), lt);
      const R2 = rally(FINAL, cam); showBall(R2, Math.min(rt, R2.end - 0.01), { n: 20 });
      play("K", R2, rt, { hi: true, expr: "shock", pos: V(1.12, 0, -0.12), extra: { roll: -0.35, armB: [1.9, 0.1], reachB: 1.35, paddleRot: 1.2 } }); play("R", R2, rt, { expr: "laugh", armA: [2.6, 0.2] }); fans(lt, 1); G.cheer(lt, 1);
      flash(0.5 * (1 - lt / 0.25)); banner("DOUBLE BOUNCE!", "#ffd23f", lt, H * 0.22, 110, 3);
      hud(score("7-6", { tag: "MATCH POINT" }), 1 - sm(0.6, 0.9, lt));
      return R0({ capY: H * 0.8 });
    },

    // 22. Eight-six. Ruby wins the cup! (the board: 8-6, CUP WINNER!, Ruby lifting the cup, the hall on its feet)
    results(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wc = wordAt(sh, "s19", /^wins/i, 0.6), p = V(RX - 0.3, 0, 0.6); G.focus(p, 5); hideBall();
      frameCam(cam, V(RX - 0.3, 0.98, 0.6), lerp(0.62, 0.5, k), 0.1, lerp(0.9, 0.85, k), 40);
      const s = score("8-6"); board({ a: s.a, b: s.b, server: -1, flash: "CUP WINNER!" });
      const lift = sm(wc - 0.3, wc + 0.3, lt), jump = Math.max(0, Math.sin(lt * 6)) * 0.06 * lift;
      play("R", null, 0, { hi: true, pos: p, dir: 1, dy: jump, expr: "laugh", armA: [lerp(0.6, 2.5, lift), lerp(0.1, 0.5, lift)], noPaddle: false, extra: { armB: [lerp(1.2, 2.5, lift), lerp(0.1, 0.5, lift)], paddleRot: 0.1 } });
      // the cup in her hands, above her head
      const hc = G.cup.userData.held; hc.visible = lift > 0.01; hc.position.copy(p.clone().add(V(0, lerp(0.7, 0.93, lift) + jump, 0)).addScaledVector(cam.position.clone().sub(p).setY(0).normalize(), 0.12)); hc.scale.setScalar(0.55); hc.rotation.y = lt * 0.6;
      play("K", null, 0, { pos: V(KX, 0, -0.1), expr: "sad" }); fans(lt, 1); G.cheer(lt, 1);
      hud({ ...s, server: -1, hot: true, pop: sm(0, 0.2, lt) - sm(0.2, 0.4, lt), ladder: 5 }, 1);
      if (lt > wc - 0.1) banner("CUP WINNER!", "#ffd23f", lt - wc, H * 0.25, 120, 4);
      kit.confetti(lt, sm(wc - 0.2, wc + 0.2, lt));
      return R0({ capY: H * 0.84 });
    },

    // 23-24. Kenji dropped his paddle. / Double bounce. (frozen in shock; his paddle slips out and bounces twice)
    gag(lt, sh) {
      const cam = use(G), D = sh.dur, l2 = sh.L("s21"), dr = wordAt(sh, "s20", /^dropped/i, 0.4), p = V(KX, 0, -0.1); G.focus(p, 4); hideBall();
      const k = ease(clamp(lt / D)); frameCam(cam, V(KX + 0.28, 0.55, -0.1), lerp(-0.75, -0.65, k), 0.12, lerp(0.74, 0.68, k), 46);
      const fall = lt > dr;
      play("K", null, 0, { hi: true, pos: p, dir: 1, expr: "shock", noPaddle: fall, extra: { armB: fall ? [0.6, 0.2] : [1.2, 0.35], paddleRot: READY[1], sweat: 1 } });
      // the falling paddle: from his hand to the floor, bouncing twice (on the words), then lying still
      const pd = G.paddle; pd.visible = fall; if (fall) { const hp = bladeAt(kenjiHi, p, { armB: [1.2, 0.35], paddleRot: READY[1], crouch: 0, dir: 1 }, cam);
        const b1 = Math.max(dr + 0.35, l2 + 0.05 - 0.45), b2 = Math.max(b1 + 0.3, wordAt(sh, "s21", /^bounce/i, 0.9)), y0 = hp.y, t = lt - dr;
        let y, rot; const T1 = b1 - dr; if (lt < b1) { const f = t / T1; y = lerp(y0, 0.02, f * f); rot = f * 2.2; } else if (lt < b2) { const f = (lt - b1) / (b2 - b1); y = 0.02 + 4 * 0.13 * f * (1 - f); rot = 2.2 + f * 1.4; } else { const f = clamp((lt - b2) / 0.25); y = 0.02 + 4 * 0.03 * f * (1 - f); rot = 3.6 + f * 0.3; }
        pd.position.set(hp.x - 0.05 * t, y + 0.01, hp.z + 0.04); pd.rotation.set(Math.PI / 2 - 0.15, 0, rot); if (lt > b2 + 0.25) pd.rotation.set(Math.PI / 2, 0, 3.9);
        if (lt > b1 - 0.02) label(V(hp.x, 0.05, hp.z), "1", (lt - b1) / 0.3, "#ffffff", 90, -60, -60); if (lt > b2 - 0.02) label(V(hp.x - 0.05, 0.05, hp.z), "2", (lt - b2) / 0.3, "#ffd23f", 110, 50, -100); }
      kit.sweat(head(kenjiHi).add(V(-0.28, 0.1, 0)), lt, 1);
      return R0({ post: dofTo(head(kenjiHi), 0.0007, 0.007), capY: H * 0.86 });
    },
  };
  const XF = { arena: 0.3 };
  const reset = () => { G.cup.userData.held.visible = false; G.paddle.visible = false; G.table.userData.net.position.x = 0; G.cheer(0, 0); G.ball.visible = true; };
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { if (globalThis.__mpDbg) Object.assign(globalThis.__mpDbg, { sh: sh.id, lt }); reset(); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "SWING UP. SWING DOWN. WIN THE CUP.", chips: [["SPIN RALLY", "#ff7a2e"]], tFree: a.t + 0.05, genres: [wt(a, /^spin/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  if (globalThis.__mpDbg) globalThis.__mpDbg.route = route;
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
