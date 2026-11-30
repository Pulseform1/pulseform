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
