// 3:07. Every day at 3:07 the whole world stops for one minute, and Nico is the only one who can move. It started the
// day his watch cracked; it has been stuck on 3:07 ever since. Birds hang in the sky, rain hangs in the air, and he
// spends the minute on mischief (the bully's shoelaces, the mayor's hat on a dog). Then a note on his desk: "I see you,
// Nico." Nobody else can move, so who wrote it? The next note sends him to the crosswalk, where a little girl is frozen
// in front of a truck; he drags her back with seconds to spare, and across the street an old man is moving too. He
// waves, and on his wrist is a yellow watch with the same crack, stuck on 3:07. The minute ends, the truck roars past,
// the old man is gone. It was Nico, sixty years from now. That night: "Don't waste the minute. Someone always needs it."
// The look: when time stops a ripple runs out over the frame and the world drains to a cold grey; whoever can still
// move (r.keep: their cards) stays in full colour (src/main.js grade: freeze / wave / mask).
// Flat 2D cartoon people (src/sets/toon2d.js) in 3D sets: the town (src/sets/town.js) and a classroom (src/sets/school.js).
import * as THREE from "three";
import { createTown } from "../../sets/town.js";
import { createSchool, noteTex } from "../../sets/school.js";
import { makeToon, PEOPLE, DOG, townsperson } from "../../sets/toon2d.js";
import { createCta } from "../../sets/cta.js";
import { V, clamp, lerp, ease, aim, hand, canvas, ctex } from "../../sets/kit.js";

const W = 1080, H = 1920, TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const headTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// ------------------------------------------------------------------ the wrist and the watch, drawn big (a 2D insert card)
// old: the old man's wrist (same faded hoodie, older hand); time: [h, m, s]; crack 0..1 (it spreads)
function drawWrist(g, CWd, CHd, { old = false, time = [3, 7, 0], crack = 1, t = 0, wave = 0 } = {}) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CWd, CHd);
  const INK = "#2a1d2c", skin = old ? "#e8b896" : "#f1c39d", sleeve = old ? "#a8584c" : "#e0443a";
  g.lineCap = "round"; g.lineJoin = "round";
  // the forearm, from the bottom left up to the hand at the top right
  const A = [CWd * 0.12, CHd * 1.08], B = [CWd * 0.62, CHd * 0.3], hx = CWd * 0.74, hy = CHd * 0.14;
  const fore = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(A[0], A[1]); g.quadraticCurveTo(CWd * 0.42, CHd * 0.66, B[0], B[1]); g.stroke(); };
  fore(330, INK); fore(306, skin);
  // the hand (a mitten with a thumb), waving a little for the old man
  const wv = old ? Math.sin(t * 5) * 0.08 * wave : 0;
  g.save(); g.translate(hx, hy); g.rotate(-0.5 + wv);
  g.fillStyle = skin; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.ellipse(0, 0, 190, 160, 0, 0, TAU); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(-150, 60, 70, 48, -0.6, 0, TAU); g.fill(); g.stroke();
  if (old) { g.strokeStyle = "rgba(120,70,50,0.45)"; g.lineWidth = 5; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-60 + k * 40, -90); g.quadraticCurveTo(-50 + k * 40, -20, -70 + k * 40, 40); g.stroke(); }
    g.fillStyle = "rgba(150,90,60,0.35)"; for (const [x, y, r] of [[40, -40, 14], [80, 30, 10], [-20, 60, 12], [110, -70, 8]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } }
  g.restore();
  // wrinkles on the old wrist
  if (old) { g.strokeStyle = "rgba(120,70,50,0.4)"; g.lineWidth = 6; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(CWd * 0.44 + k * 22, CHd * 0.42 + k * 16); g.quadraticCurveTo(CWd * 0.5 + k * 22, CHd * 0.4 + k * 16, CWd * 0.56 + k * 22, CHd * 0.44 + k * 16); g.stroke(); } }
  // the hoodie sleeve with its ribbed cuff
  g.save(); g.beginPath(); g.moveTo(-40, CHd * 0.78); g.lineTo(CWd * 0.38, CHd * 0.6); g.lineTo(CWd * 0.62, CHd * 0.86); g.lineTo(CWd * 0.3, CHd * 1.2); g.lineTo(-40, CHd * 1.2); g.closePath();
  g.fillStyle = sleeve; g.fill(); g.strokeStyle = INK; g.lineWidth = 12; g.stroke(); g.clip();
  g.strokeStyle = old ? "rgba(70,30,30,0.35)" : "rgba(110,20,20,0.35)"; g.lineWidth = 9; for (let k = 0; k < 9; k++) { const u = k / 8; g.beginPath(); g.moveTo(lerp(CWd * 0.3, CWd * 0.52, u) - 40, lerp(CHd * 0.66, CHd * 0.84, u) - 40); g.lineTo(lerp(CWd * 0.3, CWd * 0.52, u) + 60, lerp(CHd * 0.66, CHd * 0.84, u) + 90); g.stroke(); }
  if (old) { g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(0, CHd * 0.6, CWd, CHd * 0.6); }
  g.restore();
  // the watch: a yellow strap across the wrist, a round face
  const wx = CWd * 0.5, wy = CHd * 0.47, R = 150;
  g.save(); g.translate(wx, wy); g.rotate(-0.62);
  g.fillStyle = old ? "#e6b420" : "#ffcc22"; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.roundRect(-115, -190, 230, 380, 50); g.fill(); g.stroke();
  g.fillStyle = "rgba(0,0,0,0.1)"; for (let k = -150; k < 160; k += 46) g.fillRect(-115, k, 230, 8);
  if (old) { g.strokeStyle = "rgba(90,60,0,0.35)"; g.lineWidth = 4; for (const [x, y, l] of [[-80, -140, 40], [60, 130, 50], [-60, 120, 30]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + 8); g.stroke(); } }
  g.restore();
  g.save(); g.translate(wx, wy);
  g.fillStyle = "#ffcc22"; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, R + 26, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = "#fbfaf4"; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = INK; g.font = "900 52px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  [[12, 0, -R * 0.72], [3, R * 0.74, 0], [6, 0, R * 0.74], [9, -R * 0.74, 0]].forEach(([n, x, y]) => g.fillText(String(n), x, y + 3));
  for (let k = 0; k < 12; k++) { if (k % 3 === 0) continue; const a = (k / 12) * TAU; g.beginPath(); g.arc(Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78, 6, 0, TAU); g.fill(); }
  const [hh, mm, ss] = time, hand2 = (ang, len, w, col) => { g.save(); g.rotate(ang); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(0, len * 0.18); g.lineTo(0, -len); g.stroke(); g.restore(); };
  hand2((((hh % 12) + mm / 60) / 12) * TAU, R * 0.48, 16, INK); hand2(((mm + ss / 60) / 60) * TAU, R * 0.72, 11, INK); hand2((ss / 60) * TAU, R * 0.8, 5, "#e8323a");
  g.fillStyle = "#e8323a"; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill();
  // the crack: from the rim at ten o'clock, across the glass, with two branches
  if (crack > 0) {
    const P = [[-R * 0.95, -R * 0.3], [-R * 0.45, -R * 0.12], [-R * 0.1, R * 0.05], [R * 0.3, -R * 0.1], [R * 0.62, R * 0.2], [R * 0.93, R * 0.32]];
    const n = (P.length - 1) * clamp(crack);
    const seg = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) { const f = clamp(n - (i - 1)); if (f <= 0) break; g.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); } g.stroke(); };
    seg(P, 9, "rgba(255,255,255,0.9)"); seg(P, 4, "#2a1d2c");
    if (n > 2) { seg([P[2], [-R * 0.2, R * 0.5], [-R * 0.35, R * 0.85]], 3, "#2a1d2c"); seg([P[3], [R * 0.35, -R * 0.5], [R * 0.2, -R * 0.85]], 3, "#2a1d2c"); }
  }
  // glass shine
  g.fillStyle = "rgba(255,255,255,0.25)"; g.beginPath(); g.ellipse(-R * 0.35, -R * 0.45, R * 0.35, R * 0.14, -0.6, 0, TAU); g.fill();
  g.restore();
}

