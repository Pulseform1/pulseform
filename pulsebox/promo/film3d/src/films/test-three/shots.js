// Test Three: Jay's mom failed her driving test twice, both times on parallel parking (fail 1: she backs into the car
// behind; fail 2: she ends up crooked on the curb). Test three is Friday. Jay shows her Park It (every spot gets
// tighter): wheel all the way, back in slow, straighten at the last second. Level 99. Friday: the examiner points at
// the smallest gap on the street. One move. Perfect. Now she backs into everywhere, just to show off.
import * as THREE from "three";
import { createDriveway } from "../../sets/driveway.js";
import { makeStreetCar } from "../../sets/street.js";
import { createCta } from "../../sets/cta.js";
import { makeJay, pose } from "../../jay.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const smooth = (k) => k * k * (3 - 2 * k);
const back = (k) => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920;
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.7) * amt + Math.sin(t * 4.3) * amt * 0.4; cam.position.y += Math.cos(t * 1.3) * amt; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LG = (px) => `400 ${px}px 'Luckiest Guy', sans-serif`;
function outlined(g, text, x, y, px, fill, stroke = "#1a1a2a", lw = px * 0.14) { g.font = LG(px); g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = lw; g.strokeStyle = stroke; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y); }
function stamp(g, text, x, y, k, col, rot = -0.15, px = 130) { if (k <= 0) return; const s = lerp(2.2, 1, ease(clamp(k))); g.save(); g.globalAlpha = clamp(k * 3); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.font = LG(px); const w = g.measureText(text).width + 60; g.strokeStyle = col; g.lineWidth = 14; rr(g, -w / 2, -px * 0.75, w, px * 1.1, 18); g.stroke(); g.fillStyle = col; g.textAlign = "center"; g.fillText(text, 0, px * 0.25); g.restore(); }

