// THE DARK SQUARES. Every summer the harbour plays the hidden fleet game on the pier, and the old admiral has never
// lost: five ships hidden on a hundred squares, find them all before he finds yours. A little girl chalks a checkerboard
// over his sea, and the whole pier laughs ("you're skipping half the ocean"). Dark square, miss. Dark square, miss.
// Then a hit. By sunset she has found every ship he has, and he has found two of hers. Why: even the smallest ship is
// two squares long, and wherever it lies, flat or standing up, one end lands on a dark square, so you only ever have
// to search half the sea. The next summer the admiral sits down with a piece of chalk, and only searches the dark
// squares (the last shot is the first shot again: the film loops). End card: Sea Battle on Pulsebox.
// Drawn people (paperfolk.js, big heads) in a cel-shaded 3D harbour (harbour.js + celshade.js).
import * as THREE from "three";
import { createHarbour } from "../../sets/harbour.js";
import { makeKit, W, H, TAU } from "../../sets/folkkit.js";
import { celShade } from "../../sets/celshade.js";
import { V, clamp, lerp, ease, aim, hand, shake, rng } from "../../sets/kit.js";

const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eo = (k) => 1 - Math.pow(1 - clamp(k), 3);

// ------------------------------------------------------------------ the cast
const BIG = { shadeHead: true };
const ADM = { ...BIG, h: 1.5, headR: 0.31, bw: 0.62, bh: 0.8, top: "#26325e", bottom: "#26325e", split: 0, pattern: "buttons", patC: "#e8c35a", belt: "#e8c35a",
  hat: "bicorne", hatC: "#22222c", band: "#e8c35a", hair: "sides", hairC: "#eeece6", beard: "#f6f4ee", mustache: "#f6f4ee", brows: "#cfcdc6", old: true };
const GIRL = { ...BIG, h: 1.06, headR: 0.28, bw: 0.44, bh: 0.42, top: "#ffcf3a", bottom: "#3f6fa8", split: 0.42, pattern: "overalls", patC: "#3f6fa8",
  hat: "none", hair: "pigtails", hairC: "#c8642a", freckles: true, brows: "#7a3a1a" };
const CROWD_C = ["#c8323a", "#3a6ab8", "#2f8a6a", "#e8a03a", "#7a4a8a", "#3a8aa8", "#b85a3a", "#5a7a3a", "#d8b05a", "#4a4a6a"];
const CROWD = (i) => ({ ...BIG, h: 1.26 + (i % 3) * 0.05 - (i % 5 === 4 ? 0.22 : 0), headR: 0.28, bw: 0.5 + (i % 2) * 0.06, bh: i % 5 === 4 ? 0.42 : 0.6,
  top: CROWD_C[i % 10], bottom: ["#2e3346", "#4a4038", "#3a3a46", "#24304a"][i % 4], split: 0.3, pattern: ["stripes", "buttons", "vest", "plain", "stripes", "suspenders", "plaid", "stripes", "apron", "dots"][i % 10],
  patC: i % 3 ? "#f2ece0" : "#24304a", apron: i % 10 === 8 ? "#f2eee4" : null,
  hat: ["cap", "none", "boater", "bonnet", "cap", "none", "bowler", "cap", "none", "boater"][i % 10], hatC: ["#2a3a5a", "#000", "#e6cf8a", "#f2e0c8", "#8a3a2a", "#000", "#3a3436", "#3a5a3a", "#000", "#e6cf8a"][i % 10], band: "#8a2a2e",
  hair: ["tuft", "bun", "none", "bangs", "sides", "pigtails", "none", "tuft", "bun", "sides"][i % 10], hairC: ["#3a2a22", "#2a2222", "#c8a050", "#6a3a22", "#8a8a8a", "#d8783a", "#2a2222", "#3a2a22", "#6a3a22", "#2a2222"][i % 10],
  mustache: [null, null, "#3a2a22", null, "#6a6a6a", null, "#2a2222", null, null, "#4a3226"][i % 10], brows: "#2a2222", freckles: i % 5 === 4, old: i % 4 === 3 });

