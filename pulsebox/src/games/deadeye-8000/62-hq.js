/* ---------- headquarters: an octagonal command bunker with eight furnished rooms ----------
   Each room is an alcove around a central hall: its own walls, ceiling, a lit name sign and props that grow with
   every upgrade level. A locked room (level 0) is still under construction. The central hall has a holo table,
   pillars with light strips, ceiling beams and drifting dust. Static parts are merged per material so the whole
   bunker draws in a few dozen calls (fine on Chromebooks). The camera faces the selected room; drag looks around. */
const HQ_R = 9.5;
function hqSignTex(name, lv, lc) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d');
  x.fillStyle = '#0c1118'; x.fillRect(0, 0, 512, 96); x.strokeStyle = lc; x.lineWidth = 4; x.globalAlpha = .8; x.strokeRect(6, 6, 500, 84); x.globalAlpha = 1;
  x.font = 'bold 40px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f2f6fb'; x.shadowColor = lc; x.shadowBlur = 14; x.fillText(name.toUpperCase(), 256, 40); x.shadowBlur = 0;
  for (let k = 0; k < 5; k++) { x.fillStyle = k < lv ? lc : '#2a323e'; x.beginPath(); x.arc(256 - 48 + k * 24, 76, 7, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
// live screens: radar sweep, a world map with blips, scrolling data. Shared by every screen in the bunker.
function hqScreens(lc) {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return { c, x: c.getContext('2d'), t }; };
  const radar = mk(128, 128), map = mk(256, 128), data = mk(128, 128), r = rng(77), blips = Array.from({ length: 9 }, () => [r.r(.1, .9), r.r(.15, .85), r.r(0, 6)]);
  const lines = Array.from({ length: 40 }, () => Array.from({ length: r.i(4, 14) }, () => r.pick(['0', '1', 'A', 'F', '7', '#', '-', '>'])).join(''));
  function draw(t) {
    let x = radar.x; x.fillStyle = '#04120c'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#2aff8a'; x.globalAlpha = .5; x.lineWidth = 1.5;
    for (const rr of [20, 40, 60]) { x.beginPath(); x.arc(64, 64, rr, 0, TAU); x.stroke(); } x.beginPath(); x.moveTo(4, 64); x.lineTo(124, 64); x.moveTo(64, 4); x.lineTo(64, 124); x.stroke();
    const a = t * 1.6; x.globalAlpha = 1; const gr = x.createLinearGradient(64, 64, 64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); gr.addColorStop(0, 'rgba(42,255,138,.9)'); gr.addColorStop(1, 'rgba(42,255,138,0)');
    x.strokeStyle = gr; x.lineWidth = 3; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); x.stroke();
    blips.forEach(([u, v, p]) => { const ba = Math.atan2(v - .5, u - .5), dd = ((a - ba) % TAU + TAU) % TAU; x.fillStyle = `rgba(160,255,190,${Math.max(0, 1 - dd / 2.5)})`; x.beginPath(); x.arc(u * 128, v * 128, 3, 0, TAU); x.fill(); });
    radar.t.needsUpdate = true;
    x = map.x; x.fillStyle = '#06101c'; x.fillRect(0, 0, 256, 128); x.strokeStyle = lc; x.globalAlpha = .25; x.lineWidth = 1; for (let i = 0; i <= 256; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.stroke(); } for (let i = 0; i <= 128; i += 16) { x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
    x.globalAlpha = .55; x.fillStyle = lc; [[30, 30, 60, 34], [110, 22, 50, 40], [170, 50, 60, 30], [60, 80, 40, 26], [150, 90, 30, 20]].forEach(([a1, b1, w1, h1]) => { x.beginPath(); x.ellipse(a1 + w1 / 2, b1 + h1 / 2, w1 / 2, h1 / 2, .3, 0, TAU); x.fill(); });
    x.globalAlpha = 1; blips.forEach(([u, v, p], i) => { const on = Math.sin(t * 3 + p) > 0; x.fillStyle = on ? '#ff4d4d' : '#7a2020'; x.beginPath(); x.arc(u * 256, v * 128, on ? 4 : 2.5, 0, TAU); x.fill(); });
    map.t.needsUpdate = true;
    x = data.x; x.fillStyle = '#05080e'; x.fillRect(0, 0, 128, 128); x.font = '11px monospace'; x.fillStyle = lc; const off = (t * 22) % 12, k0 = Math.floor(t * 22 / 12);
    for (let i = 0; i < 12; i++) { x.globalAlpha = .4 + (i % 3) * .2; x.fillText(lines[(k0 + i) % lines.length], 6, 12 + i * 12 - off); } x.globalAlpha = 1; data.t.needsUpdate = true;
  }
  draw(0); return { radar: radar.t, map: map.t, data: data.t, draw };
}
// merge every static mesh under root into one mesh per material (animated parts and lights are left alone)
function hqBatch(root) {
  root.updateMatrixWorld(true); const dyn = new Set(G.dyn), groups = new Map(), drop = [];
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.userData.keep) return; let p = o; while (p) { if (dyn.has(p)) return; p = p.parent; }
    const k = o.material.uuid + (o.castShadow ? 's' : ''); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const pos = [], nor = [], uv = [], col = [], vc = !!list[0].material.vertexColors;   // baked pieces (the zombie) carry vertex colours
    for (const o of list) { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
      pos.push(g.attributes.position.array); nor.push(g.attributes.normal.array); uv.push(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2));
      if (vc) col.push(g.attributes.color ? g.attributes.color.array : new Float32Array(g.attributes.position.count * 3).fill(1)); g.dispose(); drop.push(o); }
    const cat = arrs => { const n = arrs.reduce((s, a) => s + a.length, 0), out = new Float32Array(n); let i = 0; for (const a of arrs) { out.set(a, i); i += a.length; } return out; };
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(cat(pos), 3)); bg.setAttribute('normal', new THREE.BufferAttribute(cat(nor), 3)); bg.setAttribute('uv', new THREE.BufferAttribute(cat(uv), 2)); if (vc) bg.setAttribute('color', new THREE.BufferAttribute(cat(col), 3));
    const mm = new THREE.Mesh(bg, list[0].material); mm.castShadow = list[0].castShadow; mm.receiveShadow = true; G.world.add(mm);
  }
  for (const o of drop) o.parent && o.parent.remove(o);
}
function buildHQ() {
  clearWorld(); MAT_STD = true; G.r.toneMapping = THREE.ACESFilmicToneMapping;
  const lc = (HQ_LIGHTS.find(l => l[0] === S.hq.light) || HQ_LIGHTS[0])[1], fc = FURN_COL[S.hq.furn] || FURN_COL.f0;
  G.scene.background = new THREE.Color('#06090f'); G.scene.fog = new THREE.FogExp2('#06090f', .028); makeEnvMap('#141618', '#2a2c30', mixCol(lc, '#fff4e0', .65)); G.r.toneMappingExposure = 1.15;
  G.sun.intensity = .55; G.sun.position.set(6, 20, 8); G.sun.target.position.set(0, 0, 0); G.hemi.intensity = .7; G.hemi.color.set(mixCol(lc, '#fff2e0', .88)); G.hemi.groundColor.set('#1a1814');
  const W = G.world, scr = hqScreens(lc), r = rng(4242);
  const sm = (c, o = {}) => mat(c, Object.assign({ metalness: .35, roughness: .55 }, o));
  const B = (p, c, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, o) => { const m = M('box', typeof c === 'string' ? sm(c, o) : c, x, y, z, sx, sy, sz, rx, ry, rz); m.castShadow = sx * sy * sz > .02; m.receiveShadow = true; p.add(m); return m; };
  const C = (p, c, x, y, z, rad, h, seg = 16, o) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, seg), typeof c === 'string' ? sm(c, o) : c); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; p.add(m); return m; };
  const glow = (c, k = 1.6) => glowMat(c, k);
  const screen = (p, tex, x, y, z, w, h, ry = 0) => { B(p, '#0e1116', x, y, z - .03, w + .08, h + .08, .05, 0, ry); const s = M('plane', new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), x, y, z, w, h, 1, 0, ry); s.userData.keep = true; p.add(s); return s; };
  // hall: polished concrete floor with a ring inlay, octagonal outer wall, ceiling with beams
  const fl = M('cyl', mat('#20262f', { metalness: .45, roughness: .32, map: panelTex() }), 0, -.05, 0, 30, .1, 30); fl.receiveShadow = true; W.add(fl);
  W.add(M('tor', glow(lc, 1.2), 0, .02, 0, 6.2, 6.2, .6, PI / 2)); W.add(M('tor', sm('#3a4250', { metalness: .8, roughness: .3 }), 0, .02, 0, 7.4, 7.4, 1, PI / 2));
  const ow = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 7, 8, 1, true), new THREE.MeshStandardMaterial({ color: '#232a34', metalness: .4, roughness: .7, side: THREE.BackSide, map: panelTex() })); ow.position.y = 3.5; W.add(ow);
  const ceil = M('cyl', sm('#151a22', { roughness: .8 }), 0, 6.4, 0, 28, .2, 28); W.add(ceil);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; B(W, '#2c333e', Math.sin(a) * 5, 6.15, Math.cos(a) * 5, .35, .3, 10, 0, a, 0, { metalness: .7, roughness: .4 }); }
  W.add(M('tor', glow(lc, 1.4), 0, 6.25, 0, 3.4, 3.4, .5, PI / 2)); C(W, '#0e1218', 0, 6.28, 0, 1.6, .05, 24);
  // pillars between the rooms, each with a light strip
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, px = Math.sin(a) * 8.75, pz = Math.cos(a) * 8.75;
    B(W, '#2a313c', px, 3.2, pz, 1.1, 6.4, 1.1, 0, a, 0, { metalness: .6, roughness: .45 });
    B(W, glow(lc, 1.5), px - Math.sin(a) * .56, 2.6, pz - Math.cos(a) * .56, .1, 4.2, .04, 0, a);
    B(W, '#3a4250', px, .15, pz, 1.3, .3, 1.3, 0, a, 0, { metalness: .7, roughness: .3 }); }
  // central holo table: hexagonal base, glowing top, rotating globe and a drone flying a circuit
  C(W, '#2a313c', 0, .45, 0, 1.25, .9, 6, { metalness: .7, roughness: .35 }); C(W, '#11161d', 0, .93, 0, 1.4, .08, 6); const top = C(W, glow(lc, .9), 0, .975, 0, 1.25, .02, 6);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + PI / 6; B(W, '#3a4250', Math.sin(a) * 1.18, .45, Math.cos(a) * 1.18, .06, .9, .3, 0, a, 0, { metalness: .8, roughness: .3 }); }
  const beam = M('cyl', new THREE.MeshBasicMaterial({ color: lc, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 1.9, 0, 2.2, 1.8, 2.2); W.add(beam);
  const globe = M('sph', new THREE.MeshBasicMaterial({ color: lc, wireframe: true, transparent: true, opacity: .7 }), 0, 1.95, 0, 1.2, 1.2, 1.2); W.add(anim(globe, (o, t) => { o.rotation.y = t * .35; }));
  const orbit = M('tor', new THREE.MeshBasicMaterial({ color: lc, transparent: true, opacity: .6 }), 0, 1.95, 0, 1.7, 1.7, .25, PI / 2 + .3); W.add(anim(orbit, (o, t) => { o.rotation.z = t * .5; }));
  const dr = new THREE.Group(); droneBody(dr, .18, '#e8eef5', lc); W.add(anim(dr, (o, t) => { const a = t * .5; o.position.set(Math.sin(a) * 2.2, 2.7 + Math.sin(t * 1.3) * .15, Math.cos(a) * 2.2); o.rotation.y = a + PI / 2; if (o.userData.rotors) o.userData.rotors.forEach(q => q.rotation.y = t * 30); }));
  // floating dust in the light
  { const n = 260, pa = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pa[i * 3] = r.r(-11, 11); pa[i * 3 + 1] = r.r(.2, 6); pa[i * 3 + 2] = r.r(-11, 11); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#cfe6ff', size: .035, transparent: true, opacity: .45, depthWrite: false })); W.add(anim(pts, (o, t) => { o.position.y = Math.sin(t * .2) * .2; o.rotation.y = t * .01; })); }
  const cl_ = new THREE.PointLight(mixCol(lc, '#ffffff', .6), 1.1, 26); cl_.position.set(0, 5.5, 0); W.add(cl_);
  // a warm spotlight that swings to whichever room is selected
  const spot = new THREE.SpotLight('#fff1dc', 2.2, 18, .55, .6, 1.2); spot.position.set(0, 6, 0); W.add(spot); W.add(spot.target);
  W.add(anim(new THREE.Object3D(), (o, t) => { const a = MENU.focus / 8 * TAU + PI / 8, tx = Math.sin(a) * (HQ_R - 1), tz = Math.cos(a) * (HQ_R - 1); spot.target.position.x = lp(spot.target.position.x, tx, .08); spot.target.position.z = lp(spot.target.position.z, tz, .08); spot.target.position.y = 1; spot.position.set(Math.sin(a) * 4, 5.8, Math.cos(a) * 4); }));
  const ownBl = S.owned.bl.filter(id => BBY[id]);
  HQ_ROOMS.forEach((rm, i) => {
    const a = i / 8 * TAU + PI / 8, g = new THREE.Group(), lv = S.hq[rm.id]; g.position.set(Math.sin(a) * HQ_R, 0, Math.cos(a) * HQ_R); g.rotation.y = a + PI; W.add(g);
    // the alcove: floor, side walls, back wall, ceiling, header with a lit sign
    const wallC = '#34373d', trim = lv ? lc : '#3a4250';
    B(g, '#1a1f27', 0, .06, -.8, 5.6, .12, 4.6, 0, 0, 0, { metalness: .5, roughness: .35 }); B(g, glow(trim, lv ? 1.6 : .4), 0, .125, 1.47, 5.6, .02, .06);
    for (const s of [-1, 1]) { B(g, wallC, s * 2.9, 2, -.85, .25, 4, 4.4); B(g, glow(trim, lv ? 1.2 : .3), s * 2.76, 2, 1.1, .03, 3.6, .06); }
    B(g, '#3a3c40', 0, 2, -3.1, 5.6, 4, .2, 0, 0, 0, { metalness: .2, roughness: .8 });
    B(g, '#161b22', 0, 4.05, -.85, 6, .2, 4.6); B(g, glow(lv ? mixCol(lc, '#ffffff', .6) : '#3a4250', lv ? 1.3 : .3), 0, 3.93, -.9, 4.4, .04, .12); B(g, glow(lv ? mixCol(lc, '#ffffff', .6) : '#3a4250', lv ? 1.3 : .3), 0, 3.93, -2.2, 4.4, .04, .12);
    B(g, '#1d232c', 0, 3.6, 1.35, 6.05, .7, .18, 0, 0, 0, { metalness: .6, roughness: .4 });
    const sign = M('plane', new THREE.MeshBasicMaterial({ map: hqSignTex(rm.name, lv, lc), toneMapped: false }), 0, 3.6, 1.45, 3.2, .6); sign.userData.keep = true; g.add(sign);
    for (let k = 0; k < 5; k++) B(g, k < lv ? glow(lc, 2) : sm('#20262f'), -.8 + k * .4, .135, 1.25, .28, .03, .08);
    if (!lv) { // under construction: striped barrier, crates, a work light
      const tape = canvasTex('hqtape', 64, 16, (x, w, h) => { x.fillStyle = '#ffd23f'; x.fillRect(0, 0, w, h); x.fillStyle = '#16181e'; for (let k = -2; k < 8; k++) { x.beginPath(); x.moveTo(k * 12, 0); x.lineTo(k * 12 + 8, 0); x.lineTo(k * 12 + 2, h); x.lineTo(k * 12 - 6, h); x.fill(); } }, [6, 1]);
      for (const y of [.55, 1.05]) B(g, mat('#ffffff', { map: tape, roughness: .6 }), 0, y, .9, 4.6, .14, .04);
      for (const s of [-1, 1]) { B(g, '#3a4250', s * 2.3, .6, .9, .08, 1.2, .08); B(g, '#ff7a2a', s * 2.3, .05, .9, .4, .06, .4); }
      B(g, '#7a5a38', -1.2, .4, -1.6, .8, .8, .8, 0, .2); B(g, '#7a5a38', -1.1, 1.1, -1.7, .6, .6, .6, 0, -.3); B(g, '#6a4e30', 1.3, .35, -2, 1, .7, .7, 0, .5);
      C(g, '#2a2e36', .5, .7, -1, .04, 1.4, 8); B(g, glow('#fff1c8', 2), .5, 1.45, -1, .25, .18, .1);
    }
    const n = lv; // how much stuff the room holds grows with its level
    switch (rm.id) {
      case 'display': { // a lit gun wall: rifles on pegs over a pegboard, glass cabinets, an ammo bench
        B(g, '#3a2e24', 0, 2, -2.95, 5, 3.4, .06, 0, 0, 0, { roughness: .8 });
        const peg = canvasTex('hqpeg', 64, 64, (x, w, h) => { x.fillStyle = '#4a3a2c'; x.fillRect(0, 0, w, h); x.fillStyle = '#21180f'; for (let yy = 4; yy < h; yy += 8) for (let xx = 4; xx < w; xx += 8) { x.beginPath(); x.arc(xx, yy, 1.3, 0, TAU); x.fill(); } }, [10, 7]);
        B(g, mat('#ffffff', { map: peg, roughness: .85 }), 0, 2, -2.9, 4.8, 3.2, .03);
        const cnt = Math.min(hqPerk('display', lv).n, ownBl.length, 2 + n * 2, 10);
        for (let k = 0; k < cnt; k++) { const col = k % 2, row = Math.floor(k / 2), m = blasterModel(BBY[ownBl[ownBl.length - 1 - k]], null, null); m.scale.setScalar(2 / m.userData.len); m.position.set(-1.15 + col * 2.3 - (m.userData.cx || 0) * 2 / m.userData.len, 3.2 - row * .62, -2.8); g.add(m);
          for (const s of [-.5, .5]) B(g, '#8a94a3', -1.15 + col * 2.3 + s, 3.2 - row * .62 - .1, -2.83, .03, .03, .1, 0, 0, 0, { metalness: .9, roughness: .3 }); }
        if (n >= 3) for (const s of [-1, 1]) { B(g, '#1a1f27', s * 2.35, .45, -1.4, .7, .9, .7); g.add(M('box', new THREE.MeshPhysicalMaterial({ color: '#cfefff', transparent: true, opacity: .18, roughness: 0, metalness: 0 }), s * 2.35, 1.75, -1.4, .7, 1.7, .7)); B(g, glow(lc, 1.5), s * 2.35, 2.62, -1.4, .6, .03, .6);
          const id = ownBl[s < 0 ? 0 : Math.min(1, ownBl.length - 1)]; if (id) { const m = blasterModel(BBY[id], null, null); m.scale.setScalar(1.45 / m.userData.len); m.rotation.z = PI / 2; m.position.set(s * 2.35, 1.75, -1.4); g.add(m); } }
        B(g, '#3a414d', 0, .45, -.2, 2.6, .08, .9, 0, 0, 0, { metalness: .6 }); for (const s of [-1, 1]) B(g, '#2a2e36', s * 1.2, .22, -.2, .08, .44, .8);
        for (let k = 0; k < Math.min(6, 1 + n); k++) { B(g, ['#4a5a32', '#6a5a2a', '#3a4a5a'][k % 3], -1 + k * .38, .58, -.2 + (k % 2) * .2, .3, .18, .2); B(g, '#c8a03a', -1 + k * .38, .68, -.2 + (k % 2) * .2, .22, .02, .12, 0, 0, 0, { metalness: 1, roughness: .3 }); }
        break; }
      case 'trophy': { // tiered shelves with cups, a centrepiece, velvet ropes and banners
        for (let t = 0; t < 3; t++) B(g, '#2e2620', 0, .35 + t * .55, -2.6 + t * .1 - .0, 4.8, .08, .45 - t * .05, 0, 0, 0, { roughness: .5 }), B(g, '#3a3028', 0, .35 + t * .55 - .27, -2.75, 4.8, .55, .2);
        const cup = (x, y, z, col, s) => { const mm = sm(col, { metalness: 1, roughness: .18 }); const o = turnX([[0, 0], [.12, 0], [.12, .04], [.05, .06], [.03, .16], [.05, .2], [.14, .3], [.16, .44], [.15, .46], [0, .46]], mm, 18); o.rotation.z = PI / 2; o.position.set(x, y, z); o.scale.setScalar(s); g.add(o);
          for (const d of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.06 * s, .012 * s, 6, 12, PI), mm); h.position.set(x + d * .15 * s, y + .36 * s, z); h.rotation.z = d < 0 ? PI / 2 : -PI / 2; g.add(h); } };
        const won = S.trophies.length + S.bosses.length, slots = Math.min(15, 3 + n * 3);
        for (let k = 0; k < slots; k++) { const t = Math.floor(k / 5), x = -1.9 + (k % 5) * .95, y = .4 + t * .55, z = -2.55 + t * .1;
          if (k < won) cup(x, y, z, k < S.trophies.length ? '#ffd23f' : '#c8ccd8', .8); else B(g, '#1a1f27', x, y + .1, z, .3, .2, .05); }
        if (n >= 2) for (const s of [-1, 1]) { C(g, '#c8a03a', s * 1.6, .45, .6, .04, .9, 10, { metalness: 1, roughness: .25 }); g.add(M('sph', sm('#c8a03a', { metalness: 1, roughness: .25 }), s * 1.6, .93, .6, .1, .1, .1)); }
        if (n >= 2) B(g, '#8a1a2a', 0, .78, .6, 3.2, .06, .06, 0, 0, 0, { roughness: .9 });
        if (n >= 4) { C(g, '#2a2e36', 0, .5, -.9, .35, 1, 16); cup(0, 1, -.9, '#ffd23f', 1.9); }
        const ban = canvasTex('hqban' + lc, 64, 128, (x, w, h) => { x.fillStyle = '#7a1424'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd23f'; x.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 9 : 20, aa = k / 10 * TAU - PI / 2; x.lineTo(32 + Math.cos(aa) * rr, 52 + Math.sin(aa) * rr); } x.fill(); x.fillRect(8, 100, 48, 4); });
        for (const s of [-1, 1]) { const b = M('plane', mat('#ffffff', { map: ban, side: THREE.DoubleSide, roughness: .9 }), s * 1.9, 2.8, -2.92, .7, 1.4); g.add(b); }
        break; }
      case 'practice': { // shooting lanes with sliding paper targets and a bench with a rifle on a sandbag
        const lanes = Math.min(4, 1 + n), tgt = canvasTex('hqtgt', 64, 64, (x, w, h) => { x.fillStyle = '#f2ede0'; x.fillRect(0, 0, w, h); for (let k = 5; k > 0; k--) { x.fillStyle = k % 2 ? '#16181e' : '#f2ede0'; x.beginPath(); x.arc(32, 32, k * 6, 0, TAU); x.fill(); } x.fillStyle = '#ff3b3b'; x.beginPath(); x.arc(32, 32, 3, 0, TAU); x.fill(); });
        B(g, '#3a3a3a', 0, 2, -3.0, 5.4, 3.8, .05, 0, 0, 0, { roughness: .95 });
        for (let k = 0; k < lanes; k++) { const lx = -2.1 + (k + .5) * 4.2 / lanes, w = 4.2 / lanes;
          if (k) B(g, '#4a5260', -2.1 + k * w, .9, -1.3, .05, 1.8, 3.2);
          B(g, '#5a6270', lx, 2.6, -1.3, .04, .04, 3.4, 0, 0, 0, { metalness: .8 });
          const holder = new THREE.Group(); holder.position.set(lx, 1.5, -2.6); g.add(holder); holder.add(M('box', sm('#2a2e36'), 0, 1.0, 0, .04, .2, .04));
          holder.add(M('plane', mat('#ffffff', { map: tgt, side: THREE.DoubleSide, roughness: .9 }), 0, .55, 0, .55, .7));
          g.add(anim(holder, (o, t) => { o.position.z = -2.6 + (Math.sin(t * .4 + k * 1.7) * .5 + .5) * 1.4; })); }
        B(g, '#5a4632', 0, .78, .6, 4.4, .08, .7, 0, 0, 0, { roughness: .7 }); for (const s of [-1, 1]) B(g, '#3a3028', s * 2, .38, .6, .1, .76, .6);
        C(g, '#6a5a3a', .4, .88, .55, .12, .25, 10, { roughness: 1 }).rotation.x = PI / 2;
        const id = S.eq.bl; if (BBY[id]) { const m = blasterModel(BBY[id], S.eq.sk, null); m.scale.setScalar(1.3 / m.userData.len); m.rotation.y = PI / 2; m.position.set(.45, .98, .9); g.add(m); }
        if (n >= 3) { const z = personModel({ r: .5 }, rng(9), 'zombie'); z.position.set(1.8, .12, -2.5); z.rotation.y = 0; g.add(z); }
        B(g, '#1a1f27', -1.4, .95, .6, .3, .2, .2); B(g, glow('#ff3b3b', 2), -1.4, .95, .71, .2, .06, .01);
        break; }
      case 'control': { // a wall of live screens, a desk with monitors and keyboards, a chair, server racks with blinking lights
        const cols = Math.min(4, 2 + Math.ceil(n / 2)); for (let k = 0; k < cols; k++) { const w = 4.8 / cols; screen(g, [scr.map, scr.radar, scr.data, scr.map][k], -2.4 + (k + .5) * w, 2.5, -2.92, w - .14, 1.3); }
        if (n >= 2) screen(g, scr.data, 0, 1.25, -2.92, 2.4, .5);
        B(g, '#2a2e36', 0, .78, -.9, 3.6, .07, 1, 0, 0, 0, { metalness: .6 }); B(g, '#1d2129', 0, .4, -1.35, 3.6, .76, .08); for (const s of [-1, 1]) B(g, '#1d2129', s * 1.75, .4, -.9, .08, .76, .95);
        const mons = Math.min(4, 1 + n); for (let k = 0; k < mons; k++) { const x = -1.2 + (k + .5) * 2.4 / mons; screen(g, [scr.radar, scr.data, scr.map, scr.radar][k], x, 1.18, -1.15, .5, .32, 0); B(g, '#16181e', x, .93, -1.15, .06, .25, .06); B(g, '#16181e', x, .83, -1.1, .2, .02, .14);
          B(g, '#1a1d24', x, .825, -.7, .42, .02, .14); }
        const chair = new THREE.Group(); chair.position.set(0, 0, .25); g.add(chair); B(chair, '#20242c', 0, .52, 0, .55, .1, .55); B(chair, '#20242c', 0, .95, .26, .55, .75, .08, -.1); C(chair, '#3a414d', 0, .27, 0, .04, .45, 8);
        for (let k = 0; k < 5; k++) { const aa = k / 5 * TAU; B(chair, '#3a414d', Math.sin(aa) * .18, .06, Math.cos(aa) * .18, .05, .04, .36, 0, aa); }
        if (n >= 2) for (const s of [-1, 1]) { B(g, '#16191f', s * 2.3, 1.1, -2.2, .7, 2.2, .7); for (let k = 0; k < 8; k++) { const led = M('box', glow(k % 3 ? '#2aff8a' : '#ffb020', 2), s * 2.3 + .2, .3 + k * .24, -1.84, .05, .03, .01); g.add(anim(led, (o, t) => o.visible = Math.sin(t * (3 + k) + s * k) > -.3)); } }
        if (n >= 4) { const dish = new THREE.Group(); dish.position.set(-2.1, 3.1, -.5); g.add(dish); dish.add(M('sph', sm('#c8ccd4', { metalness: .6 }), 0, 0, 0, .5, .2, .5)); g.add(anim(dish, (o, t) => o.rotation.y = t * .8)); }
        break; }
      case 'cases': { // museum cases on turned pedestals with spinning data cores and brass plaques
        const cnt = Math.min(8, 2 + n * 2 - (n ? 1 : 0)), have = S.coll.length;
        for (let k = 0; k < cnt; k++) { const row = Math.floor(k / 4), x = -1.8 + (k % 4) * 1.2, z = -2.1 + row * 1.25;
          const ped = turnX([[0, 0], [.32, 0], [.32, .06], [.22, .1], [.2, .75], [.28, .8], [.3, .86], [0, .86]], sm('#2a2e36', { metalness: .6, roughness: .3 }), 16); ped.rotation.z = PI / 2; ped.position.set(x, .12, z); g.add(ped);
          g.add(M('box', new THREE.MeshPhysicalMaterial({ color: '#d8f4ff', transparent: true, opacity: .16, roughness: 0, metalness: 0 }), x, 1.28, z, .5, .55, .5));
          B(g, '#c8a03a', x, .9, z + .29, .24, .08, .01, 0, 0, 0, { metalness: 1, roughness: .3 });
          if (k < have) g.add(anim(M('oct', glow('#5affd2', 2.2), x, 1.25, z, .2, .26, .2), (o, t) => { o.rotation.y = t * 1.2 + k; o.position.y = 1.25 + Math.sin(t * 1.5 + k) * .04; })); }
        break; }
      case 'decor': { // the lounge: rug, sofa, armchair, coffee table, lamp, plants, bookshelf, TV, then fridge, arcade, aquarium
        const rug = canvasTex('hqrug' + fc[1], 64, 64, (x, w, h) => { x.fillStyle = fc[1]; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 3; x.strokeRect(6, 6, w - 12, h - 12); x.strokeRect(14, 14, w - 28, h - 28); });
        g.add(M('plane', mat('#ffffff', { map: rug, roughness: 1 }), 0, .125, -.9, 3.6, 2.4, 1, -PI / 2));
        const sofa = (x, z, w, ry) => { const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); B(s, fc[0], 0, .38, 0, w, .3, .8, 0, 0, 0, { roughness: .85 }); B(s, fc[0], 0, .72, -.32, w, .6, .18, 0, 0, 0, { roughness: .85 });
          for (const d of [-1, 1]) B(s, fc[0], d * (w / 2 - .09), .58, 0, .18, .45, .8, 0, 0, 0, { roughness: .85 }); for (let k = 0; k < Math.round(w / .7); k++) B(s, mixCol(fc[0], '#ffffff', .12), -w / 2 + .2 + (k + .5) * (w - .4) / Math.round(w / .7), .58, .02, (w - .4) / Math.round(w / .7) - .04, .12, .64, 0, 0, 0, { roughness: .9 });
          for (const d of [-1, 1]) for (const e of [-1, 1]) B(s, '#1a1a1a', d * (w / 2 - .1), .1, e * .3, .06, .2, .06); };
        sofa(0, -2.3, 2.6, 0); if (n >= 2) sofa(-1.95, -.9, 1, PI / 2);
        B(g, fc[1], 0, .42, -1.1, 1.3, .06, .7, 0, 0, 0, { metalness: .5, roughness: .3 }); for (const d of [-1, 1]) for (const e of [-1, 1]) B(g, '#2a2a2a', d * .58, .22, -1.1 + e * .28, .04, .38, .04);
        B(g, '#c84a4a', -.25, .46, -1.1, .3, .02, .22, 0, .2); B(g, '#4a7ac8', .2, .46, -1.05, .28, .02, .2, 0, -.3);
        C(g, '#2a2a2a', 2.1, .9, -2.4, .025, 1.6, 8); const shade = new THREE.Mesh(new THREE.CylinderGeometry(.16, .26, .3, 16, 1, true), mat('#f2e6c8', { emissive: new THREE.Color('#ffd8a0'), emissiveIntensity: .7, side: THREE.DoubleSide })); shade.position.set(2.1, 1.75, -2.4); g.add(shade);
        const plant = (x, z, h) => { C(g, '#8a5a3a', x, .25, z, .18, .3, 12); for (let k = 0; k < 7; k++) { const aa = k / 7 * TAU, l = M('cone', sm(k % 2 ? '#2f7a3a' : '#3f9a4a', { roughness: .8 }), x + Math.sin(aa) * .08, .45 + h * .5, z + Math.cos(aa) * .08, .12, h, .05, Math.cos(aa) * .4, 0, -Math.sin(aa) * .4); g.add(l); } };
        plant(-2.3, -2.6, .9); if (n >= 2) plant(2.3, .4, .7);
        B(g, '#3a2a1e', 2.25, 1.3, -1.2, .45, 2.4, 1.2, 0, 0, 0, { roughness: .7 }); for (let s = 0; s < 4; s++) for (let k = 0; k < 7; k++) B(g, ['#8a2a2a', '#2a4a8a', '#3a6a3a', '#c8a03a', '#5a3a6a'][(s * 7 + k) % 5], 2.15, .42 + s * .55 + .14, -1.6 + k * .12, .26, .3 + ((k * 7 + s) % 3) * .04, .09);
        screen(g, scr.map, 0, 1.95, -2.98, 1.6, .9);
        if (n >= 3) { B(g, '#e8eef5', -2.3, .55, .5, .5, .9, .5, 0, 0, 0, { metalness: .4, roughness: .3 }); B(g, '#8a94a3', -2.06, .7, .5, .02, .3, .04); }
        if (n >= 4) { const ar = new THREE.Group(); ar.position.set(1.7, 0, .6); ar.rotation.y = -.5; g.add(ar); B(ar, '#1a1030', 0, .9, 0, .6, 1.8, .55); screen(ar, scr.radar, 0, 1.3, .28, .42, .34); B(ar, glow('#ff3df0', 2), 0, 1.75, .28, .5, .08, .02); B(ar, '#2a2a3a', 0, .95, .32, .5, .06, .2); }
        if (n >= 5) { const tank = M('box', new THREE.MeshPhysicalMaterial({ color: '#7ad8ff', transparent: true, opacity: .3, roughness: 0 }), -1.4, 1.35, -2.95 + .3, 1.2, .6, .4); g.add(tank);
          for (let k = 0; k < 3; k++) g.add(anim(M('sph', glow(['#ff8a2a', '#ffd23f', '#ff4fd8'][k], .8), 0, 0, 0, .09, .05, .03), (o, t) => { o.position.set(-1.4 + Math.sin(t * .7 + k * 2) * .45, 1.3 + Math.sin(t * 1.3 + k) * .12, -2.65 + Math.cos(t * .5 + k) * .1); o.rotation.y = Math.cos(t * .7 + k * 2) > 0 ? 0 : PI; })); }
        break; }
      case 'wall': { // an oak honour wall of framed plaques and hanging medals under picture lights
        B(g, '#4a3220', 0, 2, -2.95, 5, 3.4, .06, 0, 0, 0, { roughness: .6 });
        const got = Object.keys(S.ach).length, slots = Math.min(30, 6 + n * 5);
        for (let k = 0; k < slots; k++) { const x = -2 + (k % 6) * .8, y = 3.2 - Math.floor(k / 6) * .55, on = k < got;
          B(g, on ? '#2a1a10' : '#2e2620', x, y, -2.9, .5, .38, .03); if (on) { B(g, k % 5 ? '#c8ccd8' : '#ffd23f', x, y, -2.88, .38, .26, .01, 0, 0, 0, { metalness: 1, roughness: .25 }); B(g, '#16181e', x, y - .06, -2.875, .26, .03, .005); } }
        for (let k = 0; k < Math.min(5, n); k++) { const x = -1.6 + k * .8; B(g, ['#c83a3a', '#3a6ac8', '#3ac87a', '#c8a03a', '#8a3ac8'][k], x, .55 + .45, -2.88, .08, .3, .01); const md = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .02, 18), sm('#ffd23f', { metalness: 1, roughness: .2 })); md.rotation.x = PI / 2; md.position.set(x, .78, -2.87); g.add(md); }
        if (n >= 2) { B(g, '#3a2a1e', 0, .55, -.6, .5, 1, .4); B(g, '#5a4632', 0, 1.08, -.6, .6, .06, .45, -.25); }
        for (let k = 0; k < 3; k++) B(g, '#c8a03a', -1.6 + k * 1.6, 3.62, -2.8, .5, .04, .08, 0, 0, 0, { metalness: 1 });
        break; }
      case 'upgrade': { // a workbench with a vise holding your rifle, a pegboard of tools, robot arms, a red tool chest
        B(g, '#4a3a2c', 0, 2.1, -2.93, 4.8, 2.2, .04, 0, 0, 0, { roughness: .85 });
        const tool = (x, y, k) => { if (k % 3 === 0) { B(g, '#8a94a3', x, y, -2.88, .04, .4, .02, 0, 0, 0, { metalness: .9 }); B(g, '#8a94a3', x, y + .2, -2.88, .12, .06, .02, 0, 0, 0, { metalness: .9 }); }
          else if (k % 3 === 1) { B(g, '#c83a3a', x, y - .12, -2.88, .06, .2, .04); B(g, '#8a94a3', x, y + .1, -2.88, .015, .25, .015, 0, 0, 0, { metalness: .9 }); }
          else { B(g, '#5a4632', x, y - .05, -2.88, .04, .35, .03); B(g, '#3a414d', x, y + .14, -2.88, .16, .07, .05, 0, 0, 0, { metalness: .8 }); } };
        for (let k = 0; k < 6 + n * 2; k++) tool(-2.1 + (k % 8) * .6, 2.8 - Math.floor(k / 8) * .65, k);
        B(g, '#5a4632', 0, .9, -1.6, 3.6, .1, 1.1, 0, 0, 0, { roughness: .6 }); for (const s of [-1, 1]) for (const e of [-1, 1]) B(g, '#2a2e36', s * 1.7, .43, -1.6 + e * .45, .08, .86, .08, 0, 0, 0, { metalness: .7 });
        B(g, '#2a2e36', -.9, 1.05, -1.4, .3, .2, .25, 0, 0, 0, { metalness: .8 }); B(g, '#3a414d', -.9, 1.18, -1.4, .3, .06, .1, 0, 0, 0, { metalness: .8 });
        const id = S.eq.bl; if (BBY[id]) { const m = blasterModel(BBY[id], S.eq.sk, null); m.scale.setScalar(1.6 / m.userData.len); m.position.set(-(m.userData.cx || 0) * 1.6 / m.userData.len, 1.12, -1.4); g.add(m); }
        for (let k = 0; k < n; k++) { const arm = new THREE.Group(), x = -1.4 + k * .7; arm.position.set(x, .95, -2.0); g.add(arm); C(arm, '#3a414d', 0, .06, 0, .1, .12, 12, { metalness: .8 });
          const up = new THREE.Group(); up.position.y = .12; arm.add(up); B(up, '#ffb020', 0, .3, 0, .08, .6, .08); const fore = new THREE.Group(); fore.position.y = .6; up.add(fore); B(fore, '#ffb020', 0, .22, .1, .07, .07, .45, -.8); B(fore, glow(lc, 2), 0, .4, .3, .05, .05, .05);
          g.add(anim(arm, (o, t) => { up.rotation.x = .5 + Math.sin(t * .9 + k) * .25; fore.rotation.x = .4 + Math.sin(t * 1.3 + k * 2) * .3; o.rotation.y = Math.sin(t * .5 + k) * .6; })); }
        B(g, '#b82a2a', 2.1, .6, -.6, .7, 1.2, .55, 0, 0, 0, { metalness: .5, roughness: .35 }); for (let k = 0; k < 5; k++) B(g, '#c8ccd4', 2.1, .2 + k * .22, -.32, .4, .03, .02, 0, 0, 0, { metalness: .9 });
        const lampA = C(g, '#2a2e36', -1.6, 1.6, -2.0, .02, 1.3, 8); B(g, glow('#fff1c8', 2.2), -1.2, 2.2, -1.6, .5, .05, .12);
        if (n >= 5) g.add(anim(M('sph', glow('#ffd27a', 3), -.9, 1.25, -1.3, .03, .03, .03), (o, t) => { o.visible = Math.sin(t * 13) > .4; o.position.y = 1.25 + Math.random() * .08; }));
        break; }
    }
  });
  hqBatch(W);
  MENU.focus = UI.hqSel; G.cam.fov = 58; G.cam.updateProjectionMatrix();
  LOOP.hqScr = scr;
}
