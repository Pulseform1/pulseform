// CORE DIVE: the 2D layer: the game's HUD (dig-deep.html lines 181-195: FUEL / HULL / CARGO bars with "n / max", the depth
// in metres and "Layer n: Name" under it, the coin pill), the NEW LAYER banner (line 2235), the toasts (2219, 2234), the ore
// pops, the "Cargo sold!" tally (line 230), the Base Camp upgrade cards (line 215), the arrow pad (line 198), and the film's own
// blocky-world bits: name tags over heads, chat bubbles, big pop-up labels. Everything solid (no see-through text panels).
export const W = 1080, H = 1920;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { k = clamp(k); const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
export const INK = "#1d1b1f", DISP = "'Luckiest Guy', 'Bungee', sans-serif", BODY = "Nunito, sans-serif";
export const fmt = (n) => Math.round(n).toLocaleString("en-US");

export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
export function txt(g, s, x, y, px, fill = "#ffffff", { font = DISP, weight = 400, align = "center", stroke = INK, sw = 0.16, base = "middle", maxW = 0 } = {}) {
  g.save(); g.font = `${weight} ${px}px ${font}`; g.textAlign = align; g.textBaseline = base; g.lineJoin = "round";
  if (maxW) { let p = px; while (g.measureText(s).width > maxW && p > 12) { p -= 2; g.font = `${weight} ${p}px ${font}`; } px = p; }
  if (stroke) { g.lineWidth = px * sw; g.strokeStyle = stroke; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); g.restore(); return px;
}
// a pop-in scale (0..1 time k over ~0.25 s): overshoot then settle
export const popS = (a, d = 0.22) => 0.55 + 0.45 * back(a / d);

// ---------------------------------------------------------------- the game HUD
// o: { fuel: [v, max], hull: [v, max], cargo: [v, max], depth, layer, coins, t, a (alpha), bars (show the bars panel) }
export function hud(g, o) {
  const a = o.a ?? 1; if (a <= 0) return; g.save(); g.globalAlpha = a;
  if (o.bars !== false) {
    const x = 44, y = 118, w = 500, h = 214;
    g.fillStyle = "#140c08"; rr(g, x, y, w, h, 28); g.fill(); g.lineWidth = 5; g.strokeStyle = "#5a4230"; g.stroke();
    const row = (i, label, v, max, grad, warn) => { const yy = y + 42 + i * 66, bx = x + 168, bw = 300, bh = 44;
      txt(g, label, x + 26, yy + 2, 40, "#fbf3e8", { align: "left", sw: 0.14 });
      g.fillStyle = "#000000"; rr(g, bx, yy - bh / 2, bw, bh, 16); g.fill(); g.lineWidth = 4; g.strokeStyle = "#4a3a30"; g.stroke();
      const f = clamp(v / max), blink = warn && Math.floor(o.t * 4) % 2 === 1;
      if (f > 0) { const gr = g.createLinearGradient(bx, 0, bx + bw, 0); gr.addColorStop(0, grad[0]); gr.addColorStop(1, grad[1]); g.fillStyle = gr; g.save(); g.globalAlpha = a * (blink ? 0.45 : 1); rr(g, bx + 4, yy - bh / 2 + 4, Math.max(14, (bw - 8) * f), bh - 8, 12); g.fill(); g.restore(); }
      txt(g, `${Math.ceil(v)} / ${max}`, bx + bw / 2, yy + 2, 30, "#ffffff", { font: BODY, weight: 900, sw: 0.22 }); };
    const fuelLow = o.fuel[0] / o.fuel[1] < 0.22, full = o.cargo[0] >= o.cargo[1];
    row(0, "FUEL", o.fuel[0], o.fuel[1], fuelLow ? ["#ff3030", "#ff8040"] : ["#ffb020", "#ffe060"], fuelLow);
    row(1, "HULL", o.hull[0], o.hull[1], o.hull[0] / o.hull[1] < 0.3 ? ["#ff3030", "#ff8040"] : ["#40c060", "#90ff80"], false);
    row(2, "CARGO", o.cargo[0], o.cargo[1], full ? ["#c060ff", "#ff80e0"] : ["#4a90ff", "#80d0ff"], false);
  }
  if (o.coins != null) { const w = 250, x = W - 44 - w, y = 128; g.fillStyle = "#140c08"; rr(g, x, y, w, 84, 24); g.fill(); g.lineWidth = 5; g.strokeStyle = "#5a4230"; g.stroke(); coin(g, x + 50, y + 42, 26); txt(g, fmt(o.coins), x + 92, y + 46, 50, "#ffffff", { align: "left" }); }
  if (o.depth != null) {
    const y = o.bars === false ? 210 : 418;
    txt(g, `${fmt(Math.max(0, o.depth))} m`, W / 2, y, 118, "#ffffff", { sw: 0.2 });
    if (o.layer) { g.save(); g.font = `900 40px ${BODY}`; const tw = g.measureText(o.layer).width + 56; g.restore(); g.fillStyle = "#140c08"; rr(g, W / 2 - tw / 2, y + 62, tw, 60, 30); g.fill(); txt(g, o.layer, W / 2, y + 93, 40, "#f4e8d0", { font: BODY, weight: 900, stroke: null }); }
  }
  g.restore();
}
export function coin(g, x, y, r) { g.save(); const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r); gr.addColorStop(0, "#fff3b0"); gr.addColorStop(0.5, "#ffd23f"); gr.addColorStop(1, "#b8860b"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.lineWidth = 4; g.strokeStyle = "#8a6208"; g.stroke(); g.restore(); }

// the NEW LAYER banner: "NEW LAYER n OF 10", the name big in the layer's colour, the game's one-line description (solid panel)
export function layerBanner(g, n, name, col, desc, a, y = H * 0.6, dur = 1.6) {
  if (a < 0 || a > dur) return; const k = clamp(a / 0.14), out = a > dur - 0.18 ? clamp((dur - a) / 0.18) : 1, s = popS(a, 0.2);
  g.save(); g.globalAlpha = Math.min(k, out); g.translate(W / 2, y); g.scale(s, s);
  const w = 900, h = desc ? 270 : 210; g.fillStyle = "#140c08"; rr(g, -w / 2, -h / 2, w, h, 36); g.fill(); g.lineWidth = 8; g.strokeStyle = col; g.stroke();
  txt(g, `NEW LAYER ${n} OF 10`, 0, -h / 2 + 46, 40, "#f4e8d0", { font: BODY, weight: 900, stroke: null });
  txt(g, name, 0, -h / 2 + 128, 104, col, { sw: 0.2, maxW: 820 });
  if (desc) txt(g, desc, 0, h / 2 - 44, 34, "#ffffff", { font: BODY, weight: 800, stroke: null, maxW: 840 });
  g.restore();
}
// a toast (the game's gold / pink / red messages) on a solid pill
export function toast(g, s, col, a, y, dur = 1.8, px = 52) {
  if (a < 0 || a > dur) return; const k = clamp(a / 0.12), out = a > dur - 0.15 ? clamp((dur - a) / 0.15) : 1, sc = popS(a, 0.2);
  g.save(); g.globalAlpha = Math.min(k, out); g.translate(W / 2, y); g.scale(sc, sc); g.font = `400 ${px}px ${DISP}`; const tw = Math.min(980, g.measureText(s).width + 70);
  g.fillStyle = "#140c08"; rr(g, -tw / 2, -px * 0.85, tw, px * 1.7, px * 0.85); g.fill(); g.lineWidth = 6; g.strokeStyle = col; g.stroke();
  txt(g, s, 0, px * 0.06, px, col, { sw: 0.12, maxW: tw - 50 }); g.restore();
}
// "+ Copper" ore pop, rising from a point
export function orePop(g, x, y, s, col, a, dur = 1.0) { if (a < 0 || a > dur) return; const k = eo(a / 0.18), out = a > dur - 0.2 ? clamp((dur - a) / 0.2) : 1;
  g.save(); g.globalAlpha = out; g.translate(x, y - 70 * eo(a / dur)); g.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); txt(g, s, 0, 0, 64, col, { sw: 0.2 }); g.restore(); }
