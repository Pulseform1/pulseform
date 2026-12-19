// PET LAB. Merge Monsters (public/games/merge-monsters.html) as a low-poly backyard story: how one kid got a monster as
// bright as the sun. Cold open on the finished Solarfang, towering over the board, his friends asking "HOW?!". Then back
// to the start: two tiny Embys (the game's real start, freshState line 781). Drag one onto the other: Emberpup. Monsters
// make coins, coins buy eggs, eggs hatch babies; Cinderhound, Blazewolf. But lots of eggs hatch Drips, and he ignores them,
// until the board is full ("Your board is full! Merge or sell monsters to make room.", line 1493). The chat says sell. He
// merges the drips instead: every merge frees a space. One more egg... an Emby! And the chain goes off: Emby, Emberpup,
// Cinderhound, Blazewolf, SOLARFANG, fully grown. The twist: fully grown monsters can still get stars, up to five
// (MAX_STARS, line 541; "Merge two to add a star!", line 2003), so a five-star one is 512 Embys. He'll need a bigger backyard.
// The world: sets/petyard.js. The monsters and eggs: monsters.js. The low-poly players: lowpoly.js (toolkit: lp.js).
import * as THREE from "three";
import { createPetYard, cellPos, popK, CELL } from "../../sets/petyard.js";
import { makeLowpoly as makeBlocky } from "./lowpoly.js";
import { makeMon, makeEgg, NAMES, LORE, PAL } from "./monsters.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { lowPoly } from "./lp.js";
import { V, clamp, lerp, ease, aim, hand, shake } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 2.2; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const FONT = "'Luckiest Guy', sans-serif", INK = "#1d1b1f";

// the cast (usernames are this film's own)
const HERO = { name: "Ollie_Oops", shirt: "#3ec5ff", pants: "#2f3f8a", shoes: "#ff4d4d", hair: "short", hairC: "#5a3420", hat: "cap", hatC: "#ff8a2a", decal: "star", decC: "#ffd23f", skin: "#ffd2a0" };
const PALS = [
  { name: "Wavy_Wren", shirt: "#a05aff", pants: "#2a3a5a", shoes: "#ffffff", hair: "pony", hairC: "#c8682a", phones: true, hatC: "#ff4d8d", decal: "stripes", decC: "#ffffff", skin: "#f0c090" },
  { name: "BoltBix", shirt: "#2fd06a", pants: "#3a3a4a", shoes: "#2a2a34", hat: "cap", hatC: "#3e7bff", hair: "short", hairC: "#1a1a2a", decal: "num", num: 7, decC: "#ffffff", skin: "#8a5a3a" },
];
const ELC = { pup: ["#ff6a3d", "#ffc07a", "#ffffff"], fish: ["#3ea8ff", "#b8e4ff", "#ffffff"] };

