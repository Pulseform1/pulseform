// Basketball players sculpted from smooth turned (lathe) shapes: a tapered athletic torso under a tank-top jersey with
// straps, muscled arms and legs, baggy shorts, crew socks and sneakers, and a face with eyes, brows, nose, lips and ears.
// The joint hierarchy (hips, spine, neck, shoulders, elbows, wrists, hips, knees, ankles) is animated procedurally:
// every frame the sim state picks a target pose and the joints blend toward it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { jersey } from './textures.js';

const geoCache = new Map();
const G = (key, make) => { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); };
const sphere = (r, w = 14, h = 10) => G(`sph${r}_${w}`, () => new THREE.SphereGeometry(r, w, h));
// a smooth limb or body part turned from a profile: pts = [[radius, y], ...] from bottom to top
const lathe = (key, pts, seg = 16) => G(key, () => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0005), y)), seg); g.rotateY(Math.PI); /* seam to the back */ g.computeVertexNormals(); return g; });
const smoothPts = (pts, steps = 4) => { // Catmull-Rom through the control points for organic curves
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]); return out;
};

// ---------- shapes (base model is 2.0 m tall) ----------
const TORSO = smoothPts([[0.001, -0.02], [0.148, 0.0], [0.152, 0.1], [0.172, 0.24], [0.198, 0.38], [0.205, 0.47], [0.17, 0.55], [0.1, 0.6], [0.06, 0.63]]);
const JERSEY = smoothPts([[0.16, -0.06], [0.162, 0.08], [0.18, 0.24], [0.207, 0.38], [0.212, 0.46], [0.2, 0.5]]);
const UPPER_ARM = smoothPts([[0.043, -0.31], [0.05, -0.25], [0.064, -0.15], [0.066, -0.08], [0.066, -0.02], [0.055, 0.02]]);
const FOREARM = smoothPts([[0.031, -0.27], [0.035, -0.22], [0.05, -0.1], [0.05, -0.04], [0.043, 0.01]]);
const THIGH = smoothPts([[0.06, -0.47], [0.066, -0.4], [0.085, -0.25], [0.094, -0.1], [0.09, 0.0]]);
const SHIN = smoothPts([[0.034, -0.46], [0.038, -0.38], [0.055, -0.2], [0.06, -0.12], [0.052, -0.02], [0.05, 0.02]]);
const NECK = smoothPts([[0.075, 0.0], [0.058, 0.05], [0.053, 0.1], [0.056, 0.14]]);
const SHORTS_TOP = smoothPts([[0.15, -0.15], [0.19, -0.12], [0.192, -0.02], [0.163, 0.07]]);
const SHORTS_LEG = smoothPts([[0.118, -0.36], [0.116, -0.25], [0.112, -0.1], [0.11, 0.02]]);

// head: a sphere reshaped into a skull with a narrower jaw and chin
const headGeo = () => G('head', () => {
  const g = new THREE.SphereGeometry(0.112, 28, 22), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    x *= 0.86; z *= 0.98; y *= 1.08;
    if (y < 0) { const k = Math.min(1, -y / 0.12); x *= 1 - 0.28 * k; z *= 1 - 0.12 * k + (z > 0 ? 0.08 * k : 0); y -= 0.01 * k; }
    if (z < -0.02 && y > -0.02) z *= 1.06; // back of the skull
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
});
const shoeGeo = () => G('shoe2', () => {
  const g = new THREE.BoxGeometry(0.12, 0.085, 0.3, 4, 3, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const toe = Math.max(0, (z - 0.06) / 0.09), heel = Math.max(0, (-z - 0.1) / 0.05);
    x *= 1 - 0.32 * toe * toe - 0.15 * heel;
    if (y > 0) y -= 0.045 * toe + (z > -0.02 && z < 0.06 ? 0.012 : 0);  // toe box slopes down, laces area
    if (y > 0 && z < -0.06) y += 0.03 * Math.min(1, (-z - 0.06) / 0.08); // high-top collar at the heel
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
});
const soleGeo = () => G('sole2', () => {
  const g = new THREE.BoxGeometry(0.128, 0.026, 0.31, 4, 1, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), toe = Math.max(0, (z - 0.06) / 0.095); p.setX(i, p.getX(i) * (1 - 0.3 * toe * toe)); }
  g.computeVertexNormals(); return g;
});
const handGeo = () => G('hand2', () => {
  const palm = new THREE.SphereGeometry(0.042, 12, 10).scale(0.62, 1.1, 0.42).translate(0, -0.045, 0);
  const fingers = new THREE.CapsuleGeometry(0.019, 0.045, 3, 8).scale(1.2, 1, 0.75).translate(0, -0.1, 0.002);
  const thumb = new THREE.CapsuleGeometry(0.011, 0.03, 3, 6).rotateZ(0.5).translate(0.026, -0.05, 0.012);
  return mergeGeometries([palm, fingers, thumb].map(x => { x.deleteAttribute('uv'); return x; }));
});

