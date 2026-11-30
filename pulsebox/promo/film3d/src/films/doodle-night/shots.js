// Doodle Night: game night at Maya's, playing Doodle Guess. Hook: Maya's drawing (a giraffe that is plainly a toaster)
// and Jay's guess, "toaster?"; you get three seconds to guess; it's a giraffe. Jay draws "volcano"; Maya guesses ice
// cream, mountain... angry mountain (it counts). Last round, tie game: Maya's word is "Jay", and he guesses "potato with
// headphones". She wins anyway. The drawings are animated marker strokes on a paper card; the guesses come up as chat.
import * as THREE from "three";
import { createLivingroom } from "../../sets/livingroom.js";
import { createCta } from "../../sets/cta.js";
import { pose } from "../../jay.js";
import { makeJay } from "../../jay.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const back = (k) => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920;
const CX = 90, CY = 300, CW = 900, CH = 760;   // the paper card

// drawings: lists of strokes, each a list of points in a 0..100 box (x right, y down)
const ell = (cx, cy, rx, ry, n = 28, a0 = 0, a1 = Math.PI * 2) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
const GIRAFFE = [   // a box with four stubs, a "neck" that is a lever, two slots on top... a toaster
  [[22, 52], [70, 52], [70, 80], [22, 80], [22, 52]], [[28, 80], [28, 90]], [[38, 80], [38, 90]], [[54, 80], [54, 90]], [[64, 80], [64, 90]],
  [[66, 52], [74, 24], [80, 22]], [[80, 22], [86, 20], [88, 26], [82, 28], [76, 26]], [[30, 58], [42, 58]], [[48, 58], [60, 58]],
  ...[[32, 68], [46, 70], [58, 66]].map(([x, y]) => ell(x, y, 3, 2.5, 10)), [[83, 21], [84, 15]], [[86, 21], [88, 15]], [[22, 60], [14, 66]]];
const VOLCANO = [
  [[10, 88], [40, 30], [48, 34], [56, 30], [90, 88], [10, 88]], [[40, 30], [44, 18], [48, 26], [52, 14], [56, 30]],
  [[44, 18], [40, 8]], [[52, 14], [58, 6]], ell(36, 10, 6, 4, 14), ell(62, 6, 7, 4, 14),
  [[34, 52], [44, 56]], [[66, 52], [56, 56]], ell(40, 60, 2.5, 2.5, 8), ell(60, 60, 2.5, 2.5, 8), [[40, 74], [46, 70], [54, 70], [60, 74]],
  [[47, 33], [44, 44], [48, 52], [45, 62]], [[53, 33], [56, 42]]];
const JAYDRAW = [
  ell(50, 42, 20, 27, 30), [[30, 34], [36, 16], [42, 26], [48, 10], [54, 24], [62, 12], [66, 30], [70, 36]],
  ...[[42, 40], [58, 40]].map(([x, y]) => ell(x, y, 3, 3.5, 10)), [[44, 54], [50, 58], [56, 54]],
  ell(29, 46, 5, 8, 12), ell(71, 46, 5, 8, 12), [[29, 38], [34, 14], [66, 14], [71, 38]], [[71, 54], [64, 64], [58, 64]],
  [[50, 69], [50, 92]], [[50, 76], [36, 86]], [[50, 76], [64, 86]]];
const len = (st) => st.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - st[i - 1][0], p[1] - st[i - 1][1]) : 0), 0);

