// THE DRAFT: Legend Maker as the game draws it (pulsebox/src/games/legend-maker.js), laid out for a tall phone frame so every
// key screen fills the width and reads at a glance. The pieces are ported from the game's own drawing code: the stadium
// backdrop (bg), glass panels, glossy buttons, the athlete figure (hoops pose, the eight hair styles), the trading card
// (metal frame, overall shield, name plate, six rating bars, tier plate), the rating colours, the reel, the arena for the
// big moments (stands, court, jumbotron), the bar and mash mini-games, the draft night stage and the season review tiles.
// Everything here draws in 1080 x 1920 frame pixels.
const TAU = Math.PI * 2;
export const SW = 1080, SH = 1920;
const FD = '"Bebas Neue", Impact, sans-serif', FB = "Nunito, system-ui, sans-serif";
export const f = (px, w = 800) => `${w} ${px}px ${FB}`, d = (px) => `${px}px ${FD}`;
const EMO = '"Noto Color Emoji", "Apple Color Emoji", system-ui';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lp = (a, b, k) => a + (b - a) * k;

// the game's palette and data (legend-maker.js lines 24-56)
export const AT = ["Shooting", "Finishing", "Passing", "Defense", "Rebounding", "Athleticism"];
export const WGT = [1.3, 1.1, 1, 1, 0.9, 1.2];
const SKIN = ["#f6d2b4", "#e8b48a", "#c88a5a", "#a86a42", "#7a4a2a", "#4a2a18"];
const HAIRC = ["#1a1210", "#4a2a14", "#8a5a2a", "#d8b060", "#c84a2a", "#e8e8e8"];
export const HAIRS = ["BUZZ", "FADE", "AFRO", "BRAIDS", "LONG", "BALD", "MOHAWK", "BUN"];
export const TEAM = ["#e8343a", "#ff8a2e", "#ffd23f", "#3ddc84", "#1f9a5a", "#29e0ff", "#2a6aff", "#1a2a7a", "#8a4aff", "#ff5fa2", "#f2f2f2", "#2a2a2a"];
export const TRAITS = [
  { k: "clutch", n: "CLUTCH GENE", d: "Big moments and the finals: your timing zones are 30% bigger.", ic: "⚡" },
  { k: "iron", n: "IRON MAN", d: "Half the injuries, and two more seasons in the tank.", ic: "🛡️" },
  { k: "gym", n: "GYM RAT", d: "Training camp gains are 60% bigger.", ic: "🏋️" },
  { k: "show", n: "SHOWTIME", d: "Highlights and awards are worth 40% more legacy.", ic: "🎬" },
  { k: "leader", n: "LEADER", d: "Your teams are better: more trips to the finals.", ic: "©️" },
  { k: "bloom", n: "LATE BLOOMER", d: "A slower start, but you stay at your peak for years longer.", ic: "🌱" },
];
// Nate's legend: hoops, MOHAWK, orange with navy trim, number 7, ATHLETIC build
export const NATE = { name: "Nate the Great", look: { skin: 1, hair: 6, hc: 1, c1: 1, c2: 7, build: 1, num: 7 } };
export const SLOTS = [94, 82, 79, 71, 76, 88];                 // the six drafted ratings
export const FINAL = [95, 82, 79, 71, 77, 88];                 // + the ATHLETIC build (+1 Shooting, +1 Rebounding)
export const OVR = Math.round(FINAL.reduce((a, v, i) => a + v * WGT[i], 0) / WGT.reduce((a, b) => a + b, 0));   // 83
export const PRO = { name: "Dante Okafor", club: "Port Royal", year: 2011, r: [94, 71, 66, 74, 69, 80] };
export const FROM = ["Dante Okafor", "Kofi Moreau", "Luca Hollis", "Tariq Santos", "Elijah Varga", "Malik Brennan"];

export const ratingC = (v, t = 0) => (v >= 99 ? `hsl(${(t * 220) % 360},100%,68%)` : v >= 98 ? (Math.floor(t * 6) % 2 ? "#fff6c0" : "#ffd23f") : v >= 95 ? "#ffd23f" : v >= 88 ? "#ff5fa2" : v >= 80 ? "#3ddc84" : v >= 70 ? "#29e0ff" : v >= 60 ? "#cfd8e0" : "#8a95ab");
const QUAL = { bronze: ["#6a3a1a", "#c8864a", "#f4c898", "BRONZE"], silver: ["#5a6470", "#cfd8e0", "#ffffff", "SILVER"], gold: ["#8a6208", "#ffd23f", "#fff4b0", "GOLD"], star: ["#8a2058", "#ff5fa2", "#ffd0e8", "STAR"], icon: ["#3a1a6a", "#ffffff", "#ffffff", "ICON"] };
export const qualOf = (O) => (O >= 95 ? "icon" : O >= 89 ? "star" : O >= 82 ? "gold" : O >= 72 ? "silver" : "bronze");
const rarity = (m) => (m >= 99 ? ["GOAT PULL", "#ffffff"] : m >= 98 ? ["ICON PULL", "#ffd23f"] : m >= 93 ? ["STAR", "#ff5fa2"] : m >= 86 ? ["GOLD", "#ffb02e"] : m >= 78 ? ["SILVER", "#cfd8e0"] : ["BRONZE", "#c8864a"]);

