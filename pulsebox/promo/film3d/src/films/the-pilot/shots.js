// THE PILOT. My grandpa flew airplanes for forty-one years; then they told him he could never fly again. He moved
// into Sunny Pines and stopped looking up. One Saturday I brought my laptop, found box.pulseform.org and picked Paper
// Plane Glide for him. "That's a toy." Then he leaned in, read the wind, banked into every turn, and flew farther
// than anyone. The next Saturday he was waiting at the door, in his captain's cap. Soon the whole room was watching;
// then everyone wanted a turn; now he gives flying lessons every afternoon at three. Last week, on the bench at
// sunset, I asked if he misses the real sky. He folded a plane out of my homework and threw it. "I never stopped
// flying."
// Drawn people (src/sets/paperfolk.js) in the Sunny Pines common room and its garden (src/sets/carehome.js).
import * as THREE from "three";
import { createCommonRoom, createGarden } from "../../sets/carehome.js";
import { makeKit, W, H, TAU, sm, std } from "../../sets/folkkit.js";
import { ModernScreen } from "../../sets/modernscreen.js";
import { V, clamp, lerp, ease, aim, canvas, ctex } from "../../sets/kit.js";
import { makeChair } from "../../sets/library.js";

const CAST = {
  gramps: { h: 1.74, headR: 0.215, bw: 0.36, bh: 0.64, top: "#3a5a8a", bottom: "#4a4038", split: 0.3, pattern: "cardigan", patC: "#e8e0d0", hat: "pilot", hatC: "#1e2a48", band: "#d8b04a",
    hair: "sides", hairC: "#e8e6e2", mustache: "#e8e6e2", brows: "#c8c6c0", old: true },
  kid: { h: 1.24, headR: 0.2, bw: 0.27, bh: 0.44, top: "#d8443a", bottom: "#2e3346", split: 0.3, pattern: "hoodie", patC: "#f2ece0", hat: "none", hair: "tuft", hairC: "#5a3222", freckles: true },
  hill: { h: 1.6, headR: 0.205, bw: 0.32, bh: 0.6, top: "#d88aa8", bottom: "#d88aa8", split: 0, pattern: "dots", patC: "#f6e8ee", hat: "none", hair: "bun", hairC: "#dcd8d2", glasses: "#6a4a3a", old: true },
  ortiz: { h: 1.7, headR: 0.215, bw: 0.34, bh: 0.62, top: "#e8e0cc", bottom: "#3a3a46", split: 0.36, pattern: "vest", patC: "#5a7a4a", hat: "cap", hatC: "#6a5a4a", mustache: "#a8a8a8", brows: "#8a8a8a", old: true },
  nurseA: { h: 1.66, headR: 0.205, bw: 0.3, bh: 0.6, top: "#4aa8a0", bottom: "#4aa8a0", split: 0, pattern: "scrubs", hat: "none", hair: "ponytail", hairC: "#2a2222", tieC: "#e85a8a" },
  nurseB: { h: 1.76, headR: 0.21, bw: 0.32, bh: 0.6, top: "#8a7ac8", bottom: "#8a7ac8", split: 0, pattern: "scrubs", hat: "none", hair: "tuft", hairC: "#3a2a22" },
  r1: { h: 1.58, headR: 0.205, bw: 0.32, bh: 0.58, top: "#7a5a9a", bottom: "#4a4050", split: 0.3, pattern: "cardigan", patC: "#efe6f6", hat: "none", hair: "curly", hairC: "#e0dcd6", old: true },
  r2: { h: 1.72, headR: 0.215, bw: 0.36, bh: 0.62, top: "#b8824a", bottom: "#3e3a30", split: 0.34, pattern: "plaid", patC: "#f2ece0", hat: "none", hair: "sides", hairC: "#cfcac6", brows: "#9a9a9a", old: true },
  r3: { h: 1.62, headR: 0.205, bw: 0.31, bh: 0.6, top: "#4a8a7a", bottom: "#3a3a46", split: 0.36, pattern: "buttons", patC: "#f2ece0", hat: "none", hair: "bun", hairC: "#a8a4a0", glasses: "#2a2222", old: true },
  doc: { h: 1.74, headR: 0.21, bw: 0.32, bh: 0.62, top: "#f4f4f0", bottom: "#3a3a46", split: 0.24, pattern: "tie", patC: "#3a5a8a", shirt: "#cfe0f0", hat: "none", hair: "tuft", hairC: "#3a2a22", glasses: "#2a2222" },
};
const SIT = 0.46;

