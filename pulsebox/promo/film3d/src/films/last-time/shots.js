// THE LAST TIME WE PLAYED. Now: a boy alone at his computer, the chair beside him empty, rain on the window. Then:
// warm, gold afternoons with his best friend Eli (snacks, bad jokes, Turbo Laps on Pulsebox, every single day). Eli's
// family has to move, far away. Their last afternoon, they don't talk about it; they just keep playing. "One more
// game?" "Yeah. One more." The next morning the truck pulls away in the rain, Eli waving from the window. Days pass;
// the room goes grey and quiet. Then his phone lights up: "One more game?" Two bedrooms, miles apart, the same race,
// both of them laughing; the colour comes back.
import * as THREE from "three";
import { createKidRoom } from "../../sets/kidroom.js";
import { makeHauler } from "../../sets/bayworld.js";
import { makeKit, W, H, TAU, sm } from "../../sets/folkkit.js";
import { V, clamp, lerp, ease, aim, canvas, ctex, hand, hdri } from "../../sets/kit.js";

const CAST = {
  me: { h: 1.5, headR: 0.205, bw: 0.3, bh: 0.5, top: "#4f8a5e", bottom: "#2c3040", split: 0.3, pattern: "hoodie", patC: "#e8f0e0", hat: "none", hair: "bangs", hairC: "#4a2c1a" },
  eli: { h: 1.54, headR: 0.205, bw: 0.3, bh: 0.52, top: "#e8704a", bottom: "#33405a", split: 0.32, pattern: "stripes", patC: "#ffe0c8", hat: "none", hair: "curly", hairC: "#c0782e", freckles: true },
};
const SUN = "#fff0d8", GOLD = "#ffd8a8", GREY = "#b8c0cc", DUSK = "#9aa8c8", LAMP = "#ffe6c4";
const easeOut = (k) => 1 - Math.pow(1 - k, 3);

// the race on the screens: a little top-down circuit (the cars lap it), or the room-code lobby
function raceScreen() {
  const c = canvas(1024, 576), g = c.getContext("2d"), tex = ctex(c);
  const track = (u, r = 1) => [512 + Math.cos(u) * 330 * r, 300 + Math.sin(u) * 170 * r];
  const draw = (t, o = {}) => {
    if (o.lobby) { const gr = g.createLinearGradient(0, 0, 0, 576); gr.addColorStop(0, "#2a1a5a"); gr.addColorStop(1, "#ff6a3a"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 576);
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.font = "400 96px 'Luckiest Guy'"; g.fillText("TURBO LAPS", 512, 120);
      g.fillStyle = "rgba(255,255,255,0.92)"; g.beginPath(); g.roundRect(262, 200, 500, 170, 30); g.fill(); g.fillStyle = "#2a1a5a"; g.font = "900 34px Nunito"; g.fillText("ROOM CODE", 512, 240); g.font = "400 96px 'Luckiest Guy'"; g.fillText("K7Q2", 512, 318);
      [["ELI", "#e8704a", 380], ["YOU", "#4f8a5e", 644]].forEach(([n, col, x], i) => { const on = (o.join ?? 1) > i * 0.5; g.fillStyle = on ? col : "rgba(255,255,255,0.3)"; g.beginPath(); g.roundRect(x - 110, 410, 220, 90, 24); g.fill(); g.fillStyle = "#fff"; g.font = "900 40px Nunito"; g.fillText(on ? `${n} ✓` : "...", x, 456); });
      tex.needsUpdate = true; return; }
    g.fillStyle = "#5ab84a"; g.fillRect(0, 0, 1024, 576); for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)"; g.fillRect(i * 26, 0, 13, 576); }
    g.lineCap = "round"; g.strokeStyle = "#e83a3a"; g.lineWidth = 104; g.setLineDash([26, 26]); g.beginPath(); g.ellipse(512, 300, 330, 170, 0, 0, TAU); g.stroke(); g.setLineDash([]);
    g.strokeStyle = "#5a5e6a"; g.lineWidth = 90; g.beginPath(); g.ellipse(512, 300, 330, 170, 0, 0, TAU); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.6)"; g.lineWidth = 3; g.setLineDash([18, 16]); g.beginPath(); g.ellipse(512, 300, 330, 170, 0, 0, TAU); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#fff" : "#222"; g.fillRect(830 + (i % 2) * 0, 255 + i * 11, 22, 11); }
    const cars = [[t * 1.25 + 0.15, "#e8704a", 1.08], [t * 1.25 + (o.gap ?? 0.0), "#4f8a5e", 0.92]];
    for (const [u, col, r] of cars) { const [x, y] = track(u, r), [x2, y2] = track(u + 0.02, r); g.save(); g.translate(x, y); g.rotate(Math.atan2(y2 - y, x2 - x)); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(-26, -12, 56, 30); g.fillStyle = col; g.beginPath(); g.roundRect(-30, -16, 60, 32, 10); g.fill(); g.fillStyle = "#fff"; g.fillRect(8, -10, 12, 20); g.restore();
      if (o.drift) { g.fillStyle = "rgba(255,255,255,0.35)"; for (let k = 1; k < 6; k++) { const [px, py] = track(u - k * 0.03, r); g.beginPath(); g.arc(px, py, 10 - k, 0, TAU); g.fill(); } } }
    g.fillStyle = "rgba(20,16,40,0.75)"; g.beginPath(); g.roundRect(24, 20, 220, 64, 18); g.fill(); g.beginPath(); g.roundRect(780, 20, 220, 64, 18); g.fill();
    g.fillStyle = "#fff"; g.font = "400 44px 'Luckiest Guy'"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(`LAP ${o.lap ?? 2}/3`, 46, 56); g.textAlign = "right"; g.fillText(o.pos ?? "1st", 978, 56);
    g.textAlign = "left"; g.font = "400 30px 'Luckiest Guy'"; g.fillStyle = "rgba(255,255,255,0.85)"; g.fillText("TURBO LAPS", 30, 546);
    tex.needsUpdate = true;
  };
  return { tex, draw };
}

