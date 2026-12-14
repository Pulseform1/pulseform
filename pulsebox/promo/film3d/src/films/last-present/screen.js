// THE LAST COOKIE: the family laptop's screen. Arena Rush seen the way the game draws it (top-down: the Foundry floor, the
// molten river and its bridges, the belts, the presses, the teal cells, the two buggies with their P1 / P2 tags, the
// duel HUD: the two player cards and the timer in the middle). Drawn small, it is only ever seen across the room.
import * as THREE from "three";
import { canvas, ctex } from "../../sets/kit.js";
import { FOUNDRY, PAINT } from "../../sets/hollyhome.js";

const TAU = Math.PI * 2;
export function makeScreen() {
  const c = canvas(640, 360), g = c.getContext("2d"), tex = ctex(c, true);
  const draw = ({ t = 0, cars = [], cells = [], timer = "1:30", sc = [0, 0], hot = false, banner = "", dim = 0 } = {}) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#140805"; g.fillRect(0, 0, 640, 360);
    // the arena fills the screen under the HUD: game units -> pixels
    const k = 640 / 1800, ox = 0, oy = 360 - 1100 * k; g.save(); g.translate(ox, oy); g.scale(k, k);
    g.fillStyle = "#2a2440"; g.fillRect(0, 0, 1800, 1100); g.strokeStyle = "rgba(255,255,255,.05)"; g.lineWidth = 3; for (let x = 0; x < 1800; x += 100) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1100); g.stroke(); } for (let y = 0; y < 1100; y += 100) { g.beginPath(); g.moveTo(0, y); g.lineTo(1800, y); g.stroke(); }
    for (const [x, y, w, h] of FOUNDRY.molten) { g.fillStyle = "#ff7a18"; g.fillRect(x, y, w, h); g.fillStyle = "rgba(255,225,74,.6)"; g.fillRect(x, y + 30 + Math.sin(t * 2 + x) * 8, w, 18); }
    for (const [x, y, w, h] of FOUNDRY.conveyors) { g.fillStyle = "#3a3450"; g.fillRect(x, y, w, h); g.strokeStyle = "#ffe14a"; g.lineWidth = 6; for (let xx = x + ((t * 125) % 80); xx < x + w; xx += 80) { g.beginPath(); g.moveTo(xx, y + 20); g.lineTo(xx + 20, y + 40); g.lineTo(xx, y + 60); g.stroke(); } }
    for (const [x, y, r] of FOUNDRY.presses) { g.fillStyle = "#4a3a3a"; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = "#ff4a4a"; g.lineWidth = 8; g.stroke(); }
    for (const [x, y, w, h] of FOUNDRY.walls) { g.fillStyle = "#4a4470"; g.fillRect(x, y, w, h); g.strokeStyle = "#ffe14a"; g.lineWidth = 8; g.strokeRect(x, y, w, h); }
    for (const [x, y, r] of FOUNDRY.pillars) { g.fillStyle = "#5a5482"; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    for (const [x, y] of FOUNDRY.crates) { g.strokeStyle = "#a77bff"; g.lineWidth = 8; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); } g.closePath(); g.stroke(); }
    for (const cl of cells) { g.fillStyle = cl.gold ? "#ffd23f" : "#18f0d0"; g.beginPath(); g.arc(cl.x, cl.y, cl.gold ? 20 : 12, 0, TAU); g.fill(); }
    for (const v of cars) { g.save(); g.translate(v.x, v.y); g.rotate(v.a); g.fillStyle = PAINT[v.paint][0]; g.strokeStyle = "#ffffff"; g.lineWidth = 4;
      if (v.kind === "sparrow") { g.beginPath(); g.moveTo(40, 0); g.lineTo(-30, -24); g.lineTo(-30, 24); g.closePath(); } else { g.beginPath(); g.roundRect(-30, -20, 62, 40, 14); } g.fill(); g.stroke(); g.restore();
      g.font = "700 44px Nunito, sans-serif"; g.textAlign = "center"; g.fillStyle = PAINT[v.paint][0]; g.fillText(v.tag, v.x, v.y - 50); }
    g.restore();
    // the HUD: two player cards and the timer
    const card = (x, col, name, s) => { g.fillStyle = "rgba(16,10,32,.85)"; g.beginPath(); g.roundRect(x, 8, 170, 50, 10); g.fill(); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
      g.fillStyle = col; g.beginPath(); g.arc(x + 25, 33, 17, 0, TAU); g.fill(); g.font = "700 14px Nunito, sans-serif"; g.textAlign = "left"; g.fillText(name, x + 48, 26); g.fillStyle = "#ffffff"; g.font = "800 20px Nunito, sans-serif"; g.fillText(String(s), x + 48, 50); };
    card(8, PAINT.teal[0], "P1 · Sparrow", sc[0]); card(462, PAINT.tangerine[0], "P2 · Gecko", sc[1]);
    g.fillStyle = "rgba(16,10,32,.85)"; g.beginPath(); g.roundRect(270, 8, 100, 40, 10); g.fill(); g.strokeStyle = hot ? "#ff7a18" : "#5a4a9a"; g.lineWidth = 3; g.stroke();
    g.font = "800 26px Nunito, sans-serif"; g.textAlign = "center"; g.fillStyle = hot ? "#ff9a3a" : "#ffffff"; g.fillText(timer, 320, 38);
    if (banner) { g.font = "900 48px Nunito, sans-serif"; g.lineWidth = 8; g.strokeStyle = "#140805"; g.strokeText(banner, 320, 200); g.fillStyle = "#ffe14a"; g.fillText(banner, 320, 200); }
    if (dim > 0) { g.fillStyle = `rgba(0,0,0,${dim})`; g.fillRect(0, 0, 640, 360); }
    tex.needsUpdate = true; return tex;
  };
  return { tex, draw };
}
