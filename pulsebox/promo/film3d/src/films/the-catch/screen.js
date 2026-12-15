// THE CATCH: Reel Legends on a computer screen, drawn the way the game draws it (reel-legends.html): the title screen
// (REEL / LEGENDS, "Cast · Hook · Reel · Collect them all", Go Fishing), the side view of a stormy night at the Abyss
// Trench (rain, a lightning flash, the Deep Diver, the line, the "!" over the bobber), and the Aquarium screen with its
// tank line ("Fish Bowl · 3/3 fish") and the fish swimming in it (drawEel is the game's eel drawing, ported).
import { canvas, ctex } from "../../sets/kit.js";

const TAU = Math.PI * 2;
const hexA = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const LEV = { c: ["#10002a", "#6a40c0", "#a060ff", "#40ffff"], frill: 1 };
const KING = { c: ["#d0a060", "#fff0c8", "#ffcf5a", "#a07030"] };   // King Carpstone
const KRAKEN = { c: ["#8a2a4a", "#ff90b0", "#6a1a3a", "#ffe0f0"] };   // Kraken Calf
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// the game's drawEel (frill, gradient body, star spots, the eye and mouth), facing right
export function drawEel(g, f, L, t) {
  const n = L / 2, c = f.c, w = L * 0.065, N = 22, pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N, x = n - u * L; pts.push([x, Math.sin(u * 7 - t * 6) * L * 0.045 * u, w * (u < 0.1 ? 0.75 + u * 2.5 : 1 - (u - 0.1) * 0.95)]); }
  if (f.frill) { g.fillStyle = c[2]; g.beginPath(); pts.forEach(([x, y, ww], i) => { const fh = ww + L * 0.04 * (0.6 + 0.4 * Math.sin(i * 1.3 - t * 8)); i ? g.lineTo(x, y - fh) : g.moveTo(x, y - fh); }); for (let i = N; i >= 0; i--) g.lineTo(pts[i][0], pts[i][1]); g.fill(); }
  const path = () => { g.beginPath(); pts.forEach(([x, y, ww], i) => i ? g.lineTo(x, y - ww) : g.moveTo(x, y - ww)); for (let i = N; i >= 0; i--) g.lineTo(pts[i][0], pts[i][1] + pts[i][2]); g.closePath(); };
  path(); const gr = g.createLinearGradient(0, -w, 0, w); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fill();
  g.save(); g.clip(); g.fillStyle = hexA(c[3], 0.7); const r = seeded(99); for (let i = 0; i < 18; i++) { const p = pts[1 + Math.floor(r() * (N - 2))]; g.beginPath(); g.arc(p[0], p[1] + (r() - 0.5) * w, L * 0.012, 0, TAU); g.fill(); } g.restore();
  path(); g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 1; g.stroke();
  const [hx, hy] = pts[1]; g.fillStyle = "#fff"; g.beginPath(); g.arc(hx + L * 0.01, hy - w * 0.3, L * 0.018, 0, TAU); g.fill(); g.fillStyle = "#111"; g.beginPath(); g.arc(hx + L * 0.014, hy - w * 0.3, L * 0.011, 0, TAU); g.fill();
  g.strokeStyle = "rgba(0,0,0,.5)"; g.lineWidth = Math.max(1, L * 0.006); g.beginPath(); g.moveTo(n, pts[0][1] + w * 0.2); g.lineTo(n - L * 0.05, pts[0][1] + w * 0.35); g.stroke();
}
// a plain game-style fish (oval body, tail, eye), facing right
function drawFish(g, f, L, t, round = 0.42) {
  const c = f.c, h = L * round; g.fillStyle = c[2]; g.beginPath(); g.moveTo(-L * 0.38, 0); g.lineTo(-L * 0.62, -h * 0.55 + Math.sin(t * 8) * 3); g.lineTo(-L * 0.62, h * 0.55 + Math.sin(t * 8) * 3); g.closePath(); g.fill();
  const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, L * 0.45, h / 2, 0, 0, TAU); g.fill();
  g.fillStyle = c[3]; g.beginPath(); g.moveTo(-L * 0.1, -h * 0.45); g.quadraticCurveTo(0, -h * 0.85, L * 0.15, -h * 0.45); g.fill();
  g.fillStyle = "#fff"; g.beginPath(); g.arc(L * 0.28, -h * 0.08, L * 0.05, 0, TAU); g.fill(); g.fillStyle = "#111"; g.beginPath(); g.arc(L * 0.3, -h * 0.08, L * 0.03, 0, TAU); g.fill();
}

