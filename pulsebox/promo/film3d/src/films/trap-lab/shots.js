// TRAP LAB. A "troll room" story in a blocky world, acting out Chaos Climb (pulsebox/public/games/chaos-climb.html).
// Cold open: Benny (BennyBean, a cheerful noob in a propeller beanie) falls through a cracked block into the spike pit and
// the DEATHS counter slams to 99. Then his first day: spawn, the course to the green EXIT door, and his friend Zane
// (ZaneZoom) already up on the ledge, laughing. The deaths pile up, one trap at a time, each with the warning he ignored:
// he stops on a cracked block, stands on the little holes, walks into the thin dotted line, stands under the shaking
// block, walks at the red eye. 99. He sits down, and finally reads the poster: "Died? Look again. The clue was there!"
// Then the perfect run: keep moving over the cracks, don't stop on the holes, wait for the laser, go when the crusher lifts,
// hop the dart, touch the flag (SAVED!), grab the data chip, through the EXIT door: Level clear! The twist: Zane jumps in
// to show how easy it is, stops on the very first crack and drops: his counter reads 1. Benny, from the top: "look again :)".
import * as THREE from "three";
import { createTrapLab, COL } from "../../sets/traplab.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake } from "../../sets/kit.js";
import { makeBlocky, BENNY, ZANE } from "./blocky.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const INK = "#1d1b1f", BF = "Bungee, 'Luckiest Guy', sans-serif";
const SKULL = new Path2D("M12 3c-5 0-8 3.3-8 7.4 0 2.3 1 3.8 2.3 4.8V19h3v-2h1.4v2h2.6v-2h1.4v2h3v-3.8c1.3-1 2.3-2.5 2.3-4.8C20 6.3 17 3 12 3z");

