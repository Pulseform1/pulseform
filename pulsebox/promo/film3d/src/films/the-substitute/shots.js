// THE SUBSTITUTE. Our substitute teacher, Ms. Bell, made the class a deal: beat her at one game and nobody gets
// homework for a whole week. She pulls down the big screen and opens box.pulseform.org: tons of free games, pick any
// one, best score wins. Jake loses at Penalty Shootout, the twins at Turbo Laps, Lily at Flop Hoops. By lunch the
// whole class has lost. Except Theo, who never raises his hand. With one minute left in the day his hand goes up: he
// picks Combo Cubes, and with three seconds left he hits the biggest combo anyone has ever seen. He wins by one point.
// A deal is a deal. That night one light is still on in the school: Ms. Bell, alone at the big screen, practising.
// On the board: REMATCH. MONDAY.
// Drawn people (src/sets/paperfolk.js) in the sunny classroom (src/sets/school.js), at night too.
import * as THREE from "three";
import { createSchool } from "../../sets/school.js";
import { makeKit, W, H, TAU, sm, std } from "../../sets/folkkit.js";
import { ModernScreen } from "../../sets/modernscreen.js";
import { hdri, model, V, clamp, lerp, ease, aim, canvas, ctex } from "../../sets/kit.js";

const kid = (o) => ({ h: 1.12, headR: 0.2, bw: 0.25, bh: 0.4, split: 0.3, bottom: "#2e3346", hat: "none", ...o });
const CAST = {
  bell: { h: 1.7, headR: 0.21, bw: 0.32, bh: 0.62, top: "#d89a3a", bottom: "#34384a", split: 0.34, pattern: "cardigan", patC: "#f4f0e6", hat: "none", hair: "curly", hairC: "#5a3222", glasses: "#2a2222" },
  jake: kid({ h: 1.16, top: "#3a6ac8", pattern: "hoodie", patC: "#f2ece0", hair: "spiky", hairC: "#c8a050" }),
  ava: kid({ top: "#4ab07a", pattern: "tee", patC: "#fff6c0", bottom: "#3a3a46", hair: "ponytail", hairC: "#2a2222", tieC: "#ffd23d" }),
  eli: kid({ top: "#4ab07a", pattern: "tee", patC: "#fff6c0", bottom: "#3a3a46", hair: "tuft", hairC: "#2a2222" }),
  lily: kid({ h: 1.1, top: "#a86ad8", pattern: "tee", patC: "#ffffff", hair: "long", hairC: "#e0a040" }),
  theo: kid({ h: 1.1, top: "#8a8e96", pattern: "hoodie", patC: "#f2ece0", bottom: "#3a4058", hair: "curly", hairC: "#3a2a22", glasses: "#2a2222", freckles: true }),
  k1: kid({ top: "#e8543a", pattern: "stripes", patC: "#f6e8d8", hair: "bangs", hairC: "#6a3a22" }),
  k2: kid({ h: 1.08, top: "#f2c23a", pattern: "tee", patC: "#e8543a", hair: "pigtails", hairC: "#2a2222" }),
  k3: kid({ h: 1.18, top: "#3a7a7a", pattern: "hoodie", patC: "#f2ece0", hair: "spiky", hairC: "#3a2a22" }),
  k4: kid({ top: "#e88aa8", pattern: "plain", hair: "long", hairC: "#3a2a22" }),
};
// who sits where: desk index = row * 3 + col (row 0 at the front, col 0 by the windows)
const SEAT = { ava: 0, jake: 1, eli: 2, lily: 3, k1: 4, k2: 5, theo: 6, k3: 7, k4: 8 };
const NIGHT = "#7884b4", GLOW = "#aebcf2";