// ------------------------------------------------------------------ the game: both fleets, and every shot in order
const FLEET = [5, 4, 3, 3, 2];
// [i, j, standing] for each ship (cells i..i+n-1 along a row, or j..j+n-1 down a column when standing)
const ADM_FLEET = [[1, 1, 0], [8, 2, 1], [2, 7, 0], [6, 5, 1], [4, 4, 0]];
const GIRL_FLEET = [[1, 3, 1], [4, 1, 0], [5, 8, 0], [9, 4, 1], [3, 5, 0]];
const cellsOf = (f) => f.map(([i, j, v], s) => Array.from({ length: FLEET[s] }, (_, k) => (v ? [i, j + k] : [i + k, j])));
const ADM_CELLS = cellsOf(ADM_FLEET), GIRL_CELLS = cellsOf(GIRL_FLEET);
const dark = (i, j) => (i + j) % 2 === 0;
// her shots: she searches only dark squares; when one hits, she finishes that ship (its other squares can be light)
function herShots() {
  const r = rng(2024), ship = (i, j) => ADM_CELLS.findIndex((c) => c.some(([a, b]) => a === i && b === j));
  const darks = []; for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) if (dark(i, j)) darks.push([i, j]);
  for (let k = darks.length - 1; k > 0; k--) { const q = Math.floor(r() * (k + 1)); [darks[k], darks[q]] = [darks[q], darks[k]]; }
  // the story needs five misses before the first hit
  const misses = darks.filter(([i, j]) => ship(i, j) < 0), hits = darks.filter(([i, j]) => ship(i, j) >= 0);
  const order = [...misses.slice(0, 5), hits[0], ...darks.filter((d) => d !== hits[0] && !misses.slice(0, 5).includes(d))];
  const out = [], done = new Set(), key = (i, j) => i + "," + j; let sunk = 0;
  for (const [i, j] of order) { if (done.has(key(i, j))) continue; const s = ship(i, j); done.add(key(i, j)); out.push([i, j, s >= 0]);
    if (s >= 0) { for (const [a, b] of ADM_CELLS[s]) if (!done.has(key(a, b))) { done.add(key(a, b)); out.push([a, b, true]); } if (++sunk === 5) break; } }
  return out;
}
// his shots: anywhere at all, and he only ever finds two of her ships (the destroyer and a cruiser)
function hisShots(n = 44) {
  const r = rng(77), found = [GIRL_CELLS[4], GIRL_CELLS[2]], other = new Set(GIRL_CELLS.filter((_, s) => s !== 4 && s !== 2).flat().map(([i, j]) => i + "," + j)), used = new Set(), out = [];
  const hitAt = { 9: 0, 21: 1 };
  while (out.length < n) { const q = out.length; if (hitAt[q] !== undefined) { for (const [i, j] of found[hitAt[q]]) { out.push([i, j, true]); used.add(i + "," + j); } continue; }
    const i = Math.floor(r() * 10), j = Math.floor(r() * 10), k = i + "," + j; if (used.has(k) || other.has(k) || found.flat().some(([a, b]) => a === i && b === j)) continue; used.add(k); out.push([i, j, false]); }
  return out;
}
const HER = herShots(), HIS = hisShots();

