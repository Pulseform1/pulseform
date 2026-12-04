// The Dry Creek library: a small wooden reading room with tall bookshelves, a card catalogue, a regulator clock and,
// on a big oak table in the middle, the town's one computer (a beige box with a fat glass screen). Day, dusk, night
// (moonlight and the screen's glow), dawn. Also: the screen itself (RetroScreen draws the Pulsebox site and simple
// cartoon stand-ins for the games), and makeComputer() so the same machine can sit on the fair stage.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { model, pbr, hdri, V, clamp, lerp, rng, canvas, ctex } from "./kit.js";
import { gameColors } from "../textures.js";

RectAreaLightUniformsLib.init();
const TAU = Math.PI * 2;
const std = (color, roughness = 0.8, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const CH = (px, w = 700) => `${w} ${px}px 'Chakra Petch', 'Inter', sans-serif`;
const LG = (px) => `400 ${px}px 'Luckiest Guy', sans-serif`;
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const fit = (g, text, maxW, px, font) => { let s = px; g.font = font(s); while (g.measureText(text).width > maxW && s > 8) { s -= 2; g.font = font(s); } return s; };

// ------------------------------------------------------------------ the screen
export const SITE_GAMES = ["Turbo Laps", "Combo Cubes", "Sky Derby", "Night Market", "Sky Stack", "Hyperlane", "Pocket Bowl", "Flop Hoops", "Penalty Shootout", "Tiny Kingdom", "Pizza Empire", "Paper Plane Glide"];
export class RetroScreen {
  constructor(w = 1024, h = 768) { this.w = w; this.h = h; this.c = canvas(w, h); this.g = this.c.getContext("2d"); this.texture = ctex(this.c); this.texture.anisotropy = 8; }
  // s: { mode: off|desktop|site|turbo|cubes|sky|market|stack|title, t, k, hover, scroll, win (0..1), game, stack: {n, fall}, power (0..1), crt }
  draw(s = {}) {
    const g = this.g, W = this.w, H = this.h, t = s.t ?? 0, mode = s.mode ?? "off";
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.shadowBlur = 0;
    if (mode === "off") { const gr = g.createRadialGradient(W * 0.4, H * 0.35, 10, W / 2, H / 2, W * 0.75); gr.addColorStop(0, "#2a302c"); gr.addColorStop(1, "#0c0e0d"); g.fillStyle = gr; g.fillRect(0, 0, W, H); this.texture.needsUpdate = true; return; }
    const u = Math.min(W / 1024, H / 768);
    if (mode === "desktop") this.desktop(g, W, H, u, t, s);
    else if (mode === "site") this.site(g, W, H, u, t, s);
    else if (mode === "title") this.title(g, W, H, u, t, s);
    else this.game(g, W, H, u, t, s, mode);
    if (s.win > 0) this.winBanner(g, W, H, u, t, s.win, s.winText);
    if (s.cursor) this.cursor(g, s.cursor[0] * W, s.cursor[1] * H, u, s.click);
    // the tube: scanlines, a soft vignette, a little bloom at the middle, power-on squeeze
    g.fillStyle = "rgba(0,0,0,.16)"; for (let y = 0; y < H; y += 3 * u) g.fillRect(0, y, W, 1.2 * u);
    const vg = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.72); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(0,0,0,${s.crt ?? 0.5})`); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    if (s.power != null && s.power < 1) { const p = clamp(s.power), img = this.c; g.save(); const hh = Math.max(2, H * Math.pow(p, 2)); const tmp = canvas(W, H); tmp.getContext("2d").drawImage(img, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.globalAlpha = clamp(p * 3); g.drawImage(tmp, 0, (H - hh) / 2, W, hh); g.globalAlpha = 1; g.fillStyle = `rgba(255,255,255,${clamp(1 - p * 1.5) * 0.9})`; g.fillRect(0, H / 2 - 2, W, 4); g.restore(); }
    this.texture.needsUpdate = true;
  }
  cursor(g, x, y, u, click) {
    g.save(); g.translate(x, y); g.scale(u * 1.6 * (click ? 0.9 : 1), u * 1.6 * (click ? 0.9 : 1)); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 26); g.lineTo(7, 20); g.lineTo(12, 31); g.lineTo(16, 29); g.lineTo(11, 18); g.lineTo(19, 18); g.closePath();
    g.fillStyle = "#fff"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#000"; g.stroke(); g.restore();
  }
  desktop(g, W, H, u, t, s) {   // a plain old desktop: teal, three icons, a little bar at the bottom
    g.fillStyle = "#2a8a86"; g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(255,255,255,.06)"; for (let i = 0; i < 40; i++) g.fillRect(((i * 97) % W), ((i * 61) % H), 80 * u, 2 * u);
    [["FILES", "#e8c34a"], ["PAINT", "#e85a5a"], ["INTERNET", "#5ab0ff"]].forEach(([n, c], i) => {
      const x = 60 * u, y = (60 + i * 150) * u; g.fillStyle = c; rr(g, x, y, 84 * u, 74 * u, 10 * u); g.fill(); g.strokeStyle = "rgba(0,0,0,.4)"; g.lineWidth = 3 * u; g.stroke();
      g.fillStyle = "#fff"; g.font = CH(24 * u); g.textAlign = "center"; g.fillText(n, x + 42 * u, y + 108 * u); g.textAlign = "left"; });
    g.fillStyle = "#c8c4b8"; g.fillRect(0, H - 52 * u, W, 52 * u); g.fillStyle = "#e8e4d8"; g.fillRect(0, H - 52 * u, W, 3 * u);
    g.fillStyle = "#3a7a3a"; rr(g, 10 * u, H - 44 * u, 120 * u, 36 * u, 6 * u); g.fill(); g.fillStyle = "#fff"; g.font = CH(24 * u); g.fillText("START", 30 * u, H - 17 * u);
    g.fillStyle = "#2a2a2a"; g.textAlign = "right"; g.fillText("9:00 AM", W - 20 * u, H - 17 * u); g.textAlign = "left";
  }
  site(g, W, H, u, t, s) {   // box.pulseform.org: the bar, the logo, a grid of free games
    g.fillStyle = "#0b0d14"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#1b1e2a"; g.fillRect(0, 0, W, 62 * u);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc((26 + i * 24) * u, 31 * u, 8 * u, 0, 7); g.fill(); });
    g.fillStyle = "#0e1018"; rr(g, 110 * u, 13 * u, W - 140 * u, 36 * u, 18 * u); g.fill();
    g.fillStyle = "#e8ecff"; g.font = `600 ${24 * u}px 'Inter', sans-serif`; g.textBaseline = "middle"; g.fillText("box.pulseform.org", 136 * u, 32 * u);
    const hy = 112 * u; g.fillStyle = "#c6ff3d"; rr(g, 28 * u, hy - 30 * u, 60 * u, 60 * u, 13 * u); g.fill(); g.fillStyle = "#0b0d1a";
    const ix = 42 * u, iy = hy - 16 * u, q = u; g.fillRect(ix, iy, 32 * q, 10 * q); g.fillRect(ix, iy + 12 * q, 11 * q, 8 * q); g.fillRect(ix + 21 * q, iy + 12 * q, 11 * q, 8 * q); g.fillRect(ix, iy + 22 * q, 32 * q, 10 * q);
    g.font = CH(54 * u); g.fillStyle = "#fff"; g.fillText("PULSE", 104 * u, hy + 2 * u); g.fillStyle = "#c6ff3d"; g.fillText("BOX", 104 * u + g.measureText("PULSE").width, hy + 2 * u);
    g.textAlign = "right"; g.fillStyle = "#0b0d14"; g.font = CH(24 * u); const tag = "FREE GAMES", tw = g.measureText(tag).width; g.fillStyle = "#c6ff3d"; rr(g, W - 28 * u - tw - 28 * u, hy - 22 * u, tw + 28 * u, 44 * u, 22 * u); g.fill(); g.fillStyle = "#0b0d14"; g.fillText(tag, W - 42 * u, hy + 1 * u); g.textAlign = "left";
    // the grid (scrolls)
    const cols = W / H > 1.5 ? 4 : 3, gx = 28 * u, gy = 168 * u - (s.scroll ?? 0) * u, gap = 16 * u, gw = (W - gx * 2 - gap * (cols - 1)) / cols, gh = gw * 0.62;
    g.save(); g.beginPath(); g.rect(0, 150 * u, W, H); g.clip();
    for (let i = 0; i < 18; i++) {
      const name = SITE_GAMES[i % SITE_GAMES.length], x = gx + (i % cols) * (gw + gap), y = gy + Math.floor(i / cols) * (gh + gap); if (y > H) break;
      const [a, b] = gameColors(name), hov = s.hover === i, sc = hov ? 1.05 : 1;
      g.save(); g.translate(x + gw / 2, y + gh / 2); g.scale(sc, sc); g.translate(-gw / 2, -gh / 2);
      const gr = g.createLinearGradient(0, 0, gw, gh); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; rr(g, 0, 0, gw, gh, 14 * u); g.fill();
      g.globalAlpha = 0.3; g.fillStyle = "#fff"; g.font = LG(gh * 0.8); g.textAlign = "center"; g.fillText(name[0], gw / 2, gh * 0.45); g.globalAlpha = 1;
      g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(0, gh - 46 * u, gw, 46 * u); g.fillStyle = "#fff"; fit(g, name.toUpperCase(), gw - 20 * u, 26 * u, (p) => CH(p)); g.fillText(name.toUpperCase(), gw / 2, gh - 22 * u); g.textAlign = "left";
      if (hov) { g.strokeStyle = "#c6ff3d"; g.lineWidth = 6 * u; rr(g, 0, 0, gw, gh, 14 * u); g.stroke(); }
      g.restore();
    }
    g.restore(); g.textBaseline = "alphabetic";
  }
  title(g, W, H, u, t, s) {   // a game's title card with PLAY
    const name = s.game || "Sky Stack", [a, b] = gameColors(name);
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(255,255,255,.08)"; for (let i = 0; i < 12; i++) { g.save(); g.translate(W / 2, H / 2); g.rotate(i * TAU / 12 + t * 0.2); g.fillRect(0, -30 * u, W, 60 * u); g.restore(); }
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; const k = clamp(s.k ?? 1), sc = 0.6 + 0.4 * (1 - Math.pow(1 - k, 3));
    g.save(); g.translate(W / 2, H * 0.42); g.scale(sc, sc); const px = fit(g, name.toUpperCase(), W * 0.86, 150 * u, LG);
    g.lineWidth = px * 0.16; g.strokeStyle = "#1d1b1f"; g.strokeText(name.toUpperCase(), 0, 0); g.fillStyle = "#fff"; g.fillText(name.toUpperCase(), 0, 0); g.restore();
    const pulse = 1 + Math.sin(t * 6) * 0.04; g.save(); g.translate(W / 2, H * 0.72); g.scale(pulse, pulse); g.fillStyle = "#c6ff3d"; rr(g, -140 * u, -46 * u, 280 * u, 92 * u, 46 * u); g.fill(); g.lineWidth = 6 * u; g.strokeStyle = "#1d1b1f"; g.stroke();
    g.fillStyle = "#0b0d14"; g.font = CH(52 * u); g.fillText("PLAY", 0, 4 * u); g.restore(); g.textAlign = "left"; g.textBaseline = "alphabetic";
  }
  hud(g, W, H, u, name, right) {
    g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, 0, W, 64 * u); g.fillStyle = "#fff"; g.font = CH(34 * u); g.textBaseline = "middle"; g.fillText(name.toUpperCase(), 24 * u, 33 * u);
    if (right) { g.textAlign = "right"; g.fillStyle = "#c6ff3d"; g.fillText(right, W - 24 * u, 33 * u); g.textAlign = "left"; } g.textBaseline = "alphabetic";
  }
  game(g, W, H, u, t, s, mode) {
    if (mode === "turbo") {   // Turbo Laps: a top-down oval, four little cars
      g.fillStyle = "#3f8a3a"; g.fillRect(0, 0, W, H); g.fillStyle = "rgba(255,255,255,.05)"; for (let x = 0; x < W; x += 60 * u) g.fillRect(x, 0, 30 * u, H);
      const cx = W / 2, cy = H / 2 + 20 * u, rx = W * 0.4, ry = H * 0.32, tw = 92 * u;
      for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, a2 = (i + 1) / 64 * TAU; g.strokeStyle = i % 2 ? "#e8e8e8" : "#d83a3a"; g.lineWidth = tw + 16 * u; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, a, a2); g.stroke(); }
      g.strokeStyle = "#4a4a50"; g.lineWidth = tw; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.stroke();
      g.setLineDash([24 * u, 20 * u]); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 4 * u; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.stroke(); g.setLineDash([]);
      for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#fff" : "#111"; g.fillRect(cx - 6 * u + (k % 2) * 6 * u, cy + ry - tw / 2 + Math.floor(k / 2) * tw / 4, 6 * u, tw / 4); }
      ["#ffd23d", "#3de0ff", "#ff3df0", "#ff5a3d"].forEach((c, i) => { const a = -t * (1.3 - i * 0.07) - i * 0.35 + (s.lead ?? 0) * (i === 0 ? 0.4 : 0), lane = (i % 2 ? 1 : -1) * tw * 0.2;
        const x = cx + Math.cos(a) * (rx + lane), y = cy + Math.sin(a) * (ry + lane), dir = Math.atan2(-Math.cos(a) * (ry + lane), Math.sin(a) * (rx + lane));
        g.save(); g.translate(x, y); g.rotate(dir + Math.PI); g.fillStyle = "#111"; for (const [dx, dy] of [[-16, -14], [12, -14], [-16, 14], [12, 14]]) g.fillRect((dx - 5) * u, (dy - 3) * u, 11 * u, 6 * u);
        g.fillStyle = c; rr(g, -24 * u, -12 * u, 48 * u, 24 * u, 8 * u); g.fill(); g.strokeStyle = "#1d1b1f"; g.lineWidth = 3 * u; g.stroke(); g.fillStyle = "rgba(20,30,40,.8)"; rr(g, -2 * u, -9 * u, 14 * u, 18 * u, 4 * u); g.fill(); g.restore(); });
      this.hud(g, W, H, u, "Turbo Laps", "LAP 2/3  1ST");
    } else if (mode === "cubes") {   // Combo Cubes: a well of coloured cubes, a falling piece, a combo popping
      g.fillStyle = "#1a1030"; g.fillRect(0, 0, W, H); const cols = 8, rows = 9, cs = Math.min((W * 0.6) / cols, (H - 90 * u) / rows), ox = (W - cs * cols) / 2, oy = H - cs * rows - 14 * u;
      g.fillStyle = "#0e0820"; g.fillRect(ox - 6 * u, oy - 6 * u, cs * cols + 12 * u, cs * rows + 12 * u);
      const C = ["#ff3df0", "#3de0ff", "#ffd23d", "#3dff7a", "#ff5a3d"], r = rng(7); const pop = (t * 0.8) % 1;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const h = r(); if (y < 4 && h < 0.75) continue; if (y < 6 && h < 0.3) continue; const pc = y === 6 && x > 1 && x < 6;
        const c = C[Math.floor(r() * 5)]; const sc = pc ? 1 + Math.sin(pop * Math.PI) * 0.25 : 1; if (pc && pop > 0.75) continue;
        g.save(); g.translate(ox + (x + 0.5) * cs, oy + (y + 0.5) * cs); g.scale(sc, sc); g.fillStyle = pc ? "#ffffff" : c; rr(g, -cs * 0.45, -cs * 0.45, cs * 0.9, cs * 0.9, cs * 0.18); g.fill(); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-cs * 0.32, -cs * 0.34, cs * 0.5, cs * 0.12); g.restore(); }
      const fy = oy + ((t * 1.4) % 1) * cs * 3; for (let i = 0; i < 3; i++) { g.fillStyle = "#ffd23d"; rr(g, ox + (3 + i * 0) * cs + cs * 0.05, fy + i * cs + cs * 0.05, cs * 0.9, cs * 0.9, cs * 0.18); g.fill(); }
      g.save(); g.translate(W / 2, oy + cs * 2.5); const ck = 0.8 + Math.sin(pop * Math.PI) * 0.4; g.scale(ck, ck); g.rotate(-0.08); g.textAlign = "center"; g.font = LG(86 * u); g.lineJoin = "round"; g.lineWidth = 12 * u; g.strokeStyle = "#1d1b1f"; g.strokeText("COMBO x5!", 0, 0); g.fillStyle = "#ffd23d"; g.fillText("COMBO x5!", 0, 0); g.restore();
      this.hud(g, W, H, u, "Combo Cubes", "SCORE 48,200");
    } else if (mode === "sky") {   // Sky Derby: little planes racing through rings over the clouds
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#4aa8ff"); gr.addColorStop(1, "#bfe6ff"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 9; i++) { const x = ((i * 230 - t * 160 * (1 + (i % 3) * 0.3)) % (W + 300) + W + 300) % (W + 300) - 150, y = H * (0.25 + (i % 4) * 0.18); g.fillStyle = "rgba(255,255,255,.95)"; for (const [dx, dy, r] of [[0, 0, 40], [40, -14, 50], [86, 0, 38], [40, 12, 44]]) { g.beginPath(); g.arc(x + dx * u, y + dy * u, r * u, 0, TAU); g.fill(); } }
      for (let i = 0; i < 3; i++) { const x = ((W * 0.9 + i * 380 * u - t * 220 * u) % (W + 200) + W + 200) % (W + 200) - 100, y = H * (0.45 + Math.sin(i * 2) * 0.12); g.strokeStyle = "#ffd23d"; g.lineWidth = 12 * u; g.beginPath(); g.ellipse(x, y, 26 * u, 70 * u, 0, 0, TAU); g.stroke(); }
      ["#ff3d5e", "#3dff7a", "#a56bff"].forEach((c, i) => { const x = W * (0.3 + i * 0.12) + Math.sin(t * 1.3 + i) * 30 * u, y = H * (0.5 + Math.sin(t * 2 + i * 2) * 0.12 - i * 0.08);
        g.save(); g.translate(x, y); g.rotate(Math.sin(t * 2 + i * 2) * 0.2); g.fillStyle = c; g.strokeStyle = "#1d1b1f"; g.lineWidth = 3 * u; rr(g, -40 * u, -11 * u, 80 * u, 22 * u, 11 * u); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-6 * u, 0); g.lineTo(-20 * u, -36 * u); g.lineTo(6 * u, -36 * u); g.lineTo(14 * u, 0); g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(-36 * u, -6 * u); g.lineTo(-48 * u, -24 * u); g.lineTo(-38 * u, -24 * u); g.lineTo(-28 * u, -6 * u); g.fill(); g.stroke(); g.fillStyle = "#cfefff"; g.beginPath(); g.arc(18 * u, -4 * u, 7 * u, 0, TAU); g.fill(); g.restore(); });
      this.hud(g, W, H, u, "Sky Derby", "RING 9/10");
    } else if (mode === "market") {   // Night Market: lantern stalls under a night sky
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#120a2a"); gr.addColorStop(1, "#3a1a4a"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + (i % 3) * 0.2})`; g.fillRect((i * 173) % W, (i * 89) % (H * 0.4), 2 * u, 2 * u); }
      for (let i = 0; i < 4; i++) { const x = W * (0.04 + i * 0.25), w = W * 0.21, y = H * 0.45; const [a] = gameColors(["Night Market", "Pizza Empire", "Fruit Frenzy", "Lemonade Empire"][i]);
        g.fillStyle = "#2a1a1a"; g.fillRect(x, y, w, H * 0.45); g.fillStyle = a; for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? a : "#fff6e0"; g.beginPath(); g.moveTo(x + k * w / 6, y); g.lineTo(x + (k + 1) * w / 6, y); g.lineTo(x + (k + 0.5) * w / 6, y + 40 * u); g.closePath(); g.fill(); }
        g.fillStyle = "#5a3a2a"; g.fillRect(x - 6 * u, y + H * 0.22, w + 12 * u, 24 * u); for (let k = 0; k < 4; k++) { g.fillStyle = ["#ffd23d", "#ff5a3d", "#3dff7a", "#ff3df0"][(k + i) % 4]; g.beginPath(); g.arc(x + 20 * u + k * w / 4.4, y + H * 0.22 - 12 * u, 14 * u, 0, TAU); g.fill(); } }
      g.strokeStyle = "#1d1b1f"; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(0, H * 0.3); g.quadraticCurveTo(W / 2, H * 0.42, W, H * 0.3); g.stroke();
      for (let i = 0; i < 12; i++) { const k = i / 11, x = k * W, y = H * 0.3 + Math.sin(k * Math.PI) * H * 0.06 + 18 * u; g.shadowColor = "#ffb547"; g.shadowBlur = 24 * u; g.fillStyle = ["#ff5a3d", "#ffd23d", "#ff3df0"][i % 3]; g.beginPath(); g.ellipse(x, y, 14 * u, 18 * u, 0, 0, TAU); g.fill(); } g.shadowBlur = 0;
      const px = W * 0.5 + Math.sin(t * 1.5) * W * 0.3, py = H * 0.86; g.fillStyle = "#f6f4ef"; g.strokeStyle = "#1d1b1f"; g.lineWidth = 3 * u; g.beginPath(); g.arc(px, py - 40 * u, 18 * u, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#c6ff3d"; rr(g, px - 16 * u, py - 22 * u, 32 * u, 40 * u, 10 * u); g.fill(); g.stroke();
      this.hud(g, W, H, u, "Night Market", "$ 1,250");
    } else if (mode === "bowl") {   // Pocket Bowl
      g.fillStyle = "#2a1a3a"; g.fillRect(0, 0, W, H); const lx = W * 0.3, lw = W * 0.4; const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, "#e8b878"); gr.addColorStop(1, "#b8885a"); g.fillStyle = gr;
      g.beginPath(); g.moveTo(lx - 60 * u, H); g.lineTo(lx + lw + 60 * u, H); g.lineTo(lx + lw - 30 * u, H * 0.15); g.lineTo(lx + 30 * u, H * 0.15); g.closePath(); g.fill();
      const by = H - ((t * 0.7) % 1) * H * 0.75; g.fillStyle = "#3d7aff"; g.beginPath(); g.arc(W / 2, by, 34 * u * (1 - (H - by) / H * 0.5), 0, TAU); g.fill();
      for (const [dx, dy] of [[0, 0], [-1, -1], [1, -1], [-2, -2], [0, -2], [2, -2]]) { g.fillStyle = "#fff"; g.strokeStyle = "#c8323a"; g.lineWidth = 3 * u; g.beginPath(); g.ellipse(W / 2 + dx * 26 * u, H * 0.24 + dy * 18 * u, 10 * u, 24 * u, 0, 0, TAU); g.fill(); g.stroke(); }
      this.hud(g, W, H, u, "Pocket Bowl", "FRAME 9");
    } else if (mode === "stack") {   // Sky Stack: slabs stacked into the sky, swaying; s.stack = { n, fall (0..1) }
      const st = s.stack || { n: 8, fall: 0 }, n = st.n, fall = clamp(st.fall ?? 0), slab = 46 * u, cam = Math.max(0, n - 7) * slab;
      const gr = g.createLinearGradient(0, 0, 0, H); const hi = clamp(cam / (H * 4)); gr.addColorStop(0, hi > 0.5 ? "#0a0a2a" : "#3a8aff"); gr.addColorStop(1, hi > 0.5 ? "#3a5aaa" : "#bfe6ff"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      if (hi > 0.3) for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(255,255,255,${hi * (0.3 + (i % 3) * 0.2)})`; g.fillRect((i * 173) % W, (i * 89) % H, 2 * u, 2 * u); }
      for (let i = 0; i < 6; i++) { const y = ((i * 300 * u + cam * 0.4) % (H * 1.6)) - H * 0.3, x = ((i * 410) % W); g.fillStyle = "rgba(255,255,255,.8)"; for (const [dx, dy, r] of [[0, 0, 36], [36, -12, 44], [76, 0, 34]]) { g.beginPath(); g.arc(x + dx * u, y + dy * u, r * u, 0, TAU); g.fill(); } }
      const base = H - 40 * u + cam, sway = Math.sin(t * 2.2) * 6 * u * Math.min(1, n / 20);
      g.fillStyle = "#3a6a2a"; g.fillRect(0, base, W, H);
      const C = ["#ff3df0", "#3de0ff", "#ffd23d", "#3dff7a", "#ff5a3d", "#a56bff"];
      for (let i = 0; i < n; i++) { const w = (260 - (i % 5) * 18) * u, off = Math.sin(i * 1.7) * 18 * u + sway * (i / Math.max(1, n)) * 3;
        let x = W / 2 + off, y = base - (i + 1) * slab, rot = 0; const top = i >= n - 4;
        if (fall > 0 && top) { const k = fall * (1 + (n - i) * 0.2); x += k * 260 * u * (i % 2 ? 1 : 0.7); y += k * k * 400 * u; rot = k * 1.4 * (i % 2 ? 1 : -1); }
        if (y > H + 100 || y < -100) continue;
        g.save(); g.translate(x, y + slab / 2); g.rotate(rot); g.fillStyle = C[i % 6]; rr(g, -w / 2, -slab / 2 + 3 * u, w, slab - 6 * u, 8 * u); g.fill(); g.lineWidth = 4 * u; g.strokeStyle = "#1d1b1f"; g.stroke(); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-w / 2 + 12 * u, -slab / 2 + 9 * u, w * 0.5, 7 * u); g.restore(); }
      if (!fall) { const w = 240 * u, x = W / 2 + Math.sin(t * 3) * W * 0.3, y = base - (n + 1) * slab - slab * 1.4; if (y > -60) { g.fillStyle = C[n % 6]; rr(g, x - w / 2, y, w, slab - 6 * u, 8 * u); g.fill(); g.lineWidth = 4 * u; g.strokeStyle = "#1d1b1f"; g.stroke(); } }
      this.hud(g, W, H, u, "Sky Stack", `HEIGHT ${n}`);
      if (fall > 0.3) { g.textAlign = "center"; g.font = LG(110 * u); g.lineJoin = "round"; g.lineWidth = 14 * u; g.strokeStyle = "#1d1b1f"; g.save(); g.translate(W / 2, H * 0.45); g.rotate(-0.06); g.strokeText("TOO WOBBLY!", 0, 0); g.fillStyle = "#ff3d5e"; g.fillText("TOO WOBBLY!", 0, 0); g.restore(); g.textAlign = "left"; }
    }
  }
  winBanner(g, W, H, u, t, k, text = "YOU WIN!") {
    g.fillStyle = `rgba(0,0,0,${0.45 * clamp(k * 2)})`; g.fillRect(0, 0, W, H);
    const r = rng(3); for (let i = 0; i < 90; i++) { const x = r() * W, sp = 0.4 + r(), y = ((r() * H + t * 260 * sp * u) % (H + 40)) - 20; g.save(); g.translate(x, y); g.rotate(t * 4 * sp + i); g.fillStyle = ["#ff3df0", "#3de0ff", "#ffd23d", "#3dff7a", "#ffffff"][i % 5]; g.globalAlpha = clamp(k * 2); g.fillRect(-7 * u, -4 * u, 14 * u, 8 * u); g.restore(); }
    g.globalAlpha = 1; const sc = 0.4 + 0.6 * (1 - Math.pow(1 - clamp(k * 1.6), 3)) + Math.sin(t * 5) * 0.02;
    g.save(); g.translate(W / 2, H / 2); g.scale(sc, sc); g.rotate(-0.05); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; const px = fit(g, text, W * 0.9, 170 * u, LG);
    g.lineWidth = px * 0.17; g.strokeStyle = "#1d1b1f"; g.strokeText(text, 0, 0); g.fillStyle = "#c6ff3d"; g.fillText(text, 0, 0); g.restore(); g.textAlign = "left"; g.textBaseline = "alphabetic";
  }
}

// ------------------------------------------------------------------ the computer
// a beige desktop case with the fat glass monitor on top, a keyboard and a mouse. Faces +z; origin at the middle
// of the case's foot. userData: { screen (RetroScreen), scrMat, led, setOn(k) }
export function makeComputer(screen = new RetroScreen()) {
  const g = new THREE.Group(), beige = std(0xd9cfb4, 0.55), beige2 = std(0xc8bc9e, 0.6), dark = std(0x1a1816, 0.6);
  const caseB = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.13, 0.44, 3, 0.012), beige); caseB.position.y = 0.065; g.add(caseB);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.008, 0.004), dark); slot.position.set(0.12, 0.08, 0.221); g.add(slot);
  const slot2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.004), beige2); slot2.position.set(0.12, 0.04, 0.221); g.add(slot2);
  const btn = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, 0.01), beige2); btn.position.set(-0.17, 0.065, 0.222); g.add(btn);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.004), new THREE.MeshStandardMaterial({ color: 0x103010, emissive: 0x3dff5a, emissiveIntensity: 0 })); led.position.set(-0.12, 0.065, 0.222); g.add(led);
  for (let i = 0; i < 6; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.05, 0.004), beige2); v.position.set(-0.02 - i * 0.012, 0.065, 0.222); g.add(v); }
  // the monitor
  const mon = new THREE.Group(); mon.position.set(0, 0.13, -0.02); g.add(mon);
  const swivel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.025, 24), beige2); swivel.position.y = 0.012; mon.add(swivel);
  const hb = new THREE.BoxGeometry(0.42, 0.36, 0.34, 1, 1, 1), hp = hb.attributes.position; for (let i = 0; i < hp.count; i++) if (hp.getZ(i) < 0) { hp.setX(i, hp.getX(i) * 0.62); hp.setY(i, (hp.getY(i) + 0.03) * 0.72 - 0.03); } hb.computeVertexNormals();
  const housing = new THREE.Mesh(hb, beige); housing.position.set(0, 0.215, -0.12); mon.add(housing);
  const bez = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.38, 0.06, 4, 0.02), beige); bez.position.set(0, 0.215, 0.06); mon.add(bez);
  const recess = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.285), std(0x2a2824, 0.7)); recess.position.set(0, 0.225, 0.0905); mon.add(recess);
  const sg = new THREE.PlaneGeometry(0.34, 0.255, 24, 18), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i) / 0.17, y = sp.getY(i) / 0.1275; sp.setZ(i, 0.01 * (1 - x * x * 0.6 - y * y * 0.6)); } sg.computeVertexNormals();
  const scrMat = new THREE.MeshBasicMaterial({ map: screen.texture, color: 0x8a8a8a });
  const scr = new THREE.Mesh(sg, scrMat); scr.position.set(0, 0.225, 0.088); mon.add(scr);
  const glassL = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.035, depthWrite: false })); glassL.position.set(0, 0.225, 0.0895); mon.add(glassL);
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.004), beige2); badge.position.set(-0.13, 0.05, 0.091); mon.add(badge);
  const mled = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.004), led.material); mled.position.set(0.17, 0.05, 0.091); mon.add(mled);
  // keyboard and mouse
  const kb = new THREE.Group(); kb.position.set(-0.02, 0, 0.42); g.add(kb);
  const kbb = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.03, 0.17, 2, 0.008), beige); kbb.position.y = 0.015; kbb.rotation.x = 0.05; kb.add(kbb);
  const keyG = new THREE.BoxGeometry(0.022, 0.012, 0.022), keys = new THREE.InstancedMesh(keyG, std(0xe8e0c8, 0.5), 80), m4 = new THREE.Matrix4(); let ki = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 16 && ki < 80; c++) { if (r === 4 && (c < 4 || c > 11)) continue; m4.makeScale(r === 4 ? (c === 4 ? 8 : 0.0001) : 1, 1, 1); m4.setPosition(-0.2 + c * 0.0265 + (r === 4 && c === 4 ? 0.09 : 0), 0.036 + r * 0.0012, -0.06 + r * 0.027); keys.setMatrixAt(ki++, m4); }
  keys.count = ki; kb.add(keys);
  const mouse = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.04, 4, 12), beige); mouse.rotation.x = Math.PI / 2; mouse.scale.set(1, 1, 0.55); mouse.position.set(0.33, 0.016, 0.42); g.add(mouse);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.33, 0.012, 0.39), V(0.32, 0.006, 0.3), V(0.26, 0.004, 0.24), V(0.2, 0.004, 0.22)]), 20, 0.003, 6), dark); g.add(cord);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = o !== scr && o !== glassL; o.receiveShadow = true; } });
  g.userData = { screen, scrMat, led, mouse, keys: kb, mon, setOn(k) { scrMat.color.setScalar(Math.max(0.55, k * 1.15)); led.material.emissiveIntensity = k > 0 ? 2.5 : 0; } };
  return g;
}

// a plain wooden library chair: faces -z (you sit facing -z), back at +z; origin at the middle of the seat's foot
export function makeChair(wood) {
  const g = new THREE.Group(), m = wood || std(0x7a4a2e, 0.6), add = (w, h, d, x, y, z, rx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.x = rx; b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  add(0.44, 0.04, 0.42, 0, 0.45, 0);
  for (const [x, z] of [[-0.19, -0.18], [0.19, -0.18]]) add(0.035, 0.45, 0.035, x, 0.225, z);
  for (const x of [-0.19, 0.19]) add(0.035, 0.88, 0.035, x, 0.44, 0.19, -0.06);
  add(0.42, 0.09, 0.03, 0, 0.82, 0.215, -0.06); add(0.42, 0.05, 0.025, 0, 0.64, 0.205, -0.06);
  for (const x of [-0.08, 0, 0.08]) add(0.03, 0.18, 0.02, x, 0.73, 0.21, -0.06);
  add(0.38, 0.025, 0.025, 0, 0.14, -0.18); add(0.025, 0.025, 0.36, -0.19, 0.12, 0); add(0.025, 0.025, 0.36, 0.19, 0.12, 0);
  return g;
}

// ------------------------------------------------------------------ the room
function wallPieces(L, y0, y1, holes, mat, th) {   // a wall along x (centred) from y0 to y1 with rectangular holes {x, y, w, h}
  const g = new THREE.Group(), xs = new Set([-L / 2, L / 2]); holes.forEach((h) => { xs.add(h.x - h.w / 2); xs.add(h.x + h.w / 2); });
  const X = [...xs].sort((a, b) => a - b);
  for (let i = 0; i < X.length - 1; i++) {
    const a = X[i], b = X[i + 1], mx = (a + b) / 2; if (b - a < 1e-4) continue;
    const cuts = holes.filter((h) => mx > h.x - h.w / 2 && mx < h.x + h.w / 2).map((h) => [Math.max(y0, h.y - h.h / 2), Math.min(y1, h.y + h.h / 2)]).filter(([p, q]) => q > p).sort((p, q) => p[0] - q[0]);
    let y = y0; for (const [p, q] of [...cuts, [y1, y1]]) { if (p - y > 1e-4) { const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, p - y, th), mat); m.position.set(mx, (y + p) / 2, 0); m.castShadow = m.receiveShadow = true; g.add(m); } y = Math.max(y, q); }
  }
  return g;
}
function bookTex() {
  const c = canvas(64, 256), g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 256);
  const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, "rgba(0,0,0,.35)"); gr.addColorStop(0.3, "rgba(0,0,0,0)"); gr.addColorStop(0.75, "rgba(255,255,255,.12)"); gr.addColorStop(1, "rgba(0,0,0,.4)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  g.fillStyle = "#e8d08a"; for (const y of [26, 34, 214, 222]) g.fillRect(0, y, 64, 4); g.fillRect(14, 90, 36, 60);
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(Math.random() * 64, Math.random() * 256, 3, 1); }
  const t = ctex(c); return t;
}
export function shelfUnit(w, h, d, wood, { shelves = 6, seed = 1, sparse = 0 } = {}) {
  const g = new THREE.Group(), r = rng(seed * 97 + 13), th = 0.04;
  const box = (bw, bh, bd, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), wood); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  box(th, h, d, -w / 2 + th / 2, h / 2, 0); box(th, h, d, w / 2 - th / 2, h / 2, 0); box(w, th, d, 0, h - th / 2, 0); box(w, 0.1, d, 0, 0.05, 0); box(w, 0.012, 0.01, 0, h / 2, -d / 2 + 0.005).scale.y = h / 0.012;
  box(w + 0.08, 0.08, d + 0.06, 0, h + 0.04, 0.02);   // crown
  const gap = (h - 0.14) / shelves, books = [], mats = [0x7a2a24, 0x2a4a3a, 0x24304a, 0x6a4a2a, 0x8a6a3a, 0x3a2a3a, 0xa8843a, 0x4a5a6a, 0x5a2a2a, 0x2e3a2a, 0xb8a888, 0x6a3a4a];
  for (let s = 0; s < shelves; s++) {
    const y0 = 0.1 + s * gap; if (s > 0) box(w - th * 2, 0.025, d - 0.02, 0, y0, 0);
    let x = -w / 2 + th + 0.01; while (x < w / 2 - th - 0.04) {
      if (r() < 0.06 + sparse) { x += 0.08 + r() * 0.2; continue; }
      const bw = 0.025 + r() * 0.035, bh = Math.min(gap - 0.04, gap * (0.6 + r() * 0.3)), bd = d * (0.72 + r() * 0.2), lean = r() < 0.05 ? 0.25 : 0;
      books.push({ x: x + bw / 2 + (lean ? bh * 0.12 : 0), y: y0 + 0.0125 + bh / 2, z: d / 2 - bd / 2 - 0.01, w: bw, h: bh, d: bd, lean, c: mats[Math.floor(r() * mats.length)] });
      x += bw + 0.002 + (lean ? bh * 0.25 : 0);
    }
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: bookTex(), roughness: 0.75 }), books.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  books.forEach((b, i) => { q.setFromEuler(new THREE.Euler(0, 0, -b.lean)); m.compose(V(b.x, b.y, b.z), q, V(b.w, b.h, b.d)); im.setMatrixAt(i, m); col.set(b.c).multiplyScalar(0.85 + r() * 0.3); im.setColorAt(i, col); });
  im.castShadow = im.receiveShadow = true; g.add(im);
  return g;
}
function rugTex() {
  const c = canvas(1024, 640), g = c.getContext("2d"); g.fillStyle = "#7a2a2a"; g.fillRect(0, 0, 1024, 640);
  g.strokeStyle = "#d8b878"; g.lineWidth = 18; g.strokeRect(40, 40, 944, 560); g.strokeStyle = "#2a3a4a"; g.lineWidth = 30; g.strokeRect(80, 80, 864, 480);
  g.fillStyle = "#a84a3a"; g.fillRect(120, 120, 784, 400);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { g.save(); g.translate(200 + i * 125, 200 + j * 120); g.rotate(Math.PI / 4); g.fillStyle = (i + j) % 2 ? "#d8b878" : "#2a3a4a"; g.fillRect(-30, -30, 60, 60); g.fillStyle = "#7a2a2a"; g.fillRect(-12, -12, 24, 24); g.restore(); }
  for (let i = 0; i < 30000; i++) { g.fillStyle = `rgba(${Math.random() > 0.5 ? "0,0,0" : "255,240,220"},${Math.random() * 0.07})`; g.fillRect(Math.random() * 1024, Math.random() * 640, 2, 2); }
  return ctex(c);
}
function backdropTex(night) {   // what you see through the front windows: the street, the shops across it
  const c = canvas(2048, 1024), g = c.getContext("2d");
  const sky = g.createLinearGradient(0, 0, 0, 700); if (night) { sky.addColorStop(0, "#060a1c"); sky.addColorStop(1, "#1a2440"); } else { sky.addColorStop(0, "#8ec2ec"); sky.addColorStop(1, "#dcecf6"); } g.fillStyle = sky; g.fillRect(0, 0, 2048, 1024);
  const cols = night ? ["#1a1e2a", "#20222e", "#181c26"] : ["#c8584a", "#e8dcc0", "#b8ccb0", "#e6ddd0", "#b05a40"];
  let x = -40; let i = 0; while (x < 2100) { const w = 300 + (i * 97) % 160, h = 420 + (i * 53) % 160; g.fillStyle = cols[i % cols.length]; g.fillRect(x, 760 - h, w, h + 300);
    g.fillStyle = night ? "rgba(255,200,120,.0)" : "rgba(0,0,0,.08)"; for (let y = 760 - h; y < 760; y += 18) g.fillRect(x, y, w, 3);
    g.fillStyle = night ? (i % 3 === 0 ? "#e8b860" : "#10121a") : "#2a3238"; g.fillRect(x + w * 0.2, 760 - h * 0.55, w * 0.22, h * 0.3); g.fillRect(x + w * 0.58, 760 - h * 0.55, w * 0.22, h * 0.3);
    if (!night) { g.fillStyle = "#efe6cf"; g.fillRect(x + w * 0.15, 760 - h + 40, w * 0.7, 60); }
    x += w + 30; i++; }
  g.fillStyle = night ? "#14161c" : "#c8b8a0"; g.fillRect(0, 760, 2048, 264);
  return ctex(c);
}
function moonTex() {
  const c = canvas(1024, 1024), g = c.getContext("2d"); const sky = g.createLinearGradient(0, 0, 0, 1024); sky.addColorStop(0, "#0a1230"); sky.addColorStop(1, "#24305a"); g.fillStyle = sky; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.8})`; g.fillRect(Math.random() * 1024, Math.random() * 700, 2, 2); }
  g.shadowColor = "#dfe8ff"; g.shadowBlur = 60; g.fillStyle = "#f2f4ff"; g.beginPath(); g.arc(640, 300, 90, 0, TAU); g.fill(); g.shadowBlur = 0;
  g.fillStyle = "#0a0c14"; g.beginPath(); g.moveTo(0, 1024); g.lineTo(0, 760); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, 760 - Math.abs(Math.sin(x * 0.013)) * 120 - (x > 200 && x < 420 ? 260 : 0) * Math.sin((x - 200) / 220 * Math.PI)); g.lineTo(1024, 1024); g.fill();
  return ctex(c);
}
function clockFace() {
  const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = "#f4ecd8"; g.beginPath(); g.arc(256, 256, 250, 0, TAU); g.fill();
  g.strokeStyle = "#2a2420"; g.lineWidth = 6; g.beginPath(); g.arc(256, 256, 236, 0, TAU); g.stroke();
  g.fillStyle = "#2a2420"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 58px 'DejaVu Serif', serif";
  for (let i = 1; i <= 12; i++) { const a = i / 12 * TAU - Math.PI / 2; g.fillText(["I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][i - 1], 256 + Math.cos(a) * 186, 256 + Math.sin(a) * 186); }
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; g.lineWidth = i % 5 ? 2 : 5; g.beginPath(); g.moveTo(256 + Math.cos(a) * 228, 256 + Math.sin(a) * 228); g.lineTo(256 + Math.cos(a) * (i % 5 ? 218 : 210), 256 + Math.sin(a) * (i % 5 ? 218 : 210)); g.stroke(); }
  return ctex(c);
}
function calendarTex() {   // a month on the wall, every day crossed off
  const c = canvas(512, 640), g = c.getContext("2d"); g.fillStyle = "#f6f0e0"; g.fillRect(0, 0, 512, 640);
  g.fillStyle = "#3a6a8a"; g.fillRect(0, 0, 512, 210); g.fillStyle = "#e8c34a"; g.beginPath(); g.arc(256, 110, 70, 0, TAU); g.fill(); g.fillStyle = "#2a4a2a"; g.beginPath(); g.moveTo(0, 210); g.lineTo(120, 120); g.lineTo(260, 210); g.lineTo(380, 140); g.lineTo(512, 210); g.fill();
  g.fillStyle = "#2a2420"; g.font = "bold 44px 'DejaVu Serif', serif"; g.textAlign = "center"; g.fillText("OCTOBER", 256, 262);
  for (let d = 0; d < 31; d++) { const x = 40 + (d % 7) * 66, y = 300 + Math.floor(d / 7) * 64; g.strokeStyle = "#b8b0a0"; g.lineWidth = 2; g.strokeRect(x - 30, y - 6, 62, 60); g.fillStyle = "#2a2420"; g.font = "20px 'DejaVu Sans', sans-serif"; g.textAlign = "left"; g.fillText(String(d + 1), x - 24, y + 14);
    g.strokeStyle = "#d8323a"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(x - 18, y + 4); g.lineTo(x + 22, y + 46); g.moveTo(x + 22, y + 4); g.lineTo(x - 18, y + 46); g.stroke(); }
  return ctex(c);
}
function noteTex() {
  const c = canvas(768, 512), g = c.getContext("2d"); g.fillStyle = "#fbf6e6"; g.fillRect(0, 0, 768, 512);
  g.strokeStyle = "rgba(90,140,200,.35)"; g.lineWidth = 3; for (let y = 120; y < 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(768, y); g.stroke(); } g.strokeStyle = "rgba(220,80,80,.4)"; g.beginPath(); g.moveTo(80, 0); g.lineTo(80, 512); g.stroke();
  g.fillStyle = "#1e2a4a"; g.font = "bold 92px 'Luckiest Guy', 'DejaVu Sans', sans-serif"; g.textAlign = "center"; g.save(); g.translate(400, 210); g.rotate(-0.04); g.fillText("SATURDAY.", 0, 0); g.restore(); g.save(); g.translate(410, 330); g.rotate(-0.03); g.fillText("BRING SNACKS.", 0, 0); g.restore();
  g.lineWidth = 6; g.strokeStyle = "#1e2a4a"; for (const [x, s] of [[560, 1], [650, 0.75]]) { g.beginPath(); g.arc(x, 430, 34 * s, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, 436, 16 * s, 0.2, Math.PI - 0.2); g.stroke(); g.fillStyle = "#1e2a4a"; g.fillRect(x - 13 * s, 418, 6, 8); g.fillRect(x + 8 * s, 418, 6, 8); }
  g.font = "bold 40px 'DejaVu Sans', sans-serif"; g.fillText("W + P", 250, 450);
  return ctex(c);
}

export async function createLibrary(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.03, 80);
  const env = await hdri(renderer, scene, "cabin_1k.hdr");
  const W = 9, D = 8, HT = 3.4, th = 0.2;
  const oak = pbr("oak_veneer_01", [1, 1], { roughness: 0.62, ao: false }); oak.color = new THREE.Color(0x8a5a3a);
  const oakDark = pbr("oak_veneer_01", [1, 1], { roughness: 0.7, ao: false }); oakDark.color = new THREE.Color(0x5a3a26);
  const floorM = pbr("old_wood_floor", [3, 3], { roughness: 0.7, ao: false });
  const plaster = pbr("white_plaster_02", [2, 1], { roughness: 0.95, ao: false }); plaster.color = new THREE.Color(0xf0dcb8);
  const panel = pbr("wood_plank_wall", [3, 0.5], { roughness: 0.75, ao: false }); panel.color = new THREE.Color(0x9a6a46);
  const trimM = std(0x4a2e1e, 0.6);
  // floor, ceiling and beams
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorM); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), std(0xd8c8a8, 0.95)); ceil.rotation.x = Math.PI / 2; ceil.position.y = HT; scene.add(ceil);
  for (let i = -3; i <= 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(W, 0.2, 0.18), oakDark); b.position.set(0, HT - 0.1, i * 1.2); b.castShadow = true; scene.add(b); }
  // walls (front z = +D/2 with the door and two windows; right x = +W/2 with the back window)
  const door = { x: -1.7, y: 1.1, w: 1.1, h: 2.2 }, fwin = [{ x: 1.0, y: 1.75, w: 1.3, h: 1.6 }, { x: 3.0, y: 1.75, w: 1.3, h: 1.6 }], bwin = { x: -1.6, y: 1.7, w: 1.1, h: 1.4 };   // bwin.x along the right wall is the world z
  const walls = [
    { pos: V(0, 0, -D / 2), ry: 0, L: W, holes: [] },
    { pos: V(0, 0, D / 2), ry: Math.PI, L: W, holes: [door, ...fwin].map((h) => ({ ...h, x: -h.x })) },
    { pos: V(-W / 2, 0, 0), ry: Math.PI / 2, L: D, holes: [] },
    { pos: V(W / 2, 0, 0), ry: -Math.PI / 2, L: D, holes: [bwin] },
  ];
  for (const w of walls) { const grp = new THREE.Group(); grp.position.copy(w.pos); grp.rotation.y = w.ry; scene.add(grp);
    const lower = wallPieces(w.L, 0, 1.05, w.holes, panel, th + 0.04), upper = wallPieces(w.L, 1.05, HT, w.holes, plaster, th); grp.add(lower, upper);
    const rail = wallPieces(w.L, 1.03, 1.1, w.holes, trimM, th + 0.08); grp.add(rail);
    const base = wallPieces(w.L, 0, 0.14, w.holes, trimM, th + 0.07); grp.add(base); }
  // window and door frames, glass
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.0, transparent: true, opacity: 0.12, envMapIntensity: 1.2 });
  const frame = (grp, h, depth = th + 0.1, muntin = true) => { const f = 0.08; for (const [w, hh, x, y] of [[h.w + f * 2, f, h.x, h.y + h.h / 2 + f / 2], [h.w + f * 2, f, h.x, h.y - h.h / 2 - f / 2], [f, h.h, h.x - h.w / 2 - f / 2, h.y], [f, h.h, h.x + h.w / 2 + f / 2, h.y]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, depth), oakDark); m.position.set(x, y, 0); m.castShadow = true; grp.add(m); }
    if (muntin) { for (const [w, hh, x, y] of [[0.04, h.h, h.x, h.y], [h.w, 0.04, h.x, h.y]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, 0.05), oakDark); m.position.set(x, y, 0); m.castShadow = true; grp.add(m); }
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(h.w, h.h), glass); gl.position.set(h.x, h.y, 0.0); grp.add(gl); } };
  const front = new THREE.Group(); front.position.set(0, 0, D / 2); front.rotation.y = Math.PI; scene.add(front);
  fwin.forEach((h) => frame(front, { ...h, x: -h.x })); frame(front, { ...door, x: -door.x }, th + 0.1, false);
  // the door itself (with a glass pane), a QUIET PLEASE sign, the tin cans on a string
  const doorG = new THREE.Group(); doorG.position.set(door.x, 0, D / 2 - 0.02); scene.add(doorG);
  { const dm = pbr("brown_planks_09", [0.6, 1], { roughness: 0.7, ao: false }); dm.color = new THREE.Color(0x6a3e26); const d0 = new THREE.Mesh(new THREE.BoxGeometry(door.w - 0.04, door.h - 0.02, 0.06), dm); d0.position.y = door.h / 2; d0.castShadow = true; doorG.add(d0);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.7), new THREE.MeshStandardMaterial({ color: 0xbcd8f0, emissive: 0xbcd8f0, emissiveIntensity: 0.6, roughness: 0.1 })); pane.position.set(0, 1.55, -0.035); pane.rotation.y = Math.PI; doorG.add(pane); doorG.userData.pane = pane;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), std(0xc8a040, 0.3, { metalness: 0.8 })); knob.position.set(0.4, 1.0, -0.05); doorG.add(knob); }
  const signC = canvas(512, 160), sg2 = signC.getContext("2d"); sg2.fillStyle = "#2a3a2a"; sg2.fillRect(0, 0, 512, 160); sg2.strokeStyle = "#d8b04a"; sg2.lineWidth = 10; sg2.strokeRect(10, 10, 492, 140); sg2.fillStyle = "#efe3c4"; sg2.font = "bold 62px 'DejaVu Serif', serif"; sg2.textAlign = "center"; sg2.textBaseline = "middle"; sg2.fillText("QUIET PLEASE", 256, 84);
  const quiet = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.28), new THREE.MeshStandardMaterial({ map: ctex(signC), roughness: 0.8 })); quiet.position.set(0, 3.06, -D / 2 + 0.11); scene.add(quiet);
  const cans = new THREE.Group(); cans.visible = false; scene.add(cans);
  { const sx0 = door.x - door.w / 2 - 0.05, sx1 = door.x + door.w / 2 + 0.05, sy = 0.42, sz = D / 2 - 0.25; const pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push(V(lerp(sx0, sx1, k), sy - Math.sin(k * Math.PI) * 0.05, sz)); }
    const str = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.004, 5), std(0xe8dcc0, 0.9)); cans.add(str);
    const tin = std(0xb8bcc2, 0.32, { metalness: 0.85 }), label = [0xc8323a, 0x3a6a9a, 0xe8c34a, 0x3a8a4a, 0xc8642a];
    for (let i = 0; i < 5; i++) { const k = (i + 0.5) / 5, p = V(lerp(sx0, sx1, k), sy - Math.sin(k * Math.PI) * 0.05, sz), can = new THREE.Group(); can.position.copy(p); cans.add(can);
      const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.08, 4), std(0xe8dcc0, 0.9)); tie.position.y = -0.04; can.add(tie);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.11, 18), tin); body.position.y = -0.135; body.castShadow = true; can.add(body);
      const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.0385, 0.0385, 0.06, 18, 1, true), std(label[i], 0.7)); lb.position.y = -0.135; can.add(lb); can.userData.ph = i * 1.3; } }
  // outside the front windows / door: the street; outside the back window: the night
  const outDay = backdropTex(false), outNight = backdropTex(true);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(26, 13), new THREE.MeshBasicMaterial({ map: outDay, fog: false })); outside.position.set(0, 3.0, D / 2 + 6); outside.rotation.y = Math.PI; scene.add(outside);
  const porchFloor = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), std(0xb8a888, 0.9)); porchFloor.rotation.x = -Math.PI / 2; porchFloor.position.set(0, -0.02, D / 2 + 3); porchFloor.receiveShadow = true; scene.add(porchFloor);
  const backOut = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({ map: moonTex(), fog: false })); backOut.position.set(W / 2 + 4, 2.4, bwin.x); backOut.rotation.y = -Math.PI / 2; scene.add(backOut);
  // the back window: a frame and two casements that swing in, a sheer curtain
  const right = new THREE.Group(); right.position.set(W / 2, 0, 0); right.rotation.y = -Math.PI / 2; scene.add(right); frame(right, bwin, th + 0.1, false);
  const sashes = []; for (const sd of [-1, 1]) { const hinge = new THREE.Group(); hinge.position.set(bwin.x + sd * bwin.w / 2, bwin.y, 0.06); right.add(hinge); const s = new THREE.Group(); s.position.x = -sd * bwin.w / 4; hinge.add(s);
    const fw = 0.05; for (const [w, h, x, y] of [[bwin.w / 2, fw, 0, bwin.h / 2 - fw / 2], [bwin.w / 2, fw, 0, -bwin.h / 2 + fw / 2], [fw, bwin.h, -bwin.w / 4 + fw / 2, 0], [fw, bwin.h, bwin.w / 4 - fw / 2, 0], [bwin.w / 2, 0.03, 0, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), oakDark); m.position.set(x, y, 0); m.castShadow = true; s.add(m); }
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(bwin.w / 2 - 0.06, bwin.h - 0.06), glass); s.add(gl); hinge.userData.sd = sd; sashes.push(hinge); }
  const curtG = new THREE.PlaneGeometry(0.7, bwin.h + 0.3, 14, 10), curtBase = curtG.attributes.position.array.slice();
  const curtain = new THREE.Mesh(curtG, new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.82 })); curtain.position.set(W / 2 - 0.22, bwin.y + 0.05, bwin.x + bwin.w / 2 + 0.15); curtain.rotation.y = -Math.PI / 2; curtain.castShadow = true; scene.add(curtain);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, bwin.w + 0.8), std(0x3a2a1a, 0.4, { metalness: 0.5 })); rod.rotation.x = Math.PI / 2; rod.position.set(W / 2 - 0.2, bwin.y + bwin.h / 2 + 0.2, bwin.x); scene.add(rod);
  // shelves along the back and the left wall, the card catalogue, the librarian's counter
  const units = [];
  for (const [x, z, ry, w, seed] of [[-3.0, -D / 2 + 0.25, 0, 2.6, 1], [0, -D / 2 + 0.25, 0, 2.6, 2], [3.0, -D / 2 + 0.25, 0, 2.6, 3], [-W / 2 + 0.25, -2.2, Math.PI / 2, 2.6, 4], [-W / 2 + 0.25, 0.6, Math.PI / 2, 2.4, 5], [W / 2 - 0.25, 2.3, -Math.PI / 2, 2.2, 6]]) {
    const u = shelfUnit(w, 2.7, 0.4, oak, { seed }); u.position.set(x, 0, z); u.rotation.y = ry; scene.add(u); units.push(u); }
  const ladder = await model("wooden_ladder"); { ladder.scale.setScalar(0.62); ladder.position.set(1.6, 0, -D / 2 + 0.7); ladder.rotation.y = 0.2; ladder.rotation.x = -0.18; scene.add(ladder); }
  // the librarian's counter by the door, with a bell, a stamp, a stack of books, a lamp
  const counter = new THREE.Group(); counter.position.set(-2.9, 0, 2.2); counter.rotation.y = Math.PI / 2; scene.add(counter);
  { const b = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.0, 0.7), oakDark); b.position.y = 0.5; b.castShadow = b.receiveShadow = true; counter.add(b);
    const tp = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.05, 0.8), oak); tp.position.y = 1.02; tp.castShadow = tp.receiveShadow = true; counter.add(tp);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 8, 0, TAU, 0, Math.PI / 2), std(0xd4a84a, 0.25, { metalness: 0.9 })); bell.position.set(0.6, 1.045, 0.1); counter.add(bell);
    for (let i = 0; i < 5; i++) { const bk = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.17), std([0x7a2a24, 0x2a4a3a, 0x24304a, 0xa8843a, 0x5a2a2a][i], 0.7)); bk.position.set(-0.6, 1.065 + i * 0.042, 0); bk.rotation.y = i * 0.15; bk.castShadow = true; counter.add(bk); } }
  // the reading-room table with the computer, the chairs, the green lamp, the rug
  const TABLE = V(0, 0, -0.9), tableH = 0.86;
  const table = new THREE.Group(); table.position.copy(TABLE); scene.add(table);
  { const tp = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 1.0), oak); tp.position.y = tableH - 0.03; tp.castShadow = tp.receiveShadow = true; table.add(tp);
    const ap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.84), oakDark); ap.position.y = tableH - 0.11; ap.castShadow = true; table.add(ap);
    for (const [x, z] of [[-0.85, -0.42], [0.85, -0.42], [-0.85, 0.42], [0.85, 0.42]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, tableH - 0.06, 10), oakDark); l.position.set(x, (tableH - 0.06) / 2, z); l.castShadow = true; table.add(l); } }
  const screen = new RetroScreen(1024, 768), pc = makeComputer(screen); pc.position.set(TABLE.x, tableH, TABLE.z - 0.22); scene.add(pc);
  const screenLight = new THREE.RectAreaLight(0x9ab8ff, 0, 0.36, 0.28); screenLight.position.copy(pc.localToWorld(V(0, 0.36, 0.2))); screenLight.lookAt(screenLight.position.clone().add(V(0, -0.1, 1))); scene.add(screenLight);
  const glowP = new THREE.PointLight(0x8aa8ff, 0, 3.5, 1.6); glowP.position.copy(pc.position).add(V(0, 0.45, 0.5)); scene.add(glowP);
  const lamp = new THREE.Group(); lamp.position.set(TABLE.x - 0.7, tableH, TABLE.z - 0.25); scene.add(lamp);
  { const brass = std(0xc8a040, 0.3, { metalness: 0.85 }); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.025, 20), brass); base.position.y = 0.012; lamp.add(base);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.32), brass); stem.position.y = 0.17; lamp.add(stem);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.09, 24, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x1e6a3a, roughness: 0.25, side: THREE.DoubleSide, emissive: 0x1e6a3a, emissiveIntensity: 0 })); shade.rotation.z = Math.PI / 2; shade.rotation.x = Math.PI / 2; shade.position.set(0, 0.34, 0.03); lamp.add(shade); lamp.userData.shade = shade;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); bulb.position.set(0, 0.31, 0.05); lamp.add(bulb); lamp.userData.bulb = bulb;
    const lt = new THREE.PointLight(0xffc880, 0, 3, 1.5); lt.position.set(0, 0.28, 0.1); lamp.add(lt); lamp.userData.light = lt; lamp.traverse((o) => o.isMesh && (o.castShadow = true)); }
  const chairWood = std(0x7a4a2e, 0.6), chairA = makeChair(chairWood), chairB = makeChair(chairWood), [potted] = await Promise.all([model("potted_plant_02")]);
  const CHAIR = V(TABLE.x, 0, TABLE.z + 0.95), CHAIR2 = V(TABLE.x + 0.62, 0, TABLE.z + 0.95);
  chairA.position.copy(CHAIR); scene.add(chairA); chairB.position.copy(CHAIR2); chairB.visible = false; scene.add(chairB);
  potted.position.set(W / 2 - 0.6, 0, 3.6); potted.scale.setScalar(1.1); scene.add(potted);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4), new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 0.95 })); rug.rotation.x = -Math.PI / 2; rug.position.set(TABLE.x, 0.005, TABLE.z + 0.4); rug.receiveShadow = true; scene.add(rug);
  // the regulator clock on the front wall (above, between the door and the first window), and the calendar
  const clock = new THREE.Group(); clock.position.set(-0.15, 2.0, D / 2 - th / 2 - 0.06); clock.rotation.y = Math.PI; scene.add(clock);
  const hands = {}, pendulum = new THREE.Group();
  { const cs = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.05, 0.12), oakDark); cs.position.y = -0.12; cs.castShadow = true; clock.add(cs);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.13, 40), oakDark); top.rotation.x = Math.PI / 2; top.position.set(0, 0.42, 0); top.castShadow = true; clock.add(top);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.16), oak); crown.position.set(0, 0.73, 0); clock.add(crown);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.235, 48), new THREE.MeshStandardMaterial({ map: clockFace(), roughness: 0.5 })); face.position.set(0, 0.42, 0.066); clock.add(face);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.018, 10, 48), std(0xc8a040, 0.3, { metalness: 0.85 })); bezel.position.set(0, 0.42, 0.07); clock.add(bezel);
    const handM = std(0x1a1614, 0.4); for (const [k, L, w] of [["h", 0.13, 0.018], ["m", 0.19, 0.012]]) { const piv = new THREE.Group(); piv.position.set(0, 0.42, 0.075 + (k === "m" ? 0.006 : 0)); clock.add(piv); const hm = new THREE.Mesh(new THREE.BoxGeometry(w, L, 0.004), handM); hm.position.y = L / 2 - 0.02; piv.add(hm); hands[k] = piv; }
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.62), std(0x2a1a12, 0.5)); win.position.set(0, -0.16, 0.061); clock.add(win);
    pendulum.position.set(0, 0.12, 0.065); clock.add(pendulum); const rodp = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.5, 0.006), std(0xc8a040, 0.3, { metalness: 0.85 })); rodp.position.y = -0.25; pendulum.add(rodp);
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.012, 28), std(0xd4b050, 0.2, { metalness: 0.95 })); bob.rotation.x = Math.PI / 2; bob.position.y = -0.5; pendulum.add(bob);
    const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.62), glass); pg.position.set(0, -0.16, 0.075); clock.add(pg); }
  const setClock = (h, m, swing) => { hands.h.rotation.z = -((h % 12) + m / 60) / 12 * TAU; hands.m.rotation.z = -m / 60 * TAU; pendulum.rotation.z = swing; };
  setClock(9, 0, 0);
  const calendar = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.52), new THREE.MeshStandardMaterial({ map: calendarTex(), roughness: 0.85 })); calendar.position.set(W / 2 - th / 2 - 0.015, 1.75, bwin.x + 1.25); calendar.rotation.y = -Math.PI / 2; scene.add(calendar);
  // the note on the keyboard
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.14), new THREE.MeshStandardMaterial({ map: noteTex(), roughness: 0.9 })); note.rotation.x = -Math.PI / 2 + 0.06; note.rotation.z = 0.12; note.position.copy(pc.localToWorld(V(-0.03, 0.05, 0.42))); note.visible = false; scene.add(note);
  // the big cardboard box the computer came in
  const cbox = await model("cardboard_box_01"); cbox.scale.setScalar(1.4); cbox.position.set(1.7, 0, -0.2); cbox.rotation.y = 0.4; cbox.visible = false; scene.add(cbox);
  // pendant lamps
  const pendants = []; for (const [x, z] of [[-1.8, -0.9], [1.8, -0.9], [0, 1.6]]) { const p = new THREE.Group(); p.position.set(x, HT, z); scene.add(p);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.8), std(0x1a1a1a)); cord.position.y = -0.4; p.add(cord);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 24, 1, true), std(0x2a4a3a, 0.4, { side: THREE.DoubleSide, metalness: 0.3 })); sh.position.y = -0.85; p.add(sh);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); bl.position.y = -0.92; p.add(bl);
    const lt = new THREE.PointLight(0xffd8a0, 0, 7, 1.4); lt.position.y = -0.95; p.add(lt); pendants.push({ lt, bl }); }
  // light: sun through the front windows, a sky fill, the moon through the back window
  const sun = new THREE.DirectionalLight(0xfff0d8, 3.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02;
  const sc = sun.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sc.near = 0.5; sc.far = 40; sun.position.set(3.5, 7.5, 12); sun.target.position.set(0.5, 0, 0); scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xfff2e0, 0x8a6a4a, 0.6); scene.add(hemi);
  const moon = new THREE.SpotLight(0x9ab4ff, 0, 16, 0.5, 0.5, 1.2); moon.position.set(W / 2 + 4, 4.2, bwin.x - 0.5); moon.target.position.set(0, 0, -0.6); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.bias = -0.0004; scene.add(moon, moon.target);
  const fill = new THREE.PointLight(0xffe0b8, 0, 9, 1.2); fill.position.set(0, 2.6, 2.0); scene.add(fill);
  scene.fog = new THREE.Fog(0x000000, 30, 80);
  // moods: day, morning, dusk, night, dawn
  let mood = null; const sunDir = new THREE.Vector3();
  function setMood(m, o = {}) {
    mood = m; env.apply(scene, 0, 0); scene.background = new THREE.Color(0x000000);
    const day = m === "day" || m === "morning";
    scene.environmentIntensity = { day: 0.55, morning: 0.5, dusk: 0.35, night: 0.14, dawn: 0.35 }[m];
    sun.visible = m !== "night"; sun.intensity = { day: 3.2, morning: 2.6, dusk: 1.8, dawn: 2.8 }[m] ?? 0; sun.color.set({ day: 0xfff0d8, morning: 0xfff4e4, dusk: 0xffb070, dawn: 0xffb888 }[m] ?? 0xffffff);
    sun.position.copy(sun.target.position).add(m === "dawn" || m === "dusk" ? V(5.5, 3.0, 12) : m === "morning" ? V(2.5, 6.5, 12) : V(3, 7.5, 12));
    hemi.intensity = { day: 0.55, morning: 0.5, dusk: 0.3, night: 0.22, dawn: 0.3 }[m]; hemi.color.set(m === "night" ? 0x6a80c0 : 0xfff2e0); hemi.groundColor.set(m === "night" ? 0x101420 : 0x8a6a4a);
    moon.intensity = m === "night" ? (o.moon ?? 110) : 0;
    pendants.forEach((p) => { p.lt.intensity = o.pendants ?? (m === "dusk" ? 3 : 0); p.bl.material.color.set((o.pendants ?? (m === "dusk" ? 3 : 0)) > 0 ? 0xfff0c8 : 0x6a6050); });
    fill.intensity = o.fill ?? (day ? 2 : 0);
    outside.material.map = m === "night" ? outNight : outDay; outside.material.color.set({ day: 0xffffff, morning: 0xfff4e8, dusk: 0xffb080, night: 0x8090c0, dawn: 0xffc8a0 }[m]);
    doorG.userData.pane.material.emissive.set(m === "night" ? 0x1a2440 : m === "dusk" || m === "dawn" ? 0xffb080 : 0xbcd8f0);
    sunDir.copy(sun.position).sub(sun.target.position).normalize();
    if (m === "night") sunDir.copy(moon.position).sub(moon.target.position).normalize();
  }
  setMood("day");
  // per-frame bits: the computer screen, the window, the cans, the curtain
  function update({ t = 0, screenOn = 0, glow = 0, win = 0, cans: cansOn = false, canSwing = 0, lampOn = 0 } = {}) {
    pc.userData.setOn(screenOn); screenLight.intensity = glow * 6; glowP.intensity = glow * 2.2;
    sashes.forEach((h) => (h.rotation.y = h.userData.sd * win * 1.25));
    const p = curtG.attributes.position; for (let i = 0; i < p.count; i++) { const x = curtBase[i * 3], y = curtBase[i * 3 + 1], k = (y + 0.85) / 1.7; p.setZ(i, Math.sin(x * 9 + t * 2.4) * 0.025 + win * (1 - k) * (0.25 + Math.sin(t * 3 + y * 3 + x * 4) * 0.12)); p.setX(i, x * (1 - win * 0.15)); } p.needsUpdate = true; curtG.computeVertexNormals();
    cans.visible = cansOn; cans.children.forEach((c) => { if (c.userData.ph != null) c.rotation.x = Math.sin(t * 9 + c.userData.ph) * canSwing; });
    lamp.userData.light.intensity = lampOn * 2.5; lamp.userData.shade.material.emissiveIntensity = lampOn * 0.4; lamp.userData.bulb.material.color.set(lampOn > 0 ? 0xfff0c8 : 0x5a5040);
  }
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.35, radius: 0.5, threshold: 0.85 }, post: {} };
  return { ...set, set, makeChair, setMood, sunDir, update, screen, pc, table: TABLE, tableH, chair: chairA, chair2: chairB, CHAIR, CHAIR2, setClock, clock, calendar, note, cbox, door: doorG, doorPos: V(door.x, 0, D / 2), bwin: V(W / 2, bwin.y, bwin.x), lamp, units,
    get mood() { return mood; }, W, D, HT };
}
