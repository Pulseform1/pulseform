// OPERATION DRAWER. Miss Park has a drawer: whatever goes in never comes out. When Ben's phone goes in, he puts
// together a crew: Ivy (the brains), Max (cries on command), Lily (fits anywhere) and Theo (never been caught, because
// he's never done anything). At recess Miss Park goes for coffee: four minutes. Max cries in the hallway, Theo watches
// the door, Lily crawls under every desk, and Ivy cracks the lock (the code is Miss Park's birthday). Inside: thirty
// years of phones, toys and notes, and at the very bottom an old game tagged "Taken from Jenny Park, grade five".
// The door opens. Miss Park, holding her coffee: "Took you long enough." She'd waited thirty years for someone to
// crack it, because she never could. She gives everything back, plugs in the old game and they all play. Then she
// gives all five of them detention.
// Flat 2D cartoon people (src/sets/toon2d.js) in the 3D classroom (src/sets/school.js).
import * as THREE from "three";
import { createSchool } from "../../sets/school.js";
import { makeCable } from "../../sets/diner.js";
import { makeToon, PEOPLE, townsperson, bubble } from "../../sets/toon2d.js";
import { createCta } from "../../sets/cta.js";
import { V, clamp, lerp, ease, aim, hand, canvas, ctex } from "../../sets/kit.js";

const W = 1080, H = 1920, TAU = Math.PI * 2;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const headTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const std = (color, roughness = 0.6, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; return b; };

