// LAST WAVE's blocky figures (an original design for this film, not any game's): a cube head a little wider than the torso,
// a box torso, two box arms and two box legs, each its own box on a shoulder or hip pivot so they swing, chunky and
// readable. A flat drawn face on the head's front (thick ink eyes, little brows, a mouth that changes with the story),
// flat colour clothes with simple decals, blocky accessories (wizard hat, cap, crown, helmet, headphones, hair blocks),
// lighter skin cubes for hands. The same rig makes the monsters of Tower Siege's first world (goblins with pointy ears,
// orc brutes with tusks, the Ogre King with his crown, cape, belly and big club) and the barracks' soldiers (helmet and
// a short wooden sword). Every box is a lit standard material, so the set's cel shading gives it toon light and ink.
//   const a = makeBlocky(spec); a.pose({ pos, face (radians, 0 = looking down +z), walk, run, armL, armR, jump, expr, ... })
import * as THREE from "three";

const TAU = Math.PI * 2, INK = "#1d1b1f";
const std = (color, rough = 0.62) => new THREE.MeshStandardMaterial({ color, roughness: rough });
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
const lighten = (hex, k) => { const c = new THREE.Color(hex); c.lerp(new THREE.Color("#ffffff"), k); return c; };

// the same soft toon ramp the clean look gives the world (celshade.js smoothRamp), for the drawn face and the decals
let ramp = null;
function softRamp() {
  if (ramp) return ramp; const N = 64, d = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) { const x = i / (N - 1), k = Math.min(1, Math.max(0, (x - 0.4) / 0.26)), s = k * k * (3 - 2 * k), v = Math.round(255 * (0.46 + 0.5 * s + 0.04 * Math.max(0, (x - 0.75) / 0.25))); d.set([v, v, v, 255], i * 4); }
  ramp = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true; return ramp;
}
// a decal: a canvas drawn once, on a plane just off a box face (toon lit, cut out, no outline)
function decal(w, h, px, draw) {
  const c = document.createElement("canvas"); c.width = Math.round(w * px); c.height = Math.round(h * px); const g = c.getContext("2d"); draw(g, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshToonMaterial({ map: t, gradientMap: softRamp(), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.userData.noInk = true; p.receiveShadow = true; return { mesh: p, g, c, tex: t };
}

export const AV = { legH: 0.8, legW: 0.32, torsoW: 0.66, torsoH: 0.8, torsoD: 0.36, armW: 0.3, armH: 0.8, head: 0.72 };

// spec: { name, skin, shirt, pants, shoes, hair, hairC, hat ('chef'|'cap'|'crown'|'none'), hatC, phones, decal ('stripes'|'star'|'num'|'apron'|'none'), decC, num, girl }
export function makeBlocky(spec = {}) {
  const S = { skin: "#ffd9a8", shirt: "#ff4d4d", pants: "#2f5fd0", shoes: "#2a2a34", hair: "short", hairC: "#4a2a18", hat: "none", hatC: "#ff4d4d", decal: "none", decC: "#ffffff", brows: INK, ...spec };
  const { legH, legW, torsoW, torsoH, torsoD, armW, armH, head } = AV;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.userData.blocky = true;
  const skinM = std(S.skin), shirtM = std(S.shirt), pantsM = std(S.pants), shoeM = std(S.shoes), handM = std(lighten(S.skin, 0.12));
  // legs on hip pivots
  const legs = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * (legW / 2 + 0.005), legH, 0); body.add(p);
    p.add(box(legW, legH - 0.16, torsoD * 0.94, pantsM, 0, -(legH - 0.16) / 2, 0)); p.add(box(legW + 0.02, 0.16, torsoD * 0.94 + 0.06, shoeM, 0, -legH + 0.08, 0.03)); return p; });
  // torso (with a belt line where the pants meet the shirt)
  const torso = box(torsoW, torsoH, torsoD, shirtM, 0, legH + torsoH / 2, 0); body.add(torso);
  body.add(box(torsoW + 0.01, 0.1, torsoD + 0.01, pantsM, 0, legH + 0.05, 0));
  // decals on the shirt front
  if (S.decal === "stripes") for (const y of [0.18, 0.42]) body.add(box(torsoW + 0.012, 0.09, torsoD + 0.012, std(S.decC), 0, legH + y + 0.1, 0));
  if (S.decal === "apron") { body.add(box(torsoW * 0.78, torsoH * 0.82, 0.04, std(S.decC), 0, legH + torsoH * 0.45, torsoD / 2 + 0.02)); }
  if (S.decal === "star" || S.decal === "num") { const d = decal(0.44, 0.44, 256, (g, w, h) => { g.translate(w / 2, h / 2);
      if (S.decal === "star") { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 0.42 : 1) * w * 0.44; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = S.decC; g.fill(); g.lineWidth = w * 0.06; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
      else { g.font = `400 ${w * 0.8}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = w * 0.08; g.strokeStyle = INK; g.lineJoin = "round"; g.strokeText(String(S.num ?? 1), 0, w * 0.04); g.fillStyle = S.decC; g.fillText(String(S.num ?? 1), 0, w * 0.04); } });
    d.mesh.position.set(0, legH + torsoH * 0.56, torsoD / 2 + 0.004); body.add(d.mesh); }
  // arms on shoulder pivots: a sleeve box and a lighter hand cube at the end
  const arms = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * (torsoW / 2 + armW / 2 + 0.01), legH + torsoH - 0.1, 0); body.add(p);
    p.add(box(armW, armH - 0.2, torsoD * 0.9, S.sleeve === "skin" ? skinM : shirtM, 0, -(armH - 0.2) / 2 + 0.1, 0));
    if (S.sleeve !== "skin") p.add(box(armW + 0.02, 0.07, torsoD * 0.9 + 0.02, std(lighten(S.shirt, 0.35)), 0, -armH + 0.2 + 0.1 + 0.035, 0));
    const hand = box(armW * 0.94, 0.2, torsoD * 0.84, handM, 0, -armH + 0.1 + 0.1, 0); p.add(hand); p.userData.hand = hand; return p; });
  // the head on a neck pivot
  const neck = new THREE.Group(); neck.position.set(0, legH + torsoH, 0); body.add(neck);
  const headM = box(head, head, head, skinM, 0, head / 2, 0); neck.add(headM);
  // hair blocks (a cap of hair on top and the back, a fringe), girls get side blocks / a ponytail block
  if (S.hair !== "none" && S.hat !== "chef") { const hM = std(S.hairC); neck.add(box(head + 0.05, 0.16, head + 0.05, hM, 0, head - 0.05, 0)); neck.add(box(head + 0.05, head * 0.7, 0.1, hM, 0, head * 0.62, -head / 2 - 0.02));
    if (S.hair === "fringe" || S.hair === "short") neck.add(box(head * 0.7, 0.11, 0.06, hM, -0.08, head - 0.16, head / 2 + 0.02));
    if (S.hair === "long") for (const sd of [-1, 1]) neck.add(box(0.1, head * 0.85, head * 0.7, hM, sd * (head / 2 + 0.03), head * 0.52, -0.08));
    if (S.hair === "pony") neck.add(box(0.2, 0.42, 0.16, hM, 0, head * 0.4, -head / 2 - 0.12)); }
  else if (S.hat === "chef" && S.hair !== "none") { const hM = std(S.hairC); neck.add(box(head + 0.05, head * 0.5, 0.1, hM, 0, head * 0.6, -head / 2 - 0.02)); }
  // hats
  const hatG = new THREE.Group(); neck.add(hatG);
  if (S.hat === "chef") { const w = std("#fbfbf6", 0.7); hatG.add(box(head + 0.06, 0.18, head + 0.06, w, 0, head + 0.05, 0)); hatG.add(box(head * 0.98, 0.34, head * 0.98, w, 0, head + 0.3, 0)); hatG.add(box(head * 1.14, 0.22, head * 1.14, w, 0, head + 0.56, 0)); }
  if (S.hat === "cap") { const m = std(S.hatC); hatG.add(box(head + 0.07, 0.2, head + 0.07, m, 0, head + 0.02, 0)); hatG.add(box(head * 0.8, 0.06, 0.34, m, 0, head - 0.06, head / 2 + 0.17)); hatG.add(box(0.16, 0.06, 0.16, std("#ffffff"), 0, head + 0.15, 0)); }
  let crown = null;
  { crown = new THREE.Group(); const gM = new THREE.MeshStandardMaterial({ color: "#ffcf2a", roughness: 0.3, metalness: 0.35 }); crown.add(box(head * 0.86, 0.14, head * 0.86, gM, 0, head + 0.07, 0));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1], [-1, 0], [1, 0]]) crown.add(box(0.12, 0.16, 0.12, gM, x * head * 0.37, head + 0.22, z * head * 0.37));
    crown.add(box(0.12, 0.1, 0.03, std("#ff3b5c", 0.3), 0, head + 0.08, head * 0.43 + 0.01)); crown.visible = S.hat === "crown"; neck.add(crown); }
  if (S.phones) { const m = std(S.phonesC || "#2a2a34"); neck.add(box(head + 0.14, 0.08, 0.12, m, 0, head + 0.02, 0)); for (const sd of [-1, 1]) neck.add(box(0.1, 0.26, 0.26, std(S.hatC || "#ff4d4d"), sd * (head / 2 + 0.06), head * 0.5, 0)); }
  // wizard hat: a wide brim and a stepped cone, a gold band with a star block
  if (S.hat === "wizard") { const m = std(S.hatC), b = std(S.hatB || "#ffd23f"); hatG.add(box(head * 1.36, 0.08, head * 1.36, m, 0, head + 0.02, 0)); hatG.add(box(head * 0.9, 0.24, head * 0.9, m, 0, head + 0.17, 0));
    hatG.add(box(head * 0.92, 0.08, head * 0.92, b, 0, head + 0.1, 0)); hatG.add(box(head * 0.64, 0.24, head * 0.64, m, 0, head + 0.4, 0)); hatG.add(box(head * 0.4, 0.22, head * 0.4, m, 0.04, head + 0.62, -0.02)); hatG.add(box(head * 0.2, 0.2, head * 0.2, m, 0.09, head + 0.82, -0.05));
    hatG.add(box(0.14, 0.14, 0.04, b, 0.18, head + 0.17, head * 0.45 + 0.01)); }
  // helmet: a steel box over the top half of the head, a nose guard, a coloured plume
  if (S.hat === "helmet") { const m = new THREE.MeshStandardMaterial({ color: S.hatC || "#b8c0cc", roughness: 0.35, metalness: 0.45 }); hatG.add(box(head + 0.08, 0.3, head + 0.08, m, 0, head - 0.05, 0)); hatG.add(box(head + 0.08, head * 0.5, 0.1, m, 0, head * 0.62, -head / 2 - 0.02));
    hatG.add(box(0.1, 0.24, 0.05, m, 0, head * 0.72, head / 2 + 0.03)); hatG.add(box(0.12, 0.2, head * 0.7, std(S.plume || "#ff4d4d"), 0, head + 0.2, -0.04)); }
  // goblin / orc ears (pointy blocks out to the sides) and tusks (white blocks at the mouth's corners)
  if (S.ears) for (const sd of [-1, 1]) { const e = box(0.3, 0.16, 0.12, skinM, sd * (head / 2 + 0.13), head * 0.55, 0); e.rotation.z = sd * 0.35; neck.add(e); neck.add(box(0.14, 0.1, 0.1, skinM, sd * (head / 2 + 0.3), head * 0.64, 0)); }
  if (S.tusks) for (const sd of [-1, 1]) neck.add(box(0.08, 0.14, 0.06, std("#fff8e6", 0.5), sd * 0.15, head * 0.2, head / 2 + 0.03));
  // a big round belly block on the torso front, a cape hanging from the shoulders
  if (S.belly) body.add(box(torsoW * 0.86, torsoH * 0.62, 0.16, std(S.bellyC || S.shirt), 0, legH + torsoH * 0.36, torsoD / 2 + 0.06));
  if (S.cape) { const c = box(torsoW + 0.12, torsoH + legH * 0.6, 0.06, std(S.cape), 0, legH + torsoH - (torsoH + legH * 0.6) / 2, -torsoD / 2 - 0.05); c.rotation.x = 0.08; body.add(c); }
  // something in the right hand: a big club, a short wooden sword, a bow, a magic staff
  if (S.prop) { const pr = new THREE.Group(), hy = -armH + 0.2; arms[1].add(pr); pr.position.set(0, hy, 0.12);
    if (S.prop === "club") { const w = std("#8a5a32"), w2 = std("#6f4526"); pr.add(box(0.14, 0.14, 0.9, w, 0, 0, 0.3)); pr.add(box(0.34, 0.34, 0.6, w2, 0, 0, 0.9)); for (const [x, y, z] of [[0.18, 0.1, 0.8], [-0.18, -0.08, 1.0], [0.06, 0.19, 1.05]]) pr.add(box(0.08, 0.08, 0.08, std("#c9c2b4"), x, y, z)); }
    if (S.prop === "sword") { pr.add(box(0.08, 0.08, 0.18, std("#5a3a22"), 0, 0, 0.02)); pr.add(box(0.26, 0.06, 0.06, std("#ffd23f", 0.4), 0, 0, 0.13)); pr.add(box(0.1, 0.04, 0.5, std("#c8b08a"), 0, 0, 0.42)); }
    if (S.prop === "bow") { const w = std("#8a5a32"); pr.add(box(0.06, 0.06, 0.2, w, 0, 0, 0)); for (const sd of [-1, 1]) { const l = box(0.06, 0.4, 0.06, w, 0, sd * 0.22, 0.06); l.rotation.x = sd * 0.35; pr.add(l); } pr.add(box(0.015, 0.8, 0.015, std("#f4f0e6"), 0, 0, -0.03)); }
    if (S.prop === "staff") { pr.add(box(0.08, 0.08, 1.1, std("#7a4a2a"), 0, 0, 0.2)); const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshStandardMaterial({ color: S.gem || "#c07cff", emissive: S.gem || "#c07cff", emissiveIntensity: 0.6 })); gem.position.set(0, 0, 0.82); pr.add(gem); }
    if (S.propScale) pr.scale.setScalar(S.propScale); }
  // the face: a canvas on the head's front, redrawn only when the expression changes
  const F = decal(head, head, 320, () => {}); F.mesh.position.set(0, head / 2, head / 2 + 0.003); neck.add(F.mesh);
  let faceKey = "", tinted = false; const _tc = new THREE.Color();
  function drawFace(expr, look = [0, 0], blink = 0) {
    const key = `${expr}|${look[0].toFixed(2)}|${look[1].toFixed(2)}|${blink > 0.5 ? 1 : 0}`; if (key === faceKey) return; faceKey = key;
    const g = F.g, w = F.c.width, h = F.c.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(w, 0, 0, h, 0, 0);
    g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.fillStyle = INK;
    const E = expr || "smile", lx = look[0] * 0.03, ly = look[1] * 0.03, ey = 0.43, ex = 0.2;
    const eye = (x, sd) => {
      if (blink > 0.5 || E === "laugh" || E === "joy") { g.lineWidth = 0.05; g.beginPath(); g.moveTo(x - 0.075, ey + 0.03); g.quadraticCurveTo(x, ey - 0.07, x + 0.075, ey + 0.03); g.stroke(); return; }
      if (E === "dizzy") { g.lineWidth = 0.045; g.beginPath(); g.moveTo(x - 0.06, ey - 0.06); g.lineTo(x + 0.06, ey + 0.06); g.moveTo(x + 0.06, ey - 0.06); g.lineTo(x - 0.06, ey + 0.06); g.stroke(); return; }
      if (E === "smug") { g.beginPath(); g.ellipse(x + lx, ey + 0.02 + ly, 0.06, 0.045, 0, 0, TAU); g.fill(); g.lineWidth = 0.035; g.beginPath(); g.moveTo(x - 0.09, ey - 0.01); g.lineTo(x + 0.09, ey - 0.02); g.stroke(); return; }
      const big = E === "shock" || E === "wow", rx = big ? 0.075 : 0.058, ry = big ? 0.1 : 0.082;
      g.beginPath(); g.ellipse(x + lx, ey + ly, rx, ry, 0, 0, TAU); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + lx - rx * 0.3, ey + ly - ry * 0.38, rx * 0.36, 0, TAU); g.fill(); g.fillStyle = INK;
      if (E === "wow") { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + lx + rx * 0.3, ey + ly + ry * 0.3, rx * 0.18, 0, TAU); g.fill(); g.fillStyle = INK; } };
    eye(0.5 - ex, -1); eye(0.5 + ex, 1);
    // brows
    g.strokeStyle = S.brows; g.lineWidth = 0.042;
    const brow = (x, sd) => { let a = 0, dy = 0; if (E === "determined" || E === "angry" || E === "roar") { a = 0.35 * sd; dy = 0.02; } if (E === "sad" || E === "worried") { a = -0.3 * sd; dy = -0.01; } if (E === "shock" || E === "wow") dy = -0.06; if (E === "smug") { a = sd < 0 ? 0.1 : -0.25; dy = sd < 0 ? 0.01 : -0.03; }
      g.save(); g.translate(x, ey - 0.15 + dy); g.rotate(a); g.beginPath(); g.moveTo(-0.07, 0); g.lineTo(0.07, 0); g.stroke(); g.restore(); };
    brow(0.5 - ex, -1); brow(0.5 + ex, 1);
    // cheeks
    g.fillStyle = "rgba(255,110,130,.38)"; for (const x of [0.2, 0.8]) { g.beginPath(); g.ellipse(x, 0.6, 0.06, 0.035, 0, 0, TAU); g.fill(); }
    // mouth
    g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 0.042; const my = 0.68;
    if (E === "smile" || E === "neutral") { g.beginPath(); g.moveTo(0.38, my - 0.02); g.quadraticCurveTo(0.5, my + (E === "smile" ? 0.08 : 0.01), 0.62, my - 0.02); g.stroke(); }
    else if (E === "grin" || E === "laugh" || E === "joy" || E === "wow") { const o = E === "laugh" || E === "joy" ? 0.15 : 0.11; g.beginPath(); g.moveTo(0.34, my - 0.04); g.lineTo(0.66, my - 0.04); g.quadraticCurveTo(0.64, my + o, 0.5, my + o); g.quadraticCurveTo(0.36, my + o, 0.34, my - 0.04); g.closePath(); g.fill();
      g.save(); g.clip(); g.fillStyle = "#ffffff"; g.fillRect(0.3, my - 0.05, 0.4, 0.045); g.fillStyle = "#ff6a7a"; g.beginPath(); g.ellipse(0.5, my + o, 0.08, 0.05, 0, 0, TAU); g.fill(); g.restore(); }
    else if (E === "roar") { g.beginPath(); g.moveTo(0.33, my - 0.05); g.lineTo(0.67, my - 0.05); g.lineTo(0.62, my + 0.13); g.lineTo(0.38, my + 0.13); g.closePath(); g.fill(); g.fillStyle = "#ffffff"; g.fillRect(0.36, my - 0.05, 0.05, 0.05); g.fillRect(0.59, my - 0.05, 0.05, 0.05); g.fillStyle = INK; }
    else if (E === "dizzy") { g.beginPath(); g.moveTo(0.38, my + 0.02); g.quadraticCurveTo(0.44, my - 0.04, 0.5, my + 0.02); g.quadraticCurveTo(0.56, my + 0.08, 0.62, my + 0.02); g.stroke(); }
    else if (E === "shock") { g.beginPath(); g.ellipse(0.5, my + 0.03, 0.06, 0.08, 0, 0, TAU); g.fill(); }
    else if (E === "smug") { g.beginPath(); g.moveTo(0.4, my); g.quadraticCurveTo(0.55, my + 0.05, 0.64, my - 0.04); g.stroke(); }
    else if (E === "sad" || E === "worried") { g.beginPath(); g.moveTo(0.39, my + 0.04); g.quadraticCurveTo(0.5, my - 0.04, 0.61, my + 0.04); g.stroke(); }
    else if (E === "determined" || E === "angry") { g.beginPath(); g.moveTo(0.4, my + 0.01); g.lineTo(0.6, my - 0.01); g.stroke(); }
    else { g.beginPath(); g.moveTo(0.4, my); g.lineTo(0.6, my); g.stroke(); }
    F.tex.needsUpdate = true;
  }
  drawFace("smile");

  // pose: everything optional
  //   pos, face (yaw), walk (0..1 stride amount), run (bigger strides), phase (step time), armL / armR [forward swing, out]
  //   (radians; 0 = hanging), jump (metres up), lean (forward tilt), tilt (head side tilt), nod, expr, look [x, y], scale, squash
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
    // a colour wash over every box (frozen: an icy blue), from each material's own base colour; ink stays ink
    if (o.tint || tinted) { root.traverse((m) => { if (!m.isMesh || m.userData.isInk) return; const mt = m.material; if (!mt || !mt.color) return; if (!mt.userData.base) mt.userData.base = mt.color.clone(); mt.color.copy(mt.userData.base); if (o.tint) mt.color.lerp(_tc.set(o.tint), o.tintK ?? 0.5); }); tinted = !!o.tint; }
    root.visible = o.visible ?? true; root.updateMatrixWorld(true);
    return root;
  }
  const headTop = () => { root.updateMatrixWorld(true); return neck.localToWorld(new THREE.Vector3(0, head + ({ chef: 0.7, wizard: 0.95, helmet: 0.32, crown: 0.3, cap: 0.14 }[S.hat] ?? 0.08), 0)); };
  const headC = () => { root.updateMatrixWorld(true); return neck.localToWorld(new THREE.Vector3(0, head / 2, 0)); };
  const handW = (i) => { root.updateMatrixWorld(true); return arms[i].userData.hand.getWorldPosition(new THREE.Vector3()); };
  return { group: root, spec: S, pose, headTop, headC, handW, arms, legs, neck, body };
}
