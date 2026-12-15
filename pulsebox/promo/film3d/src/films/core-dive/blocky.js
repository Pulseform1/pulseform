// CORE DIVE: the blocky people and the drill pod. Everything is separate boxes so it reads chunky: a cube head a little
// wider than the torso, a box torso, two arms that swing at the shoulders (sleeve, forearm, and a lighter cube hand), two
// legs that swing at the hips (with shoes). The face is drawn flat on the head's front (thick ink eyes, small brows, a
// mouth that changes with the story). Hats, a scarf and a shirt decal are boxes and flat decals too. The set's celShade
// turns the boxes toon and gives each one an ink outline; the face and decal stay as drawn.
// The drill pod is the game's pod (dig-deep.html drawPod, line 975) built in boxes: a rounded hull in the hull colour
// (HULL_COL, line 974) with the black-and-yellow hazard stripe, tracks with wheels, a fuel tank on the back, a cargo crate
// on top, thruster nozzles under the back with flames, a headlight, and the drill cone in the drill colour (DRILL_COL,
// line 973) that points the way it digs (sideways or down). The pilot sits in an open cockpit so we see his face.
import * as THREE from "three";

const TAU = Math.PI * 2;
const std = (color, rough = 0.75, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...o });
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ctex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const shadeHex = (hex, amt) => { const c = new THREE.Color(hex); if (amt < 0) c.multiplyScalar(1 + amt); else c.lerp(new THREE.Color("#ffffff"), amt); return "#" + c.getHexString(); };
export const INK = "#1d1b1f";

