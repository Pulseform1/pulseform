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
    banana: { c: (t, a) => t < .05 || t > .95 || Math.sin(t * 211 + a * 37) * Math.sin(t * 97 - a * 13) > .93 ? vHex('#5a3a12') : vMix(vHex('#f6d83c'), vHex('#c9b02a'), .5 + .5 * Math.cos(a * 5)), r: t => vRound(t, .5), sides: 5, bend: 1 },
    chili: { c: () => vHex('#d8261c'), r: t => (.12 + .88 * Math.pow(t, .55)) * vCap(t), bend: 1, leaf: 'stem' },
    cucumber: { c: (t, a) => vMix(vHex('#2f7a2e'), vHex('#7fbf4a'), Math.max(0, Math.cos(a * 6)) * .45), r: t => vRound(t, .35), bump: (t, a) => 1 + .05 * Math.sin(t * 70) * Math.sin(a * 7), stemB: 1 },
    pickle: { c: () => vHex('#6a8f2c'), r: t => vRound(t, .4), bump: (t, a) => 1 + .09 * Math.max(0, Math.sin(t * 46) * Math.sin(a * 6)), stemB: 1 },
    eggplant: { c: () => vHex('#4a1f5c'), r: t => (.4 + .6 * Math.pow(t, 1.1)) * vCap(t), leaf: 'cap', gloss: 1 },
    peapod: { c: () => vHex('#5fae3c'), r: t => vRound(t, .45), flat: .55, peas: 1 },
    carrot: { c: (t, a) => vMix(vHex('#f07a1e'), vHex('#d65e12'), .5 + .5 * Math.sin(t * 60)), r: t => (.1 + .9 * Math.pow(t, .7)) * vCap(t), bump: t => 1 - .04 * Math.max(0, Math.sin(t * 60)), leaf: 'top' },
    parsnip: { c: () => vHex('#efe2c0'), r: t => (.1 + .9 * Math.pow(t, .7)) * vCap(t), leaf: 'top' },
    pepper: { c: () => vHex('#d42a1f'), r: t => vRound(t, .35), bump: (t, a) => 1 + .14 * Math.cos(a * 4), leaf: 'stemF', gloss: 1 },
    pepperY: { c: () => vHex('#f2c21c'), r: t => vRound(t, .35), bump: (t, a) => 1 + .14 * Math.cos(a * 4), gloss: 1 },
    zucchini: { c: (t, a) => vMix(vHex('#2d5e22'), vHex('#6f9a4a'), (Math.sin(a * 9 + t * 40) > .7) * .6), r: t => vRound(t, .3), stemB: 1 },
    corn: { c: (t, a) => Math.sin(t * 90) > .75 || Math.sin(a * 14) > .8 ? vHex('#c7961e') : vHex('#f4d13c'), r: t => vRound(t, .4), bump: (t, a) => 1 + .05 * Math.max(0, Math.sin(t * 90) * Math.sin(a * 14)), leaf: 'husk' },
    leek: { c: t => vMix(vHex('#f2f0e2'), vHex('#3f8a2e'), Math.min(1, Math.max(0, (t - .35) / .4))), r: t => .55 + .45 * vCap(t) * Math.min(1, t * 8), leaf: 'top' },
    celery: { c: (t, a) => vMix(vHex('#9bd36a'), vHex('#c8ec98'), Math.max(0, Math.cos(a * 8))), r: t => .5 + .5 * Math.min(1, t * 6) * vCap(t), bump: (t, a) => 1 + .08 * Math.cos(a * 8), flat: .75, leaf: 'top' },
    watermelon: { c: (t, a) => Math.sin(a * 9 + Math.sin(t * 12) * .8) > .3 ? vHex('#1d4a18') : vHex('#4f9a3a'), r: t => vRound(t, .45), fat: 1.5, gloss: 1, stemB: 1 } };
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
  function vegPiece(kind, path, R, L, face) { const V = VEG[kind], grp = new THREE.Group(), rings = Math.max(24, Math.round(L / .006));
    grp.add(new THREE.Mesh(vegTube(path, t => R * (V.fat || 1) * V.r(t), V.sides || 16, rings, V.c, V.bump, V.flat || 1), vegMat('v' + (V.gloss ? 'g' : ''), { vertexColors: true, roughness: V.gloss ? .18 : .4 })));
    const leafM = vegMat('leaf', { color: flc(kind === 'corn' ? '#a8c060' : '#3f9a2e') }), end = V.leaf === 'stemF' || V.leaf === 'cap' ? 0 : 1, p = path(end), q = path(end ? .97 : .03), dz = p[2] - q[2], dy = p[1] - q[1], ang = Math.atan2(dy, dz);
    const leaf = (len, w, tilt, spin) => { const m = new THREE.Mesh(new THREE.ConeGeometry(w, len, 4), leafM); m.scale.set(1, 1, .3); const h = new THREE.Group(); h.position.set(p[0], p[1], p[2]); h.rotation.x = Math.PI / 2 - ang; const s = new THREE.Group(); s.rotation.set(tilt, spin, 0); m.position.y = len / 2; s.add(m); h.add(s); grp.add(h); };
    if (V.leaf === 'top') for (let i = 0; i < 5; i++) leaf(L * .22, R * .35, (i - 2) * .22, i * 1.3);
    else if (V.leaf === 'husk') for (let i = 0; i < 4; i++) leaf(L * .3, R * .7, (i - 1.5) * .3, i * 1.6);
    else if (V.leaf === 'stem' || V.leaf === 'stemF') leaf(R * 1.4, R * .3, 0, 0);
    else if (V.leaf === 'cap') for (let i = 0; i < 5; i++) leaf(R * .9, R * .5, .7, i * 1.25);
    if (V.peas) for (let i = 0; i < 5; i++) { const pp = path(.15 + i * .17), s = new THREE.Mesh(new THREE.SphereGeometry(R * .42, 10, 8), vegMat('pea', { color: flc('#8fd060') })); s.position.set(pp[0], pp[1] + R * .55, pp[2]); grp.add(s); }
    if (V.stemB) { const q0 = path(0), m = new THREE.Mesh(new THREE.CylinderGeometry(R * .14, R * .2, R * .7, 6), vegMat('stem', { color: flc('#6b4a24') })); m.rotation.x = Math.PI / 2; m.position.set(q0[0], q0[1], q0[2] - R * .3); grp.add(m); }
    // a friendly face on each side, near the back where you see it: two big eyes and a smile
    if (face) { const q = path(.74), r0 = R * (V.fat || 1) * V.r(.74) * (V.flat || 1), wm = vegMat('eyeW', { color: flc('#ffffff'), roughness: .2 }), bm = vegMat('eyeB', { color: flc('#14110f'), roughness: .2 });
      for (const sx of [-1, 1]) { for (const dz of [-.3, .3]) { const e = new THREE.Mesh(new THREE.SphereGeometry(R * .3, 12, 10), wm); e.position.set(q[0] + sx * r0 * .82, q[1] + R * .28, q[2] + dz * R); grp.add(e); const pu = new THREE.Mesh(new THREE.SphereGeometry(R * .15, 10, 8), bm); pu.position.set(q[0] + sx * (r0 * .82 + R * .2), q[1] + R * .26, q[2] + dz * R - R * .05); grp.add(pu); }
        const sm = new THREE.Mesh(new THREE.TorusGeometry(R * .26, R * .045, 6, 14, Math.PI), bm); sm.rotation.set(Math.PI, sx * Math.PI / 2, 0); sm.position.set(q[0] + sx * r0 * .9, q[1] - R * .1, q[2]); grp.add(sm); } }
    return grp; }
  const vLine = (z0, y0, z1, y1) => t => [0, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t];
  const vCurve = (a, b, c) => t => { const u = 1 - t; return [0, u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; };   // ([y, z] points)
  function vegify(G, k, parts, bore, grip, sights = [], sightY = .09, H = {}) {
    const def = VEG_OF[k] || { b: 'cucumber' }, keep = new Set(); for (const n of ['rhand', 'lhand']) if (parts[n]) parts[n].traverse(o => keep.add(o));
    G.updateMatrixWorld(true); const bb = new THREE.Box3(), mb = new THREE.Box3(), gone = [], inMag = o => { for (let q = o; q; q = q.parent) if (q === parts.mag) return true; return false; };
    G.traverse(o => { if (keep.has(o) || !(o.isMesh || o.isPoints || o.isSprite || o.isLine)) return; if (o.isMesh) { bb.expandByObject(o); if (parts.mag && inMag(o)) mb.expandByObject(o); } gone.push(o); });
    for (const o of gone) o.parent && o.parent.remove(o);
    if (bb.isEmpty()) return;
    const by = bore ? bore.y : (bb.min.y + bb.max.y) / 2, zf = bore ? bore.z : bb.min.z, zb = bb.max.z, L = zb - zf, R = cl(Math.max((bb.max.y - by) * .75, L * .055), .013, k === 'knife' ? .014 : .042), V = VEG[def.b];
    const gz = grip ? grip[2] : zb - .05, gy = grip ? grip[1] : by - .06;
    // the body: along the barrel; a banana or a chili bends down at the back into the grip
    if (V.bend) G.add(vegPiece(def.b, vCurve([by, zf], [by + .004, gz + .004], [gy - .045, gz + .03]), R, L, true));
    else G.add(vegPiece(def.b, vLine(zf, by, zb - (V.leaf === 'top' || V.leaf === 'husk' ? L * .14 : 0), by), R, L, true));
    // the support hand: under the fruit where it held the handguard (a front grip becomes a little carrot it holds instead)
    let sup2 = null; const lh = parts.lhand;
    if (lh && H.sup && !H.pistolHold && !V.bend && k !== 'knife') { const zb2 = zb - (V.leaf === 'top' || V.leaf === 'husk' ? L * .14 : 0), t = cl((H.sup[2] - zf) / (zb2 - zf), 0, 1), under = by - R * (V.fat || 1) * V.r(t);
      if (H.vgrip) G.add(vegPiece('carrot', vLine(H.sup[2], under + .004, H.sup[2] + .01, H.sup[1] - .04), .012, under - H.sup[1] + .04));
      else { sup2 = [H.sup[0], under - .011, H.sup[2]]; lh.position.set(sup2[0], sup2[1], sup2[2]); if (lh.userData.p0) lh.userData.p0.copy(lh.position); } }
    if (def.g && grip && k !== 'knife') G.add(vegPiece(def.g, vLine(gz - .004, by - R * .4, gz + .022, gy - .05), L > .5 ? .019 : .015, (by - gy) + .05));
    // the magazine: a bunch hanging in the magazine's place, so a reload still pulls it out and puts it back
    if (def.m && parts.mag && !mb.isEmpty()) { const c = mb.getCenter(new THREE.Vector3()), s = mb.getSize(new THREE.Vector3()), lc = parts.mag.worldToLocal(c.clone()), n = def.m === 'grapes' ? 9 : 6, rr = Math.max(.007, Math.min(s.x, s.z) * .38);
      const mat = vegMat(def.m, { color: flc(def.m === 'grapes' ? '#6b2e7a' : '#7cc04a'), roughness: .3 });
      for (let i = 0; i < n; i++) { const f = i / (n - 1), sp = new THREE.Mesh(new THREE.SphereGeometry(rr, 10, 8), mat); sp.position.set(lc.x + (i % 2 ? rr * .5 : -rr * .5), lc.y + s.y * (.4 - f * .8), lc.z + (i % 3 - 1) * rr * .5); parts.mag.add(sp); } }
      // the sights, kept on the sight line so aiming still lines up: a scope is a cucumber with lime-slice lenses on two
    // stalks; a dot sight is a ring of red onion on a stalk
    const top = by + R * (VEG[def.b].fat || 1) * .9, stalk = (z, y1) => { if (y1 - top < .003) return; const m = new THREE.Mesh(new THREE.CylinderGeometry(.0025, .003, y1 - top, 6), vegMat('stalk', { color: flc('#4f8a2a') })); m.position.set(0, (top + y1) / 2, z); G.add(m); };
    for (const S of sights) if (S.t === 'scope') { const L2 = S.z1 - S.z0, r = Math.max(.013, S.r * .9), tube = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, L2, 16, 1, true), vegMat('scopeC', { color: flc('#2f7a2e'), roughness: .3 })); tube.rotation.x = Math.PI / 2; tube.position.set(0, S.y, (S.z0 + S.z1) / 2); G.add(tube);
        for (const z of [S.z0, S.z1]) { const lens = new THREE.Mesh(new THREE.CircleGeometry(r * 1.02, 18), vegMat('lime', { color: flc('#b6e05a'), roughness: .15 })); lens.position.set(0, S.y, z); G.add(lens); const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 1.03, r * .12, 6, 18), vegMat('limeR', { color: flc('#4f9a2a') })); rim.position.set(0, S.y, z); G.add(rim);
          for (let i = 0; i < 6; i++) { const sg = new THREE.Mesh(new THREE.BoxGeometry(r * .06, r * .9, .0004), vegMat('limeS', { color: flc('#f4fbe0') })); sg.position.set(0, S.y, z - (z === S.z0 ? .0004 : -.0004)); sg.rotation.z = i / 6 * Math.PI; G.add(sg); } }
        stalk(S.z0 + L2 * .25, S.y - r); stalk(S.z1 - L2 * .25, S.y - r); }
      else { const ring = new THREE.Mesh(new THREE.TorusGeometry(.015, .0038, 8, 22), vegMat('onion', { color: flc('#a8326e'), roughness: .3 })); ring.position.set(0, sightY, S.z); G.add(ring); const inner = new THREE.Mesh(new THREE.TorusGeometry(.011, .0016, 6, 22), vegMat('onionW', { color: flc('#f3e6f0') })); inner.position.set(0, sightY, S.z); G.add(inner); stalk(S.z, sightY - .018); }
    return { sup: sup2 };
  }

  /* Family friendly for everyone: the game's owner turns it on for every player with a code (only the code's fingerprint
     is kept, on the server). The game asks the server now and then; when it has just been turned on, everyone sees a
     notice with pictures of the fruit guns, saying what it is. */
  const FAM = { on: false, at: 0 }; let FAM_FORCE = false;
  function famOn() { return !!(FAM_FORCE || CFG.family || FAM.on); }
  const famWeb = () => /^https?:$/.test(location.protocol);
  function famGot(r, mine) { if (!r || typeof r.on !== 'boolean') return; const was = FAM.on; FAM.on = r.on; FAM.at = r.at || 0;
    if (was !== FAM.on && typeof toast === 'function' && !mine) toast(FAM.on ? 'FAMILY FRIENDLY MODE IS ON' : 'FAMILY FRIENDLY MODE IS OFF'); }
  async function famPoll() { if (!famWeb()) return; try { const r = await fetch('/api/family', { cache: 'no-store' }); if (r.ok) famGot(await r.json()); } catch (e) {} }
  if (typeof window !== 'undefined') { setTimeout(famPoll, 4000); setInterval(famPoll, 45000); }
  async function famCode() {
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
    const code = (window.prompt('Enter a code') || '').trim(); if (!code) return;
    if (!famWeb()) { toast('CODES WORK ON THE WEBSITE'); return; }
    try { if (await giftCode(code)) return; } catch (e) { toast('NO CONNECTION'); return; }
    try { const r = await fetch('/api/family/code', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) }), j = await r.json().catch(() => ({}));
      if (!r.ok) { toast(j.error ? String(j.error).toUpperCase().slice(0, 60) : 'THAT CODE DOES NOTHING'); return; }
      famGot(j.saved || j, true); toast(FAM.on ? 'FAMILY FRIENDLY MODE: ON FOR EVERYONE' : 'FAMILY FRIENDLY MODE: OFF FOR EVERYONE'); } catch (e) { toast('NO CONNECTION'); } }
  // pictures of the fruit guns, drawn by the game itself
  function famShots() { const R0 = X && X.renderer; if (!R0) return null; const guns = ['pip', 'wasp', 'mako', 'breaker', 'kite', 'torrent'], cw = 300, ch = 150, out = document.createElement('canvas'); out.width = cw * 3; out.height = ch * 2; const g = out.getContext('2d');
    const rt = new THREE.WebGLRenderTarget(cw, ch); rt.texture.encoding = THREE.sRGBEncoding; const buf = new Uint8Array(cw * ch * 4), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const cx = cv.getContext('2d'), cc = new THREE.Color(); R0.getClearColor(cc); const ca = R0.getClearAlpha();
    FAM_FORCE = true; try { guns.forEach((k, i) => { const sc = new THREE.Scene(), gm = gunModel(k, {}); sc.add(gm); sc.add(new THREE.HemisphereLight('#ffffff', '#40384a', 1.2)); const dl = new THREE.DirectionalLight('#fff4e0', 1.6); dl.position.set(-2, 3, 2); sc.add(dl);
      const bb = new THREE.Box3().setFromObject(gm), c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(new THREE.Vector3()), cam = new THREE.PerspectiveCamera(24, cw / ch, .01, 20), D = Math.max(s.z / (2 * Math.tan(12 * Math.PI / 180) * cw / ch), s.y / (2 * Math.tan(12 * Math.PI / 180))) * 1.15 + s.x;
      cam.position.set(c.x - D * .95, c.y + D * .2, c.z + D * .12); cam.lookAt(c);
      R0.setRenderTarget(rt); R0.setClearColor(0x2a2140, 1); R0.clear(); R0.render(sc, cam); R0.readRenderTargetPixels(rt, 0, 0, cw, ch, buf); R0.setRenderTarget(null);
      const id = cx.createImageData(cw, ch); for (let y = 0; y < ch; y++) id.data.set(buf.subarray((ch - 1 - y) * cw * 4, (ch - y) * cw * 4), y * cw * 4); cx.putImageData(id, 0, 0); g.drawImage(cv, (i % 3) * cw, Math.floor(i / 3) * ch); }); }
    catch (e) {} finally { FAM_FORCE = false; R0.setClearColor(cc, ca); rt.dispose(); }
    return out; }
  // the notice: every player sees it once, the next time they open the game, and never again
  const famSeen = () => { try { return !!localStorage.getItem('dp-teacher-note'); } catch (e) { return true; } };
  if (typeof window !== 'undefined') setTimeout(function famFirst() { if (famSeen()) return; if (!(X && X.renderer) || typeof GAME === 'undefined' || !GAME.test || !GAME.test.ready()) { setTimeout(famFirst, 1500); return; } famAnnounce(); }, 2500);
  function famAnnounce() {
    if (!(X && X.renderer)) { setTimeout(famAnnounce, 1500); return; }
    if (document.getElementById('famNote') || famSeen()) return;
    try { localStorage.setItem('dp-teacher-note', '1'); } catch (e) {}
    const d = document.createElement('div'); d.id = 'famNote';
    d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(10,8,20,.82);font-family:system-ui,sans-serif;animation:famIn .5s ease-out';
    const st = document.createElement('style'); st.textContent = '@keyframes famIn{0%{opacity:0;transform:scale(1.08)}40%{opacity:1}100%{transform:none}}@keyframes famFlash{0%,100%{box-shadow:0 0 0 0 #ffd84a00}50%{box-shadow:0 0 40px 6px #ffd84a}}'; d.appendChild(st);
    const box = document.createElement('div'); box.style.cssText = 'max-width:min(940px,94vw);max-height:94vh;overflow:auto;background:#1d1830;border:3px solid #ffd84a;border-radius:18px;padding:18px 20px;color:#fff;text-align:center;animation:famFlash 1.2s ease-in-out 3';
    const h = document.createElement('div'); h.textContent = '\u{1F34C} STRICT TEACHER MODE \u{1F955}'; h.style.cssText = 'font-size:clamp(20px,4vw,34px);font-weight:900;color:#ffd84a;letter-spacing:.5px';
    const p = document.createElement('div'); p.textContent = "Hey guys, this is a new thing i wanted to try so we don't get cooked in class. If you have a strict teacher and free time, enable this!! Thanks!"; p.style.cssText = 'font-size:clamp(14px,2.2vw,18px);line-height:1.4;margin:10px auto 12px;max-width:760px;color:#eee';
    box.append(h, p); const shots = famShots(); if (shots) { shots.style.cssText = 'width:100%;max-width:900px;border-radius:10px;display:block;margin:0 auto'; box.appendChild(shots); }
    const b = document.createElement('button'); b.textContent = 'GOT IT'; b.style.cssText = 'margin-top:14px;font-size:18px;font-weight:800;padding:10px 34px;border-radius:10px;border:0;background:#ffd84a;color:#1d1830;cursor:pointer';
    const close = () => { d.remove(); }; b.onclick = close; box.appendChild(b); d.appendChild(box); d.addEventListener('pointerdown', e => { if (e.target === d) close(); }); document.body.appendChild(d); setTimeout(close, 15000);
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} }