export async function makeShots(renderer, tl) {
  const Hb = await createHarbour(renderer);
  celShade(Hb);
  Hb.scene.updateMatrixWorld(true);
  const kit = makeKit(tl, { Hb }), { P, use, wordAt, dofTo, head, mk } = kit;
  const adm = mk(ADM, { res: 1.6 }), girl = mk(GIRL, { res: 1.6 }), admHi = mk(ADM, { res: 3 }), girlHi = mk(GIRL, { res: 3 });
  const crowd = Array.from({ length: 12 }, (_, i) => mk(CROWD(i), { res: 1.0 }));
  const sx = (v) => v.clone().project(kit.cur.camera).x;
  const toward = (from, to) => (sx(to) >= sx(from) ? 1 : -1);
  const B = Hb.boards, cell = (b, i, j, h = 0) => B[b].userData.cell(i, j, h);
  const TC = V(0, Hb.TH, 2);   // the middle of the table top
  const AP = V(-1.98, 0, 2.0), GP = V(1.98, 0.3, 2.0);   // where the admiral stands, and the girl (on her crate)
  // the girl's crate, so she can see over the table
  { const c = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.3, 0.62), new THREE.MeshToonMaterial({ color: 0xc89058, gradientMap: Hb.boards.admFleet.children[0].material.gradientMap })); c.position.set(2.0, 0.15, 2.0); c.castShadow = c.receiveShadow = true; Hb.scene.add(c); }
  // a glowing square to point out a cell
  const glowM = new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const glows = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.094, 0.094), glowM.clone()); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; m.userData.isInk = true; m.visible = false; Hb.scene.add(m); return m; });
  const glow = (n, b, i, j, a) => { const m = glows[n]; m.visible = a > 0.01; m.material.opacity = a; m.position.copy(cell(b, i, j, 0.004)); m.rotation.set(-Math.PI / 2, 0, B[b].rotation.y); };
  kit.onReset(() => { Hb.resetPegs(); glows.forEach((m) => (m.visible = false)); Hb.demo.visible = false; Hb.props.cup.visible = true; Hb.props.cup.scale.setScalar(1);
    Hb.ships.adm.forEach((s, k) => Hb.placeShip(s, "admFleet", ...ADM_FLEET[k])); Hb.ships.girl.forEach((s, k) => Hb.placeShip(s, "girlFleet", ...GIRL_FLEET[k])); Hb.chalk.draw(0); Hb.chalkAdm.draw(0); });
  // the pegs on all four boards after her first n shots and his first m; the last one of each can still be falling
  const DROP = 0.32;
  const pegs = (n, m = 0, { fallH = -1, fallM = -1 } = {}) => {
    HER.slice(0, n).forEach(([i, j, hit], q) => { const d = q === n - 1 && fallH >= 0 ? (1 - eo(fallH)) * DROP : 0; Hb.peg("girlTarget", i, j, hit, d); Hb.peg("admFleet", i, j, hit, d * 0.0); });
    HIS.slice(0, m).forEach(([i, j, hit], q) => { const d = q === m - 1 && fallM >= 0 ? (1 - eo(fallM)) * DROP : 0; Hb.peg("admTarget", i, j, hit, d); Hb.peg("girlFleet", i, j, hit, d * 0.0); });
  };
  // straight down on her board (screen-up is away from the girl), turned by a
  const topCam = (cam, c, h, a = 0) => { cam.position.copy(c).add(V(0, h, 0.001)); cam.up.set(-Math.cos(a), 0, Math.sin(a)); cam.lookAt(c); cam.fov = 40; cam.updateProjectionMatrix(); };
  const POST = (o = {}) => ({ grade: { grain: 0.035, warm: o.warm ?? 0.3, ca: 0.25 }, ...(o.dof ? o.dof : {}) });
  // the crowd: a ring behind the table and down the sides, everyone watching the board
  const CROWD_AT = [[-1.2, -0.9], [0.0, -1.25], [1.15, -0.95], [-2.6, -0.4], [2.7, -0.3], [-3.3, 0.9], [3.5, 0.8], [-0.6, -2.3], [0.7, -2.2], [-1.9, -2.0], [1.9, -1.9], [3.1, 3.6]];
  const crowdAll = (o = {}, lt = 0, skip = []) => crowd.forEach((c, i) => { if (skip.includes(i) || (i === 11 && !skip.includes(-1))) return; const [x, z] = CROWD_AT[i], p = V(x, 0, 2 + z);
    const f = typeof o === "function" ? o(i, p) : o; P(c, { pos: p, dir: toward(p, TC), expr: "neutral", armA: [0.35, 0.3], armB: [0.35, 0.3], ...f }); });
  const laughO = (lt) => (i) => ({ expr: "laugh", laughTears: 0.5, bounce: Math.abs(Math.sin(lt * 11 + i)) * 0.03, armA: [0.6 + 0.2 * Math.sin(lt * 9 + i), 1.0], armB: [0.6, 1.0] });
  const cheerO = (lt) => (i) => ({ expr: "happy", bounce: Math.abs(Math.sin(lt * 9 + i * 1.3)) * 0.06, armA: [2.6 + Math.sin(lt * 10 + i) * 0.2, 0.2], armB: [2.5 + Math.sin(lt * 9 + i) * 0.2, 0.2] });
  // she reaches over her board to peg a square
  const reach = (lt, at) => { const k = Math.exp(-Math.pow((lt - at) / 0.35, 2)); return { armB: [lerp(0.5, 1.45, k), lerp(0.4, 0.05, k)], armA: [0.4, 0.4] }; };

  // ------------------------------------------------------------------ the opening shot and the last (the loop)
  // a peg drops into a dark square, close; then the camera cranes up and back over the whole pier
  function pegShot(lt, sh, { last = false } = {}) {
    const cam = use(Hb); Hb.setMood("gold"); Hb.focus(V(0, 0, 2), 12); const D = sh.dur, k = clamp(lt / D);
    const board = last ? "admTarget" : "girlTarget", ch = last ? Hb.chalkAdm : Hb.chalk; ch.draw(1);
    let target, fall = clamp((lt - 0.25) / 0.3);
    if (!last) { let n = 16; while (!(dark(HER[n - 1][0], HER[n - 1][1]) && !HER[n - 1][2])) n++; pegs(n, 10, { fallH: fall }); target = HER[n - 1]; }
    else { // next summer: he searches the dark squares of her sea; a few white pegs in already
      const seq = [[2, 2], [5, 1], [8, 4], [3, 7], [6, 6], [1, 9], [7, 9], [4, 4]]; seq.forEach(([i, j], q) => Hb.peg(board, i, j, false, q === seq.length - 1 ? (1 - eo(fall)) * DROP : 0)); target = seq[seq.length - 1]; }
    const c = cell(board, target[0], target[1]);
    const out = ease(sm(0.3, 1, k)), side = last ? -1 : 1;
    if (!last) { P(girl, { pos: GP, dir: -1, back: out > 0.55, expr: "determined", ...reach(lt, 0.2), props: { B: "peg" } }); P(adm, { pos: AP, dir: 1, expr: lt < 0.8 ? "smug" : "worried", armA: [0.4, 0.5], armB: [0.4, 0.5] }); }
    else { P(adm, { pos: AP, dir: 1, back: out > 0.55, expr: "determined", armB: [lerp(0.5, 1.4, Math.exp(-Math.pow((lt - 0.2) / 0.35, 2))), 0.1], armA: [0.4, 0.5], props: { B: "peg" } });
      P(girl, { pos: GP, dir: -1, expr: "smug", props: { B: "goblet" }, armB: [1.2, 1.4], armA: [0.4, 0.4] }); Hb.props.cup.visible = false; }
    crowdAll((i) => ({ expr: i % 3 ? "neutral" : "surprised" }), lt, last ? [0, 3, 5, 9] : [4, 6]);
    const p0 = c.clone().add(V(side * 0.5, 0.8, 0.62)), l0 = c.clone().add(V(0, 0.0, 0));
    const p1 = V(side * 5.6, 2.95, last ? 0.6 : 3.4), l1 = V(-side * 0.7, 0.75, last ? 1.7 : 2.0);
    aim(cam, p0.clone().lerp(p1, out), l0.clone().lerp(l1, out), lerp(36, 40, out)); hand(cam, 0.01 * (1 - out), lt);
    if (fall >= 1 && lt < 0.85) kit.burst(c.clone().add(V(0, 0.08, 0)), (lt - 0.55) / 0.3, 30, "#ffffff");
    return { post: POST({ dof: out < 0.5 ? dofTo(c, 0.0014, 0.012) : null }) };
  }

  const SH = {
    // 1. She only ever searched the dark squares.
    hook(lt, sh) { return pegShot(lt, sh); },

    // 2. Every summer, the harbour played the hidden fleet game, and the old admiral had never lost.
    harbour(lt, sh) {
      const cam = use(Hb), D = sh.dur, k = ease(clamp(lt / D)); Hb.setMood("gold"); Hb.focus(V(0, 0, 2), 14);
      const nv = wordAt(sh, "s1", /^never/i, 0.7);
      // the last challenger trudges off; the admiral lifts the cup; the crowd cheers for him
      const win = sm(nv - 0.6, nv, lt);
      P(adm, { pos: AP, dir: 1, expr: lt < nv - 0.3 ? "smug" : "grin", props: { B: "goblet" }, armB: [lerp(1.0, 2.7, win), lerp(1.3, 0.2, win)], armA: [0.4, 0.5] }); Hb.props.cup.visible = false;
      const walk = V(lerp(2.2, 4.2, clamp(lt / D)), 0, lerp(2.4, 5.4, clamp(lt / D)));
      P(crowd[11], { pos: walk, dir: 1, expr: "sad", walk: lt * 1.6, amt: 0.6, armA: [0.2, 0.2], armB: [0.2, 0.2] });
      crowdAll((i) => (lt > nv - 0.2 ? cheerO(lt)(i) : { expr: "smile" }), lt, [11, -1]);
      aim(cam, V(lerp(8, 2.6, k), lerp(6.0, 2.5, k), lerp(17, 7.4, k)), V(lerp(0.3, -1.5, k), lerp(0.4, 0.7, k), 2.2), lerp(40, 36, k)); hand(cam, 0.02, lt);
      if (lt > nv) kit.sparkle(head(adm).add(V(0.5, 0.6, 0)), lt, sm(nv, nv + 0.3, lt), 120);
      return { post: POST({ dof: dofTo(head(adm), 0.0006, 0.008) }) };
    },

    // 3. Five ships, hidden on a hundred squares. Find them all before he finds yours.
    rules(lt, sh) {
      const cam = use(Hb), D = sh.dur; Hb.setMood("gold"); Hb.focus(V(0, 0, 2), 8);
      const fd = wordAt(sh, "s2", /^find/i, 0.55), hd = wordAt(sh, "s2", /^hidden/i, 0.15);
      // the five ships drop onto his board one after another, then the girl's side fills in too
      Hb.ships.adm.forEach((s, q) => { const t0 = 0.1 + q * Math.min(0.32, (fd - 0.4) / 5), u = clamp((lt - t0) / 0.28); if (u <= 0) { s.visible = false; return; } Hb.placeShip(s, "admFleet", ...ADM_FLEET[q], (1 - eo(u)) * 0.35); });
      Hb.ships.girl.forEach((s, q) => { const t0 = fd + q * 0.14, u = clamp((lt - t0) / 0.25); if (u <= 0) { s.visible = false; return; } Hb.placeShip(s, "girlFleet", ...GIRL_FLEET[q], (1 - eo(u)) * 0.35); });
      P(adm, { pos: AP, dir: 1, expr: "smug", armA: [0.4, 0.5], armB: [0.4, 0.5] });
      crowdAll({ expr: "neutral" }, lt);
      const c = B.admFleet.position.clone().add(V(0, 0, 2)).setY(Hb.TH);
      const u = ease(sm(fd - 0.3, D, lt));
      // over his board, looking down; then up and over the screen to see both sides
      const a = lerp(-0.35, 0.25, clamp(lt / D));
      const p0 = c.clone().add(V(Math.sin(a) * 0.9 - 0.2, 1.55, Math.cos(a) * 0.9)), l0 = c.clone().add(V(0.05, 0, -0.05));
      const p1 = V(1.4, 3.7, 5.6), l1 = TC.clone().add(V(0, 0, -0.2));
      aim(cam, p0.lerp(p1, u), l0.lerp(l1, u), lerp(38, 40, u)); hand(cam, 0.005, lt);
      return { post: POST({ dof: dofTo(u < 0.5 ? c : TC, 0.0012, 0.01) }), capY: H * lerp(0.2, 0.2, u) };
    },

    // 4. So when a little girl chalked a checkerboard over his sea, the whole pier laughed.
    chalk(lt, sh) {
      const cam = use(Hb), D = sh.dur; Hb.setMood("gold"); Hb.focus(V(0, 0, 2), 10);
      const lg = wordAt(sh, "s3", /^laughed/i, 0.85), ck = wordAt(sh, "s3", /^chalked/i, 0.3);
      const prog = sm(ck - 0.3, lg - 0.25, lt); Hb.chalk.draw(prog);
      // her arm sweeps back and forth with the chalk
      const sw = Math.sin(lt * 13) * 0.5 + 0.5, busy = prog > 0 && prog < 1 ? 1 : 0;
      P(girlHi, { pos: GP, dir: -1, expr: "determined", props: { B: "chalk" }, armB: busy ? [lerp(1.15, 1.5, sw), lerp(0.2, -0.1, sw)] : [0.9, 0.4], armA: [0.4, 0.4], bounce: busy * 0.01 });
      const laughing = lt > lg - 0.15;
      P(adm, { pos: AP, dir: 1, expr: laughing ? "laugh" : "neutral", laughTears: laughing ? 0.8 : 0, bounce: laughing ? Math.abs(Math.sin(lt * 12)) * 0.03 : 0, armA: laughing ? [0.8, 1.4] : [0.4, 0.5], armB: [0.4, 0.5] });
      crowdAll((i) => (laughing ? laughO(lt)(i) : { expr: i % 2 ? "look" : "neutral" }), lt);
      const c = cell("girlTarget", 5, 5), u = ease(sm(lg - 0.6, D, lt)), k = clamp(lt / D);
      const p0 = V(lerp(2.95, 2.8, k), 1.95, lerp(4.7, 4.4, k)), l0 = V(1.55, 0.85, 2.25);
      const p1 = V(4.8, 2.6, 4.6), l1 = V(-0.5, 0.75, 1.3);
      aim(cam, p0.lerp(p1, u), l0.lerp(l1, u), lerp(40, 40, u)); hand(cam, 0.01, lt);
      return { post: POST({ dof: dofTo(u < 0.5 ? c : TC, 0.001, 0.01) }), capY: H * lerp(0.76, 0.3, u) };
    },

    // 5. You're skipping half the ocean, he said.
    scoff(lt, sh) {
      const cam = use(Hb), D = sh.dur, k = ease(clamp(lt / D)); Hb.setMood("gold"); Hb.focus(V(0, 0, 2), 8);
      Hb.chalk.draw(1);
      const sk = wordAt(sh, "s4", /^skipping/i, 0.25);
      P(admHi, { pos: AP, dir: 1, expr: lt < sk ? "laugh" : "smug", laughTears: lt < sk ? 0.8 : 0, bounce: lt < sk ? Math.abs(Math.sin(lt * 13)) * 0.025 : 0,
        armB: [1.45 + Math.sin(lt * 5) * 0.05, 0.05], props: { B: "pointer" }, pointRot: 1.35, armA: [0.4, 0.6] });
      P(girl, { pos: GP, dir: -1, expr: "determined", props: { B: "chalk" }, armB: [0.7, 0.4] });
      crowdAll((i) => laughO(lt)(i), lt, [0, 1, 2]);
      const hd = head(admHi);
      aim(cam, hd.clone().add(V(lerp(1.55, 1.25, k), lerp(-0.45, -0.38, k), lerp(1.9, 1.55, k))), hd.clone().add(V(0.25, -0.15, 0)), 40); hand(cam, 0.012, lt);
      return { post: POST({ dof: dofTo(hd, 0.0016, 0.013) }), capY: H * 0.76 };
    },

    // 6. Dark square. Miss. Dark square. Miss.
    miss(lt, sh) {
      const cam = use(Hb), D = sh.dur; Hb.setMood("gold"); Hb.focus(V(0, 0, 2), 8); Hb.chalk.draw(1);
      const L = kit.line("s5"), ms = L.words.filter((w) => /^miss/i.test(w.w)).map((w) => w.t - sh.t0), dk = L.words.filter((w) => /^dark/i.test(w.w)).map((w) => w.t - sh.t0);
      const m1 = ms[0] ?? D * 0.35, m2 = ms[1] ?? D * 0.8, d1 = dk[0] ?? 0.05, d2 = dk[1] ?? D * 0.5;
      // three pegs in already; on each "Dark square" the square she means lights up; on "Miss" the white peg drops in
      const n = 3 + (lt > m1 - 0.3 ? 1 : 0) + (lt > m2 - 0.3 ? 1 : 0), drop = lt > m2 - 0.3 ? (lt - (m2 - 0.3)) / 0.3 : lt > m1 - 0.3 ? (lt - (m1 - 0.3)) / 0.3 : -1;
      pegs(n, 3, { fallH: drop });
      for (const [q, dT, mT] of [[3, d1, m1], [4, d2, m2]]) { const [i, j] = HER[q]; glow(q - 3, "girlTarget", i, j, sm(dT - 0.05, dT + 0.15, lt) * (1 - sm(mT - 0.1, mT + 0.25, lt)) * (0.7 + 0.3 * Math.sin(lt * 18))); }
      const tgt = lt < m1 ? HER[3] : HER[4], at = lt < m1 ? m1 - 0.2 : m2 - 0.2;
      P(girlHi, { pos: GP, dir: -1, expr: "determined", ...reach(lt, at), props: { B: "peg" } });
      P(adm, { pos: AP, dir: 1, expr: "smug", armA: [0.4, 0.5], armB: [0.4, 0.5] });
      crowdAll({ expr: "look" }, lt);
      const c = cell("girlTarget", 4.5, 4.5), k = clamp(lt / D), p = cell("girlTarget", tgt[0], tgt[1]);
      aim(cam, c.clone().add(V(lerp(0.95, 0.8, k), lerp(1.15, 1.0, k), lerp(0.75, 0.55, k))), c.clone().lerp(p, 0.35).add(V(-0.05, 0, 0)), 40); hand(cam, 0.005, lt);
      return { post: POST({ dof: dofTo(p, 0.0012, 0.01) }), capY: H * 0.2 };
    },

    // 7. Then... hit.
    hit(lt, sh) {
      const cam = use(Hb), D = sh.dur; Hb.setMood("gold"); Hb.focus(V(0, 0, 2), 8); Hb.chalk.draw(1);
      const ht = wordAt(sh, "s6", /^hit/i, 0.6), f = clamp((lt - (ht - 0.25)) / 0.25), landed = f >= 1;
      pegs(lt > ht - 0.25 ? 6 : 5, 3, { fallH: f });
      const [i, j] = HER[5], p = cell("girlTarget", i, j);
      glow(0, "girlTarget", i, j, (1 - sm(ht - 0.1, ht + 0.1, lt)) * 0.8 + (landed ? 0.5 * (1 - sm(ht, ht + 0.8, lt)) : 0));
      P(girlHi, { pos: GP, dir: -1, expr: landed ? "smile" : "determined", ...reach(lt, ht - 0.2), props: { B: "peg" }, pegC: "#e8302a" });
      P(adm, { pos: AP, dir: 1, expr: landed ? "shock" : "smug", armA: landed ? [1.9, 0.3] : [0.4, 0.5], armB: landed ? [1.9, 0.3] : [0.4, 0.5], bounce: landed ? 0.04 : 0 });
      crowdAll((q) => (landed ? { expr: "shock", armA: [2.2, 0.3], armB: [2.2, 0.3] } : { expr: "look" }), lt);
      // a slow creep in, then a snap closer when the red peg lands
      const k = clamp(lt / D), snap = eo(clamp((lt - ht) / 0.25));
      const dir = V(0.62, 0.78, 0.42).normalize(), dist = lerp(lerp(1.5, 1.25, k), 0.62, snap);
      aim(cam, p.clone().addScaledVector(dir, dist), p.clone().add(V(-0.06, 0, 0)), 38);
      if (landed) { kit.burst(p.clone().add(V(0, 0.1, 0)), (lt - ht) / 0.45, 46, "#ff4a3a"); if (lt < ht + 0.25) shake(cam, 0.01, lt); }
      return { post: POST({ dof: dofTo(p, 0.0014, 0.012) }), capY: H * 0.22 };
    },

    // 8. By sunset, she'd found every ship he had, and he'd found two of hers.
    sunset(lt, sh) {
      const cam = use(Hb), D = sh.dur; Hb.setMood("sunset"); Hb.focus(V(0, 0, 2), 12); Hb.chalk.draw(1);
      const tw = wordAt(sh, "s7", /^two/i, 0.75), ev = wordAt(sh, "s7", /^every/i, 0.35);
      // the game runs on: her pegs fill in to every ship; his scatter everywhere and find just two
      const kh = sm(0, ev + 0.6, lt), km = sm(0.2, tw + 0.3, lt);
      const n = Math.round(lerp(6, HER.length, kh)), m = Math.round(lerp(3, HIS.length, km)); pegs(n, m);
      const won = lt > ev + 0.6;
      P(girl, { pos: GP, dir: -1, expr: won ? "happy" : "determined", bounce: won ? Math.abs(Math.sin(lt * 9)) * 0.05 : 0, armA: won ? [2.6, 0.2] : [0.9, 0.3], armB: won ? [2.5, 0.2] : [0.4, 0.4] });
      P(adm, { pos: AP, dir: 1, expr: won ? "grimace" : "worried", sweat: won ? 1 : 0.4, armA: [0.4, 0.6], armB: won ? [1.3, 1.6] : [0.4, 0.5] });
      crowdAll((i) => (won ? cheerO(lt)(i) : { expr: i % 2 ? "surprised" : "look" }), lt);
      const a = lerp(0.55, 1.25, ease(clamp(lt / D))), r = lerp(6.8, 5.6, ease(clamp(lt / D)));
      aim(cam, V(Math.sin(a) * r, lerp(5.2, 3.6, ease(clamp(lt / D))), 2 + Math.cos(a) * r), V(0, 0.8, 2), 40); hand(cam, 0.015, lt);
      if (won) kit.confetti(lt, sm(ev + 0.6, ev + 1.0, lt) * 0.9);
      return { post: POST({ warm: 0.45, dof: dofTo(TC, 0.0007, 0.008) }), capY: H * 0.74 };
    },

    // 9. Here's why. Even the smallest ship is two squares long.
    why1(lt, sh) {
      const cam = use(Hb), D = sh.dur; Hb.setMood("gold"); Hb.focus(V(0, 0, 2), 6); Hb.chalk.draw(1);
      const st = wordAt(sh, "s8", /^smallest/i, 0.4), tw = wordAt(sh, "s8", /^two/i, 0.7), u = clamp((lt - st + 0.1) / 0.3);
      if (u > 0) { Hb.placeShip(Hb.demo, "girlTarget", 4, 4, 0, (1 - eo(u)) * 0.4); }
      const pulse = sm(tw - 0.1, tw + 0.1, lt) * (0.55 + 0.25 * Math.sin(lt * 12));
      glow(0, "girlTarget", 4, 4, pulse); glow(1, "girlTarget", 5, 4, pulse);
      P(girl, { pos: GP, dir: -1, expr: "smile", armA: [0.5, 0.4] });
      const c = cell("girlTarget", 4.5, 4.5), k = ease(clamp(lt / D));
      // straight down on her board, turning a little
      const a = lerp(0.25, 0.0, k);
      topCam(cam, c, lerp(2.75, 2.5, k), a);
      return { post: POST({ dof: dofTo(c, 0.0008, 0.01) }), capY: H * 0.8 };
    },

    // 10. Lay it anywhere, flat or standing up, and one end always lands on a dark square.
    why2(lt, sh) {
      const cam = use(Hb), D = sh.dur; Hb.setMood("gold"); Hb.focus(V(0, 0, 2), 6); Hb.chalk.draw(1);
      // it hops from place to place; wherever it rests, the dark square under it lights up
      const spots = [[4, 4, 0], [6, 1, 1], [1, 6, 0], [8, 5, 1], [3, 8, 0], [1, 1, 1], [6, 7, 0]], hopT = D / spots.length;
      const q = Math.min(spots.length - 1, Math.floor(lt / hopT)), f = (lt - q * hopT) / hopT, [i, j, v] = spots[q];
      const lift = q > 0 ? Math.sin(clamp(f / 0.25) * Math.PI) * 0.15 * (f < 0.25 ? 1 : 0) : 0;
      Hb.placeShip(Hb.demo, "girlTarget", i, j, v, lift);
      if (q > 0 && f < 0.25) { const [pi, pj, pv] = spots[q - 1], a = Hb.demo.position.clone(); Hb.placeShip(Hb.demo, "girlTarget", pi, pj, pv); const b = Hb.demo.position.clone(); Hb.demo.position.lerpVectors(b, a, ease(f / 0.25)); Hb.demo.position.y += lift;
        if (pv !== v) Hb.demo.rotation.y = lerp(B.girlTarget.rotation.y + (pv ? -Math.PI / 2 : 0), B.girlTarget.rotation.y + (v ? -Math.PI / 2 : 0), ease(f / 0.25)); }
      const cells = v ? [[i, j], [i, j + 1]] : [[i, j], [i + 1, j]], dk = cells.find(([a, b]) => dark(a, b));
      glow(0, "girlTarget", dk[0], dk[1], sm(0.25, 0.4, f) * (0.75 + 0.2 * Math.sin(lt * 14)));
      const c = cell("girlTarget", 4.5, 4.5), k = ease(clamp(lt / D)), a = lerp(0.0, -0.18, k);
      topCam(cam, c, lerp(2.5, 2.6, k), a);
      return { post: POST({ dof: dofTo(c, 0.0008, 0.01) }), capY: H * 0.8 };
    },

    // 11. So you only ever have to search half the sea.
    why3(lt, sh) {
      const cam = use(Hb), D = sh.dur; Hb.setMood("gold"); Hb.focus(V(0, 0, 2), 8);
      // every dark square lights up, and white pegs rain into all of them: half the board, every ship touched
      const hf = wordAt(sh, "s10", /^half/i, 0.6), lit = sm(hf - 0.3, hf + 0.1, lt);
      Hb.chalk.draw(1, Math.round(lit * 4) / 4);
      const order = Hb.chalk.order, n = Math.floor(sm(0.05, D * 0.85, lt) * order.length);
      order.slice(0, n).forEach(([i, j], q) => { const hit = ADM_CELLS.some((c) => c.some(([a, b]) => a === i && b === j)); Hb.peg("girlTarget", i, j, hit, q === n - 1 ? 0.12 : 0); });
      const c = cell("girlTarget", 4.5, 4.5), k = ease(clamp(lt / D));
      topCam(cam, c, lerp(2.6, 2.9, k), lerp(0, 0.12, k));
      P(girl, { pos: GP, dir: -1, expr: "smile", armA: [0.5, 0.4] });
      return { post: POST({ dof: dofTo(c, 0.0008, 0.01) }), capY: H * 0.8 };
    },

    // 12. The next summer, the admiral sat down with a piece of chalk.
    next(lt, sh) {
      const cam = use(Hb), D = sh.dur, k = ease(clamp(lt / D)); Hb.setMood("gold", { rot: 0.4 }); Hb.focus(V(0, 0, 2), 10);
      const sd = wordAt(sh, "s11", /^sat/i, 0.45), ck = wordAt(sh, "s11", /^chalk/i, 0.85);
      // he walks up to his end of the table and sets to work with the chalk; she has the cup now
      const w = sm(0, sd, lt), pos = V(lerp(-2.9, AP.x, w), 0, lerp(-1.2, AP.z, w));
      P(admHi, { pos, dir: 1, expr: lt > ck - 0.2 ? "determined" : "neutral", walk: lt * 1.8 * (1 - w), amt: 1 - w, props: { B: "chalk" }, armB: lt > ck - 0.3 ? [lerp(0.8, 2.2, sm(ck - 0.3, ck, lt)), 0.1] : [0.5, 0.4], armA: [0.4, 0.5] });
      if (lt > ck) kit.sparkle(admHi.group.position.clone().add(V(0.4, 1.55, 0)), lt, sm(ck, ck + 0.3, lt), 70);
      P(girl, { pos: GP, dir: -1, expr: "smug", props: { B: "goblet" }, armB: [1.2, 1.4], armA: [0.4, 0.4] }); Hb.props.cup.visible = false;
      crowdAll((i) => ({ expr: lt > ck ? "surprised" : "smile" }), lt);
      Hb.chalkAdm.draw(sm(ck + 0.2, D + 1.5, lt) * 0.3);
      aim(cam, V(lerp(-0.6, -0.9, k), lerp(1.75, 1.6, k), lerp(6.2, 4.6, k)), V(lerp(-1.6, -1.6, k), 1.05, 2.1), 40); hand(cam, 0.012, lt);
      return { post: POST({ dof: dofTo(head(admHi), 0.0012, 0.011) }), capY: H * 0.76 };
    },

    // 13. And only searched the dark squares. (the first shot again)
    loop(lt, sh) { return pegShot(lt, sh, { last: true }); },
  };
  const XF = { harbour: 0.4, rules: 0.35, chalk: 0.35, sunset: 0.6, why1: 0.5, next: 0.5, loop: 0.45 };
  for (const key of Object.keys(SH)) { const f = SH[key]; SH[key] = (lt, sh, t) => { Hb.tick(t); return f(lt, sh, t); }; }
  const r0 = kit.makeRoute(SH, { CAPY: { hook: 0.42, loop: 0.42 }, cta: { at: (a, b, wt) => ({ freeText: "HIDE YOUR FLEET. HUNT THEIRS.", chips: [["SEA BATTLE", "#3ec5ff"]], tFree: wt(a, /^hide/i), genres: [wt(a, /^sea/i)], t18: wt(a, /^free/i), tPc: b.t + b.edur - 0.5 }) } });
  const route = (sh, lt, t) => { const r = r0(sh, lt, t); if (r.state) Object.assign(r.state, { capMax: 3, capLower: false, capHot: false, capSize: 100 }); return r; };
  route.sets = r0.sets; route.xfade = (sh) => XF[sh.id] || 0;
  return route;
}
