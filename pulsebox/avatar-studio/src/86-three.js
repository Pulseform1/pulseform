/* ==========================================================================
   3D preview. The avatar's front and back drawings are "inflated" into one
   rounded body: the outline is kept, and every point gets a depth from how far
   it is from the edge (arms and legs come out as tubes, the torso and head as
   rounded forms). Real lights shine on it and it turns a full 360 degrees.
   Uses three.js r128 (the same build SKYBREAK loads); without WebGL or the
   library the flat preview is used instead.
   ========================================================================== */
const T3 = { THREE: null, loading: null, failed: false, ren: null, scene: null, cam: null, mesh: null, mats: null, shadow: null, job: 0, key: '', raf: 0, last: 0 };
const T3_W = 540, T3_H = 960, T3_GW = 216, T3_GH = 384, T3_DEPTH = .82;

function load3d() {
  if (window.THREE) return Promise.resolve(T3.THREE = window.THREE);
  if (T3.loading) return T3.loading;
  const one = src => new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = () => window.THREE ? ok(window.THREE) : bad(new Error('no THREE')); s.onerror = bad; document.head.appendChild(s); });
  T3.loading = one('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js')
    .catch(() => one('https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'))
    .then(T => (T3.THREE = T), e => { T3.failed = true; throw e; });
  return T3.loading;
}
function webglOk() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl') || c.getContext('experimental-webgl')); } catch (e) { return false; } }
const use3d = () => !T3.failed && !window.AV_FLAT && T3.THREE && webglOk();

/* an SVG drawn into a canvas of the texture size */
function svgCanvas(svg, w, h) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h); res(c); };
    img.onerror = () => rej(new Error('render failed'));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/class="av-anim[^"]*"/g, '').replace('<svg ', `<svg width="${w}" height="${h}" `));
  });
}

/* depth of each grid point: distance to the outline, rounded like a tube whose radius is the local half width */
function inflate(front, back) {
  const GW = T3_GW, GH = T3_GH, n = (GW + 1) * (GH + 1);
  const a1 = front.getContext('2d').getImageData(0, 0, T3_W, T3_H).data, a2 = back.getContext('2d').getImageData(0, 0, T3_W, T3_H).data;
  const inside = new Uint8Array(n);
  for (let j = 0; j <= GH; j++) for (let i = 0; i <= GW; i++) {
    const x = Math.min(T3_W - 1, Math.round(i / GW * (T3_W - 1))), y = Math.min(T3_H - 1, Math.round(j / GH * (T3_H - 1))), p = (y * T3_W + x) * 4 + 3;
    inside[j * (GW + 1) + i] = a1[p] > 90 || a2[p] > 90 ? 1 : 0;
  }
  /* chamfer distance to the outside (two passes) */
  const W1 = GW + 1, d = new Float32Array(n), BIG = 1e6;
  for (let k = 0; k < n; k++) d[k] = inside[k] ? BIG : 0;
  for (let j = 0; j <= GH; j++) for (let i = 0; i <= GW; i++) { const k = j * W1 + i; if (!d[k]) continue;
    let v = d[k]; if (i > 0) v = Math.min(v, d[k - 1] + 1); if (j > 0) { v = Math.min(v, d[k - W1] + 1); if (i > 0) v = Math.min(v, d[k - W1 - 1] + 1.414); if (i < GW) v = Math.min(v, d[k - W1 + 1] + 1.414); } if (i === 0 || j === 0 || i === GW) v = Math.min(v, 1); d[k] = v; }
  for (let j = GH; j >= 0; j--) for (let i = GW; i >= 0; i--) { const k = j * W1 + i; if (!d[k]) continue;
    let v = d[k]; if (i < GW) v = Math.min(v, d[k + 1] + 1); if (j < GH) { v = Math.min(v, d[k + W1] + 1); if (i < GW) v = Math.min(v, d[k + W1 + 1] + 1.414); if (i > 0) v = Math.min(v, d[k + W1 - 1] + 1.414); } if (j === GH) v = Math.min(v, 1); d[k] = v; }
  /* local half width: every point on the middle line of a part (a ridge of the distance) claims a disc of its own
     radius; each point takes the largest disc that covers it, so a head is a ball and an arm is a tube of its own width */
  const R = new Float32Array(n), tmp = new Float32Array(n);
  for (let j = 1; j < GH; j++) for (let i = 1; i < GW; i++) {
    const k = j * W1 + i, r = d[k]; if (!r || r < d[k - 1] || r < d[k + 1] || r < d[k - W1] || r < d[k + W1]) continue;
    const rr = Math.ceil(r), r2 = (r + .5) * (r + .5);
    for (let y = Math.max(0, j - rr); y <= Math.min(GH, j + rr); y++) for (let x = Math.max(0, i - rr); x <= Math.min(GW, i + rr); x++) { const q = y * W1 + x; if (inside[q] && (x - i) * (x - i) + (y - j) * (y - j) <= r2 && R[q] < r) R[q] = r; }
  }
  const z = new Float32Array(n);
  for (let k = 0; k < n; k++) { const r = Math.max(R[k], .5), dd = Math.min(d[k], r); z[k] = inside[k] ? Math.sqrt(Math.max(0, 2 * r * dd - dd * dd)) : 0; }
  /* soften the steps between neighbouring parts (two light blurs, edges stay at zero) */
  for (let pass = 0; pass < 8; pass++) { tmp.set(z); for (let j = 1; j < GH; j++) for (let i = 1; i < GW; i++) { const k = j * W1 + i; if (!inside[k]) continue; z[k] = (tmp[k] * 4 + tmp[k - 1] + tmp[k + 1] + tmp[k - W1] + tmp[k + W1]) / 8; } }
  return { z, inside };
}

