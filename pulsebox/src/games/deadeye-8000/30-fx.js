/* ---------- effects: 3D debris, sparks, rings, trails (all pooled) and the 2D overlay (scope, hit markers, pop-up text) ---------- */
const FX2 = { dpr: 1, pops: [], marks: [] };
const FX3 = { ready: false };
function initFx3() {
  const N = Math.round(420 * G.q.parts) + 60;
  FX3.deb = new THREE.InstancedMesh(geo('box'), new THREE.MeshStandardMaterial({ metalness: .6, roughness: .35, envMapIntensity: 1.2 }), N); FX3.deb.castShadow = true; FX3.deb.frustumCulled = false;
  FX3.deb.instanceMatrix.setUsage(THREE.DynamicDrawUsage); FX3.debD = []; const c = new THREE.Color('#888'); for (let i = 0; i < N; i++) { FX3.debD.push({ life: 0 }); FX3.deb.setColorAt(i, c); }
  FX3.deb.instanceColor.setUsage(THREE.DynamicDrawUsage); G.scene.add(FX3.deb); FX3.debI = 0;
  const S_ = Math.round(900 * G.q.parts) + 100; FX3.sp = { n: S_, pos: new Float32Array(S_ * 3), col: new Float32Array(S_ * 3), v: new Float32Array(S_ * 3), life: new Float32Array(S_), i: 0 };
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(FX3.sp.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(FX3.sp.col, 3).setUsage(THREE.DynamicDrawUsage));
  FX3.spark = new THREE.Points(g, new THREE.PointsMaterial({ size: .45, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })); FX3.spark.frustumCulled = false; G.scene.add(FX3.spark);
  FX3.rings = []; for (let i = 0; i < 8; i++) { const m = M(new THREE.RingGeometry(.8, 1, 48), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; G.scene.add(m); FX3.rings.push({ m, t: 1 }); }
  FX3.flashes = []; for (let i = 0; i < 6; i++) { const m = M('sph', new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; G.scene.add(m); FX3.flashes.push({ m, t: 1 }); }
  FX3.light = new THREE.PointLight('#ffb060', 0, 60); G.scene.add(FX3.light); FX3.lightT = 0;
  FX3.trails = []; FX3.ready = true;
}
function debris(p, cols, n = 14, pow = 1, size = .35) {
  const o = FX3._o || (FX3._o = new THREE.Object3D()), c = FX3._c || (FX3._c = new THREE.Color());
  n = Math.round(n * Math.max(.5, G.q.parts));
  for (let k = 0; k < n; k++) { const i = FX3.debI = (FX3.debI + 1) % FX3.debD.length, d = FX3.debD[i];
    d.life = rr(1.6, 2.6); d.x = p.x; d.y = p.y; d.z = p.z; const a = rr(0, TAU), up = rr(.3, 1); d.vx = Math.cos(a) * rr(3, 11) * pow; d.vz = Math.sin(a) * rr(3, 11) * pow; d.vy = rr(4, 13) * pow * up;
    d.rx = rr(0, 6); d.ry = rr(0, 6); d.wx = rr(-9, 9); d.wy = rr(-9, 9); d.s = size * rr(.4, 1.4); d.sx = rr(.5, 1.6); d.sz = rr(.3, 1.2);
    FX3.deb.setColorAt(i, c.set(cols[k % cols.length])); }
  FX3.deb.instanceColor.needsUpdate = true;
}
function sparks(p, col, n = 30, sp = 14, up = 4) {
  const S_ = FX3.sp, c = FX3._c2 || (FX3._c2 = new THREE.Color()); n = Math.round(n * G.q.parts);
  for (let k = 0; k < n; k++) { const i = S_.i = (S_.i + 1) % S_.n; S_.pos[i * 3] = p.x; S_.pos[i * 3 + 1] = p.y; S_.pos[i * 3 + 2] = p.z;
    const a = rr(0, TAU), b = rr(-1, 1), s = rr(.3, 1) * sp; S_.v[i * 3] = Math.cos(a) * Math.sqrt(1 - b * b) * s; S_.v[i * 3 + 1] = b * s + up; S_.v[i * 3 + 2] = Math.sin(a) * Math.sqrt(1 - b * b) * s;
    S_.life[i] = rr(.35, .9); c.set(Array.isArray(col) ? col[k % col.length] : col); S_.col[i * 3] = c.r; S_.col[i * 3 + 1] = c.g; S_.col[i * 3 + 2] = c.b; }
}
function ring(p, col, size = 6, face) { const r = FX3.rings.find(q => q.t >= 1) || FX3.rings[0]; r.t = 0; r.size = size; r.m.position.copy(p); r.m.material.color.set(col); r.m.visible = true; if (face) r.m.lookAt(G.cam.position); else r.m.rotation.set(-PI / 2, 0, 0); }
function flash(p, col, size = 4) { const f = FX3.flashes.find(q => q.t >= 1) || FX3.flashes[0]; f.t = 0; f.size = size; f.m.position.copy(p); f.m.material.color.set(col); f.m.visible = true; FX3.light.position.copy(p); FX3.light.color.set(col); FX3.lightT = 1; }
// a big mechanical break-up: parts, sparks, a flash and a shockwave ring
function boom(p, cols, scale = 1) { debris(p, cols, 16 * scale, 1 * Math.sqrt(scale), .32 * Math.sqrt(scale)); sparks(p, ['#ffe9a8', '#ffb040', cols[0]], 46 * scale, 15 * Math.sqrt(scale)); flash(p, '#ffd8a0', 3.5 * scale); ring(p, cols[1] || '#ffd23f', 7 * scale, true); }
function stepFx3(dt) {
  if (!FX3.ready) return; const o = FX3._o || (FX3._o = new THREE.Object3D());
  for (let i = 0; i < FX3.debD.length; i++) { const d = FX3.debD[i];
    if (d.life > 0) { d.life -= dt; d.vy -= 22 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < d.s * .3) { d.y = d.s * .3; d.vy *= -.35; d.vx *= .6; d.vz *= .6; d.wx *= .6; d.wy *= .6; }
      d.rx += d.wx * dt; d.ry += d.wy * dt; const k = Math.min(1, d.life * 2); o.position.set(d.x, d.y, d.z); o.rotation.set(d.rx, d.ry, 0); o.scale.set(d.s * d.sx * k, d.s * .6 * k, d.s * d.sz * k); }
    else o.scale.set(0, 0, 0);
    o.updateMatrix(); FX3.deb.setMatrixAt(i, o.matrix); }
  FX3.deb.instanceMatrix.needsUpdate = true;
  const S_ = FX3.sp; for (let i = 0; i < S_.n; i++) { if (S_.life[i] <= 0) { S_.pos[i * 3 + 1] = -999; continue; } S_.life[i] -= dt; S_.v[i * 3 + 1] -= 18 * dt; S_.pos[i * 3] += S_.v[i * 3] * dt; S_.pos[i * 3 + 1] += S_.v[i * 3 + 1] * dt; S_.pos[i * 3 + 2] += S_.v[i * 3 + 2] * dt; if (S_.life[i] < .2) { S_.col[i * 3] *= .9; S_.col[i * 3 + 1] *= .9; S_.col[i * 3 + 2] *= .9; } }
  FX3.spark.geometry.attributes.position.needsUpdate = true; FX3.spark.geometry.attributes.color.needsUpdate = true;
  for (const r of FX3.rings) if (r.t < 1) { r.t += dt * 1.8; const s = r.size * sm(Math.min(1, r.t)); r.m.scale.set(s, s, s); r.m.material.opacity = (1 - r.t) * .8; if (r.t >= 1) r.m.visible = false; }
  for (const f of FX3.flashes) if (f.t < 1) { f.t += dt * 4; const s = f.size * (.6 + f.t); f.m.scale.set(s, s, s); f.m.material.opacity = (1 - f.t); if (f.t >= 1) f.m.visible = false; }
  if (FX3.lightT > 0) { FX3.lightT -= dt * 3; FX3.light.intensity = Math.max(0, FX3.lightT) * 6; }
  for (let i = FX3.trails.length - 1; i >= 0; i--) { const tr = FX3.trails[i]; tr.fade -= dt * (tr.live ? 0 : 2.2); updateTrail(tr); if (tr.fade <= 0) { G.scene.remove(tr.mesh); tr.mesh.geometry.dispose(); FX3.trails.splice(i, 1); } }
}
/* projectile trails: a camera-facing ribbon along the round's path, styled by the equipped trail */
function newTrail(styleId) {
  const T = TRAILS.find(x => x.id === styleId) || TRAILS[0], N = 40, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const idx = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(idx);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); mesh.frustumCulled = false; G.scene.add(mesh);
  const tr = { T, pts: [], N, mesh, fade: 1, live: true, t: 0 }; FX3.trails.push(tr); return tr;
}
function trailPush(tr, p, dt) {
  tr.t += dt; tr.pts.push(p.clone()); if (tr.pts.length > tr.N) tr.pts.shift();
  const st = tr.T.style; if ((st === 'spark' || st === 'flame') && Math.random() < .8) sparks(p, tr.T.cols, 2, 2.5, st === 'flame' ? 3 : 0);
}
function updateTrail(tr) {
  const P = tr.pts, n = P.length, pos = tr.mesh.geometry.attributes.position.array, col = tr.mesh.geometry.attributes.color.array, cam = G.cam.position, c = FX3._c3 || (FX3._c3 = new THREE.Color());
  const st = tr.T.style, cols = tr.T.cols, w0 = st === 'double' ? .22 : st === 'pulse' ? .3 : .16;
  for (let i = 0; i < tr.N; i++) {
    const j = Math.min(n - 1, Math.max(0, i - (tr.N - n))), p = P[j] || cam, q = P[Math.min(n - 1, j + 1)] || p, u = i / (tr.N - 1);
    let dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z; const vx = p.x - cam.x, vy = p.y - cam.y, vz = p.z - cam.z;
    let sx = dy * vz - dz * vy, sy = dz * vx - dx * vz, sz = dx * vy - dy * vx; const l = Math.hypot(sx, sy, sz) || 1;
    let w = w0 * u * (st === 'pulse' ? (1 + Math.sin(u * 30 - tr.t * 20) * .6) : 1); sx = sx / l * w; sy = sy / l * w; sz = sz / l * w;
    let ox = 0, oy = 0; if (st === 'spiral' || st === 'zig') { const a = j * (st === 'zig' ? 2.4 : .8) + tr.t * 10, rad = st === 'zig' ? (j % 2 ? .25 : -.25) : .25; ox = Math.cos(a) * rad; oy = Math.sin(a) * rad; }
    pos[i * 6] = p.x + ox - sx; pos[i * 6 + 1] = p.y + oy - sy; pos[i * 6 + 2] = p.z - sz; pos[i * 6 + 3] = p.x + ox + sx; pos[i * 6 + 4] = p.y + oy + sy; pos[i * 6 + 5] = p.z + sz;
    c.set(st === 'rainbow' ? cols[Math.floor(u * cols.length * 2) % cols.length] : cols[i % cols.length]); const k = u * u * Math.max(0, tr.fade);
    col[i * 6] = col[i * 6 + 3] = c.r * k; col[i * 6 + 1] = col[i * 6 + 4] = c.g * k; col[i * 6 + 2] = col[i * 6 + 5] = c.b * k;
  }
  tr.mesh.geometry.attributes.position.needsUpdate = true; tr.mesh.geometry.attributes.color.needsUpdate = true;
}
/* ---------- the 2D overlay: scope, crosshair, hit markers, floating text ---------- */
function popText(txt, x, y, col = '#fff', size = 22) { FX2.pops.push({ txt, x, y, col, size, t: 0 }); }
function hitMark(kind) { FX2.marks.push({ kind, t: 0 }); }
function drawReticle(g, cx, cy, R_, sc, t) {
  const c = sc.c; g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 2; g.shadowColor = c; g.shadowBlur = 6;
  const L = R_ * .9, gap = R_ * .06;
  const cross = (thick = 2) => { g.lineWidth = thick; g.beginPath(); g.moveTo(cx - L, cy); g.lineTo(cx - gap, cy); g.moveTo(cx + gap, cy); g.lineTo(cx + L, cy); g.moveTo(cx, cy - L); g.lineTo(cx, cy - gap); g.moveTo(cx, cy + gap); g.lineTo(cx, cy + L); g.stroke(); };
  switch (sc.style) {
    case 'dot': cross(1); g.beginPath(); g.arc(cx, cy, 4, 0, TAU); g.fill(); break;
    case 'mil': cross(1.5); for (let i = 1; i <= 5; i++) for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * i * R_ * .15, cy, 2.5, 0, TAU); g.arc(cx, cy + s * i * R_ * .15, 2.5, 0, TAU); g.fill(); } break;
    case 'chev': cross(1); g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 16, cy + 18); g.lineTo(cx, cy + 2); g.lineTo(cx + 16, cy + 18); g.stroke(); break;
    case 'ring': cross(1); g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, R_ * .22, 0, TAU); g.stroke(); g.beginPath(); g.arc(cx, cy, 3, 0, TAU); g.fill(); break;
    case 'hex': cross(1); g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * TAU / 6 + t * .4; g.lineTo(cx + Math.cos(a) * R_ * .2, cy + Math.sin(a) * R_ * .2); } g.stroke(); break;
    case 'tri': cross(1); g.beginPath(); for (let i = 0; i <= 3; i++) { const a = i * TAU / 3 - PI / 2; g.lineTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14); } g.stroke(); break;
    case 'duplex': cross(1); g.lineWidth = 6; g.beginPath(); g.moveTo(cx - L, cy); g.lineTo(cx - R_ * .35, cy); g.moveTo(cx + R_ * .35, cy); g.lineTo(cx + L, cy); g.moveTo(cx, cy + R_ * .35); g.lineTo(cx, cy + L); g.stroke(); break;
    case 'star': cross(1); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t; g.beginPath(); g.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8); g.lineTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20); g.stroke(); } break;
    case 'diamond': cross(1); g.beginPath(); g.moveTo(cx, cy - 16); g.lineTo(cx + 16, cy); g.lineTo(cx, cy + 16); g.lineTo(cx - 16, cy); g.closePath(); g.stroke(); break;
    case 'flame': cross(1.5); g.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, rr_ = R_ * .2 + Math.sin(a * 6 + t * 6) * 4; g.lineTo(cx + Math.cos(a) * rr_, cy + Math.sin(a) * rr_); } g.closePath(); g.stroke(); break;
    case 'circuit': cross(1); g.strokeRect(cx - 12, cy - 12, 24, 24); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 12, cy + 8); g.lineTo(cx + s * 30, cy + 8); g.lineTo(cx + s * 40, cy + 20); g.stroke(); } break;
    case 'eye': cross(1); g.beginPath(); g.ellipse(cx, cy, 26, 12, 0, 0, TAU); g.stroke(); g.beginPath(); g.arc(cx, cy, 5 + Math.sin(t * 3) * 1.5, 0, TAU); g.fill(); break;
    case 'iris': cross(1); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t * .6; g.beginPath(); g.arc(cx, cy, R_ * .2, a, a + .7); g.stroke(); } break;
    case 'prism': g.strokeStyle = `hsl(${(t * 80) % 360},100%,70%)`; cross(1.5); g.beginPath(); g.arc(cx, cy, R_ * .2, 0, TAU); g.stroke(); break;
    case 'skull8': cross(1); g.font = '900 16px Orbitron'; g.textAlign = 'center'; g.fillText('8K', cx, cy - 18); g.beginPath(); g.arc(cx, cy, R_ * .18, 0, TAU); g.stroke(); g.beginPath(); g.arc(cx, cy, 2.5, 0, TAU); g.fill(); break;
    default: cross(1.5);
  }
  g.shadowBlur = 0;
}