export function makeShots(renderer, tl) {
  const D = createDriveway({ day: true }), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const plain = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(40, W / H, 0.1, 10), bloom: { strength: 0, radius: 0, threshold: 1 } };
  D.jay.root.visible = false; D.maya.root.visible = false; D.ball.visible = false;
  // the street runs along x at z 10.5..18.5; the parking lane by the far curb (z ~ 11.6), cars facing +x
  const LANE = 11.55, DRIVE = 13.9, YAW = -Math.PI / 2;
  const curb = new THREE.Mesh(new THREE.BoxGeometry(120, 0.15, 0.3), new THREE.MeshStandardMaterial({ color: 0xc8c4bc, roughness: 0.8 })); curb.position.set(0, 0.075, 10.45); curb.receiveShadow = true; D.scene.add(curb);
  const lines = new THREE.Mesh(new THREE.PlaneGeometry(120, 0.12), new THREE.MeshBasicMaterial({ color: 0xf2e6a0 })); lines.rotation.x = -Math.PI / 2; lines.position.set(0, 0.012, 14.5); D.scene.add(lines);
  const behind = makeStreetCar({ body: 0x3a6ad8 }), ahead = makeStreetCar({ body: 0xd8d8dc }), mom = makeStreetCar({ body: 0xd83a3a });
  for (const c of [behind, ahead, mom]) { c.rotation.y = YAW; D.scene.add(c); }
  behind.position.set(-6.0, 0, LANE); ahead.position.set(3.7, 0, LANE);   // the gap: -3.75 .. 1.45
  const far = []; for (let i = 0; i < 4; i++) { const c = makeStreetCar({ body: [0x2a2a2e, 0x5ac88a, 0xe8c83a, 0x8a5ad8][i] }); c.rotation.y = YAW; c.position.set([-18, -12, 10, 16][i], 0, LANE); D.scene.add(c); far.push(c); }
  // Mom at the wheel: head and shoulders through the glass
  const head = new THREE.Group(); head.position.set(-0.42, 1.12, 0.3); mom.userData.chassis.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 14), new THREE.MeshStandardMaterial({ color: 0xe0a882, roughness: 0.55 })));
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.205, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0x4a2a1a, roughness: 0.6 })); hair.rotation.x = -0.35; head.add(hair);
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), hair.material); bun.position.set(0, 0.17, 0.12); head.add(bun);
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), new THREE.MeshStandardMaterial({ color: 0x3aa87a, roughness: 0.9 })); shoulders.scale.set(1.3, 0.6, 0.9); shoulders.position.y = -0.3; head.add(shoulders);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); e.position.set(0.065 * s, 0.03, -0.17); head.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1a1a1a })); p.position.set(0.065 * s, 0.03, -0.2); head.add(p); }
  // the examiner on the sidewalk, with a clipboard
  const ex = makeJay({ variant: "guard" }); D.scene.add(ex.root);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.02), new THREE.MeshStandardMaterial({ color: 0xc8a06a })); ex.J["hand-1"].add(clip); clip.position.set(0, -0.05, 0.08);
  function examiner(t, mode = "watch") {
    ex.root.position.set(-1.2, 0, 9.6); ex.root.rotation.set(0, 0.15, 0); pose(ex, "stand", t, { yaw: -0.4, pitch: 0.15 });
    const j = ex.J; j["shoulder-1"].rotation.set(-1.2, 0, -0.3); j["elbow-1"].rotation.x = -1.2;
    if (mode === "point") { j.shoulder1.rotation.set(-1.4, 0, -0.5); j.elbow1.rotation.x = -0.1; }
    if (mode === "thumb") { j.shoulder1.rotation.set(-2.2, 0, 0.3); j.elbow1.rotation.x = -1.6; }
  }
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 16), new THREE.MeshStandardMaterial({ color: 0xff6a1a, roughness: 0.5 })); cone.position.set(-2.1, 0.225, 10.25); cone.castShadow = true; D.scene.add(cone);
  // the maneuver: k 0..1 from beside the front car (in the driving lane) back into the gap. kind "good", "bump" (into the car behind), "curb" (crooked, up on the curb)
  function park(k, kind = "good") {
    const x0 = 4.4, z0 = DRIVE, x1 = kind === "bump" ? -2.75 : -1.15, z1 = kind === "curb" ? 10.95 : LANE, kk = clamp(k);
    const sz = kind === "curb" ? Math.min(1, smooth(clamp(kk * 1.25))) : smooth(kk);
    const pos = (q) => V(lerp(x0, x1, q), 0, lerp(z0, z1, kind === "curb" ? Math.min(1, smooth(clamp(q * 1.25))) : smooth(q)));
    const p = pos(kk), p2 = pos(Math.min(1, kk + 0.01)), p1 = pos(Math.max(0, kk - 0.01)), v = p2.sub(p1);
    let th = YAW; if (v.lengthSq() > 1e-8) { const f = v.normalize().negate(); th = Math.atan2(-f.x, -f.z); }
    if (kind === "curb" && kk > 0.75) th += (kk - 0.75) * 0.9; mom.position.set(p.x, kind === "curb" && kk > 0.8 ? (kk - 0.8) * 0.6 : 0, p.z); mom.rotation.set(0, th, kind === "curb" && kk > 0.8 ? (kk - 0.8) * 0.3 : 0); void sz;
  }
  const top = (k = 0, t = 0) => { aim(D.camera, V(lerp(-0.4, -0.6, k), lerp(17, 15, k), lerp(16.5, 15.5, k)), V(-0.6, 0, 13.0), 46); hand(D.camera, 0.01, t); };

  // ---- Park It, top-down 2D
  function parkIt(g, t, st) {
    g.fillStyle = "#3a3f4a"; g.fillRect(0, 0, W, H); g.fillStyle = "#5ab84a"; g.fillRect(0, 0, 230, H); g.fillStyle = "#c8c4bc"; g.fillRect(230, 0, 40, H);
    g.strokeStyle = "#f2e6a0"; g.lineWidth = 10; g.setLineDash([60, 50]); g.lineDashOffset = -(st.scroll || 0); g.beginPath(); g.moveTo(720, 0); g.lineTo(720, H); g.stroke(); g.setLineDash([]);
    const gap = st.gap, cy = 960, car = (x, y, a, col, glow) => { g.save(); g.translate(x, y); g.rotate(a); if (glow) { g.shadowColor = glow; g.shadowBlur = 30; } g.fillStyle = col; rr(g, -95, -210, 190, 420, 40); g.fill(); g.shadowBlur = 0; g.fillStyle = "rgba(20,30,50,.75)"; rr(g, -75, -110, 150, 120, 20); g.fill(); rr(g, -70, 60, 140, 80, 18); g.fill(); g.fillStyle = "#ffe8a0"; g.fillRect(-80, -215, 40, 12); g.fillRect(40, -215, 40, 12); g.fillStyle = "#ff3a3a"; g.fillRect(-80, 203, 40, 12); g.fillRect(40, 203, 40, 12); g.restore(); };
    // the spot: outlined, between the two parked cars
    const half = gap / 2; car(380, cy - half - 220, 0, "#4a7ad8"); car(380, cy + half + 220, 0, "#d8d8dc");
    g.strokeStyle = st.ok ? "#5ee08a" : "rgba(255,225,74,.9)"; g.lineWidth = 8; g.setLineDash([24, 16]); g.strokeRect(278, cy - half, 204, gap); g.setLineDash([]);
    if (st.inch) { g.fillStyle = "#ffe14a"; g.font = LG(44); g.textAlign = "left"; g.fillText("+1 INCH", 500, cy - half + 30); g.strokeStyle = "#ffe14a"; g.lineWidth = 6; g.beginPath(); g.moveTo(490, cy - half); g.lineTo(490, cy - half + 60); g.stroke(); }
    // the player's car: along the S from the lane into the spot
    const k = clamp(st.k ?? 0), x = lerp(600, 380, smooth(k)), y = lerp(cy - 470, cy, k), a = (st.k ?? 0) > 0 ? -Math.sin(k * Math.PI) * 0.55 * (st.wrong ? -1 : 1) : 0;
    car(x + (st.wrong ? k * 60 : 0), y, a, "#e83a3a", st.ok ? "#5ee08a" : null);
    // HUD: level, the steering wheel, the hint
    g.fillStyle = "rgba(15,20,35,.85)"; rr(g, 40, 140, W - 80, 150, 34); g.fill(); g.font = LG(80); g.textAlign = "left"; g.fillStyle = "#fff"; g.fillText("PARK IT", 80, 245); g.textAlign = "right"; g.fillStyle = "#ffe14a"; g.fillText(`LVL ${st.level}`, W - 80, 245);
    const wa = st.wheel ?? 0; g.save(); g.translate(880, 1560); g.rotate(wa); g.strokeStyle = "#1a1a2a"; g.lineWidth = 34; g.beginPath(); g.arc(0, 0, 110, 0, 7); g.stroke(); g.strokeStyle = "#e8e8f0"; g.lineWidth = 20; g.beginPath(); g.arc(0, 0, 110, 0, 7); g.stroke(); g.lineWidth = 22; g.beginPath(); g.moveTo(-100, 0); g.lineTo(100, 0); g.moveTo(0, 0); g.lineTo(0, 100); g.stroke(); g.fillStyle = "#e83a3a"; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill(); g.restore();
    if (st.hint) { g.save(); g.translate(W / 2 + 60, 470); const kk = back(clamp(st.hint.k)); g.scale(kk, kk); g.fillStyle = "rgba(15,20,35,.88)"; rr(g, -380, -80, 760, 140, 40); g.fill(); g.font = LG(64); g.textAlign = "center"; g.fillStyle = st.hint.c || "#fff"; g.fillText(st.hint.text, 0, 18); g.restore(); }
    if (st.ok) stamp(g, "PARKED!", W / 2 + 80, 1250, st.okK, "#5ee08a", -0.12, 110);
  }

  const S = {
    "hook"(lt, s, t) {   // test 1: she backs into the car behind; test 2: crooked, up on the curb
      D.update(t, {}); examiner(t); const half = s.dur * 0.5, f2 = lt > half;
      park(f2 ? (lt - half) / (s.dur - half - 0.5) : lt / (half - 0.35), f2 ? "curb" : "bump");
      const bump = !f2 && lt > half - 0.35; behind.position.x = -6.0 - (bump ? Math.min(0.15, (lt - half + 0.35) * 2) : 0);
      top(clamp(lt / s.dur), t); if (bump) D.camera.position.x += Math.sin(lt * 70) * 0.06 * clamp(1 - (lt - half + 0.35) * 3);
      const t1 = s.t0 + half - 0.3, t2 = s.t0 + s.dur - 0.45;
      return { set: D, fx: { vignette: 0.4, red: bump ? clamp(1 - (lt - half + 0.35) * 3) * 0.25 : 0 }, state: { draw: (g) => { if (lt > half - 0.3 && lt < half) stamp(g, "TEST 1: FAIL", W / 2, 560, (lt - half + 0.3) / 0.25, "#ff3a4a", -0.15, 96); if (lt > s.dur - 0.45) stamp(g, "TEST 2: FAIL", W / 2, 560, (lt - s.dur + 0.45) / 0.25, "#ff3a4a", -0.15, 96); void t1; void t2; } } };
    },
    "days"(lt, s, t) {   // the calendar: Friday circled, the days crossed off
      const tf = wordT("n01", /^friday/i) - s.t0, t4 = wordT("n01", /^four/i) - s.t0;
      return { set: plain, state: { draw: (g) => { g.fillStyle = "#f6f0e2"; g.fillRect(0, 0, W, H); g.fillStyle = "#e83a3a"; g.fillRect(0, 0, W, 330); g.font = LG(120); g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText("THIS WEEK", W / 2, 230);
        const days = ["MON", "TUE", "WED", "THU", "FRI"]; days.forEach((d, i) => { const y = 360 + i * 190; g.fillStyle = "#fff"; rr(g, 120, y, W - 240, 170, 24); g.fill(); g.strokeStyle = "#d8d0c0"; g.lineWidth = 4; g.stroke(); g.font = LG(90); g.textAlign = "left"; g.fillStyle = "#2a2a3a"; g.fillText(d, 170, y + 115);
          if (i < 4 && lt > t4 + i * 0.25) { g.strokeStyle = "#e83a3a"; g.lineWidth = 16; g.lineCap = "round"; const k = clamp((lt - t4 - i * 0.25) / 0.2); g.beginPath(); g.moveTo(140, y + 85); g.lineTo(lerp(140, W - 140, k), y + 85); g.stroke(); }
          if (i === 4) { g.font = LG(70); g.textAlign = "right"; g.fillStyle = "#e83a3a"; g.fillText("TEST #3", W - 170, y + 110); if (lt > tf) { g.strokeStyle = "#e83a3a"; g.lineWidth = 12; g.beginPath(); g.ellipse(W / 2, y + 85, 470, 115, -0.03, 0, Math.PI * 2 * clamp((lt - tf) / 0.5)); g.stroke(); } } });
        if (lt > t4) outlined(g, "4 DAYS", W / 2, 1720, 140, "#ffe14a"); } } };
    },
    "game"(lt, s, t) {   // Park It: tighter spots; wheel all the way, back in slow, straighten; level 99
      const T3 = s.L("n03"), T4 = s.L("n04"), tW = wordT("n03", /^turn/i) - s.t0, tB = wordT("n03", /^back/i) - s.t0, tS = wordT("n03", /^straighten/i) - s.t0, t99 = wordT("n04", /^level/i) - s.t0;
      const st = { gap: 640, level: 1, k: 0, wheel: 0, scroll: t * 300 };
      if (lt < T3) { const n = Math.floor(lt / 1.2), q = (lt % 1.2) / 1.0; st.level = 1 + n * 7; st.gap = 640 - n * 40; st.k = clamp(q); st.wheel = Math.sin(q * Math.PI) * 2.5; st.ok = q > 1; st.okK = (q - 1) * 5; }
      else if (lt < T4) { st.level = 23; st.gap = 520; st.k = lt < tB ? 0 : clamp((lt - tB) / (tS - tB + 0.6)) * 0.999; st.wheel = lt < tS ? clamp((lt - tW) / 0.4) * 3 : lerp(3, 0, clamp((lt - tS) / 0.4));
        st.hint = lt < tB ? { text: "WHEEL: ALL THE WAY", k: (lt - tW) / 0.3 } : lt < tS ? { text: "BACK IN... SLOW", k: (lt - tB) / 0.3, c: "#9ae0ff" } : { text: "NOW STRAIGHTEN!", k: (lt - tS) / 0.3, c: "#5ee08a" }; if (lt > tS + 0.7) { st.k = 1; st.ok = true; st.okK = (lt - tS - 0.7) / 0.3; } }
      else { st.level = lt < t99 ? 64 : 99; st.gap = lt < t99 ? 470 : 440; st.inch = lt > t99; const q = clamp((lt - t99 - 0.6) / 1.6); st.k = lt > t99 ? q : 0; st.wheel = Math.sin(q * Math.PI) * 2.5; if (q >= 1) { st.ok = true; st.okK = (lt - t99 - 2.2) / 0.3; } st.hint = { text: "LEVEL 99", k: (lt - t99) / 0.3, c: "#ffe14a" }; }
      return { set: plain, state: { draw: (g) => parkIt(g, t, st) } };
    },
    "friday"(lt, s, t) {   // the examiner points at the smallest gap; Mom pulls up beside it
      D.update(t, {}); examiner(t, "point"); park(0); mom.position.x = lerp(9, 4.4, ease(clamp(lt / 2.2)));
      const k = ease(clamp(lt / s.dur)); aim(D.camera, V(lerp(-0.9, -1.1, k), lerp(1.9, 1.6, k), lerp(22.5, 21.5, k)), V(-1.15, 0.8, 10.6), lerp(54, 51, k)); hand(D.camera, 0.004, t);
      return { set: D, fx: { vignette: 0.4 }, state: { slams: [{ text: "FRIDAY", t: s.t0 + s.lead, until: wordT("n05", /^smallest/i) - 0.1, color: "#ffffff", y: 520, px: 150 }, { text: "THE SMALLEST GAP", t: wordT("n05", /^smallest/i), color: "#ffe14a", y: 520, px: 100 }] } };
    },
    "park"(lt, s, t) {   // one move: perfect. The examiner's thumbs up
      D.update(t, {}); const T = s.lead - 0.1, k = clamp(lt / T); park(k, "good"); examiner(t, lt > T + 0.3 ? "thumb" : "watch");
      if (lt < T * 0.55) { aim(D.camera, V(lerp(-6.5, -6.0, k), 1.2, lerp(9.0, 9.3, k)), mom.position.clone().add(V(0, 0.7, 0)), 46); }
      else top(0.3, t);
      const tp = wordT("n06", /^perfect/i) - s.t0;
      return { set: D, fx: { vignette: 0.4, flash: lt > tp ? clamp(1 - (lt - tp) / 0.3) * 0.15 : 0 }, state: { draw: (g) => { if (lt > T) stamp(g, "ONE MOVE", W / 2, 520, (lt - T) / 0.25, "#ffffff", -0.1, 110); if (lt > tp) stamp(g, "PERFECT", W / 2, 720, (lt - tp) / 0.25, "#5ee08a", 0.08, 140); } } };
    },
    "end"(lt, s, t) {   // PASSED; now she backs into the driveway, every time
      D.update(t, {}); examiner(t); ex.root.visible = false; const tb = wordT("n07", /^backwards/i) - s.t0;
      const k = clamp((lt - 0.6) / 2.6); mom.rotation.set(0, Math.PI, 0); mom.position.set(lerp(-0.2, 0.0, k), 0, lerp(16, 4, ease(k)));
      const kk = ease(clamp(lt / s.dur)); aim(D.camera, V(lerp(-7.5, -7.0, kk), lerp(2.3, 2.1, kk), lerp(2.5, 3.0, kk)), V(0, 0.8, lerp(11, 4.5, ease(k))), 44); hand(D.camera, 0.004, t);
      return { set: D, fx: { vignette: 0.4 }, state: { draw: (g) => { if (lt > 0.1 && lt < tb) stamp(g, "PASSED", W / 2, 560, (lt - 0.1) / 0.25, "#5ee08a", -0.1, 150); }, slams: [{ text: "BACKWARDS. EVERYWHERE.", t: s.t0 + tb, until: s.t0 + s.L("e01") - 0.2, color: "#ffe14a", y: 560, px: 90 }] } };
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
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["DRIVING", "#ff8a3a"], ["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/driving/i, /racing/i, /puzzles/i, /sports/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { D, cta };
  return route;
}
