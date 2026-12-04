// ONE BARK. A scruffy shelter dog barks every single time somebody tells a lie, and Sam, the new kid, takes him home.
// The mayor ("never missed a day of work"), the teacher ("the test will be easy"), the bully ("I didn't take
// anybody's lunch"), Gus ("baked fresh this morning"): bark, bark, bark, bark bark bark. The town is scared of one
// little dog, so the mayor calls a meeting to ban him: "Do you want this dog gone?" Everybody says yes, and the dog
// barks and barks, because every single one of them is lying (they've all got a treat for him behind their backs).
// That night Sam tells his mom the new town is fine, he's fine, and for the first time the dog barks at Sam. She
// hugs him. Next morning the bully is at the door: "I don't want to be your friend or anything." Bark.
// Flat 2D cartoon people (src/sets/toon2d.js) in 3D sets: the town (src/sets/town.js), the classroom
// (src/sets/school.js), Gus's diner (src/sets/diner.js).
import * as THREE from "three";
import { createTown, signTex } from "../../sets/town.js";
import { createSchool } from "../../sets/school.js";
import { createDiner } from "../../sets/diner.js";
import { makeToon, PEOPLE, DOG, townsperson, bubble } from "../../sets/toon2d.js";
import { createCta } from "../../sets/cta.js";
import { V, clamp, lerp, ease, aim, hand, canvas, ctex } from "../../sets/kit.js";

const W = 1080, H = 1920, TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const headTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