export async function makeShots(renderer, tl) {
  const S = await createSchool(renderer), cta = createCta();
  const line = (id) => tl.lines.find((l) => l.id === id);
  const wordAt = (sh, id, re, frac = 0.5) => { const l = line(id); const w = l && l.words.find((x) => re.test(x.w)); return w ? w.t - sh.t0 : sh.dur * frac; };
  const X1 = S.X1, Z0 = S.Z0;

  // ------------------------------------------------------------------ the people
  const all = [];
  const mk = (spec) => { const c = makeToon(spec); S.scene.add(c.root); c.root.visible = false; all.push(c); return c; };
  const kid = (o) => ({ h: 1.22, headR: 0.25, sw: 0.16, ww: 0.15, hw: 0.16, belly: 0, cheeks: true, sleeves: "short", ...o });
  const BEN = kid({ h: 1.28, skin: "#f1c39d", hair: "spiky", hairC: "#4a2e1e", shirt: "#e0443a", hoodie: true, pants: "#35507a", shoes: "#f4f0e8", sleeves: "long" });
  const IVY = kid({ h: 1.24, skin: "#c98e64", hair: "bob", hairC: "#1e1a24", shirt: "#9a5ae8", pants: "#3a3a58", shoes: "#e8e8f0", glasses: true, lashes: true });
  const MAX = kid({ h: 1.26, sw: 0.2, ww: 0.21, belly: 0.06, skin: "#f6c9a4", hair: "curly", hairC: "#c9783a", shirt: "#4ac86a", stripes: "#38a858", pants: "#4a4a58", shoes: "#3a8ee8", freckles: true });
  const LILY = kid({ h: 0.98, headR: 0.23, sw: 0.13, ww: 0.12, hw: 0.13, skin: "#e9b48e", hair: "puffs", hairC: "#2a1e1a", shirt: "#ff7ab0", pants: "#f2c23a", shoes: "#e83a4a", lashes: true });
  const THEO = kid({ h: 1.42, sw: 0.15, ww: 0.13, skin: "#8e5a3c", hair: "short", hairC: "#1a1a22", shirt: "#3a8ee8", pants: "#5a5a68", shoes: "#2a2224", hat: "cap", hatC: "#f28a3a", sleeves: "long" });
  const ben = mk(BEN), ivy = mk(IVY), max = mk(MAX), lily = mk(LILY), theo = mk(THEO), park = mk("teacher");
  const crew = [ben, ivy, max, lily, theo];
  const extras = Array.from({ length: 4 }, (_, k) => mk(kid({ ...townsperson(k * 5 + 61), h: 1.16 + (k % 3) * 0.08, belly: 0, mustache: null, hat: null, stripes: null, sleeves: "short" })));

  let cam = S.camera, tt = 0, queue = [], draws = [];
  const P = (c, o) => { c.root.visible = true; queue.push([c, { t: tt, ...o }]); return c; };
  const walkTo = (a, b, k, stride = 0.5) => { const p = a.clone().lerp(b, clamp(k)); return { pos: p, heading: headTo(a, b), walk: (a.distanceTo(b) * clamp(k)) / stride, amt: k > 0 && k < 1 ? 1 : 0 }; };
  const toScreen = (v) => { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };
  const dof = (focus, aperture = 0.0007, maxblur = 0.008) => ({ dof: { focus, aperture, maxblur } });
  const dofTo = (v, aperture = 0.0007) => dof(cam.position.distanceTo(v), aperture);
  const say = (c, text, a, o = {}) => draws.push((g) => { const h = c.headWorld().add(V(0, (o.up ?? 0.36) * (c.spec.h > 1.5 ? 1 : 0.8), 0)), [x, y] = toScreen(h); bubble(g, text, x + (o.dx ?? 0), y, { a, size: o.size ?? 62, tail: o.tail ?? 1 }); });
  const popIn = (lt, a, b = a + 1.6) => clamp((lt - a) / 0.15) * clamp((b - lt) / 0.2);

  // ------------------------------------------------------------------ 2D bits
  const comic = (g, text, x, y, px, fill = "#ffffff", rot = 0, s = 1) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.font = `400 ${px}px 'Luckiest Guy', Nunito, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.18; g.strokeStyle = "#1e1a2a"; g.strokeText(text, 0, 0); g.fillStyle = fill; g.fillText(text, 0, 0); g.restore(); };
  // a heist-movie name card: a slanted colour bar with the name and the job
  const nameCard = (name, job, col, k, o = {}) => draws.push((g) => {
    if (k <= 0) return; const e = ease(clamp(k / 0.35)), y = o.y ?? 1430, x = lerp(-700, W / 2, e);
    g.save(); g.translate(x, y); g.rotate(-0.07);
    g.fillStyle = col; g.strokeStyle = "#1e1a2a"; g.lineWidth = 10; g.beginPath(); g.moveTo(-470, -120); g.lineTo(500, -140); g.lineTo(470, 120); g.lineTo(-500, 140); g.closePath(); g.fill(); g.stroke();
    comic(g, name, 0, -30, 150, "#ffffff"); g.font = "900 54px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1e1a2a"; g.fillText(job, 0, 78);
    if (o.sub && o.subK > 0) { g.save(); g.translate(60, 205); g.rotate(0.05); g.globalAlpha = clamp(o.subK * 4); const s = 0.7 + ease(clamp(o.subK * 2)) * 0.3; g.scale(s, s); g.fillStyle = "#fff7d6"; rr(g, -330, -48, 660, 96, 16); g.fill(); g.lineWidth = 6; g.stroke(); g.fillStyle = "#c8323a"; g.font = "900 46px Nunito"; g.fillText(o.sub, 0, 4); g.restore(); }
    g.restore();
  });
  // the four-minute heist timer (top right)
  const timer = (secs, a = 1, big = false) => draws.push((g) => { if (a <= 0) return; const s = Math.max(0, Math.ceil(secs)), txt = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    g.save(); g.globalAlpha = a; if (big) { g.fillStyle = "rgba(20,10,16,.82)"; rr(g, W / 2 - 300, 270, 600, 230, 30); g.fill(); g.font = "900 200px 'Courier New', monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ff4a3a"; g.shadowColor = "#ff2a1a"; g.shadowBlur = 30; g.fillText(txt, W / 2, 392); }
    else { g.fillStyle = "rgba(20,10,16,.78)"; rr(g, W - 330, 170, 280, 110, 22); g.fill(); g.font = "900 84px 'Courier New', monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = s < 30 ? "#ff4a3a" : "#ffe27a"; g.shadowColor = "#ff2a1a"; g.shadowBlur = 16; g.fillText(txt, W - 190, 228); }
    g.restore(); });
  // the lock's code, huge (four wheels spinning, then landing)
  const codeHud = (digits, locked, a) => draws.push((g) => { if (a <= 0) return; g.save(); g.globalAlpha = a; const y = 330;
    for (let i = 0; i < 4; i++) { const x = W / 2 + (i - 1.5) * 190; g.fillStyle = "#2a2a34"; rr(g, x - 80, y - 110, 160, 220, 22); g.fill(); g.lineWidth = 8; g.strokeStyle = locked[i] ? "#3dff7a" : "#8a8aa0"; g.stroke();
      g.font = "900 150px 'Courier New', monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = locked[i] ? "#3dff7a" : "#ffffff"; g.fillText(String(digits[i]), x, y + 6); }
    g.restore(); });
  const sweat = (c, n = 3) => draws.push((g) => { const [x, y] = toScreen(c.headWorld()); g.save(); for (let i = 0; i < n; i++) { const u = (tt * 1.1 + i * 0.33) % 1, dx = (i - 1) * 70 + 40; g.globalAlpha = 1 - u; g.fillStyle = "#9ad8ff"; g.strokeStyle = "#1e1a2a"; g.lineWidth = 4; g.beginPath(); g.moveTo(x + dx, y - 70 + u * 80); g.quadraticCurveTo(x + dx + 16, y - 40 + u * 80, x + dx, y - 30 + u * 80); g.quadraticCurveTo(x + dx - 16, y - 40 + u * 80, x + dx, y - 70 + u * 80); g.fill(); g.stroke(); } g.restore(); });

  // ------------------------------------------------------------------ THE DRAWER (in Miss Park's desk, on her side, facing the board)
  const TD = S.tdesk.position, wood = std(0x9a6a44, 0.55), dark = std(0x5a3a22, 0.7);
  const drawer = new THREE.Group(); drawer.position.set(TD.x + 0.35, 0.6, TD.z); S.scene.add(drawer);
  const DW = 0.64, DD = 0.62, DH = 0.17;
  drawer.add(box(DW + 0.06, 0.2, 0.03, wood, 0, 0, -DD / 2 - 0.02));                                   // the front
  drawer.add(box(DW, 0.012, DD, dark, 0, -DH / 2, 0)); drawer.add(box(0.012, DH, DD, dark, -DW / 2, 0, 0)); drawer.add(box(0.012, DH, DD, dark, DW / 2, 0, 0)); drawer.add(box(DW, DH, 0.012, dark, 0, 0, DD / 2));
  drawer.add(box(0.16, 0.025, 0.025, std(0xc8a050, 0.3, { metalness: 0.8 }), 0, 0.045, -DD / 2 - 0.045));   // the handle
  // the combination lock: four wheels on a brass plate
  const lockC = canvas(512, 160), lg = lockC.getContext("2d"), lockT = ctex(lockC);
  const drawLock = (digits, open) => { lg.fillStyle = "#c8a050"; lg.fillRect(0, 0, 512, 160); lg.strokeStyle = "#7a5a20"; lg.lineWidth = 10; lg.strokeRect(5, 5, 502, 150);
    for (let i = 0; i < 4; i++) { const x = 40 + i * 112; lg.fillStyle = "#24242c"; lg.fillRect(x, 22, 96, 116); lg.fillStyle = open ? "#3dff7a" : "#ffffff"; lg.font = "900 96px 'Courier New', monospace"; lg.textAlign = "center"; lg.textBaseline = "middle"; lg.fillText(String(digits[i]), x + 48, 84); }
    lockT.needsUpdate = true; };
  let lockKey = "";
  const setLock = (digits, open = false) => { const k = digits.join("") + open; if (k !== lockKey) { lockKey = k; drawLock(digits, open); } };
  const lockM = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.0625), new THREE.MeshStandardMaterial({ map: lockT, roughness: 0.35, metalness: 0.4 })); lockM.position.set(0, -0.045, -DD / 2 - 0.037); lockM.rotation.y = Math.PI; drawer.add(lockM);
  setLock([7, 3, 9, 1]);
  // what's in it: thirty years of stuff (a painted pile, plus the yo-yo, the note and the old game on top)
  const pileC = canvas(1024, 1024), pg = pileC.getContext("2d");
  { const r = mulberry(11); pg.fillStyle = "#3a2a1e"; pg.fillRect(0, 0, 1024, 1024);
    const cols = ["#e84a5a", "#3a8ee8", "#f2c23a", "#4ac86a", "#9a5ae8", "#f28a3a", "#ff7ab0", "#3ac6c6", "#e8e8f0", "#2a2a34"];
    for (let i = 0; i < 230; i++) { const x = r() * 1024, y = r() * 1024, k = Math.floor(r() * 7), c = cols[Math.floor(r() * cols.length)]; pg.save(); pg.translate(x, y); pg.rotate(r() * TAU); pg.lineWidth = 5; pg.strokeStyle = "#1e1a2a";
      if (k === 0) { pg.fillStyle = "#2a2a34"; rr(pg, -40, -75, 80, 150, 14); pg.fill(); pg.stroke(); pg.fillStyle = ["#6ab0ff", "#9ae8ff", "#2a3a5a"][i % 3]; rr(pg, -32, -60, 64, 110, 6); pg.fill(); }     // a phone
      else if (k === 1) { pg.fillStyle = "#fffbe8"; pg.fillRect(-60, -45, 120, 90); pg.strokeRect(-60, -45, 120, 90); pg.strokeStyle = "#7a8ab8"; pg.lineWidth = 3; for (let l = -25; l < 40; l += 16) { pg.beginPath(); pg.moveTo(-48, l); pg.lineTo(40 - r() * 30, l); pg.stroke(); } }   // a note
      else if (k === 2) { pg.fillStyle = c; pg.beginPath(); pg.arc(0, 0, 34, 0, TAU); pg.fill(); pg.stroke(); pg.strokeStyle = "rgba(255,255,255,.6)"; pg.beginPath(); pg.arc(-8, -8, 14, 3.5, 5); pg.stroke(); }    // a ball
      else if (k === 3) { pg.fillStyle = c; rr(pg, -60, -22, 120, 44, 12); pg.fill(); pg.stroke(); pg.fillStyle = "#1e1a2a"; for (const wx of [-36, 36]) { pg.beginPath(); pg.arc(wx, 24, 14, 0, TAU); pg.fill(); } }   // a toy car
      else if (k === 4) { pg.fillStyle = c; pg.fillRect(-12, -70, 24, 140); pg.strokeRect(-12, -70, 24, 140); pg.fillStyle = "#ffd0a8"; pg.beginPath(); pg.moveTo(-12, 70); pg.lineTo(12, 70); pg.lineTo(0, 96); pg.closePath(); pg.fill(); }   // a pencil
      else if (k === 5) { pg.fillStyle = c; pg.beginPath(); pg.arc(0, 0, 30, 0, TAU); pg.fill(); pg.stroke(); pg.fillStyle = "#fff"; pg.beginPath(); pg.arc(0, 0, 8, 0, TAU); pg.fill(); }   // a yo-yo
      else { pg.fillStyle = c; rr(pg, -50, -32, 100, 64, 8); pg.fill(); pg.stroke(); pg.fillStyle = "#fff"; pg.font = "900 26px Nunito"; pg.textAlign = "center"; pg.fillText(["GUM", "CARDS", "SLIME", "STAR"][i % 4], 0, 10); }
      pg.restore(); } }
  const pileT = ctex(pileC);
  const pile = new THREE.Mesh(new THREE.PlaneGeometry(DW - 0.02, DD - 0.02), new THREE.MeshStandardMaterial({ map: pileT, roughness: 0.7 })); pile.rotation.x = -Math.PI / 2; pile.position.y = -DH / 2 + 0.04; drawer.add(pile);
  // the yo-yo (with a "1994" tag), the note, the old game with its tag
  const yoyo = new THREE.Group(); yoyo.position.set(-0.16, -DH / 2 + 0.06, -0.12); drawer.add(yoyo);
  { const m = std(0x3a8ee8, 0.3); for (const y of [-0.012, 0.012]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.018, 24), m); d.position.y = y; d.castShadow = true; yoyo.add(d); } const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 10), std(0xf4f0e8)); yoyo.add(ax); }
  const tagTex = (lines, w = 512, h = 256, bg = "#fff4d0") => { const c = canvas(w, h), g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a6a3a"; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = "#2a1e1a"; g.textAlign = "center"; g.textBaseline = "middle";
    lines.forEach(([t, y, px, col]) => { g.font = `${px > 60 ? 900 : 700} ${px}px 'Permanent Marker', 'Comic Sans MS', cursive`; g.fillStyle = col || "#2a1e1a"; g.fillText(t, w / 2, y); }); return ctex(c); };
  const yTag = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.04), new THREE.MeshStandardMaterial({ map: tagTex([["TAKEN", 70, 54], ["1994", 170, 100, "#c8323a"]]), roughness: 0.8 })); yTag.rotation.x = -Math.PI / 2; yTag.rotation.z = 0.3 + Math.PI; yTag.position.set(-0.08, -DH / 2 + 0.045, -0.08); drawer.add(yTag);
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.1), new THREE.MeshStandardMaterial({ map: tagTex([["Mr. Davis", 85, 74], ["is BALD", 175, 84, "#3a6ec8"]], 512, 340, "#fffbe8"), roughness: 0.85 })); note.rotation.x = -Math.PI / 2; note.rotation.z = -0.25 + Math.PI; note.position.set(0.12, -DH / 2 + 0.046, -0.1); drawer.add(note);
  // the old game: a chunky grey handheld with a green screen, a d-pad and two buttons
  const gameC = canvas(256, 256), gg = gameC.getContext("2d"), gameT = ctex(gameC);
  const drawGameScreen = (on, t = 0) => { gg.fillStyle = on ? "#9abc3a" : "#5a6a3a"; gg.fillRect(0, 0, 256, 256); if (on) { gg.fillStyle = "#2a4a1a"; for (let i = 0; i < 6; i++) gg.fillRect(((i * 50 - t * 80) % 300 + 300) % 300 - 20, 200 - (i % 3) * 30, 30, 12); gg.fillRect(60, 170 - Math.abs(Math.sin(t * 5)) * 70, 24, 24); } gameT.needsUpdate = true; };
  drawGameScreen(false);
  const game = new THREE.Group(); drawer.add(game); game.position.set(0.06, -DH / 2 + 0.06, 0.12); game.rotation.x = -Math.PI / 2;
  { game.add(box(0.13, 0.2, 0.03, std(0xb8b8c0, 0.5))); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.07), new THREE.MeshStandardMaterial({ map: gameT, roughness: 0.3, emissive: 0xffffff, emissiveMap: gameT, emissiveIntensity: 0.15 })); sc.position.set(0, 0.045, 0.016); game.add(sc);
    const dp = std(0x2a2a34, 0.4); game.add(box(0.04, 0.012, 0.008, dp, -0.035, -0.04, 0.017)); game.add(box(0.012, 0.04, 0.008, dp, -0.035, -0.04, 0.017));
    for (const [x, y] of [[0.03, -0.035], [0.05, -0.05]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.01, 14), std(0xb8325a, 0.4)); b.rotation.x = Math.PI / 2; b.position.set(x, y, 0.017); game.add(b); } }
  const gTag = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.08), new THREE.MeshStandardMaterial({ map: tagTex([["TAKEN FROM:", 60, 46], ["JENNY PARK", 140, 78, "#c8323a"], ["GRADE 5", 215, 56]], 512, 300), roughness: 0.85, side: THREE.DoubleSide }));
  gTag.position.set(0.1, -0.07, 0.02); gTag.rotation.z = -0.4; game.add(gTag);
  const glow = new THREE.PointLight(0xffc86a, 0, 1.6, 1.5); glow.position.set(0, 0.12, 0); drawer.add(glow);
  const setDrawer = (k) => { drawer.position.z = TD.z - 0.47 * k; };
  // the phone (falling in)
  const phone = box(0.07, 0.012, 0.14, std(0x2a2a34, 0.3)); S.scene.add(phone); phone.visible = false;
  // the game, held (a copy that's not in the drawer)
  const heldGame = game.clone(); S.scene.add(heldGame); heldGame.visible = false;

  // ------------------------------------------------------------------ the hallway outside the door (lockers)
  const hall = new THREE.Group(); S.scene.add(hall);
  { hall.add(box(6, 0.02, 10, std(0xd8d0c0, 0.4), X1 + 3, -0.005, -2.5));
    const lc = canvas(1024, 512), lgg = lc.getContext("2d"); for (let i = 0; i < 8; i++) { const x = i * 128; lgg.fillStyle = ["#3a7ac8", "#3a6ab8"][i % 2]; lgg.fillRect(x, 0, 128, 512); lgg.strokeStyle = "#1e2a4a"; lgg.lineWidth = 6; lgg.strokeRect(x + 3, 3, 122, 506); lgg.fillStyle = "#1e2a4a"; for (let k = 0; k < 4; k++) lgg.fillRect(x + 34, 40 + k * 14, 60, 6); lgg.fillStyle = "#c8c8d0"; lgg.fillRect(x + 100, 230, 10, 50); }
    const lt = ctex(lc); lt.wrapS = THREE.RepeatWrapping; lt.repeat.set(2, 1);
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.1), new THREE.MeshStandardMaterial({ map: lt, roughness: 0.5 })); lw.position.set(X1 + 2.6, 1.05, -2.5); lw.rotation.y = -Math.PI / 2; hall.add(lw);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.3), std(0xf2ead8, 0.8)); top.position.set(X1 + 2.6, 2.75, -2.5); top.rotation.y = -Math.PI / 2; hall.add(top);
    const hl = new THREE.PointLight(0xfff4e0, 6, 8, 1.4); hl.position.set(X1 + 1.4, 2.8, -2.6); hall.add(hl); }
  // the cable from the old game to the board (it lights up as a screen)
  const cable = makeCable([V(-0.6, 0.79, -3.0), V(-0.9, 0.5, -3.5), V(-1.2, 0.02, -4.2), V(-1.6, 0.02, -4.9), V(-1.6, 0.9, -4.94)], 0x1a1a1e, 0.012); S.scene.add(cable.mesh); cable.set(0);
  const scrC = canvas(1024, 360), sgc = scrC.getContext("2d"), scrT = ctex(scrC);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 1.5), new THREE.MeshBasicMaterial({ map: scrT, toneMapped: false })); screen.position.set(-0.2, 1.75, Z0 + 0.05); S.scene.add(screen); screen.visible = false;
  // the game on the board: a little hopper over scrolling blocks, coins, a score (an original, simple runner)
  const drawScreen = (t) => { const g = sgc; g.fillStyle = "#9abc3a"; g.fillRect(0, 0, 1024, 360); g.fillStyle = "#7a9a2a"; for (let i = 0; i < 40; i++) g.fillRect(((i * 97 - t * 60) % 1100 + 1100) % 1100 - 40, 40 + (i * 53) % 120, 30, 8);
    g.fillStyle = "#2a4a1a"; g.fillRect(0, 300, 1024, 60); for (let i = 0; i < 6; i++) { const x = ((i * 230 - t * 260) % 1380 + 1380) % 1380 - 100; g.fillRect(x, 300 - 40 - (i % 2) * 30, 50, 40 + (i % 2) * 30); }
    const jy = Math.abs(Math.sin(t * 3.2)) * 120; g.fillRect(220, 240 - jy, 44, 60); g.fillStyle = "#9abc3a"; g.fillRect(246, 252 - jy, 8, 8);
    g.fillStyle = "#2a4a1a"; for (let i = 0; i < 5; i++) { const x = ((i * 210 - t * 200 + 80) % 1050 + 1050) % 1050; g.beginPath(); g.arc(x, 120 + (i % 2) * 40, 12, 0, TAU); g.fill(); }
    g.font = "900 48px 'Courier New', monospace"; g.fillText(`SCORE ${String(Math.floor(t * 137) % 100000).padStart(5, "0")}`, 30, 52); g.fillText("2P", 900, 52); scrT.needsUpdate = true; };

  // ------------------------------------------------------------------ the board, the clock
  let boardKey = "";
  const board = (key) => { if (key === boardKey) return; boardKey = key;
    const B = {
      quiz: [{ t: "Spelling", x: 120, y: 70, px: 120 }, { t: "1. mystery   2. drawer   3. coffee", x: 140, y: 260 }, { t: "4. birthday   5. thirty", x: 140, y: 380 }, { t: "Mon.", x: 1760, y: 70, px: 90 }],
      op: [{ t: "OPERATION", x: 640, y: 120, px: 170, c: "#ffe27a" }, { t: "DRAWER", x: 720, y: 360, px: 200, c: "#ffffff" }],
      plan: [{ t: "THE PLAN", x: 1040, y: 30, px: 110, c: "#ffe27a" }, { t: "recess = coffee = 4 min", x: 1040, y: 160, px: 56, c: "#ff9a8a" }, { t: "1. Max: cry", x: 1060, y: 250, px: 70 }, { t: "2. Theo: door", x: 1060, y: 340, px: 70 }, { t: "3. Lily: crawl", x: 1060, y: 430, px: 70 }, { t: "4. Ivy: lock", x: 1060, y: 520, px: 70 }, { t: "5. GO!", x: 1060, y: 610, px: 80, c: "#ffe27a" }],
      det: [{ t: "DETENTION", x: 560, y: 110, px: 190, c: "#ffffff" }, { t: "Ben Ivy Max Lily Theo", x: 560, y: 420, px: 84, c: "#ffe27a" }],
    }; S.drawBoard(B[key] || B.quiz); };
  const room = (o = {}) => { cam = S.camera; S.setDust(tt * 0.3); S.setClock(o.h ?? 10, o.m ?? 15, o.s ?? 0); board(o.board || "quiz"); };
  const desk = (i) => S.desks[i];
  // the crew's hiding spots behind Miss Park's desk (between it and the board)
  const BEHIND = { ivy: V(TD.x + 0.25, 0, TD.z - 0.75), ben: V(TD.x + 0.75, 0, TD.z - 0.9), max: V(TD.x - 0.35, 0, TD.z - 0.95), lily: V(TD.x + 0.55, 0, TD.z - 0.62), theo: V(TD.x - 0.7, 0, TD.z - 1.15) };
  const DOOR_IN = V(X1 - 0.45, 0, -3.35);
  // the heist clock: 4:00 at "Go", down to 0:09 when the door opens
  let heist = null;
  const heistLeft = (t) => { if (!heist) { const a = tl.shots.find((s) => s.id === "go"), b = tl.shots.find((s) => s.id === "door"); heist = a && b ? [a.t0 + a.dur * 0.6, b.t0] : [0, 1]; } return lerp(240, 9, clamp((t - heist[0]) / (heist[1] - heist[0]))); };

  // ------------------------------------------------------------------ the shots
  const SH = {
    // 1. Miss Park has a drawer; whatever goes in never comes out (stuff drops in; it slams; the lock spins)
    hook(lt, s) {
      room(); const tn = wordAt(s, "h1", /^never/i, 0.7) - 0.15, shut = sm(tn - 0.1, tn + 0.08, lt);
      setDrawer(1 - shut); glow.intensity = 1.2 * (1 - shut);
      phone.visible = lt < tn + 0.1; const f = clamp((lt - 0.6) / 0.6); phone.position.set(TD.x + 0.4, lerp(1.3, 0.62, f * f), TD.z - 0.47 - 0.05 + shut * 0.47); phone.rotation.set(f * 2.5, 0.4, f * 1.2);
      if (lt > tn + 0.15) setLock([(Math.floor(lt * 17) % 10), (Math.floor(lt * 13) % 10), (Math.floor(lt * 11) % 10), (Math.floor(lt * 19) % 10)]);
      const k = ease(clamp(lt / s.dur));
      aim(cam, V(lerp(TD.x + 0.75, TD.x + 0.55, k), lerp(1.25, 1.0, k), lerp(TD.z - 1.3, TD.z - 1.1, k)), V(TD.x + 0.35, lerp(0.62, 0.58, k), TD.z - 0.4), 40);
      if (lt > tn && lt < tn + 0.2) cam.position.y += Math.sin(lt * 90) * 0.01;
      return { post: dofTo(V(TD.x + 0.35, 0.6, TD.z - 0.4), 0.0006), fx: { vignette: 0.55 } };
    },
    // 2. today five kids are going to break into it (the crew, low angle, walking toward us)
    hook2(lt, s) {
      room({ board: "op" }); const k = ease(clamp(lt / s.dur)), w = lt * 1.2;
      const F = [[ben, 0, -3.3], [ivy, -0.42, -2.75], [max, 0.45, -2.7], [lily, -0.7, -2.25], [theo, 0.75, -2.1]];
      F.forEach(([c, x, z], i) => P(c, { pos: V(x, 0, z + 0.35 - k * 0.35), heading: Math.PI, walk: w + i * 0.3, amt: 0.6, expr: c === theo ? "neutral" : c === max ? "grin" : "determined", look: [0, 0.15], t: tt + i }));
      aim(cam, V(0, lerp(0.5, 0.55, k), -4.75), V(0, lerp(1.25, 1.15, k), -2.4), 64);
      draws.push((g) => { const a = clamp((lt - 0.4) / 0.3); if (a <= 0) return; g.save(); g.globalAlpha = a; comic(g, "OPERATION", W / 2, 260, 120, "#ffe27a", -0.05); comic(g, "DRAWER", W / 2, 400, 170, "#ffffff", -0.05); g.restore(); });
      return { post: dofTo(V(0, 1, -3.0), 0.0004), fx: { vignette: 0.45 } };
    },
    // 3. on Monday, Ben's phone went in the drawer (in class, texting; Miss Park takes it; it goes in)
    phone(lt, s) {
      room({ m: 20 }); const td = wordAt(s, "s1", /^drawer/i, 0.7) - 0.35, take = sm(td - 1.0, td - 0.6, lt);
      if (lt < td) {
        const d = desk(4), B = d.seat, PK = V(d.seat.x - 0.6, 0, d.seat.z - 0.45);
        P(ben, { pos: B, heading: Math.PI, sit: 1, seatH: 0.46, expr: take > 0.5 ? "shocked" : "grin", props: take < 0.5 ? { A: "phone" } : {}, armA: [0.9, 1, 1.4], armB: [0.8, 1, 1.4], look: take > 0.5 ? [0.6, 0.5] : [0, -0.6] });
        P(park, { ...walkTo(V(d.seat.x - 1.3, 0, d.seat.z - 1.5), PK, clamp(lt / (td - 1.0))), heading: headTo(PK, B), expr: "suspicious", props: take > 0.5 ? { A: "phone" } : {}, armA: [lerp(0.6, 1.3, take), 1, 0.3] });
        [0, 2, 5, 6].forEach((j, i) => { const dd = desk(j); P(extras[i], { pos: dd.seat, heading: Math.PI, sit: 1, seatH: 0.46, t: tt + i, expr: ["neutral", "bored", "surprised", "neutral"][i], armA: [0.7, 1, 1.6], armB: [0.7, 1, 1.5], look: [0.4, 0] }); });
        aim(cam, V(1.25, 1.35, -1.6), V(0.15, 0.95, 1.1), 48);
        return { post: dofTo(B.clone().add(V(0, 0.9, 0)), 0.0004) };
      }
      const u = lt - td; setDrawer(1); glow.intensity = 0.8; phone.visible = true; const f = clamp(u / 0.35); phone.position.set(TD.x + 0.4, lerp(1.15, 0.6, f * f), TD.z - 0.47); phone.rotation.set(f * 2, 0.4, 0);
      P(park, { pos: V(TD.x + 0.4, 0, TD.z - 1.1), heading: 0, expr: "smug", armA: [1.1, 1, 0.2], look: [0, -0.6] });
      aim(cam, V(TD.x + 0.95, 1.2, TD.z - 0.25), V(TD.x + 0.35, 0.62, TD.z - 0.5), 44);
      return { post: dofTo(V(TD.x + 0.35, 0.62, TD.z - 0.5), 0.0006) };
    },
    // 4. Click. (the drawer shuts, the wheels spin)
    lock(lt, s) {
      room(); setDrawer(1 - sm(0, 0.12, lt)); setLock([(Math.floor(lt * 23) % 10), (Math.floor(lt * 29 + 3) % 10), (Math.floor(lt * 19 + 5) % 10), (Math.floor(lt * 31 + 1) % 10)]);
      aim(cam, V(TD.x + 0.4, 0.68, TD.z - 0.85), V(TD.x + 0.35, 0.555, TD.z - 0.35), 30);
      draws.push((g) => comic(g, "CLICK.", W / 2 + 120, 560, 150, "#ffffff", -0.1, 0.8 + ease(clamp(lt / 0.15)) * 0.3));
      if (lt < 0.15) cam.position.x += Math.sin(lt * 120) * 0.004;
      return { post: dofTo(V(TD.x + 0.35, 0.555, TD.z - 0.37), 0.0006), fx: { vignette: 0.55 } };
    },
    // 5. so Ben put together a crew (at the board: OPERATION DRAWER)
    crew(lt, s) {
      room({ board: "op" }); const B = V(0.95, 0, -4.1), k = ease(clamp(lt / s.dur)), turn = sm(s.dur * 0.35, s.dur * 0.6, lt);
      P(ben, { pos: B, heading: lerp(Math.PI, 0.3, turn), expr: turn > 0.5 ? "grin" : "determined", armA: turn < 0.5 ? [2.2, 0.9, 0.3] : [0.5, 1, 1.2], look: [-0.3, 0.1] });
      aim(cam, V(lerp(0.55, 0.65, k), 1.45, lerp(-0.6, -1.0, k)), V(0.55, 1.4, -4.6), 54);
      return { post: dofTo(B.clone().add(V(0, 1, 0)), 0.0004) };
    },
    // 6-9. the crew, one name card each
    ivy(lt, s) {
      room(); const I = V(-1.2, 0, -0.95), push = Math.max(0, Math.sin(clamp((lt - 0.4) / 0.5) * Math.PI));
      P(ivy, { pos: I, heading: 0.2, expr: "smug", props: { B: "note" }, armA: [lerp(0.6, 2.6, push), 1, lerp(0.6, 2.4, push)], armB: [1.0, 1, 1.2], look: [0.2, 0.1] });
      nameCard("IVY", "THE BRAINS", "#9a5ae8", lt - 0.2);
      const k = ease(clamp(lt / s.dur)); aim(cam, V(lerp(-1.0, -1.1, k), 1.15, lerp(0.7, 0.45, k)), V(-1.2, 1.1, -0.95), 46);
      return { post: dofTo(I.clone().add(V(0, 1, 0)), 0.0007) };
    },
    max(lt, s) {
      room(); const M = V(1.2, 0, -0.95), tc = wordAt(s, "s5", /^cry/i, 0.75) - 0.1, crying = lt > tc && lt < tc + 1.1;
      P(max, { pos: M, heading: -0.1, expr: crying ? "cry" : "grin", tear: crying ? 1 : 0, armA: crying ? [1.6, 1, 2.3] : [0.5, 1, 1.2], armB: crying ? [1.5, 1, 2.3] : [2.4, 0.4, 0.4], look: [0, 0.1], jump: crying ? Math.abs(Math.sin(lt * 14)) * 0.03 : 0 });
      nameCard("MAX", "THE DISTRACTION", "#4ac86a", lt - 0.2);
      if (crying) draws.push((g) => { const [x, y] = toScreen(max.headWorld()); g.save(); g.fillStyle = "#8ad0ff"; g.strokeStyle = "#1e1a2a"; g.lineWidth = 5; for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) { const u = (tt * 2.2 + i * 0.2) % 1; g.beginPath(); g.arc(x + sd * (70 + u * 160), y - 10 + u * u * 300 - u * 120, 13, 0, TAU); g.fill(); g.stroke(); } g.restore(); });
      const k = ease(clamp(lt / s.dur)); aim(cam, V(lerp(1.4, 1.5, k), 1.12, lerp(0.75, 0.5, k)), V(1.2, 1.1, -0.95), 46);
      return { post: dofTo(M.clone().add(V(0, 1, 0)), 0.0007) };
    },
    lily(lt, s) {
      room(); const L = V(2.4, 0, -1.6 + 0.05), up = sm(0.35, 0.65, lt);
      P(lily, { pos: L.clone().add(V(lerp(0, 0.55, up), 0, lerp(0, 0.45, up))), heading: 0.3, crouch: 1 - up, expr: up > 0.5 ? "happy" : "surprised", armA: up > 0.5 ? [2.6, 0.3, 0.4] : [1, 1, 1], jump: up > 0.3 && up < 1 ? Math.sin(up * Math.PI) * 0.25 : 0, look: [0, 0.1] });
      nameCard("LILY", "FITS ANYWHERE", "#ff7ab0", lt - 0.5);
      aim(cam, V(2.75, 0.85, 0.75), V(2.65, 0.65, -1.3), 48);
      return { post: dofTo(L.clone().add(V(0.5, 0.6, 0.4)), 0.0006) };
    },
    theo(lt, s) {
      room(); const Tp = V(-1.2, 0, -0.9), tn = wordAt(s, "s7", /^mostly/i, 0.55);
      P(theo, { pos: Tp, heading: 0, expr: "neutral", look: [0, 0], armA: [0.2, 1, 0.3], armB: [0.2, 1, 0.3], nod: lt > tn + 1.2 ? Math.sin(lt * 1.2) * 0.02 : 0 });
      nameCard("THEO", "NEVER BEEN CAUGHT", "#3a8ee8", lt - 0.2, { sub: "(NEVER DONE ANYTHING)", subK: (lt - tn - 0.6) });
      aim(cam, V(-1.15, 1.25, 1.1), V(-1.2, 1.25, -0.9), 46);
      return { post: dofTo(Tp.clone().add(V(0, 1.2, 0)), 0.0005) };
    },
    // 10. the plan: every day at recess Miss Park goes to get coffee
    plan(lt, s) {
      room({ board: "plan" }); const B = V(1.75, 0, -4.2), tcf = wordAt(s, "s8", /^coffee/i, 0.8);
      P(ben, { pos: B, heading: Math.PI - 0.3, expr: "determined", armA: [2.0 + Math.sin(lt * 3) * 0.1, 0.9, 0.2], look: [-0.4, 0.2] });
      [[lily, 0.55, -2.9], [max, 1.1, -2.55]].forEach(([c, x, z], i) => P(c, { pos: V(x, 0, z), heading: Math.PI + 0.3, expr: ["happy", "grin"][i], look: [0.3, 0.3], t: tt + i }));
      if (lt > tcf - 0.2) draws.push((g) => { const a = clamp((lt - tcf + 0.2) / 0.2); g.save(); g.globalAlpha = a; g.translate(860, 420); g.rotate(0.1); g.fillStyle = "#ffffff"; g.strokeStyle = "#1e1a2a"; g.lineWidth = 8; rr(g, -70, -80, 140, 160, 20); g.fill(); g.stroke(); g.beginPath(); g.arc(80, 0, 40, -1.2, 1.2); g.stroke(); g.fillStyle = "#7a4a2a"; g.fillRect(-60, -70, 120, 30); g.strokeStyle = "rgba(255,255,255,.8)"; for (const x of [-25, 15]) { g.beginPath(); g.moveTo(x, -100); g.quadraticCurveTo(x + 20, -130, x, -160); g.stroke(); } g.restore(); });
      const k = ease(clamp(lt / s.dur)); aim(cam, V(lerp(1.05, 0.95, k), 1.5, lerp(-1.6, -1.9, k)), V(0.85, 1.55, -4.9), 52);
      return { post: dofTo(V(1.4, 1.6, -4.5), 0.0003) };
    },
    // 11. that gives them four minutes
    four(lt, s) {
      room({ m: 59, h: 9 }); S.setClock(9, 59, Math.min(59, 50 + lt * 4));
      aim(cam, V(lerp(3.0, 3.1, clamp(lt / s.dur)), 2.4, -3.4), V(3.2, 2.55, Z0), 34);
      timer(240, clamp((lt - 0.4) / 0.2), true);
      return { post: dofTo(V(3.2, 2.55, Z0), 0.0006) };
    },
    // 12. recess. Miss Park leaves. Go. (she walks out with her mug; the five of them jump up)
    go(lt, s) {
      room({ h: 10, m: 0 }); const tg = wordAt(s, "s10", /^go/i, 0.8) - 0.05, out = clamp(lt / Math.max(0.5, tg - 0.3));
      if (out < 1) P(park, { ...walkTo(V(2.2, 0, -2.6), V(X1 + 0.6, 0, -3.35), out, 0.55), expr: "happy", props: { A: "coffee" }, armA: [1.1, 1, 1.4] });
      S.door.rotation.y = out < 1 ? 1.3 * Math.min(1, out * 3) : lerp(1.3, 0, clamp((lt - tg + 0.5) / 0.3));
      const up = lt > tg; const spots = [4, 0, 2, 6, 8];
      crew.forEach((c, i) => { const d = desk(spots[i]); P(c, { pos: d.seat.clone().add(up ? V(0, 0, 0.15) : V(0, 0, 0)), heading: Math.PI, sit: up ? 0 : 1, seatH: 0.46, jump: up ? Math.max(0, Math.sin(clamp((lt - tg) / 0.4) * Math.PI)) * 0.22 : 0, expr: up ? "determined" : "neutral", armA: up ? [2.6, 0.4, 0.3] : [0.7, 1, 1.6], look: up ? [0, 0.2] : [0.5, 0], t: tt + i }); });
      if (up) draws.push((g) => comic(g, "GO!", W / 2, 520, 220, "#3dff7a", -0.08, 0.7 + ease(clamp((lt - tg) / 0.2)) * 0.4));
      if (up) timer(heistLeft(tt), 1);
      aim(cam, V(-3.6, 2.0, 4.4), V(1.4, 0.9, -2.0), 58);
      return { post: dofTo(V(0, 1, 0.6), 0.0002) };
    },
    // 13. Max starts crying in the hallway (Miss Park, coffee in hand, can't get away)
    maxcry(lt, s) {
      room({ h: 10, m: 1 }); S.door.rotation.y = 1.2; const M = V(X1 + 1.35, 0, -2.25), PK = V(X1 + 1.65, 0, -1.5);
      P(max, { pos: M, heading: headTo(M, PK) + 0.4, expr: "cry", tear: 1, armA: [1.6, 1, 2.3], armB: [1.5, 1, 2.3], jump: Math.abs(Math.sin(lt * 12)) * 0.03 });
      P(park, { pos: PK, heading: headTo(PK, M), crouch: 0.35, expr: "worried", props: { A: "coffee" }, armA: [1.1, 1, 1.4], armB: [1.3, 0.8, 0.3], look: [0, -0.3] });
      draws.push((g) => { const [x, y] = toScreen(max.headWorld()); g.save(); g.fillStyle = "#8ad0ff"; g.strokeStyle = "#1e1a2a"; g.lineWidth = 5; for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) { const u = (tt * 2.2 + i * 0.2) % 1; g.beginPath(); g.arc(x + sd * (60 + u * 150), y - 10 + u * u * 280 - u * 110, 12, 0, TAU); g.fill(); g.stroke(); } comic(g, "WAAAH!", x - 60, y - 230, 90, "#ffffff", -0.1, 0.9 + Math.sin(tt * 20) * 0.05); g.restore(); });
      timer(heistLeft(tt), 1);
      aim(cam, V(X1 + 0.12, 1.2, -1.9), V(X1 + 1.5, 1.05, -1.85), 50);
      return { post: dofTo(M.clone().add(V(0, 0.9, 0)), 0.0005) };
    },
    // 14. Theo watches the door (ear to it, sweating)
    theodoor(lt, s) {
      room({ h: 10, m: 1 }); const Tp = V(X1 - 0.3, 0, -3.05);
      P(theo, { pos: Tp, heading: 0.9, lean: 0.12, expr: "worried", armA: [1.4, 1, 0.5], armB: [0.3, 1, 0.4], look: [0.6, 0] });
      sweat(theo); timer(heistLeft(tt), 1);
      const k = ease(clamp(lt / s.dur)); aim(cam, V(lerp(4.2, 4.25, k), 1.4, lerp(-1.3, -1.55, k)), V(X1 - 0.2, 1.3, -3.1), 46);
      return { post: dofTo(Tp.clone().add(V(0, 1.2, 0)), 0.0005) };
    },
    // 15. Lily crawls under every desk in the room (low, along the front row)
    lilycrawl(lt, s) {
      room({ h: 10, m: 2 }); const k = clamp(lt / s.dur), a = V(-3.4, 0, -1.55), b = V(1.6, 0, -1.55), w = walkTo(a, b, k, 0.35);
      P(lily, { ...w, crouch: 1, lean: 0.5, expr: "determined", armA: [0.4 + Math.sin(w.walk * 3) * 0.3, 1, 0.2], armB: [0.4 - Math.sin(w.walk * 3) * 0.3, 1, 0.2], look: [0.3, -0.2] });
      timer(heistLeft(tt), 1);
      aim(cam, V(2.9, 0.32, lerp(-1.15, -1.25, k)), V(lerp(-1.5, 0.3, k), 0.35, -1.6), 52);
      return { post: dofTo(w.pos.clone().add(V(0, 0.4, 0)), 0.0005) };
    },
    // 16. Ivy cracks the lock: the code is Miss Park's birthday (0-6-1-2), always the birthday
    code(lt, s) {
      room({ h: 10, m: 3 }); const tb = wordAt(s, "s14", /^birthday/i, 0.55), CODE = [0, 6, 1, 2];
      const land = (i) => tb - 0.6 + i * 0.22, dg = CODE.map((d, i) => (lt > land(i) ? d : Math.floor(lt * (11 + i * 3) + i * 4) % 10)), done = CODE.map((_, i) => lt > land(i));
      setLock(dg, done.every(Boolean));
      P(ivy, { pos: V(TD.x - 0.05, 0, TD.z - 0.75), heading: 0.4, crouch: 0.6, expr: done.every(Boolean) ? "grin" : "suspicious", armA: [1.2, 1, 0.3 + Math.sin(lt * 9) * 0.1], look: [0.3, -0.4] });
      P(ben, { pos: V(TD.x - 0.4, 0, TD.z - 1.05), heading: 0.5, crouch: 0.4, expr: "worried", look: [0.4, -0.3] });
      codeHud(dg, done, clamp(lt / 0.2)); timer(heistLeft(tt), 1);
      if (lt > tb + 0.3) draws.push((g) => { g.save(); g.translate(W / 2, 560); g.globalAlpha = clamp((lt - tb - 0.3) / 0.2); g.fillStyle = "#ff7ab0"; g.strokeStyle = "#1e1a2a"; g.lineWidth = 7; rr(g, -90, -10, 180, 80, 10); g.fill(); g.stroke(); g.fillStyle = "#fff4e8"; rr(g, -90, -30, 180, 30, 10); g.fill(); g.stroke(); g.fillStyle = "#ffd23d"; for (const x of [-45, 0, 45]) { g.fillRect(x - 5, -70, 10, 40); g.beginPath(); g.arc(x, -78, 9, 0, TAU); g.fill(); } g.restore(); });
      aim(cam, V(TD.x + 1.05, 1.05, TD.z - 1.3), V(TD.x + 0.2, 0.62, TD.z - 0.5), 46);
      return { post: dofTo(V(TD.x + 0.35, 0.56, TD.z - 0.4), 0.0005) };
    },
    // 17. the drawer opens (from inside it, looking up at five faces in the gold light)
    open(lt, s) {
      room({ h: 10, m: 3 }); setLock([0, 6, 1, 2], true); const k = ease(clamp(lt / 1.2)); setDrawer(k); glow.intensity = 0.7 * k;
      const D = V(TD.x + 0.35, 0.6, TD.z - 0.47 * k);
      const F = [[ivy, -0.3, -0.55, 0.4], [ben, 0.05, -0.62, 0.55], [max, 0.4, -0.6, 0.45], [lily, -0.05, -0.42, 0.0], [theo, 0.22, -0.95, 0.75]];
      F.forEach(([c, dx, dz, cr], i) => P(c, { pos: V(D.x + dx, 0, D.z + dz), heading: 0, crouch: cr, expr: k > 0.6 ? "amazed" : "surprised", look: [0, -0.7], tint: 0xffe8b8, t: tt + i, lean: 0.15 }));
      aim(cam, V(D.x, 0.62, D.z + 0.1), V(D.x + 0.03, 1.2, D.z - 0.75), 80);
      return { post: dofTo(V(D.x, 1.1, D.z - 0.6), 0.0004), fx: { vignette: 0.6 } };
    },
    // 18. inside: every phone, every toy, every note, from the last thirty years (straight down into it)
    inside(lt, s) {
      room({ h: 10, m: 3 }); setDrawer(1); glow.intensity = 1.2; setLock([0, 6, 1, 2], true);
      const k = ease(clamp(lt / s.dur)), D = V(TD.x + 0.35, 0.6, TD.z - 0.47);
      aim(cam, V(D.x + lerp(0.02, -0.02, k), lerp(1.45, 1.1, k), D.z - 0.02), V(D.x, 0.5, D.z + 0.0), 50);
      cam.up.set(0, 0, 1); cam.lookAt(D.x, 0.5, D.z); cam.up.set(0, 1, 0);
      if (lt > s.dur * 0.55) timer(heistLeft(tt), 1);
      return { post: dofTo(V(D.x, 0.56, D.z), 0.0004), fx: { vignette: 0.55 } };
    },
    // 19. a yo-yo from 1994; a note: "Mr. Davis is bald"
    yoyo(lt, s) {
      room({ h: 10, m: 3 }); setDrawer(1); glow.intensity = 2.0; setLock([0, 6, 1, 2], true);
      const tn = wordAt(s, "s17", /^note/i, 0.5) - 0.2, k = sm(tn - 0.2, tn + 0.3, lt), D = V(TD.x + 0.35, 0.6, TD.z - 0.47);
      const at = V(lerp(-0.13, 0.12, k), -DH / 2 + 0.05, lerp(-0.1, -0.1, k)).add(D);
      aim(cam, at.clone().add(V(0.0, 0.26, -0.14)), at, 40);
      if (lt > tn + 0.5) draws.push((g) => { g.save(); g.globalAlpha = clamp((lt - tn - 0.5) / 0.3); comic(g, "LOL", 830, 420, 90, "#ffe27a", 0.2); g.restore(); });
      return { post: dofTo(at, 0.0003), fx: { vignette: 0.55 } };
    },
    // 20. at the very bottom: an old game, tagged "Taken from Jenny Park, grade five" (Ben holds it up)
    bottom(lt, s) {
      room({ h: 10, m: 4 }); setDrawer(1); glow.intensity = 1.6; setLock([0, 6, 1, 2], true);
      const tj = wordAt(s, "s18", /^jenny/i, 0.7) - 0.3, up = sm(0.3, 1.0, lt), D = V(TD.x + 0.35, 0.6, TD.z - 0.47);
      game.visible = up < 0.05; heldGame.visible = !game.visible;
      const hp = V(D.x - 0.05, lerp(0.58, 1.05, up), lerp(D.z + 0.12, D.z - 0.38, up)); heldGame.position.copy(hp); heldGame.rotation.set(lerp(-Math.PI / 2, -0.35, up), 0, 0);
      P(ben, { pos: V(D.x + 0.05, 0, D.z - 0.78), heading: 0, crouch: 0.3, expr: lt > tj ? "shocked" : "amazed", armA: [lerp(0.9, 1.5, up), 1, 0.5], armB: [lerp(0.9, 1.5, up), 1, 0.5], look: [0, -0.2] });
      P(ivy, { pos: V(D.x - 0.45, 0, D.z - 0.62), heading: 0.3, crouch: 0.4, expr: lt > tj ? "shocked" : "amazed", look: [0.3, -0.2] });
      const close = sm(tj - 0.3, tj + 0.2, lt), tagAt = heldGame.localToWorld(V(0.1, -0.07, 0.02));
      aim(cam, V(lerp(D.x + 0.5, tagAt.x + 0.08, close), lerp(1.2, tagAt.y + 0.05, close), lerp(D.z + 0.45, tagAt.z + 0.3, close)), V(lerp(hp.x, tagAt.x, close), lerp(hp.y + 0.1, tagAt.y, close), lerp(hp.z - 0.2, tagAt.z, close)), lerp(48, 32, close));
      timer(heistLeft(tt), 1 - close);
      return { post: dofTo(close > 0.5 ? tagAt : hp, 0.0004), fx: { vignette: 0.5 } };
    },
    // 21. then the door opens (all five of them freeze, behind her desk, with everything)
    door(lt, s) {
      room({ h: 10, m: 4 }); setDrawer(1); glow.intensity = 1.3; setLock([0, 6, 1, 2], true); game.visible = false; heldGame.visible = true;
      const op = sm(0.15, 0.8, lt); S.door.rotation.y = op * 1.25;
      const pose = (c, p, i, o = {}) => P(c, { pos: p, heading: headTo(p, DOOR_IN), expr: op > 0.4 ? "shocked" : "happy", jump: op > 0.4 && op < 0.8 ? 0.08 : 0, armA: op > 0.4 ? [1.6, 1, 2.2] : [0.6, 1, 1], t: tt + i, ...o });
      pose(ben, BEHIND.ben, 0, { armA: [1.3, 1, 0.5] }); heldGame.position.copy(BEHIND.ben.clone().add(V(0.1, 0.92, 0.2))); heldGame.rotation.set(-0.3, 2.3, 0);
      pose(ivy, BEHIND.ivy, 1); pose(max, BEHIND.max, 2, { props: { A: "yoyo" } }); pose(lily, BEHIND.lily, 3, { crouch: 0.2 }); pose(theo, BEHIND.theo, 4, { props: { A: "phone" } });
      aim(cam, V(0.55, 1.75, -4.85), V(3.0, 1.0, -4.0), 60);
      return { post: dofTo(V(2.9, 1, -4.3), 0.0004) };
    },
    // 22. Miss Park, holding her coffee, looking at all five of them
    caught(lt, s) {
      room({ h: 10, m: 4 }); setDrawer(1); glow.intensity = 1.0; S.door.rotation.y = 1.25; heldGame.visible = true; game.visible = false;
      const ta = wordAt(s, "s20", /^looking/i, 0.55) - 0.1, PK = DOOR_IN.clone().add(V(0.15, 0, 0));
      P(park, { pos: PK, heading: headTo(PK, TD) - 0.3, expr: "suspicious", props: { A: "coffee" }, armA: [1.1, 1, 1.4], look: [-0.5, -0.1] });
      if (lt < ta) { aim(cam, V(2.0, 1.4, -1.5), V(PK.x, 1.45, PK.z), 40); return { post: dofTo(PK.clone().add(V(0, 1.4, 0)), 0.0006) }; }
      const pan = ease(clamp((lt - ta) / (s.dur - ta)));
      [[ben, 0], [ivy, 1], [max, 2], [lily, 3], [theo, 4]].forEach(([c, i]) => { const p = BEHIND[["ben", "ivy", "max", "lily", "theo"][i]]; P(c, { pos: p, heading: headTo(p, PK), expr: ["worried", "shy", "worried", "shy", "neutral"][i], props: i === 2 ? { A: "yoyo" } : i === 4 ? { A: "phone" } : {}, armA: i === 0 ? [1.3, 1, 0.5] : [0.4, 1, 0.8], t: tt + i }); });
      heldGame.position.copy(BEHIND.ben.clone().add(V(0.1, 0.9, 0.2))); heldGame.rotation.set(-0.3, 2.3, 0);
      aim(cam, V(lerp(4.0, 3.6, pan), 1.7, lerp(-2.6, -2.5, pan)), V(lerp(TD.x + 0.9, TD.x - 0.5, pan), 0.85, TD.z - 0.95), 46);
      return { post: dofTo(V(TD.x + 0.3, 1, TD.z - 0.9), 0.0004) };
    },
    // 23. "took you long enough"
    took(lt, s) {
      room({ h: 10, m: 4 }); S.door.rotation.y = 1.25; const PK = DOOR_IN.clone().add(V(0.15, 0, 0)), sm2 = sm(0.2, 0.7, lt);
      P(park, { pos: PK, heading: headTo(PK, TD) - 0.3, expr: sm2 > 0.5 ? "smug" : "suspicious", props: { A: "coffee" }, armA: [1.1, 1, 1.4], look: [-0.5, -0.1], headTilt: sm2 * 0.12 });
      say(park, "Took you long enough.", popIn(lt, 0.35, s.dur + 1), { size: 58, dx: -60 });
      const k = ease(clamp(lt / s.dur)); aim(cam, V(lerp(2.6, 2.75, k), 1.5, lerp(-2.0, -2.25, k)), V(PK.x, 1.5, PK.z), 40);
      return { post: dofTo(PK.clone().add(V(0, 1.5, 0)), 0.0006) };
    },
    // 24. thirty years waiting for someone to crack it, because she never could (she holds her old game)
    thirty(lt, s) {
      room({ h: 10, m: 5 }); setDrawer(1); glow.intensity = 0.8; setLock([0, 6, 1, 2], true); game.visible = false;
      const PK = V(TD.x - 0.95, 0, TD.z + 0.2), tn = wordAt(s, "s22", /^never/i, 0.75);
      P(park, { pos: PK, heading: 0.5, sit: 1, seatH: 0.78, expr: lt > tn ? "laugh" : "happy", armA: [1.2, 1, 0.6], armB: [1.2, 1, 0.6], look: [0.3, -0.2], headTilt: lt > tn ? 0.1 : 0 });
      heldGame.visible = true; heldGame.position.copy(park.root.position.clone().add(V(0.05, 1.12, 0.22))); heldGame.rotation.set(-0.3, 0.5, 0);
      [[ben, 0.75, 0.7], [ivy, -0.8, 0.75], [max, 1.05, 0.25], [lily, -0.4, 0.6], [theo, -1.15, 0.3]].forEach(([c, dx, dz], i) => { const p = PK.clone().add(V(dx, 0, dz)); P(c, { pos: p, heading: headTo(p, PK), expr: lt > tn ? "laugh" : "amazed", t: tt + i, look: [0, 0.2] }); });
      draws.push((g) => { const a = clamp((lt - 0.4) / 0.3); if (a <= 0) return; g.save(); g.globalAlpha = a; comic(g, "30 YEARS", W / 2, 330, 130, "#ffe27a", -0.05); g.restore(); });
      aim(cam, V(TD.x - 0.85, 1.85, TD.z + 2.4), V(TD.x - 0.95, 1.15, TD.z + 0.3), 50);
      return { post: dofTo(PK.clone().add(V(0, 1.2, 0)), 0.0004) };
    },
    // 25. she gave everything back, plugged in the old game, and they all played (on the board!)
    play(lt, s) {
      room({ h: 10, m: 6 }); const tp = wordAt(s, "s23", /^plugged/i, 0.5) - 0.1, on = lt > tp + 0.3;
      cable.set(sm(tp - 0.2, tp + 0.3, lt)); screen.visible = on; if (on) drawScreen(lt - tp);
      const con = V(-0.6, 0.79, -3.0); heldGame.visible = true; heldGame.position.copy(con.clone().add(V(0, 0.03, 0))); heldGame.rotation.set(-Math.PI / 2 + 0.2, 0, 0);
      const spots = [[ben, -1.3, -2.3], [ivy, -0.2, -2.45], [max, 0.8, -2.25], [lily, -0.75, -2.65], [theo, 0.25, -1.95], [park, 1.4, -2.55]];
      spots.forEach(([c, x, z], i) => { const p = V(x, 0, z); P(c, { pos: p, heading: Math.PI + (x * -0.06), expr: on ? ["cheer", "laugh", "laugh", "cheer", "happy", "laugh"][i] : "amazed", props: on ? { A: "game" } : {}, armA: on ? [1.1 + Math.sin(tt * 9 + i) * 0.08, 1, 0.9] : [0.4, 1, 0.6], jump: on && i % 2 ? Math.abs(Math.sin(tt * 5 + i)) * 0.06 : 0, t: tt + i, look: [0, 0.4] }); });
      if (!on) [[ben, 0], [ivy, 1]].forEach(() => {});
      const k = ease(clamp(lt / s.dur)); aim(cam, V(lerp(1.6, 1.3, k), 1.35, lerp(0.5, 0.1, k)), V(-0.3, 1.45, -4.6), 56);
      return { post: dofTo(V(0, 1.2, -2.4), 0.0003) };
    },
    // 26. then she gave all five of them detention (still playing)
    detention(lt, s) {
      room({ h: 3, m: 15, board: "det" }); S.setClock(3, 15, 0);
      const spots = [4, 0, 2, 6, 8];
      crew.forEach((c, i) => { const d = desk(spots[i]); P(c, { pos: d.seat, heading: Math.PI, sit: 1, seatH: 0.46, expr: ["happy", "grin", "laugh", "happy", "neutral"][i], props: { A: "game" }, armA: [1.1 + Math.sin(tt * 9 + i) * 0.06, 1, 0.9], look: [0, -0.2], t: tt + i }); });
      P(park, { pos: V(TD.x - 0.3, 0, TD.z - 0.75), heading: 0, sit: 1, seatH: 0.48, expr: "laugh", props: { A: "game" }, armA: [1.1, 1, 0.9], look: [0, -0.3] });
      const tdn = wordAt(s, "s24", /^detention/i, 0.6);
      draws.push((g) => { if (lt < tdn) return; g.save(); g.globalAlpha = clamp((lt - tdn) / 0.2); comic(g, "DETENTION", W / 2, 330, 140, "#ff6a5a", -0.06, 0.8 + ease(clamp((lt - tdn) / 0.2)) * 0.2); g.restore(); });
      const k = ease(clamp(lt / s.dur)); aim(cam, V(lerp(-2.0, -1.6, k), 1.9, lerp(4.3, 3.9, k)), V(0.6, 0.95, -2.2), 54);
      return { post: dofTo(V(0, 1, 0.6), 0.0002) };
    },
    // 27. which one would you be in the crew?
    ask(lt, s) {
      room({ h: 3, m: 20, board: "op" }); const F = [[ben, 0, -3.15], [ivy, -0.42, -2.6], [max, 0.45, -2.55], [lily, -0.72, -2.1], [theo, 0.76, -1.95]];
      F.forEach(([c, x, z], i) => P(c, { pos: V(x, 0, z), heading: Math.PI, expr: ["grin", "smug", "laugh", "happy", "neutral"][i], armA: i === 0 ? [2.5 + Math.sin(tt * 8) * 0.2, 0.3, 0.4] : undefined, look: [0, 0.15], t: tt + i }));
      const lab = [["BEN", "#e0443a"], ["IVY", "#9a5ae8"], ["MAX", "#4ac86a"], ["LILY", "#ff7ab0"], ["THEO", "#3a8ee8"]];
      draws.push((g) => F.forEach(([c], i) => { const [x, y] = toScreen(c.headWorld().add(V(0, c.spec.headR + 0.16, 0))); g.save(); g.globalAlpha = clamp((lt - 0.2 - i * 0.12) / 0.2); g.font = "400 50px 'Luckiest Guy', Nunito"; const w = g.measureText(lab[i][0]).width + 40; g.fillStyle = lab[i][1]; g.strokeStyle = "#1e1a2a"; g.lineWidth = 6; rr(g, x - w / 2, y - 34, w, 68, 20); g.fill(); g.stroke(); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(lab[i][0], x, y + 3); g.restore(); }));
      const k = ease(clamp(lt / s.dur)); aim(cam, V(0, lerp(0.85, 0.9, k), lerp(-4.65, -4.55, k)), V(0, 1.15, -2.4), 56);
      return { post: dofTo(V(0, 1, -3.0), 0.0004) };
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
    setDrawer(0); glow.intensity = 0; setLock([7, 3, 9, 1]); phone.visible = false; game.visible = true; heldGame.visible = false; S.door.rotation.y = 0; cable.set(0); screen.visible = false;
    const o = (SH[sh.id] || SH.hook)(lt, sh, t) || {};
    const set = S, camF = set.camera, cp = camF.position;
    queue.forEach(([c, a]) => { c.pose(camF, a); if (Math.hypot(c.root.position.x - cp.x, c.root.position.z - cp.z) < 0.3) c.root.visible = false; });
    const cut = clamp(1 - lt / 0.1), dr = draws.slice();
    return { set, exposure: o.exposure, bloom: o.bloom, post: o.post || {}, fx: { grain: 0, vignette: 0.3, black: cut * 0.3, ...(o.fx || {}) },
      state: { capStyle: "story", capY: o.capY, draw: dr.length ? (g) => dr.forEach((f) => f(g)) : null } };
  };
  route.sets = { S, cta, ben, park };
  return route;
}