// ------------------------------------------------------------------ drawing primitives (the game's)
export function rr(g, x, y, w, h, r, fill, stroke, lw = 3) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
export function tx(g, s, x, y, font, c, al = "center") { g.font = font; g.fillStyle = c; g.textAlign = al; g.textBaseline = "middle"; g.fillText(s, x, y); }
// text that shrinks to fit a width
const txf = (g, s, x, y, px, maxW, c, al = "center", fam = d) => { g.font = fam(px); const w = g.measureText(s).width; if (w > maxW) px = px * maxW / w; tx(g, s, x, y, fam(px), c, al); };
const shadeL = (hex, k) => { if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex; const n = parseInt(hex.slice(1), 16), fn = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${fn(n >> 16)},${fn((n >> 8) & 255)},${fn(n & 255)})`; };
function panel(g, x, y, w, h, accent = "rgba(255,255,255,.14)", r = 26) {
  g.save(); g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 30; g.shadowOffsetY = 14;
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, "rgba(32,42,80,.95)"); gr.addColorStop(1, "rgba(10,14,32,.97)"); rr(g, x, y, w, h, r, gr); g.restore();
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); const sh = g.createLinearGradient(0, y, 0, y + 80); sh.addColorStop(0, "rgba(255,255,255,.07)"); sh.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = sh; g.fillRect(x, y, w, 80);
  g.fillStyle = accent.startsWith("rgba(255,255,255") ? "rgba(255,176,46,.55)" : accent; g.fillRect(x, y, w, 4); g.restore();
  rr(g, x, y, w, h, r, null, accent, 3);
}
function button(g, b, label, c, sub, tc = "#141414", o = {}) {
  const y = b.y + (o.press ? 6 : 0), dark = /^#(1|2|0)/.test(c), t = o.t || 0;
  g.save(); g.shadowColor = o.glow ? c : "rgba(0,0,0,.6)"; g.shadowBlur = o.glow ? 40 : 20; g.shadowOffsetY = o.press ? 2 : 10;
  const gr = g.createLinearGradient(0, y, 0, y + b.h); gr.addColorStop(0, shadeL(c, dark ? 0.12 : 0.25)); gr.addColorStop(0.55, c); gr.addColorStop(1, shadeL(c, -0.22));
  rr(g, b.x, y, b.w, b.h, 24, gr); g.restore();
  g.save(); g.beginPath(); g.roundRect(b.x, y, b.w, b.h, 24); g.clip(); g.fillStyle = "rgba(255,255,255,.13)"; g.fillRect(b.x, y, b.w, b.h * 0.44);
  if (b.h >= 110 && !dark) { const sx0 = b.x - 240 + ((t * 450 + b.x) % (b.w + 780)), sg = g.createLinearGradient(sx0, 0, sx0 + 135, 0); sg.addColorStop(0, "rgba(255,255,255,0)"); sg.addColorStop(0.5, "rgba(255,255,255,.3)"); sg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = sg; g.fillRect(b.x, y, b.w, b.h); }
  g.restore(); rr(g, b.x + 1.5, y + 1.5, b.w - 3, b.h - 3, 22, null, dark ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.35)", 3);
  txf(g, label, b.x + b.w / 2, y + b.h / 2 + (sub ? -b.h * 0.1 : 3), o.px || (b.h > 160 ? 130 : b.h > 110 ? 76 : 50), b.w - 40, tc);
  if (sub) tx(g, sub, b.x + b.w / 2, y + b.h * 0.8, f(o.subPx || 26), tc);
}
function wrap(g, s, x, y, w, lh, c, al = "left") { g.fillStyle = c; g.textAlign = al; g.textBaseline = "middle"; let line = "", yy = y; for (const wd of s.split(" ")) { const tt = line ? line + " " + wd : wd; if (g.measureText(tt).width > w && line) { g.fillText(line, x, yy); line = wd; yy += lh; } else line = tt; } g.fillText(line, x, yy); return yy; }

// the athlete (legend-maker.js hair() and athlete(), hoops): a stick figure in the team's colours, ball up in one hand
function hair(g, L, hy, r, back) {
  const st = L.hair || 0; g.fillStyle = HAIRC[L.hc || 0] || HAIRC[0];
  if (back) {
    if (st === 2) { g.beginPath(); g.arc(0, hy - 5, r + 8, 0, TAU); g.fill(); }
    else if (st === 3) for (let k = -3; k <= 3; k++) g.fillRect(k * 4 - 1.5, hy - 4, 3, 18 + Math.abs(k) * 2);
    else if (st === 4) { g.beginPath(); g.roundRect(-r - 3, hy - 8, r * 2 + 6, r + 22, 8); g.fill(); }
    else if (st === 7) { g.beginPath(); g.arc(-2, hy - r - 5, 7, 0, TAU); g.fill(); }
    return;
  }
  if (st === 5) return;
  if (st === 0) { g.beginPath(); g.arc(0, hy - 2, r + 0.5, Math.PI * 1.05, Math.PI * 1.95); g.fill(); }
  else if (st === 6) { g.fillRect(-3, hy - r - 9, 6, 14); g.fillStyle = "rgba(0,0,0,.22)"; g.beginPath(); g.arc(0, hy - 2, r + 0.5, Math.PI * 1.1, Math.PI * 1.9); g.fill(); }
  else { g.beginPath(); g.arc(0, hy - 3, r + (st === 2 ? 3 : 1), Math.PI, 0); g.fill(); if (st === 1) { g.fillRect(-r - 1, hy - 3, 3, 6); g.fillRect(r - 2, hy - 3, 3, 6); } }
}
export function athlete(g, x, y, s, L, o = {}) {
  const c = L.col || TEAM[L.c1 ?? 6], c2 = TEAM[L.c2 ?? 11] || "#1a2440", skin = SKIN[L.skin ?? 2], b = L.build ?? 1;
  g.save(); g.translate(x, y); g.scale(s * [0.92, 1, 1.1][b], s);
  const limb = (x1, y1, x2, y2, w, col) => { g.strokeStyle = col; g.lineWidth = w * [0.85, 1, 1.18][b]; g.lineCap = "round"; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const head = (hy, r) => { hair(g, L, hy, r, true); g.fillStyle = skin; g.beginPath(); g.arc(0, hy, r, 0, 7); g.fill(); hair(g, L, hy, r, false); g.fillStyle = "#1a1210"; g.fillRect(3, hy - 1, 3, 3); g.fillRect(-5, hy - 1, 3, 3); g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 1.5; g.beginPath(); g.arc(0, hy + 4, 4, 0.2, Math.PI - 0.2); g.stroke(); };
  limb(-8, 40, -26, 86, 14, skin); limb(10, 40, 28, 80, 14, skin); limb(-26, 86, -30, 112, 12, skin); limb(28, 80, 40, 104, 12, skin);
  g.fillStyle = c; g.beginPath(); g.roundRect(-20, -10, 40, 54, 8); g.fill(); g.fillStyle = c2; g.fillRect(-20, 30, 40, 16);
  if (L.num != null) { g.fillStyle = c2 === c ? "#fff" : c2; g.font = d(22); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(L.num), 0, 12); }
  limb(-16, -4, -34, -46, 12, skin); limb(16, -4, 30, -50, 12, skin);
  if (!o.noBall) { g.fillStyle = "#e8701a"; g.beginPath(); g.arc(34, -64, 15, 0, 7); g.fill(); g.strokeStyle = "#7a3a0a"; g.lineWidth = 2; g.beginPath(); g.moveTo(19, -64); g.lineTo(49, -64); g.moveTo(34, -79); g.lineTo(34, -49); g.stroke(); }
  head(-24, 14);
  g.restore();
}
const ballG = (g, x, y, r = 22) => { g.fillStyle = "#e8701a"; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = "#7a3a0a"; g.lineWidth = r * 0.13; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); };

// ------------------------------------------------------------------ backdrops
// the menu backdrop (legend-maker.js bg()): a deep purple-navy night, three swinging light beams, dust, the crowd with phones up
export function bg(g, t) {
  const gr = g.createLinearGradient(0, 0, 0, SH); gr.addColorStop(0, "#1b1442"); gr.addColorStop(0.5, "#0f1834"); gr.addColorStop(1, "#060914"); g.fillStyle = gr; g.fillRect(0, 0, SW, SH);
  g.save(); g.globalCompositeOperation = "lighter";
  for (const [x0, ph, col] of [[SW * 0.16, 0, "110,150,255"], [SW * 0.84, 2.1, "255,140,90"], [SW * 0.5, 4, "200,120,255"]]) {
    const a = Math.sin(t * 0.33 + ph) * 0.3; g.save(); g.translate(x0, -60); g.rotate(a); const lg = g.createLinearGradient(0, 0, 0, 2000); lg.addColorStop(0, `rgba(${col},.15)`); lg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = lg; g.beginPath(); g.moveTo(-18, 0); g.lineTo(18, 0); g.lineTo(360, 2000); g.lineTo(-360, 2000); g.fill(); g.restore();
  }
  g.restore();
  g.fillStyle = "rgba(255,255,255,.05)"; for (let i = 0; i < 60; i++) { const x = (i * 97.3 + t * 12) % SW, y = (i * 53.1 * 1.7) % 1500; g.fillRect(x, y, 3, 3); }
  crowd(g, t, 1640);
  const vg = g.createRadialGradient(540, 820, 360, 540, 820, 1300); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.5)"); g.fillStyle = vg; g.fillRect(0, 0, SW, SH);
}
// the crowd along the bottom, phones up (bigger, three rows, to fill the low part of a tall frame)
function crowd(g, t, y0) {
  for (let r = 0; r < 3; r++) { g.fillStyle = ["#0a0d1c", "#070912", "#05070f"][r]; const yy = y0 + r * 80, rad = 22 + r * 6;
    for (let i = 0; i < 26; i++) { const x = ((i * 47.9 + r * 23) % (SW + 60)) - 30, y = yy + ((i * 7) % 3) * 12; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill(); g.fillRect(x - rad - 4, y + rad * 0.7, rad * 2 + 8, 300); }
    for (let i = 0; i < 26; i++) if ((i * 7 + r * 3 + Math.floor(t * 2.5)) % 9 === 0) { g.fillStyle = "rgba(255,248,220,.8)"; g.fillRect(((i * 47.9 + r * 23) % (SW + 60)) - 30 - 30, yy - 40 + ((i * 7) % 3) * 12, 10, 16); g.fillStyle = ["#0a0d1c", "#070912", "#05070f"][r]; } }
  g.fillStyle = "#05070f"; g.fillRect(0, y0 + 240, SW, SH);
}
// the arena for the big moments (legend-maker.js arenaBg(), hoops): the stands with the crowd, the court in perspective
// with its key and arc, the floodlight haze, dimmed; the jumbotron on top: YOU / THEM, Q4, the clock
export function arena(g, t, o = {}) {
  g.fillStyle = "#04060d"; g.fillRect(0, 0, SW, SH);
  for (let r = 0; r < 14; r++) { const y = 150 + r * 44; g.fillStyle = r % 2 ? "#0c1124" : "#090e1e"; g.fillRect(0, y, SW, 44);
    for (let i = 0; i < 34; i++) { const x = ((i * 33.7 + r * 19) % (SW + 30)) - 15, h = (i * 31 + r * 7) % 9, jump = o.hype && h % 2 ? Math.abs(Math.sin(t * 12 + i)) * 10 : Math.sin(t * 3 + i + r) * 1.5;
      g.fillStyle = ["#2a3a6a", "#3a2a5a", "#5a2a3a", "#2a4a4a", "#4a3a2a"][h % 5]; g.beginPath(); g.arc(x, y + 20 - jump, 10, 0, TAU); g.fill(); g.fillRect(x - 10, y + 27 - jump, 20, 13); } }
  for (let i = 0; i < 10; i++) if (((t * 6 + i * 13) | 0) % 7 === 0) { g.fillStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.arc((i * 211 + Math.floor(t * 6) * 97) % SW, 170 + (i * 37) % 520, 6 + (i % 3), 0, TAU); g.fill(); }
  const top = 760, bot = 1920, L1 = SW * 0.1, R1 = SW * 0.9;
  const sg = g.createLinearGradient(0, top, 0, bot); sg.addColorStop(0, "#a8703c"); sg.addColorStop(1, "#c88a4a"); g.fillStyle = sg; g.beginPath(); g.moveTo(L1, top); g.lineTo(R1, top); g.lineTo(SW + 300, bot); g.lineTo(-300, bot); g.fill();
  g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 5; g.beginPath(); g.ellipse(540, 1450, 400, 150, 0, Math.PI, 0); g.stroke(); g.strokeRect(410, top, 260, 420);
  g.save(); g.globalCompositeOperation = "lighter"; for (const fx of [SW * 0.2, SW * 0.8]) { const fg = g.createRadialGradient(fx, 120, 6, fx, 120, 800); fg.addColorStop(0, "rgba(255,248,220,.22)"); fg.addColorStop(1, "rgba(255,248,220,0)"); g.fillStyle = fg; g.fillRect(fx - 800, 0, 1600, 1100); } g.restore();
  g.fillStyle = "rgba(4,8,18,.5)"; g.fillRect(0, 0, SW, SH);
  // the jumbotron
  const J = o.jb || { a: 98, b: 99, c: "Q4", k: "0:02" };
  rr(g, 300, 22, 480, 100, 16, "#070a14", "#3a4a6a", 3);
  tx(g, "YOU", 380, 50, f(20, 900), "#9fb0d0"); tx(g, String(J.a), 380, 90, d(52), "#ffb02e"); tx(g, "THEM", 700, 50, f(20, 900), "#9fb0d0"); tx(g, String(J.b), 700, 90, d(52), "#eef1f8");
  tx(g, J.c, 540, 52, d(34), "#9fb0d0"); tx(g, J.k, 540, 92, d(42), Math.floor(t * 2) % 2 ? "#ff5f6a" : "#ff9a8a");
}
// a laptop-screen edge round the insert, so it reads as the game on Nate's screen
export function bezel(g) { g.save(); g.fillStyle = "#0b0b10"; g.beginPath(); g.rect(0, 0, SW, SH); g.roundRect(14, 14, SW - 28, SH - 28, 36); g.fill("evenodd"); g.restore(); }

// ------------------------------------------------------------------ the screens
// 1. CREATE YOUR LEGEND (drawLook): the sport, the name, the athlete, hair, number, team colour, build, NEXT: THE DRAFT
export function lookScreen(g, t, s = {}) {
  bg(g, t);
  const L = { ...NATE.look, hair: s.hair ?? 1, num: s.num ?? 23, c1: s.c1 ?? 1 }, nm = NATE.name.toUpperCase().slice(0, s.chars ?? 99);
  tx(g, "CREATE YOUR LEGEND", 540, 120, d(104), "#ffb02e");
  ["HOOPS", "GRIDIRON", "SOCCER", "HOCKEY", "BASEBALL"].forEach((n, i) => { const b = { x: 32 + i * 206, y: 196, w: 194, h: 66 }, on = i === 0, hot = on && (s.hoopsPop || 0) > 0;
    g.save(); if (hot) { const k = 1 + 0.12 * Math.sin(clamp(s.hoopsPop) * Math.PI); g.translate(b.x + b.w / 2, b.y + b.h / 2); g.scale(k, k); g.translate(-b.x - b.w / 2, -b.y - b.h / 2); }
    rr(g, b.x, b.y, b.w, b.h, 14, on ? "#ff8a2e" : "#1a2238", on ? "#fff" : "rgba(255,255,255,.12)", 3); tx(g, n, b.x + b.w / 2, b.y + 36, d(40), on ? "#141414" : "#eef1f8"); g.restore(); });
  tx(g, "NAME", 64, 300, f(24, 900), "#9fb0d0", "left");
  rr(g, 56, 320, 850, 100, 16, "#0c1226", "#ffb02e", 4); txf(g, nm + (s.cursor && Math.floor(t * 3) % 2 ? "|" : ""), 481, 374, 78, 800, "#fff");
  rr(g, 924, 320, 100, 100, 16, "#1f2a46", "rgba(255,255,255,.25)", 3); rr(g, 948, 344, 52, 52, 10, "#f4f4f4"); g.fillStyle = "#e8343a"; for (const [dx, dy] of [[-12, -12], [0, 0], [12, 12]]) { g.beginPath(); g.arc(974 + dx, 370 + dy, 5, 0, TAU); g.fill(); }
  // the athlete, big
  panel(g, 56, 450, 968, 560, TEAM[L.c1], 26);
  g.save(); g.beginPath(); g.roundRect(56, 450, 968, 560, 26); g.clip();
  const cg = g.createRadialGradient(540, 700, 40, 540, 700, 330); cg.addColorStop(0, shadeL(TEAM[L.c1], -0.45)); cg.addColorStop(1, shadeL(TEAM[L.c1], -0.7)); g.fillStyle = cg; g.beginPath(); g.arc(540, 700, 300, 0, TAU); g.fill();
  const pop = s.hairPop ? 1 + 0.1 * Math.sin(clamp(s.hairPop) * Math.PI) : 1;
  athlete(g, 528, 726, 2.85 * pop, L);
  g.restore();
  g.save(); g.lineJoin = "round"; g.font = d(76); g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 12; g.strokeStyle = "rgba(6,10,24,.85)"; g.strokeText(nm || " ", 540, 960); g.fillStyle = "#fff"; g.fillText(nm || " ", 540, 960); g.restore();
  // hair
  tx(g, "HAIR", 64, 1050, f(24, 900), "#9fb0d0", "left");
  HAIRS.forEach((h, i) => { const b = { x: 56 + (i % 4) * 246, y: 1072 + Math.floor(i / 4) * 88, w: 230, h: 74 }, on = L.hair === i, hot = on && i === 6 && (s.hairPop || 0) > 0;
    g.save(); if (hot) { const k = 1 + 0.14 * Math.sin(clamp(s.hairPop) * Math.PI); g.translate(b.x + b.w / 2, b.y + b.h / 2); g.scale(k, k); g.translate(-b.x - b.w / 2, -b.y - b.h / 2); }
    rr(g, b.x, b.y, b.w, b.h, 14, on ? "#ffb02e" : "#1a2238", on ? "#fff" : "rgba(255,255,255,.14)", 3); tx(g, h, b.x + b.w / 2, b.y + 39, d(44), on ? "#141414" : "#eef1f8"); g.restore(); });
  // number and build
  tx(g, "NUMBER", 64, 1292, f(24, 900), "#9fb0d0", "left");
  rr(g, 190, 1254, 80, 76, 14, "#1f2a46", "rgba(255,255,255,.2)", 3); tx(g, "−", 230, 1292, d(60), "#eef1f8");
  const np = s.numPop ? 1 + 0.25 * Math.sin(clamp(s.numPop) * Math.PI) : 1; g.save(); g.translate(352, 1294); g.scale(np, np); tx(g, "#" + L.num, 0, 0, d(90), "#ffb02e"); g.restore();
  rr(g, 434, 1254, 80, 76, 14, "#1f2a46", "rgba(255,255,255,.2)", 3); tx(g, "+", 474, 1292, d(60), "#eef1f8");
  tx(g, "BUILD", 560, 1292, f(24, 900), "#9fb0d0", "left");
  ["LEAN", "ATHLETIC"].forEach((n, i) => { const b = { x: 652 + i * 160, y: 1254, w: i ? 212 : 148, h: 76 }; if (i) b.x = 812; rr(g, b.x, b.y, b.w, b.h, 14, i ? "#ffb02e" : "#1a2238", i ? "#fff" : "rgba(255,255,255,.14)", 3); tx(g, n, b.x + b.w / 2, b.y + 40, d(44), i ? "#141414" : "#eef1f8"); });
  // team colour
  tx(g, "TEAM COLOUR", 64, 1386, f(24, 900), "#9fb0d0", "left");
  TEAM.slice(0, 9).forEach((c, i) => { const x = 330 + i * 78; g.fillStyle = c; g.beginPath(); g.arc(x, 1386, 28, 0, TAU); g.fill(); if (i === L.c1) { g.strokeStyle = "#fff"; g.lineWidth = 6; g.beginPath(); g.arc(x, 1386, 36, 0, TAU); g.stroke(); } });
  button(g, { x: 230, y: 1450, w: 620, h: 112 }, "NEXT: THE DRAFT ▶", "#ffd23f", null, "#141414", { t, px: 70 });
}

// 2. DRAFT <NAME>'S RATINGS (drawDraft): the panel (SPIN / the reel / the pro's ratings), the six slots, OVERALL, REROLL
// s.mode: "spin" | "reel" | "pro" | "done"; s.e: seconds into the reel; s.slots: the filled slots; s.pick: which pro row glows
export function draftScreen(g, t, s = {}) {
  bg(g, t);
  const slots = s.slots || [null, null, null, null, null, null], filled = slots.filter((x) => x != null).length;
  txf(g, `DRAFT ${NATE.name.toUpperCase()}'S RATINGS`, 540, 110, 76, 1000, "#ff8a2e");
  const cx0 = 40, cw = 1000, cy = 180, ch = 800, px = 540;
  panel(g, cx0, cy, cw, ch, "#ff8a2e", 26);
  if (s.mode === "reel") {
    const RH = 124, e = s.e || 0, Wn = 24, names = s.names, A = 0.22, V = 15, Td = 1.5, Dd = V * Td / 3, Tc = Math.max(0.3, (Wn - V * A / 2 - Dd) / V), D0 = Wn - Dd, end = A + Tc + Td;
    const pos = e < A ? V * e * e / (2 * A) : e < A + Tc ? V * A / 2 + V * (e - A) : e < end ? D0 + Dd * (1 - Math.pow(1 - (e - A - Tc) / Td, 3)) : Wn + Math.sin(Math.min(1, (e - end) / 0.3) * Math.PI) * 0.1 * (1 - Math.min(1, (e - end) / 0.3));
    const landed = e >= end, yc = cy + 430, top = yc - RH * 2.5, fast = e > A && e < A + Tc + Td * 0.3;
    tx(g, landed ? "LOCKED IN" : "SPINNING...", px, cy + 80, d(72), landed ? "#fff" : "#ffd23f");
    g.save(); g.beginPath(); g.rect(cx0 + 16, top, cw - 32, RH * 5); g.clip(); g.fillStyle = "rgba(255,255,255,.03)"; g.fillRect(cx0 + 16, top, cw - 32, RH * 5);
    for (let j = Math.max(0, Math.floor(pos) - 3); j <= Math.min(names.length - 1, Math.floor(pos) + 3); j++) {
      const it = names[j], y = yc + (j - pos) * RH, dist = Math.abs(y - yc) / RH, mid = dist < 0.5, win = it.win && landed;
      g.globalAlpha = Math.max(0.2, 1 - dist * 0.32);
      rr(g, cx0 + 90, y - RH / 2 + 8, cw - 180, RH - 16, 18, win ? "rgba(255,210,63,.22)" : "rgba(31,42,70,.85)"); g.fillStyle = it.c; g.fillRect(cx0 + 90, y - RH / 2 + 8, 16, RH - 16);
      if (fast) { g.globalAlpha *= 0.55; tx(g, it.n.toUpperCase(), px, y - 12, d(mid ? 74 : 58), "#eef1f8"); g.globalAlpha /= 0.55; }
      tx(g, it.n.toUpperCase(), px, y, d(mid ? 74 : 58), win ? "#ffd23f" : mid ? "#fff" : "#b8c4dc");
    }
    g.globalAlpha = 1; const fd = g.createLinearGradient(0, top, 0, top + RH * 5); fd.addColorStop(0, "#121a2e"); fd.addColorStop(0.28, "rgba(18,26,46,0)"); fd.addColorStop(0.72, "rgba(18,26,46,0)"); fd.addColorStop(1, "#121a2e"); g.fillStyle = fd; g.fillRect(cx0 + 16, top, cw - 32, RH * 5); g.restore();
    const glow = landed ? 1 - Math.min(1, (e - end) / 0.5) : 0;
    rr(g, cx0 + 66, yc - RH / 2, cw - 132, RH, 20, null, landed ? `rgba(255,255,255,${0.6 + glow * 0.4})` : "#ffd23f", 6 + glow * 6);
    g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(cx0 + 22, yc - 26); g.lineTo(cx0 + 56, yc); g.lineTo(cx0 + 22, yc + 26); g.fill(); g.beginPath(); g.moveTo(cx0 + cw - 22, yc - 26); g.lineTo(cx0 + cw - 56, yc); g.lineTo(cx0 + cw - 22, yc + 26); g.fill();
    if (!landed) tx(g, "tap to stop", px, cy + ch - 50, f(28, 700), "#5a6a8a");
  } else if (s.mode === "pro") {
    const p = PRO, lx = cx0 + 200;
    g.save(); g.beginPath(); g.roundRect(cx0 + 24, cy + 24, 352, ch - 48, 18); g.clip(); g.fillStyle = "rgba(255,255,255,.04)"; g.fillRect(cx0 + 24, cy + 24, 352, ch - 48); athlete(g, lx, cy + 380, 2.0, { skin: 4, hair: 0, hc: 0, col: "#ff8a2e", c2: 11, build: 1 }); g.restore();
    const [rn, rc] = rarity(Math.max(...p.r)); rr(g, lx - 110, cy + 50, 220, 56, 28, rc); tx(g, rn, lx, cy + 80, d(40), "#141414");
    txf(g, p.name.toUpperCase(), lx, cy + 660, 64, 330, "#fff"); tx(g, `${p.club} · ${p.year}`, lx, cy + 712, f(26, 700), "#9fb0d0");
    const rx = cx0 + 404; tx(g, "THIS PRO'S RATINGS", rx, cy + 70, d(50), "#ffb02e", "left");
    AT.forEach((a, i) => { const y = cy + 160 + i * 98, free = slots[i] == null, hot = s.pick === i;
      if (hot) rr(g, rx - 14, y - 46, 570, 92, 16, "rgba(255,210,63,.16)", "#ffd23f", 4);
      tx(g, a, rx, y - 16, f(32, 800), free ? "#eef1f8" : "#5a6a8a", "left"); rr(g, rx, y + 10, 400, 20, 10, "#1f2a46"); rr(g, rx, y + 10, 400 * p.r[i] / 100, 20, 10, free ? ratingC(p.r[i], t) : "#3a4660");
      tx(g, free ? String(p.r[i]) : "taken", rx + 540, y + 4, d(free ? 76 : 40), free ? ratingC(p.r[i], t) : "#5a6a8a", "right"); });
    tx(g, "Tap an empty slot to draft one of these", px + 190, cy + ch - 40, f(26, 800), "#ffd23f");
  } else if (s.mode === "done") {   // all six filled: the athlete, DRAFT DONE, the name, the overall (legend-maker.js 888-891)
    const ov = Math.round(slots.reduce((a, v, i) => a + v * WGT[i], 0) / WGT.reduce((a, b) => a + b, 0));
    g.save(); g.beginPath(); g.roundRect(cx0 + 24, cy + 24, cw - 48, ch - 48, 18); g.clip(); athlete(g, px - 230, cy + 560, 2.6, NATE.look); g.restore();
    tx(g, "DRAFT DONE", px + 200, cy + 200, d(66), "#9fb0d0"); txf(g, NATE.name.toUpperCase(), px + 200, cy + 290, 84, 520, "#fff");
    tx(g, String(ov), px + 200, cy + 450, d(210), ratingC(ov, t)); tx(g, "OVERALL", px + 200, cy + 570, d(50), "#9fb0d0");
  } else {
    g.save(); g.globalAlpha = 0.18; athlete(g, px, cy + 520, 3.0, NATE.look); g.restore();
    tx(g, `PICK ${filled + 1} OF 6`, px, cy + 100, d(66), "#9fb0d0"); tx(g, "Spin the reel to land on a pro.", px, cy + 170, f(36, 700), "#cfd8e0");
    button(g, { x: px - 300, y: cy + 270, w: 600, h: 220 }, "SPIN", "#ffd23f", "Space / tap", "#141414", { t, press: s.press, glow: s.press, px: 150, subPx: 30 });
    g.font = f(30, 700); wrap(g, "Then tap one of your empty slots to take that pro's rating for it.", px, cy + 620, 820, 44, "#9fb0d0", "center");
  }
  // the six slots, two columns
  AT.forEach((a, i) => { const sl = slots[i], b = { x: 40 + (i % 2) * 510, y: 1010 + Math.floor(i / 2) * 134, w: 490, h: 120 }, can = s.mode === "pro" && sl == null, hot = s.flash != null && s.flash.i === i ? clamp(1 - s.flash.k) : 0;
    rr(g, b.x, b.y, b.w, b.h, 20, sl != null ? "#1f2a46" : can ? "#26301e" : "#161e34", can ? "rgba(255,210,63,.6)" : hot ? `rgba(255,210,63,${hot})` : "rgba(255,255,255,.1)", can || hot ? 4 : 3);
    tx(g, a.toUpperCase(), b.x + 28, b.y + 42, d(46), "#eef1f8", "left");
    if (sl != null) { tx(g, "from " + FROM[i], b.x + 28, b.y + 88, f(24, 700), "#9fb0d0", "left"); const ps = 1 + hot * 0.35; g.save(); g.translate(b.x + b.w - 30, b.y + 64); g.scale(ps, ps); tx(g, String(sl), 0, 0, d(86), ratingC(sl, t), "right"); g.restore(); }
    else if (can) { tx(g, `tap to take ${PRO.r[i]}`, b.x + 28, b.y + 88, f(24, 800), "#ffd23f", "left"); tx(g, String(PRO.r[i]), b.x + b.w - 30, b.y + 64, d(86), "rgba(255,255,255,.35)", "right"); }
    else tx(g, "empty", b.x + 28, b.y + 88, f(24, 700), "#5a6a8a", "left");
    if (hot > 0) { g.save(); g.globalAlpha = hot * 0.35; rr(g, b.x, b.y, b.w, b.h, 20, "#ffd23f"); g.restore(); } });
  panel(g, 40, 1420, 490, 130, "rgba(255,255,255,.1)", 20);
  const ov = filled ? Math.round(slots.reduce((a, v, i) => a + (v ?? 0) * WGT[i], 0) / WGT.reduce((a, b) => a + b, 0)) : 0;
  tx(g, "OVERALL", 70, 1462, d(40), "#9fb0d0", "left"); tx(g, filled ? String(ov) : "--", 500, 1484, d(96), filled ? ratingC(ov, t) : "#5a6a8a", "right");
  tx(g, `${filled}/6 slots${filled ? ` · ${Math.max(0, 99 - ov)} to the GOAT (99)` : ""}`, 70, 1514, f(22), "#9fb0d0", "left");
  button(g, { x: 550, y: 1420, w: 490, h: 130 }, "REROLL  (2 left)", s.mode === "pro" ? "#1f2a46" : "#141a2a", "Skip this pro, spin again", s.mode === "pro" ? "#eef1f8" : "#5a6a8a", { px: 60, subPx: 24 });
}
// the reel's names: 24 random pros, then the one it lands on (spin(): names[W] = the pro, coloured by rarity)
export function reelNames(seed = 3) {
  const FN = ["Marcus", "Theo", "Andre", "Kofi", "Luca", "Mateo", "Jalen", "Dmitri", "Ravi", "Omar", "Hugo", "Keanu", "Diego", "Elijah", "Tariq", "Sven", "Ivo", "Malik", "Nico", "Rafe", "Tobias", "Xavi", "Yusuf", "Zane", "Caleb", "Emil", "Felix", "Gio"];
  const LN = ["Varga", "Delacroix", "Hollis", "Mbeki", "Santos", "Lindqvist", "Brennan", "Kowalski", "Achebe", "Moreau", "Reyes", "Fairbanks", "Osei", "Petrov", "Castillo", "Whitfield", "Duval", "Ferraro", "Grant", "Haddad", "Jovic", "Kessler", "Lombardi", "Monroe", "Nwosu", "Quill"];
  const RC = ["#c8864a", "#c8864a", "#cfd8e0", "#cfd8e0", "#ffb02e", "#ff5fa2"]; let x = seed; const r = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
  const out = Array.from({ length: 28 }, () => ({ n: FN[Math.floor(r() * FN.length)] + " " + LN[Math.floor(r() * LN.length)], c: RC[Math.floor(r() * RC.length)] }));
  out[24] = { n: PRO.name, c: rarity(Math.max(...PRO.r))[1], win: 1 }; return out;
}

