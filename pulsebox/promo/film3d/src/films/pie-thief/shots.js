// THE PIE THIEF. Every night Gus counts eight slices of apple pie before he locks the diner, and every morning there
// are seven. His granddaughter Rosie takes the case: not the sheriff (out of town), not the mayor (allergic to
// apples). She sets a trap (flour on the floor, a bell on the door) and hides in a booth all night. At three the
// bell never rings, but a slice is gone, and tiny footprints in the flour go to the window. Outside, in the rain, a
// little boy is eating pie with his hands. She turns to wake Gus, and Gus is already standing behind her: he leaves
// that window open. He wasn't losing a slice, he was leaving one. The next night the door is open and a sign on the
// counter says THE PIE THIEF EATS FREE. Now there are still eight slices: Gus just bakes two pies.
// Flat 2D cartoon people (src/sets/toon2d.js) in 3D sets: Gus's diner (src/sets/diner.js) and the town (src/sets/town.js).
import * as THREE from "three";
import { createTown, signTex } from "../../sets/town.js";
import { createDiner, makeRain, makeBolt } from "../../sets/diner.js";
import { makeToon, PEOPLE, townsperson, bubble } from "../../sets/toon2d.js";
import { createCta } from "../../sets/cta.js";
import { V, clamp, lerp, ease, aim, hand, canvas, ctex } from "../../sets/kit.js";

const W = 1080, H = 1920, TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const headTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// an apple pie in eight slices (each its own mesh, so one can go missing), on a cake stand under a glass dome
function makePie({ dome = true } = {}) {
  const g = new THREE.Group(), R = 0.155, TH = 0.055;
  const tc = canvas(512, 512), tg = tc.getContext("2d");
  tg.fillStyle = "#e9a24a"; tg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { tg.fillStyle = `rgba(${150 + Math.random() * 60},${80 + Math.random() * 40},30,${0.08 + Math.random() * 0.12})`; tg.beginPath(); tg.arc(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 7, 0, TAU); tg.fill(); }
  tg.fillStyle = "#f6d27a"; for (let i = 0; i < 7; i++) { tg.fillRect(0, 30 + i * 70, 512, 30); }
  tg.fillStyle = "#f3c866"; for (let i = 0; i < 7; i++) { tg.fillRect(30 + i * 70, 0, 30, 512); }
  tg.strokeStyle = "rgba(140,70,20,.5)"; tg.lineWidth = 4; for (let i = 0; i < 7; i++) { tg.strokeRect(30 + i * 70, -10, 30, 540); tg.strokeRect(-10, 30 + i * 70, 540, 30); }
  const topT = ctex(tc); topT.repeat.set(1 / (2 * R), 1 / (2 * R)); topT.offset.set(0.5, 0.5);
  const topM = new THREE.MeshStandardMaterial({ map: topT, roughness: 0.6 }), fillM = new THREE.MeshStandardMaterial({ color: 0xf2cd6a, roughness: 0.5 }), crustM = new THREE.MeshStandardMaterial({ color: 0xd98d3e, roughness: 0.7 });
  const slices = [];
  for (let i = 0; i < 8; i++) {
    const a0 = -Math.PI / 2 - TAU / 16 + i * (TAU / 8), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.absarc(0, 0, R, a0, a0 + TAU / 8, false); sh.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: TH, bevelEnabled: false, curveSegments: 6 }); geo.rotateX(-Math.PI / 2);
    const s = new THREE.Group(), m = new THREE.Mesh(geo, [topM, fillM]); m.castShadow = true; m.receiveShadow = true; s.add(m);
    // (a cylinder's theta runs from +z toward +x; the shape's angle a, after the rotation, is (cos a, -sin a) in x/z)
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.006, R + 0.002, TH + 0.008, 8, 1, true, Math.PI / 2 + a0, TAU / 8), crustM); rim.position.y = TH / 2; s.add(rim);
    const mid = a0 + TAU / 16; s.userData.c = V(Math.cos(mid) * R * 0.55, TH, -Math.sin(mid) * R * 0.55);
    g.add(s); slices.push(s);
  }
  const pieGrp = new THREE.Group(); slices.forEach((s) => pieGrp.add(s)); pieGrp.position.y = 0.125; g.add(pieGrp);
  const tin = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.012, R - 0.01, 0.02, 32), new THREE.MeshStandardMaterial({ color: 0xc8c8cc, metalness: 0.8, roughness: 0.3 })); tin.position.y = 0.115; g.add(tin);
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe8e8ee, metalness: 0.95, roughness: 0.18 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.012, 40), chrome); plate.position.y = 0.1; g.add(plate);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.1, 20), chrome); stem.position.y = 0.05; g.add(stem);
  [plate, stem, tin].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
  let domeM = null;
  if (dome) {
    domeM = new THREE.MeshStandardMaterial({ color: 0xdfeeff, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.205, 32, 16, 0, TAU, 0, Math.PI / 2), domeM); d.position.y = 0.106; d.scale.y = 0.95; g.add(d);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 10), chrome); knob.position.y = 0.32; g.add(knob); g.userData.dome = [d, knob];
  }
  const set = (n) => slices.forEach((s, i) => { s.visible = i >= 8 - n; s.scale.setScalar(1); s.position.y = 0; });
  // a slice's middle, in world space
  const at = (i) => g.localToWorld(slices[i].userData.c.clone().add(V(0, 0.125, 0)));
  return { g, slices, set, at, setDome: (on) => g.userData.dome && g.userData.dome.forEach((m) => (m.visible = on)) };
}
// one loose slice (on a plate): for the boy's hands and the windowsill
function makeSlice() {
  const g = new THREE.Group(), p = makePie({ dome: false }); p.set(1);
  const s = p.slices[7]; s.parent.remove(s); s.position.set(0, 0.014, 0.05); g.add(s);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.012, 32), new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 0.3 })); plate.castShadow = true; plate.receiveShadow = true; g.add(plate);
  return g;
}