export async function makeShots(renderer, tl) {
  const G = createPetYard();
  // ---- the monsters: a pool per family and stage (enough for the busiest board), eggs, the players
  const POOL = { pup1: 3, pup2: 4, pup3: 2, pup4: 2, pup5: 1, fish1: 11, fish2: 5, fish3: 2, fish4: 1 }, pools = {};
  for (const [k, n] of Object.entries(POOL)) { const f = k.slice(0, -1), s = +k.slice(-1); pools[k] = Array.from({ length: n }, () => { const m = makeMon(f, s); G.scene.add(m.group); m.group.visible = false; return m; }); }
  const eggs = Array.from({ length: 11 }, () => { const e = makeEgg(); G.scene.add(e.group); e.group.visible = false; return e; });
  const hero = makeBlocky(HERO), pals = PALS.map((s) => makeBlocky(s));
  const cast = [hero, ...pals]; cast.forEach((c) => { G.scene.add(c.group); c.group.visible = false; });
  const allMons = Object.values(pools).flat();
  lowPoly(G);
  // a soft neutral fill from the camera, so faces never sit in shadow (moved with the camera every frame)
  const fill = new THREE.DirectionalLight(0xfff8f0, 0.35); G.scene.add(fill, fill.target); const _fd = new THREE.Vector3();
  const kit = makeKit(tl, { G }), { use, wordAt } = kit;

  // ------------------------------------------------------------------ the board: a start layout plus timed events
  // events: { k: "merge", a, b, t, d } (a flies onto b, the twins become the next stage at t + d), { k: "egg", i, t }
  // (an egg drops into cell i), { k: "hatch", i, t, f, s } (the egg becomes a monster)
  const egg = (i, t, f = "fish", s = 1, d = 0.75) => [{ k: "egg", i, t }, { k: "hatch", i, t: t + d, f, s }];   // bought eggs auto-hatch (line 1497: auto 0.45 s)
  function boardAt(b0, evs, lt) {
    const B = {}; for (const [k, v] of Object.entries(b0)) B[k] = { ...v, born: -9 };
    const fly = [], fx = [];
    const list = evs.flat().map((e) => ({ ...e, c: e.k === "merge" ? e.t + (e.d ?? 0.42) : e.t })).sort((x, y) => x.c - y.c);
    for (const e of list) {
      if (lt < e.t) continue;
      if (e.k === "merge") {
        if (!B[e.a] || !B[e.b]) continue;
        if (lt < e.c) { fly.push({ it: B[e.a], a: e.a, b: e.b, k: (lt - e.t) / (e.c - e.t), big: e.big }); B[e.a] = { ...B[e.a], hidden: true }; continue; }
        const it = B[e.b]; B[e.b] = { f: it.f, s: it.s + 1, born: e.c, big: e.big }; delete B[e.a]; fx.push({ k: "merge", i: e.b, from: e.a, age: lt - e.c, f: it.f, s: it.s + 1 });
      } else if (e.k === "egg") B[e.i] = { f: "egg", born: e.t };
      else if (e.k === "hatch") { B[e.i] = { f: e.f, s: e.s, born: e.t }; fx.push({ k: "hatch", i: e.i, age: lt - e.t, f: e.f, s: e.s }); }
    }
    return { B, fly, fx };
  }
  const toS = (p) => kit.toScreen(p);
  const face2 = (p, cam) => Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
  // draw the board: o.expr(i, it) a monster's face, o.big(i) extra scale (the hero Solarfang), o.names (pop-up names on merges)
  function drawBoard(st, lt, cam, o = {}) {
    const use = {}; let ei = 0;
    const get = (f, s) => { const k = f + s, i = use[k] = (use[k] || 0); use[k]++; const p = pools[k]; return p && p[i]; };
    for (const [ks, it] of Object.entries(st.B)) { const i = +ks; if (it.hidden || (o.skip && o.skip(i))) continue; const p = cellPos(i), age = lt - it.born;
      if (it.f === "egg") { const e = eggs[ei++]; if (!e) continue; const fall = clamp(1 - age / 0.32), land = age - 0.32, sq = land > 0 && land < 0.4 ? Math.sin(land / 0.4 * Math.PI) * 0.35 * (1 - land / 0.4) : 0;
        const wob = (o.wobble ? o.wobble(i, age) : 0) + (land > 0.3 ? Math.sin(age * 26) * 0.07 * sm(0.3, 0.7, land) : 0);
        e.pose({ pos: p.clone().add(V(0, 5 * fall * fall, 0)), yaw: face2(p, cam) + 0.3, squash: sq, wobble: wob, crack: o.crack ? o.crack(i, age) : land > 0.25, scale: 0.85 }); continue; }
      const m = get(it.f, it.s); if (!m) continue; const pk = it.born > -5 ? popK(age) : 1, big = o.big ? o.big(i, it) : 1;
      const ph = lt * 3 + i * 1.7, bob = Math.max(0, Math.sin(ph)) * 0.04;
      m.pose({ pos: p, yaw: face2(p, cam) * 0.8 + (hsh(i, 3) - 0.5) * 0.3, t: lt + i, scale: pk * big, squash: Math.sin(ph * 0.5) * 0.025, hop: bob * (o.hops ? o.hops(i, it) : 1) + (o.jump ? o.jump(i, it) : 0), expr: o.expr ? o.expr(i, it) : "happy" }); }
    for (const f of st.fly) { const m = get(f.it.f, f.it.s); if (!m) continue; const a = cellPos(f.a), b = cellPos(f.b), k = ease(f.k), h = (f.big ? 2.6 : 1.5) * Math.sin(Math.PI * f.k);
      const p = a.clone().lerp(b, k).add(V(0, h, 0)); m.pose({ pos: p, yaw: face2(p, cam) * 0.8, t: lt, scale: 1 - 0.25 * sm(0.75, 1, f.k), roll: (b.x - a.x) * -0.08 * Math.sin(Math.PI * f.k), expr: "joy" }); G.frame(f.b, "#ffe23a", 0.6 + 0.4 * Math.sin(lt * 20)); }
    // effects: a white ring and a ring in the element colour, a burst of coloured cubes, the name popping up (as the game)
    for (const f of st.fx) {
      const p = cellPos(f.i), c = ELC[f.f] || ELC.pup;
      if (f.age >= 0 && f.age < 1.4) for (let j = 0; j < (f.k === "merge" ? 18 + f.s * 4 : 14); j++) { const a = hsh(j, f.i, 1) * TAU, v = (f.k === "merge" ? 2.2 + f.s * 0.5 : 1.8) * (0.5 + 0.5 * hsh(j, f.i, 2)), vy = 3 + 3.5 * hsh(j, f.i, 3), y = p.y + 0.6 + vy * f.age - 6 * f.age * f.age;
        if (y < p.y && f.age > 0.3) continue; const col = f.k === "hatch" && j % 2 ? (j % 4 === 1 ? "#fff6e2" : "#e2a86a") : c[j % 3];
        G.cubeP.add(V(p.x + Math.cos(a) * v * f.age, Math.max(p.y, y), p.z + Math.sin(a) * v * f.age), f.age * 7 + j, f.age * 5, 0, (0.9 + hsh(j, 9) * 0.6) * (1 - clamp((f.age - 0.9) / 0.5)), col); }
      if (f.age >= 0 && f.age < 0.6 && o.rings !== false) ring(p.clone().add(V(0, 0.6, 0)), f.age, c[0], f.k === "merge" ? 1 + f.s * 0.12 : 0.8);
      if (f.k === "merge" && o.names !== false && f.age >= 0 && f.age < 1.0) floatT(p.clone().add(V(0, 1.4 + f.s * 0.25, 0)), NAMES[f.f][f.s - 1] + "!", f.age, "#ffffff", o.namePx ?? 62);
    }
    return st;
  }
  // count of each thing on the board
  const count = (st, f, s) => Object.values(st.B).filter((it) => it.f === f && (s == null || it.s === s) && !it.hidden).length + st.fly.filter((x) => x.it.f === f && (s == null || x.it.s === s)).length;
  const freeN = (st, cells = 15) => { let n = 0; for (let i = 0; i < cells; i++) if (!st.B[i] || st.B[i].hidden) n++; return n; };
  const bestPup = (st) => Math.max(0, ...Object.values(st.B).filter((it) => it.f === "pup" && !it.hidden).map((it) => it.s), ...st.fly.filter((x) => x.it.f === "pup").map((x) => x.it.s));

  // ------------------------------------------------------------------ 2D: HUD, tags, chat bubbles, banners, labels
  const coinIcon = (g, x, y, r) => { g.save(); const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r); gr.addColorStop(0, "#fff3b0"); gr.addColorStop(0.5, "#ffc83d"); gr.addColorStop(1, "#b8860b"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.lineWidth = r * 0.18; g.strokeStyle = "#8a6208"; g.stroke(); g.restore(); };
  const pill = (g, x, y, w, h) => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "#3a2c7a"); gr.addColorStop(1, "#241a54"); g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.roundRect(x, y + 7, w, h, h * 0.34); g.fill(); g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, w, h, h * 0.34); g.fill(); g.lineWidth = 5; g.strokeStyle = "#6a55b8"; g.stroke(); };
  const txt = (g, s, x, y, px, fill = "#ffffff", align = "center", font = FONT, w = 400, sw = 0.16) => { g.save(); g.font = `${w} ${px}px ${font}`; g.textAlign = align; g.textBaseline = "middle"; g.lineJoin = "round"; if (sw) { g.lineWidth = px * sw; g.strokeStyle = INK; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); g.restore(); };
  const starPath = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 ? 0.45 : 1) * r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); };
  // the top bar, as the game's (coin pill), and the film's progress pill: the best pup's name and its 5 stages
  const hud = (coins, stage, o = {}) => kit.draw((g) => { const y = o.y ?? 120, h = 92; g.save();
    { const t = String(Math.floor(coins)); g.font = `400 58px ${FONT}`; const w = g.measureText(t).width + 120; pill(g, 40, y, w, h); coinIcon(g, 40 + 48, y + h / 2, 26); txt(g, t, 40 + 86, y + h / 2 + 3, 58, o.coinRed ? "#ff8a8a" : "#ffffff", "left"); }
    if (stage > 0) { const nm = NAMES.pup[stage - 1].toUpperCase(), w = 430, x = W - 40 - w; pill(g, x, y, w, h + 30); txt(g, nm, x + w / 2, y + 36, 46, stage === 5 ? "#ffd23f" : "#ffffff");
      for (let i = 0; i < 5; i++) { const px = x + w / 2 + (i - 2) * 66, py = y + 88, on = i < stage, bump = o.bump && i === stage - 1 ? o.bump : 0; g.save(); g.translate(px, py); g.scale(1 + bump * 0.4, 1 + bump * 0.4); g.beginPath(); g.roundRect(-24, -15, 48, 30, 10); g.fillStyle = on ? (i === 4 ? "#ffd23f" : "#ff7a2a") : "#1a1240"; g.fill(); g.lineWidth = 4; g.strokeStyle = on ? "#2a1038" : "#5a4a98"; g.stroke(); g.restore(); } }
    g.restore(); });
  // a chat bubble above a player (white, rounded, dark text, a tail)
  const bubble = (c, text, a, dx = 0, dy = -170, px = 46) => kit.draw((g) => { if (a <= 0) return; const [x0, y0] = toS(c.headTop()); g.save(); g.font = `900 ${px}px Nunito`; const w = g.measureText(text).width + 56, h = px + 40, s = 0.6 + 0.4 * back(clamp(a * 2.5));
    const x = clamp(x0 + dx, w / 2 + 40, W - w / 2 - 40), y = y0 + dy; g.globalAlpha = clamp(a * 4); g.translate(x, y); g.scale(s, s);
    // a chunky bevelled early-2000s dialogue panel: dark outline, a light rim, a blue gradient body, a glossy top band, white text
    const tx = clamp(x0 - x, -w / 2 + 30, w / 2 - 30), shape = () => { g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 22); g.moveTo(tx - 18, h / 2 - 2); g.lineTo(tx, h / 2 + 28); g.lineTo(tx + 18, h / 2 - 2); };
    g.lineJoin = "round"; shape(); g.lineWidth = 14; g.strokeStyle = "#0e1236"; g.stroke(); g.lineWidth = 6; g.strokeStyle = "#cfe6ff"; g.stroke();
    { const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, "#4a7ae8"); gr.addColorStop(0.5, "#2a4cb8"); gr.addColorStop(1, "#1a2c80"); g.fillStyle = gr; } g.fill();
    g.fillStyle = "rgba(255,255,255,.22)"; g.beginPath(); g.roundRect(-w / 2 + 8, -h / 2 + 7, w - 16, h * 0.38, 14); g.fill();
    g.lineWidth = px * 0.16; g.strokeStyle = "#0e1236"; g.textAlign = "center"; g.textBaseline = "middle"; g.strokeText(text, 0, 3); g.fillStyle = "#ffffff"; g.fillText(text, 0, 3); g.restore(); });
  // the game's NEW MONSTER! reveal (scrReveal, lines 351-355): gold title, the name, the lore line; solid panel
  const reveal = (name, lore, a, y = H * 0.27, dur = 2.2, sub = null) => kit.draw((g) => { if (a < 0 || a > dur) return; const k = clamp(a / 0.16), f = a > dur - 0.2 ? clamp((dur - a) / 0.2) : 1, s = a < 0.2 ? 0.6 + 0.4 * back(a / 0.2) : 1;
    g.save(); g.globalAlpha = Math.min(k * 2, 1) * f; g.translate(W / 2, y); g.scale(s, s); const w = 940, h = lore ? 330 : 250;
    g.fillStyle = "#2a1f60"; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 40); g.fill(); g.lineWidth = 8; g.strokeStyle = "#ffd23f"; g.stroke();
    txt(g, sub || "NEW MONSTER!", 0, -h / 2 + 64, 68, "#ffe27a", "center", FONT, 400, 0.18);
    let px = 120; g.font = `400 ${px}px ${FONT}`; while (g.measureText(name).width > w - 80) { px -= 4; g.font = `400 ${px}px ${FONT}`; } txt(g, name, 0, -h / 2 + 64 + 104, px, "#ffffff", "center", FONT, 400, 0.18);
    if (lore) { g.font = "800 36px Nunito"; let lp = 36; while (g.measureText(lore).width > w - 70 && lp > 24) { lp -= 2; g.font = `800 ${lp}px Nunito`; } g.fillStyle = "#e8dcff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(lore, 0, h / 2 - 48); }
    g.restore(); });
  // the game's toast (gold-edged dark pill, a gold title, a lighter line under it)
  const toast = (title, sub, a, y = H * 0.25, dur = 2.4, edge = "#ffd23f") => kit.draw((g) => { if (a < 0 || a > dur) return; const k = clamp(a / 0.15), f = a > dur - 0.2 ? clamp((dur - a) / 0.2) : 1, s = a < 0.2 ? 0.7 + 0.3 * back(a / 0.2) : 1;
    g.save(); g.globalAlpha = Math.min(k * 2, 1) * f; g.translate(W / 2, y); g.scale(s, s); g.font = `400 70px ${FONT}`; const w1 = g.measureText(title).width; g.font = "800 40px Nunito"; const w = Math.max(w1, g.measureText(sub).width) + 90, h = 190;
    g.fillStyle = "#1e1446"; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 30); g.fill(); g.lineWidth = 7; g.strokeStyle = edge; g.stroke();
    txt(g, title, 0, -30, 70, "#ffe98a", "center", FONT, 400, 0.14); g.fillStyle = "#e8dcff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(sub, 0, 50); g.restore(); });
  // the game's Buy Egg button (#btnEgg: an egg icon, "Buy Egg", the price); press: 0..1, nope: red shake
  const eggBtn = (price, press, a, o = {}) => kit.draw((g) => { if (a <= 0) return; const y = o.y ?? H * 0.7, w = 460, h = 150, sh = o.nope ? Math.sin(o.nope * 40) * 16 * (1 - o.nope) : 0; g.save(); g.globalAlpha = clamp(a * 3); g.translate(W / 2 + sh, y + press * 8);
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.roundRect(-w / 2, -h / 2 + 12 - press * 8, w, h, 40); g.fill();
    const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, o.nope ? "#ff6a6a" : "#ffb23a"); gr.addColorStop(1, o.nope ? "#c8303a" : "#ff7a1a"); g.fillStyle = gr; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 40); g.fill(); g.lineWidth = 7; g.strokeStyle = "#5a2208"; g.stroke();
    // the egg icon
    g.save(); g.translate(-w / 2 + 92, 4); g.beginPath(); g.ellipse(0, 0, 40, 52, 0, 0, TAU); g.fillStyle = "#fff6e2"; g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.fillStyle = "#e2a86a"; for (const [x, y, r] of [[12, -10, 9], [-14, 16, 7], [8, 26, 5]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } g.restore();
    txt(g, "Buy Egg", 52, -24, 62, "#ffffff"); coinIcon(g, 0, 36, 18); txt(g, String(price), 26, 40, 42, "#fff6c0", "left"); g.restore(); });
  // a white ring + a ring in the element colour, growing out of a cell (the game's merge rings)
  const ring = (p, age, col, k = 1) => kit.draw((g) => { const [x, y] = toS(p); g.save(); const a1 = clamp(age / 0.35), a2 = clamp(age / 0.55);
    if (a1 < 1) { g.globalAlpha = 1 - a1; g.lineWidth = 14; g.strokeStyle = "#ffffff"; g.beginPath(); g.ellipse(x, y, 30 + a1 * 150 * k, (30 + a1 * 150 * k) * 0.55, 0, 0, TAU); g.stroke(); }
    if (a2 < 1) { g.globalAlpha = 1 - a2; g.lineWidth = 10; g.strokeStyle = col; g.beginPath(); g.ellipse(x, y, 40 + a2 * 230 * k, (40 + a2 * 230 * k) * 0.55, 0, 0, TAU); g.stroke(); } g.restore(); });
  // an ink label pinned to a 3D point (full opacity while it holds)
  const label = (p, text, k, col = "#ffffff", px = 64, dx = 0, dy = 0, rot = -0.04) => kit.draw((g) => { if (k <= 0) return; const [x, y] = toS(p), s = 0.6 + 0.4 * eo(k * 3); g.save(); g.font = `400 ${px}px ${FONT}`; const hw = g.measureText(text).width * s / 2 + 30; g.restore();
    kit.ink(g, text, clamp(x + dx, hw, W - hw), Math.max(y + dy, 330 + px * 0.6), px * s, col, rot, clamp(k * 4)); });
  // the game's floating text (a name rising from a merge)
  const floatT = (p, text, age, col = "#ffffff", px = 62) => kit.draw((g) => { if (age < 0 || age > 1.0) return; const [x0, y] = toS(p); g.save(); g.font = `400 ${px}px ${FONT}`; const hw = g.measureText(text).width / 2 + 30; g.restore();
    const sc = age < 0.12 ? 0.6 + age / 0.12 * 0.6 : age < 0.25 ? 1.2 - (age - 0.12) / 0.13 * 0.2 : 1; kit.ink(g, text, clamp(x0, hw, W - hw), Math.max(y - age * 120, 330 + px * 0.6), px * sc, col, -0.04, age < 0.75 ? 1 : 1 - (age - 0.75) / 0.25); });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = clamp(k); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  // a counter chip (dark pill, a label and a big number)
  const chip = (label, n, a, y, col = "#ffffff", bump = 0) => kit.draw((g) => { if (a <= 0) return; g.save(); g.globalAlpha = clamp(a * 3); g.font = `400 54px ${FONT}`; const t = `${label} ${n}`, w = g.measureText(t).width + 80, s = (0.7 + 0.3 * eo(a * 3)) * (1 + bump * 0.12);
    g.translate(W / 2, y); g.scale(s, s); pill(g, -w / 2, -48, w, 96); txt(g, t, 0, 3, 54, col); g.restore(); });
  const R0 = (o = {}) => ({ fx: { grain: 0, vignette: 0.16, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY, exposure: o.exposure });

  // ------------------------------------------------------------------ the boards of the story
  const FULL = { 0: { f: "fish", s: 1 }, 1: { f: "fish", s: 1 }, 2: { f: "fish", s: 1 }, 3: { f: "fish", s: 1 }, 4: { f: "fish", s: 1 }, 5: { f: "fish", s: 1 }, 6: { f: "fish", s: 1 }, 7: { f: "pup", s: 4 }, 8: { f: "fish", s: 1 }, 9: { f: "fish", s: 1 },
    10: { f: "fish", s: 1 }, 11: { f: "pup", s: 1 }, 12: { f: "pup", s: 2 }, 13: { f: "pup", s: 3 }, 14: { f: "fish", s: 1 } };
  const AFTER_DRIPS = { 3: { f: "fish", s: 4 }, 5: { f: "fish", s: 2 }, 6: { f: "fish", s: 1 }, 7: { f: "pup", s: 4 }, 11: { f: "pup", s: 1 }, 12: { f: "pup", s: 2 }, 13: { f: "pup", s: 3 } };
  const FINAL = { 3: { f: "fish", s: 4 }, 5: { f: "fish", s: 2 }, 6: { f: "fish", s: 1 }, 7: { f: "pup", s: 5, big: true } };
  const SOLAR_BIG = 1.3;
  const bigOf = (i, it) => (it.f === "pup" && it.s === 5 ? SOLAR_BIG : 1);
  const SPAL = [V(-3.6, 0, -3.5), V(-4.7, 0, -4.3)];   // the friends in the stars shot: clear of the Solarfang's mane
  const KID = V(2.2, 0, -3.9), KIDR = V(2.9, 0, -4.1), PALP = [V(-2.5, 0, -4.3), V(-3.9, 0, -3.3)];
  const heroBack = (lt, o = {}) => hero.pose({ pos: KID, face: -0.12, t: lt, armL: [0.3, 0.1], armR: [0.3, 0.1], ...o });

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. How did this kid get a monster this huge? (the finished Solarfang towering over the board; the friends: HOW?!)
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      aim(cam, V(lerp(0.6, 0.3, k), lerp(3.1, 3.3, k), lerp(13.4, 12.4, k)), V(0, lerp(2.3, 2.5, k), -1.2), 50);
      const st = boardAt(FINAL, [], lt); drawBoard(st, lt, cam, { big: bigOf, expr: (i, it) => (it.f === "pup" ? "joy" : "wow") });
      G.focus(V(0, 0, 0), 14);
      hero.pose({ pos: KIDR, face: -0.45, t: lt, armL: [2.6, 0.5], armR: [2.6, 0.5], expr: "grin", look: [-0.6, -0.4], jump: Math.abs(Math.sin(lt * 7)) * 0.12 });
      pals.forEach((c, i) => c.pose({ pos: PALP[i], face: [0.45, 0.6][i], t: lt, expr: "shock", look: [0.6, -0.3], armL: i ? [1.2, 0.3] : [2.7, 0.6], armR: i ? [1.2, -0.3] : [2.7, 0.6] }));
      bubble(pals[0], "HOW?!", (lt - 0.35) / 0.4, -60, -150, 64);
      hud(1840, 5);
      return R0({ capY: H * 0.8 });
    },
    // 2. It all started... with two tiny puppies. (smash cut: the empty board, two Embys, the kid behind them)
    start(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      aim(cam, V(lerp(0.4, 0.3, k), lerp(5.4, 5.0, k), lerp(10.8, 9.8, k)), V(0.4, 1.2, -0.9), 42);
      const st = boardAt({ 6: { f: "pup", s: 1 }, 8: { f: "pup", s: 1 } }, [], lt); const tp = wordAt(sh, "h2", /^tiny/i, 0.7);
      drawBoard(st, lt, cam, { expr: () => (lt > tp ? "joy" : "happy"), jump: (i) => (lt > tp ? Math.max(0, Math.sin((lt - tp) * 7 + i)) * 0.18 : 0) });
      G.focus(V(0, 0, 0), 10);
      heroBack(lt, { expr: lt > tp ? "grin" : "smile", look: [0, 0.4], nod: 0.15 });
      hud(30, 1); flash(1 - lt / 0.18);
      if (lt > tp) label(cellPos(7).add(V(0, 1.9, 0)), "x2", (lt - tp) / 0.4, "#ffd23f", 120);
      return R0({ capY: H * 0.8 });
    },
    // 3-4. This is Merge Monsters. Drag one Emby onto the other... and they merge into something bigger! (Emberpup!)
    merge1(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      const dr = wordAt(sh, "s1", /^drag/i, 0.5), on = wordAt(sh, "s1", /^onto/i, 0.7), mg = wordAt(sh, "s2", /^merge/i, 0.4);
      const t0 = on - 0.1, d = Math.max(0.5, mg - t0);
      aim(cam, V(lerp(0.6, 0.4, k), lerp(5.0, 4.6, k), lerp(9.9, 9.0, k)), V(0.4, 2.3, -0.9), 42);
      const st = boardAt({ 6: { f: "pup", s: 1 }, 8: { f: "pup", s: 1 } }, [{ k: "merge", a: 6, b: 8, t: t0, d }], lt);
      drawBoard(st, lt, cam, { names: false, expr: (i, it) => (it.s === 2 ? "joy" : lt > dr ? "wow" : "happy") });
      if (lt > dr - 0.2 && lt < t0) G.frame(8, "#ffe23a", 0.6 + 0.4 * Math.sin(lt * 14));
      G.focus(V(0, 0, 0), 10);
      const merged = lt > mg, pt = lt > dr - 0.2 && lt < mg + 0.2;
      heroBack(lt, { armR: pt ? [1.5, -0.2] : merged ? [2.7, 0.4] : [0.3, 0.1], armL: merged ? [2.7, 0.4] : [0.3, 0.1], expr: merged ? "laugh" : pt ? "determined" : "smile", jump: merged ? Math.abs(Math.sin((lt - mg) * 8)) * 0.2 : 0 });
      // the game's logo: MERGE over MONSTERS (.logo .l1 / .l2 colours), gone before the drag
      const tt = clamp((lt - 0.1) / 0.3), tf = clamp((dr - 0.15 - lt) / 0.2);
      if (tt > 0 && tf > 0) kit.draw((g) => { g.save(); g.globalAlpha = tf; const s = 0.6 + 0.4 * back(tt); g.translate(W / 2, H * 0.29); g.scale(s, s); kit.ink(g, "MERGE", 0, -78, 160, "#fff4d0", 0, 1); kit.ink(g, "MONSTERS", 0, 70, 140, "#7dff6a", -0.05, 1); g.restore(); });
      reveal("Emberpup", LORE.pup[1], lt - mg - 0.05, H * 0.27, D - mg + 0.3);
      hud(lt > mg ? 31 : 30, merged ? 2 : 1, { bump: merged ? clamp(1 - (lt - mg) / 0.3) : 0 });
      return R0({ capY: H * 0.8 });
    },
    // 5-6. Your monsters make coins. Coins buy eggs. / And every egg hatches a baby monster. (Buy Egg; eggs hatch Embys)
    eggs(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      const ce = wordAt(sh, "s3", /^eggs/i, 0.8), ba = wordAt(sh, "s4", /^baby/i, 0.6);
      const buys = [ce - 0.15, ce + 0.7, ba - 0.55];
      aim(cam, V(lerp(0.4, 0.3, k), lerp(7.6, 7.2, k), lerp(11.8, 11.0, k)), V(0.3, 0.8, -1.0), 44);
      const evs = [egg(7, buys[0] + 0.08, "pup"), egg(6, buys[1] + 0.08, "pup"), egg(9, buys[2] + 0.08, "pup")];
      const st = boardAt({ 8: { f: "pup", s: 2 } }, evs, lt); drawBoard(st, lt, cam, { expr: (i, it) => (it.born > 0 && lt - it.born < 1.2 ? "wow" : "happy") });
      G.focus(V(0, 0, 0), 10);
      heroBack(lt, { expr: "grin", armR: buys.some((b) => lt > b - 0.15 && lt < b + 0.15) ? [1.4, -0.2] : [0.3, 0.1], look: [0, 0.5], nod: 0.15 });
      // coins: the board makes coins every second; "+1" pops off the monsters (the game's floating coin text)
      const inc = (t) => Math.floor(t * 2.2);
      const spent = buys.filter((b) => lt > b).length, prices = [10, 11, 11];
      let coins = 31 + inc(lt); for (let i = 0; i < spent; i++) coins -= prices[i];
      for (let j = 0; j < 8; j++) { const t0 = 0.2 + j * 0.62; if (lt > t0 && lt < t0 + 0.9) { const ids = Object.keys(st.B).filter((c) => st.B[c].f === "pup"); const c = ids[j % ids.length]; if (c != null) floatT(cellPos(+c).add(V(-0.6, 1.1, 0.3)), "+1", lt - t0, "#ffe27a", 56); } }
      const pressed = buys.findIndex((b) => lt > b - 0.05 && lt < b + 0.18);
      eggBtn(prices[Math.min(2, spent)], pressed >= 0 ? 1 : 0, (lt - ce + 0.9) / 0.3, { y: H * 0.735 });
      hud(coins, 2);
      return R0({ capY: H * 0.85 });
    },
    // 7. Two Emberpups make a Cinderhound. Two of those, a Blazewolf! (pairs merge; the progress pill climbs to 4)
    climb(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      const wc = wordAt(sh, "s5", /^cinderhound/i, 0.35), wb = wordAt(sh, "s5", /^blazewolf/i, 0.85);
      aim(cam, V(lerp(-0.2, 0.1, k), lerp(5.4, 5.0, k), lerp(10.8, 10.0, k)), V(0, 2.5, -0.8), 42);
      const evs = [{ k: "merge", a: 5, b: 6, t: wc - 0.5, d: 0.45 }, { k: "merge", a: 8, b: 7, t: wc - 0.38, d: 0.45 }, { k: "merge", a: 6, b: 7, t: wb - 0.5, d: 0.5 }];
      const st = boardAt({ 5: { f: "pup", s: 2 }, 6: { f: "pup", s: 2 }, 7: { f: "pup", s: 2 }, 8: { f: "pup", s: 2 } }, evs, lt);
      drawBoard(st, lt, cam, { names: false, expr: (i, it) => (it.s >= 3 ? "joy" : "happy") });
      G.focus(V(0, 0, 0), 10);
      const bw = lt > wb;
      heroBack(lt, { armL: [lt > wc ? 2.7 : 0.3, 0.4], armR: [lt > wc ? 2.7 : 0.3, 0.4], expr: bw ? "laugh" : lt > wc ? "grin" : "determined", jump: bw ? Math.abs(Math.sin((lt - wb) * 8)) * 0.3 : 0 });
      // the two names, one after the other in the same spot (the first gone before the second)
      const slot = (text, a, col, px) => kit.draw((g) => kit.ink(g, text, W / 2, H * 0.2, px * (0.6 + 0.4 * eo(clamp(a * 3))), col, -0.04, 1));
      if (lt > wc - 0.05 && lt < wb - 0.55) slot("CINDERHOUND!", (lt - wc + 0.05) / 0.3, "#ffb07a", 96);
      if (bw) slot("BLAZEWOLF!", (lt - wb) / 0.3, "#ffd23f", 110);
      hud(260 + lt * 9, Math.max(2, bestPup(st)), { bump: [wc, wb].some((w) => lt > w && lt < w + 0.3) ? 1 - ((lt - (lt > wb ? wb : wc)) / 0.3) : 0 });
      return R0({ capY: H * 0.8 });
    },
    // 8. But lots of eggs hatched water drops. He ignored them. (eggs rain onto every free pad: Drip, Drip, Drip...)
    drips(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      const ig = wordAt(sh, "s6", /^ignored/i, 0.75);
      aim(cam, V(lerp(0.2, 0, k), lerp(14.6, 15.2, k), lerp(15.0, 15.8, k)), V(0, 0.6, -3.4), 48);
      const order = [6, 2, 9, 14, 0, 8, 4, 10, 1, 5, 3], evs = order.map((c, j) => egg(c, 0.05 + j * (D - 1.2) / order.length, "fish", 1, 0.6));
      const st = boardAt({ 7: { f: "pup", s: 4 }, 11: { f: "pup", s: 1 }, 12: { f: "pup", s: 2 }, 13: { f: "pup", s: 3 } }, evs, lt);
      drawBoard(st, lt, cam, { expr: (i, it) => (it.f === "fish" ? "joy" : "happy") });
      G.focus(V(0, 0, -1), 14);
      heroBack(lt, lt > ig ? { armL: [1.3, -0.9], armR: [1.3, -0.9], expr: "smug", turn: 0.5, look: [0.8, 0] } : { expr: "neutral", look: [0, 0.6], nod: 0.2 });
      const n = count(st, "fish"); chip("DRIPS:", n, (lt - 0.6) / 0.3, H * 0.24, "#8fd6ff", st.fx.some((f) => f.k === "hatch" && f.age >= 0 && f.age < 0.15) ? 1 : 0);
      hud(420 + lt * 12, 4);
      return R0({ capY: H * 0.8 });
    },
    // 9-10. Until the board was full. / No room for even one more egg. (the game's toast; Buy Egg says no)
    full(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      const fw = wordAt(sh, "s7", /^full/i, 0.8), eg = wordAt(sh, "s8", /^egg/i, 0.85);
      aim(cam, V(lerp(0.9, 1.1, k), lerp(15.2, 14.6, k), lerp(15.6, 14.8, k)), V(0, 0.6, -3.4), 48); if (lt > fw) shake(cam, 0.06 * clamp(1 - (lt - fw) / 0.4), lt);
      const st = boardAt(FULL, [], lt); drawBoard(st, lt, cam, { expr: (i, it) => (it.f === "pup" ? (lt > fw ? "worry" : "happy") : "joy") });
      if (lt > fw) for (let i = 0; i < 15; i++) G.frame(i, "#ff3a4a", 0.6 + 0.4 * Math.sin((lt - fw) * 12));
      G.focus(V(0, 0, -1), 14);
      heroBack(lt, lt > fw ? { armL: [2.9, 0.9], armR: [2.9, 0.9], expr: "shock", look: [0, 0.6] } : { expr: "neutral", look: [0, 0.6], nod: 0.2 });
      toast("Your board is full!", "Merge or sell monsters to make room.", lt - fw - 0.05, H * 0.255, D);
      eggBtn(12, lt > eg - 0.25 && lt < eg ? 1 : 0, (lt - fw - 0.2) / 0.3, { y: H * 0.765, nope: lt > eg ? clamp((lt - eg) / 0.5) : 0 });
      hud(468, 4);
      return R0({ capY: H * 0.88 });
    },
    // 11. The chat said: just sell them! (the two visiting friends at the side of the board)
    chat(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      // high over the board: the back row of drips sits whole at the bottom of the frame, the next row stays below it
      aim(cam, V(lerp(-2.05, -2.15, k), lerp(11.52, 11.45, k), lerp(8.05, 7.9, k)), V(-2.9, lerp(2.95, 2.87, k), -3.4), 26);
      const st = boardAt(FULL, [], lt); drawBoard(st, lt, cam, { expr: (i, it) => (it.f === "pup" ? "worry" : "joy") });
      G.focus(V(-4, 0, 0), 12);
      pals.forEach((c, i) => c.pose({ pos: PALP[i], face: [0.25, 0.35][i], t: lt, expr: ["grin", "determined"][i], armL: i ? [0.3, 0.1] : [1.6, -0.4], armR: i ? [2.0, -0.3] : [0.3, 0.1] }));
      heroBack(lt, { expr: "worried", look: [-0.6, 0] });
      bubble(pals[0], "just SELL them", (lt - 0.15) / 0.4, 130, -150); bubble(pals[1], "sell the drips!", (lt - 0.6) / 0.4, -110, -150);
      hud(468, 4);
      return R0({ capY: H * 0.8 });
    },
    // 12. But he had a better idea. (over the drips, close on the kid: a light bulb)
    idea(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      aim(cam, KID.clone().add(V(lerp(-0.9, -0.7, k), lerp(3.7, 3.6, k), lerp(4.8, 4.3, k))), KID.clone().add(V(-0.1, 2.35, 0)), 40);
      const st = boardAt(FULL, [], lt); drawBoard(st, lt, cam, { expr: () => "joy" });
      G.focus(KID, 8); const bi = wordAt(sh, "s10", /^better/i, 0.4);
      heroBack(lt, { expr: lt > bi ? "smug" : "determined", armR: lt > bi ? [2.95, 0.15] : [0.4, 0.1], nod: -0.05, look: [0.2, -0.3] });
      kit.bulb(hero.headTop().add(V(-0.5, 0.42, 0)), (lt - bi + 0.1) / 0.5);
      hud(468, 4);
      return R0({ capY: H * 0.8, post: kit.dofTo(hero.headC(), 0.0005, 0.006) });
    },
    // 13. Drops merge too! And every merge frees up a space. (the drips merge round after round; the pads come free)
    dripmerge(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      const ev = wordAt(sh, "s11", /^every/i, 0.45), fr = wordAt(sh, "s11", /^frees/i, 0.7);
      aim(cam, V(lerp(-0.6, -0.3, k), lerp(14.8, 14.4, k), lerp(15.4, 14.6, k)), V(0, 0.6, -3.4), 48);
      const r1 = 0.1, M = (a, b, t, d = 0.38) => ({ k: "merge", a, b, t, d });
      const evs = [M(10, 5, r1), M(0, 1, r1 + 0.14), M(2, 3, r1 + 0.28), M(4, 9, r1 + 0.42), M(14, 8, r1 + 0.56), M(1, 3, ev - 0.4), M(8, 9, ev - 0.25), M(9, 3, fr - 0.45, 0.45)];
      const st = boardAt(FULL, evs, lt); drawBoard(st, lt, cam, { names: false, expr: (i, it) => (it.f === "pup" ? "happy" : "joy") });
      // each merge frees the pad it left: a green flash and "+1"
      st.fx.forEach((f) => { if (f.k === "merge" && f.age >= 0 && f.age < 0.6) { G.frame(f.from, "#5dff6a", 1 - f.age / 0.6); floatT(cellPos(f.from).add(V(0, 0.9, 0)), "+1", f.age, "#7dff6a", 64); } });
      G.focus(V(0, 0, -1), 14);
      heroBack(lt, { expr: "laugh", armL: [2.6 + Math.sin(lt * 9) * 0.2, 0.4], armR: [2.6 - Math.sin(lt * 9) * 0.2, 0.4], jump: Math.abs(Math.sin(lt * 6)) * 0.15, look: [0, 0.6] });
      const n = freeN(st); chip("FREE SPACES:", n, (lt - 0.15) / 0.3, H * 0.24, "#7dff6a", st.fx.some((f) => f.k === "merge" && f.age >= 0 && f.age < 0.15) ? 1 : 0);
      hud(470 + lt * 8, 4);
      return R0({ capY: H * 0.8 });
    },
    // 14. One more egg. Please be an Emby... (the egg drops onto the free pad by the Emby line; it wobbles)
    lastegg(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      const oe = wordAt(sh, "s12", /^egg/i, 0.25);
      aim(cam, V(lerp(-2.5, -2.7, k), lerp(2.6, 2.4, k), lerp(8.0, 7.2, k)), V(lerp(-2.9, -3.2, k), 1.3, 0.2), 42);
      const st = boardAt(AFTER_DRIPS, [{ k: "egg", i: 10, t: oe - 0.3 }], lt);
      drawBoard(st, lt, cam, { expr: (i, it) => (it.f === "pup" ? "wow" : "happy"), wobble: (i, age) => Math.sin(age * 18) * 0.1 * sm(0.6, 1.6, age) * (1 + sm(D - 0.9, D, lt)), crack: (i, age) => lt > D - 0.6 });
      G.focus(cellPos(11), 8);
      hero.pose({ pos: V(-2.9, 0, -3.4), face: 0.25, t: lt, armL: [1.5, -0.5], armR: [1.5, -0.5], expr: "worried", look: [-0.4, 0.6], nod: 0.25, bob: Math.sin(lt * 18) * 0.01 });
      bubble(hero, "c'mon c'mon...", (lt - oe - 0.5) / 0.4, 60, -150);
      hud(498, 4);
      return R0({ capY: H * 0.8, post: kit.dofTo(cellPos(10).add(V(0, 0.5, 0)), 0.0004, 0.005) });
    },
    // 15. Emby! Emberpup! Cinderhound! Blazewolf! (it hatches an Emby, and the chain goes off along the front row)
    cascade(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      const w1 = wordAt(sh, "s13", /^emby/i, 0.1), w2 = wordAt(sh, "s13", /^emberpup/i, 0.35), w3 = wordAt(sh, "s13", /^cinderhound/i, 0.6), w4 = wordAt(sh, "s13", /^blazewolf/i, 0.85);
      const evs = [{ k: "egg", i: 10, t: -2 }, { k: "hatch", i: 10, t: w1 - 0.05, f: "pup", s: 1 }, { k: "merge", a: 10, b: 11, t: w2 - 0.38, d: 0.36 }, { k: "merge", a: 11, b: 12, t: w3 - 0.38, d: 0.36 }, { k: "merge", a: 12, b: 13, t: w4 - 0.38, d: 0.36 }];
      const st = boardAt(AFTER_DRIPS, evs, lt); const px = lerp(-1.8, 1.6, ease(sm(w1, w4 + 0.2, lt)));
      aim(cam, V(px - 0.5, 5.2, 11.4), V(px, 2.2, 0.4), 44);
      drawBoard(st, lt, cam, { names: false, crack: () => true, expr: (i, it) => "joy" });
      // one label slot, fixed under the HUD: each name holds until the next merge lands, and is fully gone a frame before the next one pops
      const lands = [w1 - 0.05, w2 - 0.02, w3 - 0.02, w4 - 0.02, D + 1], cols = ["#ffffff", "#ffb07a", "#ff8a4a", "#ffd23f"];
      for (let j = 0; j < 4; j++) if (lt >= lands[j] && lt < lands[j + 1] - 0.05) kit.draw((g) => kit.ink(g, NAMES.pup[j].toUpperCase() + "!", W / 2, H * 0.215, 96 * (0.6 + 0.4 * eo(clamp((lt - lands[j]) / 0.25 * 3))), cols[j], -0.04, 1));
      G.focus(V(px, 0, 1), 10);
      hero.pose({ pos: KID.clone().add(V(-0.6, 0, 0.3)), face: 0, t: lt, armL: [2.7, 0.5], armR: [2.7, 0.5], expr: "laugh", jump: Math.abs(Math.sin(lt * 8)) * 0.25 });
      hud(498, Math.max(4, bestPup(st)));
      return R0({ capY: H * 0.82 });
    },
    // 16. Solarfang! Fully grown! (the Blazewolf leaps onto the other Blazewolf: the biggest merge, slow motion)
    solar(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      const ws = wordAt(sh, "s14", /^solarfang/i, 0.15), fg = wordAt(sh, "s14", /^fully/i, 0.6), t0 = Math.max(0.05, ws - 0.75);
      const st = boardAt({ 3: { f: "fish", s: 4 }, 5: { f: "fish", s: 2 }, 6: { f: "fish", s: 1 }, 7: { f: "pup", s: 4 }, 13: { f: "pup", s: 4 } }, [{ k: "merge", a: 13, b: 7, t: t0, d: ws - t0, big: true }], lt);
      const after = lt > ws, kz = ease(clamp((lt - ws) / (D - ws)));
      aim(cam, V(lerp(0.7, 0.4, after ? kz : 0), lerp(3.0, 2.7, kz), lerp(12.0, 11.2, after ? kz : 0)), V(0, lerp(1.8, 2.4, kz), -0.8), 50); if (after) shake(cam, 0.12 * clamp(1 - (lt - ws) / 0.5), lt);
      drawBoard(st, lt, cam, { names: false, big: bigOf, expr: (i, it) => (it.f === "pup" ? "joy" : "wow") });
      G.focus(V(0, 0, 0), 12);
      hero.pose({ pos: KIDR, face: -0.45, t: lt, armL: [2.8, 0.5], armR: [2.8, 0.5], expr: after ? "laugh" : "wow", jump: after ? Math.abs(Math.sin((lt - ws) * 8)) * 0.3 : 0 });
      flash(0.85 * (1 - (lt - ws) / 0.3));
      if (after) kit.confetti(lt - ws, clamp((lt - ws) * 3));
      reveal("Solarfang", null, lt - ws - 0.05, H * 0.24, D - ws + 0.3, lt > fg ? "FULLY GROWN!" : "NEW MONSTER!");
      hud(498, after ? 5 : 4, { bump: after ? clamp(1 - (lt - ws) / 0.3) : 0 });
      return R0({ capY: H * 0.8 });
    },
    // 17. His friends could not believe it. (the cold open's moment again, from the friends' side)
    friends(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      aim(cam, V(lerp(-1.4, -1.1, k), lerp(2.6, 2.5, k), lerp(11.0, 10.2, k)), V(-0.9, 2.3, -1.2), 50);
      const st = boardAt(FINAL, [], lt); drawBoard(st, lt, cam, { big: bigOf, expr: (i, it) => (it.f === "pup" ? "joy" : "wow") });
      G.focus(V(-2, 0, 0), 12);
      pals.forEach((c, i) => c.pose({ pos: PALP[i], face: [0.45, 0.6][i], t: lt, expr: "shock", look: [0.6, -0.3], armL: i ? [1.2, 0.3] : [2.7, 0.6], armR: i ? [1.2, -0.3] : [2.7, 0.6], jump: i === 0 ? Math.abs(Math.sin(lt * 9)) * 0.1 : 0 }));
      hero.pose({ pos: KIDR, face: -0.45, t: lt, armL: [1.4, -0.9], armR: [1.4, -0.9], expr: "smug" });
      bubble(pals[0], "HOW?!", (lt - 0.1) / 0.4, -40, -300, 60); bubble(pals[1], "no way", (lt - 0.5) / 0.4, -40, -115);
      hud(1840, 5);
      return R0({ capY: H * 0.8 });
    },
    // 18-19. Then one of them said: it can still get stars. / Merge two Solarfangs, get a star. Up to five!
    stars(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D));
      const sr = wordAt(sh, "s16", /^stars/i, 0.8), s17 = sh.L("s17"), gs = wordAt(sh, "s17", /^star\.?$/i, 0.5), fv = wordAt(sh, "s17", /^five/i, 0.85);
      aim(cam, V(lerp(-0.2, -0.35, k), lerp(3.4, 3.6, k), lerp(14.2, 13.5, k)), V(-0.55, 4.1, -1), 48);
      const st = boardAt(FINAL, [], lt); drawBoard(st, lt, cam, { big: bigOf, expr: (i, it) => (it.f === "pup" ? (lt > fv ? "wow" : "joy") : "happy") });
      G.focus(V(0, 0, 0), 12);
      hero.pose({ pos: KIDR, face: -0.45, t: lt, armL: lt > fv ? [2.9, 0.9] : [0.3, 0.1], armR: lt > fv ? [2.9, 0.9] : [0.3, 0.1], expr: lt > fv ? "shock" : lt > sr ? "worried" : "smile", look: [-0.5, 0] });
      pals.forEach((c, i) => c.pose({ pos: SPAL[i], face: [0.45, 0.6][i], t: lt, expr: i === 0 ? "smug" : "grin", armR: i === 0 ? [1.6, -0.3] : [0.3, 0.1], armL: [0.3, 0.1] }));
      if (lt < s17 - 0.08) bubble(pals[0], "it can get STARS", (lt - sr + 0.6) / 0.4, -110, -120);
      // the tip (merge-monsters.html line 2003) and the five empty stars over the Solarfang
      kit.draw((g) => { const a = clamp((lt - s17 + 0.05) / 0.25); if (a <= 0) return; const y = H * 0.2, s = 0.7 + 0.3 * back(a); g.save(); g.globalAlpha = clamp(a * 3); g.translate(W / 2, y); g.scale(s, s);
        g.font = `400 60px ${FONT}`; const t = "Merge two to add a star!", w = g.measureText(t).width + 80; pill(g, -w / 2, -52, w, 104); txt(g, t, 0, 3, 60, "#b8ffb0"); g.restore();
        for (let i = 0; i < 5; i++) { const ai = clamp((lt - gs + 0.1 - i * 0.12) / 0.25); if (ai <= 0) continue; const x = W / 2 + (i - 2) * 160, yy = H * 0.345, ss = (0.5 + 0.5 * back(ai)) * (lt > fv ? 1 + 0.08 * Math.sin((lt - fv) * 14) : 1);
          g.save(); g.translate(x, yy); g.scale(ss, ss); starPath(g, 0, 0, 66); g.fillStyle = "#2a1f60"; g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); g.lineWidth = 6; g.strokeStyle = "#ffd23f"; g.stroke(); g.restore(); }
        if (lt > fv - 0.05) kit.ink(g, "UP TO 5!", W / 2, H * 0.265, 86 * (0.7 + 0.3 * back(clamp((lt - fv + 0.05) / 0.25))), "#ffd23f", -0.05, 1); });
      hud(1840, 5);
      return R0({ capY: H * 0.8 });
    },
    // 20. He's going to need a bigger backyard. (more board spaces pop in, row after row; the friends do the math)
    end(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), bg = wordAt(sh, "s18", /^bigger/i, 0.6);
      aim(cam, V(lerp(0.5, 0.3, k), lerp(7.0, 9.4, k), lerp(12.5, 17.0, k)), V(0, lerp(1.0, 0.4, k), lerp(-2.4, 0.2, k)), 48);
      const pops = {}; for (let r = 3; r < 6; r++) pops[r] = lt - bg + 0.2 - (r - 3) * 0.3; G.setRows(6, pops); G.front.position.z = 4.8 * eo((lt - bg + 0.3) / 0.7);   // the bigger deck pushes the flower beds forward
      const st = boardAt(FINAL, [], lt); drawBoard(st, lt, cam, { big: bigOf, expr: (i, it) => (it.f === "pup" ? "joy" : "happy") });
      G.focus(V(0, 0, 1.5), 16);
      hero.pose({ pos: KIDR, face: -0.3, t: lt, armL: [0.3, 0.1], armR: [0.3, 0.1], expr: "shock", look: [0, 0.4] });
      pals.forEach((c, i) => c.pose({ pos: PALP[i], face: [0.3, 0.45][i], t: lt, expr: "laugh", armL: [0.6, 0.1], armR: [0.6, 0.1], bob: Math.abs(Math.sin(lt * 9 + i)) * 0.08 }));
      bubble(pals[1], "that's 512 Embys", (lt - 0.1) / 0.4, -200, -200, 42); bubble(hero, "...512?!", (lt - 0.9) / 0.4, 120, -120);
      hud(1840, 5);
      return R0({ capY: H * 0.8 });
    },
  };

  // the retro touch: a soft vignette and faint 2 px scanlines, drawn first so the HUD, labels and captions stay sharp on top
  let vig = null; const retro = () => kit.draw((g) => { if (!vig) { vig = document.createElement("canvas"); vig.width = W; vig.height = H; const q = vig.getContext("2d");
      const gr = q.createRadialGradient(W / 2, H * 0.48, H * 0.3, W / 2, H * 0.48, H * 0.75); gr.addColorStop(0, "rgba(20,12,48,0)"); gr.addColorStop(1, "rgba(20,12,48,0.32)"); q.fillStyle = gr; q.fillRect(0, 0, W, H);
      q.fillStyle = "rgba(0,0,0,0.045)"; for (let y = 0; y < H; y += 4) q.fillRect(0, y, W, 2); }
    g.drawImage(vig, 0, 0); });
  const XF = {};
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { cast.forEach((c) => (c.group.visible = false)); allMons.forEach((m) => (m.group.visible = false)); eggs.forEach((e) => (e.group.visible = false));
      G.framesOff(); G.setRows(3); G.front.visible = true; G.front.position.z = 0; G.cubeP.clear(); retro(); const r = f(lt, sh, t); G.cubeP.done();
      fill.position.copy(G.camera.position); G.camera.getWorldDirection(_fd); fill.target.position.copy(G.camera.position).addScaledVector(_fd, 10); fill.target.updateMatrixWorld(); return r; }; }
  const r0 = kit.makeRoute(SH, { cta: { at: (a, b, wt) => ({ freeText: "HATCH. MERGE. EVOLVE.", chips: [["MERGE MONSTERS", "#7dff6a"]], tFree: a.t + 0.05, genres: [wt(a, /^monsters/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  // hold the last story shot for a moment into the end card's slot, so the last caption is fully gone before the card
  const HOLD = 0.45, endSh = tl.shots.find((x) => x.id === "end");
  const route = (sh, lt, t) => { if (sh.id === "cta" && lt < HOLD && endSh) return route(endSh, t - endSh.t0, t); const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
