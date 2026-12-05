// A modern flat screen (a projector, a laptop, a TV) for the drawn-people films: the same Pulsebox site and game views
// as the library's RetroScreen, without the tube (no scanlines, no curved vignette), plus a few more games drawn as
// simple cartoon stand-ins: Penalty Shootout, Flop Hoops, Paper Plane Glide, and a Combo Cubes duel with a score to beat.
//   draw({ mode, t, hud: "right-hand HUD text", ... })
//   penalty: { kick (0..1 of the current kick), goals, of, save }      hoops: { shot (0..1), score, made }
//   glide:   { dist, bank (-1..1), alt (0..1) }                         duel:  { score, best, left (seconds), combo, comboK, lead }
import { RetroScreen } from "./library.js";
import { clamp, lerp, rng } from "./kit.js";
import { gameColors } from "../textures.js";

const TAU = Math.PI * 2;
const CH = (px, w = 700) => `${w} ${px}px 'Chakra Petch', 'Inter', sans-serif`;
const LG = (px) => `400 ${px}px 'Luckiest Guy', sans-serif`;
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const big = (g, text, x, y, px, fill, rot = 0, sc = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc); g.textAlign = "center"; g.textBaseline = "middle"; g.font = LG(px); g.lineJoin = "round"; g.lineWidth = px * 0.15; g.strokeStyle = "#1d1b1f"; g.strokeText(text, 0, 0); g.fillStyle = fill; g.fillText(text, 0, 0); g.restore(); };
const fmt = (n) => Math.round(n).toLocaleString("en-US");

export class ModernScreen extends RetroScreen {
  draw(s = {}) {
    const g = this.g, W = this.w, H = this.h, t = s.t ?? 0, mode = s.mode ?? "off";
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.shadowBlur = 0;
    this._hud = s.hud;
    if (mode === "off") { g.fillStyle = "#0a0b0e"; g.fillRect(0, 0, W, H); this.texture.needsUpdate = true; return; }
    const u = Math.min(W / 1024, H / 768);
    if (mode === "site") this.site(g, W, H, u, t, s);
    else if (mode === "title") this.title(g, W, H, u, t, s);
    else if (mode === "penalty") this.penalty(g, W, H, u, t, s);
    else if (mode === "hoops") this.hoops(g, W, H, u, t, s);
    else if (mode === "glide") this.glide(g, W, H, u, t, s);
    else if (mode === "duel") this.duel(g, W, H, u, t, s);
    else if (mode === "blank") { g.fillStyle = s.color || "#e8ecf4"; g.fillRect(0, 0, W, H); }
    else this.game(g, W, H, u, t, s, mode);
    if (s.win > 0) this.winBanner(g, W, H, u, t, s.win, s.winText);
    if (s.cursor) this.cursor(g, s.cursor[0] * W, s.cursor[1] * H, u, s.click);
    if (s.dim) { g.fillStyle = `rgba(0,0,0,${s.dim})`; g.fillRect(0, 0, W, H); }
    this.texture.needsUpdate = true;
  }
  hud(g, W, H, u, name, right) { super.hud(g, W, H, u, name, this._hud ?? right); }

