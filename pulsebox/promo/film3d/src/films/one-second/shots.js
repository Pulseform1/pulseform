// ONE SECOND LEFT. Sam versus Rico in a competitive room of Delivery Disaster on Pulsebox: one package left, whoever
// delivers it wins. Thirty seconds on the clock. From their two screens we dive into the game (Bumbleton Bay): Sam's
// Boxy Hauler hits a giant ramp and flies, packages everywhere; a flock of pigeons buries the windscreen; the GPS says
// turn left (into the ocean); Rico's Comet GT is nearly at the drop-off; at ten seconds Sam's wheels fall off and the
// truck slides on its belly in a shower of sparks; he grabs the package and runs; at three seconds it slips out of his
// hands, bounces off the mailbox... and lands dead centre in the delivery zone. One second left. You win!
// Back in the room, Rico stares at his screen. Sam goes nuts.
import * as THREE from "three";
import { createKidRoom, posterTex } from "../../sets/kidroom.js";
import { createBayWorld, PLACES, ROAD } from "../../sets/bayworld.js";
import { makeKit, W, H, TAU, sm } from "../../sets/folkkit.js";
import { V, clamp, lerp, ease, aim, canvas, ctex, hand, shake } from "../../sets/kit.js";

const CAST = {
  sam: { h: 1.52, headR: 0.205, bw: 0.3, bh: 0.52, top: "#2f7ae0", bottom: "#2a3040", split: 0.3, pattern: "tee", patC: "#ffffff", hat: "none", hair: "bangs", hairC: "#5a3420" },
  rico: { h: 1.6, headR: 0.205, bw: 0.31, bh: 0.54, top: "#e0483a", bottom: "#2c2c34", split: 0.34, pattern: "hoodie", patC: "#ffffff", hat: "none", hair: "curly", hairC: "#18100c" },
};
const DAY = "#fff6ea";
const easeOut = (k) => 1 - Math.pow(1 - k, 3);

