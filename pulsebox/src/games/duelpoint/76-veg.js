  /* ---------- Family friendly mode (CFG.family) ----------
     Every gun is a fruit or a vegetable, roughly the gun's shape: the body runs along the barrel from the muzzle back, the
     grip is a smaller one where your hand holds it, the magazine a bunch of grapes or peas (it still drops out on a reload),
     and the long guns wear their leaves where the stock was. Your hands stay. Called by gunModel once the gun is built. */
  const VEG_OF = {
    pip: { b: 'banana' }, wasp: { b: 'chili' }, quill: { b: 'cucumber', g: 'pickle' }, hammer: { b: 'eggplant', g: 'eggplant' }, stub: { b: 'peapod', g: 'carrot' },
    gnat: { b: 'pepper', g: 'pepperY', m: 'grapes' }, hornet: { b: 'pickle', g: 'pickle', m: 'grapes' }, breaker: { b: 'corn', g: 'corn', m: 'peas' }, thresher: { b: 'zucchini', g: 'carrot', m: 'peas' },
    mako: { b: 'carrot', g: 'carrot', m: 'grapes' }, paladin: { b: 'eggplant', g: 'eggplant', m: 'peas' }, vesper: { b: 'cucumber', g: 'pickle', m: 'grapes' }, lancer: { b: 'parsnip', g: 'parsnip', m: 'grapes' },
    kite: { b: 'leek', g: 'carrot', m: 'peas' }, longbow: { b: 'celery', g: 'carrot', m: 'peas' }, torrent: { b: 'watermelon', g: 'pickle', m: 'grapes' }, knife: { b: 'carrot' } };
  const vHex = h => { const c = flc(h); return [c.r, c.g, c.b]; }, vMix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const vRound = (t, p = .55) => .14 + .86 * Math.pow(Math.max(0, Math.sin(Math.PI * t)), p), vCap = t => Math.sqrt(Math.max(.02, 1 - Math.pow(Math.max(0, (t - .86) / .14), 2)));
  // each kind: colour (by where along it, t from the front, and round it, a), thickness along it, its surface, leaves
  const VEG = {
    banana: { c: (t, a) => t < .05 || t > .95 ? vHex('#5a3a12') : vMix(vHex('#f6d83c'), vHex('#c9b02a'), .5 + .5 * Math.cos(a * 5)), r: t => vRound(t, .5), sides: 5, bend: 1 },
    chili: { c: () => vHex('#d8261c'), r: t => (.12 + .88 * Math.pow(t, .55)) * vCap(t), bend: 1, leaf: 'stem' },
    cucumber: { c: (t, a) => vMix(vHex('#2f7a2e'), vHex('#7fbf4a'), Math.max(0, Math.cos(a * 6)) * .45), r: t => vRound(t, .35), bump: (t, a) => 1 + .05 * Math.sin(t * 70) * Math.sin(a * 7) },
    pickle: { c: () => vHex('#6a8f2c'), r: t => vRound(t, .4), bump: (t, a) => 1 + .09 * Math.max(0, Math.sin(t * 46) * Math.sin(a * 6)) },
    eggplant: { c: () => vHex('#4a1f5c'), r: t => (.4 + .6 * Math.pow(t, 1.1)) * vCap(t), leaf: 'cap', gloss: 1 },
    peapod: { c: () => vHex('#5fae3c'), r: t => vRound(t, .45), flat: .55, peas: 1 },
    carrot: { c: (t, a) => vMix(vHex('#f07a1e'), vHex('#d65e12'), .5 + .5 * Math.sin(t * 60)), r: t => (.1 + .9 * Math.pow(t, .7)) * vCap(t), bump: t => 1 - .04 * Math.max(0, Math.sin(t * 60)), leaf: 'top' },
    parsnip: { c: () => vHex('#efe2c0'), r: t => (.1 + .9 * Math.pow(t, .7)) * vCap(t), leaf: 'top' },
    pepper: { c: () => vHex('#d42a1f'), r: t => vRound(t, .35), bump: (t, a) => 1 + .14 * Math.cos(a * 4), leaf: 'stemF', gloss: 1 },
    pepperY: { c: () => vHex('#f2c21c'), r: t => vRound(t, .35), bump: (t, a) => 1 + .14 * Math.cos(a * 4), gloss: 1 },
    zucchini: { c: (t, a) => vMix(vHex('#2d5e22'), vHex('#6f9a4a'), (Math.sin(a * 9 + t * 40) > .7) * .6), r: t => vRound(t, .3) },
    corn: { c: (t, a) => Math.sin(t * 90) > .75 || Math.sin(a * 14) > .8 ? vHex('#c7961e') : vHex('#f4d13c'), r: t => vRound(t, .4), bump: (t, a) => 1 + .05 * Math.max(0, Math.sin(t * 90) * Math.sin(a * 14)), leaf: 'husk' },
    leek: { c: t => vMix(vHex('#f2f0e2'), vHex('#3f8a2e'), Math.min(1, Math.max(0, (t - .35) / .4))), r: t => .55 + .45 * vCap(t) * Math.min(1, t * 8), leaf: 'top' },
    celery: { c: (t, a) => vMix(vHex('#9bd36a'), vHex('#c8ec98'), Math.max(0, Math.cos(a * 8))), r: t => .5 + .5 * Math.min(1, t * 6) * vCap(t), bump: (t, a) => 1 + .08 * Math.cos(a * 8), flat: .75, leaf: 'top' },
    watermelon: { c: (t, a) => Math.sin(a * 9 + Math.sin(t * 12) * .8) > .3 ? vHex('#1d4a18') : vHex('#4f9a3a'), r: t => vRound(t, .45), fat: 1.5, gloss: 1 } };
  const VMAT = {};
  const vegMat = (key, o) => VMAT[key + (X && X.low ? 'L' : '')] || (VMAT[key + (X && X.low ? 'L' : '')] = X && X.low ? new THREE.MeshLambertMaterial(Object.assign({ side: THREE.DoubleSide }, o)) : new THREE.MeshStandardMaterial(Object.assign({ side: THREE.DoubleSide, roughness: .5, metalness: 0 }, o)));
  // a tube round a path (path(t) gives [x, y, z], t from 0 to 1), as thick as rad(t), shaped by bump(t, a), coloured by col(t, a)
  function vegTube(path, rad, sides, rings, col, bump, flat = 1) {
    const P = [], C = [], I = [];
    for (let i = 0; i <= rings; i++) { const t = i / rings, p = path(t), q = path(Math.min(1, t + .01)), q0 = path(Math.max(0, t - .01)); let tx = q[0] - q0[0], ty = q[1] - q0[1], tz = q[2] - q0[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      const ux = 0, uy = tz, uz = -ty;   // (up, square to the path in its own plane; the side is x)
      for (let j = 0; j <= sides; j++) { const a = j / sides * TAU, r = rad(t) * (bump ? bump(t, a) : 1), cx = Math.cos(a) * r * flat, cy = Math.sin(a) * r, c = col(t, a);
        P.push(p[0] + cx + ux * cy, p[1] + uy * cy, p[2] + uz * cy); C.push(c[0], c[1], c[2]); } }
    for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
  function vegPiece(kind, path, R, L) { const V = VEG[kind], grp = new THREE.Group(), rings = Math.max(24, Math.round(L / .006));
    grp.add(new THREE.Mesh(vegTube(path, t => R * (V.fat || 1) * V.r(t), V.sides || 16, rings, V.c, V.bump, V.flat || 1), vegMat('v' + (V.gloss ? 'g' : ''), { vertexColors: true, roughness: V.gloss ? .25 : .55 })));
    const leafM = vegMat('leaf', { color: flc(kind === 'corn' ? '#a8c060' : '#3f9a2e') }), end = V.leaf === 'stemF' || V.leaf === 'cap' ? 0 : 1, p = path(end), q = path(end ? .97 : .03), dz = p[2] - q[2], dy = p[1] - q[1], ang = Math.atan2(dy, dz);
    const leaf = (len, w, tilt, spin) => { const m = new THREE.Mesh(new THREE.ConeGeometry(w, len, 4), leafM); m.scale.set(1, 1, .3); const h = new THREE.Group(); h.position.set(p[0], p[1], p[2]); h.rotation.x = Math.PI / 2 - ang; const s = new THREE.Group(); s.rotation.set(tilt, spin, 0); m.position.y = len / 2; s.add(m); h.add(s); grp.add(h); };
    if (V.leaf === 'top') for (let i = 0; i < 5; i++) leaf(L * .22, R * .35, (i - 2) * .22, i * 1.3);
    else if (V.leaf === 'husk') for (let i = 0; i < 4; i++) leaf(L * .3, R * .7, (i - 1.5) * .3, i * 1.6);
    else if (V.leaf === 'stem' || V.leaf === 'stemF') leaf(R * 1.4, R * .3, 0, 0);
    else if (V.leaf === 'cap') for (let i = 0; i < 5; i++) leaf(R * .9, R * .5, .7, i * 1.25);
    if (V.peas) for (let i = 0; i < 5; i++) { const pp = path(.15 + i * .17), s = new THREE.Mesh(new THREE.SphereGeometry(R * .42, 10, 8), vegMat('pea', { color: flc('#8fd060') })); s.position.set(pp[0], pp[1] + R * .55, pp[2]); grp.add(s); }
    return grp; }
  const vLine = (z0, y0, z1, y1) => t => [0, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t];
  const vCurve = (a, b, c) => t => { const u = 1 - t; return [0, u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; };   // ([y, z] points)
  function vegify(G, k, parts, bore, grip) {
    const def = VEG_OF[k] || { b: 'cucumber' }, keep = new Set(); for (const n of ['rhand', 'lhand']) if (parts[n]) parts[n].traverse(o => keep.add(o));
    G.updateMatrixWorld(true); const bb = new THREE.Box3(), mb = new THREE.Box3(), gone = [], inMag = o => { for (let q = o; q; q = q.parent) if (q === parts.mag) return true; return false; };
    G.traverse(o => { if (keep.has(o) || !(o.isMesh || o.isPoints || o.isSprite || o.isLine)) return; if (o.isMesh) { bb.expandByObject(o); if (parts.mag && inMag(o)) mb.expandByObject(o); } gone.push(o); });
    for (const o of gone) o.parent && o.parent.remove(o);
    if (bb.isEmpty()) return;
    const by = bore ? bore.y : (bb.min.y + bb.max.y) / 2, zf = bore ? bore.z : bb.min.z, zb = bb.max.z, L = zb - zf, R = cl(Math.max((bb.max.y - by) * .75, L * .055), .013, k === 'knife' ? .014 : .042), V = VEG[def.b];
    const gz = grip ? grip[2] : zb - .05, gy = grip ? grip[1] : by - .06;
    // the body: along the barrel; a banana or a chili bends down at the back into the grip
    if (V.bend) G.add(vegPiece(def.b, vCurve([by, zf], [by + .004, gz + .004], [gy - .045, gz + .03]), R, L));
    else G.add(vegPiece(def.b, vLine(zf, by, zb - (V.leaf === 'top' || V.leaf === 'husk' ? L * .14 : 0), by), R, L));
    if (def.g && grip && k !== 'knife') G.add(vegPiece(def.g, vLine(gz - .004, by - R * .4, gz + .022, gy - .05), L > .5 ? .019 : .015, (by - gy) + .05));
    // the magazine: a bunch hanging in the magazine's place, so a reload still pulls it out and puts it back
    if (def.m && parts.mag && !mb.isEmpty()) { const c = mb.getCenter(new THREE.Vector3()), s = mb.getSize(new THREE.Vector3()), lc = parts.mag.worldToLocal(c.clone()), n = def.m === 'grapes' ? 9 : 6, rr = Math.max(.007, Math.min(s.x, s.z) * .38);
      const mat = vegMat(def.m, { color: flc(def.m === 'grapes' ? '#6b2e7a' : '#7cc04a'), roughness: .3 });
      for (let i = 0; i < n; i++) { const f = i / (n - 1), sp = new THREE.Mesh(new THREE.SphereGeometry(rr, 10, 8), mat); sp.position.set(lc.x + (i % 2 ? rr * .5 : -rr * .5), lc.y + s.y * (.4 - f * .8), lc.z + (i % 3 - 1) * rr * .5); parts.mag.add(sp); } }
  }
