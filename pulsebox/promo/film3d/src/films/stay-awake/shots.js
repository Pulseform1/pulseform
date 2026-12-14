// STAY AWAKE. Christmas Eve, the living room, in the clean toon look of FINAL LAP. Hazel (nine, undefeated on this couch)
// and Finn (six, already yawning) are staying up to see Santa, playing Penalty Shootout on the laptop: 2 Players on one
// device, one keyboard (arrows aim, hold Space and let go to shoot; the other one dives with Space). Cold open at 11:59,
// sudden death, Hazel holding Space: a THUMP on the roof, both frozen; rewind to eleven o'clock. GOAL, then swap, five
// kicks each. Sleigh bells? (the cat, walking along the back of the couch, with a bell on its collar): Finn looks, Hazel
// scores. 11:40: Finn's eyes close. CRASH: the cat knocks an ornament off the tree; wide awake, Finn saves Hazel's kick,
// then scores: four all. 11:59, sudden death, Hazel shoots first... THUMP. She freezes, holding Space: full power, way
// over. Finn, half asleep, barely taps Space: a slow little chip over Hazel's dive, GOAL, PLAYER 2 WINS. Hazel's jaw hits
// the carpet. Midnight: both asleep (and something crosses the moon). Morning: cookie crumbs, and a note: NICE SHOT,
// FINN! - S. Merry Christmas. Every frame of the game on the laptop is Penalty Shootout's own logic and drawing
// (penalty.js), from scripted key presses (kicks.js).
import * as THREE from "three";
import { createXmasEve } from "../../sets/xmaseve.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";
import { drawGame, drawMenu } from "./penalty.js";
import { RUN, FREEZE, gameMaps, keyAt, keyInv } from "./kicks.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const HAZELS = { ...BIG, h: 1.0, headR: 0.3, bw: 0.44, bh: 0.38, top: "#d8324a", bottom: "#d8324a", split: 0, pattern: "dots", patC: "#ffe8ec", hat: "headband", hatC: "#ffd23f", band: "#ffffff",
  hair: "ponytail", hairC: "#6a3a1e", tieC: "#ffd23f", brows: "#3a2016" };
const FINNS = { ...BIG, h: 0.9, headR: 0.29, bw: 0.4, bh: 0.33, top: "#3a7ad8", bottom: "#3a7ad8", split: 0, pattern: "stripes", patC: "#cfe4ff", hat: "none",
  hair: "curly", hairC: "#e0a840", freckles: true, brows: "#9a6a2a" };

