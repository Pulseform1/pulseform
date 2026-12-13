// LAST FLOOR. Still Here, in the clean toon look of FINAL LAP, ROOM NINE and LAST LIGHT: floor one of the building (Ward
// B), one long corridor, the elevator at the end of it. Cold open: Lily (eight) walks to the elevator, its lamp green, the
// fuses in; cut wide: something tall is standing right behind her, reaching; freeze; rewind to the start. The game in
// one line (find the fuses, power the elevator, go down). Max (thirteen, scared of nothing, the flashlight under his chin)
// and his sister Lily (scared of everything), in one room on two phones. Somewhere below, something gets up (the game's
// own line; the elevator shaft, eyes opening at the bottom; scare). The Hollow hunts by sight and sound; Max waves his
// flashlight and its head turns. Lily hides in a locker: from inside, through the slats, it walks past, stops, looks
// (scare). Max grabs a fuse and runs (loud): the lights go, and its face (jump scare). "Max was taken." Reach the next
// floor and he comes back. Lily turns her light off (in the dark it has to listen), creeps past it, fuse two, fuse
// three: the elevator has power. Back to the open: the whisper, "behind you, Lily". One camera flash: it lunges, slow
// motion, FLASH. Stunned; the doors close on it. Floor two: Max is back (he says he let it catch him). And the tease:
// floor three, the dolls (they only move when nobody's looking): look away, look back, closer... (the last scare).
import * as THREE from "three";
import { createVerity, HW, CH, ZE } from "../../sets/verity.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const INK = "#1d1b1f";

// ------------------------------------------------------------------ the cast (the round-headed folk, FINAL LAP's big style)
const BIG = { shadeHead: true };
const LILY = { ...BIG, h: 0.98, headR: 0.29, bw: 0.42, bh: 0.36, top: "#ff6fb0", bottom: "#33386a", split: 0.36, pattern: "hoodie", patC: "#ffe4f2", shirt: "#f2f0ea", belt: "#2a2020",
  hat: "none", hair: "pigtails", hairC: "#3a2418", freckles: true, brows: "#3a2016" };
const MAX = { ...BIG, h: 1.3, headR: 0.3, bw: 0.54, bh: 0.54, top: "#ff8a1a", bottom: "#2a3450", split: 0.3, pattern: "hoodie", patC: "#ffe2c0", shirt: "#f2f0ea", belt: "#1a1020",
  hat: "cap", hatC: "#2a6ad8", band: "#ffffff", hair: "spiky", hairC: "#2a1a12", brows: "#1a1414" };

