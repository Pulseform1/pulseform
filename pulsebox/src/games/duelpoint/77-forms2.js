  /* ---------- 77 forms2: the new style for Mythic and Paragon lines (tools/duelpoint-skin-process.md) ----------
     More tools for a line's gun(K), on top of 77-forms:
       K.wrap(zone)    a cover traced from the side outline of a part of the weapon (the grip, the magazine), so every
                       weapon's own shape gets its own cover, a hair bigger than what it hides
       K.inlay(c, o)   a recessed panel inside a cover, on both faces, and a lit outline round it
       K.choreo(col)   the choreography glow: on your own gun it lights piece by piece, back to front, as you draw it,
                       drains while the magazine is out, and sends a wave of light up the barrel when it seats
       K.wake(o, fn)   a piece that moves with the gun's state: fn(o, t, st), st = { draw 0..1, reload 0..1 or -1, seat }
     Everything is measured from the weapon, so one design fits a pistol and a sniper alike. */

  // the side outline (z, y) of some meshes, in holder's frame: drawn into a grid of cells a little under a millimetre,
  // small gaps closed, the outer edge traced and simplified. Returns { pts, x0, x1 } or null
  function sideOutline(meshes, holder, res = .0007, open = 0) {
    holder.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(holder.matrixWorld).invert(), M4 = new THREE.Matrix4(), v = new THREE.Vector3(), T = [];
    let x0 = 9, x1 = -9, z0 = 9, z1 = -9, y0 = 9, y1 = -9;
    for (const o of meshes) {
      o.updateMatrixWorld(true); M4.multiplyMatrices(inv, o.matrixWorld); const g = o.geometry, pa = g.attributes.position, ix = g.index, n = ix ? ix.count : pa.count, P = new Float32Array(pa.count * 2);
      for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(M4); P[i * 2] = v.z; P[i * 2 + 1] = v.y; x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      for (let t = 0; t < n; t += 3) T.push(P, ix ? ix.getX(t) : t, ix ? ix.getX(t + 1) : t + 1, ix ? ix.getX(t + 2) : t + 2);
    }
    if (!T.length) return null;
    const pad = 3, W = Math.ceil((z1 - z0) / res) + pad * 2, H = Math.ceil((y1 - y0) / res) + pad * 2; if (W * H > 4e6) return null;
    let grid = new Uint8Array(W * H); const gz = z => (z - z0) / res + pad, gy = y => (y - y0) / res + pad;
    for (let i = 0; i < T.length; i += 4) {
      const P = T[i], a = T[i + 1] * 2, b = T[i + 2] * 2, c = T[i + 3] * 2, ax = gz(P[a]), ay = gy(P[a + 1]), bx = gz(P[b]), by = gy(P[b + 1]), cx = gz(P[c]), cy = gy(P[c + 1]);
      const ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(ar) < 1e-6) continue; const s = ar > 0 ? 1 : -1;
      const la = Math.hypot(cx - bx, cy - by) || 1, lb = Math.hypot(ax - cx, ay - cy) || 1, lc = Math.hypot(bx - ax, by - ay) || 1;
      const mnx = Math.max(0, Math.floor(Math.min(ax, bx, cx))), mxx = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))), mny = Math.max(0, Math.floor(Math.min(ay, by, cy))), mxy = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let y = mny; y <= mxy; y++) for (let x = mnx; x <= mxx; x++) { const px = x + .5, py = y + .5;
        if (s * ((bx - px) * (cy - py) - (by - py) * (cx - px)) / la >= -.55 && s * ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / lb >= -.55 && s * ((ax - px) * (by - py) - (ay - py) * (bx - px)) / lc >= -.55) grid[y * W + x] = 1; }
    }
    // close gaps of a cell or two (dilate twice, erode twice)
    const step = (src, on) => { const out = new Uint8Array(W * H); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { let any = 0, all = 1; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = src[(y + dy) * W + x + dx]; any |= q; all &= q; } out[y * W + x] = on ? any : all; } return out; };
    grid = step(step(step(step(grid, 1), 1), 0), 0);
    // and small bumps taken off (a magazine's rubber ribs): its cover runs clean past them
    for (let i = 0; i < open; i++) grid = step(grid, 0); for (let i = 0; i < open; i++) grid = step(grid, 1);
    const path = gridTrace(grid, W, H); if (!path) return null;
    if (path.length < 6) return null;
    const toM = ([x, y]) => [z0 + (x - pad + .5) * res, y0 + (y - pad + .5) * res];
    // holes (a trigger guard, a thumbhole): empty cells the outside cannot reach, each traced the same way
    const out = new Uint8Array(W * H), st = []; for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x); for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
    while (st.length) { const i = st.pop(); if (out[i] || grid[i]) continue; out[i] = 1; const x = i % W, y = (i / W) | 0; if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (y > 0) st.push(i - W); if (y < H - 1) st.push(i + W); }
    const seen = new Uint8Array(W * H), holes = [];
    for (let i = 0; i < W * H; i++) { if (grid[i] || out[i] || seen[i]) continue; const comp = [], q = [i]; seen[i] = 1;
      while (q.length) { const j = q.pop(); comp.push(j); const x = j % W, y = (j / W) | 0; for (const n of [x > 0 ? j - 1 : -1, x < W - 1 ? j + 1 : -1, y > 0 ? j - W : -1, y < H - 1 ? j + W : -1]) if (n >= 0 && !grid[n] && !out[n] && !seen[n]) { seen[n] = 1; q.push(n); } }
      if (comp.length < 60) continue; const hg = new Uint8Array(W * H); for (const j of comp) hg[j] = 1; const hp = gridTrace(hg, W, H); if (hp && hp.length >= 6) holes.push(polyCCW(gridSimp(hp).map(toM))); }
    return { pts: polyCCW(gridSimp(path).map(toM)), holes, x0, x1, z0, z1, y0, y1 };
  }
  // the outer edge of the filled cells of a grid (Moore tracing, from the lowest, leftmost filled cell)
  function gridTrace(grid, W, H) {
    let s0 = -1; for (let i = 0; i < W * H && s0 < 0; i++) if (grid[i]) s0 = i; if (s0 < 0) return null;
    const D = [[1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1]], on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && grid[y * W + x];
    let px = s0 % W, py = Math.floor(s0 / W), c = 4; const sx = px, sy = py, path = [[px, py]];
    for (let it = 0; it < 200000; it++) {
      let i = 0, d = 0; for (; i < 8; i++) { d = (c + 1 + i) % 8; if (on(px + D[d][0], py + D[d][1])) break; } if (i === 8) break;
      const qx = px + D[d][0], qy = py + D[d][1], bx = px + D[(d + 7) % 8][0] - qx, by = py + D[(d + 7) % 8][1] - qy;
      c = D.findIndex(e => e[0] === bx && e[1] === by); px = qx; py = qy;
      if (px === sx && py === sy) break; path.push([px, py]);
    }
    return path;
  }
  // simplified (Ramer-Douglas-Peucker), a closed loop in two halves
  const rdp = (P, eps) => { if (P.length < 3) return P; const [a, b] = [P[0], P[P.length - 1]]; let dm = 0, im = 0; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
    for (let i = 1; i < P.length - 1; i++) { const d = Math.abs((b[0] - a[0]) * (a[1] - P[i][1]) - (a[0] - P[i][0]) * (b[1] - a[1])) / L; if (d > dm) { dm = d; im = i; } }
    return dm > eps ? rdp(P.slice(0, im + 1), eps).slice(0, -1).concat(rdp(P.slice(im), eps)) : [a, b]; };
  const gridSimp = (path, eps = 1.1) => { const half = Math.floor(path.length / 2); return rdp(path.slice(0, half + 1), eps).slice(0, -1).concat(rdp(path.slice(half).concat([path[0]]), eps).slice(0, -1)); };
  // cut in flat facets: the loop simplified to within eps, then grown by as much, so the facets still cover what they cut across
  function polyFacet(P, eps) { let far = 0, fi = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[0][0], P[i][1] - P[0][1]); if (d > far) { far = d; fi = i; } }
    const Q = rdp(P.slice(0, fi + 1), eps).slice(0, -1).concat(rdp(P.slice(fi).concat([P[0]]), eps).slice(0, -1)); return Q.length >= 3 ? polyGrow(Q, eps * .85) : P; }
  // the lowest and highest y of a loop at z (where a vertical line crosses it), or null
  // is a point (z, y) inside a loop
  const polyIn = (P, [z, y]) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && z < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  // the leftmost and rightmost z of a loop at height y
  function polyZRange(P, y) { const Q = polyYRange(P.map(([z, w]) => [w, z]), y); return Q; }
  function polyYRange(P, z) { let lo = Infinity, hi = -Infinity; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[0] - z) * (b[0] - z) > 0 || a[0] === b[0]) continue; const y = lp(a[1], b[1], (z - a[0]) / (b[0] - a[0])); lo = Math.min(lo, y); hi = Math.max(hi, y); } return lo < hi ? [lo, hi] : null; }
  // does a loop cross itself
  function polySelfX(P) { const n = P.length, X2 = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (X2(P[i], P[(i + 1) % n], P[j], P[(j + 1) % n])) return true; } return false; }
  // the convex hull of a loop (Andrew's monotone chain), counter-clockwise
  function polyHull(P) { const Q = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const p of Q) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (const p of Q.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1)); }
  const polyArea = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
  const polyCCW = P => polyArea(P) < 0 ? P.slice().reverse() : P;
  // grown outward by d (shrunk when d < 0), each corner pushed along the bisector of its two edges
  function polyGrow(P, d) {
    P = polyCCW(P); const n = P.length, out = [];
    for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n];
      let e1x = b[0] - a[0], e1y = b[1] - a[1], e2x = c[0] - b[0], e2y = c[1] - b[1]; const l1 = Math.hypot(e1x, e1y) || 1, l2 = Math.hypot(e2x, e2y) || 1;
      const n1 = [e1y / l1, -e1x / l1], n2 = [e2y / l2, -e2x / l2]; let bx = n1[0] + n2[0], by = n1[1] + n2[1]; const bl = Math.hypot(bx, by) || 1; bx /= bl; by /= bl;
      const k = d / Math.max(.4, bx * n1[0] + by * n1[1]); out.push([b[0] + bx * k, b[1] + by * k]); }
    return out;
  }

  /* ---- the choreography glow ---- */
  function choreoMat(col, o = {}) {
    const m = new THREE.MeshBasicMaterial({ color: flc(col), toneMapped: false, transparent: !!o.add, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !o.add });
    m.userData = { choreoBase: 1, cu: new THREE.Vector4(1, 1, -9, .06), cz: new THREE.Vector2(.3, -.8), inv: new THREE.Matrix4() };
    m.onBeforeCompile = choreoHook; m.customProgramCacheKey = () => 'choreo' + (o.add ? 'a' : 's');
    return m;
  }
  function choreoHook(sh) {
    const u = this.userData; sh.uniforms.uCh = { value: u.cu }; sh.uniforms.uChZ = { value: u.cz }; sh.uniforms.uChInv = { value: u.inv };
    sh.vertexShader = 'uniform mat4 uChInv;\nvarying float vChZ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vChZ = (uChInv * modelMatrix * vec4(transformed, 1.0)).z;');
    sh.fragmentShader = 'uniform vec4 uCh;\nuniform vec2 uChZ;\nvarying float vChZ;\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );',
      `vec4 diffuseColor = vec4( diffuse, opacity );
       float chF = mix(uChZ.x, uChZ.y, uCh.x), chLit = smoothstep(chF - .025, chF, vChZ), chEdge = exp(-pow((vChZ - chF) / .014, 2.0)) * step(uCh.x, .999);
       float chP = exp(-pow((vChZ - uCh.z) / uCh.w, 2.0));
       diffuseColor.rgb *= chLit * uCh.y + chEdge * 1.8 + chP * 1.7;`);
  }
  // your own gun gets its own copies, so lighting it up never lights anyone else's
  function choreoOwn(G) {
    const own = new Map();
    G.traverse(o => { if (!o.isMesh || !o.material || !o.material.userData || !o.material.userData.choreoBase) return; let c = own.get(o.material);
      if (!c) { c = o.material.clone(); c.onBeforeCompile = choreoHook; c.customProgramCacheKey = o.material.customProgramCacheKey; c.userData = { choreoBase: 1, cu: new THREE.Vector4(1, 1, -9, .06), cz: new THREE.Vector2(.3, -.8), inv: new THREE.Matrix4() }; own.set(o.material, c); }
      o.material = c; });
    if (!own.size) return;
    const len = G.userData.len || .5; G.userData.choreo = [...own.values()]; for (const c of G.userData.choreo) c.userData.cz.set(Math.min(.42, .12 + len * .32), -len - .01);
  }
  function choreoTick(G, st, dt) {
    const d = st.draw, r = st.reload; let wake = 1, lev = 1, pz = -9;
    if (d < 1) { wake = sm(cl((d - .05) / .8, 0, 1)); lev = .55 + .45 * sm(cl((d - .6) / .35, 0, 1)); }
    if (r >= 0) { const out = sm(cl((r - .06) / .18, 0, 1)) * (1 - sm(cl((r - .76) / .08, 0, 1))); lev = 1 - .88 * out; const w = cl((r - .78) / .18, 0, 1); if (w > 0 && w < 1) pz = lp(G.userData.choreo[0].userData.cz.x, G.userData.choreo[0].userData.cz.y, w); }
    G.updateMatrixWorld(); for (const m of G.userData.choreo) { m.userData.cu.set(wake, lev, pz, .05); m.userData.inv.copy(G.matrixWorld).invert(); }
  }

  /* ---- the extra tools ---- */
  FORM_EXT.push((K, G, parts) => {
    // the meshes of a zone: 'grip' and 'frame' are tagged by the weapon's builder; 'mag' is everything in the magazine
    const zoneMeshes = zone => { const out = [], root = zone === 'mag' ? parts.mag : G; if (!root) return out;
      root.traverse(o => { if (!o.isMesh || o.userData.live || o.userData.formMade || o.userData.acc || (o.material && o.material.transparent)) return; if (zone === 'mag' || o.userData.zone === zone) out.push(o); }); return out; };
    // the side outline of a zone (holes and all), in the frame of what holds it
    K.outline = zone => { const holder = zone === 'mag' ? parts.mag : G, M = zoneMeshes(zone); if (!holder || !M.length) return null;
      const S = sideOutline(M, holder, .0007, zone === 'mag' ? 3 : 0); if (!S) return null; return Object.assign(S, { holder, meshes: M, zone }); };
    // what the outline covered is taken away (never seen, so never drawn)
    K.drop = O => { if (O) for (const q of O.meshes) if (q.parent) { q.parent.remove(q); q.geometry.dispose(); } };
    // a cover over an outline, a hair bigger than it: facet cuts it in flat facets, edit(P) reshapes it, holes adds windows
    K.cover = (O, o = {}) => { if (!O) return null;
      const gap = o.gap == null ? .0012 : o.gap; let P = polyGrow(O.pts, gap + .00035); if (o.facet) P = polyFacet(P, o.facet); if (o.edit) P = o.edit(P, O);
      const H = (o.noHoles ? [] : O.holes.map(h => polyGrow(h, -(gap + .00035)))).concat(o.holes || []), w = o.w || (O.x1 - O.x0) + gap * 2, bev = o.bev == null ? Math.min(.0022, w * .2) : o.bev;
      const m = new THREE.Mesh(formExtrude(P, w, bev, H.length ? H : null), o.mat); m.position.x = (O.x0 + O.x1) / 2; m.userData.formMade = 1; O.holder.add(m);
      if (o.keep !== true) { K.drop(O);
        // and whatever sat sealed inside what it covered (a screw, a medallion), which a window would leave in the air
        const inv = new THREE.Matrix4().copy(O.holder.matrixWorld).invert(), b = new THREE.Box3(), out = [];
        O.holder.traverse(q => { if (!q.isMesh || q === m || q.userData.formMade || q.userData.acc || q.userData.live) return; b.setFromObject(q).applyMatrix4(inv);
          if (b.min.x > O.x0 - .004 && b.max.x < O.x1 + .004 && [[b.min.z, b.min.y], [b.max.z, b.min.y], [b.max.z, b.max.y], [b.min.z, b.max.y]].every(p => polyIn(O.pts, p))) out.push(q); });
        for (const q of out) { q.parent.remove(q); q.geometry.dispose(); } }
      // a drum (a round magazine): its panel becomes a ring and a hub, so it still reads as a drum, not a flat disc
      let round = false; { const zs = P.map(p => p[0]), ys = P.map(p => p[1]), bw = Math.max(...zs) - Math.min(...zs), bh = Math.max(...ys) - Math.min(...ys); round = O.zone === 'mag' && bw > .05 && Math.abs(bw - bh) / bw < .35 && Math.abs(polyArea(P)) / (bw * bh) > .7; }
      return { mesh: m, pts: P, holes: H, w, x: m.position.x, holder: O.holder, zone: O.zone, bev, round }; };
    K.wrap = (zone, o = {}) => K.cover(K.outline(zone), o);
    // a slab drawn in a holder's own frame (a cover's, say), outline in (z, y)
    K.slabIn = (holder, P, w, mat, x = 0, bev = Math.min(.0014, w * .26)) => { const m = new THREE.Mesh(formExtrude(formFlat(P), w, bev), mat); m.position.x = x; m.userData.formMade = 1; holder.add(m); return m; };
    // a horizontal slab (a fin): outline in (z, x), th thick, at height y
    K.flatH = (P, th, mat, y, part, bev = Math.min(.0008, th * .3)) => { const g = formExtrude(formFlat(P), th, bev); g.rotateZ(-Math.PI / 2); return K.mesh(g, mat, 0, y, 0, 0, 0, 0, part); };
    // fittings under the body (a light, a bipod, a foregrip): pieces hung under the gun keep clear of them
    K.accBelow = []; G.traverse(o => { if (o.isMesh && o.userData.acc) { const b = new THREE.Box3().setFromObject(o); if (b.max.y < K.by - .004 && Math.abs((b.min.x + b.max.x) / 2) < .05) K.accBelow.push(b); } });
    // the lowest point of the body at z, straight down the middle (the bottom of a barrel, a handguard, a tube magazine)
    { const skip = new Set(); for (const n of ['mag', 'pump', 'bolt', 'boltL', 'slide']) if (parts[n]) parts[n].traverse(o => skip.add(o));
      const body = []; G.traverse(o => { if (o.isMesh && !skip.has(o) && !o.userData.acc && !o.userData.live && !o.userData.formMade && !(o.material && o.material.transparent)) body.push(o); });
      const ray = new THREE.Raycaster(); K.lowAt = z => { ray.set(fv(0, K.by - .5, z), fv(0, 1, 0)); const h = ray.intersectObjects(body, false)[0]; return h && h.point.y < K.by ? h.point.y : null; }; }
    // a recessed panel inside a cover, on both faces, and a lit line round it (inset: how far in from the edge)
    K.inlay = (C, o = {}) => { if (!C) return; const ins = o.inset == null ? .003 : o.inset; let P1 = polyGrow(C.pts, -ins), P2 = polyGrow(C.pts, -ins - (o.line || .0011));
      // an inset that folds over itself (round a notch) would fill the panel wrongly: then the panel follows the hull
      if (polySelfX(P2) || polySelfX(P1)) { const Hh = polyHull(C.pts); P1 = polyGrow(Hh, -ins); P2 = polyGrow(Hh, -ins - (o.line || .0011)); }
      // on a drum, a ring (the hub's middle left in the cover's own colour), a hub on each face
      let hole = null, hub = null; if (C.round) { const zs = C.pts.map(p => p[0]), ys = C.pts.map(p => p[1]), cz = (Math.min(...zs) + Math.max(...zs)) / 2, r = (Math.max(...zs) - Math.min(...zs)) / 2, cy = Math.min(...ys) + r;   // (the drum's own circle: from its bottom, not the neck above it)
        hole = Array.from({ length: 24 }, (_, i) => [cz + Math.cos(-i / 24 * TAU) * r * .74, cy + Math.sin(-i / 24 * TAU) * r * .74]); hub = { cz, cy, r }; }
      for (const sx of [-1, 1]) {
        if (o.mat) { const m = new THREE.Mesh(formExtrude(P2, .0008, .0002, hole ? [hole] : null), o.mat); m.position.x = C.x + sx * (C.w / 2 + .00025); m.userData.formMade = 1; C.holder.add(m); }
        if (o.glow) { const m = new THREE.Mesh(formExtrude(P1, .0007, 0, [P2]), o.glow); m.position.x = C.x + sx * (C.w / 2 + .0004); m.userData.formMade = 1; C.holder.add(m);
          if (hole) { const g = new THREE.Mesh(formExtrude(polyGrow(hole, .0011), .0007, 0, [hole]), o.glow); g.position.x = m.position.x; g.userData.formMade = 1; C.holder.add(g); } }
        if (hub && o.drum) o.drum(hub, sx, C.x + sx * (C.w / 2 + .0004), C.holder);   // (a line's own face for a drum)
        else if (hub) { const add = (geo, mat, x, rx, ry, rz) => { const h = new THREE.Mesh(geo, mat); h.rotation.set(rx, ry, rz); h.position.set(x, hub.cy, hub.cz); h.userData.formMade = 1; C.holder.add(h); return h; }, xf = C.x + sx * (C.w / 2 + .0004), acc = o.mat || C.mesh.material;
          add(new THREE.CylinderGeometry(hub.r * .2, hub.r * .26, .005, 20), o.glow || acc, xf + sx * .0018, 0, 0, Math.PI / 2);   // the hub
          add(new THREE.TorusGeometry(hub.r * .9, hub.r * .045, 6, 36), acc, xf + sx * .0012, 0, Math.PI / 2, 0);   // a raised rim
          for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, sp = add(new THREE.BoxGeometry(.0016, .0018, hub.r * .5), acc, xf + sx * .001, a, 0, 0); sp.position.y += Math.sin(a) * hub.r * .47; sp.position.z += Math.cos(a) * hub.r * .47; } } } };
    K.choreo = (col, o) => K.mat('ch' + col + (o && o.add ? 'a' : ''), () => choreoMat(col, o));
    K.wake = (o, fn) => K.live(o, (ob, t, dt, st) => fn(ob, t, st || ST_REST));
    K.part = name => parts[name] || null;
    // the plain weapon's name printed on its side: a body of its own carries no factory print
    K.dropDecals = () => { const D = new Set(Object.values(DECAL)), out = []; G.traverse(o => { if (o.isMesh && D.has(o.material)) out.push(o); }); for (const o of out) { o.parent.remove(o); o.geometry.dispose(); } };
  });

  // pieces on a drum magazine's face: centred on its hub (h: cz, cy, r), standing out toward sx from the face at xf
  const dPut = (H, geo, mat, x, h, live) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, h.cy, h.cz); m.userData.formMade = 1; if (live) { m.userData.live = true; m.userData.anim = live; } H.add(m); return m; };
  const dSlab = (P, th) => formExtrude(formFlat(P), th, 0);
  const dRing = (r, t, seg = 40) => new THREE.TorusGeometry(r, t, 6, seg).rotateY(Math.PI / 2), dDisc = (r, th, seg = 32) => new THREE.CylinderGeometry(r, r, th, seg).rotateZ(Math.PI / 2);

  /* ---------- VOIDLINE (Mythic) ----------
     Theme: a weapon cut from a shard of night that holds a sealed singularity. Hollow, humming, endless.
     Materials: black glass (deep clearcoat, a violet glow far inside it), violet-grey gunmetal, violet light.
     Signature: the singularity, a lens of nothing in each flank of the receiver with an accretion ring that never stops.
     The moment: drawn, the light runs from the singularity out to the muzzle and the rings spin up from nothing; on a
     reload the light drains into it, and a wave runs up the barrel when the magazine seats. Finisher: Event Horizon. */
  const VL = { col: '#b46bff', hot: '#e9d6ff' };
  const lowNow = () => !!(X && X.low);
  // an edge light: a material glows in col where its surface turns away from you, so a dark piece still shows its shape
  function edgeLit(m, col, k = 1, p = 2.6) { m.onBeforeCompile = sh => { sh.uniforms.uEdge = { value: flc(col).multiplyScalar(k) };
      sh.fragmentShader = 'uniform vec3 uEdge;\n' + sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'outgoingLight += uEdge * pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), ' + p.toFixed(1) + ');\n  gl_FragColor = vec4( outgoingLight, diffuseColor.a );'); };
    m.customProgramCacheKey = () => 'edge' + col + k + p; return m; }
  /* A surface of its own for a material, worked into its colour in the shader: o.dif changes sd (the colour) using vSP
     (where on the gun, in metres), vSN (which way the face points), noise (sN, sF), a face's own flat coordinates (sUV)
     and cells (sCell); o.emi is a glow added after the light (it may use what o.dif worked out); o.edge the edge light,
     [colour, strength, power]. Full quality only: the fast look keeps its plain stand-in. */
  const SURF_GLSL = `varying vec3 vSP;
varying vec3 vSN;
float sH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float sN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(sH(i), sH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(sH(i + vec3(0.0, 1.0, 0.0)), sH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y), mix(mix(sH(i + vec3(0.0, 0.0, 1.0)), sH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(sH(i + vec3(0.0, 1.0, 1.0)), sH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
float sF(vec3 p) { return sN(p) * .5 + sN(p * 2.03 + 1.7) * .3 + sN(p * 4.01 + 3.1) * .2; }
vec2 sUV(float k) { vec3 a = abs(vSN); return (a.y > a.x && a.y > a.z ? vSP.zx : a.x > a.z ? vSP.zy : vSP.xy) * k; }
float sCell(vec2 p) { vec2 i = floor(p), f = fract(p); float d = 1.5; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = vec2(sH(vec3(i + g, 1.0)), sH(vec3(i + g, 7.0))); d = min(d, length(g + o - f)); } return d; }
`;
  function surfMat(m, o) { const e = o.edge ? flc(o.edge[0]).multiplyScalar(o.edge[1]) : null;
    m.onBeforeCompile = sh => { if (e) sh.uniforms.uEdge = { value: e };
      sh.vertexShader = 'varying vec3 vSP;\nvarying vec3 vSN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSP = position;\n  vSN = objectNormal;');
      sh.fragmentShader = (e ? 'uniform vec3 uEdge;\n' : '') + SURF_GLSL + sh.fragmentShader
        .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec3 sd = diffuse;\n  ' + o.dif + '\n  vec4 diffuseColor = vec4( sd, opacity );')
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', (o.emi ? 'outgoingLight += ' + o.emi + ';\n  ' : '') + (e ? 'outgoingLight += uEdge * pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), ' + o.edge[2].toFixed(2) + ');\n  ' : '') + 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );'); };
    m.customProgramCacheKey = () => 'surf' + o.key; return m; }
  /* The fast look's grain: the same surfaces painted into a small tile once (128 by 128, wrapping), laid on by the guns'
     box UVs (rep tiles to the metre). fn(u, v, T) gives [colour, glow] at each point, sRGB 0..1 (glow may be null);
     A tile with no glow anywhere gets no glow map. T has tileable noise (vn: value noise, periods p by q; fb: three octaves; cell: distance to the nearest of p by p
     jittered points), h a hash, sm smoothstep, mix and hex. One texture lookup a pixel: cheap even on a slow machine. */
  /* How far out what a skin has built so far reaches round the bore, between z0 and z1: r(a) in direction a across the
     barrel (0 = right, a quarter turn = up). Things set round the muzzle (a halo, a star, a corona, a bait) stand clear of
     it instead of cutting through the muzzle's collar or the slide. */
  function outlineAt(K, z0, z1, n = 72) { const R = new Float32Array(n), v = new THREE.Vector3(), m = new THREE.Matrix4(), by = K.by; K.Kg.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(K.Kg.matrixWorld).invert();
    for (const o0 of K.made) o0.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || o.geometry.type === 'CircleGeometry') return; m.multiplyMatrices(inv, o.matrixWorld); const pa = o.geometry.attributes.position;
      for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).applyMatrix4(m); if (v.z < z0 || v.z > z1) continue; const dy = v.y - by, r = Math.hypot(v.x, dy), b = (Math.floor((Math.atan2(dy, v.x) / TAU + 1) * n)) % n; if (r > R[b]) R[b] = r; } });
    return a => { const b = (Math.floor(((a / TAU) % 1 + 1) * n)) % n; return Math.max(R[(b + n - 1) % n], R[b], R[(b + 1) % n]); }; }
  const LOWT = {};
  function lowSurf(key, rep, fn) { if (LOWT[key]) return LOWT[key];
    const N = 128, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, cA = mk(), cB = mk(), gA = cA.getContext('2d'), gB = cB.getContext('2d'), A = gA.createImageData(N, N), B = gB.createImageData(N, N);
    const h = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }, wr = (a, p) => ((a % p) + p) % p;
    const vn0 = (x, y, px, py, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), a = (i, j) => h(wr(xi + i, px), wr(yi + j, py), s); return lp(lp(a(0, 0), a(1, 0), ux), lp(a(0, 1), a(1, 1), ux), uy); };
    const T = { h, vn: (u, v, p, q, s) => vn0(u * p, v * q, p, q, s), fb: (u, v, p, s) => vn0(u * p, v * p, p, p, s) * .5 + vn0(u * p * 2, v * p * 2, p * 2, p * 2, s + 1) * .3 + vn0(u * p * 4, v * p * 4, p * 4, p * 4, s + 2) * .2,
      cell: (u, v, p) => { const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y); let d = 9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = wr(xi + i, p), cy = wr(yi + j, p); d = Math.min(d, Math.hypot(xi + i + h(cx, cy, 1) - x, yi + j + h(cx, cy, 7) - y)); } return d; },
      sm: (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix: (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), hex: s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255), k: (c, f) => c.map(x => x * f), add: (a, b, f = 1) => a.map((x, i) => x + b[i] * f) };
    let glow = false; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = fn(x / N, y / N, T), o = (y * N + x) * 4; if (r[1]) glow = true; for (let k = 0; k < 3; k++) { A.data[o + k] = cl(r[0][k], 0, 1) * 255; B.data[o + k] = r[1] ? cl(r[1][k], 0, 1) * 255 : 0; } A.data[o + 3] = B.data[o + 3] = 255; }
    gA.putImageData(A, 0, 0); gB.putImageData(B, 0, 0);
    const tx = c => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.encoding = THREE.sRGBEncoding; return t; };
    return LOWT[key] = { map: tx(cA), emissiveMap: glow ? tx(cB) : null }; }
  const lowMat = (key, rep, fn, o = {}) => { const t = lowSurf(key, rep, fn); return new THREE.MeshLambertMaterial(Object.assign({ color: 0xffffff, map: t.map }, t.emissiveMap ? { emissive: 0xffffff, emissiveMap: t.emissiveMap } : {}, o)); };   // (no glow drawn: no second lookup)
  const vlObs = () => fmat('voidline', 'obs4' + (lowNow() ? 'L' : ''), () => lowNow() ? lowMat('vlobs', 8, (u, v, T) => { const n = T.fb(u, v, 4, 1), k = T.sm(.42, .85, n); return [T.k(T.mix(T.hex('#0e0a18'), T.hex('#3d1d70'), k), .75 + .5 * T.fb(u, v, 12, 3)), T.k(T.hex('#3a1475'), k * k * .7)]; }) : surfMat(fphys({ color: flc('#07050c'), roughness: .08, metalness: .3, clearcoat: 1, clearcoatRoughness: .03, emissive: flc('#2a1250'), emissiveIntensity: .3, ei: 1.5 }), { key: 'vlobs', edge: [VL.col, .3, 3.6],   // (violet smoke swirling in the depths of the obsidian)
    dif: 'float vw = sF(vSP * 11.0), n1 = sF(vSP * 26.0 + vec3(vw * 2.2, vw * 1.4, 0.0)); sd = sd * (.65 + .7 * n1) + vec3(.06, .012, .13) * smoothstep(.45, .82, n1);', emi: 'vec3(.24, .06, .46) * pow(smoothstep(.55, .88, n1), 2.0) * .32' }));
  const vlGm = () => fmat('voidline', 'gm3' + (lowNow() ? 'L' : ''), () => lowNow() ? lowMat('vlgm', 10, (u, v, T) => [T.k(T.hex('#4a4262'), .72 + .5 * T.vn(u, v, 6, 128, 2)), T.hex('#120e1e')]) : surfMat(fstd({ color: flc('#2e2844'), metalness: .86, roughness: .26, ei: 1.6 }), { key: 'vlgm', dif: 'sd *= .78 + .42 * sN(vec3(sUV(1.0).y * 1500.0, sUV(1.0).y * 40.0, sUV(1.0).x * 22.0));' }));
  const vlSat = () => fmat('voidline', 'sat3' + (lowNow() ? 'L' : ''), () => lowNow() ? lowMat('vlsat', 10, (u, v, T) => [T.add(T.k(T.hex('#1a1626'), .75 + .5 * T.fb(u, v, 8, 5)), [.03, .012, .05], T.fb(u, v, 3, 6)), null]) : surfMat(fstd({ color: flc('#1c1828'), metalness: .5, roughness: .62, ei: .8 }), { key: 'vlsat', dif: 'sd = sd * (.78 + .44 * sF(vSP * 90.0)) + vec3(.02, .008, .035) * sF(vSP * 20.0);' }));
  function vlMats(K) {
    return { obs: vlObs(), gm: vlGm(), sat: vlSat(), vi: K.choreo(VL.col), lens: K.mat('lens2', () => K.low ? new THREE.MeshBasicMaterial({ color: flc('#05030a') }) : voidLensMat()) };
  }
  // a lens of nothing: black at the heart, a violet rim that swirls, brighter at the edge you see past
  function voidLensMat() {
    const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uC: { value: flc(VL.col) } }, toneMapped: false,
      vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vU; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); vU = position.xy; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform float uT; uniform vec3 uC; varying vec3 vN; varying vec3 vV; varying vec2 vU;
        void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = atan(vU.y, vU.x); float sw = 0.5 + 0.5 * sin(a * 3.0 - uT * 2.2 + f * 9.0);
          vec3 c = uC * (pow(f, 2.2) * (1.4 + sw * 1.2)) + vec3(0.9, 0.85, 1.0) * pow(f, 7.0) * 1.5; gl_FragColor = vec4(c, 1.0); }` });
    m.userData.tick = t => { m.uniforms.uT.value = t; }; return m;
  }
  // a slab of black glass, outline in (z, y), with a rim of violet light just outside its edge (o: x, part, holder, rim)
  function vlSlab(K, VM, P, w, o = {}) {
    const bev = Math.min(.0014, w * .26), x = o.x || 0, R = polyGrow(formFlat(P), bev * .8 + .0013), rw = Math.max(.0014, w * .34);
    const m = o.holder ? K.slabIn(o.holder, P, w, o.mat || VM.obs, x, bev) : K.extrude(P, w, o.mat || VM.obs, x, bev, o.part);
    if (o.rim !== false) { if (o.holder) K.slabIn(o.holder, R, rw, VM.vi, x, 0); else K.extrude(R, rw, VM.vi, x, 0, o.part); }
    return m;
  }
  /* the keel: a blade of black glass hung under the body from zb (the back) to zf (the front). Its top edge is sunk into
     whatever is lowest there (a barrel, a handguard, a tube magazine); its bottom edge is cut in facets, deepest two thirds
     of the way back, with a fracture step, rising to the prow: a point that juts past the muzzle, under the bore */
  function vlKeel(K, VM, zb, zf, o) {
    const L = zb - zf, d = o.depth, sink = o.sink || .0025, n = Math.max(8, Math.round(L / .012)), top = [];
    for (let i = 0; i <= n; i++) { const z = lp(zb, zf, i / n), lo = K.lowAt(z); top.push([z, Math.min((lo == null ? K.bot(o.Q, z) - .0016 : lo) + sink, K.by - K.boreR - .0025, o.yCap == null ? 9 : o.yCap)]); }
    const yAt = z => { for (let i = 0; i < n; i++) { const a = top[i], b = top[i + 1]; if (z <= a[0] && z >= b[0]) return lp(a[1], b[1], (a[0] - z) / (a[0] - b[0] || 1)); } return top[n][1]; };
    const yD = Math.min(yAt(zb), yAt(lp(zf, zb, .7))) - d, lo = (z, y) => [z, Math.min(y, yAt(z) - d * .32)], yP = o.prow ? o.yP : yAt(zf) - d * .4;
    const P = top.slice(); if (o.prow) P.push([zf - o.prow, yP]);
    P.push(lo(zf + L * .24, lp(yP, yD, .56)), lo(zf + L * .29, lp(yP, yD, .43)), lo(zf + L * .7, yD), lo(zb - L * .03, yD + d * .42), [zb, yAt(zb) - d * .2]);
    return vlSlab(K, VM, P, o.w, { part: o.part });
  }
  // swept fins on both flanks of a run of the body, from z0 (the front of the root) to z1, reaching out by reach
  function vlFins(K, VM, Q, z0, z1, reach, y, part) {
    const L = z1 - z0, root = []; for (let i = 0; i <= 6; i++) { const z = lp(z1, z0, i / 6); root.push([z, K.half(Q, z) + .0002]); }
    const out = Math.max(K.half(Q, z0), K.half(Q, z1)) + .0016;
    for (const sx of [-1, 1]) { const P = root.concat([[z0 + L * .8, out + reach], [z0 + L * .9, out + reach * .5]]).map(([z, x]) => [z, x * sx]);
      K.flatH(P, .0026, VM.obs, y, part); K.flatH(polyGrow(P, .0012), .0011, VM.vi, y, part); }
  }
  FORMS.voidline = { v2: 1,
  // what the covers leave in sight takes the line's colours: steel and fittings in violet gunmetal, plastic and rubber in black
  pal(M2) { const obs = vlObs(), gm = vlGm(), sat = vlSat(); Object.assign(M2, { steel: gm, metal: gm, dark: sat, poly: obs, rubber: sat, fin: obs, acc: gm, glow: fmat('voidline', 'glowB', () => fsolid(VL.col)) }); if (M2.wood) M2.wood = obs; if (M2.grip) M2.grip = sat; },
  /* The outline is broken on purpose (the owner's standard): a weapon cut from a shard of night. A keel blade hangs under
     the barrel and ends in a prow past the muzzle; two fangs flank the muzzle; fins sweep back off the flanks; the stock is
     split open into a fork with a spike at each end; the grip and the magazine are cut in facets and come to points. */
  gun(K) {
    const { Z, by, fam, A } = K, F = Z.fore, R = Z.recv, VM = vlMats(K), pistol = fam === 'pistol', small = pistol || fam === 'rev' || fam === 'stub';
    const slab = (P, w, o) => vlSlab(K, VM, P, w, o); K.dropDecals();
    // the sleeve: an eight-sided shard of black glass, cut by violet seams, gunmetal collars at both ends
    const st = { n: 5.5, sides: 8, rot: Math.PI / 8, off: .0016 }; K.loft(F, st, VM.obs);
    const seams = small ? [.3, .62] : [.2, .4, .6, .8]; for (const u of seams) { const z = K.at(F, u); K.band(F, z - .0009, z + .0009, .0004, VM.vi, st); }
    K.band(F, K.at(F, .965), F.z1 - .0005, .0009, VM.gm, st); K.band(F, F.z0 + .004, F.z0 + .011, .0011, VM.gm, st);
    // the muzzle: a gunmetal crown that flares, a violet ring at the bore, and a fang either side reaching past it
    K.muzzle([[0, .0007], [.006, .0024], [.016, .0028], [.024, .0012]], VM.gm);
    K.mesh(new THREE.TorusGeometry(K.boreR + .0016, .0007, 6, 24), VM.vi, 0, by, K.tip - .0012, 0, 0, 0, F.part);
    for (const sx of [-1, 1]) { const p = K.surf(F, F.E[0].z, sx > 0 ? -.3 : Math.PI + .3, .0006); K.shard(VM.gm, p[0] + sx * .0012, p[1], small ? K.tip + .0105 : K.tip - .004, small ? .013 : .018, small ? .0022 : .0028, Math.PI / 2, 0, sx * .16, F.part); }
    // the keel and its prow
    const yP = by - (F.r0 || .014) - .003;
    if (fam === 'long') {
      let zb = Math.min(A.sup ? A.sup[2] - (A.vgrip ? .04 : .062) : K.at(F, .55), Z.pump ? Z.pump.z0 - .008 : 9, F.z1 - .02), zf = K.tip + .004;
      for (const b of K.accBelow) if (b.max.z > zf && b.min.z < zb) { if (zb - b.max.z > b.min.z - zf) zf = b.max.z + .008; else zb = b.min.z - .008; }
      const L = zb - zf; if (L > .08) vlKeel(K, VM, zb, zf, { Q: F, depth: cl(L * .13, .022, .052), w: .0075, prow: zf < K.tip + .01 ? .021 : 0, yP });
      vlFins(K, VM, F, K.at(F, .05), K.at(F, cl(.11 / (F.z1 - F.z0), .2, .34)), cl((F.z1 - F.z0) * .02, .007, .012), by - .001, F.part);
      // a chin under the front of the receiver, ahead of the magazine, raked forward like the keel
      if (R && !Z.pump) { const za = R.z0 + .014, zc = R.z0 - .036, y0 = K.lowAt(za) == null ? K.bot(R, za) : K.lowAt(za), y1 = K.lowAt(zc) == null ? y0 : Math.max(y0, K.lowAt(zc));
        if (!K.accBelow.some(b => b.max.z > zc - .01 && b.min.z < za)) slab([[za, y0 + .004], [zc, y1 + .003], [zc - .012, y1 - .022], [zc + .012, y1 - .016], [za, y0 - .006]], .011); }
    } else if (fam === 'rev' || fam === 'stub') {
      const zb = fam === 'stub' ? Math.min(A.sup[2] - .062, F.z1 - .02) : F.z1 - .004, zf = K.tip + .004;
      vlKeel(K, VM, zb, zf, { Q: F, depth: cl((zb - zf) * .15, .02, .034), w: .0065, prow: .015, yP, part: F.part });
      vlFins(K, VM, F, K.at(F, .05), K.at(F, .36), .007, by - .001, F.part);
    } else if (pistol) {
      // the slide comes to a prow under the muzzle, and sweeps back into a tail over your hand
      const z0 = F.z0, yb = K.bot(F, z0) - .0016, z1 = F.z1, yt = Math.min(K.top(F, z1), K.cap(F, z1)), yb1 = K.bot(F, z1);
      slab([[z0 + .034, yb + .004], [z0 + .002, yb + .004], [z0 - .014, yP], [z0 + .009, yb - .0085], [z0 + .028, yb - .0035]], .012, { part: F.part });
      slab([[z1 - .024, lp(yb1, yt, .78)], [z1 + .022, lp(yb1, yt, .6)], [z1 + .003, lp(yb1, yt, .34)], [z1 - .024, lp(yb1, yt, .3)]], .017, { part: F.part });
      vlFins(K, VM, F, K.at(F, .04), K.at(F, .36), .0065, by - .002, F.part);
      // and the frame grows a keel of its own under the dust cover, where no light is fitted
      const U = fUnder(K); if (U) vlKeel(K, VM, U.zb, U.zf, { Q: R, depth: .024, w: .0065, prow: .012, yP: U.yP, sink: .003, yCap: U.yCap });
    }
    if (R) {
      // the receiver: a wedge, swept forward along the top, the back cut away at an angle
      K.shell(R, [[0, .06], [0, .74], [.1, .95], [.6, 1], [.88, .9], [1, .62], [1, .06]], VM.obs);
      // gunmetal flank plates with a chevron cut, and violet circuit lines that run back from the singularity
      K.plate(R, [[.06, .12], [.42, .12], [.5, .4], [.42, .68], [.06, .68]], VM.gm, { th: .0012, gap: .0024 });
      K.plate(R, [[.5, .2], [.95, .2], [.95, .26], [.56, .26]], VM.vi, { th: .0006, gap: .0034 });
      K.plate(R, [[.5, .74], [.86, .74], [.86, .79], [.55, .79]], VM.vi, { th: .0006, gap: .0034 });
      // the singularity: a gunmetal bezel on each flank, the lens of nothing in it, an accretion ring that spins
      const zc = K.at(R, small ? .38 : .3), yc = lp(K.bot(R, zc), K.top(R, zc), .46), rad = cl((K.top(R, zc) - K.bot(R, zc)) * .27, .006, .0135), xo = R.wMax + .0024 + .0012;
      for (const sx of [-1, 1]) {
        K.mesh(new THREE.TorusGeometry(rad, rad * .2, 10, 32), VM.gm, sx * (xo + .0004), yc, zc, 0, Math.PI / 2, 0);
        const ln = K.mesh(new THREE.SphereGeometry(rad * .86, 24, 16, 0, Math.PI), VM.lens, sx * (xo - .0006), yc, zc, 0, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
        K.wake(ln, (o, t) => { if (o.material.userData.tick) o.material.userData.tick(t); });
        const ring = K.mesh(new THREE.TorusGeometry(rad * 1.32, rad * .07, 6, 40), VM.vi, sx * (xo + .0016), yc, zc, 0, Math.PI / 2, 0);
        ring.scale.set(1, .38, 1); let spin = 0;
        K.wake(ring, (o, t, s) => { const up = sm(cl((s.draw - .2) / .6, 0, 1)), dr = s.reload >= 0 ? 1 - .8 * sm(cl((s.reload - .05) / .2, 0, 1)) * (1 - sm(cl((s.reload - .76) / .1, 0, 1))) : 1;
          spin += (.6 + 4.2 * up * dr) * .016; o.rotation.set(spin * sx, Math.PI / 2, 0); const k = .5 + .5 * up * dr + (s.seat || 0) * .35; o.scale.set(k, .38 * k, k); });
      }
    }
    // the stock
    const so = K.outline('stock');
    if (so && so.z0 > R.z1 - .03) {
      // a stock of its own: split open into a fork, a spike reaching back off the top and one down off the heel
      const zA = Math.min(so.z0, R.z1) - .012, zB = so.z1, L = zB - zA, rT = Math.min(K.top(R, R.z1), K.cap(R, R.z1)) - .003, rB = K.bot(R, R.z1) + .004;
      const yT = Math.max(so.y1, rT - .004), yB = Math.min(so.y0, rB - .05), tl = q => lp(rT, yT, q), bl = q => lp(rB, yB, q);
      const P = [[zA, rT], [zA + L * .5, tl(.5) + .002], [zB + .018, yT + .012], [zB - .006, yT - .011], [zB + .004, lp(yT, yB, .5)], [zB - .001, yB + .008], [zB - .012, yB - .024], [zA + L * .6, bl(.6) - .004], [zA + L * .18, bl(.18)], [zA, rB]];
      const Wn = [[zA + L * .2, tl(.2) - .013], [zB - .026, yT - .016], [zB - .026, yB + .026], [zA + L * .52, bl(.52) + .014]];
      K.drop(so); K.extrude(P, .03, VM.obs, 0, .0022, null, [Wn]); K.extrude(polyGrow(P, .0032), .0016, VM.vi, 0, 0, null, [polyGrow(Wn, -.0032)]);
      K.extrude([[zB - .012, yT - .008], [zB + .006, yT - .009], [zB + .007, yB + .006], [zB - .012, yB + .012]], .034, VM.gm, 0, .002);
    } else if (so) {
      // a stock that carries the grip: cut in facets, a window through the butt, a spike off the top and the heel
      const C = K.cover(so, { mat: VM.obs, facet: .003, edit: (P, O) => P }), z1 = so.z1, zw0 = lp(so.z0, z1, .58), zw1 = z1 - .028, r0 = polyYRange(C.pts, zw0), r1 = polyYRange(C.pts, zw1);
      if (r0 && r1 && r0[1] - r0[0] > .05 && r1[1] - r1[0] > .05) { C.mesh.geometry.dispose(); C.mesh.geometry = formExtrude(C.pts, C.w, C.bev, C.holes.concat([[[zw0, r0[0] + .02], [zw1, r1[0] + .018], [zw1, r1[1] - .015], [zw0 + .02, r0[1] - .016]]])); }
      const t1 = polyYRange(C.pts, z1 - .01) || [so.y0, so.y1];
      slab([[z1 - .05, t1[1] - .002], [z1 + .016, t1[1] + .012], [z1 - .004, t1[1] - .014]], C.w * .7);
      slab([[z1 - .004, t1[0] + .016], [z1 - .014, t1[0] - .022], [z1 - .05, t1[0] + .004]], C.w * .7);
    }
    if (Z.pump) { K.loft(Z.pump, st, VM.obs); for (const u of [.25, .75]) { const z = K.at(Z.pump, u); K.band(Z.pump, z - .001, z + .001, .0005, VM.vi, st); } }
    // the grip: black glass cut in facets, an inlaid violet line, a point off its heel
    const gO = K.outline('grip'); let gW = null;
    if (gO && !pistol) { const P = polyGrow(gO.pts, .0016), yT = Math.max(...P.map(p => p[1])), yM = Math.min(...P.map(p => p[1])), ya = yT - (yT - yM) * .3, yb = yM + (yT - yM) * .24, a = polyZRange(P, ya), c = polyZRange(P, yb);
      if (a && c && a[1] - a[0] > .03 && c[1] - c[0] > .03) gW = [[a[0] + .009, ya], [a[1] - .008, ya], [c[1] - .008, yb], [c[0] + .009, yb]]; }
    const gC = K.cover(gO, { mat: VM.obs, facet: .0024, holes: gW ? [gW] : null }); if (gC && gW) K.extrude(polyGrow(gW, .0012), gC.w - .003, VM.vi, gC.x, 0, null, [polyGrow(gW, -.0009)]);   // (the window's walls glow)
    if (gC && !pistol) { const P = gC.pts, yM = Math.min(...P.map(p => p[1])), bot = P.filter(p => p[1] < yM + .007), zF = Math.min(...bot.map(p => p[0])), zB = Math.max(...bot.map(p => p[0]));
      slab([[zF + .003, yM + .009], [zB - .001, yM + .009], [zB + .016, yM - .02], [lp(zF, zB, .45), yM - .006]], gC.w * .86); }
    else K.inlay(gC, { inset: .0028, glow: VM.vi });
    // the magazine: gunmetal cut in facets, a black-glass panel, and a fang at its foot (on a sidearm, the grip's point)
    const mC = K.cover(K.outline('mag'), { mat: VM.gm, facet: .0022 }); K.inlay(mC, { inset: .0035, mat: VM.obs, glow: VM.vi,
      // a drum holds the singularity: a lens of nothing in black glass, an accretion ring turning round it
      drum: (h, sx, xf, H) => { dPut(H, dDisc(h.r * .66, .003), VM.obs, xf + sx * .0012, h); dPut(H, dRing(h.r * .9, h.r * .05), VM.gm, xf + sx * .0012, h);
        const ln = dPut(H, new THREE.SphereGeometry(h.r * .38, 20, 12, 0, Math.PI).rotateY(sx > 0 ? Math.PI / 2 : -Math.PI / 2), VM.lens, xf + sx * .0026, h, (o, t) => { if (o.material.userData.tick) o.material.userData.tick(t); });
        dPut(H, dRing(h.r * .55, h.r * .035), VM.vi, xf + sx * .0034, h, (o, t) => { o.rotation.x = t * 1.6 * sx; o.scale.set(1, .45, 1); }); } });
    if (mC) { const P = mC.pts, yM = Math.min(...P.map(p => p[1])), bot = P.filter(p => p[1] < yM + .007), zF = Math.min(...bot.map(p => p[0])), zB = Math.max(...bot.map(p => p[0]));
      const T = pistol ? [[zF + .002, yM + .009], [zB, yM + .009], [zB + .014, yM - .02], [lp(zF, zB, .35), yM - .005]] : [[zF - .001, yM + .009], [zB + .001, yM + .009], [zB - .005, yM - .004], [zF - .016, yM - .026]];
      slab(T, mC.w * .86, { holder: mC.holder, x: mC.x }); }
  },
  /* the knife, a night talon: a black-glass blade that curves down to a hooked point, shards breaking off its spine, a
     crack of light through it; a crescent guard that sweeps forward above and below the hand, holding the singularity;
     a forked pommel */
  blade: 'night talon',
  knife(H) { const { side, rbox } = H, obs = vlObs(), gm = vlGm(), vi = kM(H, 'vi2', () => choreoMat(VL.col)), hot = kM(H, 'hot2', () => choreoMat(VL.hot)), lens = kM(H, 'lens2', () => voidLensMat());
    side([[-.01, .014], [-.07, .02], [-.13, .018], [-.185, .006], [-.225, -.014], [-.247, -.031], [-.214, -.019], [-.17, -.012], [-.1, -.0145], [-.04, -.0165], [-.01, -.0125]], .007, obs, 0, .0018);
    for (const P of [[[-.036, .0165], [-.026, .031], [-.058, .0185]], [[-.077, .0185], [-.066, .034], [-.1, .0195]], [[-.12, .0165], [-.11, .029], [-.142, .0155]]]) side(P, .0056, gm, 0, .0009);
    kEdge(H, [[-.012, -.0128], [-.04, -.0168], [-.1, -.0148], [-.17, -.0124], [-.214, -.0192], [-.245, -.0302]], .0019, .0076, vi);
    side([[-.028, .0045], [-.12, .0042], [-.175, -.001], [-.2, -.009], [-.17, -.0006], [-.12, .0018], [-.028, .0022]], .0074, vi, 0, 0);
    // the crescent guard, the singularity in it, the ring that turns round it
    side([[.004, .02], [-.004, .034], [-.024, .05], [-.016, .03], [-.016, -.026], [-.028, -.046], [-.004, -.032], [.004, -.016]], .018, gm, 0, .003);
    for (const sx of [-1, 1]) { const ln = H.add(new THREE.SphereGeometry(.0068, 20, 12, 0, Math.PI), lens, sx * .0094, .0005, -.008, 0, sx > 0 ? Math.PI / 2 : -Math.PI / 2, 0); H.live(ln, (o, t) => { if (o.material.userData.tick) o.material.userData.tick(t); });
      H.add(new THREE.TorusGeometry(.0078, .0014, 8, 28), gm, sx * .0096, .0005, -.008, 0, Math.PI / 2, 0); }
    const ring = H.add(new THREE.TorusGeometry(.021, .0009, 6, 36), hot, 0, .0005, -.008, Math.PI / 2, 0, 0); H.live(ring, (o, t) => { o.rotation.set(Math.PI / 2 + Math.sin(t * .7) * .3, 0, t * 2.4); });
    kGrip(H, obs, { wrap: gm }); rbox(.0262, .004, .09, vi, 0, -.0185, .055, .001);
    // the forked pommel
    side([[.098, .013], [.132, .024], [.118, .004], [.136, -.028], [.098, -.015]], .02, gm, 0, .003); side([[.104, .0125], [.124, .019], [.112, .002], [.104, -.004]], .0206, vi, 0, 0);
  } };
