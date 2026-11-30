// Lemonade: "Jay's little cousin made $437 selling lemonade. In one day." The jar stuffed with cash, a counter rolling
// up. Lily, nine, learned it from Lemonade Empire (one stand, one rule: watch the weather; hot day, raise the price; long
// line, buy more ice; rainy day, sell hot cocoa). The hottest day of the summer: her stand by the soccer field. The game
// ends: two hundred thirsty people line up. By sunset, $437, and Jay can't believe it.
import * as THREE from "three";
import { createPark, makeStand, makeCrowd } from "../../sets/everyday.js";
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

export function makeShots(renderer, tl) {
  const P = createPark(), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const plain = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(40, W / H, 0.1, 10), bloom: { strength: 0, radius: 0, threshold: 1 } };
  // the stand faces the field (-z); Lily behind it; Jay beside it
  const stand = makeStand(); stand.group.rotation.y = Math.PI; P.scene.add(stand.group);
  const lily = makeJay({ variant: "maya" }); lily.root.scale.setScalar(0.78); P.scene.add(lily.root);
  const yellow = new THREE.MeshPhysicalMaterial({ color: 0xffc82a, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0xffe8a0), sheenRoughness: 0.6 });
  lily.root.traverse((o) => { if (o.isMesh && o.material?.color?.getHex() === 0x7a4dff) o.material = yellow; });
  const jay = makeJay(); P.scene.add(jay.root);
  const crowd = makeCrowd(34); crowd.forEach((c) => P.scene.add(c.g));
  // where each person plays (on the field) and where they stand in the line (snaking back toward the field)
  const fieldAt = (c, t) => { const i = c.seed / 1.7; return V(Math.sin(t * 0.4 + i * 2.1) * 14 * ((i % 3) / 3 + 0.4), 0, -15 + Math.cos(t * 0.33 + i * 1.3) * 9); };
  const slot = (i) => { const r = Math.min(i, 33); return V(Math.sin(r * 0.5) * 0.5 + (r > 14 ? (r - 14) * 0.4 : 0), 0, -1.05 - Math.min(r, 14) * 0.72 - (r > 14 ? (r - 14) * 0.25 : 0)); };
  function lilyAt(t, { wave = 0, pour = 0 } = {}) {
    lily.root.position.set(0, 0, 0.62); lily.root.rotation.set(0, Math.PI, 0); pose(lily, "stand", t, { pitch: 0.1 });
    const j = lily.J; if (wave) { j.shoulder1.rotation.set(-2.7, 0, 0.25); j.elbow1.rotation.x = -0.5 + Math.sin(t * 9) * 0.35 * wave; }
    if (pour) { j["shoulder-1"].rotation.set(-1.2, 0, -0.2); j["elbow-1"].rotation.x = -0.8 + Math.sin(t * 3) * 0.1; }
  }
  function jayAt(t, mode = "hide") {
    jay.root.visible = mode !== "hide"; if (!jay.root.visible) return;
    jay.root.position.set(1.15, 0, -0.25); jay.root.rotation.set(0, -2.5, 0); pose(jay, "stand", t, { yaw: 0.3, pitch: 0.25 });
    if (mode === "shock") { const j = jay.J; for (const s of [-1, 1]) { j["shoulder" + s].rotation.set(-2.3, 0, 0.5 * s); j["elbow" + s].rotation.x = -1.8; } }
  }
  // the crowd: "field" (playing), "walk" k 0..1 (field -> the line), "line" (waiting, the line creeping forward)
  function people(t, mode, k = 0) {
    crowd.forEach((c, i) => {
      let p, moving = false;
      if (mode === "field") { p = fieldAt(c, t); moving = true; const q = fieldAt(c, t + 0.05); c.g.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); }
      else { const kk = clamp(k * 1.6 - (i / crowd.length) * 0.6), a = fieldAt(c, 0), b = slot(i); p = a.clone().lerp(b, ease(kk)); moving = kk > 0 && kk < 1; c.g.rotation.y = moving ? Math.atan2(b.x - a.x, b.z - a.z) : Math.PI * 0 + Math.sin(i) * 0.25; }
      c.g.position.copy(p); const ph = t * (mode === "field" ? 9 : 6) + c.seed * 3;
      c.legs.forEach((l, s) => { l.rotation.x = moving ? Math.sin(ph + s * Math.PI) * 0.6 : 0; }); c.g.position.y = moving ? Math.abs(Math.sin(ph)) * 0.05 : 0;
    });
  }
  const showCrowd = (v) => crowd.forEach((c) => (c.g.visible = v));

  // ---- Lemonade Empire, drawn in 2D
  function empire(g, t, st) {
    const rain = st.weather === "rain", hot = st.weather === "hot";
    const sk = g.createLinearGradient(0, 0, 0, H); if (rain) { sk.addColorStop(0, "#5a6a80"); sk.addColorStop(1, "#9aa8b8"); } else { sk.addColorStop(0, hot ? "#ff9a4a" : "#4aa8ff"); sk.addColorStop(1, hot ? "#ffd89a" : "#b8e4ff"); } g.fillStyle = sk; g.fillRect(0, 0, W, H);
    // the weather: sun or clouds and rain
    if (!rain) { g.fillStyle = hot ? "#fff2a0" : "#ffe14a"; g.beginPath(); g.arc(840, 470, hot ? 120 : 90, 0, 7); g.fill(); g.strokeStyle = g.fillStyle; g.lineWidth = 14; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + t * 0.6; g.beginPath(); g.moveTo(840 + Math.cos(a) * (hot ? 150 : 115), 470 + Math.sin(a) * (hot ? 150 : 115)); g.lineTo(840 + Math.cos(a) * (hot ? 195 : 145), 470 + Math.sin(a) * (hot ? 195 : 145)); g.stroke(); } }
    else { g.fillStyle = "#dfe4ea"; for (const [x, y, r] of [[700, 450, 90], [800, 420, 110], [910, 460, 85], [300, 520, 70], [380, 500, 90]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.strokeStyle = "rgba(220,235,255,.8)"; g.lineWidth = 5; for (let i = 0; i < 90; i++) { const x = (i * 97 + t * 300) % W, y = (i * 233 + t * 1400) % H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 12, y + 40); g.stroke(); } }
    // grass, sidewalk
    g.fillStyle = rain ? "#4a7a3a" : "#5ec04a"; g.fillRect(0, 1180, W, H - 1180); g.fillStyle = "#d8d0c0"; g.fillRect(0, 1240, W, 150);
    // the stand
    const sx = 300, sy = 1260; g.fillStyle = "#c8945a"; g.fillRect(sx - 170, sy - 150, 340, 150); g.fillStyle = st.cocoa ? "#7a4a2a" : "#fff2a0"; g.fillRect(sx - 160, sy - 140, 320, 70);
    g.font = LG(44); g.textAlign = "center"; g.fillStyle = st.cocoa ? "#fff" : "#e8a81a"; g.fillText(st.cocoa ? "HOT COCOA" : "LEMONADE", sx, sy - 88);
    for (const x of [sx - 165, sx + 155]) { g.fillStyle = "#a8743a"; g.fillRect(x, sy - 340, 12, 200); }
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#fff" : (st.cocoa ? "#c84a3a" : "#ffcf2a"); g.beginPath(); g.moveTo(sx - 190 + i * 64, sy - 340); g.lineTo(sx - 126 + i * 64, sy - 340); g.lineTo(sx - 126 + i * 64, sy - 290); g.quadraticCurveTo(sx - 158 + i * 64, sy - 260, sx - 190 + i * 64, sy - 290); g.closePath(); g.fill(); }
    // the kid behind it
    g.fillStyle = "#e9b48f"; g.beginPath(); g.arc(sx, sy - 205, 42, 0, 7); g.fill(); g.fillStyle = "#2b1a12"; g.beginPath(); g.arc(sx, sy - 220, 44, Math.PI, 0); g.fill(); g.fillStyle = "#1a1a2a"; g.beginPath(); g.arc(sx - 14, sy - 205, 5, 0, 7); g.arc(sx + 14, sy - 205, 5, 0, 7); g.fill(); g.strokeStyle = "#5a2a22"; g.lineWidth = 4; g.beginPath(); g.arc(sx, sy - 195, 14, 0.2, Math.PI - 0.2); g.stroke();
    if (st.cocoa) { g.fillStyle = "#fff"; rr(g, sx + 60, sy - 200, 60, 60, 10); g.fill(); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 5; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(sx + 75 + i * 15, sy - 210); g.quadraticCurveTo(sx + 65 + i * 15 + Math.sin(t * 4 + i) * 10, sy - 240, sx + 78 + i * 15, sy - 270); g.stroke(); } }
    // the price tag
    const pk = st.priceK ?? 1; g.save(); g.translate(sx + 10, sy - 420); g.scale(pk, pk); g.fillStyle = "#fff"; rr(g, -90, -48, 180, 96, 20); g.fill(); g.strokeStyle = "#1a1a2a"; g.lineWidth = 6; g.stroke(); g.font = LG(70); g.fillStyle = "#2a8a3a"; g.fillText(`$${st.price}`, 0, 25); g.restore();
    // customers in line (to the right)
    for (let i = 0; i < st.line; i++) { const x = 520 + i * 70, y = 1330 + Math.sin(i * 1.7) * 12, bob = Math.abs(Math.sin(t * 6 + i)) * 6; g.fillStyle = `hsl(${(i * 53) % 360},70%,60%)`; rr(g, x - 24, y - 90 - bob, 48, 80, 18); g.fill(); g.fillStyle = ["#f2c09a", "#c8915e", "#8a5a3a", "#e8b08a"][i % 4]; g.beginPath(); g.arc(x, y - 112 - bob, 24, 0, 7); g.fill(); if (rain && i < 4) { g.fillStyle = ["#e84a5a", "#4a8aff", "#ffcf2a"][i % 3]; g.beginPath(); g.arc(x, y - 135 - bob, 44, Math.PI, 0); g.fill(); } }
    // HUD: money, weather, ice
    g.fillStyle = "rgba(20,30,60,.82)"; rr(g, 40, 140, W - 80, 170, 34); g.fill();
    g.font = LG(64); g.textAlign = "left"; g.fillStyle = "#5ee08a"; g.fillText(`$${Math.round(st.money)}`, 80, 250);
    const wx = 520, hlW = st.hl === "weather" ? 1 + Math.sin(t * 10) * 0.06 : 1; g.save(); g.translate(wx + 100, 225); g.scale(hlW, hlW); g.fillStyle = st.hl === "weather" ? "#ffe14a" : "rgba(255,255,255,.15)"; rr(g, -110, -60, 220, 120, 26); g.fill();
    g.font = LG(54); g.textAlign = "center"; g.fillStyle = st.hl === "weather" ? "#1a1a2a" : "#fff"; g.fillText(rain ? "RAIN" : hot ? "98°F" : "72°F", 0, 22); g.restore();
    const ik = st.hl === "ice" ? 1 + Math.sin(t * 10) * 0.06 : 1; g.save(); g.translate(905, 225); g.scale(ik, ik); g.fillStyle = st.hl === "ice" ? "#9ae0ff" : "rgba(255,255,255,.15)"; rr(g, -95, -60, 190, 120, 26); g.fill(); g.font = LG(46); g.textAlign = "center"; g.fillStyle = st.hl === "ice" ? "#1a1a2a" : "#fff"; g.fillText(`ICE ${st.ice}`, 0, 18); g.restore();
    if (st.title) { g.save(); g.translate(W / 2, 520); const k = back(clamp(st.title)); g.scale(k, k); outlined(g, "LEMONADE", 0, 0, 130, "#ffe14a"); outlined(g, "EMPIRE", 0, 130, 130, "#ffffff"); g.restore(); }
    if (st.tag) { g.save(); g.translate(W / 2, 760); const k = back(clamp(st.tag.k)); g.scale(k, k); g.fillStyle = "rgba(20,30,60,.85)"; rr(g, -360, -80, 720, 140, 40); g.fill(); g.font = LG(68); g.textAlign = "center"; g.fillStyle = st.tag.c; g.fillText(st.tag.text, 0, 20); g.restore(); }
    if (st.cursor) { const [cx, cy, down] = st.cursor; g.save(); g.translate(cx, cy); g.scale(down ? 0.9 : 1, down ? 0.9 : 1); g.fillStyle = "#fff"; g.strokeStyle = "#1a1a2a"; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 70); g.lineTo(18, 54); g.lineTo(32, 84); g.lineTo(44, 78); g.lineTo(30, 50); g.lineTo(52, 50); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  }
  // the money counter (3D shots)
  function counter(g, v, { y = 300, px = 150, label = null } = {}) { g.save(); g.fillStyle = "rgba(10,20,30,.55)"; rr(g, W / 2 - 330, y - px * 0.85, 660, px * 1.15, 40); g.fill(); outlined(g, `$${Math.round(v)}`, W / 2, y + px * 0.1, px, "#5ee08a"); if (label) { g.font = "700 44px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(label, W / 2, y + px * 0.65); } g.restore(); }
  const CASH = 437;

  const S = {
    "hook"(lt, s, t) {   // the jar stuffed full, the counter rolling up to $437; IN ONE DAY
      P.update(t, { dusk: 0.75 }); stand.setCash(0.25 + 0.75 * ease(clamp(lt / 2.2))); lilyAt(t, { wave: 0 }); jayAt(t, "shock"); showCrowd(false);
      const k = ease(clamp(lt / s.dur)); aim(P.camera, V(lerp(-0.2, 0.0, k), lerp(1.75, 1.6, k), lerp(-2.3, -1.85, k)), V(-0.25, 1.05, 0.1), 44); hand(P.camera, 0.004, t);
      const v = CASH * ease(clamp(lt / 2.2)), od = wordT("h01", /^one$/i);
      return { set: P, fx: { vignette: 0.45 }, state: { draw: (g) => counter(g, v, { y: 330, px: 170 }), slams: [{ text: "IN ONE DAY", t: od, color: "#ffe14a", y: 560, px: 120 }] } };
    },
    "lily"(lt, s, t) {   // Lily, nine, waving at her stand, morning
      P.update(t, { dusk: 0 }); stand.setCash(0.03); lilyAt(t, { wave: clamp(lt / 0.4) }); jayAt(t, "hide"); showCrowd(false);
      const k = ease(clamp(lt / s.dur)); aim(P.camera, V(lerp(0.9, 0.6, k), 1.1, lerp(-2.6, -2.1, k)), V(0, 1.05, 0.4), 42); hand(P.camera, 0.004, t);
      const tn = wordT("n01", /^nine/i), tg = wordT("n01", /^game/i);
      return { set: P, fx: { vignette: 0.4 }, state: { slams: [{ text: "LILY", t: s.t0 + s.L("n01") + 0.2, until: tn + 0.1, color: "#ffe14a", y: 520, px: 150 }, { text: "AGE 9", t: tn, until: tg - 0.3, color: "#ffffff", y: 520, px: 150 }] } };
    },
    "game"(lt, s, t) {   // Lemonade Empire: watch the weather; hot day, long line, rainy day
      const T = (re, id = "n03") => wordT(id, re) - s.t0, tw = wordT("n02", /^weather/i) - s.t0, th = T(/^hot$/i), tL = T(/^long/i), tR = T(/^rainy/i);
      const st = { weather: "sun", price: 1, line: 2, ice: 20, money: 12 + lt * 3, cocoa: false, hl: null, title: clamp(lt / 0.4) * (lt < tw - 0.3 ? 1 : 0) };
      if (lt > tw - 0.3 && lt < th) st.hl = "weather";
      if (lt > th) { st.weather = "hot"; const pk = clamp((lt - th - 0.5) / 0.3); st.price = pk > 0 ? 3 : 1; st.priceK = 1 + Math.sin(clamp((lt - th - 0.5) / 0.4) * Math.PI) * 0.35; st.line = 4; st.money = 12 + th * 3 + (lt - th) * 18; st.tag = { text: "PRICE UP!", c: "#ffe14a", k: (lt - th - 0.5) / 0.3 }; st.cursor = [400, 880 - clamp((lt - th) / 0.5) * 80, pk > 0 && pk < 1]; }
      if (lt > tL) { st.line = Math.min(8, 4 + Math.floor((lt - tL) * 6)); st.ice = 20 + (lt > tL + 0.6 ? 100 : 0); st.hl = "ice"; st.tag = { text: "+100 ICE", c: "#9ae0ff", k: (lt - tL - 0.6) / 0.3 }; st.cursor = [880, 330 - clamp((lt - tL) / 0.6) * 20, lt > tL + 0.5 && lt < tL + 0.7]; }
      if (lt > tR) { st.weather = "rain"; st.cocoa = lt > tR + 0.6; st.line = 5; st.hl = null; st.price = 3; st.tag = { text: "HOT COCOA!", c: "#ffb27a", k: (lt - tR - 0.6) / 0.3 }; st.cursor = null; }
      return { set: plain, state: { draw: (g) => empire(g, t, st) } };
    },
    "stand"(lt, s, t) {   // the hottest day of the summer; her stand by the soccer field; "Ice cold. Three dollars."
      P.update(t, { dusk: 0 }); stand.setCash(0.03); jayAt(t, "hide"); showCrowd(true); people(t, "field");
      const n5 = s.L("n05");
      if (lt < n5) { lilyAt(t, { pour: 1 }); const k = ease(clamp(lt / n5)); aim(P.camera, V(lerp(1.1, 0.8, k), lerp(2.4, 2.1, k), lerp(3.8, 3.0, k)), V(-0.4, 0.2, -6), 50); hand(P.camera, 0.004, t);
        const th = wordT("n04", /^hottest/i);
        return { set: P, fx: { vignette: 0.4 }, state: { slams: [{ text: "98°F", t: th, until: s.t0 + n5 - 0.2, color: "#ff8a3a", y: 520, px: 170 }] } }; }
      lilyAt(t, { wave: 1 }); const k = ease(clamp((lt - n5) / (s.dur - n5))); aim(P.camera, V(lerp(0.35, 0.2, k), lerp(1.0, 1.05, k), lerp(-3.0, -2.6, k)), V(0, lerp(0.75, 0.9, k), 0.2), 46); hand(P.camera, 0.003, t);
      const t3 = wordT("n05", /^three/i);
      return { set: P, fx: { vignette: 0.4 }, state: { slams: [{ text: "$3", t: t3, color: "#5ee08a", y: 1180, px: 220 }] } };
    },
    "rush"(lt, s, t) {   // the game ends; the line; by sunset, $437 (Jay can't believe it); "what would you sell?"
      const n7 = s.L("n07"), e1 = s.L("e01"), tS = wordT("n07", /^sunset/i) - s.t0, t437 = wordT("n07", /^dollars/i) - s.t0;
      const dusk = clamp((lt - (n7 - 0.4)) / 2.2) * 0.9; P.update(t, { dusk }); showCrowd(true);
      const kw = clamp((lt - 0.4) / (n7 - 0.4)); people(t, "walk", kw);
      const cash = lt < n7 ? CASH * 0.35 * clamp(lt / n7) : lerp(CASH * 0.35, CASH, ease(clamp((lt - n7) / (t437 - n7)))); stand.setCash(0.1 + 0.9 * cash / CASH);
      lilyAt(t, { pour: 1 }); jayAt(t, lt > n7 ? "shock" : "stand");
      let ps;
      if (lt < n7) { const k = ease(clamp(lt / n7)); aim(P.camera, V(lerp(4.5, 5.5, k), lerp(4.2, 5.2, k), lerp(-10, -11.5, k)), V(0, 0.6, lerp(-4, -3, k)), 50); ps = [{ text: "200 THIRSTY PEOPLE", t: wordT("n06", /^two$/i), until: s.t0 + n7 - 0.2, color: "#ffffff", y: 520, px: 96 }]; }
      else { const k = ease(clamp((lt - n7) / (s.dur - n7))); aim(P.camera, V(lerp(-1.75, -1.4, k), lerp(1.75, 1.6, k), lerp(-2.0, -1.6, k)), V(0.1, 1.0, 0.1), 44); ps = []; }
      hand(P.camera, 0.004, t);
      return { set: P, fx: { vignette: 0.45, flash: lt > t437 ? clamp(1 - (lt - t437) / 0.3) * 0.15 : 0 }, state: { draw: (g) => { if (lt < e1 - 0.2) counter(g, cash, { y: 330, px: lt > n7 ? 170 : 120 }); }, slams: ps } };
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
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["BUSINESS", "#ffe14a"], ["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/business/i, /racing/i, /puzzles/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { P, cta };
  return route;
}
