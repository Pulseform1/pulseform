// One Percent: a Block Blast puzzle. "Only 1% of people can clear this board." Three pieces (a little square, an L, a long
// bar), ten seconds on the clock. The wrong way (the bar down the left gap first: the L has nowhere to go, stuck) and the
// right way (the square in the corner, the L top-left, then the bar slides down the right edge: three rows at once).
// The board is drawn in 2D over a plain background; the call to action is the usual Pulsebox scene.
import * as THREE from "three";
import { createCta } from "../../sets/cta.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const back = (k) => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920;

// the board: 8x8, these cells empty; everything else filled with colours
const HOLES = [[0, 1], [0, 7], [1, 1], [1, 2], [1, 6], [2, 1], [2, 2], [3, 1], [3, 7], [4, 7], [5, 7], [6, 7], [7, 1], [7, 3], [7, 7]];
const PAL = [["#4fa8ff", "#2a6ad8"], ["#5ee08a", "#2a9a52"], ["#ffb23d", "#d8741a"], ["#b47bff", "#7a3ad8"], ["#ff5a6e", "#c8283e"], ["#ffe14a", "#d8a81a"], ["#3de0d8", "#1a9a98"]];
const PIECES = { sq: { cells: [[0, 0]], col: 5 }, L: { cells: [[0, 0], [1, 0], [1, 1]], col: 3 }, bar: { cells: [[0, 0], [1, 0], [2, 0], [3, 0]], col: 0 } };
const CS = 104, BX = (W - CS * 8) / 2, BY = 330, TRAY = 1230, TS = 0.5;

