  /* ---------- the 3D view: three.js, the texture sheet, block meshes, falling pieces, debris, smoke, models, sky and sea ---------- */
  let X = null, ready = false, failed = false, LITE = false;
  const loadScript = u => new Promise((res, rej) => { const s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const isTouch = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const lowEnd = () => isTouch() || (navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 8) <= 4;
  /* ----- the texture sheet: sixteen 256 px tiles painted by code, one for each material, each tile repeats cleanly ----- */
  function paintTiles() {
    // every tile is 16 x 16 flat squares: four little cubes to a block, each its own shade, like a model built of tiny bricks
    const R = mulberry(99), tiles = [], hx = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    const j = (c, a) => { const q = typeof c === 'string' ? hx(c) : c, k = 1 + (R() - .5) * 2 * a; return [q[0] * k, q[1] * k, q[2] * k]; }, dk = (c, k) => [c[0] * k, c[1] * k, c[2] * k], pk = a => a[(R() * a.length) | 0];
    const mk = fn => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); for (let cy = 0; cy < 16; cy++) for (let cx = 0; cx < 16; cx++) { const q = fn(cx, cy); g.fillStyle = `rgb(${cl(q[0], 0, 255) | 0},${cl(q[1], 0, 255) | 0},${cl(q[2], 0, 255) | 0})`; g.fillRect(cx * 16, cy * 16, 16, 16); } return c; };
    const tone = n => Array.from({ length: n }, () => 1 + (R() - .5) * .24);
    tiles[0] = mk(() => R() < .04 ? j('#9c9486', .05) : j(pk(['#86663f', '#7a5c39', '#916f46']), .05));
    tiles[1] = mk(() => j('#4d5159', .08));
    tiles[2] = mk(() => j(pk(['#e3cf98', '#dcc78e', '#e8d6a4']), .03));
    tiles[3] = mk(() => R() < .012 ? j('#e9dc5e', .04) : j(pk(['#4f9636', '#488c2f', '#58a03d', '#4f9636']), .05));
    tiles[4] = mk(() => j(pk(['#474b53', '#42464e', '#4c5058']), .04));
    { const t = tone(4); tiles[5] = mk((cx, cy) => { const p = cx >> 2, c = dk(j('#a9743f', .035), t[p]); return cx % 4 === 0 || cy === (p * 5 + 3) % 16 ? dk(c, .8) : c; }); }
    { const t = tone(64); tiles[6] = mk((cx, cy) => { const row = cy >> 1, b = (((cx + (row % 2) * 2) % 16) >> 2) + row * 4; return dk(j('#b5553c', .03), t[b] * (cy % 2 ? .93 : 1)); }); }
    tiles[7] = mk((cx, cy) => dk(j('#a9a8a2', .03), cx % 8 === 0 || cy % 8 === 0 ? .88 : 1));
    tiles[8] = mk((cx, cy) => cx % 8 === 0 || cy % 8 === 0 ? j('#3a5564', .03) : (cx + cy) % 8 < 2 ? j('#d2f0fa', .01) : j('#a9dcef', .02));
    tiles[9] = mk((cx, cy) => dk(j(cx % 2 ? '#b7c5cf' : '#9aa9b5', .03), cy % 8 === 0 ? .85 : 1));
    tiles[10] = mk((cx, cy) => cx % 4 === 1 && cy % 4 === 1 ? j('#7e8a9a', .03) : dk(j('#56606e', .05), cx % 8 === 0 || cy % 8 === 0 ? .8 : 1));
    tiles[11] = mk((cx, cy) => cy >= 6 && cy <= 9 ? ((cx + cy) % 4 < 2 ? j('#f2c12e', .02) : j('#222226', .02)) : j(cx % 2 ? '#d9482b' : '#c23c22', .03));
    tiles[12] = mk(() => j('#efe3c8', .022));
    { const t = tone(64); tiles[13] = mk((cx, cy) => { const row = cy >> 1, b = (((cx + (row % 2)) % 16) >> 1) + row * 8; return dk(j('#c8683e', .02), t[b % 64] * (cy % 2 ? .84 : 1)); }); }
    tiles[14] = mk(() => j(pk(['#3f8a30', '#4f9a3a', '#357a2b', '#5aa843']), .08));
    tiles[15] = mk((cx, cy) => cy === 6 || cy === 7 ? j('#eef2f5', .015) : dk(j(cx % 2 ? '#3f7fc4' : '#356fb0', .03), cy % 8 === 0 ? .85 : 1));
    const A = document.createElement('canvas'); A.width = A.height = 1024; const ag = A.getContext('2d'); ag.imageSmoothingEnabled = false;
    for (let i = 0; i < 16; i++) { const cx = (i % 4) * 256, cy = (i >> 2) * 256; ag.save(); ag.beginPath(); ag.rect(cx, cy, 256, 256); ag.clip(); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) ag.drawImage(tiles[i], cx + 16 + dx * 224, cy + 16 + dy * 224, 224, 224); ag.restore(); }
    return A;
  }
  function canvasTex(w, h, fn, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; t.encoding = THREE.sRGBEncoding; return t; }
  // the block material: one texture sheet for every chunk; the shader picks the tile and repeats it across merged faces
  function blockMat(tex, gl2, glass) {
    const m = new THREE.MeshLambertMaterial({ map: tex, transparent: !!glass, opacity: glass ? .62 : 1, depthWrite: !glass });
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 tile;\nvarying float vTile;\nvarying float vAo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTile = tile.x; vAo = 0.5 + tile.y * 0.16667;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTile;\nvarying float vAo;').replace('#include <map_fragment>',
        'vec2 tf = fract(vUv); tf.y = 1.0 - tf.y; float tl = floor(vTile + 0.5); vec2 tu = (vec2(mod(tl, 4.0), floor(tl * 0.25)) + 0.0625 + tf * 0.875) * 0.25;\n' +
        (gl2 ? 'vec4 texelColor = textureGrad(map, tu, dFdx(vUv) * 0.21875, dFdy(vUv) * 0.21875);' : 'vec4 texelColor = texture2D(map, tu);') + '\ntexelColor = mapTexelToLinear(texelColor); vec2 vc = floor(vUv * 16.0); float hv = fract(sin(dot(vc + tl * 7.0, vec2(12.9898, 78.233))) * 43758.5453); float fw = clamp(1.0 - (abs(dFdx(vUv.x)) + abs(dFdy(vUv.y)) + abs(dFdx(vUv.y)) + abs(dFdy(vUv.x))) * 9.0, 0.0, 1.0);\ntexelColor.rgb *= 1.0 + (hv - 0.5) * 0.13 * fw; diffuseColor *= texelColor; diffuseColor.rgb *= vAo * vAo * (2.0 - vAo) ;');
    };
    return m;
  }
  function initGfx() {
    LITE = SV.lite === 1 || (SV.lite !== 0 && lowEnd());
    const glc = document.createElement('canvas'); glc.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;background:#bfe0f2';
    const cv2 = document.getElementById('cv'); cv2.parentNode.insertBefore(glc, cv2);
    const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: !LITE, powerPreference: 'high-performance' }), gl2 = renderer.capabilities.isWebGL2;
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .9;
    const scene = new THREE.Scene(), haze = new THREE.Color('#c4e2f4'); scene.background = haze; scene.fog = new THREE.Fog(haze, 60, 300);
    const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .08, 1400); camera.rotation.order = 'YXZ'; scene.add(camera);
    const hemi = new THREE.HemisphereLight('#dcecff', '#9a8a70', .78); scene.add(hemi);
    const sun = new THREE.DirectionalLight('#ffe9c2', 1.2); sun.position.set(60, 110, 40); scene.add(sun); scene.add(sun.target);
    const atlas = new THREE.CanvasTexture(paintTiles()); atlas.flipY = false; atlas.encoding = THREE.sRGBEncoding; atlas.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); atlas.magFilter = THREE.NearestFilter; if (!gl2) { atlas.generateMipmaps = false; atlas.minFilter = THREE.LinearFilter; }
    X = { renderer, scene, camera, hemi, sun, gl2, atlas, mats: [blockMat(atlas, gl2, false), blockMat(atlas, gl2, true)], chunks: new Map(), bodies: [], vm: new Map(), pm: [], rm: new Map(), shake: 0, t: 0, slow: 0, fpsA: 60, pr: 1, beams: [], balls: [], rings: [], marks: [], queue: [] };
    // sky: a gradient dome, a sun and slow clouds
    { const g = new THREE.SphereGeometry(1200, 24, 12), c = [], top = new THREE.Color('#3f8fe0'), mid = new THREE.Color('#9fd0f2'), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = cl(p.getY(i) / 1200, 0, 1), col = mid.clone().lerp(top, Math.pow(k, .6)); if (p.getY(i) < 0) col.copy(haze); else col.lerp(haze, Math.pow(1 - k, 8)); c.push(col.r, col.g, col.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); X.sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); X.sky.renderOrder = -10; scene.add(X.sky);
      const st = canvasTex(128, 128, (g2) => { const gr = g2.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(.18, 'rgba(255,244,200,.9)'); gr.addColorStop(.4, 'rgba(255,230,160,.25)'); gr.addColorStop(1, 'rgba(255,230,160,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128); });
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, fog: false, depthWrite: false, transparent: true })); sp.scale.set(260, 260, 1); sp.position.set(60, 110, 40).normalize().multiplyScalar(1000); X.sky.add(sp);
      const ct = canvasTex(32, 16, (g2) => { g2.fillStyle = 'rgba(255,255,255,.92)'; for (let i = 0; i < 9; i++) { const w2 = 4 + ((Math.random() * 9) | 0), h2 = 2 + ((Math.random() * 3) | 0); g2.fillRect(4 + ((Math.random() * (24 - w2)) | 0), 5 + ((Math.random() * 5) | 0), w2, h2); } }); ct.magFilter = THREE.NearestFilter; ct.minFilter = THREE.LinearFilter;
      X.clouds = new THREE.Group(); for (let i = 0; i < (LITE ? 7 : 14); i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(260, 130), new THREE.MeshBasicMaterial({ map: ct, transparent: true, fog: false, depthWrite: false, opacity: .9 })); m.rotation.x = Math.PI / 2; m.position.set(-700 + Math.random() * 1400, 170 + Math.random() * 60, -700 + Math.random() * 1400); m.scale.setScalar(.7 + Math.random() * 1.2); X.clouds.add(m); } scene.add(X.clouds); }
    // the sea and the reservoir
    { const wt = canvasTex(32, 32, (g, w) => { for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const k = Math.random(); g.fillStyle = k < .06 ? '#6fb6da' : k < .2 ? '#2a7cab' : k < .6 ? '#2f86b8' : '#3490c2'; g.fillRect(x, y, 1, 1); } }, [330, 330]); wt.magFilter = THREE.NearestFilter;
      X.seaTex = wt; X.sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), new THREE.MeshPhongMaterial({ map: wt, transparent: true, opacity: .86, shininess: 90, specular: '#bfe6ff' })); X.sea.rotation.x = -Math.PI / 2; X.sea.position.set(128, SEA, 128); scene.add(X.sea);
      const rt = wt.clone(); rt.needsUpdate = true; rt.repeat.set(5, 5); X.res = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshPhongMaterial({ map: rt, transparent: true, opacity: .86, shininess: 90 })); X.res.rotation.x = -Math.PI / 2; scene.add(X.res); }
    // debris: one instanced mesh of small cubes
    { const n = X.dN = LITE ? 360 : 1300; X.deb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#ffffff' }), n); X.deb.frustumCulled = false; X.deb.instanceMatrix.setUsage(THREE.DynamicDrawUsage); X.dA = new Float32Array(n * 12); X.dC = new Uint8Array(n); X.dI = 0; X.dummy = new THREE.Object3D();
      const z = new THREE.Matrix4().makeScale(0, 0, 0), c = new THREE.Color(1, 1, 1); for (let i = 0; i < n; i++) { X.deb.setMatrixAt(i, z); X.deb.setColorAt(i, c); } scene.add(X.deb); X.dcol = MAT.map(m => m ? new THREE.Color(m.col).convertSRGBToLinear() : null); }
    // smoke, dust, fire and sparks: one cloud of soft points
    { const n = X.pN = LITE ? 520 : 1500, g = new THREE.BufferGeometry(); X.pP = new Float32Array(n * 3); X.pCol = new Float32Array(n * 4); X.pS = new Float32Array(n * 2); X.pD = new Float32Array(n * 10); X.pI = 0;
      g.setAttribute('position', new THREE.BufferAttribute(X.pP, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('col', new THREE.BufferAttribute(X.pCol, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('sz', new THREE.BufferAttribute(X.pS, 2).setUsage(THREE.DynamicDrawUsage));
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { sc: { value: 600 } },
        vertexShader: 'attribute vec4 col; attribute vec2 sz; varying vec4 vC; varying float vA; uniform float sc; void main(){ vC = col; vA = sz.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(420.0, sz.x * sc / max(0.5, -mv.z)); }',
        fragmentShader: 'varying vec4 vC; varying float vA; void main(){ vec2 pc = abs(gl_PointCoord - 0.5) * 2.0; float a = step(max(pc.x, pc.y), 0.92) * vC.a * (0.82 + 0.18 * step(pc.y + pc.x, 1.1)); gl_FragColor = vec4(vC.rgb * a, a * (1.0 - vA)); }' });
      X.pts = new THREE.Points(g, mat); X.pts.frustumCulled = false; X.pts.renderOrder = 5; scene.add(X.pts); }
    X.flash = new THREE.PointLight('#ffb060', 0, 60, 1.6); scene.add(X.flash);
    X.gBall = new THREE.SphereGeometry(1, 14, 10); X.gRing = new THREE.RingGeometry(.82, 1, 32); X.gCyl = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); X.gCyl.rotateX(Math.PI / 2);
    buildModels(); setQuality(); onResize(); addEventListener('resize', onResize);
  }
  function onResize() { if (!X) return; X.renderer.setPixelRatio(X.pr); X.renderer.setSize(innerWidth, innerHeight, false); X.camera.aspect = innerWidth / innerHeight; X.camera.updateProjectionMatrix(); X.pts.material.uniforms.sc.value = innerHeight * X.pr * .9; }
  function setQuality() {
    X.pr = LITE ? Math.min(1, (window.devicePixelRatio || 1)) * .8 : Math.min(1.5, window.devicePixelRatio || 1); X.fogN = LITE ? 55 : 90; X.fogF = LITE ? 185 : 380; X.scene.fog.near = X.fogN; X.scene.fog.far = X.fogF;
    const sh = !LITE; X.renderer.shadowMap.enabled = sh; X.renderer.shadowMap.type = THREE.PCFSoftShadowMap; X.sun.castShadow = sh;
    if (sh) { const c = X.sun.shadow.camera; c.left = c.bottom = -70; c.right = c.top = 70; c.near = 10; c.far = 320; c.updateProjectionMatrix(); X.sun.shadow.mapSize.set(2048, 2048); X.sun.shadow.bias = -.0006; X.sun.shadow.normalBias = .06; }
    X.hemi.intensity = LITE ? .74 : .62; for (const m of X.mats) m.needsUpdate = true; onResize();
  }
  /* ----- block meshes: each 32-block chunk becomes one mesh, flat neighbours of one material merged into big faces ----- */
  const mask = new Uint16Array(CS * CS), c3 = [0, 0, 0];
  const occ = () => { const x = c3[0], y = c3[1], z = c3[2]; if (x < 0 || z < 0 || x >= NX || z >= NZ || y < 0 || y >= NY) return 0; const m = W[x + NX * (z + NZ * y)]; return m && m !== 8 ? 1 : 0; };
  function meshChunk(key) {
    const cx = key % CXN, cz = ((key / CXN) | 0) % CZN, cy = (key / (CXN * CZN)) | 0, x0 = cx * CS, y0 = cy * CS, z0 = cz * CS, old = X.chunks.get(key);
    const P = [[], []], Nn = [[], []], U = [[], []], T = [[], []], Ix = [[], []], o0 = [x0, y0, z0], pos = [0, 0, 0];
    let any = false; for (let y = y0; y < y0 + CS && !any; y++) for (let z = z0; z < z0 + CS && !any; z++) { const b = x0 + NX * (z + NZ * y); for (let x = 0; x < CS; x++) if (W[b + x]) { any = true; break; } }
    if (any) for (let d = 0; d < 3; d++) { const u = (d + 1) % 3, v = (d + 2) % 3;
      for (let dir = 1; dir >= -1; dir -= 2) for (let s = 0; s < CS; s++) { let cnt = 0;
        for (let j = 0; j < CS; j++) for (let i = 0; i < CS; i++) { pos[d] = s; pos[u] = i; pos[v] = j; const gx = x0 + pos[0], gy = y0 + pos[1], gz = z0 + pos[2], m = W[gx + NX * (gz + NZ * gy)]; let vis = 0;
          if (m) { const nx = gx + (d === 0 ? dir : 0), ny = gy + (d === 1 ? dir : 0), nz = gz + (d === 2 ? dir : 0); const n = (nx < 0 || nz < 0 || nx >= NX || nz >= NZ || ny < 0) ? 1 : ny >= NY ? 0 : W[nx + NX * (nz + NZ * ny)];
            if (n === 0 || (n === 8 && m !== 8)) { // the four corners of this face: darker where neighbours crowd in (soft shading in the creases)
              const L = o0[d] + s + dir, gi = o0[u] + i, gj = o0[v] + j; c3[d] = L;
              c3[u] = gi - 1; c3[v] = gj; const l = occ(); c3[u] = gi + 1; const r = occ(); c3[u] = gi; c3[v] = gj - 1; const b = occ(); c3[v] = gj + 1; const t = occ();
              c3[u] = gi - 1; c3[v] = gj - 1; const bl = occ(); c3[u] = gi + 1; const br = occ(); c3[v] = gj + 1; const tr = occ(); c3[u] = gi - 1; const tl = occ();
              const a0 = l && b ? 0 : 3 - (l + b + bl), a1 = r && b ? 0 : 3 - (r + b + br), a2 = r && t ? 0 : 3 - (r + t + tr), a3 = l && t ? 0 : 3 - (l + t + tl);
              vis = m | (a0 | a1 << 2 | a2 << 4 | a3 << 6) << 8; } }
          mask[i + j * CS] = vis; if (vis) cnt++; }
        if (!cnt) continue;
        for (let j = 0; j < CS; j++) for (let i = 0; i < CS;) { const mv = mask[i + j * CS]; if (!mv) { i++; continue; }
          const m = mv & 255, kq = mv >> 8, a0 = kq & 3, a1 = kq >> 2 & 3, a2 = kq >> 4 & 3, a3 = kq >> 6 & 3, uC = a0 === a1 && a3 === a2, vC = a0 === a3 && a1 === a2, uni = uC && vC;
          let w = 1, h = 1; if (uC) while (i + w < CS && mask[i + w + j * CS] === mv) w++; if (uni || (vC && w === 1)) { out: for (; j + h < CS; h++) for (let k = 0; k < w; k++) if (mask[i + k + (j + h) * CS] !== mv) break out; }
          for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) mask[i + a + (j + b) * CS] = 0;
          const g = m === 8 ? 1 : 0, p = P[g], base = p.length / 3, c = [0, 0, 0], ao = [a0, a1, a2, a3]; c[d] = o0[d] + s + (dir > 0 ? 1 : 0); c[u] = o0[u] + i; c[v] = o0[v] + j;
          for (let q = 0; q < 4; q++) { const a = (q === 1 || q === 2) ? w : 0, b = q >= 2 ? h : 0, e = [c[0], c[1], c[2]]; e[u] += a; e[v] += b; p.push(e[0] * BS, e[1] * BS, e[2] * BS); Nn[g].push(d === 0 ? dir : 0, d === 1 ? dir : 0, d === 2 ? dir : 0); const ua = e[u] * .25, va = e[v] * .25; if (d === 2) U[g].push(ua, va); else U[g].push(va, ua); T[g].push(m & 15, ao[q]); }
          const fl = a0 + a2 < a1 + a3;
          if (dir > 0) { if (fl) Ix[g].push(base + 1, base + 2, base + 3, base + 1, base + 3, base); else Ix[g].push(base, base + 1, base + 2, base, base + 2, base + 3); } else { if (fl) Ix[g].push(base + 1, base + 3, base + 2, base + 1, base, base + 3); else Ix[g].push(base, base + 2, base + 1, base, base + 3, base + 2); }
          i += w; } } }
    if (old) { X.scene.remove(old); old.geometry.dispose(); X.chunks.delete(key); }
    const n0 = P[0].length / 3, n1 = P[1].length / 3; if (!n0 && !n1) return;
    const m = new THREE.Mesh(blockGeo(P[0].concat(P[1]), Nn[0].concat(Nn[1]), U[0].concat(U[1]), T[0].concat(T[1]), Ix[0], Ix[1], n0), X.mats); m.castShadow = m.receiveShadow = !LITE; m.matrixAutoUpdate = false; X.scene.add(m); X.chunks.set(key, m);
  }
  function blockGeo(P, Nn, U, T, I0, I1, n0) {
    const g = new THREE.BufferGeometry(), nI = I0.length + I1.length, idx = P.length / 3 > 65535 ? new Uint32Array(nI) : new Uint16Array(nI); idx.set(I0); for (let i = 0; i < I1.length; i++) idx[I0.length + i] = I1[i] + n0;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(Nn), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setAttribute('tile', new THREE.BufferAttribute(new Uint8Array(T), 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1)); if (I0.length) g.addGroup(0, I0.length, 0); if (I1.length) g.addGroup(I0.length, I1.length, 1); g.computeBoundingSphere(); return g;
  }
  function allDirty() { for (const m of X.chunks.values()) { X.scene.remove(m); m.geometry.dispose(); } X.chunks.clear(); for (let k = 0; k < CXN * CYN * CZN; k++) dirty.add(k); for (const b of X.bodies) { X.scene.remove(b.mesh); b.mesh.geometry.dispose(); } X.bodies.length = 0; X.dA.fill(0); X.dC.fill(0); X.pD.fill(0); X.loadN = dirty.size; }
  // rebuild the chunks that changed, nearest first, for a few milliseconds a frame
  function meshWork(ms) {
    if (!dirty.size) return; const c = X.camera.position, t0 = performance.now(); let arr = Array.from(dirty);
    if (arr.length > 1) { const dist = k => { const cx = k % CXN, cz = ((k / CXN) | 0) % CZN, cy = (k / (CXN * CZN)) | 0; return Math.abs((cx + .5) * 16 - c.x) + Math.abs((cz + .5) * 16 - c.z) + Math.abs((cy + .5) * 16 - c.y) * .5; }; arr = arr.map(k => [dist(k), k]).sort((a, b) => a[0] - b[0]).map(a => a[1]); }
    for (const k of arr) { dirty.delete(k); meshChunk(k); if (performance.now() - t0 > ms) break; }
  }
  /* ----- debris and particles ----- */
  function debris(x, y, z, vx, vy, vz, size, mat, life) { const i = X.dI; X.dI = (i + 1) % X.dN; const A = X.dA, o = i * 12; A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = vx; A[o + 4] = vy; A[o + 5] = vz; A[o + 6] = size; A[o + 7] = life || (LITE ? 6 : 10) + Math.random() * 6; A[o + 8] = Math.random() * 6; A[o + 9] = Math.random() * 6; A[o + 10] = (Math.random() - .5) * 14; A[o + 11] = 0; X.dC[i] = 1; X.deb.setColorAt(i, X.dcol[mat] || X.dcol[7]); X.dcolDirty = true; }
  function stepDebris(dt) {
    const A = X.dA, C = X.dC, D = X.dummy; let any = false;
    for (let i = 0; i < X.dN; i++) { if (!C[i]) continue; const o = i * 12; any = true; A[o + 7] -= dt;
      if (A[o + 7] <= 0) { C[i] = 0; D.scale.setScalar(0); D.updateMatrix(); X.deb.setMatrixAt(i, D.matrix); continue; }
      if (C[i] === 1) { A[o + 4] -= 16 * dt; const nx = A[o] + A[o + 3] * dt, ny = A[o + 1] + A[o + 4] * dt, nz = A[o + 2] + A[o + 5] * dt;
        if (solidAt(nx, ny - A[o + 6] * .4, nz)) { if (!solidAt(A[o], ny - A[o + 6] * .4, A[o + 2])) { A[o + 3] *= -.35; A[o + 5] *= -.35; } else { A[o + 4] = -A[o + 4] * .32; A[o + 3] *= .62; A[o + 5] *= .62; A[o + 10] *= .5; if (Math.abs(A[o + 4]) < 1 && Math.abs(A[o + 3]) + Math.abs(A[o + 5]) < 1) { C[i] = 2; A[o + 11] = .5 + Math.random() * .5; } } }
        else { A[o] = nx; A[o + 1] = ny; A[o + 2] = nz; if (ny < SEA - .3) { A[o + 3] *= .9; A[o + 5] *= .9; A[o + 4] = Math.max(A[o + 4], -1.5); if (A[o + 7] > 1.2) A[o + 7] = 1.2; } }
        A[o + 8] += A[o + 10] * dt; A[o + 9] += A[o + 10] * .7 * dt; }
      else { A[o + 11] -= dt; if (A[o + 11] <= 0) { A[o + 11] = .6; if (!solidAt(A[o], A[o + 1] - A[o + 6] * .7, A[o + 2])) C[i] = 1; } if (A[o + 7] > .8) continue; }
      D.position.set(A[o], A[o + 1], A[o + 2]); D.rotation.set(A[o + 8], A[o + 9], 0); D.scale.setScalar(A[o + 6] * Math.min(1, A[o + 7] / .8)); D.updateMatrix(); X.deb.setMatrixAt(i, D.matrix); }
    if (any) X.deb.instanceMatrix.needsUpdate = true; if (X.dcolDirty && X.deb.instanceColor) { X.deb.instanceColor.needsUpdate = true; X.dcolDirty = false; }
  }
  // kinds: 0 smoke, 1 dust, 2 fire, 3 spark, 4 spray (water), 5 dark smoke
  const PK = [[.5, .5, .52, .7, 0, 1.2, 4, 2.6, 1.6, .6], [.78, .72, .62, .5, 0, .9, 3.2, 1.8, .4, 1.2], [1, .55, .15, .9, 1, .5, 2.4, .5, 2.2, 1], [1, .85, .4, 1, 1, .12, .1, .7, -9, .4], [.9, .96, 1, .6, 0, .4, 1.6, 1, -7, .5], [.16, .16, .17, .7, 0, 1.4, 5, 3.4, 2, .5]];
  function puff(k, x, y, z, vx, vy, vz, sc) { const K2 = PK[k], i = X.pI; X.pI = (i + 1) % X.pN; const D = X.pD, o = i * 10, s = sc || 1; X.pP[i * 3] = x; X.pP[i * 3 + 1] = y; X.pP[i * 3 + 2] = z; D[o] = vx; D[o + 1] = vy; D[o + 2] = vz; D[o + 3] = 0; D[o + 4] = K2[7] * (.7 + Math.random() * .6); D[o + 5] = K2[5] * s * .42; D[o + 6] = K2[6] * s * .42; D[o + 7] = K2[3]; D[o + 8] = K2[8]; D[o + 9] = K2[9];
    const sh = .85 + Math.random() * .3; X.pCol[i * 4] = K2[0] * sh; X.pCol[i * 4 + 1] = K2[1] * sh; X.pCol[i * 4 + 2] = K2[2] * sh; X.pS[i * 2 + 1] = K2[4]; }
  function stepParts(dt) { const D = X.pD, P = X.pP, C = X.pCol, S = X.pS;
    for (let i = 0; i < X.pN; i++) { const o = i * 10; if (D[o + 4] <= 0) continue; D[o + 3] += dt; const k = D[o + 3] / D[o + 4]; if (k >= 1) { D[o + 4] = 0; C[i * 4 + 3] = 0; S[i * 2] = 0; continue; }
      const dr = Math.max(0, 1 - D[o + 9] * 2 * dt); D[o] *= dr; D[o + 2] *= dr; D[o + 1] = D[o + 1] * dr + D[o + 8] * dt * (D[o + 8] < 0 ? 1 : .5); P[i * 3] += D[o] * dt; P[i * 3 + 1] += D[o + 1] * dt; P[i * 3 + 2] += D[o + 2] * dt;
      S[i * 2] = D[o + 5] + (D[o + 6] - D[o + 5]) * Math.sqrt(k); C[i * 4 + 3] = D[o + 7] * (k < .12 ? k / .12 : 1 - (k - .12) / .88); }
    X.pts.geometry.attributes.position.needsUpdate = X.pts.geometry.attributes.col.needsUpdate = X.pts.geometry.attributes.sz.needsUpdate = true; }
  const rs = a => (Math.random() - .5) * 2 * a;
  /* ----- pieces that come away: a mesh of the loose blocks that falls, tumbles and bursts into rubble ----- */
  function shatterCells(cells, mats, n, x, y, z, q, vx, vy, vz, w, budget) {
    const v = new THREE.Vector3(), step = Math.max(1, Math.floor(n / budget)), big = n > 600 ? 1.5 : 1;
    for (let k = (Math.random() * step) | 0; k < n; k += step) { const i = cells[k], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0, cx = r - cz * NX; v.set((cx + .5) * BS - x, (cy + .5) * BS - y, (cz + .5) * BS - z); const lx = v.x, ly = v.y, lz = v.z; if (q) v.applyQuaternion(q);
      const wx = w ? w.y * v.z - w.z * v.y : 0, wy = w ? w.z * v.x - w.x * v.z : 0, wz = w ? w.x * v.y - w.y * v.x : 0; debris(q ? q._ox + v.x : x + lx, q ? q._oy + v.y : y + ly, q ? q._oz + v.z : z + lz, vx + wx + rs(2.2), vy + wy + Math.random() * 2.5, vz + wz + rs(2.2), BS * (.7 + Math.random() * .9) * big, mats[k]); }
  }
  function spawnBody(isl, e) {
    const n = isl.cells.length; let sx = 0, sy = 0, sz = 0, lo = 1e9;
    for (let k = 0; k < n; k++) { const i = isl.cells[k], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0; sx += r - cz * NX; sy += cy; sz += cz; if (cy < lo) lo = cy; }
    const cx = (sx / n + .5) * BS, cyy = (sy / n + .5) * BS, czz = (sz / n + .5) * BS, bx = e[0] === 'c' ? (e[1] + e[4]) / 2 : e[1], bz = e[0] === 'c' ? (e[3] + e[6]) / 2 : e[3];
    let dx = cx - bx, dz = czz - bz; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    if (n < 10 || n > 26000 || X.bodies.length >= (LITE ? 7 : 18)) { shatterCells(isl.cells, isl.mats, n, cx, cyy, czz, null, dx * 2, 1.5, dz * 2, null, n < 10 ? n : LITE ? 50 : 130); if (n > 200) for (let k = 0; k < 14; k++) puff(1, cx + rs(3), cyy + rs(3), czz + rs(3), rs(2), 1, rs(2), 2); return; }
    // lowest blocks first, so the bottom of the piece can be crushed away by drawing less of it
    const ord = new Uint32Array(n); for (let k = 0; k < n; k++) ord[k] = k; ord.sort((a, q) => isl.cells[a] - isl.cells[q]);
    const cells = new Int32Array(n), mats = new Uint8Array(n); for (let k = 0; k < n; k++) { cells[k] = isl.cells[ord[k]]; mats[k] = isl.mats[ord[k]]; }
    const set = new Set(cells), P = [], Nn = [], U = [], T = [], Ix = [], pts = [], fs = new Uint32Array(n + 1), F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], OFF = [1, -1, NXZ, -NXZ, NX, -NX], every = Math.max(1, (n / 110) | 0); let rad = 0;
    for (let k = 0; k < n; k++) { const i = cells[k], y = (i / NXZ) | 0, r = i - y * NXZ, z = (r / NX) | 0, x = r - z * NX, m = mats[k], lx = x * BS - cx, ly = y * BS - cyy, lz = z * BS - czz; let open = 0; fs[k] = Ix.length;
      for (let f = 0; f < 6; f++) { if (set.has(i + OFF[f])) continue; open++; const base = P.length / 3, d = f >> 1, dir = F[f][d], u = (d + 1) % 3, v = (d + 2) % 3, c = [x, y, z]; if (dir > 0) c[d]++;
        for (let q = 0; q < 4; q++) { const e2 = [c[0], c[1], c[2]]; if (q === 1 || q === 2) e2[u]++; if (q >= 2) e2[v]++; P.push(e2[0] * BS - cx, e2[1] * BS - cyy, e2[2] * BS - czz); Nn.push(F[f][0], F[f][1], F[f][2]); const ua = e2[u] * .25, va = e2[v] * .25; if (d === 2) U.push(ua, va); else U.push(va, ua); T.push(m & 15, 3); }
        if (dir > 0) Ix.push(base, base + 1, base + 2, base, base + 2, base + 3); else Ix.push(base, base + 2, base + 1, base, base + 3, base + 2); }
      const d2 = lx * lx + ly * ly + lz * lz; if (d2 > rad) rad = d2; if (open >= 2 && (k % every === 0 || (y === lo && k % 3 === 0))) pts.push(lx + .25, ly + .25, lz + .25); }
    fs[n] = Ix.length;
    const geo = blockGeo(P, Nn, U, T, Ix, [], P.length / 3); geo.clearGroups(); const mesh = new THREE.Mesh(geo, X.mats[0]); mesh.castShadow = !LITE; mesh.position.set(cx, cyy, czz); X.scene.add(mesh);
    const tall = (cyy - lo * BS), tip = cl(.5 / (1 + tall * .12), .05, .5);
    X.bodies.push({ mesh, cells, mats, n, fs, ci: 0, lo: lo * BS - cyy, cx, cy: cyy, cz: czz, x: cx, y: cyy, z: czz, q: mesh.quaternion, vx: dx * (.6 + rs(.3)), vy: 0, vz: dz * (.6 + rs(.3)), w: new THREE.Vector3(dz * tip + rs(.05), rs(.06), -dx * tip + rs(.05)), pts, t: 0, rest: 0, rad: Math.sqrt(rad), air: 0, dp: (LITE ? 130 : 420) / n, snd: 0, ed: 0, pid: X.bpid || 0 });
  }
  function stepBodies(dt) {
    if (!X.bodies.length || dt <= 0) return; const v = X.tv || (X.tv = new THREE.Vector3()), dq = X.dq || (X.dq = new THREE.Quaternion()), cam = X.camera.position;
    for (let bi = 0; bi < X.bodies.length; bi++) { const b = X.bodies[bi]; b.t += dt; b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.snd -= dt; b.ed -= dt;
      const wl = b.w.length(); if (wl > 1e-4) { dq.setFromAxisAngle(v.copy(b.w).multiplyScalar(1 / wl), wl * dt); b.q.premultiply(dq); b.q.normalize(); }
      let cn = 0, ax = 0, ay = 0, az = 0, top = -1e9; const pts = b.pts;
      for (let k = 0; k < pts.length; k += 3) { if (pts[k + 1] < -1e8) continue; v.set(pts[k], pts[k + 1], pts[k + 2]).applyQuaternion(b.q); const wx = b.x + v.x, wy = b.y + v.y, wz = b.z + v.z; if (solidAt(wx, wy, wz) || wy < SEA - 1) { cn++; ax += v.x; ay += v.y; az += v.z; if (pts[k + 1] > top) top = pts[k + 1]; } }
      if (cn) { const sp = Math.hypot(b.vx, b.vy, b.vz) + wl * b.rad * .5; ax /= cn; ay /= cn; az /= cn; b.air = 0;
        const k = 5.5 * dt / (1 + b.rad * .22); b.w.x += -az * k; b.w.z += ax * k; b.w.multiplyScalar(1 - 1.2 * dt);
        if (sp > 2.2 && b.t < 12) {
          // coming down hard: the part that has reached the ground is crushed to rubble, the rest keeps coming
          const cut = top + .3, c0 = b.ci; while (b.ci < b.n && (((b.cells[b.ci] / NXZ) | 0) * BS - b.cy) < cut) { if (Math.random() < b.dp) { const i = b.cells[b.ci], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0; v.set((r - cz * NX + .5) * BS - b.cx, (cy + .5) * BS - b.cy, (cz + .5) * BS - b.cz).applyQuaternion(b.q); const out = Math.hypot(v.x, v.z) || 1; debris(b.x + v.x, b.y + v.y + .4, b.z + v.z, b.vx + v.x / out * (2 + Math.random() * 5), 1 + Math.random() * 4, b.vz + v.z / out * (2 + Math.random() * 5), BS * (.8 + Math.random() * 1.3), b.mats[b.ci]); } b.ci++; }
          for (let q = 0; q < pts.length; q += 3) if (pts[q + 1] < cut) pts[q + 1] = -1e9;
          if (b.ci > c0) { b.mesh.geometry.setDrawRange(b.fs[b.ci], b.fs[b.n] - b.fs[b.ci]); const nd = Math.min(LITE ? 2 : 5, 1 + ((b.ci - c0) / 60) | 0); for (let q = 0; q < nd; q++) { const a = Math.random() * TAU, rr2 = b.rad * .35 * Math.random(); puff(q % 2, b.x + ax + Math.cos(a) * rr2, b.y + ay + .5, b.z + az + Math.sin(a) * rr2, Math.cos(a) * (3 + Math.random() * 5), .6 + Math.random() * 2, Math.sin(a) * (3 + Math.random() * 5), 1.8 + Math.min(1.6, b.n / 4000)); }
            const dist = Math.hypot(b.x - cam.x, b.z - cam.z); X.shake = Math.max(X.shake, cl(b.n / 6000, .08, .7) * cl(1 - dist / 140, 0, 1)); if (b.snd <= 0) { b.snd = .22; boomSnd(cl(b.n / 6000, .12, .7) * cl(1 - dist / 220, 0, 1), true); } }
          if (b.ed <= 0 && b.n > 120 && G && isAuth()) { b.ed = .2; hostEdit(['s', q2(b.x + ax), q2(b.y + ay - .4), q2(b.z + az), q2(cl(b.rad * .24, 1.3, 3.2)), 2], b.pid); }
          b.vy = Math.max(b.vy * (1 - 2.5 * dt), -9); b.vx *= 1 - 1.5 * dt; b.vz *= 1 - 1.5 * dt; if (b.ci >= b.n * .92) b.dead = 1; }
        else { b.y += Math.min(.12, .5 * dt + .02); if (b.vy < 0) b.vy *= -.12; b.vx *= .9; b.vz *= .9; b.vx += ax * -.6 * dt; b.vz += az * -.6 * dt; b.rest = sp < .7 ? b.rest + dt : 0; if (b.rest > 1.1 || b.t >= 12) b.dead = 1; } }
      else { b.air += dt; if (b.t > 14 || b.y < -30) b.dead = 1; }
      b.mesh.position.set(b.x, b.y, b.z); }
    for (const b of X.bodies) if (b.dead) { const left = b.n - b.ci; b.q._ox = b.x; b.q._oy = b.y; b.q._oz = b.z; if (left > 0) shatterCells(b.cells.subarray(b.ci), b.mats.subarray(b.ci), left, b.cx, b.cy, b.cz, b.q, b.vx * .6, Math.abs(b.vy) * .25, b.vz * .6, b.w, Math.min(left, LITE ? 60 : 180));
      const dn = Math.min(LITE ? 10 : 30, 4 + (left / 80) | 0); for (let k = 0; k < dn; k++) puff(k % 3 ? 1 : 0, b.x + rs(b.rad * .5), Math.max(SEA, b.y + rs(b.rad * .3)), b.z + rs(b.rad * .5), rs(4), .5 + Math.random() * 2, rs(4), 1.6 + Math.min(2.2, b.n / 2500));
      X.scene.remove(b.mesh); b.mesh.geometry.dispose(); }
    X.bodies = X.bodies.filter(b => !b.dead);
  }
  /* ----- effects the sim asks for ----- */
  function boomSnd(v, low) { if (v < .02 || !K.ac || K.save.mute || K.bot) return; const ac = K.ac, t = ac.currentTime, d = low ? 1.5 : 1.1, n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(low ? 500 : 1500, t); f.frequency.exponentialRampToValueAtTime(90, t + d); a.gain.value = v * .9; s.buffer = b; s.connect(f).connect(a).connect(K.master); s.start();
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(low ? 70 : 95, t); o.frequency.exponentialRampToValueAtTime(28, t + .5); g.gain.setValueAtTime(v * .8, t); g.gain.exponentialRampToValueAtTime(.001, t + .55); o.connect(g).connect(K.master); o.start(t); o.stop(t + .6); }
  function fxBall(x, y, z, r, col, life) { let m = X.balls.find(b => b.t <= 0); if (!m) { if (X.balls.length > 10) return; m = { mesh: new THREE.Mesh(X.gBall, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })), t: 0 }; X.scene.add(m.mesh); X.balls.push(m); } m.mesh.material.color.set(col); m.mesh.position.set(x, y, z); m.r = r; m.t = m.max = life; m.mesh.visible = true; }
  function fxRing(x, y, z, r) { let m = X.rings.find(b => b.t <= 0); if (!m) { if (X.rings.length > 6) return; m = { mesh: new THREE.Mesh(X.gRing, new THREE.MeshBasicMaterial({ color: '#fff3d0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })), t: 0 }; m.mesh.rotation.x = -Math.PI / 2; X.scene.add(m.mesh); X.rings.push(m); } m.mesh.position.set(x, y, z); m.r = r; m.t = m.max = .45; m.mesh.visible = true; }
  FX.boom = (x, y, z, r, own) => { if (!X) return; const c = X.camera.position, dist = Math.hypot(x - c.x, y - c.y, z - c.z), near = cl(1 - dist / (40 + r * 22), 0, 1), q = LITE ? .5 : 1;
    fxBall(x, y, z, r * 1.15, '#ff6a14', .34); fxBall(x, y, z, r * .62, '#ffd27a', .2); if (y < topAt(x, z, y + 1) + r) fxRing(x, topAt(x, z, y + 1) + .15, z, r * 2.6);
    X.flash.position.set(x, y + 1, z); X.flash.intensity = 3 + r; X.flash.distance = 20 + r * 12;
    for (let i = 0; i < 10 * q * r / 3; i++) puff(2, x + rs(r * .5), y + rs(r * .5), z + rs(r * .5), rs(r * 2.5), Math.random() * r * 2, rs(r * 2.5), r / 2.6);
    for (let i = 0; i < 9 * q * r / 3; i++) puff(i % 3 ? 0 : 5, x + rs(r * .6), y + rs(r * .4), z + rs(r * .6), rs(r * 1.4), 1 + Math.random() * r, rs(r * 1.4), r / 2.4);
    for (let i = 0; i < 12 * q; i++) puff(3, x, y, z, rs(r * 7), Math.random() * r * 6, rs(r * 7), 1);
    for (let i = 0; i < 8 * q; i++) { const a = Math.random() * TAU; puff(1, x + Math.cos(a) * r * .6, y - r * .2, z + Math.sin(a) * r * .6, Math.cos(a) * r * 3, .6, Math.sin(a) * r * 3, r / 2.6); }
    X.shake = Math.max(X.shake, near * (.25 + r * .16)); boomSnd(cl(1.1 - dist / (90 + r * 30), 0, 1) * cl(r / 4, .4, 1.2), r > 4.5); };
  FX.edit = (e, out, pid) => { if (!X) return; const t = e[0];
    if (t === 's') { if (!e[5] && pid !== myId) FX.boom(e[1], e[2], e[3], e[4]); const R = out.rem, n = R.length / 2, want = Math.min(n, LITE ? 26 : Math.round(30 + e[4] * 14)), step = Math.max(1, (n / want) | 0);
      for (let k = (Math.random() * step) | 0; k < n; k += step) { const i = R[k * 2], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0, cx = r - cz * NX, px = (cx + .5) * BS, py = (cy + .5) * BS, pz = (cz + .5) * BS; let dx = px - e[1], dy = py - e[2], dz = pz - e[3]; const l = Math.hypot(dx, dy, dz) || 1, sp = (e[5] ? 3 : 5 + Math.random() * e[4] * 3.2) / l; debris(px, py, pz, dx * sp + rs(1.5), dy * sp + 2 + Math.random() * 4, dz * sp + rs(1.5), BS * (.55 + Math.random() * .9), R[k * 2 + 1]); }
      if (e[5] && out.n) { for (let k = 0; k < 5; k++) puff(1, e[1] + rs(1.2), e[2] + rs(1), e[3] + rs(1.2), rs(2), 1, rs(2), 1.3); X.shake = Math.max(X.shake, .12); } }
    else if (t === 'c') { if (pid !== myId && e[7] >= 1.2) FX.beam([e[1], e[2], e[3]], [e[4], e[5], e[6]], e[7] > 2 ? 2 : 1, .5); const R = out.rem, n = R.length / 2, want = Math.min(n, LITE ? 10 : e[7] > 1 ? 60 : 8), step = Math.max(1, (n / Math.max(1, want)) | 0);
      for (let k = 0; k < n; k += step) { const i = R[k * 2], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0, cx = r - cz * NX; debris((cx + .5) * BS, (cy + .5) * BS, (cz + .5) * BS, rs(3), 1 + Math.random() * 4, rs(3), BS * (.4 + Math.random() * .7), R[k * 2 + 1]); if (k % (step * 3) === 0) puff(e[7] > 1 ? 2 : 3, (cx + .5) * BS, (cy + .5) * BS, (cz + .5) * BS, rs(2), 2, rs(2), 1); } }
    else if (out.n) { const i = out.rem[0], cy = (i / NXZ) | 0, r = i - cy * NXZ, cz = (r / NX) | 0, cx = r - cz * NX; for (let k = 0; k < 3; k++) debris((cx + .5) * BS, (cy + .5) * BS, (cz + .5) * BS, rs(2.5), 1 + Math.random() * 3, rs(2.5), BS * (.3 + Math.random() * .4), out.rem[1], 3); puff(1, (cx + .5) * BS, (cy + .5) * BS, (cz + .5) * BS, 0, .5, 0, .8); if (MAT[out.rem[1]].glass) FX.snd('glass'); }
    X.bpid = pid; for (const isl of out.isl) spawnBody(isl, e);
    if (out.fall > 400) FX.snd('rumble'); };
  FX.hit = (h, hot) => { if (!X) return; puff(hot ? 3 : 1, h.px + h.nx * .1, h.py + h.ny * .1, h.pz + h.nz * .1, h.nx * 2 + rs(1), h.ny * 2 + 1, h.nz * 2 + rs(1), hot ? 1 : .5); if (hot || Math.random() < .4) puff(3, h.px, h.py, h.pz, h.nx * 4 + rs(3), h.ny * 4 + 2, h.nz * 4 + rs(3), 1); };
  // kind 0 cutter (thin, red-orange), 1 lance (thick, cyan), 2 orbital (huge, white-gold), 3 a bullet's tracer
  const BEAMC = [['#ff7a3a', .07], ['#6ff0ff', .7], ['#fff0b0', 2.2], ['#ffe9a0', .025]];
  FX.beam = (a, b, kind, life) => { if (!X) return; let m = X.beams.find(q => q.t <= 0); if (!m) { if (X.beams.length > 22) return; const mk = () => new THREE.Mesh(X.gCyl, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })); m = { g: new THREE.Group(), t: 0 }; m.core = mk(); m.glow = mk(); m.g.add(m.core, m.glow); X.scene.add(m.g); X.beams.push(m); }
    const c = BEAMC[kind], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); m.g.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.g.lookAt(b[0], b[1], b[2]); m.len = len; m.w = c[1]; m.core.material.color.set('#ffffff'); m.glow.material.color.set(c[0]); m.glow.material.opacity = .45; m.t = m.max = life; m.g.visible = true; m.kind = kind;
    if (kind === 1 || kind === 2) { X.shake = Math.max(X.shake, kind === 2 ? 1 : .5); X.flash.position.set(b[0], b[1] + 2, b[2]); X.flash.intensity = 4; X.flash.distance = 60; } };
  FX.tracer = (a, b) => FX.beam(a, b, 3, .05);
  FX.mark = (x, y, z, t, r) => { if (!X) return; let m = X.marks.find(q => q.t <= 0); if (!m) { m = { mesh: new THREE.Mesh(X.gRing, new THREE.MeshBasicMaterial({ color: '#ff5a2a', transparent: true, depthTest: false, side: THREE.DoubleSide, fog: false })), t: 0 }; m.mesh.rotation.x = -Math.PI / 2; X.scene.add(m.mesh); X.marks.push(m); } m.mesh.position.set(x, y + .2, z); m.r = r; m.t = m.max = t; m.mesh.visible = true; };
  FX.splash = (x, y, z, s) => { if (!X) return; for (let i = 0; i < 10 * s + 3; i++) puff(4, x + rs(s), y + .1, z + rs(s), rs(3 * s), 4 + Math.random() * 7 * s, rs(3 * s), .8 + s); };
  FX.kick = a => { if (X) { X.shake = Math.max(X.shake, a * .35); X.rec = Math.min(1, (X.rec || 0) + a * .6); } };
  FX.vehBoom = v => { if (!X) return; FX.boom(v.x, v.y + 1, v.z, 4); for (let k = 0; k < (LITE ? 14 : 36); k++) debris(v.x + rs(1.5), v.y + 1 + rs(1), v.z + rs(1.5), rs(9), 3 + Math.random() * 9, rs(9), .25 + Math.random() * .5, k % 2 ? 10 : 9, 6); };
  const SND = { shot: () => { K.noise(.05, .1, 1800); K.sfx(190, .05, 'square', .05, -90); }, bang: () => { K.noise(.16, .22, 700); K.sfx(120, .12, 'sawtooth', .1, -70); }, launch: () => { K.noise(.3, .14, 400); K.sfx(260, .25, 'sawtooth', .05, -180); }, cannon: () => { boomSnd(.7); K.noise(.2, .3, 300); },
    throw: () => K.sfx(300, .12, 'sine', .06, 200), stick: () => K.sfx(700, .05, 'square', .05), click: () => K.sfx(1200, .04, 'square', .06), call: () => K.chime(660, [0, 5, 12]), lance: () => { K.sfx(900, .5, 'sawtooth', .12, -820); K.noise(.5, .2, 1200); }, orbital: () => { K.sfx(1400, 1, 'sawtooth', .14, -1340); boomSnd(1, true); },
    ram: () => K.noise(.18, .16, 250), drop: () => K.sfx(420, .2, 'sine', .06, -250), enter: () => K.sfx(240, .12, 'triangle', .08, 160), ko: () => K.sfx(300, .5, 'sawtooth', .1, -250), spawn: () => K.chime(440, [0, 7, 12]), glass: () => { K.noise(.12, .1, 4000); K.sfx(2400, .06, 'triangle', .03, 900); }, rumble: () => boomSnd(.5, true), buy: () => K.chime(523, [0, 4, 7, 12]), no: () => K.sfx(140, .15, 'square', .06, -40), win: () => K.chime(523, [0, 4, 7, 12, 16]) };
  FX.snd = (n, a) => { if (n === 'chg') { if ((X.chgT = (X.chgT || 0) - 1) <= 0) { X.chgT = 4; K.sfx(200 + a * 900, .07, 'sawtooth', .04); } return; } if (SND[n]) SND[n](); };
  function stepFx(dt) {
    for (const m of X.balls) if (m.t > 0) { m.t -= dt; const k = 1 - m.t / m.max; m.mesh.scale.setScalar(m.r * (.35 + .65 * Math.sqrt(k))); m.mesh.material.opacity = (1 - k) * .9; if (m.t <= 0) m.mesh.visible = false; }
    for (const m of X.rings) if (m.t > 0) { m.t -= dt; const k = 1 - m.t / m.max; m.mesh.scale.setScalar(m.r * (.2 + k)); m.mesh.material.opacity = (1 - k) * .7; if (m.t <= 0) m.mesh.visible = false; }
    for (const m of X.marks) if (m.t > 0) { m.t -= dt; const k = m.t / m.max; m.mesh.scale.setScalar(m.r * (.25 + k * .75)); m.mesh.material.opacity = .5 + .5 * Math.sin(m.t * 20); m.mesh.rotation.z += dt * 2; if (m.t <= 0) m.mesh.visible = false; }
    for (const m of X.beams) if (m.t > 0) { m.t -= dt; const k = cl(m.t / m.max, 0, 1), w = m.w * (m.kind === 3 ? 1 : .4 + .6 * k) * (1 + Math.sin(X.t * 60) * .08); m.core.scale.set(w * .45, w * .45, m.len); m.glow.scale.set(w, w, m.len); m.core.material.opacity = k; m.glow.material.opacity = .5 * k; if (m.t <= 0) m.g.visible = false; }
    X.flash.intensity *= Math.max(0, 1 - 9 * dt); X.shake = Math.max(0, X.shake - dt * 2.2); X.rec = Math.max(0, (X.rec || 0) - dt * 5);
  }
  /* ----- models, all built from simple shapes with painted panel textures ----- */
  function buildModels() {
    const vox = (cols, n) => { const t = canvasTex(n * 4, n * 4, (g) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.fillRect(x * 4, y * 4, 4, 4); } }, [1, 1]); t.magFilter = THREE.NearestFilter; return t; };
    const panel = vox(['#f4f4f1', '#e6e6e2', '#ececE8', '#dadad6', '#f0f0ec'], 8), camo = vox(['#6f7d4b', '#6f7d4b', '#4f5c36', '#8c9360', '#3d4a2c', '#5f6c40'], 8), tread = vox(['#26282c', '#3c4046', '#1c1d20', '#2e3136'], 4); tread.repeat.set(1, 6);
    const L = (c, map, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c, map: map === undefined ? panel : map }, o || {}));
    const Mm = X.M = { camo: L('#ffffff', camo), tread: L('#ffffff', tread), dark: L('#3a3f47'), steel: L('#8b96a3'), navy: L('#7f8fa3'), navyD: L('#5b6878'), olive: L('#7a8a55'), yellow: L('#f0b62e'), white: L('#f3f3ef'), orange: L('#f07a2a'), red: L('#d8452e'), black: L('#1d1f23', null),
      glass: new THREE.MeshPhongMaterial({ color: '#7fd0f0', transparent: true, opacity: .55, shininess: 120, specular: '#ffffff' }), glow: new THREE.MeshBasicMaterial({ color: '#ff7a1a', fog: false }), cyan: new THREE.MeshBasicMaterial({ color: '#7ff4ff' }), redG: new THREE.MeshBasicMaterial({ color: '#ff3b2a' }), skin: L('#f1c9a0', null) };
    const B1 = new THREE.BoxGeometry(1, 1, 1), SB = new THREE.BoxGeometry(1.7, 1.7, 1.7), geoC = {};
    const bx = (p, w, h, d, m, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(B1, m); o.scale.set(w, h, d); o.position.set(x, y, z); if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = !LITE; p.add(o); return o; };
    // a cylinder (or cone) lying along Z
    const cy = (p, r1, r2, len, m, x, y, z, seg, up) => { const sg = seg === 10 && r1 === .42 ? 8 : 4, k = r1 + '_' + r2 + '_' + sg, g = geoC[k] || (geoC[k] = new THREE.CylinderGeometry(r1 * (sg === 4 ? 1.25 : 1), r2 * (sg === 4 ? 1.25 : 1), 1, sg).rotateY(Math.PI / sg)), o = new THREE.Mesh(g, m); o.scale.y = len; if (!up) o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = !LITE; p.add(o); return o; };
    const G3 = () => new THREE.Group();
    X.mk = {
      tank: () => { const g = G3(); bx(g, 3.1, .9, 5.6, Mm.camo, 0, 1.05, 0); bx(g, 2.9, .5, 3.6, Mm.camo, 0, 1.7, .5); bx(g, 3.1, .5, 1.4, Mm.camo, 0, 1.3, -2.5, .5); for (const s of [-1, 1]) { bx(g, .75, 1, 6, Mm.tread, s * 1.65, .5, 0); bx(g, .8, .1, 6.2, Mm.camo, s * 1.65, 1.08, 0); for (let i = -2; i <= 2; i++) { const w = cy(g, .42, .42, .2, Mm.dark, s * 2.04, .48, i * 1.25, 10); w.rotation.set(0, 0, Math.PI / 2); } }
        const t = G3(); t.position.set(0, 1.95, .2); g.add(t); bx(t, 2.3, .75, 2.7, Mm.camo, 0, .35, 0); bx(t, 1.7, .6, .9, Mm.camo, 0, .32, -1.6, .25); bx(t, .7, .25, .7, Mm.dark, .5, .85, .4); const b = G3(); b.position.set(0, .32, -1.5); t.add(b); cy(b, .15, .17, 3.4, Mm.dark, 0, 0, -1.7); cy(b, .24, .24, .5, Mm.dark, 0, 0, -3.3); cy(b, .05, .05, 1.2, Mm.black, .45, .1, -.6); bx(t, .05, 1.2, .05, Mm.dark, -.9, 1.3, .9); return { g, t, b }; },
      heli: () => { const g = G3(), b = new THREE.Mesh(SB, Mm.olive); b.scale.set(1.15, 1.2, 2.7); b.position.set(0, 1.5, 0); b.castShadow = !LITE; g.add(b); const c = new THREE.Mesh(SB, Mm.glass); c.scale.set(1, 1, 1.5); c.position.set(0, 1.62, -1.45); g.add(c);
        cy(g, .42, .16, 4.6, Mm.olive, 0, 1.75, 4, 10); bx(g, .12, 1.5, .9, Mm.yellow, 0, 2.4, 6); bx(g, 1.8, .08, .6, Mm.olive, 0, 1.8, 5.9); bx(g, 1, .5, 1.6, Mm.dark, 0, 2.55, 0); cy(g, .1, .1, .5, Mm.dark, 0, 3, 0, 8, true);
        for (const s of [-1, 1]) { cy(g, .07, .07, 3.6, Mm.dark, s * 1.05, .1, -.2, 6); bx(g, .07, .9, .07, Mm.dark, s * .95, .55, -1, 0, 0, s * .2); bx(g, .07, .9, .07, Mm.dark, s * .95, .55, .8, 0, 0, s * .2); bx(g, 1.1, .1, .7, Mm.olive, s * 1.5, 1.2, .1); cy(g, .22, .22, 1.5, Mm.dark, s * 1.6, .95, 0, 10); }
        cy(g, .09, .09, 1.2, Mm.black, 0, .75, -2.3, 8); const r = G3(); r.position.set(0, 3.15, 0); g.add(r); bx(r, 10, .06, .34, Mm.dark, 0, 0, 0); bx(r, .34, .06, 10, Mm.dark, 0, 0, 0); const tr = G3(); tr.position.set(.16, 2.5, 6); g.add(tr); bx(tr, .05, 1.7, .16, Mm.dark, 0, 0, 0); bx(tr, .05, .16, 1.7, Mm.dark, 0, 0, 0); return { g, r, tr }; },
      jet: () => { const g = G3(); cy(g, .72, .6, 7, Mm.navy, 0, 1.1, .5, 12); cy(g, .05, .72, 2.8, Mm.navy, 0, 1.1, -4.4, 12); const c = new THREE.Mesh(SB, Mm.glass); c.scale.set(.5, .5, 1.5); c.position.set(0, 1.62, -1.9); g.add(c);
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(4.6, 3.4); sh.lineTo(4.6, 4.4); sh.lineTo(0, 4.6); const wg = new THREE.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: false }); wg.rotateX(Math.PI / 2);
        for (const s of [-1, 1]) { const w = new THREE.Mesh(wg, Mm.navy); w.scale.x = s; w.position.set(s * .5, 1.1, -1.2); w.castShadow = !LITE; g.add(w); bx(g, .12, 1.7, 1.6, Mm.navyD, s * .75, 2, 3.2, -.35, 0, -s * .35); bx(g, 2, .1, 1.3, Mm.navy, s * 1.5, 1.1, 3.9); bx(g, .7, .7, 2.6, Mm.navyD, s * .85, .85, -.4); cy(g, .1, .1, 2, Mm.white, s * 2.6, .9, 1.4, 8); cy(g, .02, .1, .5, Mm.red, s * 2.6, .9, .15, 8); cy(g, .1, .1, 2, Mm.white, s * 3.6, .9, 2.2, 8); }
        cy(g, .5, .62, .7, Mm.dark, 0, 1.1, 4.3, 12); const f = cy(g, .42, .05, 2.2, Mm.glow, 0, 1.1, 5.6, 10); bx(g, .08, .8, .08, Mm.dark, 0, .4, -2.6); bx(g, .08, .7, .08, Mm.dark, .9, .4, 1.4); bx(g, .08, .7, .08, Mm.dark, -.9, .4, 1.4); return { g, f }; },
      boat: () => { const g = G3(); bx(g, 2.8, 1.1, 6, Mm.white, 0, .25, .6); const bow = cy(g, .02, 1.98, 3, Mm.white, 0, .25, -3.9, 4); bow.rotation.set(Math.PI / 2, Math.PI / 4, 0); bow.scale.z = .56; bx(g, 2.86, .25, 6.05, Mm.orange, 0, .5, .6); bx(g, 2.6, .12, 5.8, Mm.dark, 0, .84, .6);
        bx(g, 1.9, 1.1, 2.2, Mm.white, 0, 1.4, 1.5); bx(g, 1.94, .5, 1.6, Mm.glass, 0, 1.6, 1.1); bx(g, 2.1, .12, 2.5, Mm.orange, 0, 2, 1.5); bx(g, .08, 1.3, .08, Mm.dark, 0, 2.6, 2.1); bx(g, .9, .1, .2, Mm.dark, 0, 3.1, 2.1);
        for (const s of [-1, 1]) cy(g, .2, .2, 2.4, Mm.steel, s * 1.15, 1.05, -.6, 10); const t = G3(); t.position.set(0, 1.05, -1.2); g.add(t); cy(t, .5, .6, .5, Mm.steel, 0, .2, 0, 10, true); const b = G3(); b.position.set(0, .5, 0); t.add(b); bx(b, .5, .4, .8, Mm.dark, 0, 0, 0); cy(b, .07, .07, 1.6, Mm.black, .12, 0, -1); cy(b, .07, .07, 1.6, Mm.black, -.12, 0, -1); return { g, t, b }; },
      guy: col => { const g = G3(), m = L(col, null); bx(g, .5, .62, .3, m, 0, 1.12, 0); bx(g, .34, .34, .34, Mm.skin, 0, 1.62, 0); bx(g, .38, .16, .38, m, 0, 1.82, 0); bx(g, .2, .78, .24, Mm.dark, -.14, .4, 0); bx(g, .2, .78, .24, Mm.dark, .14, .4, 0); bx(g, .16, .6, .2, m, -.34, 1.12, 0); bx(g, .16, .6, .2, m, .34, 1.12, 0); bx(g, .4, .5, .2, Mm.steel, 0, 1.16, .26); bx(g, .1, .1, .7, Mm.black, .3, 1.2, -.4); return { g }; },
    };
    const PG = X.pgeo = { rocket: () => { const g = G3(); cy(g, .1, .1, .8, Mm.white, 0, 0, 0, 8); cy(g, .01, .1, .3, Mm.red, 0, 0, -.55, 8); return g; }, bomb: () => { const g = G3(); const b = new THREE.Mesh(SB, Mm.dark); b.scale.set(.3, .3, .8); g.add(b); bx(g, .7, .04, .3, Mm.yellow, 0, 0, .7); bx(g, .04, .7, .3, Mm.yellow, 0, 0, .7); return g; },
      ball: () => { const g = G3(), b = new THREE.Mesh(SB, Mm.olive); b.scale.setScalar(.14); g.add(b); return g; }, sticky: () => { const g = G3(), b = new THREE.Mesh(SB, Mm.dark); b.scale.setScalar(.17); g.add(b); const l = new THREE.Mesh(SB, Mm.redG); l.scale.setScalar(.08); l.position.y = .15; g.add(l); return g; },
      charge: () => { const g = G3(); bx(g, .55, .4, .55, Mm.yellow, 0, 0, 0); bx(g, .6, .1, .6, Mm.dark, 0, 0, 0); const l = new THREE.Mesh(SB, Mm.redG); l.scale.setScalar(.1); l.position.y = .26; g.add(l); return g; }, shell: () => { const g = G3(); cy(g, .02, .12, 1.4, Mm.glow, 0, 0, 0, 6); return g; }, torp: () => { const g = G3(); cy(g, .16, .16, 1.6, Mm.dark, 0, 0, 0, 8); return g; } };
    X.pk = { rocket: 'rocket', hrocket: 'rocket', nade: 'ball', hand: 'ball', sticky: 'sticky', charge: 'charge', shell: 'shell', mshell: 'bomb', bomb: 'bomb', torp: 'torp' };
    // the weapon in your hands: three shapes (gun, tube, beam weapon), tinted by weapon
    const gun = X.gun = G3(); gun.scale.setScalar(.6); gun.position.set(.27, -.25, -.5); X.camera.add(gun); X.gunS = [];
    { const a = G3(); bx(a, .09, .13, .55, Mm.dark, 0, 0, 0); cy(a, .028, .028, .45, Mm.black, 0, .02, -.48, 8); bx(a, .07, .2, .1, Mm.dark, 0, -.15, .12, .3); bx(a, .06, .18, .08, Mm.steel, 0, -.14, -.08); bx(a, .08, .1, .28, Mm.steel, 0, -.01, .38); bx(a, .02, .035, .08, Mm.orange, 0, .085, -.1); X.gunS.push(a);
      const b = G3(); cy(b, .09, .09, .9, Mm.olive, 0, .02, -.1, 10); cy(b, .11, .11, .12, Mm.dark, 0, .02, -.55, 10); cy(b, .11, .09, .16, Mm.dark, 0, .02, .4, 10); bx(b, .06, .2, .08, Mm.dark, 0, -.14, 0, .3); bx(b, .03, .06, .1, Mm.yellow, .09, .09, -.1); X.gunS.push(b);
      const c = G3(); bx(c, .12, .14, .6, Mm.white, 0, 0, 0); bx(c, .13, .04, .5, Mm.cyan, 0, .08, -.02); cy(c, .035, .035, .5, Mm.steel, 0, 0, -.5, 8); for (let i = 0; i < 3; i++) cy(c, .07, .07, .04, Mm.cyan, 0, 0, -.36 - i * .1, 10); bx(c, .07, .2, .1, Mm.dark, 0, -.15, .15, .3); X.gunTip = cy(c, .05, .05, .05, Mm.cyan, 0, 0, -.76, 8); X.gunS.push(c); }
    for (const s of X.gunS) gun.add(s);
  }
  function syncModels(dt) {
    const seen = new Set();
    for (const v of G.vehs) { let m = X.vm.get(v.id); if (!m) { m = X.mk[v.k](); m.g.rotation.order = 'YXZ'; X.scene.add(m.g); X.vm.set(v.id, m); }
      m.g.visible = !v.dead; if (v.dead) continue; m.g.position.set(v.x, v.y, v.z); m.g.rotation.set(v.pitch, v.yaw, v.roll);
      if (m.t) { m.t.rotation.y = v.tur - v.yaw; m.b.rotation.x = v.tp - (v.k === 'tank' ? v.pitch * Math.cos(v.tur - v.yaw) : 0); if (v.k === 'tank') m.b.position.z = -1.5 + Math.max(0, v.rec || 0) * .5; }
      if (m.r) { m.r.rotation.y = v.rot; m.tr.rotation.x = v.rot * 1.3; }
      if (m.f) { const k = v.air ? cl((v.sp - 28) / 40, .3, 1.2) : v.sp / 40; m.f.scale.set(1, 2.2 * k * (.9 + Math.random() * .2), 1); m.f.visible = k > .05; }
      if (v.hp < VEH[v.k].hp * .45 && Math.random() < dt * 14) puff(v.hp < VEH[v.k].hp * .2 ? 2 : 5, v.x + rs(.6), v.y + 1.6, v.z + rs(.6), rs(.5), 2, rs(.5), 1);
      if (v.k === 'boat' && Math.abs(v.sp) > 3 && Math.random() < dt * 30) { const d = fwd(v.yaw); puff(4, v.x - d[0] * 3 + rs(.8), SEA + .1, v.z - d[2] * 3 + rs(.8), rs(1.5), 1.5 + Math.random() * 2, rs(1.5), 1); }
      if (v.k === 'heli' && v.air && v.y - Math.max(topAt(v.x, v.z, v.y), SEA) < 6 && Math.random() < dt * 10) { const a = Math.random() * TAU; puff(v.y < SEA + 6 && topAt(v.x, v.z, v.y) < SEA ? 4 : 1, v.x + Math.cos(a) * 3, Math.max(topAt(v.x, v.z, v.y), SEA) + .2, v.z + Math.sin(a) * 3, Math.cos(a) * 5, .5, Math.sin(a) * 5, 1.2); } }
    for (const p of G.projs) { if (!p.m) { p.m = X.pgeo[X.pk[p.k]](); X.scene.add(p.m); X.pm.push(p); } p.m.position.set(p.x, p.y, p.z); if (!p.stuck) { const sp = Math.hypot(p.vx, p.vy, p.vz); if (sp > .5) p.m.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz), p.m.rotateY(Math.PI); }
      if ((p.k === 'rocket' || p.k === 'hrocket') && Math.random() < dt * 60) puff(Math.random() < .5 ? 2 : 0, p.x, p.y, p.z, rs(.4), rs(.4), rs(.4), .45); else if (p.k === 'torp' && Math.random() < dt * 30) puff(4, p.x, SEA + .05, p.z, rs(.5), 1.2, rs(.5), .5); else if ((p.k === 'sticky' || p.k === 'charge') && p.m.children.length > 1) p.m.children[p.m.children.length - 1].visible = (X.t * (p.fuse && p.fuse < 1.5 ? 10 : 3)) % 1 < .5; }
    if (X.pm.some(p => p.gone || !G.projs.includes(p))) X.pm = X.pm.filter(p => { if (p.gone || !G.projs.includes(p)) { X.scene.remove(p.m); p.m = null; return false; } return true; });
    for (const id in OTH) { const o = OTH[id]; let m = X.rm.get(id); if (!m) { m = X.mk.guy(o.col || '#3ec5ff'); X.scene.add(m.g); X.rm.set(id, m); } seen.add(id); const k = Math.min(1, 12 * dt); o.sx = lp(o.sx === undefined ? o.x : o.sx, o.x, k); o.sy = lp(o.sy === undefined ? o.y : o.sy, o.y, k); o.sz = lp(o.sz === undefined ? o.z : o.sz, o.z, k); m.g.visible = !o.v; m.g.position.set(o.sx, o.sy, o.sz); m.g.rotation.y = o.yw; }
    for (const [id, m] of X.rm) if (!seen.has(id)) { X.scene.remove(m.g); X.rm.delete(id); }
  }
  function clearModels() { for (const m of X.vm.values()) X.scene.remove(m.g); X.vm.clear(); for (const p of X.pm) if (p.m) X.scene.remove(p.m); X.pm = []; for (const m of X.rm.values()) X.scene.remove(m.g); X.rm.clear(); }
  function renderFrame(dt, noDraw) {
    X.t += dt; const cam = X.camera, playing = scr === 'play' && G;
    meshWork(X.loadN ? 16 : LITE ? 4 : 7); if (X.loadN && dirty.size === 0) X.loadN = 0;
    if (G) syncModels(dt);
    stepBodies(dt); stepDebris(dt); stepParts(dt); stepFx(dt);
    if (playing) { const v = ME.veh, sh = X.shake; X.scene.fog.near = X.fogN; X.scene.fog.far = X.fogF;
      if (v) { const c = VEH[v.k], d = fwd(ME.yaw, ME.pitch); let px = v.x - d[0] * c.cam, py = v.y + c.ch - d[1] * c.cam, pz = v.z - d[2] * c.cam; py = Math.max(py, topAt(px, pz, py + 2) + .6, SEA + .5); cam.position.set(px + rs(sh) * .2, py + rs(sh) * .2, pz + rs(sh) * .2); cam.rotation.set(ME.pitch + rs(sh) * .01, ME.yaw + rs(sh) * .01, v.k === 'jet' ? v.roll * .25 : 0); cam.fov = lp(cam.fov, v.k === 'jet' ? 66 + (v.sp - 46) * .35 : 62, .1); }
      else { cam.position.set(ME.x + rs(sh) * .06, ME.y + (ME.dead ? .5 : 1.6) + rs(sh) * .06, ME.z + rs(sh) * .06); cam.rotation.set(ME.pitch + rs(sh) * .012 + (X.rec || 0) * .03, ME.yaw + rs(sh) * .012, ME.dead ? .5 : 0); cam.fov = lp(cam.fov, IN.sprint && IN.f > 0 ? 67 : 62, .15); }
      cam.updateProjectionMatrix(); const w = WPN[curW()]; X.gun.visible = !v && !ME.dead; for (let i = 0; i < 3; i++) X.gunS[i].visible = i === w.shape; X.gun.position.set(.3, -.27 - (ME.gnd ? Math.abs(Math.sin(X.t * 9)) * .012 * Math.min(1, Math.hypot(ME.vx, ME.vz) / 5) : 0), -.56 + (X.rec || 0) * .1); X.gun.rotation.x = (X.rec || 0) * .12; X.gunTip.scale.setScalar(1 + ME.chg * 3 + ME.heat * 1.5);
      if (ME.jet && Math.random() < dt * 40) puff(2, ME.x, ME.y + .6, ME.z, rs(.6), -4, rs(.6), .5); }
    else { const a = X.t * .06 + 1; cam.position.set(128 + Math.cos(a) * 105, 46 + Math.sin(X.t * .1) * 6, 150 + Math.sin(a) * 105); cam.lookAt(128, 14, 150); cam.fov = 60; X.scene.fog.near = 140; X.scene.fog.far = 520; cam.updateProjectionMatrix(); X.gun.visible = false; }
    X.sky.position.copy(cam.position); X.seaTex.offset.set(X.t * .004, X.t * .0025); X.sea.position.x = Math.round(cam.position.x / 100) * 100; X.sea.position.z = Math.round(cam.position.z / 100) * 100; for (const c of X.clouds.children) { c.position.x += dt * 3; if (c.position.x > 800) c.position.x = -800; }
    if (LM && LM.res) { const flood = G && G.flood ? G.flood : 0, y = lp(LM.res[3], SEA - .05, sm(flood)); X.res.position.set(LM.res[0], y, LM.res[1]); X.res.scale.setScalar(LM.res[2] * (1 - .25 * sm(flood))); X.res.material.map.offset.set(X.t * .006, 0);
      if (G && flood > 0 && flood < 1 && Math.random() < dt * 60) puff(4, 125 + rs(4), SEA + Math.random() * 4, 44 - Math.random() * 16, rs(3), 2, -8 - Math.random() * 8, 2.4); }
    if (!LITE) { const t = playing ? ME : { x: 128, y: 10, z: 150 }; X.sun.target.position.set(t.x, t.y, t.z); X.sun.position.set(t.x + 60, t.y + 110, t.z + 40); }
    // chunks lost in the haze are not drawn at all
    if ((X.fr = (X.fr || 0) + 1) % 6 === 0) { const far = X.scene.fog.far + 6, p = cam.position; for (const m of X.chunks.values()) { const b = m.geometry.boundingSphere; m.visible = Math.hypot(b.center.x - p.x, b.center.y - p.y, b.center.z - p.z) - b.radius < far; } }
    if (!noDraw) X.renderer.render(X.scene, cam);
    // a slow device drops to the smooth look by itself
    if (dt > 0 && !X.loadN) { X.fpsA = lp(X.fpsA, 1 / dt, .03); if (playing && X.fpsA < 28 && !LITE && SV.lite !== 0) { X.slow += dt; if (X.slow > 5) { LITE = true; setQuality(); for (const m of X.chunks.values()) m.castShadow = m.receiveShadow = false; X.slow = 0; toast('Switched to Smooth mode'); } } else X.slow = Math.max(0, X.slow - dt); }
  }