export function makeShots(renderer, tl) {
  const R = createLivingroom(), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const plain = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(40, W / H, 0.1, 10), bloom: { strength: 0, radius: 0, threshold: 1 } };
  // game night: Jay and Maya on the couch, the laptop on the tray in front of them
  R.gramps.root.visible = false; const maya = makeJay({ variant: "maya" }); maya.root.scale.copy(R.jay.root.scale); R.scene.add(maya.root);
  R.tray.position.set(-1.0, 0, -1.55); R.tray.rotation.y = Math.PI;
  const gameC = document.createElement("canvas"); gameC.width = 1080; gameC.height = 1350; const gameT = new THREE.CanvasTexture(gameC); gameT.colorSpace = THREE.SRGBColorSpace;

  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function bg(g) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#ff7a59"); gr.addColorStop(0.5, "#ff5a8a"); gr.addColorStop(1, "#7a4aff"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.12; g.fillStyle = "#fff"; for (let i = 0; i < 40; i++) { const x = (i * 211) % W, y = (i * 389) % H; g.beginPath(); g.arc(x, y, 8 + (i % 5) * 4, 0, 7); g.fill(); } g.globalAlpha = 1; }
  // the card with a drawing at progress k (0..1 of the total stroke length); a wobble for the "laugh"
  function card(g, strokes, k, { word = null, wob = 0, color = "#1a1a2a", tilt = -0.015, t = 0 } = {}) {
    g.save(); g.translate(CX + CW / 2, CY + CH / 2); g.rotate(tilt + Math.sin(t * 9) * 0.03 * wob); g.translate(-CW / 2, -CH / 2);
    g.fillStyle = "rgba(0,0,0,.25)"; rr(g, 8, 14, CW, CH, 30); g.fill(); g.fillStyle = "#fffdf6"; rr(g, 0, 0, CW, CH, 30); g.fill();
    g.strokeStyle = "rgba(80,120,200,.12)"; g.lineWidth = 2; for (let y = 60; y < CH; y += 46) { g.beginPath(); g.moveTo(30, y); g.lineTo(CW - 30, y); g.stroke(); }
    const total = strokes.reduce((a, s) => a + len(s), 0); let left = total * k; const sx = (CW - 120) / 100, sy = (CH - 140) / 100;
    g.strokeStyle = color; g.lineWidth = 11; g.lineCap = "round"; g.lineJoin = "round";
    for (const st of strokes) { if (left <= 0) break; g.beginPath(); g.moveTo(60 + st[0][0] * sx, 70 + st[0][1] * sy);
      for (let i = 1; i < st.length; i++) { const d = Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1]); if (left <= 0) break; const f = Math.min(1, left / d); g.lineTo(60 + lerp(st[i - 1][0], st[i][0], f) * sx + Math.sin(i * 7.1) * 1.2, 70 + lerp(st[i - 1][1], st[i][1], f) * sy + Math.cos(i * 5.3) * 1.2); left -= d; }
      g.stroke(); }
    if (word) { g.fillStyle = "#ffe14a"; rr(g, CW / 2 - 190, -36, 380, 72, 36); g.fill(); g.font = "400 44px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1a1a2a"; g.fillText(word, CW / 2, 2); }
    g.restore();
  }
  function title(g, txt = "DOODLE GUESS") { g.textAlign = "center"; g.textBaseline = "alphabetic"; g.font = "400 70px 'Luckiest Guy', sans-serif"; g.lineJoin = "round"; g.lineWidth = 14; g.strokeStyle = "#1a1a2a"; g.strokeText(txt, W / 2, 210); g.fillStyle = "#fff"; g.fillText(txt, W / 2, 210); }
  // guesses as chat bubbles under the card: [{ who, text, t, ok }]
  function chat(g, t, items) {
    let y = CY + CH + 50; items.filter((m) => t >= m.t).slice(-3).forEach((m) => { const k = back(clamp((t - m.t) / 0.3)); g.save(); g.translate(m.who === "J" ? 120 : W - 120, y); g.scale(k, k);
      g.font = "700 46px 'Chakra Petch', sans-serif"; const tw = g.measureText(m.text).width, dir = m.who === "J" ? 1 : -1, x0 = dir > 0 ? 70 : -70 - tw - 60;
      g.fillStyle = m.who === "J" ? "#2a6ad8" : "#ff3d8a"; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "400 46px 'Luckiest Guy', sans-serif"; g.fillText(m.who, 0, 3);
      g.font = "700 46px 'Chakra Petch', sans-serif"; g.fillStyle = "#fff"; rr(g, x0, -42, tw + 60, 84, 30); g.fill(); g.fillStyle = "#1a1a2a"; g.textAlign = "left"; g.fillText(m.text, x0 + 30, 2);
      if (m.ok != null) { g.font = "400 64px 'Luckiest Guy', sans-serif"; g.fillStyle = m.ok ? "#2ac46a" : "#ff3b47"; g.fillText(m.ok ? "✓" : "✗", dir > 0 ? x0 + tw + 76 : x0 - 60, 4); }
      g.restore(); y += 110; });
  }
  function scores(g, j, m) { g.font = "700 40px 'Chakra Petch', sans-serif"; g.textAlign = "left"; g.fillStyle = "rgba(26,26,42,.55)"; rr(g, 90, 1530, 900, 70, 35); g.fill(); g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(`JAY  ${j}`, 140, 1566); g.textAlign = "right"; g.fillText(`${m}  MAYA`, 940, 1566); }
  const flat = (draw) => ({ set: plain, state: { draw } });

  const S = {
    "hook"(lt, s, t) { const toast = wordT("h01", /^toaster/i);
      return flat((g) => { bg(g); title(g); card(g, GIRAFFE, clamp(lt / 1.0), { t }); chat(g, t, [{ who: "J", text: "toaster?", t: toast - 0.1 }]); }); },
    "reveal"(lt, s, t) {   // three seconds to guess; it's a giraffe
      const L = s.lead, gir = wordT("n01", /^giraffe/i) - s.t0;
      return flat((g) => { bg(g); title(g, lt < L ? "WHAT IS IT?" : "DOODLE GUESS"); card(g, GIRAFFE, 1, { t, word: lt > gir ? "GIRAFFE" : null, wob: lt > gir ? 1 : 0 });
        chat(g, t, [{ who: "J", text: "toaster?", t: s.t0 - 2, ok: lt > gir ? false : null }]);
        if (lt < L) { const n = Math.max(1, 3 - Math.floor(lt / (L / 3))), k = (lt % (L / 3)) / (L / 3); g.save(); g.translate(W / 2, 1450); const sc = 1 + 0.4 * Math.pow(1 - k, 3); g.scale(sc, sc); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "400 200px 'Luckiest Guy', sans-serif"; g.lineWidth = 24; g.strokeStyle = "#1a1a2a"; g.strokeText(String(n), 0, 0); g.fillStyle = "#ffe14a"; g.fillText(String(n), 0, 0); g.restore(); }
      }); },
    "night"(lt, s, t) {   // Jay and Maya on the couch; the game on the laptop
      drawGameTex(t); R.update(t, { screen: gameT, lampOn: 0.8, glow: 1 });
      R.jay.root.position.set(-1.45, -0.08, -2.25); R.jay.root.rotation.set(0, 0, 0); pose(R.jay, "sit", t, { lean: 0.25, pitch: 0.25, yaw: lt > 2.5 ? 0.5 * Math.sin(lt * 1.3) : 0, smile: 0.4 });
      maya.root.position.set(-0.55, -0.08, -2.25); maya.root.rotation.set(0, 0, 0); pose(maya, "sit", t, { lean: 0.3, pitch: 0.25, yaw: -0.25, smile: lt > 1.5 ? 0.7 : 0.3 });
      const k = ease(clamp(lt / s.dur)); R.camera.position.set(lerp(-0.6, -0.85, k), lerp(1.35, 1.3, k), lerp(1.3, 0.9, k)); R.camera.lookAt(-1.0, 0.95, -2.3); R.camera.fov = 46; R.camera.updateProjectionMatrix();
      const dg = wordT("n02", /^doodle/i);
      return { set: R, fx: { vignette: 0.5 }, state: { slams: [{ text: "GAME NIGHT", t: s.t0 + 0.2, until: dg - 0.1, color: "#ffe14a", y: 420, px: 120 }, { text: "DOODLE GUESS", t: dg, color: "#ffffff", y: 420, px: 120 }] } };
    },
    "volcano"(lt, s, t) {   // the word; the drawing; the guesses; angry mountain counts
      const wv = wordT("n03", /^volcano/i) - s.t0, d0 = s.L("n04") - 2.0, gi = wordT("n04", /^ice/i), gm = wordT("n04", /^mountain/i), ga = wordT("n04", /^angry/i), cnt = s.L("n05");
      return flat((g) => { bg(g); title(g, lt < d0 ? "JAY'S TURN" : "DOODLE GUESS"); card(g, VOLCANO, clamp((lt - d0) / 3.6), { t, word: lt > wv ? (lt < d0 + 0.6 ? "VOLCANO" : "???") : null, color: "#c8281e", wob: lt > cnt ? 0.5 : 0 });
        chat(g, t, [{ who: "M", text: "ice cream?", t: gi - 0.1, ok: false }, { who: "M", text: "mountain?", t: gm - 0.1, ok: false }, { who: "M", text: "angry mountain?", t: ga - 0.1, ok: lt > cnt ? true : null }]);
        scores(g, lt > cnt ? 3 : 2, 3); if (lt > cnt) { const k = clamp((lt - cnt) / 0.4); g.globalAlpha = 1 - clamp((lt - cnt - 1.4) / 0.4); g.font = "400 90px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.fillStyle = "#2ac46a"; g.lineWidth = 14; g.strokeStyle = "#1a1a2a"; const y = 1460 - k * 40; g.strokeText("+100", W / 2, y); g.fillText("+100", W / 2, y); g.globalAlpha = 1; }
      }); },
    "last"(lt, s, t) {   // tie game; Maya's word was Jay; potato with headphones; she wins anyway
      const tie = wordT("n06", /^tie/i) - s.t0, wj = wordT("n06", /^jay/i) - s.t0, d0 = s.L("n07") - 2.3, pot = wordT("n07", /^potato/i), won = s.L("n08");
      return flat((g) => { bg(g); title(g, lt < d0 ? "LAST ROUND" : lt > won ? "MAYA WINS" : "DOODLE GUESS"); card(g, JAYDRAW, clamp((lt - d0) / 3.0), { t, word: lt > wj ? (lt < d0 + 0.6 ? "JAY" : lt > won ? "JAY" : "???") : null, color: "#1a3ac8", wob: lt > won ? 1 : 0 });
        chat(g, t, [{ who: "J", text: "potato with headphones?", t: pot - 0.1, ok: lt > won ? false : null }]); scores(g, 3, lt > won ? 4 : 3);
        if (lt > tie && lt < d0 + 0.3) { g.font = "400 120px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.lineWidth = 18; g.strokeStyle = "#1a1a2a"; g.strokeText("3 - 3", W / 2, 1460); g.fillStyle = "#fff"; g.fillText("3 - 3", W / 2, 1460); }
        if (lt > won) for (let i = 0; i < 60; i++) { const q = lt - won, x = (i * 97 + Math.sin(i) * 50) % W, y = -50 + q * (300 + (i % 9) * 40) + (i % 11) * 20; g.fillStyle = ["#ffe14a", "#ff3d8a", "#2ac46a", "#4fa8ff", "#fff"][i % 5]; g.save(); g.translate(x, y); g.rotate(q * 4 + i); g.fillRect(-9, -5, 18, 10); g.restore(); }
      }); },
    "cta"(lt, s, t) {
      const L = s.L("n10"), pop = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop, show78: 0 });
      const k = ease(clamp(lt / s.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      cta.camera.position.set(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r); cta.camera.lookAt(0, lerp(2.0, 2.4, k), 0); cta.camera.fov = 42; cta.camera.updateProjectionMatrix();
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    },
  };
  function drawGameTex(t) { const g = gameC.getContext("2d"); g.save(); g.scale(1, 1350 / H * 1.42); bg(g); g.restore(); g.save(); g.translate(0, -180); card(g, VOLCANO, clamp((t % 6) / 4), { t, color: "#c8281e" }); g.restore(); gameT.needsUpdate = true; }
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n09"), b = line("n10"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["DRAWING", "#ff7a59"], ["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/drawing/i, /racing/i, /puzzles/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { R, cta };
  return route;
}
