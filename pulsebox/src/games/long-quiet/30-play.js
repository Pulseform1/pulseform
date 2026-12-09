/* ---------- moving about, streaming the world, searching, the HUD ---------- */
const PL = { x: 0, z: 0, yaw: 0, sp: 0, mesh: null, inside: null, auto: null };
const IN = { k: {}, jx: 0, jz: 0 }, ZS = [], FR = { n: 0, sum: 0, max: 0, last: 0, fps: 0 };
const RAD = 2;   // chunks kept each way round the player: 5 x 5
function wantChunks() { const cx = Math.floor(PL.x / CH), cz = Math.floor(PL.z / CH), want = new Set();
  for (let i = -RAD; i <= RAD; i++) for (let j = -RAD; j <= RAD; j++) { const a = cx + i, b = cz + j; if (a < 0 || b < 0 || a >= NCH || b >= NCH) continue; const k = a + ',' + b; want.add(k); if (!G.chunks.has(k) && !G.queue.some(q => q[2] === k)) G.queue.push([a, b, k, Math.hypot(i, j)]); }
  for (const C of [...G.chunks.values()]) { const d = Math.max(Math.abs(C.P.cx - cx), Math.abs(C.P.cz - cz)); if (d > RAD + 1) dropChunk(C); }
  G.queue = G.queue.filter(q => want.has(q[2])).sort((a, b) => a[3] - b[3]); }
// walls, furniture, trees and cars stop you (boxes against a circle), one axis at a time so you slide along them
function blockedAt(x, z) { const r = .32, cx = Math.floor(x / CH), cz = Math.floor(z / CH);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const C = G.chunks.get((cx + i) + ',' + (cz + j)); if (!C) continue;
    for (const q of C.coll) if (x > q[0] - r && x < q[2] + r && z > q[1] - r && z < q[3] + r) return true;
    for (const b of C.b) { const B = b.B; if (x < B.x - 1 || x > B.x + B.w + 1 || z < B.z - 1 || z > B.z + B.d + 1) continue; for (const q of b.coll) if (x > q[0] - r && x < q[2] + r && z > q[1] - r && z < q[3] + r) return true; } }
  return G.T.zone(x, z) === Z.LAKE; }
// the nearest container within reach, if any
function nearFurn() { const b = PL.inside; if (!b) return null; let best = null, bd = 1.5; for (const f of b.B.furn) { if (!f.loot) continue; const dx = Math.max(b.B.x + f.x - PL.x, 0, PL.x - (b.B.x + f.x + f.w)), dz = Math.max(b.B.z + f.z - PL.z, 0, PL.z - (b.B.z + f.z + f.d)), d = Math.hypot(dx, dz); if (d < bd) { bd = d; best = f; } } return best && { B: b.B, f: best }; }
const TAKEN = new Set(); let BAG = [];
function search() { const n = nearFurn(), el = document.getElementById('loot'); if (!n) return; const key = n.B.id + '/' + n.f.i, items = TAKEN.has(key) ? [] : lootOf(G.T, n.B, n.f);
  el.innerHTML = `<b>${n.f.n}</b>` + (items.length ? items.map(i => `<span>${i}</span>`).join('') + '<button id="take">TAKE ALL</button>' : '<i>Empty</i>') + '<button id="shut">CLOSE</button>'; el.hidden = false;
  const t = document.getElementById('take'); if (t) t.onclick = () => { TAKEN.add(key); BAG = BAG.concat(items); el.hidden = true; }; document.getElementById('shut').onclick = () => { el.hidden = true; }; }