function skinMaterial(color) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.52, metalness: 0, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffd1b8'), 0.5), clearcoat: 0.08, clearcoatRoughness: 0.6 });
}

export function buildPlayer(info, team, detail = 2) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const skinC = info.look?.skin || '#a26a42';
  const skin = skinMaterial(skinC);
  const lipC = new THREE.Color(skinC).multiplyScalar(0.72).lerp(new THREE.Color('#7a3b34'), 0.25);
  const lip = new THREE.MeshStandardMaterial({ color: lipC, roughness: 0.45 });
  const jt = jersey(team.primary, team.secondary, info.number, info.name.split(' ').slice(-1)[0], team.stripes);
  const jerseyMat = new THREE.MeshPhysicalMaterial({ map: jt, roughness: 0.66, sheen: 0.22, sheenRoughness: 0.55, sheenColor: new THREE.Color(team.primary).lerp(new THREE.Color('#ffffff'), 0.35) });
  const shortsMat = new THREE.MeshPhysicalMaterial({ color: team.stripes ? '#151515' : team.primary, roughness: 0.6, sheen: 0.22, sheenRoughness: 0.55, sheenColor: new THREE.Color(team.stripes ? '#555' : team.primary).lerp(new THREE.Color('#ffffff'), 0.35) });
  const strapMat = new THREE.MeshPhysicalMaterial({ color: team.stripes ? '#111' : team.primary, roughness: 0.62, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') });
  const trimMat = new THREE.MeshStandardMaterial({ color: team.stripes ? '#ffffff' : team.secondary, roughness: 0.55 });
  const lightTeam = /^#(f|e)/i.test(team.secondary || '');
  const shoeMat = new THREE.MeshStandardMaterial({ color: info.look?.shoe || (team.stripes ? '#111' : lightTeam ? '#f4f4f4' : '#161616'), roughness: 0.42 });
  const shoeAccent = new THREE.MeshStandardMaterial({ color: team.stripes ? '#333' : team.primary, roughness: 0.4 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#f1f1ef', roughness: 0.7 });
  const sockMat = new THREE.MeshStandardMaterial({ color: '#f6f6f6', roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: info.look?.hairColor || '#141010', roughness: 0.92 });
  const white = new THREE.MeshStandardMaterial({ color: '#f4f1ec', roughness: 0.3 });
  const iris = new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 0.2 });
  const mats = [skin, lip, strapMat, jerseyMat, shortsMat, trimMat, shoeMat, shoeAccent, soleMat, sockMat, hairMat, white, iris];
  const add = (parent, geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; parent.add(m); return m; };

  // hips & shorts
  const hips = new THREE.Group(); hips.position.y = 1.0; body.add(hips);
  add(hips, lathe('shortsTop', SHORTS_TOP, 20), shortsMat).scale.z = 0.74;
  add(hips, G('waistband2', () => new THREE.TorusGeometry(0.165, 0.011, 6, 28).scale(1, 0.74, 1)), trimMat, 0, 0.065, 0).rotation.x = Math.PI / 2;
  // torso (skin), jersey over it, straps over the shoulders
  const spine = new THREE.Group(); spine.position.y = 0.02; hips.add(spine);
  const torso = add(spine, lathe('torso', TORSO, 22), skin, 0, 0, 0); torso.scale.z = 0.6;
  const jer = add(spine, lathe('jersey', JERSEY, 24), jerseyMat, 0, 0, 0); jer.scale.z = 0.64;
  for (const sx of [-1, 1]) {
    // trapezius / deltoid volume (skin)
    add(spine, sphere(0.072, 14, 10), skin, sx * 0.205, 0.5, 0).scale.set(1, 0.9, 0.95);
  }
  add(spine, lathe('neck', NECK, 14), skin, 0, 0.55, 0).scale.z = 0.92;
  const headPivot = new THREE.Group(); headPivot.position.y = 0.69; spine.add(headPivot);
  add(headPivot, headGeo(), skin, 0, 0.1, 0.004);
  if (detail >= 1) {
    for (const sx of [-1, 1]) {
      add(headPivot, sphere(0.016, 14, 10), white, sx * 0.035, 0.117, 0.093, false).scale.set(1.2, 0.72, 0.55);
      add(headPivot, sphere(0.0095, 12, 8), iris, sx * 0.035, 0.117, 0.1, false).scale.set(1, 1, 0.45);
      add(headPivot, G('lid2', () => new THREE.SphereGeometry(0.019, 12, 6, 0, Math.PI * 2, 0, Math.PI / 3)), skin, sx * 0.035, 0.119, 0.092, false).scale.set(1.15, 0.55, 0.62);
      const brow = add(headPivot, G('brow2', () => new THREE.CapsuleGeometry(0.0055, 0.03, 2, 6).rotateZ(Math.PI / 2)), hairMat, sx * 0.036, 0.142, 0.104, false); brow.rotation.z = sx * -0.12;
      add(headPivot, sphere(0.024, 10, 8), skin, sx * 0.094, 0.1, -0.004, false).scale.set(0.42, 1, 0.75); // ears
      add(headPivot, sphere(0.022, 10, 8), skin, sx * 0.05, 0.085, 0.082, false).scale.set(1, 0.75, 0.6); // cheekbones
    }
    // nose: a bridge from the brow line down to a rounded tip with nostril wings
    add(headPivot, G('bridge', () => new THREE.CapsuleGeometry(0.008, 0.032, 3, 8)), skin, 0, 0.1, 0.108, false).rotation.x = -0.35;
    add(headPivot, sphere(0.0135, 10, 8), skin, 0, 0.081, 0.117, false).scale.set(1.25, 0.85, 0.95);
    for (const sx of [-1, 1]) add(headPivot, sphere(0.01, 8, 6), skin, sx * 0.012, 0.077, 0.11, false);
    add(headPivot, G('lipU', () => new THREE.CapsuleGeometry(0.0065, 0.028, 2, 6).rotateZ(Math.PI / 2)), lip, 0, 0.055, 0.105, false);
    add(headPivot, G('lipL', () => new THREE.CapsuleGeometry(0.0078, 0.024, 2, 6).rotateZ(Math.PI / 2)), lip, 0, 0.044, 0.102, false);
    add(headPivot, sphere(0.026, 10, 8), skin, 0, 0.022, 0.082, false).scale.set(1.15, 0.8, 0.8); // chin
  }
  buildHair(headPivot, info.look?.hair || 'short', hairMat, add);
  if (info.look?.headband) add(headPivot, G('band2', () => new THREE.CylinderGeometry(0.1, 0.103, 0.032, 22, 1, true)), trimMat, 0, 0.17, -0.004, false).scale.set(0.9, 1, 1.02);

  // arms (left arm on +x, right on -x; the model faces +z)
  const arm = (side) => {
    const shoulder = new THREE.Group(); shoulder.position.set(side * 0.225, 0.495, 0); spine.add(shoulder);
    add(shoulder, sphere(0.062, 14, 10), skin, side * 0.01, -0.01, 0).scale.set(1, 1.05, 0.95);
    add(shoulder, lathe('uarm', UPPER_ARM), skin, 0, 0, 0).scale.z = 0.92;
    if (side < 0 && info.look?.sleeve) add(shoulder, G('sleeve2', () => new THREE.CylinderGeometry(0.06, 0.05, 0.22, 12)), trimMat, 0, -0.17, 0, false);
    const elbow = new THREE.Group(); elbow.position.y = -0.31; shoulder.add(elbow);
    add(elbow, sphere(0.04, 10, 8), skin);
    add(elbow, lathe('farm', FOREARM), skin, 0, 0, 0).scale.z = 0.85;
    const hand = new THREE.Group(); hand.position.y = -0.27; elbow.add(hand);
    add(hand, handGeo(), skin);
    return { shoulder, elbow, hand };
  };
  const L = arm(1), R = arm(-1);
  // legs
  const leg = (side) => {
    const hip = new THREE.Group(); hip.position.set(side * 0.1, -0.02, 0); hips.add(hip);
    add(hip, lathe('thigh', THIGH), skin, 0, 0, 0).scale.z = 0.95;
    add(hip, lathe('shortsLeg', SHORTS_LEG, 18), shortsMat, 0, -0.02, 0);
    add(hip, G('legStripe', () => new THREE.CylinderGeometry(0.119, 0.12, 0.025, 18, 1, true)), trimMat, 0, -0.355, 0, false);
    const knee = new THREE.Group(); knee.position.y = -0.47; hip.add(knee);
    add(knee, sphere(0.055, 12, 8), skin, 0, 0, 0.006).scale.set(1, 1, 1.05);
    add(knee, lathe('shin', SHIN), skin, 0, 0, 0).scale.z = 0.95;
    add(knee, G('sock2', () => new THREE.CylinderGeometry(0.042, 0.038, 0.14, 12)), sockMat, 0, -0.39, 0, false);
    const ankle = new THREE.Group(); ankle.position.y = -0.47; knee.add(ankle);
    add(ankle, shoeGeo(), shoeMat, 0, -0.006, 0.055);
    add(ankle, soleGeo(), soleMat, 0, -0.05, 0.055, false);
    add(ankle, G('swoosh', () => new THREE.BoxGeometry(0.124, 0.018, 0.15).rotateX(-0.25)), shoeAccent, 0, -0.012, 0.04, false);
    return { hip, knee, ankle };
  };
  const LL = leg(1), RL = leg(-1);
  mergeStatic(root);
  root.traverse(o => { if (o.isMesh) o.receiveShadow = false; });

  const s = info.height / 2.0; root.scale.setScalar(s);
  const joints = { hips, spine, headPivot, L, R, LL, RL, body };
  const pose = blankPose(), cur = blankPose();
  return { root, joints, pose, cur, mats, jerseyTex: jt, phase: Math.random() * 6, info, scale: s, spinT: 0 };
}

// Fewer draw calls: inside each joint, merge the rigid parts that share a material into one mesh.
function mergeStatic(root) {
  const groups = []; root.traverse(o => { if (o.isGroup || o === root) groups.push(o); });
  for (const g of groups) {
    const byMat = new Map();
    for (const c of g.children) if (c.isMesh) { if (!byMat.has(c.material)) byMat.set(c.material, []); byMat.get(c.material).push(c); }
    for (const [mat, list] of byMat) {
      if (list.length < 2) continue;
      const geos = list.map(m => { m.updateMatrix(); let ge = m.geometry.clone(); if (ge.index) ge = ge.toNonIndexed(); ge.applyMatrix4(m.matrix); for (const k of Object.keys(ge.attributes)) if (!['position', 'normal'].includes(k)) ge.deleteAttribute(k); return ge; });
      const needUv = !!mat.map;
      const merged = needUv ? null : mergeGeometries(geos); geos.forEach(x => x.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, mat); mesh.castShadow = list.some(m => m.castShadow); mesh.userData.owned = true;
      list.forEach(m => g.remove(m)); g.add(mesh);
    }
  }
}

function buildHair(hp, style, mat, add) {
  const cap = (r, t, sx = 0.92, sy = 1.12, sz = 1.04) => { const m = add(hp, G(`hcap${r}_${t}`, () => new THREE.SphereGeometry(r, 22, 14, 0, Math.PI * 2, 0, t)), mat, 0, 0.112, -0.006, false); m.scale.set(sx, sy, sz); m.rotation.x = -0.18; return m; };
  switch (style) {
    case 'bald': return;
    case 'buzz': cap(0.113, 1.2); return;
    case 'fade': cap(0.116, 0.95, 0.93, 1.16, 1.05); cap(0.112, 1.35, 0.9, 1.1, 1.02); return;
    case 'short': cap(0.119, 1.3, 0.94, 1.15, 1.06); return;
    case 'afro': { const a = add(hp, sphere(0.155, 20, 16), mat, 0, 0.165, -0.02, false); a.scale.set(1, 0.88, 1); cap(0.117, 1.35); return; }
    case 'curly': cap(0.118, 1.25, 0.94, 1.14, 1.06); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = 0.05 + (i % 3) * 0.017; add(hp, sphere(0.028, 8, 6), mat, Math.cos(a) * r, 0.205 + (i % 2) * 0.012, Math.sin(a) * r - 0.01, false); } return;
    case 'twists': cap(0.117, 1.3); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = 0.045 + (i % 3) * 0.022; const t = add(hp, G('twist2', () => new THREE.CapsuleGeometry(0.012, 0.06, 2, 5)), mat, Math.cos(a) * r, 0.215, Math.sin(a) * r - 0.01, false); t.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); } return;
    case 'braids': cap(0.118, 1.42); for (let i = -4; i <= 4; i++) { const b = add(hp, G('braid2', () => new THREE.CapsuleGeometry(0.009, 0.15, 2, 5)), mat, i * 0.021, 0.04, -0.1 + Math.abs(i) * 0.004, false); b.rotation.x = 0.28; } return;
  }
  cap(0.119, 1.3);
}

