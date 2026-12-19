// PET LAB's low-poly people (an original design for this film): early-2000s console style, a few hundred flat-shaded
// facets each. A chunky chamfered-box head with a small low-res face texture (NearestFilter: eyes, brows, a mouth that
// changes with the story), a tapered six-sided torso, tapered limbs, mitten hands with a separate thumb block, chunky
// shoes, and faceted hair, caps, a crown and headphones. Same pose() API as the film's earlier rig.
//   const a = makeLowpoly(spec); a.pose({ pos, face (radians, 0 = looking down +z), walk, run, armL, armR, jump, expr, ... })
import * as THREE from "three";
import { cbox, prism, cone, lam, mesh, pixDecal } from "./lp.js";

const TAU = Math.PI * 2, INK = "#1d1b1f";
const std = (color) => lam(color);
const lighten = (hex, k) => { const c = new THREE.Color(hex); c.lerp(new THREE.Color("#ffffff"), k); return c; };
const hex6 = (n, mat, rt, rb, h, x, y, z, zs = 1) => { const m = prism(rt, rb, h, n, mat, x, y, z); m.geometry.rotateY(Math.PI / n); m.scale.z = zs; return m; };

export const AV = { legH: 0.8, torsoH: 0.8, head: 0.64 };

// spec: { name, skin, shirt, pants, shoes, hair ('short'|'fringe'|'long'|'pony'|'none'), hairC, hat ('cap'|'crown'|'none'), hatC, phones, decal ('stripes'|'star'|'num'|'none'), decC, num }
export function makeLowpoly(spec = {}) {
  const S = { skin: "#ffd9a8", shirt: "#ff4d4d", pants: "#2f5fd0", shoes: "#2a2a34", hair: "short", hairC: "#4a2a18", hat: "none", hatC: "#ff4d4d", decal: "none", decC: "#ffffff", brows: INK, ...spec };
  const { legH, torsoH, head } = AV, TZ = 0.62;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skinM = lam(S.skin, { emissive: S.skin, emissiveIntensity: 0.2 }), shirtM = std(S.shirt), pantsM = std(S.pants), shoeM = std(S.shoes), handM = lam(lighten(S.skin, 0.08), { emissive: S.skin, emissiveIntensity: 0.16 }), soleM = std("#f4f0e6");
  // legs on hip pivots: a tapered six-sided leg, a cuff, a chunky shoe with a pale sole
  const legs = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * 0.15, legH, 0); body.add(p);
    p.add(hex6(6, pantsM, 0.15, 0.115, legH - 0.12, 0, -(legH - 0.12) / 2, 0));
    p.add(cbox(0.27, 0.15, 0.4, shoeM, 0, -legH + 0.11, 0.06, 0.3)); p.add(cbox(0.29, 0.06, 0.42, soleM, 0, -legH + 0.03, 0.06, 0.3)); return p; });
  // torso: a tapered six-sided shirt over a pants block
  const rT = 0.37, rB = 0.3;
  const torso = hex6(6, shirtM, rT, rB, torsoH - 0.1, 0, legH + 0.1 + (torsoH - 0.1) / 2, 0, TZ); body.add(torso);
  body.add(hex6(6, pantsM, rB + 0.01, rB - 0.01, 0.2, 0, legH + 0.06, 0, TZ));
  const frontZ = (r) => r * Math.cos(Math.PI / 6) * TZ;
  if (S.decal === "stripes") for (const y of [0.3, 0.52]) { const rr = rB + (rT - rB) * ((y - 0.1) / (torsoH - 0.1)); body.add(hex6(6, std(S.decC), rr + 0.012, rr + 0.008, 0.08, 0, legH + y, 0, TZ)); }
  if (S.decal === "star" || S.decal === "num") { const d = pixDecal(0.34, 0.34, 120); const g = d.g, w = d.c.width, h = d.c.height; g.translate(w / 2, h / 2);
      if (S.decal === "star") { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 0.42 : 1) * w * 0.44; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = S.decC; g.fill(); g.lineWidth = Math.max(2, w * 0.07); g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
      else { g.font = `400 ${w * 0.8}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = Math.max(2, w * 0.09); g.strokeStyle = INK; g.lineJoin = "round"; g.strokeText(String(S.num ?? 1), 0, w * 0.04); g.fillStyle = S.decC; g.fillText(String(S.num ?? 1), 0, w * 0.04); }
      d.tex.needsUpdate = true; const y = 0.5, rr = rB + (rT - rB) * ((y - 0.1) / (torsoH - 0.1)); d.mesh.position.set(0, legH + y, frontZ(rr) + 0.006); d.mesh.rotation.x = Math.atan2((rT - rB) * Math.cos(Math.PI / 6) * TZ, torsoH - 0.1); body.add(d.mesh); }
  // arms on shoulder pivots: a sleeve, a forearm, a mitten hand with a thumb block
  const arms = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * (rT + 0.06), legH + torsoH - 0.1, 0); body.add(p);
    p.add(cbox(0.24, 0.2, 0.24, shirtM, 0, -0.02, 0, 0.3));
    p.add(hex6(6, S.sleeve === "skin" ? skinM : shirtM, 0.11, 0.095, 0.36, 0, -0.2, 0));
    p.add(hex6(6, skinM, 0.09, 0.08, 0.26, 0, -0.5, 0));
    const hand = cbox(0.17, 0.19, 0.14, handM, 0, -0.71, 0, 0.3); p.add(hand); p.add(cbox(0.07, 0.11, 0.07, handM, -sd * 0.1, -0.66, 0.04, 0.3)); p.userData.hand = hand; return p; });
  // the head on a neck pivot
  const neck = new THREE.Group(); neck.position.set(0, legH + torsoH, 0); body.add(neck);
  neck.add(hex6(6, skinM, 0.1, 0.11, 0.12, 0, 0.02, 0));
  const hw = head * 0.94, hd = head * 0.9;
  const headM = cbox(hw, head, hd, skinM, 0, head / 2 + 0.06, 0, 0.16); neck.add(headM);
  const HY = 0.06;   // the head sits a little above the neck pivot
  { const nose = cbox(0.1, 0.11, 0.09, lam(new THREE.Color(S.skin).multiplyScalar(0.9), { emissive: S.skin, emissiveIntensity: 0.14 }), 0, HY + head * 0.5, hd / 2 + 0.035, 0.3); nose.userData.noInk = true; neck.add(nose); }
  for (const sd of [-1, 1]) neck.add(cbox(0.07, 0.14, 0.1, skinM, sd * (hw / 2 + 0.02), HY + head * 0.48, 0, 0.3));
  // hair
  if (S.hair !== "none") { const hM = std(S.hairC);
    neck.add(cbox(hw + 0.06, 0.2, hd + 0.06, hM, 0, HY + head - 0.04, -0.005, 0.3)); neck.add(cbox(hw + 0.05, head * 0.66, 0.12, hM, 0, HY + head * 0.62, -hd / 2 - 0.02, 0.3));
    if (S.hair === "fringe" || S.hair === "short") { const f = cbox(hw * 0.74, 0.12, 0.08, hM, -0.06, HY + head - 0.15, hd / 2 + 0.01, 0.3); f.rotation.z = 0.08; neck.add(f); }
    if (S.hair === "long") for (const sd of [-1, 1]) neck.add(cbox(0.1, head * 0.85, hd * 0.7, hM, sd * (hw / 2 + 0.04), HY + head * 0.5, -0.08, 0.3));
    if (S.hair === "pony") { const t = cone(0.12, 0.5, 5, hM, 0, HY + head * 0.36, -hd / 2 - 0.16); t.rotation.x = Math.PI + 0.35; neck.add(t); neck.add(cbox(0.13, 0.1, 0.1, std(S.hatC || "#ff4d8d"), 0, HY + head * 0.58, -hd / 2 - 0.08, 0.3)); } }
  // hats
  const hatG = new THREE.Group(); neck.add(hatG);
  if (S.hat === "cap") { const m = std(S.hatC); const dome = mesh(new THREE.SphereGeometry(hw * 0.58, 8, 3, 0, TAU, 0, Math.PI / 2), m, 0, HY + head - 0.1, -0.01); dome.scale.set(1, 0.72, hd / hw); hatG.add(dome);
    hatG.add(cbox(hw * 0.8, 0.05, 0.34, m, 0, HY + head - 0.08, hd / 2 + 0.12, 0.3)); hatG.add(cbox(0.1, 0.06, 0.1, std("#ffffff"), 0, HY + head + 0.14, 0, 0.3)); }
  let crown = null;
  { crown = new THREE.Group(); const gM = lam("#ffcf2a", { emissive: "#6a4a00", emissiveIntensity: 0.3 }); crown.add(hex6(8, gM, hw * 0.45, hw * 0.45, 0.14, 0, HY + head + 0.07, 0));
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; crown.add(cone(0.06, 0.18, 4, gM, Math.sin(a) * hw * 0.4, HY + head + 0.23, Math.cos(a) * hw * 0.4)); }
    crown.add(cbox(0.1, 0.09, 0.04, lam("#ff3b5c"), 0, HY + head + 0.08, hw * 0.44, 0.3)); crown.visible = S.hat === "crown"; neck.add(crown); }
  if (S.phones) { const m = std(S.phonesC || "#2a2a34"); const band = mesh(new THREE.TorusGeometry(hw * 0.56, 0.035, 4, 9, Math.PI), m, 0, HY + head * 0.5, 0); band.scale.y = 1.05; neck.add(band);
    for (const sd of [-1, 1]) { const cup = prism(0.12, 0.12, 0.1, 7, std(S.hatC || "#ff4d4d"), sd * (hw / 2 + 0.06), HY + head * 0.5, 0); cup.rotation.z = Math.PI / 2; neck.add(cup); } }
  // the face: a small canvas on the head's front facet, redrawn only when the expression changes
  const F = pixDecal(hw * 0.9, head * 0.9, 100); F.mesh.position.set(0, HY + head / 2, hd / 2 + 0.004); neck.add(F.mesh);
  let faceKey = "";
  function drawFace(expr, look = [0, 0], blink = 0) {
    const key = `${expr}|${look[0].toFixed(2)}|${look[1].toFixed(2)}|${blink > 0.5 ? 1 : 0}`; if (key === faceKey) return; faceKey = key;
    const g = F.g, w = F.c.width, h = F.c.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(w, 0, 0, h, 0, 0);
    g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.fillStyle = INK;
    const E = expr || "smile", lx = look[0] * 0.035, ly = look[1] * 0.035, ey = 0.4, ex = 0.21;
    const eye = (x, sd) => {
      if (blink > 0.5 || E === "laugh" || E === "joy") { g.lineWidth = 0.07; g.beginPath(); g.moveTo(x - 0.09, ey + 0.035); g.quadraticCurveTo(x, ey - 0.085, x + 0.09, ey + 0.035); g.stroke(); return; }
      if (E === "smug") { g.beginPath(); g.ellipse(x + lx, ey + 0.025 + ly, 0.08, 0.058, 0, 0, TAU); g.fill(); g.lineWidth = 0.05; g.beginPath(); g.moveTo(x - 0.1, ey - 0.01); g.lineTo(x + 0.1, ey - 0.025); g.stroke(); return; }
      const big = E === "shock" || E === "wow", rx = big ? 0.1 : 0.082, ry = big ? 0.13 : 0.112;
      g.beginPath(); g.ellipse(x + lx, ey + ly, rx, ry, 0, 0, TAU); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + lx - rx * 0.3, ey + ly - ry * 0.38, rx * 0.36, 0, TAU); g.fill(); g.fillStyle = INK;
      if (E === "wow") { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + lx + rx * 0.3, ey + ly + ry * 0.3, rx * 0.18, 0, TAU); g.fill(); g.fillStyle = INK; } };
    eye(0.5 - ex, -1); eye(0.5 + ex, 1);
    // brows
    g.strokeStyle = S.brows; g.lineWidth = 0.06;
    const brow = (x, sd) => { let a = 0, dy = 0; if (E === "determined" || E === "angry") { a = 0.35 * sd; dy = 0.02; } if (E === "sad" || E === "worried") { a = -0.3 * sd; dy = -0.01; } if (E === "shock" || E === "wow") dy = -0.06; if (E === "smug") { a = sd < 0 ? 0.1 : -0.25; dy = sd < 0 ? 0.01 : -0.03; }
      g.save(); g.translate(x, ey - 0.19 + dy); g.rotate(a); g.beginPath(); g.moveTo(-0.09, 0); g.lineTo(0.09, 0); g.stroke(); g.restore(); };
    brow(0.5 - ex, -1); brow(0.5 + ex, 1);
    // cheeks
    g.fillStyle = "rgba(255,100,120,.5)"; for (const x of [0.18, 0.82]) { g.beginPath(); g.ellipse(x, 0.58, 0.07, 0.04, 0, 0, TAU); g.fill(); }
    // mouth
    g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 0.05; const my = 0.7; g.save(); g.translate(0.5, my); g.scale(1.25, 1.15); g.translate(-0.5, -my);
    if (E === "smile" || E === "neutral") { g.beginPath(); g.moveTo(0.38, my - 0.02); g.quadraticCurveTo(0.5, my + (E === "smile" ? 0.08 : 0.01), 0.62, my - 0.02); g.stroke(); }
    else if (E === "grin" || E === "laugh" || E === "joy" || E === "wow") { const o = E === "laugh" || E === "joy" ? 0.15 : 0.11; g.beginPath(); g.moveTo(0.34, my - 0.04); g.lineTo(0.66, my - 0.04); g.quadraticCurveTo(0.64, my + o, 0.5, my + o); g.quadraticCurveTo(0.36, my + o, 0.34, my - 0.04); g.closePath(); g.fill();
      g.save(); g.clip(); g.fillStyle = "#ffffff"; g.fillRect(0.3, my - 0.05, 0.4, 0.045); g.fillStyle = "#ff6a7a"; g.beginPath(); g.ellipse(0.5, my + o, 0.08, 0.05, 0, 0, TAU); g.fill(); g.restore(); }
    else if (E === "shock") { g.beginPath(); g.ellipse(0.5, my + 0.03, 0.06, 0.08, 0, 0, TAU); g.fill(); }
    else if (E === "smug") { g.beginPath(); g.moveTo(0.4, my); g.quadraticCurveTo(0.55, my + 0.05, 0.64, my - 0.04); g.stroke(); }
    else if (E === "sad" || E === "worried") { g.beginPath(); g.moveTo(0.39, my + 0.04); g.quadraticCurveTo(0.5, my - 0.04, 0.61, my + 0.04); g.stroke(); }
    else if (E === "determined" || E === "angry") { g.beginPath(); g.moveTo(0.4, my + 0.01); g.lineTo(0.6, my - 0.01); g.stroke(); }
    else { g.beginPath(); g.moveTo(0.4, my); g.lineTo(0.6, my); g.stroke(); }
    g.restore(); F.tex.needsUpdate = true;
  }
  drawFace("smile");

  // pose: everything optional
  function pose(o = {}) {
    const t = o.t || 0, ph = o.phase ?? t * (o.run ? 12 : 8), stride = o.run ? 0.95 : o.walk ? 0.6 * o.walk : 0;
    if (o.pos) root.position.copy(o.pos); root.rotation.set(0, o.face || 0, 0); root.scale.setScalar(o.scale || 1);
    body.position.set(0, (o.jump || 0) + (stride ? Math.abs(Math.sin(ph)) * 0.08 * stride : 0) + (o.bob || 0), 0); body.rotation.set(o.lean || 0, 0, o.roll || 0);
    body.scale.set(1 + (o.squash || 0) * 0.3, 1 - (o.squash || 0), 1 + (o.squash || 0) * 0.3);
    legs.forEach((l, i) => { const sd = i ? 1 : -1; l.rotation.set(stride ? Math.sin(ph + (i ? Math.PI : 0)) * stride : (o.legs ? o.legs[i] : 0), 0, o.spread ? sd * o.spread : 0); });
    arms.forEach((a, i) => { const sd = i ? 1 : -1, ov = i ? o.armR : o.armL; const sw = stride ? -Math.sin(ph + (i ? Math.PI : 0)) * stride * 0.9 : 0;
      a.rotation.set(-(ov ? ov[0] : 0) + sw, 0, sd * (ov ? ov[1] || 0 : 0.04)); });
    neck.rotation.set(o.nod || 0, o.turn || 0, o.tilt || 0);
    crown.visible = o.crown ?? S.hat === "crown"; hatG.visible = !(o.crown && S.hat !== "crown") && (o.hat ?? true);
    { const sm = shoeM.userData.toon || shoeM; sm.color.set(o.shoes || S.shoes); sm.emissive.set(o.shoes ? o.shoes : "#000000"); sm.emissiveIntensity = o.shoes ? 0.35 : 0; }
    drawFace(o.expr || "smile", o.look || [0, 0], o.blink || 0);
    root.visible = o.visible ?? true; root.updateMatrixWorld(true);
    return root;
  }
  const headTop = () => { root.updateMatrixWorld(true); return neck.localToWorld(new THREE.Vector3(0, HY + head + (S.hat === "cap" ? 0.12 : 0.06), 0)); };
  const headC = () => { root.updateMatrixWorld(true); return neck.localToWorld(new THREE.Vector3(0, HY + head / 2, 0)); };
  const handW = (i) => { root.updateMatrixWorld(true); return arms[i].userData.hand.getWorldPosition(new THREE.Vector3()); };
  return { group: root, spec: S, pose, headTop, headC, handW, arms, legs, neck, body };
}