export async function makeShots(renderer, tl) {
  const G = createTrapLab();
  const benny = makeBlocky(BENNY), zane = makeBlocky(ZANE); G.scene.add(benny.group, zane.group);
  celShade(G, { width: 0.0072 });
  const kit = makeKit(tl, { lab: G }), { use, wordAt, draw, toScreen } = kit;
  const line = (id) => tl.lines.find((l) => l.id === id);

  // ------------------------------------------------------------------ 2D: name tags, chat bubbles, the DEATHS pill, banners, puffs
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const life = (lt, t0, t1, fi = 0.12, fo = 0.15) => (lt < t0 || lt > t1 ? 0 : Math.min(clamp((lt - t0) / fi), clamp((t1 - lt) / fo)));
  // a username over a head: a dark rounded tag, white name
  const tag = (av, text, a, k = 1) => a > 0 && draw((g) => { const [x, y] = toScreen(av.headTop(0.18)); g.save(); g.globalAlpha = a; g.font = "900 42px Nunito, sans-serif"; const w = g.measureText(text).width + 48, s = 0.7 + 0.3 * eo(k * 3);
    g.translate(x, y - 30); g.scale(s, s); g.fillStyle = "#1c1a28"; rr(g, -w / 2, -31, w, 62, 24); g.fill(); g.lineWidth = 4; g.strokeStyle = "#ffffff"; g.globalAlpha = a * 0.35; g.stroke(); g.globalAlpha = a;
    g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 0, 2); g.restore(); });
  // a chat bubble beside a head (side +1 = to its right on screen), its tail pointing at the head; kept inside the frame
  const bubble = (av, text, a, side = 1, o = {}) => a > 0 && draw((g) => { const [hx, hy] = toScreen(av.headPos()); const px = o.px ?? 58; g.save(); g.font = `900 ${px}px Nunito, sans-serif`;
    const tw = g.measureText(text).width, w = tw + 70, h = px * 1.55; let bx = hx + side * (o.dx ?? (w / 2 + 120)), by = hy - (o.dy ?? 150); bx = clamp(bx, 50 + w / 2, W - 50 - w / 2); by = clamp(by, 120 + h / 2, H - 200);
    const s = 0.75 + 0.25 * eo(clamp(a * 1.5)); g.globalAlpha = clamp(a * 1.2); g.translate(bx, by); g.scale(s, s);
    const tx = (hx + side * 70 - bx) / s, ty = (hy - 40 - by) / s, ax = clamp(tx * 0.4, -w / 2 + 40, w / 2 - 40);
    g.lineJoin = "round"; g.lineWidth = 8; g.strokeStyle = INK; g.fillStyle = "#ffffff";
    g.beginPath(); g.moveTo(ax - 26, h / 2 - 4); g.lineTo(clamp(tx, -w, w) * 0.55, Math.max(h / 2 + 46, Math.min(ty, h / 2 + 90))); g.lineTo(ax + 26, h / 2 - 4); g.closePath(); g.fill(); g.stroke();
    rr(g, -w / 2, -h / 2, w, h, h / 2.2); g.fill(); g.stroke(); g.beginPath(); g.moveTo(ax - 22, h / 2 - 4); g.lineTo(ax + 22, h / 2 - 4); g.lineWidth = 10; g.strokeStyle = "#ffffff"; g.stroke();
    g.fillStyle = "#1f1b2e"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 0, 3); g.restore(); });
  // the DEATHS pill, in the game's sticker style (paper, ink outline, hard shadow, the game's own skull icon)
  const deaths = (n, pop = 99, o = {}) => draw((g) => { const x = o.x ?? W / 2, y = o.y ?? 210, a = o.a ?? 1; if (a <= 0) return; const s = (o.s ?? 1) * (pop >= 0 && pop < 0.6 ? 1 + 0.4 * Math.exp(-pop * 9) : 1);
    g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s); g.font = `400 70px ${BF}`; const txt = `DEATHS: ${n}`, tw = g.measureText(txt).width, w = tw + 160, h = 112;
    g.fillStyle = INK; rr(g, -w / 2 + 10, -h / 2 + 10, w, h, 30); g.fill(); g.fillStyle = pop >= 0 && pop < 0.35 ? "#ffe3e3" : "#fffaf0"; rr(g, -w / 2, -h / 2, w, h, 30); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    g.save(); g.translate(-w / 2 + 28, -40); g.scale(3.4, 3.4); g.fillStyle = "#ffffff"; g.strokeStyle = INK; g.lineWidth = 2; g.fill(SKULL); g.stroke(SKULL); g.fillStyle = INK; g.beginPath(); g.arc(8.6, 10.6, 2, 0, TAU); g.arc(15.4, 10.6, 2, 0, TAU); g.fill(); g.restore();
    g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = pop >= 0 && pop < 0.35 ? "#e8203a" : INK; g.fillText(txt, -w / 2 + 122, 6);
    if (o.name) { g.font = "900 40px Nunito, sans-serif"; const nw = g.measureText(o.name).width + 40; g.fillStyle = "#1c1a28"; rr(g, -nw / 2, -h / 2 - 64, nw, 56, 20); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(o.name, 0, -h / 2 - 34); }
    if (o.chip != null) { const cx = w / 2 + 70; g.fillStyle = INK; rr(g, cx - 50, -46, 110, 102, 26); g.fill(); g.fillStyle = "#fffaf0"; rr(g, cx - 60, -56, 110, 102, 26); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
      g.save(); g.translate(cx - 5, -5); const on = o.chip; g.globalAlpha = a * (on ? 1 : 0.3); const cs = on && o.chipPop != null && o.chipPop < 0.5 ? 1 + 0.5 * Math.exp(-o.chipPop * 8) : 1; g.scale(cs, cs);
        g.lineWidth = 5; g.strokeStyle = INK; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(k * 11, -24); g.lineTo(k * 11, -34); g.moveTo(k * 11, 24); g.lineTo(k * 11, 34); g.moveTo(-24, k * 11); g.lineTo(-34, k * 11); g.moveTo(24, k * 11); g.lineTo(34, k * 11); g.stroke(); }
        g.fillStyle = "#2bd99a"; g.fillRect(-24, -24, 48, 48); g.strokeRect(-24, -24, 48, 48); g.fillStyle = "#1f1b2e"; g.fillRect(-11, -11, 22, 22); g.restore(); }
    g.restore(); });
  // a rolling count from a to b over 0.45 s
  const roll = (a, b, k) => (k <= 0 ? a : k >= 0.45 ? b : Math.round(lerp(a + 1, b, Math.pow(k / 0.45, 0.6))));
  // a game-style banner (KEEP MOVING!, SAVED!): pops in, holds, fades
  // a title never touches his head: it rides up above the hat top (propeller and jump apex included) and, if it can't
  // fit under the deaths pill, the shot logs it (window.__bannerHit) so a frame check can catch it
  const banner = (text, col, a, y = H * 0.22, px = 120, dur = 1.6, rot = -0.04, av = null) => { if (a < 0 || a > dur) return;
    if (av) { const [, hy] = toScreen(av.headTop(0.12)), half = px * 0.66; if (y + half > hy - 28) y = hy - 28 - half; if (y - half < 250) { y = 250 + half; (window.__bannerHit ||= []).push([text, +a.toFixed(2), Math.round(hy)]); } }
    draw((g) => { const k = clamp(a / 0.14), f = clamp((dur - a) / 0.25), s = a < 0.14 ? 0.6 + 0.4 * k : 1 + 0.03 * Math.sin(a * 20) * Math.exp(-a * 3);
    g.save(); g.globalAlpha = k * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(rot); g.font = `400 ${px}px ${BF}`; const tw = g.measureText(text).width; if (tw > 960) g.scale(960 / tw, 960 / tw);
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.24; g.strokeStyle = INK; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  // a word over a point in the world (SAVED! over the flag)
  const label = (p, text, a, col = "#ffffff", px = 84, dy = 0, life2 = 1.4) => { if (a < 0 || a > life2) return; draw((g) => { const [x, y] = toScreen(p); const k = clamp(a / 0.14), f = clamp((life2 - a) / 0.25), s = 0.6 + 0.4 * eo(a * 6);
    g.save(); g.globalAlpha = k * f; g.translate(clamp(x, 300, W - 300), y + dy - a * 30); g.scale(s, s); g.rotate(-0.05); g.font = `400 ${px}px ${BF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.24; g.strokeStyle = INK; g.strokeText(text, 0, 0); g.fillStyle = col; g.fillText(text, 0, 0); g.restore(); }); };
  // a death: a ring in the trap's red, white puffs and yellow sparks bursting out (like the game's die burst)
  const puff = (p, k, col = COL.hazard, big = 1) => { if (k < 0 || k > 0.75) return; draw((g) => { const [x, y] = toScreen(p), e = eo(k / 0.45), a = clamp((0.75 - k) / 0.3); g.save(); g.lineJoin = "round";
    g.globalAlpha = a; g.lineWidth = 26 * (1 - e) + 4; g.strokeStyle = col; g.beginPath(); g.arc(x, y, (70 + 220 * e) * big, 0, TAU); g.stroke();
    for (let i = 0; i < 9; i++) { const an = i / 9 * TAU + 0.4, r = (40 + 150 * e) * big, rad = (62 - 30 * k) * big * (0.7 + 0.5 * hsh(i, 3)); g.fillStyle = "#ffffff"; g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.arc(x + Math.cos(an) * r, y + Math.sin(an) * r * 0.8, rad, 0, TAU); g.fill(); g.stroke(); }
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x, y, 70 * big * (1 - e * 0.6), 0, TAU); g.fill();
    for (let i = 0; i < 8; i++) { const an = i / 8 * TAU, r = (80 + 300 * e) * big, cx = x + Math.cos(an) * r, cy = y + Math.sin(an) * r, s = 26 * (1 - k) * big; if (s < 2) continue; g.beginPath(); for (let j = 0; j < 8; j++) { const aa = j * Math.PI / 4, q = j % 2 ? s * 0.4 : s; g.lineTo(cx + Math.cos(aa) * q, cy + Math.sin(aa) * q); } g.closePath(); g.fillStyle = "#ffe066"; g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
    g.restore(); }); };
  const flash = (k) => k > 0 && draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H); g.restore(); });
  const speed = (k, lt) => k > 0.02 && draw((g) => { g.save(); g.lineCap = "round"; for (let i = 0; i < 22; i++) { const y = hsh(i, 9) * H, ph = (lt * 3 + hsh(i, 4)) % 1, x = W - ph * (W + 600), len = 180 + 260 * hsh(i, 5); g.globalAlpha = k * 0.5 * Math.sin(ph * Math.PI); g.strokeStyle = "#ffffff"; g.lineWidth = 5 + 6 * hsh(i, 7); g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke(); } g.restore(); });
  // the game's logo: CHAOS / CLIMB in Bungee, each letter its own colour and tilt, a thick ink outline, a hard shadow
  const logo = (a, y = H * 0.2) => a > 0 && draw((g) => { const cols = ["#ff5a8a", "#ffc93c", "#5ec4e8", "#2bd99a", "#ff9f43", "#8f75e6"]; g.save(); g.globalAlpha = clamp(a); const s = 0.7 + 0.3 * eo(a * 2.5); g.translate(W / 2, y); g.scale(s, s);
    ["CHAOS", "CLIMB"].forEach((w, wi) => { const px = wi ? 170 : 150; g.font = `400 ${px}px ${BF}`; const ws = [...w].map((ch) => g.measureText(ch).width * 0.96), tot = ws.reduce((p, q) => p + q, 0); let x = -tot / 2;
      [...w].forEach((ch, i) => { const r = ((i * 37 + wi * 11) % 9 - 4) * 1.4 * Math.PI / 180; g.save(); g.translate(x + ws[i] / 2, wi * 175); g.rotate(r); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        g.fillStyle = INK; g.fillText(ch, 9, 11); g.lineWidth = 22; g.strokeStyle = INK; g.strokeText(ch, 0, 0); g.fillStyle = cols[(i + wi * 3) % cols.length]; g.fillText(ch, 0, 0); g.restore(); x += ws[i]; }); });
    g.restore(); });
  // the game's results panel: paper with a faint grid, an ink border, a hard shadow, "Level clear!" in yellow, the stats
  const results = (a, lt) => a > 0 && draw((g) => { const s = 0.75 + 0.25 * eo(clamp(lt / 0.3)), w = 900, h = 560; g.save(); g.globalAlpha = clamp(a); g.translate(W / 2, H * 0.3); g.scale(s, s); g.rotate(-0.015);
    g.fillStyle = INK; rr(g, -w / 2 + 14, -h / 2 + 14, w, h, 34); g.fill(); g.fillStyle = "#f4ecd9"; rr(g, -w / 2, -h / 2, w, h, 34); g.fill();
    g.save(); rr(g, -w / 2, -h / 2, w, h, 34); g.clip(); g.strokeStyle = "rgba(120,150,160,.22)"; g.lineWidth = 2; for (let x = -w / 2; x < w / 2; x += 40) { g.beginPath(); g.moveTo(x, -h / 2); g.lineTo(x, h / 2); g.stroke(); } for (let y = -h / 2; y < h / 2; y += 40) { g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke(); } g.restore();
    rr(g, -w / 2, -h / 2, w, h, 34); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    g.save(); g.translate(0, -150); g.rotate(-0.035); g.font = `400 112px ${BF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.fillStyle = INK; g.fillText("LEVEL CLEAR!", 9, 9); g.lineWidth = 24; g.strokeStyle = INK; g.strokeText("LEVEL CLEAR!", 0, 0); g.fillStyle = "#ffc93c"; g.fillText("LEVEL CLEAR!", 0, 0); g.restore();
    const stat = (x, lab, val, col = INK) => { g.fillStyle = INK; rr(g, x - 190 + 8, -40 + 8, 380, 230, 24); g.fill(); g.fillStyle = "#fffaf0"; rr(g, x - 190, -40, 380, 230, 24); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 46px Nunito, sans-serif"; g.fillStyle = "#5d5672"; g.fillText(lab, x, 20); g.font = `400 96px ${BF}`; g.fillStyle = col; g.fillText(val, x, 116); };
    stat(-210, "Deaths", "99"); stat(210, "Data chip", "GOT IT", "#1fa877");
    g.restore(); });

  // ------------------------------------------------------------------ the avatars
  const GO = 0.95;   // facing along the course (+x), turned toward the camera
  const pose = (av, o) => { av.pose(o); return av; };
  const runPose = (x, ph, o = {}) => ({ pos: V(x, o.y ?? 0, o.z ?? 0), yaw: o.yaw ?? GO, walk: ph, amp: o.amp ?? 0.85, lean: o.lean ?? 0.12, prop: ph * 3, ...o });
  const idle = (lt, o = {}) => ({ walk: 0, amp: 0, bob: Math.sin(lt * 3) * 0.012, armL: 0.05 + Math.sin(lt * 2) * 0.03, armR: 0.05 - Math.sin(lt * 2) * 0.03, prop: lt * 4, ...o });
  // a jump arc: height at k (0..1) of a hop h high
  const arc = (k, h) => (k <= 0 || k >= 1 ? 0 : 4 * h * k * (1 - k));
  const hideAll = () => { benny.group.visible = false; zane.group.visible = false; };
  const reset = () => { G.resetCracks(); G.holeTiles.forEach((_, i) => G.setPop(i, 0)); G.setLaser(0); G.setCrusher(0); G.setFlag(0); G.setChip(true); G.setVent(false); G.setDart(null); G.setExit(0); G.marks.visible = false; G.showPoster(true); G.setSpawn(-1); hideAll(); };
  const at = (av) => av.group.position.clone();
  const FX = { grain: 0, vignette: 0.18 };
  const R0 = (o = {}) => ({ fx: { ...FX, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY ?? H * 0.8, exposure: o.exposure });
  const W0 = (sh, id, re, frac) => wordAt(sh, id, re, frac);

  const SH = {
    // 1. Ninety-nine deaths. One room. (Benny on a cracked block over the spike pit; it gives way; DEATHS: 98 -> 99)
    hook(lt, sh, t) {
      const cam = use(G), D = sh.dur, T0 = 0.5, TD = 1.02; G.marks.visible = true; G.focus(V(3.5, 0, 0), 8);
      G.setCrack(1, lt < T0 ? clamp(lt / T0) * 1.2 + 0.3 : 0, lt < T0 ? -1 : lt - T0, t);
      const fall = Math.max(0, lt - T0), y = -4.9 * fall * fall * 1.1;
      if (lt < TD) pose(benny, { pos: V(3.5, y, 0), yaw: 0.35, walk: 0, amp: 0, armL: lt > 0.25 ? -2.6 + Math.sin(lt * 30) * 0.3 : 0.1, armR: lt > 0.25 ? -2.5 - Math.sin(lt * 30) * 0.3 : 0.1, legL: lt > T0 ? -0.5 : 0, legR: lt > T0 ? 0.4 : 0,
        nod: lt < 0.25 ? 0.35 : -0.1, expr: lt < 0.25 ? "think" : "shock", prop: lt * 20, squash: 1 });
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(5.4, 5.1, k), lerp(2.3, 2.0, k), lerp(6.6, 6.0, k)), V(3.4, lerp(0.55, 0.3, k), 0), 44); if (lt > TD && lt < TD + 0.3) shake(cam, 0.05 * (1 - (lt - TD) / 0.3), lt);
      puff(V(3.5, -1.0, 0), lt - TD, COL.hazard, 1.1);
      bubble(benny, "wait WHAT", life(lt, 0.12, TD - 0.08), 1, { px: 62, dy: 195 });
      deaths(lt < TD ? 98 : 99, lt - TD, { y: 250, s: 1.25 });
      return R0({ capY: H * 0.83 });
    },

    // 2. Meet Benny. First day in the trap lab. (he spawns on the pad, waves; the poster is right there behind him)
    intro(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(-2, 0, 0), 6); G.setSpawn(clamp(lt / 0.6));
      const ap = clamp((lt - 0.1) / 0.25), wv = lt > 0.6 ? Math.sin((lt - 0.6) * 11) : 0;
      pose(benny, { ...idle(lt), pos: V(-2.6, 0, 0.1), yaw: 0.35, scale: eo(ap) * 1, armR: lt > 0.6 ? -2.3 : 0.05, armRz: lt > 0.6 ? -0.5 + wv * 0.2 : 0.06, expr: lt > 0.6 ? "happy" : "smile", cock: lt > 0.6 ? Math.sin(lt * 4) * 0.08 : 0 });
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(-0.6, -1.0, k), lerp(1.75, 1.65, k), lerp(5.6, 5.0, k)), V(-2.35, 1.05, -0.2), 42); G.showPoster(false);   // the poster is the later reveal: keep it out of the intro
      tag(benny, "BennyBean", life(lt, 0.45, D + 1, 0.12), lt - 0.45);
      deaths(0, 99, { y: 200, s: 0.8 });
      return R0({ capY: H * 0.8 });
    },

    // 3. Chaos Climb. One job: reach the green EXIT door. (the whole room from above, gliding to the door)
    course(lt, sh, t) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.focus(V(14, 0, 0), 20);
      G.setLaser(1, t); G.setCrusher(0, Math.sin(t * 3) > 0.6 ? 1 : 0, t); G.setChip(true, t); G.setExit(0, t);
      pose(benny, { ...idle(lt), pos: V(-2.4, 0, 0.3), yaw: 1.2, expr: "smile" });
      pose(zane, { ...idle(lt), pos: V(26.4, 1.1, 0.3), yaw: -0.6, expr: "smug" });
      aim(cam, V(lerp(2, 21.5, k), lerp(7.5, 4.6, k), lerp(10.5, 8.6, k)), V(lerp(9, 27.2, k), lerp(0.2, 1.9, k), lerp(-1, -1.2, k)), lerp(50, 44, k));
      const ex = W0(sh, "s1", /^exit/i, 0.8);
      logo(life(lt, 0.05, ex - 0.25, 0.2, 0.25) * 1.0 + 0, H * 0.18);
      if (lt > ex - 0.15) label(V(G.EX, G.ET + 4.3, -1.6), "GET HERE!", lt - ex + 0.15, "#2bd99a", 96, -40, 9);
      return R0({ capY: H * 0.8 });
    },

    // 4. His friend Zane finished it. He won't stop laughing. (Zane up on the ledge by the EXIT door, pointing, laughing)
    zane(lt, sh, t) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.focus(V(26, 1, 0), 8); G.setExit(0, t);
      const lg = W0(sh, "s2", /^laugh/i, 0.75), la = lt > lg - 0.6;
      pose(zane, { pos: V(27.0, 1.1, 0.4), yaw: -0.45, walk: 0, amp: 0, bob: la ? Math.abs(Math.sin(lt * 14)) * 0.05 : Math.sin(lt * 3) * 0.01, lean: la ? 0.1 + Math.sin(lt * 14) * 0.05 : 0,
        armL: la ? 0.3 : 0.05, armLz: la ? 0.5 : 0.08, armR: -1.35, armRz: -0.1, nod: la ? -0.15 + Math.sin(lt * 14) * 0.06 : 0, expr: la ? "laugh" : "smug" });
      aim(cam, V(lerp(24.6, 24.9, k), lerp(2.0, 2.1, k), lerp(6.8, 6.2, k)), V(27.0, 2.0, -0.4), 42);
      tag(zane, "ZaneZoom", life(lt, 0.15, D + 1), lt - 0.15);
      bubble(zane, "lol 0 deaths", life(lt, lg - 0.7, D + 1), -1, { px: 56 });
      return R0({ capY: H * 0.82 });
    },

    // 5. Cracked floor? Benny stopped to look. Gone. (he walks onto the first cracked block, stops, looks down; it falls)
    crack(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(2.5, 0, 0), 7); G.marks.visible = false;
      const st = W0(sh, "d1", /^stopped/i, 0.45), gn = W0(sh, "d1", /^gone/i, 0.85), arrive = Math.max(0.6, st - 0.15), TD = gn + 0.38;
      const x = lt < arrive ? lerp(0.6, 2.55, eo(lt / arrive * 1.05)) : 2.55;
      G.setCrack(0, lt > st ? clamp((lt - st) / (gn - st)) * 1.3 : 0, lt < gn ? -1 : lt - gn, t);
      const fall = Math.max(0, lt - gn), y = -4.9 * fall * fall * 1.2;
      if (lt < TD) pose(benny, lt < arrive ? { ...runPose(x, x * 3.2, { amp: 0.5, lean: 0.05 }), expr: "smile" } : { ...idle(lt), pos: V(x, y, 0), yaw: 0.5, nod: lt > st ? 0.4 : 0, expr: lt > gn ? "shock" : lt > st ? "think" : "smile",
        armL: lt > gn ? -2.6 : 0.05, armR: lt > gn ? -2.6 : lt > st ? -1.2 : 0.05, armRz: lt > st && lt < gn ? -0.6 : 0.06 });
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(4.7, 4.5, k), lerp(2.0, 1.8, k), lerp(5.4, 5.0, k)), V(2.8, lerp(1.25, 1.0, k), 0), 44);
      puff(V(2.55, -1.0, 0), lt - TD); bubble(benny, "hmm?", life(lt, st + 0.1, gn), 1);
      deaths(roll(0, 1, lt - TD), lt - TD, { y: 200, s: 0.8 });
      return R0({ capY: H * 0.82 });
    },

    // 6. Little holes? Spikes pop out after you step. (he stands on the holes and waves; the spikes come up)
    holes(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(8, 0, 0), 7);
      const stp = W0(sh, "d2", /^step/i, 0.9), pop = stp + 0.05, TD = pop + 0.1, arrive = 0.8, x = lt < arrive ? lerp(6.0, 7.55, eo(lt / arrive)) : 7.55;
      G.setPop(0, lt < pop - 0.25 ? 0 : lt < pop ? 0.18 + 0.06 * Math.sin(lt * 40) : clamp((lt - pop) / 0.08));
      const wv = Math.sin(lt * 10);
      if (lt < TD) pose(benny, lt < arrive ? { ...runPose(x, x * 3.2, { amp: 0.5, lean: 0.05 }), expr: "smile" } : { ...idle(lt), pos: V(x, 0, 0), yaw: 0.25, armR: -2.7 + wv * 0.25, armRz: 0.35 + wv * 0.2, expr: lt > pop - 0.25 ? "shock" : "happy" });
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(9.4, 9.2, k), lerp(2.6, 2.4, k), lerp(5.0, 4.6, k)), V(7.9, lerp(1.1, 0.95, k), 0), 44);
      puff(V(7.55, 0.6, 0), lt - TD); bubble(benny, "hiii", life(lt, 0.9, pop - 0.2), 1);
      deaths(roll(1, 14, lt - TD), lt - TD, { y: 200, s: 0.8 });
      return R0({ capY: H * 0.82 });
    },

    // 7. A thin dotted line? That laser was about to fire. (the dotted warning line; he walks into it; the beam fires)
    laser(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(14, 1, 0), 8);
      const fire = W0(sh, "d3", /^fire/i, 0.9), TD = fire + 0.06, arrive = Math.min(fire - 0.4, 1.6), x = lt < arrive ? lerp(11.6, 13.95, lt / arrive) : 13.95;
      G.setLaser(lt < fire ? 1 : 2, t);
      if (lt < TD) pose(benny, lt < arrive ? { ...runPose(x, x * 3.2, { amp: 0.45, lean: 0.04 }), expr: "smile", nod: -0.2 } : { ...idle(lt), pos: V(x, 0, 0), yaw: 0.55, nod: -0.35, expr: "think" });
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(16.3, 16.0, k), lerp(1.6, 1.5, k), lerp(5.4, 5.0, k)), V(14, 1.75, 0), 46);
      puff(V(13.95, 1.0, 0), lt - TD);
      deaths(roll(14, 37, lt - TD), lt - TD, { y: 200, s: 0.8 });
      return R0({ capY: H * 0.84 });
    },

    // 8. A shaking block? It drops. (the crusher shakes, red eyes; he looks up; slam)
    crush(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(19, 1, 0), 7);
      const dr = W0(sh, "d4", /^drops/i, 0.8), slam = dr + 0.1, TD = slam;
      G.setCrusher(lt < dr ? 0 : clamp((lt - dr) / 0.1), lt < dr ? 1 : 0, t);
      if (lt < TD) pose(benny, { ...idle(lt), pos: V(19, 0, 0.1), yaw: 0.4, nod: -0.5, expr: "shock", armL: -0.4, armR: -0.4, armLz: 0.5, armRz: 0.5 });
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(20.9, 20.7, k), lerp(0.55, 0.6, k), lerp(3.6, 3.3, k)), V(19, 1.9, 0), 50);
      if (lt > slam && lt < slam + 0.35) shake(cam, 0.08 * (1 - (lt - slam) / 0.35), lt);
      puff(V(19, 0.5, 0.2), lt - TD, "#ffc93c");
      deaths(roll(37, 62, lt - TD), lt - TD, { y: 200, s: 0.8 });
      return R0({ capY: H * 0.84 });
    },

    // 9. A red eye? The vent saw him. (the vent's eye goes red; a dart)
    eye(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(22, 0.5, 0), 7);
      const red = W0(sh, "d5", /^red/i, 0.2), saw = W0(sh, "d5", /^saw/i, 0.7), fireT = saw, hitT = fireT + 0.22, TD = hitT;
      const x = lt < red ? lerp(20.4, 21.6, lt / red) : 21.6 + Math.min(0.3, (lt - red) * 0.3);
      G.setVent(lt > red - 0.05); G.setDart(lt > fireT && lt < hitT + 0.02 ? lerp(22.95, x + 0.2, (lt - fireT) / (hitT - fireT)) : null);
      if (lt < TD) pose(benny, lt < red ? { ...runPose(x, x * 3.2, { amp: 0.45, lean: 0.04 }), expr: "smile" } : { ...idle(lt), pos: V(x, 0, 0), yaw: 1.0, expr: "shock", nod: 0.1 });
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(20.5, 20.8, k), lerp(1.6, 1.5, k), lerp(5.8, 5.3, k)), V(22.5, 1.0, 0), 44);
      puff(V(x, 0.8, 0), lt - TD);
      deaths(roll(62, 98, lt - TD), lt - TD, { y: 200, s: 0.8 });
      return R0({ capY: H * 0.84 });
    },

    // 10. Death ninety-nine. Then Benny finally read the sign. / Died? Look again. The clue was there! (respawn: 99. He sits
    // down; he looks up at the poster; the camera goes in over his shoulder until the poster fills the frame)
    sign(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(-2, 0, 0), 6);
      const rd = W0(sh, "t1", /^read/i, 0.7), q0 = sh.L("t2"), sitT = 0.75; G.setSpawn(clamp(lt / 0.6));
      const sitting = lt > sitT, look = sm(rd - 0.3, rd + 0.2, lt);
      pose(benny, { ...idle(lt), pos: V(-2.65, 0, 0.35), yaw: lerp(0.15, -0.35, look), sit: sitting, scale: eo(clamp((lt - 0.05) / 0.25)), lean: sitting ? 0.05 : 0, nod: sitting ? lerp(0.25, -0.45, look) : 0, turn: lerp(0, -0.5, look),
        armL: sitting ? -0.5 : 0.05, armR: sitting ? -0.5 : 0.05, armLz: sitting ? 0.3 : 0.06, armRz: sitting ? 0.3 : 0.06, expr: look > 0.5 ? "think" : sitting ? "sad" : "worried", prop: lt * 2 });
      // camera: a medium shot of him sitting, then over his shoulder into the poster
      const pk = ease(sm(q0 - 0.55, q0 + 0.45, lt)), a0 = V(-1.85, 2.1, 7.2), l0 = V(-1.9, 1.75, -1.0), a1 = V(-1.95, 2.25, 5.8), l1 = V(-1.6, 2.05, -1.93);
      aim(cam, a0.clone().lerp(a1, pk), l0.clone().lerp(l1, pk), lerp(42, 40, pk));
      bubble(benny, "im done...", life(lt, 0.95, rd - 0.35), 1, { dx: 270, dy: -20 });
      deaths(lt < 0.3 ? 98 : 99, lt - 0.3, { y: 200, s: 0.85, a: 1 - pk });
      return R0({ capY: H * (pk > 0.5 ? 0.86 : 0.8) });
    },

    // 11. Every trap warns you first. (he stands up: a light bulb, a determined face; behind him the room, every warning on)
    warns(lt, sh, t) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); G.focus(V(0, 0, 0), 10); G.marks.visible = true;
      G.setLaser(1, t); G.setCrusher(0, 1, t); G.setVent(true); G.setCrack(0, 0.6, -1, t);
      pose(benny, { ...idle(lt), pos: V(-2.4, 0, 0.6), yaw: 1.0, turn: -0.55, expr: "determined", armL: 0.25, armR: 0.25, armLz: 0.25, armRz: 0.25, squash: 1 + 0.05 * Math.exp(-lt * 6) });
      aim(cam, V(lerp(-3.6, -3.45, k), lerp(1.9, 1.8, k), lerp(5.8, 5.4, k)), V(lerp(-2.55, -2.45, k), 1.35, 0.2), 46);
      kit.bulb(benny.headTop(0.05).add(V(-0.6, -0.15, 0.1)), lt * 1.4);   // beside his head, on the wall side, clear of the poster text
      return R0({ capY: H * 0.82 });
    },

    // 12-16. The perfect run.
    // Cracks? Keep moving. (across the cracked blocks without stopping; they drop behind him)
    run1(lt, sh, t) {
      const cam = use(G), D = sh.dur, x = lerp(1.2, 6.0, clamp(lt / (D * 0.95))); G.focus(V(x, 0, 0), 7);
      for (let i = 0; i < 3; i++) { const on = (2.0 + i - 1.2) / (6.0 - 1.2) * D * 0.95, gone = on + 0.42; G.setCrack(i, lt > on ? clamp((lt - on) / 0.42) * 1.3 : 0, lt < gone ? -1 : lt - gone, t); }
      pose(benny, { ...runPose(x, x * 3.0), expr: "determined" });
      aim(cam, V(x + 1.4, 2.05, 5.6), V(x + 0.4, 1.4, 0), 46); speed(0.5, lt);
      banner("KEEP MOVING!", "#ffc93c", lt - W0(sh, "r1", /^keep/i, 0.5) + 0.05, H * 0.2, 118, 1.6, -0.04, benny);
      deaths(99, 99, { y: 200, s: 0.8 });
      return R0({ capY: H * 0.82 });
    },
    // Little holes? Don't stop. (over the holes; the spikes pop up behind him)
    run2(lt, sh, t) {
      const cam = use(G), D = sh.dur, x = lerp(6.0, 11.8, clamp(lt / (D * 0.95))); G.focus(V(x, 0, 0), 7);
      for (let i = 0; i < 4; i++) { const on = (7.0 + i - 6.0) / (11.8 - 6.0) * D * 0.95, p = on + 0.3; G.setPop(i, lt < on ? 0 : lt < p ? 0.18 + 0.05 * Math.sin(lt * 40) : clamp((lt - p) / 0.08)); }
      pose(benny, { ...runPose(x, x * 3.0), expr: "determined" });
      aim(cam, V(x + 1.6, 2.35, 5.4), V(x + 0.2, 1.35, 0), 46); speed(0.5, lt);
      banner("DON'T STOP!", "#ffc93c", lt - W0(sh, "r2", /^don/i, 0.5) + 0.05, H * 0.2, 118, 1.6, -0.04, benny);
      deaths(99, 99, { y: 200, s: 0.8 });
      return R0({ capY: H * 0.82 });
    },
    // Dotted line? Wait... now. (he stops short; the beam fires in front of him; it switches off; he goes)
    run3(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(13.5, 1, 0), 8);
      const wt = W0(sh, "r3", /^wait/i, 0.45), nw = W0(sh, "r3", /^now/i, 0.85), stopX = 12.9, arrive = Math.max(0.35, wt - 0.15);
      const fOn = wt - 0.05, fOff = nw - 0.12; G.setLaser(lt < fOn ? 1 : lt < fOff ? 2 : 0, t);
      const x = lt < arrive ? lerp(11.6, stopX, eo(lt / arrive)) : lt < nw ? stopX : lerp(stopX, 16.2, clamp((lt - nw) / 1.1));
      pose(benny, lt > arrive && lt < nw ? { ...idle(lt), pos: V(x, 0, 0), yaw: 0.8, nod: -0.25, expr: "determined", lean: -0.05 } : { ...runPose(x, x * 3.0), expr: "determined" });
      aim(cam, V(12.4, 1.9, 6.4), V(13.1, 1.6, 0), 46);
      banner("WAIT...", "#ffffff", lt - wt + 0.05, H * 0.2, 118, nw - wt + 0.05, -0.04, benny);
      banner("NOW!", "#2bd99a", lt - nw + 0.02, H * 0.2, 150, 1.2, -0.04, benny);
      deaths(99, 99, { y: 200, s: 0.8 });
      return R0({ capY: H * 0.84 });
    },
    // Shaking block? Go when it lifts. (he waits; it shakes, slams, starts going up: he dashes under)
    run4(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(19, 1, 0), 8);
      const lf = W0(sh, "r4", /^lifts/i, 0.85), slam = Math.max(0.35, lf - 1.0), up0 = lf - 0.25, go = lf - 0.05;
      const drop = lt < 0.15 ? 0 : lt < slam ? 0 : lt < up0 ? clamp((lt - slam) / 0.1) : 1 - clamp((lt - up0) / 0.7);
      G.setCrusher(drop, lt < slam ? 1 : 0, t);
      const x = lt < go ? 17.5 : lerp(17.5, 21.2, clamp((lt - go) / 1.0));
      pose(benny, lt < go ? { ...idle(lt), pos: V(x, 0, 0), yaw: 0.8, nod: -0.3, expr: "determined" } : { ...runPose(x, x * 3.0, { lean: 0.3 }), expr: "determined" });
      aim(cam, V(18.6, 1.2, 6.8), V(18.4, 1.7, 0), 48); if (lt > slam && lt < slam + 0.3) shake(cam, 0.05 * (1 - (lt - slam) / 0.3), lt);
      banner("GO!", "#2bd99a", lt - go, H * 0.2, 160, 1.2, -0.04, benny);
      deaths(99, 99, { y: 200, s: 0.8 });
      return R0({ capY: H * 0.84 });
    },
    // Red eye? Hop the dart. (the eye goes red, the dart flies; he hops it in slow motion; then up onto the ledge)
    run5(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(22.5, 0.5, 0), 8); G.setVent(true);
      const hop = W0(sh, "r5", /^hop/i, 0.55), j0 = hop - 0.25, j1 = j0 + 0.9, fireT = j0 - 0.05;
      const x = lt < j0 ? lerp(20.6, 21.7, lt / j0) : lerp(21.7, 22.75, clamp((lt - j0) / (j1 - j0)));
      const y = lt < j0 ? 0 : arc((lt - j0) / (j1 - j0), 0.85);
      const dx = lt > fireT ? 22.95 - (lt - fireT) * 2.4 : null; G.setDart(dx != null && dx > 19 ? dx : null);
      const up = clamp((lt - j1 - 0.1) / 0.45);
      if (lt < j1 + 0.1) pose(benny, lt < j0 ? { ...runPose(x, x * 3.0), expr: "determined" } : { pos: V(x, y, 0), yaw: GO, walk: 0, amp: 0, armL: -2.6, armR: -2.6, legL: -0.7, legR: 0.4, expr: "grin", prop: lt * 30 });
      else pose(benny, { pos: V(lerp(22.75, 23.9, up), lerp(0, 1.1, up) + arc(up, 0.7), 0), yaw: GO, walk: 0, amp: 0, armL: -2.4, armR: -2.4, legL: -0.5, legR: 0.3, expr: "grin", prop: lt * 30 });
      aim(cam, V(21.4, 2.4, 7.0), V(22.3, 1.95, 0), 44);
      banner("HOP!", "#ff5a8a", lt - hop + 0.05, H * 0.2, 160, 0.85, -0.04, benny);
      deaths(99, 99, { y: 200, s: 0.8 });
      return R0({ capY: H * 0.84 });
    },

    // 17. A flag saves his spot. A data chip, grabbed. (the flag goes up: SAVED!; he jumps for the chip)
    flag(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(25, 1.1, 0), 7);
      const sv = W0(sh, "r6", /^saves/i, 0.3), ch = W0(sh, "r6", /^chip/i, 0.7), gr = W0(sh, "r6", /^grabbed/i, 0.85), jt = gr - 0.35, got = jt + 0.32;
      G.setFlag(sm(sv - 0.15, sv + 0.15, lt), t); G.setChip(lt < got, t); G.setExit(0, t);
      const x = lt < sv - 0.1 ? lerp(23.9, 24.6, clamp(lt / (sv - 0.1))) : lt < jt ? lerp(24.6, 25.6, clamp((lt - sv) / Math.max(0.3, jt - sv))) : 25.65;
      const y = 1.1 + (lt > jt ? arc(clamp((lt - jt) / 0.7), 0.55) : 0);
      pose(benny, lt > jt ? { pos: V(x, y, 0), yaw: 0.5, walk: 0, amp: 0, armL: 0.2, armR: -3.0, legL: -0.4, legR: 0.3, expr: "happy", prop: lt * 30 } : { ...runPose(x, x * 3.0, { y: 1.1, amp: 0.5, lean: 0.05 }), expr: "happy" });
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(25.6, 25.9, k), 2.5, lerp(6.6, 6.1, k)), V(lerp(24.9, 25.2, k), 2.2, -0.4), 44);
      label(V(23.9, 3.5, -1.2), "SAVED!", lt - sv, "#ffc93c", 96, 0, 1.6);
      if (lt > got) kit.sparkle(V(25.7, 3.45, 0), lt, clamp(1 - (lt - got) / 0.8), 120);
      deaths(99, 99, { y: 200, s: 0.8, chip: lt > got, chipPop: lt - got });
      return R0({ capY: H * 0.84 });
    },

    // 18. And... the green EXIT door! (slow motion: the doors slide open, green light, he leaps in)
    door(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(28, 1.1, -1), 7); G.setFlag(1, t); G.setChip(false);
      const dr = W0(sh, "r7", /^door/i, 0.75), op = sm(dr - 0.6, dr, lt), j0 = dr - 0.5, inT = dr + 0.15, slow = 0.35;
      G.setExit(op, t);
      const x = lt < j0 ? lerp(26.0, 27.3, clamp(lt / j0)) : lerp(27.3, 28.2, clamp((lt - j0) / (inT - j0))), z = lt < j0 ? lerp(0.3, -0.3, clamp(lt / j0)) : lerp(-0.3, -1.5, clamp((lt - j0) / (inT - j0)));
      const y = 1.1 + (lt > j0 ? arc(clamp((lt - j0) / (inT - j0 + 0.2)), 0.5) : 0);
      if (lt < inT) pose(benny, lt < j0 ? { ...runPose(x, lt * 9 * slow + x * 1.2, { y: 1.1, z, yaw: -0.2 }), expr: "grin" } : { pos: V(x, y, z), yaw: lerp(-0.2, Math.PI, clamp((lt - j0) / (inT - j0))), walk: 0, amp: 0, armL: -2.8, armR: -2.8, legL: -0.4, legR: 0.4, expr: "happy", scale: 1 - 0.2 * clamp((lt - j0) / (inT - j0)) });
      const k = ease(clamp(lt / D)); aim(cam, V(lerp(27.2, 27.6, k), lerp(2.2, 2.3, k), lerp(6.4, 5.8, k)), V(28.1, 2.4, -1.4), 44);
      flash(lt > inT ? 0.55 * clamp(1 - (lt - inT) / 0.4) : 0);
      return R0({ capY: H * 0.84 });
    },

    // 19. Level clear! (the game's results card: Deaths 99, the data chip got; Benny jumps for joy in the green light)
    clear(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(28, 1.1, -1), 7); G.setFlag(1, t); G.setChip(false); G.setExit(1, t);
      const hop = Math.abs(Math.sin(lt * 6.5));
      pose(benny, { pos: V(27.4, 1.1 + hop * 0.35, -0.2), yaw: 0.05, walk: 0, amp: 0, armL: -2.6 + Math.sin(lt * 13) * 0.2, armR: -2.6 - Math.sin(lt * 13) * 0.2, armLz: -0.45, armRz: -0.45, legL: -0.25 * hop, legR: -0.25 * hop, expr: "happy", prop: lt * 20 });
      aim(cam, V(27.2, 4.6, 7.6), V(27.6, 2.9, -1.0), 42);
      kit.confetti(lt, clamp(lt * 3));
      results(clamp(lt / 0.2), lt);
      return R0({ capY: H * 0.84 });
    },

    // 20. Then Zane jumped in. Easy, he said. / He stopped on the very first crack. (Zane spawns, swaggers onto the first
    // crack and stands there, arms folded, typing "ez")
    twist(lt, sh, t) {
      const cam = use(G), D = sh.dur; G.focus(V(1, 0, 0), 8); G.setSpawn(clamp((lt - 0.5) / 0.6));
      const ez = W0(sh, "w1", /^easy/i, 0.5), st = W0(sh, "w2", /^stopped/i, 0.4), arrive = Math.max(1.7, st - 0.1);
      const x = lt < 0.95 ? -2.6 : lt < arrive ? lerp(-2.6, 2.55, eo((lt - 0.95) / (arrive - 0.95))) : 2.55;
      G.setCrack(0, lt > st ? clamp((lt - st) / (D - st)) * 0.9 : 0, -1, t);
      const fold = { armL: -1.25, armR: -1.25, armLz: -0.75, armRz: -0.75 };
      pose(zane, lt < 0.95 || lt > arrive ? { ...idle(lt), pos: V(x, 0, 0), yaw: lt > arrive ? 0.3 : 0.5, scale: eo(clamp((lt - 0.5) / 0.25)), expr: "smug", ...(lt > arrive ? fold : {}), cock: 0.1 } : { ...runPose(x, x * 2.6, { amp: 0.6, lean: -0.08 }), expr: "smug" });
      const k = ease(clamp(lt / D)); aim(cam, lt < arrive ? V(lerp(-0.2, 3.9, eo(clamp(lt / arrive))), 1.9, lerp(6.0, 5.8, clamp(lt / arrive))) : V(4.2, lerp(1.95, 1.8, k), lerp(5.8, 5.4, k)), lt < arrive ? V(x + 0.4, 1.2, 0) : V(2.6, 1.15, 0), 44);
      tag(zane, "ZaneZoom", life(lt, 0.75, ez - 0.2), lt - 0.75);
      bubble(zane, "ez", life(lt, ez - 0.05, D + 1), 1, { px: 66 });
      deaths(0, 99, { y: 230, s: 0.8, name: "ZaneZoom" });
      return R0({ capY: H * 0.82 });
    },

    // 21. Death one. (the block drops, Zane drops: his counter reads 1. Cut to Benny up by the EXIT: "look again :)")
    oops(lt, sh, t) {
      const cam = use(G), D = sh.dur, TD = 0.5, CUT = 1.15;
      if (lt < CUT) {
        G.focus(V(2.5, 0, 0), 7); G.setCrack(0, 1.2, lt < 0.08 ? -1 : lt - 0.08, t);
        const fall = Math.max(0, lt - 0.08), y = -4.9 * fall * fall * 1.2;
        if (lt < TD) pose(zane, { pos: V(2.55, y, 0), yaw: 0.3, walk: 0, amp: 0, armL: -2.6, armR: -2.6, legL: -0.4, legR: 0.3, expr: "shock" });
        aim(cam, V(4.4, 1.9, 6.0), V(2.6, 0.55, 0), 44);
        puff(V(2.55, -1.0, 0), lt - TD);
        deaths(roll(0, 1, lt - TD), lt - TD, { y: 230, s: 0.95, name: "ZaneZoom" });
        return R0({ capY: H * 0.82 });
      }
      const l = lt - CUT, k = ease(clamp(l / (D - CUT))); G.focus(V(27, 1.1, 0), 7); G.setFlag(1, t); G.setChip(false); G.setExit(1, t);
      pose(benny, { ...idle(lt), pos: V(26.8, 1.1, 0.2), yaw: 0.05, expr: "smile", armR: -2.3, armRz: -0.5 + Math.sin(l * 9) * 0.2, cock: 0.12 });
      aim(cam, V(lerp(25.4, 25.6, k), lerp(2.4, 2.4, k), lerp(5.8, 5.4, k)), V(26.7, 2.3, -0.2), 40);
      bubble(benny, "look again :)", life(l, 0.15, 99), -1, { px: 58 });
      return R0({ capY: H * 0.84 });
    },
  };
  const XF = {};
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { reset(); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: {}, cta: { at: (a, b, wt) => ({ freeText: "EVERY TRAP WARNS YOU.", chips: [["CHAOS CLIMB", "#2bd99a"]], tFree: a.t + 0.05, genres: [wt(a, /^chaos/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  // holds: the results card stays up a beat into Zane's shot, and Benny's "look again :)" a beat into the end card
  const HOLD = { twist: ["clear", 0.5], cta: ["oops", 0.75] };
  const route = (sh, lt, t) => { const h = HOLD[sh.id]; if (h && lt < h[1]) { const p = tl.shots.find((s) => s.id === h[0]); if (p) return route(p, lt + (p.t1 - p.t0), t); }
    const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
