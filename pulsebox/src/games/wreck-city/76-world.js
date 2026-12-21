
  /* ================= 3D for the long game: markers, survivors, collectibles, your look, weather, day and night ================= */
  let I2 = null;
  function initMeta3() {
    const sc = X.scene, mk = (geo, mat, max, o) => {
      o = o || {}; const m = new THREE.InstancedMesh(geo, mat, max); m.count = 0; m.frustumCulled = false;
      if (o.colored !== false) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
      if (o.order) m.renderOrder = o.order; sc.add(m);
      const P = { m, n: 0, max, ol: null };
      if (o.ol) { const q = new THREE.InstancedMesh(geo, o.ol, max); q.instanceMatrix = m.instanceMatrix; q.count = 0; q.frustumCulled = false; sc.add(q); P.ol = q; }
      return P;
    };
    const T0 = toon(0xffffff), OL = X.olPerson, OLC = X.olCos || (X.olCos = outlineMat(.05));   // OLC: cosmetics use unit shapes scaled up, so their outline must be thin
    const coneG = new GB(); coneG.geo(new THREE.ConeGeometry(7, 20, 10), M4(0, 11, 0), '#ff8a00'); coneG.geo(new THREE.CylinderGeometry(4.6, 5.6, 3.4, 10), M4(0, 10, 0), '#ffffff'); coneG.box(-8, 0, -8, 8, 1.6, 8, '#ff8a00');
    I2 = {
      cb: mk(new THREE.BoxGeometry(1, 1, 1), T0, 420, { ol: OLC }), cc: mk(new THREE.CylinderGeometry(.5, .5, 1, 14), T0, 200, { ol: OLC }),
      ck: mk(new THREE.ConeGeometry(.5, 1, 12), T0, 240, { ol: OLC }), cs: mk(new THREE.SphereGeometry(.5, 12, 9), T0, 420, { ol: OLC }),
      ct: mk(new THREE.TorusGeometry(.5, .09, 6, 22), T0, 140), eyeC: mk(new THREE.SphereGeometry(1.45, 8, 6), basic(0xffffff), 200),
      cone: mk(coneG.build(), X.vtoon, 160, { colored: false }),
      ring: mk(new THREE.TorusGeometry(56, 6, 8, 32), basic(0xffffff, { transparent: true, opacity: .9 }), 6, { order: 5 }),
      beam: mk(new THREE.CylinderGeometry(1, 1, 1, 18, 1, true), basic(0xffffff, { transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 16, { order: 5 }),
      gem: mk(new THREE.OctahedronGeometry(1, 0), toon(0xffffff), 60, { ol: OL }),
      snow: mk(flakeGeo(), lam(0xffffff, { vertexColors: true, emissive: 0x7a8698 }), 420),
      wx: mk(new THREE.BoxGeometry(1, 1, 1), basic(0xffffff, { transparent: true, opacity: .55, depthWrite: false }), 320, { order: 6 }),
    };
  }
  const putC = (P, m, hex) => put(P, m, col(hex));
  // cosmetic parts on a matrix (the head or the body)
  const SHP = { b: 'cb', c: 'cc', k: 'ck', s: 'cs', t: 'ct', g: 'eyeC' };   // g: a glowing (unlit) bead, sized in eye-widths
  function cosParts(base, list) {
    for (const q of list) { const P = I2[SHP[q[0]]]; mA.makeRotationFromEuler(eA.set(q[8] || 0, q[9] || 0, q[10] || 0)); mA.scale(vB.set(q[4], q[5], q[6])); mA.setPosition(q[1], q[2], q[3]); put(P, mW.multiplyMatrices(base, mA), col(q[7])); }
  }
  // the player's hat, gear and eye colour, after bodyParts has drawn the body (BM: the body; HM: the head)
  // (noHat: sitting under the tuk-tuk's canopy, where a hat would poke through it)
  function drawPlayerCos(noHat) {
    if (K.bot || !S) return; const sk = eqd('skin'), hat = noHat ? null : eqd('hat'), acc = eqd('acc');
    const head = new THREE.Matrix4().multiplyMatrices(BM, HM);
    if (hat && hat.d.p.length) cosParts(head, hat.d.p);
    if (acc && acc.d.p.length) cosParts(acc.d.head ? head : BM, acc.d.p);
    if (sk && sk.d.eye) for (const s of [-1, 1]) { mA.makeTranslation(6.7, .8, s * 2.7); put(I2.eyeC, mW.multiplyMatrices(head, mA), col(sk.d.eye)); }
    if (hat && hat.d.glow) { mA.makeScale(40, 1, 40); mA.setPosition(GS.pl.x, .9, GS.pl.y); put(I.glow, mA, col(hat.d.glow)); }
  }

  /* ---------- the bosses: each its own build, on top of the shared body (bodyParts calls this; BM/HM are set) ---------- */
  // [shape, x, y, z, sx, sy, sz, colour, rx, ry, rz] on the body (feet at 0, facing +X), the head ('h') or an arm ('aL'/'aR')
  const H = Math.PI / 2, SK = '@skin', SH = '@shirt', HR = '@hair';
  const BOSS3 = {
    // a hulking slaughterhouse worker: bald and stitched up, a heavy jaw, a stained apron and a cleaver
    butcher: { eye: '#ff3b2e', p: [
      ['b', 5.4, 18.5, 0, 1.1, 17, 12.6, '#e4ddcf'], ['b', 5.3, 28, 3.6, 1, 5, 1.6, '#e4ddcf'], ['b', 5.3, 28, -3.6, 1, 5, 1.6, '#e4ddcf'],
      ['b', 6.05, 21, 2.4, .3, 4.5, 3.6, '#7a1d1f'], ['b', 6.05, 14.5, -3, .3, 3.4, 2.6, '#6a1a1c'], ['b', 6.05, 25, -2, .3, 1.8, 1.8, '#7a1d1f'],
      ['b', 0, 15.2, 0, 10, 2.2, 13.4, '#3a2416'], ['b', 2, 13, 7.2, 1, 7, 2.2, '#b8bec8'], ['b', 2, 9.4, 7.2, 1.4, 2.2, 2.6, '#3a2416'],
      ['s', 0, 29.5, 0, 12, 7, 17, SK],
      ['h', 'b', 0, 7.4, 0, 9, .7, .9, '#2a1d1d'], ['h', 'b', -1.5, 7.3, -2, .7, .6, 3, '#2a1d1d', 0, .4], ['h', 'b', 2, 7.2, 2.5, .7, .6, 3, '#2a1d1d', 0, -.5],
      ['h', 'b', 5.6, -4.2, 0, 5, 3.6, 10, SK], ['h', 'b', 7.7, -3.8, 0, .6, 1, 6, '#2a1716'],
      ['aR', 'c', 0, -13, 0, 1.6, 6, 1.6, '#3a2416'], ['aR', 'b', 3, -20, 0, 7.5, 9, 1, '#b8bec8'], ['aR', 'b', 6.4, -20, 0, .8, 9, 1.2, '#e6ebf0'], ['aR', 'c', 1.2, -16.6, 0, 1.4, 1.2, 1.4, '#7a8088', H],
      // the bulk: slabs of shoulder and a fat hump, forearms like hams
      ['s', .5, 28.5, 9.2, 8.6, 7.4, 8.4, SK], ['s', .5, 28.5, -9.2, 8.6, 7.4, 8.4, SK], ['s', -4.6, 26.5, 0, 7.5, 10, 13, SK],
      // more blood on the apron, running down in drips
      ['b', 6.05, 18.5, 4.4, .3, 1.4, 1.2, '#5a1416'], ['b', 6.05, 16, 4.6, .25, 3.6, .5, '#6a1a1c'], ['b', 6.05, 11.4, -3, .25, 3, .5, '#5a1416'], ['b', 6.05, 23.5, -4.2, .3, 2.6, 2.2, '#7a1d1f'], ['b', 6.05, 12, 1, .3, 2, 2.6, '#7a1d1f'],
      // a belt of knives, a brass buckle and a meat hook on a chain
      ['b', 5.4, 15.2, 0, .7, 2, 2.6, '#c8a040'], ['b', 5.6, 15.2, 0, .4, 1, 1.4, '#3a2416'],
      ['b', 2, 13.2, -7.2, 1, 5, 1.6, '#c8ccd2'], ['b', 2, 9.8, -7.2, 1.3, 2, 2.2, '#2a1a10'], ['b', -1.5, 12.8, -7, 1, 6, 1.4, '#b8bec8'], ['b', -1.5, 9.2, -7, 1.3, 1.8, 2, '#2a1a10'],
      ['t', -3.5, 11, 7.4, 1.6, 1.6, 2.4, '#8a8f99', 0, H], ['t', -3.5, 9, 7.4, 1.6, 1.6, 2.4, '#8a8f99'], ['k', -3.5, 5.6, 7.4, 1.4, 3.6, 1.4, '#c8ccd2', Math.PI],
      // stitched skull, a heavy brow, a nail through the scalp
      ['h', 'b', 5.6, 2.6, 0, 1.6, 1.6, 9.6, SK], ['h', 'b', 5.9, 3.4, 0, .5, .5, 8, '#3a2a20'], ['h', 'b', 5.5, -1, 3.8, .4, 4, .4, '#2a1d1d', .3], ['h', 'b', 5.5, -1, 3.8, .4, .4, 1.6, '#2a1d1d'], ['h', 'k', 1, 8.4, -2, 1, 3, 1, '#9aa0a8'],
      ['h', 'b', 6.5, -5.6, 0, .6, 1, 1, '#efe6cc'], ['h', 'b', 6.5, -5.6, 2, .6, 1.2, .9, '#efe6cc'], ['h', 'b', 6.5, -5.6, -2, .6, 1, .9, '#d8cdb0'],
      // a bloody edge on the cleaver, and a meat hook in the other fist
      ['aR', 'b', 3.2, -24.3, 0, 7.5, 1.2, 1.12, '#7a1d1f'], ['aR', 'b', 1, -17.5, .6, 2, 3, .1, '#7a1d1f'],
      ['aL', 'c', 0, -13, 0, 1.6, 4, 1.6, '#3a2416'], ['aL', 't', 2.4, -17.6, 0, 6, 6, 9, '#a0a6ae', H, 0, 0], ['aL', 'k', 5.2, -15.2, 0, 1, 2.6, 1, '#c8ccd2']] },
    // a gaunt hospital escapee: long white hair, a jaw hanging open on a glowing throat, a torn gown and spurs of bone
    screamer: { eye: '#d36bff', p: [
      ['b', 1, 10, 4.5, 1, 7, 3, SH, .2], ['b', 1, 9.5, -4, 1, 8, 3.4, SH, -.15], ['b', -3, 10, 0, 1, 6.5, 4, SH, 0, 0, -.2], ['b', 4, 10.5, -.5, 1, 6, 3, SH, 0, 0, .15],
      ['k', -5.6, 30, 0, 2.4, 6, 2.4, '#ece4d2', 0, 0, H], ['k', -5.6, 25, 0, 2.2, 5.4, 2.2, '#ece4d2', 0, 0, H], ['k', -5.6, 20, 0, 2, 4.8, 2, '#ece4d2', 0, 0, H],
      ['k', 0, 31, 8, 1.8, 5, 1.8, '#ece4d2', -.5], ['k', 0, 31, -8, 1.8, 5, 1.8, '#ece4d2', .5],
      ['h', 'b', -5.5, -5, 0, 3.4, 16, 14, HR], ['h', 'b', -.5, -6, 6.6, 6, 14, 1.8, HR, .08], ['h', 'b', -.5, -6, -6.6, 6, 14, 1.8, HR, -.08], ['h', 's', -1, 3.5, 0, 16, 8, 16.4, HR],
      ['h', 's', 6.4, -3.6, 0, 2.6, 7.8, 5.6, '#160818'], ['h', 's', 7, -3.4, 0, 1.4, 4.8, 3.4, '#c45cff'], ['h', 'b', 5.6, -7.6, 0, 3, 1.6, 6, SK],
      // a straitjacket torn open: buckled straps across the chest, ribs showing through
      ['b', 5.5, 23, 0, .7, 1.6, 14.4, '#2a2420'], ['b', 5.5, 17.5, 0, .7, 1.6, 14.4, '#2a2420'], ['b', 6, 23, 2.6, .4, 1.3, 1.6, '#c8ccd2'], ['b', 6, 17.5, -2.6, .4, 1.3, 1.6, '#c8ccd2'],
      ['b', 5.9, 26.5, 2.4, .5, .7, 3.6, '#ece4d2', .2], ['b', 5.9, 26.5, -2.4, .5, .7, 3.6, '#ece4d2', -.2], ['b', 5.9, 20.5, 2.6, .5, .7, 3.8, '#ece4d2', .2], ['b', 5.9, 20.5, -2.6, .5, .7, 3.8, '#ece4d2', -.2],
      ['b', 6, 14.5, 3, .3, 3, 2.6, '#6a1a2a'], ['b', 1, 12, -6, 1, 4, 3, SH, .4],
      // white hair streaming down the back, a hospital wristband, long bony claws
      ['h', 'b', -6.5, -11, 0, 2, 12, 12, HR, 0, 0, .15], ['h', 'b', -5, -16, 3, 1.4, 8, 3, HR, .2], ['h', 'b', -5, -16, -3.5, 1.4, 9, 3, HR, -.2],
      ['aL', 'c', 0, -11, 0, 2.6, 1.4, 2.6, '#f4f0e6'], ['aR', 'c', 0, -11, 0, 2.6, 1.4, 2.6, '#f4f0e6'],
      ['aL', 'k', 1, -17, 1.2, .9, 5, .9, '#ece4d2', Math.PI], ['aL', 'k', 1.4, -17.4, 0, .9, 5.6, .9, '#ece4d2', Math.PI], ['aL', 'k', 1, -17, -1.2, .9, 5, .9, '#ece4d2', Math.PI],
      ['aR', 'k', 1, -17, 1.2, .9, 5, .9, '#ece4d2', Math.PI], ['aR', 'k', 1.4, -17.4, 0, .9, 5.6, .9, '#ece4d2', Math.PI], ['aR', 'k', 1, -17, -1.2, .9, 5, .9, '#ece4d2', Math.PI],
      // the scream itself: a glowing throat and the light it throws
      ['h', 'g', 7.3, -3.6, 0, .7, 1, .9, '#f0a0ff'], ['h', 's', 6, 2.6, 0, 1.4, 1.2, 9, SK], ['h', 'b', 6.4, .8, 0, .3, 3.4, .3, '#3a1a3a']] },
    // swollen with acid: a huge sagging belly, glowing boils all over and slime running from its mouth
    bloater: { eye: '#e8ff3a', wob: true, p: [
      ['s', 6, 19, 0, 17, 17, 19, SK], ['s', 0, 22, 0, 15, 17, 22, SK], ['b', 13.8, 18, 0, .6, 3, .6, '#55621f'],
      ['s', 9.5, 25, 5, 4, 4, 4, '#d8ff4a'], ['s', 12, 15, -5, 3.4, 3.4, 3.4, '#c8f03a'], ['s', -6, 27, 5, 5, 5, 5, '#d8ff4a'], ['s', -6.5, 20, -6, 4.2, 4.2, 4.2, '#c8f03a'],
      ['s', -1, 30.5, 9.5, 4.4, 4.4, 4.4, '#d8ff4a'], ['s', -1, 30, -10, 3.6, 3.6, 3.6, '#c8f03a'], ['s', 1, 12, 9, 3.6, 3.6, 3.6, '#d8ff4a'],
      ['b', 0, 23, 0, 11, 9, 16.6, SH], ['c', 8.5, 27, 0, 1.6, 6, 1.6, '#9cf04a'], ['s', 8.6, 23.6, 0, 2.4, 2.4, 2.4, '#9cf04a'],
      ['h', 's', -2, 6, 3, 3.6, 3.6, 3.6, '#d8ff4a'], ['h', 's', 1, 4.6, -5, 3, 3, 3, '#c8f03a'], ['h', 's', -5, 1, -3, 2.6, 2.6, 2.6, '#d8ff4a'],
      ['h', 's', 6.5, -4, 0, 2, 3, 4.6, '#1f2a0c'], ['h', 'c', 7.4, -7, .5, 1.2, 4, 1.2, '#9cf04a'],
      ['aL', 's', 1, -6, 0, 3, 3, 3, '#d8ff4a'], ['aR', 's', -1, -4, 1, 2.6, 2.6, 2.6, '#c8f03a'],
      // boils that glow from inside, stretch marks and stitches across the belly, veins
      ['g', 13.6, 23, 3.6, .55, .55, .55, '#f4ff7a'], ['g', 14.4, 16, -4.4, .5, .5, .5, '#f4ff7a'], ['g', -7.4, 26, 6.6, .6, .6, .6, '#f4ff7a'], ['g', -1, 31.6, 11, .55, .55, .55, '#f4ff7a'], ['g', 9, 12, 8, .45, .45, .45, '#f4ff7a'], ['g', 4, 30, -10, .5, .5, .5, '#f4ff7a'],
      ['b', 14.6, 20, 0, .4, 9, .6, '#3e4a14', 0, 0, .12], ['b', 14.7, 22.5, 0, .4, .5, 2.6, '#3e4a14'], ['b', 14.7, 19.5, 0, .4, .5, 2.6, '#3e4a14'], ['b', 14.7, 16.5, 0, .4, .5, 2.6, '#3e4a14'],
      ['c', 12.6, 24, -6, .5, 8, .5, '#4a6a1a', .5, 0, .4], ['c', 11, 15, 6.5, .5, 7, .5, '#4a6a1a', -.6, 0, .3], ['c', 13.4, 19, 5, .5, 6, .5, '#4a6a1a', .3, 0, -.5],
      ['b', 11, 11, 5, 3, 3, 4, SH, .3], ['b', 10, 10.6, -6, 3, 2, 3, SH, -.4],
      // acid running from the mouth, glowing as it drips
      ['h', 'g', 7.6, -8.4, .6, .4, .7, .4, '#c8ff4a'], ['h', 'g', 7.4, -11, -.4, .3, .5, .3, '#c8ff4a'], ['h', 'b', 6.8, -6.2, 0, .6, .8, 4.4, '#1f2a0c'],
      ['aL', 'g', 1.4, -9, 1.4, .45, .45, .45, '#f4ff7a'], ['aR', 'g', 1.2, -7, -1, .4, .4, .4, '#f4ff7a']] },
    // a riot cop that never stopped: armour plates, spiked pauldrons, gauntlets, a gas mask and a chain round the waist
    tank: { eye: '#ff9a1f', mask: true, p: [
      ['b', 5.6, 23.5, 0, 2.2, 12.5, 14.8, '#2b3038'], ['b', 6.8, 25, 0, .4, 3, 9, '#ffd23f'], ['b', 6.8, 18.5, 0, .4, 2, 12, '#3d434e'],
      ['b', -5.6, 23, 0, 2, 13, 14, '#2b3038'],
      ['s', 0, 29.5, 10.2, 10, 7, 9, '#353b45'], ['s', 0, 29.5, -10.2, 10, 7, 9, '#353b45'],
      ['k', 0, 34, 10.6, 2.4, 5, 2.4, '#b8bec8'], ['k', 0, 34, -10.6, 2.4, 5, 2.4, '#b8bec8'], ['k', 3, 33, 11, 2, 4, 2, '#b8bec8', 0, 0, -.5], ['k', 3, 33, -11, 2, 4, 2, '#b8bec8', 0, 0, -.5],
      ['t', 0, 15.6, 0, 12.5, 17, 9, '#8a8f99', H], ['t', .5, 17.4, 0, 12, 16.5, 9, '#6a6f78', H, .12],
      ['b', 0, 7, 3.3, 6.6, 5, 6.2, '#2b3038'], ['b', 0, 7, -3.3, 6.6, 5, 6.2, '#2b3038'],
      ['h', 's', 6, -2, 0, 5.4, 6, 9.6, '#1b1e24'], ['h', 'c', 8.8, -3.4, 0, 3.6, 3, 3.6, '#55603a', 0, 0, H], ['h', 'c', 10.4, -3.4, 0, 2.4, .6, 2.4, '#2b2f36', 0, 0, H],
      ['h', 'b', 6.9, 1.4, 0, 1, 1.6, 10, '#1b1e24'],
      ['aL', 'b', 0, -7.5, 0, 6.8, 7, 6.8, '#2b3038'], ['aR', 'b', 0, -7.5, 0, 6.8, 7, 6.8, '#2b3038'], ['aL', 'k', 0, -8, 3.8, 1.6, 3, 1.6, '#b8bec8', H], ['aR', 'k', 0, -8, -3.8, 1.6, 3, 1.6, '#b8bec8', -H],
      // a riot shield strapped to one arm, a sledgehammer in the other
      ['aL', 'b', 5.2, -11, 0, 1.2, 17, 12.5, '#2b3038'], ['aL', 'b', 5.9, -7, 0, .3, 4.4, 9, '#6a8aa8'], ['aL', 'b', 5.9, -13.5, 0, .3, 1.4, 11.6, '#ffd23f'], ['aL', 'b', 5.9, -16, 0, .3, 1.4, 11.6, '#ffd23f'], ['aL', 'b', 5.85, -11, 0, .4, 17.4, .6, '#1b1e24'],
      ['aR', 'c', 4, -15, 0, 1.4, 16, 1.4, '#4a3420', 0, 0, H], ['aR', 'b', 12.5, -15, 0, 4.6, 5.6, 7, '#5a5f68'], ['aR', 'b', 12.5, -15, 0, 5, 1, 7.4, '#8a8f99'],
      // a utility belt with pouches, knee pads, a radio antenna with a blinking light
      ['b', 0, 13.4, 0, 12, 2.4, 15.6, '#1b1e24'], ['b', 6, 13, 4, 1.8, 3.2, 3, '#3d434e'], ['b', 6, 13, -4, 1.8, 3.2, 3, '#3d434e'], ['b', 6.6, 13.4, 0, .5, 1.8, 2.2, '#b8bec8'],
      ['b', 3.8, 5.4, 3.3, 1.4, 3.4, 4.2, '#4a505c'], ['b', 3.8, 5.4, -3.3, 1.4, 3.4, 4.2, '#4a505c'],
      ['b', -6.6, 36, 5, .6, 11, .6, '#1b1e24'], ['b', -6.6, 30, 5, 2, 4, 3, '#3d434e'], ['g', -6.6, 41.8, 5, .5, .5, .5, '#ff3b2e'],
      // a glowing visor slit and dents in the plate
      ['h', 'g', 7.3, 1.6, 0, .25, .35, 3, '#ff9a1f'], ['b', 7, 21, 3, .3, 1.4, 1.4, '#20242a'], ['b', 7, 27.5, -3.5, .3, 1, 1.8, '#20242a']] },
  };
  let bArm, bHead, bArmL, bW;   // made the first time (three.js loads after this file runs)
  function bossParts(B, L, o) {
    const d = BOSS3[L.bt]; if (!d) return;
    if (!bW) { bArm = new THREE.Matrix4(); bHead = new THREE.Matrix4(); bArmL = new THREE.Matrix4(); bW = new THREE.Matrix4(); }
    const fl = o.flash || 0, miss = o.miss || {}, burnt = o.burnt;
    const C = h => burnt ? col('#2a2420') : pc(h[0] === '@' ? L[h.slice(1)] : h, fl);
    bHead.multiplyMatrices(B, HM);
    if (!miss.armL) bArmL.multiplyMatrices(B, mB.copy(loc(0, 27.5, -9, o.arm[0][0], o.arm[0][1], o.arm[0][2])));
    if (!miss.armR) bArm.multiplyMatrices(B, mB.copy(loc(0, 27.5, 9, o.arm[1][0], o.arm[1][1], o.arm[1][2])));
    const wob = d.wob ? 1 + .045 * Math.sin(K.t * 5 + (L.sd || 0)) : 1;
    for (const q0 of d.p) {
      let q = q0, base = B;
      if (q[0] === 'h') { if (miss.head) continue; base = bHead; q = q.slice(1); }
      else if (q[0] === 'aL') { if (miss.armL) continue; base = bArmL; q = q.slice(1); }
      else if (q[0] === 'aR') { if (miss.armR) continue; base = bArm; q = q.slice(1); }
      const w = base === B && q[0] === 's' && q[4] > 12 ? wob : 1;
      mA.makeRotationFromEuler(eA.set(q[8] || 0, q[9] || 0, q[10] || 0)); mA.scale(vB.set(q[4] * w, q[5] * w, q[6] * w)); mA.setPosition(q[1], q[2], q[3]);
      put(I2[SHP[q[0]]], bW.multiplyMatrices(base, mA), C(q[7]));
    }
    // a glow on the ground round its feet, in its colour, breathing slowly
    if (!burnt && o.x !== undefined) { const r = 30 * (o.big || 2) * (1 + .07 * Math.sin(K.t * 3 + (L.sd || 0))); mA.makeScale(r, 1, r); mA.setPosition(o.x, 1.2, o.y); put(I.glow, mA, col(d.aura || d.eye)); }
    // glowing eyes (dead ones go dark)
    if (!miss.head && !burnt && !o.legX) for (const s of [-1, 1]) { mA.makeTranslation(d.mask ? 7.4 : 6.8, .8, s * 2.7); put(I2.eyeC, bW.multiplyMatrices(bHead, mA), col(d.eye)); }
  }

  /* ---------- markers, survivors, collectibles ---------- */
  function beam(x, y, c, h = 260, r = 26) { mA.makeScale(r, h, r); mA.setPosition(x, h / 2, y); putC(I2.beam, mA, c); mA.makeScale(r * 2.6, 1, r * 2.6); mA.setPosition(x, .9, y); putC(I.glow, mA, c); }
  function gem(x, y, z, s, c, spin) { mA.makeRotationY(spin === undefined ? K.t * 2.4 + x : spin); mA.scale(vB.set(s, s * 1.5, s)); mA.setPosition(x, z, y); putC(I2.gem, mA, c); }
  function drawMeta3(fx, fy, R2) {
    const near = (x, y, m = 0) => Math.abs(x - fx) < R2 + m && Math.abs(y - fy) < R2 + m, bob = Math.sin(K.t * 3) * 4;
    const pl = GS.pl;
    if (!K.bot) {
      // the mission
      const M = GS.mis;
      if (M && M.s) {
        if (M.tgt) { beam(M.tgt.x, M.tgt.y, '#ffd23f', 320, 30); gem(M.tgt.x, M.tgt.y, 60 + bob, 10, '#ffd23f'); }
        if (M.rings) for (let i = M.ri; i < Math.min(M.rings.length, M.ri + 2); i++) {
          const r = M.rings[i], pv = i ? M.rings[i - 1] : { x: r.fx, y: r.fy }, a = Math.atan2(r.y - pv.y, r.x - pv.x);
          mA.makeRotationY(-a + Math.PI / 2); mA.scale(vB.setScalar(i === M.ri ? 1 + Math.sin(K.t * 6) * .04 : .8)); mA.setPosition(r.x, 60, r.y); putC(I2.ring, mA, i === M.ri ? '#ffd23f' : '#4dfcff');
          if (i === M.ri) beam(r.x, r.y, '#ffd23f', 200, 20);
        }
        if (M.items) for (const it of M.items) if (near(it.x, it.y)) { gem(it.x, it.y, 22 + bob, 7, '#ffd23f'); shadow(it.x, it.y, 18, 18); mA.makeScale(46, 1, 46); mA.setPosition(it.x, .9, it.y); putC(I.glow, mA, '#ffd23f'); }
      }
      for (const c of GS.cones || []) { if (!near(c.x, c.y)) continue; mA.makeRotationFromEuler(eA.set(c.hit ? c.a : 0, 0, c.hit ? c.a * .7 : 0)); mA.setPosition(c.x, c.z || 0, c.y); put(I2.cone, mA); }
      // markers that start missions; survivors
      for (const g of GS.givers || []) if (!g.gone && !g.npc && near(g.x, g.y, 300)) { const c = g.kind === 'story' ? '#ffd23f' : '#4dfcff'; beam(g.x, g.y, c, 240, 22); gem(g.x, g.y, 54 + bob, 9, c); }
      for (const n of GS.npcs || []) if (near(n.x, n.y)) {
        const me = pl.car || pl; n.a = Math.atan2(me.y - n.y, me.x - n.x); n.ph += .02;
        drawPerson3({ x: n.x, y: n.y, a: n.a, ph: n.ph, moving: false, look: NBY[n.id].look, kind: 'player', state: 'idle', flash: 0 }, null);
        if (n.quest) { gem(n.x, n.y, 66 + bob, 7, '#4da3ff'); mA.makeScale(70, 1, 70); mA.setPosition(n.x, .9, n.y); putC(I.glow, mA, '#4da3ff'); }
      }
      // hidden collectibles: only once you are close; the rare car glows gold
      for (const c of city.cols || []) if (!S.col.items[GS.dist + ':' + c.i] && hyp(c.x - (pl.car || pl).x, c.y - (pl.car || pl).y) < 700) { gem(c.x, c.y, 20 + bob * .6, 6, DBY[GS.dist].col); mA.makeScale(34 + Math.sin(K.t * 5) * 6, 1, 34 + Math.sin(K.t * 5) * 6); mA.setPosition(c.x, .9, c.y); putC(I.glow, mA, DBY[GS.dist].col); }
      const rc = GS.rareCar; if (rc && !rc.dead && near(rc.x, rc.y)) { const k = 110 + Math.sin(K.t * 3) * 14; mA.makeScale(k, 1, k); mA.setPosition(rc.x, .9, rc.y); putC(I.glow, mA, '#ffb020'); gem(rc.x, rc.y, 70 + bob, 8, '#ffb020'); }
      // trails and kill effects
      for (const q of GS.trail || []) { const k = 1 - q.t / q.T, r = 3.2 * k + .6; mA.makeRotationY(q.t * 5); mA.scale(vB.setScalar(r)); mA.setPosition(q.x, 3 + q.t * q.vz, q.y); putC(I.fire, mA, q.c); }
      for (const q of GS.kfx || []) {
        if (!near(q.x, q.y)) continue; const k = 1 - q.t / q.T;
        if (q.k === 'ghost') { mA.makeScale(12 * k + 4, 16 * k + 5, 12 * k + 4); mA.setPosition(q.x, q.z, q.y); putC(I2.cs, mA, q.c); }
        else if (q.k === 'bolt') { mA.makeScale(4, 300, 4); mA.setPosition(q.x, 150, q.y); if (q.t < .25) putC(I2.beam, mA, q.c); }
        else { mA.makeRotationFromEuler(eA.set(q.a, q.a * .7, 0)); mA.scale(vB.set(q.k === 'coins' ? 4 : 3, q.k === 'coins' ? 1.2 : 3, q.k === 'coins' ? 4 : .6)); mA.setPosition(q.x, q.z, q.y); putC(q.k === 'stars' ? I2.gem : I.chunk, mA, q.c); }
      }
    }
    weather3();
    for (const k in I2) flush(I2[k]);
  }

  /* ---------- day and night, weather, festivals ---------- */
  // one day lasts 8 minutes in free roam (Zombie Town, Blitz, Explore); a festival night (Blood Moon, Neon Nights)
  // never ends; Endless Waves keeps its own gloomy evening
  const DAY_LEN = 480;
  function nightOf(t) { t = ((t % 1) + 1) % 1; const d = t < .5 ? Math.abs(t - .5) : Math.abs(t - .5); const k = (d - .27) / .1; return cl(k, 0, 1); }   // 0 day .. 1 night (noon at .5)
  function stepTime(dt) {
    if (!GS) return; if (GS.tod === undefined) { GS.tod = K.bot ? .42 : .3 + R() * .2; const wl = (DBY[GS.dist || 'oldtown'] || DISTS[0]).weather; GS.wx = seaWx(wl); GS.wxP = []; }
    if (GS.mode === 'zombie' || GS.sub === 'race') return;
    const was = GS.tod; GS.tod += dt / DAY_LEN;
    // Night Owl: alive from dusk till dawn
    if (!K.bot) { const a = ((was % 1) + 1) % 1, b = ((GS.tod % 1) + 1) % 1; if (a < .78 && b >= .78) GS.night0 = true; if (GS.night0 && a < .22 && b >= .22 && !GS.pl.dead) S.eggs.night = 1; }
  }
  function setAtmos(m) {
    if (!X) return; const th = TH, f = fest(), z = m === 'zombie';
    let nf = z ? 0 : GS && GS.tod !== undefined && GS.sub !== 'race' ? nightOf(GS.tod) : 0; if (!K.bot && f.neon && !z && GS && GS.sub !== 'race') nf = Math.max(nf, .6);   // Neon Nights: the city stays dark (the Blood Moon only turns the real nights red)
    const wx = GS && GS.wx || 'clear', key = m + th.sky + (nf * 20 | 0) + wx + f.id + seaAKey();
    if (X.atmos === key) return; X.atmos = key;
    const sky = col('#' + new THREE.Color(z ? 0x5d6b66 : th.sky).getHexString()).clone();
    const nightCol = new THREE.Color(f.sky && nf > .5 && !K.bot ? f.sky : 0x161c2e);
    sky.lerp(nightCol, nf * .82);
    if (wx === 'rain' || wx === 'fog' || wx === 'smog') sky.lerp(new THREE.Color(0x8a9098), .35); if (wx === 'sand') sky.lerp(new THREE.Color(0xd8b078), .5); if (wx === 'snow') sky.lerp(new THREE.Color(0xdde6f0), .3);
    const seaFog = z ? 1 : seaSky(sky, nf);   // misty fall mornings, purple Halloween nights (73-season.js)
    X.renderer.setClearColor(sky); X.scene.fog.color.copy(sky); X.glc.style.background = '#' + sky.getHexString();
    const fogK = (wx === 'fog' || wx === 'smog' ? .6 : wx === 'sand' ? .55 : wx === 'rain' || wx === 'snow' ? .8 : 1) * seaFog;
    X.scene.fog.near = (z ? 520 : th.fogN * fogK * (1 - nf * .3)) * (X.tall || 1); X.scene.fog.far = (z ? 1500 : th.fogF * fogK * (1 - nf * .25)) * (X.tall || 1); X.fogN0 = X.scene.fog.near; X.fogF0 = X.scene.fog.far;
    X.hemi.color.set(z ? 0xb8ccc0 : th.hemi); X.hemi.intensity = z ? .4 : .55 * (1 - nf * .45) * (th.hemiK || 1);
    X.sun.color.set(z ? 0xc0c8e8 : nf > .5 ? 0x9ab0ff : th.sun); X.sun.intensity = z ? .36 : .6 * (1 - nf * .6) * (th.sunK || 1);
    X.night = nf;
    // the streets are unlit (flat-shaded textures): darken them with the night by hand
    const gt = X.gTint || (X.gTint = new THREE.Color()); gt.set(0xffffff).lerp(new THREE.Color(f.sky && nf > .5 && !K.bot ? 0x8a5a6a : 0x5a6890), nf * .8);
    if (wx === 'rain' || wx === 'fog' || wx === 'smog') gt.multiplyScalar(.92);
    for (const e of X.ground.values()) e.mesh.material.color.copy(gt); for (const e of X.stainM.values()) e.mesh.material.color.copy(gt);
  }
  // rain, snow and blowing sand: a box of falling bits that follows the camera
  function weather3() {
    const wx = GS.wx; if (!wx || wx === 'clear' || wx === 'fog' || wx === 'smog' || wx === 'neon' || K.bot && wx !== 'snow') return;
    const C = X.cam, cx = C.x + Math.cos(C.yaw) * 300, cy = C.y + Math.sin(C.yaw) * 300, n = Math.round((wx === 'rain' ? 260 : wx === 'snow' ? 400 : 160) * seaWxN(wx));
    for (let i = 0; i < n; i++) {
      const h1 = th(i, 7), h2 = th(i, 19), h3 = th(i, 31), sp = wx === 'rain' ? 900 : wx === 'snow' ? 70 : 40, y = 420 - ((K.t * sp + h3 * 420) % 420);
      const span = wx === 'snow' ? 1100 : 1500; let x = cx + (h1 - .5) * span, z = cy + (h2 - .5) * span;
      if (wx === 'sand') { x += ((K.t * 260 + h3 * 1500) % 1500) - 750; }
      if (wx === 'snow') {   // each flake its own speed, a slow sway and flutter, a lazy tumble; most small, a few big near ones
        const y2 = 420 - ((K.t * sp * (.55 + h1 * .7) + h3 * 420) % 420), sz = 3.6 + h2 * h2 * 5.5;
        x += Math.sin(K.t * (.6 + h2 * .5) + i) * 16 + Math.sin(K.t * 2.3 + i * 1.7) * 3.5; z += Math.cos(K.t * (.5 + h1 * .4) + i * .7) * 12;
        mA.makeRotationFromEuler(eA.set(K.t * (.3 + h1 * .5) + i, K.t * (.25 + h3 * .4) + i * .4, h2 * 3)); mA.scale(vB.setScalar(sz)); mA.setPosition(x, y2, z); putC(I2.snow, mA, '#ffffff'); continue; }
      mA.makeScale(wx === 'rain' ? 1 : wx === 'snow' ? 3 : 6, wx === 'rain' ? 26 : wx === 'snow' ? 3 : 1.6, wx === 'rain' ? 1 : wx === 'snow' ? 3 : 2);
      mA.setPosition(x, wx === 'sand' ? 6 + h3 * 60 : y, z); putC(I2.wx, mA, wx === 'rain' ? '#b8d4f0' : wx === 'snow' ? '#ffffff' : '#e0c090');
    }
  }
  // the season's decorations, built into the district per 1024 block (snow, icicles and lights, flowers and vines,
  // overgrowth, leaves and pumpkins): seaBuild3 in 73-season.js
  function buildDecor(sc) { seaBuild3(); }
