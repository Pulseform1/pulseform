// Four Minutes: Jay has four minutes to type a 500-word essay, and he types with two fingers. Rewind: twelve words a
// minute. Key Rush: words fly at your ship, type them to blast them (eyes on the screen, never stop moving); thirty,
// sixty, a hundred. Back to four minutes: he cracks his knuckles. 500 words in 2:40. His teacher thought he cheated,
// so he did it again in front of the whole class.
import * as THREE from "three";
import { createBedroom } from "../../sets/bedroom.js";
import { createClassroom, makeCrowd } from "../../sets/everyday.js";
import { createCta } from "../../sets/cta.js";
import { makeJay, pose } from "../../jay.js";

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
const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

export function makeShots(renderer, tl) {
  const bed = createBedroom({ lamp: true }), C = createClassroom(), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const plain = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(40, W / H, 0.1, 10), bloom: { strength: 0, radius: 0, threshold: 1 } };
  bed.phone.visible = false;
  // the essay on his monitor (and on the class laptop): k = words / 500, the timer
  const docC = document.createElement("canvas"); docC.width = 1024; docC.height = 640; const docT = new THREE.CanvasTexture(docC); docT.colorSpace = THREE.SRGBColorSpace;
  function doc(words, secs, { urgent = false } = {}) {
    const g = docC.getContext("2d"), w = 1024, h = 640; g.fillStyle = "#e8eaf0"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a6ad8"; g.fillRect(0, 0, w, 56); g.fillStyle = "#fff"; g.font = "700 30px sans-serif"; g.textAlign = "left"; g.fillText("Essay.doc", 24, 38);
    g.textAlign = "right"; g.fillStyle = urgent && Math.floor(secs * 2) % 2 ? "#ffe14a" : "#fff"; g.font = "700 34px sans-serif"; g.fillText(`⏱ ${mmss(secs)}`, w - 24, 40);
    g.fillStyle = "#fff"; g.fillRect(120, 80, w - 240, h - 140); g.fillStyle = "#1a1a2a"; g.font = "700 30px serif"; g.textAlign = "left"; g.fillText("My Summer", 160, 130);
    const n = Math.round(words), rows = Math.min(16, Math.ceil(n / 33)); for (let r = 0; r < rows; r++) { const full = r < rows - 1 || n % 33 === 0, len = full ? 1 : (n % 33) / 33; g.fillStyle = "#6a6a7a"; for (let x = 0; x < 700 * len; x += 52) g.fillRect(160 + x, 160 + r * 26, 40 + ((x * 7) % 14), 10); }
    g.fillStyle = n >= 500 ? "#2a9a4a" : "#1a1a2a"; g.font = "700 30px sans-serif"; g.textAlign = "left"; g.fillText(`Words: ${n} / 500`, 24, h - 22); docT.needsUpdate = true;
  }
  function jayDesk(t, mode = "two") {
    const J = bed.jay; J.root.position.set(0, 0, -0.45); J.root.rotation.set(0, Math.PI, 0); pose(J, "sit", t, { lean: 0.3, pitch: 0.1 });
    const j = J.J;
    if (mode === "two") { const pk = Math.max(0, Math.sin(t * 3.2)); j.elbow1.rotation.x = -0.75 - pk * 0.25; j["elbow-1"].rotation.x = -0.75 - Math.max(0, Math.sin(t * 3.2 + 2)) * 0.25; j.head.rotation.x = 0.35; }
    if (mode === "fast") for (const s of [-1, 1]) { j["elbow" + s].rotation.x = -0.75 - Math.abs(Math.sin(t * 30 + s)) * 0.08; j["shoulder" + s].rotation.y = Math.sin(t * 23 + s * 2) * 0.05; }
    if (mode === "crack") { const k = Math.sin(t * 4) * 0.5 + 0.5; for (const s of [-1, 1]) { j["shoulder" + s].rotation.set(-1.55, 0, -0.25 * s); j["elbow" + s].rotation.x = -0.1 - k * 0.2; } J.root.position.y = 0; }
  }
  const room = (t, extra = {}) => bed.update(t, { screenTex: docT, lampOn: 0.7, led: 1, room: 0.55, ...extra });
  // the class: a laptop on the front desk, Jay at it, kids crowding in, the teacher
  const laptop = new THREE.Group(); laptop.position.set(0, 0.78, -2.0); C.scene.add(laptop);
  { const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.3), new THREE.MeshStandardMaterial({ color: 0x8a8a94, metalness: 0.7, roughness: 0.3 })); laptop.add(base); const lid = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.01), base.material); lid.position.set(0, 0.14, -0.15); lid.rotation.x = -0.2; laptop.add(lid);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.24), new THREE.MeshBasicMaterial({ map: docT })); scr.position.set(0, 0.14, -0.143); scr.rotation.x = -0.2; laptop.add(scr); laptop.rotation.y = Math.PI; }
  const teacher = makeJay({ variant: "gramps" }); C.scene.add(teacher.root);
  const crowd = makeCrowd(5); crowd.forEach((c, i) => { const a = -2.4 + i * 0.55; c.g.position.set(Math.sin(a) * 1.35, 0, -2.3 - Math.cos(a) * 0.9); c.g.rotation.y = Math.atan2(-c.g.position.x, -2.2 - c.g.position.z); c.g.scale.setScalar(0.85); C.scene.add(c.g); });
  function classScene(t, lt, s) {
    C.update(t); C.maya.root.visible = true; const J = C.jay; J.root.position.set(0, 0, -2.55); J.root.rotation.set(0, 0, 0); pose(J, "sit", t, { lean: 0.3 }); for (const sd of [-1, 1]) J.J["elbow" + sd].rotation.x = -0.75 - Math.abs(Math.sin(t * 30 + sd)) * 0.08;
    const M = C.maya; M.root.position.set(-0.85, 0, -1.55); M.root.rotation.set(0, 2.6, 0); pose(M, "stand", t, { pitch: 0.35 });
    teacher.root.position.set(1.25, 0, -1.25); teacher.root.rotation.set(0, -2.3, 0); pose(teacher, "stand", t, { pitch: 0.3 });
    const tj = teacher.J, again = lt > wordT("n07", /^again/i) - s.t0; for (const sd of [-1, 1]) { tj["shoulder" + sd].rotation.set(again ? -2.4 : -1.1, 0, again ? 0.5 * sd : -0.5 * sd); tj["elbow" + sd].rotation.x = again ? -1.8 : -1.9; }
  }

  // ---- Key Rush, 2D
  function keyRush(g, t, st) {
    g.fillStyle = "#07081a"; g.fillRect(0, 0, W, H); for (let i = 0; i < 160; i++) { const y = (i * 131 + t * (60 + (i % 5) * 50)) % H; g.fillStyle = `rgba(255,255,255,${0.2 + (i % 4) * 0.2})`; g.fillRect((i * 263) % W, y, 3, 3 + (i % 3) * 3); }
    g.fillStyle = "rgba(20,30,70,.85)"; rr(g, 40, 140, W - 80, 140, 34); g.fill(); g.font = LG(76); g.textAlign = "left"; g.fillStyle = "#6ae0ff"; g.fillText("KEY RUSH", 80, 238); g.textAlign = "right"; g.fillStyle = "#ffe14a"; g.fillText(`${Math.round(st.wpm)} WPM`, W - 80, 238);
    // the ship
    const sx = st.sx ?? W / 2, sy = 1150; g.fillStyle = "#6ae0ff"; g.beginPath(); g.moveTo(sx, sy - 70); g.lineTo(sx + 55, sy + 40); g.lineTo(sx, sy + 15); g.lineTo(sx - 55, sy + 40); g.closePath(); g.fill(); g.fillStyle = "#ff8a3a"; g.beginPath(); g.moveTo(sx - 18, sy + 28); g.lineTo(sx, sy + 70 + Math.sin(t * 40) * 10); g.lineTo(sx + 18, sy + 28); g.fill();
    // the words: [text, typed chars, x, y, boom]
    (st.words || []).forEach(([w, n, x, y, boom]) => { if (boom > 0) { for (let i = 0; i < 14; i++) { const a = i / 14 * 7, r = boom * 140; g.fillStyle = `rgba(255,${180 + i * 5},60,${1 - boom})`; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 10 * (1 - boom) + 2, 0, 7); g.fill(); } return; }
      g.font = "700 64px 'Chakra Petch', monospace"; g.textAlign = "center"; const tw = g.measureText(w).width; g.fillStyle = "rgba(30,40,90,.8)"; rr(g, x - tw / 2 - 24, y - 56, tw + 48, 84, 20); g.fill(); g.strokeStyle = n > 0 ? "#ffe14a" : "rgba(106,224,255,.6)"; g.lineWidth = 4; g.stroke();
      g.textAlign = "left"; g.fillStyle = "#ffe14a"; g.fillText(w.slice(0, n), x - tw / 2, y); g.fillStyle = "#fff"; g.fillText(w.slice(n), x - tw / 2 + g.measureText(w.slice(0, n)).width, y);
      if (n > 0) { g.strokeStyle = "rgba(255,225,74,.8)"; g.lineWidth = 6; g.beginPath(); g.moveTo(sx, sy - 70); g.lineTo(x, y + 30); g.stroke(); } });
    if (st.rule) { g.save(); g.translate(W / 2, 1600); const k = back(clamp(st.rule.k)); g.scale(k, k); g.fillStyle = "rgba(20,30,70,.9)"; rr(g, -420, -80, 840, 140, 40); g.fill(); g.font = LG(62); g.textAlign = "center"; g.fillStyle = st.rule.c || "#fff"; g.fillText(st.rule.text, 0, 18); g.restore(); }
  }
  const POOL = ["blast", "orbit", "laser", "comet", "rocket", "galaxy", "nova", "warp", "shield", "planet", "meteor", "quasar", "pulse", "photon", "zenith", "vortex"];
  function wave(lt, speed) {   // words fall, the current one gets typed letter by letter, then explodes
    const per = 6 / speed, i0 = Math.floor(lt / per), out = [];
    for (let k = -1; k < 3; k++) { const i = i0 + k; if (i < 0) continue; const w = POOL[i % POOL.length], age = lt - i * per + 2 * per, x = 220 + ((i * 337) % 640), y = 330 + age / (4 * per) * 600;
      if (k < 0) { const boom = (lt - (i + 1) * per) / 0.35; if (boom < 1) out.push([w, w.length, x, y, Math.max(0.01, boom)]); continue; }
      const n = k === 0 ? Math.min(w.length, Math.floor(((lt - i * per) / per) * (w.length + 1))) : 0; out.push([w, n, x, y, 0]); }
    return out;
  }

  const S = {
    "hook"(lt, s, t) {   // the essay, the clock, two fingers
      const secs = 240 - lt; doc(3 + lt * 0.4, secs, { urgent: true }); room(t); jayDesk(t, "two");
      const k = ease(clamp(lt / s.dur)); aim(bed.camera, V(lerp(1.55, 1.4, k), lerp(1.5, 1.45, k), lerp(-1.7, -1.6, k)), V(0, 1.2, -0.6), lerp(50, 42, k)); hand(bed.camera, 0.004, t);
      const t5 = wordT("h01", /^five/i), t2 = wordT("h01", /^two$/i);
      return { set: bed, fx: { vignette: 0.55 }, state: { draw: (g) => { g.save(); g.fillStyle = "rgba(10,5,10,.7)"; rr(g, W / 2 - 230, 250, 460, 170, 36); g.fill(); g.font = "700 130px 'Chakra Petch', monospace"; g.textAlign = "center"; g.fillStyle = Math.floor(lt * 2) % 2 ? "#ff3a4a" : "#ffffff"; g.fillText(mmss(secs), W / 2, 380); g.restore(); },
        slams: [{ text: "500 WORDS", t: t5, until: t2 - 0.1, color: "#ffe14a", y: 560, px: 120 }, { text: "TWO FINGERS", t: t2, color: "#ff8a3a", y: 560, px: 120 }] } };
    },
    "rewind"(lt, s, t) {   // rewind; 12 words a minute: a keyboard, a slow hop from key to key
      if (lt < s.lead) { doc(5, 238); room(t); jayDesk(t, "two"); aim(bed.camera, V(0.5, 1.5, -0.2), V(0, 1.15, -1.75), 46); return { set: bed, fx: { vignette: 0.55, rewind: 1, rewindText: "REWIND" } }; }
      const L = lt - s.lead, t12 = wordT("n01", /^twelve|^12/i) - s.t0;
      return { set: plain, state: { draw: (g) => { g.fillStyle = "#1a1c28"; g.fillRect(0, 0, W, H); const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"], key = 92, hop = "TYPING"[Math.floor(L / 0.9) % 6];
        rows.forEach((r, ri) => [...r].forEach((ch, ci) => { const x = 70 + ri * 46 + ci * 96, y = 800 + ri * 104, on = ch === hop; g.fillStyle = on ? "#ffe14a" : "#3a3e52"; rr(g, x, y, key, key, 14); g.fill(); g.fillStyle = on ? "#1a1a2a" : "#c8cce0"; g.font = "700 46px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillText(ch, x + key / 2, y + 62); if (on) { g.fillStyle = "#f2bd96"; g.beginPath(); g.ellipse(x + key / 2, y - 40 + Math.abs(Math.sin(L * 3.5)) * 30, 26, 60, 0, 0, 7); g.fill(); } }));
        g.font = "700 60px 'Chakra Petch', sans-serif"; g.fillStyle = "#8a8ea8"; g.fillText("2 MONTHS AGO", W / 2, 400); if (lt > t12) outlined(g, "12 WPM", W / 2, 600, 170, "#ff6a7a"); } } };
    },
    "game"(lt, s, t) {   // Key Rush: words fly at your ship; rules; 30, 60, 100
      const T3 = s.L("n03"), T4 = s.L("n04"), r2 = wordT("n03", /^two$/i) - s.t0, t30 = wordT("n04", /^thirty|^30/i) - s.t0, t60 = wordT("n04", /^sixty|^60/i) - s.t0, t100 = wordT("n04", /^hundred|^100/i) - s.t0;
      const wpm = lt < T4 ? 18 + lt * 1.5 : lt < t30 ? 25 : lt < t60 ? 30 : lt < t100 ? 60 : 100, speed = lt < T4 ? 1.6 : lt < t60 ? 2 : lt < t100 ? 3.2 : 5;
      const st = { wpm: lt < t30 ? wpm : lerp(lt < t60 ? 30 : lt < t100 ? 60 : 100, wpm, 0), words: wave(lt, speed) }; st.sx = W / 2 + Math.sin(t * 2) * 120;
      if (lt > T3 && lt < T4) st.rule = lt < r2 ? { text: "RULE 1: EYES ON THE SCREEN", k: (lt - T3 - 0.1) / 0.3 } : { text: "RULE 2: NEVER STOP MOVING", k: (lt - r2) / 0.3, c: "#ffe14a" };
      return { set: plain, state: { draw: (g) => keyRush(g, t, st), slams: [{ text: "30", t: s.t0 + t30, until: s.t0 + t60, color: "#ffffff", y: 760, px: 200 }, { text: "60", t: s.t0 + t60, until: s.t0 + t100, color: "#ffe14a", y: 760, px: 220 }, { text: "100", t: s.t0 + t100, color: "#5ee08a", y: 760, px: 260 }] } };
    },
    "back"(lt, s, t) {   // four minutes left; he cracks his knuckles
      doc(5, 240); room(t); const tc = wordT("n05", /^cracked/i) - s.t0; jayDesk(t, lt > tc - 0.2 ? "crack" : "two");
      const k = ease(clamp(lt / s.dur)); aim(bed.camera, V(lerp(1.6, 1.45, k), lerp(1.5, 1.45, k), lerp(-1.65, -1.55, k)), V(0, 1.1, -0.55), 50); hand(bed.camera, 0.004, t);
      return { set: bed, fx: { vignette: 0.55 }, state: { slams: [{ text: "4:00", t: s.t0 + s.lead, until: s.t0 + tc, color: "#ff3a4a", y: 520, px: 200 }] } };
    },
    "type"(lt, s, t) {   // 500 words in 2:40: the counter races, the clock runs
      const T = s.L("n06"), k = clamp(lt / T), words = 500 * Math.pow(k, 0.9), secs = 240 - 160 * k; doc(words, secs); room(t); jayDesk(t, lt < T ? "fast" : "stand");
      if (lt >= T) { pose(bed.jay, "sit", t, { lean: 0 }); for (const sd of [-1, 1]) { bed.jay.J["shoulder" + sd].rotation.set(-2.8, 0, 0.3 * sd); bed.jay.J["elbow" + sd].rotation.x = -0.2; } }
      if (lt < T * 0.5) return { set: plain, state: { draw: (g) => { g.fillStyle = "#1a1c28"; g.fillRect(0, 0, W, H); const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"], key = 92; rows.forEach((r, ri) => [...r].forEach((ch, ci) => { const x = 70 + ri * 46 + ci * 96, y = 760 + ri * 104, on = Math.sin(t * 37 + ci * 5.1 + ri * 7.7) > 0.55; g.fillStyle = on ? "#ffe14a" : "#3a3e52"; rr(g, x, y + (on ? 6 : 0), key, key, 14); g.fill(); g.fillStyle = on ? "#1a1a2a" : "#c8cce0"; g.font = "700 46px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillText(ch, x + key / 2, y + 62 + (on ? 6 : 0)); }));
        g.save(); g.fillStyle = "rgba(10,10,20,.72)"; rr(g, W / 2 - 300, 230, 600, 250, 40); g.fill(); g.font = "700 120px 'Chakra Petch', monospace"; g.textAlign = "center"; g.fillStyle = "#ffffff"; g.fillText(`${Math.round(words)}`, W / 2, 360); g.font = "700 60px 'Chakra Petch', monospace"; g.fillStyle = "#ff8a8a"; g.fillText(`⏱ ${mmss(secs)}`, W / 2, 445); g.restore(); } } };
      else aim(bed.camera, V(lerp(0.45, 0.35, k), 1.35, lerp(-0.55, -0.75, k)), V(0, 1.2, -1.76), 42);
      hand(bed.camera, lt < T ? 0.008 : 0.004, t);
      const t2 = wordT("n06", /^two$/i) - s.t0;
      return { set: bed, fx: { vignette: 0.5, flash: lt > T ? clamp(1 - (lt - T) / 0.3) * 0.15 : 0 }, state: { draw: (g) => { g.save(); g.fillStyle = "rgba(10,10,20,.72)"; rr(g, W / 2 - 300, 230, 600, 250, 40); g.fill(); g.font = "700 120px 'Chakra Petch', monospace"; g.textAlign = "center"; g.fillStyle = words >= 499.5 ? "#5ee08a" : "#ffffff"; g.fillText(`${Math.round(words)}`, W / 2, 360); g.font = "700 60px 'Chakra Petch', monospace"; g.fillStyle = "#ff8a8a"; g.fillText(`⏱ ${mmss(secs)}`, W / 2, 445); g.restore(); },
        slams: [{ text: "2:40", t: s.t0 + t2, color: "#5ee08a", y: 640, px: 180 }] } };
    },
    "class"(lt, s, t) {   // the teacher doubts; he does it again, live; the class crowds in
      classScene(t, lt, s); const tag = wordT("n07", /^again/i) - s.t0, cheat = wordT("n07", /^cheated/i) - s.t0;
      const k2 = clamp((lt - tag) / 3); doc(lt < tag ? 0 : 500 * clamp(k2), lt < tag ? 240 : 240 - 160 * clamp(k2));
      const k = ease(clamp(lt / s.dur)); aim(C.camera, V(lerp(0.5, 0.35, k), lerp(2.0, 1.9, k), lerp(1.9, 1.2, k)), V(0, 1.0, -2.2), 50); hand(C.camera, 0.004, t);
      return { set: C, fx: { vignette: 0.4 }, state: { slams: [{ text: "CHEATED?", t: s.t0 + cheat, until: s.t0 + tag - 0.1, color: "#ff6a7a", y: 520, px: 140 }, { text: "AGAIN. LIVE.", t: s.t0 + tag, until: s.t0 + s.L("e01") - 0.2, color: "#ffe14a", y: 520, px: 130 }] } };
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
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["TYPING", "#6ae0ff"], ["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/typing/i, /racing/i, /puzzles/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { bed, C, cta };
  return route;
}