// 3. CHOOSE A SIGNATURE TRAIT (drawTrait): six trait cards, IRON MAN picked, REVEAL YOUR CARD
export function traitScreen(g, t, s = {}) {
  bg(g, t);
  txf(g, "CHOOSE A SIGNATURE TRAIT", 540, 130, 96, 1000, "#ffb02e");
  g.font = f(32, 700); wrap(g, `One thing that makes ${NATE.name} different. It lasts the whole career.`, 540, 210, 900, 44, "#9fb0d0", "center");
  TRAITS.forEach((tr, i) => { const b = { x: 40 + (i % 2) * 510, y: 300 + Math.floor(i / 2) * 316, w: 490, h: 296 }, on = s.pick === tr.k, pk = on ? clamp(s.pickK ?? 1) : 0, sc = on ? 1 + 0.06 * Math.sin(pk * Math.PI) : 1;
    g.save(); g.translate(b.x + b.w / 2, b.y + b.h / 2); g.scale(sc, sc); g.translate(-b.x - b.w / 2, -b.y - b.h / 2);
    rr(g, b.x, b.y, b.w, b.h, 24, on ? "#2a3a20" : "#1a2440", on ? "#ffd23f" : "#ff8a2e", on ? 8 : 3);
    tx(g, tr.ic, b.x + 64, b.y + 78, `60px ${EMO}`, "#fff"); txf(g, tr.n, b.x + 120, b.y + 76, 64, 350, "#fff", "left");
    g.font = f(30, 700); wrap(g, tr.d, b.x + 34, b.y + 160, b.w - 68, 42, "#cfd8e0"); g.restore(); });
  button(g, { x: 190, y: 1270, w: 700, h: 140 }, s.pick ? "REVEAL YOUR CARD ▶" : "PICK A TRAIT FIRST", s.pick ? "#ffd23f" : "#2a2a3e", null, s.pick ? "#141414" : "#7a8aa8", { t, px: 80, press: s.press });
}

