// THE PING (Deep Signal). Horror. Cold open: total black, one ping, and the sonar shows something huge coiled right
// around you; then its eye, at the glass. "Every ping shows you the way. It also shows you... to it." The Halcyon went
// into a cave three hundred meters down; the crew was lost, but they left logs (the black box readouts from the game:
// day four, long, slow, very big; day six, every time we ping it comes closer, it is learning the sound). Now you're
// down there in Halcyon II: blind, or heard. Ping: something at the edge. Ping: closer. So you go dark. Silence. A
// scrape along the hull (that isn't rock), a flank sliding past the viewport, long, slow, very big. One flare: the light
// shows it right in front of you, and it recoils. The last log ("keep quiet, keep moving, and when the screen goes
// red...") is cut off as the screen goes red. A ping you didn't send. It learned the sound. The last thing on the scope
// was an eye. Silence... and it hits the glass. Would you ping?
import * as THREE from "three";
import { createAbyss } from "../../sets/abyss.js";
import { createScope, bodyAlong, SEG_R } from "./scope.js";
import { V, clamp, lerp, ease, easeOut, smooth, aim, hand, shake } from "../../sets/kit.js";

const TAU = Math.PI * 2, UP = V(0, 1, 0);
const LOGS = {   // deep-signal.js LOGS[2], [3], [11]
  4: ["◉ BLACK BOX · HALCYON · 3/12", "Day 4. Something on the passive array. Long, slow, very big. Lin says it is a current. Currents do not change direction."],
  6: ["◉ BLACK BOX · HALCYON · 4/12", "Day 6. We stopped pinging. Every time we ping, it comes closer. It is learning the sound."],
  18: ["◉ BLACK BOX · HALCYON · 12/12", "Day 18. Last entry. We are going deeper. If you follow us: keep quiet, keep moving, and when the screen goes red, do not stop."],
};