// ------------------------------------------------------------------ faces
const faceCache = new Map();
export function faceTex(expr, o = {}) {
  const key = expr + "|" + (o.blush ? 1 : 0) + "|" + (o.brow || INK);
  if (faceCache.has(key)) return faceCache.get(key);
  const S = 256, c = canvas(S, S), g = c.getContext("2d"); g.lineCap = "round"; g.lineJoin = "round";
  const ink = INK, ex = expr, eyeY = 120, eX = 62;
  const eye = (x, sx = 1, sy = 1) => { g.fillStyle = ink; g.beginPath(); g.ellipse(x, eyeY, 17 * sx, 25 * sy, 0, 0, TAU); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + 5 * sx, eyeY - 9 * sy, 6.5 * Math.min(sx, sy), 0, TAU); g.fill(); };
  const arcEye = (x, up = true) => { g.strokeStyle = ink; g.lineWidth = 11; g.beginPath(); if (up) g.arc(x, eyeY + 10, 18, Math.PI * 1.15, Math.PI * 1.85); else g.arc(x, eyeY - 8, 18, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); };
  const brow = (x, tilt, dy = 0, len = 26) => { g.strokeStyle = o.brow || ink; g.lineWidth = 10; const by = eyeY - 44 + dy; g.beginPath(); g.moveTo(x - len, by + (x < S / 2 ? tilt : -tilt)); g.lineTo(x + len, by + (x < S / 2 ? -tilt : tilt)); g.stroke(); };
  const L = S / 2 - eX, R = S / 2 + eX, mY = 186;
  if (o.blush) { g.fillStyle = "rgba(255,120,140,.45)"; for (const x of [L - 18, R + 18]) { g.beginPath(); g.ellipse(x, eyeY + 40, 20, 11, 0, 0, TAU); g.fill(); } }
  const mouthLine = (pts, w = 10) => { g.strokeStyle = ink; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const openMouth = (w, h, y = mY, round = false) => { g.fillStyle = ink; g.beginPath(); if (round) g.ellipse(S / 2, y, w, h, 0, 0, TAU); else { g.moveTo(S / 2 - w, y - h * 0.35); g.quadraticCurveTo(S / 2, y - h * 0.55, S / 2 + w, y - h * 0.35); g.quadraticCurveTo(S / 2 + w * 0.8, y + h, S / 2, y + h); g.quadraticCurveTo(S / 2 - w * 0.8, y + h, S / 2 - w, y - h * 0.35); } g.fill();
    g.fillStyle = "#ff6a7e"; g.beginPath(); g.ellipse(S / 2, y + h * (round ? 0.45 : 0.62), w * 0.5, h * 0.3, 0, 0, TAU); g.fill(); if (!round) { g.fillStyle = "#ffffff"; g.fillRect(S / 2 - w * 0.7, y - h * 0.38, w * 1.4, h * 0.22); } };
  switch (ex) {
    case "happy": case "cheer": arcEye(L); arcEye(R); brow(L, 0, -6); brow(R, 0, -6); openMouth(ex === "cheer" ? 40 : 30, ex === "cheer" ? 42 : 30); break;
    case "smile": eye(L); eye(R); brow(L, 0, -2); brow(R, 0, -2); g.strokeStyle = ink; g.lineWidth = 11; g.beginPath(); g.arc(S / 2, mY - 22, 30, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); break;
    case "smug": eye(L, 1, 0.7); eye(R, 1, 0.7); g.fillStyle = "#ffe0b0"; brow(L, 6, 2); brow(R, -4, -6); mouthLine([[S / 2 - 30, mY - 6], [S / 2 + 10, mY + 2], [S / 2 + 36, mY - 14]]); break;
    case "shock": eye(L, 1.25, 1.25); eye(R, 1.25, 1.25); brow(L, -4, -16); brow(R, -4, -16); openMouth(20, 30, mY + 2, true); break;
    case "worried": eye(L, 1, 1.05); eye(R, 1, 1.05); brow(L, -9, -6); brow(R, -9, -6); mouthLine([[S / 2 - 32, mY + 4], [S / 2 - 16, mY - 6], [S / 2, mY + 4], [S / 2 + 16, mY - 6], [S / 2 + 32, mY + 4]], 9); break;
    case "sad": eye(L, 1, 0.9); eye(R, 1, 0.9); brow(L, -10, -4); brow(R, -10, -4); g.strokeStyle = ink; g.lineWidth = 11; g.beginPath(); g.arc(S / 2, mY + 22, 28, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); break;
    case "determined": eye(L, 1, 0.85); eye(R, 1, 0.85); brow(L, 10, 4, 28); brow(R, 10, 4, 28); mouthLine([[S / 2 - 28, mY - 2], [S / 2 + 28, mY - 8]], 11); break;
    case "grin": eye(L); eye(R); brow(L, 4, -4); brow(R, 4, -4); openMouth(36, 26); break;
    case "cold": eye(L, 0.9, 0.8); eye(R, 0.9, 0.8); brow(L, -8, -4); brow(R, -8, -4); g.fillStyle = "#ffffff"; g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.roundRect(S / 2 - 34, mY - 14, 68, 26, 6); g.fill(); g.stroke(); g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(S / 2 - 34 + i * 17, mY - 14); g.lineTo(S / 2 - 34 + i * 17, mY + 12); } g.moveTo(S / 2 - 34, mY - 1); g.lineTo(S / 2 + 34, mY - 1); g.stroke(); break;
    case "sleepy": arcEye(L, false); arcEye(R, false); mouthLine([[S / 2 - 14, mY], [S / 2 + 14, mY]], 9); break;
    default: eye(L); eye(R); brow(L, 0); brow(R, 0); mouthLine([[S / 2 - 22, mY - 4], [S / 2 + 22, mY - 4]]);
  }
  const t = ctex(c); faceCache.set(key, t); return t;
}

