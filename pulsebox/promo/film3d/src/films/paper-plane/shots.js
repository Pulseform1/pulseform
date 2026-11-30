// Paper Plane: Maya bets Jay $5 his paper plane can't make it across the classroom. It goes two feet, into his own
// shoe. That night he plays Paper Plane Glide and learns three things (throw it level, a little weight in the nose, let
// it glide). Monday: double or nothing. The plane crosses the room, out the door, down the hall... into the principal's
// coffee. He won ten dollars. And detention.
import * as THREE from "three";
import { createClassroom, makePlane, makeCrowd } from "../../sets/everyday.js";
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

export function makeShots(renderer, tl) {
  const C = createClassroom(), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const plain = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(40, W / H, 0.1, 10), bloom: { strength: 0, radius: 0, threshold: 1 } };
  const plane = makePlane(); plane.scale.setScalar(1.35); C.scene.add(plane);
  const clip = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 6, 16), new THREE.MeshStandardMaterial({ color: 0xc0c4cc, metalness: 0.9, roughness: 0.25 })); clip.position.set(0, -0.015, 0.13); clip.rotation.y = Math.PI / 2; clip.scale.set(1, 1.6, 1); plane.children[0].add(clip);
  const room = new THREE.PointLight(0xfff6e8, 6, 14, 1.4); room.position.set(0, 3.0, 0); C.scene.add(room);
  // classmates at the desks, watching
  const kids = makeCrowd(6); kids.forEach((k, i) => { const d = C.desks[[0, 2, 3, 5, 6, 8][i]]; k.g.position.set(d.position.x + (i % 2 ? 0.45 : -0.45), 0, d.position.z + 0.7); k.g.scale.setScalar(0.85); C.scene.add(k.g); });
  const kidsLook = (p) => kids.forEach((k) => { k.g.rotation.y = Math.atan2(p.x - k.g.position.x, p.z - k.g.position.z); });
  const JAYAT = V(0.3, 0, 3.7), SHOE = V(0.36, 0.05, 3.42);
  function jay(t, ph = 0, mode = "throw") {   // ph 0 cocked .. 1 released
    const J = C.jay; J.root.position.copy(JAYAT); J.root.rotation.set(0, Math.PI, 0); pose(J, "stand", t, { pitch: mode === "down" ? 0.5 : -0.05 });
    const j = J.J; if (mode === "throw" || mode === "down") { const k = ease(clamp(ph)); j.shoulder1.rotation.set(lerp(-2.3, -1.45, k), 0, lerp(0.35, 0.05, k)); j.elbow1.rotation.x = lerp(-1.9, -0.15, k); }
    if (mode === "shrug") for (const s of [-1, 1]) { j["shoulder" + s].rotation.set(-0.5, 0, 0.6 * s); j["elbow" + s].rotation.x = -1.4; }
    J.root.updateMatrixWorld(true); return j.hand1.getWorldPosition(V(0, 0, 0)).add(V(0, 0.05, -0.08));
  }
  function maya(t, mode = "stand") {
    const M = C.maya; M.root.position.set(1.4, 0, -3.3); M.root.rotation.set(0, 0.25, 0); pose(M, mode === "laugh" ? "stand" : "stand", t, { yaw: -0.15, pitch: 0.05 });
    const j = M.J; if (mode === "bill") { j.shoulder1.rotation.set(-1.5, 0, 0.1); j.elbow1.rotation.x = -0.3; }
    if (mode === "laugh") { j.spine.rotation.x = 0.25 + Math.abs(Math.sin(t * 8)) * 0.12; for (const s of [-1, 1]) { j["shoulder" + s].rotation.set(-0.6, 0, 0.3 * s); j["elbow" + s].rotation.x = -1.6; } }
    if (mode === "shock") for (const s of [-1, 1]) { j["shoulder" + s].rotation.set(-2.5, 0, 0.4 * s); j["elbow" + s].rotation.x = -1.9; }
    return j.hand1.getWorldPosition(V(0, 0, 0));
  }
  const bill = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.07), new THREE.MeshStandardMaterial({ color: 0x9ad09a, side: THREE.DoubleSide, roughness: 0.8 })); C.scene.add(bill); bill.visible = false;
  function place(p, dir) { plane.position.copy(p); plane.lookAt(p.clone().add(dir)); }
  // the big flight: knots at the control points (uniform parameter)
  const PTS = [V(0.3, 1.62, 3.4), V(1.4, 1.95, 0.6), V(3.3, 1.8, -2.6), V(4.6, 1.7, -2.95), V(9, 1.6, -2.95), V(14, 1.5, -2.9), V(18.0, 1.2, -2.88), V(19.32, 0.9, -2.85)];
  const curve = new THREE.CatmullRomCurve3(PTS, false, "centripetal"); const at = (i) => i / (PTS.length - 1);

  // ---- Paper Plane Glide, 2D side view
  function glide(g, t, st) {
    const sk = g.createLinearGradient(0, 0, 0, H); sk.addColorStop(0, "#3a7aff"); sk.addColorStop(0.6, "#9ad0ff"); sk.addColorStop(1, "#e8f4ff"); g.fillStyle = sk; g.fillRect(0, 0, W, H);
    const scroll = st.scroll ?? 0; g.fillStyle = "rgba(255,255,255,.9)"; for (let i = 0; i < 8; i++) { const x = ((i * 310 - scroll * (0.3 + (i % 3) * 0.15)) % (W + 400) + W + 400) % (W + 400) - 200, y = 420 + (i * 173) % 700; for (const [dx, dy, r] of [[0, 0, 60], [60, -20, 70], [120, 0, 55]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); } }
    g.fillStyle = "#5ec04a"; g.fillRect(0, 1250, W, H - 1250); g.fillStyle = "#4aa83a"; for (let x = -((scroll * 1.0) % 120); x < W; x += 120) g.fillRect(x, 1250, 60, 16);
    // flags every 10 m
    for (let m = 0; m < 200; m += 10) { const x = 140 + m * 22 - scroll; if (x < -50 || x > W + 50) continue; g.fillStyle = "#fff"; g.fillRect(x, 1170, 6, 80); g.fillStyle = "#ff5a5a"; g.beginPath(); g.moveTo(x + 6, 1170); g.lineTo(x + 56, 1190); g.lineTo(x + 6, 1210); g.fill(); g.font = LG(34); g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(`${m}m`, x, 1300); }
    // trail and plane
    if (st.trail?.length > 1) { g.strokeStyle = st.trailC || "rgba(255,255,255,.85)"; g.lineWidth = 8; g.setLineDash([18, 16]); g.beginPath(); st.trail.forEach(([x, y], i) => (i ? g.lineTo(x - scroll, y) : g.moveTo(x - scroll, y))); g.stroke(); g.setLineDash([]); }
    if (st.plane) { const [x, y, a] = st.plane; g.save(); g.translate(x - scroll, y); g.rotate(a); g.fillStyle = "#fff"; g.strokeStyle = "#1a2a4a"; g.lineWidth = 5; g.beginPath(); g.moveTo(70, 0); g.lineTo(-60, -30); g.lineTo(-40, 0); g.lineTo(-60, 22); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(70, 0); g.lineTo(-40, 0); g.stroke();
      if (st.clip) { g.strokeStyle = "#7a8aa0"; g.lineWidth = 6; g.beginPath(); g.ellipse(48, 2, 14, 8, 0, 0, 7); g.stroke(); if (st.clipGlow) { g.strokeStyle = `rgba(255,225,74,${st.clipGlow})`; g.lineWidth = 10; g.beginPath(); g.arc(48, 2, 40, 0, 7); g.stroke(); } } g.restore(); }
    if (st.mark) { const [x, y, ok] = st.mark; g.save(); g.translate(x - scroll, y); g.lineWidth = 22; g.lineCap = "round"; g.strokeStyle = ok ? "#3dd86a" : "#ff3a4a"; g.beginPath(); if (ok) { g.moveTo(-50, 0); g.lineTo(-10, 40); g.lineTo(60, -50); } else { g.moveTo(-45, -45); g.lineTo(45, 45); g.moveTo(45, -45); g.lineTo(-45, 45); } g.stroke(); g.restore(); }
    // HUD: title, rule number, distance
    outlined(g, "PAPER PLANE GLIDE", W / 2, 250, 76, "#ffffff");
    if (st.dist != null) { g.fillStyle = "rgba(20,30,60,.75)"; rr(g, W / 2 - 200, 1700, 400, 110, 30); g.fill(); g.font = LG(70); g.textAlign = "center"; g.fillStyle = "#ffe14a"; g.fillText(`${Math.round(st.dist)} m`, W / 2, 1782); }
    if (st.rule) { g.save(); g.translate(W / 2, 1585); const k = back(clamp(st.rule.k)); g.scale(k, k); g.fillStyle = "rgba(20,30,60,.85)"; rr(g, -400, -95, 800, 160, 44); g.fill(); g.font = LG(72); g.textAlign = "center"; g.fillStyle = st.rule.c || "#fff"; g.fillText(st.rule.text, 0, 12); g.restore(); }
  }
  // a flight in 2D: from (x0,y0) with launch angle; returns position and heading at time k (s)
  function fly2(k, kind) {
    const x0 = 160, y0 = 880;
    if (kind === "up") { const T = Math.min(k, 1.8); if (T < 0.7) return [x0 + T * 500, y0 - T * 700, -0.9]; const q = T - 0.7; return [x0 + 350 + q * 120, y0 - 490 + q * q * 600 - q * 80, -0.9 + q * 3.2]; }
    const wob = kind === "wobbly" ? Math.sin(k * 9) * 30 * Math.min(1, k) : 0, sink = kind === "glide" ? 70 : kind === "wobbly" ? 200 : 150;
    return [x0 + k * 520, y0 + k * sink * 0.6 + wob, Math.atan2(sink * 0.6, 520) + (kind === "wobbly" ? Math.cos(k * 9) * 0.25 : 0)];
  }
  function trail(k, kind) { const a = []; for (let q = 0; q <= k; q += 0.05) a.push(fly2(q, kind)); return a; }

  // ---- the end card: the ten dollars and the detention slip
  function endCard(g, lt, s) {
    g.fillStyle = "#3a4a5a"; g.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`; g.fillRect((i * 53) % W, (i * 97) % H, 3, 3); }
    const tD = wordT("n09", /^detention/i) - s.t0, tTen = wordT("n09", /^ten/i) - s.t0;
    if (lt > tTen - 0.1) { const k = back(clamp((lt - tTen + 0.1) / 0.35)); g.save(); g.translate(W / 2 - 40, 720); g.rotate(-0.12); g.scale(k, k); g.fillStyle = "#9ad09a"; rr(g, -330, -150, 660, 300, 14); g.fill(); g.strokeStyle = "#2a6a3a"; g.lineWidth = 14; rr(g, -305, -125, 610, 250, 10); g.stroke(); g.fillStyle = "#2a6a3a"; g.beginPath(); g.ellipse(0, 0, 90, 105, 0, 0, 7); g.fill(); g.font = LG(110); g.textAlign = "center"; g.fillText("10", -230, -40); g.fillText("10", 230, 110); g.fillStyle = "#9ad09a"; g.font = LG(90); g.fillText("$", 0, 30); g.restore(); }
    if (lt > tD - 0.15) { const k = clamp((lt - tD + 0.15) / 0.3), sc = lerp(1.6, 1, ease(k)); g.save(); g.globalAlpha = k; g.translate(W / 2 + 30, 1060); g.rotate(0.06); g.scale(sc, sc); g.fillStyle = "#fff4f0"; g.fillRect(-380, -230, 760, 460); g.strokeStyle = "#c82a2a"; g.lineWidth = 6; g.strokeRect(-360, -210, 720, 420);
      g.fillStyle = "#c82a2a"; g.font = "700 56px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillText("DETENTION", 0, -130); g.fillStyle = "#2a2a3a"; g.font = "500 36px 'Chakra Petch', sans-serif"; g.textAlign = "left"; g.fillText("Student:  Jay", -320, -50); g.fillText("Reason:  paper plane in", -320, 10); g.fillText("              principal's coffee", -320, 60); g.fillText("Signed:  ~Principal~", -320, 150); g.restore(); }
  }

  const S = {
    "hook"(lt, s, t) {   // the bet: Jay aims across the room, Maya holds up five dollars
      C.update(t); const hp = jay(t, 0); place(hp, V(0, 0.1, -1)); const mh = maya(t, "bill"); bill.visible = true; bill.position.copy(mh).add(V(0, 0.06, 0.05)); kidsLook(C.jay.root.position);
      const k = ease(clamp(lt / s.dur)), tf = wordT("h01", /^five/i);
      const MY = V(1.4, 1.3, -3.3), dv = hp.clone().sub(MY).normalize(); aim(C.camera, hp.clone().add(dv.multiplyScalar(lerp(0.55, 0.42, k))).add(V(0, 0.06, 0)), MY, lerp(44, 36, k)); hand(C.camera, 0.004, t);
      return { set: C, fx: { vignette: 0.45 }, state: { slams: [{ text: "$5 BET", t: tf, color: "#5ee08a", y: 520, px: 160 }] } };
    },
    "flop"(lt, s, t) {   // the throw: up, stall, nosedive into his shoe; Maya laughs
      C.update(t); bill.visible = false; const T = s.lead - 0.15, k = clamp(lt / 1.25);
      const hp = jay(t, clamp(lt / 0.25), lt > 1.3 ? "down" : "throw"); maya(t, lt > 1.4 ? "laugh" : "stand");
      let p, dir; if (lt < 0.05) { p = hp; dir = V(0, 0.4, -1); } else { const a = hp.clone(), b = JAYAT.clone().add(V(0.1, 2.3, -1.0)), c = SHOE; const q = ease(k); p = a.clone().multiplyScalar((1 - q) ** 2).add(b.clone().multiplyScalar(2 * q * (1 - q))).add(c.clone().multiplyScalar(q * q)); const q2 = Math.min(1, q + 0.02); const p2 = a.clone().multiplyScalar((1 - q2) ** 2).add(b.clone().multiplyScalar(2 * q2 * (1 - q2))).add(c.clone().multiplyScalar(q2 * q2)); dir = p2.sub(p); if (dir.lengthSq() < 1e-6) dir = V(0, -1, -0.3); }
      place(p, dir); kidsLook(p); void T;
      const tw = wordT("n01", /^two/i), ts = wordT("n01", /^shoe/i);
      if (lt < wordT("n01", /^into/i) - s.t0) aim(C.camera, V(1.9, 1.35, 0.9), V(0.35, 1.25, 3.5), 54);
      else aim(C.camera, V(1.0, 0.5, 2.6), SHOE.clone().add(V(0, 0.15, 0)), 40);
      hand(C.camera, 0.004, t);
      return { set: C, fx: { vignette: 0.45 }, state: { slams: [{ text: "2 FEET", t: tw, until: ts - 0.1, color: "#ff8a3a", y: 520, px: 160 }, { text: "INTO HIS SHOE", t: ts, color: "#ffffff", y: 520, px: 110 }] } };
    },
    "game"(lt, s, t) {   // Paper Plane Glide: the three rules
      const T1 = s.L("n03"), T2 = s.L("n04"), T3 = s.L("n05"), st = { scroll: 0 };
      if (lt < T1) { const k = (lt % 2.4); st.plane = fly2(k, "wobbly"); st.trail = trail(k, "wobbly"); }
      else if (lt < T2) { const L = lt - T1, tl2 = wordT("n03", /^level/i) - s.t0 - T1; st.rule = { text: "1. THROW IT LEVEL", k: (L - 0.1) / 0.3 };
        if (L < tl2) { const k = Math.min(L * 1.4, 1.8); st.plane = fly2(k, "up"); st.trail = trail(k, "up"); if (k > 1.2) st.mark = [st.plane[0] + 60, st.plane[1] - 100, false]; st.trailC = "rgba(255,90,90,.8)"; }
        else { const k = (L - tl2) * 1.2; st.plane = fly2(k, "level"); st.trail = trail(k, "level"); if (k > 0.9) st.mark = [700, 760, true]; } }
      else if (lt < T3) { const L = lt - T2; st.rule = { text: "2. WEIGHT IN THE NOSE", k: (L - 0.1) / 0.3, c: "#ffe14a" }; const k = 0.6 + L * 0.6; st.plane = fly2(k, "level"); st.plane[1] -= 0; st.trail = trail(k, "level"); st.clip = true; st.clipGlow = clamp(1 - Math.abs(L - 1) / 1) * (0.6 + Math.sin(t * 10) * 0.4); }
      else { const L = lt - T3, k = L * 1.1; st.rule = { text: "3. LET IT GLIDE", k: (L - 0.1) / 0.3, c: "#5ee08a" }; st.clip = true; st.scroll = Math.max(0, fly2(k, "glide")[0] - 500); st.plane = fly2(k, "glide"); st.trail = trail(k, "glide"); st.dist = clamp(k / 3.6) * 128 + 2; }
      return { set: plain, state: { draw: (g) => glide(g, t, st) } };
    },
    "monday"(lt, s, t) {   // Monday: double or nothing; Maya holds up ten; the plane with its paperclip
      C.update(t); const hp = jay(t, 0); place(hp, V(0, 0.1, -1)); const mh = maya(t, "bill"); bill.visible = true; bill.scale.set(1.3, 1.3, 1); bill.position.copy(mh).add(V(0, 0.06, 0.05)); kidsLook(C.jay.root.position);
      const k = ease(clamp(lt / s.dur)), td = wordT("n06", /^double/i);
      if (lt < td - s.t0) aim(C.camera, V(lerp(1.7, 1.5, k), lerp(1.8, 1.75, k), lerp(1.4, 1.7, k)), V(0.15, 1.55, 3.7), 42);
      else aim(C.camera, V(1.35, 1.7, 4.7), V(1.3, 1.4, -3.2), 32);
      hand(C.camera, 0.003, t);
      return { set: C, fx: { vignette: 0.45 }, state: { slams: [{ text: "MONDAY", t: s.t0 + s.lead, until: td - 0.1, color: "#ffffff", y: 520, px: 140 }, { text: "DOUBLE OR NOTHING", t: td, color: "#ffe14a", y: 520, px: 96 }] } };
    },
    "flight"(lt, s, t) {   // across the room, out the door, down the hall... into the coffee
      bill.visible = false; maya(t, lt > 1 ? "shock" : "stand"); jay(t, clamp(lt / 0.25));
      const n7 = s.L("n07"), tDoor = wordT("n07", /^door/i) - s.t0, tHall = wordT("n07", /^hall/i) - s.t0, tPr = wordT("n08", /^principal/i) - s.t0, tCof = wordT("n08", /^coffee/i) - s.t0;
      const KN = [[0, 0], [tDoor, at(3)], [tHall + 0.3, at(4.3)], [tPr, at(6)], [tCof, 1]];
      let u = 0; for (let i = 0; i < KN.length - 1; i++) { const [ta, ua] = KN[i], [tb, ub] = KN[i + 1]; if (lt >= ta) u = lerp(ua, ub, clamp((lt - ta) / (tb - ta))); }
      void n7; const p = curve.getPoint(Math.min(u, 1)), q = curve.getPoint(Math.min(u + 0.01, 1)), dir = u < 1 ? q.clone().sub(p) : V(0.4, -0.6, 0); if (u < 1) place(p, dir); else { plane.position.copy(curve.getPoint(1)).add(V(0.02, 0.02, 0)); plane.lookAt(plane.position.clone().add(V(0.5, -0.8, 0.05))); }
      kidsLook(p); const splash = lt > tCof ? lt - tCof : -1; C.update(t, { splash });
      if (lt < tPr - 0.2) { const d = dir.clone().normalize(); const sd = d.clone().cross(V(0, 1, 0)).normalize(); aim(C.camera, p.clone().sub(d.clone().multiplyScalar(0.95)).add(sd.multiplyScalar(0.32)).add(V(0, 0.1, 0)), p.clone().add(d.multiplyScalar(2)).add(V(0, 0.25, 0)), 58); }
      else { const k = ease(clamp((lt - tPr + 0.2) / 2.5)); aim(C.camera, V(lerp(20.1, 20.0, k), lerp(1.2, 1.12, k), lerp(-1.75, -1.9, k)), V(19.2, 0.96, -2.85), 50); }
      hand(C.camera, 0.003, t);
      return { set: C, fx: { vignette: 0.45, flash: splash >= 0 ? clamp(1 - splash / 0.25) * 0.15 : 0 }, state: { slams: [{ text: "SPLASH!", t: s.t0 + tCof + 0.05, color: "#c88a4a", y: 520, px: 160 }] } };
    },
    "end"(lt, s) { return { set: plain, state: { draw: (g) => endCard(g, lt, s) } }; },
    "cta"(lt, s, t) {
      const L = s.L("n11"), pop = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop, show78: 0 });
      const k = ease(clamp(lt / s.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    },
  };
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n10"), b = line("n11"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["FLYING", "#4fe0ff"], ["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/flying/i, /racing/i, /puzzles/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { C, cta };
  return route;
}
