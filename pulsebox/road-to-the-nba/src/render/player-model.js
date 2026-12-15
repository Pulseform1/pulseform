// Articulated basketball players built from shaped parts (hips, spine, shoulders, elbows, knees, ankles, head),
// animated by a procedural pose system: every frame the sim state picks a target pose and the joints blend toward it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { jersey } from './textures.js';

const geoCache = new Map();
const G = (key, make) => { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); };
const capsule = (r, l) => G(`cap${r}_${l}`, () => new THREE.CapsuleGeometry(r, l, 4, 10));
const sphere = (r, w = 14, h = 10) => G(`sph${r}_${w}`, () => new THREE.SphereGeometry(r, w, h));
const shoeGeo = () => G('shoe', () => { const g = new THREE.BoxGeometry(0.115, 0.075, 0.29, 2, 1, 3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); if (z > 0.1 && y > 0) p.setY(i, y - 0.02); if (y < 0) p.setX(i, p.getX(i) * 1.08); } g.computeVertexNormals(); return g; });

// Base model is 2.0 m tall; the group is scaled to the player's height.
export function buildPlayer(info, team, detail = 2) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const skin = new THREE.MeshStandardMaterial({ color: info.look?.skin || '#a26a42', roughness: 0.62 });
  const jt = jersey(team.primary, team.secondary, info.number, info.name.split(' ').slice(-1)[0]);
  const jerseyMat = new THREE.MeshStandardMaterial({ map: jt, roughness: 0.75 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: team.primary, roughness: 0.7 });
  const trimMat = new THREE.MeshStandardMaterial({ color: team.secondary, roughness: 0.6 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: info.look?.shoe || (team.secondary === '#ffffff' || team.secondary === '#f2f2f2' ? '#f5f5f5' : '#151515'), roughness: 0.5 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#efefef', roughness: 0.6 });
  const sockMat = new THREE.MeshStandardMaterial({ color: '#f4f4f4', roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: info.look?.hairColor || '#141010', roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1a1210', roughness: 0.5 });
  const mats = [skin, jerseyMat, shortsMat, trimMat, shoeMat, soleMat, sockMat, hairMat, dark];
  const add = (parent, geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; parent.add(m); return m; };

  // hips & spine
  const hips = new THREE.Group(); hips.position.y = 1.0; body.add(hips);
  const shorts = add(hips, G('shorts', () => new THREE.CylinderGeometry(0.19, 0.205, 0.3, 16)), shortsMat, 0, -0.1, 0); shorts.scale.z = 0.72;
  add(hips, G('waist', () => new THREE.TorusGeometry(0.175, 0.018, 6, 20)), trimMat, 0, 0.04, 0).rotation.x = Math.PI / 2;
  const spine = new THREE.Group(); spine.position.y = 0.02; hips.add(spine);
  const torso = add(spine, G('torso', () => new THREE.CylinderGeometry(0.215, 0.17, 0.56, 18, 3)), jerseyMat, 0, 0.29, 0);
  torso.scale.z = 0.62; torso.rotation.y = Math.PI;
  // chest volume under the jersey shoulders
  add(spine, G('chest', () => new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2)), jerseyMat, 0, 0.5, 0).scale.set(1.12, 0.45, 0.66);
  const neck = add(spine, G('neck', () => new THREE.CylinderGeometry(0.052, 0.06, 0.12, 10)), skin, 0, 0.62, 0);
  const headPivot = new THREE.Group(); headPivot.position.y = 0.68; spine.add(headPivot);
  const head = add(headPivot, sphere(0.108, 18, 14), skin, 0, 0.1, 0.005); head.scale.set(0.92, 1.12, 1.0);
  add(headPivot, sphere(0.06, 12, 8), skin, 0, 0.03, 0.045).scale.set(1.2, 0.8, 0.9); // jaw
  if (detail >= 1) {
    // face
    for (const sx of [-1, 1]) {
      add(headPivot, sphere(0.014, 8, 6), dark, sx * 0.037, 0.125, 0.093, false);
      add(headPivot, G('brow', () => new THREE.BoxGeometry(0.035, 0.008, 0.01)), hairMat, sx * 0.037, 0.148, 0.097, false).rotation.z = sx * -0.12;
      add(headPivot, sphere(0.022, 8, 6), skin, sx * 0.1, 0.1, 0.0, false).scale.set(0.5, 1, 0.8); // ears
    }
    add(headPivot, G('nose', () => new THREE.ConeGeometry(0.017, 0.045, 6)), skin, 0, 0.1, 0.108, false).rotation.x = Math.PI / 2.4;
    add(headPivot, G('mouth', () => new THREE.BoxGeometry(0.04, 0.006, 0.01)), dark, 0, 0.06, 0.098, false);
  }
  buildHair(headPivot, info.look?.hair || 'short', hairMat, add);
  if (info.look?.headband) add(headPivot, G('band', () => new THREE.CylinderGeometry(0.106, 0.106, 0.03, 18, 1, true)), trimMat, 0, 0.16, 0, false);

  // arms (left arm on +x, right on -x; the model faces +z)
  const arm = (side) => {
    const shoulder = new THREE.Group(); shoulder.position.set(side * 0.235, 0.53, 0); spine.add(shoulder);
    add(shoulder, sphere(0.068, 12, 8), jerseyMat, 0, 0, 0).scale.set(1, 0.85, 0.9); // jersey shoulder strap / deltoid
    add(shoulder, capsule(0.05, 0.22), skin, 0, -0.16, 0);
    if (side < 0 && info.look?.sleeve) add(shoulder, G('sleeve', () => new THREE.CylinderGeometry(0.056, 0.052, 0.2, 10)), trimMat, 0, -0.17, 0, false);
    const elbow = new THREE.Group(); elbow.position.y = -0.31; shoulder.add(elbow);
    add(elbow, capsule(0.042, 0.2), skin, 0, -0.13, 0);
    const hand = new THREE.Group(); hand.position.y = -0.27; elbow.add(hand);
    add(hand, G('hand', () => new THREE.BoxGeometry(0.06, 0.1, 0.035)), skin, 0, -0.03, 0);
    return { shoulder, elbow, hand };
  };
  const L = arm(1), R = arm(-1);
  // legs
  const leg = (side) => {
    const hip = new THREE.Group(); hip.position.set(side * 0.105, -0.02, 0); hips.add(hip);
    add(hip, capsule(0.078, 0.3), skin, 0, -0.26, 0).scale.z = 0.95;
    add(hip, G('shortLeg', () => new THREE.CylinderGeometry(0.095, 0.1, 0.24, 12)), shortsMat, 0, -0.12, 0);
    const knee = new THREE.Group(); knee.position.y = -0.47; hip.add(knee);
    add(knee, capsule(0.058, 0.32), skin, 0, -0.22, -0.005);
    add(knee, G('sock', () => new THREE.CylinderGeometry(0.052, 0.05, 0.12, 10)), sockMat, 0, -0.38, 0, false);
    const ankle = new THREE.Group(); ankle.position.y = -0.47; knee.add(ankle);
    add(ankle, shoeGeo(), shoeMat, 0, -0.015, 0.06);
    add(ankle, G('sole', () => new THREE.BoxGeometry(0.12, 0.022, 0.3)), soleMat, 0, -0.05, 0.06, false);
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
      const geos = list.map(m => { m.updateMatrix(); const ge = m.geometry.index ? m.geometry.clone() : m.geometry.clone(); ge.applyMatrix4(m.matrix); for (const k of Object.keys(ge.attributes)) if (!['position', 'normal', 'uv'].includes(k)) ge.deleteAttribute(k); return ge; });
      const merged = mergeGeometries(geos); geos.forEach(x => x.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, mat); mesh.castShadow = list.some(m => m.castShadow); mesh.userData.owned = true;
      list.forEach(m => g.remove(m)); g.add(mesh);
    }
  }
}

function buildHair(hp, style, mat, add) {
  const cap = (r, t) => add(hp, G(`cap${r}_${t}`, () => new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, t)), mat, 0, 0.11, -0.004, false);
  switch (style) {
    case 'bald': return;
    case 'buzz': cap(0.112, 1.25).scale.set(0.93, 1.1, 1.03); return;
    case 'fade': cap(0.114, 0.95).scale.set(0.94, 1.15, 1.04); return;
    case 'short': cap(0.118, 1.35).scale.set(0.95, 1.12, 1.05); return;
    case 'afro': { const a = add(hp, sphere(0.165, 16, 12), mat, 0, 0.17, -0.025, false); a.scale.set(1, 0.85, 1); cap(0.115, 1.4); return; }
    case 'curly': cap(0.118, 1.3).scale.set(0.95, 1.12, 1.05); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; add(hp, sphere(0.035, 8, 6), mat, Math.cos(a) * 0.07, 0.2 + (i % 2) * 0.015, Math.sin(a) * 0.07, false); } return;
    case 'twists': cap(0.116, 1.3).scale.set(0.95, 1.12, 1.05); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = 0.05 + (i % 3) * 0.02; const t = add(hp, G('twist', () => new THREE.CylinderGeometry(0.012, 0.016, 0.08, 5)), mat, Math.cos(a) * r, 0.22, Math.sin(a) * r - 0.01, false); t.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); } return;
    case 'braids': cap(0.117, 1.4).scale.set(0.95, 1.12, 1.05); for (let i = -3; i <= 3; i++) { const b = add(hp, G('braid', () => new THREE.CylinderGeometry(0.01, 0.008, 0.16, 5)), mat, i * 0.025, 0.04, -0.1, false); b.rotation.x = 0.25; } return;
  }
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