// ------------------------------------------------------------------ a blocky avatar
// spec: { shirt, pants, skin, shoes, hair, hairC, hat ("cap" | "beanie" | "helmet" | "none"), hatC, hat2, scarf, decal ("stripe" | "star" | "num" | "none"), decalC, num }
export function makeAvatar(spec) {
  const s = { skin: "#ffcf9e", shoes: "#3a2a24", hair: "none", hairC: "#4a2c1a", hat: "none", hatC: "#ff4d4d", hat2: "#ffffff", scarf: null, decal: "none", decalC: "#ffffff", ...spec };
  const g = new THREE.Group(); g.name = "avatar";
  const body = new THREE.Group(); g.add(body);
  const mSkin = std(s.skin, 0.7), mHand = std(shadeHex(s.skin, 0.18), 0.7), mShirt = std(s.shirt), mPants = std(s.pants), mShoe = std(s.shoes);
  // legs (pivot at the hip)
  const legs = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * 0.13, 0.42, 0); body.add(p); p.add(box(0.24, 0.34, 0.27, mPants, 0, -0.17, 0)); p.add(box(0.26, 0.09, 0.31, mShoe, 0, -0.375, 0.02)); return p; });
  // torso
  const torso = box(0.54, 0.46, 0.31, mShirt, 0, 0.65, 0); body.add(torso);
  body.add(box(0.56, 0.07, 0.33, std(shadeHex(s.pants, -0.25)), 0, 0.44, 0));   // a belt line
  if (s.decal !== "none") {   // a flat decal on the shirt front: stripe, star, or a number
    const c = canvas(128, 128), x = c.getContext("2d"); x.lineJoin = "round";
    if (s.decal === "stripe") { x.fillStyle = s.decalC; x.fillRect(0, 50, 128, 26); }
    else if (s.decal === "star") { x.fillStyle = s.decalC; x.strokeStyle = INK; x.lineWidth = 7; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 20 : 44; x.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r); } x.closePath(); x.stroke(); x.fill(); }
    else if (s.decal === "num") { x.font = "400 92px 'Luckiest Guy', sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 12; x.strokeStyle = INK; x.strokeText(String(s.num ?? 7), 64, 72); x.fillStyle = s.decalC; x.fillText(String(s.num ?? 7), 64, 72); }
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.42), new THREE.MeshBasicMaterial({ map: ctex(c), transparent: true, depthWrite: false })); d.position.set(0, 0.66, 0.158); d.renderOrder = 2; body.add(d);
  }
  // arms (pivot at the shoulder): sleeve, forearm, a lighter cube hand
  const arms = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * 0.37, 0.85, 0); body.add(p);
    p.add(box(0.19, 0.27, 0.23, mShirt, 0, -0.11, 0)); p.add(box(0.17, 0.13, 0.21, mSkin, 0, -0.3, 0)); p.add(box(0.21, 0.17, 0.24, mHand, 0, -0.44, 0)); return p; });
  // head (pivot at the neck)
  const headP = new THREE.Group(); headP.position.set(0, 0.88, 0); body.add(headP);
  const HS = 0.6; headP.add(box(HS, HS, HS, mSkin, 0, HS / 2 + 0.01, 0));
  const faceM = new THREE.MeshBasicMaterial({ map: faceTex("smile", s), transparent: true, depthWrite: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(HS * 0.96, HS * 0.96), faceM); face.position.set(0, HS / 2 + 0.01, HS / 2 + 0.004); face.renderOrder = 2; headP.add(face);
  const top = HS + 0.01;
  if (s.hair !== "none") { const mh = std(s.hairC, 0.8); headP.add(box(HS + 0.04, 0.12, HS + 0.04, mh, 0, top + 0.02, 0)); headP.add(box(HS + 0.04, HS * 0.62, 0.1, mh, 0, top - HS * 0.29, -HS / 2 - 0.01));
    if (s.hair === "bangs") headP.add(box(HS + 0.04, 0.1, 0.08, mh, 0, top - 0.06, HS / 2 + 0.01)); }
  if (s.hat === "cap") { const mc = std(s.hatC, 0.6); headP.add(box(HS + 0.05, 0.16, HS + 0.05, mc, 0, top + 0.05, 0)); headP.add(box(HS * 0.86, 0.05, 0.26, mc, 0, top - 0.01, HS / 2 + 0.12));
    headP.add(box(0.14, 0.12, 0.05, std(s.hat2, 0.6), 0, top + 0.05, HS / 2 + 0.03)); }
  if (s.hat === "beanie") { const mb = std(s.hatC, 0.85); headP.add(box(HS + 0.06, 0.24, HS + 0.06, mb, 0, top + 0.07, 0)); headP.add(box(HS + 0.08, 0.08, HS + 0.08, std(s.hat2, 0.85), 0, top - 0.04, 0)); headP.add(box(0.15, 0.15, 0.15, std(s.hat2, 0.9), 0, top + 0.26, 0)); }
  if (s.hat === "helmet") { const mh = std(s.hatC, 0.45); headP.add(box(HS + 0.08, 0.2, HS + 0.08, mh, 0, top + 0.05, 0)); headP.add(box(HS + 0.1, 0.06, HS + 0.1, std(s.hat2, 0.5), 0, top - 0.06, 0));
    headP.add(box(0.16, 0.12, 0.08, std("#fffbe0", 0.3, { emissive: "#fff2b0", emissiveIntensity: 0.6 }), 0, top + 0.06, HS / 2 + 0.06)); }
  let scarf = null;
  if (s.scarf) { const ms = std(s.scarf, 0.85); scarf = new THREE.Group(); scarf.add(box(0.6, 0.12, 0.37, ms, 0, 0.89, 0)); scarf.add(box(0.14, 0.3, 0.06, ms, -0.14, 0.72, 0.2)); scarf.add(box(0.15, 0.05, 0.07, std(shadeHex(s.scarf, 0.35)), -0.14, 0.62, 0.2)); body.add(scarf); }
  g.traverse((o) => { if (o.isMesh) o.userData.avatar = true; });

  let curExpr = "smile";
  const api = {
    group: g, spec: s, head: headP, arms, legs, scarf, H: 1.5,
    // p: { pos, ry, expr, armL: [fwd, out], armR, legL, legR (fwd swing), headX (nod), headZ (tilt), bounce, shiver (0..1), walk (phase), t, scarf (bool), lean }
    pose(p = {}) {
      const t = p.t || 0;
      if (p.pos) g.position.copy(p.pos);
      g.rotation.set(0, p.ry ?? 0, 0); body.position.set(0, p.bounce || 0, 0); body.rotation.set(p.lean || 0, 0, 0);
      let aL = p.armL || [0, 0.08], aR = p.armR || [0, 0.08], lL = p.legL ?? 0, lR = p.legR ?? 0;
      if (p.walk != null) { const w = Math.sin(p.walk) * 0.7; lL = w; lR = -w; aL = [-w * 0.8, 0.08]; aR = [w * 0.8, 0.08]; body.position.y += Math.abs(Math.cos(p.walk)) * 0.05; }
      if (p.shiver) { const k = p.shiver; aL = [-1.1, -0.55]; aR = [-1.1, -0.55]; body.position.x = Math.sin(t * 70) * 0.012 * k; headP.rotation.z = Math.sin(t * 53) * 0.03 * k; }
      arms[0].rotation.set(-aL[0], 0, -aL[1]); arms[1].rotation.set(-aR[0], 0, aR[1]);
      legs[0].rotation.set(-lL, 0, 0); legs[1].rotation.set(-lR, 0, 0);
      if (!p.shiver) headP.rotation.set(p.headX || 0, p.headY || 0, p.headZ || 0); else headP.rotation.x = p.headX || 0;
      if (scarf) scarf.visible = p.scarf !== false;
      const e = p.expr || "smile"; if (e !== curExpr) { faceM.map = faceTex(e, s); curExpr = e; }
      return api;
    },
    headTop() { g.updateWorldMatrix(true, true); return headP.localToWorld(new THREE.Vector3(0, HS + 0.32, 0)); },
    headC() { g.updateWorldMatrix(true, true); return headP.localToWorld(new THREE.Vector3(0, HS / 2, 0)); },
  };
  return api;
}