// the trading card (legend-maker.js frameGrad() and card())
function frameGrad(g, q, w, h) { const Q = QUAL[q], gr = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, Q[2]); gr.addColorStop(0.3, Q[1]); gr.addColorStop(0.55, Q[0]); gr.addColorStop(0.8, Q[1]); gr.addColorStop(1, Q[2]); return gr; }
export function card(g, t, x, y, sc, o = {}) {
  const O = OVR, r = FINAL, q = qualOf(O), Q = QUAL[q], w = 280, h = 400, L = NATE.look, tc = TEAM[L.c1], tc2 = TEAM[L.c2];
  g.save(); g.translate(x, y); g.scale(sc, sc);
  if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = 40; }
  g.fillStyle = "rgba(0,0,0,.55)"; g.beginPath(); g.roundRect(-w / 2 + 8, -h / 2 + 12, w, h, 22); g.fill(); g.shadowBlur = 0;
  g.fillStyle = frameGrad(g, q, w, h); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 22); g.fill();
  const face = g.createLinearGradient(0, -h / 2, 0, h / 2); face.addColorStop(0, "#16203a"); face.addColorStop(0.6, "#0c1226"); face.addColorStop(1, "#070b18");
  g.fillStyle = face; g.beginPath(); g.roundRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 15); g.fill();
  g.save(); g.beginPath(); g.roundRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 15); g.clip();
  g.globalAlpha = 0.22; g.fillStyle = tc; for (let k = -6; k < 8; k++) { g.beginPath(); g.moveTo(-w / 2 + k * 46, -h / 2); g.lineTo(-w / 2 + k * 46 + 22, -h / 2); g.lineTo(-w / 2 + k * 46 + 22 - 160, h / 2); g.lineTo(-w / 2 + k * 46 - 160, h / 2); g.fill(); } g.globalAlpha = 1;
  g.save(); g.translate(0, -70); g.rotate(t * 0.25); for (let k = 0; k < 14; k++) { g.rotate(TAU / 14); g.fillStyle = Q[1] + "22"; g.beginPath(); g.moveTo(0, 0); g.lineTo(-14, -260); g.lineTo(14, -260); g.fill(); } g.restore();
  const halo = g.createRadialGradient(0, -70, 10, 0, -70, 150); halo.addColorStop(0, tc + "aa"); halo.addColorStop(1, tc + "00"); g.fillStyle = halo; g.fillRect(-w / 2, -h / 2, w, h);
  athlete(g, 12, -54, 1.05, L);
  const sw = ((t * 0.35) % 1.6) - 0.3, fg = g.createLinearGradient(-w / 2 + sw * w * 1.6 - 70, -h / 2, -w / 2 + sw * w * 1.6 + 70, h / 2); fg.addColorStop(0, "rgba(255,255,255,0)"); fg.addColorStop(0.5, "rgba(255,255,255,.18)"); fg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = fg; g.fillRect(-w / 2, -h / 2, w, h);
  g.restore();
  g.fillStyle = frameGrad(g, q, 80, 90); g.beginPath(); g.moveTo(-w / 2 + 14, -h / 2 + 14); g.lineTo(-w / 2 + 94, -h / 2 + 14); g.lineTo(-w / 2 + 94, -h / 2 + 82); g.lineTo(-w / 2 + 54, -h / 2 + 104); g.lineTo(-w / 2 + 14, -h / 2 + 82); g.closePath(); g.fill();
  g.fillStyle = "#0c1226"; g.beginPath(); g.moveTo(-w / 2 + 19, -h / 2 + 19); g.lineTo(-w / 2 + 89, -h / 2 + 19); g.lineTo(-w / 2 + 89, -h / 2 + 79); g.lineTo(-w / 2 + 54, -h / 2 + 98); g.lineTo(-w / 2 + 19, -h / 2 + 79); g.closePath(); g.fill();
  tx(g, String(O), -w / 2 + 54, -h / 2 + 50, d(46), ratingC(O, t)); tx(g, "HOOPS", -w / 2 + 54, -h / 2 + 82, d(13), "#ff8a2e");
  tx(g, "#" + L.num, w / 2 - 36, -h / 2 + 34, d(30), "#fff"); tx(g, "🛡️", w / 2 - 36, -h / 2 + 72, `24px ${EMO}`, "#fff");
  const np = g.createLinearGradient(-w / 2, 0, w / 2, 0); np.addColorStop(0, tc); np.addColorStop(1, tc2); g.fillStyle = np; g.beginPath(); g.roundRect(-w / 2 + 12, 40, w - 24, 38, 9); g.fill();
  g.fillStyle = "rgba(0,0,0,.45)"; g.beginPath(); g.roundRect(-w / 2 + 15, 43, w - 30, 32, 7); g.fill(); tx(g, NATE.name.toUpperCase(), 0, 60, d(30), "#fff");
  AT.forEach((a, i) => { const cx = -w / 2 + 20 + (i % 2) * 126, cy = 96 + Math.floor(i / 2) * 30, v = r[i];
    tx(g, a.slice(0, 9).toUpperCase(), cx, cy, f(11, 900), "#9fb0d0", "left"); tx(g, String(v), cx + 110, cy, d(22), ratingC(v, t), "right");
    g.fillStyle = "rgba(255,255,255,.1)"; g.fillRect(cx, cy + 11, 110, 3); g.fillStyle = ratingC(v, t); g.fillRect(cx, cy + 11, 110 * clamp((v - 30) / 69, 0, 1), 3); });
  g.fillStyle = frameGrad(g, q, 150, 26); g.beginPath(); g.roundRect(-78, h / 2 - 32, 156, 26, 13); g.fill(); tx(g, Q[3], 0, h / 2 - 18, d(18), "#141414");
  g.restore();
}
// 4. OPENING YOUR CARD... / MEET YOUR LEGEND (drawCardReveal): face down and spinning, the flip and flash, the overall
// counting up, the tier plate slamming down, the trait, START CAREER
export function cardScreen(g, t, e) {
  bg(g, t);
  const q = qualOf(OVR), Q = QUAL[q], flip = 1.1, cx = 540, cy = 700;
  tx(g, e < flip ? "OPENING YOUR CARD..." : "MEET YOUR LEGEND", 540, 120, d(100), Q[1]);
  g.save(); g.translate(cx, cy); g.rotate(t * 0.4); const ra = Math.min(1, e / flip); for (let i = 0; i < 18; i++) { g.rotate(TAU / 18); g.fillStyle = Q[1] + (ra > 0.5 ? "33" : "1a"); g.beginPath(); g.moveTo(0, 0); g.lineTo(-70, -1400); g.lineTo(70, -1400); g.fill(); } g.restore();
  const S0 = 2.05;
  if (e < flip) { const sp = e * e * 9, sx = Math.cos(sp), s0 = (0.55 + 0.45 * (e / flip)) * S0; g.save(); g.translate(cx, cy); g.scale(Math.abs(sx) * s0, s0);
    g.shadowColor = Q[1]; g.shadowBlur = 20 + 50 * (e / flip); g.fillStyle = frameGrad(g, q, 280, 400); g.beginPath(); g.roundRect(-140, -200, 280, 400, 22); g.fill(); g.shadowBlur = 0;
    g.fillStyle = "#0c1226"; g.beginPath(); g.roundRect(-131, -191, 262, 382, 15); g.fill(); tx(g, "L", 0, -10, d(160), Q[1]); tx(g, "LEGEND MAKER", 0, 120, d(22), Q[1]); g.restore(); }
  else { const fe = Math.min(1, (e - flip) / 0.25); g.save(); g.translate(cx, cy); g.scale((0.6 + 0.4 * fe), 1); card(g, t, 0, 0, S0, { glow: Q[1] }); g.restore();
    if (e < flip + 0.35) { g.fillStyle = `rgba(255,255,255,${(1 - (e - flip) / 0.35).toFixed(2)})`; g.fillRect(0, 0, SW, SH); } }
  if (e >= flip) {
    const cnt = Math.round(lp(40, OVR, Math.min(1, (e - flip) / 0.8))), sl = clamp((e - flip - 0.9) / 0.18);
    tx(g, String(cnt), 300, 1270, d(200), ratingC(cnt, t)); tx(g, "OVERALL", 300, 1375, d(48), "#9fb0d0");
    if (sl > 0) { g.save(); g.translate(740, 1240); g.scale(2.2 - 1.2 * sl, 2.2 - 1.2 * sl); g.globalAlpha = sl; g.fillStyle = frameGrad(g, q, 480, 90); g.beginPath(); g.roundRect(-230, -46, 460, 92, 46); g.fill(); tx(g, Q[3] + " CARD", 0, 4, d(64), "#141414"); g.restore(); }
    if (e >= flip + 0.9) { tx(g, "🛡️", 610, 1352, `46px ${EMO}`, "#fff"); tx(g, "IRON MAN", 650, 1354, d(62), "#ffd23f", "left"); }
  }
  if (e >= flip + 0.9) button(g, { x: 190, y: 1430, w: 700, h: 124 }, "START CAREER ▶", "#ffd23f", "Rookie year, age 21", "#141414", { t, px: 76, subPx: 26, press: false });
}

