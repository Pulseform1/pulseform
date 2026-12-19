// PET LAB's monsters, as blocky voxel toys. Two real Merge Monsters families (merge-monsters.html FAM, lines 431-437):
// the fire pup line Emby > Emberpup > Cinderhound > Blazewolf > Solarfang, and the water line Drip > Bubbloo > Splashfin >
// Wavefin (> Tsunamaw). Colours are the game's own palettes (PAL.pup / PAL.fish, lines 855-856) and the stage features
// follow its drawings (DRAW.pup / DRAW.fish, lines 875-918): the pup's tail flame grows, a head flame at stage 3, back
// flames and a gold collar at stage 4, a crown at stage 5 (here with a blazing mane: "Its mane burns as bright as the noon
// sun", lore line 433); the drop is a smiling drop, then a round fish with a tail, a fin on top at 3, waves under it at 4.
// Faces are drawn like the game's face(): big dark eyes with a shine, pink blush, an open smile with a tongue.
// Eggs: the Basic Egg (cream with tan spots, EGGS line 667). Everything is boxes with lit materials, so celShade inks it.
//   const m = makeMon("pup", 3); m.pose({ pos, yaw, t, hop, squash, scale, expr, tilt })
import * as THREE from "three";

const TAU = Math.PI * 2, INK = "#2b1838";
const std = (color, rough = 0.6, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
let ramp = null;
function softRamp() {
  if (ramp) return ramp; const N = 64, d = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { const x = i / (N - 1), k = Math.min(1, Math.max(0, (x - 0.4) / 0.26)), s = k * k * (3 - 2 * k), v = Math.round(255 * (0.5 + 0.46 * s + 0.04 * Math.max(0, (x - 0.75) / 0.25))); d.set([v, v, v, 255], i * 4); }
  ramp = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true; return ramp;
}
function decal(w, h, px) {
  const c = document.createElement("canvas"); c.width = Math.round(w * px); c.height = Math.round(h * px); const g = c.getContext("2d");
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshToonMaterial({ map: t, gradientMap: softRamp(), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.userData.noInk = true; p.receiveShadow = true; return { mesh: p, g, c, tex: t };
}

export const PAL = {
  pup: [["#ffb27a", "#fff0d8", "#ff6a2a"], ["#ff9a5a", "#ffe8cc", "#ff5a1a"], ["#ff7f3f", "#ffe0bc", "#ff3a1a"], ["#f2602e", "#ffd6a8", "#ffcf3a"], ["#e84a24", "#ffe39a", "#ffd23f"]],
  fish: [["#8fd6ff", "#e8f8ff", "#4fb4ff"], ["#6cc4ff", "#e2f6ff", "#3a8ee8"], ["#4fb0f2", "#d8f2ff", "#2a74d8"], ["#3a96e8", "#cfeeff", "#65e0d6"], ["#2a78d8", "#cfeeff", "#ffd23f"]],
};
export const NAMES = { pup: ["Emby", "Emberpup", "Cinderhound", "Blazewolf", "Solarfang"], fish: ["Drip", "Bubbloo", "Splashfin", "Wavefin", "Tsunamaw"] };
export const LORE = { pup: ["A warm little puppy. Its tail is a tiny candle flame.", "Loves fetch. The ball always comes back a bit toasty.", "Its paws leave glowing prints that fade after a minute.", "Howls at the moon, and the moon gets a little warmer.", "Its mane burns as bright as the noon sun. A true guardian."] };
// overall size per stage (metres-ish scale of the model)
export const SIZE = { pup: [0.94, 1.12, 1.3, 1.5, 1.72], fish: [0.94, 1.02, 1.14, 1.3, 1.44] };

// the face, like the game's: eyes (dark ovals with a white shine), blush, a mouth; expr: happy | joy | wow | sleepy | worry
function drawFace(F, expr, muzzle) {
  const g = F.g, w = F.c.width, h = F.c.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(w, 0, 0, h, 0, 0);
  g.lineCap = "round"; g.lineJoin = "round";
  const ey = muzzle ? 0.38 : 0.4, ex = 0.2;
  if (muzzle) { g.fillStyle = muzzle; g.beginPath(); g.ellipse(0.5, 0.7, 0.27, 0.19, 0, 0, TAU); g.fill(); }
  for (const sd of [-1, 1]) { const x = 0.5 + sd * ex;
    if (expr === "joy" || expr === "sleepy") { g.strokeStyle = INK; g.lineWidth = 0.055; g.beginPath(); if (expr === "joy") { g.moveTo(x - 0.08, ey + 0.03); g.quadraticCurveTo(x, ey - 0.08, x + 0.08, ey + 0.03); } else { g.moveTo(x - 0.08, ey); g.quadraticCurveTo(x, ey + 0.06, x + 0.08, ey); } g.stroke(); continue; }
    const big = expr === "wow", rx = big ? 0.095 : 0.08, ry = big ? 0.12 : 0.1;
    g.fillStyle = INK; g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x - rx * 0.3, ey - ry * 0.38, rx * 0.42, 0, TAU); g.fill(); g.beginPath(); g.arc(x + rx * 0.35, ey + ry * 0.35, rx * 0.18, 0, TAU); g.fill();
    if (expr === "worry") { g.strokeStyle = INK; g.lineWidth = 0.04; g.beginPath(); g.moveTo(x - 0.08 * sd * -1, ey - 0.2); g.lineTo(x + 0.08 * sd * -1, ey - 0.16); g.stroke(); } }
  g.fillStyle = "rgba(255,110,140,.55)"; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(0.5 + sd * 0.33, ey + 0.17, 0.075, 0.045, 0, 0, TAU); g.fill(); }
  const my = muzzle ? 0.66 : 0.6;
  if (muzzle) { g.fillStyle = INK; g.beginPath(); g.ellipse(0.5, my - 0.05, 0.06, 0.04, 0, 0, TAU); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = 0.035;
  if (expr === "wow") { g.fillStyle = "#7a2238"; g.beginPath(); g.ellipse(0.5, my + 0.08, 0.06, 0.075, 0, 0, TAU); g.fill(); g.stroke(); }
  else if (expr === "sleepy" || expr === "worry") { g.beginPath(); g.moveTo(0.44, my + 0.07); g.quadraticCurveTo(0.5, my + 0.03, 0.56, my + 0.07); g.stroke(); }
  else { const mw = expr === "joy" ? 0.13 : 0.1; g.fillStyle = "#7a2238"; g.beginPath(); g.moveTo(0.5 - mw, my + 0.02); g.quadraticCurveTo(0.5, my + 0.02 + mw * 1.6, 0.5 + mw, my + 0.02); g.closePath(); g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = "#ff7a8e"; g.beginPath(); g.ellipse(0.5, my + 0.02 + mw * 1.1, mw * 0.55, mw * 0.4, 0, 0, TAU); g.fill(); g.restore(); }
  F.tex.needsUpdate = true;
}

// shared flame materials (glow a little; the clean grade keeps them orange, not white)
let FL = null; const flameMats = () => FL || (FL = { o: std("#ff6a1a", 0.5, { emissive: "#ff4a00", emissiveIntensity: 0.55 }), y: std("#ffd23f", 0.45, { emissive: "#ffb000", emissiveIntensity: 0.45 }), r: std("#ff3a2a", 0.5, { emissive: "#e02000", emissiveIntensity: 0.4 }) });
// a flame: a stack of boxes, orange outside, yellow core; flickers in pose()
function flame(sz = 1, tall = 1) { const g = new THREE.Group(), M = flameMats();
  const a = box(0.3 * sz, 0.3 * sz * tall, 0.3 * sz, M.o, 0, 0.15 * sz * tall, 0), b = box(0.2 * sz, 0.26 * sz * tall, 0.2 * sz, M.o, 0, 0.42 * sz * tall, 0), c = box(0.12 * sz, 0.18 * sz * tall, 0.12 * sz, M.o, 0, 0.62 * sz * tall, 0);
  const y = box(0.16 * sz, 0.24 * sz * tall, 0.33 * sz, M.y, 0, 0.16 * sz * tall, 0.01);
  g.add(a, b, c, y); g.userData.parts = [a, b, c]; return g; }

export function makeMon(fam, s) {
  const P = PAL[fam][s - 1], root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const bodyM = std(P[0]), bellyM = std(P[1]), accM = std(P[2]);
  const flames = []; let F = null, faceZ = 0, topY = 1, muzzle = null;
  if (fam === "pup") {
    // legs, body, head (with a face), ears, a flame tail
    for (const [x, z] of [[-0.2, 0.12], [0.2, 0.12], [-0.2, -0.3], [0.2, -0.3]]) body.add(box(0.2, 0.26, 0.2, bodyM, x, 0.13, z));
    body.add(box(0.64, 0.46, 0.78, bodyM, 0, 0.47, -0.1)); body.add(box(0.44, 0.3, 0.05, bellyM, 0, 0.42, 0.3));
    body.add(box(0.8, 0.74, 0.74, bodyM, 0, 0.98, 0.22));
    F = decal(0.76, 0.7, 300); F.mesh.position.set(0, 0.97, 0.22 + 0.37 + 0.003); body.add(F.mesh); faceZ = 0.6; muzzle = P[1];
    for (const sd of [-1, 1]) { const e = new THREE.Group(); e.position.set(sd * 0.27, 1.32, 0.22); e.rotation.z = -sd * 0.3; body.add(e); const eh = 0.16 + s * 0.02; e.add(box(0.26, eh, 0.14, bodyM, 0, eh / 2, 0)); e.add(box(0.13, 0.08, 0.12, bodyM, 0, eh + 0.04, 0)); e.add(box(0.12, eh * 0.7, 0.04, accM, 0, eh * 0.45, 0.07)); }
    topY = 1.45;
    const tail = flame(0.9 + s * 0.18, 1); tail.position.set(0, 0.62, -0.5); tail.rotation.x = -0.7; body.add(tail); flames.push(tail);
    if (s >= 3 && s < 5) { const hf = flame(0.62 + s * 0.06, 0.9); hf.position.set(0, 1.35, 0.15); body.add(hf); flames.push(hf); topY = 1.35 + 0.65 * (0.62 + s * 0.06); }
    if (s >= 4) { for (let i = 0; i < 3; i++) { const bf = flame(0.55, 1); bf.position.set(0, 0.7, -0.05 - i * 0.22); body.add(bf); flames.push(bf); }
      const gold = std("#ffd23f", 0.35, { metalness: 0.3 }); body.add(box(0.84, 0.1, 0.78, gold, 0, 0.6, 0.22)); body.add(box(0.14, 0.14, 0.06, std("#ff4d6a", 0.3), 0, 0.56, 0.62)); }
    if (s >= 5) { // the blazing mane: a ring of flames behind and around the head, and a crown
      for (let i = 0; i < 9; i++) { const a = Math.PI * (0.05 + 0.9 * i / 8), mf = flame(0.62, 0.95); mf.position.set(Math.cos(a) * 0.46, 0.98 + Math.sin(a) * 0.44 - 0.12, -0.12); mf.rotation.z = a - Math.PI / 2; body.add(mf); flames.push(mf); }
      for (const sd of [-1, 1]) { const mf = flame(0.6, 1); mf.position.set(sd * 0.5, 0.62, 0.05); mf.rotation.z = -sd * 1.3; body.add(mf); flames.push(mf); }
      const gM = std("#ffcf2a", 0.3, { metalness: 0.35 }), cr = new THREE.Group(); cr.position.set(0, 1.36, 0.22); body.add(cr);
      cr.add(box(0.6, 0.14, 0.6, gM, 0, 0.07, 0)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [-1, 0], [1, 0]]) cr.add(box(0.11, 0.16, 0.11, gM, x * 0.25, 0.22, z * 0.25)); cr.add(box(0.12, 0.1, 0.03, std("#ff3b5c", 0.3), 0, 0.08, 0.31));
      topY = Math.max(topY, 1.75); }
  } else if (fam === "fish") {
    const shine = std("#ffffff", 0.3);
    if (s === 1) { // a smiling drop: stepped boxes up to a point
      body.add(box(0.72, 0.08, 0.62, bodyM, 0, 0.04, 0)); body.add(box(0.86, 0.6, 0.74, bodyM, 0, 0.36, 0)); body.add(box(0.6, 0.22, 0.54, bodyM, 0, 0.77, 0)); body.add(box(0.34, 0.2, 0.32, bodyM, 0, 0.98, 0)); body.add(box(0.14, 0.14, 0.14, bodyM, 0, 1.15, 0));
      body.add(box(0.1, 0.16, 0.04, shine, -0.22, 0.78, 0.28));
      F = decal(0.74, 0.56, 300); F.mesh.position.set(0, 0.36, 0.37 + 0.003); body.add(F.mesh); topY = 1.22;
    } else { // a round fish: body, belly, tail, side fins (+ a fin on top at 3, waves under it at 4)
      const lift = s >= 4 ? 0.3 : 0;
      body.add(box(0.9, 0.8, 0.84, bodyM, 0, 0.42 + lift, 0)); body.add(box(0.6, 0.3, 0.05, bellyM, 0, 0.3 + lift, 0.42));
      const tl = new THREE.Group(); tl.position.set(0, 0.45 + lift, -0.46); body.add(tl); for (const sd of [-1, 1]) { const f = box(0.12, 0.42 + s * 0.04, 0.3, accM, 0, sd * 0.16, -0.14); f.rotation.x = sd * 0.6; tl.add(f); }
      for (const sd of [-1, 1]) { const f = box(0.08, 0.24, 0.3, accM, sd * 0.49, 0.32 + lift, 0.05); f.rotation.z = sd * 0.5; body.add(f); }
      for (let i = 0; i < s - 1; i++) body.add(box(0.08, 0.08, 0.03, shine, -0.3 + i * 0.12, 0.7 + (i % 2) * 0.08 + lift, 0.42));
      if (s >= 3) { const d = box(0.1, 0.36 + s * 0.04, 0.46, accM, 0, 0.92 + lift, -0.08); d.rotation.x = -0.35; body.add(d); }
      if (s >= 4) { const wm = std("#bff2ff", 0.4), wm2 = std("#8ad8ff", 0.4); for (let i = 0; i < 3; i++) { body.add(box(0.36, 0.24, 0.6, i % 2 ? wm2 : wm, -0.38 + i * 0.38, 0.12, 0.08)); body.add(box(0.16, 0.12, 0.3, wm, -0.3 + i * 0.38, 0.3, 0.26)); } }
      F = decal(0.74, 0.6, 300); F.mesh.position.set(0, 0.5 + lift, 0.42 + 0.003); body.add(F.mesh); topY = 0.95 + lift + (s >= 3 ? 0.35 : 0);
    }
  }
  root.scale.setScalar(SIZE[fam][s - 1]);
  let faceKey = ""; const face = (e) => { if (e === faceKey) return; faceKey = e; drawFace(F, e, muzzle); }; face("happy");
  const fl = flames.map((f) => f.userData.parts);
  // pose: pos, yaw, t, hop (m up), squash (+ wide / - tall), scale (pop), expr, tilt, roll
  function pose(o = {}) {
    const t = o.t || 0, sz = SIZE[fam][s - 1] * (o.scale ?? 1);
    if (o.pos) root.position.copy(o.pos); root.rotation.set(0, o.yaw || 0, 0);
    const sq = o.squash || 0; root.scale.set(sz * (1 + sq * 0.35), sz * (1 - sq * 0.5), sz * (1 + sq * 0.35));
    body.position.set(0, (o.hop || 0) / sz, 0); body.rotation.set(o.tilt || 0, 0, o.roll || 0);
    fl.forEach((ps, i) => ps.forEach((b, j) => { const k = 1 + Math.sin(t * (13 + i * 1.7) + j * 2.1 + i) * 0.12; b.scale.set(1 / k, k, 1 / k); }));
    face(o.expr || "happy"); root.visible = o.visible ?? true; root.updateMatrixWorld(true); return root;
  }
  const top = () => { root.updateMatrixWorld(true); return body.localToWorld(new THREE.Vector3(0, topY, 0)); };
  const center = () => { root.updateMatrixWorld(true); return body.localToWorld(new THREE.Vector3(0, topY * 0.5, 0)); };
  return { group: root, fam, s, pose, top, center };
}

// the Basic Egg: a stepped cream egg with tan spots (merge-monsters.html drawEgg, EGGS.basic col / spots)
export function makeEgg() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const c1 = std("#fff6e2"), c2 = std("#efdcb4"), sp = std("#e2a86a");
  body.add(box(0.5, 0.14, 0.5, c2, 0, 0.07, 0)); body.add(box(0.7, 0.34, 0.7, c2, 0, 0.3, 0)); body.add(box(0.66, 0.3, 0.66, c1, 0, 0.62, 0)); body.add(box(0.5, 0.2, 0.5, c1, 0, 0.87, 0)); body.add(box(0.28, 0.12, 0.28, c1, 0, 1.03, 0));
  for (const [x, y, z, s] of [[0.2, 0.62, 0.34, 0.16], [-0.22, 0.38, 0.36, 0.12], [0.05, 0.86, 0.26, 0.1], [0.36, 0.34, 0.1, 0.12], [-0.34, 0.66, -0.05, 0.12]]) body.add(box(s, s, 0.03 + (Math.abs(x) > 0.3 ? s : 0), sp, x, y, z));
  const crack = new THREE.Group(); body.add(crack); const ink = std("#3a2418"); for (const [x, y, r] of [[-0.24, 0.6, 0.5], [-0.08, 0.66, -0.6], [0.1, 0.6, 0.6], [0.25, 0.66, -0.5]]) { const b = box(0.2, 0.04, 0.02, ink, x, y, 0.34); b.rotation.z = r; crack.add(b); }
  function pose(o = {}) { if (o.pos) root.position.copy(o.pos); const sc = o.scale ?? 1, sq = o.squash || 0; root.scale.set(sc * (1 + sq * 0.3), sc * (1 - sq * 0.4), sc * (1 + sq * 0.3)); root.rotation.set(0, o.yaw || 0, o.wobble || 0); body.position.y = o.hop || 0; crack.visible = !!o.crack; root.visible = o.visible ?? true; root.updateMatrixWorld(true); return root; }
  return { group: root, pose, top: () => root.localToWorld(new THREE.Vector3(0, 1.1, 0)) };
}
