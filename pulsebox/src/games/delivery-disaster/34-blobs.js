// Soft round shadows for the Low preset. Low has no real shadow map, which left people and cars floating on a flat
// grey ground; one instanced mesh of soft dark ovals under everything nearby puts them back on the ground for the cost
// of a single draw call.
const BLOB = { mesh: null, max: 128 };
function blobInit() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.45, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(c);
  const geo = new T.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const mat = new T.MeshBasicMaterial({ map: tex, color: 0x1c2430, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const m = BLOB.mesh = new T.InstancedMesh(geo, mat, BLOB.max);
  m.frustumCulled = false; m.renderOrder = 1; m.count = 0; m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  G.scene.add(m);
}
const _bm = new T.Matrix4(), _bq = new T.Quaternion(), _bs = new T.Vector3(), _bp = new T.Vector3(), _by = new T.Vector3(0, 1, 0);
// drawn with everything at its smoothed position (called inside smoothView)
function blobStep() {
  const q = G.quality;
  if (!q || !q.blob || !G.playing) { if (BLOB.mesh) BLOB.mesh.visible = false; return; }
  if (!BLOB.mesh) blobInit();
  const m = BLOB.mesh, cam = G.camera.position, R2 = 60 * 60; let n = 0;
  const put = (x, y, z, w, l, yaw, a) => {
    if (n >= BLOB.max || a <= .02) return; const dx = x - cam.x, dz = z - cam.z; if (dx * dx + dz * dz > R2) return;
    _bp.set(x, y + .04, z); _bq.setFromAxisAngle(_by, yaw); _bs.set(w * a, 1, l * a);
    m.setMatrixAt(n++, _bm.compose(_bp, _bq, _bs));
  };
  // something in the air: the shadow stays on the ground below and shrinks with height
  const lift = (x, y, z, w, l, yaw) => { const g = groundAt(x, z, y + .3), h = y - g; put(x, g, z, w, l, yaw, clamp(1 - h / 14, 0, 1)); };
  const P = G.player;
  if (P && P.state !== 'drive' && !P.rd) lift(P.pos.x, P.pos.y, P.pos.z, 1.1, 1.1, 0);
  for (const v of smoothList()) if (v.mdl && v.mdl.group.visible && v.mdl.group.parent) lift(v.pos.x, v.pos.y, v.pos.z, v.def.w * 1.25, v.def.l * 1.15, v.yaw);
  const nc = Math.min(LIFE.cars.length, q.cars);
  for (let i = 0; i < nc; i++) { const c = LIFE.cars[i]; if (!c.knock) put(c.x, c.y, c.z, 2.6, 5, c.yaw, 1); }
  if (typeof POL !== 'undefined') for (const c of POL.cars) if (!c.wreck) put(c.pos.x, c.pos.y, c.pos.z, 2.6, 5, c.yaw, 1);
  for (const c of LOOK.parked) put(c.x, c.y, c.z, 2.5, 4.9, c.yaw, 1);
  const np = Math.min(LIFE.peds.length, q.peds);
  for (let i = 0; i < np; i++) { const p = LIFE.peds[i]; if (!p.rag) put(p.x, p.y, p.z, 1, 1, 0, 1); }
  for (const d of LIFE.dogs) if (!d.dead) put(d.x, d.y, d.z, d.cat ? .6 : .8, d.cat ? .9 : 1.2, 0, 1);
  m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true;
}
