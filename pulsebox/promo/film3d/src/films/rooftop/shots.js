// DON'T LOOK DOWN. Max, at his desk on a stormy night with his friend Leo leaning over his shoulder, is one run away
// from his best ever in Rooftop Rush on Pulsebox: 1,000 meters. Tonight he's racing his own ghost. Into the screen:
// JUMP a gap, VAULT a vent, SLIDE under a billboard, WALL RUN across a gap, ZIP-LINE over the street. Then the storm
// hits, he slips on the wet roof and the security drone is right on him, zapping. 990 meters: his ghost is still ahead
// and there's one gap left, the biggest in the game. He jumps... too short... fingertips on the ledge. He pulls himself
// up, runs past his ghost: 1,001 meters. "You passed your best!" Back in the room, Max and Leo lose their minds.
// (The game's own popups: VAULT!, WALL RUN!, ZIP!, OOF!, DODGED!, and the toast "You passed your best!".)
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createKidRoom } from "../../sets/kidroom.js";
import { createRooftops, ROOFS } from "../../sets/rooftops.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { V, clamp, lerp, ease, aim, canvas, ctex, hand, shake } from "../../sets/kit.js";
import { windowsTexture } from "../../textures.js";

const CAST = {
  max: { h: 1.45, headR: 0.2, bw: 0.29, bh: 0.48, top: "#ff6a3a", bottom: "#26263a", split: 0.3, pattern: "hoodie", patC: "#ffffff", hat: "none", hair: "spiky", hairC: "#1a120c" },
  ghost: { h: 1.45, headR: 0.2, bw: 0.29, bh: 0.48, top: "#7fe6ff", bottom: "#3aa8d8", split: 0.3, pattern: "hoodie", patC: "#e8fbff", hat: "none", hair: "spiky", hairC: "#2a7ab0" },
  leo: { h: 1.55, headR: 0.205, bw: 0.3, bh: 0.5, top: "#3a8ad0", bottom: "#2a2a34", split: 0.32, pattern: "tee", patC: "#ffffff", hat: "none", hair: "curly", hairC: "#3a2414", freckles: true },
};
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
const NIGHT = "#bdb6dc", GHOST = "#e8fcff";
const SPEED = 8.5;

function windowRain(w, h) {
  const c = canvas(384, 384), g = c.getContext("2d"), tex = ctex(c); const drops = Array.from({ length: 80 }, (_, i) => ({ x: (i * 97.3) % 384, y0: (i * 53.7) % 384, s: 0.4 + ((i * 0.37) % 1) * 1.0, r: 2 + (i % 4) }));
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.9 }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  const draw = (t) => { g.clearRect(0, 0, 384, 384);
    for (const d of drops) { const y = (d.y0 + t * 70 * d.s) % 420 - 20; g.strokeStyle = "rgba(220,235,255,0.4)"; g.lineWidth = d.r * 0.6; g.beginPath(); g.moveTo(d.x, y - 30 * d.s); g.lineTo(d.x + Math.sin(y * 0.05) * 2, y); g.stroke();
      g.fillStyle = "rgba(235,245,255,0.6)"; g.beginPath(); g.arc(d.x, y, d.r, 0, TAU); g.fill(); }
    tex.needsUpdate = true; };
  return { m, draw };
}

