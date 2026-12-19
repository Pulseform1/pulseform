// FOUR KEYS. Heist Crew (public/games/heist-crew.html) as a low-poly (early-2000s console cutscene) squad caper: four friends, four roles, one golden
// mask, one rule (don't trip the alarm). The Night Museum (MAPS[2]): guards with flashlights, sweeping cameras, blinking
// laser grids, two pressure switches in different rooms that must be held at once to unlock the vault, the
// Safecracker cracks it, THE GOLDEN MASK. Then Waffles (the Muscle) takes a victory lap through a blinking laser: ALARM,
// police in 55 seconds. Each role saves the run in turn: the Hacker's JAMMER blinds the cameras and lasers, the Muscle's
// SMOKE hides them from a guard, and when a guard catches Waffles and the mask hits the floor, the quiet one (the Ghost:
// silent, twice as hard to spot) throws a NOISEMAKER to send the guards the other way, frees him and grabs the mask.
// Everyone in the van: GOT AWAY, two stars (the third needed no alarm). And the quiet one finally types something.
// Nobody gets hurt: the guards are only outsmarted. The world: sets/maskmuseum.js (flat-shaded by lowlook.js). The low-poly players: lowpoly.js.
import * as THREE from "three";
import { createMaskMuseum, BACK } from "../../sets/maskmuseum.js";
import { makeLowpoly as makeBlocky } from "./lowpoly.js";
import { lowpolyLook } from "./lowlook.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { V, clamp, lerp, ease, aim, hand, shake, glowTex } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 2.2; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const FONT = "'Luckiest Guy', sans-serif", GF = "Bungee, sans-serif", NAVY = "#141a36";
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const path = (pts, k) => { k = clamp(k) * (pts.length - 1); const i = Math.min(pts.length - 2, Math.floor(k)); return pts[i].clone().lerp(pts[i + 1], k - i); };

// the crew (usernames are this film's own). Seat colours and roles in seat order, as the game deals them
// (heist-crew.html MP COLS line 77, ROLES[i % 4] line 593): Safecracker, Hacker, Muscle, Ghost.
const ROLE = [
  { name: "SAFECRACKER", col: "#ffd23f", gq: "DRILL", icon: "◎" }, { name: "HACKER", col: "#3ec5ff", gq: "JAMMER", icon: "⌨" },
  { name: "MUSCLE", col: "#ff6a4a", gq: "SMOKE", icon: "✊" }, { name: "GHOST", col: "#c77dff", gq: "NOISEMAKER", icon: "◌" }];
const SEAT = ["#ff4d6d", "#3ec5ff", "#ffd23f", "#5cf28a"];
const NAMES = ["Tam_Tumbler", "KipCodes", "BigWaffles", "quietmoth"];
const SPEC = [
  { shirt: "#ffc63a", pants: "#2a2f48", shoes: "#e8412c", hat: "beanie", hatC: "#2a2f48", hair: "short", hairC: "#5a3420", decal: "stripes", decC: "#2a2f48", skin: "#ffd2a0" },
  { shirt: "#3ea8ff", pants: "#3a3a4a", shoes: "#ffffff", hair: "fringe", hairC: "#1a1a2a", phones: true, phonesC: "#2a2f48", hatC: "#5cf28a", decal: "num", num: 0, decC: "#ffffff", skin: "#c98a5a" },
  { shirt: "#ff6a4a", pants: "#2f5fd0", shoes: "#2a2a34", hat: "cap", hatC: "#ffd23f", hair: "short", hairC: "#1a1a2a", decal: "waffle", skin: "#8a5a3a" },
  { shirt: "#a86ae8", pants: "#3a2a5a", shoes: "#2a2a34", hat: "hood", hatC: "#8a4ad8", hair: "short", hairC: "#2a1a2a", decal: "none", skin: "#f0c090" },
];
const GUARD = (i) => ({ shirt: "#3a5aa8", pants: "#24304f", shoes: "#1d1b1f", hat: "guard", hatC: "#24304f", hair: "short", hairC: "#3a2214", badge: true, stache: true, stacheC: ["#3a2214", "#8a8a96", "#c87a3a"][i % 3], skin: ["#ffd9a8", "#c98a5a", "#f0c090"][i % 3], decal: "none" });

