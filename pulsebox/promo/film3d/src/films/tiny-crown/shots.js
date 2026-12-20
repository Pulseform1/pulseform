// TINY CROWN. Tiny Kingdom (public/games/tiny-kingdom.html) as a low-poly (early-2000s console cutscene) fairy tale: a kid
// crowned queen of the tiniest kingdom in the world (the game's fresh farm: one cottage, six empty fields, 60 coins,
// freshState line 727-739) grows it with the game's real systems: wheat in twenty seconds (CROPS line 303), the Order
// Board (lines 932-962), levelling up (line 759-767) and its unlocks, the Feed Mill and the Chicken Coop (lines 338, 372).
// Granny Fern wants eggs to bake a treat for the whole village (VILLAGERS line 627-628). Setback: the hens are hungry and
// the feed is gone (the game's toast, line 2303). Comeback: rain, which makes crops grow faster (line 821, the weather
// chip line 2675), wheat and corn into the Feed Mill (chicken feed: wheat 2 + corn 1, makes 3, line 373), eggs. Then the
// kingdom grows (more land line 1074 and 2321, the Bakery line 380, the Whisper Forest line 290) and the villagers throw
// her a party at the Blossom Fair (the spring festival, line 673; its prize the Balloon Arch, line 597). The end: the hen
// who stole her crown. The villagers are the game's own (Granny Fern, Otto the Woodcutter, Mabel the Milkmaid, with
// their look colours from line 627-637). The world: sets/tinyvale.js (flat-shaded by lowlook.js); the people: lowpoly.js.
import * as THREE from "three";
import { createTinyVale, HUT, THRONE, BOARD, MILL, COOP, RUN, BAKERY, SALE, ARCH, FIELD, popK } from "../../sets/tinyvale.js";
import { makeLowpoly, makeCrown } from "./lowpoly.js";
import { makeHen } from "./hens.js";
import { lowpolyLook } from "./lowlook.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { V, clamp, lerp, ease, aim, shake } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { const c = 2.2; k = clamp(k) - 1; return 1 + (c + 1) * k * k * k + c * k * k; };
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const FONT = "'Luckiest Guy', sans-serif", WOOD = "#7a4e26", INKC = "#3b2a1e";
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const path = (pts, k) => { k = clamp(k) * (pts.length - 1); const i = Math.min(pts.length - 2, Math.floor(k)); return pts[i].clone().lerp(pts[i + 1], k - i); };

// the cast. The queen is this film's own; the villagers are the game's (look: skin, hair, shirt, pants, hat; line 627-637)
const SPEC = {
  remy: { skin: "#c98a5a", shirt: "#8a4ad8", pants: "#2f3a8a", shoes: "#ffd23f", hair: "pony", hairC: "#2a1a12", crown: true, cape: true, capeC: "#e0283a", decal: "none", beltC: "#ffd23f" },
  fern: { skin: "#f2c8a0", hair: "bun", hairC: "#e8e8f0", shirt: "#8a5ad8", pants: "#5a4a8a", skirt: true, skirtC: "#5a4a8a", shoes: "#4a3020", brows: "#9a9aa8" },
  otto: { skin: "#c8905a", hair: "short", hairC: "#6a3a1a", shirt: "#d8403a", pants: "#3a4a6a", hat: "beanie", hatC: "#2f8a5a", beard: true, beardC: "#6a3a1a", decal: "stripes", decC: "#f6e2c0" },
  mabel: { skin: "#f6d0b0", hair: "pony", hairC: "#f0b030", shirt: "#3fae49", pants: "#6a4a2a", hat: "straw", shoes: "#6a4a2a" },
};
const KID = 0.74;

