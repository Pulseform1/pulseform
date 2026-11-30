// One Word: Maya is one word away from winning the spelling bee, and the word is ONOMATOPOEIA. Two weeks ago she
// couldn't spell Wednesday. Letter Drop: letters fall, catch them in order; miss one, start over; hear the pieces;
// break the word into chunks. On stage she closes her eyes and spells it, chunk by chunk. The judge pauses... nods.
// Champion; the trophy is taller than she is.
import * as THREE from "three";
import { createStage } from "../../sets/everyday.js";
import { createCta } from "../../sets/cta.js";
import { pose } from "../../jay.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const back = (k) => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920;
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LG = (px) => `400 ${px}px 'Luckiest Guy', sans-serif`;
function outlined(g, text, x, y, px, fill, stroke = "#1a1a2a", lw = px * 0.14) { g.font = LG(px); g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y); }
const WORD = "ONOMATOPOEIA", CHUNKS = [["ONO", "#ff8a3a"], ["MATO", "#4fa8ff"], ["POEIA", "#5ee08a"]];
const chunkCol = (i) => (i < 3 ? CHUNKS[0][1] : i < 7 ? CHUNKS[1][1] : CHUNKS[2][1]);
// a row of letter tiles: n shown (with pop), colored by chunk
function tiles(g, word, n, y, { size = 78, gapAfter = [], cols = null, pop = null } = {}) {
  const gaps = gapAfter.length * size * 0.35, w = word.length * size * 1.02 + gaps; let x = W / 2 - w / 2;
  for (let i = 0; i < word.length; i++) { if (i < n) { const k = pop != null && n < word.length && i === Math.floor(n) - 1 ? back(clamp(pop)) : 1; g.save(); g.translate(x + size / 2, y); g.scale(k, k); g.fillStyle = cols ? cols(i) : "#ffe14a"; rr(g, -size / 2, -size / 2, size, size, size * 0.18); g.fill(); g.strokeStyle = "#1a1a2a"; g.lineWidth = size * 0.07; g.stroke(); g.font = LG(size * 0.72); g.textAlign = "center"; g.fillStyle = "#1a1a2a"; g.fillText(word[i], 0, size * 0.26); g.restore(); }
    else { g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(x + size * 0.12, y + size * 0.4, size * 0.76, size * 0.08); }
    x += size * 1.02 + (gapAfter.includes(i) ? size * 0.35 : 0); }
}

