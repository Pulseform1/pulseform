// LIVE CALL. The Living Room World Championship, called live like the biggest night in sport: loser does the dishes.
// Shopping Cart Derby (public/games/shopping-cart-derby.html), Time Trial, the Cereal Aisle, two laps. Wes (Dad, very
// sure of himself) goes first: a rocket start, 0:56.31, no medal (bronze is 56.2 on this track), and a victory dance.
// Nora (Mom) has never played a video game. In Time Trial you race your best run on this computer as a ghost: his. She
// boosts too early (TOO EARLY! WHEELS SPINNING) and the ghost is gone; Dad celebrates on the couch. Then: the FIZZ can, a
// power slide into the bend, FINAL LAP level with the ghost, two close calls threading the cans and the boxes (instant
// replay, a telestrator circle: inches), one boost left in slow motion... 0:56.19, BRONZE MEDAL, by 0.12 s. Dad takes the
// long walk to the sink. Tonight's dishes: one spoon (dinner came in a pizza box). He washes it, dries it, lifts it like
// a trophy.
import * as THREE from "three";
import { createDen, createAisle, makeCart, trackAt } from "../../sets/derbyden.js";
import { makeFolk } from "../../sets/paperfolk.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 2.0; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const tmap = (ks) => (t) => { if (t <= ks[0][0]) return ks[0][1] + (t - ks[0][0]) * ((ks[1][1] - ks[0][1]) / (ks[1][0] - ks[0][0])); for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i]; return lerp(v0, v1, (t - t0) / (t1 - t0)); } const n = ks.length - 1; return ks[n][1] + (t - ks[n][0]) * ((ks[n][1] - ks[n - 1][1]) / (ks[n][0] - ks[n - 1][0])); };
// the game's time format (shopping-cart-derby.html fmtTime): 0:56.31
const fmt = (t) => Math.floor(t / 60) + ":" + (t % 60).toFixed(2).padStart(5, "0");

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const NORA = { ...BIG, h: 1.46, headR: 0.27, bw: 0.5, bh: 0.58, top: "#ff5fa2", bottom: "#2a3a5a", split: 0.28, pattern: "stripes", patC: "#ffffff", shirt: "#ffffff", belt: "#2a2020",
  hat: "none", hair: "long", hairC: "#2a1a12", brows: "#2a1a12", glasses: "#2a2230" };
const WES = { ...BIG, h: 1.56, headR: 0.28, bw: 0.56, bh: 0.62, top: "#2f6fd8", bottom: "#3a3a4a", split: 0.27, pattern: "jersey", patC: "#ffd23f", num: 1, numC: "#ffd23f", shirt: "#2f6fd8", belt: "#2a2020",
  hat: "cap", hatC: "#e8322b", band: "#ffffff", hair: "sides", hairC: "#5a3a22", brows: "#3a2416", mustache: "#5a3a22" };
const ZIGGY = { ...BIG, h: 0.96, headR: 0.29, bw: 0.42, bh: 0.34, top: "#2dbd6e", bottom: "#2a3a5a", split: 0.36, pattern: "tee", patC: "#ffffff", shirt: "#2dbd6e", belt: "#2a2020",
  hat: "none", hair: "spiky", hairC: "#e0a040", freckles: true, brows: "#8a5a20" };
// the game's own rider (playerLook(): a red hoodie, a dark cap), the same for everyone who plays on this computer
const AV = { ...BIG, h: 1.2, headR: 0.28, bw: 0.46, bh: 0.46, top: "#e8322b", bottom: "#2a3a5a", split: 0.32, pattern: "hoodie", patC: "#b3211b", shirt: "#e8322b", belt: "#2a2020",
  hat: "cap", hatC: "#1a1522", band: "#ffd23f", hair: "curly", hairC: "#3b2616", brows: "#2a1a10", backHair: "full" };

// ------------------------------------------------------------------ the race (metres along the aisle; see trackAt)
// The lap is folded onto the 3D aisle: s = 0 is the CHECKOUT line, the cans are the first thing on every lap (segment
// 60), the FIZZ can at segment 75, the second obstacle (a stack of boxes) six segments after the cans, in another lane.
const S_CANS = 24, S_BOX = 26.4, S_FIZZ = 30, LANE = 1.45, START = 4.5;   // (the start grid a little past the line)
const LAP1_N = 27.95, NORA_T = 56.19, WES_T = 56.31;   // Nora's first lap, her time, his time (the ghost)

