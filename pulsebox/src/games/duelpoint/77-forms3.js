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
    if (fam === 'pistol') { const zb = -.094, zf = R.z0 - .001; return K.accBelow.some(b => b.max.z > zf - .02 && b.min.z < zb) ? null : { Q: R, zb, zf, prow: true, d: .024, sink: .003, yP: K.bot(R, zf) - .004, pistol: true }; }
    return null;
  }
  function fUnderTop(K, U) {
    const n = Math.max(8, Math.round((U.zb - U.zf) / .012)), top = [], sink = U.sink || .0025;
    for (let i = 0; i <= n; i++) { const z = lp(U.zb, U.zf, i / n), lo = K.lowAt(z); top.push([z, Math.min((lo == null ? K.bot(U.Q, z) - .0016 : lo) + sink, K.by - K.boreR - .0025)]); }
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
  // the sight line: nothing a line adds rises within this of it
  const fRoom = K => K.sight - .012;

  /* ---------- SOLARIS (Mythic) ----------
     Theme: a weapon of the noon sun, carried by a sun-priest. Radiant, serene, blinding.
     Materials: white ceramic (soft clearcoat), polished gold, sunlight. Shape language: smooth curves and rays, never jagged.
     The outline: a sunburst fanned round the muzzle (below and to the sides, never over it), a gold bow hung under the
     barrel like a crescent with daylight through it, a sun disc with rays on each flank that turns, a stock swept into a
     wing with a crescent cut through it, a sun at the foot of the grip and a sunrise at the foot of the magazine.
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
    // the muzzle and its sunburst: rays fanned below and to the sides, longest straight down
    const U = fUnder(K);
    K.muzzle(U ? [[0, .001], [.008, .0026], [.02, .0022], [.03, .001]] : [[0, .001], [.008, .0026], [.02, .0022], [.034, .0016], [.042, .004]], gold);   // (with no bow behind it, the collar runs back to meet the body)
    { const n = small ? 7 : 9, sp = small ? .5 : .4, zr = K.tip + .011, ks = U ? 1 : .55;   // (shorter where no bow hangs behind them)
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * sp, down = -Math.sin(a), Lr = ((small ? .011 : .014) + (small ? .007 : .011) * down * (i % 2 ? .55 : 1)) * ks, p = K.surf(F, F.E[0].z, a, -.0012);
        K.shard(i % 2 ? sun : gold, p[0] + Math.cos(a) * Lr * .5, p[1] + Math.sin(a) * Lr * .5, zr, Lr * .62, small ? .0018 : .0024, 0, 0, a - Math.PI / 2, F.part); } }
    // the bow: a gold crescent hung under the barrel, daylight between it and the gun, its tip under the muzzle
    if (U) { const T = fUnderTop(K, U), L = U.zb - U.zf, d = U.d * (U.pistol ? .9 : 1.05), th = cl(L * .045, .0055, .011), tipZ = U.zf - (U.prow ? (small ? .013 : .019) : 0), tipY = U.prow ? U.yP : T.yAt(U.zf) - d * .3;
      const yb = T.yAt(U.zb), bz = (P0, C, P2, s) => [(1 - s) * (1 - s) * P0[0] + 2 * (1 - s) * s * C[0] + s * s * P2[0], (1 - s) * (1 - s) * P0[1] + 2 * (1 - s) * s * C[1] + s * s * P2[1]];
      const o0 = [U.zb, yb], oc = [lp(U.zb, tipZ, .42), Math.min(yb, tipY) - d * 1.9], o2 = [tipZ, tipY], i0 = [U.zb - L * .05, T.yAt(U.zb - L * .05)], ic = [oc[0], oc[1] + th * 2.1], i2 = [tipZ + (small ? .012 : .016), tipY + th * .45];
      const P = []; for (let i = 0; i <= 18; i++) P.push(bz(o0, oc, o2, i / 18));
      for (let i = 18; i >= 0; i--) { const q = bz(i0, ic, i2, i / 18); P.push([q[0], Math.min(q[1], T.yAt(Math.max(q[0], U.zf)) + .0008)]); }
      P.push([U.zb + .002, yb + .002]);
      fSlab(K, P, small ? .0062 : .0075, gold, sun, { part: U.part }); }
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
    // the stock: swept back into a wing, a crescent cut through it, edged in gold
    const S = fStock(K);
    if (S && !S.grip) { const { zA, zB, L, rT, rB, yT, yB, tl, bl } = S;
      const P = [[zA, rT], ['q', zA + L * .55, tl(.42) + .004, zB + .024, yT + .016], ['q', zB + .004, yT - .004, zB - .004, yT - .01], ['q', zB + .012, lp(yT, yB, .5), zB - .002, yB + .006], ['q', zB - .006, yB - .012, zB - .03, yB - .02], ['q', zA + L * .5, bl(.55) - .006, zA, rB]];
      const W = [[zA + L * .18, tl(.18) - .012], ['q', zA + L * .55, tl(.5) - .008, zB - .028, yT - .017], ['q', zA + L * .6, lp(tl(.6), bl(.6), .5) + .006, zA + L * .2, lp(tl(.2), bl(.2), .42)]];
      fSlab(K, P, .03, cer, gold, { holes: [W], bev: .003 });
      K.extrude([[zB - .012, yT - .01], [zB + .005, yT - .011], [zB + .006, yB + .007], [zB - .012, yB + .012]], .033, gold, 0, .002); }
    else if (S && S.grip) { const C = fGripStock(K, S.so, cer, { window: (z0, z1, r0, r1) => [[z0, lp(r0[0], r0[1], .38)], ['q', lp(z0, z1, .5), r0[1] - .01, z1, r1[1] - .016], ['q', lp(z0, z1, .55), lp(r1[0], r1[1], .4), z0, lp(r0[0], r0[1], .38)]] });
      if (C.win) K.extrude(polyGrow(formFlat(C.win), .0013), C.w - .003, gold, C.x, 0, null, [polyGrow(formFlat(C.win), -.0009)]);
      fSlab(K, [[C.z1 - .04, C.butt[1] - .002], ['q', C.z1, C.butt[1] + .004, C.z1 + .018, C.butt[1] + .012], ['q', C.z1 + .002, C.butt[1] - .006, C.z1 - .006, C.butt[1] - .016]], C.w * .7, gold, null); }
    if (Z.pump) { K.loft(Z.pump, st, cer); for (const u of [.2, .8]) { const z = K.at(Z.pump, u); K.band(Z.pump, z - .0015, z + .0015, .0009, gold, st); } }
    // the grip: ceramic, a line of sunlight inlaid, a gold sun at its foot
    const gC = K.cover(K.outline('grip'), { mat: cer }); K.inlay(gC, { inset: .003, glow: sun });
    if (gC && !pistol) { const f = fFoot(gC), zc = (f.zF + f.zB) / 2, r = cl((f.zB - f.zF) * .4, .009, .015); fSlab(K, fStar(8, r, r * .6, { a0: Math.PI / 8 }).map(([a, b]) => [zc + a, f.yM - r * .35 + b]), gC.w * .8, gold, null); }
    // the magazine: ceramic, gold inlay, and a sunrise at its foot (a half sun, rays fanned downward)
    const mC = K.cover(K.outline('mag'), { mat: cer }); K.inlay(mC, { inset: .0035, mat: gold, glow: sun });
    if (mC) { const f = fFoot(mC), zc = (f.zF + f.zB) / 2, r = cl((f.zB - f.zF) * .55, .012, .026), P = [[zc + r * .9, f.yM + .006]];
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
