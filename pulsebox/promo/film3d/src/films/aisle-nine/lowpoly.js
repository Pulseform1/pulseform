// FULL CART's low-poly people (copied from FOUR KEYS' rig and adapted: a belly option for the round guard, a chunky
// handlebar moustache, glasses, a light chest radio clipped on the guards' shirts, and the shopping cart).
// An original early-2000s console-cutscene look (no game's characters). Every part is a
// convex hull lofted from a few chamfered cross-sections, so it has a few hundred triangles at most and flat-shaded
// facets (MeshLambert, flatShading): a chunky angular head with a little wedge nose and block ears, a tapered torso,
// tapered limbs, mitten hands with a separate thumb block and chunky shoes. The face is a small low-res texture
// (64 px, NearestFilter) on the head's flat front: eyes, brows and a mouth that change with the story.
// Same skeleton and pose() as the blocky rig it replaces (legs on hip pivots, arms on shoulder pivots, a neck pivot),
// so the shots pose it the same way.
//   const a = makeLowpoly(spec); a.pose({ pos, face (radians, 0 = looking down +z), walk, run, armL, armR, jump, expr, ... })
import * as THREE from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";

const TAU = Math.PI * 2, INK = "#1d1b1f";
const lam = (color) => new THREE.MeshLambertMaterial({ color, flatShading: true });
const lighten = (hex, k) => { const c = new THREE.Color(hex); c.lerp(new THREE.Color("#ffffff"), k); return c; };
const darken = (hex, k) => { const c = new THREE.Color(hex); c.lerp(new THREE.Color("#000000"), k); return c; };
// a chamfered rectangle cross-section at height y: 8 points (w wide, d deep, corners cut by c of each side, shifted by x/z)
const sect = (y, w, d, c = 0.2, z = 0, x = 0) => { const hw = w / 2, hd = d / 2, cx = w * c, cz = d * c, P = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { P.push(new THREE.Vector3(x + sx * (hw - cx), y, z + sz * hd)); P.push(new THREE.Vector3(x + sx * hw, y, z + sz * (hd - cz))); } return P; };
const hullGeo = (secs) => new ConvexGeometry(secs.flat());
const part = (secs, mat, parent) => { const m = new THREE.Mesh(hullGeo(secs), mat); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; };
// a small low-res texture on a plane (faces, shirt decals): chunky texels, cut out
function texPlane(w, h, px, draw) {
  const c = document.createElement("canvas"); c.width = Math.round(w * px); c.height = Math.round(h * px); const g = c.getContext("2d"); draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.userData.noInk = true; p.receiveShadow = true; return { mesh: p, g, c, tex: t };
}

export const AV = { legH: 0.8, torsoH: 0.8, head: 0.72 };