export async function makeShots(renderer, tl) {
  const T = await createTown(renderer), S = await createSchool(renderer), cta = createCta();
  T.folk.forEach((f) => (f.root.visible = false)); Object.values(T.cast).forEach((f) => (f.root.visible = false));
  T.setClock(3, 7); T.truck.visible = false;
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordAt = (sh, id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t - sh.t0 : sh.dur * frac; };

  // ------------------------------------------------------------------ the people
  const all = [];
  const mk = (spec, scene) => { const c = makeToon(spec); scene.add(c.root); c.root.visible = false; all.push(c); return c; };
  const nico = mk("nico", T.scene), old = mk("oldnico", T.scene), girl = mk("girl", T.scene), mayor = mk("mayor", T.scene), dog = mk(DOG, T.scene);
  const nicoS = mk("nico", S.scene), bully = mk("bully", S.scene), teacher = mk("teacher", S.scene);
  const kids = [0, 1, 2, 4, 5, 6, 7, 8].map((i, k) => mk({ ...townsperson(k * 3 + 31), h: 1.18 + (k % 3) * 0.08, belly: 0, mustache: null, hat: null, stripes: null }, S.scene));
  const walkers = Array.from({ length: 16 }, (_, i) => mk(townsperson(i + 40), T.scene));
  const kidPuddle = mk({ ...townsperson(9), h: 1.2, hat: "cap", hatC: "#3a8ee8", mustache: null, belly: 0, raincoat: "#4ac86a" }, T.scene);
  let cam = T.camera, tt = 0, FT = 4.2, queue = [], keep = [];
  const P = (c, o) => { c.root.visible = true; queue.push([c, { t: tt, ...o }]); return c; };
  const still = (c, o) => P(c, { t: FT, blink: false, ...o });   // frozen: no breathing, no blinking
  const walkTo = (a, b, k, stride = 0.55) => { const p = a.clone().lerp(b, clamp(k)); return { pos: p, heading: headTo(a, b), walk: (a.distanceTo(b) * clamp(k)) / stride, amt: k > 0 && k < 1 ? 1 : 0 }; };
  const toScreen = (v) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };

  // ------------------------------------------------------------------ the town: the crosswalk, the truck, the frozen things
  const Y = 0.15, ROAD = 0.02;   // sidewalk top, road
  const XW = -4.0;               // the crosswalk
  const stripeM = new THREE.MeshStandardMaterial({ color: 0xf4f2ea, roughness: 0.8 });
  for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5).rotateX(-Math.PI / 2), stripeM); m.position.set(XW, ROAD + 0.008, -3.3 + k * 1.1); m.receiveShadow = true; T.scene.add(m); }
  const truck = T.truck, TRUCK_STOP = XW - 0.75 - 4.31;   // its front bumper 0.75 m from the girl
  // a red ball, a frisbee, a puddle and its splash, pigeons, raindrops
  const redBall = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), new THREE.MeshStandardMaterial({ color: 0xe8323a, roughness: 0.4 })); redBall.castShadow = true; T.scene.add(redBall);
  const frisbee = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.03, 24), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.4 })); frisbee.castShadow = true; T.scene.add(frisbee);
  const PUD = V(-8.6, ROAD + 0.004, 2.7);
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.9, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5a6a80, roughness: 0.05, metalness: 0.3 })); puddle.position.copy(PUD); puddle.scale.set(1.2, 1, 0.7); T.scene.add(puddle);
  const dropG = new THREE.SphereGeometry(1, 10, 8), waterM = new THREE.MeshPhysicalMaterial({ color: 0xcfe4ff, roughness: 0.02, transmission: 0.6, thickness: 0.02, transparent: true, opacity: 0.75 });
  const splashN = 70, splash = new THREE.InstancedMesh(dropG, waterM, splashN); T.scene.add(splash);
  const spl = Array.from({ length: splashN }, (_, i) => { const a = (i / splashN) * TAU + Math.sin(i * 7.3) * 0.2, v = 1.3 + ((i * 37) % 10) / 10 * 1.2; return [a, v, 0.015 + ((i * 13) % 5) * 0.006]; });
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3();
  const setSplash = (u) => { spl.forEach(([a, v, r], i) => { const x = PUD.x + Math.cos(a) * (0.3 + u * v * 0.5), z = PUD.z + Math.sin(a) * (0.2 + u * v * 0.35), y = ROAD + Math.max(0, u * v * 1.6 - 4.9 * u * u * 0.9);
    m4.compose(V(x, y, z), q4, s4.set(r, r * 1.6, r)); splash.setMatrixAt(i, m4); }); splash.instanceMatrix.needsUpdate = true; };
  const rainN = 2600, rainI = new THREE.InstancedMesh(dropG, waterM, rainN); rainI.visible = false; T.scene.add(rainI);
  const RAIN0 = V(-6.5, 0, 0.5);
  const rainP = Array.from({ length: rainN }, (_, i) => { return [((Math.sin(i * 91.7) * 43758.5) % 1 + 1) % 1, ((Math.sin(i * 47.3) * 12543.1) % 1 + 1) % 1, ((Math.sin(i * 13.1) * 9631.7) % 1 + 1) % 1]; });
  const setRain = (c, fall = 0, poke = null) => { rainP.forEach(([a, b, d], i) => { const x = c.x + (a - 0.5) * 12, z = c.z + (d - 0.5) * 12, y = ((b * 7 - fall * 9) % 7 + 7) % 7 + 0.05; let p = V(x, y, z);
    if (poke && p.distanceTo(poke.at) < 0.25) p.add(poke.push);
    m4.compose(p, q4, s4.set(0.012, 0.05, 0.012)); rainI.setMatrixAt(i, m4); }); rainI.instanceMatrix.needsUpdate = true; };
  // pigeons: little cut-out silhouettes; flap 0..1
  const birdTex = (flap) => { const c = canvas(256, 160), g = c.getContext("2d"); g.fillStyle = "#3a3a48"; g.strokeStyle = "#2a1d2c"; g.lineWidth = 6; const w = lerp(-50, 40, flap);
    g.beginPath(); g.moveTo(128, 90); g.quadraticCurveTo(80, 70 + w * 0.3, 14, 80 + w); g.quadraticCurveTo(70, 95, 120, 105); g.quadraticCurveTo(128, 110, 136, 105); g.quadraticCurveTo(186, 95, 242, 80 + w); g.quadraticCurveTo(176, 70 + w * 0.3, 128, 90); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(128, 100, 22, 14, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#8a8a98"; g.beginPath(); g.ellipse(128, 86, 10, 9, 0, 0, TAU); g.fill(); return ctex(c); };
  const birdT = [0, 0.33, 0.66, 1].map(birdTex);
  const birds = Array.from({ length: 9 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: birdT[0], transparent: true, depthWrite: false })); s.scale.set(0.55, 0.34, 1); T.scene.add(s); return s; });
  const BIRD0 = Array.from({ length: 9 }, (_, i) => [V(-3 - i * 0.9 + Math.sin(i * 3) * 1.2, 3.2 + Math.sin(i * 1.7) * 1.1 + (i % 3) * 0.5, -2.5 + Math.cos(i * 2.1) * 2.5), i * 0.37]);
  const setBirds = (u, vis = true, at = V(0, 0, 0)) => birds.forEach((b, i) => { b.visible = vis; const [p, ph] = BIRD0[i]; b.position.copy(p).add(at).add(V(u * 2.2, Math.sin(u * 2 + ph) * 0.15, u * 0.4)); b.material.map = birdT[Math.floor(((u * 3 + ph) % 1) * 4) % 4]; });

  // the insert: a big drawn wrist and watch on a card held in front of the camera
  const ic = canvas(1024, 1536), ig = ic.getContext("2d"), itex = ctex(ic);
  const insert = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.36), new THREE.MeshBasicMaterial({ map: itex, transparent: true, alphaTest: 0.04, depthWrite: true }));
  insert.renderOrder = 5;
  const showInsert = (o, dist = 0.5) => {   // put it in front of the current camera; returns it (to keep in colour)
    drawWrist(ig, 1024, 1536, o); itex.needsUpdate = true;
    const scn = cam === S.camera ? S.scene : T.scene; if (insert.parent !== scn) scn.add(insert);
    insert.visible = true; insert.position.copy(cam.position).add(cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(dist)); insert.quaternion.copy(cam.quaternion); return insert;
  };
  // a note held up close (3D, for the porch)
  const handNote = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshStandardMaterial({ roughness: 0.85, map: noteTex([{ t: "DON'T WASTE", px: 66 }, { t: "THE MINUTE.", px: 66 }, { t: "SOMEONE", px: 58 }, { t: "ALWAYS NEEDS IT.", px: 50 }, { t: "— N", px: 60 }], { px: 66 }) }));
  handNote.visible = false; T.scene.add(handNote);

  // ------------------------------------------------------------------ time
  // stopAt: the world stops (mode 1) or starts again (mode -1) at lt = t0; a ripple runs out from c over `dur`
  const stopAt = (lt, t0, mode = 1, c = [0.5, 0.5], dur = 0.75) => {
    const k = (lt - t0) / dur;
    if (mode > 0) return { frozen: lt >= t0, g: { freeze: lt < t0 ? 0 : 1, wave: k >= 0 && k < 1 ? k * 1.35 : -1, waveMode: 1, waveC: c } };
    return { frozen: lt < t0 + dur * 0.5, g: { freeze: lt < t0 + dur ? 1 : 0, wave: k >= 0 && k < 1 ? k * 1.35 : -1, waveMode: -1, waveC: c } };
  };
  const frozenFx = { freeze: 1, wave: -1, waveMode: 1 };
  const dof = (focus, aperture = 0.0007, maxblur = 0.008) => ({ dof: { focus, aperture, maxblur } });
  const dofTo = (v, aperture = 0.0007) => dof(cam.position.distanceTo(v), aperture);

  // ------------------------------------------------------------------ moods
  const day = (x = -6, z = 0) => { cam = T.camera; T.setMood("day"); T.focus(x, z, 22); T.lights({ all: 0.25 }); T.scene.environmentIntensity = 0.9; };
  const dusk = (x = -14, z = 4) => { cam = T.camera; T.setMood("dusk"); T.focus(x, z, 16); T.lights({ windows: { grandma: 1, houseSW: 0.8, diner: 0.9, bakery: 0.5 }, lampsOn: 1, near: V(x, 0, z) }); };
  const room = (board = "mon") => { cam = S.camera; S.setDust(tt * 0.3); S.drawBoard && board !== S._board && (S._board = board, S.drawBoard(board === "mon"
    ? [{ t: "SPELLING TEST", x: 120, y: 70, px: 120 }, { t: "1. minute   2. freeze   3. second", x: 140, y: 260 }, { t: "4. moment   5. forever", x: 140, y: 380 }, { t: "Mon.", x: 1760, y: 70, px: 90 }]
    : [{ t: "MATH", x: 120, y: 70, px: 120 }, { t: "60 seconds = 1 minute", x: 140, y: 260 }, { t: "60 minutes = 1 hour", x: 140, y: 380 }, { t: "Tue.", x: 1760, y: 70, px: 90 }])); };

  // the classroom people: the kids at their desks, the teacher at the board; frozen or not
  const SEATS = [0, 1, 2, 4, 5, 6, 7, 8];
  const classPose = (frozen, o = {}) => {
    const f = frozen ? still : P;
    kids.forEach((c, k) => { const d = S.desks[SEATS[k]]; if (o.skip && o.skip.includes(k)) return;
      f(c, { pos: d.seat, heading: Math.PI + Math.sin(k * 2.1) * 0.25, sit: 1, seatH: 0.46, t: frozen ? FT + k : tt + k, expr: ["neutral", "bored", "happy", "sleepy", "neutral", "surprised", "neutral", "smug"][k],
        armA: k % 3 === 0 ? [1.2, 1, 1.4] : k === 5 ? [2.9, 0.2, 0.2] : [0.7, 1, 1.6], armB: [0.7, 1, 1.5], look: [Math.sin(k) * 0.5, 0.2] }); });
    f(teacher, { pos: V(0.2, 0, -4.35), heading: Math.PI - 0.25, armA: [2.3, 0.6, 0.5], armB: [0.4, 0.3, 0.8], expr: "neutral", t: frozen ? FT : tt });
  };
  const NSEAT = S.desks[S.NICO].seat, NDESK = S.desks[S.NICO].top;
  // a paper plane hanging in mid-air over the class
  const plane = new THREE.Mesh((() => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.18, -0.09, 0.01, -0.1, 0, -0.02, -0.1, 0, 0, 0.18, 0, -0.02, -0.1, 0.09, 0.01, -0.1], 3)); g.computeVertexNormals(); return g; })(), new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.8 }));
  plane.castShadow = true; plane.position.set(-0.9, 1.75, 0.1); plane.rotation.set(0.1, 2.5, 0.2); S.scene.add(plane);

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. the hook: a busy street; at "stops" a ripple, and everything freezes but Nico, walking toward us
    hook(lt, s) {
      day(-8, 0); T.setClock(3, 7); const tf = wordAt(s, "h1", /^stops/i, 0.4) - 0.05, st = stopAt(lt, tf, 1, [0.5, 0.42]);
      const u = Math.min(lt, tf); FT = tf;
      const f = (c, o) => (st.frozen ? still : P)(c, { t: u, ...o });
      // the dog leaps for the frisbee: at the peak when time stops
      const dl = clamp((u - (tf - 0.5)) / 0.5), dx = lerp(-3.2, -6.0, clamp((u + 0.6) / (tf + 0.6)));
      f(dog, { pos: V(dx, ROAD, -1.6), heading: -Math.PI / 2, walk: u * 2.4, amt: dl > 0 ? 0 : 1, leap: Math.sin(dl * Math.PI / 2), expr: "happy", wag: 14 });
      frisbee.visible = true; frisbee.position.set(dx - 0.55 - (1 - dl) * 2.5, ROAD + 0.95 + (1 - dl) * 0.4, -1.6); frisbee.rotation.set(0.2, u * 9, 0.15);
      // the kid jumping the puddle (and its splash, hanging in the air)
      const kj = clamp((u - (tf - 0.45)) / 0.45);
      f(kidPuddle, { pos: V(lerp(-7.2, -8.4, clamp((u + 0.5) / (tf + 0.5))), ROAD, 2.6), heading: -Math.PI / 2 + 0.2, walk: u * 1.8, amt: kj > 0 ? 0 : 1, run: 1, jump: Math.sin(kj * Math.PI / 2) * 0.55, legs: kj > 0 ? [[0.9, 1.6], [-0.4, 1.2]] : undefined, armA: kj > 0 ? [2.6, 0.2, 0.3] : undefined, armB: kj > 0 ? [2.4, 0.2, 0.3] : undefined, expr: "cheer" });
      splash.visible = true; setSplash(clamp((u - (tf - 0.3)) / 0.5) * 0.7 + 0.12);
      // walkers on both sidewalks, mid-step
      walkers.slice(0, 10).forEach((c, i) => { const sd = i % 2 ? 1 : -1, x = -15 + i * 2.1 + (i % 3) * 0.4, dir = i % 3 === 1 ? -1 : 1;
        f(c, { pos: V(x + dir * u * 0.9, Y, sd * (4.6 + (i % 2) * 1.0)), heading: dir > 0 ? Math.PI / 2 : -Math.PI / 2, walk: u * 1.7 + i * 0.31, amt: 1, t: u + i, props: i === 3 ? { A: "umbrella" } : i === 6 ? { A: "box" } : {}, armA: i === 6 ? [1.0, 1, 1.5] : undefined, armB: i === 6 ? [1.0, 1, 1.5] : undefined }); });
      setBirds(u, true, V(-2, 0, 0));
      // Nico keeps walking toward us; on "only one who can move" he stops, looks at us and waves
      const t2 = s.L("h2"), wk = clamp(lt / (t2 + 0.6));
      const n = walkTo(V(-3.0, ROAD, 0.4), V(-8.9, ROAD, 0.4), wk, 0.5);
      const wave = sm(t2 + 0.6, t2 + 0.9, lt);
      P(nico, { ...n, heading: wk >= 1 ? lerp(-Math.PI / 2, -Math.PI / 2 - 0.5, sm(t2 + 0.5, t2 + 0.8, lt)) : n.heading, expr: wave > 0 ? "grin" : st.frozen ? "happy" : "neutral", look: wave > 0 ? [0.3, 0.1] : [0.6, 0.2], armA: wave > 0 ? [lerp(0.3, 2.35, wave), 0.05, 0.25 + Math.sin(lt * 12) * 0.3 * wave] : undefined });
      keep = [nico.card];
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-13.6, -12.4, k), lerp(1.0, 1.15, k), lerp(-0.2, 0.0, k)), V(lerp(-6, -8, k), lerp(1.4, 1.1, k), 0.3), lerp(40, 34, k)); hand(cam, st.frozen ? 0.004 : 0.012, lt);
      return { set: T, post: { grade: { grain: 0.015, ...st.g } } };
    },
    // 2. the day his watch cracked (3:06:57, 58, 59... crack. 3:07:00, and the classroom goes still behind it)
    crack(lt, s) {
      room("mon"); const tc = wordAt(s, "s1", /^cracked/i, 0.35) - 0.1, st = stopAt(lt, tc, 1, [0.5, 0.47], 0.9); FT = tc;
      const sec = lt < tc ? 57 + Math.floor(lt / Math.max(0.3, tc) * 3) : 0, mm = lt < tc ? 6 : 7;
      S.setClock(3, mm, lt < tc ? sec : 0);
      classPose(st.frozen);
      aim(cam, V(-2.15, 1.05, 1.55), V(-1.9, 0.9, -1.2), 40);
      const ins = showInsert({ time: [3, mm, sec], crack: sm(tc - 0.05, tc + 0.25, lt) }, 0.6);
      ins.position.add(V(0, Math.sin(lt * 1.3) * 0.002, 0));
      keep = [ins];
      return { set: S, post: { ...dof(0.6, 0.0014, 0.012), grade: { grain: 0.015, ...st.g } }, fx: { flash: lt > tc && lt < tc + 0.12 ? 0.25 : 0 } };
    },
    // 3. birds stuck in the sky, rain hanging in the air; Nico pokes a drop and it moves
    still(lt, s) {
      day(-6, 0); FT = 3;
      const C = V(-6.5, ROAD, 0.6); setBirds(1.6, true, V(-3.5, 0.6, 2.6));
      rainI.visible = true;
      const pk = sm(s.dur * 0.55, s.dur * 0.8, lt), at = V(-6.15, 1.62, 0.75);
      setRain(RAIN0, 0.3, { at, push: V(0.12, 0.04, 0).multiplyScalar(pk) });
      P(nico, { pos: C, heading: Math.PI * 0.5 + 0.35, expr: "amazed", look: [0.3, lerp(0.9, 0.2, sm(s.dur * 0.3, s.dur * 0.5, lt))], armA: [lerp(0.4, 2.2, sm(s.dur * 0.45, s.dur * 0.6, lt)), 0.9, 0.4], headTilt: -0.15 });
      walkers.slice(10, 14).forEach((c, i) => still(c, { pos: V(-4 + i * 1.6, Y, -4.8 + (i % 2) * 0.6), heading: Math.PI / 2, walk: 0.3 + i * 0.2, amt: 1, props: { A: "umbrella" }, t: FT + i }));
      keep = [nico.card];
      const k = ease(clamp(lt / s.dur));
      if (lt < s.dur * 0.42) aim(cam, V(lerp(-9.6, -9.3, k), 1.25, lerp(2.3, 2.1, k)), V(-4.5, lerp(5.2, 4.2, k), -1.4), 44);
      else aim(cam, V(lerp(-4.35, -4.6, k), 1.5, lerp(2.5, 2.3, k)), V(-6.4, 1.3, 0.6), 36);
      return { set: T, post: { ...(lt < s.dur * 0.42 ? {} : dofTo(V(-6.3, 1.4, 0.6), 0.0009)), grade: { grain: 0.015, ...frozenFx } } };
    },
    // 4. sixty seconds that belonged only to him: crane up over the frozen street
    alone(lt, s) {
      day(-6, 0); FT = 5; setBirds(1.6, true, V(-3.5, 0.6, 2.6));
      const C = V(-6.0, ROAD, 0.3);
      P(nico, { pos: C, heading: Math.PI, expr: "happy", look: [0, 1], armA: [1.2 + Math.sin(lt * 2) * 0.1, 0, 0.3], armB: [1.2, 0, 0.3] });
      walkers.forEach((c, i) => { const sd = i % 2 ? 1 : -1; still(c, { pos: V(-14 + i * 1.55, Y, sd * (4.7 + (i % 3) * 0.55)), heading: i % 3 === 1 ? -Math.PI / 2 : Math.PI / 2, walk: 0.27 + i * 0.37, amt: 1, t: FT + i, props: i === 3 ? { A: "umbrella" } : {} }); });
      still(dog, { pos: V(-3.0, ROAD, -1.6), heading: -Math.PI / 2, leap: 1, expr: "happy" }); frisbee.visible = true; frisbee.position.set(-3.55, ROAD + 0.95, -1.6);
      keep = [nico.card];
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-9.5, -12.5, k), lerp(1.4, 6.5, k), lerp(0.8, 1.0, k)), V(lerp(-6.0, -4.5, k), lerp(1.0, 0.2, k), 0.3), lerp(44, 50, k));
      return { set: T, post: { grade: { grain: 0.015, ...frozenFx } } };
    },
    // 5. the bully's shoelaces
    laces(lt, s) {
      room("mon"); FT = 2; S.setClock(3, 7, 0);
      classPose(true, { skip: [3] });
      const B = V(-1.3, 0, 1.95);
      still(bully, { pos: B, heading: headTo(B, S.desks[4].seat), expr: "laugh", armA: [1.6, 0.8, 0.2], armB: [0.5, -0.2, 1.4], lean: -0.1 });
      still(kids[3], { pos: S.desks[4].seat, heading: Math.PI + 0.9, sit: 1, seatH: 0.46, expr: "sad", armA: [1.4, 1, 2.2], armB: [1.4, 1, 2.2] });
      const tie = Math.sin(lt * 9) * 0.12;
      P(nicoS, { pos: V(-0.72, 0, 2.0), heading: headTo(V(-0.72, 0, 2.0), B), crouch: 0.9, expr: "smug", look: [0, -0.8], armA: [1.0 + tie, 1, 0.9], armB: [1.0 - tie, 1, 0.9] });
      keep = [nicoS.card];
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-0.9, -1.0, k), lerp(0.75, 0.65, k), lerp(-1.3, -1.0, k)), V(-1.0, 0.5, 1.95), 40);
      return { set: S, post: { ...dofTo(V(-0.9, 0.5, 2.0), 0.0008), grade: { grain: 0.015, ...frozenFx } } };
    },
    // 6. the mayor's hat, on a dog
    hat(lt, s) {
      day(-2, -2); FT = 6;
      const M = V(2.4, Y, -4.9), Dg = V(0.9, ROAD, -2.0);
      const take = sm(s.dur * 0.18, s.dur * 0.32, lt), carry = clamp((lt - s.dur * 0.32) / (s.dur * 0.36)), put = sm(s.dur * 0.68, s.dur * 0.8, lt);
      still(mayor, { pos: M, heading: 0.3, expr: "happy", armA: [2.5, 0.3, 0.4], armB: [1.4, 0.6, 0.6], talk: 0.6, hatOff: take > 0.5 ? 1 : 0 });
      walkers.slice(0, 4).forEach((c, i) => still(c, { pos: V(3.6 + i * 1.0, Y, -4.5 + (i % 2) * 0.4), heading: Math.PI + (i - 1.5) * 0.3, expr: "happy", armA: [0.4, 1, 1.6], armB: [0.4, 1, 1.6], t: FT + i }));
      still(dog, { pos: Dg, heading: -Math.PI / 2, leap: 1, expr: "happy", tophat: put > 0.5 });
      frisbee.visible = true; frisbee.position.set(Dg.x - 0.55, ROAD + 0.95, Dg.z);
      const a = V(2.25, Y, -4.05), b = V(1.4, ROAD, -2.3);
      const n = carry <= 0 ? { pos: a, heading: headTo(a, M) } : walkTo(a, b, carry, 0.5);
      P(nico, { ...n, heading: carry >= 1 ? headTo(b, Dg) : n.heading, expr: put > 0 ? "grin" : "smug",
        armA: take < 1 && carry <= 0 ? [lerp(0.4, 2.8, take), 0.4, 0.3] : put > 0 && put < 1 ? [lerp(1.6, 2.4, put), 1, 0.3] : [1.4, 1, 0.9], props: take > 0.5 && put < 0.5 ? { A: "tophat" } : {} });
      keep = [nico.card];
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(1.7, 1.5, k), 1.4, lerp(3.2, 2.9, k)), V(1.25, 0.95, -3.2), 46);
      return { set: T, post: { grade: { grain: 0.015, ...frozenFx } } };
    },
    // 7. and nobody ever noticed: time starts again (the dog lands in a top hat, the mayor pats his head), and in
    //    class the bully takes one step and goes down
    never(lt, s) {
      const half = s.dur * 0.5;
      if (lt < half) {
        day(-2, -2); const st = stopAt(lt, 0.15, -1, [0.45, 0.5], 0.7), u = Math.max(0, lt - 0.15);
        const M = V(2.4, Y, -4.9), Dg = V(0.9, ROAD, -2.0), land = clamp(u / 0.35);
        (st.frozen ? still : P)(mayor, { pos: M, heading: 0.3, expr: u > 0.3 ? "surprised" : "happy", armA: u > 0.3 ? [2.9, 0.3, 1.6 + Math.sin(u * 14) * 0.2] : [2.5, 0.3, 0.4], hatOff: 1, look: [0, 1] });
        (st.frozen ? still : P)(dog, { pos: V(Dg.x - land * 0.35, ROAD, Dg.z), heading: -Math.PI / 2, leap: 1 - land, expr: "happy", tophat: true, wag: 16, sit: u > 0.6 ? 1 : 0 });
        frisbee.visible = true; frisbee.position.set(Dg.x - 0.55 - u * 3, ROAD + 0.95 - u * 0.8, Dg.z);
        P(nico, { pos: V(1.6, Y, -4.4), heading: Math.PI * 0.75, expr: "whistle", look: [-0.6, 0.8], armA: [0.3, -1, 0.6], armB: [0.3, -1, 0.6] });
        keep = [nico.card];
        aim(cam, V(1.65, 1.4, 2.9), V(1.4, 0.95, -3.2), 46);
        return { set: T, post: { grade: { grain: 0.015, ...st.g } } };
      }
      room("mon"); const u = lt - half; S.setClock(3, 8, u * 3 % 60);
      classPose(false, { skip: [3] });
      const B = V(-1.15, 0, 1.95), trip = sm(0.25, 0.6, u);
      P(bully, { pos: B.clone().add(V(-0.25 * trip, 0, 0)), heading: headTo(B, S.desks[4].seat), expr: trip > 0.3 ? "shocked" : "laugh", lean: trip * 0.9, crouch: trip * 0.4,
        armA: [lerp(1.6, 2.9, trip), 0.4, 0.3 + Math.sin(u * 20) * 0.3 * trip], armB: [lerp(0.5, 2.6, trip), 0.4, 0.4], legs: trip > 0 ? [[lerp(0, 0.6, trip), 0.3], [lerp(0, -0.5, trip), 0.2]] : undefined, jump: Math.sin(trip * Math.PI) * 0.06 });
      P(kids[3], { pos: S.desks[4].seat, heading: Math.PI + 0.9, sit: 1, seatH: 0.46, expr: trip > 0.5 ? "laugh" : "sad" });
      P(nicoS, { pos: NSEAT, heading: Math.PI, sit: 1, seatH: 0.46, expr: "whistle", look: [-0.7, 0.7] });
      keep = [];
      aim(cam, V(-1.2, 1.3, -0.5), V(-1.4, 0.8, 2.0), 46);
      return { set: S, post: dofTo(V(-1.3, 0.8, 1.9), 0.0004) };
    },
    // 8. 3:07 again; a note on his desk
    note(lt, s) {
      room("mon"); const tf = wordAt(s, "s7", /^3:07|^three/i, 0.35) - 0.05, st = stopAt(lt, tf, 1, [0.5, 0.5]); FT = tf;
      S.setClock(3, lt < tf ? 6 : 7, lt < tf ? 58 + lt / tf : 0);
      classPose(st.frozen);
      const look = sm(tf + 0.6, tf + 1.1, lt);
      P(nicoS, { pos: NSEAT, heading: Math.PI, sit: 1, seatH: 0.46, expr: look > 0.5 ? "surprised" : "bored", look: [0, lerp(0, -1, look)], nod: -0.4 * look, armA: [0.8, 1, 1.4], armB: [0.8, 1, 1.4] });
      const nt = S.setNote(S.NICO, lt >= tf ? [{ t: "I SEE", px: 100 }, { t: "YOU,", px: 100 }, { t: "NICO.", px: 100 }] : null);
      keep = lt >= tf ? [nicoS.card, nt] : [nicoS.card];
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-3.55, -3.4, k), lerp(1.5, 1.4, k), lerp(-0.7, -0.45, k)), V(-2.4, 0.9, 0.85), lerp(42, 36, k));
      return { set: S, post: { ...dofTo(V(-2.4, 0.8, 0.8), 0.0006), grade: { grain: 0.015, ...st.g } } };
    },
    // 9. "I see you, Nico."
    noteclose(lt, s) {
      room("mon"); FT = 1; classPose(true);
      const nt = S.setNote(S.NICO, [{ t: "I SEE", px: 100 }, { t: "YOU,", px: 100 }, { t: "NICO.", px: 100 }]);
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(NDESK.x - 0.02 + Math.sin(k * 0.6) * 0.02, NDESK.y + lerp(0.38, 0.3, k), NDESK.z + 0.18), V(NDESK.x - 0.02, NDESK.y, NDESK.z + 0.05), 34);
      cam.rotateZ(lerp(-0.12, 0.05, k));
      keep = [nt];
      return { set: S, post: { ...dofTo(nt.position, 0.0012), grade: { grain: 0.015, ...frozenFx } } };
    },
    // 10. nobody else could move. so who wrote it?
    who(lt, s) {
      room("mon"); FT = 1; classPose(true);
      S.setNote(S.NICO, [{ t: "I SEE", px: 100 }, { t: "YOU,", px: 100 }, { t: "NICO.", px: 100 }]);
      const C = V(-1.75, 0, 1.45), turn = Math.sin(lt * 1.1) * 1.4;
      P(nicoS, { pos: C, heading: Math.PI * 0.5 + turn, expr: lt > s.dur * 0.5 ? "worried" : "suspicious", look: [Math.sin(lt * 1.6) * 0.8, 0.1], props: { A: "note" }, armA: [1.3, 1, 1.3] });
      keep = [nicoS.card];
      const a = lerp(0.6, -0.9, ease(clamp(lt / s.dur)));
      aim(cam, V(C.x + Math.sin(a) * 2.2, 1.35, C.z + Math.cos(a) * 2.2), V(C.x, 1.05, C.z), 44);
      return { set: S, post: { ...dofTo(C.clone().setY(1), 0.0006), grade: { grain: 0.015, ...frozenFx } } };
    },
    // 11. the next day: another one
    note2(lt, s) {
      room("tue"); const tf = Math.min(0.5, s.dur * 0.2), st = stopAt(lt, tf, 1, [0.35, 0.45]); FT = tf;
      S.setClock(3, lt < tf ? 6 : 7, lt < tf ? 59 : 0);
      classPose(st.frozen);
      const grab = sm(s.dur * 0.55, s.dur * 0.75, lt);
      const nt = S.setNote(S.NICO, lt >= tf && grab < 0.5 ? [{ t: "TOMORROW.", px: 74 }, { t: "3:07.", px: 110 }, { t: "THE", px: 70 }, { t: "CROSSWALK.", px: 70 }] : null, { rot: -0.2 });
      P(nicoS, { pos: NSEAT, heading: Math.PI, sit: 1, seatH: 0.46, expr: lt > tf + 0.4 ? "determined" : "bored", look: [0, -0.8], armA: [lerp(0.8, 1.7, grab), 1, lerp(1.4, 0.8, grab)], props: grab > 0.5 ? { A: "note" } : {} });
      keep = nt.visible ? [nicoS.card, nt] : [nicoS.card];
      aim(cam, V(-1.3, 1.45, -0.55), V(-2.4, 0.95, 0.9), 40);
      return { set: S, post: { ...dofTo(V(-2.4, 1.0, 1.1), 0.0006), grade: { grain: 0.015, ...st.g } } };
    },
    // 12. TOMORROW. 3:07. THE CROSSWALK.
    note2close(lt, s) {
      room("tue"); FT = 1; classPose(true);
      const nt = S.setNote(S.NICO, [{ t: "TOMORROW.", px: 74 }, { t: "3:07.", px: 110 }, { t: "THE", px: 70 }, { t: "CROSSWALK.", px: 70 }], { rot: -0.2 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(NDESK.x, NDESK.y + lerp(0.34, 0.27, k), NDESK.z + 0.16), V(NDESK.x - 0.02, NDESK.y, NDESK.z + 0.05), 34); cam.rotateZ(lerp(0.1, -0.04, k));
      keep = [nt];
      return { set: S, post: { ...dofTo(nt.position, 0.0012), grade: { grain: 0.015, ...frozenFx } } };
    },
    // 13. so the second the world stopped, Nico ran (down the frozen street)
    run(lt, s) {
      day(-10, 0); const tf = 0.25, st = stopAt(lt, tf, 1, [0.5, 0.35]); FT = tf;
      const k = clamp(lt / s.dur), a = V(-22, ROAD, 1.0), b = V(-11, ROAD, 0.6), r = walkTo(a, b, k, 0.9);
      walkers.forEach((c, i) => { const x = -24 + i * 1.3; (st.frozen ? still : P)(c, { pos: V(x, Y, i % 2 ? 5.6 : -5.0 + (i % 3) * 0.4), heading: i % 3 ? Math.PI / 2 : -Math.PI / 2, walk: Math.min(lt, tf) * 1.7 + i * 0.37, amt: 1, t: Math.min(lt, tf) + i }); });
      setBirds(1.2, true, V(-12, 0.5, 2));
      P(nico, { ...r, run: 1, expr: "determined", look: [0.6, 0] });
      keep = [nico.card];
      const p = r.pos;
      aim(cam, V(p.x + 3.2, 1.0, p.z + 0.9), V(p.x, 0.95, p.z), 46); hand(cam, 0.02, lt);
      return { set: T, post: { grade: { grain: 0.015, ...st.g } } };
    },
    // 14. a little girl, frozen in the middle of the road (her ball hanging in the air in front of her)
    girl(lt, s) {
      day(XW, 2); FT = 2; truck.visible = true; truck.position.set(TRUCK_STOP, 0, 2.1);
      const G = V(XW + 0.05, ROAD, 1.85);
      still(girl, { pos: G, heading: -0.35, walk: 0.3, amt: 1, run: 0.6, expr: "happy", look: [-0.4, -0.2], armA: [1.6, 1, 0.3], armB: [1.0, -0.6, 0.6] });
      redBall.visible = true; redBall.position.set(XW - 0.3, 0.55, 1.25);
      const k = ease(clamp(lt / s.dur)), arrive = walkTo(V(XW + 3.5, Y, 4.7), V(XW + 0.45, Y, 4.1), clamp(lt / (s.dur * 0.55)), 0.85);
      P(nico, { ...arrive, run: 1 - sm(s.dur * 0.45, s.dur * 0.6, lt), heading: lt > s.dur * 0.55 ? headTo(arrive.pos, G) : arrive.heading, expr: lt > s.dur * 0.5 ? "shocked" : "determined" });
      keep = [nico.card];
      aim(cam, V(XW + 0.15, 1.15, lerp(6.4, 6.0, k)), V(XW + 0.1, 0.85, 2.4), 48);
      return { set: T, post: { ...dofTo(G.clone().setY(0.8), 0.0005), grade: { grain: 0.015, ...frozenFx } } };
    },
    // 15. and a truck, frozen two feet away
    truck(lt, s) {
      day(XW, 2); FT = 2; truck.visible = true; truck.position.set(TRUCK_STOP, 0, 2.1);
      const G = V(XW + 0.05, ROAD, 1.85);
      still(girl, { pos: G, heading: -0.35, walk: 0.3, amt: 1, run: 0.6, expr: "happy", look: [-0.4, -0.2], armA: [1.6, 1, 0.3], armB: [1.0, -0.6, 0.6] });
      redBall.visible = true; redBall.position.set(XW - 0.3, 0.55, 1.25);
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(XW - 0.5, XW - 0.6, k), 0.45, lerp(6.6, 6.0, k)), V(XW - 0.75, lerp(0.85, 1.0, k), 1.9), lerp(40, 36, k));
      keep = [];
      return { set: T, post: { ...dofTo(V(XW - 0.4, 1, 2.0), 0.0006), grade: { grain: 0.015, ...frozenFx } }, fx: { vignette: 0.5 } };
    },
    // 16. forty seconds left: he grabs her backpack
    timer(lt, s) {
      day(XW, 2); FT = 2; truck.visible = true; truck.position.set(TRUCK_STOP, 0, 2.1);
      const G = V(XW + 0.05, ROAD, 1.85), N = V(XW + 0.15, ROAD, 2.45);
      still(girl, { pos: G, heading: -0.35, walk: 0.3, amt: 1, run: 0.6, expr: "happy", look: [-0.4, -0.2], armA: [1.6, 1, 0.3], armB: [1.0, -0.6, 0.6] });
      redBall.visible = true; redBall.position.set(XW - 0.3, 0.55, 1.25);
      const g2 = sm(0.2, 0.7, lt);
      P(nico, { pos: N, heading: headTo(N, G), expr: "determined", armA: [lerp(0.4, 1.5, g2), 1, 0.5], armB: [lerp(0.4, 1.4, g2), 1, 0.6], lean: 0.15 * g2 });
      keep = [nico.card];
      aim(cam, V(XW + 2.7, 1.2, 2.3), V(XW, 0.85, 2.15), 40);
      return { set: T, post: { ...dofTo(V(XW, 0.8, 2.1), 0.0006), grade: { grain: 0.015, ...frozenFx } }, timer: 40 - lt * 0.9 };
    },
    // 17. he dragged her back, one step at a time (the seconds running out)
    pull(lt, s) {
      day(XW, 3); FT = 2; truck.visible = true; truck.position.set(TRUCK_STOP, 0, 2.1);
      const k = ease(clamp(lt / (s.dur * 0.95))), step = (x) => x + Math.sin(x * Math.PI * 8) * 0.012;
      const G = V(XW + 0.05, ROAD, lerp(1.85, 4.35, step(k))), onCurb = G.z > 4.0;
      if (onCurb) G.y = Y;
      still(girl, { pos: G, heading: -0.35, walk: 0.3, amt: 1, run: 0.6, expr: "happy", look: [-0.4, -0.2], armA: [1.6, 1, 0.3], armB: [1.0, -0.6, 0.6] });
      redBall.visible = true; redBall.position.set(XW - 0.3, 0.55, 1.25);
      const N = G.clone().add(V(0.12, 0, 0.6)); N.y = N.z > 4.0 ? Y : ROAD;
      P(nico, { pos: N, heading: headTo(N, G), walk: k * 7, amt: 0.6, expr: "determined", armA: [1.5, 1, 0.5], armB: [1.4, 1, 0.6], lean: -0.25, crouch: 0.15 });
      keep = [nico.card];
      aim(cam, V(XW + 3.3, 1.1, lerp(2.6, 4.3, k)), V(XW, 0.75, lerp(2.4, 4.4, k)), 42);
      return { set: T, post: { grade: { grain: 0.015, ...frozenFx } }, timer: lerp(38, 12, clamp(lt / s.dur)) };
    },
    // 18. then, across the street, something else moved (in colour, in the grey crowd)
    moved(lt, s) {
      day(-4, -2); FT = 2; truck.visible = true; truck.position.set(TRUCK_STOP, 0, 2.1);
      const O = V(-3.4, Y, -5.2);
      walkers.slice(0, 9).forEach((c, i) => still(c, { pos: V(-7.5 + i * 1.05 + (i > 3 ? 0.9 : 0), Y, -4.7 - (i % 3) * 0.45), heading: i % 2 ? Math.PI / 2 : -Math.PI / 2, walk: 0.27 + i * 0.37, amt: 1, t: FT + i, props: i === 2 ? { A: "umbrella" } : {} }));
      P(old, { pos: O, heading: 0.15, expr: "neutral", look: [0.1, 0], props: { A: "cane" }, armA: [0.5, 0.6, 0.6], lean: 0.08 });
      keep = [old.card];
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-2.4, -3.0, k), 1.25, lerp(4.0, 1.2, k)), V(-3.5, 1.0, -5.0), lerp(36, 26, k));
      return { set: T, post: { ...dofTo(O.clone().setY(1), 0.0004), grade: { grain: 0.015, ...frozenFx } }, timer: lerp(12, 9, clamp(lt / s.dur)) };
    },
    // 19. an old man. watching him. smiling.
    oldman(lt, s) {
      day(-4, -2); FT = 2;
      const O = V(-3.4, Y, -5.2);
      walkers.slice(0, 9).forEach((c, i) => still(c, { pos: V(-7.5 + i * 1.05 + (i > 3 ? 0.9 : 0), Y, -4.7 - (i % 3) * 0.45), heading: i % 2 ? Math.PI / 2 : -Math.PI / 2, walk: 0.27 + i * 0.37, amt: 1, t: FT + i, props: i === 2 ? { A: "umbrella" } : {} }));
      const smile = sm(s.dur * 0.35, s.dur * 0.55, lt);
      P(old, { pos: O, heading: 0.15, expr: smile > 0.5 ? "happy" : "neutral", look: [0.1, 0], props: { A: "cane" }, armA: [0.5, 0.6, 0.6], lean: 0.08 });
      keep = [old.card];
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-3.15, -3.25, k), 1.62, lerp(-2.6, -3.0, k)), V(-3.4, 1.55, -5.2), 34);
      return { set: T, post: { ...dofTo(O.clone().setY(1.5), 0.0008), grade: { grain: 0.015, ...frozenFx } }, timer: lerp(9, 7, clamp(lt / s.dur)) };
    },
    // 20. he waved... and on his wrist was a yellow watch
    wave(lt, s) {
      day(-4, -2); FT = 2;
      const O = V(-3.4, Y, -5.2), w = sm(0.1, 0.5, lt);
      walkers.slice(0, 9).forEach((c, i) => still(c, { pos: V(-7.5 + i * 1.05 + (i > 3 ? 0.9 : 0), Y, -4.7 - (i % 3) * 0.45), heading: i % 2 ? Math.PI / 2 : -Math.PI / 2, walk: 0.27 + i * 0.37, amt: 1, t: FT + i }));
      P(old, { pos: O, heading: 0.15, expr: "happy", look: [0.1, 0], props: { A: "cane" }, armA: [0.5, 0.6, 0.6], armB: [lerp(0.3, 2.6, w), 0.15, 0.5 + Math.sin(lt * 9) * 0.3 * w], lean: 0.08 });
      keep = [old.card];
      const k = ease(clamp(lt / s.dur)), hd = old.headWorld();
      aim(cam, V(lerp(-3.2, -3.25, k), 1.6, lerp(-2.6, -3.0, k)), V(-3.3, 1.55, -5.2), 40);
      return { set: T, post: { ...dofTo(O.clone().setY(1.6), 0.0008), grade: { grain: 0.015, ...frozenFx } }, timer: lerp(7, 5, clamp(lt / s.dur)) };
    },
    // 21. cracked glass. stuck on 3:07.
    watch2(lt, s) {
      day(-4, -2); FT = 2;
      const O = V(-3.4, Y, -5.2);
      P(old, { pos: O, heading: 0.15, expr: "happy", props: { A: "cane" }, armA: [0.5, 0.6, 0.6], armB: [2.6, 0.15, 0.5 + Math.sin(lt * 9) * 0.3], lean: 0.08 });
      aim(cam, V(-3.3, 1.6, -3.1), V(-3.4, 1.55, -5.2), 40);
      const ins = showInsert({ old: true, time: [3, 7, 0], crack: 1, t: lt, wave: 1 }, 0.6);
      keep = [ins, old.card];
      return { set: T, post: { ...dof(0.6, 0.0016, 0.014), grade: { grain: 0.015, ...frozenFx } }, timer: lerp(5, 2, clamp(lt / s.dur)) };
    },
    // 22. then the minute ended: colour and noise slam back, the truck roars through where she was standing
    restart(lt, s) {
      day(XW, 3); const t0 = Math.max(0.1, s.lead + 0.15), st = stopAt(lt, t0, -1, [0.5, 0.55], 0.55); FT = 2;
      const u = Math.max(0, lt - t0 - 0.12);
      truck.visible = true; truck.position.set(TRUCK_STOP + u * 22, 0, 2.1);
      const G = V(XW - 0.35, Y, 4.35), N = V(XW + 0.35, Y, 4.8);
      const flinch = sm(0, 0.15, u) * (1 - sm(0.8, 1.4, u));
      (st.frozen ? still : P)(girl, { pos: G, heading: st.frozen ? -0.35 : lerp(-0.35, 0.6, sm(0.1, 0.5, u)), walk: st.frozen ? 0.3 : 0, amt: st.frozen ? 1 : 0, expr: st.frozen ? "happy" : "shocked", armA: st.frozen ? [1.6, 1, 0.3] : [1.5, 1, 2.2], armB: st.frozen ? [1.0, -0.6, 0.6] : [1.5, 1, 2.2], crouch: flinch * 0.3 });
      P(nico, { pos: N, heading: headTo(N, V(XW - 2, 0, 2)), expr: u > 0 ? "shocked" : "determined", armA: [1.5, 1, 0.5], armB: [1.4, 1, 0.6], crouch: flinch * 0.25 });
      redBall.visible = true; redBall.position.set(XW - 0.3 + u * 4, Math.max(0.13, 0.55 - u * 1.5), 1.25 - u * 2.5);
      keep = [nico.card];
      aim(cam, V(XW + 0.5, 0.95, 0.0), V(XW, 0.9, 4.6), 46);
      if (u > 0 && u < 0.6) { cam.position.x += Math.sin(u * 70) * 0.03 * (1 - u / 0.6); cam.position.y += Math.cos(u * 61) * 0.02 * (1 - u / 0.6); }
      return { set: T, post: { grade: { grain: 0.015, ...st.g } }, timer: lt < t0 ? 0 : undefined, fx: { flash: lt > t0 && lt < t0 + 0.12 ? 0.35 : 0 } };
    },
    // 23. the girl was safe. and the old man was gone.
    safe(lt, s) {
      day(-4, 0); const half = s.L("s22") + (line("s22").words.find((w) => /^and$/i.test(w.w))?.t - line("s22").t || s.dur * 0.45);
      const G = V(XW - 0.35, Y, 4.35), N = V(XW + 0.35, Y, 4.8);
      if (lt < half) {
        P(girl, { pos: G, heading: headTo(G, V(XW + 0.6, 0, 2.5)), expr: "happy", look: [0.5, 0.4], props: { A: "ball" }, armA: [1.3, 1, 1.4] });
        P(nico, { pos: N, heading: headTo(N, V(XW - 0.6, 0, 2.5)), expr: "happy", look: [-0.4, -0.3], armA: [0.9, 1, 0.8] });
        aim(cam, V(XW + 0.2, 1.0, 1.2), V(XW, 0.85, 4.6), 42); keep = [];
        return { set: T, post: dofTo(V(XW, 0.8, 4.7), 0.0006) };
      }
      const k = ease(clamp((lt - half) / (s.dur - half)));
      walkers.slice(0, 9).forEach((c, i) => { const dir = i % 2 ? 1 : -1; P(c, { pos: V(-7.5 + i * 1.05 + (i > 3 ? 0.9 : 0) + dir * (lt - half) * 1.1, Y, -4.7 - (i % 3) * 0.45), heading: dir > 0 ? Math.PI / 2 : -Math.PI / 2, walk: tt * 1.7 + i * 0.37, amt: 1 }); });
      P(nico, { pos: N, heading: Math.PI + 0.2, expr: "surprised", look: [0, 0.1] });
      keep = [];
      aim(cam, V(XW + 0.9, 1.3, 6.4), V(lerp(-4.6, -3.4, k), 1.15, -5.0), lerp(30, 28, k));
      return { set: T, post: dofTo(V(-3.4, 1, -5.2), 0.0004) };
    },
    // 24. that's when Nico knew who wrote the notes (he looks at his own watch)
    knew(lt, s) {
      day(-4, 2); const N = V(XW + 0.35, Y, 4.8), lk = sm(0.2, 0.7, lt);
      P(nico, { pos: N, heading: Math.PI + 0.35, expr: lt > s.dur * 0.6 ? "amazed" : "surprised", look: [0.2, lerp(0, -0.9, lk)], nod: -0.3 * lk, armB: [lerp(0.4, 1.7, lk), 1, lerp(0.4, 2.0, lk)] });
      aim(cam, V(XW - 0.17, 1.2, 3.05), V(XW + 0.33, 0.95, 4.8), 34);
      keep = [];
      return { set: T, post: dofTo(V(XW + 0.33, 1.1, 4.8), 0.0008) };
    },
    // 25. it was him. sixty years from now. (Nico's face dissolves into the old man's)
    himself(lt, s) {
      day(-4, 2); const N = V(XW + 0.35, Y, 4.8), tS = s.dur * 0.42, isOld = lt > tS;
      if (!isOld) P(nico, { pos: N, heading: Math.PI + 0.25, expr: "amazed", look: [0.1, 0.1] });
      else P(old, { pos: N.clone().add(V(0, -(1.66 - 1.3) * 0.86, 0)), heading: Math.PI + 0.25, expr: "happy", look: [0.1, 0.1], noShadow: true });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(XW + 0.23, isOld ? 1.3 : 1.2, lerp(3.3, 3.55, k)), V(XW + 0.33, isOld ? 1.22 : 1.1, 4.8), isOld ? 38 : 30);
      keep = [];
      const f = Math.exp(-Math.abs(lt - tS) * 9);
      return { set: T, post: dofTo(V(XW + 0.33, 1.1, 4.8), 0.0008), fx: { flash: f * 0.85 } };
    },
    // 26. that night, one more note in his pocket (the porch at dusk)
    pocket(lt, s) {
      dusk(-14, 4.5); const SEAT = V(-13.4, 0.0, 4.25), pull = sm(s.dur * 0.3, s.dur * 0.65, lt);
      P(nico, { pos: SEAT, heading: Math.PI - 0.25, sit: 1, seatH: 0.32, expr: pull > 0.7 ? "surprised" : "neutral", look: [0, lerp(0.2, -0.7, pull)], armA: [lerp(0.4, 1.4, pull), 1, lerp(1.6, 1.1, pull)], props: pull > 0.45 ? { A: "note" } : {}, tint: 0xffd8b8 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-12.2, -12.6, k), 1.0, lerp(1.9, 2.3, k)), V(-13.4, 0.75, 4.2), 40);
      keep = [];
      return { set: T, exposure: 0.95, post: dofTo(V(-13.4, 0.7, 4.3), 0.0006) };
    },
    // 27. "Don't waste the minute. Someone always needs it."
    lastnote(lt, s) {
      dusk(-14, 4.5); const SEAT = V(-13.4, 0.0, 4.25);
      P(nico, { pos: SEAT, heading: Math.PI - 0.25, sit: 1, seatH: 0.32, expr: "happy", look: [0, -0.7], armA: [1.4, 1, 1.1], tint: 0xffd8b8 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(-13.35, 1.05, lerp(3.35, 3.45, k)), V(-13.4, 0.85, 4.2), 36);
      handNote.visible = true; handNote.position.copy(cam.position).add(cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(lerp(0.44, 0.41, k))); handNote.quaternion.copy(cam.quaternion); handNote.rotateZ(-0.06 + Math.sin(lt) * 0.01);
      keep = [];
      return { set: T, exposure: 0.95, post: dof(0.42, 0.0016, 0.012) };
    },
    // 28. the next day, 3:07: the ripple again, and Nico runs off into the stopped town
    ask(lt, s) {
      day(-8, 0); const tf = 0.35, st = stopAt(lt, tf, 1, [0.5, 0.3]); FT = tf;
      walkers.slice(0, 12).forEach((c, i) => { const sd = i % 2 ? 1 : -1; (st.frozen ? still : P)(c, { pos: V(-14 + i * 1.9 + Math.min(lt, tf), Y, sd * (4.7 + (i % 3) * 0.5)), heading: i % 3 === 1 ? -Math.PI / 2 : Math.PI / 2, walk: Math.min(lt, tf) * 1.7 + i * 0.37, amt: 1, t: Math.min(lt, tf) + i }); });
      setBirds(Math.min(lt, tf) + 1, true, V(-4, 0.5, 1));
      const go = sm(s.dur * 0.35, s.dur * 0.45, lt), r = walkTo(V(-10.2, ROAD, 0.4), V(-3, ROAD, 0.2), clamp((lt - s.dur * 0.38) / (s.dur * 0.6)), 0.9);
      P(nico, go < 0.5 ? { pos: V(-10.2, ROAD, 0.4), heading: -Math.PI / 2 - 0.4, expr: "grin", look: [0.2, 0.1], armB: [1.6, 1, 1.9] } : { ...r, run: 1, expr: "determined" });
      keep = [nico.card];
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-12.6, -12.9, k), 1.2, lerp(0.9, 1.1, k)), V(lerp(-10.2, -7, k), 1.1, 0.3), 40);
      return { set: T, post: { grade: { grain: 0.015, ...st.g } } };
    },
  };

  // ------------------------------------------------------------------ the ending
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    const g = wt(a, /^free/i);
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["ARCADE", "#3dff7a"], ["PUZZLES", "#4fa8ff"], ["RACING", "#ff3df0"], ["HORROR", "#ff4a4a"]], t17: a.t, tFree: g, genres: [0, 1, 2, 3].map((i) => g + 0.25 + i * 0.22), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }
  // the stopwatch at the top of the frame while he races the minute
  const timerHud = (secs) => (g) => {
    const s = Math.max(0, Math.ceil(secs)), txt = `0:${String(s).padStart(2, "0")}`, red = s <= 12;
    g.save(); g.font = "900 92px Nunito, sans-serif"; const w = 330, x = W / 2 - w / 2, y = 250;
    g.fillStyle = "rgba(14,12,28,0.78)"; rr(g, x, y, w, 128, 64); g.fill(); g.lineWidth = 6; g.strokeStyle = red ? "#ff4a4a" : "#ffcc22"; rr(g, x, y, w, 128, 64); g.stroke();
    g.fillStyle = red ? "#ff6a5a" : "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, W / 2 + 26, y + 68);
    g.strokeStyle = red ? "#ff6a5a" : "#ffcc22"; g.lineWidth = 8; g.beginPath(); g.arc(x + 72, y + 68, 30, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(x + 72, y + 68); g.lineTo(x + 72 + Math.sin(-secs * 0.6) * 20, y + 68 - Math.cos(-secs * 0.6) * 20); g.stroke(); g.fillRect(x + 64, y + 26, 16, 12);
    g.restore();
  };

  const route = (sh, lt, t) => {
    if (sh.id === "cta") {
      const L = sh.L("n91"), popK = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
      const k = ease(clamp(lt / sh.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    }
    all.forEach((c) => { c.root.visible = false; c.mat.opacity = 1; c.mat.alphaTest = 0.04; }); tt = t; queue = []; keep = [];
    redBall.visible = false; frisbee.visible = false; splash.visible = false; rainI.visible = false; insert.visible = false; handNote.visible = false; truck.visible = false; S.setNote(0, null); setBirds(0, false);
    const o = (SH[sh.id] || SH.hook)(lt, sh, t) || {};
    const set = o.set || T, camF = set.camera, cp = camF.position;
    queue.forEach(([c, a]) => { c.pose(camF, a); if (Math.hypot(c.root.position.x - cp.x, c.root.position.z - cp.z) < 0.55) c.root.visible = false; });
    const cut = clamp(1 - lt / 0.1);
    return { set, keep, exposure: o.exposure, bloom: o.bloom, post: o.post || {}, fx: { grain: 0, vignette: 0.3, black: cut * 0.3, ...(o.fx || {}) },
      state: { capStyle: "story", capY: o.capY, draw: o.timer !== undefined && o.timer > 0 ? timerHud(o.timer) : null } };
  };
  route.sets = { T, S, cta, nico, old };
  return route;
}