// 5. Draft night (drawScene 'draft'): the stage, the big screen, two spotlights, the podium; the call types out, then the name
export function draftNight(g, t, e, s = {}) {
  g.fillStyle = "#05060c"; g.fillRect(0, 0, SW, SH);
  g.save(); g.globalCompositeOperation = "lighter"; for (const sx0 of [40, SW - 40]) { const lg = g.createLinearGradient(sx0, 0, 540, 1500); lg.addColorStop(0, "rgba(255,240,200,.28)"); lg.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = lg; g.beginPath(); g.moveTo(sx0 - 30, 0); g.lineTo(sx0 + 30, 0); g.lineTo(760, 1560); g.lineTo(320, 1560); g.fill(); } g.restore();
  rr(g, 60, 150, 960, 520, 20, "#0c1430", "#2a3a6a", 4);
  tx(g, "HOOPS DRAFT", 540, 250, d(110), "#ffb02e"); tx(g, `ROUND 1 · PICK ${s.pick ?? 7}`, 540, 350, d(66), "#9fb0d0");
  const say = (str, y, at, sz, col) => { const n = Math.floor(Math.max(0, e - at) * 40); if (n > 0) txf(g, str.slice(0, n), 540, y, sz, 900, col); };
  say(`WITH THE #${s.pick ?? 7} PICK IN THE DRAFT...`, 460, 0.3, 60, "#fff"); say(`THE ${(s.club || "Harbor City").toUpperCase()} SELECT...`, 560, 1.3, 60, "#fff");
  // the podium
  g.fillStyle = "#1a2240"; g.beginPath(); g.moveTo(780, 1150); g.lineTo(1000, 1150); g.lineTo(970, 1480); g.lineTo(810, 1480); g.fill(); tx(g, "HOOPS", 890, 1240, d(44), "#ffb02e"); g.fillStyle = "#333"; g.fillRect(886, 1080, 8, 70);
  if (e > (s.nameAt ?? 2.4)) { const k = clamp((e - (s.nameAt ?? 2.4)) / 0.25), sc = 1.6 - 0.6 * k; g.save(); g.globalAlpha = k; g.translate(540, 820); g.scale(sc, sc); txf(g, NATE.name.toUpperCase(), 0, 0, 160, 980, "#ffd23f"); g.restore();
    g.save(); g.globalAlpha = k; tx(g, `HOOPER · ${OVR} OVERALL`, 540, 940, d(64), "#fff"); g.restore();
    for (let i = 0; i < 7; i++) if (((e * 9 + i * 7) | 0) % 5 === 0) { g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.arc((i * 263 + Math.floor(e * 9) * 131) % SW, 1050 + (i * 41) % 300, 9, 0, TAU); g.fill(); }
    athlete(g, 420, 1330, 2.6 + 0.04 * Math.sin(t * 3), NATE.look); }
  crowd(g, t, 1660);
}

