  /* ---------- 79 kit effects, fourth part: holding a site (48) ----------
     SENTRY: the arc it guards lies faint on the floor for everyone (blue sweeping, amber locking on, red firing; 79-kitfx
     colours its eye the same). TRIPWIRE: an emitter on each wall of the doorway and a hot wire across at shin height; rivals see it within 10 m. SLOW FIELD
     canister: a squat can with a blinking light (rivals see it within 12 m; its own side also sees the ring it watches).
     RAMPART: it shows its own damage: cracks, then dead panels, then holes, on both faces. WARD BEACON: a tall amber light anyone can see, and its reach on the floor for
     its own side. SNARE, sprung: the leash from the trap to whoever it holds.
     Everything is pooled and made once (buildKitFx4, from buildKitFx3) so nothing compiles mid-round; nothing is made in a
     frame. */
  function buildKitFx4() {
    const K = X.kf2, add = o => { X.scene.add(o); o.visible = false; return o; };
    const basic = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }, o || {}));
    const lit = c => new THREE.MeshLambertMaterial({ color: LC(c) }), flat = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; return m; };
    const sprite = (c, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.glowT, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); sp.scale.setScalar(s); return sp; };
    const ax = OPS.axiom.col, bs = OPS.bastion.col, devM = lit('#2a2e36'), midM = lit('#4c5664'), plateM = lit('#8a95a6'), stripe = basic(ax, { opacity: .9 });
    const K4 = X.kf4 = { up: new THREE.Vector3(0, 1, 0), v: new THREE.Vector3(), c: { idle: new THREE.Color(ax), lock: new THREE.Color('#ffb347'), fire: new THREE.Color('#ff5a4d'), bar: new THREE.Color(bs), mended: new THREE.Color('#fff0c8'), low: new THREE.Color('#ff7a4a') } };
    // the Sentry's arc: a faint fan with a brighter rim, 3.5 m out (it guards 22 m; this only shows which way)
    K4.arcs = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(), th0 = Math.PI / 2 - SENTRY.arc, th = SENTRY.arc * 2, fan = flat(new THREE.CircleGeometry(3.5, 20, th0, th), basic(ax, { opacity: .1 })), rim = flat(new THREE.RingGeometry(3.36, 3.5, 20, 1, th0, th), basic(ax, { opacity: .45 }));
      fan.position.y = .03; rim.position.y = .035; g.add(fan, rim); g.userData = { fan, rim }; K4.arcs.push(add(g)); }
    // the Tripwire: a group whose +x runs from one anchor to the other
    K4.wires = []; for (let i = 0; i < 3; i++) { const g = new THREE.Group(), wire = new THREE.Mesh(new THREE.BoxGeometry(1, .022, .022), basic('#ff5a2a', { opacity: .9, blending: THREE.NormalBlending })); wire.geometry.translate(.5, 0, 0); wire.position.y = WIRE.h;   // (normal blending: it stays red on a pale floor)
      const anc = [0, 1].map(j => { const a = new THREE.Group(), h = WIRE.h, lamp = sprite('#ff7a4a', .2);   // an emitter fixed flat to the doorway's wall (the anchor sits 6 cm off it): a bolted wall plate, an armoured housing with Axiom's blue, its nozzle facing across the gap
        a.add(kbx(.02, .2, .14, midM, -.05, h, 0), kbx(.07, .1, .09, devM, -.005, h, 0), kbx(.072, .012, .092, stripe, -.005, h + .035, 0));
        for (const [by, bz] of [[.085, .055], [.085, -.055], [-.085, .055], [-.085, -.055]]) { const bt = kcyl(.011, .011, .012, 6, plateM, -.036, h + by, bz); bt.rotation.z = Math.PI / 2; a.add(bt); }
        for (const sy of [-1, 1]) a.add(kbx(.05, .012, .07, midM, -.01, h + sy * .056, 0)); const nz = kcyl(.022, .03, .045, 8, plateM, .05, h, 0); nz.rotation.z = Math.PI / 2; a.add(nz);
        lamp.position.set(.078, h, 0); a.add(lamp); bakeKit(a, [lamp]); if (j) a.rotation.y = Math.PI; g.add(a); a.userData = { lamp }; return a; });
      g.add(wire); g.userData = { wire, anc }; K4.wires.push(add(g)); }
    // the Slow Field canister
    K4.cans = []; for (let i = 0; i < 3; i++) {   // a squat canister: foot ring, a glowing core showing between armour ribs, a capped top with a valve and its lamp
      const g = new THREE.Group(), lamp = sprite(ax, .36), ring = flat(new THREE.RingGeometry(.95, 1, 40), basic(ax, { opacity: .35 }));
      g.add(kcyl(.13, .145, .04, 10, devM, 0, .02, 0), kcyl(.1, .11, .07, 10, midM, 0, .075, 0), kcyl(.072, .072, .13, 12, basic(ax, { opacity: .85 }), 0, .175, 0), kcyl(.105, .1, .05, 10, midM, 0, .265, 0), kcyl(.06, .085, .04, 10, devM, 0, .31, 0), kcyl(.022, .022, .05, 6, plateM, 0, .35, 0));
      for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4, r = kbx(.03, .16, .028, devM, Math.cos(a) * .082, .175, Math.sin(a) * .082); r.rotation.y = -a; g.add(r); }
      const vl = kcyl(.016, .016, .06, 6, plateM, .115, .085, 0); vl.rotation.z = Math.PI / 2; g.add(vl, kbx(.03, .03, .03, devM, .15, .085, 0));
      lamp.position.y = .38; ring.position.y = .03; ring.scale.setScalar(CAN.trip); g.add(lamp, ring); bakeKit(g, [ring]); g.userData = { lamp, ring }; K4.cans.push(add(g)); }
    // the Ward Beacon
    const bronze = lit('#3c3428'), brass = lit('#9a8058');
    K4.beacons = []; for (let i = 0; i < 3; i++) {   // a lantern on a pylon: a clawed hex base, a stem, a caged amber core under a cap and spire, and its beam above
      const g = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(.075, 12, 10), basic('#ffe2b0', { blending: THREE.NormalBlending, transparent: false })),
        beam = new THREE.Mesh(new THREE.CylinderGeometry(.05, .12, 2.6, 10, 1, true), basic(bs, { opacity: .45 })), halo = sprite(bs, .9), reach = flat(new THREE.RingGeometry(.97, 1, 48), basic(bs, { opacity: .3 }));
      g.add(kcyl(.2, .24, .07, 6, bronze, 0, .035, 0), kcyl(.15, .19, .05, 6, brass, 0, .095, 0), kcyl(.055, .075, .16, 6, bronze, 0, .2, 0), kcyl(.12, .1, .04, 6, brass, 0, .3, 0), kcyl(.05, .125, .06, 6, brass, 0, .55, 0), kcyl(0, .04, .09, 6, bronze, 0, .625, 0));
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.add(kbx(.016, .2, .016, bronze, Math.cos(a) * .1, .42, Math.sin(a) * .1)); }
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + .5; g.add(kstrut([Math.cos(a) * .15, .1, Math.sin(a) * .15], [Math.cos(a) * .27, .01, Math.sin(a) * .27], .022, bronze)); }
      const shell = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 8), basic(bs, { opacity: .35 })); shell.position.y = .42; g.add(shell);
      core.position.y = .42; beam.position.y = 1.95; halo.position.y = .42; reach.position.y = .03; reach.scale.setScalar(BEACON.r); g.add(core, beam, halo, reach); bakeKit(g, [core, beam, reach]); g.userData = { beam, halo, reach, core }; K4.beacons.push(add(g)); }
    // a Rampart's damage, drawn on the wall itself (both faces): six stages of cracks, dead panels and holes, made once
    { let sd = 7; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      const crack = (g, x, y, len, a, wd, depth) => { g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < len; k++) { a += (rr() - .5) * .9; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); if (depth > 0 && rr() < .12) { g.stroke(); crack(g, x, y, len * .5 | 0, a + (rr() < .5 ? 1 : -1) * (.6 + rr() * .6), wd * .6, depth - 1); g.beginPath(); g.moveTo(x, y); } } g.stroke(); };
      const stage = n => canvasTex(512, 256, (g, w, h) => { g.clearRect(0, 0, w, h); sd = 7;   // (the same cracks every stage, each adding to the last)
        for (let st = 1; st <= n; st++) {
          // panels gone dark (stage 2), then knocked clean out (stage 3): a black hole with a jagged, hot rim
          if (st >= 3 && st !== 4) for (let k = 0; k < (st === 3 ? 8 : st === 5 ? 7 : 9); k++) { const cx = rr() * w, cy = rr() * h, hole = st >= 5, r = hole ? 18 + rr() * (st === 6 ? 36 : 24) : 16 + rr() * 22;
            g.beginPath(); for (let a = 0; a < (hole ? 11 : 6); a++) { const t = a * TAU / (hole ? 11 : 6) + Math.PI / 6, rj = hole ? r * (.6 + rr() * .55) : r; g.lineTo(cx + Math.cos(t) * rj, cy + Math.sin(t) * rj); } g.closePath();
            g.fillStyle = hole ? 'rgba(2,2,2,.98)' : 'rgba(14,8,2,.82)'; g.fill(); if (hole) { g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,170,60,.9)'; g.stroke(); } }
          g.strokeStyle = 'rgba(6,4,2,.95)'; for (let k = 0; k < 2 + st * 3; k++) crack(g, rr() * w, rr() * h, 5 + st * 3, rr() * Math.PI * 2, 2.5 + st * 1.1, 2);
          g.strokeStyle = 'rgba(255,200,110,.75)'; for (let k = 0; k < 1 + st * 2; k++) crack(g, rr() * w, rr() * h, 4 + st * 2, rr() * Math.PI * 2, 1.8, 1);   // hot edges glowing in the cracks
        } });
      K4.cracks = [null, stage(1), stage(2), stage(3), stage(4), stage(5), stage(6)];   // (six steps: it looks worse every 15% it loses)
      K4.dmg = []; for (let i = 0; i < 10; i++) { const g = new THREE.Group(), mk = () => new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: K4.cracks[3], transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
        const a = mk(), b = mk(); b.rotation.y = Math.PI; g.add(a, b); g.userData = { a, b }; K4.dmg.push(add(g)); } }
    // a sprung Snare's leash
    K4.leashes = []; for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1, 6, 1, true), basic(OPS.talon.col, { opacity: .85 })); m.geometry.translate(0, .5, 0); K4.leashes.push(add(m)); }
  }
  // a rival sees one of these only from near enough; its own side always
  const seen4 = (o, P, x, z, r) => o.by.team === P.team || Math.hypot(x - P.x, z - P.z) < r;
  function kitFx4(dt) {
    const K4 = X.kf4, K2 = M.kit, P = me(); if (!K4 || !K2 || !P) return; const C = K4.c; let n = 0;
    for (const s of K2.sentries) { if (n >= K4.arcs.length) break; const g = K4.arcs[n++], u = g.userData, c = s.target ? (s.lockT > 0 ? C.lock : C.fire) : C.idle, hot = s.target ? 1 : .4;
      g.visible = true; g.position.set(s.x, s.y, s.z); g.rotation.y = s.yaw; u.fan.material.color.copy(c); u.rim.material.color.copy(c); u.fan.material.opacity = .05 + .06 * hot; u.rim.material.opacity = .2 + .35 * hot * (s.target && s.lockT > 0 ? .6 + .4 * Math.sin(X.t * 30) : 1); }
    for (; n < K4.arcs.length; n++) K4.arcs[n].visible = false;
    n = 0; for (const W of K2.wires) { if (n >= K4.wires.length) break; const mine = W.by.team === P.team;
      if (!mine && !(Math.hypot(W.ax - P.x, W.az - P.z) < WIRE.see || Math.hypot(W.bx - P.x, W.bz - P.z) < WIRE.see || Math.hypot(W.x - P.x, W.z - P.z) < WIRE.see)) continue;
      const g = K4.wires[n++], u = g.userData, len = Math.hypot(W.bx - W.ax, W.bz - W.az), hot = W.fuse >= 0, arming = W.arm > 0;
      g.visible = true; g.position.set(W.ax, W.y, W.az); g.rotation.y = Math.atan2(-(W.bz - W.az), W.bx - W.ax); u.wire.scale.x = len; u.anc[1].position.x = len;
      u.wire.material.opacity = hot ? .6 + .4 * Math.sin(X.t * 40) : arming ? .15 + .15 * Math.sin(X.t * 8) : mine ? .75 : .3 + .2 * Math.sin(X.t * 5 + W.x);
      for (const a of u.anc) a.userData.lamp.material.opacity = hot || Math.sin(X.t * (arming ? 10 : 3)) > 0 ? .9 : .3; }
    for (; n < K4.wires.length; n++) K4.wires[n].visible = false;
    n = 0; for (const Cn of K2.cans) { if (n >= K4.cans.length) break; if (!seen4(Cn, P, Cn.x, Cn.z, CAN.see)) continue; const g = K4.cans[n++], u = g.userData;
      g.visible = true; g.position.set(Cn.x, Cn.y, Cn.z); u.lamp.material.opacity = Math.sin(X.t * (Cn.arm > 0 ? 14 : 4)) > 0 ? .95 : .2; u.ring.visible = Cn.by.team === P.team; u.ring.material.opacity = .2 + .15 * Math.sin(X.t * 3); }
    for (; n < K4.cans.length; n++) K4.cans[n].visible = false;
    n = 0; for (const B of K2.beacons) { if (n >= K4.beacons.length) break; const g = K4.beacons[n++], u = g.userData, live = M.phase === 'live', k = live ? Math.min(1, B.t / 1) : .6;
      g.visible = true; g.position.set(B.x, B.y, B.z); u.beam.material.opacity = (.3 + .15 * Math.sin(X.t * 3)) * k + (B.flash > 0 ? .4 : 0); u.halo.material.opacity = (.6 + .3 * Math.sin(X.t * 5)) * k; u.reach.visible = B.by.team === P.team; u.reach.material.opacity = .15 + .2 * Math.max(0, 1 - (B.tick || 0) / BEACON.every * 4); }
    for (; n < K4.beacons.length; n++) K4.beacons[n].visible = false;
    // a Rampart's damage on its faces: none, cracked (75%), dead panels (50%), holed (25%); a hit makes it flicker
    n = 0; for (const w of M.walls) { if (w.hp == null || n >= K4.dmg.length) continue; const q = Math.max(0, w.hp / w.max), st = q > .9 ? 0 : Math.min(6, Math.ceil((.9 - q) / .15)); if (!st || w.grow < .2) continue;
      const g = K4.dmg[n++], u = g.userData, along = w.x1 - w.x0 < w.z1 - w.z0, L = along ? w.z1 - w.z0 : w.x1 - w.x0, T = along ? w.x1 - w.x0 : w.z1 - w.z0, H = (w.h || 3) * w.grow, op = w.hitT > 0 ? 1 : .9;
      g.visible = true; g.position.set((w.x0 + w.x1) / 2, (w.y || 0) + H / 2, (w.z0 + w.z1) / 2); g.rotation.y = along ? Math.PI / 2 : 0;
      for (const m of [u.a, u.b]) { if (m.material.map !== K4.cracks[st]) { m.material.map = K4.cracks[st]; } m.scale.set(L, H, 1); m.position.z = (m === u.a ? 1 : -1) * (T / 2 + .006); m.material.opacity = op; } }
    for (; n < K4.dmg.length; n++) K4.dmg[n].visible = false;
    n = 0; for (const s of K2.snares) { if (!s.sprung || n >= K4.leashes.length) continue; const v = M.byKey[s.sprung]; if (!v || !v.alive) continue; const m = K4.leashes[n++], vx = ipos(v, 'x') - s.x, vy = ipos(v, 'y') + .9 - s.y - .12, vz = ipos(v, 'z') - s.z, L = Math.hypot(vx, vy, vz) || 1;
      m.visible = true; m.position.set(s.x, s.y + .12, s.z); K4.v.set(vx / L, vy / L, vz / L); m.quaternion.setFromUnitVectors(K4.up, K4.v); m.scale.set(1, L, 1); m.material.opacity = .6 + .3 * Math.sin(X.t * 12); }
    for (; n < K4.leashes.length; n++) K4.leashes[n].visible = false;
  }
  function hideKitFx4() { const K4 = X && X.kf4; if (!K4) return; for (const k of ['arcs', 'wires', 'cans', 'beacons', 'dmg', 'leashes']) for (const m of K4[k]) m.visible = false; }
  // the moments
  const fx4 = () => X && ready && X.kf4 && M;
  on('beaconPulse', B => { if (fx4()) { burst('ring', B.x, B.y, B.z, OPS.bastion.col, BEACON.r, .6); B.flash = .3; } });
  on('beaconPop', B => { if (fx4()) { burst('ring', B.x, B.y, B.z, '#ffffff', BEACON.r, .7); burst('pillar', B.x, B.y, B.z, OPS.bastion.col, .6, .6, 3); B.flash = .5; } });
  on('beaconHit', B => { if (fx4()) for (let i = 0; i < 5; i++) spark([B.x, B.y + .4, B.z], [rnd(-2, 2), rnd(0, 3), rnd(-2, 2)], OPS.bastion.col, .3); });
  on('beaconDown', B => { if (fx4()) for (let i = 0; i < 16; i++) spark([B.x, B.y + .5, B.z], [rnd(-3, 3), rnd(0, 4), rnd(-3, 3)], OPS.bastion.col, .5); });
  on('sentryLock', s => { if (fx4()) burst('ring', s.x, s.y + .02, s.z, '#ffb347', 1.2, .35); });
  on('kitWallHit', w => { if (!fx4()) return; const cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2; spark([cx + rnd(-1, 1) * (w.x1 - w.x0) / 2, rnd(.5, 2.5), cz + rnd(-1, 1) * (w.z1 - w.z0) / 2], [rnd(-2, 2), rnd(0, 2), rnd(-2, 2)], OPS.bastion.col, .3); });
  on('wallBreak', w => { if (!fx4()) return; const cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2; for (let i = 0; i < 26; i++) spark([cx + rnd(-1, 1) * (w.x1 - w.x0) / 2, rnd(.2, 2.8), cz + rnd(-1, 1) * (w.z1 - w.z0) / 2], [rnd(-3, 3), rnd(0, 4), rnd(-3, 3)], i % 2 ? OPS.bastion.col : '#c8b8a0', .6); X.shake = Math.max(X.shake || 0, .15); });
  on('kitBreak', (o, kind) => { if (!fx4()) return; const x = kind === 'wire' ? o.ax : o.x, z = kind === 'wire' ? o.az : o.z, y = (o.y || 0) + (kind === 'wire' ? WIRE.h : .3), c = kind === 'dev' ? OPS.tessel.col : kind === 'snare' ? OPS.talon.col : OPS.axiom.col;
    for (let i = 0; i < 14; i++) spark([x, y, z], [rnd(-3, 3), rnd(.5, 4), rnd(-3, 3)], i % 2 ? '#ffffff' : c, .45); });
  on('kitPick', (f, D) => { if (fx4()) burst('ring', D.x != null ? D.x : D.ax, (D.y || 0) + .02, D.z != null ? D.z : D.az, (OPS[f.op] || OPS.vex).col, 1, .4); });
  on('canSet', Cn => { if (fx4()) burst('ring', Cn.x, Cn.y + .02, Cn.z, OPS.axiom.col, .8, .4); });
