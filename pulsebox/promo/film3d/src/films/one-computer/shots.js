// ONE COMPUTER. Dry Creek has exactly one computer, at the library, and there's a line around the block to use it.
// It showed up on a Monday and nobody knew what to do with it, until Pip found Pulsebox: tons of free games. The
// sheriff races cars instead of chasing them (a robber runs past the window), the baker forgets the bread (smoke
// pours out of the bakery), the mayor calls it a waste of time and plays until 2 AM. The town votes to unplug it;
// even the mayor, still holding the mouse. Pip's idea: at the fair she hooks it up to a giant screen. One game (Sky
// Stack), everybody plays, the winner decides. The sheriff, the baker, the mayor go out. It's Pip and old Walt, who
// has never touched a computer. He wins. "The computer stays." Next week the town buys ten more. Dry Creek has
// eleven computers now, and there's still a line.
import * as THREE from "three";
import { makeWorld, W, H, TAU, sm, std } from "../../sets/drycreek.js";
import { model, V, clamp, lerp, ease, aim, canvas, ctex, glowTex } from "../../sets/kit.js";

export async function makeShots(renderer, tl) {
  const Wd = await makeWorld(renderer, tl, { lineN: 34, crowdN: 18 });
  const { T, L, C, crowd, liners, at, Y, P, head, seatHead, dof, dofTo, wordAt, linePos, LIB } = Wd;
  const { walt, waltHi, pip, pipHi, baker, sheriff, mayor, mayorHi, librarian, clerk, fiddler } = C;
  T.daysBoard.visible = false;
  const S = T.stage.position, TOP = T.stage.userData.top;

  // ------------------------------------------------------------------ the fair: a giant screen, the computer on a table, a chalkboard
  const fair = new THREE.Group(); T.scene.add(fair); fair.visible = false;
  const big = new Wd.RetroScreen(1280, 720);
  const BIG = V(S.x, S.y + TOP + 2.05, S.z - 1.95);
  { const fr = std(0x1e1c20, 0.5); const bw = 4.9, bh = 2.76;
    const back = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.24, bh + 0.24, 0.12), fr); back.position.copy(BIG).add(V(0, 0, -0.07)); back.castShadow = true; fair.add(back);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: big.texture, emissiveIntensity: 1.15, roughness: 0.4 })); scr.position.copy(BIG); fair.add(scr);
    for (const sx of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), fr); leg.position.set(BIG.x + sx * 2.0, S.y + TOP + 0.4, BIG.z - 0.1); fair.add(leg); } }
  const bigLight = new THREE.RectAreaLight(0x9ab8ff, 0, 4.9, 2.76); bigLight.position.copy(BIG).add(V(0, 0, 0.05)); bigLight.lookAt(BIG.clone().add(V(0, -0.3, 5))); fair.add(bigLight);
  const stTable = new THREE.Group(); stTable.position.set(S.x + 1.7, S.y + TOP, S.z + 1.25); fair.add(stTable);
  { const wood = std(0x8a5a3a, 0.6); const tp = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.7), wood); tp.position.y = 0.84; tp.castShadow = tp.receiveShadow = true; stTable.add(tp);
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.26, 0.72), std(0x9a2c34, 0.95)); cloth.position.y = 0.73; cloth.castShadow = true; stTable.add(cloth);
    for (const [x, z] of [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.84, 0.05), wood); l.position.set(x, 0.42, z); stTable.add(l); } }
  const stPc = Wd.makeComputer(new Wd.RetroScreen(256, 192)); stPc.userData.mon.visible = false; stPc.rotation.y = Math.PI; stPc.position.set(0.1, 0.865, 0.05); stPc.scale.setScalar(0.95); stTable.add(stPc);
  { const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([stTable.position.clone().add(V(0.1, 0.92, 0.2)), stTable.position.clone().add(V(0.4, 0.1, -0.1)), V(S.x + 1.2, S.y + TOP + 0.02, S.z - 0.9), V(S.x + 0.6, S.y + TOP + 0.6, BIG.z - 0.15)]), 40, 0.012, 6), std(0x1a1a1a, 0.6)); fair.add(cable); }
  // the chalkboard on an easel beside the stage
  const chalkC = canvas(768, 1024), chalkT = ctex(chalkC); let chalkKey = "";
  const drawChalk = (cross, circle = 0, rows = 5) => { const key = cross + "|" + circle + "|" + rows; if (key === chalkKey) return; chalkKey = key; const g = chalkC.getContext("2d");
    g.fillStyle = "#24302a"; g.fillRect(0, 0, 768, 1024); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`; g.fillRect(Math.random() * 768, Math.random() * 1024, 3, 2); }
    g.fillStyle = "#f2efe4"; g.font = "400 96px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.fillText("SKY STACK", 384, 140); g.fillRect(150, 165, 468, 6);
    const names = ["SHERIFF", "BAKER", "MAYOR", "PIP", "WALT"]; g.font = "400 84px 'Permanent Marker', 'Luckiest Guy', sans-serif";
    names.slice(0, rows).forEach((n, i) => { const y = 300 + i * 150; g.fillStyle = "#f2efe4"; g.fillText(n, 384, y);
      if (i < cross) { g.strokeStyle = "#ff8a8a"; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.moveTo(190, y - 30); g.lineTo(580, y - 22); g.stroke(); }
      if (circle && i >= 3) { g.strokeStyle = "#ffe27a"; g.lineWidth = 9; g.beginPath(); g.ellipse(384, y - 30, 190, 68, -0.03, 0, TAU); g.stroke(); } });
    chalkT.needsUpdate = true; };
  drawChalk(0);
  const EASEL = at(S.x + 6.0, S.z + 2.6);
  const easel = new THREE.Group(); easel.position.copy(EASEL); easel.rotation.y = -0.35; fair.add(easel);
  { const wood = std(0x9a6a3a, 0.7); for (const [x, r] of [[-0.45, 0.1], [0.45, -0.1]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.0, 0.06), wood); l.position.set(x, 1.0, 0.05); l.rotation.z = r; l.rotation.x = -0.12; l.castShadow = true; easel.add(l); }
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.9, 0.06), wood); back.position.set(0, 0.95, -0.35); back.rotation.x = 0.22; easel.add(back);
    const bd = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.2, 0.04), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: chalkT, roughness: 0.9 }), wood]); bd.position.set(0, 1.45, 0.12); bd.rotation.x = -0.12; bd.castShadow = true; easel.add(bd);
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.1), wood); ledge.position.set(0, 0.83, 0.18); easel.add(ledge); }
  // the town meeting: a podium and a banner; benches in rows
  const meet = new THREE.Group(); T.scene.add(meet); meet.visible = false;
  { const pod = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.5), std(0x6a3e26, 0.6)); pod.position.set(S.x - 1.2, S.y + TOP + 0.55, S.z + 1.0); pod.castShadow = true; meet.add(pod);
    const ptop = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.6), std(0x8a5a3a, 0.6)); ptop.position.set(S.x - 1.2, S.y + TOP + 1.12, S.z + 0.98); ptop.rotation.x = 0.2; meet.add(ptop);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(8.7, 3.3), new THREE.MeshStandardMaterial({ map: T.signTex("TOWN MEETING", { bg: "#f2ead8", fg: "#8a2a2e", border: "#8a2a2e", w: 1600, h: 600, px: 200, sub: "TONIGHT: THE COMPUTER" }), roughness: 0.9 })); ban.position.set(S.x, S.y + 3.0, S.z - 2.32); meet.add(ban); }
  const benchM = await model("painted_wooden_bench"), benches = [];
  for (let r = 0; r < 3; r++) for (const sx of [-1, 1]) { const b = benchM.clone(); b.position.copy(at(S.x + sx * 1.9, S.z + 5.2 + r * 1.6)); b.rotation.y = 0; meet.add(b); benches.push(b); }
  // the bakery's smoke (puffs that rise, grow and thin out)
  const puffT = (() => { const c = canvas(256, 256), g = c.getContext("2d"); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 30 + (i % 4) * 14, x = 128 + Math.cos(a) * (i % 5) * 14, y = 128 + Math.sin(a) * (i % 5) * 14, gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.7, "rgba(200,200,200,0.55)"); gr.addColorStop(1, "rgba(160,160,160,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } return ctex(c); })();
  const puffs = Array.from({ length: 40 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: 0x2a2626, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; T.scene.add(s); return s; });
  const smoke = (src, t, k = 1, i0 = 0, i1 = puffs.length) => puffs.slice(i0, i1).forEach((s, i) => { const u = ((t * 0.42 + i / (i1 - i0)) % 1), r1 = Math.sin(i * 12.99) * 0.5, r2 = Math.sin(i * 78.23) * 0.5; s.visible = k > 0;
    s.position.set(src.x + r1 * 1.4 * (0.3 + u) + u * u * 2.2, src.y + u * 4.6 + r2 * 0.4, src.z + u * 1.6 + r2 * 0.6); const sc = 1.0 + u * 3.6; s.scale.set(sc, sc, 1); s.material.opacity = Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.9 * k; s.material.color.setHex(u < 0.15 ? 0x3a3432 : 0x5e5a58); s.material.rotation = i + u; });
  // the computer lab: ten more computers on two long tables (the room's own table moves aside)
  const lab = new THREE.Group(); L.scene.add(lab); lab.visible = false; const labPcs = [];
  { const wood = std(0x8a5a3a, 0.62); for (const z of [-2.35, 1.15]) { const tp = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.06, 0.8), wood); tp.position.set(0, 0.83, z); tp.castShadow = tp.receiveShadow = true; lab.add(tp);
      for (const x of [-3.2, 0, 3.2]) for (const dz of [-0.33, 0.33]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.06), wood); l.position.set(x, 0.4, z + dz); lab.add(l); } }
    const games = ["turbo", "cubes", "sky", "market", "stack", "bowl"];
    for (let i = 0; i < 11; i++) { const row = i < 6 ? 0 : 1, k = row ? i - 6 : i, n = row ? 5 : 6, x = -3.0 + (k + 0.5) * (6.0 / n) - (row ? 0 : 0), z = row ? 1.15 : -2.35;
      const scr = new Wd.RetroScreen(384, 288), pc = Wd.makeComputer(scr); pc.position.set(x, 0.86, z - 0.15); pc.scale.setScalar(0.9); lab.add(pc); pc.userData.setOn(1); labPcs.push({ pc, scr, game: games[i % games.length], seat: V(x, 0, z + 0.85) }); }
    labPcs.forEach((p) => { const c = L.makeChair(); c.position.copy(p.seat); lab.add(c); }); }
  const labBanner = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.6), new THREE.MeshStandardMaterial({ map: T.signTex("COMPUTER ROOM", { bg: "#2f3a5a", fg: "#f2e6c8", border: "#d8b04a", w: 1200, h: 200, px: 120 }), roughness: 0.85 })); labBanner.position.set(0, 2.95, -L.D / 2 + 0.12); lab.add(labBanner);
  // an "11 COMPUTERS" banner on the library at the end
  const elevenB = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.7), new THREE.MeshStandardMaterial({ map: T.signTex("NOW 11 COMPUTERS!", { bg: "#c8323a", fg: "#fff6e0", border: "#fff6e0", w: 1200, h: 280, px: 120 }), roughness: 0.85, side: THREE.DoubleSide })); elevenB.position.set(LIB.x, LIB.y + 3.62, LIB.z + 2.95); elevenB.rotation.x = -0.05; elevenB.visible = false; T.scene.add(elevenB);
  Wd.onReset(() => { fair.visible = false; meet.visible = false; puffs.forEach((s) => (s.visible = false)); lab.visible = false; elevenB.visible = false; bigLight.intensity = 0;
    L.table && (L.pc.visible = true); tableGroupVis(true); L.cbox.visible = false; L.chair2.visible = false; L.setClock(10, 10, 0); });
  const libTable = L.scene.children.find((o) => o.isGroup && o.position.equals(L.table));
  const tableGroupVis = (v) => { if (libTable) libTable.visible = v; L.pc.visible = v; L.chair.visible = v; L.lamp.visible = v; };

  // ------------------------------------------------------------------ shot helpers
  const lineUp = (n, { spacing = 0.92, start = 0, from = 0, people = liners, o = {} } = {}) => { for (let i = 0; i < n; i++) { const c = people[(i + from) % people.length], s = start + i * spacing;
    P(c, { pos: linePos(s), expr: ["bored", "neutral", "look", "sleepy", "neutral", "bored"][i % 6], look: [0.3, 0], ...(i % 7 === 2 ? { props: { A: "popcorn" }, armA: [0.45, 0.9] } : i % 9 === 4 ? { props: { B: "umbrella" }, umbrella: 1, umbrellaC: ["#3a6a9a", "#c8323a", "#e8c34a"][i % 3] } : i % 11 === 6 ? { props: { A: "paper" }, armA: [0.7, 1.2] } : {}), ...o }); } };
  const libIn = (m = "day", o) => { const cam = Wd.scene(L); L.setMood(m, o); return cam; };
  const out = (m = "green") => { const cam = Wd.scene(T); T.setMood(m); return cam; };
  const SCR = () => L.pc.localToWorld(V(0, 0.13 + 0.225, -0.02 + 0.098));
  const seated = (c, o = {}) => P(c, { pos: L.CHAIR.clone(), sit: c.spec.h < 1.3 ? 0.62 : 0.45, ...o });
  // the camera behind the monitor, over its shoulder, looking at the player's face
  const behind = (cam, c, k = 0, { dx = 0.42, dy = 0.3, dz = -0.75, fov = 32, sit } = {}) => { const hp = seatHead(c, sit ?? (c.spec.h < 1.3 ? 0.62 : 0.45)), sp = SCR();
    aim(cam, V(sp.x + dx - k * 0.06, hp.y + dy, sp.z + dz + k * 0.12), hp.clone().add(V(0, -0.02, 0)), fov); return hp; };
  const insert = (cam, k = 0, { dx = 0.05, dist = 0.98, fov = 30 } = {}) => { const sp = SCR(); aim(cam, V(sp.x + dx * (1 - k), sp.y + 0.03, sp.z + dist - k * 0.08), sp.clone().add(V(0, 0.005, 0)), fov); return sp; };
  const stageAt = (dx, dz) => V(S.x + dx, S.y + TOP, S.z + dz);
  const PLAYER = stageAt(1.7, 0.72);
  const sideCam = (cam, k = 0, { d = 0, h = 0 } = {}) => { aim(cam, V(PLAYER.x + 1.7 - k * 0.2 + d * 0.4, PLAYER.y + 1.35 + h, PLAYER.z + 2.6 - k * 0.3 + d), V(S.x + 0.1, S.y + TOP + 1.75, S.z - 1.4), 46); };
  const fairOn = (mode, s) => { fair.visible = true; big.draw(s); bigLight.intensity = 3.5; };
  const stackDraw = (n, fall, lt, win = 0) => fairOn("stack", { mode: "stack", t: lt, stack: { n, fall }, win, crt: 0.25 });
  const fairCrowd = (o = {}, n = 12) => crowd.slice(0, n).forEach((c, i) => { const r = Math.floor(i / 6), x = S.x - 3.6 + (i % 6) * 1.45 + (r % 2) * 0.6, z = S.z + 4.6 + r * 1.3; P(c, { pos: at(x, z), expr: "look", look: [0, 0.4], ...o, ...(typeof o.fn === "function" ? o.fn(i) : {}) }); });

  const SH = {
    // 1. Dry Creek has exactly one computer.
    hook(lt, s, t, lib) {
      const cam = libIn("day"), k = ease(clamp(lt / s.dur));
      L.screen.draw({ mode: "site", t: lt, hover: 2, scroll: 0, cursor: [0.62, 0.56] }); lib.screenOn = 1; lib.glow = 0.3;
      const sp = SCR(); aim(cam, V(sp.x + lerp(1.15, 0.6, k), lerp(1.05, 1.2, k), sp.z + lerp(2.6, 1.6, k)), sp.clone().add(V(0, -0.08, 0)), 36);
      return { post: dofTo(sp, 0.0018, 0.012), fx: { vignette: 0.4 } };
    },
    // 2. And there's a line around the block to use it.
    line(lt, s) {
      const cam = out("green"); T.focus(-26, -4, 22); const k = ease(clamp(lt / s.dur));
      lineUp(34, { spacing: 0.95 });
      aim(cam, V(lerp(-38.4, -37.6, k), lerp(1.3, 4.2, k), lerp(-1.2, 0.4, k)), V(lerp(-31, -20, k), lerp(1.1, 0.8, k), -3.6), 44);
      return { post: dofTo(linePos(4).add(V(0, 1.2, 0)), lerp(0.0007, 0.0002, k)) };
    },
    // 3. It showed up at the library on a Monday, and nobody knew what to do with it.
    arrive(lt, s, t, lib) {
      const cam = libIn("day"), c = wordAt(s, "s1", /^nobody/i, 0.5), k = ease(clamp(lt / s.dur));
      if (lt < c) {   // the box, the librarian opening it, the machine on the table
        L.cbox.visible = true; L.screen.draw({ mode: "off" });
        P(librarian, { pos: V(1.0, 0, -0.1), expr: "look", look: [-0.6, -0.2], armA: [0.5, 0.6] });
        aim(cam, V(lerp(2.2, 1.9, k), 1.55, lerp(2.8, 2.4, k)), V(0.3, 1.05, -0.8), 38);
        return { post: dofTo(V(0, 1.1, -1.0), 0.0012) };
      }
      L.screen.draw({ mode: "desktop", t: lt }); lib.screenOn = 1; lib.glow = 0.4;
      const row = [[sheriff, -0.8, 0.15, { expr: "look", look: [0.4, -0.3] }], [mayor, -0.2, 0.55, { expr: "worried", look: [0.1, -0.4] }], [librarian, 0.42, 0.35, { expr: "worried", look: [-0.3, -0.3], armB: [1.9, 2.3] }], [baker, 0.95, 0.15, { expr: "look", tilt: 0.12, look: [-0.5, -0.3] }]];
      row.forEach(([cc, x, z, o]) => P(cc, { pos: V(x, 0, z), ...o }));
      aim(cam, V(1.0, 1.7, -2.5), V(-0.05, 1.38, 0.3), 46);
      return { post: dofTo(V(0.1, 1.5, 0.35), 0.0011) };
    },
    // 4. Then Pip found Pulsebox. Tons of free games, right there on the screen.
    found(lt, s, t, lib) {
      const cam = libIn("day"), c = wordAt(s, "s2", /^tons/i, 0.45); lib.screenOn = 1; lib.glow = 0.5;
      if (lt < c) { const k = clamp(lt / c); L.screen.draw({ mode: "site", t: lt, cursor: [0.5, 0.5] });
        seated(pipHi, { expr: k > 0.45 ? "surprised" : "look", look: [0, -0.1], props: { B: "mouse" }, armB: [0.5, 1.4] });
        behind(cam, pipHi, k, { dx: 0.7, dz: -0.65, dy: 0.22, fov: 34 }); return { post: dofTo(seatHead(pipHi, 0.62), 0.0016, 0.012) }; }
      const k = clamp((lt - c) / (s.dur - c)); L.screen.draw({ mode: "site", t: lt, scroll: k * 150, hover: Math.floor(k * 5) % 6, cursor: [0.25 + (Math.floor(k * 5) % 3) * 0.3, 0.38 + 0.2 * (Math.floor(k * 5) % 2)] });
      const sp = insert(cam, ease(k)); return { post: dofTo(sp, 0.002, 0.012), capY: H * 0.8 };
    },
    // 5. By Tuesday, the sheriff was racing cars instead of chasing them.
    sheriff(lt, s, t, lib) {
      const cam = libIn("day"), c = wordAt(s, "s3", /^instead/i, 0.55); lib.screenOn = 1; lib.glow = 0.5;
      L.screen.draw({ mode: "turbo", t: lt * 1.3 });
      if (lt < c * 0.55) { const k = ease(clamp(lt / (c * 0.55))); const sp = insert(cam, k, { dist: 0.9 }); return { post: dofTo(sp, 0.002, 0.012), capY: H * 0.8 }; }
      const lean = Math.sin(lt * 4) * 0.12;
      seated(sheriff, { expr: "determined", tilt: lean, armA: [0.9, 1.5], armB: [0.8 + Math.sin(lt * 9) * 0.1, 1.5], look: [0, -0.1] });
      // the robber outside the window, running right past
      const rk = clamp((lt - c) / 1.6); if (rk > 0 && rk < 1) P(crowd[5], { pos: V(lerp(3.6, 0.2, rk), 0, 5.0), walk: lt * 3.2, amt: 1.3, expr: "shock", props: { B: "sack" }, armB: [0.9, 0.6], dir: -1, look: [-0.6, 0] });
      const hp = behind(cam, sheriff, ease(clamp(lt / s.dur)), { dx: 0.78, dz: -0.6, dy: 0.25, fov: 40 });
      return { post: dofTo(hp, 0.0012, 0.01) };
    },
    // 6. By Wednesday, the baker forgot the bread in the oven.
    baker(lt, s, t, lib) {
      const c = wordAt(s, "s4", /^bread/i, 0.55);
      if (lt < c) { const cam = libIn("day"); lib.screenOn = 1; lib.glow = 0.5; L.screen.draw({ mode: "cubes", t: lt });
        seated(baker, { expr: "happy", armA: [0.9, 1.5], armB: [0.8, 1.5], bounce: Math.abs(Math.sin(lt * 6)) * 0.02 });
        const hp = behind(cam, baker, ease(clamp(lt / c)), { dx: -0.78, dz: -0.6, dy: 0.25, fov: 40 }); return { post: dofTo(hp, 0.0012, 0.01) }; }
      const cam = out("green"); const B = T.shops.bakery.position; T.focus(B.x, B.z + 4, 14); const k = ease(clamp((lt - c) / (s.dur - c)));
      smoke(V(B.x - 0.1, B.y + 1.9, B.z + 0.7), t, 1, 0, 26); smoke(V(B.x + 1.6, B.y + 7.3, B.z - 1.5), t + 0.7, 0.8, 26, 40);
      P(crowd[8], { pos: at(B.x - 2.2, B.z + 5.2), expr: "shock", look: [0.4, 0.4] }); P(crowd[9], { pos: at(B.x + 2.6, B.z + 5.6), expr: "surprised", props: { A: "bucket" }, armA: [0.4, 0.4] });
      aim(cam, V(B.x + lerp(1.2, 0.8, k), lerp(1.6, 2.4, k), B.z + lerp(12.5, 11.2, k)), V(B.x, lerp(3.2, 3.9, k), B.z + 1), 46);
      return { post: dofTo(V(B.x, 2.5, B.z + 2), 0.0005), dust: 0 };
    },
    // 7. The mayor said games were a waste of time. Then he played until two in the morning.
    mayor(lt, s, t, lib) {
      const c = wordAt(s, "s5", /^then/i, 0.48);
      if (lt < c) { const cam = out("green"); T.focus(-30, -4, 16); const k = ease(clamp(lt / c));
        lineUp(14, { spacing: 0.95, start: 5 });
        const mp = at(-30.2, -1.7); P(mayorHi, { pos: mp, expr: "angry", talk: 0.8, armB: [2.6 + Math.sin(lt * 10) * 0.15, 2.2], look: [-0.3, 0] });
        aim(cam, V(-29.1, 1.55, lerp(1.4, 0.9, k)), mp.clone().add(V(-0.4, 1.35, 0)), 40);
        return { post: dofTo(head(mayorHi), 0.0012) }; }
      const cam = libIn("night"); Wd.setTint("#aebcf0"); L.setClock(2, 0, Math.sin(t * 3.3) * 0.12); lib.screenOn = 1; lib.glow = 1; L.screen.draw({ mode: "sky", t: lt });
      seated(mayorHi, { expr: "determined", armA: [0.9, 1.5], armB: [0.8, 1.5], look: [0, -0.1], tilt: Math.sin(lt * 3) * 0.05 });
      const k = ease(clamp((lt - c) / (s.dur - c))), hp = seatHead(mayorHi), sp = SCR();
      aim(cam, V(sp.x + 0.7 - k * 0.1, hp.y + 0.38, sp.z - 0.95 + k * 0.2), V(-0.12, hp.y + 0.32, 1.5), 44);
      return { post: dofTo(hp, 0.0008, 0.008), exposure: 1.15 };
    },
    // 8. And the line got longer every single day.
    line2(lt, s) {
      const cam = out("gold"); T.focus(-20, -4, 30); const k = ease(clamp(lt / s.dur));
      lineUp(34, { spacing: 0.8 }); lineUp(18, { spacing: 0.8, start: 34 * 0.8, people: crowd });
      aim(cam, V(lerp(-40.5, -39.5, k), lerp(3.2, 7.5, k), lerp(1.5, 4.5, k)), V(lerp(-24, -14, k), 0.8, -3.6), 44);
      return { post: dof(lerp(14, 22, k), 0.00025, 0.008) };
    },
    // 9. So the town held a meeting. Unplug the computer.
    meeting(lt, s) {
      const cam = out("green"); meet.visible = true; T.focus(S.x, S.z + 3, 14); const c = wordAt(s, "s7", /^unplug/i, 0.55);
      P(mayorHi, { pos: stageAt(-1.2, 0.55), expr: lt > c ? "angry" : "talk", talk: 0.7, armB: lt > c ? [2.7, 0.3] : [1.0, 1.0], look: [0, 0] });
      const sitters = [baker, sheriff, librarian, clerk, ...crowd.slice(0, 8)];
      sitters.forEach((cc, i) => { const r = Math.floor(i / 4), sx = i % 4 < 2 ? -1 : 1, bx = S.x + sx * 1.9 + ((i % 2) - 0.5) * 0.9, bz = S.z + 5.2 + r * 1.6;
        P(cc, { pos: at(bx, bz - 0.05), sit: 0.42, back: true, ...(lt > c && i % 3 === 0 ? { props: { B: "placard" }, placard: ["UNPLUG\nIT!", "NO MORE\nGAMES", "UNPLUG\nIT!"][i % 3], armB: [0.35, 0.2], placardTilt: Math.sin(lt * 4 + i) * 0.1 } : {}) }); });
      if (lt < c) { const k = ease(clamp(lt / c)); aim(cam, V(S.x - lerp(0.25, 0.45, k), 1.75, S.z + lerp(6.7, 6.1, k)), V(S.x - 0.95, S.y + TOP + 1.3, S.z), 38); return { post: dofTo(head(mayorHi), 0.0006) }; }
      aim(cam, V(S.x - 1.0, S.y + TOP + 1.3, S.z + 3.2), head(mayorHi).add(V(0, -0.1, 0)), 36);
      return { post: dofTo(head(mayorHi), 0.001) };
    },
    // 10. Everybody voted yes. Even the mayor, who was still holding the mouse.
    vote(lt, s) {
      const cam = out("green"); meet.visible = true; T.focus(S.x, S.z + 4, 14); const c = wordAt(s, "s8", /^even/i, 0.45);
      const sitters = [baker, sheriff, librarian, clerk, ...crowd.slice(0, 8)], up = (i) => sm(0.1 + (i % 5) * 0.07, 0.4 + (i % 5) * 0.07, lt);
      sitters.forEach((cc, i) => { const r = Math.floor(i / 4), sx = i % 4 < 2 ? -1 : 1; P(cc, { pos: at(S.x + sx * 1.9 + ((i % 2) - 0.5) * 0.9, S.z + 5.2 + r * 1.6 - 0.05), sit: 0.42, expr: "determined", armB: [lerp(0.2, 2.9, up(i)), 0.15], look: [0, 0.2] }); });
      if (lt < c) { const k = ease(clamp(lt / c)); aim(cam, V(S.x - lerp(0.9, 1.1, k), S.y + TOP + 0.8, S.z + 2.3), V(S.x - 1.9, 1.15, S.z + 6.6), 46); return { post: dofTo(at(S.x - 1.9, S.z + 5.4, 1.1), 0.0006) }; }
      const mp = stageAt(-1.2, 0.55); P(mayorHi, { pos: mp, expr: "determined", armB: [2.85, 0.15], props: { B: "mouse" }, look: [0, 0.2] });
      aim(cam, mp.clone().add(V(0.4, 1.45, 2.6)), mp.clone().add(V(0.05, 1.75, 0)), 36);
      return { post: dofTo(head(mayorHi), 0.0011) };
    },
    // 11. But Pip had an idea.
    idea(lt, s) {
      const cam = out("green"); meet.visible = true; T.focus(S.x, S.z + 6, 12); const k = ease(clamp(lt / s.dur));
      const pp = at(S.x + 0.05, S.z + 6.1); P(pipHi, { pos: pp, expr: lt > s.dur * 0.35 ? "smile" : "look", look: [0.3, 0.6] });
      [[crowd[10], -1.4, 6.75], [crowd[11], 1.5, 6.75], [crowd[12], 2.4, 8.35], [crowd[13], -2.3, 8.35]].forEach(([cc, dx, dz]) => P(cc, { pos: at(S.x + dx, S.z + dz), sit: 0.42, expr: "bored", armB: [2.9, 0.15] }));
      Wd.bulb(head(pipHi).add(V(0, 0.42, 0)), (lt - s.dur * 0.35) / 0.5);
      aim(cam, pp.clone().add(V(0.15, 1.1, lerp(-2.7, -2.2, k))), pp.clone().add(V(0, 0.95, 0)), 40);
      return { post: dofTo(head(pipHi), 0.0012) };
    },
    // 12. At the town fair, she hooked the computer up to a giant screen.
    screen(lt, s) {
      const cam = out("gold"); T.focus(S.x, S.z + 2, 14); const c = wordAt(s, "s10", /^giant/i, 0.55), k = ease(clamp(lt / s.dur));
      fairOn("site", { mode: lt > c ? "site" : "off", t: lt, power: lt > c ? clamp((lt - c) / 0.5) : 0, crt: 0.25, hover: 4, cursor: [0.6, 0.6] });
      if (lt < c) { P(pip, { pos: stageAt(0.6, 1.0), crouch: 0.6, expr: "determined", armA: [1.0, 0.6], armB: [1.1, 0.4], look: [0.4, -0.5] }); }
      else P(pip, { pos: stageAt(0.6, 1.0), expr: "happy", armA: [2.8, 0.2], armB: [2.8, 0.2], bounce: Math.abs(Math.sin(lt * 7)) * 0.06 });
      aim(cam, V(S.x + lerp(1.0, 0.7, k), lerp(2.1, 2.35, k), S.z + lerp(5.2, 6.0, k)), V(S.x + 0.15, S.y + TOP + 1.75, S.z - 0.8), 52);
      return { post: dofTo(V(S.x + 0.5, S.y + TOP + 1.2, S.z), 0.0004) };
    },
    // 13. One game. Everybody plays. The winner decides what happens to the computer.
    rules(lt, s) {
      const cam = out("gold"); T.focus(S.x, S.z + 2, 14); const c1 = wordAt(s, "s11", /^everybody/i, 0.3), c2 = wordAt(s, "s11", /^winner/i, 0.62);
      if (lt < c1) { fairOn("title", { mode: "title", game: "Sky Stack", t: lt, k: clamp(lt / 0.5), crt: 0.25 }); const k = ease(clamp(lt / c1));
        aim(cam, V(BIG.x + 0.2, BIG.y - 0.3, BIG.z + lerp(5.4, 4.8, k)), BIG.clone(), 40); return { post: dofTo(BIG, 0.0006) }; }
      fairOn("title", { mode: "title", game: "Sky Stack", t: lt, k: 1, crt: 0.25 });
      if (lt < c2) { drawChalk(0); const k = ease(clamp((lt - c1) / (c2 - c1)));
        P(librarian, { pos: at(EASEL.x - 0.9, EASEL.z + 0.4), expr: "determined", armB: [1.6 + Math.sin(lt * 14) * 0.1, 1.0], look: [0.5, 0.2] });
        const bp = EASEL.clone().add(V(0, 1.45, 0)); aim(cam, bp.clone().add(V(-1.0, 0.1, lerp(2.4, 2.0, k))), bp.clone().add(V(-0.45, -0.1, 0)), 40); return { post: dofTo(bp, 0.0009) }; }
      const k = ease(clamp((lt - c2) / (s.dur - c2))), tp = stTable.position.clone().add(V(0, 1.0, 0));
      [[sheriff, -1.6], [baker, -0.4], [mayor, 0.8], [walt, -2.8]].forEach(([cc, dx]) => P(cc, { pos: stageAt(dx, 0.1), expr: "look", look: [0.6, -0.2] }));
      aim(cam, tp.clone().add(V(0.5, 0.2, lerp(2.4, 1.9, k))), tp.clone().add(V(-0.5, 0.1, 0)), 42);
      return { post: dofTo(tp, 0.001) };
    },
    // 14. The sheriff went out first. Then the baker. Then the mayor.
    out(lt, s) {
      const cam = out("gold"); T.focus(S.x, S.z + 2, 12); const b1 = wordAt(s, "s12", /^then/i, 0.36), l = s.lines[0], words = l.words.filter((w) => /^then/i.test(w.w)).map((w) => w.t - s.t0), b2 = words[1] ?? s.dur * 0.68;
      const i = lt < b1 ? 0 : lt < b2 ? 1 : 2, t0 = [0, b1, b2][i], t1 = [b1, b2, s.dur][i], u = (lt - t0) / (t1 - t0);
      const who = [sheriff, baker, mayorHi][i], fall = sm(0.35, 0.65, u);
      stackDraw([11, 17, 23][i], fall, lt);
      P(who, { pos: PLAYER, expr: fall > 0.15 ? (u > 0.8 ? "sad" : "shock") : "determined", props: { B: "mouse" }, armB: [0.9, 1.3], armA: fall > 0.15 ? [2.6, 2.0] : [0.3, 0.3], look: [-0.4, 0.3], hatOff: i === 0 && fall > 0.4 ? 0.3 : 0 });
      const pp = head(who); sideCam(cam, u * 0.5 + i * 0.1);
      return { post: dofTo(pp, 0.0005) };
    },
    // 15. In the end, it was just Pip, and old Walt.
    final(lt, s) {
      const cam = out("gold"); T.focus(S.x, S.z + 2, 14); const c = wordAt(s, "s13", /^pip/i, 0.45);
      fairOn("title", { mode: "title", game: "Sky Stack", t: lt, k: 1, crt: 0.25 });
      if (lt < c) { drawChalk(3, 1); const bp = EASEL.clone().add(V(0, 1.45, 0)), k = ease(clamp(lt / c)); aim(cam, bp.clone().add(V(-0.4, 0.05, lerp(2.0, 1.7, k))), bp.clone().add(V(-0.04, -0.05, 0)), 40); return { post: dofTo(bp, 0.001) }; }
      const k = ease(clamp((lt - c) / (s.dur - c)));
      P(pipHi, { pos: stageAt(-0.1, 1.85), expr: "determined", look: [0.4, 0], armA: [0.4, 1.2] }); P(waltHi, { pos: stageAt(0.75, 1.75), expr: lt > s.dur * 0.75 ? "look" : "neutral", look: [-0.5, -0.1] });
      aim(cam, V(S.x + 0.35, S.y + TOP + 1.2, S.z + lerp(5.4, 4.7, k)), V(S.x + 0.35, S.y + TOP + 1.25, S.z + 1.8), 40);
      return { post: dofTo(stageAt(0.35, 1.8).add(V(0, 1.2, 0)), 0.001) };
    },
    // 16. Walt had never touched a computer in his life.
    never(lt, s) {
      const cam = out("gold"); T.focus(S.x, S.z + 2, 12); stackDraw(0, 0, lt); const k = ease(clamp(lt / s.dur)), ear = sm(0.4, 1.0, lt);
      P(waltHi, { pos: PLAYER, expr: ear > 0.5 ? "look" : "neutral", props: { B: "mouse" }, armB: [lerp(0.9, 2.75, ear), lerp(1.3, 2.4, ear)], look: [0.5, 0.2], tilt: ear * -0.12 });
      P(pipHi, { pos: stageAt(0.75, 0.9), expr: "worried", look: [0.6, 0.1] });
      sideCam(cam, k, { d: -0.6, h: 0.05 });
      return { post: dofTo(head(waltHi), 0.0008) };
    },
    // 17. He won.
    won(lt, s) {
      const cam = out("gold"); T.focus(S.x, S.z + 3, 14); const c = s.lines[0].t - s.t0 + 0.05;
      if (lt < c + 0.25) { const k = clamp(lt / (c + 0.25)); stackDraw(Math.floor(lerp(26, 90, ease(k))), 0, lt, lt > c ? clamp((lt - c) / 0.3) : 0); aim(cam, V(BIG.x, BIG.y - 0.2, BIG.z + 5.2 - k * 0.4), BIG.clone(), 40); return { post: dofTo(BIG, 0.0006) }; }
      stackDraw(90, 0, lt, 1); const k = ease(clamp((lt - c) / (s.dur - c)));
      P(waltHi, { pos: PLAYER, expr: "neutral", props: { B: "mouse" }, armB: [0.9, 1.3], look: [0, 0] });
      P(pipHi, { pos: stageAt(0.75, 0.9), expr: "shock", look: [0.6, 0.1] });
      crowd.slice(0, 7).forEach((cc, i) => P(cc, { pos: at(S.x + 0.4 + (i - 3) * 0.75, S.z + 3.9 + (i % 2) * 0.5), back: true, armA: [2.8, 0.2], armB: [2.8, 0.2], bounce: Math.max(0, Math.sin(lt * 9 + i)) * 0.14 }));
      Wd.confetti(lt, clamp((lt - c) / 0.3));
      sideCam(cam, k, { d: 0.3, h: -0.1 });
      return { post: dofTo(head(waltHi), 0.0006) };
    },
    // 18. And Walt said, the computer stays.
    stays(lt, s) {
      const cam = out("gold"); T.focus(S.x, S.z + 3, 12); stackDraw(90, 0, lt, 1); const k = ease(clamp(lt / s.dur)), say = wordAt(s, "s16", /^the$/i, 0.45);
      P(waltHi, { pos: PLAYER, expr: lt > say ? "smile" : "neutral", talk: lt > say && lt < say + 1.2 ? 0.7 : 0, armB: lt > say ? [1.25, 0.2] : [0.3, 0.3], props: { A: "mouse" }, armA: [0.5, 1.3] });
      P(pipHi, { pos: stageAt(0.75, 0.9), expr: "happy", armA: [2.7, 0.2], armB: [2.7, 0.2], bounce: Math.max(0, Math.sin(lt * 8)) * 0.08 });
      Wd.confetti(lt + 3, 0.8);
      aim(cam, V(PLAYER.x - 0.4, PLAYER.y + 0.95, PLAYER.z + lerp(2.9, 2.5, k)), V(PLAYER.x - 0.45, PLAYER.y + 1.5, PLAYER.z), 40);
      return { post: dofTo(head(waltHi), 0.0012) };
    },
    // 19. The next week, the town bought ten more.
    ten(lt, s, t, lib) {
      const cam = libIn("day"); lab.visible = true; tableGroupVis(false); const k = ease(clamp(lt / s.dur));
      const people = [sheriff, baker, mayor, librarian, clerk, fiddler, ...crowd.slice(0, 5)];
      labPcs.forEach((p, i) => { const on = lt > 0.15 + i * 0.12; p.scr.draw({ mode: on ? p.game : "off", t: lt + i, power: on ? clamp((lt - 0.15 - i * 0.12) / 0.35) : 0, crt: 0.4 }); p.pc.userData.setOn(on ? 1 : 0);
        P(people[i], { pos: p.seat.clone(), sit: 0.45, expr: i % 3 ? "happy" : "determined", armA: [0.9, 1.5], armB: [0.8 + Math.sin(lt * 8 + i) * 0.08, 1.5], bounce: Math.abs(Math.sin(lt * 5 + i)) * 0.015 }); });
      aim(cam, V(lerp(3.9, 3.6, k), lerp(2.3, 2.0, k), lerp(3.3, 2.9, k)), V(lerp(-0.4, -0.8, k), 1.0, -0.6), 48);
      return { post: dof(lerp(4.6, 4.4, k), 0.0005, 0.008) };
    },
    // 20. Now Dry Creek has eleven computers. And there's still a line.
    still(lt, s) {
      const cam = out("green"); T.focus(-26, -4, 24); const c = wordAt(s, "s18", /^and$/i, 0.5); elevenB.visible = true;
      lineUp(34, { spacing: 0.85 }); lineUp(12, { spacing: 0.85, start: 34 * 0.85, people: crowd });
      if (lt < c) { const k = ease(clamp(lt / c)); aim(cam, V(LIB.x + lerp(2.6, 2.2, k), LIB.y + 2.6, LIB.z + lerp(10.5, 9.5, k)), V(LIB.x, LIB.y + 3.2, LIB.z + 2.8), 42); return { post: dofTo(elevenB.position, 0.0006) }; }
      const k = ease(clamp((lt - c) / (s.dur - c)));
      aim(cam, V(lerp(-36, -34, k), lerp(4, 9, k), lerp(4, 7, k)), V(lerp(-24, -14, k), 0.6, -3.6), 46);
      return { post: dof(lerp(14, 22, k), 0.0003, 0.008) };
    },
    // 21. Which game would you wait in line for? Comment below.
    ask(lt, s) {
      const cam = out("green"); T.focus(-26, -4, 16); const k = ease(clamp(lt / s.dur)); elevenB.visible = true;
      lineUp(16, { spacing: 0.85, start: 6 });
      const wp = linePos(4.5).add(V(0, 0, 0.1)), pp = linePos(3.6).add(V(0, 0, 0.25));
      P(waltHi, { pos: wp, expr: "smile", props: { A: "popcorn" }, armA: [0.45, 0.9], armB: [2.4 + Math.sin(lt * 6) * 0.25, 0.4] });
      P(pipHi, { pos: pp, expr: "happy", armA: [2.5 + Math.sin(lt * 7) * 0.25, 0.4] });
      aim(cam, V(wp.x - 0.5, wp.y + 1.15, wp.z + lerp(3.4, 2.9, k)), V(wp.x - 0.4, wp.y + 1.2, wp.z), 40);
      return { post: dofTo(head(waltHi), 0.001) };
    },
  };
  const CAPY = { hook: 0.7, found: 0.8, arrive: 0.8, ten: 0.84, line: 0.78, line2: 0.82, still: 0.82, out: 0.86, won: 0.86, stays: 0.86, never: 0.86 };
  return Wd.makeRoute(SH, { CAPY });
}