// 6. SEASON n IN REVIEW (drawScene 'ticker'): the club's record and one tile per game, W or L, popping in one by one
export function reviewScreen(g, t, e, s) {
  g.fillStyle = "#070a14"; g.fillRect(0, 0, SW, SH);
  tx(g, `SEASON ${s.n} IN REVIEW`, 540, 170, d(100), "#ffb02e");
  const shown = Math.min(s.games.length, Math.floor(e / (s.step || 0.2))), w = s.games.slice(0, shown).filter((x) => x.w).length, l = shown - w;
  tx(g, `${s.club.toUpperCase()}  ${w}-${l}`, 540, 280, d(90), w >= l ? "#3ddc84" : "#ff8a8a");
  s.games.slice(0, shown).forEach((gm, i) => { const x = 290 + (i % 2) * 500, y = 440 + Math.floor(i / 2) * 210, k = Math.min(1, (e - i * (s.step || 0.2)) / 0.2), hot = s.hot && s.hot.includes(i);
    g.save(); g.translate(x, y); g.scale(1, k); panel(g, -230, -90, 460, 180, gm.w ? "#3ddc84" : "#ff5f6a", 22);
    tx(g, gm.w ? "W" : "L", -150, -26, d(100), gm.w ? "#3ddc84" : "#ff5f6a"); tx(g, `${gm.a}-${gm.b}`, 60, -26, d(80), "#fff"); tx(g, "vs " + gm.vs, 0, 50, f(28, 800), "#9fb0d0");
    if (hot) { rr(g, -230, -90, 460, 180, 22, null, "#ff5f6a", 8 + 3 * Math.sin(t * 10)); } g.restore(); });
  crowd(g, t, 1660);
}

