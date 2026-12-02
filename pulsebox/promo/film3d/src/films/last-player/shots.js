// LAST PLAYER: every night at 3 AM an arcade machine appears in the same alley, and it isn't plugged in. Maya goes to
// see it. The streetlights die behind her; the security camera turns to watch her. The screen knows her name. The game
// is this alley, with her in it, and something walks in behind her. The high scores are the names on the missing
// posters. Beat it and you can leave. New high score. In the black glass: it's standing right behind her. At 3:01 the
// alley is empty: just her phone in the rain. The next night, in a different alley, her name is at the top.
import * as THREE from "three";
import { createAlley, makeArcade, loadCast, makeActor, clipsFor, restyleMichelle, makeFigure, makePhone } from "../../sets/alley.js";
import { createCta } from "../../sets/cta.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const W = 1080, H = 1920;
const LV = (a, b, k) => a.clone().lerp(b, k);
function aim(cam, pos, look, fov) { cam.position.copy(pos); cam.up.set(0, 1, 0); cam.lookAt(look); if (fov) { cam.fov = fov; cam.updateProjectionMatrix(); } }
function hand(cam, amt, t) { cam.position.x += Math.sin(t * 1.3) * amt + Math.sin(t * 3.1) * amt * 0.35; cam.position.y += Math.cos(t * 1.1) * amt * 0.8 + Math.sin(t * 2.7) * amt * 0.25; }
function shake(cam, amt, t) { cam.position.x += Math.sin(t * 61) * amt; cam.position.y += Math.cos(t * 53) * amt; }

// two-bone aim: point a bone (and its child) at world targets; Mixamo bones point along +Y to their child
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
function aimBone(bone, child, target) {
  bone.updateWorldMatrix(true, false); const p = bone.getWorldPosition(_v.clone()), c = child.getWorldPosition(_v2.clone());
  const cur = c.sub(p).normalize(), want = target.clone().sub(p).normalize();
  const wq = bone.getWorldQuaternion(_q.clone()), d = new THREE.Quaternion().setFromUnitVectors(cur, want);
  const nw = d.multiply(wq), pq = bone.parent.getWorldQuaternion(_q2.clone()).invert(); bone.quaternion.copy(pq.multiply(nw)); bone.updateWorldMatrix(false, true);
}