// "BARK!" in big comic letters with a burst behind it, popping in at screen point (x, y); k = 0..1 of its life
function barkFx(g, x, y, k, { size = 150, text = "BARK!", rot = -0.12, col = "#ffd23d" } = {}) {
  if (k <= 0 || k >= 1) return;
  const pop = k < 0.18 ? 0.4 + (k / 0.18) * 0.8 : 1.2 - Math.min(0.2, (k - 0.18) * 0.6), a = k > 0.8 ? (1 - k) / 0.2 : 1;
  g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.scale(pop, pop);
  g.fillStyle = "#ffffff"; g.strokeStyle = "#2a1d2c"; g.lineWidth = 10; g.lineJoin = "round"; g.beginPath();
  for (let i = 0; i < 28; i++) { const a2 = (i / 28) * TAU, r = (i % 2 ? 0.62 : 1) * size * 1.55; g.lineTo(Math.cos(a2) * r * 1.25, Math.sin(a2) * r * 0.85); }
  g.closePath(); g.fill(); g.stroke();
  g.font = `400 ${size}px 'Luckiest Guy', Nunito, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = size * 0.16; g.strokeStyle = "#2a1d2c"; g.strokeText(text, 0, size * 0.06); g.fillStyle = col; g.fillText(text, 0, size * 0.06);
  g.restore();
}

export async function makeShots(renderer, tl) {
  const T = await createTown(renderer), S = await createSchool(renderer), D = await createDiner(renderer), cta = createCta();
  T.folk.forEach((f) => (f.root.visible = false)); Object.values(T.cast).forEach((f) => (f.root.visible = false));
  T.truck.visible = false; T.setClock && T.setClock(10, 10);
  T.lamps.forEach((l) => { if (Math.abs(l.position.x + 14) < 0.6 && l.position.z > 0) l.visible = false; });   // the lamp in front of Sam's porch
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordAt = (sh, id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t - sh.t0 : sh.dur * frac; };

  // ------------------------------------------------------------------ the people
  const all = [];
  const mk = (spec, scene) => { const c = makeToon(spec); scene.add(c.root); c.root.visible = false; all.push(c); return c; };
  const SAM = { h: 1.28, headR: 0.26, sw: 0.18, ww: 0.16, hw: 0.17, belly: 0, skin: "#e9b48e", hair: "curly", hairC: "#3a2418", shirt: "#3a8ee8", stripes: "#2a6ec8", pants: "#4a4a58", shoes: "#e83a4a", cheeks: true, sleeves: "short", freckles: true };
  const BULLY = PEOPLE.bully, MOM = { ...PEOPLE.mom, hair: "curly", hairC: "#3a2418", skin: "#e9b48e", shirt: "#4ac86a" };
  const BISCUIT = { ...DOG, coat: "#c89a6a", patch: "#f4e6d0" };
  const lady = { ...townsperson(5), hat: "bucket", hatC: "#ff5ab0", hair: "bob", lashes: true, mustache: null, glasses: false };
  const kidSpec = (k) => ({ ...townsperson(k * 3 + 31), h: 1.18 + (k % 3) * 0.08, belly: 0, mustache: null, hat: null, stripes: null });
  // the town
  const sam = mk(SAM, T.scene), dog = mk(BISCUIT, T.scene), mayor = mk("mayor", T.scene), mom = mk(MOM, T.scene), bullyT = mk(BULLY, T.scene);
  const ladyT = mk(lady, T.scene), sheriff = mk("sheriff", T.scene), gusT = mk({ ...PEOPLE.gus, apron: "#ffffff" }, T.scene), teacherT = mk("teacher", T.scene);
  const walkers = Array.from({ length: 18 }, (_, i) => mk(townsperson(i + 40), T.scene));
  // school
  const samS = mk(SAM, S.scene), dogS = mk(BISCUIT, S.scene), teacher = mk("teacher", S.scene), bully = mk(BULLY, S.scene);
  const kids = [0, 1, 2, 4, 5, 6, 7].map((i, k) => mk(kidSpec(k), S.scene)), victim = mk({ ...kidSpec(9), h: 1.12, hair: "puffs", lashes: true, shirt: "#f2c23a" }, S.scene);
  // diner
  const samD = mk(SAM, D.scene), dogD = mk(BISCUIT, D.scene), gus = mk("gus", D.scene), diners = Array.from({ length: 3 }, (_, i) => mk(townsperson(i + 12), D.scene));

  let cam = T.camera, tt = 0, queue = [], draws = [];
  const P = (c, o) => { c.root.visible = true; queue.push([c, { t: tt, ...o }]); return c; };
  const walkTo = (a, b, k, stride = 0.55) => { const p = a.clone().lerp(b, clamp(k)); return { pos: p, heading: headTo(a, b), walk: (a.distanceTo(b) * clamp(k)) / stride, amt: k > 0 && k < 1 ? 1 : 0 }; };
  const toScreen = (v) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  const dof = (focus, aperture = 0.0007, maxblur = 0.008) => ({ dof: { focus, aperture, maxblur } });
  const dofTo = (v, aperture = 0.0007) => dof(cam.position.distanceTo(v), aperture);
  // overlays, drawn after the cards are posed (so heads are where they are this frame)
  const say = (c, text, a, o = {}) => draws.push((g) => { const h = c.headWorld().add(V(0, (o.up ?? 0.36) * (c.spec.h > 1.5 ? 1 : 0.8), 0)), [x, y] = toScreen(h); bubble(g, text, x + (o.dx ?? 0), y, { a, size: o.size ?? 64, tail: o.tail ?? 1 }); });
  const barkAt = (c, k, o = {}) => draws.push((g) => { const h = c.headWorld().add(V(0, o.up ?? 0.25, 0)), [x, y] = toScreen(h); barkFx(g, x + (o.dx ?? 0), y - (o.dy ?? 170), k, o); });
  const popIn = (lt, a, b = a + 1.6) => clamp((lt - a) / 0.15) * clamp((b - lt) / 0.2);
  // a bark at time tb: jaw open for 0.3 s, "BARK!" for 0.75 s
  const barkK = (lt, tb) => { const u = lt - tb; return u < 0 ? 0 : u < 0.08 ? u / 0.08 : u < 0.3 ? 1 : Math.max(0, 1 - (u - 0.3) / 0.12); };
  const barkTxt = (lt, tb, len = 0.75) => clamp((lt - tb) / len, 0, 1) * (lt >= tb ? 1 : 0);

  // ------------------------------------------------------------------ the leash (a rope from Sam's hand to the collar)
  const leashM = new THREE.MeshStandardMaterial({ color: 0xe83a4a, roughness: 0.6 });
  const leash = new THREE.Mesh(new THREE.BufferGeometry(), leashM); leash.castShadow = true; T.scene.add(leash); leash.visible = false;
  const setLeash = (a, b) => { const m = a.clone().lerp(b, 0.5); m.y = Math.min(a.y, b.y) - 0.12; leash.geometry.dispose(); leash.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 16, 0.012, 6); leash.visible = true; };

  // ------------------------------------------------------------------ props in the town
  const Y = 0.15, ROAD = 0.02;
  // the animal shelter: a sign over the blue house's door
  const shelterSign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), new THREE.MeshStandardMaterial({ map: signTex("ANIMAL SHELTER", { bg: "#3a7a4a", border: "#ffe7a8", px: 110 }), roughness: 0.6 }));
  shelterSign.position.set(5, 2.85, 6.05); shelterSign.rotation.y = Math.PI; T.scene.add(shelterSign);
  // the meeting poster (on a board on the town hall's lawn)
  const posterC = canvas(768, 1024), pg = posterC.getContext("2d"), posterT = ctex(posterC);
  { pg.fillStyle = "#fbf3dc"; pg.fillRect(0, 0, 768, 1024); pg.strokeStyle = "#2a1d2c"; pg.lineWidth = 14; pg.strokeRect(20, 20, 728, 984);
    pg.fillStyle = "#c8323a"; pg.font = "900 92px Nunito"; pg.textAlign = "center"; pg.fillText("TOWN", 384, 150); pg.fillText("MEETING", 384, 250);
    pg.fillStyle = "#2a1d2c"; pg.font = "900 64px Nunito"; pg.fillText("TONIGHT · 7 PM", 384, 340);
    // a dog, crossed out
    pg.save(); pg.translate(384, 600); pg.fillStyle = "#c89a6a"; pg.strokeStyle = "#2a1d2c"; pg.lineWidth = 10;
    pg.beginPath(); pg.ellipse(-30, 30, 150, 80, 0, 0, TAU); pg.fill(); pg.stroke(); pg.beginPath(); pg.ellipse(120, -60, 80, 72, 0, 0, TAU); pg.fill(); pg.stroke();
    pg.fillStyle = "#8a6a4a"; pg.beginPath(); pg.ellipse(80, -40, 28, 60, 0.4, 0, TAU); pg.fill(); pg.stroke(); pg.fillStyle = "#2a1d2c"; pg.beginPath(); pg.arc(150, -75, 10, 0, TAU); pg.fill(); pg.beginPath(); pg.arc(200, -50, 14, 0, TAU); pg.fill();
    for (const x of [-120, -60, 40, 90]) { pg.fillStyle = "#c89a6a"; pg.fillRect(x, 80, 26, 90); pg.strokeRect(x, 80, 26, 90); }
    pg.strokeStyle = "#e83a4a"; pg.lineWidth = 34; pg.beginPath(); pg.arc(10, 10, 250, 0, TAU); pg.stroke(); pg.beginPath(); pg.moveTo(-175, -175); pg.lineTo(195, 195); pg.stroke(); pg.restore();
    pg.fillStyle = "#c8323a"; pg.font = "900 100px Nunito"; pg.fillText("BAN THE DOG!", 384, 960); posterT.needsUpdate = true; }
  const board = new THREE.Group(); T.scene.add(board);
  board.add(new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.8, 0.08), new THREE.MeshStandardMaterial({ color: 0x7a5232, roughness: 0.8 }))); board.children[0].position.y = 1.55;
  for (const x of [-0.55, 0.55]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 0.08), new THREE.MeshStandardMaterial({ color: 0x5a3a22 })); l.position.set(x, 0.75, 0); board.add(l); }
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.5), new THREE.MeshStandardMaterial({ map: posterT, roughness: 0.85 })); poster.position.set(0, 1.55, 0.05); board.add(poster);
  board.children.forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
  board.position.set(27.2, 0.03, 4.2); board.rotation.y = -Math.PI / 2 + 0.35;
  // the mayor's podium on the town hall steps
  const podium = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.05, 0.5), new THREE.MeshStandardMaterial({ color: 0x6a3a22, roughness: 0.6 })); podium.castShadow = true; podium.position.set(30.0, 0.6 + 0.52, 0); T.scene.add(podium);
  const podSign = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), new THREE.MeshStandardMaterial({ map: signTex("MAYOR", { bg: "#6b3fa0", border: "#ffd23d", px: 120 }), roughness: 0.6 })); podSign.position.set(29.64, 1.35, 0); podSign.rotation.y = -Math.PI / 2; T.scene.add(podSign);

  // ------------------------------------------------------------------ moods
  const day = (x = -6, z = 0) => { cam = T.camera; T.setMood("day"); T.focus(x, z, 22); T.lights({ all: 0.25 }); T.scene.environmentIntensity = 0.9; };
  const dusk = (x = -14, z = 4, o = {}) => { cam = T.camera; T.setMood("dusk"); T.focus(x, z, 16); T.lights({ windows: { grandma: 1, houseSW: 0.8, diner: 0.9, bakery: 0.5, houseS: 0.6 }, lampsOn: 1, near: V(x, 0, z), hall: o.hall ?? null }); };
  const room = () => { cam = S.camera; S.setDust(tt * 0.3); if (S._b !== 1) { S._b = 1; S.drawBoard([{ t: "POP QUIZ", x: 120, y: 70, px: 130 }, { t: "20 questions", x: 140, y: 280 }, { t: "No talking!", x: 140, y: 400 }, { t: "Thu.", x: 1760, y: 70, px: 90 }]); } S.setClock(9, 5, 0); };
  const diner = () => { cam = D.camera; D.light({ mood: "day", t: tt }); return { exposure: 0.88, bloom: { strength: 0.3 } }; };
  // the classroom: kids at their desks; Sam sits at desk 3 and the dog sits on the chair next to him (desk 4)
  const SEATS = [0, 1, 2, 5, 6, 7, 8];
  const classPose = (o = {}) => kids.forEach((c, k) => { const d = S.desks[SEATS[k]]; if (o.skip && o.skip.includes(k)) return;
    P(c, { pos: d.seat, heading: Math.PI + Math.sin(k * 2.1) * 0.25, sit: 1, seatH: 0.46, t: tt + k, expr: o.expr ? o.expr[k % o.expr.length] : ["neutral", "bored", "happy", "sleepy", "neutral", "surprised", "neutral"][k], armA: [0.7, 1, 1.6], armB: [0.7, 1, 1.5], look: o.look || [Math.sin(k) * 0.5, 0.2] }); });
  const SSEAT = S.desks[3].seat, DSEAT = S.desks[4].seat;
  // the diner: Sam and the dog on stools, Gus behind the counter with a pie
  const STOOL = (i) => V(D.stools[i].position.x, 0, D.stools[i].position.z);
  const GUS = V(-1.5, 0, D.cZ - 0.75);

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. this dog barks every single time someone tells a lie (a lady in a bad hat; "I LOVE it!"; BARK)
    hook(lt, s) {
      day(-15, -4); const tb = Math.max(1.6, wordAt(s, "h1", /^lie/i, 0.8) - 0.05);
      const L = V(-15.1, Y, -5.0), M = V(-14.1, Y, -5.0), Sm = V(-12.6, Y, -4.75), Dg = V(-14.45, Y, -3.65);
      const bk = barkK(lt, tb);
      P(ladyT, { pos: L, heading: headTo(L, M) + 0.5, expr: lt > tb ? "shocked" : "happy", armA: lt < tb ? [2.5, 0.2, 1.4] : [1.4, 1, 2.2], look: [0.4, 0.1], jump: lt > tb && lt < tb + 0.3 ? 0.08 : 0 });
      P(walkers[0], { pos: M, heading: headTo(M, L) - 0.5, expr: lt > tb ? "shocked" : "grin", armA: lt < tb ? [1.4, 0.8, 0.3] : [2.6, 0.3, 0.6], look: [-0.5, 0.1], jump: lt > tb && lt < tb + 0.3 ? 0.12 : 0 });
      P(sam, { pos: Sm, heading: headTo(Sm, L), expr: lt > tb ? "surprised" : "neutral", look: [-0.6, 0], armA: [0.9, 1, 0.8] });
      P(dog, { pos: Dg, heading: headTo(Dg, M), sit: lt < tb - 0.1 ? 1 : 0.4, expr: lt < tb ? "suspicious" : "neutral", bark: bk, wag: 6 });
      walkers.slice(1, 7).forEach((c, i) => { const x = -22 + i * 2.6; P(c, { pos: V(x + lt * (i % 2 ? 0.9 : -0.9), Y, i % 2 ? -5.6 : 5.3), heading: i % 2 ? Math.PI / 2 : -Math.PI / 2, walk: lt * 1.7 + i, amt: 1, t: tt + i }); });
      if (lt > 0.25) say(ladyT, "Do you like my hat?", popIn(lt, 0.25, 1.4), { size: 56, tail: -1, dx: 40 });
      if (lt > 1.35) say(walkers[0], "I LOVE it!", popIn(lt, 1.35, tb + 0.05), { size: 64 });
      barkAt(dog, barkTxt(lt, tb, 1.1), { size: 150, dy: 330 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-14.55, -14.6, k), lerp(0.75, 0.8, k), lerp(-0.4, -0.7, k)), V(-14.6, 0.95, -4.8), lerp(52, 48, k)); hand(cam, 0.006, lt);
      if (lt > tb && lt < tb + 0.25) { cam.position.x += Math.sin(lt * 90) * 0.02; }
      return { set: T, post: dofTo(V(-14.4, 0.9, -4.8), 0.0003) };
    },
    // 2. and this whole town is full of liars (bubbles pop up all over the street)
    hook2(lt, s) {
      day(-12, 0);
      const Dg = V(-11.2, ROAD, 1.0);
      P(dog, { pos: Dg, heading: headTo(Dg, V(-11.2, 0, -4)), sit: 1, expr: "suspicious", look: [Math.sin(lt * 2.2), 0], wag: 3 });
      P(sam, { pos: V(-10.5, ROAD, 1.35), heading: Math.PI + 0.4, expr: "worried", look: [0.4, 0.3], armA: [0.9, 1, 0.8] });
      const spots = [[-14.2, -5.0], [-11.6, -5.4], [-9.0, -4.9], [-13.0, 5.3], [-8.6, 5.5], [-15.8, 5.2]];
      walkers.slice(0, 6).forEach((c, i) => { const [x, z] = spots[i]; P(c, { pos: V(x, Y, z), heading: z < 0 ? Math.PI * 0.1 * (i - 1) : Math.PI + 0.2, expr: ["grin", "happy", "smug", "grin", "happy", "smug"][i], t: tt + i * 1.3, armA: i % 2 ? [2.0, 0.6, 0.4] : undefined }); });
      const lies = ["I'm 29!", "My dog ate it!", "I'm on a diet!", "Nice haircut!"], at = [0.15, 0.55, 0.95, 1.3];
      lies.forEach((txt, i) => { if (lt > at[i]) say(walkers[[0, 1, 2, 3][i]], txt, popIn(lt, at[i], s.dur), { size: 50, tail: i % 2 ? -1 : 1 }); });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(-11.5, lerp(0.75, 0.95, k), lerp(3.0, 3.4, k)), V(-11.6, lerp(1.0, 1.5, k), -1.5), lerp(52, 56, k));
      return { set: T, post: {} };
    },
    // 3. Sam got him from the shelter; nobody else wanted him (they said he barked at everyone)
    adopt(lt, s) {
      day(4, 4); const t2 = s.L("s2");
      const a = V(5.0, Y, 6.2), b = V(4.0, Y, 4.6), k1 = clamp(lt / Math.max(1, t2 - 0.2));
      const w = walkTo(a, b, k1, 0.45), dg = w.pos.clone().add(V(-0.55, 0, -0.25)); dg.y = Y;
      const pass = V(lerp(7.2, 5.2, clamp((lt - t2 + 0.6) / 1.4)), Y, 4.3), tb = t2 + 0.9;
      P(sam, { ...w, heading: k1 >= 1 ? headTo(b, V(2, 0, 4.2)) : w.heading, expr: lt > tb ? "worried" : "happy", armA: [0.75, 0.6, 0.2] });
      P(dog, { pos: dg, heading: lt > t2 ? headTo(dg, pass) : w.heading, walk: w.walk * 1.4, amt: w.amt, expr: lt > t2 ? "suspicious" : "happy", bark: barkK(lt, tb), wag: 10 });
      if (lt > t2 - 0.6) { P(walkers[3], { pos: pass, heading: lt < tb ? -Math.PI / 2 + 0.6 : Math.PI / 2, walk: lt * 1.8, amt: lt < tb - 0.2 ? 1 : 0, expr: lt > tb ? "shocked" : "grin", jump: lt > tb && lt < tb + 0.35 ? 0.18 : 0, armA: lt > tb ? [2.8, 0.2, 0.5] : undefined });
        if (lt > t2 - 0.1) say(walkers[3], "Cute dog!", popIn(lt, t2 - 0.1, tb + 0.1), { size: 58 }); }
      barkAt(dog, barkTxt(lt, tb), { size: 120, dy: 260 });
      const hp = sam.root.position.clone().add(V(-0.18, 0.62, 0)); setLeash(hp, dg.clone().add(V(0.25, 0.48, 0)));
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(3.6, 3.4, k), 1.3, lerp(0.2, 0.5, k)), V(lerp(4.9, 4.5, k), 1.75, 5.4), 52);
      return { set: T, post: dofTo(V(4.2, 0.9, 4.9), 0.0004) };
    },
    // 4. then Sam figured out why (a squint; the dog squints back)
    why(lt, s) {
      day(3, 4); const Sm = V(3.4, Y, 4.75), Dg = V(2.75, Y, 4.6);
      P(sam, { pos: Sm, heading: headTo(Sm, Dg), crouch: 0.6, expr: lt > s.dur * 0.35 ? "suspicious" : "neutral", look: [-0.6, -0.4], armA: [0.9, 1, 1.2] });
      P(dog, { pos: Dg, heading: headTo(Dg, Sm), sit: 1, expr: lt > s.dur * 0.5 ? "suspicious" : "neutral", headTilt: lt > s.dur * 0.25 ? 0.3 : 0, wag: 4 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(3.05, 0.8, lerp(1.8, 2.05, k)), V(3.07, 0.62, 4.7), 46);
      return { set: T, post: dofTo(V(3.05, 0.6, 4.7), 0.0008) };
    },
    // 5. the mayor told the whole town he'd never missed a day of work (on the town hall steps)
    mayor(lt, s) {
      day(28, 0); const M = V(30.15, 0.6, 0.0);
      P(mayor, { pos: M, heading: -Math.PI / 2, expr: "happy", armA: [lerp(1.6, 2.7, sm(0.4, 0.9, lt)), 0.5, 0.3], armB: [1.0, 1, 1.3], talk: (Math.sin(lt * 14) + 1) / 2 * (lt < s.dur - 0.3 ? 1 : 0) });
      crowd(lt, "listen");
      if (lt > s.dur * 0.45) say(mayor, "NEVER missed a day!", popIn(lt, s.dur * 0.45, s.dur + 1), { size: 54, tail: -1 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(22.0, 22.8, k), lerp(2.7, 2.6, k), lerp(-1.0, -0.6, k)), V(30, 1.55, 0), lerp(32, 26, k));
      return { set: T, post: dofTo(M, 0.0003) };
    },
    // 6. BARK. (the crowd turns; the mayor's smile drops)
    mayorbark(lt, s) {
      day(28, 0); const M = V(30.15, 0.6, 0.0), Dg = V(27.0, 0.03, 0.15), tb = 0.08;
      if (lt < 0.75) {
        P(dog, { pos: Dg, heading: Math.PI / 2, sit: 0.3, bark: barkK(lt, tb), expr: "neutral", wag: 8 }); P(sam, { pos: V(26.7, 0.03, -0.5), heading: Math.PI / 2, expr: "surprised", look: [-0.5, -0.4] });
        crowd(lt, "listen", { only: [0, 1, 2] });
        barkAt(dog, barkTxt(lt, tb, 0.8), { size: 150, dy: 280 });
        aim(cam, V(27.55, 0.55, 1.95), V(27.05, 0.5, 0.15), 44);
        return { set: T, post: dofTo(Dg, 0.0006) };
      }
      P(mayor, { pos: M, heading: -Math.PI / 2, expr: "shocked", armA: [2.7, 0.5, 0.3], armB: [1.0, 1, 1.3], look: [-0.2, -0.4] });
      crowd(lt, "gasp");
      aim(cam, V(27.9, 1.7, 0.35), V(30.15, 1.6, 0.0), 40);
      return { set: T, post: dofTo(M.clone().setY(1.7), 0.0006) };
    },
    // 7. the teacher said the test would be easy (the dog has his own desk)
    teacher(lt, s) {
      room(); classPose({ expr: ["worried", "sad", "worried", "neutral", "worried", "sad", "worried"] });
      P(teacher, { pos: V(0.6, 0, -4.2), heading: 0.15, expr: "happy", armA: [1.9, 0.6, 0.6], armB: [0.4, 0.3, 0.8], props: { B: "note" }, talk: (Math.sin(lt * 13) + 1) / 2 });
      P(samS, { pos: SSEAT, heading: Math.PI, sit: 1, seatH: 0.46, expr: "worried", armA: [0.8, 1, 1.4], armB: [0.8, 1, 1.4] });
      P(dogS, { pos: DSEAT.clone().add(V(0, 0.46, 0)), heading: Math.PI, sit: 1, expr: "suspicious", noShadow: true });
      if (lt > s.dur * 0.4) say(teacher, "Super EASY!", popIn(lt, s.dur * 0.4, s.dur + 1), { size: 60 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-0.4, -0.2, k), 1.55, lerp(3.4, 3.0, k)), V(0.4, 1.25, -3.4), 46);
      return { set: S, post: {} };
    },
    // 8. BARK.
    teacherbark(lt, s) {
      room(); const tb = 0.08;
      if (lt < 0.75) {
        classPose(); P(samS, { pos: SSEAT, heading: Math.PI, sit: 1, seatH: 0.46, expr: "surprised", look: [1, -0.2] });
        P(dogS, { pos: DSEAT.clone().add(V(0, 0.46, 0)), heading: Math.PI - 0.6, sit: 1, bark: barkK(lt, tb), noShadow: true });
        barkAt(dogS, barkTxt(lt, tb, 0.8), { size: 150, dy: 260 });
        aim(cam, V(0.8, 1.15, -0.8), V(0.0, 0.9, 1.2), 44);
        return { set: S, post: dofTo(DSEAT.clone().setY(0.9), 0.0006) };
      }
      classPose({ expr: ["shocked", "angry", "shocked"], look: [0, 0.6] });
      P(teacher, { pos: V(0.6, 0, -4.2), heading: 0.1, expr: "worried", armA: [1.2, 1, 2.0], armB: [0.4, 0.3, 0.8], props: { B: "note" }, look: [-0.3, -0.3] });
      aim(cam, V(0.3, 1.45, -1.9), V(0.6, 1.3, -4.2), 40);
      return { set: S, post: dofTo(V(0.6, 1.3, -4.2), 0.0006) };
    },
    // 9. the bully said he didn't take anybody's lunch (a lunchbox behind his back)
    bully(lt, s) {
      room(); classPose({ skip: [3, 4] });
      const B = V(2.05, 0, 2.2), Vc = V(1.0, 0, 1.85);
      P(bully, { pos: B, heading: headTo(B, Vc) - 0.25, expr: "smug", look: [0.3, 0.1], armA: [0.3, -0.9, 1.4], armB: [0.3, -0.9, 1.4], props: { B: "lunchbox" } });
      P(victim, { pos: Vc, heading: headTo(Vc, B), expr: "sad", armA: [1.1, 1, 1.9], look: [-0.5, 0.2] });
      P(dogS, { pos: V(1.1, 0, 3.1), heading: headTo(V(1.1, 0, 3.1), B), sit: 1, expr: "suspicious" });
      if (lt > s.dur * 0.45) say(bully, "Wasn't me.", popIn(lt, s.dur * 0.45, s.dur + 1), { size: 60, tail: -1 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(1.7, 1.6, k), 1.15, lerp(4.7, 4.5, k)), V(1.55, 0.85, 2.0), 52);
      return { set: S, post: dofTo(V(1.5, 0.9, 1.9), 0.0004) };
    },
    // 10. BARK. (the lunchbox drops)
    bullybark(lt, s) {
      room(); classPose({ skip: [3, 4] }); const tb = 0.08, drop = sm(0.25, 0.5, lt);
      const B = V(2.05, 0, 2.2), Vc = V(1.0, 0, 1.85);
      P(bully, { pos: B, heading: headTo(B, Vc) - 0.25, expr: lt > 0.2 ? "shocked" : "smug", jump: lt > 0.15 && lt < 0.4 ? 0.1 : 0, armA: lt > 0.2 ? [2.6, 0.3, 0.6] : [0.3, -0.9, 1.4], armB: lt > 0.2 ? [2.4, 0.3, 0.5] : [0.3, -0.9, 1.4], props: lt > 0.2 ? {} : { B: "lunchbox" } });
      P(victim, { pos: Vc, heading: headTo(Vc, B), expr: drop > 0.5 ? "amazed" : "sad", armA: [1.1, 1, 1.9], look: [-0.5, -0.4] });
      P(dogS, { pos: V(1.1, 0, 3.1), heading: headTo(V(1.1, 0, 3.1), B), sit: 0.3, bark: barkK(lt, tb) });
      lunch.visible = lt > 0.2; lunch.position.set(2.3, lerp(0.75, 0.09, drop) + Math.abs(Math.sin(drop * 9)) * 0.04 * (1 - drop), 2.2); lunch.rotation.set(drop * 1.6, 0.3, drop * 0.4);
      barkAt(dogS, barkTxt(lt, tb, 0.8), { size: 140, dy: 260 });
      aim(cam, V(1.6, 1.15, 4.5), V(1.55, 0.8, 2.0), 52);
      return { set: S, post: dofTo(V(1.5, 0.9, 1.9), 0.0004) };
    },
    // 11. Gus said his pie was baked fresh this morning
    gus(lt, s) {
      diner();
      P(gus, { pos: GUS, heading: 0.15, expr: "happy", props: { A: "pie" }, armA: [1.3, 1, 0.6], armB: [0.5, 0.6, 0.8], talk: (Math.sin(lt * 13) + 1) / 2 * 0.8 });
      P(samD, { pos: STOOL(3), heading: Math.PI, sit: 1, seatH: 0.72, expr: "happy", armA: [1.0, 1, 1.2] });
      P(dogD, { pos: STOOL(2).add(V(0, 0.72, 0)), heading: Math.PI, sit: 1, expr: "suspicious", noShadow: true });
      diners.forEach((c, i) => P(c, { pos: STOOL(4 + i), heading: Math.PI + 0.3, sit: 1, seatH: 0.72, expr: "neutral", t: tt + i, armA: [1.0, 1, 1.3] }));
      if (lt > s.dur * 0.45) say(gus, "Fresh today!", popIn(lt, s.dur * 0.45, s.dur + 1), { size: 60, tail: -1 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(-1.5, lerp(1.6, 1.55, k), lerp(1.5, 1.2, k)), V(-1.5, 1.3, D.cZ - 0.75), 50);
      return { set: D, exposure: 0.88, bloom: { strength: 0.3 }, post: dofTo(V(-1.6, 1.2, D.cZ - 0.3), 0.0003) };
    },
    // 12. BARK. BARK. BARK. (Gus sweats; the pie goes back under the counter)
    gusbark(lt, s) {
      diner(); const tbs = [0.08, 0.55, 1.02], bk = Math.max(...tbs.map((b) => barkK(lt, b)));
      P(gus, { pos: GUS, heading: 0.15, expr: lt > 0.7 ? "worried" : "shocked", props: lt < 1.2 ? { A: "pie" } : {}, armA: lt < 1.2 ? [lerp(1.3, 0.6, sm(0.9, 1.2, lt)), 1, 0.6] : [0.4, -0.3, 0.6], armB: [1.6, 1, 2.2], tear: lt > 0.6, look: [0.3, -0.2] });
      P(samD, { pos: STOOL(3), heading: Math.PI, sit: 1, seatH: 0.72, expr: "surprised", look: [-0.6, -0.2] });
      P(dogD, { pos: STOOL(2).add(V(0, 0.72, 0)), heading: Math.PI - 0.3, sit: 0.5, bark: bk, noShadow: true });
      tbs.forEach((b, i) => barkAt(dogD, barkTxt(lt, b, 0.9), { size: 120, dy: 220 + i * 190, dx: (i - 1) * 140, rot: -0.15 + i * 0.12 }));
      aim(cam, V(-1.65, 1.45, 0.75), V(-1.6, 1.2, D.cZ - 0.5), 52);
      return { set: D, exposure: 0.88, bloom: { strength: 0.3 }, post: dofTo(V(-1.8, 1.1, D.cZ), 0.0003) };
    },
    // 13. pretty soon the whole town was scared of one little dog (people cross the street, hide behind a lamp post)
    scared(lt, s) {
      day(-9, 3); const k = clamp(lt / s.dur), a = V(-4, Y, 4.75), b = V(-10.5, Y, 4.75), w = walkTo(a, b, k, 0.45);
      P(sam, { ...w, expr: "sad", look: [0.6, 0] });
      const dg = w.pos.clone().add(V(-0.45, 0, -0.45)); P(dog, { pos: dg, heading: w.heading, walk: w.walk * 1.4, amt: 1, expr: "happy", wag: 10 });
      setLeash(sam.root.position.clone().add(V(-0.1, 0.62, -0.12)), dg.clone().add(V(-0.25, 0.48, 0)));
      // the people: a man ducks behind a lamp post, a woman crosses the road, two shop people hide inside
      P(walkers[5], { pos: V(-11.0, Y, 4.35), heading: Math.PI / 2, expr: "scared", crouch: 0.3, look: [0.6, 0], armA: [1.6, 1, 2.2] });
      const cr = walkTo(V(-9.0, Y, 5.4), V(-8.2, ROAD, -1.5), clamp(lt / (s.dur * 0.9)), 0.6);
      P(ladyT, { ...cr, run: 1, expr: "scared", look: [0.5, 0], armA: [2.6, 0.3, 0.5] });
      P(walkers[6], { pos: V(-13.2, Y, 4.6), heading: Math.PI / 2 + 2.6, walk: lt * 2, amt: 1, run: 1, expr: "shocked", t: tt });
      P(sheriff, { pos: V(-7.6, Y, 5.95), heading: Math.PI + 0.4, expr: "worried", props: {}, armA: [1.6, 1, 2.0], armB: [1.5, 1, 2.2] });
      const kk = ease(k);
      aim(cam, V(lerp(-3.0, -7.2, kk), 1.4, 0.6), V(lerp(-5.5, -10.5, kk), 0.9, 4.8), 58);
      return { set: T, post: {} };
    },
    // 14. so the mayor called a town meeting, to ban him forever (the poster, then the mayor beside it)
    poster(lt, s) {
      day(27, 3); const k = ease(clamp(lt / s.dur)), ry = board.rotation.y, M = V(27.2 + Math.sin(ry) * 0.45 + Math.cos(ry) * 1.05, 0.03, 4.2 + Math.cos(ry) * 0.45 - Math.sin(ry) * 1.05);
      P(mayor, { pos: M, heading: ry, expr: "smug", armA: [1.7, 0.5, 0.4], props: { A: "note" }, look: [-0.4, 0] });
      const bp = V(27.2, 1.55, 4.2), f = V(Math.sin(board.rotation.y), 0, Math.cos(board.rotation.y));   // the way the board faces
      aim(cam, bp.clone().addScaledVector(f, lerp(2.3, 3.5, k)).add(V(0, lerp(0.05, 0.1, k), lerp(0.2, 0.9, k))), bp.clone().add(V(0, 0, lerp(0, 0.4, k))), lerp(40, 46, k));
      return { set: T, post: {} };
    },
    // 15. "Do you want this dog gone?" (dusk, the crowd in front of the town hall)
    meeting(lt, s) {
      dusk(28, 0, { hall: 1 }); T.lights({ windows: { grandma: 1 }, lampsOn: 1, near: V(28, 0, 0), hall: 1 });
      const M = V(30.3, 0.6, 0.0);
      P(mayor, { pos: M, heading: -Math.PI / 2, expr: "angry", armA: [1.5, 0.8, 0.3], armB: [1.0, 1, 1.3], talk: (Math.sin(lt * 14) + 1) / 2, tint: 0xffe0c0 });
      crowd(lt, "listen", { tint: 0xffd8c0 });
      P(sam, { pos: V(28.4, 0.03, -0.55), heading: Math.PI / 2, expr: "worried", tint: 0xffd8c0 });
      P(dog, { pos: V(28.55, 0.03, 0.05), heading: Math.PI / 2, sit: 1, expr: "worried", tint: 0xffd8c0 });
      if (lt > s.dur * 0.3) say(mayor, "Who wants him GONE?", popIn(lt, s.dur * 0.3, s.dur + 1), { size: 54, tail: -1 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(22.0, 23.0, k), lerp(2.6, 2.3, k), lerp(2.6, 2.0, k)), V(28.5, 1.1, 0), lerp(46, 40, k));
      return { set: T, exposure: 1.05, post: {} };
    },
    // 16. and the whole town said yes (every hand goes up)
    yes(lt, s) {
      dusk(28, 0); T.lights({ windows: { grandma: 1 }, lampsOn: 1, near: V(28, 0, 0), hall: 1 });
      crowd(lt, "yes", { tint: 0xffd8c0 });
      P(sam, { pos: V(28.4, 0.03, -0.55), heading: -Math.PI / 2, expr: "sad", tint: 0xffd8c0, look: [0, 0.3] });
      P(dog, { pos: V(28.55, 0.03, 0.05), heading: -Math.PI / 2, sit: 1, expr: "suspicious", tint: 0xffd8c0 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(29.6, 29.9, k), lerp(1.9, 2.1, k), lerp(1.4, 1.0, k)), V(25.5, 1.3, -0.3), 52);
      return { set: T, exposure: 1.05, post: {} };
    },
    // 17. the dog barked. and barked. and barked. (one bark per "barked")
    barkbark(lt, s) {
      dusk(28, 0); T.lights({ windows: { grandma: 1 }, lampsOn: 1, near: V(28, 0, 0), hall: 1 });
      const l = line("s16"), tbs = l.words.filter((w) => /^barked/i.test(w.w)).map((w) => w.t - s.t0 - 0.1), bk = Math.max(0, ...tbs.map((b) => barkK(lt, b)));
      const Dg = V(28.55, 0.03, 0.05);
      crowd(lt, tbs.filter((b) => lt > b).length >= 2 ? "guilty" : "yes", { tint: 0xffd8c0 });
      P(dog, { pos: Dg, heading: -Math.PI / 2 + Math.sin(lt * 3) * 0.6, sit: 0.2, bark: bk, tint: 0xffd8c0, wag: 10 });
      tbs.forEach((b, i) => barkAt(dog, barkTxt(lt, b, 0.85), { size: 110 + i * 20, dy: 240 + i * 120, dx: (i - 1) * 160, rot: -0.2 + i * 0.15 }));
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(27.2, 28.0, k), lerp(0.6, 1.5, k), lerp(1.35, 2.4, k)), V(lerp(28.5, 25.6, k), lerp(0.45, 1.2, k), lerp(0.05, -0.3, k)), lerp(44, 52, k));
      return { set: T, exposure: 1.05, post: {} };
    },
    // 18. every single one of them was lying: they loved him (treats come out from behind every back)
    liars(lt, s) {
      dusk(28, 0); T.lights({ windows: { grandma: 1 }, lampsOn: 1, near: V(28, 0, 0), hall: 1 });
      const rev = sm(s.dur * 0.38, s.dur * 0.55, lt);
      crowd(lt, rev > 0.5 ? "treats" : "guilty", { tint: 0xffd8c0 });
      const Dg = V(28.55, 0.03, 0.05);
      P(dog, { pos: Dg, heading: -Math.PI / 2, sit: rev > 0.5 ? 0 : 1, expr: rev > 0.5 ? "happy" : "suspicious", wag: rev > 0.5 ? 18 : 4, jump: rev > 0.5 ? Math.abs(Math.sin(lt * 7)) * 0.1 : 0, tint: 0xffd8c0 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(28.8, 29.0, k), 1.3, lerp(-2.8, -2.6, k)), V(26.2, 1.0, 0.3), 50);
      return { set: T, exposure: 1.05, post: {} };
    },
    // 19. so the dog stayed (the whole town petting him; even the mayor)
    stayed(lt, s) {
      dusk(28, 0); T.lights({ windows: { grandma: 1 }, lampsOn: 1, near: V(28, 0, 0), hall: 1 });
      const Dg = V(27.4, 0.03, 0.1);
      P(dog, { pos: Dg, heading: -Math.PI / 2 + 0.3, sit: 0, expr: "happy", wag: 18, tint: 0xffd8c0, props: {} });
      const ring = [[28.1, -0.5], [28.2, 0.55], [26.7, 0.75], [26.6, -0.6], [27.5, 1.1], [27.4, -1.0]];
      ring.forEach(([x, z], i) => { const p = V(x, 0.03, z); P(i === 0 ? mayor : i === 1 ? sam : walkers[i + 2], { pos: p, heading: headTo(p, Dg), crouch: 0.75, expr: i === 0 ? "shy" : "happy", armA: [1.0 + Math.sin(lt * 6 + i) * 0.15, 1, 0.4], tint: 0xffd8c0, t: tt + i }); });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(29.2, 29.5, k), lerp(3.0, 3.5, k), lerp(1.8, 2.1, k)), V(27.4, 0.4, 0.1), lerp(44, 48, k));
      return { set: T, exposure: 1.05, post: {} };
    },
    // 20. that night, Sam's mom asked how he liked the new town (on the porch steps, the dog between them)
    porch(lt, s) {
      dusk(-14, 4.5);
      P(mom, { pos: PSEAT.clone().add(V(-0.45, 0, 0)), heading: Math.PI - 0.1, sit: 1, seatH: 0.32, expr: "happy", look: [0.6, 0.2], talk: lt < s.dur - 0.4 ? (Math.sin(lt * 12) + 1) / 2 : 0, armA: [0.6, 1, 1.5], tint: 0xffd8b8 });
      P(sam, { pos: PSEAT.clone().add(V(0.45, 0, 0)), heading: Math.PI + 0.15, sit: 1, seatH: 0.32, expr: "neutral", look: [-0.3, -0.3], armA: [0.7, 1, 1.6], armB: [0.7, 1, 1.6], tint: 0xffd8b8 });
      P(dog, { pos: PSEAT.clone().add(V(0.0, 0.02, -0.25)), heading: -Math.PI / 2, sit: 1, expr: "happy", wag: 3, tint: 0xffd8b8 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-13.95, -14.0, k), lerp(1.1, 1.0, k), lerp(0.7, 1.2, k)), V(-14.0, 0.8, 4.2), lerp(46, 42, k));
      return { set: T, exposure: 0.95, post: dofTo(V(-14.0, 0.7, 4.3), 0.0004) };
    },
    // 21. Sam said, it's fine. I'm fine. (a smile that doesn't reach his eyes)
    fine(lt, s) {
      dusk(-14, 4.5);
      P(sam, { pos: PSEAT.clone().add(V(0.45, 0, 0)), heading: Math.PI + 0.25, sit: 1, seatH: 0.32, expr: lt > s.dur * 0.2 ? "grin" : "neutral", look: [-0.5, 0.1], armA: [0.7, 1, 1.6], armB: [0.7, 1, 1.6], tint: 0xffd8b8, talk: lt < s.dur * 0.8 ? (Math.sin(lt * 11) + 1) / 3 : 0 });
      P(dog, { pos: PSEAT.clone().add(V(0.0, 0.02, -0.25)), heading: -Math.PI / 2, sit: 1, expr: "neutral", look: [1, 0.5], tint: 0xffd8b8 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(-13.45, 0.95, lerp(2.15, 2.3, k)), V(-13.55, 0.78, 4.25), 40);
      return { set: T, exposure: 0.95, post: dofTo(V(-13.55, 0.8, 4.25), 0.0008) };
    },
    // 22. and for the first time ever, the dog barked at Sam (a small bark; his smile falls)
    sambark(lt, s) {
      dusk(-14, 4.5); const tb = Math.max(0.9, wordAt(s, "s21", /^barked/i, 0.6) + 0.1);
      P(dog, { pos: PSEAT.clone().add(V(0.0, 0.02, -0.25)), heading: headTo(PSEAT, PSEAT.clone().add(V(0.45, 0, 0))), sit: 1, expr: lt > tb + 0.4 ? "sad" : "neutral", bark: barkK(lt, tb) * 0.7, look: [1, 0.6], tint: 0xffd8b8 });
      P(sam, { pos: PSEAT.clone().add(V(0.45, 0, 0)), heading: Math.PI + 0.25, sit: 1, seatH: 0.32, expr: lt > tb + 0.15 ? "sad" : "grin", look: [-0.7, -0.4], tint: 0xffd8b8 });
      barkAt(dog, barkTxt(lt, tb, 1.0), { size: 80, text: "bark.", dy: 150, col: "#ffffff" });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-12.75, -12.85, k), 1.0, lerp(1.9, 2.1, k)), V(-13.8, 0.68, 4.1), 42);
      return { set: T, exposure: 0.95, post: dofTo(V(-13.8, 0.62, 4.1), 0.0006) };
    },
    // 23. he wasn't fine. he missed his friends. his mom just hugged him
    hug(lt, s) {
      dusk(-14, 4.5); const h = sm(s.dur * 0.45, s.dur * 0.6, lt), C = PSEAT.clone().add(V(0.15, 0, 0));
      P(sam, { pos: C.clone().add(V(0.15, 0, 0)), heading: Math.PI + 0.3, sit: 1, seatH: 0.32, expr: "tears", nod: -0.3, look: [0, -0.4], armA: [0.6, 1, 1.7], armB: [0.6, 1, 1.7], tint: 0xffd8b8 });
      P(mom, { pos: C.clone().add(V(lerp(-0.75, -0.32, h), 0, -0.04)), heading: Math.PI - 0.6 * h, sit: 1, seatH: 0.32, expr: "sad", lean: 0.2 * h, armA: [lerp(0.6, 1.35, h), 1, lerp(1.5, 0.6, h)], armB: [lerp(0.6, 1.25, h), 1, lerp(1.5, 0.6, h)], tint: 0xffd8b8 });
      P(dog, { pos: C.clone().add(V(0.55, 0.02, -0.3)), heading: -Math.PI / 2 - 1.2, sit: 1, expr: "sad", nod: -0.5, tint: 0xffd8b8 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-13.75, -13.8, k), lerp(0.95, 0.9, k), lerp(1.3, 1.7, k)), V(-13.85, 0.7, 4.2), lerp(44, 40, k));
      return { set: T, exposure: 0.95, post: dofTo(V(-13.85, 0.7, 4.2), 0.0005) };
    },
    // 24. the next morning, the bully was at the door
    door(lt, s) {
      day(-14, 4); const B = V(-14.3, Y, 3.4);
      P(bullyT, { pos: B, heading: 0.2, expr: "shy", look: [0.3, -0.2], hatOff: 1, armA: [0.9, 1, 1.4], armB: [0.9, 1, 1.4], t: tt });
      P(sam, { pos: V(-13.75, 0.3, 5.55), heading: 0, expr: "surprised" });
      P(dog, { pos: V(-14.35, 0.3, 5.3), heading: 0.2, sit: 1, expr: "suspicious" });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-13.9, -14.0, k), 1.35, lerp(0.5, 0.9, k)), V(-14.05, 1.1, 4.5), 44);
      return { set: T, post: dofTo(V(-14.0, 1.0, 4.4), 0.0004) };
    },
    // 25. "I don't want to be your friend or anything."
    door2(lt, s) {
      day(-14, 4); const B = V(-14.3, Y, 3.4);
      P(bullyT, { pos: B, heading: -0.75, expr: "shy", look: [-0.8, -0.3], hatOff: 1, armA: [0.9, 1, 1.4], armB: [1.6, 0.5, 2.6], t: tt, talk: lt < s.dur - 0.3 ? (Math.sin(lt * 12) + 1) / 3 : 0 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-14.0, -13.95, k), 1.4, lerp(5.2, 5.35, k)), V(-14.3, 1.2, 3.4), 40);
      return { set: T, post: dofTo(V(-14.0, 1.25, 3.3), 0.0007) };
    },
    // 26. BARK. (the bully goes red; Sam laughs)
    lastbark(lt, s) {
      day(-14, 4); const tb = 0.1, B = V(-14.3, Y, 3.4);
      P(bullyT, { pos: B, heading: 0.2, expr: lt > 0.35 ? "grin" : "shocked", hatOff: 1, armA: [0.9, 1, 1.4], armB: [lt > 0.35 ? 2.6 : 1.6, 0.4, 1.8], tint: lt > 0.3 ? 0xffc8c0 : 0xffffff });
      P(sam, { pos: V(-13.75, 0.3, 5.55), heading: 0, expr: lt > 0.35 ? "laugh" : "surprised" });
      P(dog, { pos: V(-14.35, 0.3, 5.3), heading: 0.2, sit: 0.3, bark: barkK(lt, tb), wag: 16, expr: lt > 0.6 ? "happy" : "neutral" });
      barkAt(dog, barkTxt(lt, tb, 0.9), { size: 130, dy: 330, dx: 230 });
      aim(cam, V(-14.0, 1.35, 0.9), V(-14.05, 1.1, 4.5), 44);
      return { set: T, post: dofTo(V(-14.0, 1.0, 4.4), 0.0004) };
    },
    // 27. what lie would this dog catch you telling? (the three of them walk down the street toward us)
    ask(lt, s) {
      day(-8, 0); const k = clamp(lt / s.dur), a = V(-2, ROAD, 0.3), b = V(-6.5, ROAD, 0.3);
      const w = walkTo(a, b, k, 0.5);
      P(sam, { ...w, pos: w.pos.clone().add(V(0, 0, -0.55)), expr: "happy", look: [0.5, 0.1] });
      P(bullyT, { ...w, pos: w.pos.clone().add(V(0, 0, 0.6)), expr: "happy", walk: w.walk + 0.3, look: [-0.5, 0.1] });
      const dg = w.pos.clone().add(V(-0.5, 0, 0)); const stop = sm(0.55, 0.65, k);
      P(dog, { pos: dg, heading: lerp(-Math.PI / 2, Math.PI / 2 + 1.4, stop), walk: w.walk * 1.4, amt: 1 - stop, sit: stop, expr: stop > 0.5 ? "suspicious" : "happy", wag: 10, look: [0, 0.4] });
      walkers.slice(0, 8).forEach((c, i) => { const sd = i % 2 ? 1 : -1; P(c, { pos: V(-14 + i * 2.4 + lt * sd * 0.8, Y, sd * (4.8 + (i % 3) * 0.4)), heading: sd > 0 ? Math.PI / 2 : -Math.PI / 2, walk: lt * 1.7 + i, amt: 1, t: tt + i }); });
      aim(cam, V(lerp(-8.6, -8.9, k), lerp(0.7, 0.62, k), 0.35), V(lerp(-4.2, -6.4, k), 0.75, 0.3), lerp(44, 36, k));
      return { set: T, post: dofTo(dg, 0.0004) };
    },
  };

  // the crowd in front of the town hall: mood 'listen' | 'gasp' | 'yes' | 'guilty' | 'treats' | 'happy'
  const CROWD = Array.from({ length: 14 }, (_, i) => { const row = Math.floor(i / 5), col = i % 5; return V(26.2 - row * 1.0 + (col % 2) * 0.25, 0.03, -2.1 + col * 1.0 + row * 0.35 + (row === 1 ? 0.2 : 0)); });
  const TREATS = ["bone", "muffin", "ball", "bone", "slice", "muffin", "bone"];
  function crowd(lt, mood, o = {}) {
    const who = [...walkers.slice(4, 14), ladyT, sheriff, gusT, teacherT];
    who.forEach((c, i) => { if (o.only && !o.only.includes(i)) return; if (o.from && i < o.from) return; const p = CROWD[i]; if (!p) return;
      const j = i * 1.3, face = headTo(p, V(30.3, 0, 0)), A = {};
      if (mood === "listen") Object.assign(A, { expr: ["neutral", "happy", "neutral", "bored"][i % 4] });
      if (mood === "gasp") Object.assign(A, { expr: ["shocked", "amazed", "shocked", "surprised"][i % 4], armA: i % 3 === 0 ? [1.6, 1, 2.3] : undefined });
      if (mood === "yes") Object.assign(A, { expr: ["angry", "determined", "smug", "angry"][i % 4], armA: [lerp(0.4, 2.9, clamp((lt - 0.1 - (i % 5) * 0.08) / 0.25)), 0.1, 0.2] });
      if (mood === "guilty") Object.assign(A, { expr: ["worried", "shy", "shocked", "worried"][i % 4], armA: [2.0, 0.3, 0.4], heading: face + Math.sin(i) * 0.4, look: [0.5, -0.3] });
      if (mood === "treats") Object.assign(A, { expr: ["shy", "grin", "happy", "shy"][i % 4], armA: [1.35, 1, 0.3], props: { A: TREATS[i % TREATS.length] } });
      if (mood === "happy") Object.assign(A, { expr: ["happy", "laugh", "cheer", "happy"][i % 4] });
      P(c, { pos: p, heading: face, t: tt + j, tint: o.tint, ...A });
    });
  }
  const PSEAT = V(-14.0, 0.0, 4.25);
  const lunch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.17, 0.1), new THREE.MeshStandardMaterial({ color: 0xe84a5a, roughness: 0.5 })); lunch.castShadow = true; S.scene.add(lunch);

  // ------------------------------------------------------------------ the ending
  let ctaCache = null;
  function ctaTimes() {
    if (ctaCache) return ctaCache;
    const a = line("n90"), b = line("n91"), wt = (l, re) => (l.words.find((w) => re.test(w.w)) || l.words[0]).t;
    const g = wt(a, /^free/i);
    return (ctaCache = { freeText: "TONS OF FREE GAMES", chips: [["ARCADE", "#3dff7a"], ["PUZZLES", "#4fa8ff"], ["RACING", "#ff3df0"], ["HORROR", "#ff4a4a"]], t17: a.t, tFree: g, genres: [0, 1, 2, 3].map((i) => g + 0.25 + i * 0.22), t18: b.t + 0.2, tPc: wt(b, /^play/i), t19: tl.duration + 10 });
  }

  const route = (sh, lt, t) => {
    if (sh.id === "cta") {
      const L = sh.L("n91"), popK = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
      const k = ease(clamp(lt / sh.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    }
    all.forEach((c) => { c.root.visible = false; c.mat.opacity = 1; c.mat.color.set(0xffffff); }); tt = t; queue = []; draws = [];
    leash.visible = false; lunch.visible = false;
    const o = (SH[sh.id] || SH.hook)(lt, sh, t) || {};
    const set = o.set || T, camF = set.camera, cp = camF.position;
    queue.forEach(([c, a]) => { c.pose(camF, a); if (Math.hypot(c.root.position.x - cp.x, c.root.position.z - cp.z) < 0.45) c.root.visible = false; });
    const cut = clamp(1 - lt / 0.1), dr = draws.slice();
    return { set, exposure: o.exposure, bloom: o.bloom, post: o.post || {}, fx: { grain: 0, vignette: 0.3, black: cut * 0.3, ...(o.fx || {}) },
      state: { capStyle: "story", capY: o.capY, draw: dr.length ? (g) => dr.forEach((f) => f(g)) : null } };
  };
  route.sets = { T, S, D, cta, sam, dog };
  return route;
}