// 7. The big moments (drawMG): the arena, the athlete, the title and the line under it, the bar or the mash, the result word
// s.type "bar": s.pos (0..1 needle), s.zc / s.zw (the zone), s.res, s.rt (seconds since the stop)
// s.type "mash": s.m (0..1 how full), s.res, s.rt; s.toast: the message at the top afterwards
export function mgScreen(g, t, s) {
  arena(g, t, { hype: !!s.res, jb: s.jb });
  const replay = s.res === "perfect" && s.rt < 1.4 && !s.noReplay;
  if (replay) { g.save(); g.fillStyle = "rgba(0,0,0,.25)"; for (let y = 0; y < SH; y += 6) g.fillRect(0, y, SW, 2); tx(g, "● REPLAY", 900, 200, d(52), Math.floor(t * 3) % 2 ? "#ff5f6a" : "#ffb0b0"); g.restore(); }
  // the athlete on the court, and the shot (bar): the ball arcs to the hoop and a gold ring opens
  const ax = 200, ay = 1320; g.save(); g.globalAlpha = 0.95; athlete(g, ax, ay, 2.6, NATE.look, { noBall: s.type === "bar" && !!s.res }); g.restore();
  if (s.type === "bar" && s.res) { const k = Math.min(1, s.rt / 0.55), tx2 = 860, ty2 = 860, bx = lp(ax + 90, tx2, k), by = lp(ay - 170, ty2, k) - Math.sin(k * Math.PI) * 260;
    ballG(g, bx, by, 34); if (k >= 1) { g.save(); g.globalAlpha = Math.max(0, 1 - (s.rt - 0.55) * 2); g.strokeStyle = "#ffd23f"; g.lineWidth = 8; g.beginPath(); g.arc(tx2, ty2, 40 + (s.rt - 0.55) * 220, 0, TAU); g.stroke(); g.restore(); } }
  tx(g, s.title, 540, 300, d(s.title.length > 10 ? 108 : 140), "#ffd23f");
  g.font = f(36, 800); wrap(g, s.sub, 540, 400, 960, 48, "#fff", "center");
  if (!s.res) { g.font = f(30, 700); wrap(g, s.how, 540, 520, 960, 42, "#9fb0d0", "center"); }
  const x0 = 90, w = 900, y = 640, h = 110;
  if (s.type === "bar") {
    rr(g, x0, y, w, h, 55, "#121a2e", "rgba(255,255,255,.25)", 4);
    rr(g, x0 + (s.zc - s.zw / 2) * w, y + 10, s.zw * w, h - 20, 40, "#3ddc84"); rr(g, x0 + (s.zc - s.zw / 6) * w, y + 10, s.zw / 3 * w, h - 20, 32, "#ffd23f");
    const nx = x0 + s.pos * w; g.fillStyle = "#fff"; g.fillRect(nx - 7, y - 26, 14, h + 52); g.beginPath(); g.moveTo(nx - 22, y - 40); g.lineTo(nx + 22, y - 40); g.lineTo(nx, y - 14); g.fill();
  }
  if (s.type === "mash") {
    rr(g, x0, y, w, h, 55, "#3a1a20", "rgba(255,255,255,.25)", 4); rr(g, x0, y, Math.max(h, w * clamp(s.m)), h, 55, "#ff8a2e");
    tx(g, "YOU", x0 + 10, y - 50, d(60), "#ff8a2e", "left"); tx(g, "THEM", x0 + w - 10, y - 50, d(60), "#ff5f6a", "right");
    if (!s.res) { tx(g, "TAP! TAP! TAP!", 540, 860, d(110 + Math.sin(t * 20) * 6), "#fff"); rr(g, 240, 940, 600, 16, 8, "#1f2a46"); rr(g, 240, 940, 600 * Math.max(0, 1 - (s.tt || 0) / 4.5), 16, 8, "#ffb02e"); }
  }
  if (s.res) { const words = s.words || { perfect: "PERFECT!", hit: "NICE!", miss: "MISSED!" }, cc = s.res === "miss" ? "#ff8a8a" : s.res === "perfect" ? "#ffd23f" : "#3ddc84", sc = 1 + Math.max(0, 0.3 - s.rt) * 1.5;
    g.save(); g.translate(540, 900); g.scale(sc, sc); g.lineJoin = "round"; g.font = d(170); g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 14; g.strokeStyle = "rgba(4,8,18,.9)"; g.strokeText(words[s.res], 0, 0); g.fillStyle = cc; g.fillText(words[s.res], 0, 0); g.restore(); }
  else if (s.type === "bar") tx(g, "TAP · CLICK · SPACE", 540, 830, f(34, 900), `rgba(255,255,255,${0.5 + Math.sin(t * 6) * 0.3})`);
  if (s.toast) { const a = clamp(s.toast.k * 4); g.save(); g.globalAlpha = a; rr(g, 140, 150, 800, 84, 20, "#1f4a34", "#3ddc84", 4); tx(g, s.toast.t, 540, 193, f(40, 800), "#bff5d6"); g.restore(); }
}

