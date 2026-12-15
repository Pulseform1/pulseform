// The court: floor, regulation markings for the chosen ruleset, paint, and both baskets with animated nets.
import * as THREE from 'three';
import { COURT } from '../data/rulesets.js';
import { hardwood, asphalt, centerLogo } from './textures.js';

// Build a flat ribbon mesh following a polyline (for court lines)
function ribbon(points, width, out) {
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = -dz / l * width / 2, nz = dx / l * width / 2;
    out.push(ax + nx, 0, az + nz, ax - nx, 0, az - nz, bx + nx, 0, bz + nz, bx + nx, 0, bz + nz, ax - nx, 0, az - nz, bx - nx, 0, bz - nz);
  }
}
const arc = (cx, cz, r, a0, a1, seg = 48) => { const p = []; for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return p; };
function polyMesh(arr, mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m; }

export function buildCourt(rules, style, quality) {
  const group = new THREE.Group();
  const L = COURT.halfL, W = COURT.halfW;
  // floor
  const outdoor = style.surface === 'asphalt';
  const floorTex = outdoor ? asphalt() : hardwood(style.wood || 'maple', quality.texSize);
  floorTex.repeat.set(outdoor ? 8 : 5, outdoor ? 5 : 3);
  // indoors the hardwood gets a varnished clearcoat that catches the arena lights
  const floorMat = outdoor
    ? new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.92, metalness: 0, envMapIntensity: 0.2 })
    : new THREE.MeshPhysicalMaterial({ map: floorTex, roughness: (style.gloss ?? 0.32) + 0.1, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.12, envMapIntensity: 1.1 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(COURT.length + style.apron * 2, COURT.width + style.apron * 2), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; group.add(floor);
  // stained apron outside the lines, and painted lanes
  const overlay = (color, opacity) => new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: outdoor ? 0.9 : 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  if (style.apronColor) {
    const am = overlay(style.apronColor, outdoor ? 0.85 : 0.55), A = style.apron;
    for (const [w, h, x, z] of [[COURT.length + A * 2, A, 0, W + A / 2], [COURT.length + A * 2, A, 0, -W - A / 2], [A, COURT.width, L + A / 2, 0], [A, COURT.width, -L - A / 2, 0]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), am); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.001, z); p.receiveShadow = true; group.add(p);
    }
  }
  if (outdoor && style.courtColor) {
    const cm = overlay(style.courtColor, 0.9);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(COURT.length, COURT.width), cm); p.rotation.x = -Math.PI / 2; p.position.y = 0.0012; p.receiveShadow = true; group.add(p);
  }
  const paintMat = overlay(style.paint, outdoor ? 0.9 : 0.75);
  const laneW = rules.laneWidth, laneLen = COURT.boardFromBaseline + COURT.ftFromBoard;
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(laneLen, laneW), paintMat); p.rotation.x = -Math.PI / 2; p.position.set(s * (L - laneLen / 2), 0.002, 0); p.receiveShadow = true; group.add(p);
  }
  // center logo
  if (style.logo) {
    const lg = new THREE.Mesh(new THREE.CircleGeometry(COURT.centerCircle - 0.03, 48), new THREE.MeshStandardMaterial({ map: centerLogo(style.logo[0], style.logo[1], style.logo[2], style.logo[3]), transparent: true, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    lg.rotation.x = -Math.PI / 2; lg.rotation.z = Math.PI / 2; lg.position.y = 0.003; group.add(lg);
  }
  // lines
  const v = [], lw = 0.05;
  ribbon([[-L, -W], [L, -W], [L, W], [-L, W], [-L, -W]], lw, v);
  ribbon([[0, -W], [0, W]], lw, v);
  ribbon(arc(0, 0, COURT.centerCircle, 0, Math.PI * 2, 64), lw, v);
  for (const s of [-1, 1]) {
    const rimX = s * COURT.rimX, ftX = s * (COURT.boardX - COURT.ftFromBoard), hw = laneW / 2;
    ribbon([[s * L, -hw], [ftX, -hw], [ftX, hw], [s * L, hw]], lw, v);
    // free-throw circle (solid half toward center court, the other half shown too for simplicity)
    ribbon(arc(ftX, 0, 1.83, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2, 32), lw, v);
    for (let k = 0; k < 8; k++) { const a0 = (s > 0 ? -Math.PI / 2 : Math.PI / 2) + k * Math.PI / 8; ribbon(arc(ftX, 0, 1.83, a0, a0 + Math.PI / 16, 4), lw, v); }
    // three-point line
    const R = rules.threeArc, c = Math.min(rules.threeCorner, R - 0.01);
    const dx = Math.sqrt(R * R - c * c);
    const a = Math.atan2(c, -s * dx); // angle where the arc meets the corner line (z = +c)
    const pts = [[s * L, c], [rimX - s * dx, c]];
    const startA = Math.atan2(c, -s * dx), endA = Math.atan2(-c, -s * dx);
    let a0 = startA, a1 = endA; if (s > 0 && a1 < a0) a1 += Math.PI * 2; if (s < 0 && a1 > a0) a1 -= Math.PI * 2;
    for (const p of arc(rimX, 0, R, a0, a1, 64)) pts.push(p);
    pts.push([s * L, -c]);
    ribbon(pts, lw, v);
    // restricted area arc (pro)
    if (rules.id === 'pro' || rules.id === 'college') ribbon(arc(rimX, 0, 1.22, s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2, 24), lw, v);
    // lane hash marks
    for (const u of [2.13, 3.05, 3.96]) for (const zz of [hw, -hw]) ribbon([[s * (L - u), zz], [s * (L - u), zz + Math.sign(zz) * 0.2]], lw, v);
  }
  const lineMat = new THREE.MeshStandardMaterial({ color: style.lines || '#ffffff', roughness: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const lines = polyMesh(v, lineMat); lines.position.y = 0.004; group.add(lines);

  // baskets
  const hoops = [-1, 1].map(s => buildHoop(s, style));
  hoops.forEach(h => group.add(h.group));
  return {
    group, hoops,
    update(dt, ball) { hoops.forEach((h, i) => h.updateNet(dt, ball, ball.netKick[i])); },
  };
}

function buildHoop(s, style) {
  const g = new THREE.Group();
  const bx = s * COURT.boardX;
  // backboard glass with a border and shooter's square
  const glass = new THREE.Mesh(new THREE.BoxGeometry(COURT.boardThick, COURT.boardHeight, COURT.boardWidth),
    new THREE.MeshPhysicalMaterial({ color: '#dfefff', transparent: true, opacity: style.outdoor ? 0.95 : 0.22, roughness: 0.05, metalness: 0, transmission: 0, depthWrite: false }));
  if (style.outdoor) glass.material = new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.6 });
  glass.position.set(bx + s * COURT.boardThick / 2, COURT.boardBottom + COURT.boardHeight / 2, 0); g.add(glass);
  const edgeMat = new THREE.MeshStandardMaterial({ color: style.outdoor ? '#c0392b' : '#ffffff', roughness: 0.4 });
  const fr = (w, h, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(COURT.boardThick + 0.01, h, w), edgeMat); m.position.set(bx + s * COURT.boardThick / 2, y, z); g.add(m); };
  const top = COURT.boardBottom + COURT.boardHeight, bot = COURT.boardBottom;
  fr(COURT.boardWidth, 0.05, top - 0.025, 0); fr(COURT.boardWidth, 0.05, bot + 0.025, 0);
  fr(0.05, COURT.boardHeight, (top + bot) / 2, COURT.boardWidth / 2 - 0.025); fr(0.05, COURT.boardHeight, (top + bot) / 2, -COURT.boardWidth / 2 + 0.025);
  // shooter's square
  const sq = (w, h, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(COURT.boardThick + 0.012, h, w), edgeMat); m.position.set(bx + s * COURT.boardThick / 2 - s * 0.001, y, z); g.add(m); };
  const sqB = COURT.rimHeight + 0.01, sqT = sqB + 0.45;
  sq(0.59, 0.04, sqT, 0); sq(0.59, 0.04, sqB, 0); sq(0.04, 0.45, (sqT + sqB) / 2, 0.275); sq(0.04, 0.45, (sqT + sqB) / 2, -0.275);
  // padding along the bottom of the board
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, COURT.boardWidth + 0.04), new THREE.MeshStandardMaterial({ color: style.padColor || '#1a1a1a', roughness: 0.8 }));
  if (!style.outdoor) { pad.position.set(bx + s * 0.03, bot - 0.03, 0); g.add(pad); }
  // rim and bracket
  const rimMat = new THREE.MeshStandardMaterial({ color: '#e25b12', roughness: 0.35, metalness: 0.6 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(COURT.rimRadius, 0.012, 8, 40), rimMat);
  rim.rotation.x = Math.PI / 2; rim.position.set(s * COURT.rimX, COURT.rimHeight, 0); rim.castShadow = true; g.add(rim);
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.12), rimMat); br.position.set(s * (COURT.rimX + COURT.rimRadius + 0.07), COURT.rimHeight - 0.01, 0); g.add(br);
  // support: a padded stanchion indoors, a pole outdoors
  const supMat = new THREE.MeshStandardMaterial({ color: style.stanchion || '#20242b', roughness: 0.55, metalness: style.outdoor ? 0.6 : 0.1 });
  if (style.outdoor) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.6, 12), supMat); pole.position.set(s * (COURT.halfL + 0.6), 1.8, 0); pole.castShadow = true; g.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 0.1), supMat); arm.position.set(s * (COURT.boardX + 0.78), 3.45, 0); g.add(arm);
  } else {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 1.6), new THREE.MeshStandardMaterial({ color: style.padColor || '#1a1a1a', roughness: 0.75 }));
    base.position.set(s * (COURT.halfL + 1.55), 0.5, 0); base.castShadow = true; base.receiveShadow = true; g.add(base);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.9, 0.3), supMat); post.position.set(s * (COURT.halfL + 1.6), 2.3, 0); post.castShadow = true; g.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.22, 0.25), supMat); arm.position.set(s * (COURT.boardX + 1.0), 3.55, 0); arm.rotation.z = s * -0.18; arm.castShadow = true; g.add(arm);
    const armPad = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.34), new THREE.MeshStandardMaterial({ color: style.padColor || '#1a1a1a', roughness: 0.8 })); armPad.position.set(s * (COURT.halfL + 1.6), 1.2, 0); g.add(armPad);
  }
  // net: 12 strings x 6 knots, drawn as line segments; it swings when the ball goes through
  const N = 12, K = 6, depth = 0.42;
  const rest = [];
  for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) {
    const a = (i + (k % 2) * 0.5) / N * Math.PI * 2, r = COURT.rimRadius * (1 - 0.35 * k / (K - 1));
    rest.push([Math.cos(a) * r, -depth * k / (K - 1), Math.sin(a) * r]);
  }
  const idx = [];
  for (let k = 0; k < K - 1; k++) for (let i = 0; i < N; i++) {
    const a = k * N + i, b = (k + 1) * N + i, c = (k + 1) * N + ((i + (k % 2 ? 1 : N - 1)) % N);
    idx.push(a, b, a, c);
  }
  const pos = new Float32Array(rest.length * 3);
  const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ng.setIndex(idx);
  const net = new THREE.LineSegments(ng, new THREE.LineBasicMaterial({ color: style.netColor || '#f4f4f4', transparent: true, opacity: 0.9 }));
  net.position.set(s * COURT.rimX, COURT.rimHeight, 0); net.frustumCulled = false; g.add(net);
  const vel = rest.map(() => [0, 0, 0]), cur = rest.map(r => [...r]);
  let t = 0;
  function updateNet(dt, ball, kick) {
    t += dt;
    const bx = ball.pos.x - net.position.x, by = ball.pos.y - net.position.y, bz = ball.pos.z - net.position.z;
    const inside = Math.hypot(bx, bz) < COURT.rimRadius + 0.12 && by < 0.15 && by > -depth - 0.2;
    for (let j = 0; j < rest.length; j++) {
      const r = rest[j], c = cur[j], v = vel[j], k = Math.floor(j / N);
      if (k === 0) { c[0] = r[0]; c[1] = r[1]; c[2] = r[2]; continue; }
      const w = k / (K - 1);
      // spring to rest + sway
      let tx = r[0] + Math.sin(t * 2 + j) * 0.004 * w, ty = r[1], tz = r[2];
      if (inside) {
        // the ball pushes the strings outward and down
        const dx = c[0] - bx, dy = c[1] - by, dz = c[2] - bz, d = Math.hypot(dx, dy, dz);
        if (d < 0.2) { const push = (0.2 - d) * 4; tx += dx / (d || 1) * push; tz += dz / (d || 1) * push; ty -= push * 0.6; }
      }
      ty -= kick * 0.12 * w; tx *= 1 + kick * 0.25 * w; tz *= 1 + kick * 0.25 * w;
      for (let a = 0; a < 3; a++) { const target = a === 0 ? tx : a === 1 ? ty : tz; v[a] += (target - c[a]) * 260 * dt; v[a] *= Math.exp(-9 * dt); c[a] += v[a] * dt; }
    }
    for (let j = 0; j < cur.length; j++) { pos[j * 3] = cur[j][0]; pos[j * 3 + 1] = cur[j][1]; pos[j * 3 + 2] = cur[j][2]; }
    ng.attributes.position.needsUpdate = true;
  }
  updateNet(0, { pos: { x: 99, y: 99, z: 99 } }, 0);
  return { group: g, updateNet };
}
