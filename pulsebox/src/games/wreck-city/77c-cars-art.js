  /* ================= articulated rigs in town: the trailer's own model, swinging on the hitch =================
     The physics is in 50-cars.js (ART, trailerAt, stepTrailer). Here: the trailer models (the semi's box trailer comes
     from carGeoX, split from its cab; the tow truck's hooked wreck and the tractor's hay wagon are made here), the
     trailer's own group in the scene (paint, outline, the semi's spoiler and seasonal design), its shadow and glow, and
     snow on it. Shop and HQ pictures keep the whole vehicle as CARS describes it (the semi straight, the tow truck
     and the tractor on their own). */
  function artGeo(d, type, G) {
    const A = d.art; if (!A) return G;
    if (!G.art) {   // the tow truck and the tractor: the vehicle itself is the cab
      const P = new GB(), Tr = new GB(), O = new GB(), W = '#ffffff', PI = Math.PI, L = A.tl, hw = A.tw / 2, DK = '#2a2d35', BK = '#16171c';
      const pb = (x0, y0, z0, x1, y1, z1) => { P.box(x0, y0, z0, x1, y1, z1, W); O.box(x0, y0, z0, x1, y1, z1, W); };
      const tb = (x0, y0, z0, x1, y1, z1, c) => Tr.box(x0, y0, z0, x1, y1, z1, c);
      const tbo = (x0, y0, z0, x1, y1, z1, c) => { Tr.box(x0, y0, z0, x1, y1, z1, c); O.box(x0, y0, z0, x1, y1, z1, W); };
      const wheel = (x, r, w, z, hub) => { for (const s of [-1, 1]) { Tr.geo(new THREE.CylinderGeometry(r, r, w, 12), M4(x, r, s * z, PI / 2), BK); Tr.geo(new THREE.CylinderGeometry(r * .45, r * .45, w + .4, 8), M4(x, r, s * z, PI / 2), hub); } };
      // a bar from (x0, z0) to (x1, z1) at height y (the wagon's drawbar)
      const bar = (x0, z0, x1, z1, y, t, c) => { const l = Math.hypot(x1 - x0, z1 - z0); Tr.geo(new THREE.BoxGeometry(l, t, t), M4((x0 + x1) / 2, y, (z0 + z1) / 2, 0, -Math.atan2(z1 - z0, x1 - x0), 0), c); };
      let cap = null, top = 24;
      if (type === 'towtruck') {   // a dead old sedan, its front wheels up on the wheel lift and its rear ones rolling
        const fa = A.pin, ra = A.pin - A.lt;   // the front axle (on the hitch) and the rear one, in the wreck's own units
        wheel(fa, 5, 3.6, hw - 1.6, '#8a8f99'); wheel(ra, 5, 3.6, hw - 1.6, '#8a8f99');
        pb(-L / 2, 5, -hw, L / 2, 13, hw);                                        // the body
        pb(-L * .3, 13, -hw * .86, L * .14, 21.5, hw * .86);                       // the cabin
        tb(L * .14 - .4, 13.5, -hw * .8, L * .14 + .4, 21, hw * .8, '#9aa8b4'); tb(L * .14 - .5, 15, -hw * .3, L * .14 + .5, 20, hw * .2, '#5a6470');   // a cracked windscreen
        for (const s of [-1, 1]) tb(-L * .26, 14, s * hw * .87 - .2, L * .1, 20.5, s * hw * .87 + .2, '#2a3a4f');
        tb(-L * .3 - .3, 14, -hw * .7, -L * .3 + .3, 20.5, hw * .7, '#2a3a4f');
        tb(L * .2, 13, -hw * .7, L * .44, 14.6, hw * .2, '#6a4a3a'); tb(-L * .2, 21.5, -hw * .5, L * .04, 22.2, hw * .1, '#6a4a3a');   // rust on the hood and the roof
        tb(-L * .1, 6, hw - .2, L * .12, 11, hw + .5, DK); tb(-L * .38, 7, -hw - .5, -L * .2, 12, -hw + .2, DK);   // dents
        tb(L / 2 - 1.5, 4, -hw - .4, L / 2 + .5, 7.5, hw + .4, '#8a8f99'); tb(-L / 2 - 1.5, 4, -hw - .4, -L / 2 + .5, 7.5, hw * .4, '#8a8f99');   // the bumpers, one hanging off
        for (const s of [-1, 1]) tb(-L / 2 - .6, 9, s * hw * .62 - 2.5, -L / 2 + .2, 11.5, s * hw * .62 + 2.5, '#7a2a20');
        // the wheel lift's cradle under the front wheels, and the straps
        tbo(fa - 6.5, .5, -hw + .5, fa + 6.5, 2.6, hw - .5, '#ffd23f'); tb(fa - 1.2, .5, -3, fa + 11, 2.6, 3, '#3a3f4c');
        for (const s of [-1, 1]) tb(fa - .5, 2, s * (hw - 1.6) - 2.2, fa + .5, 10.4, s * (hw - 1.6) + 2.2, '#ff8a00');
        cap = { x: -L * .08, l: L * .4, y: 22.6 }; top = 22.2;
        // nose up: tipped back round the rear wheels so the front ones sit up on the lift (A.ground high)
        const tip = new THREE.Matrix4().makeTranslation(ra, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(A.ground, A.lt))).multiply(new THREE.Matrix4().makeTranslation(-ra, 0, 0));
        const out = { paint: P.build().applyMatrix4(tip), trim: Tr.build().applyMatrix4(tip), ol: O.build().applyMatrix4(tip), h: top + 4, tint: 'tcol', cap: { x: cap.x, l: cap.l, y: cap.y + (cap.x - ra) * A.ground / A.lt } };
        G.art = { cab: G, tr: out };
      } else {   // the tractor's hay wagon: a red-sided flatbed on one axle, a drawbar to the hitch, and a load of bales
        const ax = A.pin - A.lt;
        wheel(ax, 7, 4, hw - 2, '#ffd23f');
        tbo(-L / 2, 8, -hw + 1, L / 2, 11, hw - 1, '#8a5a30');                      // the bed
        for (let x = -L / 2 + 3; x < L / 2; x += 6) tb(x - .3, 10.9, -hw + 1.2, x + .3, 11.2, hw - 1.2, '#6a4020');
        for (const s of [-1, 1]) { pb(-L / 2, 11, s > 0 ? hw - 2.6 : -hw + 1, L / 2, 17, s > 0 ? hw - 1 : -hw + 2.6); tb(ax - 8, 6.5, s * (hw - 2) - .8, ax + 8, 8, s * (hw - 2) + .8, DK); }   // the sides, the axle mounts
        pb(-L / 2, 11, -hw + 1, -L / 2 + 1.6, 17, hw - 1); pb(L / 2 - 1.6, 11, -hw + 1, L / 2, 15, hw - 1);
        tb(-L / 2 + 4, 6, -1.5, L / 2, 8, 1.5, DK);
        bar(L / 2, -hw + 4, A.pin, 0, 7, 2, DK); bar(L / 2, hw - 4, A.pin, 0, 7, 2, DK); Tr.geo(new THREE.CylinderGeometry(2, 2, 2.4, 10), M4(A.pin, 7, 0), BK);
        const HY = '#e8c860', HS = '#b89a3a';
        for (const [x0, z0, y0] of [[-L / 2 + 2, -hw + 3, 11], [-L / 2 + 2, 0, 11], [-2, -hw + 3, 11], [-2, 0, 11], [-L / 2 + 8, -hw + 6, 19], [-L / 2 + 8, 1, 19]]) {
          const x1 = x0 + 16.5, z1 = z0 + hw - 4, y1 = y0 + 8; tbo(x0, y0, z0, x1, y1, z1, HY);
          for (const f of [.3, .7]) tb(x0 + (x1 - x0) * f - .4, y0 - .1, z0 - .15, x0 + (x1 - x0) * f + .4, y1 + .15, z1 + .15, HS);
        }
        for (const s of [-1, 1]) tb(-L / 2 - .6, 8.5, s * (hw - 3.5) - 1.6, -L / 2 + .2, 10.5, s * (hw - 3.5) + 1.6, '#d8402e');
        cap = { x: -L / 2 + 16, l: 16, y: 28 }; top = 27;
        G.art = { cab: G, tr: { paint: P.build(), trim: Tr.build(), ol: O.build(), h: top, tint: '#b83a2a', cap } };
      }
      G.art.cab = { paint: G.paint, trim: G.trim, ol: G.ol, h: G.h, roofY: G.roofY, lift: G.lift || 0, cap: G.cap, mA: d.mA };
    } else { G.art.cab.roofY = G.roofY; G.art.cab.lift = 0; G.art.tr.tint = ''; }   // the semi (carGeoX split it): the trailer wears your paint
    A.cd.mA = G.art.cab.mA; A.td.mA = G.art.tr.mA || null;
    return G;
  }

  // the trailer's own group (made with the car's, in carVis): it is not a child of the cab's (that leans as you drive)
  function artVis(c, v, G0) {
    const A = c.d.art, Gt = G0.art.tr, g = new THREE.Group(); g.rotation.order = 'YXZ';
    const paint = Gt.tint ? toon(col(Gt.tint === 'tcol' ? c.tcol : Gt.tint)) : v.paint;
    g.add(new THREE.Mesh(Gt.paint, paint), new THREE.Mesh(Gt.trim, X.vtoon));
    const om = new THREE.Mesh(Gt.ol || Gt.paint, CV.ol); om.scale.set(1 + 2.2 / A.tl, 1 + 2.2 / Math.max(24, Gt.h), 1 + 2.2 / A.tw); om.position.y = -.6; g.add(om);
    // your semi's trailer: the spoiler goes on its back (the cab's back is under the trailer) and the design down its sides
    if (c.type === 'semi' && ((c.mods && c.mods.includes('spoiler')) || c.design)) { const Tm = new GB(); if (c.mods && c.mods.includes('spoiler')) carMod(Tm, A.td, 'spoiler', 0, 0); if (c.design && A.td.mA) seaDesign(Tm, A.td, c.design, 0, 'semi'); if (Tm.p.length) { const mm = new THREE.Mesh(Tm.build(), X.vtoon); g.add(mm); g.userData.modGeo = mm.geometry; } }
    v.tg = g; v.tpaint = paint === v.paint ? null : paint; X.scene.add(g);
  }
  function artPlace(c, v) {
    const A = c.d.art, P = trailerAt(c);
    v.tg.visible = true; v.tg.position.set(P.x, 0, P.y); v.tg.rotation.y = -P.a;
    if (v.tpaint && c.dead && !v.tdead) { v.tdead = 1; v.tpaint.color.copy(col('#2b2724')); }
    shadow(P.x, P.y, A.tl + 14, A.tw + 12, P.a);
    if (c.mods && c.mods.includes('glow') && !c.dead) { mA.makeRotationY(-P.a); mA.scale(vB.set(A.tl + 34, 1, A.tw + 30)); mA.setPosition(P.x, .9, P.y); put(I.glow, mA, col(c.glow || '#4dfcff')); }
  }
  function artDrop(v) { if (!v.tg) return; X.scene.remove(v.tg); if (v.tpaint) v.tpaint.dispose(); if (v.tg.userData.modGeo) v.tg.userData.modGeo.dispose(); }
  // snow on a rig nobody has moved: the cab's hood and roof, and the trailer's top
  function artSnow(c, G0, pool) {
    const A = c.d.art, Gc = G0.art.cab, Gt = G0.art.tr, ca = Math.cos(c.a), sa = Math.sin(c.a);
    const q = Gc.cap; if (q) { mA.makeRotationY(-c.a); mA.scale(vB.set(q.l, 2.6, c.d.wid * .82)); mA.setPosition(c.x + ca * q.x, q.y, c.y + sa * q.x); put(pool, mA); }
    const hd = c.d.mA && c.d.mA.hood; if (hd) { mA.makeRotationY(-c.a); mA.scale(vB.set(Math.min(14, c.d.len * .26), 2, c.d.wid * .8)); mA.setPosition(c.x + ca * hd[0], hd[1] + 1, c.y + sa * hd[0]); put(pool, mA); }
    const t = Gt.cap; if (t) { const P = trailerAt(c), tc = Math.cos(P.a), ts = Math.sin(P.a); mA.makeRotationY(-P.a); mA.scale(vB.set(t.l, 2.6, A.tw * .82)); mA.setPosition(P.x + tc * t.x, t.y, P.y + ts * t.x); put(pool, mA); }
  }
  // test hooks (Playwright): the trailer's pose and angle
  GAME.artTest = { ART, trailerAt: c => Object.assign({}, trailerAt(c)), circles: c => carCircles(c), inCar: (c, x, y) => inCar(c, x, y), open: (x, y, r) => !collideCircle({ x, y }, r), collisions: () => carCollisions(), bucket: () => bucketPeople(), snow: c => { const P = { n: 0, max: 9, m: { setMatrixAt() {} } }; artSnow(c, CV.geo[c.type], P); return P.n; } };
