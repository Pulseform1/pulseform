// THE LAST HOUSE. Nobody trick-or-treats at the last house on Main Street: nobody has lived there for forty years.
// But this Halloween its porch light turns on. Every kid in town dares Mia to knock. Every step creaks; before she
// can knock, the door opens: an old man in a sweater with a bowl of candy. "You're the first one in a very long
// time." He gives her the biggest candy bar she's ever seen, asks if the old candy shop is still open (it closed
// before she was born), smiles: "Happy Halloween." The door closes. Her friends stare: "Who were you talking to?"
// The porch light is off; the door is boarded shut, like it has been for forty years. The wrapper says best before
// October 1984. She never tells anybody, but next Halloween she comes back with every kid in town, and the porch
// light is on again.
// Flat 2D cartoon people (src/sets/toon2d.js) in the 3D town (src/sets/town.js), on Halloween night.
import * as THREE from "three";
import { createTown } from "../../sets/town.js";
import { makeToon, PEOPLE, townsperson, bubble } from "../../sets/toon2d.js";
import { createCta } from "../../sets/cta.js";
import { V, clamp, lerp, ease, aim, hand, canvas, ctex } from "../../sets/kit.js";

const W = 1080, H = 1920, TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const headTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const std = (color, roughness = 0.6, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });

