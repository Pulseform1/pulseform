  /* ---------- 77 forms4: the Paragon lines in the new style ----------
     Starforge, Riftborn and Glyphbound, each a body of its own to tools/duelpoint-skin-plan.md, built with the tools in
     77-forms and 77-forms2 and the shared pieces in 77-forms3. They replace the painted kits of 77-forms. */

  /* ---- the Paragons' fine detail: strokes laid on a body's sides (cracks, veins, runes), each set in one draw ---- */
  // each stroke [z0, y0, z1, y1, w]: a bar from (z0, y0) to (z1, y1), w wide, standing th/2 off the side at x(z, y), facing
  // out (only its face: two triangles a stroke)
  function pStrokes(list, th, xAt, sides = [-1, 1]) { const G = [];
    for (const [z0, y0, z1, y1, w] of list) { const L = Math.hypot(z1 - z0, y1 - y0) + w * .7, a = Math.atan2(y1 - y0, z1 - z0), zm = (z0 + z1) / 2, ym = (y0 + y1) / 2, x = xAt(zm, ym) + th / 2;
      for (const sx of sides) G.push(new THREE.PlaneGeometry(L, w).rotateY(sx * Math.PI / 2).rotateX(-a * sx).translate(sx * x, ym, zm)); }
    return G.length ? mergeGeos(G) : null; }
  // a crack: a jagged line from (z, y) heading off at angle a, n steps of about s, forking now and then, kept inside the box
  // (z0 < z < z1, lo(z) < y < hi(z)); added to out
  function pCrack(seed, z, y, a, s, n, w, box, out = []) { let r = seed % 233280; const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    const walk = (z, y, a, n, w, d) => { for (let i = 0; i < n; i++) { a += (rnd() - .5) * 1.1; const k = .6 + rnd() * .8, z2 = z + Math.cos(a) * s * k, y2 = y + Math.sin(a) * s * k;
        if (z2 < box.z0 || z2 > box.z1 || y2 < box.lo(z2) || y2 > box.hi(z2)) break; out.push([z, y, z2, y2, w]); if (d < 2 && rnd() < .3) walk(z2, y2, a + (rnd() < .5 ? .9 : -.9), Math.max(1, n - i - 2), w * .7, d + 1); z = z2; y = y2; w *= .93; } };
    walk(z, y, a, n, w, 0); return out; }
  // a rune of an old script no one reads: a stem and two or three strokes off it, in a cell w by h round (z, y)
  function pRune(k, z, y, w, h, sw, out = []) { const r = i => { const x = Math.sin(k * 127.1 + i * 311.7) * 43758.5453; return x - Math.floor(x); }, P = (c, v) => [z + c * w, y + v * h], st = r(1) < .5 ? 0 : -.5;
    out.push([...P(st, -.5), ...P(st, .5), sw]); const n = 2 + (r(2) < .45 ? 1 : 0);
    for (let i = 0; i < n; i++) { const t = Math.floor(r(3 + i) * 6), v = [.5, 0, -.5][Math.floor(r(9 + i) * 3)];
      out.push(t === 0 ? [...P(st, v), ...P(st + .5, v - .25), sw] : t === 1 ? [...P(st, v), ...P(st + .5, v + .25), sw] : t === 2 ? [...P(-.5, v), ...P(.5, v), sw] : t === 3 ? [...P(.5, .5), ...P(.5, -.1), sw] : t === 4 ? [...P(st, -.5), ...P(.5, -.2), sw] : [...P(-.3, .3), ...P(.3, -.3), sw]); }
    return out; }
  // a geometry made for one side (sx 1 or -1), made for both and joined
  const pBoth = make => mergeGeos([make(1), make(-1)]);
  // a polygon cut by the line through a and b: the part on its left (side 1) or right (side -1)
  function pCut(P, a, b, side) { const f = p => side * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])), out = [];
    for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], fp = f(p), fq = f(q); if (fp >= 0) out.push(p); if ((fp >= 0) !== (fq >= 0)) { const t = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
    return out; }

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
  const SF_HAMMER = 'float hd = sCell(sUV(210.0)), sl = smoothstep(.55, .82, sF(vSP * 9.0 + 2.0)), ft = sF(vSP * 16.0); vec3 film = ft < .5 ? mix(vec3(.12, .2, .55), vec3(.38, .14, .45), ft * 2.0) : mix(vec3(.38, .14, .45), vec3(.6, .4, .14), ft * 2.0 - 1.0); sd = sd * (.78 + .32 * smoothstep(.0, .75, hd)) + vec3(.03, .025, .021) * smoothstep(.55, .9, hd) + film * .09 * sl;';   // (hammer dimples, and the oil-slick colours heat leaves on iron in patches)
  const sfIron = () => lineMat('starforge', 'ir5', () => surfMat(fstd({ color: flc('#3b322c'), metalness: .5, roughness: .46, flatShading: true, ei: 1.35 }), { key: 'sfir', edge: [SF.col, .26, 3], dif: SF_HAMMER }), () => lowMat('sfir', 10, (u, v, T) => { const hd = T.cell(u, v, 8), sl = T.sm(.55, .82, T.fb(u, v, 3, 2)), ft = T.fb(u, v, 4, 5), film = ft < .5 ? T.mix([.12, .2, .55], [.38, .14, .45], ft * 2) : T.mix([.38, .14, .45], [.6, .4, .14], ft * 2 - 1); return [T.add(T.add(T.k(T.hex('#3a302a'), .76 + .34 * T.sm(0, .75, hd)), [.07, .055, .045], T.sm(.55, .9, hd)), film, .22 * sl), null]; }, { flatShading: true }));
  const sfBronze = () => lineMat('starforge', 'br4', () => fstd({ color: flc('#7a5432'), metalness: .9, roughness: .42, ei: 1.2 }), () => new THREE.MeshLambertMaterial({ color: flc('#6e4c2e') }));
  // the plates nearest the crucible are heat-tinted the way steel goes in the fire: blue at the mouth, through violet to
  // straw, then the dark of the iron (a colour on every corner of the plates, from how far back it is)
  const sfTemper = () => lineMat('starforge', 'tp5', () => surfMat(fstd({ color: flc('#ffffff'), vertexColors: true, metalness: .7, roughness: .46, flatShading: true, ei: 1 }), { key: 'sftp', edge: [SF.col, .27, 3], dif: 'float hd = sCell(sUV(210.0)); sd *= .7 + .45 * smoothstep(.0, .75, hd);' }), () => new THREE.MeshLambertMaterial({ color: flc('#ffffff'), vertexColors: true, flatShading: true }));
  function sfTint(g, z0, z1) { const pa = g.attributes.position, c = new Float32Array(pa.count * 3), S = [[0, [.035, .08, .4]], [.1, [.2, .05, .3]], [.2, [.52, .27, .05]], [.34, [.044, .031, .025]]];
    for (let i = 0; i < pa.count; i++) { const u = cl((pa.getZ(i) - z0) / (z1 - z0), 0, 1); let k = S.length - 1; for (let j = 0; j < S.length - 1; j++) if (u < S[j + 1][0]) { k = j; break; }
      const A = S[k], B = S[Math.min(k + 1, S.length - 1)], t = B === A ? 0 : cl((u - A[0]) / (B[0] - A[0]), 0, 1); for (let m = 0; m < 3; m++) c[i * 3 + m] = lp(A[1][m], B[1][m], t); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  // the forge's mark: a molten eight-pointed star in a bronze ring, a white-hot heart, on both sides at x
  function sfSigil(K, zc, yc, rs, x, part, br, mol, hot) {
    K.mesh(pBoth(sx => new THREE.TorusGeometry(rs, rs * .11, 5, 28).rotateY(Math.PI / 2).translate(sx * (x + .0004), yc, zc)), br, 0, 0, 0, 0, 0, 0, part);
    K.mesh(pBoth(sx => formExtrude(fStar(8, rs * .84, rs * .34, { alt: rs * .58 }), .0012, 0).translate(sx * x, yc, zc)), mol, 0, 0, 0, 0, 0, 0, part);
    K.mesh(pBoth(sx => new THREE.SphereGeometry(rs * .2, 10, 6).translate(sx * (x + .0006), yc, zc)), hot, 0, 0, 0, 0, 0, 0, part); }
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
      const pl = fLoftE(K, F, E2, st, sfTemper()); sfTint(pl.geometry, K.tip, F.z1);
      // bronze rivets along the front lip of every plate, on both flanks
      const RV = []; secs.forEach((q, i) => { const hi = small ? .0048 : .0062, z = (i ? q.za + .0008 : q.za) + .0045, x = (q.w + hi + st.off) * .95 + .0005, yc = (Math.min(q.t + hi, q.cap) + q.b - hi) / 2, hh = (Math.min(q.t + hi, q.cap) - q.b + hi) / 2;
        for (const v of [-.36, .36]) for (const sx of [-1, 1]) RV.push(new THREE.SphereGeometry(.0017, 6, 4).translate(sx * x, yc + v * hh, z)); });
      K.mesh(mergeGeos(RV), br, 0, 0, 0, 0, 0, 0, F.part);
      for (let i = 1; i < n; i++) { const q = secs[i - 1], m = .0034; K.mesh(formLoft([{ z: q.zb - .003, w: q.w + m, t: q.t + m, b: q.b - m, cap: q.cap }, { z: q.zb + .0006, w: q.w + m, t: q.t + m, b: q.b - m, cap: q.cap }], st, 0, by, null), mol, 0, 0, 0, 0, 0, 0, F.part); } }
    else K.loft(F, st, ir);
    // the crucible: a squat iron bucket at the muzzle, its rim thick, a ring of molten metal glowing inside its lip
    K.muzzle(small ? [[0, .0026], [.002, .0058], [.005, .0066], [.018, .0066], [.022, .0036], [.026, .0012]] : [[0, .003], [.003, .0078], [.006, .0088], [.03, .0088], [.035, .006], [.04, .002]], ir);
    K.mesh(new THREE.TorusGeometry(K.boreR + (small ? .0034 : .0046), small ? .0012 : .0016, 6, 24), mol, 0, by, K.tip - .0018, 0, 0, 0, F.part);
    K.mesh(new THREE.TorusGeometry(K.boreR + .0012, .0008, 6, 20), hot, 0, by, K.tip - .0022, 0, 0, 0, F.part);
    // sparks lifting off the crucible's lip, a few at a time (not on the fast look)
    if (!K.low) { const n = 10, g = new THREE.BufferGeometry(), pa = new Float32Array(n * 3), r0 = K.boreR + (small ? .004 : .0055), sd = Array.from({ length: n }, (_, i) => [i / n * TAU + .3 * Math.sin(i * 7.1), (i * .37) % 1, .7 + (i * .53) % .6]);
      g.setAttribute('position', new THREE.BufferAttribute(pa, 3)); const pts = new THREE.Points(g, fmat('starforge', 'emb4', () => new THREE.PointsMaterial({ color: flc(SF.hot), size: .0032, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false })));
      pts.frustumCulled = false; K.group(0, 0, 0, F.part).add(pts);
      K.wake(pts, (o, t, q) => { const on = q.draw < 1 ? q.draw : 1; for (let i = 0; i < n; i++) { const [a, ph, sp] = sd[i], u = (t * .55 * sp + ph) % 1, rr = r0 + u * .004; pa[i * 3] = Math.cos(a) * rr * (1 + u); pa[i * 3 + 1] = by + Math.sin(a) * rr + u * .016 * on; pa[i * 3 + 2] = K.tip - .002 + u * u * .01; } g.attributes.position.needsUpdate = true; o.material.opacity = .95 * on; }); }
    if (pistol) {   // the anvil: a shroud over the slide, its face flat along the top, its horn running forward to the muzzle's face
      // (clear of the bore), a heel standing out behind; a molten line round its edge
      const zf = Math.max(F.z0, (R ? R.z0 : F.z0) - .032), z1 = F.z1, yt = z => Math.min(K.top(F, z), K.cap(F, z)) - .0006, yb = z => K.bot(F, z) + .0012, ft = Math.min(.013, (yt(zf) - by) - .006), hz = K.tip + .0015;   // (the horn ends at the muzzle's face, its bevel and molten rim included, not past it)
      // (the body, then the face: a thick plate along the top, wider than the body, running out into the horn and the heel)
      fSlab(K, [[zf + .003, yt(zf + .003) - ft + .001], [zf + .003, yb(zf + .003)], [z1 - .003, yb(z1 - .003)], [z1 - .003, yt(z1 - .003) - ft + .001]], (F.wMax + .0016) * 2, ir, null, { part: F.part, bev: .0012 });
      // (the horn's underside stays clear of the bore in front of the muzzle)
      const P = [[zf + .006, yt(zf + .006)], [hz, by + .0148], [hz + .003, by + .0122], [K.tip + .001, by + .0122], ['q', zf + .003, yt(zf) - ft + .001, zf + .007, yt(zf) - ft], [z1 - .002, yt(z1) - ft], [z1 + .006, yt(z1) - ft - .003], [z1 + .013, yt(z1) - ft * .5], [z1 + .012, yt(z1) - .001], [z1 - .004, yt(z1 - .004)]];
      fSlab(K, P, (F.wMax + .0042) * 2, ir, mol, { part: F.part, bev: .0012, rimW: .001 });
      for (const sx of [-1, 1]) K.extrude([[zf + .02, yt(zf + .02) - ft - .004], [z1 - .02, yt(z1 - .02) - ft - .004], [z1 - .02, yt(z1 - .02) - ft - .0068], [zf + .02, yt(zf + .02) - ft - .0068]], .0012, br, sx * (F.wMax + .0028), 0, F.part); }
    if (R) { K.shell(R, [[0, .05], [0, .84], [.06, 1], [.9, 1], [1, .88], [1, .05]], ir, { bev: .0012 });
      for (const u of [.12, .88]) { K.plate(R, [[u - .025, .08], [u + .025, .08], [u + .025, .92], [u - .025, .92]], br, { th: .0012, gap: .0034 }); for (const v of [.2, .8]) K.plate(R, fStar(6, .012, .011).map(([a, b]) => [u + a, v + b * 1.5]), ir, { th: .0014, gap: .0048 }); }
      K.plate(R, [[.18, .46], [.82, .5], [.82, .54], [.18, .52]], mol, { th: .0006, gap: .0034 });
      // molten veins cracking out of the seam across the flanks, and the forge's mark
      const xr = R.wMax + .0026, bx = { z0: R.z0 + .008, z1: R.z1 - .008, lo: z => K.bot(R, z) + .005, hi: z => Math.min(K.top(R, z), K.cap(R, z)) - .005 }, V = [];
      for (const [k, u, a] of [[11, .3, -2.3], [23, .5, .8], [37, .6, -.7], [41, .36, 2.2]]) { const z = K.at(R, u), y = lp(bx.lo(z), bx.hi(z), .5); pCrack(k * 97 + 13, z, y, a, small ? .006 : .009, small ? 5 : 7, .0016, bx, V); }
      const vg = pStrokes(V, .0008, () => xr); if (vg) K.mesh(vg, mol, 0, 0, 0, 0, 0, 0, R.part);
      { const zs = K.at(R, pistol ? .78 : .72), h = Math.min(K.top(R, zs), K.cap(R, zs)) - K.bot(R, zs); sfSigil(K, zs, lp(K.bot(R, zs), Math.min(K.top(R, zs), K.cap(R, zs)), .5), cl(h * .3, .007, .015), xr + .0006, R.part, br, mol, hot); } }
    // the stock: a forge hammer. A shaft of iron back from the receiver, a great iron head standing across the butt (its
    // striking face is the butt plate), bronze-strapped, a molten seam round its waist
    const head = (z0, z1, yc, hh, w) => { const c = .006, P = [[z0, yc + hh / 2 - c], [z0 + c, yc + hh / 2], [z1 - c, yc + hh / 2], [z1, yc + hh / 2 - c], [z1, yc - hh / 2 + c], [z1 - c, yc - hh / 2], [z0 + c, yc - hh / 2], [z0, yc - hh / 2 + c]];
      K.extrude(P, w, ir, 0, .003); const zm = (z0 + z1) / 2;
      for (const dz of [-.3, .3]) { const z = lp(z0, z1, .5 + dz); K.extrude([[z - .0035, yc + hh / 2 + .0008], [z + .0035, yc + hh / 2 + .0008], [z + .0035, yc - hh / 2 - .0008], [z - .0035, yc - hh / 2 - .0008]], w + .002, br, 0, .001); }
      K.extrude([[zm - .0012, yc + hh / 2 + .0004], [zm + .0012, yc + hh / 2 + .0004], [zm + .0012, yc - hh / 2 - .0004], [zm - .0012, yc - hh / 2 - .0004]], w + .0024, mol, 0, 0);
      K.extrude([[z1 - .0006, yc + hh / 2 - c - .002], [z1 + .0014, yc + hh / 2 - c - .002], [z1 + .0014, yc - hh / 2 + c + .002], [z1 - .0006, yc - hh / 2 + c + .002]], w - .006, hot, 0, 0);
      sfSigil(K, zm, yc, Math.min(z1 - z0, hh) * .26, w / 2 + .0008, null, br, mol, hot); };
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
    // a sidearm's grip ends in a hammer's head, standing out fore and aft of the foot, bronze-banded, a molten edge
    if (mC && !mC.round) { const f = fFoot(mC); if (pistol) { fSlab(K, [[f.zF - .015, f.yM + .005], [f.zB + .011, f.yM + .005], [f.zB + .013, f.yM - .003], [f.zB + .011, f.yM - .013], [f.zF - .015, f.yM - .013], [f.zF - .018, f.yM - .004]], mC.w + .008, ir, mol, { holder: mC.holder, x: mC.x, bev: .0018 });
        for (const z of [f.zF - .008, f.zB + .004]) K.slabIn(mC.holder, [[z - .0025, f.yM + .0056], [z + .0025, f.yM + .0056], [z + .0025, f.yM - .0136], [z - .0025, f.yM - .0136]], mC.w + .0098, br, mC.x, .0006); }
      else ingot(mC, f); }
  },
  /* the knife, a star-forged seax: a heavy single-edged blade with a broken back, hammered iron, a molten crack down its
     middle and a white-hot edge; a guard like a small anvil, a grip bound in bronze, a hammer's head for a pommel */
  blade: 'star-forged seax',
  knife(H) { const { side, rbox } = H, ir = sfIron(), br = sfBronze(), mol = kM(H, 'mol4', () => choreoMat(SF.col));
    side([[-.012, .016], [-.15, .021], [-.236, -.002], [-.2, -.018], [-.012, -.015]], .0076, ir, 0, .0018);
    kEdge(H, [[-.014, -.0155], [-.2, -.0186], [-.237, -.0036]], .0024, .0086, mol);
    H.add(pStrokes(pCrack(4242, -.03, .003, Math.PI, .02, 9, .0018, { z0: -.215, z1: -.02, lo: () => -.011, hi: () => .014 }), .0007, () => .0041), mol, 0, 0, 0);
    side([[.002, .02], [-.008, .028], [-.024, .028], [-.016, .016], [-.016, -.016], [-.006, -.022], [.002, -.022]], .022, ir, 0, .002);
    H.add(pBoth(sx => formExtrude(fStar(8, .0095, .004, { alt: .007 }), .001, 0).translate(sx * .0114, .002, -.011)), mol, 0, 0, 0); H.add(pBoth(sx => new THREE.TorusGeometry(.0105, .0011, 5, 24).rotateY(Math.PI / 2).translate(sx * .0112, .002, -.011)), br, 0, 0, 0);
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
  const rfGlass = () => lineMat('riftborn', 'gl5', () => surfMat(fphys({ color: flc('#08070e'), roughness: .05, metalness: .3, clearcoat: 1, clearcoatRoughness: .04, flatShading: true, ei: 1.7 }), { key: 'rfgl', edge: [RF.col, .3, 3.4],   // (black glass crazed inside: fine cracks catching the rift's light, a violet depth)
    dif: 'float c1 = 1.0 - abs(sN(vSP * 55.0) * 2.0 - 1.0), c2 = 1.0 - abs(sN(vSP * 130.0 + 3.0) * 2.0 - 1.0), lines = max(smoothstep(.978, .994, c1), smoothstep(.975, .992, c2) * .45); sd = sd * (.75 + .5 * sF(vSP * 24.0)) + vec3(.022, .012, .05) * smoothstep(.45, .9, sF(vSP * 11.0));', emi: 'vec3(.12, .65, .8) * lines * 1.1 + vec3(.012, .005, .03) * smoothstep(.55, .95, sF(vSP * 11.0))' }), () => lowMat('rfgl', 8, (u, v, T) => { const c1 = 1 - Math.abs(T.vn(u, v, 6, 6, 1) * 2 - 1), c2 = 1 - Math.abs(T.vn(u, v, 14, 14, 3) * 2 - 1), ln = Math.max(T.sm(.95, .99, c1), T.sm(.94, .985, c2) * .5); return [T.add(T.k(T.hex('#0d0b14'), .75 + .5 * T.fb(u, v, 6, 2)), [.05, .03, .11], T.sm(.45, .9, T.fb(u, v, 3, 4))), T.add(T.k([.12, .65, .8], ln * .9), [.02, .07, .09], .25)]; }, { flatShading: true }));
  const rfDark = () => lineMat('riftborn', 'dk5', () => surfMat(fstd({ color: flc('#1a1822'), metalness: .7, roughness: .35, ei: 1.2 }), { key: 'rfdk', dif: 'vec2 uv = sUV(1.0); sd = sd * (.78 + .38 * sN(vec3(uv.y * 1500.0, uv.y * 30.0, uv.x * 16.0))) + vec3(.02, .01, .045) * sF(vSP * 30.0);' }), () => lowMat('rfdk', 10, (u, v, T) => [T.add(T.k(T.hex('#1b1922'), .75 + .4 * T.vn(u, v, 5, 128, 7)), [.03, .015, .06], T.fb(u, v, 4, 8)), null]));   // (brushed, a violet anodised cast)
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
      // (a slit of light standing through the gun at the tear, its edges ragged: violet at its fringe, then cyan, white at its
      // heart; a sidearm's runs on down through the frame)
      const y0 = yc - hh * (pistol ? 3.4 : small ? 1.7 : 2), y1 = Math.min(yc + hh * (small ? 1.6 : 1.9), K.ceil(F, zr) - .003), wx = Math.max(ef.w, eb.w);
      const slit = (kw, xw, mat, sd) => { const B = [], ya = lp(yc, y0, .55 + .45 * kw), yb = lp(yc, y1, .55 + .45 * kw); for (let i = 0; i <= 12; i++) { const q = i / 12, k = Math.sin(q * Math.PI); B.push([-g * (.03 + .34 * kw * k * (.6 + .4 * ((i * 7 + sd) % 3) / 2)), lp(ya, yb, q)]); } for (let i = 12; i >= 0; i--) { const q = i / 12, k = Math.sin(q * Math.PI); B.push([g * (.03 + .34 * kw * k * (.6 + .4 * ((i * 5 + sd) % 3) / 2)), lp(ya, yb, q)]); }
        const m = K.mesh(formExtrude(B, xw * 2, 0), mat, 0, 0, zr, 0, 0, 0, F.part); K.wake(m, (o, t, q) => { const op = sm(cl((q.draw - .05) / .5, 0, 1)), nar = q.reload >= 0 ? 1 - .8 * sm(cl((q.reload - .05) / .15, 0, 1)) * (1 - sm(cl((q.reload - .76) / .08, 0, 1))) : 1; o.visible = op * nar > .1 + .25 * (1 - kw); o.scale.z = .85 + .15 * Math.sin(t * 9 + sd) * kw; }); };
      slit(1, wx + .0022, vi, 0); slit(.62, wx + .0028, rift, 1); slit(.26, wx + .0034, hot, 2);
      // cracks running out from the torn lips across the glass, forward on the front piece and back on the other
      { const xAt = z => (envAt(E, z, 'w') + .0048) * .887 + .0005, half2 = z => (Math.min(envAt(E, z, 't'), capAt(E, z)) - envAt(E, z, 'b')) / 2, ymid = z => (Math.min(envAt(E, z, 't'), capAt(E, z)) + envAt(E, z, 'b')) / 2, C = [];
        const bf = { z0: Math.max(F.z0 + .012, za - (small ? .05 : .09)), z1: za - .0008, lo: z => ymid(z) - half2(z) * .48, hi: z => ymid(z) + half2(z) * .48 }, bb2 = { z0: zb + .0008, z1: Math.min(F.z1 - .006, zb + (small ? .05 : .09)), lo: bf.lo, hi: bf.hi };
        for (const [k, v] of [[3, -.3], [7, .05], [13, .35]]) { pCrack(k * 131 + 7, za - .001, ymid(za) + v * half2(za), Math.PI, small ? .006 : .009, small ? 5 : 8, .0012, bf, C); pCrack(k * 71 + 29, zb + .001, ymid(zb) + v * half2(zb), 0, small ? .006 : .009, small ? 5 : 8, .0012, bb2, C); }
        const cg = pStrokes(C, .0007, z => xAt(z)); if (cg) K.mesh(cg, rift, 0, 0, 0, 0, 0, 0, F.part); }
      // a cloud of glass splinters hanging round the tear (never up into the sight line), gathering in when you draw, swaying
      { const nS = small ? 12 : 18, Rc = Math.max(ef.w, ef.h) + (small ? .008 : .012), Wl = (K.bb.max.x - K.bb.min.x + .034) / 2 - .01, A1 = [], A2 = [];
        for (let i = 0; i < nS; i++) { const a = -Math.PI / 2 + (i / nS - .5) * Math.PI * 1.7 + .2 * Math.sin(i * 5.3), rr = Rc + (i % 3) * .005, y = Math.sin(a) * rr; if (by + y > fRoom(K) - .006) continue;
          const len = (small ? .005 : .0075) * (.6 + .5 * ((i * 7) % 5) / 4); (i % 3 ? A1 : A2).push({ x: Math.cos(a) * Math.min(rr, Wl), y, z: (((i * 13) % 7) / 6 - .5) * g * 2.4, len, rad: len * .3, rx: i * 1.3, ry: i * .7, rz: a }); }
        const cg = K.group(0, by, zr, F.part); cg.userData.live = true;
        for (const [L2, mat] of [[A1, gl], [A2, vi]]) if (L2.length) { const m = new THREE.Mesh(rfShards(L2), mat); m.userData.formMade = 1; m.userData.live = true; cg.add(m); }
        K.wake(cg, (o, t, q) => { const out = sm(cl((q.draw - .1) / .7, 0, 1)), nar = q.reload >= 0 ? 1 - .3 * sm(cl((q.reload - .05) / .15, 0, 1)) * (1 - sm(cl((q.reload - .76) / .08, 0, 1))) : 1; o.rotation.z = Math.sin(t * .5) * .1; o.scale.set((.45 + .55 * out) * nar, (.45 + .55 * out) * nar, 1); }); } }
    // the muzzle: a collar of black glass, a ring of rift light round the bore
    K.muzzle([[0, .0012], [.004, .0032], [.014, .003], [.018, .0012]], gl); K.mesh(new THREE.TorusGeometry(K.boreR + .0016, .0008, 6, 6), rift, 0, by, K.tip - .0012, 0, 0, Math.PI / 6, F.part);
    if (R) { K.shell(R, [[0, .05], [0, .8], [.08, 1], [.6, 1], [.66, .9], [.74, 1], [1, 1], [1, .05]], gl, { bev: .0008 });
      K.plate(R, [[.05, .4], [.22, .52], [.3, .38], [.46, .55], [.6, .42], [.78, .58], [.95, .46], [.95, .5], [.78, .62], [.6, .46], [.46, .59], [.3, .42], [.22, .56], [.05, .44]], rift, { th: .0006, gap: .0032 });
      // and the glass of it cracked from the front, as if the tear had run back into it
      const bx = { z0: R.z0 + .004, z1: R.z1 - .01, lo: z => K.bot(R, z) + .005, hi: z => Math.min(K.top(R, z), K.cap(R, z)) - .004 }, C = [];
      for (const [k, v, a] of [[5, .7, .3], [9, .3, -.4], [17, .55, .05]]) { const z = R.z0 + .005; pCrack(k * 53 + 11, z, lp(bx.lo(z), bx.hi(z), v), a, small ? .007 : .01, small ? 6 : 9, .0013, bx, C); }
      const cg = pStrokes(C, .0007, () => R.wMax + .0024); if (cg) K.mesh(cg, rift, 0, 0, 0, 0, 0, 0, R.part); }
    // the stock: only a frame of light where the stock was, black glass shards held inside it
    const S = fStock(K);
    if (S && !S.grip) { const { zA, zB, L, rT, rB, yT, yB, tl, bl } = S, P = [[zA, rT], [zB, yT], [zB + .004, yT - .006], [zB + .004, yB + .006], [zB, yB], [zA, rB]], In = polyGrow(formFlat(P), -.0055);
      K.extrude(P, .012, rift, 0, .0012, null, [In]); K.extrude(polyGrow(formFlat(P), -.0045), .015, dk, 0, .001, null, [polyGrow(formFlat(P), -.0062)]); K.extrude(In, .0016, K.choreo('#0b4450', { add: true }), 0, 0);   // (a faint curtain of the light across it)
      const sh = [[.2, .4, .9, 1], [.47, .55, 1, -1], [.76, .45, .95, 1]];
      sh.forEach(([u, v, k, s2], i) => { const z = zA + L * u, yt2 = tl(u) - .011, yb2 = bl(u) + .011, y = lp(yb2, yt2, v), hgt = (yt2 - yb2) * .78 * k, wz = L * .2 * k;
        const m = fSlab(K, [[-wz * .5, -hgt * .5], [wz * .5, -hgt * .25 * s2], [wz * .15, hgt * .5], [-wz * .4, hgt * .3]], .009, gl, vi, { bev: .0008 }); m.position.set(0, y, z); m.rotation.x = s2 * .12;
        K.wake(m, (o, t, q) => { o.rotation.x = s2 * .12 + Math.sin(t * .9 + i) * .05; }); }); }
    else if (S && S.grip) { const C = fGripStock(K, S.so, gl); if (C.win) { K.extrude(polyGrow(formFlat(C.win), .0013), C.w - .003, rift, C.x, 0, null, [polyGrow(formFlat(C.win), -.0009)]); const P = formFlat(C.win), zc = P.reduce((a, p) => a + p[0], 0) / P.length, yc = P.reduce((a, p) => a + p[1], 0) / P.length;
      for (const [dz, dy, k] of [[-.01, .004, 1], [.008, -.005, .8]]) K.slabIn(C.holder, [[zc + dz - .008 * k, yc + dy - .006 * k], [zc + dz + .009 * k, yc + dy - .002 * k], [zc + dz + .001 * k, yc + dy + .01 * k]], .005, gl, C.x, .0006); } }
    if (Z.pump) { K.loft(Z.pump, st, gl); for (const u of [.3, .7]) { const z = K.at(Z.pump, u); K.band(Z.pump, z - .001, z + .001, .0008, vi, st); } }
    // the grip and the magazine: black glass, a crack of light inlaid, a shard of glass for a foot
    const foot = (C, f, k) => fSlab(K, [[f.zF + .002, f.yM + .006], [f.zB - .002, f.yM + .006], [lp(f.zF, f.zB, .62), f.yM - .018 * k], [lp(f.zF, f.zB, .4), f.yM - .006 * k]], C.w * .8, gl, rift, { holder: C.holder, x: C.x, bev: .0006 });
    // the grip has a corner broken off it: the piece hangs just off the heel, rift light along the break
    let chunk = null, brk = null; const crackGrip = P => { const ys = P.map(p => p[1]), yM = Math.min(...ys), low = P.filter(p => p[1] < yM + .004), r = polyZRange(P, yM + .022); if (!r || !low.length) return P;
      const a = [Math.max(...low.map(p => p[0])) - .008, yM - .003], b = [r[1] + .003, yM + .022], ctr = P.reduce((q, p) => [q[0] + p[0] / P.length, q[1] + p[1] / P.length], [0, 0]), side = ((b[0] - a[0]) * (ctr[1] - a[1]) - (b[1] - a[1]) * (ctr[0] - a[0])) >= 0 ? 1 : -1;
      const keep = pCut(P, a, b, side), off = pCut(P, a, b, -side); if (keep.length < 3 || off.length < 3) return P; chunk = off; brk = [a, b]; return keep; };
    const gC = K.cover(K.outline('grip'), { mat: gl, facet: .004, edit: crackGrip }); K.inlay(gC, { inset: .003, glow: rift }); if (gC && !pistol) foot(gC, fFoot(gC), .8);
    if (gC && chunk) { const m = K.slabIn(gC.holder, chunk, gC.w - .0008, gl, gC.x, .0008), p0 = m.position.clone(); K.wake(m, (o, t, q) => { const k = .7 + .3 * Math.sin(t * 1.3); o.position.set(p0.x, p0.y - .0035 * k, p0.z + .0035 * k); o.rotation.x = .06 * Math.sin(t * .9); });
      const [a, b] = brk, d = Math.hypot(b[0] - a[0], b[1] - a[1]), nz = -(b[1] - a[1]) / d * .0007, ny = (b[0] - a[0]) / d * .0007; K.slabIn(gC.holder, [[a[0] - nz, a[1] - ny], [b[0] - nz, b[1] - ny], [b[0] + nz, b[1] + ny], [a[0] + nz, a[1] + ny]], gC.w + .001, rift, gC.x, 0); }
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
    H.add(pStrokes(pCrack(777, -.152, .002, 0, .014, 8, .0013, { z0: -.15, z1: -.02, lo: () => -.011, hi: () => .012 }).concat(pCrack(313, -.15, -.006, -.2, .012, 5, .001, { z0: -.15, z1: -.02, lo: () => -.011, hi: () => .012 })), .0006, () => .0036), rift, 0, 0, 0);
    for (const [y, z, k] of [[.016, -.163, 1], [-.017, -.168, .8]]) { const f = H.add(new THREE.OctahedronGeometry(.0042 * k, 0), gl, 0, y, z); f.scale.set(.5, 1.6, .5); H.live(f, (o, t) => { o.position.y = y + Math.sin(t * 1.7 + z * 90) * .0012; o.rotation.y = t * .8; }); }
    side([[.002, .018], [-.012, .034], [-.016, .016], [-.022, .006], [-.016, -.016], [-.01, -.032], [.002, -.018]], .02, gl, 0, .001);
    kGrip(H, dk, { wrap: gl }); side([[.1, .012], [.13, .002], [.104, -.014]], .02, gl, 0, .001);
  } };

  /* ---------- GLYPHBOUND (Paragon) ----------
     Theme: a relic cut from a standing stone, carved with runes that wake in your hands and remember every shot. Ancient,
     heavy, patient.
     Materials: grey carved stone (cut in flat faces), old gold in the carving, rune light (amber gold, a pale gold ring).
     Shape language: carved stone blocks, monoliths, runes; square, chamfered, stepped.
     The outline: the barrel is an obelisk lying down, stacked stone blocks tapering to a pyramid point at the muzzle, runes
     glowing in the grooves between the blocks; a ring of rune tablets orbits it on a tilt; the stock is a stone tablet,
     lines of runes cut right through it; a sidearm's grip is a slab of stone, its muzzle ringed by orbiting runes.
     The moment: drawn, the runes light one by one and the ring spins up; on a reload the ring stops and the runes go dim,
     and all of it flares when it seats. Finisher: the Seal, a circle of runes closes over them. */
  const GB = { col: '#ffd04a', c2: '#ffe9a8' };   // (no green anywhere: the owner wants it stone and gold)
  // the stone: grey stone with a grain at three sizes worked into its colour, weathered paler in patches, a faint gold light
  // at its edges (the noise runs on the shape's own coordinates, so it stays put on the gun)
  const gbStone = () => lineMat('glyphbound', 'st6', () => { const m = fstd({ color: flc('#77746e'), metalness: .06, roughness: .62, flatShading: true, ei: 1.1 }), e = flc(GB.col).multiplyScalar(.24);
    m.onBeforeCompile = sh => { sh.uniforms.uEdge = { value: e };
      sh.vertexShader = 'varying vec3 vSP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSP = position;');
      sh.fragmentShader = 'uniform vec3 uEdge;\nvarying vec3 vSP;\nfloat sH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\nfloat sN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(sH(i), sH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(sH(i + vec3(0.0, 1.0, 0.0)), sH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y), mix(mix(sH(i + vec3(0.0, 0.0, 1.0)), sH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(sH(i + vec3(0.0, 1.0, 1.0)), sH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }\n' + sh.fragmentShader
        .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'float sg = sN(vSP * 160.0) * .5 + sN(vSP * 480.0) * .3 + sN(vSP * 45.0) * .2, sw = smoothstep(.58, .8, sN(vSP * 70.0 + 7.3)), vr = 1.0 - abs(sN(vSP * 52.0 + 2.7) * 2.0 - 1.0), vn = smoothstep(.978, .996, vr);\n  vec4 diffuseColor = vec4( mix(diffuse * (.55 + .7 * sg) * mix(vec3(1.0), vec3(1.32, 1.3, 1.24), sw * .55), vec3(1.0, .6, .14), vn * .75), opacity );')
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'outgoingLight += uEdge * pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 3.0);\n  gl_FragColor = vec4( outgoingLight, diffuseColor.a );'); };
    m.customProgramCacheKey = () => 'gbstone6'; return m; }, () => lowMat('gbst', 8, (u, v, T) => { const sg = T.fb(u, v, 10, 1), sw = T.sm(.58, .8, T.fb(u, v, 5, 4)), vr = 1 - Math.abs(T.vn(u, v, 2, 2, 7) * 2 - 1), vn = T.sm(.965, .992, vr); return [T.mix(T.k(T.mix(T.hex('#77746e'), T.hex('#a8a49b'), sw * .4), .72 + .45 * sg), [1, .66, .2], vn * .9), T.k([.3, .18, .03], vn)]; }, { flatShading: true }));
  // runes in a row from z0 to z1 at height y (k seeds the script), cell w by h
  const gbRow = (k, z0, z1, y, w, h, sw, out = []) => { const n = Math.max(1, Math.floor((z1 - z0) / (w * 1.7))), d = (z1 - z0) / n; for (let i = 0; i < n; i++) pRune(k + i * 7.3, z0 + d * (i + .5), y, w, h, sw, out); return out; };
  const gbGold = () => lineMat('glyphbound', 'au5', () => fstd({ color: flc('#ffc94a'), metalness: 1, roughness: .2, ei: 1.8 }), () => lowMat('gbau', 10, (u, v, T) => [T.k(T.hex('#ffc43a'), .84 + .24 * T.vn(u, v, 4, 96, 3)), [.32, .19, .01]]));   // (polished, warm)
  // a ring of rune tablets turning round (0, 0) in its own plane, radius r, standing like a circle of stones: each faces
  // outward, tw wide, th tall along the ring's axis; stone tablets and their glowing glyphs, two draws
  const gbRing = (n, r, tw, th, stone, glow) => { const S2 = [], G2 = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < n; i++) { const a = i / n * TAU; q.setFromEuler(e.set(0, 0, a - Math.PI / 2)); m4.compose(v.set(Math.cos(a) * r, Math.sin(a) * r, 0), q, s1);
      S2.push(new THREE.BoxGeometry(tw, .0026, th).applyMatrix4(m4)); const g = i % 3 === 0 ? [[0, .002, .0012, th * .5], [0, -.002, tw * .6, .001]] : i % 3 === 1 ? [[-.0012, 0, .001, th * .6], [.0012, .001, .001, th * .4]] : [[0, 0, tw * .55, .001], [0, .0022, .001, th * .3]];
      for (const [x, z, w, h] of g) G2.push(new THREE.BoxGeometry(w, .0012, h).translate(x, .0016, z).applyMatrix4(m4)); }
    const grp = new THREE.Group(); grp.add(new THREE.Mesh(mergeGeos(S2), stone), new THREE.Mesh(mergeGeos(G2), glow)); grp.children.forEach(o => { o.userData.formMade = 1; }); return grp; };
  FORMS.glyphbound = { v2: 1,
  pal(M2) { const s = gbStone(), au = gbGold(); Object.assign(M2, { steel: au, metal: s, dark: s, poly: s, rubber: s, fin: s, acc: au, glow: fmat('glyphbound', 'glowB', () => fsolid(GB.col)) }); if (M2.wood) M2.wood = s; if (M2.grip) M2.grip = s; },
  gun(K) {
    const { Z, A, by, fam } = K, F = Z.fore, R = Z.recv, pistol = fam === 'pistol', small = pistol || fam === 'rev' || fam === 'stub';
    const sto = gbStone(), au = gbGold(), rune = K.choreo(GB.col), sea = K.choreo(GB.c2); K.dropDecals();
    const st = { n: 9, sides: 4, rot: Math.PI / 4, off: .002, flat: true };
    if (!pistol) {   // the obelisk: stone blocks stacked along the barrel, each a step bigger than the one in front, a pyramid at the point
      const n = small ? 2 : cl(Math.round((F.z1 - F.z0) / .1), 3, 4), E = F.E, secs = []; let pw = 0, pt = -9, pb = 9;
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, es = E.filter(e => e.z >= K.at(F, a) - 1e-6 && e.z <= K.at(F, b) + 1e-6); let w = 0, t = -9, bt = 9, cap = 9;
        for (const e of es) { w = Math.max(w, e.w); t = Math.max(t, e.t); bt = Math.min(bt, e.b); cap = Math.min(cap, e.cap); }
        const m = .002 + i * .0016; w = Math.max(w + m, pw + .0016); t = Math.max(t + m, pt + .0016); bt = Math.min(bt - m, pb - .0016); pw = w; pt = t; pb = bt; secs.push({ za: K.at(F, a), zb: K.at(F, b), w, t, b: bt, cap }); }
      const E2 = [], s0 = secs[0], pz = Math.min(s0.za + (small ? .02 : .032), lp(s0.za, s0.zb, .45)), tipR = Math.max(K.rM, K.boreR) + .0026;
      E2.push({ z: s0.za, w: Math.min(tipR, s0.w), t: Math.min(by + tipR, s0.t), b: Math.max(by - tipR, s0.b), cap: s0.cap }, { z: pz, w: s0.w, t: s0.t, b: s0.b, cap: s0.cap });   // (a wide double bore no longer flares the point out past the stone behind it)
      secs.forEach((q, i) => { const z0 = i ? q.za + .004 : pz + .0008; if (i) E2.push({ z: q.za + .0008, w: secs[i - 1].w - .0016, t: secs[i - 1].t - .0016, b: secs[i - 1].b + .0016, cap: q.cap }); E2.push({ z: z0, w: q.w, t: q.t, b: q.b, cap: q.cap }, { z: q.zb, w: q.w, t: q.t, b: q.b, cap: q.cap }); });
      // (the pyramid at the point is gilded, as they were; the blocks behind it stone)
      fLoftE(K, F, E2.slice(0, 2), st, au); K.mesh(formLoft(E2.slice(1), st, 0, by, null), sto, 0, 0, 0, 0, 0, 0, F.part);
      // the runes in the grooves between the blocks, and a gold band at the pyramid's foot
      for (let i = 1; i < n; i++) { const q = secs[i - 1]; K.mesh(formLoft([{ z: secs[i].za - .0002, w: q.w - .0012, t: q.t - .0012, b: q.b + .0012, cap: q.cap }, { z: secs[i].za + .0034, w: q.w - .0012, t: q.t - .0012, b: q.b + .0012, cap: q.cap }], st, 0, by, null), rune, 0, 0, 0, 0, 0, 0, F.part); }
      K.mesh(formLoft([{ z: pz - .0004, w: s0.w + .0006, t: s0.t + .0006, b: s0.b - .0006, cap: s0.cap }, { z: pz + .003, w: s0.w + .0006, t: s0.t + .0006, b: s0.b - .0006, cap: s0.cap }], st, 0, by, null), au, 0, 0, 0, 0, 0, 0, F.part);
      // runes carved along each flank of every block, lit from inside
      const RN = []; secs.forEach((q, i) => { const z0 = (i ? q.za + .006 : pz + .006), z1 = q.zb - .004, y = (Math.min(q.t, q.cap) + q.b) / 2, h = Math.min((Math.min(q.t, q.cap) - q.b) * .4, small ? .01 : .013); if (z1 - z0 > .012) gbRow(31 + i * 17, z0, z1, y, h * .62, h, .0011, RN).forEach(r2 => { r2.blk = q.w; }); });
      const rg = pStrokes(RN, .0009, (z) => { const q = secs.find(q2 => z >= q2.za && z <= q2.zb) || secs[0]; return q.w + st.off + .0006; }); if (rg) K.mesh(rg, rune, 0, 0, 0, 0, 0, 0, F.part); }
    else { K.loft(F, st, sto); K.band(F, F.z0 + .003, F.z0 + .009, .0012, au, st);
      // a sidearm's slide carries a line of runes down each side
      const z0 = F.z0 + .03, z1 = F.z1 - .03, y = lp(K.bot(F, (z0 + z1) / 2), Math.min(K.top(F, (z0 + z1) / 2), K.cap(F, (z0 + z1) / 2)), .5), h = .008;
      const rg = pStrokes(gbRow(91, z0, z1, y, h * .62, h, .001), .0009, z => K.half(F, z) + st.off + .0006); if (rg) K.mesh(rg, rune, 0, 0, 0, 0, 0, 0, F.part); }
    K.muzzle([[0, .0012], [.003, .0026], [.009, .0026], [.012, .0012]], au); K.mesh(new THREE.TorusGeometry(K.boreR + .0014, .0008, 4, 4), rune, 0, by, K.tip - .0018, 0, 0, Math.PI / 4, F.part);
    // the rune ring: tablets of stone orbiting the barrel on a tilt (no higher than the sight line allows, no wider than the
    // allowance), their glyphs lit; it spins up when drawn and stops on a reload
    { const tilt = pistol ? 1.3 : .5, bodyAt = z => Math.max(K.half(F, z), Math.min(K.top(F, z), K.cap(F, z)) - by, by - K.bot(F, z)) + .005, sup = A.sup ? A.sup[2] : null, pz = Z.pump ? [Z.pump.z0 - .03, Z.pump.z1 + .03] : null;
      const tw = pistol ? .008 : small ? .011 : .014, th = pistol ? .008 : small ? .016 : .02, r = Math.min((K.bb.max.x - K.bb.min.x + .036) / 2 - .004 - tw * .6, pistol ? Math.min(.03, (fRoom(K) - by - .004 - th * .5) / Math.cos(tilt)) : small ? .036 : .043), n = pistol ? 8 : small ? 9 : 10;
      const yo = pistol ? by : Math.min(by, fRoom(K) - .004 - r * Math.cos(tilt) - th * .5 * Math.sin(tilt));   // (a long gun's sits low enough that its top passes under the sight line)
      // (where the barrel is slimmest, clear of your hands; a sidearm's lies almost flat round its nose, behind the muzzle)
      let zc = null, best = 9; if (pistol) zc = K.tip + r * Math.sin(tilt) + tw + .006; else for (let i = 0; i <= 30; i++) { const z = lp(K.at(F, .1), K.at(F, .75), i / 30); if (sup != null && Math.abs(z - sup) < .08) continue; if (pz && z > pz[0] && z < pz[1]) continue; const b = Math.max(bodyAt(z - r * .8), bodyAt(z), bodyAt(z + r * .8)); if (b < best) { best = b; zc = z; } }
      if (zc != null && (pistol || r > best + .004)) { const outer = K.group(0, yo, zc, F.part); outer.rotation.x = -tilt; outer.userData.live = true;
        const ring = gbRing(n, r, tw, th, au, sea); outer.add(ring); ring.userData.live = true; let ang = 0;
        K.wake(ring, (o, t, q) => { const up = sm(cl((q.draw - .1) / .6, 0, 1)), dr = q.reload >= 0 ? 1 - sm(cl((q.reload - .04) / .12, 0, 1)) * (1 - sm(cl((q.reload - .78) / .08, 0, 1))) : 1; ang += (.15 + 1.4 * up * dr + (q.seat || 0) * 6) * .016; o.rotation.z = ang; }); } }
    if (R) { K.shell(R, [[0, .05], [0, .9], [.05, 1], [.95, 1], [1, .9], [1, .05]], sto, { bev: .0008 });
      K.plate(R, [[.08, .2], [.92, .2], [.92, .24], [.08, .24]], au, { th: .0008, gap: .0028 });
      // a line of runes along the receiver, and a medallion: a disc of stone in a gold rim, a circle of runes round a pale gold seal
      const xr = R.wMax + .0028, zq = K.at(R, pistol ? .45 : .4), yq = lp(K.bot(R, zq), Math.min(K.top(R, zq), K.cap(R, zq)), .62), hq = Math.min((Math.min(K.top(R, zq), K.cap(R, zq)) - K.bot(R, zq)) * .22, .011);
      const RN = gbRow(53, K.at(R, .1), K.at(R, pistol ? .62 : .58), yq, hq * .62, hq, .001);
      const zs = K.at(R, pistol ? .8 : .78), hs = Math.min(K.top(R, zs), K.cap(R, zs)) - K.bot(R, zs), ys = lp(K.bot(R, zs), Math.min(K.top(R, zs), K.cap(R, zs)), .5), rs = cl(hs * .3, .008, .015);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, c = Math.cos(a), s2 = Math.sin(a); RN.push([zs + c * rs * .5, ys + s2 * rs * .5, zs + c * rs * .78, ys + s2 * rs * .78, .0009]); if (i % 2) RN.push([zs + Math.cos(a - .2) * rs * .66, ys + Math.sin(a - .2) * rs * .66, zs + Math.cos(a + .2) * rs * .66, ys + Math.sin(a + .2) * rs * .66, .0008]); }
      K.mesh(pStrokes(RN, .0009, z => Math.abs(z - zs) < rs * 1.1 ? xr + .0016 : xr), rune, 0, 0, 0, 0, 0, 0, R.part);
      K.mesh(pBoth(sx => new THREE.CylinderGeometry(rs, rs, .002, 24).rotateZ(Math.PI / 2).translate(sx * (xr + .0002), ys, zs)), sto, 0, 0, 0, 0, 0, 0, R.part);
      K.mesh(pBoth(sx => new THREE.TorusGeometry(rs, rs * .1, 5, 28).rotateY(Math.PI / 2).translate(sx * (xr + .0008), ys, zs)), au, 0, 0, 0, 0, 0, 0, R.part);
      K.mesh(pBoth(sx => new THREE.SphereGeometry(rs * .2, 10, 6).translate(sx * (xr + .001), ys, zs)), sea, 0, 0, 0, 0, 0, 0, R.part); }
    // the stock: a stone tablet, its back cut in an arch, stepped where it meets the receiver, three lines of runes cut
    // right through it
    const S = fStock(K);
    if (S && !S.grip) { const { zA, zB, L, rT, rB, yT, yB } = S, H = yT - yB, ya = yT - Math.min(H * .35, L * .3);
      const P = [[zA, rT], [zA + L * .1, rT], [zA + L * .1, lp(rT, yT, .5) + .004], [zA + L * .2, lp(rT, yT, .5) + .004], [zA + L * .2, yT], [zB - (yT - ya), yT], ['q', zB + .004, yT, zB + .004, ya], [zB + .004, yB], [zA + L * .2, yB], [zA + L * .2, lp(rB, yB, .5) - .004], [zA + L * .1, lp(rB, yB, .5) - .004], [zA + L * .1, rB], [zA, rB]];
      const slots = [.3, .5, .7].map((v, i) => { const y = lp(yB + .012, yT - .012, v), z0 = zA + L * (.3 + (i % 2) * .05), z1 = zB - .016 - (i === 2 ? .012 : 0); return [[z0, y - .0028], [z1, y - .0028], [z1, y + .0028], [z0, y + .0028]]; });
      fSlab(K, P, .03, sto, au, { holes: slots, bev: .0025 }); for (const sl of slots) K.extrude(polyGrow(formFlat(sl), .0012), .0275, rune, 0, 0, null, [formFlat(sl)]);
      // and lines of runes carved between the slots, as if the tablet were written on
      const RN = []; [.2, .4, .6, .8].forEach((v, i) => { const y = lp(yB + .012, yT - .012, v); gbRow(71 + i * 13, zA + L * (.3 + (i % 2) * .04), zB - .02 - (i === 3 ? .014 : 0), y, .0045, .0068, .0009, RN); });
      K.mesh(pStrokes(RN, .0009, () => .0156), rune, 0, 0, 0, 0, 0, 0); }
    else if (S && S.grip) { const C = fGripStock(K, S.so, sto, { facet: .004, window: (z0, z1, r0, r1) => { const y = (r0[0] + r0[1] + r1[0] + r1[1]) / 4; return [[z0, y - .004], [z1, y - .004], [z1, y + .004], [z0, y + .004]]; } });
      if (C.win) K.extrude(polyGrow(formFlat(C.win), .0013), C.w - .003, rune, C.x, 0, null, [polyGrow(formFlat(C.win), -.0009)]); }
    if (Z.pump) { K.loft(Z.pump, st, sto); for (const u of [.2, .8]) { const z = K.at(Z.pump, u); K.band(Z.pump, z - .0016, z + .0016, .001, au, st); } }
    // the grip: a slab of stone, squared off and bigger than the grip it covers (a sidearm's most of all); runes down it
    const slab = P => polyFacet(polyGrow(polyHull(P), pistol ? .0065 : .003), pistol ? .009 : .006);
    const gC = K.cover(K.outline('grip'), { mat: sto, edit: slab }); K.inlay(gC, { inset: .0035, glow: rune });
    if (gC) { const f = fFoot(gC); fSlab(K, [[f.zF - .003, f.yM + .008], [f.zB + .003, f.yM + .008], [f.zB + .003, f.yM - .006], [f.zF - .003, f.yM - .006]], gC.w + .004, sto, au, { holder: gC.holder, x: gC.x, bev: .0016 }); }
    const mC = K.cover(K.outline('mag'), { mat: sto, facet: .004 }); K.inlay(mC, { inset: .0035, mat: au, glow: rune,
      // a drum is a rune circle: rings of gold turning against each other, glyphs round them, a glowing seal at the heart
      drum: (h, sx, xf, H) => { const r = h.r * .86; dPut(H, dDisc(r, .0018), sto, xf + sx * .0004, h); dPut(H, dRing(r * .92, .0009, 4 * 10), rune, xf + sx * .0012, h); dPut(H, dRing(r * .6, .0009, 32), rune, xf + sx * .0012, h);
        const T = [], U = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, w = r * .07; T.push(dSlab([[Math.cos(a) * r * .66 - w, Math.sin(a) * r * .66 - w * .5], [Math.cos(a) * r * .66 + w, Math.sin(a) * r * .66 - w * .5], [Math.cos(a) * r * .86, Math.sin(a) * r * .86]], .002)); }
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; U.push(dSlab([[Math.cos(a) * r * .2, Math.sin(a) * r * .2], [Math.cos(a + .5) * r * .52, Math.sin(a + .5) * r * .52], [Math.cos(a + .2) * r * .5, Math.sin(a + .2) * r * .5]], .002)); }
        dPut(H, mergeGeos(T), au, xf + sx * .0016, h, (o, t) => { o.rotation.x = sx * t * .3; }); dPut(H, mergeGeos(U), rune, xf + sx * .0016, h, (o, t) => { o.rotation.x = -sx * t * .5; }); dPut(H, dDisc(r * .14, .003), sea, xf + sx * .002, h); } });
    // the magazine's foot is a block of stone; a sidearm's grip stands on a stepped plinth, gilded at its edges, as a
    // monument does
    if (mC && !mC.round) { const f = fFoot(mC);
      if (pistol) fSlab(K, [[f.zF - .002, f.yM + .007], [f.zB + .002, f.yM + .007], [f.zB + .002, f.yM - .001], [f.zB + .006, f.yM - .001], [f.zB + .006, f.yM - .006], [f.zB + .01, f.yM - .006], [f.zB + .01, f.yM - .012], [f.zF - .01, f.yM - .012], [f.zF - .01, f.yM - .006], [f.zF - .006, f.yM - .006], [f.zF - .006, f.yM - .001], [f.zF - .002, f.yM - .001]], mC.w + .01, sto, au, { holder: mC.holder, x: mC.x, bev: .0012 });
      else fSlab(K, [[f.zF - .002, f.yM + .007], [f.zB + .002, f.yM + .007], [f.zB + .002, f.yM - .007], [f.zF - .002, f.yM - .007]], mC.w + .004, sto, rune, { holder: mC.holder, x: mC.x, bev: .0014 }); }
  },
  /* the knife, a runestone: a broad leaf of carved stone, a channel of runes glowing down it, a guard of two stone blocks, a
     cube for a pommel with a glyph on it */
  blade: 'runestone',
  knife(H) { const { side, rbox } = H, sto = gbStone(), au = gbGold(), rune = kM(H, 'ru4', () => choreoMat(GB.col));
    side([[-.012, .016], [-.08, .022], [-.2, .012], [-.242, 0], [-.2, -.012], [-.08, -.022], [-.012, -.016]], .0082, sto, 0, .0014);
    side([[-.03, .0035], [-.19, .0016], [-.19, -.0016], [-.03, -.0035]], .0092, au, 0, 0);
    H.add(pStrokes(gbRow(17, -.19, -.035, 0, .0034, .0052, .0007), .0006, () => .0049), rune, 0, 0, 0);   // (a line of runes down the gold channel)
    for (const sy of [-1, 1]) rbox(.026, .016, .016, sto, 0, sy * .022, -.012, .002);
    kGrip(H, sto, { wrap: au }); rbox(.03, .03, .026, sto, 0, 0, .114, .003); rbox(.0315, .012, .004, rune, 0, 0, .114, .0005);
  } };