function blankPose() {
  return { lean: 0, twist: 0, side: 0, crouch: 0, head: 0,
    lsx: 0, lsz: 0.08, lel: -0.25, rsx: 0, rsz: -0.08, rel: -0.25, lhand: 0, rhand: 0,
    lhip: 0, lknee: 0.05, lank: 0, rhip: 0, rknee: 0.05, rank: 0, bodyY: 0, spin: 0 };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Choose the target pose from the simulated player and blend the joints toward it.
export function animatePlayer(model, p, ball, dt, time) {
  const P = model.pose; Object.assign(P, blankPose());
  const speed = p.moveSpeed || 0;
  const a = p.action;
  const hasBall = ball.holder === p.id;
  // locomotion cycle (also when sliding in a defensive stance)
  model.phase += dt * (speed > 0.2 ? 2.3 + speed * 1.45 : 0);
  const ph = model.phase;
  const run = clamp(speed / 6.5, 0, 1);
  if (speed > 0.25) {
    const A = 0.25 + 0.6 * run;
    P.lhip = Math.sin(ph) * A; P.rhip = -Math.sin(ph) * A;
    P.lknee = 0.15 + Math.max(0, Math.sin(ph + 1.6)) * (0.5 + 0.9 * run); P.rknee = 0.15 + Math.max(0, Math.sin(ph + 1.6 + Math.PI)) * (0.5 + 0.9 * run);
    P.lsx = -Math.sin(ph) * A * 0.9; P.rsx = Math.sin(ph) * A * 0.9; P.lel = -0.5 - run * 0.8; P.rel = -0.5 - run * 0.8;
    P.bodyY = Math.abs(Math.sin(ph)) * 0.02 * run; P.lean = 0.08 + run * 0.18;
  } else {
    const br = Math.sin(time * 1.6 + model.phase) * 0.012;
    P.bodyY = br * 0.5; P.lsz = 0.12 + br; P.rsz = -0.12 - br; P.lknee = 0.12; P.rknee = 0.12; P.lhip = -0.06; P.rhip = -0.06;
  }
  if (p.stance) {
    P.crouch = 0.11; P.lhip = -0.15 + P.lhip * 0.3; P.rhip = -0.15 + P.rhip * 0.3; P.lknee = 0.2 + P.lknee * 0.3; P.rknee = 0.2 + P.rknee * 0.3;
    P.lsx = -0.45; P.rsx = -0.45; P.lsz = 0.95; P.rsz = -0.95; P.lel = -0.5; P.rel = -0.5; P.lean = 0.3;
  }
  // dribbling arm follows the ball
  if (hasBall && (!a || a.type === 'move')) {
    const u = p.dribbleU, s = u < 0.5 ? 1 - u * 2 : u * 2 - 1;
    const pump = 1 - s;
    const leftHand = p.dribbleHand > 0;
    const sx = -0.35 - pump * 0.25, el = -0.95 + pump * 0.75;
    if (leftHand) { P.lsx = sx; P.lsz = 0.25; P.lel = el; P.lhand = -0.6 + pump * 0.6; P.rsx = -0.5; P.rel = -1.0; P.rsz = -0.35; }
    else { P.rsx = sx; P.rsz = -0.25; P.rel = el; P.rhand = -0.6 + pump * 0.6; P.lsx = -0.5; P.lel = -1.0; P.lsz = 0.35; }
    P.lean = Math.max(P.lean, 0.18); P.crouch = Math.max(P.crouch, 0.05);
  }
  if (a) {
    const t = a.t;
    switch (a.type) {
      case 'shoot': {
        const s = a.shot;
        if (s === 'layup' || s === 'floater') {
          const k = clamp(t / Math.max(0.15, a.peak), 0, 1);
          P.rsx = -1.2 - 1.7 * k; P.rel = -1.2 + 1.1 * k; P.rsz = -0.1; P.lsx = -1.0 - 0.6 * k; P.lel = -0.8; P.lsz = 0.3;
          if (p.y > 0.02) { P.lhip = -1.3; P.lknee = 1.6; P.rhip = 0.15; P.rknee = 0.3; } else { P.crouch = 0.08 * k; }
          if (a.released) { P.rsx = -2.9; P.rel = -0.15; P.rhand = 0.6; }
        } else if (s === 'dunk') {
          P.rsx = -2.95; P.lsx = -2.95; P.rel = -0.3; P.lel = -0.3; P.rsz = -0.15; P.lsz = 0.15;
          if (p.y > 0.02) { P.lhip = -0.9; P.lknee = 1.5; P.rhip = -0.2; P.rknee = 1.2; }
          else { P.crouch = 0.12; P.rsx = -1.0; P.lsx = -1.0; P.rel = -1.3; P.lel = -1.3; }
        } else {
          // jump shot: dip, rise, set point, release, follow-through
          const gather = a.released ? 0 : clamp(1 - t / Math.max(0.12, a.jumpAt ?? 0.2), 0, 1);
          const set = a.released ? 1 : clamp(t / a.peak, 0, 1);
          P.crouch = 0.11 * gather; P.lhip = 0; P.rhip = 0; P.lknee = 0.1; P.rknee = 0.1;
          P.rsx = -1.3 - 1.25 * set; P.rsz = -0.12; P.rel = -1.7 + (a.released ? 1.6 : 0.2 * set);
          P.lsx = -1.25 - 1.1 * set; P.lsz = 0.35; P.lel = -1.4;
          if (a.released) { P.rhand = 0.9; P.lsx = -2.2; P.lsz = 0.55; }
          if (s === 'fadeaway') P.lean = -0.25;
          if (s === 'hook') { P.rsz = -1.4; P.rsx = -1.7; P.rel = -0.2; P.lsx = -0.7; P.twist = 0.6; }
          if (s === 'freethrow') { P.crouch = 0.1 * gather; }
          if (p.y > 0.02) { P.lknee = 0.25; P.rknee = 0.25; P.lank = 0.5; P.rank = 0.5; P.lhip = 0.05; P.rhip = 0.05; }
        }
        P.head = -0.15;
        break;
      }
      case 'dunkHang': P.rsx = -3.05; P.lsx = -3.05; P.rel = -0.1; P.lel = -0.1; P.lhip = -0.4; P.rhip = -0.1; P.lknee = 1.1; P.rknee = 0.6; break;
      case 'pass': { const k = clamp(t / a.release, 0, 1); const lob = a.lob ? -0.9 : 0; P.lsx = -1.0 - 0.5 * k + lob; P.rsx = -1.0 - 0.5 * k + lob; P.lel = -1.6 + 1.5 * k; P.rel = -1.6 + 1.5 * k; P.lsz = 0.2; P.rsz = -0.2; P.lean = 0.2; break; }
      case 'steal': { const k = Math.sin(clamp(t / 0.36, 0, 1) * Math.PI); P.rsx = -0.6 - 0.8 * k; P.rel = -0.6 + 0.5 * k; P.rsz = 0.2 * k; P.lean = 0.25 + 0.3 * k; P.crouch = 0.08; P.twist = -0.3 * k; break; }
      case 'jump': case 'contest': P.lsx = -2.95; P.rsx = -2.95; P.lel = -0.15; P.rel = -0.15; P.lsz = 0.12; P.rsz = -0.12; if (p.y > 0.02) { P.lknee = 0.6; P.rknee = 0.6; P.lhip = -0.3; P.rhip = -0.3; } else { P.crouch = 0.08; P.lknee = 0.1; P.rknee = 0.1; } break;
      case 'stumble': { const k = Math.sin(clamp(t / a.dur, 0, 1) * Math.PI); P.lean = -0.35 * k; P.lsz = 0.9 * k; P.rsz = -0.9 * k; P.lsx = -0.8 * k; P.rsx = 0.4 * k; if (a.fall) { P.crouch = 0.2 * k; P.lknee = 0.5 * k; P.rknee = 0.3 * k; P.lhip = -0.3 * k; P.lean = -0.6 * k; } break; }
      case 'celebrate': { const k = Math.sin(clamp(t / a.dur, 0, 1) * Math.PI); P.rsx = -2.9 * k; P.rel = -0.2; P.lsx = -1.6 * k; P.lel = -1.4 * k; P.lsz = 0.5 * k; P.head = -0.3 * k; break; }
      case 'move': {
        const k = clamp(t / a.dur, 0, 1), sw = Math.sin(k * Math.PI);
        if (a.kind === 'cross' || a.kind === 'btl') { P.side = (p.dribbleHand > 0 ? -1 : 1) * 0.25 * sw; P.crouch = 0.09 * sw; P.lhip = -0.3 * sw; P.rhip = 0.2 * sw; P.lknee = 0.4 * sw; }
        if (a.kind === 'btb') { P.twist = 0.4 * sw; P.crouch = 0.08 * sw; }
        if (a.kind === 'hesi' || a.kind === 'sizeup') { P.crouch = 0.05 + 0.08 * sw; P.lean = 0.35 * sw; P.head = -0.1; }
        if (a.kind === 'stepback') { P.lean = -0.15 * sw; P.lhip = 0.5 * sw; P.rhip = -0.3 * sw; P.lknee = 0.6 * sw; }
        if (a.kind === 'spin') { P.spin = k * Math.PI * 2; P.crouch = 0.1 * sw; }
        break;
      }
    }
  }
  if (p.y > 0.02 && (!a || a.type === 'jump')) { P.lank = 0.4; P.rank = 0.4; }
  // blend
  const C = model.cur, k = 1 - Math.exp(-dt * 16);
  for (const key in P) C[key] += (P[key] - C[key]) * (key === 'spin' ? 1 : k);
  apply(model, C);
}

function apply(model, C) {
  const J = model.joints;
  // legs: knees bend backward; a crouch bends hips, knees and ankles together
  const lh = C.lhip - C.crouch * 3.2, lk = C.lknee + C.crouch * 6, rh = C.rhip - C.crouch * 3.2, rk = C.rknee + C.crouch * 6;
  J.LL.hip.rotation.x = lh; J.LL.knee.rotation.x = lk; J.LL.ankle.rotation.x = C.lank - C.crouch * 2.8;
  J.RL.hip.rotation.x = rh; J.RL.knee.rotation.x = rk; J.RL.ankle.rotation.x = C.rank - C.crouch * 2.8;
  // keep the lower foot on the floor
  const drop = (h, k) => 0.47 * (2 - Math.cos(h) - Math.cos(h + k));
  J.body.position.y = C.bodyY - Math.min(drop(lh, lk), drop(rh, rk)) + 0.005;
  J.body.rotation.y = C.spin;
  J.hips.rotation.z = C.side * 0.5;
  J.spine.rotation.x = C.lean; J.spine.rotation.y = C.twist; J.spine.rotation.z = -C.side * 0.6;
  J.headPivot.rotation.x = C.head - C.lean * 0.6;
  J.L.shoulder.rotation.set(C.lsx, 0, C.lsz); J.L.elbow.rotation.x = C.lel; J.L.hand.rotation.x = C.lhand;
  J.R.shoulder.rotation.set(C.rsx, 0, C.rsz); J.R.elbow.rotation.x = C.rel; J.R.hand.rotation.x = C.rhand;
}

export function disposePlayer(model) {
  model.mats.forEach(m => m.dispose()); model.jerseyTex.dispose();
  model.root.traverse(o => { if (o.isMesh && o.userData.owned) o.geometry.dispose(); });
}
export function disposePlayerGeometry() { for (const g of geoCache.values()) g.dispose(); geoCache.clear(); }