export async function makeShots(renderer, tl) {
  const R = await createKidRoom(renderer, { wall: 0x3a4a6a, accent: 0x26304a, duvet: 0xd86a3a, rug: 0x4a3a5a, curtain: 0xd0d4e0, rgb: 0xffb23f, rgb2: 0x4fd8ff, chairC: 0xff6a3a,
    desks: [0.25], deskW: 1.3, door: true, hall: false, window: { outside: "street" }, clock: "11:48",
    posters: [{ kind: "game", title: "ROOFTOP RUSH", c1: "#ffb23f", c2: "#2a0c3a", glow: "#ffe0a0", tc: "#ffffff" }, "space", "racer", "hoops"],
    hdri: "qwantani_night_puresky_2k.hdr", env: 0.2, sunI: 0.3, hemiI: 0.25 });
  const night = (fl = 0) => R.setMood({ ceil: 0, sun: 0.2, hemi: 0.25 + fl * 1.5, lamp: 1.5, led: 1.6, glow: [2.0], env: 0.2 + fl * 0.6, houseWin: 0.8 });
  const wr = windowRain(R.WW, R.WHt); wr.m.rotation.y = Math.PI / 2; wr.m.position.set(R.X0 + 0.03, R.WY, R.WZ); R.scene.add(wr.m);
  const T = createRooftops(); T.jay.root.visible = false; T.crawler.root.visible = false; T.finish.visible = false;
  const D = T.drone; D.root.scale.setScalar(1.8);
  const K = makeKit(tl, { T, R });
  const { P, use, wordAt, dofTo, draw } = K;
  const me = K.mk(CAST.max, { res: 1.8 }), max = K.mk(CAST.max, { res: 1.8 }), ghost = K.mk(CAST.ghost, { res: 1.4 }), leo = K.mk(CAST.leo, { res: 1.6 });
  const [DK] = R.desks, [CH] = R.chairs;

  // ------------------------------------------------------------------ set pieces added to the rooftops
  const S0 = T.scene, propM = new THREE.MeshStandardMaterial({ color: 0x5a5a66, roughness: 0.45, metalness: 0.6 });
  const add = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; S0.add(m); return m; };
  // the vent to vault (roof 1)
  const VZ = -33.5; add(new THREE.Mesh(new RoundedBoxGeometry(2.2, 1.0, 0.9, 2, 0.06), propM), 0, 0.8 + 0.5, VZ);
  { const grille = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.6), new THREE.MeshStandardMaterial({ color: 0x24242c, roughness: 0.6, metalness: 0.5 })); grille.position.set(0, 1.3, VZ + 0.46); S0.add(grille); }
  // the low billboard to slide under (roof 1): a neon noodle ad on two posts, 0.8 m of clearance
  const BZ = -40.5;
  { const c = canvas(1024, 320), g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, "#2a0c3a"); gr.addColorStop(1, "#0c1a3a"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 320);
    g.font = "400 150px Bangers"; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "#ff3df0"; g.shadowBlur = 40; g.fillStyle = "#ffd0f8"; g.fillText("NEON NOODLES", 512, 170);
    g.strokeStyle = "#4fd8ff"; g.lineWidth = 10; g.shadowColor = "#4fd8ff"; g.strokeRect(24, 24, 976, 272);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 0.12), [propM, propM, propM, propM, new THREE.MeshBasicMaterial({ map: ctex(c), toneMapped: false }), new THREE.MeshBasicMaterial({ map: ctex(c), toneMapped: false })]); add(sign, 0, 0.8 + 0.8 + 0.7, BZ);
    for (const sx of [-2.2, 2.2]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4), propM), sx, 0.8 + 1.2, BZ); }
  // the wall to run along: the side of a taller building next door, across the gap after roof 2
  const WX = 1.75;
  { const wt = windowsTexture(21, 1); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(2, 6);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 40, 16), new THREE.MeshStandardMaterial({ color: 0x16141f, roughness: 0.7, metalness: 0.2, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: 0.9 })); add(wall, WX + 0.3, -14, -63.3);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 16), new THREE.MeshBasicMaterial({ color: 0xffb23f, toneMapped: false })); trim.position.set(WX - 0.02, 5.6, -63.3); S0.add(trim); }
  // the zip-line: a mast on roof 3, a cable down across the street onto roof 4
  const ZA = V(-1.4, 3.3, -73), ZB = V(-1.4, 2.75, -86.5);
  { add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.1), propM), ZA.x - 0.25, 0.4 + 1.55, ZA.z); add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.0), propM), ZB.x - 0.25, 1.0 + 1.0, ZB.z - 0.3);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.06), propM), ZA.x - 0.1, ZA.y + 0.02, ZA.z); add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.06), propM), ZB.x - 0.1, ZB.y + 0.02, ZB.z - 0.3);
    const len = ZA.distanceTo(ZB), cab = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 6), new THREE.MeshStandardMaterial({ color: 0x222228, roughness: 0.4, metalness: 0.8 }));
    cab.position.copy(ZA).lerp(ZB, 0.5); cab.quaternion.setFromUnitVectors(V(0, 1, 0), ZB.clone().sub(ZA).normalize()); S0.add(cab);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0x4fd8ff })); lamp.position.copy(ZA).add(V(0, 0.15, 0)); S0.add(lamp); }
  { const lip = new THREE.Mesh(new THREE.BoxGeometry(14, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xffb23f })); lip.position.set(0, 1.6 - 0.03, -102.5 + 0.02); S0.add(lip); }
  const zipAt = (u) => ZA.clone().lerp(ZB, u);
  // a lightning bolt in the sky (shown on the big flashes)
  const bolt = new THREE.Group(); S0.add(bolt);
  { const pts = []; let p = V(0, 0, 0); for (let i = 0; i < 16; i++) { pts.push(p.clone()); p = p.clone().add(V(Math.sin(i * 7.1) * 3.2, -4.5 - (i % 3) * 1.5, Math.cos(i * 3.3) * 2)); }
    const core = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false, depthTest: false }), glow = new THREE.MeshBasicMaterial({ color: 0xa8c0ff, transparent: true, opacity: 0.35, toneMapped: false, fog: false, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    const seg = (a, b, r, m) => { const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), m); c.position.copy(a).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); bolt.add(c); };
    for (let i = 0; i < pts.length - 1; i++) { seg(pts[i], pts[i + 1], 0.16, core); seg(pts[i], pts[i + 1], 0.6, glow); }
    for (const [i0, dx] of [[4, 1], [9, -1]]) { let q = pts[i0].clone(); for (let j = 0; j < 4; j++) { const n = q.clone().add(V(dx * (2.5 + j), -3.5, 0.5)); seg(q, n, 0.1, core); seg(q, n, 0.4, glow); q = n; } }
    bolt.traverse((o) => (o.renderOrder = 10)); bolt.visible = false; }
  // the drone's zap: a beam from its eye to the roof, and a hit flash
  const zapM = new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
  const zap = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), zapM); zap.visible = false; S0.add(zap);
  const zapHit = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), zapM.clone()); zapHit.visible = false; S0.add(zapHit);
  const shoot = (from, to, k) => { zap.visible = zapHit.visible = k > 0 && k < 1; if (!zap.visible) return; const d = to.clone().sub(from); zap.position.copy(from).addScaledVector(d, 0.5); zap.scale.set(1 + (1 - k) * 2, d.length(), 1 + (1 - k) * 2); zap.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); zap.material.opacity = 1 - k;
    zapHit.position.copy(to); zapHit.scale.setScalar(0.5 + k * 2.2); zapHit.material.opacity = 0.9 * (1 - k); };

  // ------------------------------------------------------------------ the room's monitor: the game live, from a chase camera
  const rt = new THREE.WebGLRenderTarget(1280, 720, { depthBuffer: true, type: THREE.HalfFloatType }); DK.userData.scr.material = new THREE.MeshBasicMaterial({ map: rt.texture, color: 0xffffff });
  const gcam = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 900); let screen = null;
  const endCard = (() => { const c = canvas(1280, 720), g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, "#3a1a5a"); gr.addColorStop(1, "#140c24"); g.fillStyle = gr; g.fillRect(0, 0, 1280, 720);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "400 190px Bangers"; g.lineJoin = "round"; g.lineWidth = 18; g.strokeStyle = "#1a0a24"; g.strokeText("1,001 m", 640, 300); g.shadowColor = "#ffb23f"; g.shadowBlur = 40; g.fillStyle = "#ffb23f"; g.fillText("1,001 m", 640, 300); g.shadowBlur = 0;
    g.fillStyle = "rgba(20,12,36,0.9)"; g.beginPath(); g.roundRect(330, 450, 620, 96, 48); g.fill(); g.fillStyle = "#4fd8ff"; g.font = "800 50px Nunito"; g.fillText("You passed your best!", 640, 500); return ctex(c); })();
  const CH0 = CH.position.clone(), CHR = CH.rotation.y;
  K.onReset(() => { CH.position.copy(CH0); CH.rotation.y = CHR; screen = null; DK.userData.scr.material.map = rt.texture; zap.visible = zapHit.visible = false; bolt.visible = false; droneAt = null; night(0); });

  // ------------------------------------------------------------------ helpers
  let droneAt = null, droneLook = null, lightning = 0, rainCenter = null, gameView = null, boltSide = 1;
  const camT = (p, t, fov = 50) => { const c = use(T); aim(c, p, t, fov); return c; };
  const camR = (p, t, fov = 40) => { const c = use(R); aim(c, p, t, fov); return c; };
  const SIT = 0.47, sHead = (c, pos, sit = SIT) => pos.clone().add(V(0, sit + c.spec.bh + c.spec.headR * 0.62, 0));
  const TYPE = (lt, k = 1) => ({ armA: [1.0 + Math.sin(lt * 17) * 0.08 * k, 1.45], armB: [1.0 + Math.cos(lt * 15) * 0.08 * k, 1.45] });
  const roofY = (z) => { const r = ROOFS.find(([a, b]) => z <= a && z >= b); return r ? r[2] : null; };
  const headOf = (pos, c = max) => pos.clone().add(V(0, c.spec.h - c.spec.headR * 0.9, 0));
  // which way he runs in the picture (-z in the world), so the drawing faces the right way
  // (poses that depend on the camera are queued until the shot has aimed it: see the wrap at the bottom)
  const pend = [], later = (f) => pend.push(f);
  const dirFor = (pos) => { const c = K.cur.camera; c.updateMatrixWorld(); const a = pos.clone().project(c), b = pos.clone().add(V(0, 0, -1)).project(c); return b.x >= a.x ? 1 : -1; };
  const RUN = (lt, o = {}) => ({ walk: lt * 2.6, amt: 1.5, tilt: -0.25, armA: [0.9, 1.6], armB: [0.9, 1.6], expr: "determined", look: [0.4, 0], tint: NIGHT, ...o });
  // roll is relative to the running direction (+ leans back, - leans forward); rollAbs is in the picture plane
  const runner = (pos, lt, o = {}) => later(() => { const d = o.dir ?? dirFor(pos); P(max, { pos, ...RUN(lt, o), roll: o.rollAbs ?? (o.roll || 0) * d, dir: d }); });
  const ghostAt = (pos, lt, o = {}, a = 0.55) => later(() => { const d = o.dir ?? dirFor(pos); P(ghost, { pos, ...RUN(lt + 0.37, o), expr: "neutral", tint: GHOST, alpha: a, roll: (o.roll || 0) * d, dir: d }); });
  const pose = (c, o) => later(() => P(c, { ...o, dir: o.dir ?? dirFor(o.pos) }));
  const AIR = { walk: 0, amt: 0, crouch: 0.4, armA: [2.6, 0.5], armB: [2.2, 0.6] };

  // ------------------------------------------------------------------ the HUD (the game's look: Bangers, orange metres, a ghost chip, coins)
  const hud = (m, o = {}) => draw((g) => {
    g.save(); g.textBaseline = "middle"; g.lineJoin = "round";
    g.font = "400 120px Bangers"; g.textAlign = "left"; g.lineWidth = 14; g.strokeStyle = "#1a0a24"; const txt = `${Math.floor(m).toLocaleString("en-US")} m`; g.strokeText(txt, 44, 128); g.fillStyle = o.hot ? "#ff5a3a" : "#ffb23f"; g.fillText(txt, 44, 128);
    if (o.ghost !== false) { g.fillStyle = "rgba(20,12,36,0.85)"; g.beginPath(); g.roundRect(44, 200, 330, 60, 30); g.fill(); g.fillStyle = "#4fd8ff"; g.beginPath(); g.arc(78, 230, 14, Math.PI, 0); g.lineTo(92, 246); g.lineTo(64, 246); g.closePath(); g.fill();
      g.fillStyle = "#ffffff"; g.font = "800 30px Nunito"; g.fillText(o.ghostTxt ?? `Ghost: 1,000 m`, 104, 232); }
    g.fillStyle = "rgba(20,12,36,0.85)"; g.beginPath(); g.roundRect(W - 250, 84, 206, 70, 35); g.fill(); g.fillStyle = "#ffd23a"; g.beginPath(); g.arc(W - 210, 119, 22, 0, TAU); g.fill(); g.strokeStyle = "#e8a01a"; g.lineWidth = 5; g.stroke();
    g.fillStyle = "#ffffff"; g.font = "400 52px Bangers"; g.textAlign = "left"; g.fillText(String(o.coins ?? 342), W - 176, 122);
    g.restore(); });
  // the game's popups: Bangers, tilted, a dark outline
  const pop = (txt, p3, k, col = "#ffd27a", px = 150) => draw((g) => { if (k <= 0 || k >= 1) return; const [x, y] = K.toScreen(p3); const s = k < 0.15 ? lerp(1.8, 1, easeOut(k / 0.15)) : 1, a = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
    g.save(); g.globalAlpha = a; g.translate(clamp(x, 280, W - 280), clamp(y - 80 - k * 90, 360, H - 640)); g.scale(s, s); g.rotate(-0.08); g.font = `400 ${px}px Bangers`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.lineWidth = px * 0.14; g.strokeStyle = "#1a0a24"; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); });
  const toast = (txt, k) => draw((g) => { if (k <= 0 || k >= 1) return; const a = Math.min(1, k * 6, (1 - k) * 4), y = H * 0.3 - (1 - Math.min(1, k * 5)) * 40; g.save(); g.globalAlpha = a; g.fillStyle = "rgba(20,12,36,0.9)"; g.beginPath(); g.roundRect(W / 2 - 360, y - 52, 720, 104, 52); g.fill();
    g.strokeStyle = "#4fd8ff"; g.lineWidth = 4; g.stroke(); g.fillStyle = "#4fd8ff"; g.font = "800 54px Nunito"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, W / 2, y + 2); g.restore(); });
  const rainLens = (lt, k = 1) => draw((g) => { if (k <= 0) return; g.save(); g.strokeStyle = "rgba(210,220,255,0.28)"; g.lineCap = "round"; for (let i = 0; i < 70; i++) { const x = ((i * 157.3 + lt * 900 * (0.6 + (i % 5) * 0.12)) % (W + 300)) - 150, y = ((i * 263.7 + lt * 2600 * (0.7 + (i % 4) * 0.1)) % (H + 400)) - 200;
    g.lineWidth = 2 + (i % 3); g.globalAlpha = k; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 40, y + 160); g.stroke(); } g.restore(); });
  const speedLines = (lt, k = 1) => draw((g) => { if (k <= 0) return; g.save(); g.globalAlpha = 0.45 * k; g.strokeStyle = "#ffffff"; g.lineCap = "round";
    for (let i = 0; i < 40; i++) { const a = i * 2.399 + Math.floor(lt * 14 + i) * 0.7, r0 = 560 + ((i * 97 + Math.floor(lt * 30) * 31) % 300), len = 160 + (i % 5) * 60; g.lineWidth = 3 + (i % 3) * 3;
      g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0 * 1.5); g.lineTo(W / 2 + Math.cos(a) * (r0 + len), H / 2 + Math.sin(a) * (r0 + len) * 1.5); g.stroke(); } g.restore(); });
  const flashAt = (lt, times, w = 0.25) => times.reduce((m, t0) => Math.max(m, lt >= t0 && lt < t0 + w ? (1 - (lt - t0) / w) * (Math.sin((lt - t0) * 60) > -0.3 ? 1 : 0.4) : 0), 0);
  const drone = (p, look) => { droneAt = p; droneLook = look; };

  // the big gap: roof 4 ends at z -96 (y 1.0), roof 5 starts at -102.5 (y 1.6). The jump falls short: the feet end 1.75 below the ledge (hanging)
  const G0 = -96, G1 = -102.5, LEDGE = 1.6;
  const leapAt = (u) => { const z = lerp(G0 + 0.2, G1 + 0.28, u), y0 = 1.0, y1 = LEDGE - 1.72, apex = 2.5; const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * apex + u * u * y1; return V(0, y, z); };

  // ------------------------------------------------------------------ the shots
  const SH = {
    hook(lt, s) {   // sprinting at us down roof 4, the drone right behind him; then over his shoulder: the roof ends, and the biggest gap in the game
      const re = wordAt(s, "h1", /^roof/i, 0.5) - 0.1, z = G0 + 0.7 + (s.dur - lt) * SPEED * 0.9, p = V(0, 1.0, Math.min(z, -83.5)); lightning = flashAt(lt, [wordAt(s, "h1", /^behind/i, 0.3) - 0.1, 0.05]); boltSide = -1;
      runner(p, lt, { expr: lt < re ? "determined" : "shock", look: lt < re ? [0, 0.15] : [0, -0.3] }); drone(p.clone().add(lt < re ? V(0.7, 2.5, 2.8 + Math.sin(lt * 2) * 0.3) : V(-1.6, 3.3, 0.6)), p.clone().add(V(0, 0.8, 0))); rainCenter = p;
      if (lt < re) { const k = ease(clamp(lt / re)); camT(p.clone().add(V(lerp(1.0, 0.8, k), lerp(1.0, 1.15, k), -lerp(3.6, 3.0, k))), p.clone().add(V(0.25, 1.75, 1.6)), lerp(52, 50, k)); hand(K.cur.camera, 0.03, lt); }
      else { const k = ease(clamp((lt - re) / (s.dur - re))); camT(p.clone().add(V(lerp(0.7, 0.55, k), lerp(2.3, 2.6, k), lerp(3.3, 2.9, k))), V(-0.15, lerp(0.4, -0.7, k), G0 - 3.0), lerp(54, 52, k)); }
      hud(994, { hot: true, ghostTxt: "Ghost: +5 m ahead" }); rainLens(lt, 0.8);
      return { post: { dof: null }, capY: H * 0.74, fx: { flash: lightning * 0.5, vignette: 0.45 } };
    },
    setup(lt, s) {   // the room in a storm: Max at the screen, Leo over his shoulder. 1,000 m. His own ghost... and in
      night(flashAt(lt, [s.dur * 0.35])); const best = wordAt(s, "s1", /^tonight/i, 0.3), gh = wordAt(s, "s1", /^best/i, 0.62), sur = wordAt(s, "s1", /^ghost/i, 0.5), dive = s.dur - 0.5;
      const pM = CH.position.clone().add(V(0, 0, 0.02)), pL = V(0.95, 0, -0.75);
      const z0 = 6 - lt * SPEED, mp = V(0, 0, z0), gp = V(0.9, 0, z0 - 2.2); screen = [mp.clone().add(V(0.8, 2.0, 4.5)), mp.clone().add(V(0, 1.0, -4))];
      if (lt < dive) {
        P(me, { pos: pM, sit: SIT, expr: "determined", look: [0.1, 0.3], ...TYPE(lt) }); gameView = [mp, gp, lt]; P(leo, { pos: pL, crouch: 0.15, expr: lt > sur ? "surprised" : "smile", look: [-0.5, 0.1], armA: [0.5, 0.8], armB: [0.3, 0.6] });
        const h = sHead(me, pM);
        if (lt < best) { const k = ease(clamp(lt / best)); camR(V(lerp(-0.95, -0.85, k), lerp(1.4, 1.35, k), lerp(-2.05, -2.1, k)), V(0.25, 1.05, -1.3), lerp(52, 49, k)); return { post: dofTo(h, 0.0006, 0.008), capY: H * 0.74 }; }
        if (lt < gh) { const k = ease(clamp((lt - best) / (gh - best))); camR(h.clone().add(V(lerp(-0.5, -0.45, k), 0.04, -lerp(0.98, 0.88, k))), h.clone().add(V(0.02, -0.16, 0)), lerp(54, 51, k)); return { post: dofTo(h, 0.0012, 0.011), capY: H * 0.74 }; }
        const k = ease(clamp((lt - gh) / (dive - gh))), sp = DK.userData.screenPos(); camR(sp.clone().add(V(lerp(-0.3, 0.0, k), lerp(0.25, 0.01, k), lerp(1.2, 0.32, k))), sp, lerp(44, 30, k));
        P(me, { pos: pM, sit: SIT, back: true, ...TYPE(lt) }); return { post: dofTo(sp, 0.0008, 0.008), capY: H * 0.74 };
      }
      // in: the same chase view, opening up: Max and the ghost of his best run, side by side
      const k = ease(clamp((lt - dive) / (s.dur - dive))); runner(mp, lt); ghostAt(gp, lt); rainCenter = mp; camT(mp.clone().add(V(lerp(0.8, 1.6, k), lerp(2.0, 1.7, k), lerp(4.5, 3.8, k))), mp.clone().add(V(0.4, 1.0, -3)), lerp(50, 54, k));
      hud(900); return { post: { dof: null }, capY: H * 0.74, fx: { flash: clamp(1 - (lt - dive) / 0.25) * 0.8 } };
    },
    jump(lt, s) {   // JUMP: the first gap (roof 0 to roof 1), from behind and above: the dark slot under him, his ghost a few metres ahead
      const j = wordAt(s, "s2", /^jump/i, 0.2), zt = -23.7, z = zt - (lt - j) * SPEED, air = clamp((zt - z) / 3.4);
      const y = z > zt ? 0 : air < 1 ? lerp(0, 0.8, air) + Math.sin(air * Math.PI) * 1.0 : 0.8, p = V(0, y, z);
      runner(p, lt, (z < zt && air < 1) ? { ...AIR, roll: -0.25 } : {}); const gz = z - 3.2; ghostAt(V(0.9, roofY(gz) ?? lerp(0, 0.8, clamp((zt - gz) / 3.4)) + 0.6, gz), lt, roofY(gz) === null ? { ...AIR } : {}); rainCenter = p;
      const k = ease(clamp(lt / s.dur)), cz = Math.max(z, zt - 3.0); camT(V(lerp(1.4, 1.2, k), lerp(2.3, 2.6, k), cz + lerp(3.8, 3.4, k)), V(0.3, 0.7, cz - 2.4), lerp(52, 50, k)); hand(K.cur.camera, 0.03, lt);
      hud(912 + lt * 4); speedLines(lt, 0.3); rainLens(lt, 0.5);
      return { post: { dof: null }, capY: H * 0.74 };
    },
    vault(lt, s) {   // VAULT: a hand on the vent, over it; from in front, a little to the side
      const v = wordAt(s, "s3", /^over/i, 0.5), z = VZ - (lt - v) * SPEED, d = (VZ + 0.9 - z) / 1.8, on = d > 0 && d < 1;
      const p = V(0, 0.8 + (on ? Math.sin(d * Math.PI) * 1.15 : 0), z); runner(p, lt, on ? { ...AIR, roll: -0.75, armA: [1.6, 0.2], armB: [2.6, 0.4] } : {}); rainCenter = p;
      const k = ease(clamp(lt / s.dur)); camT(V(lerp(-2.6, -2.3, k), lerp(2.1, 1.9, k), VZ - lerp(6.4, 5.8, k)), V(0.2, 1.45, (VZ + 0.4 + clamp(p.z, VZ - 4, VZ + 3)) / 2).lerp(p.clone().add(V(0, 1.1, 0)), clamp((VZ - 0.6 - p.z) / 1.4)), lerp(48, 46, k));
      pop("VAULT!", V(0, 2.9, VZ), clamp((lt - v + 0.1) / 1.0)); hud(925 + lt * 4);
      return { post: { dof: null }, capY: H * 0.76 };
    },
    slide(lt, s) {   // SLIDE: on his back under the neon billboard; from the side, low on the roof
      const sl = wordAt(s, "s4", /^under/i, 0.6) + 0.05, z = BZ + 2.0 - (lt - sl) * SPEED, d = (BZ + 2.2 - z) / 4.0, on = d > 0 && d < 1;
      const p = V(0, 0.8, z); runner(p, lt, on ? { walk: 0, amt: 0, crouch: 0.9, roll: 1.2, armA: [2.8, 0.3], armB: [2.8, 0.3] } : {}); rainCenter = p;
      const k = ease(clamp(lt / s.dur)); camT(V(lerp(1.3, 1.1, k), lerp(1.25, 1.15, k), BZ - lerp(3.8, 3.4, k)), V(0, 1.55, BZ + 0.6).lerp(p.clone().add(V(0, 1.3, 0)), clamp((BZ - 0.4 - p.z) / 1.6)), lerp(54, 52, k));
      pop("SLIDE!", V(0, 3.6, BZ), clamp((lt - sl + 0.05) / 1.0), "#ffffff"); hud(934 + lt * 4); speedLines(lt, on ? 0.4 : 0.1);
      return { post: { dof: null }, capY: H * 0.76 };
    },
    wallrun(lt, s) {   // WALL RUN: across the gap along the side of the next building; from behind and above, the drop below him
      const w = wordAt(s, "s5", /^wall/i, 0.3), z = -60.6 - (lt - w) * SPEED, d = clamp((-60.6 - z) / 5.6), on = d > 0 && d < 1;
      const x = on ? Math.sin(d * Math.PI) * 1.25 : 0, y = on ? lerp(-0.4, 0.4, d) + Math.sin(d * Math.PI) * 0.9 : (z > -60.6 ? -0.4 : 0.4), p = V(x, y, z);
      runner(p, lt, on ? { rollAbs: -0.5 * Math.sin(d * Math.PI), tilt: -0.1 } : {}); rainCenter = p;
      const k = ease(clamp(lt / s.dur)), cz = clamp(z, -66.5, -58); camT(V(lerp(-2.2, -1.9, k), lerp(2.5, 2.3, k), cz + lerp(4.6, 4.0, k)), V(p.x * 0.7, Math.min(p.y, 0.4) - 0.1, p.z - 1.2), lerp(54, 52, k)); hand(K.cur.camera, 0.03, lt);
      pop("WALL RUN!", p.clone().add(V(0, 2.4, 0)), clamp((lt - w + 0.05) / 1.1)); hud(946 + lt * 4); speedLines(lt, 0.3);
      return { post: { dof: null }, capY: H * 0.76 };
    },
    zip(lt, s) {   // ZIP-LINE: a run, a leap for the handle, and out over the street; from the side, out in the rain, lightning
      const zt = wordAt(s, "s6", /^zip/i, 0.25), g0 = zt - 0.2, u = clamp((lt - g0) / 1.7), c = zipAt(u), hang = c.clone().add(V(0, -1.78, 0));
      lightning = flashAt(lt, [zt + 0.35]); boltSide = 1; let p;
      if (lt < g0 - 0.25) { p = V(ZA.x, 0.4, ZA.z + (g0 - 0.25 - lt) * SPEED + 2.1); runner(p, lt); }
      else if (lt < g0) { const q = (lt - (g0 - 0.25)) / 0.25; p = V(ZA.x, lerp(0.4, hang.y, q) + Math.sin(q * Math.PI) * 0.2, lerp(ZA.z + 2.1, ZA.z, q)); pose(max, { pos: p, ...AIR, tint: NIGHT, expr: "determined", armA: [2.9, 0.1], armB: [2.9, 0.1] }); }
      else { p = hang; pose(max, { pos: p, walk: 0, amt: 0, armA: [3.05, 0.1], armB: [3.0, 0.1], expr: "laugh", look: [0.3, 0.3], tint: NIGHT, crouch: 0.15, roll: 0.12 }); }
      rainCenter = p; const k = ease(clamp(lt / s.dur)); camT(p.clone().add(V(lerp(-2.0, -1.6, k), lerp(0.7, 0.9, k), -lerp(4.6, 4.0, k))).setY(Math.max(p.y + 0.8, 2.0)), p.clone().add(V(0.1, 1.1, 0)), lerp(52, 50, k)); hand(K.cur.camera, 0.04, lt);
      pop("ZIP!", p.clone().add(V(0, 2.6, 0)), clamp((lt - zt + 0.05) / 1.0), "#4fd8ff"); hud(960 + lt * 4); rainLens(lt, 0.6);
      return { post: { dof: null }, capY: H * 0.76, fx: { flash: lightning * 0.55 } };
    },
    storm(lt, s) {   // the storm hits: a huge bolt over the city; the drone rises out of the rain behind him
      lightning = flashAt(lt, [0.12, 0.45, s.dur * 0.7]); boltSide = 1;
      const u = 0.95 + lt / 2.4, p = u < 1 ? zipAt(u).add(V(0, -1.78, 0)) : V(-1.4 + Math.min(1.4, (lt - 0.12) * 0.8), 1.0, ZB.z - 0.3 - (lt - 0.12) * 1.3);
      if (u < 1) pose(max, { pos: p, walk: 0, amt: 0, armA: [3.05, 0.1], armB: [3.0, 0.1], expr: "shock", look: [0.4, 0.3], tint: NIGHT }); else runner(p, lt, { expr: "worried", look: [0.5, 0.25] });
      const dp = V(lerp(2.4, 1.4, clamp(lt / s.dur)), lerp(-3, 4.2, easeOut(clamp(lt / s.dur))), -98.0); drone(dp, p.clone().add(V(0, 0.8, 0))); rainCenter = p;
      const k = ease(clamp(lt / s.dur)); camT(V(lerp(-3.4, -3.0, k), lerp(3.4, 3.0, k), lerp(-80.0, -81.0, k)), V(lerp(0.7, 1.2, k), lerp(1.8, 2.4, k), p.z - 1.5), lerp(48, 46, k));
      hud(972 + lt * 3); rainLens(lt, 1);
      return { post: { dof: null }, capY: H * 0.74, fx: { flash: lightning * 0.7, vignette: 0.5 } };
    },
    slip(lt, s) {   // one slip on the wet roof (OOF!) and the drone is right on top of him: the red eye, a zap that just misses
      const sl = Math.max(0.15, wordAt(s, "s8", /^slip/i, 0.2) - 0.1), on = wordAt(s, "s8", /^drone/i, 0.6) - 0.3, z = -89.5 - lt * 0.6, u = Math.max(0, lt - sl);
      const wob = u > 0 && u < 0.9; const p = V(0, 1.0, z);
      runner(p, lt * (u > 0 ? 0.5 : 1), wob ? { roll: Math.sin(u * 7) * 0.5 * Math.exp(-u * 1.5), expr: "shock", armA: [2.4, 0.3], armB: [1.8, 0.4], look: [0, 0.4] } : { expr: u > 0 ? "shock" : "determined", look: [-0.2, 0.4] });
      const dp = p.clone().add(V(lerp(2.5, 0.7, clamp((lt - on + 0.6) / 0.6)), lerp(5, 2.9, clamp((lt - on + 0.6) / 0.6)), lerp(5, 2.2, clamp((lt - on + 0.6) / 0.6)))); drone(dp, p.clone().add(V(0, 1, 0))); rainCenter = p;
      const zk = (lt - on - 0.15) / 0.5; shoot(dp.clone().add(V(0, -0.3, -0.4)), p.clone().add(V(0.9, 0.0, -0.4)), zk);
      const k = ease(clamp(lt / s.dur)); camT(p.clone().add(V(lerp(-1.4, -1.1, k), lerp(0.9, 0.7, k), -lerp(3.2, 2.6, k))), p.clone().add(V(0.3, lerp(1.4, 2.0, clamp((lt - on) / 0.5)), 0.6)), lerp(56, 60, k));
      if (u > 0 && u < 0.25) shake(K.cur.camera, 0.05, lt); if (zk > 0 && zk < 0.3) shake(K.cur.camera, 0.08, lt);
      pop("OOF!", p.clone().add(V(0, 2.2, 0)), clamp(u / 0.9), "#ff5a3a"); pop("DODGED!", p.clone().add(V(0.6, 2.0, 0)), clamp((lt - on - 0.25) / 0.9), "#7dff8a", 120);
      hud(980 + lt * 2, { hot: true }); rainLens(lt, 0.8);
      return { post: { dof: null }, capY: H * 0.76, fx: { flash: zk > 0 && zk < 0.2 ? 0.35 : 0, chroma: zk > 0 && zk < 0.4 ? 0.3 : 0, vignette: 0.5 } };
    },
    gap(lt, s) {   // 990 m (his face, sprinting); the ghost still ahead, leaping the last gap; then the gap itself, side-on from out in the storm
      const g1 = wordAt(s, "s9", /^ghost/i, 0.3), g2 = wordAt(s, "s9", /^one/i, 0.62), p = V(0, 1.0, -91.5 - lt * 0.5);
      drone(p.clone().add(V(0.9, 2.8, 3.2)), p.clone().add(V(0, 0.8, 0))); rainCenter = p;
      if (lt < g1) { const k = ease(clamp(lt / g1)), h = headOf(p); runner(p, lt, { look: [0.3, 0.1] }); ghostAt(V(0.9, 1.0, p.z - 5.5), lt); camT(h.clone().add(V(lerp(0.4, 0.3, k), -0.3, -lerp(3.6, 3.2, k))), h.clone().add(V(0, -0.45, 0)), lerp(48, 46, k)); hand(K.cur.camera, 0.03, lt);
        hud(990, { hot: true, ghostTxt: "Ghost: +6 m ahead" }); rainLens(lt, 0.6); return { post: dofTo(h, 0.001, 0.01), capY: H * 0.76 }; }
      if (lt < g2) { const k = ease(clamp((lt - g1) / (g2 - g1))), gu = clamp((lt - g1 - 0.25) / 1.1), gp = gu <= 0 ? V(0.9, 1.0, G0 + 1.2 - (lt - g1) * 4) : gu < 1 ? leapAt(gu).add(V(0.9, gu * gu * 1.72, 0)) : V(0.9, LEDGE, G1 - 1 - (lt - g1 - 1.35) * SPEED * 0.8);
        runner(p, lt, { back: true }); ghostAt(gp, lt, gu > 0 && gu < 1 ? { ...AIR } : {}); camT(p.clone().add(V(lerp(-0.9, -0.75, k), lerp(1.9, 1.8, k), lerp(2.8, 2.4, k))), V(0.6, lerp(1.4, 1.8, k), lerp(-97, -99, k)), lerp(48, 44, k));
        hud(992, { ghostTxt: "Ghost: +5 m ahead" }); rainLens(lt, 0.4); return { post: { dof: null }, capY: H * 0.76 }; }
      const k = ease(clamp((lt - g2) / (s.dur - g2))), q = V(0, 1.0, lerp(-93.2, -95.4, k)); runner(q, lt, { back: true }); drone(q.clone().add(V(0.9, 2.8, 3.0)), q.clone().add(V(0, 0.8, 0))); rainCenter = q;
      camT(V(lerp(1.7, 1.4, k), lerp(4.8, 4.4, k), lerp(-88.6, -89.6, k)), V(0, lerp(-1.6, -0.8, k), -100), lerp(54, 52, k)); droneAt = null;
      hud(994, { ghostTxt: "Ghost: +5 m ahead" }); return { post: { dof: null }, capY: H * 0.76 };
    },
    leap(lt, s) {   // he jumps: slow motion, from down in the gap looking up at him against the storm; lightning behind him
      const u = clamp(lt / s.dur) * 0.55, p = leapAt(u); lightning = flashAt(lt, [s.dur * 0.35], 0.35); boltSide = -1;
      runner(p, 0.3, { ...AIR, crouch: 0.2, armA: [2.4, 0.4], armB: [2.8, 0.3], walk: 0.12, amt: 1.6, roll: -0.2, look: [0.6, 0.2] }); drone(V(1.4, 4.4, G0 + 2.6 - u * 2), p.clone().add(V(0, 1, 0))); rainCenter = p;
      const k = ease(clamp(lt / s.dur)); camT(V(lerp(1.3, 1.0, k), lerp(1.5, 1.4, k), lerp(-94.0, -94.6, k)), p.clone().add(V(0, 1.0, -0.6)), lerp(54, 50, k));
      hud(995); rainLens(lt, 0.5);
      return { post: { dof: null }, capY: H * 0.76, fx: { flash: lightning * 0.5, chroma: 0.15, vignette: 0.5 } };
    },
    short(lt, s) {   // too short: from the far roof, looking back: he's coming in below the edge
      const u = 0.55 + clamp(lt / s.dur) * 0.42, p = leapAt(u);
      runner(p, 0.3, { ...AIR, crouch: 0.15, armA: [2.8, 0.2], armB: [2.9, 0.2], walk: 0.12, amt: 1.4, expr: "shock", look: [0.2, 0.6] }); drone(V(1.8, 4.2, G0 + 1.5), p.clone().add(V(0, 1, 0))); rainCenter = p;
      const k = ease(clamp(lt / s.dur)); camT(V(lerp(-1.4, -1.2, k), lerp(3.0, 2.8, k), lerp(G1 - 2.4, G1 - 2.1, k)), p.clone().add(V(0, 0.5, 0)), lerp(52, 56, k));
      hud(997); rainLens(lt, 0.6);
      return { post: { dof: null }, capY: H * 0.24, fx: { vignette: 0.5 } };
    },
    grab(lt, s) {   // fingertips: hanging off the ledge; out in the gap, then tilting down to the ninety-metre drop under his feet
      const p = leapAt(1).add(V(0, -Math.max(0, 0.18 - lt) * 0.6 + Math.sin(lt * 9) * 0.01 * Math.exp(-lt * 2), 0));
      pose(max, { pos: p, walk: 0, amt: 0, armA: [3.1, 0.05], armB: [3.08, 0.05], reachA: 1.15, reachB: 1.15, expr: "shock", look: [0, 0.7], tint: NIGHT, dir: 1, wobble: 0.3 });
      drone(V(1.6, 4.6, G0 - 1.5), p.clone().add(V(0, 1, 0))); rainCenter = p;
      const k = ease(clamp(lt / s.dur)); const dn = ease(clamp((lt - s.dur * 0.55) / (s.dur * 0.45))); camT(V(lerp(1.3, 1.1, k), lerp(LEDGE - 1.7, LEDGE - 1.2, dn), lerp(G1 + 2.9, G1 + 2.6, k)), V(0, lerp(LEDGE - 0.1, LEDGE - 6, dn), G1 + 0.2), lerp(52, 56, k)); if (lt < 0.2) shake(K.cur.camera, 0.04, lt);
      hud(998); rainLens(lt, 0.4);
      return { post: { dof: null }, capY: H * 0.24, fx: { vignette: 0.55 } };
    },
    up(lt, s) {   // he hauls himself up, sprints, and goes past his ghost: 1,001 m. "You passed your best!"
      const pg = wordAt(s, "s13", /^past/i, 0.4) - 0.2, n = wordAt(s, "s13", /^one/i, 0.65), climb = 0.7;
      let p; if (lt < climb) { const k = ease(clamp(lt / climb)); p = V(0, lerp(LEDGE - 1.72, LEDGE, k), lerp(G1 + 0.28, G1 - 0.4, k)); }
      else p = V(0, LEDGE, G1 - 0.4 - (lt - climb) * SPEED * 0.9);
      if (lt < climb) later(() => { const d = dirFor(p); P(max, { pos: p, walk: 0, amt: 0, crouch: 0.6 * (1 - lt / climb), armA: [2.2, 0.6], armB: [2.0, 0.8], expr: "determined", tint: NIGHT, dir: d, roll: -(1 - lt / climb) * 0.3 * d }); }); else runner(p, lt, { expr: lt > pg ? "laugh" : "determined" });
      // the ghost: just ahead, then level, then behind him
      const ahead = lt < climb ? 3.0 : 2.6 * (1 - clamp((lt - climb) / Math.max(0.3, pg - climb))) - 1.6 * clamp((lt - pg) / 0.9), gz = Math.min(G1 - 1, p.z - ahead), ga = 0.55 * clamp(1 - (lt - pg - 0.6) / 0.7);
      if (ga > 0.01) ghostAt(V(0.9, LEDGE, gz), lt, {}, ga);
      drone(V(1.6, 5.2 + lt * 0.6, G0 - 1.0 + lt), V(0.3, LEDGE, G1 + 0.6)); rainCenter = p;
      const k = ease(clamp(lt / s.dur)); camT(p.clone().add(V(lerp(-1.6, -1.4, k), lerp(1.3, 1.4, k), -lerp(4.4, 4.8, k))), p.clone().add(V(0.4, 1.0, 0)), lerp(50, 48, k)); hand(K.cur.camera, 0.03, lt);
      if (lt > pg) K.sparkle(V(0.9, LEDGE + 1.0, gz), lt, clamp(1 - (lt - pg) / 1.2), 120);
      toast("You passed your best!", clamp((lt - n + 0.1) / 2.4)); const m = lt < pg ? 999 : lt < n - 0.1 ? 1000 : 1001;
      hud(m, { hot: lt > n - 0.1, ghostTxt: lt > pg ? "Ghost: passed!" : "Ghost: +1 m ahead" });
      return { post: { dof: null }, capY: H * 0.78 };
    },
    room(lt, s) {   // the room: both of them up, yelling, arms in the air; the screen behind them: 1,001 m
      night(0); DK.userData.scr.material.map = endCard; screen = null; CH.position.set(-1.15, CH0.y, -1.1); CH.rotation.y = CHR + 0.9;
      const by = wordAt(s, "s14", /^by/i, 0.45), pM = V(-0.12, 0, -0.5), pL = V(0.62, 0, -0.38);
      P(me, { pos: pM.clone().add(V(0, Math.abs(Math.sin(lt * 8)) * 0.1, 0)), expr: "laugh", look: [0.3, 0.2], armA: [2.9 + Math.sin(lt * 10) * 0.15, 0.5], armB: [2.9 + Math.cos(lt * 10) * 0.15, 0.5] });
      P(leo, { pos: pL.clone().add(V(0, Math.abs(Math.sin(lt * 8 + 1.5)) * 0.1, 0)), expr: lt < by ? "shock" : "laugh", look: [-0.3, 0.2], armA: [2.6 + Math.sin(lt * 9) * 0.2, 0.5], armB: [2.7, 0.6] });
      if (lt < by) { const k = ease(clamp(lt / by)); camR(V(lerp(0.2, 0.25, k), lerp(1.5, 1.45, k), lerp(2.25, 2.0, k)), V(0.25, 1.0, -0.6), lerp(50, 48, k)); }
      else { const k = ease(clamp((lt - by) / (s.dur - by))), h = K.head(me); camR(h.clone().add(V(lerp(0.35, 0.3, k), lerp(0.02, 0.0, k), lerp(1.55, 1.35, k))), h.clone().add(V(0.15, -0.2, 0)), lerp(46, 44, k)); }
      K.confetti(lt, 0.3);
      return { post: dofTo(K.head(me), 0.0008, 0.009), capY: H * 0.76 };
    },
  };

  // after the poses: the storm, the drone, the monitor
  const update = (cur, t) => {
    T.update(t, { lightning, center: rainCenter }); wr.draw(t);
    if (droneAt) { D.root.visible = true; D.root.position.copy(droneAt); D.root.lookAt(droneLook.x, D.root.position.y, droneLook.z); D.update(t, droneLook); D.light.intensity = 7; D.beam.visible = false; } else D.root.visible = false;
    // the bolt: far out in front of this camera, off to one side
    if (lightning > 0.25 && cur.scene === T.scene) { const c = cur.camera, f = c.getWorldDirection(V(0, 0, 0)), h = V(f.x, 0, f.z).normalize(), r = V(-h.z, 0, h.x); bolt.position.copy(c.position).addScaledVector(f, 130).addScaledVector(r, boltSide * 30).add(V(0, 50, 0)); bolt.visible = true; } else bolt.visible = false;
    lightning = 0; rainCenter = null; droneAt = null;
    if (!screen) return;
    // the runners on the monitor are posed straight into the rooftop scene (the route only poses into the shot's own scene)
    const gv = gameView; gameView = null; const shown = [];
    if (gv && cur.scene !== T.scene) for (const [c, pos, o] of [[max, gv[0], {}], [ghost, gv[1], { expr: "neutral", tint: GHOST, alpha: 0.55 }]]) { if (c.group.parent !== T.scene) T.scene.add(c.group);
      c.group.position.copy(pos); c.group.visible = true; c.pose({ t, pos, ...RUN(gv[2] + (c === ghost ? 0.37 : 0)), dir: -1, ...o }); shown.push(c); }
    gcam.position.copy(screen[0]); gcam.lookAt(screen[1]); gcam.updateProjectionMatrix();
    const vis = K.all.filter((c) => c.group.visible && c.group.parent === T.scene); vis.forEach((c) => c.face(gcam));
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(T.scene, gcam); renderer.setRenderTarget(null); vis.forEach((c) => c.face(cur.camera)); shown.forEach((c) => (c.group.visible = false));
  };
  for (const k of Object.keys(SH)) { const f = SH[k]; SH[k] = (lt, sh, t) => { pend.length = 0; const r = f(lt, sh, t); pend.forEach((g) => g()); pend.length = 0; return r; }; }
  return K.makeRoute(SH, { CAPY: {}, update, cta: {
    at: (a, b, wt) => ({ freeText: "OUTRUN THE DRONE", chips: [["ROOFTOP RUSH", "#ffb23f"]], tFree: a.t + 0.05, genres: [wt(a, /^rooftop/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
}