export async function makeShots(renderer, tl) {
  const G = createMaskMuseum();
  const crew = SPEC.map((s, i) => makeBlocky({ ...s, name: NAMES[i] })), [tam, kip, waf, moth] = crew;
  const guards = [0, 1, 2].map((i) => makeBlocky(GUARD(i)));
  const cast = [...crew, ...guards]; cast.forEach((c) => { G.scene.add(c.group); c.group.visible = false; });
  // the guards' flashlights: a long chunky yellow torch with a big round silver head and a glowing lens, held low and
  // angled at the floor (never pointed at anyone), with a soft beam cone from the lens. It runs along the hand's -y.
  const torchY = new THREE.MeshLambertMaterial({ color: "#ffc93a", flatShading: true }), torchS = new THREE.MeshLambertMaterial({ color: "#d8dee8", flatShading: true }), torchGrip = new THREE.MeshLambertMaterial({ color: "#3a3f52", flatShading: true });
  const lensM = new THREE.MeshBasicMaterial({ color: "#fff8c8", toneMapped: false });
  guards.forEach((gd) => { const h = gd.arms[1].userData.hand; const fl = new THREE.Group(); fl.position.set(0, -0.02, 0.02); h.add(fl);
    const cyl = (r0, r1, len, m, y) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, 8), m); c.position.y = y; c.castShadow = true; fl.add(c); return c; };
    cyl(0.085, 0.085, 0.3, torchGrip, 0.02); cyl(0.09, 0.09, 0.34, torchY, -0.28); cyl(0.11, 0.17, 0.12, torchS, -0.5); cyl(0.175, 0.175, 0.08, torchS, -0.6);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.15, 12), lensM); lens.rotation.x = Math.PI / 2; lens.position.y = -0.645; lens.userData.noInk = true; fl.add(lens);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,240,170"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.scale.setScalar(0.9); glow.position.y = -0.7; fl.add(glow);
    const len = 3.4, cone = new THREE.Mesh(new THREE.ConeGeometry(1.0, len, 14, 1, true), new THREE.MeshBasicMaterial({ color: "#fff2a0", transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    cone.geometry.translate(0, -len / 2, 0); cone.position.set(0, -0.66, 0.02); cone.userData.noInk = true; h.add(cone); gd.cone = cone; gd.torch = fl; });
  // the jammer's wave: a flat blue ring on the floor
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 64), new THREE.MeshBasicMaterial({ color: "#3ec5ff", transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2; ring.userData.noInk = true; ring.visible = false; G.scene.add(ring);
  lowpolyLook(G);
  const kit = makeKit(tl, { G }), { use, wordAt } = kit;

  // ------------------------------------------------------------------ 2D: HUD, tags, bubbles, banners, labels
  const toS = (p) => kit.toScreen(p);
  // a chunky bevelled 2000s menu panel: gradient fill, a gloss on the top half, a thick outline and an inner highlight line
  const GRAD = { dark: ["#3a4686", "#161c48", "#090c24"], navy: ["#2c3670", "#141a3e", "#0a0e28"], white: ["#ffffff", "#f2f5ff", "#d6def6"] };
  const pill = (g, x, y, w, h, r, fill, edge, lw = 6) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r);
    const key = typeof fill === "string" && fill.startsWith("rgba(8,10,26") ? "dark" : fill === NAVY ? "navy" : fill === "#ffffff" ? "white" : null;
    if (key) { const gr = g.createLinearGradient(0, y, 0, y + h); GRAD[key].forEach((c, i) => gr.addColorStop(i / 2, c)); g.fillStyle = gr; } else g.fillStyle = fill;
    g.fill(); g.clip(); g.fillStyle = key === "white" ? "rgba(255,255,255,.5)" : "rgba(255,255,255,.1)"; g.fillRect(x, y, w, h * 0.44); g.restore();
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.lineWidth = edge ? lw + 2 : 5; g.strokeStyle = edge || "#7f8cc8"; g.stroke();
    const i = (edge ? lw + 2 : 5) / 2 + 3; g.beginPath(); g.roundRect(x + i, y + i, w - 2 * i, h - 2 * i, Math.max(2, r - i)); g.lineWidth = 2; g.strokeStyle = key === "white" ? "rgba(120,140,200,.5)" : "rgba(255,255,255,.32)"; g.stroke(); g.restore(); };
  // the game's status box (heist-crew.html line 906-907): UNDETECTED + what to do, or a flashing ALARM! + POLICE IN Ns
  const status = (o = {}) => kit.draw((g) => { const y = o.y ?? 205; g.save(); g.textAlign = "center"; g.textBaseline = "middle";
    if (o.alarm != null) { const fl = Math.sin(o.t * 8) > 0, w = 700, h = 190; pill(g, W / 2 - w / 2, y - h / 2, w, h, 34, fl ? "#c81428" : "#7a0a18", "#ffffff", 6);
      g.font = `400 76px ${GF}`; g.fillStyle = "#ffffff"; g.fillText("ALARM!", W / 2, y - 34); g.font = `400 50px ${GF}`; g.fillText(`POLICE IN ${Math.max(0, Math.ceil(o.alarm))}s`, W / 2, y + 44); }
    else { const w = 720, h = 170; pill(g, W / 2 - w / 2, y - h / 2, w, h, 32, "rgba(8,10,26,.94)", "#5cf28a", 5); g.font = `400 62px ${GF}`; g.fillStyle = "#5cf28a"; g.fillText("UNDETECTED", W / 2, y - 26);
      g.font = "800 34px Nunito"; g.fillStyle = "#e4e8f8"; let s = o.sub || "Hold switches 1 and 2 at the same time", px = 34; while (g.measureText(s).width > w - 50 && px > 24) { px -= 2; g.font = `800 ${px}px Nunito`; } g.fillText(s, W / 2, y + 44); }
    g.restore(); });
  // the crew list (line 910): seat colour, name, role, what they carry
  const crewPanel = (st = [], o = {}) => kit.draw((g) => { const y0 = o.y ?? 330, a = o.a ?? 1; if (a <= 0) return; g.save(); g.globalAlpha = clamp(a);
    for (let i = 0; i < 4; i++) { const cx = i % 2, cy = Math.floor(i / 2), w = 486, h = 78, x = 40 + cx * (w + 28), y = y0 + cy * (h + 14);
      pill(g, x, y, w, h, 18, "rgba(8,10,26,.94)", null); g.fillStyle = SEAT[i]; g.fillRect(x + 14, y + 16, 12, h - 32);
      g.textAlign = "left"; g.textBaseline = "middle"; g.font = "900 32px Nunito"; g.fillStyle = "#ffffff"; g.fillText(NAMES[i], x + 40, y + 28);
      g.font = `400 22px ${GF}`; g.fillStyle = ROLE[i].col; g.fillText(ROLE[i].name, x + 40, y + 58);
      const s = st[i] || ""; if (s) { g.textAlign = "right"; g.font = `400 26px ${GF}`; g.fillStyle = s === "CUFFED" ? "#ff4d6d" : "#5cf28a"; g.fillText(s, x + w - 18, y + h / 2 + 2); } }
    g.restore(); });
  // an over-head name tag (dark rounded label, white username)
  const tag = (c, name, a, dy = 0, px = 36) => kit.draw((g) => { if (a <= 0) return; const [x0, y] = toS(c.headTop()); g.save(); g.globalAlpha = clamp(a * 3); g.font = `900 ${px}px Nunito`; const w = g.measureText(name).width + 36, s = 0.7 + 0.3 * eo(a * 3), x = clamp(x0, w / 2 + 30, W - w / 2 - 30);
    g.translate(x, y - 40 + dy); g.scale(s, s); pill(g, -w / 2, -px * 0.8, w, px * 1.6, 14, "rgba(8,10,26,.94)", SEAT[Math.max(0, NAMES.indexOf(name))], 4); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, 0, 2); g.restore(); });
  // a chat bubble above a player (white, rounded, dark text, a tail down to the head)
  const bubble = (c, text, a, dx = 0, dy = -120, px = 46) => kit.draw((g) => { if (a <= 0) return; const [x0, y0] = toS(c.headTop()); g.save(); g.font = `900 ${px}px Nunito`; const w = g.measureText(text).width + 56, h = px + 40, s = 0.6 + 0.4 * back(clamp(a * 2.5));
    const x = clamp(x0 + dx, w / 2 + 44, W - w / 2 - 44), y = y0 + dy; g.globalAlpha = clamp(a * 4); g.translate(x, y); g.scale(s, s);
    const tx = clamp(x0 - x, -w / 2 + 30, w / 2 - 30); g.beginPath(); g.moveTo(tx - 20, h / 2 - 4); g.lineTo(tx, h / 2 + 30); g.lineTo(tx + 20, h / 2 - 4); g.closePath(); g.fillStyle = "#d6def6"; g.lineWidth = 7; g.strokeStyle = "#1c1f2b"; g.lineJoin = "round"; g.stroke(); g.fill();
    pill(g, -w / 2, -h / 2, w, h, 18, "#ffffff", "#1c1f2b", 5); const ci = crew.indexOf(c); if (ci >= 0) { g.fillStyle = SEAT[ci]; g.fillRect(-w / 2 + 10, -h / 2 + 10, 10, h - 20); }
    g.fillStyle = "#1c1f2b"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 0, 3); g.restore(); });
  // a big title with a line under it in a dark pill; full opacity while it holds, gone by dur
  const banner = (title, sub, a, y = H * 0.33, col = "#ffd23f", dur = 2.2, px = 104, font = FONT) => kit.draw((g) => { if (a <= 0 || a > dur) return; const k = clamp(a / 0.16), f = a > dur - 0.12 ? clamp((dur - a) / 0.12) : 1, s = a < 0.16 ? 0.6 + 0.4 * back(k) : 1;
    g.save(); g.globalAlpha = Math.min(k * 2, 1) * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.03); g.font = `400 ${px}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    let fp = px; while (g.measureText(title).width > W - 120 && fp > 40) { fp -= 4; g.font = `400 ${fp}px ${font}`; }
    g.lineWidth = fp * 0.22; g.strokeStyle = NAVY; g.strokeText(title, 0, 0); g.fillStyle = col; g.fillText(title, 0, 0);
    if (sub) { g.rotate(0.03); g.font = "900 40px Nunito"; let sp = 40; while (g.measureText(sub).width > W - 160 && sp > 26) { sp -= 2; g.font = `900 ${sp}px Nunito`; } const w = g.measureText(sub).width + 60, sy = fp * 0.5 + 48;
      pill(g, -w / 2, sy - 34, w, 68, 34, NAVY, col, 5); g.fillStyle = "#ffffff"; g.fillText(sub, 0, sy + 2); }
    g.restore(); });
  // an ink label pinned to a 3D point (or a screen point with o.x/o.y), clamped clear of the frame edges; k > dur: gone
  const label = (p, text, k, col = "#ffffff", px = 72, dx = 0, dy = 0, rot = -0.04) => kit.draw((g) => { if (k <= 0) return; const [x, y] = p.isVector3 ? toS(p) : p, s = 0.6 + 0.4 * eo(k * 3); g.save(); g.font = `400 ${px}px ${FONT}`; const hw = g.measureText(text).width * s / 2 + 44; g.restore();
    kit.ink(g, text, clamp(x + dx, hw, W - hw), y + dy, px * s, col, rot, 1); });
  // the game's '!' (chasing) and '?' (suspicious) over a guard (line 840-841), and its sight meter (line 842)
  const mark = (c, ch, k, meter = -1) => kit.draw((g) => { if (k <= 0) return; const [x, y] = toS(c.headTop()), s = 0.5 + 0.5 * back(clamp(k * 3)); g.save(); g.translate(x, y - 60); g.scale(s, s); g.font = `400 96px ${GF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.lineWidth = 16; g.strokeStyle = NAVY; g.strokeText(ch, 0, 0); g.fillStyle = ch === "!" ? "#ff4d6d" : "#ffd23f"; g.fillText(ch, 0, 0);
    if (meter >= 0) { pill(g, -70, 62, 140, 22, 8, "rgba(8,10,26,.9)", null); g.fillStyle = meter > 0.7 ? "#ff4d6d" : "#ffd23f"; g.fillRect(-64, 67, 128 * clamp(meter), 12); }
    g.restore(); });
  // a hold-to-act progress ring (crack, free)
  const ringUI = (p, k, col = "#ffd23f", r = 62) => kit.draw((g) => { if (k <= 0) return; const [x, y] = p.isVector3 ? toS(p) : p; g.save(); g.lineWidth = 20; g.strokeStyle = "rgba(8,10,26,.85)"; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    g.lineWidth = 12; g.strokeStyle = col; g.lineCap = "round"; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(k)); g.stroke(); g.restore(); });
  // the gadget key chip (line 915: "Q · JAMMER"), in the role's colour
  const gadgetChip = (p, i, k, dx = 0, dy = 0) => kit.draw((g) => { if (k <= 0) return; const [x0, y0] = p.isVector3 ? toS(p) : p, txt = "Q · " + ROLE[i].gq; g.save(); g.font = `400 46px ${GF}`; const w = g.measureText(txt).width + 60, h = 84, s = 0.6 + 0.4 * back(clamp(k * 3));
    const x = clamp(x0 + dx, w / 2 + 44, W - w / 2 - 44), y = y0 + dy; g.translate(x, y); g.scale(s, s); pill(g, -w / 2, -h / 2, w, h, 22, "rgba(8,10,26,.95)", ROLE[i].col, 6); g.fillStyle = ROLE[i].col; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 0, 4); g.restore(); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const redPulse = (t, k = 1) => kit.draw((g) => { const a = (0.18 + 0.14 * Math.sin(t * 8)) * k; if (a <= 0) return; g.save(); const gr = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75); gr.addColorStop(0, "rgba(255,30,50,0)"); gr.addColorStop(1, `rgba(255,30,50,${a * 2})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); });
  // sound rings (the noisemaker's buzz, line 401)
  const rings = (p, age, col = "#c77dff", n = 3, r1 = 260) => kit.draw((g) => { if (age < 0) return; const [x, y] = toS(p); g.save(); for (let i = 0; i < n; i++) { const u = ((age * 1.4 + i / n) % 1); g.globalAlpha = 1 - u; g.lineWidth = 12; g.strokeStyle = col; g.beginPath(); g.ellipse(x, y, r1 * u + 20, (r1 * u + 20) * 0.5, 0, 0, TAU); g.stroke(); } g.restore(); });
  const R0 = (o = {}) => ({ fx: { grain: 0, vignette: 0.16, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY ?? H * 0.82, exposure: o.exposure });

  // ------------------------------------------------------------------ poses
  const P = (c, o) => c.pose({ expr: "smile", ...o });
  const sneak = (c, pos, face, t, o = {}) => P(c, { pos, face, t, walk: o.walk ?? 0, phase: t * 6, lean: 0.22, jump: -0.08, armL: [0.8, 0.2], armR: [0.8, 0.2], expr: "determined", ...o });
  // guards hold the torch low at chest height, angled down at the floor, sweeping slowly side to side
  const guardPose = (gd, pos, face, t, o = {}) => P(gd, { pos, face, t, armR: [0.8, 0.12 + Math.sin(t * 1.7 + pos.x) * 0.22], armL: [0.15, 0.05], expr: "neutral", ...o });
  // the mask: home in the alcove, over someone's head, held in front, or on the floor
  const maskAt = (p, yaw = 0, s = 1, glow = 1) => { G.mask.visible = true; G.mask.position.copy(p); G.mask.rotation.set(0, yaw, 0); G.mask.scale.setScalar(s); G.mask.userData.glow.visible = glow > 0; G.mask.userData.glow.scale.setScalar(3.4 * glow); };
  const maskUp = (c, face) => { const a = c.handW(0), b = c.handW(1); maskAt(a.add(b).multiplyScalar(0.5).add(V(0, 0.75, 0)), face, 1.0, 0.6); };
  const maskHeld = (c, face) => { const a = c.handW(0), b = c.handW(1); maskAt(a.add(b).multiplyScalar(0.5).add(V(Math.sin(face) * 0.25, 0.25, Math.cos(face) * 0.25)), face, 0.75, 0.5); };
  const maskSide = (c, face, s = 0.6) => { const h = c.handW(1); maskAt(h.add(V(-Math.cos(face) * 0.3 + Math.sin(face) * 0.12, 0.05, Math.sin(face) * 0.3 + Math.cos(face) * 0.12)), face, s, 0.45); };
  const sideArms = { armR: [0.55, 0.5] };
  const upArms = { armL: [2.75, 0.1], armR: [2.75, 0.1] }, holdArms = { armL: [1.25, -0.28], armR: [1.25, -0.28] };
  const lasersBlink = (t, per = 1.6) => G.setLasers((x, i) => ((t + (x + 8) * 0.13) % per) < per * 0.6);   // line 472: on 60% of each period
  const smoke = (c0, age, rad = 3.2, n = 70, seed = 1) => { if (age < 0) return; const grow = eo(age / 0.6); for (let i = 0; i < n; i++) { const a = hsh(i, seed) * TAU, r = rad * Math.sqrt(hsh(i, seed, 2)) * grow, y = 0.4 + hsh(i, seed, 3) * 2.6 * grow + Math.sin(age * 1.5 + i) * 0.08;
      G.puffP.add(V(c0.x + Math.cos(a) * r, y, c0.z + Math.sin(a) * r * 0.8)); } };

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. Four friends. One golden mask. One rule: don't trip the alarm. (the crew frozen between blinking lasers; the mask;
    //    the rule; Waffles: "relax, I got this")
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, wm = wordAt(sh, "h1", /^golden/i, 0.3) - 0.2, wr = wordAt(sh, "h1", /^rule/i, 0.55) - 0.1;
      if (lt > wm && lt < wr) {   // the golden mask, glowing on its pedestal in the open vault
        const l = lt - wm, k = ease(clamp(l / (wr - wm))); G.setDoor(1); G.focus(G.MASK_HOME, 8); G.setLasers(false); G.setCams(lt);
        maskAt(G.MASK_HOME.clone().add(V(0, Math.sin(lt * 2) * 0.05, 0)), Math.sin(lt * 1.3) * 0.25);
        aim(cam, G.MASK_HOME.clone().add(V(lerp(0.9, 0.5, k), lerp(0.5, 0.3, k), lerp(6.6, 5.6, k))), G.MASK_HOME.clone().add(V(0, -0.3, 0)), 40);
        label([W / 2, H * 0.28], "THE GOLDEN MASK", l / 0.3, "#ffd23f", 96);
        return R0({ capY: H * 0.82, fx: { vignette: 0.4 } });
      }
      const k = ease(clamp(lt / D)); G.setDoor(0); G.focus(V(0, 0, 0), 16); G.setCams(lt + 3); lasersBlink(lt * 0.6, 2.2);
      // single file, crouched, between the beams; moth (quiet) out in front
      sneak(moth, V(2.0, 0, 0.4), Math.PI / 2 - 0.3, lt, { expr: "neutral" }); sneak(tam, V(-2.5, 0, 0.6), Math.PI / 2 + 0.25, lt);
      sneak(kip, V(-1.6, 0, -1.4), Math.PI / 2 + 0.4, lt, { look: [0.3, -0.3] }); P(waf, { pos: V(-2.6, 0, 2.3), face: 0.5, t: lt, expr: lt > wr + 1.0 ? "smug" : "grin", armL: [0.4, 0.1], armR: [0.4, 0.1] });
      aim(cam, V(lerp(0.4, 0.2, k), lerp(4.8, 4.5, k), lerp(14.2, 13.4, k)), V(-0.2, 1.2, 0.2), 46);
      status({ sub: "Sneak in. Crack the vault. Get out together." });
      if (lt < wm) label([W / 2, H * 0.3], "FOUR FRIENDS", lt / 0.3, "#ffffff", 100);
      if (lt > wr) banner("DON'T TRIP THE ALARM", "One rule.", lt - wr, H * 0.27, "#ff5a6e", D - wr + 0.2, 100);
      return R0({ capY: H * 0.82 });
    },
    // 2. This is Heist Crew. Sneak in, crack the vault, get out together. (the crew outside the museum at dusk; the title)
    intro(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), O = G.OUT; G.focus(O.clone().add(V(0, 0, -3)), 24); G.van.visible = false;
      const xs = [-2.7, -0.9, 0.9, 2.7], ex = ["grin", "smile", "grin", "neutral"];
      crew.forEach((c, i) => P(c, { pos: O.clone().add(V(xs[i], 0.2, -3.4 + (i % 2) * 0.5)), face: -xs[i] * 0.06, t: lt, expr: ex[i], armL: i === 2 ? [0.3, 0.5] : [0.15, 0.05], armR: i === 2 ? [0.3, 0.5] : i === 1 ? [1.0, -0.3] : [0.15, 0.05], bob: Math.abs(Math.sin(lt * 3 + i)) * 0.03 }));
      aim(cam, O.clone().add(V(lerp(0.4, 0, k), lerp(1.7, 1.6, k), lerp(10.8, 10.2, k))), O.clone().add(V(0, 3.4, -5)), 50);
      crew.forEach((c, i) => tag(c, NAMES[i], (lt - 0.6 - i * 0.12) / 0.3, i % 2 ? -78 : 0, 34));
      // the game's title and tagline (heist-crew.html line 191)
      const tt = clamp((lt - 0.05) / 0.3); if (tt > 0) kit.draw((g) => { const s = 0.6 + 0.4 * back(tt); g.save(); g.translate(W / 2, H * 0.19); g.scale(s, s); g.rotate(-0.04); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        g.font = `400 150px ${GF}`; g.lineWidth = 34; g.strokeStyle = NAVY; g.strokeText("HEIST", 0, -80); g.strokeText("CREW", 0, 70); g.fillStyle = "#ffd23f"; g.fillText("HEIST", 0, -80); g.fillStyle = "#3ec5ff"; g.fillText("CREW", 0, 70); g.restore(); });
      const tg = clamp((lt - 0.9) / 0.25); if (tg > 0) kit.draw((g) => { g.save(); g.globalAlpha = clamp(tg * 3); g.font = "900 40px Nunito"; const s = "Sneak in. Crack the vault. Get out together.", w = g.measureText(s).width + 60; pill(g, W / 2 - w / 2, H * 0.19 + 168, w, 70, 35, NAVY, "#ffd23f", 5); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, W / 2, H * 0.19 + 205); g.restore(); });
      return R0({ capY: H * 0.84 });
    },
    // 3. A Safecracker. A Hacker. The Muscle. And a Ghost who never talks. (each one named in turn: their role)
    roles(lt, sh) {
      const cam = use(G), D = sh.dur, O = G.OUT; G.focus(O.clone().add(V(0, 0, -3)), 24); G.van.visible = false;
      const w = [wordAt(sh, "s2", /^safe/i, 0.05), wordAt(sh, "s2", /^hacker/i, 0.28), wordAt(sh, "s2", /^muscle/i, 0.48), wordAt(sh, "s2", /^ghost/i, 0.72)];
      const xs = [-2.7, -0.9, 0.9, 2.7], cur = w.filter((x) => lt >= x - 0.15).length - 1;
      crew.forEach((c, i) => { const on = i === cur, p = O.clone().add(V(xs[i], 0.2, -3.4 + (i % 2) * 0.5)), a = lt - w[i];
        const o = i === 0 ? { armR: a > 0 ? [2.2, -0.4] : [0.15, 0.05], expr: a > 0 ? "smug" : "smile" } : i === 1 ? { armL: a > 0 ? [1.3, 0.2] : [0.15, 0.05], armR: a > 0 ? [1.3, -0.2] : [0.15, 0.05], expr: a > 0 ? "grin" : "smile", look: a > 0 ? [0, 0.5] : [0, 0] }
          : i === 2 ? { armL: a > 0 ? [0.3, 1.5] : [0.15, 0.05], armR: a > 0 ? [0.3, 1.5] : [0.15, 0.05], expr: a > 0 ? "laugh" : "grin", jump: a > 0 && a < 0.4 ? Math.sin(a / 0.4 * Math.PI) * 0.3 : 0 } : { armR: a > 0.2 ? [2.3 + Math.sin(lt * 9) * 0.25, -0.3] : [0.15, 0.05], expr: "neutral", look: a > 0 ? [-0.4, 0.2] : [0, 0], tilt: a > 0 ? 0.12 : 0 };
        P(c, { pos: p, face: on ? 0 : -xs[i] * 0.06, t: lt, ...o }); });
      // the camera slides to whoever is named
      const fx = (j) => xs[clamp(j, 0, 3)], k0 = clamp(cur, 0, 3), kn = Math.min(3, k0 + 1), u = cur < 0 ? 0 : sm(w[kn] - 0.35, w[kn] - 0.05, lt) * (kn > k0 ? 1 : 0);
      const cx = cur < 0 ? -1.8 : lerp(fx(k0), fx(kn), u);
      aim(cam, O.clone().add(V(cx * 0.9, 1.5, 6.4)), O.clone().add(V(cx, 2.3, -3.2)), 44);
      // the role over each head as they're named (one at a time; the last one goes before the next comes)
      for (let i = 0; i < 4; i++) { const a = lt - w[i] + 0.05, end = i < 3 ? w[i + 1] - 0.12 : D + 1; if (a > 0 && lt < end) { label(crew[i].headTop().add(V(0, 0.2, 0)), ROLE[i].name, a / 0.3, ROLE[i].col, 92, 0, -170, -0.03); gadgetChip(crew[i].headTop(), i, a - 0.15, 0, -60); } }
      if (lt > w[3] + 0.5) bubble(moth, "...", (lt - w[3] - 0.5) / 0.3, 230, 160, 50);
      return R0({ capY: H * 0.82 });
    },
    // 4. Tonight: the Night Museum. Guards. Cameras. Blinking lasers. (the dollhouse from above, then each danger)
    museum(lt, sh) {
      const cam = use(G), D = sh.dur, wg = wordAt(sh, "s3", /^guards/i, 0.42) - 0.1, wc = wordAt(sh, "s3", /^cameras/i, 0.6) - 0.1, wl = wordAt(sh, "s3", /^blinking/i, 0.75) - 0.1;
      G.setDoor(0); G.setCams(lt); lasersBlink(lt, 1.4);
      const gp = path([V(-20, 0, 2.6), V(-12, 0, 2.6)], ((lt * 0.12) % 1)), gface = Math.PI / 2;
      guardPose(guards[0], gp, gface, lt, { walk: 0.6, phase: lt * 6, expr: "neutral" });
      guardPose(guards[1], V(-35, 0, 2.4), -0.3 + Math.sin(lt * 0.8) * 0.5, lt);
      if (lt < wg) { const k = ease(clamp(lt / wg)); G.focus(V(-6, 0, 0), 30);
        aim(cam, V(lerp(-4, -3, k), lerp(34, 32, k), lerp(23, 20.5, k)), V(-5, 0, 0.6), 46);
        banner("NIGHT MUSEUM", "4 guards · 3 cameras · laser grids", lt - 0.1, H * 0.22, "#c77dff", wg - 0.05, 112, GF);
        return R0({ capY: H * 0.82 }); }
      if (lt < wc) { const l = lt - wg, k = ease(clamp(l / (wc - wg))); G.focus(gp, 10);
        aim(cam, gp.clone().add(V(lerp(3.4, 2.8, k), 2.6, 6.2)), gp.clone().add(V(0.4, 1.5, 0)), 42);
        label(guards[0].headTop(), "GUARDS", l / 0.25, "#ffd23f", 110, 0, -150); return R0({ capY: H * 0.82 }); }
      if (lt < wl) { const l = lt - wc, k = ease(clamp(l / (wl - wc))), cp = G.camsL[1].g.position; G.focus(V(-16, 0, -4), 10);
        aim(cam, cp.clone().add(V(lerp(-4.6, -4.1, k), -1.2, 7.6)), cp.clone().add(V(0.6, -2.0, 0.6)), 44);
        label([W / 2, H * 0.56], "CAMERAS", l / 0.25, "#ffd23f", 110); return R0({ capY: H * 0.82 }); }
      { const l = lt - wl, k = ease(clamp(l / (D - wl))); G.focus(V(0, 0, 0), 12);
        // Tam creeps up the lane between two beams, crouched, eyeing the red lines
        sneak(tam, V(-2.0, 0, lerp(-1.2, 0.9, k)), 0.15, lt, { walk: 1, lean: 0.35, jump: -0.18, expr: "worried", look: [-0.6, 0.1] });
        aim(cam, V(-2.0, lerp(1.35, 1.25, k), lerp(6.5, 6.1, k)), V(-2.0, 1.55, -1.0), 50);
        label([W / 2, H * 0.12], "LASERS", l / 0.25, "#ff5a6e", 120); return R0({ capY: H * 0.82 }); }
    },
    // 5-6. The vault only opens while two switches are held at once. / So they split up... and it unlocks.
    switch(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), s5 = sh.L("s5"), up = wordAt(sh, "s5", /^up/i, 0.4), un = wordAt(sh, "s5", /^unlocks/i, 0.8);
      G.setDoor(0); G.setCams(lt); G.focus(V(-24, 0, 1), 14);
      const on = lt > up - 0.05, p1 = G.pads[0].p, p2 = G.pads[1].p; G.setPads(on, on);
      // Tam walks in from the right to switch 1, Kip from the left to switch 2 (two rooms, one wall between)
      const a1 = path([V(-19.4, 0, 4.6), V(-19.8, 0, 3.0), p1.clone()], clamp(lt / (up - 0.1))), a2 = path([V(-28.6, 0, 4.6), V(-28.2, 0, 3.0), p2.clone()], clamp(lt / (up - 0.1)));
      const walking = lt < up - 0.1; const ex = lt > un ? "joy" : on ? "determined" : "smile";
      P(tam, { pos: a1, face: walking ? -Math.PI / 2 + 0.4 : 0, t: lt, walk: walking ? 1 : 0, expr: ex, ...(lt > un ? { armL: [2.7, 0.3], armR: [2.7, 0.3] } : {}) });
      P(kip, { pos: a2, face: walking ? Math.PI / 2 - 0.4 : 0, t: lt, walk: walking ? 1 : 0, expr: ex, ...(lt > un ? { armL: [2.7, 0.3], armR: [2.7, 0.3] } : {}) });
      aim(cam, V(-24, lerp(10.6, 10.0, k), lerp(21.5, 20.5, k)), V(-24, 2.3, 0.2), 46);
      status({ sub: lt > un ? "Vault unlocked: crack it (hold E)" : "Hold switches 1 and 2 at the same time" });
      label(p1.clone().add(V(0, 0.2, 0)), "SWITCH 1", lt < s5 ? lt / 0.3 : 0, "#ffffff", 64, 0, 110); label(p2.clone().add(V(0, 0.2, 0)), "SWITCH 2", lt < s5 ? lt / 0.3 : 0, "#ffffff", 64, 0, 110);
      if (on && lt < un) { const hk = clamp((lt - up + 0.05) / (un - up)); ringUI(tam.headTop().add(V(0, 0.6, 0)), hk, "#5cf28a", 50); ringUI(kip.headTop().add(V(0, 0.6, 0)), hk, "#5cf28a", 50); }
      if (lt > un - 0.05) banner("VAULT UNLOCKED: CRACK IT!", null, lt - un + 0.05, H * 0.36, "#ffd23f", D - un + 0.3, 84, GF);
      return R0({ capY: H * 0.82 });
    },
    // 7. Tam cracks it. The golden mask! (hands on the wheel, the ring fills, the door swings, the glow)
    crack(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wg = wordAt(sh, "s6", /^golden/i, 0.6), op = wg - 0.45;
      const ok = clamp((lt - op) / 0.5); G.setDoor(eo(ok), lt * 2.5); G.setCams(lt); G.focus(V(16, 0, -4), 10);
      maskAt(G.MASK_HOME.clone().add(V(0, Math.sin(lt * 2) * 0.04, 0)), 0, 1, 0.4 + ok);
      const wheel = V(16, 1.9, BACK + 0.5);
      P(tam, { pos: V(14.5, 0, -5.2), face: 2.35, t: lt, armL: lt < op ? [1.5, 0.1] : [0.3, 0.1], armR: lt < op ? [1.7, -0.1] : [2.6, 0.3], lean: lt < op ? 0.12 : 0, expr: lt < op ? "determined" : "joy" });
      P(waf, { pos: V(12.4, 0, -3.6), face: 2.6, t: lt, expr: ok > 0.5 ? "wow" : "smile", armL: ok > 0.5 ? [2.4, 0.4] : [0.2, 0.1], armR: ok > 0.5 ? [2.4, 0.4] : [0.2, 0.1] });
      P(kip, { pos: V(11.8, 0, -2.4), face: 2.5, t: lt, expr: ok > 0.5 ? "wow" : "smile" });
      P(moth, { pos: V(12.6, 0, -1.4), face: 2.7, t: lt, expr: "neutral" });
      aim(cam, V(lerp(18.4, 18.1, k), lerp(2.6, 2.5, k), lerp(1.4, 0.8, k)), V(lerp(15.5, 15.7, k), 1.7, -5.8), 46);
      if (lt < op) ringUI(tam.headTop().add(V(0, 0.55, 0)), clamp(lt / op), "#ffd23f", 54);
      if (lt > wg - 0.1) label([W / 2, H * 0.3], "THE GOLDEN MASK!", (lt - wg + 0.1) / 0.3, "#ff7ad9", 100);
      return R0({ capY: H * 0.82 });
    },
    // 8. Then Waffles did a victory lap... (the mask over his head, a skip through the hall; the beam blinks on; slow-mo)
    lap(lt, sh) {
      const cam = use(G), D = sh.dur, slow = sm(D * 0.55, D, lt), ts = lt - (lt > D * 0.55 ? (lt - D * 0.55) * 0.8 * slow : 0);
      G.setDoor(1); G.setCams(lt); G.focus(V(1, 0, 0), 12);
      // the beam at x 0 is off while he comes, then blinks on as his foot reaches it
      const xw = lerp(5.6, 0.25, eo(ts / (D * 0.92))); G.setLasers((x) => x === 0 ? lt > D - 0.35 : x === 4 ? lt > 0.6 : false);
      const bob = Math.abs(Math.sin(ts * 9)) * 0.35;
      const wf = -Math.PI / 2 + 0.55 + Math.sin(ts * 5) * 0.2; P(waf, { pos: V(xw, 0, 0.6), face: wf, t: ts, run: true, phase: ts * 11, jump: bob, ...upArms, expr: "laugh" }); maskUp(waf, wf);
      P(tam, { pos: V(7.4, 0, 1.6), face: -1.4, t: lt, expr: lt > D * 0.5 ? "shock" : "worried", armL: [1.6, 0.6], armR: [1.6, 0.6] });
      P(kip, { pos: V(8.6, 0, -0.4), face: -1.6, t: lt, expr: "worried" });
      aim(cam, V(xw + lerp(1.2, 0.6, slow), lerp(2.7, 2.5, slow), lerp(11.4, 9.8, slow)), V(xw + 0.6, 1.8, 0.6), 44);
      if (lt > D * 0.35) bubble(tam, "WAFFLES. LASERS.", (lt - D * 0.35) / 0.3, -60, -110, 44);
      return R0({ capY: H * 0.82 });
    },
    // 9. Alarm! Police in fifty-five seconds! (red; the beam across his leg; everyone frozen; the guards' '!')
    alarm(lt, sh) {
      const cam = use(G), D = sh.dur; G.setDoor(1); G.setCams(lt); G.focus(V(0, 0, 0), 14); G.setLasers((x) => x === 0 || x === 4);
      G.red.intensity = 140 * (0.5 + 0.5 * Math.sin(lt * 8));
      P(waf, { pos: V(0.25, 0, 0.6), face: -0.4, t: lt, ...upArms, expr: "shock", jump: lt < 0.2 ? Math.sin(lt / 0.2 * Math.PI) * 0.4 : 0 }); maskUp(waf, -0.4);
      P(tam, { pos: V(3.4, 0, 1.4), face: -0.7, t: lt, expr: "shock", armL: [2.6, 0.7], armR: [2.6, 0.7] });
      P(kip, { pos: V(5.0, 0, -0.2), face: -0.9, t: lt, expr: "shock", armL: [1.4, 0.5], armR: [1.4, 0.5] });
      P(moth, { pos: V(-3.3, 0, 1.0), face: 0.5, t: lt, expr: "worried" });
      guardPose(guards[0], V(-7.6, 0, -0.4), Math.PI / 2, lt, { expr: "angry" });
      aim(cam, V(-4.5, 3.6, 14.5), V(0.8, 1.8, 0.4), 46); shake(cam, 0.18 * clamp(1 - lt / 0.8), lt);
      flash(0.75 * (1 - lt / 0.25), "#ff3048"); redPulse(lt);
      status({ alarm: 55 - Math.max(0, lt - 0.4), t: lt });
      mark(guards[0], "!", (lt - 0.3) / 0.3);
      banner("ALARM!", "GET OUT BEFORE THE POLICE ARRIVE", lt - 0.05, H * 0.255, "#ff4d6d", D * 0.62, 150, GF);
      if (lt > D * 0.66) { bubble(tam, "WAFFLES!!", (lt - D * 0.66) / 0.3, 40, -110, 46); bubble(waf, "oops", (lt - D * 0.74) / 0.3, -250, 40, 46); }
      return R0({ capY: H * 0.82 });
    },
    // 10. Kip jams every camera and laser nearby. (Q: JAMMER; a blue wave; the beams and camera cones die)
    jam(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), q = wordAt(sh, "s9", /^jams/i, 0.25) - 0.05, wr = Math.max(0, lt - q) * 16;
      G.setDoor(1); G.focus(V(1, 0, 0), 14); G.red.intensity = 200 * (0.5 + 0.5 * Math.sin(lt * 8));
      const kp = V(2.2, 0, 2.6); G.setLasers((x) => (x === 0 || x === 4 || x === -4) && Math.abs(x - kp.x) + 1 > wr); G.setCams(lt, (i) => i === 0 && wr > 6);
      ring.visible = lt > q && wr < 30; ring.position.set(kp.x, 0.08, kp.z); ring.scale.setScalar(Math.max(0.01, wr)); ring.material.opacity = 0.85 * clamp(1 - wr / 30);
      P(kip, { pos: kp, face: -0.5, t: lt, armL: lt > q ? [1.6, 0.2] : [0.3, 0.1], armR: lt > q ? [2.5, -0.1] : [1.2, -0.2], expr: lt > q ? "smug" : "determined" });
      const run = lt > q + 0.7, rk = clamp((lt - q - 0.7) / 1.6);
      P(waf, { pos: run ? V(lerp(-0.9, -3.5, rk), 0, 0.6) : V(-0.9, 0, 0.6), face: run ? -Math.PI / 2 : -0.3, t: lt, run, ...holdArms, expr: run ? "grin" : "worried" }); maskHeld(waf, run ? -Math.PI / 2 : -0.3);
      P(tam, { pos: run ? V(lerp(3.6, 0.4, rk), 0, 1.0) : V(3.6, 0, 1.0), face: run ? -Math.PI / 2 : -0.6, t: lt, run, expr: run ? "grin" : "worried" });
      P(moth, { pos: V(-2.4, 0, -0.6), face: 0.4, t: lt, expr: "neutral" });
      aim(cam, V(lerp(1.2, 0.8, k), lerp(3.6, 3.4, k), lerp(14.5, 13.8, k)), V(0.8, 1.5, 0.8), 46);
      redPulse(lt, 0.5); status({ alarm: 55 - (sh.t0 - S0("alarm")) - lt, t: lt });
      gadgetChip(kip.headTop(), 1, (lt - q + 0.25) / 0.3, 0, -90);
      if (lt > q + 0.45) label([W / 2, H * 0.25], "JAMMED!", (lt - q - 0.45) / 0.3, "#3ec5ff", 120);
      return R0({ capY: H * 0.82 });
    },
    // 11. Waffles throws smoke no guard can see through. (a guard with his torch in the way; the cloud; '?')
    smoke(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), th = wordAt(sh, "s10", /^throws/i, 0.2) - 0.1, sa = lt - th - 0.25;
      G.setDoor(1); G.setCams(lt, true); G.setLasers(false); G.focus(V(-14, 0, 1), 12); G.red.intensity = 160 * (0.5 + 0.5 * Math.sin(lt * 8));
      const gp = V(-16.0, 0, 0.8); guardPose(guards[0], gp, Math.PI / 2 + Math.sin(lt * 2) * (sa > 0.4 ? 0.6 : 0.08), lt, { expr: sa > 0.4 ? "worried" : "angry" });
      const thr = sa > -0.25 && sa < 0.15, wfc = -Math.PI / 2 + 0.6; P(waf, { pos: V(-11.4, 0, 1.8), face: wfc, t: lt, armL: thr ? [2.6, 0.2] : [0.4, 0.1], ...sideArms, expr: sa > 0 ? "smug" : "determined" }); maskSide(waf, wfc);
      const go = clamp((sa - 0.5) / 1.2);
      P(tam, { pos: V(lerp(-9.6, -13.5, go), 0, lerp(3.2, 4.4, go)), face: -Math.PI / 2, t: lt, walk: go > 0 && go < 1 ? 1 : 0, ...(go > 0 ? { lean: 0.2, jump: -0.08 } : {}), expr: "determined" });
      P(kip, { pos: V(lerp(-8.4, -12.2, go), 0, lerp(2.0, 4.6, go)), face: -Math.PI / 2, t: lt, walk: go > 0 && go < 1 ? 1 : 0, expr: "grin" });
      G.puffP.size(2.8); if (sa > 0) smoke(gp.clone().add(V(1.0, 0, 0.2)), sa, 3.0, 80, 3); G.puffP.done();
      if (sa > -0.4 && sa < 0.05) { const u = clamp((sa + 0.25) / 0.3); G.puffP.add(V(lerp(-11.8, -15, u), 1.8 + Math.sin(u * Math.PI) * 1.2, lerp(1.6, 1.2, u))); G.puffP.done(); }
      aim(cam, V(lerp(-13.2, -13.5, k), 2.0, lerp(11.8, 11.2, k)), V(-13.6, 1.55, 1.4), 54);
      status({ alarm: 55 - (sh.t0 - S0("alarm")) - lt, t: lt }); redPulse(lt, 0.4);
      mark(guards[0], sa > 0.4 ? "?" : "!", sa > 0.4 ? (sa - 0.4) / 0.3 : 1);
      gadgetChip(waf.headTop(), 2, (lt - th + 0.15) / 0.3, 0, -90);
      if (sa > 0.6) label([W / 2, H * 0.25], "CAN'T SEE A THING", (sa - 0.6) / 0.3, "#ffffff", 84);
      return R0({ capY: H * 0.84 });
    },
    // 12. But a guard catches Waffles. The mask hits the floor. (gallery 2, by the exit: '!', the catch, the drop)
    caught(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wc = wordAt(sh, "s11", /^catches/i, 0.3), wf = wordAt(sh, "s11", /^floor/i, 0.85), wh = wordAt(sh, "s11", /^mask/i, 0.6);
      G.setCams(lt, true); G.focus(V(-34, 0, 1), 12); G.red.intensity = 160 * (0.5 + 0.5 * Math.sin(lt * 8));
      const stop = clamp(lt / (wc - 0.05)), wp = V(lerp(-28.5, -33.2, eo(stop)), 0, 0.8);
      const gp = V(lerp(-38.5, -34.3, eo(clamp(lt / (wc + 0.1)))), 0, 0.7);
      guardPose(guards[1], gp, Math.PI / 2, lt, { walk: lt < wc ? 1 : 0, expr: lt > wc ? "smug" : "angry", armL: lt > wc ? [1.35 + 0.12 * Math.abs(Math.sin((lt - wc) * 9)), 0.32] : [0.15, 0.05], ...(lt > wc ? { armR: [0.45, 0.1] } : {}) });
      P(waf, { pos: wp, face: -Math.PI / 2 + (lt > wc ? 0.6 : 0.5), t: lt, run: lt < wc - 0.1, phase: lt * 11, armL: lt > wc ? [0.9, 0.5] : [0.4, 0.1], armR: lt > wc ? [0.9, 0.5] : sideArms.armR, expr: lt > wc ? "shock" : "grin", jump: lt > wc && lt < wc + 0.2 ? Math.sin((lt - wc) / 0.2 * Math.PI) * 0.25 : 0 });
      // the mask: in his hands, then out of them (line 515: what a caught crook carried drops on the floor)
      const fl = V(-32.2, 0.22, 2.1);
      if (lt < wc) maskSide(waf, -Math.PI / 2 + 0.5); else { const u = clamp((lt - wc) / (wh - wc + 0.25)), start = V(-33.6, 1.6, 1.2), hop = Math.abs(Math.sin(u * Math.PI * 1.5)) * (1 - u) * 1.6;
        maskAt(start.clone().lerp(fl, u).add(V(0, hop, 0)), u * 4, 0.75, 0.4); if (u >= 1) { G.mask.rotation.set(-Math.PI / 2, 0.3, 0); G.mask.position.copy(fl); } }
      aim(cam, V(lerp(-31.0, -31.4, k), 4.6, lerp(13.6, 12.8, k)), V(-33.0, 1.3, 1.0), 44); if (lt > wc && lt < wc + 0.3) shake(cam, 0.1, lt);
      status({ alarm: 55 - (sh.t0 - S0("alarm")) - lt, t: lt }); redPulse(lt, 0.4);
      mark(guards[1], "!", (lt - 0.15) / 0.3);
      if (lt > wc) { kit.sparkle(waf.headTop().add(V(0, 0.5, 0)), lt, 1, 90); label([W / 2, H * 0.25], "CAUGHT!", (lt - wc) / 0.3, "#3ec5ff", 120); }
      if (lt > wf - 0.2) bubble(waf, "guys...?", (lt - wf + 0.2) / 0.3, 140, -100, 44);
      return R0({ capY: H * 0.84 });
    },
    // 13. So the quiet one moves. Silent. Twice as hard to spot. (moth, crouched, slips under the torch beam)
    ghost(lt, sh) {
      const cam = use(G), D = sh.dur, ws = wordAt(sh, "s12", /^silent/i, 0.45) - 0.05, wt = wordAt(sh, "s12", /^twice/i, 0.68) - 0.05;
      G.setCams(lt, true); G.focus(V(-31, 0, 1), 12); G.red.intensity = 140 * (0.5 + 0.5 * Math.sin(lt * 8));
      const mp = V(lerp(-24.8, -29.4, ease(clamp(lt / D))), 0, 2.8);
      sneak(moth, mp, -Math.PI / 2, lt, { walk: 1, expr: lt > wt ? "smug" : "determined" });
      guardPose(guards[1], V(-34.6, 0, 0.7), 0.9 + Math.sin(lt * 1.6) * 0.45, lt, { expr: "smug" });
      P(waf, { pos: V(-33.2, 0, 0.8), face: -0.2, t: lt, armL: [0.9, 0.5], armR: [0.9, 0.5], expr: "sad" });
      G.mask.visible = true; G.mask.rotation.set(-Math.PI / 2, 0.3, 0); G.mask.position.set(-31.6, 0.22, 2.3); G.mask.scale.setScalar(0.75);
      aim(cam, mp.clone().add(V(-4.8, 2.1, 3.9)), mp.clone().add(V(0.2, 1.3, -0.6)), 46); guards[1].cone.visible = false;
      status({ alarm: 55 - (sh.t0 - S0("alarm")) - lt, t: lt }); redPulse(lt, 0.3);
      mark(guards[1], "?", 1, 0.08 + 0.06 * Math.sin(lt * 3));
      kit.sparkle(waf.headTop().add(V(0, 0.5, 0)), lt, 0.6, 80);
      if (lt > ws && lt < wt - 0.08) label(moth.headTop(), "SILENT", (lt - ws) / 0.3, "#c77dff", 100, 0, -150);
      if (lt > wt) label(moth.headTop(), "2X HARDER TO SPOT", (lt - wt) / 0.3, "#c77dff", 80, 0, -150);
      return R0({ capY: H * 0.84 });
    },
    // 14. A noisemaker sends the guards the other way. (Q: NOISEMAKER; the buzz; '?' and off they go)
    buzz(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), q = wordAt(sh, "s13", /^noise/i, 0.2) - 0.15, land = q + 0.55;
      G.setCams(lt, true); G.focus(V(-31, 0, 1), 14); G.red.intensity = 140 * (0.5 + 0.5 * Math.sin(lt * 8));
      const mp = V(-29.4, 0, 2.8), bz = V(-25.4, 0.1, 4.0);
      sneak(moth, mp, lt < q + 0.3 ? Math.PI / 2 - 0.3 : -Math.PI / 2, lt, { armR: lt > q - 0.1 && lt < q + 0.25 ? [2.6, -0.1] : [0.8, 0.2], expr: lt > land ? "smug" : "determined" });
      // the buzzer flies in an arc and lands by the doorway
      const u = clamp((lt - q) / 0.55); if (lt > q) { G.buzzer.visible = true; G.buzzer.position.copy(mp.clone().add(V(0, 1.6, 0)).lerp(bz, u).add(V(0, Math.sin(u * Math.PI) * 1.6, 0))); G.buzzer.rotation.set(u * 6, u * 4, 0); if (u >= 1) { G.buzzer.rotation.set(0, 0.4, 0); G.buzzer.position.copy(bz); } }
      const gw = clamp((lt - land - 0.25) / 1.6);
      const g1 = V(-34.6, 0, 0.7).lerp(V(-27.4, 0, 2.6), eo(gw)); guardPose(guards[1], g1, lt > land + 0.15 ? yawTo(g1, bz) : 0.9, lt, { walk: gw > 0 && gw < 1 ? 1 : 0, expr: lt > land ? "worried" : "smug" });
      const g2 = V(-38.4, 0, -2.4).lerp(V(-30.5, 0, -1.4), eo(gw)); guardPose(guards[2], g2, lt > land + 0.25 ? yawTo(g2, bz) : 0.4, lt, { walk: gw > 0 && gw < 1 ? 1 : 0, expr: "worried" });
      P(waf, { pos: V(-33.2, 0, 0.8), face: 0.3, t: lt, armL: [0.9, 0.5], armR: [0.9, 0.5], expr: lt > land + 0.6 ? "wow" : "sad" });
      G.mask.visible = true; G.mask.rotation.set(-Math.PI / 2, 0.3, 0); G.mask.position.set(-31.6, 0.22, 2.3); G.mask.scale.setScalar(0.75);
      aim(cam, V(lerp(-31.2, -30.8, k), 5.0, lerp(15.6, 14.8, k)), V(-30.4, 1.2, 1.2), 46);
      status({ alarm: 55 - (sh.t0 - S0("alarm")) - lt, t: lt }); redPulse(lt, 0.3);
      if (lt < land + 0.05) gadgetChip(moth.headTop(), 3, (lt - q + 0.2) / 0.3, 0, -90);
      if (lt > land) { rings(bz.clone().add(V(0, 0.4, 0)), lt - land, "#c77dff", 3, 240); mark(guards[1], "?", (lt - land - 0.1) / 0.3); mark(guards[2], "?", (lt - land - 0.2) / 0.3); }
      kit.sparkle(waf.headTop().add(V(0, 0.5, 0)), lt, 0.6, 80);
      return R0({ capY: H * 0.84 });
    },
    // 15. She frees Waffles and grabs the mask. (hold E: the ring; he's free; she lifts the mask)
    free(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wf = wordAt(sh, "s14", /^frees/i, 0.2), wg = wordAt(sh, "s14", /^grabs/i, 0.6) - 0.1, done = wf + 0.55;
      G.setCams(lt, true); G.focus(V(-32, 0, 1), 10); G.red.intensity = 140 * (0.5 + 0.5 * Math.sin(lt * 8));
      const free = lt > done;
      P(waf, { pos: V(-33.2, 0, 0.8), face: 0.45, t: lt, ...(free ? { armL: [2.7, 0.4], armR: [2.7, 0.4], jump: Math.abs(Math.sin((lt - done) * 7)) * 0.3 } : { armL: [0.9, 0.5], armR: [0.9, 0.5] }), expr: free ? "joy" : "wow" });
      const grab = lt > wg, mp = grab ? V(-32.2, 0, 1.3).lerp(V(-31.7, 0, 1.7), eo((lt - wg) / 0.3)) : V(-32.0, 0, -0.1);
      P(moth, { pos: mp, face: grab ? 0.3 : -0.85, t: lt, ...(grab ? { armL: [0.3, 0.1], ...sideArms } : { armL: [1.3, -0.2], armR: [1.3, -0.2] }), lean: grab ? 0 : 0.15, expr: grab ? "smug" : "determined" });
      if (grab) maskSide(moth, 0.3, 0.65); else { G.mask.visible = true; G.mask.rotation.set(-Math.PI / 2, 0.3, 0); G.mask.position.set(-32.2, 0.22, 2.1); G.mask.scale.setScalar(0.75); G.mask.userData.glow.visible = true; G.mask.userData.glow.scale.setScalar(2); }
      aim(cam, V(lerp(-31.2, -31.5, k), lerp(2.7, 2.6, k), lerp(12.8, 12.2, k)), V(-32.5, 1.7, 1.4), 32);
      status({ alarm: 55 - (sh.t0 - S0("alarm")) - lt, t: lt }); redPulse(lt, 0.25);
      if (!free) { kit.sparkle(waf.headTop().add(V(0, 0.5, 0)), lt, 0.6, 80); if (lt > wf - 0.25) ringUI(moth.headTop().add(V(0, 0.55, 0)), (lt - wf + 0.25) / 0.8, "#5cf28a", 50); }
      if (free) bubble(waf, "MOTH!!!", (lt - done) / 0.3, -120, -110, 50);
      return R0({ capY: H * 0.84 });
    },
    // 16. Everyone in the van. Getaway! (out the front, into the van, doors shut, off it goes)
    van(lt, sh) {
      const cam = use(G), D = sh.dur, O = G.OUT, wg = wordAt(sh, "s15", /^getaway/i, 0.75) - 0.05; G.focus(O.clone().add(V(-1, 0, 3)), 18);
      const vx0 = -98.4, drive = Math.max(0, lt - wg - 0.15), vx = vx0 + drive * drive * 5; G.van.position.set(vx, 0, 4.6);
      G.setVanDoors(lt < wg - 0.25 ? 1 : clamp(1 - (lt - wg + 0.25) / 0.2));
      // each one runs from the museum steps into the back of the van, one after another
      const rear = V(-102.4, 0, 4.6), order = [moth, tam, kip, waf];
      order.forEach((c, i) => { const t0 = i * 0.3, u = clamp((lt - t0) / 1.1), st = V(-106.5 - i * 0.6, 0, 8.6 + (i % 2) * 0.8);
        const p = path([st, V(-104.0, 0, 7.6 - i * 0.2), rear.clone().add(V(-0.4, 0, (i - 1.5) * 0.35))], eo(u)); const inside = u >= 1;
        if (inside) { c.group.visible = false; return; }
        const f = yawTo(p, rear); P(c, { pos: p, face: f, t: lt, run: true, phase: lt * 11 + i, expr: i === 3 ? "laugh" : "grin", ...(c === moth ? sideArms : {}) }); if (c === moth) maskSide(moth, f); });
      if (!moth.group.visible) G.mask.visible = false;
      const cx = -100.0 + Math.max(0, vx - vx0); aim(cam, V(cx, 3.6, 21), V(cx, 2.0, 4.6), 46);
      status({ alarm: 55 - (sh.t0 - S0("alarm")) - lt, t: lt });
      if (drive > 0) { G.puffP.size(1.6); for (let i = 0; i < 14; i++) { const a = (drive * 2 + i / 14) % 1; G.puffP.add(V(vx - 3.9 - a * 3, 0.3 + a * 0.8, 4.6 + (hsh(i) - 0.5) * 2)); } G.puffP.done(); }
      if (lt > wg) label([W / 2, H * 0.37], "GETAWAY!", (lt - wg) / 0.3, "#5cf28a", 130);
      return R0({ capY: H * 0.84 });
    },
    // 17. Two stars. Clean getaway. (the game's end: GOT AWAY!, two of three stars, the loot)
    result(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), O = G.OUT; G.focus(O.clone().add(V(10, 0, 3)), 24);
      const vx = -80 - lt * 9; G.van.position.set(vx, 0, 4.6); G.van.rotation.y = Math.PI; G.setVanDoors(0);
      aim(cam, V(vx + 1.5, 3.0, 17.5), V(vx - 0.5, 5.4, 4.6), 46);
      G.puffP.size(1.6); for (let i = 0; i < 14; i++) { const a = (lt * 2 + i / 14) % 1; G.puffP.add(V(vx + 3.9 + a * 3, 0.3 + a * 0.8, 4.6 + (hsh(i) - 0.5) * 2)); } G.puffP.done();
      const ws = wordAt(sh, "s16", /^stars/i, 0.3);
      kit.draw((g) => { const a = clamp(lt / 0.25), s = 0.7 + 0.3 * back(a); if (a <= 0) return; g.save(); g.translate(W / 2, H * 0.31); g.scale(s, s); g.globalAlpha = clamp(a * 3);
        const w = 900, h = 760; pill(g, -w / 2, -h / 2, w, h, 40, "rgba(8,10,26,.95)", "#5cf28a", 7); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        g.font = `400 110px ${GF}`; g.lineWidth = 18; g.strokeStyle = "#000000"; g.strokeText("GOT AWAY!", 0, -260); g.fillStyle = "#5cf28a"; g.fillText("GOT AWAY!", 0, -260);
        // the stars: two lit, one not (line 613: the third needs no alarm)
        for (let i = 0; i < 3; i++) { const sa = clamp((lt - ws + 0.45 - i * 0.18) / 0.25), lit = i < 2, x = (i - 1) * 150, y = -120, r = 62 * (lit ? 0.6 + 0.4 * back(sa) : 1); if (lit && sa <= 0) { star(g, x, y, 62, "#3a3f58"); continue; } star(g, x, y, r, lit ? "#ffd23f" : "#3a3f58"); }
        g.font = "900 46px Nunito"; g.fillStyle = "#ffffff"; g.fillText("Clean getaway!", 0, 0); g.font = "800 38px Nunito"; g.fillStyle = "#5cf28a"; g.fillText("$6,750 secured (with the golden mask)", 0, 62);
        const L = [["★ Get away with loot", 1], ["★★ Take the golden mask", 1], ["★★★ ...with no alarm", 0]]; g.font = "800 40px Nunito";
        L.forEach(([s2, ok], i) => { g.fillStyle = ok ? "#ffd23f" : "#8a8ea8"; g.fillText(s2 + (ok ? "  ✓" : "  ✗"), 0, 150 + i * 62); }); g.restore(); });
      return R0({ capY: H * 0.84 });
    },
    // 18. And the quiet one finally typed something. (the back of the van; Waffles; then moth: "easy.")
    end(lt, sh) {
      const cam = use(G), D = sh.dur + HOLD, O = G.OUT; G.focus(O.clone().add(V(-3, 0, 4)), 14);
      G.van.position.set(-98.4, 0, 4.6); G.setVanDoors(1);
      const wt = wordAt(sh, "s17", /^typed/i, 0.7) - 0.1;
      P(tam, { pos: V(-102.7, 0, 3.0), face: -1.3, t: lt, expr: lt > wt + 0.3 ? "wow" : "grin" });
      P(kip, { pos: V(-102.5, 0, 6.2), face: -1.9, t: lt, expr: lt > wt + 0.3 ? "wow" : "smile", armR: [1.1, -0.3] });
      P(waf, { pos: V(-104.4, 0, 3.4), face: -1.3, t: lt, expr: lt > wt + 0.3 ? "shock" : "laugh", armL: [2.6, 0.4], armR: lt > wt + 0.3 ? [2.6, 0.4] : [0.3, 0.1] });
      P(moth, { pos: V(-105.6, 0, 5.2), face: -1.65, t: lt, armL: [0.3, 0.1], ...sideArms, expr: lt > wt ? "smug" : "neutral" }); maskSide(moth, -1.65, 0.65);
      aim(cam, V(lerp(-112.6, -112.1, ease(clamp(lt / D))), 1.9, 4.9), V(-104.4, 1.75, 4.75), 44);
      bubble(waf, "best heist EVER", (lt - 0.15) / 0.3, 0, -110, 44);
      if (lt > wt) { bubble(moth, "easy.", (lt - wt) / 0.3, 0, -120, 56); label(moth.headTop(), "MVP", (lt - wt - 0.45) / 0.3, "#ffd23f", 110, 0, -330); }
      return R0({ capY: H * 0.84 });
    },
  };
  function star(g, x, y, r, col) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 ? 0.42 : 1) * r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 9; g.strokeStyle = "#000000"; g.lineJoin = "round"; g.stroke(); }
  const S0 = (id) => { const s = tl.shots.find((x) => x.id === id); return s ? s.t0 : 0; };
  const HOLD = 0.85;   // the end shot holds this long into the end card's lead, so moth's "easy." is read before the card

  // the retro touch: faint 2 px scanlines under every label and caption (drawn first, so text stays sharp on top)
  let scanPat = null; const scan = () => kit.draw((g) => { if (!scanPat) { const c = document.createElement("canvas"); c.width = 4; c.height = 4; const q = c.getContext("2d"); q.fillStyle = "rgba(0,0,20,0.07)"; q.fillRect(0, 2, 4, 2); scanPat = g.createPattern(c, "repeat"); }
    g.save(); g.fillStyle = scanPat; g.fillRect(0, 0, W, H); g.restore(); });
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { scan(); cast.forEach((c) => (c.group.visible = false)); guards.forEach((gd) => (gd.cone.visible = true)); G.mask.visible = false; G.buzzer.visible = false; ring.visible = false; G.red.intensity = 0;
      G.setPads(false, false); G.setDoor(0); G.setLasers(true); G.setCams(t); G.van.visible = true; G.van.rotation.y = 0; G.van.position.set(-98.4, 0, 4.6); G.setVanDoors(0); G.puffP.clear(); G.puffP.done(); G.puffP.size(2.6); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { cta: { at: (a, b, wt) => ({ freeText: "FOUR FRIENDS. ONE MASK.", chips: [["HEIST CREW", "#ffd23f"]], tFree: a.t + 0.05, genres: [wt(a, /^heist/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => {
    if (sh.id === "cta" && lt < HOLD) { const e = tl.shots.find((x) => x.id === "end"); const r = r0(e, e.dur + lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; }
    const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = () => 0;
  return route;
}