export async function makeShots(renderer, tl) {
  const G = createVerity();
  celShade(G);
  const kit = makeKit(tl, { G }), { use, wordAt, mk } = kit;
  const P = (c, o) => kit.P(c, { sweat: 0, ...o });
  const lily = mk(LILY, { res: 1.6 }), lilyHi = mk(LILY, { res: 3.2 }), max = mk(MAX, { res: 1.6 }), maxHi = mk(MAX, { res: 3.2 });
  const HO = G.hollow, D0 = G.dolls[0];
  const tint = { cool: "#d6dcff", red: "#ffc8c8", dark: "#7a7cc0", car: "#fff0dc", school: "#ffe8d0" };

  // ------------------------------------------------------------------ painting a little camera into Lily's hand (drawn after the folk is drawn)
  let paints = [];
  const camIn = (c, o) => paints.push([c, o]);
  function paintCam(c, o) {
    const S = c.spec, cvs = c.canvas, g = cvs.getContext("2d"), PPM = cvs.width / 1.3, dir = o.dir ?? 1, a = o.armB || [0.14, 0.12];
    const legL = S.h - S.headR * 1.72 - S.bh, hipY = legL * (1 - (o.crouch || 0) * 0.35) + (o.bounce || 0), by = hipY - 0.02, bodyTop = by + S.bh, shY = bodyTop - S.bh * 0.18, shX = S.bw * 0.44;
    const L1 = S.bh * 0.42, L2 = S.bh * 0.4, ex = shX + Math.sin(a[0]) * L1, ey = shY - Math.cos(a[0]) * L1, hx = ex + Math.sin(a[0] + a[1]) * L2, hy = ey - Math.cos(a[0] + a[1]) * L2;
    g.save(); g.setTransform(PPM * dir, 0, 0, -PPM, cvs.width / 2, cvs.height - 0.1 * PPM); g.translate(hx, hy + 0.02); g.lineJoin = "round";
    g.fillStyle = "#3a3e4c"; g.strokeStyle = INK; g.lineWidth = 0.011; g.beginPath(); g.roundRect(-0.07, -0.045, 0.14, 0.09, 0.015); g.fill(); g.stroke();
    g.fillStyle = "#f2c230"; g.fillRect(-0.06, 0.02, 0.05, 0.02); g.fillStyle = "#cfe8ff"; g.beginPath(); g.arc(0.025, -0.002, 0.026, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#5a7ab0"; g.beginPath(); g.arc(0.025, -0.002, 0.012, 0, TAU); g.fill();
    if (o.flash > 0) { g.globalAlpha = clamp(o.flash); const gr = g.createRadialGradient(-0.035, 0.03, 0, -0.035, 0.03, 0.3); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(-0.4, -0.3, 0.8, 0.7); }
    g.restore(); c.card.material.map.needsUpdate = true;
  }

  // ------------------------------------------------------------------ the frame: FINAL LAP's banners and labels, and the game's own HUD
  const banner = (text, col, a, y = H * 0.3, px = 120, dur = 1.6) => { if (a <= 0 || a > dur) return; kit.draw((g) => { const k = a < 0.15 ? a / 0.15 : 1, f = a > dur - 0.25 ? Math.max(0, (dur - a) / 0.25) : 1, s = a < 0.15 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.04); g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.2; g.strokeStyle = "#141018"; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.05) => kit.draw((g) => { if (k <= 0) return; const [x, y] = kit.toScreen(p), s = 0.6 + 0.4 * eo(k * 3), hx = clamp(x + dx, 70 + text.length * px * 0.28, W - 70 - text.length * px * 0.28); kit.ink(g, text, hx, y + dy, px * s, col, rot, clamp(k * 4)); });
  const ink2 = (text, x, y, px, col, k, rot = -0.04) => kit.draw((g) => { if (k <= 0) return; kit.ink(g, text, x, y, px * (0.6 + 0.4 * eo(k * 3)), col, rot, clamp(k * 4)); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const black = (k) => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = "#050308"; g.fillRect(0, 0, W, H); g.restore(); });
  const bubble = (p, text, k, col = INK, dy = -150, dx = 0) => k > 0 && kit.draw((g) => { const [x0, y0] = Array.isArray(p) ? p : kit.toScreen(p), n = Math.max(1, Math.floor(text.length * clamp(k * 2.2))), s = text.slice(0, n);
    g.save(); g.font = "900 50px Nunito, sans-serif"; const tw = Math.max(g.measureText(text).width, 120), bw = tw + 64, bh = 92, x = clamp(x0 + dx - bw / 2, 50, W - 50 - bw), y = y0 + dy - bh;
    g.globalAlpha = clamp(k * 5); g.fillStyle = "#ffffff"; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.roundRect(x, y, bw, bh, 30); g.fill(); g.stroke();
    const tx = clamp(x0 + dx, x + 40, x + bw - 40); g.beginPath(); g.moveTo(tx - 20, y + bh - 4); g.lineTo(tx, y + bh + 30); g.lineTo(tx + 20, y + bh - 4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#ffffff"; g.fillRect(tx - 16, y + bh - 10, 32, 10);
    g.fillStyle = col; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(s, x + 32, y + bh / 2 + 2); g.restore(); });
  const rewindFx = (k, lt) => k > 0.01 && kit.draw((g) => { g.save(); const r = rng(Math.floor(lt * 30) * 5 + 2); g.fillStyle = "#ffffff";
    for (let i = 0; i < 14; i++) { g.globalAlpha = k * (0.12 + r() * 0.2); g.fillStyle = r() > 0.5 ? "#ff4fd8" : "#5fe2ff"; g.fillRect(0, r() * H, W, 3 + r() * 10); } g.fillStyle = "#ffffff";
    g.globalAlpha = k; g.translate(W / 2, H * 0.36); g.strokeStyle = INK; g.lineWidth = 14; g.lineJoin = "round";
    for (const dx of [-70, 50]) { g.beginPath(); g.moveTo(dx + 60, -80); g.lineTo(dx - 60, 0); g.lineTo(dx + 60, 80); g.closePath(); g.stroke(); g.fill(); } g.restore(); });
  const whipDraw = (k) => k > 0.02 && kit.draw((g) => { g.save(); const r = rng(Math.floor(k * 100) + 3); for (let i = 0; i < 40; i++) { g.globalAlpha = k * (0.15 + r() * 0.3); g.fillStyle = r() > 0.5 ? "#ffffff" : "#d8d0ff"; const y = r() * H, w = 200 + r() * 700; g.fillRect(r() * W - w / 2, y, w, 3 + r() * 10); } g.restore(); });
  // the game's HUD, top left: FLOOR n in red, the objective under it (yellow while fuses are missing, green once it has power)
  const hud = (floor, fuses, need = 3, a = 1, o = {}) => a > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(a); const x0 = 60, y0 = 70, pw = o.w ?? 640, ph = 150;
    g.fillStyle = "rgba(10,8,22,.88)"; g.beginPath(); g.roundRect(x0, y0, pw, ph, 32); g.fill(); g.strokeStyle = fuses >= need ? "rgba(125,255,154,.55)" : "rgba(255,59,59,.5)"; g.lineWidth = 5; g.stroke();
    g.font = "400 66px Creepster, Bungee, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#ff3b3b"; g.fillText(`FLOOR ${floor}`, x0 + 34, y0 + 50);
    g.font = "900 34px Nunito, sans-serif"; const pw2 = fuses >= need; g.fillStyle = pw2 ? "#7dff9a" : "#ffe680"; g.fillText(pw2 ? "The elevator has power." : `Fuses ${fuses}/${need}: power the elevator`, x0 + 34, y0 + 112);
    if (o.pop > 0 && o.pop < 1) { g.globalAlpha = clamp(a) * (1 - o.pop); g.strokeStyle = pw2 ? "#7dff9a" : "#ffe680"; g.lineWidth = 6; g.beginPath(); g.roundRect(x0 - o.pop * 30, y0 - o.pop * 30, pw + o.pop * 60, ph + o.pop * 60, 36); g.stroke(); }
    g.restore(); });
  // the game's feed line (say()): a coloured message in the middle of the screen
  const feed = (text, col, k, y = H * 0.62, px = 60) => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k * 5); g.font = `900 ${px}px Nunito, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; const tw = g.measureText(text).width, s = 0.85 + 0.15 * eo(k * 4);
    g.translate(W / 2, y); g.scale(s, s); g.fillStyle = "rgba(8,6,18,.86)"; g.beginPath(); g.roundRect(-tw / 2 - 44, -px * 0.85, tw + 88, px * 1.7, 30); g.fill(); g.fillStyle = col; g.fillText(text, 0, 4); g.restore(); });
  // the game's party list, top right: ROOM code and who is in (and taken / hiding)
  const party = (rows, a = 1) => a > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(a); const pw = 420, x0 = W - 60 - pw, y0 = 70, rh = 62, ph = 78 + rows.length * rh;
    g.fillStyle = "rgba(10,8,22,.88)"; g.beginPath(); g.roundRect(x0, y0, pw, ph, 30); g.fill(); g.strokeStyle = "rgba(159,232,255,.45)"; g.lineWidth = 4; g.stroke();
    g.font = "900 34px Nunito, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#9fe8ff"; g.fillText("ROOM HUSH", x0 + 30, y0 + 42);
    rows.forEach(([name, col, st, stc], i) => { const y = y0 + 78 + i * rh + rh / 2 - 8; g.fillStyle = col; g.fillRect(x0 + 30, y - 20, 10, 40); g.fillStyle = "#ffffff"; g.font = "900 38px Nunito, sans-serif"; g.fillText(name, x0 + 56, y);
      if (st) { g.font = "900 32px Nunito, sans-serif"; g.fillStyle = stc || "#ff5050"; g.textAlign = "right"; g.fillText(st, x0 + pw - 30, y); g.textAlign = "left"; } }); g.restore(); });
  // the game's prompt line at the bottom of the view (hiding, the elevator)
  const prompt = (text, k, y = H * 0.71) => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k * 4); g.font = "800 40px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; const tw = g.measureText(text).width;
    g.fillStyle = "rgba(8,6,18,.82)"; g.beginPath(); g.roundRect(W / 2 - tw / 2 - 34, y - 38, tw + 68, 76, 26); g.fill(); g.fillStyle = "#e8e4f4"; g.fillText(text, W / 2, y + 2); g.restore(); });
  // the between-floors title (the game: FLOOR n, huge and red, and the floor's name under it)
  const floorTitle = (n, sub, a, y = H * 0.3) => a > 0 && kit.draw((g) => { g.save(); const k = clamp(a * 3); g.globalAlpha = k; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "400 190px Creepster, Bungee, sans-serif"; g.lineJoin = "round"; g.lineWidth = 26; g.strokeStyle = "#0a0610"; const jx = Math.sin(a * 53) * 4; g.strokeText(`FLOOR ${n}`, W / 2 + jx, y); g.fillStyle = "#ff3b3b"; g.fillText(`FLOOR ${n}`, W / 2 + jx, y);
    g.font = "900 46px Nunito, sans-serif"; const tw = g.measureText(sub).width; g.fillStyle = "rgba(8,6,18,.85)"; g.beginPath(); g.roundRect(W / 2 - tw / 2 - 36, y + 98, tw + 72, 80, 26); g.fill(); g.fillStyle = "#e4e0ec"; g.fillText(sub, W / 2, y + 140); g.restore(); });

  // ------------------------------------------------------------------ cameras and staging
  const aimC = (cam, pos, look, fov) => aim(cam, pos, look, fov);
  const whip = (cam, lt, dir = 1, d = 0.2) => { if (lt >= d) return 0; const k = 1 - eo(lt / d); cam.rotateY(dir * k * 0.55); return k; };
  const lilyAt = (o = {}) => P(o.c || lily, { pos: o.pos || V(0, 0, -19.6), dir: 1, expr: "worried", armA: [0.25, 0.3], armB: [0.35, 0.6], tint: tint.cool, ...o });
  const maxAt = (o = {}) => P(o.c || max, { pos: o.pos || V(0, 0, 0), dir: 1, expr: "smug", armA: [0.2, 0.2], armB: [0.2, 0.2], tint: tint.cool, ...o });
  const lhead = (p, c = lily) => p.clone().add(V(0, c.spec.h - c.spec.headR * 1.0, 0));
  const elevLook = V(0, 1.45, ZE);
  // the Hollow's spot in the cold open (and the climax): right behind Lily, reaching
  const LP0 = V(0.0, 0, -19.5), HP0 = V(0.28, 0, -18.55);
  const hookHollow = (t, k = 1, o = {}) => HO.pose({ pos: HP0, yaw: Math.PI - 0.1, lean: 0.55, reachA: 0.5 * k, reachB: 0.12, head: [0.5, -0.3], mouth: 0.3 * k, t, twitch: 0.3, glow: 1.3, ...o });
  // the camera that reveals it: from the elevator, looking back at Lily walking toward us, and the thing right behind her
  const revealCam = (k) => aimC(use(G), V(lerp(0.32, 0.28, k), lerp(1.0, 1.02, k), lerp(-22.5, -22.35, k)), V(lerp(0.12, 0.14, k), 1.22, -18.5), 50);
  const lilyFront = (t, o = {}) => lilyAt({ c: lilyHi, pos: LP0, dir: 1, expr: "smile", look: [0, -0.2], walk: t * 1.1, amt: 0.6, armA: [0.2, 0.2], armB: [0.2, 0.2], tint: "#d8ffe4", t, ...o });

  const FX = { grain: 0, vignette: 0.3 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });
  const dofTo = (v, a = 0.0008, m = 0.008) => kit.dofTo(v, a, m);

  const SH = {
    // 1-2. Floor one. The elevator has power. / And something behind Lily just said her name. (behind Lily walking to the
    // green lamp; cut: the Hollow right behind her, reaching; freeze, labels)
    hook(lt, sh) {
      const D = sh.dur, h2 = sh.L("h2"), fz = h2 + 0.02; G.setPower(true); G.elevL.color.set(0x1ec85a); G.elevL.intensity = 2.2; G.setDark(0.3, 1);
      if (lt < h2 - 0.25) { const k = ease(clamp(lt / h2)), lp = V(0.05, 0, lerp(-17.9, -18.6, k)); aimC(use(G), V(lerp(0.35, 0.3, k), lerp(0.95, 0.92, k), lerp(-15.7, -16.6, k)), V(0, 1.25, ZE), 44); hand(use(G), 0.006, lt);
        lilyAt({ c: lilyHi, pos: lp, back: true, walk: lt * 1.1, amt: 0.6, t: lt }); hud(1, 3, 3, (lt - 0.1) / 0.3); G.focus(lp, 6);
        return R0({ capY: H * 0.84 }); }
      const l = lt - (h2 - 0.25), fl = Math.max(0, lt - fz), k = ease(clamp(Math.min(l, 0.27) / 0.27)); revealCam(k * 0.5); if (lt < fz) whipDraw(whip(use(G), l, -1, 0.2));
      const tt = Math.min(lt, fz); lilyFront(tt); hookHollow(tt, 1); G.focus(V(0.2, 0, -18.8), 6);
      if (lt > fz) { flash(0.55 * (1 - fl / 0.25));
        label(lhead(LP0).add(V(-0.62, 0.3, 0)), "LILY", (fl - 0.1) / 0.4, "#ff8ac4", 90, 0, 0, -0.06);
        label(HO.headWorld(), "BEHIND HER", (fl - 0.5) / 0.4, "#ff3b3b", 104, 0, -190, 0.04); }
      return R0({ capY: H * 0.9, post: lt > fz ? { grade: { freeze: 0.35 * clamp(fl * 4), grain: 0 } } : {}, fx: { vignette: 0.36 } });
    },

    // 3. Rewind to the start. (the corridor rushing backwards, away from the elevator)
    rewind(lt, sh) {
      const D = sh.dur, k = ease(clamp(lt / D)); G.setPower(false); G.elevL.intensity = 1.2; G.carL.intensity = 0;
      aimC(use(G), V(0.2, 1.4, lerp(-17, 4, k)), V(0, 1.3, lerp(-25, -8, k)), 50);
      rewindFx(Math.sin(clamp(lt / D) * Math.PI) * 0.9 + 0.1, lt); kit.draw((g) => kit.ink(g, "◀◀ REWIND", W / 2, 230, 96, "#ffffff", 0, 0.9 * (0.6 + 0.4 * Math.sin(lt * 18))));
      ink2("FLOOR 1", W / 2, H * 0.62, 130, "#ff3b3b", (lt - D * 0.4) / 0.3);
      return R0({ fx: { chroma: 0.3 }, capY: H * 0.84 });
    },

    // 4. Still Here. Find the fuses. Power the elevator. Go down. (down the corridor toward the red lamp; the fuses glow on
    // the floor; the words pop on their beats)
    title(lt, sh) {
      const D = sh.dur, k = ease(clamp(lt / D)), fu = wordAt(sh, "s1", /^fuses/i, 0.35), pw = wordAt(sh, "s1", /^power/i, 0.55), dn = wordAt(sh, "s1", /^down/i, 0.9);
      aimC(use(G), V(lerp(0.3, 0.1, k), lerp(1.7, 1.45, k), lerp(3.5, -1.5, k)), V(0, lerp(0.9, 1.2, k), -16), 46); G.focus(V(0, 0, -4), 9);
      [[0.9, -3.2], [-0.8, -9.6], [0.6, -13.8]].forEach(([x, z], i) => { const f = G.fuses[i]; f.visible = true; f.position.set(x, 0.12, z); });
      banner("STILL HERE", "#ff3b3b", lt - 0.05, H * 0.2, 150, Math.max(1.4, fu - 0.1));
      if (lt > fu - 0.1) { ink2("FIND THE FUSES", W / 2, H * 0.12, 96, "#ffe680", (lt - fu + 0.1) / 0.3); [0, 1, 2].forEach((i) => label(G.fuses[i].position.clone().add(V(0, 0.35, 0)), "FUSE", (lt - fu - i * 0.12) / 0.3, "#ffe680", 54)); }
      if (lt > pw - 0.1) { ink2("POWER THE ELEVATOR", W / 2, H * 0.185, 84, "#7dff9a", (lt - pw + 0.1) / 0.3); }
      if (lt > dn - 0.15) ink2("GO DOWN ▼", W / 2, H * 0.25, 110, "#ff3b3b", (lt - dn + 0.15) / 0.3);
      return R0({ capY: H * 0.84 });
    },

    // 5. Max. Thirteen. Scared of nothing. (the flashlight under his chin, the grin)
    max(lt, sh) {
      const D = sh.dur, k = ease(clamp(lt / D)), th = wordAt(sh, "s2", /^thirteen/i, 0.35), no = wordAt(sh, "s2", /^nothing/i, 0.8), mp = V(0.3, 0, -2.5), hp = lhead(mp, max);
      aimC(use(G), hp.clone().add(V(lerp(-0.25, -0.15, k), lerp(-0.12, -0.08, k), lerp(2.2, 1.85, k))), hp.clone().add(V(0, -0.2, 0)), 40); G.focus(mp, 5);
      maxAt({ c: maxHi, pos: mp, expr: lt > no - 0.2 ? "grin" : "smug", look: [-0.3, 0.1], props: { B: "flashlight" }, torch: 1, armB: [2.0, 1.75], armA: [0.25, 0.25], tint: "#e8e4ff", t: lt });
      G.torch(0, hp.clone().add(V(0.1, -0.3, 0.08)), hp.clone().add(V(0, 1.4, 0.5)), 0.6, 1, false);
      ink2("MAX", W / 2, H * 0.1, 140, "#ff9a3a", (lt - 0.05) / 0.4);
      if (lt > th - 0.1) ink2("AGE 13", W / 2, H * 0.17, 90, "#ffffff", (lt - th) / 0.4, 0.03);
      if (lt > no - 0.15) ink2("SCARED OF: NOTHING", W / 2, H * 0.24, 76, "#7dd0ff", (lt - no + 0.15) / 0.3, -0.05);
      return R0({ capY: H * 0.84, post: dofTo(hp) });
    },

    // 6. His sister Lily. Eight. Scared of everything. (small, clutching the camera, sweating; Max's beam swinging past)
    lily(lt, sh) {
      const D = sh.dur, k = ease(clamp(lt / D)), ei = wordAt(sh, "s3", /^eight/i, 0.45), ev = wordAt(sh, "s3", /^everything/i, 0.8), lp = V(-0.3, 0, -3.1), hp = lhead(lp);
      aimC(use(G), hp.clone().add(V(lerp(0.2, 0.1, k), lerp(0.05, 0.08, k), lerp(1.55, 1.3, k))), hp.clone().add(V(0, -0.12, 0)), 40); G.focus(lp, 5);
      const o = { c: lilyHi, pos: lp, expr: lt > ev - 0.2 ? "shock" : "worried", look: [Math.sin(lt * 4) * 0.7, 0.1], armB: [1.1, 1.3], armA: [0.6, 1.4], t: lt, bounce: Math.abs(Math.sin(lt * 30)) * 0.004 };
      lilyAt(o); camIn(lilyHi, o); kit.sweat(hp.clone().add(V(-0.25, 0.12, 0)), lt, 1);
      const sw = Math.sin(lt * 1.6) * 0.9; G.torch(0, V(0.9, 1.1, -1.2), V(-0.4 + sw, 0.9, -6), 0.8);
      ink2("LILY", W / 2, H * 0.1, 140, "#ff8ac4", (lt - 0.05) / 0.4);
      if (lt > ei - 0.1) ink2("AGE 8", W / 2, H * 0.17, 90, "#ffffff", (lt - ei) / 0.4, 0.03);
      if (lt > ev - 0.15) ink2("SCARED OF: EVERYTHING", W / 2, H * 0.24, 72, "#ffe680", (lt - ev + 0.15) / 0.3, -0.05);
      return R0({ capY: H * 0.84, post: dofTo(hp) });
    },

    // 7. Somewhere below you, something gets up. (straight down the elevator shaft; at the bottom, in the red light, a heap; the
    // eyes open; it unfolds, and looks up at you)
    wake(lt, sh) {
      const D = sh.dur, L0 = sh.lead, be = wordAt(sh, "s4", /^below/i, 0.3), ge = wordAt(sh, "s4", /^gets/i, 0.75), k = ease(clamp(lt / D));
      const X = G.SX; aimC(use(G), V(X + lerp(1.15, 0.95, k), lerp(2.4, 2.0, k), lerp(1.15, 0.95, k)), V(X - 0.6, lerp(0.35, 0.9, sm(ge, D, lt)), -0.6), 62); G.focus(V(X, 0, 0), 4); G.setDark(0.5); G.shaftL.intensity = 9;
      const up = sm(ge - 0.1, D - 0.1, lt), eyes = sm(be, be + 0.25, lt) * (Math.sin(lt * 9) > 0.96 ? 0.2 : 1);
      HO.pose({ pos: V(X - 0.7, 0, -0.7), yaw: 0.78, crouch: 1 - up * 0.8, lean: 0.35, head: [lerp(0.8, -0.55, sm(be, ge + 0.3, lt)), 0.35 * (1 - up)], reachA: 0.15 * up, reachB: 0.1 * up, mouth: up * 0.5, eyes, glow: 1.6, t: lt, twitch: up > 0 && up < 1 ? 1 : 0.2 });
      return R0({ capY: H * 0.84, fx: { vignette: 0.5 } });
    },

    // 8. The Hollow hunts by sight and sound. (it walks toward us down the corridor, under the red lamp; long arms, slow)
    hollow(lt, sh) {
      const D = sh.dur, k = ease(clamp(lt / D)), ho = wordAt(sh, "s5", /^hollow/i, 0.2), si = wordAt(sh, "s5", /^sight/i, 0.6), so = wordAt(sh, "s5", /^sound/i, 0.9);
      const hz = lerp(-11.2, -9.6, clamp(lt / D)), hp = V(0.15, 0, hz); aimC(use(G), V(-0.55, lerp(0.7, 0.75, k), lerp(-6.2, -6.5, k)), V(0.1, 1.55, hz), 44); G.focus(hp, 6);
      HO.pose({ pos: hp, yaw: 0.08, walk: lt * 0.55, amt: 0.8, lean: 0.25, head: [0.15, Math.sin(lt * 0.9) * 0.2], t: lt, twitch: 0.25 });
      if (lt > ho - 0.1) label(HO.headWorld().add(V(0, 0.32, 0)), "THE HOLLOW", (lt - ho) / 0.35, "#ff3b3b", 96);
      if (lt > si - 0.1) label(HO.headWorld().add(V(-0.5, -0.1, 0)), "SIGHT", (lt - si) / 0.3, "#ffffff", 80, 0, 0, -0.1);
      if (lt > so - 0.1) label(HO.headWorld().add(V(0.5, -0.4, 0)), "SOUND", (lt - so) / 0.3, "#ffffff", 80, 0, 0, 0.08);
      return R0({ capY: H * 0.84, fx: { vignette: 0.4 } });
    },

    // 9. And your flashlight gives you away. (over Max's shoulder: he swings the beam down the hall, "Helloooo?"; far down it
    // the Hollow's head snaps round into the light)
    light(lt, sh) {
      const D = sh.dur, k = ease(clamp(lt / D)), fl = wordAt(sh, "s6", /^flashlight/i, 0.4), aw = wordAt(sh, "s6", /^away/i, 0.85), mp = V(0.42, 0, -3.95);
      aimC(use(G), V(lerp(0.72, 0.68, k), 1.38, lerp(-1.5, -1.75, k)), V(lerp(0.0, -0.15, k), 1.0, -14), 40); G.focus(V(0, 0, -8), 9);
      const sw = lerp(-0.9, -0.05, sm(0, fl + 0.2, lt)) + Math.sin(lt * 5) * 0.05 * (1 - sm(fl, fl + 0.3, lt)), hp = lhead(mp, max);
      maxAt({ pos: mp, back: true, props: { B: "flashlight" }, torch: 1, armB: [1.6, 0.2], armA: [0.3, 0.3], talk: lt < fl ? 1 : 0, t: lt });
      G.torch(0, hp.clone().add(V(0.25, -0.35, -0.2)), V(sw, 1.1, -13.5), 1.2);
      const turn = sm(aw - 0.5, aw - 0.25, lt); HO.pose({ pos: V(-0.2, 0, -13.8), yaw: lerp(Math.PI * 0.5, 0.05, turn), walk: 0.3, amt: 0.1, lean: 0.2, head: [0.1, 0], headYaw: lerp(0.4, 0, turn), eyes: 1, glow: 1 + turn, t: lt, twitch: turn > 0 && turn < 1 ? 1 : 0.2 });
      bubble(lhead(mp, max), "Helloooo?", (lt - 0.15) / 0.5 * clamp((fl + 0.4 - lt) / 0.15 + 1), INK, -170, -60);
      if (lt > aw - 0.25) label(HO.headWorld().add(V(0, 0.4, 0)), "!", (lt - aw + 0.25) / 0.2, "#ff3b3b", 150);
      return R0({ capY: H * 0.84 });
    },

    // 10. Lily hid in a locker. It never saw her go in. (she slips into the hollow locker, the door shuts; then from inside, through
    // the slats: the Hollow walks past, stops, its head turns to the slats... and it walks on)
    locker(lt, sh) {
      const D = sh.dur, lk = wordAt(sh, "s7", /^locker/i, 0.3), ne = wordAt(sh, "s7", /^never/i, 0.55), cut = lk + 0.45;
      const Lg = G.lockers[1], LZ = Lg.position.z;
      if (lt < cut) { const k = ease(clamp(lt / cut)); aimC(use(G), V(lerp(0.75, 0.65, k), 1.0, LZ + lerp(2.3, 2.0, k)), V(-1.2, 0.75, LZ - 0.15), 44); G.focus(V(-1, 0, LZ), 4);
        const into = sm(0.1, lk + 0.1, lt), door = 1 - sm(lk + 0.1, cut - 0.05, lt); Lg.userData.door.rotation.y = -1.7 * door * sm(0, 0.15, lt) - (lt < 0.15 ? 0 : 0);
        Lg.userData.door.rotation.y = -1.7 * door;
        lilyAt({ pos: V(lerp(-0.4, -1.45, into), 0, LZ + 0.02), dir: -1, expr: "shock", walk: lt * 1.4, amt: 1 - into, look: [-1, 0] });
        return R0({ capY: H * 0.84 }); }
      const l = lt - cut, L = D - cut, X0 = -1.63; Lg.userData.inside.visible = false; aimC(use(G), V(X0, 0.9, LZ), V(2, 0.98, LZ), 60); hand(use(G), 0.0015, lt); G.focus(V(0, 0, LZ), 5);
      // it comes in from the left, stops in front of the slats, turns its head... and walks on
      const arrive = lerp(LZ + 3.2, LZ + 0.15, eo(clamp(l / (L * 0.4)))), leave = sm(L * 0.78, L, l), hz = lerp(arrive, LZ - 2.8, leave);
      const look = sm(L * 0.42, L * 0.55, l) * (1 - sm(L * 0.72, L * 0.8, l));
      HO.pose({ pos: V(0.35, 0, hz), yaw: Math.PI - 0.06 + look * 1.45, walk: l * 0.5, amt: look > 0.5 ? 0.05 : 0.75, lean: 0.3 + look * 0.55, crouch: look * 0.6, head: [0.25 - look * 0.5, look * 0.35], eyes: 1, glow: 1 + look, headYaw: 0, t: lt, twitch: look > 0.3 ? 0.8 : 0.2, mouth: look * 0.2 });
      prompt("Hiding. E to step out. Hold your breath.", (l - 0.25) / 0.3, H * 0.13);
      return R0({ capY: H * 0.84, fx: { vignette: 0.55 } });
    },

    // 11. Max grabbed a fuse, and ran. Too loud. (a fuse at his feet, FUSE 1/3; he runs at us, STOMP STOMP; far behind him its
    // eyes come round and it charges)
    run(lt, sh) {
      const D = sh.dur, gr = wordAt(sh, "s8", /^grabbed/i, 0.2), rn = wordAt(sh, "s8", /^ran/i, 0.45), lo = wordAt(sh, "s8", /^loud/i, 0.85);
      const run = sm(rn - 0.3, rn, lt), mz = lerp(-9.8, -7.2, clamp((lt - rn + 0.3) / (D - rn + 0.3))) , mp = V(0.25, 0, run > 0 ? mz : -9.8);
      const k = ease(clamp(lt / D)); aimC(use(G), V(-0.35, lerp(1.1, 1.0, k), lerp(-6.0, -5.2, k)), V(0.15, 1.0, -11), 46); G.focus(V(0, 0, -9), 6);
      const took = lt > gr + 0.15; if (!took) { G.fuses[0].visible = true; G.fuses[0].position.set(0.45, 0.12, -10.1); }
      maxAt({ pos: mp, dir: -1, expr: run > 0 ? "laugh" : "grin", walk: run > 0 ? lt * 2.6 : 0, amt: run, crouch: run > 0 ? 0 : 0.5 * sm(gr - 0.4, gr, lt) * (1 - sm(gr + 0.15, gr + 0.4, lt)), props: { B: "flashlight" }, torch: 1, armB: run > 0 ? [2.3, 0.4] : [0.9, 0.3], armA: run > 0 ? [2.5, 0.6] : [0.8, 0.2], look: [-0.6, 0], t: lt, bounce: run * Math.abs(Math.sin(lt * 16)) * 0.05 });
      if (lt < gr + 0.2) label(lhead(mp, max).add(V(0, 0.42, 0)), "♥ LAST HEART", (lt - 0.05) / 0.3 * clamp((gr + 0.2 - lt) / 0.15), "#ff5070", 62);
      if (took) hud(1, 1, 3, 1, { pop: (lt - gr - 0.15) / 0.5 });
      if (took) feed("Fuse 1/3", "#ffe680", (lt - gr - 0.15) * 2 * clamp((rn + 0.2 - lt) / 0.2), H * 0.46);
      if (lt > lo - 0.5) { [0, 1, 2].forEach((i) => { const tt = lo - 0.5 + i * 0.22; label(mp.clone().add(V(i % 2 ? 0.55 : -0.5, 1.35 + i * 0.12, 0)), "STOMP!", (lt - tt) / 0.2 * clamp((tt + 0.55 - lt) / 0.15), "#ffffff", 70, 0, 0, i % 2 ? 0.12 : -0.12); }); }
      const ch = sm(lo - 0.3, D, lt); HO.pose({ pos: V(-0.3, 0, lerp(-16.5, -12.5, ch)), yaw: 0.05, walk: lt * 1.1, amt: ch, lean: 0.35 + ch * 0.35, reach: ch * 0.6, head: [0.2, 0], eyes: 1, glow: 1 + ch, mouth: ch * 0.5, t: lt, twitch: 0.5 });
      return R0({ capY: H * 0.84 });
    },

    // 12. (the silence) the lights die; its face, right there (the jump scare). Max was taken. (black, the game's red feed line)
    taken(lt, sh) {
      const L0 = sh.lead, j = L0 - 0.55, k = clamp(lt / j);
      if (lt < j) { aimC(use(G), V(-0.1, 1.15, lerp(-5.2, -5.6, k)), V(0.2, 1.0, -9), 46); shake(use(G), 0.01, lt); G.focus(V(0, 0, -7), 6);
        const mp = V(0.2, 0, lerp(-7.0, -6.3, k)); G.setDark(sm(j - 0.45, j - 0.1, lt) * (Math.sin(lt * 40) > 0 ? 1 : 0.6));
        maxAt({ pos: mp, dir: -1, expr: "shock", walk: lt * 2.8, amt: 1, look: [1, 0.2], props: { B: "flashlight" }, torch: 1, armB: [2.3, 0.4], armA: [2.5, 0.6], t: lt, bounce: Math.abs(Math.sin(lt * 16)) * 0.05 });
        HO.pose({ pos: V(0.1, 0, lerp(-10.5, -8.4, k)), yaw: 0, walk: lt * 1.4, amt: 1, lean: 0.6, reach: 0.8, head: [0.1, 0], mouth: 0.6, eyes: 1, glow: 1.8, t: lt, twitch: 0.6 });
        return R0({ capY: H * 0.84 }); }
      const l = lt - j;
      if (l < 0.5) { const hp = V(0, 0, -6.4); G.setDark(0.9); HO.pose({ pos: hp, yaw: 0, lean: 0.55, reach: 1, head: [-0.1, 0.25], mouth: 1, eyes: 1, glow: 0.3, t: lt, twitch: 1 });
        const hw = HO.headWorld(), z = eo(l / 0.18); aimC(use(G), hw.clone().add(V(0.02, -0.02, lerp(1.4, 0.55, z))), hw.clone().add(V(0, -0.03, 0)), 44); shake(use(G), 0.03 * (1 - l * 1.5), lt);
        flash(0.5 * clamp(1 - l / 0.06), "#ffffff"); return R0({ capY: H * 0.88, fx: { vignette: 0.25 } }); }
      aimC(use(G), V(0, 1.2, -5), V(0, 1.2, -9), 44); black(1);
      feed("Max was taken.", "#ff5050", (lt - j - 0.55) / 0.3, H * 0.45, 76);
      return R0({ capY: H * 0.62 });
    },

    // 13. Reach the next floor, and Max comes back. (Lily alone in the corridor, his flashlight on the floor, still on; the party
    // list: Max, taken; the game's line for him)
    rule(lt, sh) {
      const D = sh.dur, k = ease(clamp(lt / D)), nx = wordAt(sh, "s10", /^next/i, 0.3), cb = wordAt(sh, "s10", /^comes/i, 0.75), lp = V(-0.2, 0, -5.4), hp = lhead(lp);
      aimC(use(G), V(lerp(0.9, 0.7, k), lerp(0.75, 0.8, k), lerp(-3.4, -3.8, k)), hp.clone().add(V(0, 0.3, 0)), 44); G.focus(lp, 5);
      lilyAt({ pos: lp, expr: "sad", look: [0.4, -0.5], armA: [0.2, 0.2], armB: [0.2, 0.2], t: lt, tears: 0.4 });
      G.torch(1, V(0.55, 0.06, -4.4), V(-1.6, 0.0, -4.9), 0.7, 0.8);
      party([["Lily (you)", "#ff6fb0", "", ""], ["Max", "#ff8a1a", "taken", "#ff5050"]], (lt - 0.05) / 0.3);
      if (lt > nx - 0.15) ink2("REACH FLOOR 2...", W / 2, H * 0.18, 92, "#ffe680", (lt - nx + 0.15) / 0.3);
      if (lt > cb - 0.15) ink2("...AND MAX COMES BACK", W / 2, H * 0.245, 82, "#7dff9a", (lt - cb + 0.15) / 0.3);
      return R0({ capY: H * 0.84, post: dofTo(hp) });
    },

    // 14. Lily turned her light off. In the dark, it has to listen. (CLICK: the hall goes dark but for the red lamps; it comes
    // past her, head cocked, listening; she holds her breath)
    dark(lt, sh) {
      const D = sh.dur, of = wordAt(sh, "s11", /^off/i, 0.3), li = wordAt(sh, "s11", /^listen/i, 0.85), k = ease(clamp(lt / D)), lp = V(-0.35, 0, -8.9), hp = lhead(lp);
      const off = lt > of - 0.05 ? 1 : 0; G.setDark(0.82 * off, 1);
      aimC(use(G), V(lerp(0.5, 0.42, k), lerp(1.05, 1.0, k), lerp(-6.6, -6.9, k)), V(-0.45, 0.95, -10.5), 46); G.focus(V(-0.4, 0, -9.8), 6);
      lilyAt({ pos: lp, dir: 1, expr: off ? "shock" : "worried", look: [0.8, 0], armA: off ? [2.2, 2.2] : [0.4, 0.3], armB: off ? [0.5, 0.3] : [1.0, 0.9], props: off ? {} : { B: "flashlight" }, torch: off ? 0 : 1, tint: off ? tint.dark : tint.cool, t: lt });
      if (!off) G.torch(1, hp.clone().add(V(0.15, -0.35, 0)), V(0.6, 0.6, -13), 0.9);
      const pass = clamp((lt - of) / (D - of + 0.4)), hz = lerp(-13.2, -10.4, pass);
      HO.pose({ pos: V(0.1, 0, hz), yaw: 0.05 - pass * 0.3, walk: lt * 0.4, amt: 0.6, lean: 0.4, head: [0.3, 0.55 * sm(li - 0.6, li, lt)], headYaw: -0.6 * sm(li - 0.6, li, lt), eyes: 1, glow: 1.4, t: lt, twitch: 0.3 });
      if (lt > of - 0.05) { label(hp.clone().add(V(0.3, 0.25, 0)), "CLICK", (lt - of) / 0.2 * clamp((of + 0.8 - lt) / 0.2), "#ffffff", 76); }
      if (lt > li - 0.15) label(HO.headWorld().add(V(0.45, 0.25, 0)), "LISTENING...", (lt - li + 0.15) / 0.3, "#9fe8ff", 70);
      return R0({ capY: H * 0.84, fx: { vignette: 0.5 } });
    },

    // 15. Fuse two. Fuse three. (two quick grabs, the HUD ticking; the lamp over the elevator turns green)
    fuses(lt, sh) {
      const D = sh.dur, f2 = wordAt(sh, "s12", /^two/i, 0.3), f3 = wordAt(sh, "s12", /^three/i, 0.8), half = (f2 + f3) / 2 - 0.15;
      G.setDark(0.75, 1);
      if (lt < half) { const k = ease(clamp(lt / half)), fp = V(-0.9, 0.12, -12.2); if (lt < f2 - 0.05) { G.fuses[1].visible = true; G.fuses[1].position.copy(fp); }
        aimC(use(G), V(lerp(0.35, 0.3, k), lerp(1.15, 1.1, k), lerp(-10.3, -10.5, k)), fp.clone().add(V(0.1, 0.45, 0)), 44); G.focus(fp, 4);
        lilyAt({ pos: V(-0.75, 0, -12.45), dir: -1, crouch: 0.5, expr: "determined", armA: [1.3, 0.3], tint: tint.dark, t: lt });
        hud(1, lt > f2 ? 2 : 1, 3, 1, { pop: (lt - f2) / 0.5 }); return R0({ capY: H * 0.84 }); }
      const l = lt - half, k = ease(clamp(l / (D - half))), fp = V(0.85, 0.12, -15.6); if (lt < f3 - 0.05) { G.fuses[2].visible = true; G.fuses[2].position.copy(fp); }
      G.setPower(lt > f3 + 0.05); if (lt > f3 + 0.05) { G.elevL.color.set(0x1ec85a); G.elevL.intensity = 2.4; }
      aimC(use(G), V(lerp(0.0, -0.1, k), lerp(0.9, 1.05, k), lerp(-13.6, -14.2, k)), V(0.3, lerp(0.6, 1.5, sm(f3, D, lt)), lerp(-15.6, -22, sm(f3, D, lt))), 44); G.focus(fp, 5);
      lilyAt({ pos: V(0.7, 0, -15.9), dir: 1, crouch: 0.5 * (1 - sm(f3, f3 + 0.3, lt)), expr: lt > f3 ? "happy" : "determined", armB: [1.3, 0.3], tint: tint.dark, t: lt });
      hud(1, lt > f3 ? 3 : 2, 3, 1, { pop: (lt - f3) / 0.5 });
      feed("The elevator hums. It has power.", "#7dff9a", (lt - f3 - 0.15) / 0.3, H * 0.46, 54);
      return R0({ capY: H * 0.84 });
    },

    // 16. Then a whisper: behind you, Lily. (back to the cold open, slower: Lily walking to the green lamp, and the thing behind her)
    whisper(lt, sh) {
      const D = sh.dur, k = ease(clamp(lt / D)), bh = wordAt(sh, "s13", /^behind/i, 0.6); G.setPower(true); G.setDark(0.45, 1);
      const lp = V(0.05, 0, lerp(-18.9, -19.4, clamp(lt / D)));
      if (lt < bh - 0.1) { G.elevL.color.set(0x1ec85a); G.elevL.intensity = 2.2; aimC(use(G), V(lerp(0.4, 0.3, k), 0.95, lerp(-16.4, -16.9, k)), V(0, 1.25, ZE), 44); lilyAt({ c: lilyHi, pos: lp, back: true, walk: lt * 0.7, amt: 0.5, t: lt, tint: tint.cool }); G.focus(lp, 6);
        hud(1, 3, 3, 1); return R0({ capY: H * 0.84 }); }
      revealCam(0.5 + 0.5 * clamp((lt - bh) / (D - bh))); lilyFront(lt, { expr: "shock", look: [0.3, 0.3], walk: lt * 0.3, amt: 0.15, tint: tint.cool }); hookHollow(lt, 1, { head: [0.45, 0.35], mouth: 0.35 }); G.focus(V(0.2, 0, -18.3), 6);
      kit.draw((g) => { if (lt < bh) return; const [x, y] = kit.toScreen(lhead(LP0).add(V(0.25, 0.35, 0))), a = clamp((lt - bh) / 0.4) * (0.75 + 0.25 * Math.sin(lt * 20)); const fl = lt - bh < 0.3 ? (Math.sin((lt - bh) * 60) > 0 ? 1 : 0.25) : 1; g.save(); g.globalAlpha = fl; g.font = "italic 900 64px Nunito, sans-serif"; g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = 14; g.strokeStyle = "#14060c"; const tx = clamp(x, 340, W - 340), ty = y - 40; g.strokeText("behind you, Lily...", tx, ty); g.fillStyle = "#ff4a5a"; g.fillText("behind you, Lily...", tx, ty); g.restore(); });
      return R0({ capY: H * 0.86, fx: { vignette: 0.45 } });
    },

    // 17. One camera flash. Now! (she spins round, the camera up; it lunges, arms out, jaw open, in slow motion; NOW: FLASH)
    flash(lt, sh) {
      const D = sh.dur, nw = wordAt(sh, "s14", /^now/i, 0.8), fl = nw + 0.08, k = clamp(lt / fl), lp = V(0.05, 0, -19.5); G.setPower(true); G.setDark(0.45, 1);
      const lunge = eo(k), hp = V(0.3, 0, lerp(-17.3, -18.25, lunge));
      aimC(use(G), V(lerp(0.75, 0.7, k), lerp(1.0, 0.95, k), lerp(-21.0, -20.8, k)), V(0.2, 1.45, -17.5), lerp(48, 44, k)); G.focus(V(0.2, 0, -18.5), 5);
      const fk = lt > fl ? Math.exp(-(lt - fl) * 12) : 0, st = sm(fl, fl + 0.25, lt);
      const o = { c: lilyHi, pos: lp, dir: -1, back: true, expr: "determined", armA: [1.9, 0.2], armB: [1.9, 0.2], tint: tint.cool, t: lt };
      lilyAt(o);
      HO.pose({ pos: hp, yaw: Math.PI - 0.05, lean: lerp(0.5, 0.75, lunge) - st * 0.6, reach: lerp(0.6, 1, lunge) * (1 - st), stun: st, head: [lerp(0.2, -0.05, lunge), 0.2], mouth: lerp(0.4, 1, lunge) * (1 - st * 0.7), eyes: 1, glow: 2, t: lt, twitch: 0.5 });
      G.flashL.position.copy(lp).add(V(0, 0.9, 0.4)); G.flashL.intensity = lt > fl ? 8 * Math.exp(-(lt - fl) * 16) : 0;
      if (lt < fl) ink2("FILM: 1", W * 0.75, H * 0.66, 70, "#cfe8ff", (lt - 0.2) / 0.3, 0.04);
      flash(fk * 0.75);
      if (lt > fl) banner("FLASH!", "#ffffff", lt - fl, H * 0.22, 170, D - fl + 0.2);
      return R0({ capY: H * 0.86, fx: { vignette: 0.4 } });
    },

    // 18. Stunned. The doors closed. (it reels, arms over its face; Lily backs into the car; from inside, the doors slide shut on it)
    doors(lt, sh) {
      const D = sh.dur, cl = wordAt(sh, "s15", /^closed/i, 0.7), cut = Math.max(0.5, cl - 1.05); G.setPower(true); G.setDark(0.45, 1);
      if (lt < cut) { const k = ease(clamp(lt / cut)), hp = V(0.3, 0, -18.2); aimC(use(G), V(-0.9, 1.0, lerp(-20.6, -20.3, k)), V(0.25, 1.5, -18.2), 46); G.focus(hp, 5);
        HO.pose({ pos: hp, yaw: Math.PI - 0.3, lean: -0.15, stun: 1, head: [-0.3, 0.4], mouth: 0.5, eyes: 0.15, t: lt, twitch: 1 });
        lilyAt({ pos: V(0.05, 0, lerp(-19.6, -20.6, k)), dir: -1, expr: "determined", walk: lt * 1.2, amt: 0.7, armA: [0.6, 0.3], tint: tint.cool, t: lt });
        label(HO.headWorld().add(V(0, 0.45, 0)), "STUNNED", (lt - 0.05) / 0.3, "#9fe8ff", 100); return R0({ capY: H * 0.84 }); }
      const l = lt - cut, sh2 = sm(0.1, cl - cut + 0.08, l); G.setDoors(1 - sh2); G.doors.forEach((d) => d.material.color.set(0x55607e)); G.carL.intensity = 3; G.setDark(0.6, 1); G.elevL.intensity = 0.4 + 2 * (1 - sh2);
      aimC(use(G), V(0.12, 1.15, ZE - 2.32), V(0.05, 1.05, -18), 72); G.focus(V(0, 0, ZE - 1), 4);
      const wake = sm(cl - cut - 0.35, cl - cut - 0.05, l); HO.pose({ pos: V(0.2, 0, lerp(-18.6, -20.2, wake)), yaw: Math.PI, lean: lerp(-0.1, 0.6, wake), stun: 1 - wake, reach: wake, head: [0, 0.2], mouth: wake, eyes: lerp(0.15, 1, wake), glow: 2, t: lt, twitch: 1 });
      if (l > cl - cut + 0.05) { flash(0.25 * clamp(1 - (l - cl + cut - 0.05) / 0.15)); banner("GOING DOWN", "#7dff9a", l - (cl - cut) - 0.1, H * 0.25, 120, 1.2); }
      return R0({ capY: H * 0.84 });
    },

    // 19. Floor two. And Max is back. (the car: the number turns to 2, the doors open, the game's floor title; Max, right there)
    floor2(lt, sh) {
      const D = sh.dur, mb = wordAt(sh, "s16", /^back/i, 0.85), op = sm(0.35, 1.0, lt); G.drawNum(lt > 0.25 ? 2 : 1); G.setDoors(op); G.setPower(false); G.carL.intensity = 3.5; G.doors.forEach((d) => d.material.color.set(0x55607e));
      const k = ease(clamp(lt / D)); aimC(use(G), V(0.12, 1.05, ZE - lerp(2.3, 2.15, k)), V(0.05, 1.05, -18), 50); G.focus(V(0, 0, ZE + 1), 5);
      const mp = V(0.25, 0, ZE + 1.4); if (op > 0.3) maxAt({ pos: mp, expr: lt > mb - 0.2 ? "grin" : "smile", armB: [2.6 + Math.sin(lt * 12) * 0.25, 0.3], armA: [0.2, 0.2], tint: tint.cool, t: lt });
      floorTitle(2, "Ward B", (lt - 0.15) / 1, H * 0.2);
      if (lt > mb - 0.15) { party([["Lily (you)", "#ff6fb0", "", ""], ["Max", "#ff8a1a", "back! ♥", "#7dff9a"]], (lt - mb + 0.15) / 0.3); }
      return R0({ capY: H * 0.84 });
    },

    // 20. He says he let it catch him. (Max, arms crossed, chin up; Lily's side-eye: "Sure.")
    fume(lt, sh) {
      const D = sh.dur, k = ease(clamp(lt / D)), mp = V(0.33, 0, ZE + 1.2), hp = lhead(mp, max), lp = V(-0.3, 0, ZE + 1.05);
      aimC(use(G), V(lerp(0.08, 0.04, k), 0.95, ZE + lerp(3.3, 3.0, k)), V(0.02, 0.8, ZE + 1.1), 44); G.focus(mp, 4);
      maxAt({ c: maxHi, pos: mp, dir: -1, expr: "smug", look: [0.3, 0.3], armA: [1.0, 2.1], armB: [1.0, 2.1], tint: tint.cool, t: lt });
      lilyAt({ c: lilyHi, pos: lp, dir: 1, expr: "bored", look: [0.8, 0.1], armA: [0.5, 1.2], armB: [0.2, 0.2], tint: tint.cool, t: lt });
      bubble(hp, "I let it catch me.", (lt - 0.15) / 0.6, INK, 40, -150);
      if (lt > D * 0.6) bubble(lhead(lp), "Sure.", (lt - D * 0.6) / 0.3, INK, -40, -210);
      return R0({ capY: H * 0.86, post: dofTo(hp) });
    },

    // 21. Floor three: the dolls. They only move when nobody's looking. (the doors open on the Old School Wing; a doll, far down
    // the hall; they look at each other; it is closer; they look back... it is right there)
    tease(lt, sh) {
      const D = sh.dur, E = sh.E("s18"), dl = wordAt(sh, "s18", /^dolls/i, 0.3), mv = wordAt(sh, "s18", /^move/i, 0.6), lk = wordAt(sh, "s18", /^looking/i, 0.9);
      G.setTheme("school"); G.drawNum(3); G.setDoors(1); G.doors.forEach((d) => d.material.color.set(0x55607e)); G.setDark(0.3, 1);
      const look = (z, o = {}) => { aimC(use(G), V(0.05, 1.05, ZE - 2.3), V(0.05, 0.95, -15), 48); G.focus(V(0, 0, -19), 6);

        D0.pose({ pos: V(0.05, 0, z), yaw: Math.PI, head: o.head || [0, 0] }); };
      if (lt < mv - 0.35) { look(-13); floorTitle(3, "The Old School Wing · the dolls are awake", (lt - 0.05) / 1, H * 0.2); if (lt > dl) label(D0.headWorld().add(V(0, 0.35, 0)), "DOLL", (lt - dl) / 0.3, "#ff8a9a", 70); return R0({ capY: H * 0.84 }); }
      if (lt < mv + 0.35) { // they look at each other
        aimC(use(G), V(0.0, 1.0, ZE + 1.3), V(0, 0.8, ZE - 1.0), 44); G.focus(V(0, 0, ZE - 1.0), 3); G.setDoors(1);
        lilyAt({ pos: V(-0.25, 0, ZE - 0.95), dir: 1, expr: "worried", look: [1, 0.1], armA: [0.3, 0.3], tint: tint.car, t: lt }); maxAt({ pos: V(0.27, 0, ZE - 1.05), dir: -1, expr: "worried", look: [-1, -0.1], armA: [0.3, 0.3], armB: [0.3, 0.3], tint: tint.car, t: lt });
        return R0({ capY: H * 0.84 }); }
      const bs = Math.min(D - 0.9, lk + 0.1);
      if (lt < bs) { look(-17.5, { head: [0.1, 0.25] }); return R0({ capY: H * 0.84 }); }
      // the last look: the lights blink, and it is right at the doors
      const l = lt - bs, blink = l < 0.22; G.setDark(blink ? 0.95 : 0.4, blink ? 0.2 : 1);
      const dp = V(0.02, 0, ZE + 0.1); D0.pose({ pos: dp, yaw: Math.PI + 0.02, head: [-0.15, 0.35] }); D0.root.scale.setScalar(1.0);
      const hw = D0.headWorld(), z = eo(clamp((l - 0.22) / 0.12)); aimC(use(G), hw.clone().add(V(0.0, -0.02, lerp(-1.6, -0.5, z))), hw.clone().add(V(0, -0.03, 0)), 42);
      if (!blink) { shake(use(G), 0.02 * clamp(1 - (l - 0.22) * 2), lt); flash(0.45 * clamp(1 - (l - 0.22) / 0.12), "#ff2a3a"); }
      if (blink) black(0.85);
      black(sm(D - 0.25, D, lt));
      return R0({ capY: H * 0.84, fx: { vignette: 0.5 } });
    },
  };

  const resetAll = (t) => { paints = []; G.reset(t); G.dolls.forEach((d) => (d.root.visible = false)); };
  for (const kk of Object.keys(SH)) { const f0 = SH[kk]; SH[kk] = (lt, sh, t) => { resetAll(t); return f0(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { update: () => paints.forEach(([c, o]) => paintCam(c, o)),
    cta: { at: (a, b, wt) => ({ freeText: "DON'T TURN AROUND.", chips: [["STILL HERE", "#ff3b3b"]], tFree: a.t + 0.05, genres: [wt(a, /^still/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = () => 0;
  return route;
}