function build3d(T, front, back, maskF, maskB) {
  const GW = T3_GW, GH = T3_GH, W1 = GW + 1, { z, inside } = inflate(maskF, maskB);
  const aspect = T3_W / T3_H, sx = 2 * aspect / GW, sy = 2 / GH, sz = sx * T3_DEPTH;
  const n = W1 * (GH + 1), pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx = [];
  for (let j = 0; j <= GH; j++) for (let i = 0; i <= GW; i++) {
    const k = j * W1 + i, x = -aspect + i * sx, y = 1 - j * sy, h = z[k] * sz;
    pos.set([x, y, h], k * 3); pos.set([x, y, -h], (n + k) * 3);
    uv.set([i / GW, 1 - j / GH], k * 2); uv.set([i / GW, 1 - j / GH], (n + k) * 2);
  }
  /* the outline follows the drawing smoothly instead of the grid's steps: each point just outside the shape moves
     to the average of its outline neighbours (a few rounds), and its texture spot moves with it */
  const ring = [];
  for (let j = 1; j < GH; j++) for (let i = 1; i < GW; i++) { const k = j * W1 + i; if (inside[k]) continue; if (inside[k - 1] || inside[k + 1] || inside[k - W1] || inside[k + W1]) ring.push(k); }
  const isRing = new Uint8Array(n); ring.forEach(k => isRing[k] = 1);
  for (let it = 0; it < 4; it++) {
    const upd = ring.map(k => { let ax = 0, ay = 0, c = 0; for (const o of [-1, 1, -W1, W1, -W1 - 1, -W1 + 1, W1 - 1, W1 + 1]) if (isRing[k + o]) { ax += pos[(k + o) * 3]; ay += pos[(k + o) * 3 + 1]; c++; } return c ? [ax / c, ay / c] : null; });
    ring.forEach((k, m) => { const u = upd[m]; if (!u) return; const x = pos[k * 3] * .5 + u[0] * .5, y = pos[k * 3 + 1] * .5 + u[1] * .5;
      pos[k * 3] = pos[(n + k) * 3] = x; pos[k * 3 + 1] = pos[(n + k) * 3 + 1] = y;
      const U = (x + aspect) / (2 * aspect), V = (y + 1) / 2; uv[k * 2] = uv[(n + k) * 2] = U; uv[k * 2 + 1] = uv[(n + k) * 2 + 1] = V; });
  }
  const front_ = [], back_ = [];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const a = j * W1 + i, b = a + 1, c = a + W1, e = c + 1;
    if (!(inside[a] || inside[b] || inside[c] || inside[e])) continue;
    front_.push(a, c, b, b, c, e); back_.push(n + a, n + b, n + c, n + b, n + e, n + c);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geo.setIndex(front_.concat(back_)); geo.addGroup(0, front_.length, 0); geo.addGroup(front_.length, back_.length, 1);
  geo.computeVertexNormals();
  const tex = c => { const t = new T.CanvasTexture(c); t.anisotropy = 4; t.encoding = T.sRGBEncoding; return t; };
  const mat = c => new T.MeshStandardMaterial({ map: tex(c), alphaTest: .45, roughness: .62, metalness: 0 });
  return new T.Mesh(geo, [mat(front), mat(back)]);
}