// the laptop's own screen (seen small, from across the room): the same screens, squeezed into 1280 x 800
export function laptopFrame(sc, fn) {
  const g = sc.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#0f1834"; g.fillRect(0, 0, sc.width, sc.height);
  const k = sc.height / SH; g.save(); g.translate((sc.width - SW * k) / 2, 0); g.scale(k, k); fn(g); g.restore();
  // fill the sides with the stadium glow so the whole panel lights up
  const lg = g.createLinearGradient(0, 0, 0, sc.height); lg.addColorStop(0, "#1b1442"); lg.addColorStop(1, "#060914"); g.fillStyle = lg; const sw = (sc.width - SW * k) / 2; g.fillRect(0, 0, sw, sc.height); g.fillRect(sc.width - sw, 0, sw, sc.height);
}

// 8. The career table (drawCareer, legend-maker.js 955-975): name, the line under it, YR / AGE / CLUB / PPG / RPG / APG /
// SEASON, the fresh season row highlighted; a season with only bad notes ('Injury: played hurt', line 262) shows in red.
// e: seconds since the screen came up (the row drops in at 0.15 s)
export function careerScreen(g, t, e) {
  bg(g, t);
  txf(g, NATE.name.toUpperCase(), 540, 150, 120, 1000, "#fff");
  tx(g, `hooper · age 21 · ${OVR} overall · Harbor City · iron man`, 540, 240, f(32, 700), "#9fb0d0");
  panel(g, 40, 300, 1000, 330, "rgba(255,255,255,.1)", 24);
  const cx = [90, 175, 255, 640, 785, 930];
  ["YR", "AGE", "CLUB", "PPG", "RPG", "APG"].forEach((h, i) => tx(g, h, cx[i], 352, d(40), "#ffb02e", i === 2 ? "left" : "center"));
  const k = clamp((e - 0.15) / 0.2);
  if (k > 0) {
    g.save(); g.globalAlpha = k; g.translate(0, (1 - k) * 30);
    rr(g, 56, 392, 968, 212, 16, "rgba(255,210,63,.16)");
    const y = 450; tx(g, "1", cx[0], y, f(40), "#eef1f8"); tx(g, "21", cx[1], y, f(40), "#9fb0d0"); tx(g, "Harbor City", cx[2], y, f(36, 700), "#cfd8e0", "left");
    ["18.4", "7.4", "6.4"].forEach((v, q) => tx(g, v, cx[3 + q], y, f(40), "#eef1f8"));
    tx(g, "SEASON", 90, 515, d(34), "#ffb02e", "left");
    tx(g, "✓✗ Injury: played hurt", 90, 565, f(50, 800), "#ff8a8a", "left");
    if (e > 0.45) rr(g, 56, 392, 968, 212, 16, null, "#ff5f6a", 5 + 3 * Math.sin(t * 10));
    g.restore();
  }
  // the legend and the trophy case
  panel(g, 40, 670, 1000, 780, "rgba(255,255,255,.1)", 24);
  g.save(); g.beginPath(); g.roundRect(40, 670, 520, 780, 24); g.clip(); g.fillStyle = TEAM[NATE.look.c1] + "30"; g.fillRect(40, 670, 520, 780); athlete(g, 300, 1290, 3.2, NATE.look); g.restore();
  tx(g, "LEGACY", 800, 900, d(60), "#9fb0d0"); tx(g, "214", 800, 1030, d(170), "#ffd23f"); tx(g, "1 season", 800, 1150, f(42, 700), "#9fb0d0");
}
