// LAST WAVE's low-poly people (an original design for this film, not any game's): early-2000s console-cutscene figures
// built from a few hundred flat-shaded triangles. Every body part is a "loft": octagon cross-sections with chamfered
// corners stacked along the part, so limbs taper and show their facets. A chunky angular head with a flat front, a small
// drawn face on it (a 64 px canvas read with NearestFilter, so it reads as an old texture face; the eyes, brows and mouth
// change with the story), mitten hands with a separate thumb block, chunky shoes, a shirt texture (stripes, a star or a
// number) projected flat onto the torso. The same rig makes the monsters of Tower Siege's first world (goblins with pointy
// ears, orc brutes with tusks, the Ogre King with his crown, cape, belly and big club) and the barracks' soldiers.
//   const a = makeLowPoly(spec); a.pose({ pos, face (radians, 0 = looking down +z), walk, run, armL, armR, jump, expr, ... })
import * as THREE from "three";

const TAU = Math.PI * 2, INK = "#1d1b1f";
const lam = (color, x = {}) => { const o = { color, flatShading: true }; if (x.emissive) { o.emissive = x.emissive; o.emissiveIntensity = x.ei ?? 0.4; } if (x.map) o.map = x.map; if (x.side) o.side = x.side; return new THREE.MeshLambertMaterial(o); };
const mk = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
const lighten = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color("#ffffff"), k);
const darken = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color("#000000"), k);
const pxTex = (n, draw) => { const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"); draw(g, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return { t, g, c }; };

// a loft: rings [{ y, w, d, x?, z? }] of chamfered octagons (k: how much of each corner is cut), capped at both ends.
// UVs are a flat front projection (u across the width, v up the part), so a texture reads on the front (and the back)
export function loft(rings, k = 0.3) {
  const oct = [[1 - k, 1], [1, 1 - k], [1, -(1 - k)], [1 - k, -1], [-(1 - k), -1], [-1, -(1 - k)], [-1, 1 - k], [-(1 - k), 1]];
  const pos = [], uv = [], y0 = rings[0].y, y1 = rings[rings.length - 1].y, wm = Math.max(...rings.map((r) => r.w));
  const P = (r, i) => { const [a, b] = oct[i % 8]; return [(r.x || 0) + a * r.w / 2, r.y, (r.z || 0) + b * r.d / 2]; };
  const U = (p) => [p[0] / wm + 0.5, (p[1] - y0) / ((y1 - y0) || 1)];
  const tri = (a, b, c) => { for (const p of [a, b, c]) { pos.push(...p); uv.push(...U(p)); } };
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < 8; i++) { const a = P(rings[j], i), b = P(rings[j], i + 1), c = P(rings[j + 1], i + 1), d = P(rings[j + 1], i); const up = y1 > y0;
    if (up) { tri(a, b, c); tri(a, c, d); } else { tri(a, c, b); tri(a, d, c); } }
  for (const [r, top] of [[rings[0], false], [rings[rings.length - 1], true]]) { const c = [(r.x || 0), r.y, (r.z || 0)], flip = top === (y1 > y0);
    for (let i = 0; i < 8; i++) { const a = P(r, i), b = P(r, i + 1); flip ? tri(c, a, b) : tri(c, b, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}

export const AV = { legH: 0.8, torsoH: 0.8, head: 0.76 };

// spec: { name, skin, shirt, pants, shoes, hair ('short'|'long'|'pony'|'none'), hairC, hat ('wizard'|'cap'|'crown'|'helmet'|'none'),
//         hatC, phones, decal ('stripes'|'star'|'num'|'none'), decC, num, ears, tusks, belly, bellyC, cape, prop, propScale, sleeve }
export function makeLowPoly(spec = {}) {
  const S = { skin: "#ffd9a8", shirt: "#ff4d4d", pants: "#2f5fd0", shoes: "#2a2a34", hair: "short", hairC: "#4a2a18", hat: "none", hatC: "#ff4d4d", decal: "none", decC: "#ffffff", brows: INK, ...spec };
  const { legH, torsoH, head } = AV;
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skinM = lam(S.skin), pantsM = lam(S.pants), shoeM = lam(S.shoes), handM = lam(lighten(S.skin, 0.06)), soleM = lam(darken(S.shoes, 0.35));
  // the shirt: a little 64 px texture (base colour, a belt band at the bottom, the decal on the front), NearestFilter
  const shirtT = pxTex(64, (g, n) => { g.fillStyle = S.shirt; g.fillRect(0, 0, n, n); g.fillStyle = "#" + darken(S.shirt, 0.18).getHexString(); g.fillRect(0, n - 6, n, 6);
    g.fillStyle = "#" + lighten(S.shirt, 0.2).getHexString(); g.fillRect(0, 0, n, 4);
    if (S.decal === "stripes") { g.fillStyle = S.decC; g.fillRect(0, 22, n, 7); g.fillRect(0, 36, n, 7); }
    if (S.decal === "star") { g.save(); g.translate(n / 2, n * 0.42); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 0.4 : 1) * 13; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = INK; g.lineWidth = 4; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); g.fillStyle = S.decC; g.fill(); g.restore(); }
    if (S.decal === "num") { g.font = "900 34px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 5; g.strokeStyle = INK; g.lineJoin = "round"; g.strokeText(String(S.num ?? 1), n / 2, n * 0.44); g.fillStyle = S.decC; g.fillText(String(S.num ?? 1), n / 2, n * 0.44); } });
  const shirtM = lam("#ffffff", { map: shirtT.t }), sleeveM = S.sleeve === "skin" ? skinM : lam(S.shirt), cuffM = lam(lighten(S.shirt, 0.3));
  // legs on hip pivots: a tapered leg (pants), a chunky shoe with a darker sole
  const legs = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * 0.155, legH, 0); body.add(p);
    p.add(mk(loft([{ y: 0.04, w: 0.3, d: 0.32 }, { y: -0.36, w: 0.26, d: 0.28 }, { y: -(legH - 0.16), w: 0.22, d: 0.24 }]), pantsM));
    p.add(mk(loft([{ y: -legH + 0.005, w: 0.3, d: 0.46, z: 0.07 }, { y: -legH + 0.07, w: 0.31, d: 0.47, z: 0.07 }]), soleM));
    p.add(mk(loft([{ y: -legH + 0.07, w: 0.29, d: 0.44, z: 0.07 }, { y: -legH + 0.17, w: 0.27, d: 0.4, z: 0.06 }, { y: -legH + 0.21, w: 0.22, d: 0.26, z: 0.02 }], 0.35), shoeM)); return p; });
  // hips (pants) and the torso (shirt texture), wider at the shoulders
  body.add(mk(loft([{ y: legH - 0.08, w: 0.6, d: 0.36 }, { y: legH + 0.12, w: 0.62, d: 0.37 }]), pantsM));
  body.add(mk(loft([{ y: legH + 0.06, w: 0.58, d: 0.35 }, { y: legH + 0.4, w: 0.64, d: 0.38 }, { y: legH + torsoH - 0.12, w: 0.74, d: 0.4 }, { y: legH + torsoH, w: 0.56, d: 0.32 }], 0.32), shirtM));
  // arms on shoulder pivots: a tapered sleeve, a cuff, a mitten hand with a separate thumb block
  const arms = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * 0.47, legH + torsoH - 0.12, 0); body.add(p);
    p.add(mk(loft([{ y: 0.1, w: 0.24, d: 0.26 }, { y: -0.22, w: 0.25, d: 0.26 }, { y: -0.52, w: 0.2, d: 0.22 }]), sleeveM));
    if (S.sleeve !== "skin") p.add(mk(loft([{ y: -0.5, w: 0.23, d: 0.25 }, { y: -0.58, w: 0.23, d: 0.25 }]), cuffM));
    const hand = new THREE.Group(); hand.position.set(0, -0.7, 0); p.add(hand);
    hand.add(mk(loft([{ y: 0.13, w: 0.2, d: 0.22 }, { y: -0.02, w: 0.22, d: 0.25 }, { y: -0.1, w: 0.17, d: 0.2 }], 0.4), handM));
    const th = mk(loft([{ y: 0.06, w: 0.08, d: 0.09 }, { y: -0.05, w: 0.07, d: 0.08 }], 0.35), handM); th.position.set(-sd * 0.12, 0.04, 0.06); th.rotation.z = sd * 0.5; hand.add(th);
    p.userData.hand = hand; return p; });
  // the head on a neck pivot: a short neck, a chunky chamfered head with a flat front and a small faceted nose
  const neck = new THREE.Group(); neck.position.set(0, legH + torsoH, 0); body.add(neck);
  neck.add(mk(new THREE.CylinderGeometry(0.13, 0.15, 0.12, 6), skinM, 0, 0.02, 0));
  neck.add(mk(loft([{ y: 0.04, w: 0.54, d: 0.5 }, { y: 0.17, w: 0.72, d: 0.66 }, { y: 0.62, w: 0.74, d: 0.68 }, { y: head, w: 0.56, d: 0.52 }], 0.32), skinM));
  { const big = S.ears ? 1.25 : 1, nose = mk(new THREE.ConeGeometry(0.05 * big, 0.11 * big, 4), lam(darken(S.skin, 0.04)), 0, 0.375, 0.35); nose.rotation.x = Math.PI / 2; nose.rotation.y = Math.PI / 4; nose.userData.noShadow = true; nose.castShadow = false; neck.add(nose); }
  // hair: a faceted cap set back from the face, a back panel, a few fringe spikes; long hair falls at the sides, a ponytail
  if (S.hair !== "none" && S.hat !== "helmet") { const hM = lam(S.hairC);
    if (S.hat !== "cap") neck.add(mk(loft([{ y: 0.56, w: 0.79, d: 0.6, z: -0.07 }, { y: 0.74, w: 0.8, d: 0.74 }, { y: 0.86, w: 0.58, d: 0.54 }], 0.34), hM));
    neck.add(mk(loft([{ y: 0.18, w: 0.72, d: 0.26, z: -0.24 }, { y: 0.66, w: 0.8, d: 0.4, z: -0.18 }], 0.34), hM));
    if (S.hat !== "wizard" && S.hat !== "cap") for (let i = 0; i < 4; i++) { const sp = mk(new THREE.ConeGeometry(0.1, 0.22, 4), hM, -0.21 + i * 0.14, 0.7, 0.3); sp.rotation.x = 2.1; sp.rotation.z = (i - 1.5) * 0.15; neck.add(sp); }
    if (S.hair === "long") for (const sd of [-1, 1]) neck.add(mk(loft([{ y: 0.66, w: 0.14, d: 0.6, x: sd * 0.38, z: -0.04 }, { y: 0.0, w: 0.16, d: 0.5, x: sd * 0.4, z: -0.08 }]), hM));
    if (S.hair === "pony") { const pt = mk(loft([{ y: 0.0, w: 0.18, d: 0.18 }, { y: -0.2, w: 0.24, d: 0.24 }, { y: -0.5, w: 0.08, d: 0.08 }]), hM, 0, 0.62, -0.42); pt.rotation.x = 0.5; neck.add(pt); neck.add(mk(new THREE.OctahedronGeometry(0.08), lam(S.hatC), 0, 0.62, -0.38)); } }
  // hats
  const hatG = new THREE.Group(); neck.add(hatG);
  if (S.hat === "wizard") { const m = lam(S.hatC), b = lam(S.hatB || "#ffd23f"); hatG.add(mk(new THREE.CylinderGeometry(0.64, 0.66, 0.07, 9), m, 0, 0.74, 0));
    hatG.add(mk(new THREE.CylinderGeometry(0.4, 0.42, 0.12, 9), b, 0, 0.83, 0)); const cone = mk(new THREE.ConeGeometry(0.4, 1.05, 7), m, 0.04, 1.36, -0.04); cone.rotation.z = -0.12; cone.rotation.x = -0.1; hatG.add(cone);
    hatG.add(mk(new THREE.OctahedronGeometry(0.1), lam("#ffd23f", { emissive: "#ffb000", ei: 0.3 }), 0.2, 0.84, 0.36)); }
  if (S.hat === "cap") { const m = lam(S.hatC); { const d = mk(new THREE.SphereGeometry(0.47, 8, 3, 0, TAU, 0, Math.PI / 2), m, 0, 0.56, -0.02); d.scale.set(1.0, 0.78, 0.96); hatG.add(d); }
    const brim = mk(loft([{ y: 0.62, w: 0.5, d: 0.34, z: 0.44 }, { y: 0.67, w: 0.52, d: 0.36, z: 0.44 }], 0.45), m); hatG.add(brim); hatG.add(mk(new THREE.OctahedronGeometry(0.06), lam("#ffffff"), 0, 0.95, 0)); }
  let crown = null;
  { crown = new THREE.Group(); const gM = lam("#ffcf2a", { emissive: "#b07a00", ei: 0.25 }); crown.add(mk(new THREE.CylinderGeometry(0.33, 0.3, 0.18, 8, 1, true), gM, 0, head + 0.06, 0));
    crown.children[0].material.side = THREE.DoubleSide;
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + TAU / 16; crown.add(mk(new THREE.ConeGeometry(0.07, 0.2, 4), gM, Math.sin(a) * 0.31, head + 0.24, Math.cos(a) * 0.31)); }
    crown.add(mk(new THREE.OctahedronGeometry(0.07), lam("#ff3b5c", { emissive: "#ff3b5c", ei: 0.3 }), 0, head + 0.07, 0.33)); crown.visible = S.hat === "crown"; neck.add(crown); }
  if (S.phones) { const m = lam(S.phonesC || "#2a2a34"); const band = mk(new THREE.TorusGeometry(0.43, 0.05, 4, 9, Math.PI), m, 0, 0.42, 0); hatG.add(band);
    for (const sd of [-1, 1]) { const cup = mk(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 6), lam(S.hatC || "#ff4d4d"), sd * 0.42, 0.4, -0.02); cup.rotation.z = Math.PI / 2; hatG.add(cup); } }
  if (S.hat === "helmet") { const m = lam(S.hatC || "#b8c0cc"); { const d = mk(new THREE.SphereGeometry(0.44, 8, 3, 0, TAU, 0, Math.PI / 2), m, 0, 0.55, 0); d.scale.set(1, 0.9, 1); hatG.add(d); }
    hatG.add(mk(loft([{ y: 0.56, w: 0.9, d: 0.84 }, { y: 0.62, w: 0.9, d: 0.84 }], 0.32), lam(darken(S.hatC || "#b8c0cc", 0.15))));
    hatG.add(mk(new THREE.BoxGeometry(0.07, 0.2, 0.05), m, 0, 0.5, 0.43)); const pl = mk(loft([{ y: 0.9, w: 0.1, d: 0.5 }, { y: 1.12, w: 0.08, d: 0.36, z: -0.06 }]), lam(S.plume || "#ff4d4d")); hatG.add(pl); }
  // goblin / orc ears (long four-sided cones out to the sides) and tusks (white cones up from the jaw)
  if (S.ears) for (const sd of [-1, 1]) { const e = mk(new THREE.ConeGeometry(0.12, 0.46, 4), skinM, sd * 0.52, 0.46, -0.02); e.rotation.z = -sd * (Math.PI / 2 - 0.35); neck.add(e); }
  if (S.tusks) for (const sd of [-1, 1]) neck.add(mk(new THREE.ConeGeometry(0.045, 0.16, 4), lam("#fff8e6"), sd * 0.15, 0.24, 0.35));
  // a big faceted belly, a cape from the shoulders
  if (S.belly) { const b = mk(new THREE.IcosahedronGeometry(0.36, 1), lam(S.bellyC || S.shirt), 0, legH + torsoH * 0.36, 0.16); b.scale.set(1, 0.86, 0.6); body.add(b); }
  if (S.cape) { const cg = new THREE.PlaneGeometry(0.86, torsoH + legH * 0.6, 2, 3), pa = cg.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, ((i * 7) % 3 - 1) * 0.03 - Math.abs(pa.getX(i)) * 0.12); cg.computeVertexNormals();
    const c = mk(cg, lam(S.cape, { side: THREE.DoubleSide }), 0, legH + torsoH - (torsoH + legH * 0.6) / 2, -0.24); c.rotation.x = 0.1; body.add(c); }
  // something in the right hand: a big club, a short wooden sword, a bow, a magic staff
  if (S.prop) { const pr = new THREE.Group(); arms[1].userData.hand.add(pr); pr.position.set(0, -0.02, 0.06);
    if (S.prop === "club") { const w = lam("#8a5a32"), w2 = lam("#6f4526"); const h = mk(new THREE.CylinderGeometry(0.07, 0.09, 0.9, 6), w, 0, 0, 0.3); h.rotation.x = Math.PI / 2; pr.add(h);
      const hd = mk(new THREE.DodecahedronGeometry(0.3, 0), w2, 0, 0, 0.9); hd.scale.set(0.9, 0.9, 1.3); pr.add(hd); for (const [x, y, z] of [[0.24, 0.1, 0.8], [-0.24, -0.08, 1.0], [0.06, 0.25, 1.05], [0, -0.25, 0.85]]) { const s = mk(new THREE.TetrahedronGeometry(0.08), lam("#d8d0c0"), x, y, z); s.rotation.set(x * 4, y * 4, 0); pr.add(s); } }
    if (S.prop === "sword") { pr.add(mk(new THREE.BoxGeometry(0.07, 0.07, 0.18), lam("#5a3a22"), 0, 0, 0.02)); pr.add(mk(new THREE.BoxGeometry(0.26, 0.06, 0.06), lam("#ffd23f"), 0, 0, 0.13));
      const bl = mk(loft([{ y: 0.16, w: 0.1, d: 0.03 }, { y: 0.58, w: 0.09, d: 0.03 }, { y: 0.68, w: 0.01, d: 0.01 }], 0.5), lam("#c8b08a")); bl.rotation.x = Math.PI / 2; pr.add(bl); }
    if (S.prop === "bow") { const w = lam("#8a5a32"); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.34, s = mk(new THREE.BoxGeometry(0.06, 0.2, 0.06), w, 0, Math.sin(a) * 0.42, Math.cos(a) * 0.12 - 0.06); s.rotation.x = -a * 0.9; pr.add(s); } pr.add(mk(new THREE.BoxGeometry(0.015, 0.84, 0.015), lam("#f4f0e6"), 0, 0, -0.1)); }
    if (S.prop === "staff") { const st = mk(new THREE.CylinderGeometry(0.04, 0.05, 1.1, 5), lam("#7a4a2a"), 0, 0, 0.2); st.rotation.x = Math.PI / 2; pr.add(st); pr.add(mk(new THREE.OctahedronGeometry(0.16), lam(S.gem || "#c07cff", { emissive: S.gem || "#c07cff", ei: 0.6 }), 0, 0, 0.82)); }
    if (S.propScale) pr.scale.setScalar(S.propScale); }
  // the face: a 64 px canvas on the head's flat front, NearestFilter, redrawn only when the expression changes
  const F = pxTex(64, () => {}); const faceM = new THREE.MeshLambertMaterial({ map: F.t, transparent: true, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), faceM); fm.position.set(0, 0.39, 0.342); fm.userData.noInk = true; neck.add(fm);
  let faceKey = "", tinted = false; const _tc = new THREE.Color();
  function drawFace(expr, look = [0, 0], blink = 0) {
    const key = `${expr}|${look[0].toFixed(1)}|${look[1].toFixed(1)}|${blink > 0.5 ? 1 : 0}`; if (key === faceKey) return; faceKey = key;
    const g = F.g, w = F.c.width, h = F.c.height; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(w, 0, 0, h, 0, 0);
    g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.fillStyle = INK;
    const E = expr || "smile", lx = look[0] * 0.03, ly = look[1] * 0.03, ey = 0.4, ex = 0.215;
    const eye = (x) => {
      if (blink > 0.5 || E === "laugh" || E === "joy") { g.lineWidth = 0.07; g.beginPath(); g.moveTo(x - 0.08, ey + 0.03); g.quadraticCurveTo(x, ey - 0.08, x + 0.08, ey + 0.03); g.stroke(); return; }
      if (E === "dizzy") { g.lineWidth = 0.06; g.beginPath(); g.moveTo(x - 0.065, ey - 0.065); g.lineTo(x + 0.065, ey + 0.065); g.moveTo(x + 0.065, ey - 0.065); g.lineTo(x - 0.065, ey + 0.065); g.stroke(); return; }
      if (E === "smug") { g.fillRect(x - 0.07 + lx, ey - 0.01 + ly, 0.14, 0.07); g.lineWidth = 0.05; g.beginPath(); g.moveTo(x - 0.1, ey - 0.03); g.lineTo(x + 0.1, ey - 0.04); g.stroke(); return; }
      const big = E === "shock" || E === "wow", rx = big ? 0.1 : 0.082, ry = big ? 0.13 : 0.108;
      g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x + lx * 0.5, ey + ly * 0.5, rx + 0.03, ry + 0.03, 0, 0, TAU); g.fill(); g.fillStyle = INK;
      g.beginPath(); g.ellipse(x + lx, ey + ly, rx * (big ? 0.7 : 0.85), ry * (big ? 0.7 : 0.85), 0, 0, TAU); g.fill();
      g.fillStyle = "#ffffff"; g.fillRect(x + lx - rx * 0.5, ey + ly - ry * 0.55, 0.04, 0.04); g.fillStyle = INK; };
    eye(0.5 - ex); eye(0.5 + ex);
    g.strokeStyle = S.brows; g.lineWidth = 0.07;
    const brow = (x, sd) => { let a = 0, dy = 0; if (E === "determined" || E === "angry" || E === "roar") { a = -0.42 * sd; dy = 0.035; } if (E === "sad" || E === "worried") { a = 0.38 * sd; dy = -0.01; } if (E === "shock" || E === "wow") dy = -0.05; if (E === "smug") { a = sd < 0 ? 0.1 : -0.25; dy = sd < 0 ? 0.01 : -0.03; }
      g.save(); g.translate(x, ey - 0.2 + dy); g.rotate(a); g.beginPath(); g.moveTo(-0.09, 0); g.lineTo(0.09, 0); g.stroke(); g.restore(); };
    brow(0.5 - ex, -1); brow(0.5 + ex, 1);
    g.fillStyle = "rgba(255,90,110,.35)"; for (const x of [0.17, 0.83]) g.fillRect(x - 0.06, 0.56, 0.12, 0.06);
    g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 0.065; const my = 0.72;
    if (E === "smile" || E === "neutral") { g.beginPath(); g.moveTo(0.37, my - 0.03); g.quadraticCurveTo(0.5, my + (E === "smile" ? 0.09 : 0.01), 0.63, my - 0.03); g.stroke(); }
    else if (E === "grin" || E === "laugh" || E === "joy" || E === "wow") { const o = E === "laugh" || E === "joy" ? 0.16 : 0.12; g.beginPath(); g.moveTo(0.33, my - 0.05); g.lineTo(0.67, my - 0.05); g.quadraticCurveTo(0.65, my + o, 0.5, my + o); g.quadraticCurveTo(0.35, my + o, 0.33, my - 0.05); g.closePath(); g.fill();
      g.save(); g.clip(); g.fillStyle = "#ffffff"; g.fillRect(0.3, my - 0.06, 0.4, 0.06); g.fillStyle = "#ff6a7a"; g.fillRect(0.42, my + o - 0.06, 0.16, 0.08); g.restore(); }
    else if (E === "roar") { g.beginPath(); g.moveTo(0.3, my - 0.07); g.lineTo(0.7, my - 0.07); g.lineTo(0.64, my + 0.14); g.lineTo(0.36, my + 0.14); g.closePath(); g.fill(); g.fillStyle = "#ffffff"; g.fillRect(0.34, my - 0.07, 0.06, 0.06); g.fillRect(0.6, my - 0.07, 0.06, 0.06); g.fillStyle = "#c0303c"; g.fillRect(0.42, my + 0.06, 0.16, 0.06); }
    else if (E === "dizzy") { g.beginPath(); g.moveTo(0.36, my + 0.02); g.quadraticCurveTo(0.43, my - 0.05, 0.5, my + 0.02); g.quadraticCurveTo(0.57, my + 0.09, 0.64, my + 0.02); g.stroke(); }
    else if (E === "shock") { g.beginPath(); g.ellipse(0.5, my + 0.03, 0.07, 0.09, 0, 0, TAU); g.fill(); }
    else if (E === "smug") { g.beginPath(); g.moveTo(0.4, my); g.quadraticCurveTo(0.55, my + 0.05, 0.65, my - 0.05); g.stroke(); }
    else if (E === "sad" || E === "worried") { g.beginPath(); g.moveTo(0.38, my + 0.05); g.quadraticCurveTo(0.5, my - 0.05, 0.62, my + 0.05); g.stroke(); }
    else if (E === "determined" || E === "angry") { g.beginPath(); g.moveTo(0.39, my + 0.01); g.lineTo(0.61, my - 0.01); g.stroke(); }
    else { g.beginPath(); g.moveTo(0.4, my); g.lineTo(0.6, my); g.stroke(); }
    F.t.needsUpdate = true;
  }
  drawFace("smile");

  // pose: everything optional
  //   pos, face (yaw), walk (0..1 stride amount), run (bigger strides), phase (step time), armL / armR [forward swing, out]
  //   (radians; 0 = hanging), jump (metres up), lean (forward tilt), tilt (head side tilt), nod, turn, expr, look, scale, squash, tint
  function pose(o = {}) {
    const t = o.t || 0, ph = o.phase ?? t * (o.run ? 12 : 8), stride = o.run ? 0.95 : o.walk ? 0.6 * o.walk : 0;
    if (o.pos) root.position.copy(o.pos); root.rotation.set(0, o.face || 0, 0); root.scale.setScalar(o.scale || 1);
    body.position.set(0, (o.jump || 0) + (stride ? Math.abs(Math.sin(ph)) * 0.08 * stride : 0) + (o.bob || 0), 0); body.rotation.set(o.lean || 0, 0, o.roll || 0);
    body.scale.set(1 + (o.squash || 0) * 0.3, 1 - (o.squash || 0), 1 + (o.squash || 0) * 0.3);
    legs.forEach((l, i) => { const sd = i ? 1 : -1; l.rotation.set(stride ? Math.sin(ph + (i ? Math.PI : 0)) * stride : (o.legs ? o.legs[i] : 0), 0, o.spread ? sd * o.spread : 0); });
    arms.forEach((a, i) => { const sd = i ? 1 : -1, ov = i ? o.armR : o.armL; const sw = stride ? -Math.sin(ph + (i ? Math.PI : 0)) * stride * 0.9 : 0;
      a.rotation.set(-(ov ? ov[0] : 0) + sw, 0, sd * (ov ? ov[1] || 0 : 0.06)); });
    neck.rotation.set(o.nod || 0, o.turn || 0, o.tilt || 0);
    crown.visible = o.crown ?? S.hat === "crown"; hatG.visible = !(o.crown && S.hat !== "crown") && (o.hat ?? true);
    shoeM.emissive.set(o.shoes ? o.shoes : "#000000"); shoeM.emissiveIntensity = o.shoes ? 0.35 : 0; if (o.shoes) shoeM.color.set(o.shoes); else shoeM.color.set(S.shoes);
    drawFace(o.expr || "smile", o.look || [0, 0], o.blink || 0);
    // a colour wash over every part (frozen: an icy blue), from each material's own base colour
    if (o.tint || tinted) { root.traverse((m) => { if (!m.isMesh) return; const mt = m.material; if (!mt || !mt.color || mt === faceM) return; if (!mt.userData.base) mt.userData.base = mt.color.clone(); mt.color.copy(mt.userData.base); if (o.tint) mt.color.lerp(_tc.set(o.tint), o.tintK ?? 0.5); }); tinted = !!o.tint; }
    root.visible = o.visible ?? true; root.updateMatrixWorld(true);
    return root;
  }
  const headTop = () => { root.updateMatrixWorld(true); return neck.localToWorld(new THREE.Vector3(0, head + ({ wizard: 1.12, helmet: 0.38, crown: 0.36, cap: 0.2 }[S.hat] ?? 0.14), 0)); };
  const headC = () => { root.updateMatrixWorld(true); return neck.localToWorld(new THREE.Vector3(0, head / 2, 0)); };
  const handW = (i) => { root.updateMatrixWorld(true); return arms[i].userData.hand.getWorldPosition(new THREE.Vector3()); };
  return { group: root, spec: S, pose, headTop, headC, handW, arms, legs, neck, body };
}