// a folded paper plane out of a homework page: nose along +z, two wings and the keel, lined paper with pencil work
function makePlane() {
  const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = "#fbfaf4"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(90,140,220,0.45)"; g.lineWidth = 3; for (let y = 30; y < 512; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.strokeStyle = "rgba(230,90,90,0.5)"; g.beginPath(); g.moveTo(70, 0); g.lineTo(70, 512); g.stroke();
  g.fillStyle = "rgba(60,60,70,0.55)"; g.font = "30px 'Permanent Marker', cursive"; ["3 x 4 = 12", "7 x 8 = 56", "9 x 6 = 54", "12 ÷ 3 = 4"].forEach((t, i) => g.fillText(t, 90, 90 + i * 68));
  const mat = new THREE.MeshStandardMaterial({ map: ctex(c), roughness: 0.85, side: THREE.DoubleSide });
  const L = 0.16, Wd = 0.11, K = 0.035, v = [], uv = [];
  const tri = (a, b, cc) => { v.push(...a, ...b, ...cc); uv.push(0.5, 1, 0, 0, 1, 0); };
  tri([0, 0, L], [-Wd, 0.012, -L], [0, 0, -L]); tri([0, 0, L], [0, 0, -L], [Wd, 0.012, -L]);          // the wings
  tri([0, 0, L], [0, 0, -L], [0, -K, -L * 0.9]);                                                    // the keel
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; const grp = new THREE.Group(); grp.add(m);
  const crease = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.002, L * 2), std(0xc8c4b8)); grp.add(crease);
  return grp;
}
// a jet far off in the sky with its contrail (seen through the window while he won't look up)
function makeJet() {
  const g = new THREE.Group(), w = std(0xf4f4f6, 0.4);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 9, 6, 12).rotateX(Math.PI / 2), w); g.add(body);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(14, 0.2, 2.2), w); wing.position.z = 0.6; g.add(wing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 1.6), w); tail.position.set(0, 1.6, -4.4); g.add(tail);
  const ht = new THREE.Mesh(new THREE.BoxGeometry(5, 0.2, 1.2), w); ht.position.set(0, 0.3, -4.6); g.add(ht);
  const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.6, 160, 10, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
  trail.position.z = -86; g.add(trail);
  return g;
}