export function makeShots(renderer, tl) {
  const cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const plain = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(40, W / H, 0.1, 10), bloom: { strength: 0, radius: 0, threshold: 1 } }; plain.scene.background = new THREE.Color(0x000000);
  // the starting colours (seeded, so every render is the same)
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const base = []; for (let r = 0; r < 8; r++) { base.push([]); for (let c = 0; c < 8; c++) base[r].push(HOLES.some(([a, b]) => a === r && b === c) ? -1 : Math.floor(rnd() * PAL.length)); }
  const bokeh = []; for (let i = 0; i < 26; i++) bokeh.push([rnd() * W, rnd() * H, 30 + rnd() * 120, rnd()]);

  function cell(g, x, y, s, col, a = 1, k = 1) {   // a glossy block
    const [l, d] = PAL[col], p = s * (1 - k) / 2; x += p; y += p; s *= k; if (s < 2) return;
    g.globalAlpha = a; const gr = g.createLinearGradient(x, y, x, y + s); gr.addColorStop(0, l); gr.addColorStop(1, d);
    g.fillStyle = "rgba(0,0,0,.35)"; rr(g, x + 3, y + 6, s - 6, s - 6, s * 0.16); g.fill();
    g.fillStyle = gr; rr(g, x + 3, y + 3, s - 6, s - 6, s * 0.16); g.fill();
    g.fillStyle = "rgba(255,255,255,.28)"; rr(g, x + s * 0.14, y + s * 0.1, s * 0.72, s * 0.2, s * 0.1); g.fill();
    g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 2; rr(g, x + 3, y + 3, s - 6, s - 6, s * 0.16); g.stroke(); g.globalAlpha = 1;
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function bg(g, t) {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#1a1240"); gr.addColorStop(0.55, "#2a1a5a"); gr.addColorStop(1, "#120c2c"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    bokeh.forEach(([x, y, r, p]) => { const gg = g.createRadialGradient(x, y + Math.sin(t * 0.3 + p * 9) * 20, 0, x, y, r); gg.addColorStop(0, `rgba(150,120,255,${0.05 + p * 0.06})`); gg.addColorStop(1, "rgba(150,120,255,0)"); g.fillStyle = gg; g.fillRect(x - r, y - r, r * 2, r * 2); });
  }
  // the board with an extra grid of placed cells (`extra`: [[r,c,col]]), rows/cols being cleared (`clearing`: {rows, k})
  function board(g, t, { extra = [], clearing = null, shake = 0, glow = 0, pop = 1 } = {}) {
    const sx = Math.sin(t * 60) * shake * 12; g.save(); g.translate(W / 2 + sx, BY + CS * 4); g.scale(pop, pop); g.translate(-W / 2, -(BY + CS * 4));
    g.fillStyle = "rgba(8,6,24,.75)"; rr(g, BX - 18, BY - 18, CS * 8 + 36, CS * 8 + 36, 30); g.fill();
    if (glow) { g.shadowColor = `rgba(255,220,120,${glow})`; g.shadowBlur = 50; g.strokeStyle = `rgba(255,220,120,${glow})`; g.lineWidth = 5; rr(g, BX - 18, BY - 18, CS * 8 + 36, CS * 8 + 36, 30); g.stroke(); g.shadowBlur = 0; }
    const grid = base.map((row) => row.slice()); extra.forEach(([r, c, col]) => (grid[r][c] = col));
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const x = BX + c * CS, y = BY + r * CS; g.fillStyle = "rgba(255,255,255,.045)"; rr(g, x + 4, y + 4, CS - 8, CS - 8, 14); g.fill();
      if (grid[r][c] < 0) continue; let k = 1, a = 1;
      if (clearing && clearing.rows.includes(r)) { const q = clamp((clearing.k - c * 0.04) / 0.6); k = 1 - q; a = 1; if (q > 0 && q < 0.4) { g.fillStyle = `rgba(255,255,240,${0.8 * (1 - q / 0.4)})`; rr(g, x + 3, y + 3, CS - 6, CS - 6, 14); g.fill(); } }
      cell(g, x, y, CS, grid[r][c], a, k);
    }
    g.restore();
  }
  function piece(g, name, x, y, s = 0.62, a = 1, red = false) {   // a piece with its top-left cell at x, y
    const p = PIECES[name]; p.cells.forEach(([r, c]) => cell(g, x + c * CS * s, y + r * CS * s, CS * s, red ? 4 : p.col, a));
  }
  const TRAYX = { sq: 230, L: 480, bar: 800 }, TRAYY = { sq: TRAY + 50, L: TRAY + 25, bar: TRAY - 25 };
  function tray(g, used = [], { dim = 0, red = null } = {}) {
    g.fillStyle = "rgba(8,6,24,.5)"; rr(g, 110, TRAY - 55, W - 220, 260, 30); g.fill();
    ["sq", "L", "bar"].forEach((n) => { if (used.includes(n)) return; piece(g, n, TRAYX[n], TRAYY[n], TS, dim ? 0.35 : 1, red === n); });
  }
  function header(g, t, txt = "CAN YOU CLEAR IT?", color = "#ffe14a", px = 66) {
    g.textAlign = "center"; g.font = `400 ${px}px 'Luckiest Guy', sans-serif`; g.lineJoin = "round"; g.lineWidth = px * 0.18; g.strokeStyle = "#0b0d1a"; g.strokeText(txt, W / 2, 250); g.fillStyle = color; g.fillText(txt, W / 2, 250);
    g.font = "700 34px 'Chakra Petch', sans-serif"; g.fillStyle = "rgba(255,255,255,.7)"; g.fillText("BLOCK BLAST", W / 2, 150);
  }
  // a piece moving from the tray to the board; a hand cursor on it
  function drag(g, name, k, to) {
    const s = lerp(TS, 1, ease(k)), x = lerp(TRAYX[name], BX + to[1] * CS, ease(k)), y = lerp(TRAYY[name], BY + to[0] * CS, ease(k)) - Math.sin(k * Math.PI) * 120;
    piece(g, name, x, y, s); cursor(g, x + CS * s * 0.5, y + CS * s * 0.7);
  }
  function cursor(g, x, y) { g.save(); g.translate(x, y); g.fillStyle = "#fff"; g.strokeStyle = "#111"; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 70); g.lineTo(18, 54); g.lineTo(32, 84); g.lineTo(44, 78); g.lineTo(30, 50); g.lineTo(54, 50); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  const place = (name, [r0, c0]) => PIECES[name].cells.map(([r, c]) => [r0 + r, c0 + c, PIECES[name].col]);
  const SQ = [7, 7], LP = [0, 1], BAR = [3, 7], WRONG = [0, 1];

  const S = {
    "hook"(lt, s, t) { return { set: plain, state: { draw: (g) => { bg(g, t); header(g, t, "ONLY 1% CAN CLEAR THIS", "#ffe14a", 64); const p = back(clamp(lt / 0.35)); board(g, t, { pop: 0.6 + 0.4 * p }); tray(g); } } }; },
    "board"(lt, s, t) { const go = wordT("n01", /^go/i) - s.t0; return { set: plain, state: { draw: (g) => { bg(g, t); header(g, t); board(g, t); tray(g); if (lt < go) [["sq", 0.0], ["L", 0.45], ["bar", 0.9]].forEach(([n, d]) => { const k = clamp((lt - 0.2 - d) / 0.25); if (k > 0 && k < 1) { g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 6; rr(g, TRAYX[n] - 16, TRAYY[n] - 16, 140, 120 + (n === "bar" ? 160 : 0), 18); g.stroke(); } }); } } }; },
    "wrong"(lt, s, t) {
      const lead = s.lead;
      if (lt < lead) {   // ten seconds
        const left = Math.max(0, Math.ceil(10 - lt)), k = (lt % 1);
        return { set: plain, state: { draw: (g) => { bg(g, t); board(g, t); tray(g); g.font = "700 34px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillStyle = "rgba(255,255,255,.7)"; g.fillText("BLOCK BLAST", W / 2, 120);
          g.save(); g.translate(W / 2, 215); const sc = 1 + 0.25 * Math.pow(1 - k, 3); g.scale(sc, sc); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "400 120px 'Luckiest Guy', sans-serif"; g.lineWidth = 18; g.strokeStyle = "#0b0d1a"; const txt = lt > 10 ? "TIME!" : String(left);
          g.strokeText(txt, 0, 0); g.fillStyle = left <= 3 ? "#ff4a5a" : "#ffffff"; g.fillText(txt, 0, 0); g.restore();
          const bar = clamp(1 - lt / 10); g.fillStyle = "rgba(255,255,255,.15)"; rr(g, 240, 284, W - 480, 16, 8); g.fill(); g.fillStyle = bar < 0.3 ? "#ff4a5a" : "#5ee08a"; rr(g, 240, 284, (W - 480) * bar, 16, 8); g.fill(); } } };
      }
      // the wrong way: the bar down the left gap... then the L has nowhere to go
      const L0 = lt - lead, k1 = clamp((L0 - 0.4) / 0.7), placed = L0 > 1.1, tryL = clamp((L0 - 1.6) / 1.4), stuck = L0 > 3.2;
      return { set: plain, state: { draw: (g) => { bg(g, t); header(g, t, stuck ? "STUCK." : "CAN YOU CLEAR IT?"); board(g, t, { extra: placed ? place("bar", WRONG) : [], shake: stuck && L0 < 3.6 ? 1 : 0 }); tray(g, placed ? ["bar"] : [], { dim: stuck, red: L0 > 1.6 ? "L" : null });
        if (k1 > 0 && !placed) drag(g, "bar", k1, WRONG);
        if (tryL > 0 && !stuck) { const spots = [[1, 2], [3, 6], [5, 6], [6, 6]], i = Math.min(3, Math.floor(tryL * 4)), [r, c] = spots[i]; piece(g, "L", BX + c * CS, BY + r * CS, 1, 0.55, true); cursor(g, BX + c * CS + 50, BY + r * CS + 70); }
        if (stuck) { g.save(); g.translate(W / 2, BY + CS * 4); g.rotate(-0.12); const sc = 1 + 0.6 * Math.pow(clamp(1 - (L0 - 3.2) / 0.2), 2); g.scale(sc, sc); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "400 130px 'Luckiest Guy', sans-serif"; g.lineWidth = 18; g.strokeStyle = "#0b0d1a"; g.strokeText("NO MOVES", 0, 0); g.fillStyle = "#ff4a5a"; g.fillText("NO MOVES", 0, 0); g.restore(); }
      } } };
    },
    "trick"(lt, s, t) {   // the square in the corner, the L top-left, the bar down the right edge: three rows
      const tc = wordT("n03", /^corner/i) - s.t0, tL = wordT("n03", /^l\b/i) - s.t0, tB = wordT("n03", /^slides/i) - s.t0 - 0.5, clr = tB + 0.75, three = s.L("n04");
      const ks = clamp((lt - tc + 0.2) / 0.6), kl = clamp((lt - tL + 0.1) / 0.6), kb = clamp((lt - tB) / 0.7), cl = clamp((lt - clr) / 0.9);
      const extra = [...(ks >= 1 ? place("sq", SQ) : []), ...(kl >= 1 ? place("L", LP) : []), ...(kb >= 1 ? place("bar", BAR) : [])];
      const used = [ks >= 1 && "sq", kl >= 1 && "L", kb >= 1 && "bar"].filter(Boolean);
      const reset = clamp(lt / 0.4);
      return { set: plain, state: { draw: (g) => { bg(g, t); header(g, t, cl > 0 ? "CLEARED!" : "THE TRICK"); board(g, t, { extra, clearing: lt > clr ? { rows: [4, 5, 6], k: cl * 1.4 } : null, glow: cl > 0 ? 0.8 * (1 - clamp((lt - clr - 1.2) / 1)) : 0, pop: 0.92 + 0.08 * back(reset) }); tray(g, used);
        if (ks > 0 && ks < 1) drag(g, "sq", ks, SQ); if (kl > 0 && kl < 1) drag(g, "L", kl, LP); if (kb > 0 && kb < 1) drag(g, "bar", kb, BAR);
        for (const [n, tt] of [["sq", tc + 0.4], ["L", tL + 0.5], ["bar", tB + 0.7]]) { const q = clamp((lt - tt) / 0.3); if (q > 0 && q < 1) { const [r, c] = n === "sq" ? SQ : n === "L" ? LP : BAR; g.strokeStyle = `rgba(255,255,255,${1 - q})`; g.lineWidth = 8; rr(g, BX + c * CS - q * 20, BY + r * CS - q * 20, CS + q * 40, CS * (n === "bar" ? 4 : n === "L" ? 2 : 1) + q * 40, 18); g.stroke(); } }
        if (lt > clr) { for (let i = 0; i < 40; i++) { const a = i * 2.4, sp = (lt - clr) * (300 + (i % 7) * 60), x = BX + CS * 4 + Math.cos(a) * sp, y = BY + CS * 5.5 + Math.sin(a) * sp + (lt - clr) ** 2 * 400; if (lt - clr < 1.2) { g.fillStyle = PAL[i % PAL.length][0]; g.globalAlpha = 1 - (lt - clr) / 1.2; g.fillRect(x, y, 14, 14); g.globalAlpha = 1; } } }
      } , slams: lt > clr ? [{ text: "COMBO x3", t: s.t0 + clr + 0.1, color: "#ffe14a", y: 760, px: 150 }, ...(lt > three ? [{ text: "+300", t: s.t0 + three + 0.3, color: "#5ee08a", y: 920, px: 110 }] : [])] : [] } };
    },
    "cta"(lt, s, t) {
      if (lt > s.dur - 0.9) {}
      const L = s.L("n06"), pop = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop, show78: 0 });
      const k = ease(clamp(lt / s.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      cta.camera.position.set(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r); cta.camera.lookAt(0, lerp(2.0, 2.4, k), 0); cta.camera.fov = 42; cta.camera.updateProjectionMatrix();
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    },
  };
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n05"), b = line("n06"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["PUZZLES", "#4fa8ff"], ["RACING", "#ff3df0"], ["HEISTS", "#ffd23d"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/puzzles/i, /racing/i, /heists/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { cta };
  return route;
}