export async function makeShots(renderer, tl) {
  const G = createTinyVale();
  const remy = makeLowpoly(SPEC.remy), fern = makeLowpoly(SPEC.fern), otto = makeLowpoly(SPEC.otto), mabel = makeLowpoly(SPEC.mabel);
  const hens = [makeHen({ body: "#fff6e8", wing: "#f0dcc0" }), makeHen({ body: "#c8743a", wing: "#a8582a" }), makeHen({ body: "#ffd27a", wing: "#e8b050" })];
  const thief = hens[0];
  const looseCrown = makeCrown(); G.scene.add(looseCrown);
  const people = [remy, fern, otto, mabel], cast = [...people, ...hens]; cast.forEach((c) => { G.scene.add(c.group); c.group.visible = false; });
  // the loose props: two feed sacks (the third comes out of the mill too), eggs, the egg basket, a pie, a wheat sheaf, a corn cob, an empty sack
  const sacks = [0, 1, 2].map(() => G.PROPS.sack()), eggs = [0, 1, 2, 3].map(() => G.PROPS.egg(1.15)), basket = G.PROPS.basket(), pie = G.PROPS.pie(), sheaf = G.PROPS.sheaf(), cob = G.PROPS.cob(), empty = G.PROPS.sack("#c8b8a0");
  const props = [...sacks, ...eggs, basket, pie, sheaf, cob, empty]; props.forEach((p) => { G.scene.add(p); p.visible = false; });
  lowpolyLook(G);
  const kit = makeKit(tl, { G }), { use, wordAt } = kit;
  const toS = (p) => kit.toScreen(p);

  // ------------------------------------------------------------------ 2D: the game's HUD, panels, toasts, labels
  // a chunky bevelled 2000s menu panel in Tiny Kingdom's colours (cream panel, wood edge; tiny-kingdom.html :root line 8)
  const pill = (g, x, y, w, h, r, fill = "#fff6e4", edge = WOOD, lw = 6) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, r);
    const gr = g.createLinearGradient(0, y, 0, y + h); const c0 = new THREE.Color(fill); gr.addColorStop(0, "#" + c0.clone().lerp(new THREE.Color("#ffffff"), 0.25).getHexString()); gr.addColorStop(0.5, fill); gr.addColorStop(1, "#" + c0.clone().lerp(new THREE.Color("#000000"), 0.12).getHexString());
    g.fillStyle = gr; g.fill(); g.clip(); g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(x, y, w, h * 0.44); g.restore();
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.lineWidth = lw; g.strokeStyle = edge; g.stroke();
    const i = lw / 2 + 3; g.beginPath(); g.roundRect(x + i, y + i, w - 2 * i, h - 2 * i, Math.max(2, r - i)); g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,.45)"; g.stroke(); g.restore(); };
  const coinIc = (g, x, y, r) => { g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = "#ffd23f"; g.fill(); g.lineWidth = r * 0.18; g.strokeStyle = "#a86a00"; g.stroke(); g.beginPath(); g.arc(x, y, r * 0.6, 0, TAU); g.lineWidth = r * 0.12; g.strokeStyle = "#e8a800"; g.stroke(); g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.35, r * 0.25, r * 0.14, -0.6, 0, TAU); g.fill(); g.restore(); };
  const gemIc = (g, x, y, r) => { g.save(); g.translate(x, y); g.beginPath(); g.moveTo(-r, -r * 0.3); g.lineTo(-r * 0.5, -r * 0.85); g.lineTo(r * 0.5, -r * 0.85); g.lineTo(r, -r * 0.3); g.lineTo(0, r); g.closePath(); g.fillStyle = "#44e08a"; g.fill(); g.lineWidth = r * 0.16; g.strokeStyle = "#1a7a4a"; g.lineJoin = "round"; g.stroke(); g.fillStyle = "#b8ffd8"; g.fillRect(-r * 0.4, -r * 0.6, r * 0.35, r * 0.25); g.restore(); };
  const starPath = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.47 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); };
  // item pictures (the game draws every icon in canvas code, SHAPES line 1174): wheat, corn, egg, feed sack, bread, coop, mill
  const itemIc = (g, id, x, y, s) => { g.save(); g.translate(x, y); g.lineJoin = "round"; g.lineCap = "round"; g.lineWidth = s * 0.09; g.strokeStyle = INKC;
    if (id === "wheat") { for (const [dx, rot] of [[-0.35, -0.25], [0, 0], [0.35, 0.25]]) { g.save(); g.translate(dx * s * 0.6, s * 0.85); g.rotate(rot); g.strokeStyle = "#c99a2e"; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -s * 1.1); g.stroke();
      for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * s * 0.1, -s * 1.05 + i * s * 0.2, s * 0.1, s * 0.15, sd * 0.5, 0, TAU); g.fillStyle = "#f2c94c"; g.fill(); g.lineWidth = s * 0.04; g.strokeStyle = INKC; g.stroke(); } g.restore(); } }
    else if (id === "corn") { g.beginPath(); g.ellipse(0, 0, s * 0.32, s * 0.8, 0, 0, TAU); g.fillStyle = "#ffd84a"; g.fill(); g.stroke(); g.fillStyle = "#5fb84a"; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(0, s * 0.85); g.quadraticCurveTo(sd * s * 0.8, s * 0.2, sd * s * 0.3, -s * 0.5); g.quadraticCurveTo(sd * s * 0.2, s * 0.3, 0, s * 0.85); g.fill(); g.stroke(); } }
    else if (id === "egg") { g.beginPath(); g.ellipse(0, s * 0.05, s * 0.6, s * 0.8, 0, 0, TAU); g.fillStyle = "#fff4e0"; g.fill(); g.stroke(); g.fillStyle = "rgba(255,255,255,.8)"; g.beginPath(); g.ellipse(-s * 0.2, -s * 0.3, s * 0.12, s * 0.2, -0.4, 0, TAU); g.fill(); }
    else if (id === "feed") { g.beginPath(); g.roundRect(-s * 0.6, -s * 0.5, s * 1.2, s * 1.3, s * 0.3); g.fillStyle = "#f2c94c"; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-s * 0.35, -s * 0.5); g.lineTo(-s * 0.2, -s * 0.85); g.lineTo(s * 0.2, -s * 0.85); g.lineTo(s * 0.35, -s * 0.5); g.fillStyle = "#e0a040"; g.fill(); g.stroke(); g.fillStyle = "#c08a30"; g.beginPath(); g.arc(0, s * 0.15, s * 0.25, 0, TAU); g.fill(); }
    else if (id === "mill") { g.fillStyle = "#e8c890"; g.fillRect(-s * 0.7, -s * 0.2, s * 1.4, s * 1.0); g.strokeRect(-s * 0.7, -s * 0.2, s * 1.4, s * 1.0); g.beginPath(); g.moveTo(-s * 0.9, -s * 0.2); g.lineTo(0, -s * 0.95); g.lineTo(s * 0.9, -s * 0.2); g.closePath(); g.fillStyle = "#8a5a3a"; g.fill(); g.stroke(); g.fillStyle = "#7a4a26"; g.fillRect(-s * 0.2, s * 0.3, s * 0.4, s * 0.5); }
    else if (id === "coop") { g.fillStyle = "#e8503a"; g.fillRect(-s * 0.7, -s * 0.2, s * 1.4, s * 0.9); g.strokeRect(-s * 0.7, -s * 0.2, s * 1.4, s * 0.9); g.beginPath(); g.moveTo(-s * 0.9, -s * 0.2); g.lineTo(0, -s * 0.9); g.lineTo(s * 0.9, -s * 0.2); g.closePath(); g.fillStyle = "#fff0d8"; g.fill(); g.stroke(); g.fillStyle = "#3a2214"; g.beginPath(); g.arc(0, s * 0.3, s * 0.25, 0, TAU); g.fill(); }
    g.restore(); };
  // the game's HUD (tiny-kingdom.html line 213-216): the level star, the XP bar, the coin and gem pills
  const hud = (o) => kit.draw((g) => { const a = o.a ?? 1; if (a <= 0) return; g.save(); g.globalAlpha = clamp(a); const y = 112;
    // xp bar first, then the star over its left end
    pill(g, 126, y - 26, 330, 52, 26, "#3a2a1e", "#ffffff", 5); g.fillStyle = "#3fa8ef"; const xw = 300 * clamp(o.xp ?? 0.2); if (xw > 4) { g.beginPath(); g.roundRect(142, y - 16, xw, 32, 16); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(142, y - 16, xw, 10); }
    g.font = "900 30px Nunito"; g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.xpT || "", 306, y + 2);
    const s = 1 + 0.25 * Math.max(0, 1 - Math.abs((o.lvlPop ?? -9)) / 0.25); g.save(); g.translate(104, y); g.scale(s, s);
    starPath(g, 0, 0, 62); g.fillStyle = "#1a4a8a"; g.fill(); starPath(g, 0, -3, 58); g.fillStyle = "#6ad0ff"; g.fill(); starPath(g, 0, -3, 46); g.fillStyle = "#3fa8ef"; g.fill();
    g.font = `400 50px ${FONT}`; g.lineWidth = 8; g.strokeStyle = "#1a4a8a"; g.strokeText(String(o.lvl ?? 1), 0, 4); g.fillStyle = "#ffffff"; g.fillText(String(o.lvl ?? 1), 0, 4); g.restore();
    // coins and gems (right)
    const cs = 1 + 0.18 * Math.max(0, 1 - Math.abs(o.coinPop ?? -9) / 0.2);
    g.save(); g.translate(W - 404, y); g.scale(cs, cs); pill(g, -10, -30, 210, 60, 30, "#3a2a1e", "#ffffff", 5); coinIc(g, 22, 0, 22); g.font = `400 42px ${FONT}`; g.textAlign = "left"; g.fillStyle = "#ffffff"; g.lineWidth = 6; g.strokeStyle = "#3a2a1e"; g.strokeText(String(Math.round(o.coins ?? 60)), 54, 4); g.fillText(String(Math.round(o.coins ?? 60)), 54, 4); g.restore();
    g.save(); g.translate(W - 170, y); pill(g, -10, -30, 150, 60, 30, "#3a2a1e", "#ffffff", 5); gemIc(g, 22, 0, 22); g.font = `400 42px ${FONT}`; g.textAlign = "left"; g.fillStyle = "#ffffff"; g.lineWidth = 6; g.strokeStyle = "#3a2a1e"; g.strokeText(String(o.gems ?? 15), 54, 4); g.fillText(String(o.gems ?? 15), 54, 4); g.restore();
    g.restore(); });
  // a game-style toast (cream panel, gold edge, an icon, a title and a line under it)
  const toast = (title, sub, a, dur, ic, y = 290) => kit.draw((g) => { if (a <= 0 || a > dur) return; const k = clamp(a / 0.2), f = a > dur - 0.12 ? clamp((dur - a) / 0.12) : 1, s = a < 0.2 ? 0.7 + 0.3 * back(k) : 1;
    g.save(); g.globalAlpha = Math.min(1, k * 3) * f; g.translate(W / 2, y); g.scale(s, s); g.font = "900 48px Nunito"; const tw = g.measureText(title).width; g.font = "800 36px Nunito"; const sw = sub ? g.measureText(sub).width : 0;
    const w = Math.min(W - 80, Math.max(tw, sw) + (ic ? 170 : 80)), h = sub ? 150 : 100; pill(g, -w / 2, -h / 2, w, h, 30, "#fff6e4", "#ffd23f", 7);
    const tx = ic ? -w / 2 + 140 : 0; g.textAlign = ic ? "left" : "center"; g.textBaseline = "middle"; if (ic) itemIc(g, ic, -w / 2 + 74, 0, 40);
    g.font = "900 48px Nunito"; g.fillStyle = INKC; g.fillText(title, ic ? tx : 0, sub ? -24 : 2); if (sub) { g.font = "800 36px Nunito"; g.fillStyle = "#9a6a3a"; g.fillText(sub, ic ? tx : 0, 34); }
    g.restore(); });
  // a big title with a line under it; full opacity while it holds, gone by dur (never caught mid-fade: 0.12 s out)
  const banner = (title, sub, a, y, col = "#ffd23f", dur = 2.2, px = 110) => kit.draw((g) => { if (a <= 0 || a > dur) return; const k = clamp(a / 0.16), f = a > dur - 0.1 ? clamp((dur - a) / 0.1) : 1, s = a < 0.16 ? 0.6 + 0.4 * back(k) : 1;
    g.save(); g.globalAlpha = Math.min(k * 2, 1) * f; g.translate(W / 2, y); g.scale(s, s); g.rotate(-0.03); g.font = `400 ${px}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    let fp = px; while (g.measureText(title).width > W - 140 && fp > 40) { fp -= 4; g.font = `400 ${fp}px ${FONT}`; }
    g.lineWidth = fp * 0.22; g.strokeStyle = INKC; g.strokeText(title, 0, 0); g.fillStyle = col; g.fillText(title, 0, 0);
    if (sub) { g.rotate(0.03); g.font = "900 40px Nunito"; const w = g.measureText(sub).width + 70, sy = fp * 0.5 + 50; pill(g, -w / 2, sy - 36, w, 72, 36, "#fff6e4", WOOD, 6); g.fillStyle = INKC; g.fillText(sub, 0, sy + 2); }
    g.restore(); });
  // an ink label pinned to a 3D point (or a screen point), clamped clear of the frame edges; gone when a >= dur
  const label = (p, text, a, col = "#ffffff", px = 84, dy = 0, dur = 99) => kit.draw((g) => { if (a <= 0 || a >= dur) return; const [x, y] = p.isVector3 ? toS(p) : p, s = 0.6 + 0.4 * back(clamp(a * 4)); g.save(); g.font = `400 ${px}px ${FONT}`; const hw = g.measureText(text).width * s / 2 + 50; g.restore();
    kit.ink(g, text, clamp(x, hw, W - hw), clamp(y + dy, 300, H - 120), px * s, col, -0.04, 1); });
  // the game's timer pop over a field (.pop .tm, line 141): a cream bubble with the time left
  const timerPop = (p, txt, a, col = INKC) => kit.draw((g) => { if (a <= 0) return; const [x0, y0] = p.isVector3 ? toS(p) : p, s = 0.6 + 0.4 * back(clamp(a * 4)); g.save(); g.translate(clamp(x0, 200, W - 200), y0); g.scale(s, s);
    g.font = `400 64px ${FONT}`; const w = Math.max(180, g.measureText(txt).width + 70), h = 96; g.beginPath(); g.moveTo(-16, h / 2 - 4); g.lineTo(0, h / 2 + 22); g.lineTo(16, h / 2 - 4); g.closePath(); g.fillStyle = WOOD; g.fill();
    pill(g, -w / 2, -h / 2, w, h, 24, "#fff6e4", WOOD, 6); g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 0, 6); g.restore(); });
  // a dialogue box (the game's villager talk box, .talk line 180-184): name in wood, the villager's own words, request chips
  const dialog = (name, text, a, o = {}) => kit.draw((g) => { if (a <= 0) return; const y0 = o.y ?? 250, k = clamp(a / 0.2), s = 0.85 + 0.15 * back(k); g.save(); g.globalAlpha = clamp(k * 3); g.translate(W / 2, y0); g.scale(s, s);
    const w = W - 90, lines = wrap(g, text, "800 42px Nunito", w - 90), h = 96 + lines.length * 54 + (o.chips ? 104 : 0); pill(g, -w / 2, 0, w, h, 32, "#fff6e4", WOOD, 7);
    g.textAlign = "left"; g.textBaseline = "middle"; g.font = "900 46px Nunito"; g.fillStyle = "#9a5a26"; g.fillText(name, -w / 2 + 44, 52);
    g.font = "800 42px Nunito"; g.fillStyle = INKC; const shown = o.type != null ? Math.floor(clamp(o.type) * text.length) : text.length; let used = 0;
    lines.forEach((ln, i) => { const part = ln.slice(0, Math.max(0, shown - used)); used += ln.length + 1; g.fillText(part, -w / 2 + 44, 112 + i * 54); });
    if (o.chips) { let x = -w / 2 + 44; const cy = 96 + lines.length * 54 + 50; o.chips.forEach(([ic, txt, col]) => { g.font = `400 44px ${FONT}`; const cw = g.measureText(txt).width + (ic ? 110 : 50); pill(g, x, cy - 38, cw, 76, 22, col || "#ffffff", "#e8d2a8", 5); if (ic === "coin") coinIc(g, x + 44, cy, 24); else if (ic === "gem") gemIc(g, x + 44, cy, 24); else if (ic) itemIc(g, ic, x + 44, cy, 26); g.fillStyle = INKC; g.textAlign = "left"; g.fillText(txt, x + (ic ? 82 : 25), cy + 4); x += cw + 18; }); }
    g.restore(); });
  function wrap(g, text, font, maxW) { g.save(); g.font = font; const out = []; let cur = ""; for (const w of text.split(" ")) { const t = cur ? cur + " " + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); g.restore(); return out; }
  // the level-up card (levelModal, line 2357-2362): rays, the big star, "Level up!", the rewards, what unlocks
  const levelCard = (lvl, a, dur, o = {}) => kit.draw((g) => { if (a <= 0 || a > dur) return; const k = clamp(a / 0.25), f = a > dur - 0.12 ? clamp((dur - a) / 0.12) : 1, s = 0.6 + 0.4 * back(k); const y0 = o.y ?? 560;
    g.save(); g.globalAlpha = Math.min(1, k * 3) * f; g.translate(W / 2, y0); g.scale(s, s); const w = 800, h = 640; pill(g, -w / 2, -h / 2, w, h, 44, "#fff6e4", WOOD, 8);
    g.save(); g.beginPath(); g.roundRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 38); g.clip(); g.translate(0, -h / 2 + 150); g.rotate(a * 0.5); for (let i = 0; i < 18; i++) { g.rotate(TAU / 18); g.beginPath(); g.moveTo(0, 0); g.lineTo(420, -36); g.lineTo(420, 36); g.closePath(); g.fillStyle = "rgba(255,210,63,.28)"; g.fill(); } g.restore();
    const ss = 0.4 + 0.6 * back(clamp((a - 0.1) / 0.35)); g.save(); g.translate(0, -h / 2 + 150); g.scale(ss, ss); g.rotate((1 - clamp((a - 0.1) / 0.35)) * -2); starPath(g, 0, 4, 118); g.fillStyle = "#1a4a8a"; g.fill(); starPath(g, 0, 0, 112); g.fillStyle = "#6ad0ff"; g.fill(); starPath(g, 0, 0, 90); g.fillStyle = "#3fa8ef"; g.fill();
    g.font = `400 100px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 12; g.strokeStyle = "#1a4a8a"; g.strokeText(String(lvl), 0, 10); g.fillStyle = "#ffffff"; g.fillText(String(lvl), 0, 10); g.restore();
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = `400 84px ${FONT}`; g.fillStyle = INKC; g.fillText("Level up!", 0, -h / 2 + 320);
    g.font = `400 46px ${FONT}`; const rw = o.rw || [["coin", "+" + 15 * lvl], ["gem", "+1"]]; let x = -((rw.length - 1) * 220) / 2; rw.forEach(([ic, t]) => { pill(g, x - 100, -h / 2 + 370, 200, 74, 20, "#ffffff", "#e8d2a8", 5); ic === "coin" ? coinIc(g, x - 50, -h / 2 + 407, 24) : gemIc(g, x - 50, -h / 2 + 407, 24); g.fillStyle = INKC; g.textAlign = "left"; g.fillText(t, x - 18, -h / 2 + 411); x += 220; });
    if (o.unl) { g.textAlign = "center"; g.font = "900 36px Nunito"; g.fillStyle = "#9a7a5a"; g.fillText("New things for you:", 0, -h / 2 + 488); let ux = -((o.unl.length - 1) * 260) / 2; o.unl.forEach(([ic, nm]) => { pill(g, ux - 46, -h / 2 + 516, 92, 92, 18, "#ffffff", "#e8d2a8", 4); itemIc(g, ic, ux, -h / 2 + 562, 32); g.font = "900 30px Nunito"; g.fillStyle = INKC; g.textAlign = "left"; g.fillText(nm, ux + 60, -h / 2 + 564); ux += 260; }); }
    g.restore(); });
  // the hen's want bubble over a pen (bubbleAt, line 1868): a cream thought bubble with the feed sack, crossed out when empty
  const want = (p, ic, a, cross = false) => kit.draw((g) => { if (a <= 0) return; const [x, y] = toS(p), s = 0.5 + 0.5 * back(clamp(a * 4)); g.save(); g.translate(x, y - 40); g.scale(s, s);
    g.beginPath(); g.arc(0, -70, 66, 0, TAU); g.fillStyle = "#fff6e4"; g.fill(); g.lineWidth = 6; g.strokeStyle = WOOD; g.stroke(); for (const [cx, cy, rr] of [[-20, 10, 14], [-34, 34, 8]]) { g.beginPath(); g.arc(cx, cy, rr, 0, TAU); g.fill(); g.stroke(); }
    itemIc(g, ic, 0, -70, 36); if (cross) { g.lineWidth = 14; g.strokeStyle = "#ef4a3a"; g.lineCap = "round"; g.beginPath(); g.moveTo(-40, -110); g.lineTo(40, -30); g.stroke(); } g.restore(); });
  // the game's weather chip (wxChip, line 2675): "Rain: crops grow faster"
  const chip = (text, a, y = 214, x = 40) => kit.draw((g) => { if (a <= 0) return; const s = 0.7 + 0.3 * back(clamp(a * 4)); g.save(); g.globalAlpha = clamp(a * 4); g.font = "900 40px Nunito"; const w = g.measureText(text).width + 64; g.translate(x + w / 2, y); g.scale(s, s);
    pill(g, -w / 2, -34, w, 68, 34, "#fff8ec", "#e8d2a8", 5); g.fillStyle = INKC; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 0, 2); g.restore(); });
  // the game's floating "+n" text and flying coins into the coin pill
  const floatT = (p, text, a, col = "#ffffff", px = 72) => kit.draw((g) => { if (a <= 0 || a > 1.2) return; const [x, y] = p.isVector3 ? toS(p) : p; kit.ink(g, text, clamp(x, 140, W - 140), y - 90 * eo(a / 1.2), px, col, -0.03, clamp((1.2 - a) / 0.2)); });
  const coinFly = (p, a, n = 6) => kit.draw((g) => { if (a <= 0 || a > 1.1) return; const [x0, y0] = p.isVector3 ? toS(p) : p, x1 = W - 382, y1 = 112;
    for (let i = 0; i < n; i++) { const u = clamp((a - i * 0.07) / 0.6); if (u <= 0 || u >= 1) continue; const e = ease(u), x = lerp(x0 + (i - n / 2) * 18, x1, e), y = lerp(y0, y1, e) - Math.sin(u * Math.PI) * 160; coinIc(g, x, y, 26); } });
  const flash = (k, col = "#ffffff") => k > 0 && kit.draw((g) => { g.save(); g.globalAlpha = Math.min(0.4, clamp(k)); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore(); });
  const tint = (k, t = 0) => k > 0 && kit.draw((g) => { g.save(); g.fillStyle = `rgba(40,60,90,${0.16 * clamp(k)})`; g.fillRect(0, 0, W, H);
    g.strokeStyle = `rgba(200,225,255,${0.55 * clamp(k)})`; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 170; i++) { const sp = 0.7 + ((i * 0.618) % 1) * 0.6, x0 = (i * 97.3) % (W + 200), y = ((i * 211.7) % (H + 80) + t * 1500 * sp) % (H + 80) - 40, x = ((x0 - t * 260) % (W + 200) + W + 200) % (W + 200) - 20;
      g.moveTo(x, y); g.lineTo(x - 9, y + 34 * sp); } g.stroke(); g.restore(); });   // the game's rain tint (line 2074)
  const confetti = (lt, k = 1, n = 90) => kit.draw((g) => { g.save(); const cols = ["#ff5a8a", "#ffd23f", "#5ac8ff", "#7ee05a", "#ff9a3c", "#c77dff"]; for (let i = 0; i < n; i++) { const x = hsh(i) * W + Math.sin(lt * 2 + i) * 30, sp = 0.6 + hsh(i, 2), y = ((hsh(i, 3) * H * 1.2 + lt * 480 * sp) % (H + 80)) - 40;
      if (y > H * 0.74) continue; g.save(); g.globalAlpha = k; g.translate(x, y); g.rotate(lt * 3 + i); g.fillStyle = cols[i % 6]; g.fillRect(-10, -6, 20, 12); g.restore(); } g.restore(); });
  const R0 = (o = {}) => ({ fx: { grain: 0, vignette: 0.16, ...(o.fx || {}) }, post: o.post || {}, capY: o.capY ?? H * 0.82, exposure: o.exposure });

  // ------------------------------------------------------------------ poses
  const P = (c, o) => c.pose({ expr: "smile", ...o });
  const kid = (o) => P(remy, { scale: KID, ...o });
  // the queen on her stump throne: hips on the cushion, legs forward
  const SEAT = THRONE.clone().add(V(0, 0.2, 0.06));
  const sitQ = (o = {}) => kid({ pos: SEAT, face: 0, legs: [-1.45, -1.45], armL: [0.5, 0.35], armR: [0.5, 0.35], ...o });
  const upArms = { armL: [2.75, 0.15], armR: [2.75, 0.15] }, clapArms = (t) => ({ armL: [1.35, -0.45 - 0.25 * Math.abs(Math.sin(t * 9))], armR: [1.35, -0.45 - 0.25 * Math.abs(Math.sin(t * 9))] });
  const hold = (c, p, i = 1, d = V(0, -0.08, 0)) => { const h = c.handW(i); p.visible = true; p.position.copy(h.add(d)); };
  const henAt = (h, pos, face, t, o = {}) => h.pose({ pos, face, t, peck: o.peck ?? Math.max(0, Math.sin(t * 5 + pos.x * 3)) * 0.6, ...o });
  // the fields and the farm's state for a time in the story
  const farm = (st) => { G.show("mill", st.mill ?? null); G.show("coop", st.coop ?? null); G.show("run", st.coop ?? null); G.show("bakery", st.bakery ?? null); G.show("land", st.land ?? null); G.show("sale", st.land == null ? true : null);
    G.setFence(st.fence ?? 11.6); G.setClouds(st.clouds ?? 1); G.setFair(st.fair ?? 0); G.setTrough(st.trough ?? false); };
  const HUDS = { lvl: 1, coins: 60, gems: 15, xp: 0, xpT: "0 / 12" };

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. Meet Queen Remy. Ruler of the tiniest kingdom in the world. / One little hut. Six empty fields. And three villagers.
    hook(lt, sh) {
      const cam = use(G), D = sh.dur, wt = wordAt(sh, "h1", /^tiniest/i, 0.6) - 0.25, w2 = sh.L("h2");
      const wh = wordAt(sh, "h2", /^hut/i, 0.2), wf = wordAt(sh, "h2", /^fields/i, 0.5), wv = wordAt(sh, "h2", /^villagers/i, 0.85);
      farm({}); G.focus(V(0, 0, -2), 22);
      const pull = eo(clamp((lt - wt) / 1.3)), k2 = ease(clamp((lt - wt) / (D - wt)));
      const proud = lt < wt ? "smug" : lt < w2 ? "grin" : "smile";
      sitQ({ t: lt, expr: proud, armR: lt < wt ? [1.0, -0.2] : [0.5, 0.35], nod: lt < wt ? -0.08 : 0, look: lt < wt ? [0, 0] : [0, 0.2] });
      // the three villagers, bowing low to their queen, then waving as they're counted
      const vb = (c, p, f, i) => { const on = lt > wv; P(c, { pos: p, face: f, t: lt, lean: on ? 0 : 0.42, nod: on ? 0 : 0.35, expr: on ? "grin" : "smile", ...(on ? { armR: [2.5 + Math.sin(lt * 9 + i) * 0.25, 0.2] } : { armL: [0.3, 0.1], armR: [0.3, 0.1] }) }); };
      vb(fern, THRONE.clone().add(V(-1.8, 0, 0.8)), 1.6, 0); vb(otto, THRONE.clone().add(V(1.9, 0, 0.7)), -1.6, 1); vb(mabel, THRONE.clone().add(V(3.0, 0, -0.3)), -1.4, 2);
      // close on the crowned face, then a big pull back and up: the whole kingdom is one hut and six empty fields
      const near = V(0.15, 1.95, 4.4), far = V(3.4, 10.5, 13.0);
      const cp = THRONE.clone().add(near.clone().lerp(far, pull)).add(V(-1.2 * k2, 0.4 * k2, -0.8 * k2)), lk = THRONE.clone().add(V(lerp(0, 1.4, pull), lerp(1.35, 0.2, pull), lerp(0, -3.4, pull)));
      aim(cam, cp, lk, lerp(38, 48, pull));
      if (lt < wt) label([W / 2, H * 0.24], "QUEEN REMY", lt / 0.25, "#ffd23f", 120, 0, wt - 0.05);
      // the kingdom, counted (a bevelled 2000s panel)
      const items = [["HUT", "1", wh], ["EMPTY FIELDS", "6", wf], ["VILLAGERS", "3", wv]];
      const pa = lt - (wt + 0.6); if (pa > 0) kit.draw((g) => { const s = 0.7 + 0.3 * back(clamp(pa / 0.25)); g.save(); g.globalAlpha = clamp(pa * 5); g.translate(W / 2, 330); g.scale(s, s);
        pill(g, -380, -150, 760, 300 + 0, 36, "#fff6e4", WOOD, 8); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `400 62px ${FONT}`; g.fillStyle = "#c8902e"; g.lineWidth = 8; g.strokeStyle = INKC; g.strokeText("THE KINGDOM", 0, -96); g.fillText("THE KINGDOM", 0, -96);
        items.forEach(([nm, n, at], i) => { const y = -20 + i * 66, ak = clamp((lt - at + 0.1) / 0.2); g.globalAlpha = clamp(pa * 5) * (ak > 0 ? 1 : 0.35); g.textAlign = "left"; g.font = "900 46px Nunito"; g.fillStyle = INKC; g.fillText(nm, -320, y);
          g.textAlign = "right"; g.font = `400 ${56 * (ak > 0 ? 0.8 + 0.2 * back(ak) : 1)}px ${FONT}`; g.fillStyle = ak > 0 ? "#e8503a" : "#c8b8a0"; g.fillText(ak > 0 ? n : "?", 320, y + 4); });
        g.restore(); });
      return R0({ capY: H * 0.82 });
    },
    // 2. This is Tiny Kingdom. Farm, build, and grow! (the game's logo and tag line, line 246-247)
    intro(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); farm({}); G.focus(V(0, 0, -2), 22);
      kid({ pos: THRONE.clone().add(V(0.3, 0, 1.3)), face: 0.15, t: lt, expr: "grin", armR: [2.6 + Math.sin(lt * 8) * 0.25, 0.2], armL: [0.3, 0.1] });
      P(fern, { pos: THRONE.clone().add(V(-1.9, 0, 1.4)), face: 0.4, t: lt, expr: "smile", armR: [2.5 + Math.sin(lt * 7) * 0.2, 0.2] });
      P(otto, { pos: THRONE.clone().add(V(2.1, 0, 0.9)), face: -0.3, t: lt, expr: "grin", armL: [2.5 + Math.sin(lt * 8 + 1) * 0.2, 0.2] });
      P(mabel, { pos: THRONE.clone().add(V(3.4, 0, 1.9)), face: -0.5, t: lt, expr: "smile", armR: [1.2, -0.3] });
      const a = lerp(-0.35, 0.05, k); aim(cam, THRONE.clone().add(V(Math.sin(a) * 11 + 1.2, lerp(4.6, 4.2, k), Math.cos(a) * 11 + 1)), THRONE.clone().add(V(1.0, 2.6, 0)), 46);
      HUDS.lvl = 1; hud({ ...HUDS, a: clamp((lt - 0.4) / 0.2) });
      const tt = clamp((lt - 0.05) / 0.3); if (tt > 0) kit.draw((g) => { const s = 0.6 + 0.4 * back(tt); g.save(); g.translate(W / 2, 470); g.scale(s, s); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
        g.font = `400 140px ${FONT}`; g.lineWidth = 30; g.strokeStyle = "#7a4e26"; g.strokeText("TINY", 0, -100); g.fillStyle = "#ffffff"; g.fillText("TINY", 0, -100);
        g.save(); g.rotate(-0.05); g.font = `400 190px ${FONT}`; g.lineWidth = 36; g.strokeText("KINGDOM", 0, 60); g.fillStyle = "#ffd23f"; g.fillText("KINGDOM", 0, 60); g.restore(); g.restore(); });
      const tg = lt - wordAt(sh, "s1", /^farm/i, 0.55) + 0.1; if (tg > 0) kit.draw((g) => { g.save(); g.globalAlpha = clamp(tg * 5); g.font = "900 46px Nunito"; const s = "Farm · Build · Grow", w = g.measureText(s).width + 80; pill(g, W / 2 - w / 2, 670, w, 80, 40, "#fff6e4", WOOD, 6); g.fillStyle = INKC; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, W / 2, 712); g.restore(); });
      return R0({ capY: H * 0.84 });
    },
    // 3. Royal order number one: plant wheat. It's ready in twenty seconds. (a sprout in every field, the timer, ripe gold)
    plant(lt, sh) {
      const cam = use(G), D = sh.dur, wp = wordAt(sh, "s2", /^plant/i, 0.4), wr = wordAt(sh, "s2", /^ready/i, 0.6), w20 = wordAt(sh, "s2", /^twenty/i, 0.75) - 0.05;
      farm({}); G.focus(FIELD[1], 14);
      // she taps along the back row then the front row; each field gets its sprout as she passes; then time runs
      const order = [0, 1, 2, 5, 4, 3], g0 = w20 + 0.1, gk = clamp((lt - g0) / Math.max(0.6, D - g0 - 0.5));
      order.forEach((fi, j) => { const tp = wp + 0.05 + j * 0.16; G.setField(fi, lt > tp ? "wheat" : null, lt > tp ? (lt > g0 ? gk : 0) : 0, { t: lt }); });
      const kp = path([FIELD[0].clone().add(V(-0.2, 0, 0.95)), FIELD[1].clone().add(V(0, 0, 0.95)), FIELD[2].clone().add(V(0, 0, 0.95))], clamp((lt - wp + 0.2) / 1.2));
      const ripe = gk >= 1;
      kid({ pos: kp, face: lt < wp + 1.0 ? Math.PI / 2 - 0.4 : 0.2, t: lt, walk: lt > wp - 0.2 && lt < wp + 1.0 ? 1 : 0, expr: ripe ? "joy" : lt > wp ? "determined" : "grin",
        ...(ripe ? { ...upArms, jump: Math.abs(Math.sin((lt - g0) * 8)) * 0.15 } : lt < wp ? { armR: [2.6, 0.1] } : { armR: [1.3 + Math.sin(lt * 14) * 0.3, -0.2] }) });
      P(mabel, { pos: FIELD[2].clone().add(V(0.25, 0, -1.4)), face: -0.4, t: lt, expr: ripe ? "wow" : "smile", ...(ripe ? clapArms(lt) : {}) });
      const k = ease(clamp(lt / D)); aim(cam, FIELD[4].clone().add(V(lerp(-0.3, 0.1, k), lerp(4.4, 4.0, k), lerp(9.0, 8.4, k))), FIELD[4].clone().add(V(0, 0.5, -0.6)), 50);
      HUDS.coins = 60; hud({ ...HUDS, xp: ripe ? 0.25 : 0, xpT: ripe ? "3 / 12" : "0 / 12" });
      if (lt < wp - 0.1) banner("ROYAL ORDER #1", null, lt + 0.05, 390, "#ffd23f", wp - 0.1, 108);
      if (lt > wp + 0.05 && lt < g0 - 0.12) label([W / 2, 370], "PLANT WHEAT!", (lt - wp - 0.05), "#ffffff", 104, 0, g0 - 0.12 - (wp + 0.05));
      if (lt > g0 && !ripe) timerPop(FIELD[1].clone().add(V(0, 1.5, 0)), `${Math.max(1, Math.ceil(20 * (1 - gk)))}s`, (lt - g0));
      if (ripe) { label([W / 2, 370], "READY!", (lt - g0 - (D - g0 - 0.5)) , "#ffd23f", 120); for (const fi of [0, 1, 2]) kit.sparkle(FIELD[fi].clone().add(V(0, 0.9, 0)), lt, 0.8, 90); }
      return R0({ capY: H * 0.84 });
    },
    // 4. Villagers pin orders on the Order Board. Fill them, and the coins roll in.
    board(lt, sh) {
      const cam = use(G), D = sh.dur, wf = wordAt(sh, "s3", /^fill/i, 0.55), wc = wordAt(sh, "s3", /^coins/i, 0.8) - 0.1;
      farm({}); G.focus(BOARD, 14); for (let i = 0; i < 6; i++) G.setField(i, i < 3 ? null : "wheat", 1, { t: lt });
      const done = lt > wf + 0.35;
      G.setBoard([{ icon: "wheat", n: 4, c: 16, done }, { icon: "corn", n: 2, c: 13 }, { icon: "wheat", n: 6, c: 22, done: lt > wc + 0.25 }]);
      // Otto pins a new order; Remy runs up with an armful of wheat
      P(otto, { pos: BOARD.clone().add(V(-1.1, 0, 1.3)), face: lt < wf ? Math.PI - 0.6 : 0.5, t: lt, expr: "smile", armR: lt < wf ? [2.6, -0.1] : [0.3, 0.1], armL: [0.3, 0.1] });
      const rp = path([BOARD.clone().add(V(2.6, 0, 4.4)), BOARD.clone().add(V(1.1, 0, 1.7))], clamp((lt - 0.2) / (wf - 0.2)));
      const at = lt > wf;
      kid({ pos: rp, face: at ? (lt > wf + 0.35 ? 0.2 : -1.9) : yawTo(rp, BOARD), t: lt, run: !at, expr: lt > wc ? "joy" : "grin", ...(at ? (lt > wc ? upArms : { armL: [1.4, -0.3], armR: [1.4, -0.3] }) : { armL: [1.3, -0.3], armR: [1.3, -0.3] }) });
      if (lt < wf + 0.4) { const a = remy.handW(0), b = remy.handW(1); sheaf.visible = true; sheaf.position.copy(a.add(b).multiplyScalar(0.5).add(V(0, -0.25, 0.05))); sheaf.rotation.set(0.25, 0, 0.2); sheaf.scale.setScalar(1.0); }
      const k = ease(clamp(lt / D)); aim(cam, BOARD.clone().add(V(lerp(0.4, 0.2, k), lerp(2.3, 2.2, k), lerp(9.4, 8.8, k))), BOARD.clone().add(V(0.1, 1.45, 0.6)), 50);
      const c1 = lt > wf + 0.35 + 0.55 ? 16 : 0, c2 = lt > wc + 0.25 + 0.55 ? 22 : 0;
      HUDS.coins = 60 + c1 + c2; hud({ ...HUDS, xp: 0.25 + (c1 ? 0.3 : 0) + (c2 ? 0.35 : 0), xpT: `${3 + (c1 ? 4 : 0) + (c2 ? 5 : 0)} / 12`, coinPop: lt - (c2 ? wc + 0.8 : wf + 0.9) });
      if (lt > wf + 0.35) { coinFly(BOARD.clone().add(V(-0.8, 2.2, 0)), lt - wf - 0.35); floatT(BOARD.clone().add(V(-0.8, 2.8, 0)), "+16", lt - wf - 0.35, "#ffd23f"); }
      if (lt > wc + 0.25) { coinFly(BOARD.clone().add(V(1.0, 2.2, 0)), lt - wc - 0.25); floatT(BOARD.clone().add(V(1.0, 2.8, 0)), "+22", lt - wc - 0.25, "#ffd23f"); }
      if (lt < wf - 0.1) label([W / 2, 400], "ORDER BOARD", (lt - 0.15), "#ffffff", 100, 0, wf - 0.1 - 0.15 + 0.15);
      return R0({ capY: H * 0.84 });
    },
    // 5. Level up, and new things unlock. A Feed Mill! A Chicken Coop! (the level card; the mill pops in; the coop pops in)
    level(lt, sh) {
      const cam = use(G), D = sh.dur, wm = wordAt(sh, "s4", /^feed/i, 0.6) - 0.1, wcp = wordAt(sh, "s4", /^chicken/i, 0.8) - 0.1;
      G.focus(V(-5, 0, 0), 18); for (let i = 0; i < 6; i++) G.setField(i, null);
      farm({ mill: lt - wm, coop: lt - wcp });
      HUDS.lvl = 2; HUDS.coins = 98 + 30; HUDS.gems = 16;
      if (lt < wm) {   // Remy jumps for joy; the level card
        kid({ pos: THRONE.clone().add(V(0.6, 0, 1.6)), face: 0.2, t: lt, ...upArms, expr: "joy", jump: Math.abs(Math.sin(lt * 7)) * 0.3 });
        P(fern, { pos: THRONE.clone().add(V(-1.4, 0, 1.0)), face: 0.6, t: lt, expr: "grin", ...clapArms(lt) });
        aim(cam, THRONE.clone().add(V(0.9, 2.1, 7.6)), THRONE.clone().add(V(0.4, 2.45, 1.2)), 44);
        hud({ ...HUDS, xp: 0.05, xpT: "0 / 46", lvlPop: lt - 0.2 }); levelCard(2, lt + 0.05, wm - 0.02, { unl: [["mill", "Feed Mill"], ["coop", "Coop"]], y: 640 });
        return R0({ capY: H * 0.84 }); }
      // then the two new buildings, popping in
      const u = sm(wcp - 0.45, wcp - 0.05, lt), lp = MILL.clone().lerp(COOP.clone().add(V(0.7, 0, 0)), u);
      kid({ pos: V(-4.6, 0, 0.6), face: lerp(-1.0, -0.6, u), t: lt, expr: "wow", armL: [1.6, 0.6], armR: [1.6, 0.6] });
      P(otto, { pos: V(-3.0, 0, -1.0), face: -1.6, t: lt, expr: "grin", ...clapArms(lt) });
      for (let i = 0; i < 3; i++) { const ha = lt - wcp - 0.15 - i * 0.12; if (ha > 0) henAt(hens[i], RUN.clone().add(V(-0.7 + i * 0.8, 0, 0.2 + (i % 2) * 0.5)), 0.4 - i * 0.3, lt, { hop: Math.max(0, Math.sin(Math.min(ha, 0.6) / 0.6 * Math.PI)) * 0.5, flap: ha < 0.6 ? 1 : 0, peck: 0, expr: "happy" }); }
      aim(cam, lp.clone().add(V(lerp(3.2, 2.6, u), lerp(3.0, 3.6, u), lerp(7.6, 9.8, u))), lp.clone().add(V(lerp(0, 0.2, u), 1.3, 0)), 46);
      hud({ ...HUDS, xp: 0.05, xpT: "0 / 46" });
      if (lt < wcp - 0.12) label([W / 2, 400], "FEED MILL!", lt - wm, "#ffd23f", 112);
      else label([W / 2, 400], "CHICKEN COOP!", lt - wcp + 0.05, "#ffd23f", 104);
      return R0({ capY: H * 0.84 });
    },
    // 6. Then Granny Fern asked for eggs, to bake a treat for the whole village. (her own words, line 627; her request, line 628)
    fern(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)); farm({ mill: true, coop: true }); G.focus(THRONE, 14);
      const fp = path([THRONE.clone().add(V(-4.0, 0, 3.0)), THRONE.clone().add(V(-1.4, 0, 1.9))], clamp(lt / 1.1)), walking = lt < 1.1;
      P(fern, { pos: fp, face: walking ? 1.2 : 0.75, t: lt, walk: walking ? 0.8 : 0, expr: "smile", armR: walking ? undefined : [1.3 + Math.sin(lt * 4) * 0.1, -0.35], tilt: walking ? 0 : 0.08 });
      kid({ pos: THRONE.clone().add(V(0.3, 0, 2.2)), face: -1.0, t: lt, expr: lt > D * 0.7 ? "determined" : "smile", nod: lt > D * 0.72 ? Math.max(0, Math.sin((lt - D * 0.72) * 10)) * 0.25 : 0 });
      henAt(hens[0], THRONE.clone().add(V(-2.6, 0, 3.6)), 0.8, lt, { expr: "plain" });
      aim(cam, THRONE.clone().add(V(lerp(-0.4, -0.6, k), 2.1, lerp(10.6, 10.0, k))), THRONE.clone().add(V(-0.6, 1.25, 2.0)), 40);
      hud({ ...HUDS, xp: 0.1, xpT: "4 / 46" });
      dialog("Granny Fern", "My old hens always laid the best eggs. Could you bring me some?", lt - 0.25, { y: 236, type: clamp((lt - 0.3) / 1.4), chips: lt > 1.6 ? [["egg", "x3"], ["wheat", "x6"]] : null });
      return R0({ capY: H * 0.84 });
    },
    // 7. But the hens were hungry. And the chicken feed was all gone. (the game's toast, line 2303; an empty sack)
    hungry(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wg = wordAt(sh, "s6", /^gone/i, 0.85) - 0.35;
      farm({ mill: true, coop: true, trough: false }); G.focus(RUN, 12);
      const hp = [V(-0.5, 0, 0.3), V(0.4, 0, 0.8), V(1.2, 0, 0.1)];
      hens.forEach((h, i) => henAt(h, RUN.clone().add(hp[i]), 0.2 - i * 0.35 + Math.sin(lt * 2 + i) * 0.1, lt, { peck: 0, expr: "sad", nod: 0.3, tilt: (i - 1) * 0.15 }));
      // Remy shakes the empty sack upside down: nothing
      const shk = lt > wg ? Math.sin((lt - wg) * 22) * 0.12 : 0;
      kid({ pos: RUN.clone().add(V(2.5, 0, 1.5)), face: -0.6, t: lt, expr: lt > wg ? "sad" : "worried", armL: [0.3, 0.1], armR: [1.0 + shk, -0.5], look: [0, -0.3] });
      { const a = remy.handW(1); empty.visible = true; empty.position.copy(a.add(V(0, -0.32, 0.05))); empty.rotation.set(Math.PI + shk * 2, 0, 0.2); empty.scale.setScalar(0.85); }
      P(fern, { pos: RUN.clone().add(V(1.0, 0, -1.6)), face: -0.2, t: lt, expr: "worried", armL: [1.1, 0.1], armR: [1.1, 0.1] });
      aim(cam, RUN.clone().add(V(lerp(1.4, 1.3, k), lerp(2.6, 2.5, k), lerp(8.8, 8.3, k))), RUN.clone().add(V(1.3, 0.8, 0.4)), 50);
      hud({ ...HUDS, xp: 0.1, xpT: "4 / 46" });
      toast("Your Chickens are hungry!", "Make Chicken Feed at the Feed Mill.", lt - 0.05, 99, "feed", 300);
      hens.forEach((h, i) => { if (i === 1) want(h.headTop(), "feed", lt - 0.3, true); });
      if (lt > wg + 0.15) label([W / 2, 440], "FEED: 0", (lt - wg - 0.15), "#ef4a3a", 110);
      return R0({ capY: H * 0.84 });
    },
    // 8. Then, the rain came. Bad luck? Nope! Rain makes crops grow faster. (the weather chip, line 2675; the fields shoot up)
    rain(lt, sh) {
      const cam = use(G), D = sh.dur, wb = wordAt(sh, "s7", /^bad/i, 0.35) - 0.05, wn = wordAt(sh, "s7", /^nope/i, 0.5) - 0.1, wm = wordAt(sh, "s7", /^makes/i, 0.6) - 0.15;
      farm({ mill: true, coop: true }); G.focus(FIELD[1], 14);
      const rk = clamp(lt / 0.9); G.setRain(rk, lt, FIELD[1].clone().add(V(0, 0, 3)));
      const gk = clamp((lt - wm) / (D - wm - 0.25));
      for (let i = 0; i < 6; i++) G.setField(i, i % 2 ? "corn" : "wheat", lt > wn ? Math.max(0.13, gk) : 0.05, { t: lt, wet: rk > 0.5 });
      const look = lt < wn ? [0, -0.8] : [0, 0];
      kid({ pos: FIELD[3].clone().add(V(0.1, 0, 1.8)), face: lt < wn ? 0.25 : 0.45, t: lt, expr: lt < wb ? "worried" : lt < wn ? "sad" : "grin", look, nod: lt < wn ? -0.35 : 0,
        ...(lt > wn ? { armR: [2.6, 0.2], armL: [0.3, 0.1], jump: lt < wn + 0.3 ? Math.sin((lt - wn) / 0.3 * Math.PI) * 0.25 : 0 } : { armL: [0.3, 0.1], armR: [0.3, 0.1] }) });
      P(otto, { pos: FIELD[5].clone().add(V(-0.6, 0, 1.9)), face: -0.45, t: lt, expr: lt < wn ? "sad" : "wow", nod: lt < wn ? -0.3 : 0, armL: [2.3, 0.6], armR: [2.3, 0.6] });
      const k = ease(clamp(lt / D)); aim(cam, FIELD[4].clone().add(V(lerp(-0.2, 0.1, k), lerp(3.6, 3.3, k), lerp(10.6, 10.0, k))), FIELD[4].clone().add(V(0, 0.8, 0.2)), 50);
      tint(rk, lt); hud({ ...HUDS, xp: 0.1, xpT: "4 / 46" });
      if (lt > 0.5) chip(lt > wm - 0.05 ? "Rain: crops grow faster" : "Rain", lt > wm - 0.05 ? (lt - wm + 0.05) : lt - 0.5, 214);
      if (lt > wb && lt < wn - 0.06) label([W / 2, 470], "BAD LUCK?", lt - wb, "#9ad0ff", 110);
      if (lt > wn && lt < wm - 0.08) label([W / 2, 470], "NOPE!", lt - wn, "#ffd23f", 140);
      if (lt > wm) label([W / 2, 470], "GROW FASTER!", lt - wm, "#7ee05a", 110);
      return R0({ capY: H * 0.84 });
    },
    // 9. Wheat and corn, into the Feed Mill. Chicken feed! Happy hens. Eggs! (chicken feed = 2 wheat + 1 corn, makes 3: line 373)
    mill(lt, sh) {
      const cam = use(G), D = sh.dur, wcf = wordAt(sh, "s8", /^chicken/i, 0.4) - 0.1, wh = wordAt(sh, "s8", /^happy/i, 0.65) - 0.1, we = wordAt(sh, "s8", /^eggs/i, 0.88) - 0.1;
      farm({ mill: true, coop: true, trough: lt > wh - 0.2 }); for (let i = 0; i < 6; i++) G.setField(i, i % 2 ? "corn" : "wheat", 1, { t: lt });
      if (lt < wh - 0.15) {   // at the mill: toss, grind, three sacks pop out
        G.focus(MILL, 12); G.millWheel.rotation.x = lt * (lt > 0.9 ? 6 : 1);
        const mp = MILL.clone(), kp = mp.clone().add(V(2.9, 0, 0.9)), toss = clamp((lt - 0.35) / 0.55);
        kid({ pos: kp, face: lt > wcf ? 0.7 : yawTo(kp, mp) + 0.5, t: lt, expr: lt > wcf ? "joy" : "determined", ...(lt < 0.35 ? { armL: [1.3, -0.3], armR: [1.3, -0.3] } : lt < 0.9 ? { armL: [2.7, -0.1], armR: [2.7, -0.1] } : lt > wcf ? upArms : {}) });
        const top = mp.clone().add(V(0.15, 4.3, 0.1));
        if (lt < 0.35) { const a = remy.handW(0), b = remy.handW(1), m = a.add(b).multiplyScalar(0.5); sheaf.visible = true; sheaf.position.copy(m.clone().add(V(-0.15, -0.1, 0))); sheaf.scale.setScalar(0.8); cob.visible = true; cob.position.copy(m.clone().add(V(0.2, 0.05, 0.1))); }
        else if (toss < 1) { const st = kp.clone().add(V(0, 1.9, 0)); sheaf.visible = cob.visible = true; sheaf.position.copy(st.clone().lerp(top, toss).add(V(0, Math.sin(toss * Math.PI) * 1.6, 0))); sheaf.rotation.set(toss * 6, 0, 0); cob.position.copy(st.clone().lerp(top, clamp(toss * 1.1)).add(V(0.3, Math.sin(toss * Math.PI) * 1.9, 0))); cob.rotation.set(0, 0, toss * 8); }
        sacks.forEach((s, i) => { const a = lt - wcf - i * 0.12; if (a < 0) return; s.visible = true; const p0 = mp.clone().add(V(1.2, 0.5, 1.0)), p1 = mp.clone().add(V(1.0 + i * 0.7, 0, 2.4 - i * 0.1)), u = clamp(a / 0.45);
          s.position.copy(p0.clone().lerp(p1, u).add(V(0, Math.sin(u * Math.PI) * 1.0, 0))); s.scale.setScalar(Math.max(0.01, popK(a)) * 1.2); s.rotation.y = i; });
        const k = ease(clamp(lt / wh)); aim(cam, mp.clone().add(V(lerp(6.6, 6.1, k), lerp(2.7, 2.5, k), lerp(8.0, 7.5, k))), mp.clone().add(V(1.6, 1.9, 0.9)), 46);
        hud({ ...HUDS, xp: 0.2, xpT: "9 / 46" });
        if (lt > wcf) label([W / 2, 420], "CHICKEN FEED x3", lt - wcf, "#ffd23f", 96);
        return R0({ capY: H * 0.84 }); }
      // at the run: happy hens peck the full trough; eggs pop out
      G.focus(RUN, 12); const l = lt - wh;
      const hp = [V(-0.6, 0, -0.35), V(0.35, 0, -0.3), V(1.2, 0, -0.35)];
      hens.forEach((h, i) => henAt(h, RUN.clone().add(hp[i]), Math.PI + 0.15 * (i - 1), lt, { peck: Math.max(0, Math.sin(lt * 9 + i * 2)) * 0.9, expr: "happy", hop: lt > we && lt < we + 0.25 ? Math.sin((lt - we) / 0.25 * Math.PI) * 0.3 : 0 }));
      eggs.forEach((e, i) => { const a = lt - we - i * 0.1; if (a < 0 || i > 2) return; e.visible = true; e.position.copy(RUN.clone().add(hp[i]).add(V(0, 0, 0.75))); e.scale.setScalar(Math.max(0.01, popK(a)) * 1.6); });
      kid({ pos: RUN.clone().add(V(2.3, 0, 0.6)), face: -0.8, t: lt, expr: lt > we ? "joy" : "grin", ...(lt > we ? upArms : clapArms(lt)) });
      aim(cam, RUN.clone().add(V(1.3, 2.5, 7.4)), RUN.clone().add(V(1.3, 0.7, -0.1)), 50);
      hud({ ...HUDS, xp: 0.3, xpT: "13 / 46" });
      if (lt < we - 0.1) { floatT(hens[0].headTop().add(V(0, 0.3, 0)), "Yum!", l, "#ffe070", 80); floatT(hens[2].headTop().add(V(0, 0.3, 0)), "Yum!", l - 0.25, "#ffe070", 80); }
      if (lt > we) { label([W / 2, 430], "EGGS!", lt - we, "#ffffff", 130); kit.sparkle(RUN.clone().add(V(0.3, 0.6, 0.6)), lt, 1, 170); }
      return R0({ capY: H * 0.84 });
    },
    // 10. Granny Fern baked her treat, and the whole village cheered. (her thanks and reward, line 628)
    treat(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wc = wordAt(sh, "s9", /^cheered/i, 0.8) - 0.15; farm({ mill: true, coop: true, trough: true }); G.focus(THRONE, 14);
      P(fern, { pos: THRONE.clone().add(V(-0.9, 0, 1.9)), face: 0.25, t: lt, expr: "joy", armL: [1.35, -0.3], armR: [1.35, -0.3] });
      { const a = fern.handW(0), b = fern.handW(1); pie.visible = true; pie.position.copy(a.add(b).multiplyScalar(0.5).add(V(0, 0.02, 0.12))); pie.scale.setScalar(1.0); }
      const ch = lt > wc;
      kid({ pos: THRONE.clone().add(V(0.6, 0, 2.3)), face: -0.35, t: lt, expr: "joy", ...(ch ? { ...upArms, jump: Math.abs(Math.sin((lt - wc) * 8)) * 0.18 } : { armR: [1.3, -0.2] }) }); if (!ch) hold(remy, basket, 1, V(0, -0.3, 0.05));
      P(otto, { pos: THRONE.clone().add(V(2.4, 0, 1.3)), face: -0.6, t: lt, expr: ch ? "laugh" : "grin", ...(ch ? upArms : clapArms(lt)), jump: ch ? Math.abs(Math.sin((lt - wc) * 7 + 1)) * 0.2 : 0 });
      P(mabel, { pos: THRONE.clone().add(V(-2.7, 0, 1.0)), face: 0.7, t: lt, expr: ch ? "laugh" : "grin", ...(ch ? upArms : clapArms(lt + 0.3)), jump: ch ? Math.abs(Math.sin((lt - wc) * 7 + 2)) * 0.2 : 0 });
      hens.forEach((h, i) => henAt(h, THRONE.clone().add(V([-3.4, 3.4, 1.9][i], 0, [2.0, 2.4, 3.0][i])), [0.6, -0.6, -0.3][i], lt, { expr: "happy", hop: ch ? Math.abs(Math.sin((lt - wc) * 8 + i)) * 0.25 : 0, flap: ch ? 1 : 0, peck: 0 }));
      aim(cam, THRONE.clone().add(V(lerp(0.1, -0.1, k), lerp(2.0, 1.9, k), lerp(9.4, 8.6, k))), THRONE.clone().add(V(-0.1, 1.5, 2.0)), 42);
      const paid = lt > 1.0; HUDS.coins = paid ? 188 : 128; HUDS.gems = paid ? 18 : 16;
      hud({ ...HUDS, xp: paid ? 0.62 : 0.3, xpT: paid ? "28 / 46" : "13 / 46", coinPop: lt - 1.0 });
      if (ch) confetti(lt - wc, 1, 70);
      dialog("Granny Fern", "Wonderful! You have a real farmer's heart.", lt - 0.1, { y: 236, chips: lt > 0.7 ? [["coin", "+60"], ["gem", "+2"]] : null });
      if (paid) coinFly(fern.headTop(), lt - 0.45);
      return R0({ capY: H * 0.84 });
    },
    // 11. Level by level, the kingdom grew. More land. A bakery. A whole forest! (expand line 1074; toast line 2321; Bakery
    //     line 380; Whisper Forest line 290, its clouds clearing)
    grow(lt, sh) {
      const cam = use(G), D = sh.dur, wl = wordAt(sh, "s10", /^land/i, 0.45) - 0.25, wb = wordAt(sh, "s10", /^bakery/i, 0.65) - 0.15, wf = wordAt(sh, "s10", /^forest/i, 0.88) - 0.3;
      const landA = lt - wl, fx = lerp(11.6, 19.6, eo(clamp(landA / 0.5))), ck = 1 - clamp((lt - wf + 0.35) / 0.6);
      farm({ mill: true, coop: true, trough: true, land: lt > wl ? landA : null, fence: lt > wl ? fx : 11.6, bakery: lt > wb ? lt - wb : null, clouds: ck }); G.focus(V(0, 0, -2), 34);
      for (let i = 0; i < 6; i++) G.setField(i, i % 2 ? "corn" : "wheat", 1, { t: lt });
      kid({ pos: THRONE.clone().add(V(0.4, 0, 1.6)), face: lerp(0.2, -0.6, sm(wf - 0.4, wf, lt)), t: lt, expr: "joy", ...upArms, jump: Math.abs(Math.sin(lt * 6)) * 0.2 });
      P(otto, { pos: V(-12.4, 0, -2.2), face: 1.3, t: lt, expr: "grin", armR: [2.6 + Math.sin(lt * 9) * 0.25, 0.2], visible: lt > wf + 0.2 });
      P(mabel, { pos: V(6.2, 0, 4.0), face: -0.5, t: lt, expr: "grin", ...clapArms(lt) });
      hens.forEach((h, i) => henAt(h, RUN.clone().add(V(-0.7 + i * 0.75, 0, 0.2)), 0.2, lt, { expr: "happy" }));
      // a high wide shot that drifts from the new land on the right to the forest on the left
      const ua = sm(0, wf - 0.6, lt), ub = sm(wf - 0.6, wf + 0.1, lt), cx = lerp(lerp(1.5, 5.0, ua), -6.5, ub), lx = lerp(lerp(3.5, 7.2, ua), -13.5, ub);
      aim(cam, V(cx, lerp(lerp(13.5, 14.5, ua), 12.5, ub), lerp(lerp(15.5, 19.0, ua), 14.5, ub)), V(lx, 0.5, lerp(lerp(-3.2, -0.6, ua), -4.0, ub)), 46);
      const lv = lt < wl - 0.3 ? 2 : lt < wb - 0.1 ? 3 : 4; HUDS.lvl = lv; HUDS.gems = 18 + (lv - 2); HUDS.coins = 188 - (lt > wl ? 120 : 0) - (lt > wb ? 60 : 0) + Math.floor(lt * 40);
      hud({ ...HUDS, xp: 0.2 + 0.1 * Math.sin(lt * 3), xpT: "", lvlPop: Math.min(Math.abs(lt - 0.25), Math.abs(lt - wl + 0.3), Math.abs(lt - wb + 0.1)) * (lt > 0.25 ? 1 : 1) });
      if (lt > wl && lt < wb - 0.1) toast("Your farm got bigger!", "More room for fields and buildings.", lt - wl, wb - 0.1 - wl, null, 320);
      if (lt > wb && lt < wf - 0.1) label(BAKERY.clone().add(V(0, 4.4, 0)), "BAKERY!", lt - wb, "#ff8ac0", 100, -20);
      if (lt > wf) banner("WHISPER FOREST", "is open!", lt - wf, 420, "#7ee05a", 99, 100);
      return R0({ capY: H * 0.84 });
    },
    // 12. So at the Blossom Fair, the villagers threw a party. Just for her. (the spring festival, line 673; the Balloon Arch, line 597)
    party(lt, sh) {
      const cam = use(G), D = sh.dur, k = ease(clamp(lt / D)), wj = wordAt(sh, "s11", /^just/i, 0.75) - 0.1, wp = wordAt(sh, "s11", /^party/i, 0.55) - 0.2;
      farm({ mill: true, coop: true, trough: true, land: true, fence: 19.6, bakery: true, clouds: 0, fair: 0.2 + lt }); G.focus(THRONE, 14);
      for (let i = 0; i < 6; i++) G.setField(i, i % 2 ? "corn" : "wheat", 1, { t: lt });
      const her = lt > wj;
      sitQ({ t: lt, expr: her ? "joy" : "wow", ...(her ? upArms : { armL: [0.9, 0.4], armR: [0.9, 0.4] }) });
      // the three villagers dance round the throne
      [fern, otto, mabel].forEach((c, i) => { const a = lt * 0.9 + i * TAU / 3 + 0.9, R = 2.5, p = THRONE.clone().add(V(Math.sin(a) * R, 0, Math.cos(a) * R * 0.55 + 0.9));
        P(c, { pos: p, face: a + Math.PI / 2, t: lt, walk: 1, phase: lt * 9 + i, expr: i === 1 ? "laugh" : "joy", ...upArms, jump: Math.abs(Math.sin(lt * 6 + i)) * 0.2 }); });
      hens.forEach((h, i) => henAt(h, THRONE.clone().add(V([-3.6, 3.6, 4.4][i], 0, [2.4, 2.4, 0.6][i])), [0.5, -0.5, -0.9][i], lt, { expr: "happy", hop: Math.abs(Math.sin(lt * 7 + i)) * 0.3, flap: 1, peck: 0 }));
      aim(cam, THRONE.clone().add(V(lerp(0.6, 0.2, k), lerp(3.6, 3.3, k), lerp(14.0, 13.0, k))), THRONE.clone().add(V(0, 1.6, 0.6)), 46);
      hud({ lvl: 4, coins: 266, gems: 21, xp: 0.4, xpT: "40 / 98" });
      confetti(lt, 1, 80);
      if (lt < wj - 0.1) banner("BLOSSOM FAIR", "The spring festival", lt - 0.05, 380, "#ff8ac0", wj - 0.1 - 0.05 + 0.05, 116);
      if (her) { label([W / 2, 400], "FOR THE QUEEN!", lt - wj, "#ffd23f", 104); kit.heart(remy.headTop().add(V(0, 0.4, 0)), lt, 1); }
      return R0({ capY: H * 0.84 });
    },
    // 13. Long live Queen Remy! And the hen who stole her crown. (cheers; she reaches up: no crown; the hen wears it)
    hen(lt, sh) {
      const cam = use(G), D = sh.dur + HOLD, wa = wordAt(sh, "s12", /^and/i, 0.45) - 0.1, wh = wordAt(sh, "s12", /^hen/i, 0.6) - 0.15;
      farm({ mill: true, coop: true, trough: true, land: true, fence: 19.6, bakery: true, clouds: 0, fair: 9 }); G.focus(THRONE, 12);
      for (let i = 0; i < 6; i++) G.setField(i, i % 2 ? "corn" : "wheat", 1, { t: lt });
      const gone = lt > wa; confetti(lt, 0.8, 60);
      // the villagers lift their arms for the queen; then everyone looks at the hen on the throne cushion
      if (lt < wh) {
        kid({ pos: THRONE.clone().add(V(0.1, 0, 1.6)), face: 0.1, t: lt, crown: !gone, expr: gone ? "shock" : "joy", ...(gone ? { armL: [2.9, -0.5], armR: [2.9, -0.5] } : upArms), look: gone ? [0, -0.8] : [0, 0] });
        P(fern, { pos: THRONE.clone().add(V(-1.9, 0, 2.4)), face: 0.6, t: lt, expr: "joy", ...upArms }); P(otto, { pos: THRONE.clone().add(V(2.0, 0, 2.3)), face: -0.6, t: lt, expr: "laugh", ...upArms });
        thief.pose({ visible: false });
        aim(cam, THRONE.clone().add(V(0.2, 1.75, 6.6)), THRONE.clone().add(V(0.1, 1.45, 1.6)), 40);
        if (!gone) label([W / 2, 400], "LONG LIVE THE QUEEN!", lt + 0.05, "#ffd23f", 96);
        else label(remy.headTop().add(V(0, 0.2, 0)), "?!", lt - wa, "#ffffff", 140, -80);
      } else {   // the thief, on the throne cushion, wearing the crown
        const l = lt - wh; const hp = THRONE.clone().add(V(0, 0.76, 0.05));
        thief.pose({ pos: hp, face: 0.1 + Math.sin(lt * 1.5) * 0.12, t: lt, expr: "happy", sit: 1, nod: -0.1, tilt: Math.sin(lt * 2) * 0.08, scale: 1.15 });
        looseCrown.visible = true; looseCrown.position.copy(thief.head.localToWorld(V(0, 0.2, -0.02))); looseCrown.rotation.set(0, 0.1, 0.12); looseCrown.scale.setScalar(0.42);
        kid({ pos: THRONE.clone().add(V(1.2, 0, 1.1)), face: -0.5, t: lt, crown: false, expr: "laugh", armL: [1.1, 0.2], armR: [1.1, 0.2] });
        P(fern, { pos: THRONE.clone().add(V(-1.8, 0, 1.5)), face: 0.8, t: lt, expr: "wow", armL: [1.3, -0.4], armR: [1.3, -0.4] });
        hens.forEach((h, i) => { if (h !== thief) henAt(h, THRONE.clone().add(V(i === 2 ? 2.6 : -2.3, 0, i === 2 ? 0.1 : 0.6)), i === 2 ? -0.6 : 0.6, lt, { expr: "happy", peck: 0 }); });
        const kk = ease(clamp(l / 0.8)); aim(cam, THRONE.clone().add(V(lerp(0.7, 0.6, kk), lerp(1.9, 1.75, kk), lerp(7.8, 6.8, kk))), THRONE.clone().add(V(0.45, 1.2, 0.4)), 40);
        kit.sparkle(looseCrown.position.clone().add(V(0, 0.25, 0)), lt, 0.8, 110);
        if (l > 0.35) label([W / 2, 420], "QUEEN CLUCK", l - 0.35, "#ffd23f", 120);
      }
      return R0({ capY: H * 0.84 });
    },
  };
  const HOLD = 0.85;   // the last shot holds into the end card's lead, so the last caption finishes before the card

  // the retro touch: faint 2 px scanlines (drawn first, so text stays sharp on top)
  let scanPat = null; const scan = () => kit.draw((g) => { if (!scanPat) { const c = document.createElement("canvas"); c.width = 4; c.height = 4; const q = c.getContext("2d"); q.fillStyle = "rgba(0,0,20,0.06)"; q.fillRect(0, 2, 4, 2); scanPat = g.createPattern(c, "repeat"); }
    g.save(); g.fillStyle = scanPat; g.fillRect(0, 0, W, H); g.restore(); });
  for (const kk of Object.keys(SH)) { const f = SH[kk]; SH[kk] = (lt, sh, t) => { scan(); cast.forEach((c) => (c.group.visible = false)); props.forEach((p) => { p.visible = false; p.rotation.set(0, 0, 0); p.scale.setScalar(1); }); looseCrown.visible = false;
      G.setRain(0); G.setBoard([{ icon: "wheat", n: 4, c: 16 }, { icon: "corn", n: 2, c: 13 }, { icon: "wheat", n: 6, c: 22 }]); G.millWheel.rotation.x = 0; for (let i = 0; i < 6; i++) G.setField(i, null);
      Object.assign(HUDS, { lvl: 1, coins: 60, gems: 15 }); if (["fern", "hungry", "rain", "mill"].includes(kk)) Object.assign(HUDS, { lvl: 2, coins: 128, gems: 16 }); if (kk === "treat") Object.assign(HUDS, { lvl: 2 });
      return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { cta: { at: (a, b, wt) => ({ freeText: "FARM. BUILD. GROW.", chips: [["TINY KINGDOM", "#ffd23f"]], tFree: a.t + 0.05, genres: [wt(a, /^kingdom/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => {
    if (sh.id === "cta" && lt < HOLD) { const e = tl.shots.find((x) => x.id === "hen"); const r = r0(e, e.dur + lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; }
    const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = () => 0;
  return route;
}