export async function makeShots(renderer, tl) {
  const D = await createDiner(renderer), T = await createTown(renderer), cta = createCta();
  T.folk.forEach((f) => (f.root.visible = false)); Object.values(T.cast).forEach((f) => (f.root.visible = false)); T.truck.visible = false;
  T.lamps.forEach((l) => { if (Math.abs(l.position.x + 6) < 0.6 && l.position.z > 0) l.visible = false; });   // the lamp in front of the diner
  D.pie.visible = false; D.crate.visible = false; D.crate2.visible = false; D.cable.set(0); D.coin.visible = false;
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordAt = (sh, id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t - sh.t0 : sh.dur * frac; };

  // ------------------------------------------------------------------ the people
  const all = [];
  const mk = (spec, scene) => { const c = makeToon(spec); scene.add(c.root); c.root.visible = false; all.push(c); return c; };
  const BOY = { h: 1.08, headR: 0.24, sw: 0.14, ww: 0.13, hw: 0.14, belly: 0, skin: "#d9a07a", hair: "short", hairC: "#3a2a22", shirt: "#8a7a6a", pants: "#4a5060", shoes: "#5a4a3a", raincoat: "#7f8a9a", hat: "hood", cheeks: false, sleeves: "long", freckles: true };
  const BOY_DRY = { ...BOY, raincoat: null, hat: null, shirt: "#b8a48a", hoodie: true };
  const rosie = mk("rosie", D.scene), gus = mk("gus", D.scene), sheriff = mk("sheriff", D.scene), mayor = mk("mayor", D.scene);
  const boy = mk(BOY, D.scene), boyDry = mk(BOY_DRY, D.scene);
  const diners = Array.from({ length: 3 }, (_, i) => mk(townsperson(i + 14), D.scene));
  const boyT = mk(BOY, T.scene), rosieT = mk("rosie", T.scene);

  let cam = D.camera, tt = 0, queue = [], draws = [];
  const P = (c, o) => { c.root.visible = true; queue.push([c, { t: tt, ...o }]); return c; };
  const walkTo = (a, b, k, stride = 0.5) => { const p = a.clone().lerp(b, clamp(k)); return { pos: p, heading: headTo(a, b), walk: (a.distanceTo(b) * clamp(k)) / stride, amt: k > 0 && k < 1 ? 1 : 0 }; };
  const toScreen = (v) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  const dof = (focus, aperture = 0.0007, maxblur = 0.008) => ({ dof: { focus, aperture, maxblur } });
  const dofTo = (v, aperture = 0.0007) => dof(cam.position.distanceTo(v), aperture);
  const say = (c, text, a, o = {}) => draws.push((g) => { const h = c.headWorld().add(V(0, (o.up ?? 0.36) * (c.spec.h > 1.5 ? 1 : 0.8), 0)), [x, y] = toScreen(h); bubble(g, text, x + (o.dx ?? 0), y, { a, size: o.size ?? 64, tail: o.tail ?? 1 }); });
  const popIn = (lt, a, b = a + 1.6) => clamp((lt - a) / 0.15) * clamp((b - lt) / 0.2);

  // ------------------------------------------------------------------ 2D bits
  const tag = (text, a = 1, y = 300, col = "#ffd23d", px = 50) => draws.push((g) => {
    if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = `900 ${px}px Nunito, sans-serif`; const w = g.measureText(text).width + 80;
    g.fillStyle = "rgba(20,14,24,.8)"; rr(g, W / 2 - w / 2, y - px * 0.92, w, px * 1.84, px * 0.92); g.fill(); g.strokeStyle = col; g.lineWidth = 5; rr(g, W / 2 - w / 2, y - px * 0.92, w, px * 1.84, px * 0.92); g.stroke();
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, W / 2, y + 3); g.restore();
  });
  // a big number popping at a world point
  const num = (v, text, k, o = {}) => draws.push((g) => {
    if (k <= 0) return; const [x, y] = toScreen(v), pop = k < 0.2 ? 0.5 + k * 3 : 1.1 - Math.min(0.1, (k - 0.2) * 0.4), a = o.fade ? clamp((1 - k) / 0.25) : 1;
    g.save(); g.globalAlpha = a; g.translate(x + (o.dx ?? 0), y - (o.dy ?? 90)); g.scale(pop, pop); g.font = `400 ${o.px ?? 90}px 'Luckiest Guy', Nunito, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineJoin = "round"; g.lineWidth = (o.px ?? 90) * 0.18; g.strokeStyle = "#2a1d2c"; g.strokeText(text, 0, 0); g.fillStyle = o.col ?? "#ffffff"; g.fillText(text, 0, 0); g.restore();
  });
  // SUSPECT card + a red X when they're cleared
  const suspect = (n, name, a, xk) => draws.push((g) => {
    if (a <= 0) return; g.save(); g.globalAlpha = a; const y = 250;
    g.translate(W / 2, y); g.rotate(-0.04); g.fillStyle = "#fbf3dc"; g.strokeStyle = "#2a1d2c"; g.lineWidth = 8; rr(g, -330, -95, 660, 190, 18); g.fill(); g.stroke();
    g.fillStyle = "#c8323a"; g.font = "400 44px 'Luckiest Guy', Nunito"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(`SUSPECT #${n}`, 0, -38);
    g.fillStyle = "#2a1d2c"; g.font = "900 64px Nunito"; g.fillText(name, 0, 34);
    if (xk > 0) { g.strokeStyle = "#e8323a"; g.lineWidth = 30; g.lineCap = "round"; const k1 = clamp(xk * 2), k2 = clamp(xk * 2 - 1);
      g.beginPath(); g.moveTo(-300, -80); g.lineTo(-300 + 600 * k1, -80 + 160 * k1); g.stroke(); if (k2 > 0) { g.beginPath(); g.moveTo(300, -80); g.lineTo(300 - 600 * k2, -80 + 160 * k2); g.stroke(); } }
    g.restore();
  });
  const puff = (v, k) => draws.push((g) => { if (k <= 0 || k >= 1) return; const [x, y] = toScreen(v); g.save(); g.globalAlpha = 1 - k; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3, r = 30 + k * 120; g.fillStyle = i % 2 ? "#fff6e0" : "#f2cd6a"; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7 - k * 40, 16 * (1 - k * 0.6), 0, TAU); g.fill(); } g.restore(); });
  const bulb = (c, k) => draws.push((g) => { if (k <= 0) return; const [x, y0] = toScreen(c.headWorld().add(V(0, 0.42, 0))), y = y0 - 40, s = 0.6 + ease(clamp(k)) * 0.5;
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = "rgba(255,236,120,.35)"; g.beginPath(); g.arc(0, 0, 120, 0, TAU); g.fill();
    g.strokeStyle = "#ffe27a"; g.lineWidth = 10; g.lineCap = "round"; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 92, Math.sin(a) * 92 - 10); g.lineTo(Math.cos(a) * 128, Math.sin(a) * 128 - 10); g.stroke(); }
    g.fillStyle = "#fff27a"; g.strokeStyle = "#2a1d2c"; g.lineWidth = 8; g.beginPath(); g.arc(0, -10, 62, 0, TAU); g.fill(); g.stroke(); g.fillStyle = "#b8b8c0"; rr(g, -32, 46, 64, 40, 8); g.fill(); g.stroke(); g.restore(); });
  // LOSING (crossed out) → LEAVING
  const swap = (k1, k2) => draws.push((g) => { if (k1 <= 0) return; g.save(); g.textAlign = "center"; g.textBaseline = "middle"; g.font = "400 120px 'Luckiest Guy', Nunito"; g.lineJoin = "round";
    const y = 1420; g.globalAlpha = clamp(k1 * 3); g.lineWidth = 22; g.strokeStyle = "#2a1d2c"; g.strokeText("LOSING", W / 2, y); g.fillStyle = "#ffffff"; g.fillText("LOSING", W / 2, y);
    if (k2 > 0) { g.strokeStyle = "#e8323a"; g.lineWidth = 20; g.lineCap = "round"; g.beginPath(); g.moveTo(W / 2 - 260, y + 6); g.lineTo(W / 2 - 260 + 520 * clamp(k2 * 3), y + 6); g.stroke();
      const s = 0.6 + ease(clamp((k2 - 0.3) * 3)) * 0.5; if (k2 > 0.3) { g.save(); g.translate(W / 2, y + 160); g.rotate(-0.06); g.scale(s, s); g.lineWidth = 22; g.strokeStyle = "#2a1d2c"; g.strokeText("LEAVING", 0, 0); g.fillStyle = "#ffd23d"; g.fillText("LEAVING", 0, 0); g.restore(); } }
    g.restore(); });
  // water dripping off the boy (screen-space streaks from his head)
  const drips = (c, n = 7) => draws.push((g) => { const [x, y] = toScreen(c.headWorld()); g.save(); g.strokeStyle = "rgba(200,220,255,.7)"; g.lineWidth = 4; g.lineCap = "round";
    for (let i = 0; i < n; i++) { const u = ((tt * 1.3 + i * 0.37) % 1), dx = (i - n / 2) * 22 + Math.sin(i * 3) * 10; g.globalAlpha = 1 - u; g.beginPath(); g.moveTo(x + dx, y + 30 + u * 260); g.lineTo(x + dx, y + 52 + u * 260); g.stroke(); } g.restore(); });

  // ------------------------------------------------------------------ props in the diner
  const cH = D.cH, cZ = D.cZ, Z1 = D.Z1;
  const pie = makePie(); pie.g.position.set(-2.6, cH, cZ - 0.05); D.scene.add(pie.g);
  const pie2 = makePie({ dome: false }); pie2.g.position.set(-1.75, cH, cZ - 0.05); D.scene.add(pie2.g); pie2.g.visible = false;
  // the CLOSED sign over the door's OPEN sign, and a bell over the door
  const closed = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.22), new THREE.MeshStandardMaterial({ map: signTex("CLOSED", { bg: "#c8323a", w: 512, h: 200, px: 100, radius: 30 }), roughness: 0.5 }));
  closed.position.set(0.6, 1.9, -0.065); closed.rotation.y = Math.PI; D.door.add(closed);
  const bellM = new THREE.MeshStandardMaterial({ color: 0xe8b83a, metalness: 0.9, roughness: 0.25 });
  const bell = new THREE.Group(); bell.position.set(1.32, 2.62, Z1 - 0.14); D.scene.add(bell);
  const bellBody = new THREE.Mesh(new THREE.LatheGeometry([V(0, -0.11), V(0.07, -0.11), V(0.075, -0.1), V(0.06, -0.07), V(0.045, -0.02), V(0.03, 0.0), V(0.0, 0.01)].map((p) => new THREE.Vector2(p.x, p.y)), 24), bellM);
  bellBody.castShadow = true; const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), bellM); clapper.position.y = -0.1;
  const bellArm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.16), new THREE.MeshStandardMaterial({ color: 0x2a2a2e, metalness: 0.6, roughness: 0.4 })); bellArm.position.set(0, 0.03, 0.07);
  const swing = new THREE.Group(); swing.add(bellBody, clapper); bell.add(swing, bellArm); bell.visible = false;
  // the flour on the floor (from the counter to the front window), clean or with tiny footprints in it
  const FL = { x: -3.05, z0: -0.95, z1: 4.35, w: 1.5 }, FLL = FL.z1 - FL.z0;
  const flourTex = (prints) => {
    const c = canvas(512, 1792), g = c.getContext("2d"), ppm = 512 / FL.w, rnd = mulberry(7);
    for (let i = 0; i < 2600; i++) { const x = 256 + (rnd() - 0.5) * 380 * (0.6 + 0.4 * Math.sin(i)), y = rnd() * 1792, r = 6 + rnd() * 26; g.fillStyle = `rgba(255,252,246,${0.05 + rnd() * 0.12})`; g.beginPath(); g.ellipse(x, y, r * 1.3, r, rnd() * 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + rnd() * 0.4})`; g.fillRect(256 + (rnd() - 0.5) * 420, rnd() * 1792, 2, 2); }
    if (prints) { // a little shoe, toe pointing along (dx, dy)
      const shoe = (x, y, ang, side) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = "rgba(120,110,104,.85)"; g.beginPath(); g.ellipse(side * 3, -9, 8, 11, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(side * 3, 9, 6.5, 7, 0, 0, TAU); g.fill(); g.restore(); };
      for (const [dir, off] of [[-1, -34], [1, 34]]) for (let i = 0; i < 44; i++) { const y = 60 + i * 38, side = i % 2 ? 1 : -1, x = 256 + off + Math.sin(y / 260) * 30 + side * 11; shoe(x, y, dir > 0 ? Math.PI : 0, side); }
    }
    const t = ctex(c); t.wrapT = THREE.ClampToEdgeWrapping; return t;
  };
  function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const flourClean = flourTex(false), flourPrints = flourTex(true);
  const flourM = new THREE.MeshStandardMaterial({ map: flourClean, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const flour = new THREE.Mesh(new THREE.PlaneGeometry(FL.w, FLL), flourM); flour.rotation.x = -Math.PI / 2; flour.receiveShadow = true; D.scene.add(flour); flour.renderOrder = 2;
  // reveal from the counter end (canvas top) toward the window
  const setFlour = (k, prints = false) => { flour.visible = k > 0.001; const map = prints ? flourPrints : flourClean; flourM.map = map; map.repeat.set(1, Math.max(0.001, k)); map.offset.set(0, 1 - k); flour.scale.set(1, Math.max(0.001, k), 1); flour.position.set(FL.x, 0.006, FL.z0 + FLL * k / 2); };
  // the café curtains on the left window (they blow in when the window is open), and a wet sill
  const curtC = canvas(256, 256), cg = curtC.getContext("2d"); cg.fillStyle = "#fff6ee"; cg.fillRect(0, 0, 256, 256); cg.fillStyle = "rgba(216,50,58,.55)"; for (let i = 0; i < 8; i++) { cg.fillRect(i * 32, 0, 16, 256); cg.fillRect(0, i * 32, 256, 16); }
  const curtT = ctex(curtC); curtT.wrapS = curtT.wrapT = THREE.RepeatWrapping; curtT.repeat.set(3, 2);
  const curtM = new THREE.MeshStandardMaterial({ map: curtT, roughness: 0.9, side: THREE.DoubleSide });
  const curtains = [-4.95, -3.45].map((x) => { const piv = new THREE.Group(); piv.position.set(x, 1.62, Z1 - 0.1); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.72, 8, 6), curtM); m.position.y = -0.36; m.castShadow = true; piv.add(m); D.scene.add(piv); return piv; });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 3.1, 8), new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 0.8, roughness: 0.3 })); rod.rotation.z = Math.PI / 2; rod.position.set(-4.2, 1.63, Z1 - 0.1); D.scene.add(rod);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.28), new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.15 })); sill.position.set(-4.2, 0.8, Z1 - 0.12); sill.receiveShadow = true; D.scene.add(sill);
  // the raised lower sash (a frame bar that lifts when the window is open a crack)
  const sash = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.08), new THREE.MeshStandardMaterial({ color: 0xd8323a, roughness: 0.5 })); sash.position.set(-3.45, 0.86, Z1 - 0.02); D.scene.add(sash);
  const setWindow = (open) => { sash.position.y = 0.86 + open * 0.26; curtains.forEach((c, i) => { c.rotation.x = open * (0.22 + 0.16 * Math.sin(tt * 6.3 + i * 1.7) + 0.08 * Math.sin(tt * 13 + i)); }); };
  const sillSlice = makeSlice(); sillSlice.position.set(-3.4, 0.82, Z1 - 0.14); D.scene.add(sillSlice); sillSlice.visible = false;
  // the sign on the counter
  const signC = canvas(640, 480), sg = signC.getContext("2d");
  { sg.fillStyle = "#fbf3dc"; sg.fillRect(0, 0, 640, 480); sg.strokeStyle = "#c8323a"; sg.lineWidth = 18; sg.strokeRect(14, 14, 612, 452);
    sg.fillStyle = "#2a1d2c"; sg.textAlign = "center"; sg.textBaseline = "middle"; sg.font = "900 74px Nunito"; sg.fillText("THE PIE THIEF", 320, 120);
    sg.fillStyle = "#c8323a"; sg.font = "400 112px 'Luckiest Guy', Nunito"; sg.fillText("EATS FREE", 320, 250);
    sg.fillStyle = "#e8323a"; sg.beginPath(); const hx = 320, hy = 360; sg.moveTo(hx, hy + 52); sg.bezierCurveTo(hx - 90, hy - 4, hx - 52, hy - 66, hx, hy - 24); sg.bezierCurveTo(hx + 52, hy - 66, hx + 90, hy - 4, hx, hy + 52); sg.fill(); }
  const signT = ctex(signC);
  const sign = new THREE.Group(); sign.position.set(-3.4, cH, cZ + 0.12); D.scene.add(sign);
  { const m = new THREE.MeshStandardMaterial({ map: signT, roughness: 0.6 }), a = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), m); a.position.set(0, 0.145, 0.05); a.rotation.x = -0.32; a.castShadow = true; sign.add(a);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.6 })); b.position.set(0, 0.145, -0.05); b.rotation.set(0.32, Math.PI, 0); sign.add(b); }
  sign.visible = false;
  // a plate with a slice for the boy (on the counter in front of his stool), a mug of cocoa
  const boyPlate = makeSlice(); D.scene.add(boyPlate); boyPlate.visible = false;
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 18), new THREE.MeshStandardMaterial({ color: 0xd8323a, roughness: 0.4 })); mug.castShadow = true; D.scene.add(mug); mug.visible = false;

  // ------------------------------------------------------------------ the street (the town set, at night, in the rain)
  const RAIN = makeRain(T.scene, { n: 7000, size: [20, 12, 20], opacity: 0.6, len: 0.6 });
  const bolt = makeBolt(); bolt.position.set(-9, 26, -70); bolt.visible = false; T.scene.add(bolt);
  const flashAt = (lt, times) => times.reduce((a, s) => { const k = lt - s; return k < 0 || k > 0.7 ? a : Math.max(a, Math.exp(-k * 7) * (0.6 + 0.4 * Math.sin(k * 90))); }, 0);
  const storm = (lt, bolts = [], o = {}) => {
    cam = T.camera; T.setMood("night"); const f = flashAt(lt, bolts);
    T.lights({ windows: { diner: o.dinerLit ?? 0.25, houseS: 0.3, store: 0.2, bakery: 0.15 }, lampsOn: 1, near: o.near || V(-5, 0, 5) });
    T.scene.fog.color.set(0x141a2c); T.scene.fog.near = 10; T.scene.fog.far = 70; T.scene.backgroundIntensity = 0.1 + f * 0.6;
    T.sun.intensity = 0.2 + f * 6; T.sun.color.set(0xb8c8ff); T.scene.environmentIntensity = 0.22 + f * 0.8;
    T.M.cobble.roughness = 0.25; T.M.pave.roughness = 0.3; bolt.visible = f > 0.25; bolt.material.opacity = f;
    RAIN.lines.visible = true; RAIN.update(tt, cam.position, { k: 1 }); return f;
  };
  const calm = () => { T.scene.backgroundIntensity = 1; T.M.cobble.roughness = 1; T.M.pave.roughness = 1; bolt.visible = false; RAIN.lines.visible = false; };
  const Y = 0.15;

  // ------------------------------------------------------------------ moods inside
  const day = () => { cam = D.camera; D.light({ mood: "day", t: tt, screen: 0.6 }); return { exposure: 0.88, bloom: { strength: 0.3 } }; };
  const night = (o = {}) => { cam = D.camera; D.light({ mood: "night", t: tt, screen: 0.5, ...o }); return {}; };
  // the storm night, all lights off (a little from the kitchen and the arcade); lightning through the windows
  const dark = (lt, bolts = [], o = {}) => { cam = D.camera; const f = flashAt(lt, bolts); D.light({ mood: "storm", power: o.power ?? 0.1, bolt: f, rain: 1, screen: 0.35, t: tt }); return f; };
  const torch = (from, to, k = 1) => { D.flash.position.copy(from); D.flash.target.position.copy(to); D.flash.intensity = 26 * k; };
  const GUS = V(-2.6, 0, cZ - 0.75), STOOL = (i) => V(D.stools[i].position.x, 0, D.stools[i].position.z);
  const SEAT = 0.72, BOOTH = V(D.X0 + 0.95, 0, 2.4);
  const PIE_TOP = V(-2.6, cH + 0.2, cZ - 0.05);

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. one slice of pie disappears from a locked diner
    hook(lt, s) {
      night({ power: 0.3, rain: 1 }); pie.set(8);
      const tv = Math.max(1.4, wordAt(s, "h1", /^disappear/i, 0.6));
      if (lt > tv) pie.set(7); puff(pie.at(0), (lt - tv) / 0.6);
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-2.25, -2.42, k), lerp(1.5, 1.4, k), lerp(-0.95, -1.35, k)), V(-2.6, lerp(1.2, 1.18, k), -2.05), 40); hand(cam, 0.004, lt);
      if (lt > tv && lt < tv + 0.18) cam.position.x += Math.sin(lt * 80) * 0.006;
      return { post: dofTo(V(-2.6, 1.2, -2.05), 0.0005) };
    },
    // 2. and the door is never opened (locked, CLOSED, rain outside)
    hook2(lt, s) {
      night({ power: 0.3, rain: 1 }); pie.set(7); bell.visible = true;
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(0.0, 0.35, k), lerp(1.55, 1.75, k), lerp(1.6, 2.6, k)), V(0.9, lerp(1.75, 2.0, k), Z1), 46);
      return { post: dofTo(V(0.9, 1.8, Z1), 0.0004) };
    },
    // 3. Gus counts the slices every night: eight
    count(lt, s) {
      night(); pie.set(8);
      const per = Math.min(0.42, (s.dur * 0.62) / 8), t0 = 0.5, i = Math.floor((lt - t0) / per), te = wordAt(s, "s1", /^eight/i, 0.85);
      const pointAt = clamp(i, 0, 7);
      P(gus, { pos: GUS, heading: 0, expr: lt > te ? "happy" : "neutral", look: [0, -0.5], armA: lt > t0 && lt < te ? [1.0, 1, 0.3 + Math.sin(pointAt * 0.8) * 0.3] : [0.4, 1, 1.0], nod: lt > te ? Math.sin((lt - te) * 9) * 0.2 * clamp(1 - (lt - te)) : 0 });
      // a counter ticking up over the pie, one slice at a time (and the slice being counted lifts a hair)
      const n = clamp(i + 1, 0, 8); if (lt > t0 && lt < te) { num(PIE_TOP, String(n), clamp(((lt - t0) % per) / per * 0.6 + 0.25), { px: 150, dy: 330, dx: 300 }); pie.slices[(8 - n + 8) % 8].position.y = 0.012; }
      if (lt > te) num(PIE_TOP, "8", clamp((lt - te) / 1.2), { px: 230, dy: 330, dx: 300, col: "#ffd23d" });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(-2.6, lerp(1.4, 1.38, k), lerp(0.35, 0.0, k)), V(-2.6, lerp(1.4, 1.38, k), -2.4), 40);
      return { post: dofTo(V(-2.6, 1.3, -2.1), 0.0004) };
    },
    // 4. and every morning there are seven
    morning(lt, s) {
      const o = day(); pie.set(7); D.setClock(7, 5);
      const ts = wordAt(s, "s2", /^seven/i, 0.6);
      P(gus, { pos: GUS, heading: 0, expr: lt > ts ? "shocked" : "neutral", look: [0, -0.5], hatOff: lt > ts ? Math.sin(clamp((lt - ts) / 0.5) * Math.PI) * 0.4 : 0, jump: lt > ts && lt < ts + 0.3 ? 0.1 : 0, armA: lt > ts ? [2.4, 0.3, 0.5] : [0.4, 1, 1.0], armB: lt > ts ? [2.3, 0.3, 0.5] : undefined });
      if (lt > ts) num(PIE_TOP, "7?!", clamp((lt - ts) / 1.4), { px: 170, dy: 330, dx: 290, col: "#ff6a5a" });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(-2.6, 1.4, lerp(0.2, -0.1, k)), V(-2.6, 1.42, -2.4), 40);
      return { ...o, post: dofTo(V(-2.6, 1.3, -2.1), 0.0004) };
    },
    // 5. so his granddaughter Rosie took the case
    rosie(lt, s) {
      const o = day(); pie.set(7); D.setClock(7, 30);
      const tc = wordAt(s, "s3", /^case/i, 0.7), up = sm(tc - 0.5, tc, lt), R = V(-2.25, 0, -0.75);
      P(rosie, { pos: R, heading: 0.15, expr: up > 0.5 ? "determined" : "happy", props: { A: "magnifier" }, armA: [lerp(0.6, 2.2, up), 1, lerp(0.5, 1.6, up)], armB: [0.5, 1, 0.9], look: [0, 0.1], jump: lt < 0.5 ? Math.abs(Math.sin(lt * 9)) * 0.06 : 0 });
      P(gus, { pos: GUS, heading: 0, expr: "happy", look: [0.3, -0.3], armA: [0.5, 1, 1.4], armB: [0.5, 1, 1.4] });
      if (up > 0.5) tag("DETECTIVE ROSIE", clamp((lt - tc) / 0.3), 330, "#3cc6b8", 56);
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-1.95, -2.1, k), lerp(1.0, 0.95, k), lerp(1.6, 1.0, k)), V(-2.3, lerp(1.05, 1.0, k), -0.9), 44); hand(cam, 0.004, lt);
      return { ...o, post: dofTo(R.clone().add(V(0, 1, 0)), 0.0005) };
    },
    // 6. the sheriff? out of town all week
    sheriff(lt, s) {
      const o = day(); pie.set(7);
      const tx = wordAt(s, "s4", /^town/i, 0.7), seat = STOOL(4), R = seat.clone().add(V(0.62, 0, 0.15));
      P(sheriff, { pos: seat, heading: Math.PI, sit: 1, seatH: SEAT, expr: lt > tx ? "laugh" : "surprised", props: { A: "coffee" }, armA: [1.2, 1, 1.4], look: [0.4, 0] });
      P(rosie, { pos: R, heading: headTo(R, seat) - 0.2, expr: "suspicious", props: { A: "magnifier" }, armA: [1.6, 1, 0.6], look: [-0.6, 0.2] });
      P(diners[0], { pos: STOOL(6), heading: Math.PI, sit: 1, seatH: SEAT, expr: "neutral", props: { A: "coffee" }, armA: [1.1, 1, 1.4] });
      suspect(1, "THE SHERIFF", clamp(lt / 0.25), clamp((lt - tx) / 0.35));
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(0.15, 0.3, k), 1.75, -3.5), V(0.3, 1.25, -0.9), lerp(54, 50, k));
      return { ...o, post: dofTo(seat.clone().add(V(0, 1.2, 0)), 0.0004) };
    },
    // 7. the mayor? allergic to apples
    mayor(lt, s) {
      const o = day(); pie.set(7);
      const ta = wordAt(s, "s5", /^apple/i, 0.7), seat = STOOL(1), R = seat.clone().add(V(-0.62, 0, 0.15));
      const sneeze = lt > ta ? Math.exp(-(lt - ta) * 3) : 0, GM = GUS.clone().add(V(0.25, 0, 0));
      P(mayor, { pos: seat, heading: Math.PI, sit: 1, seatH: SEAT, expr: lt > ta ? "shocked" : "worried", armA: lt > ta ? [1.5, 1, 2.2] : [1.0, 1, 1.4], armB: [2.2, 0.6, 0.4], lean: -sneeze * 0.25, hatOff: sneeze * 0.5, look: [-0.3, 0] });
      P(rosie, { pos: R, heading: headTo(R, seat) + 0.2, expr: "suspicious", props: { A: "magnifier" }, armA: [1.6, 1, 0.6], look: [0.6, 0.2] });
      P(gus, { pos: GM, heading: -0.4, expr: "neutral", props: { A: "slice" }, armA: [1.3, 1, 0.3], look: [-0.4, -0.2] });
      if (lt > ta) say(mayor, "ACHOO!", popIn(lt, ta, ta + 1.2), { size: 70, tail: 1, dx: -30 });
      suspect(2, "THE MAYOR", clamp(lt / 0.25), clamp((lt - ta - 0.2) / 0.35));
      aim(cam, V(-3.05, 1.75, -3.5), V(-3.25, 1.25, -0.9), 52);
      return { ...o, post: dofTo(seat.clone().add(V(0, 1.2, 0)), 0.0004) };
    },
    // 8. so Rosie set a trap
    trap(lt, s) {
      night(); pie.set(7); D.setClock(9, 0);
      const R = V(-2.2, 0, -0.5);
      P(rosie, { pos: R, heading: 0.1, expr: "grin", look: [0.2, 0.1], props: { A: "flour" }, armA: [1.3, 1, 0.6], armB: [1.4 + Math.sin(lt * 14) * 0.15, 1, 1.6], nod: Math.sin(lt * 5) * 0.05 });
      P(gus, { pos: GUS.clone().add(V(0.6, 0, 0)), heading: 0.2, expr: "suspicious", look: [-0.4, -0.2], armA: [1.2, 1, 1.9], armB: [1.2, 1, 1.9] });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-2.0, -2.1, k), lerp(1.0, 0.95, k), lerp(1.4, 0.85, k)), V(-2.2, 0.95, -0.6), 44); hand(cam, 0.004, lt);
      return { post: dofTo(R.clone().add(V(0, 1, 0)), 0.0005) };
    },
    // 9. flour on the floor. A bell on the door.
    flour(lt, s) {
      night(); pie.set(7); const tb = wordAt(s, "s7", /^bell/i, 0.5) - 0.15;
      if (lt < tb) {
        const k = clamp(lt / (tb - 0.1)), R = V(FL.x + 0.45, 0, lerp(FL.z0 + 0.2, FL.z1 - 0.4, k));
        setFlour(clamp((R.z - FL.z0 + 0.2) / FLL));
        P(rosie, { pos: R, heading: 0, walk: lt * 2.2, amt: 1, expr: "happy", props: { A: "flour" }, armA: [1.3, 1, 0.6], armB: [0.9, 0.2, 0.3 + Math.sin(lt * 20) * 0.2], look: [-0.5, -0.4] });
        draws.push((g) => { const [x, y] = toScreen(R.clone().add(V(-0.25, 0.75, 0.1))); g.save(); g.fillStyle = "rgba(255,255,255,.8)"; for (let i = 0; i < 26; i++) { const u = (tt * 2.3 + i * 0.137) % 1; g.globalAlpha = 1 - u; g.beginPath(); g.arc(x + Math.sin(i * 7) * 30 * u, y + u * 300, 4, 0, TAU); g.fill(); } g.restore(); });
        aim(cam, V(-1.25, 0.6, lerp(-0.9, 0.2, k)), V(FL.x, 0.15, lerp(1.0, 3.6, k)), 50);
        return { post: dofTo(R, 0.0003) };
      }
      setFlour(1); bell.visible = true; const u = lt - tb, sw = Math.sin(u * 10) * Math.exp(-u * 2.2) * 0.5;
      swing.rotation.x = sw; clapper.position.z = -sw * 0.05;
      aim(cam, V(lerp(0.75, 0.85, clamp(u / 2)), 2.2, Z1 - 1.05), V(1.3, 2.52, Z1 - 0.14), 32);
      if (u > 0 && u < 0.9) draws.push((g) => { const [x, y] = toScreen(V(1.32, 2.5, Z1 - 0.14)); g.save(); g.globalAlpha = clamp(1 - u / 0.9); g.strokeStyle = "#ffe27a"; g.lineWidth = 9; g.lineCap = "round"; for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x, y, 110 + i * 38 + u * 50, sd > 0 ? -0.5 : Math.PI - 0.5, sd > 0 ? 0.5 : Math.PI + 0.5); g.stroke(); } g.restore(); });
      return { post: dofTo(V(1.32, 2.5, Z1 - 0.14), 0.0006) };
    },
    // 10. and she hid in a booth all night long (the storm comes; she peeks over the back of the booth)
    hide(lt, s) {
      const f = dark(lt, [s.dur * 0.62]); pie.set(7); setFlour(1); bell.visible = true; D.setClock(11, 40);
      const R = BOOTH.clone().add(V(0.35, 0, -0.82)), peek = 0.5 + 0.5 * Math.sin(lt * 1.3 - 1);
      P(rosie, { pos: R, heading: Math.PI - 0.15, sit: 1, seatH: 0.45 + peek * 0.25, expr: f > 0.3 ? "scared" : "suspicious", props: { B: "flashlight" }, armA: [1.6, 1, 1.4], armB: [1.4, 1, 1.0], look: [0.4, 0], tint: f > 0.2 ? 0xdde6ff : 0x8a9ac8 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-2.3, -2.7, k), lerp(1.15, 1.0, k), lerp(-1.4, -1.0, k)), V(-4.6, 0.95, 1.6), 40);
      return { post: dofTo(R.clone().add(V(0, 1, 0)), 0.0006), fx: { vignette: 0.55 } };
    },
    // 11. at three in the morning, the bell never rang (the clock, then the still bell)
    three(lt, s) {
      dark(lt, []); pie.set(7); setFlour(1); bell.visible = true;
      const tb = wordAt(s, "s9", /^bell/i, 0.55) - 0.2, mm = Math.floor(clamp(lt / Math.max(0.1, tb)) * 3);
      D.setClock(2, 57 + Math.min(3, mm));
      if (lt < tb) { aim(cam, V(4.25, 2.35, D.Z0 + 1.3), V(4.95, 2.62, D.Z0), 26); D.flash.intensity = 0; return { fx: { vignette: 0.6 } }; }
      aim(cam, V(lerp(0.85, 0.9, clamp((lt - tb) / 2)), 2.15, Z1 - 1.15), V(1.3, 2.5, Z1 - 0.14), 30);
      return { post: dofTo(V(1.32, 2.5, Z1 - 0.14), 0.0006), fx: { vignette: 0.6 } };
    },
    // 12. but the pie was gone (the flashlight finds the stand: one more slice missing)
    gone(lt, s) {
      dark(lt, []); setFlour(1, true); bell.visible = true; pie.set(6);
      const R = V(-3.0, 0, -0.75), tg = wordAt(s, "s10", /^gone/i, 0.6), sweep = sm(0, tg, lt);
      P(rosie, { pos: R, heading: headTo(R, V(-2.6, 0, -2.05)), expr: lt > tg ? "shocked" : "suspicious", props: { B: "flashlight" }, armB: [1.25, 1, 0.2], armA: lt > tg ? [1.6, 1, 2.3] : [0.5, 1, 0.8], tint: 0x9aaad0, jump: lt > tg && lt < tg + 0.25 ? 0.08 : 0 });
      torch(R.clone().add(V(0.15, 1.0, -0.2)), V(lerp(-4.0, -2.6, sweep), 1.15, cZ - 0.1));
      if (lt > tg) num(PIE_TOP, "6", clamp((lt - tg) / 1.4), { px: 200, dy: 260, col: "#ff6a5a" });
      aim(cam, V(-1.0, 1.4, 1.4), V(-2.8, 1.05, -1.4), 50);
      return { post: dofTo(V(-2.6, 1.2, -2.05), 0.0005), fx: { vignette: 0.55 } };
    },
    // 13. footprints in the flour. Tiny ones.
    prints(lt, s) {
      dark(lt, []); setFlour(1, true); pie.set(6);
      const R = V(-2.45, 0, -0.35), k = ease(clamp(lt / s.dur));
      P(rosie, { pos: R, heading: 0.2, crouch: 0.5, expr: "surprised", props: { B: "flashlight" }, armB: [0.6, 1, 0.2], look: [0, -0.6], tint: 0x9aaad0 });
      torch(R.clone().add(V(0.1, 0.8, 0.2)), V(FL.x, 0, lerp(0.4, 1.6, k)), 0.3);
      const tt2 = wordAt(s, "s11", /^tiny/i, 0.7);
      aim(cam, V(lerp(-3.5, -3.3, k), lerp(0.75, 0.55, k), lerp(-0.2, 0.25, k)), V(FL.x, 0.0, lerp(0.9, 1.25, k)), lt > tt2 ? 30 : 40);
      return { exposure: 0.8, post: dofTo(V(FL.x, 0, 1.1), 0.0005), fx: { vignette: 0.6 } };
    },
    // 14. they didn't go to the door. They went to the window. (open a crack, the curtains blowing in)
    window(lt, s) {
      const f = dark(lt, [s.dur * 0.78]); setFlour(1, true); pie.set(6); bell.visible = true; setWindow(1);
      const tw = wordAt(s, "s12", /^window/i, 0.7) - 0.35, k = sm(tw - 0.2, tw + 0.3, lt);
      const look = V(lerp(0.9, -3.4, k), lerp(1.7, 0.75, k), lerp(Z1, 4.2, k));
      torch(V(-2.4, 1.0, 0.4), V(lerp(0.9, -3.4, k), lerp(1.2, 0.5, k), Z1 - 0.2), 0.9);
      aim(cam, V(lerp(-1.3, -2.6, k), lerp(1.3, 1.4, k), lerp(1.6, 0.9, k)), look, lerp(44, 48, k));
      return { post: dofTo(look, 0.0005), fx: { vignette: 0.55, flash: f * 0.15 } };
    },
    // 15. outside, in the rain, a little boy eating pie with his hands
    boy(lt, s) {
      const f = storm(lt, [s.dur * 0.2], { near: V(-5.6, 0, 6) });
      const B = V(-5.75, Y, 6.05);
      P(boyT, { pos: B, heading: Math.PI, sit: 1, seatH: 0.18, expr: "sad", props: { A: "slice" }, armA: [1.5 + Math.sin(lt * 4) * 0.2, 1, 2.0], armB: [1.1, 1, 1.6], look: [0, -0.3], nod: Math.sin(lt * 4) * 0.05, tint: f > 0.2 ? 0xffffff : 0xaab4d8 });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-5.4, -5.6, k), lerp(1.5, 1.35, k), lerp(2.0, 2.8, k)), V(-5.75, lerp(1.3, 1.1, k), 6.0), 46);
      return { set: T, post: dofTo(B.clone().add(V(0, 0.6, 0)), 0.0005), exposure: 0.95 };
    },
    // 16. soaking wet, like he hadn't eaten in days (close)
    soaked(lt, s) {
      const f = storm(lt, [], { near: V(-5.6, 0, 6) });
      const B = V(-5.75, Y, 6.05);
      P(boyT, { pos: B, heading: Math.PI, sit: 1, seatH: 0.18, expr: lt > s.dur * 0.55 ? "tears" : "sad", props: { A: "slice" }, armA: [1.6 + Math.sin(lt * 5) * 0.25, 1, 2.1], armB: [1.1, 1, 1.6], look: [0.1, -0.2], nod: Math.sin(lt * 5) * 0.05, tint: 0xaab4d8 });
      drips(boyT, 8);
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(-5.62, lerp(0.95, 0.9, k), lerp(4.55, 4.95, k)), V(-5.75, 0.82, 6.05), 40);
      return { set: T, post: dofTo(B.clone().add(V(0, 0.75, 0)), 0.0007), exposure: 0.95 };
    },
    // 17. Rosie turned around to go wake up Gus (at the window, looking out; she turns)
    turn(lt, s) {
      const f = dark(lt, []); setFlour(1, true); pie.set(6); setWindow(1);
      const R = V(-3.0, 0, 3.95), tr = s.dur * 0.55, turned = sm(tr - 0.25, tr + 0.25, lt);
      P(rosie, { pos: R, heading: lerp(0, Math.PI, turned), expr: turned > 0.5 ? "determined" : "sad", props: { B: "flashlight" }, armB: [0.6, 1, 0.4], look: [0, 0], walk: turned > 0.9 ? (lt - tr) * 2 : 0, amt: turned > 0.9 ? 1 : 0, tint: 0x9aaad0 });
      aim(cam, V(-2.75, 1.05, 1.9), V(-3.0, 0.95, 4.0), 42);
      return { post: dofTo(R.clone().add(V(0, 1, 0)), 0.0005), fx: { vignette: 0.55 } };
    },
    // 18. but Gus was already there, right behind her (lightning shows him)
    gusthere(lt, s) {
      const tb = Math.min(0.55, s.dur * 0.25), f = dark(lt, [tb, tb + 0.35]); setFlour(1, true); pie.set(6); setWindow(1);
      const R = V(-3.0, 0, 3.75), G = V(-2.95, 0, 2.95), sc = lt > tb ? 1 : 0;
      P(rosie, { pos: R, heading: Math.PI, expr: sc ? "shocked" : "determined", props: { B: "flashlight" }, armA: sc ? [2.6, 0.4, 0.5] : [0.5, 1, 0.6], armB: sc ? [2.5, 0.4, 0.5] : [0.6, 1, 0.4], jump: sc ? Math.max(0, Math.sin(clamp((lt - tb) / 0.4) * Math.PI)) * 0.18 : 0, tint: f > 0.2 ? 0xffffff : 0x9aaad0 });
      P(gus, { pos: G, heading: 0, expr: "neutral", look: [0, -0.5], armA: [0.3, 1, 0.4], armB: [0.3, 1, 0.4], tint: f > 0.2 ? 0xffffff : 0x5a6a98 });
      torch(R.clone().add(V(0.1, 1.0, -0.15)), V(-2.95, lerp(0.6, 1.6, clamp((lt - tb) / 0.4)), 2.95), 0.7);
      aim(cam, V(-1.2, 1.3, 4.1), V(-3.05, 1.25, 3.35), 52);
      if (lt > tb && lt < tb + 0.25) cam.position.x += Math.sin(lt * 90) * 0.015;
      return { post: dofTo(G.clone().add(V(0, 1.4, 0)), 0.0004), fx: { vignette: 0.5, flash: f * 0.3 } };
    },
    // 19. he'd known the whole time (Gus, calm, a little smile)
    knew(lt, s) {
      dark(lt, []); setWindow(1);
      const G = V(-2.95, 0, 2.95);
      P(gus, { pos: G, heading: 0.05, expr: lt > s.dur * 0.35 ? "happy" : "neutral", look: [0, -0.3], armA: [0.4, 1, 0.6], nod: Math.sin(lt * 2) * 0.04, tint: 0x8a96c0 });
      torch(V(-3.0, 1.0, 3.6), V(-2.95, 1.6, 2.9), 0.5);
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-1.3, -1.45, k), 1.55, lerp(4.0, 3.8, k)), V(-2.95, 1.55, 2.95), 40);
      return { post: dofTo(G.clone().add(V(0, 1.6, 0)), 0.0006), fx: { vignette: 0.55 } };
    },
    // 20. "who do you think leaves that window open?"
    who(lt, s) {
      dark(lt, []); setWindow(1); setFlour(1, true);
      const G = V(-2.95, 0, 2.95), R = V(-3.15, 0, 3.75), tp = s.dur * 0.3;
      P(gus, { pos: G, heading: 0.3, expr: "happy", armA: [lerp(0.4, 1.5, sm(tp, tp + 0.4, lt)), 0.6, 0.1], look: [-0.4, -0.2], tint: 0x8a96c0 });
      P(rosie, { pos: R, heading: Math.PI + 0.2, expr: "surprised", props: { B: "flashlight" }, armB: [0.6, 1, 0.4], look: [0.3, 0.4], tint: 0x9aaad0 });
      torch(V(-3.0, 1.0, 3.6), V(-2.95, 1.4, 2.9), 0.5);
      aim(cam, V(-0.45, 1.35, 3.6), V(-3.1, 1.2, 3.3), 52);
      return { post: dofTo(V(-3.0, 1.3, 3.3), 0.0004), fx: { vignette: 0.55 } };
    },
    // 21. he wasn't losing a slice every night. He was leaving one (Gus sets a slice on the sill, earlier that night)
    leaving(lt, s) {
      night({ power: 0.22, rain: 1 }); setWindow(sm(0.2, 1.2, lt)); setFlour(0); pie.set(7);
      const G = V(-3.35, 0, 3.75), put = sm(0.6, 1.3, lt);
      sillSlice.visible = put > 0.6; P(gus, { pos: G, heading: 0, expr: "happy", props: put < 0.6 ? { A: "slice" } : {}, armA: [lerp(0.8, 1.2, put), 1, lerp(1.2, 0.4, put)], look: [0, -0.4] });
      const tl2 = wordAt(s, "s19", /^leaving/i, 0.65);
      swap(clamp(lt / 0.3) * (lt < s.dur ? 1 : 0), clamp((lt - tl2 + 0.15) / 0.6));
      aim(cam, V(-2.3, 1.5, 0.9), V(-3.35, 1.1, Z1), 44);
      return { exposure: 0.72, post: dofTo(V(-3.4, 0.9, Z1 - 0.2), 0.0005), fx: { vignette: 0.45 } };
    },
    // 22. then Rosie had an even better idea
    idea(lt, s) {
      night({ power: 0.4, rain: 1 }); setWindow(1); setFlour(1, true);
      const R = V(-3.15, 0, 3.75), ti = wordAt(s, "s20", /^idea/i, 0.7);
      P(rosie, { pos: R, heading: Math.PI + 0.1, expr: lt > ti ? "grin" : "neutral", props: { B: "flashlight" }, armA: lt > ti ? [2.4, 0.3, 0.6] : [0.5, 1, 0.6], armB: [0.6, 1, 0.4], look: [0, 0.3], jump: lt > ti && lt < ti + 0.3 ? 0.08 : 0 });
      bulb(rosie, (lt - ti + 0.1) / 0.4);
      aim(cam, V(-3.0, 1.15, 1.6), V(-3.15, 1.25, 3.75), 42);
      return { post: dofTo(R.clone().add(V(0, 0.9, 0)), 0.0006), fx: { vignette: 0.4 } };
    },
    // 23. the next night, the window was closed, but the door was open (pan from the window to the door)
    sign(lt, s) {
      const o = night({ power: 1, rain: 0.4 }); setWindow(0); pie.set(8); sign.visible = true; closed.visible = false; bell.visible = true;
      const td = wordAt(s, "s21", /^door/i, 0.7) - 0.4, k = sm(td - 0.3, td + 0.5, lt);
      D.door.rotation.y = -1.25;
      const look = V(lerp(-3.6, 0.9, k), lerp(1.2, 1.4, k), Z1);
      const B = V(0.95, 0, Z1 + 0.35); P(boy, { pos: B, heading: Math.PI, expr: "surprised", look: [0, 0.1], tint: 0xc8d0e8 });
      aim(cam, V(lerp(-2.6, -0.6, k), 1.4, lerp(1.2, 0.6, k)), look, 46);
      return { post: dofTo(look, 0.0004) };
    },
    // 24. and a sign on the counter: THE PIE THIEF EATS FREE
    eatsfree(lt, s) {
      night({ rain: 0.4 }); pie.set(8); sign.visible = true; closed.visible = false; D.door.rotation.y = -1.25;
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-3.3, -3.4, k), lerp(1.55, 1.42, k), lerp(-0.45, -0.95, k)), V(-3.4, 1.2, -1.86), 42);
      return { exposure: 0.8, bloom: { strength: 0.25 }, post: dofTo(V(-3.4, 1.2, -1.86), 0.0006) };
    },
    // 25. now he sits on the stool by the window every single night (dry, with pie and cocoa; Rosie and Gus)
    stool(lt, s) {
      night({ rain: 0.5 }); pie.set(7); sign.visible = true; closed.visible = false;
      const seat = STOOL(0), B = seat;
      boyPlate.visible = true; boyPlate.position.set(seat.x, cH + 0.006, cZ + 0.22); mug.visible = true; mug.position.set(seat.x + 0.26, cH + 0.05, cZ + 0.2);
      P(boyDry, { pos: B, heading: Math.PI, sit: 1, seatH: SEAT, expr: "happy", armA: [1.25 + Math.sin(lt * 4) * 0.1, 1, 1.4], armB: [1.1, 1, 1.4], look: [0.2, -0.2] });
      P(rosie, { pos: seat.clone().add(V(0.75, 0, 0.1)), heading: Math.PI + 0.25, sit: 1, seatH: SEAT, expr: "laugh", armA: [1.1, 1, 1.4], look: [-0.5, 0] });
      P(gus, { pos: seat.clone().add(V(0.35, 0, 0.75)), heading: Math.PI - 0.2, expr: "happy", armA: [1.3, 0.2, 0.3], look: [-0.3, -0.2] });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-3.95, -3.8, k), 1.75, lerp(-3.55, -3.45, k)), V(-3.6, 1.3, -0.8), 54);
      return { post: dofTo(B.clone().add(V(0, 1.1, 0)), 0.0004) };
    },
    // 26. and there are still eight slices. Gus just bakes two pies.
    eight(lt, s) {
      night({ rain: 0.4 }); pie.set(8); pie2.g.visible = true; pie2.set(8); sign.visible = true; closed.visible = false;
      const tt2 = wordAt(s, "s24", /^two/i, 0.7);
      P(gus, { pos: GUS.clone().add(V(0.4, 0, 0)), heading: 0, expr: lt > tt2 ? "grin" : "happy", look: [0.1, 0], armA: lt > tt2 ? [1.8, 0.8, 0.2] : [0.5, 1, 1.2] });
      num(PIE_TOP, "8", clamp(lt / 0.8), { px: 150, dy: 200, col: "#ffd23d" });
      if (lt > tt2) num(V(-1.75, cH + 0.15, cZ - 0.05), "+8", clamp((lt - tt2) / 0.8), { px: 150, dy: 200, col: "#3dff7a" });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(-2.15, lerp(1.45, 1.42, k), lerp(1.3, 1.0, k)), V(-2.15, 1.38, -2.4), 44);
      return { post: dofTo(V(-2.2, 1.3, -2.1), 0.0004) };
    },
    // 27. would you have caught the pie thief? (Rosie points the magnifier at us; the boy waves)
    ask(lt, s) {
      night({ rain: 0.4 }); pie.set(8); pie2.g.visible = true; pie2.set(7); sign.visible = true; closed.visible = false;
      const seat = STOOL(2), R = V(-1.5, 0, -0.45);
      P(boyDry, { pos: seat, heading: 0.5, sit: 1, seatH: SEAT, expr: "laugh", armA: [2.6 + Math.sin(lt * 8) * 0.2, 0.2, 0.4], look: [0.4, 0.1] });
      P(rosie, { pos: R, heading: 0.1, expr: "grin", props: { A: "magnifier" }, armA: [1.6, 1, 0.3], look: [0, 0.1] });
      P(gus, { pos: GUS.clone().add(V(0.5, 0, 0)), heading: 0, expr: "happy", armA: [0.4, 1, 1.4], armB: [0.4, 1, 1.4] });
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(-1.75, -1.8, k), 1.15, lerp(2.4, 1.9, k)), V(-1.85, 1.15, -1.0), 46);
      return { post: dofTo(R.clone().add(V(0, 0.95, 0)), 0.0004) };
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

  const route = (sh, lt, t) => {
    if (sh.id === "cta") {
      const L = sh.L("n91"), popK = clamp((lt - L) / 0.35) * clamp((L + 0.7 - lt) / 0.35);
      cta.update(lt, { spin: lt * 0.32, pop: popK, show78: 0 });
      const k = ease(clamp(lt / sh.dur)), a = lerp(0.55, -0.45, k), r = lerp(8.2, 6.6, k);
      aim(cta.camera, V(Math.sin(a) * r, lerp(2.2, 2.7, k), Math.cos(a) * r), V(0, lerp(2.0, 2.4, k), 0), 42);
      return { set: cta, fx: { flash: clamp(1 - lt / 0.3) * 0.2, vignette: 0.5 }, state: { cta: ctaTimes() } };
    }
    all.forEach((c) => { c.root.visible = false; c.mat.opacity = 1; c.mat.color.set(0xffffff); }); tt = t; queue = []; draws = [];
    // the diner's default state
    pie.g.visible = true; pie2.g.visible = false; sign.visible = false; closed.visible = true; bell.visible = false; swing.rotation.set(0, 0, 0); D.door.rotation.y = 0;
    setFlour(0); setWindow(0); sillSlice.visible = false; boyPlate.visible = false; mug.visible = false; D.flash.intensity = 0; D.flash2.intensity = 0; D.setClock(11, 0);
    calm();
    const o = (SH[sh.id] || SH.hook)(lt, sh, t) || {};
    const set = o.set || D, camF = set.camera, cp = camF.position;
    queue.forEach(([c, a]) => { c.pose(camF, a); if (Math.hypot(c.root.position.x - cp.x, c.root.position.z - cp.z) < 0.4) c.root.visible = false; });
    const cut = clamp(1 - lt / 0.1), dr = draws.slice();
    return { set, exposure: o.exposure, bloom: o.bloom, post: o.post || {}, fx: { grain: 0, vignette: 0.3, black: cut * 0.3, ...(o.fx || {}) },
      state: { capStyle: "story", capY: o.capY, draw: dr.length ? (g) => dr.forEach((f) => f(g)) : null } };
  };
  route.sets = { T, D, cta, rosie, gus };
  return route;
}