// rain running down the window glass (a canvas on a plane just inside the pane)
function windowRain(w, h) {
  const c = canvas(384, 384), g = c.getContext("2d"), tex = ctex(c); const drops = Array.from({ length: 70 }, (_, i) => ({ x: (i * 97.3) % 384, y0: (i * 53.7) % 384, s: 0.3 + ((i * 0.37) % 1) * 0.9, r: 2 + (i % 4) }));
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.9 }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  const draw = (t, k) => { g.clearRect(0, 0, 384, 384); if (k <= 0) { tex.needsUpdate = true; m.visible = false; return; } m.visible = true;
    for (const d of drops) { const y = (d.y0 + t * 60 * d.s) % 420 - 20; g.strokeStyle = `rgba(220,235,255,${0.35 * k})`; g.lineWidth = d.r * 0.6; g.beginPath(); g.moveTo(d.x, y - 26 * d.s); g.lineTo(d.x + Math.sin(y * 0.05) * 2, y); g.stroke();
      g.fillStyle = `rgba(235,245,255,${0.55 * k})`; g.beginPath(); g.arc(d.x, y, d.r, 0, TAU); g.fill(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(230,240,255,${0.35 * k})`; g.beginPath(); g.arc((i * 61.1) % 384, (i * 89.3) % 384, 1.5 + (i % 3), 0, TAU); g.fill(); }
    tex.needsUpdate = true; };
  return { m, draw };
}
// rain outside: thin streaks falling in a box
function outsideRain(n, box0, box1) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.008, 0.35, 0.008), new THREE.MeshBasicMaterial({ color: 0xc8d4e8, transparent: true, opacity: 0.45, depthWrite: false }), n), M = new THREE.Matrix4(), sz = box1.clone().sub(box0);
  const seeds = Array.from({ length: n }, (_, i) => [((i * 0.6180339) % 1), ((i * 0.4142135) % 1), ((i * 0.7320508) % 1)]);
  const update = (t, k) => { mesh.visible = k > 0; if (!mesh.visible) return; seeds.forEach(([a, b, c], i) => { M.makeTranslation(box0.x + a * sz.x + Math.sin(t + i) * 0.02, box0.y + ((b * sz.y - t * 8.5 * (0.8 + c * 0.4)) % sz.y + sz.y) % sz.y, box0.z + c * sz.z); mesh.setMatrixAt(i, M); }); mesh.instanceMatrix.needsUpdate = true; mesh.material.opacity = 0.45 * k; };
  return { mesh, update };
}
// his phone on the desk: a canvas lock screen with one message
function makePhone() {
  const c = canvas(360, 720), g = c.getContext("2d"), tex = ctex(c), grp = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.008, 0.15), new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.35, metalness: 0.4 })); grp.add(body);
  const scrM = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0xffffff }), scr = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.142), scrM); scr.rotation.x = -Math.PI / 2; scr.position.y = 0.0045; grp.add(scr);
  const draw = (k, msg) => { const gr = g.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, "#2a3050"); gr.addColorStop(1, "#5a3a5a"); g.fillStyle = gr; g.fillRect(0, 0, 360, 720);
    g.fillStyle = `rgba(0,0,0,${1 - k})`; g.fillRect(0, 0, 360, 720); if (k <= 0) { scrM.color.setScalar(0.02); tex.needsUpdate = true; return; } scrM.color.setScalar(1);
    g.globalAlpha = k; g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "300 96px Nunito"; g.fillText("9:41", 180, 170); g.font = "600 24px Nunito"; g.fillText("Saturday", 180, 210);
    if (msg > 0) { const y = 300 - (1 - easeOut(clamp(msg * 3))) * 40; g.globalAlpha = k * clamp(msg * 3); g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.roundRect(20, y, 320, 130, 26); g.fill();
      g.fillStyle = "#e8704a"; g.beginPath(); g.arc(66, y + 46, 26, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.font = "900 26px Nunito"; g.fillText("E", 66, y + 55);
      g.textAlign = "left"; g.fillStyle = "#1a1a24"; g.font = "900 26px Nunito"; g.fillText("Eli", 106, y + 44); g.fillStyle = "#6a6a74"; g.font = "600 18px Nunito"; g.fillText("now", 290, y + 44);
      g.fillStyle = "#1a1a24"; g.font = "700 28px Nunito"; g.fillText("One more game?", 40, y + 100); }
    g.globalAlpha = 1; tex.needsUpdate = true; };
  return { grp, draw, scr };
}

export async function makeShots(renderer, tl) {
  const A = await createKidRoom(renderer, { wall: 0x8aa6cc, accent: 0x6a86b0, duvet: 0x4f8a5e, rug: 0xc8a070, curtain: 0xf0e8d8, rgb: 0x7ad8ff, rgb2: 0xffa86a, chairC: 0x4f8a5e, chairC2: 0xe8704a,
    desks: [-0.78, 0.78], deskW: 1.3, door: true, hall: false, window: { outside: "street" }, clock: "4:12",
    posters: ["space", { kind: "game", title: "TURBO LAPS", c1: "#3a1a6a", c2: "#ff6a3a", glow: "#ffd06a", tc: "#ffffff" }, "hoops", "dragon"],
    hdri: "qwantani_late_afternoon_puresky_2k.hdr", env: 0.5, sunI: 3.0, sunC: 0xffd8a0, hemiI: 0.4, hemiSky: 0xd0e0ff, hemiGround: 0x8a6a4a });
  const B = await createKidRoom(renderer, { wall: 0xd8b48a, accent: 0xb8946a, duvet: 0xe8704a, rug: 0x5a7aa8, curtain: 0x8a5a4a, rgb: 0xffa86a, chairC: 0xe8704a, desks: [0.25], door: true, hall: false,
    window: { outside: "night" }, clock: "8:03", posters: ["racer", "band", { kind: "game", title: "TURBO LAPS", c1: "#3a1a6a", c2: "#ff6a3a", glow: "#ffd06a", tc: "#ffffff" }, "map"],
    hdri: "qwantani_night_puresky_2k.hdr", env: 0.25, sunI: 0.6, hemiI: 0.2 });
  const skyGrey = await hdri(renderer, A.scene, "kloofendal_overcast_puresky_2k.hdr"), skySun = A.sky, skyNight = B.sky;
  const K = makeKit(tl, { A, B });
  const { P, use, wordAt, dofTo, head } = K;
  const me = K.mk(CAST.me, { res: 1.8 }), eli = K.mk(CAST.eli, { res: 1.8 });
  const [DM, DE] = A.desks, [CM, CE] = A.chairs, DB = B.desks[0], CB = B.chairs[0];
  const SIT = 0.47, seat = (c) => c.position.clone().add(V(0, 0, 0.02)), sHead = (c, pos, sit = SIT) => pos.clone().add(V(0, sit + c.spec.bh + c.spec.headR * 0.62, 0));
  const TYPE = (lt, k = 1) => ({ armA: [1.0 + Math.sin(lt * 13) * 0.05 * k, 1.45], armB: [1.0 + Math.cos(lt * 11) * 0.05 * k, 1.45] });

  // the screens: Turbo Laps on every monitor
  const scrA = raceScreen(), scrB = raceScreen(), scrE = raceScreen();
  DM.userData.setScreen(scrA.tex); DE.userData.setScreen(scrE.tex); DB.userData.setScreen(scrB.tex);
  // rain: on the window glass and out on the street; a moving truck
  const wr = windowRain(A.WW, A.WHt); wr.m.rotation.y = Math.PI / 2; wr.m.position.set(A.X0 + 0.03, A.WY, A.WZ); A.scene.add(wr.m);
  const rain = outsideRain(900, V(-16, -1, -14), V(-2.7, 7, 12)); A.scene.add(rain.mesh);
  const truck = makeHauler(); truck.scale.setScalar(1.0); A.scene.add(truck); truck.visible = false;
  const phone = makePhone(); phone.grp.position.set(DM.position.x + 0.42, 0.745, DM.position.z + 0.3); phone.grp.rotation.y = 0.25; A.scene.add(phone.grp);
  // the empty chair is pushed in a little; Eli's moving boxes in his new room
  const CE0 = CE.position.clone();

  // ------------------------------------------------------------------ moods
  const sunny = () => { skySun.apply(A.scene, 0.5, 1, 0); A.moon.color.setHex(0xffd8a0); A.setMood({ ceil: 0, sun: 3.2, hemi: 0.45, lamp: 1.5, led: 0.4, glow: [1.4, 1.4], env: 0.55, houseWin: 0 }); wr.draw(0, 0); rain.update(0, 0); };
  const golden = () => { skySun.apply(A.scene, 0.45, 0.9, 0); A.moon.color.setHex(0xffb070); A.setMood({ ceil: 0, sun: 3.6, hemi: 0.3, lamp: 3, led: 0.5, glow: [1.6, 1.6], env: 0.45, houseWin: 0 }); wr.draw(0, 0); rain.update(0, 0); };
  const grey = (t, k = 1) => { skyGrey.apply(A.scene, 0.35, 0.8, 0); A.moon.color.setHex(0xb8c8e8); A.setMood({ ceil: 0, sun: 0.9, hemi: 0.3, lamp: 0, led: 0, ledOff: true, glow: [0.5, 0], rgbOff: true, env: 0.35, houseWin: 0.2 }); wr.draw(t, k); rain.update(t, k); };
  const evening = (t, rk = 0) => { skyNight.apply(A.scene, 0.2, 1, 0); A.moon.color.setHex(0x8aa8ff); A.setMood({ ceil: 0, sun: 0.6, hemi: 0.12, lamp: 7, led: 0.9, glow: [2.4, 0.3], env: 0.2, houseWin: 1.2 }); wr.draw(t, rk); rain.update(t, rk); };
  const warmG = (k = 1) => ({ grade: { warm: 0.7 * k, grain: 0.035 } }), coldG = (k = 1) => ({ grade: { freeze: 0.72 * k, grain: 0.04 } });
  K.onReset(() => { truck.visible = false; phone.draw(0, 0); CE.position.copy(CE0); CE.rotation.y = 0; CM.rotation.y = 0; });

  // ------------------------------------------------------------------ cameras (9:16: the frame is narrow, so two-shots line the kids up in depth)
  const camA = (p, t, fov = 45) => { const c = use(A); aim(c, p, t, fov); return c; };
  const camB = (p, t, fov = 45) => { const c = use(B); aim(c, p, t, fov); return c; };
  const pM = () => seat(CM), pE = () => seat(CE);
  // a three-quarter close-up from the gap between the desks (sd: which side the camera sits, +1 = toward +x)
  const f3 = (c, pos, k, sd = 1, d0 = 0.8, d1 = 0.7, sx = 0.72) => { const h = sHead(c, pos); return h.clone().add(V(sd * lerp(sx, sx - 0.05, k), lerp(0.04, 0.0, k), -lerp(d0, d1, k))); };
  const CU = (c, pos, k, sd, fov0 = 58, fov1 = 52, look = V(0, -0.06, 0)) => camA(f3(c, pos, k, sd), sHead(c, pos).add(look), lerp(fov0, fov1, k));

  // ------------------------------------------------------------------ the shots
  const SH = {
    hook(lt, s) {   // now: rain, the lamp off, one screen on. Past the empty chair: him, looking at it
      const k = ease(clamp(lt / s.dur)); grey(lt, 1); scrA.draw(lt * 0.3, { lap: 1, pos: "1st" }); scrE.draw(0, {}); DE.userData.scrMat.color.setScalar(0.03);
      camA(V(lerp(2.25, 2.15, k), lerp(1.75, 1.65, k), lerp(-1.3, -1.28, k)), V(-0.7, lerp(0.9, 0.98, k), -1.22), lerp(44, 38, k)); hand(K.cur.camera, 0.004, lt);
      const lw = sm(0.4, 1.4, lt);
      P(me, { pos: pM(), sit: SIT, expr: "sad", look: [lerp(-0.1, 0.7, lw), lerp(0.0, -0.25, lw)], armA: [0.5, 0.8], armB: [0.95, 1.45], tint: GREY });
      return { post: { ...dofTo(sHead(me, pM()), 0.0008, 0.008), ...coldG(1) }, capY: H * 0.76 };
    },
    flash(lt, s) {   // then: gold afternoon light, the two of them cracking up
      sunny(); DE.userData.scrMat.color.setScalar(1); const k = ease(clamp(lt / s.dur)); scrA.draw(lt, { lap: 1 }); scrE.draw(lt, { lap: 1, pos: "2nd" });
      camA(V(lerp(2.25, 2.15, k), lerp(1.5, 1.45, k), lerp(-1.95, -1.9, k)), V(lerp(-0.1, -0.3, k), 1.0, -1.15), lerp(56, 52, k));
      const bob = Math.abs(Math.sin(lt * 8));
      P(eli, { pos: pE(), sit: SIT, expr: "laugh", look: [-0.7, 0.1], armA: [1.6, 1.2], armB: [1.0 + bob * 0.2, 1.3], bounce: bob * 0.03, tilt: Math.sin(lt * 4) * 0.06, tint: SUN });
      P(me, { pos: pM(), sit: SIT, expr: "laugh", look: [0.7, 0.1], armA: [1.2 + bob * 0.2, 1.4], armB: [1.0, 1.45], bounce: bob * 0.025, tint: SUN });
      return { post: { ...dofTo(sHead(eli, pE()), 0.0006, 0.007), ...warmG(1) }, capY: H * 0.76, fx: { flash: clamp(1 - lt / 0.35) * 0.6 } };
    },
    play(lt, s) {   // snacks (Eli, a mouthful of chips), bad jokes (he cracks one; I lose it), Turbo Laps (the screen), every afternoon
      sunny(); const j = wordAt(s, "s2", /^bad/i, 0.25), tlp = wordAt(s, "s2", /^turbo/i, 0.5), ev = wordAt(s, "s2", /^every/i, 0.75);
      scrA.draw(lt, { drift: lt > tlp, gap: Math.sin(lt) * 0.05 }); scrE.draw(lt, { drift: lt > tlp, pos: "2nd", gap: Math.sin(lt) * 0.05 });
      const bob = Math.abs(Math.sin(lt * 8));
      if (lt < j) { const k = ease(clamp(lt / j)); CU(eli, pE(), k, -1, 62, 56, V(0, -0.12, 0));
        P(eli, { pos: pE(), sit: SIT, expr: "happy", look: [-0.3, 0], props: { A: "chips" }, armA: [1.9 + Math.sin(lt * 9) * 0.15, 1.5], armB: [1.0, 1.4], talk: 0.6, tint: SUN });
        P(me, { pos: pM(), sit: SIT, expr: "smile", look: [0.6, 0], ...TYPE(lt), tint: SUN });
        return { post: { ...dofTo(sHead(eli, pE()), 0.0008, 0.009), ...warmG(1) }, capY: H * 0.76 }; }
      if (lt < tlp) { const k = ease(clamp((lt - j) / (tlp - j))); camA(V(lerp(-2.2, -2.1, k), lerp(1.4, 1.35, k), lerp(-1.9, -1.82, k)), V(0.2, 1.0, -1.15), lerp(52, 48, k));   // me in front, cracking up; Eli behind, telling it
        P(eli, { pos: pE(), sit: SIT, expr: "happy", look: [-0.6, 0.1], talk: 1, armA: [1.6 + Math.sin(lt * 7) * 0.2, 1.0], armB: [1.0, 1.4], tint: SUN });
        P(me, { pos: pM(), sit: SIT, expr: "laugh", look: [0.5, 0.2], armA: [1.4, 0.8], armB: [1.6, 0.6], bounce: bob * 0.04, tilt: Math.sin(lt * 5) * 0.12, tint: SUN });
        return { post: { ...dofTo(sHead(me, pM()), 0.0008, 0.008), ...warmG(1) }, capY: H * 0.76 }; }
      if (lt < ev) { const k = ease(clamp((lt - tlp) / (ev - tlp))), sp = DM.userData.screenPos(); camA(sp.clone().add(V(lerp(0.56, 0.5, k), lerp(0.08, 0.04, k), lerp(0.48, 0.4, k))), sp.clone().add(V(-0.03, 0, 0)), 56);   // the race, up close
        P(me, { pos: pM(), sit: SIT, back: true, ...TYPE(lt, 2), tint: SUN });
        return { post: { ...dofTo(sp, 0.0004, 0.005), ...warmG(1) }, capY: H * 0.76 }; }
      // every single afternoon: high in the corner, the light swings across the room
      const k = ease(clamp((lt - ev) / (s.dur - ev))); A.moon.position.set(-8, lerp(7, 3, k), A.WZ - 2 + lerp(-3, 3, k)); camA(V(lerp(-2.2, -2.1, k), lerp(2.3, 2.2, k), lerp(-2.25, -2.15, k)), V(lerp(0.3, 0.45, k), 0.7, lerp(-0.7, -0.8, k)), 60);
      P(eli, { pos: pE(), sit: SIT, expr: "laugh", look: [-0.5, 0.3], ...TYPE(lt, 2), tint: SUN }); P(me, { pos: pM(), sit: SIT, expr: "happy", look: [0.5, 0.3], ...TYPE(lt + 1, 2), tint: SUN });
      return { post: { ...dofTo(V(0, 1, -1.2), 0.0005, 0.006), ...warmG(1) }, capY: H * 0.76 };
    },
    news(lt, s) {   // Eli, holding his phone, not looking up. Then my face as it lands
      golden(); A.moon.position.set(-8, 5, A.WZ - 2); const far = wordAt(s, "s3", /^far/i, 0.7); scrA.draw(lt * 0.2, {}); scrE.draw(lt * 0.2, {});
      CE.rotation.y = 0.35 * sm(0, 0.8, lt);
      if (lt < far - 0.2) { const k = ease(clamp(lt / (far - 0.2))); CU(eli, pE(), k, -1, 62, 56, V(0, -0.14, 0));
        P(eli, { pos: pE(), sit: SIT, expr: "sad", look: [-0.1, -0.5], props: { A: "phone" }, phoneLit: true, armA: [1.5, 1.6], armB: [0.4, 0.6], tint: GOLD });
        P(me, { pos: pM(), sit: SIT, expr: "smile", look: [0.7, 0], ...TYPE(lt), tint: GOLD });
        return { post: { ...dofTo(sHead(eli, pE()), 0.0011, 0.011), ...warmG(0.6) }, capY: H * 0.76 }; }
      const k = ease(clamp((lt - far + 0.2) / (s.dur - far + 0.2))); CU(me, pM(), k, 1, 54, 48);
      P(me, { pos: pM(), sit: SIT, expr: lt < far + 0.3 ? "surprised" : "sad", look: [0.6, 0], armA: [0.5, 0.8], armB: [0.5, 0.8], tint: GOLD });
      P(eli, { pos: pE(), sit: SIT, expr: "sad", look: [-0.1, -0.5], props: { A: "phone" }, phoneLit: true, armA: [1.5, 1.6], armB: [0.4, 0.6], tint: GOLD });
      return { post: { ...dofTo(sHead(me, pM()), 0.0011, 0.011), ...warmG(0.5) }, capY: H * 0.76 };
    },
    lastday(lt, s) {   // the last afternoon: long gold light, playing, saying nothing. A glance each way, never at the same time
      golden(); A.moon.position.set(-8, 2.4, A.WZ - 0.5); const kp = wordAt(s, "s4", /^kept/i, 0.7); scrA.draw(lt, { lap: 3 }); scrE.draw(lt, { lap: 3, pos: "2nd" });
      const c1 = Math.max(0.8, kp - 0.6), c2 = c1 + (s.dur - c1) * 0.5;
      if (lt < c1) { const k = ease(clamp(lt / c1)); camA(V(lerp(2.25, 2.2, k), lerp(1.85, 1.7, k), lerp(-1.25, -1.35, k)), V(-0.2, 0.95, -1.2), lerp(44, 40, k));   // the two of them, side on, gold light across them
        P(eli, { pos: pE(), sit: SIT, expr: "neutral", look: [-0.2, -0.1], ...TYPE(lt), tint: GOLD }); P(me, { pos: pM(), sit: SIT, expr: "neutral", look: [0.2, -0.1], ...TYPE(lt + 1), tint: GOLD });
        return { post: { ...dofTo(sHead(eli, pE()), 0.0006, 0.007), ...warmG(0.8) }, capY: H * 0.76 }; }
      if (lt < c2) { const k = ease(clamp((lt - c1) / (c2 - c1))), g = sm(0.25, 0.55, k) * (1 - sm(0.8, 1, k)); CU(me, pM(), k, 1, 56, 52);   // I look over at him; he doesn't see
        P(me, { pos: pM(), sit: SIT, expr: "sad", look: [lerp(-0.2, 0.75, g), -0.05], ...TYPE(lt), tint: GOLD }); P(eli, { pos: pE(), sit: SIT, expr: "neutral", look: [0, -0.1], ...TYPE(lt + 1), tint: GOLD });
        return { post: { ...dofTo(sHead(me, pM()), 0.001, 0.01), ...warmG(0.8) }, capY: H * 0.76 }; }
      const k = ease(clamp((lt - c2) / (s.dur - c2))), g = sm(0.2, 0.5, k) * (1 - sm(0.8, 1, k)); CU(eli, pE(), k, -1, 56, 52);   // then he looks over at me
      P(eli, { pos: pE(), sit: SIT, expr: "sad", look: [lerp(0.2, -0.75, g), -0.05], ...TYPE(lt), tint: GOLD }); P(me, { pos: pM(), sit: SIT, expr: "neutral", look: [0, -0.1], ...TYPE(lt + 1), tint: GOLD });
      return { post: { ...dofTo(sHead(eli, pE()), 0.001, 0.01), ...warmG(0.8) }, capY: H * 0.76 };
    },
    clock(lt, s) {   // the clock on the nightstand: 5:59, then 6:00. Eli looks at it. "One more game?"
      golden(); A.moon.position.set(-8, 1.8, A.WZ - 0.5); const om = wordAt(s, "s5", /^one/i, 0.55); A.setClock(lt < (om - 0.5) * 0.6 ? "5:59" : "6:00"); scrA.draw(lt, { lap: 3 }); scrE.draw(lt, { lap: 3 });
      if (lt < om - 0.5) { const k = ease(clamp(lt / (om - 0.5))), c = A.NS.clone().add(V(0, 0.62, 0)); camA(c.clone().add(V(lerp(0.75, 0.6, k), lerp(0.12, 0.08, k), lerp(-0.4, -0.3, k))), c, 30);
        return { post: { ...dofTo(c, 0.0012, 0.012), ...warmG(0.8) }, capY: H * 0.76 }; }
      const k = ease(clamp((lt - om + 0.5) / (s.dur - om + 0.5))); CU(eli, pE(), k, -1, 56, 50);
      P(eli, { pos: pE(), sit: SIT, expr: "smile", look: [-0.7, 0], talk: lt > om ? 0.6 : 0, armA: [0.9, 1.4], armB: [0.9, 1.4], tint: GOLD });
      P(me, { pos: pM(), sit: SIT, expr: "neutral", look: [0.6, 0], ...TYPE(lt), tint: GOLD });
      return { post: { ...dofTo(sHead(eli, pE()), 0.0011, 0.011), ...warmG(0.8) }, capY: H * 0.76 };
    },
    yeah(lt, s) {   // my face: a smile that doesn't quite hold. "Yeah. One more." Then the two of them from high in the corner, the light going
      golden(); A.moon.position.set(-8, 1.6, A.WZ - 0.5); A.setClock("6:00"); const om = wordAt(s, "s6", /^one/i, 0.6); scrA.draw(lt, { lap: 1 }); scrE.draw(lt, { lap: 1 });
      if (lt < om + 0.6) { const k = ease(clamp(lt / (om + 0.6))); CU(me, pM(), k, 1, 54, 48);
        P(me, { pos: pM(), sit: SIT, expr: "smile", look: [0.7, 0], tears: 0.35, armA: [0.9, 1.4], armB: [0.9, 1.4], tint: GOLD });
        P(eli, { pos: pE(), sit: SIT, expr: "smile", look: [-0.6, 0], tint: GOLD });
        return { post: { ...dofTo(sHead(me, pM()), 0.0011, 0.011), ...warmG(0.8) }, capY: H * 0.76 }; }
      const k = ease(clamp((lt - om - 0.6) / (s.dur - om - 0.6))); camA(V(lerp(2.15, 2.25, k), lerp(2.0, 2.3, k), lerp(-2.15, -2.25, k)), V(lerp(-0.35, -0.3, k), 0.75, lerp(-0.9, -0.7, k)), lerp(54, 60, k));
      P(eli, { pos: pE(), sit: SIT, expr: "smile", look: [-0.4, 0.2], ...TYPE(lt), tint: GOLD }); P(me, { pos: pM(), sit: SIT, expr: "smile", look: [0.4, 0.2], ...TYPE(lt + 1), tint: GOLD });
      return { post: { ...dofTo(V(0, 1, -1.2), 0.0006, 0.007), ...warmG(0.8) }, capY: H * 0.76, fx: { black: sm(s.dur - 0.5, s.dur, lt) * 0.9 } };
    },
    truck(lt, s) {   // the next morning, in the rain: me at the window; the truck pulls away, Eli at its window, waving
      grey(lt, 1); A.setClock("8:14"); scrA.draw(0, {}); DE.userData.scrMat.color.setScalar(0.03); const pa = wordAt(s, "s7", /^pulled/i, 0.5);
      const tx = -11 + 1.4, tz = 3 - Math.max(0, lt - 0.3) * lerp(0.6, 2.0, clamp((lt - pa + 0.6) / 2)); truck.visible = true; truck.position.set(tx, -1, tz); truck.rotation.set(0, Math.PI / 2, 0); truck.userData.spin(-tz);
      truck.updateMatrixWorld(true); const sp = truck.userData.seat, eliPos = truck.localToWorld(V(sp.x, sp.y - 0.42 + truck.userData.body.position.y, 0.3));
      const atWin = V(A.X0 + 0.45, 0, A.WZ + 0.05);
      if (lt < pa - 0.4) { const k = ease(clamp(lt / (pa - 0.4))); camA(V(A.X0 + 1.9, lerp(1.5, 1.45, k), A.WZ + lerp(1.3, 1.1, k)), atWin.clone().add(V(-0.1, 1.2, -0.05)), lerp(40, 36, k));   // inside: him at the glass, the rain running down it
        P(me, { pos: atWin, expr: "sad", look: [-0.5, -0.1], armA: [2.0, 1.5], armB: [0.3, 0.4], tint: GREY });
        return { post: { ...dofTo(atWin.clone().add(V(0, 1.2, 0)), 0.0009, 0.009), ...coldG(0.6) }, capY: H * 0.76 }; }
      const k = ease(clamp((lt - pa + 0.4) / (s.dur - pa + 0.4))); camA(V(A.X0 + 0.85, 1.55, A.WZ - 0.15), V(tx, lerp(0.75, 0.55, k), tz - 1.3), lerp(26, 30, k));   // over his shoulder: the truck going
      P(me, { pos: atWin.clone().add(V(0, 0, 0.4)), back: true, armA: [2.0, 1.5], armB: [0.3, 0.4], tint: GREY });
      P(eli, { pos: eliPos, sit: 0.42, expr: "sad", look: [0.5, 0.2], armA: [2.2 + Math.sin(lt * 7) * 0.35, 1.2], armB: [0.5, 0.6], tint: GREY });
      return { post: { ...dofTo(V(tx, 0, tz), 0.0005, 0.006), ...coldG(0.6) }, capY: H * 0.24 };
    },
    quiet(lt, s) {   // days pass: the light comes and goes, the clock jumps, the chair beside him stays empty
      const k = ease(clamp(lt / s.dur)), day = Math.floor(lt * 2.2), ph = (lt * 2.2) % 1; grey(lt, 1); A.setMood({ ceil: 0, sun: 0.3 + 0.9 * Math.sin(ph * Math.PI), hemi: 0.15 + 0.2 * Math.sin(ph * Math.PI), lamp: 0, led: 0, ledOff: true, glow: [0.6, 0], rgbOff: true, env: 0.25 + 0.15 * Math.sin(ph * Math.PI) });
      A.setClock(["9:02", "3:47", "11:15", "6:30", "8:21", "4:05", "7:44", "2:19"][day % 8]); DE.userData.scrMat.color.setScalar(0.03); scrA.draw(0, {});
      camA(V(lerp(-2.15, -2.05, k), lerp(1.85, 1.78, k), lerp(-1.5, -1.45, k)), V(0.78, lerp(0.62, 0.58, k), -1.12), lerp(36, 31, k));   // past him, onto the empty chair
      P(me, { pos: pM(), sit: SIT, expr: "sad", look: [0.6, -0.2], armA: [0.5, 0.8], armB: [0.5, 0.8], tint: GREY });
      return { post: { ...dofTo(pE().add(V(0, 0.7, 0)), 0.0008, 0.008), ...coldG(1) }, capY: H * 0.24 };
    },
    phone(lt, s) {   // dusk, a dark room. The phone on the desk lights up: Eli. "One more game?" His face, in its light
      evening(lt, 0.6); A.setMood({ ceil: 0, sun: 0.3, hemi: 0.08, lamp: 0, led: 0, ledOff: true, glow: [0.4, 0], rgbOff: true, env: 0.12, houseWin: 1 }); const li = wordAt(s, "s9", /^lit/i, 0.5) - 0.3;
      const on = clamp((lt - li) / 0.15); phone.draw(on, lt - li - 0.2); DE.userData.scrMat.color.setScalar(0.03); scrA.draw(0, {});
      const pp = phone.grp.position;
      if (lt < li) { const k = ease(clamp(lt / Math.max(0.3, li))); camA(V(lerp(2.25, 2.18, k), lerp(1.75, 1.7, k), -1.3), V(-0.7, 0.95, -1.22), lerp(40, 37, k));   // him in the dark, the chair beside him still empty
        P(me, { pos: pM(), sit: SIT, expr: "sad", look: [0.3, -0.4], armA: [0.5, 0.8], armB: [0.5, 0.8], tint: "#8a96b8" });
        return { post: { ...dofTo(sHead(me, pM()), 0.0008, 0.008), ...coldG(0.8) }, capY: H * 0.76 }; }
      if (lt < li + 1.6) { const k = ease(clamp(lt / (li + 1.6))); camA(pp.clone().add(V(lerp(0.02, 0.0, k), lerp(0.42, 0.28, k), lerp(0.12, 0.06, k))), pp, 40);
        return { post: { ...dofTo(pp, 0.0006, 0.006), ...coldG(0.5) }, capY: H * 0.76, exposure: 1.1 }; }
      const k = ease(clamp((lt - li - 1.6) / (s.dur - li - 1.6))); CU(me, pM(), k, 1, 54, 48, V(0, -0.1, 0));
      P(me, { pos: pM(), sit: SIT, expr: "smile", look: [0.15, -0.5], tears: 0.8, props: { A: "phone" }, phoneLit: true, armA: [1.6, 1.6], armB: [0.5, 0.7], tint: "#c8d8ff" });
      return { post: { ...dofTo(sHead(me, pM()), 0.0011, 0.011), ...coldG(0.25) }, capY: H * 0.76 };
    },
    together(lt, s) {   // two rooms, miles apart, the same race: the lobby (room code), then both of them laughing. Colour returns
      const s10 = s.L("s10"), e1 = s.L("e1"), gp = wordAt(s, "s10", /^different/i, 0.4), al = wordAt(s, "s10", /^always/i, 0.8), warmK = sm(s10 - 0.5, e1, lt);
      evening(lt, 0); DE.userData.scrMat.color.setScalar(0.03); scrB.draw(lt, { lobby: lt < s10 + 0.4, join: lt / 1.4, gap: 0.02 }); scrA.draw(lt, { lobby: lt < s10 + 0.4, join: lt / 1.4, gap: -0.02 });
      B.setMood({ ceil: 0, sun: 0.6, hemi: 0.12, lamp: 7, led: 0.9, glow: 2.4, env: 0.2 });
      const bobM = Math.abs(Math.sin(lt * 7)), bobE = Math.abs(Math.sin(lt * 7 + 1));
      if (lt < s10) {   // the lobby on his screen: ELI ✓ ... YOU ✓
        const k = ease(clamp(lt / s10)), sp = DM.userData.screenPos(); camA(sp.clone().add(V(lerp(0.3, 0.22, k), lerp(0.06, 0.02, k), lerp(0.75, 0.5, k))), sp, 50);
        P(me, { pos: pM(), sit: SIT, back: true, ...TYPE(lt), tint: LAMP });
        return { post: { ...dofTo(sp, 0.0004, 0.005), grade: { freeze: 0.25, grain: 0.035 } }, capY: H * 0.76 };
      }
      const grade = { grade: { warm: 0.75 * warmK, freeze: 0.25 * (1 - warmK), grain: 0.035 } };
      const beat = lt < gp - 0.15 ? 0 : lt < al - 0.2 ? 1 : lt < e1 + (s.dur - e1) * 0.45 ? 2 : 3;
      if (beat === 0 || beat === 2) {   // Eli, in his new room, laughing
        const pb = seat(CB), h = sHead(eli, pb), kk = ease(clamp((lt - (beat ? al - 0.2 : s10)) / 2.5)); camB(h.clone().add(V(lerp(0.72, 0.66, kk), lerp(0.04, 0.0, kk), -lerp(0.8, 0.7, kk))), h.clone().add(V(0, -0.06, 0)), lerp(56, 50, kk));
        P(eli, { pos: pb, sit: SIT, expr: "laugh", look: [0.1, -0.05], ...TYPE(lt, 2), bounce: bobE * 0.03, tilt: Math.sin(lt * 4) * 0.06, tint: LAMP });
        return { post: { ...dofTo(h, 0.0009, 0.009), ...grade }, capY: H * 0.76 };
      }
      if (beat === 1) {   // me, in my room, laughing
        const kk = ease(clamp((lt - gp + 0.15) / 2.5)); CU(me, pM(), kk, 1, 56, 50);
        P(me, { pos: pM(), sit: SIT, expr: "laugh", look: [-0.1, -0.05], ...TYPE(lt, 2), bounce: bobM * 0.03, tilt: Math.sin(lt * 4) * 0.06, tint: LAMP });
        return { post: { ...dofTo(sHead(me, pM()), 0.0009, 0.009), ...grade }, capY: H * 0.76 };
      }
      // the last beat: high in the corner of his room, pulling back: him laughing at the screen, the window full of night
      const kk = ease(clamp((lt - (e1 + (s.dur - e1) * 0.45)) / ((s.dur - e1) * 0.55 + 0.6)));
      camA(V(lerp(2.0, 2.25, kk), lerp(1.7, 2.3, kk), lerp(-1.9, -2.25, kk)), V(lerp(-0.6, -0.4, kk), lerp(0.95, 0.8, kk), lerp(-1.15, -0.6, kk)), lerp(44, 60, kk));
      P(me, { pos: pM(), sit: SIT, expr: "laugh", look: [0.3, 0.1], ...TYPE(lt, 2), bounce: bobM * 0.03, tint: LAMP });
      return { post: { ...dofTo(sHead(me, pM()), 0.0006, 0.007), ...grade }, capY: H * 0.24 };
    },
  };

  const update = (cur, t) => {};
  return K.makeRoute(SH, { CAPY: {}, update, cta: {
    at: (a, b, wt) => ({ freeText: "DIFFERENT PLACES. SAME MEMORIES.", chips: [["PULSEBOX", "#ffb86a"]], tFree: a.t + 0.05, genres: [wt(b, /^pulsebox/i)], t18: wt(b, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
}