export async function makeShots(renderer, tl) {
  const R = await createCommonRoom(renderer), G = await createGarden(renderer);
  const K = makeKit(tl, { R, G });
  const { P, use, wordAt, dofTo, head } = K;
  const wordN = (sh, id, re, n, frac) => { const l = tl.lines.find((x) => x.id === id), w = l && l.words.filter((x) => re.test(x.w))[n]; return w ? w.t - sh.t0 : sh.dur * frac; };
  const C = {}; for (const [k, s] of Object.entries(CAST)) C[k] = K.mk(s, { res: k === "gramps" || k === "kid" ? 1.8 : 1.2 });
  const { gramps, kid, hill, ortiz, nurseA, nurseB, r1, r2, r3, doc } = C;
  const sc = R.scene;

  // ------------------------------------------------------------------ the TV, the laptop on the game table, the plane, the jet
  const tvS = new ModernScreen(1280, 720), lap = new ModernScreen(640, 400);
  R.tvMat.emissiveMap = tvS.texture; R.tvMat.needsUpdate = true;
  const setTV = (state, b = 1) => { if (!state) { R.tvMat.emissiveIntensity = 0; R.tvLight.intensity = 0; return; } tvS.draw(state); R.tvMat.emissiveIntensity = 0.95 * b; R.tvLight.intensity = 2.2 * b; };
  const LAP = V(R.TBL.x - 0.2, R.tableY, R.TBL.z + 0.18), laptop = new THREE.Group(); laptop.position.copy(LAP); sc.add(laptop);
  let lid;
  { const al = std(0x8a8e96, 0.35, { metalness: 0.6 }), dk = std(0x1a1c20, 0.5);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.018, 0.24), al); base.position.set(0, 0.009, 0); base.castShadow = true; laptop.add(base);
    const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.12).rotateX(-Math.PI / 2), dk); kb.position.set(0, 0.0185, 0.02); laptop.add(kb);
    lid = new THREE.Group(); lid.position.set(0, 0.018, -0.12); laptop.add(lid);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.23, 0.008), al); back.position.set(0, 0.115, -0.004); back.castShadow = true; lid.add(back);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.195), new THREE.MeshBasicMaterial({ map: lap.texture, toneMapped: false })); scr.position.set(0, 0.115, 0.001); lid.add(scr);
    const logo = new THREE.Mesh(new THREE.CircleGeometry(0.018, 20), new THREE.MeshBasicMaterial({ color: 0xc6ff3d })); logo.position.set(0, 0.12, -0.0085); logo.rotation.y = Math.PI; lid.add(logo); }
  const lapLight = new THREE.PointLight(0xb8c8ff, 0, 2.0, 1.5); lapLight.position.copy(LAP).add(V(0, 0.25, 0.35)); sc.add(lapLight);
  const setLid = (k) => { lid.rotation.x = lerp(-Math.PI / 2 + 0.02, -0.28, clamp(k)); };   // 0 shut, 1 open
  const lapOn = (state) => { lap.draw(state); lapLight.intensity = 1.2; };
  const SCRP = () => LAP.clone().add(V(0, 0.13, -0.15));   // the middle of the laptop's screen (open)
  const plane = makePlane(); G.scene.add(plane);
  const jet = makeJet(); sc.add(jet);
  // rows of chairs facing the TV for the flying lessons (only out for the lessons)
  const rows = new THREE.Group(); sc.add(rows); const RS = [];
  { const wood = std(0x8a5a36, 0.55); [[-1.35, -2.2], [-0.45, -2.2], [0.45, -2.2], [1.35, -2.2], [-0.9, -1.25], [0.0, -1.25], [0.9, -1.25]].forEach(([x, z]) => { const c = makeChair(wood); c.position.set(x, 0, z); rows.add(c); RS.push(V(x, 0, z - 0.08)); }); }

  // moods: the sunny afternoon, and grey (the day he was grounded)
  const day0 = { sun: R.sun.intensity, hemi: R.hemi.intensity, fill: R.fill.intensity, fill2: R.fill2.intensity, sunC: R.sun.color.getHex() };
  const setMood = (m) => { const gr = m === "grey"; R.sun.intensity = gr ? 0.6 : day0.sun; R.sun.color.setHex(gr ? 0xc8d4f0 : day0.sunC); R.hemi.intensity = gr ? 0.45 : day0.hemi; R.fill.intensity = gr ? 2.5 : day0.fill; R.fill2.intensity = gr ? 1.5 : day0.fill2;
    R.sky.apply(sc, gr ? 0.3 : 0.5, gr ? 0.45 : 1, 0); };
  K.onReset(() => { setMood("day"); setTV(null); setLid(1); lap.draw({ mode: "off" }); lapLight.intensity = 0; jet.visible = false; plane.visible = false; rows.visible = false; R.setClock(2, 10); R.setDust(0); laptop.visible = true;
    R.drawWB.k !== "today" && (R.drawWB([{ t: "TODAY", x: 90, y: 60, px: 120 }, { t: "2:00  Bingo", x: 110, y: 260 }, { t: "4:00  Music", x: 110, y: 400 }, { t: "6:00  Dinner", x: 110, y: 540 }]), (R.drawWB.k = "today")); });
  const wb = (key, lines) => { if (R.drawWB.k === key) return; R.drawWB.k = key; R.drawWB(lines); };

  // ------------------------------------------------------------------ places and helpers
  const camR = (p, t, fov = 40) => { const c = use(R); aim(c, p, t, fov); return c; };
  const camG = (p, t, fov = 40) => { const c = use(G); aim(c, p, t, fov); return c; };
  const chairPos = (i) => R.chairs[i] ? R.chairs[i].position.clone().add(V(0, 0, -0.08)) : V(R.TBL.x - 0.2 + i * 0.75, 0, R.TBL.z + 0.77);
  const GP = chairPos(0), KP = chairPos(1);              // Grandpa at the laptop; me beside him
  const sHead = (c, pos, sit = SIT) => pos.clone().add(V(0, sit + c.spec.bh + c.spec.headR * 0.62, 0)), hAt = (c, pos) => pos.clone().add(V(0, c.spec.h - c.spec.headR * 0.9, 0));
  const armSeat = (a, fwd = 0.1) => { const f = V(Math.sin(a.rotation.y), 0, Math.cos(a.rotation.y)); return a.position.clone().add(f.multiplyScalar(fwd)); };
  const PLAY = (lt) => ({ armA: [0.95 + Math.sin(lt * 13) * 0.06, 1.5], armB: [0.95 + Math.cos(lt * 11) * 0.06, 1.5] });
  const CAP = { hatOff: 0 }, NOCAP = { hatOff: 1 };
  const ACROSS = (k, fov = 50) => camR(V(lerp(-0.05, -0.12, k), lerp(1.36, 1.3, k), lerp(-1.55, -1.25, k)), V(-0.12, 1.02, 1.1), fov);   // across the table: our faces over the laptop
  const SCREEN = (k) => camR(LAP.clone().add(V(lerp(0.05, 0.02, k), lerp(0.36, 0.3, k), lerp(0.62, 0.5, k))), SCRP(), 36);                            // the laptop's screen
  const scrPost = () => dofTo(SCRP(), 0.0004, 0.005);
  const SITE = (lt, o = {}) => ({ mode: "site", t: lt, ...o });
  const GLIDE = (lt, o = {}) => ({ mode: "glide", t: lt, dist: 0, bank: Math.sin(lt * 1.3) * 0.7, alt: 0.5 + Math.sin(lt * 0.7) * 0.3, ...o });
  // the throw: where the plane is at time u after it leaves his hand (garden coordinates)
  const BENCHG = V(-0.3, 0, 0.42), BENCHK = V(0.35, 0, 0.42);
  const throwT = () => { const sh = tl.shots.find((x) => x.id === "throw"); return sh ? sh.t0 + wordAt(sh, "s12", /^threw/i, 0.78) + 0.15 : null; };
  const flight = (u) => { const s = BENCHG.clone().add(V(0.3, 1.55, 0.0)); return s.add(V(-0.25 * u + 0.6 * Math.sin(u * 0.6), 1.2 * u - 0.08 * u * u + 0.2 * Math.sin(u * 1.3), -2.7 * u)); };
  const flyPlane = (u) => { const p = flight(u), q = flight(u + 0.05); plane.visible = true; plane.position.copy(p); plane.lookAt(q); plane.rotateZ(Math.sin(u * 1.1) * 0.4); return p; };

  // ------------------------------------------------------------------ the shots
  const SH = {
    hook(lt, s) {   // his photographs of airplanes on the wall; then him beside them in his captain's cap, saluting
      const k = ease(clamp(lt / s.dur)), gp = V(-1.85, 0, 3.95); R.setDust(lt);
      camR(V(lerp(-2.95, -2.1, k), lerp(1.5, 1.45, k), lerp(3.55, 1.75, k)), V(lerp(-2.85, -2.08, k), lerp(1.55, 1.4, k), 4.4), lerp(36, 48, k));
      P(gramps, { pos: gp, expr: lt > s.dur * 0.55 ? "smile" : "neutral", look: [-0.25, 0.05], armB: [lerp(0.3, 2.55, sm(0.45, 0.75, k)), lerp(0.3, 1.95, sm(0.45, 0.75, k))], armA: [0.25, 0.3], ...CAP });
      return { post: dofTo(lt < s.dur * 0.4 ? V(-2.75, 1.4, 4.45) : hAt(gramps, gp), 0.0008, 0.009), capY: H * 0.24 };
    },
    grounded(lt, s) {   // a grey day: the doctor's clipboard; his cap comes off
      setMood("grey"); K.setTint("#c4c8d6");
      const n = wordAt(s, "h2", /^never/i, 0.6), off = sm(n - 0.2, n + 0.9, lt), k = ease(clamp(lt / s.dur)), gp = V(-3.1, 0, -1.3);
      camR(V(lerp(-1.2, -1.4, k), lerp(1.55, 1.52, k), lerp(0.25, 0.0, k)), hAt(gramps, gp).add(V(0, -0.15 + off * -0.06, 0)), lerp(40, 36, k));
      P(gramps, { pos: gp, expr: off > 0.3 ? "sad" : "worried", look: [0.35, lerp(0, -0.5, off)], hatOff: off, armA: [lerp(0.25, 0.4, off), lerp(0.3, 1.2, off)], armB: [0.25, 0.3], tilt: off * 0.05 });
      P(doc, { pos: V(-3.78, 0, -2.45), expr: "sad", look: [-0.5, -0.1], props: { A: "paper" }, armA: [0.8, 1.4], armB: [0.3, 0.3] });
      return { post: dofTo(hAt(gramps, gp), 0.0014, 0.012), exposure: 0.92, capY: H * 0.74 };
    },
    pines(lt, s) {   // the SUNNY PINES sign over the door; the room; him in the chair by the window, head down, a jet passing he won't look at
      const c2 = wordN(s, "s1", /^he$/i, 1, 0.3), gp = armSeat(R.arm1, 0.1); R.setDust(lt + 10); R.setClock(2, 10 + lt);
      const k1 = ease(clamp(lt / Math.max(0.5, c2)));
      // the room around him: Mrs. Hill knitting on the sofa, Mr. Ortiz reading, a nurse passing
      P(hill, { pos: V(0.8, 0, 3.55), sit: SIT, expr: "smile", look: [0.3, -0.4], armA: [0.9 + Math.sin(lt * 6) * 0.08, 1.5], armB: [0.9, 1.5] });
      P(ortiz, { pos: armSeat(R.arm3, 0.1), sit: SIT, expr: "neutral", look: [-0.3, -0.4], props: { A: "paper" }, armA: [0.8, 1.4], armB: [0.8, 1.4] });
      if (lt < c2) { camR(V(lerp(2.6, 1.6, k1), lerp(2.2, 1.7, k1), lerp(-1.5, -0.2, k1)), V(lerp(4.9, -3.6, sm(0.25, 1, k1)), lerp(2.6, 1.0, sm(0.25, 1, k1)), lerp(-2.4, 1.0, sm(0.25, 1, k1))), lerp(34, 52, k1));
        P(nurseA, { pos: V(lerp(2.6, 0.9, lt / c2), 0, lerp(-1.2, -1.6, lt / c2)), walk: lt * 1.9, amt: 1, dir: -1, expr: "smile" });
        P(gramps, { pos: gp, sit: SIT, expr: "sad", look: [0.2, -0.6], armA: [0.5, 1.5], armB: [0.5, 1.5], ...NOCAP });
        return { post: dofTo(sHead(gramps, gp), 0.0005, 0.006), capY: H * 0.24 }; }
      const k = ease(clamp((lt - c2) / (s.dur - c2)));
      camR(V(lerp(-1.35, -1.6, k), lerp(1.4, 1.35, k), lerp(0.2, 0.4, k)), sHead(gramps, gp).add(V(0, 0.15, 0)), 40);
      P(gramps, { pos: gp, sit: SIT, expr: "sad", look: [0.25, -0.65], armA: [0.5, 1.5], armB: [0.5, 1.5], ...NOCAP });
      jet.visible = true; const u = (lt - c2) / (s.dur - c2); jet.position.set(-150, 52, lerp(120, 40, u)); jet.rotation.set(0, Math.PI, 0);
      return { post: dofTo(sHead(gramps, gp), 0.0009, 0.009), capY: H * 0.76 };
    },
    laptop(lt, s) {   // one Saturday: I open my laptop at the game table; he won't look
      const f = wordAt(s, "s2", /^found/i, 0.6), k = ease(clamp(lt / s.dur)); R.setDust(lt + 20); setLid(sm(0.4, 1.6, lt));
      if (lt > 0.8) lapOn(SITE(lt));
      ACROSS(k, 48);
      P(gramps, { pos: GP, sit: SIT, expr: "bored", look: [-0.55, -0.15], armA: [0.5, 1.6], armB: [0.5, 1.6], ...NOCAP });
      P(kid, { pos: KP, sit: SIT, expr: lt > f ? "happy" : "smile", look: [-0.3, -0.3], ...(lt > 1.6 ? PLAY(lt) : { armA: [0.35, 0.6], armB: [0.35, 0.6] }) });
      return { post: dofTo(sHead(kid, KP), 0.0008, 0.008), capY: H * 0.76 };
    },
    pick(lt, s) {   // the site: tons of free games; I scroll to one just for him: PAPER PLANE GLIDE
      const p = wordAt(s, "s3", /^paper/i, 0.7), k = ease(clamp(lt / s.dur));
      if (lt < p - 0.1) lapOn(SITE(lt, { hover: Math.min(11, Math.floor(clamp(lt / (p - 0.3)) * 11.4)), scroll: ease(clamp(lt / (p - 0.3))) * 330 }));
      else lapOn({ mode: "title", game: "Paper Plane Glide", t: lt, k: clamp((lt - p + 0.1) / 0.5) });
      SCREEN(k); return { post: scrPost(), capY: H * 0.78 };
    },
    toy(lt, s) {   // he takes one look: "that's a toy"
      const t0 = wordAt(s, "s4", /^that/i, 0.55), k = ease(clamp(lt / s.dur)); lapOn({ mode: "title", game: "Paper Plane Glide", t: lt + 5, k: 1 });
      camR(V(lerp(-0.3, -0.38, k), 1.32, lerp(-1.05, -0.85, k)), sHead(gramps, GP).add(V(0.12, -0.3, 0)), 40);
      P(gramps, { pos: GP, sit: SIT, expr: lt > t0 ? "bored" : "neutral", look: lt > t0 ? [0.4, 0.05] : [0, -0.35], talk: lt > t0 && lt < t0 + 0.8 ? 0.7 : 0, armA: [0.5, 1.6], armB: lt > t0 ? [1.3 + Math.sin(lt * 9) * 0.15, 1.2] : [0.5, 1.6], ...NOCAP });
      P(kid, { pos: KP, sit: SIT, expr: lt > t0 + 0.3 ? "worried" : "smile", look: [-0.5, 0], armA: [0.35, 0.6], armB: [0.35, 0.6] });
      return { post: dofTo(sHead(gramps, GP), 0.0012, 0.011), capY: H * 0.76 };
    },
    fly(lt, s) {   // then he leans in; reads the wind (the screen); banks into every turn
      const r = wordAt(s, "s5", /^read/i, 0.35), b = wordAt(s, "s5", /^banked/i, 0.65), bank = Math.sin(lt * 1.6) * 0.8;
      const st = GLIDE(lt, { dist: Math.round(lt * 46), bank }); lapOn(st);
      if (lt > r - 0.1 && lt < b - 0.1) { SCREEN(ease(clamp((lt - r) / (b - r)))); return { post: scrPost(), capY: H * 0.78 }; }
      const k = ease(clamp(lt / s.dur)), lean = sm(0, 0.8, lt);
      camR(V(lerp(-0.3, -0.4, k), lerp(1.34, 1.28, k), lerp(-1.05, -0.8, k)), sHead(gramps, GP).add(V(0.12, -0.3, 0)), lt < r ? 38 : 42);
      P(gramps, { pos: GP.clone().add(V(0, 0, -0.07 * lean)), sit: SIT, expr: "determined", look: [0, -0.45], tilt: lt > b - 0.1 ? -bank * 0.18 : 0, ...PLAY(lt), ...NOCAP });
      P(kid, { pos: KP, sit: SIT, expr: lt > b ? "surprised" : "look", look: [-0.5, 0], tilt: lt > b ? -bank * 0.1 : 0, armA: [0.35, 0.6], armB: [0.35, 0.6] });
      return { post: dofTo(sHead(gramps, GP), 0.001, 0.01), capY: H * 0.76 };
    },
    far(lt, s) {   // the distance keeps climbing; my jaw drops
      const m = wordAt(s, "s6", /^ever/i, 0.55), dist = Math.round(lerp(240, 4120, ease(clamp(lt / (m + 0.4)))));
      lapOn(GLIDE(lt + 9, { dist, best: dist > 980 ? dist : 980 }));
      if (lt < m) { const kk = ease(clamp(lt / m)); camR(LAP.clone().add(V(lerp(0.04, 0.05, kk), lerp(0.37, 0.34, kk), lerp(0.66, 0.55, kk))), SCRP().add(V(0.042, 0.02, 0)), 40); return { post: scrPost(), capY: H * 0.78 }; }
      const k = ease(clamp((lt - m) / (s.dur - m)));
      ACROSS(k, 44);
      P(gramps, { pos: GP.clone().add(V(0, 0, -0.07)), sit: SIT, expr: "determined", look: [0, -0.45], tilt: -Math.sin(lt * 1.6) * 0.12, ...PLAY(lt), ...NOCAP });
      P(kid, { pos: KP, sit: SIT, expr: "shock", look: [-0.4, -0.2], armA: [0.35, 0.6], armB: [0.35, 0.6], bounce: lt < m + 0.3 ? 0.04 : 0 });
      return { post: dofTo(sHead(kid, KP), 0.0008, 0.008), capY: H * 0.76 };
    },
    door(lt, s) {   // the next Saturday: him at the front door in his captain's cap; I come in; "did you bring the laptop?"
      const o = wordAt(s, "s7", /^waiting/i, 0.35), d = wordAt(s, "s7", /^did/i, 0.6), k = ease(clamp(lt / s.dur)); R.setDust(lt + 30); R.setClock(10, lt);
      const open = sm(o, o + 0.9, lt); R.doors.forEach((dd, i) => (dd.children[0].rotation.y = (i ? -1 : 1) * open * 1.2));
      camR(V(lerp(1.55, 1.85, k), lerp(1.45, 1.4, k), lerp(-0.1, -0.5, k)), V(4.5, 1.2, lerp(-2.1, -2.2, k)), 44);
      const gp = V(3.95, 0, -1.55), kp = V(lerp(6.4, 4.55, sm(o + 0.2, d - 0.1, lt)), 0, -2.45);
      P(gramps, { pos: gp, expr: lt > d ? "happy" : "look", look: lt > o ? [0.6, 0] : [0.5, 0], talk: lt > d && lt < d + 1.1 ? 0.8 : 0, bounce: lt < o ? Math.abs(Math.sin(lt * 6)) * 0.02 : 0,
        armA: [0.35, 0.3], armB: lt > d ? [1.4 + Math.sin(lt * 8) * 0.1, 1.0] : [0.3, 0.3], ...CAP });
      if (lt > o) P(kid, { pos: kp, walk: lt * 2.2, amt: kp.x > 4.6 ? 1 : 0, dir: -1, expr: lt > d + 0.6 ? "laugh" : "surprised", look: [-0.4, 0.1] });
      return { post: dofTo(hAt(gramps, gp), 0.0008, 0.008), capY: H * 0.24 };
    },
    watch(lt, s) {   // soon, the whole room is watching over his shoulder
      const k = ease(clamp(lt / s.dur)); R.setDust(lt + 40); lapOn(GLIDE(lt + 20, { dist: Math.round(1200 + lt * 160), best: 4120 }));
      camR(V(lerp(-0.1, -0.2, k), lerp(1.45, 1.42, k), lerp(-1.65, -1.25, k)), V(-0.2, 1.22, 1.4), 54);
      P(gramps, { pos: GP.clone().add(V(0, 0, -0.06)), sit: SIT, expr: "determined", look: [0, -0.45], tilt: -Math.sin(lt * 1.6) * 0.12, ...PLAY(lt), ...CAP });
      P(kid, { pos: KP, sit: SIT, expr: "happy", look: [-0.5, -0.2], armA: [0.35, 0.6], armB: [0.35, 0.6] });
      const crowd = [[hill, -1.1, 1.55], [ortiz, -0.02, 1.9], [r1, 0.5, 1.72], [r2, 0.95, 1.95], [nurseA, -1.5, 1.9], [r3, 1.3, 1.55]];
      crowd.forEach(([c, x, z], i) => { const tt = 0.25 + i * 0.35; if (lt > tt) P(c, { pos: V(x, 0, z), expr: i % 2 ? "surprised" : "happy", look: [x < -0.3 ? 0.35 : -0.35, -0.3], bounce: lt < tt + 0.25 ? 0.03 : 0, armA: [0.3, 0.3], armB: i === 2 ? [2.3, 0.5] : [0.3, 0.3] }); });
      return { post: dofTo(sHead(gramps, GP), 0.0007, 0.007), capY: H * 0.76 };
    },
    turns(lt, s) {   // then Mrs. Hill wanted a turn. Then Mr. Ortiz. Then the nurses.
      const th = tl.lines.find((x) => x.id === "s9"), ts = th ? th.words.filter((w) => /^then/i.test(w.w)).map((w) => w.t - s.t0) : [];
      const b1 = ts[1] ?? s.dur * 0.36, b2 = ts[2] ?? s.dur * 0.66, beat = lt < b1 ? 0 : lt < b2 ? 1 : 2, bs = [0, b1, b2][beat], k = ease(clamp((lt - bs) / 1.6)); R.setDust(lt + 50);
      lapOn(GLIDE(lt + 30 + beat * 7, { dist: Math.round(300 + (lt - bs) * 140), best: 4120 }));
      camR(V(lerp(0.0, -0.1, k) - beat * 0.05, 1.4, lerp(-1.4, -1.2, k)), V(-0.12, 1.12, 1.25), 50);
      const player = [hill, ortiz, nurseA][beat];
      P(player, { pos: GP, sit: SIT, expr: beat === 1 ? "determined" : "laugh", look: [0, -0.45], tilt: -Math.sin(lt * 1.7) * 0.14, ...PLAY(lt) });
      P(gramps, { pos: V(0.25, 0, 1.25), expr: "happy", look: [-0.45, -0.25], props: { A: "pointer" }, pointRot: 0.9, armA: [1.9 + Math.sin(lt * 4) * 0.08, 0.2], armB: [0.3, 0.3], talk: 0.5 * (0.5 + 0.5 * Math.sin(lt * 3)), ...CAP });
      if (beat === 2) P(nurseB, { pos: V(-1.05, 0, 1.45), expr: "laugh", look: [0.4, -0.3], armA: [2.4, 0.4], armB: [0.3, 0.3], bounce: Math.abs(Math.sin(lt * 7)) * 0.03 });
      if (beat > 0) P(hill, { pos: V(-1.2, 0, 1.75), expr: "happy", look: [0.4, -0.3] });
      return { post: dofTo(sHead(player, GP), 0.0008, 0.008), capY: H * 0.76 };
    },
    lessons(lt, s) {   // the wall clock clicks to three; FLIGHT SCHOOL: him at the big TV with a pointer, everyone in rows
      const th = wordAt(s, "s10", /^three/i, 0.4), c = Math.max(0.9, th + 0.25); R.setDust(lt + 60);
      R.setClock(lt < th ? 2 : 3, lt < th ? 59 : 0);
      wb("flight", [{ t: "FLIGHT SCHOOL", x: 70, y: 50, px: 130, c: "#c8323a" }, { t: "every day  3:00", x: 110, y: 260, px: 96 }, { t: "with the CAPTAIN", x: 110, y: 420, px: 96 }, { t: "lesson 12: wind", x: 110, y: 620, px: 84, c: "#2a2a2a" }]);
      const bank = Math.sin(lt * 1.2) * 0.8; setTV(GLIDE(lt + 40, { dist: Math.round(800 + lt * 120), bank, best: 4120 }));
      if (lt < c) { const k = ease(clamp(lt / c)); camR(V(2.25, 2.1, lerp(-2.8, -3.1, k)), V(2.35, 2.2, -4.5), 32); return { post: dofTo(V(2.35, 2.25, -4.45), 0.0006, 0.006), capY: H * 0.7 }; }
      const k = ease(clamp((lt - c) / (s.dur - c))); laptop.visible = false;
      rows.visible = true; camR(V(lerp(1.45, 1.25, k), lerp(1.9, 1.85, k), lerp(1.4, 1.0, k)), V(0.0, 1.15, -4.2), 50);
      const gp = V(-0.75, 0, -3.85);
      P(gramps, { pos: gp, expr: "happy", look: [0.3, 0], props: { B: "pointer" }, pointRot: -0.7 + Math.sin(lt * 2) * 0.15, armB: [2.0, 0.2], armA: [0.3, 0.3], talk: 0.6 * (0.5 + 0.5 * Math.sin(lt * 2.4)), ...CAP });
      // the class, from behind (on the sofa and the table chairs), all leaning the way the plane banks
      const seats = [[hill, RS[0]], [r1, RS[1]], [r2, RS[2]], [ortiz, RS[4]], [r3, RS[5]], [kid, RS[6]], [nurseB, RS[3]]];
      seats.forEach(([ch, p], i) => P(ch, { pos: p, sit: SIT, back: true, tilt: -bank * 0.08, look: [0, 0.2], armA: ch === kid || i === 2 ? [2.4, 0.3] : [0.5, 1.4], armB: [0.5, 1.4] }));
      P(nurseA, { pos: V(2.3, 0, -1.0), back: true, tilt: -bank * 0.06 });
      return { post: dofTo(hAt(gramps, gp), 0.0005, 0.006), capY: H * 0.72 };
    },
    bench(lt, s) {   // last week, at sunset: the bench in the garden; I ask him if he misses the real sky
      const a = wordAt(s, "s11", /^asked/i, 0.35), k = ease(clamp(lt / s.dur));
      if (lt < a + 0.2) { camG(V(lerp(0.55, 0.45, k), lerp(1.25, 1.2, k), lerp(3.6, 3.0, k)), V(0, 1.35, -12), 46);
        P(gramps, { pos: BENCHG, sit: G.benchY - 0.02, back: true, look: [0, 0.2], ...CAP }); P(kid, { pos: BENCHK, sit: G.benchY - 0.02, back: true, look: [-0.3, 0.1] });
        return { post: dofTo(V(0, 1.1, 0.4), 0.0005, 0.006), capY: H * 0.24 }; }
      const k2 = ease(clamp((lt - a) / (s.dur - a)));
      camG(V(lerp(0.1, 0.03, k2), lerp(1.2, 1.17, k2), lerp(-2.6, -2.3, k2)), V(0.02, 1.15, 0.42), 48);
      P(gramps, { pos: BENCHG, sit: G.benchY - 0.02, expr: "neutral", look: [0.1, 0.25], armA: [0.3, 0.6], armB: [0.3, 0.6], ...CAP });
      P(kid, { pos: BENCHK, sit: G.benchY - 0.02, expr: "worried", look: [-0.55, 0.1], talk: 0.6, armA: [0.3, 0.6], armB: [0.3, 0.6] });
      return { post: dofTo(V(0.02, 1.1, 0.42), 0.0009, 0.009), capY: H * 0.76 };
    },
    throw(lt, s) {   // he smiles, folds a little plane out of my homework, and throws it; it sails off toward the sun
      const fo = wordAt(s, "s12", /^folded/i, 0.3), th = wordAt(s, "s12", /^threw/i, 0.78);
      const k = ease(clamp(lt / s.dur)), wind = sm(th - 0.45, th, lt), go = lt > th + 0.15, fold = lt > fo && lt < th - 0.5 ? Math.sin(lt * 9) * 0.15 : 0;
      if (lt < th - 0.05) {
        camG(V(lerp(-0.2, -0.36, k), lerp(1.2, 1.32, k), lerp(-2.5, -2.65, k)), V(lerp(-0.14, -0.3, k), lerp(1.17, 1.4, k), 0.42), 50);
        P(gramps, { pos: BENCHG, sit: G.benchY - 0.02, expr: "smile", look: [lt < fo ? 0.45 : -0.2, lt < fo ? 0.0 : -0.3 + wind * 0.6], props: { B: lt < fo + 0.6 ? "paper" : "plane" }, planeRot: 0.6, armB: [lerp(0.75 + fold, 2.6, wind), lerp(1.5, 0.4, wind)], reachB: lerp(1, 1.5, wind), armA: [0.45 + fold, 1.7], ...CAP });
        P(kid, { pos: BENCHK, sit: G.benchY - 0.02, expr: "smile", look: [-0.55, -0.15], armA: [0.3, 0.6], armB: [0.3, 0.6] });
        return { post: dofTo(V(-0.1, 1.15, 0.42), 0.0009, 0.009), capY: H * 0.24 };
      }
      // behind them: his arm comes down, the plane rises away into the sunset
      const u = Math.max(0, lt - th - 0.15), p = go ? flyPlane(u) : null, k2 = ease(clamp((lt - th) / (s.dur - th)));
      { const q = p || flight(0), e = ease(clamp(u / 1.6)); camG(q.clone().add(V(lerp(0.35, 0.03, e), lerp(0.25, 0.14, e), lerp(2.4, 1.3, e))), q.clone().add(V(0, lerp(0.35, 0.02, e), lerp(-4, -2.5, e))), 46); }
      P(gramps, { pos: BENCHG, sit: G.benchY - 0.02, back: true, look: [0, 0.5], armB: [lerp(2.9, 1.9, sm(th + 0.1, th + 0.5, lt)), 0.1], armA: [0.5, 1.4], ...CAP });
      P(kid, { pos: BENCHK, sit: G.benchY - 0.02, back: true, look: [-0.2, 0.5] });
      return { post: dofTo(p || V(0, 1.6, -3), 0.0004, 0.005), capY: H * 0.24 };
    },
    sky(lt, s, t) {   // the plane glides into the sunset; "Kid," he says, "I never stopped flying." He is looking up.
      const T0 = throwT(), u = Math.max(0.8, T0 != null ? t - T0 : 4.5 + lt), p = flyPlane(u), nv = wordAt(s, "s13", /^never/i, 0.5);
      if (lt < nv - 0.35) { const q = flight(u + 0.6), c = p.clone().add(V(0.03, 0.14, 1.3)); camG(c, p.clone().add(V(0.0, 0.02, -2.5)), 40); return { post: dofTo(p, 0.0003, 0.004), bloom: { strength: 0.6, radius: 0.7, threshold: 0.8 }, capY: H * 0.76 }; }
      const k = ease(clamp((lt - nv) / (s.dur - nv)));
      camG(V(lerp(-0.2, -0.27, k), lerp(1.15, 1.12, k), lerp(-1.35, -1.12, k)), sHead(gramps, BENCHG, G.benchY - 0.02).add(V(0.0, -0.04, 0)), 40);
      P(gramps, { pos: BENCHG, sit: G.benchY - 0.02, expr: "smile", look: [0.05, 0.75], armA: [0.3, 0.6], armB: [0.3, 0.6], ...CAP });
      P(kid, { pos: BENCHK, sit: G.benchY - 0.02, expr: "happy", look: [-0.5, 0.3], armA: [0.3, 0.6], armB: [0.3, 0.6] });
      K.sparkle(sHead(gramps, BENCHG, G.benchY - 0.02).add(V(0.1, 0.35, 0)), lt, 0.8);
      return { post: dofTo(sHead(gramps, BENCHG, G.benchY - 0.02), 0.0012, 0.011), capY: H * 0.24 };
    },
    ask(lt, s, t) {   // the two of them on the bench, the sun going down, the plane still gliding, far off
      const k = ease(clamp(lt / s.dur)); const T0 = throwT(); flyPlane(T0 != null ? t - T0 : 9 + lt);
      camG(V(lerp(0.15, 0.1, k), lerp(1.6, 1.5, k), lerp(5.2, 4.4, k)), V(-0.3, lerp(1.6, 1.9, k), -12), 42);
      P(gramps, { pos: BENCHG, sit: G.benchY - 0.02, back: true, look: [0, 0.5], armB: [0.5, 1.4], ...CAP }); P(kid, { pos: BENCHK, sit: G.benchY - 0.02, back: true, look: [-0.2, 0.4] });
      return { post: dofTo(V(0, 1.1, 0.42), 0.0004, 0.005), capY: H * 0.24 };
    },
  };
  return K.makeRoute(SH, { CAPY: {} });
}
