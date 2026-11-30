// Shot 100: "Jay has missed 99 shots in a row. This is shot 100." (the ball freezes at the top of its arc). Rewind: tryouts
// are tomorrow and Jay can't shoot. Maya sends him Flop Hoops (one button, floppy players, all timing): let go at the
// very top of the jump. He plays all night. Shot 100 unfreezes... nothing but net. The next day he's on the roster.
import * as THREE from "three";
import { createDriveway, RIM } from "../../sets/driveway.js";
import { createBedroom } from "../../sets/bedroom.js";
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

export function makeShots(renderer, tl) {
  const D = createDriveway(), bed = createBedroom({ headset: true, lamp: true }), cta = createCta();
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const plain = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(40, W / H, 0.1, 10), bloom: { strength: 0, radius: 0, threshold: 1 } };
  bed.phone.visible = false;
  const JAYAT = V(0, 0, 0.25);
  // his shot: crouch with the ball at the chest (0), rise and push it up (0.5), follow-through, arms up (1)
  function shooter(t, ph, { from = JAYAT } = {}) {
    const J = D.jay; J.root.position.copy(from); J.root.rotation.set(0, Math.PI, 0); pose(J, "stand", t, { pitch: -0.15 });
    const j = J.J, up = clamp(ph * 2), fol = clamp(ph * 2 - 1); for (const s of [-1, 1]) { j["shoulder" + s].rotation.set(lerp(-1.1, -2.7, ease(up)), 0, 0.15 * s); j["elbow" + s].rotation.x = lerp(-1.7, -0.25, ease(up)); }
    J.root.position.y = from.y + Math.sin(clamp(ph * 1.6) * Math.PI) * 0.12; j.hips.position.y -= (1 - up) * 0.06;
    D.jay.root.updateMatrixWorld(true); return D.jay.J.hand1.getWorldPosition(V(0, 0, 0)).lerp(D.jay.J["hand-1"].getWorldPosition(V(0, 0, 0)), 0.5).add(V(0, 0.12, -0.06));
  }
  function maya(t, cheer = 0) { const M = D.maya; M.root.position.set(-3.0, 0, -1.2); M.root.rotation.set(0, 0.9, 0); if (cheer) { pose(M, "jump", t); M.root.position.y = Math.abs(Math.sin(t * 7)) * 0.3; } else pose(M, "stand", t, { yaw: 0.2 }); }
  // the ball for a shot that started at time t0 (flight time T): from his hands; kind make/rim/short
  function flight(t, t0, kind, T = 1.05, hands) { const k = (t - t0) / T; if (k < 0) { D.ball.position.copy(hands); return; } D.shoot(k, kind, hands); }
  const CAM = { behind: [V(1.0, 1.8, 4.0), V(0, 2.7, -4.4), 46], side: [V(2.7, 1.6, 3.6), V(-0.1, 2.7, -2.6), 50], under: [V(0.55, 2.35, -3.7), V(0, 2.9, -2.0), 58] };
  const cam = (name, k = 0, t = 0) => { const [p, l, f] = CAM[name]; aim(D.camera, p.clone().add(V(0, 0, -k * 0.6)), l, f); hand(D.camera, 0.004, t); };

  // ---- Flop Hoops, drawn in 2D (full screen, and on his monitor)
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function flop(g, w, h, t, { jump = -1, release = -1, perfect = false, title = true, flail = 1 } = {}) {
    const sk = g.createLinearGradient(0, 0, 0, h); sk.addColorStop(0, "#3a8aff"); sk.addColorStop(1, "#9ad8ff"); g.fillStyle = sk; g.fillRect(0, 0, w, h);
    const fl = h * 0.78; g.fillStyle = "#d89a5a"; g.fillRect(0, fl, w, h - fl); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = w * 0.006; g.beginPath(); g.moveTo(0, fl + h * 0.04); g.lineTo(w, fl + h * 0.04); g.stroke();
    for (let i = 0; i < 14; i++) { g.fillStyle = `hsl(${i * 40},60%,60%)`; g.beginPath(); g.arc(w * (i / 13), h * 0.47 + Math.sin(i) * 6, w * 0.022, 0, 7); g.fill(); }   // a crowd
    g.fillStyle = "rgba(20,20,40,.25)"; g.fillRect(0, h * 0.5, w, h * 0.28);
    // the hoop on the right
    const hx = w * 0.82, hy = h * 0.32; g.fillStyle = "#fff"; g.fillRect(hx + w * 0.05, hy - h * 0.12, w * 0.012, h * 0.2); g.strokeStyle = "#ff5a1a"; g.lineWidth = w * 0.008; g.beginPath(); g.moveTo(hx - w * 0.05, hy); g.lineTo(hx + w * 0.05, hy); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = w * 0.003; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(hx - w * 0.05 + i * w * 0.025, hy); g.lineTo(hx - w * 0.03 + i * w * 0.015, hy + h * 0.06); g.stroke(); }
    // the floppy player: a jump arc (jump 0..1), limbs flailing
    const px = w * 0.38, base = fl - h * 0.02, j = jump >= 0 ? Math.sin(clamp(jump) * Math.PI) : 0, py = base - j * h * 0.22, wob = (k) => Math.sin(t * 9 + k) * 0.6 * flail;
    const limb = (x, y, a, l, col) => { g.strokeStyle = col; g.lineWidth = w * 0.018; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); const x2 = x + Math.sin(a) * l, y2 = y + Math.cos(a) * l; g.lineTo(x2, y2); g.stroke(); return [x2, y2]; };
    const hip = [px, py - h * 0.08], neck = [px + Math.sin(wob(1)) * w * 0.02, py - h * 0.17];
    limb(hip[0], hip[1], 0.4 + wob(2), h * 0.08, "#2a3a8a"); limb(hip[0], hip[1], -0.4 + wob(3), h * 0.08, "#2a3a8a");
    g.strokeStyle = "#ff3d8a"; g.lineWidth = w * 0.04; g.beginPath(); g.moveTo(...hip); g.lineTo(...neck); g.stroke();
    const armA = jump >= 0 ? Math.PI - 0.3 : 2.6 + wob(4); const [hx2, hy2] = limb(neck[0], neck[1], armA, h * 0.07, "#f2c09a"); limb(neck[0], neck[1], armA + 0.5 + wob(5) * 0.5, h * 0.07, "#f2c09a");
    g.fillStyle = "#f2c09a"; g.beginPath(); g.arc(neck[0], neck[1] - h * 0.03, w * 0.035, 0, 7); g.fill(); g.fillStyle = "#1a1a2a"; g.beginPath(); g.arc(neck[0] + w * 0.012, neck[1] - h * 0.035, w * 0.006, 0, 7); g.fill();
    // the ball: in his hands, or flying (release time -> 0..1 flight)
    let bx = hx2, by = hy2; if (release >= 0) { const k = clamp(release), sx = hx2, sy = hy2; bx = lerp(sx, hx, k); by = lerp(sy, perfect ? hy - h * 0.01 : hy - h * 0.06, k) - Math.sin(k * Math.PI) * h * 0.18; if (k >= 1 && perfect) by = hy + h * 0.03 * Math.min(1, (release - 1) * 3); }
    g.fillStyle = "#e8742a"; g.beginPath(); g.arc(bx, by, w * 0.022, 0, 7); g.fill(); g.strokeStyle = "#1a0c06"; g.lineWidth = w * 0.003; g.beginPath(); g.arc(bx, by, w * 0.022, 0, 7); g.moveTo(bx - w * 0.022, by); g.lineTo(bx + w * 0.022, by); g.stroke();
    // the meter: jump height, the TOP marker
    if (jump >= 0) { const mx = w * 0.12, my = h * 0.2, mh = h * 0.36; g.fillStyle = "rgba(10,10,30,.6)"; rr(g, mx - w * 0.02, my, w * 0.04, mh, w * 0.02); g.fill(); g.fillStyle = "#ffe14a"; g.fillRect(mx - w * 0.03, my + mh * 0.02, w * 0.06, h * 0.008);
      g.fillStyle = j > 0.97 ? "#5ee08a" : "#ff8a3a"; const fh = mh * j; rr(g, mx - w * 0.016, my + mh - fh, w * 0.032, fh, w * 0.016); g.fill(); g.font = `400 ${Math.round(w * 0.035)}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.fillStyle = "#ffe14a"; g.fillText("TOP", mx, my - h * 0.012); }
    if (title) { g.font = `400 ${Math.round(w * 0.07)}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = w * 0.014; g.strokeStyle = "#1a1a2a"; g.strokeText("FLOP HOOPS", w / 2, h * 0.12); g.fillStyle = "#fff"; g.fillText("FLOP HOOPS", w / 2, h * 0.12); }
  }
  const monC = document.createElement("canvas"); monC.width = 1024; monC.height = 640; const monT = new THREE.CanvasTexture(monC); monT.colorSpace = THREE.SRGBColorSpace;

  // the freeze: shot 100 at the top of its arc
  const h1 = line("h01"), FREEZE_K = 0.5;
  function freezeFrame(t, held = true) { D.update(t, {}); maya(t); const hands = shooter(t, 1); D.shoot(FREEZE_K, "make", hands); cam("side", 0, held ? 0 : t); }

  const S = {
    "hook"(lt, s, t) {   // miss 99 (off the rim)... shot 100 goes up and freezes at the top
      const miss0 = 0.0, s100 = Math.max(1.6, s.dur - 1.3), fz = s100 + 0.55 * FREEZE_K * 2;
      D.update(t, {}); maya(t);
      if (lt < s100 - 0.2) { const ph = clamp((lt + 0.4) / 0.5), hands = shooter(t, ph); flight(lt, 0.1, "rim", 1.0, hands); cam("behind", 0, t);
        return { set: D, fx: { vignette: 0.5 }, state: { slams: lt > 1.05 ? [{ text: "MISS #99", t: s.t0 + 1.05, until: s.t0 + s100 - 0.2, color: "#ff4a5a", y: 520, px: 140 }] : [] } }; }
      const k = clamp((lt - s100) / 1.1), hands = shooter(t, clamp((lt - s100 + 0.3) / 0.5)), kk = Math.min(FREEZE_K, Math.max(0, (lt - s100 - 0.25) / 1.05));
      D.shoot(kk, "make", hands); cam("side", 0, t); void k;
      const frozen = kk >= FREEZE_K;
      return { set: D, fx: { vignette: 0.55, gray: frozen ? 0.6 : 0 }, state: { slams: frozen ? [{ text: "SHOT 100", t: s.t0 + s100 + 0.25 + FREEZE_K * 1.05, color: "#ffe14a", y: 520, px: 170 }] : [] } };
    },
    "rewind"(lt, s, t) {   // rewind; tryouts tomorrow; misses
      if (lt < s.lead) { freezeFrame(t); return { set: D, fx: { vignette: 0.55, gray: 0.6, rewind: 1, rewindText: "REWIND" } }; }
      const L = lt - s.lead, kind = ["short", "rim", "rim"][Math.floor(L / 1.3) % 3], k0 = Math.floor(L / 1.3) * 1.3, ph = clamp((L - k0 + 0.35) / 0.45), hands = shooter(t, ph);
      D.update(t, {}); maya(t); flight(L, k0 + 0.15, kind, 1.0, hands); cam(["behind", "side", "under"][Math.floor(L / 1.3) % 3], 0, t);
      const tt = wordT("n01", /^tryouts/i);
      return { set: D, fx: { vignette: 0.5 }, state: { slams: [{ text: "TRYOUTS: TOMORROW", t: tt, until: tt + 1.8, color: "#ffffff", y: 520, px: 96 }] } };
    },
    "game"(lt, s, t) {   // Flop Hoops: floppy players; let go at the very top
      const top = wordT("n03", /^top/i) - s.t0, j0 = top - 0.9, jump = lt > j0 ? (lt - j0) / 1.6 : -1, rel = lt > top ? (lt - top) / 0.9 : -1;
      return { set: plain, state: { draw: (g) => { flop(g, W, H, t, { jump: jump > 1 ? 1 : jump, release: rel, perfect: true, flail: jump >= 0 ? 0.3 : 1 });
        if (rel > 1.05) { g.save(); g.translate(W / 2, H * 0.62); const k = back(clamp((rel - 1.05) / 0.3)); g.scale(k, k); g.font = "400 150px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.lineWidth = 22; g.strokeStyle = "#1a1a2a"; g.strokeText("PERFECT!", 0, 0); g.fillStyle = "#5ee08a"; g.fillText("PERFECT!", 0, 0); g.restore(); }
        if (lt > 0.4 && lt < j0) { g.fillStyle = "rgba(10,10,30,.7)"; rr(g, W / 2 + 60, H * 0.56, 300, 110, 55); g.fill(); g.font = "400 66px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.fillStyle = Math.sin(lt * 8) > 0 ? "#ffe14a" : "#fff"; g.fillText("TAP!", W / 2 + 210, H * 0.56 + 80); }
      } } };
    },
    "montage"(lt, s, t) {   // all night at his PC: the clock and the count
      const g = monC.getContext("2d"), jl = (t * 0.8) % 1; flop(g, 1024, 640, t, { jump: jl, release: jl > 0.5 ? (jl - 0.5) * 2.2 : -1, perfect: true, title: false, flail: 0.3 }); monT.needsUpdate = true;
      bed.jay.root.position.set(0, 0, -0.45); bed.jay.root.rotation.set(0, Math.PI, 0); pose(bed.jay, "sit", t, { lean: 0.35, pitch: 0.05, click: (t * 2) % 1 }); bed.update(t, { screenTex: monT, lampOn: 0.3, led: 1, room: 0.5 });
      const k = ease(clamp(lt / s.dur)); aim(bed.camera, V(lerp(0.8, 0.5, k), lerp(1.5, 1.42, k), lerp(0.2, -0.45, k)), V(0, 1.18, -1.75), 46);
      const hrs = ["9:00 PM", "11:30 PM", "1:12 AM", "2:47 AM"], cnt = [12, 96, 188, 241], i = Math.min(3, Math.floor(lt / s.dur * 4));
      return { set: bed, fx: { vignette: 0.6 }, state: { draw: (g2) => { g2.textAlign = "center"; g2.font = "700 60px 'Chakra Petch', sans-serif"; g2.fillStyle = "rgba(10,10,30,.65)"; rr(g2, W / 2 - 270, 230, 540, 200, 30); g2.fill(); g2.fillStyle = "#fff"; g2.fillText(hrs[i], W / 2, 305); g2.font = "400 64px 'Luckiest Guy', sans-serif"; g2.fillStyle = "#5ee08a"; g2.fillText(`SWISHES: ${cnt[i]}`, W / 2, 395); } } };
    },
    "back"(lt, s, t) { freezeFrame(t); const L = s.L("n05"); return { set: D, fx: { vignette: 0.55, gray: lerp(0.6, 0, clamp((lt - L) / 0.6)) }, state: { slams: [{ text: "SHOT 100", t: s.t0 + L + 0.3, color: "#ffe14a", y: 520, px: 170 }] } }; },
    "swish"(lt, s, t) {   // it comes down... through
      D.update(t, { swish: lt > 1.3 ? Math.max(0, 1 - (lt - 1.3) / 1.6) : 0 }); maya(t, lt > 1.35 ? 1 : 0); const hands = shooter(t, 1);
      const k = FREEZE_K + clamp(lt / 1.3) * (1 - FREEZE_K) + (lt > 1.3 ? (lt - 1.3) * 0.4 : 0); D.shoot(Math.min(k, 1.25), "make", hands);
      if (lt < 1.0) cam("side", 0, t); else { const kk = ease(clamp((lt - 1.0) / 2)); aim(D.camera, V(lerp(0.5, 0.9, kk), lerp(2.3, 2.0, kk), lerp(-3.6, -3.2, kk)), V(0, 3.0, -4.4), 50); }
      return { set: D, fx: { vignette: 0.5 }, state: { slams: lt > 1.3 ? [{ text: "SWISH!", t: s.t0 + 1.3, color: "#5ee08a", y: 520, px: 170 }] : [] } };
    },
    "team"(lt, s, t) {   // the roster on the gym's board
      const circle = clamp((lt - s.L("n07") - 1.2) / 0.6);
      return { set: plain, state: { draw: (g) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#8a5a2a"); gr.addColorStop(1, "#5a3a1a"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; g.fillRect((i * 37) % W, (i * 91) % H, 3, 3); }
        g.save(); g.translate(W / 2, 760); g.rotate(-0.02); g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(-372, -462, 760, 940); g.fillStyle = "#fbf8f0"; g.fillRect(-380, -470, 760, 940);
        g.fillStyle = "#c82a2a"; g.beginPath(); g.arc(0, -440, 16, 0, 7); g.fill(); g.textAlign = "center"; g.fillStyle = "#1a1a2a"; g.font = "700 46px 'Chakra Petch', sans-serif"; g.fillText("BOYS BASKETBALL", 0, -360); g.font = "700 38px 'Chakra Petch', sans-serif"; g.fillText("FINAL ROSTER", 0, -305);
        const names = ["MARCUS T.", "DEVON R.", "ELI W.", "SAM K.", "JAY", "CHRIS P.", "OMAR B.", "LUKE H.", "NATE G.", "TYLER M."]; g.font = "500 40px 'Chakra Petch', sans-serif"; g.textAlign = "left";
        names.forEach((n, i) => { g.fillStyle = "#2a2a3a"; g.fillText(`${i + 1}.  ${n}`, -250, -200 + i * 62); });
        if (circle > 0) { g.strokeStyle = "#e8323e"; g.lineWidth = 9; g.beginPath(); g.ellipse(-150, -200 + 4 * 62 - 14, 160, 44, -0.05, 0, Math.PI * 2 * circle); g.stroke(); }
        g.restore(); } } };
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
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["SPORTS", "#3dff7a"], ["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["HORROR", "#ff2a5a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/sports/i, /racing/i, /puzzles/i, /horror/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => S[sh.id](lt, sh, t);
  route.sets = { D, bed, cta };
  return route;
}
