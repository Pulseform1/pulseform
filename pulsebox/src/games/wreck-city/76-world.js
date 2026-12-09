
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
      cb: mk(new THREE.BoxGeometry(1, 1, 1), T0, 160, { ol: OLC }), cc: mk(new THREE.CylinderGeometry(.5, .5, 1, 14), T0, 120, { ol: OLC }),
      ck: mk(new THREE.ConeGeometry(.5, 1, 12), T0, 80, { ol: OLC }), cs: mk(new THREE.SphereGeometry(.5, 12, 9), T0, 160, { ol: OLC }),
      ct: mk(new THREE.TorusGeometry(.5, .09, 6, 22), T0, 40), eyeC: mk(new THREE.SphereGeometry(1.45, 6, 5), basic(0xffffff), 6),
      cone: mk(coneG.build(), X.vtoon, 160, { colored: false }),
      ring: mk(new THREE.TorusGeometry(56, 6, 8, 32), basic(0xffffff, { transparent: true, opacity: .9 }), 6, { order: 5 }),
      beam: mk(new THREE.CylinderGeometry(1, 1, 1, 18, 1, true), basic(0xffffff, { transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 16, { order: 5 }),
      gem: mk(new THREE.OctahedronGeometry(1, 0), toon(0xffffff), 60, { ol: OL }),
      wx: mk(new THREE.BoxGeometry(1, 1, 1), basic(0xffffff, { transparent: true, opacity: .55, depthWrite: false }), 320, { order: 6 }),
    };
  }
  const putC = (P, m, hex) => put(P, m, col(hex));
  // cosmetic parts on a matrix (the head or the body)
  const SHP = { b: 'cb', c: 'cc', k: 'ck', s: 'cs', t: 'ct' };
  function cosParts(base, list) {
    for (const q of list) { const P = I2[SHP[q[0]]]; mA.makeRotationFromEuler(eA.set(q[8] || 0, q[9] || 0, q[10] || 0)); mA.scale(vB.set(q[4], q[5], q[6])); mA.setPosition(q[1], q[2], q[3]); put(P, mW.multiplyMatrices(base, mA), col(q[7])); }
  }
  // the player's hat, gear and eye colour, after bodyParts has drawn the body (BM: the body; HM: the head)
  function drawPlayerCos() {
    if (K.bot || !S) return; const sk = eqd('skin'), hat = eqd('hat'), acc = eqd('acc');
    const head = new THREE.Matrix4().multiplyMatrices(BM, HM);
    if (hat && hat.d.p.length) cosParts(head, hat.d.p);
    if (acc && acc.d.p.length) cosParts(acc.d.head ? head : BM, acc.d.p);
    if (sk && sk.d.eye) for (const s of [-1, 1]) { mA.makeTranslation(6.7, .8, s * 2.7); put(I2.eyeC, mW.multiplyMatrices(head, mA), col(sk.d.eye)); }
    if (hat && hat.d.glow) { mA.makeScale(40, 1, 40); mA.setPosition(GS.pl.x, .9, GS.pl.y); put(I.glow, mA, col(hat.d.glow)); }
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
        if (M.tgt) { beam(M.tgt.x, M.tgt.y, M.s.k === 'drop' ? '#7ad957' : '#ffd23f', 320, 30); gem(M.tgt.x, M.tgt.y, 60 + bob, 10, M.s.k === 'drop' ? '#7ad957' : '#ffd23f'); }
        if (M.rings) for (let i = M.ri; i < Math.min(M.rings.length, M.ri + 2); i++) {
          const r = M.rings[i], pv = i ? M.rings[i - 1] : { x: r.fx, y: r.fy }, a = Math.atan2(r.y - pv.y, r.x - pv.x);
          mA.makeRotationY(-a + Math.PI / 2); mA.scale(vB.setScalar(i === M.ri ? 1 + Math.sin(K.t * 6) * .04 : .8)); mA.setPosition(r.x, 60, r.y); putC(I2.ring, mA, i === M.ri ? '#ffd23f' : '#4dfcff');
          if (i === M.ri) beam(r.x, r.y, '#ffd23f', 200, 20);
        }
        if (M.items) for (const it of M.items) if (near(it.x, it.y)) { gem(it.x, it.y, 22 + bob, 7, '#ffd23f'); shadow(it.x, it.y, 18, 18); mA.makeScale(46, 1, 46); mA.setPosition(it.x, .9, it.y); putC(I.glow, mA, '#ffd23f'); }
        if (M.carry && !pl.dead) { const me = pl.car || pl, z = pl.car ? (CV.geo[pl.car.type].h + 8) : 46; mA.makeRotationY(-(me.a || 0)); mA.scale(vB.set(13, 10, 13)); mA.setPosition(me.x, z, me.y); putC(I2.cb, mA, '#b07a42'); mA.makeRotationY(-(me.a || 0)); mA.scale(vB.set(13.6, 2.4, 4)); mA.setPosition(me.x, z, me.y); putC(I2.cb, mA, '#ffd23f'); }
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
    if (!GS) return; if (GS.tod === undefined) { GS.tod = K.bot ? .42 : .3 + R() * .2; const wl = (DBY[GS.dist || 'oldtown'] || DISTS[0]).weather; GS.wx = K.bot ? 'clear' : pick(wl); GS.wxP = []; }
    if (GS.mode === 'zombie' || GS.sub === 'race') return;
    const was = GS.tod; GS.tod += dt / DAY_LEN;
    // Night Owl: alive from dusk till dawn
    if (!K.bot) { const a = ((was % 1) + 1) % 1, b = ((GS.tod % 1) + 1) % 1; if (a < .78 && b >= .78) GS.night0 = true; if (GS.night0 && a < .22 && b >= .22 && !GS.pl.dead) S.eggs.night = 1; }
  }
  function setAtmos(m) {
    if (!X) return; const th = TH, f = fest(), z = m === 'zombie';
    let nf = z ? 0 : GS && GS.tod !== undefined && GS.sub !== 'race' ? nightOf(GS.tod) : 0; if (!K.bot && f.neon && !z && GS && GS.sub !== 'race') nf = Math.max(nf, .6);   // Neon Nights: the city stays dark (the Blood Moon only turns the real nights red)
    const wx = GS && GS.wx || 'clear', key = m + th.sky + (nf * 20 | 0) + wx + f.id;
    if (X.atmos === key) return; X.atmos = key;
    const sky = col('#' + new THREE.Color(z ? 0x5d6b66 : th.sky).getHexString()).clone();
    const nightCol = new THREE.Color(f.sky && nf > .5 && !K.bot ? f.sky : 0x161c2e);
    sky.lerp(nightCol, nf * .82);
    if (wx === 'rain' || wx === 'fog' || wx === 'smog') sky.lerp(new THREE.Color(0x8a9098), .35); if (wx === 'sand') sky.lerp(new THREE.Color(0xd8b078), .5); if (wx === 'snow') sky.lerp(new THREE.Color(0xdde6f0), .3);
    X.renderer.setClearColor(sky); X.scene.fog.color.copy(sky); X.glc.style.background = '#' + sky.getHexString();
    const fogK = wx === 'fog' || wx === 'smog' ? .6 : wx === 'sand' ? .55 : wx === 'rain' || wx === 'snow' ? .8 : 1;
    X.scene.fog.near = (z ? 520 : th.fogN * fogK * (1 - nf * .3)) * (X.tall || 1); X.scene.fog.far = (z ? 1500 : th.fogF * fogK * (1 - nf * .25)) * (X.tall || 1);
    X.hemi.color.set(z ? 0xb8ccc0 : th.hemi); X.hemi.intensity = z ? .4 : .55 * (1 - nf * .45);
    X.sun.color.set(z ? 0xc0c8e8 : nf > .5 ? 0x9ab0ff : th.sun); X.sun.intensity = z ? .36 : .6 * (1 - nf * .6);
    X.night = nf;
    // the streets are unlit (flat-shaded textures): darken them with the night by hand
    const gt = X.gTint || (X.gTint = new THREE.Color()); gt.set(0xffffff).lerp(new THREE.Color(f.sky && nf > .5 && !K.bot ? 0x8a5a6a : 0x5a6890), nf * .8);
    if (wx === 'rain' || wx === 'fog' || wx === 'smog') gt.multiplyScalar(.92);
    for (const e of X.ground.values()) e.mesh.material.color.copy(gt); for (const e of X.stainM.values()) e.mesh.material.color.copy(gt);
  }
  // rain, snow and blowing sand: a box of falling bits that follows the camera
  function weather3() {
    const wx = GS.wx; if (!wx || wx === 'clear' || wx === 'fog' || wx === 'smog' || wx === 'neon' || K.bot && wx !== 'snow') return;
    const C = X.cam, cx = C.x + Math.cos(C.yaw) * 300, cy = C.y + Math.sin(C.yaw) * 300, n = wx === 'rain' ? 260 : wx === 'snow' ? 240 : 160;
    for (let i = 0; i < n; i++) {
      const h1 = th(i, 7), h2 = th(i, 19), h3 = th(i, 31), sp = wx === 'rain' ? 900 : wx === 'snow' ? 70 : 40, y = 420 - ((K.t * sp + h3 * 420) % 420);
      let x = cx + (h1 - .5) * 1500, z = cy + (h2 - .5) * 1500;
      if (wx === 'sand') { x += ((K.t * 260 + h3 * 1500) % 1500) - 750; }
      if (wx === 'snow') { x += Math.sin(K.t + i) * 14; }
      mA.makeScale(wx === 'rain' ? 1 : wx === 'snow' ? 3 : 6, wx === 'rain' ? 26 : wx === 'snow' ? 3 : 1.6, wx === 'rain' ? 1 : wx === 'snow' ? 3 : 2);
      mA.setPosition(x, wx === 'sand' ? 6 + h3 * 60 : y, z); putC(I2.wx, mA, wx === 'rain' ? '#b8d4f0' : wx === 'snow' ? '#ffffff' : '#e0c090');
    }
  }
  // the season's decorations, built into the district: winter trees and snowmen, Halloween pumpkins and graves,
  // spring flowers, summer umbrellas, autumn leaves
  function buildDecor(sc) {
    const s = season(), gbs = new Map();
    for (const d of city.decor || []) {
      const x = d.x, y = d.y, bk = blkG(x, y); let g = gbs.get(bk); if (!g) gbs.set(bk, g = new GB());   // one mesh per block of the map
      if (s === 'winter') {
        if (d.k === 'big') { for (let k = 0; k < 3; k++) g.geo(new THREE.ConeGeometry(30 - k * 7, 30, 10), M4(x, 30 + k * 20, y), k % 2 ? '#3a8a4a' : '#2f7a3f'); g.geo(new THREE.OctahedronGeometry(7, 0), M4(x, 100, y), '#ffd23f'); for (let k = 0; k < 8; k++) g.geo(new THREE.SphereGeometry(3, 6, 4), M4(x + Math.cos(k) * (24 - k), 32 + k * 7, y + Math.sin(k) * (24 - k)), ['#ff3b3b', '#ffd23f', '#4da3ff'][k % 3]); }
        else { g.geo(new THREE.SphereGeometry(10, 10, 8), M4(x, 10, y), '#ffffff'); g.geo(new THREE.SphereGeometry(7, 10, 8), M4(x, 24, y), '#ffffff'); g.geo(new THREE.ConeGeometry(1.6, 6, 6), M4(x + 7, 25, y, 0, 0, -Math.PI / 2), '#ff8a00'); g.box(x - 6, 31, y - 6, x + 6, 33, y + 6, '#14161c'); g.box(x - 4, 33, y - 4, x + 4, 40, y + 4, '#14161c'); }
      } else if (s === 'halloween') {
        if (d.k === 'big') { for (let k = 0; k < 5; k++) g.geo(new THREE.SphereGeometry(9 + k % 2 * 3, 10, 8), M4(x + Math.cos(k * 1.3) * 26, 9, y + Math.sin(k * 1.3) * 26, 0, 0, 0, 1, .8, 1), '#ff8a00'); }
        else { g.box(x - 7, 0, y - 3, x + 7, 22, y + 3, '#8a8f99'); g.geo(new THREE.SphereGeometry(9, 10, 8), M4(x + 18, 8, y, 0, 0, 0, 1, .8, 1), '#ff8a00'); }
      } else if (s === 'spring') { g.geo(new THREE.CylinderGeometry(9, 7, 12, 10), M4(x, 6, y), '#b0603a'); for (let k = 0; k < 5; k++) g.geo(new THREE.SphereGeometry(3.6, 6, 4), M4(x + Math.cos(k * 1.26) * 5, 15, y + Math.sin(k * 1.26) * 5), ['#ff6fa8', '#ffd23f', '#ffffff'][k % 3]); }
      else if (s === 'summer') { g.geo(new THREE.CylinderGeometry(1, 1, 36, 6), M4(x, 18, y), '#e8e8ee'); g.geo(new THREE.ConeGeometry(24, 9, 10), M4(x, 38, y), d.k === 'big' ? '#ff3b3b' : '#4da3ff'); }
      else { for (let k = 0; k < 4; k++) g.geo(new THREE.SphereGeometry(8, 6, 4), M4(x + k * 7 - 10, 2, y + (k % 2) * 6, 0, 0, 0, 1, .35, 1), ['#d87a2a', '#c8502a', '#e8a030'][k % 3]); }
    }
    for (const [bk, g] of gbs) if (g.p.length) bk.add(new THREE.Mesh(g.build(), X.vtoon));
  }