export function makeScreen(w = 1280, h = 720) {
  const c = canvas(w, h), g = c.getContext("2d"), tex = ctex(c);
  const S = w / 1280;
  const display = (px) => `400 ${px * S}px 'Luckiest Guy', Nunito, sans-serif`, body = (px, wt = 900) => `${wt} ${px * S}px Nunito, sans-serif`;
  const chip = (x, y, txt, sub) => { g.font = body(26); const tw = Math.max(g.measureText(txt).width, sub ? g.measureText(sub).width : 0) + 40 * S; g.fillStyle = "rgba(6,16,32,.78)"; g.beginPath(); g.roundRect(x, y, tw, 70 * S, 16 * S); g.fill(); g.strokeStyle = "rgba(255,255,255,.25)"; g.lineWidth = 3 * S; g.stroke();
    g.fillStyle = "#ffffff"; g.textAlign = "left"; g.textBaseline = "top"; g.font = display(26); g.fillText(txt, x + 20 * S, y + 8 * S); if (sub) { g.font = body(20, 800); g.fillStyle = "#9ec6e6"; g.fillText(sub, x + 20 * S, y + 40 * S); } return tw; };
  function title(t) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#79c8ff"); gr.addColorStop(0.55, "#cfeeff"); gr.addColorStop(0.56, "#3aa6b8"); gr.addColorStop(1, "#0b2e3e"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#3f9a3a"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc((i * 110 + 30) * S, h * 0.55 - 10 * S, (50 + (i % 3) * 18) * S, Math.PI, TAU); g.fill(); }
    g.fillStyle = "#5fb548"; g.fillRect(0, h * 0.55 - 4 * S, w, 14 * S);
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 3 * S; for (let i = 0; i < 9; i++) { const y = h * 0.6 + i * 30 * S, x = ((i * 170 + t * 40) % (w + 200)) - 100; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 120 * S, y); g.stroke(); }
    // the logo: REEL on LEGENDS, gold on dark outline
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    for (const [txt, y, px, col] of [["REEL", h * 0.2, 120, "#ffd23f"], ["LEGENDS", h * 0.38, 150, "#ffffff"]]) { g.font = display(px); g.lineWidth = px * 0.22 * S; g.strokeStyle = "#0a2a4a"; g.strokeText(txt, w / 2, y); g.fillStyle = col; g.fillText(txt, w / 2, y); }
    g.font = body(30); g.fillStyle = "#ffffff"; g.lineWidth = 6 * S; g.strokeStyle = "rgba(10,42,74,.8)"; g.strokeText("Cast · Hook · Reel · Collect them all", w / 2, h * 0.53); g.fillText("Cast · Hook · Reel · Collect them all", w / 2, h * 0.53);
    const bw = 360 * S, bh = 92 * S, by = h * 0.72; g.fillStyle = "#5dff8f"; g.beginPath(); g.roundRect(w / 2 - bw / 2, by - bh / 2, bw, bh, 26 * S); g.fill(); g.strokeStyle = "#0a3a1a"; g.lineWidth = 5 * S; g.stroke();
    g.font = display(44); g.fillStyle = "#0a3a1a"; g.fillText("Go Fishing", w / 2, by + 3 * S);
    tex.needsUpdate = true; return tex;
  }
  // the stormy night at the Abyss Trench, side on. o: flash, bite (the "!"), tension (0..1, the line reddening), hint
  function storm(t, o = {}) {
    const wy = h * 0.42;
    const gr = g.createLinearGradient(0, 0, 0, wy); gr.addColorStop(0, "#02040e"); gr.addColorStop(1, "#1c2640"); g.fillStyle = gr; g.fillRect(0, 0, w, wy);
    g.fillStyle = "#262e48"; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(((i * 190 + t * 12) % (w + 300)) - 150, (40 + (i % 3) * 40) * S, 170 * S, 46 * S, 0, 0, TAU); g.fill(); }
    const wg = g.createLinearGradient(0, wy, 0, h); wg.addColorStop(0, "#1a4a7a"); wg.addColorStop(0.4, "#081e3a"); wg.addColorStop(1, "#01040c"); g.fillStyle = wg; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 20) g.lineTo(x, wy + Math.sin(x * 0.011 + t * 1.3) * 9 * S + Math.sin(x * 0.027 - t * 2.1) * 4 * S); g.lineTo(w, h); g.fill();
    // glowing deep fish
    for (let i = 0; i < 16; i++) { const x = (i * 83 + Math.sin(t + i) * 20) % w, y = h * 0.62 + ((i * 47) % 200) * S; g.fillStyle = hexA(["#60e0ff", "#80c0ff", "#40ff80"][i % 3], 0.8); g.beginPath(); g.arc(x, y, 4 * S, 0, TAU); g.fill(); }
    // the boat at the left with the fisher, the line out to the bobber
    const bx = 170 * S, by = wy - 4 * S + Math.sin(t * 1.3) * 6 * S; g.fillStyle = "#ff7a2a"; g.beginPath(); g.moveTo(bx - 120 * S, by - 20 * S); g.lineTo(bx + 130 * S, by - 20 * S); g.lineTo(bx + 90 * S, by + 30 * S); g.lineTo(bx - 100 * S, by + 30 * S); g.closePath(); g.fill();
    g.fillStyle = "#f4f2ec"; g.fillRect(bx - 110 * S, by - 14 * S, 230 * S, 10 * S); g.fillRect(bx - 90 * S, by - 80 * S, 70 * S, 60 * S); g.fillStyle = "#fff2c0"; g.beginPath(); g.arc(bx - 55 * S, by - 88 * S, 9 * S, 0, TAU); g.fill();
    g.fillStyle = "#ffd23f"; g.beginPath(); g.roundRect(bx + 20 * S, by - 78 * S, 34 * S, 50 * S, 10 * S); g.fill(); g.fillStyle = "#f6f4ef"; g.beginPath(); g.arc(bx + 37 * S, by - 96 * S, 20 * S, 0, TAU); g.fill();
    const tipX = bx + 150 * S, tipY = by - 170 * S; g.strokeStyle = "#f4f0ff"; g.lineWidth = 5 * S; g.beginPath(); g.moveTo(bx + 45 * S, by - 60 * S); g.quadraticCurveTo(bx + 110 * S, by - 150 * S + (o.bend || 0) * 60 * S, tipX, tipY + (o.bend || 0) * 80 * S); g.stroke();
    const bobX = w * 0.78, bobY = wy + Math.sin(t * 1.3 + 3) * 8 * S + (o.dip || 0) * 18 * S; g.strokeStyle = o.tension ? `rgb(255,${255 - o.tension * 200},${255 - o.tension * 200})` : "rgba(255,255,255,.9)"; g.lineWidth = (2 + (o.tension || 0) * 3) * S;
    g.beginPath(); g.moveTo(tipX, tipY + (o.bend || 0) * 80 * S); g.quadraticCurveTo((tipX + bobX) / 2, wy - 40 * S + (o.tension ? -60 * S * o.tension : 40 * S), bobX, bobY); g.stroke();
    g.fillStyle = "#ff3a3a"; g.beginPath(); g.arc(bobX, bobY - 4 * S, 12 * S, Math.PI, TAU); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(bobX, bobY - 4 * S, 12 * S, 0, Math.PI); g.fill();
    // rain
    g.strokeStyle = "rgba(190,210,240,.5)"; g.lineWidth = 2 * S; for (let i = 0; i < 140; i++) { const x = ((i * 97 + t * 300) % (w + 60)) - 30, y = ((i * 53 + t * 1300) % (h + 60)) - 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 10 * S, y + 34 * S); g.stroke(); }
    // the HUD: spot, weather and time chips
    chip(24 * S, 22 * S, "Abyss Trench", "Stormy · Night");
    if (o.bite) { const k = Math.min(1, o.bite * 5), r = 46 * S * (0.6 + 0.4 * k); g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(bobX, bobY - 110 * S, r, 0, TAU); g.fill(); g.strokeStyle = "#1a1a2a"; g.lineWidth = 5 * S; g.stroke();
      g.fillStyle = "#1a1a2a"; g.font = body(64); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("!", bobX, bobY - 106 * S); }
    if (o.hint) { g.font = o.now ? display(52) : body(32); g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 8 * S; g.strokeStyle = "rgba(0,0,0,.8)"; g.strokeText(o.hint, w / 2, h - 70 * S); g.fillStyle = o.now ? "#ffd23f" : "#ffffff"; g.fillText(o.hint, w / 2, h - 70 * S); }
    if (o.flash) { g.fillStyle = `rgba(232,240,255,${o.flash * 0.8})`; g.fillRect(0, 0, w, h); }
    tex.needsUpdate = true; return tex;
  }
  // the Aquarium screen: the tank (Blue theme, Gold Sand), its line, the fish
  function aq(t) {
    g.fillStyle = "#0a1a30"; g.fillRect(0, 0, w, h);
    g.font = display(46); g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("Aquarium", 40 * S, 52 * S);
    const tx = 40 * S, ty = 104 * S, tw = w - 80 * S, th = h - 200 * S; g.save(); g.beginPath(); g.roundRect(tx, ty, tw, th, 18 * S); g.clip();
    const gr = g.createLinearGradient(0, ty, 0, ty + th); gr.addColorStop(0, "#2a8ad0"); gr.addColorStop(1, "#0a2a5a"); g.fillStyle = gr; g.fillRect(tx, ty, tw, th);
    g.fillStyle = "rgba(255,255,255,.06)"; for (let i = 0; i < 4; i++) { const x = tx + tw * (0.1 + i * 0.27) + Math.sin(t * 0.5 + i) * 30; g.beginPath(); g.moveTo(x, ty); g.lineTo(x + 50 * S, ty); g.lineTo(x + 150 * S, ty + th); g.lineTo(x + 50 * S, ty + th); g.fill(); }
    const sy = ty + th * 0.84;
    // the fish: the Kraken Calf and King Carpstone small, the Void Leviathan across the middle
    const sw = (k, sp, ph) => tx + tw * (0.5 + 0.36 * Math.sin(t * sp + ph)) , dirOf = (sp, ph) => Math.cos(t * sp + ph) >= 0 ? 1 : -1;
    g.save(); g.translate(sw(0, 0.35, 2), ty + th * 0.28); g.scale(dirOf(0.35, 2), 1); drawFish(g, KING, 130 * S, t, 0.5); g.restore();
    g.save(); g.translate(sw(0, 0.28, 4.5), ty + th * 0.68); g.scale(dirOf(0.28, 4.5), 1); drawFish(g, KRAKEN, 120 * S, t + 1, 0.36); g.restore();
    const lx = tx + tw * (0.5 + 0.18 * Math.sin(t * 0.25)), ldir = Math.cos(t * 0.25) >= 0 ? 1 : -1; c.eel = [lx, ty + th * 0.47 + Math.sin(t) * 8 * S]; g.save(); g.translate(lx, ty + th * 0.47 + Math.sin(t) * 8 * S); g.scale(ldir, 1); drawEel(g, LEV, 203 * 1.55 * S, t); g.restore();
    g.fillStyle = "#e8cf8a"; g.beginPath(); g.moveTo(tx, ty + th); g.lineTo(tx, sy); for (let x = 0; x <= tw; x += 20) g.lineTo(tx + x, sy + Math.sin(x * 0.02) * 5 * S); g.lineTo(tx + tw, ty + th); g.fill();
    g.strokeStyle = "rgba(230,248,255,.7)"; g.lineWidth = 2 * S; for (let i = 0; i < 18; i++) { const x = tx + ((i * 151) % tw), y = sy - ((t * 60 + i * 37) % (th * 0.8)); g.beginPath(); g.arc(x + Math.sin(y * 0.05) * 4, y, (2 + (i % 3)) * S, 0, TAU); g.stroke(); }
    g.fillStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.moveTo(tx + tw * 0.05, ty); g.lineTo(tx + tw * 0.18, ty); g.lineTo(tx + tw * 0.06, ty + th); g.lineTo(tx, ty + th); g.fill();
    g.restore(); g.strokeStyle = "#8ab0d0"; g.lineWidth = 6 * S; g.beginPath(); g.roundRect(tx, ty, tw, th, 18 * S); g.stroke();
    g.font = body(34); g.fillStyle = "#cfe6ff"; g.textAlign = "center"; g.fillText("Fish Bowl · 3/3 fish", w / 2, h - 46 * S);
    tex.needsUpdate = true; return tex;
  }
  return { tex, title, storm, aq, canvas: c };
}