export async function makeShots(renderer, tl) {
  const Sc = await createSchool(renderer);
  const night = await hdri(renderer, Sc.scene, "qwantani_night_puresky_2k.hdr");
  Sc.sunDir = Sc.sun.position.clone().sub(Sc.sun.target.position).normalize();
  const K = makeKit(tl, { Sc });
  const { P, use, wordAt, dof, dofTo, seatHead, head, draw, ink, toScreen } = K;
  const C = {}; for (const [k, s] of Object.entries(CAST)) C[k] = K.mk(s, { res: k === "bell" || k === "theo" ? 1.8 : 1.2 });
  const { bell, jake, ava, eli, lily, theo } = C; window._C = C;
  const scene = Sc.scene;
  Sc.post = {};

  // ------------------------------------------------------------------ dressing: books off the middle of the teacher's desk, a laptop, a projector, the pull-down screen
  Sc.tdesk.children.forEach((m) => { if (Math.abs(m.position.x - 0.05) < 0.01 && Math.abs(m.position.z + 0.15) < 0.01) { m.position.x = 0.62; m.position.z = -0.22; } });
  const scr = new ModernScreen(1280, 800), lap = new ModernScreen(640, 400);
  // an AV cart under the screen with the laptop on it, its screen facing the wall (whoever plays stands behind it, facing the class)
  const CART = V(-0.9, 0, -3.95), CTOP = 0.56;
  { const mt = std(0x3a3e46, 0.45, { metalness: 0.5 }), top = std(0x2a2d33, 0.6);
    const tp = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.03, 0.46), top); tp.position.set(CART.x, CTOP - 0.015, CART.z); tp.castShadow = tp.receiveShadow = true; scene.add(tp);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.025, 0.46), top); sh.position.set(CART.x, 0.22, CART.z); sh.castShadow = true; scene.add(sh);
    for (const [x, z] of [[-0.33, -0.2], [0.33, -0.2], [-0.33, 0.2], [0.33, 0.2]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.03, CTOP - 0.09, 0.03), mt); l.position.set(CART.x + x, (CTOP - 0.03) / 2 + 0.05, CART.z + z); l.castShadow = true; scene.add(l);
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 14).rotateZ(Math.PI / 2), std(0x1a1a1a, 0.6)); w.position.set(CART.x + x, 0.035, CART.z + z); scene.add(w); }
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(CART.x + 0.2, CTOP + 0.01, CART.z - 0.1), V(CART.x + 0.36, CTOP - 0.1, CART.z - 0.2), V(CART.x + 0.5, 0.02, CART.z - 0.4), V(CART.x + 1.4, 0.02, -4.9)]), 30, 0.008, 6), std(0x111111, 0.6)); scene.add(cable); }
  const LAP = V(CART.x, CTOP, CART.z + 0.05), laptop = new THREE.Group(); laptop.position.copy(LAP); laptop.rotation.y = Math.PI; scene.add(laptop);
  { const al = std(0x8a8e96, 0.35, { metalness: 0.6 }), dk = std(0x1a1c20, 0.5);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.018, 0.24), al); base.position.set(0, 0.009, 0); base.castShadow = true; laptop.add(base);
    const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.12).rotateX(-Math.PI / 2), dk); kb.position.set(0, 0.0185, -0.02); laptop.add(kb);
    const lid = new THREE.Group(); lid.position.set(0, 0.018, -0.12); lid.rotation.x = 0.28; laptop.add(lid);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.23, 0.008), al); back.position.set(0, 0.115, -0.004); back.castShadow = true; lid.add(back);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.195), new THREE.MeshBasicMaterial({ map: lap.texture, toneMapped: false })); sc.position.set(0, 0.115, 0.001); lid.add(sc);
    const logo = new THREE.Mesh(new THREE.CircleGeometry(0.018, 20), new THREE.MeshBasicMaterial({ color: 0xc6ff3d })); logo.position.set(0, 0.12, -0.0085); logo.rotation.y = Math.PI; lid.add(logo); }
  const lapLight = new THREE.PointLight(0xb8c8ff, 0, 2.2, 1.5); lapLight.position.copy(LAP).add(V(0, 0.25, -0.35)); scene.add(lapLight);
  // the projector on the ceiling and the screen that rolls down over the left of the board
  const SW = 2.6, SHh = 1.6, STOP = 2.98, SX = -0.9, SZ = Sc.Z0 + 0.12;
  const case_ = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, SW + 0.24, 20).rotateZ(Math.PI / 2), std(0xf2f2ee, 0.4)); case_.position.set(SX, STOP + 0.05, SZ + 0.02); case_.castShadow = true; scene.add(case_);
  for (const sx of [-1, 1]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 20).rotateZ(Math.PI / 2), std(0x9a9a9e, 0.4)); cap.position.set(SX + sx * (SW / 2 + 0.12), STOP + 0.05, SZ + 0.02); scene.add(cap); }
  scr.texture.wrapT = THREE.ClampToEdgeWrapping;
  const sMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: scr.texture, emissiveIntensity: 0.95, roughness: 0.9 });
  const sheetGeo = new THREE.PlaneGeometry(SW, SHh); sheetGeo.translate(0, -SHh / 2, 0);
  const sheet = new THREE.Mesh(sheetGeo, sMat); sheet.position.set(SX, STOP, SZ); scene.add(sheet);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.06, 0.035, 0.03), std(0x2a2a2e, 0.5)); scene.add(bar);
  const pull = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 20), std(0x2a2a2e, 0.5)); scene.add(pull);
  const PROJ = V(SX, 3.12, -0.6);
  const proj = new THREE.Group(); proj.position.copy(PROJ); scene.add(proj);
  { const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.3), std(0xeeeeea, 0.4)); proj.add(body); const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), std(0x9a9a9e, 0.4)); mount.position.y = 0.12; proj.add(mount);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.04, 20).rotateX(Math.PI / 2), std(0x1a1a1e, 0.2)); lens.position.set(0.08, 0, -0.16); proj.add(lens); }
  const lensGlow = new THREE.Mesh(new THREE.CircleGeometry(0.04, 20), new THREE.MeshBasicMaterial({ color: 0xe8f0ff, toneMapped: false })); lensGlow.position.copy(PROJ).add(V(0.08, 0, -0.185)); lensGlow.rotation.y = Math.PI; scene.add(lensGlow);
  // the beam: a faint pyramid from the lens to the screen (it shows in the dark)
  const beamGeo = new THREE.BufferGeometry(); { const a = PROJ.clone().add(V(0.08, 0, -0.18)), y0 = STOP - 0.05, y1 = STOP - SHh + 0.05, x0 = SX - SW / 2 + 0.05, x1 = SX + SW / 2 - 0.05, z = SZ + 0.02;
    const v = [a, V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)], pos = []; for (const [i, j] of [[1, 2], [2, 3], [3, 4], [4, 1]]) pos.push(...a.toArray(), ...v[i].toArray(), ...v[j].toArray());
    beamGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); beamGeo.computeVertexNormals(); }
  const beamM = new THREE.MeshBasicMaterial({ color: 0x9ab4ff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false });
  const beam = new THREE.Mesh(beamGeo, beamM); scene.add(beam);
  const scrLight = new THREE.RectAreaLight(0xb8c8ff, 0, SW, SHh); scrLight.position.set(SX, STOP - SHh / 2, SZ + 0.05); scrLight.lookAt(SX, STOP - SHh / 2, 3); scene.add(scrLight);
  // drop: 0 rolled up .. 1 all the way down; the picture is cropped (not squashed) while it rolls
  const setScreen = (drop, state, bright = 1) => {
    drop = clamp(drop); sheet.scale.y = Math.max(0.001, drop); sheet.visible = drop > 0.002;
    scr.texture.repeat.set(1, Math.max(0.001, drop)); scr.texture.offset.set(0, 1 - drop);
    const by = STOP - SHh * drop; bar.position.set(SX, by - 0.01, SZ + 0.015); pull.position.set(SX, by - 0.06, SZ + 0.02);
    scr.draw(state || { mode: "blank" }); sMat.emissiveIntensity = 0.95 * bright;
    lensGlow.visible = !!state; scrLight.intensity = state ? 2.2 * bright * drop : 0;
  };
  // the board: written over in chalk (the screen covers its left part when it is down, so the tally goes on the right)
  const board = (key, lines) => { if (board.k === key) return; board.k = key; Sc.drawBoard(lines); };
  const RIGHT = 1390;
  const tally = (bell, cls, who = "CLASS") => board(`t${bell}${cls}${who}`, [{ t: "SCORE", x: RIGHT + 90, y: 60, px: 96 }, { t: `BELL  ${bell}`, x: RIGHT, y: 250, px: 104 }, { t: `${who}  ${cls}`, x: RIGHT, y: 420, px: 104 },
    ...(cls > 0 ? [{ t: "NO HOMEWORK!", x: RIGHT - 40, y: 590, px: 74, c: "#ffe27a" }] : [])]);
  const deal = () => board("deal", [{ t: "THE DEAL:", x: 140, y: 50, px: 120 }, { t: "Beat me at ONE game", x: 160, y: 230, px: 96 }, { t: "= NO HOMEWORK", x: 160, y: 370, px: 110, c: "#ffe27a" }, { t: "for a whole week!", x: 160, y: 520, px: 88 }, { t: "- Ms. Bell", x: 1500, y: 560, px: 80 }, { t: "Mon.", x: 1760, y: 60, px: 90 }]);
  // moods: day (the sun through the windows), night (one light on: the screen)
  const day0 = { sun: Sc.sun.intensity, hemi: Sc.hemi.intensity, hemiC: Sc.hemi.color.getHex(), fill: Sc.fill.intensity, fill2: Sc.fill2.intensity, glow: Sc.panelGlow.emissiveIntensity };
  const lamp = await model("street_lamp_01"); lamp.position.set(-7.2, -0.4, 3.2); lamp.rotation.y = Math.PI / 2; scene.add(lamp);
  const lampL = new THREE.PointLight(0xffc880, 0, 14, 1.6); lampL.position.set(-7.0, 3.6, 3.2); scene.add(lampL);
  const boardL = new THREE.PointLight(0xc8d4ff, 0, 5, 1.4); boardL.position.set(1.3, 2.3, -3.7); scene.add(boardL);
  let mood = "";
  const setMood = (m) => { if (m === mood) return; mood = m; const n = m === "night";
    Sc.sun.intensity = n ? 0 : day0.sun; Sc.hemi.intensity = n ? 0.12 : day0.hemi; Sc.hemi.color.setHex(n ? 0x4a5a9a : day0.hemiC); Sc.fill.intensity = n ? 0 : day0.fill; Sc.fill2.intensity = n ? 0 : day0.fill2; Sc.panelGlow.emissiveIntensity = n ? 0 : day0.glow;
    if (n) { night.apply(scene, 0.12, 1, 0); } else Sc.sky.apply(scene, 0.55, 1, 0);
    lampL.intensity = n ? 12 : 0; beamM.opacity = 0; };
  K.onReset(() => { boardL.intensity = 0; setMood("day"); setScreen(0, null); lap.draw({ mode: "off" }); lapLight.intensity = 0; beamM.opacity = 0; Sc.setDust(0); });

  // ------------------------------------------------------------------ helpers
  const seatOf = (k) => Sc.desks[SEAT[k]].seat.clone().add(V(0, 0, -0.1));
  // everyone at their desks; o[k] overrides a kid's pose, skip hides one
  const SIT = 0.46;
  const sHead = (c, pos) => pos.clone().add(V(0, SIT + c.spec.bh + c.spec.headR * 0.62, 0)), hAt = (c, pos) => pos.clone().add(V(0, c.spec.h - c.spec.headR * 0.9, 0));
  const classAt = (o = {}, base = {}, skip = []) => { const cz = K.cur.camera.position.z; for (const k of Object.keys(SEAT)) { if (skip.includes(k)) continue; const sp = seatOf(k);
    P(C[k], { pos: sp, sit: SIT, look: [0, 0.1], armA: [0.5, 1.2], armB: [0.5, 1.2], back: cz > sp.z + 0.25, ...base, ...(o[k] || {}) }); } };
  const SPOT = V(-0.9, 0, -4.42), SPOT2 = V(-1.3, 0, -4.42), BELLBY = V(-0.05, 0, -4.35);   // the players' spot behind the laptop; where Ms. Bell waits
  const TYPE = { armA: [0.85, 1.55], armB: [0.85, 1.55] };
  const typing = (lt) => ({ armA: [0.85 + Math.sin(lt * 17) * 0.06, 1.55], armB: [0.85 + Math.cos(lt * 15) * 0.06, 1.55] });
  const cam = (p, t, fov = 40) => { const c = use(Sc); aim(c, p, t, fov); return c; };
  const clock = (h, m, s) => Sc.setClock(h, m, s);
  const lapOn = (state) => { lap.draw(state); lapLight.intensity = 1.4; };
  // the deal card: the screen up, the board with the deal
  const flick = (lt, a) => clamp((lt - a) / 0.25);

  // ------------------------------------------------------------------ the shots
  const FRONT = (k) => cam(V(lerp(1.55, 1.4, k), lerp(1.75, 1.65, k), lerp(-3.7, -3.4, k)), V(-0.8, 0.8, 1.6), 60);   // the class from the front corner, high
  const OVER = (k) => cam(V(lerp(-1.2, -1.15, k), lerp(1.3, 1.32, k), lerp(0.7, -0.1, k)), V(-0.9, 1.6, -4.6), 50);      // over the front row to the cart and the screen
  const TWO = (k) => cam(V(lerp(1.35, 1.15, k), 1.3, lerp(-0.85, -1.25, k)), V(-0.5, 1.25, -4.4), 44);                      // a two-shot at the cart
  const SCR = (k) => cam(V(lerp(-0.55, -0.75, k), lerp(1.55, 1.7, k), lerp(-1.5, -2.1, k)), V(-0.9, 2.15, -4.9), 44);    // the big screen
  const scrPost = () => dofTo(V(-0.9, 2.15, -4.9), 0.0004, 0.005);
  const SH = {
    hook(lt, s) {   // from the back of the class: Ms. Bell at the board, finishing the deal in chalk
      const k = ease(clamp(lt / s.dur)); deal(); clock(9, 2, lt * 4); Sc.setDust(lt);
      cam(V(lerp(1.25, 1.15, k), lerp(1.6, 1.5, k), lerp(4.7, 3.6, k)), V(lerp(0.2, 0.5, k), 1.35, -4.5), 50);
      classAt({ lily: { look: [-0.3, 0.2] }, theo: { look: [0, -0.4] } });
      const turn = wordAt(s, "h1", /^deal/i, 0.7);
      P(bell, { pos: V(0.95, 0, -4.4), expr: lt > turn ? "smile" : "neutral", back: lt < turn - 0.15, armB: lt < turn ? [2.3 + Math.sin(lt * 9) * 0.1, 0.5] : [0.3, 0.3], armA: [0.2, 0.3], look: [0, 0.1] });
      if (lt > turn) K.sparkle(head(bell), lt, 0.7, 150);
      return { post: dofTo(head(bell), 0.0005, 0.006), capY: H * 0.7 };
    },
    deal(lt, s) {   // her, one finger up: beat me at one game. Then the class: no homework?
      const c = wordAt(s, "h2", /^nobody/i, 0.45), hw = wordAt(s, "h2", /^homework/i, 0.6), wk = wordAt(s, "h2", /^week/i, 0.85); deal(); clock(9, 3, lt * 4); Sc.setDust(lt + 3);
      if (lt < c) { const k = ease(clamp(lt / c)); cam(V(lerp(2.1, 1.95, k), 1.5, lerp(-0.5, -0.9, k)), V(0.6, 1.35, -4.4), 46);
        P(bell, { pos: V(0.95, 0, -4.4), expr: "smile", look: [0.35, 0.1], armB: [2.75, 0.15], armA: [0.25, 0.3], talk: 1 });
        return { post: dofTo(head(bell), 0.0011, 0.011), capY: H * 0.74 }; }
      const k = ease(clamp((lt - c) / (s.dur - c))); FRONT(k);
      const up = lt > wk - 0.15, wow = lt > hw;
      classAt({ theo: { expr: wow ? "surprised" : "neutral", look: [0, -0.2] } }, { expr: up ? "laugh" : wow ? "surprised" : "look", look: [0.3, 0.2], armA: up ? [2.7, 0.25] : [0.5, 1.2], armB: up ? [2.8, 0.2] : [0.5, 1.2], bounce: up ? Math.abs(Math.sin(lt * 9)) * 0.04 : 0 });
      if (wow && !up) K.burst(seatHead(jake, SIT).add(V(0, 0.1, 0)), (lt - hw) / 0.6, 70);
      if (up) K.confetti(lt - wk, 0.6);
      return { post: dofTo(seatHead(C.k1, SIT), 0.0006, 0.007), capY: H * 0.24 };
    },
    screen(lt, s) {   // she yanks the screen down; the projector comes on; box.pulseform.org
      const d0 = s.lead + 0.15, d1 = d0 + 1.0, on = wordAt(s, "s1", /^typed/i, 0.55), url = wordAt(s, "s1", /^box/i, 0.7); deal(); clock(9, 5, lt * 4); Sc.setDust(lt + 6);
      const drop = ease(clamp((lt - d0) / (d1 - d0))), live = lt > on;
      const typed = "box.pulseform.org".slice(0, Math.floor(clamp((lt - on) / Math.max(0.3, url - on + 0.6)) * 17));
      setScreen(drop, live ? { mode: lt > url + 0.3 ? "site" : "blank", t: lt, color: "#0b0d14" } : null);
      if (live && lt <= url + 0.3) { const g = scr.g; g.fillStyle = "#1b1e2a"; g.fillRect(0, 0, 1280, 78); g.fillStyle = "#0e1018"; g.fillRect(138, 16, 1100, 46); g.fillStyle = "#e8ecff"; g.font = "600 30px Inter, sans-serif"; g.textBaseline = "middle"; g.fillText(typed + ((lt * 2) % 1 < 0.5 ? "|" : ""), 170, 40); scr.texture.needsUpdate = true; }
      const k = ease(clamp(lt / s.dur)); cam(V(lerp(1.2, 1.15, k), lerp(1.3, 1.35, k), lerp(1.9, 1.0, k)), V(-0.65, 1.85, -4.7), 48);
      classAt({ jake: { expr: "surprised" }, lily: { expr: "surprised" } });
      const yank = lt > d0 - 0.2 && lt < d1 + 0.2, hand = 2.7 - 1.5 * drop, walk = lt > d1 + 0.3;
      P(bell, { pos: V(walk ? lerp(-0.4, 0.5, clamp((lt - d1 - 0.3) / 0.9)) : -0.4, 0, -4.45), walk: walk ? lt * 1.8 : 0, amt: clamp((lt - d1 - 0.3) * 3) * clamp((d1 + 1.2 - lt) * 3), expr: live ? "smile" : "determined", look: [-0.4, 0.2], armA: yank ? [hand, 0.2] : [0.3, 0.3], armB: [0.2, 0.3], dir: -1 });
      if (live) beamM.opacity = 0.03;
      return { post: dofTo(V(-0.6, 1.8, -4.6), 0.0006, 0.007), capY: H * 0.8 };
    },
    rules(lt, s) {   // the grid of free games; then the class, thrilled; best score wins
      const b = wordAt(s, "s2", /^best/i, 0.7), any = wordAt(s, "s2", /^any/i, 0.4); tally(0, 0); clock(9, 6, lt * 4); Sc.setDust(lt + 9);
      const hov = lt < any ? -1 : Math.floor((lt - any) * 2.4) % 12;
      setScreen(1, { mode: "site", t: lt, hover: hov, scroll: Math.max(0, lt - any) * 18 }); beamM.opacity = 0.03;
      if (lt < b) { SCR(ease(clamp(lt / b))); return { post: scrPost(), capY: H * 0.78 }; }
      const k = ease(clamp((lt - b) / (s.dur - b))); FRONT(k);
      classAt({}, { expr: "happy", look: [0.35, 0.3], tilt: -0.06 });
      return { post: dofTo(seatHead(C.k1, SIT), 0.0006, 0.007), capY: H * 0.24 };
    },
  };

  // a turn at the cart: over the class to the player under the big screen; then Ms. Bell plays, the player watches
  const turnShot = (lt, s, { players, playerExpr, bellAt, gameP, gameB, tallyA, tallyB, react }) => {
    clock(10, 10 + Math.floor(s.t0 % 30), lt * 4); Sc.setDust(lt + 12);
    const theirs = lt < bellAt, part = theirs ? lt / bellAt : (lt - bellAt) / (s.dur - bellAt), st = theirs ? gameP(part, lt) : gameB(part, lt);
    tally(...(theirs ? tallyA : tallyB)); setScreen(1, st); beamM.opacity = 0.03; lapOn(st);
    if (theirs) { OVER(ease(part)); classAt();
      players.forEach((pl, i) => P(pl, { pos: i ? SPOT2 : SPOT, ...typing(lt + i), expr: playerExpr(part), look: [0, -0.4] }));
      P(bell, { pos: BELLBY, armA: [0.3, 0.45], armB: [0.3, 0.45], expr: "smile", look: [-0.5, 0.2] });
      return { post: dofTo(head(players[0]), 0.0007, 0.008), capY: H * 0.76 }; }
    TWO(ease(part));
    players.forEach((pl, i) => P(pl, { pos: V(-0.12 + i * 0.36, 0, -4.2 + i * 0.12), expr: react(part), look: [-0.6, 0.45], armA: [0.3, 0.3], armB: [0.3, 0.3] }));
    P(bell, { pos: SPOT, ...typing(lt), expr: "bored", look: [0, -0.4] });
    return { post: dofTo(head(players[0]), 0.001, 0.01), capY: H * 0.76 };
  };
  Object.assign(SH, {
    jake(lt, s) {
      const b = wordAt(s, "s3", /^she/i, 0.5);
      const o = turnShot(lt, s, { players: [jake], playerExpr: (p) => p < 0.6 ? "determined" : "worried", bellAt: b,
        gameP: (p, t) => ({ mode: "penalty", t, kick: (p * 2.2) % 1, save: true, goals: 2, of: 5 }), gameB: (p, t) => ({ mode: "penalty", t, kick: (p * 2.6) % 1, save: false, goals: 5, of: 5 }),
        tallyA: [0, 0], tallyB: [1, 0], react: (p) => p < 0.3 ? "surprised" : "shock" });
      if (lt > b + 0.6) K.mark(head(jake).add(V(0, 0.3, 0)), "!", (lt - b - 0.6) / 0.5);
      return o;
    },
    twins(lt, s) {
      const b = wordAt(s, "s4", /^she/i, 0.5), el = wordAt(s, "s4", /^eleven/i, 0.8);
      const o = turnShot(lt, s, { players: [ava, eli], playerExpr: () => "determined", bellAt: b,
        gameP: (p, t) => ({ mode: "turbo", t, hud: "TIME 1:14.2" }), gameB: (p, t) => ({ mode: "turbo", t: t * 1.4, lead: 1, hud: p > 0.55 ? "TIME 1:03.1  (-11.1)" : "LAP 3/3  1ST" }),
        tallyA: [1, 0], tallyB: [3, 0], react: (p) => p < 0.4 ? "look" : "shock" });
      if (lt > el) K.mark(head(ava).add(V(0, 0.35, 0)), "-11 SEC", (lt - el) / 0.5, "#ff5a5a", 100);
      return o;
    },
    lily(lt, s) {
      const b = wordAt(s, "s5", /^she/i, 0.45), f = wordAt(s, "s5", /^forty/i, 0.6);
      const o = turnShot(lt, s, { players: [lily], playerExpr: (p) => p < 0.5 ? "determined" : "worried", bellAt: b,
        gameP: (p, t) => ({ mode: "hoops", t, shot: (p * 2) % 1, made: false, score: 3 }), gameB: (p, t) => ({ mode: "hoops", t, shot: (p * 4) % 1, made: true, score: Math.round(lerp(30, 41, clamp(p * 1.4))) }),
        tallyA: [3, 0], tallyB: [4, 0], react: (p) => p < 0.35 ? "worried" : "sad" });
      if (lt > f) K.mark(head(lily).add(V(0, 0.35, 0)), "41 - 3", (lt - f) / 0.5, "#ffd23d", 110);
      return o;
    },
    lunch(lt, s) {   // everybody lost: the class slumped over their desks; she eats chips; the board says 8 - 0
      tally(8, 0); clock(12, 0, lt * 4); Sc.setDust(lt + 20); setScreen(1, { mode: "site", t: lt, dim: 0.15 }); beamM.opacity = 0.03;
      const c = s.dur * 0.55, k = ease(clamp(lt / c));
      if (lt > c) { const k2 = ease(clamp((lt - c) / (s.dur - c))); cam(V(lerp(3.7, 3.6, k2), 1.45, lerp(-1.7, -2.1, k2)), V(3.05, 1.35, -4.5), 42); }
      else FRONT(k);
      classAt({ theo: { expr: "neutral", look: [0, -0.4], tilt: 0 } }, { expr: "sad", tilt: 0.3, look: [0, -0.6], armA: [0.9, 1.6], armB: [0.9, 1.6] });
      P(bell, { pos: V(3.15, 0, -4.45), expr: "smile", props: { B: "chips" }, armB: [1.4 + Math.sin(lt * 3) * 0.2, 1.3], armA: [0.3, 0.3], look: [-0.5, 0] });
      return { post: lt > c ? dofTo(head(bell), 0.0009, 0.009) : dofTo(seatHead(C.k1, SIT), 0.0006, 0.007), capY: lt > c ? H * 0.74 : H * 0.24 };
    },
    theo(lt, s) {   // the back row by the window: Theo, drawing in the corner of his notebook, in the sun
      tally(8, 0); clock(14, 20, lt * 4); Sc.setDust(lt + 30); setScreen(1, { mode: "site", t: lt, dim: 0.2 });
      const k = ease(clamp(lt / s.dur)), sp = seatOf("theo");
      cam(V(lerp(sp.x + 0.5, sp.x + 0.4, k), lerp(1.75, 1.65, k), lerp(sp.z - 2.4, sp.z - 2.0, k)), sHead(theo, sp).add(V(0.05, -0.15, 0)), 40);
      classAt({ theo: { expr: "neutral", look: [0.1, -0.55], armB: [0.85 + Math.sin(lt * 7) * 0.05, 1.5], armA: [0.5, 1.6] }, k3: { armB: [2.8, 0.2] }, }, { expr: "look" }, ["lily"]);
      return { post: dofTo(seatHead(theo, SIT), 0.0016, 0.014), capY: H * 0.74 };
    },
    hand(lt, s) {   // the clock: 2:59. Then his hand goes up.
      const c = wordAt(s, "s8", /^his$/i, 0.55), u = wordAt(s, "s8", /^up/i, 0.85); tally(8, 0); Sc.setDust(lt + 40); setScreen(1, { mode: "site", t: lt, dim: 0.2 });
      clock(14, 59, Math.min(59, 2 + lt * 1.2));
      if (lt < c) { const k = ease(clamp(lt / c)); cam(V(3.2, 2.5, lerp(-3.4, -3.75, k)), V(3.2, 2.55, -5), 30); return { post: dofTo(V(3.2, 2.55, -5), 0.001, 0.008), capY: H * 0.72 }; }
      const k = ease(clamp((lt - c) / (s.dur - c))), sp = seatOf("theo"), up = ease(clamp((lt - c) / Math.max(0.4, u - c + 0.3)));
      cam(V(lerp(sp.x + 0.45, sp.x + 0.4, k), 1.75, lerp(sp.z - 2.5, sp.z - 2.2, k)), sHead(theo, sp).add(V(0.12, 0.32, 0)), 50);
      classAt({ theo: { expr: up > 0.8 ? "determined" : "worried", look: [0.2, 0.2], armB: [lerp(0.5, 2.55, up), lerp(1.4, 0.35, up)], reachB: lerp(1, 1.75, up) } }, { expr: "look" }, ["lily"]);
      if (up > 0.9) K.burst(seatHead(theo, SIT).add(V(-0.3, 0.45, 0)), (lt - u) / 0.7, 60, "#ffffff");
      return { post: dofTo(seatHead(theo, SIT), 0.0014, 0.012), capY: H * 0.74 };
    },
    pick(lt, s) {   // from behind Theo's raised hand: everybody turns around; then COMBO CUBES on the big screen
      const c = wordAt(s, "s9", /^he$/i, 0.55), cc = wordAt(s, "s9", /^combo/i, 0.7); tally(8, 0); clock(14, 59, 6 + lt); Sc.setDust(lt + 50);
      if (lt < c) { const k = ease(clamp(lt / c)); cam(V(lerp(0.3, 0.1, k), lerp(2.3, 2.2, k), lerp(-4.2, -3.8, k)), V(-1.3, 0.8, 2.2), lerp(60, 52, k)); setScreen(1, { mode: "site", t: lt, dim: 0.2 });
        const order = ["lily", "k1", "k2", "ava", "jake", "eli", "k3", "k4"];
        const o = {}; order.forEach((n, i) => { const tt = 0.12 + i * 0.1; o[n] = { back: lt >= tt, expr: "surprised", look: [-0.2, 0.1], bounce: lt > tt && lt < tt + 0.2 ? 0.04 : 0 }; });
        o.theo = { back: false, expr: "determined", look: [0.1, 0.1], armB: [2.55, 0.35], reachB: 1.75 };
        classAt(o); P(bell, { pos: V(0.3, 0, -4.45), expr: "surprised", look: [-0.3, 0.1], armA: [0.3, 0.3], armB: [0.3, 0.3] });
        return { post: dofTo(sHead(theo, seatOf("theo")), 0.0006, 0.007), capY: H * 0.72 }; }
      setScreen(1, { mode: "title", game: "Combo Cubes", t: lt, k: clamp((lt - cc + 0.1) / 0.5) }); beamM.opacity = 0.03;
      SCR(ease(clamp((lt - c) / (s.dur - c)))); return { post: scrPost(), capY: H * 0.78 };
    },
    duel(lt, s) {   // her score to beat; then Theo at the laptop: a combo, a bigger one
      const tc = wordAt(s, "s10", /^then$/i, 0.4), c1 = wordAt(s, "s10", /^combo/i, 0.6), c2 = wordAt(s, "s10", /^bigger/i, 0.85); tally(8, 0, "THEO"); clock(14, 59, 12 + lt); Sc.setDust(lt + 60);
      const score = Math.round(lerp(4000, 39800, clamp((lt - tc) / (s.dur - tc)))), combo = lt > c2 ? 7 : 4, ck = lt > c2 ? clamp((lt - c2) / 0.9) : lt > c1 ? clamp((lt - c1) / 0.9) : 0;
      const st = lt < tc ? { mode: "duel", t: lt, best: 0, score: Math.round(lerp(20000, 61300, clamp(lt / tc))), bestLabel: "TO BEAT", scoreLabel: "MS. BELL", left: lerp(40, 0, clamp(lt / tc)) }
        : { mode: "duel", t: lt, best: 61300, score, scoreLabel: "THEO", left: lerp(52, 22, clamp((lt - tc) / (s.dur - tc))), combo, comboK: ck };
      setScreen(1, st); lapOn(st); beamM.opacity = 0.03;
      if (lt < tc) { TWO(ease(clamp(lt / tc))); P(bell, { pos: SPOT, ...typing(lt), expr: "determined", look: [0, -0.4] }); P(theo, { pos: V(-0.12, 0, -4.2), expr: "worried", look: [-0.6, 0.45], armA: [0.3, 0.3], armB: [0.3, 0.3] });
        return { post: dofTo(head(bell), 0.0011, 0.01), capY: H * 0.76 }; }
      if (lt < c2 - 0.1) { const k = ease(clamp((lt - tc) / (c2 - tc))); cam(V(lerp(-0.4, -0.5, k), 1.25, lerp(-2.3, -2.6, k)), hAt(theo, SPOT).add(V(0, 0.2, 0)), 42);
        P(theo, { pos: SPOT, ...typing(lt * 1.3), expr: "determined", look: [0, -0.4] }); P(bell, { pos: BELLBY, expr: lt > c1 ? "worried" : "smile", look: [-0.6, 0.45], armA: [0.3, 0.45], armB: [0.3, 0.45] });
        if (lt > c1) K.burst(head(theo).add(V(0, 0.1, 0)), (lt - c1) / 0.6, 70);
        return { post: dofTo(head(theo), 0.0012, 0.011), capY: H * 0.78 }; }
      SCR(ease(clamp((lt - c2) / (s.dur - c2)))); return { post: scrPost(), capY: H * 0.78 };
    },
    combo(lt, s) {   // three seconds left; the biggest combo anyone had ever seen
      const b = wordAt(s, "s11", /^biggest/i, 0.55), sn = wordAt(s, "s11", /^seen/i, 0.9); tally(8, 0, "THEO"); clock(14, 59, 52 + lt * 0.8); Sc.setDust(lt + 70);
      const left = lt < b ? lerp(5, 3, clamp(lt / b)) : lerp(3, 1, clamp((lt - b) / (s.dur - b))), ck = lt > b ? clamp((lt - b) / 1.6) : 0;
      const st = { mode: "duel", t: lt, best: 61300, score: lt < b ? 41200 : Math.round(lerp(41200, 61301, clamp((lt - b) / 1.3))), scoreLabel: "THEO", left, combo: 15, comboK: ck };
      setScreen(1, st); lapOn(st); beamM.opacity = 0.03;
      if (lt < b) { OVER(ease(clamp(lt / b))); classAt({}, { tilt: -0.12 }, ["theo"]);
        P(theo, { pos: SPOT, ...typing(lt * 1.6), expr: "determined", look: [0, -0.4] }); P(bell, { pos: BELLBY, expr: "worried", look: [-0.6, 0.45], armA: [0.3, 0.45], armB: [0.3, 0.45] });
        K.sweat(head(bell).add(V(0.2, 0.1, 0)), lt, 1);
        return { post: dofTo(head(theo), 0.0008, 0.009), capY: H * 0.76 }; }
      const k = ease(clamp((lt - b) / (s.dur - b)));
      if (lt < sn - 0.2) { SCR(k); return { post: scrPost(), capY: H * 0.78 }; }
      FRONT(k); classAt({}, { expr: "shock", look: [0.3, 0.35] }, ["theo"]);
      return { post: dofTo(seatHead(C.k1, SIT), 0.0006, 0.007), capY: H * 0.24 };
    },
    won(lt, s) {   // the class goes wild around him; then the screen: 61,301 to 61,300
      const p = wordAt(s, "s12", /^by$/i, 0.6); tally(8, 1, "THEO"); clock(15, 0, lt); Sc.setDust(lt + 80);
      const st = { mode: "duel", t: lt, best: 61300, score: 61301, scoreLabel: "THEO", left: 0, win: lt < p - 0.1 ? clamp(lt / 0.4) : 0, winText: "NEW BEST!" };
      setScreen(1, st); lapOn(st); beamM.opacity = 0.03;
      if (lt < p) { const k = ease(clamp(lt / p)); cam(V(lerp(0.15, 0.3, k), lerp(1.35, 1.4, k), lerp(-1.4, -1.8, k)), V(-0.9, 1.3, -4.3), 54);
        const spots = [[-2.05, -3.75], [-1.7, -3.35], [-1.5, -4.2], [-0.25, -4.15], [0.05, -3.6], [0.45, -4.05], [-2.25, -4.3], [0.6, -3.35]];
        for (const [i, n] of ["jake", "ava", "eli", "lily", "k1", "k2", "k3", "k4"].entries()) P(C[n], { pos: V(spots[i][0], 0, spots[i][1]), expr: "laugh", armA: [2.7, 0.3], armB: [2.8, 0.2], bounce: Math.abs(Math.sin(lt * 8 + i)) * 0.12, look: [0.2, 0.2] });
        P(theo, { pos: SPOT, expr: lt < 0.5 ? "surprised" : "happy", armA: [2.8, 0.2], armB: [2.9, 0.15], bounce: Math.abs(Math.sin(lt * 6)) * 0.08 }); P(bell, { pos: V(0.95, 0, -4.45), expr: "shock", look: [-0.5, -0.1], armA: [0.3, 0.3], armB: [0.3, 0.3] });
        K.confetti(lt, 1);
        return { post: dofTo(head(theo), 0.0007, 0.008), capY: H * 0.24 }; }
      const k = ease(clamp((lt - p) / (s.dur - p))); cam(V(lerp(0.15, 0.05, k), lerp(2.0, 2.1, k), lerp(-2.6, -3.0, k)), V(-0.5, 2.3, -4.9), 40);
      K.mark(V(0.15, 2.55, -4.8), "+1", (lt - p - 0.3) / 0.5, "#3dff7a", 140);
      return { post: dofTo(V(-0.2, 2.35, -4.9), 0.0004, 0.005), capY: H * 0.8 };
    },
    shake(lt, s) {   // a deal is a deal: she shakes his hand; the board: NO HOMEWORK
      tally(8, 1, "THEO"); clock(15, 1, lt); Sc.setDust(lt + 90); setScreen(1, { mode: "duel", t: lt, best: 61300, score: 61301, scoreLabel: "THEO", left: 0, win: 1, winText: "NEW BEST!" }); beamM.opacity = 0.03;
      const k = ease(clamp(lt / s.dur)); cam(V(lerp(0.75, 0.6, k), 1.3, lerp(-1.6, -1.95, k)), V(-0.5, 1.2, -4.4), 46);
      const sh = Math.sin(lt * 10) * 0.1 * clamp(lt - s.lead);
      P(theo, { pos: V(0.05, 0, -4.2), expr: "happy", armA: [2.2 + sh, -0.25], armB: [0.3, 0.3], look: [-0.4, 0.4] });
      P(bell, { pos: V(-0.95, 0, -4.3), expr: "smile", armB: [0.62 - sh, 0.12], armA: [0.3, 0.3], look: [0.5, -0.25] });
      for (const [i, n] of ["jake", "ava", "lily"].entries()) P(C[n], { pos: V(-2.0 + i * 0.35, 0, -3.6 - (i % 2) * 0.4), expr: "laugh", armA: [2.7, 0.3], armB: [2.8, 0.2], bounce: Math.abs(Math.sin(lt * 7 + i)) * 0.08 });
      return { post: dofTo(V(-0.45, 1.2, -4.25), 0.0009, 0.009), capY: H * 0.74 };
    },
    night(lt, s) {   // outside, at night: one window still glowing blue
      setMood("night"); tally(8, 1, "THEO"); clock(21, 40, lt); beamM.opacity = 0.09; K.setTint(NIGHT);
      const st = { mode: "duel", t: lt, best: 61301, score: Math.round(lerp(12000, 30000, lt / s.dur)), bestLabel: "SCORE TO BEAT", scoreLabel: "MS. BELL", left: 44 - lt, combo: 3, comboK: (lt * 0.5) % 1 };
      setScreen(1, st, 1.1); lapOn(st); lapLight.intensity = 2.5;
      const k = ease(clamp(lt / s.dur)); cam(V(lerp(-8.6, -7.4, k), lerp(1.45, 1.5, k), lerp(4.1, 3.3, k)), V(-0.9, 1.5, -4.2), 32);
      P(bell, { pos: SPOT, ...typing(lt), expr: "determined", look: [0, -0.4], tint: GLOW });
      return { post: dofTo(V(-4.5, 1.6, 0), 0.0005, 0.006), exposure: 1.15, capY: H * 0.76 };
    },
    practice(lt, s) {   // inside: her face in the laptop's light, the big screen behind her; practising
      setMood("night"); tally(8, 1, "THEO"); clock(21, 41, lt); beamM.opacity = 0.09; K.setTint(NIGHT);
      const pr = wordAt(s, "s15", /^practicing/i, 0.8), cc = wordAt(s, "s15", /^combo/i, 0.6);
      const st = { mode: "duel", t: lt, best: 61301, score: Math.round(lerp(30000, 58000, lt / s.dur)), bestLabel: "SCORE TO BEAT", scoreLabel: "MS. BELL", left: 30 - lt, combo: lt > cc ? 6 : 3, comboK: (lt * 0.6) % 1 };
      setScreen(1, st, 1.1); lapOn(st); lapLight.intensity = 2.5;
      const k = ease(clamp(lt / s.dur));
      if (lt < pr - 0.3) { cam(V(lerp(0.2, -0.05, k), lerp(1.55, 1.6, k), lerp(-1.6, -2.3, k)), V(-0.9, 1.95, -4.6), 46);
        P(bell, { pos: SPOT, ...typing(lt * 1.2), expr: "determined", look: [0, -0.4], tint: GLOW });
        return { post: dofTo(head(bell), 0.0009, 0.009), exposure: 1.2, capY: H * 0.8 }; }
      cam(V(-0.55, 1.5, -3.0), hAt(bell, SPOT).add(V(0, -0.05, 0)), 32);
      P(bell, { pos: SPOT, ...typing(lt * 1.6), expr: "angry", look: [0, -0.4], tint: GLOW, tilt: -0.06 });
      K.lines(head(bell).add(V(0, 0.35, 0)), lt, 0.8, "#aebcf2");
      return { post: dofTo(head(bell), 0.0014, 0.012), exposure: 1.2, capY: H * 0.78 };
    },
    rematch(lt, s) {   // the board: REMATCH. MONDAY. (in the screen's blue light); then her, looking out at us
      setMood("night"); clock(21, 50, lt); beamM.opacity = 0.09; K.setTint(NIGHT);
      board("rematch", [{ t: "REMATCH:", x: RIGHT - 20, y: 90, px: 120, c: "#ffe27a" }, { t: "MONDAY.", x: RIGHT + 20, y: 300, px: 130 }, { t: "- Ms. B", x: RIGHT + 260, y: 520, px: 74 }]);
      const st = { mode: "duel", t: lt, best: 61301, score: 61301, bestLabel: "SCORE TO BEAT", scoreLabel: "MS. BELL", left: 0, dim: 0.35 };
      setScreen(1, st, 1.0); lapOn(st); lapLight.intensity = 2.5;
      const r = wordAt(s, "s16", /^rematch/i, 0.6), k = ease(clamp(lt / s.dur));
      boardL.intensity = 4;
      if (lt < r - 0.4) { cam(V(lerp(1.1, 1.2, k), 1.7, lerp(-0.6, -1.2, k)), V(1.3, 1.65, -5), 44); P(bell, { pos: V(1.85, 0, -4.45), expr: "determined", armA: [2.3 + Math.sin(lt * 9) * 0.1, 0.5], back: true, tint: GLOW });
        return { post: dofTo(V(1.3, 1.8, -5), 0.0006, 0.007), exposure: 1.25, capY: H * 0.76 }; }
      cam(V(lerp(1.0, 0.95, k), 1.55, lerp(-1.0, -1.4, k)), V(1.45, 1.55, -5), 42);
      P(bell, { pos: V(1.9, 0, -4.45), expr: lt > r + 0.6 ? "smile" : "determined", look: [-0.5, 0.15], armA: [0.3, 0.45], armB: [0.3, 0.45], tint: GLOW });
      return { post: dofTo(V(1.6, 1.7, -4.5), 0.0007, 0.008), exposure: 1.25, capY: H * 0.78 };
    },
    ask(lt, s) {   // Monday morning: the two of them face off at the cart, the class packed around; would you take her deal?
      tally(0, 0, "THEO"); board("monday", [{ t: "REMATCH:", x: RIGHT - 20, y: 90, px: 120, c: "#ffe27a" }, { t: "TODAY!", x: RIGHT + 40, y: 300, px: 130 }]); clock(9, 0, lt); Sc.setDust(lt + 100);
      const st = { mode: "site", t: lt, hover: Math.floor(lt * 2) % 12 }; setScreen(1, st); lapOn(st); beamM.opacity = 0.03;
      const k = ease(clamp(lt / s.dur)); cam(V(lerp(-0.6, -0.7, k), lerp(1.5, 1.5, k), lerp(-0.3, -0.9, k)), V(-0.85, 1.35, -4.5), 52);
      P(theo, { pos: V(-1.45, 0, -4.4), expr: "determined", look: [0.6, 0], armB: [0.5, 2.4], armA: [0.5, 2.4] });
      P(bell, { pos: V(-0.3, 0, -4.4), expr: "determined", look: [-0.6, 0], armA: [0.3, 0.45], armB: [0.3, 0.45] });
      const spots = [[-2.2, -3.6], [-2.0, -3.15], [0.35, -3.6], [0.55, -3.2], [-2.35, -4.2], [0.6, -4.25]];
      for (const [i, n] of ["jake", "ava", "eli", "lily", "k1", "k2"].entries()) P(C[n], { pos: V(spots[i][0], 0, spots[i][1]), expr: "look", look: [i < 2 || i === 4 ? 0.4 : -0.4, 0.2] });
      K.lines(V(-0.88, 1.75, -4.4), lt, 0.9, "#ffd23d");
      return { post: dofTo(V(-0.88, 1.4, -4.4), 0.0008, 0.009), capY: H * 0.24 };
    },
  });
  return K.makeRoute(SH, { CAPY: {} });
}