  penalty(g, W, H, u, t, s) {   // a goal seen from the penalty spot; the keeper dives; the ball flies in (or is saved)
    const k = clamp(s.kick ?? 0), sky = g.createLinearGradient(0, 0, 0, H * 0.5); sky.addColorStop(0, "#5ab0ff"); sky.addColorStop(1, "#cfeaff"); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = "#3a3a5a"; g.fillRect(0, H * 0.2, W, H * 0.16); for (let i = 0; i < 90; i++) { g.fillStyle = ["#ff5a3d", "#ffd23d", "#3de0ff", "#ffffff", "#3dff7a"][i % 5]; g.beginPath(); g.arc((i * 37) % W, H * 0.22 + ((i * 53) % 100) / 100 * H * 0.12, 6 * u, 0, TAU); g.fill(); }
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? "#3fa04a" : "#47ad52"; g.fillRect(0, H * 0.36 + i * H * 0.064, W, H * 0.064); }
    const gx = W * 0.2, gy = H * 0.3, gw = W * 0.6, gh = H * 0.26;
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1.5 * u; for (let x = gx; x <= gx + gw; x += 18 * u) { g.beginPath(); g.moveTo(x, gy); g.lineTo(x, gy + gh); g.stroke(); } for (let y = gy; y <= gy + gh; y += 18 * u) { g.beginPath(); g.moveTo(gx, y); g.lineTo(gx + gw, y); g.stroke(); }
    g.strokeStyle = "#fff"; g.lineWidth = 12 * u; g.beginPath(); g.moveTo(gx, gy + gh); g.lineTo(gx, gy); g.lineTo(gx + gw, gy); g.lineTo(gx + gw, gy + gh); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 5 * u; g.beginPath(); g.moveTo(W * 0.05, H * 0.62); g.lineTo(W * 0.95, H * 0.62); g.stroke(); g.beginPath(); g.arc(W / 2, H * 0.86, 8 * u, 0, TAU); g.fillStyle = "#fff"; g.fill();
    // the keeper: dives one way (the save) or the wrong way
    const side = s.save ? 1 : -1, dk = clamp((k - 0.25) / 0.35), kx = W / 2 + side * dk * gw * 0.32, ky = gy + gh * 0.62 - Math.sin(dk * Math.PI) * gh * 0.2;
    g.save(); g.translate(kx, ky); g.rotate(side * dk * 1.2); g.fillStyle = "#ff9a1a"; rr(g, -26 * u, -46 * u, 52 * u, 80 * u, 18 * u); g.fill(); g.lineWidth = 4 * u; g.strokeStyle = "#1d1b1f"; g.stroke();
    g.fillStyle = "#f6f4ef"; g.beginPath(); g.arc(0, -66 * u, 22 * u, 0, TAU); g.fill(); g.stroke(); for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 24 * u, -36 * u); g.lineTo(sd * 54 * u, -70 * u); g.stroke(); g.fillStyle = "#3dff7a"; g.beginPath(); g.arc(sd * 56 * u, -74 * u, 11 * u, 0, TAU); g.fill(); g.stroke(); } g.restore();
    // the ball: from the spot to the far corner (or into the keeper's gloves)
    const bk = clamp((k - 0.15) / 0.45), tx = s.save ? W / 2 + gw * 0.3 : W / 2 + gw * 0.38, ty = gy + gh * 0.25;
    const bx = lerp(W / 2, tx, bk), by = lerp(H * 0.86, ty, bk) - Math.sin(bk * Math.PI) * H * 0.08, br = lerp(30, 14, bk) * u;
    g.save(); g.translate(bx, by); g.rotate(bk * 9); g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, br, 0, TAU); g.fill(); g.lineWidth = 3 * u; g.strokeStyle = "#1d1b1f"; g.stroke(); g.fillStyle = "#1d1b1f"; g.beginPath(); g.arc(0, 0, br * 0.35, 0, TAU); g.fill(); g.restore();
    if (k > 0.62) big(g, s.save ? "SAVED!" : "GOAL!", W / 2, H * 0.17, 120 * u, s.save ? "#ff5a3d" : "#ffd23d", -0.06, 0.8 + 0.25 * clamp((k - 0.62) * 6));
    this.hud(g, W, H, u, "Penalty Shootout", `GOALS ${s.goals ?? 5}/${s.of ?? 5}`);
  }
  hoops(g, W, H, u, t, s) {   // a side view: a hoop on the right, a floppy ball arcing in from the left
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#ff9a5a"); gr.addColorStop(1, "#ffd8a0"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = "#c8783a"; g.fillRect(0, H * 0.8, W, H * 0.2); g.fillStyle = "rgba(0,0,0,.08)"; for (let x = 0; x < W; x += 70 * u) g.fillRect(x, H * 0.8, 4 * u, H * 0.2);
    const hx = W * 0.76, hy = H * 0.38; g.fillStyle = "#fff"; rr(g, hx + 40 * u, hy - 120 * u, 18 * u, 160 * u, 4 * u); g.fill(); g.strokeStyle = "#1d1b1f"; g.lineWidth = 4 * u; g.stroke();
    g.fillStyle = "#4a4a50"; g.fillRect(hx + 46 * u, hy + 40 * u, 10 * u, H * 0.42);
    g.strokeStyle = "#fff"; g.lineWidth = 3 * u; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(hx - 60 * u + i * 20 * u, hy); g.lineTo(hx - 44 * u + i * 14 * u, hy + 60 * u); g.stroke(); }
    const k = clamp(s.shot ?? 0), made = s.made ?? true, ex = made ? hx - 10 * u : hx + 70 * u, x = lerp(W * 0.16, ex, k), y = lerp(H * 0.7, hy - 10 * u, k) - Math.sin(k * Math.PI) * H * 0.42;
    const sq = 1 + Math.sin(t * 14) * 0.12; g.save(); g.translate(x, y); g.rotate(k * 6); g.scale(sq, 2 - sq); g.fillStyle = "#ff7a1a"; g.beginPath(); g.arc(0, 0, 34 * u, 0, TAU); g.fill(); g.lineWidth = 4 * u; g.strokeStyle = "#1d1b1f"; g.stroke();
    g.beginPath(); g.moveTo(-34 * u, 0); g.lineTo(34 * u, 0); g.moveTo(0, -34 * u); g.lineTo(0, 34 * u); g.stroke(); g.restore();
    g.strokeStyle = "#ff3d3d"; g.lineWidth = 8 * u; g.beginPath(); g.moveTo(hx - 64 * u, hy); g.lineTo(hx + 44 * u, hy); g.stroke();
    if (k > 0.9) big(g, made ? "SWISH!" : "MISS!", W * 0.45, H * 0.2, 110 * u, made ? "#3dff7a" : "#ff5a3d", -0.06);
    this.hud(g, W, H, u, "Flop Hoops", `SCORE ${s.score ?? 0}`);
  }
  glide(g, W, H, u, t, s) {   // a folded plane over hills and clouds; the distance climbs
    const alt = clamp(s.alt ?? 0.5), bank = s.bank ?? Math.sin(t * 0.9) * 0.6, gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#2a6ad8"); gr.addColorStop(0.6, "#8ac8ff"); gr.addColorStop(1, "#ffe2b0"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(255,246,200,.9)"; g.beginPath(); g.arc(W * 0.8, H * 0.2, 50 * u, 0, TAU); g.fill();
    const speed = 240 * u, off = t * speed;
    const hills = (yb, amp, col, par, f) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8 * u) { const X = (x + off * par) / W; g.lineTo(x, yb + alt * 60 * u - Math.sin(X * f) * amp - Math.sin(X * f * 2.3 + 1) * amp * 0.4); } g.lineTo(W, H); g.closePath(); g.fill(); };
    hills(H * 0.72, 40 * u, "#8ab8d8", 0.2, 5); hills(H * 0.8, 50 * u, "#5aa860", 0.45, 7); hills(H * 0.9, 40 * u, "#3a8a44", 0.9, 9);
    for (let i = 0; i < 7; i++) { const x = (((i * 300 * u - off * (0.5 + (i % 3) * 0.25)) % (W + 300 * u)) + W + 300 * u) % (W + 300 * u) - 150 * u, y = H * (0.18 + (i % 4) * 0.12);
      g.fillStyle = "rgba(255,255,255,.92)"; for (const [dx, dy, r] of [[0, 0, 36], [36, -14, 46], [80, 0, 34]]) { g.beginPath(); g.arc(x + dx * u, y + dy * u, r * u, 0, TAU); g.fill(); } }
    // rings to fly through
    for (let i = 0; i < 2; i++) { const x = (((W * 1.2 + i * 520 * u - off * 1.1) % (W + 400 * u)) + W + 400 * u) % (W + 400 * u) - 200 * u, y = H * (0.42 + Math.sin(i * 3) * 0.08);
      g.strokeStyle = "#ffd23d"; g.lineWidth = 10 * u; g.beginPath(); g.ellipse(x, y, 22 * u, 62 * u, 0, 0, TAU); g.stroke(); }
    // the plane, with a streak behind it
    const px = W * 0.38, py = H * (0.48 - alt * 0.08) + Math.sin(t * 1.7) * 14 * u;
    g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = 5 * u; g.setLineDash([16 * u, 12 * u]); g.beginPath(); g.moveTo(px - 60 * u, py); for (let i = 1; i < 8; i++) g.lineTo(px - 60 * u - i * 50 * u, py + Math.sin(t * 1.7 - i * 0.4) * 14 * u); g.stroke(); g.setLineDash([]);
    g.save(); g.translate(px, py); g.rotate(-bank * 0.25); g.scale(1, 1 - Math.abs(bank) * 0.35);
    g.lineJoin = "round"; g.lineWidth = 4 * u; g.strokeStyle = "#1d1b1f";
    g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(70 * u, 0); g.lineTo(-60 * u, -34 * u); g.lineTo(-40 * u, 0); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#dfe6f0"; g.beginPath(); g.moveTo(70 * u, 0); g.lineTo(-60 * u, 26 * u); g.lineTo(-40 * u, 0); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(70 * u, 0); g.lineTo(-48 * u, 8 * u); g.stroke(); g.restore();
    this.hud(g, W, H, u, "Paper Plane Glide", `DISTANCE ${fmt(s.dist ?? 0)} m`);
    if (s.best) { g.fillStyle = "rgba(0,0,0,.45)"; rr(g, W - 330 * u, 76 * u, 310 * u, 52 * u, 12 * u); g.fill(); g.fillStyle = "#ffd23d"; g.font = CH(28 * u); g.textAlign = "right"; g.textBaseline = "middle"; g.fillText(s.best, W - 40 * u, 103 * u); g.textAlign = "left"; g.textBaseline = "alphabetic"; }
  }
  duel(g, W, H, u, t, s) {   // Combo Cubes: the well on the left, the score to beat and the clock on the right
    g.fillStyle = "#1a1030"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.05 + (i % 4) * 0.03})`; g.fillRect((i * 173) % W, (i * 97) % H, 3 * u, 3 * u); }
    const cols = 8, rows = 9, cs = Math.min((W * 0.5) / cols, (H - 110 * u) / rows), ox = 40 * u, oy = H - cs * rows - 20 * u;
    g.fillStyle = "#0e0820"; g.fillRect(ox - 6 * u, oy - 6 * u, cs * cols + 12 * u, cs * rows + 12 * u);
    const C = ["#ff3df0", "#3de0ff", "#ffd23d", "#3dff7a", "#ff5a3d"], r = rng(Math.floor(t * 0.7) + 3), ck = clamp(s.comboK ?? 0), popRow = 5;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const h = r(); if (y < 3 && h < 0.8) continue; if (y < 5 && h < 0.35) continue; const pc = ck > 0 && y >= popRow - Math.floor((s.combo || 2) / 4) && y <= popRow + 1;
      const c = C[Math.floor(r() * 5)], sc = pc ? 1 + Math.sin(clamp(ck * 1.4) * Math.PI) * 0.3 : 1; if (pc && ck > 0.72) continue;
      g.save(); g.translate(ox + (x + 0.5) * cs, oy + (y + 0.5) * cs); g.scale(sc, sc); g.fillStyle = pc ? "#ffffff" : c; rr(g, -cs * 0.45, -cs * 0.45, cs * 0.9, cs * 0.9, cs * 0.18); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-cs * 0.32, -cs * 0.34, cs * 0.5, cs * 0.12); g.restore(); }
    if (ck > 0) { const n = 26; for (let i = 0; i < n; i++) { const a = i / n * TAU, d = ck * 260 * u; g.fillStyle = C[i % 5]; g.globalAlpha = 1 - ck; g.fillRect(ox + cs * 4 + Math.cos(a) * d, oy + cs * (popRow + 0.5) + Math.sin(a) * d, 12 * u, 12 * u); } g.globalAlpha = 1; }
    const fy = oy + ((t * 1.3) % 1) * cs * 2; for (let i = 0; i < 2; i++) { g.fillStyle = "#ffd23d"; rr(g, ox + 3 * cs + cs * 0.05, fy + i * cs + cs * 0.05, cs * 0.9, cs * 0.9, cs * 0.18); g.fill(); }
    // the panel
    const px = ox + cs * cols + 40 * u, pw = W - px - 30 * u; let y = 110 * u;
    const box = (label, val, col, h = 120 * u) => { g.fillStyle = "rgba(255,255,255,.07)"; rr(g, px, y, pw, h, 16 * u); g.fill(); g.fillStyle = "rgba(255,255,255,.65)"; g.font = CH(26 * u); g.textBaseline = "top"; g.fillText(label, px + 20 * u, y + 14 * u);
      g.fillStyle = col; g.font = CH(58 * u); g.fillText(val, px + 20 * u, y + 46 * u); g.textBaseline = "alphabetic"; y += h + 18 * u; };
    box(s.bestLabel || "SCORE TO BEAT", fmt(s.best ?? 0), "#ff5a3d");
    box(s.scoreLabel || "THEO", fmt(s.score ?? 0), (s.score ?? 0) > (s.best ?? 0) ? "#3dff7a" : "#ffffff");
    const left = Math.max(0, s.left ?? 60); box("TIME", `0:${String(Math.ceil(left)).padStart(2, "0")}`, left <= 5 ? "#ff3d5e" : "#ffd23d");
    if (ck > 0 && ck < 0.95) big(g, `COMBO x${s.combo}!`, ox + cs * 4, oy + cs * 2.6, (70 + (s.combo || 2) * 4) * u, (s.combo || 2) >= 10 ? "#ff3df0" : "#ffd23d", -0.08, 0.7 + Math.sin(clamp(ck * 2) * Math.PI / 2) * 0.5);
    this.hud(g, W, H, u, "Combo Cubes", s.hudR || "");
  }
}