export async function makeShots(renderer, tl) {
  // the game's font (Bebas Neue, as penalty-shootout.html loads it), kept with this film
  try { const f = new FontFace("Bebas Neue", "url(./films/stay-awake/BebasNeue.ttf)"); await f.load(); document.fonts.add(f); } catch (e) { console.warn("Bebas Neue", e); }
  const G = createXmasEve();
  celShade(G, { skip: (o) => o.userData.keep });
  const kit = makeKit(tl, { G }), { use, wordAt, dofTo, head, mk } = kit;
  const P = (c, o) => kit.P(c, { fume: 0, ...o });
  const hazel = mk(HAZELS, { res: 2.6 }), finn = mk(FINNS, { res: 2.6 });
  const KZ = -1.8, HX = -0.32, FX = 0.32, SIT = 0.42;
  const TINT = "#eeeaff";

  // ------------------------------------------------------------------ helpers
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6, rot = -0.04) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.25 ? Math.max(0, (dur - a) / 0.25) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = f; g.translate(W / 2, y); g.scale(s, s); g.rotate(rot); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3); kit.ink(g, text, x + dx, y + dy, px * s, col, rot, clamp(k * 4)); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  // the time, top left: a dark pill with a little clock (pops in at a)
  const stamp = (text, a, y = 150) => a > 0 && kit.draw((g) => { const k = eo(a * 4), s = 0.7 + 0.3 * k; g.save(); g.translate(70, y); g.scale(s, s); g.font = "400 60px Bungee, 'Luckiest Guy', sans-serif"; const tw = g.measureText(text).width;
    g.fillStyle = "#141020"; g.beginPath(); g.roundRect(-18, -50, tw + 130, 100, 50); g.fill(); g.lineWidth = 6; g.strokeStyle = "#ffd23f"; g.stroke();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(36, 0, 28, 0, TAU); g.fill(); g.strokeStyle = "#141020"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(36, 0); g.lineTo(36, -18); g.moveTo(36, 0); g.lineTo(48, 6); g.stroke();
    g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(text, 84, 4); g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 26; i++) { g.globalAlpha = k * (0.2 + r() * 0.4); g.fillRect(0, r() * H, W, 3 + r() * 14); }
    g.globalAlpha = k; g.translate(W / 2, H * 0.62); g.strokeStyle = "#1d1b1f"; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  // comic sound words with burst lines
  const boom = (text, x, y, a, col = "#ffd23f", px = 170, rot = -0.08, dur = 1.4) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = eo(a / 0.12), f = a > dur - 0.25 ? (dur - a) / 0.25 : 1, s = 0.5 + 0.5 * k + 0.04 * Math.sin(a * 30) * Math.exp(-a * 4);
    g.save(); g.globalAlpha = clamp(f); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.lineCap = "round";
    for (let i = 0; i < 12; i++) { const an = i / 12 * TAU + 0.2, r1 = px * 1.25, r2 = r1 + px * 0.45 * (i % 2 ? 0.6 : 1); g.lineWidth = 16; g.strokeStyle = "#141018"; g.beginPath(); g.moveTo(Math.cos(an) * r1, Math.sin(an) * r1 * 0.75); g.lineTo(Math.cos(an) * r2, Math.sin(an) * r2 * 0.75); g.stroke(); g.lineWidth = 8; g.strokeStyle = col; g.stroke(); }
    g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.22; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  // the screen: one frame of a run at game time st; the keys light up as the game's script presses them
  const KN = { Space: "sp", ArrowLeft: "l", ArrowRight: "r", ArrowUp: "u", ArrowDown: "d" };
  const keyState = (key, st) => { const R = RUN[key], S = R.at(st), o = { sp: S.aimK.hold ? 1 : 0 }; let last = null;
    for (const e of R.events) { if (e.kind !== "key" || !e.d || e.t > st) continue; const n = KN[e.c]; if (n !== "sp") last = n; if (n && e.t > st - 0.16) o[n] = Math.max(o[n] || 0, 1 - (st - e.t) / 0.16); }
    o.arrow = last; return o; };
  const scr = (key, st, o = {}) => { const S = RUN[key].at(st); G.setScreen((g) => drawGame(g, S), o.glow ?? 1); if (o.keys !== false) G.setPKeys(keyState(key, st)); return S; };
  const MAPS = gameMaps(tl), gs = (id, lt) => { const sg = MAPS[id], x = sg.find((q) => lt >= q.a && lt < q.b) || sg[sg.length - 1]; return [x.run, keyAt(x.keys, lt)]; };
  const scrAt = (id, lt, o) => scr(...gs(id, lt), o);
  // the film-local time of a game event in a shot (n-th event of that kind in the run on screen), or null
  const evL = (id, kind, n = 0) => { for (const sg of MAPS[id]) { const e = RUN[sg.run].events.filter((x) => x.kind === kind)[n]; if (!e) continue; const lt = keyInv(sg.keys, e.t); if (lt !== null && lt >= sg.a && lt < sg.b) return lt; } return null; };
  // the film's own call over the game, good news for Finn (the game draws Player 2's goals and saves in red)
  const cheer = (text, a, px = 120, dur = 1.6) => a > 0 && banner(text, "#ffd23f", a, H * 0.215, px, dur, -0.05);
  const menuScr = (tt, hover) => G.setScreen((g) => drawMenu(g, tt, hover), 1);
  // a point on the laptop screen (canvas pixels) in the world
  const scrPt = (x, y) => G.screen.localToWorld(V((x / 1280 - 0.5) * 0.42, (0.5 - y / 720) * 0.42 * 9 / 16, 0.002));
  // who's who on the screen: the kicker (bottom left) and the keeper (in goal)
  const who = (kicker, keeper, k, S) => { if (!S || !S.ball.fly || S.ball.z > 10) label(scrPt(206, 470), kicker === "h" ? "HAZEL" : "FINN", k, kicker === "h" ? "#ff6d8a" : "#7ac8ff", 68, 0, 0, -0.04); label(scrPt(770, 420), keeper === "h" ? "HAZEL" : "FINN", k - 0.25, keeper === "h" ? "#ff6d8a" : "#7ac8ff", 68, 0, 0, 0.04); };
  // the keyboard close-up: space bar and arrows, from the couch side
  const keyView = (cam, k, mix = 0.5, side = 0) => { G.couchG.visible = false; G.blanket.visible = false; const sp = G.keySp.k.getWorldPosition(V(0, 0, 0)), up = G.keyUp.k.getWorldPosition(V(0, 0, 0)), km = sp.clone().lerp(up, mix); km.x += side;
    aim(cam, km.clone().add(V(0.0, lerp(0.62, 0.58, k), lerp(-0.12, -0.11, k))), km.clone().add(V(0, 0, 0.03)), 40); return { sp, up }; };
  // the kids on the couch. o.h / o.f: extra pose for each
  const kids = (lt, o = {}) => { const tint = o.tint ?? TINT;
    if (o.h !== false) P(hazel, { pos: V(HX, 0, KZ), sit: SIT, dir: 1, expr: "determined", look: [0.2, -0.8], armA: [0.5, 0.4], armB: [0.55, 0.5], t: lt, tint, ...(o.h || {}) });
    if (o.f !== false) P(finn, { pos: V(FX, 0, KZ + 0.02), sit: SIT, dir: -1, expr: "neutral", look: [-0.2, -0.8], armA: [0.5, 0.4], armB: [0.55, 0.5], t: lt, tint, ...(o.f || {}) }); };
  const HH = () => kit.seatHead(hazel, SIT), FH = () => kit.seatHead(finn, SIT);
  // screen centre and normal (world)
  const scrC = () => G.screen.localToWorld(V(0, 0, 0)), scrN = () => { const n = V(0, 0, 1).applyQuaternion(G.screen.getWorldQuaternion(new THREE.Quaternion())); return n; };
  // a camera looking straight into the screen from d metres (plus a lift and a side offset)
  const onScreen = (cam, d, fov = 34, up = 0.0, side = 0, lookUp = 0) => { const c = scrC(), n = scrN(); aim(cam, c.clone().addScaledVector(n, d).add(V(side, up, 0)), c.clone().add(V(0, lookUp, 0)), fov); };
  // the game, filling the frame width (the image is 0.42 m wide: at fov 34 in 9:16 that is 1.245 m away), uncropped; (the couch and the kids, behind the camera, are hidden for it)
  const screenView = (cam, k, side = 0, d0 = 1.29, d1 = 1.245) => { G.couchG.visible = false; G.blanket.visible = false; G.deskG.visible = true; onScreen(cam, lerp(d0, d1, k), 34, 0, side, 0); };
  // both kids on the couch, from the front (d: distance)
  const two = (cam, k, d0 = 3.0, d1 = 2.75, dx = 0, y = 1.2, fov = 50) => aim(cam, V(dx, y, KZ + lerp(d0, d1, k)), V(dx * 0.3, 0.86, KZ), fov);
  // one kid, close (from the front, a little to one side)
  const close = (cam, hp, k, side, d0 = 2.3, d1 = 2.0) => aim(cam, hp.clone().add(V(side, 0.2, lerp(d0, d1, k))), hp.clone().add(V(side * 0.25, -0.12, 0)), 38);
  const FX0 = { grain: 0, vignette: 0.22 };
  const R0 = (o = {}) => ({ fx: { ...FX0, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY ?? H * 0.8, exposure: o.exposure });
  const cat = (pos, hd, o) => G.poseCat(pos, hd, o);
  const noCat = () => G.poseCat(V(0, -5, 0), 0, { visible: false });

  const SH = {
    // 1-2. Christmas Eve. Eleven fifty-nine. Sudden death. / Then something landed on the roof. (over their shoulders into
    // the game: 4-4 after five each, Hazel aiming high and holding Space; THUMP: both frozen, eyes on the ceiling)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, th = wordAt(sh, "h2", /^landed/i, 0.6) - 0.05, l2 = lt - th;
      G.setClock(23, 59); noCat(); G.setCookies(3); G.setOrnament(0, lt);
      scrAt("hook", lt);
      if (lt < th) {   // over the shoulders, pushing into the screen
        const k = ease(clamp(lt / 2.4)); screenView(cam, k, 0, 1.42, 1.245); stamp("11:59 PM", (lt - 0.1) / 0.3);
        const sd = wordAt(sh, "h1", /^sudden/i, 0.7) - 0.1; if (lt > sd) banner("SUDDEN DEATH", "#ff5a6a", lt - sd, H * 0.17, 92, 10);
        return R0({ capY: H * 0.8 });
      }
      // THUMP: the front, the kids frozen looking up; a clump of snow falls past the window
      G.setClump(clamp(l2 / 0.9));
      const k = ease(clamp(l2 / (D - th))); two(cam, k, 2.9, 2.6, 0, 1.0, 50);
      if (l2 < 0.3) shake(cam, 0.03 * (1 - l2 / 0.3), lt);
      kids(lt, { h: { expr: "shock", look: [0.1, 1], armA: [0.7, 0.3], armB: [1.6, 1.4] }, f: { expr: "shock", look: [-0.1, 1], armA: [1.5, 1.5], armB: [0.6, 0.3] } });
      flash(0.5 * (1 - l2 / 0.2)); boom("THUMP!", W / 2, H * 0.27, l2, "#ffd23f", 140, -0.06, 10);
      label(HH().add(V(0, -0.4, 0)), "HAZEL", (l2 - 0.5) / 0.4, "#ff6d8a", 76, 0, 0); label(FH().add(V(0, -0.4, 0)), "FINN", (l2 - 0.75) / 0.4, "#7ac8ff", 76, 0, 0);
      return R0({ capY: H * 0.8, post: dofTo(HH(), 0.0005, 0.005) });
    },

    // 3. Rewind to the start. (the clock: the hands spin back to eleven)
    rewind(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / (D - 0.1))), mins = lerp(23 * 60 + 59, 23 * 60, Math.pow(clamp(lt / (D - 0.15)), 0.8));
      G.setClock(Math.floor(mins / 60), mins % 60); noCat(); scrAt("rewind", lt, { keys: false });
      const c = G.CLOCK; aim(cam, c.clone().add(V(lerp(0.1, -0.05, k), lerp(-0.2, -0.15, k), lerp(2.5, 2.2, k))), c.clone().add(V(0, -0.12, 0)), 40);
      kids(lt, { h: { expr: "neutral" }, f: { expr: "neutral" } });
      rewindFx(Math.sin(clamp(lt / D) * Math.PI) * 0.85 + 0.1, lt); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, H * 0.12, 90, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.8 });
    },

    // 4. Eleven o'clock. The mission: stay awake and see Santa. (the whole room: the tree, the cookies, the window, the two of them)
    mission(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setClock(23, 0); scrAt("mission", lt); noCat(); G.setOrnament(0, lt); G.setCookies(3);
      aim(cam, V(lerp(0.55, 0.35, k), lerp(1.3, 1.2, k), lerp(2.0, 1.6, k)), V(lerp(-0.35, -0.3, k), 0.72, -1.5), 50);
      const mi = wordAt(sh, "s1", /^mission/i, 0.4), sa = wordAt(sh, "s1", /^santa/i, 0.85);
      kids(lt, { h: { expr: lt > mi ? "determined" : "smile", look: [0, 0], armB: lt > mi ? [2.5, 0.3] : [0.55, 0.5] }, f: { expr: lt > mi ? "determined" : "smile", look: [0, 0], armA: lt > mi + 0.2 ? [2.4, 0.3] : [0.5, 0.4] } });
      stamp("11:00 PM", lt / 0.3);
      if (lt > mi - 0.1) banner("MISSION:", "#ffffff", lt - mi + 0.1, H * 0.2, 80, 10);
      if (lt > sa - 0.5) banner("SEE SANTA!", "#ff5a6a", lt - sa + 0.5, H * 0.262, 100, 10);
      label(G.SIDE.clone().add(V(0, 0.2, 0)), "FOR SANTA", (lt - 0.6) / 0.4, "#ffd23f", 48, 0, 0, 0.05);
      return R0({ capY: H * 0.8 });
    },

    // 5. Hazel. Nine. Undefeated on this couch. (close: smug, arms folded, a trophy grin)
    hazel(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setClock(23, 1); scrAt("hazel", lt); noCat();
      kids(lt, { h: { expr: lt > wordAt(sh, "s2", /^undefeated/i, 0.5) ? "smug" : "grin", look: [0.5, 0.2], armA: [2.0, 2.2], armB: [2.0, 2.2] }, f: { expr: "sleepy", look: [0.4, -0.3] } });
      const hp = HH(); close(cam, hp, k, 0.25);
      const un = wordAt(sh, "s2", /^undefeated/i, 0.55);
      label(hp.clone().add(V(-0.05, 0.42, 0)), "HAZEL · 9", (lt - 0.05) / 0.4, "#ff6d8a", 76);
      if (lt > un - 0.1) banner("UNDEFEATED", "#ffd23f", lt - un + 0.1, H * 0.66, 100, 10, -0.03);
      if (lt > un) kit.sparkle(hp.clone().add(V(0.36, 0.12, 0)), lt, sm(un, un + 0.3, lt), 150);
      return R0({ post: dofTo(hp, 0.0008, 0.007), capY: H * 0.82 });
    },

    // 6. Finn. Six. Already yawning. (close: the big yawn)
    finn(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setClock(23, 1); scrAt("finn", lt); noCat();
      const ya = wordAt(sh, "s3", /^yawning/i, 0.7) - 0.15, yk = sm(ya - 0.2, ya + 0.1, lt) * (1 - sm(ya + 1.0, ya + 1.3, lt));
      kids(lt, { h: { expr: "smug", look: [0.6, 0.2], armA: [2.0, 2.2], armB: [2.0, 2.2] }, f: { expr: yk > 0.5 ? "sleepy" : "neutral", look: [-0.3, 0.1], armA: yk > 0.5 ? [2.6, 1.2] : [0.5, 0.4], armB: yk > 0.5 ? [2.7, 1.1] : [0.55, 0.5], tilt: 0.08 * yk } });
      const fp = FH(); close(cam, fp, k, -0.25);
      label(fp.clone().add(V(0.05, 0.42, 0)), "FINN · 6", (lt - 0.05) / 0.4, "#7ac8ff", 76);
      if (lt > ya) label(fp.clone().add(V(0, -0.4, 0)), "YAAAWN!", (lt - ya) / 0.4, "#ffffff", 84, 0, 0, -0.06);
      return R0({ post: dofTo(fp, 0.0008, 0.007), capY: H * 0.82 });
    },

    // 7. The plan: Penalty Shootout. Two players, one laptop. (over their shoulders: the game's menu; the 2 PLAYERS button)
    game(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setClock(23, 2); noCat();
      const tw = wordAt(sh, "s4", /^two/i, 0.55) - 0.1, lp = wordAt(sh, "s4", /^laptop/i, 0.85);
      menuScr(lt + 5, lt > tw ? "duo" : null); G.setPKeys({});
      screenView(cam, k);
      if (lt > lp - 0.1) banner("1 LAPTOP", "#7df9ff", lt - lp + 0.1, H * 0.78, 96, 10, -0.03);
      return R0({ capY: H * 0.86 });
    },

    // 8. Arrows aim. Hold space, let go: shoot! (the keyboard and the screen: Hazel's fingers on the arrows and the space bar)
    button(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setClock(23, 3); noCat();
      const ar = wordAt(sh, "s5", /^arrows/i, 0.1), ho = wordAt(sh, "s5", /^hold/i, 0.4);
      const [run, st] = gs("button", lt), ks = keyState(run, st); scr(run, st);
      G.setArms([{ c: "h", key: ks.arrow || "u", p: Math.max(ks.l || 0, ks.r || 0, ks.u || 0, ks.d || 0) }, { c: "h", key: "sp", p: ks.sp, dx: 0.035 }]);
      const { sp, up } = keyView(cam, k, 0.56);
      label(up.clone(), "AIM", (lt - ar) / 0.35, "#7ac8ff", 80, -40, -170, 0.05);
      label(sp.clone(), "SPACE", (lt - ho) / 0.35, "#ffd23f", 80, 90, -150, -0.05);
      return R0({ capY: H * 0.9 });
    },

    // 9. Goal! Then swap. Five kicks each. (the screen: GOAL!; then PLAYER 2 SHOOTS: Finn kicks, Hazel keeps)
    shoot(lt, sh) {
      const cam = use(G), D = sh.dur; G.setClock(23, 4); noCat();
      const sw = wordAt(sh, "s6", /^swap/i, 0.4) - 0.1, fv = wordAt(sh, "s6", /^five/i, 0.4);
      const S = scrAt("shoot", lt);
      if (lt < sw) { screenView(cam, ease(clamp(lt / sw))); who("h", "f", (lt - 0.1) / 0.3, S); return R0({ capY: H * 0.84 }); }
      const l = lt - sw; screenView(cam, ease(clamp(l / (D - sw)))); who("f", "h", (l - 0.05) / 0.3, S);
      if (lt > fv - 0.1) banner("5 KICKS EACH", "#ffd23f", lt - fv + 0.1, H * 0.77, 96, 10, -0.03);
      return R0({ capY: H * 0.86 });
    },

    // 10. Sleigh bells? Finn looked. Hazel scored. (jingle: both heads snap to the window; it's the cat, with a bell on its
    // collar, strolling along the back of the couch; Finn's still looking, in goal, not diving: GOAL)
    bells(lt, sh) {
      const cam = use(G), D = sh.dur; G.setClock(23, 20); G.setOrnament(0, lt);
      const sb = wordAt(sh, "s7", /^sleigh/i, 0.05), fl = wordAt(sh, "s7", /^finn/i, 0.4), hs = wordAt(sh, "s7", /^hazel/i, 0.7);
      scrAt("bells", lt);
      const cx = lerp(0.72, -0.45, clamp((lt - 0.0) / (D * 0.95))); cat(V(cx, 0.93, -2.27), Math.PI, { walk: lt * 1.8, t: lt, look: -0.3 });
      if (lt < hs - 0.05) {   // the front: heads snap to the window
        const k = ease(clamp(lt / hs)); two(cam, k, 3.0, 2.8, 0.1, 1.2, 50);
        const turn = sm(sb - 0.1, sb + 0.15, lt);
        kids(lt, { h: { expr: turn > 0.5 ? (lt > fl ? "smug" : "surprised") : "determined", look: turn > 0.5 ? (lt > fl ? [0.6, -0.6] : [1, 0.6]) : [0.2, -0.8] }, f: { expr: turn > 0.5 ? "surprised" : "neutral", look: turn > 0.5 ? [1, 0.6] : [-0.2, -0.8], dir: turn > 0.5 ? 1 : -1, tilt: -0.1 * turn } });
        label(G.cat.position.clone().add(V(0.1, 0.55, 0)), "JINGLE!", (lt - sb + 0.15) / 0.3, "#ffd23f", 64, -40, 0, 0.08);
        if (lt > fl) label(FH().add(V(0.25, 0.3, 0)), "?", (lt - fl) / 0.3, "#ffffff", 110, -50, 0, 0.1);
        return R0({ capY: H * 0.82 });
      }
      const l = lt - hs, k = ease(clamp(l / (D - hs))); screenView(cam, k);
      return R0({ capY: H * 0.82 });
    },

    // 12. Eleven forty. Finn's eyes started closing. (the couch: Hazel playing, Finn's head drooping; Zzz)
    nod(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setClock(23, 40); noCat();
      scrAt("nod", lt);
      const cl = wordAt(sh, "s9", /^closing/i, 0.8), nd = sm(cl - 0.8, cl + 0.3, lt), bob = nd * (0.06 + 0.05 * Math.sin(lt * 2.2));
      kids(lt, { h: { expr: "determined", look: [0.2, -0.8] }, f: { expr: nd > 0.55 ? "peace" : nd > 0.1 ? "sleepy" : "neutral", look: [-0.2, -1], tilt: 0.22 * nd + bob, bounce: -0.05 * nd } });
      two(cam, k, 2.6, 2.2, 0.12, 1.1, 46);
      stamp("11:40 PM", lt / 0.3);
      if (nd > 0.5) kit.zzz(FH().add(V(0.2, 0.25, 0)), lt);
      return R0({ capY: H * 0.82, post: dofTo(FH(), 0.0006, 0.006) });
    },

    // 13. Crash! The cat got the ornament. (the cat up in the tree, one paw: the red ornament falls, smashes; Finn jolts awake)
    cat(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setClock(23, 44); scrAt("cat", lt);
      const cr = Math.max(wordAt(sh, "s10", /^crash/i, 0.05) + 0.05, 0.45), ok = clamp((lt - (cr - 0.5)) / 0.95);
      G.setOrnament(ok, lt);
      const cp = G.ORN0.clone().add(V(-0.48, -0.42, 0.04)); cat(cp, 0.05, { paw: sm(cr - 0.65, cr - 0.45, lt) * (1 - sm(cr - 0.2, cr + 0.1, lt)), t: lt, look: lt > cr + 0.3 ? 0.6 : 0, tail: 0.2, scale: 0.9 });
      const wake = sm(cr, cr + 0.15, lt);
      kids(lt, { h: { expr: wake > 0.5 ? "shock" : "determined", look: wake > 0.5 ? [-1, 0.2] : [0.2, -0.8] }, f: { expr: wake > 0.5 ? "shock" : "peace", look: [-1, 0.2], tilt: 0.25 * (1 - wake), bounce: wake > 0.5 ? 0.05 * Math.exp(-(lt - cr) * 6) : -0.05 } });
      const tg = G.ORN0.clone().add(V(-0.14, -0.06, 0.04)); aim(cam, tg.clone().add(V(lerp(0.04, -0.02, k), lerp(0.36, 0.32, k), lerp(2.2, 2.0, k))), tg, 44);
      if (lt < cr + 0.25) shake(cam, 0, lt); else shake(cam, 0.015 * Math.exp(-(lt - cr) * 5), lt);
      boom("CRASH!", W * 0.4, H * 0.62, lt - cr, "#ff6a5a", 140, -0.08, 1.5);
      if (lt > cr + 0.6) label(G.cat.position.clone().add(V(0.2, 0.48, 0)), "...MEOW?", (lt - cr - 0.6) / 0.4, "#ffffff", 54, 0, 0, 0.05);
      return R0({ capY: H * 0.84 });
    },

    // 14. Wide awake, Finn saved it. Then scored: four, four. (Finn's eyes huge; the screen: Hazel's kick, his dive, SAVED!;
    // then his kick, GOAL!: 4-4 after five each)
    tie(lt, sh) {
      const cam = use(G), D = sh.dur; G.setClock(23, 52); noCat(); G.setOrnament(1, 5);
      const wa = wordAt(sh, "s11", /^finn/i, 0.3) - 0.05, th = wordAt(sh, "s11", /^then/i, 0.55) - 0.1, ff = wordAt(sh, "s11", /^four/i, 0.75);
      const S = scrAt("tie", lt);
      const sv = evL("tie", "settle", 0), gl = evL("tie", "settle", 1);
      if (lt >= wa && sv !== null) cheer("FINN SAVES IT!", lt - sv, 104, 1.3); if (gl !== null) cheer("FINN SCORES!", lt - gl, 110, 10);
      if (lt < wa) { const k = ease(clamp(lt / wa)); const fp = FH(); close(cam, fp, k, -0.25);
        kids(lt, { h: { expr: "worried", look: [0.6, -0.3] }, f: { expr: "determined", look: [-0.2, -1] } }); label(fp.clone().add(V(0.0, 0.42, 0)), "WIDE AWAKE", (lt - 0.1) / 0.35, "#7df9ff", 66);
        return R0({ post: dofTo(fp, 0.0007, 0.007), capY: H * 0.82 }); }
      if (lt < th) { screenView(cam, ease(clamp((lt - wa) / (th - wa)))); who("h", "f", (lt - wa - 0.05) / 0.3, S); return R0({ capY: H * 0.86 }); }
      const l = lt - th, k = ease(clamp(l / (D - th))); screenView(cam, k); who("f", "h", (l - 0.05) / 0.3, S);
      if (lt > ff - 0.05) banner("4 - 4", "#ffffff", lt - ff + 0.05, H * 0.76, 150, 10, -0.03);
      return R0({ capY: H * 0.88 });
    },

    // 15. Eleven fifty-nine. Sudden death. Hazel shoots first... (the clock; the screen: PLAYER 1 SHOOTS, Hazel aims high)
    match(lt, sh) {
      const cam = use(G), D = sh.dur; G.setClock(23, 59); noCat(); G.setOrnament(1, 5);
      const sd = wordAt(sh, "s12", /^sudden/i, 0.35) - 0.15;
      scrAt("match", lt);
      if (lt < sd) { const k = ease(clamp(lt / sd)); const c = G.CLOCK; aim(cam, c.clone().add(V(0.05, -0.25, lerp(1.8, 1.5, k))), c.clone().add(V(0, -0.15, 0)), 40); stamp("11:59 PM", lt / 0.25);
        kids(lt, { h: { expr: "determined" }, f: { expr: "sleepy" } }); return R0({ capY: H * 0.8 }); }
      const l = lt - sd, k = ease(clamp(l / (D - sd))); screenView(cam, k);
      banner("SUDDEN DEATH", "#ff5a6a", l, H * 0.17, 92, 10);
      return R0({ capY: H * 0.84 });
    },

    // 16. Thump! Hazel froze. (the front: THUMP, the snow clump past the window; Hazel frozen, staring up. Finn: eyes shut)
    thump(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setClock(23, 59); noCat(); G.setOrnament(1, 5); scrAt("thump", lt);
      const th = wordAt(sh, "s13", /^thump/i, 0.1), fr = wordAt(sh, "s13", /^froze/i, 0.7);
      G.setClump(clamp((lt - th + 0.05) / 0.9));
      close(cam, HH(), k, 0.3, 2.5, 2.25); if (lt > th) shake(cam, 0.03 * Math.exp(-(lt - th) * 8), lt);
      kids(lt, { h: { expr: lt > th ? "shock" : "determined", look: lt > th ? [0.1, 1] : [0.2, -0.8], armA: [0.5, 0.4], armB: lt > th ? [0.9, 1.6] : [0.55, 0.5] }, f: { expr: "sleepy", look: [-0.2, -1], tilt: 0.12 } });
      flash(0.45 * (1 - (lt - th) / 0.2)); boom("THUMP!", W / 2, H * 0.19, lt - th, "#ffd23f", 140, -0.06, 10);
      if (lt > fr - 0.1) label(HH().add(V(0, -0.42, 0)), "FROZEN", (lt - fr + 0.1) / 0.35, "#7df9ff", 90, 0, 0, -0.04);
      return R0({ capY: H * 0.82, post: dofTo(HH(), 0.0005, 0.005) });
    },

    // 17. She held it too long. Way over! (the keyboard: her thumb stuck on the space bar; the screen: the charge bar full
    // and red; she lets go: full power, OVER!)
    over(lt, sh) {
      const cam = use(G), D = sh.dur; G.setClock(23, 59); noCat(); G.setOrnament(1, 5);
      const wy = wordAt(sh, "s14", /^way/i, 0.65) - 0.35;
      const [run, st] = gs("over", lt), ks = keyState(run, st); scr(run, st);
      if (lt < wy) { const k = ease(clamp(lt / wy)); G.setArms([{ c: "h", key: "r", p: 0 }, { c: "h", key: "sp", p: ks.sp, dx: 0.015 }]); const { sp } = keyView(cam, k, 0.45);
        label(sp.clone(), "STILL HOLDING", (lt - 0.15) / 0.35, "#ffd23f", 64, -20, 150, -0.05); return R0({ capY: H * 0.9 }); }
      const l = lt - wy; screenView(cam, ease(clamp(l / (D - wy))));
      return R0({ capY: H * 0.86 });
    },

    // 18. Then Finn, half asleep, barely tapped space. (Finn, eyes half shut; the keyboard: his finger flops onto Space)
    steal(lt, sh) {
      const cam = use(G), D = sh.dur; G.setClock(23, 59); noCat(); G.setOrnament(1, 5);
      const ba = wordAt(sh, "s15", /^barely/i, 0.2) - 0.1, tp = wordAt(sh, "s15", /^tap/i, 0.75);
      const [run, st] = gs("steal", lt), ks = keyState(run, st); scr(run, st);
      if (lt < ba) { const k = ease(clamp(lt / ba)), fp = FH(); close(cam, fp, k, -0.25);
        kids(lt, { h: { expr: "shock", look: [0.1, 1] }, f: { expr: "sleepy", look: [-0.2, -1], tilt: 0.14 + 0.03 * Math.sin(lt * 2) } }); kit.zzz(FH().add(V(0.2, 0.25, 0)), lt);
        return R0({ post: dofTo(fp, 0.0007, 0.007), capY: H * 0.82 }); }
      const l = lt - ba, k = ease(clamp(l / (D - ba)));
      G.setArms([{ c: "f", key: "sp", p: Math.max(ks.sp, sm(tp - 0.5, tp - 0.02, lt) * 0.5 * (1 - sm(tp + 0.1, tp + 0.3, lt))), dx: -0.01 }]);
      const { sp } = keyView(cam, k, 0.25, 0.04);
      label(sp.clone(), "tap.", (lt - tp) / 0.25, "#7ac8ff", 96, 0, -260, -0.06);
      return R0({ capY: H * 0.9 });
    },

    // 19. A sleepy little chip. Goal! Finn wins! (the screen: the soft chip floats, Hazel dives early, it drops in: GOAL!;
    // PLAYER 2 WINS)
    win(lt, sh) {
      const cam = use(G), D = sh.dur; G.setClock(23, 59); noCat(); G.setOrnament(1, 5);
      const fw = wordAt(sh, "s16", /^fin/i, 0.75) - 0.05;
      const S = scrAt("win", lt);
      const gl = evL("win", "settle", 1), po = evL("win", "post", 0);
      if (gl !== null && (po === null || lt < po)) cheer("FINN SCORES!", lt - gl, 110, 10); if (po !== null) cheer("FINN WINS!", lt - po, 150, 10);
      if (lt < fw) { screenView(cam, ease(clamp(lt / fw))); who("f", "h", (lt - 0.1) / 0.3, S); return R0({ capY: H * 0.86 }); }
      screenView(cam, ease(clamp((lt - fw) / (D - fw)))); kit.confetti(lt - fw, clamp((lt - fw) * 3));
      return R0({ capY: H * 0.86 });
    },

    // 20. Hazel's jaw hit the carpet. (the two of them: Finn, eyes still shut, arms up; Hazel: jaw down)
    jaw(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setClock(23, 59); noCat(); G.setOrnament(1, 5); scr("G", 10.6);
      const ja = wordAt(sh, "s17", /^jaw/i, 0.3);
      kids(lt, { h: { expr: lt > ja ? "shock" : "surprised", look: [0.5, 0], armA: [0.4, 0.2], armB: [0.4, 0.2], bounce: lt > ja ? -0.03 * eo((lt - ja) * 4) : 0 }, f: { expr: "happy", look: [0, 0], armA: [2.7, 0.2], armB: [2.7, 0.2], tilt: 0.06, bounce: Math.abs(Math.sin(lt * 8)) * 0.02 } });
      const hp = HH(); close(cam, hp, k, 0.25, 2.7, 2.4);
      if (lt > ja) { kit.burst(hp.clone().add(V(0, 0.05, 0)), clamp((lt - ja) / 0.5), 170, "#ffd23f"); }
      kit.confetti(lt + 1, 0.6);
      return R0({ post: dofTo(hp, 0.0008, 0.007), capY: H * 0.82 });
    },

    // 21. At midnight, they were both fast asleep. (the room: twelve o'clock, the two asleep against each other, the laptop
    // still glowing; outside, a little sleigh crosses the moon)
    asleep(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setClock(0, 0); noCat(); G.setOrnament(1, 5); scr("G", 11.4, { glow: 0.9 });
      kids(lt, { h: { expr: "peace", look: [0, 0], tilt: -0.28, armA: [0.4, 0.3], armB: [0.4, 0.3] }, f: { expr: "peace", look: [0, 0], tilt: 0.3, armA: [0.4, 0.3], armB: [0.4, 0.3] } });
      cat(V(0.95, 0.38, -1.75), -2.6, { sleep: true, t: lt * 0.3, scale: 0.85 });
      G.setSleigh(clamp((lt - D * 0.55) / (D * 0.5)));
      const pk = ease(sm(D * 0.38, D * 0.72, lt)); aim(cam, V(lerp(0.05, 0.3, pk), 1.15, KZ + lerp(3.0, 2.8, pk)), V(lerp(0, 1.25, pk), lerp(0.9, 1.6, pk), lerp(KZ, -2.6, pk)), 50);
      stamp("12:00 AM", lt / 0.3);
      kit.zzz(FH().add(V(0.3, 0.2, 0)), lt);
      return R0({ capY: H * 0.84 });
    },

    // 22. In the morning: cookie crumbs, and a note. (sunlight, more presents under the tree; the plate: crumbs, empty milk, a card)
    morning(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setMood("morning"); G.setClock(7, 30); noCat(); G.setOrnament(1, 5); G.setCookies(0, true, true, 0); G.setScreen(null, 0.0);
      const cc = wordAt(sh, "s19", /^crumbs/i, 0.5), no = wordAt(sh, "s19", /^note/i, 0.9);
      kids(lt, { tint: "#ffffff", h: { expr: "peace", tilt: -0.28 }, f: { expr: "peace", tilt: 0.3 } });
      const p = G.SIDE.clone(); aim(cam, p.clone().add(V(lerp(0.55, 0.42, k), lerp(0.42, 0.34, k), lerp(0.95, 0.68, k))), p.clone().add(V(0.0, 0.06, 0)), 44);
      label(p.clone().add(V(-0.08, 0.03, 0.05)), "CRUMBS!", (lt - cc) / 0.35, "#ffd23f", 84, -40, 230, -0.06);
      return R0({ capY: H * 0.84, post: dofTo(p, 0.0007, 0.007) });
    },

    // 23. Nice shot, Finn. (the note, close)
    note(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setMood("morning"); G.setClock(7, 31); noCat(); G.setOrnament(1, 5); G.setCookies(0, true, true, 0); G.setScreen(null, 0);
      kids(lt, { tint: "#ffffff", h: { expr: "peace" }, f: { expr: "peace" } });
      const n = G.cookieG.userData.note, np = n.getWorldPosition(V(0, 0, 0)), nn = V(0, 0, 1).applyQuaternion(n.getWorldQuaternion(new THREE.Quaternion()));
      aim(cam, np.clone().addScaledVector(nn, lerp(0.78, 0.68, k)).add(V(0, 0.04, 0)), np, 36);
      kit.sparkle(np.clone().add(V(0, 0.02, 0)), lt, 1, 260);
      return R0({ capY: H * 0.8 });
    },

    // 24. Merry Christmas! (the room in the morning: both awake by the tree, arms up, presents)
    merry(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.setMood("morning"); G.setClock(7, 32); G.setOrnament(1, 5); G.setCookies(0, true, true, 0); G.setScreen(null, 0);
      P(finn, { pos: V(-1.3, 0, -0.65), dir: 1, expr: "happy", look: [0, 0], armA: [2.7, 0.2], armB: [1.2, 1.6], props: {}, t: lt, bounce: Math.abs(Math.sin(lt * 7)) * 0.04, tint: "#ffffff" });
      P(hazel, { pos: V(-0.8, 0, -0.7), dir: -1, expr: "laugh", look: [0, 0], armA: [2.6, 0.3], armB: [2.6, 0.3], t: lt, bounce: Math.abs(Math.sin(lt * 7 + 1)) * 0.04, tint: "#ffffff" });
      cat(V(-0.2, 0, -0.55), 2.2, { t: lt, look: 0.4 });
      aim(cam, V(lerp(-0.85, -0.95, k), lerp(1.1, 1.05, k), lerp(2.05, 1.8, k)), V(-1.05, 0.78, -0.7), 46);
      banner("MERRY CHRISTMAS!", "#ff5a6a", lt - 0.05, H * 0.2, 90, 10);
      kit.confetti(lt, 0.8);
      return R0({ capY: H * 0.84 });
    },
  };
  const tick = (t) => G.tick(t);
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { tick(t); G.couchG.visible = G.blanket.visible = true; G.deskG.visible = false; if (G.mood !== "night" && !["morning", "note", "merry"].includes(kk)) G.setMood("night"); G.setArms([]); G.setClump(0); G.setSleigh(0); G.setPKeys({});
    if (!["morning", "note", "merry"].includes(kk)) G.setCookies(3); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "MERRY CHRISTMAS!", chips: [["PENALTY SHOOTOUT", "#3ddc84"], ["2 PLAYERS", "#ffd23f"]], tFree: a.t + 0.05, genres: [wt(a, /^penalty/i), wt(a, /^free/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  // the end card: a little snow falling over it
  const snowDraw = (t) => (g) => { g.save(); for (let i = 0; i < 90; i++) { const r1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, r2 = Math.abs(Math.sin(i * 78.233) * 12543.2) % 1, sp = 0.5 + r2;
    const x = r1 * W + Math.sin(t * 1.3 + i) * 24, y = ((r2 * H + t * 140 * sp) % (H + 40)) - 20; g.globalAlpha = 0.55 + 0.4 * r2; g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x, y, 3 + 5 * r2, 0, TAU); g.fill(); } g.restore(); };
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); if (sh.id === "cta") r.state.draw = snowDraw(lt); return r; };
  route.sets = r0.sets; route.xfade = () => 0;
  return route;
}
