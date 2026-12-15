// TRAP LAB's blocky avatars (the film's own, original design): a cube head a little wider than the torso, a box torso,
// box arms and legs that swing from shoulder and hip pivots, lighter cube hands, flat shirt and pants colours with a decal,
// blocky accessories (Benny's propeller beanie, Zane's headphones). The face is drawn ink on the head's front (the same
// friendly round-eyed feel as the drawn folk), one canvas per expression, swapped as the story needs.
//   makeBlocky(spec) -> { group, spec, pose(o), expr(name), headTop(), headPos() }
//   pose({ pos, yaw, walk, amp, armL, armR, legL, legR, lean, bob, sit, prop, squash, scale, expr })
import * as THREE from "three";

const TAU = Math.PI * 2, INK = "#1d1b1f";
const toon = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });   // celShade turns these to toon + ink

// ------------------------------------------------------------------ faces
const EXPR = ["smile", "grin", "shock", "smug", "sad", "determined", "laugh", "worried", "dead", "think", "happy"];
function drawFace(g, e, S) {
  const s = 512; g.clearRect(0, 0, s, s); g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = INK; g.fillStyle = INK;
  const ex = 120, ey = 228, er = 34;   // eye centres at x = 256 -+ ex
  const eye = (x, sc = 1, look = 0, open = 1) => { g.save(); g.translate(x, ey); g.beginPath(); g.ellipse(look, 0, er * 0.78 * sc, er * 1.12 * sc * open, 0, 0, TAU); g.fill();
    if (open > 0.5) { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(look - 9 * sc, -14 * sc, 9 * sc, 0, TAU); g.fill(); } g.restore(); };
  const brow = (x, dy, rot, w = 70) => { g.save(); g.translate(x, ey - 82 + dy); g.rotate(rot); g.lineWidth = 20; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.stroke(); g.restore(); };
  const L = 256 - ex, R = 256 + ex;
  const cheeks = () => { g.save(); g.globalAlpha = 0.35; g.fillStyle = S.blush || "#ff7a8a"; for (const x of [L - 12, R + 12]) { g.beginPath(); g.ellipse(x, ey + 92, 40, 22, 0, 0, TAU); g.fill(); } g.restore(); };
  g.lineWidth = 18;
  switch (e) {
    case "smile": eye(L); eye(R); brow(L, 0, -0.08); brow(R, 0, 0.08); g.beginPath(); g.arc(256, ey + 70, 70, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); cheeks(); break;
    case "happy": eye(L); eye(R); brow(L, -8, -0.12); brow(R, -8, 0.12); g.beginPath(); g.moveTo(176, ey + 92); g.quadraticCurveTo(256, ey + 190, 336, ey + 92); g.closePath(); g.fill(); g.fillStyle = "#ff6f7d"; g.beginPath(); g.ellipse(256, ey + 140, 40, 18, 0, 0, TAU); g.fill(); cheeks(); break;
    case "grin": eye(L); eye(R); brow(L, -6, -0.14); brow(R, -6, 0.14); g.beginPath(); g.moveTo(170, ey + 86); g.quadraticCurveTo(256, ey + 170, 342, ey + 86); g.closePath(); g.fillStyle = "#ffffff"; g.fill(); g.stroke(); g.beginPath(); g.moveTo(178, ey + 100); g.lineTo(334, ey + 100); g.lineWidth = 8; g.stroke(); cheeks(); break;
    case "shock": eye(L, 1.15); eye(R, 1.15); brow(L, -26, -0.2); brow(R, -26, 0.2); g.beginPath(); g.ellipse(256, ey + 132, 34, 46, 0, 0, TAU); g.fill(); break;
    case "worried": eye(L); eye(R); brow(L, -14, 0.35); brow(R, -14, -0.35); g.lineWidth = 16; g.beginPath(); for (let i = 0; i <= 8; i++) { const x = 190 + i * 16.5, y = ey + 120 + (i % 2 ? -10 : 10); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); break;
    case "sad": eye(L, 1, 0, 0.85); eye(R, 1, 0, 0.85); brow(L, -4, 0.4); brow(R, -4, -0.4); g.beginPath(); g.arc(256, ey + 168, 58, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke();
      g.fillStyle = "#7ac8ff"; g.beginPath(); g.moveTo(R + 26, ey + 40); g.quadraticCurveTo(R + 50, ey + 84, R + 26, ey + 96); g.quadraticCurveTo(R + 2, ey + 84, R + 26, ey + 40); g.fill(); g.lineWidth = 7; g.stroke(); break;
    case "determined": eye(L, 0.95); eye(R, 0.95); brow(L, 12, 0.32); brow(R, 12, -0.32); g.beginPath(); g.moveTo(200, ey + 118); g.quadraticCurveTo(256, ey + 108, 312, ey + 112); g.stroke(); break;
    case "smug": g.save(); for (const x of [L, R]) { g.beginPath(); g.ellipse(x, ey + 6, er * 0.8, er * 0.62, 0, 0, Math.PI); g.fill(); g.beginPath(); g.moveTo(x - 36, ey + 4); g.lineTo(x + 36, ey + 4); g.lineWidth = 16; g.stroke(); } g.restore();
      brow(L, 4, -0.18); brow(R, -14, 0.1); g.beginPath(); g.moveTo(200, ey + 120); g.quadraticCurveTo(280, ey + 136, 330, ey + 92); g.stroke(); break;
    case "laugh": g.lineWidth = 18; for (const x of [L, R]) { g.beginPath(); g.moveTo(x - 34, ey + 10); g.lineTo(x, ey - 22); g.lineTo(x + 34, ey + 10); g.stroke(); } brow(L, -10, -0.15); brow(R, -10, 0.15);
      g.beginPath(); g.moveTo(166, ey + 82); g.quadraticCurveTo(256, ey + 200, 346, ey + 82); g.closePath(); g.fill(); g.fillStyle = "#ff6f7d"; g.beginPath(); g.ellipse(256, ey + 140, 44, 20, 0, 0, TAU); g.fill(); cheeks(); break;
    case "dead": g.lineWidth = 20; for (const x of [L, R]) { g.beginPath(); g.moveTo(x - 30, ey - 30); g.lineTo(x + 30, ey + 30); g.moveTo(x + 30, ey - 30); g.lineTo(x - 30, ey + 30); g.stroke(); } g.beginPath(); g.ellipse(256, ey + 130, 40, 26, 0, 0, TAU); g.fill(); break;
    case "think": eye(L, 1, 12); eye(R, 1, 12); brow(L, -4, -0.05); brow(R, -26, 0.22); g.beginPath(); g.moveTo(214, ey + 124); g.lineTo(300, ey + 116); g.stroke(); break;
  }
}

function faceTex(S) {
  const out = {};
  for (const e of EXPR) { const c = document.createElement("canvas"); c.width = c.height = 512; drawFace(c.getContext("2d"), e, S); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; out[e] = t; }
  return out;
}
// a decal on the shirt front (star, bolt, number), drawn flat
function decalTex(kind, col) {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.lineJoin = "round"; g.strokeStyle = INK; g.lineWidth = 12; g.fillStyle = col;
  if (kind === "star") { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 44 : 100; g.lineTo(128 + Math.cos(a) * r, 132 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }
  else if (kind === "bolt") { g.beginPath(); [[150, 18], [64, 140], [124, 140], [96, 238], [196, 104], [134, 104], [170, 18]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function makeBlocky(S) {
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const HW = S.headW ?? 0.72, HH = S.headH ?? 0.64, TW = S.torsoW ?? 0.62, TH = S.torsoH ?? 0.66, TD = 0.34, AW = 0.22, AL = 0.6, LW = 0.28, LL = 0.6;
  const skin = toon(S.skin), shirt = toon(S.shirt), pants = toon(S.pants), shoe = toon(S.shoe || "#2a2632"), hand = toon(S.hand || S.skin), sleeve = toon(S.sleeve || S.shirt);
  const box = (w, h, d, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.castShadow = true; o.receiveShadow = true; return o; };
  // legs (pivot at the hip)
  const legs = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * (TW / 2 - LW / 2 - 0.02), LL, 0); const l = box(LW, LL - 0.12, 0.3, pants); l.position.y = -(LL - 0.12) / 2; p.add(l);
    const f = box(LW + 0.02, 0.13, 0.36, shoe); f.position.set(0, -LL + 0.065, 0.03); p.add(f); body.add(p); return p; });
  // torso
  const torso = box(TW, TH, TD, shirt); torso.position.y = LL + TH / 2; body.add(torso);
  if (S.belt) { const b = box(TW + 0.01, 0.07, TD + 0.01, toon(S.belt)); b.position.y = LL + 0.05; body.add(b); }
  if (S.stripe) { for (const y of [0.2, 0.36]) { const b = box(TW + 0.012, 0.06, TD + 0.012, toon(S.stripe)); b.position.y = LL + y; b.userData.noInk = true; body.add(b); } }
  if (S.decal) { const d = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), new THREE.MeshToonMaterial({ map: decalTex(S.decal, S.decalC || "#ffffff"), alphaTest: 0.5 })); d.position.set(0, LL + TH * 0.56, TD / 2 + 0.004); body.add(d); }
  // arms (pivot at the shoulder), a lighter cube hand at the end with a cuff stripe
  const arms = [-1, 1].map((sd) => { const p = new THREE.Group(); p.position.set(sd * (TW / 2 + AW / 2 + 0.01), LL + TH - 0.1, 0); const a = box(AW, AL - 0.16, 0.24, sleeve); a.position.y = -(AL - 0.16) / 2 + 0.06; p.add(a);
    const c = box(AW + 0.02, 0.05, 0.26, toon(S.cuff || "#ffffff")); c.position.y = -AL + 0.18 + 0.04; c.userData.noInk = true; p.add(c);
    const h = box(AW - 0.01, 0.17, 0.22, hand); h.position.y = -AL + 0.1; p.add(h); body.add(p); return p; });
  // head (pivot at the neck) with the drawn face
  const head = new THREE.Group(); head.position.y = LL + TH; body.add(head);
  const hb = box(HW, HH, HW * 0.9, skin); hb.position.y = HH / 2 + 0.02; head.add(hb);
  const faces = faceTex(S), fm = new THREE.MeshBasicMaterial({ map: faces.smile, alphaTest: 0.5, fog: true }); fm.alphaToCoverage = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(HW * 0.98, HH * 0.98), fm); face.position.set(0, HH / 2 + 0.02, HW * 0.45 + 0.004); face.userData.noAO = true; head.add(face);
  const hatTop = HH + 0.02;
  if (S.beanie) {   // a propeller beanie: a box cap, a stem, two flat blades
    const cap = box(HW + 0.05, 0.2, HW * 0.9 + 0.05, toon(S.beanie)); cap.position.y = hatTop + 0.02; head.add(cap);
    const band = box(HW + 0.07, 0.06, HW * 0.9 + 0.07, toon(S.beanieBand || "#ffd23f")); band.position.y = hatTop - 0.06; head.add(band);
    const stem = box(0.05, 0.14, 0.05, toon("#3a3a4a")); stem.position.y = hatTop + 0.18; head.add(stem);
    const prop = new THREE.Group(); prop.position.y = hatTop + 0.26; head.add(prop); for (const [sd, c] of [[1, "#ff4d6d"], [-1, "#3ec5ff"]]) { const b = box(0.3, 0.025, 0.08, toon(c)); b.position.x = sd * 0.16; prop.add(b); }
    head.userData.prop = prop;
  }
  if (S.phones) {   // headphones: a band over the top and two cups
    const pm = toon(S.phones); const bnd = box(HW + 0.12, 0.07, 0.12, pm); bnd.position.y = hatTop + 0.05; head.add(bnd);
    for (const sd of [-1, 1]) { const up = box(0.07, 0.3, 0.12, pm); up.position.set(sd * (HW / 2 + 0.06), hatTop - 0.12, 0); head.add(up); const cup = box(0.12, 0.24, 0.26, toon(S.phonesCup || "#2a2632")); cup.position.set(sd * (HW / 2 + 0.07), HH * 0.48, 0); head.add(cup); }
  }
  if (S.hair) { const h = box(HW + 0.03, 0.14, HW * 0.9 + 0.03, toon(S.hair)); h.position.y = hatTop - 0.04; head.add(h); const fr = box(HW + 0.03, 0.1, 0.1, toon(S.hair)); fr.position.set(0, hatTop - 0.12, HW * 0.45 - 0.03); head.add(fr); }

  const R = { group, spec: S, head, torso, arms, legs, body, face, fm, faces, H: LL + TH + HH + 0.02 };
  R.expr = (e) => { if (faces[e] && fm.map !== faces[e]) { fm.map = faces[e]; fm.needsUpdate = true; } };
  R.headPos = () => head.localToWorld(new THREE.Vector3(0, HH / 2, 0));
  R.headTop = (dy = 0) => head.localToWorld(new THREE.Vector3(0, HH + (S.beanie ? 0.32 : S.phones ? 0.14 : 0.05) + dy, 0));
  // pose: all angles in radians; arm/leg angle > 0 swings it backward, < 0 forward (an arm at -3.0 points straight up)
  R.pose = (o = {}) => {
    group.visible = o.visible ?? true;
    if (o.pos) group.position.copy(o.pos); group.rotation.set(0, o.yaw ?? 0, 0); group.scale.setScalar(o.scale ?? 1);
    const w = o.walk ?? 0, a = o.amp ?? 0, sit = o.sit ? 1 : 0;
    const sw = Math.sin(w) * a;
    legs[0].rotation.set(o.legL ?? (sit ? -1.45 : sw), 0, o.legLz ?? 0); legs[1].rotation.set(o.legR ?? (sit ? -1.45 : -sw), 0, -(o.legLz ?? 0));
    arms[0].rotation.set(o.armL ?? -sw * 0.9, 0, o.armLz ?? 0.06); arms[1].rotation.set(o.armR ?? sw * 0.9, 0, -(o.armRz ?? 0.06));
    body.position.set(0, (o.bob ?? Math.abs(Math.cos(w)) * a * 0.06) - (sit ? LL - 0.16 : 0), 0); body.rotation.set(o.lean ?? 0, 0, o.tilt ?? 0);
    const sq = o.squash ?? 1; body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    head.rotation.set(o.nod ?? 0, o.turn ?? 0, o.cock ?? 0);
    if (head.userData.prop) head.userData.prop.rotation.y = o.prop ?? 0;
    if (o.expr) R.expr(o.expr);
  };
  R.pose({});
  return R;
}

export const BENNY = { skin: "#ffcf9e", hand: "#ffdcb4", shirt: "#ff8a2a", sleeve: "#ff8a2a", cuff: "#ffffff", stripe: "#ffffff", pants: "#3a5ad8", shoe: "#2a2632", belt: "#2a2632",
  decal: "star", decalC: "#ffe14a", beanie: "#2fc76a", beanieBand: "#ffd23f", blush: "#ff7a6a" };
export const ZANE = { skin: "#b87a52", hand: "#c98a62", shirt: "#3b2d6e", sleeve: "#3b2d6e", cuff: "#ffd23f", pants: "#2a2a36", shoe: "#e8362f", belt: "#1a1a24",
  decal: "bolt", decalC: "#ffd23f", phones: "#ffd23f", phonesCup: "#2a2632", hair: "#2a1a14", blush: "#ff8a7a" };
