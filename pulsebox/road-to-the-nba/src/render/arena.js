// Venue builder: walls, ceiling, seating, instanced animated crowds, scoreboards, LED boards, benches, lights.
// Everything here is built when a match starts and disposed when it ends (memory cleanup between arenas).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COURT } from '../data/rulesets.js';
import { banner, ledBoard, scoreboardFace, wallTexture, chainLink, windows } from './textures.js';

const SKIN = ['#f1c9a5', '#e0ac7e', '#c68a5d', '#a26a42', '#7d4e2d', '#5a3720'];

export function buildArena(def, home, away, quality) {
  const group = new THREE.Group();
  const uniforms = { uTime: { value: 0 }, uHype0: { value: 0.2 }, uHype1: { value: 0.2 }, uWave: { value: -1 } };
  const rnd = mulberry(def.id.length * 977);
  const seats = []; // {x,y,z,rot,side}
  const steps = [];
  const L = COURT.halfL, W = COURT.halfW;
  const S = def.seating, lt0 = def.light;
  const density = Math.min(1, (S.density || 0.5) * quality.crowd);

  // ---------- structure ----------
  if (def.walls) {
    const wt = wallTexture(def.walls.color, def.walls.accent); wt.repeat.set(6, 1);
    const wallMat = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9 });
    const { distX: X, distZ: Z, height: H } = def.walls;
    for (const [w, x, z, ry] of [[X * 2, 0, -Z, 0], [X * 2, 0, Z, Math.PI], [Z * 2, -X, 0, Math.PI / 2], [Z * 2, X, 0, -Math.PI / 2]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallMat); m.position.set(x, H / 2, z); m.rotation.y = ry; group.add(m);
    }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, Z * 2), new THREE.MeshStandardMaterial({ color: def.ceiling, roughness: 1 }));
    ceil.rotation.x = Math.PI / 2; ceil.position.y = H; group.add(ceil);
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(X * 2, Z * 2), new THREE.MeshStandardMaterial({ color: def.walls.color, roughness: 1 }));
    outer.rotation.x = -Math.PI / 2; outer.position.y = -0.01; group.add(outer);
    // banners hanging from the rafters / on the walls
    def.banners.forEach((lines, i) => {
      const t = banner(lines, i % 2 ? home.secondary : home.primary, i % 2 ? home.primary : home.secondary);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide }));
      const n = def.banners.length, x = (i - (n - 1) / 2) * 2.6;
      b.position.set(x, H - 2.6, -Z + 0.05); group.add(b); // far wall, away from the camera side
    });
    // light fixtures
    if (def.light.fixtures === 'fluorescent') {
      const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fffbe8').multiplyScalar(3) });
      for (let i = -3; i <= 3; i++) for (const z of [-5, 0, 5]) { const f = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.35), fm); f.position.set(i * 4.2, H - 0.3, z); group.add(f); }
      // trusses
      const tm = new THREE.MeshStandardMaterial({ color: '#8b8b8b', roughness: 0.6, metalness: 0.4 });
      for (let i = -4; i <= 4; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, Z * 2), tm); t.position.set(i * 4.2, H - 0.25, 0); group.add(t); }
    } else {
      const fm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(4) });
      // light beams: soft additive cones from the rig down to the floor (cheap fake volumetric light)
      const beamMat = new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: lt0.beams ?? 0.016, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const beamGeo = new THREE.CylinderGeometry(0.3, 2.2, H - 1.5, 20, 1, true).translate(0, -(H - 1.5) / 2, 0);
      for (let i = -3; i <= 3; i++) for (const z of [-7, 7]) {
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 0.4, 10), fm); f.position.set(i * 5, H - 1.5, z); group.add(f);
        if (quality.lights >= 1 && quality.bloom && i % 2 === 0) { const b = new THREE.Mesh(beamGeo, beamMat); b.position.set(i * 5, H - 1.7, z); b.rotation.z = -i * 0.05; b.rotation.x = z > 0 ? 0.28 : -0.28; group.add(b); }
      }
      const rig = new THREE.Mesh(new THREE.BoxGeometry(L * 2 + 6, 0.2, 0.2), new THREE.MeshStandardMaterial({ color: '#333', metalness: 0.6, roughness: 0.4 }));
      rig.position.set(0, H - 1.2, 7); group.add(rig); const rig2 = rig.clone(); rig2.position.z = -7; group.add(rig2);
    }
  } else {
    // outdoor: ground, fence, skyline, streetlights
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), new THREE.MeshStandardMaterial({ color: '#202326', roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; group.add(ground);
    const ct = chainLink(); ct.repeat.set(30, 3.5);
    const fenceMat = new THREE.MeshStandardMaterial({ map: ct, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6 });
    const FX = L + 3.2, FZ = W + 3.2, FH = 3.6;
    // no fence on the camera side (z+): the broadcast camera stands out there
    for (const [w, x, z, ry] of [[FX * 2, 0, -FZ, 0], [FZ * 2, -FX, 0, Math.PI / 2], [FZ * 2, FX, 0, Math.PI / 2]]) {
      const ftx = ct.clone(); ftx.repeat.set(w / 1.0, FH / 1.0); ftx.needsUpdate = true;
      const fm = fenceMat.clone(); fm.map = ftx;
      const f = new THREE.Mesh(new THREE.PlaneGeometry(w, FH), fm); f.position.set(x, FH / 2, z); f.rotation.y = ry; group.add(f);
    }
    const postMat = new THREE.MeshStandardMaterial({ color: '#777', metalness: 0.7, roughness: 0.4 });
    for (let x = -FX; x <= FX + 0.01; x += FX / 4) for (const z of [-FZ]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, FH, 6), postMat); p.position.set(x, FH / 2, z); group.add(p); }
    // skyline
    for (let i = 0; i < 46; i++) {
      const a = i / 46 * Math.PI * 2, r = 70 + rnd() * 50, h = 15 + rnd() * 60, w = 8 + rnd() * 14;
      const t = windows(i + 1); t.repeat.set(Math.round(w / 4), Math.round(h / 8));
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshBasicMaterial({ map: t, color: '#ffffff' }));
      b.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); b.rotation.y = -a; group.add(b);
    }
    // streetlights (also real light sources)
    const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff1cc').multiplyScalar(4) });
    const sBeam = new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.035, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const sGeo = new THREE.CylinderGeometry(0.3, 4.2, 8, 20, 1, true).translate(0, -4, 0);
    for (const [x, z] of [[-9, FZ + 0.6], [9, FZ + 0.6], [-9, -FZ - 0.6], [9, -FZ - 0.6]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 8, 8), postMat); pole.position.set(x, 4, z); group.add(pole);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.4), lampMat); head.position.set(x, 8, z - Math.sign(z) * 0.5); group.add(head);
      if (quality.bloom) { const bm = new THREE.Mesh(sGeo, sBeam); bm.position.set(x, 7.9, z - Math.sign(z) * 0.5); bm.rotation.x = Math.sign(z) * 0.25; group.add(bm); }
      if (quality.lights >= 2) {
        const sl = new THREE.SpotLight('#ffd9a0', 60, 30, 0.9, 0.6, 1.4); sl.position.set(x, 8, z - Math.sign(z) * 0.5); sl.target.position.set(x * 0.6, 0, 0); group.add(sl, sl.target);
      }
    }
  }

  // ---------- seating ----------
  const stepMat = new THREE.MeshStandardMaterial({ color: S.type === 'bleachers' ? '#b9905e' : '#2a2d33', roughness: 0.8 });
  const addRow = (side, i, upperOffset = 0) => {
    const d = S.start + i * S.rowDepth + upperOffset * 0, y = 0.35 + i * S.rowRise;
    const horiz = side[0] === 'z';
    const sign = side[1] === '+' ? 1 : -1;
    const span = horiz ? (S.type === 'bleachers' ? 12.5 : L + d * 0.55) : (W + d * 0.3);
    const dist = horiz ? W + d : L + d + 0.8;
    // step
    const geo = horiz ? new THREE.BoxGeometry(span * 2, y, S.rowDepth) : new THREE.BoxGeometry(S.rowDepth, y, span * 2);
    geo.translate(horiz ? 0 : sign * (dist + 0.15), y / 2, horiz ? sign * (dist + 0.15) : 0);
    steps.push(geo);
    // the broadcast camera sits in the near (z+) stands: leave those rows below it empty so fans don't block the view
    const underCamera = side === 'z+' && dist < 21.5;
    for (let s = -span + 0.3; s < span - 0.2; s += 0.56) {
      if (underCamera || rnd() > density) continue;
      const x = horiz ? s : sign * dist, z = horiz ? sign * dist : s;
      seats.push({ x, y, z, rot: Math.atan2(-x * 0.15, -z) , face: horiz ? (sign > 0 ? Math.PI : 0) : (sign > 0 ? -Math.PI / 2 : Math.PI / 2), side: (horiz ? x : -sign) > 0 ? 1 : 0, sit: true });
    }
  };
  if (S.type === 'bleachers' || S.type === 'bowl') {
    for (const side of S.sides) for (let i = 0; i < S.rows; i++) addRow(side, i);
  }
  if (S.upper) {
    const save = { ...S };
    S.start = S.start + S.rows * S.rowDepth + 3; const baseRise = 0.35 + S.rows * S.rowRise + 3.5;
    for (const side of S.sides) for (let i = 0; i < 14; i++) {
      const before = seats.length;
      addRow(side, i);
      for (let k = before; k < seats.length; k++) seats[k].y += baseRise - 0.35;
      steps[steps.length - 1].translate(0, baseRise - 0.35, 0);
    }
    Object.assign(S, save);
    // upper bowl facade with an LED ribbon
    if (def.led) {
      const rt = ledBoard(['HARBOR CITY', 'TIDES', 'EVERY LEGEND STARTS SOMEWHERE', 'PULSEFORM', 'DEFENSE!', 'MAKE SOME NOISE'], ['#0e2a4f', home.primary, '#111', '#5a1fa0', '#8a0f0f', '#0e2a4f']);
      rt.repeat.set(2, 1);
      const ribbonMat = new THREE.MeshBasicMaterial({ map: rt, color: new THREE.Color(2, 2, 2) });
      const yR = 0.35 + S.rows * S.rowRise + 2.2;
      const dZ = W + S.start + S.rows * S.rowDepth + 0.5, dX = L + S.start + S.rows * S.rowDepth + 1.2;
      for (const [w, x, z, ry] of [[dX * 2, 0, -dZ, 0], [dX * 2, 0, dZ, Math.PI], [dZ * 2, -dX, 0, Math.PI / 2], [dZ * 2, dX, 0, -Math.PI / 2]]) {
        const r = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.1), ribbonMat); r.position.set(x, yR, z); r.rotation.y = ry; group.add(r);
      }
      uniforms.ribbon = rt;
    }
  }
  if (steps.length) { const g = mergeGeometries(steps); const m = new THREE.Mesh(g, stepMat); m.receiveShadow = true; group.add(m); steps.forEach(s => s.dispose()); }
  if (S.type === 'standing') {
    const FX = L + 4.2, FZ = W + 4.2;
    for (let i = 0; i < 90 * density; i++) {
      const side = Math.floor(rnd() * 4);
      const t = rnd() * 2 - 1;
      const x = side < 2 ? t * FX : (side === 2 ? -1 : 1) * (FX + rnd() * 1.5);
      const z = side < 2 ? (side === 0 ? -1 : 1) * (FZ + rnd() * 1.5) : t * FZ;
      seats.push({ x, y: 0, z, face: Math.atan2(-x, -z), side: x > 0 ? 1 : 0, sit: false });
    }
  }
  // benches, scorer's table, coaching staff (sideline z-)
  if (def.walls) {
    const tableMat = new THREE.MeshStandardMaterial({ color: '#15171b', roughness: 0.6 });
    const table = new THREE.Mesh(new THREE.BoxGeometry(7, 0.8, 0.7), tableMat); table.position.set(0, 0.4, -W - 1.5); table.castShadow = true; group.add(table);
    if (def.led) {
      const t = ledBoard(['ROAD TO THE NBA', home.city.toUpperCase(), 'PULSEFORM'], [home.primary, '#111', '#5a1fa0'], 1024, 64);
      const fr = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.6), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.9, 1.9, 1.9) })); fr.position.set(0, 0.45, -W - 1.14); group.add(fr); uniforms.table = t;
      // baseline LED boards
      const bt = ledBoard(['PULSEFORM', 'DEFENSE', home.name.toUpperCase(), '3 POINTS'], [home.primary, '#8a0f0f', '#111', '#0e6e3a'], 1024, 64);
      for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.9, 10), [new THREE.MeshBasicMaterial({ map: bt, color: new THREE.Color(1.9, 1.9, 1.9) }), new THREE.MeshBasicMaterial({ map: bt, color: new THREE.Color(1.9, 1.9, 1.9) }), tableMat, tableMat, tableMat, tableMat]); b.position.set(s * (L + 2.9), 0.45, 0); group.add(b); }
      uniforms.baseline = bt;
    }
    const chairMat = new THREE.MeshStandardMaterial({ color: '#30343a', roughness: 0.7 });
    for (const [s, team] of [[-1, home], [1, away]]) for (let i = 0; i < 6; i++) {
      const x = s * (4.5 + i * 0.75), z = -W - 1.5;
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), chairMat); c.position.set(x, 0.23, z); group.add(c);
      seats.push({ x, y: 0.0, z, face: 0, side: s < 0 ? 0 : 1, sit: true, color: team.primary, bench: true });
    }
    // coaches standing at the end of each bench
    for (const s of [-1, 1]) seats.push({ x: s * 4.0, y: 0, z: -W - 0.9, face: 0, side: s < 0 ? 0 : 1, sit: false, color: '#1d1f24', bench: true });
  }

  // ---------- crowd (two instanced meshes: clothes and heads) ----------
  let crowd = null;
  if (seats.length) {
    // seated fans: a shaped torso and sleeves (tinted by the instance colour), dark trousers, a head and hair
    const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const shirt = [1, 1, 1], pants = [0.22, 0.23, 0.28];
    const torsoPts = [[0.12, 0.36], [0.15, 0.44], [0.17, 0.58], [0.19, 0.72], [0.15, 0.82], [0.06, 0.87]].map(([r, y]) => new THREE.Vector2(r, y));
    const bodyGeo = mergeGeometries([
      tint(new THREE.LatheGeometry(torsoPts, 8).scale(1.05, 1, 0.7), shirt),
      tint(new THREE.CapsuleGeometry(0.05, 0.26, 1, 5).rotateX(-0.45).translate(0.22, 0.6, 0.06), shirt),
      tint(new THREE.CapsuleGeometry(0.05, 0.26, 1, 5).rotateX(-0.45).translate(-0.22, 0.6, 0.06), shirt),
      tint(new THREE.CapsuleGeometry(0.075, 0.3, 1, 5).rotateX(Math.PI / 2).translate(0.09, 0.38, 0.17), pants),
      tint(new THREE.CapsuleGeometry(0.075, 0.3, 1, 5).rotateX(Math.PI / 2).translate(-0.09, 0.38, 0.17), pants),
      tint(new THREE.CapsuleGeometry(0.06, 0.3, 1, 5).translate(0.09, 0.18, 0.34), pants),
      tint(new THREE.CapsuleGeometry(0.06, 0.3, 1, 5).translate(-0.09, 0.18, 0.34), pants),
    ]);
    const headGeo = mergeGeometries([new THREE.SphereGeometry(0.098, 8, 6).scale(0.9, 1.1, 0.98).translate(0, 1.0, 0), new THREE.CylinderGeometry(0.045, 0.05, 0.1, 5, 1, true).translate(0, 0.88, 0)]);
    const hairGeo = new THREE.SphereGeometry(0.104, 8, 4, 0, Math.PI * 2, 0, 1.3).scale(0.92, 1.08, 1).rotateX(-0.2).translate(0, 1.012, -0.01);
    const N = seats.length;
    const phase = new Float32Array(N), sideA = new Float32Array(N);
    const mk = (geo) => {
      const mat = new THREE.MeshLambertMaterial({ vertexColors: !!geo.attributes.color });
      mat.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, { uTime: uniforms.uTime, uHype0: uniforms.uHype0, uHype1: uniforms.uHype1, uWave: uniforms.uWave });
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPhase; attribute float aSide; uniform float uTime, uHype0, uHype1, uWave;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            float hype = mix(uHype0, uHype1, aSide);
            float bob = sin(uTime * (5.0 + aPhase * 3.0) + aPhase * 40.0);
            float stand = smoothstep(0.5, 0.9, hype + aPhase * 0.25 - 0.1);
            float ang = atan(instanceMatrix[3][2], instanceMatrix[3][0]);
            float wv = uWave > -0.5 ? smoothstep(0.45, 0.0, abs(mod(ang - uWave + 3.14159, 6.28318) - 3.14159)) : 0.0;
            transformed.y += max(bob, 0.0) * (0.015 + hype * 0.1) + stand * 0.24 + wv * 0.38;
            if (position.y > 0.42 && position.y < 0.8 && abs(position.x) > 0.19 && position.z > -0.1) transformed.y += (stand + wv) * 0.4;`);
      };
      const im = new THREE.InstancedMesh(geo, mat, N);
      im.geometry.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
      im.geometry.setAttribute('aSide', new THREE.InstancedBufferAttribute(sideA, 1));
      im.frustumCulled = false;
      return im;
    };
    const bodies = mk(bodyGeo), heads = mk(headGeo), hair = mk(hairGeo);
    const HAIRC = ['#141010', '#2b1d14', '#4a3020', '#7a5230', '#c9a15a', '#9c3b1b', '#9a9a9a'];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    seats.forEach((s, i) => {
      q.setFromAxisAngle(up, s.face);
      const sc = 0.92 + rnd() * 0.16;
      m4.compose(new THREE.Vector3(s.x, s.y + (s.sit ? -0.15 : 0.25), s.z), q, new THREE.Vector3(sc, sc, sc));
      bodies.setMatrixAt(i, m4); heads.setMatrixAt(i, m4);
      const r = rnd();
      if (r < 0.1) hair.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); // bald
      else { hair.setMatrixAt(i, m4); hair.setColorAt(i, col.set(r < 0.3 ? (s.side ? away.primary : home.primary) : HAIRC[Math.floor(rnd() * HAIRC.length)])); } // some wear team caps
      const fan = s.color || (rnd() < 0.55 ? (s.side ? (rnd() < 0.5 ? away.primary : away.secondary) : (rnd() < 0.5 ? home.primary : home.secondary)) : def.crowdColors[Math.floor(rnd() * def.crowdColors.length)]);
      bodies.setColorAt(i, col.set(fan).offsetHSL(0, 0, (rnd() - 0.5) * 0.1));
      heads.setColorAt(i, col.set(SKIN[Math.floor(rnd() * SKIN.length)]));
      phase[i] = rnd(); sideA[i] = s.side;
    });
    bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true; hair.instanceMatrix.needsUpdate = true;
    if (!hair.instanceColor) hair.setColorAt(0, col.set('#141010'));
    group.add(bodies, heads, hair);
    crowd = { bodies, heads, hair, count: N };
  }

  // ---------- scoreboard ----------
  let board = null;
  if (def.scoreboard !== 'none') {
    const face = scoreboardFace();
    const screen = new THREE.MeshBasicMaterial({ map: face.texture, color: new THREE.Color(2.2, 2.2, 2.2) });
    if (def.scoreboard === 'center') {
      const H = def.walls.height;
      const cube = new THREE.Mesh(new THREE.BoxGeometry(6, 3.4, 4.2), [screen, screen, new THREE.MeshStandardMaterial({ color: '#111' }), new THREE.MeshStandardMaterial({ color: '#111' }), screen, screen]);
      cube.position.set(0, H - 6, 0); group.add(cube);
      const ring = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.4, 4.5), new THREE.MeshBasicMaterial({ color: home.primary })); ring.position.set(0, H - 7.9, 0); group.add(ring);
    } else {
      const X = def.walls.distX;
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), screen); panel.position.set(-X + 0.12, 5.5, 0); panel.rotation.y = Math.PI / 2; group.add(panel);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.3, 6.3), new THREE.MeshStandardMaterial({ color: '#222' })); frame.position.set(-X + 0.02, 5.5, 0); group.add(frame);
    }
    board = face;
  }

  // ---------- lights ----------
  const lt = def.light;
  const hemi = new THREE.HemisphereLight(lt.hemi[0], lt.hemi[1], lt.hemi[2]); group.add(hemi);
  const amb = new THREE.AmbientLight('#ffffff', lt.ambient); group.add(amb);
  const key = new THREE.DirectionalLight(lt.key[0], lt.key[1]);
  key.position.set(6, 24, 9); key.target.position.set(0, 0, 0);
  if (quality.shadows) {
    key.castShadow = true; key.shadow.mapSize.set(quality.shadowSize, quality.shadowSize);
    const c = key.shadow.camera; c.left = -17; c.right = 17; c.top = 11; c.bottom = -11; c.near = 5; c.far = 50; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  }
  group.add(key, key.target);
  if (lt.fixtures === 'spots' && quality.lights >= 2) {
    for (const s of [-1, 1]) { const sp = new THREE.SpotLight('#ffffff', 220, 40, 0.5, 0.5, 1.2); sp.position.set(s * 8, 20, 0); sp.target.position.set(s * 8, 0, 0); group.add(sp, sp.target); }
  }

  let lastBoard = '';
  function drawBoard(st) {
    if (!board) return;
    const key = `${st.s0}|${st.s1}|${st.clock}|${st.shot}|${st.period}|${st.f0}|${st.f1}`;
    if (key === lastBoard) return; lastBoard = key;
    const g = board.ctx;
    g.fillStyle = '#050507'; g.fillRect(0, 0, 512, 256);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 34px Impact, "Arial Black", sans-serif';
    g.fillStyle = home.primary; g.fillRect(16, 14, 150, 44); g.fillStyle = away.primary; g.fillRect(346, 14, 150, 44);
    g.fillStyle = '#fff'; g.fillText(st.a0, 91, 37); g.fillText(st.a1, 421, 37);
    g.font = 'bold 96px "Courier New", monospace'; g.fillStyle = '#ff3b2f';
    g.fillText(String(st.s0), 91, 130); g.fillText(String(st.s1), 421, 130);
    g.fillStyle = '#ffb020'; g.font = 'bold 64px "Courier New", monospace'; g.fillText(st.clock, 256, 60);
    g.font = 'bold 30px Arial, sans-serif'; g.fillStyle = '#fff'; g.fillText(st.period, 256, 118);
    g.fillStyle = '#ff3b2f'; g.font = 'bold 56px "Courier New", monospace'; g.fillText(st.shot, 256, 180);
    g.fillStyle = '#ccc'; g.font = 'bold 20px Arial, sans-serif'; g.fillText(`FOULS ${st.f0}`, 91, 220); g.fillText(`FOULS ${st.f1}`, 421, 220);
    board.texture.needsUpdate = true;
  }

  return {
    group, crowd, uniforms, key,
    update(dt, st) {
      uniforms.uTime.value += dt;
      const sm = (u, v) => { u.value += (v - u.value) * (1 - Math.exp(-dt * 3)); };
      sm(uniforms.uHype0, st.hype0); sm(uniforms.uHype1, st.hype1);
      uniforms.uWave.value = st.wave ? (uniforms.uTime.value * 1.6) % (Math.PI * 2) - Math.PI : -1;
      if (uniforms.ribbon) uniforms.ribbon.offset.x += dt * 0.03;
      if (uniforms.baseline) uniforms.baseline.offset.x += dt * 0.05;
      if (st.board) drawBoard(st.board);
    },
    dispose() {
      group.traverse(o => {
        if (o.isLight) { o.shadow?.map?.dispose(); o.dispose?.(); }
        if (o.geometry) o.geometry.dispose();
        const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
      });
    },
  };
}

function mulberry(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