// ------------------------------------------------------------------ the drill pod
export const DRILL_COL = ["#8a6a50", "#a8b0bc", "#c8ccd4", "#8890a0", "#e03050", "#d0d8e0", "#a0f4ff", "#ff70f0", "#ffd23f"];
export const HULL_COL = ["#e8a030", "#e07a30", "#d85030", "#3a90d8", "#2a60c0", "#6a48c8", "#20304a", "#b02a2a", "#f0f0f8"];
export function makePod(pilot) {
  const g = new THREE.Group(); g.name = "pod";
  const body = new THREE.Group(); g.add(body);
  const hullM = std(HULL_COL[0], 0.45), darkM = std("#26232d", 0.8), steel = std("#9aa0ac", 0.4, { metalness: 0.3 }), wood = std("#a8743e", 0.85);
  // tracks and wheels
  body.add(box(1.5, 0.34, 0.9, darkM, 0, 0.17, 0));
  const wheels = [];
  for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 14), std("#7c7a8a", 0.6)); w.rotation.x = Math.PI / 2; w.position.set(-0.52 + k * 0.35, 0.17, sd * 0.46); w.castShadow = true; body.add(w); wheels.push(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.07, 8), std("#c8c6d2", 0.5)); hub.rotation.x = Math.PI / 2; hub.position.copy(w.position); hub.position.z += sd * 0.01; body.add(hub); }
  // hull: lower block in the hull colour, a hazard stripe front and back, a raised rim round the open cockpit
  const hull = box(1.44, 0.56, 0.86, hullM, 0, 0.62, 0); body.add(hull);
  const stripe = (() => { const c = canvas(256, 32), x = c.getContext("2d"); x.fillStyle = "#1e1a22"; x.fillRect(0, 0, 256, 32); x.fillStyle = "#ffd23f"; for (let k = -1; k < 14; k++) { x.beginPath(); x.moveTo(k * 20, 32); x.lineTo(k * 20 + 10, 0); x.lineTo(k * 20 + 20, 0); x.lineTo(k * 20 + 10, 32); x.fill(); } return ctex(c); })();
  for (const sd of [-1, 1]) { const st = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.14), new THREE.MeshBasicMaterial({ map: stripe })); st.position.set(0, 0.46, sd * 0.432); if (sd < 0) st.rotation.y = Math.PI; body.add(st); }
  body.add(box(0.2, 0.18, 0.9, hullM, 0.62, 0.98, 0));    // dashboard rim at the front
  body.add(box(0.16, 0.12, 0.9, hullM, -0.64, 0.95, 0));   // rim at the back
  const glass = box(0.07, 0.3, 0.74, std("#8ae8ff", 0.15, { emissive: "#2a6a8a", emissiveIntensity: 0.25 }), 0.68, 1.2, 0); body.add(glass);
  const lamp = box(0.08, 0.14, 0.18, std("#fffbe0", 0.2, { emissive: "#fff2b0", emissiveIntensity: 1.4 }), 0.74, 0.74, 0.26); body.add(lamp);
  // fuel tank on the back, cargo crate on top behind the pilot
  const tank = new THREE.Group(); tank.position.set(-0.84, 0.62, -0.18); body.add(tank);
  const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.62, 16), std("#e8ecf2", 0.35, { metalness: 0.2 })); tk.castShadow = true; tank.add(tk);
  tank.add(box(0.12, 0.08, 0.12, std("#e04040", 0.5), 0, 0.35, 0));
  const crate = new THREE.Group(); crate.position.set(-0.43, 0.9, 0); body.add(crate);
  const crateB = box(0.46, 0.36, 0.62, wood, 0, 0.18, 0); crate.add(crateB); crate.add(box(0.48, 0.05, 0.64, std("#5e3c1c", 0.9), 0, 0.2, 0));
  // thruster nozzles under the back, and their flames
  const flames = [];
  for (const z of [-0.26, 0.26]) { const nz = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.18, 12), steel); nz.position.set(-0.56, -0.02, z); nz.castShadow = true; body.add(nz);
    const fl = new THREE.Group(); fl.position.set(-0.56, -0.1, z); body.add(fl);
    const fo = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.7, 14), new THREE.MeshBasicMaterial({ color: "#ff9a30", toneMapped: false, transparent: true, opacity: 0.95 })); fo.rotation.x = Math.PI; fo.position.y = -0.35;
    const fi = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45, 12), new THREE.MeshBasicMaterial({ color: "#fff4c0", toneMapped: false })); fi.rotation.x = Math.PI; fi.position.y = -0.24; fl.add(fo, fi); fl.visible = false; flames.push(fl); }
  // the drill: a striped cone that spins (faces alternate light and dark so the spin reads), on a stub
  const drill = new THREE.Group(); body.add(drill);
  const dStub = box(0.14, 0.5, 0.5, std("#4a4e5a", 0.5), 0.06, 0, 0); drill.add(dStub);
  const coneG = new THREE.ConeGeometry(0.3, 0.7, 10, 1).toNonIndexed(); coneG.rotateZ(-Math.PI / 2); coneG.translate(0.48, 0, 0);
  { const n = coneG.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { const tri = i / 3, seg = Math.floor(tri / 2) % 10, v = seg % 2 ? 1 : 0.62; col.set([v, v, v, v, v, v, v, v, v], i * 3); } coneG.setAttribute("color", new THREE.BufferAttribute(col, 3)); }
  const drillM = std(DRILL_COL[0], 0.35, { vertexColors: true, metalness: 0.2 });
  const cone = new THREE.Mesh(coneG, drillM); cone.castShadow = true; drill.add(cone);
  // the pilot sits in the cockpit (hips inside the hull)
  if (pilot) body.add(pilot.group);
  const api = {
    group: g, body, hullM, drillM, cone, drill, crate, tank, flames, lamp,
    lv: { hull: 0, drill: 0 },
    // o: { pos, face (1 | -1 | "down"), spin (turns), thrust (0..1), tilt, hull, drill (levels), t, pilot pose }
    set(o = {}) {
      if (o.pos) g.position.copy(o.pos);
      const face = o.face ?? 1, t = o.t || 0;
      g.rotation.set(0, face === -1 ? Math.PI : 0, 0); body.rotation.set(0, 0, o.tilt || 0); body.position.y = o.bob || 0;
      if (face === "down") { drill.position.set(0.05, -0.05, 0); drill.rotation.set(0, 0, -Math.PI / 2); } else { drill.position.set(0.76, 0.6, 0); drill.rotation.set(0, 0, 0); }
      cone.rotation.x = (o.spin || 0) * TAU;
      const th = o.thrust || 0; flames.forEach((f, i) => { f.visible = th > 0.02; const fl = th * (0.85 + 0.3 * Math.abs(Math.sin(t * 47 + i * 2.1))); f.scale.set(0.8 + 0.4 * th, fl, 0.8 + 0.4 * th); });
      if (o.hull != null && o.hull !== api.lv.hull) { api.lv.hull = o.hull; (hullM.userData.toon || hullM).color.set(HULL_COL[o.hull]); }
      if (o.drill != null && o.drill !== api.lv.drill) { api.lv.drill = o.drill; (drillM.userData.toon || drillM).color.set(DRILL_COL[o.drill]); const s = 1 + o.drill * 0.06; cone.scale.set(s, 1 + o.drill * 0.03, 1 + o.drill * 0.03); (drillM.userData.toon || drillM).emissive?.set(o.drill >= 8 ? "#5a3a00" : "#000000"); }
      if (o.crate != null) crate.scale.setScalar(o.crate);
      // the pilot turns three-quarters to the camera (which looks from +z), whichever way the pod points
      if (pilot) { pilot.pose({ pos: new THREE.Vector3(0.06, 0.38, 0), ry: face === -1 ? -Math.PI - (o.look ?? 0.55) : (o.look ?? 0.55), armL: [1.25, 0.12], armR: [1.25, 0.12], legL: 1.5, legR: 1.5, t, ...(o.pilot || {}) }); }
      return api;
    },
    // the drill tip in world space
    tip() { g.updateWorldMatrix(true, true); return cone.localToWorld(new THREE.Vector3(0.83, 0, 0)); },
  };
  api.set();
  return api;
}
