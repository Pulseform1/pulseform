  /* ================= 3D: three.js, materials, and the city's ground, buildings, trees and props ================= */
  // The game itself runs on a flat map (x, y in pixels). The 3D view puts that map on the ground: map x is three's X,
  // map y is three's Z, and heights are in the same pixel units. An angle a on the map is a turn of -a about Y.
  let X = null, gfx = 0;   // gfx: 0 not started, 1 loading three.js, 2 ready, 3 failed
  const SKY = 0x96a196;   // Zombie Town's overcast sky (see setAtmos)
  const loadScript = u => new Promise((res, rej) => { const s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  // three.js is fetched as a stream so the loading screen shows the real download (LOAD.p 0..0.7, see 01-loading.js), then
  // run from a Blob URL. Where fetch or streaming fails (a file:// page, an old browser) it falls back to a plain <script>.
  // The phone app's build swaps both URLs below for its local 'three.min.js', which streams the same way.
  const THREE_BYTES = 603445;   // three.min.js r128 uncompressed: the stream counts decompressed bytes, so a gzip Content-Length is too small
  async function streamScript(u) {
    const r = await fetch(u, { credentials: 'omit' }); if (!r.ok || !r.body || !r.body.getReader) throw new Error('no stream');
    const tot = Math.max(+r.headers.get('Content-Length') || 0, THREE_BYTES), rd = r.body.getReader(), parts = [];
    for (let got = 0; ;) {
      const { done, value } = await rd.read(); if (done) break;
      parts.push(value); got += value.length; LOAD.p = Math.max(LOAD.p, .7 * got / Math.max(tot, got));
    }
    const b = URL.createObjectURL(new Blob(parts, { type: 'text/javascript' }));
    try { await loadScript(b); } finally { URL.revokeObjectURL(b); }
  }
  function bootGfx() {
    if (gfx) return; gfx = 1;
    (async () => {
      try {
        for (const u of ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js']) {
          try { await streamScript(u); } catch (e) { try { await loadScript(u); } catch (e2) {} }
          if (window.THREE) break;
        }
        if (!window.THREE) throw new Error('three.js did not load');
        LOAD.m.engine = Math.round(performance.now()); LOAD.p = Math.max(LOAD.p, .7);   // downloaded: let the bar show it before the (blocking) city build
        await new Promise(r => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 120); });
        initGfx(); LOAD.m.city = Math.round(performance.now()); LOAD.p = Math.max(LOAD.p, .85); gfx = 2; setTimeout(() => { try { home3d(); } catch (e) {} }, 0);   // the home screen's 3D pictures can be drawn now
      } catch (e) { console.error(e); gfx = 3; }
    })();
  }

  /* ---------- materials ---------- */
  const COLS = new Map();
  const col = hex => { let c = COLS.get(hex); if (!c) COLS.set(hex, c = new THREE.Color(hex)); return c; };
  let TOONG = null;
  function toonGrad() {
    if (TOONG) return TOONG;
    const d = new Uint8Array([120, 120, 120, 255, 190, 190, 190, 255, 255, 255, 255, 255]), t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
    t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return (TOONG = t);
  }
  const toon = (color, o) => new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: toonGrad() }, o || {}));
  const lam = (color, o) => new THREE.MeshLambertMaterial(Object.assign({ color }, o || {}));
  // the see-through cut: a round hole (with a dark cartoon rim) around the line from the camera to the player, so
  // whatever is in the way never hides you. Off (one uniform test) unless a building actually hides you (render3).
  function addCut(m) {
    const prev = m.onBeforeCompile, pk = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
    m.onBeforeCompile = (sh, rr0) => {
      if (prev) prev.call(m, sh, rr0);
      sh.uniforms.uCut = X.cut; sh.uniforms.uCam = X.camU;
      sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform vec4 uCut;\nuniform vec3 uCam;\nvarying vec3 vWP;\n' + sh.fragmentShader.replace('void main() {', `void main() {
  if (uCut.w > 0.0) {
    vec3 sg = uCut.xyz - uCam; float L = length(sg); vec3 sd = sg / L; float t = dot(vWP - uCam, sd);
    if (t > 0.0 && t < L - 14.0) {
      float r = uCut.w * clamp(t / L, 0.25, 1.0), d = length(vWP - uCam - sd * t);
      if (d < r) discard;   // a clean round hole (no see-through checkerboard, which read as grain on phones)
      if (d < r + 5.0) { gl_FragColor = vec4(0.08, 0.09, 0.11, 1.0); return; }
    }
  }`);
    };
    m.customProgramCacheKey = () => 'cut' + pk; return m;
  }
  const basic = (color, o) => new THREE.MeshBasicMaterial(Object.assign({ color }, o || {}));
  // the cartoon outline: the same shape drawn again, black, inside out and pushed out along its normals
  function outlineMat(w) {
    const m = new THREE.MeshBasicMaterial({ color: 0x15171d, side: THREE.BackSide });
    m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * ' + w.toFixed(3) + ';'); };
    m.customProgramCacheKey = () => 'ol' + w; return m;
  }
  // a snowflake you can see is 3D: six arms of ice crossing a faceted core, lit (each pool gets its own material:
  // three r128 keeps one program per material, and these pools carry per-flake colours)
  function flakeGeo() {
    // a real snowflake as it falls: a soft, lumpy clump of crystals (not a cartoon star), lit, a touch blue in its shade
    const g = new GB();
    for (const [x, y, z, r, c] of [[0, 0, 0, .5, '#ffffff'], [.38, .14, .08, .36, '#f6faff'], [-.32, .2, -.14, .34, '#ffffff'], [.06, -.3, .26, .32, '#eaf2fc'], [-.12, .08, .4, .28, '#f2f7ff'], [.16, .34, -.3, .26, '#ffffff']])
      g.geo(new THREE.IcosahedronGeometry(r, 0), M4(x, y, z, x * 3, y * 4, z * 2), c);
    return g.build();
  }
  function canvasTex(w, h, f, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(8, X.renderer.capabilities.getMaxAnisotropy()); return t;
  }

  /* ---------- geometry: a small merger for boxes and shapes with a colour per vertex ---------- */
  class GB {
    constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
    tri(a, b, c, cl, ua, ub, uc) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (const [v, uv] of [[a, ua], [b, ub], [c, uc]]) { this.p.push(v[0], v[1], v[2]); this.n.push(nx, ny, nz); this.c.push(cl.r, cl.g, cl.b); this.u.push(uv[0], uv[1]); }
    }
    // a quad whose corners go round counter-clockwise when seen from outside
    quad(a, b, c, d, cl, uv) { const U = uv || [[.01, .01], [.01, .01], [.01, .01], [.01, .01]]; this.tri(a, b, c, cl, U[0], U[1], U[2]); this.tri(a, c, d, cl, U[0], U[2], U[3]); }
    // an axis-aligned box; o.top colours the top; o.win gives the sides window UVs (32px wide, 36px floors from o.v0)
    box(x0, y0, z0, x1, y1, z1, hex, o) {
      o = o || {}; const cl = col(hex), tp = o.top ? col(o.top) : cl, v0 = o.v0 || 0;
      const wu = (a, b) => o.win ? [[a / 32, (y0 - v0) / 36], [b / 32, (y0 - v0) / 36], [b / 32, (y1 - v0) / 36], [a / 32, (y1 - v0) / 36]] : null;
      this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], tp);                       // top
      if (!o.nobot) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], cl);           // bottom
      this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], cl, wu(x0, x1));            // +Z (south)
      this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], cl, wu(-x1, -x0));          // -Z (north)
      this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], cl, wu(-z1, -z0));          // +X (east)
      this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], cl, wu(z0, z1));            // -X (west)
      return this;
    }
    // any three.js geometry, moved by matrix m
    geo(g, m, hex) {
      const src = g.index ? g.toNonIndexed() : g, P = src.attributes.position, N = src.attributes.normal, cl = col(hex), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(cl.r, cl.g, cl.b); this.u.push(.01, .01);
      }
      return this;
    }
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
      g.computeBoundingSphere(); return g;
    }
  }
  const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  // a box with rounded edges and smooth normals (soft cartoon limbs; the outline needs smooth normals)
  function roundedBox(w, h, d, r, s = 2) {
    r = Math.min(r, w / 2 - .01, h / 2 - .01, d / 2 - .01);
    // 2s+1 segments a side put vertices only where the rounding needs them (the flat middle of each face needs none):
    // the same shape and shading as before, with about 45% fewer triangles on every body part
    const n = 2 * s + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, nr = g.attributes.normal;
    const half = [w / 2, h / 2, d / 2], m = s / n, v = [0, 0, 0], inner = [0, 0, 0], dir = [0, 0, 0];
    for (let i = 0; i < p.count; i++) {
      v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i);
      for (let a = 0; a < 3; a++) {
        const c = v[a], sg = Math.sign(c), ac = Math.abs(c), hh = half[a], core = .5 - m;
        v[a] = sg * (ac <= core ? (core > 0 ? ac / core * (hh - r) : 0) : (hh - r) + (ac - core) / m * r);
        inner[a] = cl(v[a], -(hh - r), hh - r); dir[a] = v[a] - inner[a];
      }
      const l = Math.hypot(dir[0], dir[1], dir[2]);
      if (l > 1e-6) { for (let a = 0; a < 3; a++) dir[a] /= l; p.setXYZ(i, inner[0] + dir[0] * r, inner[1] + dir[1] * r, inner[2] + dir[2] * r); nr.setXYZ(i, dir[0], dir[1], dir[2]); }
      else p.setXYZ(i, v[0], v[1], v[2]);
    }
    g.computeBoundingSphere(); return g;
  }

  /* ---------- start-up ---------- */
  function initGfx() {
    const glc = document.createElement('canvas'); glc.id = 'gl'; glc.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;display:block;background:#a8dcff';
    const cv2 = document.getElementById('cv'); cv2.parentNode.insertBefore(glc, cv2);
    const touch = matchMedia('(pointer: coarse)').matches;
    const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, powerPreference: 'high-performance', stencil: false });
    renderer.setClearColor(SKY);
    // (the scene and the city group never move: with their matrices fixed, three.js only re-makes the matrices of things
    // that can move, instead of every one of the ~900 objects every frame)
    const scene = new THREE.Scene(); scene.matrixAutoUpdate = false; scene.fog = new THREE.Fog(SKY, 1500, 2900);
    const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 20, 3400);
    const hemi = new THREE.HemisphereLight(0xf2f8ff, 0x9a9484, .62); scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff4e0, .72); sun.position.set(-.55, 1, -.55); scene.add(sun);
    X = { renderer, scene, camera, touch, hemi, sun, glc, atmos: 'city', base: Math.min(devicePixelRatio || 1, touch ? 2 : 1.75), dyn: 1, minDyn: touch ? .7 : .55, ms: 16, slowT: 0, fastT: 0, shake: 0,
      cam: { x: 0, y: 0, yaw: -Math.PI / 2, dist: 560, pitch: .92, h: 0 }, ground: new Map(), stainM: new Map(), ray: new THREE.Raycaster(), v2: new THREE.Vector2(), v3: new THREE.Vector3() };
    const onResize = () => { X.still = false; renderer.setPixelRatio(X.base * X.dyn); renderer.setSize(innerWidth, innerHeight, false); const a = innerWidth / innerHeight; camera.aspect = a;
      // held upright, the screen is narrow: open the view up so the street around you still fits across it
      camera.fov = a < 1 ? 2 * Math.atan(Math.tan(24 * Math.PI / 180) / Math.pow(a, .6)) * 180 / Math.PI : 48; camera.updateProjectionMatrix();
      X.tall = a < 1 ? 1.25 : 1; const z = X.atmos === 'zombie'; scene.fog.near = (z ? 520 : 1500) * X.tall; scene.fog.far = (z ? 1500 : 2900) * X.tall; X.fogN0 = scene.fog.near; X.fogF0 = scene.fog.far; camera.far = 3400 * X.tall; camera.updateProjectionMatrix(); };
    X.resize = onResize; addEventListener('resize', onResize); onResize();
    const ks = K.shake; K.shake = a => { if (S && S.set && S.set.shake === false && !K.bot) return; ks(a); X.shake = Math.max(X.shake, a); };
    initMaterials(); buildStatic(); initActors(); initDecay3();
  }
  // the sky, fog and light: see setAtmos in 76-world.js (district, time of day, weather, festival)
  function initMaterials() {
    // building walls: vertex colour, with windows from a tiling texture where its alpha is set; and the see-through cut
    // around the line from the camera to the player, so a building in the way never hides you
    const win = canvasTex(64, 72, (g) => {
      g.clearRect(0, 0, 64, 72);
      g.fillStyle = '#e9e4d8'; g.fillRect(9, 13, 46, 46);
      g.fillStyle = '#3d5d80'; g.fillRect(12, 16, 40, 40);
      g.fillStyle = '#6f9cc8'; g.beginPath(); g.moveTo(12, 16); g.lineTo(34, 16); g.lineTo(12, 40); g.fill();
      g.fillStyle = '#e9e4d8'; g.fillRect(30, 16, 4, 40); g.fillRect(12, 34, 40, 3);
    }, true);
    X.cut = { value: new THREE.Vector4(0, 0, 0, 0) }; X.camU = { value: new THREE.Vector3() };
    const m = lam(0xffffff, { vertexColors: true, map: win });
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <map_fragment>', '')
        .replace('#include <color_fragment>', 'vec4 txw = texture2D(map, vUv);\ndiffuseColor.rgb *= mix(vColor, txw.rgb, txw.a);');
    };
    m.customProgramCacheKey = () => 'bld';
    X.bmat = addCut(m);
    // the roofs' extras (snow, plants, vents, signs, lights) open the same hole, or they would still hide you
    X.vmat = addCut(lam(0xffffff, { vertexColors: true }));
    X.vtoon = addCut(toon(0xffffff, { vertexColors: true }));
    X.olPerson = outlineMat(.75); X.olTree = outlineMat(.07);
    // a soft round shadow for everything that moves
    X.glowTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    X.shadowTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(.6, 'rgba(0,0,0,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  }

  /* ---------- the static city ---------- */
  // the whole static city sits in one group, so a district change can throw it away and build the next one
  // The endless map: everything fixed is grouped in 1024px blocks of the map, and each block is drawn from whichever
  // copy of the map is nearest the camera (wrapBlocks moves the block, never what is in it). The view only ever
  // reaches about 1900px, far less than half the map, so each block is only ever needed in one place at a time.
  const BLKS = 1024, NBKX = Math.ceil(WPX / BLKS), NBKY = Math.ceil(WPY / BLKS);
  function blkI(bx, by) {
    bx = Math.min(NBKX - 1, Math.max(0, bx)); by = Math.min(NBKY - 1, Math.max(0, by));
    const k = by * 64 + bx; let g = X.blk.get(k);
    if (!g) { g = new THREE.Group(); g.matrixAutoUpdate = false; g.updateMatrix(); g.userData = { bx, by, cx: (bx * BLKS + Math.min(WPX, (bx + 1) * BLKS)) / 2, cy: (by * BLKS + Math.min(WPY, (by + 1) * BLKS)) / 2, ox: 0, oy: 0 }; X.cityG.add(g); X.blk.set(k, g); }
    return g;
  }
  const blkG = (x, z) => blkI(Math.floor(md(x, WPX) / BLKS), Math.floor(md(z, WPY) / BLKS));
  // Things that never move inside their block (buildings, merged decor, trees, shop fronts, props) keep the matrix they
  // were built with: three.js then skips re-making ~400 of them every frame. Their block still moves (wrapBlocks) and
  // carries them along, since a parent's move always updates its children's world matrices.
  const fixM = o => { o.updateMatrix(); o.matrixAutoUpdate = false; return o; };
  function addStatic3(obj, bx, by) { blkI(bx, by).add(fixM(obj)); }
  function wrapBlocks(fx, fy) {
    if (!X.blk) return;
    for (const g of X.blk.values()) {
      const u = g.userData, ox = WPX * Math.round((fx - u.cx) / WPX), oy = WPY * Math.round((fy - u.cy) / WPY);
      if (ox === u.ox && oy === u.oy) continue;
      u.ox = ox; u.oy = oy; g.position.set(ox, 0, oy); g.updateMatrix(); if (X.blkMoved) X.blkMoved(g);
    }
    if (X.sea) X.sea.position.set(fx, -2, fy);
  }
  function buildStatic() {
    wrapCity(WPX / 2, WPY / 2, true, true);   // everything back in the map's own square while it is built
    const sc = X.cityG = new THREE.Group(); sc.matrixAutoUpdate = false; X.scene.add(sc); X.blk = new Map(); X.blkMoved = null;
    // the sea under everything (the map has no edge any more: it is only seen through gaps far off)
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), basic(TH.sea)); sea.rotation.x = -Math.PI / 2; sea.position.set(WPX / 2, -2, WPY / 2); sc.add(sea); X.sea = sea;
    X.chunkGeo = new THREE.PlaneGeometry(CH, CH).rotateX(-Math.PI / 2);
    // buildings, merged into 1024px blocks of the map
    const groups = new Map(); X._sg = new Map(); X._pg = new Map(); if (city.dec) city.dec.win = [];
    for (const b of city.bld) { const k = Math.floor((b.x + b.w / 2) / 1024) + ',' + Math.floor((b.y + b.h / 2) / 1024); let gb = groups.get(k); if (!gb) groups.set(k, gb = new GB()); addBuilding(gb, b); }
    for (const [k, gb] of groups) { const [bx, by] = k.split(',').map(Number); addStatic3(new THREE.Mesh(gb.build(), X.bmat), bx, by); }
    for (const s of city.shops) addShopFront(s);
    // trees: a trunk and two round leafy blobs each, grouped in 1024px blocks so blocks out of view are skipped
    const tb = new Map(); for (const t of city.trees) { const k = Math.floor(t.x / 1024) + ',' + Math.floor(t.y / 1024); if (!tb.has(k)) tb.set(k, []); tb.get(k).push(t); }
    // the tree shapes depend on the district: round (Old Town), palms, pines, cactus, neon pylons
    const tk = seaTreeKind(TH.tree), snowy = seaSnowTree(), tR = seaTreeR();   // the season: snowy pines, thicker summer trees (73-season.js)
    const trunkG = tk === 'palm' ? new THREE.CylinderGeometry(2.2, 3.4, 48, 6).translate(0, 24, 0) : tk === 'pine' ? new THREE.CylinderGeometry(3, 4, 16, 6).translate(0, 8, 0) : tk === 'cactus' ? new THREE.CylinderGeometry(5, 6, 40, 8).translate(0, 20, 0) : tk === 'pylon' ? new THREE.CylinderGeometry(2, 2.4, 54, 6).translate(0, 27, 0) : new THREE.CylinderGeometry(3, 4.5, 26, 6).translate(0, 13, 0);
    const trunkM = tk === 'cactus' ? toon(0x4a8a3a) : tk === 'pylon' ? lam(0x2a2e48) : lam(TH.trunk), leafG = tk === 'pine' ? new THREE.ConeGeometry(1, 1.5, 7) : tk === 'cactus' ? new THREE.CylinderGeometry(1, 1, 1, 7) : new THREE.IcosahedronGeometry(1, 1), leafM = tk === 'pylon' ? basic(0xffffff) : tk === 'cactus' ? toon(0xffffff) : sway(toon(0xffffff)), leafOM = tk === 'pylon' || tk === 'cactus' ? X.olTree : (X.olSway || (X.olSway = sway(outlineMat(.07))));
    X.treeBlocks = [];
    for (const [k, list] of tb) {
      const n = list.length, trunk = new THREE.InstancedMesh(trunkG, trunkM, n), leaf = new THREE.InstancedMesh(leafG, leafM, n * 2), leafO = new THREE.InstancedMesh(leafG, leafOM, n * 2);
      leaf.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 6), 3); leafO.instanceMatrix = leaf.instanceMatrix;
      list.forEach((t, i) => {
        trunk.setMatrixAt(i, M4(t.x, 0, t.y, 0, t.x, 0));
        const lc = seaLeaf(t), r = t.r * 1.05 * tR, c2 = snowy ? col('#f4f8fc') : col(lc).clone().multiplyScalar(1.12);
        if (tk === 'palm') { leaf.setMatrixAt(i * 2, M4(t.x, 50, t.y, 0, t.x, 0, r * 1.35, r * .22, r * 1.35)); leaf.setMatrixAt(i * 2 + 1, M4(t.x, 54, t.y, 0, t.y, .2, r * .8, r * .3, r * .8)); }
        else if (tk === 'pine') { leaf.setMatrixAt(i * 2, M4(t.x, 14 + r * .7, t.y, 0, t.x, 0, r * .95, r * 1.25, r * .95)); leaf.setMatrixAt(i * 2 + 1, M4(t.x, 14 + r * 1.55, t.y, 0, t.y, 0, r * .66, r, r * .66)); }
        else if (tk === 'cactus') { const s2 = t.x % 2 ? 1 : -1; leaf.setMatrixAt(i * 2, M4(t.x + 8 * s2, 24, t.y, 0, 0, 0, 3.6, 16, 3.6)); leaf.setMatrixAt(i * 2 + 1, M4(t.x - 8 * s2, 30, t.y + 1, 0, 0, 0, 3.4, 12, 3.4)); }
        else if (tk === 'pylon') { leaf.setMatrixAt(i * 2, M4(t.x, 56, t.y, 0, 0, 0, 6, 6, 6)); leaf.setMatrixAt(i * 2 + 1, M4(t.x, 30, t.y, 0, 0, 0, 3.2, 3.2, 3.2)); }
        else { leaf.setMatrixAt(i * 2, M4(t.x, 22 + r * .75, t.y, 0, t.x * .7, 0, r, r * .9, r)); leaf.setMatrixAt(i * 2 + 1, M4(t.x - r * .2, 22 + r * 1.45, t.y - r * .15, 0, t.y, 0, r * .62, r * .58, r * .62)); }
        leaf.setColorAt(i * 2, col(lc)); leaf.setColorAt(i * 2 + 1, tk === 'cactus' ? col(t.c) : c2);
      });
      const [bx, by] = k.split(',').map(Number), box = new THREE.Box3(new THREE.Vector3(bx * 1024 - 40, 0, by * 1024 - 40), new THREE.Vector3(bx * 1024 + 1064, 90, by * 1024 + 1064));
      const bg = blkI(bx, by); for (const m of [trunk, leaf, leafO]) { m.frustumCulled = false; bg.add(fixM(m)); }
      X.treeBlocks.push({ box, ms: [trunk, leaf, leafO], g: bg });
    }
    // props: gas pumps, barrels, fountains
    for (const p of city.props) addProp(p);
    buildDecor(sc); buildDecay3(sc);
  }
  // throw the old district away (meshes, textures, the ground squares and the markers) and build the new one
  function rebuildCity() {
    if (!X || !X.cityG) return;
    X.scene.remove(X.cityG);
    X.cityG.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map && o.material.map !== X.glowTex) o.material.map.dispose(); });
    for (const [, e] of X.ground) { X.scene.remove(e.mesh); e.tex.dispose(); e.mesh.material.dispose(); } X.ground.clear(); for (const e of X.gPool || []) { e.tex.dispose(); e.mesh.material.dispose(); } X.gPool = [];
    for (const [, e] of X.stainM) { X.scene.remove(e.mesh); e.tex.dispose(); e.mesh.material.dispose(); } X.stainM.clear();
    for (const [c, v] of CV.vis) { X.scene.remove(v.g); artDrop(v); } CV.vis.clear();
    buildStatic(); cityMarkers(); X.atmos = null;
  }
  function addBuilding(gb, b) {
    if (b.cc || b.lm === 'park') { (b.cc ? addCollapsed : addGarage)(gb, b); decayBuilding(gb, b); return; }
    const h = b.h3, x0 = b.x + 3, z0 = b.y + 3, x1 = b.x + b.w - 3, z1 = b.y + b.h - 3, wall = b.glass ? '#8fb3cb' : b.wall;
    const roof = seaRoof(b.roof), dk = '#' + col(wall).clone().multiplyScalar(.62).getHexString(), rf = col(roof), rdk = '#' + rf.clone().multiplyScalar(.8).getHexString();
    gb.box(x0 - 2, 0, z0 - 2, x1 + 2, 12, z1 + 2, dk, { nobot: true });                           // the ground floor plinth
    gb.box(x0, 12, z0, x1, h, z1, wall, { win: true, v0: 12, top: roof, nobot: true });           // walls with windows, the roof
    gb.box(x0 - 3, h - 2, z0 - 3, x1 + 3, h + 3, z1 + 3, dk, { nobot: true, top: rdk });           // the cornice
    const t = 5, ph = h + 9;
    gb.box(x0 - 3, h + 3, z0 - 3, x1 + 3, ph, z0 + t - 3, dk, { nobot: true }); gb.box(x0 - 3, h + 3, z1 - t + 3, x1 + 3, ph, z1 + 3, dk, { nobot: true });
    gb.box(x0 - 3, h + 3, z0 + t - 3, x0 + t - 3, ph, z1 - t + 3, dk, { nobot: true }); gb.box(x1 - t + 3, h + 3, z0 + t - 3, x1 + 3, ph, z1 - t + 3, dk, { nobot: true });
    const w = b.w, d = b.h;
    for (const q of b.det) {
      const dx = b.x + 14 + q.x * (w - 28 - q.w * w), dz = b.y + 14 + q.y * (d - 28 - q.h * d), sx = Math.min(26, q.w * w), sz = Math.min(22, q.h * d);
      if (b.pad && Math.hypot(dx - (b.x + w / 2), dz - (b.y + d / 2)) < Math.min(w, d) * .38) continue;
      if (q.k === 'tank') { gb.geo(new THREE.CylinderGeometry(11, 11, 18, 10), M4(dx + 10, h + 17, dz + 10), '#8a6a4a'); gb.geo(new THREE.ConeGeometry(12, 7, 10), M4(dx + 10, h + 29, dz + 10), '#6e5238'); gb.box(dx + 2, h, dz + 2, dx + 18, h + 8, dz + 18, '#4a4f58', { nobot: true }); }
      else if (q.k === 'vent') gb.box(dx, h, dz, dx + sx, h + 9, dz + sz, '#b8bcc4', { nobot: true, top: '#d2d5dc' });
      else gb.box(dx, h, dz, dx + sx, h + 14, dz + sz, rdk, { nobot: true });
    }
    if (b.pad) {
      const cx = b.x + w / 2, cz = b.y + d / 2, r = Math.min(w, d) * .3;
      gb.geo(new THREE.CylinderGeometry(r + 10, r + 10, 1.5, 24), M4(cx, h + 3.8, cz), '#4a4f58');
      gb.geo(new THREE.TorusGeometry(r, 3, 4, 28), M4(cx, h + 4.6, cz, Math.PI / 2), '#ffd23f');
      const s = r * .45; gb.box(cx - s, h + 4, cz - s * .9, cx - s * .6, h + 5.2, cz + s * .9, '#ffd23f'); gb.box(cx + s * .6, h + 4, cz - s * .9, cx + s, h + 5.2, cz + s * .9, '#ffd23f'); gb.box(cx - s * .6, h + 4, cz - s * .15, cx + s * .6, h + 5.2, cz + s * .15, '#ffd23f');
    }
    decayBuilding(gb, b);
  }
  // a gun shop or respray: door, striped awning and a lit sign on the front wall
  function addShopFront(s) {
    const b = s.b, north = s.y < b.y, z = north ? b.y + 1 : b.y + b.h - 1, out = north ? -1 : 1, info = SHOPS[s.kind];
    const g = new GB();
    g.box(s.x - 13, 0, z - 2, s.x + 13, 34, z + 2, '#2a2d35');
    for (let k = 0; k < 6; k++) { const x0 = s.x - 48 + k * 16; g.geo(new THREE.BoxGeometry(16, 3, 26), M4(x0 + 8, 44, z + out * 12, out * -.35, 0, 0), k % 2 ? '#ffffff' : info.col); }
    const m = new THREE.Mesh(g.build(), X.vmat), bg = blkG(s.x, s.y); bg.add(fixM(m));
    const tex = canvasTex(256, 64, (c) => { c.fillStyle = '#1f2229'; c.fillRect(0, 0, 256, 64); c.fillStyle = info.col; c.fillRect(4, 4, 248, 56); c.font = "40px 'Lilita One', 'Arial Black', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 6; c.strokeStyle = '#1f2229'; c.strokeText(info.name, 128, 34); c.fillStyle = '#fff'; c.fillText(info.name, 128, 34); });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(96, 24), basic(0xffffff, { map: tex })); sign.position.set(s.x, 66, z + out * 1.5); if (north) sign.rotation.y = Math.PI; bg.add(fixM(sign));
    s.signTex = tex;
  }
  function addProp(p) {
    const g = new GB();
    if (p.k === 'pump') {
      g.box(p.x - 14, 0, p.y - 11, p.x + 14, 4, p.y + 11, '#5d626d');
      g.box(p.x - 10, 4, p.y - 7, p.x + 10, 34, p.y + 7, '#e0453a', { top: '#c23a30' });
      g.box(p.x - 7, 20, p.y - 7.6, p.x + 7, 28, p.y + 7.6, '#ffd23f'); g.box(p.x + 10, 10, p.y - 2, p.x + 13, 22, p.y + 2, '#1f2229');
      p.mesh = new THREE.Mesh(g.build(), X.vtoon); p.deadMat = X.deadMat || (X.deadMat = toon(0x2a2624));
    } else if (p.k === 'barrel') {
      g.geo(new THREE.CylinderGeometry(10, 10, 24, 12), M4(p.x, 12, p.y), '#d8402e');
      g.geo(new THREE.TorusGeometry(10.2, 1.2, 4, 14), M4(p.x, 8, p.y, Math.PI / 2), '#ffd23f'); g.geo(new THREE.TorusGeometry(10.2, 1.2, 4, 14), M4(p.x, 17, p.y, Math.PI / 2), '#ffd23f');
      g.geo(new THREE.CylinderGeometry(8, 8, 1, 12), M4(p.x, 24.2, p.y), '#a8301f');
      p.mesh = new THREE.Mesh(g.build(), X.vtoon);
    } else if (p.k === 'fountain') {
      g.geo(new THREE.CylinderGeometry(p.r + 9, p.r + 11, 12, 24), M4(p.x, 6, p.y), '#aab2bc');
      g.geo(new THREE.CylinderGeometry(p.r + 1, p.r + 1, 1, 24), M4(p.x, 11, p.y), '#4aa8e0');
      g.geo(new THREE.CylinderGeometry(5, 7, 30, 10), M4(p.x, 15, p.y), '#c4ccd4');
      g.geo(new THREE.CylinderGeometry(14, 6, 6, 14), M4(p.x, 31, p.y), '#c4ccd4'); g.geo(new THREE.CylinderGeometry(12, 12, 1, 14), M4(p.x, 34.2, p.y), '#6cc0f0');
      p.mesh = new THREE.Mesh(g.build(), X.vtoon);
    } else return;
    blkG(p.x, p.y).add(fixM(p.mesh));
  }

  /* ---------- ground and blood: textured squares under the camera ---------- */
  const gDist = (a, b) => a[2] - b[2];
  function updateGround(fx, fy, R2, fr) {
    wrapBlocks(fx, fy);
    // (numeric keys, a frame stamp instead of a set of wanted keys, and reused list slots: no garbage every frame)
    const GF = X.gF = (X.gF || 0) + 1, cx0 = Math.floor((fx - R2) / CH), cx1 = Math.floor((fx + R2) / CH), cy0 = Math.floor((fy - R2) / CH), cy1 = Math.floor((fy + R2) / CH);   // no edges: the squares go on for ever
    const box = X._gBox || (X._gBox = new THREE.Box3()), list = X._gList || (X._gList = []), slots = X._gSlots || (X._gSlots = []); list.length = 0;
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      box.min.set(cx * CH, -2, cy * CH); box.max.set(cx * CH + CH, 2, cy * CH + CH);
      if (!fr.intersectsBox(box)) continue;
      const it = slots[list.length] || (slots[list.length] = [0, 0, 0]); it[0] = cx; it[1] = cy; it[2] = Math.hypot(cx * CH + CH / 2 - fx, cy * CH + CH / 2 - fy); list.push(it);
    }
    list.sort(gDist);
    // texture uploads are spread out so none lands in one frame: at most 2 new ground squares (they are made well
    // before they come into view) and 2 refreshed blood layers a frame; the rest wait a frame or two
    let made = 0, ups = 0; X.stUp = (X.stUp || 0) - 1;   // tyre-mark layers: one refresh every 4 frames at most
    for (let li = 0; li < list.length; li++) {
      const cx = list[li][0], cy = list[li][1], key = cx * 1048576 + cy;
      let e = X.ground.get(key);
      if (!e) {
        if (made >= 1 && X.ground.size) { const st0 = X.stainM.get(key); if (st0) st0.wf = GF; continue; } made++;
        const pool = X.gPool || (X.gPool = []), cv = groundChunk(cx, cy);
        if (pool.length) { e = pool.pop(); e.tex.image = cv; e.tex.needsUpdate = true; X.scene.add(e.mesh); }   // same size: the GPU texture is refilled, not reallocated
        else { const tex = new THREE.CanvasTexture(cv); tex.anisotropy = Math.min(8, X.renderer.capabilities.getMaxAnisotropy()); e = { mesh: new THREE.Mesh(X.chunkGeo, basic(0xffffff, { map: tex })), tex }; X.scene.add(e.mesh); }
        e.mesh.position.set(cx * CH + CH / 2, 0, cy * CH + CH / 2);
        if (X.gTint) e.mesh.material.color.copy(X.gTint);
        X.ground.set(key, e);
      } else { X.ground.delete(key); X.ground.set(key, e); }
      e.mesh.visible = true; e.wf = GF;
      // blood and tyre marks on top
      const sc = stainChunk(md(cx, WPX / CH), md(cy, WPY / CH), false); let st = X.stainM.get(key);
      if (sc && (!st || st.c !== sc)) {
        if (st) { X.scene.remove(st.mesh); st.tex.dispose(); st.mesh.material.dispose(); }
        const tex = new THREE.CanvasTexture(sc); tex.anisotropy = 4;
        const mesh = new THREE.Mesh(X.chunkGeo, basic(0xffffff, { map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
        mesh.position.set(cx * CH + CH / 2, .4, cy * CH + CH / 2); mesh.renderOrder = 1; X.scene.add(mesh); if (X.gTint) mesh.material.color.copy(X.gTint); X.stainM.set(key, st = { mesh, tex, c: sc, sk: md(cx, WPX / CH) + ',' + md(cy, WPY / CH) }); sc.dirty = false;
      }
      if (st) { st.mesh.visible = true; st.wf = GF; if (sc && sc.dirty && ups < 1 && X.stUp <= 0) { ups++; X.stUp = 4; st.tex.needsUpdate = true; sc.dirty = false; } }
    }
    for (const e of X.ground.values()) if (e.wf !== GF) e.mesh.visible = false;
    for (const e of X.stainM.values()) if (e.wf !== GF) e.mesh.visible = false;
    // keep the 48 most recently seen ground squares
    while (X.ground.size > 48) { const [k, e] = X.ground.entries().next().value; if (e.wf === GF) break; X.scene.remove(e.mesh); X.ground.delete(k); const pool = X.gPool || (X.gPool = []); if (pool.length < 8) pool.push(e); else { e.tex.dispose(); e.mesh.material.dispose(); } }
    for (const [k, e] of X.stainM) { if (stains.get(e.sk) === e.c) continue; X.scene.remove(e.mesh); e.tex.dispose(); e.mesh.material.dispose(); X.stainM.delete(k); }
  }