export async function makeShots(renderer, tl) {
  const R = await createKidRoom(renderer, { wall: 0x5a8ad0, accent: 0x3a6ab0, duvet: 0xe8a83a, rug: 0x3a5a8a, curtain: 0xe8e0d0, rgb: 0x3de0ff, rgb2: 0xff3df0, chairC: 0x2f7ae0, chairC2: 0xe0483a,
    desks: [-0.78, 0.78], deskW: 1.3, door: true, hall: false, window: { outside: "street" }, clock: "4:17",
    posters: ["racer", { kind: "game", title: "DELIVERY DISASTER", c1: "#ffcf6a", c2: "#e8883a", glow: "#fff0b0", tc: "#5a2a10" }, "hoops", "space"],
    hdri: "qwantani_late_afternoon_puresky_2k.hdr", env: 0.55, sunI: 2.6, sunC: 0xffe2b8, hemiI: 0.45, hemiSky: 0xcfe0ff, hemiGround: 0x8a6a4a });
  const B = await createBayWorld(renderer, {});
  const K = makeKit(tl, { B, R });
  const { P, use, wordAt, dofTo, head, draw } = K;
  const sam = K.mk(CAST.sam, { res: 1.8 }), rico = K.mk(CAST.rico, { res: 1.8 });
  const [DS, DR] = R.desks, [CS, CR] = R.chairs;
  const truck = B.hauler, car = B.comet, T = truck.userData, C = car.userData, zone = B.zone, mbox = B.mailbox;
  const PK = B.packages, PG = B.pigeons, hero = PK[0];   // the last package
  const day = () => R.setMood({ ceil: 2, sun: 2.6, hemi: 0.45, lamp: 2, led: 0.5, glow: [1.6, 1.6], env: 0.55, houseWin: 0 });

  // the two screens: each shows the game, live, from a chase camera
  const mkScreen = (D) => { const rt = new THREE.WebGLRenderTarget(D === DS ? 1280 : 640, D === DS ? 720 : 360, { depthBuffer: true, type: THREE.HalfFloatType }); D.userData.scr.material = new THREE.MeshBasicMaterial({ map: rt.texture, color: 0xffffff }); return rt; };
  const rtS = mkScreen(DS), rtR = mkScreen(DR), gcam = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 900);
  let screens = null;   // { S: [pos, look], R: [pos, look] } or results cards
  const resultCard = (win) => { const c = canvas(1280, 720), g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, win ? "#ffd86a" : "#4a5a7a"); gr.addColorStop(1, win ? "#ff9a3a" : "#2a3048"); g.fillStyle = gr; g.fillRect(0, 0, 1280, 720);
    g.fillStyle = "rgba(255,255,255,0.95)"; g.beginPath(); g.roundRect(240, 150, 800, 420, 48); g.fill(); g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = win ? "#ff7a1a" : "#3a4a6a"; g.font = "400 130px 'Luckiest Guy'"; g.fillText(win ? "You win!" : "Match over!", 640, 290);
    g.fillStyle = "#2a2a34"; g.font = "800 46px Nunito"; g.fillText(win ? "Delivered with 1 second left" : "Sam delivered first", 640, 420);
    g.fillStyle = "#ffc83a"; g.beginPath(); g.arc(560, 500, 22, 0, TAU); g.fill(); g.fillStyle = "#2a2a34"; g.font = "900 44px Nunito"; g.textAlign = "left"; g.fillText(win ? "+ 500" : "+ 0", 596, 502);
    return ctex(c); };
  const cardWin = resultCard(true), cardLose = resultCard(false);
  K.onReset(() => { screens = null; zone.userData.k = 1; DS.userData.scr.material.map = rtS.texture; DR.userData.scr.material.map = rtR.texture; truck.userData.reset(); truck.visible = true; car.visible = true; PK.forEach((p) => (p.visible = false)); PG.forEach((p) => (p.visible = false)); sparks.visible = false; dust.forEach((d) => (d.visible = false)); mbox.userData.body.rotation.set(0, 0, 0); mbox.userData.flag.rotation.set(0, 0, 0); day(); });

  // sparks (the truck on its belly) and dust puffs
  const sparkGeo = new THREE.BoxGeometry(0.05, 0.05, 0.35), sparks = new THREE.InstancedMesh(sparkGeo, new THREE.MeshBasicMaterial({ color: 0xffd060, toneMapped: false }), 90); B.scene.add(sparks); sparks.visible = false;
  const dust = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xf0e8dc, roughness: 1, transparent: true, opacity: 0.8, depthWrite: false })); m.visible = false; B.scene.add(m); return m; });
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const sparkAt = (origin, t, k = 1, dir = 1) => { sparks.visible = k > 0.01; for (let i = 0; i < 90; i++) { const ph = (t * 3 + i * 0.137) % 1, a = (i * 2.399) % TAU;
      const p = origin.clone().add(V(-dir * ph * (2 + (i % 5)), 0.1 + Math.sin(ph * Math.PI) * (0.6 + (i % 3) * 0.3), Math.cos(a) * ph * 2.2)); E.set(0, Math.atan2(Math.cos(a), dir) * 0.8, 0); Q.setFromEuler(E);
      const s = (1 - ph) * k; M4.compose(p, Q, V(s, s, s)); sparks.setMatrixAt(i, M4); } sparks.instanceMatrix.needsUpdate = true; };
  const puff = (i, p, k) => { const d = dust[i]; d.visible = k > 0 && k < 1; d.position.copy(p).add(V(0, k * 0.6, 0)); d.scale.setScalar(0.4 + k * 2.4); d.material.opacity = 0.75 * (1 - k); };

  // ------------------------------------------------------------------ helpers
  const camB = (p, t, fov = 50) => { const c = use(B); aim(c, p, t, fov); return c; };
  const camR = (p, t, fov = 40) => { const c = use(R); aim(c, p, t, fov); return c; };
  const place = (o, x, y, z, yaw = 0, pitch = 0, roll = 0) => { o.position.set(x, y, z); o.rotation.set(roll, yaw, pitch, "YZX"); o.updateMatrixWorld(true); };
  const W2 = (o, v) => o.localToWorld(v.clone());
  // the driver, sitting in the cab (a card that turns to the camera; the cab is glass above the doors)
  const drive = (who, veh, o = {}) => { const s = veh.userData.seat; P(who, { pos: W2(veh, V(s.x, s.y - (veh === truck ? 0.33 : 0.3) + veh.userData.body.position.y, s.z)), sit: 0.42, armA: [1.0, 1.4], armB: [1.0, 1.4], tint: DAY, ...o }); };
  const seatSam = (D, C0) => C0.position.clone().add(V(0, 0, 0.02));
  const SIT = 0.47, sHead = (c, pos, sit = SIT) => pos.clone().add(V(0, sit + c.spec.bh + c.spec.headR * 0.62, 0));
  const TYPE = (lt, k = 1) => ({ armA: [1.0 + Math.sin(lt * 15) * 0.07 * k, 1.45], armB: [1.0 + Math.cos(lt * 13) * 0.07 * k, 1.45] });
  const pkSpin = (p, t, s = 1) => p.rotation.set(t * 2.1 * s, t * 1.3 * s, t * 1.7 * s);
  // the truck along the beach road: x along the road, with a little bounce
  const roadTruck = (x, z = -1.8, yaw = 0, bob = 0) => { place(truck, x, Math.abs(Math.sin(x * 0.9)) * 0.03 * bob, z, yaw); T.spin(x); };

  // ------------------------------------------------------------------ the HUD (in the game's style: white pills, a round minimap, a gauge)
  const pill = (g, x, y, w, h, fill = "rgba(255,255,255,0.95)") => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); };
  let clockV = 30;
  const hud = (o = {}) => draw((g) => {
    g.save(); g.shadowColor = "rgba(0,0,0,0.18)"; g.shadowBlur = 14; g.shadowOffsetY = 4;
    // coins and the job card, top left
    pill(g, 36, 70, 300, 84); g.shadowBlur = 0; g.fillStyle = "#ffc83a"; g.beginPath(); g.arc(80, 112, 26, 0, TAU); g.fill(); g.strokeStyle = "#e8a01a"; g.lineWidth = 5; g.stroke();
    g.fillStyle = "#26262e"; g.font = "900 46px Nunito"; g.textBaseline = "middle"; g.fillText((o.coins ?? 4250).toLocaleString("en-US"), 120, 114);
    g.shadowBlur = 14; g.fillStyle = "rgba(250,246,236,0.96)"; g.beginPath(); g.roundRect(36, 290, 470, 96, 22); g.fill(); g.shadowBlur = 0;
    g.fillStyle = "#ff8a1a"; g.beginPath(); g.roundRect(56, 308, 60, 60, 12); g.fill(); g.fillStyle = "#fff"; g.fillRect(72, 320, 28, 36); g.fillStyle = "#ff8a1a"; g.fillRect(77, 328, 18, 4); g.fillRect(77, 338, 18, 4); g.fillRect(77, 348, 12, 4);
    g.fillStyle = "#26262e"; g.font = "800 30px Nunito"; g.fillText("Rush order: beat the", 132, 322); g.fillText("short timer", 132, 358);
    // the timer, top centre
    const v = Math.max(0, o.clock ?? clockV), lo = v <= 10, pulse = lo ? 1 + 0.06 * Math.max(0, Math.sin((o.t ?? 0) * 12)) : 1;
    g.translate(W / 2, 128); g.scale(pulse, pulse); g.shadowBlur = 16; g.fillStyle = lo ? "#ff3a3a" : "#1f2536"; g.beginPath(); g.roundRect(-150, -54, 300, 108, 54); g.fill(); g.shadowBlur = 0;
    g.fillStyle = "#fff"; g.font = "400 82px 'Luckiest Guy'"; g.textAlign = "center"; g.fillText(`0:${String(Math.ceil(v - 1e-6)).padStart(2, "0")}`, 0, 8); g.setTransform(1, 0, 0, 1, 0, 0);
    // the rival, under the timer
    if (o.rival !== false) { g.shadowBlur = 12; pill(g, W / 2 - 170, 196, 340, 60, "rgba(255,255,255,0.95)"); g.shadowBlur = 0; g.fillStyle = "#e0483a"; g.beginPath(); g.arc(W / 2 - 132, 226, 16, 0, TAU); g.fill();
      g.fillStyle = "#26262e"; g.font = "800 30px Nunito"; g.textAlign = "left"; g.fillText(`Rico  ${o.rivalM ?? 240} m to drop-off`, W / 2 - 104, 228); }
    // the minimap, top right
    const mx = W - 150, my = 150, mr = 108; g.shadowBlur = 14; g.fillStyle = "#ffffff"; g.beginPath(); g.arc(mx, my, mr + 8, 0, TAU); g.fill(); g.shadowBlur = 0;
    g.save(); g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.clip(); g.fillStyle = "#8ad46a"; g.fillRect(mx - mr, my - mr, mr * 2, mr * 2); g.fillStyle = "#4ab8e8"; g.fillRect(mx - mr, my + 30, mr * 2, mr);
      g.fillStyle = "#6a6e7c"; g.fillRect(mx - mr, my - 4, mr * 2, 22); g.fillRect(mx + 18 - (o.mapX ?? 0), my - mr, 20, mr); g.fillStyle = "#f2dca6"; g.fillRect(mx - mr, my + 22, mr * 2, 10);
      g.fillStyle = "#5dff8a"; g.beginPath(); g.arc(mx + 58 - (o.mapX ?? 0), my - 20, 10, 0, TAU); g.fill(); g.fillStyle = "#e0483a"; g.beginPath(); g.arc(mx + 28 - (o.mapX ?? 0), my - 40 + (o.rivalY ?? 0), 8, 0, TAU); g.fill();
      g.translate(mx, my + 6); g.rotate(o.mapRot ?? Math.PI / 2); g.fillStyle = "#ff8a1a"; g.beginPath(); g.moveTo(0, -16); g.lineTo(12, 12); g.lineTo(0, 6); g.lineTo(-12, 12); g.closePath(); g.fill(); g.restore();
    g.shadowBlur = 12; pill(g, W - 262, 290, 150, 60); g.beginPath(); g.arc(W - 70, 320, 30, 0, TAU); g.fill(); g.shadowBlur = 0; g.fillStyle = "#26262e"; g.font = "900 28px Nunito"; g.textAlign = "left"; g.fillText("MAP", W - 214, 322);
    g.fillStyle = "#26262e"; g.fillRect(W - 80, 308, 7, 24); g.fillRect(W - 67, 308, 7, 24);
    // the speedometer, bottom right
    if (o.speed !== undefined) { const cx = W - 170, cy = H - 300, rr = 120; g.lineCap = "round"; g.lineWidth = 22; g.strokeStyle = "rgba(40,44,60,0.55)"; g.beginPath(); g.arc(cx, cy, rr, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
      const sk = clamp(o.speed / 200); const gr = g.createLinearGradient(cx - rr, 0, cx + rr, 0); gr.addColorStop(0, "#3ae0b0"); gr.addColorStop(0.6, "#ffd23a"); gr.addColorStop(1, "#ff5a3a"); g.strokeStyle = gr; g.beginPath(); g.arc(cx, cy, rr, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * sk)); g.stroke();
      g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "400 76px 'Luckiest Guy'"; g.lineWidth = 8; g.strokeStyle = "rgba(20,20,30,0.6)"; g.strokeText(String(Math.round(o.speed)), cx, cy + 6); g.fillText(String(Math.round(o.speed)), cx, cy + 6); g.font = "800 26px Nunito"; g.fillText("km/h", cx, cy + 56); }
    g.restore();
  });
  // a huge countdown number that slams in
  const bigNum = (txt, k, col = "#ffffff", yy = 0.43) => draw((g) => { if (k <= 0 || k >= 1) return; const s = k < 0.15 ? lerp(2.6, 1, easeOut(k / 0.15)) : 1 + (k - 0.15) * 0.25, a = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
    g.save(); g.globalAlpha = a; g.translate(W / 2, H * yy); g.scale(s, s); g.font = "400 380px 'Luckiest Guy'"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.lineWidth = 34; g.strokeStyle = "#1d1b1f"; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); });
  // speed lines from the edges
  const speedLines = (lt, k = 1) => draw((g) => { if (k <= 0) return; g.save(); g.globalAlpha = 0.55 * k; g.strokeStyle = "#ffffff"; g.lineCap = "round";
    for (let i = 0; i < 46; i++) { const a = i * 2.399 + Math.floor(lt * 14 + i) * 0.7, r0 = 560 + ((i * 97 + Math.floor(lt * 30) * 31) % 300), len = 160 + (i % 5) * 60; g.lineWidth = 3 + (i % 3) * 3;
      g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0 * 1.5); g.lineTo(W / 2 + Math.cos(a) * (r0 + len), H / 2 + Math.sin(a) * (r0 + len) * 1.5); g.stroke(); } g.restore(); });
  // the GPS: a little card with a turn arrow, then a cheerful arrow straight into the sea
  const gps = (k, stage) => draw((g) => { if (k <= 0) return; const s = easeOut(clamp(k * 3)); g.save(); g.translate(W / 2, H * 0.62); g.scale(s, s); g.shadowColor = "rgba(0,0,0,0.25)"; g.shadowBlur = 24;
    g.fillStyle = "#1f2536"; g.beginPath(); g.roundRect(-300, -170, 600, 340, 40); g.fill(); g.shadowBlur = 0; g.fillStyle = "#3ad07a"; g.beginPath(); g.roundRect(-300, -170, 600, 70, [40, 40, 0, 0]); g.fill();
    g.fillStyle = "#fff"; g.font = "900 40px Nunito"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("GPS", 0, -134);
    g.save(); g.translate(-160, 40); g.rotate(stage ? -0.25 : 0); g.lineWidth = 34; g.strokeStyle = "#ffffff"; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(30, 90); g.lineTo(30, -10); g.lineTo(-40, -10); g.stroke();
      g.fillStyle = "#fff"; g.beginPath(); g.moveTo(-90, -10); g.lineTo(-40, -55); g.lineTo(-40, 35); g.closePath(); g.fill(); g.restore();
    g.fillStyle = "#fff"; g.font = "900 54px Nunito"; g.textAlign = "left"; g.fillText("Turn left", -60, 0); g.font = "700 38px Nunito"; g.fillStyle = stage ? "#4ab8ff" : "#b8c0d0"; g.fillText(stage ? "into the ocean 🌊" : "in 20 m", -60, 70); g.restore(); });
  // the win screen
  const winScreen = (k, lt) => draw((g) => { if (k <= 0) return; g.save(); g.fillStyle = `rgba(20,24,40,${0.45 * clamp(k * 3)})`; g.fillRect(0, 0, W, H);
    const s = k < 0.2 ? easeOut(k / 0.2) * 1.08 : 1.08 - Math.min(0.08, (k - 0.2) * 0.4); g.translate(W / 2, H * 0.4); g.scale(s, s); g.rotate(-0.04);
    g.fillStyle = "#ffffff"; g.shadowColor = "rgba(0,0,0,0.3)"; g.shadowBlur = 40; g.beginPath(); g.roundRect(-430, -240, 860, 480, 60); g.fill(); g.shadowBlur = 0;
    g.fillStyle = "#ff8a1a"; g.font = "400 190px 'Luckiest Guy'"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("You win!", 0, -50);
    g.fillStyle = "#26262e"; g.font = "800 48px Nunito"; g.fillText("Delivered with 0:01 left", 0, 90); g.fillStyle = "#ffc83a"; g.beginPath(); g.arc(-70, 170, 26, 0, TAU); g.fill(); g.fillStyle = "#26262e"; g.font = "900 50px Nunito"; g.textAlign = "left"; g.fillText("+ 500", -32, 172);
    g.restore(); });

  // ------------------------------------------------------------------ the shots
  const SH = {
    hook(lt, s) {   // mid-air over the bay in slow motion: the truck, Sam yelling, packages floating all around. 30 seconds.
      const k = lt / s.dur, x = -36 + lt * 2.2, y = 4.6 + Math.sin(k * Math.PI) * 0.6; B.setFocus(V(x, 0, 0));
      place(truck, x, y, -0.5, 0.15, 0.18 - k * 0.12, Math.sin(lt * 1.3) * 0.08); T.spin(lt * 2);
      drive(sam, truck, { expr: "shock", look: [0.3, 0.2], armA: [2.7, 0.8], armB: [2.6, 0.7], bounce: 0 });
      PK.slice(1, 8).forEach((p, i) => { p.visible = true; const a = i * 0.9 + lt * 0.4; p.position.set(x + 0.5 + Math.cos(a) * (2.4 + i * 0.25), y + 1.2 + Math.sin(i * 1.7 + lt * 0.8) * 1.8, -0.5 + Math.sin(a) * (2.0 + (i % 3) * 0.5) - 0.8); pkSpin(p, lt * 0.5 + i, 0.6); });
      camB(W2(truck, V(lerp(5.4, 4.4, ease(k)), lerp(1.55, 1.75, k), lerp(-6.4, -5.4, k))), W2(truck, V(0.4, 1.5, 0)), lerp(46, 42, k)); hand(K.cur.camera, 0.03, lt);
      const n = wordAt(s, "h1", /^thirty/i, 0.2); bigNum("30", (lt - n + 0.1) / 1.6, "#ffd23a", 0.27); hud({ clock: 30, t: lt, speed: 88, rivalM: 410 });
      return { post: dofTo(W2(truck, V(1.2, 1.6, 0)), 0.0005, 0.006), capY: H * 0.74 };
    },
    setup(lt, s) {   // the room: two friends, two desks, two screens. Push into Sam's screen... and through it, into the game
      day(); const a = wordAt(s, "s1", /^delivery/i, 0.3), dive = wordAt(s, "s1", /^whoever/i, 0.75) - 0.2;
      const pS = seatSam(DS, CS), pR = seatSam(DR, CR);
      const tx = -110 + lt * 8, cz = 118 - lt * 6; screens = { S: [V(tx - 8, 3.2, -5.4), V(tx + 4, 1, -1.6)], R: [V(ROAD.side + 5, 3.4, cz + 9), V(ROAD.side + 1.8, 1, cz - 3)] };
      roadTruck(tx); place(car, ROAD.side + 1.8, 0, cz, -Math.PI / 2); C.spin(lt * 6);
      if (lt < dive) {
        const k = ease(clamp(lt / dive));
        if (lt < a) { const kk = ease(clamp(lt / a)); camR(V(lerp(-2.15, -2.05, kk), lerp(1.95, 1.85, kk), lerp(-2.1, -2.0, kk)), V(0.25, 0.95, -0.95), lerp(52, 48, kk)); }
        else { const kk = ease(clamp((lt - a) / (dive - a))), sp = DS.userData.screenPos(); camR(sp.clone().add(V(lerp(-0.4, 0.0, kk), lerp(0.32, 0.01, kk), lerp(1.3, 0.36, kk))), sp, lerp(44, 30, kk)); }
        P(sam, { pos: pS, sit: SIT, back: true, expr: "determined", ...TYPE(lt) }); P(rico, { pos: pR, sit: SIT, back: true, expr: "smile", ...TYPE(lt + 1) });
        if (lt < a) { P(sam, { pos: pS, sit: SIT, back: false, expr: "determined", look: [0.4, 0.3], ...TYPE(lt) }); P(rico, { pos: pR, sit: SIT, back: false, expr: "smile", look: [-0.4, 0.3], ...TYPE(lt + 1) }); }
        const sp = DS.userData.screenPos(); return { post: dofTo(lt < a ? sHead(sam, pS) : sp, 0.0008, 0.008), capY: H * 0.74 };
      }
      // inside the game: the same chase view as Sam's screen, opening out
      const k = ease(clamp((lt - dive) / (s.dur - dive))), x = -110 + lt * 8; B.setFocus(V(x, 0, 0));
      camB(V(x - 8 + k * 3, lerp(3.2, 2.2, k), lerp(-5.4, -6.0, k)), V(x + 4 - k * 2.5, 1.2, -1.6), lerp(30, 50, k));
      drive(sam, truck, { expr: "determined", look: [0.6, 0] }); hud({ clock: 26 - k * 0.6, t: lt, speed: 96, rivalM: 330 }); speedLines(lt, 0.5);
      return { post: { dof: null }, capY: H * 0.74, fx: { flash: clamp(1 - (lt - dive) / 0.25) * 0.8 } };
    },
    ramp(lt, s) {   // the giant ramp: up, out, and over the road, packages spilling, the truck turning in the air. Then down: BOOM
      const r = wordAt(s, "s2", /^ramp/i, 0.6), t0 = r - 0.9, X = PLACES.ramp.x;
      const pre = lt < t0, k = clamp((lt - t0) / 1.9), slow = lt < t0 ? 1 : 0.42;
      let x, y, pitch;
      if (pre) { x = X - 30 + lt / Math.max(0.1, t0) * 26; y = 0; pitch = 0; if (x > X - 4) { const u = (x - (X - 4)) / 7.2; y = u * u * 2.4; pitch = u * 0.35; } roadTruck(x, 0, 0, 1); truck.position.y = y; truck.rotation.z = pitch; }
      else { const u = k; x = X + 3 + u * 20; y = 2.4 + u * 9 - u * u * 9.8 + 0.0; pitch = 0.35 - u * 0.7; place(truck, x, Math.max(0, y), 0, Math.sin(u * 3) * 0.2, pitch, Math.sin(u * 4) * 0.25); T.spin(x); }
      B.setFocus(V(x, 0, 0));
      drive(sam, truck, { expr: pre ? "determined" : "shock", look: [0.5, 0.3], armA: pre ? [1.0, 1.4] : [2.7, 0.8], armB: pre ? [1.0, 1.4] : [2.6, 0.7] });
      // the packages fly out of the back
      PK.slice(1, 7).forEach((p, i) => { p.visible = !pre; if (pre) return; const u = k, d = 0.08 * i; const px = X + 2 + (u - d) * (12 + i * 1.5), py = Math.max(0.3, 3.6 + (u - d) * (8 + i) - (u - d) * (u - d) * (16 + i * 2)), pz = Math.sin(i * 2.1) * (u - d) * (4 + i);
        p.position.set(px, py, pz); pkSpin(p, u * 3 + i, 1.4); });
      if (pre) { const kk = ease(clamp(lt / t0)); camB(V(x - lerp(7.5, 6.0, kk), lerp(1.3, 1.0, kk), lerp(-3.8, -3.2, kk)), V(x + 6, 1.4 + y * 0.5, 0.3), lerp(48, 54, kk)); }
      else camB(V(X + 9, 0.5, -3.2), V(x, Math.max(1, y + 1), 0), 56);   // from the road, looking up as it flies over
      const land = t0 + 1.9 / 1; if (lt > land) shake(K.cur.camera, 0.08 * clamp(1 - (lt - land) / 0.5), lt);
      hud({ clock: 23 - lt * 0.5, t: lt, speed: pre ? 118 : 131, rivalM: 270 }); speedLines(lt, pre ? 0.4 : 0.8);
      return { post: { dof: null }, capY: H * 0.74, fx: { chroma: pre ? 0 : 0.3 } };
    },
    pigeons(lt, s) {   // a flock bursts up off the road and buries the windscreen; one stays, staring at Sam
      const k = ease(clamp(lt / s.dur)), x = -10 + lt * 9; roadTruck(x, -1.8, Math.sin(lt * 6) * 0.12, 1); B.setFocus(V(x, 0, 0));
      const f = W2(truck, V(2.4, 1.6, 0));
      PG.forEach((p, i) => { p.visible = true; const ph = i * 0.73, a = lt * (1.6 + (i % 4) * 0.4) + ph, u = (i * 0.618) % 1;
        p.position.copy(W2(truck, V(2.4 + u * 2.6 + Math.sin(a * 0.8) * 0.4, 1.0 + ((i * 0.37) % 1) * 1.5 + Math.sin(a) * 0.25, (((i * 0.43) % 1) - 0.5) * 2.6 + Math.cos(a) * 0.3))); p.rotation.set(0, Math.PI * 0.5 + Math.sin(a) * 1.2, Math.sin(a * 1.3) * 0.3); p.userData.flap(lt + i, 1); });
      const star = PG[0]; star.position.copy(W2(truck, V(2.18, 1.42, 0.15))); star.rotation.set(0, Math.PI, 0); star.userData.flap(lt, 0.15);   // the one on the bonnet, staring in
      camB(W2(truck, V(lerp(9.5, 8.2, k), lerp(1.9, 1.8, k), lerp(1.6, 1.0, k))), W2(truck, V(1.6, 1.5, 0)), 36); shake(K.cur.camera, 0.03, lt);
      drive(sam, truck, { expr: lt < 0.5 ? "surprised" : "angry", look: [0.6, 0.1], armA: [2.2 + Math.sin(lt * 14) * 0.4, 0.8], armB: [2.0 + Math.cos(lt * 13) * 0.4, 0.8] });
      hud({ clock: 19 - lt * 0.5, t: lt, speed: 74, rivalM: 210 });
      return { post: dofTo(W2(truck, V(1.3, 1.6, 0)), 0.0006, 0.007), capY: H * 0.76 };
    },
    gps(lt, s) {   // TURN LEFT. Into the ocean? The truck swerves onto the sand and stops a metre from the water
      const tl2 = wordAt(s, "s4", /^turn/i, 0.3), oc = wordAt(s, "s4", /^ocean/i, 0.7), k = clamp((lt - tl2) / (s.dur - tl2 + 0.4));
      PG.forEach((p) => (p.visible = false));
      const x0 = 6, path = (u) => { const ue = easeOut(u); return V(x0 + ue * 12, 0, -1.8 - ue * ue * 22); };
      const p = path(k), p2 = path(Math.min(1, k + 0.02)), yaw = -Math.atan2(p2.z - p.z, p2.x - p.x + 1e-6); place(truck, p.x, p.z < -11 ? -0.2 : 0, p.z, k > 0.95 ? yaw + (k - 0.95) * 3 : yaw); T.spin(k * 30); B.setFocus(p);
      if (lt < tl2) { roadTruck(x0 - (tl2 - lt) * 9, -1.8); }
      for (let i = 0; i < 4; i++) puff(i, W2(truck, V(-1.8, 0, (i % 2 ? 1 : -1) * 0.9)), ((lt * 1.6 + i * 0.25) % 1) * (k > 0.3 ? 1 : 0));
      drive(sam, truck, { expr: lt > oc ? "worried" : "bored", look: [-0.5, 0.2] });
      const kk = ease(clamp(lt / s.dur)); camB(V(lerp(10, 16, kk), lerp(12, 9, kk), lerp(8, 6, kk)), V(lerp(8, 15, kk), 0, lerp(-4, -14, kk)), 46);
      gps(lt > tl2 - 0.2 ? (lt - tl2 + 0.2) : 0, lt > oc - 0.2 ? 1 : 0); hud({ clock: 15 - lt * 0.5, t: lt, speed: 52, rivalM: 150 });
      return { post: { dof: null }, capY: H * 0.32 };
    },
    rico(lt, s) {   // meanwhile: the Comet GT flying down the hill toward the drop-off, Rico grinning
      dust.forEach((d) => (d.visible = false)); const k = ease(clamp(lt / s.dur)), z = 46 - lt * 10; place(car, ROAD.side + 1.8, 0, z, -Math.PI / 2); C.spin(lt * 10); B.setFocus(V(ROAD.side, 0, z));
      place(truck, -100, 0, 0); drive(rico, car, { expr: "smile", look: [0.4, 0.2], armA: [1.0, 1.3], armB: [1.0, 1.3] });
      camB(V(ROAD.side + lerp(-3.5, -2.6, k), lerp(1.0, 1.3, k), z - lerp(6.5, 5.2, k)), V(ROAD.side + 1.8, 1.0, z + 1), lerp(42, 48, k)); hand(K.cur.camera, 0.04, lt);
      hud({ clock: 12.5 - lt * 0.5, t: lt, speed: 64, rivalM: Math.round(60 - lt * 14) }); speedLines(lt, 0.3);
      return { post: dofTo(W2(car, V(-0.2, 1.1, 0)), 0.0006, 0.007), capY: H * 0.74 };
    },
    wheels(lt, s) {   // TEN. Racing back on the road; pop, pop, pop, pop: the wheels go, the truck slams down and slides in sparks
      const ten = wordAt(s, "s6", /^ten/i, 0.1), off = wordAt(s, "s6", /^fell/i, 0.65) - 0.25, X0 = 12;
      let x; if (lt < off) x = X0 + lt * 9; else { const u = lt - off; x = X0 + off * 9 + 9 * u - 2.2 * u * u; if (u > 2) x = X0 + off * 9 + 9 * 2 - 2.2 * 4; }
      x = Math.min(x, 33); B.setFocus(V(x, 0, 0));
      const u = Math.max(0, lt - off);
      place(truck, x, 0, 1.2, u > 0 ? Math.min(0.5, u * 0.3) : 0); T.spin(x);
      T.body.position.y = u > 0 ? -0.42 * clamp(u / 0.12) : 0; T.body.rotation.x = u > 0 ? Math.sin(u * 9) * 0.05 * Math.exp(-u) : 0;
      T.wheels.forEach((w, i) => { w.position.copy(w.userData.home); if (u > 0) { const d = u * (5 + i), sd = i % 2 ? -1 : 1; w.position.add(V((i < 2 ? 1 : -1) * d * 0.4, Math.abs(Math.sin(u * 7 + i)) * 0.9 * Math.exp(-u * 0.6), sd * d)); w.rotation.z = -u * 12; w.rotation.x = u * 2 * sd; } });
      if (u > 0 && u < 2.2) sparkAt(W2(truck, V(-0.5, 0.1, 0)), lt, clamp(1 - u / 2.2), 1); else sparks.visible = false;
      drive(sam, truck, { expr: u > 0 ? "shock" : "determined", look: [0.5, 0.2], armA: u > 0 ? [2.7, 0.8] : [1.0, 1.4], armB: u > 0 ? [2.6, 0.7] : [1.0, 1.4], bounce: u > 0 && u < 0.3 ? 0.08 : 0 });
      const kk = ease(clamp(lt / s.dur)); camB(V(x + lerp(5, 3.5, kk), lerp(0.7, 0.9, kk), lerp(-5.5, -6.2, kk)), V(x, 0.9, 1.2), 50); if (u > 0 && u < 0.35) shake(K.cur.camera, 0.08, lt);
      bigNum("10", (lt - ten + 0.05) / 1.3, "#ff4a3a"); hud({ clock: 10.6 - Math.max(0, lt - ten) * 0.55, t: lt, speed: u > 0 ? Math.max(0, 108 - u * 50) : 108, rivalM: 70 });
      return { post: { dof: null }, capY: H * 0.74 };
    },
    run(lt, s) {   // he jumps out, grabs the package and runs; Rico's car screams round the corner behind him. FIVE.
      sparks.visible = false; const five = wordAt(s, "s7", /^five/i, 0.75), g0 = wordAt(s, "s7", /^grabbed/i, 0.25);
      place(truck, 33, 0, 1.2, 0.5); T.body.position.y = -0.42; T.wheels.forEach((w) => (w.visible = false));
      const ru = clamp((lt - g0) / (s.dur - g0 + 0.9)), pos = V(lerp(34.2, 39.2, ru), 0, lerp(2.4, 5.0, ru)); B.setFocus(pos);
      const step = Math.abs(Math.sin(lt * 11));
      if (lt < g0) P(sam, { pos: W2(truck, V(1.3, 0, 1.4)), expr: "determined", look: [0.4, 0], armA: [1.3, 1.2], armB: [1.3, 1.2], props: {}, tint: DAY });
      else P(sam, { pos: pos.clone().add(V(0, step * 0.12, 0)), walk: lt * 2.2, amt: 1.2, dir: 1, expr: "determined", look: [0.6, 0], props: { A: "box" }, armA: [1.6, 1.5], armB: [1.6, 1.5], tilt: -0.15, tint: DAY });
      // Rico's car: round the corner behind
      const cu = clamp((lt - g0 + 0.3) / (s.dur - g0 + 0.3)), cz = lerp(16, 3.8, ease(cu)), cx = ROAD.side + 1.8 + Math.max(0, (cu - 0.6) / 0.4) * 4; place(car, cx, 0, cz, -Math.PI / 2 + Math.max(0, (cu - 0.55) / 0.45) * (Math.PI / 2)); C.spin(lt * 10);
      drive(rico, car, { expr: "angry", look: [0.4, 0], armA: [1.0, 1.3], armB: [1.0, 1.3] });
      const kk = ease(clamp(lt / s.dur)); camB(V(pos.x + lerp(2.4, 3.0, kk), lerp(0.55, 0.7, kk), pos.z - lerp(3.6, 3.0, kk)), pos.clone().add(V(0.2, 0.9, 0)), lerp(52, 46, kk)); hand(K.cur.camera, 0.04, lt);
      bigNum("5", (lt - five + 0.05) / 1.1, "#ff4a3a"); hud({ clock: lt < five ? 8 - (lt / five) * 2.9 : 5, t: lt, speed: undefined, rivalM: Math.round(40 - cu * 25) });
      return { post: dofTo(pos.clone().add(V(0, 1, 0)), 0.0006, 0.007), capY: H * 0.76 };
    },
    slip(lt, s) {   // THREE. Slow motion: his foot catches, the package leaves his hands and turns in the air
      const sl = wordAt(s, "s8", /^slipped/i, 0.6) - 0.35, three = wordAt(s, "s8", /^three/i, 0.05), sp = V(39.2, 0, 5.0);
      const u = Math.max(0, lt - sl) * 0.35;   // slow time
      P(sam, { pos: sp.clone().add(V(u * 0.6, 0, u * 0.3)), walk: lt < sl ? lt * 2.2 : sl * 2.2, amt: 1.2, dir: 1, expr: lt < sl ? "determined" : "shock", look: [0.7, 0.4], props: lt < sl ? { A: "box" } : {}, armA: lt < sl ? [1.6, 1.5] : [2.4, 0.4], armB: lt < sl ? [1.6, 1.5] : [2.3, 0.3], tilt: lt < sl ? -0.15 : -0.15 - u * 0.9, tint: DAY });
      hero.visible = lt >= sl; const hp = V(39.9 + u * 3.0, 1.05 + u * 2.2 - u * u * 3.5, 5.3 + u * 1.0); hero.position.copy(hp); pkSpin(hero, u * 2.5, 1);
      B.setFocus(sp); const kk = ease(clamp(lt / s.dur));
      camB(V(lerp(42.6, 42.9, kk), lerp(0.5, 0.6, kk), lerp(1.4, 1.7, kk)), V(lerp(39.6, 40.2, kk), 1.05, 5.2), lerp(48, 44, kk));
      place(car, ROAD.side + 5.8 + lt * 1.2, 0, 3.2, 0); C.spin(lt * 3); drive(rico, car, { expr: "smile", look: [0.6, 0] });
      bigNum("3", (lt - three + 0.05) / 1.0, "#ff4a3a"); hud({ clock: 3, t: lt, rivalM: 12 });
      return { post: dofTo(hp, 0.0007, 0.008), capY: H * 0.76, fx: { chroma: 0.25, vignette: 0.45 } };
    },
    bounce(lt, s) {   // it hits the top of the mailbox (the flag flips up) and pops high, end over end, toward the zone
      const hit = 0.35, mb = PLACES.mailbox, top = V(mb.x, 1.42, mb.z), zc = PLACES.zone;
      let hp; if (lt < hit) { const k = lt / hit; hp = V(lerp(40.8, top.x, k), lerp(1.6, top.y + 0.25, k) + Math.sin(k * Math.PI) * 0.3, lerp(5.6, top.z, k)); }
      else { const k = clamp((lt - hit) / (s.dur - hit + 0.8)); hp = V(lerp(top.x, lerp(top.x, zc.x, 0.75), k), top.y + 0.25 + k * 3.6 - k * k * 1.6, lerp(top.z, lerp(top.z, zc.z, 0.75), k)); }
      hero.visible = true; hero.position.copy(hp); pkSpin(hero, lt * 1.2 + 2, 1);
      const w = lt > hit ? Math.exp(-(lt - hit) * 3) * Math.sin((lt - hit) * 30) : 0; mbox.userData.body.rotation.z = w * 0.25; mbox.userData.flag.rotation.x = lt > hit ? -Math.min(1.5, (lt - hit) * 10) : 0;
      B.setFocus(top); const kk = ease(clamp(lt / s.dur));
      camB(V(lerp(39.0, 38.6, kk), lerp(1.0, 1.6, kk), lerp(8.2, 8.8, kk)), hp.clone().lerp(top, 0.4), lerp(46, 52, kk));
      P(sam, { pos: V(40.2, 0, 5.5), expr: "shock", look: [0.5, 0.5], armA: [2.7, 0.6], armB: [2.6, 0.5], tilt: -0.5, tint: DAY });
      place(car, ROAD.side + 7.5 + lt * 2, 0, 3.2, 0); C.spin(lt * 3); drive(rico, car, { expr: "surprised", look: [0.7, 0.4] });
      hud({ clock: 2, t: lt, rivalM: 6 });
      return { post: dofTo(hp, 0.0005, 0.006), capY: H * 0.24, fx: { chroma: 0.2 } };
    },
    land(lt, s) {   // ...and in. Dead centre. The zone flares; 0:01; YOU WIN
      const zc = PLACES.zone, inT = wordAt(s, "s10", /^in/i, 0.2) - 0.05, one = wordAt(s, "s10", /^one/i, 0.55);
      const k = clamp(lt / Math.max(0.2, inT)), from = V(lerp(PLACES.mailbox.x, zc.x, 0.75), 3.2, lerp(PLACES.mailbox.z, zc.z, 0.75));
      let hp = lt < inT ? from.clone().lerp(V(zc.x, 0.32, zc.z), k).add(V(0, Math.sin(k * Math.PI) * 0.6, 0)) : V(zc.x, 0.32 + Math.abs(Math.sin((lt - inT) * 9)) * 0.25 * Math.exp(-(lt - inT) * 5), zc.z);
      hero.visible = true; hero.position.copy(hp); if (lt < inT) pkSpin(hero, 2 + lt * 2.4, 1); else hero.rotation.set(0, 0.3, 0);
      zone.userData.wall.scale.y = lt > inT ? 1 + Math.min(1.5, (lt - inT) * 6) * Math.exp(-(lt - inT) * 2) : 1;
      B.setFocus(zc); const kk = ease(clamp(lt / s.dur));
      if (lt < one - 0.1) camB(V(zc.x + lerp(-2.6, -2.2, kk), lerp(1.0, 1.4, kk), zc.z - lerp(4.0, 3.4, kk)), V(zc.x, 0.6, zc.z), 50);
      else { zone.userData.k = 0.25; camB(V(zc.x - lerp(2.0, 2.2, kk), lerp(2.7, 3.0, kk), zc.z - lerp(5.4, 5.8, kk)), V(zc.x, 0.45, zc.z), 40); }
      P(sam, { pos: V(41.0, 0, 6.6), expr: lt > inT ? "laugh" : "shock", look: [0.5, 0.2], armA: lt > inT ? [2.9, 0.5] : [2.6, 0.5], armB: lt > inT ? [2.9, 0.5] : [2.6, 0.5], bounce: lt > inT ? Math.abs(Math.sin(lt * 9)) * 0.1 : 0, tint: DAY });
      place(car, 42.4, 0, 2.6, 0.12); drive(rico, car, { expr: "shock", look: [0.7, 0.4] });
      if (lt > inT) { K.sparkle(V(zc.x, 1.2, zc.z), lt, 1, 220); }
      bigNum("1", (lt - one + 0.05) / 1.0, "#ffd23a"); hud({ clock: lt > inT ? 1 : 1.6, t: lt, rivalM: 0 });
      return { post: { dof: null }, capY: H * 0.76, fx: { flash: lt > inT ? clamp(1 - (lt - inT) / 0.25) * 0.5 : 0 } };
    },
    react(lt, s) {   // YOU WIN; then the room: Rico frozen in front of "Match over!"; Sam going absolutely nuts
      const zc = PLACES.zone; const v = 1.1;
      if (lt < v) { hero.visible = true; hero.position.set(zc.x, 0.32, zc.z); hero.rotation.set(0, 0.3, 0); B.setFocus(zc); camB(V(zc.x - 5.8, 2.9, zc.z - 7.8), V(zc.x - 1.5, 0.9, zc.z - 2), 50);
        P(sam, { pos: V(41.0, 0, 6.6), expr: "laugh", armA: [2.9, 0.5], armB: [2.9, 0.5], bounce: Math.abs(Math.sin(lt * 9)) * 0.1, tint: DAY }); place(car, 42.4, 0, 2.6, 0.12); drive(rico, car, { expr: "shock" });
        winScreen(0.35 + lt / v * 0.65, lt); K.confetti(lt, 1); return { post: { dof: null }, capY: H * 0.76 }; }
      day(); screens = "results"; DS.userData.scr.material.map = cardWin; DR.userData.scr.material.map = cardLose;
      const t = lt - v, st = wordAt(s, "s11", /^there/i, 0.45), pS = seatSam(DS, CS), pR = seatSam(DR, CR);
      if (lt < st) {   // Rico, frozen, the screen light on his face
        const k = ease(clamp(t / (st - v))), h = sHead(rico, pR);
        camR(h.clone().add(V(lerp(-0.1, -0.05, k), lerp(-0.02, 0.0, k), lerp(-0.98, -0.86, k))), h.clone().add(V(0, -0.08, 0)), lerp(50, 47, k));
        P(rico, { pos: pR, sit: SIT, expr: "bored", look: [0, -0.05], armA: [0.95, 1.45], armB: [0.95, 1.45], tint: "#c8d2ea" });
        P(sam, { pos: pS.clone().add(V(0.1, 0, 0.3)), expr: "laugh", look: [0.5, 0.2], armA: [2.9 + Math.sin(lt * 10) * 0.15, 0.5], armB: [2.9 + Math.cos(lt * 10) * 0.15, 0.5], bounce: Math.abs(Math.sin(lt * 8)) * 0.12 });
        return { post: dofTo(h, 0.0012, 0.011), capY: H * 0.76 };
      }
      // the two of them: Sam up and dancing, Rico still staring
      const k = ease(clamp((lt - st) / (s.dur - st)));
      camR(V(lerp(2.1, 2.0, k), lerp(1.6, 1.55, k), lerp(-1.95, -1.85, k)), V(-0.2, 0.95, -0.75), lerp(52, 48, k));
      P(rico, { pos: pR, sit: SIT, expr: "bored", look: [-0.1, -0.05], talk: 0.5, armA: [0.95, 1.45], armB: [0.95, 1.45] });
      P(sam, { pos: V(-0.45, 0, -0.35), expr: "laugh", look: [0.3, 0.2], armA: [2.9 + Math.sin(lt * 10) * 0.2, 0.5], armB: [2.9 + Math.cos(lt * 10) * 0.2, 0.5], bounce: Math.abs(Math.sin(lt * 8)) * 0.14, tilt: Math.sin(lt * 5) * 0.12 });
      K.confetti(lt, 0.35);
      return { post: dofTo(sHead(rico, pR), 0.0008, 0.008), capY: H * 0.24 };
    },
  };

  // after the poses: the game world ticks, and the two screens get their pictures
  const update = (cur, t, o) => {
    B.update(t);
    if (!screens || screens === "results") return;
    for (const [key, rt] of [["S", rtS], ["R", rtR]]) { const [p, q] = screens[key]; gcam.position.copy(p); gcam.lookAt(q); gcam.updateProjectionMatrix();
      const vis = K.all.filter((c) => c.group.visible && c.group.parent === B.scene); vis.forEach((c) => c.face(gcam, B.sunDir));
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(B.scene, gcam); renderer.setRenderTarget(null); vis.forEach((c) => c.face(cur.camera, R.sunDir)); }
  };
  return K.makeRoute(SH, { CAPY: {}, update, cta: {
    at: (a, b, wt) => ({ freeText: "CHALLENGE YOUR FRIENDS", chips: [["ONLY ON PULSEBOX", "#ff8a1a"]], tFree: a.t + 0.05, genres: [wt(b, /^only/i)], t18: wt(b, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
}