export async function makeShots(renderer, tl) {
  const D = createDen(), A = createAisle();
  const nCart = makeCart(), gCart = makeCart({ ghost: true }), sCart = makeCart(), sGhost = makeCart({ ghost: true });
  A.scene.add(nCart, gCart, sCart, sGhost);
  celShade(D, { skip: (o) => !!o.userData.crisp }); celShade(A, { skip: (o) => !!o.userData.crisp });
  const kit = makeKit(tl, { D, A }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, sweat: 0, ...o });
  const nora = mk(NORA, { res: 2.4 }), wes = mk(WES, { res: 2.4 }), ziggy = mk(ZIGGY, { res: 2.2 }), av = mk(AV, { res: 2.0 }), gav = mk(AV, { res: 1.6 });
  const ink = kit.ink, draw = kit.draw;

  // ------------------------------------------------------------------ the monitor: the game, live (the aisle rendered
  // into a texture with the game's HUD on top), riders for it drawn by their own two folk (outside the kit's list)
  const RT = new THREE.WebGLRenderTarget(1024, 576, { samples: 4 }); RT.texture.colorSpace = THREE.SRGBColorSpace;
  const gcam = new THREE.PerspectiveCamera(62, 16 / 9, 0.05, 200);
  const sAv = makeFolk(AV, { res: 1.0 }), sGav = makeFolk(AV, { res: 1.0 }); A.scene.add(sAv.group, sGav.group); sAv.group.visible = sGav.group.visible = false;
  const hudC = document.createElement("canvas"); hudC.width = 1280; hudC.height = 720; const hudG = hudC.getContext("2d"); const hudT = new THREE.CanvasTexture(hudC); hudT.colorSpace = THREE.SRGBColorSpace;
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(D.SW, D.SH), new THREE.MeshBasicMaterial({ map: hudT, transparent: true, toneMapped: false, depthWrite: false })); m.position.copy(D.scr.position); m.position.z += 0.003; m.userData.noInk = true; D.mon.add(m); }
  D.scrM.map = RT.texture; D.scrM.needsUpdate = true;

  // ------------------------------------------------------------------ the race in 3D
  const placeCart = (cart, s, lat, o = {}) => { const q = trackAt(s, lat); cart.position.copy(q.p); cart.position.y = o.y || 0; cart.rotation.set(o.pitch || 0, -q.h + (o.yaw || 0), o.roll || 0, "YXZ"); cart.visible = true;
    const fl = cart.userData.flame; fl.visible = !!o.boost; if (o.boost) { const f = (0.8 + 0.35 * hsh(Math.floor((o.t || 0) * 30), 3)) * (o.boost === true ? 1 : o.boost); fl.scale.set(f, f, 0.8 + 0.5 * f); }
    cart.updateMatrixWorld(true); return q; };
  const railW = (cart) => cart.localToWorld(cart.userData.rail.clone());
  const sxOf = (p, cart) => { const f = V(0, 0, -1).applyQuaternion(cart.quaternion), [a] = kit.toScreen(p), [b] = kit.toScreen(p.clone().add(f)); return Math.abs(b - a) < 8 ? 1 : b > a ? 1 : -1; };
  const camBehind = (cart) => { const f = V(0, 0, -1).applyQuaternion(cart.quaternion), v = kit.cur.camera.position.clone().sub(cart.position); v.y = 0; return v.normalize().dot(f) < -0.55; };
  // a rider on the back rail: arms down to the handle ends; seen from behind, the back of the head
  const ride = (c, cart, o = {}) => { const p = railW(cart); return P(c, { pos: p, dir: o.dir ?? sxOf(p, cart), back: o.back ?? camBehind(cart), armA: [0.3, 0.45], armB: [0.3, 0.45], expr: "determined", bounce: Math.abs(Math.sin((o.t || 0) * 13)) * 0.012, ...o }); };
  const GHOST = { tint: "#8cdcff", alpha: 0.55 };
  const items = (lap, o = {}) => { A.hideItems(); const I = A.ITEMS;
    A.place(I.cans, S_CANS, 0); A.place(I.boxes, S_BOX, -LANE); A.place(I.basket, 57, 1.25); A.place(I.caution, 72, -1.3); A.place(I.gift, 64, 0);
    if (lap === 1 && !o.fizzGone) A.place(I.fizz, S_FIZZ, LANE);
    I.coins.forEach((c, i) => A.place(c, 8 + i * 1.6, LANE * (lap === 1 ? 1 : 1))); };
  const aimC = (cam, pos, look, fov) => { if (pos.y < 0.3) pos.y = 0.3; aim(cam, pos, look, fov); };
  // the chase camera (the game's view): behind and above the cart, looking down the aisle
  const chase = (cam, s, lat, o = {}) => { const b = o.back ?? 5.0, c = trackAt(s - b, lat * (o.follow ?? 0.7) + (o.side || 0)), l = trackAt(s + (o.ahead ?? 6), lat * 0.4);
    aimC(cam, c.p.add(V(0, o.up ?? 2.3, 0)), l.p.add(V(0, o.lookUp ?? 0.55, 0)), o.fov ?? 56); };
  // particles: smoke from spinning wheels, sparks from a power slide
  const C3 = (h) => new THREE.Color(h);
  const smoke = (cart, lt, k, seed = 1) => { for (let j = 0; j < 40; j++) { const age = ((lt * 1.0 + hsh(j, seed)) % 1), sd = j % 2 ? 1 : -1, p = cart.localToWorld(V(sd * 0.25, 0.06, 0.45));
      if (k <= 0) continue; A.debris.add(V(p.x + (hsh(j, 2) - 0.5) * 0.5 * (1 + age * 2), 0.08 + age * 0.9, p.z + age * 0.8 + (hsh(j, 4) - 0.5) * 0.3), C3("#c8c6cc"), k * (1 - age)); } };
  const sparks = (cart, lt, k, side = 1) => { if (k <= 0) return; for (let j = 0; j < 120; j++) { const age = ((lt * 2.2 + hsh(j, 7)) % 1) * 0.45, p = cart.localToWorld(V(side * 0.3, 0.05, 0.4)), a = hsh(j, 3) * TAU, v = 1.5 + hsh(j, 5) * 2.5;
      A.sparks.add(V(p.x + Math.cos(a) * v * age + side * age * 1.2, Math.max(0.03, 0.05 + 2.5 * hsh(j, 9) * age - 4.9 * age * age), p.z + Math.abs(Math.sin(a)) * v * age + age * 1.5), C3(["#ffd23f", "#ff8a1f", "#fff3b0"][j % 3]), 2.2 * k); } };
  const fxBegin = () => { A.sparks.clear(); A.debris.clear(); };
  const fxEnd = () => { A.sparks.done(); A.debris.done(); };

  // ------------------------------------------------------------------ overlay: the broadcast package
  const FB = "Bungee, 'Luckiest Guy', sans-serif";
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const fit = (g, text, maxW, px, fam = FB, wt = "400") => { g.font = `${wt} ${px}px ${fam}`; const w = g.measureText(text).width; if (w > maxW) { px *= maxW / w; g.font = `${wt} ${px}px ${fam}`; } return px; };
  const flash = (k, col = "#ffffff") => k > 0 && draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  // the LIVE bug, top right
  const liveBug = (lt, o = {}) => draw((g) => { const x1 = W - 56, y = 92, w = 236, h = 80; g.save();
    g.fillStyle = "#1a1522"; rr(g, x1 - w - 6, y - 6, w + 12, h + 66, 18); g.fill();
    g.fillStyle = o.replay ? "#2f8cff" : "#e8322b"; rr(g, x1 - w, y, w, h, 12); g.fill();
    if (!o.replay) { g.globalAlpha = 0.55 + 0.45 * Math.sin(lt * 6); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x1 - w + 42, y + h / 2, 15, 0, TAU); g.fill(); g.globalAlpha = 1; }
    g.font = `400 ${o.replay ? 40 : 52}px ${FB}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(o.replay ? "REPLAY" : "LIVE", x1 - w / 2 + (o.replay ? 0 : 20), y + h / 2 + 3);
    g.font = "900 26px Nunito, sans-serif"; g.fillStyle = "#ffd23f"; g.fillText("LIVING ROOM TV", x1 - w / 2, y + h + 30); g.restore(); });
  // a lower third: the name on a yellow plate, the line under it on navy; slides in from the left and stays solid
  const lowerThird = (name, sub, k, y = H * 0.6) => k > 0 && draw((g) => { const e = eo(k * 1.4), x0 = 54 - (1 - e) * 1000; g.save();
    let px = fit(g, name, W - 200, 84); const nw = Math.min(W - 108, g.measureText(name).width + 96);
    g.font = "900 46px Nunito, sans-serif"; const sw = Math.min(W - 108, g.measureText(sub).width + 70);
    g.fillStyle = "#1a1522"; rr(g, x0 - 6, y - 6, Math.max(nw, sw) + 12, 200, 20); g.fill();
    g.fillStyle = "#ffd23f"; rr(g, x0, y, nw, 116, 14); g.fill(); g.fillStyle = "#e8322b"; g.fillRect(x0, y, 22, 116);
    g.font = `400 ${px}px ${FB}`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#1a1522"; g.fillText(name, x0 + 52, y + 62);
    g.fillStyle = "#14213d"; rr(g, x0, y + 122, sw, 66, 12); g.fill(); g.font = "900 46px Nunito, sans-serif"; g.fillStyle = "#ffffff"; g.fillText(sub, x0 + 34, y + 157); g.restore(); });
  // the score strip, top left: the time to beat
  const scoreStrip = (k, label = "TIME TO BEAT", who = "WES", time = fmt(WES_T)) => k > 0 && draw((g) => { const e = eo(k * 1.6), x0 = 54 - (1 - e) * 700, y = 92; g.save();
    g.font = "900 30px Nunito, sans-serif"; g.fillStyle = "#1a1522"; rr(g, x0 - 6, y - 6, 452, 146, 18); g.fill();
    g.fillStyle = "#14213d"; rr(g, x0, y, 440, 44, 10); g.fill(); g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#ffd23f"; g.fillText(label, x0 + 20, y + 23);
    g.fillStyle = "#ffffff"; rr(g, x0, y + 48, 440, 86, 10); g.fill(); g.font = `400 52px ${FB}`; g.fillStyle = "#2f6fd8"; g.fillText(who, x0 + 20, y + 93); g.textAlign = "right"; g.fillStyle = "#1a1522"; g.fillText(time, x0 + 422, y + 93); g.restore(); });
  // the big title card
  const titleCard = (k, kChip, y = H * 0.33) => k > 0 && draw((g) => { const s = 0.7 + 0.3 * back(clamp(k * 2.2)); g.save(); g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.03);
    g.fillStyle = "#1a1522"; rr(g, -470, -190, 940, 330, 34); g.fill(); g.fillStyle = "#14213d"; rr(g, -458, -178, 916, 306, 26); g.fill(); g.fillStyle = "#e8322b"; g.fillRect(-458, 92, 916, 14);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 40px Nunito, sans-serif"; g.fillStyle = "#ffffff"; g.fillText("THE", 0, -140);
    let px = fit(g, "LIVING ROOM", 840, 124); g.lineJoin = "round"; g.lineWidth = px * 0.12; g.strokeStyle = "#1a1522"; g.strokeText("LIVING ROOM", 0, -62); g.fillStyle = "#ffd23f"; g.fillText("LIVING ROOM", 0, -62);
    px = fit(g, "WORLD CHAMPIONSHIP", 860, 70); g.fillStyle = "#ffffff"; g.fillText("WORLD CHAMPIONSHIP", 0, 34);
    if (kChip > 0) { const c = 0.5 + 0.5 * back(clamp(kChip * 2.5)); g.save(); g.translate(0, 210); g.scale(c, c); g.rotate(0.03); g.font = `400 58px ${FB}`; const w = g.measureText("LOSER DOES THE DISHES").width + 80;
      g.fillStyle = "#1a1522"; rr(g, -w / 2 - 8, -56, w + 16, 112, 56); g.fill(); g.fillStyle = "#e8322b"; rr(g, -w / 2, -48, w, 96, 48); g.fill(); g.fillStyle = "#ffffff"; g.fillText("LOSER DOES THE DISHES", 0, 4); g.restore(); }
    g.restore(); });
  // the stats graphic ("tale of the tape")
  const stats = (k, k1, k2, lt, y = H * 0.2) => k > 0 && draw((g) => { const e = eo(k * 2), x0 = 70, w = W - 140; g.save(); g.globalAlpha = 1; g.translate(0, (1 - e) * -500);
    g.fillStyle = "#1a1522"; rr(g, x0 - 8, y - 8, w + 16, 470, 30); g.fill(); g.fillStyle = "#14213d"; rr(g, x0, y, w, 454, 24); g.fill();
    g.fillStyle = "#e8322b"; rr(g, x0, y, w, 96, [24, 24, 0, 0]); g.fill(); g.font = `400 58px ${FB}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("TALE OF THE TAPE", W / 2, y + 52);
    g.textAlign = "left"; g.font = "900 50px Nunito, sans-serif"; g.fillStyle = "#ffffff"; g.fillText("GAMES PLAYED", x0 + 44, y + 170); g.fillText("CONFIDENCE", x0 + 44, y + 330);
    if (k1 > 0) { const s = 0.4 + 0.6 * back(clamp(k1 * 2.5)); g.save(); g.translate(x0 + w - 110, y + 170); g.scale(s, s); g.font = `400 110px ${FB}`; g.textAlign = "center"; g.lineWidth = 12; g.lineJoin = "round"; g.strokeStyle = "#1a1522"; g.strokeText("0", 0, 6); g.fillStyle = "#ffd23f"; g.fillText("0", 0, 6); g.restore(); }
    // the confidence bar: fills, then runs right off the end of the board
    const bx = x0 + 44, by = y + 372, bw = w - 88; g.fillStyle = "rgba(255,255,255,.16)"; rr(g, bx, by, bw, 50, 25); g.fill();
    if (k2 > 0) { const f = eo(clamp(k2 * 1.6)) * 1.0; g.fillStyle = "#3dff7a"; rr(g, bx, by, Math.min(bw, bw * f) + (f >= 1 ? 40 + 10 * Math.sin(lt * 20) : 0), 50, 25); g.fill();
      if (k2 > 0.3) { const s = 0.5 + 0.5 * back(clamp((k2 - 0.3) * 3)); g.save(); g.translate(x0 + w - 180, y + 328); g.scale(s, s); g.rotate(-0.06); g.font = `400 58px ${FB}`; g.textAlign = "center"; g.lineWidth = 9; g.lineJoin = "round"; g.strokeStyle = "#1a1522"; g.strokeText("ENORMOUS", 0, 0); g.fillStyle = "#3dff7a"; g.fillText("ENORMOUS", 0, 0); g.restore(); } }
    g.restore(); });
  // ---- the game's own on-screen things (shopping-cart-derby.html), drawn big for a phone
  // a banner: the big word in yellow with an ink edge and drop, the small line on a paper box (.banner .big / .small)
  const gBanner = (big, small, a, dur, y = H * 0.3, scale = 1) => { if (a < 0 || a > dur) return; draw((g) => { const k = clamp(a / 0.45), pop = big ? (k < 1 ? 0.3 + 0.7 * back(k) : 1) : 1, out = a > dur - 0.1 ? (dur - a) / 0.1 : 1;
    g.save(); g.translate(W / 2, y); g.scale(scale * (0.3 + 0.7 * out), scale * (0.3 + 0.7 * out)); g.textAlign = "center"; g.textBaseline = "middle";
    if (big) { g.save(); g.scale(pop, pop); let px = fit(g, big, W - 120, 200); g.lineJoin = "round"; g.fillStyle = "#1a1522"; g.fillText(big, 0, 16); g.lineWidth = 12; g.strokeStyle = "#1a1522"; g.strokeText(big, 0, 0); g.fillStyle = "#ffd23f"; g.fillText(big, 0, 0); g.restore(); }
    if (small) { const yy = big ? 160 : 0, sp = small ? clamp(a / 0.2) : 1; g.save(); g.translate(0, yy); g.scale(0.6 + 0.4 * eo(sp), 0.6 + 0.4 * eo(sp)); let px = fit(g, small, W - 220, 58, "Nunito, sans-serif", "900"); const w = g.measureText(small).width + 70, h = px + 40;
      g.fillStyle = "#1a1522"; rr(g, -w / 2, -h / 2 + 12, w, h, 22); g.fill(); g.fillStyle = "#fffdf6"; rr(g, -w / 2, -h / 2, w, h, 22); g.fill(); g.lineWidth = 7; g.strokeStyle = "#1a1522"; g.stroke(); g.fillStyle = "#1a1522"; g.fillText(small, 0, 3); g.restore(); }
    g.restore(); }); };
  // a pop text (popText: CLOSE CALL!, + FIZZ, POWER SLIDE!): pops at a point and drifts up, solid until it goes
  const popT = (text, col, a, x, y, px = 96, dur = 1.3) => { if (a < 0 || a > dur) return; draw((g) => { const k = clamp(a / 0.18), s = 0.5 + 0.5 * back(k), out = a > dur - 0.1 ? (dur - a) / 0.1 : 1;
    g.save(); g.translate(clamp(x, 80 + px * text.length * 0.33, W - 80 - px * text.length * 0.33), y - a * 70); g.scale(s * (0.4 + 0.6 * out), s * (0.4 + 0.6 * out)); g.rotate(-0.05); g.font = `400 ${px}px ${FB}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.16; g.strokeStyle = "#1a1522"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  // the lap pill (TT: 'LAP 1/2  ·  0:12.34'), top left
  const lapPill = (lap, rt) => draw((g) => { const txt = `LAP ${lap}/2  ·  ${fmt(Math.max(0, rt))}`; g.save(); g.font = "900 44px Nunito, sans-serif"; const w = g.measureText(txt).width + 64; g.fillStyle = "rgba(20,15,28,.92)"; rr(g, 54, 96, w, 76, 38); g.fill(); g.lineWidth = 5; g.strokeStyle = "rgba(255,255,255,.35)"; g.stroke();
    g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(txt, 86, 136); g.restore(); });
  // the ghost's name tag ('Best ' + fmtTime, light blue) above it
  const ghostTag = (p, k = 1, px = 54) => k > 0 && draw((g) => { const [x, y] = kit.toScreen(p); if (y < 230 || y > H * 0.7) return; g.save(); g.globalAlpha = clamp(k * 4); g.font = `800 ${px}px Nunito, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 10; g.strokeStyle = "rgba(0,0,0,.7)"; const t = "Best " + fmt(WES_T); const xx = clamp(x, 60 + g.measureText(t).width / 2, W - 60 - g.measureText(t).width / 2); g.strokeText(t, xx, y); g.fillStyle = "#bfe9ff"; g.fillText(t, xx, y); g.restore(); });
  const label = (p, text, k, col = "#ffffff", px = 72, dx = 0, dy = 0, rot = -0.05) => draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); g.font = `400 ${px}px 'Luckiest Guy'`; const hw = g.measureText(text).width / 2 + 40; ink(g, text, clamp(x + dx, hw, W - hw), y + dy, px * s, col, rot, 1); });
  const speedLines = (k, lt, cx = W / 2, cy = H * 0.5, col = "#ffffff") => k > 0.02 && draw((g) => { g.save(); g.lineCap = "round";
    for (let i = 0; i < 26; i++) { const a = (i * 2.4 + 0.3) % TAU, ph = (lt * 2.6 + hsh(i, 3)) % 1, r0 = 380 + ph * 900, len = 160 + 260 * hsh(i, 5);
      g.globalAlpha = k * 0.5 * Math.sin(ph * Math.PI); g.strokeStyle = col; g.lineWidth = 4 + 6 * hsh(i, 7); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 * 1.2); g.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len) * 1.2); g.stroke(); } g.restore(); });
  // the telestrator: a hand-drawn yellow ring (drawn on over k) and an arrow
  const ring = (x, y, rx, ry, k) => k > 0 && draw((g) => { g.save(); g.lineCap = "round"; const n = 60, end = clamp(k) * 1.08;
    for (const [lw, c] of [[22, "#1a1522"], [12, "#ffe94a"]]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); for (let i = 0; i <= n * end; i++) { const a = -2.2 + i / n * TAU, w = 1 + 0.06 * Math.sin(i * 0.4); const px = x + Math.cos(a) * rx * w, py = y + Math.sin(a) * ry * w; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); } g.restore(); });
  const arrow = (x0, y0, x1, y1, k) => k > 0 && draw((g) => { const x = lerp(x0, x1, eo(k)), y = lerp(y0, y1, eo(k)), a = Math.atan2(y1 - y0, x1 - x0); g.save(); g.lineCap = "round"; g.lineJoin = "round";
    for (const [lw, c] of [[22, "#1a1522"], [12, "#ffe94a"]]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x) / 2 + 40, (y0 + y) / 2 - 40, x, y); g.moveTo(x - Math.cos(a - 0.5) * 50, y - Math.sin(a - 0.5) * 50); g.lineTo(x, y); g.lineTo(x - Math.cos(a + 0.5) * 50, y - Math.sin(a + 0.5) * 50); g.stroke(); } g.restore(); });
  // a big keycap (the Space bar)
  const spaceKey = (x, y, press, a = 1) => a > 0 && draw((g) => { const d = press * 14, s = 0.6 + 0.4 * eo(a * 2), w = 520, h = 130; g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = "#141420"; rr(g, -w / 2, -h / 2 + 16, w, h, 26); g.fill(); g.fillStyle = "#f4f1ea"; rr(g, -w / 2 + 6, -h / 2 + d, w - 12, h - 18, 22); g.fill(); g.lineWidth = 6; g.strokeStyle = "#141420"; g.stroke();
    g.fillStyle = "#1a1522"; g.font = `400 54px ${FB}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("SPACE", 0, d - 4); g.restore(); });
  // the game's BOOST button (a red disc, filling yellow from the bottom)
  const boostBtn = (x, y, fill, a = 1, r = 120) => a > 0 && draw((g) => { const s = 0.6 + 0.4 * eo(a * 2); g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = "#1a1522"; g.beginPath(); g.arc(0, 14, r + 9, 0, TAU); g.fill(); g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); g.fillStyle = "#e8322b"; g.fillRect(-r, -r, 2 * r, 2 * r);
    const gr = g.createLinearGradient(0, r - 2 * r * fill, 0, r); gr.addColorStop(0, "#ffe45c"); gr.addColorStop(1, "#ff9a1f"); g.fillStyle = gr; g.fillRect(-r, r - 2 * r * fill, 2 * r, 2 * r * fill); g.restore();
    g.lineWidth = 10; g.strokeStyle = "#1a1522"; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.font = `400 46px ${FB}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 6; g.strokeStyle = "#1a1522"; g.strokeText("BOOST", 0, 2); g.fillStyle = "#ffffff"; g.fillText("BOOST", 0, 2); g.restore(); });
  const chip = (text, col, k, x, y, px = 64) => k > 0 && draw((g) => { const s = 0.5 + 0.5 * back(clamp(k * 2.5)); g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-0.03); px = fit(g, text, W - 200, px); const w = g.measureText(text).width + 70, h = px + 44;
    g.fillStyle = "#1a1522"; rr(g, -w / 2 - 7, -h / 2 - 7 + 8, w + 14, h + 14, h / 2); g.fill(); g.fillStyle = col; rr(g, -w / 2, -h / 2, w, h, h / 2); g.fill(); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = col === "#ffd23f" || col === "#ffffff" ? "#1a1522" : "#ffffff"; g.fillText(text, 0, 4); g.restore(); });
  // the game's logo: SHOPPING CART in red over DERBY
  const logo = (k, y) => k > 0 && draw((g) => { const s = 0.5 + 0.5 * back(clamp(k * 2.2)); g.save(); g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.fillStyle = "#fffdf6"; rr(g, -440, -150, 880, 300, 34); g.fill(); g.lineWidth = 10; g.strokeStyle = "#1a1522"; g.stroke();
    g.font = `400 88px ${FB}`; g.fillStyle = "#e8322b"; g.fillText("SHOPPING CART", 0, -55); g.font = `400 120px ${FB}`; g.fillStyle = "#1a1522"; g.fillText("DERBY", 0, 60); g.restore(); });

  // ------------------------------------------------------------------ the monitor's picture: the game at race time rt
  // st: { s, lat, gs, glat, boost, slide, lap, rt, banner: [big, small, age, dur], ghost: bool }
  const screenHud = (st) => { const g = hudG; g.clearRect(0, 0, 1280, 720);
    g.save(); g.font = "800 26px Nunito, sans-serif"; const txt = st.pre ? "LAP 1/2  ·  0:00.00" : `LAP ${st.lap}/2  ·  ${fmt(Math.max(0, st.rt))}`; const w = g.measureText(txt).width + 34; g.fillStyle = "rgba(20,15,28,.85)"; rr(g, 16, 16, w, 40, 20); g.fill(); g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(txt, 33, 37);
    // the BOOST button, bottom right
    const bx = 1180, by = 620, r = 52, f = st.fizz ?? 0.34; g.fillStyle = "#1a1522"; g.beginPath(); g.arc(bx, by + 6, r + 4, 0, TAU); g.fill(); g.save(); g.beginPath(); g.arc(bx, by, r, 0, TAU); g.clip(); g.fillStyle = "#e8322b"; g.fillRect(bx - r, by - r, 2 * r, 2 * r); g.fillStyle = "#ffc23a"; g.fillRect(bx - r, by + r - 2 * r * f, 2 * r, 2 * r * f); g.restore();
    g.font = "400 20px Bungee"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText("BOOST", bx, by + 2);
    if (st.banner) { const [big, small, a, dur] = st.banner; if (a >= 0 && a <= dur) { g.textAlign = "center"; g.textBaseline = "middle"; if (big) { g.font = "400 96px Bungee"; g.fillStyle = "#1a1522"; g.fillText(big, 640, 186); g.lineWidth = 8; g.lineJoin = "round"; g.strokeStyle = "#1a1522"; g.strokeText(big, 640, 180); g.fillStyle = "#ffd23f"; g.fillText(big, 640, 180); }
      if (small) { g.font = "800 30px Nunito, sans-serif"; const ww = g.measureText(small).width + 36; const yy = big ? 262 : 200; g.fillStyle = "#1a1522"; rr(g, 640 - ww / 2, yy - 22 + 5, ww, 48, 10); g.fill(); g.fillStyle = "#fffdf6"; rr(g, 640 - ww / 2, yy - 24, ww, 48, 10); g.fill(); g.lineWidth = 3; g.strokeStyle = "#1a1522"; g.stroke(); g.fillStyle = "#1a1522"; g.fillText(small, 640, yy + 1); } } }
    g.restore(); hudT.needsUpdate = true; };
  const renderScreen = (st, t) => {
    fxBegin(); items(st.lap || 1, { fizzGone: st.rt > 9.5 }); [nCart, gCart].forEach((c) => (c.visible = false));
    const q = placeCart(sCart, st.s, st.lat, { boost: st.boost, t, yaw: st.slide ? -0.3 : 0 }); sGhost.visible = false;
    if (st.ghost !== false) placeCart(sGhost, st.gs, st.glat, { t });
    const c = trackAt(st.s - 3.2, st.lat * 0.7), l = trackAt(st.s + 6, st.lat * 0.4); gcam.position.copy(c.p.add(V(0, 1.8, 0))); gcam.lookAt(l.p.add(V(0, 0.5, 0))); gcam.updateMatrixWorld();
    const poseS = (f, cart, o) => { f.group.visible = true; f.pose({ pos: railW(cart), dir: 1, back: true, armA: [0.62, 0.32], armB: [0.62, 0.32], expr: "determined", t, ...o }); f.face(gcam, A.sunDir); };
    poseS(sAv, sCart, {}); if (st.ghost !== false) poseS(sGav, sGhost, GHOST); else sGav.group.visible = false;
    if (st.slide) sparks(sCart, t, 1, -1); fxEnd(); A.focus(q.p); A.update(t);
    const prev = renderer.getRenderTarget(); renderer.setRenderTarget(RT); renderer.render(A.scene, gcam); renderer.setRenderTarget(prev);
    sAv.group.visible = sGav.group.visible = false; sCart.visible = sGhost.visible = false; fxBegin(); fxEnd();
    screenHud(st); };

  // ------------------------------------------------------------------ the den
  const SEAT_N = V(-1.92, 0, -1.6);   // the computer chair (in front of the monitor)
  const seatAt = (c, p, o = {}) => P(c, { pos: p, sit: 0.5, ...o });
  // where a folk's hand is (side +1: armB, -1: armA), from its pose: the same arm maths as paperfolk.js
  const handW = (c, pos, dir, arm, side = 1, roll = 0) => { const Sx = c.spec, hr = Sx.headR, bh = Sx.bh, bw = Sx.bw, legL = Sx.h - hr * 1.72 - bh, by = legL - 0.02, top = by + bh, shY = top - bh * 0.18, shX = bw * 0.44;
    const [ang, bend] = arm, L1 = bh * 0.42, L2 = bh * 0.4, ex = side * shX + side * Math.sin(ang) * L1, ey = shY - Math.cos(ang) * L1, hx = (ex + side * Math.sin(ang + bend) * L2) * dir, hy = ey - Math.cos(ang + bend) * L2;
    const x = hx * Math.cos(roll) - hy * Math.sin(roll), y = hx * Math.sin(roll) + hy * Math.cos(roll), cam = kit.cur.camera, ry = Math.atan2(cam.position.x - pos.x, cam.position.z - pos.z), r = V(Math.cos(ry), 0, -Math.sin(ry));
    return pos.clone().addScaledVector(r, x).add(V(0, y, 0)); };
  const faceCam = (o) => { const cam = kit.cur.camera; o.rotation.set(0, Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z), 0); };
  // the foam finger in a hand: P() the person first (with that arm), then this
  const foam = (c, pos, dir, arm, side = 1, tilt = 0) => { const h = handW(c, pos, dir, arm, side); D.finger.visible = true; D.finger.position.copy(h).add(V(0, 0.08, 0)); faceCam(D.finger); D.finger.rotateZ(-side * dir * 0.15 + tilt); D.finger.scale.setScalar(0.9); };
  const room = (t, o = {}) => { D.chair.rotation.y = o.swivel === true ? Math.atan2(-(kit.cur.camera.position.x - D.chair.position.x), -(kit.cur.camera.position.z - D.chair.position.z)) : (o.swivel ?? Math.PI / 2); D.finger.visible = false; D.heldSpoon.visible = false; D.spoon.visible = !o.noSpoon; D.update(t); if (o.screen) renderScreen(o.screen, t); };
  const R0 = (o = {}) => ({ fx: { grain: 0, vignette: 0.2, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY ?? H * 0.8, exposure: o.exposure });

  // race states for the monitor
  const preRace = (lt) => ({ pre: true, s: -0.6, lat: 0, gs: -0.6, glat: 0.9, lap: 1, rt: 0, ghost: false, fizz: 0.34 });
  const scrRace = (rt, o = {}) => { const s = 2 + rt * 9.4, gsx = 2 + rt * 9.6 + 6; return { s: ((s % 100) + 100) % 100 - 6, lat: 0, gs: ((gsx % 100) + 100) % 100 - 6, glat: 0.9, lap: rt > LAP1_N ? 2 : 1, rt, ...o }; };

  const SH = {
    // 1-2. We are live from the living room, and this is history! / The Living Room World Championship. Loser does the
    // dishes. (a broadcast crane over the room: Wes with a foam finger, Nora arms folded, Ziggy bouncing on the couch;
    // the title card, then LOSER DOES THE DISHES, the camera finding the kitchen sink behind them)
    hook(lt, sh, t) {
      const cam = use(D), Dd = sh.dur, k = ease(clamp(lt / Dd)), h2 = sh.L("h2");
      aimC(cam, V(lerp(1.7, 1.15, k), lerp(1.75, 1.45, k), lerp(2.6, 1.8, k)), V(lerp(-0.8, -0.7, k), lerp(1.0, 1.05, k), lerp(-1.7, -1.9, k)), 50); hand(cam, 0.01, lt); room(t, { screen: preRace(lt) });
      const wp = V(-0.45, 0, -1.0), wArm = [2.8 + 0.12 * Math.sin(lt * 7), 0.15];
      P(wes, { pos: wp, dir: 1, expr: "laugh", armB: wArm, armA: [0.6, 0.6], bounce: Math.abs(Math.sin(lt * 5)) * 0.03 }); foam(wes, wp, 1, wArm, 1);
      P(nora, { pos: V(-1.2, 0, -1.6), dir: 1, expr: "smug", armA: [1.7, 2.2], armB: [1.7, 2.2] });
      P(ziggy, { pos: V(0.05, 0, -1.55), dir: -1, expr: "laugh", armA: [2.6, 0.2], armB: [2.6, 0.2], bounce: Math.abs(Math.sin(lt * 8)) * 0.12 });
      liveBug(lt); flash(0.5 * (1 - lt / 0.2));
      D.banner.visible = lt < h2 - 0.05; titleCard(clamp((lt - h2 + 0.1) / 0.5), clamp((lt - wordAt(sh, "h2", /^loser/i, 0.7) + 0.05) / 0.4), H * 0.3);
      return R0({ capY: H * 0.8 });
    },

    // 3. Tonight's event: Shopping Cart Derby. Time Trial. Cereal Aisle. (into the game: a flight down the Cereal Aisle to
    // the start line, the game's logo, then two chips)
    event(lt, sh, t) {
      const cam = use(A), Dd = sh.dur, k = ease(clamp(lt / Dd)); fxBegin(); items(1); fxEnd(); A.update(t);
      const q = placeCart(nCart, START + 2.5, 0, { t });
      const c = trackAt(lerp(0.6, 0.9, k), lerp(0.5, 0.35, k)); aimC(cam, c.p.add(V(0, lerp(2.0, 1.6, k), 0)), trackAt(lerp(16, 12, k), 0).p.add(V(0, lerp(0.9, 0.55, k), 0)), 54); A.focus(q.p);
      // the camera is behind the cart: the rider's back
      ride(av, nCart, { t, expr: "grin" });
      const ws = wordAt(sh, "s1", /^shopping/i, 0.3), wt = wordAt(sh, "s1", /^time/i, 0.6), wc = wordAt(sh, "s1", /^trial/i, 0.85);
      logo(clamp((lt - ws + 0.1) / 0.4), H * 0.21);
      chip("TIME TRIAL", "#ffd23f", clamp((lt - wt) / 0.3), W / 2, H * 0.36, 72); chip("CEREAL AISLE · 2 LAPS", "#2f8cff", clamp((lt - wc - 0.35) / 0.3), W / 2, H * 0.445, 64);
      liveBug(lt);
      return R0({ capY: H * 0.8 });
    },

    // 4. First up: Wes. Dad. Extremely confident. (Wes in the chair, cap on backwards, cracking his knuckles; the lower third)
    wes(lt, sh, t) {
      const cam = use(D), Dd = sh.dur, k = ease(clamp(lt / Dd));
      aimC(cam, V(lerp(0.45, 0.2, k), lerp(1.35, 1.3, k), lerp(0.25, 0.05, k)), V(-2.15, 0.85, -1.75), 52); hand(cam, 0.006, lt); room(t, { screen: preRace(lt), swivel: true });
      const wd = wordAt(sh, "s2", /^wes/i, 0.3), ex = wordAt(sh, "s2", /^extremely/i, 0.7), crack = lt > ex - 0.1;
      seatAt(wes, SEAT_N, { dir: 1, expr: crack ? "smug" : "grin", armA: crack ? [2.0 + 0.2 * Math.sin(lt * 18), 1.9] : [0.9, 0.6], armB: crack ? [2.0 + 0.2 * Math.sin(lt * 18 + 1), 1.9] : [1.2, 0.5], look: [0.5, 0] });
      P(ziggy, { pos: V(-1.25, 0, -2.75), dir: -1, expr: "happy", armA: [2.5, 0.2], armB: [2.6, 0.2], bounce: Math.abs(Math.sin(lt * 7)) * 0.05 });
      lowerThird("WES · DAD", "EXTREMELY CONFIDENT", clamp((lt - wd + 0.1) / 0.6), H * 0.6);
      liveBug(lt);
      return R0({ capY: H * 0.82, post: dofTo(head(wes), 0.0005, 0.005) });
    },

    // 5. He boosts right on green. Rocket start! (the game: 1 / BOOST ON GREEN!, GO!, ROCKET START!)
    dadrun(lt, sh, t) {
      const cam = use(A), Dd = sh.dur, gr = wordAt(sh, "s3", /^green/i, 0.5) - 0.05, rt = lt - gr;   // GO is on "green"
      fxBegin(); items(1);
      const s = START + (rt < 0 ? 0 : rt < 1.4 ? rt * rt * 2.6 + rt * 3.5 : 1.4 * 1.4 * 2.6 + 1.4 * 3.5 + (rt - 1.4) * 11), boost = rt >= 0.05 && rt < 1.45;
      const q = placeCart(nCart, s, 0, { boost, t, pitch: boost ? -0.04 : 0 }); if (rt > 0 && rt < 0.6) smoke(nCart, lt, 0.5 * (1 - rt / 0.6), 3); fxEnd(); A.update(t); A.focus(q.p);
      if (rt < 0) aimC(cam, trackAt(START - 3.0, 0.5).p.add(V(0, 1.2, 0)), trackAt(START + 3, 0).p.add(V(0, 0.75, 0)), 52);
      else chase(cam, s, 0, { back: lerp(2.8, 3.6, clamp(rt)), up: 1.3, fov: lerp(52, 64, sm(0, 0.4, rt)) });
      if (rt > 0) shake(cam, 0.025 * clamp(1 - rt / 1.2), lt);
      ride(av, nCart, { t, expr: rt > 0 ? "laugh" : "determined" });
      lapPill(1, rt); liveBug(lt);
      if (rt < 0) gBanner("1", "BOOST ON GREEN!", rt + 1, 1.0, H * 0.3);
      else if (rt < 0.22) gBanner("GO!", "", rt, 0.22, H * 0.3);
      else gBanner("", "ROCKET START!", rt - 0.22, 1.6, H * 0.3, 1.25);
      if (boost) speedLines(0.8, lt);
      return R0({ capY: H * 0.8 });
    },

    // 6. Fifty-six point three one! Dad is dancing! (the game: 0:56.31, FINISHED!; then Wes dancing with the foam finger)
    dadtime(lt, sh, t) {
      const Dd = sh.dur, dd = wordAt(sh, "s4", /^dad/i, 0.6) - 0.15;
      if (lt < dd) { const cam = use(A); fxBegin(); items(2); const s = -3 + lt * 10; const q = placeCart(nCart, s, 0.3, { t }); fxEnd(); A.update(t); A.focus(q.p);
        A.finish.visible = false; aimC(cam, trackAt(3.5, -1.4).p.add(V(0, 1.1, 0)), q.p.clone().add(V(0, 1.35, 0)), 52); ride(av, nCart, { t, expr: "laugh", armB: [2.6, 0.2], back: false, pos: railW(nCart).add(V(0, 0.13, 0)) });
        lapPill(2, WES_T); liveBug(lt); gBanner(fmt(WES_T), "FINISHED!", lt + 0.3, 3, H * 0.3); return R0({ capY: H * 0.8 }); }
      const l = lt - dd, cam = use(D), k = ease(clamp(l / (Dd - dd)));
      aimC(cam, V(lerp(0.75, 0.6, k), lerp(1.35, 1.3, k), lerp(1.0, 0.75, k)), V(-1.3, 1.0, -1.6), 48); room(t, { screen: { ...scrRace(WES_T), s: 3, gs: -50, ghost: false, lap: 2, banner: [fmt(WES_T), "FINISHED!", 1, 3] } }); D.banner.visible = false;
      const wp = V(-0.85, 0, -1.15), ph = l * 7.5, arm = [2.4 + 0.5 * Math.sin(ph), 0.3 + 0.3 * Math.sin(ph * 2)];
      P(wes, { pos: wp.clone().add(V(0.12 * Math.sin(ph * 0.5), 0, 0)), dir: Math.sin(ph * 0.5) > 0 ? 1 : -1, expr: "laugh", armB: arm, armA: [2.4 + 0.5 * Math.sin(ph + Math.PI), 0.3], bounce: Math.abs(Math.sin(ph)) * 0.08, tilt: 0.12 * Math.sin(ph) }); foam(wes, wp.clone().add(V(0.12 * Math.sin(ph * 0.5), Math.abs(Math.sin(ph)) * 0.08, 0)), Math.sin(ph * 0.5) > 0 ? 1 : -1, arm, 1);
      P(nora, { pos: V(-1.75, 0, -2.2), dir: 1, expr: "smile", armA: [1.7, 2.2], armB: [1.7, 2.2] });
      P(ziggy, { pos: V(0.05, 0, -1.7), dir: -1, expr: "laugh", armA: [2.6, 0.2], armB: [2.4, 0.3], bounce: Math.abs(Math.sin(ph + 1)) * 0.08 });
      scoreStrip(clamp(l / 0.4), "TIME TO BEAT"); liveBug(lt);
      return R0({ capY: H * 0.82 });
    },

    // 7. And now, Nora. Mom. She has never played a video game. (Nora in the chair, holding the mouse up to look at it)
    nora(lt, sh, t) {
      const cam = use(D), Dd = sh.dur, k = ease(clamp(lt / Dd));
      aimC(cam, V(lerp(0.4, 0.15, k), lerp(1.3, 1.25, k), lerp(0.2, 0.0, k)), V(-2.15, 0.88, -1.75), 50); hand(cam, 0.006, lt); room(t, { screen: preRace(lt), swivel: true });
      const nw = wordAt(sh, "s5", /^nora/i, 0.25), nv = wordAt(sh, "s5", /^never/i, 0.7);
      seatAt(nora, SEAT_N, { dir: 1, expr: lt > nv ? "surprised" : "smile", armB: lt > nv ? [2.2, 0.9] : [1.2, 0.5], armA: [0.9, 0.6], props: lt > nv ? { B: "mouse" } : {}, look: lt > nv ? [0.4, 0.4] : [0.5, 0] });
      lowerThird("NORA · MOM", "FIRST GAME. EVER.", clamp((lt - nw + 0.1) / 0.6), H * 0.6);
      scoreStrip(1); liveBug(lt);
      return R0({ capY: H * 0.82, post: dofTo(head(nora), 0.0005, 0.005) });
    },

    // 8. Games played: zero. Confidence: enormous. (close on Nora, cracking her knuckles; the tale of the tape)
    tape(lt, sh, t) {
      const cam = use(D), Dd = sh.dur, k = ease(clamp(lt / Dd));
      const hp = SEAT_N.clone().add(V(0, 0.5 + NORA.bh + NORA.headR * 0.6, 0));
      aimC(cam, hp.clone().add(V(lerp(2.1, 1.95, k), lerp(0.0, -0.03, k), lerp(1.15, 1.05, k))), hp.clone().add(V(0, -0.5, 0)), 46); room(t, { screen: preRace(lt), swivel: true });
      const z = wordAt(sh, "s6", /^zero/i, 0.35), en = wordAt(sh, "s6", /^enormous/i, 0.85), crack = lt > en - 0.2;
      seatAt(nora, SEAT_N, { dir: 1, expr: crack ? "determined" : "smile", armA: crack ? [2.0 + 0.2 * Math.sin(lt * 18), 1.9] : [0.9, 0.6], armB: crack ? [2.0 + 0.2 * Math.sin(lt * 18 + 1), 1.9] : [1.2, 0.5], look: [0.6, 0.05] });
      stats(clamp(lt / 0.35), clamp((lt - z + 0.05) / 0.4), clamp((lt - en + 0.3) / 0.8), lt, H * 0.43);
      liveBug(lt);
      return R0({ capY: H * 0.82, post: dofTo(hp, 0.0006, 0.006) });
    },

    // 9. In Time Trial, she races his best run, as a ghost! (the game: her cart on the line, his ghost beside it, Best 0:56.31)
    ghost(lt, sh, t) {
      const cam = use(A), Dd = sh.dur, k = ease(clamp(lt / Dd)), gw = wordAt(sh, "s7", /^ghost/i, 0.85); fxBegin(); items(1); fxEnd(); A.update(t); A.finish.visible = false;
      const q = placeCart(nCart, START, -0.75, { t }), gq = placeCart(gCart, START, 0.75, { t }); A.focus(q.p);
      const a = lerp(0.75, 0.1, k), C = trackAt(START, 0).p; aimC(cam, C.clone().add(V(Math.sin(a) * 5.2, lerp(2.0, 2.3, k), 5.2 * Math.cos(a))), C.clone().add(V(0, 0.75, -0.4)), 52);
      ride(av, nCart, { t, expr: "determined" }); ride(gav, gCart, { t, ...GHOST, expr: "smug" });
      const gh = gCart.localToWorld(V(0, 1.75, 0.5)); ghostTag(gh, clamp((lt - 0.3) / 0.3));
      label(nCart.localToWorld(V(0, 1.75, 0.5)), "MOM", clamp((lt - 0.2) / 0.3), "#ff8ab0", 74, 0, 0);
      if (lt > gw - 0.15) chip("DAD'S BEST RUN, AS A GHOST", "#bfe9ff", (lt - gw + 0.15) / 0.3, W / 2, H * 0.17, 60);
      lapPill(1, 0); liveBug(lt);
      return R0({ capY: H * 0.8 });
    },

    // 10. Oh no, she boosted too early! The wheels are spinning! (3, the press: TOO EARLY! WHEELS SPINNING; GO, and the
    // ghost is gone while her wheels smoke)
    early(lt, sh, t) {
      const cam = use(A), Dd = sh.dur, eb = wordAt(sh, "s8", /^early/i, 0.4), wh = wordAt(sh, "s8", /^wheels/i, 0.7);
      const rt = tmap([[0, -3.1], [eb - 0.3, -2.9], [wh, 0.0], [Dd, (Dd - wh) * 0.9]])(lt);
      fxBegin(); items(1);
      const sN = START + (rt < 0 ? 0 : rt < 0.9 ? rt * 0.6 : 0.54 + (rt - 0.9) * 2.5 + (rt - 0.9) ** 2 * 1.5), sG = START + (rt < 0 ? 0 : (rt < 1.4 ? rt * rt * 2.6 + rt * 3.5 : 1.4 * 1.4 * 2.6 + 1.4 * 3.5 + (rt - 1.4) * 11));
      const q = placeCart(nCart, sN, -0.75, { t, roll: rt > -2.9 && rt < 0.9 ? Math.sin(lt * 60) * 0.02 : 0 }); placeCart(gCart, sG, 0.75, { t });
      if (rt > -2.9 && rt < 1.0) smoke(nCart, lt, 0.9, 5); fxEnd(); A.update(t); A.focus(q.p);
      chase(cam, sN, -0.75, { back: 4.6, up: 2.0, follow: 0.4, ahead: 6, fov: 54 }); if (rt > -2.9 && rt < 1) shake(cam, 0.012, lt);
      ride(av, nCart, { t, expr: "shock", sweat: 1 }); ride(gav, gCart, { t, ...GHOST, expr: "laugh" });
      ghostTag(gCart.localToWorld(V(0, 1.75, 0.5)), 1);
      lapPill(1, rt); liveBug(lt);
      // the countdown banners, the press that came too soon, GO
      if (rt < -2.9) gBanner("3", "", rt + 3, 0.8, H * 0.3);
      else if (rt < -0.4) gBanner("", "TOO EARLY! WHEELS SPINNING", rt + 2.9, 2.5, H * 0.3, 1.15);
      else if (rt >= 0) gBanner("GO!", "", rt, 0.9, H * 0.3);
      return R0({ capY: H * 0.8 });
    },

    // 11. Dad is already celebrating. (the couch: Wes feet up, foam finger, the ghost far ahead on the monitor)
    couch(lt, sh, t) {
      const cam = use(D), Dd = sh.dur, k = ease(clamp(lt / Dd));
      aimC(cam, V(lerp(-0.7, -0.5, k), lerp(1.3, 1.25, k), lerp(-0.35, -0.3, k)), V(2.0, 0.98, -1.3), 46); hand(cam, 0.006, lt); room(t, { screen: { s: 12 + lt * 6, lat: -0.7, gs: 40 + lt * 9, glat: 0.7, lap: 1, rt: 3.2 + lt, fizz: 0 } });
      const ws = D.couchSeat(1), zs = D.couchSeat(0), arm = [2.6 + 0.15 * Math.sin(lt * 8), 0.2];
      seatAt(wes, ws, { dir: -1, expr: "laugh", armB: arm, armA: [1.6, 2.0], tilt: -0.15, bounce: Math.abs(Math.sin(lt * 8)) * 0.02 }); foam(wes, ws.clone().add(V(0, 0.35, 0)), -1, arm, 1);
      seatAt(ziggy, zs, { dir: -1, expr: "happy", armA: [0.9, 0.5], armB: [1.1, 0.4], look: [-0.5, 0] });
      scoreStrip(1); liveBug(lt);
      return R0({ capY: H * 0.82, post: dofTo(head(wes), 0.0005, 0.005) });
    },

    // 12. But wait! She grabs the fizz! Power slide into the bend! (the game: the FIZZ can, + FIZZ; into the bend sideways,
    // sparks, POWER SLIDE!)
    fizz(lt, sh, t) {
      const cam = use(A), Dd = sh.dur, wf = wordAt(sh, "s10", /^fizz/i, 0.45), wp = wordAt(sh, "s10", /^slide/i, 0.8);
      const s = tmap([[0, S_FIZZ - 5.5], [wf, S_FIZZ], [wp, 40], [Dd, 40 + (Dd - wf) * 1.5 + (Dd - wp) * 6]])(lt), got = lt > wf, slide = lt > wp - 0.45;
      const lat = lerp(0.2, LANE, sm(0, wf, lt)) * (1 - sm(wp - 0.5, wp + 0.4, lt)) + sm(wp - 0.5, wp + 0.4, lt) * 0.4;
      fxBegin(); items(1, { fizzGone: got }); if (!got) { const f = A.ITEMS.fizz; f.position.y = 0; }
      const q = placeCart(nCart, s, lat, { t, yaw: slide ? -0.42 * sm(wp - 0.45, wp, lt) : 0, roll: slide ? 0.05 : 0 }); placeCart(gCart, s + 9 - lt * 0.6, 0.75, { t });
      if (slide) sparks(nCart, lt, 1, 1); fxEnd(); A.update(t); A.focus(q.p);
      if (lt < wf + 0.35) chase(cam, s, lat, { fov: 56 });
      else { const kk = ease(clamp((lt - wf - 0.35) / 0.7)), c = trackAt(s - lerp(5.0, 2.6, kk), lat * lerp(0.7, 1, kk) - lerp(0, 2.6, kk)); aimC(cam, c.p.add(V(0, lerp(2.3, 1.6, kk), 0)), nCart.localToWorld(V(0, 0.7, 0.1)).add(trackAt(s, 0).f.multiplyScalar(lerp(6, 0.3, kk))), 56); }
      ride(av, nCart, { t, expr: slide ? "grin" : got ? "happy" : "determined" }); ride(gav, gCart, { t, ...GHOST });
      const rt = 9.6 + (lt - wf); lapPill(1, rt); liveBug(lt);
      if (got && !slide) { const [x, y] = kit.toScreen(q.p.clone().add(V(0, 1.6, 0))); popT("+ FIZZ", "#ffd23f", lt - wf, x, Math.min(y, H * 0.42), 104); }
      if (slide) popT("POWER SLIDE!", "#ffffff", lt - wp + 0.1, W / 2, H * 0.3, 104, 1.6);
      return R0({ capY: H * 0.8 });
    },

    // 13. Final lap! She's level with the ghost! (the game: over the line under CHECKOUT, side by side; FINAL LAP, Lap time)
    final(lt, sh, t) {
      const cam = use(A), Dd = sh.dur, fl = wordAt(sh, "s13", /^final/i, 0.1) - 0.05, rt = LAP1_N + (lt - fl) * 0.85;
      fxBegin(); items(2); const s = (rt - LAP1_N) * 10.2, q = placeCart(nCart, s, -0.75, { t }); placeCart(gCart, s + 0.45, 0.75, { t }); fxEnd(); A.update(t); A.focus(q.p);
      const k = ease(clamp(lt / Dd)), mid = trackAt(s, 0).p; aimC(cam, trackAt(s - lerp(5.4, 4.8, k), 0).p.add(V(0, lerp(2.4, 2.2, k), 0)), mid.clone().add(V(0, 0.5, 0)).add(trackAt(s, 0).f.multiplyScalar(4)), 54);
      ride(av, nCart, { t, expr: "determined" }); ride(gav, gCart, { t, ...GHOST, expr: "smug" });
      const lv = wordAt(sh, "s13", /^level/i, 0.7) - 0.15, bd = Math.max(1.3, (lv - fl) * 0.85);
      lapPill(rt >= LAP1_N ? 2 : 1, rt); liveBug(lt);
      gBanner("FINAL LAP", "Lap time " + fmt(LAP1_N), rt - LAP1_N, bd, H * 0.3);
      if (rt - LAP1_N > bd) { ghostTag(gCart.localToWorld(V(0, 1.65, 0.5)), 1); label(nCart.localToWorld(V(0, 1.65, 0.5)), "MOM", 1, "#ff8ab0", 64, 0, 0); chip("LEVEL!", "#3dff7a", (rt - LAP1_N - bd) / 0.3, W / 2, H * 0.3, 90); }
      return R0({ capY: H * 0.8 });
    },

    // 14. Close call! Close call! (the game: between the cans and the boxes, both pass within inches: CLOSE CALL! twice)
    close(lt, sh, t) {
      const cam = use(A), Dd = sh.dur, c1 = wordAt(sh, "s11", /^close/i, 0.15);
      const s = S_CANS - 0.5 + (lt - c1) * 9.6, rt = 30.6 + lt; fxBegin(); items(2);
      const q = placeCart(nCart, s, -0.74, { t }); placeCart(gCart, s + 0.3 - lt * 0.1, 0.95, { t }); fxEnd(); A.update(t); A.focus(q.p);
      chase(cam, s, -0.74, { back: 5.6, up: 3.1, follow: 0.4, ahead: 4, lookUp: 0.0, fov: 56 }); hand(cam, 0.01, lt);
      ride(av, nCart, { t, expr: lt > c1 ? "grimace" : "determined", sweat: lt > c1 ? 1 : 0 }); ride(gav, gCart, { t, ...GHOST });
      lapPill(2, rt); liveBug(lt);
      const p1 = c1 + (0.5 / 9.6), p2 = c1 + ((S_BOX + 0.5 - S_CANS) / 9.6);
      popT("CLOSE CALL!", "#7be36a", lt - p1, W * 0.5, H * 0.3, 110, Dd);
      popT("CLOSE CALL!", "#7be36a", lt - p2, W * 0.5, H * 0.43, 110, Dd);
      return R0({ capY: H * 0.8 });
    },

    // 15. Let's see that again. Inches from the cans. Inches! (instant replay: slow motion from high up, the telestrator
    // ring round her wheel and the cans, an arrow, INCHES!)
    replay(lt, sh, t) {
      const cam = use(A), Dd = sh.dur, wi = wordAt(sh, "s12", /^inches/i, 0.5), fz = wi - 0.2;
      const tt = Math.min(lt, fz), s = S_CANS - 2.2 + tt * (2.2 / fz);
      fxBegin(); items(2); const q = placeCart(nCart, s, -0.74, { t: tt }); placeCart(gCart, s + 0.2, 0.95, { t: tt }); fxEnd(); A.update(t); A.focus(q.p);
      const cp = trackAt(S_CANS + 2.8, 1.9).p.add(V(0, 2.05, 0)); aimC(cam, cp, trackAt(S_CANS - 0.3, -0.4).p.add(V(0, 0.65, 0)), 46); cam.updateMatrixWorld();
      ride(av, nCart, { t: tt, expr: "grimace", sweat: 1, pos: railW(nCart).add(V(0, 0.13, 0)) }); ride(gav, gCart, { t: tt, ...GHOST });
      flash(0.7 * (1 - lt / 0.2), "#bfe9ff");
      draw((g) => { g.save(); g.fillStyle = "rgba(20,30,70,.18)"; g.fillRect(0, 0, W, H); g.restore(); });
      kit.draw((g) => { g.save(); g.font = `400 64px ${FB}`; g.textAlign = "left"; g.textBaseline = "middle"; const x = 54, y = 120; g.fillStyle = "#1a1522"; rr(g, x - 6, y - 50, W - 96, 100, 20); g.fill(); g.fillStyle = "#2f8cff"; rr(g, x, y - 44, W - 108, 88, 16); g.fill(); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.fillText("◀◀ INSTANT REPLAY", W / 2, y + 4); g.restore(); });
      if (lt > fz) { const l = lt - fz, wheel = nCart.localToWorld(V(0.3, 0.1, -0.4)), cans = A.ITEMS.cans.position.clone().add(V(0, 0.4, 0)), mid = wheel.clone().lerp(cans, 0.5);
        const [mx, my] = kit.toScreen(mid), [ax, ay] = kit.toScreen(wheel), [bx, by] = kit.toScreen(cans), rx = Math.max(150, Math.abs(bx - ax) * 0.75 + 90), ry = Math.max(120, Math.abs(by - ay) * 0.75 + 80);
        ring(mx, my, rx, ry, l / 0.45); arrow(170, H * 0.3, clamp(mx - rx * 0.7, 120, W - 120), my - ry * 0.7, (l - 0.35) / 0.3);
        if (lt > wi) { const s2 = 0.5 + 0.5 * back(clamp((lt - wi) / 0.3)); draw((g) => { g.save(); g.translate(W / 2, H * 0.2); g.scale(s2, s2); ink(g, "INCHES!", 0, 0, 150, "#ffe94a", -0.06, 1); g.restore(); }); } }
      return R0({ capY: H * 0.8, fx: { vignette: 0.35 } });
    },

    // 16. One boost left... she's going for it! (slow motion in the den: Nora's face lit by the screen, the room frozen
    // behind her; the BOOST button a third full; the Space bar goes down)
    slowmo(lt, sh, t) {
      const cam = use(D), Dd = sh.dur, k = ease(clamp(lt / Dd)), go = wordAt(sh, "s14", /^going/i, 0.75), press = lt > go;
      const hp = SEAT_N.clone().add(V(0, 0.5 + NORA.bh + NORA.headR * 0.6, 0));
      aimC(cam, hp.clone().add(V(lerp(-0.6, -0.56, k), lerp(-0.02, -0.06, k), lerp(1.95, 1.7, k))), hp.clone().add(V(0, -0.2, 0)), lerp(50, 44, k));
      room(t, { swivel: true, screen: { s: 60 + lt * 0.8, lat: 0, gs: 60.6 + lt * 0.8, glat: 0.9, lap: 2, rt: 53.2 + lt * 0.3, fizz: 0.34, boost: press } }); D.banner.visible = false;
      seatAt(nora, SEAT_N, { dir: -1, expr: press ? "grin" : "determined", sweat: press ? 0 : 1, armA: [1.3, 0.8], armB: [1.3, 0.8], look: [-0.5, -0.15] });
      P(wes, { pos: V(-0.4, 0, -1.9), dir: -1, expr: "shock", armA: [2.2, 1.6], armB: [2.2, 1.6] }); P(ziggy, { pos: V(0.1, 0, -1.3), dir: -1, expr: "surprised", armA: [2.6, 0.2], armB: [2.6, 0.2] });
      if (!press) kit.sweat(head(nora).add(V(-0.2, 0.1, 0)), lt, 1);
      boostBtn(W - 160, H * 0.69, 0.34, clamp((lt - 0.2) / 0.3), 104);
      label(V(0, 0, 0), "", 0); spaceKey(W / 2 - 120, H * 0.66, press ? 1 : 0, clamp((lt - 0.4) / 0.3));
      liveBug(lt);
      draw((g) => { g.save(); g.font = `400 52px ${FB}`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#1a1522"; rr(g, 48, 86, 420, 90, 18); g.fill(); g.fillStyle = "#ffffff"; rr(g, 54, 92, 408, 78, 14); g.fill(); g.fillStyle = "#1a1522"; g.fillText("SLOW-MO", 84, 134); g.restore(); });
      if (press) flash(0.4 * (1 - (lt - go) / 0.25));
      return R0({ capY: H * 0.8, post: dofTo(head(nora), 0.0008, 0.008), fx: { vignette: 0.45 } });
    },

    // 17-18. Fifty-six point one nine! She beats him! (the game: the last boost, over the line a cart-length ahead of the
    // ghost; 0:56.19 BRONZE MEDAL!; confetti)
    finish(lt, sh, t) {
      const cam = use(A), Dd = sh.dur, fn = wordAt(sh, "s15", /^fifty/i, 0.1) - 0.35, rt = NORA_T + (lt - fn) * (lt < fn ? 0.8 : 1);
      const dist = (x) => x < 0 ? x * 13.5 : 13.5 * (1 - Math.exp(-x * 2.4)) / 2.4;   // she brakes after the line
      fxBegin(); items(1, { fizzGone: true }); const s = dist(rt - NORA_T), q = placeCart(nCart, s, -0.5, { t, boost: rt < NORA_T + 0.3, pitch: -0.03 }), gs = dist(rt - NORA_T - 0.12) - 0.1; placeCart(gCart, gs, 0.8, { t }); fxEnd(); A.update(t); A.focus(q.p); A.finish.visible = false;
      const sc = Math.min(s + 6.5, 8.5); aimC(cam, trackAt(sc, -1.5).p.add(V(0, 2.3, 0)), q.p.clone().add(V(0, 1.3, 0)), 54); if (rt < NORA_T + 0.4) shake(cam, 0.02, lt);
      ride(av, nCart, { t, back: false, pos: railW(nCart).add(V(0, 0.13, 0)), expr: rt > NORA_T ? "laugh" : "determined", armB: rt > NORA_T + 0.3 ? [2.7, 0.2] : [0.62, 0.32] }); ride(gav, gCart, { t, ...GHOST, back: false, expr: "shock" });
      if (rt < NORA_T + 0.5) speedLines(0.8, lt);
      if (rt > NORA_T) kit.confetti(rt - NORA_T, 1);
      lapPill(2, Math.min(rt, NORA_T)); liveBug(lt);
      gBanner(fmt(NORA_T), "BRONZE MEDAL!", rt - NORA_T, 9, H * 0.27);
      const bt = wordAt(sh, "s15", /^beats/i, 0.8); if (lt > bt - 0.1) chip("BY 0.12 SECONDS", "#3dff7a", (lt - bt + 0.1) / 0.3, W / 2, H * 0.415, 70);
      return R0({ capY: H * 0.8 });
    },

    // 19. And a bronze medal! Unbelievable scenes! (the den: Nora up out of the chair, Ziggy on the couch, Wes clapping)
    medal(lt, sh, t) {
      const cam = use(D), Dd = sh.dur, k = ease(clamp(lt / Dd));
      aimC(cam, V(lerp(1.2, 0.95, k), lerp(1.45, 1.35, k), lerp(1.6, 1.1, k)), V(-1.2, 1.05, -1.7), 50); hand(cam, 0.012, lt); room(t, { screen: { ...scrRace(NORA_T), s: 4, gs: 2.2, glat: 0.8, lat: -0.5, lap: 2, rt: NORA_T, banner: [fmt(NORA_T), "BRONZE MEDAL!", 1, 3] } }); D.banner.visible = false;
      const ph = lt * 8;
      P(nora, { pos: V(-1.35, 0, -1.45), dir: 1, expr: "laugh", armA: [2.8, 0.15], armB: [2.8, 0.15], bounce: Math.abs(Math.sin(ph)) * 0.14 });
      P(ziggy, { pos: V(-1.8, 0, -1.3), dir: 1, expr: "laugh", armA: [2.7, 0.2], armB: [2.6, 0.2], bounce: Math.abs(Math.sin(ph + 1)) * 0.16 });
      const clap = Math.abs(Math.sin(lt * 14)), wp = V(-0.95, 0, -2.0);
      P(wes, { pos: wp, dir: -1, expr: lt < 0.8 ? "shock" : "smile", armA: lt < 0.8 ? [2.6, 1.9] : [1.6, 1.3 + clap * 0.5], armB: lt < 0.8 ? [2.6, 1.9] : [1.6, 1.3 + clap * 0.5] });
      kit.confetti(lt + 1, 1);
      draw((g) => { const s = 0.6 + 0.4 * back(clamp(lt / 0.4)); g.save(); g.translate(W / 2, H * 0.28); g.scale(s, s); g.rotate(-0.04); g.fillStyle = "#1a1522"; g.beginPath(); g.arc(0, 0, 150, 0, TAU); g.fill();
        g.fillStyle = "#cd7f32"; g.beginPath(); g.arc(0, 0, 136, 0, TAU); g.fill(); g.fillStyle = "#e8a060"; g.beginPath(); g.arc(0, 0, 104, 0, TAU); g.fill(); g.font = `400 54px ${FB}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1a1522"; g.fillText("3RD", 0, -18); g.font = "900 30px Nunito"; g.fillText("BRONZE", 0, 30);
        g.fillStyle = "#e8322b"; g.beginPath(); g.moveTo(-70, -126); g.lineTo(-120, -260); g.lineTo(-40, -260); g.lineTo(0, -140); g.lineTo(40, -260); g.lineTo(120, -260); g.lineTo(70, -126); g.closePath(); g.fill(); g.lineWidth = 8; g.strokeStyle = "#1a1522"; g.stroke(); g.restore(); });
      scoreStrip(1, "NEW BEST", "NORA", fmt(NORA_T)); liveBug(lt);
      return R0({ capY: H * 0.82 });
    },

    // 20. Dad takes the long walk to the sink. (from the kitchen: Wes walking slowly toward us, cap off his head, the family
    // cheering behind him; THE LONG WALK)
    walk(lt, sh, t) {
      const cam = use(D), Dd = sh.dur, k = ease(clamp(lt / Dd));
      const w0 = V(0.4, 0, -0.6), w1 = V(1.75, 0, -3.55), wk = clamp(lt / (Dd + 0.4)), wp = w0.clone().lerp(w1, wk);
      aimC(cam, V(lerp(3.3, 3.25, k), lerp(1.35, 1.3, k), lerp(-4.15, -4.2, k)), wp.clone().add(V(0, 0.8, 0)), 46); room(t, { screen: { ...scrRace(NORA_T), s: 4, gs: 2.2, glat: 0.8, lat: -0.5, lap: 2, rt: NORA_T, banner: [fmt(NORA_T), "BRONZE MEDAL!", 1, 3] } });
      P(wes, { pos: wp, dir: -1, walk: lt * 1.2, amt: 0.6, expr: "sad", armA: [0.2, 0.2], armB: [0.2, 0.2] });
      P(nora, { pos: V(-0.9, 0, -0.9), dir: 1, expr: "laugh", armA: [2.6, 0.2], armB: [2.7, 0.2], bounce: Math.abs(Math.sin(lt * 7)) * 0.08 });
      P(ziggy, { pos: V(-0.25, 0, -0.35), dir: 1, expr: "laugh", armA: [2.6, 0.2], armB: [1.2, 1.2], bounce: Math.abs(Math.sin(lt * 7 + 1)) * 0.08 });
      lowerThird("THE LONG WALK", "LOSER DOES THE DISHES", clamp((lt - 0.3) / 0.6), H * 0.63);
      liveBug(lt);
      return R0({ capY: H * 0.82, post: dofTo(wp.clone().add(V(0, 1.2, 0)), 0.0005, 0.005) });
    },

    // 21. Tonight's dishes... one spoon. (down into the sink: one spoon; the graphic; then his face)
    spoon(lt, sh, t) {
      const cam = use(D), Dd = sh.dur, os = wordAt(sh, "s17", /^one/i, 0.6) - 0.1; room(t);
      const sp = D.SINK.clone().add(V(0.02, -0.17, 0.03));
      if (lt < os + 0.9) { const k = ease(clamp(lt / (os + 0.9))); aimC(cam, sp.clone().add(V(lerp(-0.04, -0.02, k), lerp(1.05, 0.68, k), lerp(0.26, 0.16, k))), sp.clone().add(V(0, 0, -0.04)), 46);
        if (lt > os) chip("TONIGHT'S DISHES: 1 SPOON", "#ffd23f", (lt - os) / 0.3, W / 2, H * 0.3, 64);
        else chip("TONIGHT'S DISHES:", "#ffffff", (lt - 0.2) / 0.3, W / 2, H * 0.3, 64);
        liveBug(lt); return R0({ capY: H * 0.8, post: dofTo(sp, 0.0006, 0.006) }); }
      const l = lt - os - 0.9, wp = V(1.85, 0, -3.95); aimC(cam, wp.clone().add(V(1.35, 1.2, 0.35)), wp.clone().add(V(0, 1.1, 0)), 42);
      P(wes, { pos: wp, dir: -1, expr: "grin", armA: [0.4, 0.3], armB: [0.4, 0.3], look: [-0.5, -0.3] }); kit.sparkle(head(wes), lt, 1, 220);
      chip("TONIGHT'S DISHES: 1 SPOON", "#ffd23f", 1, W / 2, H * 0.3, 64); liveBug(lt);
      return R0({ capY: H * 0.8, post: dofTo(head(wes), 0.0006, 0.006) });
    },

    // 22. He's washing it! He's drying it! What a night! (at the sink: bubbles, the tea towel, then the spoon held high
    // like a trophy; Nora and Ziggy applauding)
    wash(lt, sh, t) {
      const cam = use(D), Dd = sh.dur, k = ease(clamp(lt / Dd)), dr = wordAt(sh, "s18", /^drying/i, 0.4), wn = wordAt(sh, "s18", /^what/i, 0.75); room(t, { noSpoon: true });
      const wp = V(1.72, 0, -4.0); aimC(cam, V(lerp(1.85, 1.8, k), lerp(1.62, 1.55, k), lerp(-1.05, -1.3, k)), V(1.74, 0.98, -4.1), 52);
      const phase = lt < dr ? 0 : lt < wn ? 1 : 2, arm = phase === 2 ? [2.9, 0.1] : phase === 1 ? [2.1, 0.45] : [2.0 + 0.12 * Math.sin(lt * 16), 0.5];
      P(wes, { pos: wp, dir: 1, expr: phase === 2 ? "laugh" : "happy", armB: arm, armA: phase === 1 ? [1.3 + 0.3 * Math.sin(lt * 14 + 2), 1.0] : [1.1, 0.8], bounce: phase === 2 ? Math.abs(Math.sin(lt * 6)) * 0.05 : 0, props: {} });
      const armA2 = phase === 1 ? [1.3 + 0.3 * Math.sin(lt * 14 + 2), 1.0] : [1.1, 0.8];
      cam.updateMatrixWorld(); const h = handW(wes, wp, 1, arm, 1), hA = handW(wes, wp, 1, armA2, -1); D.heldSpoon.visible = false;
      // the spoon (and the tea towel) drawn big over his hands: silver, dark outline, so it reads against the wall
      const [sx0, sy0] = kit.toScreen(h), sx = Math.min(sx0, W - 120), [tx, ty] = kit.toScreen(hA), sy = Math.max(sy0, H * 0.26 + 300), rot = phase === 2 ? -0.06 : phase === 1 ? -0.12 : -0.1 + 0.1 * Math.sin(lt * 16);
      const spoonD = (g) => { g.save(); g.translate(sx, sy); g.rotate(rot); g.scale(1.5, 1.5); g.lineJoin = "round"; const gr = g.createLinearGradient(-40, -190, 40, 0); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.5, "#c9d2dc"); gr.addColorStop(1, "#8e9aa8"); g.fillStyle = gr; g.strokeStyle = "#1a1522"; g.lineWidth = 9;
        g.beginPath(); g.roundRect(-11, -112, 22, 132, 11); g.fill(); g.stroke(); g.beginPath(); g.ellipse(0, -150, 36, 50, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.ellipse(-12, -162, 9, 20, -0.3, 0, TAU); g.fill(); g.restore(); };
      const towelD = (g) => { g.save(); g.translate(sx, sy); g.rotate(rot); g.scale(1.5, 1.5); g.translate(0, -96 + 14 * Math.sin(lt * 18)); g.rotate(0.15 * Math.sin(lt * 14)); g.scale(0.62, 0.62); g.lineJoin = "round"; g.fillStyle = "#ffffff"; g.strokeStyle = "#1a1522"; g.lineWidth = 8; g.beginPath(); g.moveTo(-60, -30); g.quadraticCurveTo(0, -48, 62, -28); g.lineTo(56, 70); g.quadraticCurveTo(0, 84, -54, 72); g.closePath(); g.fill(); g.save(); g.clip(); g.fillStyle = "#e8322b"; for (const yy of [8, 36]) g.fillRect(-80, yy, 160, 12); g.restore(); g.stroke(); g.restore(); };
      // soap bubbles round the sink while he washes
      D.parts.clear(); if (phase === 0) for (let i = 0; i < 40; i++) { const a = ((lt * 0.5 + hsh(i, 1)) % 1); D.parts.add(D.SINK.clone().add(V((hsh(i, 2) - 0.5) * 0.5, -0.05 + a * 0.6, (hsh(i, 3) - 0.5) * 0.3 + 0.1)), C3("#e8f6ff"), 1); } D.parts.done();
      P(nora, { pos: V(1.12, 0, -4.05), dir: 1, expr: "laugh", armA: [1.6, 1.3 + Math.abs(Math.sin(lt * 14)) * 0.5], armB: [1.6, 1.3 + Math.abs(Math.sin(lt * 14)) * 0.5] });
      P(ziggy, { pos: V(2.32, 0, -4.0), dir: -1, expr: "laugh", armA: [2.6, 0.2], armB: [2.6, 0.2], bounce: Math.abs(Math.sin(lt * 8)) * 0.1 });
      if (phase === 2) kit.confetti(lt - wn, 1);
      draw((g) => { spoonD(g); if (phase === 1) towelD(g); });
      liveBug(lt);
      if (phase === 2) chip("WHAT A NIGHT!", "#e8322b", (lt - wn) / 0.3, W / 2, H * 0.2, 80);
      return R0({ capY: H * 0.82 });
    },
  };
  const NOSIGN0 = 0; const NOSIGN = new Set(["event", "ghost", "dadrun", "dadtime", "early", "fizz", "final", "close", "finish", "replay"]);
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { D.banner.visible = true; A.finish.visible = true; A.signs(!NOSIGN.has(kk)); [nCart, gCart, sCart, sGhost].forEach((c) => (c.visible = false)); D.parts.clear(); D.parts.done(); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { cta: { at: (a, b, wt) => ({ freeText: "RIDE THE CART. BEAT THE GHOST.", chips: [["SHOPPING CART DERBY", "#ffd23f"]], tFree: a.t + 0.05, genres: [wt(a, /^shopping/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = () => 0;
  return route;
}