function spawnZombies(n) { const cols = [[0x5a6a4a, 0x3a3f4a], [0x7a5a4a, 0x2f3a2f], [0x4a5a6a, 0x4a3a30]]; for (let i = 0; i < n; i++) { const c = cols[i % 3], m = person({ zombie: 1, skin: 0x9aa88a, shirt: c[0], legs: c[1], hair: 0x3a3028 }); G.scene.add(m); ZS.push({ m, x: 0, z: 0, yaw: 0, live: false }); } }
function stepZombies(dt, t) { for (const z of ZS) {
    if (!z.live || Math.hypot(z.x - PL.x, z.z - PL.z) > 60) { const a = Math.random() * TAU, d = 22 + Math.random() * 20, x = PL.x + Math.cos(a) * d, zz = PL.z + Math.sin(a) * d; if (blockedAt(x, zz)) { z.m.visible = false; continue; } z.x = x; z.z = zz; z.live = true; }
    const dx = PL.x - z.x, dz = PL.z - z.z, d = Math.hypot(dx, dz) || 1, sp = d < 18 && d > .9 ? .9 : 0, nx = z.x + dx / d * sp * dt, nz = z.z + dz / d * sp * dt;
    if (!blockedAt(nx, z.z)) z.x = nx; if (!blockedAt(z.x, nz)) z.z = nz; z.yaw = Math.atan2(dx, dz); z.m.visible = true; z.m.position.set(z.x, 0, z.z); z.m.rotation.y = z.yaw; animPerson(z.m, sp ? 1.2 : .15, t); } }
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - FR.last) / 1000 || .016), ms = now - FR.last; FR.last = now; if (ms < 500) { FR.n++; FR.sum += ms; FR.max = Math.max(FR.max, ms); }
  // input: keys, the touch stick, or the test's auto-walk
  let mx = (IN.k.KeyD || IN.k.ArrowRight ? 1 : 0) - (IN.k.KeyA || IN.k.ArrowLeft ? 1 : 0) + IN.jx, mz = (IN.k.KeyS || IN.k.ArrowDown ? 1 : 0) - (IN.k.KeyW || IN.k.ArrowUp ? 1 : 0) + IN.jz, run = IN.k.ShiftLeft ? 1.7 : 1, ghost = false;
  // (screen directions: up on screen is north-west in the world, since the camera looks from the south-east)
  let wx = (mx + mz) * .7071, wz = (mz - mx) * .7071; if (PL.auto) { wx = PL.auto[0]; wz = PL.auto[1]; run = PL.auto[2] / 3.2; ghost = true; }
  const L = Math.hypot(wx, wz); PL.sp = 0;
  if (L > .1) { const sp = 3.2 * run * Math.min(1, L), nx = cl(PL.x + wx / L * sp * dt, 2, WORLD - 2), nz = cl(PL.z + wz / L * sp * dt, 2, WORLD - 2); if (ghost || !blockedAt(nx, PL.z)) PL.x = nx; if (ghost || !blockedAt(PL.x, nz)) PL.z = nz; PL.yaw = Math.atan2(wx, wz); PL.sp = sp; }
  wantChunks(); if (G.queue.length) { const q = G.queue.shift(); buildChunk(q[0], q[1]); }   // (one chunk a frame at most, so walking never hitches)
  PL.inside = openBuildings(PL.x, PL.z, dt); const t = now / 1000;
  PL.mesh.position.set(PL.x, 0, PL.z); PL.mesh.rotation.y = PL.yaw; animPerson(PL.mesh, PL.sp, t); stepZombies(dt, t);
  G.cam.position.set(PL.x + 60, 70, PL.z + 60); G.cam.lookAt(PL.x, 1, PL.z);
  G.torch.position.set(PL.x + Math.sin(PL.yaw) * 3, 2.2, PL.z + Math.cos(PL.yaw) * 3); G.beam.position.x = PL.x; G.beam.position.z = PL.z; G.beam.rotation.y = PL.yaw + Math.PI;
  G.ren.render(G.scene, G.cam);
  if (FR.n >= 30) { FR.fps = Math.round(1000 / (FR.sum / FR.n)); FR.avg = FR.sum / FR.n; FR.worst = FR.max; FR.n = FR.sum = FR.max = 0; if (!PL.noTune) G.tune(FR.fps); hud(); }
}
let MAPIMG = null;
// the county on one picture: 1 pixel is 8 m. Districts, roads, a dot for every building, a name for every landmark.
function countyMap(size = 512) { const cv = document.createElement('canvas'); cv.width = cv.height = size; const x = cv.getContext('2d'), T = G.T, s = WORLD / size;
  for (let i = 0; i < size; i += 2) for (let j = 0; j < size; j += 2) { x.fillStyle = ZCOL[T.zone(i * s + s, j * s + s)]; x.fillRect(i, j, 2, 2); }
  x.fillStyle = '#4a4d55'; for (let k = 1; k < WORLD / 64; k++) for (let c = 0; c < WORLD / 64; c++) { if (T.road(k, c, true)) x.fillRect(k * 64 / s - (k % 8 ? .5 : 1), c * 64 / s, k % 8 ? 1 : 2, 64 / s); if (T.road(k, c, false)) x.fillRect(c * 64 / s, k * 64 / s - (k % 8 ? .5 : 1), 64 / s, k % 8 ? 1 : 2); }
  const lms = []; for (let cx = 0; cx < NCH; cx++) for (let cz = 0; cz < NCH; cz++) for (const B of chunkPlan(T, cx, cz).b) { x.fillStyle = B.name ? '#c8302a' : B.kind === 'house' || B.kind === 'trailer' ? '#f4ead0' : B.kind === 'farm' || B.kind === 'barn' || B.kind === 'cabin' ? '#a8503a' : '#e8e8f0'; x.fillRect(B.x / s, B.z / s, Math.max(1.2, B.w / s), Math.max(1.2, B.d / s)); if (B.name) lms.push(B); }
  return { cv, lms }; }