// spec: { skin, shirt, pants, shoes, hair ('short'|'fringe'|'long'|'pony'|'none'), hairC, hat ('beanie'|'cap'|'hood'|'guard'|'none'), hatC,
//         phones, phonesC, decal ('stripes'|'num'|'waffle'|'none'), decC, num, badge, beltC, stache ('big' = handlebar), stacheC,
//         sleeve ('skin' = short), belly (torso width, 1 = normal), glasses, radio }
export function makeLowpoly(spec = {}) {
  const S = { skin: "#ffd9a8", shirt: "#ff4d4d", pants: "#2f5fd0", shoes: "#2a2a34", hair: "short", hairC: "#4a2a18", hat: "none", hatC: "#ff4d4d", decal: "none", decC: "#ffffff", brows: INK, ...spec };
  const legH = 0.8, torsoH = 0.8, HB = legH + torsoH;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.userData.folk = true; root.userData.lowpoly = true;
  const skinM = lam(S.skin), shirtM = lam(S.shirt), pantsM = lam(S.pants), shoeM = lam(S.shoes), soleM = lam(lighten(S.shoes, 0.55)), handM = lam(lighten(S.skin, 0.06));
  // legs on hip pivots: a tapered trouser leg and a chunky shoe with a pale sole
  const legs = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * 0.15, legH, 0); body.add(p);
    part([sect(0.02, 0.3, 0.32, 0.22), sect(-0.4, 0.26, 0.27, 0.22), sect(-(legH - 0.13), 0.21, 0.22, 0.25)], pantsM, p);
    part([sect(-legH + 0.17, 0.22, 0.26, 0.25, 0.02), sect(-legH + 0.08, 0.27, 0.42, 0.22, 0.06)], shoeM, p);
    part([sect(-legH + 0.08, 0.28, 0.44, 0.22, 0.06), sect(-legH, 0.27, 0.43, 0.22, 0.06)], soleM, p); return p; });
  // hips and torso: narrow waist, broad shoulders sloping to the neck
  part([sect(legH - 0.14, 0.56, 0.32, 0.2), sect(legH + 0.08, 0.56, 0.33, 0.2)], pantsM, body);
  const bl = S.belly || 1, TS = [[legH + 0.02, 0.54 * bl, 0.33 * bl], [legH + 0.4, 0.6 * bl * bl, 0.36 * bl * bl], [legH + torsoH - 0.12, 0.7 * bl, 0.36 * bl], [legH + torsoH, 0.46, 0.3]];
  part(TS.map(([y, w, d]) => sect(y, w, d, 0.18)), shirtM, body);
  const tAt = (y) => { for (let i = 0; i < TS.length - 1; i++) if (y <= TS[i + 1][0]) { const k = (y - TS[i][0]) / (TS[i + 1][0] - TS[i][0]); return [lerp(TS[i][1], TS[i + 1][1], k), lerp(TS[i][2], TS[i + 1][2], k)]; } return [TS[3][1], TS[3][2]]; };
  const band = (y0, y1, mat, grow = 1.04) => part([y0, y1].map((y) => { const [w, d] = tAt(y); return sect(y, w * grow, d * grow + 0.01, 0.18); }), mat, body);
  band(legH + 0.0, legH + 0.08, lam(S.beltC || darken(S.pants, 0.35)), 1.03);
  if (S.decal === "stripes") for (const y of [0.3, 0.52]) band(legH + y - 0.045, legH + y + 0.045, lam(S.decC));
  if (S.badge) { const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), lam("#ffd23f")); b.scale.set(1, 1.15, 0.35); b.position.set(-0.17 * bl, legH + torsoH * 0.7, 0.19 * bl); body.add(b); }
  // a chunky light-grey chest radio clipped on the shirt (the game's guard wears one on the chest), never held
  if (S.radio) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.07), lam("#dfe6f2")); r.position.set(0.17 * bl, legH + torsoH * 0.68, 0.2 * bl); body.add(r);
    const sc = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.02), lam("#88bacf")); sc.position.set(0.17 * bl, legH + torsoH * 0.71, 0.24 * bl); body.add(sc); }
  const decalAt = (draw) => { const d = texPlane(0.3, 0.3, 213, draw); d.mesh.position.set(0, legH + 0.56, 0.183); body.add(d.mesh); };
  if (S.decal === "waffle") decalAt((g, w, h) => { g.fillStyle = "#e8a84a"; g.strokeStyle = INK; g.lineWidth = w * 0.06; g.beginPath(); g.roundRect(w * 0.08, h * 0.08, w * 0.84, h * 0.84, w * 0.12); g.fill(); g.stroke();
    g.strokeStyle = "#b87428"; g.lineWidth = w * 0.07; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(w * (0.08 + 0.21 * i), h * 0.12); g.lineTo(w * (0.08 + 0.21 * i), h * 0.88); g.stroke(); g.beginPath(); g.moveTo(w * 0.12, h * (0.08 + 0.21 * i)); g.lineTo(w * 0.88, h * (0.08 + 0.21 * i)); g.stroke(); }
    g.fillStyle = "#ffe066"; g.fillRect(w * 0.38, h * 0.32, w * 0.24, w * 0.18); });
  if (S.decal === "num") decalAt((g, w) => { g.font = `400 ${w * 0.9}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = w * 0.1; g.strokeStyle = INK; g.lineJoin = "round"; g.strokeText(String(S.num ?? 1), w / 2, w * 0.54); g.fillStyle = S.decC; g.fillText(String(S.num ?? 1), w / 2, w * 0.54); });
  // arms on shoulder pivots: a sleeve, a forearm (skin when short-sleeved), a cuff, a mitten hand with a thumb block
  const arms = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * (0.45 + (bl - 1) * 0.3), legH + torsoH - 0.1, 0); body.add(p);
    const sl = S.sleeve === "skin";
    part([sect(0.1, 0.24, 0.26, 0.22), sect(-0.33, 0.21, 0.22, 0.22)], shirtM, p);
    part([sect(-0.31, 0.19, 0.2, 0.25), sect(-0.54, 0.16, 0.17, 0.25)], sl ? skinM : shirtM, p);
    if (!sl) part([sect(-0.47, 0.2, 0.21, 0.25), sect(-0.55, 0.2, 0.21, 0.25)], lam(lighten(S.shirt, 0.35)), p);
    const hand = new THREE.Group(); hand.position.set(0, -0.66, 0); p.add(hand);
    part([sect(0.1, 0.15, 0.18, 0.25), sect(0.02, 0.19, 0.24, 0.25), sect(-0.1, 0.15, 0.2, 0.3)], handM, hand);
    const th = part([sect(0.05, 0.085, 0.09, 0.25), sect(-0.08, 0.07, 0.075, 0.25)], handM, hand); th.position.set(-sd * 0.115, 0, 0.075); th.rotation.z = -sd * 0.45;
    p.userData.hand = hand; return p; });
  // the neck and the head on a neck pivot: an angular head, a wedge nose, block ears
  const neck = new THREE.Group(); neck.position.set(0, HB, 0); body.add(neck);
  const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.14, 6), skinM); nk.position.y = 0.04; neck.add(nk);
  // a faceted, slightly egg-shaped head: a narrow chin, wide cheeks, a rounded crown (chamfered octagons, so the facets read)
  part([sect(0.04, 0.3, 0.36, 0.3, 0.03), sect(0.16, 0.5, 0.54, 0.26, 0.02), sect(0.32, 0.62, 0.62, 0.22), sect(0.56, 0.64, 0.62, 0.22), sect(0.72, 0.56, 0.56, 0.28, -0.01), sect(0.84, 0.34, 0.36, 0.32, -0.02)], skinM, neck);
  { const n = new THREE.Mesh(new ConvexGeometry([new THREE.Vector3(-0.045, 0.385, 0.3), new THREE.Vector3(0.045, 0.385, 0.3), new THREE.Vector3(0, 0.47, 0.3), new THREE.Vector3(0, 0.39, 0.365)]), lam(darken(S.skin, 0.04))); neck.add(n); }
  for (const sd of [-1, 1]) part([sect(0.36, 0.06, 0.1, 0.2, 0, sd * 0.31), sect(0.5, 0.06, 0.12, 0.2, 0, sd * 0.31)], skinM, neck);
  // hair: a cap over the top (its front edge is the fringe) and a slab down the back
  const hM = lam(S.hairC), hidden = S.hat === "hood";
  if (S.hair !== "none" && !hidden) { if (S.hat === "none") part([sect(0.58, 0.66, 0.64, 0.16), sect(0.7, 0.66, 0.65, 0.17), sect(0.86, 0.48, 0.5, 0.3, -0.01)], hM, neck);
    part([sect(0.18, 0.6, 0.18, 0.2, -0.23), sect(0.62, 0.66, 0.24, 0.2, -0.22)], hM, neck);
    if (S.hair === "fringe") part([sect(0.56, 0.5, 0.08, 0.2, 0.3, -0.03), sect(0.66, 0.6, 0.1, 0.2, 0.3)], hM, neck);
    if (S.hair === "long") for (const sd of [-1, 1]) part([sect(0.14, 0.08, 0.5, 0.2, -0.06, sd * 0.33), sect(0.64, 0.08, 0.6, 0.2, -0.04, sd * 0.33)], hM, neck);
    if (S.hair === "pony") part([sect(0.2, 0.14, 0.12, 0.3, -0.42), sect(0.56, 0.2, 0.16, 0.3, -0.38)], hM, neck); }
  // hats
  const hatG = new THREE.Group(); neck.add(hatG); let hatTop = 0.86;
  if (S.hat === "beanie") { const m = lam(S.hatC), m2 = lam(lighten(S.hatC, 0.3)); part([sect(0.62, 0.7, 0.68, 0.18), sect(0.8, 0.64, 0.62, 0.2), sect(0.96, 0.38, 0.38, 0.3)], m, hatG);
    part([sect(0.54, 0.71, 0.69, 0.18), sect(0.66, 0.72, 0.7, 0.18)], m2, hatG); const pom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), m2); pom.position.y = 1.02; hatG.add(pom); hatTop = 1.1; }
  if (S.hat === "cap") { const m = lam(S.hatC); part([sect(0.58, 0.68, 0.66, 0.17), sect(0.78, 0.6, 0.58, 0.22), sect(0.88, 0.4, 0.4, 0.3)], m, hatG);
    part([sect(0.6, 0.52, 0.34, 0.3, 0.42), sect(0.64, 0.5, 0.3, 0.3, 0.4)], m, hatG); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 6), lam("#ffffff")); b.position.y = 0.9; hatG.add(b); hatTop = 0.94; }
  if (S.hat === "hood") { const m = lam(S.hatC), m2 = lam(lighten(S.hatC, 0.22));
    part([sect(0.7, 0.8, 0.76, 0.2, -0.02), sect(0.92, 0.6, 0.62, 0.3, -0.04)], m, hatG);
    part([sect(0.0, 0.72, 0.2, 0.2, -0.33), sect(0.76, 0.8, 0.24, 0.2, -0.3)], m, hatG);
    for (const sd of [-1, 1]) part([sect(0.08, 0.1, 0.62, 0.2, -0.04, sd * 0.37), sect(0.74, 0.1, 0.72, 0.2, -0.02, sd * 0.37)], m, hatG);
    part([sect(0.66, 0.76, 0.1, 0.2, 0.32), sect(0.8, 0.8, 0.12, 0.2, 0.31)], m2, hatG);
    for (const sd of [-1, 1]) part([sect(0.1, 0.1, 0.1, 0.2, 0.31, sd * 0.37), sect(0.74, 0.1, 0.12, 0.2, 0.31, sd * 0.37)], m2, hatG);
    if (S.hairC) part([sect(0.58, 0.48, 0.06, 0.2, 0.3, -0.05), sect(0.68, 0.6, 0.08, 0.2, 0.3)], hM, hatG); hatTop = 0.96; }
  if (S.hat === "guard") { const m = lam(S.hatC); part([sect(0.6, 0.68, 0.66, 0.17), sect(0.8, 0.66, 0.64, 0.18)], m, hatG); part([sect(0.8, 0.78, 0.78, 0.22), sect(0.92, 0.76, 0.76, 0.22)], m, hatG);
    part([sect(0.6, 0.56, 0.3, 0.3, 0.42), sect(0.64, 0.54, 0.26, 0.3, 0.4)], lam(INK), hatG); const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), lam("#ffd23f")); b.scale.set(1, 1.2, 0.3); b.position.set(0, 0.72, 0.345); hatG.add(b); hatTop = 0.96; }
  const crown = new THREE.Group(); crown.visible = false; neck.add(crown);
  if (S.phones) { const m = lam(S.phonesC || "#2a2a34"), cm = lam(S.hatC || "#ff4d4d"); const bnd = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.045, 4, 9, Math.PI), m); bnd.position.y = 0.48; neck.add(bnd);
    for (const sd of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 7), cm); c.rotation.z = Math.PI / 2; c.position.set(sd * 0.35, 0.46, 0); neck.add(c); } }
  // the face: a 64 px texture on the head's flat front, redrawn only when the expression changes
  const F = texPlane(0.46, 0.46, 139, () => {}); F.mesh.position.set(0, 0.43, 0.316); neck.add(F.mesh);
  let faceKey = "";
  function drawFace(expr, look = [0, 0], blink = 0) {
    const key = `${expr}|${look[0].toFixed(1)}|${look[1].toFixed(1)}|${blink > 0.5 ? 1 : 0}`; if (key === faceKey) return; faceKey = key;
    const g = F.g, w = F.c.width, h = F.c.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(w, 0, 0, h, 0, 0);
    g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.fillStyle = INK;
    const E = expr || "smile", lx = look[0] * 0.04, ly = look[1] * 0.035, ey = 0.42, ex = 0.2;
    const eye = (x, sd) => {
      if (blink > 0.5 || E === "laugh" || E === "joy") { g.lineWidth = 0.085; g.beginPath(); g.moveTo(x - 0.1, ey + 0.04); g.quadraticCurveTo(x, ey - 0.08, x + 0.1, ey + 0.04); g.stroke(); return; }
      const big = E === "shock" || E === "wow", rx = big ? 0.105 : 0.088, ry = big ? 0.13 : 0.112;
      // a white eye with a dark pupil (the early-2000s texture face)
      g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, ey, rx + 0.025, ry + 0.02, 0, 0, TAU); g.fill(); g.lineWidth = 0.04; g.strokeStyle = INK; g.stroke();
      g.fillStyle = INK; const pr = big ? 0.055 : 0.066; g.beginPath(); g.ellipse(x + lx, ey + ly + 0.01, pr, pr * 1.2, 0, 0, TAU); g.fill();
      if (E === "smug") { g.fillStyle = S.skin; g.fillRect(x - rx - 0.04, ey - ry - 0.04, (rx + 0.04) * 2, ry * 0.95); g.lineWidth = 0.04; g.beginPath(); g.moveTo(x - rx - 0.02, ey - ry * 0.1); g.lineTo(x + rx + 0.02, ey - ry * 0.15); g.stroke(); }
      if (E === "determined" || E === "angry") { g.fillStyle = S.skin; g.beginPath(); g.moveTo(x - rx - 0.04, ey - ry - 0.04); g.lineTo(x + rx + 0.04, ey - ry - 0.04); g.lineTo(x + sd * (rx + 0.04), ey - ry * 0.2); g.closePath(); g.fill(); }
      g.fillStyle = INK; };
    eye(0.5 - ex, -1); eye(0.5 + ex, 1);
    g.strokeStyle = S.brows; g.lineWidth = 0.075;
    const brow = (x, sd) => { let a = 0, dy = 0; if (E === "determined" || E === "angry") { a = 0.35 * sd; dy = 0.03; } if (E === "sad" || E === "worried") { a = -0.3 * sd; dy = -0.01; } if (E === "shock" || E === "wow") dy = -0.05; if (E === "smug") { a = sd < 0 ? 0.1 : -0.25; dy = sd < 0 ? 0.02 : -0.02; }
      g.save(); g.translate(x, ey - 0.19 + dy); g.rotate(a); g.beginPath(); g.moveTo(-0.095, 0); g.lineTo(0.095, 0); g.stroke(); g.restore(); };
    brow(0.5 - ex, -1); brow(0.5 + ex, 1);
    if (S.stache === "big") { g.fillStyle = S.stacheC || "#4a2a18"; g.beginPath(); g.moveTo(0.5, 0.6); g.quadraticCurveTo(0.7, 0.56, 0.86, 0.7); g.quadraticCurveTo(0.7, 0.66, 0.5, 0.68); g.quadraticCurveTo(0.3, 0.66, 0.14, 0.7); g.quadraticCurveTo(0.3, 0.56, 0.5, 0.6); g.closePath(); g.fill(); }
    else if (S.stache) { g.fillStyle = S.stacheC || "#4a2a18"; g.beginPath(); g.moveTo(0.3, 0.665); g.lineTo(0.7, 0.665); g.lineTo(0.64, 0.6); g.lineTo(0.36, 0.6); g.closePath(); g.fill(); }
    if (S.glasses) { g.strokeStyle = INK; g.lineWidth = 0.035; for (const x of [0.5 - ex, 0.5 + ex]) { g.beginPath(); g.roundRect(x - 0.15, ey - 0.15, 0.3, 0.28, 0.06); g.stroke(); } g.beginPath(); g.moveTo(0.5 - ex + 0.15, ey - 0.04); g.lineTo(0.5 + ex - 0.15, ey - 0.04); g.stroke(); }
    g.fillStyle = "rgba(255,110,130,.4)"; for (const x of [0.22, 0.78]) g.fillRect(x - 0.06, 0.58, 0.12, 0.05);
    g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 0.07; const my = 0.74;
    if (E === "smile" || E === "neutral") { g.beginPath(); g.moveTo(0.35, my - 0.03); g.quadraticCurveTo(0.5, my + (E === "smile" ? 0.1 : 0.005), 0.65, my - 0.03); g.stroke(); }
    else if (E === "grin" || E === "laugh" || E === "joy" || E === "wow") { const o = E === "laugh" || E === "joy" ? 0.15 : 0.11; g.beginPath(); g.moveTo(0.34, my - 0.05); g.lineTo(0.66, my - 0.05); g.quadraticCurveTo(0.64, my + o, 0.5, my + o); g.quadraticCurveTo(0.36, my + o, 0.34, my - 0.05); g.closePath(); g.fill();
      g.save(); g.clip(); g.fillStyle = "#ffffff"; g.fillRect(0.3, my - 0.06, 0.4, 0.05); g.fillStyle = "#ff6a7a"; g.beginPath(); g.ellipse(0.5, my + o, 0.08, 0.05, 0, 0, TAU); g.fill(); g.restore(); }
    else if (E === "shock") { g.beginPath(); g.ellipse(0.5, my + 0.02, 0.08, 0.1, 0, 0, TAU); g.fill(); }
    else if (E === "smug") { g.beginPath(); g.moveTo(0.37, my); g.quadraticCurveTo(0.55, my + 0.06, 0.66, my - 0.05); g.stroke(); }
    else if (E === "sad" || E === "worried") { g.beginPath(); g.moveTo(0.36, my + 0.05); g.quadraticCurveTo(0.5, my - 0.05, 0.64, my + 0.05); g.stroke(); }
    else if (E === "determined" || E === "angry") { g.beginPath(); g.moveTo(0.38, my + 0.01); g.lineTo(0.62, my - 0.01); g.stroke(); }
    else { g.beginPath(); g.moveTo(0.4, my); g.lineTo(0.6, my); g.stroke(); }
    F.tex.needsUpdate = true;
  }
  drawFace("smile");

  function pose(o = {}) {
    const t = o.t || 0, ph = o.phase ?? t * (o.run ? 12 : 8), stride = o.run ? 0.95 : o.walk ? 0.6 * o.walk : 0;
    if (o.pos) root.position.copy(o.pos); root.rotation.set(0, o.face || 0, 0); root.scale.setScalar(o.scale || 1);
    body.position.set(0, (o.jump || 0) + (stride ? Math.abs(Math.sin(ph)) * 0.08 * stride : 0) + (o.bob || 0), 0); body.rotation.set(o.lean || 0, 0, o.roll || 0);
    body.scale.set(1 + (o.squash || 0) * 0.3, 1 - (o.squash || 0), 1 + (o.squash || 0) * 0.3);
    legs.forEach((l, i) => { const sd = i ? 1 : -1; l.rotation.set(stride ? Math.sin(ph + (i ? Math.PI : 0)) * stride : (o.legs ? o.legs[i] : 0), 0, o.spread ? sd * o.spread : 0); });
    arms.forEach((a, i) => { const sd = i ? 1 : -1, ov = i ? o.armR : o.armL; const sw = stride && !o.lockArms ? -Math.sin(ph + (i ? Math.PI : 0)) * stride * 0.9 : 0;
      a.rotation.set(-(ov ? ov[0] : 0) + sw, 0, sd * (ov ? ov[1] || 0 : 0.06)); });
    neck.rotation.set(o.nod || 0, o.turn || 0, o.tilt || 0);
    hatG.visible = o.hat ?? true;
    shoeM.color.set(o.shoes || S.shoes); shoeM.emissive.set(o.shoes ? o.shoes : "#000000"); shoeM.emissiveIntensity = o.shoes ? 0.35 : 0;
    drawFace(o.expr || "smile", o.look || [0, 0], o.blink || 0);
    root.visible = o.visible ?? true; root.updateMatrixWorld(true);
    return root;
  }
  const headTop = () => { root.updateMatrixWorld(true); return neck.localToWorld(new THREE.Vector3(0, hatTop + 0.04, 0)); };
  const headC = () => { root.updateMatrixWorld(true); return neck.localToWorld(new THREE.Vector3(0, 0.42, 0)); };
  const handW = (i) => { root.updateMatrixWorld(true); return arms[i].userData.hand.getWorldPosition(new THREE.Vector3()); };
  return { group: root, spec: S, pose, headTop, headC, handW, arms, legs, neck, body, crown, hatG };
}

// the game's shopping cart (cart-rush.html line 3894: a wire basket and chassis on four wheels, the collected products in
// the basket), low-poly: a wire basket (a texel-sharp wire grid with see-through gaps), a red handle, a chassis with a
// bottom rack and four chunky caster wheels. Its front is +z; the handle is at the back (z 0), 1.0 up.
//   const c = makeCart(); c.setItems([itemMesh, ...], n); c.pose({ pos, face, t, roll, tilt })
const wireTex = (() => { let t = null; return () => { if (t) return t; const c = document.createElement("canvas"); c.width = c.height = 32; const g = c.getContext("2d"); g.clearRect(0, 0, 32, 32); g.fillStyle = "#c8d2e4"; for (let i = 0; i < 32; i += 8) { g.fillRect(i, 0, 2, 32); g.fillRect(0, i, 32, 2); }
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }; })();
export function makeCart(color = "#ff4d4d") {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const frame = lam("#9aa6bc"), red = lam(color), dark = lam("#2a2a34"), rim = lam("#e8ecf4");
  const bxm = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; body.add(o); return o; };
  // the basket: wire panels (alpha-tested grid) on five sides, a thick top rim
  const L = 1.25, Wd = 0.82, Hb = 0.58, y0 = 0.52, z0 = 0.28;
  const panel = (w, h, rx, ry, x, y, z, rep) => { const t = wireTex().clone(); t.needsUpdate = true; t.repeat.set(rep[0], rep[1]); const m = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.rotation.set(rx, ry, 0); p.position.set(x, y, z); p.castShadow = true; p.userData.noInk = true; body.add(p); };
  panel(Wd, L, -Math.PI / 2, 0, 0, y0, z0 + L / 2, [3, 5]);
  for (const sd of [-1, 1]) panel(L, Hb, 0, Math.PI / 2, sd * Wd / 2, y0 + Hb / 2, z0 + L / 2, [5, 2.4]);
  panel(Wd, Hb, 0, 0, 0, y0 + Hb / 2, z0 + L, [3, 2.4]); panel(Wd, Hb, 0, 0, 0, y0 + Hb / 2, z0, [3, 2.4]);
  for (const sd of [-1, 1]) bxm(0.06, 0.06, L + 0.06, frame, sd * Wd / 2, y0 + Hb, z0 + L / 2);
  bxm(Wd + 0.06, 0.06, 0.06, frame, 0, y0 + Hb, z0 + L); bxm(Wd + 0.06, 0.06, 0.06, frame, 0, y0 + Hb, z0);
  for (const sd of [-1, 1]) for (const zz of [z0, z0 + L]) bxm(0.06, Hb, 0.06, frame, sd * Wd / 2, y0 + Hb / 2, zz);
  // a red plastic trim strip on the front and the basket's rim corners
  bxm(Wd + 0.1, 0.12, 0.08, red, 0, y0 + Hb - 0.08, z0 + L + 0.02);
  // the handle: two arms up from the back, a red grip bar
  for (const sd of [-1, 1]) { const a = bxm(0.06, 0.5, 0.06, frame, sd * (Wd / 2 - 0.02), y0 + Hb + 0.12, z0 - 0.1); a.rotation.x = -0.35; }
  bxm(Wd + 0.14, 0.1, 0.1, red, 0, y0 + Hb + 0.34, z0 - 0.2);
  // the chassis: two long rails down to the casters, a bottom rack
  for (const sd of [-1, 1]) { const r = bxm(0.07, 0.07, L + 0.1, frame, sd * (Wd / 2 - 0.1), 0.2, z0 + L / 2 - 0.05); const up = bxm(0.06, y0 - 0.2, 0.06, frame, sd * (Wd / 2 - 0.1), (y0 + 0.2) / 2, z0 + 0.02); }
  bxm(Wd - 0.15, 0.04, L * 0.7, frame, 0, 0.24, z0 + L * 0.45);
  // four caster wheels
  const wheels = [];
  for (const sd of [-1, 1]) for (const zz of [z0 + 0.05, z0 + L - 0.1]) { const g = new THREE.Group(); g.position.set(sd * (Wd / 2 - 0.1), 0.11, zz); body.add(g);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 7), dark); w.rotation.z = Math.PI / 2; w.castShadow = true; g.add(w); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.09, 6), rim); h.rotation.z = Math.PI / 2; g.add(h); wheels.push(w); }
  // the products in the basket
  const goods = new THREE.Group(); goods.position.set(0, y0 + 0.02, z0 + L / 2); body.add(goods);
  const slots = []; for (let i = 0; i < 16; i++) { const cx = (i % 3 - 1) * 0.24, cz = ((Math.floor(i / 3) % 4) - 1.5) * 0.27, cy = Math.floor(i / 12) * 0.28 + (i % 2) * 0.03; slots.push([cx, cy, cz]); }
  let kids = [];
  function setItems(list, n = list.length) { if (list !== kids) { goods.clear(); kids = list; list.forEach((m, i) => { const [x, y, z] = slots[i % slots.length]; m.position.set(x, y, z); m.rotation.y = i * 1.3; m.scale.setScalar(0.72); goods.add(m); }); }
    kids.forEach((m, i) => (m.visible = i < n)); }
  function pose(o = {}) { if (o.pos) root.position.copy(o.pos); root.rotation.set(0, o.face || 0, 0); body.rotation.set(o.tilt || 0, 0, o.roll || 0); body.position.y = o.lift || 0;
    const sp = (o.t || 0) * (o.spin ?? 0); wheels.forEach((w) => (w.rotation.x = sp)); root.visible = o.visible ?? true; root.updateMatrixWorld(true); return root; }
  return { group: root, body, goods, setItems, pose, handle: () => body.localToWorld(new THREE.Vector3(0, y0 + Hb + 0.34, z0 - 0.2)) };
}
function lerp(a, b, k) { return a + (b - a) * k; }
