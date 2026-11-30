  /* ---------- 79 finish: the round's last kill, played big ----------
     The kill that ends a round plays the killer's skin line's finisher, where the other side fell, if the line has one
     (the Mythic and Paragon lines built to tools/duelpoint-skin-process.md). About a second and a half, everyone sees it,
     it never covers the screen. Every other kill plays the line's normal kill effect (77-skins killFx).
     FINALE[line] = { dur, start(P, c, s), step(P, t, c, s, dt) }: c is where it plays (the middle of the fallen body), s the
     run's own state, P a set of pooled pieces made once and shared by every line, all hidden between finishers:
       core   a glowing ball            dark   a black ball           halo   a glow that always faces you
       ring   a flat ring, ring2 a thinner one                         floor  three discs laid on the floor
       shards up to 48 crystals (one draw)                              motes  up to 96 sparks (one draw)
       beam   a pillar of light         and X.flashL, the scene's flash
     On the fast look (cheap laptops, phones) half the shards and sparks are used. */
  const FINALE = {}, FIN = { on: null, P: null, hold: null };
  // the kill ends the round: nobody left on the fallen side (unless they were attacking with the device already planted:
  // then the defenders still have to defuse it)
  const isFinalKill = v => !!(M && v && M.mode !== 'range' && M.phase === 'live' && !teamUp(v.team) && !(M.planted && v.team === attIdx()));
  function finPool() {
    if (FIN.P) return FIN.P;
    const S = sfx(), add = () => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const mk = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.visible = false; m.frustumCulled = false; X.scene.add(m); return m; };
    const P = {};
    P.core = mk(S.sph, new THREE.MeshBasicMaterial(add()));
    P.halo = mk(S.plane, new THREE.MeshBasicMaterial(Object.assign(add(), { map: S.glow })));
    P.dark = mk(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true }));   // (drawn after the glows, so it stays black in the middle of them)
    P.halo.renderOrder = 1; P.core.renderOrder = 2; P.dark.renderOrder = 3;
    P.ring = mk(new THREE.TorusGeometry(1, .035, 6, 64), new THREE.MeshBasicMaterial(add()));
    P.ring2 = mk(new THREE.TorusGeometry(1, .015, 4, 64), new THREE.MeshBasicMaterial(add()));
    P.floor = [S.portal, S.ring, S.ring].map(t => mk(S.plane, new THREE.MeshBasicMaterial(Object.assign(add(), { map: t }))));
    P.beam = mk(new THREE.CylinderGeometry(1, 1, 1, 18, 1, true), new THREE.MeshBasicMaterial(Object.assign(add(), { side: THREE.DoubleSide, map: canvasTex(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.25, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,.25)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })));
    P.n = { shards: X.low ? 24 : 48, motes: X.low ? 48 : 96 };
    P.shards = new THREE.InstancedMesh(S.oct, new THREE.MeshBasicMaterial(add()), 48); P.shards.visible = false; P.shards.frustumCulled = false; P.shards.count = P.n.shards; X.scene.add(P.shards);
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(96 * 3), 3)); g.setDrawRange(0, P.n.motes);
      P.motes = new THREE.Points(g, new THREE.PointsMaterial(Object.assign(add(), { map: S.dot, size: .14, sizeAttenuation: true }))); P.motes.visible = false; P.motes.frustumCulled = false; X.scene.add(P.motes); }
    P.S = S; P.right = new THREE.Vector3(); P.up = new THREE.Vector3();
    P.all = [P.core, P.dark, P.halo, P.ring, P.ring2, ...P.floor, P.beam, P.shards, P.motes];
    // helpers for a line's steps: show a piece in a colour and opacity, a shard's place, size and turn
    const FC = {}; P.col = c => FC[c] || (FC[c] = flc(c));   // (colours as the rest of the effects take them)
    P.show = (m, col, op = 1) => { m.visible = op > .003; if (col) m.material.color.copy(P.col(col)); m.material.opacity = op; return m; };
    // the scene's flash, in a colour (put back to white when the finisher ends)
    P.flash = (c, col, n) => { if (X.flashL.intensity < n * .66) { X.flashL.position.set(c[0], c[1], c[2]); X.flashL.color.copy(P.col(col)); X.flashL.intensity = n; } };
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sv = new THREE.Vector3();
    P.shard = (i, x, y, z, s, rx, ry, len = 2.6) => { Q.setFromEuler(E.set(rx, ry, 0)); M4.compose(V.set(x, y, z), Q, Sv.set(s, s * len, s)); P.shards.setMatrixAt(i, M4); };
    P.mote = (i, x, y, z) => { const a = P.motes.geometry.attributes.position.array; a[i * 3] = x; a[i * 3 + 1] = y; a[i * 3 + 2] = z; };
    return FIN.P = P;
  }
  function finisher(v, line) {
    const F = FINALE[line]; if (!F || !X) return false; const P = finPool();
    for (const m of P.all) m.visible = false;
    const c = [v.x, (v.y || 0) + .95, v.z], s = { R: k => MR() * k, floorY: v.y || 0 };
    FIN.on = { line, t: 0, c, s, F }; F.start(P, c, s); return true;
  }
  function stepFinisher(dt) {
    const o = FIN.on; if (!o) return; const P = FIN.P;
    if (FIN.hold != null) { o.t = FIN.hold; dt = 0; } else o.t += dt;
    if (o.t >= o.F.dur) { for (const m of P.all) m.visible = false; FIN.on = null; X.flashL.color.set('#ffffff'); return; }
    P.halo.quaternion.copy(X.camera.quaternion); { const e = X.camera.matrixWorld.elements; P.right.set(e[0], e[1], e[2]); P.up.set(e[4], e[5], e[6]); }   // (for pieces laid out facing you)
    o.F.step(P, o.t, o.c, o.s, dt);
    P.shards.instanceMatrix.needsUpdate = true; P.motes.geometry.attributes.position.needsUpdate = true;
  }
  // for the pictures (tools/duelpoint-skin-qa.mjs): play a line's finisher at a spot and hold it at a moment
  window.DPFIN = { play: (line, x, y, z) => finisher({ x, y, z }, line), hold: t => { FIN.hold = t; }, get on() { return FIN.on; } };

  /* ---- Voidline: Event Horizon ----
     The dark swallows them. A violet core opens where they fell, a black ball at its heart; an accretion ring spins up
     round it, tilted, and the shards and sparks of the night spiral in. It holds, spinning faster, drinking them in, then
     collapses to a point, a violet flash, and lets go: a ring of light across the floor, a thin pillar, sparks flung out. */
  FINALE.voidline = { dur: 1.6,
    start(P, c, s) {
      P.floor[0].material.map = P.S.portal;
      s.sh = []; for (let i = 0; i < P.n.shards; i++) s.sh.push({ a: s.R(TAU), r: 1.1 + s.R(1.6), y: -.9 + s.R(1.9), w: 2.2 + s.R(2.4), sz: .025 + s.R(.04), rx: s.R(TAU), ry: s.R(TAU) });
      s.mo = []; for (let i = 0; i < P.n.motes; i++) s.mo.push({ a: s.R(TAU), r: .5 + s.R(2.4), y: -.7 + s.R(1.6), w: 3 + s.R(3), out: 3.5 + s.R(4), e: -.3 + s.R(1) });
    },
    step(P, t, c, s) {
      const VI = '#b46bff', HOT = '#e9d6ff', ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q);
      const gather = ease(t / .4), hold = ease((t - .4) / .55), fall = ease((t - .95) / .12), out = ease((t - 1.02) / .55), alive = 1 - fall;
      // the horizon: a black ball in a violet core, the glow round it
      const rc = (.34 * gather + .06 * hold + .05 * Math.sin(t * 22) * hold) * alive;
      P.show(P.core, VI, .9 * alive).scale.setScalar(Math.max(.001, rc)); P.core.position.set(c[0], c[1], c[2]);
      P.show(P.dark).scale.setScalar(Math.max(.001, rc * .78)); P.dark.visible = rc > .01; P.dark.position.set(c[0], c[1], c[2]);
      const fl = t > .97 && t < 1.25 ? 1 - (t - .97) / .28 : 0;
      P.show(P.halo, VI, .85 * gather * alive + .6 * fl).scale.setScalar(.2 + 2.2 * gather * alive + 1.6 * fl);
      P.halo.position.set(c[0], c[1], c[2]);
      // the accretion rings: tilted, spinning up, closing in
      const rr = (lp(1.7, .8, gather) - .25 * hold) * alive, spin = t * (3 + 9 * hold);
      P.show(P.ring, VI, gather * alive).scale.setScalar(Math.max(.001, rr)); P.ring.position.set(c[0], c[1], c[2]); P.ring.rotation.set(Math.PI / 2 - .38, .2, spin);
      P.show(P.ring2, HOT, .8 * gather * alive).scale.setScalar(Math.max(.001, rr * 1.32)); P.ring2.position.set(c[0], c[1], c[2]); P.ring2.rotation.set(Math.PI / 2 - .3, -.15, -spin * .7);
      // under it, the floor turns into a whirl; when it lets go, two rings of light run out across the floor
      const fy = s.floorY + .04;
      P.show(P.floor[0], VI, .55 * gather * alive).scale.setScalar(.2 + 3.2 * gather * alive); P.floor[0].position.set(c[0], fy, c[2]); P.floor[0].rotation.set(-Math.PI / 2, 0, -t * 4);
      P.show(P.floor[1], VI, out > 0 && out < 1 ? (1 - out) : 0).scale.setScalar(.6 + 11 * out); P.floor[1].position.set(c[0], fy + .01, c[2]); P.floor[1].rotation.set(-Math.PI / 2, 0, 0);
      const o2 = ease((t - 1.1) / .45); P.show(P.floor[2], HOT, o2 > 0 && o2 < 1 ? .8 * (1 - o2) : 0).scale.setScalar(.4 + 6 * o2); P.floor[2].position.set(c[0], fy + .02, c[2]); P.floor[2].rotation.set(-Math.PI / 2, 0, 0);
      // the pillar
      const bk = ease((t - 1.0) / .12), bf = 1 - ease((t - 1.12) / .4); P.show(P.beam, HOT, t > 1 ? .8 * bf : 0); P.beam.scale.set(.09 + .1 * bf, Math.max(.001, 9 * bk), .09 + .1 * bf); P.beam.position.set(c[0], s.floorY + 4.5 * bk, c[2]);
      // the shards: spiral in, orbit, fall into the point, then flung out a little and gone
      P.show(P.shards, VI, t < 1.02 ? 1 : 1 - out);
      s.sh.forEach((q, i) => { const pull = .55 * gather + .35 * hold + .1 * fall, r = q.r * (1 - pull) * alive + (t > 1.02 ? q.r * .9 * out : 0), a = q.a + t * q.w * (1 + 2 * hold), y = q.y * (1 - pull) * alive + (t > 1.02 ? q.y * .5 * out : 0);
        P.shard(i, c[0] + Math.cos(a) * r, c[1] + y, c[2] + Math.sin(a) * r, q.sz * (t < 1.02 ? Math.max(.15, 1 - hold * .5) : 1 - out), q.rx + t * 3, a); });
      // the sparks: streaming in on a spiral, then thrown out
      P.show(P.motes, HOT, t < 1.02 ? Math.min(1, t * 5) : 1 - out);
      s.mo.forEach((q, i) => { if (t < 1.02) { const f = ((t * .9 + q.r * .3) % 1), r = q.r * (1 - f) * alive, a = q.a + t * q.w + f * 4; P.mote(i, c[0] + Math.cos(a) * r, c[1] + q.y * (1 - f), c[2] + Math.sin(a) * r); }
        else { const d = q.out * (t - 1.02); P.mote(i, c[0] + Math.cos(q.a) * d, c[1] + q.e * d, c[2] + Math.sin(q.a) * d); } });
      // the flash when it collapses
      if (t > .97 && t < 1.04) P.flash(c, VI, 12);
    } };

  /* ---- Solaris: Zenith ----
     Noon falls on them. A column of sunlight drops out of the sky onto where they stood and strikes the floor; a sun
     blooms at their heart, its rays turning to face you, gold dust rising up the light; then the column narrows to a
     thread, the sun closes to a star and winks out. */
  FINALE.solaris = { dur: 1.45,
    start(P, c, s) {
      P.floor[0].material.map = P.S.ring;
      s.sh = []; for (let i = 0; i < P.n.shards; i++) s.sh.push({ a: i / P.n.shards * TAU, long: i % 2 ? .62 : 1, sz: .028 + (i % 2 ? 0 : .012) });
      s.mo = []; for (let i = 0; i < P.n.motes; i++) s.mo.push({ a: s.R(TAU), r: s.R(.55), y: s.R(2.6), v: .6 + s.R(1.4) });
    },
    step(P, t, c, s) {
      const GOLD = '#ffbf3a', HOT = '#fff1c4', ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q);
      const fallK = ease(t / .22), hit = t > .22, bloom = ease((t - .22) / .3), close = ease((t - 1.0) / .4), fy = s.floorY;
      // the column: falls from 9 m to the floor, holds, then narrows to a thread and fades
      const H = 9 * fallK, br = (.28 + .14 * (hit ? Math.max(0, 1 - (t - .22) / .15) : 0)) * (1 - .85 * close);
      P.show(P.beam, HOT, .7 * (1 - close)).scale.set(br, Math.max(.001, H), br); P.beam.position.set(c[0], fy + 9 - H / 2, c[2]);
      // where it strikes: a ring of light runs out across the floor, a slow sun circle under them
      const r1 = ease((t - .22) / .5); P.show(P.floor[1], GOLD, hit && r1 < 1 ? 1 - r1 : 0).scale.setScalar(.6 + 9 * r1); P.floor[1].position.set(c[0], fy + .05, c[2]); P.floor[1].rotation.set(-Math.PI / 2, 0, 0);
      P.show(P.floor[0], GOLD, .7 * bloom * (1 - close)).scale.setScalar(.5 + 3.4 * bloom); P.floor[0].position.set(c[0], fy + .04, c[2]); P.floor[0].rotation.set(-Math.PI / 2, 0, t * .8);
      P.show(P.floor[2], HOT, 0);
      // the sun: a hot core, a halo, a gold ring, rays turning in the plane facing you
      const sr = .32 * bloom * (1 - close) + .05 * Math.sin(t * 18) * bloom * (1 - close);
      P.show(P.core, HOT, bloom * (1 - close)).scale.setScalar(Math.max(.001, sr)); P.core.position.set(c[0], c[1] + .15, c[2]);
      P.show(P.dark, null, 0);
      P.show(P.halo, GOLD, .9 * bloom * (1 - close) + .9 * (close > 0 && close < 1 ? Math.sin(close * Math.PI) : 0)).scale.setScalar(.3 + 2.6 * bloom * (1 - close) + .9 * Math.sin(close * Math.PI)); P.halo.position.set(c[0], c[1] + .15, c[2]);
      P.show(P.ring, GOLD, bloom * (1 - close)).scale.setScalar(Math.max(.001, .55 * bloom * (1 - close))); P.ring.position.set(c[0], c[1] + .15, c[2]); P.ring.quaternion.copy(P.halo.quaternion);
      P.show(P.ring2, HOT, .7 * bloom * (1 - close)).scale.setScalar(Math.max(.001, 1.15 * bloom * (1 - close))); P.ring2.position.set(c[0], c[1] + .15, c[2]); P.ring2.quaternion.copy(P.halo.quaternion);
      P.show(P.shards, GOLD, bloom * (1 - close));
      const spin = t * .9, R0 = .62 * bloom * (1 - close * .9), rl = 1.25 * bloom * (1 - close);
      s.sh.forEach((q, i) => { const a = q.a + spin, ca = Math.cos(a), sa = Math.sin(a), rr = R0 + rl * q.long * .5, x = (P.right.x * ca + P.up.x * sa) * rr, y = (P.right.y * ca + P.up.y * sa) * rr, z = (P.right.z * ca + P.up.z * sa) * rr;
        P.shard(i, c[0] + x, c[1] + .15 + y, c[2] + z, Math.max(.001, q.sz * bloom * (1 - close)), 0, 0, 2.6); });
      // the rays point outward: turn each shard so its long axis lies along its spoke
      { const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), D = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
        s.sh.forEach((q, i) => { P.shards.getMatrixAt(i, M4); M4.decompose(V, Q, Sc); const a = q.a + spin; D.copy(P.right).multiplyScalar(Math.cos(a)).addScaledVector(P.up, Math.sin(a)).normalize(); Q.setFromUnitVectors(Y, D); Sc.set(Sc.x, Sc.x * 2.6 * (1 + q.long * 2.2), Sc.x * .5); M4.compose(V, Q, Sc); P.shards.setMatrixAt(i, M4); }); }
      // gold dust rising up the column
      P.show(P.motes, HOT, hit ? .9 * (1 - close) : 0);
      s.mo.forEach((q, i) => { const y = (q.y + t * q.v) % 2.8; P.mote(i, c[0] + Math.cos(q.a + t) * q.r, fy + y, c[2] + Math.sin(q.a + t) * q.r); });
      if (t > .2 && t < .27) P.flash(c, GOLD, 10);
    } };

  /* ---- Abyss: Undertow ----
     The floor under them opens into a red whirl with a pit at its heart; a maw rises round them, teeth above and below,
     lips of red light, and holds open; then it snaps shut, a red flash, and sinks into the pit as it closes over. */
  FINALE.abyss = { dur: 1.5,
    start(P, c, s) { P.floor[0].material.map = P.S.portal; s.mo = []; for (let i = 0; i < P.n.motes; i++) s.mo.push({ a: s.R(TAU), r: .2 + s.R(1.4), y: s.R(2.2), v: .5 + s.R(1) }); },
    step(P, t, c, s) {
      const RED = '#ff1a3a', PALE = '#ffb0c0', ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q), fy = s.floorY;
      const open = ease(t / .35), snap = ease((t - .82) / .1), sink = ease((t - 1.0) / .45), live = 1 - sink;
      // the whirl and the pit
      P.show(P.floor[0], RED, .75 * open * live).scale.setScalar(.3 + 2.8 * open); P.floor[0].position.set(c[0], fy + .03, c[2]); P.floor[0].rotation.set(-Math.PI / 2, 0, -t * 5);
      P.show(P.dark).scale.set(Math.max(.001, 1.1 * open * (1 - sink * .9)), .004, Math.max(.001, 1.1 * open * (1 - sink * .9))); P.dark.position.set(c[0], fy + .045, c[2]);
      // the maw: lips of light (an oval facing you) and two rows of teeth that close on them, then sink
      const gap = lp(lp(2.1, 1.25, ease((t - .25) / .55)), .04, snap), mid = c[1] + .1 - 1.6 * sink, w = 1.05;
      P.show(P.ring, RED, open * live).position.set(c[0], mid, c[2]); P.ring.quaternion.copy(P.halo.quaternion); P.ring.scale.set(w, Math.max(.02, gap / 2), 1);
      P.show(P.ring2, PALE, .5 * open * live).position.set(c[0], mid, c[2]); P.ring2.quaternion.copy(P.halo.quaternion); P.ring2.scale.set(w * 1.12, Math.max(.03, gap / 2 + .08), 1);
      P.show(P.halo, RED, .45 * open * live + .35 * (t > .9 && t < 1.15 ? 1 - (t - .9) / .25 : 0)).scale.setScalar(1.2 + 1.4 * open); P.halo.position.set(c[0], mid, c[2]);
      P.show(P.core, null, 0); P.show(P.beam, null, 0);
      P.show(P.shards, PALE, open * live);
      const nT = Math.min(24, P.n.shards >> 1), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), D = new THREE.Vector3();
      for (let i = 0; i < P.n.shards; i++) {
        if (i < nT * 2) { const row = i < nT ? 1 : -1, j = i % nT, x = (j / (nT - 1) - .5) * 2 * w * .9, curve = (1 - x * x / (w * w)) * gap * .5 * .95, sz = .05 + .05 * (1 - Math.abs(x) / w);
          V.set(c[0], mid + row * curve, c[2]).addScaledVector(P.right, x); D.copy(P.up).multiplyScalar(-row); Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D); Sc.set(sz * .5 * open, sz * 2.2 * open + .001, sz * .3 * open); M4.compose(V, Q, Sc); }
        else { M4.makeScale(.0001, .0001, .0001); }
        P.shards.setMatrixAt(i, M4); }
      // embers drawn down into the pit
      P.show(P.motes, RED, .9 * open * live);
      s.mo.forEach((q, i) => { const k = (q.y - t * q.v * 1.6) % 2.2, y = k < 0 ? k + 2.2 : k, r = q.r * (y / 2.2) * (1 - sink); P.mote(i, c[0] + Math.cos(q.a + t * 2) * r, fy + y * (1 - sink), c[2] + Math.sin(q.a + t * 2) * r); });
      // the snap: a red flash, a ring of red running out over the floor
      const r1 = ease((t - .9) / .45); P.show(P.floor[1], RED, t > .9 && r1 < 1 ? 1 - r1 : 0).scale.setScalar(.5 + 7 * r1); P.floor[1].position.set(c[0], fy + .05, c[2]); P.floor[1].rotation.set(-Math.PI / 2, 0, 0);
      P.show(P.floor[2], null, 0);
      if (t > .88 && t < .95) P.flash(c, RED, 6);
    } };

  /* ---- Overclock: Thermal Runaway ----
     Scanned and pushed past the limit. Two rings of light sweep up and down them, a spiral of data climbs round them and
     the readout under their feet pulses faster; it all runs hot, white at the heart, until it overloads: a cyan flash,
     a ring across the floor, sparks thrown out and falling. */
  FINALE.overclock = { dur: 1.4,
    start(P, c, s) { P.floor[0].material.map = P.S.ring; s.sh = []; for (let i = 0; i < P.n.shards; i++) s.sh.push({ a: i / P.n.shards * TAU * 3, y: i / P.n.shards * 2, sz: .03 + s.R(.025), out: 2 + s.R(4), e: s.R(1) });
      s.mo = []; for (let i = 0; i < P.n.motes; i++) s.mo.push({ a: s.R(TAU), v: 2 + s.R(4), up: 1 + s.R(3) }); },
    step(P, t, c, s) {
      const CY = '#3affea', MG = '#ff3ad0', HOT = '#fff0ff', ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q), fy = s.floorY;
      const on = ease(t / .2), heat = ease((t - .35) / .5), boom = t > .88, out = ease((t - .88) / .5), live = boom ? 1 - out : 1;
      // the scan rings: flat, sweeping up and down, faster as it heats, then pulled into the heart
      const sw = t * (4 + 10 * heat);
      for (const [m, col, ph] of [[P.ring, MG, 0], [P.ring2, CY, Math.PI]]) { const y = boom ? c[1] : fy + 1 + .95 * Math.sin(sw + ph) * (1 - heat * .6); P.show(m, col, on * live).position.set(c[0], y, c[2]); m.rotation.set(Math.PI / 2, 0, 0); m.scale.setScalar(Math.max(.001, (.75 - .4 * heat) * (boom ? 1 + 3 * out : 1))); }
      // the readout under their feet, pulsing
      P.show(P.floor[0], CY, .7 * on * live * (.6 + .4 * Math.sin(t * (10 + 30 * heat)))).scale.setScalar(2.2); P.floor[0].position.set(c[0], fy + .04, c[2]); P.floor[0].rotation.set(-Math.PI / 2, 0, t * 2);
      // the heart running hot
      P.show(P.core, HOT, .8 * heat * live).scale.setScalar(Math.max(.001, .18 * heat + .04 * Math.sin(t * 40) * heat)); P.core.position.set(c[0], c[1], c[2]);
      P.show(P.halo, boom ? CY : MG, (.5 * heat + (boom ? .6 * (1 - out) : 0)) * live).scale.setScalar(.4 + 1.2 * heat + (boom ? .9 * Math.min(1, out * 4) : 0)); P.halo.position.set(c[0], c[1], c[2]);
      P.show(P.dark, null, 0);
      P.show(P.beam, CY, .6 * on * (1 - heat) ).scale.set(.04, 4, .04); P.beam.position.set(c[0], fy + 2, c[2]);
      // the data spiral, then flung out
      P.show(P.shards, MG, on * live);
      s.sh.forEach((q, i) => { if (!boom) { const y = (q.y + t * (1 + 2 * heat)) % 2, a = q.a + t * (3 + 6 * heat), r = .55 - .3 * heat; P.shard(i, c[0] + Math.cos(a) * r, fy + .1 + y, c[2] + Math.sin(a) * r, q.sz, t * 4, a, 1); }
        else { const d = q.out * (t - .88); P.shard(i, c[0] + Math.cos(q.a) * d, c[1] + (q.e - .3) * d, c[2] + Math.sin(q.a) * d, q.sz * (1 - out), t * 8, q.a, 1); } });
      // sparks, after the overload, thrown out and falling
      P.show(P.motes, HOT, boom ? 1 - out : 0);
      s.mo.forEach((q, i) => { const u = Math.max(0, t - .88); P.mote(i, c[0] + Math.cos(q.a) * q.v * u, c[1] + q.up * u - 4.5 * u * u, c[2] + Math.sin(q.a) * q.v * u); });
      const r1 = ease((t - .88) / .45); P.show(P.floor[1], CY, boom && r1 < 1 ? 1 - r1 : 0).scale.setScalar(.4 + 8 * r1); P.floor[1].position.set(c[0], fy + .05, c[2]); P.floor[1].rotation.set(-Math.PI / 2, 0, 0);
      P.show(P.floor[2], null, 0);
      if (t > .87 && t < .93) P.flash(c, CY, 6);
    } };

  /* ---- Celestial: Constellation ----
     Stars wink on round them one by one, in the plane facing you, a ring of the heavens behind them; then the stars are
     drawn in to their heart, a new star is born there, and it flares in a four-pointed burst; stardust falls. */
  FINALE.celestial = { dur: 1.5,
    start(P, c, s) { P.floor[0].material.map = P.S.ring; s.sh = []; for (let i = 0; i < P.n.shards; i++) { const a = s.R(TAU), r = .35 + s.R(.85); s.sh.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * .9 + .1, on: i / P.n.shards * .5, sz: .02 + s.R(.025) }); }
      s.mo = []; for (let i = 0; i < P.n.motes; i++) s.mo.push({ x: s.R(2) - 1, z: s.R(2) - 1, y: s.R(1.2), v: .3 + s.R(.6) }); },
    step(P, t, c, s) {
      const AU = '#ffd46a', HOT = '#fff6dc', BLUE = '#6a8cff', ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q), fy = s.floorY;
      const pull = ease((t - .6) / .3), born = t > .88, fl = ease((t - .88) / .55), live = born ? 1 - fl : 1;
      P.show(P.ring2, BLUE, .5 * ease(t / .3) * (1 - pull)).scale.setScalar(1.25); P.ring2.position.set(c[0], c[1] + .1, c[2]); P.ring2.quaternion.copy(P.halo.quaternion);
      P.show(P.shards, HOT, 1 * live);
      const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
      s.sh.forEach((q, i) => { let x, y, sz, along = null;
        if (!born) { const k = ease((t - q.on) / .12), tw = 1 + .35 * Math.sin(t * 20 + i); x = q.x * (1 - pull); y = q.y * (1 - pull); sz = q.sz * k * tw * (1 - pull * .6); }
        else { const arm = i % 4, d = (.2 + (i >> 2) / (P.n.shards / 4) * 1.4) * fl; x = arm === 0 ? d : arm === 2 ? -d : 0; y = arm === 1 ? d : arm === 3 ? -d : 0; sz = .035 * (1 - fl); along = arm % 2 ? P.up : P.right; }
        V.set(c[0], c[1] + .1, c[2]).addScaledVector(P.right, x).addScaledVector(P.up, y); if (along) Q.setFromUnitVectors(Y, along); else Q.copy(P.halo.quaternion); Sc.set(sz, sz * (along ? 3 : 1.4), sz * .3); M4.compose(V, Q, Sc); P.shards.setMatrixAt(i, M4); });
      P.show(P.core, HOT, (pull * .9 + (born ? .9 * (1 - fl) : 0))).scale.setScalar(Math.max(.001, .14 * pull + (born ? .12 * Math.sin(fl * Math.PI) : 0))); P.core.position.set(c[0], c[1] + .1, c[2]);
      P.show(P.halo, AU, .7 * pull * live + (born && fl < .4 ? .5 : 0)).scale.setScalar(.4 + 1.4 * pull + (born ? 1.2 * fl : 0)); P.halo.position.set(c[0], c[1] + .1, c[2]);
      P.show(P.ring, AU, born ? 1 - fl : 0).scale.setScalar(.2 + 1.5 * fl); P.ring.position.set(c[0], c[1] + .1, c[2]); P.ring.quaternion.copy(P.halo.quaternion);
      const r1 = ease((t - .9) / .5); P.show(P.floor[0], AU, born && r1 < 1 ? .8 * (1 - r1) : 0).scale.setScalar(.4 + 6 * r1); P.floor[0].position.set(c[0], fy + .04, c[2]); P.floor[0].rotation.set(-Math.PI / 2, 0, 0);
      P.show(P.floor[1], null, 0); P.show(P.floor[2], null, 0); P.show(P.dark, null, 0); P.show(P.beam, null, 0);
      P.show(P.motes, AU, born ? 1 - fl * .6 : .3 * ease(t / .3)); s.mo.forEach((q, i) => P.mote(i, c[0] + q.x, c[1] + .6 + q.y - (born ? (t - .88) * q.v * 2 : 0), c[2] + q.z));
      if (t > .88 && t < .94) P.flash(c, AU, 7);
    } };

  /* ---- Ghostfire: Soul Lantern ----
     A cold green wisp rises out of them, swaying, the dead sparks of them circling it; a lantern's cage of green light
     closes round it, the flame gutters, then it goes up in a column of spirit fire and the sparks rise after it. */
  FINALE.ghostfire = { dur: 1.55,
    start(P, c, s) { P.floor[0].material.map = P.S.portal; s.mo = []; for (let i = 0; i < P.n.motes; i++) s.mo.push({ a: s.R(TAU), r: .2 + s.R(.7), y: s.R(1.6), w: 1 + s.R(2), v: .8 + s.R(1.6) }); },
    step(P, t, c, s) {
      const G = '#7dff9a', HOT = '#eafff0', ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q), fy = s.floorY;
      const rise = ease(t / .5), cage = ease((t - .45) / .4), up = t > 1.0, go = ease((t - 1.0) / .5), live = up ? 1 - go : 1;
      const wy = c[1] - .3 + .75 * rise + (up ? 2.5 * go * go : 0), wx = .08 * Math.sin(t * 6) * (1 - cage);
      P.show(P.core, HOT, rise * live).scale.setScalar(Math.max(.001, .12 * rise * (1 - cage * .4) + .02 * Math.sin(t * 17))); P.core.position.set(c[0], wy, c[2]).addScaledVector(P.right, wx);
      P.show(P.halo, G, .8 * rise * live).scale.setScalar(.5 + .9 * rise - .4 * cage); P.halo.position.copy(P.core.position);
      for (const [m, k, sp] of [[P.ring, 1, 1], [P.ring2, .82, -1.4]]) { P.show(m, G, cage * live).scale.set(Math.max(.001, lp(.9, .32, cage) * k), Math.max(.001, lp(1.1, .5, cage) * k), 1); m.position.copy(P.core.position); m.rotation.set(0, t * 2 * sp, 0); }
      P.show(P.beam, G, up ? .75 * (1 - go) : 0).scale.set(.14 * (1 - go * .7), Math.max(.001, 6 * ease((t - 1.0) / .15)), .14 * (1 - go * .7)); P.beam.position.set(c[0], wy + 3 * ease((t - 1.0) / .15), c[2]);
      P.show(P.floor[0], G, .55 * rise * (1 - go)).scale.setScalar(.4 + 2 * rise); P.floor[0].position.set(c[0], fy + .04, c[2]); P.floor[0].rotation.set(-Math.PI / 2, 0, t * 3);
      P.show(P.floor[1], null, 0); P.show(P.floor[2], null, 0); P.show(P.dark, null, 0); P.show(P.shards, null, 0);
      P.show(P.motes, HOT, .9 * live); s.mo.forEach((q, i) => { const a = q.a + t * q.w, r = q.r * (1 - cage * .6), y = up ? q.y + (t - 1.0) * q.v * 3 : q.y * (.5 + .5 * rise); P.mote(i, c[0] + Math.cos(a) * r, fy + .2 + y, c[2] + Math.sin(a) * r); });
      if (t > 1.0 && t < 1.06) P.flash(c, G, 7);
    } };

  /* ---- Spectrum: Prism Break ----
     Liquid light gathers them up. Drops of chrome rain upward out of the floor in winding streams and pool at their heart
     in a bubble of liquid colour that wobbles and swells, its colour running through the rainbow; then it bursts: a splash
     of drops thrown out and falling, a fine spray, and ripples running out across the floor one after another. */
  let SPH = null; const sphHue = () => SPH || (SPH = Array.from({ length: 24 }, (_, i) => '#' + new THREE.Color().setHSL(i / 24, 1, .62).getHexString()));   // (made on first use: the 3D library loads after this file)
  FINALE.spectrum = { dur: 1.5,
    start(P, c, s) { P.floor[0].material.map = P.S.ring;
      s.sh = []; for (let i = 0; i < P.n.shards; i++) s.sh.push({ a: s.R(TAU), r: .7 + s.R(.9), d: s.R(.3), sz: .022 + s.R(.02), w: 1 + s.R(2), v: 1.4 + s.R(2.4), up: 1.2 + s.R(2.4) });
      s.mo = []; for (let i = 0; i < P.n.motes; i++) s.mo.push({ a: s.R(TAU), v: 2.5 + s.R(4), up: s.R(3) - .4 }); },
    step(P, t, c, s) {
      const ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q), fy = s.floorY, H24 = sphHue(), hue = k => H24[Math.floor((((k % 1) + 1) % 1) * 24) % 24];
      const gather = ease(t / .55), swell = ease((t - .4) / .5), burst = t > .95, out = ease((t - .95) / .5), cy = c[1] + .05, col = hue(t * .8), col2 = hue(t * .8 + .5);
      // the drops: up out of the floor in winding streams to the heart; at the burst, thrown out and falling to the floor
      P.show(P.shards, col, burst ? 1 - ease((t - 1.2) / .3) : Math.min(1, t * 6));
      s.sh.forEach((q, i) => { if (!burst) { const k = cl((t - q.d) / .55, 0, 1), f = ease(k), r = q.r * (1 - f), a = q.a + f * q.w * 2.2; P.shard(i, c[0] + Math.cos(a) * r, lp(fy + .05, cy, f), c[2] + Math.sin(a) * r, k > 0 ? q.sz * (1 - .6 * f) + .0001 : .0001, 0, a, 1.6); }
        else { const u = t - .95; P.shard(i, c[0] + Math.cos(q.a) * q.v * u, Math.max(fy + .02, cy + q.up * u - 4.9 * u * u), c[2] + Math.sin(q.a) * q.v * u, q.sz * (1 - out * .5), u * 6, q.a, 1.3); } });
      // the bubble: liquid colour wobbling as it swells, two bands of colour running round its skin
      const br = burst ? 0 : (.1 + .4 * swell) * gather, wb = Math.sin(t * 13) * .1 * swell, wb2 = Math.sin(t * 9 + 1) * .08 * swell;
      P.show(P.core, col, burst ? 0 : .45 * gather).scale.set(Math.max(.001, br * (1 + wb)), Math.max(.001, br * (1 - wb)), Math.max(.001, br * (1 + wb2))); P.core.position.set(c[0], cy, c[2]);
      P.show(P.ring, col2, burst ? 0 : gather).scale.setScalar(Math.max(.001, br * 1.03)); P.ring.position.set(c[0], cy, c[2]); P.ring.rotation.set(t * 2, t * 1.3, 0);
      P.show(P.ring2, col, burst ? 0 : .8 * gather).scale.setScalar(Math.max(.001, br * 1.06)); P.ring2.position.set(c[0], cy, c[2]); P.ring2.rotation.set(-t * 1.6, .5, t);
      P.show(P.halo, col2, burst ? .9 * (1 - out) : .55 * swell).scale.setScalar(.4 + 1.6 * swell + (burst ? 1.4 * out : 0)); P.halo.position.set(c[0], cy, c[2]);
      P.show(P.dark, null, 0); P.show(P.beam, null, 0);
      // the spray
      P.show(P.motes, '#ffffff', burst ? 1 - out : 0);
      s.mo.forEach((q, i) => { const u = Math.max(0, t - .95); P.mote(i, c[0] + Math.cos(q.a) * q.v * u, Math.max(fy + .02, cy + q.up * u - 4.9 * u * u), c[2] + Math.sin(q.a) * q.v * u); });
      // the ripples, one after another
      [0, .12, .24].forEach((d, j) => { const k = ease((t - .95 - d) / .5), m = P.floor[j]; P.show(m, hue(t * .8 + j * .3), burst && t > .95 + d && k < 1 ? .8 * (1 - k) : 0).scale.setScalar(.3 + 5 * k); m.position.set(c[0], fy + .04 + j * .005, c[2]); m.rotation.set(-Math.PI / 2, 0, 0); });
      if (t > .95 && t < 1.01) P.flash(c, '#ff5ac8', 8);
    } };

  /* ---- Eclipse: Totality ----
     The sun goes out over them. A gold sun stands up behind them, facing you; a black moon slides across it until only a
     burning ring is left, the diamond ring flashes on its edge, and the corona bursts out round the dark in long uneven
     streamers that turn slowly; then the corona is drawn back in, the dark closes to a point, and a ring of gold burns out
     across the floor. */
  FINALE.eclipse = { dur: 1.6,
    start(P, c, s) { P.floor[0].material.map = P.S.ring;
      s.sh = []; for (let i = 0; i < P.n.shards; i++) s.sh.push({ a: i / P.n.shards * TAU + s.R(.12), L: (.45 + s.R(1.1)) * (i % 3 ? .55 : 1), w: .02 + s.R(.025), sp: s.R(.3) - .15 });
      s.mo = []; for (let i = 0; i < P.n.motes; i++) s.mo.push({ a: s.R(TAU), r: .45 + s.R(.4), v: .3 + s.R(.9) }); },
    step(P, t, c, s) {
      const GOLD = '#ffb02a', HOT = '#fff0c4', ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q), fy = s.floorY, sc = new THREE.Vector3(c[0], c[1] + .25, c[2]);
      const rise = ease(t / .3), cover = ease((t - .2) / .5), burst = ease((t - .72) / .25), end = ease((t - 1.2) / .35), live = 1 - end, R = .42 * rise * (1 - end * .95);
      const tv = new THREE.Vector3().subVectors(X.camera.position, sc).normalize();   // (the moon passes on your side of the sun)
      // the sun, and at the last moment the diamond ring: a bead of white light on the moon's edge
      const dr = t > .6 && t < .86 ? Math.sin((t - .6) / .26 * Math.PI) : 0;
      if (dr > 0) { P.show(P.core, HOT, dr).scale.setScalar(.03 + .07 * dr); P.core.position.copy(sc).addScaledVector(P.right, -R * .92).addScaledVector(P.up, R * .36).addScaledVector(tv, R * 1.15); }
      else { P.show(P.core, GOLD, t < .6 ? rise * (1 - .8 * cover) : 0).scale.setScalar(Math.max(.001, R)); P.core.position.copy(sc); }
      P.show(P.halo, GOLD, (.6 * rise * (1 - .7 * cover) + .95 * burst) * live).scale.setScalar(.6 + 2 * rise + 1.6 * burst); P.halo.position.copy(sc);
      // the moon: in from the side, across, stopping dead over the sun; at the end it closes to a point
      P.show(P.dark, null, Math.min(1, cover * 3)).scale.setScalar(Math.max(.001, R * 1.02)); P.dark.position.copy(sc).addScaledVector(P.right, lp(2.4, 0, cover) * .42).addScaledVector(tv, .04);
      // the burning ring round the dark, and the corona: long uneven streamers in the plane facing you, turning slowly
      P.show(P.ring, GOLD, burst * live).scale.setScalar(Math.max(.001, R * 1.05)); P.ring.position.copy(sc).addScaledVector(tv, R * 1.1); P.ring.quaternion.copy(P.halo.quaternion);
      P.show(P.ring2, HOT, .8 * burst * live).scale.setScalar(Math.max(.001, R * 1.12)); P.ring2.position.copy(sc).addScaledVector(tv, R * 1.1); P.ring2.quaternion.copy(P.halo.quaternion);
      P.show(P.shards, GOLD, burst * live);
      const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), D = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
      s.sh.forEach((q, i) => { const a = q.a + t * q.sp, L = q.L * burst * (1 - end) * (1 + .15 * Math.sin(t * 5 + i)) + .0001; D.copy(P.right).multiplyScalar(Math.cos(a)).addScaledVector(P.up, Math.sin(a)).normalize();
        V.copy(sc).addScaledVector(D, R * 1.02 + L / 2).addScaledVector(tv, R * .5); Q.setFromUnitVectors(Y, D); Sc.set(q.w * (1 - end), L / 2, q.w * .3); M4.compose(V, Q, Sc); P.shards.setMatrixAt(i, M4); });
      // gold dust drifting off the corona
      P.show(P.motes, GOLD, .8 * burst * live);
      s.mo.forEach((q, i) => { const d = (q.r + (t - .72) * q.v) * R / .42, x = Math.cos(q.a) * d, y = Math.sin(q.a) * d; P.mote(i, sc.x + P.right.x * x + P.up.x * y, sc.y + P.right.y * x + P.up.y * y, sc.z + P.right.z * x + P.up.z * y); });
      // and when it closes, a ring of gold burns out across the floor
      const r1 = ease((t - 1.3) / .3); P.show(P.floor[0], GOLD, t > 1.3 && r1 < 1 ? .9 * (1 - r1) : 0).scale.setScalar(.4 + 7 * r1); P.floor[0].position.set(c[0], fy + .04, c[2]); P.floor[0].rotation.set(-Math.PI / 2, 0, 0);
      P.show(P.floor[1], null, 0); P.show(P.floor[2], null, 0); P.show(P.beam, null, 0);
      if (t > .7 && t < .76) P.flash(c, GOLD, 7);
    } };

  /* ---- Starforge: Hammerfall ----
     The hammer of a star comes down on them, three times. A block of white-hot light drops out of the air and strikes where
     they fell; each blow throws a spray of sparks off the anvil, a shock ring runs across the floor and the heart of them
     glows hotter; on the third it is white, a pool of molten light spreads under them and embers rise off it. */
  FINALE.starforge = { dur: 1.6,
    start(P, c, s) { P.floor[0].material.map = P.S.portal;
      s.sh = []; for (let i = 0; i < P.n.shards; i++) { const a = s.R(TAU), up = .4 + s.R(1); s.sh.push({ blow: i % 3, vx: Math.cos(a) * (1.2 + s.R(2.4)), vz: Math.sin(a) * (1.2 + s.R(2.4)), vy: 1.2 + up * 2.4, sz: .012 + s.R(.014) }); }
      s.mo = []; for (let i = 0; i < P.n.motes; i++) s.mo.push({ a: s.R(TAU), r: s.R(.9), v: .4 + s.R(1.2), y: s.R(1) }); },
    step(P, t, c, s) {
      const OR = '#ff8a2a', HOT = '#ffe2b0', ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q), fy = s.floorY, B = [.32, .66, 1.0];
      const heat = (t > B[0]) + (t > B[1]) + (t > B[2]), last = B.filter(b => t > b).pop(), since = last != null ? t - last : 9, end = ease((t - 1.2) / .4), live = 1 - end;
      // the hammer: a block of light dropping onto them before each blow, lifting after it
      const next = B.find(b => t <= b + .1); let hy = 3;
      if (next != null) { const u = t - (next - .16); hy = u < 0 ? 2.2 + Math.max(0, -u) * 2 : u < .16 ? lp(2.2, 0, ease(u / .16)) : lp(0, 1.4, ease((u - .16) / .3)); }
      P.show(P.beam, HOT, next != null && t > .12 ? .85 : 0).scale.set(.34, .42, .34); P.beam.position.set(c[0], c[1] + .35 + hy, c[2]);
      // the heart of them, hotter with each blow
      P.show(P.core, heat >= 3 ? HOT : OR, (.25 + .25 * heat) * live).scale.setScalar(Math.max(.001, .08 + .05 * heat + (since < .15 ? .1 * (1 - since / .15) : 0))); P.core.position.set(c[0], c[1], c[2]);
      P.show(P.halo, OR, ((since < .3 ? .9 * (1 - since / .3) : 0) + .2 * heat) * live).scale.setScalar(.6 + .5 * heat + (since < .3 ? 1.2 * since / .3 : 0)); P.halo.position.set(c[0], c[1], c[2]);
      // sparks off each blow: thrown out and up, falling
      P.show(P.shards, HOT, live);
      s.sh.forEach((q, i) => { const tb = B[q.blow], u = t - tb; if (u < 0 || u > .6) { P.shard(i, c[0], -99, c[2], .0001, 0, 0); return; } const x = c[0] + q.vx * u, z = c[2] + q.vz * u, y = c[1] + .1 + q.vy * u - 6 * u * u;
        P.shard(i, x, Math.max(fy + .02, y), z, q.sz * (1 - u / .6), Math.atan2(Math.hypot(q.vx, q.vz), q.vy - 12 * u), Math.atan2(q.vx, q.vz), 3.2); });
      // the shock ring of each blow across the floor, and after the third a pool of molten light
      const r1 = since < .45 ? since / .45 : 1; P.show(P.floor[1], OR, last != null && r1 < 1 ? .9 * (1 - r1) : 0).scale.setScalar(.4 + 5 * ease(r1)); P.floor[1].position.set(c[0], fy + .05, c[2]); P.floor[1].rotation.set(-Math.PI / 2, 0, 0);
      const pool = ease((t - B[2]) / .25); P.show(P.floor[0], OR, .8 * pool * live).scale.setScalar(.4 + 2.4 * pool); P.floor[0].position.set(c[0], fy + .04, c[2]); P.floor[0].rotation.set(-Math.PI / 2, 0, t * 1.5);
      P.show(P.floor[2], null, 0); P.show(P.dark, null, 0); P.show(P.ring, null, 0); P.show(P.ring2, null, 0);
      // embers rising off the pool
      P.show(P.motes, OR, .9 * pool * live); s.mo.forEach((q, i) => { const y = ((q.y + (t - B[2]) * q.v) % 1.6 + 1.6) % 1.6; P.mote(i, c[0] + Math.cos(q.a + t) * q.r, fy + .05 + y, c[2] + Math.sin(q.a + t) * q.r); });
      for (let k = 0; k < 3; k++) if (t > B[k] && t < B[k] + .05) P.flash(c, OR, 5 + k * 2.5);
    } };

  /* ---- Riftborn: Riftfall ----
     A tear opens in the air where they stood, tall and thin, black on the far side and fringed with cyan light; glass
     shards and sparks round them are drawn into it, it holds, then snaps shut: a cyan flash, and the shards it could not
     swallow burst out and fall. */
  FINALE.riftborn = { dur: 1.5,
    start(P, c, s) { P.floor[0].material.map = P.S.portal;
      s.sh = []; for (let i = 0; i < P.n.shards; i++) { const a = s.R(TAU); s.sh.push({ x: Math.cos(a) * (.6 + s.R(1.1)), y: -.8 + s.R(1.8), z: Math.sin(a) * (.6 + s.R(1.1)), d: s.R(.35), sz: .02 + s.R(.025), vx: s.R(4) - 2, vy: 1 + s.R(2.5), vz: s.R(4) - 2, rx: s.R(TAU), ry: s.R(TAU) }); }
      s.mo = []; for (let i = 0; i < P.n.motes; i++) s.mo.push({ y: s.R(2) - 1, x: s.R(1.6) - .8, w: 1 + s.R(3) }); },
    step(P, t, c, s) {
      const CY = '#3af0ff', VI = '#a66bff', HOT = '#e8fdff', ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q), fy = s.floorY;
      const open = ease((t - .05) / .4), snap = ease((t - .98) / .07), w = (.03 + .32 * open) * (1 - snap), out = ease((t - 1.0) / .45), live = t < 1.0 ? 1 : 1 - out;
      // the tear: a tall thin ring of light facing you, black between its lips, a glow down its length
      P.show(P.ring, CY, open * (1 - snap)).scale.set(Math.max(.001, w), 1.15, 1); P.ring.position.set(c[0], c[1], c[2]); P.ring.quaternion.copy(P.halo.quaternion);
      P.show(P.ring2, VI, .8 * open * (1 - snap)).scale.set(Math.max(.001, w * 1.2 + .03), 1.25, 1); P.ring2.position.set(c[0], c[1], c[2]); P.ring2.quaternion.copy(P.halo.quaternion);
      P.show(P.dark, null, open * (1 - snap)).scale.set(Math.max(.001, w * .8), 1.0, Math.max(.001, w * .8)); P.dark.position.set(c[0], c[1], c[2]);
      P.show(P.core, HOT, t > .95 && t < 1.12 ? 1 - (t - .95) / .17 : .3 * open).scale.set(Math.max(.001, w * .3 + (t > .95 ? .1 : 0)), 1.1, Math.max(.001, w * .3)); P.core.position.set(c[0], c[1], c[2]);
      P.show(P.halo, CY, (.5 * open + (t > .97 && t < 1.2 ? .8 * (1 - (t - .97) / .23) : 0)) * (t < 1.0 ? 1 : 1 - out * .7)).scale.setScalar(.8 + 1.6 * open); P.halo.position.set(c[0], c[1], c[2]);
      // the shards: pulled in to the tear one after another and swallowed; at the snap the rest burst out and fall
      P.show(P.shards, VI, live);
      s.sh.forEach((q, i) => { let x, y, z, sz = q.sz;
        if (t < 1.0) { const k = ease((t - .15 - q.d) / .55); x = q.x * (1 - k); y = q.y * (1 - k * .6); z = q.z * (1 - k); sz *= 1 - k * .85; }
        else { const u = t - 1.0; x = q.vx * u; y = q.vy * u - 4.9 * u * u; z = q.vz * u; sz *= 1 - out; }
        P.shard(i, c[0] + x, Math.max(fy + .02, c[1] + y), c[2] + z, sz + .0001, q.rx + t * 3, q.ry + t * 2, 2); });
      // sparks drawn along the lips of it
      P.show(P.motes, HOT, .9 * open * (1 - snap)); s.mo.forEach((q, i) => { const k = (t * q.w * .4 + q.x) % 1, xx = (q.x * (1 - k)) * w * 3; P.mote(i, c[0] + P.right.x * xx, c[1] + q.y * 1.1, c[2] + P.right.z * xx); });
      P.show(P.floor[0], VI, .6 * open * live).scale.setScalar(.4 + 2 * open); P.floor[0].position.set(c[0], fy + .04, c[2]); P.floor[0].rotation.set(-Math.PI / 2, 0, -t * 3);
      const r1 = ease((t - 1.0) / .4); P.show(P.floor[1], CY, t > 1.0 && r1 < 1 ? .8 * (1 - r1) : 0).scale.setScalar(.3 + 6 * r1); P.floor[1].position.set(c[0], fy + .05, c[2]); P.floor[1].rotation.set(-Math.PI / 2, 0, 0);
      P.show(P.floor[2], null, 0); P.show(P.beam, null, 0);
      if (t > .98 && t < 1.04) P.flash(c, CY, 8);
    } };

  /* ---- Glyphbound: the Seal ----
     A circle of runes draws itself on the floor round them, turning; rune tablets rise out of it one by one and stand in
     a ring round them, glowing, orbiting; then the tablets slam in on them and down, the circle closes to a point under
     them with a gold flash, and gold dust settles. */
  FINALE.glyphbound = { dur: 1.6,
    start(P, c, s) { P.floor[0].material.map = P.S.ring; s.sh = []; const n = P.n.shards; for (let i = 0; i < n; i++) s.sh.push({ a: i / n * TAU, on: (i / n) * .55, ring: i % 2 });
      s.mo = []; for (let i = 0; i < P.n.motes; i++) s.mo.push({ a: s.R(TAU), r: s.R(1.2), y: .5 + s.R(1.6), v: .3 + s.R(.8) }); },
    step(P, t, c, s) {
      const AU = '#ffd04a', SEA = '#3affd0', HOT = '#fff4d0', ease = q => q <= 0 ? 0 : q >= 1 ? 1 : q * q * (3 - 2 * q), fy = s.floorY;
      const draw = ease(t / .4), slam = ease((t - .98) / .12), shut = ease((t - 1.08) / .3), end = ease((t - 1.25) / .35), live = 1 - end;
      // the circles on the floor: gold, turning; sea-green inside it, turning the other way; they close to a point
      P.show(P.floor[0], AU, .85 * draw * live).scale.setScalar(Math.max(.001, 2.6 * draw * (1 - shut * .95))); P.floor[0].position.set(c[0], fy + .04, c[2]); P.floor[0].rotation.set(-Math.PI / 2, 0, t * 1.2);
      P.show(P.floor[1], SEA, .7 * draw * live).scale.setScalar(Math.max(.001, 1.7 * draw * (1 - shut * .95))); P.floor[1].position.set(c[0], fy + .045, c[2]); P.floor[1].rotation.set(-Math.PI / 2, 0, -t * 1.8);
      // the tablets: rising one by one into a ring round them, orbiting; then slammed in and down
      P.show(P.shards, AU, live);
      const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
      s.sh.forEach((q, i) => { const k = ease((t - q.on) / .25), a = q.a + t * (q.ring ? .9 : -.7), R = (q.ring ? 1.05 : .8) * (1 - slam * .88), y = lp(fy + .05, c[1] + (q.ring ? .25 : -.15), k) - slam * .6 * (q.ring ? 1 : .6), sz = .05 * k * (1 - shut);
        V.set(c[0] + Math.cos(a) * R, Math.max(fy + .03, y), c[2] + Math.sin(a) * R); Q.setFromEuler(E.set(0, -a + Math.PI / 2, 0)); Sc.set(Math.max(.0001, sz), Math.max(.0001, sz * 1.6), Math.max(.0001, sz * .2)); M4.compose(V, Q, Sc); P.shards.setMatrixAt(i, M4); });
      // the seal: a gold flash where it closes, a ring of light out over the floor
      P.show(P.core, HOT, t > 1.05 && t < 1.3 ? 1 - (t - 1.05) / .25 : 0).scale.setScalar(.12 + .3 * shut); P.core.position.set(c[0], fy + .2, c[2]);
      P.show(P.halo, AU, .35 * draw * (1 - slam) + (t > 1.05 && t < 1.4 ? .9 * (1 - (t - 1.05) / .35) : 0)).scale.setScalar(1.2 + 1.4 * draw + .8 * shut); P.halo.position.set(c[0], c[1] - .2, c[2]);
      const r1 = ease((t - 1.08) / .4); P.show(P.floor[2], AU, t > 1.08 && r1 < 1 ? .9 * (1 - r1) : 0).scale.setScalar(.3 + 6 * r1); P.floor[2].position.set(c[0], fy + .05, c[2]); P.floor[2].rotation.set(-Math.PI / 2, 0, 0);
      P.show(P.ring, null, 0); P.show(P.ring2, null, 0); P.show(P.dark, null, 0); P.show(P.beam, null, 0);
      // gold dust settling after it
      P.show(P.motes, AU, t > 1.08 ? .8 * live : 0); s.mo.forEach((q, i) => { const u = Math.max(0, t - 1.08); P.mote(i, c[0] + Math.cos(q.a) * q.r * (.3 + u), Math.max(fy + .03, fy + q.y - q.v * u * 1.5), c[2] + Math.sin(q.a) * q.r * (.3 + u)); });
      if (t > 1.06 && t < 1.12) P.flash(c, AU, 8);
    } };
