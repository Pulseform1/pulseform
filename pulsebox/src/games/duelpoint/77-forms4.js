  /* ---------- 77 forms4: the Paragon lines in the new style ----------
     Starforge, Riftborn and Glyphbound, each a body of its own to tools/duelpoint-skin-plan.md, built with the tools in
     77-forms and 77-forms2 and the shared pieces in 77-forms3. They replace the painted kits of 77-forms. */

  /* ---------- STARFORGE (Paragon) ----------
     Theme: a weapon hammered out on an anvil at the heart of a dying star. Heavy, molten, brutal.
     Materials: blackened forged iron (hammer-dark, facets catching the light, a hot glow at its edges), white-hot molten
     seams, dull bronze straps.
     Shape language: forged iron in heavy steps; plates stacked like armour, molten light in every seam.
     The outline: the barrel is armoured in plates stacked one behind the next, each standing proud of the one in front, a
     molten seam glowing in every step; the muzzle is a crucible, a squat iron bucket with a molten lip; the stock is a
     forge hammer, a shaft back to a great iron head standing across the butt; a sidearm's slide is shrouded as an anvil, its
     horn reaching forward over the muzzle, its heel behind.
     The moment: drawn, the seams heat up back to front; on a reload they cool and flare when it seats.
     Finisher: Hammerfall, three blows of a star's hammer. */
  const SF = { col: '#ff8a2a', hot: '#ffe2b0' };
  const sfIron = () => lineMat('starforge', 'ir4', () => edgeLit(fstd({ color: flc('#2b2420'), metalness: .78, roughness: .46, flatShading: true, ei: 1.25 }), SF.col, .26, 3), () => new THREE.MeshLambertMaterial({ color: flc('#2e2622'), flatShading: true }));
  const sfBronze = () => lineMat('starforge', 'br4', () => fstd({ color: flc('#7a5432'), metalness: .9, roughness: .42, ei: 1.2 }), () => new THREE.MeshLambertMaterial({ color: flc('#6e4c2e') }));
  FORMS.starforge = { v2: 1,
  pal(M2) { const ir = sfIron(), br = sfBronze(); Object.assign(M2, { steel: ir, metal: ir, dark: ir, poly: ir, rubber: br, fin: ir, acc: br, glow: fmat('starforge', 'glowB', () => fsolid(SF.col)) }); if (M2.wood) M2.wood = ir; if (M2.grip) M2.grip = br; },
  gun(K) {
    const { Z, by, fam } = K, F = Z.fore, R = Z.recv, pistol = fam === 'pistol', small = pistol || fam === 'rev' || fam === 'stub';
    const ir = sfIron(), br = sfBronze(), mol = K.choreo(SF.col), hot = K.choreo(SF.hot); K.dropDecals();
    const st = { n: 3.2, sides: 8, rot: Math.PI / 8, off: .0016, flat: true };
    if (!pistol) {   // the armour: plates stacked along the barrel, each proud of the one in front, a molten seam in each step
      const n = small ? 3 : cl(Math.round((F.z1 - F.z0) / .07), 4, 7), E = F.E, E2 = [], secs = [];
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, es = E.filter(e => e.z >= K.at(F, a) - 1e-6 && e.z <= K.at(F, b) + 1e-6); let w = 0, t = -9, bt = 9, cap = 9;
        for (const e of es) { w = Math.max(w, e.w); t = Math.max(t, e.t); bt = Math.min(bt, e.b); cap = Math.min(cap, e.cap); } secs.push({ za: K.at(F, a), zb: K.at(F, b), w, t, b: bt, cap }); }
      secs.forEach((q, i) => { const lo = .0016, hi = small ? .0048 : .0062, z0 = i ? q.za + .0008 : q.za;   // (big at its front, sloping down to its back)
        E2.push({ z: z0, w: q.w + hi, t: q.t + hi, b: q.b - hi, cap: q.cap }, { z: q.zb, w: q.w + lo, t: q.t + lo, b: q.b - lo, cap: q.cap }); });
      fLoftE(K, F, E2, st, ir);
      for (let i = 1; i < n; i++) { const q = secs[i - 1], m = .0034; K.mesh(formLoft([{ z: q.zb - .003, w: q.w + m, t: q.t + m, b: q.b - m, cap: q.cap }, { z: q.zb + .0006, w: q.w + m, t: q.t + m, b: q.b - m, cap: q.cap }], st, 0, by, null), mol, 0, 0, 0, 0, 0, 0, F.part); } }
    else K.loft(F, st, ir);
    // the crucible: a squat iron bucket at the muzzle, its rim thick, a ring of molten metal glowing inside its lip
    K.muzzle(small ? [[0, .0026], [.002, .0058], [.005, .0066], [.018, .0066], [.022, .0036], [.026, .0012]] : [[0, .003], [.003, .0078], [.006, .0088], [.03, .0088], [.035, .006], [.04, .002]], ir);
    K.mesh(new THREE.TorusGeometry(K.boreR + (small ? .0034 : .0046), small ? .0012 : .0016, 6, 24), mol, 0, by, K.tip - .0018, 0, 0, 0, F.part);
    K.mesh(new THREE.TorusGeometry(K.boreR + .0012, .0008, 6, 20), hot, 0, by, K.tip - .0022, 0, 0, 0, F.part);
    if (pistol) {   // the anvil: a shroud over the slide, its face flat along the top, its horn reaching forward over the muzzle (clear
      // of the bore), a heel standing out behind; a molten line round its edge
      const zf = Math.max(F.z0, (R ? R.z0 : F.z0) - .032), z1 = F.z1, yt = z => Math.min(K.top(F, z), K.cap(F, z)) - .0006, yb = z => K.bot(F, z) + .0012, ft = Math.min(.013, (yt(zf) - by) - .006), hz = K.tip - .021;
      // (the body, then the face: a thick plate along the top, wider than the body, running out into the horn and the heel)
      fSlab(K, [[zf + .003, yt(zf + .003) - ft + .001], [zf + .003, yb(zf + .003)], [z1 - .003, yb(z1 - .003)], [z1 - .003, yt(z1 - .003) - ft + .001]], (F.wMax + .0016) * 2, ir, null, { part: F.part, bev: .0012 });
      // (the horn's underside stays clear of the bore in front of the muzzle)
      const P = [[zf + .006, yt(zf + .006)], [hz, by + .0148], [hz + .003, by + .0122], [K.tip + .001, by + .0122], ['q', zf + .003, yt(zf) - ft + .001, zf + .007, yt(zf) - ft], [z1 - .002, yt(z1) - ft], [z1 + .006, yt(z1) - ft - .003], [z1 + .013, yt(z1) - ft * .5], [z1 + .012, yt(z1) - .001], [z1 - .004, yt(z1 - .004)]];
      fSlab(K, P, (F.wMax + .0042) * 2, ir, mol, { part: F.part, bev: .0012, rimW: .001 });
      for (const sx of [-1, 1]) K.extrude([[zf + .02, yt(zf + .02) - ft - .004], [z1 - .02, yt(z1 - .02) - ft - .004], [z1 - .02, yt(z1 - .02) - ft - .0068], [zf + .02, yt(zf + .02) - ft - .0068]], .0012, br, sx * (F.wMax + .0028), 0, F.part); }
    if (R) { K.shell(R, [[0, .05], [0, .84], [.06, 1], [.9, 1], [1, .88], [1, .05]], ir, { bev: .0012 });
      for (const u of [.12, .88]) { K.plate(R, [[u - .025, .08], [u + .025, .08], [u + .025, .92], [u - .025, .92]], br, { th: .0012, gap: .0034 }); for (const v of [.2, .8]) K.plate(R, fStar(6, .012, .011).map(([a, b]) => [u + a, v + b * 1.5]), ir, { th: .0014, gap: .0048 }); }
      K.plate(R, [[.18, .46], [.82, .5], [.82, .54], [.18, .52]], mol, { th: .0006, gap: .0034 }); }
    // the stock: a forge hammer. A shaft of iron back from the receiver, a great iron head standing across the butt (its
    // striking face is the butt plate), bronze-strapped, a molten seam round its waist
    const head = (z0, z1, yc, hh, w) => { const c = .006, P = [[z0, yc + hh / 2 - c], [z0 + c, yc + hh / 2], [z1 - c, yc + hh / 2], [z1, yc + hh / 2 - c], [z1, yc - hh / 2 + c], [z1 - c, yc - hh / 2], [z0 + c, yc - hh / 2], [z0, yc - hh / 2 + c]];
      K.extrude(P, w, ir, 0, .003); const zm = (z0 + z1) / 2;
      for (const dz of [-.3, .3]) { const z = lp(z0, z1, .5 + dz); K.extrude([[z - .0035, yc + hh / 2 + .0008], [z + .0035, yc + hh / 2 + .0008], [z + .0035, yc - hh / 2 - .0008], [z - .0035, yc - hh / 2 - .0008]], w + .002, br, 0, .001); }
      K.extrude([[zm - .0012, yc + hh / 2 + .0004], [zm + .0012, yc + hh / 2 + .0004], [zm + .0012, yc - hh / 2 - .0004], [zm - .0012, yc - hh / 2 - .0004]], w + .0024, mol, 0, 0);
      K.extrude([[z1 - .0006, yc + hh / 2 - c - .002], [z1 + .0014, yc + hh / 2 - c - .002], [z1 + .0014, yc - hh / 2 + c + .002], [z1 - .0006, yc - hh / 2 + c + .002]], w - .006, hot, 0, 0); };
    const S = fStock(K);
    if (S && !S.grip) { const { zA, zB, L, rT, rB, yT, yB } = S, hh = Math.min((yT - yB) * 1.45, .14), yc = (yT + yB) / 2, hl = cl(L * .34, .058, .078), z0 = zB - hl, sh = cl((rT - rB) * .5, .02, .03), sy = lp(yc, (rT + rB) / 2, .3);
      fSlab(K, [[zA, rT], ['q', zA + L * .16, sy + sh / 2, zA + L * .3, sy + sh / 2], [z0 + .002, sy + sh / 2 - .002], [z0 + .002, sy - sh / 2 + .002], [zA + L * .3, sy - sh / 2], ['q', zA + L * .16, sy - sh / 2, zA, rB]], .02, ir, mol, { bev: .003 });
      head(z0, zB + .004, yc, hh, .04); }
    else if (S && S.grip) { const C = fGripStock(K, S.so, ir, { window: false }), b = C.butt, hh = Math.min((b[1] - b[0]) * 1.42, .14), hl = .06; head(C.z1 - hl + .004, C.z1 + .008, (b[0] + b[1]) / 2, hh, C.w + .012); }
    if (Z.pump) { K.loft(Z.pump, st, ir); for (const u of [.25, .75]) { const z = K.at(Z.pump, u); K.band(Z.pump, z - .003, z + .003, .0012, br, st); } }
    // the grip: forged iron, a molten seam, bronze bands; an ingot of bronze at its foot
    const ingot = (C, f) => fSlab(K, [[f.zF - .002, f.yM + .006], [f.zB + .002, f.yM + .006], [f.zB + .006, f.yM - .009], [f.zF - .006, f.yM - .009]], C.w + .004, br, mol, { holder: C.holder, x: C.x, bev: .0016 });
    const gC = K.cover(K.outline('grip'), { mat: ir, facet: .003 }); K.inlay(gC, { inset: .003, glow: mol });
    if (gC && !pistol) ingot(gC, fFoot(gC));
    const mC = K.cover(K.outline('mag'), { mat: ir, facet: .003 }); K.inlay(mC, { inset: .0035, mat: br, glow: mol,
      // a drum is a molten core: white-hot metal under a black crust broken into plates, the cracks glowing between them
      drum: (h, sx, xf, H) => { const r = h.r * .86; dPut(H, dDisc(r, .0018), hot, xf + sx * .0006, h, (o, t) => { o.scale.setScalar(.96 + .04 * Math.sin(t * 3)); });
        const n = 7, cut = []; for (let i = 0; i < n; i++) cut.push(i / n * TAU + .25 * Math.sin(i * 2.3));
        for (let i = 0; i < n; i++) { const a0 = cut[i], a1 = i + 1 < n ? cut[i + 1] : cut[0] + TAU, P = [[Math.cos((a0 + a1) / 2) * r * .22, Math.sin((a0 + a1) / 2) * r * .22]]; for (let k = 0; k <= 6; k++) { const a = lp(a0, a1, k / 6); P.push([Math.cos(a) * r * .96, Math.sin(a) * r * .96]); }
          dPut(H, dSlab(polyGrow(P, -.0013), .0026), ir, xf + sx * .0014, h); }
        dPut(H, dDisc(r * .16, .0034), hot, xf + sx * .0018, h); } });
    if (mC && !mC.round) ingot(mC, fFoot(mC));
  },
  /* the knife, a star-forged seax: a heavy single-edged blade with a broken back, hammered iron, a molten crack down its
     middle and a white-hot edge; a guard like a small anvil, a grip bound in bronze, a hammer's head for a pommel */
  blade: 'star-forged seax',
  knife(H) { const { side, rbox } = H, ir = sfIron(), br = sfBronze(), mol = kM(H, 'mol4', () => choreoMat(SF.col));
    side([[-.012, .016], [-.15, .021], [-.236, -.002], [-.2, -.018], [-.012, -.015]], .0076, ir, 0, .0018);
    kEdge(H, [[-.014, -.0155], [-.2, -.0186], [-.237, -.0036]], .0024, .0086, mol);
    side([[-.03, .004], [-.07, .007], [-.1, .002], [-.14, .006], [-.17, .001], [-.14, .0035], [-.1, -.0005], [-.07, .0045], [-.03, .0015]], .0088, mol, 0, 0);
    side([[.002, .02], [-.008, .028], [-.024, .028], [-.016, .016], [-.016, -.016], [-.006, -.022], [.002, -.022]], .022, ir, 0, .002);
    kGrip(H, ir, { wrap: br }); rbox(.032, .052, .022, ir, 0, 0, .112, .004); rbox(.0335, .006, .024, mol, 0, 0, .112, .001);
  } };

  /* ---------- RIFTBORN (Paragon) ----------
     Theme: black glass torn open onto somewhere else; the light from the other side leaks through. Uncanny, fractured.
     Materials: black glass (a mirror finish, cut in flat faces, a cold light at its edges), dark alloy, and rift light: an
     electric cyan-white from the other side, fringed in violet.
     Shape language: torn black glass, jagged tears, shards hanging in the air.
     The outline: the gun is torn in two. The barrel breaks ahead of your hand, the front of it held off the rest across a
     gap of light, broken glass teeth round both torn ends and shards hanging round the tear; the stock is only a frame of
     light, black glass shards held inside it; a sidearm's slide is split the same way.
     The moment: drawn, the tear opens and the shards drift out to their places; on a reload it narrows to a crack and
     snaps open when it seats. Finisher: Riftfall, a tear opens in the air and swallows them. */
  const RF = { col: '#3af0ff', vi: '#a66bff', hot: '#e8fdff' };
  const rfGlass = () => lineMat('riftborn', 'gl4', () => edgeLit(fphys({ color: flc('#08070e'), roughness: .05, metalness: .3, clearcoat: 1, clearcoatRoughness: .04, flatShading: true, ei: 1.7 }), RF.col, .3, 3.4), () => new THREE.MeshLambertMaterial({ color: flc('#0d0b14'), emissive: flc('#061219'), flatShading: true }));
  const rfDark = () => lineMat('riftborn', 'dk4', () => fstd({ color: flc('#1a1822'), metalness: .7, roughness: .35, ei: 1.2 }), () => new THREE.MeshLambertMaterial({ color: flc('#1b1922') }));
  // shards in one draw: each { x, y, z, len, rad, rx, ry, rz }, a long octahedron
  const rfShards = list => mergeGeos(list.map(q => new THREE.OctahedronGeometry(1, 0).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(q.x, q.y, q.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(q.rx || 0, q.ry || 0, q.rz || 0)), new THREE.Vector3(q.rad, q.len, q.rad)))));
  FORMS.riftborn = { v2: 1,
  pal(M2) { const g = rfGlass(), d = rfDark(); Object.assign(M2, { steel: d, metal: d, dark: d, poly: g, rubber: d, fin: g, acc: d, glow: fmat('riftborn', 'glowB', () => fsolid(RF.col)) }); if (M2.wood) M2.wood = g; if (M2.grip) M2.grip = d; },
  gun(K) {
    const { Z, A, by, fam } = K, F = Z.fore, R = Z.recv, pistol = fam === 'pistol', small = pistol || fam === 'rev' || fam === 'stub';
    const gl = rfGlass(), dk = rfDark(), rift = K.choreo(RF.col), vi = K.choreo(RF.vi), hot = K.choreo(RF.hot); K.dropDecals();
    const st = { n: 2.4, sides: 6, rot: Math.PI / 6, off: .0048, flat: true }, E = F.E, at = z => ({ z, w: envAt(E, z, 'w'), t: envAt(E, z, 't'), b: envAt(E, z, 'b'), cap: capAt(E, z) });
    // the tear: where the barrel breaks (ahead of your hand), g wide
    const sup = A.sup ? A.sup[2] : null, g = pistol ? .014 : small ? .018 : .03, zr = cl(pistol ? K.at(F, .4) : small ? K.at(F, .5) : sup != null ? Math.min(sup - .085, K.at(F, .55)) : K.at(F, .45), F.z0 + .05 + g, F.z1 - .03 - g), za = zr - g / 2, zb = zr + g / 2;
    { const Ef = E.filter(e => e.z < za - .001).concat([at(za)]), Eb = [at(zb)].concat(E.filter(e => e.z > zb + .001));
      fLoftE(K, F, Ef, st, gl); K.mesh(formLoft(Eb, st, 0, by, null), gl, 0, 0, 0, 0, 0, 0, F.part);
      // the torn ends: broken glass teeth round each, pointing into the gap, a violet fringe of light on each lip
      const T = [], half = e => ({ w: e.w + .0042, h: (Math.min(e.t, e.cap) - e.b) / 2 + .0042, yc: (Math.min(e.t, e.cap) + e.b) / 2 }), ef = half(at(za)), eb = half(at(zb)), nT = small ? 5 : 7;
      for (let i = 0; i < nT; i++) for (const [e, z, dir] of [[ef, za, 1], [eb, zb, -1]]) { const a = (i + (dir > 0 ? .2 : .65)) / nT * TAU, len = (small ? .009 : .015) * (.6 + .4 * Math.abs(Math.sin(i * 2.7 + dir))), y = e.yc + Math.sin(a) * e.h * .9;
        if (y > K.ceil(F, z) - .004) continue; T.push({ x: Math.cos(a) * e.w * .9, y, z: z + dir * len * .45, len, rad: len * .32, rx: dir * Math.PI / 2 + Math.sin(i * 3.1) * .5, rz: Math.cos(i * 1.7) * .4 }); }
      K.mesh(rfShards(T), gl, 0, 0, 0, 0, 0, 0, F.part);
      for (const [e, z] of [[ef, za + .0012], [eb, zb - .0012]]) { const g2 = new THREE.TorusGeometry(1, .07, 4, 6); g2.rotateZ(Math.PI / 6); g2.scale(e.w + .0006, e.h + .0006, (e.w + e.h) / 2); K.mesh(g2, vi, 0, e.yc, z, 0, 0, 0, F.part); }
      // the light across the gap: a column of rift light along the bore, a flat blaze of it standing in the tear
      const yc = (ef.yc + eb.yc) / 2, hh = Math.min(ef.h, eb.h);
      K.mesh(formLoft([at(za - .002), at(zb + .002)], { n: 2.4, sides: 6, rot: Math.PI / 6, off: .0027, flat: true }, 0, by, null), hot, 0, 0, 0, 0, 0, 0, F.part);
      // (a slit of light standing through the gun at the tear, its edges ragged)
      const y0 = yc - hh * (small ? 1.6 : 1.9), y1 = Math.min(yc + hh * (small ? 1.6 : 1.9), K.ceil(F, zr) - .003), B = []; for (let i = 0; i <= 12; i++) { const q = i / 12, y = lp(y0, y1, q), k = Math.sin(q * Math.PI); B.push([zr - g * (.08 + .3 * k * (.6 + .4 * ((i * 7) % 3) / 2)), y]); } for (let i = 12; i >= 0; i--) { const q = i / 12, y = lp(y0, y1, q), k = Math.sin(q * Math.PI); B.push([zr + g * (.08 + .3 * k * (.6 + .4 * ((i * 5) % 3) / 2)), y]); }
      const blaze = K.mesh(formExtrude(B, (Math.max(ef.w, eb.w) + .0024) * 2, 0), rift, 0, 0, 0, 0, 0, 0, F.part); K.wake(blaze, (o, t, q) => { const op = sm(cl((q.draw - .05) / .5, 0, 1)), nar = q.reload >= 0 ? 1 - .8 * sm(cl((q.reload - .05) / .15, 0, 1)) * (1 - sm(cl((q.reload - .76) / .08, 0, 1))) : 1; o.visible = op * nar > .1; });
      // shards hanging round the tear, drifting
      const n = small ? 4 : 6, Rr = Math.max(ef.w, ef.h) + (small ? .01 : .016);
      for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU + .3, y0 = by + Math.sin(a) * Rr * .9; if (y0 > fRoom(K) - .004) continue; const sh = K.shard(i % 2 ? gl : vi, Math.cos(a) * Rr, y0, zr + (i % 3 - 1) * g * .4, (small ? .007 : .011) * (1 - (i % 3) * .2), small ? .0022 : .003, i * .7, i * 1.3, a, F.part);
        const p0 = sh.position.clone(); K.wake(sh, (o, t, q) => { const out = sm(cl((q.draw - .1) / .7, 0, 1)), k = .55 + .45 * out; o.position.set(p0.x * k, by + (p0.y - by) * k + Math.sin(t * 1.4 + i) * .0016, p0.z); o.rotation.y = i * 1.3 + t * .5; }); } }
    // the muzzle: a collar of black glass, a ring of rift light round the bore
    K.muzzle([[0, .0012], [.004, .0032], [.014, .003], [.018, .0012]], gl); K.mesh(new THREE.TorusGeometry(K.boreR + .0016, .0008, 6, 6), rift, 0, by, K.tip - .0012, 0, 0, Math.PI / 6, F.part);
    if (R) { K.shell(R, [[0, .05], [0, .8], [.08, 1], [.6, 1], [.66, .9], [.74, 1], [1, 1], [1, .05]], gl, { bev: .0008 });
      K.plate(R, [[.05, .4], [.22, .52], [.3, .38], [.46, .55], [.6, .42], [.78, .58], [.95, .46], [.95, .5], [.78, .62], [.6, .46], [.46, .59], [.3, .42], [.22, .56], [.05, .44]], rift, { th: .0006, gap: .0032 }); }
    // the stock: only a frame of light where the stock was, black glass shards held inside it
    const S = fStock(K);
    if (S && !S.grip) { const { zA, zB, L, rT, rB, yT, yB, tl, bl } = S, P = [[zA, rT], [zB, yT], [zB + .004, yT - .006], [zB + .004, yB + .006], [zB, yB], [zA, rB]], In = polyGrow(formFlat(P), -.0055);
      K.extrude(P, .012, rift, 0, .0012, null, [In]); K.extrude(polyGrow(formFlat(P), -.0045), .015, dk, 0, .001, null, [polyGrow(formFlat(P), -.0062)]);
      const sh = [[.2, .4, .9, 1], [.47, .55, 1, -1], [.76, .45, .95, 1]];
      sh.forEach(([u, v, k, s2], i) => { const z = zA + L * u, yt2 = tl(u) - .011, yb2 = bl(u) + .011, y = lp(yb2, yt2, v), hgt = (yt2 - yb2) * .78 * k, wz = L * .2 * k;
        const m = fSlab(K, [[-wz * .5, -hgt * .5], [wz * .5, -hgt * .25 * s2], [wz * .15, hgt * .5], [-wz * .4, hgt * .3]], .009, gl, vi, { bev: .0008 }); m.position.set(0, y, z); m.rotation.x = s2 * .12;
        K.wake(m, (o, t, q) => { o.rotation.x = s2 * .12 + Math.sin(t * .9 + i) * .05; }); }); }
    else if (S && S.grip) { const C = fGripStock(K, S.so, gl); if (C.win) { K.extrude(polyGrow(formFlat(C.win), .0013), C.w - .003, rift, C.x, 0, null, [polyGrow(formFlat(C.win), -.0009)]); const P = formFlat(C.win), zc = P.reduce((a, p) => a + p[0], 0) / P.length, yc = P.reduce((a, p) => a + p[1], 0) / P.length;
      for (const [dz, dy, k] of [[-.01, .004, 1], [.008, -.005, .8]]) K.slabIn(C.holder, [[zc + dz - .008 * k, yc + dy - .006 * k], [zc + dz + .009 * k, yc + dy - .002 * k], [zc + dz + .001 * k, yc + dy + .01 * k]], .005, gl, C.x, .0006); } }
    if (Z.pump) { K.loft(Z.pump, st, gl); for (const u of [.3, .7]) { const z = K.at(Z.pump, u); K.band(Z.pump, z - .001, z + .001, .0008, vi, st); } }
    // the grip and the magazine: black glass, a crack of light inlaid, a shard of glass for a foot
    const foot = (C, f, k) => fSlab(K, [[f.zF + .002, f.yM + .006], [f.zB - .002, f.yM + .006], [lp(f.zF, f.zB, .62), f.yM - .018 * k], [lp(f.zF, f.zB, .4), f.yM - .006 * k]], C.w * .8, gl, rift, { holder: C.holder, x: C.x, bev: .0006 });
    const gC = K.cover(K.outline('grip'), { mat: gl, facet: .004 }); K.inlay(gC, { inset: .003, glow: rift }); if (gC && !pistol) foot(gC, fFoot(gC), .8);
    const mC = K.cover(K.outline('mag'), { mat: gl, facet: .004 }); K.inlay(mC, { inset: .0035, mat: dk, glow: rift,
      // a drum is a portal: a black well, a ring of glass teeth round its rim pointing in, rift light round its edge, a
      // point of light at the far end of it, pulsing
      drum: (h, sx, xf, H) => { const r = h.r * .84; dPut(H, dDisc(r, .002), K.boreM, xf + sx * .0006, h); dPut(H, dRing(r, h.r * .05, 6), rift, xf + sx * .0014, h);
        const T = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, b = a + .2; T.push([Math.cos(a - .14) * r, Math.sin(a - .14) * r], [Math.cos(a) * r * .45, Math.sin(a) * r * .45], [Math.cos(b) * r, Math.sin(b) * r]); }
        dPut(H, mergeGeos(Array.from({ length: 9 }, (_, i) => dSlab(T.slice(i * 3, i * 3 + 3), .0022))), gl, xf + sx * .0016, h, (o, t) => { o.rotation.x = sx * t * .25; });
        dPut(H, new THREE.SphereGeometry(r * .12, 10, 8), hot, xf + sx * .001, h, (o, t) => { o.scale.setScalar(.7 + .3 * Math.sin(t * 3)); }); } });
    if (mC && !mC.round) foot(mC, fFoot(mC), pistol ? .7 : 1);
  },
  /* the knife, a broken blade: black glass snapped two thirds along, the point held off the rest across a gap of rift light,
     a shard guard, a glass pommel */
  blade: 'broken blade',
  knife(H) { const { side } = H, gl = rfGlass(), dk = rfDark(), rift = kM(H, 'rf4', () => choreoMat(RF.col));
    side([[-.012, .015], [-.15, .013], [-.158, .004], [-.149, -.003], [-.162, -.012], [-.012, -.014]], .0066, gl, 0, .0012);
    const tip = H.add(formExtrude(formFlat([[-.172, .012], [-.24, .0], [-.176, -.012], [-.166, -.004], [-.174, .003]]), .0066, .0012), gl, 0, 0, 0);
    H.live(tip, (o, t) => { o.position.y = Math.sin(t * 1.6) * .0012; o.position.z = -.002 - .002 * Math.sin(t * 1.1); });
    side([[-.158, .006], [-.168, .01], [-.164, -.012], [-.154, -.008]], .002, rift, 0, 0);
    kEdge(H, [[-.014, -.0145], [-.16, -.0125]], .0016, .0074, rift);
    side([[.002, .018], [-.012, .034], [-.016, .016], [-.022, .006], [-.016, -.016], [-.01, -.032], [.002, -.018]], .02, gl, 0, .001);
    kGrip(H, dk, { wrap: gl }); side([[.1, .012], [.13, .002], [.104, -.014]], .02, gl, 0, .001);
  } };
