  /* ================= SANDBOX HEADQUARTERS: the 3D world (WORLD) =================
     Its own THREE.Scene and camera, drawn with the city's renderer (X.renderer) while HQ.on. The city scene is left alone.
       land       the open plot (hqLand().s cells, centred on 0,0): one ground mesh (vertex-coloured lot texture), seeded debris
                  per 16-cell chunk (hidden under anything placed), a painted boundary with posts, the next level's outline,
                  and outside it a cheap ruined-city ring (instanced silhouettes, wrecks, rubble, smoke, fog)
       objects    every S.hq.placed object from hqModel(id, lod, c). Per 16x16-cell chunk and story: a piece that repeats 4+
                  times in the chunk draws as InstancedMesh per part; the rest is merged into one vertex-coloured mesh per
                  material kind. Items with anim/door/head are live Groups near the camera (doors open for people) and baked
                  as static lod 1 far away. Chunks are frustum culled, switch to lod 1 with distance, and tiny pieces hide far
                  away. Changes (place/move/store/recolor/expand) rebuild only the chunks whose contents changed.
       light      hemisphere + sun from the real clock (or hqSetTime), no shadow maps: blob shadows and additive light pools;
                  windows/neon glow through a shared emissive uniform. Seasons from hqSeason(): snow, bare trees, leaves,
                  flowers, rain, Christmas bulbs, Halloween pumpkins and tint.
     API (CONTRACT v2, WORLD): hqWorldEnter/Exit/Step/Render, hqRebuild, hqWorldScene, hqPick, hqScreenOf, hqFocus, hqCamMode,
     hqCamGesture, hqSetPreview, hqHighlight, hqShowExpand, hqPlaceFx, hqSetTime, hqShot, hqSpots, hqDoorOf, hqNav, hqAvatar,
     hqWorldPointer, hqStoryView, hqWorldInfo. Extras: hqWorldObj(u), hqWorldBlocked(x, z), hqWorldGroundY(x, z), hqShowNext(on),
     hqZoom(v), hqWorldNear(), hqWorldAdd(obj)/hqWorldRemove(obj). Units: world units unless a name says cells. */
  const HQW = { sc: null, cam: null, on: false, t: 0, ver: 1, ch: new Map(), live: new Map(), info: {}, ptr: new Map(), keys: new Set(), story: 3, nf: -1, zoom: .35,
    cv: { x: 0, y: 0, z: 0, dist: 600, pitch: .9, yaw: -Math.PI / 2 }, orb: { x: 0, z: 0, dist: 700, pitch: .95, yaw: -Math.PI / 2 }, wyaw: -Math.PI / 2, cm: 'walk', th: null,
    pop: new Map(), uGlow: { value: 0 }, dver: 0, gs: 0, seaK: '', next: false, fx: [], cyaw: 0 };
  const hqAvatar = { x: 0, z: 0, y: 0, a: Math.PI, anim: 'idle' };
  const HQC = HQ_CELL, HQW_CH = 16, HQW_SH = HQ_STORY * HQ_CELL;
  const hqwCall = (fn, ...a) => { try { return typeof fn === 'function' ? fn(...a) : undefined; } catch (e) { console.error(e); } };
  const hqwHQ = () => typeof HQ !== 'undefined' ? HQ : (HQW.fb || (HQW.fb = { on: false, mode: 'walk', story: 3 }));
  const hqwHash = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const hqwQ = () => { const q = S && S.set ? S.set.quality : 'auto'; return q === 'low' || (S && S.set && S.set.saver) ? 0 : q === 'high' ? 2 : 1; };
  let HQW_V, HQW_M, HQW_Q, HQW_C;   // scratch vectors, matrices and colours (made in hqwInit: three.js loads late)

  /* ---------- the other parts, with guarded fallbacks (CORE owns the save, MODELS the models) ---------- */
  function hqwSave() {
    if (typeof hqS === 'function') { try { const s = hqS(); if (s) return s; } catch (e) {} }
    return (S && S.hq) || HQW.fbs || (HQW.fbs = { placed: [], land: 1, set: {}, intro: {} });
  }
  const hqwPlaced = () => { const p = hqwSave().placed; return Array.isArray(p) ? p : []; };
  function hqwLandS(l) {
    if (typeof hqLand === 'function') { const e = hqwCall(hqLand, l === undefined ? undefined : l); if (e && e.s) return e.s; }
    return HQ_LAND[cl((l || hqwSave().land || 1) | 0, 1, HQ_LAND.length) - 1].s;
  }
  const hqwLandL = () => cl((hqwSave().land || 1) | 0, 1, HQ_LAND.length);
  const HQW_IT = new Map();
  function hqwItem(id) {
    if (typeof hqItem === 'function') { const it = hqwCall(hqItem, id); if (it) return it; }
    let it = HQW_IT.get(id); if (it !== undefined) return it;
    it = HQ_ITEMS_NEW.find(q => q.id === id) || null;
    if (!it && typeof HQ_FBY !== 'undefined' && HQ_FBY[id]) { const f = HQ_FBY[id]; it = Object.assign({}, f, { cls: f.at === 'wall' ? 'hang' : f.h === 0 ? 'ground' : 'solid', cat: 'furniture', c: undefined, fc: f.c }); }
    HQW_IT.set(id, it); return it;
  }
  const hqwItemOr = id => hqwItem(id) || { id, w: 1, d: 1, h: 1, cls: 'solid' };
  function hqwSea() {
    if (HQW.seaOv) return HQW.seaOv;
    if (typeof hqSeason === 'function') { const s = hqwCall(hqSeason); if (s && s.base) return { b: s.base, f: s.fest || '' }; }
    try { return { b: seaB(), f: seaF() }; } catch (e) { return { b: 'summer', f: '' }; }
  }
  // the footprint as an oriented box in cells: centre, half sizes, angle (r eighths of a turn), cos/sin, and its axis-aligned half extents
  function hqwFoot(o) {
    const it = hqwItemOr(o.id), a = (o.r | 0) * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), hw = (it.w || 1) / 2, hd = (it.d || 1) / 2;
    return { cx: +o.x || 0, cz: +o.z || 0, hw, hd, a, c, s, ex: Math.abs(c) * hw + Math.abs(s) * hd, ez: Math.abs(s) * hw + Math.abs(c) * hd, it };
  }
  // is a point (cells) inside a footprint grown by m cells
  const hqwIn = (f, x, z, m) => { const dx = x - f.cx, dz = z - f.cz, lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c; return Math.abs(lx) <= f.hw + m && Math.abs(lz) <= f.hd + m; };
  function hqwBaseY(o) {
    if (typeof hqBaseY === 'function') { const y = hqwCall(hqBaseY, o); if (typeof y === 'number' && isFinite(y)) return y; }
    const y = (o.y | 0) * HQW_SH; if (o.y | 0) return y;
    const it = hqwItem(o.id); if (it && it.cls === 'base') return 0;
    let lift = 0; for (const b of HQW.bases || []) if (hqwIn(b.f, o.x, o.z, 0)) lift = Math.max(lift, b.lift);
    return lift * HQC;
  }
  function hqwValid(o, opts) {
    if (typeof hqValid === 'function') { const v = hqwCall(hqValid, o, opts); if (v && typeof v.ok === 'boolean') return v; }
    const f = hqwFoot(o), h = hqwLandS() / 2; if (Math.abs(f.cx) + f.ex > h + 1e-3 || Math.abs(f.cz) + f.ez > h + 1e-3) return { ok: false, why: 'land' };
    const cls = f.it.cls || 'solid', ig = opts && opts.ignore;
    for (const q of hqwPlaced()) { if (q.u === ig || q.u === o.u || (q.y | 0) !== (o.y | 0)) continue; const g = hqwFoot(q); if ((g.it.cls || 'solid') !== cls) continue;
      if (Math.abs(g.cx - f.cx) < g.ex + f.ex - .05 && Math.abs(g.cz - f.cz) < g.ez + f.ez - .05) return { ok: false, why: 'overlap' }; }
    return { ok: true };
  }
  const hqwSfx = n => { if (hqwSave().set && hqwSave().set.sfx === false) return; if (typeof SFX === 'function') hqwCall(SFX, n); };
  const hqwLive = it => !!it && it.cat !== 'buildings' && (it.open || it.anim);   // a first guess from the item; the model's userData decides

  /* ---------- textures and shared materials ---------- */
  function hqwLotTex() {
    return HQW.lotTex || (HQW.lotTex = canvasTex(256, 256, (g, w, h) => {
      const R = mulberry(41); g.fillStyle = '#d2cec6'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { const v = 150 + R() * 105 | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 10},.55)`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
      for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(70,64,58,${.08 + R() * .1})`; g.beginPath(); g.ellipse(R() * w, R() * h, 10 + R() * 30, 6 + R() * 20, R() * 3, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(40,36,32,.55)'; g.lineCap = 'round';
      for (let i = 0; i < 9; i++) { let x = R() * w, y = R() * h, a = R() * 6.3; g.lineWidth = .8 + R() * 1.6; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 9; k++) { a += (R() - .5) * 1.3; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); if (R() < .25) { g.moveTo(x, y); } } g.stroke(); }
      for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(20,20,24,.12)'; g.beginPath(); g.arc(R() * w, R() * h, 6 + R() * 12, 0, 7); g.fill(); }
    }, true));
  }
  function hqwRuinTex(lit) {
    const k = lit ? 'ruinLit' : 'ruinTex'; if (HQW[k]) return HQW[k];
    return (HQW[k] = canvasTex(128, 256, (g, w, h) => {
      const R = mulberry(9); g.fillStyle = lit ? '#000' : '#b9b3aa'; g.fillRect(0, 0, w, h);
      if (!lit) for (let i = 0; i < 900; i++) { const v = 140 + R() * 90 | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 12},.4)`; g.fillRect(R() * w, R() * h, 2, 2); }
      for (let y = 8; y < h - 8; y += 21) for (let x = 7; x < w - 8; x += 24) { const q = R();
        if (lit) { if (q < .07) { g.fillStyle = '#ffcf80'; g.fillRect(x, y, 14, 12); } continue; }
        g.fillStyle = q < .25 ? '#16181c' : q < .3 ? '#5a3a2a' : '#3a3d44'; g.fillRect(x, y, 14, 12); }
      if (!lit) { g.fillStyle = 'rgba(30,26,22,.35)'; for (let i = 0; i < 6; i++) g.fillRect(R() * w, R() * h * .3, 3 + R() * 6, 30 + R() * 60); }
    }));
  }
  // the night glow: any lit material gets totalEmissiveRadiance += its own colour * uGlow (one shared uniform)
  function hqwGlowify(m) {
    const pk = m.customProgramCacheKey ? m.customProgramCacheKey() : '', prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); sh.uniforms.uGlow = HQW.uGlow; sh.fragmentShader = 'uniform float uGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow;'); };
    m.customProgramCacheKey = () => 'hqglow' + pk; return m;
  }
  // shared vertex-colour materials the merged chunk meshes draw with (one per material type, plain and glowing)
  function hqwVC(type, glow, side) {
    const k = type + glow + side, M = HQW.vc || (HQW.vc = {}); if (M[k]) return M[k];
    const o = { vertexColors: true, side }, m = type === 'MeshLambertMaterial' ? lam(0xffffff, o) : type === 'MeshBasicMaterial' ? basic(0xffffff, o) : toon(0xffffff, o);
    return (M[k] = glow && type !== 'MeshBasicMaterial' ? hqwGlowify(m) : m);
  }
  const HQW_EVER = new Set(['tree_pine', 'tree_palm', 'hedge', 'topiary', 'tree_dead', 's_xtree', 'xmas_tree']);
  // the season's look of a part's colour: leaves by season (null = hidden: bare winter trees), snow on roofs
  function hqwSeaCol(p, id, out) {
    out.copy(p.mat.color || HQW_C[1].set(0xffffff)); const sea = HQW.sea;
    if (p.leaf && sea.b === 'winter' && !HQW_EVER.has(id)) return null;   // bare winter trees (the shared leaf material is tinted in hqwLeafTint)
    if (p.snow && sea.b === 'winter') out.lerp(HQW_C[1].set('#f2f6fa'), .85);
    if (sea.b === 'winter' && !p.glow && !p.leaf && !p.snow) out.lerp(HQW_C[1].set('#dfe8f2'), .06);   // a little frost
    return out;
  }
  // the shared foliage material (hqMat('leaf'), MODELS-A) takes the season's colour once
  function hqwLeafTint() {
    if (typeof hqMat !== 'function') return; let m = null; try { m = hqMat('leaf'); } catch (e) {} if (!m || !m.color) return;
    if (!HQW.leaf0) HQW.leaf0 = m.color.clone(); const b = HQW.sea.b; m.color.copy(HQW.leaf0);
    if (b === 'fall') m.color.set('#d8742e'); else if (b === 'spring') m.color.lerp(HQW_C[1].set('#a8e07a'), .3); else if (b === 'winter') m.color.lerp(HQW_C[1].set('#e6eef4'), .3); else m.color.multiplyScalar(1.04);
  }
  // a material for an instanced part with the season and the glow applied (cached per source material)
  function hqwPartMat(p, id) {
    const c = hqwSeaCol(p, id, HQW_C[0]); if (!c) return null;
    const src = p.mat, same = src.color && c.equals(src.color); if (same && !p.glow) return src;
    const k = src.uuid + (p.glow ? 'g' : '') + (same ? '' : c.getHexString()), M = HQW.pm || (HQW.pm = new Map()); let m = M.get(k);
    if (!m) { m = src.clone(); if (m.color) m.color.copy(c); if (p.glow && m.type !== 'MeshBasicMaterial' && m.type !== 'ShaderMaterial') hqwGlowify(m); M.set(k, m); }
    return m;
  }

  /* ---------- model templates: one hqModel call per id/lod/colour, read into parts { geo, mat, mx, flags } ---------- */
  const HQW_TPL = new Map();
  function hqwCrate() { const g = new THREE.Group(); g.add(new THREE.Mesh(HQW.crateGeo || (HQW.crateGeo = new THREE.BoxGeometry(16, 16, 16).translate(0, 8, 0)), HQW.crateMat || (HQW.crateMat = toon('#8f98a6')))); return g; }
  function hqwRead(g, key, id) {
    const ud = g.userData || {}, glow = new Set(ud.glow || []), snow = new Set(ud.snow || []), leaf = new Set(ud.leaf || []), water = new Set(ud.water || []);
    g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
    const parts = [], box = new THREE.Box3(), tb = new THREE.Box3(); let tris = 0;
    g.traverse(m => {
      if (!m.isMesh || Array.isArray(m.material) || !m.geometry || !m.geometry.attributes.position) return;
      for (let p = m; p; p = p.parent) if (!p.visible) return;
      const geo = m.geometry; if (!geo.boundingBox) geo.computeBoundingBox();
      parts.push({ geo, mat: m.material, mx: m.matrixWorld.clone(), glow: glow.has(m), snow: snow.has(m), leaf: leaf.has(m), water: water.has(m), ro: m.renderOrder || 0,
        plain: !m.material.map && !m.material.transparent && !m.material.envMap && /^Mesh(Toon|Lambert|Phong|Standard|Basic)Material$/.test(m.material.type) && m.material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile });
      tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3; box.union(tb.copy(geo.boundingBox).applyMatrix4(m.matrixWorld));
    });
    return { key, id, g, ud, live: !!(ud.anim || ud.door || ud.head), parts, tris, box };
  }
  function hqwTpl(id, lod, c) {
    const k = id + '|' + lod + '|' + c; let T = HQW_TPL.get(k); if (T) return T;
    let g = null; try { g = hqModel(id, lod, c); } catch (e) { console.error('[HQW] model ' + id, e); }
    if (!g || !g.isObject3D) g = hqwCrate();
    T = hqwRead(g, k, id); const it = hqwItem(id), fk = it && it.fort;
    if (it && (it.anim || fk === 'def' || fk === 'heli' || fk === 'gate' || it.def || it.heli)) { T.live = true; T.al = fk === 'def' || fk === 'heli' || fk === 'gate' || !!it.def || !!it.heli; }
    HQW_TPL.set(k, T); return T;
  }
  // one object's world matrix: centre of the footprint, its base height, r eighths of a turn
  function hqwObjM(o, m, sc) {
    m.makeRotationY((o.r | 0) * Math.PI / 4); if (sc !== undefined && sc !== 1) m.scale(HQW_V[0].set(sc, sc, sc));
    return m.setPosition((+o.x || 0) * HQC, hqwBaseY(o), (+o.z || 0) * HQC);
  }

  /* ---------- merging: many parts into one vertex-coloured, indexed geometry ---------- */
  // vc: the colour comes from q.c (times the geometry's vertex colours if its material uses them); otherwise all parts share one
  // material and keep their own uv and vertex colours
  function hqwMerge(list, mat, vc) {
    let nv = 0, ni = 0; for (const q of list) { const g = q.p.geo, n = g.attributes.position.count; nv += n; ni += g.index ? g.index.count : n; }
    const uvs = !vc && !!mat.map, cols = vc || !!mat.vertexColors;
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), Cc = cols ? new Float32Array(nv * 3) : null, U = uvs ? new Float32Array(nv * 2) : null, I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), nm = HQW.nm3 || (HQW.nm3 = new THREE.Matrix3());
    let vo = 0, io = 0;
    for (const q of list) {
      const g = q.p.geo, pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, ca = q.p.mat.vertexColors ? g.attributes.color : null, e = q.m.elements, n = pa.count, cr = vc ? q.c.r : 1, cg = vc ? q.c.g : 1, cb = vc ? q.c.b : 1;
      nm.getNormalMatrix(q.m); const f = nm.elements;
      for (let i = 0; i < n; i++) {
        const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), o = (vo + i) * 3;
        P[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (na) { const a = na.getX(i), b = na.getY(i), c = na.getZ(i), nx = f[0] * a + f[3] * b + f[6] * c, ny = f[1] * a + f[4] * b + f[7] * c, nz = f[2] * a + f[5] * b + f[8] * c, l = Math.hypot(nx, ny, nz) || 1; N[o] = nx / l; N[o + 1] = ny / l; N[o + 2] = nz / l; } else N[o + 1] = 1;
        if (Cc) { if (ca) { Cc[o] = ca.getX(i) * cr; Cc[o + 1] = ca.getY(i) * cg; Cc[o + 2] = ca.getZ(i) * cb; } else { Cc[o] = cr; Cc[o + 1] = cg; Cc[o + 2] = cb; } }
        if (U && ua) { U[(vo + i) * 2] = ua.getX(i); U[(vo + i) * 2 + 1] = ua.getY(i); }
      }
      if (g.index) { const ix = g.index.array; for (let j = 0; j < ix.length; j++) I[io + j] = ix[j] + vo; io += ix.length; } else { for (let j = 0; j < n; j++) I[io + j] = vo + j; io += n; }
      vo += n;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    if (Cc) geo.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); if (U) geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, mat); m.userData.own = 1; m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = list[0].p.ro || 0; return m;
  }
  function hqwIM(geo, mat, ms, ro) {
    const m = new THREE.InstancedMesh(geo, mat, ms.length); for (let i = 0; i < ms.length; i++) m.setMatrixAt(i, ms[i]);
    m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; m.renderOrder = ro || 0; m.userData.im = 1; m.matrixAutoUpdate = false; return m;
  }
  function hqwDispose(g) {
    if (!g) return; if (g.parent) g.parent.remove(g);
    g.traverse(o => { if (o.userData.im && o.dispose) o.dispose(); else if (o.userData.own && o.geometry) o.geometry.dispose(); });
  }

  /* ---------- chunks: 16x16 cells, per story, lod 0 near / lod 1 far ---------- */
  const HQW_INST = 8;   // a piece repeated this many times in one chunk (and story) is instanced per part; fewer copies are merged
  const hqwCK = o => Math.floor((+o.x || 0) / HQW_CH) + ',' + Math.floor((+o.z || 0) / HQW_CH);
  const hqwTiny = it => (it.w || 1) * (it.d || 1) <= 1.01 && (it.h || 1) <= 1.6;
  // a chunk's meshes for one level (see hqwChunks): { g, st: [a Group per story] }
  function hqwBake(C, lv) {
    const lod = lv === 2 ? 1 : 0;
    const g = new THREE.Group(); g.matrixAutoUpdate = false; const st = [];
    for (let y = 0; y < 4; y++) { const s = new THREE.Group(); s.matrixAutoUpdate = false; g.add(s); st.push(s); }
    const groups = new Map();   // template key|story -> { T, y, ms: [] }
    for (const o of C.objs) {
      if (HQW.pop.has(o.u)) continue; const it = hqwItemOr(o.id), T0 = hqwTpl(o.id, 0, o.c | 0);
      if (T0.al || (lv === 0 ? T0.live : lv === 2 && hqwTiny(it))) continue;   // always-live pieces (gates, defences, helis) are never baked
      const T = lod ? hqwTpl(o.id, 1, o.c | 0) : T0, y = cl(o.y | 0, 0, 3), k = T.key + '|' + y;
      let e = groups.get(k); if (!e) groups.set(k, e = { T, y, ms: [] }); e.ms.push(hqwObjM(o, new THREE.Matrix4()));
    }
    const buckets = new Map(), col = HQW_C[0];
    for (const e of groups.values()) {
      const parent = st[e.y];
      for (const p of e.T.parts) {
        if (e.ms.length >= HQW_INST) { const mat = hqwPartMat(p, e.T.id); if (mat) parent.add(hqwIM(p.geo, mat, e.ms.map(m => new THREE.Matrix4().multiplyMatrices(m, p.mx)), p.ro)); continue; }
        let b, cc = null;
        if (p.plain || (lod && !p.mat.transparent && /^Mesh(Toon|Lambert|Basic)Material$/.test(p.mat.type))) {   // far: textures drop, colours stay
          const c = hqwSeaCol(p, e.T.id, col); if (!c) continue; cc = c.clone();
          const bk = e.y + '|' + p.mat.type + (p.glow ? 'g' : '') + p.mat.side; b = buckets.get(bk); if (!b) buckets.set(bk, b = { parent, mat: hqwVC(p.mat.type, p.glow, p.mat.side), vc: true, list: [] });
        } else {
          const mat = hqwPartMat(p, e.T.id); if (!mat) continue;
          const bk = e.y + '|' + mat.uuid; b = buckets.get(bk); if (!b) buckets.set(bk, b = { parent, mat, vc: false, list: [] });
        }
        for (const m of e.ms) b.list.push({ p, m: new THREE.Matrix4().multiplyMatrices(m, p.mx), c: cc });
      }
    }
    for (const b of buckets.values()) if (b.list.length) b.parent.add(hqwMerge(b.list, b.mat, b.vc));
    g.updateMatrixWorld(true); return { g, st };
  }
  function hqwChunkFree(C) { for (let l = 0; l < 3; l++) if (C.b[l]) { hqwDispose(C.b[l].g); C.b[l] = null; } }
  // re-sort the placed objects into chunks; chunks whose contents changed drop their bakes (rebuilt when next needed)
  function hqwSync() {
    if (HQW.sver === HQW.ver) return; HQW.sver = HQW.ver; hqwDerive();
    const by = new Map(); for (const o of hqwPlaced()) { const k = hqwCK(o); let a = by.get(k); if (!a) by.set(k, a = []); a.push(o); }
    for (const [k, C] of HQW.ch) if (!by.has(k)) { hqwChunkFree(C); HQW.ch.delete(k); }
    for (const [k, objs] of by) {
      let sig = ''; const box = new THREE.Box3(); let top = 0;
      for (const o of objs) { sig += o.u + ':' + o.id + ':' + o.x + ':' + o.z + ':' + (o.y | 0) + ':' + (o.r | 0) + ':' + (o.c | 0) + (HQW.pop.has(o.u) ? '*' : '') + ';';
        const f = hqwFoot(o), y0 = hqwBaseY(o); top = Math.max(top, y0 + Math.max(.3, f.it.h || 1) * HQC);
        box.expandByPoint(HQW_V[0].set((f.cx - f.ex) * HQC, y0, (f.cz - f.ez) * HQC)); box.expandByPoint(HQW_V[0].set((f.cx + f.ex) * HQC, top, (f.cz + f.ez) * HQC)); }
      let C = HQW.ch.get(k); if (!C) { const [cx, cz] = k.split(',').map(Number); HQW.ch.set(k, C = { k, cx, cz, objs, sig: '', b: [null, null, null], box, vis: false }); }
      C.objs = objs; C.box = box; C.ctr = box.getCenter(new THREE.Vector3()); C.rad = box.getSize(HQW_V[0]).length() / 2;
      if (C.sig !== sig) { C.sig = sig; hqwChunkFree(C); }
    }
    hqwLiveSync();
  }
  function hqwRebake() { HQW.postSig = ''; for (const C of HQW.ch.values()) { hqwChunkFree(C); C.sig = ''; } for (const [, L] of HQW.live) hqwLiveDrop(L); HQW.live.clear(); HQW.sver = -1; }

  /* ---------- live objects: doors, gates, garage doors, animated and aiming pieces (own Groups near the camera) ---------- */
  function hqwSeasonize(g) {
    const ud = g.userData || {}, gl = new Set(ud.glow || []), sn = new Set(ud.snow || []), lf = new Set(ud.leaf || []);
    g.traverse(m => { if (!m.isMesh || Array.isArray(m.material)) return; const p = { mat: m.userData.m0 || (m.userData.m0 = m.material), glow: gl.has(m), snow: sn.has(m), leaf: lf.has(m) };
      const mat = hqwPartMat(p, ud.id || ''); if (!mat) m.visible = false; else { m.visible = true; m.material = mat; } });
  }
  function hqwLiveDrop(L) { if (L.g.parent) L.g.parent.remove(L.g); }
  function hqwLiveSync() {
    const seen = new Set();
    for (const o of hqwPlaced()) {
      const T = hqwTpl(o.id, 0, o.c | 0); if (!T.live) continue; seen.add(o.u);
      let L = HQW.live.get(o.u); const sig = o.id + ':' + (o.c | 0);
      if (L && L.sig !== sig) { hqwLiveDrop(L); L = null; }
      if (!L) {
        let g = null; try { g = hqModel(o.id, 0, o.c | 0); } catch (e) {} if (!g || !g.isObject3D) g = hqwCrate();
        g.userData.id = g.userData.id || o.id; hqwSeasonize(g); const door = g.getObjectByName('door'), door2 = g.getObjectByName('door2'), it = hqwItemOr(o.id);
        L = { u: o.u, o, g, sig, ud: g.userData, door, door2, d0: door ? { p: door.position.clone(), r: door.rotation.y } : null, d2: door2 ? door2.rotation.y : 0, dk: 0, open: 0, kind: it.anim === 'garage' || /garage/.test(o.id) ? 'slide' : 'swing', head: g.userData.head || null, ph: hqwHash(o.u, 3) * 9,
          fg: it.fort === 'gate', al: !!T.al, fly: false, auto: 8 + hqwHash(o.u, 5) * 30, autoT: 0 };
        HQW.live.set(o.u, L); HQW.liveG.add(g);
      }
      L.o = o; hqwObjM(o, L.g.matrix); L.g.matrix.decompose(L.g.position, L.g.quaternion, L.g.scale); L.ck = hqwCK(o);
    }
    for (const [u, L] of HQW.live) if (!seen.has(u)) { hqwLiveDrop(L); HQW.live.delete(u); }
  }

  /* ---------- derived data, rebuilt once per change: occupancy, collisions, foundations, light pools, shadows, bulbs ---------- */
  function hqwDerive() {
    const s = hqwLandS(), n = s, half = s / 2, occ = new Uint8Array(n * n), hash = new Map(), bases = [], P = [], SH = [], XB = [], WS = [], sea = HQW.sea || hqwSea();
    HQW.bases = bases; for (const o of hqwPlaced()) { const it = hqwItem(o.id); if (it && it.cls === 'base' && !(o.y | 0)) bases.push({ f: hqwFoot(o), lift: it.lift || .25, o }); }
    const put = (b, x0, z0, x1, z1) => { for (let i = Math.floor(x0 / 40); i <= Math.floor(x1 / 40); i++) for (let j = Math.floor(z0 / 40); j <= Math.floor(z1 / 40); j++) { const k = i * 4096 + j; let a = hash.get(k); if (!a) hash.set(k, a = []); a.push(b); } };
    for (const o of hqwPlaced()) {
      const f = hqwFoot(o), it = f.it, y = o.y | 0, x = f.cx * HQC, z = f.cz * HQC, by = hqwBaseY(o), T = hqwTpl(o.id, 0, o.c | 0);
      if (!y) for (let i = Math.max(0, Math.floor(f.cx - f.ex + half)); i <= Math.min(n - 1, Math.floor(f.cx + f.ex + half)); i++) for (let j = Math.max(0, Math.floor(f.cz - f.ez + half)); j <= Math.min(n - 1, Math.floor(f.cz + f.ez + half)); j++)
        if (hqwIn(f, i - half + .5, j - half + .5, .45)) occ[j * n + i] = 1;
      const solid = !y && (it.cls === 'solid' || it.bp || it.cls === undefined) && !it.open && (it.h || 1) > .2;
      const b = { o, f, x, z, c: f.c, s: f.s, hw: f.hw * HQC, hd: f.hd * HQC, solid, base: it.cls === 'base' && !y, lift: (it.lift || .25) * HQC };
      if (solid || b.base) put(b, (f.cx - f.ex) * HQC, (f.cz - f.ez) * HQC, (f.cx + f.ex) * HQC, (f.cz + f.ez) * HQC);
      // light pools: lighting pieces in their colour variant, the model's light spot, glowing protection/seasonal pieces, pools at night
      const cols = it.cols || [], vc = cols[o.c | 0] || cols[0], L = T.ud.light;
      if (L || it.cat === 'lighting') P.push({ x, z, y: by + 1.2, s: L && L.r ? L.r * 2 : Math.max(90, (it.h || 2) * 26 + Math.max(it.w, it.d) * 20), col: (it.cat === 'lighting' && vc) || (L && L.col) || vc || '#ffd27a', k: /^neon/.test(o.id) ? 'neon' : 'night' });
      else if (it.glow) P.push({ x, z, y: by + 1.2, s: 70 + Math.max(it.w, it.d) * 24, col: vc && it.cat !== 'seasonal' ? vc : o.id.includes('jack') || o.id.includes('haunt') ? '#ff8a2a' : '#ffd88a', k: it.cat === 'protection' ? 'always' : 'night' });
      if (T.parts.some(p => p.water)) { P.push({ x, z, y: by + 2, s: Math.max(it.w, it.d) * HQC * 1.1, col: '#5fd8ff', k: 'water' }); WS.push({ x, z, y: by, hw: f.hw * HQC * .8, hd: f.hd * HQC * .8, c: f.c, s: f.s, top: T.box.max.y }); }
      if (it.bp && (it.st | 0) >= 1 && !y) {
        const d = hqDoorOf(o.u, o); if (d) P.push({ x: d.x, z: d.z, y: 1.2, s: 70 + it.w * 6, col: '#ffcf8a', k: 'win' });
        if (sea.f === 'christmas') { const hy = Math.min(T.box.max.y * .98, (it.st | 0) * HQW_SH * .95); hqwBulbs(XB, f, hy, 12); }
      }
      if (sea.f === 'christmas' && it.sub === 'wall' && (it.h || 0) >= HQ_STORY) hqwBulbs(XB, f, by + (it.h || 3) * HQC - 2, 10, true);
      if (!y && it.cls !== 'ground' && it.cls !== 'base' && it.cls !== 'hang' && !it.bp && !/^(wall|fence|door|window|garagedoor|pillar)$/.test(it.sub || '') && (it.h || 1) > .25)
        SH.push({ x, z, y: by + .6, sx: f.hw * 2.5 * HQC, sz: f.hd * 2.5 * HQC, a: f.a });
    }
    HQW.occ = occ; HQW.occN = n; HQW.chash = hash; HQW.poolsP = P; HQW.shP = SH; HQW.bulbP = XB; HQW.water = WS; HQW.nav = null; HQW.navC = new Map(); HQW.spots = null; HQW.dver++;
    hqwPosts();
  }

  /* ---------- wall posts: one post model at every wall/gate endpoint node, the tier the highest touching it ---------- */
  // endpoints = centre +- half the length along the item's axis (r 0/4: x, r 2/6: z); nodes keyed on half cells
  function hqwWallEnds(o, it, out) {
    const a = (o.r | 0) * Math.PI / 4, hw = (it.w || 2) / 2, dx = Math.cos(a) * hw, dz = -Math.sin(a) * hw, x = +o.x || 0, z = +o.z || 0;
    out[0] = x - dx; out[1] = z - dz; out[2] = x + dx; out[3] = z + dz; return out;
  }
  function hqwPostNodes(list, extra) {
    const N = new Map(), e = [0, 0, 0, 0];
    const add = (o, it) => { hqwWallEnds(o, it, e); const t = cl(it.tier | 0 || 1, 1, 5);
      for (let k = 0; k < 4; k += 2) { const key = (Math.round(e[k] * 2) + 4096) * 8192 + Math.round(e[k + 1] * 2) + 4096; let q = N.get(key);
        if (!q) N.set(key, q = { x: Math.round(e[k] * 2) / 2, z: Math.round(e[k + 1] * 2) / 2, t, r: o.r | 0, y: o.y | 0, n: 0 }); q.n++; if (t > q.t) { q.t = t; q.r = o.r | 0; } } };
    for (const o of list) { const it = hqwItem(o.id); if (it && (it.fort === 'wall' || it.fort === 'gate')) add(o, it); }
    if (extra) add(extra.o, extra.it);
    return N;
  }
  // the post template of a tier: MODELS (fwpost1..5, 93d), or a plain scrap post until that is in
  function hqwPostTpl(t) {
    const k = 'post|' + t; let T = HQW_TPL.get(k); if (T) return T;
    let g = null; try { if (typeof hqFortA === 'function') g = hqFortA('fwpost' + t, 0, 0); } catch (e) { g = null; }
    if (!g || !g.isObject3D) { const b = new GB(), h = [28, 34, 40, 48, 58][t - 1], w = [5, 6, 7, 8, 9][t - 1]; b.box(-w, 0, -w, w, h, w, ['#6b5640', '#7b6a58', '#6f6a64', '#5d6168', '#4f545c'][t - 1]); b.box(-w - 1, h - 3, -w - 1, w + 1, h, w + 1, '#3a3d44');
      g = new THREE.Group(); g.add(new THREE.Mesh(b.build(), HQW.postMat || (HQW.postMat = toon(0xffffff, { vertexColors: true })))); }
    T = hqwRead(g, k, 'fwpost' + t); HQW_TPL.set(k, T); return T;
  }
  function hqwPosts() {
    if (!HQW.sc) return; const N = hqwPostNodes(hqwPlaced()); let sig = ''; for (const q of N.values()) sig += q.x + ',' + q.z + ',' + q.t + ',' + q.y + ';';
    if (sig === HQW.postSig && HQW.postG) return; HQW.postSig = sig; HQW.fnodes = N;
    if (!HQW.postG) { HQW.postG = new THREE.Group(); HQW.postG.matrixAutoUpdate = false; HQW.sc.add(HQW.postG); }
    for (const c of HQW.postG.children.slice()) hqwDispose(c);
    const by = [[], [], [], [], []];
    for (const q of N.values()) by[q.t - 1].push(hqwObjM({ x: q.x, z: q.z, y: q.y, r: q.r }, new THREE.Matrix4()));
    for (let t = 1; t <= 5; t++) { const ms = by[t - 1]; if (!ms.length) continue; const T = hqwPostTpl(t);
      for (const p of T.parts) { const mat = hqwPartMat(p, T.id); if (!mat) continue; const im = hqwIM(p.geo, mat, ms.map(m => new THREE.Matrix4().multiplyMatrices(m, p.mx)), p.ro); im.frustumCulled = false; HQW.postG.add(im); } }
  }
  // the wall posts (test helper and 96c): [{ x, z, t }] in cells
  const hqWallPosts = () => HQW.fnodes ? [...HQW.fnodes.values()].map(q => ({ x: q.x, z: q.z, t: q.t, n: q.n })) : [];
  function hqwBulbs(XB, f, y, step, line) {
    const C = ['#ff3b3b', '#3fd06a', '#ffd23f', '#4da3ff', '#ff7ad1'], hw = f.hw * HQC, hd = f.hd * HQC;
    const edges = line ? [[-hw, 0, hw, 0]] : [[-hw, hd, hw, hd], [hw, hd, hw, -hd], [hw, -hd, -hw, -hd], [-hw, -hd, -hw, hd]];
    for (const [ax, az, bx, bz] of edges) { const len = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(len / step));
      for (let i = 0; i < m; i++) { if (XB.length >= 3000) return; const t = (i + .5) / m, lx = lp(ax, bx, t) * 1.02, lz = lp(az, bz, t) * 1.02;
        XB.push({ x: f.cx * HQC + lx * f.c + lz * f.s, z: f.cz * HQC - lx * f.s + lz * f.c, y: y - (i % 2) * 2.5, col: C[(XB.length) % C.length] }); } }
  }
  // collisions for walking (units): any solid at story 0 within r of (x, z)
  function hqwHit(x, z, r) {
    const H = HQW.chash, half = HQW.gs / 2 * HQC; if (Math.abs(x) > half - r || Math.abs(z) > half - r) return true; if (!H) return false;
    for (let i = Math.floor((x - r) / 40); i <= Math.floor((x + r) / 40); i++) for (let j = Math.floor((z - r) / 40); j <= Math.floor((z + r) / 40); j++) {
      const a = H.get(i * 4096 + j); if (!a) continue;
      for (const b of a) { if (!b.solid) continue; const dx = x - b.x, dz = z - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, qx = Math.max(Math.abs(lx) - b.hw, 0), qz = Math.max(Math.abs(lz) - b.hd, 0); if (qx * qx + qz * qz < r * r) return true; }
    }
    return false;
  }
  function hqWorldGroundY(x, z) {
    const a = HQW.chash && HQW.chash.get(Math.floor(x / 40) * 4096 + Math.floor(z / 40)); let y = 0; if (!a) return 0;
    for (const b of a) if (b.base) { const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) <= b.hw && Math.abs(dx * b.s + dz * b.c) <= b.hd) y = Math.max(y, b.lift); }
    return y;
  }
  const hqWorldBlocked = (x, z) => hqwHit(x, z, 6);

  /* ---------- navigation: A* on a half-cell grid over the land around solids (cached per change) ---------- */
  function hqwNavGrid() {
    if (HQW.nav && HQW.nav.v === HQW.dver) return HQW.nav;
    const s = HQW.gs || hqwLandS(), n = s * 2, half = s / 2, b = new Uint8Array(n * n);
    for (const o of hqwPlaced()) { if (o.y | 0) continue; const f = hqwFoot(o), it = f.it; if (!((it.cls === 'solid' || it.bp || it.cls === undefined) && !it.open && (it.h || 1) > .2)) continue;
      for (let i = Math.max(0, Math.floor((f.cx - f.ex - .3 + half) * 2)); i <= Math.min(n - 1, Math.floor((f.cx + f.ex + .3 + half) * 2)); i++)
        for (let j = Math.max(0, Math.floor((f.cz - f.ez - .3 + half) * 2)); j <= Math.min(n - 1, Math.floor((f.cz + f.ez + .3 + half) * 2)); j++) if (hqwIn(f, i / 2 - half + .25, j / 2 - half + .25, .28)) b[j * n + i] = 1; }
    for (let i = 0; i < n; i++) { b[i] = b[(n - 1) * n + i] = b[i * n] = b[i * n + n - 1] = 1; }
    return (HQW.nav = { v: HQW.dver, n, half, b, g: new Float32Array(n * n), f: new Float32Array(n * n), from: new Int32Array(n * n), st: new Uint32Array(n * n), heap: new Int32Array(n * n * 4), sn: 1 });
  }
  function hqwNear(G, i, j) {
    const n = G.n; i = cl(i, 0, n - 1); j = cl(j, 0, n - 1); if (!G.b[j * n + i]) return j * n + i;
    for (let r = 1; r < 24; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const a = i + di, c = j + dj; if (a >= 0 && c >= 0 && a < n && c < n && !G.b[c * n + a]) return c * n + a; }
    return -1;
  }
  function hqwLos(G, a, b) {
    const n = G.n, ax = a % n, az = a / n | 0, bx = b % n, bz = b / n | 0, m = Math.max(Math.abs(bx - ax), Math.abs(bz - az)) * 2;
    for (let k = 1; k < m; k++) { const t = k / m, x = Math.round(lp(ax, bx, t)), z = Math.round(lp(az, bz, t)); if (G.b[z * n + x]) return false; } return true;
  }
  function hqNav(from, to) {
    if (!from || !to) return null; const G = hqwNavGrid(), n = G.n, cell = v => Math.floor(v / HQC * 2 + G.half * 2);
    const s = hqwNear(G, cell(from[0]), cell(from[1])), e = hqwNear(G, cell(to[0]), cell(to[1])); if (s < 0 || e < 0) return null;
    const key = s + '>' + e; if (HQW.navC.has(key)) { const p = HQW.navC.get(key); return p && p.map(q => q.slice()); }
    const st = G.st, gS = G.g, fS = G.f, fr = G.from, H = G.heap, tag = G.sn += 2, ex = e % n, ez = e / n | 0; let hn = 0;
    const push = i => { let k = hn++; H[k] = i; while (k > 0) { const p = (k - 1) >> 1; if (fS[H[p]] <= fS[H[k]]) break; const t = H[p]; H[p] = H[k]; H[k] = t; k = p; } };
    const pop = () => { const r = H[0]; H[0] = H[--hn]; let k = 0; for (;;) { const l = k * 2 + 1, q = l + 1; let m = k; if (l < hn && fS[H[l]] < fS[H[m]]) m = l; if (q < hn && fS[H[q]] < fS[H[m]]) m = q; if (m === k) break; const t = H[m]; H[m] = H[k]; H[k] = t; k = m; } return r; };
    const hh = i => { const dx = Math.abs(i % n - ex), dz = Math.abs((i / n | 0) - ez); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
    st[s] = tag; gS[s] = 0; fS[s] = hh(s); fr[s] = -1; push(s); let found = false, it = 0;
    while (hn && it++ < 60000) {
      const c = pop(); if (st[c] === tag + 1) continue; st[c] = tag + 1; if (c === e) { found = true; break; }
      const cx = c % n, cz = c / n | 0;
      for (let d = 0; d < 8; d++) {
        const dx = [1, -1, 0, 0, 1, 1, -1, -1][d], dz = [0, 0, 1, -1, 1, -1, 1, -1][d], x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= n || z >= n) continue;
        const i = z * n + x; if (G.b[i] || st[i] === tag + 1) continue; if (d >= 4 && (G.b[cz * n + x] || G.b[z * n + cx])) continue;
        const g = gS[c] + (d >= 4 ? 1.414 : 1); if (st[i] === tag && g >= gS[i]) continue;
        st[i] = tag; gS[i] = g; fS[i] = g + hh(i); fr[i] = c; if (hn < H.length) push(i);
      }
    }
    let out = null;
    if (found) {
      const raw = []; for (let c = e; c >= 0; c = fr[c]) raw.push(c); raw.reverse();
      const sm = [raw[0]]; let a = 0; for (let k = 2; k < raw.length; k++) if (!hqwLos(G, raw[a], raw[k])) { sm.push(raw[k - 1]); a = k - 1; } if (raw.length > 1) sm.push(raw[raw.length - 1]);
      out = sm.slice(1).map(c => [((c % n) / 2 - G.half + .25) * HQC, (((c / n) | 0) / 2 - G.half + .25) * HQC]);
      if (out.length && !G.b[cell(to[1]) * n + cell(to[0])]) out[out.length - 1] = [to[0], to[1]];
    }
    if (HQW.navC.size > 300) HQW.navC.clear(); HQW.navC.set(key, out); return out && out.map(q => q.slice());
  }

  /* ---------- spots for residents, doors ---------- */
  const HQW_FN = { seat: 'seat', bed: 'bed', tv: 'tv', arcade: 'arcade', pool: 'pool', hoop: 'hoop', plant: 'plant', cook: 'cook', gym: 'gym', craft: 'work' };
  const HQW_FAC = { court: ['hoop'], pool: ['pool'], arcade: ['arcade'], gym: ['gym'], greenhouse: ['plant'], workshop: ['work'], garage: ['work'], restaurant: ['cook', 'table', 'seat'], theater: ['tv', 'seat'], park: ['seat'], home: ['bed'] };
  const HQW_IDK = { bench_park: ['seat'], picnic: ['seat', 'table'], gardenbed: ['plant'], flowerbed: ['plant'], x_hottub: ['pool'], x_cinema: ['tv'], x_bar: ['table', 'cook'], x_lounger: ['seat'], s_tikibar: ['table'], x_cabana: ['seat'], gazebo: ['seat'], v_foodtruck: ['cook'],
    st_fire: ['seat'], lt_barrel: ['seat'], st_garden: ['plant'], st_workshop: ['work'], st_med: ['seat'], st_storage: ['work'], st_gen: ['work'], st_radio: ['work'] };
  function hqwKinds(it) {
    const k = new Set(HQW_IDK[it.id] || []); if (it.fn && HQW_FN[it.fn]) k.add(HQW_FN[it.fn]); if (it.fac && HQW_FAC[it.fac]) for (const q of HQW_FAC[it.fac]) k.add(q);
    if (/table|desk|counter|workbench/.test(it.id) && it.cat === 'furniture') k.add('table'); if (it.bp) k.add('door'); return k;
  }
  // a point in an object's local frame (cells, +z = front) in world units
  function hqwLocal(o, lx, lz) { const a = (o.r | 0) * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); return [((+o.x || 0) + lx * c + lz * s) * HQC, ((+o.z || 0) - lx * s + lz * c) * HQC, a]; }
  function hqDoorOf(u, o) {
    o = o || hqwPlaced().find(q => q.u === u); if (!o) return null; const it = hqwItemOr(o.id), [x, z, a] = hqwLocal(o, 0, (it.d || 1) / 2 + (it.bp ? .35 : .6));
    return { x, z, a };
  }
  function hqSpots(kind) {
    if (!HQW.spots || HQW.spots.v !== HQW.dver) {
      const M = { v: HQW.dver }; HQW.spots = M; const add = (k, q) => (M[k] || (M[k] = [])).push(q);
      for (const o of hqwPlaced()) {
        const it = hqwItemOr(o.id), ks = hqwKinds(it); if (!ks.size) continue; const y = hqwBaseY(o), a = (o.r | 0) * Math.PI / 4;
        for (const k of ks) {
          if (k === 'door' || (it.bp && (it.st | 0) >= 1)) { const d = hqDoorOf(o.u, o); add(k, { x: d.x, z: d.z, y: 0, a: d.a + Math.PI, u: o.u }); continue; }
          if (k === 'seat' && (o.id === 'st_fire' || o.id === 'lt_barrel')) { const n = o.id === 'st_fire' ? 4 : 2;   // round the fire, facing it
            for (let i = 0; i < n; i++) { const an = (i + hqwHash(o.u, 7)) / n * Math.PI * 2, x = (+o.x + Math.sin(an) * 1.1) * HQC, z = (+o.z + Math.cos(an) * 1.1) * HQC; add(k, { x, z, y: 0, a: an + Math.PI, u: o.u, fire: 1 }); }
            continue; }
          if (it.bp || k === 'seat' || k === 'bed' || k === 'pool') { const n = it.bp ? Math.min(6, Math.max(1, (it.w * it.d / 12) | 0)) : (k === 'seat' && it.w >= 2 ? Math.min(3, it.w | 0) : 1);
            for (let i = 0; i < n; i++) { const lx = n > 1 ? ((i + .5) / n - .5) * (it.w || 1) * .8 : 0, lz = it.bp ? (hqwHash(o.u, i) - .5) * (it.d || 1) * .5 : 0, [x, z] = hqwLocal(o, lx, lz); add(k, { x, z, y, a, u: o.u }); }
            continue; }
          const [x, z] = hqwLocal(o, 0, (it.d || 1) / 2 + .6); add(k, { x, z, y, a: a + Math.PI, u: o.u });
        }
      }
    }
    return (HQW.spots[kind] || []).map(q => Object.assign({}, q));
  }

  /* ---------- the land: ground, boundary, next outline, debris, season dressing, the ruined city around it ---------- */
  function hqwNoise(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
    const a = hqwHash(xi, zi), b = hqwHash(xi + 1, zi), c = hqwHash(xi, zi + 1), d = hqwHash(xi + 1, zi + 1); return lp(lp(a, b, sx), lp(c, d, sx), sz);
  }
  const hqwGrassK = (x, z) => hqwNoise(x / 4 + 40, z / 4 - 13) * .65 + hqwNoise(x / 1.6, z / 1.6) * .35;   // 0 asphalt .. 1 grass (cells)
  function hqwGroundCol(x, z, out) {
    const sea = HQW.sea, g = hqwGrassK(x, z), dirt = hqwNoise(x / 3.5 - 7, z / 3.5 + 21);
    // the wasteland: cracked grey asphalt, patches of packed brown dirt, dry dead grass (a little greener in spring)
    const grass = { winter: '#9a9d88', spring: '#6e7d44', summer: '#7d7646', fall: '#8a7244' }[sea.b] || '#76744a';
    out.set('#6e6a64'); if (dirt > .5) out.lerp(HQW_C[1].set('#866c50'), cl((dirt - .5) * 3.5, 0, 1)); if (g > .6) out.lerp(HQW_C[1].set(grass), cl((g - .6) * 4, 0, .85));
    out.multiplyScalar(.92 + hqwHash(x * 7 | 0, z * 7 | 0) * .12);
    if (sea.b === 'winter') out.lerp(HQW_C[1].set('#eef3f7'), .62 + hqwNoise(x / 4, z / 4) * .3);
    return out;
  }
  // the ground grid: cells of the land between inner and outer squares (inner 0: the whole square), vertex coloured, lot texture
  function hqwLandGeo(s, inner) {
    const h = s / 2, ih = inner / 2, P = [], N = [], U = [], Cc = [], I = [], c = HQW_C[0];
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
      const x0 = i - h, z0 = j - h; if (inner && x0 >= -ih && x0 + 1 <= ih && z0 >= -ih && z0 + 1 <= ih) continue;
      const v = P.length / 3; for (const [dx, dz] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const x = x0 + dx, z = z0 + dz; P.push(x * HQC, 0, z * HQC); N.push(0, 1, 0); U.push(x / 4, -z / 4); hqwGroundCol(x, z, c); Cc.push(c.r, c.g, c.b); }
      I.push(v, v + 3, v + 2, v, v + 2, v + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeBoundingSphere(); return g;
  }
  // a thin painted strip round a square of side s cells (the boundary and the next level's outline)
  function hqwEdgeGeo(s, w, y) {
    const h = s / 2 * HQC, P = [], U = [], I = [];
    for (const [ax, az, bx, bz] of [[-h, h, h, h], [h, h, h, -h], [h, -h, -h, -h], [-h, -h, -h, h]]) {
      const ux = (bx - ax) / (2 * h), uz = (bz - az) / (2 * h), nx = -uz * w / 2, nz = ux * w / 2, v = P.length / 3, L = 2 * h / 40;
      P.push(ax - ux * w / 2 - nx, y, az - uz * w / 2 - nz, bx + ux * w / 2 - nx, y, bz + uz * w / 2 - nz, bx + ux * w / 2 + nx, y, bz + uz * w / 2 + nz, ax - ux * w / 2 + nx, y, az - uz * w / 2 + nz);
      U.push(0, 0, L, 0, L, 1, 0, 1); I.push(v, v + 1, v + 2, v, v + 2, v + 3, v, v + 2, v + 1, v, v + 3, v + 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); return g;
  }
  function hqwLandBuild() {
    const s = hqwLandS(), sea = HQW.sea, G = HQW.landG; HQW.gs = s;
    for (const c of G.children.slice()) hqwDispose(c);
    if (!HQW.groundMat) HQW.groundMat = lam(0xffffff, { vertexColors: true, map: hqwLotTex() });
    const gm = new THREE.Mesh(hqwLandGeo(s, 0), HQW.groundMat); gm.userData.own = 1; gm.renderOrder = -1; G.add(gm); HQW.groundMesh = gm;
    // outside: four big rubble-ground slabs round the plot (no overlap, so no flicker), the painted line and its posts
    const h = s / 2 * HQC, F = 7000, og = new THREE.Group(), om = HQW.outMat || (HQW.outMat = lam(0xffffff, { map: hqwLotTex() }));
    om.color.set(sea.b === 'winter' ? '#c9d0d6' : '#5f5750');
    for (const [x0, z0, x1, z1] of [[-F, -F, F, -h], [-F, h, F, F], [-F, -h, -h, h], [h, -h, F, h]]) {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, -.6, (z0 + z1) / 2), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 120, uv.getY(i) * (z1 - z0) / 120);
      const m = new THREE.Mesh(g, om); m.userData.own = 1; og.add(m);
    }
    G.add(og);
    if (!HQW.lineMat) HQW.lineMat = basic(0xffffff, { map: canvasTex(64, 16, (g, w, hh) => { g.clearRect(0, 0, w, hh); g.fillStyle = '#f2d23a'; g.fillRect(0, 3, w, 10); g.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 6; i++) g.clearRect(Math.random() * w, 3 + Math.random() * 8, 3 + Math.random() * 6, 3); }, true), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    const ln = new THREE.Mesh(hqwEdgeGeo(s, 6, .3), HQW.lineMat); ln.userData.own = 1; ln.renderOrder = 1; G.add(ln); HQW.lineMesh = ln;
    if (!HQW.postGeo) { const b = new GB(); b.box(-2.4, 0, -2.4, 2.4, 22, 2.4, '#e8792a'); b.box(-2.6, 13, -2.6, 2.6, 17, 2.6, '#f4f1ea'); b.box(-3, 22, -3, 3, 24, 3, '#3a3d44'); HQW.postGeo = b.build(); HQW.postMat = toon(0xffffff, { vertexColors: true }); }
    const pm = []; const step = Math.max(4, Math.round(s / 6));
    for (let k = -s / 2; k <= s / 2 + 1e-6; k += step) for (const [x, z] of [[k, -s / 2], [k, s / 2], [-s / 2, k], [s / 2, k]]) { if (Math.abs(x) < 2.5 && z > 0) continue; pm.push(new THREE.Matrix4().makeTranslation(x * HQC, 0, z * HQC)); }
    const posts = hqwIM(HQW.postGeo, HQW.postMat, pm); G.add(posts); HQW.postIM = posts;
    // the next level's outline (shown in the Expand view)
    const nx = HQ_LAND[hqwLandL()]; if (!HQW.nextMat) HQW.nextMat = basic(0x7ae8ff, { map: canvasTex(64, 8, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w / 2, 8); }, true), transparent: true, depthWrite: false, opacity: .8 });
    HQW.nextMesh = null; if (nx) { const m = new THREE.Mesh(hqwEdgeGeo(nx.s, 5, .5), HQW.nextMat); m.userData.own = 1; m.renderOrder = 2; m.visible = false; G.add(m); HQW.nextMesh = m; }
    HQW.debList = hqwDebrisList(); hqwRingBuild(); HQW.debV = -1; HQW.fogK = -1;
  }
  // debris: seeded per chunk (the same pieces stay when the land grows); hidden under anything placed
  const HQW_DEBK = [['crack', 3], ['weeds', 3], ['rubble', 2], ['junk', 1], ['tire', 1], ['barrel', .7], ['pallet', .7]];
  function hqwDebrisFallback(kind, v) {
    const b = new GB(), R = mulberry(kind.length * 31 + v * 7), S2 = HQW.shp || (HQW.shp = { cone: new THREE.ConeGeometry(1, 1, 4), cyl: new THREE.CylinderGeometry(1, 1, 1, 8), tor: new THREE.TorusGeometry(1, .45, 5, 10) });
    if (kind === 'rubble') for (let i = 0; i < 5; i++) { const x = (R() - .5) * 14, z = (R() - .5) * 14, w = 2 + R() * 4; b.box(x - w, 0, z - w * .7, x + w, 1 + R() * 3, z + w * .7, R() < .5 ? '#9a948a' : '#86644e'); }
    else if (kind === 'weeds') for (let i = 0; i < 6; i++) b.geo(S2.cone, M4((R() - .5) * 8, 3, (R() - .5) * 8, (R() - .5) * .5, R() * 3, (R() - .5) * .5, 1.4, 6 + R() * 5, 1.4), R() < .5 ? '#6f8a3a' : '#8a8a3a');
    else if (kind === 'tire') b.geo(S2.tor, M4(0, 2.6, 0, Math.PI / 2, 0, 0, 5, 5, 5), '#26272b');
    else if (kind === 'barrel') b.geo(S2.cyl, M4(0, 7, 0, 0, 0, 0, 5, 14, 5), v === 1 ? '#3f6e5a' : '#8e3b2c');
    else if (kind === 'pallet') { for (let i = -2; i <= 2; i++) b.box(i * 3 - 1.2, 2, -8, i * 3 + 1.2, 3, 8, '#9a7a4f'); for (const z of [-7, 0, 7]) b.box(-8, 0, z - 1, 8, 2, z + 1, '#7a5f3c'); }
    else if (kind === 'junk') { b.box(-6, 0, -4, 4, 5, 4, '#7d8590'); b.box(2, 0, 1, 8, 3, 6, '#8a5a3c'); b.geo(S2.cyl, M4(-2, 6, 0, 0, 0, Math.PI / 2, 1.2, 12, 1.2), '#5d6672'); }
    else if (kind === 'sign') { b.box(-1.2, 0, -1.2, 1.2, 34, 1.2, '#5d5248'); b.geo(new THREE.BoxGeometry(30, 16, 1.6), M4(6, 30, 0, 0, 0, -.18), '#d8d0bc'); }
    else return new THREE.Group();
    const g = new THREE.Group(); g.add(new THREE.Mesh(b.build(), HQW.vcPlain || (HQW.vcPlain = toon(0xffffff, { vertexColors: true })))); return g;
  }
  function hqwDebTpl(kind, v) {
    const k = 'deb|' + kind + '|' + v; let T = HQW_TPL.get(k); if (T) return T; let g = null;
    if (typeof hqDebris === 'function') { try { g = hqDebris(kind, v * 977 + 13); } catch (e) { console.error(e); } }
    if (!g || !g.isObject3D) g = hqwDebrisFallback(kind, v);
    T = hqwRead(g, k, k); HQW_TPL.set(k, T); return T;
  }
  function hqwDebrisList() {
    const s = HQW.gs, h = s / 2, out = [], q = hqwQ(), per = [12, 16, 20][q], c0 = Math.floor(-h / HQW_CH), c1 = Math.floor((h - 1e-6) / HQW_CH), W = HQW_DEBK.reduce((a, b) => a + b[1], 0);
    for (let cx = c0; cx <= c1; cx++) for (let cz = c0; cz <= c1; cz++) {
      const R = mulberry((cx * 7919 + cz * 104729) ^ 0x5bd1);
      for (let i = 0; i < per; i++) {
        const x = cx * HQW_CH + R() * HQW_CH, z = cz * HQW_CH + R() * HQW_CH; let w = R() * W, k = HQW_DEBK[0][0]; for (const [kk, ww] of HQW_DEBK) { if ((w -= ww) <= 0) { k = kk; break; } }
        const v = R() * 3 | 0, a = R() * Math.PI * 2, sc = .8 + R() * .45; if (Math.abs(x) > h - .7 || Math.abs(z) > h - .7) continue; out.push({ k, v, x, z, a, sc });
      }
    }
    out.push({ k: 'sign', v: 0, x: -h + 1.6, z: h - 1.4, a: .35, sc: 1 });
    return out;
  }
  const hqwOcc = (x, z) => { const n = HQW.occN, h = HQW.gs / 2, i = Math.floor(x + h), j = Math.floor(z + h); return !HQW.occ || i < 0 || j < 0 || i >= n || j >= n ? 0 : HQW.occ[j * n + i]; };
  function hqwDebrisBuild() {
    if (HQW.debV === HQW.dver + ':' + HQW.gs + HQW.seaK) return; HQW.debV = HQW.dver + ':' + HQW.gs + HQW.seaK;
    for (const c of HQW.debG.children.slice()) hqwDispose(c);
    const by = new Map();
    for (const d of HQW.debList || []) { if (hqwOcc(d.x, d.z)) continue; if (HQW.show && HQW.show.s0 && (Math.abs(d.x) > HQW.show.s0 / 2 || Math.abs(d.z) > HQW.show.s0 / 2)) continue;
      const T = hqwDebTpl(d.k, d.v); let a = by.get(T); if (!a) by.set(T, a = []); a.push(new THREE.Matrix4().compose(HQW_V[0].set(d.x * HQC, 0, d.z * HQC), HQW_Q.setFromAxisAngle(HQW_V[1].set(0, 1, 0), d.a), HQW_V[2].set(d.sc, d.sc, d.sc))); }
    for (const [T, ms] of by) for (const p of T.parts) { const mat = hqwPartMat(p, T.id); if (mat) HQW.debG.add(hqwIM(p.geo, mat, ms.map(m => new THREE.Matrix4().multiplyMatrices(m, p.mx)), p.ro)); }
    // the season on the open ground: spring flowers, summer dry tufts, fall leaf drifts, winter snow mounds (on grassy spots only)
    const sea = HQW.sea, h = HQW.gs / 2, R = mulberry(7 + HQW.gs), dm = [], dc = [], n = [80, 160, 260][hqwQ()] * HQW.gs / 40;
    const cols = { spring: ['#ff7ab0', '#ffd23f', '#ffffff', '#b07aff', '#ff5a4a'], summer: ['#c9b45a', '#a8a050'], fall: ['#d8702a', '#c84a2a', '#e0a030'], winter: ['#f6f9fc', '#e8eef4'] }[sea.b];
    for (let i = 0; i < n && cols; i++) { const x = (R() - .5) * (h * 2 - 1), z = (R() - .5) * (h * 2 - 1); if (hqwGrassK(x, z) < .5 || hqwOcc(x, z)) continue;
      const big = sea.b === 'fall' || sea.b === 'winter', s = big ? 6 + R() * 6 : 1.8 + R(); dm.push(new THREE.Matrix4().compose(HQW_V[0].set(x * HQC, big ? -.5 : 2.2, z * HQC), HQW_Q.setFromAxisAngle(HQW_V[1].set(0, 1, 0), R() * 6), HQW_V[2].set(s, big ? 2.2 : s, s * (big ? .8 : 1)))); dc.push(cols[i % cols.length]); }
    if (dm.length) { const m = hqwIM(HQW.icoGeo || (HQW.icoGeo = new THREE.IcosahedronGeometry(1, 0)), HQW.decoMat || (HQW.decoMat = toon(0xffffff)), dm); for (let i = 0; i < dc.length; i++) m.setColorAt(i, HQW_C[0].set(dc[i])); HQW.debG.add(m); }
  }
  // the dead city round the plot: instanced ruins (with a few lit windows at night), wrecks, rubble mounds and smoke
  function hqwRingBuild() {
    const G = HQW.ringG; for (const c of G.children.slice()) hqwDispose(c);
    const h = HQW.gs / 2 * HQC, R = mulberry(77), sea = HQW.sea, win = sea.b === 'winter';
    if (!HQW.boxGeo) HQW.boxGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0);
    if (!HQW.ruinMat) HQW.ruinMat = lam(0xffffff, { map: hqwRuinTex(false), emissiveMap: hqwRuinTex(true), emissive: 0xffffff, emissiveIntensity: 0 });
    const ring = (lo, hi) => { const d = lo + R() * (hi - lo), side = R() * 4 | 0, t = (R() - .5) * 2 * (h + d), q = h + d; return side === 0 ? [t, -q] : side === 1 ? [t, q] : side === 2 ? [-q, t] : [q, t]; };
    const ms = [], cs = [], RC = ['#8a8178', '#7d7f86', '#93877a', '#6f7378', '#8c7c6c', '#7a6a5e'];
    for (let i = 0; i < 150; i++) {
      const [x, z] = ring(320, 1900), w = 110 + R() * 230, d = 90 + R() * 200, hh = 70 + R() * 360, a = Math.round(R() * 4) * Math.PI / 2 + (R() - .5) * .1;
      ms.push(new THREE.Matrix4().compose(HQW_V[0].set(x, -2, z), HQW_Q.setFromAxisAngle(HQW_V[1].set(0, 1, 0), a), HQW_V[2].set(w, hh, d))); cs.push(RC[i % RC.length]);
      if (R() < .65) { const w2 = w * (.3 + R() * .4); HQW_V[3].set(-w / 2 + w2 / 2, 0, (R() - .5) * d * .3).applyAxisAngle(HQW_V[1], a);
        ms.push(new THREE.Matrix4().compose(HQW_V[0].set(x + HQW_V[3].x, hh - 6, z + HQW_V[3].z), HQW_Q.setFromEuler(new THREE.Euler((R() - .5) * .5, a, (R() - .5) * .6)), HQW_V[2].set(w2, 20 + R() * 70, d * (.4 + R() * .4)))); cs.push(RC[(i + 2) % RC.length]); }
    }
    const ru = hqwIM(HQW.boxGeo, HQW.ruinMat, ms); cs.forEach((c, i) => ru.setColorAt(i, HQW_C[0].set(c).lerp(HQW_C[1].set('#eef3f7'), win ? .25 : 0))); G.add(ru);
    // wrecks and rubble in the near ruins
    if (!HQW.carGeo) { const b = new GB(); b.box(-22, 4, -10, 22, 14, 10, '#ffffff'); b.box(-12, 14, -9, 10, 23, 9, '#ffffff'); b.box(-11, 15, -9.4, 9, 21.5, 9.4, '#30343c'); for (const x of [-14, 14]) for (const z of [-10.5, 7.5]) b.box(x - 4, 0, z, x + 4, 8, z + 3, '#1d1e22'); HQW.carGeo = b.build(); HQW.carMat = toon(0xffffff, { vertexColors: true }); }
    const wm = [], wc = []; for (let i = 0; i < 46; i++) { const [x, z] = ring(50, 420); wm.push(new THREE.Matrix4().compose(HQW_V[0].set(x, 0, z), HQW_Q.setFromEuler(new THREE.Euler((R() - .5) * .12, R() * 6.3, (R() - .5) * (R() < .15 ? 3 : .14))), HQW_V[2].set(1, 1, 1))); wc.push(['#5a4636', '#6b5848', '#4a4a50', '#7a4a32', '#55605a'][i % 5]); }
    const wr = hqwIM(HQW.carGeo, HQW.carMat, wm); wc.forEach((c, i) => wr.setColorAt(i, HQW_C[0].set(c))); G.add(wr);
    const rm = [], rc = []; for (let i = 0; i < 130; i++) { const [x, z] = ring(40, 800), s = 9 + R() * 20; rm.push(new THREE.Matrix4().compose(HQW_V[0].set(x, -2, z), HQW_Q.setFromEuler(new THREE.Euler(0, R() * 6, 0)), HQW_V[2].set(s, s * (.3 + R() * .25), s * (.6 + R() * .5)))); rc.push(win ? '#d8e0e8' : ['#6e675f', '#5e554c', '#7a7064', '#6a5a4a'][i % 4]); }
    const rb = hqwIM(HQW.icoGeo || (HQW.icoGeo = new THREE.IcosahedronGeometry(1, 0)), HQW.decoMat || (HQW.decoMat = toon(0xffffff)), rm); rc.forEach((c, i) => rb.setColorAt(i, HQW_C[0].set(c))); G.add(rb);
    // smoke from the dead city: a few soft columns far out
    if (!HQW.smokeMat) HQW.smokeMat = new THREE.SpriteMaterial({ map: canvasTex(64, 128, (g, w, hh) => { for (let i = 0; i < 9; i++) { const y = hh - i * 13 - 12, r = 10 + i * 2.6, q = g.createRadialGradient(w / 2 + Math.sin(i) * 6, y, 1, w / 2 + Math.sin(i) * 6, y, r); q.addColorStop(0, 'rgba(70,64,60,.5)'); q.addColorStop(1, 'rgba(70,64,60,0)'); g.fillStyle = q; g.fillRect(0, 0, w, hh); } }), transparent: true, depthWrite: false, opacity: .7 });
    for (let i = 0; i < 4; i++) { const sp = new THREE.Sprite(HQW.smokeMat), [x, z] = ring(900, 1700); sp.position.set(x, 260, z); sp.scale.set(260, 520, 1); G.add(sp); }
  }

  /* ---------- light pools, shadows, bulbs, sparkles (instanced, one draw call each) ---------- */
  const HQW_MAXP = 2400, HQW_MAXS = 1800, HQW_MAXB = 3000, HQW_MAXQ = 320, HQW_MAXD = 80, HQW_MAXK = 160;
  function hqwInstanced() {
    const mk = (geo, mat, n, order, colored) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.renderOrder = order; if (colored) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); HQW.sc.add(m); return m; };
    const pl = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    HQW.glow = mk(pl, basic(0xffffff, Object.assign({ map: X.glowTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, add)), HQW_MAXP, 3, true);
    HQW.shad = mk(pl, basic(0xffffff, { map: X.shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), HQW_MAXS, 1);
    HQW.bulb = mk(new THREE.SphereGeometry(1.6, 6, 4), basic(0xffffff), HQW_MAXB, 2, true);
    HQW.pt = mk(new THREE.BoxGeometry(1, 1, 1), basic(0xffffff), HQW_MAXQ, 4, true);
    HQW.dust = mk(new THREE.PlaneGeometry(1, 1), basic(0xffffff, { map: X.glowTex, transparent: true, depthWrite: false, opacity: 1 }), HQW_MAXD, 5, true);
    HQW.spark = mk(new THREE.PlaneGeometry(1, 1), basic(0xffffff, add), HQW_MAXK, 4, false);
    const sp = new Float32Array(900), R = mulberry(5);
    for (let i = 0; i < 300; i++) { const a = R() * Math.PI * 2, e = .12 + R() * 1.3; sp[i * 3] = Math.cos(a) * Math.cos(e) * 5000; sp[i * 3 + 1] = Math.sin(e) * 5000; sp[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 5000; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    HQW.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); HQW.stars.frustumCulled = false; HQW.sc.add(HQW.stars);
  }
  // the static instances after a change: pools (+ intro caches, Halloween pumpkins), blob shadows, Christmas bulbs
  function hqwPoolsUp() {
    if (HQW.poolV === HQW.dver + HQW.cacheK + HQW.seaK) return; HQW.poolV = HQW.dver + HQW.cacheK + HQW.seaK;
    const P = HQW.poolsAll = (HQW.poolsP || []).concat(HQW.cachePools || [], HQW.festPools || []), m = HQW.glow, M = HQW_M[0], up = HQW_V[1].set(0, 1, 0);
    const n = Math.min(P.length, HQW_MAXP); for (let i = 0; i < n; i++) { const p = P[i]; HQW_Q.identity(); M.compose(HQW_V[0].set(p.x, p.y, p.z), HQW_Q, HQW_V[2].set(p.s, 1, p.s)); m.setMatrixAt(i, M); }
    m.count = n; m.instanceMatrix.needsUpdate = true; HQW.nf = -1;
    const S0 = HQW.shP || []; HQW.shN = Math.min(S0.length, HQW_MAXS - 60);
    for (let i = 0; i < HQW.shN; i++) { const s = S0[i]; HQW_Q.setFromAxisAngle(up, s.a || 0); M.compose(HQW_V[0].set(s.x, s.y, s.z), HQW_Q, HQW_V[2].set(s.sx, 1, s.sz)); HQW.shad.setMatrixAt(i, M); }
    const B = HQW.bulbP || [], bn = Math.min(B.length, HQW_MAXB); HQW_Q.identity();
    for (let i = 0; i < bn; i++) { const b = B[i]; M.compose(HQW_V[0].set(b.x, b.y, b.z), HQW_Q, HQW_V[2].set(1, 1, 1)); HQW.bulb.setMatrixAt(i, M); HQW.bulb.setColorAt(i, HQW_C[0].set(b.col)); }
    HQW.bulb.count = bn; HQW.bulb.instanceMatrix.needsUpdate = true; if (HQW.bulb.instanceColor) HQW.bulb.instanceColor.needsUpdate = true;
  }
  // festival pieces the world puts out itself: two jack-o'-lanterns at the gate in October
  function hqwFest() {
    const G = HQW.festG, sea = HQW.sea, k = sea.f + HQW.gs + ':' + HQW.dver; if (HQW.festK === k) return; HQW.festK = k;
    for (const c of G.children.slice()) G.remove(c); HQW.festPools = []; HQW.poolV = '';
    if (sea.f !== 'halloween') return; const h = HQW.gs / 2;
    for (const x of [-2.4, 2.4]) { const z = h - .9; if (hqwOcc(x, z)) continue; let m = null; try { m = hqModel(typeof HQ_FBY !== 'undefined' && HQ_FBY.jack_lantern ? 'jack_lantern' : 's_pumpkins', 0, 0); } catch (e) {} if (!m) continue;
      m.position.set(x * HQC, 0, z * HQC); m.rotation.y = x < 0 ? .4 : -.4; G.add(m); HQW.festPools.push({ x: x * HQC, z: z * HQC, y: 1.2, s: 90, col: '#ff8a2a', k: 'always' }); }
  }

  /* ---------- time of day, sky, seasons ---------- */
  function hqwHour() {
    if (HQW.th !== null && HQW.th !== undefined) return HQW.th; const t = (hqwSave().set || {}).time; if (typeof t === 'number' && isFinite(t)) return ((t % 24) + 24) % 24;
    const d = new Date(); return d.getHours() + d.getMinutes() / 60;
  }
  function hqwNight(h) { if (h >= 6.5 && h <= 19) return 0; if (h >= 20 || h <= 5.5) return 1; return h > 12 ? h - 19 : 6.5 - h; }
  const HQW_SKY = { winter: '#c4cad0', spring: '#b4c0b0', summer: '#c4bc9e', fall: '#c2ac8c' };
  function hqwLight() {
    const h = hqwHour(), nf = hqwNight(h), sea = HQW.sea, hw = sea.f === 'halloween', key = HQW.seaK + (h * 10 | 0);
    if (key !== HQW.lkey || Math.abs(nf - HQW.nf) > .005) {
      HQW.lkey = key; HQW.nf = nf;
      const sky = HQW.sky.set(HQW_SKY[sea.b] || '#b8c4cc'); if (hw) sky.lerp(HQW_C[1].set('#b08a9a'), .35); sky.lerp(HQW_C[1].set(hw ? '#2a1838' : '#17141a'), nf * .92);
      const dusk = Math.max(0, 1 - Math.abs(h - 18.6) / 1.4) + Math.max(0, 1 - Math.abs(h - 6.4) / 1.2); if (dusk > 0) sky.lerp(HQW_C[1].set('#d88a5a'), dusk * .35);
      HQW.sc.background.copy(sky); HQW.sc.fog.color.copy(sky).lerp(HQW_C[1].set(hw ? '#3a1a40' : '#4a2a18'), nf * .4);
      if (sea.b === 'winter') HQW.sc.fog.color.lerp(HQW_C[1].set('#dbe6f2'), (1 - nf) * .25);
      HQW.hemi.color.set(nf > .5 ? 0x8a90b8 : sea.b === 'winter' ? 0xe6eefa : 0xf2ead8); HQW.hemi.groundColor.set(sea.b === 'winter' ? 0xa8aeb4 : 0x8a8272).lerp(HQW_C[1].set(0x403040), nf);
      HQW.hemi.intensity = lp(sea.b === 'summer' ? .74 : sea.b === 'winter' ? .66 : .68, .34, nf);
      const a = (h - 6) / 12 * Math.PI; HQW.sun.position.set(-Math.cos(a) * 700, Math.max(120, Math.sin(a) * 800), 420);
      HQW.sun.color.set(nf > .5 ? 0x9ab0ff : { summer: 0xfff0cc, winter: 0xe2e8f0, fall: 0xf6d2a2, spring: 0xf4ecd6 }[sea.b]); if (dusk > 0 && nf < .5) HQW.sun.color.lerp(HQW_C[1].set(0xff9a5a), dusk * .5);
      HQW.sun.intensity = lp(sea.b === 'summer' ? 1 : sea.b === 'winter' ? .6 : .76, .16, nf);
      HQW.uGlow.value = .12 + nf * .95; if (typeof hqGlow === 'function') hqwCall(hqGlow, .75 + nf * .45); if (HQW.ruinMat) HQW.ruinMat.emissiveIntensity = nf * .9;
      HQW.stars.material.opacity = cl((nf - .3) * 1.4, 0, 1); HQW.stars.visible = HQW.stars.material.opacity > 0;
      HQW.bulb.material.color.setScalar(.45 + nf * .55);
    }
    // the pools: lamps and windows at night, neon and protection lights always (stronger at night), pools glow, gem caches pulse
    const P = HQW.poolsAll || [], m = HQW.glow, c = HQW_C[0], fl = HQW.t;
    if (HQW.poolT === HQW.poolV + (nf * 50 | 0) && !HQW.cachePools.length) return; HQW.poolT = HQW.poolV + (nf * 50 | 0);
    for (let i = 0; i < m.count; i++) {
      const p = P[i]; let k = 0;
      if (p.k === 'night') k = nf; else if (p.k === 'win') k = nf * .55; else if (p.k === 'neon') k = .2 + nf * .8; else if (p.k === 'always') k = .3 + nf * .7; else if (p.k === 'water') k = nf * .7; else if (p.k === 'cache') k = .55 + Math.sin(fl * 4 + i) * .2;
      m.setColorAt(i, c.set(p.col).multiplyScalar(k * .85));
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  // snow, rain, leaves, ash and dust: a box of bits that follows the camera target
  function hqwParticles() {
    const m = HQW.pt, sea = HQW.sea, q = hqwQ(), n = [70, 150, 240][q], C2 = HQW.cv, t = HQW.t, nf = HQW.nf;
    const rain = sea.b === 'spring' && Math.floor(Date.now() / 90000) % 5 === 0, kind = sea.b === 'winter' ? 'snow' : rain ? 'rain' : sea.b === 'fall' ? 'leaf' : sea.b === 'spring' ? 'petal' : 'ash';
    const M = HQW_M[1], E = HQW.eu || (HQW.eu = new THREE.Euler()), Q = HQW_Q, V = HQW_V[3], Sv = HQW_V[4], c = HQW_C[0];
    const W = 1100, D = 900, top = 300, sp = { snow: 26, rain: 420, petal: 22, leaf: 30, ash: 9 }[kind], cnt = kind === 'ash' ? n / 2 | 0 : n;
    for (let i = 0; i < cnt; i++) {
      const h1 = hqwHash(i, 7), h2 = hqwHash(i, 19), h3 = hqwHash(i, 31), sway = Math.sin(t * (.6 + h1) + i) * (kind === 'rain' ? 0 : 18);
      const x = C2.x + ((h1 * W + t * (kind === 'leaf' ? 22 : kind === 'petal' ? 14 : kind === 'ash' ? 12 : 4) + sway) % W + W) % W - W / 2, z = C2.z + ((h2 * D + sway * .5) % D + D) % D - D / 2;
      const y = top - ((t * sp * (.7 + h3 * .6) + h3 * top) % top);
      E.set(t * (1 + h1) + i, t * (1.3 + h2), 0); Q.setFromEuler(E);
      if (kind === 'snow') Sv.set(2.4, 2.4, 2.4); else if (kind === 'rain') { Sv.set(.7, 16, .7); Q.identity(); } else if (kind === 'petal') Sv.set(3, .5, 2.2); else if (kind === 'leaf') Sv.set(4.4, .5, 3.2); else Sv.set(1.9, .5, 1.5);
      M.compose(V.set(x, y, z), Q, Sv); m.setMatrixAt(i, M);
      m.setColorAt(i, c.set(kind === 'snow' ? '#ffffff' : kind === 'rain' ? '#b8d4f0' : kind === 'petal' ? (i % 3 ? '#ffc0da' : '#ffffff') : kind === 'leaf' ? ['#e0762a', '#c8402a', '#e8b030'][i % 3] : (nf > .5 && i % 4 === 0 ? '#ff9a4a' : i % 2 ? '#8a8580' : '#b4aea6')));
    }
    m.count = cnt; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  // summer days: glints on the water of pools and fountains
  function hqwSparkles() {
    const W = HQW.water || [], m = HQW.spark, on = HQW.sea.b === 'summer' && HQW.nf < .4 && hqwQ() > 0; let n = 0;
    if (on) { const cam = HQW.cam.quaternion, t = HQW.t;
      for (let w = 0; w < W.length && n < HQW_MAXK; w++) { const p = W[w]; for (let k = 0; k < 6 && n < HQW_MAXK; k++) {
        const ph = t * 2.2 + hqwHash(w, k) * 9, s = Math.max(0, Math.sin(ph)) ** 6 * 7; if (s < .3) continue; const lx = (hqwHash(w * 3 + Math.floor(ph / 6.28), k) - .5) * 2 * p.hw, lz = (hqwHash(k, w * 5 + Math.floor(ph / 6.28)) - .5) * 2 * p.hd;
        HQW_M[1].compose(HQW_V[3].set(p.x + lx * p.c + lz * p.s, p.y + Math.min(p.top, 30) * .3 + 2, p.z - lx * p.s + lz * p.c), cam, HQW_V[4].set(s, s, s)); m.setMatrixAt(n++, HQW_M[1]); } } }
    m.count = n; if (n) m.instanceMatrix.needsUpdate = true;
  }
  // Christmas bulbs twinkle
  function hqwTwinkle() {
    const b = HQW.bulb; if (!b.count || (HQW.twT = (HQW.twT || 0) + 1) % 20) return; const B = HQW.bulbP, k = (HQW.twT / 20) | 0;
    for (let i = 0; i < b.count; i++) b.setColorAt(i, HQW_C[0].set(B[i].col).multiplyScalar((i + k) % 5 === 0 ? .35 : 1));
    b.instanceColor.needsUpdate = true;
  }
  function hqwSeaCheck(force) {
    if (!force && (HQW.seaT = (HQW.seaT || 0) - 1) > 0) return; HQW.seaT = 300;
    const s = hqwSea(), k = s.b + s.f; if (k === HQW.seaK && !force) return; HQW.sea = s; hqwLeafTint();
    if (k !== HQW.seaK) { HQW.seaK = k; if (HQW.on) { hqwRebake(); hqwLandBuild(); HQW.ver++; HQW.lkey = ''; } }
  }

  /* ---------- per frame: chunk culling and lod, live objects, doors ---------- */
  // each chunk picks a level: 0 near the camera target (live pieces as Groups), 1 in the middle distance (lod 0, live pieces baked
  // still), 2 far (lod 1, no tiny pieces). Bakes are made when first needed (a few per frame) and kept until the chunk changes.
  function hqwChunks() {
    const cam = HQW.cam, fr = HQW.frus || (HQW.frus = new THREE.Frustum()), q = hqwQ(), L0 = [700, 950, 1200][q], RL = [120, 180, 260][q], story = hqwStory(), cp = cam.position, cv = HQW.cv;
    fr.setFromProjectionMatrix(HQW_M[2].multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let built = 0, vis = 0; const need = HQW.buildAll ? 1e9 : 3;
    for (const C of HQW.ch.values()) {
      const v = fr.intersectsBox(C.box); C.vis = v;
      const d = C.ctr.distanceTo(cp) - C.rad * .5, dt = Math.hypot(C.ctr.x - cv.x, C.ctr.z - cv.z) - C.rad * .5, h = C.lv === undefined ? 0 : 50;
      let lv = d > L0 + (C.lv === 2 ? -h : h) ? 2 : dt < RL + (C.lv === 0 ? h : -h) ? 0 : 1; C.lv = lv;
      if (!v) { for (let l = 0; l < 3; l++) if (C.b[l]) C.b[l].g.visible = false; C.near = false; continue; }
      vis++;
      let B = C.b[lv]; if (!B && built < need) { B = C.b[lv] = hqwBake(C, lv); HQW.objG.add(B.g); built++; }
      if (!B) for (const k of [1, 2, 0]) if (C.b[k]) { B = C.b[k]; lv = k; break; }   // not built yet this frame: show another level meanwhile
      C.near = lv === 0; const u = C.used || (C.used = [0, 0, 0]); u[lv] = HQW.t;
      for (let l = 0; l < 3; l++) if (C.b[l]) { C.b[l].g.visible = l === lv; if (l !== lv && HQW.t - u[l] > 25) { hqwDispose(C.b[l].g); C.b[l] = null; } }   // free bakes not used for a while
      if (B) for (let y = 0; y < 4; y++) B.st[y].visible = y <= story;
    }
    HQW.buildAll = false; HQW.info.visible = vis;
  }
  const hqwStory = () => hqwHQ().mode === 'build' ? cl(HQW.story | 0, 0, 3) : 3;
  function hqwLiveFrame(dt) {
    const t = HQW.t, story = hqwStory(), near = (HQW.dt2 = (HQW.dt2 || 0) - dt) <= 0; if (near) HQW.dt2 = .2;
    const ppl = near && typeof hqLifePeople === 'function' ? hqwCall(hqLifePeople) || [] : null;
    for (const L of HQW.live.values()) {
      const C = HQW.ch.get(L.ck), on = (L.fly || !!(C && C.vis && (C.near || L.al))) && (L.o.y | 0) <= story && !HQW.pop.has(L.u); L.g.visible = on;
      if (L.fg) hqwGateAuto(L, dt);   // fortress gates also open on their own now and then (and the defence event holds them shut)
      if (!on) continue;
      // doors, gates and garage doors open for the avatar and residents. 93b models: userData.open(k) and anim(t, { open });
      // 93c gates: userData.open = 0/1 and anim(t, g) eases it; anything else: the 'door' child swings or slides here
      const ud = L.ud;
      if (L.door || ud.door) {
        if (ppl) { const p = L.g.position; let o = Math.hypot(hqAvatar.x - p.x, hqAvatar.z - p.z) < 46; for (let i = 0; !o && i < ppl.length; i++) { const q = ppl[i]; o = !q.inside && Math.hypot(q.x - p.x, q.z - p.z) < 42; } L.near = o ? 1 : 0; }
        L.want = L.fg ? hqwGateWant(L) : L.near || 0;
        L.g.open = L.want || 0; if (typeof ud.open !== 'function') ud.open = L.g.open;
        if ((!ud.anim || L.fg) && L.door) L.open = lp(L.open, L.want || 0, Math.min(1, dt * (L.fg ? 2.6 : 5)));
      }
      if (ud.anim) try { ud.anim(t, L.g); } catch (e) { console.error(e); ud.anim = null; }
      // the world swings the leaves itself (after the model's anim, so it wins): 'door' and the second leaf 'door2' of a double gate
      if (L.door && (!ud.anim || L.fg)) { const D = L.door, k = L.open, wb = L.wob ? Math.sin(t * 17 + L.ph) * .09 * L.wob : 0;
        if (L.kind === 'slide') { D.position.y = L.d0.p.y + k * (HQW_SH * .78); D.scale.y = 1 - k * .5; } else { D.rotation.y = L.d0.r + k * 1.5 + wb; if (L.door2) L.door2.rotation.y = L.d2 - k * 1.5 - wb; } }
      if (ud.spin) for (const q of ud.spin) q.rotation.y += dt * 1.6;
    }
  }

  // a fortress gate: open for people near it, now and then on its own (someone heading out), held shut during a defence event
  // unless breached (then it hangs open and wobbles: L.wob)
  function hqwGateAuto(L, dt) {
    if (L.autoT > 0) L.autoT -= dt; else if ((L.auto -= dt) <= 0) { L.auto = 18 + Math.random() * 40; L.autoT = 3 + Math.random() * 3; }
  }
  function hqwGateWant(L) {
    const ev = typeof hqFortGate === 'function' ? hqFortGate(L.u) : -1;   // the defence event (96c): -1 none, 0 shut, else breached
    if (ev >= 0) { L.wob = ev > 0 ? 1 : 0; return ev > 0 ? .55 : 0; }
    L.wob = 0; return L.near || L.autoT > 0 ? 1 : 0;
  }

  /* ---------- the avatar, the intro gem caches, the prompt when you walk up to things ---------- */
  function hqwLookAv() {
    const L = typeof playerLook === 'function' ? hqwCall(playerLook) || {} : {}; let hat = null;
    try { const h = S && S.cos && S.cos.eq && COSBY[S.cos.eq.hat]; if (h && h.d && h.d.p && h.d.p.length) hat = h.d.p[0][7] || null; } catch (e) {}
    return { skin: L.skin || '#e8b48a', hair: L.hair || '#2b1d14', hairStyle: 'short', top: L.shirt || '#e0453a', legs: L.pants || '#2e3a59', shoes: '#2a2b30', hat, role: 'player' };
  }
  function hqwFallbackPerson(look) {
    const g = new THREE.Group(), mk = (w, h, d, c, y, x = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toon(c)); m.position.set(x, y, 0); g.add(m); return m; };
    const lg = [mk(5, 14, 5, look.legs, 7, -3), mk(5, 14, 5, look.legs, 7, 3)]; mk(12, 14, 8, look.top, 21); mk(10, 10, 10, look.skin, 33); mk(10.6, 3.5, 10.6, look.hair, 38.5);
    return { g, pose(a, t) { const s = a === 'walk' || a === 'run' ? Math.sin(t * (a === 'run' ? 15 : 10)) * .55 : 0; lg[0].rotation.x = s; lg[1].rotation.x = -s; } };
  }
  function hqwAvLook() {
    const look = hqwLookAv(), k = JSON.stringify(look); if (HQW.av && HQW.avk === k) return; HQW.avk = k;
    if (HQW.av) HQW.sc.remove(HQW.av.g);
    const p = typeof hqPerson === 'function' ? hqwCall(hqPerson, look) : null; HQW.av = p && p.g ? p : hqwFallbackPerson(look); HQW.sc.add(HQW.av.g);
  }
  function hqwSpawn() {
    const A = hqAvatar, h = HQW.gs / 2; A.x = 0; A.z = (h - 1.2) * HQC; A.a = Math.PI; HQW.path = null;
    if (hqwHit(A.x, A.z, 7)) hqwUnstick();
  }
  function hqwUnstick() {
    const A = hqAvatar; for (let r = 1; r < 60; r++) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = A.x + Math.cos(a) * r * 10, z = A.z + Math.sin(a) * r * 10; if (!hqwHit(x, z, 7)) { A.x = x; A.z = z; return; } }
  }
  function hqwInputVec() {
    const yaw = HQW.cv.yaw, F = [Math.cos(yaw), Math.sin(yaw)], Rv = [-F[1], F[0]], kd2 = (...c) => c.some(k => HQW.keys.has(k)) ? 1 : 0;
    let sx = kd2('KeyD', 'ArrowRight') - kd2('KeyA', 'ArrowLeft'), sy = kd2('KeyS', 'ArrowDown') - kd2('KeyW', 'ArrowUp'); const st = HQW.stick;
    if (st && st.on) { const dx = (st.x - st.sx) / 64, dy = (st.y - st.sy) / 64, l = Math.hypot(dx, dy); if (l > .14) { const k = Math.min(1, l) / l; sx = dx * k; sy = dy * k; } }
    const m = Math.min(1, Math.hypot(sx, sy)); if (m < .05) return null;
    const mx = sx * Rv[0] - sy * F[0], mz = sx * Rv[1] - sy * F[1], l = Math.hypot(mx, mz) || 1; return { x: mx / l, z: mz / l, m };
  }
  function hqwMove(dt) {
    const A = hqAvatar; let v = hqwInputVec();
    if (v) { HQW.path = null; HQW.focus = null; HQW.goal = null; }
    else if (HQW.path && HQW.path.length) { const [px, pz] = HQW.path[0], dx = px - A.x, dz = pz - A.z, d = Math.hypot(dx, dz); if (d < 7) { HQW.path.shift(); if (!HQW.path.length) { HQW.path = null; hqwArrive(); } } else v = { x: dx / d, z: dz / d, m: .8 }; }
    if (v) {
      const sp = (v.m > .88 ? 175 : 120) * Math.max(.35, v.m), nx = A.x + v.x * sp * dt, nz = A.z + v.z * sp * dt;
      if (!hqwHit(nx, nz, 6.5)) { A.x = nx; A.z = nz; HQW.stuck = 0; } else if (!hqwHit(nx, A.z, 6.5)) A.x = nx; else if (!hqwHit(A.x, nz, 6.5)) A.z = nz; else if (HQW.path && (HQW.stuck = (HQW.stuck || 0) + dt) > .7) HQW.path = null;
      A.a += angD(A.a, Math.atan2(v.x, v.z)) * Math.min(1, dt * 12); A.anim = v.m > .88 ? 'run' : 'walk';
    } else A.anim = 'idle';
    A.y = lp(A.y, hqWorldGroundY(A.x, A.z), Math.min(1, dt * 14));
    for (const c of HQW.caches || []) if (!c.got && Math.hypot(c.x * HQC - A.x, c.z * HQC - A.z) < 20) { c.got = true; hqwCall(typeof hqIntroPick === 'function' ? hqIntroPick : null, c.key); HQW.cacheT = 0; }
  }
  function hqwArrive() { const g = HQW.goal; HQW.goal = null; if (g && g.u !== undefined && typeof hqUse === 'function' && typeof hqUseLabel === 'function' && hqwCall(hqUseLabel, g.u)) hqwCall(hqUse, g.u); }
  // the gem caches of the intro mission: spinning red gems with a glow, picked up by walking over them
  function hqwCaches(dt) {
    if ((HQW.cacheT = (HQW.cacheT || 0) - dt) <= 0) {
      HQW.cacheT = .5; const L = typeof hqIntroCaches === 'function' ? hqwCall(hqIntroCaches) || [] : [], k = L.map(c => c.key + ':' + c.x + ':' + c.z).join(';');
      if (k !== HQW.cacheK) {
        HQW.cacheK = k; for (const c of HQW.caches || []) HQW.sc.remove(c.g);
        HQW.caches = L.map(c => { let g = null; try { if (typeof hqGemModel === 'function') g = hqGemModel(16); } catch (e) {}
          if (!g || !g.isObject3D) { g = new THREE.Group(); const m = new THREE.Mesh(HQW.gemGeo || (HQW.gemGeo = new THREE.OctahedronGeometry(8, 0)), HQW.gemMat || (HQW.gemMat = hqwGlowify(toon('#e8203a')))); m.scale.y = 1.4; m.position.y = 10; g.add(m); }
          HQW.sc.add(g); return { key: c.key, x: +c.x || 0, z: +c.z || 0, n: c.n, g }; });
        HQW.cachePools = HQW.caches.map(c => ({ x: c.x * HQC, z: c.z * HQC, y: 1.4, s: 70, col: '#ff3048', k: 'cache' }));
      }
    }
    for (const c of HQW.caches || []) { const an = c.g.userData.anim; c.g.visible = !c.got; if (an) { c.g.position.set(c.x * HQC, 0, c.z * HQC); try { an(HQW.t, c.g); } catch (e) {} } else { c.g.position.set(c.x * HQC, 8 + Math.sin(HQW.t * 2.4 + c.x) * 3, c.z * HQC); c.g.rotation.y = HQW.t * 1.8; } }
  }
  // what is just in front of the avatar: something to use (LIFE's hqUseLabel) or a resident to talk to
  function hqwNearCheck() {
    const A = hqAvatar, px = A.x + Math.sin(A.a) * 12, pz = A.z + Math.cos(A.a) * 12; let best = null, bd = 1e9;
    if (typeof hqUseLabel === 'function') for (const o of hqwPlaced()) {
      if (o.y | 0) continue; const f = hqwFoot(o), dx = Math.abs(f.cx * HQC - px) - f.ex * HQC, dz = Math.abs(f.cz * HQC - pz) - f.ez * HQC; if (dx > 18 || dz > 18) continue;
      const d = Math.hypot(Math.max(dx, 0), Math.max(dz, 0)); if (d < bd) { const lab = hqwCall(hqUseLabel, o.u); if (lab) { bd = d; best = { key: 'u' + o.u, u: o.u, label: lab, icon: 'hand', act: () => hqwCall(hqUse, o.u) }; } }
    }
    if (typeof hqLifePeople === 'function' && typeof hqTalk === 'function') for (const p of hqwCall(hqLifePeople) || []) { if (p.inside) continue; const d = Math.hypot(p.x - px, p.z - pz) - 6; if (d < 20 && d < bd) { bd = d; best = { key: 'n' + p.id, npc: p.id, label: 'Talk', icon: 'talk', act: () => hqwCall(hqTalk, p.id) }; } }
    hqwPrompt(best);
  }
  function hqwPrompt(o) { const k = o ? o.key : ''; HQW.pact = o; if (k === HQW.pk) return; HQW.pk = k; if (typeof hqPrompt === 'function') hqwCall(hqPrompt, o ? { label: o.label, icon: o.icon, act: o.act } : null); }
  const hqWorldNear = () => HQW.pact ? Object.assign({}, HQW.pact) : null;

  /* ---------- the camera: walk (follows the avatar), orbit (free), top (overview), cinema (slow fly-around) ---------- */
  const hqwMaxD = () => HQW.gs * HQC * 1.3 + 600;
  const hqwFitD = s => (s || HQW.gs) * HQC * 1.05 + 420;
  function hqwCamTarget(dt) {
    const T = HQW.ctg || (HQW.ctg = {}), A = hqAvatar, h = HQW.gs / 2 * HQC, m = HQW.show ? 'show' : HQW.cm, O = HQW.orb;
    if (m === 'show') { const s = HQW.show; T.x = 0; T.z = 0; T.y = 0; T.dist = hqwFitD(s.s1) * 1.02; T.pitch = 1.02; T.yaw = s.yaw0 + Math.sin(Math.min(1, s.t / s.D) * Math.PI) * .45; }
    else if (m === 'walk') { const f = HQW.focus, z = .55 + HQW.zoom * 1.5; T.x = f ? f.x : A.x; T.z = f ? f.z : A.z - 20; T.y = (f ? 0 : A.y) + 12; T.dist = f ? f.dist : 330 * z; T.pitch = .76 + HQW.zoom * .14; T.yaw = HQW.wyaw; }
    else if (m === 'top') { T.x = 0; T.z = 0; T.y = 0; T.dist = hqwFitD(); T.pitch = 1.22; T.yaw = O.yaw; }
    else if (m === 'cinema') { HQW.cyaw += dt * .08; const r = h * .25; T.x = Math.sin(HQW.t * .05) * r; T.z = Math.cos(HQW.t * .043) * r; T.y = 10; T.dist = HQW.gs * HQC * .62 + 420; T.pitch = .5 + Math.sin(HQW.t * .07) * .08; T.yaw = HQW.cyaw; }
    else { O.x = cl(O.x, -h - 80, h + 80); O.z = cl(O.z, -h - 80, h + 80); O.dist = cl(O.dist, 130, hqwMaxD()); O.pitch = cl(O.pitch, .35, 1.45); T.x = O.x; T.z = O.z; T.y = 0; T.dist = O.dist; T.pitch = O.pitch; T.yaw = O.yaw; }
    return T;
  }
  function hqwCam(dt) {
    const T = hqwCamTarget(dt), C2 = HQW.cv, k = 1 - Math.exp(-dt * (HQW.fms ? 4200 / HQW.fms : HQW.cm === 'walk' ? 6 : 8));
    if (HQW.fms && (HQW.fmsT = (HQW.fmsT || 0) - dt) <= 0) HQW.fms = 0;
    C2.x = lp(C2.x, T.x, k); C2.z = lp(C2.z, T.z, k); C2.y = lp(C2.y, T.y, k); C2.dist = lp(C2.dist, T.dist, k); C2.pitch = lp(C2.pitch, T.pitch, k); C2.yaw += angD(C2.yaw, T.yaw) * k;
  }
  function hqwCamSnap() { const T = hqwCamTarget(0), C2 = HQW.cv; Object.assign(C2, { x: T.x, y: T.y, z: T.z, dist: T.dist, pitch: T.pitch, yaw: T.yaw }); }
  function hqwPlaceCam() {
    const C2 = HQW.cv, cam = HQW.cam, fx = Math.cos(C2.yaw), fz = Math.sin(C2.yaw), a = innerWidth / innerHeight;
    if (HQW.aspect !== a) { HQW.aspect = a; cam.aspect = a; cam.fov = a < 1 ? 2 * Math.atan(Math.tan(24 * Math.PI / 180) / Math.pow(a, .6)) * 180 / Math.PI : 48; cam.updateProjectionMatrix(); }
    cam.position.set(C2.x - fx * C2.dist * Math.cos(C2.pitch), C2.y + C2.dist * Math.sin(C2.pitch), C2.z - fz * C2.dist * Math.cos(C2.pitch)); cam.lookAt(C2.x, C2.y, C2.z);
    cam.far = Math.max(9000, C2.dist * 3 + 4000); cam.near = Math.max(4, C2.dist / 300); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (HQW.fogK !== (C2.dist / 50 | 0) + HQW.gs) { HQW.fogK = (C2.dist / 50 | 0) + HQW.gs; const h = HQW.gs / 2 * HQC; HQW.sc.fog.near = Math.max(C2.dist * .9, h + 500); HQW.sc.fog.far = HQW.sc.fog.near + h + 2400; }
  }
  function hqCamMode(m) {
    if (!['walk', 'orbit', 'top', 'cinema'].includes(m)) return HQW.cm; if (m === HQW.cm) return m;
    if (m === 'orbit' && HQW.cm === 'walk') Object.assign(HQW.orb, { x: HQW.cv.x, z: HQW.cv.z, dist: Math.max(HQW.cv.dist, 380), pitch: Math.max(.85, HQW.cv.pitch), yaw: HQW.cv.yaw });
    if (m === 'cinema') HQW.cyaw = HQW.cv.yaw; if (m === 'walk') { HQW.focus = null; HQW.wyaw = -Math.PI / 2; }
    HQW.cm = m; return m;
  }
  function hqCamGesture(g) {
    if (!g || !HQW.on) return; const O = HQW.orb;
    if (HQW.cm === 'walk') { if (g.zoom) HQW.zoom = cl(HQW.zoom / g.zoom, 0, 1); if (g.rot) HQW.wyaw += g.rot; return; }
    if (HQW.cm !== 'orbit') { Object.assign(O, { x: HQW.cv.x, z: HQW.cv.z, dist: HQW.cv.dist, pitch: HQW.cv.pitch, yaw: HQW.cv.yaw }); HQW.cm = 'orbit'; }
    if (g.pan) { const k = O.dist / Math.max(300, innerHeight) * 1.25, fx = Math.cos(O.yaw), fz = Math.sin(O.yaw), dx = g.pan[0] || 0, dy = g.pan[1] || 0;
      O.x += (fz * dx + fx * dy * 1.3) * k; O.z += (-fx * dx + fz * dy * 1.3) * k; }
    if (g.zoom) O.dist = cl(O.dist / g.zoom, 130, hqwMaxD()); if (g.rot) O.yaw += g.rot; if (g.tilt) O.pitch = cl(O.pitch + g.tilt, .35, 1.45);
    HQW.fms = 0; HQW.focus = null;
  }
  function hqZoom(v) { if (v !== undefined) HQW.zoom = cl(+v || 0, 0, 1); return HQW.zoom; }
  function hqFocus(tg, ms = 700) {
    if (!HQW.on) return; let x, z, dist;
    if (tg === null || tg === undefined || tg === 'avatar' || tg === 'me') { HQW.focus = null; if (HQW.cm !== 'walk') { HQW.orb.x = hqAvatar.x; HQW.orb.z = hqAvatar.z; HQW.orb.dist = 360; } HQW.fms = ms; HQW.fmsT = ms / 1000 * 1.6; return; }
    if (tg === 'all') { x = 0; z = 0; dist = hqwFitD() * .95; }
    else if (tg === 'sheet') {   // the whole land framed in the top part of the screen, above a bottom sheet (the Expand tab)
      const O = HQW.orb, yaw = HQW.cm === 'walk' ? HQW.cv.yaw : O.yaw, off = hqwFitD() * .3; dist = hqwFitD() * 1.02;
      x = -Math.cos(yaw) * off; z = -Math.sin(yaw) * off; O.pitch = Math.max(O.pitch, 1.22); }
    else if (typeof tg === 'number') { const o = hqwPlaced().find(q => q.u === tg); if (!o) return; const it = hqwItemOr(o.id); x = o.x * HQC; z = o.z * HQC; dist = cl(Math.max(it.w || 1, it.d || 1, (it.h || 1) * .8) * HQC * 3.2 + 120, 200, 1400); }
    else if (tg && tg.x !== undefined) { x = +tg.x; z = +tg.z; dist = tg.dist || 360; }
    else return;
    HQW.fms = ms; HQW.fmsT = ms / 1000 * 1.6;
    if (HQW.cm === 'walk') HQW.focus = { x, z, dist }; else { HQW.orb.x = x; HQW.orb.z = z; HQW.orb.dist = dist; if (HQW.cm !== 'orbit') HQW.cm = 'orbit'; }
  }

  /* ---------- touches in walk mode: the floating stick, taps (walk there / use it), pinch zoom ---------- */
  function hqwStickEl() {
    let e = HQW.stEl; if (!e) { e = HQW.stEl = document.createElement('div'); e.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:30;display:none';
      e.innerHTML = '<div style="position:absolute;left:-46px;top:-46px;width:92px;height:92px;border-radius:50%;border:3px solid rgba(255,255,255,.55);background:rgba(20,22,28,.18)"></div><div style="position:absolute;left:-20px;top:-20px;width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.75);border:3px solid #14161c"></div>'; document.body.appendChild(e); }
    return e;
  }
  function hqwStickShow() { const s = HQW.stick, e = hqwStickEl(); if (!s || !s.on || !HQW.on) { e.style.display = 'none'; return; } e.style.display = 'block'; e.style.transform = `translate(${s.sx}px,${s.sy}px)`; const dx = s.x - s.sx, dy = s.y - s.sy, l = Math.hypot(dx, dy), k = l > 46 ? 46 / l : 1; e.lastChild.style.transform = `translate(${dx * k}px,${dy * k}px)`; }
  function hqWorldPointer(type, x, y, e) {
    if (!HQW.on) return; const id = e && e.pointerId !== undefined ? e.pointerId : 0, cx = e && e.clientX !== undefined ? e.clientX : x, cy = e && e.clientY !== undefined ? e.clientY : y;
    if (type === 'down') {
      HQW.ptr.set(id, { sx: cx, sy: cy, x: cx, y: cy, t0: performance.now(), moved: false });
      if (HQW.ptr.size >= 2) { const [a, b] = [...HQW.ptr.values()]; HQW.pinch = { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), z: HQW.zoom }; HQW.stick = null; }
      else HQW.stick = { id, sx: cx, sy: cy, x: cx, y: cy, on: false };
    } else if (type === 'move') {
      const p = HQW.ptr.get(id); if (!p) return; p.x = cx; p.y = cy; if (Math.hypot(cx - p.sx, cy - p.sy) > 10) p.moved = true;
      if (HQW.pinch && HQW.ptr.size >= 2) { const [a, b] = [...HQW.ptr.values()]; HQW.zoom = cl(HQW.pinch.z * HQW.pinch.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), 0, 1); }
      else if (HQW.stick && HQW.stick.id === id) { HQW.stick.x = cx; HQW.stick.y = cy; if (p.moved) HQW.stick.on = true; }
    } else {
      const p = HQW.ptr.get(id); HQW.ptr.delete(id);
      if (HQW.pinch) { if (HQW.ptr.size < 2) HQW.pinch = null; HQW.stick = null; }
      else { if (HQW.stick && HQW.stick.id === id) HQW.stick = null; if (p && !p.moved && type === 'up' && performance.now() - p.t0 < 400) hqwTap(cx, cy); }
    }
    hqwStickShow();
  }
  function hqwTap(cx, cy) {
    if (hqwHQ().mode !== 'walk' || HQW.show) return; const pk = hqPick(cx, cy, 0); if (!pk || !pk.cell) return; const A = hqAvatar;
    let t = [pk.cell[0] * HQC, pk.cell[1] * HQC]; HQW.goal = null;
    if (pk.hit && pk.hit.u !== undefined) { const d = hqDoorOf(pk.hit.u); if (d) t = [d.x, d.z]; HQW.goal = { u: pk.hit.u }; }
    else if (pk.hit && pk.hit.cache) { const c = (HQW.caches || []).find(q => q.key === pk.hit.cache); if (c) t = [c.x * HQC, c.z * HQC]; }
    const path = hqNav([A.x, A.z], t); if (path) { HQW.path = path; HQW.focus = null; HQW.mark = { x: t[0], z: t[1], t: .6 }; if (!path.length) hqwArrive(); }
  }

  /* ---------- picking ---------- */
  function hqwRay(cx, cy) { HQW.v2 = HQW.v2 || new THREE.Vector2(); HQW.v2.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); HQW.ray.setFromCamera(HQW.v2, HQW.cam); return HQW.ray.ray; }
  function hqwSlab(ox, oy, oz, dx, dy, dz, x0, y0, z0, x1, y1, z1) {
    let t0 = 0, t1 = 1e9;
    for (let k = 0; k < 3; k++) { const o = k === 0 ? ox : k === 1 ? oy : oz, d = k === 0 ? dx : k === 1 ? dy : dz, a = k === 0 ? x0 : k === 1 ? y0 : z0, b = k === 0 ? x1 : k === 1 ? y1 : z1;
      if (Math.abs(d) < 1e-9) { if (o < a || o > b) return null; continue; } let p = (a - o) / d, q = (b - o) / d; if (p > q) { const s = p; p = q; q = s; } t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) return null; }
    return t0;
  }
  // { cell: [x, z] floats (cells) on the plane of that story, hit: { u } | { npc } | { cache } | null }
  function hqPick(cx, cy, story) {
    if (!HQW.on || !HQW.cam) return null; const r = hqwRay(cx, cy), O = r.origin, D = r.direction, sv = story === undefined ? hqwStory() : cl(story | 0, 0, 3), shown = hqwStory(); let best = null, bt = 1e9;
    for (const o of hqwPlaced()) {
      if ((o.y | 0) > shown) continue; const f = hqwFoot(o), it = f.it, y0 = hqwBaseY(o), hang = it.cls === 'hang', y1 = y0 + (hang ? 2.2 : Math.max(.25, it.h || 1)) * HQC, ya = hang ? y0 + .6 * HQC : y0;
      const ox = O.x - f.cx * HQC, oz = O.z - f.cz * HQC, lox = ox * f.c - oz * f.s, loz = ox * f.s + oz * f.c, ldx = D.x * f.c - D.z * f.s, ldz = D.x * f.s + D.z * f.c;
      const hw = Math.max(f.hw, .3) * HQC, hd = Math.max(f.hd, .3) * HQC, t = hqwSlab(lox, O.y, loz, ldx, D.y, ldz, -hw, ya, -hd, hw, y1, hd);
      if (t !== null && t < bt) { bt = t; best = { u: o.u }; }
    }
    if (typeof hqLifePeople === 'function') for (const p of hqwCall(hqLifePeople) || []) { if (p.inside) continue; const py = p.y || 0, t = hqwSlab(O.x, O.y, O.z, D.x, D.y, D.z, p.x - 9, py, p.z - 9, p.x + 9, py + 38, p.z + 9); if (t !== null && t < bt) { bt = t; best = { npc: p.id }; } }
    for (const c of HQW.caches || []) { if (c.got) continue; const t = hqwSlab(O.x, O.y, O.z, D.x, D.y, D.z, c.x * HQC - 14, 0, c.z * HQC - 14, c.x * HQC + 14, 34, c.z * HQC + 14); if (t !== null && t < bt) { bt = t; best = { cache: c.key }; } }
    let cell = null; const py = sv * HQW_SH; if (Math.abs(D.y) > 1e-6) { const t = (py - O.y) / D.y; if (t > 0) cell = [(O.x + D.x * t) / HQC, (O.z + D.z * t) / HQC]; }
    return { cell, hit: best };
  }
  function hqScreenOf(x, y, z) { if (!HQW.cam) return null; const v = HQW_V[5]; v.set(x, y, z).project(HQW.cam); if (v.z > 1) return null; const px = (v.x + 1) / 2 * innerWidth, py = (1 - v.y) / 2 * innerHeight, o = [px, py]; o.x = px; o.y = py; return o; }

  /* ---------- build mode: the ghost, the selection outline, placement effects, the story cutaway ---------- */
  function hqwFootMesh(mat) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat); m.renderOrder = 5; return m; }
  function hqSetPreview(o) {
    let P = HQW.prev;
    if (!o) { if (P) { HQW.sc.remove(P.g, P.base); P.base.geometry.dispose(); HQW.prev = null; } return null; }
    if (!HQW.sc) return null;
    if (!HQW.gm) HQW.gm = [0x4dff7a, 0xff4d4d].map(c => basic(c, { transparent: true, opacity: .5, depthWrite: false })).concat([0x4dff7a, 0xff4d4d].map(c => basic(c, { transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide })));
    const key = o.id + '|' + (o.c | 0);
    if (!P || P.key !== key) { hqSetPreview(null); let g = null; try { g = hqModel(o.id, 0, o.c | 0); } catch (e) {} if (!g || !g.isObject3D) g = hqwCrate(); const base = hqwFootMesh(HQW.gm[2]); HQW.sc.add(g, base); P = HQW.prev = { g, base, key, ok: null };
      // a wall or gate shows its two end posts in the ghost too
      const it = hqwItem(o.id); if (it && (it.fort === 'wall' || it.fort === 'gate')) { const T = hqwPostTpl(cl(it.tier | 0 || 1, 1, 5));
        for (const sx of [-1, 1]) for (const p of T.parts) { const m = new THREE.Mesh(p.geo, p.mat); p.mx.decompose(m.position, m.quaternion, m.scale); m.position.x += sx * (it.w || 2) / 2 * HQC; g.add(m); } } }
    const v = hqwValid(o, { ignore: o.u }), ok = v && v.ok ? 0 : 1;
    if (P.ok !== ok) { P.ok = ok; P.g.traverse(m => { if (m.isMesh) { m.material = HQW.gm[ok]; m.renderOrder = 6; } }); P.base.material = HQW.gm[2 + ok]; }
    const f = hqwFoot(o), y = hqwBaseY(o); hqwObjM(o, P.g.matrix); P.g.matrix.decompose(P.g.position, P.g.quaternion, P.g.scale); P.g.position.y += .8;
    P.base.position.set(f.cx * HQC, y + 1, f.cz * HQC); P.base.rotation.y = f.a; P.base.scale.set(Math.max(.2, f.hw * 2) * HQC, 1, Math.max(.2, f.hd * 2) * HQC);
    return v;
  }
  function hqwOutline() {
    if (HQW.olGeo) return; HQW.olGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0));
  }
  function hqwBoxFor(L, u) {
    const o = hqwPlaced().find(q => q.u === u); if (!o) { L.visible = false; return false; } const f = hqwFoot(o), it = f.it, y = hqwBaseY(o);
    L.position.set(f.cx * HQC, y + (it.cls === 'hang' ? .6 * HQC : 0), f.cz * HQC); L.rotation.y = f.a; L.scale.set(f.hw * 2 * HQC + 4, Math.max(.3, it.cls === 'hang' ? 1.6 : it.h || 1) * HQC + 3, f.hd * 2 * HQC + 4); L.visible = true; return true;
  }
  function hqHighlight(u) {
    hqwOutline(); if (!HQW.hl) { HQW.hl = new THREE.LineSegments(HQW.olGeo, new THREE.LineBasicMaterial({ color: 0xffd23f, transparent: true, depthTest: false })); HQW.hl.renderOrder = 9; HQW.sc.add(HQW.hl); }
    HQW.hlU = u === null || u === undefined ? null : u; if (HQW.hlU === null) HQW.hl.visible = false; else hqwBoxFor(HQW.hl, HQW.hlU);
  }
  // the placement show: a dust puff, the piece pops in (scale), a short highlight and a sound
  function hqPlaceFx(u) {
    if (!HQW.on || u === undefined || u === null) return; const o = hqwPlaced().find(q => q.u === u); if (!o) return;
    const f = hqwFoot(o), y = hqwBaseY(o), now = HQW.t, n = cl(Math.round((f.hw + f.hd) * 3), 6, 14);
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rx = Math.cos(a) * (f.ex + .2), rz = Math.sin(a) * (f.ez + .2); HQW.fx.push({ k: 'dust', x: (f.cx + rx) * HQC, y: y + 4, z: (f.cz + rz) * HQC, vx: Math.cos(a) * 30, vz: Math.sin(a) * 30, t: 0, D: .7 + hqwHash(u, i) * .3, s: 14 + Math.min(30, (f.hw + f.hd) * 8) }); }
    if (HQW.fx.length > HQW_MAXD) HQW.fx.splice(0, HQW.fx.length - HQW_MAXD);
    // the pop: a live copy scales in while the chunk leaves it out; then the chunk takes it back
    const old = HQW.pop.get(u); if (old) HQW.sc.remove(old.g);
    let g = null; try { g = hqModel(o.id, 0, o.c | 0); } catch (e) {} if (!g || !g.isObject3D) g = hqwCrate(); g.userData.id = g.userData.id || o.id; hqwSeasonize(g);
    HQW.sc.add(g); HQW.pop.set(u, { g, o, t0: now }); HQW.ver++;
    hqwOutline(); if (!HQW.fl) { HQW.fl = new THREE.LineSegments(HQW.olGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false })); HQW.fl.renderOrder = 9; HQW.sc.add(HQW.fl); }
    hqwBoxFor(HQW.fl, u); HQW.flT = .7; hqwSfx('clack');
  }
  function hqwFxFrame(dt) {
    for (const [u, p] of HQW.pop) {
      const k = (HQW.t - p.t0) / .45, s = k >= 1 ? 1 : k < .7 ? Math.max(.05, k / .7 * 1.12) : 1.12 - (k - .7) / .3 * .12;
      hqwObjM(p.o, p.g.matrix, s); p.g.matrix.decompose(p.g.position, p.g.quaternion, p.g.scale);
      if (k >= 1.15) { HQW.sc.remove(p.g); HQW.pop.delete(u); HQW.ver++; }
    }
    if (HQW.fl && HQW.fl.visible) { HQW.flT -= dt; HQW.fl.material.opacity = Math.max(0, HQW.flT / .7); if (HQW.flT <= 0) HQW.fl.visible = false; }
    if (HQW.hl && HQW.hl.visible) HQW.hl.material.opacity = .65 + Math.sin(HQW.t * 6) * .35;
    // dust puffs (the placement show and the land show), billboards facing the camera
    const m = HQW.dust, cq = HQW.cam.quaternion; let n = 0;
    for (let i = HQW.fx.length - 1; i >= 0; i--) { const p = HQW.fx[i]; p.t += dt; if (p.t >= p.D) { HQW.fx.splice(i, 1); continue; } }
    for (const p of HQW.fx) { const k = p.t / p.D, s = p.s * (.5 + k * 1.3); if (n >= HQW_MAXD) break;
      HQW_M[1].compose(HQW_V[3].set(p.x + p.vx * p.t, p.y + k * 14, p.z + p.vz * p.t), cq, HQW_V[4].set(s, s, s)); m.setMatrixAt(n, HQW_M[1]); m.setColorAt(n, HQW_C[0].set(HQW.sea.b === 'winter' ? '#f4f8fc' : '#a8987e').multiplyScalar(1 - k * .6)); n++; }
    m.count = n; if (n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.material.opacity = 1; }
  }
  function hqStoryView(y) { HQW.story = cl(y === undefined || y === null ? 3 : y | 0, 0, 3); return HQW.story; }
  function hqShowNext(on) { HQW.next = !!on; }

  /* ---------- the land unlock show: overview, the new strip rises out of the dust, then done() ---------- */
  function hqShowExpand(l, done) {
    const fin = () => { if (typeof done === 'function') hqwCall(done); };
    if (!HQW.on || !HQW.sc) { fin(); return; }
    if (HQW.show) hqwShowEnd();
    l = cl((l || hqwLandL()) | 0, 1, HQ_LAND.length); const s1 = hqwLandS(l), s0 = l > 1 ? HQ_LAND[l - 2].s : s1;
    HQW.ver++; HQW.needLand = false; hqwLandBuild(); HQW.sver = -1;
    const G = HQW.landG; HQW.groundMesh.geometry.dispose(); HQW.groundMesh.geometry = hqwLandGeo(s0, 0);
    const strip = new THREE.Mesh(hqwLandGeo(s1, s0), HQW.stripMat || (HQW.stripMat = lam(0xffffff, { vertexColors: true, map: hqwLotTex() }))); strip.userData.own = 1; strip.position.y = -60; G.add(strip);
    HQW.lineMesh.visible = HQW.postIM.visible = false; HQW.path = null;
    HQW.show = { t: 0, D: 3.4, s0, s1, l, strip, done, yaw0: HQW.cv.yaw, dust: 0 }; HQW.debV = '';
    hqwSfx('whoosh'); if (typeof SFX === 'function' && !(hqwSave().set && hqwSave().set.sfx === false)) hqwCall(SFX, 'unlock');
  }
  function hqwShowStep(dt) {
    const S0 = HQW.show; S0.t += dt; const k = S0.t / S0.D, r = cl((k - .18) / .5, 0, 1), e = 1 - Math.pow(1 - r, 3);
    S0.strip.position.y = -60 * (1 - e); HQW.stripMat.color.setScalar(.35 + .65 * e);
    if (k > .15 && k < .75 && (S0.dust -= dt) <= 0) { S0.dust = .07; const h0 = S0.s0 / 2, h1 = S0.s1 / 2;
      for (let i = 0; i < 3; i++) { const side = Math.random() * 4 | 0, t = (Math.random() - .5) * 2 * h1, d = lp(h0, h1, Math.random()), x = side < 2 ? t : side === 2 ? -d : d, z = side < 2 ? (side ? d : -d) : t;
        HQW.fx.push({ k: 'dust', x: x * HQC, y: 4, z: z * HQC, vx: 0, vz: 0, t: 0, D: 1.1, s: 60 + Math.random() * 60 }); } if (HQW.fx.length > HQW_MAXD) HQW.fx.splice(0, HQW.fx.length - HQW_MAXD); }
    if (k >= 1) hqwShowEnd();
  }
  function hqwShowEnd() {
    const S0 = HQW.show; if (!S0) return; HQW.show = null; hqwDispose(S0.strip); HQW.debV = ''; hqwLandBuild(); if (hqwHit(hqAvatar.x, hqAvatar.z, 7)) hqwUnstick();
    if (S0.done) hqwCall(S0.done);
  }

  /* ---------- photos and numbers ---------- */
  function hqShot(w, h) {
    if (!HQW.on || !X || !X.renderer) return null; w = Math.max(64, w | 0 || 1080); h = Math.max(64, h | 0 || 1350);
    const r = X.renderer, cv = r.domElement, hide = [HQW.prev && HQW.prev.g, HQW.prev && HQW.prev.base, HQW.hl, HQW.fl, HQW.mk].filter(Boolean), was = hide.map(o => o.visible);
    for (const o of hide) o.visible = false;
    let url = null; try {
      hqwPlaceCam(); hqwChunks(); r.render(HQW.sc, HQW.cam);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), sw = cv.width, sh = cv.height, k = Math.max(w / sw, h / sh), dw = sw * k, dh = sh * k;
      g.fillStyle = '#' + HQW.sc.background.getHexString(); g.fillRect(0, 0, w, h); g.drawImage(cv, (w - dw) / 2, (h - dh) / 2, dw, dh); url = c.toDataURL('image/png');
    } catch (e) { console.error(e); }
    hide.forEach((o, i) => { o.visible = was[i]; }); return url;
  }
  function hqWorldInfo() {
    const m = X && X.renderer.info.memory; let live = 0; for (const L of HQW.live.values()) if (L.g.visible) live++;
    return { tris: HQW.info.tris | 0, calls: HQW.info.calls | 0, objects: hqwPlaced().length, chunks: HQW.ch.size, visible: HQW.info.visible | 0, live, land: HQW.gs, cam: HQW.cm,
      ms: +(HQW.ms || 0).toFixed(2), fps: HQW.fps | 0, cpuMs: +(HQW.cpuA || 0).toFixed(2), stepMs: +(HQW.stepA || 0).toFixed(2), geos: m && m.geometries, texs: m && m.textures,
      dyn: X && X.dyn, cap30: !!(X && X.cap30), pr: X && X.renderer.getPixelRatio() };
  }
  function hqWorldScene() { return HQW.sc; }
  function hqWorldObj(u) { const L = HQW.live.get(u); return L ? L.g : null; }
  function hqWorldAdd(obj) { if (HQW.sc && obj) HQW.sc.add(obj); return obj; }
  function hqWorldRemove(obj) { if (obj && obj.parent) obj.parent.remove(obj); }
  function hqRebuild(why) { HQW.ver++; if (why === 'season') { HQW.seaK = ''; HQW.seaT = 0; } if (why === 'land' || why === 'expand' || why === 'all') HQW.needLand = true; if (why === 'all') HQW.needAll = true; }
  function hqSetTime(h) { HQW.th = h === null || h === undefined || !isFinite(+h) ? null : ((+h % 24) + 24) % 24; HQW.lkey = ''; }

  /* ---------- the scene (made once, kept between visits) ---------- */
  function hqwInit() {
    if (HQW.sc) return;
    HQW_V = [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3()); HQW_M = [0, 1, 2].map(() => new THREE.Matrix4()); HQW_Q = new THREE.Quaternion(); HQW_C = [0, 1].map(() => new THREE.Color());
    const sc = HQW.sc = new THREE.Scene(); sc.fog = new THREE.Fog(0xb8c4cc, 1400, 4200); sc.background = new THREE.Color(0xb8c4cc);
    HQW.cam = new THREE.PerspectiveCamera(48, 1, 4, 9000); HQW.ray = new THREE.Raycaster(); sc.add(HQW.cam);
    HQW.hemi = new THREE.HemisphereLight(0xf2f8ff, 0x9a9484, .64); HQW.sun = new THREE.DirectionalLight(0xfff0d0, .8); HQW.sun.position.set(-420, 700, 520); sc.add(HQW.hemi, HQW.sun);
    HQW.sky = new THREE.Color();
    for (const k of ['landG', 'ringG', 'debG', 'objG', 'liveG', 'festG']) { HQW[k] = new THREE.Group(); sc.add(HQW[k]); }
    HQW.objG.matrixAutoUpdate = false; HQW.debG.matrixAutoUpdate = false;
    hqwInstanced(); HQW.cachePools = []; HQW.festPools = [];
    const mk = HQW.mk = new THREE.Mesh(new THREE.RingGeometry(6, 8.5, 24).rotateX(-Math.PI / 2), basic(0xffffff, { transparent: true, opacity: .8, depthWrite: false })); mk.visible = false; mk.renderOrder = 4; sc.add(mk);
    const typing = e => e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    addEventListener('keydown', e => { if (HQW.on && !typing(e)) { HQW.keys.add(e.code); if ((e.code === 'KeyE' || e.code === 'Enter') && hqwHQ().mode === 'walk' && HQW.pact && HQW.pact.act) hqwCall(HQW.pact.act); } });
    addEventListener('keyup', e => HQW.keys.delete(e.code)); addEventListener('blur', () => HQW.keys.clear());
  }

  /* ---------- every frame ---------- */
  function hqWorldStep(dt) {
    if (HQW.wait && typeof THREE === 'object' && X && X.renderer) hqWorldEnter();
    if (!HQW.on) return; const t0 = performance.now(); dt = Math.min(.1, dt || 0); HQW.t += dt;
    hqwSeaCheck();
    if (HQW.needLand && !HQW.show) { HQW.needLand = false; hqwLandBuild(); HQW.sver = -1; }
    if (HQW.needAll) { HQW.needAll = false; hqwRebake(); }
    hqwSync(); hqwCaches(dt);
    const H = hqwHQ();
    if (HQW.show) hqwShowStep(dt);
    else if (H.mode === 'walk') { hqwMove(dt); if ((HQW.nt = (HQW.nt || 0) - dt) <= 0) { HQW.nt = .15; hqwNearCheck(); } }
    else { hqAvatar.anim = 'idle'; if (HQW.pk) hqwPrompt(null); }
    if (typeof hqLifeStep === 'function') { const t1 = performance.now(); hqwCall(hqLifeStep, dt); HQW.lifeA = (HQW.lifeA || 0) * .95 + (performance.now() - t1) * .05; }
    hqwCam(dt);
    HQW.stepA = (HQW.stepA || 0) * .95 + (performance.now() - t0) * .05;
  }
  function hqwFrame(dt) {
    const t = HQW.t, A = hqAvatar, av = HQW.av, H = hqwHQ();
    if (av) { av.g.visible = !HQW.show; av.g.position.set(A.x, A.y, A.z); av.g.rotation.y = A.a; try { av.pose(A.anim || 'idle', t, dt); } catch (e) {} }
    hqwDebrisBuild(); hqwFest(); hqwPoolsUp(); hqwChunks(); hqwLiveFrame(dt); hqwFxFrame(dt);
    if (HQW.nextMesh) { const on = !HQW.show && (HQW.next || (H.tab === 'expand' && H.mode !== 'walk')); HQW.nextMesh.visible = on; if (on) HQW.nextMat.opacity = .55 + Math.sin(t * 3) * .3; }
    // moving blob shadows: the avatar and the residents
    let n = HQW.shN || 0; const sh = HQW.shad, M = HQW_M[1];
    const blob = (x, y, z, s) => { if (n >= HQW_MAXS) return; HQW_Q.identity(); M.compose(HQW_V[3].set(x, y + .7, z), HQW_Q, HQW_V[4].set(s, 1, s)); sh.setMatrixAt(n++, M); };
    if (av && av.g.visible) blob(A.x, A.y, A.z, 26);
    if (typeof hqLifePeople === 'function' && (HQW.lpT = (HQW.lpT || 0) + 1) % 2 === 0) HQW.lp = hqwCall(hqLifePeople) || []; for (const q of HQW.lp || []) if (!q.inside) blob(q.x, q.y || 0, q.z, 24);
    if (typeof hqFortShadows === 'function') hqFortShadows(blob);
    sh.count = n; sh.instanceMatrix.needsUpdate = true;
    const mk = HQW.mk; if (HQW.mark && (HQW.mark.t -= dt) > 0 && HQW.path) { mk.visible = true; mk.position.set(HQW.mark.x, A.y + 1, HQW.mark.z); mk.scale.setScalar(1 + (.6 - HQW.mark.t)); mk.material.opacity = HQW.mark.t / .6; } else mk.visible = false;
  }
  function hqWorldRender(dt) {
    if (!HQW.on || !HQW.sc || !X || !X.renderer) return;
    const now = performance.now();
    if (typeof menuCover === 'function' && menuCover()) { HQW.lastR = 0; return; }
    if (X.cap30 && (HQW.odd = !HQW.odd)) return;
    dt = HQW.lastR ? Math.min(.1, (now - HQW.lastR) / 1000) : Math.min(.1, dt || .016); HQW.lastR = now;
    hqwPlaceCam(); hqwFrame(dt); hqwLight(); hqwTwinkle(); hqwSparkles(); if ((HQW.pc = (HQW.pc || 0) + 1) % (hqwQ() ? 1 : 2) === 0) hqwParticles();
    const r = X.renderer, ar = r.info.autoReset; r.info.autoReset = false; r.info.reset();
    r.render(HQW.sc, HQW.cam); HQW.info.calls = r.info.render.calls; HQW.info.tris = r.info.render.triangles; r.info.autoReset = ar;
    HQW.cpu = performance.now() - now; HQW.cpuA = HQW.cpuA ? HQW.cpuA * .95 + HQW.cpu * .05 : HQW.cpu;
    // the city's rule (render3 in 77-actors.js): lower the resolution after 2 s of slow frames, raise it after 8 s with room to
    // spare; on Auto, a phone still slow at the lowest resolution settles on 30 fps
    const ms = dt * 1000 / (X.cap30 ? 2 : 1), T = HQW.t, calm = T - (HQW.adj === undefined ? -99 : HQW.adj) > 4;
    HQW.ms = HQW.ms ? HQW.ms * .94 + ms * .06 : 16; HQW.fps = Math.round(1000 / (HQW.ms * (X.cap30 ? 2 : 1)));
    if (HQW.ms > 20) { HQW.fastT = 0; HQW.slowT = (HQW.slowT || 0) + dt;
      if (HQW.slowT > 2 && calm && X.dyn > X.minDyn) { X.dyn = Math.max(X.minDyn, X.dyn - .1); HQW.slowT = 0; HQW.adj = HQW.drop = T; if (X.resize) X.resize(); }
      else if (X.auto && !X.cap30 && X.dyn <= X.minDyn && HQW.ms > 30 && (HQW.slowAt = (HQW.slowAt || 0) + dt) > 5) { X.cap30 = true; HQW.adj = T; } }
    else { HQW.slowT = 0; if (HQW.ms < 17.5 && X.dyn < 1 && calm && T - (HQW.drop === undefined ? -99 : HQW.drop) > 30) { if ((HQW.fastT = (HQW.fastT || 0) + dt) > 8) { X.dyn = Math.min(1, X.dyn + .08); if (X.resize) X.resize(); HQW.fastT = 0; HQW.adj = T; } } else HQW.fastT = 0; }
  }

  /* ---------- open and close ---------- */
  function hqWorldEnter() {
    if (typeof THREE !== 'object' || !X || !X.renderer) { HQW.wait = true; return; }
    HQW.wait = false; hqwInit(); HQW.on = true; HQW.show = null; HQW.focus = null; HQW.path = null; HQW.pk = null; HQW.aspect = 0; HQW.cm = 'walk'; HQW.wyaw = -Math.PI / 2; HQW.story = 3;
    hqwSeaCheck(true); hqwLandBuild(); HQW.ver++; HQW.sver = -1; hqwSync(); hqwAvLook(); hqwSpawn(); hqwCamSnap();
    if (!(typeof reduced === 'function' && reduced())) { const C2 = HQW.cv; C2.dist *= 2.2; C2.pitch = 1.1; }
    HQW.buildAll = true; HQW.cacheT = 0; HQW.cacheK = null; hqwPrompt(null);
  }
  function hqWorldExit() {
    HQW.wait = false; if (!HQW.on) return; HQW.on = false;
    if (HQW.show) { const S0 = HQW.show; HQW.show = null; hqwDispose(S0.strip); if (S0.done) hqwCall(S0.done); }
    hqSetPreview(null); hqHighlight(null); HQW.ptr.clear(); HQW.stick = null; HQW.pinch = null; hqwStickShow(); HQW.keys.clear(); hqwPrompt(null);
    for (const C of HQW.ch.values()) hqwChunkFree(C); HQW.ch.clear(); for (const L of HQW.live.values()) hqwLiveDrop(L); HQW.live.clear();
    if (HQW.postG) for (const c of HQW.postG.children.slice()) hqwDispose(c); HQW.postSig = '';
    for (const [, p] of HQW.pop) HQW.sc.remove(p.g); HQW.pop.clear(); HQW.fx.length = 0;
    for (const k of ['debG', 'festG']) for (const c of HQW[k].children.slice()) hqwDispose(c);
    for (const c of HQW.caches || []) HQW.sc.remove(c.g); HQW.caches = []; HQW.cachePools = []; HQW.cacheK = null; HQW.debV = ''; HQW.festK = ''; HQW.poolV = '';
    HQW.glow.count = HQW.shad.count = HQW.pt.count = HQW.bulb.count = HQW.dust.count = HQW.spark.count = 0;
    if (X) X.atmos = null;   // the city sets its sky colours again
  }
  if (typeof hqOn === 'function') {
    hqOn('upgrade', () => { HQW.ver++; });
    for (const ev of ['place', 'move', 'store', 'recolor']) hqOn(ev, o => { HQW.ver++; if (HQW.on && o && o.u !== undefined && (ev === 'place' || ev === 'move')) hqPlaceFx(o.u); if (ev === 'store' && HQW.hlU === (o && o.u)) hqHighlight(null); });
    hqOn('expand', () => { HQW.ver++; HQW.needLand = true; });
    hqOn('set', p => { if (p && ('time' in p)) HQW.lkey = ''; });
    for (const ev of ['intro', 'gems']) hqOn(ev, () => { HQW.cacheT = 0; });
  }

  /* ---------- test helpers (only with ?hqtest in the address) ---------- */
  if (/hqtest/.test(location.search)) window.HQWORLD = {
    HQW, info: hqWorldInfo, enter: hqWorldEnter, exit: hqWorldExit, pick: hqPick, screen: hqScreenOf, focus: hqFocus, cam: hqCamMode, gesture: hqCamGesture, preview: hqSetPreview,
    highlight: hqHighlight, fx: hqPlaceFx, story: hqStoryView, expand: hqShowExpand, time: hqSetTime, shot: hqShot, spots: hqSpots, door: hqDoorOf, nav: hqNav, next: hqShowNext,
    sea: (b, f) => { HQW.seaOv = b ? { b, f: f || '' } : null; hqwSeaCheck(true); }, rebuild: w => hqRebuild(w || 'all'), valid: hqwValid,
    tp: (x, z) => { hqAvatar.x = x * HQC; hqAvatar.z = z * HQC; HQW.path = null; hqwCamSnap(); }, walk: (x, z) => { const p = hqNav([hqAvatar.x, hqAvatar.z], [x * HQC, z * HQC]); HQW.path = p; return !!p; },
    items: () => HQ_ITEMS_NEW.map(i => ({ id: i.id, w: i.w, d: i.d, h: i.h, cat: i.cat, sub: i.sub, cls: i.cls, bp: i.bp, st: i.st })).concat(typeof HQ_FURN !== 'undefined' ? HQ_FURN.map(f => ({ id: f.id, w: f.w, d: f.d, h: f.h, cat: 'furniture', cls: f.at === 'wall' ? 'hang' : 'solid' })) : []),
    dbg: () => { const r = { im: 0, mg: 0, imInst: 0, np: {}, tpl: HQW_TPL.size }; for (const C of HQW.ch.values()) for (const B of C.b) if (B) B.g.traverse(o => { if (o.userData.im) { r.im++; r.imInst += o.count;  } else if (o.isMesh) r.mg++; }); return r; },
    keys: k => { HQW.keys.clear(); for (const q of k || []) HQW.keys.add(q); }, snap: hqwCamSnap, av: () => Object.assign({}, hqAvatar), blocked: hqWorldBlocked, posts: hqWallPosts,
    live: () => [...HQW.live.values()].map(L => ({ u: L.u, id: L.o.id, vis: L.g.visible, al: L.al, fly: L.fly, open: +(L.open || 0).toFixed(2), door: !!L.door, door2: !!L.door2 }))
  };