export async function makeShots(renderer, tl) {
  const A = await createAlley(renderer), cast = await loadCast(); await restyleMichelle(cast.michelle);
  const maya = makeActor(cast.michelle, clipsFor(cast, cast.michelle)), fig = makeFigure(cast), arc = makeArcade(), phone = makePhone(), cta = createCta();
  A.scene.add(maya.root, fig.root, arc.group, phone.group);
  const ARC = V(0.4, 0, -10.5); arc.group.position.copy(ARC);
  const shot = (id) => tl.shots.find((s) => s.id === id), line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const B = maya.bones, cam = A.camera, sc = A.scene;
  const screenW = arc.group.localToWorld(V(0, 1.33, arc.D / 2 - 0.28)), stickW = arc.group.localToWorld(V(-0.16, 1.1, arc.D / 2 - 0.12)), btnW = arc.group.localToWorld(V(0.1, 1.07, arc.D / 2 - 0.15));
  const PLAY = V(0.38, 0, -9.62);   // where she stands to play

  // ---------------------------------------------------------------- the missing posters (the same names as the high scores)
  const NAMES = [["SAM", 1987], ["LUCAS", 1994], ["NINA", 2003], ["ETHAN", 2011], ["ZOE", 2019]];
  const posters = NAMES.map(([n, y], i) => {
    const c = document.createElement("canvas"); c.width = 384; c.height = 512; const g = c.getContext("2d");
    g.fillStyle = ["#e8e2d0", "#ded6c0", "#e4dcc8", "#d8d0bc", "#ece6d6"][i]; g.fillRect(0, 0, 384, 512);
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(90,70,40,${Math.random() * 0.06})`; g.fillRect(Math.random() * 384, Math.random() * 512, 3 + Math.random() * 10, 2 + Math.random() * 6); }
    g.fillStyle = "#b8141c"; g.font = "900 78px Inter, sans-serif"; g.textAlign = "center"; g.fillText("MISSING", 192, 92);
    g.fillStyle = "#8a8a8a"; g.fillRect(92, 118, 200, 220); g.fillStyle = "#5a5a5e"; g.beginPath(); g.arc(192, 205, 48, 0, 7); g.fill(); g.beginPath(); g.ellipse(192, 330, 86, 70, 0, Math.PI, 0); g.fill();
    g.fillStyle = "#1a1a1a"; g.font = "900 64px Inter, sans-serif"; g.fillText(n, 192, 410); g.font = "700 34px Inter, sans-serif"; g.fillText(`LAST SEEN ${y}`, 192, 456); g.font = "600 22px Inter, sans-serif"; g.fillText("NEAR THIS ALLEY · 3 AM", 192, 492);
    // rain streaks and a torn corner
    for (let k = 0; k < 30; k++) { g.fillStyle = "rgba(60,50,30,.08)"; g.fillRect(Math.random() * 384, Math.random() * 300, 4 + Math.random() * 6, 80 + Math.random() * 200); }
    if (i % 2) { g.globalCompositeOperation = "destination-out"; g.beginPath(); g.moveTo(384, 512); g.lineTo(300, 512); g.lineTo(384, 420); g.fill(); g.globalCompositeOperation = "source-over"; }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.56, 8, 8), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, transparent: true, alphaTest: 0.5, envMapIntensity: 0.5 }));
    const pos = m.geometry.attributes.position; for (let k = 0; k < pos.count; k++) pos.setZ(k, Math.sin(pos.getX(k) * 9 + i) * 0.006 + Math.cos(pos.getY(k) * 7) * 0.004); m.geometry.computeVertexNormals();
    m.position.set(4.06, 1.55 + (i % 2) * 0.12 - (i === 4 ? 0.1 : 0), -8.2 - i * 0.62); m.rotation.set(0, -Math.PI / 2, (i - 2) * 0.05); m.receiveShadow = true; sc.add(m); return m;
  });

  // ---------------------------------------------------------------- the screen: a tiny pixel game (160x120, scaled up crisp)
  const low = document.createElement("canvas"); low.width = 160; low.height = 120; const lg = low.getContext("2d"); const SG = arc.screenC.getContext("2d");
  const px = (txt, x, y, col, size = 8, align = "center") => { lg.font = `700 ${size}px monospace`; lg.textAlign = align; lg.textBaseline = "middle"; lg.fillStyle = col; lg.fillText(txt, Math.round(x), Math.round(y)); };
  function sprite(x, y, kind, frame = 0) {   // a little person (Maya: headphones), or it (tall, black, two white eyes), drawn at 2x
    x = Math.round(x); y = Math.round(y); lg.save(); lg.translate(x, y); lg.scale(2, 2); lg.translate(-x, -y);
    if (kind === "maya") { lg.fillStyle = "#2a3a5a"; lg.fillRect(x - 1, y - 2, 3, 4); lg.fillStyle = "#7a4a3a"; lg.fillRect(x - 1, y - 5, 3, 3); lg.fillStyle = "#ff3a5a"; lg.fillRect(x - 2, y - 5, 1, 2); lg.fillRect(x + 2, y - 5, 1, 2); lg.fillStyle = "#1a2030"; lg.fillRect(x - 1, y + 2, 1, 2 + (frame & 1)); lg.fillRect(x + 1, y + 2, 1, 3 - (frame & 1)); }
    else { lg.fillStyle = "#000"; lg.fillRect(x - 2, y - 9, 5, 14); lg.fillRect(x - 1, y - 11, 3, 2); lg.fillStyle = "#e8eaff"; lg.fillRect(x - 1, y - 9, 1, 1); lg.fillRect(x + 1, y - 9, 1, 1); }
    lg.restore();
  }
  function alleyPixels(t, { mayaX = 80, mayaY = 30, it = null, glitch = 0 } = {}) {
    lg.fillStyle = "#0a0a12"; lg.fillRect(0, 0, 160, 120);
    lg.fillStyle = "#221a20"; lg.fillRect(42, 0, 76, 120); for (let i = 0; i < 7; i++) { lg.fillStyle = "rgba(90,110,160,.12)"; lg.fillRect(50 + (i * 23) % 60, (i * 41) % 110, 10 + (i % 3) * 4, 4); }   // the alley floor, puddles
    for (let y = 0; y < 120; y += 6) for (let x = 0; x < 42; x += 8) { lg.fillStyle = (x / 8 + y / 6) % 2 ? "#4a2420" : "#3a1c1a"; lg.fillRect(x + ((y / 6) % 2) * 4, y, 7, 5); lg.fillRect(118 + x + ((y / 6) % 2) * 4, y, 7, 5); }
    for (let i = 0; i < 9; i++) { lg.fillStyle = "rgba(120,150,200,.25)"; const ry = (i * 37 + t * 60) % 120, rx = 44 + (i * 53) % 72; lg.fillRect(rx, ry, 1, 3); }   // rain
    lg.fillStyle = "#3a1aff"; lg.fillRect(74, 14, 12, 9); lg.fillStyle = "#ff3a7a"; lg.fillRect(75, 15, 10, 2); lg.fillStyle = `rgba(150,110,255,${0.25 + 0.1 * Math.sin(t * 8)})`; lg.fillRect(70, 22, 20, 8);   // the arcade
    for (const [lx, ly] of [[44, 30], [44, 70], [44, 108]]) { lg.fillStyle = "#cfe0ff"; lg.fillRect(lx, ly, 2, 2); }
    sprite(mayaX, mayaY, "maya", Math.floor(t * 6));
    if (it) sprite(it.x, it.y, "it");
    if (glitch > 0) for (let i = 0; i < 6; i++) { const y = Math.floor(Math.random() * 120); lg.drawImage(low, 0, y, 160, 3, (Math.random() - 0.5) * 12 * glitch, y, 160, 3); }
  }
  function blit() { SG.imageSmoothingEnabled = false; SG.drawImage(low, 0, 0, 480, 360); arc.screenT.needsUpdate = true; }
  function screen(mode, t, p = {}) {
    lg.fillStyle = "#06040c"; lg.fillRect(0, 0, 160, 120);
    if (mode === "attract") { px("LAST PLAYER", 80, 34, "#ff3a7a", 14); px("HIGH SCORE  999999", 80, 56, "#7a7aa8", 8); if (Math.sin(t * 6) > 0) px("INSERT COIN", 80, 84, "#ffffff", 10); }
    else if (mode === "freeplay") { const n = p.name || "MAYA", k = Math.floor(clamp(p.k ?? 1) * (n.length + 0.99)); px("FREE PLAY", 80, 42, "#7af0ff", 14); px(n.slice(0, k) + (Math.sin(t * 10) > 0 ? "_" : " "), 80, 72, "#ff3a5a", 22); }
    else if (mode === "game") alleyPixels(t, p);
    else if (mode === "scores" || mode === "scoresNext") {
      px("HIGH SCORES", 80, 14, "#ffd23d", 10);
      const rows = mode === "scoresNext" ? [["MAYA", 2026, "999999"], ...NAMES.map(([n, y], i) => [n, y, String(999990 - i * 1111)])] : NAMES.map(([n, y], i) => [n, y, String(999990 - i * 1111)]);
      rows.slice(0, 6).forEach(([n, y, s], i) => { const reveal = clamp((p.k ?? 1) * 7 - i); if (reveal <= 0) return; const top = mode === "scoresNext" && i === 0, col = top ? (Math.sin(t * 8) > -0.3 ? "#ff3a5a" : "#7a1a2a") : "#d8d8f0";
        lg.globalAlpha = reveal; px(`${i + 1}.`, 16, 32 + i * 15, col, 9, "left"); px(n, 34, 32 + i * 15, col, 9, "left"); px(String(y), 92, 32 + i * 15, top ? col : "#8a8aa8", 9, "left"); px(s, 152, 32 + i * 15, col, 9, "right"); lg.globalAlpha = 1; });
    }
    else if (mode === "rules") { px("BEAT THE", 80, 36, "#ffffff", 12); px("HIGH SCORE", 80, 54, "#ffd23d", 14); px("AND YOU", 80, 78, "#ffffff", 12); px("CAN LEAVE.", 80, 96, "#ff3a5a", 14); }
    else if (mode === "play") { alleyPixels(t, p); lg.fillStyle = "rgba(0,0,0,.6)"; lg.fillRect(0, 0, 160, 12); px(`SCORE ${String(Math.floor(p.score)).padStart(6, "0")}`, 4, 6, "#ffffff", 8, "left"); px("HI 999999", 156, 6, "#ffd23d", 8, "right"); }
    else if (mode === "newhigh") { lg.fillStyle = Math.sin(t * 14) > 0 ? "#1a0610" : "#06040c"; lg.fillRect(0, 0, 160, 120); px("NEW", 80, 40, "#ffd23d", 22); px("HIGH SCORE", 80, 70, "#ffffff", 16); px("1000000", 80, 94, "#ff3a5a", 12); }
    blit();
  }

  // ---------------------------------------------------------------- Maya's poses
  // walking (feet on the ground; the root moves along the path), standing, playing (hands on the stick and buttons)
  function mayaWalk(t, pos, yaw, speed = 1) { maya.root.position.copy(pos); maya.root.rotation.set(0, yaw, 0); maya.set({ walk: 1, speed }, t); }
  function mayaStand(t, pos, yaw, w = { idle: 1 }) { maya.root.position.copy(pos); maya.root.rotation.set(0, yaw, 0); maya.set(w, t); }
  function mayaPlay(t, { mash = 0, look = 0, stickX = 0 } = {}) {
    mayaStand(t, PLAY, Math.PI, { idle: 1 }); maya.root.updateMatrixWorld(true);
    const jit = (k) => Math.sin(t * (17 + k)) * 0.012 * mash;
    const lh = stickW.clone().add(V(stickX * 0.03 + jit(1), 0.07, jit(2))), rh = btnW.clone().add(V(0.03 + jit(3), 0.04 + Math.abs(Math.sin(t * 19)) * 0.02 * mash, jit(4)));
    aimBone(B.LeftArm, B.LeftForeArm, LV(B.LeftArm.getWorldPosition(V(0, 0, 0)), lh, 0.5).add(V(-0.12, -0.12, 0.06))); aimBone(B.LeftForeArm, B.LeftHand, lh);
    aimBone(B.RightArm, B.RightForeArm, LV(B.RightArm.getWorldPosition(V(0, 0, 0)), rh, 0.5).add(V(0.12, -0.12, 0.06))); aimBone(B.RightForeArm, B.RightHand, rh);
    B.Head.rotation.y += look; B.Neck.rotation.x += 0.08; maya.root.updateMatrixWorld(true);
  }
  const headW = () => B.Head.getWorldPosition(V(0, 0, 0)).add(V(0, 0.06, 0));

  // ---------------------------------------------------------------- overlays
  const CP = (px, w = 700) => `${w} ${px}px 'Chakra Petch', sans-serif`;
  const pad2 = (n) => String(n).padStart(2, "0");
  function cctvHud(g, label, secs, t, { glitch = 0 } = {}) {
    const hh = Math.floor(secs / 3600), mm = Math.floor(secs / 60) % 60, ss = Math.floor(secs) % 60;
    g.save(); g.font = CP(44); g.fillStyle = "rgba(235,255,240,.92)"; g.shadowColor = "#000"; g.shadowBlur = 6; g.textBaseline = "top";
    g.fillText(label, 60, 140); g.textAlign = "right"; g.fillText(`${pad2(hh)}:${pad2(mm)}:${pad2(ss)}`, W - 60, 140);
    g.font = CP(30); g.fillText("2026-12-02", W - 60, 196); g.textAlign = "left";
    if (Math.sin(t * 4) > -0.2) { g.fillStyle = "#ff2a2a"; g.beginPath(); g.arc(78, 222, 14, 0, 7); g.fill(); g.fillStyle = "rgba(235,255,240,.92)"; g.fillText("REC", 102, 207); }
    if (glitch > 0) { for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.25 * glitch})`; g.fillRect(0, Math.random() * H, W, 4 + Math.random() * 30); } }
    g.restore();
  }
  const slam = (text, t, until, color = "#ffffff", y = 560, px = 120) => ({ text, t, until, color, y, px });
  function glass(g, t) {   // looking into a dead CRT: a smoky tint, the curved edge of the tube, a long highlight, the bezel
    g.save(); g.fillStyle = "rgba(6,8,14,.35)"; g.fillRect(0, 0, W, H);
    const hl = g.createLinearGradient(0, 0, W, H); hl.addColorStop(0.18, "rgba(255,255,255,0)"); hl.addColorStop(0.24, "rgba(220,230,255,.09)"); hl.addColorStop(0.3, "rgba(255,255,255,0)"); g.fillStyle = hl; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(0,0,0,.92)"; g.lineWidth = 120; g.beginPath(); g.roundRect(-20, 120, W + 40, H - 240, 220); g.stroke();
    g.strokeStyle = "rgba(160,170,200,.12)"; g.lineWidth = 4; g.beginPath(); g.roundRect(40, 180, W - 80, H - 360, 180); g.stroke(); g.restore();
  }
  const word = (id, re, s) => wordT(id, re) - s.t0;

  // ---------------------------------------------------------------- the shots
  function scareFrame(u, t) {   // it: right behind her (the whip, the face), then black
    fig.root.position.z = -8.75; fig.root.updateMatrixWorld(true); const fh = fig.bones.Head.getWorldPosition(V(0, 0, 0));
    fig.rim.intensity = 1.2; fig.bones.Head.rotation.z += Math.sin(u * 40) * 0.12 * clamp(1 - u / 0.5); fig.bones.Head.rotation.x -= 0.15 * easeOut(clamp(u / 0.15)); fig.root.updateMatrixWorld(true); const fc = fh.clone().add(V(0, 0.12, -0.04)); aim(cam, fc.clone().add(V(0.05, -0.03, -lerp(0.75, 0.48, easeOut(clamp(u / 0.25))))), fc, 44); shake(cam, 0.02 * clamp(1 - u / 0.6), t);
    return { set: A, post: POST(), fx: { flash: u < 0.07 ? 0.5 : 0, red: u < 0.5 ? 0.12 : 0, vignette: 0.7, black: u > 0.75 ? 1 : 0 } };
  }
  const base = (t, o = {}) => { A.update(t, o); arc.set(t, o.arc || {}); phone.group.visible = !!o.phone; fig.root.visible = !!o.fig; };
  const POST = (o = {}) => ({ ...A.post, ...o });
  const S = {
    "cctv"(lt, s, t) {   // CAM 03, 02:59:58 -> 03:00:00: the machine flickers into the empty alley
      const tA = 1.25, on = lt < tA ? 0 : lt < tA + 0.55 ? (Math.sin((lt - tA) * 70) > 0 ? 1 : 0) : 1;
      base(t, { arc: { on, bright: 1 } }); maya.root.visible = false; screen("attract", t);
      aim(cam, V(3.7, 4.1, 1.2), V(0.2, 0.4, -10), 54);
      return { set: A, post: POST({ grade: { grain: 0.02, cctv: 1 }, ao: null }), fx: { vignette: 0.35 }, state: { draw: (g) => cctvHud(g, "CAM 03 · ALLEY B", 2 * 3600 + 59 * 60 + 58 + Math.min(lt, 99), t, { glitch: lt > tA && lt < tA + 0.55 ? 1 : 0 }) } };
    },
    "cord"(lt, s, t) {   // the plug lying in the wet, the cabinet glowing beyond it
      base(t, { arc: { on: 1 } }); maya.root.visible = false; screen("attract", t);
      const p = arc.group.localToWorld(arc.cordEnd.clone()), k = ease(clamp(lt / s.dur));
      aim(cam, p.clone().add(V(lerp(0.2, 0.16, k), lerp(0.07, 0.06, k), lerp(0.7, 0.55, k))), LV(p, screenW, 0.27), 56); hand(cam, 0.0015, t);
      return { set: A, post: POST({ dof: { focus: cam.position.distanceTo(p), aperture: 0.012, maxblur: 0.014 } }), fx: { vignette: 0.5 } };
    },
    "walk"(lt, s, t) {   // the crane down through the rain; Maya walks in; the lights die behind her
      const L2 = s.L("n02"), L3 = s.L("n03"), tOut1 = word("n03", /^out/i, s), tNext = word("n03", /^next/i, s);
      maya.root.visible = true; screen("attract", t);
      const lampOn = [lt > tOut1 ? (lt < tOut1 + 0.25 ? (Math.sin(lt * 90) > 0 ? 1 : 0) : 0) : 1, lt > tNext ? (lt < tNext + 0.25 ? (Math.sin(lt * 80) > 0 ? 1 : 0) : 0) : 1, 1];
      if (lt < L2 - 0.1) {   // the crane from above the rooftops down to the alley floor
        base(t, { arc: { on: 1 } }); maya.root.visible = false; const k = ease(clamp(lt / (L2 - 0.1)));
        aim(cam, V(lerp(-0.6, 0.5, k), lerp(16, 2.0, k), lerp(9, 4.5, k)), V(0.3, lerp(0, 1.2, k), -10.5), lerp(60, 44, k));
        return { set: A, post: POST(), fx: { vignette: 0.45 } };
      }
      // she walks from the alley mouth toward the machine
      const u = lt - (L2 - 0.1), z = lerp(7.5, -5.5, clamp(u / (s.dur - L2 + 0.1))), p = V(0.15 + Math.sin(u * 0.4) * 0.08, 0, z);
      base(t, { arc: { on: 1 }, lampOn }); mayaWalk(t, p, Math.PI, 1);
      if (lt < L3 - 0.1) { aim(cam, p.clone().add(V(0.5, 0.45, 2.6)), p.clone().add(V(0, 1.2, -3)), 42); hand(cam, 0.006, t); }   // behind her, low
      else { aim(cam, p.clone().add(V(-0.7, 1.35, -3.2)), p.clone().add(V(0, 1.25, 0)), 40); hand(cam, 0.005, t); }   // in front, backing away: the lights behind her
      return { set: A, post: POST({ dof: { focus: cam.position.distanceTo(p) , aperture: 0.004, maxblur: 0.008 } }), fx: { vignette: 0.45 } };
    },
    "cam"(lt, s, t) {   // the camera on the wall turns... to watch her
      const tT = word("n04", /^turned/i, s), tW = word("n04", /^watch/i, s), turn = ease(clamp((lt - tT) / 0.9));
      const z = lerp(-5.5, -8.5, clamp(lt / s.dur)), p = V(0.2, 0, z);
      base(t, { arc: { on: 1 }, lampOn: [0, 0, 1] }); mayaWalk(t, p, Math.PI, 1); screen("attract", t);
      const cm = A.props.cam; cm.rotation.y = -Math.PI / 2 - 0.6 + turn * 0.9; cm.rotation.x = turn * 0.25;
      if (lt < tW - 0.15) { const cw = A.props.cam.getWorldPosition(V(0, 0, 0)).add(V(0, 0.1, 0)); aim(cam, cw.clone().add(V(-0.62, -0.12, 0.5)), cw, 26); hand(cam, 0.0015, t); return { set: A, post: POST({ dof: { focus: 0.8, aperture: 0.01, maxblur: 0.012 } }), exposure: 1.4, fx: { vignette: 0.5 } }; }
      aim(cam, V(3.9, 3.3, -1.0), p.clone().add(V(0, 0.9, 0)), 50);
      return { set: A, post: POST({ grade: { grain: 0.02, cctv: 1 }, ao: null }), fx: { vignette: 0.35 }, state: { draw: (g) => cctvHud(g, "CAM 03 · ALLEY B", 3 * 3600 + 7 * 60 + lt, t) } };
    },
    "arcade"(lt, s, t) {   // INSERT COIN; she has none; FREE PLAY... MAYA
      const tCh = word("n06", /^changed/i, s), tM = word("n06", /^maya/i, s);
      base(t, { arc: { on: 1 }, lampOn: [0, 0, 1] });
      const arrive = clamp(lt / 1.2); if (arrive < 1) mayaWalk(t, LV(V(0.3, 0, -8.6), PLAY, arrive), Math.PI, 0.8); else mayaStand(t, PLAY, Math.PI);
      if (lt < tCh) screen("attract", t); else screen("freeplay", t, { k: clamp((lt - tM + 0.1) / 0.6) * (lt > tM - 0.1 ? 1 : 0) + (lt > tM - 0.1 ? 0 : 0) });
      if (lt < tCh) { aim(cam, V(1.3, 1.62, -9.0), screenW.clone().add(V(-0.05, -0.03, 0)), 34); hand(cam, 0.003, t); return { set: A, post: POST({ dof: { focus: cam.position.distanceTo(screenW), aperture: 0.004, maxblur: 0.01 } }), fx: { vignette: 0.5 } }; }
      // her face lit by the screen (the glasses catch it)
      const hp = headW(), k = ease(clamp((lt - tCh) / (s.dur - tCh)));
      aim(cam, LV(V(-0.5, 1.66, -10.1), V(-0.42, 1.64, -10.02), k), hp, 30); hand(cam, 0.002, t);
      return { set: A, post: POST({ dof: { focus: cam.position.distanceTo(hp), aperture: 0.006, maxblur: 0.012 } }), fx: { vignette: 0.55 }, state: { slams: lt > tM ? [slam("\"FREE PLAY... MAYA.\"", s.t0 + tM, s.t1, "#ff4a6a", 1180, 80)] : [] } };
    },
    "game"(lt, s, t) {   // the game is this alley; she moves; something walks in behind her; it's closer
      const isN11 = s.lines[0].id === "n11", L8 = s.L("n08"), L9 = s.L("n09"), tB = s.lines.some((l) => l.id === "n09") ? word("n09", /^behind/i, s) : 99;
      base(t, { arc: { on: 1 }, lampOn: [0, 0, 1] });
      const moveK = !isN11 && lt > L8 ? Math.sin((lt - L8) * 3) : 0;
      mayaPlay(t, { stickX: moveK });
      const itY = isN11 ? lerp(78, 58, clamp(lt / s.dur)) : lt > L9 ? lerp(124, 96, clamp((lt - L9) / 2.4)) : null;
      screen("game", t, { mayaX: 80 + moveK * 6, mayaY: 30, it: itY !== null ? { x: 80, y: itY } : null, glitch: isN11 ? 0.3 : 0 });
      arc.stick.rotation.z = -moveK * 0.35;
      if (!isN11 && lt < L8 - 0.1) {   // from her face around to the screen over her shoulder
        const k = ease(clamp(lt / (L8 - 0.1))); aim(cam, LV(V(1.25, 1.66, -10.05), V(1.05, 1.62, -9.2), k), LV(headW(), screenW, k), lerp(32, 30, k));
        return { set: A, post: POST({ dof: { focus: cam.position.distanceTo(screenW), aperture: 0.004, maxblur: 0.01 } }), fx: { vignette: 0.5 } };
      }
      if (!isN11 && lt < L9 - 0.1) {   // her hand on the stick
        aim(cam, V(-0.25, 1.35, -9.55), stickW.clone().add(V(0, 0.05, 0)), 30); hand(cam, 0.002, t);
        return { set: A, post: POST({ dof: { focus: cam.position.distanceTo(stickW), aperture: 0.008, maxblur: 0.014 } }), fx: { vignette: 0.5 } };
      }
      // straight at the screen: the pixel alley fills the frame
      maya.root.visible = false; const push = ease(clamp((lt - (isN11 ? 0 : L9)) / 2.5)); aim(cam, screenW.clone().add(V(0, 0.05 - push * 0.02, lerp(1.05, 0.85, push))), screenW, 30); hand(cam, 0.0015, t); if (isN11) shake(cam, 0.0015, t);
      return { set: A, post: POST({ ao: null }), fx: { vignette: 0.6, chroma: isN11 && Math.sin(t * 20) > 0.7 ? 0.25 : 0 }, state: { slams: lt > tB ? [slam("RIGHT BEHIND HER.", s.t0 + tB, s.t1, "#ff4a6a", 1180, 80)] : [] } };
    },
    "look"(lt, s, t) {   // she turns around: nobody; a rat bolts past her feet
      const tT = word("n10", /^turned/i, s), tN = word("n10", /^nobody/i, s), turn = ease(clamp((lt - tT + 0.2) / 0.5));
      base(t, { arc: { on: 1 }, lampOn: [0, 0, 1] }); screen("game", t, { it: { x: 80, y: 88 } });
      mayaStand(t, PLAY, Math.PI + turn * Math.PI * 0.95, { idle: 1 }); B.Head.rotation.y += turn * 0.15;
      const rat = A.props.rat, rk = clamp((lt - tN - 0.2) / 0.55); rat.visible = rk > 0 && rk < 1; rat.position.set(lerp(-1.6, 2.4, rk), 0, -8.8); rat.rotation.y = Math.PI / 2;
      if (lt < tN - 0.05) { const hp = headW(); aim(cam, V(0.85, 1.62, -8.35), hp, 34); hand(cam, 0.003, t); return { set: A, post: POST({ dof: { focus: cam.position.distanceTo(hp), aperture: 0.006, maxblur: 0.012 } }), fx: { vignette: 0.55 } }; }
      // her view: the empty alley in the rain, the dead lights, the steam; the rat
      aim(cam, V(0.4, 1.55, -9.4), V(-0.2, 1.1, 3), 46); hand(cam, 0.006, t); if (rk > 0 && rk < 0.4) shake(cam, 0.01 * (1 - rk / 0.4), t);
      return { set: A, post: POST(), exposure: 1.35, fx: { vignette: 0.6 } };
    },
    "score"(lt, s, t) {   // the high scores (names and years); the rule
      const isRule = s.lines[0].id === "n14";
      base(t, { arc: { on: 1 }, lampOn: [0, 0, 1] }); mayaPlay(t, {});
      if (isRule) screen("rules", t); else screen("scores", t, { k: clamp((lt - word("n12", /^names/i, s) + 0.2) / 2.2) });
      maya.root.visible = false; const push = ease(clamp(lt / s.dur)); aim(cam, screenW.clone().add(V(0.02, 0.05, lerp(1.12, 0.98, push))), screenW, 30); hand(cam, 0.0015, t);
      return { set: A, post: POST({ ao: null }), fx: { vignette: 0.6 } };
    },
    "posters"(lt, s, t) {   // the same names on the missing posters on the wall
      base(t, { arc: { on: 1 }, lampOn: [0, 0, 1] }); mayaPlay(t, {}); screen("scores", t);
      const k = ease(clamp(lt / s.dur)); aim(cam, V(3.1, lerp(1.62, 1.55, k), lerp(-7.7, -10.5, k)), V(4.06, 1.6, lerp(-8.3, -10.9, k)), 40); hand(cam, 0.002, t);
      return { set: A, post: POST({ dof: { focus: 1.05, aperture: 0.006, maxblur: 0.01 } }), fx: { vignette: 0.55 } };
    },
    "play"(lt, s, t) {   // faster; it gets closer; NEW HIGH SCORE
      const L16 = s.L("n16"), tF = word("n15", /^faster/i, s);
      base(t, { arc: { on: 1 }, lampOn: [0, 0, 1] });
      const prog = clamp(lt / L16), score = 999999 * Math.pow(prog, 0.7) * 0.995;
      mayaPlay(t, { mash: lt > tF ? 1 : 0.4, stickX: Math.sin(t * 9) });
      if (lt < L16 - 0.05) screen("play", t, { score, mayaX: 80 + Math.sin(t * 9) * 8, mayaY: 30, it: { x: 80, y: lerp(70, 38, prog) }, glitch: prog > 0.7 ? 0.4 : 0 }); else screen("newhigh", t);
      arc.stick.rotation.z = -Math.sin(t * 9) * 0.35;
      const cut = Math.floor(lt / 0.6) % 3;
      if (lt >= L16 - 0.05) { maya.root.visible = false; aim(cam, screenW.clone().add(V(0, 0.05, 1.08)), screenW, 30); }
      else if (cut === 0) { const hp = headW(); aim(cam, V(-0.45, 1.64, -10.05), hp, 32); shake(cam, 0.002, t); }
      else if (cut === 1) { aim(cam, V(-0.2, 1.32, -9.5), stickW, 32); shake(cam, 0.002, t); }
      else { maya.root.visible = false; aim(cam, screenW.clone().add(V(0.05, 0.05, 0.75)), screenW, 32); }
      return { set: A, post: POST({ dof: { focus: 0.8, aperture: 0.005, maxblur: 0.01 } }), fx: { vignette: 0.6, flash: lt > L16 && lt < L16 + 0.08 ? 0.12 : 0 }, state: { slams: lt > tF ? [slam("FASTER.", s.t0 + tF, s.t0 + L16 - 0.1, "#ffffff", 1180, 90)] : [] } };
    },
    "reflect"(lt, s, t) {   // the screen goes black: in the glass, her face... and it, right behind her; the scare
      const tS = word("n17", /^saw/i, s), l17 = line("n17"), scare = l17.t + l17.edur - s.t0 + 0.08;
      base(t, { arc: { on: 1, off: 1 }, lampOn: [0, 0, 1], fig: true }); screen("newhigh", t);
      mayaPlay(t, {}); const hp = headW();
      fig.root.position.set(0.55, 0, -8.55); fig.root.rotation.set(0, Math.PI, 0); fig.set({ idle: 1 }, t * 0.3);
      if (lt < scare) {   // the reflection: seen from behind the glass, mirrored, dark and glassy
        const k = ease(clamp(lt / scare)); aim(cam, screenW.clone().add(V(0.02, 0.06, -0.08)), LV(hp, hp.clone().add(V(0.08, 0.15, 0.6)), clamp((lt - tS) / 1.4)), lerp(44, 36, k));
        fig.root.visible = lt > tS - 0.4; fig.rim.intensity = 0.6 * clamp((lt - tS + 0.4) / 0.6);
        return { set: A, post: POST({ dof: { focus: cam.position.distanceTo(hp), aperture: 0.004, maxblur: 0.008 }, grade: { grain: 0.04, ca: 1.2, warm: 0.1 } }), exposure: 0.5, fx: { mirror: true, vignette: 0.85 }, state: { draw: (g) => glass(g, t) } };
      }
      return scareFrame(lt - scare, t);
    },
    "after"(lt, s, t) {   // the scare spills over the cut; then 03:01: the alley is empty. Just her phone, face down in the rain.
      const l17 = line("n17"), u0 = s.t0 + lt - (l17.t + l17.edur + 0.08); if (u0 < 0.85) { base(t, { arc: { on: 1, off: 1 }, lampOn: [0, 0, 1], fig: true }); mayaPlay(t, {}); fig.root.position.set(0.55, 0, -8.55); fig.root.rotation.set(0, Math.PI, 0); fig.set({ idle: 1 }, t * 0.3); return scareFrame(u0, t); }
      const lt2 = lt;

      base(t, { arc: { on: 0 }, lampOn: [0, 0, 1], phone: true }); maya.root.visible = false; phone.group.position.set(0.5, 0.002, -9.4); phone.group.rotation.y = 0.4;
      const L2 = word("n18", /^phone/i, s);
      if (lt < L2 - 0.2) { aim(cam, V(3.7, 4.1, 1.2), V(0.2, 0.4, -10), 54); return { set: A, post: POST({ grade: { grain: 0.02, cctv: 1 }, ao: null }), fx: { vignette: 0.35, black: clamp(1 - (lt - 1.05) / 0.45) }, state: { draw: (g) => cctvHud(g, "CAM 03 · ALLEY B", 3 * 3600 + 60 + lt, t) } }; }
      const p = phone.group.position, k = ease(clamp((lt - L2 + 0.2) / (s.dur - L2 + 0.2)));
      aim(cam, p.clone().add(V(lerp(0.5, 0.3, k), lerp(0.2, 0.12, k), lerp(0.45, 0.3, k))), p, 34); hand(cam, 0.002, t);
      return { set: A, post: POST({ dof: { focus: cam.position.distanceTo(p), aperture: 0.012, maxblur: 0.014 } }), fx: { vignette: 0.55 } };
    },
    "next"(lt, s, t) {   // tonight: a different alley (by the fence, the factory side); the machine flickers in; MAYA at the top
      const tA = 1.0, on = lt < tA ? 0 : lt < tA + 0.5 ? (Math.sin((lt - tA) * 70) > 0 ? 1 : 0) : 1, L20 = s.L("n20");
      arc.group.position.set(-1.5, 0, -21.5); base(t, { arc: { on }, lampOn: [0, 0, 0], secOn: 0.6, fireOn: 0 }); maya.root.visible = false; phone.group.visible = false;
      if (lt < L20 - 0.1) { screen("attract", t); aim(cam, V(-4.2, 4.3, -15.0), V(-1.2, 0.4, -22.5), 50);
        return { set: A, post: POST({ grade: { grain: 0.02, cctv: 1 }, ao: null }), fx: { vignette: 0.35 }, state: { draw: (g) => cctvHud(g, "CAM 07 · ALLEY F", 2 * 3600 + 59 * 60 + 59 + lt, t, { glitch: lt > tA && lt < tA + 0.5 ? 1 : 0 }) } }; }
      screen("scoresNext", t, { k: clamp((lt - L20) / 0.8) }); const sw = arc.group.localToWorld(V(0, 1.33, arc.D / 2 - 0.28)), k = ease(clamp((lt - L20) / (s.dur - L20)));
      aim(cam, sw.clone().add(V(0.0, lerp(0.06, 0.08, k), lerp(1.15, 0.92, k))), sw.clone().add(V(-0.02, lerp(0, 0.04, k), 0)), 30);
      return { set: A, post: POST({ ao: null }), fx: { vignette: 0.6 } };
    },
    "cta"(lt, s, t) {
      const L = s.L("n91"), popK = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
      const k = ease(clamp(lt / s.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    },
  };
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["RACING", "#ff3df0"], ["PUZZLES", "#4fa8ff"], ["SPORTS", "#3dff7a"], ["HORROR", "#ff4a4a"]], t17: a.t, tFree: wt(a, /^tons|free/i), genres: [/racing/i, /puzzles/i, /sports/i, /horror/i].map((re) => wt(a, re)), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => { maya.root.visible = true; A.props.rat.visible = false; arc.group.position.copy(ARC); A.props.cam.rotation.set(0, -Math.PI / 2 - 0.6, 0); return S[sh.id](lt, sh, t); };
  route.sets = { A, cta };
  return route;
}