export function makeShots(renderer, tl) {
  const S0 = createStage(), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const plain = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(40, W / H, 0.1, 10), bloom: { strength: 0, radius: 0, threshold: 1 } };
  const M = S0.maya, J = S0.judge; const jl = new THREE.PointLight(0xffe8d0, 0, 6, 1.5); jl.position.set(-3.0, 2.3, 0.9); S0.scene.add(jl);
  function maya(t, mode = "stand") {
    M.root.position.set(0, 0.9, -1.45); M.root.rotation.set(0, 0, 0); pose(M, "stand", t, { pitch: mode === "eyes" ? -0.25 : 0.02, yaw: mode === "judge" ? -0.5 : 0 });
    const j = M.J; for (const s of [-1, 1]) { j["shoulder" + s].rotation.set(-0.15, 0, 0.12 * s); j["elbow" + s].rotation.x = -0.4; }
    if (mode === "cheer") { M.root.position.y = 0.9 + Math.abs(Math.sin(t * 7)) * 0.25; for (const s of [-1, 1]) { j["shoulder" + s].rotation.set(-2.9, 0, 0.35 * s); j["elbow" + s].rotation.x = -0.2; } }
    if (mode === "trophy") { for (const s of [-1, 1]) { j["shoulder" + s].rotation.set(-2.7, 0, 0.12 * s); j["elbow" + s].rotation.x = -0.5; } }
  }
  function judge(t, nod = 0) { J.root.position.set(-3.75, 0, 2.95); J.root.rotation.set(0, Math.PI + 0.35, 0); pose(J, "sit", t, { lean: 0.1 }); J.J.head.rotation.x = 0.25 * nod; }
  const sideCam = (k, t) => { aim(S0.camera, V(lerp(1.4, 1.0, k), lerp(1.95, 1.9, k), lerp(1.8, 0.9, k)), V(0, 1.95, -1.45), 44); hand(S0.camera, 0.004, t); };
  const wide = (k, t) => { aim(S0.camera, V(lerp(1.5, 0.8, k), lerp(2.6, 2.3, k), lerp(9.5, 7.5, k)), V(0, 1.7, -1.5), 42); hand(S0.camera, 0.006, t); };

  // ---- Letter Drop, 2D
  function drop(g, t, st) {
    const sk = g.createLinearGradient(0, 0, 0, H); sk.addColorStop(0, "#4a2aa8"); sk.addColorStop(1, "#c84aa8"); g.fillStyle = sk; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + (i % 3) * 0.1})`; g.beginPath(); g.arc((i * 211) % W, (i * 137 + t * 20) % 1200, 3, 0, 7); g.fill(); }
    g.fillStyle = "rgba(15,10,40,.8)"; rr(g, 40, 140, W - 80, 140, 34); g.fill(); g.font = LG(76); g.textAlign = "left"; g.fillStyle = "#fff"; g.fillText("LETTER DROP", 80, 238); g.textAlign = "right"; g.fillStyle = "#ffe14a"; g.fillText(st.score ?? "", W - 80, 238);
    // falling tiles
    (st.falling || []).forEach(([ch, x, y, col]) => { g.save(); g.translate(x, y); g.fillStyle = col || "#ffe14a"; const w = Math.max(90, ch.length * 58 + 30); rr(g, -w / 2, -45, w, 90, 18); g.fill(); g.strokeStyle = "#1a1a2a"; g.lineWidth = 6; g.stroke(); g.font = LG(64); g.textAlign = "center"; g.fillStyle = "#1a1a2a"; g.fillText(ch, 0, 22); g.restore(); });
    // the catcher (a basket) and the ground
    g.fillStyle = "#2a1a5a"; g.fillRect(0, 1260, W, H - 1260); const bx = st.bx ?? W / 2; g.fillStyle = "#ffb23d"; rr(g, bx - 110, 1170, 220, 80, 20); g.fill(); g.strokeStyle = "#1a1a2a"; g.lineWidth = 7; g.stroke(); g.fillStyle = "#1a1a2a"; g.fillRect(bx - 90, 1185, 180, 10);
    // the word being built
    if (st.word) tiles(g, st.word, st.n, 1110, { size: Math.min(86, 900 / st.word.length), cols: st.cols, pop: st.pop, gapAfter: st.gapAfter || [] });
    if (st.banner) { g.save(); g.translate(W / 2, 560); const k = back(clamp(st.banner.k)); g.scale(k, k); g.fillStyle = "rgba(15,10,40,.88)"; rr(g, -400, -85, 800, 150, 44); g.fill(); g.font = LG(70); g.textAlign = "center"; g.fillStyle = st.banner.c || "#fff"; g.fillText(st.banner.text, 0, 18); g.restore(); }
    if (st.red) { g.fillStyle = `rgba(255,40,60,${st.red})`; g.fillRect(0, 0, W, H); }
  }

  const S = {
    "hook"(lt, s, t) {   // the stage, the spotlight; one word away; ONOMATOPOEIA
      S0.update(t, { house: 0.5 }); jl.intensity = 0; maya(t); judge(t);
      const k = ease(clamp(lt / s.dur)); aim(S0.camera, V(lerp(0.6, 0.3, k), lerp(2.0, 1.95, k), lerp(4.5, 2.2, k)), V(0, 1.75, -1.45), 44); hand(S0.camera, 0.004, t);
      const to = wordT("h01", /^onomatopoeia/i) - s.t0, t1 = wordT("h01", /^one$/i);
      return { set: S0, fx: { vignette: 0.6 }, state: { slams: [{ text: "1 WORD AWAY", t: t1, until: s.t0 + to - 0.15, color: "#ffe14a", y: 520, px: 120 }], draw: (g) => { if (lt > to - 0.1) { const kk = clamp((lt - to + 0.1) / 0.5); g.save(); g.globalAlpha = kk; tiles(g, WORD, 12, 520, { size: 80 }); g.restore(); } } } };
    },
    "before"(lt, s, t) {   // two weeks ago: Wednesday, wrong three times
      const tw = wordT("n01", /^wednesday/i) - s.t0;
      return { set: plain, state: { draw: (g) => { g.fillStyle = "#f6f2e6"; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(80,120,200,.35)"; g.lineWidth = 3; for (let y = 300; y < H; y += 90) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.strokeStyle = "rgba(220,60,60,.5)"; g.beginPath(); g.moveTo(150, 0); g.lineTo(150, H); g.stroke();
        g.font = "700 64px 'Chakra Petch', sans-serif"; g.textAlign = "left"; g.fillStyle = "#4a4a5a"; g.fillText("2 WEEKS AGO", 190, 240);
        const tries = ["Wensday", "Wendsday", "Wednsday"]; tries.forEach((w, i) => { const t0 = tw - 0.4 + i * 0.45; if (lt < t0) return; const y = 500 + i * 240; g.font = "400 110px 'Comic Sans MS', 'Segoe Print', cursive"; g.fillStyle = "#2a3a8a"; g.fillText(w, 200, y); const k = clamp((lt - t0 - 0.2) / 0.2); if (k > 0) { g.strokeStyle = "#e83a3a"; g.lineWidth = 14; g.lineCap = "round"; g.beginPath(); g.moveTo(190, y - 30); g.lineTo(lerp(190, 760, k), y - 30); g.stroke(); outlined(g, "✗", 870, y, 120 * k, "#e83a3a", "#e83a3a", 0); } });
      } } };
    },
    "game"(lt, s, t) {   // Letter Drop: catch in order; miss one, start over; hear the pieces; chunks
      const T3 = s.L("n03"), T4 = s.L("n04"), tm = wordT("n03", /^miss/i) - s.t0, th = wordT("n03", /^hearing/i) - s.t0, tc = wordT("n04", /^chunks/i) - s.t0;
      const st = { score: "" }, fall = (ch, i, t0, x, col) => { const y = 340 + (lt - t0) * 900; return y < 1150 && lt > t0 ? [ch, x, y, col] : null; };
      if (lt < tm) {   // catching C-A-T... then a longer word
        const word = "PLANET", per = 0.75, n = Math.min(word.length, Math.max(0, Math.floor((lt - 0.4) / per))); st.word = word; st.n = n; st.pop = ((lt - 0.4) % per) / 0.2; st.score = `${n * 10}`;
        st.falling = [fall(word[n] || "", n, 0.4 + n * per - 0.9, 300 + ((n * 290) % 520))].filter(Boolean); st.bx = st.falling[0] ? lerp(W / 2, st.falling[0][1], clamp(((lt - 0.4) % per) / 0.5)) : W / 2;
        st.falling.push(...["Q", "Z", "K"].map((c, i) => fall(c, 0, 0.2 + i * 0.6 + Math.floor(lt / 1.8) * 1.8, 150 + i * 330)).filter(Boolean));
      } else if (lt < th) {   // miss one -> START OVER
        st.word = "PLANET"; st.n = lt < tm + 0.4 ? 4 : 0; st.red = lt > tm + 0.4 ? clamp(1 - (lt - tm - 0.4) / 0.6) * 0.35 : 0; st.banner = { text: "MISSED! START OVER", k: (lt - tm - 0.4) / 0.3, c: "#ff6a7a" }; st.falling = [fall("N", 0, tm - 0.6, 900)].filter(Boolean); st.bx = 300;
      } else if (lt < T4) {   // hearing the pieces: the word splits into chunks
        st.word = WORD; st.n = 12; st.cols = (i) => (lt > th + 0.3 ? chunkCol(i) : "#ffe14a"); st.gapAfter = lt > th + 0.3 ? [2, 6] : []; st.banner = { text: "HEAR THE PIECES", k: (lt - th - 0.2) / 0.3, c: "#9ae0ff" };
      } else {   // chunks fall; catch them one at a time
        const L = lt - Math.max(T4, tc - 0.6), per = 0.9, n = Math.min(3, Math.max(0, Math.floor(L / per))); st.word = WORD; st.cols = chunkCol; st.gapAfter = [2, 6];
        st.n = [0, 3, 7, 12][n]; st.pop = (L % per) / 0.2; if (n < 3) { const [ch, col] = CHUNKS[n], x = [300, 760, 480][n]; st.falling = [[ch, x, 340 + (L % per) * 900, col]]; st.bx = lerp(W / 2, x, clamp((L % per) / 0.6)); }
        st.banner = { text: "ONE CHUNK AT A TIME", k: (lt - T4 - 0.1) / 0.3, c: "#5ee08a" }; st.score = n >= 3 ? "PERFECT" : "";
      }
      return { set: plain, state: { draw: (g) => drop(g, t, st) } };
    },
    "spell"(lt, s, t) {   // back on stage: she closes her eyes
      S0.update(t, { house: 0.4 }); jl.intensity = 0; maya(t, wordT("n05", /^closed/i) - s.t0 < lt ? "eyes" : "stand"); judge(t);
      const k = ease(clamp(lt / s.dur)); sideCam(k, t);
      return { set: S0, fx: { vignette: 0.6 }, state: { draw: (g) => { const tc = wordT("n05", /^chunk/i) - s.t0; if (lt > tc) { g.save(); g.globalAlpha = clamp((lt - tc) / 0.4); CHUNKS.forEach(([c, col], i) => outlined(g, c, W / 2 + (i - 1) * 300, 540, 92, col)); g.restore(); } } } };
    },
    "win"(lt, s, t) {   // spelling it (letter by letter, in chunks); the judge pauses, nods; CHAMPION; the trophy
      S0.update(t, { house: lt > s.L("n07") ? 1 : 0.4 }); jl.intensity = lt > s.L("n06") && lt < s.L("n07") ? 5 : 0; const L6 = s.L("n06"), L7 = s.L("n07"), tn = wordT("n06", /^nodded/i) - s.t0, per = (L6 - 0.6) / 12;
      const n = clamp((lt - 0.2) / per, 0, 12), champ = lt > L7;
      maya(t, champ ? (lt > L7 + 1.6 ? "trophy" : "cheer") : lt < L6 ? "eyes" : "judge"); judge(t, lt > tn ? Math.sin(clamp((lt - tn) / 0.6) * Math.PI * 2) * 0.8 + 0.2 : 0);
      S0.trophy.visible = lt > L7 + 1.6; if (S0.trophy.visible) { M.root.updateMatrixWorld(true); const p = M.J.hand1.getWorldPosition(V(0, 0, 0)).lerp(M.J["hand-1"].getWorldPosition(V(0, 0, 0)), 0.5); S0.trophy.position.copy(p).add(V(0, 0.02, 0.05)); S0.trophy.scale.setScalar(1.7); }
      if (lt < L6) { const k = ease(clamp(lt / L6)); aim(S0.camera, V(lerp(0.5, 0.3, k), lerp(1.85, 1.85, k), lerp(3.4, 2.4, k)), V(0, 1.75, -1.45), 40); }
      else if (!champ) { const k = ease(clamp((lt - L6) / (L7 - L6))); aim(S0.camera, V(lerp(-2.2, -2.4, k), lerp(1.75, 1.7, k), lerp(-0.4, 0.0, k)), V(-3.75, 1.4, 2.95), lerp(36, 32, k)); }
      else { const k = ease(clamp((lt - L7) / (s.dur - L7))); wide(k, t); }
      hand(S0.camera, 0.003, t);
      return { set: S0, fx: { vignette: 0.55, flash: champ ? clamp(1 - (lt - L7) / 0.3) * 0.2 : 0 }, state: {
        draw: (g) => { if (lt < L6 + 0.4) { g.save(); g.globalAlpha = clamp((L6 + 0.4 - lt) / 0.3); tiles(g, WORD, n, 520, { size: 80, cols: chunkCol, gapAfter: [2, 6], pop: (n % 1) * 4 }); g.restore(); }
          if (champ) { for (let i = 0; i < 120; i++) { const x = (i * 97 + Math.sin(i) * 300) % W, y = ((lt - L7) * (300 + (i % 7) * 60) + i * 37) % H; g.fillStyle = ["#ffe14a", "#ff5a8a", "#4fa8ff", "#5ee08a"][i % 4]; g.save(); g.translate(x, y); g.rotate(i + lt * 4); g.fillRect(-9, -5, 18, 10); g.restore(); } } },
        slams: [{ text: "...", t: s.t0 + L6, until: s.t0 + tn, color: "#ffffff", y: 520, px: 160 }, { text: "CHAMPION", t: s.t0 + L7, until: s.t0 + s.L("e01") - 0.2, color: "#ffe14a", y: 520, px: 160 }] } };
    },
    "cta"(lt, s, t) {
      const L = s.L("n09"), pop = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop, show78: 0 });
      const k = ease(clamp(lt / s.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    },
  };
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n08"), b = line("n09"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["WORDS", "#ffe14a"], ["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/words/i, /racing/i, /puzzles/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { S0, cta };
  return route;
}
