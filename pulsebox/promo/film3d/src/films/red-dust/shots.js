// RED DUST. Space Colony (pulsebox/src/games/space-colony.js) as a low-poly (early-2000s console cutscene) sci-fi epic.
// A flash-forward hook: a dust storm the size of a country swallowing a little Mars base, the power dying, twelve people
// who need air. Forty days earlier: the game's start (line 49-51: one habitat, two solar panels, an oxygen maker, a
// greenhouse, an ice drill, three colonists). Nova, the youngest, builds: greenhouses (+5 food), habitats (+5 beds),
// and every free bed brings a rocket of new colonists (line 182-188, "10 colonists! Mars is starting to feel like home").
// She builds a research lab and saves her science. Then: DUST STORM (line 214, solar panels drop to 35%). Power short,
// the oxygen makers slow (line 76-81), the air runs out (line 412's warning). The fix: she spends her science on
// Better panels and Dust wipers (the research tree, line 27-28): solar back to 65%. The storm passes (line 227), nobody
// had to leave (line 192). The colony grows to 25, 60, 100 colonists (missions, lines 40-43), Nova builds terraformers
// (line 23) and Mars turns green: "MARS IS ALIVE! The air is breathable" (line 202). Helmets off. And the first true
// Martian (line 222) is Nova's baby brother. Nobody fights anybody: the only enemy is the weather.
// The world: sets/marsbase.js. The low-poly colonists: lowpoly.js (a film-local copy of four-keys' rig with a Mars suit).
import * as THREE from "three";
import { createMarsBase, plot, LAND, T } from "../../sets/marsbase.js";
import { makeLowpoly, makeBaby } from "./lowpoly.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { V, clamp, lerp, ease, aim, shake } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 2.2; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const FONT = "'Luckiest Guy', sans-serif", GF = "Bungee, sans-serif", HF = "'Chakra Petch', sans-serif", NAVY = "#1a0e22";
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
// the game's colours (space-colony.js line 7 and the HUD, line 380)
const COL = { power: "#ffd23f", o2: "#7cf2ff", food: "#5fd36a", water: "#4a9aff", people: "#ffffff", accent: "#ff8a4a", sci: "#ff8adf", terra: "#5ae0c0", ok: "#36b36a", warn: "#e07a3a" };

// the colonists: Nova (the youngest), her mom, and the new arrivals. Suits are white with stripes in each one's colour.
const suit = (o) => ({ suit: true, shirt: "#f4f4f8", pants: "#e4e6ee", shoes: "#5a5e6a", hat: "none", decal: "stripes", beltC: "#9aa0b0", ...o });
const NOVA = suit({ decC: "#ff8a4a", skin: "#c98a5a", hair: "pony", hairC: "#2a1a14", antenna: "#ff8a4a", packC: "#e8e2da" });
const MOM = suit({ decC: "#5ae0c0", skin: "#b07a4a", hair: "long", hairC: "#1a1210", antenna: "#5ae0c0" });
const CREW = [
  suit({ decC: "#4a9aff", skin: "#ffd9a8", hair: "short", hairC: "#8a5a2a", stache: true, stacheC: "#8a5a2a" }), suit({ decC: "#ffd23f", skin: "#f0c090", hair: "fringe", hairC: "#3a2214" }),
  suit({ decC: "#ff8adf", skin: "#8a5a3a", hair: "short", hairC: "#1a1a2a" }), suit({ decC: "#5fd36a", skin: "#ffd2a0", hair: "long", hairC: "#c87a3a" }),
  suit({ decC: "#c79bff", skin: "#c98a5a", hair: "short", hairC: "#1a1a2a" }), suit({ decC: "#ff6a7a", skin: "#f0c090", hair: "pony", hairC: "#5a3420" }),
  suit({ decC: "#4a9aff", skin: "#8a5a3a", hair: "fringe", hairC: "#1a1a2a" }), suit({ decC: "#ffd23f", skin: "#ffd9a8", hair: "short", hairC: "#d8b070" }),
  suit({ decC: "#5ae0c0", skin: "#b07a4a", hair: "long", hairC: "#2a1a14" }), suit({ decC: "#ff8a4a", skin: "#f0c090", hair: "short", hairC: "#5a3420" }),
];