// a username tag over a head: small dark rounded label, white name
export function nameTag(g, x, y, name, a = 1) { if (a <= 0) return; g.save(); g.globalAlpha = clamp(a * 4); g.font = `900 34px ${BODY}`; const tw = g.measureText(name).width + 40;
  g.fillStyle = "#1d1b2a"; rr(g, x - tw / 2, y - 27, tw, 54, 27); g.fill(); g.lineWidth = 3; g.strokeStyle = "#ffffff"; g.stroke(); txt(g, name, x, y + 1, 34, "#ffffff", { font: BODY, weight: 900, stroke: null }); g.restore(); }
// a chat bubble: white rounded box, dark text, a tail pointing at (tx, ty)
export function chat(g, x, y, s, a, tx, ty, dur = 2, px = 50) {
  if (a < 0 || a > dur) return; const k = clamp(a / 0.1), out = a > dur - 0.15 ? clamp((dur - a) / 0.15) : 1, sc = popS(a, 0.18);
  g.save(); g.globalAlpha = Math.min(k, out); g.font = `900 ${px}px ${BODY}`; const tw = g.measureText(s).width + 64, th = px * 1.7;
  g.translate(x, y); g.scale(sc, sc);
  const bx = -tw / 2, by = -th / 2; g.fillStyle = "#ffffff"; g.strokeStyle = INK; g.lineWidth = 7; g.lineJoin = "round";
  g.beginPath(); g.roundRect(bx, by, tw, th, th * 0.42); const dx = (tx - x) / sc, dy = (ty - y) / sc, ax = clamp(dx * 0.35, bx + 40, bx + tw - 40);
  g.stroke(); g.fill();
  if (tx != null) { g.beginPath(); g.moveTo(ax - 22, dy > 0 ? th / 2 - 4 : -th / 2 + 4); g.lineTo(ax + clamp(dx * 0.3, -60, 60), dy > 0 ? th / 2 + 44 : -th / 2 - 44); g.lineTo(ax + 22, dy > 0 ? th / 2 - 4 : -th / 2 + 4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = "#ffffff"; g.fillRect(ax - 18, dy > 0 ? th / 2 - 10 : -th / 2 + 2, 36, 8); }
  txt(g, s, 0, 3, px, INK, { font: BODY, weight: 900, stroke: null }); g.restore();
}
// a big pop-up word label (yellow, thick dark outline) at a point
export function bigLabel(g, s, x, y, a, col = "#ffd23f", px = 96, rot = -0.05, dur = 99) { if (a < 0 || a > dur) return; const out = a > dur - 0.15 ? clamp((dur - a) / 0.15) : 1, sc = popS(a, 0.22);
  g.save(); g.globalAlpha = clamp(a / 0.08) * out; g.translate(x, y); g.rotate(rot); g.scale(sc, sc); txt(g, s, 0, 0, px, col, { sw: 0.2 }); g.restore(); }

// the arrow pad (line 198): left, right, down light up; up wears a red X (you cannot drill up)
export function dpad(g, x, y, lit, xUp, a) { if (a <= 0) return; g.save(); g.globalAlpha = a; const s = 118, key = (dx, dy, ch, on, ban) => { const kx = x + dx * s, ky = y + dy * s;
    g.fillStyle = on ? "#ffd23f" : "#2a1e16"; rr(g, kx - s / 2 + 6, ky - s / 2 + 6, s - 12, s - 12, 26); g.fill(); g.lineWidth = 7; g.strokeStyle = on ? "#fff0b8" : "#6a5040"; g.stroke();
    g.fillStyle = on ? "#2a1a00" : "#ffffff"; g.beginPath(); const r = 26, ang = { u: -Math.PI / 2, d: Math.PI / 2, l: Math.PI, r: 0 }[ch]; g.moveTo(kx + Math.cos(ang) * r, ky + Math.sin(ang) * r); g.lineTo(kx + Math.cos(ang + 2.4) * r, ky + Math.sin(ang + 2.4) * r); g.lineTo(kx + Math.cos(ang - 2.4) * r, ky + Math.sin(ang - 2.4) * r); g.closePath(); g.fill();
    if (ban > 0) { g.save(); g.globalAlpha = a * clamp(ban * 3); g.strokeStyle = INK; g.lineWidth = 26; g.lineCap = "round"; const q = 40 * popS(ban, 0.2); g.beginPath(); g.moveTo(kx - q, ky - q); g.lineTo(kx + q, ky + q); g.moveTo(kx + q, ky - q); g.lineTo(kx - q, ky + q); g.stroke(); g.strokeStyle = "#ff3a3a"; g.lineWidth = 14; g.stroke(); g.restore(); } };
  key(0, -1, "u", false, xUp); key(-1, 0, "l", lit.l, 0); key(1, 0, "r", lit.r, 0); key(0, 0, "d", lit.d, 0); g.restore(); }

// the "Cargo sold!" tally: rows slide in one by one, the total counts up (line 230, sellTick line 2420)
export function sellPanel(g, rows, a, y0 = 560, rowT = 0.26) {
  if (a < 0) return; const k = clamp(a / 0.15), sc = popS(a, 0.2), w = 880, rh = 92, h = 200 + rows.length * rh + 160;
  g.save(); g.globalAlpha = k; g.translate(W / 2, y0 + h / 2); g.scale(sc, sc); g.translate(-W / 2, -(y0 + h / 2));
  const x = (W - w) / 2; g.fillStyle = "#1e1610"; rr(g, x, y0, w, h, 40); g.fill(); g.lineWidth = 8; g.strokeStyle = "#5a4230"; g.stroke();
  txt(g, "Cargo sold!", W / 2, y0 + 84, 80, "#fbf3e8", { sw: 0.12 });
  let total = 0; rows.forEach((r, i) => { const ta = a - 0.25 - i * rowT; if (ta < 0) return; const yy = y0 + 160 + i * rh, sl = eo(ta / 0.25);
    g.save(); g.globalAlpha = k * clamp(ta / 0.12); g.translate(-30 * (1 - sl), 0); g.fillStyle = "#2a1e16"; rr(g, x + 40, yy, w - 80, rh - 14, 20); g.fill();
    g.fillStyle = r.col; g.strokeStyle = INK; g.lineWidth = 5; g.save(); g.translate(x + 100, yy + (rh - 14) / 2); g.rotate(r.gem ? Math.PI / 4 : 0.1); g.fillRect(-20, -20, 40, 40); g.strokeRect(-20, -20, 40, 40); g.restore();
    txt(g, r.name, x + 150, yy + (rh - 14) / 2 + 2, 46, "#fbf3e8", { font: BODY, weight: 900, align: "left", stroke: null });
    txt(g, "x" + r.n, x + 520, yy + (rh - 14) / 2 + 2, 42, "#bba88f", { font: BODY, weight: 900, stroke: null });
    txt(g, "+" + r.v, x + w - 70, yy + (rh - 14) / 2 + 4, 52, "#ffd23f", { align: "right", stroke: null }); g.restore(); total += r.v; });
  const shown = rows.reduce((s, r, i) => s + (a - 0.25 - i * rowT >= 0 ? r.v : 0), 0);
  const ty = y0 + 160 + rows.length * rh + 70; coin(g, W / 2 - 110, ty, 34); txt(g, fmt(shown), W / 2 - 60, ty + 6, 104, "#ffd23f", { align: "left", stroke: "#7a5000", sw: 0.12 });
  g.restore();
}
// the Base Camp upgrade cards (line 215 / UPS line 373): name, level name, pips, and a BUY that flashes green when bought
export function shopPanel(g, cards, a, y0 = 520) {
  if (a < 0) return; const k = clamp(a / 0.15), sc = popS(a, 0.2), w = 900, ch = 230, h = 150 + cards.length * (ch + 24) + 10;
  g.save(); g.globalAlpha = k; g.translate(W / 2, y0 + h / 2); g.scale(sc, sc); g.translate(-W / 2, -(y0 + h / 2));
  const x = (W - w) / 2; g.fillStyle = "#1e1610"; rr(g, x, y0, w, h, 40); g.fill(); g.lineWidth = 8; g.strokeStyle = "#5a4230"; g.stroke();
  txt(g, "Base Camp", W / 2, y0 + 78, 76, "#fbf3e8", { sw: 0.12 });
  cards.forEach((c, i) => { const yy = y0 + 140 + i * (ch + 24), bought = c.bought ?? 0, hot = bought > 0;
    g.fillStyle = "#2a1e16"; rr(g, x + 34, yy, w - 68, ch, 26); g.fill(); g.lineWidth = 6; g.strokeStyle = hot ? "#ffd23f" : "#5a4230"; g.stroke();
    txt(g, c.title, x + 70, yy + 52, 58, "#ffffff", { align: "left", sw: 0.1 });
    txt(g, c.lv, x + 70, yy + 112, 46, "#ffd23f", { font: BODY, weight: 900, align: "left", stroke: null });
    const pw = 52; for (let p = 0; p < c.max; p++) { g.fillStyle = p < c.level ? "#ffd23f" : "#3a2a1e"; rr(g, x + 70 + p * (pw + 10), yy + 160, pw, 20, 10); g.fill(); }
    const bx = x + w - 34 - 280, by = yy + 40; g.fillStyle = bought > 0 ? "#16261a" : "#3a2a10"; rr(g, bx, by, 240, 100, 22); g.fill(); g.lineWidth = 6; g.strokeStyle = bought > 0 ? "#3a6a3a" : "#8a6a2a"; g.stroke();
    if (bought > 0) txt(g, "BOUGHT!", bx + 120, by + 54, 50, "#8aff9a", { stroke: null }); else { coin(g, bx + 46, by + 50, 22); txt(g, fmt(c.cost), bx + 76, by + 54, 52, "#ffd23f", { align: "left", stroke: null }); } });
  g.restore();
}
// the game's title logo (line 101): DIG in gold, DEEP in white, tipped back a little
export function logo(g, x, y, a, s = 1) { if (a < 0) return; const sc = popS(a, 0.25) * s; g.save(); g.globalAlpha = clamp(a / 0.1); g.translate(x, y); g.rotate(-0.052); g.scale(sc, sc);
  const one = (str, dy, fill, sh1, sh2) => { g.font = `400 150px ${DISP}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.fillStyle = sh2; g.fillText(str, 0, dy + 18); g.fillStyle = sh1; g.fillText(str, 0, dy + 9); g.lineWidth = 16; g.strokeStyle = INK; g.strokeText(str, 0, dy); g.fillStyle = fill; g.fillText(str, 0, dy); };
  one("DIG", -70, "#ffd23f", "#a05a10", "#5a2a08"); one("DEEP", 70, "#ffffff", "#6a4a3a", "#3a2418"); g.restore(); }