function hud() { const zn = G.T.zone(PL.x, PL.z), info = G.ren.info.render, n = nearFurn(), b = PL.inside;
  document.getElementById('stat').textContent = `${FR.fps} fps · ${G.chunks.size} chunks · ${info.calls} draws · ${Math.round(info.triangles / 1000)}k tris\n${ZNAME[zn]}${b ? ' · ' + (b.B.name || b.B.kind) : ''} · ${Math.round(PL.x)}, ${Math.round(PL.z)} · bag ${BAG.length}`;
  document.getElementById('act').hidden = !n; if (n) document.getElementById('act').textContent = 'SEARCH ' + n.f.n.toUpperCase();
  const m = document.getElementById('mini').getContext('2d'); m.drawImage(MAPIMG.cv, 0, 0, 160, 160); m.fillStyle = '#fff'; m.strokeStyle = '#000'; m.beginPath(); m.arc(PL.x / WORLD * 160, PL.z / WORLD * 160, 3.5, 0, TAU); m.fill(); m.stroke(); }
function start(seed) {
  G.T = makeTown(seed); initRender(document.getElementById('cv')); setNight(0);
  PL.mesh = person({ skin: 0xe8b890, shirt: 0xd8662a, legs: 0x3a4a6a, hair: 0x4a3020 }); G.scene.add(PL.mesh); spawnZombies(14);
  // start on a suburb street
  const s = G.T.subs[0]; PL.x = Math.round(s[0] / 64) * 64 + 3; PL.z = Math.round(s[1] / 64) * 64 + 3; MAPIMG = countyMap();
  addEventListener('keydown', e => { IN.k[e.code] = 1; if (e.code === 'KeyE') search(); if (e.code === 'KeyN') setNight(G.night > .5 ? 0 : 1); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault(); }); addEventListener('keyup', e => { IN.k[e.code] = 0; });
  addEventListener('wheel', e => { G.zoom = cl(G.zoom + Math.sign(e.deltaY) * 2, 8, 34); G.fit(); }, { passive: true });
  // touch: drag anywhere on the left half to walk
  let tid = null, t0 = null; const cv = document.getElementById('cv');
  cv.addEventListener('touchstart', e => { for (const t of e.changedTouches) if (tid === null && t.clientX < innerWidth * .6) { tid = t.identifier; t0 = [t.clientX, t.clientY]; } e.preventDefault(); }, { passive: false });
  cv.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === tid) { const dx = (t.clientX - t0[0]) / 50, dz = (t.clientY - t0[1]) / 50, L = Math.hypot(dx, dz) || 1, k = Math.min(1, L) / L; IN.jx = dx * k; IN.jz = dz * k; } e.preventDefault(); }, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === tid) { tid = null; IN.jx = IN.jz = 0; } }; cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
  document.getElementById('act').onclick = search; document.getElementById('night').onclick = () => setNight(G.night > .5 ? 0 : 1); document.getElementById('zoom').onclick = () => { G.zoom = G.zoom > 20 ? 11 : G.zoom + 6; G.fit(); };
  requestAnimationFrame(frame);
}
// test hooks
window.LQ = { get ready() { return !!(G.T && G.chunks.size >= 9 && !G.queue.length); }, start, stats: () => ({ fps: FR.fps, avg: +(FR.avg || 0).toFixed(1), worst: +(FR.worst || 0).toFixed(1), scale: G.scale, chunks: G.chunks.size, draws: G.ren.info.render.calls, tris: G.ren.info.render.triangles, built: G.built, buildMs: +G.buildMs.toFixed(1), geos: G.ren.info.memory.geometries, tex: G.ren.info.memory.textures }),
  county: () => countyStats(G.T), tp: (x, z) => { PL.x = x; PL.z = z; }, pos: () => [PL.x, PL.z], night: setNight, zoom: z => { G.zoom = z; G.fit(); }, auto: (dx, dz, sp) => { PL.auto = dx || dz ? [dx, dz, sp || 3.2] : null; }, map: () => MAPIMG.cv.toDataURL('image/png'), lms: () => MAPIMG.lms.map(B => [B.name, B.x, B.z, B.w, B.d, B.face, B.door]),
  house: () => { for (const C of G.chunks.values()) for (const b of C.b) if (b.B.kind === 'house') return [b.B.x, b.B.z, b.B.w, b.B.d, b.B.face, b.B.door]; return null; }, search, bag: () => BAG, face: y => { PL.yaw = y; }, zs: () => ZS.filter(z => z.live).length, zput: (i, x, z) => { ZS[i].x = x; ZS[i].z = z; ZS[i].live = true; } };
start(+(new URLSearchParams(location.search).get('seed')) || 7);