function setup3d(T, host) {
  if (!T3.ren) {
    const ren = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
    ren.outputEncoding = T.sRGBEncoding; ren.setClearColor(0x000000, 0); ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = .92;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(16, T3_W / T3_H, .1, 50);
    cam.position.set(0, 0, 1 / Math.tan(8 * Math.PI / 180) * 1.02); cam.lookAt(0, 0, 0);
    scene.add(new T.HemisphereLight(0xffffff, 0x3a3550, .8));
    const key = new T.DirectionalLight(0xfff4e6, 1.15); key.position.set(-1.6, 2.2, 3); scene.add(key);
    const fill = new T.DirectionalLight(0xbfd4ff, .35); fill.position.set(2, .4, 2); scene.add(fill);
    const rim = new T.DirectionalLight(0xffffff, .55); rim.position.set(0, 1.5, -3); scene.add(rim);
    /* a soft round shadow on the floor that stays put while the figure turns */
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const g2 = sc.getContext('2d'), gr = g2.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(5,6,10,.55)'); gr.addColorStop(1, 'rgba(5,6,10,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128);
    const sh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; scene.add(sh);
    Object.assign(T3, { ren, scene, cam, shadow: sh });
  }
  if (T3.ren.domElement.parentNode !== host) host.appendChild(T3.ren.domElement);
  size3d(host);
  if (!T3.raf) T3.raf = requestAnimationFrame(loop3d);
}
function size3d(host) { const r = host.getBoundingClientRect(); if (!r.width || !r.height) return; T3.ren.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1)); T3.ren.setSize(r.width, r.height, false); T3.cam.aspect = r.width / r.height; T3.cam.updateProjectionMatrix(); }

/* the figure breathes and sways a little, and turns with ST.ry (drag, arrow keys or the 360 button) */
function loop3d(t) {
  T3.raf = 0;
  const el = T3.ren && T3.ren.domElement;
  if (!el || !el.isConnected) return;
  T3.raf = requestAnimationFrame(loop3d);
  /* about 24 frames a second, and none while the preview is scrolled out of sight */
  if (t - T3.last < 41) return; T3.last = t;
  const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
  if (T3.mesh) {
    const still = document.body.classList.contains('no-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches, s = still ? 0 : t / 1000;
    T3.mesh.rotation.y = (ST.ry || 0) * Math.PI / 180 + Math.sin(s * .7) * .05;
    T3.mesh.rotation.z = Math.sin(s * 1.1) * .008;
    T3.mesh.position.y = Math.sin(s * 1.5) * .006;
    T3.mesh.scale.y = 1 + Math.sin(s * 1.5) * .003;
  }
  T3.ren.render(T3.scene, T3.cam);
}

/* new avatar: draw the front and back, inflate, swap the mesh (only the latest request wins) */
async function update3d(cfg, host) {
  const T = T3.THREE; setup3d(T, host);
  const key = JSON.stringify(cfg); if (key === T3.key && T3.mesh) return; T3.key = key;
  const job = ++T3.job;
  const o = { view: 'full', tall: true, noShadow: true };
  const [f, b] = await Promise.all([svgCanvas(avatarSvg(cfg, o), T3_W, T3_H), svgCanvas(avatarSvg(cfg, Object.assign({ back: 'raw' }, o)), T3_W, T3_H)]);
  if (job !== T3.job) return;
  /* each side is filled where only the other side has paint (a ponytail seen only from behind, a brim only from the
     front), so the two halves share one outline and meet without gaps */
  const fill = (top, under) => {
    const mk = () => { const c = document.createElement('canvas'); c.width = T3_W; c.height = T3_H; return c; };
    const src = mk(), sx = src.getContext('2d'); sx.drawImage(under, 0, 0); sx.drawImage(top, 0, 0);
    /* the colours run a few pixels past the outline (copies of the picture, each shifted once, underneath), so the
       steep rim of the rounded body is painted, not see-through */
    const c = mk(), x = c.getContext('2d');
    for (const r of [7, 3.5]) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r], [r * .7, r * .7], [-r * .7, r * .7], [r * .7, -r * .7], [-r * .7, -r * .7]]) x.drawImage(src, dx, dy);
    x.drawImage(src, 0, 0);
    return c;
  };
  const mesh = build3d(T, fill(f, b), fill(b, f), f, b);
  if (T3.mesh) { T3.scene.remove(T3.mesh); T3.mesh.geometry.dispose(); T3.mesh.material.forEach(m => { m.map.dispose(); m.dispose(); }); }
  T3.mesh = mesh; T3.scene.add(mesh);
  /* the floor shadow under the feet */
  const box = new T.Box3().setFromObject(mesh), w = box.max.x - box.min.x;
  T3.shadow.position.set(0, box.min.y + .012, 0); T3.shadow.scale.set(w * .9, w * .45, 1);
  host.classList.add('ready');
}