export async function makeShots(renderer, tl) {
  const T = await createTown(renderer), cta = createCta();
  T.folk.forEach((f) => (f.root.visible = false)); Object.values(T.cast).forEach((f) => (f.root.visible = false)); T.truck.visible = false;
  T.lamps.forEach((l) => { if (Math.abs(l.position.x + 14) < 0.6 && l.position.z > 0) l.visible = false; });
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordAt = (sh, id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t - sh.t0 : sh.dur * frac; };

  // ------------------------------------------------------------------ the people (in costumes)
  const all = [];
  const mk = (spec) => { const c = makeToon(spec); T.scene.add(c.root); c.root.visible = false; all.push(c); return c; };
  const kid = (o) => ({ h: 1.2, headR: 0.25, sw: 0.16, ww: 0.15, hw: 0.16, belly: 0, cheeks: true, sleeves: "long", ...o });
  const MIA = kid({ h: 1.24, skin: "#e9b48e", hair: "long", hairC: "#2a1e1a", shirt: "#6a3a9a", pants: "#2a2238", shoes: "#1e1a24", lashes: true, freckles: true, hat: "witch", hatC: "#3a2458" });
  const OLD = { h: 1.6, headR: 0.28, sw: 0.21, ww: 0.21, hw: 0.2, belly: 0.06, skin: "#f0c8a8", hair: "sides", hairC: "#ecebe8", shirt: "#a8483c", stripes: "#8a3a30", pants: "#5a5048", shoes: "#3a2a24", glasses: true, brows: "bushy", cheeks: true, sleeves: "long", nose: "big" };
  const COSTUMES = [
    { shirt: "#f4f4f8", raincoat: "#f4f4f8", hat: "hood" },                            // a ghost
    { shirt: "#1e1a24", pants: "#1e1a24", hat: "top" },                                // a vampire
    { shirt: "#c8483c", pants: "#3a4a6a", hat: "cowboy", hatC: "#8a5a2e" },            // a cowboy
    { shirt: "#ff8a2a", stripes: "#e06a1a", pants: "#2a2a34", hat: "beanie", hatC: "#3a8a3a" },   // a pumpkin
    { shirt: "#3a8ee8", pants: "#3a8ee8", hat: "cap", hatC: "#e83a4a" },               // a racer
    { shirt: "#4ac86a", pants: "#2a5a3a", hat: "witch", hatC: "#2a4a2a" },             // another witch
  ];
  const costumed = (i) => kid({ ...townsperson(i * 3 + 70), h: 1.08 + (i % 4) * 0.07, belly: 0, mustache: null, stripes: null, glasses: false, ...COSTUMES[i % COSTUMES.length] });
  const mia = mk(MIA), old = mk(OLD), oldGhost = mk(OLD);
  const friends = [0, 1, 2, 3].map((i) => mk(costumed(i)));
  const kids = Array.from({ length: 14 }, (_, i) => mk(costumed(i + 4)));
  const parents = Array.from({ length: 3 }, (_, i) => mk(townsperson(i + 90)));

  let cam = T.camera, tt = 0, queue = [], draws = [];
  const P = (c, o) => { c.root.visible = true; queue.push([c, { t: tt, ...o }]); return c; };
  const walkTo = (a, b, k, stride = 0.5) => { const p = a.clone().lerp(b, clamp(k)); return { pos: p, heading: headTo(a, b), walk: (a.distanceTo(b) * clamp(k)) / stride, amt: k > 0 && k < 1 ? 1 : 0 }; };
  const toScreen = (v) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  const dof = (focus, aperture = 0.0007, maxblur = 0.008) => ({ dof: { focus, aperture, maxblur } });
  const dofTo = (v, aperture = 0.0007) => dof(cam.position.distanceTo(v), aperture);
  const say = (c, text, a, o = {}) => draws.push((g) => { const h = c.headWorld().add(V(0, (o.up ?? 0.36) * (c.spec.h > 1.5 ? 1 : 0.8), 0)), [x, y] = toScreen(h), size = o.size ?? 58;
    g.save(); g.font = `900 ${size}px Nunito, sans-serif`; const bw = g.measureText(text).width + size * 1.1; g.restore();
    const cx = clamp(x + (o.dx ?? 0), bw / 2 - bw * 0.15 + 40, W - bw / 2 - bw * 0.15 - 40); bubble(g, text, cx, clamp(y, 260, H - 200), { a, size, tail: o.tail ?? 1 }); });
  const popIn = (lt, a, b = a + 1.6) => clamp((lt - a) / 0.15) * clamp((b - lt) / 0.2);
  const comic = (g, text, x, y, px, fill = "#ffffff", rot = 0, s = 1, a = 1) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.scale(s, s); g.font = `400 ${px}px 'Luckiest Guy', Nunito, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.18; g.strokeStyle = "#1e1a2a"; g.strokeText(text, 0, 0); g.fillStyle = fill; g.fillText(text, 0, 0); g.restore(); };

  // ------------------------------------------------------------------ the last house (Grandma's house from the other films, abandoned)
  const G = T.gma.group, gd = T.gma.door, leaf = gd.children[0], dW = leaf.geometry.parameters.width + 0.06, dH = leaf.geometry.parameters.height + 0.03;
  const DL = gd.position.clone();                                    // the door's hinge (house-local)
  const DOOR = G.localToWorld(DL.clone().add(V(dW / 2, 0, 0))); DOOR.y = 0.3;   // the middle of the doorway, at porch height (world)
  const FRONT = V(0, 0, -1);                                         // the house faces the street (-z)
  const MIA_AT = DOOR.clone().add(V(0, 0, -0.8)), OLD_AT = DOOR.clone().add(V(0, 0, -0.18));
  // what's behind the door: a warm old hallway (a painted plane)
  const hallC = canvas(256, 512), hg = hallC.getContext("2d");
  { const gr = hg.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#c88a3a"); gr.addColorStop(1, "#6a3a1a"); hg.fillStyle = gr; hg.fillRect(0, 0, 256, 512);
    hg.fillStyle = "rgba(255,230,170,.18)"; for (let x = 0; x < 256; x += 32) hg.fillRect(x, 0, 12, 330);
    hg.fillStyle = "#4a2a14"; hg.fillRect(0, 330, 256, 182); hg.fillStyle = "#3a2010"; for (let i = 0; i < 6; i++) hg.fillRect(150 - i * 10, 470 - i * 30, 110, 10);
    hg.fillStyle = "#2a1a0e"; hg.fillRect(30, 110, 70, 90); hg.fillStyle = "#d8b878"; hg.fillRect(38, 118, 54, 74); hg.fillStyle = "#8a6a3a"; hg.beginPath(); hg.arc(65, 148, 16, 0, TAU); hg.fill();
    const lg = hg.createRadialGradient(128, 60, 4, 128, 60, 140); lg.addColorStop(0, "rgba(255,240,190,.9)"); lg.addColorStop(1, "rgba(255,200,120,0)"); hg.fillStyle = lg; hg.fillRect(0, 0, 256, 300); }
  const hallM = new THREE.MeshBasicMaterial({ map: ctex(hallC), color: 0xffffff, fog: false });
  const hallP = new THREE.Mesh(new THREE.PlaneGeometry(dW - 0.04, dH - 0.03), hallM); hallP.position.copy(DL).add(V(dW / 2, dH / 2, -0.01)); G.add(hallP);
  const inLight = new THREE.PointLight(0xffb860, 0, 6, 1.4); inLight.position.copy(DL).add(V(dW / 2, 1.7, 0.6)); G.add(inLight);
  // the porch light (a little lantern beside the door)
  const pl = new THREE.Group(); pl.position.copy(DL).add(V(dW + 0.42, 2.0, 0.14)); G.add(pl);
  pl.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.16), std(0x1e1a1a, 0.5, { metalness: 0.5 })));
  const bulbM = new THREE.MeshStandardMaterial({ color: 0x3a3020, emissive: 0xffc870, emissiveIntensity: 0 }), bulb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.12), bulbM); pl.add(bulb);
  const porchL = new THREE.PointLight(0xffc070, 0, 7, 1.5); porchL.position.set(0, -0.15, 0.4); pl.add(porchL);
  const setPorch = (k) => { bulbM.emissiveIntensity = 3.5 * k; bulbM.color.setHex(k > 0.1 ? 0xfff0c0 : 0x3a3020); porchL.intensity = 9 * k; };
  // the boards over the door
  const boards = new THREE.Group(); boards.position.copy(DL).add(V(dW / 2, dH / 2, 0.16)); G.add(boards);
  { const bm = std(0x7a6450, 0.95), nails = std(0x6a6a70, 0.4, { metalness: 0.7 });
    for (const [y, rot, w] of [[0.55, 0.35, dW + 0.5], [-0.3, -0.3, dW + 0.5], [0.05, 0.05, dW + 0.4], [-0.85, 0.12, dW + 0.3]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, 0.04), bm); b.position.set(0, y, 0.02); b.rotation.z = rot; b.castShadow = true; boards.add(b);
      for (const s of [-1, 1]) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), nails); n.position.set(s * w * 0.42 * Math.cos(rot), y + s * w * 0.42 * Math.sin(rot), 0.05); boards.add(n); } } }
  // cobwebs in the corners of the doorway (a canvas web)
  const webC = canvas(256, 256), wg = webC.getContext("2d"); wg.strokeStyle = "rgba(235,235,245,.75)"; wg.lineWidth = 2.2;
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); wg.beginPath(); wg.moveTo(0, 0); wg.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); wg.stroke(); }
  for (let r = 30; r < 250; r += 34) { wg.beginPath(); for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2), rr2 = r * (i % 2 ? 0.92 : 1); i ? wg.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2) : wg.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } wg.stroke(); }
  const webM = new THREE.MeshBasicMaterial({ map: ctex(webC), transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const webs = [[0, dH, 0], [dW, dH, Math.PI / 2]].map(([x, y, r]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), webM); m.position.copy(DL).add(V(x + (r ? -0.35 : 0.35), y - 0.35, 0.2)); m.rotation.z = Math.PI + (r ? -Math.PI / 2 : 0) + (r ? Math.PI : 0); G.add(m); return m; });
  webs[0].rotation.z = -Math.PI / 2; webs[1].rotation.z = Math.PI;
  const setDoor = (open) => { gd.rotation.y = 1.35 * open; hallM.color.setScalar(open > 0.02 ? 1 : 0.1); inLight.intensity = 8 * open; };

  // ------------------------------------------------------------------ Halloween on Main Street: jack-o'-lanterns, a moon, ground fog
  const faceC = canvas(256, 256), fg = faceC.getContext("2d"); fg.fillStyle = "#000"; fg.fillRect(0, 0, 256, 256); fg.fillStyle = "#ffd25a";
  fg.beginPath(); fg.moveTo(60, 110); fg.lineTo(100, 110); fg.lineTo(80, 70); fg.fill(); fg.beginPath(); fg.moveTo(156, 110); fg.lineTo(196, 110); fg.lineTo(176, 70); fg.fill();
  fg.beginPath(); fg.moveTo(50, 150); for (let i = 0; i <= 8; i++) fg.lineTo(50 + i * 19.5, i % 2 ? 150 : 170); fg.lineTo(206, 170); fg.quadraticCurveTo(128, 240, 50, 170); fg.closePath(); fg.fill();
  const faceT = ctex(faceC);
  const pumpkinM = std(0xff7a1a, 0.55), faceM = new THREE.MeshBasicMaterial({ map: faceT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), stemM = std(0x4a6a2a, 0.8);
  const pumpkin = (x, y, z, s = 1, ry = Math.PI, glow = false) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); T.scene.add(g);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 12), pumpkinM); b.scale.set(1.15, 0.85, 1.05); b.position.y = 0.18; b.castShadow = true; g.add(b);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), faceM); f.position.set(0, 0.2, 0.235); g.add(f); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.1, 6), stemM); st.position.y = 0.38; g.add(st);
    if (glow) { const L = new THREE.PointLight(0xff9a3a, 1.6, 3, 1.6); L.position.set(0, 0.25, 0.4); g.add(L); } return g; };
  // the street's lit porches (not the last house)
  [[-8.2, 5.35, 1, true], [-7.4, 5.4, 0.8, false], [2.3, 5.4, 1.1, true], [3.2, 5.35, 0.8, false], [7.6, 5.4, 1, true], [-20.6, 5.4, 0.9, true], [-19.8, 5.4, 0.75, false], [-4.5, -5.35, 1, true], [-10.4, -5.35, 0.9, false], [0.6, -5.35, 1, false]].forEach(([x, z, s, gl]) => pumpkin(x, 0.15, z, s, z > 0 ? Math.PI : 0, gl));
  // the pumpkins the kids bring next year (on the last house's porch steps)
  const gift = [[-14.9, 4.25, 0.8], [-13.1, 4.25, 0.9], [-15.6, 4.3, 0.7], [-12.4, 4.3, 0.75]].map(([x, z, s], i) => pumpkin(x, 0.3, z, s, Math.PI, i < 2)); gift.forEach((p) => (p.visible = false));
  // the moon, behind the house
  const moonC = canvas(256, 256), mg = moonC.getContext("2d"); { const gr = mg.createRadialGradient(128, 128, 60, 128, 128, 128); gr.addColorStop(0, "rgba(255,248,220,1)"); gr.addColorStop(0.75, "rgba(255,240,200,1)"); gr.addColorStop(0.78, "rgba(255,230,180,.35)"); gr.addColorStop(1, "rgba(255,220,160,0)"); mg.fillStyle = gr; mg.fillRect(0, 0, 256, 256); mg.fillStyle = "rgba(220,205,170,.5)"; for (const [x, y, r] of [[100, 100, 18], [150, 140, 12], [115, 160, 9], [160, 95, 7]]) { mg.beginPath(); mg.arc(x, y, r, 0, TAU); mg.fill(); } }
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ map: ctex(moonC), transparent: true, fog: false, depthWrite: false })); moon.position.set(-10, 26, 75); moon.rotation.y = Math.PI; T.scene.add(moon);
  // low fog drifting along the ground
  const fogC = canvas(512, 256), fgc = fogC.getContext("2d"); { const r = mulberry(5); for (let i = 0; i < 70; i++) { const x = r() * 512, y = 90 + r() * 80, rad = 40 + r() * 90, gr = fgc.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, "rgba(200,210,240,.16)"); gr.addColorStop(1, "rgba(200,210,240,0)"); fgc.fillStyle = gr; fgc.fillRect(0, 0, 512, 256); } }
  const fogT = ctex(fogC); fogT.wrapS = THREE.RepeatWrapping; fogT.repeat.set(2, 1);
  const fogs = [3.9, 1.0, -1.5].map((z, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 0.7), new THREE.MeshBasicMaterial({ map: fogT, transparent: true, depthWrite: false, opacity: 0.5 })); m.position.set(-14, 0.4, z); T.scene.add(m); return m; });

  // the candy bar (a huge one), and its wrapper
  const barC = canvas(1024, 384), bgc = barC.getContext("2d");
  { bgc.fillStyle = "#6a2a8a"; bgc.fillRect(0, 0, 1024, 384); bgc.fillStyle = "#ffd23d"; bgc.fillRect(0, 40, 1024, 22); bgc.fillRect(0, 322, 1024, 22);
    bgc.save(); bgc.translate(512, 170); bgc.rotate(-0.05); bgc.font = "400 150px 'Luckiest Guy', Nunito"; bgc.textAlign = "center"; bgc.textBaseline = "middle"; bgc.lineWidth = 22; bgc.strokeStyle = "#2a0a3a"; bgc.strokeText("MEGA BAR", 0, 0); bgc.fillStyle = "#fff4d0"; bgc.fillText("MEGA BAR", 0, 0); bgc.restore();
    bgc.fillStyle = "#ffe8a0"; bgc.font = "700 34px 'Courier New', monospace"; bgc.textAlign = "left"; bgc.fillText("BEST BEFORE", 620, 268); bgc.font = "900 40px 'Courier New', monospace"; bgc.fillText("OCT 1984", 640, 306);
    bgc.fillStyle = "#fff"; bgc.font = "900 36px Nunito"; bgc.fillText("NEW! 5¢", 60, 290); }
  const barT = ctex(barC), side = std(0x5a2278, 0.5);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.16), [side, side, new THREE.MeshStandardMaterial({ map: barT, roughness: 0.35 }), side, side, side]); bar.castShadow = true; T.scene.add(bar); bar.visible = false;
  const Y = 0.15;

  // ------------------------------------------------------------------ the night
  const night = (o = {}) => {
    cam = T.camera; T.setMood("night"); const nr = o.near || V(-14, 0, 3); T.focus(nr.x, nr.z, 14);
    T.lights({ windows: { grandma: 0, houseS: 0.9, houseSW: 0.8, diner: 0.8, bakery: 0.6, store: 0.6, houseNW: 0.7, houseNE: 0.7, houseSE: 0.8, post: 0.5 }, lampsOn: (i, p) => (Math.abs(p.x + 14) < 0.6 && p.z > 0 ? 0 : o.lamps ?? 1), near: nr });
    T.scene.fog.color.set(0x161a30); T.scene.fog.near = 8; T.scene.fog.far = 70; T.scene.environmentIntensity = 0.3; T.sun.intensity = 0.35; T.sun.color.set(0xa8b8ff);
    fogT.offset.x = tt * 0.01; fogs.forEach((m) => (m.material.opacity = o.fog ?? 0.5));
  };
  const near = (lt) => 0;
  // the friends on the sidewalk below the porch
  const FRIENDS = [V(-14.9, Y, 3.35), V(-13.15, Y, 3.25), V(-15.6, Y, 2.85), V(-12.5, Y, 2.8)];
  const friendsPose = (mood, lt, o = {}) => friends.forEach((c, i) => { const p = FRIENDS[i], face = o.face ? headTo(p, o.face) : headTo(p, DOOR);
    const A = mood === "dare" ? { expr: ["grin", "laugh", "smug", "grin"][i], armA: [2.2 + Math.sin(lt * 8 + i) * 0.3, 0.6, 0.4] } : mood === "stare" ? { expr: ["shocked", "scared", "shocked", "worried"][i], armA: i % 2 ? [1.6, 1, 2.2] : undefined } : mood === "wait" ? { expr: ["worried", "neutral", "worried", "surprised"][i] } : { expr: "happy" };
    P(c, { pos: p, heading: face, props: { A: "pail" }, t: tt + i * 1.3, ...A, ...(o.each ? o.each(i) : {}) }); });

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. nobody trick-or-treats at the last house (kids pass by the lit houses; the camera finds the dark one)
    hook(lt, s) {
      night({ near: V(-10, 0, 3) }); const k = ease(clamp(lt / s.dur));
      kids.slice(0, 8).forEach((c, i) => { const x0 = -4 - i * 1.3, dir = i % 2 ? 1 : -1; P(c, { pos: V(x0 + lt * 0.8 * dir, Y, 4.75 + (i % 3) * 0.3), heading: dir > 0 ? Math.PI / 2 : -Math.PI / 2, walk: lt * 2 + i, amt: 1, props: { A: "pail" }, expr: ["happy", "laugh", "grin"][i % 3], t: tt + i }); });
      P(parents[0], { pos: V(-6.4 + lt * 0.5, Y, 4.4), heading: Math.PI / 2, walk: lt * 1.6, amt: 1, expr: "happy" });
      aim(cam, V(lerp(-3.5, -7.0, k), lerp(1.4, 1.7, k), lerp(1.6, 1.2, k)), V(lerp(-8, -14, k), lerp(1.2, 2.0, k), 6.0), lerp(50, 42, k));
      return { set: T, post: dofTo(V(-14, 1.5, 6), 0.0002), fx: { vignette: 0.45 } };
    },
    // 2. because nobody has lived there for forty years (the dark house, cobwebs, a slow push)
    hook2(lt, s) {
      night(); const k = ease(clamp(lt / s.dur));
      aim(cam, V(-14.0, lerp(1.3, 1.6, k), lerp(0.2, 2.0, k)), V(-14.0, lerp(2.4, 1.9, k), 6.5), 46);
      draws.push((g) => { const a = clamp((lt - 0.5) / 0.4); if (a > 0) comic(g, "40 YEARS", W / 2, 330, 120, "#d8e0ff", -0.04, 1, a * 0.9); });
      return { set: T, post: dofTo(V(-14, 1.5, 6.4), 0.0003), fx: { vignette: 0.6 } };
    },
    // 3. but this Halloween, its porch light turned on (it flickers, then holds)
    light(lt, s) {
      night(); const tl0 = wordAt(s, "s1", /^light/i, 0.6) - 0.3, u = lt - tl0;
      setPorch(u < 0 ? 0 : u < 0.5 ? (Math.sin(u * 60) > 0.2 ? 1 : 0.1) : 1);
      friendsPose("wait", lt, { each: (i) => (u > 0.2 ? { expr: ["shocked", "scared", "shocked", "surprised"][i], jump: u < 0.5 ? 0.08 : 0 } : {}) });
      P(mia, { pos: V(-14.45, Y, 2.7), heading: headTo(V(-14.45, Y, 2.7), DOOR), props: { A: "pail" }, expr: u > 0.2 ? "shocked" : "neutral" });
      aim(cam, V(-13.8, 0.85, -0.6), V(-14.0, 1.75, 5.8), 44);
      return { set: T, post: dofTo(V(-14, 1.4, 5.8), 0.0003), fx: { vignette: 0.5 } };
    },
    // 4. every kid in town dared Mia to knock
    dare(lt, s) {
      night(); setPorch(1); const M = V(-14.05, Y, 2.75);
      const SPOTS = [V(-14.75, Y, 2.3), V(-13.35, Y, 2.25), V(-15.2, Y, 1.75), V(-12.85, Y, 1.7)];
      friends.forEach((c, i) => P(c, { pos: SPOTS[i], heading: headTo(SPOTS[i], DOOR) + (i % 2 ? -0.3 : 0.3), props: { A: "pail" }, expr: ["grin", "laugh", "smug", "grin"][i], armA: [2.1 + Math.sin(lt * 8 + i) * 0.35, 0.7, 0.3], t: tt + i * 1.3 }));
      kids.slice(0, 4).forEach((c, i) => { const p = V(-15.0 + i * 0.95, Y, 1.0 - (i % 2) * 0.3); P(c, { pos: p, heading: headTo(p, DOOR), props: { A: "pail" }, expr: ["grin", "laugh", "smug", "happy"][i], armA: [2.0 + Math.sin(lt * 7 + i) * 0.3, 0.6, 0.4], t: tt + i }); });
      P(mia, { pos: M, heading: 0.15, props: { A: "pail" }, expr: "worried", look: [0, 0.25] });
      ["KNOCK!", "DO IT!", "KNOCK!"].forEach((w, i) => { const t0 = 0.3 + i * 0.7; if (lt > t0) say(friends[i], w, popIn(lt, t0, t0 + 0.9), { size: 56 }); });
      const k = ease(clamp(lt / s.dur)); aim(cam, V(-14.0, 1.5, lerp(5.6, 5.3, k)), V(-14.05, 1.0, 2.2), 54);
      return { set: T, post: dofTo(M.clone().add(V(0, 0.9, 0)), 0.0004), fx: { vignette: 0.45 } };
    },
    // 5. so she walked up the steps; every single one creaked
    steps(lt, s) {
      night(); setPorch(1); const k = clamp(lt / s.dur), a = V(DOOR.x, Y, 3.4), b = V(DOOR.x, 0.3, MIA_AT.z), w = walkTo(a, b, k, 0.35);
      w.pos.y = lerp(Y, 0.3, sm(0.15, 0.45, k));
      P(mia, { ...w, heading: 0.35, amt: k < 0.98 ? 1 : 0, props: { A: "pail" }, expr: "worried", look: [0, 0.2] });
      const creaks = [0.12, 0.3, 0.48, 0.66].map((f) => f * s.dur);
      creaks.forEach((tc, i) => { if (lt > tc && lt < tc + 0.7) draws.push((g) => { const [x, y] = toScreen(w.pos.clone().add(V(0, 0.1, 0))); comic(g, "creak", x + (i % 2 ? 190 : -190), y - 60 - i * 30, 84, "#e8d8b8", 0.15 * (i % 2 ? 1 : -1), 0.8 + clamp((lt - tc) / 0.15) * 0.3, clamp((tc + 0.7 - lt) / 0.3)); }); });
      aim(cam, V(DOOR.x + 1.6, 1.25, 4.9), w.pos.clone().add(V(0, 0.6, 0)), 54);
      return { set: T, post: dofTo(w.pos.clone().add(V(0, 0.6, 0)), 0.0004), fx: { vignette: 0.5 } };
    },
    // 6. before she could knock, the door opened (warm light spills out)
    door(lt, s) {
      night(); setPorch(1); const to = wordAt(s, "s4", /^opened/i, 0.7) - 0.3, op = sm(to, to + 0.6, lt);
      setDoor(op);
      P(mia, { pos: MIA_AT, heading: 0.4, props: { A: "pail" }, expr: op > 0.3 ? "shocked" : "worried", armB: [lerp(1.5, 0.5, op), 1, lerp(0.3, 1.0, op)], jump: op > 0.3 && op < 0.6 ? 0.05 : 0 });
      aim(cam, V(DOOR.x + 1.9, 1.2, MIA_AT.z - 0.9), V(DOOR.x + 0.05, 1.15, DOOR.z - 0.35), 50);
      return { set: T, post: dofTo(MIA_AT.clone().add(V(0, 0.9, 0)), 0.0004), fx: { vignette: 0.5 } };
    },
    // 7. an old man in a sweater, holding a bowl of candy
    oldman(lt, s) {
      night(); setPorch(1); setDoor(1);
      P(old, { pos: OLD_AT, heading: Math.PI, expr: "happy", props: { A: "bowl" }, armA: [1.1, 1, 1.3], look: [0, -0.3] });
      P(mia, { pos: MIA_AT, heading: 0.4, props: { A: "pail" }, expr: "surprised", look: [0, 0.4] });
      const k = ease(clamp(lt / s.dur)); aim(cam, V(DOOR.x + lerp(1.9, 1.6, k), 1.3, MIA_AT.z - 0.4), V(DOOR.x - 0.1, 1.2, (MIA_AT.z + OLD_AT.z) / 2), 50);
      return { set: T, post: dofTo(OLD_AT.clone().add(V(0, 1.3, 0)), 0.0003), fx: { vignette: 0.45 } };
    },
    // 8. "you're the first one in a very long time"
    first(lt, s) {
      night(); setPorch(1); setDoor(1);
      P(old, { pos: OLD_AT, heading: Math.PI, expr: "happy", props: { A: "bowl" }, armA: [1.2, 1, 1.2], look: [0, -0.5], headTilt: 0.08 });
      say(old, "First one in a LONG time!", popIn(lt, 0.3, s.dur + 1), { size: 58 });
      const k = ease(clamp(lt / s.dur)); aim(cam, V(DOOR.x - 0.15, 1.15, lerp(OLD_AT.z - 1.25, OLD_AT.z - 1.05, k)), V(DOOR.x, 1.55, OLD_AT.z), 42);
      return { set: T, post: dofTo(OLD_AT.clone().add(V(0, 1.4, 0)), 0.0006), fx: { vignette: 0.45 } };
    },
    // 9. the biggest candy bar she'd ever seen
    bar(lt, s) {
      night(); setPorch(1); setDoor(1); const give = sm(0.3, 1.1, lt);
      P(old, { pos: OLD_AT, heading: Math.PI, expr: "happy", armA: [lerp(0.8, 1.4, give), 1, 0.3], props: { B: "bowl" }, armB: [1.0, 1, 1.3], look: [0, -0.5] });
      P(mia, { pos: MIA_AT, heading: 0, props: { A: "pail" }, expr: give > 0.7 ? "amazed" : "surprised", armB: [lerp(0.5, 1.3, give), 1, 0.3], look: [0, 0.2], jump: give > 0.95 ? Math.abs(Math.sin(lt * 9)) * 0.04 : 0 });
      bar.visible = true; bar.position.set(DOOR.x + 0.08, lerp(1.15, 0.95, give), lerp(OLD_AT.z - 0.25, MIA_AT.z + 0.22, give)); bar.rotation.order = "YXZ"; bar.rotation.set(0.5, 2.0, 0);
      aim(cam, V(DOOR.x + 1.35, 1.3, MIA_AT.z - 0.55), V(DOOR.x, 1.05, (OLD_AT.z + MIA_AT.z) / 2), 48);
      return { set: T, post: dofTo(bar.position, 0.0005), fx: { vignette: 0.45 } };
    },
    // 10. "is the old candy shop still open?"
    shop(lt, s) {
      night(); setPorch(1); setDoor(1);
      P(old, { pos: OLD_AT, heading: Math.PI, expr: "happy", props: { A: "bowl" }, armA: [1.1, 1, 1.3], look: [0.2, -0.4] });
      say(old, "Is the old candy shop still open?", popIn(lt, 0.3, s.dur + 1), { size: 52, dx: -30 });
      aim(cam, V(DOOR.x + 0.35, 1.25, OLD_AT.z - 1.15), V(DOOR.x, 1.5, OLD_AT.z), 42);
      return { set: T, post: dofTo(OLD_AT.clone().add(V(0, 1.4, 0)), 0.0006), fx: { vignette: 0.45 } };
    },
    // 11. Mia said it closed before she was born (over her shoulder... no: on her face, a little confused)
    closed(lt, s) {
      night(); setPorch(1); setDoor(1); bar.visible = false;
      P(mia, { pos: MIA_AT.clone().add(V(0, 0, -0.4)), heading: 0, props: { A: "pail", B: "candy" }, armB: [1.1, 1, 0.6], expr: "worried", look: [0, 0.35], headTilt: -0.08 });
      say(mia, "It closed before I was born.", popIn(lt, 0.25, s.dur + 1), { size: 52 });
      aim(cam, V(DOOR.x + 0.25, 1.2, OLD_AT.z), V(DOOR.x, 0.9, MIA_AT.z - 0.4), 56);
      return { set: T, post: dofTo(MIA_AT.clone().add(V(0, 0.95, 0)), 0.0006), fx: { vignette: 0.45 } };
    },
    // 12. he just smiled: "happy Halloween"
    smile(lt, s) {
      night(); setPorch(1); setDoor(1);
      P(old, { pos: OLD_AT, heading: Math.PI, expr: lt > 0.4 ? "happy" : "neutral", props: { A: "bowl" }, armA: [1.1, 1, 1.3], armB: [lerp(0.3, 2.4, sm(1.0, 1.4, lt)), 0.4, 0.4], look: [0, -0.4], headTilt: 0.1 });
      const th = wordAt(s, "s10", /^happy/i, 0.6); if (lt > th) say(old, "Happy Halloween.", popIn(lt, th, s.dur + 1), { size: 60 });
      const k = ease(clamp(lt / s.dur)); aim(cam, V(DOOR.x + 0.1, 1.45, lerp(OLD_AT.z - 1.0, OLD_AT.z - 0.85, k)), V(DOOR.x, 1.55, OLD_AT.z), 40);
      return { set: T, post: dofTo(OLD_AT.clone().add(V(0, 1.45, 0)), 0.0007), fx: { vignette: 0.45 } };
    },
    // 13. and the door closed
    shut(lt, s) {
      night(); setPorch(1); const c = sm(0.15, 0.7, lt); setDoor(1 - c);
      if (c < 0.9) P(old, { pos: OLD_AT.clone().add(V(0, 0, 0.12)), heading: Math.PI, expr: "happy", props: { A: "bowl" }, armA: [1.1, 1, 1.3] });
      P(mia, { pos: MIA_AT.clone().add(V(0.15, 0, 0)), heading: 0.5, props: { A: "pail", B: "candy" }, armB: [1.1, 1, 0.6], expr: "surprised" });
      aim(cam, V(DOOR.x + 1.7, 1.3, MIA_AT.z - 1.3), V(DOOR.x - 0.05, 1.1, (DOOR.z + MIA_AT.z) / 2), 50);
      return { set: T, post: dofTo(V(DOOR.x, 1.2, DOOR.z), 0.0003), fx: { vignette: 0.5 } };
    },
    // 14. Mia ran back to her friends, but they were staring at her
    back(lt, s) {
      night(); setPorch(1); const k = clamp(lt / (s.dur * 0.55)), a = V(DOOR.x, 0.3, MIA_AT.z), b = V(-14.0, Y, 2.6), w = walkTo(a, b, k, 0.7); w.pos.y = lerp(0.3, Y, sm(0.4, 0.75, k));
      P(mia, { ...w, run: k < 1 ? 1 : 0, props: { A: "pail", B: "candy" }, expr: "happy", look: [0, 0.1] });
      friendsPose("stare", lt, { face: w.pos });
      aim(cam, V(-14.1, 1.15, 0.0), V(-14.05, 1.0, 3.2), 50);
      return { set: T, post: dofTo(V(-14, 1, 2.9), 0.0004), fx: { vignette: 0.45 } };
    },
    // 15. "who were you talking to?"
    who(lt, s) {
      night(); setPorch(1); const M = V(-14.0, Y, 2.6);
      P(mia, { pos: M, heading: Math.PI, props: { A: "pail", B: "candy" }, expr: "surprised", look: [0, 0] });
      const WHO = [V(-14.75, Y, 2.0), V(-13.3, Y, 2.05), V(-14.3, Y, 1.55), V(-13.75, Y, 1.5)];
      friendsPose("stare", lt, { face: M, each: (i) => ({ pos: WHO[i], heading: headTo(WHO[i], M) }) });
      say(friends[1], "Who were you talking to?", popIn(lt, 0.3, s.dur + 1), { size: 54 });
      aim(cam, V(-13.75, 2.0, 5.0), V(-14.1, 0.85, 2.5), 50);
      return { set: T, post: dofTo(V(-14, 1, 3.0), 0.0003), fx: { vignette: 0.45 } };
    },
    // 16. Mia turned around: the porch light was off
    dark(lt, s) {
      night(); const tu = s.dur * 0.35, turned = sm(tu - 0.2, tu + 0.3, lt); setPorch(lt < tu + 0.35 ? 1 : 0);
      const M = V(-14.45, Y, 2.6);
      P(mia, { pos: M, heading: lerp(Math.PI, 0, turned), props: { A: "pail", B: "candy" }, expr: turned > 0.5 ? "scared" : "surprised" });
      aim(cam, V(-13.7, 0.8, 0.5), V(-14.0, 1.75, 6.2), 50);
      return { set: T, post: dofTo(V(-14, 1.7, 6.3), 0.0003), fx: { vignette: 0.6 } };
    },
    // 17. the door was boarded shut, like it had been for forty years
    boards(lt, s) {
      night(); boards.visible = true; webs.forEach((w) => (w.visible = true)); const k = ease(clamp(lt / s.dur));
      aim(cam, V(DOOR.x + lerp(0.4, 0.15, k), lerp(1.3, 1.35, k), lerp(3.2, 4.6, k)), V(DOOR.x, 1.3, DOOR.z), 44);
      return { set: T, post: dofTo(V(DOOR.x, 1.3, DOOR.z), 0.0004), fx: { vignette: 0.65 } };
    },
    // 18. then she looked at her candy bar
    wrapper(lt, s) {
      night(); boards.visible = true; const M = V(-14.0, Y, 2.6);
      P(mia, { pos: M, heading: Math.PI, props: { A: "pail" }, expr: "worried", look: [0, -0.6], armB: [1.0, 1, 0.5] });
      bar.visible = true; bar.position.copy(M).add(V(-0.1, 0.72, -0.3)); bar.rotation.set(-0.5, Math.PI + 0.15, 0);
      const k = ease(clamp(lt / s.dur)); aim(cam, V(-14.05, lerp(1.25, 1.15, k), lerp(1.3, 1.6, k)), V(-14.0, 0.95, 2.5), 46);
      return { set: T, post: dofTo(bar.position, 0.0005), fx: { vignette: 0.55 } };
    },
    // 19. best before, October 1984 (the wrapper, close)
    date(lt, s) {
      night(); const P0 = V(-14.0, 0.86, 2.32); bar.visible = true; bar.position.copy(P0); bar.rotation.set(-0.5, Math.PI, 0); bar.updateMatrixWorld(true);
      const k = ease(clamp(lt / s.dur)), tag = bar.localToWorld(V(0.104, 0.016, 0.036)), mid = bar.localToWorld(V(0.03, 0.016, 0));
      const look = mid.clone().lerp(tag, k), dist = lerp(0.5, 0.3, k);
      aim(cam, look.clone().add(V(0, 0.75, -0.66).normalize().multiplyScalar(dist)), look, 40);
      const td = wordAt(s, "s17", /^october/i, 0.6); if (lt > td) draws.push((g) => { const [x, y] = toScreen(tag); g.save(); g.globalAlpha = clamp((lt - td) / 0.2); g.strokeStyle = "#ff3a3a"; g.lineWidth = 12; g.beginPath(); g.ellipse(x, y, 300, 150, -0.06, 0, TAU * clamp((lt - td) / 0.4)); g.stroke(); g.restore(); });
      return { set: T, post: dofTo(look, 0.0003), fx: { vignette: 0.6 } };
    },
    // 20. Mia never told anybody what she saw (alone on her own porch step, the bar in her lap)
    year(lt, s) {
      night({ near: V(5, 0, 4) }); const M = V(5.0, 0.15, 3.9);
      P(mia, { pos: M, heading: Math.PI, sit: 1, seatH: 0.3, props: { B: "candy" }, armA: [0.8, 1, 1.4], armB: [0.9, 1, 1.2], expr: "neutral", look: [0, -0.5] });
      const k = ease(clamp(lt / s.dur)); aim(cam, V(5.0, lerp(0.95, 0.85, k), lerp(1.4, 1.9, k)), V(5.0, 0.75, 3.9), 46);
      return { set: T, post: dofTo(M.clone().add(V(0, 0.6, 0)), 0.0005), fx: { vignette: 0.5 } };
    },
    // 21. the next Halloween she came back, with every kid in town
    next(lt, s) {
      night(); const k = ease(clamp(lt / s.dur)), arrive = clamp(lt / (s.dur * 0.7));
      kids.forEach((c, i) => { const row = Math.floor(i / 5), col = i % 5, p = V(-15.95 + col * 0.95 + (row % 2) * 0.45, Y, 2.15 - row * 0.7); const w = walkTo(p.clone().add(V(0, 0, -2.4)), p, arrive, 0.5);
        P(c, { ...w, heading: arrive < 1 ? 0 : headTo(p, DOOR), props: { A: "pail" }, expr: ["happy", "grin", "laugh"][i % 3], t: tt + i }); });
      const FR = [V(-14.85, Y, 2.85), V(-13.2, Y, 2.8), V(-15.5, Y, 2.5), V(-12.6, Y, 2.45)];
      friends.forEach((c, i) => P(c, { ...walkTo(FR[i].clone().add(V(0, 0, -2.2)), FR[i], arrive, 0.5), props: { A: "pail" }, expr: "happy", t: tt + i * 1.3 }));
      const M = V(-14.05, Y, 3.2); P(mia, { ...walkTo(M.clone().add(V(0, 0, -2.0)), M, arrive, 0.5), props: { A: "pail" }, expr: "happy" });
      aim(cam, V(-14.05, lerp(1.75, 1.6, k), lerp(4.9, 4.6, k)), V(-14.05, 0.9, 1.6), 52);
      return { set: T, post: dofTo(V(-14, 1, 3.0), 0.0002), fx: { vignette: 0.4 } };
    },
    // 22. and the porch light was on again (and somebody is waiting at the door with a bowl)
    again(lt, s) {
      night(); const on = wordAt(s, "s20", /^on/i, 0.5) - 0.2, u = lt - on; setPorch(u < 0 ? 0 : u < 0.4 ? (Math.sin(u * 60) > 0 ? 1 : 0.2) : 1);
      gift.forEach((p) => (p.visible = true));
      const op = sm(on + 0.25, on + 0.7, lt); setDoor(op);
      if (op > 0.15) P(old, { pos: OLD_AT, heading: Math.PI, expr: "happy", props: { A: "bowl" }, armB: [2.4 + Math.sin(lt * 6) * 0.2, 0.4, 0.4] });
      kids.slice(0, 8).forEach((c, i) => { const p = V(-15.6 + (i % 4) * 1.0, Y, 3.2 - Math.floor(i / 4) * 0.7); P(c, { pos: p, heading: headTo(p, DOOR), props: { A: "pail" }, expr: u > 0.2 ? ["cheer", "amazed", "laugh", "cheer"][i % 4] : "happy", armA: u > 0.3 && i % 2 ? [2.6, 0.3, 0.4] : undefined, jump: u > 0.3 ? Math.abs(Math.sin(lt * 6 + i)) * 0.08 : 0, t: tt + i }); });
      P(mia, { pos: V(-14.05, Y, 3.55), heading: headTo(V(-14.05, Y, 3.55), DOOR), props: { A: "pail" }, expr: u > 0.2 ? "cheer" : "happy", armA: u > 0.3 ? [2.6, 0.3, 0.4] : undefined });
      const k = ease(clamp(lt / s.dur)); aim(cam, V(-14.1, lerp(3.0, 2.6, k), lerp(-1.4, -0.6, k)), V(-14.0, 1.5, 5.6), 50);
      return { set: T, post: dofTo(V(-14, 1.4, 5.8), 0.0003), fx: { vignette: 0.4 } };
    },
    // 23. would you have knocked?
    ask(lt, s) {
      night(); setPorch(1); gift.forEach((p) => (p.visible = true)); setDoor(1);
      P(old, { pos: OLD_AT, heading: Math.PI, expr: "happy", props: { A: "bowl" }, armB: [2.4 + Math.sin(lt * 6) * 0.2, 0.4, 0.4] });
      const M = V(-14.6, Y, 2.9); P(mia, { pos: M, heading: Math.PI + 0.15, props: { A: "pail" }, expr: "grin", armB: [1.4 + Math.sin(lt * 5) * 0.1, 1, 0.4], look: [0, 0.1] });
      const k = ease(clamp(lt / s.dur)); aim(cam, V(-14.35, 1.05, lerp(1.0, 1.35, k)), V(-14.32, 1.35, 4.5), 52);
      return { set: T, post: dofTo(M.clone().add(V(0, 0.9, 0)), 0.0006), fx: { vignette: 0.45 } };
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
    setPorch(0); setDoor(0); boards.visible = false; webs.forEach((w) => (w.visible = true)); bar.visible = false; bar.rotation.order = "XYZ"; gift.forEach((p) => (p.visible = false));
    const o = (SH[sh.id] || SH.hook)(lt, sh, t) || {};
    const set = T, camF = set.camera, cp = camF.position;
    queue.forEach(([c, a]) => { c.pose(camF, a); if (Math.hypot(c.root.position.x - cp.x, c.root.position.z - cp.z) < 0.35) c.root.visible = false; });
    const cut = clamp(1 - lt / 0.1), dr = draws.slice();
    return { set, exposure: o.exposure ?? 0.9, bloom: o.bloom, post: o.post || {}, fx: { grain: 0.02, vignette: 0.3, black: cut * 0.3, ...(o.fx || {}) },
      state: { capStyle: "story", capY: o.capY, draw: dr.length ? (g) => dr.forEach((f) => f(g)) : null } };
  };
  route.sets = { T, cta, mia, old };
  return route;
}
