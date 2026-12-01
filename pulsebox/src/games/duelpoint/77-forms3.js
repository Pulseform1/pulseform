  /* ---------- 77 forms3: the other Mythic and Paragon lines in the new style, and the pieces they share ----------
     Every line breaks the plain weapon's outline its own way (tools/duelpoint-skin-process.md): its own shape language,
     never Voidline's with new colours. The shared pieces below only find where things go; what is drawn there is the line's.
       fSlab(K, P, w, mat, rim, o)   a slab, outline in (z, y), with a lit rim just outside its edge
       fUnder(K)                     where a piece hung under the gun goes (clear of the support hand, a pump, fittings)
       fUnderTop(K, U)               that piece's top edge, sunk into whatever is lowest there; yAt(z) along it
       fStock(K)                     a stock of its own: the old one goes, anchors to draw the new one come back
       fFoot(C)                      the foot of a cover (a grip, a magazine)
       fStar(n, rOut, rIn, o)        a star outline round (0, 0), for slabs (sunbursts, sparkles, gears)
       lineMat(line, key, hi, lo)    a line's material, with its fast-look stand-in */
  function fSlab(K, P, w, mat, rim, o = {}) {
    const bev = o.bev == null ? Math.min(.0014, w * .26) : o.bev, x = o.x || 0, F = formFlat(P), rg = bev * .8 + (o.rimW || .0013);
    const m = o.holder ? K.slabIn(o.holder, F, w, mat, x, bev) : K.extrude(F, w, mat, x, bev, o.part, o.holes);
    if (rim) { const R = polyGrow(F, rg), rw = Math.max(.0014, w * .34); if (o.holder) K.slabIn(o.holder, R, rw, rim, x, 0); else K.extrude(R, rw, rim, x, 0, o.part, o.holes ? o.holes.map(h => polyGrow(formFlat(h), -rg)) : null); }
    return m;
  }
  function fUnder(K) {
    const { Z, A, fam } = K, F = Z.fore, R = Z.recv, yP = K.by - (F.r0 || .014) - .003;
    if (fam === 'long') { let zb = Math.min(A.sup ? A.sup[2] - (A.vgrip ? .04 : .062) : K.at(F, .55), Z.pump ? Z.pump.z0 - .008 : 9, F.z1 - .02), zf = K.tip + .004;
      for (const b of K.accBelow) if (b.max.z > zf && b.min.z < zb) { if (zb - b.max.z > b.min.z - zf) zf = b.max.z + .008; else zb = b.min.z - .008; }
      return zb - zf > .08 ? { Q: F, zb, zf, prow: zf < K.tip + .01, d: cl((zb - zf) * .13, .022, .052), yP } : null; }
    if (fam === 'rev' || fam === 'stub') { const zb = fam === 'stub' ? Math.min(A.sup[2] - .062, F.z1 - .02) : F.z1 - .004; return { Q: F, zb, zf: K.tip + .004, prow: true, part: F.part, d: cl((zb - K.tip) * .15, .02, .034), yP }; }
    if (fam === 'pistol') {   // (under the dust cover: a bare rail is no bar, a piece hangs from its underside; a light on it is)
      const zb = -.094, zf = R.z0 - .001, near = K.accBelow.filter(b => b.max.z > zf - .02 && b.min.z < zb), rail = near.filter(b => b.max.y > -.01), ry = rail.length ? Math.min(...rail.map(b => b.min.y)) : null;
      return near.some(b => !rail.includes(b) && (ry == null || b.min.y < ry - .002)) ? null : { Q: R, zb, zf, prow: true, d: .024, sink: .003, yCap: ry == null ? null : ry + .002, yP: (ry == null ? K.bot(R, zf) : ry) - .004, pistol: true }; }
    return null;
  }
  function fUnderTop(K, U) {
    const n = Math.max(8, Math.round((U.zb - U.zf) / .012)), top = [], sink = U.sink || .0025;
    for (let i = 0; i <= n; i++) { const z = lp(U.zb, U.zf, i / n), lo = K.lowAt(z); top.push([z, Math.min((lo == null ? K.bot(U.Q, z) - .0016 : lo) + sink, K.by - K.boreR - .0025, U.yCap == null ? 9 : U.yCap)]); }
    const yAt = z => { if (z >= top[0][0]) return top[0][1]; for (let i = 0; i < n; i++) { const a = top[i], b = top[i + 1]; if (z <= a[0] && z >= b[0]) return lp(a[1], b[1], (a[0] - z) / (a[0] - b[0] || 1)); } return top[n][1]; };
    return { top, yAt };
  }
  function fStock(K) {
    const so = K.outline('stock'), R = K.Z.recv; if (!so || !R) return null;
    if (so.z0 <= R.z1 - .03) return { grip: true, so };   // (this stock carries the grip: a line covers it instead)
    const zA = Math.min(so.z0, R.z1) - .012, zB = so.z1, rT = Math.min(K.top(R, R.z1), K.cap(R, R.z1)) - .003, rB = K.bot(R, R.z1) + .004, yT = Math.max(so.y1, rT - .004), yB = Math.min(so.y0, rB - .05);
    K.drop(so); return { zA, zB, L: zB - zA, rT, rB, yT, yB, tl: q => lp(rT, yT, q), bl: q => lp(rB, yB, q) };
  }
  // a stock that carries the grip, covered in mat, with a window cut through the butt (where it is deep enough)
  function fGripStock(K, so, mat, o = {}) {
    const C = K.cover(so, { mat, facet: o.facet }), z1 = so.z1, zw0 = lp(so.z0, z1, .58), zw1 = z1 - .028, r0 = polyYRange(C.pts, zw0), r1 = polyYRange(C.pts, zw1);
    if (o.window !== false && r0 && r1 && r0[1] - r0[0] > .05 && r1[1] - r1[0] > .05) { C.win = o.window ? o.window(zw0, zw1, r0, r1) : [[zw0, r0[0] + .02], [zw1, r1[0] + .018], [zw1, r1[1] - .015], [zw0 + .02, r0[1] - .016]];
      C.mesh.geometry.dispose(); C.mesh.geometry = formExtrude(C.pts, C.w, C.bev, C.holes.concat([formFlat(C.win)])); }
    C.butt = polyYRange(C.pts, z1 - .01) || [so.y0, so.y1]; C.z1 = z1; return C;
  }
  function fFoot(C) { const P = C.pts, yM = Math.min(...P.map(p => p[1])), bot = P.filter(p => p[1] < yM + .007); return { yM, zF: Math.min(...bot.map(p => p[0])), zB: Math.max(...bot.map(p => p[0])) }; }
  function fStar(n, rOut, rIn, o = {}) { const P = []; for (let i = 0; i < n * 2; i++) { const a = (o.a0 || 0) + i / (n * 2) * TAU, r = i % 2 ? rIn : (o.alt && (i / 2) % 2 ? o.alt : rOut); P.push([Math.cos(a) * r, Math.sin(a) * r]); } return P; }
  const lineMat = (line, key, hi, lo) => fmat(line, key + (lowNow() ? 'L' : ''), lowNow() ? lo : hi);
  // a sleeve lofted through an envelope of the line's own making (E2: {z, w, t, b, cap} steps, front to back), with the
  // fore's bore hole and front ring like K.loft's, so a line can give the barrel a body that is not the plain gun's
  function fLoftE(K, Q, E2, st, mat) { const fr = Q === K.Z.fore, g = formLoft(E2, st, fr ? K.boreR : 0, K.by, fr ? K.tip - .0012 : null), o = K.mesh(g, mat, 0, 0, 0, 0, 0, 0, Q.part);
    if (fr) { if (!Q.st) Q.st = st; K.mesh(new THREE.CircleGeometry(K.boreR + .0003, 16), K.boreM, 0, K.by, K.tip + .002, 0, Math.PI, 0, Q.part); const pa = g.attributes.position.array, z0 = pa[2]; let r = 0; for (let i = 0; i < pa.length; i += 3) if (Math.abs(pa[i + 2] - z0) < 1e-5) r = Math.max(r, Math.hypot(pa[i], pa[i + 1] - K.by)); Q.r0 = Math.max(Q.r0 || 0, r + .0004); }
    return o; }
  // the sight line: nothing a line adds rises within this of it
  const fRoom = K => K.sight - .012;

  /* ---------- SOLARIS (Mythic) ----------
     Theme: a weapon of the noon sun, carried by a sun-priest. Radiant, serene, blinding.
     Materials: white ceramic (soft clearcoat), polished gold, sunlight. Shape language: smooth curves and rays, never jagged.
     The outline: two suns. Behind, the stock is a curved arm of ceramic ending in a great gold sunburst, a disc of light
     at its heart, turning slowly; in front, a halo, a gold ring standing round the muzzle like a sun's aureole (open at
     the top, so the sight line stays clear), rays fanned below it. A smaller sun turns on each flank, a sun at the foot of
     the grip, a sunrise at the foot of the magazine. Nothing hung under the barrel (the owner: the lines all did that).
     The moment: drawn, the suns spin up and their rays open; on a reload the rays fold in and flare when it seats.
     Finisher: Zenith, a column of noon light falls on them. */
  const SOL = { col: '#ffb52e', hot: '#fff1c4' };
  const solCer = () => lineMat('solaris', 'cer3', () => fphys({ color: flc('#f6f1e8'), roughness: .3, metalness: .02, clearcoat: .8, clearcoatRoughness: .12, ei: 1.1 }), () => new THREE.MeshLambertMaterial({ color: flc('#f0ebe2') }));
  const solGold = () => lineMat('solaris', 'gold3', () => fstd({ color: flc('#ffbf3a'), metalness: 1, roughness: .2, ei: 1.7 }), () => new THREE.MeshLambertMaterial({ color: flc('#e3a83c'), emissive: flc('#3a2408') }));
  const solBronze = () => lineMat('solaris', 'brz3', () => fstd({ color: flc('#8a6436'), metalness: .9, roughness: .35, ei: 1.3 }), () => new THREE.MeshLambertMaterial({ color: flc('#7a5a34') }));
  const solSand = () => lineMat('solaris', 'sand3', () => fstd({ color: flc('#d9cdb8'), metalness: .1, roughness: .7 }), () => new THREE.MeshLambertMaterial({ color: flc('#d4c8b2') }));
  FORMS.solaris = { v2: 1,
  pal(M2) { const cer = solCer(), brz = solBronze(), sand = solSand(); Object.assign(M2, { steel: brz, metal: brz, dark: brz, poly: cer, rubber: sand, fin: cer, acc: solGold(), glow: fmat('solaris', 'glowB', () => fsolid(SOL.col)) }); if (M2.wood) M2.wood = cer; if (M2.grip) M2.grip = sand; },
  gun(K) {
    const { Z, by, fam } = K, F = Z.fore, R = Z.recv, pistol = fam === 'pistol', small = pistol || fam === 'rev' || fam === 'stub';
    const cer = solCer(), gold = solGold(), sun = K.choreo(SOL.col), hot = K.choreo(SOL.hot); K.dropDecals();
    // the sleeve: smooth ceramic in gold bands
    const st = { n: 2.5, sides: 26, off: .0018 }; K.loft(F, st, cer);
    for (const u of small ? [.36, .7] : [.22, .5, .78]) { const z = K.at(F, u); K.band(F, z - .0016, z + .0016, .0011, gold, st); }
    K.band(F, F.z0 + .004, F.z0 + .009, .0013, gold, st);
    // the muzzle, and the halo: a gold ring standing round it, open at the top (the sight line stays clear), held on
    // three spokes, rays fanned out below it, a ring of sunlight inside it
    K.muzzle(small ? [[0, .001], [.008, .0026], [.02, .0022], [.034, .003], [.046, .004]] : [[0, .001], [.008, .0026], [.016, .0024], [.026, .0065], [.036, .0095], [.046, .0095]], gold);   // (the collar runs back and flares to meet the body)
    { const zh = K.tip + .016, r0 = Math.max(F.r0 || .014, K.rM + .003), gap = pistol ? 3.2 : 1.5, a0 = Math.PI / 2 + gap / 2, arc = TAU - gap; let Rh = pistol ? Math.min(r0 + .009, (K.bb.max.x - K.bb.min.x + .034) / 2 - .004) : small ? r0 + .01 : cl(r0 + .016, .03, .036);
      { const O = outlineAt(K, zh - .005, zh + .005); let need = 0; for (let i = 0; i <= 24; i++) need = Math.max(need, O(a0 + arc * i / 24)); Rh = Math.max(Rh, need + (small ? .0022 : .0028) + .0012); }   // (clear of the collar and the slide all round, not cut through them)
      const ring = K.mesh(new THREE.TorusGeometry(Rh, small ? .0022 : .0028, 8, 48, arc), gold, 0, by, zh, 0, 0, a0, F.part);
      K.mesh(new THREE.TorusGeometry(Rh - (small ? .0042 : .0055), small ? .0009 : .0011, 6, 48, arc), sun, 0, by, zh, 0, 0, a0, F.part);
      for (const a of pistol ? [-Math.PI / 2] : [-Math.PI / 2, -Math.PI / 2 - 1.15, -Math.PI / 2 + 1.15]) { const rm = (r0 - .002 + Rh) / 2, L = Rh - r0 + .004; K.mesh(new THREE.BoxGeometry(.0024, L, .003), gold, Math.cos(a) * rm, by + Math.sin(a) * rm, zh, 0, 0, a - Math.PI / 2, F.part); }
      const n = small ? 7 : 9; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * (2.3 / (n - 1)), Lr = (small ? .009 : .014) * (i % 2 ? .6 : 1) * (1 - Math.abs(i - (n - 1) / 2) / n * .5);
        K.shard(i % 2 ? sun : gold, Math.cos(a) * (Rh + Lr * .55), by + Math.sin(a) * (Rh + Lr * .55), zh, Lr * .62, small ? .0018 : .0024, 0, 0, a - Math.PI / 2, F.part); }
      K.wake(ring, (o, t, q) => { const up = sm(cl((q.draw - .1) / .6, 0, 1)); o.scale.setScalar(.6 + .4 * up + (q.seat || 0) * .08); }); }
    if (pistol) {   // the slide sweeps back over your hand in a smooth flare
      const z1 = F.z1, yt = Math.min(K.top(F, z1), K.cap(F, z1)), yb1 = K.bot(F, z1);
      fSlab(K, [[z1 - .026, lp(yb1, yt, .8)], ['q', z1 + .006, lp(yb1, yt, .84), z1 + .022, lp(yb1, yt, .58)], ['q', z1 + .004, lp(yb1, yt, .5), z1 - .026, lp(yb1, yt, .32)]], .016, cer, sun, { part: F.part }); }
    if (R) {
      K.shell(R, [[0, .05], [0, .86], ['q', .04, 1, .3, 1], [.72, 1], ['q', 1, 1, 1, .7], [1, .05]], cer);
      K.plate(R, [[.04, .5], ['q', .5, .64, .96, .56], [.96, .5], ['q', .5, .58, .04, .44]], gold, { th: .0012, gap: .0024 });
      // the sun on each flank: a gold sunburst round a disc of light, turning; its rays reach past the receiver's outline
      const zc = K.at(R, small ? .4 : .32), yc = lp(K.bot(R, zc), K.top(R, zc), .44), h = K.top(R, zc) - K.bot(R, zc), rd = cl(Math.min(h * .24, (fRoom(K) - yc) / 2.05), .006, .015), xo = R.wMax + .0042;
      const star = fStar(12, rd * 2.05, rd * 1.02, { alt: rd * 1.55 });
      for (const sx of [-1, 1]) {
        const g = formExtrude(star, .0018, .0004), s = K.mesh(g, gold, sx * xo, yc, zc);
        K.wake(s, (o, t, q) => { const up = sm(cl((q.draw - .15) / .7, 0, 1)), dr = q.reload >= 0 ? 1 - .3 * sm(cl((q.reload - .05) / .2, 0, 1)) * (1 - sm(cl((q.reload - .76) / .1, 0, 1))) : 1;
          o.rotation.x = sx * t * (.25 + .9 * up); const k = (.55 + .45 * up) * dr + (q.seat || 0) * .22; o.scale.set(1, k, k); });
        K.mesh(new THREE.CylinderGeometry(rd * .98, rd * .98, .0026, 28), cer, sx * (xo + .0004), yc, zc, 0, 0, Math.PI / 2);
        K.mesh(new THREE.CylinderGeometry(rd * .66, rd * .66, .003, 28), sun, sx * (xo + .0006), yc, zc, 0, 0, Math.PI / 2);
        K.mesh(new THREE.TorusGeometry(rd * .82, rd * .07, 6, 32), gold, sx * (xo + .0016), yc, zc, 0, Math.PI / 2, 0);
      }
    }
    // the stock: a curved arm of ceramic reaching back to a great sun: a gold sunburst behind the gun, a ceramic disc on it,
    // a core of sunlight, the rays turning slowly
    const bigSun = (zc, yc, R, w) => { const g = K.mesh(formExtrude(fStar(16, R, R * .66, { alt: R * .8 }), w, .0012), gold, 0, yc, zc);
      K.wake(g, (o, t, q) => { o.rotation.x = t * (.12 + .3 * sm(cl((q.draw - .1) / .6, 0, 1))); });
      K.mesh(new THREE.CylinderGeometry(R * .6, R * .6, w + .004, 36), cer, 0, yc, zc, 0, 0, Math.PI / 2); K.mesh(new THREE.CylinderGeometry(R * .38, R * .38, w + .006, 30), sun, 0, yc, zc, 0, 0, Math.PI / 2);
      K.mesh(new THREE.TorusGeometry(R * .6, R * .045, 6, 40), gold, w / 2 + .002, yc, zc, 0, Math.PI / 2, 0); K.mesh(new THREE.TorusGeometry(R * .6, R * .045, 6, 40), gold, -w / 2 - .002, yc, zc, 0, Math.PI / 2, 0); };
    const S = fStock(K);
    if (S && !S.grip) { const { zA, zB, L, rT, rB, yT, yB, tl, bl } = S, R = cl((yT - yB) * .6, .045, .07), zc = zB - R * .55, yc = cl((yT + yB) / 2, yB + R * .4, yT - R * .25);
      fSlab(K, [[zA, rT], ['q', zA + L * .45, tl(.45) + .006, zc - R * .3, yc + R * .62], [zc, yc], ['q', zA + L * .5, lp(tl(.5), bl(.5), .45), zA, rB]], .024, cer, gold, { bev: .003 });
      bigSun(zc, yc, R, .02); }
    else if (S && S.grip) { const C = fGripStock(K, S.so, cer, { window: false }), b = C.butt, R = cl((b[1] - b[0]) * .62, .045, .07); bigSun(C.z1 - R * .2, (b[0] + b[1]) / 2, R, C.w + .006); }
    if (Z.pump) { K.loft(Z.pump, st, cer); for (const u of [.2, .8]) { const z = K.at(Z.pump, u); K.band(Z.pump, z - .0015, z + .0015, .0009, gold, st); } }
    // the grip: ceramic, a line of sunlight inlaid, a gold sun at its foot
    const gC = K.cover(K.outline('grip'), { mat: cer }); K.inlay(gC, { inset: .003, glow: sun });
    if (gC && !pistol) { const f = fFoot(gC), zc = (f.zF + f.zB) / 2, r = cl((f.zB - f.zF) * .4, .009, .015); fSlab(K, fStar(8, r, r * .6, { a0: Math.PI / 8 }).map(([a, b]) => [zc + a, f.yM - r * .35 + b]), gC.w * .8, gold, null); }
    // the magazine: ceramic, gold inlay, and a sunrise at its foot (a half sun, rays fanned downward)
    const mC = K.cover(K.outline('mag'), { mat: cer }); K.inlay(mC, { inset: .0035, mat: gold, glow: sun,
      // a drum is a sun: a gold sunburst, a disc of light at its heart
      drum: (h, sx, xf, H) => { dPut(H, dSlab(fStar(16, h.r * .9, h.r * .58, { alt: h.r * .74 }), .0022), gold, xf + sx * .0012, h, (o, t) => { o.rotation.x = t * .3 * sx; }); dPut(H, dDisc(h.r * .5, .0034), cer, xf + sx * .0016, h); dPut(H, dDisc(h.r * .32, .0042), sun, xf + sx * .002, h); } });
    // a sidearm's foot is a great sun: a gold sunburst wider than the grip, turning, a ceramic disc and a core of light on it
    // (it rides the magazine, so on a reload the sun sets with it and rises again)
    if (mC && pistol) { const f = fFoot(mC), zc = (f.zF + f.zB) / 2, Rs = cl((f.zB - f.zF) * .8, .021, .028), yc = f.yM + Rs * .32, w = Math.max(mC.w, gC ? gC.w : 0) + .004, H = mC.holder;
      const put = (geo, mat, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(mC.x, yc, zc); m.rotation.z = rz || 0; m.userData.formMade = 1; H.add(m); return m; };
      const g = put(formExtrude(fStar(16, Rs, Rs * .64, { alt: Rs * .8 }), w, .001), gold); K.wake(g, (o, t, q) => { o.rotation.x = t * (.15 + .45 * sm(cl((q.draw - .1) / .6, 0, 1))); });
      put(new THREE.CylinderGeometry(Rs * .58, Rs * .58, w + .004, 32), cer, Math.PI / 2); put(new THREE.CylinderGeometry(Rs * .36, Rs * .36, w + .006, 28), sun, Math.PI / 2); }
    else if (mC) { const f = fFoot(mC), zc = (f.zF + f.zB) / 2, r = cl((f.zB - f.zF) * .55, .012, .026), P = [[zc + r * .9, f.yM + .006]];
      for (let i = 0; i <= 10; i++) { const a = -i / 10 * Math.PI, rr = i % 2 ? r * .62 : r; P.push([zc + Math.cos(a) * rr, f.yM + .003 + Math.sin(a) * rr * .8]); } P.push([zc - r * .9, f.yM + .006]);
      fSlab(K, P, mC.w * .84, gold, sun, { holder: mC.holder, x: mC.x }); }
  },
  /* the knife, a dawn blade: a broad leaf of ceramic edged in gold, a sun for a guard, a gold cap */
  blade: 'dawn blade',
  knife(H) { const { side, rbox } = H, cer = solCer(), gold = solGold(), sun = kM(H, 'sun3', () => choreoMat(SOL.col));
    side([[-.012, .016], ['q', -.09, .03, -.17, .016], ['q', -.215, .006, -.245, -.004], ['q', -.2, -.016, -.13, -.02], ['q', -.06, -.022, -.012, -.014]], .0066, cer, 0, .002);
    kEdge(H, [[-.014, -.0145], [-.06, -.0215], [-.13, -.0205], [-.2, -.0165], [-.243, -.0045]], .0019, .0074, gold);
    side([[-.03, .006], ['q', -.11, .013, -.19, .004], ['q', -.11, .009, -.03, .003]], .0072, sun, 0, 0);
    { const s = fStar(12, .034, .017, { alt: .025 }); side(s.map(([a, b]) => [-.012 + a * .55, .001 + b]), .009, gold, 0, .001); H.add(new THREE.CylinderGeometry(.0105, .0105, .0118, 24), sun, 0, .001, -.012, 0, 0, Math.PI / 2); }
    kGrip(H, cer, { wrap: gold }); H.lathe([[.1, .012], [.106, .0145], [.114, .013], [.12, .006]], gold, 0, 0, 18);
  } };

  /* ---------- ABYSS (Mythic) ----------
     Theme: something from the bottom of a trench that learned to hunt. Patient, hungry, cold.
     Materials: wet black chitin (a red light at its edges), old bone, a red glow that breathes.
     Shape language: jaws and teeth, hooks, bone; organic curves broken by points.
     The outline: a lionfish's sail of bone spines and chitin web rising off both flanks (up to the sight line, never
     over it); an angler's lure arching out of the left flank to dangle a red bait beside the muzzle (you see it in first
     person); a short bone maw under the muzzle, a gap of teeth; a red eye on each flank that opens; a stock that is a
     ribcage (a spine, ribs hanging off it, a red heart between them); a hooked claw at the foot of the grip, a fang at the foot of the magazine.
     The moment: drawn, the eyes open and the glow breathes in; on a reload the eyes narrow, and flare when it seats.
     Finisher: Undertow, the floor opens and a maw closes on them. */
  const AB = { col: '#ff1a3a', hot: '#ffb0c0' };
  const abChitin = () => lineMat('abyss', 'ch4', () => surfMat(fphys({ color: flc('#0a0608'), roughness: .2, metalness: .25, clearcoat: 1, clearcoatRoughness: .15, ei: 1.3 }), { key: 'abch', edge: [AB.col, .22, 3.4],   // (a beetle's shell: mottled, banded in deep red, a red light deep in the bands)
    dif: 'float ab = sF(vSP * 40.0), bd = .5 + .5 * sin(vSP.z * 160.0 + ab * 12.0 + vSP.y * 60.0); sd = sd * (.7 + .55 * ab) + vec3(.07, .008, .016) * bd * ab;', emi: 'vec3(.3, .01, .04) * pow(bd * ab, 3.0) * .3' }), () => lowMat('abch', 8, (u, v, T) => { const ab = T.fb(u, v, 6, 3), bd = .5 + .5 * Math.sin(TAU * (3 * u + 2 * v) + ab * 9); return [T.add(T.k(T.hex('#120a0c'), .7 + .6 * ab), [.32, .03, .06], bd * ab), T.k([.4, .0, .05], Math.pow(bd * ab, 3) * 1.4)]; }));
  const abBone = () => lineMat('abyss', 'bone3', () => fstd({ color: flc('#d8ccb4'), metalness: 0, roughness: .72, ei: .7 }), () => new THREE.MeshLambertMaterial({ color: flc('#cfc3aa') }));
  const abIron = () => lineMat('abyss', 'iron4', () => surfMat(fstd({ color: flc('#2a2024'), metalness: .85, roughness: .4, ei: 1.2 }), { key: 'abir',   // (sea-eaten iron: pitted, rust in its hollows)
    dif: 'float pt = smoothstep(.64, .72, sN(vSP * 520.0)), rs = smoothstep(.55, .78, sF(vSP * 55.0)); sd = sd * (.82 + .36 * sF(vSP * 120.0)) * (1.0 - .45 * pt) + vec3(.07, .016, .006) * rs;' }), () => lowMat('abir', 10, (u, v, T) => { const pt = T.sm(.64, .72, T.vn(u, v, 40, 40, 9)), rs = T.sm(.55, .78, T.fb(u, v, 5, 4)); return [T.add(T.k(T.hex('#2a2024'), (.8 + .4 * T.fb(u, v, 10, 6)) * (1 - .45 * pt)), [.18, .06, .02], rs), null]; }));
  FORMS.abyss = { v2: 1,
  pal(M2) { const ch = abChitin(), iron = abIron(); Object.assign(M2, { steel: iron, metal: iron, dark: iron, poly: ch, rubber: iron, fin: ch, acc: abBone(), glow: fmat('abyss', 'glowB', () => fsolid(AB.col)) }); if (M2.wood) M2.wood = ch; if (M2.grip) M2.grip = iron; },
  gun(K) {
    const { Z, by, fam } = K, F = Z.fore, R = Z.recv, pistol = fam === 'pistol', small = pistol || fam === 'rev' || fam === 'stub';
    const ch = abChitin(), bone = abBone(), red = K.choreo(AB.col); K.dropDecals();
    // the sleeve: chitin, cracked across by red seams
    const st = { n: 2.2, sides: 16, off: .0018 }; K.loft(F, st, ch);
    for (const u of small ? [.28, .6] : [.16, .34, .55, .76]) { const z = K.at(F, u); K.band(F, z - .0007, z + .0007, .0005, red, st); K.band(F, z + .002, z + .006, .0009, ch, st); }
    // the muzzle: a bone collar and fangs round it, reaching forward (none over the top)
    K.muzzle([[0, .0012], [.006, .003], [.016, .0018], [.024, .0006]], bone);
    const rr = Math.max(F.r0 - .0006, K.rM + .0042), Of = outlineAt(K, K.tip - .004, K.tip + .003);   // (outside the bore and its muzzle device, on the collar's face)
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .42, ra = Math.max(K.rM + .0042, Math.min(rr, Of(a) - .0009)), p = [Math.cos(a) * ra, by + Math.sin(a) * ra], Lt = (small ? .0075 : .0095) * (1 - Math.abs(i - 3) * .12);
      K.shard(bone, p[0], p[1], K.tip - Lt * .45, Lt, small ? .0016 : .002, Math.PI / 2, 0, 0, F.part); }
    // the maw: a short bone jaw under the muzzle, a gap of teeth between it and the gun, a barb hooked back under it
    let U = fUnder(K), flank = 0;
    if (!U && pistol && R) {   // (a light on the rail: the jaw closes on it from both sides instead, holding it in its teeth)
      const near = K.accBelow.filter(b => b.max.z > R.z0 - .02 && b.min.z < -.094), rail = near.filter(b => b.max.y > -.01), ry = rail.length ? Math.min(...rail.map(b => b.min.y)) : null;
      flank = Math.max(...near.map(b => Math.max(-b.min.x, b.max.x))) + .0024; U = { Q: R, zb: -.094, zf: R.z0 - .001, prow: true, d: .024, sink: .003, yCap: ry == null ? null : ry + .002, yP: (ry == null ? K.bot(R, R.z0) : ry) - .004, pistol: true }; }
    if (U && !U.pistol) U.zb = Math.min(U.zb, U.zf + (small ? .075 : .13));   // (a maw at the front, not a blade the length of the barrel)
    if (U) { const T = fUnderTop(K, U), L = U.zb - U.zf, d = U.d * (U.pistol ? .9 : 1.25), gap = cl(L * .05, .005, .009), tz = U.pistol ? .008 : small ? .01 : .013, tipZ = U.zf - (U.prow ? (small ? .016 : .022) : 0), tipY = U.yP + .002;
      const P = [[U.zb, T.yAt(U.zb)], [U.zb - L * .1, T.yAt(U.zb - L * .1) - gap]];
      for (let z = U.zb - L * .1 - tz; z > U.zf + tz * .6; z -= tz) { const y = T.yAt(z) - gap; P.push([z + tz * .5, y - .0005], [z + tz * .25, y + gap * .82], [z, y]); }
      if (U.prow) P.push([U.zf + .002, T.yAt(U.zf) - gap * .4], [U.zf - .004, Math.min(tipY + gap * 1.2, by - K.rM - .004)], [tipZ, tipY]);   // (the front fang stays under the bore)
      const yLo = Math.min(T.yAt(U.zb), tipY) - d, bar = s => { const z = lp(tipZ, U.zb, s), y = lp(tipY - d * .25, yLo, Math.sin(s * Math.PI * .75)); return [z, y]; };
      for (let i = 1; i <= 12; i++) { const s = i / 12, q = bar(s); P.push(q); if (i === 6) P.push([q[0] + .012, q[1] - .012], [q[0] + .007, q[1] - .001]); }
      P.push([U.zb, T.yAt(U.zb) - d * .3]);
      if (flank) for (const sx of [-1, 1]) fSlab(K, P, .0036, bone, red, { x: sx * (flank + .0018), part: U.part }); else fSlab(K, P, small ? .0065 : .008, bone, red, { part: U.part }); }
    if (pistol) {   // two hooks off the back of the slide
      const z1 = F.z1, yt = Math.min(K.top(F, z1), K.cap(F, z1)), yb1 = K.bot(F, z1);
      for (const [q, k] of [[.72, 1], [.44, .7]]) fSlab(K, [[z1 - .012, lp(yb1, yt, q) + .004], ['q', z1 + .01 * k, lp(yb1, yt, q) + .006, z1 + .016 * k, lp(yb1, yt, q) - .004], ['q', z1 + .006 * k, lp(yb1, yt, q) - .001, z1 - .012, lp(yb1, yt, q) - .004]], .012, bone, null, { part: F.part }); }
    // the sail: a fan of venomous spines on each flank, webbed with chitin, rising beside the rail as high as the sight
    // line allows (a lionfish's). Bone spines, a red light along the web's edge
    if (!pistol) { const za = Math.min(K.at(F, small ? .2 : .3), U && !U.pistol ? U.zb - .006 : 9), zb = K.at(F, small ? .82 : .78), short = F.z1 - F.z0 < .22, yTop = short ? Math.min(K.sight - .008, Math.max(K.top(F, za), K.top(F, zb)) + .016) : K.sight - .008, n = short ? 4 : Math.max(small ? 5 : 7, Math.round((zb - za) / .055));   // (a short barrel gets a low fin, not a cage)
      const b0 = z => Math.min(K.top(F, z), K.cap(F, z)) - .006;
      if (yTop - b0(za) > .014) for (const sx of [-1, 1]) { const x = sx * (Math.max(K.half(F, za), K.half(F, zb)) + .0024), W = [];
        for (let i = 0; i <= n; i++) { const q = i / n, z = lp(za, zb, q), hk = 1 - Math.abs(q - .35) * .7, yt = lp(b0(z), yTop, hk); W.push([z, b0(z)]); if (i < n) { const zm = lp(za, zb, (i + .5) / n); } }
        const P = [[za, b0(za)]]; for (let i = 0; i <= n; i++) { const q = i / n, z = lp(za, zb, q), hk = 1 - Math.abs(q - .35) * .75, yt = lp(b0(z), yTop, hk) + .002; P.push([z - .002, yt]); if (i < n) { const z2 = lp(za, zb, (i + .55) / n); P.push([z2, lp(b0(z2), yt, .62)]); } }
        P.push([zb + .004, b0(zb)]);
        fSlab(K, P, .0016, ch, red, { x, part: F.part, bev: .0004, rimW: .0009 });
        for (let i = 0; i <= n; i++) { const q = i / n, z = lp(za, zb, q), hk = 1 - Math.abs(q - .35) * .75, yt = lp(b0(z), yTop, hk) + .002; K.extrude([[z - .0026, b0(z) - .002], [z - .0006, b0(z) - .002], [z - .0012, yt + .0035], [z - .0022, yt + .0035]], .0032, bone, x, 0, F.part); } } }
    // the lure: a stalk that arches out of the left flank and dangles a red bait beside the muzzle
    { const lo = small, Q0 = lo && R ? R : F, z0 = lo ? (R ? R.z0 + .016 : K.at(F, .8)) : K.at(F, .42), x0 = -(Q0.wMax + .002), y0 = lo ? lp(K.bot(Q0, z0), Math.min(K.top(Q0, z0), K.cap(Q0, z0)), .7) : Math.min(K.top(F, z0), K.cap(F, z0)) - .004;
      const z1 = K.tip + (lo ? .022 : .04), y1 = lo ? by - .014 : by + .004; let x1 = -((F.r0 || .014) + (lo ? .007 : .016));
      { const O = outlineAt(K, z1 - .008, z1 + .008); for (let j = 0; j < 2; j++) { const d = O(Math.atan2(y1 - by, x1)) + .0058 + .0014; if (Math.hypot(x1, y1 - by) < d) x1 = -Math.sqrt(Math.max(d * d - (y1 - by) ** 2, 0)); } }   // (the bait hangs clear of the collar)
      const yA = lo ? y0 + .006 : Math.min(K.sight - .01, y0 + .03);   // (on a sidearm it hangs low off the left of the frame, clear of the top)
      K.tubeAlong([[x0, y0, z0], [x0 - .01, yA, lp(z0, z1, .3)], [x1 - .004, yA - .004, lp(z0, z1, .7)], [x1, y1 + .02, z1 + .004], [x1, y1 + .008, z1]], .0016, bone, 24, 5, F.part);
      const bait = K.mesh(new THREE.SphereGeometry(.0058, 14, 10), red, x1, y1, z1, 0, 0, 0, F.part); K.mesh(new THREE.ConeGeometry(.0024, .009, 6), bone, x1, y1 + .0075, z1, 0, 0, 0, F.part);
      K.wake(bait, (o, t, q) => { const k = .85 + .15 * Math.sin(t * 2.2) + (q.seat || 0) * .5; o.scale.setScalar(k * (q.draw < 1 ? .4 + .6 * q.draw : 1)); }); }
    if (R) {
      K.shell(R, [[0, .05], [0, .7], ['q', .05, .98, .32, 1], [.7, 1], ['q', .95, .98, 1, .66], [1, .05]], ch);
      // the eye on each flank: a bone brow, an almond of red light, a black slit that opens when you draw
      const zc = K.at(R, small ? .4 : .3), yc = lp(K.bot(R, zc), K.top(R, zc), .52), h = K.top(R, zc) - K.bot(R, zc), ew = cl(h * .5, .016, .03), eh = ew * .38, xo = R.wMax + .0026;
      const eye = [[-ew / 2, 0], ['q', 0, eh, ew / 2, 0], ['q', 0, -eh, -ew / 2, 0]];
      for (const sx of [-1, 1]) {
        K.plate(R, [[lp(.0, .2, .5) * 0 + (zc - R.z0) / (R.z1 - R.z0) - .2, .62], ['q', (zc - R.z0) / (R.z1 - R.z0), .9, (zc - R.z0) / (R.z1 - R.z0) + .22, .6], [(zc - R.z0) / (R.z1 - R.z0) + .2, .7], ['q', (zc - R.z0) / (R.z1 - R.z0), .96, (zc - R.z0) / (R.z1 - R.z0) - .2, .7]], bone, { th: .0018, gap: .0024, sides: [sx] });
        const e = K.mesh(formExtrude(formFlat(eye), .0016, 0), red, sx * (xo + .001), yc, zc);
        K.wake(e, (o, t, q) => { const up = sm(cl((q.draw - .1) / .5, 0, 1)), nar = q.reload >= 0 ? 1 - .7 * sm(cl((q.reload - .05) / .15, 0, 1)) * (1 - sm(cl((q.reload - .76) / .08, 0, 1))) : 1; o.scale.set(1, Math.max(.08, up * nar * (1 + .08 * Math.sin(t * 2.2)) + (q.seat || 0) * .4), 1); });
        K.mesh(new THREE.BoxGeometry(.0012, eh * 1.5, .0022), K.boreM, sx * (xo + .0022), yc, zc);
      }
    }
    // the stock: a ribcage. A spine of bone runs back off the receiver, vertebrae standing along it; ribs hang off it in two
    // rows and curl forward, the last rib the butt; a red heart beats on a cord between them
    const S = fStock(K);
    if (S && !S.grip) { const { zA, zB, L, rT, rB, yT, yB, tl, bl } = S, th = cl((yT - yB) * .2, .011, .016), top = q => tl(q) + .004 * Math.sin(q * Math.PI), sb = q => top(q) - th * (1 - .25 * q), zq = q => zA + L * q;
      const n = cl(Math.round(L / .05), 3, 5), q0 = .24, q1 = .8, rw = .0042, ym = lp(yT, yB, .5), T = [[zA, rT]], nv = n * 2 + 2;
      for (let i = 1; i <= nv; i++) { const q = i / nv * .98; T.push([zq(q), top(q) + (i % 2 ? .0034 : 0)]); }
      T.push([zB + .004, top(1)], ['q', zB + .015, ym, zB + .002, yB], [zB - .015, yB + .007], ['q', zB, ym, zB - .009, sb(.97)]);
      const neck = [[zq(q0) - rw, sb(q0)], ['q', zA + L * .06, sb(.1), zA, rB]], ribs = [];
      for (let i = n - 1; i >= 0; i--) { const k = (i + 1) / n, q = lp(q0, q1, i / (n - 1)), z = zq(q), yt = lp(sb(q), bl(q), .3 + .6 * Math.sin(k * Math.PI * .8)), ymid = lp(sb(q), yt, .55);   // (a rib cage's belly: the middle ribs longest)
        ribs.push([z + rw, sb(q)], ['q', z + rw + .014, ymid, z - .008, yt], [z - .011, yt + .004], ['q', z - rw + .008, ymid, z - rw, sb(q)]); }
      const P = T.concat(ribs, neck), Pc = T.concat([[zq(q1) + .01, sb(q1 + .02)]], neck);
      for (const sx of [-1, 1]) fSlab(K, P, .0072, bone, red, { x: sx * .0078, bev: .0016 });
      fSlab(K, Pc, .02, bone, null, { bev: .002 });
      const qh = lp(q0, q1, (Math.floor((n - 1) / 2) + .5) / (n - 1)), yh = sb(qh) - .014, rh = cl(L * .6 / (n - 1) * .24, .0045, .0068);
      K.mesh(new THREE.BoxGeometry(.0012, sb(qh) - yh, .0012), red, 0, (sb(qh) + yh) / 2 + .002, zq(qh));
      const heart = K.mesh(new THREE.SphereGeometry(rh, 14, 10), red, 0, yh, zq(qh));
      K.wake(heart, (o, t, q) => { const b = Math.pow(Math.max(0, Math.sin(t * 2.6)), 6), d = q.draw < 1 ? .3 + .7 * q.draw : 1; o.scale.setScalar(d * (.85 + .25 * b) + (q.seat || 0) * .5); }); }
    // (a stock that carries the grip: ribs drawn across its window, a row of vertebrae along its top)
    else if (S && S.grip) { const C = fGripStock(K, S.so, ch);
      if (C.win) { K.extrude(polyGrow(formFlat(C.win), .0013), C.w - .003, red, C.x, 0, null, [polyGrow(formFlat(C.win), -.0009)]);
        const zs = C.win.map(p => p[0]), za = Math.min(...zs), zb = Math.max(...zs);
        const nr = cl(Math.round((zb - za) / .02), 3, 5); for (let k = 0; k < nr; k++) { const z = lp(za + .008, zb - .01, k / (nr - 1)), r = polyYRange(C.win, z); if (!r) continue; const ym = lp(r[0], r[1], .45);
          K.slabIn(C.holder, [[z - .0022, r[1] + .003], [z + .0022, r[1] + .003], ['q', z + .012, ym, z - .002, r[0] + .001], [z - .006, r[0] + .002], ['q', z + .006, ym, z - .0022, r[1] + .003]], C.w - .004, bone, C.x, .0006); } }
      const zv0 = lp(S.so.z0, C.z1, .4), V = [], nv = 9; for (let i = 0; i <= nv; i++) { const z = lp(zv0, C.z1 - .004, i / nv), r = polyYRange(C.pts, z); if (r) V.push([z, r[1] + (i % 2 ? .0042 : .0012)]); }
      if (V.length > 3) { const back = V.slice().reverse().map(([z, y]) => [z, polyYRange(C.pts, z)[1] - .006]); K.slabIn(C.holder, V.concat(back), C.w * .62, bone, C.x, .001); } }
    if (Z.pump) { K.loft(Z.pump, st, ch); for (const u of [.25, .5, .75]) { const z = K.at(Z.pump, u); K.band(Z.pump, z - .0012, z + .0012, .0009, bone, st); } }
    // the grip: chitin, a red line, a bone claw curling forward at its foot
    const gC = K.cover(K.outline('grip'), { mat: ch }); K.inlay(gC, { inset: .003, glow: red });
    if (gC && !pistol) { const f = fFoot(gC); fSlab(K, [[f.zB, f.yM + .008], [f.zF + .004, f.yM + .008], ['q', f.zF - .004, f.yM - .006, f.zF - .016, f.yM - .012], ['q', f.zF - .002, f.yM - .014, f.zB + .004, f.yM - .002]], gC.w * .8, bone, null); }
    // the magazine: chitin, a red seam, a bone fang at its foot
    const mC = K.cover(K.outline('mag'), { mat: ch }); K.inlay(mC, { inset: .0035, mat: abIron(), glow: red,
      // a drum is an eye: bone lids, a red iris that narrows, a black slit
      drum: (h, sx, xf, H) => { const r = h.r * .8; dPut(H, dSlab([[-r, 0], ['q', 0, r * .95, r, 0], ['q', 0, r * .45, -r, 0]], .0026), bone, xf + sx * .0014, h); dPut(H, dSlab([[-r, 0], ['q', 0, -r * .95, r, 0], ['q', 0, -r * .45, -r, 0]], .0026), bone, xf + sx * .0014, h);
        dPut(H, dSlab([[-r * .9, 0], ['q', 0, r * .5, r * .9, 0], ['q', 0, -r * .5, -r * .9, 0]], .0022), red, xf + sx * .0016, h, (o, t) => { o.scale.set(1, .75 + .25 * Math.sin(t * 1.3), 1); }); dPut(H, new THREE.BoxGeometry(.0012, r * .62, r * .12), K.boreM, xf + sx * .0028, h); } });
    if (mC) { const f = fFoot(mC), T2 = pistol ? [[f.zF + .002, f.yM + .008], [f.zB, f.yM + .008], ['q', f.zB + .004, f.yM - .01, f.zB + .016, f.yM - .02], ['q', f.zB - .004, f.yM - .006, f.zF + .002, f.yM - .002]] : [[f.zB, f.yM + .008], [f.zF, f.yM + .008], ['q', f.zF - .006, f.yM - .012, f.zF - .02, f.yM - .026], ['q', f.zF + .006, f.yM - .01, f.zB, f.yM - .002]];
      fSlab(K, T2, mC.w * .8, bone, red, { holder: mC.holder, x: mC.x }); }
  },
  /* the knife, a trench fang: a curved black blade, bone teeth along its spine, a red crack through it, a toothed guard */
  blade: 'trench fang',
  knife(H) { const { side } = H, ch = abChitin(), bone = abBone(), red = kM(H, 'red3', () => choreoMat(AB.col));
    side([[-.012, .015], ['q', -.11, .024, -.2, .006], ['q', -.232, -.006, -.25, -.024], ['q', -.2, -.02, -.12, -.017], ['q', -.06, -.016, -.012, -.013]], .0068, ch, 0, .0018);
    const T = []; for (let i = 0; i < 9; i++) { const z = -.03 - i * .017, y = .0165 + Math.sin(i / 8 * Math.PI) * .004 - i * .0008; T.push([z + .004, y - .002], [z - .002, y + .008 + (i % 2) * .002], [z - .009, y - .002]); } side([[-.02, .012]].concat(T, [[-.18, .006]]), .0056, bone, 0, .0008);
    kEdge(H, [[-.014, -.0118], [-.06, -.0148], [-.12, -.0158], [-.2, -.0186], [-.248, -.0232]], .0018, .0074, red);
    side([[-.03, .003], [-.09, .006], [-.13, .0], [-.17, .002], [-.13, .0035], [-.09, .0085], [-.03, .005]], .0072, red, 0, 0);
    side([[.004, .022], [-.006, .036], [-.014, .024], [-.02, .03], [-.016, .014], [-.016, -.014], [-.022, -.032], [-.012, -.022], [-.006, -.036], [.004, -.02]], .02, bone, 0, .002);
    kGrip(H, ch, { wrap: abIron() }); side([[.098, .012], ['q', .118, .02, .126, .004], ['q', .118, -.016, .098, -.014]], .022, bone, 0, .003);
  } };

  /* ---------- OVERCLOCK (Mythic) ----------
     Theme: a rig built to run hot. Smoked glass, brushed aluminium, fans, and RGB chasing round everything.
     Shape language: hardware, boxy and modular: square cases, fans, cards, coolant, cooling plates. Nothing hung under
     the barrel (the owner: the lines were all doing that): the outline changes at the back, the flank and the muzzle.
     The outline: the stock is a square fan block held out on two rails; a graphics card stands off the left flank (the
     side you see), its bracket reaching down past the gun; coolant runs along the housing to a glowing reservoir; the
     housing is a square glass case wider than the gun; a stack of square cooling plates round the muzzle; a power cell
     under the magazine.
     The moment: drawn, the fans spin up and the RGB starts its chase; on a reload the fans spool down and the gauge
     empties, and everything flashes when it seats. Finisher: Thermal Runaway. */
  const OC = { cy: '#3affea', mg: '#ff3ad0' };
  // RGB: a hue that runs along the gun and round it in time; one material per line, ticked by any gun that uses it
  function rgbMat() { const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, toneMapped: false,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform float uT; varying vec3 vW; vec3 hue(float h){ return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); } void main(){ gl_FragColor = vec4(hue(fract(vW.z * 2.2 + vW.y * 1.4 - uT * .35)) * 1.25, 1.0); }' });
    m.userData.tick = t => { m.uniforms.uT.value = t; }; return m; }
  const ocGlass = () => lineMat('overclock', 'gl4', () => surfMat(fphys({ color: flc('#0d1016'), roughness: .1, metalness: .25, clearcoat: 1, clearcoatRoughness: .05, ei: 1.5 }), { key: 'ocgl', edge: [OC.cy, .18, 3.6],   // (circuit traces under the smoked glass, jogging between layers, faintly lit)
    dif: 'vec2 uv = sUV(90.0); float jog = step(.5, sN(vec3(floor(uv.x * .25), floor(uv.y), 3.0))) * .5, tr = (1.0 - smoothstep(.03, .09, abs(fract(uv.y + jog) - .5))) * step(.45, sN(vec3(floor(uv.x * .5), floor(uv.y + jog), 9.0))), pad = 1.0 - smoothstep(.12, .2, length(fract(uv) - .5)); tr = max(tr, pad * step(.86, sH(vec3(floor(uv), 5.0)))); sd = sd * (.85 + .3 * sF(vSP * 40.0)) + vec3(.04, .12, .15) * tr + vec3(.015, .02, .035) * sF(vSP * 30.0);', emi: 'vec3(.1, .8, .9) * tr * .45' }), () => lowMat('ocgl', 8, (u, v, T) => { const X = u * 12, Y = v * 12, jog = T.h(Math.floor(X * .25) % 3, Math.floor(Y) % 12, 3) > .5 ? .5 : 0, tr = (1 - T.sm(.04, .11, Math.abs(((Y + jog) % 1) - .5))) * (T.h(Math.floor(X * .5) % 6, Math.floor(Y + jog) % 12, 9) > .45 ? 1 : 0); return [T.add(T.k(T.hex('#12151c'), .85 + .3 * T.fb(u, v, 6, 2)), [.06, .18, .22], tr), T.k([.1, .7, .8], tr * .55)]; }));
  const ocAlu = () => lineMat('overclock', 'alu4', () => surfMat(fstd({ color: flc('#a2abb6'), metalness: .9, roughness: .36, ei: 1.3 }), { key: 'ocal', dif: 'vec2 uv = sUV(1.0); sd *= .8 + .32 * sN(vec3(uv.y * 1600.0, uv.y * 30.0, uv.x * 18.0));' }), () => lowMat('ocal', 10, (u, v, T) => [T.k(T.hex('#9aa2ad'), .8 + .3 * T.vn(u, v, 5, 128, 4)), null]));   // (brushed)
  const ocDark = () => lineMat('overclock', 'dk4', () => surfMat(fstd({ color: flc('#1e222c'), metalness: .6, roughness: .42 }), { key: 'ocdk',   // (carbon fibre: a woven twill)
    dif: 'vec2 w = sUV(230.0); float cf = mod(floor(w.x) + floor(w.y), 2.0), wv = mix(sin(fract(w.x) * 3.14159), sin(fract(w.y) * 3.14159), cf); sd = sd * (.4 + .9 * wv) + vec3(.035, .04, .055) * wv * wv;' }), () => lowMat('ocdk', 10, (u, v, T) => { const X = u * 24, Y = v * 24, cf = (Math.floor(X) + Math.floor(Y)) % 2, wv = cf ? Math.sin((Y % 1) * Math.PI) : Math.sin((X % 1) * Math.PI); return [T.add(T.k(T.hex('#1e222c'), .45 + .85 * wv), [.05, .055, .07], wv * wv), null]; }));   // (carbon fibre)
  FORMS.overclock = { v2: 1,
  pal(M2) { const gl = ocGlass(), alu = ocAlu(), dk = ocDark(); Object.assign(M2, { steel: alu, metal: alu, dark: dk, poly: gl, rubber: dk, fin: gl, acc: alu, glow: fmat('overclock', 'glowB', () => fsolid(OC.mg)) }); if (M2.wood) M2.wood = gl; if (M2.grip) M2.grip = dk; },
  gun(K) {
    const { Z, A, by, fam } = K, F = Z.fore, R = Z.recv, pistol = fam === 'pistol', small = pistol || fam === 'rev' || fam === 'stub';
    const gl = ocGlass(), alu = ocAlu(), dk = ocDark(), cy = K.choreo(OC.cy), mg = K.choreo(OC.mg), rgb = K.mat('rgb3', rgbMat); K.dropDecals();
    const tick = o => K.wake(o, (q, t) => rgb.userData.tick(t));
    // a fan: a frame, blades that spool up with the gun and down on a reload, an RGB ring. Facing sideways (sx) or back (sx 0)
    const fan = (x, y, z, r, sx, sq) => {
      const P = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; P.push([Math.cos(a) * r * .28, Math.sin(a) * r * .28], [Math.cos(a + .55) * r * .9, Math.sin(a + .55) * r * .9], [Math.cos(a + .88) * r * .82, Math.sin(a + .88) * r * .82]); }
      const fr = sq ? K.extrude([[z - r * 1.16, y - r * 1.16], [z + r * 1.16, y - r * 1.16], [z + r * 1.16, y + r * 1.16], [z - r * 1.16, y + r * 1.16]], .005, alu, x, .0012, null, [Array.from({ length: 24 }, (_, i) => [z + Math.cos(i / 24 * TAU) * r * .98, y + Math.sin(i / 24 * TAU) * r * .98])]) : K.mesh(new THREE.TorusGeometry(r * 1.04, r * .1, 6, 28), alu, x, y, z, 0, Math.PI / 2, 0);
      K.mesh(new THREE.CylinderGeometry(r * .3, r * .3, .006, 16), dk, x, y, z, 0, 0, Math.PI / 2);
      const b = K.mesh(formExtrude(P, .0012, 0), alu, x, y, z); let spin = 0;
      K.wake(b, (o, t, q) => { const up = sm(cl((q.draw - .1) / .6, 0, 1)), dr = q.reload >= 0 ? 1 - .85 * sm(cl((q.reload - .04) / .2, 0, 1)) * (1 - sm(cl((q.reload - .76) / .1, 0, 1))) : 1; spin += (1 + 26 * up * dr) * .016; o.rotation.x = (sx || 1) * spin; });
      tick(K.mesh(new THREE.TorusGeometry(r * 1.0, .0009, 6, 32), rgb, x + (sx || 0) * .0026, y, z, 0, Math.PI / 2, 0));
    };
    // the housing: a square-cut case of smoked glass round the barrel, wider than the gun, banded in aluminium
    const wd = small ? 1.08 : 1.14, st = { n: 8, sides: 4, rot: Math.PI / 4, off: .0026, wide: () => wd }; K.loft(F, st, gl);
    for (const u of small ? [.3, .65] : [.16, .4, .64, .88]) { const z = K.at(F, u); K.band(F, z - .0028, z + .0028, .0009, alu, Object.assign({}, st, { wide: null })); }
    const hx = z => (K.half(F, z) + st.off) * wd;   // (the housing's half-width at z)
    // the muzzle: a square block, and a stack of square cooling plates round the barrel behind it
    K.muzzle([[0, .0016], [.004, .0036], [.024, .0036], [.028, .0012]], alu);
    K.mesh(new THREE.TorusGeometry(K.boreR + .0016, .0008, 6, 4), mg, 0, by, K.tip - .0012, 0, 0, Math.PI / 4, F.part);
    if (!pistol) { const n = small || F.z1 - F.z0 < .22 ? 3 : 7, z0 = K.tip + .0292, r0 = Math.max(K.rM, K.half(F, K.tip + .03)) + .003, hs = small ? Math.min(r0 + .007, .03) : cl(r0 + .014, .026, .032), top = Math.min(K.ceil(F, z0) - .002, by + hs);
      for (let i = 0; i < n; i++) { const z = z0 + i * (small ? .006 : .0075); K.extrude([[z - .0007, by - hs], [z + .0007, by - hs], [z + .0007, top], [z - .0007, top]], hs * 2, alu, 0, 0, F.part, [[[z - .0007 - .0001, by - r0 * .5], [z + .0008, by - r0 * .5], [z + .0008, by + r0 * .5], [z - .0008, by + r0 * .5]]]); }
      K.extrude([[z0 - .0016, by - hs + .002], [z0 + (n - 1) * (small ? .006 : .0075) + .0016, by - hs + .002], [z0 + (n - 1) * (small ? .006 : .0075) + .0016, by - hs - .0014], [z0 - .0016, by - hs - .0014]], hs * 2 + .001, cy, 0, 0, F.part); }
    // the card: a long module standing off the left flank (the side you see), its fan facing out, its bracket reaching
    // down past the gun, RGB along its top; coolant runs from it along the housing to a reservoir near the muzzle
    const Hq = R || F, ca = Hq === R ? K.at(R, small ? .12 : .02) : K.at(F, .5), cb = Hq === R ? K.at(R, small ? .66 : .7) : K.at(F, .9), cym = Math.min(K.top(Hq, ca), K.cap(Hq, ca)) - .004 - cl((Math.min(K.top(Hq, ca), K.cap(Hq, ca)) - K.bot(Hq, ca)) * (small ? 1.25 : 1.45), .03, .105) / 2, ch = cl((Math.min(K.top(Hq, ca), K.cap(Hq, ca)) - K.bot(Hq, ca)) * (small ? 1.25 : 1.45), .03, .105), cw = small ? .0062 : .0095, cx = -(Hq.wMax + .0022 + cw / 2);
    K.extrude([[ca, cym - ch / 2], [cb, cym - ch / 2], [cb, cym + ch / 2], [ca, cym + ch / 2]], cw, dk, cx, .0016, Hq.part);
    K.extrude([[ca - .002, cym - ch / 2 + .002], [cb + .001, cym - ch / 2 + .002], [cb + .001, cym + ch / 2 - .002], [ca - .002, cym + ch / 2 - .002]], cw - .006, alu, cx + .0001, 0, Hq.part);
    K.extrude([[ca - .006, cym + ch / 2 + .002], [ca + .0, cym + ch / 2 + .002], [ca + .0, cym - ch / 2 - (small ? .014 : .022)], [ca - .006, cym - ch / 2 - (small ? .01 : .016)]], .004, alu, cx + cw / 2 - .002, .0008, Hq.part);
    tick(K.extrude([[ca + .002, cym + ch / 2 - .0006], [cb - .002, cym + ch / 2 - .0006], [cb - .002, cym + ch / 2 + .0016], [ca + .002, cym + ch / 2 + .0016]], cw + .0004, rgb, cx, 0, Hq.part));
    fan(cx - cw / 2 + .0016, cym, lp(ca, cb, .5), Math.min(ch * .36, (cb - ca) * .3), -1);
    if (!pistol && !small) { const zr = K.at(F, .32), rr = .0068, rx = -(hx(zr) + rr - .0012), ry = by + .002, rh = .034;
      K.mesh(new THREE.CylinderGeometry(rr, rr, rh, 18), gl, rx, ry, zr); K.mesh(new THREE.CylinderGeometry(rr * .78, rr * .78, rh * .86, 14), rgb, rx, ry - .002, zr); tick(K.mesh(new THREE.CylinderGeometry(rr * 1.1, rr * 1.1, .004, 18), alu, rx, ry + rh / 2, zr));
      K.mesh(new THREE.CylinderGeometry(rr * 1.1, rr * 1.1, .004, 18), alu, rx, ry - rh / 2, zr); K.mesh(new THREE.BoxGeometry(.012, .006, .01), alu, rx + .006, ry + .008, zr);
      for (const dy of [.006, -.004]) { const P = []; for (let i = 0; i <= 8; i++) { const z = lp(ca - .002, zr + rr, i / 8); P.push([-(Math.max(hx(Math.max(F.z0, Math.min(F.z1, z))), R && z > R.z0 ? R.wMax + .003 : 0) + .0022), by + dy + (i === 0 ? (cym - by) * .4 : 0), z]); } tick(K.tubeAlong(P, .0022, rgb, 24, 6)); } }
    // the radiator: two towers of cooling fins standing up off the housing either side of the rail, as high as the
    // sight line allows, RGB along their tops (rifles and the like: their handguards have the room)
    if (fam === 'long' && F.z1 - F.z0 > .22) { const za = K.at(F, .42), zb = K.at(F, .8), yTop = K.sight - .008, xi = .017, ws = Math.max(K.half(F, za), K.half(F, zb)) * wd + .002, xo = Math.max(xi + .012, ws), yb0 = Math.min(K.top(F, za), K.top(F, zb)) - .004;
      if (yTop - yb0 > .018) { const n = Math.floor((yTop - yb0) / .0042);
        for (const sx of [-1, 1]) { for (let i = 0; i <= n; i++) { const y = yb0 + .003 + i * .0042, k = 1 - i / n * .25; K.flatH([[za + (zb - za) * .02 * i / n, sx * xi], [zb, sx * xi], [zb, sx * xo * k], [za + (zb - za) * .1 * i / n, sx * xo * k]], .0011, alu, y, F.part); }
          for (const z of [za, zb]) K.extrude([[z - .0015, yb0], [z + .0015, yb0], [z + .0015, yTop], [z - .0015, yTop]], xo - xi, dk, sx * (xi + xo) / 2, 0, F.part);
          tick(K.extrude([[za, yTop - .0012], [zb, yTop - .0012], [zb, yTop + .0008], [za, yTop + .0008]], .0024, rgb, sx * (xo - .0015), 0, F.part)); } } }
    if (pistol) {   // a fan on the back of the slide, facing you: you watch it spin up when you draw
      const z1 = F.z1, yt = Math.min(K.top(F, z1), K.cap(F, z1)) - .001, yb1 = K.bot(F, z1), fy = (yt + yb1) / 2, r = Math.min((yt - yb1) / 2, .016) * .86, hw = K.half(F, z1) + .002;
      K.extrude([[z1 - .004, yb1], [z1 + .009, yb1], [z1 + .009, yt], [z1 - .004, yt]], hw * 2, alu, 0, .0012, F.part);
      const P = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; P.push([Math.cos(a) * r * .28, Math.sin(a) * r * .28], [Math.cos(a + .55) * r * .9, Math.sin(a + .55) * r * .9], [Math.cos(a + .88) * r * .82, Math.sin(a + .88) * r * .82]); }
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, b))), { depth: .0012, bevelEnabled: false }), b = K.mesh(g, dk, 0, fy, z1 + .0094, 0, 0, 0, F.part); let spin = 0;
      K.wake(b, (o, t, q) => { const up = sm(cl((q.draw - .1) / .6, 0, 1)), dr = q.reload >= 0 ? 1 - .85 * sm(cl((q.reload - .04) / .2, 0, 1)) * (1 - sm(cl((q.reload - .76) / .1, 0, 1))) : 1; spin += (1 + 26 * up * dr) * .016; o.rotation.z = spin; });
      tick(K.mesh(new THREE.TorusGeometry(r * 1.02, .0009, 6, 32), rgb, 0, fy, z1 + .0098, 0, 0, 0, F.part)); }
    // a sidearm's grip ends in a power supply: a square case round the lower grip, standing proud of it front and back,
    // a fan in its side spinning with the gun, an RGB seam round its top (the power cell plugs in under it)
    if (pistol) { const FO = K.outline('frame'), yM = FO ? Math.min(...FO.pts.map(p => p[1])) : null, y0 = yM + .001, y1 = yM + .046, r0 = FO && polyZRange(FO.pts, y0 + .004), r1 = FO && polyZRange(FO.pts, y1);
      if (r0 && r1) { const ww = FO.x1 - FO.x0 + .009, P = [[r0[0] - .006, y0], [r0[1] + .006, y0], [r1[1] + .006, y1], [r1[0] - .006, y1]], zc = (r0[0] + r0[1] + r1[0] + r1[1]) / 4, yc = (y0 + y1) / 2;
        K.extrude(P, ww, dk, 0, .0016); K.extrude([[r1[0] - .0068, y1 - .0035], [r1[1] + .0068, y1 - .0035], [r1[1] + .0068, y1 + .0006], [r1[0] - .0068, y1 + .0006]], ww + .0012, alu, 0, .0008);
        tick(K.extrude([[r1[0] - .0064, y1 - .0055], [r1[1] + .0064, y1 - .0055], [r1[1] + .0064, y1 - .0035], [r1[0] - .0064, y1 - .0035]], ww + .0016, rgb, 0, 0));
        fan(-(ww / 2 + .0012), yc - .002, zc, Math.min(.0125, (y1 - y0) * .3), -1, false); } }
    if (R) { K.shell(R, [[0, .05], [0, .9], [.06, 1], [.94, 1], [1, .9], [1, .05]], gl); for (let i = 0; i < 5; i++) K.plate(R, [[.66 + i * .06, .14], [.69 + i * .06, .14], [.69 + i * .06, .34], [.66 + i * .06, .34]], dk, { th: .0006, gap: .0038, sides: [1] }); }
    // the stock: a square fan block at the butt, held out from the receiver on two square rails
    const S = fStock(K);
    if (S && !S.grip) { const { zA, zB, rT, rB, yT, yB } = S, side = cl(Math.min(yT - yB, .1), .05, .1), fz = zB - side / 2 + .004, fy = cl((yT + yB) / 2, yB + side / 2, yT - side / 2), r = side * .4;
      for (const [y0, y1] of [[rT - .002, rT - .014], [rB + .014, rB + .002]]) { const yy0 = Math.min(y0, fy + side / 2 - .002), yy1 = Math.max(y1, fy - side / 2 + .002); K.extrude([[zA, yy0], [fz - side / 2 + .002, yy0], [fz - side / 2 + .002, yy1], [zA, yy1]], .016, alu, 0, .0016); }
      K.extrude([[zA + .01, rT - .0145], [fz - side / 2, rT - .0145], [fz - side / 2, rT - .0165], [zA + .01, rT - .0165]], .0164, cy, 0, 0);
      K.extrude([[fz - side / 2, fy - side / 2], [fz + side / 2, fy - side / 2], [fz + side / 2, fy + side / 2], [fz - side / 2, fy + side / 2]], .03, dk, 0, .002, null, [Array.from({ length: 28 }, (_, i) => [fz + Math.cos(i / 28 * TAU) * r * 1.06, fy + Math.sin(i / 28 * TAU) * r * 1.06])]);
      for (const sx of [-1, 1]) fan(sx * .0045, fy, fz, r, sx, true); }
    else if (S && S.grip) { const C = fGripStock(K, S.so, gl, { facet: .004 });
      if (C.win) { const P = formFlat(C.win), zc = P.reduce((a, p) => a + p[0], 0) / P.length, yc = P.reduce((a, p) => a + p[1], 0) / P.length, rmax = Math.min(...P.map(p => Math.hypot(p[0] - zc, p[1] - yc))) * .82; K.extrude(polyGrow(P, .0013), C.w - .003, alu, C.x, 0, null, [polyGrow(P, -.0009)]); fan(C.x, yc, zc, Math.max(.008, rmax * .8), 1, false); }
      K.extrude([[C.z1 - .014, C.butt[1] - .004], [C.z1 + .005, C.butt[1] - .006], [C.z1 + .005, C.butt[0] + .006], [C.z1 - .014, C.butt[0] + .004]], C.w + .004, alu, 0, .0015); }
    if (Z.pump) { K.loft(Z.pump, st, gl); for (const u of [.15, .38, .62, .85]) { const z = K.at(Z.pump, u); K.band(Z.pump, z - .002, z + .002, .0012, alu, Object.assign({}, st, { wide: null })); } }
    // the grip: dark, RGB inlaid; an aluminium cap
    const gC = K.cover(K.outline('grip'), { mat: dk, facet: .004 }); K.inlay(gC, { inset: .003, glow: rgb }); if (gC) gC.holder.traverse(o => { if (o.material === rgb && !o.userData.anim) tick(o); });
    if (gC && !pistol) { const f = fFoot(gC); K.extrude([[f.zF - .002, f.yM + .006], [f.zB + .003, f.yM + .006], [f.zB + .003, f.yM - .006], [f.zF + .002, f.yM - .008]], gC.w + .002, alu, gC.x, .0015); }
    // the magazine: a cell of smoked glass, its charge gauge lit, an aluminium foot
    const mC = K.cover(K.outline('mag'), { mat: gl, facet: .004 });
    // a drum is a fan: an aluminium frame, blades spinning with the gun, an RGB ring
    if (mC && mC.round) K.inlay(mC, { inset: .003, mat: alu, glow: cy, drum: (h, sx, xf, H) => { const r = h.r * .82, P = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; P.push([Math.cos(a) * r * .24, Math.sin(a) * r * .24], [Math.cos(a + .5) * r, Math.sin(a + .5) * r], [Math.cos(a + .78) * r * .92, Math.sin(a + .78) * r * .92]); }
      dPut(H, dDisc(r * 1.02, .002), dk, xf + sx * .0008, h); let spin = 0; dPut(H, dSlab(P, .0012), alu, xf + sx * .0018, h, (o, t, dt, q) => { q = q || ST_REST; spin += (1 + 18 * (q.draw >= 1 ? 1 : q.draw)) * .016; o.rotation.x = spin * sx; }); dPut(H, dDisc(r * .26, .0036), alu, xf + sx * .0022, h); tick(dPut(H, dRing(r * 1.02, .0011), rgb, xf + sx * .0022, h)); } });
    if (mC) { const f = fFoot(mC), P = mC.pts, yT2 = Math.max(...P.map(p => p[1])), zc = (f.zF + f.zB) / 2, n = mC.round ? 0 : 4;
      for (let i = 0; i < n; i++) { const y = lp(f.yM + .012, Math.min(yT2 - .01, f.yM + .07), i / (n - 1)), r = polyZRange(P, y); if (!r) continue; const g = K.slabIn(mC.holder, [[r[0] + .006, y - .0028], [r[1] - .006, y - .0028], [r[1] - .006, y + .0028], [r[0] + .006, y + .0028]], mC.w + .0008, cy, mC.x, 0);
        g.userData.live = true; g.userData.anim = (o, t, dt, q) => { q = q || ST_REST; const lev = q.reload >= 0 ? (q.reload < .5 ? 1 - q.reload * 2 : sm(cl((q.reload - .78) / .15, 0, 1))) : 1; o.visible = lev * n > i + .2; }; }
      // the power cell: a block of glass under the magazine, an RGB band round it, aluminium caps
      const cd = pistol ? .026 : .024; K.slabIn(mC.holder, [[f.zF - .004, f.yM + .007], [f.zB + .004, f.yM + .007], [f.zB + .004, f.yM - cd], [f.zF - .004, f.yM - cd]], mC.w + .004, gl, mC.x, .0014);
      const rb = K.slabIn(mC.holder, [[f.zF - .005, f.yM - cd * .4], [f.zB + .005, f.yM - cd * .4], [f.zB + .005, f.yM - cd * .62], [f.zF - .005, f.yM - cd * .62]], mC.w + .0052, rgb, mC.x, 0); tick(rb);
      K.slabIn(mC.holder, [[f.zF - .005, f.yM - cd + .004], [f.zB + .005, f.yM - cd + .004], [f.zB + .005, f.yM - cd - .002], [f.zF - .005, f.yM - cd - .002]], mC.w + .006, alu, mC.x, .0012); }
  },
  /* the knife, a heat-sink blade: smoked glass, aluminium fins down the spine, an RGB edge */
  blade: 'heat-sink blade',
  knife(H) { const { side, rbox } = H, gl = ocGlass(), alu = ocAlu(), dk = ocDark(), rgb = kM(H, 'rgb3', rgbMat);
    side([[-.012, .015], [-.2, .015], [-.238, -.004], [-.21, -.016], [-.012, -.016]], .0068, gl, 0, .0014);
    for (let i = 0; i < 12; i++) { const z = -.03 - i * .0135; side([[z, .013], [z - .0018, .013], [z - .0018, .026 - (i > 8 ? (i - 8) * .003 : 0)], [z, .026 - (i > 8 ? (i - 8) * .003 : 0)]], .016, alu, 0, 0); }
    const e = H.add(new THREE.BoxGeometry(.0074, .0022, .2), rgb, 0, -.0158, -.11); H.live(e, (o, t) => rgb.userData.tick(t));
    side([[-.214, -.0158], [-.238, -.0035], [-.234, -.002], [-.21, -.0138]], .0074, rgb, 0, 0);
    rbox(.03, .05, .012, alu, 0, .0, -.012, .002); rbox(.031, .008, .0125, rgb, 0, .018, -.012, .001);
    kGrip(H, dk, { wrap: alu }); rbox(.028, .03, .014, alu, 0, -.001, .108, .003);
  } };

  /* ---------- CELESTIAL (Mythic) ----------
     Theme: an astronomer's instrument that learned to fire. Precise, calm, turning like the heavens.
     Materials: white porcelain, lapis (deep blue enamel), gold, starlight.
     The big move: an armillary sphere. Gold rings stand round the gun's body, set at angles to each other, and turn
     slowly round the barrel's line with lapis planets riding them (circles round that line, so they never rise into the
     line you aim along). Then a crescent moon for a stock, a four-pointed star at the muzzle, a crescent at each foot.
     The moment: drawn, the rings spin up and settle; on a reload they slow almost to a stop, and swing round when it seats.
     Finisher: Constellation. */
  const CE = { col: '#ffd46a', hot: '#fff6dc' };
  const cePorc = () => lineMat('celestial', 'po3', () => fphys({ color: flc('#f2efe8'), roughness: .22, metalness: 0, clearcoat: 1, clearcoatRoughness: .06, ei: 1.1 }), () => new THREE.MeshLambertMaterial({ color: flc('#ece9e2') }));
  const ceLapis = () => lineMat('celestial', 'la3', () => fphys({ color: flc('#1b2f7a'), roughness: .28, metalness: .2, clearcoat: 1, clearcoatRoughness: .1, ei: 1.3 }), () => new THREE.MeshLambertMaterial({ color: flc('#203580') }));
  const ceGold = () => lineMat('celestial', 'au3', () => fstd({ color: flc('#f2c04a'), metalness: 1, roughness: .2, ei: 1.7 }), () => new THREE.MeshLambertMaterial({ color: flc('#d8a83e'), emissive: flc('#2a1c06') }));
  FORMS.celestial = { v2: 1,
  pal(M2) { const po = cePorc(), la = ceLapis(), au = ceGold(); Object.assign(M2, { steel: au, metal: au, dark: la, poly: po, rubber: la, fin: po, acc: au, glow: fmat('celestial', 'glowB', () => fsolid(CE.col)) }); if (M2.wood) M2.wood = po; if (M2.grip) M2.grip = la; },
  gun(K) {
    const { Z, A, by, fam } = K, F = Z.fore, R = Z.recv, pistol = fam === 'pistol', small = pistol || fam === 'rev' || fam === 'stub';
    const po = cePorc(), la = ceLapis(), au = ceGold(), star = K.choreo(CE.col), hot = K.choreo(CE.hot); K.dropDecals();
    // the barrel: a telescope, drawn in steps, each wider than the one in front, a gold lip at each step
    const st = { n: 2.4, sides: 32, off: 0 };
    { const n = cl(Math.round((F.z1 - F.z0) / .13), 2, small ? 3 : 4), E = F.E, E2 = [], secs = []; let pw = 0, pt = -9, pb = 9;
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, es = E.filter(e => e.z >= K.at(F, a) - 1e-6 && e.z <= K.at(F, b) + 1e-6); let w = 0, t = -9, bt = 9, cap = 9;
        for (const e of es) { w = Math.max(w, e.w); t = Math.max(t, e.t); bt = Math.min(bt, e.b); cap = Math.min(cap, e.cap); }
        const m = .0026 + i * .0012; w = Math.max(w + m, pw + .002); t = Math.max(t + m, pt + .002); bt = Math.min(bt - m, pb - .002); pw = w; pt = t; pb = bt; secs.push({ za: K.at(F, a), zb: K.at(F, b), w, t, b: bt, cap }); }
      secs.forEach((q, i) => { const z0 = i ? q.za + .0008 : q.za; E2.push({ z: z0, w: q.w, t: q.t, b: q.b, cap: q.cap }, { z: q.zb, w: q.w, t: q.t, b: q.b, cap: q.cap }); });
      fLoftE(K, F, E2, st, po);
      // a gold lip at each step: a ring open at the top wherever a fitting or the sight line sits over it
      const lip = (q, z, mat, tube) => { const yc = (q.t + q.b) / 2, ry = (q.t - q.b) / 2 + .0006, rx = q.w + .0006, room = Math.min(q.cap, K.ceil(F, z)) - yc - tube - .001, s1 = cl(room / ry, -1, 1), th = Math.asin(s1), arc = s1 >= 1 ? TAU : Math.PI + 2 * th;
        const g = new THREE.TorusGeometry(ry, tube, 6, 40, arc); g.rotateZ(s1 >= 1 ? 0 : Math.PI - th); g.scale(rx / ry, 1, 1); K.mesh(g, mat, 0, yc, z, 0, 0, 0, F.part); };
      secs.forEach((q, i) => { if (i) lip(secs[i - 1], q.za + .0006, au, .0016); lip(q, lp(q.za, q.zb, .5), la, .0008); }); }
    // the muzzle: a gold collar and a four-pointed star standing round it (its upper point stops under the sight line)
    K.muzzle(small ? [[0, .001], [.008, .0026], [.018, .0022], [.026, .001]] : [[0, .001], [.008, .0026], [.016, .0024], [.026, .0065], [.036, .0095], [.046, .0095]], au);
    { const zs = K.tip + .012, r0 = Math.max(F.r0 || .014, K.rM + .003), O = outlineAt(K, zs - .004, zs + .0062), hb = a => Math.max(r0 - .001, O(a) + .0005), fits = [...Array(32)].every((_, i) => O(i / 32 * TAU) < r0 - .0015);   // (the opening hugs whatever it stands round)
      const L4 = Math.max(.004, Math.min(pistol ? .013 : small ? .018 : .026, (K.bb.max.x - K.bb.min.x + .034) / 2 - hb(0) - .001, (K.bb.max.x - K.bb.min.x + .034) / 2 - hb(Math.PI) - .001)), up = Math.min(L4 * .55, K.ceil(F, zs) - by - hb(Math.PI / 2) - .003), P = [], Hh = [];
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, k = i % 4 === 0 ? (i === 4 ? Math.max(.002, up) / L4 : 1) : i % 2 === 0 ? .32 : .16, r = hb(a) + .001 + L4 * k; P.push([Math.cos(a) * r, Math.sin(a) * r]); }
      for (let i = 0; i < 48; i++) { const a = -i / 48 * TAU; Hh.push(new THREE.Vector2(Math.cos(a) * hb(a), Math.sin(a) * hb(a))); }
      const sh = new THREE.Shape(P.map(([a, b]) => new THREE.Vector2(a, b))); sh.holes.push(fits ? new THREE.Path().absarc(0, 0, r0 - .001, 0, TAU, true) : new THREE.Path(Hh));
      K.mesh(new THREE.ExtrudeGeometry(sh, { depth: .0022, bevelEnabled: false }), au, 0, by, zs, 0, 0, 0, F.part);
      if (fits) K.mesh(new THREE.TorusGeometry(r0 + .002, .0011, 6, 32), star, 0, by, zs - .0004, 0, 0, 0, F.part);
      else { const Ro2 = [], Ri2 = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, r = hb(a); Ro2.push(new THREE.Vector2(Math.cos(a) * (r + .0024), Math.sin(a) * (r + .0024))); Ri2.push(new THREE.Vector2(Math.cos(-a) * (hb(-a) + .0008), Math.sin(-a) * (hb(-a) + .0008))); }
        const rs = new THREE.Shape(Ro2); rs.holes.push(new THREE.Path(Ri2)); K.mesh(new THREE.ExtrudeGeometry(rs, { depth: .0005, bevelEnabled: false }), star, 0, by, zs - .0005, 0, 0, 0, F.part); } }
    // the armillary: rings round the barrel's line, where the body is slim enough to stand inside them, clear of your hands
    { const Rr = Math.min(pistol ? cl(K.sight - by - .006, .016, .022) : small ? cl(K.sight - by - .008, .02, .032) : cl(K.sight - by - .012, .03, .044), (K.bb.max.x - K.bb.min.x + .036) / 2), sup = A.sup ? A.sup[2] : null;   // (no wider than the gun by more than the allowance)
      const rad = z => { const t = Math.min(K.top(F, z), K.cap(F, z)) - by + .002, b = by - K.bot(F, z) + .002, w = K.half(F, z) + .002; return Math.max(Math.hypot(w, t), Math.hypot(w, b)); };
      let zc = null; for (let i = 0; i <= 40; i++) { const z = lp(F.z1 - .04, F.z0 + .03, i / 40); if (sup != null && !pistol && Math.abs(z - sup) < .08) continue; if (rad(z) < Rr - .005 && rad(z - .02) < Rr - .005 && rad(z + .02) < Rr - .005) { zc = z; break; } }
      if (zc != null) { const tilts = small ? [-.5, .5] : [-.55, 0, .55], rings = [];
        for (let i = 0; i < tilts.length; i++) { const g = K.group(0, by, zc, F.part), r = Rr * (1 - i * .06), m = new THREE.Mesh(new THREE.TorusGeometry(r, small ? .0018 : .0026, 6, 56), au); g.add(m); m.rotation.y = tilts[i]; m.userData.live = true;
          const pl = new THREE.Mesh(new THREE.SphereGeometry(small ? .0042 : .0062, 12, 8), i === 1 ? star : la); pl.position.set(r * Math.cos(i * 2.1), r * Math.sin(i * 2.1), 0); pl.userData.live = true; m.add(pl);
          g.userData.live = true; rings.push(g); let ang = i * 1.3;
          K.wake(g, (o, t, q) => { const up = sm(cl((q.draw - .1) / .6, 0, 1)), dr = q.reload >= 0 ? 1 - .92 * sm(cl((q.reload - .04) / .15, 0, 1)) * (1 - sm(cl((q.reload - .76) / .08, 0, 1))) : 1; ang += (.25 + (1.6 + i * .4) * up * dr + (q.seat || 0) * 5) * .016 * (i % 2 ? -1 : 1); o.rotation.z = ang; }); }
        K.mesh(new THREE.TorusGeometry(Math.max(rad(zc) - .001, .006), .0016, 6, 32), au, 0, by, zc, 0, 0, 0, F.part); } }
    if (R) { K.shell(R, [[0, .05], [0, .82], ['q', .03, 1, .2, 1], [.8, 1], ['q', .97, 1, 1, .82], [1, .05]], po);
      K.plate(R, [[.05, .3], ['q', .5, .5, .95, .3], [.95, .36], ['q', .5, .56, .05, .36]], au, { th: .0012, gap: .0024 });
      for (const [u, v, r] of [[.25, .62, .7], [.4, .72, .5], [.55, .58, .8], [.7, .7, .5], [.82, .55, .6]]) K.plate(R, fStar(4, .024 * r, .008 * r).map(([a, b]) => [u + a, v + b * 1.6]), star, { th: .0006, gap: .0034 }); }
    // the stock: a crescent moon, its horns reaching back, lapis inside a porcelain rim
    const S = fStock(K);
    if (S && !S.grip) { const { zA, zB, L, rT, rB, yT, yB, tl, bl } = S, yc = (yT + yB) / 2, H = yT - yB;
      const P = [[zA, rT], ['q', zA + L * .55, yT + H * .12, zB + .016, yT + .01], ['q', zA + L * .7, lp(yT, yc, .55), zA + L * .62, yc], ['q', zA + L * .7, lp(yB, yc, .55), zB + .012, yB - .012], ['q', zA + L * .5, yB - H * .1, zA, rB]];
      fSlab(K, P, .026, po, star, { bev: .003 }); fSlab(K, [[zA + L * .3, tl(.3) - .004], ['q', zA + L * .56, yT + H * .02, zB - .006, yT - .002], ['q', zA + L * .62, lp(yT, yc, .5), zA + L * .54, yc], ['q', zA + L * .62, lp(yB, yc, .5), zB - .006, yB - .002], ['q', zA + L * .5, yB + H * .02, zA + L * .3, bl(.3) + .004]], .0275, la, null, { bev: .001 }); }
    else if (S && S.grip) { const C = fGripStock(K, S.so, po, { window: (z0, z1, r0, r1) => [[z1, r1[1] - .014], ['q', lp(z0, z1, .3), r0[1] - .006, z0, lp(r0[0], r0[1], .5)], ['q', lp(z0, z1, .3), r0[0] + .006, z1, r1[0] + .016], ['q', lp(z0, z1, .62), lp(r1[0], r1[1], .5), z1, r1[1] - .014]] });
      if (C.win) K.extrude(polyGrow(formFlat(C.win), .0013), C.w - .003, au, C.x, 0, null, [polyGrow(formFlat(C.win), -.0009)]); }
    if (Z.pump) { K.loft(Z.pump, st, la); for (const u of [.2, .8]) { const z = K.at(Z.pump, u); K.band(Z.pump, z - .0012, z + .0012, .0009, au, st); } }
    const gC = K.cover(K.outline('grip'), { mat: la }); K.inlay(gC, { inset: .003, glow: star });
    const cres = (f, r) => [[f.zB - r * .2, f.yM + .006], ['q', f.zB + r * .6, f.yM - r * .3, f.zB - r * .2, f.yM - r * 1.1], ['q', f.zB - r * .1, f.yM - r * .4, f.zF + r * .2, f.yM + .002]];
    if (gC && !pistol) { const f = fFoot(gC), P = gC.pts, yT2 = Math.max(...P.map(p => p[1])), bk = y => { const r = polyZRange(P, y); return r ? r[1] : f.zB; }, y1 = lp(f.yM, yT2, .72), z1 = bk(y1);
      // a crescent moon behind the hand: from the foot of the grip it sweeps back and up, its horn standing clear of the palm
      fSlab(K, [[f.zF + .004, f.yM + .006], ['q', f.zB + .03, f.yM - .012, z1 + .03, y1], ['q', z1 + .036, y1 + .012, z1 + .022, y1 + .02], ['q', z1 + .024, y1 - .004, z1 + .016, lp(f.yM, y1, .5)], ['q', f.zB + .012, f.yM + .004, f.zB - .004, f.yM + .008]], gC.w * .8, au, star); }
    const mC = K.cover(K.outline('mag'), { mat: po }); K.inlay(mC, { inset: .0035, mat: la, glow: star,
      // a drum is a star chart: lapis sky, a gold four-pointed star, a crescent moon, small stars
      drum: (h, sx, xf, H) => { const r = h.r; dPut(H, dDisc(r * .72, .0026), la, xf + sx * .001, h); dPut(H, dSlab(fStar(4, r * .5, r * .12), .0034), au, xf + sx * .0016, h);
        dPut(H, dSlab([[r * .3, r * .5], ['q', r * .62, r * .32, r * .5, -r * .02], ['q', r * .52, r * .3, r * .3, r * .5]], .0034), au, xf + sx * .0016, h);
        for (const [a, d] of [[2.2, .58], [3.4, .62], [4.4, .5], [5.4, .6], [1.2, .62]]) { const m = dPut(H, new THREE.SphereGeometry(r * .045, 8, 6), star, xf + sx * .0022, h); m.position.y += Math.sin(a) * r * d; m.position.z += Math.cos(a) * r * d; } } });
    if (mC && !mC.round && !pistol) { const f = fFoot(mC), P = mC.pts, yT2 = Math.max(...P.map(p => p[1])), fr = y => { const r = polyZRange(P, y); return r ? r[0] : f.zF; }, ya = lp(f.yM, yT2, .78);
      // the magazine wears a crescent: a gold horn along its front edge, bowing forward, its point curling under the foot
      fSlab(K, [[fr(ya) + .003, ya], ['q', fr(lp(f.yM, ya, .5)) - .02, lp(f.yM, ya, .5), f.zF - .004, f.yM - .014], ['q', f.zF + .006, f.yM - .006, f.zF + .004, f.yM + .004], ['q', fr(lp(f.yM, ya, .5)) - .006, lp(f.yM, ya, .5), fr(ya) + .004, ya - .002]], mC.w * .84, au, star, { holder: mC.holder, x: mC.x }); }
    else if (mC && mC.round) { const f = fFoot(mC); fSlab(K, cres(f, cl((f.zB - f.zF) * .3, .012, .022)), mC.w * .84, au, star, { holder: mC.holder, x: mC.x }); }
    // a sidearm's crescent: a guard of gold from the front of the trigger guard down to the foot of the grip, bowed forward
    // like the new moon (your fingers close round the grip inside it), a four-pointed star at its belly
    if (pistol) { const FO = K.outline('frame'), h = FO && FO.holes.length ? FO.holes.slice().sort((a, b) => Math.abs(polyArea(b)) - Math.abs(polyArea(a)))[0] : null;
      if (h) { const hz = Math.min(...h.map(p => p[0])), hy = Math.min(...h.map(p => p[1])), yM = Math.min(...FO.pts.map(p => p[1])), zF = Math.min(...FO.pts.filter(p => p[1] < yM + .006).map(p => p[0]));
        const A2 = [hz - .006, hy - .008], B2 = [zF + .005, yM + .007], dz = B2[0] - A2[0], dy = B2[1] - A2[1], Lc = Math.hypot(dz, dy), nz = dy / Lc, ny = -dz / Lc, mz = (A2[0] + B2[0]) / 2, my = (A2[1] + B2[1]) / 2;
        const co = Lc * .56, ci = Lc * .3, P = [A2, ['q', mz + nz * co, my + ny * co, B2[0], B2[1]], [B2[0] - .003, B2[1] + .004], ['q', mz + nz * ci, my + ny * ci, A2[0] + .004, A2[1] + .003]];
        fSlab(K, P, .009, au, star, { bev: .0012 }); const sz = mz + nz * co * .5, sy = my + ny * co * .5;
        K.mesh(formExtrude(fStar(4, .011, .0026), .012, .0006), au, 0, sy, sz, Math.PI / 4); K.mesh(new THREE.SphereGeometry(.0034, 12, 8), star, 0, sy, sz); } }
  },
  /* the knife, a crescent: a porcelain blade curved like the new moon, edged in gold, a star at its guard */
  blade: 'new moon',
  knife(H) { const { side } = H, po = cePorc(), la = ceLapis(), au = ceGold(), star = kM(H, 'st3', () => choreoMat(CE.col));
    side([[-.01, .016], ['q', -.13, .04, -.24, -.006], ['q', -.15, .016, -.01, -.014]], .0066, po, 0, .0016);
    kEdge(H, [[-.012, -.0122], [-.08, -.003], [-.16, .004], [-.238, -.0055]], .0018, .0072, au);
    side(fStar(4, .03, .008).map(([a, b]) => [-.012 + a * .6, b + .001]), .01, au, 0, .001); H.add(new THREE.SphereGeometry(.0065, 14, 10), star, 0, .001, -.012);
    kGrip(H, la, { wrap: au }); side([[.1, .012], ['q', .124, .016, .126, -.004], ['q', .118, .008, .1, -.012]], .02, au, 0, .002);
  } };

  /* ---------- GHOSTFIRE (Mythic) ----------
     Theme: a weapon that is always burning and never warm. Haunted, restless, quiet.
     Materials: blackened iron, pale bone cloth, and cold green spirit flame (see-through, it lights nothing).
     The big move: it is on fire. Tongues of spirit flame stream back off its top and flanks as if it were moving fast,
     a long tail of flame trails behind the stock, and a lantern hangs on its left flank with a cold flame inside.
     The stock's outline is a flame; the grip is wrapped like a relic. Nothing hung under the barrel.
     The moment: drawn, the lantern's flame catches and the green seams light back to front; on a reload the light drains,
     and the lantern flares when it seats. The flames never stop moving.
     Finisher: Soul Lantern. */
  const GF = { col: '#7dff9a', hot: '#eafff0' };
  const gfIron = () => lineMat('ghostfire', 'ir4', () => surfMat(fstd({ color: flc('#1c2624'), metalness: .72, roughness: .42, ei: 1.25 }), { key: 'gfir', edge: [GF.col, .18, 3.4],   // (blackened iron, a ghostly green patina in its hollows that faintly glows)
    dif: 'float gh = sF(vSP * 70.0), pa = smoothstep(.56, .78, sF(vSP * 28.0 + 4.0)); sd = sd * (.6 + .8 * gh) + vec3(.04, .22, .13) * pa + vec3(.02, .03, .028) * gh;', emi: 'vec3(.06, .45, .22) * pa * pa * .42' }), () => lowMat('gfir', 8, (u, v, T) => { const gh = T.fb(u, v, 8, 1), pa = T.sm(.56, .78, T.fb(u, v, 4, 4)); return [T.add(T.k(T.hex('#1a2422'), .6 + .8 * gh), [.06, .28, .17], pa), T.k([.06, .42, .2], pa * pa * .45)]; }));
  const gfCloth = () => lineMat('ghostfire', 'cl3', () => fstd({ color: flc('#cfd6c8'), metalness: 0, roughness: .85 }), () => new THREE.MeshLambertMaterial({ color: flc('#c8cfc0') }));
  // spirit flame: one material for every flame on every gun, so they all merge into one draw; they waver and flicker in the
  // shader (a time ticked by any gun that carries them)
  const gfFlame = () => fmat('ghostfire', 'fl4', () => { const m = new THREE.MeshBasicMaterial({ color: flc('#3dff72'), transparent: true, opacity: .62, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), uT = { value: 0 };
    m.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.y += sin(uT * 11.0 + position.z * 80.0) * 0.0014; transformed.z += sin(uT * 7.0 + position.y * 90.0) * 0.0022; transformed.x += sin(uT * 9.0 + position.z * 60.0) * 0.0008;');
      sh.fragmentShader = 'uniform float uT;\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse, opacity * (0.8 + 0.2 * sin(uT * 17.0 + gl_FragCoord.y * 0.05)) );'); };
    m.customProgramCacheKey = () => 'gflame'; m.userData.tick = t => { uT.value = t; }; return m; });
  // a tongue of flame, its base at (0, 0), rising h and leaning back (lean: how far back its tip goes, +z)
  const flameP = (h, bw, lean) => [[-bw / 2, 0], ['q', -bw * .7, h * .42, lean * .35 - bw * .1, h * .62], ['q', lean * .7, h * .86, lean, h], ['q', lean * .35 + bw * .35, h * .52, bw * .5, h * .22], [bw / 2, 0]];
  FORMS.ghostfire = { v2: 1,
  pal(M2) { const ir = gfIron(), cl2 = gfCloth(); Object.assign(M2, { steel: ir, metal: ir, dark: ir, poly: ir, rubber: cl2, fin: ir, acc: ir, glow: fmat('ghostfire', 'glowB', () => fsolid(GF.col)) }); if (M2.wood) M2.wood = ir; if (M2.grip) M2.grip = cl2; },
  gun(K) {
    const { Z, by, fam } = K, F = Z.fore, R = Z.recv, pistol = fam === 'pistol', small = pistol || fam === 'rev' || fam === 'stub';
    const ir = gfIron(), cl2 = gfCloth(), fl = gfFlame(), gl = K.choreo(GF.col), hot = K.choreo(GF.hot); K.dropDecals();
    // the barrel: a sleeve twisted like a flame, four ridges winding round it and swelling toward the back
    const st = { n: 2.4, sides: 40, off: .0022, mod: (a, u) => 1 + .26 * Math.pow(Math.max(0, Math.cos(4 * a - u * (small ? 9 : 16))), 3), grow: u => 1 + .14 * u };
    K.loft(F, st, ir);
    for (const u of small ? [.5] : [.3, .62]) { const z = K.at(F, u); K.band(F, z - .004, z + .004, .0062, cl2, Object.assign({}, st, { mod: null, grow: null })); K.band(F, z - .0006, z + .0006, .0072, gl, Object.assign({}, st, { mod: null, grow: null })); }
    K.muzzle([[0, .0012], [.006, .003], [.02, .0024], [.03, .001]], ir);
    K.mesh(new THREE.TorusGeometry(K.boreR + .0018, .0009, 6, 24), gl, 0, by, K.tip - .0012, 0, 0, 0, F.part);
    // the flames: tongues streaming back off the top flanks (beside the rail, under the sight line) and off the muzzle
    const flame = (x, y0, z, h, bw, lean, ph, part) => K.mesh(formExtrude(formFlat(flameP(h, bw, lean)), .0012, 0), fl, x, y0, z, 0, 0, 0, part);
    { const n = small ? 5 : 9, room = K.sight - .008;
      for (let i = 0; i < n; i++) { const u = lp(.12, .86, i / (n - 1)), z = K.at(F, u), y0 = Math.min(K.top(F, z), K.cap(F, z)) - .003, h = Math.min(Math.min(room, K.ceil(F, z) - .002, K.ceil(F, z + .02) - .002) - y0, (small ? .026 : .042) * (.6 + .4 * i / (n - 1))), x = K.half(F, z) + .001;
        if (h > .006) for (const sx of [-1, 1]) flame(sx * x, y0, z, h, h * .8, h * 1.5, i * 1.7 + sx, F.part); }
      for (const sx of [-1, 1]) flame(sx * ((F.r0 || .014) - .002), by - .004, K.tip + .006, small ? .018 : .028, small ? .011 : .016, small ? .03 : .05, sx * 2, F.part); }
    // the lantern: an iron cage on the left flank, a cold flame burning in it (a sidearm's hangs under the frame instead)
    if (!pistol) { const Q = R || F, zc = R ? K.at(R, small ? .3 : .2) : K.at(F, .6), y1 = Math.min(K.top(Q, zc), K.cap(Q, zc)) - .004, y0 = Math.max(K.bot(Q, zc) + .004, y1 - (small ? .032 : .044)), rr = small ? .0085 : .011, x = -(Q.wMax + .002 + rr);
      for (const y of [y0, y1]) K.mesh(new THREE.CylinderGeometry(rr * 1.15, rr * 1.15, .003, 12), ir, x, y, zc, 0, 0, 0, Q.part);
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; K.mesh(new THREE.BoxGeometry(.0018, y1 - y0, .0018), ir, x + Math.cos(a) * rr, (y0 + y1) / 2, zc + Math.sin(a) * rr, 0, 0, 0, Q.part); }
      K.mesh(new THREE.BoxGeometry(.006, .004, rr * 1.4), ir, x + rr * .9, y1 - .002, zc, 0, 0, 0, Q.part);
      flame(x, y0 + .002, zc, (y1 - y0) * .78, rr * 1.1, rr * .4, 3.3, Q.part).rotation.y = Math.PI / 2;
      const core = K.mesh(new THREE.SphereGeometry(rr * .4, 12, 8), hot, x, y0 + (y1 - y0) * .3, zc, 0, 0, 0, Q.part); K.wake(core, (o, t, q) => { fl.userData.tick(t); o.scale.setScalar((q.draw < 1 ? q.draw : 1) * (.85 + .15 * Math.sin(t * 13)) + (q.seat || 0) * .6); }); }
    if (pistol) {   // a lantern hung on a hook off the front of the trigger guard, swaying; spirit fire streaming off the slide's back
      const FO = K.outline('frame'), h = FO && FO.holes.length ? FO.holes.slice().sort((a, b) => Math.abs(polyArea(b)) - Math.abs(polyArea(a)))[0] : null;
      if (h) { const hz = Math.min(...h.map(p => p[0])), hy = Math.min(...h.map(p => p[1])), zh = hz - .008, yh = hy - .006, rr = .0115, hl = .042, zc = zh - .017, g = K.group(0, yh, zh);
        K.tubeAlong([[0, yh + .002, zh + .004], [0, yh - .004, zh - .002], [0, yh - .004, zc + .004], [0, yh - .008, zc]], .0012, ir, 12, 5);
        const add = (geo, mat, y, z, rx) => { const m = new THREE.Mesh(geo, mat); m.position.set(0, y, z); if (rx) m.rotation.x = rx; m.userData.formMade = 1; g.add(m); return m; }, z0 = zc - zh, y0 = -.008;
        add(new THREE.ConeGeometry(rr * 1.25, .011, 8), ir, y0 - .0055, z0); add(new THREE.TorusGeometry(.0032, .0009, 5, 12), ir, y0 + .002, z0, 0); add(new THREE.CylinderGeometry(rr * 1.15, rr * 1.15, .003, 10), ir, y0 - hl, z0);
        for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; add(new THREE.BoxGeometry(.002, hl - .011, .002), ir, y0 - .011 - (hl - .011) / 2, z0 + Math.sin(a) * rr).position.x = Math.cos(a) * rr; }
        const fm = add(formExtrude(formFlat(flameP(hl * .62, rr * 1.1, rr * .3)), .0012, 0), fl, y0 - hl + .002, z0); fm.rotation.y = Math.PI / 2;
        const core = add(new THREE.SphereGeometry(rr * .42, 12, 8), hot, y0 - hl * .72, z0);
        g.userData.live = true; K.wake(g, (o, t, q) => { fl.userData.tick(t); o.rotation.x = Math.sin(t * 1.7) * .1 + (q.seat || 0) * .25; core.scale.setScalar((q.draw < 1 ? q.draw : 1) * (.85 + .15 * Math.sin(t * 13)) + (q.seat || 0) * .6); }); }
      const z1 = F.z1, yt = Math.min(K.top(F, z1), K.cap(F, z1)), yb1 = K.bot(F, z1);
      for (const [q, k] of [[.8, 1], [.5, .8], [.22, .62]]) flame(0, lp(yb1, yt, q), z1 - .003, .036 * k, .015 * k, -.006 * k, q * 6, F.part).rotation.x = Math.PI / 2 - .3; }
    if (R) { K.shell(R, [[0, .05], [0, .76], ['q', .1, 1, .36, .96], ['q', .62, 1.02, .88, .92], ['q', 1, .85, 1, .6], [1, .05]], ir);
      K.plate(R, [[.08, .18], ['q', .35, .5, .5, .3], ['q', .7, .15, .92, .4], [.92, .46], ['q', .7, .22, .52, .38], ['q', .32, .58, .08, .24]], gl, { th: .0006, gap: .0032 }); }
    // the stock: its outline a flame licking back, and a tail of spirit fire trailing behind it
    const S = fStock(K);
    if (S && !S.grip) { const { zA, zB, L, rT, rB, yT, yB, tl, bl } = S;
      const P = [[zA, rT], ['q', zA + L * .4, tl(.4) + .008, zA + L * .62, tl(.6) - .002], ['q', zA + L * .82, yT + .008, zB + .02, yT + .014], ['q', zB - .006, lp(yT, yB, .3), zB + .01, lp(yT, yB, .55)], ['q', zB - .01, lp(yT, yB, .75), zB + .004, yB - .004], ['q', zA + L * .6, bl(.6) - .004, zA + L * .45, bl(.5) + .006], ['q', zA + L * .25, bl(.3) - .006, zA, rB]];
      const W = [[zA + L * .18, lp(tl(.18), bl(.18), .3)], ['q', zA + L * .5, tl(.5) - .016, zB - .03, lp(yT, yB, .3)], ['q', zA + L * .62, lp(yT, yB, .62), zA + L * .2, lp(tl(.2), bl(.2), .66)]];
      fSlab(K, P, .026, ir, gl, { holes: [W], bev: .0025 });
      for (const [q, k] of [[.12, 1], [.42, .8], [.72, .62]]) flame(0, lp(yT, yB, q), zB - .004, .11 * k, .03 * k, -.02 * k, q * 7, null).rotation.x = Math.PI / 2 - .22; }   // (the comet's tail: up is turned to point back)
    // (a stock that carries the grip: its window is a tongue of flame licking back, two forks at its tip)
    else if (S && S.grip) { const C = fGripStock(K, S.so, ir, { window: (z0, z1, r0, r1) => { const m0 = (r0[0] + r0[1]) / 2, h0 = (r0[1] - r0[0]) / 2 - .015, m1 = (r1[0] + r1[1]) / 2, h1 = (r1[1] - r1[0]) / 2 - .013;
        return [[z0, m0 - h0 * .2], ['q', lp(z0, z1, .3), m0 - h0 * 1.05, lp(z0, z1, .7), m1 - h1 * .55], ['q', lp(z0, z1, .85), m1 - h1 * .6, z1, m1 - h1 * .95], ['q', lp(z0, z1, .8), m1 - h1 * .1, lp(z0, z1, .82), m1 + h1 * .15], ['q', lp(z0, z1, .9), m1 + h1 * .5, z1, m1 + h1 * .95], ['q', lp(z0, z1, .62), m1 + h1 * .7, lp(z0, z1, .4), m0 + h0 * .6], ['q', lp(z0, z1, .12), m0 + h0 * .85, z0, m0 - h0 * .2]]; } }); if (C.win) K.extrude(polyGrow(formFlat(C.win), .0013), C.w - .003, gl, C.x, 0, null, [polyGrow(formFlat(C.win), -.0009)]); for (const [q, k] of [[.25, 1], [.65, .7]]) flame(0, lp(C.butt[1], C.butt[0], q), C.z1 - .004, .1 * k, .03 * k, -.02 * k, q * 5, null).rotation.x = Math.PI / 2 - .22; }
    if (Z.pump) { K.loft(Z.pump, st, ir); for (const u of [.25, .5, .75]) { const z = K.at(Z.pump, u); K.band(Z.pump, z - .003, z + .003, .0008, cl2, st); } }
    // the grip, wrapped like a relic in pale cloth bands; a green seam
    const gC = K.cover(K.outline('grip'), { mat: cl2 }); K.inlay(gC, { inset: .003, mat: ir, glow: gl });
    if (gC) { const P = gC.pts, yT2 = Math.max(...P.map(p => p[1])), yM = Math.min(...P.map(p => p[1])); for (let i = 1; i < 5; i++) { const y = lp(yM, yT2, i / 5.4), r = polyZRange(P, y); if (r) K.slabIn(gC.holder, [[r[0] - .001, y - .002], [r[1] + .001, y - .0035], [r[1] + .001, y + .0005], [r[0] - .001, y + .002]], gC.w + .0016, ir, gC.x, 0); }
      // spirit fire licking back off the grip's heel and foot (see-through: it never hides your hand)
      for (const [q, k] of [[.06, 1], [.3, .8], [.52, .6]]) { const y = lp(yM, yT2, q), r = polyZRange(P, y); if (r) flame(0, y, r[1] - .002, .034 * k, .014 * k, -.004, q * 9, null).rotation.x = Math.PI / 2 - .5; } }
    const mC = K.cover(K.outline('mag'), { mat: ir }); K.inlay(mC, { inset: .0035, mat: ir, glow: gl,
      // a drum is a lantern's window: a thick iron porthole, rivets, and the cold fire burning inside it
      drum: (h, sx, xf, H) => { const r = h.r * .78; dPut(H, dRing(r, h.r * .09, 32), ir, xf + sx * .0016, h); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, m = dPut(H, new THREE.SphereGeometry(h.r * .05, 6, 4), ir, xf + sx * .0026, h); m.position.y += Math.sin(a) * r; m.position.z += Math.cos(a) * r; }
        dPut(H, dDisc(r * .96, .0016), K.boreM, xf + sx * .0004, h); const f = dPut(H, dSlab(flameP(r * 1.3, r * .9, r * .2).map(p => p[0] === 'q' ? ['q', p[1], p[2] - r * .62, p[3], p[4] - r * .62] : [p[0], p[1] - r * .62]), .0012), fl, xf + sx * .0012, h); dPut(H, new THREE.SphereGeometry(r * .18, 10, 8), hot, xf + sx * .0012, h).position.y -= r * .2; } });
    if (mC && !mC.round) { const f = fFoot(mC), w = f.zB - f.zF, P = mC.pts, yT2 = Math.max(...P.map(p => p[1]));
      // the magazine burns at its foot: a dark iron flame cut below it, and green fire trailing back off its back edge
      fSlab(K, formFlat(flameP(.026, w * .95, w * .5)).map(([a, b]) => [(f.zF + f.zB) / 2 + a, f.yM + .005 - b]), mC.w * .8, ir, gl, { holder: mC.holder, x: mC.x });
      for (const q of [.25, .55]) { const y = lp(f.yM, yT2, q), r = polyZRange(P, y); if (r) { const m = K.slabIn(mC.holder, formFlat(flameP(.022, .01, -.004)), .001, fl, mC.x, 0); m.position.set(mC.x, y, r[1] - .002); m.rotation.x = Math.PI / 2 - .4; } } }
  },
  /* the knife, a kris of cold fire: a wavy iron blade with a green edge, flames licking up off its spine */
  blade: 'cold kris',
  knife(H) { const { side } = H, ir = gfIron(), cl2 = gfCloth(), gl = kM(H, 'gl3', () => choreoMat(GF.col)), fl = gfFlame();
    const P = [[-.01, .014]]; for (let i = 1; i <= 7; i++) { const z = -.01 - i * .03, w = .014 * (1 - i / 9); P.push(['q', z + .015, (i % 2 ? .006 : -.004) + w, z, w * (i % 2 ? .6 : 1.1)]); } P.push([-.24, -.002]);
    for (let i = 7; i >= 1; i--) { const z = -.01 - i * .03, w = .014 * (1 - i / 9); P.push(['q', z + .015, (i % 2 ? -.006 : .004) - w, z, -w * (i % 2 ? 1.1 : .6)]); } P.push([-.01, -.013]);
    side(P, .0064, ir, 0, .0014); side([[-.03, .003], [-.2, .0], [-.03, -.002]], .007, gl, 0, 0);
    for (let i = 0; i < 4; i++) { const z = -.04 - i * .045, m = H.add(formExtrude(formFlat(flameP(.02 - i * .003, .012, .022)), .001, 0), fl, 0, .012 - i * .002, z); H.live(m, (o, t) => o.scale.set(1, 1 + .15 * Math.sin(t * 9 + i), 1)); }
    side([[.004, .02], [-.012, .03], [-.016, .016], [-.016, -.016], [-.012, -.028], [.004, -.02]], .018, ir, 0, .002);
    kGrip(H, cl2, { wrap: ir }); side([[.1, .012], ['q', .118, .02, .124, .0], ['q', .118, -.016, .1, -.012]], .02, ir, 0, .002);
  } };

  /* ---------- SPECTRUM (Mythic) ----------
     Theme: a gun poured from liquid rainbow chrome, still moving. Fluid, playful, hypnotic.
     Materials: liquid chrome whose colour runs with the angle you see it from and with time, white pearl, light.
     The big move: a double helix. Two ribbons of liquid chrome pour out of the muzzle collar and wind back round the barrel,
     standing off it, and flow back in near your hand (circles round the barrel's line, so never in the line you aim along).
     The barrel is beaded like drops running back along it. The stock is a hollow teardrop, a ring of chrome round
     nothing; a sidearm drips off its nose and ends in a fat drop for a pommel.
     The moment: drawn, the colour runs fast and settles; on a reload it slows and greys, and floods back when it seats.
     Finisher: Prism Break. */
  const SP = { col: '#ff5ac8', c2: '#5ae8ff' };
  // liquid chrome: a mirror whose colour turns through the rainbow with the angle and with time (one material, ticked)
  const spChrome = () => fmat('spectrum', 'ch4' + (lowNow() ? 'L' : ''), () => { if (lowNow()) return new THREE.MeshLambertMaterial({ color: flc('#cfd2e8'), emissive: flc('#30204a') });
    const m = fstd({ color: flc('#f4f4ff'), metalness: 1, roughness: .12, ei: 1.9 }), uT = { value: 0 };
    m.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.fragmentShader = 'uniform float uT;\n' + sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',
      'float spF = 1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0); vec3 spH = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + spF * 1.4 + uT * 0.08 + gl_FragCoord.x * 0.0006));\n  outgoingLight = outgoingLight * mix(vec3(1.0), spH * 1.7, 0.8) + spH * spF * 0.25;\n  gl_FragColor = vec4( outgoingLight, diffuseColor.a );'); };
    m.customProgramCacheKey = () => 'spchrome'; m.userData.tick = t => { uT.value = t; }; return m; });
  const spPearl = () => lineMat('spectrum', 'pe3', () => fphys({ color: flc('#f3f0f6'), roughness: .25, metalness: .1, clearcoat: 1, clearcoatRoughness: .1, ei: 1.2 }), () => new THREE.MeshLambertMaterial({ color: flc('#eeeaf2') }));
  // a ribbon wound round a line: centre radius r(s), angle a(s), z(s), its width w lying along the barrel turning with a twist
  function ribbonGeo(N, at) { const pos = [], idx = []; for (let i = 0; i <= N; i++) { const [p, q] = at(i / N); pos.push(...p, ...q); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
  FORMS.spectrum = { v2: 1,
  pal(M2) { const ch = spChrome(), pe = spPearl(); Object.assign(M2, { steel: ch, metal: ch, dark: pe, poly: ch, rubber: pe, fin: ch, acc: pe, glow: fmat('spectrum', 'glowB', () => fsolid(SP.col)) }); if (M2.wood) M2.wood = ch; if (M2.grip) M2.grip = pe; },
  gun(K) {
    const { Z, A, by, fam } = K, F = Z.fore, R = Z.recv, pistol = fam === 'pistol', small = pistol || fam === 'rev' || fam === 'stub';
    const ch = spChrome(), pe = spPearl(), pk = K.choreo(SP.col), cy = K.choreo(SP.c2); K.dropDecals();
    const tick = o => K.wake(o, (q, t) => { if (ch.userData.tick) ch.userData.tick(t * (q.reload >= 0 && q.reload < .78 ? .2 : 1) + (q.draw < 1 ? (1 - q.draw) * 6 : 0)); });
    // the barrel, beaded like drops running back along it: each swells fast at its head and thins out to its tail
    const nb = pistol ? 0 : Math.max(2, Math.round((F.z1 - F.z0) / (small ? .05 : .065))), bead = u => { const x = (u * nb) % 1; return x < .28 ? Math.sin(x / .28 * Math.PI / 2) : Math.pow(Math.cos((x - .28) / .72 * Math.PI / 2), 1.4); };
    const st = { n: 2.2, sides: 32, off: .0018, grow: nb ? u => 1 + .24 * bead(u) * sm(cl(u / .06, 0, 1)) : null }; K.loft(F, st, ch);
    if (!nb) for (const u of [.4]) { const z = K.at(F, u); K.band(F, z - .002, z + .002, .001, pe, st); }
    // the muzzle: a drop of chrome swelling round the bore
    K.muzzle([[0, .001], [.006, .0045], [.014, .0062], [.024, .0045], [.034, .0016]], ch);
    // the double helix: from the muzzle collar back toward your hand, standing off the barrel, flowing back in at the end
    { const sup = A.sup ? A.sup[2] : null, z0 = K.tip + .026; let z1 = pistol ? Math.min(F.z1 - .02, z0 + .12) : small ? F.z1 - .02 : Math.min(sup != null ? sup - .07 : K.at(F, .6), K.at(F, .75)), L = z1 - z0;
      const w0 = small ? .007 : .011, base = z => Math.max(K.half(F, z), Math.min(K.top(F, z), K.cap(F, z)) - by, by - K.bot(F, z)) + .002, room = z => Math.min(K.ceil(F, z) - by - .004 - w0 / 2, (K.bb.max.x - K.bb.min.x + .034) / 2 - w0 / 2);
      // (it winds only where the barrel is slim enough to stand inside it: it ends where the body grows)
      for (let i = 1; i <= 40; i++) { const z = lp(z0, z1, i / 40); if (base(z) > room(z) - .004) { z1 = lp(z0, z1, (i - 1) / 40); break; } } L = z1 - z0;
      if (L > .06) { const turns = Math.max(1.2, L / (small ? .05 : .085)), Rh = z => Math.min(room(z), base(z) + (pistol ? .006 : small ? .012 : .02)), w = w0;
        for (const ph of [0, Math.PI]) { const g = ribbonGeo(Math.round(60 * turns), s => { const z = lp(z0, z1, s), ramp = sm(cl(s / .12, 0, 1)) * sm(cl((1 - s) / .12, 0, 1)), r = lp(base(z) - .001, Rh(z), ramp), a = ph + s * turns * TAU - Math.PI / 2, tw = s * Math.PI * 2, c = [Math.cos(a) * r, by + Math.sin(a) * r, z];
            const rad = [Math.cos(a), Math.sin(a), 0], ax = [0, 0, 1], d = [rad[0] * Math.sin(tw) * .5 + ax[0] * Math.cos(tw), rad[1] * Math.sin(tw) * .5 + ax[1] * Math.cos(tw), ax[2] * Math.cos(tw)], hw = w * (.4 + .6 * ramp) / 2;
            return [[c[0] - d[0] * hw, c[1] - d[1] * hw, c[2] - d[2] * hw], [c[0] + d[0] * hw, c[1] + d[1] * hw, c[2] + d[2] * hw]]; });
          K.mesh(g, ch, 0, 0, 0, 0, 0, 0, F.part); }
        K.band(F, z1 - .022, Math.min(F.z1, z1 + .022), .0045, pe, st); K.band(F, z0 - .004, z0 + .01, .003, pe, st); } }   // (pearl collars where the helix leaves and meets the barrel)
    if (R) { K.shell(R, [[0, .05], [0, .7], ['q', .02, 1, .3, 1], [.7, 1], ['q', 1, 1, 1, .62], [1, .05]], ch);
      K.plate(R, [[.05, .3], ['q', .3, .55, .55, .32], ['q', .78, .12, .95, .36], [.95, .42], ['q', .78, .2, .55, .4], ['q', .3, .62, .05, .38]], pk, { th: .0006, gap: .0032 });
      K.plate(R, [[.05, .44], ['q', .3, .7, .55, .48], ['q', .78, .28, .95, .5], [.95, .55], ['q', .78, .34, .55, .54], ['q', .3, .76, .05, .5]], cy, { th: .0006, gap: .0032 }); }
    // a drop: a teardrop hanging from (z, y), its point up, length L
    const drop = (z, y, L, w, mat, o) => fSlab(K, [[z, y + .002], ['q', z + L * .12, y - L * .3, z + L * .32, y - L * .62], ['q', z + L * .3, y - L, z, y - L], ['q', z - L * .3, y - L, z - L * .32, y - L * .62], ['q', z - L * .12, y - L * .3, z, y + .002]], w, mat, null, o);
    // a teardrop lying on its side: its round end centred at (zc, yc), radius r, its point at (zt, yt)
    const tear = (zc, yc, r, zt, yt, n = 20) => { const P = [[zt, yt]], a0 = Math.atan2(yt - yc, zt - zc), sp = 1.05; for (let i = 0; i <= n; i++) { const a = a0 + sp + (TAU - 2 * sp) * i / n; P.push([zc + Math.cos(a) * r, yc + Math.sin(a) * r]); } return P; };
    // the stock: a hollow teardrop, a ring of chrome round nothing, its point at the receiver, its round end at your shoulder;
    // a drop falling from its lowest point
    const S = fStock(K);
    if (S && !S.grip) { const { zA, zB, L, rT, rB, yT, yB } = S, r = Math.min((yT - yB) / 2 + .004, L * .42), zc = zB - r + .004, yc = (yT + yB) / 2, ym = (rT + rB) / 2, rim = cl(r * .24, .008, .012);
      const P = [[zA, rT], ['q', lp(zA, zc, .55), lp(rT, yc + r, .8), zc - r * .45, yc + r * .9]]; for (let i = 0; i <= 18; i++) { const a = Math.PI * .65 - i / 18 * Math.PI * 1.3; P.push([zc + Math.cos(a) * r, yc + Math.sin(a) * r]); } P.push(['q', lp(zA, zc, .55), lp(rB, yc - r, .8), zA, rB]);
      const W = tear(zc, yc, r - rim, zA + L * .3, ym + (yc - ym) * .3);
      fSlab(K, P, .024, ch, pk, { holes: [W], bev: .004 });
      drop(zc + r * .2, yc - r + .002, .02, .011, ch); }
    else if (S && S.grip) { const C = fGripStock(K, S.so, ch, { window: (z0, z1, r0, r1) => { const r = Math.min((r1[1] - r1[0]) / 2 - .013, (z1 - z0) * .36); return tear(z1 - r, (r1[0] + r1[1]) / 2, r, z0, (r0[0] + r0[1]) / 2, 16); } });
      if (C.win) K.extrude(polyGrow(formFlat(C.win), .0013), C.w - .003, pk, C.x, 0, null, [polyGrow(formFlat(C.win), -.0009)]); drop(C.z1 - .03, C.butt[0] + .003, .02, .012, ch); }
    // a sidearm drips off its nose: drops hanging under the front of the slide, one already falling
    if (pistol) { const zf = Math.min(F.z0 + .036, (R ? R.z0 : F.z1) - .006); let i = 0;
      for (const [dz, Lq] of [[.008, .024], [.02, .016], [.031, .011]]) { const z = F.z0 + dz; if (z > zf) break; drop(z, K.bot(F, z) + .0016, Lq, .0068 + Lq * .1, ch, { part: F.part }); i++; }
      if (i) K.mesh(new THREE.SphereGeometry(.0034, 12, 8), ch, 0, K.bot(F, F.z0 + .008) - .03, F.z0 + .008, 0, 0, 0, F.part).scale.set(1, 1.25, 1); }
    if (Z.pump) { K.loft(Z.pump, st, ch); for (const u of [.2, .8]) { const z = K.at(Z.pump, u); K.band(Z.pump, z - .0015, z + .0015, .001, pe, st); } }
    const gC = K.cover(K.outline('grip'), { mat: pe }); K.inlay(gC, { inset: .003, glow: cy }); if (gC && !pistol) { const f = fFoot(gC); drop((f.zF + f.zB) / 2 + .004, f.yM + .004, .02, gC.w * .8, ch); }
    const mC = K.cover(K.outline('mag'), { mat: ch }); K.inlay(mC, { inset: .0035, mat: pe, glow: pk,
      // a drum is a whirlpool: three arms of colour swirling into a pearl
      drum: (h, sx, xf, H) => { const r = h.r * .86; for (let k = 0; k < 3; k++) { const P = [], Q = []; for (let i = 0; i <= 14; i++) { const q = i / 14, a = k / 3 * TAU + q * 4.2, rr = r * (.18 + .82 * q), w = r * (.04 + .1 * q); P.push([Math.cos(a) * rr, Math.sin(a) * rr]); Q.unshift([Math.cos(a) * (rr - w), Math.sin(a) * (rr - w)]); }
        dPut(H, dSlab(P.concat(Q), .0016), k % 2 ? cy : pk, xf + sx * .0014, h, (o, t) => { o.rotation.x = -t * .8 * sx; }); } dPut(H, new THREE.SphereGeometry(r * .2, 14, 10), pe, xf, h); } });
    if (mC) { const f = fFoot(mC); drop((f.zF + f.zB) / 2, f.yM + .004, pistol ? .034 : .024, pistol ? mC.w + .004 : mC.w * .84, ch, { holder: mC.holder, x: mC.x }); tick(mC.mesh); }   // (a sidearm's is its pommel: a fat drop)
    else tick(K.mesh(new THREE.SphereGeometry(.002, 6, 4), pk, 0, by, K.tip + .01, 0, 0, 0, F.part));
  },
  /* the knife, a wave: a liquid blade that ripples along its length, a drop for a pommel */
  blade: 'wave blade',
  knife(H) { const { side } = H, ch = spChrome(), pe = spPearl(), pk = kM(H, 'pk3', () => choreoMat(SP.col));
    const P = [[-.01, .015]]; for (let i = 1; i <= 6; i++) P.push(['q', -.01 - (i - .5) * .038, .015 + (i % 2 ? .006 : -.004) * (1 - i / 8), -.01 - i * .038, .015 - i * .0022]); P.push(['q', -.25, .0, -.24, -.008]);
    for (let i = 6; i >= 1; i--) P.push(['q', -.01 - (i - .5) * .038, -.013 + (i % 2 ? -.005 : .004) * (1 - i / 8), -.01 - (i - 1) * .038, -.013 + (i - 1) * .0005]);
    side(P, .006, ch, 0, .0018); side([[-.03, .002], ['q', -.12, .008, -.2, .0], ['q', -.12, .004, -.03, -.001]], .0066, pk, 0, 0);
    side([[.004, .02], ['q', -.02, .024, -.014, .0], ['q', -.02, -.024, .004, -.02]], .02, pe, 0, .003);
    kGrip(H, pe, { wrap: ch }); side([[.1, .012], ['q', .14, .012, .13, -.004], ['q', .118, -.014, .1, -.012]], .022, ch, 0, .004);
    const t = H.add(new THREE.SphereGeometry(.002, 6, 4), pk, 0, 0, -.012); H.live(t, (o, tt) => { if (ch.userData.tick) ch.userData.tick(tt); });
  } };

  /* ---------- ECLIPSE (Mythic) ----------
     Theme: the moment the moon covers the sun. Ominous, regal, silent.
     Materials: black (deep satin, a gold light at its edges), burning gold, white-gold fire.
     The big move: a black crescent on each flank. A great dark crescent stands off each side of the receiver, its horns
     reaching forward along the gun, one above (under the sight line) and one well below it; a corona of gold flame licks
     along its outer edge and a burning rim runs inside it. A black disc ringed in gold stands at the muzzle (the diamond
     ring, a bright bead on it) on a sidearm; a long gun carries the black sun on its barrel instead, a black orb threaded on
     it with a corona of gold streamers; the stock is cut into a dark wedge with a crescent window.
     The moment: drawn, the corona catches from one horn round to the other; on a reload it dims to a thin ring and
     flares when it seats. Finisher: Totality. */
  const EC = { col: '#ffb02a', hot: '#fff0c4' };
  const ecBlack = () => lineMat('eclipse', 'bk4', () => surfMat(fphys({ color: flc('#0b0907'), roughness: .35, metalness: .4, clearcoat: .6, clearcoatRoughness: .3, ei: 1.1 }), { key: 'ecbk', edge: [EC.col, .25, 3.2],   // (black lacquer: dark amber clouds deep in it, glints of gold dust)
    dif: 'float ec = sF(vSP * 26.0), gd = step(.988, sH(floor(vSP * 420.0))) * smoothstep(.5, .1, length(fract(vSP * 420.0) - .5)); sd = sd * (.7 + .7 * ec) + vec3(.06, .034, .008) * smoothstep(.5, .9, ec) + vec3(.9, .6, .14) * gd;', emi: 'vec3(1.0, .68, .2) * gd * .8 + vec3(.03, .015, .003) * smoothstep(.6, .95, ec)' }), () => lowMat('ecbk', 8, (u, v, T) => { const ec = T.fb(u, v, 5, 2), gd = T.h(Math.floor(u * 64), Math.floor(v * 64), 5) > .993 ? 1 : 0; return [T.add(T.add(T.k(T.hex('#100d0a'), .7 + .7 * ec), [.14, .08, .02], T.sm(.5, .9, ec)), [.9, .6, .15], gd), T.add(T.k([1, .68, .2], gd * .8), [.05, .025, .005], T.sm(.6, .95, ec))]; }));
  const ecGold = () => lineMat('eclipse', 'au3', () => fstd({ color: flc('#e8a336'), metalness: 1, roughness: .26, ei: 1.6 }), () => new THREE.MeshLambertMaterial({ color: flc('#cf923a'), emissive: flc('#2a1606') }));
  FORMS.eclipse = { v2: 1,
  pal(M2) { const bk = ecBlack(), au = ecGold(); Object.assign(M2, { steel: au, metal: bk, dark: bk, poly: bk, rubber: bk, fin: bk, acc: au, glow: fmat('eclipse', 'glowB', () => fsolid(EC.col)) }); if (M2.wood) M2.wood = bk; if (M2.grip) M2.grip = bk; },
  gun(K) {
    const { Z, A, by, fam } = K, F = Z.fore, R = Z.recv, pistol = fam === 'pistol', small = pistol || fam === 'rev' || fam === 'stub';
    const bk = ecBlack(), au = ecGold(), fire = K.choreo(EC.col), hot = K.choreo(EC.hot); K.dropDecals();
    const st = { n: 4, sides: 12, off: .0018 }; K.loft(F, st, bk);
    for (const u of small ? [.35, .7] : [.25, .5, .75]) { const z = K.at(F, u); K.band(F, z - .0007, z + .0007, .0012, fire, st); }
    // the muzzle: a gold collar
    K.muzzle(small ? [[0, .001], [.006, .0024], [.016, .002], [.022, .001]] : [[0, .001], [.008, .0026], [.016, .0024], [.026, .0065], [.036, .0095], [.046, .0095]], au);
    // the black sun: a black orb, a corona of gold streamers round it reaching out along its equator (none above the
    // sight line, none past the allowance in front), a burning limb on each side, the bright bead of the diamond ring
    const orb = (zc, yo, Ro, zMin, zBore) => { const up = Math.min(fRoom(K) - yo, Ro * 1.6), C = [], H = [];
      K.mesh(new THREE.SphereGeometry(Ro, 28, 18), bk, 0, yo, zc, 0, 0, 0, F.part); K.clearIn(0, yo, zc, Ro);   // (a suppressor's rings no longer poke out through it)
      for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, eq = Math.pow(Math.abs(Math.cos(a)), 3), k = i % 2 ? .08 : .2 + .75 * eq * (i % 4 ? .55 : 1) + .1 * Math.sin(i * 2.7); let r = Ro * (1.04 + k);
        for (let j = 0; j < 2; j++) { const yy = yo + Math.min(Math.sin(a) * r, up), lim = yy > by - .011 ? zBore : zMin; if (Math.cos(a) < 0 && zc + Math.cos(a) * r < lim) r = Math.max(Ro * 1.04, (zc - lim) / -Math.cos(a)); }   // (a streamer that would pass its limit is shorter, still pointed)
        const yy = yo + Math.min(Math.sin(a) * r, up); C.push([Math.max(yy > by - .011 ? zBore : zMin, zc + Math.cos(a) * r), yy]); H.push([zc + Math.cos(-a) * Ro * .9, yo + Math.sin(-a) * Ro * .9]); }
      const co = K.mesh(formExtrude(C, Ro * .5, 0, [H]), fire, 0, 0, 0, 0, 0, 0, F.part);
      K.wake(co, (o, t, q) => { const up2 = sm(cl((q.draw - .1) / .6, 0, 1)), dim = q.reload >= 0 ? 1 - .6 * sm(cl((q.reload - .05) / .15, 0, 1)) * (1 - sm(cl((q.reload - .76) / .08, 0, 1))) : 1; o.visible = up2 * dim > .2; });
      for (const sx of [-1, 1]) K.mesh(new THREE.TorusGeometry(Ro * 1.005, .0013, 6, 48), fire, sx * .0006, yo, zc, 0, Math.PI / 2, 0, F.part);
      K.mesh(new THREE.SphereGeometry(.0036, 12, 8), hot, -Ro * .5, yo - Ro * .82, zc - Ro * .1, 0, 0, 0, F.part); };
    // a sidearm wears it on its nose, hung under the bore so its top meets the sight line, the muzzle standing out of its face
    // (nothing of it in the bore's way)
    if (small) { const Ro = Math.min(pistol ? .028 : .03, (K.bb.max.x - K.bb.min.x + .036) / 2 - .002), yo = Math.min(by, fRoom(K) - Ro), dy = by - yo, zc = K.tip + Math.sqrt(Math.max(0, Ro * Ro - Math.max(0, dy - .008) ** 2)) + .0068;   // (its face clear of the bore and a little round it)
      orb(zc, yo, Ro, K.tip - .0015, K.tip + .005); }   // (nothing of it past the muzzle's face)
    // a long gun carries it threaded on its barrel
    else { const Ro2 = Math.min(.034, (K.bb.max.x - K.bb.min.x + .036) / 2 - .002), sup = A.sup ? A.sup[2] : null, pz = Z.pump ? [Z.pump.z0 - .03, Z.pump.z1 + .03] : null; let yo = by;
      // (threaded where the barrel is slim and clear of your hands; centred on the body there, sat low where the sight line is close)
      const yAt = z => Math.min(Math.max((Math.min(K.top(F, z), K.cap(F, z)) + K.bot(F, z)) / 2, by - Ro2 * .75), by + Ro2 * .3, fRoom(K) - Ro2), rad = (z, y) => { const t = Math.min(K.top(F, z), K.cap(F, z)) - y, b = y - K.bot(F, z), w = K.half(F, z); return Math.max(t - .004, b, w + .004); };   // (a round barrel threads it: its top may break the orb's skin)
      let zc = null; for (let i = 0; i <= 40; i++) { const z = lp(K.at(F, .3), F.z0 + .04, i / 40); if (sup != null && Math.abs(z - sup) < .08) continue; if (pz && z > pz[0] && z < pz[1]) continue; const y = yAt(z); if (rad(z, y) < Ro2 - .002 && rad(z - Ro2 * .7, y) < Ro2 && rad(z + Ro2 * .7, y) < Ro2) { zc = z; yo = y; break; } }
      if (zc != null) orb(zc, yo, Ro2, -9, -9); }
    // the crescents: on each flank, centred on the front of the receiver, horns reaching forward; a corona on the outside
    { const Q = R || F, zc = R ? K.at(R, small ? .2 : .1) : K.at(F, .7), yc = R ? lp(K.bot(R, zc), Math.min(K.top(R, zc), K.cap(R, zc)), .45) : by, xo = (Q.wMax || .02) + .0035;
      const Ro = pistol ? .03 : small ? .045 : .075, up = Math.max(.01, Math.min(Ro, fRoom(K) - yc - .006, (R ? Math.min(K.top(R, zc), K.cap(R, zc)) : by + .02) + .012 - yc)), Ri = Ro * .74, off = Ro * .38, n = 22, P = [];
      // outer edge (a circle round (zc, yc), squashed above where the sight line is), then the inner edge (a circle set forward)
      for (let i = 0; i <= n; i++) { const a = lp(Math.PI * .5, Math.PI * 1.5, i / n), s2 = Math.sin(a); P.push([zc + Math.cos(a) * Ro * -1, yc + s2 * (s2 > 0 ? up : Ro)]); }
      for (let i = n; i >= 0; i--) { const a = lp(Math.PI * .56, Math.PI * 1.44, i / n), s2 = Math.sin(a); P.push([zc - off + Math.cos(a) * Ri * -1, yc + s2 * (s2 > 0 ? up * .72 : Ri)]); }
      const W = []; for (const p of P) W.push([p[0] - zc, p[1] - yc]);
      for (const sx of [-1, 1]) {
        fSlab(K, P.map(([a, b]) => [-(a - zc) + zc, b]), .0034, bk, fire, { x: sx * xo, part: Q.part, bev: .0008 });
        const corona = []; for (let i = 0; i <= 26; i++) { const a = lp(Math.PI * .5, Math.PI * 1.5, i / 26), s2 = Math.sin(a), r1 = 1 + (i % 2 ? .06 : .17 + .06 * Math.sin(i * 2.3)), rr = s2 > 0 ? up : Ro; corona.push([zc - Math.cos(a) * Ro * -1 * (i % 2 ? 1.02 : r1), yc + s2 * rr * (i % 2 ? 1.02 : Math.min(r1, s2 > 0 ? (fRoom(K) - yc) / Math.max(.001, up * s2) : r1))]); }
        const C2 = corona.concat(P.slice(0, n + 1).reverse().map(([a, b]) => [-(a - zc) + zc, b]));
        const cm = K.mesh(formExtrude(C2.map(([a, b]) => [a, b]), .0016, 0), fire, sx * (xo - .0004), 0, 0, 0, 0, 0, Q.part);
        K.wake(cm, (o, t, q) => { const up2 = sm(cl((q.draw - .1) / .6, 0, 1)), dim = q.reload >= 0 ? 1 - .75 * sm(cl((q.reload - .05) / .15, 0, 1)) * (1 - sm(cl((q.reload - .76) / .08, 0, 1))) : 1; o.material.color && 0; o.scale.set(1, 1, 1); o.visible = up2 * dim > .15; }); } }
    if (R) { K.shell(R, [[0, .05], [0, .9], [.1, 1], [.92, 1], [1, .86], [1, .05]], bk); }
    // the stock: a dark wedge, a crescent window through it, its edge lit
    const S = fStock(K);
    if (S && !S.grip) { const { zA, zB, L, rT, rB, yT, yB, tl, bl } = S;
      const P = [[zA, rT], [zB - .004, yT + .004], [zB + .008, yT - .004], [zB + .008, yB + .006], [zB - .01, yB - .008], [zA + L * .4, bl(.4) - .004], [zA, rB]];
      const zc = zA + L * .58, yc = lp(yT, yB, .5), rr = Math.min(L * .26, (yT - yB) * .36), W = [];
      for (let i = 0; i <= 16; i++) { const a = lp(Math.PI * .6, Math.PI * 1.4, i / 16); W.push([zc + Math.cos(a) * -rr, yc + Math.sin(a) * rr]); } for (let i = 16; i >= 0; i--) { const a = lp(Math.PI * .7, Math.PI * 1.3, i / 16); W.push([zc - rr * .34 + Math.cos(a) * -rr * .76, yc + Math.sin(a) * rr * .76]); }
      fSlab(K, P, .028, bk, fire, { holes: [W.map(([a, b]) => [2 * zc - a, b])], bev: .002 }); }
    else if (S && S.grip) { const C = fGripStock(K, S.so, bk, { window: (z0, z1, r0, r1) => { const zc = lp(z0, z1, .55), yc = (r0[0] + r0[1] + r1[0] + r1[1]) / 4, rr = Math.min((z1 - z0) * .46, (Math.min(r0[1] - r0[0], r1[1] - r1[0])) / 2 - .014), W = [];   // (a crescent window, its horns pointing forward)
        for (let i = 0; i <= 16; i++) { const a = lp(-Math.PI * .4, Math.PI * .4, i / 16); W.push([zc + Math.cos(a) * rr, yc + Math.sin(a) * rr]); } for (let i = 16; i >= 0; i--) { const a = lp(-Math.PI * .3, Math.PI * .3, i / 16); W.push([zc - rr * .34 + Math.cos(a) * rr * .76, yc + Math.sin(a) * rr * .76]); } return W; } });
      if (C.win) K.extrude(polyGrow(formFlat(C.win), .0013), C.w - .003, fire, C.x, 0, null, [polyGrow(formFlat(C.win), -.0009)]); }
    if (Z.pump) { K.loft(Z.pump, st, bk); for (const u of [.25, .75]) { const z = K.at(Z.pump, u); K.band(Z.pump, z - .0012, z + .0012, .0009, au, st); } }
    const gC = K.cover(K.outline('grip'), { mat: bk, facet: .003 }); K.inlay(gC, { inset: .003, glow: fire });
    const mC = K.cover(K.outline('mag'), { mat: bk, facet: .003 }); K.inlay(mC, { inset: .0035, mat: bk, glow: fire,
      // a drum is the eclipse itself: a gold sun, the black moon across it leaving a burning crescent, a corona round it
      drum: (h, sx, xf, H) => { const r = h.r; dPut(H, dSlab(fStar(18, r * .86, r * .64, { alt: r * .76 }), .0014), fire, xf + sx * .0008, h); dPut(H, dDisc(r * .6, .0026), au, xf + sx * .0014, h); const m = dPut(H, dDisc(r * .56, .0036), bk, xf + sx * .0018, h); m.position.z -= r * .12; m.position.y += r * .06; } });
  },
  /* the knife: a straight black blade with an edge of gold fire, a black disc for a guard ringed in a corona */
  blade: 'totality',
  knife(H) { const { side } = H, bk = ecBlack(), au = ecGold(), fire = kM(H, 'fi3', () => choreoMat(EC.col));
    side([[-.012, .014], [-.205, .012], [-.24, -.002], [-.205, -.014], [-.012, -.014]], .0064, bk, 0, .0014);
    kEdge(H, [[-.012, -.0142], [-.205, -.0142], [-.24, -.0022]], .0019, .0072, fire); kEdge(H, [[-.24, .0002], [-.205, .0122], [-.03, .0122]], -.0016, .0072, au);
    side(fStar(14, .032, .022, { alt: .027 }).map(([a, b]) => [-.012 + a * .45, b]), .0096, fire, 0, 0); H.add(new THREE.CylinderGeometry(.021, .021, .0124, 32), bk, 0, 0, -.012, 0, 0, Math.PI / 2);
    kGrip(H, bk, { wrap: au }); H.lathe([[.1, .012], [.106, .0145], [.116, .0125], [.12, .006]], au, 0, 0, 16);
  } };