export async function makeShots(renderer, tl) {
  const scope = createScope(1024), scopeTex = new THREE.CanvasTexture(scope.canvas); scopeTex.colorSpace = THREE.SRGBColorSpace; scopeTex.anisotropy = 8;
  const A = await createAbyss(renderer, scopeTex), cam = A.camera, { S, C, beast, cave } = A;
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordT = (id, re) => { const l = line(id); return (l.words.find((w) => re.test(w.w)) || l.words[l.words.length - 1]).t; };
  const word = (id, re, s) => wordT(id, re) - s.t0;

  // ---------------------------------------------------------------- where things are
  const SUB_U = 0.42, subP = cave.path.getPointAt(SUB_U).add(V(0, -1.5, 0)), subF = cave.path.getTangentAt(SUB_U).setY(0).normalize();
  const place = (o, p, f) => { o.position.copy(p); o.lookAt(p.clone().sub(f)); o.updateMatrixWorld(true); };   // our objects face -z
  const subSide = new THREE.Vector3().crossVectors(subF, UP).normalize();
  place(S.sub, subP, subF);
  const W = (x, y, z) => S.sub.localToWorld(V(x, y, z));   // sub-local to world
  const CB = (x, y, z) => C.cab.localToWorld(V(x, y, z));   // cabin-local to world
  const seat = () => CB(0, 0.12, 0.3), winC = () => CB(0, 0, C.wz);
  // the CRT: its centre, its normal (toward the seat) and its up
  const crtW = () => { C.crt.updateMatrixWorld(true); const c = C.crt.localToWorld(V(0, 0, 0.012)), n = C.crt.localToWorld(V(0, 0, 1)).sub(C.crt.localToWorld(V(0, 0, 0))).normalize(), u = C.crt.localToWorld(V(0, 1, 0)).sub(C.crt.localToWorld(V(0, 0, 0))).normalize(); return { c, n, u }; };
  function crtCam(d, fov, shift = 0, side = 0, tilt = 0) { const { c, n, u } = crtW(), r = new THREE.Vector3().crossVectors(u, n);
    cam.position.copy(c).addScaledVector(n, d).addScaledVector(u, tilt * d).addScaledVector(r, side * d); cam.up.copy(u); cam.lookAt(c.clone().addScaledVector(u, -shift)); cam.fov = fov; cam.updateProjectionMatrix(); }

  // ---------------------------------------------------------------- the stalker's poses
  const SEG = 1.75;   // metres between segments
  // a line of segments following a path function of arc length (head at s0, body trailing)
  const along = (fn, s0) => Array.from({ length: 26 }, (_, j) => fn(s0 + j * SEG));
  // put eye k's centre at `at`, its gaze toward `from`; the body trails back behind the head
  function eyeAt(k, at, from, upw = UP, pts = null, o = {}) {
    const e = beast.eyes[k], el = e.piv.position.clone(), dl = V(0, 0, -1).applyQuaternion(e.piv.quaternion);
    const gz = from.clone().sub(at).normalize(), uw = upw.clone().addScaledVector(gz, -upw.dot(gz)).normalize(), sw = new THREE.Vector3().crossVectors(gz, uw);
    const ul = V(0, 1, 0).addScaledVector(dl, -dl.y).normalize(), sl = new THREE.Vector3().crossVectors(dl, ul);
    const Mw = new THREE.Matrix4().makeBasis(sw, uw, gz), Ml = new THREE.Matrix4().makeBasis(sl, ul, dl), Q = new THREE.Quaternion().setFromRotationMatrix(Mw.multiply(Ml.transpose()));
    const hp = at.clone().sub(el.applyQuaternion(Q)), back = V(0, 0, 1).applyQuaternion(Q), side = V(1, 0, 0).applyQuaternion(Q);
    const P = pts || Array.from({ length: 26 }, (_, j) => hp.clone().addScaledVector(back, 0.6 + j * SEG).addScaledVector(side, Math.sin(j * 0.35 + (o.t || 0) * 0.4) * j * 0.25).add(V(0, -j * 0.15, 0)));
    beast.pose(P, o); beast.head.position.copy(hp); beast.head.quaternion.copy(Q); beast.head.updateMatrixWorld(true);
  }
  const hideBeast = () => { beast.grp.visible = false; };
  // the eye, close, at the glass (looking in at the seat), lit red from the cabin and cold from above
  function cu(at, open, t, mouth) { const E = A.eyeCU; E.grp.visible = true; E.grp.position.copy(at); E.grp.lookAt(seat()); E.grp.updateMatrixWorld(true); E.set(open, t, mouth);
    A.key.position.copy(at).add(V(0, 3, 0)).addScaledVector(subF, -0.5); A.key.target.position.copy(at); A.key.target.updateMatrixWorld(); A.key.intensity = 4; A.key.color.setHex(0x8fbcd8); A.key.angle = 0.7; A.key.distance = 12; }
  const showBeast = () => { beast.grp.visible = true; };

  // ---------------------------------------------------------------- the scope's state per shot
  let scopeState = null;
  const drawScope = (st) => { scopeState = st; };
  function renderScope() {
    if (!scopeState) return; scope.draw(scopeState);
    if (scopeState.collapse) {   // the CRT switching off: the picture squashes to a line, then a dot
      const k = scopeState.collapse, g = scope.canvas.getContext("2d"), tmp = renderScope.tmp ||= document.createElement("canvas"); tmp.width = tmp.height = 1024; const tg = tmp.getContext("2d"); tg.clearRect(0, 0, 1024, 1024); tg.drawImage(scope.canvas, 0, 0);
      g.fillStyle = "#020504"; g.fillRect(0, 0, 1024, 1024); const sy = Math.max(0.004, 1 - k / 0.5), sx = k < 0.5 ? 1 : Math.max(0.0, 1 - (k - 0.5) / 0.45);
      g.save(); g.translate(512, 512); g.scale(sx, sy); g.globalCompositeOperation = "lighter"; if (k > 0.3) { g.fillStyle = `rgba(200,255,225,${(1 - k) * 2})`; g.fillRect(-512, -40, 1024, 80); } else g.drawImage(tmp, -512, -512); g.restore();
      if (k >= 0.95 && k < 1.6) { const a = clamp(1 - (k - 0.95) / 0.65); const gr = g.createRadialGradient(512, 512, 0, 512, 512, 40); gr.addColorStop(0, `rgba(220,255,235,${a})`); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(470, 470, 84, 84); }
    }
    scopeTex.needsUpdate = true;
  }
  const coverPose = () => bodyAlong((u, j) => { const a = 2.75 - j * 0.2, r = 105 + j * 7; return [Math.cos(a) * r, Math.sin(a) * r]; });   // the game's cover: coiled round the sub
  const bodyHit = (pts, t0, x0 = 0, y0 = 0) => { let md = 1e9; for (const q of pts) md = Math.min(md, Math.hypot(q.x - x0, q.y - y0) - q.r); return t0 + Math.max(0, md) / 860; };
  const ghost = (t, tHit) => (t < tHit ? 0 : clamp(1 - (t - tHit) / 3));

  // ---------------------------------------------------------------- lights and looks
  const POST = (o = {}) => ({ grade: { grain: 0.07, ca: 1.3, warm: -0.2, ...(o.grade || {}) }, ...(o.dof ? { dof: o.dof } : {}) });
  const EXT = (o = {}) => POST({ grade: { water: 0.45, ...(o.grade || {}) }, ...o });
  function inside({ red = 0.5, crt = 1, fill = 0.0, leds = 1, ext = false } = {}) {   // the cabin's own light
    S.ext.visible = ext; C.cab.visible = true; C.red.intensity = 4.5 * red; C.bulb.material.color.setRGB(clamp(red * 1.4), 0.08 * red, 0.04 * red); C.redGlow.material.opacity = clamp(red * 1.2);
    C.crtLight.intensity = 0.45 * crt; C.scr.material.color.setScalar(clamp(0.15 + crt * 0.85) * 1.25); C.fill.intensity = fill; C.leds.forEach((m, i) => (m.visible = i / C.leds.length < leds));
  }
  function base(t, o = {}) {   // reset everything a shot may have changed
    S.sub.visible = true; S.ext.visible = true; C.cab.visible = true; A.old.sub.visible = false; A.box.visible = false; A.lamps(0); A.old.lamps.forEach((l) => (l.L.intensity = 0)); A.old.beams.forEach((b) => (b.visible = false));
    A.flareAt(V(0, -999, 0), 0, t); A.spill.intensity = 0; A.key.intensity = 0; A.key.color.setHex(0xbfe8ff); A.hemi.intensity = 0.05; A.moon.intensity = 0; A.ping(null, null); A.ping(null, null, { red: true });
    C.cracks.material.opacity = 0; A.eyeCU.grp.visible = false; inside({ red: 0.4 }); showBeast(); beast.grp.visible = false; A.cave.tube.visible = true;
    scopeState = null; A.update(t, o);
  }
  const FX = (o = {}) => ({ vignette: 0.6, ...o });

  // ---------------------------------------------------------------- the shots
  const SH = {
    hook(lt, s, t) {
      const L1 = s.L("h01"), L2 = s.L("h02"), tTo = word("h02", /^to$/i, s);
      if (lt < 1.3) {   // the scope, in the dark: one ping, and the outline of something coiled right round you
        base(t); inside({ red: 0.25, crt: 1, leds: 0.3 }); const pts = coverPose(), tp = 0.45, tHit = bodyHit(pts, tp), al = ghost(lt, tHit) * (lt > tHit ? 1 : 0);
        drawScope({ t: lt, pings: [{ t0: tp }], body: { pts, a: Math.atan2(-pts[0].y, -pts[0].x) - 0.6, al: lt > tHit ? Math.max(al, 0.9) : 0 }, tear: lt > tHit ? clamp(1 - (lt - tHit) / 0.8) * 0.9 + 0.15 : 0, red: lt > tHit ? 0.6 : 0, status: lt > tHit ? ["HUNTING", "#ff5a4a"] : ["CALM", "#7dffc0"], range: lt > tHit ? "RANGE 9 m" : "RANGE  ---", rangeCol: lt > tHit ? "#ff5a4a" : "#5f8277", bearing: lt > tHit ? 2.75 : null, sweep: lt * 2.1 - 1.2, flash: lt > tHit && lt < tHit + 0.06 ? 0.5 : 0 });
        crtCam(0.98, 50, 0.09, 0, 0); if (lt > tHit) shake(cam, 0.006 * clamp(1 - (lt - tHit) / 0.6), t); hand(cam, 0.002, t);
        return { set: A, exposure: 1.1, post: POST(), fx: FX({ vignette: 0.75, flash: lt > tHit && lt < tHit + 0.05 ? 0.25 : 0 }) };
      }
      if (lt < 2.3) {   // the viewport: the ping's light runs out over an eye pressed to the glass
        const u = lt - 1.3; base(t); inside({ red: 0.35, crt: 0.5, leds: 0 }); S.ext.visible = false;
        const at = winC().addScaledVector(subF, 2.3).add(V(0.05, 0.0, 0)); cu(at, lerp(0.35, 1, easeOut(clamp(u / 0.3))), t, 0);
        A.ping(winC(), 0.25 + u * 0.6, { speed: 5, life: 2.5, gain: 0.25 }); A.spill.position.copy(winC().addScaledVector(subF, 0.5)); A.spill.intensity = 1.0;
        const s0 = seat(), k = easeOut(clamp(u / 1)); cam.position.copy(s0.clone().lerp(winC(), lerp(0.25, 0.42, k))); cam.up.copy(UP); cam.lookAt(at); cam.fov = 44; cam.updateProjectionMatrix(); shake(cam, 0.004 * clamp(1 - u / 0.5), t);
        A.update(t, { fog: 0.05 });
        return { set: A, exposure: 1.05, post: POST(), fx: FX({ vignette: 0.85, flash: u < 0.05 ? 0.3 : 0, black: lt > 2.18 ? 1 : 0 }) };
      }
      if (lt < L1 - 0.05) { base(t); drawScope(null); return { set: A, exposure: 0, post: POST(), fx: FX({ black: 1 }) }; }
      // outside, far above: the tiny sub in the black tunnel. A ping runs out over the rock... and the second shows what is round it
      base(t, { fog: 0.012, snowBase: 0.02 }); inside({ red: 0.5, ext: true }); A.lamps(0.5); A.hemi.intensity = 0.15;
      const t2 = Math.max(L2 + 0.2, tTo - 0.4), second = lt >= t2, pt = second ? lt - t2 : lt - (L1 - 0.05);
      A.ping(subP, pt, { speed: 26, life: 3.6, gain: 1.3 });
      if (second) {   // it, coiled in the tunnel round the sub, head lifting toward it
        showBeast(); const c = subP.clone(), pts = Array.from({ length: 26 }, (_, j) => { const a = 1.2 + j * 0.42 + t * 0.02, r = 7.5 + j * 0.25; return c.clone().addScaledVector(subSide, Math.cos(a) * r).addScaledVector(subF, Math.sin(a) * r * 1.4 - 2).add(V(0, -2.5 + Math.sin(j * 0.6) * 1.5 + j * 0.12, 0)); });
        beast.pose(pts, { t, open: 1, glow: 1, jaw: 0.2 });
      }
      const k = ease(clamp(lt / s.dur)), cp = subP.clone().addScaledVector(subF, lerp(-3, -1, k)).add(V(0, lerp(70, 60, k), 0));
      cam.position.copy(cp); cam.up.copy(subF); cam.lookAt(subP.clone().addScaledVector(subF, 1)); cam.fov = 38; cam.updateProjectionMatrix(); hand(cam, 0.03, t);
      A.update(t, { fog: 0.012, snowBase: 0.02 });
      return { set: A, exposure: 1.4, post: EXT(), fx: FX({ vignette: 0.65 }) };
    },
    mouth(lt, s, t) {   // the first Halcyon, lamps on, gliding into the black mouth of the cave
      base(t); S.sub.visible = false; const o = A.old, k = clamp(lt / s.dur), m0 = cave.path.getPointAt(0), f0 = cave.path.getTangentAt(0).setY(0).normalize();
      o.sub.visible = true; const p = m0.clone().addScaledVector(f0, lerp(-22, -6, k)).add(V(0, -2.5 - k * 1.5, 0)); place(o.sub, p, f0.clone().add(V(0, -0.08, 0)).normalize());
      o.lamps.forEach((l) => (l.L.intensity = 1100)); o.beams.forEach((b) => { b.visible = true; b.material.uniforms.k.value = 0.4; });
      const cp = m0.clone().addScaledVector(f0, lerp(-58, -52, k)).add(V(10, -7, 0)); aim(cam, cp, m0.clone().add(V(0, -1, 0)).addScaledVector(f0, 2), 46); hand(cam, 0.04, t);
      A.hemi.intensity = 1.2; A.moon.intensity = 14;
      A.update(t, { fog: 0.014, cones: [o.lamps[0].L, o.lamps[1].L], snowBase: 0.015 });
      return { set: A, exposure: 1.5, post: EXT(), fx: FX({ vignette: 0.6 }) };
    },
    box(lt, s, t) {   // our lamp finds a black box in the rocks, its red light still blinking
      base(t); S.sub.visible = false; A.box.visible = true; const bp = cave.path.getPointAt(0.3).add(V(3, -8.2, 0)); A.box.position.copy(bp); A.box.rotation.set(0.25, 0.6, -0.18);
      const k = ease(clamp(lt / s.dur)), cp = bp.clone().add(V(lerp(1.6, 1.1, k), lerp(0.9, 0.65, k), lerp(2.2, 1.5, k)));
      A.key.position.copy(cp).add(V(0.4, 0.7, 0.4)); A.key.target.position.copy(bp).add(V(lerp(-0.6, 0, easeOut(clamp(lt / 0.9))), 0, 0)); A.key.target.updateMatrixWorld(); A.key.intensity = 9; A.key.angle = 0.42; A.key.distance = 25;
      aim(cam, cp, bp.clone().add(V(0, 0.05, 0)), 40); hand(cam, 0.01, t);
      A.update(t, { fog: 0.06, cones: [A.key], snowBase: 0.01 });
      return { set: A, exposure: 1.35, post: EXT({ dof: { focus: cp.distanceTo(bp), aperture: 0.012, maxblur: 0.012 } }), fx: FX({ vignette: 0.6 }) };
    },
    log4(lt, s, t) { return logShot(lt, s, t, 4, { push: [1.0, 0.9] }); },
    log6(lt, s, t) {
      const tL = 0.15 + LOGS[6][1].indexOf("learning") / 42;   // when the readout types "learning"
      return logShot(lt, s, t, 6, { push: [0.98, 0.88], extra: (st) => { if (lt > tL) { st.bearing = 0.9; st.bearingW = 0.12; } } });
    },
    you(lt, s, t) {   // the cabin, from the seat: the black viewport, the green scope, the red lamp. Blind... or heard.
      base(t); const tB = word("n06", /^blind/i, s), tH = word("n06", /^heard/i, s); inside({ red: 0.55, crt: 1, fill: 0.15 });
      drawScope({ t: t, pings: [{ t0: t - 3 }], mem: 0.12, status: ["CALM", "#7dffc0"], range: "RANGE  ---", rangeCol: "#5f8277", depth: "0300.4 m", power: lt > tB && lt < tH - 0.1 ? 0.35 : 1 });
      const k = ease(clamp(lt / s.dur)), sp = seat().add(V(0, 0.02, 0)); cam.position.copy(sp).lerp(winC(), lerp(0.0, 0.18, k)); cam.up.copy(UP); cam.lookAt(winC().add(V(0, -0.2, 0))); cam.fov = 72; cam.updateProjectionMatrix(); hand(cam, 0.003, t);
      A.update(t, { fog: 0.05 });
      return { set: A, exposure: 1.3, post: POST(), fx: FX({ vignette: 0.7 }) };
    },
    ping1(lt, s, t) { return pingShot(lt, s, t, 1); },
    ping2(lt, s, t) { return pingShot(lt, s, t, 2); },
    dark(lt, s, t) {   // engine off: the scope collapses to a dot, the panel lights die, the red lamp sinks low
      base(t); const tS = word("n09", /^stop/i, s), tO = word("n09", /^off/i, s), tB = word("n09", /^black/i, s);
      const col = clamp((lt - tS) / 0.55), led = 1 - clamp((lt - tO) / 0.6), red = lerp(0.55, 0.16, clamp((lt - tB + 0.1) / 0.6));
      inside({ red, crt: 1 - col * 0.9, leds: led, fill: 0.1 * led });
      drawScope({ t: lt + 5, pings: [{ t0: 4.2 }], status: ["SEARCHING", "#ffc94a"], range: "RANGE 61 m", collapse: lt > tS ? col * 1.6 : 0, body: { pts: bodyAlong((u, j) => [-40 + j * 6, -210 - j * 14]), a: -1.4, al: 0.35 } });
      const sp = seat(); cam.position.copy(sp).lerp(winC(), 0.12); cam.up.copy(UP); cam.lookAt(winC().add(V(0, -0.22, 0))); cam.fov = 66; cam.updateProjectionMatrix(); hand(cam, 0.002, t);
      A.update(t, { fog: 0.05 });
      return { set: A, exposure: 1.35, post: POST(), fx: FX({ vignette: 0.75 }) };
    },
    scrape(lt, s, t) {   // silence; then something drags along the hull, back to front; a pale shape at the edge of the glass
      base(t); inside({ red: 0.16 + 0.03 * Math.sin(t * 2), crt: 0.04, leds: 0 }); drawScope({ t, power: 0 });
      const L = s.L("n10"), t0 = L - 2.2, sk = clamp((lt - t0) / 2.0) * clamp((L + 1.2 - lt) / 0.8);
      const sp = seat(); cam.position.copy(sp).lerp(winC(), lerp(0.12, 0.3, ease(clamp(lt / s.dur)))); cam.up.copy(UP); cam.lookAt(winC().add(V(0, -0.12, 0))); cam.fov = 62; cam.updateProjectionMatrix();
      if (sk > 0) shake(cam, 0.0016 * sk, t); hand(cam, 0.0015, t);
      if (lt > t0) { showBeast(); const v = 2.2, off = (lt - t0) * v; const ax = winC().addScaledVector(subF, 3.9).add(V(0, -2.1, 0)).addScaledVector(subSide, 2.5);   // its back, sliding past just below the glass, right to left
        beast.pose(along((sx) => ax.clone().addScaledVector(subSide, -sx + 14 - off).add(V(0, Math.sin(sx * 0.25) * 0.4, 0)).addScaledVector(subF, Math.sin(sx * 0.18) * 0.6), 0), { t, open: 0, glow: 0.2 });
        A.spill.position.copy(winC().addScaledVector(subF, 0.6)); A.spill.intensity = 1.8;
        A.key.position.copy(winC().addScaledVector(subF, 2).add(V(0, 5, 0))); A.key.target.position.copy(ax); A.key.target.updateMatrixWorld(); A.key.intensity = 10 * clamp((lt - t0) / 1.5); A.key.color.setHex(0x7fb8d8); A.key.angle = 0.6; A.key.distance = 30; }
      A.update(t, { fog: 0.05 });
      return { set: A, exposure: 1.45, post: POST(), fx: FX({ vignette: 0.8 }) };
    },
    pass(lt, s, t) {   // pressed to the glass: the flank sliding by, and by, and by. Then: the flare switch.
      base(t); inside({ red: 0.2, crt: 0.04, leds: 0 }); drawScope({ t, power: 0 }); showBeast();
      const L12 = Math.max(1.6, s.dur - 1.1), v = 2.6, off = lt * v + 4.4, ax = winC().addScaledVector(subF, 6.2).add(V(0, -3.3, 0)).addScaledVector(subSide, 2.5);
      A.key.position.copy(winC().addScaledVector(subF, 2).add(V(0, 5, 0))); A.key.target.position.copy(ax); A.key.target.updateMatrixWorld(); A.key.intensity = 14; A.key.color.setHex(0x7fb8d8); A.key.angle = 0.6; A.key.distance = 30;
      beast.pose(along((sx) => ax.clone().addScaledVector(subSide, -sx + 14 - off).add(V(0, Math.sin(sx * 0.25 + 1) * 0.5, 0)).addScaledVector(subF, Math.sin(sx * 0.18) * 0.6), 0), { t, open: 0, glow: 0.2, breath: 1 });
      A.spill.position.copy(winC().addScaledVector(subF, 0.6).add(V(0, 0.2, 0))); A.spill.intensity = 2.2;
      if (lt < L12 - 0.2) { const k = ease(clamp(lt / (L12 - 0.2))); cam.position.copy(seat()).lerp(winC(), lerp(0.55, 0.72, k)); cam.up.copy(UP); cam.lookAt(winC().addScaledVector(subF, 2).add(V(0, -0.5, 0))); cam.fov = 64; cam.updateProjectionMatrix(); hand(cam, 0.0015, t); }
      else { const k = ease(clamp((lt - L12 + 0.2) / 1.0)); const fw = C.flareSw.localToWorld(V(0, 0.02, 0)); inside({ red: lerp(0.2, 0.45, k), crt: 0.04, leds: 0 });
        cam.position.copy(seat()).lerp(fw, lerp(0.25, 0.62, k)); cam.up.copy(UP); cam.lookAt(fw.clone().lerp(winC(), 0.2 * (1 - k))); cam.fov = lerp(64, 46, k); cam.updateProjectionMatrix(); hand(cam, 0.002, t); }
      A.update(t, { fog: 0.05 });
      return { set: A, exposure: 1.5, post: POST(lt > L12 ? { dof: { focus: 0.35, aperture: 0.02, maxblur: 0.01 } } : {}), fx: FX({ vignette: 0.8 }) };
    },
    flare(lt, s, t) {   // outside: the flare goes out... and it is right there, in front of you, jaws open. It recoils from the light.
      base(t); inside({ red: 0.3, crt: 0.04, leds: 0, ext: true }); showBeast();
      const tF = 0.45, tI = 0.7, fk = clamp((lt - tI) / 0.1), rec = easeOut(clamp((lt - tI - 0.5) / 1.5));
      const fp = lt < tI ? W(0.3, -0.6, -2.9).lerp(W(0.9, -1.2, -9.5), clamp((lt - tF) / (tI - tF))) : W(0.9 + (lt - tI) * 0.1, -1.2 - (lt - tI) * 0.25, -9.5 - (lt - tI) * 0.1);
      if (lt > tF) A.flareAt(fp, lt < tI ? 0.03 : fk * (1 - clamp((lt - s.dur + 0.5) / 0.5) * 0.4), t, Math.max(0, lt - tI));
      A.fL.intensity *= 0.045;
      // its head, nine metres off the nose and facing it, jaws open; it snaps back, up and away into the dark
      const hp = W(lerp(-1.5, -6, rec), lerp(1.2, 7, rec), lerp(-15, -27, rec)), look = W(1.5, -0.3, -2);
      const gaze = look.clone().sub(hp).normalize(), back = gaze.clone().negate().applyAxisAngle(UP, rec * 1.2);
      const side = new THREE.Vector3().crossVectors(back, UP).normalize();
      const pts = Array.from({ length: 26 }, (_, j) => hp.clone().addScaledVector(back, 1 + j * SEG * 0.9).addScaledVector(side, Math.sin(j * 0.3 + 0.4) * j * 0.22).add(V(0, -j * 0.22 + Math.sin(j * 0.45 + t * 0.6) * 0.6, 0)));
      beast.pose(pts, { t, open: lt < tI ? 0.4 : lerp(1, 0.2, rec), glow: lt < tI ? 0.25 : 0.12, jaw: lt < tI ? 0.25 : lerp(0.65, 0.12, rec), sprite: lt < tI });
      const cp = W(lerp(3.2, 3.5, clamp(lt / s.dur)), 0.6, lerp(-1.4, -1.0, clamp(lt / s.dur))); aim(cam, cp, W(-1.8, 0.3, -15), 50); hand(cam, 0.02, t); if (lt > tI) shake(cam, 0.08 * clamp(1 - (lt - tI) / 0.7), t);
      A.update(t, { fog: 0.03, snowBase: 0.01 });
      return { set: A, exposure: 1.0, post: POST({ grade: { water: 0.12 } }), fx: FX({ vignette: 0.7, flash: lt > tI && lt < tI + 0.07 ? 0.4 : 0 }) };
    },
    lastlog(lt, s, t) {   // the last log types out... and when the screen goes red, it is cut off
      const tR = word("n14", /^red/i, s), red = lt > tR;
      const cutN = LOGS[18][1].indexOf("red,") + 6;
      return logShot(lt, s, t, 18, { push: [1.0, 0.88], speed: cutN / Math.max(0.5, tR - 0.15), cut: red ? cutN : null, extra: (st) => { if (red) { const u = lt - tR; st.red = 1; st.status = ["HUNTING", "#ff5a4a"]; st.tear = clamp(1 - u / 1.2) * 0.9 + 0.2; st.bearing = 3.6; st.range = "RANGE 22 m"; st.rangeCol = "#ff5a4a"; } },
        fx: red ? { red: 0.28 + 0.12 * Math.sin(lt * 18), flash: lt - tR < 0.05 ? 0.2 : 0 } : {}, shake: red ? 0.004 * clamp(1 - (lt - tR) / 0.8) : 0, redLamp: red ? 1.2 : 0.5 });
    },
    answer(lt, s, t) {   // a red ring comes in from out there: a ping you didn't send. Then another, closer.
      base(t); const tA = 0.9, L16 = s.L("n16"); inside({ red: 0.35, crt: 0.9, leds: 0.2 });
      const pings = [{ t0: tA, x: -760, y: -540, kind: "it", range: 1500 }, { t0: L16 - 0.3, x: -330, y: -260, kind: "it", range: 1100 }];
      drawScope({ t: lt, pings, sweepOn: false, mem: 0.05, red: lt < 0.5 ? 1 - lt * 2 : 0.25, status: ["LISTENING", "#9fd8ff"], range: "RANGE  ---", rangeCol: "#5f8277", bearing: lt > tA ? -2.5 : null, bearingW: 0.1, tear: lt < 0.5 ? 0.6 : 0, wall: 0.8 });
      const k = ease(clamp(lt / s.dur)); crtCam(lerp(1.02, 0.9, k), 50, 0.09); hand(cam, 0.0015, t);
      A.update(t, { fog: 0.05 });
      return { set: A, exposure: 1.15, post: POST(), fx: FX({ vignette: 0.75, red: lt < 0.4 ? 0.25 * (1 - lt / 0.4) : 0 }) };
    },
    eye(lt, s, t) {   // one more, right on top of you; the scope turns red, the contour rings close in, and the eye opens
      base(t); const tE = word("n17", /^eye/i, s), tp = 0.15, onEye = lt > s.L("n17") + 0.4; inside({ red: 0.6, crt: 1, leds: 0 });
      if (!onEye) drawScope({ t: lt, pings: [{ t0: tp, x: 70, y: -60, kind: "it", range: 900 }], sweepOn: false, red: 0.5 + lt * 0.2, status: ["HUNTING", "#ff5a4a"], range: "RANGE 0 m", rangeCol: "#ff5a4a", bearing: -0.7, tear: 0.3, mem: 0.1 });
      else drawScope({ t: lt, eye: { t: lt - s.L("n17"), op: easeOut(clamp((lt - tE + 0.1) / 0.6)) }, red: 1, status: ["SIGNAL LOST", "#ff5a4a"], tear: 0.25 + (lt > tE ? 0.4 * clamp(1 - (lt - tE) / 0.6) : 0) });
      const k = ease(clamp(lt / s.dur)); crtCam(lerp(0.98, 0.78, k), 50, 0.07); hand(cam, 0.0015, t);
      A.update(t, { fog: 0.05 });
      return { set: A, exposure: 1.15, post: POST(), fx: FX({ vignette: 0.75 }) };
    },
    comment(lt, s, t) {   // silence in the dark cabin... then it hits the glass. Then nothing. Would you ping?
      base(t); const tS = 1.2, u = lt - tS, e01 = s.L("e01");
      if (lt < tS) { inside({ red: 0.18 + 0.02 * Math.sin(t * 3), crt: 0.3, leds: 0 }); drawScope({ t: lt + 3, eye: { t: lt + 3, op: 1 }, red: 1, power: 0.35 });
        const sp = seat(); cam.position.copy(sp).lerp(winC(), lerp(0.2, 0.34, lt / tS)); cam.up.copy(UP); cam.lookAt(winC().add(V(0, -0.05, 0))); cam.fov = 58; cam.updateProjectionMatrix(); hand(cam, 0.001, t);
        A.update(t, { fog: 0.05 }); return { set: A, exposure: 1.4, post: POST(), fx: FX({ vignette: 0.8 }) }; }
      if (lt < tS + 1.0) {   // BANG: the eye at the glass, jaws wide, teeth on the window, the glass cracking
        const hit = u < 0.75; inside({ red: 0.9, crt: 0.3, leds: 0 }); drawScope({ t: lt, eye: { t: lt, op: 1 }, red: 1, tear: 1 });
        if (hit) { const at = winC().addScaledVector(subF, lerp(1.0, 1.6, easeOut(clamp(u / 0.35)))).add(V(0.05, 0.3, 0)); cu(at, 1, t, 1);
          A.spill.position.copy(winC().addScaledVector(subF, 0.45).add(V(0, 0.5, 0))); A.spill.intensity = 1.2; C.cracks.material.opacity = clamp(u / 0.06); }
        const sp = seat(); cam.position.copy(sp).lerp(winC(), 0.36 - easeOut(clamp(u / 0.2)) * 0.08); cam.up.copy(UP); cam.lookAt(winC()); cam.fov = 58; cam.updateProjectionMatrix(); shake(cam, 0.03 * clamp(1 - u / 0.9) + 0.002, t);
        A.update(t, { fog: 0.05 });
        return { set: A, exposure: 1.3, post: POST({ grade: { ca: 4 } }), fx: FX({ vignette: 0.8, flash: u < 0.05 ? 0.3 : 0, red: u < 0.4 ? 0.18 * (1 - u / 0.4) : 0, black: u > 0.75 ? 1 : 0 }) };
      }
      // after: the cracked glass, black water. It's gone. (Or it isn't.)
      inside({ red: 0.22 * (Math.sin(t * 23) > -0.6 ? 1 : 0.2), crt: 0.2, leds: 0 }); C.cracks.material.opacity = 1; drawScope({ t: lt, eye: { t: lt, op: 1 }, red: 1, power: 0.25 });
      const sp = seat(), k = ease(clamp((lt - tS - 1.0) / (s.dur - tS - 1.0))); cam.position.copy(sp).lerp(winC(), lerp(0.16, 0.3, k)); cam.up.copy(UP); cam.lookAt(winC().add(V(0, -0.08, 0))); cam.fov = 60; cam.updateProjectionMatrix(); hand(cam, 0.0015, t);
      A.update(t, { fog: 0.05 });
      return { set: A, exposure: 1.4, post: POST(), fx: FX({ vignette: 0.8, black: clamp(1 - (lt - tS - 1.0) / 0.5) }) };
    },
    cta(lt, s, t) {   // the scope, pinging quietly in the dark cabin; the end card over it. At the centre, a red contact.
      base(t); inside({ red: 0.3, crt: 0.9, leds: 0.4 });
      const pts = coverPose(), tp = 0.6, tHit = bodyHit(pts, tp);
      drawScope({ t: lt, pings: [{ t0: tp }, { t0: tp + 3.2 }], body: lt > s.dur - 1.6 ? { pts, a: Math.atan2(-pts[0].y, -pts[0].x) - 0.6, al: 0.9 } : null, status: ["CALM", "#7dffc0"], range: "RANGE  ---", rangeCol: "#5f8277" });
      const k = ease(clamp(lt / s.dur)); crtCam(lerp(1.15, 1.05, k), 50, -0.02); hand(cam, 0.001, t);
      A.update(t, { fog: 0.05 });
      return { set: A, exposure: 0.9, post: POST(), fx: FX({ vignette: 0.6, black: clamp(1 - lt / 0.5) * 0.8 }), state: { cta: ctaTimes() } };
    },
  };
  // the black-box readout on the scope
  function logShot(lt, s, t, day, o = {}) {
    base(t); const [head, text] = LOGS[day], spd = o.speed || 42; inside({ red: o.redLamp ?? 0.5, crt: 1, leds: 0.6, fill: 0.05 });
    const st = { t: lt, pings: [{ t0: -4 }], mem: 0.1, status: ["CALM", "#7dffc0"], range: "RANGE  ---", rangeCol: "#5f8277", log: { head, text, t0: 0.15, cut: o.cut } };
    st.log.t0 = 0.15; st.t = lt; scope.draw; const n = (lt - 0.15) * spd; st.log = { head, text, t0: lt - n / 26, cut: o.cut };   // typed faster than the game's 26/s
    if (o.extra) o.extra(st); drawScope(st);
    const k = ease(clamp(lt / s.dur)); crtCam(lerp(o.push[0], o.push[1], k), 50, 0.06, lerp(-0.05, 0.03, k), 0.05); hand(cam, 0.0015, t); if (o.shake) shake(cam, o.shake, t);
    A.update(t, { fog: 0.05 });
    return { set: A, exposure: 1.15, post: POST(), fx: FX({ vignette: 0.7, ...(o.fx || {}) }) };
  }
  // the pings: our ring goes out; the walls flare; something red that wasn't there before
  function pingShot(lt, s, t, n) {
    base(t); inside({ red: 0.45, crt: 1, leds: 0.6 });
    const tp = 0.35, pts = n === 1 ? bodyAlong((u, j) => [-250 - j * 16 + Math.sin(j * 0.5) * 20, -330 - j * 8]) : bodyAlong((u, j) => [-120 + Math.sin(j * 0.4) * 30 - j * 4, -170 - j * 17]);
    const hd = n === 1 ? -2.2 : -1.9, tHit = bodyHit(pts, tp), al = lt > tHit ? Math.max(0.25, ghost(lt, tHit)) : 0;
    const mites = n === 2 ? Array.from({ length: 9 }, (_, i) => [180 + Math.sin(i * 2.1 + lt * 3) * 60 + lt * 25, 120 + Math.cos(i * 1.7 + lt * 2.5) * 50, i + lt * 3, ghost(lt, tp + 0.25)]) : [];
    const range = n === 1 ? "RANGE 118 m" : "RANGE 41 m";
    drawScope({ t: lt, pings: [{ t0: tp }], body: { pts, a: hd, al }, mites, status: n === 2 && lt > tHit ? ["HUNTING", "#ff5a4a"] : lt > tHit ? ["SEARCHING", "#ffc94a"] : ["CALM", "#7dffc0"], range: lt > tHit ? range : "RANGE  ---", rangeCol: lt > tHit ? (n === 2 ? "#ff5a4a" : "#ffc94a") : "#5f8277", bearing: lt > tHit ? Math.atan2(pts[0].y, pts[0].x) : null, tear: n === 2 && lt > tHit ? 0.35 * clamp(1 - (lt - tHit) / 1.5) : 0, red: n === 2 && lt > tHit ? 0.35 : 0, sweep: lt * 2.1 });
    const k = ease(clamp(lt / s.dur)); crtCam(n === 1 ? lerp(1.02, 0.92, k) : lerp(0.94, 0.8, k), 50, 0.09); hand(cam, 0.0015, t);
    A.update(t, { fog: 0.05 });
    return { set: A, exposure: 1.15, post: POST(), fx: FX({ vignette: 0.7, flash: lt > tp && lt < tp + 0.04 ? 0.08 : 0 }) };
  }
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    return (ctaCache = { freeText: "IT HEARS EVERY PING.", chips: [["DEEP SIGNAL", "#39ff9c"]], t17: a.t, tFree: wt(a, /^pulse/i), genres: [wt(a, /^deep/i)], t18: wt(a, /^free/i), tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  const route = (sh, lt, t) => { const r = (SH[sh.id] || SH.hook)(lt, sh, t); renderScope(); return r; };
  route.sets = { A };
  return route;
}