export async function makeShots(renderer, tl) {
  const G = createMarsBase();
  const nova = makeLowpoly(NOVA), mom = makeLowpoly(MOM), crew = CREW.map((s) => makeLowpoly(s)), baby = makeBaby({ blanket: "#7cf2ff" });
  const cast = [nova, mom, ...crew]; cast.forEach((c) => { G.scene.add(c.group); c.group.visible = false; }); G.scene.add(baby.group); baby.group.visible = false;
  const kit = makeKit(tl, { G }), { use, wordAt } = kit;
  const S0 = (id) => { const s = tl.shots.find((x) => x.id === id); return s ? s.t0 : 0; };

  // ------------------------------------------------------------------ 2D: the game's HUD, banners, panels, labels
  const toS = (p) => kit.toScreen(p);
  // a chunky bevelled 2000s menu panel: gradient fill, a gloss on the top half, a thick outline and an inner highlight
  const GRAD = { dark: ["#3a2446", "#1c1026", "#0c0612"], white: ["#ffffff", "#f6f2ee", "#e2d8d0"] };
  const pill = (g, x, y, w, h, r, fill, edge, lw = 6) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r);
    const key = fill === "dark" || fill === NAVY ? "dark" : fill === "#ffffff" ? "white" : null;
    if (key) { const gr = g.createLinearGradient(0, y, 0, y + h); GRAD[key].forEach((c, i) => gr.addColorStop(i / 2, c)); g.fillStyle = gr; } else g.fillStyle = fill;
    g.fill(); g.clip(); g.fillStyle = key === "white" ? "rgba(255,255,255,.5)" : "rgba(255,255,255,.08)"; g.fillRect(x, y, w, h * 0.44); g.restore();
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.lineWidth = edge ? lw + 2 : 5; g.strokeStyle = edge || "#8a6a9a"; g.stroke();
    const i = (edge ? lw + 2 : 5) / 2 + 3; g.beginPath(); g.roundRect(x + i, y + i, w - 2 * i, h - 2 * i, Math.max(2, r - i)); g.lineWidth = 2; g.strokeStyle = key === "white" ? "rgba(160,120,100,.5)" : "rgba(255,255,255,.28)"; g.stroke(); g.restore(); };
  const fit = (g, s, max, px, font) => { g.font = `${font.replace("PX", px)}`; while (g.measureText(s).width > max && px > 16) { px -= 2; g.font = font.replace("PX", px); } return px; };
  // the game's resource bar (line 379-388): POWER (output %), OXYGEN, FOOD, WATER (numbers with a bar out of 200), PEOPLE (n/beds)
  // o: { pw: 100 (percent output), o2, food, water, pop, beds, warn: ["o2", ...], hot: "people", t, rate: {o2: -1} }
  const hud = (o) => kit.draw((g) => { const a = o.a ?? 1; if (a <= 0) return; g.save(); g.globalAlpha = clamp(a);
    const x0 = 34, y0 = 34, w = W - 68, h = 176; pill(g, x0, y0, w, h, 26, "dark", COL.accent, 4);
    const cells = [["POWER", COL.power, "pw"], ["OXYGEN", COL.o2, "o2"], ["FOOD", COL.food, "food"], ["WATER", COL.water, "water"], ["PEOPLE", COL.people, "pop"]], cw = (w - 30) / 5;
    cells.forEach(([n, c, k], i) => { const cx = x0 + 15 + i * cw, warn = (o.warn || []).includes(k), hot = o.hot === k;
      if (warn || hot) { g.fillStyle = warn ? `rgba(255,60,60,${0.32 + Math.sin((o.t || 0) * 8) * 0.18})` : `rgba(255,255,255,${0.16 + Math.sin((o.t || 0) * 10) * 0.08})`; g.beginPath(); g.roundRect(cx + 4, y0 + 14, cw - 8, h - 28, 14); g.fill(); }
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 27px ${HF}`; g.fillStyle = c; g.fillText(n, cx + cw / 2, y0 + 40);
      let val = k === "pw" ? `${Math.round(o.pw ?? 100)}%` : k === "pop" ? `${Math.round(o.pop ?? 3)}/${o.beds ?? 5}` : `${Math.max(0, Math.floor(o[k] ?? 60))}`;
      const px = fit(g, val, cw - 16, 56, `700 PXpx ${HF}`); g.lineWidth = 8; g.strokeStyle = "rgba(0,0,0,.5)"; g.lineJoin = "round"; g.strokeText(val, cx + cw / 2, y0 + 92); g.fillStyle = warn ? "#ffb0a8" : "#ffffff"; g.fillText(val, cx + cw / 2, y0 + 92);
      // a bar (out of 200, line 387) or the power state (line 386)
      const bx = cx + 18, bw = cw - 36, by = y0 + 128; g.fillStyle = "rgba(255,255,255,.14)"; g.beginPath(); g.roundRect(bx, by, bw, 14, 7); g.fill();
      const f = k === "pw" ? clamp((o.pw ?? 100) / 100) : k === "pop" ? clamp((o.pop ?? 3) / (o.beds ?? 5)) : clamp((o[k] ?? 60) / 200);
      g.fillStyle = k === "pw" && (o.pw ?? 100) < 100 ? "#ff5a4a" : c; g.beginPath(); g.roundRect(bx, by, Math.max(14, bw * f), 14, 7); g.fill(); });
    g.restore(); });
  // a game banner (line 428): a dark rounded panel with a coloured edge, the title in that colour, a white line under it
  const banner = (title, sub, a, y = H * 0.3, col = COL.accent, dur = 2.2, px = 82) => kit.draw((g) => { if (a <= 0 || a > dur) return; const k = clamp(a / 0.16), f = a > dur - 0.1 ? clamp((dur - a) / 0.1) : 1, s = a < 0.16 ? 0.6 + 0.4 * back(k) : 1;
    g.save(); g.globalAlpha = Math.min(k * 2, 1) * f; g.translate(W / 2, y); g.scale(s, s); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    let fp = fit(g, title, W - 190, px, `400 PXpx ${GF}`); g.font = "900 40px Nunito"; let sp = sub ? fit(g, sub, W - 190, 40, "900 PXpx Nunito") : 0; g.font = `400 ${fp}px ${GF}`;
    const tw = g.measureText(title).width; g.font = `900 ${sp}px Nunito`; const sw = sub ? g.measureText(sub).width : 0, w = Math.min(W - 80, Math.max(tw, sw) + 100), h = fp * 1.25 + (sub ? sp * 1.6 : 0) + 34;
    pill(g, -w / 2, -h / 2, w, h, 30, "dark", col, 6);
    g.font = `400 ${fp}px ${GF}`; g.lineWidth = fp * 0.16; g.strokeStyle = "#000000"; const ty = -h / 2 + 17 + fp * 0.66; g.strokeText(title, 0, ty); g.fillStyle = col; g.fillText(title, 0, ty);
    if (sub) { g.font = `900 ${sp}px Nunito`; g.fillStyle = "#ffffff"; g.fillText(sub, 0, h / 2 - 17 - sp * 0.72); }
    g.restore(); });
  // an ink label pinned to a 3D point (or a screen point), clamped clear of the frame edges
  const label = (p, text, k, col = "#ffffff", px = 72, dx = 0, dy = 0, rot = -0.04) => kit.draw((g) => { if (k <= 0) return; const [x, y0] = p.isVector3 ? toS(p) : p, y = clamp(y0, 300 - dy, H * 0.72 - dy), s = 0.6 + 0.4 * eo(k * 3); g.save(); g.font = `400 ${px}px ${FONT}`; const hw = g.measureText(text).width * s / 2 + 44; g.restore();
    kit.ink(g, text, clamp(x + dx, hw, W - hw), y + dy, px * s, col, rot, 1); });
  // a small dark tag (a name, a building) pinned to a point
  const tag = (p, text, a, col = COL.accent, dy = -40, px = 38) => kit.draw((g) => { if (a <= 0) return; const [x0, y] = p.isVector3 ? toS(p) : p; g.save(); g.font = `900 ${px}px Nunito`; const w = g.measureText(text).width + 40, s = 0.7 + 0.3 * eo(a * 3), x = clamp(x0, w / 2 + 30, W - w / 2 - 30);
    g.globalAlpha = clamp(a * 3); g.translate(x, y + dy); g.scale(s, s); pill(g, -w / 2, -px * 0.8, w, px * 1.6, 16, "dark", col, 4); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 0, 2); g.restore(); });
  // the game's pop text (line 188: "+3 colonists" floating up in cyan), and a big count in the middle
  const popText = (p, text, a, col = COL.o2, px = 70) => kit.draw((g) => { if (a <= 0 || a > 1.6) return; const [x, y0] = p.isVector3 ? toS(p) : p, y = y0 - eo(a / 1.2) * 90; g.save(); g.globalAlpha = a > 1.3 ? clamp((1.6 - a) / 0.3) : 1; kit.ink(g, text, clamp(x, 280, W - 280), y, px, col, -0.03, 1); g.restore(); });
  // the game's warning box (line 412-414): a pulsing red panel, ⚠ WARNING and the alerts
  const warnBox = (alerts, a, t, y = H * 0.6) => kit.draw((g) => { if (a <= 0) return; const s = 0.7 + 0.3 * back(clamp(a * 3)); g.save(); g.translate(W / 2, y); g.scale(s, s); const w = 920, h = 96 + alerts.length * 58;
    pill(g, -w / 2, -h / 2, w, h, 26, `rgb(${120 + Math.sin(t * 6) * 30},20,30)`, "#ff7a6a", 5); g.textAlign = "left"; g.textBaseline = "middle"; g.font = `400 46px ${GF}`; g.fillStyle = "#ffd0c8"; g.fillText("⚠ WARNING", -w / 2 + 36, -h / 2 + 50);
    g.font = "900 38px Nunito"; g.fillStyle = "#ffffff"; alerts.forEach((s2, i) => { const px = fit(g, s2, w - 72, 38, "900 PXpx Nunito"); g.fillText(s2, -w / 2 + 36, -h / 2 + 108 + i * 58); }); g.restore(); });
  // the game's research tree (line 432-444), the two nodes Nova buys: Better panels, then Dust wipers
  const research = (o) => kit.draw((g) => { const a = o.a; if (a <= 0) return; const s = 0.8 + 0.2 * back(clamp(a * 3)); g.save(); g.globalAlpha = clamp(a * 4); g.translate(W / 2, o.y ?? H * 0.47); g.scale(s, s);
    const w = 900, h = 640; pill(g, -w / 2, -h / 2, w, h, 34, "dark", COL.sci, 6); g.textAlign = "left"; g.textBaseline = "middle"; g.font = `400 58px ${GF}`; g.fillStyle = COL.sci; g.fillText("RESEARCH", -w / 2 + 44, -h / 2 + 62);
    g.font = "900 34px Nunito"; g.fillStyle = "#ffffff"; g.textAlign = "right"; g.fillText(`${Math.round(o.sci)} science`, w / 2 - 44, -h / 2 + 64);
    const N = [["Better panels", "Solar panels +30%", 15, o.d1], ["Dust wipers", "Storms hurt solar less", 30, o.d2]];
    g.strokeStyle = o.d1 ? COL.sci : "rgba(255,255,255,.25)"; g.lineWidth = 8; g.beginPath(); g.moveTo(0, -60); g.lineTo(0, 30); g.stroke();
    N.forEach(([n, d, c, done], i) => { const y = -170 + i * 250, nw = 760, nh = 170, can = !done; g.save(); pill(g, -nw / 2, y - nh / 2 + 25, nw, nh, 24, done ? "#2e6a44" : "#5a2a7a", done ? "#9aff9a" : COL.sci, 5);
      if (done && o.flash && o.flash[i] > 0) { g.globalAlpha = clamp(o.flash[i]); g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(-nw / 2, y - nh / 2 + 25, nw, nh, 24); g.fill(); g.globalAlpha = 1; }
      g.textAlign = "left"; g.font = "900 50px Nunito"; g.fillStyle = "#ffffff"; g.fillText(n, -nw / 2 + 36, y - 10); g.font = "800 34px Nunito"; g.fillStyle = "#f0e0f0"; g.fillText(d, -nw / 2 + 36, y + 42);
      g.textAlign = "right"; g.font = `400 40px ${GF}`; g.fillStyle = done ? "#9aff9a" : COL.sci; g.fillText(done ? "✓ DONE" : `${c} SCI`, nw / 2 - 30, y + 14); g.restore(); });
    g.restore(); });
  // the research button (line 404): RESEARCH (R) and how much science is saved
  const resBtn = (sci, a, x = W / 2, y = H * 0.6) => kit.draw((g) => { if (a <= 0) return; const s = 0.7 + 0.3 * back(clamp(a * 3)); g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = clamp(a * 4); const w = 560, h = 170;
    g.save(); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 30); const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, "#8a4aae"); gr.addColorStop(1, "#4a1a6a"); g.fillStyle = gr; g.fill(); g.lineWidth = 7; g.strokeStyle = "#ffc8f0"; g.stroke(); g.restore();
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = `400 54px ${GF}`; g.fillStyle = "#ffffff"; g.fillText("RESEARCH", 0, -28); g.font = "900 40px Nunito"; g.fillStyle = "#ffc8f0"; g.fillText(`${Math.floor(sci)} science saved`, 0, 40); g.restore(); });
  // the terraform meter (line 391): TERRAFORMED n% with a teal bar
  const terraMeter = (pct, a, y = 262) => kit.draw((g) => { if (a <= 0) return; g.save(); g.globalAlpha = clamp(a * 4); const w = 640, h = 96, x = W / 2 - w / 2; pill(g, x, y, w, h, 48, "dark", COL.terra, 5);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 40px ${HF}`; g.fillStyle = COL.terra; g.fillText(`TERRAFORMED ${Math.floor(pct)}%`, W / 2, y + 38);
    g.fillStyle = "rgba(255,255,255,.14)"; g.beginPath(); g.roundRect(x + 50, y + 66, w - 100, 12, 6); g.fill(); g.fillStyle = COL.terra; g.beginPath(); g.roundRect(x + 50, y + 66, Math.max(12, (w - 100) * pct / 100), 12, 6); g.fill(); g.restore(); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const redPulse = (t, k = 1) => kit.draw((g) => { const a = (0.16 + 0.12 * Math.sin(t * 8)) * k; if (a <= 0) return; g.save(); const gr = g.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.78); gr.addColorStop(0, "rgba(255,40,40,0)"); gr.addColorStop(1, `rgba(255,40,40,${a * 2})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); });
  const R0 = (o = {}) => ({ fx: { grain: 0, vignette: 0.16, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY ?? H * 0.82, exposure: o.exposure });

  // ------------------------------------------------------------------ poses and the world
  const P = (c, o) => c.pose({ expr: "smile", ...o });
  const KID = 0.8;   // Nova is ten: a head shorter than the grown-ups
  const N = (o) => P(nova, { scale: KID, ...o });
  const wave = (t, s = 1) => ({ armR: [2.6 + Math.sin(t * 9) * 0.25, -0.35 * s] });
  const cheer = (t, i = 0) => ({ armL: [2.7, 0.35], armR: [2.7, 0.35], jump: Math.abs(Math.sin(t * 6 + i)) * 0.25 });
  // the colony as it stood at a stage; extra pops: { index: k }
  const colony = (stage, pops = {}) => G.show(stage, (b) => (b.i in pops ? pops[b.i] : 1));
  const world = (o = {}) => { G.setWorld({ terra: o.terra || 0, storm: o.storm || 0, dim: o.dim || 0 }); };
  // a build: the building scales up with an overshoot, a ring of dust puffs (line 115: a burst and a puff)
  const buildK = (l) => (l <= 0 ? 0 : back(clamp(l / 0.45)));
  const buildPuff = (p, l, n = 16, R = 3.4) => { if (l < 0 || l > 1.2) return; const u = eo(l / 1.2); for (let i = 0; i < n; i++) { const a = i / n * TAU + hsh(i); G.puffs.add(V(p.x + Math.cos(a) * R * (0.5 + u), 0.5 + u * 1.2 + hsh(i, 2) * 0.6, p.z + Math.sin(a) * R * (0.5 + u))); } };
  // the rocket: comes down from the sky over 2.4 s (line 184), lands, its flame and a dust skirt
  const rocketAt = (p, k, flame = true, t = 0, o = {}) => { G.rocket.visible = true; const y = k < 1 ? lerp(o.y0 ?? 24, 0, 1 - Math.pow(1 - k, 2)) : 0; G.rocket.position.set(p.x, y, p.z); G.rocket.rotation.set(0, 0.4, 0);
    G.rocket.userData.flame.visible = flame; G.rocket.userData.flame.scale.set(1, 0.85 + Math.sin(t * 40) * 0.15, 1);
    if (flame && y < 14) { const u = 1 - y / 14; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, rr = 2.5 + u * 5 + hsh(i) * 2; G.puffs.add(V(p.x + Math.cos(a + t) * rr, 0.6 + hsh(i, 3) * 1.6 * u, p.z + Math.sin(a + t) * rr)); } } };
  const storm = (cam, t, k) => { G.blow(cam, t, k); };
  // the dust wall rolling in from the north: z (closer = smaller), scale
  const wallAt = (z, s = 1, x = 0) => { G.wall.visible = true; G.wall.position.set(x, 0, z); G.wall.scale.setScalar(s); };
  // the colonists who stand around the base: n of them at spots (people visible in the frame keep the base alive)
  const SPOTS = [V(-6.5, 0, 9.6), V(6.2, 0, 9.8), V(-11.8, 0, 3.2), V(11.6, 0, 3.6), V(-1.2, 0, -3.3), V(5.8, 0, -9.4), V(-6.2, 0, -9.6), V(13.8, 0, 9.6), V(-13.6, 0, 9.2), V(0.4, 0, 9.0)];
  const crowd = (n, t, o = {}) => { for (let i = 0; i < Math.min(n, crew.length); i++) { const p = SPOTS[i].clone(), w = o.walk ? Math.sin(t * 0.4 + i) : 0, pp = p.clone().add(V(w * 1.2, 0, 0)); P(crew[i], { pos: pp, face: o.face ?? (Math.sin(i * 2.3) * 0.8 + (o.walk ? (Math.cos(t * 0.4 + i) > 0 ? 1.2 : -1.2) : 0)), t: t + i, walk: o.walk ? 0.8 : 0, expr: o.expr || (i % 2 ? "smile" : "grin"), ...(o.pose ? o.pose(i) : {}) }); } };

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. A dust storm is swallowing the colony. And twelve people need air.
    //    (a wall of dust over the little base, Nova in front, the HUD flashing: 35% power, oxygen falling, 12 people)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wp = wordAt(sh, "h1", /^colony/i, 0.45) - 0.1, wt = wordAt(sh, "h1", /^twelve/i, 0.75) - 0.1;
      world({ storm: 0.5 + 0.12 * k, dim: sm(wp, wp + 0.6, lt) * 0.8 }); colony(3); G.tick(lt, { power: 0.35 }); G.focus(V(0, 0, 4), 34);
      wallAt(lerp(-150, -128, k), 0.55); storm(cam, lt, 0.8);
      N({ pos: V(0.6, 0, 15.6), face: 0.2 + (lt > wp ? -0.15 : 0), t: lt, expr: lt > wt ? "determined" : "worried", look: lt < wp ? [-0.4, -0.3] : [0.2, 0], turn: lt < wp ? -0.35 : 0, armL: [0.3, 0.15], armR: [0.3, 0.15] });
      P(mom, { pos: V(-2.8, 0, 13.4), face: 0.5, t: lt, expr: "worried", armR: [1.2, -0.1] });
      P(crew[0], { pos: V(3.8, 0, 12.8), face: -0.3, t: lt, expr: "worried" });
      crowd(0, lt);
      for (let i = 1; i < 10; i++) P(crew[i], { pos: SPOTS[i].clone().add(V(0, 0, -2)), face: 0.2, t: lt + i, expr: "worried" });
      aim(cam, V(lerp(1.6, 1.1, k), lerp(1.6, 1.7, k), lerp(22.6, 21.6, k)), V(0.2, lerp(6.4, 6.8, k), -12), 46); shake(cam, 0.035, lt);
      const o2 = lerp(31, 22, k);
      hud({ pw: 35, o2, food: 48, water: 52, pop: 12, beds: 15, warn: ["pw", ...(lt > wt - 0.6 ? ["o2"] : [])], hot: lt > wt ? "pop" : null, t: lt });
      banner("DUST STORM!", "Solar panels drop to 35%: save power", lt - 0.05, H * 0.305, COL.warn, wt - 0.12, 96);
      if (lt > wt) label([W / 2, H * 0.29], "12 PEOPLE. NO AIR.", (lt - wt) / 0.3, "#ffffff", 92);
      redPulse(lt, 0.6 * sm(wp, wp + 0.4, lt));
      return R0({ capY: H * 0.84, fx: { vignette: 0.3 } });
    },
    // 2. Forty days earlier. This is Space Colony.
    //    (whoosh back to a calm, sunny little base; the title and the game's tagline)
    intro(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wt = wordAt(sh, "s1", /^this/i, 0.3) - 0.1, wb = wt + 0.45;
      world({}); colony(0); G.tick(lt); G.focus(V(0, 0, 0), 30);
      N({ pos: V(1.4, 0, 9.8), face: 0.4, t: lt, ...wave(lt), expr: "grin" }); P(mom, { pos: V(-1.2, 0, 9.4), face: 0.2, t: lt, expr: "smile" }); P(crew[0], { pos: V(-5.6, 0, 9.0), face: 0.6, t: lt, expr: "smile", armR: [1.0, -0.1] });
      // a crane from high above the tiny base down toward the crew
      const u = ease(clamp(lt / (D * 0.9)));
      aim(cam, V(lerp(10, 4, u), lerp(38, 9, u), lerp(34, 26, u)), V(0, lerp(0, 1.8, u), lerp(-2, 2, u)), 42);
      if (lt < wt) { const a = clamp(lt / 0.2); flash(0.35 * (1 - clamp(lt / 0.22))); label([W / 2, H * 0.32], "40 DAYS EARLIER", a, "#ffffff", 104); }
      const tt = clamp((lt - wt) / 0.3); if (tt > 0) kit.draw((g) => { const s = 0.6 + 0.4 * back(tt); g.save(); g.translate(W / 2, H * 0.2); g.scale(s, s); g.rotate(-0.03); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        g.font = `400 150px ${GF}`; g.lineWidth = 34; g.strokeStyle = NAVY; g.strokeText("SPACE", 0, -80); g.strokeText("COLONY", 0, 70); g.fillStyle = COL.accent; g.fillText("SPACE", 0, -80); g.fillStyle = COL.o2; g.fillText("COLONY", 0, 70); g.restore(); });
      const tg = clamp((lt - wb) / 0.25); if (tg > 0) kit.draw((g) => { g.save(); g.globalAlpha = clamp(tg * 3); g.font = "900 40px Nunito"; const s = "Build a Mars base. Keep everyone breathing.", w = g.measureText(s).width + 64; pill(g, W / 2 - w / 2, H * 0.2 + 168, w, 74, 37, "dark", COL.accent, 5); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, W / 2, H * 0.2 + 207); g.restore(); });
      return R0({ capY: H * 0.84 });
    },
    // 3. One habitat, two solar panels, three colonists. Nova is the youngest. (line 49-51)
    start(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), w1 = wordAt(sh, "s2", /^one/i, 0.25) - 0.05, w2 = wordAt(sh, "s2", /^two/i, 0.42) - 0.05, w3 = wordAt(sh, "s2", /^three/i, 0.6) - 0.05, wn = wordAt(sh, "s2", /^nova/i, 0.78) - 0.1;
      world({}); colony(0); G.tick(lt); G.focus(V(0, 0, 3), 26);
      const young = lt > wn;
      N({ pos: V(0.9, 0, 11.4), face: young ? 0.05 : 0.15, t: lt, expr: young ? "grin" : "smile", ...(young ? wave(lt) : {}), jump: young && lt - wn < 0.3 ? Math.sin((lt - wn) / 0.3 * Math.PI) * 0.3 : 0 });
      P(mom, { pos: V(-1.5, 0, 10.6), face: 0.3, t: lt, expr: "smile", ...(young ? { armL: [0.9, 0.2], look: [0.6, 0.2], turn: 0.3 } : {}) });
      P(crew[0], { pos: V(3.4, 0, 10.3), face: -0.3, t: lt, expr: "smile", ...(young ? { look: [-0.6, 0.2], turn: -0.3 } : {}) });
      aim(cam, V(lerp(0.8, 0.5, k), lerp(4.4, 3.4, k), lerp(25.5, 22.5, k)), V(0.3, lerp(2.4, 2.2, k), 2), 44);
      hud({ pw: 100, o2: 60, food: 60, water: 60, pop: 3, beds: 5, t: lt, hot: lt > w3 && lt < wn ? "pop" : null });
      // one label at a time, each gone before the next
      const hab = G.blds[1].pos, sol = G.blds[4].pos;
      if (lt > w1 && lt < w2 - 0.05) label(hab.clone().add(V(0, 4.5, 0)), "1 HABITAT", (lt - w1) / 0.3, "#ffffff", 84);
      if (lt > w2 && lt < w3 - 0.05) label(sol.clone().add(V(0, 5.6, 0)), "2 SOLAR PANELS", (lt - w2) / 0.3, COL.water, 80);
      if (lt > w3 && lt < wn - 0.05) label([W / 2, H * 0.33], "3 COLONISTS", (lt - w3) / 0.3, COL.accent, 100);
      if (young) tag(nova.headTop(), "NOVA · AGE 10", (lt - wn) / 0.3, COL.accent, -70, 44);
      return R0({ capY: H * 0.84 });
    },
    // 4. People need oxygen, food and water. And power runs everything. (line 45 / 447; each one lit as it's named)
    needs(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wo = wordAt(sh, "s3", /^oxygen/i, 0.25) - 0.1, wf = wordAt(sh, "s3", /^food/i, 0.4) - 0.1, ww = wordAt(sh, "s3", /^water/i, 0.55) - 0.1, wpw = wordAt(sh, "s3", /^power/i, 0.75) - 0.1;
      world({}); colony(0); G.tick(lt); G.focus(V(0, 0, 0), 26);
      // a slow pan across the start base from above-front: the oxygen maker, the greenhouse, the ice drill, the panels
      aim(cam, V(lerp(5, -2, k), lerp(15, 14, k), lerp(25, 24, k)), V(lerp(1.5, -0.5, k), 0.8, lerp(0.6, -0.6, k)), 44);
      N({ pos: V(-0.2, 0, 9.6), face: 0.4, t: lt, expr: "smile", look: [0, -0.4] }); P(mom, { pos: V(-6.4, 0, 9.4), face: 0.3, t: lt, expr: "smile" }); P(crew[0], { pos: V(6.4, 0, 9.4), face: -0.4, t: lt, expr: "smile" });
      const cur = lt > wpw ? "pw" : lt > ww ? "water" : lt > wf ? "food" : lt > wo ? "o2" : null;
      hud({ pw: 100, o2: 60, food: 60, water: 60, pop: 3, beds: 5, t: lt, hot: cur });
      const B = G.blds, item = { o2: [B[5].pos, "OXYGEN", COL.o2, wo, wf], food: [B[2].pos, "FOOD", COL.food, wf, ww], water: [B[0].pos, "WATER", COL.water, ww, wpw], pw: [B[3].pos, "POWER RUNS EVERYTHING", COL.power, wpw, D + 1] };
      for (const [kk, [p, s, c, a, b]] of Object.entries(item)) if (lt > a && lt < b - 0.06) { const big = kk === "pw"; label(big ? [W / 2, H * 0.33] : p.clone().add(V(0, kk === "water" ? 7.5 : 5.2, 0)), s, (lt - a) / 0.3, c, big ? 80 : 96); }
      return R0({ capY: H * 0.84 });
    },
    // 5. So Nova builds. Greenhouses for food. Habitats for beds. (line 18-19: a greenhouse +5 food, a habitat +5 beds)
    build(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wg = wordAt(sh, "s4", /^greenhouses/i, 0.35) - 0.1, wh = wordAt(sh, "s4", /^habitats/i, 0.7) - 0.1;
      world({}); colony(1, { 6: buildK(lt - wg), 7: buildK(lt - wh) }); G.tick(lt); G.focus(V(-6, 0, 3), 26);
      const gp = G.blds[6].pos, hp = G.blds[7].pos; buildPuff(gp, lt - wg); buildPuff(hp, lt - wh); G.puffs.done();
      const pt = lt > wh - 0.2 ? hp : gp, fz = yawTo(V(-3.2, 0, 11.6), pt);
      N({ pos: V(-3.2, 0, 11.6), face: fz + 0.5, t: lt, expr: lt > wg ? "grin" : "determined", armR: lt > wg - 0.3 ? [1.6, -0.2] : [0.3, 0.1], armL: [0.3, 0.1] });
      P(mom, { pos: V(1.6, 0, 11.2), face: -0.6, t: lt, expr: lt > wh ? "wow" : "smile" });
      aim(cam, V(lerp(-1.2, -2.4, k), lerp(6.5, 6.0, k), lerp(26.5, 25.5, k)), V(-6.2, 2.0, 3.0), 44);
      hud({ pw: 100, o2: 60, food: lt > wg ? 60 + clamp(lt - wg) * 6 : 60, water: 60, pop: 3, beds: lt > wh ? 10 : 5, t: lt, hot: lt > wh ? "pop" : lt > wg ? "food" : null });
      if (lt > wg && lt < wh - 0.06) label(gp.clone().add(V(0, 5.4, 0)), "+5 FOOD", (lt - wg - 0.15) / 0.3, COL.food, 96);
      if (lt > wh) label(hp.clone().add(V(0, 5.6, 0)), "+5 BEDS", (lt - wh - 0.15) / 0.3, "#ffffff", 96);
      return R0({ capY: H * 0.84 });
    },
    // 6. Free beds bring rockets full of new neighbors. Ten colonists! (line 182-188)
    rocket(lt, sh) {
      const cam = use(G), D = sh.dur, wt = wordAt(sh, "s5", /^ten/i, 0.8) - 0.12, land = Math.min(2.4, wt - 0.6), kr = clamp(lt / land);
      world({}); colony(2); G.tick(lt); G.focus(V(14, 0, 3), 30);
      const L = LAND.clone(); rocketAt(L, kr, lt < land + 0.05, lt);
      // the new colonists step down and walk toward the base (line 186: walkers from the rocket)
      const out = lt - land - 0.1;
      for (let i = 0; i < 5; i++) { const c = crew[i + 1], u = clamp((out - i * 0.18) / 1.8); if (out - i * 0.18 < 0) continue; const p0 = L.clone().add(V(-0.6, 0, 2.0)), p1 = V(19.5 - i * 1.4, 0, 9.0 + (i % 2) * 1.8), p = p0.clone().lerp(p1, eo(u));
        P(c, { pos: p, face: u < 1 ? yawTo(p0, p1) : 0.4, t: lt + i, walk: u < 1 ? 1 : 0, expr: "grin", ...(u >= 1 ? wave(lt + i) : {}) }); }
      N({ pos: V(9.8, 0, 21.4), face: 0.45, t: lt, expr: lt > wt ? "joy" : "wow", look: lt < land ? [0.5, 0.7] : [0.3, 0.2], ...(lt < land ? { armR: [2.7, -0.7], armL: [0.3, 0.1] } : lt > wt ? cheer(lt) : wave(lt)) });
      P(mom, { pos: V(12.2, 0, 18.6), face: 0.25, t: lt, expr: lt < land ? "wow" : "smile", look: lt < land ? [0.6, 0.6] : [0, 0], ...(lt > land + 0.4 ? wave(lt + 1) : {}) });
      const kc = ease(clamp(lt / D));
      aim(cam, V(lerp(9.6, 9.2, kc), lerp(1.5, 1.8, kc), lerp(31, 30, kc)), V(lerp(16.4, 15.4, kc), lerp(6.5, 3.4, eo(clamp(lt / (land + 0.6)))), 2.4), 46);
      G.puffs.done();
      const pop = lt < land ? 5 : lt < land + 0.6 ? 5 : lt < wt ? 8 : 10;   // two rockets' worth: +3, then +2
      hud({ pw: 100, o2: 64, food: 72, water: 58, pop, beds: 15, t: lt, hot: lt > land ? "pop" : null });
      if (lt < wt - 0.06) popText(L.clone().add(V(0, 11, 0)), "+3 colonists", Math.min(1.25, lt - land - 0.1));
      if (lt > wt) banner("10 colonists!", "Mars is starting to feel like home", lt - wt, H * 0.3, COL.o2, D - wt + 0.4, 88);
      return R0({ capY: H * 0.84 });
    },
    // 7. She builds a research lab, and quietly saves her science. (line 21: the lab, +2 science; line 404's button)
    lab(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wb = wordAt(sh, "s6", /^builds/i, 0.15) - 0.15, wq = wordAt(sh, "s6", /^quietly/i, 0.55) - 0.1;
      world({}); colony(3, { 11: buildK(lt - wb) }); G.tick(lt); G.focus(V(9, 0, 6), 22);
      const lp = G.blds[11].pos; buildPuff(lp, lt - wb); G.puffs.done();
      N({ pos: lp.clone().add(V(-2.6, 0, 5.4)), face: lt > wq ? 0.15 : 0.8, t: lt, expr: lt > wq ? "smug" : "grin", ...(lt > wq ? { armR: [1.9, -0.6], nod: -0.05, tilt: 0.12 } : { armR: [1.4, -0.3] }) });
      for (let i = 1; i < 4; i++) { const x = -1 - i * 3.2 + Math.sin(lt * 0.5 + i) * 1.2; P(crew[i], { pos: V(x, 0, 9.4 + (i % 2) * 1.2), face: Math.cos(lt * 0.5 + i) > 0 ? 1.4 : -1.4, t: lt + i, walk: 0.8 }); }
      aim(cam, V(lerp(4.8, 5.6, k), lerp(2.6, 2.5, k), lerp(21.5, 20.2, k)), lp.clone().add(V(-1.8, 2.1, 1.6)), 44);
      hud({ pw: 100, o2: 72, food: 80, water: 60, pop: lt > wq ? 12 : 10, beds: 15, t: lt });
      const sci = lt > wq ? lerp(12, 45, clamp((lt - wq) / (D - wq - 0.3))) : 0;
      if (lt > wb + 0.3 && lt < wq - 0.06) label(lp.clone().add(V(0, 5.6, 0)), "RESEARCH LAB", (lt - wb - 0.3) / 0.3, COL.sci, 88);
      if (lt > wq) resBtn(sci, (lt - wq) / 0.3, W / 2, H * 0.31);
      return R0({ capY: H * 0.84 });
    },
    // 8. Then... dust storm! Solar power drops to thirty-five percent. (line 214; the panels go dull under the dust)
    storm(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), ws = wordAt(sh, "s7", /^dust/i, 0.25) - 0.15, wd = wordAt(sh, "s7", /^drop/i, 0.6) - 0.1;
      const st = sm(ws - 0.3, ws + 1.2, lt); world({ storm: 0.62 * st, dim: sm(wd, wd + 0.8, lt) * 0.7 }); colony(3); G.tick(lt, { power: lerp(1, 0.35, sm(wd, wd + 0.8, lt)) }); G.focus(V(0, 0, 0), 34);
      wallAt(lerp(-260, -110, eo(clamp((lt + 0.4) / (ws + 1.6)))), 0.75); storm(cam, lt, st);
      if (lt < wd) { // wide: the wall comes over the mesas toward the little base; everyone turns to look
        aim(cam, V(lerp(-2.0, -1.6, k), lerp(1.8, 1.9, k), lerp(30.6, 30.0, k)), V(0, lerp(7, 7.6, k), -20), 46);
        crowd(6, lt, { face: Math.PI, expr: "shock" }); N({ pos: V(-1.0, 0, 24.6), face: 0.25, t: lt, expr: "shock", look: [0, 0.6], armL: [1.4, 0.5], armR: [1.4, 0.5] });
        P(mom, { pos: V(1.8, 0, 18.4), face: Math.PI + 0.5, t: lt, expr: "shock" });
      } else { // close: the panels go dull as the dust lands on them
        const sp = G.blds[10].pos; G.blds[11].g.visible = false;   // (the lab, in front of this panel, steps out of this close-up)
        aim(cam, sp.clone().add(V(lerp(0.8, 0.5, k), 3.5, lerp(13.6, 13.0, k))), sp.clone().add(V(0.5, 2.0, 0.8)), 46);
        N({ pos: sp.clone().add(V(1.5, 0, 5.2)), face: -0.1, t: lt, expr: "worried", look: [-0.5, 0.4], armL: [1.1, 0.4] });
      }
      hud({ pw: lt < wd ? 100 : lerp(100, 35, sm(wd, wd + 0.7, lt)), o2: 74, food: 80, water: 60, pop: 12, beds: 15, t: lt, warn: lt > wd + 0.4 ? ["pw"] : [] });
      if (lt > ws) banner("DUST STORM!", "Solar panels drop to 35%: save power", lt - ws, lt > wd ? H * 0.205 : H * 0.3, COL.warn, D - ws + 0.3, 96);
      return R0({ capY: H * 0.84, fx: { vignette: 0.25 } });
    },
    // 9. Power is short. Oxygen slows down. The air is running out! (line 76-81 and 192-194; line 412's alerts)
    crisis(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wo = wordAt(sh, "s8", /^oxygen/i, 0.35) - 0.1, wa = wordAt(sh, "s8", /^air/i, 0.72) - 0.15;
      world({ storm: 0.66, dim: 0.75 }); colony(3); G.tick(lt, { power: 0.25 }); G.focus(V(0, 0, 6), 24); storm(cam, lt, 1);
      const op = G.blds[5].pos;
      // the colonists huddle by the oxygen maker, its fan barely turning; Nova looks from it to the sky
      N({ pos: op.clone().add(V(-1.0, 0, 5.4)), face: lt > wa ? 0.1 : 2.6, turn: lt > wa ? 0 : 0.3, t: lt, expr: lt > wa ? "determined" : "worried", look: lt > wa ? [0, 0] : [0.3, -0.3] });
      P(mom, { pos: op.clone().add(V(-3.6, 0, 4.4)), face: 0.6, t: lt, expr: "worried", armL: [1.3, 0.5] });
      P(crew[0], { pos: op.clone().add(V(2.2, 0, 4.6)), face: -0.5, t: lt, expr: "worried", armL: [1.3, 0.5], armR: [1.3, 0.5] });
      P(crew[1], { pos: op.clone().add(V(-6.0, 0, 2.6)), face: 0.9, t: lt, expr: "sad" }); P(crew[3], { pos: op.clone().add(V(4.6, 0, 2.2)), face: -0.8, t: lt, expr: "worried" });
      aim(cam, op.clone().add(V(lerp(-0.6, -1.2, k), lerp(3.6, 3.2, k), lerp(15.5, 14.2, k))), op.clone().add(V(-0.8, 2.2, 1.2)), 46); shake(cam, 0.02, lt);
      const o2 = lerp(46, 24, k);
      hud({ pw: 35, o2, food: 76, water: 58, pop: 12, beds: 15, t: lt, warn: ["pw", ...(lt > wo ? ["o2"] : [])] });
      if (lt < wo) label(op.clone().add(V(0, 6.0, 0)), "POWER SHORT", lt / 0.3, "#ff7a6a", 96);
      if (lt > wo + 0.05 && lt < wa - 0.06) label(op.clone().add(V(-0.9, 5.6, 0)), "OXYGEN: HALF SPEED", (lt - wo - 0.05) / 0.3, COL.o2, 76);
      if (lt > wa) warnBox(["Oxygen running out! Build oxygen makers", "Power short (35%): build solar or a reactor"], (lt - wa) / 0.3, lt, H * 0.31);
      redPulse(lt, 0.8);
      return R0({ capY: H * 0.84, fx: { vignette: 0.3 } });
    },
    // 10. Nova spends her science. Better panels, then... dust wipers! (line 27-28 and 118)
    fix(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wb = wordAt(sh, "s9", /^better/i, 0.45) - 0.05, wd = wordAt(sh, "s9", /^dust/i, 0.8) - 0.12;
      world({ storm: 0.66, dim: 0.7 }); colony(3); G.tick(lt, { power: 0.3 }); G.focus(V(9, 0, 6), 22);
      if (lt < wd) { // at the lab in the storm: the research tree over her
        const lp = G.blds[11].pos; storm(cam, lt, 0.8);
        N({ pos: lp.clone().add(V(-1.4, 0, 3.6)), face: 0.2, t: lt, expr: "determined", armR: [1.5, -0.2], armL: [1.5, 0.2], look: [0, 0.4] });
        aim(cam, lp.clone().add(V(-0.4, 1.8, 9.4)), lp.clone().add(V(-1.3, 2.3, 3.2)), 42);
        const d1 = lt > wb + 0.2, sci = lt < wb + 0.2 ? 45 : 30;
        research({ a: lt / 0.25, sci, d1, d2: false, y: H * 0.36, flash: [1 - (lt - wb - 0.2) / 0.3, 0] });
        hud({ pw: 35, o2: 22, food: 74, water: 56, pop: 12, beds: 15, t: lt, warn: ["pw", "o2"] });
        return R0({ capY: H * 0.84, fx: { vignette: 0.25 } });
      }
      // the wipers: close on a panel, the yellow arm sweeps the dust off in two strokes
      const l = lt - wd, sp = G.blds[10], u = clamp(l / 1.0), ang = Math.sin(u * Math.PI * 2 - Math.PI / 2) * 1.0 - 0.0;
      G.wipe(sp, clamp(u * 1.15), ang, true, 0.66); G.blds.filter((b) => b.k === "solar" && b !== sp).forEach((b) => G.wipe(b, clamp(u * 1.15), ang, true, 0.66)); storm(cam, lt, 0.35);
      G.blds[11].g.visible = false;
      aim(cam, sp.pos.clone().add(V(0.5, 3.5, 13.0)), sp.pos.clone().add(V(0.5, 2.0, 0.8)), 46);
      N({ pos: sp.pos.clone().add(V(1.5, 0, 5.2)), face: -0.1, look: [-0.4, 0.4], t: lt, expr: u > 0.5 ? "joy" : "grin", ...(u > 0.5 ? cheer(lt) : {}) });
      hud({ pw: 35 + u * 30, o2: 22, food: 74, water: 56, pop: 12, beds: 15, t: lt, warn: u > 0.8 ? ["o2"] : ["pw", "o2"] });
      banner("Researched: Dust wipers", "Storms hurt solar less", l, H * 0.205, COL.sci, D - wd + 0.3, 72);
      return R0({ capY: H * 0.84, fx: { vignette: 0.2 } });
    },
    // 11. Solar climbs back to sixty-five. The air flows! (line 214's "Dust wipers keep solar at 65%")
    recover(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wa = wordAt(sh, "s10", /^air/i, 0.6) - 0.15;
      const pw = lerp(42, 65, sm(0, 1.2, lt)); world({ storm: 0.6, dim: lerp(0.6, 0.1, sm(0, 1.2, lt)) }); colony(3); G.tick(lt, { power: 0.65 }); G.focus(V(0, 0, 2), 30); storm(cam, lt, 0.7);
      G.blds.filter((b) => b.k === "solar").forEach((b) => G.wipe(b, 1, Math.sin(lt * 3) * 1.0, true, 0.6));
      aim(cam, V(lerp(-9, -6, k), lerp(7.5, 6.5, k), lerp(27, 25, k)), V(1.0, 2.4, 1.0), 44);
      N({ pos: V(-1.6, 0, 12.2), face: 0.35, t: lt, expr: "joy", ...cheer(lt) }); P(mom, { pos: V(-4.6, 0, 11.4), face: 0.6, t: lt, expr: "grin", armL: [2.5, 0.4] });
      crowd(6, lt, { expr: "grin", face: 0.4 });
      hud({ pw, o2: lerp(22, 34, sm(wa, D, lt)), food: 74, water: 56, pop: 12, beds: 15, t: lt, hot: lt > wa ? "o2" : "pw" });
      if (lt < wa - 0.05) label([W / 2, H * 0.31], "SOLAR 65%", lt / 0.3, COL.power, 120);
      if (lt > wa) label([W / 2, H * 0.31], "AIR: FLOWING", (lt - wa) / 0.3, COL.o2, 110);
      return R0({ capY: H * 0.84 });
    },
    // 12. The storm passes. Nobody had to leave. (line 227: "The storm has passed", line 38/209: the mission)
    passed(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wn = wordAt(sh, "s11", /^nobody/i, 0.5) - 0.1;
      const st = 0.55 * (1 - sm(0, 1.5, lt)); world({ storm: st }); colony(3); G.tick(lt); G.focus(V(0, 0, 4), 30); storm(cam, lt, st * 1.5);
      if (st > 0.01) wallAt(lerp(-110, -150, k), 1.0, lerp(0, 380, eo(clamp(lt / 1.5))));
      N({ pos: V(0.2, 0, 12.4), face: 0.1, t: lt, expr: "joy", ...cheer(lt) }); P(mom, { pos: V(-2.6, 0, 11.6), face: 0.4, t: lt, expr: "laugh", ...cheer(lt, 1) });
      crowd(10, lt, { expr: "laugh", face: 0.2, pose: (i) => (i % 3 === 0 ? cheer(lt, i) : wave(lt + i)) });
      aim(cam, V(lerp(1.5, 0.8, k), lerp(4.2, 5.2, k), lerp(24.5, 27.5, k)), V(0.2, lerp(2.8, 3.4, k), 2), 46);
      hud({ pw: 100, o2: 46, food: 74, water: 56, pop: 12, beds: 15, t: lt, hot: lt > wn ? "pop" : null });
      if (lt < wn - 0.06) banner("The storm has passed", "Storms survived: 1", lt - 0.05, H * 0.3, COL.ok, wn - 0.06, 80);
      if (lt > wn) banner("Mission complete!", "Survive a dust storm: +80 metal, +10 science", lt - wn, H * 0.3, COL.ok, D - wn + 0.5, 80);
      return R0({ capY: H * 0.84 });
    },
    // 13. The colony grows. Twenty-five. Sixty. One hundred colonists! (missions lines 40-43; line 187's 100)
    grow(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), w25 = wordAt(sh, "s12", /^twenty/i, 0.45) - 0.1, w60 = wordAt(sh, "s12", /^sixty/i, 0.62) - 0.1, w100 = wordAt(sh, "s12", /^hundred/i, 0.82) - 0.35;
      world({}); G.tick(lt); G.focus(V(0, 0, -4), 48);
      // the time-lapse: each new building pops up in turn (stage 4), a rocket lands on the spaceport
      const list = G.blds.filter((b) => b.stage === 4), pops = {}; list.forEach((b, j) => { const tb = 0.2 + j * (w100 - 0.4) / list.length; pops[b.i] = buildK(lt - tb); buildPuff(b.pos, lt - tb, 10, 2.8); }); colony(4, pops);
      const port = G.blds.find((b) => b.k === "port"); if (pops[port.i] >= 1) rocketAt(port.pos.clone().add(V(0, 0.4, 0)), clamp((lt - (w60 - 1.2)) / 1.4), lt < w60 + 0.2, lt);
      G.puffs.done();
      crowd(10, lt, { walk: true }); N({ pos: V(1.0, 0, 13.6), face: 0.1, t: lt, expr: "joy", ...(lt > w100 ? cheer(lt) : wave(lt)) }); P(mom, { pos: V(-1.8, 0, 13.0), face: 0.3, t: lt, expr: "grin" });
      aim(cam, V(lerp(4, -2, k), lerp(9, 40, k), lerp(30, 60, k)), V(0, lerp(2.5, 0, k), lerp(4, -4, k)), 44);
      const pop = lt < w25 ? lerp(12, 25, clamp(lt / w25)) : lt < w60 - 0.06 ? 25 : lt < w100 - 0.06 ? lerp(25, 60, clamp((lt - w60 + 0.06) / 0.2)) : lerp(60, 100, clamp((lt - w100 + 0.06) / 0.2));  // each number holds while its label is up
      hud({ pw: 100, o2: 120, food: 130, water: 110, pop, beds: Math.max(15, Math.ceil(pop / 5) * 5 + 5), t: lt, hot: "pop" });
      if (lt > w25 && lt < w60 - 0.06) label([W / 2, H * 0.33], "25", (lt - w25) / 0.25, "#ffffff", 190);
      if (lt > w60 && lt < w100 - 0.06) label([W / 2, H * 0.33], "60", (lt - w60) / 0.25, "#ffffff", 190);
      if (lt > w100) banner("100 colonists!", "Mars is starting to feel like home", lt - w100, H * 0.31, COL.o2, D - w100 + 0.5, 96);
      return R0({ capY: H * 0.84 });
    },
    // 14. Then terraformers turn the red dust green. (line 23, 200-202, 339)
    terra(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wb = wordAt(sh, "s13", /^terraformers/i, 0.3) - 0.2, wg = wordAt(sh, "s13", /^red/i, 0.6) - 0.1;
      const tf = sm(wg - 0.4, D + 0.6, lt); world({ terra: tf * 0.75 }); G.tick(lt); G.focus(V(0, 0, -8), 46);
      const tl3 = G.blds.filter((b) => b.k === "terra"), pops = {}; tl3.forEach((b, j) => { pops[b.i] = buildK(lt - wb - j * 0.25); buildPuff(b.pos, lt - wb - j * 0.25, 14, 3.4); }); colony(5, pops); G.puffs.done();
      // low over the ground by Nova's boots: the dust greens, tufts sprout; the towers rise behind the base
      N({ pos: V(0.3, 0, 19.0), face: 0.1, t: lt, expr: lt > wg ? "wow" : "determined", look: lt > wg ? [0, 0.5] : [0, -0.2], armR: lt > wb && lt < wg ? [2.0, -0.4] : [0.3, 0.1] });
      P(mom, { pos: V(-2.4, 0, 16.6), face: 0.3, t: lt, expr: lt > wg ? "wow" : "smile" });
      aim(cam, V(lerp(0.4, 1.0, k), lerp(2.0, 2.3, k), lerp(25.6, 25.0, k)), V(0.2, lerp(3.6, 4.0, k), -10), 46);
      hud({ pw: 100, o2: 150, food: 160, water: 140, pop: 100, beds: 110, t: lt });
      terraMeter(tf * 99, (lt - wb) / 0.3, 262);
      if (lt > wb + 0.1 && lt < wg - 0.06) label(tl3[1].pos.clone().add(V(0, 17, 0)), "TERRAFORMERS", (lt - wb - 0.1) / 0.3, COL.terra, 92);
      return R0({ capY: H * 0.84 });
    },
    // 15. Mars is alive. The air is breathable. (line 202: "Mars 100% terraformed" / "MARS IS ALIVE! The air is breathable")
    //     The big reveal: a crane up over the grown green colony under a blue sky; helmets come off.
    reveal(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wb = wordAt(sh, "s14", /^breathable/i, 0.7) - 0.25;
      world({ terra: 1 }); colony(5); G.tick(lt); G.focus(V(0, 0, 0), 60);
      const off = clamp((lt - wb) / 0.6);
      N({ pos: V(0.4, 0, 13.8), face: 0.05, t: lt, expr: off > 0.6 ? "joy" : "wow", lift: off, armL: off > 0 && off < 1 ? [2.6, 0.3] : [2.6, 0.4], armR: off > 0 && off < 1 ? [2.6, 0.3] : [2.6, 0.4], jump: off >= 1 ? Math.abs(Math.sin(lt * 5)) * 0.2 : 0 });
      P(mom, { pos: V(-2.4, 0, 13.0), face: 0.3, t: lt, expr: off > 0.6 ? "laugh" : "wow", lift: clamp(off - 0.15), ...cheer(lt, 2) });
      crowd(10, lt, { expr: "laugh", pose: (i) => ({ lift: clamp(off - 0.1 * (i % 4)), ...(i % 2 ? cheer(lt, i) : wave(lt + i)) }) });
      aim(cam, V(lerp(1.0, 6, k), lerp(2.2, 26, k), lerp(20, 52, k)), V(lerp(0.4, 0, k), lerp(3.0, 1, k), lerp(8, -8, k)), lerp(46, 48, k));
      banner("Mars 100% terraformed", "MARS IS ALIVE! The air is breathable", lt - 0.1, H * 0.25, COL.terra, D + 1, 82);
      if (off > 0) kit.sparkle(nova.headTop(), lt, clamp(off * 2) * (1 - k), 120);
      return R0({ capY: H * 0.84 });
    },
    // 16. And the first true Martian? Nova's baby brother. (line 222: "A baby was born on Mars!" / "The first true Martian: +1 colonist")
    end(lt, sh) {
      const cam = use(G), D = sh.dur + HOLD, wn = wordAt(sh, "s15", /^nova/i, 0.6) - 0.1;
      world({ terra: 1 }); colony(5); G.tick(lt); G.focus(V(-3, 0, 12), 20);
      // in front of a dome park, no helmets: Mom holds the baby, Nova leans in, grinning
      const mp = V(-0.8, 0, 15.6), mf = 0.3; P(mom, { pos: mp, face: mf, t: lt, helmet: false, expr: "smile", look: [0.5, -0.3], armL: [1.25, -0.55], armR: [1.25, -0.55] });
      const hc = mom.handW(0).add(mom.handW(1)).multiplyScalar(0.5); baby.group.visible = true; baby.group.position.copy(hc).add(V(Math.sin(mf) * 0.12, 0.06, Math.cos(mf) * 0.12)); baby.group.rotation.set(0.25, mf, -1.25); baby.group.scale.setScalar(0.9); baby.face(lt > wn + 0.3 ? "giggle" : "smile");
      N({ pos: V(0.75, 0, 16.0), face: -0.5, t: lt, helmet: false, expr: lt > wn ? "joy" : "grin", lean: 0.12, armR: lt > wn ? [1.4, -0.2] : [0.3, 0.1], look: [-0.3, -0.1] });
      crowd(4, lt, { walk: true });
      aim(cam, V(lerp(0.3, 0.1, ease(clamp(lt / D))), 2.4, lerp(23.8, 23.0, ease(clamp(lt / D)))), V(0, 2.05, 15.2), 42);
      hud({ pw: 100, o2: 180, food: 170, water: 160, pop: lt > wn ? 101 : 100, beds: 110, t: lt, hot: lt > wn ? "pop" : null });
      banner("A baby was born on Mars!", "The first true Martian: +1 colonist", lt - 0.15, H * 0.29, "#ffd8ec", D + 1, 70);
      if (lt > wn + 0.2) kit.heart(baby.group.position.clone().add(V(0, 0.9, 0)), lt, 0.9);
      return R0({ capY: H * 0.84 });
    },
  };
  const HOLD = 0.85;   // the end shot holds into the end card's lead, so the last caption is read before the card

  // the retro touch: faint 2 px scanlines under every label and caption (drawn first, so text stays sharp on top)
  let scanPat = null; const scan = () => kit.draw((g) => { if (!scanPat) { const c = document.createElement("canvas"); c.width = 4; c.height = 4; const q = c.getContext("2d"); q.fillStyle = "rgba(20,0,10,0.07)"; q.fillRect(0, 2, 4, 2); scanPat = g.createPattern(c, "repeat"); }
    g.save(); g.fillStyle = scanPat; g.fillRect(0, 0, W, H); g.restore(); });
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { scan(); cast.forEach((c) => (c.group.visible = false)); baby.group.visible = false; G.reset(); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { cta: { at: (a, b, wt) => ({ freeText: "BUILD A HOME ON MARS", chips: [["SPACE COLONY", COL.accent]], tFree: a.t + 0.05, genres: [wt(a, /^space/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => {
    if (sh.id === "cta" && lt < HOLD) { const e = tl.shots.find((x) => x.id === "end"); const r = r0(e, e.dur + lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; }
    const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = () => 0;
  return route;
}
